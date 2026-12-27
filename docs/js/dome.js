// 校園天文台：圓頂慢慢轉，晚上打開那條縫、伸出望遠鏡。周圍十二格剛好放星座賞的十二座星宮，有了哪一座，圓頂外面那圈黃道就亮哪一個星座
import { html } from '../vendor/preact-htm.js';
import { DOME, PITCH, SEAT } from './campus.js';
import { glow, rgba, rnd, starry } from './fx.js';
import { GOODS } from './goods.js';
import { SIGNS } from './signs.js';
import { kit, put, sprite } from './town.js';

const { P, A, poly, oval, cyl, line, box, L, lite, dark, col, lit, SHADE, pen } = kit, { sin, cos, PI, max, min, abs } = Math, TAU = PI * 2, K = A * Math.SQRT2;   // K：地上一格的長度，在畫面上左右是幾像素
export const TWELVE = Object.values(SIGNS), HOUSE = Object.fromEntries(Object.values(GOODS).filter(g => SEAT[g.id]).map(g => [g.limit, g.id]));   // 哪個星座是哪一座星宮
const R = 1.5, TOP = 84, BIG = R * K, C = '#F4EDE2', V = '#6A4AA8', G = '#F2C25A';
// 房子不會動的部分：兩層圓的石階、柱子、窗、陽台、門、兩支給大家用的小望遠鏡
const body = () => {
  oval(26, 12, 2.5 * K, 1.25 * K, SHADE, 2); cyl(0, 0, 2.3, 0, 7, '#D9CFE8'); cyl(0, 0, 2.04, 7, 7, '#EDE6F5'); cyl(0, 0, R, 14, 58, C);
  const at = (q, r, z) => { const [x, y] = [sin(q) * r * K, cos(q) * r * K / 2]; return [x, y - z]; };
  for (let i = -4; i <= 4; i++) { const q = i * .36 + .18, w = .1; if (abs(q) > 1.5) continue; poly([at(q - w, R + .01, 26), at(q + w, R + .01, 26), at(q + w, R + .01, 54), at(q, R + .01, 61), at(q - w, R + .01, 54)], lit() ? '#FFD98A' : '#8FB4D8', .6, lit() ? 1 : 0); }
  for (let i = -4; i <= 4; i++) { const q = i * .36, [x, y] = at(q, R + .03, 14), [, y2] = at(q, R + .03, 70); line([[x, y], [x, y2]], abs(i) > 2 ? '#D8CCBE' : '#FFFFFF', 6 * cos(q) + 1.4); }
  cyl(0, 0, R + .1, 70, 7, V); cyl(0, 0, R + .02, 77, 5, '#E4DDF2'); for (let i = -9; i <= 9; i++) { const q = i * .165, [x, y] = at(q, R + .1, 77); line([[x, y], [x, y - 8]], '#FFFFFF', 1.5); } g2(at, R + .1, 85, '#FFFFFF', 1.8);
  // 正面的門、招牌和階梯
  poly([at(-.17, R + .03, 14), at(.17, R + .03, 14), at(.17, R + .03, 42), at(.09, R + .03, 50), at(-.09, R + .03, 50), at(-.17, R + .03, 42)], '#5A3A7E', 1); line([at(0, R + .04, 14), at(0, R + .04, 48)], G, 1.4); poly([at(-.13, 1.62, 14), at(.13, 1.62, 14), at(.12, 2.02, 14), at(-.12, 2.02, 14)], '#FFFFFF', 1); for (let i = 0; i < 4; i++) { const [x, y] = at(0, 2.05 + i * .1, 14 - i * 3.5), w = 25 + i * 2; poly([[x - w, y], [x + w, y], [x + w, y + 7], [x - w, y + 7]], i % 2 ? '#D9CFE8' : '#E9E1F4', .6); poly([[x - w, y], [x + w, y], [x + w, y + 2.6], [x - w, y + 2.6]], '#FFFFFF', .6); }
  { const [x, y] = at(0, R + .16, 62), g = pen(); poly([[x - 37, y - 9], [x + 37, y - 9], [x + 37, y + 8], [x - 37, y + 8]], '#2B2A66', 2); g.fillStyle = col('#FFE7A6', 1); g.font = '700 13px GoRound, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('松鼠天文台', x, y); }
  for (const k of [-1, 1]) { const [x, y] = [k * 118, 62]; for (const d of [-7, 0, 7]) line([[x, y - 20], [x + d, y + (d ? 1 : 3)]], '#6A5A7A', 2.2); line([[x - k * 3, y - 19], [x + k * 12, y - 35]], '#FFFFFF', 7); line([[x + k * 9, y - 32], [x + k * 13, y - 36]], G, 8); }
};
const g2 = (at, r, z, c, w) => line(Array.from({ length: 21 }, (_, i) => at((i - 10) * .157, r, z)), c, w);
// 圓頂上的一點：q 是繞一圈的角度（0 正對我們）、e 是多高（0 底、90 度頂）
const on = (q, e, r = BIG) => [r * cos(e) * sin(q), -TOP + r * cos(e) * cos(q) * .5 - r * sin(e) * .866];
function drawDome(c, t, tn) {
  const night = tn !== 'day', turn = sin(t * .11) * .75, arc = (q, r, from = 0, to = PI / 2) => { for (let i = 0; i <= 14; i++) c.lineTo(...on(q, from + (to - from) * i / 14, r)); };
  const g = c.createRadialGradient(-BIG * .4, -TOP - BIG * .62, 6, 0, -TOP - BIG * .3, BIG * 1.25), tone = (d, m, n) => (tn === 'day' ? d : tn === 'dusk' ? m : n); g.addColorStop(0, tone('#FFFFFF', '#FFEFE6', '#C6CCF4')); g.addColorStop(.55, tone('#D9DFEE', '#E2C6D8', '#7E86C6')); g.addColorStop(1, tone('#A7B0D0', '#A083B4', '#3D4390'));
  c.fillStyle = g; c.beginPath(); c.arc(0, -TOP, BIG, PI, 0); c.ellipse(0, -TOP, BIG, BIG / 2, 0, 0, PI); c.fill();
  c.lineWidth = 1.2; c.strokeStyle = tone('rgba(110,120,165,.42)', 'rgba(120,80,130,.42)', 'rgba(20,22,70,.5)'); for (let i = 0; i < 18; i++) { const q = turn + i * TAU / 18, w = ((q + PI) % TAU + TAU) % TAU - PI; if (abs(w) > 1.5) continue; c.beginPath(); arc(q, BIG); c.stroke(); } for (const e of [.42, .86]) { c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(...on(-1.5 + i * .15, e)); c.stroke(); }
  // 打開的那一條
  const w = night ? .15 : .035; c.fillStyle = night ? '#191642' : tone('#8E98BE', '#8A6C9E', '#191642'); c.beginPath(); arc(turn - w, BIG + .6, .04, PI / 2); arc(turn + w, BIG + .6, PI / 2, .04); c.fill();
  if (night) { const [a, b] = on(turn, .3, BIG * .8), [x, y] = on(turn, .86, BIG * .93), l = Math.hypot(x - a, y - b), q = c.createLinearGradient(a, b, x + (x - a) * 3.4, y + (y - b) * 3.4); q.addColorStop(0, 'rgba(255,236,170,0)'); q.addColorStop(.25, 'rgba(255,240,190,.4)'); q.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = q; const nx = -(y - b) / l, ny = (x - a) / l; c.beginPath(); c.moveTo(x - nx * 7, y - ny * 7); c.lineTo(x + (x - a) * 3.4 - nx * 44, y + (y - b) * 3.4 - ny * 44); c.lineTo(x + (x - a) * 3.4 + nx * 44, y + (y - b) * 3.4 + ny * 44); c.lineTo(x + nx * 7, y + ny * 7); c.fill();
    c.save(); c.beginPath(); arc(turn - w, BIG + .6, .04, PI / 2); arc(turn + w, BIG + .6, PI / 2, .04); c.clip(); c.lineCap = 'butt'; for (const [s, W, k] of [['#3A3570', 21, 1], ['#EEF1FF', 16, 1], ['#C3CCEC', 6, 1], ['#F2C25A', 18, .2]]) { c.strokeStyle = s; c.lineWidth = W; c.beginPath(); c.moveTo(x + (a - x) * k, y + (b - y) * k); c.lineTo(x, y); c.stroke(); } glow(c, x, y, 26, '#FFF1B8', .85); c.restore(); }   // 望遠鏡在圓頂裡面，只從打開的縫看得到
  c.strokeStyle = tone('#FFFFFF', '#FFE9EE', '#AEB6F0'); c.lineWidth = 3.4; c.beginPath(); c.ellipse(0, -TOP, BIG, BIG / 2, 0, 0, PI); c.stroke();
}
// 圓頂外面的黃道環：十二個星座慢慢繞，有星宮的那幾個是金色的。先畫後面那半圈，畫完房子再畫前面
function ring(c, t, own, tn, front) {
  const n = own.filter(Boolean).length, all = n > 11, rx = 2.05 * K, ry = rx * .4, Y = -TOP - 46, spin = t * (all ? .22 : .07), dim = tn === 'day' ? '#7C78B8' : '#B9B4F0', arc = (w, s) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.ellipse(0, Y, rx, ry, -.1, front ? 0 : PI, front ? PI : TAU); c.stroke(); };
  arc(all ? 9 : 6, rgba(all ? '#FFD36B' : dim, .22)); arc(2, all ? '#FFE08A' : rgba(dim, .8));
  TWELVE.forEach((s, i) => {
    const q = spin + i / 12 * TAU, f = sin(q); if ((f >= 0) !== front) return; const x0 = cos(q) * rx, y0 = f * ry, x = x0 * cos(.1) + y0 * sin(.1), y = Y + y0 * cos(.1) - x0 * sin(.1), k = .74 + .26 * f, has = own[i], Z = 34 * k; c.save(); c.translate(x, y); c.globalAlpha = has ? 1 : .5 * k;
    if (has) glow(c, 0, 0, 24 * k, '#FFD36B', .7); c.fillStyle = has ? '#3A2A7A' : rgba('#2A2660', .7); c.beginPath(); c.arc(0, 0, 15 * k, 0, 7); c.fill(); c.strokeStyle = has ? '#FFE08A' : dim; c.lineWidth = 1.5; c.stroke(); const at = p => [(p[0] / 100 - .5) * Z * .62, (p[1] / 100 - .5) * Z * .62]; c.lineWidth = 1.1; for (const [a, b] of s.lines) { c.beginPath(); c.moveTo(...at(s.stars[a])); c.lineTo(...at(s.stars[b])); c.stroke(); }
    c.fillStyle = has ? '#FFFFFF' : dim; for (const p of s.stars) { c.beginPath(); c.arc(...at(p), 1.5 * k, 0, 7); c.fill(); } c.restore();
  });
}
// (x, y) 是天文台中心在畫面上的位置，z 縮放，own：十二座星宮有沒有
export function observatory(ctx, x, y, z, t, tn, res, own) {
  const s = sprite('observ', 380, 330, 190, 220, res, tn, body); ctx.save(); ctx.translate(x, y); ctx.scale(z, z); ring(ctx, t, own, tn, false); ctx.restore(); put(ctx, s, x, y, z); ctx.save(); ctx.translate(x, y); ctx.scale(z, z); drawDome(ctx, t, tn); ring(ctx, t, own, tn, true);
  if (own.every(Boolean)) for (let i = 0; i < 10; i++) { const k = (t * .16 + rnd(i)) % 1; starry(ctx, (rnd(i + 3) - .5) * 260, -40 - k * 260, 5 + 4 * rnd(i + 6), '#FFE9A8', sin(k * PI)); }
  ctx.restore(); return s;
}
// 地上的星座廣場：座標是一格一格的世界座標，(a, b) 左上角、w × h 大。十二個圓台上刻著各自的星座
export function plaza(x, a, b, w, h, { rect, dot, run, th }) {
  const cx = a + w / 2, cy = b + h / 2, N = th.night ? '#23235C' : '#343A86', N2 = th.night ? '#2F3078' : '#454C9E', gold = '#F2C25A', at = (q, r) => [cx + cos(q) * r, cy + sin(q) * r];
  rect(x, th.lawn, a, b, w, h, .8); rect(x, '#E3DAEE', a + .2, b + .2, w - .4, h - .4, 2.9); rect(x, '#F6F1FB', a + .32, b + .32, w - .64, h - .64, 2.8); rect(x, N, a + .5, b + .5, w - 1, h - 1, 2.6); dot(x, N2, cx, cy, 4.3);
  run(x, '#E3DAEE', 1.5, [[cx + 1.6, cy + 1.6], [a + w - .5, b + h - .5]]); run(x, '#F6F1FB', 1.2, [[cx + 1.6, cy + 1.6], [a + w - .3, b + h - .3]]); for (let i = 0; i < 7; i++) { const q = 3.4 + i * .46; run(x, '#D9CFE8', .05, [[cx + q + .42, cy + q - .42], [cx + q - .42, cy + q + .42]]); }
  for (let i = 0; i < 90; i++) { const q = i * 2.399, r = 2.7 + (i * .618 % 1) * 3.9, [X, Y] = at(q, r); if (X > a + .7 && X < a + w - .7 && Y > b + .7 && Y < b + h - .7 && !(X - cx > 1 && abs(X - cx - Y + cy) < 1.2)) dot(x, i % 5 ? '#C9CCF6' : '#FFFFFF', X, Y, i % 7 ? .03 : .055); }
  for (const [r, d] of [[4.3, 0], [3.95, [.18, .12]], [2.62, 0]]) run(x, gold, .05, Array.from({ length: 73 }, (_, i) => at(i / 72 * TAU, r)), d ? { dash: d } : {}); for (let i = 0; i < 60; i++) run(x, gold, i % 5 ? .025 : .05, [at(i / 60 * TAU, 4.3), at(i / 60 * TAU, i % 5 ? 4.18 : 4.06)]);
  TWELVE.forEach(s => { const [i, j] = SEAT[HOUSE[s.id]], X = i * PITCH + 1, Y = j * PITCH + 1, q = Math.atan2(Y - cy, X - cx), at2 = p => [X + (p[0] / 100 - .5) * 1.5, Y + (p[1] / 100 - .5) * 1.5]; run(x, gold, .05, [at(q, 2.62), at(q, Math.hypot(X - cx, Y - cy) - 1.15)]); dot(x, gold, X, Y, 1.18); dot(x, '#4C4FA8', X, Y, 1.1); dot(x, '#5A5DBB', X - .1, Y - .1, .9); for (const [m, n] of s.lines) run(x, gold, .035, [at2(s.stars[m]), at2(s.stars[n])]); for (const p of s.stars) dot(x, '#FFFFFF', ...at2(p), .07); });
}
// 地圖上一格一格的座標換成中心點
export const HEART = [DOME[0] * PITCH + 1, DOME[1] * PITCH + 1];
