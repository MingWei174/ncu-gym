// 立體公仔放進畫面。drawDoll 當場畫（會動的大圖），still 是做好的快照（地圖、名單），Stage 可以轉著看
import { html, useRef } from '../vendor/preact-htm.js';
import { backdrop } from './backs.js';
import { DOGS, LOOP } from './cast.js';
import { at, mix, mul, ready, redraw, render, spot } from './figure.js';
import { aura, halo } from './fx.js';
import { drawHero } from './sprite.js';
import { titleOf } from './titles.js';
import * as T from './town.js';
import { Art } from './ui.js';
import { beats, breed, model, outfit } from './wear.js';

const FULL = { look: 2.72, size: 6.3 }, FACE = { look: 3.16, size: 3.1 }, TALL = { look: 3.55, size: 4.1 },   // TALL：頭上有很高的東西，退後一點才拍得到
  WIDE = 1.36, FRAMES = 24, NONE = { chest: .2, back: .2, legs: .2, shoulder: .2, arms: .2, core: .2 };
// 這個公仔連帽子和手上的東西，最高、最低、最寬伸到哪（單位跟 FULL 一樣）。快照、縮圖、台上都先問它，頭和鞋子才不會被框切掉
const far = new Map();
export function reach(d, turn = -12, t) {   // t：只問那一刻，不給就問整圈
  const key = `${sig(d)}|${turn}|${t ?? ''}`; if (!ready()) return { top: 4.7, low: -.2, side: 1.6 }; if (far.has(key)) return far.get(key);
  let top = 0, low = 0, side = 0; const cam = mul(at(0, 0, 0, 5), at(0, 0, 0, 0, turn)), see = (x, y, a, b) => { top = Math.max(top, y + b); low = Math.min(low, y - b); side = Math.max(side, Math.abs(x) + a); };
  const n = t == null ? 6 * beats(d) : 1; for (let i = 0; i < n; i++) for (const q of model({ ...d, g: d.g || NONE }, { t: t ?? i / 6 * LOOP, pose: d.pose }).parts) {
    const m = mul(cam, q.m), S = q.S;
    if (q.k < 2) { const r = q.k ? [S[0] + S[1], S[1] * q.e[0], S[2] + S[1]] : S, e = j => Math.hypot(m[j] * r[0], m[4 + j] * r[1], m[8 + j] * r[2]) * (!q.k && Math.min(...q.e) < .5 ? 1.25 : 1); see(m[12], m[13], e(0), e(1)); }
    else for (const p of q.k === 3 ? [q.P, S.map((n, j) => (q.P[j] + 2 * n + q.Q[j]) / 4), q.Q] : [q.P, q.Q]) { const r = q.k === 3 ? q.e[0] : p[3], [X, Y] = spot(m, p); see(X, Y, r, r); }
  }
  const out = { top, low, side }; far.set(key, out); return out;
}
// 平常的框放不下就往上、往下多拍一點，人還是一樣大。up、down 是多幾個單位
const room = d => { const r = reach(d), up = Math.max(0, r.top - 5.7), down = Math.max(0, -.34 - r.low); return { look: FULL.look + (up - down) / 2, size: FULL.size + up + down, up }; };
// 飄的東西（花瓣、愛心、音符）從人的臉前面經過的時候，往旁邊推開，不擋到眼睛嘴巴。只有人會用到，夥伴的臉小
const dodge = (parts, { m, r }, turn) => { if (!parts.some(q => q.air)) return parts; const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180), R = r * 1.22; return parts.map(q => { if (!q.air) return q; const x = q.m[12] - m[12], z = q.m[14] - m[14], X = x * c + z * s, Z = z * c - x * s, Y = q.m[13] - m[13] + r * .1, near = Math.min(1, Math.max(0, (Z + .2) * 2.5)), d = Math.hypot(X, Y) || .01, k = ((d ** 6 + R ** 6) ** (1 / 6) / d - 1) * near; if (k < .004) return q; const n = [...q.m], a = (X || .01) * k; n[12] += a * c; n[14] += a * s; n[13] += Y * k; return { ...q, m: n }; }); };
let soft = 1, slow = 0;   // 沒有顯示卡的電腦畫不動：連續幾張都超過 60 毫秒，就畫小一半再放大
// d：{ who: 'me' 或 'pet', g: 肌肉量, wear: 穿搭（狗是哪一隻、什麼姿勢也在裡面）, pose: 指定別的姿勢 }。x、y 是腳底中間，h 是整張圖多高（身體大約佔七成）；face 只畫頭，這時 x、y 是圖的正中間
export function drawDoll(ctx, d, x, y, h, o = {}) {
  const v = o.face ? (o.face > 1 ? TALL : FACE) : room(o.pose ? { ...d, pose: o.pose } : d), w = h * (o.face ? 1 : WIDE), one = h / (o.face ? v.size : FULL.size), k = Math.hypot(ctx.getTransform().a, ctx.getTransform().b) * soft, W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(one * v.size * k));
  if (!ready()) {   // 這台沒有 WebGL：松鼠改用平面的，狗就不出現
    if (d.who !== 'me') return; const s = o.face ? h / 40 : h * .72 / 72; ctx.save(); ctx.translate(x - 36 * s, y - (o.face ? 19 : 71) * s); ctx.scale(s, s); drawHero(ctx, 0, 0, d.g || NONE, o.t || 0); return ctx.restore();
  }
  const from = performance.now(), m = model({ ...d, g: d.g || NONE }, { ...o, turn: o.head, pose: o.pose || d.pose }), side = o.face ? 0 : m.side; if (o.stone) m.parts = m.parts.map(q => ({ ...q, c: mix(q.c, o.stone, .82), wrap: undefined, pic: undefined, gloss: 1.1, glow: 0 }));   // stone：變成一座雕像
  if (d.who === 'pet' && DOGS[breed(d.wear)]?.human) m.parts = dodge(m.parts, m.orb[0], o.turn || 0);
  if (m.back && !o.face && !o.stone && !o.plain) { ctx.save(); ctx.translate(x, y); ctx.scale(one, one); m.back(ctx, o.t || 0); ctx.restore(); }
  ctx.drawImage(render(m.parts, W, H, { orb: m.orb, turn: o.turn || 0, tip: o.tip ?? 5, side, toon: o.toon ?? (d.who === 'pet' && DOGS[breed(d.wear)]?.toon ? Math.min(.05, Math.max(.012, 1.7 * v.size / H)) : 0), look: v.look, size: v.size }), 0, 0, W, H, x - w / 2 + side * one, y - (o.face ? h / 2 : (v.look + v.size / 2) * one), w, v.size * one);
  if (m.front && !o.face && !o.stone && !o.plain) { ctx.save(); ctx.translate(x, y); ctx.scale(one, one); m.front(ctx, o.t || 0); ctx.restore(); }
  slow = performance.now() - from > 60 ? slow + 1 : 0; if (slow > 3) soft = .5;
}
// 快照：一圈 24 格，轉到哪格才做哪格，之後只貼圖
const sig = d => `${d.who}-${d.pose || ''}-${d.g ? Object.values(d.g).map(n => Math.round(n * 40)).join('.') : ''}-${Object.values(outfit(d.who, d.wear)).join('_')}`;
export const still = (d, { h = 100, res = 2, t, face, turn = 0 } = {}) => {
  const L = LOOP * beats(d), n = t == null ? 3 : Math.floor(((t % L) + L) % L / LOOP * FRAMES), w = h * (face ? 1 : WIDE), v = face ? { look: 0, size: 1 } : room(d), one = face ? h : h / FULL.size;
  return T.sprite(`doll-${ready() ? '' : 'flat-'}${sig(d)}-${h}-${n}-${+face || 0}-${turn}`, w, v.size * one, w / 2, (v.look + v.size / 2) * one, res, 'day', () => drawDoll(T.kit.pen(), d, 0, 0, h, { t: n / FRAMES * LOOP, face, turn, blink: n === 20 ? 1 : 0 }));
};
// 縮圖：w×h 的格子剛好裝得下整隻，角、帽子、手上的旗子都在裡面。most 是一般身材多大
export const tuck = (x, d, w, h, { turn = -12, t, most = 126 } = {}) => { const r = reach(d, turn, t), big = Math.round(FULL.size * Math.min(most / FULL.size, (h - 10) / (r.top - Math.min(0, r.low)), (w / 2 + 2) / r.side)); T.put(x, still(d, { h: big, turn, t }), w / 2 - (d.who === 'me' && big > most * .95 ? 4 : 0), h - 5 + Math.min(0, r.low + .05) * big / FULL.size); };
// 字型載好以後，衣服上的字要重畫
document.fonts.ready.then(() => { redraw(); T.forget('doll'); });
addEventListener('gl', () => { far.clear(); T.forget('doll'); }); T.back(window, lost => lost && redraw());

// 頭像。有背景的話，圓框裡就是那片會動的背景；戴星座稱號的，外面多一圈星星
export const Face = ({ d, size = 48, label }) => { const back = backdrop(d.bg), t0 = titleOf(d.title), ring = t0?.rank > 3 && t0; return html`<${Art} w=${size} h=${size} every=${back || ring ? 90 : 1e9} deps=${[sig(d), size, d.bg, d.title]} label=${label} draw=${(x, w, h, t) => { back?.(x, w, h, t); T.put(x, still(d, { h, face: 1, turn: d.who === 'pet' ? 14 : -14, res: 3 }), w / 2, h / 2); if (ring) halo(x, ring, w, t); }} />`; };
const shadow = (x, a, b, r) => { x.fillStyle = 'rgba(40,24,70,.2)'; x.beginPath(); x.ellipse(a, b, r, r * .24, 0, 0, 7); x.fill(); };
// 一個或兩個公仔站在台上，左右拖可以轉
export function Stage({ dolls, w = 460, h = 260, foot = 22, mid, back, label, drag = true }) {   // foot：腳離下緣多遠；mid：一個人的時候站在哪。旁邊、下面有東西蓋住的話就閃開
  const s = useRef({ turn: 0, v: 0, x: null }).current, tall = Math.min(h * 1.06, ...dolls.map(d => (h - foot - 4) * FULL.size / reach(d).top)), gap = w / (dolls.length + 1);
  const down = e => { if (!drag) return; s.x = e.clientX; s.v = 0; const move = q => { s.v = (q.clientX - s.x) * .7; s.turn += s.v; s.x = q.clientX; }, end = () => { s.x = null; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); }; addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end); };
  return html`<div class="stage" onPointerDown=${down}><${Art} w=${w} h=${h} live every=${32} deps=${[dolls.map(d => sig(d) + (d.title || '')).join()]} label=${label} draw=${(x, w, h, t) => {
    back?.(x, w, h, t); if (s.x == null) { s.turn += s.v; s.v *= .93; }
    dolls.forEach((d, i) => { const X = mid || gap * (i + 1) - (dolls.length === 1 ? 10 : 0), Y = h - foot; const badge = titleOf(d.title); shadow(x, X + 4, Y + 2, tall * .17); aura(x, badge, X, Y, tall * .7, t, 0); drawDoll(x, d, X, Y, tall, { t: t + i * .7, turn: s.turn + (d.who === 'pet' ? 12 : -12), blink: (t + i) % 3.3 < .13 ? 1 : 0 }); aura(x, badge, X, Y, tall * .7, t, 1); });
  }} /></div>`;
}
