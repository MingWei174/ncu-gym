// 小鎮的格局：照中大校園的配置，重新排成一格一格。重訓室在依仁堂的位置，右上是田徑場，右邊是中大湖，左下是正門和橢圓草坪。
// 只借用「什麼在什麼旁邊」，圖都是自己畫的（grounds.js）。純計算，可以用 node --test 測
export const ROAD = .62, PITCH = 2 + ROAD;   // 一格 2 × 2 塊地，格子之間是路。x 往右下、y 往左下
// s 地標、o 建地、G 重訓室、P 擂台、g 招牌、T 田徑場、C 球場、S 游泳池、B 棒球場、L 中大湖、W 大草坪、F 松林、V 天文台的星座廣場、O 橢圓草坪、A 中大路、H 教學大樓、D 宿舍、k 荷花池
const I0 = -7, J0 = -13, PLAN = `
. . . . V V V V V . . . . . . .
. . . . V V V V V . . . . . . .
. . . . V V V V V . . . . . . .
. . . . V V V V V . . . . . . .
. . . . V V V V V . . . . . . .
. . . . . o o s o o . . . . . .
. . . o o H o o o s B B B . . .
. . o s o o o s H o B B B o . .
. o o o o s o o o o B B B o o .
. o H o s H o s s H S S s o H .
o o o o o s T T T C S S o o o o
o s o H o o T T T C s s o s o o
o o o o H s s o o o L L o o o o
H o F F o o o G o s L L o W W s
o o F F D o o s P o o H o W W o
o s F F D k s o o g o s o o o o
o o o o o s o o s s o o s o H o
. o D o s o o s o o s s o o o o
. o D o s D o O O O o H o s o .
. o o s s D s o A o H s o o o .
. . o o D D s s A s D D o o . .
. . . o o D o s A s o o o . . .
. . . . o o s o A o o o . . . .
. . . . . . o o s s o . . . . .`.trim().split('\n').map(r => r.split(' '));
const NAME = { s: 'site', o: 'lots', G: 'gym', P: 'plaza', g: 'gate', T: 'field', C: 'court', S: 'pool', B: 'ball', L: 'lake', W: 'green', F: 'pines', O: 'oval', A: 'avenue', H: 'hall', D: 'dorm', k: 'pond', V: 'dome' };
const letter = (i, j) => PLAN[j - J0]?.[i - I0] ?? '.';
export const inside = (i, j) => letter(i, j) !== '.';
const REACH = 20, every = []; for (let i = -REACH; i <= REACH; i++) for (let j = -REACH; j <= REACH; j++) every.push([i, j]);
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
// 天文台在星座廣場的正中間，外圈十二格一格放一座星宮，照星座的順序繞一圈；別的東西不能放
export const DOME = [-1, -11], SEAT = Object.fromEntries([['ycapri', 0, -2], ['yaqua', 1, -2], ['ypisce', 2, -1], ['yaries', 2, 0], ['ytauru', 2, 1], ['ygemin', 1, 2], ['ycance', 0, 2], ['yleo', -1, 2], ['yvirgo', -2, 1], ['ylibra', -2, 0], ['yscorp', -2, -1], ['ysagit', -1, -2]].map(([id, a, b]) => [id, [DOME[0] + a, DOME[1] + b]]));
const far = (i, j) => Math.max(Math.abs(i), Math.abs(j - 1));
export const canSit = (i, j, id) => SEAT[id]?.join() === `${i},${j}` || (kind(i, j) === 'site' && Math.max(Math.abs(i), Math.abs(j)) <= REACH);
const late = ([i, j]) => Math.max(Math.abs(i), Math.abs(j)) > 18;   // 第三次變大才有的最外圈排最後，已經蓋好的大型建築才不會自己搬家
export const BLOCKS = every.filter(([i, j]) => canSit(i, j)).sort((a, b) => inside(...b) - inside(...a) || late(a) - late(b) || Math.hypot(a[0] - .5, a[1] - 1) - Math.hypot(b[0] - .5, b[1] - 1));
// 同一種連在一起的（田徑場、湖）當成一大塊畫：[種類, i, j, 幾格寬, 幾格深]
export const AREAS = ['T', 'C', 'S', 'B', 'L', 'W', 'F', 'O', 'A', 'k', 'V'].map(c => { const l = CAMPUS.filter(([i, j]) => letter(i, j) === c), a = Math.min(...l.map(x => x[0])), b = Math.min(...l.map(x => x[1])); return [NAME[c], a, b, Math.max(...l.map(x => x[0])) - a + 1, Math.max(...l.map(x => x[1])) - b + 1]; });

// 第 n 塊建地在哪：校園裡從重訓室旁邊開始，校園滿了才往校外一圈一圈蓋。校園變大以前就有的那一塊（8 × 12 格）排最前面，蓋好的房子才不會自己搬家
const LOTS = [], push = ([i, j]) => { for (const [x, y] of [[0, 1], [1, 0], [1, 1], [0, 0]]) LOTS.push({ x: i * PITCH + x, y: j * PITCH + y, i, j }); };
const first = ([i, j]) => i > -4 && i < 5 && j > -5 && j < 8;
CAMPUS.filter(([i, j]) => kind(i, j) === 'lots').sort((a, b) => first(b) - first(a) || Math.hypot(a[0] - .9, a[1] - 1.4) - Math.hypot(b[0] - .9, b[1] - 1.4)).forEach(push);
export const HOMEY = LOTS.length;   // 校園裡有幾塊建地
let ring = 5;
export function lot(n) { for (; LOTS.length <= n; ring++) for (let i = -ring; i <= ring; i++) for (let j = 1 - ring; j <= 1 + ring; j++) if (far(i, j) === ring && !inside(i, j) && kind(i, j) === 'lots') push([i, j]); return LOTS[n]; }
export const lots = n => { lot(n - 1); return LOTS.slice(0, n); };

// 台灣各地的地標放在校園外面，照方位擺：上面是北部、右邊是東部、下面是南部、左邊是中部和離島。角度：0 右邊、90 上面
const WAY = { 基隆: 72, 台北: 92, 新北: 108, 桃園: 126, 新竹: 146, 苗栗: 160, 台中: 174, 彰化: 188, 南投: 198, 雲林: 210, 嘉義: 224, 台南: 244, 高雄: 266, 屏東: 290, 台東: 326, 花蓮: 4, 宜蘭: 38, 馬祖: 134, 金門: 180, 澎湖: 204 };
// 中大的放在校園裡差不多的位置
export const HERE = { lulin: [-3, -4], dish: [0, -4], banyan: [-1, 2], cone: [0, 1], lake: [2, 0], creek: [-2, 3], library: [1, 3], taiji: [4, 2], gate: [1, 10], snack: [-1, 6], friend: [3, -2], oldli: [0, 4], song: [3, 4], zhixi: [-1, -1], kting: [2, 3], study: [-2, -1], nine9: [-2, -3], ihous: [-3, 4], girl4: [-3, 5], scoot: [0, 7],
  stele: [0, 8], ncu60: [2, 8], bstop: [2, 10], climb: [5, -4], yiren: [4, -2], sci1d: [1, -4], radar: [4, 4] };
// 台灣各地的，第一次排好在哪就記下來：校園再變大，也只有位子被蓋掉的那幾座會搬
const KEPT = Object.fromEntries('taipei101 -8 -6,jiufen -10 -4,lanyang -2 -10,taroko 10 -4,sanxian 10 4,eluanbi 10 8,tiger 8 10,chihkan 6 12,alishan 4 12,sunmoon -2 12,gaomei -8 8,longteng -10 2,hsinchu -10 0,penghu 0 12,kinmen -6 10,queen -10 -6,fort -10 -2,lantern -8 -8,turtle 0 -10,balloon 12 2,tropic 2 12,salt 8 12,truss -4 12,round -6 12,chinbe -10 4,jade -2 14,clouds 4 14,opera -10 6,tears -12 -2,canoe 10 6,color -6 -10,daxi -12 -4,gondo -10 -8,danji -12 -6,shifen -12 0,hstat -12 2,sheng -12 4,pavil -10 8,fangy -8 10,heel 2 14,anping 6 14,weiwu 10 10,vase 12 6,cliff 8 -8,duol 12 4,pengb 0 14,dongy -14 -2,haime -4 -10,ferri -8 -10,redhs -10 -10,north 2 -10,bitan -12 -8,lover -14 -4,houto -14 -6,shime -14 0,lala -12 6,neiwa -14 2,taipi 4 -10,luodo -2 -12,gongw -14 4,tcsta -10 10,dinos -8 12,budda -4 14,wulin -6 14,sheep -2 16,bambo 0 16,paper -4 16,puppe 2 16,sunto 4 16,fenqi 6 16,eterl 8 14,hayas 10 12,mangr 10 14,dolig 12 8,moonw 12 10,grand 12 12,hengc 12 0,haish 12 -2,sixty 10 -6,qxtan 6 -10,chish 14 2,zhaor 14 4,kuibi -12 8,jugua -10 12,deers -14 6,kltow -4 -12,tofur -6 -12,tpacs -12 -10,layer -14 -8,wulai -14 -10,laome -8 -12,yongn -16 -4,scale -16 0,dongs 0 -12,hakka -12 10,ballp -8 14,luces -14 8,xiang -6 16,centr -2 18,beigu 2 18,palac 8 16,chime 10 16,kpopm 12 14,takao 14 6,liuli 14 8,jians 14 10,saoba 10 -8,uphil 12 -4,deyue -12 12,basal 0 18,match 2 -12,chaoj -10 -12,yingg -16 -2,hengs -16 -6,jiji -4 18,husen -10 14,green -14 10,gukng 4 18,cijin 14 12,confu 6 18,dapng 14 0,carpl 8 -10,jialu 14 -2,ludao 12 -6,kmbri -8 16,mazus -16 2,yuanh -12 -12,beili 4 -12,goldw -16 -8,sanxi -16 -10,smang -16 4,airpt -16 6,klisl -4 -14,cowra -16 8,miyah -14 12,lukan -6 18,gondl -10 16,jhsha 8 18,hinok 10 18,zeela 12 16,sailr 16 6,sugar 10 -10,zhais -12 14'.split(',').map(s => s.split(' ')).map(([id, i, j]) => [id, [+i, +j]]));
export function homes(marks) {
  const out = {}, used = new Set(), take = (id, b) => { out[id] = b; used.add(b.join()); };
  for (const [id] of marks) if (HERE[id]) take(id, HERE[id]);
  for (const [id] of marks) if (KEPT[id] && canSit(...KEPT[id])) take(id, KEPT[id]);
  const [cx, cy] = [.5, 1.4], free = BLOCKS.filter(b => !inside(...b)).map(b => { const i = b[0] - cx, j = b[1] - cy; return { b, q: Math.atan2(-(i + j) / 2, i - j) * 180 / Math.PI, d: Math.hypot(i, j) }; });
  for (const [id, where] of marks) if (!out[id]) { const way = WAY[where] ?? 90, cost = f => Math.abs((f.q - way + 540) % 360 - 180) / 14 + f.d; take(id, free.filter(f => !used.has(f.b.join())).reduce((a, f) => (cost(f) < cost(a) ? f : a)).b); }
  return out;
}
