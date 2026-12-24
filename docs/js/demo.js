// 動作示範：同一隻松鼠，用骨架擺姿勢，在兩個姿勢之間來回。座標是 104×76 的小畫布，y=70 是地板。
import { C, mix, Pix } from './sprite.js';

export const SIZE = { w: 104, h: 76 };
const FLOOR = 70, TORSO = 18, UP = 10.5, FORE = 10, THIGH = 13, SHANK = 13;
const rad = d => d * Math.PI / 180, go = ([x, y], a, l) => [x + Math.cos(rad(a)) * l, y - Math.sin(rad(a)) * l];
// 兩節骨頭：已知兩端，算中間的關節；s 決定往哪邊彎，伸不到就把末端拉回來
function ik(p, q, a, b, s) {
  const dx = q[0] - p[0], dy = q[1] - p[1], far = Math.hypot(dx, dy) || .01, d = Math.min(far, a + b - .05), ux = dx / far, uy = dy / far;
  const k = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - k * k));
  return [[p[0] + ux * k - s * uy * h, p[1] + uy * k + s * ux * h], [p[0] + ux * d, p[1] + uy * d]];
}

// ---------- 姿勢 ----------
// 側面（朝右）：h 骨盆；t 軀幹角度（90 直立、0 朝右趴、180 朝左躺）；n 臉朝的角度
//   l/l2 近／遠腳：[腳踝x, y, 彎的方向]；L/L2 同樣的腳改用角度 [大腿, 小腿]；f 腳掌角度
//   a/a2 手：[x, y, 彎的方向]；r/r2 相對肩膀的手；A/A2 用角度 [上臂, 前臂]；tail 尾巴：0 翹著、1 墊在背下、2 垂下
// 正面：y 身體高低；A 手臂角度 [上臂, 前臂]（右邊，左邊鏡射）；p 手的位置 [離中線, y]；L 腿角度；sit 坐著；lean 前傾；side 側彎
const lie = { t: 180, n: 90, tail: 2 }, stand = { h: [46, 43], t: 90, l: [46, 68, -1], f: 0 };
const POSES = {
  bench: { a: { h: [58, 47], ...lie, l: [72, 68, -1], a: [40, 24, 1] }, b: { h: [58, 47], ...lie, l: [72, 68, -1], a: [42, 40, 1] }, g: [['bench', 26, 62, 52], ['plate', 'hand', 8]] },
  dbbench: { like: 'bench', g: [['bench', 26, 62, 52], ['db', 'hand']] },
  incline: { a: { h: [54, 55], t: 135, n: 45, tail: 2, l: [70, 68, -1], a: [47, 21, 1] }, b: { h: [54, 55], t: 135, n: 45, tail: 2, l: [70, 68, -1], a: [50, 37, 1] }, g: [['pad', 51, 62, 32, 43], ['pad', 48, 62, 62, 62], ['db', 'hand']] },
  chestpress: { a: { h: [38, 54], t: 95, l: [56, 68, -1], a: [46, 38, 1] }, b: { h: [38, 54], t: 95, l: [56, 68, -1], a: [56, 37, 1] }, g: [['pad', 31, 58, 28, 30], ['pad', 30, 62, 48, 62], ['grip', 'hand'], ['line', 'hand', 84, 40], ['stack', 86]], up: 1 },
  incbb: { like: 'incline', g: [['pad', 51, 62, 32, 43], ['pad', 48, 62, 62, 62], ['plate', 'hand', 8]] },
  incm: { a: { h: [40, 55], t: 118, n: 36, tail: 2, l: [58, 68, -1], a: [44, 35, 1] }, b: { h: [40, 55], t: 118, n: 36, tail: 2, l: [58, 68, -1], a: [54, 24, 1] }, g: [['pad', 34, 60, 23, 36], ['pad', 32, 63, 50, 63], ['grip', 'hand'], ['line', 'hand', 84, 44], ['stack', 86]], up: 1 },
  dip: { a: { h: [44, 44], t: 88, L: [262, 205], a: [50, 44, -1] }, b: { h: [38, 52], t: 68, L: [262, 205], a: [50, 44, -1] }, g: [['post', 50, 46, 70], ['grip', 'hand']] },
  pushup: { a: { h: [40, 54], t: 25, n: -20, l: [18, 66, 1], f: -60, a: [59, 68, -1] }, b: { h: [43, 62], t: 8, n: -30, l: [18, 66, 1], f: -60, a: [61, 68, -1] }, g: [] },
  dbfly: { v: 'f', top: 1, a: { p: [28, 29] }, b: { p: [2.5, 34] }, g: [['lying'], ['db', 'hand']], up: 1 },
  flym: { v: 'f', a: { p: [27, 28], sit: 1 }, b: { p: [2.5, 34], sit: 1 }, g: [['seat'], ['grip', 'hand']], up: 1 },
  cablefly: { v: 'f', a: { p: [27, 24] }, b: { p: [2.5, 36] }, g: [['line2', 14], ['grip', 'hand']], up: 1 },
  lowfly: { v: 'f', a: { p: [26, 44] }, b: { p: [2.5, 25] }, g: [['line2', 66], ['grip', 'hand']], up: 1 },
  ohp: { v: 'f', a: { A: [-20, 95] }, b: { A: [62, 84] }, g: [['bar', 'hand']], up: 1 },
  dbohp: { v: 'f', a: { A: [-12, 92], sit: 1 }, b: { A: [70, 88], sit: 1 }, g: [['seat'], ['db', 'hand']], up: 1 },
  shoulderm: { like: 'dbohp', g: [['seat'], ['grip', 'hand']] },
  lateral: { v: 'f', a: { A: [-80, -84] }, b: { A: [0, 4] }, g: [['db', 'hand']], up: 1 },
  cablelat: { v: 'f', a: { A: [-80, -84] }, b: { A: [0, 4] }, g: [['line2', 66], ['grip', 'hand']], up: 1 },
  facepull: { a: { ...stand, a: [66, 22, -1] }, b: { ...stand, t: 94, a: [53, 18, -1] }, g: [['line', 'hand', 90, 20], ['stack', 92], ['grip', 'hand']], up: 1 },
  rearfly: { v: 'f', a: { A: [-78, -92], lean: 1 }, b: { A: [6, 2], lean: 1 }, g: [['db', 'hand']], up: 1 },
  rearm: { v: 'f', a: { p: [3, 31], sit: 1 }, b: { p: [28, 29], sit: 1 }, g: [['seat'], ['grip', 'hand']], up: 1 },
  cablerear: { v: 'f', a: { p: [2.5, 28] }, b: { p: [28, 28] }, g: [['line2', 28], ['grip', 'hand']], up: 1 },
  shrug: { v: 'f', a: { p: [15, 51] }, b: { p: [15, 46] }, g: [['db', 'hand']], up: 1 },
  smithshrug: { v: 'f', a: { p: [15, 51] }, b: { p: [15, 46] }, g: [['bar', 'hand']], up: 1 },
  closepull: { v: 'f', a: { p: [5, 6], sit: 1 }, b: { p: [5, 31], sit: 1 }, g: [['cable'], ['seat'], ['grip', 'hand']], up: 1 },
  latpull: { v: 'f', a: { A: [62, 80], sit: 1 }, b: { A: [-38, 72], sit: 1 }, g: [['cable'], ['seat'], ['wide', 'hand']], up: 1 },
  pullup: { v: 'f', a: { q: [15, 14], y: 6, tuck: 1 }, b: { q: [15, 14], y: -6, tuck: 1 }, g: [['fixbar', 14]], up: 1 },
  asspull: { v: 'f', a: { q: [15, 14], y: 6, kneel: 1 }, b: { q: [15, 14], y: -6, kneel: 1 }, g: [['fixbar', 14], ['knee']], up: 1 },
  straight: { a: { ...stand, t: 78, A: [28, 28] }, b: { ...stand, t: 80, A: [-72, -72] }, g: [['line', 'hand', 90, 6], ['stack', 92], ['grip', 'hand']], up: 1 },
  row: { a: { h: [34, 58], t: 84, l: [58, 63, -1], f: 60, a: [54, 45, 1] }, b: { h: [34, 58], t: 92, l: [58, 63, -1], f: 60, a: [40, 47, 1] }, g: [['pad', 24, 65, 42, 65], ['line', 'hand', 84, 48], ['stack', 86], ['grip', 'hand'], ['post', 63, 58, 70]], up: 1 },
  bbrow: { a: { h: [38, 48], t: 28, n: 0, l: [46, 68, -1], a: [55, 60, 1] }, b: { h: [38, 48], t: 28, n: 0, l: [46, 68, -1], a: [47, 49, 1] }, g: [['plate', 'hand', 8]], up: 1 },
  tbar: { like: 'bbrow', g: [['post', 78, 62, 70], ['line', 'hand', 78, 66], ['plate', 'hand', 8]] },
  invrow: { a: { h: [50, 58], t: 158, n: 80, tail: 2, l: [74, 68, 1], f: 60, a: [32, 32, 1] }, b: { h: [50, 50], t: 158, n: 80, tail: 2, l: [74, 68, 1], f: 60, a: [32, 32, 1] }, g: [['rail', 32, 32]], up: 1 },
  dbrow: { a: { h: [36, 46], t: 12, n: -8, l: [32, 68, -1], L2: [-88, 178], a: [53, 63, 1], a2: [60, 57, -1] }, b: { h: [36, 46], t: 12, n: -8, l: [32, 68, -1], L2: [-88, 178], a: [43, 47, 1], a2: [60, 57, -1] }, g: [['bench', 26, 70, 61], ['db', 'hand']], up: 1 },
  squat: { a: { ...stand, r: [1, 3, 1] }, b: { h: [35, 58], t: 56, n: 0, l: [46, 68, -1], r: [1, 3, 1] }, g: [['plate', 'back', 7.5]] },
  goblet: { a: { ...stand, r: [7, 6, 1] }, b: { h: [36, 59], t: 68, n: 0, l: [46, 68, -1], r: [7, 6, 1] }, g: [['db', 'hand']] },
  bwsquat: { a: { ...stand, A: [-85, -80] }, b: { h: [35, 58], t: 58, n: 0, l: [46, 68, -1], A: [2, 6] }, g: [] },
  legpress: { a: { h: [36, 60], t: 148, n: 50, tail: 2, l: [56, 45, -1], f: 125, r: [10, 13, 1] }, b: { h: [36, 60], t: 148, n: 50, tail: 2, l: [48, 52, -1], f: 125, r: [10, 13, 1] }, g: [['pad', 32, 66, 14, 54], ['pad', 30, 67, 44, 67], ['rail2', 47, 53, 90, 15], ['sled', 'foot']] },
  hack: { a: { h: [44, 44], t: 104, n: 8, l: [54, 66, -1], r: [4, 4, 1] }, b: { h: [38, 57], t: 104, n: 8, l: [54, 66, -1], r: [4, 4, 1] }, g: [['pad', 34, 64, 26, 20], ['post', 58, 66, 70]] },
  bss: { a: { h: [46, 45], t: 84, l: [54, 68, -1], l2: [27, 53, -1], f2: 180, A: [-88, -86] }, b: { h: [44, 56], t: 74, n: 0, l: [54, 68, -1], l2: [27, 53, -1], f2: 180, A: [-88, -86] }, g: [['bench', 14, 32, 56], ['db', 'hand']] },
  lunge: { a: { h: [44, 45], t: 90, l: [56, 68, -1], l2: [32, 66, -1], f2: -40, r: [3, 18, 1] }, b: { h: [44, 56], t: 88, l: [56, 68, -1], l2: [28, 66, -1], f2: -50, r: [3, 18, 1] }, g: [] },
  deadlift: { a: { h: [36, 53], t: 32, n: 0, l: [46, 68, -1], a: [50, 60, 1] }, b: { ...stand, a: [49, 45, 1] }, g: [['plate', 'hand', 9]], up: 1 },
  rdl: { a: { ...stand, a: [49, 45, 1] }, b: { h: [36, 46], t: 16, n: -30, l: [46, 68, -1], a: [51, 58, 1] }, g: [['plate', 'hand', 8]] },
  dbrdl: { like: 'rdl', g: [['db', 'hand']] },
  backext: { a: { h: [50, 44], t: -48, n: -110, L: [222, 222], r: [-4, 9, 1], f: -40 }, b: { h: [50, 44], t: 42, n: -20, L: [222, 222], r: [-2, 9, 1], f: -40 }, g: [['pad', 50, 52, 42, 60], ['post', 48, 56, 70], ['post', 32, 66, 70]], up: 1 },
  bridge: { a: { h: [50, 60], t: 180, n: 90, tail: 1, l: [66, 68, -1], A: [-25, 4] }, b: { h: [49, 49], t: 214, n: 96, tail: 1, l: [66, 68, -1], A: [-25, 4] }, g: [], up: 1 },
  hipthrust: { a: { h: [50, 62], t: 158, n: 70, tail: 2, l: [68, 68, -1], a: [54, 55, 1] }, b: { h: [49, 51], t: 180, n: 80, tail: 2, l: [68, 68, -1], a: [52, 44, 1] }, g: [['bench', 20, 38, 57], ['plate', 'hand', 7]], up: 1 },
  kickback: { a: { h: [44, 42.4], t: 78, l: [44, 68, -1], L2: [-84, -92], a: [62, 40, 1] }, b: { h: [44, 42.4], t: 66, l: [44, 68, -1], L2: [-146, -150], a: [62, 40, 1] }, g: [['post', 66, 34, 70]], up: 1 },
  legext: { a: { h: [38, 52], t: 98, L: [0, -88], r: [2, 17, 1] }, b: { h: [38, 52], t: 98, L: [0, -6], r: [2, 17, 1] }, g: [['pad', 31, 56, 27, 28], ['pad', 30, 60, 50, 60], ['roll', 'foot'], ['post', 40, 62, 70]], up: 1 },
  legcurl: { a: { h: [48, 47], t: 0, n: -30, tail: 0, L: [180, 180], a: [74, 56, 1], f: -90 }, b: { h: [48, 47], t: 0, n: -30, tail: 0, L: [180, 84], a: [74, 56, 1], f: 180 }, g: [['bench', 40, 78, 53], ['roll', 'foot']], up: 1 },
  abduct: { v: 'f', a: { A: [-60, -70], sit: 1, knee: 3 }, b: { A: [-60, -70], sit: 1, knee: 13 }, g: [['seat'], ['pads']], up: 1 },
  calf: { a: { ...stand, A: [-88, -88] }, b: { h: [46, 38], t: 90, l: [46, 63, -1], f: -45, A: [-88, -88] }, g: [['db', 'hand']], up: 1 },
  curl: { a: { ...stand, A: [-88, -84] }, b: { ...stand, A: [-84, 58] }, g: [['db', 'hand']], up: 1 },
  bbcurl: { like: 'curl', g: [['plate', 'hand', 7]] },
  incurl: { a: { h: [54, 55], t: 128, n: 40, tail: 2, l: [70, 68, -1], A: [-100, -94] }, b: { h: [54, 55], t: 128, n: 40, tail: 2, l: [70, 68, -1], A: [-98, 48] }, g: [['pad', 51, 62, 32, 40], ['pad', 48, 62, 62, 62], ['db', 'hand']], up: 1 },
  preacher: { a: { h: [38, 54], t: 78, n: 0, l: [54, 68, -1], A: [-44, -38] }, b: { h: [38, 54], t: 78, n: 0, l: [54, 68, -1], A: [-44, 76] }, g: [['pad', 30, 62, 48, 62], ['pad', 46, 42, 58, 54], ['post', 54, 54, 70], ['db', 'hand']], up: 1 },
  wrist: { a: { h: [38, 54], t: 70, n: -14, l: [56, 68, -1], A: [-74, -26] }, b: { h: [38, 54], t: 70, n: -14, l: [56, 68, -1], A: [-74, 26] }, g: [['pad', 28, 62, 48, 62], ['db', 'hand']], up: 1 },
  cablecurl: { like: 'curl', g: [['line', 'hand', 90, 66], ['stack', 92], ['grip', 'hand']] },
  curlm: { a: { h: [36, 54], t: 84, l: [52, 68, -1], A: [-45, -40] }, b: { h: [36, 54], t: 84, l: [52, 68, -1], A: [-45, 78] }, g: [['pad', 28, 62, 46, 62], ['pad', 46, 47, 55, 56], ['post', 50, 54, 70], ['grip', 'hand']], up: 1 },
  pushdown: { a: { ...stand, t: 84, A: [-96, 32] }, b: { ...stand, t: 84, A: [-96, -76] }, g: [['line', 'hand', 71, 6], ['stack', 70], ['grip', 'hand']], up: 1 },
  ohext: { a: { ...stand, A: [84, 212] }, b: { ...stand, A: [84, 92] }, g: [['db', 'hand']], up: 1 },
  hang: { a: { h: [48, 44], t: 90, L: [-88, -106], a: [48, 6, 1] }, b: { h: [47, 44], t: 94, L: [4, -14], a: [48, 6, 1] }, g: [['rail', 48, 6]], up: 1 },
  crunch: { a: { h: [54, 60], t: 180, n: 90, tail: 1, l: [70, 68, -1], r: [5, -5, 1] }, b: { h: [54, 60], t: 150, n: 42, tail: 1, l: [70, 68, -1], r: [7, 0, 1] }, g: [], up: 1 },
  plank: { a: { h: [42.5, 60], t: 11, n: -30, l: [18, 66, 1], f: -60, A: [-88, 0] }, b: { h: [42.5, 60.6], t: 10, n: -30, l: [18, 66, 1], f: -60, A: [-88, 0] }, g: [], hold: 1 },
  kneeraise: { a: { h: [48, 44], t: 90, L: [-88, -106], a: [48, 6, 1] }, b: { h: [47, 43], t: 96, L: [18, -98], a: [48, 6, 1] }, g: [['rail', 48, 6]], up: 1 },
  benchleg: { a: { h: [44, 54], t: 112, n: 20, L: [-14, -20], A: [-110, -84] }, b: { h: [44, 54], t: 100, n: 10, L: [40, -14], A: [-104, -80] }, g: [['bench', 28, 52, 60]], up: 1 },
  vup: { a: { h: [52, 64], t: 176, n: 90, tail: 1, L: [6, 4], A: [168, 172] }, b: { h: [52, 64], t: 130, n: 40, tail: 1, L: [52, 50], A: [40, 36] }, g: [], up: 1 },
  cablecrunch: { a: { h: [44, 56], t: 78, n: -10, L: [-88, 180], r: [7, -4, -1] }, b: { h: [42, 57], t: 22, n: -70, L: [-84, 180], r: [7, 3, -1] }, g: [['line', 'hand', 77, 6], ['stack', 76]], up: 1 },
  abm: { a: { h: [38, 54], t: 100, l: [54, 68, -1], r: [8, 4, -1] }, b: { h: [38, 54], t: 52, n: -30, l: [54, 68, -1], r: [8, 5, -1] }, g: [['pad', 30, 62, 48, 62], ['pad', 29, 58, 27, 40], ['grip', 'hand']], up: 1 },
  // 有氧：用時間直接算姿勢
  tread: { c: t => { const s = Math.sin(t * 6), k = Math.cos(t * 6); return { h: [48, 41 - Math.abs(k)], t: 84, L: [-90 + 30 * s, -96 + 30 * s - 26 * Math.max(0, k)], L2: [-90 - 30 * s, -96 - 30 * s - 26 * Math.max(0, -k)], A: [-96 - 32 * s, -20 - 32 * s], A2: [-96 + 32 * s, -20 + 32 * s] }; }, g: [['belt'], ['post', 78, 34, 68]] },
  bike: { c: t => { const a = t * 5, k = [52, 58], f = b => [k[0] + Math.cos(b) * 5, k[1] + Math.sin(b) * 5, -1]; return { h: [40, 40], t: 62, n: 0, l: f(a), l2: f(a + Math.PI), a: [66, 34, 1] }; }, g: [['post', 38, 46, 68], ['pad', 35, 47, 44, 47], ['wheel', 72, 60, 8], ['post', 66, 36, 60], ['ring', 52, 58, 5]] },
  ellip: { c: t => { const a = t * 4.4, f = b => [48 + Math.cos(b) * 9, 65 + Math.sin(b) * 3, -1], s = Math.cos(a); return { h: [46, 41], t: 86, l: f(a), l2: f(a + Math.PI), a: [62 - s * 5, 34, 1], a2: [62 + s * 5, 34, 1] }; }, g: [['wheel', 78, 60, 8], ['post', 64, 26, 66]] },
  rower: { c: t => { const k = (1 - Math.cos(t * 3)) / 2; return { h: [48 - 14 * k, 58], t: 62 + 38 * k, n: 0, l: [64, 60, -1], f: 60, a: [66 - 26 * k, 44 + 2 * k, 1] }; }, g: [['pad', 24, 65, 60, 65], ['line', 'hand', 82, 52], ['wheel', 84, 56, 9], ['grip', 'hand']] },
  stair: { c: t => { const k = (1 - Math.cos(t * 4)) / 2; return { h: [44, 40], t: 82, l: [50 + 3 * k, 56 + 10 * k, -1], l2: [53 - 3 * k, 66 - 10 * k, -1], a: [64, 36, 1] }; }, g: [['steps'], ['post', 66, 34, 68]] },
  // 徒手、暖身、伸展
  jack: { v: 'f', a: { A: [-78, -84], L: [-86, -90] }, b: { A: [58, 74], L: [-62, -72], y: -3 }, g: [], up: 1, sec: 1.3 },
  climber: { a: { h: [40, 52], t: 24, n: -10, l: [18, 66, 1], l2: [50, 60, -1], f: -60, f2: -60, a: [59, 68, -1], a2: [59, 68, -1] }, b: { h: [40, 52], t: 24, n: -10, l: [50, 60, -1], l2: [18, 66, 1], f: -60, f2: -60, a: [59, 68, -1], a2: [59, 68, -1] }, g: [], up: 1, sec: 1.4 },
  armcircle: { v: 'f', c: t => { const s = Math.sin(t * 5) * 16, k = Math.cos(t * 5) * 5; return { A: [s + k, s + k] }; }, g: [] },
  catcow: { a: { h: [40, 54], t: 10, n: 24, L: [-90, 180], a: [57, 68, 1], arch: 5 }, b: { h: [40, 54], t: 10, n: -78, L: [-90, 180], a: [57, 68, 1], arch: -5 }, g: [], sec: 5 },
  birddog: { a: { h: [40, 54], t: 8, n: -40, L: [-90, 180], L2: [-90, 180], a: [57, 68, 1], a2: [57, 68, 1] }, b: { h: [40, 54], t: 8, n: -40, L: [176, 176], L2: [-90, 180], a: [57, 68, 1], A2: [8, 8], f: -90 }, g: [], up: 1, sec: 5 },
  child: { a: { h: [34, 56], t: -16, n: -106, L: [-40, 180], f: 180, a: [73, 68, 1] }, b: { h: [33.4, 56.6], t: -17, n: -107, L: [-40, 180], f: 180, a: [73, 68, 1] }, g: [], hold: 1 },
  downdog: { a: { h: [44, 45], t: -38, n: -118, l: [34, 67, 1], a: [74, 68, 1] }, b: { h: [43.4, 44], t: -40, n: -120, l: [34, 67, 1], a: [74, 68, 1] }, g: [], hold: 1 },
  cobra: { a: { h: [42, 64], t: 48, n: 10, L: [180, 180], f: 180, a: [58, 68, 1] }, b: { h: [42, 64], t: 51, n: 14, L: [180, 180], f: 180, a: [58, 68, 1] }, g: [], hold: 1 },
  hipflex: { a: { h: [46, 53], t: 92, l: [60, 68, -1], L2: [-118, 182], r: [7, 17, 1] }, b: { h: [47, 54], t: 94, l: [60, 68, -1], L2: [-120, 182], r: [7, 17, 1] }, g: [], hold: 1 },
  hamstring: { a: { h: [36, 63], t: 44, n: -34, L: [-2, -2], f: 80, a: [60, 60, 1] }, b: { h: [36, 63], t: 40, n: -36, L: [-2, -2], f: 80, a: [61, 60, 1] }, g: [], hold: 1 },
  quad: { a: { ...stand, L: [-92, 82], l2: [46, 68, -1], A: [-112, -124], f: 180 }, b: { ...stand, L: [-94, 80], l2: [46, 68, -1], A: [-113, -125], f: 180 }, g: [], hold: 1 },
  chestopen: { v: 'f', a: { A: [0, 88] }, b: { A: [4, 92] }, g: [['doors']], hold: 1 },
  sidebend: { v: 'f', c: t => ({ A: [80, 96], side: Math.sin(t * 1.2) }), g: [] },
};
for (const p of Object.values(POSES)) if (p.like) { const q = POSES[p.like]; p.a = q.a; p.b = q.b; p.up = q.up; p.v = q.v; }

const lerp = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + ((b?.[i] ?? v) - v) * k) : typeof a === 'number' ? a + ((b ?? a) - a) * k : a);
const blend = (a, b, k) => { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[key], y = b[key]; o[key] = x === undefined ? y : lerp(x, y, k); } return o; };
const ease = x => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;
// 一下幾秒：用力 1 秒、放回 2 秒，中間停一下
export const repSec = m => POSES[m]?.sec || 3.4;
function phase(p, t) {
  if (p.hold) return (1 - Math.cos(t * 1.8)) / 2;
  const T = p.sec || 3.4, x = (t % T) / T, a = p.up ? .32 : .5, b = p.up ? .42 : .56, c = p.up ? .94 : .9;   // 去 → 停 → 回
  return x < a ? ease(x / a) : x < b ? 1 : 1 - ease((x - b) / (c - b));
}

// ---------- 畫 ----------
const mid = (a, b, k = .5) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const ear = (at, a, tip, b, low = 5, high = 13) => `M${at(a, 5.6)}Q${at((a + tip) / 2 - .4, (5.6 + high) / 2 + 1.4)} ${at(tip, high)}Q${at((b + tip) / 2 + (b > a ? 1.4 : -1.4), (low + high) / 2)} ${at(b, low)}Z`;
function side(p, g, back, P, front) {
  const h = p.h, s = go(h, p.t, TORSO), fwd = p.t - 90, n = p.n ?? fwd * .5, pt = { hand: null, foot: null, back: go(go(h, p.t, TORSO + .5), fwd, -4.5) };
  const leg = (l, L) => { if (L) { const k = go(h, L[0], THIGH); return [k, go(k, L[1], SHANK)]; } return ik(h, l, THIGH, SHANK, l[2]); };
  const arm = (a, r, A) => { if (A) { const e = go(s, A[0], UP); return [e, go(e, A[1], FORE)]; } const q = a || [s[0] + r[0], s[1] + r[1], r[2]]; return ik(s, q, UP, FORE, q[2]); };
  const th = 3.7 + 1.5 * g.legs, sh = 2.7 + .9 * g.legs, up = 2.5 + 1.3 * g.arms, fo = 2.1 + .8 * g.arms, body = 5.2 + 1.4 * (g.chest + g.back) / 2, far = mix(C.fur, C.furD, .75);
  // 尾巴
  const tails = [[[-5, 1, 4], [-12, 0, 5.5], [-17, -7, 6.5], [-17, -16, 6.5], [-12, -22, 4.5]], [[0, 9, 2.6], [-9, 9, 3], [-19, 9, 3], [-29, 9, 3]], [[1, 6, 3.5], [3, 11, 4.5], [8, 16, 4.5], [14, 18, 3.5]]][Math.round(p.tail || 0)], ty = (y, r) => (p.tail === 1 ? FLOOR - r : Math.min(FLOOR - r, h[1] + y));
  for (const [k, col] of [[1, C.furD], [.42, C.fur]]) { const same = back.part; for (let i = 0; i < tails.length - 1; i++) { const [x, y, r] = tails[i], [u, v, q] = tails[i + 1]; back.part = same; back.limb(h[0] + x, ty(y, r), r * k, h[0] + u, ty(v, q), q * k, col); } }
  const legs = (Q, [k, f], col, foot) => { Q.limb(...h, th, ...k, sh + .5, col); Q.limb(...k, sh + .3, ...f, sh - .5, col); const toe = go(f, foot, 4.5); Q.limb(...f, 2.1, ...toe, 1.8, C.white); };
  const l1 = leg(p.l, p.L), l2 = p.l2 || p.L2 ? leg(p.l2, p.L2) : l1, a1 = arm(p.a, p.r, p.A), a2 = p.a2 || p.r2 || p.A2 ? arm(p.a2, p.r2, p.A2) : a1;
  const f1 = p.f ?? 0, f2 = p.f2 ?? (p.l2 || p.L2 ? 0 : f1), d = l2 === l1 ? 1.6 : 0, e = a2 === a1 ? 1.6 : 0;
  legs(P, l2.map(([x, y]) => [x + d, y - (d ? .6 : 0)]), far, f2);
  P.limb(s[0] + e, s[1], up, a2[0][0] + e, a2[0][1], up * .9, far); P.limb(a2[0][0] + e, a2[0][1], up * .85, a2[1][0] + e, a2[1][1], fo, far); P.ell(a2[1][0] + e, a2[1][1], 2.4, 2.4, far);
  // 軀幹：可以拱背
  const m = go(mid(h, s), fwd, p.arch || 0);
  P.part++; const q = P.part;
  const blob = (a, r, b, w, col) => { P.part = q; P.limb(...a, r, ...b, w, col); P.part = q; };
  blob(h, 5, m, body, C.fur); blob(m, body, s, body, C.fur);
  const belly = go(m, fwd, body * .45); P.limb(...go(belly, p.t, -5), 2, ...go(belly, p.t, 5), 2.4, C.cream);
  P.limb(...go(h, p.t, -1), 5.2, ...go(h, p.t, 2.5), 5.1, C.beam);
  P.limb(...h, th + .5, ...mid(h, l1[0], .42), th + .2, C.beam);
  { const [k, f] = l1; P.limb(...mid(h, k, .42), th - .1, ...k, sh + .5, C.fur); P.limb(...k, sh + .3, ...f, sh - .5, C.fur); P.limb(...f, 2.1, ...go(f, f1, 4.5), 1.8, C.white); }
  // 頭：臉朝 n，頭頂朝 n+90
  const c = go(go(s, p.t, 7.5), n, 1.5), at = (u, v) => go(go(c, n, u), n + 90, v);
  P.svg(ear(at, -6.4, -4.4, -1.6), C.furD); P.ell(...c, 8, 7.6, C.fur); P.ell(...at(5, -2.2), 4.2, 3.6, C.cream);
  P.svg(ear(at, -5, -2.4, .8), C.fur);
  P.eye(...at(3.2, 1.4), 1.35); P.spot(...at(8.8, -.9), 1.15, C.ink); P.spot(...at(1.4, -2.8), 1.1, C.blush);
  // 近的手
  P.ell(...s, up + 1 + g.shoulder, up + 1 + g.shoulder, C.fur); P.limb(...s, up + .3, ...a1[0], up * .95, C.fur); P.limb(...a1[0], up * .9, ...a1[1], fo, C.fur); P.ell(...a1[1], 2.6, 2.6, C.fur);
  pt.hand = a1[1]; pt.foot = l1[1]; pt.fa = f1; pt.s = s; pt.h = h;
  return pt;
}

function front(p, g, back, P) {
  const X = 52, lean = p.lean || 0, sit = p.sit || p.kneel, y0 = (p.y || 0) + (p.sit ? 9 : 0) + lean * 6, hip = [X, 44 + y0 - lean * 3], T = lean ? 10 : TORSO, b = (p.side || 0) * 24;
  const S = go(hip, 90 - b, T - 1), sw = 7.5 + 1.8 * g.back + 1.2 * g.shoulder, sh = m => { const q = go(S, -b, m * sw); return q; };
  const up = 2.6 + 1.4 * g.arms, fo = 2.2 + .8 * g.arms, th = 3.8 + 1.6 * g.legs, ck = 2.8 + .9 * g.legs, hands = [];
  // 尾巴在後面
  const tails = [[4, 2, 3.4], [13, 1, 5.2], [20, -6, 6.4], [21, -16, 6.4], [15, -23, 4.6]], ty = (y, r) => Math.min(FLOOR - r, hip[1] + y);
  for (const [k, col] of [[1, C.furD], [.42, C.fur]]) { const same = back.part; for (let i = 0; i < tails.length - 1; i++) { const [x, y, r] = tails[i], [u, v, q] = tails[i + 1]; back.part = same; back.limb(hip[0] + x, ty(y, r), r * k, hip[0] + u, ty(v, q), q * k, col); } }
  for (const m of [-1, 1]) {
    if (sit) { const k = [X + m * (p.knee ?? 7), hip[1] + 4], f = [X + m * (p.knee ?? 6.5), p.kneel ? hip[1] + 5 : FLOOR - 3]; P.limb(X + m * 4, hip[1], th, ...k, th - .2, C.beam); if (!p.kneel) { P.limb(...k, ck + .4, ...f, ck - .5, C.fur); P.ell(f[0] + m, FLOOR - 1.6, 3.8, 2.2, C.white); } }
    else { const L = p.L || [-84, -90], A = a => (m > 0 ? a : 180 - a), k = go([X + m * 3.6, hip[1]], A(L[0]), THIGH - 1), f = go(k, A(L[1]), p.tuck ? 4 : SHANK - 1); P.limb(X + m * 3.6, hip[1], th, ...k, ck + .5, C.fur); P.limb(...k, ck + .4, ...f, ck - .5, C.fur); P.ell(f[0] + m, f[1] + 1.4, 3.8, 2.2, C.white); P.limb(X + m * 3.6, hip[1], th + .5, ...mid([X + m * 3.6, hip[1]], k, .4), th + .2, C.beam); }
  }
  P.part++; const q = P.part, keep = f => { P.part = q - 1; f(); };
  keep(() => P.limb(...S, 6.6 + 1.6 * g.back, ...hip, 5.4, C.fur));
  P.ell(...go(mid(S, hip, .55), 0, 0), 4.4, lean ? 4 : 6.4, C.cream); P.limb(X - 3, hip[1], 4.6, X + 3, hip[1], 4.6, C.beam);
  const head = () => { const c = lean ? go(S, -90, 5) : go(S, 90 - b, 9), at = (u, v) => go(go(c, -b, u), 90 - b, v); for (const m of [-1, 1]) { P.svg(ear(at, m * 2, m * 7.6, m * 7.8, 2.4), C.fur); P.svg(ear(at, m * 4.2, m * 7.2, m * 7, 4.2, 10.4), C.pink); } P.ell(...c, 8.6, 7.4, C.fur); P.part++; const w = P.part; for (const m of [-1, 1]) { P.part = w - 1; P.ell(...at(m * 3.2, -2.6), 4.2, 3.4, C.cream); } for (const m of [-1, 1]) { P.eye(...at(m * 4, .9), 1.35); P.spot(...at(m * 6, -2.4), 1, C.blush); } P.spot(...at(0, -1.7), 1.05, C.ink); };
  const arms = () => { for (const m of [-1, 1]) {
    const s = sh(m); let e, w;
    if (p.p || p.q) [e, w] = ik(s, p.q ? [X + m * p.q[0], p.q[1]] : [X + m * p.p[0], p.p[1] + y0], UP, FORE, m); else { const A = p.A || [-80, -84], f = a => (m > 0 ? a : 180 - a) - b; e = go(s, f(A[0]), UP); w = go(e, f(A[1]), FORE); }
    P.ell(...s, up + 1 + g.shoulder, up + 1 + g.shoulder, C.fur); P.limb(...s, up + .3, ...e, up * .95, C.fur); P.limb(...e, up * .9, ...w, fo, C.fur); P.ell(...w, 2.6, 2.6, C.fur); hands[m > 0 ? 1 : 0] = w;
  } };
  if ((p.A?.[0] ?? 0) > 45 || p.q || lean) { arms(); head(); } else { head(); arms(); }
  return { hands, hip, S, X };
}

const line = (Q, x0, y0, x1, y1, col) => Q.line(`M${x0} ${y0}L${x1} ${y1}`, 1, col);
const plate = (Q, [x, y], r) => { Q.ell(x, y, r, r, C.red); Q.ell(x, y, r * .55, r * .55, mix(C.red, C.ink, .28)); Q.ell(x, y, 1.6, 1.6, C.steel); };
const bell = (Q, [x, y]) => { for (const d of [-4, 3]) Q.rect(Math.round(x) + d, Math.round(y) - 3, 2, 6, C.black); Q.rect(Math.round(x) - 2, Math.round(y) - 1, 5, 2, C.steel); };
// 器材：畫在松鼠後面（B）或前面（F）
function gear(list, pt, B, F, f) {
  for (const [k, ...a] of list) {
    const at = a[0] === 'hand' ? pt.hand : a[0] === 'foot' ? pt.foot : a[0] === 'back' ? pt.back : null, two = pt.hands;
    if (k === 'bench') { B.rect(a[0], a[2], a[1] - a[0], 4, C.black); for (const x of [a[0] + 4, a[1] - 6]) B.rect(x, a[2] + 4, 2, FLOOR - a[2] - 4, C.steelD); }
    if (k === 'pad') B.limb(a[0], a[1], 2, a[2], a[3], 2, C.black);
    if (k === 'post') B.rect(Math.round(a[0]) - 1, a[1], 2, a[2] - a[1], C.steelD);
    if (k === 'stack') { B.rect(a[0], 4, 8, FLOOR - 4, C.steelD); B.rect(a[0] + 2, 6, 4, FLOOR - 8, C.wallD); for (let y = 44; y < FLOOR - 2; y += 3) B.rect(a[0] + 2, y, 4, 2, C.black); }
    if (k === 'line') line(B, ...at, a[1], a[2], C.black);
    if (k === 'line2') { for (const m of [0, 1]) { line(B, ...two[m], m ? 98 : 6, a[0], C.black); B.rect(m ? 97 : 4, 4, 3, FLOOR - 4, C.steelD); } }
    if (k === 'cable') { line(B, pt.X, 2, pt.X, (two[0][1] + two[1][1]) / 2, C.black); B.rect(20, 0, 64, 3, C.steelD); }
    if (k === 'plate') plate(F, at, a[1]);
    if (k === 'db') { if (two) two.forEach(h => bell(F, h)); else bell(F, at); }
    if (k === 'grip') { if (two) two.forEach(([x, y]) => F.rect(Math.round(x) - 1, Math.round(y) - 3, 2, 6, C.black)); else F.rect(Math.round(at[0]) - 1, Math.round(at[1]) - 3, 2, 6, C.black); }
    if (k === 'bar' || k === 'wide') { const y = (two[0][1] + two[1][1]) / 2; F.rect(Math.round(two[0][0]) - (k === 'bar' ? 12 : 5), Math.round(y) - 1, Math.round(two[1][0] - two[0][0]) + (k === 'bar' ? 24 : 10), 2, C.steelD); if (k === 'bar') for (const [m, d] of [[0, -10], [1, 7]]) { F.rect(Math.round(two[m][0]) + d, Math.round(y) - 6, 3, 12, C.red); } }
    if (k === 'fixbar') { B.rect(18, a[0] - 1, 68, 2, C.steelD); for (const x of [18, 84]) B.rect(x, a[0] - 1, 2, FLOOR - a[0] + 1, C.steelD); }
    if (k === 'rail') { F.ell(a[0], a[1], 2, 2, C.steelD); B.rect(24, 4, 3, FLOOR - 4, C.steelD); B.rect(24, 4, 26, 2, C.steelD); }
    if (k === 'seat') { B.rect(pt.X - 9, pt.hip[1] + 5, 19, 4, C.black); B.rect(pt.X - 1, pt.hip[1] + 9, 3, FLOOR - pt.hip[1] - 9, C.steelD); }
    if (k === 'knee') { B.rect(pt.X - 10, pt.hip[1] + 9, 21, 3, C.black); B.rect(pt.X - 1, pt.hip[1] + 12, 3, Math.max(0, FLOOR - pt.hip[1] - 12), C.steelD); }
    if (k === 'pads') for (const m of [-1, 1]) F.rect(Math.round(pt.X + m * ((f.knee ?? 7) + 5)) - 1, Math.round(pt.hip[1]) + 1, 3, 9, C.black);
    if (k === 'roll') F.ell(at[0], at[1], 2.6, 2.6, C.black);
    if (k === 'sled') { const q = go(at, 35, 3); F.limb(...go(q, 125, 9), 1.4, ...go(q, -55, 9), 1.4, C.steelD); }
    if (k === 'rail2') line(B, ...a, C.steelD);
    if (k === 'belt') { B.rect(20, 68, 64, 3, C.black); }
    if (k === 'wheel') { B.ell(a[0], a[1], a[2], a[2], C.steelD); B.ell(a[0], a[1], a[2] - 3, a[2] - 3, C.steel); }
    if (k === 'ring') B.ell(a[0], a[1], a[2], a[2], C.black);
    if (k === 'steps') for (let i = 0; i < 3; i++) B.rect(46 + i * 8, 66 - i * 6 + 4, 24, 3, C.black);
    if (k === 'lying') { B.rect(pt.X - 10, 6, 21, 50, C.black); B.rect(pt.X - 8, 8, 17, 46, C.steelD); }
    if (k === 'doors') for (const x of [22, 79]) B.rect(x, 4, 4, FLOOR - 4, C.wallD);
  }
}

const flat = { chest: .25, back: .25, legs: .25, shoulder: .25, arms: .25, core: .25 };
// t：從動作開始算的秒數；g：使用者松鼠的體格
export function drawDemo(ctx, m, t, g = flat) {
  const p = POSES[m], { w, h } = SIZE, css = c => `rgb(${c})`;
  ctx.fillStyle = css(p.top ? C.floor : C.wall); ctx.fillRect(0, 0, w, FLOOR); ctx.fillStyle = css(C.floor); ctx.fillRect(0, FLOOR, w, h - FLOOR); if (!p.top) { ctx.fillStyle = css(C.floorD); ctx.fillRect(0, FLOOR, w, .8); }
  const pose = p.c ? p.c(t) : blend(p.a, p.b, phase(p, t)), T = new Pix(), B = new Pix(), M = new Pix(), F = new Pix();
  const pt = (p.v === 'f' ? front : side)(pose, g, T, M, F);
  gear(p.g, pt, B, F, pose);
  for (const l of [B, T, M, F]) l.paint(ctx, 0, 0);
}
export const MOVES = Object.keys(POSES);
// 名字不同但動起來一樣的動作，共用一個示範
const SAME = { assdip: 'dip', smithbench: 'bench', incdb: 'incline', smithohp: 'ohp', cablepull: 'straight', rowm: 'row', cablerow: 'row', smithsquat: 'squat', bbrdl: 'rdl', hipm: 'abduct', dbcurl: 'curl', trim: 'pushdown', hangleg: 'hang', incsmith: 'incbb', glutem: 'hipthrust', calfm: 'calf', hammer: 'curl', ohcable: 'ohext', wristup: 'wrist' };
export const demoOf = id => (POSES[id] ? id : SAME[id]);

// ---------- 要領：起始、動作、常犯的錯 ----------
const HOW = `
incbb|椅背調斜約 30 度，超過 45 度會變成練肩膀|槓往鎖骨方向放，拳頭保持在手肘正上方|放到上胸有被拉開的感覺，再往斜上方推
incm|握把對齊上胸，肩膀不要聳|往斜上方推，手肘不要被機器卡得不舒服|慢慢放到最深；肩膀內側會痛就換別台
lowfly|滑輪放低，手肘微彎固定|從大腿旁往鎖骨前方捧上來，停一下|身體站穩，不要前後晃
rearm|椅子調到手臂能水平，肩膀往下放|手臂打直往兩側打開|不要彎手肘、不要用腰甩
cablerear|左右手交叉抓對面的滑輪|手臂打直，像展開翅膀往後打開|慢慢回來，手不要先出力
shrug|手自然垂下，身體站直|肩膀往耳朵抬，停一下|慢慢放到最低，不要轉肩膀
smithshrug|槓調低，手比肩膀寬一點|肩膀往上往後抬，停一下|慢慢放到最低，手臂不要彎
closepull|窄把手，大腿卡緊|手肘往口袋方向拉，肩胛往下|回去時讓重量把背拉長，手不要完全放鬆
tbar|屁股往後坐，上身盡量跟地面平行|手肘往後帶，想像肩胛中間夾住一張紙鈔|手指勾住就好，不要用手臂拉
invrow|抓住低的槓，身體一直線|胸口往槓拉，手肘夾近身體|太難就把身體站直一點
hack|背貼好，腳放低一點練腿前，放高一點練臀|第二個腳趾、膝蓋、髖關節同一條線|蹲到自己控制得住的最深，不要彈
hipthrust|上背靠在椅邊，槓墊在骨盆上|腳跟踩地把骨盆頂平，停 1 秒|下巴收著，腰不要往後折
kickback|手扶穩，身體微微前傾|用屁股把腿往後推|腰不要跟著折，慢慢放回來
incurl|椅背調斜，手臂垂在身體後面一點|手肘不動，往上彎|慢慢放到打直，這時二頭拉得最長
preacher|手臂貼在斜墊上，腋下卡住|往上彎，停一下|放到快打直就好，不要突然放掉
wrist|前臂靠在大腿上，手掌朝上|放到手指快鬆開，再捲回來|用很輕的，做到痠
kneeraise|抓穩單槓，肩膀往下壓|把骨盆往上捲，不是只抬大腿|手會先沒力就改坐在椅子上做
benchleg|坐在椅子前緣，手撐後面|肚子出力，把膝蓋往胸口收|慢慢伸直，腳不要碰地
vup|躺平，手腳伸直|手和腳一起往中間靠，胸口往肚子捲|腰會痠就把膝蓋彎起來
wristup|前臂靠在大腿上，手掌朝下|手背往上抬，停一下|這塊很小，用很輕的就好
ohcable|背對滑輪，繩子舉過頭|手肘朝前固定，往前伸直|回去時讓三頭拉到最長，腰不要拱
hammer|掌心相對，手肘固定在身體兩側|往上彎，手腕保持直|慢慢放，身體不要晃
glutem|背貼好，墊子壓在骨盆上|用屁股把骨盆頂平，停 1 秒|慢慢放回去，腰不要往後折
calfm|前腳掌踩穩|腳跟抬到最高，停 1 秒|慢慢放到底，讓小腿拉長
bench|肩胛骨往後夾，腳踩穩地板|槓下到胸口中下段，手肘不要跟肩膀一樣高|練重的時候，請人在旁邊保護
dbbench|肩胛骨往後夾，腳踩穩地板|啞鈴放到胸口兩側，手腕保持直|推到手臂快打直就好，不用互撞
incline|椅背調斜 30 到 45 度|啞鈴放到上胸兩側|往上推，背和屁股不要離開椅子
chestpress|調椅子，讓把手跟胸口一樣高|背貼著椅背往前推，肩膀不要聳起來|慢慢放回來，槓片不要碰到底
assdip|膝蓋跪穩墊子，插越重的格子越輕鬆|往下到上臂跟地面平行，再撐上來|先一腳踩穩踏板，讓重量慢慢回去，再放下另一腳
dip|肩膀往下壓，身體微微前傾|往下到上臂跟地面平行就好|肩膀前面會痛就換別的動作
pushup|手比肩膀寬一點，從頭到腳一直線|往下到胸口快碰地，手肘往斜後方|撐不住就改成膝蓋著地
dbfly|躺在椅子上，啞鈴在胸口上方（圖是從上往下看）|手肘微彎，像抱大樹一樣往兩側打開|胸口有伸展感就停，用很輕的重量
flym|調椅子，讓把手跟胸口一樣高|手肘微彎，往中間合起來，停一下|慢慢打開，不要讓重量把手往後拉
cablefly|站在兩個滑輪中間，手肘微彎|往胸口中間合起來，停一下|慢慢打開，肩膀不要往前跑
ohp|肚子和屁股夾緊，腰不要往後折|從鎖骨前往上推，槓貼著臉過去|推到頂時，槓在肩膀的正上方
dbohp|背貼椅背，啞鈴從耳朵旁邊開始|往上推到手臂快打直|腰不要拱起來離開椅背
shoulderm|調椅子，讓把手跟肩膀一樣高|背貼椅背往上推|慢慢放回來，槓片不要碰到底
lateral|手肘微彎，往兩側抬到肩膀高度|肩膀不要聳起來|用輕的，身體不要晃
cablelat|手肘微彎，往外側抬到肩膀高度|肩膀不要聳起來|慢慢放，不要讓重量把手拉回去
facepull|滑輪調到臉的高度|往額頭拉，手肘往外、往後|拉到底停一下，感覺肩膀後面用力
rearfly|屁股往後坐，上身前傾，背打直|手肘微彎，往兩側打開|用很輕的重量，不要甩
latpull|大腿卡緊，胸口微微挺起|手肘往口袋的方向拉，槓到鎖骨附近|不要往後仰太多，也不要拉到頸後
pullup|從手臂打直開始，先把肩膀往下壓|手肘往下拉，下巴過槓|拉不起來就用輔助機
asspull|膝蓋跪穩墊子，插越重的格子越輕鬆|手肘往下拉，下巴過把手|先一腳踩穩踏板，讓重量慢慢回去，再放下另一腳
straight|身體微微前傾，手臂幾乎打直|從眼睛高度往下壓到大腿前面|用背出力，不是用手臂
row|胸口挺起，背打直|手肘往後拉，把手到肚子|放回去時肩膀往前伸，身體不要跟著晃
bbrow|屁股往後坐，上身前傾，背打直|槓往肚臍拉|身體會晃，就代表太重
dbrow|一手一膝撐在椅子上，背打平|手肘往屁股的方向拉|身體不要跟著轉
squat|槓放在上背，不是脖子上|屁股往後往下坐，膝蓋跟腳尖同方向|背打直站起來；蹲重的要架保護槓
goblet|啞鈴直立，抱在胸口|往下坐，膝蓋跟腳尖同方向|腳跟不要離地
bwsquat|腳與肩同寬，腳尖微微朝外|屁股往後往下坐，膝蓋跟腳尖同方向|腳跟不要離地
legpress|背和屁股貼緊椅墊|放到膝蓋約 90 度，屁股快翹起來就停|往上推，膝蓋不要完全鎖死
bss|後腳背放在椅子上，前腳站前面一點|垂直往下，前腳腳跟踩穩|先空手練穩，再拿啞鈴
lunge|往前跨一大步|後膝往下靠近地面，前膝跟腳尖同方向|前腳用力站回來，左右輪流
deadlift|槓在腳掌中間的正上方，貼近小腿|背打直，先把槓拉緊，再用腳推地板|站直就好，不要往後仰；背會拱就減重量
rdl|膝蓋微彎，屁股往後推|槓貼著腿往下，到大腿後側有緊繃感|背全程打直，屁股往前站直
dbrdl|膝蓋微彎，屁股往後推|啞鈴貼著腿往下，到大腿後側有緊繃感|背全程打直，屁股往前站直
backext|墊子上緣在骨盆下面一點，身體才能對折|背打直，抬到跟腿成一直線|不要抬過頭往後仰
bridge|躺著，腳掌踩在膝蓋下方|夾屁股抬起骨盆，膝蓋到肩膀一直線|停 1 秒，不要用腰去頂
legext|調椅背，膝蓋對準機器的轉軸|往上伸直，停一下|慢慢放，不要用甩的
legcurl|膝蓋對準機器的轉軸，滾筒在腳踝上方|腳跟往屁股勾|骨盆貼著墊子，不要翹起來
abduct|背貼椅背坐好|膝蓋往外推開，停一下|慢慢合起來，不要讓重量砸下去
calf|腳掌前半踩穩|腳跟抬到最高，停 1 秒|慢慢放到底
curl|手肘固定在身體兩側|往上彎，手腕保持直|慢慢放到手臂打直，身體不要晃
bbcurl|手肘固定在身體兩側|往上彎，手腕保持直|慢慢放到手臂打直，腰不要往後仰
cablecurl|手肘固定在身體兩側|往上彎，停一下|慢慢放，不要讓重量把手拉下去
curlm|調椅子，腋下貼著墊子|往上彎，停一下|慢慢放到手臂快打直
pushdown|手肘夾在身體兩側不動|往下壓到手臂打直|慢慢回到手肘 90 度
ohext|雙手握一支啞鈴，舉到頭頂|手肘朝前，彎到頭的後面|往上伸直，腰不要拱
hang|抓穩單槓，肩膀往下壓|用肚子把腿往上捲，不要甩|太難就改成抬膝蓋
crunch|手放胸前，下背貼地|用肚子把肩膀捲離地面|不要用手拉脖子
plank|手肘在肩膀正下方|肚子和屁股夾緊，身體一直線|腰開始往下掉就休息
cablecrunch|跪好，繩子固定在頭的兩側|肚子出力，把上身往下捲|屁股不要往後坐
abm|調好椅子，抓穩把手|用肚子把上身往下捲|慢慢放回來
tread|夾好安全扣，先慢走 2 分鐘|眼睛看前面，不要一直抓扶手|結束前慢走到不喘再停
bike|座椅調到：踩到最低點時膝蓋還微彎|肩膀放鬆|阻力調到講話有點喘
ellip|整個腳掌踩滿踏板|身體站直，手腳一起出力|阻力調到講話有點喘
rower|順序是腳蹬、身體後仰、手拉|回去反過來：手、身體、腳|背打直，不要用腰甩
stair|站直，手輕輕扶就好|整個腳掌踩在踏板上|跟不上就降一級
jack|腳打開時，手舉過頭|輕輕落地，膝蓋微彎|不方便跳就改成左右踏步
climber|手撐直，身體一直線|膝蓋輪流往胸口收|屁股不要翹高
armcircle|手打平，往前畫圈，一半時間後往後|圈圈由小到大|肩膀放鬆
catcow|四足跪姿，手在肩膀下方|吸氣塌腰看前面，吐氣拱背看肚子|跟著呼吸慢慢來
birddog|四足跪姿，肚子用力|一手往前、對側的腳往後伸直|身體不要晃，左右輪流
child|屁股坐向腳跟，額頭靠地|手往前伸，慢慢深呼吸|膝蓋不舒服就在屁股下墊枕頭
downdog|手腳撐地，屁股往上推|膝蓋可以彎，先把背拉長|腳跟慢慢往地板踩
cobra|趴著，手放在肩膀旁邊|輕輕推起胸口，骨盆留在地上|腰不舒服就放低
hipflex|後腳膝蓋著地，前腳踩穩|骨盆往前推，感覺後腳大腿根部拉開|上身保持直立
hamstring|坐著腳伸直，膝蓋可以微彎|從骨盆往前折，手往腳的方向|拉到緊就好，不要彈
quad|一手扶牆，另一手抓同側的腳背|膝蓋靠攏，腳跟往屁股|身體站直，不要往前倒
chestopen|站在門框中間，手肘 90 度靠在兩側|身體慢慢往前，感覺胸口拉開|肩膀不要聳起來
sidebend|手舉高，身體往旁邊彎|左右慢慢換|不要往前倒`;
const CUES = Object.fromEntries(HOW.trim().split('\n').map(r => { const [k, ...v] = r.split('|'); return [k, v]; }));
export const cuesOf = id => CUES[id] || CUES[demoOf(id)];   // 自己有寫要領就用自己的，沒有才用同一個姿勢的那份
