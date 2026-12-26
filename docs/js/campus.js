// 小鎮的格局：照中大校園的配置，重新排成一格一格。重訓室在依仁堂的位置，右上是田徑場，右邊是中大湖，左下是正門和橢圓草坪。
// 只借用「什麼在什麼旁邊」，圖都是自己畫的（grounds.js）。純計算，可以用 node --test 測
export const ROAD = .62, PITCH = 2 + ROAD;   // 一格 2 × 2 塊地，格子之間是路。x 往右下、y 往左下
// s 地標、o 建地、G 重訓室、P 擂台、g 招牌、T 田徑場、C 球場、L 中大湖、O 橢圓草坪、A 中大路、H 教學大樓、D 宿舍、k 荷花池
const I0 = -3, J0 = -4, PLAN = `
s H o s . . . .
o s T T T C . .
o o T T T C s .
H s s o o o L L
o o o G o s L L
D o o s P o o H
D k s o o g o s
o s o o s s o o
s o o s o o s .
s D o O O O o .
. D s o A o . .
. . . s s . . .`.trim().split('\n').map(r => r.split(' '));
const NAME = { s: 'site', o: 'lots', G: 'gym', P: 'plaza', g: 'gate', T: 'field', C: 'court', L: 'lake', O: 'oval', A: 'avenue', H: 'hall', D: 'dorm', k: 'pond' };
const letter = (i, j) => PLAN[j - J0]?.[i - I0] ?? '.';
export const inside = (i, j) => letter(i, j) !== '.';
const REACH = 16, every = []; for (let i = -REACH; i <= REACH; i++) for (let j = -REACH; j <= REACH; j++) every.push([i, j]);
export const CAMPUS = every.filter(([i, j]) => inside(i, j));
// 環校道路：繞著校園外面一圈平滑的路。從中心往每個方向看，校園伸到多遠，路就在那外面一點
export const MID = [PITCH * .5 + 1, PITCH * 1.4 + 1];
export const LOOP = (() => {
  const N = 96, corner = CAMPUS.flatMap(([i, j]) => [[0, 0], [2, 0], [0, 2], [2, 2]].map(([a, b]) => [i * PITCH + a - MID[0], j * PITCH + b - MID[1]])), raw = Array.from({ length: N }, (_, k) => { const q = k / N * Math.PI * 2; return Math.max(...corner.map(([x, y]) => { const d = Math.abs(Math.atan2(Math.sin(Math.atan2(y, x) - q), Math.cos(Math.atan2(y, x) - q))); return d < .5 ? Math.hypot(x, y) * Math.cos(d) : 0; })); });
  let r = raw.map(v => v + 1.7); for (let s = 0; s < 10; s++) r = r.map((v, k) => Math.max(raw[k] + 1.5, (r[(k + N - 1) % N] + v * 2 + r[(k + 1) % N]) / 4));
  return r.map((v, k) => { const q = k / N * Math.PI * 2; return [MID[0] + Math.cos(q) * v, MID[1] + Math.sin(q) * v]; });
})();
export const toLoop = (x, y) => LOOP.reduce((a, p) => { const d = Math.hypot(p[0] - x, p[1] - y); return d < a.d ? { d, p } : a; }, { d: 1e9 });

// 校外：緊鄰校園的、環校道路經過的都是樹林，再過去兩個座標都是偶數的留給地標，其他是建地
const near = new Map(), belt = (i, j) => { const k = `${i},${j}`; if (!near.has(k)) near.set(k, [-1, 0, 1].some(a => [-1, 0, 1].some(b => inside(i + a, j + b))) || [0, 1, 2].some(a => [0, 1, 2].some(b => toLoop(i * PITCH + a, j * PITCH + b).d < 1.1))); return near.get(k); };
export const kind = (i, j) => (inside(i, j) ? NAME[letter(i, j)] : belt(i, j) ? 'belt' : !(i % 2) && !(j % 2) ? 'site' : 'lots');
const far = (i, j) => Math.max(Math.abs(i), Math.abs(j - 1));
export const canSit = (i, j) => kind(i, j) === 'site' && Math.max(Math.abs(i), Math.abs(j)) <= REACH;
export const BLOCKS = every.filter(([i, j]) => canSit(i, j)).sort((a, b) => inside(...b) - inside(...a) || Math.hypot(a[0] - .5, a[1] - 1) - Math.hypot(b[0] - .5, b[1] - 1));
// 同一種連在一起的（田徑場、湖）當成一大塊畫：[種類, i, j, 幾格寬, 幾格深]
export const AREAS = ['T', 'C', 'L', 'O', 'A', 'k'].map(c => { const l = CAMPUS.filter(([i, j]) => letter(i, j) === c), a = Math.min(...l.map(x => x[0])), b = Math.min(...l.map(x => x[1])); return [NAME[c], a, b, Math.max(...l.map(x => x[0])) - a + 1, Math.max(...l.map(x => x[1])) - b + 1]; });

// 第 n 塊建地在哪：校園裡從重訓室旁邊開始，校園滿了才往校外一圈一圈蓋
const LOTS = [], push = ([i, j]) => { for (const [x, y] of [[0, 1], [1, 0], [1, 1], [0, 0]]) LOTS.push({ x: i * PITCH + x, y: j * PITCH + y, i, j }); };
CAMPUS.filter(([i, j]) => kind(i, j) === 'lots').sort((a, b) => Math.hypot(a[0] - .9, a[1] - 1.4) - Math.hypot(b[0] - .9, b[1] - 1.4)).forEach(push);
export const HOMEY = LOTS.length;   // 校園裡有幾塊建地
let ring = 5;
export function lot(n) { for (; LOTS.length <= n; ring++) for (let i = -ring; i <= ring; i++) for (let j = 1 - ring; j <= 1 + ring; j++) if (far(i, j) === ring && !inside(i, j) && kind(i, j) === 'lots') push([i, j]); return LOTS[n]; }
export const lots = n => { lot(n - 1); return LOTS.slice(0, n); };

// 台灣各地的地標放在校園外面，照方位擺：上面是北部、右邊是東部、下面是南部、左邊是中部和離島。角度：0 右邊、90 上面
const WAY = { 基隆: 72, 台北: 92, 新北: 108, 桃園: 126, 新竹: 146, 苗栗: 160, 台中: 174, 彰化: 188, 南投: 198, 雲林: 210, 嘉義: 224, 台南: 244, 高雄: 266, 屏東: 290, 台東: 326, 花蓮: 4, 宜蘭: 38, 馬祖: 134, 金門: 180, 澎湖: 204 };
// 中大的放在校園裡差不多的位置
export const HERE = { lulin: [-3, -4], dish: [0, -4], banyan: [-1, 2], cone: [0, 1], lake: [2, 0], creek: [-2, 3], library: [1, 3], taiji: [4, 2], gate: [1, 7], snack: [-1, 6], friend: [3, -2], oldli: [0, 4], song: [3, 4], zhixi: [-1, -1], kting: [2, 3], study: [-2, -1], nine9: [-2, -3], ihous: [-3, 4], girl4: [-3, 5], scoot: [0, 7],
  stele: [0, -10], bstop: [2, -10], ncu60: [4, -10], climb: [6, -8] };   // 校園裡沒有空位了，第六批的四個排在北邊，環校道路外面
export function homes(marks) {
  const out = {}, used = new Set(), take = (id, b) => { out[id] = b; used.add(b.join()); };
  for (const [id] of marks) if (HERE[id]) take(id, HERE[id]);
  const [cx, cy] = [.5, 1.4], free = BLOCKS.filter(b => !inside(...b)).map(b => { const i = b[0] - cx, j = b[1] - cy; return { b, q: Math.atan2(-(i + j) / 2, i - j) * 180 / Math.PI, d: Math.hypot(i, j) }; });
  // 地圖從 14 格放大到 16 格以前就有的 130 座，只在舊的範圍裡挑，才不會自己搬家
  for (const [n, [id, where]] of marks.entries()) if (!out[id]) { const way = WAY[where] ?? 90, cost = f => Math.abs((f.q - way + 540) % 360 - 180) / 14 + f.d; take(id, free.filter(f => !used.has(f.b.join()) && (n > 129 || Math.max(...f.b.map(Math.abs)) < 15)).reduce((a, f) => (cost(f) < cost(a) ? f : a)).b); }
  return out;
}
