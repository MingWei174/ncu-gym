// 立體公仔放進畫面。drawDoll 當場畫（會動的大圖），still 是做好的快照（地圖、名單），Stage 可以轉著看
import { html, useRef } from '../vendor/preact-htm.js';
import { backdrop } from './backs.js';
import { DOGS, LOOP } from './cast.js';
import { mix, ready, redraw, render } from './figure.js';
import { aura, halo } from './fx.js';
import { drawHero } from './sprite.js';
import { titleOf } from './titles.js';
import * as T from './town.js';
import { Art } from './ui.js';
import { breed, model, outfit } from './wear.js';

const FULL = { look: 2.72, size: 6.3 }, FACE = { look: 3.16, size: 3.1 }, TALL = { look: 3.55, size: 4.1 },   // TALL：頭上有很高的東西，退後一點才拍得到
  WIDE = 1.36, FRAMES = 24, NONE = { chest: .2, back: .2, legs: .2, shoulder: .2, arms: .2, core: .2 };
let soft = 1, slow = 0;   // 沒有顯示卡的電腦畫不動：連續幾張都超過 60 毫秒，就畫小一半再放大
// d：{ who: 'me' 或 'pet', g: 肌肉量, wear: 穿搭（狗是哪一隻、什麼姿勢也在裡面）, pose: 指定別的姿勢 }。x、y 是腳底中間，h 是整張圖多高（身體大約佔七成）；face 只畫頭，這時 x、y 是圖的正中間
export function drawDoll(ctx, d, x, y, h, o = {}) {
  const v = o.face ? (o.face > 1 ? TALL : FACE) : FULL, w = h * (o.face ? 1 : WIDE), k = Math.hypot(ctx.getTransform().a, ctx.getTransform().b) * soft, W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), foot = o.face ? .5 : .5 + v.look / v.size;
  if (!ready()) {   // 這台沒有 WebGL：松鼠改用平面的，狗就不出現
    if (d.who !== 'me') return; const s = o.face ? h / 40 : h * .72 / 72; ctx.save(); ctx.translate(x - 36 * s, y - (o.face ? 19 : 71) * s); ctx.scale(s, s); drawHero(ctx, 0, 0, d.g || NONE, o.t || 0); return ctx.restore();
  }
  const from = performance.now(), m = model({ ...d, g: d.g || NONE }, { ...o, turn: o.head, pose: o.pose || d.pose }), side = o.face ? 0 : m.side; if (o.stone) m.parts = m.parts.map(q => ({ ...q, c: mix(q.c, o.stone, .82), wrap: undefined, pic: undefined, gloss: 1.1, glow: 0 }));   // stone：變成一座雕像
  ctx.drawImage(render(m.parts, W, H, { orb: m.orb, turn: o.turn || 0, tip: o.tip ?? 5, side, toon: o.toon ?? (d.who === 'pet' && DOGS[breed(d.wear)]?.toon ? Math.min(.05, Math.max(.012, 1.7 * v.size / H)) : 0), ...v }), 0, 0, W, H, x - w / 2 + side * h / v.size, y - h * foot, w, h);
  slow = performance.now() - from > 60 ? slow + 1 : 0; if (slow > 3) soft = .5;
}
// 快照：一圈 24 格，轉到哪格才做哪格，之後只貼圖
const sig = d => `${d.who}-${d.pose || ''}-${d.g ? Object.values(d.g).map(n => Math.round(n * 40)).join('.') : ''}-${Object.values(outfit(d.who, d.wear)).join('_')}`;
export const still = (d, { h = 100, res = 2, t, face, turn = 0 } = {}) => {
  const n = t == null ? 3 : Math.floor(((t % LOOP) + LOOP) % LOOP / LOOP * FRAMES), w = h * (face ? 1 : WIDE), foot = face ? .5 : .5 + FULL.look / FULL.size;
  return T.sprite(`doll-${ready() ? '' : 'flat-'}${sig(d)}-${h}-${n}-${+face || 0}-${turn}`, w, h, w / 2, h * foot, res, 'day', () => drawDoll(T.kit.pen(), d, 0, 0, h, { t: n / FRAMES * LOOP, face, turn, blink: n === 20 ? 1 : 0 }));
};
// 字型載好以後，衣服上的字要重畫
document.fonts.ready.then(() => { redraw(); T.forget('doll'); });
addEventListener('gl', () => T.forget('doll')); T.back(window, lost => lost && redraw());

// 頭像。有背景的話，圓框裡就是那片會動的背景；戴星座稱號的，外面多一圈星星
export const Face = ({ d, size = 48, label }) => { const back = backdrop(d.bg), t0 = titleOf(d.title), ring = t0?.rank > 3 && t0; return html`<${Art} w=${size} h=${size} every=${back || ring ? 90 : 1e9} deps=${[sig(d), size, d.bg, d.title]} label=${label} draw=${(x, w, h, t) => { back?.(x, w, h, t); T.put(x, still(d, { h, face: 1, turn: d.who === 'pet' ? 14 : -14, res: 3 }), w / 2, h / 2); if (ring) halo(x, ring, w, t); }} />`; };
const shadow = (x, a, b, r) => { x.fillStyle = 'rgba(40,24,70,.2)'; x.beginPath(); x.ellipse(a, b, r, r * .24, 0, 0, 7); x.fill(); };
// 一個或兩個公仔站在台上，左右拖可以轉
export function Stage({ dolls, w = 460, h = 260, back, label, drag = true }) {
  const s = useRef({ turn: 0, v: 0, x: null }).current, tall = h * 1.06, gap = w / (dolls.length + 1);
  const down = e => { if (!drag) return; s.x = e.clientX; s.v = 0; const move = q => { s.v = (q.clientX - s.x) * .7; s.turn += s.v; s.x = q.clientX; }, end = () => { s.x = null; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); }; addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end); };
  return html`<div class="stage" onPointerDown=${down}><${Art} w=${w} h=${h} live every=${32} deps=${[dolls.map(d => sig(d) + (d.title || '')).join()]} label=${label} draw=${(x, w, h, t) => {
    back?.(x, w, h, t); if (s.x == null) { s.turn += s.v; s.v *= .93; }
    dolls.forEach((d, i) => { const X = gap * (i + 1) - (dolls.length === 1 ? 10 : 0), Y = h - 22; const badge = titleOf(d.title); shadow(x, X + 4, Y + 2, tall * .17); aura(x, badge, X, Y, tall * .7, t, 0); drawDoll(x, d, X, Y, tall, { t: t + i * .7, turn: s.turn + (d.who === 'pet' ? 12 : -12), blink: (t + i) % 3.3 < .13 ? 1 : 0 }); aura(x, badge, X, Y, tall * .7, t, 1); });
  }} /></div>`;
}
