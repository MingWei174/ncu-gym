// 松鼠鎮的畫：地圖、建築、樹、路上的松鼠。全部用程式畫，沒有圖檔。
// 等角視角：x 往右下、y 往左下、z 往上（像素）。一塊地是 1 × 1，四塊地一個街廓，街廓之間是跑道。

import { PITCH, ROAD } from './campus.js';
import { glow, starry } from './fx.js';
import { groves } from './groves.js';
import { THEMES } from './themes.js';
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const A = 48; export { PITCH, ROAD };
export const P = (x, y, z = 0) => [(x - y) * A, (x + y) * A / 2 - z];

// ---------- 時間：白天、黃昏、晚上，整個鎮一起換顏色 ----------
const TONE = { day: null, dusk: [1.02, .84, .76, 6], night: [.44, .5, .84, 14], lamp: [.94, .86, .98, 8] };
export const toneAt = h => (h < 5.5 || h >= 18.3 ? 'night' : h < 6.6 || h >= 17 ? 'dusk' : 'day');
let g, tone = 'day';
const setTone = t => { tone = t; };
// 佈景主題：換了就把畫好的圖丟掉重畫
let skin = '', TH = THEMES['']; export const theme = () => TH; export const setTheme = id => { if ((id || '') === skin) return; skin = THEMES[id] ? id : ''; TH = THEMES[skin]; lighten(); };
const col = (c, raw) => { const v = typeof c === 'string' ? hex(c) : c, k = !raw && TONE[tone]; return `rgb(${v.map((x, i) => Math.min(255, Math.round(k ? x * k[i] + k[3] : x)))})`; };
// 暫時換成另一個主題畫一小塊（商店的小樣），不動存著的圖
export const dressed = (id, f) => { const a = skin, b = TH; skin = id; TH = THEMES[id]; try { return f(); } finally { skin = a; TH = b; } };
export const tint = c => col(c, TH.glow && (c === TH.kerb || c === TH.dash));
const lite = (c, k = .16) => mix(typeof c === 'string' ? hex(c) : c, [255, 252, 240], k), dark = (c, k = .16) => mix(typeof c === 'string' ? hex(c) : c, hex('#33205A'), k);
const SHADE = 'rgba(28,30,70,.17)', LIT = '#FFD36B', WIN = '#8FD3EE';

// ---------- 基本形狀 ----------
const poly = (pts, c, r = 1, raw) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = g.strokeStyle = col(c, raw); if (r) { g.lineWidth = r * 2; g.lineJoin = 'round'; g.stroke(); } g.fill(); };
const L = (x0, x1, y, z0, z1, c, r = .4, raw) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)], c, r, raw);   // 朝左下的面
const R = (y0, y1, x, z0, z1, c, r = .4, raw) => poly([P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)], c, r, raw);   // 朝右下的面
const flat = (x, y, w, d, z, c, r = 1, raw) => poly([P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)], c, r, raw);
const box = (x, y, w, d, z, h, c, top) => { L(x, x + w, y + d, z, z + h, c, 1); R(y, y + d, x + w, z, z + h, dark(c), 1); flat(x, y, w, d, z + h, top || lite(c)); };
const oval = (x, y, rx, ry, c, raw) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = raw === 2 ? c : col(c, raw); g.fill(); };
const disc = (x, y, z, r, c) => { const [a, b] = P(x, y, z); oval(a, b, r * A * 1.414, r * A * .707, c); };
const cyl = (x, y, r, z, h, c, r2 = r, top) => {
  const [a, b] = P(x, y, z), w = r * A * 1.414, v = r2 * A * 1.414, q = g.createLinearGradient(a - w, 0, a + w, 0);
  q.addColorStop(0, col(lite(c, .22))); q.addColorStop(.45, col(c)); q.addColorStop(1, col(dark(c, .3))); g.fillStyle = q;
  g.beginPath(); g.ellipse(a, b, w, w / 2, 0, 0, Math.PI); g.lineTo(a - v, b - h); g.ellipse(a, b - h, v, v / 2, 0, Math.PI, 0); g.lineTo(a + w, b); g.fill();
  if (top !== null) disc(x, y, z + h, r2, top || lite(c, .3));
};
const dome = (x, y, r, z, h, c) => { const [a, b] = P(x, y, z), w = r * A * 1.414, q = g.createRadialGradient(a - w * .4, b - h * .75, 2, a, b - h * .3, w * 1.25); q.addColorStop(0, col(lite(c, .5))); q.addColorStop(.5, col(c)); q.addColorStop(1, col(dark(c, .34))); g.fillStyle = q; g.beginPath(); g.ellipse(a, b, w, w / 2, 0, 0, Math.PI); g.bezierCurveTo(a - w, b - h * 1.32, a + w, b - h * 1.32, a + w, b); g.fill(); };
const line = (pts, c, w) => { g.strokeStyle = col(c); g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
// 山形屋頂，屋脊沿著 x；wall 是右邊三角牆的顏色，rim 是屋簷
const gable = (x, y, w, d, z, h, c, wall, rim = dark(c, .2), o = .05) => {
  const m = y + d / 2, e = x + w + o, top = [e, m, z + h], far = [e, y - o, z - 3], near = [e, y + d + o, z - 3];
  poly([P(x + w, y, z - 1), P(x + w, y + d, z - 1), P(x + w, m, z + h - 2)], wall);
  line([P(...far), P(...top)], dark(rim, .12), 4.5);
  poly([P(x - o, y + d + o, z - 3), P(...near), P(...top), P(x - o, m, z + h)], c, 1.2);
  line([P(...near), P(...top)], rim, 4.5);
};
// 槓鈴：沿著 x 橫放，兩邊各兩片真的圓槓片
const barbell = (x0, x1, y, z, r, c = '#F6A034', bar = '#D7DCE8') => {
  const w = x1 - x0, at = k => [x0 + w * k, y, z], ring = (k, s) => { const [a, b] = P(...at(k)); for (let i = 0; i <= 6; i++) { const u = i * r * .055, last = i === 6; g.save(); g.transform(-.86, .43, 0, 1, a + u, b + u * .5); oval(0, 0, r * s, r * s, last ? lite(c, .1) : dark(c, .3)); if (last) { oval(0, 0, r * s * .62, r * s * .62, c); oval(0, 0, r * s * .2, r * s * .2, bar); } g.restore(); } };
  ring(.1, .78); ring(.2, 1); line([P(...at(.24)), P(...at(.78))], bar, r * .3); ring(.78, 1); ring(.89, .78); line([P(...at(.93)), P(...at(1))], bar, r * .3);
};
const glass = () => (tone === 'day' ? [WIN, false] : [LIT, true]);
const wl = (x0, x1, y, z0, z1) => { const [c, raw] = glass(); L(x0, x1, y, z0, z1, '#FFFFFF', 1.1); L(x0, x1, y, z0, z1, c, .1, raw); if (!raw) poly([P(x0, y, z0), P(x0 + (x1 - x0) * .55, y, z1), P(x0, y, z1)], lite(WIN, .5), 0); };
const wr = (y0, y1, x, z0, z1) => { const [c, raw] = glass(); R(y0, y1, x, z0, z1, dark('#FFFFFF', .12), 1.1); R(y0, y1, x, z0, z1, raw ? '#F0B653' : dark(c), .1, raw); };
const shade = (x, y, w, d, h) => { const k = h / 170; g.fillStyle = SHADE; g.beginPath(); [P(x, y + d), P(x + w, y + d), P(x + w + k, y + d - k * .35), P(x + w + k, y - k * .35), P(x + w, y), P(x, y)].forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.fill(); };
const bush = (x, y, r = 6, c = TH.leaf[5]) => { const [a, b] = P(x, y); for (const [dx, dy, k] of [[-.7, -.2, .8], [.7, -.2, .8], [0, -.7, 1]]) oval(a + dx * r, b + dy * r - 2, r * k, r * k, k === 1 ? lite(c, .14) : c); };
const flag = (x, y, z, h, c) => { const [a, b] = P(x, y, z); line([[a, b], [a, b - h]], '#8892A8', 2); poly([[a + 1, b - h], [a + 14, b - h + 4], [a + 1, b - h + 8.5]], c, .6); };
const star = (x, y, r, c, raw) => poly(Array.from({ length: 10 }, (_, i) => { const q = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? r * .45 : r; return [x + Math.cos(q) * k, y + Math.sin(q) * k]; }), c, .8, raw);

// ---------- 樹 ----------
const pine = (x, y, s = 1, c = TH.leaf[0]) => {
  const [a, b] = P(x, y); oval(a + 7 * s, b + 1, 16 * s, 6.5 * s, SHADE, 2); g.fillStyle = col('#8A5A3A'); g.fillRect(a - 2.5 * s, b - 10 * s, 5 * s, 11 * s);
  for (const [w, h, y0] of [[17, 24, 7], [14, 22, 20], [10, 18, 33]]) { g.save(); g.beginPath(); g.moveTo(a, b - (y0 + h) * s); g.quadraticCurveTo(a + w * .55 * s, b - (y0 + h * .4) * s, a + w * s, b - y0 * s); g.quadraticCurveTo(a, b - (y0 - 5) * s, a - w * s, b - y0 * s); g.quadraticCurveTo(a - w * .55 * s, b - (y0 + h * .4) * s, a, b - (y0 + h) * s); g.fillStyle = col(lite(c, .06)); g.fill(); g.clip(); g.fillStyle = col(dark(c, .1)); g.fillRect(a + 1, b - 80 * s, 40 * s, 90 * s); g.restore(); }
};
const oak = (x, y, s = 1, nuts = 0) => {
  const [a, b] = P(x, y); oval(a + 8 * s, b + 1, 20 * s, 8 * s, SHADE, 2); line([[a, b - 1], [a, b - 22 * s]], '#8A5A3A', 6.5 * s); line([[a, b - 14 * s], [a + 9 * s, b - 24 * s]], '#8A5A3A', 4 * s);
  for (const [dx, dy, r, c] of [[13, -30, 14, TH.leaf[2]], [-13, -30, 14, mix(hex(TH.leaf[3]), hex(TH.leaf[4]), .5)], [0, -44, 16, TH.leaf[4]], [2, -30, 15, TH.leaf[3]]]) oval(a + dx * s, b + dy * s, r * s, r * s, c);
  for (const [dx, dy] of [[-14, -24], [10, -26], [-3, -36], [14, -38], [-8, -48], [4, -20]].slice(0, nuts)) { oval(a + dx * s, b + dy * s + 1.5, 3 * s, 3.6 * s, '#F6A034'); oval(a + dx * s, b + dy * s - 1.2, 3.5 * s, 2.1 * s, '#7A4A28'); }
};

// ---------- 建築：每個部位一種，n 是等級。練的六級，吃的（橡樹、暖胃小館）七級 ----------
// 地基：越高級越講究，5 級鑲金邊，7 級再多一層會發光的金階
const base = n => {
  if (n > 6) { box(-.06, -.06, 1.12, 1.12, -5, 3, '#F2B632', '#FFE9A8'); for (const [x, y] of [[-.02, 1.02], [1.02, -.02], [1.02, 1.02]]) { const [a, b] = P(x, y, -1); line([[a, b], [a, b - 9]], '#F2B632', 2.2); oval(a, b - 12, 3.6, 3.6, '#FFF3C4', true); } }
  if (n > 5) box(.01, .01, .98, .98, -2, 3, '#7A3B9A', '#C9A6E4');   // 第 6 級再墊一層紫色
  if (n > 2) box(.05, .05, .9, .9, 0, 3, n > 4 ? '#F2B632' : '#D8D2E4', n > 4 ? '#FFE39A' : '#ECE8F4');
  if (n > 4) flat(.1, .1, .8, .8, 3.4, '#F4F0FA');
  if (n === 2 || n === 4) for (const [x, y] of [[.1, .92], [.92, .1], [.92, .92]]) bush(x, y, 4.6);
};
export const BUILD = {
  // 胸：臥推館。屋頂上架著一根大槓鈴
  chest: n => { const h = 17 + n * 5; shade(.12, .16, .76, .68, h + 20); box(.12, .16, .76, .68, 0, h, '#FFF1DD'); L(.12, .88, .84, 0, 5, '#E2574C'); R(.16, .84, .88, 0, 5, dark('#E2574C')); for (let z = 9; z < h - 6; z += 14) { wl(.2, .34, .84, z, Math.min(z + 10, h - 4)); wl(.66, .8, .84, z, Math.min(z + 10, h - 4)); wr(.28, .44, .88, z, Math.min(z + 10, h - 4)); wr(.56, .72, .88, z, Math.min(z + 10, h - 4)); } L(.42, .58, .84, 0, 16, '#7A3B2A', .8); gable(.12, .16, .76, .68, h, 20, '#E2574C', dark('#FFF1DD', .1)); for (const x of [.34, .66]) line([P(x, .56, h + 14), P(x, .56, h + 24)], '#B8443B', 3); barbell(.14, .88, .56, h + 27, 11 + n * .6, n > 4 ? '#F2B632' : '#5E6377'); },
  // 背：攀岩塔。彩色岩點和一條繩子
  back: n => { const h = 40 + n * 11, D = ['#F6A034', '#E2574C', '#FFFFFF', '#7BD08A', '#FFD36B']; shade(.2, .22, .6, .56, h); box(.14, .16, .72, .68, 0, 6, '#C9D6EA'); box(.22, .24, .56, .52, 6, h, '#4C86D9', '#6FA3EA'); box(.18, .2, .64, .6, h + 4, 7, n > 4 ? '#F2B632' : '#F6F2FA', n > 4 ? '#FFE39A' : '#FFFFFF');
    for (let i = 0; i < 6 + n * 3; i++) { const [a, b] = P(.28 + (i * .37 % 1) * .44, .76, 13 + (i * 7.3) % (h - 14)); oval(a, b, 3.1, 2.7, D[i % 5]); } for (let i = 0; i < 4 + n * 2; i++) { const [a, b] = P(.78, .3 + (i * .43 % 1) * .4, 14 + (i * 9.1) % (h - 14)); oval(a, b, 2.9, 2.6, dark(D[(i + 2) % 5], .12)); }
    const [a, b] = P(.5, .76, h + 4), [c, d] = P(.5, .77, 10); g.strokeStyle = col('#FFF1DD'); g.lineWidth = 1.7; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + 5, (b + d) / 2, c, d); g.stroke(); flag(.5, .5, h + 11, 20, '#F6A034'); },
  // 腿：腿力神殿。整間靠粗柱子撐著
  legs: n => { const h = 19 + n * 4; shade(.08, .12, .84, .76, h + 20); box(.06, .1, .88, .8, 0, 4, '#CFE3D3', '#E3F1E4'); box(.11, .15, .78, .7, 4, 4, '#DDEDDF', '#F0F8EF'); box(.3, .32, .42, .38, 8, h, '#E9DDC6'); for (const [x, y] of [[.2, .24], [.8, .24], [.8, .5], [.2, .76], [.4, .76], [.6, .76], [.8, .76]]) cyl(x, y, .055, 8, h, '#FFF8EA', .048, null); box(.12, .16, .76, .68, 8 + h, 5, '#FFF8EA'); gable(.12, .16, .76, .68, 13 + h, 17 + n, '#3BA776', '#FFF8EA', '#2C8A60', .03); const [a, b] = P(.885, .5, 18 + h); oval(a, b, 3.6, 3.6, '#F6A034'); if (n > 3) flag(.5, .5, 30 + h + n, 16, '#F6A034'); },
  // 肩：扛水塔。四隻腳把整桶水舉高高
  shoulder: n => { const h = 22 + n * 6, t = 26 + n * 4; shade(.2, .22, .6, .56, h + 24); box(.52, .54, .34, .32, 0, 16, '#FFF1DD', '#F2B632'); L(.62, .75, .86, 0, 11, '#7A3B2A', .6); for (const [x, y] of [[.26, .26], [.7, .26], [.26, .7]]) line([P(x, y), P(.48 + (x - .48) * .8, .48 + (y - .48) * .8, h)], '#7D869C', 4); line([P(.7, .7, 15), P(.66, .66, h)], '#949DB2', 4); cyl(.48, .48, .3, h, 4, '#7D869C'); cyl(.48, .48, .27, h + 4, t, '#F2B632'); for (const z of [.24, .72]) { const [a, b] = P(.48, .48, h + 5 + t * z), w = .27 * A * 1.414; g.strokeStyle = col('#FFF1DD'); g.lineWidth = 3.4; g.lineCap = 'butt'; g.beginPath(); g.ellipse(a, b, w, w / 2, 0, 0, Math.PI); g.stroke(); } cyl(.48, .48, .3, h + 4 + t, 13 + n, n > 4 ? '#F6A034' : '#E2574C', .02, null); },
  // 手臂：打鐵舖。健身房的「打鐵」真的在打鐵
  arms: n => { const h = 15 + n * 4, z = h + 22 + n * 4; shade(.14, .16, .7, .66, h + 16); box(.14, .14, .7, .6, 0, h, '#B9A79A'); L(.14, .84, .74, 0, 6, '#94857C'); for (let i = 0; i < 6; i++) L(.17 + (i * .29 % .56), .26 + (i * .29 % .56), .74, 8 + (i * 5) % (h - 8), 11 + (i * 5) % (h - 8), '#A89689', .3); L(.36, .6, .74, 0, 15, tone === 'day' ? '#5B3A2E' : '#FF9A3D', .8, tone !== 'day'); wr(.3, .5, .84, 7, h - 4); gable(.14, .14, .7, .6, h, 17, '#D9782F', '#A89689'); box(.6, .2, .17, .17, h - 2, z - h, '#94857C', '#5B5048'); box(.58, .18, .21, .21, z - 4, 4, '#7F7169', '#4A403A'); box(.32, .86, .13, .08, 0, 5, '#8A5A3A'); box(.27, .85, .23, .1, 5, 4.5, '#5E6377', '#A2ABC0'); },
  // 核心：瑜伽館。圓頂、一池水
  core: n => { const z = 11 + n * 2, k = 24 + n * 4; oval(...P(.62, .52), 38, 18, SHADE, 2); disc(.5, .5, 0, .46, '#BFE3DA'); disc(.5, .5, 2.5, .44, '#E6F7F2'); cyl(.45, .45, .32, 2.5, z, '#F4FFFC'); for (const q of [.16, .32, .68, .84]) { const [x, y] = P(.45, .45, 6), w = .32 * A * 1.414, [c, raw] = glass(); g.fillStyle = col(c, raw); g.beginPath(); const k = 7.4 * Math.sin(q * Math.PI); g.roundRect(x - Math.cos(q * Math.PI) * w - k / 2, y + Math.sin(q * Math.PI) * w / 2 - z + 4, k, z - 5, [k / 2, k / 2, 0, 0]); g.fill(); } const [a, b] = P(.45, .45, 2); g.fillStyle = col('#7A3B2A'); g.beginPath(); g.roundRect(a - 5, b + 15.5 - z, 10, z, [5, 5, 0, 0]); g.fill(); dome(.45, .45, .335, z + 2, k, n > 4 ? '#F2B632' : '#2FB0A6'); const [c, d] = P(.45, .45, z + k + 2); oval(c, d + 1, 4, 4, '#F6A034'); disc(.86, .86, 2.5, .1, WIN); },
  // 心肺：風車。扇葉在地圖上轉
  cardio: n => { const h = 34 + n * 6; shade(.3, .3, .4, .4, h); disc(.5, .5, 0, .4, '#F6E7C8'); cyl(.5, .5, .24, 0, h, '#FFF6E6', .15, null); cyl(.5, .5, .245, 0, 6, '#E878A6', .235, null); cyl(.5, .5, .175, h - 3, 14, n > 4 ? '#F2B632' : '#E878A6', .02, null); const [a, b] = P(.5, .5), y = b + 16; g.fillStyle = col('#7A3B2A'); g.beginPath(); g.roundRect(a - 5, y - 15, 10, 15, [5, 5, 0, 0]); g.fill(); const [c, raw] = glass(); for (let z = 24; z < h - 12; z += 14) oval(a, y - z - 2, 3.6, 4, c, raw); },
  // 熱量剛剛好的日子：暖胃小館。從小餐車開到七層樓高，屋頂永遠頂著一大碗
  kcal: n => {
    const V = '#9B7BD8', W = '#FFF7EA', roof = (x, y, w, d, z, k = 7, m = 8) => { const c = (i, f, u) => P(x + w * i / k, y + d * f, z + u); for (let i = 0; i < k; i++) poly([c(i, 0, m), c(i + 1, 0, m), c(i + 1, 1, 0), c(i, 1, 0)], i % 2 ? '#FFFFFF' : V, .5); for (let i = 0; i < k; i++) { const [a, b] = c(i + .5, 1, 0); oval(a, b + 1, w * A / k * .56, 3, i % 2 ? '#FFFFFF' : V); } poly([c(k, 0, m), c(k, 1, 0), c(k, 0, 0)], dark(V, .2), .5); };
    const pot = (x, y, z, r, food = 1) => { const [a, b] = P(x, y, z), q = g.createLinearGradient(a - r, 0, a + r, 0); oval(a, b - r * .86, r * 1.06, r * .5, '#FFFFFF'); if (food) { oval(a, b - r * .9, r * .9, r * .4, '#7A4A28'); for (const [u, v, s, c] of [[-.52, -.98, .34, '#6CBF6A'], [.5, -1, .32, '#8FCB5A'], [0, -1.14, .36, '#5FB169'], [-.2, -.9, .22, '#E8503A'], [.28, -.86, .24, '#FFFDF4'], [-.62, -.8, .17, '#F6A034'], [.62, -.8, .16, '#E8503A']]) oval(a + u * r, b + v * r, s * r, s * r * .8, c); oval(a + r * .28, b - r * .86, r * .11, r * .1, '#FFC93C'); } q.addColorStop(0, col('#FFFFFF')); q.addColorStop(.5, col('#F3ECFB')); q.addColorStop(1, col('#B9A3DE')); g.fillStyle = q; g.beginPath(); g.ellipse(a, b - r * .86, r * 1.06, r * .5, 0, 0, Math.PI); g.bezierCurveTo(a - r * .98, b - r * .1, a - r * .5, b, a - r * .34, b + r * .04); g.lineTo(a + r * .34, b + r * .04); g.bezierCurveTo(a + r * .5, b, a + r * .98, b - r * .1, a + r * 1.06, b - r * .86); g.fill(); line([[a - r * .74, b - r * .42], [a + r * .74, b - r * .42]], n > 4 ? '#F2B632' : V, r * .13); if (food > 1) line([[a + r * .5, b - r * 1.05], [a + r * 1.3, b - r * 2]], '#C9822A', r * .1), line([[a + r * .3, b - r * 1.1], [a + r * 1, b - r * 2.15]], '#C9822A', r * .1); };
    const table = (x, y, c) => { const [a, b] = P(x, y); oval(a, b, 8, 4, SHADE, 2); line([[a, b], [a, b - 21]], '#FFFFFF', 1.6); oval(a, b - 7, 6, 3, '#E3C9A0'); g.fillStyle = col(c); g.beginPath(); g.moveTo(a - 12, b - 19); g.quadraticCurveTo(a, b - 33, a + 12, b - 19); g.quadraticCurveTo(a, b - 15, a - 12, b - 19); g.fill(); g.fillStyle = col('#FFFFFF'); g.beginPath(); g.moveTo(a - 4, b - 17.6); g.quadraticCurveTo(a - 2, b - 26, a, b - 26.5); g.quadraticCurveTo(a + 2, b - 26, a + 4, b - 17.6); g.fill(); };
    if (n < 3) { const w = n > 1 ? .52 : .5, x = n > 1 ? .12 : .24; shade(x, .34, w, .36, 40); for (const y of [.42, .68]) for (const k of [.1, w - .1]) { const [a, b] = P(x + k, y, 5); oval(a, b, 4.6, 5.4, '#5E6377'); oval(a, b, 1.9, 2.3, '#E9E4F1'); } box(x, .36, w, .32, 6, 14, W, '#E3C9A0'); L(x + .02, x + w - .02, .68, 8, 11, V); for (const [a, b] of [[x + .02, .38], [x + w - .02, .38], [x + .02, .66], [x + w - .02, .66]]) line([P(a, b, 20), P(a, b, 37)], '#C9A27A', 1.8); pot(x + w * .3, .54, 22, 5, 1); roof(x - .04, .3, w + .08, .46, 35, 6, 8); pot(x + w / 2, .4, 42, 7 + n, 1); if (n > 1) table(.82, .72, '#F6A8C4'); return; }
    const F = n > 6 ? 4 : n > 5 ? 3 : n > 3 ? 2 : 1, h = [0, 0, 0, 22, 21, 22, 22, 23][n]; shade(.1, .14, .78, .7, h * F + 20); let z = 0, k = 0;
    for (let f = 0; f < F; f++) { k = f * (n > 6 ? .055 : .07); const x = .1 + k, y = .12 + k, w = .76 - k * 2, d = .64 - k * 2, X = x + w, Y = y + d; box(x, y, w, d, z, h, f % 2 ? '#FBEBD9' : W, '#EADCF6'); if (!f) { wl(x + .08, x + w * .52, Y, 5, h - 7); L(x + w * .62, x + w * .84, Y, 0, h - 6, '#7A3B2A', .8); const [a, b] = P(x + w * .8, Y, h * .34); oval(a, b, 1, 1, '#F2B632'); wr(y + .1, y + d * .46, X, 6, h - 7); wr(y + d * .58, y + d - .08, X, 6, h - 7); roof(x + .02, Y, w - .04, .11, h - 6, 8, 6); } else { for (let i = 0; i < 3; i++) wl(x + w * (.1 + i * .3), x + w * (.3 + i * .3), Y, z + 6, z + h - 6); for (let i = 0; i < 2; i++) wr(y + d * (.14 + i * .42), y + d * (.44 + i * .42), X, z + 6, z + h - 6); for (let i = 0; i < 5; i++) { const [a, b] = P(x + w * (.1 + i * .2), Y + .02, z + 3); oval(a, b, 3, 2.4, ['#6CBF6A', '#F6A8C4', '#6CBF6A', '#FFD36B', '#6CBF6A'][i]); } if (n > 4) L(x, X, Y, z + h - 3, z + h, '#F2B632', .3); } z += h; }
    const q = .12 + k, Q = .76 - k * 2, D = .64 - k * 2; if (n > 5) { cyl(q - .02 + Q / 2, q + D / 2, Math.min(Q, D) * .5, z, 6, '#F2B632', undefined, '#FFE9A8'); z += 6; } else { flat(.1 + k, q, Q, D, z + .4, '#EADCF6'); } pot(.1 + k + Q / 2, q + D / 2, z + (n > 5 ? 2 : 1), 10 + n * 1.7 + (n > 6 ? 5 : 0), n > 4 ? 2 : 1);
    if (n > 3) table(.93, .3, '#F6A8C4');
  },
  // 蛋白質吃夠的日子：一棵結滿橡實的樹。第 7 級是世界樹
  tree: n => { if (n > 6) return world();
    if (n > 2) { oak(.28, .34, .7, 2); oak(.74, .28, .66, 1); } if (n > 3) oak(.24, .76, .62, 2); if (n === 2) { oak(.62, .26, .74, 3); oak(.4, .66, .94, 6); } else oak(.54, .56, .9 + n * .07, 6); if (n > 4) flag(.86, .86, 0, 26, '#F2B632'); bush(.16, .9, 4.6); bush(.9, .5, 4.6); },
};
// 世界樹：樹幹裡有一扇亮著的門，枝頭掛燈籠，葉子由綠轉金
function world() {
  const [a, b] = P(.5, .52), G = (dx, dy, r, c, raw = dy < -125) => { const X = a + dx, Y = b + dy, q = g.createRadialGradient(X - r * .35, Y - r * .45, r * .1, X, Y, r); q.addColorStop(0, col(lite(c, .5), raw)); q.addColorStop(.55, col(c, raw)); q.addColorStop(1, col(dark(c, .26), raw)); g.fillStyle = q; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); };
  oval(a + 12, b + 4, 44, 17, SHADE, 2); for (const [dx, dy, w] of [[-34, 8, 7], [34, 6, 7], [-17, 17, 8], [19, 17, 8], [2, 21, 8]]) { g.strokeStyle = col('#8A5A3A'); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(a + dx * .24, b - 14); g.quadraticCurveTo(a + dx * .55, b - 2, a + dx, b + dy); g.stroke(); }
  const q = g.createLinearGradient(a - 19, 0, a + 19, 0); q.addColorStop(0, col('#B07A4C')); q.addColorStop(.5, col('#94623C')); q.addColorStop(1, col('#66402A')); g.fillStyle = q; g.beginPath(); g.moveTo(a - 22, b + 8); g.bezierCurveTo(a - 9, b - 20, a - 14, b - 50, a - 25, b - 80); g.lineTo(a - 12, b - 86); g.quadraticCurveTo(a - 3, b - 66, a + 3, b - 66); g.quadraticCurveTo(a + 11, b - 70, a + 17, b - 88); g.lineTo(a + 29, b - 80); g.bezierCurveTo(a + 14, b - 50, a + 9, b - 20, a + 22, b + 8); g.quadraticCurveTo(a, b + 18, a - 22, b + 8); g.fill();
  g.fillStyle = col('#5B3A2E'); g.beginPath(); g.roundRect(a - 8.5, b - 16, 17, 25, [9, 9, 2, 2]); g.fill(); g.fillStyle = col('#FFD98A', true); g.beginPath(); g.roundRect(a - 6, b - 13, 12, 21, [6, 6, 1, 1]); g.fill(); oval(a + 3, b - 3, 1, 1, '#8A5A3A'); oval(a - 1, b - 38, 5, 6, '#5B3A2E'); oval(a - 1, b - 38, 3.4, 4.4, '#FFD98A', true);
  for (const [dx, dy, r, c] of [[-46, -88, 25, '#4E9F56'], [46, -90, 25, '#57A85C'], [-25, -78, 21, '#5FB169'], [26, -78, 21, '#66B86A'], [-52, -112, 22, '#8CC45A'], [53, -114, 22, '#97CB58'], [0, -92, 28, '#74BF62'], [-29, -128, 27, '#BCD455'], [31, -130, 27, '#C9D950'], [0, -118, 30, '#A9D057'], [0, -152, 28, '#FFD84F'], [-20, -146, 17, '#F2D24A'], [22, -148, 17, '#FFE07A']]) G(dx, dy, r, c);
  for (const [dx, dy] of [[-50, -78], [-34, -106], [-12, -84], [14, -104], [36, -84], [55, -100], [-8, -134], [24, -138], [-26, -148], [44, -124], [-54, -116], [6, -164]]) { oval(a + dx, b + dy + 2.6, 4.4, 5.4, '#FFC23C', true); oval(a + dx - 1.2, b + dy + 1, 1.4, 1.8, '#FFF6D0', true); oval(a + dx, b + dy - 1.8, 5, 3, '#8A5A3A'); }
  for (const [dx, dy, L0] of [[-38, -66, 13], [39, -68, 11], [-16, -60, 9]]) { line([[a + dx, b + dy], [a + dx, b + dy + L0]], '#8A5A3A', 1.2); g.fillStyle = col('#E8503A'); g.beginPath(); g.roundRect(a + dx - 4, b + dy + L0, 8, 9, 3); g.fill(); oval(a + dx, b + dy + L0 + 4.5, 2, 3, '#FFE9A8', true); }
  oval(a, b - 184, 13, 13, 'rgba(255,240,170,.55)', 2); star(a, b - 184, 9, '#FFC93C', true);
}
// 七級的特效：先畫後面的（光、放射線、彩虹、光環後半圈），房子畫完再畫前面的
const ORBIT = { tree: ['#FFD84F', '#FFF1A8', '#F2B632'], kcal: ['#E8503A', '#6CBF6A', '#FFC93C', '#F6A8C4', '#FFFFFF', '#F6A034'], guild: ['#F2607D', '#FFC23C', '#5FC98A', '#5AB0F0', '#B58AF0', '#FF8A4A'], gradh: ['#F4553A', '#FFC94A', '#FF7A3C', '#FFFFFF'] };
// 學生會館滿級：雲繞著飄起來的城轉
const clouds = (ctx, x, y, s, t, front) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566 + t * .3, X = x + Math.cos(a) * 62 * s, Y = y - (54 - Math.sin(a) * 13) * s, k = (.8 + .25 * Math.sin(a)) * s; if ((Math.sin(a) > 0) !== front) continue; ctx.fillStyle = 'rgba(255,255,255,.93)'; ctx.beginPath(); for (const [u, v, r] of [[-9, 0, 6], [0, -4, 8], [9, 0, 6.4], [0, 2, 8]]) { ctx.moveTo(X + (u + r) * k, Y + v * k); ctx.ellipse(X + u * k, Y + v * k, r * k, r * .72 * k, 0, 0, 7); } ctx.fill(); } };
const orbit = (ctx, part, x, y, s, t, front) => { const n = part === 'tree' ? 22 : 12, C = ORBIT[part], H = part === 'tree' ? 96 : 116; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t * .7; if ((Math.sin(a) > 0) !== front) continue; const X = x + Math.cos(a) * 74 * s, Y = y - (H + Math.sin(a * 2 + t) * 5) * s + Math.sin(a) * 22 * s, k = .8 + .3 * Math.sin(a); ctx.fillStyle = C[i % C.length]; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = .8 * s; ctx.save(); ctx.translate(X, Y); ctx.rotate(a * 2 + i); if (part === 'gradh' && i % 2) { ctx.rotate(-a * 2 - i + .3 * Math.sin(t * 2 + i)); ctx.scale(s * k, s * k); ctx.fillStyle = '#2B2743'; ctx.fillRect(-3.4, 0, 6.8, 4); ctx.fillStyle = '#4B4376'; ctx.beginPath(); ctx.moveTo(0, -3.6); ctx.lineTo(8.6, 0); ctx.lineTo(0, 3.6); ctx.lineTo(-8.6, 0); ctx.fill(); ctx.strokeStyle = '#FFD36B'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(6.4, .6); ctx.lineTo(6.8, 6); ctx.stroke(); ctx.restore(); continue; } ctx.beginPath(); part === 'tree' || part === 'gradh' ? ctx.ellipse(0, 0, 5.2 * s * k, 2.6 * s * k, 0, 0, 7) : ctx.arc(0, 0, 4.4 * s * k, 0, 7); ctx.fill(); if (part === 'guild') { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, 4.4 * s * k, 0, Math.PI); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 4.4 * s * k, 0, 7); } ctx.stroke(); if (part === 'kcal') { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(-1.4 * s * k, -1.5 * s * k, 1.2 * s * k, 0, 7); ctx.fill(); } ctx.restore(); } };
export const LIVE = {};   // 自己帶特效的房子（曜辰殿、令月閣）放這裡：{ from: 第幾級開始, under, top }
export const under = (ctx, part, n, x, y, s, t, tn) => {
  if (LIVE[part]) { if (n >= LIVE[part].from) { ctx.save(); LIVE[part].under(ctx, n, x, y, s, t, tn); ctx.restore(); } return; }
  if (n < 7) return; const day = tn === 'day', cy = y - 96 * s, c = { tree: '#FFD84F', kcal: '#D9B8FF', guild: '#FFB8E4', gradh: '#D9C2FF' }[part]; glow(ctx, x, cy, 128 * s, c, day ? .5 : .72);
  ctx.save(); ctx.translate(x, cy); ctx.rotate(t * .12); for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); const q = ctx.createLinearGradient(0, 0, 0, -130 * s); q.addColorStop(0, `rgba(255,246,208,${day ? .5 : .42})`); q.addColorStop(1, 'rgba(255,246,208,0)'); ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(-3 * s, 0); ctx.lineTo(-13 * s, -130 * s); ctx.lineTo(13 * s, -130 * s); ctx.lineTo(3 * s, 0); ctx.fill(); } ctx.restore();
  if (part === 'kcal') ['#FF8A7A', '#FFC36B', '#FFF08A', '#8FE3A0', '#8FCBFF', '#C9A6FF'].forEach((k, i) => { ctx.strokeStyle = k; ctx.globalAlpha = .55; ctx.lineWidth = 4.2 * s; ctx.beginPath(); ctx.arc(x, y - 84 * s, (84 - i * 4.2) * s, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke(); }); ctx.globalAlpha = 1;
  if (part === 'guild') clouds(ctx, x, y, s, t, false); orbit(ctx, part, x, y, s, t, false);
};
const crest = (ctx, part, x, y, s, t, tn) => {
  if (part === 'guild') clouds(ctx, x, y, s, t, true); orbit(ctx, part, x, y, s, t, true); for (let i = 0; i < 14; i++) { const k = (t * .22 + i / 14) % 1, X = x + (rand(i) - .5) * 130 * s + Math.sin(k * 7 + i) * 9 * s, Y = y - (part === 'tree' ? 150 * (1 - k) + 4 : 20 + 150 * k) * s; ctx.save(); ctx.globalAlpha = Math.sin(k * Math.PI); if (part === 'tree') { ctx.translate(X, Y); ctx.rotate(k * 9 + i); ctx.fillStyle = i % 3 ? '#FFD84F' : '#FFF6C8'; ctx.beginPath(); ctx.ellipse(0, 0, 3.8 * s, 1.9 * s, 0, 0, 7); ctx.fill(); } else starry(ctx, X, Y, 5 * s, ['#FFFFFF', '#FFE27A', '#F6B8E0'][i % 3], 1); ctx.restore(); }
  const k = t * .8 % 2.4; if (k < 1) for (let j = 0; j < 2; j++) { const X = x + (j ? 58 : -56) * s, Y = y - (j ? 176 : 160) * s, r = (6 + 26 * Math.sqrt(k)) * s; ctx.globalAlpha = (1 - k) * (tn === 'day' ? .85 : 1); for (let i = 0; i < 12; i++) { const a = i * .5236; ctx.fillStyle = ['#FFD36B', '#FF8FB0', '#8FE3F5'][(i + j) % 3]; ctx.beginPath(); ctx.arc(X + Math.cos(a) * r, Y + Math.sin(a) * r + k * k * 10 * s, 2.2 * s * (1.2 - k * .6), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }   // 小煙火
};
// 風車的扇葉和打鐵舖的煙要動，所以分開畫。x、y 是這塊地正中央
export const top = (ctx, part, n, x, y, s, t, tn) => {
  g = ctx; setTone(tn); if (LIVE[part]) { if (n >= LIVE[part].from) { ctx.save(); LIVE[part].top(ctx, n, x, y, s, t, tn); ctx.restore(); } return; } if (n > 6) crest(ctx, part, x, y, s, t, tn);
  if (part === 'kcal') { const Y = y - [0, 66, 68, 53, 73, 77, 107, 145][n] * s; for (let i = 0; i < 3; i++) { const k = (t * .3 + i / 3) % 1; ctx.fillStyle = `rgba(255,255,255,${.6 * Math.sin(k * Math.PI)})`; ctx.beginPath(); ctx.ellipse(x + (Math.sin(k * 5 + i * 2) * 3 + (i - 1) * 4 - (n === 2 ? 11 : 1)) * s, Y - k * 20 * s, (2 + k * 3) * s, (3 + k * 4) * s, 0, 0, 7); ctx.fill(); } }
  if (part === 'cardio') { g.save(); g.translate(x, y - (34 + n * 6 - 4) * s); g.scale(s, s); g.rotate(t * .9); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); line([[0, 0], [0, -27]], '#C9A27A', 1.7); g.fillStyle = col('#FFFFFF'); g.beginPath(); g.roundRect(1, -28, 8, 20, 2); g.fill(); } oval(0, 0, 3.4, 3.4, '#7A3B9A'); g.restore(); }
  if (n === 6) { const Y = y - 40 * s; glow(ctx, x, Y, (tn === 'day' ? 46 : 70) * s, '#FFD36B', tn === 'day' ? .32 : .5); for (let i = 0; i < 6; i++) { const k = Math.sin((t * .5 + i / 6) % 1 * Math.PI), a = i * 2.4 + t * .5; starry(ctx, x + Math.cos(a) * 34 * s, Y - 8 * s + Math.sin(a * 1.3) * 34 * s, 5.4 * s * k, '#FFF6D0', k); } }
  if (part === 'arms') { const [a, b] = P(.685, .285, 40 + n * 8); for (let i = 0; i < 3; i++) { const k = (t * .35 + i / 3) % 1; g.fillStyle = `rgba(255,255,255,${.5 * (1 - k)})`; g.beginPath(); g.arc(x + (a + Math.sin(k * 5 + i) * 4) * s, y + (b - A / 2 - k * 30) * s, (3 + k * 6) * s, 0, 7); g.fill(); } }
};

// 中大重訓室：2 × 2 塊地，紫色橫樑、整排落地窗，門上的看板是現在的人數
export function gym(word) {
  shade(.1, .12, 1.8, 1.76, 64); box(.06, .08, 1.88, 1.84, 0, 5, '#CFC6E0', '#E9E4F1'); box(.16, .18, 1.68, 1.64, 5, 42, '#F7F3FB');
  for (const i of [0, 1, 4, 5]) wl(.235 + i * .27, .435 + i * .27, 1.82, 12, 36); for (let i = 0; i < 6; i++) wr(.255 + i * .26, .445 + i * .26, 1.84, 12, 36);
  L(.79, 1.23, 1.82, 5, 30, '#5A2875', 1); const [c, raw] = glass(); L(.83, 1, 1.82, 5, 27, c, .2, raw); L(1.03, 1.19, 1.82, 5, 27, c, .2, raw);
  for (let i = 0; i <= 6; i++) { L(.17 + i * .27, .2 + i * .27, 1.83, 5, 46, '#7A3B9A', .5); R(.19 + i * .26, .22 + i * .26, 1.85, 5, 46, dark('#7A3B9A', .2), .5); }
  box(.08, .1, 1.84, 1.8, 46, 9, '#7A3B9A', '#8E54AC'); flat(.18, .2, 1.64, 1.6, 55.4, '#C9B5DA'); for (const [x, y] of [[.32, .36], [.32, .92], [1.28, .36]]) { box(x, y, .36, .36, 55, 4, '#FFFFFF'); flat(x + .03, y + .03, .3, .3, 59.4, ...(tone === 'day' ? ['#BFE6F5', .6] : [LIT, .6, true])); }
  for (const x of [.66, 1.36]) box(x, 1.2, .1, .1, 55, 22, '#8A7BA0'); barbell(.2, 1.8, 1.25, 84, 23);
  L(.57, 1.45, 1.92, 31, 56, '#5A2875', 2.6); L(.57, 1.45, 1.92, 31, 56, '#1D1633', .6); const [a, b] = P(.57, 1.92, 56); g.save(); g.transform(1, .5, 0, 1, a, b); g.fillStyle = '#FFC057'; g.font = '700 18px GoRound, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, .44 * A, 13.5, .8 * A); g.restore();
}

// 給 marks.js 畫地標用
export const kit = { P, A, poly, L, R, flat, box, oval, disc, cyl, dome, line, gable, wl, wr, glass, shade, bush, flag, star, pine, oak, col, lite, dark, SHADE, pen: () => g, night: () => tone === 'night', lit: () => tone !== 'day' };

// ---------- 地面 ----------
const rand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export { rand };
// 路分三層鋪（路緣、跑道、分道線），再放上草地，街廓接起來才沒有縫
export const road = {
  kerb: () => flat(-ROAD - .05, -ROAD - .05, 2.1 + ROAD * 2, 2.1 + ROAD * 2, 0, TH.kerb, 1.6, TH.glow),
  track: () => flat(-ROAD, -ROAD, 2 + ROAD * 2, 2 + ROAD * 2, 0, TH.road, 1),
  walk: () => flat(-ROAD, -ROAD, 2 + ROAD * 2, 2 + ROAD * 2, 0, TH.night || TH.trees ? TH.kerb : '#EBDDBE', 1),   // 模型園區走的是步道，不是馬路
  dash: () => { const a = -ROAD / 2, z = 2 + ROAD / 2; g.setLineDash([7, 8]); g.lineCap = 'butt'; g.strokeStyle = col(TH.dash, TH.glow); g.lineWidth = 1.6; g.beginPath(); for (const [p, q] of [[P(a, a), P(z, a)], [P(a, z), P(z, z)], [P(a, a), P(a, z)], [P(z, a), P(z, z)]]) { g.moveTo(...p); g.lineTo(...q); } g.stroke(); g.setLineDash([]); },
};
// kind：lots 建地、gym 重訓室、plaza 擂台、gate 鎮口、mark 地標、site 地標預定地。田徑場、湖這些大塊的在 grounds.js
const ZONES = { n: '#8FD0EC', m: '#6FBF74', s: '#FFD978', e: '#86DDCB', i: '#F9C6D6', port: '#FFE9B8', lulin: '#A9CFF2' };   // 模型園區：北中南東離島各染一點不同的顏色
export function lawn(kind, seed, zone) {
  flat(0, 0, 2, 2, 0, TH.kerb, 2.4, TH.glow); flat(.03, .03, 1.94, 1.94, 0, kind === 'plaza' ? '#EFE7F5' : zone ? mix(hex(TH.lawn), hex(ZONES[zone]), .42) : TH.lawn, 1);
  if (kind === 'plaza') {   // 擂台：格子地磚，中間一圈
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) flat(.06 + i * .47, .06 + j * .47, .47, .47, 0, '#E2D5ED', 0);
    disc(1, 1, 0, .8, '#7A3B9A'); disc(1, 1, 0, .76, '#F6A034'); disc(1, 1, 0, .7, '#FFE9C7'); disc(1, 1, 0, .3, '#FFDCA3');
  }
  if (kind === 'site') { g.setLineDash([7, 7]); g.strokeStyle = '#FFFFFF'; g.lineWidth = 2.2; g.beginPath(); [P(.2, .2), P(1.8, .2), P(1.8, 1.8), P(.2, 1.8)].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); g.setLineDash([]); }
  if (kind === 'gate') for (let i = 0; i < 26; i++) { const [a, b] = P(.14 + rand(i) * 1.72, .14 + rand(i + 60) * 1.72); oval(a, b, 1.7, 1.3, ['#FFFFFF', '#F6A8C4', '#FFD36B', '#C9A6E4'][i % 4]); }
  if (kind === 'lots') for (const x of [0, 1]) for (const y of [0, 1]) { flat(x + .06, y + .06, .88, .88, 0, zone ? mix(hex(TH.lot), hex(ZONES[zone]), .42) : TH.lot, 2); for (let i = 0; i < 3; i++) { const [a, b] = P(x + .2 + rand(seed * 9 + x * 4 + y * 2 + i) * .6, y + .2 + rand(seed * 5 + x + y * 7 + i + 30) * .6); line([[a - 2, b - 2.6], [a, b], [a + 2, b - 3]], TH.blade, 1.2); } }
}
// 下一棟要蓋在哪：虛線框加一塊牌子
export const nextLot = () => { flat(.1, .1, .8, .8, 0, '#C9EDB8', 2); g.setLineDash([5, 5]); g.strokeStyle = '#FFFFFF'; g.lineWidth = 2.4; g.beginPath(); [P(.14, .14), P(.86, .14), P(.86, .86), P(.14, .86)].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); g.setLineDash([]); };
export const meadow = tn => { setTone(tn); return col(TH.grass); };   // 鎮外的草地
export const lamp = () => { const [a, b] = P(0, 0); oval(a + 3, b, 5, 2.4, SHADE, 2); line([[a, b], [a, b - 30]], '#5A2875', 2.6); oval(a, b - 33, 4.6, 4.6, tone === 'day' ? '#FFF6DC' : '#FFE08A', tone !== 'day'); line([[a - 4, b - 37], [a + 4, b - 37]], '#5A2875', 2.4); };
// 走路種的花：c 花瓣顏色，v 大小有三種。巨大花是每 100 朵開一朵
export const bloom = (c, v) => { const h = 6 + v * 1.6, r = 2.1 + v * .35; line([[0, 0], [0, -h]], '#4FA05A', 1.3); oval(-2, -2.4, 2.2, 1.1, '#6CBF6A'); for (let i = 0; i < 5; i++) { const q = i * 1.2566 - 1.57; oval(Math.cos(q) * r, -h + Math.sin(q) * r * .86, r * .74, r * .7, c); } oval(0, -h, r * .56, r * .54, '#FFC93C'); };
export const giant = c => { oval(4, 1, 17, 6, SHADE, 2); line([[0, 0], [-2, -20], [0, -46]], '#3F9A56', 5); for (const s of [-1, 1]) poly([[0, -12], [s * 17, -24], [s * 22, -17], [s * 9, -9]], s < 0 ? '#5FB169' : '#4FA05A', 2); for (let i = 0; i < 8; i++) { const q = i * .785; oval(Math.cos(q) * 13, -50 + Math.sin(q) * 11.4, 9.4, 8.4, i % 2 ? c : lite(c, .22)); } oval(0, -50, 9, 8, '#FFC93C'); oval(-2.4, -52.4, 3.4, 2.6, '#FFE9A0'); for (const x of [-3, 3.4]) oval(x, -50, 1.1, 1.5, '#7A4A28'); };
// 招牌：直接用 Logo 的檔案
export const sign = img => { const w = 118, h = 40, [a, b] = P(0, 0); oval(a + 8, b + 1, w * .5, 7, SHADE, 2); for (const s of [-1, 1]) line([[a + s * w * .34, b], [a + s * w * .34, b - 20]], '#8A5A3A', 5); g.fillStyle = col('#9A5B2C'); g.beginPath(); g.roundRect(a - w / 2 - 3, b - 20 - h - 3, w + 6, h + 6, 11); g.fill(); g.fillStyle = col('#FFF8EA'); g.beginPath(); g.roundRect(a - w / 2, b - 20 - h, w, h, 8); g.fill(); if (img) { g.globalAlpha = tone === 'night' ? .82 : 1; const H = (w - 14) * 1498 / 5353; g.drawImage(img, a - w / 2 + 7, b - 20 - (h + H) / 2, w - 14, H); g.globalAlpha = 1; } };
// 地標預定地的牌子：還沒解鎖的時候先放一塊問號
export const board = () => { const [a, b] = P(0, 0); oval(a + 6, b + 1, 20, 6, SHADE, 2); for (const s of [-1, 1]) line([[a + s * 13, b], [a + s * 13, b - 16]], '#8A5A3A', 4); g.fillStyle = col('#9A5B2C'); g.beginPath(); g.roundRect(a - 24, b - 48, 48, 36, 7); g.fill(); g.fillStyle = col('#FFF8EA'); g.beginPath(); g.roundRect(a - 20.5, b - 44.5, 41, 29, 5); g.fill(); g.fillStyle = col('#7A3B9A'); g.font = '700 23px GoRound, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', a, b - 29); };
// 樹的樣子：高矮、深淺各有幾種
const ball3 = (a, b, r, c) => { const q = g.createRadialGradient(a - r * .35, b - r * .4, r * .1, a, b, r); q.addColorStop(0, col(lite(c, .55))); q.addColorStop(.55, col(c)); q.addColorStop(1, col(dark(c, .28))); g.fillStyle = q; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); };
// 開花的樹：櫻花、木棉
const flowering = (c, s = 1, bare) => { oval(8 * s, 1, 20 * s, 8 * s, SHADE, 2); line([[0, -1], [0, -22 * s]], '#7A5138', 6 * s); for (const k of [-1, 1]) line([[0, -14 * s], [k * 11 * s, -30 * s]], '#7A5138', 3.6 * s); for (const [dx, dy, r, k] of [[13, -32, 13, .16], [-13, -32, 13, 0], [0, -45, 15, -.2], [2, -31, 13, .08]]) if (bare) for (let i = 0; i < 9; i++) { const q = i * 2.4; oval((dx + Math.cos(q) * r * .8) * s, (dy + Math.sin(q) * r * .7) * s, 2.9 * s, 2.7 * s, i % 3 ? c : lite(c, .3)); } else oval(dx * s, dy * s, r * s, r * s, k > 0 ? dark(c, k) : lite(c, -k)); };
// 主題的樹：棒棒糖、珊瑚、水晶、枯樹。v 是哪一種樹，照樣有高有矮
export const ODD = {
  lolly: v => { const c = TH.leaf[v % 6], h = [34, 27, 40, 46, 30, 13][v], r = [14, 11, 13, 15, 11, 8][v]; oval(7, 1, 14, 5.5, SHADE, 2); line([[0, 0], [0, -h]], '#FFFFFF', 3.4); ball3(0, -h - r * .6, r, c); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i <= 26; i++) { const q = i / 26 * 11, k = r * .86 * i / 26; g.lineTo(Math.cos(q) * k, -h - r * .6 + Math.sin(q) * k); } g.stroke(); },
  coral: v => { const c = TH.leaf[v % 6], s = [1, .8, 1.1, 1.25, .85, .5][v]; oval(6, 1, 15 * s, 6 * s, SHADE, 2); if (v === 5) { for (const [a, k] of [[-6, 8], [0, 12], [7, 7]]) line([[a, 0], [a * 1.4, -k]], c, 4); return; } const arm = (x, y, q, l, w) => { const X = x + Math.sin(q) * l, Y = y - Math.cos(q) * l; line([[x, y], [X, Y]], w > 4 ? c : lite(c, .14), w); oval(X, Y, w * .62, w * .62, lite(c, .3)); if (w > 2.6) for (const k of [-.62, .1, .7]) arm(X, Y, q + k, l * .66, w * .68); }; arm(0, 0, 0, 19 * s, 6.4 * s); },
  crystal: v => { const c = TH.leaf[v % 6], s = [1, .8, 1.1, 1.3, .85, .5][v]; oval(6, 1, 15 * s, 6 * s, SHADE, 2); for (const [a, h, w] of [[-9, 24, 6], [9, 20, 6], [0, 44, 8]]) { poly([[(a - w) * s, -3], [(a - w * .8) * s, -h * .72 * s], [a * s, -h * s], [a * s, 0]], lite(c, .28), .4); poly([[(a + w) * s, -3], [(a + w * .8) * s, -h * .72 * s], [a * s, -h * s], [a * s, 0]], dark(c, .14), .4); } },
  palm: v => { const s = [1, .84, 1.12, 1.3, .9, .5][v]; oval(9, 1, 17 * s, 6.4 * s, SHADE, 2); if (v === 5) { for (let i = 0; i < 6; i++) { const q = i * 1.047; oval(Math.cos(q) * 5, -5 + Math.sin(q) * 4, 4, 3.4, TH.leaf[5]); } oval(0, -5, 2.6, 2.4, '#FFE27A'); return; } const X = 9 * s, Y = -50 * s; for (let i = 0; i < 8; i++) { const k = i / 8, m = (i + 1) / 8; line([[X * k * k, Y * k], [X * m * m, Y * m]], i % 2 ? '#A9743A' : '#8F5E2E', (7 - i * .4) * s); } for (let i = 0; i < 8; i++) { const q = -2.95 + i * .4, a = X + Math.cos(q) * 25 * s, b = Y + Math.sin(q) * 13 * s + 9 * s, c = TH.leaf[i % 5]; poly([[X, Y - 2], [X + Math.cos(q) * 13 * s, Y + Math.sin(q) * 15 * s - 5 * s], [a, b], [X + Math.cos(q) * 12 * s, Y + Math.sin(q) * 10 * s + 2 * s]], c, 1.6); } for (const [a, b] of [[-3, 3], [3, 4]]) oval(X + a * s, Y + b * s, 3.4 * s, 3.6 * s, '#7A4A28'); },
  bamboo: v => { const s = [1, .84, 1.1, 1.3, .9, .5][v]; oval(8, 1, 17 * s, 6 * s, SHADE, 2); if (v === 5) return bush(0, 0, 6, TH.leaf[3]); for (const [a, h, c] of [[-9, 46, 0], [8, 52, 1], [-1, 62, 2]]) { for (let i = 0; i < 6; i++) line([[a * s, -h * s * i / 6], [a * s, -h * s * (i + 1) / 6 + 1.4]], TH.leaf[c], 4.4 * s); for (let i = 2; i < 7; i++) { const y = -h * s * i / 6; for (const k of [-1, 1]) poly([[a * s, y], [(a + k * 9) * s, y - 7 * s], [(a + k * 14) * s, y - 2 * s], [(a + k * 6) * s, y + 1.4 * s]], TH.leaf[3 + (i % 2)], .6); } } },
  chalk: v => { const s = [1, .82, 1.05, 1.25, .85, .5][v], c = TH.leaf[v % 6], ring = (x, y, r) => { g.strokeStyle = c; g.lineWidth = 2.2; g.setLineDash([9, 1.6]); g.beginPath(); for (let i = 0; i <= 14; i++) { const q = i / 14 * 6.4, k = r * (1 + .07 * Math.sin(i * 5 + v)); g.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k * .92); } g.stroke(); g.setLineDash([]); }; if (v === 5) return ring(0, -5, 8); line([[-3 * s, 0], [-2 * s, -20 * s]], c, 1.8); line([[3 * s, 0], [2 * s, -20 * s]], c, 1.8); if (v > 1) { for (const [y, w] of [[-14, 19], [-29, 15], [-43, 10]]) line([[-w * s, y * s], [0, (y - 19) * s], [w * s, y * s], [-w * s, y * s]], c, 2.2); } else { ring(0, -33 * s, 17 * s); for (let i = 0; i < 4; i++) line([[(-9 + i * 5) * s, (-27 + (i % 2) * 5) * s], [(-3 + i * 5) * s, (-37 + (i % 2) * 5) * s]], c, 1.4); } },
  // 螢光棒：白色握把，上面一顆會亮的圓球；最小的是一顆喇叭
  stick: v => { const c = TH.leaf[v % 6], s = [1, .84, 1.1, 1.28, .9, .5][v]; oval(6, 1, 13 * s, 5 * s, SHADE, 2); if (v === 5) { poly([[-7, 0], [-7, -13], [7, -13], [7, 0]], '#2B2540', 1.4); oval(0, -6, 4.4, 4.4, c, true); oval(0, -6, 1.8, 1.8, '#FFFFFF', true); return; } line([[0, 0], [0, -20 * s]], '#F6F2FF', 6.4 * s); line([[0, -4 * s], [0, -9 * s]], '#C9B8F0', 6.4 * s); poly([[-6 * s, -19 * s], [6 * s, -19 * s], [8 * s, -24 * s], [-8 * s, -24 * s]], '#E9E2FF', .8); const Y = -38 * s, r = 16 * s, q = g.createRadialGradient(-5 * s, Y - 6 * s, 1, 0, Y, r); q.addColorStop(0, '#FFFFFF'); q.addColorStop(.35, col(lite(c, .45), true)); q.addColorStop(1, col(c, true)); g.fillStyle = q; g.beginPath(); g.arc(0, Y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.6; g.stroke(); star(0, Y, 8 * s, '#FFFFFF', true); },
  // 三角錐和路障
  kegel: v => { if (v === 5) { oval(3, 1, 13, 4.6, SHADE, 2); for (const k of [-9, 9]) line([[k, 0], [k, -12]], '#8892A8', 2.4); for (let i = 0; i < 6; i++) poly([[-12 + i * 4, -7], [-8 + i * 4, -7], [-6 + i * 4, -13], [-10 + i * 4, -13]], i % 2 ? '#2B2E3C' : '#FFD23C', .3); oval(0, -16, 2.6, 2.6, '#FF5A4A', true); return; } const c = TH.leaf[v % 5], s = [1, .84, 1.12, 1.32, .92][v]; oval(7, 1, 16 * s, 6 * s, SHADE, 2); oval(0, -1 * s, 15 * s, 6 * s, dark(c, .22)); poly([[-10 * s, -2 * s], [10 * s, -2 * s], [2.6 * s, -46 * s], [-2.6 * s, -46 * s]], c, 1.4); poly([[1 * s, -1 * s], [10 * s, -2 * s], [2.6 * s, -46 * s], [.6 * s, -46 * s]], dark(c, .14), .6); for (const [y, w, h] of [[13, 7.6, 8], [28, 5, 6]]) poly([[-w * s, -y * s], [w * s, -y * s], [(w - 1.5) * s, -(y + h) * s], [-(w - 1.5) * s, -(y + h) * s]], '#FFFFFF', .8); },
  // 撐開的雨傘
  brolly: v => { const c = TH.leaf[v % 6], s = [.94, .8, 1.06, 1.26, .88, .56][v], w = 22 * s, y = -34 * s; oval(6, 1, 15 * s, 5.6 * s, SHADE, 2); line([[0, 0], [0, y]], '#8A6A4E', 2.8 * s); if (v !== 5) line([[0, 0], [0, 2], [3 * s, 4 * s], [6 * s, 1]], '#8A6A4E', 2.4 * s); g.fillStyle = col(c); g.beginPath(); g.moveTo(-w, y); g.bezierCurveTo(-w * .92, y - 25 * s, w * .92, y - 25 * s, w, y); for (let i = 0; i < 4; i++) g.quadraticCurveTo(w * (.75 - i * .5), y - 6 * s, w * (.5 - i * .5), y); g.fill(); g.fillStyle = col(lite(c, .34)); g.beginPath(); g.moveTo(-w * .5, y); g.bezierCurveTo(-w * .44, y - 22 * s, -w * .1, y - 19 * s, 0, y - 18.8 * s); g.bezierCurveTo(w * .1, y - 19 * s, w * .44, y - 22 * s, w * .5, y); g.quadraticCurveTo(w * .25, y - 6 * s, 0, y); g.quadraticCurveTo(-w * .25, y - 6 * s, -w * .5, y); g.fill(); line([[0, y - 18 * s], [0, y - 24 * s]], '#8A6A4E', 2 * s); },
  xtree: v => { if (v === 5) { oval(3, 1, 9, 4, SHADE, 2); for (const [a, c] of [[-4, '#E2382E'], [5, '#4C86D9']]) { poly([[a - 5, 0], [a - 5, -9], [a + 5, -9], [a + 5, 0]], c, 1); line([[a, 0], [a, -9]], '#FFFFFF', 1.8); } return; } const s = [.92, .78, 1.05, 1.28, .86][v]; pine(0, 0, s); for (let i = 0; i < 9; i++) { const k = i / 9, y = -(12 + k * 36) * s, x = Math.sin(i * 2.6) * 13 * (1 - k) * s; oval(x, y, 2.3, 2.3, ['#FF5A4A', '#FFE27A', '#6FC8FF', '#FF9AD0'][(i + v) % 4], true); } star(0, -57 * s, 6.4 * s, '#FFE27A'); },
  dead: v => { if (v === 5 || v === 1) { oval(4, 1, 12, 5, SHADE, 2); for (const k of [-5, 0, 5]) oval(k, -7, 6, 7.6, k ? '#D9702A' : '#F28A2E'); line([[0, -14], [2, -18]], '#4F7A3A', 3); const L = [[-4, -9], [4, -9]]; for (const [a, b] of L) poly([[a - 2, b + 1.6], [a + 2, b + 1.6], [a, b - 2]], '#FFE27A', .3, true); line([[-4.6, -4], [-1.6, -2.6], [1.6, -4], [4.6, -2.8]], '#FFE27A', 1.7); return; } const s = [1, .8, 1.15, 1.3, .85][v]; oval(7, 1, 15 * s, 6 * s, SHADE, 2); const arm = (x, y, q, l, w) => { const X = x + Math.sin(q) * l, Y = y - Math.cos(q) * l; line([[x, y], [X, Y]], '#4A2F45', w); if (w > 1.5) for (const k of [-.7, .45]) arm(X, Y, q + k, l * .72, w * .62); }; arm(0, 0, .06, 20 * s, 6 * s); },
};
Object.assign(ODD, groves({ oval, line, poly, lite, dark, star, col, ctx: () => g, leaf: () => TH.leaf }));   // 月奢華松果箱的二十二種
// 主題有 shine 的話，晚上的樹像有打燈
export const tree = v => { const keep = tone; if (TH.shine && tone === 'night') tone = 'lamp'; try { grow(v); } finally { tone = keep; } };
const grow = v => (v > 5 ? [() => flowering('#F6B8CB'), () => flowering('#F2762E', 1.1, 1), () => flowering('#F6B8CB', .76), () => flowering('#F3BE3C', .84), () => ODD.palm(0), () => flowering('#A98BE6', .9)][v - 6]() : ODD[TH.trees] ? ODD[TH.trees](v) : [() => oak(0, 0, 1), () => oak(0, 0, .8), () => pine(0, 0, 1.05), () => pine(0, 0, 1.25, TH.leaf[1]), () => pine(0, 0, .85, lite(TH.leaf[0], .1)), () => { bush(-.06, .06, 8); bush(.12, .02, 5, TH.leaf[3]); }][v]());
// 山：模型園區中間還空著的地方就是中央山脈。v：0 有雪的高山、1 兩座連在一起、2 圓一點的綠山
export const mount = v => {
  const [a, b] = P(1, 1), odd = !!TH.trees || TH.night, G = odd ? TH.leaf[1] : '#4E9A5E', M = (x, y, w, h, snow, s) => {
    const top = [x + w * .04, y - h], L = [[x - w * .5, y - h * .02], [x - w * .34, y - h * .3], [x - w * .2, y - h * .52], [x - w * .1, y - h * .82]], R = [[x + w * .14, y - h * .78], [x + w * .24, y - h * .5], [x + w * .38, y - h * .26], [x + w * .5, y]], F = [x + w * .06, y + w * .17], m1 = [x - w * .02, y - h * .6], m2 = [x + w * .1, y - h * .3], m3 = [x - w * .04, y - h * .08];
    oval(x + 8, y + w * .05, w * .54, w * .2, SHADE, 2); poly([L[0], L[1], L[2], L[3], top, m1, m2, m3, F, [x - w * .26, y + w * .13]], lite(G, .16 + s), 1.2); poly([top, R[0], R[1], R[2], R[3], [x + w * .3, y + w * .12], F, m3, m2, m1], dark(G, .1 - s), 1.2);
    for (const [u, k, d] of [[-.3, .22, .2], [-.18, .4, .16], [-.1, .2, .2], [-.36, .08, .12], [.2, .4, .14], [.3, .2, .16], [.16, .16, .14]]) poly([[x + w * u, y - h * k], [x + w * (u - d * .5), y - h * k + h * .2], [x + w * (u + d * .45), y - h * k + h * .19]], u < 0 ? lite(G, .3 + s) : dark(G, .2 - s), .8);
    if (snow) { poly([L[3], top, m1, [x - w * .06, y - h * .7], [x - w * .12, y - h * .66], [x - w * .15, y - h * .72]], '#FFFFFF', .8); poly([top, R[0], [x + w * .17, y - h * .66], [x + w * .1, y - h * .7], [x + w * .05, y - h * .62], m1], '#D5DFF0', .8); } };
  if (v === 0) M(a, b + 4, 156, 116, 1, 0); else if (v === 1) { M(a + 30, b - 8, 112, 92, 1, .06); M(a - 24, b + 8, 116, 74, 0, 0); } else { M(a - 30, b - 6, 104, 62, 0, .08); M(a + 24, b + 6, 120, 78, 0, 0); }
};
// 校園裡一直都在的房子：教學大樓（H，0、2、4、6 四種顏色）、宿舍（D，1）。2 × 2 塊地
export function hall(v) {
  if (v % 2) { for (const [y, h] of [[.18, 62], [1.12, 54]]) { shade(.14, y, 1.66, .62, h); box(.14, y, 1.66, .62, 0, h, '#EDEFF5', '#FFFFFF'); L(.14, 1.8, y + .62, 0, 6, '#8FB0DC'); for (let z = 11; z < h - 6; z += 12) { for (let i = 0; i < 8; i++) wl(.22 + i * .195, .34 + i * .195, y + .62, z, z + 7); L(.16, 1.78, y + .63, z - 3, z - 1.4, '#8FB0DC', .2); for (const k of [.12, .36]) wr(y + k, y + k + .14, 1.8, z, z + 7); } box(.5, y + .16, .3, .28, h, 9, '#DDE2EC'); } return; }
  const [c, d] = { 0: ['#F1ECE6', '#9FB6D8'], 2: ['#D9A08C', '#B9715C'], 4: ['#E8E4CF', '#8DAE8B'], 6: ['#D8E3EE', '#6F93BF'] }[v]; shade(.14, .16, 1.7, 1.66, 52); box(.14, .16, 1.7, .5, 0, 52, c); box(.14, .66, .5, 1.16, 0, 44, c); box(1.34, .66, .5, 1.16, 0, 44, c);
  for (let z = 9; z < 46; z += 13) { for (let i = 0; i < 3; i++) wl(.72 + i * .2, .85 + i * .2, .66, z, z + 8); if (z < 38) { for (const q of [.14, 1.34]) for (const i of [.08, .28]) wl(q + i, q + i + .13, 1.82, z, z + 8); for (let i = 0; i < 5; i++) wr(.74 + i * .21, .87 + i * .21, 1.84, z, z + 8); } for (let i = 0; i < 2; i++) wr(.22 + i * .2, .34 + i * .2, 1.84, z, z + 8); } for (const q of [.14, 1.34]) L(q, q + .5, 1.82, 0, 5, d); R(.66, 1.82, 1.84, 0, 5, dark(d)); flat(.7, .74, .58, 1.02, .4, TH.lawn, .4); bush(.98, 1.2, 8); bush(1.1, .98, 5.4);
}

// ---------- 路上的松鼠：一隻 = 重訓室裡的一個人 ----------
const FUR = ['#B8713A', '#9A6236', '#8B8794', '#C98B52', '#7A5138'], TEE = ['#E2574C', '#4C86D9', '#F2B632', '#3BA776', '#FFFFFF', '#7A3B9A', '#2FB0A6', '#E878A6'];
// n：第幾隻（決定毛色和衣服）；f：第幾格步伐 0–3；朝右下或左下走是正面，往上走是背面
export function walker(n, f, back) {
  const fur = FUR[Math.floor(rand(n) * FUR.length)], tee = TEE[Math.floor(rand(n + 50) * TEE.length)], s = [0, 1, 0, -1][f], hop = f % 2 ? 1 : 0;
  oval(0, 0, 7, 3, SHADE, 2);
  const tail = () => { g.strokeStyle = col(dark(fur, .2)); g.lineCap = 'round'; g.lineWidth = 6.5; g.beginPath(); g.moveTo(-4, -5 - hop); g.quadraticCurveTo(-12, -6 - hop, -10.5, -14 - hop); g.stroke(); g.lineWidth = 3; g.strokeStyle = col(lite(fur, .12)); g.beginPath(); g.moveTo(-6, -6 - hop); g.quadraticCurveTo(-11, -7.5 - hop, -10.2, -13.5 - hop); g.stroke(); };
  if (!back) tail();
  line([[-1.8, -4], [-1.8 + s * 2, -1]], dark(fur, .28), 3); line([[1.8, -4], [1.8 - s * 2, -1]], dark(fur, .28), 3);
  g.fillStyle = col(tee); g.beginPath(); g.roundRect(-4.6, -11.5 - hop, 9.2, 9, 4); g.fill();
  for (const e of [-1, 1]) { oval(e * 4.2, -20.5 - hop, 2.2, 2.6, fur); if (!back) oval(e * 4.2, -20.2 - hop, 1, 1.4, '#E9A58B'); }
  oval(0, -15.5 - hop, 6.6, 5.9, fur);
  if (back) tail(); else { oval(1.4, -13.6 - hop, 4.2, 3.1, '#F3DDB8'); oval(-1.2, -16 - hop, .95, 1.25, '#2A2140'); oval(3.6, -16 - hop, .95, 1.25, '#2A2140'); oval(1.6, -14.4 - hop, .9, .7, '#2A2140'); }
}

// ---------- 重訓室裡面：落地窗、紫色橫樑、藍色地墊、器材。hour 決定窗外的天色 ----------
export function room(w, h, tn) {
  const floor = 116, rect = (x, y, a, b, c, r = 0) => { g.fillStyle = col(c, true); g.beginPath(); g.roundRect(x, y, a, b, r); g.fill(); }, sky = { day: ['#9ADCF5', '#D6F1FB'], dusk: ['#F49A6C', '#FBD7A4'], night: ['#1B1F4E', '#43407F'] }[tn];
  rect(0, 0, w, floor, '#F4EEF9'); rect(0, floor, w, h - floor, '#6FA5CF');
  // 地墊接縫，越遠越密
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; for (const y of [floor + 14, floor + 36, floor + 68]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(w / 2 + i * 40, floor); g.lineTo(w / 2 + i * 88, h); g.stroke(); }
  for (let i = 0; i < 90; i++) oval(rand(i) * w, floor + 4 + rand(i + 200) * (h - floor - 6), 1, .7, ['#8CBBDD', '#5B91BC'][i % 2], true);
  const n = 5, gap = w / n;
  for (let i = 0; i < n; i++) {
    const x = i * gap + 9, a = gap - 18; const q = g.createLinearGradient(0, 22, 0, 92); q.addColorStop(0, sky[0]); q.addColorStop(1, sky[1]); g.save(); g.beginPath(); g.roundRect(x, 22, a, 70, 3); g.fillStyle = q; g.fill(); g.clip();
    if (tn === 'night') for (let k = 0; k < 7; k++) oval(x + rand(i * 9 + k) * a, 26 + rand(i * 5 + k + 40) * 36, .9, .9, '#FFFFFF', true); else for (const k of [0, 1]) oval(x + rand(i + k * 5) * a, 36 + rand(i * 3 + k) * 12, 15, 4.5, 'rgba(255,255,255,.7)', 2);
    for (let k = 0; k < 5; k++) oval(x + k * a / 4, 92, 15, 15 + rand(i * 5 + k) * 11, tn === 'night' ? '#1F4A4C' : tn === 'dusk' ? '#6E8A4E' : ['#6DBE72', '#5AAE68'][k % 2], true); g.restore();
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 3; g.beginPath(); g.roundRect(x, 22, a, 70, 3); g.moveTo(x + a / 2, 22); g.lineTo(x + a / 2, 92); g.stroke();
  }
  for (let i = 0; i <= n; i++) { rect(i * gap - 5, 0, 10, floor, '#7A3B9A'); rect(i * gap + 2, 0, 3, floor, '#5A2875'); } rect(0, 0, w, 13, '#7A3B9A'); rect(0, 11, w, 4, '#5A2875'); rect(0, floor - 9, w, 9, '#DDD2E8'); rect(0, floor - 1, w, 2, '#4F83AD');
  const bar = (x, y, a, r, c) => { rect(x, y - 1.2, a, 2.4, '#C9CEDC', 1); for (const [k, q] of [[5, r], [10, r * .8], [a - 13, r * .8], [a - 8, r]]) rect(x + k, y - q, 4, q * 2, c, 1.6); };
  // 深蹲架
  for (const x of [148, 196]) rect(x, 44, 5, 82, '#4A4663', 2); rect(146, 42, 57, 5, '#4A4663', 2); rect(142, 122, 17, 5, '#4A4663', 2); rect(190, 122, 17, 5, '#4A4663', 2); bar(128, 72, 93, 15, '#E2574C');
  // 啞鈴架
  for (const x of [322, 420]) rect(x, 78, 4, 48, '#6A7086', 2); for (const y of [88, 108]) { rect(320, y + 7, 106, 4, '#8D94A8', 2); for (let i = 0; i < 6; i++) { const x = 327 + i * 16.4; rect(x, y - 3, 4.4, 10, '#3C3654', 1.6); rect(x + 4, y, 4.4, 4, '#A9AFC0'); rect(x + 8, y - 3, 4.4, 10, '#3C3654', 1.6); } }
  // 滑輪機
  rect(244, 28, 5, 98, '#6A7086', 2); rect(286, 28, 5, 98, '#6A7086', 2); rect(242, 26, 52, 6, '#4A4663', 3); rect(275, 46, 9, 66, '#3C3654', 2); for (let y = 52; y < 108; y += 6) rect(276, y, 7, 1.6, '#8D94A8'); g.strokeStyle = '#3C3654'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(262, 32); g.lineTo(262, 54); g.stroke(); rect(249, 53, 26, 3, '#A9AFC0', 1.5); rect(253, 102, 20, 6, '#7A3B9A', 3); rect(261, 107, 4, 18, '#6A7086');
}

// ---------- 快取：每樣東西畫一次，之後只貼圖 ----------
const cache = new Map(); let px = 0;
export function sprite(key, w, h, ox, oy, res, tn, draw) {
  const k = `${key}|${tn}|${res}|${skin}`; let c = cache.get(k);
  if (!c) { c = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * res), height: Math.ceil(h * res) }); g = c.getContext('2d', { willReadFrequently: true }); g.scale(res, res); g.translate(ox, oy); setTone(tn); draw(); Object.assign(c, { w, h, ox, oy }); px += c.width * c.height; if (px > 2.4e7) { cache.clear(); px = 0; } cache.set(k, c); }   // 最多佔約 100 MB，滿了就重來
  return c;
}
export const put = (ctx, c, x, y, s = 1) => ctx.drawImage(c, x - c.ox * s, y - c.oy * s, c.w * s, c.h * s);
// 走路的松鼠：n 是第幾種打扮，step 是哪一步
export const run = (o, n, step, x, y, s = 1, back = 0) => { const res = Math.max(1, Math.min(3, Math.ceil(o.z * 1.5))); put(o.c, sprite(`walk-${n}-${step}-${back}`, 34, 34, 18, 28, res, o.dark ? 'night' : 'day', () => walker(n, step, !!back)), x, y, o.z * s); };
export const forget = k => { for (const x of cache.keys()) if (x.startsWith(k)) cache.delete(x); };
// 上面的 willReadFrequently 是要瀏覽器把圖放在一般記憶體：放顯示卡裡的，手機切到別的 App 會被清成空白。
// 回到畫面、或畫布拿回記憶體時叫 f 重畫；有的瀏覽器不理那個設定，所以順便看存著的圖還在不在，不在就全部丟掉（lost）
export const back = (cv, f) => {
  const go = () => { if (document.hidden) return; const c = cache.values().next().value, lost = !!c && !c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(Boolean); if (lost) { cache.clear(); px = 0; } f(lost); }, on = [[document, 'visibilitychange'], [window, 'pageshow'], [window, 'gl'], [cv, 'contextrestored']];
  for (const [x, e] of on) x.addEventListener(e, go); return () => { for (const [x, e] of on) x.removeEventListener(e, go); };
};
// 字型分成幾包，後面那幾包載好的時候，先前用別的字畫的招牌全部重畫（gl 是大家重畫的訊號）
globalThis.document?.fonts?.addEventListener?.('loadingdone', () => { cache.clear(); px = 0; dispatchEvent(new Event('gl')); });
export const lighten = () => { cache.clear(); px = 0; };   // 要切去相簿之前先把記憶體讓出來，網頁才不會被手機關掉
export const paint = ctx => { g = ctx; };
export const lot = n => (n > 6 ? [200, 270, 100, 214] : [128, 190, 64, 138]);   // 畫布多大、這塊地的上角在哪。七級的比較大
export const building = (part, n, res, tn) => sprite(`b-${part}-${n}`, ...lot(n), res, tn, () => { base(n); BUILD[part]?.(n); });   // 抽獎的五種房子和主題的樹寫在 decor.js，還沒載好以前先空著
export { star };
