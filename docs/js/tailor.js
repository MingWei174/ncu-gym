// 石曜辰、花令月的裁縫工具：兩個人十三套衣服共用的小零件。底下的版型在 regalia.js（他）、gowns.js（她），人物組起來在 muse.js
// 座標跟 human.js 一樣：腳底是 0、sy 肩膀、hy 屁股、wd 半個肩膀寬。布的貼圖上下是反的：畫布最下面是布的上緣，y = 0 是下襬；左右兩端是布打開的地方
import { G, LOOP, wave } from './cast.js';
import { css } from './facet.js';
import { cloth, egg, limb, mix, mul, pic, ring, strand } from './figure.js';
import { plate } from './flora.js';
import { BLOOMS } from './moons.js';
import { sub, unit } from './rig.js';

const { sin, cos, abs, PI, floor } = Math, TAU = PI * 2;
export const W = '#FFFFFF', INK = '#2A1B2E', PEARL = '#FFF6EE', GOLD = '#E3B866', STEEL = '#565C74', SILVER = '#C6CCDD', SHINE = '#F2F5FF', HR = { skip: 0, hair: 1 }, HAT = { ...HR, bow: 1 };   // HAT：戴在頭上的，不會被頭髮蓋掉
export const both = f => [-1, 1].flatMap(f), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat(), part = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), hex = c => '#' + mix(c, c, 0).map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''), blend = (a, b, k) => hex(mix(a, b, k)), rnd = n => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x); }, loop = t => ((t % LOOP) + LOOP) % LOOP / LOOP, size = k => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1], far = (a, b) => Math.hypot(...sub(a, b));
// 頭髮外面那一圈的一點：a 繞一圈的角度、e 仰角、r 多遠
export const rim = (a, e = 40, r = .955) => { const q = a * PI / 180, w = e * PI / 180; return [sin(q) * cos(w) * r * 1.05, .1 + sin(w) * r, -.08 + cos(q) * cos(w) * r]; };
// 把 y 軸轉到 v 的方向，圓環、袖子才會套在手臂上
export const frame = (v, p) => { const s = abs(v[2]) > .92 ? [0, 1, 0] : [0, 0, 1], a = unit([v[1] * s[2] - v[2] * s[1], v[2] * s[0] - v[0] * s[2], v[0] * s[1] - v[1] * s[0]]), b = [a[1] * v[2] - a[2] * v[1], a[2] * v[0] - a[0] * v[2], a[0] * v[1] - a[1] * v[0]]; return [...a, 0, ...v, 0, ...b, 0, ...p, 1]; };
// 布的花樣：up 上緣、mid 中間、low 下襬；edge 兩邊開口的鑲邊 [顏色, 多寬]；hem 下襬的橫條 [顏色, 從下面數的位置, 多高]；art 再畫別的
export const fab = (key, [up, mid, low], { edge = [], hem = [], art, w = 1024, h = 512 } = {}) => pic(`fab-${key}`, w, h, x => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, up); g.addColorStop(.5, mid); g.addColorStop(1, low); x.fillStyle = g; x.fillRect(0, 0, w, h); art?.(x, w, h); for (const [c, y, s] of hem) { x.fillStyle = c; x.fillRect(0, y, w, s); } let X = 0; for (const [c, s] of edge) { x.fillStyle = c; x.fillRect(X, 0, s, h); x.fillRect(w - X - s, 0, s, h); X += s; } });
// 正面的上衣：直接用畫的貼在身體上，512 × 640，正的。f(x, 畫線, 填色)
export const front = (key, f) => pic(`front-${key}`, 512, 640, (x, w, h) => { x.lineCap = x.lineJoin = 'round'; f(x, (s, lw, ...p) => { x.strokeStyle = s; x.lineWidth = lw; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); }, (s, ...p) => { x.fillStyle = s; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); }, w, h); });
export const wash = (x, w, h, a, b, c = a) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, a); g.addColorStop(.5, b); g.addColorStop(1, c); x.fillStyle = g; x.fillRect(0, 0, w, h); };
// 上半身：從肩膀到屁股，正面貼 art
export const trunk = ({ up, sy, hy, wd }, c, art, w0 = .98, w1 = .78) => [limb(up, [0, sy - .14, 0], wd * w0, [0, hy + .18, 0], wd * w1, c, { S: [1, 1, .76], pic: art, box: [0, (sy + hy) / 2 + .05, wd * 2.5, sy + .5 - hy], gloss: .3 }), limb(up, [0, hy + .34, 0], wd * w1, [0, hy, 0], wd * (w1 + .14), c, { S: [1, 1, .76] })];
// 裙子、長袍的下半身：y0 腰在哪、y1 下襬在哪，r0、r1 是半徑（肩寬的幾倍）。風和坐下來都算在裡面
export const drop = ({ up, wd, wind, seat, t }, y0, r0, y1, r1, o = {}) => { const k = wind * .16, run = loop(t) * TAU; return cloth(up, [0, y0, 0], wd * r0, [k * (1.1 + (y0 - y1) * .5), y1, -abs(k) * .4], wd * r1 + seat * .12, o.c || W, { n: 9, wave: .06, lift: .03, flare: .8, phase: -run, deep: .86, ...o }); };
// 披在背後的一片：from 朝哪邊（180 正後面）、arc 多寬、y1 多長
export const mantle = ({ up, sy, wd, wind, t }, y1, o = {}) => { const k = wind * .16, run = loop(t) * TAU; return cloth(up, [0, sy + (o.top ?? .1), -.02], wd * (o.r0 ?? 1.2), [k * 2.6, y1, -(o.back ?? .6) - abs(k) * 1.1], wd * (o.r1 ?? 3), o.c || W, { from: 180, arc: 170, n: 7, wave: .12, lift: .08, flare: 1.05, phase: -run * 2, deep: .8, sway: .05 * sin(run), puff: .06, ...o }); };
// 立起來的高領、貼著脖子的一圈
export const collar = ({ up, sy, wd }, c, { h = .5, r0 = .86, r1 = 1.7, arc = 226, wrap, lining, back = -.12 } = {}) => cloth(up, [0, sy, -.02], wd * r0, [0, sy + h, back], wd * r1, c, { from: 180, arc, n: 3, wave: .02, flare: 1.2, deep: .84, wrap, lining });
export const neck = ({ up, sy, wd }, c, o = {}) => ring(G(up, 0, sy + .14, 0, 8), [wd * .5, o.w || .075, wd * .44], c, { tall: 2.1, ...o });
export const belt = ({ up, hy, wd }, c, y = .34, o = {}) => ring(G(up, 0, hy + y, 0), [wd * (o.r || .8), o.w || .05, wd * (o.r || .8) * .8], c, { tall: o.tall || 1.8, gloss: o.gloss ?? .6 });
// 袖子和手臂。a 是 human.js 交出來的那隻手：S 肩、E 手肘、F 手腕、B 手的座標、y 手的方向
export const arm = { at: ({ E, F }, k) => part(E, F, k), on: ({ up, y, E, F }, k) => mul(up, frame(y, part(E, F, k))) };
// 合身的袖子
export const sleeve = (a, c, r = 1, o = {}) => { const { up, k, S, E, F } = a; return [egg(G(up, S[0] - k * .04, S[1] + .02, S[2]), [.21 * r, .19 * r, .21 * r], c, o), limb(up, S, .18 * r, E, .165 * r, c, o), limb(up, E, .165 * r, part(E, F, o.to ?? .74), .14 * r, c, o)]; };
// 從手肘散開的寬袖：len 多長（前臂的幾倍）、r 袖口多大
export const bell = (a, c, wrap, lining, { len = .66, r = .3, n = 5, up: from = .02, r0 = .17 } = {}) => { const { up, E, F, t } = a, M = mul(up, frame(unit(sub(E, F)), E)), l = far(E, F); return cloth(M, [0, from, 0], r0, [0, -l * len, 0], r, c, { n, wave: .035, flare: 1.3, deep: 1, phase: loop(t) * TAU, wrap, lining }); };
// 垂下來的長袖（和服）：從手腕往地上垂一片
export const droop = (a, c, wrap, len = .8, w = .3) => { const { up, k, E, F, t } = a, p = part(E, F, .62), q = [p[0] + k * .05 + .03 * sin(loop(t) * TAU), p[1] - len, p[2] - .06]; return strand(up, [p[0], p[1] + .06, p[2]], part(p, q, .5), q, w, c, { start: .96, late: 26, flat: .34, wrap }); };
export const cuff = (a, at, r, c, o = {}) => ring(arm.on(a, at), [r, o.w || .03, r], c, { tall: o.tall || 1, gloss: o.gloss ?? .8, ...o });
// 靴子：c 鞋身、sole 鞋底、trim 鑲邊、h 多高
export const boot = (F, { c, sole = '#120E1A', trim = SILVER, h = .62, top, gloss = .6, r = .15 }) => [egg(G(F, 0, .035, .1), [.21, .05, .36], sole, { e: [.35, .85] }), egg(G(F, 0, .09, .1), [.2, .014, .35], trim, { e: [.35, .85], gloss: 1.2 }), egg(G(F, 0, .17, .1), [.18, .12, .31], c, { e: [.85, .95], gloss }), limb(F, [0, .2, -.03], r - .005, [0, h, -.06], r + .015, c, { gloss }), ...(top === null ? [] : [ring(G(F, 0, h + .02, -.06, -6), [r + .005, .03, r + .005], top || trim, { tall: 1.3, gloss: 1.2 })])];
// 毛邊：一圈圓滾滾的毛球。p(q) 給角度交出位置
export const fluff = (m, n, p, r, c = W, o = {}) => many(n, i => { const [x, y, z] = p(i / n * TAU), k = r * (1 + .18 * rnd(i + n)); return egg(G(m, x, y, z), [k, k * .9, k * .92], i % 3 ? c : blend(c, '#B9C4E0', .14), { glow: .12, ...o }); });
// 一片水晶：從 p 往 v 長 l 那麼長，稜角分明。c 是 [暗面, 亮面, 最亮]
export const shard = (m, p, v, l, w, [a, b, c], o = {}) => { const u = unit(v); return egg(mul(m, frame(u, p.map((n, i) => n + u[i] * l / 2))), [w, l / 2, w * .62], b, { e: [1.9, 1.7], gloss: 1.6, glow: .34, wrap: pic(`shard-${a}${b}${c}`, 64, 64, (x, w, h) => { [b, c, a, b, c, b, a, c].forEach((s, i) => { x.fillStyle = s; x.fillRect(i * w / 8, 0, w / 8 + 1, h); }); }), ...o }); };
// 一片葉子
export const leaf = (m, p, v, l, c, w = .34, o = {}) => { const u = unit(v), q = p.map((n, i) => n + u[i] * l); return strand(m, p, p.map((n, i) => n + u[i] * l * .5 + (i === 2 ? l * .14 : 0)), q, l * w, c, { start: .3, late: 1.6, flat: .24, ...o }); };

// ---------- 花令月用的布 ----------
// 緞帶：兩邊有一道金線，布上幾道往中間收的摺痕
export const satin = (c, d = GOLD) => pic(`satin-${c}${d}`, 256, 256, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, blend(c, INK, .3)); g.addColorStop(.35, c); g.addColorStop(1, blend(c, W, .16)); x.fillStyle = g; x.fillRect(0, 0, w, h); for (const X of [84, 108, 150, 172]) { const q = x.createLinearGradient(0, h, 0, 0); q.addColorStop(0, css(blend(c, INK, .5), .6)); q.addColorStop(1, css(blend(c, INK, .5), 0)); x.strokeStyle = q; x.lineWidth = 5; x.beginPath(); x.moveTo(128 + (X - 128) * .3, h); x.lineTo(X, h * .24); x.stroke(); } x.fillStyle = d; for (const X of [64, 192, 0]) x.fillRect(X - 5, 0, 10, h); x.fillRect(w - 5, 0, 5, h); });
// 蝴蝶結：兩片鼓鼓的翅膀、兩片短的、兩條長尾巴，中間一顆珍珠。s 多大，tail 尾巴多長，t 用來飄
export const bow = (m, s, c, { tail = 1, t = 0, gust = 0, o = {}, knot = 1, spread = .32 } = {}) => { const p = loop(t), T = { wrap: satin(c), ...o }, v = q => [q[0] * s, q[1] * s, q[2] * s]; return [
  ...both(k => [strand(m, v([k * .04, .02, 0]), v([k * .56, .12 + spread, .12]), v([k * 1.04, spread, -.02]), .37 * s, c, { ...T, start: .16, late: 9, flat: .46, shape: [.5, 0, 0, 0] }), strand(m, v([k * .04, -.02, .03]), v([k * .42, -.02, .16]), v([k * .8, -.16, .02]), .22 * s, blend(c, W, .1), { ...T, start: .2, late: 9, flat: .42, shape: [.5, 0, 0, 0] })]),
  ...(tail ? both(k => strand(m, v([k * .06, -.08, 0]), v([k * .3, -.5 * tail, .08]), v([k * .42 + gust * 1.4 + .05 * wave(p + k * .1), -1.2 * tail, -.02]), .16 * s, c, { ...T, start: .6, late: 22, flat: .2, shape: [.4, .07 * s, 7, k * .8 - p * TAU] })) : []),
  egg(m, [.13 * s, .15 * s, .12 * s], blend(c, INK, .12), o), ...(knot ? [egg(G(m, 0, 0, .1 * s), [.075 * s, .075 * s, .06 * s], PEARL, { gloss: 1.4, glow: .2, ...o })] : [])]; };
export const mainOf = m => { const { c } = BLOOMS[m]; return c[1] === W ? blend(c[2], c[0], .2) : c[1]; };
// 裙子的布：上淡下深，靠近下襬印一圈這個月的花，最下面一條金邊
export const print = (m, a, b, n = 11, gold = 1) => pic(`print-${m}-${a}${b}${n}`, 1024, 256, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, a); g.addColorStop(.45, blend(a, b, .5)); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h); const put = (X, Y, r, q, al, k) => { x.save(); x.globalAlpha = al; x.translate(X, Y); x.scale(.74, 1); x.rotate(q); x.drawImage(plate(BLOOMS[m < 0 ? k % 12 : m].f), -r, -r, r * 2, r * 2); x.restore(); };
  for (let i = 0; i < n; i++) { const X = (i + .5) * w / n; put(X, 62 + (i % 2) * 14, 42 + (i % 3) * 5, i * 1.3 + PI, .95, i); put(X + w / n * .5, 120 + (i % 2) * 20, 20, i, .7, i + 6); } if (gold) { x.fillStyle = GOLD; x.fillRect(0, 7, w, 6); x.fillRect(0, 18, w, 2); } });
export const plain = (a, b, gold = 1) => pic(`plain-${a}${b}${gold}`, 256, 256, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, a); g.addColorStop(.5, blend(a, b, .4)); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h); if (gold) { x.fillStyle = GOLD; x.fillRect(0, 8, w, 6); } });
// 蕾絲：下襬是一圈圓弧，中間鏤空的小洞。洞是真的洞，看得到後面
export const lace = (a, rows = 1) => pic(`lace-${a}${rows}`, 1024, 256, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 34, w, h - 34); const n = 34, s = w / n; for (let i = 0; i < n; i++) { x.beginPath(); x.arc((i + .5) * s, 34, s * .56, 0, 7); x.fill(); } x.fillStyle = css(W, .8); x.fillRect(0, 70, w, 5); x.fillRect(0, 118, w, 4); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000000'; for (let i = 0; i < n; i++) { const X = (i + .5) * s; x.beginPath(); x.ellipse(X, 30, 6, 8, 0, 0, 7); x.fill(); for (const k of [-1, 1]) { x.beginPath(); x.ellipse(X + k * 8, 46, 3.4, 5, k * .5, 0, 7); x.fill(); } if (rows) { x.beginPath(); x.ellipse(X, 95, 4.6, 10, 0, 0, 7); x.fill(); } } });
