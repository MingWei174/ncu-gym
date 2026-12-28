// 松果新城的城門和圓環、中大的正門、後門、側門：一開始就在，不能搬也不用買。畫法跟其他房子一樣，排進地圖的事在 transit.js
import { BLVD, CORE, FRONT, GATES, PITCH as U, spot, WAYS } from './campus.js';
import { kit } from './town.js';

const { P, poly, oval, disc, line, box, L, R, cyl, wl, wr, col, lit, dark, lite, SHADE, bush, pen, flag } = kit, { sin, cos, PI } = Math;
const text = (s, x, y, size, c) => { const g = pen(); g.font = `700 ${size}px GoRound, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col(c); g.fillText(s, x, y); };
// 寫在牆上的字：k 是 .5 寫在朝左下的牆，-.5 寫在朝右下的牆
const onWall = (s, [X, Y], k, size, c) => { const g = pen(); g.save(); g.translate(X, Y); g.transform(1, k, 0, 1, 0, 0); text(s, 0, 0, size, c); g.restore(); };
// 一顆松果：尖頭朝上，鱗片一排一排往下疊、越下面越張開，底部兩邊伸出松針。x、y 是底部中間的像素
const cone = (x, y, w, h, [deep, mid, edge] = ['#5E3320', '#9A5A2C', '#D9924A']) => {
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const q = -.12 + i * .2; line([[x + s * w * .16, y - h * .06], [x + s * (w * .16 + cos(q) * w * .52), y - h * .06 - sin(q) * w * .52]], i % 2 ? '#3F8A5A' : '#5BAE6E', w * .055); }
  for (let r = 0; r < 9; r++) { const v = r / 8, W = w * (.07 + .43 * sin(PI * (.04 + .6 * v)) ** .9), Y = y - h * (.95 - .84 * v), n = r < 1 ? 1 : r < 3 ? 2 + (r % 2) : 3 + (r % 2), s = W * 2 / n; for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * s, side = i / n < .5; poly([[X - s * .62, Y - h * .035], [X - s * .3, Y - h * .1], [X + s * .3, Y - h * .1], [X + s * .62, Y - h * .035], [X, Y + h * .085]], deep, w * .02); poly([[X - s * .5, Y - h * .045], [X - s * .24, Y - h * .092], [X + s * .24, Y - h * .092], [X + s * .5, Y - h * .045], [X, Y + h * .045]], side ? edge : mid, w * .014); oval(X, Y - h * .042, s * .13, h * .016, side ? lite(edge, .4) : lite(mid, .25)); } }
};
// 一根柱子：石頭底座、奶油色柱身、頂著一顆松果
const pier = (x, y, h = 78) => { const [a, b] = P(x, y, h + 20); box(x - .46, y - .46, .92, .92, 0, 12, '#CDBFAF'); box(x - .35, y - .35, .7, .7, 12, h, '#F8EEDF'); L(x - .35, x + .35, y + .35, 17, 25, '#7A3B9A', .3); R(y - .35, y + .35, x + .35, 17, 25, dark('#7A3B9A'), .3); wl(x - .15, x + .15, y + .35, 36, h - 16); wr(y - .15, y + .15, x + .35, 36, h - 16); box(x - .47, y - .47, .94, .94, h + 12, 8, '#B65A2A', '#D98A4E'); cone(a, b + 7, 50, 66); };
// 兩根柱子中間的拱：e 是 1 跨過松果大道（字朝校園），0 跨過機場大道（字朝南）
const span = (e, name, half = 1.42) => {
  const Q = (u, z, w = .26) => (e ? P(w, u, z) : P(u, w, z)), N = Array.from({ length: 19 }, (_, i) => (i / 9 - 1) * half), arc = u => 1 - (u / half) ** 2, low = u => 66 + 17 * arc(u), high = u => 98 + 15 * arc(u), c = '#C66A33';
  poly([...N.map(u => Q(u, high(u))), ...[...N].reverse().map(u => Q(u, high(u), -.26))], lite(c, .3), .6); poly([...N.map(u => Q(u, low(u))), ...[...N].reverse().map(u => Q(u, high(u)))], e ? dark(c, .06) : c, .8);
  for (const f of [u => low(u) + 3.6, u => high(u) - 3.6]) line(N.map(u => Q(u, f(u))), '#FFDFA0', 2.2); [...name].forEach((ch, i) => { const n = name.length, u = ((i + .5) / n * 2 - 1) * half * .88 * (e ? -1 : 1); onWall(ch, Q(u, (low(u) + high(u)) / 2), e ? -.5 : .5, 25, '#FFF6E0'); });
};
// 小門：木頭柱子、紅燈籠，後門用；寫哪兩個字都行
const lych = (e, name, half, c, ink) => { const Q = (u, z, w = .1) => (e ? P(w, u, z) : P(u, w, z)); for (const s of [-1, 1]) { const [x, y] = e ? [0, s * half] : [s * half, 0]; box(x - .14, y - .14, .28, .28, 0, 74, '#8E4B36'); box(x - .2, y - .2, .4, .4, 0, 9, '#6E3A2E'); } poly([Q(-half - .35, 78), Q(half + .35, 78), Q(half + .35, 100), Q(-half - .35, 100)], c, 1); poly([Q(-half - .5, 100, .28), Q(half + .5, 100, .28), Q(half + .3, 112, -.05), Q(-half - .3, 112, -.05)], '#2F8F6A', 1); [...name].forEach((ch, i) => onWall(ch, Q(((i + .5) / name.length * 2 - 1) * half * .7 * (e ? -1 : 1), 89), e ? -.5 : .5, 19, ink)); for (const u of [-.72, -.24, .24, .72]) { const [a, b] = Q(u * half, 78); line([[a, b], [a, b + 5]], '#5A3A2A', 1.4); oval(a, b + 12, 6.4, 7.6, lit() ? '#FF7A4A' : '#E2473C', lit() ? 1 : 0); oval(a, b + 5.4, 3.4, 1.8, '#F6B62A'); oval(a, b + 18.6, 3.4, 1.8, '#F6B62A'); } };
// 立在路邊的門柱：上面是門的名字，下面一行寫往哪裡。旁邊一間小警衛亭
const plaque = (name, to) => { oval(6, 4, 46, 16, SHADE, 2); box(-.62, -.16, 1.24, .32, 0, 9, '#B9AFC6'); box(-.55, -.11, 1.1, .22, 9, 44, '#F7F2FA'); L(-.55, .55, .11, 45, 53, '#7A3B9A', .3); R(-.11, .11, .55, 45, 53, dark('#7A3B9A'), .3); onWall(name, P(0, .11, 33), .5, 15.5, '#5A2875'); onWall(to, P(0, .11, 18), .5, 9.4, '#6E5E88'); bush(-.62, .3, 6); bush(.58, .36, 5); };
const hut = () => { oval(8, 6, 34, 14, SHADE, 2); box(-.34, -.34, .68, .68, 0, 6, '#B9AFC6'); box(-.3, -.3, .6, .6, 6, 38, '#FFFFFF'); wl(-.2, .2, .3, 20, 38); wr(-.2, .2, .3, 20, 38); box(-.42, -.42, .84, .84, 44, 7, '#5A2875', '#7A3B9A'); };
// 夜市的攤子：棚子、檯面、招牌和一點吃的
const stall = (name, c, food) => { oval(8, 6, 44, 17, SHADE, 2); box(-.42, -.3, .84, .6, 0, 24, '#C98F55', '#E9C48E'); L(-.42, .42, .3, 4, 20, c, .3); for (const [x, y] of [[-.42, -.3], [.42, -.3], [-.42, .3], [.42, .3]]) line([P(x, y, 22), P(x, y, 58)], '#EFE8DC', 2.4); food(); const e = [[-.54, .44], [.54, .44]]; for (let i = 0; i < 6; i++) { const a = -.54 + i * .18; poly([P(a, .46, 50), P(a + .18, .46, 50), P(a + .18, -.1, 72), P(a, -.1, 72)], i % 2 ? '#FFFFFF' : c, .3); } poly([P(.54, .46, 50), P(.54, -.42, 58), P(.54, -.1, 72)], dark(c, .2), .4); onWall(name, P(0, .3, 12), .5, 12, '#FFFFFF'); if (lit()) oval(...P(0, .3, 44), 4, 4, '#FFF0B8', 1); };
const dots = (l, z = 27) => l.forEach(([x, y, r, c]) => { const [a, b] = P(x, y, z); oval(a, b, r, r * .86, c); });

export const TOWNSET = {
  pierb: [150, 220, 75, 178, () => { oval(10, 8, 40, 18, SHADE, 2); pier(0, 0); }],
  gatee: [330, 330, 130, 236, () => { oval(-38, 50, 40, 18, SHADE, 2); span(1, '松果新城'); pier(0, 1.75); }],   // 前面那根柱子和拱；後面那根另外畫，車才從中間過得去
  gates: [330, 330, 200, 236, () => { oval(102, 50, 40, 18, SHADE, 2); span(0, '松果新城'); pier(1.75, 0); }],
  // 圓環中間：噴水池、鐘塔，頂著一顆金色大松果
  spire: [260, 370, 130, 300, () => {
    disc(.1, .1, 0, 1.3, '#B9AFC6'); cyl(0, 0, 1.24, 0, 9, '#F3ECF8', 1.24, '#FFFFFF'); disc(0, 0, 9, 1.08, lit() ? '#5FB6E8' : '#6CC3EE'); disc(-.1, -.1, 9, .72, '#A6E0F8'); cyl(0, 0, .66, 9, 14, '#F3ECF8', .6);
    box(-.36, -.36, .72, .72, 23, 112, '#F8EEDF'); L(-.36, .36, .36, 28, 36, '#7A3B9A', .3); R(-.36, .36, .36, 28, 36, dark('#7A3B9A'), .3); for (const z of [44, 66]) { wl(-.12, .12, .36, z, z + 14); wr(-.12, .12, .36, z, z + 14); } box(-.46, -.46, .92, .92, 90, 5, '#D98A4E'); box(-.42, -.42, .84, .84, 95, 40, '#FFF8EC'); box(-.52, -.52, 1.04, 1.04, 135, 8, '#B65A2A', '#D98A4E');
    const g = pen(); for (const [k, p] of [[.5, P(0, .42, 115)], [-.5, P(.42, 0, 115)]]) { g.save(); g.translate(...p); g.transform(1, k, 0, 1, 0, 0); oval(0, 0, 17.5, 17.5, '#B65A2A'); oval(0, 0, 15, 15, lit() ? '#FFF3C4' : '#FFFFFF', lit() ? 1 : 0); for (let i = 0; i < 12; i++) { const q = i / 12 * PI * 2; oval(cos(q) * 12, sin(q) * 12, i % 3 ? .9 : 1.7, i % 3 ? .9 : 1.7, '#7A3B9A'); } g.restore(); }
    const [a, b] = P(0, 0, 143); cone(a, b + 10, 74, 98, ['#9A5A14', '#E89A24', '#FFD36B']); }],
  // 正門：石牆上寫校名，後面三支旗子
  nameb: [330, 200, 165, 140, () => { oval(10, 18, 150, 40, SHADE, 2); for (const [i, c] of ['#7A3B9A', '#F6A034', '#2F9455'].entries()) flag(-.7 + i * .7, -.5, 0, 112, c); box(-1.36, -.24, 2.72, .5, 0, 9, '#B9AFC6'); box(-1.22, -.16, 2.44, .32, 9, 31, '#F1EAF6'); box(-1.3, -.2, 2.6, .4, 40, 6, '#5A2875', '#7A3B9A'); onWall('中央大學', P(0, .16, 24.5), .5, 25, '#5A2875'); for (let i = 0; i < 9; i++) { bush(-1.25 + i * .31, .44, 5 + i % 2); const [x, y] = P(-1.1 + i * .3, .56); oval(x, y - 3, 2.6, 2.4, ['#F6A034', '#FFFFFF', '#F2607D'][i % 3]); } }],
  hut: [100, 120, 50, 84, hut],
  // 公車站：玻璃棚、長椅、站牌
  busst: [220, 170, 110, 110, () => { oval(10, 12, 96, 30, SHADE, 2); box(-.95, -.3, 1.9, .6, 0, 4, '#CFC6DA'); L(-.86, .86, -.24, 6, 40, lit() ? '#FFE3A0' : '#BFE2F0', .4, lit()); for (const x of [-.86, 0, .86]) line([P(x, -.24, 4), P(x, -.24, 44)], '#8E88A0', 2.6); box(-.62, -.1, 1.24, .2, 4, 8, '#C98B3A'); box(-.98, -.36, 1.96, .76, 44, 5, '#3BA776', '#7FD3A8'); line([P(1.12, .26), P(1.12, .26, 58)], '#8E88A0', 3); const [a, b] = P(1.12, .26, 60); oval(a, b, 12, 12, '#3BA776'); oval(a, b, 9.4, 9.4, '#FFFFFF'); text('公車', a, b + .5, 7.6, '#2F7A52'); }],
  // 後門和宵夜街
  backg: [230, 210, 115, 150, () => { oval(6, 10, 60, 24, SHADE, 2); lych(1, '後門', .86, '#F6E7CF', '#A8332E'); }],
  stall0: [130, 130, 65, 90, () => stall('鹹酥雞', '#E2574C', () => dots([[-.2, .1, 5, '#D98A3E'], [0, .16, 5, '#C9742E'], [.2, .08, 5, '#E09A4C'], [-.06, 0, 5, '#D98A3E'], [.16, .22, 4, '#6FA84E']]))],
  stall1: [130, 130, 65, 90, () => stall('珍奶', '#9B6BD8', () => { for (const x of [-.22, 0, .22]) { const [a, b] = P(x, .1, 24); poly([[a - 4.6, b - 13], [a + 4.6, b - 13], [a + 3.4, b], [a - 3.4, b]], '#E3BE96', .4); oval(a, b - 13, 4.6, 1.8, '#FFF6E8'); line([[a + 1, b - 13], [a + 3, b - 21]], '#F2607D', 1.8); } })],
  stall2: [130, 130, 65, 90, () => stall('滷味', '#3BA776', () => { const [a, b] = P(0, .06, 24); oval(a, b, 17, 8, '#5A4A48'); oval(a, b - 2, 14, 6, '#8E5230'); dots([[-.1, .06, 4, '#F1D9B0'], [.08, .1, 4, '#C96F3A'], [0, -.04, 3.4, '#7FB35A']], 28); })],
  stall3: [130, 130, 65, 90, () => stall('蛋餅', '#F6A034', () => { const [a, b] = P(0, .06, 24); oval(a, b, 18, 8.6, '#3F3A4C'); oval(a - 2, b - 1, 12, 5.6, '#F6D27A'); oval(a + 1, b - 1.6, 5, 2.4, '#FFF3C8'); })],
  sideE: [140, 110, 70, 76, () => plaque('東側門', '往模型園區')],
  sideS: [140, 110, 70, 76, () => plaque('南側門', '往車站')],
  sideN: [140, 110, 70, 76, () => plaque('北側門', '往機場')],
  // 環狀公路上的路牌：綠底白字
  signm: [190, 190, 95, 164, () => { oval(6, 4, 60, 14, SHADE, 2); for (const s of [-1, 1]) line([[s * 52, 2], [s * 52, -128]], '#A9AFC0', 5); const g = pen(), b = (c, r, w) => { g.fillStyle = col(c); g.beginPath(); g.roundRect(-82 + w, -150 + w, 164 - w * 2, 62 - w * 2, r); g.fill(); }; b('#FFFFFF', 8, 0); b('#2F8F5A', 6, 3); text('↑ 中央大學', 0, -132, 19, '#FFFFFF'); text('← 松果新城', 0, -107, 19, '#FFFFFF'); }],
};
// 排在哪裡：[哪一種, x, y]。路燈是 lamp，數字是樹
const X = i => i * U + 1, C = [X(CORE[0]), X(CORE[1])], F = [X(FRONT[0]), X(FRONT[1])], gate = X(-5) - .9, south = X(18) + .4;
const along = ([a, b], from, to, step, f) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), out = []; for (let s = from; s < l - to; s += step) { const p = [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l]; if (Math.hypot(p[0] - C[0], p[1] - C[1]) > 4.8) out.push([f(out.length), ...p]); } return out; };
export const TOWNLY = [
  ['pierb', gate, F[1] - 1.75], ['gatee', gate, F[1]], ['pierb', C[0] - 1.75, south], ['gates', C[0], south], ['spire', ...C], ['pierb', X(-19), F[1] - 1.75], ['pierb', X(-19), F[1] + 1.75], ['pierb', C[0] - 1.75, X(4)], ['pierb', C[0] + 1.75, X(4)],
  ['nameb', F[0] + 2.68, F[1] - .5], ['hut', F[0] - 1.1, F[1] + 3.1], ['busst', F[0] - 2.5, F[1] + 2.4], ['lamp', F[0] - .9, F[1] + 1.4], ['lamp', F[0] + .85, F[1] + 3.5], ['lamp', F[0] + 3.7, F[1] + .4], [6, F[0] + 3.6, F[1] + 3.2], [6, F[0] + .95, F[1] + 2.6], [8, F[0] - 3.7, F[1] + 3.3],
  ['backg', GATES.back[0] - .75, GATES.back[1]], ...[0, 1, 2, 3].map(k => [`stall${k}`, GATES.back[0] - 6.4 - (k >> 1) * 1.9 - (k & 1) * .5, GATES.back[1] + (k & 1 ? 1.15 : -1.1)]), ['lamp', GATES.back[0] - 5.4, GATES.back[1] + .8], ['lamp', GATES.back[0] - 9.6, GATES.back[1] - .8],
  ['sideE', GATES.east[0] + 1.5, GATES.east[1] - .1], ['hut', GATES.east[0] - .2, GATES.east[1] - 1.7], ['sideS', GATES.south[0] + 1.5, GATES.south[1] - .4], ['hut', GATES.south[0] - .6, GATES.south[1] + 1.4], ['sideN', GATES.north[0] + .2, GATES.north[1] - 1.7], ['hut', GATES.north[0] - 1.6, GATES.north[1] + .4],
  ['signm', WAYS[0][1][0] + 1.6, WAYS[0][1][1] - 1.6],
  ...along(BLVD[0], 4.4, 1, 1.9, n => (n % 3 === 1 ? 'lamp' : 9)), ...along(BLVD[1], 3.2, 1, 1.9, n => (n % 3 === 1 ? 'lamp' : 8)),
  ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b], i) => [i % 2 ? 8 : 9, C[0] + a * 2.86, C[1] + b * 2.86]),
];
