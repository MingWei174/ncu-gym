// 鎮上會跑的：環狀公路的車、環島鐵路、高鐵、捷運環狀線、飛機、渡輪；還有高架橋、車站、機場這些不會搬家的房子
// 高架和鐵路切成一小段一小段，車廂也跟著切，每一段照遠近排隊畫，前面的房子才擋得住車。FLEET 是車的樣子，以後要加新塗裝就加在這裡
import { AIR, CORE, HSR, HUB, LOOP, METRO, PITCH as U, RAIL, spot, TRIPS, TUBE, WAYS } from './campus.js';
import { glow } from './fx.js';
import { TOWNLY, TOWNSET } from './gates.js';
import { rideOf } from './garage.js';
import { ALIVE, CAR, HOUSES, SHEDS, TRAIN } from './joyride.js';
import { kit, meadow, put, sprite, tint, tree } from './town.js';

const { A, P, poly, oval, line, box, L, R, flat, cyl, dome, gable, wl, wr, col, lit, night, lite, dark, SHADE, pen, flag } = kit, { sin, cos, PI, hypot, min, max, abs, floor, SQRT1_2: S } = Math, rnd = n => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
// 一條路線：s 是走了多遠，at(s) 回傳在哪
const route = (pts, closed) => { const Q = closed ? [...pts, pts[0]] : pts, cum = [0]; for (let i = 1; i < Q.length; i++) cum.push(cum[i - 1] + hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const len = cum.at(-1); return { len, cum, pts: Q, closed, at: s => { s = closed ? ((s % len) + len) % len : max(0, min(len, s)); let a = 0, b = cum.length - 1; while (b - a > 1) { const m = (a + b) >> 1; cum[m] <= s ? a = m : b = m; } const k = (s - cum[a]) / (cum[b] - cum[a] || 1); return Q[a].map((v, i) => v + (Q[b][i] - v) * k); } }; };
const split = ([a, b], step) => { const n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / step); return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
const LINE = { metro: route(METRO, 1), rail: route(RAIL, 1), hsr: route(split(HSR, U / 2)) }, ROADS = [route(LOOP, 1), ...WAYS.map(w => route(w))];
const hub = (a, b) => { const [x, y] = spot(HUB[0], HUB[1]); return [x + (a + b) * S, y + (b - a) * S]; };   // 站前廣場上的位置：a 往右、b 往下
const BAYS = [4, 8, 1, 3, 1].map((k, i) => [ROADS.push(route([hub(-9.4 + i * 1.9, 0), hub(-9.4 + i * 1.9, 7.8)])) - 1, k]);   // 停車格裡的公車和計程車：停在一條看不見的短路上
const LAPS = TRIPS.map(p => ROADS.push(route(p, 1)) - 1);   // 進城繞行的路線
const near = (l, [x, y]) => { let best = 1e9, s = 0; for (let q = 0; q < l.len; q += .5) { const p = l.at(q), d = hypot(p[0] - x, p[1] - y); if (d < best) { best = d; s = q; } } return s; };
// 車站停在路線的哪裡
const STATIONS = { metro: [['校門口站', 1, 15], ['新城站', -14, -2], ['機場站', -3, -16], ['園區站', 17, -1]], rail: [['松果車站', 1, 38], ['東海岸站', 65, 0], ['新城後站', -42, 2]], hsr: [['高鐵松果站', 1, 28]] };
const STOP = Object.fromEntries(Object.entries(STATIONS).map(([k, l]) => [k, l.map(([, c, r]) => near(LINE[k], spot(c, r))).sort((a, b) => a - b)]));

// ---------- 車 ----------
// l 車廂多長、w 半寬、h 車高（像素）、n 幾節、gap 車廂間隔、nose 車頭多長是斜的；c：[車身, 車頂, 色帶, 第二條色帶]、band 色帶在哪個高度、win 窗在哪個高度、puff 會冒煙
export const FLEET = {
  mrt: { l: 1.8, w: .28, h: 23, n: 3, gap: .08, nose: .16, c: ['#F6F8FC', '#D8DCE8', '#7A3B9A', '#F6A034'], band: [2, 7], win: [10, 18] },
  mrt2: { l: 1.8, w: .28, h: 23, n: 3, gap: .08, nose: .16, c: ['#F6F8FC', '#D8DCE8', '#2F9455', '#FFD23C'], band: [2, 7], win: [10, 18] },
  local: { l: 2.1, w: .3, h: 24, n: 5, gap: .1, nose: .14, c: ['#E9EDF6', '#9AA4BC', '#2F66D0', '#F2C94C'], band: [3, 8], win: [11, 19] },
  express: { l: 2.1, w: .3, h: 24, n: 6, gap: .08, nose: .7, c: ['#FFFFFF', '#E4E7EF', '#D9342E', '#F2B632'], band: [3, 9], win: [12, 18] },
  steam: { l: 1.9, w: .29, h: 23, n: 5, gap: .12, nose: .1, c: ['#2F6A4A', '#B0533C', '#F2C94C', '#F2C94C'], band: [4, 6], win: [10, 17], puff: 1 },
  hsr: { l: 2.6, w: .33, h: 25, n: 7, gap: .05, nose: 1.8, c: ['#FFFFFF', '#EEF0F6', '#F2762E', '#3A3F52'], band: [5, 9], win: [13, 18] },
};
// 現在開著哪些典藏賞：{ metro, rail, hsr 列車塗裝, air, sta, hst 機場和車站的造型, cars: [一直繞校園的車] }，map.js 照存檔設定。樣子都在 joyride.js
let RIDE = {}; export const setRide = r => { RIDE = r || {}; };
const SKIN = {}, skin = (k, f) => { const id = RIDE[k]; return TRAIN[id] ? (SKIN[id + f] ||= { ...FLEET[f], puff: 0, ...TRAIN[id] }) : FLEET[f]; };
// 誰在哪條線上跑：d 每一站停幾秒、v 一秒走多遠（往前的那一軌、往後的那一軌），trains：[車, 第幾軌（-1、1）, 晚多少出發]。同一軌的車一樣快，才不會追撞
const RUN = { metro: { d: 1.5, v: [2.6, 2.6], trains: [['mrt', 1, 0], ['mrt', 1, .5], ['mrt2', -1, .25], ['mrt2', -1, .75]] }, rail: { d: 4, v: [2.6, 3.8], trains: [['local', 1, 0], ['steam', 1, .36], ['local', 1, .7], ['express', -1, .1], ['express', -1, .6]] }, hsr: { d: 2.6, v: [13, 13], trains: [['hsr', 1, 0], ['hsr', -1, .5]] } };
// 一列車在第 t 秒走到哪：每一站前後慢慢停、慢慢開。算好每一段的時間，之後只要查
const PLAN = {}, timing = (k, dir) => (PLAN[k + dir] ||= (() => { const l = LINE[k], v = RUN[k].v[dir > 0 ? 0 : 1], st = STOP[k], d = RUN[k].d, legs = l.closed ? st.map((s, i) => [s, (st[(i + 1) % st.length] - s + l.len) % l.len || l.len]) : [[-20, st[0] + 20], [st[0], l.len - st[0] + 22]]; let t = 0; const out = legs.map(([s, g], i) => { const go = g / v + 1.4, o = { s, g, t, go }; t += go + (l.closed || !i ? d : 9); return o; }); return { legs: out, T: t }; })());
const where = (k, dir, ph, t) => { const p = timing(k, dir), q = ((t + ph * p.T) % p.T + p.T) % p.T, o = p.legs.findLast(o => q >= o.t), e = min(1, (q - o.t) / o.go), a = 1.4 / o.go, x = e < a ? e * e / (2 * a) : e > 1 - a ? 1 - a - (1 - e) ** 2 / (2 * a) : e - a / 2, s = o.s + o.g * min(1, x / (1 - a)); return dir > 0 ? s : LINE[k].closed ? -s : LINE[k].len - s; };
let clock = -1, cars = {};   // 這一格每條線上每節車廂的位置，算一次大家用
const tick = t => { if (t === clock) return; clock = t; for (const k in RUN) { const l = LINE[k]; cars[k] = RUN[k].trains.flatMap(([f, side, ph]) => { const F = skin(k, f), head = where(k, side, ph, t), step = F.l + F.gap; return Array.from({ length: F.n }, (_, i) => { const a = head - side * i * step, b = a - side * F.l; return { F, side, lo: min(a, b), hi: max(a, b), front: i === 0 ? side : 0, back: i === F.n - 1 ? -side : 0, i }; }); }); if (l.closed) cars[k] = cars[k].flatMap(c => { const w = floor(c.lo / l.len) * l.len, a = c.lo - w, b = c.hi - w; return b > l.len ? [{ ...c, lo: a, hi: b }, { ...c, lo: a - l.len, hi: b - l.len }] : [{ ...c, lo: a, hi: b }]; }); } };
const ink = new Map(); let inkOf = ''; const paint = (c, tn) => { if (inkOf !== tn) { ink.clear(); inkOf = tn; } let v = ink.get(c); if (!v) ink.set(c, v = tint(c)); return v; };
const quad = (c, p, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
// 一段實心的東西，架在地上的 a→b 上面：half 半寬、lo 底離地幾像素、K 上緣的輪廓 [[比例, 高, 從前一點到這點是不是玻璃], …]。回傳可以在側面加色帶的函式
function slab(c, at, z, a, b, half, lo, K, side, top, tn) {
  const ux = b[0] - a[0], uy = b[1] - a[1], l = hypot(ux, uy) || 1, s = ux - uy > 0 ? 1 : -1, nx = -uy / l * s * half, ny = ux / l * s * half, [ax, ay] = at(...a), [bx, by] = at(...b), [ox, oy] = [(nx - ny) * A * z, (nx + ny) * A / 2 * z], X = (t, k) => ax + (bx - ax) * t + ox * k, Y = (t, k, h) => ay + (by - ay) * t + oy * k - (lo + h) * z;
  for (let i = 1; i < K.length; i++) { const [t0, h0] = K[i - 1], [t1, h1, glass] = K[i]; quad(c, [X(t0, 1), Y(t0, 1, h0), X(t1, 1), Y(t1, 1, h1), X(t1, -1), Y(t1, -1, h1), X(t0, -1), Y(t0, -1, h0)], glass ? paint('#2B3350', tn) : top); }
  const wall = (t0, t1, h0, h1, f) => quad(c, [X(t0, 1), Y(t0, 1, h0), X(t1, 1), Y(t1, 1, h0), X(t1, 1), Y(t1, 1, h1), X(t0, 1), Y(t0, 1, h1)], f), p = [X(0, 1), Y(0, 1, 0), X(1, 1), Y(1, 1, 0)]; for (let i = K.length - 1; i >= 0; i--) p.push(X(K[i][0], 1), Y(K[i][0], 1, K[i][1])); quad(c, p, side); const dim = nx > ny; if (dim) quad(c, p, 'rgba(40,24,90,.13)');
  return { wall, end: (t, h, f) => quad(c, [X(t, 1), Y(t, 1, 0), X(t, -1), Y(t, -1, 0), X(t, -1), Y(t, -1, h), X(t, 1), Y(t, 1, h)], f), dir: ux + uy, X, Y, dim };
}
// 車廂落在 [s0, s1] 這一段裡的那一部分
function slice(c, at, z, l, car, s0, s1, off, lo, tn) {
  const a = max(s0, car.lo), b = min(s1, car.hi); if (b - a < .01) return; const { F } = car, shift = s => { const p = l.at(s), q = l.at(s0 + .01), r = l.at(s1 - .01), d = hypot(r[0] - q[0], r[1] - q[1]) || 1; return [p[0] - (r[1] - q[1]) / d * off, p[1] + (r[0] - q[0]) / d * off]; }, T = s => (s - a) / (b - a), high = s => { let h = F.h; if (car.front > 0) h = min(h, F.h * (.36 + .64 * min(1, (car.hi - s) / F.nose))); if (car.front < 0) h = min(h, F.h * (.36 + .64 * min(1, (s - car.lo) / F.nose))); if (car.back > 0) h = min(h, F.h * (.36 + .64 * min(1, (car.hi - s) / F.nose))); if (car.back < 0) h = min(h, F.h * (.36 + .64 * min(1, (s - car.lo) / F.nose))); return h; };
  // 擋風玻璃貼在車頭固定的位置。以前看「這一小段斜不斜」決定，車頭開過路段接縫時玻璃一下變大一下變小，看起來就在閃
  const tips = [[car.front > 0 || car.back > 0, car.hi, -1], [car.front < 0 || car.back < 0, car.lo, 1]].filter(n => n[0]), glass = m => F.nose > .3 && tips.some(([, s, k]) => { const d = (m - s) * k / F.nose; return d > .2 && d < .74; });
  const K = [a, ...tips.flatMap(([, s, k]) => [.2, .74, 1].map(q => s + k * q * F.nose)).filter(s => s > a + .001 && s < b - .001).sort((p, q) => p - q), b].map((s, i, l) => [T(s), high(s), i > 0 && glass((s + l[i - 1]) / 2)]), [body, roof, b1, b2] = (F.tone ? [F.tone(car.i), ...F.c.slice(1)] : F.c).map(q => paint(q, tn)), o = slab(c, at, z, shift(a), shift(b), F.w, lo, K, body, roof, tn);
  if (z > .24) { const wing = car.front || car.back, i0 = car.lo + (wing < 0 ? F.nose * .8 : .1), i1 = car.hi - (wing > 0 ? F.nose * .8 : .1), p = max(a, i0), q = min(b, i1); o.wall(0, 1, F.band[0], F.band[1], b1); o.wall(0, 1, F.band[1], F.band[1] + 1.6, b2); if (q > p) o.wall(T(p), T(q), F.win[0], F.win[1], tn === 'day' ? paint('#33405F', tn) : '#FFE3A0'); }
  for (const [s, t] of [[car.hi, 1], [car.lo, 0]]) if (abs((t ? b : a) - s) < .01 && (t ? o.dir > 0 : o.dir < 0)) { const e = high(s), lead = car.front && (car.front > 0) === !!t; o.end(t, e, lead || car.back ? paint(F.nose > .3 && !F.deco ? '#EFF1F6' : F.c[0], tn) : paint('#5A6078', tn)); if (z > .4 && (car.front || car.back) && F.nose < .3) { o.end(t, e, 'rgba(43,51,80,.55)'); o.end(t, e * .42, b1); } }
  if (F.deco && z > .16) F.deco({ c, z, t: clock, tn, car, a, b, at: (s, k, h) => [o.X(T(s), k), o.Y(T(s), k, h)] });
  if (F.puff && car.front && z > .2) for (let i = 0; i < 6; i++) { const k = (clock * .7 + i / 6) % 1, [X, Y] = at(...shift(max(a, min(b, car.front > 0 ? car.hi - .3 : car.lo + .3)))); c.fillStyle = `rgba(255,255,255,${.7 * (1 - k)})`; c.beginPath(); c.arc(X - car.front * k * 26 * z, Y - (lo + F.h + 6 + 46 * k) * z, (3 + 9 * k) * z, 0, 7); c.fill(); }
}
// 一段橋面：影子在 isle.js 先畫好了，這裡是橋墩、橋面、欄杆
const HIGH = { metro: [40, .66], hsr: [56, .8], rail: [6, .94] };   // [軌道離地幾像素, 半寬]。鐵路在地上，沒有橋
// 捷運在校門口下坡鑽進地下：0 在高架上、1 到地面了，HOLE 裡面那段在地下，看不到
const HOLE = TUBE.map(i => LINE.metro.cum[i]), SLOPE = 7, dip = s => { const k = max(0, min(1, 1 - max(HOLE[0] - s, s - HOLE[1]) / SLOPE)); return k * k * (3 - 2 * k); };
function deck(c, at, z, l, s0, s1, k, n, tn) {
  const [H, w] = HIGH[k], a = l.at(s0), b = l.at(s1 - .001), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [X, Y] = at(...m); if (n % (k === 'hsr' ? 2 : 3) === 0) { const q = 6.4 * z; c.fillStyle = paint('#BDB8CC', tn); c.fillRect(X - q, Y - (H - 8) * z, q * 2, (H - 8) * z); c.fillStyle = 'rgba(40,24,90,.16)'; c.fillRect(X, Y - (H - 8) * z, q, (H - 8) * z); c.fillStyle = paint('#D9D5E4', tn); c.beginPath(); c.moveTo(X - q, Y - (H - 18) * z); c.lineTo(X - q * 2.6, Y - (H - 7) * z); c.lineTo(X + q * 2.6, Y - (H - 7) * z); c.lineTo(X + q, Y - (H - 18) * z); c.fill(); }
  const o = slab(c, at, z, a, b, w, H - 8, [[0, 8], [1, 8]], paint('#E9E6F0', tn), paint('#C4BFD2', tn), tn); o.wall(0, 1, 0, 1.6, paint('#A9A3BC', tn)); if (z > .3) o.wall(0, 1, 6, 8, paint(k === 'hsr' ? '#F2762E' : '#7A3B9A', tn)); if (z > .3) { c.lineWidth = 1.4 * z; c.strokeStyle = paint('#6F7486', tn); for (const q of [-.68, -.28, .28, .68]) { c.beginPath(); c.moveTo(o.X(0, q), o.Y(0, q, 8)); c.lineTo(o.X(1, q), o.Y(1, q, 8)); c.stroke(); } }
}
// 車站的月台和屋頂：far 先畫（車後面），near 後畫（車前面）
// 屋頂的橫切面：[[離中線多遠（1 = 月台外緣）, 多高], …]。鐵路是兩邊月台各一片，中間空著才看得到車
const HUMP = { hsr: [[[-1.12, 54], [-.7, 70], [-.2, 79], [.3, 77], [.78, 64], [1.12, 48]], ['#FFFFFF', '#F7F4FA', '#ECE8F3', '#DCD6E8', '#C6BED6'], '#F2762E'], metro: [[[-1.1, 40], [-.4, 47], [.4, 46], [1.1, 36]], ['#B58AD0', '#A878C6', '#8E5CB0'], '#F6A034'], rail: [[[.66, 36], [.92, 41], [1.2, 34]], ['#D9705E', '#B9503F'], '#8E3A30'] };
const shed = (c, at, z, k, a, b, tn, front, e, [i, n, t] = [0, 1, 0]) => { const [H, w] = HIGH[k], K = k === 'hsr' && SHEDS[RIDE.hst], [P, C, trim] = K ? [K.P, [], K.trim] : HUMP[k], lift = P.at(-1)[1], o = slab(c, at, z, a, b, w * 1.5, H - 8, [[0, 0], [1, 0]], 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', tn), pt = (t, k, h) => [o.X(t * 1.04 - .02, k), o.Y(t * 1.04 - .02, k, h)], roof = P => { for (let j = 1; j < P.length; j++) { quad(c, [...pt(0, ...P[j - 1]), ...pt(1, ...P[j - 1]), ...pt(1, ...P[j]), ...pt(0, ...P[j])], K ? K.pane(i, j - 1, t, tn) : paint(C[j - 1], tn)); if (K && z > .2) { c.strokeStyle = K.lead; c.lineWidth = 1.5 * z; c.stroke(); } } const [q, h] = P.at(-1); quad(c, [...pt(0, q, h), ...pt(1, q, h), ...pt(1, q, h - 5), ...pt(0, q, h - 5)], paint(trim, tn)); }, pole = (q, h, w) => { if (!e) return; c.strokeStyle = paint('#8E88A0', tn); c.lineWidth = w * z; c.beginPath(); c.moveTo(...pt(0, q, 12)); c.lineTo(...pt(0, q, h)); c.stroke(); };
  if (!front) { quad(c, [...pt(0, -1, 12), ...pt(1, -1, 12), ...pt(1, -.68, 12), ...pt(0, -.68, 12)], paint('#F3EFF8', tn)); if (k === 'rail') { pole(-.92, 38, 2.2); return roof(P.map(([q, h]) => [-q, h]).reverse()); } quad(c, [...pt(0, -1, 12), ...pt(1, -1, 12), ...pt(1, -1, lift + 6), ...pt(0, -1, lift + 6)], tn === 'day' ? 'rgba(160,205,235,.55)' : 'rgba(255,220,150,.5)'); return pole(-1, lift + 6, 2.2); }
  quad(c, [...pt(0, .68, 12), ...pt(1, .68, 12), ...pt(1, 1, 12), ...pt(0, 1, 12)], paint('#F3EFF8', tn)); quad(c, [...pt(0, 1, -2), ...pt(1, 1, -2), ...pt(1, 1, 12), ...pt(0, 1, 12)], paint('#D3CCE0', tn)); quad(c, [...pt(0, .71, 12.4), ...pt(1, .71, 12.4), ...pt(1, .75, 12.4), ...pt(0, .75, 12.4)], paint('#FFD23C', tn)); pole(.92, lift, 2.6); roof(P); if (K && z > .2) K.fx({ c, z, t, pt, i, n }); };

// ---------- 不會動的房子 ----------
const text = (s, x, y, size, c, raw) => { const g = pen(); g.font = `700 ${size}px GoRound, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = raw ? c : col(c); g.fillText(s, x, y); }, bar = (x, y, w, h, c, r = 3, raw) => { const g = pen(); g.fillStyle = raw ? c : col(c); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
// 一座大山：兩層稜線、亮面暗面、山腳一排樹
const range = (x, y, w, h) => { const G = '#5DA863', g = pen(), side = (pts, c) => poly(pts.map(([a, b]) => [x + a * w, y + b * h]), c, 26); oval(x + 14, y + 6, w * 1.02, w * .3, SHADE, 2); side([[-1, .02], [-.62, -.42], [-.3, -.62], [.02, -.94], [.24, -.6], [.6, -.44], [1, .06], [.4, .2], [-.4, .2]], G); side([[.02, -.94], [.24, -.6], [.6, -.44], [1, .06], [.4, .2], [.12, .1], [.1, -.3]], dark(G, .16)); side([[-.3, -.62], [-.12, -.3], [-.3, .1], [-.62, .12], [-.82, -.1], [-.62, -.42]], lite(G, .16)); g.globalAlpha = 1; for (let i = 0; i < 26; i++) { const a = -.86 + 1.7 * i / 25, b = .13 - .17 * a * a + .05 * rnd(i); oval(x + a * w, y + b * h, 17 + 8 * rnd(i + 40), 15 + 6 * rnd(i + 80), i % 3 ? dark(G, .22) : dark(G, .06)); } };
const SETS = {
  // 航廈：一整排玻璃，五片波浪屋頂
  terminal: [900, 260, 450, 196, () => {
    const g = pen(), on = lit(); oval(14, 6, 446, 24, SHADE, 2); bar(-420, -66, 840, 70, '#DDE6F2', 4); for (let i = 0; i < 28; i++) { bar(-412 + i * 29.6, -58, 26, 40, on ? '#FFD98A' : i % 3 ? '#8FC4E4' : '#A9D6EE', 2, on); if (!on) { g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(-410 + i * 29.6, -20); g.lineTo(-396 + i * 29.6, -58); g.lineTo(-388 + i * 29.6, -58); g.lineTo(-402 + i * 29.6, -20); g.fill(); } } bar(-420, -16, 840, 20, '#C3CEDF', 3); for (let i = 0; i < 9; i++) bar(-386 + i * 93, -13, 30, 17, on ? '#FFEFC4' : '#5F7FA8', 2, on);
    for (let i = 0; i < 6; i++) { const x = -432 + i * 144, q = g.createLinearGradient(x, 0, x + 144, 0); q.addColorStop(0, col('#C9D3E4')); q.addColorStop(.4, col('#FFFFFF')); q.addColorStop(1, col('#B4C0D6')); g.fillStyle = q; g.beginPath(); g.moveTo(x, -62); g.quadraticCurveTo(x + 72, -104, x + 144, -62); g.lineTo(x + 136, -112); g.quadraticCurveTo(x + 72, -150, x + 8, -112); g.closePath(); g.fill(); g.strokeStyle = col('#7A3B9A'); g.lineWidth = 3; g.beginPath(); g.moveTo(x, -62); g.quadraticCurveTo(x + 72, -104, x + 144, -62); g.stroke(); }
    bar(-150, -166, 300, 40, '#2B2A66', 10); text('松果國際機場', 0, -145, 27, '#FFE7A6', 1); for (const s of [-1, 1]) line([[s * 120, -126], [s * 120, -108]], '#8E97AE', 5); bar(-452, 0, 904, 8, '#EFEAF4', 3); for (let i = 0; i < 12; i++) { const x = -400 + i * 73; bar(x, 8, 26, 12, ['#FFD23C', '#FFFFFF', '#E2574C', '#4C86D9'][i % 4], 5); bar(x + 5, 3, 15, 8, '#5F7FA8', 3); oval(x + 6, 20, 3, 3, '#33304A'); oval(x + 20, 20, 3, 3, '#33304A'); } }],
  tower: [150, 330, 75, 296, () => { oval(18, 8, 48, 18, SHADE, 2); cyl(0, 0, .42, 0, 24, '#C3CEDF'); cyl(0, 0, .22, 24, 150, '#F4F1F8', .17); for (let i = 0; i < 5; i++) { const g = pen(); g.fillStyle = col(i % 2 ? '#E2574C' : '#FFFFFF'); g.fillRect(-14, -78 - i * 20, 28, 10); } cyl(0, 0, .3, 174, 10, '#D9D5E4', .46); cyl(0, 0, .46, 184, 26, lit() ? '#FFD98A' : '#7FB8DC', .54, null); cyl(0, 0, .56, 210, 8, '#FFFFFF'); cyl(0, 0, .24, 218, 14, '#C3CEDF', .1); line([[0, -232], [0, -270]], '#8E97AE', 3); oval(0, -272, 5, 5, '#FF4A4A', 1); }],
  // 車站：三角屋頂、時鐘、月台在鐵軌旁邊
  station: [560, 240, 280, 186, () => { const g = pen(), on = lit(); oval(16, 6, 250, 22, SHADE, 2); bar(-240, -56, 480, 60, '#F6E7CF', 4); for (let i = 0; i < 14; i++) { const x = -226 + i * 34; if (abs(x + 12) < 62) continue; bar(x, -46, 22, 32, on ? '#FFD98A' : '#7FB0CE', 3, on); line([[x + 11, -46], [x + 11, -14]], '#FFFFFF', 2); } bar(-240, -10, 480, 14, '#B98A6A', 3); g.fillStyle = col('#A8483A'); g.beginPath(); g.moveTo(-256, -54); g.lineTo(-232, -98); g.lineTo(232, -98); g.lineTo(256, -54); g.fill(); for (let i = 0; i < 24; i++) line([[-244 + i * 21.2, -56], [-222 + i * 19.3, -96]], '#8E3A30', 1.6); g.fillStyle = col('#F9EFDD'); g.beginPath(); g.moveTo(-78, 4); g.lineTo(-78, -78); g.lineTo(0, -138); g.lineTo(78, -78); g.lineTo(78, 4); g.fill(); g.strokeStyle = col('#A8483A'); g.lineWidth = 11; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-94, -68); g.lineTo(0, -142); g.lineTo(94, -68); g.stroke(); oval(0, -92, 21, 21, '#5A3A2A'); oval(0, -92, 17.5, 17.5, '#FFFFFF'); line([[0, -92], [0, -104]], '#33304A', 3); line([[0, -92], [9, -88]], '#33304A', 3); bar(-64, -62, 128, 25, '#2F5FA8', 5); text('松果車站', 0, -48.5, 19, '#FFFFFF', 1); for (const x of [-48, -14, 20]) bar(x, -30, 28, 34, on ? '#FFEFC4' : '#5F7F9A', 3, on); for (const [x, c] of [[-190, '#E2574C'], [190, '#F6A034']]) flag(x / 96, -x / 96, 98, 34, c); }],
  // 隧道口：高鐵從山裡鑽出來
  portal: [760, 460, 480, 360, () => {
    range(-214, -14, 232, 310); range(-34, 6, 168, 232); const g = pen(), Q = (u, z, x = .54) => P(x, u, z), bow = (r, h, z) => [Q(-r, z), Q(-r, h), ...Array.from({ length: 13 }, (_, i) => Q(-r * cos(PI * i / 12), h + r * 46 * sin(PI * i / 12))), Q(r, h), Q(r, z)];   // 隧道口朝右下，跟鐵軌垂直
    poly([P(.54, -1.2, 104), P(2.2, -1.2, 62), P(2.2, -1.2, 34), P(.54, -1.2, 30)], '#D9D4E4', 1); poly([Q(-1.42, 28), Q(-1.42, 122), Q(1.42, 122), Q(1.42, 28)], '#CFC9DC', 1.4); poly([Q(-1.5, 122), Q(-1.5, 130), Q(1.5, 130), Q(1.5, 122)], '#E9E6F0', 1); poly(bow(1.04, 62, 30), '#B5AEC6', .6); poly(bow(.92, 62, 30), '#1D1838', .4); for (let i = 0; i < 7; i++) { const [x, y] = Q(-1.3 + i * .43, 132); oval(x, y, 13, 10, i % 2 ? '#4E8F58' : '#5DA863'); }
  }],
  hill: [620, 420, 310, 320, () => range(0, 30, 290, 300)],
  // 斜張橋的塔：白色的 A 字和一條一條的鋼索
  pylon: [620, 260, 310, 214, () => { for (const s of [-1, 1]) for (let i = 1; i < 9; i++) line([[0, -188 + i * 6], [s * i * 34, -10]], '#FFFFFF', 1.5); for (const s of [-1, 1]) line([[s * 17, 6], [s * 3, -196]], '#F4F1F8', 8); line([[-11, -70], [11, -70]], '#F4F1F8', 7); line([[-6, -140], [6, -140]], '#D9D5E4', 6); oval(0, -200, 5, 5, lit() ? '#FF6A5A' : '#F6A034', lit() ? 1 : 0); }],
};
Object.assign(SETS, TOWNSET, HOUSES);
const PART = { terminal: 'air', tower: 'air', station: 'sta' }, dressed = name => { const n = RIDE[PART[name]] + name; return SETS[n] ? n : name; };   // 換了造型的機場、車站
// 點了說哪一句（SAY 的哪一個），和會動的部分
const HUBS = { gatee: 'city', gates: 'city', pierb: 'city', spire: 'core', nameb: 'gate', busst: 'gate', hut: 'gate', backg: 'back', stall0: 'back', stall1: 'back', stall2: 'back', stall3: 'back', sideE: 'side', sideS: 'side', sideN: 'side', signm: 'city', portp: 'port', porte: 'port', portg: 'port', anchor: 'port', mole: 'port', shine: 'port', yacha: 'port', yachb: 'port', yachc: 'port', stall4: 'port', stall5: 'port', lulip: 'lulin', lulig: 'lulin', orbit: 'lulin', scope: 'lulin', loona: 'lulin', loonb: 'lulin', loonc: 'lulin' };
const FLOAT = { yacha: [0, 2], yachb: [0, 2], yachc: [0, 2], loona: [96, 9], loonb: [128, 9], loonc: [110, 9] };   // 浮在水上和飄在天上的：離地幾像素、上下晃幾像素
const lantern = (c, X, Y, z, t, tn) => { if (tn !== 'day') glow(c, X, Y - 60 * z, 70 * z, '#FFB45A', .6); };
const LIVE = { backg: lantern, stall0: lantern, stall1: lantern, stall2: lantern, stall3: lantern, stall4: lantern, stall5: lantern, orbit: (c, X, Y, z, t, tn) => { if (tn !== 'day') glow(c, X, Y - 148 * z, 120 * z, '#FFD86B', .6); },
  shine: (c, X, Y, z, t, tn) => { if (tn !== 'day') glow(c, X, Y - 200 * z, (70 + 40 * abs(sin(t * .8))) * z, '#FFE27A', .7); },
  // 鐘塔：指針走真的時間，一圈水柱往中間噴
  spire: (c, X, Y, z, t, tn) => {
    if (z < .3) return; const d = new Date(), m = d.getMinutes() / 60, h = (d.getHours() % 12 + m) / 12; c.lineCap = 'round';
    for (const [k, p] of [[.5, P(0, .42, 115)], [-.5, P(.42, 0, 115)]]) { c.save(); c.transform(z, k * z, 0, z, X + p[0] * z, Y + p[1] * z); c.strokeStyle = '#33304A'; for (const [q, l, w] of [[h, 7, 2.2], [m, 11, 1.5]]) { c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(sin(q * PI * 2) * l, -cos(q * PI * 2) * l); c.stroke(); } c.restore(); }
    c.strokeStyle = tn === 'day' ? 'rgba(255,255,255,.85)' : 'rgba(190,226,255,.8)'; c.lineWidth = 1.7 * z; for (let i = 0; i < 12; i++) { const q = i / 12 * PI * 2; if (cos(q) + sin(q) < -.7) continue; const top = 24 + 7 * sin(t * 2.4 + i * 1.3); c.beginPath(); for (let j = 0; j < 8; j++) { const k = j / 7, r = 1.02 - .34 * k, [a, b] = P(cos(q) * r, sin(q) * r, 9 + 4 * top * k * (1 - k) + 6 * k); c[j ? 'lineTo' : 'moveTo'](X + a * z, Y + b * z); } c.stroke(); }
    if (tn !== 'day') { glow(c, X, Y - 190 * z, 90 * z, '#FFD36B', .5); glow(c, X, Y - 20 * z, 90 * z, '#8FD0FF', .3); }
  } };
const place = (name, x, y, d = x + y, o = {}) => ({ x, y, d, wide: SETS[name][0] / 2, run: (c, at, z, t, tn, res) => { const name1 = dressed(name), [w, h, ox, oy, f] = SETS[name1], s = sprite(`set-${name1}`, w, h, ox, oy, min(res, 2), tn, f), [X0, Y0] = at(x, y), [up, bob] = FLOAT[name] || [0, 0], X = X0 + (up ? sin(t * .23 + y) * 22 * z : 0), Y = Y0 - (up + sin(t * (up ? .6 : 1.3) + x * 3) * bob) * z; if (up && z > .2) { c.fillStyle = 'rgba(28,30,70,.16)'; c.beginPath(); c.ellipse(X + 12 * z, Y0, 30 * z, 11 * z, 0, 0, 7); c.fill(); } put(c, s, X, Y, z); o.on?.(c, X, Y, z, t, tn); if (z > .14) ALIVE[name1]?.(c, X, Y, z, t, tn); return { hub: o.hub, c: s, x: X, y: Y, s: z }; } });
// ---------- 全部不會動的東西，排進地圖的清單 ----------
const INKS = { hsr: '#F2762E', metro: '#7A3B9A', rail: '#2F5FA8' };
export function structures() {
  const out = [], gapOf = (l, p, q) => { const d = abs(p - q) % l.len; return l.closed ? min(d, l.len - d) : d; };
  for (const [k, half] of [['metro', 3.6], ['hsr', 6.6], ['rail', 5.4]]) {
    const l = LINE[k], [H, w] = HIGH[k], halt = i => STOP[k].some(s => gapOf(l, (l.cum[i] + l.cum[i + 1]) / 2, s) < half), row = l.cum.slice(1).map((_, i) => i).filter(halt);   // row：月台是哪幾段
    for (let i = 0; i < l.cum.length - 1; i++) {
      const s0 = l.cum[i], s1 = l.cum[i + 1]; if (k === 'metro' && s0 >= HOLE[0] - .01 && s1 <= HOLE[1] + .01) continue; const low = k === 'metro' ? [dip(s0), dip(s1)] : [0, 0], down = low[0] + low[1] > 0, mid = (s0 + s1) / 2, m = l.at(mid), a = l.at(s0), b = l.at(s1 - .001), stop = STOP[k].some(s => gapOf(l, mid, s) < half), one = b[0] - a[0] - (b[1] - a[1]) > 0 ? 1 : -1, near1 = b[0] - a[0] + b[1] - a[1] > 0 ? 1 : -1;   // one：哪一軌比較靠近我們，後畫；near1：同一軌往哪一頭是靠近我們
      out.push({ x: m[0], y: m[1], d: m[0] + m[1], wide: 90, run: (c, at, z, t, tn) => {
        tick(t); const on = cars[k].filter(q => q.hi > s0 && q.lo < s1).sort((p, q) => (p.lo - q.lo) * near1);   // 遠的車廂先畫，不然接縫的端面一下全露一下只剩一條線
        if (down) { const [p, q] = [at(...a), at(...b)], X = q[0] - p[0], Y = q[1] - p[1], m = (low[1] - low[0]) * H * z / (X * X + Y * Y); c.save(); c.transform(1, m * X, 0, 1 + m * Y, 0, low[0] * H * z - m * (p[0] * X + (p[1] - H * z) * Y)); }   // 斜坡：整段照著歪一下，橋和車就一起往下
        if (k !== 'rail') deck(c, at, z, l, s0, down ? s1 + .14 : s1, k, down ? 1 : i, tn); if (stop) shed(c, at, z, k, a, b, tn, 0, i % 2, [row.indexOf(i), row.length, t]);
        for (const side of [-one, one]) for (const q of on) if (q.side === side) slice(c, at, z, l, q, s0, s1, side * w * .5, H, tn);
        if (down) c.restore(); if (!stop) return; shed(c, at, z, k, a, b, tn, 1, i % 2, [row.indexOf(i), row.length, t]); const [X, Y] = at(...m); return { hub: k, box: [X - 40 * z, Y - (H + 70) * z, X + 40 * z, Y] };
      } });
    }
    // 站名寫在屋簷上，跟著屋簷斜
    for (const [name, c0, r0] of STATIONS[k]) {
      const s = near(l, spot(c0, r0)), [x, y] = l.at(s), p = l.at(s - .4), q = l.at(s + .4), u = (q[0] - p[0]) / .8, v = (q[1] - p[1]) / .8, f = (u - v > 0 ? 1 : -1) * w * 1.68, slope = (u + v) / (u - v) / 2;
      out.push({ x, y, d: x + y + 2.4, wide: 90, run: (c, at, z, t, tn) => { if (z < .3) return; const [X, Y] = at(x - v * f, y + u * f); c.save(); c.transform(z, (abs(slope) < .8 ? slope : 0) * z, 0, z, X, Y - (H + (k === 'hsr' ? 40 : 28)) * z); c.font = '700 17px GoRound, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const W = c.measureText(name).width / 2 + 11; c.fillStyle = paint(INKS[k], tn); c.beginPath(); c.roundRect(-W, -12, W * 2, 24, 6); c.fill(); c.fillStyle = '#FFFFFF'; c.fillText(name, 0, 1); c.restore(); return { hub: k, box: [X - W * z, Y - (H + 60) * z, X + W * z, Y - H * z] }; } });
    }
  }
  const add = (n, c, r, o) => out.push(place(n, ...spot(c, r), undefined, o)), [ac, ar, , ah] = AIR; add('terminal', ac, ar + ah - 1.3, { hub: 'air' });   /* 往上退一點，門口那排車才停在停機坪邊，不會停在馬路上 */ add('tower', ac - 8.4, ar + ah - 1.4, { hub: 'air' }); add('hangar', ac + 9.8, ar + ah - 2.7, { hub: 'air' });
  const [sx, sy] = LINE.rail.at(near(LINE.rail, spot(1, 38))); out.push(place('station', sx - 1.5, sy - 1.5, undefined, { hub: 'rail' }));
  // 高鐵兩頭的山：左上那座看得到隧道口，右下那座擋在車前面
  { const [[x0, y0], [x1, y1]] = HSR; out.push(place('portal', x0 - .54, y0, x0 + y0 - 9), place('hill', x1 - 1.6, y1 + .6, x1 + y1 + 9)); }
  for (const [c, r] of [[-29, -36], [-9, -43], [20, -45], [47, -47], [68, -22], [70, 18], [-47, 14], [-20, 43], [34, 45]]) add('hill', c, r);   // 外圍的山
  add('pylon', 25, -.2); add('pylon', 51.6, -4.2); { const [x, y] = spot(13.9, -.5); out.push(place('parkg', x, y, x + y + .7, { hub: 'isle' })); }
  for (const [id, x, y] of TOWNLY) if (SETS[id]) out.push(place(id, x, y, undefined, { hub: HUBS[id], on: LIVE[id] }));
  // 捷運鑽進地下的地方：水泥箱子蓋著草，朝我們這邊的看得到洞口
  for (const [i, k] of [[0, 1], [1, -1]]) { const l = LINE.metro, a = l.at(HOLE[i]), b = l.at(HOLE[i] + k * 3.4), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; out.push({ x: m[0], y: m[1], d: m[0] + m[1], wide: 120, run: (c, at, z, t, tn) => { const o = slab(c, at, z, a, b, 1.1, 0, [[0, 36], [.1, 37], [.3, 38], [.6, 32], [.85, 16], [1, 0]], paint('#6FB56C', tn), paint('#A6D98E', tn), tn); quad(c, [o.X(0, 1), o.Y(0, 1, 36), o.X(.1, 1), o.Y(.1, 1, 37), o.X(.1, -1), o.Y(.1, -1, 37), o.X(0, -1), o.Y(0, -1, 36)], paint('#EDE9F3', tn)); o.wall(0, .1, 0, 36, paint('#D9D5E4', tn)); for (const [u, k, r] of [[.24, -.6, 7], [.3, .5, 9], [.46, -.1, 7], [.56, .62, 6], [.62, -.66, 8]]) for (const [dx, dy, f] of [[-.6, 0, '#4E9A5E'], [.6, 0, '#4E9A5E'], [0, -.5, '#6DB878']]) { c.fillStyle = paint(f, tn); c.beginPath(); c.arc(o.X(u, k) + dx * r * z, o.Y(u, k, u < .5 ? 38 : 33) + (dy * r - 4) * z, r * z, 0, 7); c.fill(); } if (o.dir < 0) { o.end(0, 36, paint('#EDE9F3', tn)); quad(c, [o.X(0, .7), o.Y(0, .7, 0), o.X(0, -.7), o.Y(0, -.7, 0), o.X(0, -.7), o.Y(0, -.7, 27), o.X(0, .7), o.Y(0, .7, 27)], '#1D1838'); } return { hub: 'metro', box: [o.X(.5, 0) - 50 * z, o.Y(.5, 0, 44), o.X(.5, 0) + 50 * z, o.Y(.5, 0, 0)] }; } }); }
  return out;
}

// ---------- 路上的車 ----------
const CARS = [['#E2574C', 0], ['#FFD23C', 1], ['#4C86D9', 0], ['#FFFFFF', 0], ['#3BA776', 2], ['#9B6BD8', 0], ['#F6A034', 0], ['#33405F', 0], ['#7A3B9A', 2], ['#F5A9C1', 0]];   // 1 計程車、2 公車
// off：離路中間多遠。環狀公路的外線一直繞；內線留給進城的（LAPS），那些路線自己就算好靠右了
const drive = [...Array.from({ length: 34 }, (_, i) => ({ r: 0, dir: i % 2 ? 1 : -1, s: i / 34 * ROADS[0].len + rnd(i) * 3, k: i % CARS.length, v: 2.7, off: .8 })), ...BAYS.map(([r, k]) => ({ r, dir: 1, s: 3.9, k, v: 0, off: .25 })),
  ...[1, 2, 3, 4, 5].flatMap((r, j) => Array.from({ length: Math.ceil(ROADS[r + 1].len / 14) + 1 }, (_, i, n = Math.ceil(ROADS[r + 1].len / 14) + 1) => ({ r: r + 1, dir: i % 2 ? 1 : -1, s: (i + rnd(i * 7 + j * 31) * .5) / n * ROADS[r + 1].len, k: (i * 3 + j) % CARS.length, v: 2.1, off: .25 }))),
  ...LAPS.flatMap((r, j) => { const n = [13, 13, 13, 13, 5, 4, 10, 8, 10, 12][j], l = ROADS[r].len; return Array.from({ length: n }, (_, i) => ({ r, dir: 1, s: (i + rnd(i + j * 17) * .5) / n * l, k: (i * 7 + j * 3) % CARS.length, v: j === 4 || j === 5 ? 1.6 : 2.4, off: 0 })); })];
// 車子互相讓：前面太近的地方有車就煞車等它走。要記得每台開到哪，所以是一步一步往前算，不是直接從時間換算
// shortcut: 兩兩互相比，一百多台一格不到 0.5 毫秒；車要是加到好幾百台，再改成分區塊找
const long = o => (o.id ? 1.1 : CARS[o.k][1] === 2 ? 1.3 : .74);
function drove(list, dt) {
  for (const o of list) { const l = ROADS[o.r], [x, y] = l.at(o.now), [a, b] = l.at(o.now + o.dir * .12), [p, q] = l.at(o.now - o.dir * .12), d = hypot(a - p, b - q) || 1; o.hx = (a - p) / d; o.hy = (b - q) / d; o.px = x - o.hy * o.off; o.py = y + o.hx * o.off; }
  list.forEach((o, i) => { let stop = false; for (let j = 0; j < list.length && !stop; j++) { const e = list[j]; if (e === o) continue; const dx = e.px - o.px, dy = e.py - o.py; if (abs(dx) > 3 || abs(dy) > 3) continue; const ahead = dx * o.hx + dy * o.hy, same = o.hx * e.hx + o.hy * e.hy, need = (long(o) + (abs(same) > .5 ? long(e) : .34)) / 2 + .22 + .3 * o.sp; if (ahead <= 0 || ahead > need || abs(dx * o.hy - dy * o.hx) > .36 || same < -.6) continue; const back = -dx * e.hx - dy * e.hy; stop = !(back > 0 && back < need && abs(dx * e.hy - dy * e.hx) < .36 && i < j); }   // 兩台都覺得對方在前面：排前面的先走
    o.wait = stop && o.sp < .05 ? o.wait + dt : 0; if (o.wait > 4) o.pass = 1.4; if (o.pass > 0) { o.pass -= dt; stop = false; } o.sp += max(-7 * dt, min(2.2 * dt, (stop ? 0 : o.v) - o.sp)); const n = ROADS[o.r].len; o.now = ((o.now + o.dir * o.sp * dt) % n + n) % n; });   // 塞住超過四秒就先放行，不會卡死
}
let since = null, moving = [];
function roads(t, own, ring, many) {
  const key = `${many}|${own}`; if (since === null || moving.key !== key) { moving = [...drive.filter(o => o.v && !(many && o.r === ring)), ...Array.from({ length: many }, (_, i) => ({ r: ring, dir: 1, s: i / many * ROADS[ring].len, v: 1.6, off: 0, id: own[i % own.length] }))].map(o => ({ ...o, now: ((o.s % ROADS[o.r].len) + ROADS[o.r].len) % ROADS[o.r].len, sp: o.v, wait: 0, pass: 0 })); moving.key = key; for (let i = 0; i < 80; i++) drove(moving, .1); }
  drove(moving, min(.12, max(0, t - (since ?? t)))); since = t; return moving;
}
function auto(c, at, z, l, o, t, tn) {
  const R_ = ROADS[o.r], [body, kind] = CARS[o.k], bus = kind === 2, len = bus ? 1.3 : .74, s = o.now, a = R_.at(s - o.dir * len / 2), b = R_.at(s + o.dir * len / 2), u = b[0] - a[0], v = b[1] - a[1], d = hypot(u, v) || 1, { off } = o, X = v / d * -off, Y = u / d * off, p = [a[0] + X, a[1] + Y], q = [b[0] + X, b[1] + Y], fade = R_.closed ? 1 : min(1, s / 1.6, (R_.len - s) / 1.6); if (fade <= 0) return; c.globalAlpha = fade;
  const [sx, sy] = at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); c.fillStyle = 'rgba(28,24,60,.2)'; c.beginPath(); c.ellipse(sx + 2 * z, sy, (bus ? 42 : 25) * z, (bus ? 15 : 10) * z, 0, 0, 7); c.fill(); const col1 = paint(body, tn), glass = tn === 'day' ? paint('#3F5478', tn) : '#FFE3A0', lamps = (o, h) => { if (z < .3) return; const e = o.dir > 0 ? 1 : 0, f = e ? '#FFF1B8' : '#E2483A'; for (const k of [-.62, .62]) quad(c, [o.X(e, k - .2), o.Y(e, k - .2, h), o.X(e, k + .2), o.Y(e, k + .2, h), o.X(e, k + .2), o.Y(e, k + .2, h + 2.4), o.X(e, k - .2), o.Y(e, k - .2, h + 2.4)], f); };
  if (bus) { const o1 = slab(c, at, z, p, q, .2, 3, [[0, 20], [1, 20]], col1, paint('#FFFFFF', tn), tn); if (z > .3) { o1.wall(.06, .94, 10, 17, glass); o1.wall(0, 1, 3, 5.4, paint('#FFFFFF', tn)); } if (o1.dir > 0) { o1.end(1, 20, col1); o1.end(1, 18, 'rgba(43,51,80,.55)'); o1.end(1, 8, col1); } else { o1.end(0, 20, col1); o1.end(0, 18, 'rgba(43,51,80,.4)'); o1.end(0, 9, col1); } lamps(o1, 3.4); }
  else { const o1 = slab(c, at, z, p, q, .17, 2.4, [[0, 6.4], [1, 5.6]], col1, col1, tn); o1.end(o1.dir > 0 ? 1 : 0, 6, col1); lamps(o1, 1.4); const r = slab(c, at, z, [p[0] + (q[0] - p[0]) * .16, p[1] + (q[1] - p[1]) * .16], [p[0] + (q[0] - p[0]) * .7, p[1] + (q[1] - p[1]) * .7], .145, 8.4, [[0, 1], [.22, 6.6, 1], [.7, 6.8], [1, .6, 1]], glass, paint(kind === 1 ? '#FFD23C' : body, tn), tn); if (kind === 1 && z > .4) { c.fillStyle = '#FFF6C8'; c.fillRect(sx - 4 * z, sy - 19 * z, 8 * z, 3.4 * z); } }
  if (tn !== 'day' && z > .2) { const [hx, hy] = at(...q); glow(c, hx, hy - 5 * z, 15 * z, '#FFE9A8', .75); const [tx, ty] = at(...p); glow(c, tx, ty - 5 * z, 8 * z, '#FF4A4A', .7); } c.globalAlpha = 1;
}

// 典藏賞的車：側面是一塊跟著路斜的平面，尾巴的特效沿著剛剛開過的路畫
function special(c, at, z, l, s, id, t, tn) {
  const a = l.at(s - .3), b = l.at(s + .3), d = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d, g = u - v > 0 ? 1 : -1, m = l.at(s), [X, Y] = at(...m), [X1, Y1] = at(m[0] + u, m[1] + v), [X2, Y2] = at(m[0] - v * g * .2, m[1] + u * g * .2), ex = (X1 - X) / 53.7, ey = (Y1 - Y) / 53.7;
  c.fillStyle = 'rgba(28,24,60,.2)'; c.beginPath(); c.ellipse(X, Y, 36 * z, 13 * z, 0, 0, 7); c.fill();
  CAR[id]({ c, z, t, tn, flip: ex < 0 ? -1 : 1, tail: k => at(...l.at(s - k)), side: (k, f) => { c.save(); c.transform(ex, ey, 0, z, X + (X2 - X) * k, Y + (Y2 - Y) * k); f(c); c.restore(); }, bill: (x, y, f) => { c.save(); c.translate(X + ex * x, Y + ey * x - y * z); c.scale(z, z); f(c); c.restore(); } });
}
// 商店和開獎用的小樣：車在一小段路上開、列車在橋上跑、車站和機場縮小放中間
const LATE = new Set(['lca01', 'lca07', 'lca10', 'lca12', 'ltr01', 'ltr05', 'ltr06', 'ltr10', 'ltr11', 'ltr12', 'lst09', 'lst10', 'lst11']);   // 會發光的，晚上才好看
export const rideTone = id => (LATE.has(id) ? 'night' : 'day');
export function ridePic(id, x, w, h, t, tn = rideTone(id), { bare, go = 0, zoom = 1 } = {}) {   // 動畫用的：bare 只畫車或車站、不畫天空和路；go 往前開多遠；zoom 放大幾倍
  const kind = rideOf(id), keep = [RIDE, clock], l = route([[-9, 0], [9, 0]]), of = (Z, cy) => (a, b) => [w / 2 + (a - b) * A * Z, cy + (a + b) * A / 2 * Z], lane = (at, half, f) => quad(x, [...at(-9, -half), ...at(9, -half), ...at(9, half), ...at(-9, half)], f); x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip(); const wide = max(w, min(h * 1.5, w * 1.9)) * zoom; if (!bare) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, tn === 'day' ? '#DDEFF9' : '#1E2150'); g.addColorStop(1, tn === 'day' ? '#C4E3B8' : '#33386E'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  const scene = (at, Z, side, drop, far = 1.62) => { for (let i = -6; i < 7; i++) { const s = i * 1.7 - (t * 1.6) % 1.7, n = i - floor(t * 1.6 / 1.7), v = floor(rnd(n * 3 + side + 40) * 6), [X, Y] = at(s + rnd(n + 60) * .7, side * (far + rnd(n * 7 + 20) * .8)); if (rnd(n * 5 + side + 9) > .24) put(x, sprite(`tree-${v}`, 74, 88, 30, 76, 2, tn, () => tree(v)), X, Y + drop * Z, Z * .92); } };   // 路邊的樹，往後退
  if (kind === 'car') { const Z = wide / (h > w ? 236 : 168), at = of(Z, h * (h > w ? .54 : .62)); if (!bare) { lane(at, .9, paint('#F5EEE1', tn)); lane(at, .76, paint('#A6A8BA', tn)); } if (!bare) for (let i = -8; i < 9; i++) { const o = i - (t * 1.6) % 1; quad(x, [...at(o, -.42), ...at(o + .45, -.42), ...at(o + .45, -.36), ...at(o, -.36)], paint('#F2EEF8', tn)); } if (!bare) scene(at, Z, -1, 0); special(x, at, Z, l, 9.1 + go, id, t, tn); if (!bare) scene(at, Z, 1, 0); }
  else if (TRAIN[id] || kind === 'hst') {
    const k = kind === 'hst' ? 'hsr' : kind, f = { metro: 'mrt', rail: 'steam', hsr: 'hsr' }[k], Z = wide / (kind === 'hst' ? 600 : 390), at = of(Z, h * (kind === 'hst' ? .68 : .6)), [H, half] = HIGH[k]; RIDE = { [kind]: id }; clock = t; const F = skin(k, f), step = F.l + F.gap, head = (kind === 'hst' ? 14 : h > w ? 10.2 : 11.2) + go, list = Array.from({ length: 6 }, (_, i) => ({ F, side: 1, lo: head - i * step - F.l, hi: head - i * step, front: i ? 0 : 1, back: i === 5 ? -1 : 0, i })), n = 14; if (k === 'rail') { lane(at, .6, paint('#CFC4B4', tn)); for (const q of [-.2, .2]) quad(x, [...at(-9, q - .03), ...at(9, q - .03), ...at(9, q + .03), ...at(-9, q + .03)], paint('#6F7486', tn)); }
    const woods = (side, far) => !bare && kind !== 'hst' && scene(at, Z, side, k === 'rail' ? 0 : H, k === 'rail' ? 1.5 : far); woods(-1, 3.5);
    for (let i = 0; i < n; i++) { const s0 = i * l.len / n, s1 = (i + 1) * l.len / n, a = l.at(s0), b = l.at(s1), hall = kind === 'hst' && i > 2 && i < 11; if (k !== 'rail') deck(x, at, Z, l, s0, s1, k, i, tn); if (hall) shed(x, at, Z, k, a, b, tn, 0, i % 2, [i - 3, 8, t]); for (const c of list) if (c.hi > s0 && c.lo < s1) slice(x, at, Z, l, c, s0, s1, 0, H, tn); if (hall) shed(x, at, Z, k, a, b, tn, 1, i % 2, [i - 3, 8, t]); } woods(1, 2);
  } else { const n = Object.keys(PART).filter(p => SETS[id + p]), both = n.length > 1, Z = w * zoom / (both ? 1060 : 590); for (const p of n.reverse()) { const [W, H, ox, oy, f] = SETS[id + p], X = w / 2 + (p === 'tower' ? -455 : both ? 70 : 0) * Z, Y = h * (h > w ? .62 : both ? .8 : .86); put(x, sprite(`set-${id + p}`, W, H, ox, oy, 2, tn, f), X, Y, Z); ALIVE[id + p]?.(x, X, Y, Z, t, tn); } }
  x.restore(); [RIDE, clock] = keep; if (clock < 0) cars = {};
}

// ---------- 飛機：滑行、起飛、繞整個鎮一圈、降落 ----------
const air = (x, y) => { const q = 1 / (U * S); return spot(AIR[0] + x * q, AIR[1] + y * q); }, RY = -6.6, TY = 2.45;
// [第幾秒, 在哪, 多高]
const FLY = [[0, air(-20, TY), 0], [3, air(-21.6, TY - 3), 0], [5, air(-20.6, RY), 0], [7, air(-19.6, RY), 0], [10.4, air(-6, RY), 0], [12, air(9, RY), 14], [14, air(32, RY - 1), 120], [17, spot(40, -28), 280], [21, spot(54, -6), 380], [25, spot(44, 18), 400], [30, spot(12, 26), 400], [35, spot(-22, 18), 390], [39, spot(-40, 0), 340], [43, spot(-40, -22), 220], [46.4, air(-38, RY), 90], [48.6, air(-17, RY), 3], [49.4, air(-9, RY), 0], [53, air(14, RY), 0], [55.4, air(20.6, RY), 0], [57.4, air(20.6, TY - 2), 0], [59, air(18, TY), 0], [68, air(-10, TY), 0], [72, air(-20, TY), 0]], DAY = 72;
const aloft = t => { t = ((t % DAY) + DAY) % DAY; let i = FLY.findLastIndex(f => t >= f[0]); i = min(i, FLY.length - 2); const g = j => FLY[max(0, min(FLY.length - 1, j))], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], k = (t - b[0]) / (c[0] - b[0]), w = c[0] - b[0], h = f => { const m0 = (f(c) - f(a)) / (c[0] - a[0] || 1) * w, m1 = (f(d) - f(b)) / (d[0] - b[0] || 1) * w; return (2 * k ** 3 - 3 * k * k + 1) * f(b) + (k ** 3 - 2 * k * k + k) * m0 + (3 * k * k - 2 * k ** 3) * f(c) + (k ** 3 - k * k) * m1; }; return [h(p => p[1][0]), h(p => p[1][1]), max(0, h(p => p[2]))]; };
const PLANES = [['#F6A034', '#7A3B9A'], ['#E878A6', '#F6B4C6']];
function plane(c, at, z, p, q, H, [tail, belly], tn, t, scale = 1) {
  const d = hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / d, uy = (q[1] - p[1]) / d, W = (a, b, h) => { const [X, Y] = at(p[0] + ux * a * scale - uy * b * scale, p[1] + uy * a * scale + ux * b * scale); return [X, Y - (H + h * scale) * z]; }, white = paint('#FFFFFF', tn), grey = paint('#D3DAE8', tn), sh = (...l) => { c.beginPath(); l.forEach(([a, b], i) => { const [X, Y] = at(p[0] + ux * a - uy * b + H * .004, p[1] + uy * a + ux * b + H * .004); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.fill(); };
  c.fillStyle = `rgba(24,20,60,${.2 - min(.1, H * .0003)})`; sh([2.2, 0], [1.2, .26], [-1.9, .2], [-1.9, -.2], [1.2, -.26]); sh([.6, .2], [-.5, 2.2], [-.9, 2.2], [-.5, .2]); sh([.6, -.2], [-.5, -2.2], [-.9, -2.2], [-.5, -.2]);
  const s = ux - uy > 0 ? 1 : -1, wing = (k, f) => quad(c, [...W(.62, .22 * k, 9), ...W(-.42, 2.15 * k, 15), ...W(-.82, 2.15 * k, 15), ...W(-.5, .22 * k, 9)], f), stab = k => quad(c, [...W(-1.5, .1 * k, 18), ...W(-1.95, .8 * k, 21), ...W(-2.15, .8 * k, 21), ...W(-2.0, .1 * k, 18)], grey);
  const engine = k => { const a = W(.18, 1.0 * k, 5), b = W(-.3, 1.0 * k, 5); c.strokeStyle = paint('#8E97AE', tn); c.lineWidth = 7.4 * z * scale; c.lineCap = 'round'; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }; engine(-s); wing(-s, grey); stab(-s);
  // 機身：一條很粗的圓頭線，上面亮、下面暗，再加窗戶
  const a = W(1.75, 0, 13), b = W(-1.5, 0, 14), e = W(-2.2, 0, 21); c.lineCap = 'round'; c.lineJoin = 'round'; for (const [w, f, dy] of [[25, grey, 1.6], [22, white, -1]]) { c.strokeStyle = f; c.lineWidth = w * z * scale; c.beginPath(); c.moveTo(a[0], a[1] + dy * z); c.lineTo(b[0], b[1] + dy * z); c.stroke(); } quad(c, [b[0], b[1] - 11 * z * scale, e[0], e[1] - 3 * z * scale, e[0], e[1] + 2 * z * scale, b[0], b[1] + 11 * z * scale], white);
  if (z * scale > .3) { c.strokeStyle = tn === 'day' ? paint('#4A6A92', tn) : '#FFE3A0'; c.lineWidth = 3 * z * scale; c.lineCap = 'butt'; c.setLineDash([3.4 * z * scale, 3.6 * z * scale]); const w0 = W(1.3, .2 * s, 15), w1 = W(-1.4, .2 * s, 15); c.beginPath(); c.moveTo(...w0); c.lineTo(...w1); c.stroke(); c.setLineDash([]); const n0 = W(1.86, .02 * s, 18), n1 = W(1.62, .12 * s, 19); c.lineWidth = 5 * z * scale; c.beginPath(); c.moveTo(...n0); c.lineTo(...n1); c.stroke(); }
  quad(c, [...W(-1.35, 0, 22), ...W(-2.0, 0, 50), ...W(-2.36, 0, 50), ...W(-2.16, 0, 20)], paint(tail, tn)); stab(s); wing(s, white); quad(c, [...W(-.27, 1.86 * s, 14.2), ...W(-.42, 2.15 * s, 15), ...W(-.82, 2.15 * s, 15), ...W(-.75, 1.86 * s, 14.2)], paint(tail, tn)); engine(s);
  if (tn !== 'day' && floor(t * 2) % 2) { glow(c, ...W(-.6, 2.15 * s, 16), 10 * z, '#FF5A5A', .9); glow(c, ...W(-.6, -2.15 * s, 16), 10 * z, '#7AFF9A', .9); }
}
// 渡輪：在海峽裡繞圈
const FERRY = [[24.6, -12.8, 4.2, 1.9], [54, 4, 2.8, 4.4]].map(([c, r, w, h]) => route(Array.from({ length: 28 }, (_, i) => spot(c + cos(i / 28 * PI * 2) * w, r + sin(i / 28 * PI * 2) * h)), 1));
function ferry(c, at, z, s, k, tn, t) { const l = FERRY[k], a = l.at(s - 1), b = l.at(s + 1), bob = sin(t * 1.6 + k) * 1.4; for (let i = 0; i < 4; i++) { const p = at(...l.at(s - 1.2 - i * .7)); c.fillStyle = `rgba(255,255,255,${.5 - i * .11})`; c.beginPath(); c.ellipse(p[0], p[1], (12 + i * 5) * z, (4 + i * 1.6) * z, 0, 0, 7); c.fill(); } const h = slab(c, at, z, a, b, .42, bob, [[0, 11], [.8, 10], [1, 14]], paint(k ? '#3F6FA8' : '#E2574C', tn), paint('#F6E7CF', tn), tn); h.wall(0, 1, 7, 10, paint('#FFFFFF', tn)); const m = (p, q) => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * q]; const r = slab(c, at, z, m(.12, .12), m(.7, .7), .3, 11 + bob, [[0, 13], [1, 13]], paint('#FFFFFF', tn), paint('#E4E7EF', tn), tn); r.wall(.05, .95, 4, 9, tn === 'day' ? paint('#5F9AC4', tn) : '#FFE3A0'); slab(c, at, z, m(.24, .24), m(.38, .38), .14, 24 + bob, [[0, 11], [1, 11]], paint('#F6A034', tn), paint('#33304A', tn), tn); }

// 校門口那座拱會蓋到路：車在拱底下的時候排前面一點
const under = ([x, y]) => (y > 10 * U && y < 10 * U + 2 && abs(x - U - 1) < .6 ? 11 * U + 2.05 : x + y + .3);
// 這一秒路上、海上、天上有什麼：[{x, y, d, wide, run}]
export function traffic(t) {
  const out = [], own = RIDE.cars || [], ring = LAPS[4], many = own.length * (own.length < 5 ? 3 : own.length < 9 ? 2 : 1);   // 典藏賞的車在校園環線一直繞：車少就多跑幾台，一直都看得到
  const jam = roads(t, own, ring, many); for (const o of jam) if (o.id) { const l = ROADS[ring], s = o.now, m = l.at(s); out.push({ x: m[0], y: m[1], d: under(m), wide: 260, run: (c, at, z, tt, tn) => { special(c, at, z, l, s, o.id, tt, tn); const [X, Y] = at(...m); return { hub: 'ride', id: o.id, box: [X - 34 * z, Y - 40 * z, X + 34 * z, Y + 8 * z] }; } }); }
  for (const o of [...jam.filter(o => !o.id), ...drive.filter(o => !o.v)]) { const l = ROADS[o.r]; o.now ??= o.s; const m = l.at(o.now), [x, y] = m; out.push({ x, y, d: o.r === ring ? under(m) : x + y + .3, run: (c, at, z, tt, tn) => void auto(c, at, z, l, o, tt, tn) }); }
  for (const k of [0, 1]) { const s = t * .9 * (k ? -1 : 1), [x, y] = FERRY[k].at(s); out.push({ x, y, d: x + y, run: (c, at, z, tt, tn) => void ferry(c, at, z, s, k, tn, tt) }); }
  PLANES.forEach((liv, k) => { const T = t + k * DAY / 2, p = aloft(T), q = aloft(T + .25), up = p[2]; let dir = q; if (hypot(q[0] - p[0], q[1] - p[1]) < .05) dir = [p[0] + 1, p[1] - 1]; out.push({ x: p[0], y: p[1], d: up > 20 ? 1e5 + k : p[0] + p[1], wide: 260 + up, run: (c, at, z, tt, tn) => void plane(c, at, z, p, dir, up, liv, tn, tt, 1 + up / 900) }); });
  for (const [i, a] of [-9, -3, 3, 9].entries()) { const [x, y] = air(a, 5.4); out.push({ x, y, d: x + y, wide: 200, run: (c, at, z, tt, tn) => void plane(c, at, z, [x, y], [x - 1, y - 1], 0, [['#4C86D9'], ['#3BA776'], ['#E2574C'], ['#9B6BD8']][i], tn, tt, .86) }); }
  return out;
}
// 廣場上擺的東西：[代號（lamp 路燈、數字是樹、其他是商店裡的裝飾）, a, b]
export const PLAZA = [...TOWNLY.filter(([id]) => !SETS[id]), ...[['lamp', -12, -6.4], ['lamp', 2.4, -6.4], ['lamp', 12, -6.4], ['lamp', -12, 6.8], ['lamp', -1.6, 6.8], ['lamp', 12, 6.8], [0, -11.8, -3.6], [1, -11.8, -.4], [0, 11.8, 3], [1, 9.2, 6], [0, 6.4, 6.6], ['benchl', 3, -4.9], ['benchl', 11.4, -4.9], ['flowc', -8.6, -3.6], ['vendm', -5.6, -.6], ['phone', -9.6, -.6], ['swanb', 7.2, -2.9]].map(([id, a, b]) => [id, ...hub(a, b)])];
export const SAY = { air: '松果國際機場：每一分多鐘就有一班飛機繞整個鎮一圈再回來。', rail: '松果車站：環島鐵路，區間車、自強號和一台冒煙的蒸汽火車輪流繞。', hsr: '高鐵松果站：從山裡鑽出來，停一下，再鑽進另一座山。', metro: '捷運環狀線：繞校園一圈，四個站。', isle: '台灣與離島模型園區：照真的形狀和位置擺，中間還空著的是中央山脈。', city: '松果新城：大型建築和小房子都能蓋。跟校園一樣，長按就能拖過來。', core: '新城的圓環：鐘塔走的是現在的時間，車子會從四條大道繞過去。', gate: '中央大學正門：左邊是松果大道，往前開出去就是環狀公路。', back: '後門宵夜街：鹹酥雞、珍奶、滷味、蛋餅。練完再說。', side: '側門：東邊往模型園區，南邊往車站，北邊往機場。', port: '松果港：對面就是小琉球。碼頭邊的空地，建築和裝飾都能放。', lulin: '鹿林星城：天文台後面的城，抬頭就是星星。空地跟新城一樣，長按就能把東西拖過來。' };
