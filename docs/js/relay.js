// 成為小行星到處都會用到的小零件：衛星、碟形天線、八木天線、雜訊、小行星、心跳一樣的波形。只靠 fx.js，建築、背景、抽獎畫面都能拿
import { fr, rgba, rnd } from './fx.js';

const { sin, abs, PI, floor } = Math, Y = '#F6C64A', W = '#FFFFFF', STEEL = '#8FA0BC';
const ln = (c, p, s, w) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); }, rr = (c, x, y, w, h, r, s) => { c.fillStyle = s; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, blob = (c, x, y, u, v, s) => { c.fillStyle = s; c.beginPath(); c.ellipse(x, y, u, v, 0, 0, 7); c.fill(); };
// 飛鼠號：中間三格、兩邊太陽能板、上面兩根天線
export const sat = (c, x, y, s, q = 0, w = 1) => { c.save(); c.translate(x, y); c.rotate(q); c.scale(s, s); for (const k of [-1, 1]) { ln(c, [[k * 4, -5], [k * 7, -5]], STEEL, 1.4); rr(c, k > 0 ? 7 : -7 - 17 * w, -10, 17 * w, 10, 1, '#24387E'); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) rr(c, (k > 0 ? 7.8 : -6.2 - 17 * w) + i * 4.1 * w, -9.2 + j * 4.6, 3.3 * w, 3.8, .4, (i + j) % 2 ? '#3A62C4' : '#5A86E8'); ln(c, [[k * 2, -11], [k * 7, -22]], '#E9EDF6', 1); } rr(c, -4.6, -12, 9.2, 24, 1.2, '#D9DEE9'); rr(c, -4.6, -12, 3, 24, 1, '#F4F6FB'); rr(c, -4.6, -4.6, 9.2, 1.2, 0, Y); rr(c, -4.6, 3.6, 9.2, 1.2, 0, Y); blob(c, 0, 8, 2.2, 2.2, '#2B2F3A'); blob(c, -.7, 7.3, .7, .7, '#BFE0FF'); c.restore(); };
// 碟形天線：a 朝哪邊（0 朝上，往右是正的）、o 正面張開多少
export const dish = (c, x, y, r, a, o = .4, k = W) => { c.save(); c.translate(x, y); c.rotate(a); const g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, '#C9D3E6'); g.addColorStop(1, '#6E7E9E'); c.fillStyle = g; c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, r * 1.05, r, 0); c.fill(); const q = c.createRadialGradient(-r * .3, -r * o * .2, r * .1, 0, 0, r); q.addColorStop(0, k); q.addColorStop(1, '#B7C4DC'); c.fillStyle = q; c.beginPath(); c.ellipse(0, 0, r, r * o, 0, 0, 7); c.fill(); c.strokeStyle = STEEL; c.lineWidth = r * .05; c.stroke(); c.lineWidth = r * .025; for (const e of [.4, .7]) { c.beginPath(); c.ellipse(0, 0, r * e, r * o * e, 0, 0, 7); c.stroke(); } for (const [u, v] of [[-.72, .1], [.72, .1], [0, .8]]) ln(c, [[u * r, v * r * o], [0, -r * .8]], '#5E6C8A', r * .045); blob(c, 0, -r * .8, r * .1, r * .13, '#E2574C'); c.restore(); };
// 八木天線：一根桿子、一排橫的
export const yagi = (c, x, y, l, a, s = '#D9DEE9') => { c.save(); c.translate(x, y); c.rotate(a); ln(c, [[0, 0], [0, -l]], STEEL, 2); for (let i = 0; i < 6; i++) { const w = l * (.3 - i * .028), h = -l * (.08 + i * .175); ln(c, [[-w, h], [w, h]], s, 1.7); } c.restore(); };
// 螢幕上的雜訊
export const snowy = (c, w, h, t, n = 60, a = 1) => { const k = floor(t * 12); for (let i = 0; i < n; i++) { const v = rnd(i * 3 + k * 7); c.fillStyle = rgba(v > .5 ? '#FFFFFF' : '#1A2030', a * (.25 + .6 * rnd(i + k))); c.fillRect(rnd(i + k * 13) * w, rnd(i + 40 + k * 5) * h, 1 + rnd(i) * 4, 1.1); } };
// 三腳架上的望遠鏡。q 是抬多高（0 是水平朝右）
export const scope = (c, X, Y, s, q) => {
  c.save(); c.translate(X, Y); c.scale(s, s); c.lineCap = 'round'; c.strokeStyle = '#8A6A4A'; c.lineWidth = 3.4; for (const k of [-13, 13, 1]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(k, 36); c.stroke(); } c.rotate(-q); const f = (a, b, w, h, r, k) => { c.fillStyle = k; c.beginPath(); c.roundRect(a, b, w, h, r); c.fill(); };
  f(-31, -2.6, 10, 5.2, 1.6, '#2A2F4A'); f(-22, -5.4, 46, 10.8, 3, '#F4F6FB'); f(-22, 1.6, 46, 3.8, 2, '#C3CCE0'); f(22, -7.6, 13, 15.2, 2.4, '#3A4A86'); f(-8, -6.2, 4, 12.4, 1, '#F2B632'); f(11, -6.2, 4, 12.4, 1, '#F2B632'); f(-15, -10.4, 15, 3.6, 1.6, '#3A4A86'); blob(c, 0, 0, 4.6, 4.6, '#F2B632'); c.restore();
};
// 一顆小行星，s = 1 的時候半徑差不多 44。seed 一樣，長相就一樣
export const rock = (c, X, Y, s, seed, t) => {
  c.save(); c.translate(X, Y); c.scale(s, s); c.save(); c.rotate(t * .1); c.beginPath(); for (let i = 0; i <= 26; i++) { const q = i / 26 * PI * 2, k = 44 * (1 + .1 * sin(q * 3 + seed) + .06 * sin(q * 5 + seed * 2)); c.lineTo(Math.cos(q) * k, sin(q) * k * .88); } c.fillStyle = '#A98A9A'; c.fill(); c.clip(); for (let i = 0; i < 9; i++) { const a = (rnd(i + seed) - .5) * 80, b = (rnd(i + seed + 9) - .5) * 70, q = 4 + rnd(i + seed + 3) * 9; blob(c, a, b, q, q * .8, 'rgba(70,46,90,.45)'); blob(c, a + 1.4, b + 1.6, q * .8, q * .6, 'rgba(230,206,210,.4)'); } c.restore();
  const g = c.createRadialGradient(-20, -22, 6, 0, 0, 54); g.addColorStop(0, 'rgba(255,250,235,.55)'); g.addColorStop(.5, 'rgba(255,240,220,0)'); g.addColorStop(1, 'rgba(20,12,60,.65)'); blob(c, 0, 0, 48, 48, g); c.restore();
};
export const beep = (x, t) => { const u = fr(x - t * .5); return u > .42 && u < .58 ? -sin((u - .42) / .16 * PI * 3) * (1 - abs(u - .5) * 8) : .06 * sin(x * 40 + t * 9); };   // 一段心跳一樣的波形
