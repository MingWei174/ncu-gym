// 松果新城的城門和圓環、中大的正門、後門、側門，還有模型園區的大門、機場的機棚：一開始就在，不能搬也不用買。畫法跟其他房子一樣，排進地圖的事在 transit.js
import { BLVD, CORE, FRONT, GATES, PITCH as U, spot, WARDS, WAYS } from './campus.js';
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
// 三座城各自的顏色和柱子頂上的東西：新城是松果，松果港是救生圈，鹿林星城是一顆星星
const star5 = (x, y, r, c, glow) => poly(Array.from({ length: 10 }, (_, i) => { const q = -PI / 2 + i * PI / 5, k = i % 2 ? r * .46 : r; return [x + cos(q) * k, y + sin(q) * k]; }), c, r * .12, glow);
const buoy = (x, y, r) => { const g = pen(); g.lineWidth = r * .56; for (let i = 0; i < 8; i++) { g.strokeStyle = col(i % 2 ? '#FFFFFF' : '#E2574C'); g.beginPath(); g.arc(x, y, r * .72, i * PI / 4 - .4, i * PI / 4 + .42); g.stroke(); } };
const STYLE = {
  city: { arch: '#C66A33', trim: '#FFDFA0', band: '#7A3B9A', cap: ['#B65A2A', '#D98A4E'], top: (a, b) => cone(a, b + 7, 50, 66) },
  port: { arch: '#2E7FB8', trim: '#FFFFFF', band: '#2E7FB8', cap: ['#1F5F90', '#4C9BD0'], top: (a, b) => { line([[a, b + 6], [a, b - 4]], '#1F5F90', 7); buoy(a, b - 24, 23); } },
  lulin: { arch: '#3F3A86', trim: '#FFD86B', band: '#3F3A86', cap: ['#2C2866', '#5A54A8'], top: (a, b) => { line([[a, b + 6], [a, b - 8]], '#2C2866', 6); star5(a, b - 27, 25, '#FFC93C', lit()); star5(a - 2, b - 29, 13, '#FFE9A0', lit()); } },
};
// 一根柱子：石頭底座、奶油色柱身，頂上的東西看是哪一座城
const pier = (x, y, h = 78, k = 'city') => { const S = STYLE[k]; const [a, b] = P(x, y, h + 20); box(x - .46, y - .46, .92, .92, 0, 12, '#CDBFAF'); box(x - .35, y - .35, .7, .7, 12, h, '#F8EEDF'); L(x - .35, x + .35, y + .35, 17, 25, S.band, .3); R(y - .35, y + .35, x + .35, 17, 25, dark(S.band), .3); wl(x - .15, x + .15, y + .35, 36, h - 16); wr(y - .15, y + .15, x + .35, 36, h - 16); box(x - .47, y - .47, .94, .94, h + 12, 8, ...S.cap); S.top(a, b); };
// 兩根柱子中間的拱：e 是 1 跨過松果大道（字朝校園），0 跨過機場大道（字朝南）
const span = (e, name, half = 1.42, k = 'city') => {
  const Q = (u, z, w = .26) => (e ? P(w, u, z) : P(u, w, z)), N = Array.from({ length: 19 }, (_, i) => (i / 9 - 1) * half), arc = u => 1 - (u / half) ** 2, low = u => 66 + 17 * arc(u), high = u => 98 + 15 * arc(u), c = STYLE[k].arch;
  poly([...N.map(u => Q(u, high(u))), ...[...N].reverse().map(u => Q(u, high(u), -.26))], lite(c, .3), .6); poly([...N.map(u => Q(u, low(u))), ...[...N].reverse().map(u => Q(u, high(u)))], e ? dark(c, .06) : c, .8);
  for (const f of [u => low(u) + 3.6, u => high(u) - 3.6]) line(N.map(u => Q(u, f(u))), STYLE[k].trim, 2.2); [...name].forEach((ch, i) => { const n = name.length, u = ((i + .5) / n * 2 - 1) * half * .88 * (e ? -1 : 1); onWall(ch, Q(u, (low(u) + high(u)) / 2), e ? -.5 : .5, 25, '#FFF6E0'); });
};
// 燈塔：紅白一節一節往上收，頂上一盞燈。s 是放大幾倍
const beacon = (x, y, s = 1) => { const on = lit(); cyl(x, y, .36 * s, 0, 12 * s, '#CDBFAF'); for (let i = 0; i < 5; i++) cyl(x, y, (.28 - i * .016) * s, (12 + i * 18) * s, 18 * s, i % 2 ? '#E2574C' : '#FFFFFF', (.264 - i * .016) * s); cyl(x, y, .3 * s, 102 * s, 5 * s, '#3A3F5C'); cyl(x, y, .16 * s, 107 * s, 15 * s, on ? '#FFE27A' : '#BFE3F5'); cyl(x, y, .24 * s, 122 * s, 4 * s, '#E2574C', .2 * s); const [a, b] = P(x, y, 126 * s); poly([[a - 10 * s, b], [a + 10 * s, b], [a, b - 15 * s]], '#E2574C', 1.4); oval(a, b - 17 * s, 2.6 * s, 2.6 * s, '#FFD36B'); };
// 停在水上的小帆船：船身、兩片帆、一點倒影
const yacht = (c, s) => { const g = pen(); g.fillStyle = 'rgba(255,255,255,.38)'; g.beginPath(); g.ellipse(2, 5, 38, 9, 0, 0, 7); g.fill(); poly([[-34, -9], [33, -9], [22, 6], [-24, 6]], c, 2); poly([[-34, -9], [33, -9], [30, -4.6], [-31, -4.6]], '#FFFFFF', 1); line([[0, -9], [0, -88]], '#8A5A3A', 2.8); poly([[3, -17], [3, -84], [31, -17]], '#FFFFFF', 1); poly([[3, -17], [3, -44], [19.5, -44], [31, -17]], s, 1); poly([[-3, -17], [-3, -70], [-22, -17]], lite(s, .35), 1); poly([[0, -88], [0, -97], [13, -92.5]], c, .4); };
// 熱氣球：一條一條的布，下面掛一個籃子
const loon = (a, b) => { const g = pen(), y = -104; g.save(); g.beginPath(); g.ellipse(0, y, 52, 56, 0, 0, 7); g.clip(); for (const [i, w] of [[3, 52], [2, 38], [1, 23], [0, 8]]) oval(0, y, w, 60, i % 2 ? b : a); for (let i = 0; i < 9; i++) star5(-40 + i * 10, y + 8 + (i % 2) * 8, 4.6, '#FFFFFF'); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(-20, y - 24, 11, 17, .35, 0, 7); g.fill(); g.restore(); poly([[-31, y + 45], [31, y + 45], [11, y + 69], [-11, y + 69]], dark(a, .12), 1); for (const s of [-1, 1]) line([[s * 9, y + 69], [s * 8, -19]], '#8A6A4E', 1.4); poly([[-10, -20], [10, -20], [8, -3], [-8, -3]], '#B9793F', 2); line([[-10, -20], [10, -20]], '#7A4A26', 3); if (lit()) oval(0, y + 66, 5, 8, '#FFD36B', 1); };
// 小門：木頭柱子、紅燈籠，後門用；寫哪兩個字都行
const lych = (e, name, half, c, ink) => { const Q = (u, z, w = .1) => (e ? P(w, u, z) : P(u, w, z)); for (const s of [-1, 1]) { const [x, y] = e ? [0, s * half] : [s * half, 0]; box(x - .14, y - .14, .28, .28, 0, 74, '#8E4B36'); box(x - .2, y - .2, .4, .4, 0, 9, '#6E3A2E'); } poly([Q(-half - .35, 78), Q(half + .35, 78), Q(half + .35, 100), Q(-half - .35, 100)], c, 1); poly([Q(-half - .5, 100, .28), Q(half + .5, 100, .28), Q(half + .3, 112, -.05), Q(-half - .3, 112, -.05)], '#2F8F6A', 1); [...name].forEach((ch, i) => onWall(ch, Q(((i + .5) / name.length * 2 - 1) * half * .7 * (e ? -1 : 1), 89), e ? -.5 : .5, 19, ink)); for (const u of [-.72, -.24, .24, .72]) { const [a, b] = Q(u * half, 78); line([[a, b], [a, b + 5]], '#5A3A2A', 1.4); oval(a, b + 12, 6.4, 7.6, lit() ? '#FF7A4A' : '#E2473C', lit() ? 1 : 0); oval(a, b + 5.4, 3.4, 1.8, '#F6B62A'); oval(a, b + 18.6, 3.4, 1.8, '#F6B62A'); } };
// 立在路邊的門柱：上面是門的名字，下面一行寫往哪裡。旁邊一間小警衛亭
const plaque = (name, to) => { oval(6, 4, 46, 16, SHADE, 2); box(-.62, -.16, 1.24, .32, 0, 9, '#B9AFC6'); box(-.55, -.11, 1.1, .22, 9, 44, '#F7F2FA'); L(-.55, .55, .11, 45, 53, '#7A3B9A', .3); R(-.11, .11, .55, 45, 53, dark('#7A3B9A'), .3); onWall(name, P(0, .11, 33), .5, 15.5, '#5A2875'); onWall(to, P(0, .11, 18), .5, 9.4, '#6E5E88'); bush(-.62, .3, 6); bush(.58, .36, 5); };
const hut = () => { oval(8, 6, 34, 14, SHADE, 2); box(-.34, -.34, .68, .68, 0, 6, '#B9AFC6'); box(-.3, -.3, .6, .6, 6, 38, '#FFFFFF'); wl(-.2, .2, .3, 20, 38); wr(-.2, .2, .3, 20, 38); box(-.42, -.42, .84, .84, 44, 7, '#5A2875', '#7A3B9A'); };
// 夜市的攤子：棚子、檯面、招牌和一點吃的
const stall = (name, c, food) => { oval(8, 6, 44, 17, SHADE, 2); box(-.42, -.3, .84, .6, 0, 24, '#C98F55', '#E9C48E'); L(-.42, .42, .3, 4, 20, c, .3); for (const [x, y] of [[-.42, -.3], [.42, -.3], [-.42, .3], [.42, .3]]) line([P(x, y, 22), P(x, y, 58)], '#EFE8DC', 2.4); food(); const e = [[-.54, .44], [.54, .44]]; for (let i = 0; i < 6; i++) { const a = -.54 + i * .18; poly([P(a, .46, 50), P(a + .18, .46, 50), P(a + .18, -.1, 72), P(a, -.1, 72)], i % 2 ? '#FFFFFF' : c, .3); } poly([P(.54, .46, 50), P(.54, -.42, 58), P(.54, -.1, 72)], dark(c, .2), .4); onWall(name, P(0, .3, 12), .5, 12, '#FFFFFF'); if (lit()) oval(...P(0, .3, 44), 4, 4, '#FFF0B8', 1); };
const dots = (l, z = 27) => l.forEach(([x, y, r, c]) => { const [a, b] = P(x, y, z); oval(a, b, r, r * .86, c); });

export const TOWNSET = {
  // 模型園區的大門：斜斜跨過那條橫的路，左上是離島的燈塔、右下是紅磚門樓，招牌朝校園那一邊，車從底下過
  parkg: [470, 350, 235, 225, () => {
    const h = 2.6, N = Array.from({ length: 23 }, (_, i) => (i / 11 - 1) * (h - .2)), arc = u => 1 - (u / h) ** 2, low = u => 66 + 12 * arc(u), high = u => 96 + 14 * arc(u), Q = (u, z, w = .13) => P(u, w, z), on = lit();
    for (const s of [-1, 1]) { const [x, y] = P(s * h, 0); oval(x + 12, y + 6, 40, 16, SHADE, 2); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, [p, q] = P(s * h + cos(a) * .62, sin(a) * .62); oval(p, q - 4, 9, 7, i % 2 ? '#4E9A5E' : '#6DB878'); oval(p + 2, q - 8, 2.6, 2.6, ['#F2607D', '#FFC94A', '#FFFFFF'][i % 3]); } }
    beacon(-h, 0);
    poly([...N.map(u => Q(u, high(u))), ...[...N].reverse().map(u => Q(u, high(u), -.13))], '#8FD0EE', .8); poly([...N.map(u => Q(u, low(u))), ...[...N].reverse().map(u => Q(u, high(u)))], '#FFF3DC', 1); line(N.map(u => Q(u, high(u) - 2)), '#2F8FBF', 4); line(N.map((u, i) => Q(u, low(u) + (i % 2 ? 0 : 5))), '#2F8FBF', 4);
    const name = [...'台灣與離島模型園區']; name.forEach((c, i) => { const u = -h + .62 + (i + .5) / 9 * (h * 2 - 1.5); onWall(c, Q(u, (low(u) + high(u)) / 2 + 1), .5, 20, '#5A2875'); });
    { const [x, y] = Q(0, 124); oval(x, y, 19, 19, '#FFFFFF'); oval(x, y, 16.5, 16.5, '#4FB4DE'); poly([[4, -13], [7, -9], [6, -2], [3, 6], [-1, 13], [-3, 9], [-5, 2], [-4, -5], [0, -11]].map(([a, b]) => [x + a, y + b]), '#57A968', 1); for (const [a, b, r] of [[-11, 1, 2], [-9, -8, 1.6], [9, 7, 1.6]]) oval(x + a, y + b, r, r, '#57A968'); }
    box(h - .42, -.42, .84, .84, 0, 12, '#CDBFAF'); box(h - .33, -.33, .66, .66, 12, 82, '#C26850'); for (let z = 20; z < 90; z += 9) { L(h - .33, h + .33, .33, z, z + 1.2, '#D98A6E', 0); R(-.33, .33, h + .33, z, z + 1.2, '#A8543F', 0); } for (const z of [26, 58]) { L(h - .15, h + .15, .335, z, z + 20, on ? '#FFD98A' : '#7A3B2E', .6, on); R(-.15, .15, h + .335, z, z + 20, on ? '#F0B653' : '#5E2C22', .6, on); }
    box(h - .5, -.5, 1, 1, 94, 5, '#F6E7CF'); { const T = (a, b, z) => P(h + a, b, z), roof = '#C4503A'; poly([T(-.62, .62, 99), T(.62, .62, 99), T(.42, 0, 121), T(-.42, 0, 121)], roof, .8); poly([T(.62, .62, 99), T(.62, -.62, 99), T(.42, 0, 121)], dark(roof, .22), .8); for (let i = 0; i < 7; i++) line([T(-.56 + i * .187, .62, 99), T(-.38 + i * .127, 0, 121)], '#E0785E', 1.2); line([T(-.74, .05, 134), T(-.42, 0, 122), T(.42, 0, 122), T(.74, -.05, 134)], '#F6E7CF', 4); }
  }],
  // 機棚：半圓拱頂往後延伸，大門拉開一半，裡面停著一架等保養的飛機
  hangar: [470, 330, 220, 226, () => {
    const W = 1.75, D = 1.5, H = u => 32 + 70 * Math.sqrt(Math.max(0, 1 - (u / W) ** 2)), N = 22, at = i => -W * cos(PI * i / N), c = '#DCE4F2', on = lit(), w = 1.3, open = u => 6 + 68 * Math.sqrt(Math.max(0, 1 - (u / w) ** 2)), arc = (r, f, y, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const u = -r * cos(PI * i / n); return P(u, y, f(u)); });
    { const g = pen(); g.fillStyle = SHADE; g.beginPath(); [P(W, -D), P(W + .8, -D + .4), P(W + .8, D + .4), P(-W + .5, D + .4), P(-W, D)].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); }
    for (let i = 0; i < N; i++) { const a = at(i), b = at(i + 1), k = i / N, tone = k < .5 ? lite(c, .55 - k) : dark(c, (k - .5) * .62); poly([P(a, -D, H(a)), P(b, -D, H(b)), P(b, D, H(b)), P(a, D, H(a))], tone, .6); } for (let j = 1; j < 6; j++) line(arc(W, H, -D + j * D / 3), 'rgb(168,180,204)', 1.4);
    for (const [a, b] of [[.28, .5], [.72, .92]]) poly([P(a, -D + .4, H(a)), P(b, -D + .4, H(b)), P(b, D - .4, H(b)), P(a, D - .4, H(a))], on ? '#FFE9A8' : '#8FC4E4', .4, on);   // 天窗
    R(-D, D, W, 0, 32, dark(c, .34), .8); for (let j = 0; j < 5; j++) wr(-D + .2 + j * .56, -D + .52 + j * .56, W, 11, 24);
    poly([P(-W, D), ...arc(W, H, D), P(W, D)], '#F1F4FB', .8); line(arc(W, H, D), '#F6A034', 6); line([P(-W, D, 3), P(-w, D, 3)], '#B9C4DA', 5); line([P(w, D, 3), P(W, D, 3)], '#B9C4DA', 5);
    const g = pen(); g.save(); g.beginPath(); [P(-w, D), ...arc(w, open, D), P(w, D)].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.clip(); poly([P(-W, D), P(-W, D, 90), P(W, D, 90), P(W, D)], on ? '#4A3E5E' : '#2B3354', 0); poly([P(-w, D), P(w, D), P(w, D - 1.2), P(-w, D - 1.2)], '#7F88A8', 0); for (const u of [-.8, 0, .8]) line([P(u - .2, D, 62), P(u + .2, D, 62)], '#FFF3C0', 3);
    { const [x, y] = P(.02, D, 30), wing = s => [[x + s * 13, y + s * 6.5 + 2], [x + s * 64, y + s * 32 - 6], [x + s * 64, y + s * 32 - 3], [x + s * 13, y + s * 6.5 + 8]]; poly([[x - 3, y - 14], [x + 1, y - 42], [x + 9, y - 40], [x + 6, y - 12]], '#7A3B9A', 1); for (const s of [-1, 1]) { poly(wing(s), '#C9D2E6', 1); oval(x + s * 36, y + s * 18 + 6, 7, 7.6, '#8E97B4'); oval(x + s * 36, y + s * 18 + 6, 4.4, 5, '#2B3354'); } oval(x, y, 18.5, 20, '#FFFFFF'); oval(x - 3, y + 3, 14, 14, '#F1F4FB'); poly([[x - 11, y - 8], [x + 9, y - 9], [x + 11, y - 3], [x - 12, y - 1]], '#33405F', 1.4); oval(x, y + 7, 4.6, 4.6, '#F6A034'); line([[x, y + 19], [x, y + 27]], '#8E97B4', 3); oval(x, y + 28, 4, 4, '#33304A'); }
    for (const [a, b] of [[-w, -w * .52], [w * .56, w]]) { const Z = Array.from({ length: 7 }, (_, i) => a + (b - a) * i / 6); poly([P(a, D), ...Z.map(u => P(u, D, open(u))), P(b, D)], '#AEBBD6', 0); for (const u of Z) line([P(u, D, 1), P(u, D, open(u))], '#8C9AB8', 1.6); } g.restore(); line(arc(w, open, D), '#8C9AB8', 3);
    [...'松鼠航空'].forEach((ch, i) => { const u = (i - 1.5) * .46; onWall(ch, P(u, D, (H(u) + open(u)) / 2 - 1), .5 + u * .1, 20, '#7A3B9A'); }); { const [x, y] = P(0, D, 105); oval(x, y - 3, 4, 4, on ? '#FF5A4A' : '#E2574C', on ? 1 : 0); }
    for (const [x, y] of [[-1.5, D + .42], [1.05, D + .62]]) { const [a, b] = P(x, y); poly([[a - 4, b], [a + 4, b], [a, b - 13]], '#F2762E', 1); line([[a - 2.4, b - 5], [a + 2.4, b - 5]], '#FFFFFF', 2.4); }
  }],
  pierb: [150, 220, 75, 178, () => { oval(10, 8, 40, 18, SHADE, 2); pier(0, 0); }],
  gatee: [330, 330, 130, 236, () => { oval(-38, 50, 40, 18, SHADE, 2); span(1, '松果新城'); pier(0, 1.75); }],   // 前面那根柱子和拱；後面那根另外畫，車才從中間過得去
  gates: [330, 330, 200, 236, () => { oval(102, 50, 40, 18, SHADE, 2); span(0, '松果新城'); pier(1.75, 0); }],
  // 松果港：城門、圓環的金錨、伸到海裡的碼頭、燈塔、帆船、海產攤
  portp: [150, 220, 75, 178, () => { oval(10, 8, 40, 18, SHADE, 2); pier(0, 0, 78, 'port'); }],
  porte: [330, 330, 130, 236, () => { oval(-38, 50, 40, 18, SHADE, 2); span(1, '松果港', 1.42, 'port'); pier(0, 1.75, 78, 'port'); }],
  portg: [330, 330, 200, 236, () => { oval(102, 50, 40, 18, SHADE, 2); span(0, '松果港', 1.42, 'port'); pier(1.75, 0, 78, 'port'); }],
  anchor: [260, 320, 130, 250, () => {
    disc(.1, .1, 0, 1.3, '#B9AFC6'); cyl(0, 0, 1.24, 0, 9, '#F3ECF8', 1.24, '#FFFFFF'); disc(0, 0, 9, 1.08, lit() ? '#5FB6E8' : '#6CC3EE'); disc(-.1, -.1, 9, .72, '#A6E0F8'); cyl(0, 0, .62, 9, 16, '#F3ECF8', .5); box(-.34, -.34, .68, .68, 25, 17, '#2E7FB8', '#4C9BD0');
    const [x, y] = P(0, 0, 45), g = pen(), gold = [['#A86A14', 15], ['#F6B62A', 10.5], ['#FFE08A', 3]]; g.lineCap = 'round'; for (const [c, w] of gold) { g.strokeStyle = col(c); g.lineWidth = w; g.beginPath(); g.moveTo(x - 52, y - 50); g.quadraticCurveTo(x - 40, y - 4, x, y - 4); g.quadraticCurveTo(x + 40, y - 4, x + 52, y - 50); g.moveTo(x, y - 6); g.lineTo(x, y - 128); g.moveTo(x - 32, y - 106); g.lineTo(x + 32, y - 106); g.stroke(); g.beginPath(); g.arc(x, y - 143, 13, 0, 7); g.lineWidth = w * .72; g.stroke(); }
    for (const s of [-1, 1]) { poly([[x + s * 52, y - 70], [x + s * 70, y - 38], [x + s * 36, y - 42]], '#A86A14', 2); poly([[x + s * 52, y - 66], [x + s * 65, y - 41], [x + s * 40, y - 44]], '#F6B62A', 1); oval(x + s * 34, y - 106, 6, 6, '#F6B62A'); } }],
  mole: [560, 420, 90, 330, () => {
    const Z = 9, w = .5, far = -5.2, deck = '#D9A468', side = '#8E5E34', T = (x, y, W, D) => { for (let v = 0; v <= D; v += .62) line([P(x + W, y + v, Z), P(x + W, y + v, -13)], '#6E4526', 4.6); for (let v = 0; v <= W; v += .62) line([P(x + v, y + D, Z), P(x + v, y + D, -13)], '#6E4526', 4.6); box(x, y, W, D, 3, Z - 3, side, deck); };
    { const g = pen(); g.fillStyle = 'rgba(16,50,90,.2)'; g.beginPath(); for (const [i, p] of [P(-w + .5, .4), P(w + .5, .4), P(w + .5, far + .4), P(-w + .5, far + .4)].entries()) i ? g.lineTo(...p) : g.moveTo(...p); g.fill(); }
    T(-1.7, far - .9, 3.4, 1); T(-w, far, w * 2, -far + .3); for (let y = far + .3; y < .3; y += .3) line([P(-w, y, Z), P(w, y, Z)], '#B98249', 1.3); for (let x = -1.4; x < 1.7; x += .3) line([P(x, far - .9, Z), P(x, far + .1, Z)], '#B98249', 1.3);
    for (const [x, y] of [[-w + .06, -1], [-w + .06, -3.4], [w - .06, -2.2], [w - .06, -4.6], [-1.6, far - .8], [1.6, far - .8]]) { const [a, b] = P(x, y, Z); line([[a, b], [a, b - 32]], '#1F5F90', 2.6); oval(a, b - 34, 4.8, 4.8, lit() ? '#FFE08A' : '#FFF6DC', lit() ? 1 : 0); }
    for (const [x, y] of [[-.9, far - .4], [.9, far - .4]]) { const [a, b] = P(x, y, Z); buoy(a, b - 12, 10); } }],
  shine: [130, 300, 65, 262, () => { oval(14, 8, 46, 20, SHADE, 2); beacon(0, 0, 1.75); }],
  yacha: [90, 120, 45, 104, () => yacht('#2E5F9E', '#E2574C')], yachb: [90, 120, 45, 104, () => yacht('#C6433A', '#FFC94A')], yachc: [90, 120, 45, 104, () => yacht('#3E3A86', '#7FD3E8')],
  stall4: [130, 130, 65, 90, () => stall('海產', '#2E7FB8', () => { const [a, b] = P(0, .06, 24); oval(a, b, 18, 8, '#EAF6FF'); for (const [x, y, c] of [[-7, -1, '#7FA3C4'], [6, 1, '#F2907A'], [0, -4, '#9DB8CF']]) { oval(a + x, b + y, 7, 2.8, c); poly([[a + x + 6, b + y], [a + x + 11, b + y - 3], [a + x + 11, b + y + 3]], c, .4); } })],
  stall5: [130, 130, 65, 90, () => stall('烤魷魚', '#F2762E', () => { for (const x of [-.22, 0, .22]) { const [a, b] = P(x, .1, 24); line([[a, b], [a, b - 20]], '#C98F55', 1.8); poly([[a - 5, b - 9], [a + 5, b - 9], [a, b - 23]], '#D96A4A', 1); } })],
  // 鹿林星城：城門、圓環的渾天儀、看海的望遠鏡台、熱氣球
  lulip: [150, 230, 75, 188, () => { oval(10, 8, 40, 18, SHADE, 2); pier(0, 0, 78, 'lulin'); }],
  lulig: [330, 340, 200, 246, () => { oval(102, 50, 40, 18, SHADE, 2); span(0, '鹿林星城', 1.42, 'lulin'); pier(1.75, 0, 78, 'lulin'); }],
  orbit: [260, 330, 130, 262, () => {
    disc(.1, .1, 0, 1.3, '#B9AFC6'); cyl(0, 0, 1.24, 0, 9, '#ECE8FA', 1.24, '#FFFFFF'); disc(0, 0, 9, 1.06, '#2F2C6E'); for (let i = 0; i < 12; i++) { const [a, b] = P(cos(i * PI / 6) * .86, sin(i * PI / 6) * .86, 9); star5(a, b, 4.4, '#FFD86B', lit()); } cyl(0, 0, .56, 9, 15, '#ECE8FA', .4); cyl(0, 0, .17, 24, 56, '#5A54A8', .12); cyl(0, 0, .26, 78, 6, '#FFD86B');
    const [x, y] = P(0, 0, 146), g = pen(), R0 = 60, rings = [[1, 1, 0, '#FFD86B'], [.93, .3, -.42, '#B7AEF2'], [.93, .34, 1.2, '#FFFFFF']], half = (from, to) => { for (const [k, f, q, c] of rings) { g.strokeStyle = col(dark(c, .3)); g.lineWidth = 6.6; g.beginPath(); g.ellipse(x, y + 1.4, R0 * k, R0 * k * f, q, from, to); g.stroke(); g.strokeStyle = col(c); g.lineWidth = 4.4; g.beginPath(); g.ellipse(x, y, R0 * k, R0 * k * f, q, from, to); g.stroke(); } };
    half(PI, PI * 2); oval(x, y, 21, 21, lit() ? '#FFE9A0' : '#FFC93C', lit() ? 1 : 0); star5(x, y, 28, '#FFC93C', lit()); star5(x - 2, y - 2, 14, '#FFF3C4', lit()); half(0, PI); for (const [q, c] of [[-.7, '#7FD3E8'], [2.3, '#F2907A'], [3.9, '#FFFFFF']]) oval(x + cos(q) * R0, y + sin(q) * R0, 6.4, 6.4, c); }],
  scope: [330, 240, 165, 130, () => {
    disc(.14, .14, 0, 1.62, '#A79FC0'); cyl(0, 0, 1.56, 0, 10, '#DDD8EF', 1.56, '#F4F1FC'); { const [a, b] = P(0, 0, 10); star5(a, b, 34, '#CFC7EC'); }
    const rail = Array.from({ length: 13 }, (_, i) => -1.2 + i * .2), at = q => [cos(q) * 1.46, sin(q) * 1.46]; for (const [x, y, s] of [[-.55, .35, 1], [.35, -.55, 1]]) { const [a, b] = P(x, y, 10); for (const k of [-9, 0, 9]) line([[a, b - 24], [a + k, b]], '#5A5570', 2.6); line([[a - 13, b - 22], [a + 19, b - 41]], '#FFFFFF', 11); line([[a + 13, b - 37.4], [a + 20, b - 41.6]], '#5A54A8', 13); line([[a - 13, b - 22], [a - 18, b - 19]], '#33304A', 6); }
    for (const q of rail) line([P(...at(q), 10), P(...at(q), 34)], '#8E88B4', 2.6); line(rail.map(q => P(...at(q), 34)), '#5A54A8', 4); line(rail.map(q => P(...at(q), 22)), '#8E88B4', 2); }],
  loona: [120, 190, 60, 172, () => loon('#E2574C', '#FFE9C8')], loonb: [120, 190, 60, 172, () => loon('#5A54A8', '#B7AEF2')], loonc: [120, 190, 60, 172, () => loon('#2E9E8E', '#FFD86B')],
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
const along = ([a, b], from, to, step, f, C = [X(CORE[0]), X(CORE[1])]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), out = []; for (let s = from; s < l - to; s += step) { const p = [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l]; if (Math.hypot(p[0] - C[0], p[1] - C[1]) > 4.8) out.push([f(out.length), ...p]); } return out; };
export const TOWNLY = [
  ['pierb', gate, F[1] - 1.75], ['gatee', gate, F[1]], ['pierb', C[0] - 1.75, south], ['gates', C[0], south], ['spire', ...C], ['pierb', X(-19), F[1] - 1.75], ['pierb', X(-19), F[1] + 1.75], ['pierb', C[0] - 1.75, X(4)], ['pierb', C[0] + 1.75, X(4)],
  ['nameb', F[0] + 2.68, F[1] - .5], ['hut', F[0] - 1.1, F[1] + 3.1], ['busst', F[0] - 2.5, F[1] + 2.4], ['lamp', F[0] - .9, F[1] + 1.4], ['lamp', F[0] + .85, F[1] + 3.5], ['lamp', F[0] + 3.7, F[1] + .4], [6, F[0] + 3.6, F[1] + 3.2], [6, F[0] + .95, F[1] + 2.6], [8, F[0] - 3.7, F[1] + 3.3],
  ['backg', GATES.back[0] - .75, GATES.back[1]], ...[0, 1, 2, 3].map(k => [`stall${k}`, GATES.back[0] - 6.4 - (k >> 1) * 1.9 - (k & 1) * .5, GATES.back[1] + (k & 1 ? 1.15 : -1.1)]), ['lamp', GATES.back[0] - 5.4, GATES.back[1] + .8], ['lamp', GATES.back[0] - 9.6, GATES.back[1] - .8],
  ['sideE', GATES.east[0] + 1.5, GATES.east[1] - .1], ['hut', GATES.east[0] - .2, GATES.east[1] - 1.7], ['sideS', GATES.south[0] + 1.5, GATES.south[1] - .4], ['hut', GATES.south[0] - .6, GATES.south[1] + 1.4], ['sideN', GATES.north[0] + .2, GATES.north[1] - 1.7], ['hut', GATES.north[0] - 1.6, GATES.north[1] + .4],
  ['signm', WAYS[0][1][0] + 1.6, WAYS[0][1][1] - 1.6],
  ...along(BLVD[0], 4.4, 1, 1.9, n => (n % 3 === 1 ? 'lamp' : 9)), ...along(BLVD[1], 3.2, 1, 1.9, n => (n % 3 === 1 ? 'lamp' : 8)),
  ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b], i) => [i % 2 ? 8 : 9, C[0] + a * 2.86, C[1] + b * 2.86]),
  ...Object.entries(WARDS).flatMap(([k, { mid: [x, y], ew, ns, roads: [w, n] }]) => {
    const p = k === 'port' ? 'portp' : 'lulip', tree = k === 'port' ? 10 : 11, both = (a, b, e) => [-1.75, 1.75].map(s => [p, a + (e ? 0 : s), b + (e ? s : 0)]), at = i => i * U - .31, E = at(Math.round(ew[1]) + 1), S = at(Math.round(ns[1]));   // 柱子站在路口，不會壓到能蓋的地
    return [...along(w, 1.6, 1.6, 1.9, i => (i % 3 === 1 ? 'lamp' : tree), [x, y]), ...along(n, 1.6, 1.6, 1.9, i => (i % 3 === 1 ? 'lamp' : tree), [x, y]), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b], i) => [i % 2 ? 6 : tree, x + a * 2.86, y + b * 2.86]),
      ...(k === 'port' ? [['anchor', x, y], [p, E, y - 1.75], ['porte', E, y], [p, x - 1.75, S], ['portg', x, S], ...both(at(13), y, 1), ['mole', x, -8.3], ['shine', x - 4.2, -6.2], ['yacha', x - 1.7, -10.2], ['yachb', x + 1.7, -11.4], ['yachc', x + 1.9, -9.2], ['yachb', x - 1.9, -12.4], ['stall4', x + 2.05, -6.3], ['stall5', x - 2.05, -6], ['stall4', x - 2.3, -7.4]]
        : [['orbit', x, y], [p, x - 1.75, S], ['lulig', x, S], ...both(at(-9), y, 1), ...both(x, at(-34), 0), ['scope', X(ew[1]) + 1.5, y], ['loona', ...spot(29.5, -30)], ['loonb', ...spot(16, -28)], ['loonc', ...spot(34, -36)]])];
  }),
];
