// 專屬姿勢共用的筆：排影格的 seq，和畫在人前面、後面的平面特效。單位跟身體一樣，腳底是 (0, 0)、往上是負的
import { LOOP } from './cast.js';
import { pic, spot } from './figure.js';

const { sin, cos, PI, min, max, abs, floor, hypot, atan2 } = Math;
export const TAU = PI * 2, LONG = 3, lim = v => min(1, max(0, v)), seg = (p, a, b) => lim((p - a) / (b - a)), ease = k => k * k * (3 - 2 * k), out = k => 1 - (1 - lim(k)) ** 3, bump = k => (k <= 0 || k >= 1 ? 0 : sin(k * PI)), mixv = (a, b, k) => a.map((v, i) => v + ((b[i] ?? 0) - v) * k), rnd = n => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x); }, fr = v => v - floor(v), rgba = (h, a) => `rgba(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))},${a})`;
export const clock = t => fr(t / (LOOP * LONG));   // 這一圈演到哪，0 到 1
// 排影格：[幾分之幾的時候, 姿勢, 怎麼過去]。數字和角度慢慢變過去，表情、手勢到了才換。第三個是 1 就是一口氣衝過去（出拳、砸下來）
export const seq = (base, rows) => p => {
  let i = rows.length - 1; while (i > 0 && rows[i][0] > p) i--; const [t0, a] = rows[i], [t1, b, snap] = rows[(i + 1) % rows.length], end = t1 > t0 ? t1 : 1 + t1, k0 = lim((p - t0) / (end - t0 || 1)), k = snap ? k0 ** 3 : ease(k0), A = { ...base, ...a }, B = { ...base, ...b }, o = { ...A };
  for (const f in { ...A, ...B }) { const u = A[f], v = B[f]; if (Array.isArray(u) || Array.isArray(v)) { const n = max(u?.length || 0, v?.length || 0), x = Array.from({ length: n }, (_, j) => u?.[j] ?? 0); o[f] = mixv(x, v || [], k); } else if (typeof (u ?? v) === 'number') o[f] = (u ?? 0) + ((v ?? 0) - (u ?? 0)) * k; else if (k0 > .7 && f in B) o[f] = v; } return o;
};
export const glow = (c, x, y, r, col, a) => { if (a <= 0 || r <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, min(1, a))); g.addColorStop(.45, rgba(col, min(1, a) * .4)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
export const line = (c, pts, w, s, close) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); c.stroke(); };
export const area = (c, pts, s) => { c.fillStyle = s; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
export const disc = (c, x, y, rx, ry, s, q = 0) => { c.fillStyle = s; c.beginPath(); c.ellipse(x, y, max(0, rx), max(0, ry), q, 0, 7); c.fill(); };
export const hoop = (c, x, y, rx, ry, w, s, a0 = 0, a1 = 7) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, max(0, rx), max(0, ry), 0, a0, a1); c.stroke(); };
export const spark = (c, x, y, r, s, a = 1, n = 4, q = 0) => { if (r <= 0 || a <= 0) return; c.save(); c.globalAlpha *= min(1, a); c.translate(x, y); c.rotate(q); c.fillStyle = s; c.beginPath(); for (let i = 0; i < n * 2; i++) { const e = i * PI / n, d = i % 2 ? r * .22 : r; c.lineTo(sin(e) * d, -cos(e) * d); } c.fill(); c.restore(); };
// 地上的衝擊波：k 從 0 到 1
export const shock = (c, k, col, r = 3.6, n = 3, y = 0) => { if (k <= 0 || k >= 1) return; for (let i = 0; i < n; i++) { const e = out(k * (1 - i * .16)), R = .4 + e * r * (1 - i * .18); hoop(c, 0, y, R, R * .27, .1 * (1 - k) + .012, rgba(i % 2 ? '#FFFFFF' : col, (1 - k) * .85)); } };
// 整片亮一下、整片暗下來。邊邊是淡掉的，畫布再大也看不到框
export const flash = (c, a, col = '#FFFFFF') => { if (a > 0) glow(c, 0, -3.4, 15, col, a * 1.7); };
export const dusk = (c, a, col) => { if (a <= 0) return; const g = c.createRadialGradient(0, -3.8, 3, 0, -3.8, 8.6); g.addColorStop(0, rgba(col, a)); g.addColorStop(.6, rgba(col, a * .82)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(-8.6, -12.4, 17.2, 17.2); };
// 一朵火：底在 (x, y)，三層，尖端會擺。cols 從外到裡
export const flame = (c, x, y, w, h, t, i, cols, a = 1) => cols.forEach((s, j) => { const k = 1 - j * .3, W = w * k, H = h * (1 - j * .24), e = .5 * w * sin(t * 7 + i * 2.1) + .2 * w * sin(t * 13 + i), g = c.createLinearGradient(0, y, 0, y - H); g.addColorStop(0, rgba(s, a)); g.addColorStop(.7, rgba(s, a * .9)); g.addColorStop(1, rgba(s, a * .25)); c.fillStyle = g; c.beginPath(); c.moveTo(x - W * .7, y); c.bezierCurveTo(x - W * 1.5, y - H * .3, x - W * .3 - e * .3, y - H * .55, x + e, y - H); c.bezierCurveTo(x + W * .5 - e * .2, y - H * .6, x + W * 1.5, y - H * .34, x + W * .7, y); c.quadraticCurveTo(x, y + W * .5, x - W * .7, y); c.fill(); });
// 一團雲：lit 是被閃電照亮多少
export const cloud = (c, x, y, w, dark, pale, lit = 0) => { for (const [s, d] of [[dark, 0], [pale, -.16]]) for (let i = 0; i < 6; i++) { const u = i / 5 - .5, r = w * (.2 + .13 * (1 - abs(u) * 2) + .05 * rnd(i + x * 3)); disc(c, x + u * w * .92, y + d * w + .07 * w * cos(i * 2.4), r * (d ? .82 : 1), r * (d ? .7 : .84), s); } if (lit > 0) glow(c, x, y + w * .1, w * .8, '#FFFFFF', lit); };
// 放射的光：從 (x, y) 往外 n 道
export const beams = (c, x, y, r, n, q, col, a, w = .1) => { if (a <= 0) return; c.save(); c.translate(x, y); c.rotate(q); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgba(col, min(1, a))); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; for (let i = 0; i < n; i++) { const e = i / n * TAU, d = w * (.6 + .8 * rnd(i)); c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(e - d) * r, sin(e - d) * r); c.lineTo(cos(e + d) * r, sin(e + d) * r); c.fill(); } c.restore(); };
// 往上飄或往下掉的小東西：draw(x, y, 大小 0–1, 第幾個)
export const swarm = (n, t, draw, { rise = .2, wide = 5.6, from = .2, to = -6 } = {}) => { for (let i = 0; i < n; i++) { const u = fr(t * rise * (.7 + rnd(i) * .6) + rnd(i + 11)); draw((rnd(i + 3) - .5) * wide + .14 * sin(t * 1.4 + i), from + (to - from) * u, bump(u) ** .6, i, u); } };
// 一顆大眼睛：open 0–1，lx、ly 看哪裡，cs 是 [最深, 深, 主色, 淡, 最亮]
export function eye(c, x, y, r, open, cs, lx = 0, ly = 0, slit = 1) {
  if (open <= .01) { c.strokeStyle = cs[2]; c.lineCap = 'round'; c.lineWidth = r * .028; c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x, y + r * .34, x + r, y); for (let i = -4; i <= 4; i++) { const u = i / 5, X = x + u * r, Y = y + r * .17 * (1 - u * u); c.moveTo(X, Y); c.lineTo(X + u * r * .1, Y + r * .12); } return c.stroke(); } c.save(); c.translate(x, y); const lid = () => { c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 1.16 * open, r, 0); c.quadraticCurveTo(0, r * 1.16 * open, -r, 0); }; lid(); c.fillStyle = '#F6F0FF'; c.fill(); c.save(); c.clip();
  const q = r * .5, X = lx * r * .3, Y = ly * r * .16, g = c.createRadialGradient(X, Y, q * .1, X, Y, q); g.addColorStop(0, cs[4]); g.addColorStop(.3, cs[3]); g.addColorStop(.72, cs[2]); g.addColorStop(1, cs[0]); c.fillStyle = g; c.beginPath(); c.arc(X, Y, q, 0, 7); c.fill(); c.strokeStyle = rgba(cs[4], .55); c.lineWidth = r * .012; for (let i = 0; i < 40; i++) { const e = i / 40 * TAU; c.beginPath(); c.moveTo(X + cos(e) * q * .34, Y + sin(e) * q * .34); c.lineTo(X + cos(e) * q * .92, Y + sin(e) * q * .92); c.stroke(); }
  c.fillStyle = '#0E0618'; c.beginPath(); c.ellipse(X, Y, q * .13 + q * .22 * (1 - slit), q * .62, 0, 0, 7); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(X - q * .34, Y - q * .4, q * .16, q * .2, -.4, 0, 7); c.fill(); c.fillStyle = rgba(cs[0], .4); c.fillRect(-r, -r * 1.2, r * 2, r * .75); c.restore(); lid(); c.strokeStyle = cs[0]; c.lineWidth = r * .05; c.stroke(); c.restore();
}
// 沿著一串點畫一條有粗細的帶子（龍的身體、緞帶）。pts：[x, y, 半徑]
export const ribbon = (c, pts, s) => { const L = [], R = []; pts.forEach(([x, y, r], i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1; L.push([x - dy / l * r, y + dx / l * r]); R.unshift([x + dy / l * r, y - dx / l * r]); }); area(c, [...L, ...R], s); };
export const aim = (a, b) => atan2(b[1] - a[1], b[0] - a[0]);
// ---------- 玄雷：黑色的閃電，外面包一圈會發光的邊。從 (x0, y0) 打到 (x1, y1)，w 多粗，s 是第幾種形狀 ----------
export function darkbolt(c, x0, y0, x1, y1, w, col, s, a = 1, twig = 2) {
  const n = 9, dx = x1 - x0, dy = y1 - y0, L = hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, pts = [[x0, y0]]; for (let i = 1; i < n; i++) { const k = i / n, d = (rnd(s + i * 7.3) - .5) * L * .2 * sin(k * PI) ** .5; pts.push([x0 + dx * k + nx * d, y0 + dy * k + ny * d]); } pts.push([x1, y1]);
  c.save(); c.globalAlpha *= a; c.lineJoin = 'miter'; c.lineCap = 'round'; const run = (W, st) => { c.strokeStyle = st; for (let i = 0; i < n; i++) { c.lineWidth = W * (1 - .55 * i / n); c.beginPath(); c.moveTo(...pts[i]); c.lineTo(...pts[i + 1]); c.stroke(); } };
  run(w * 5, rgba(col, .16)); run(w * 2.9, rgba(col, .5)); run(w * 1.75, '#FFFFFF'); run(w, '#0B0610');
  c.restore(); for (let j = 0; j < twig; j++) { const i = 2 + floor(rnd(s + j * 11) * (n - 4)), [a0, b0] = pts[i], q = atan2(dy, dx) + (rnd(s + j * 5) < .5 ? -1 : 1) * (.5 + rnd(s + j) * .5), l = L * (.16 + rnd(s + j * 3) * .2); darkbolt(c, a0, b0, a0 + cos(q) * l, b0 + sin(q) * l, w * .45, col, s + 40 + j * 9, a, 0); }
}
// ---------- 專屬姿勢檔（stellar、catwalk、lineup）共用 ----------
// 一個姿勢：代號、名稱、誰能做（人的代號、me、pet，lead 是六位同學）、怎麼動、背後和前面的光（多給一個 q：這一圈演到哪）、立體的道具
export const act = (id, name, who, move, { back, front, add } = {}, long = LONG, limit = 'radio') => { const q = t => fr(t / (LOOP * long)); return [id, name, who, 0, p => ({ ...move(p), ...(add && { add: f => add(f, p) }), ...(back && { back: (c, t) => back(c, t, q(t)) }), ...(front && { front: (c, t) => front(c, t, q(t)) }) }), limit, long]; };
export const many = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n * TAU)).flat(), both = f => [-1, 1].flatMap(f), hand = (f, k) => { const a = f.A.arms.find(q => q.k === k); return spot(f.A.root, a.F); }, mid = f => mixv(hand(f, 1), hand(f, -1), .5), headOf = f => f.orb[0], STAND = { RF: [.08, 0, .1], LF: [-.08, 0, -.08] };
export const tag = (key, t, bg, fg, w = 200, h = 80, z = 44) => pic(`st-${key}`, w, h, x => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `700 ${z}px GoRound, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + 2, w - 10); });
export const night = (c, a = .6, y = -2.9, r = 4.4, col = '#1B2466') => { const g = c.createRadialGradient(0, y, .2, 0, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(.62, rgba(col, a * .7)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(-r, y - r, r * 2, r * 2); };
export const stars = (c, t, n = 34, r = 3.6, y = -3, a = 1) => { for (let i = 0; i < n; i++) { const q = rnd(i) * TAU, d = rnd(i + 40) ** .6 * r, k = .35 + .65 * abs(sin(t * (.8 + rnd(i + 9)) + i)); spark(c, cos(q) * d, y + sin(q) * d, (.04 + rnd(i + 3) * .1) * k, i % 3 ? '#FFFFFF' : '#BFD6FF', k * a); } };
export const dashes = (c, pts, w, s, a, gap = .16) => { c.save(); c.globalAlpha *= a; c.setLineDash([gap, gap * .9]); line(c, pts, w, s); c.setLineDash([]); c.restore(); };
export const motes = (c, t, n, cols, a) => swarm(n, t, (x, y, k, i) => { const r = .022 + .035 * rnd(i + 21); disc(c, x, y, r * 2.6, r * 2.6, rgba(cols[i % cols.length], .16 * k * a)); disc(c, x, y, r, r, rgba(cols[i % cols.length], .85 * k * a)); }, { rise: .1, wide: 6 });
