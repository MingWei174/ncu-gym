// 地面：田徑場、球場、游泳池、棒球場、中大湖、大草坪、橢圓草坪、百花川。畫在 map.js 存著的那張地面上，鏡頭動的時候只搬圖
// x 是已經轉成世界座標的畫筆：1 = 一塊地的寬，圓形畫出來會自己變成躺平的
import { plaza } from './dome.js';
import { AREAS, CAMPUS, inside, PITCH as U, ROAD as W } from './campus.js';
import { gateway, outskirts } from './isle.js';
import { petal } from './flora.js';
import { gem } from './facet.js';
import { BLOOMS } from './moons.js';
import { theme, tint } from './town.js';

const rect = (x, c, a, b, w, h, r = .08) => { x.fillStyle = tint(c); x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); }, dot = (x, c, a, b, r, s = r, q = 0) => { x.fillStyle = tint(c); x.beginPath(); x.ellipse(a, b, r, s, q, 0, 7); x.fill(); };
const run = (x, c, w, pts, { close, dash } = {}) => { x.strokeStyle = tint(c); x.lineWidth = w; x.lineCap = dash ? 'butt' : 'round'; x.lineJoin = 'round'; x.setLineDash(dash || []); x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); if (close) x.closePath(); x.stroke(); x.setLineDash([]); };
const stadium = (x, a, b, h, r) => { x.beginPath(); x.moveTo(a - h, b - r); x.lineTo(a + h, b - r); x.arc(a + h, b, r, -Math.PI / 2, Math.PI / 2); x.lineTo(a - h, b + r); x.arc(a - h, b, r, Math.PI / 2, Math.PI * 1.5); x.closePath(); }, pitch = (x, c, a, b, h, r) => { stadium(x, a, b, h, r); x.fillStyle = tint(c); x.fill(); }, ring = (x, c, w, a, b, h, r) => { stadium(x, a, b, h, r); x.strokeStyle = tint(c); x.lineWidth = w; x.stroke(); };
const word = (x, t, a, b, size, c, w) => { x.save(); x.translate(a, b); x.scale(.01, .01); x.font = `700 ${size * 100}px GoRound, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (w) { x.lineJoin = 'round'; x.strokeStyle = tint(w); x.lineWidth = size * 22; x.strokeText(t, 0, 0); } x.fillStyle = tint(c); x.fillText(t, 0, 0); x.restore(); };
const up = (x, c, w, a, b, h) => run(x, c, w, [[a, b], [a - h, b - h]]);   // 直立的桿子：螢幕上往上，就是世界座標兩邊一起減

export const roads = x => outskirts(x, { run, rect, dot, word, tint, th: theme() });   // 校園外面的地和路，在 isle.js
const DRAW = {
  // 田徑場：藍色跑道、一條一條深淺的草地
  field(x, a, b, w, h) {
    const th = theme(), cx = a + w / 2, cy = b + h / 2, r = h / 2 - .32, k = w / 2 - r - .34, track = th.night || th.trees ? th.water[0] : '#5B86C9'; rect(x, th.brick, a, b, w, h, .3); pitch(x, '#F5EEE1', cx, cy, k, r + .06); pitch(x, track, cx, cy, k, r);
    for (const i of [1, 2, 3, 4]) ring(x, '#E4ECF8', .022, cx, cy, k, r - i * .15); pitch(x, '#F5EEE1', cx, cy, k, r - .74); pitch(x, th.brick, cx, cy, k, r - .78);
    const gw = k * 2 + 1.7, gh = (r - .86) * 2, gx = cx - gw / 2, gy = cy - gh / 2; for (let i = 0; i < 10; i++) rect(x, i % 2 ? th.lawn : th.lot, gx + i * gw / 10, gy, gw / 10 + .01, gh, 0);
    const line = (p, o) => run(x, '#FFFFFF', .035, p, o); line([[gx, gy], [gx + gw, gy], [gx + gw, gy + gh], [gx, gy + gh]], { close: 1 }); line([[cx, gy], [cx, gy + gh]]); x.beginPath(); x.arc(cx, cy, .46, 0, 7); x.stroke(); for (const s of [-1, 1]) { const e = cx + s * gw / 2; line([[e, cy - .7], [e - s * .55, cy - .7], [e - s * .55, cy + .7], [e, cy + .7]]); for (const q of [-.34, .34]) up(x, '#FFFFFF', .05, e, cy + q, .2); run(x, '#FFFFFF', .05, [[e - .2, cy - .54], [e - .2, cy + .14]]); }
    for (let i = 0; i < 6; i++) run(x, '#FFFFFF', .02, [[cx - k + .3, cy + r - .02 - i * .15], [cx - k + .3, cy + r - .14 - i * .15]]);
  },
  // 球場：籃球、網球各一排
  court(x, a, b, w, h) {
    const th = theme(); rect(x, th.brick, a, b, w, h, .3); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
      const X = a + .3 + i * 1.37, Y = b + .28 + j * 1.8, blue = j === 1; rect(x, blue ? '#4F8F86' : '#D98B5F', X, Y, 1.26, 1.66, .05); rect(x, blue ? '#66A88F' : '#E7A273', X + .12, Y + .12, 1.02, 1.42, .02);
      const L = p => run(x, '#FFFFFF', .026, p, { close: p.length > 2 }); L([[X + .12, Y + .12], [X + 1.14, Y + .12], [X + 1.14, Y + 1.54], [X + .12, Y + 1.54]]); L([[X + .12, Y + .83], [X + 1.14, Y + .83]]);
      if (blue) { L([[X + .3, Y + .12], [X + .3, Y + 1.54]]); L([[X + .96, Y + .12], [X + .96, Y + 1.54]]); for (const q of [.08, 1.18]) up(x, '#4A4663', .04, X + q, Y + .83, .1); run(x, '#FFFFFF', .05, [[X, Y + .75], [X + 1.1, Y + .75]]); } else { x.beginPath(); x.arc(X + .63, Y + .83, .17, 0, 7); x.stroke(); for (const s of [0, 1]) { x.beginPath(); x.arc(X + .63, Y + (s ? 1.54 : .12), .36, s ? Math.PI : 0, s ? 0 : Math.PI); x.stroke(); up(x, '#4A4663', .045, X + .63, Y + (s ? 1.6 : .06), .26); rect(x, '#FFFFFF', X + .22, Y + (s ? 1.22 : -.32), .3, .2, .02); } }
    }
  },
  // 游泳池：八條水道，旁邊一個圓圓的小朋友池和三把陽傘
  pool(x, a, b, w, h) {
    const X = a + .85, Y = b + .7, W1 = w - 1.45, H1 = 2.9; rect(x, '#EADCC2', a, b, w, h, .3); rect(x, '#F6EDDB', a + .2, b + .2, w - .4, h - .4, .24); rect(x, '#FFFFFF', X - .12, Y - .12, W1 + .24, H1 + .24, .12); rect(x, '#4FB9DD', X, Y, W1, H1, .06); rect(x, '#7FD5EE', X + .1, Y + .1, W1 - .2, H1 - .2, .05);
    for (let i = 0; i < 9; i++) { const y = Y + i * H1 / 9; if (i) run(x, i === 4 || i === 5 ? '#F2C94C' : i % 2 ? '#E2574C' : '#FFFFFF', .05, [[X, y], [X + W1, y]], { dash: [.15, .06] }); rect(x, '#3F6FA8', X - .42, y + .07, .24, .18, .03); }
    const [p, q] = [a + 1.35, b + h - 1.15]; dot(x, '#FFFFFF', p, q, .82); dot(x, '#4FB9DD', p, q, .72); dot(x, '#A5E3F3', p - .06, q - .06, .5); for (const [i, c] of ['#F2607D', '#FFC94A', '#6FBF73'].entries()) { const u = a + 2.95 + i * .98; rect(x, '#FFFFFF', u - .34, q - .3, .28, .74, .06); rect(x, '#FFFFFF', u + .06, q - .3, .28, .74, .06); dot(x, c, u, q - .22, .36); dot(x, '#FFFFFF', u, q - .22, .1); }
  },
  // 棒球場：本壘在最下面的角，外野往上打開
  ball(x, a, b, w, h) {
    const th = theme(), X = a + w - 1.35, Y = b + h - 1.35, fan = (c, r) => { x.fillStyle = tint(c); x.beginPath(); x.moveTo(X, Y); x.arc(X, Y, r, Math.PI, Math.PI * 1.5); x.closePath(); x.fill(); }, dirt = '#D9A472';
    rect(x, th.lawn, a, b, w, h, .4); dot(x, '#C98F5E', X, Y, 1); fan('#3F6FA8', 6.85); fan('#C98F5E', 6.72); for (let r = 6.3, i = 0; i < 6; r -= .55, i++) fan(i % 2 ? th.lawn : th.lot, r); fan(dirt, 3.05); rect(x, th.lot, X - 1.95, Y - 1.95, 1.75, 1.75, .06); dot(x, dirt, X - 1.08, Y - 1.08, .3); rect(x, '#FFFFFF', X - 1.17, Y - 1.11, .18, .06, 0);
    for (const e of [[X - 6.7, Y], [X, Y - 6.7]]) run(x, '#FFFFFF', .055, [[X, Y], e]); for (const [i, j] of [[0, 0], [2.1, 0], [2.1, 2.1], [0, 2.1]]) rect(x, '#FFFFFF', X - i - .11, Y - j - .11, .22, .22, .03); rect(x, '#3F6FA8', X - 3.7, Y + .4, 1.9, .42, .06); rect(x, '#B4553C', X + .4, Y - 3.7, .42, 1.9, .06); for (const [i, j] of [[-6.7, 0], [0, -6.7]]) up(x, '#F2C94C', .07, X + i, Y + j, .5);
  },
  // 大草坪：鋪著野餐墊
  green(x, a, b, w, h) {
    const th = theme(); rect(x, th.lawn, a, b, w, h, .4); for (let i = 0; i < 6; i += 2) rect(x, th.lot, a + .25 + i * (w - .5) / 6, b + .25, (w - .5) / 6, h - .5, 0); run(x, '#F0E4CE', .26, [[a + .5, b + h - .5], [a + w * .4, b + h * .6], [a + w * .62, b + h * .52], [a + w - .5, b + .5]]);
    for (const [p, q, c] of [[1.35, 1.3, '#E2574C'], [2.7, .95, '#4C86D9'], [1.1, 2.9, '#F2B632'], [4.5, 2.9, '#7A3B9A'], [3.3, 4.6, '#E878A6'], [4.75, 4.35, '#3BA776']]) { rect(x, '#FFFFFF', a + p - .46, b + q - .36, .92, .72, .04); for (let i = 0; i < 4; i++) rect(x, c, a + p - .44 + i * .23, b + q - .34, .115, .68, 0); x.globalAlpha = .45; for (let j = 0; j < 3; j++) rect(x, c, a + p - .44, b + q - .34 + j * .24, .88, .12, 0); x.globalAlpha = 1; dot(x, '#B98449', a + p + .2, b + q - .1, .13); dot(x, '#FFF6DC', a + p - .2, b + q + .12, .09); }
  },
  // 松林：樹在 map.js 種，地上一條小路和掉下來的松果
  pines(x, a, b, w, h) { const th = theme(); rect(x, th.lawn, a, b, w, h, .4); dot(x, th.lot, a + w * .4, b + h * .3, 1.5, 1.2); dot(x, th.lot, a + w * .6, b + h * .84, 1.7, .9); run(x, '#E6CFA6', .34, [[a + .1, b + h * .22], [a + w * .36, b + h * .34], [a + w * .56, b + h * .3], [a + w * .72, b + h * .5], [a + w * .6, b + h * .82], [a + w - .1, b + h * .9]]); for (let i = 0; i < 26; i++) dot(x, i % 3 ? '#9A6236' : '#C98F5E', a + .4 + rand(i) * (w - .8), b + .4 + rand(i + 60) * (h - .8), .055, .04); },
  // 中大湖：湖心小島、木棧橋、岸邊一圈步道
  lake(x, a, b, w, h) {
    const th = theme(), cx = a + w / 2, cy = b + h / 2, blob = (c, k) => { x.fillStyle = tint(c); x.beginPath(); for (let i = 0; i <= 40; i++) { const q = i / 40 * Math.PI * 2, r = 1 + .07 * Math.sin(q * 3 + 1) + .05 * Math.sin(q * 5); const X = cx + Math.cos(q) * (w / 2 - .5) * r * k, Y = cy + Math.sin(q) * (h / 2 - .5) * r * k; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.fill(); };
    rect(x, th.lawn, a, b, w, h, .4); blob('#F0E4CE', 1.04); blob(th.lawn, .95); blob('#C9C2B4', .9); blob(th.water[0], .86); blob(th.water[1], .7);
    for (let i = 0; i < 16; i++) { const q = i * 2.4, r = .5 + (i * .37 % 1) * 1.3; run(x, '#FFFFFF', .035, [[cx + Math.cos(q) * r - .14, cy + Math.sin(q) * r], [cx + Math.cos(q) * r + .12, cy + Math.sin(q) * r]]); }
    dot(x, '#C9C2B4', cx + .1, cy + .05, .78, .66); dot(x, th.lawn, cx + .1, cy + .05, .7, .58); run(x, '#A8744A', .2, [[cx - .5, cy + .35], [cx - 1.9, cy + 1.2]]); run(x, '#E0B27E', .13, [[cx - .5, cy + .35], [cx - 1.9, cy + 1.2]], {}); for (const [p, q, s] of [[-1.3, -.9, .16], [-1, -1.15, .12], [1.35, .95, .15], [1.55, .6, .1], [.4, 1.5, .13]]) { dot(x, '#4FA76A', cx + p, cy + q, s); dot(x, th.bloom, cx + p + .03, cy + q - .02, s * .35); }
  },
  // 正門的橢圓草坪：一圈車道，樹籬修成字
  oval(x, a, b, w, h) {
    const th = theme(), cx = a + w / 2, cy = b + h / 2, r = h / 2 - .1, k = w / 2 - r - .1; rect(x, th.lawn, a, b, w, h, .3); const link = (c, e) => { for (const g of [1, 2]) rect(x, c, a + g * U - e, b - .1, W + e * 2, .7, 0); for (const s of [-1, 1]) run(x, c, W + e * 2, [[cx + s * w / 2, b + W / 2], [cx + s * (w / 2 - .5), b + W / 2 + .04], [cx + s * (k + r * .66), cy - r * .66]]); };   // 圓環接到旁邊的路：上面兩條、左上右上各一條
    x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); link(th.kerb, .06); pitch(x, th.kerb, cx, cy, k, r + .06); link(th.road, 0); pitch(x, th.road, cx, cy, k, r); x.restore(); ring(x, th.dash, .05, cx, cy, k, r - .34); pitch(x, th.kerb, cx, cy, k, r - .66); pitch(x, th.lawn, cx, cy, k, r - .72); pitch(x, th.lot, cx, cy, k, r - .86);
    for (const [i, t] of [...'中大', ...'松鼠'].entries()) word(x, t, cx + [-1.95, -1.05, 1.05, 1.95][i], cy + .03, .82, '#FFF6DC', '#4FA05A'); dot(x, '#F6A034', cx, cy, .44); dot(x, '#FFF6DC', cx, cy, .36); word(x, '練', cx, cy + .02, .44, '#7A3B9A');
    for (let i = 0; i < 26; i++) { const q = i / 26 * Math.PI * 2, e = r - .8; dot(x, ['#F2607D', '#FFC94A', '#FFFFFF'][i % 3], cx + Math.sign(Math.cos(q)) * k + Math.cos(q) * e, cy + Math.sin(q) * e, .045); }
  },
  // 中大路：中間一條路，兩邊的木棉花在 map.js 種
  avenue(x, a, b, w, h) { const th = theme(), cx = a + w / 2; rect(x, th.lawn, a, b, w, h, .2); rect(x, th.kerb, cx - .62, b - .1, 1.24, h + .2, 0); rect(x, th.road, cx - .54, b - .1, 1.08, h + .2, 0); run(x, th.dash, .06, [[cx, b], [cx, b + h]], { dash: [.3, .24] }); for (let i = 0, n = Math.round(h * 8); i < n; i++) dot(x, i % 3 ? '#F2762E' : '#F9A03F', cx + (i % 2 ? 1 : -1) * (.78 + (i * .37 % 1) * .6), b + .2 + i / n * (h - .4), .05); },
  dome: (x, a, b, w, h) => plaza(x, a, b, w, h, { rect, dot, run, th: theme() }),
  pond(x, a, b, w, h) { const th = theme(), cx = a + w / 2, cy = b + h / 2; rect(x, th.lawn, a, b, w, h, .2); dot(x, '#F0E4CE', cx, cy, 1.12, .94); dot(x, th.water[0], cx, cy, .98, .8); dot(x, th.water[1], cx - .08, cy - .06, .72, .56); for (let i = 0; i < 11; i++) { const q = i * 2.4, r = .28 + (i * .41 % 1) * .52; dot(x, i % 3 ? '#4FA05A' : '#6CBF6A', cx + Math.cos(q) * r, cy + Math.sin(q) * r * .8, .13); if (i % 2) dot(x, th.bloom, cx + Math.cos(q) * r, cy + Math.sin(q) * r * .8 - .02, .06); } },
};
// 百花川：沿著擂台下面那條路流過整個校園，直的路從橋上過
export function areas(x) {
  const th = theme(); for (const [k, i, j, m, n] of AREAS) DRAW[k](x, i * U - W, j * U - W, m * U + W, n * U + W);
  const y = 2 * U - W, from = Math.min(...CAMPUS.filter(c => c[1] === 1).map(c => c[0])) * U - W, to = (Math.max(...CAMPUS.filter(c => c[1] === 1).map(c => c[0])) + 1) * U; rect(x, th.lawn, from, y, to - from, W, .06); rect(x, '#EFE3CF', from, y + .03, to - from, .16, .04);
  const wave = (d, k) => Array.from({ length: 80 }, (_, q) => { const X = from + (to - from) * q / 79; return [X, y + .39 + d + Math.sin(X * 1.9) * .035 * k]; }); run(x, '#C9C2B4', .36, wave(0, 1)); run(x, th.water[0], .29, wave(0, 1)); run(x, th.water[1], .1, wave(-.05, 1.4)); for (let X = from + .15, q = 0; X < to; X += .17, q++) dot(x, ['#F6A034', '#FFD54A', '#F2762E'][q % 3], X, y + .2 + (q % 2) * .03, .036);
  for (const [i, j] of CAMPUS) { if (j !== 1 || !inside(i - 1, 1) || AREAS.some(([, a, b, m, n]) => i > a && i < a + m && b <= 1 && b + n > 1)) continue; const X = i * U - W; rect(x, th.kerb, X, y - .02, W, W + .04, .03); rect(x, th.road, X + .07, y - .02, W - .14, W + .04, 0); for (const s of [.03, W - .03]) run(x, '#FFFFFF', .05, [[X + s - .07, y - .09], [X + s - .07, y + W - .09]]); }
  gateway(x, { run, rect, th });
}
// 天氣：主題飄的東西，跟著鏡頭有遠有近。w、h 是畫面大小，cx、cy 是鏡頭移動了多少像素
const rand = n => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); }, mod = (a, b) => ((a % b) + b) % b;
const FALL = {   // [幾個, 往右、往下每秒幾像素, 怎麼畫(x, 大小, 第幾個, 秒)]
  petal: [44, 26, 34, (x, s, i, t) => { x.rotate(t * .9 + i); x.fillStyle = i % 3 ? '#F9C3D5' : '#FFFFFF'; x.beginPath(); x.ellipse(0, 0, 5 * s, 2.8 * s * Math.abs(Math.cos(t * 1.4 + i)) + .6, 0, 0, 7); x.fill(); }],
  flame: [44, 22, 36, (x, s, i, t) => { x.rotate(t * .9 + i); x.fillStyle = ['#F4553A', '#FF7A3C', '#FFA24A', '#E0342E'][i % 4]; x.beginPath(); x.ellipse(0, 0, 5.4 * s, 3 * s * Math.abs(Math.cos(t * 1.4 + i)) + .6, 0, 0, 7); x.fill(); }],
  leaf: [34, 30, 40, (x, s, i, t) => { x.rotate(t * 1.1 + i * 2); x.scale(1, .35 + .65 * Math.abs(Math.cos(t * 1.7 + i))); x.fillStyle = ['#E58A35', '#C4512E', '#F2B04A'][i % 3]; x.beginPath(); for (let k = 0; k < 10; k++) { const q = k * .628, r = (k % 2 ? 2.6 : 6.4) * s; x.lineTo(Math.cos(q) * r, Math.sin(q) * r); } x.fill(); }],
  snow: [70, 8, 38, (x, s, i, t) => { x.translate(Math.sin(t + i) * 7, 0); x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.arc(0, 0, 2.6 * s, 0, 7); x.fill(); }],
  bubble: [36, 4, -36, (x, s, i, t) => { x.translate(Math.sin(t * 1.3 + i) * 6, 0); const r = 5.4 * s; x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1.3; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(-r * .36, -r * .36, r * .22, 0, 7); x.fill(); }],
  rain: [60, -70, 620, (x, s) => { x.strokeStyle = 'rgba(150,215,255,.55)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, 0); x.lineTo(1.8, -15 * s); x.stroke(); }],
  star: [54, 0, 0, (x, s, i, t) => { const k = .35 + .65 * Math.abs(Math.sin(t * (.6 + rand(i) * .9) + i)); x.globalAlpha = k; x.fillStyle = ['#FFFFFF', '#A9E4FF', '#FFE7A0'][i % 3]; x.beginPath(); for (let q = 0; q < 8; q++) { const r = (q % 2 ? 1 : 4.4) * s; x.lineTo(Math.cos(q * .785) * r, Math.sin(q * .785) * r); } x.fill(); }],
  confetti: [46, 12, 64, (x, s, i, t) => { x.rotate(t * 2.2 + i); x.fillStyle = ['#FFD76B', '#E2574C', '#FFFFFF', '#F28A2E'][i % 4]; x.fillRect(-3 * s, -2 * s * Math.cos(t * 4 + i), 6 * s, 4 * s * Math.cos(t * 4 + i)); }],
  tung: [40, 20, 32, (x, s, i, t) => { x.rotate(t * .8 + i); x.scale(1, .5 + .5 * Math.abs(Math.cos(t + i))); x.fillStyle = '#FFFFFF'; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(Math.cos(k * 1.257) * 3.6 * s, Math.sin(k * 1.257) * 3.6 * s, 3.2 * s, 2.3 * s, k * 1.257, 0, 7); x.fill(); } x.fillStyle = '#E2708A'; x.beginPath(); x.arc(0, 0, 1.5 * s, 0, 7); x.fill(); }],
  balloon: [15, 6, -30, (x, s, i, t) => { x.translate(Math.sin(t + i) * 8, 0); x.strokeStyle = 'rgba(90,90,120,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 10 * s); x.quadraticCurveTo(3 * s, 18 * s, 0, 26 * s); x.stroke(); x.fillStyle = ['#FF8FB0', '#5F9ADC', '#FFD36B', '#8FE3B0', '#C9A6E4'][i % 5]; x.beginPath(); x.ellipse(0, 0, 8.4 * s, 10 * s, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(-3 * s, -4 * s, 2 * s, 3 * s, .4, 0, 7); x.fill(); }],
  blade: [30, 34, 40, (x, s, i, t) => { x.rotate(t * 1.2 + i * 2); x.scale(1, .3 + .7 * Math.abs(Math.cos(t * 1.6 + i))); x.fillStyle = i % 2 ? '#6CB45C' : '#A6D878'; x.beginPath(); x.moveTo(-9 * s, 0); x.quadraticCurveTo(0, -3.4 * s, 9 * s, 0); x.quadraticCurveTo(0, 3.4 * s, -9 * s, 0); x.fill(); }],
  dust: [40, 3, 9, (x, s, i, t) => { x.globalAlpha = .3 + .4 * Math.abs(Math.sin(t * .7 + i)); x.fillStyle = ['#FFFFFF', '#FFE08A', '#F8B4C8'][i % 3]; x.beginPath(); x.arc(0, 0, 1.7 * s, 0, 7); x.fill(); }],
  lamp: [16, 5, -17, (x, s, i, t) => { x.translate(Math.sin(t * .6 + i) * 7, 0); const g = x.createRadialGradient(0, 0, 0, 0, 0, 34 * s); g.addColorStop(0, 'rgba(255,170,70,.55)'); g.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = g; x.fillRect(-34 * s, -34 * s, 68 * s, 68 * s); x.fillStyle = '#FFB04A'; x.beginPath(); x.moveTo(-6 * s, 8 * s); x.lineTo(-9 * s, -7 * s); x.quadraticCurveTo(0, -14 * s, 9 * s, -7 * s); x.lineTo(6 * s, 8 * s); x.fill(); x.fillStyle = `rgba(255,246,200,${.7 + .3 * Math.sin(t * 6 + i)})`; x.beginPath(); x.ellipse(0, 4 * s, 4 * s, 5 * s, 0, 0, 7); x.fill(); }],
  ginkgo: [34, 26, 36, (x, s, i, t) => { x.rotate(t * .9 + i * 2); x.scale(1, .4 + .6 * Math.abs(Math.cos(t * 1.5 + i))); x.fillStyle = ['#F2B92A', '#FFD95C', '#E0A81E'][i % 3]; x.beginPath(); x.moveTo(0, 5 * s); x.arc(0, 0, 7 * s, Math.PI * 1.12, Math.PI * 1.46); x.lineTo(0, -4 * s); x.arc(0, 0, 7 * s, Math.PI * 1.54, Math.PI * 1.88); x.fill(); x.strokeStyle = x.fillStyle; x.lineWidth = 1.2 * s; x.beginPath(); x.moveTo(0, 4 * s); x.lineTo(1 * s, 11 * s); x.stroke(); }],
  party: [50, 10, 58, (x, s, i, t) => { x.rotate(t * 2 + i); x.fillStyle = ['#E2574C', '#4C86D9', '#FFD36B', '#5FBE74', '#FFFFFF'][i % 5]; x.fillRect(-3.4 * s, -2.2 * s * Math.cos(t * 4 + i), 6.8 * s, 4.4 * s * Math.cos(t * 4 + i)); }],
  candy: [26, 10, 42, (x, s, i, t) => { x.rotate(t + i); const c = ['#F2607D', '#5FB4EE', '#FFC94A', '#9B6BD8'][i % 4]; x.fillStyle = c; x.beginPath(); x.arc(0, 0, 3.8 * s, 0, 7); x.fill(); for (const k of [-1, 1]) { x.beginPath(); x.moveTo(k * 3.4 * s, 0); x.lineTo(k * 8 * s, -3 * s); x.lineTo(k * 8 * s, 3 * s); x.fill(); } x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(-1.2 * s, -1.2 * s, 1.1 * s, 0, 7); x.fill(); }],
  bat: [11, 46, 4, (x, s, i, t) => { x.translate(0, Math.sin(t * 1.8 + i) * 12); const f = Math.sin(t * 11 + i) * 5 * s; x.fillStyle = '#2A1B3D'; x.beginPath(); x.moveTo(0, 2 * s); x.quadraticCurveTo(-5 * s, -2 * s, -12 * s, -f); x.quadraticCurveTo(-8 * s, 3 * s, -4 * s, 3 * s); x.quadraticCurveTo(0, 6 * s, 4 * s, 3 * s); x.quadraticCurveTo(8 * s, 3 * s, 12 * s, -f); x.quadraticCurveTo(5 * s, -2 * s, 0, 2 * s); x.fill(); }],
  note: [34, 5, -26, (x, s, i, t) => { x.translate(Math.sin(t * 1.1 + i) * 9, 0); x.rotate(.2 * Math.sin(t * 1.6 + i)); const c = ['#FF7AC8', '#7AE4FF', '#FFE27A', '#B79AFF', '#8FFFC0'][i % 5]; x.globalAlpha = .55 + .45 * Math.abs(Math.sin(t * 1.3 + i)); if (i % 4 === 3) { x.fillStyle = c; x.beginPath(); for (let q = 0; q < 8; q++) { const r = (q % 2 ? 1.2 : 5.4) * s; x.lineTo(Math.cos(q * .785) * r, Math.sin(q * .785) * r); } x.fill(); return; } x.fillStyle = x.strokeStyle = c; x.lineWidth = 1.7 * s; x.beginPath(); x.ellipse(0, 6 * s, 3.8 * s, 2.8 * s, -.3, 0, 7); x.fill(); x.beginPath(); x.moveTo(3.2 * s, 5 * s); x.lineTo(3.2 * s, -8 * s); x.quadraticCurveTo(8 * s, -5 * s, 7 * s, 0); x.stroke(); }],
  // 石破花開的主題：th.m 是幾月，飄那個月的碎石或花瓣
  ores: [30, 4, -20, (x, s, i, t, th) => { x.translate(Math.sin(t * .8 + i) * 8, 0); x.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * .9 + i)); if (i % 3) gem(x, th.m, 0, 0, (2.6 + rand(i) * 3) * s, t * .6 + i); else { x.fillStyle = '#FFFFFF'; x.beginPath(); for (let q = 0; q < 8; q++) { const r = (q % 2 ? 1 : 4.4) * s; x.lineTo(Math.cos(q * .785) * r, Math.sin(q * .785) * r); } x.fill(); } }],
  florid: [44, 24, 32, (x, s, i, t, th) => { x.scale(1, .45 + .55 * Math.abs(Math.cos(t * 1.3 + i))); petal(x, BLOOMS[th.m].f, 0, 0, 5.6 * s, t * .9 + i, .95); }],
  mist: [7, 12, 0, (x, s, i) => { x.scale(2.4 + rand(i), .5); const g = x.createRadialGradient(0, 0, 4, 0, 0, 90 * s); g.addColorStop(0, 'rgba(250,248,240,.5)'); g.addColorStop(1, 'rgba(250,248,240,0)'); x.fillStyle = g; x.fillRect(-90 * s, -90 * s, 180 * s, 180 * s); }],
};
// 整片的鉛筆斜線：畫一塊 256 見方、邊邊接得起來的，之後一直重複
const SCRATCH = {}; const scratch = (x, kind) => SCRATCH[kind] ||= (() => { const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), g = c.getContext('2d'), k = kind === 'chalk'; g.lineCap = 'round'; for (let i = 0; i < 210; i++) { const X = rand(i) * 256, Y = rand(i + 300) * 256, l = 16 + rand(i + 40) * 44, a = i % 9 ? -.78 : .7; g.strokeStyle = k ? `rgba(226,218,255,${.05 + .1 * rand(i + 7)})` : `rgba(74,62,88,${.04 + .09 * rand(i + 7)})`; g.lineWidth = .7 + rand(i + 5) * 1.1; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { g.beginPath(); g.moveTo(X + ox, Y + oy); g.lineTo(X + ox + Math.cos(a) * l, Y + oy + Math.sin(a) * l); g.stroke(); } } return x.createPattern(c, 'repeat'); })();
export function sky(x, w, h, t, cx, cy, th = theme()) {
  if (th.wash) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, th.wash[0]); g.addColorStop(1, th.wash[1]); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  if (th.hatch) { x.fillStyle = scratch(x, th.hatch); x.fillRect(0, 0, w, h); }
  const f = FALL[th.fall]; if (!f) return; const [n, vx, vy, draw] = f, W2 = w + 80, H2 = h + 80;
  for (let i = 0; i < n; i++) { const near = .55 + rand(i + 7) * .75; x.save(); x.translate(mod(rand(i) * W2 + (t * vx - cx * .6) * near, W2) - 40, mod(rand(i + 50) * H2 + (t * vy - cy * .6) * near, H2) - 40); draw(x, near, i, t, th); x.restore(); }
}
