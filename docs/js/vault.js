// 月奢華松果箱的畫法：黑漆金邊的珠寶櫃、展示窗、鑽石鑰匙、鑰匙孔、抽屜。頁面（salon.js）和開獎動畫（gilded.js）共用
import { drawDoll } from './doll.js';
import { gem } from './facet.js';
import { fr, glow, rays, rgba, starry, TAU } from './fx.js';
import { rideOf } from './garage.js';
import { ridePic } from './transit.js';

const { sin, cos, PI, min, max } = Math;
export const LACQ = ['#08060F', '#151024', '#2A2144'], GILT = ['#FFF6D2', '#F2CC6B', '#B8842E', '#6A4514'];
export const lerp = (a, b, k) => a + (b - a) * k, ease = k => 1 - (1 - max(0, min(1, k))) ** 3, soft = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
// 金屬：一條亮、一條暗，斜斜地走過去
export const gilt = (x, X0, Y0, X1, Y1, t = 0) => { const g = x.createLinearGradient(X0, Y0, X1, Y1), s = fr(t * .12); [[0, 2], [.22, 1], [.34, 0], [.46, 1], [.7, 2], [.84, 3], [1, 1]].forEach(([p, i]) => g.addColorStop(p, GILT[i])); if (t) { g.addColorStop(max(0, min(1, s * 1.4 - .2)), '#FFFFFF'); } return g; };
export const trace = (x, w, c, f) => { x.strokeStyle = c; x.lineWidth = w; x.lineJoin = x.lineCap = 'round'; x.beginPath(); f(); x.stroke(); };
export const fill = (x, c, f) => { x.fillStyle = c; x.beginPath(); f(); x.fill(); };
// 黑漆：很深的紫，斜斜一道反光
export const lacquer = (x, X, Y, w, h) => { const g = x.createLinearGradient(X, Y, X + w * .4, Y + h); g.addColorStop(0, LACQ[2]); g.addColorStop(.3, LACQ[1]); g.addColorStop(.52, '#241B3C'); g.addColorStop(.6, LACQ[1]); g.addColorStop(1, LACQ[0]); return g; };
// 藤蔓一樣的金線：從 (0,0) 往右長，k 是長到哪
export const scroll = (x, X, Y, s, dir = 1, k = 1, t = 0) => { x.save(); x.translate(X, Y); x.scale(s * dir, s); const c = gilt(x, 0, -20, 90, 24, t); trace(x, 3, c, () => { x.moveTo(0, 0); x.bezierCurveTo(22 * k, -20 * k, 48 * k, -14 * k, 62 * k, 0); x.bezierCurveTo(72 * k, 11 * k, 58 * k, 20 * k, 52 * k, 11 * k); }); trace(x, 2, c, () => { x.moveTo(20 * k, -11 * k); x.bezierCurveTo(28 * k, -27 * k, 46 * k, -29 * k, 50 * k, -20 * k); x.moveTo(34 * k, -13 * k); x.bezierCurveTo(38 * k, 4 * k, 26 * k, 13 * k, 20 * k, 5 * k); }); for (const [a, b, r] of [[52, 11, 3], [50, -20, 2.6], [20, 5, 2.4]]) fill(x, GILT[1], () => x.arc(a * k, b * k, r, 0, 7)); x.restore(); };
// 絨布簾子：從旁邊束起來。side -1 左、1 右；open 0 全部關上、1 收好
export const curtain = (x, X, Y, w, h, ink, side, open, t) => {
  const n = 7, W = w * lerp(1.04, .27, open); x.save(); x.beginPath(); x.rect(min(X, X - side * W) - 1, Y, W + 2, h); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, pinch = y => { const k = y / h, waist = open * .62 * Math.exp(-(((k - .56) / .24) ** 2)); return 1 - waist; }, sway = y => sin(t * 1.3 + i * .8 + y * .02) * 1.6 * (y / h), at = (u, y) => [X - side * W * u * pinch(y) + sway(y), Y + y], g = x.createLinearGradient(X - side * W * a, 0, X - side * W * b, 0); g.addColorStop(0, ink[0]); g.addColorStop(.45, ink[1]); g.addColorStop(.62, ink[1]); g.addColorStop(1, ink[0]); x.fillStyle = g; x.beginPath(); for (let y = 0; y <= h; y += h / 12) x.lineTo(...at(a, y)); for (let y = h; y >= 0; y -= h / 12) x.lineTo(...at(b, y)); x.closePath(); x.fill(); }
  x.fillStyle = 'rgba(8,4,16,.28)'; x.fillRect(min(X, X - side * W), Y, W, h * .12); if (open > .5) { const Yt = Y + h * .56, r = W * .42; trace(x, 5, gilt(x, X, Yt - 6, X - side * r, Yt + 6), () => { x.moveTo(X, Yt - 5); x.quadraticCurveTo(X - side * r * .6, Yt + 8, X - side * r * .98, Yt - 3); }); fill(x, GILT[1], () => x.arc(X - side * r * .5, Yt + 6, 4.4, 0, 7)); for (let i = 0; i < 5; i++) trace(x, 1.6, GILT[1 + i % 2], () => { x.moveTo(X - side * r * .5 + (i - 2) * 1.8, Yt + 9); x.lineTo(X - side * r * .5 + (i - 2) * 2.8 + sin(t * 1.6) * 1.4, Yt + 26); }); } x.restore();
};
// 一格抽屜的正面。k：拉出來多少（0 到 1）；lit：從縫裡漏出來的光
export const drawer = (x, X, Y, w, h, k, ink, lit, t, no, big = 1) => {
  const d = h * .5 * k; if (lit) glow(x, X + w / 2, Y + h / 2, w * (.7 + .5 * lit), lit > 1 ? '#FFE9A8' : ink[2], .9 * min(1, lit));
  if (k > 0) { fill(x, ink[0], () => x.roundRect(X + 2, Y, w - 4, h, 3 * big)); const g = x.createLinearGradient(0, Y, 0, Y + h * .8); g.addColorStop(0, rgba(ink[2], .2 + .8 * min(1, lit))); g.addColorStop(1, ink[1]); x.fillStyle = g; x.beginPath(); x.roundRect(X + 4, Y + 2, w - 8, h * .8, 2 * big); x.fill(); }
  const y = Y + d, s = 1 + .05 * k; x.save(); x.translate(X + w / 2, y + h / 2); x.scale(s, s); x.fillStyle = lacquer(x, -w / 2, -h / 2, w, h); x.beginPath(); x.roundRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, 3.4 * big); x.fill(); x.strokeStyle = gilt(x, -w / 2, -h / 2, w / 2, h / 2); x.lineWidth = 1.5 * big; x.stroke(); x.strokeStyle = 'rgba(242,204,107,.34)'; x.lineWidth = .8 * big; x.beginPath(); x.roundRect(-w / 2 + 4 * big, -h / 2 + 4 * big, w - 8 * big, h - 8 * big, 2 * big); x.stroke();
  if (no) { x.fillStyle = GILT[1]; x.font = `700 ${h * .26}px GoRound, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(no, 0, -h * .17); } const g = x.createRadialGradient(-1.4 * big, h * .16, .4, 0, h * .2, h * .13); g.addColorStop(0, GILT[0]); g.addColorStop(.5, GILT[1]); g.addColorStop(1, GILT[3]); x.fillStyle = g; x.beginPath(); x.arc(0, h * .2, h * .1, 0, 7); x.fill(); x.restore();
};
// 鑽石鑰匙。(X, Y) 是頭的中心，q 是整支轉幾度，s 是大小，head：正面插進鎖孔，只看得到頭
export function key(x, X, Y, s, q, t, m, { head = 0, spark = 1 } = {}) {
  x.save(); x.translate(X, Y); x.rotate(q); x.scale(s, s); if (spark) glow(x, 0, 0, 58, '#FFFFFF', .34 * spark);
  if (head < 1) { x.save(); x.globalAlpha *= 1 - head; const g = gilt(x, -7, 0, 7, 0); fill(x, g, () => x.roundRect(-4.6, 22, 9.2, 92, 4)); for (const y of [30, 38, 100]) fill(x, gilt(x, -9, 0, 9, 0), () => x.roundRect(-8, y, 16, 5, 2.4)); fill(x, g, () => x.arc(0, 116, 6.4, 0, 7));
    for (const [y, w, h] of [[74, 20, 7], [85, 13, 5], [94, 24, 8]]) { fill(x, g, () => x.rect(3, y, w - 7, h)); x.save(); x.translate(w - 2, y + h / 2); fill(x, '#EAF6FF', () => { x.moveTo(-5, 0); x.lineTo(0, -6); x.lineTo(5, 0); x.lineTo(0, 6); }); fill(x, '#A9D4F6', () => { x.moveTo(-5, 0); x.lineTo(0, 6); x.lineTo(5, 0); }); x.restore(); } x.restore(); }
  for (let i = 0; i < 3; i++) { const a = -PI / 2 + (i - 1) * TAU / 3.2, X2 = cos(a) * 23, Y2 = sin(a) * 23; fill(x, gilt(x, X2 - 12, Y2 - 12, X2 + 12, Y2 + 12), () => { x.arc(X2, Y2, 12.6, 0, 7); x.moveTo(X2 + 6.4, Y2); x.arc(X2, Y2, 6.4, 0, 7, true); }); gem(x, m, X2, Y2, 5.4, -q); }
  fill(x, gilt(x, -22, -22, 22, 22, t), () => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 23.6 : 21.4; x.lineTo(cos(a) * r, sin(a) * r); } x.closePath(); }); fill(x, LACQ[0], () => x.arc(0, 0, 17.4, 0, 7)); gem(x, m, 0, 0, 15.6, -q); x.restore();
  if (spark) for (let i = 0; i < 4; i++) { const k = max(0, sin(t * 2.2 + i * 1.7)) ** 4; starry(x, X + cos(i * 2.1 + .4) * 24 * s, Y + sin(i * 2.1 + .4) * 24 * s, 9 * s * k * spark, '#FFFFFF', k); }
}
// 鑰匙孔：外面一圈會跟著轉的金刻度。turn 是轉了多少（0 到 1）
export function keyhole(x, X, Y, r, turn, t, ink, hot = 0, lit = turn) {
  glow(x, X, Y, r * 2.4, ink[1], .3 + .5 * hot); fill(x, gilt(x, X - r, Y - r, X + r, Y + r), () => x.arc(X, Y, r, 0, 7)); fill(x, LACQ[0], () => x.arc(X, Y, r * .88, 0, 7)); for (let i = 0; i < 50; i++) { const a = i / 50 * TAU + turn * TAU * .5, on = i / 50 < lit; trace(x, r * .034, on ? '#FFFFFF' : rgba(GILT[1], .75), () => { x.moveTo(X + cos(a) * r * (i % 5 ? .8 : .74), Y + sin(a) * r * (i % 5 ? .8 : .74)); x.lineTo(X + cos(a) * r * .85, Y + sin(a) * r * .85); }); }
  fill(x, gilt(x, X - r * .6, Y - r * .6, X + r * .6, Y + r * .6, t), () => { for (let i = 0; i < 24; i++) { const a = i / 24 * TAU - turn * TAU * .25, k = r * (i % 2 ? .66 : .61); x.lineTo(X + cos(a) * k, Y + sin(a) * k); } x.closePath(); }); fill(x, lacquer(x, X - r * .5, Y - r * .5, r, r), () => x.arc(X, Y, r * .52, 0, 7)); fill(x, hot ? ink[2] : '#020106', () => { x.arc(X, Y - r * .1, r * .17, 0, 7); x.moveTo(X - r * .07, Y); x.lineTo(X + r * .07, Y); x.lineTo(X + r * .14, Y + r * .32); x.lineTo(X - r * .14, Y + r * .32); });
}
// 展示窗裡的那一樣：車、列車、車站在自己的路上；人站在圓台上，慢慢轉
export function exhibit(x, id, X, Y, w, h, t, ink, look = {}) {
  x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.translate(X, Y);
  if (rideOf(id)) ridePic(id, x, w, h, t); else {
    const g = x.createRadialGradient(w / 2, h * .4, 10, w / 2, h * .5, w * .7); g.addColorStop(0, ink[1]); g.addColorStop(1, ink[0]); x.fillStyle = g; x.fillRect(0, 0, w, h); rays(x, w / 2, h * .46, w * .8, 14, t * .08, ink[2], .22);
    for (const k of [-1, 1]) { const g = x.createLinearGradient(w / 2 + k * w * .4, 0, w / 2, h); g.addColorStop(0, 'rgba(255,250,226,.55)'); g.addColorStop(1, 'rgba(255,250,226,0)'); fill(x, g, () => { x.moveTo(w / 2 + k * w * .38 - 8, -4); x.lineTo(w / 2 + k * w * .38 + 8, -4); x.lineTo(w / 2 - k * w * .04 + 58, h * .94); x.lineTo(w / 2 - k * w * .04 - 58, h * .94); }); }
    fill(x, gilt(x, w / 2 - 84, 0, w / 2 + 84, 0), () => x.ellipse(w / 2, h * .925, 84, 17, 0, 0, 7)); fill(x, LACQ[1], () => x.ellipse(w / 2, h * .915, 78, 14.6, 0, 0, 7)); trace(x, 1.6, rgba(ink[2], .8), () => x.ellipse(w / 2, h * .915, 66, 11.6, 0, 0, 7));
    drawDoll(x, { who: 'pet', wear: { dog: `${id}.0` }, ...look }, w / 2, h * .925, h * .84, { t, turn: 16 * sin(t * .5) });
  } x.restore();
}
