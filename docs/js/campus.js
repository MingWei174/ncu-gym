// 小鎮的格局：中間是校園，左邊松果新城、右邊台灣與離島模型園區，上面機場、下面車站，環狀公路和鐵路把它們全部圍起來。
// 校園照中大的配置，重新排成一格一格。重訓室在依仁堂的位置，右上是田徑場，右邊是中大湖，左下是正門和橢圓草坪。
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
export const CAMPUS = PLAN.flatMap((row, b) => row.map((k, a) => [a + I0, b + J0, k])).filter(x => x[2] !== '.').map(([i, j]) => [i, j]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
// 斜的座標：c 是畫面往右、r 是畫面往下，隔壁的街廓兩個都差 1（所以 c 和 r 同奇偶才是一格）
const cell = ([c, r]) => [(r + c) / 2, (r - c) / 2], key = (i, j) => `${i},${j}`, ends = l => l.flatMap(([i, j]) => [[0, 0], [2, 0], [0, 2], [2, 2]].map(([a, b]) => [i * PITCH + a, j * PITCH + b]));
export const spot = (c, r) => [(r + c) / 2 * PITCH + 1, (r - c) / 2 * PITCH + 1];
// 中央山脈：島中間還空著的格子，畫成山；兩邊靠海的空地種樹
export const ridge = (i, j) => { const c = i - j, r = i + j, [a, b] = BAND[r] || []; return r > -14 && r < 14 && c > a + (b - a) * .4 && c < a + (b - a) * .92; };
// 貼著一群點外面繞一圈平滑的路：從中間往每個方向看，最遠伸到哪，路就在那外面一點（pad）；磨圓以後至少留 keep
const hug = (mid, pts, pad, keep, N = 96, wide = .5) => {
  const L = pts.map(([x, y]) => [Math.atan2(y - mid[1], x - mid[0]), Math.hypot(x - mid[0], y - mid[1])]), raw = Array.from({ length: N }, (_, k) => { const q = k / N * Math.PI * 2; return Math.max(0, ...L.map(([a, d]) => { const e = Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))); return e < wide ? d * Math.cos(e) : 0; })); });
  let r = raw.map(v => v + pad); for (let s = 0; s < 60; s++) r = r.map((v, k) => Math.max(raw[k] + keep, (r[(k + N - 1) % N] + v * 2 + r[(k + 1) % N]) / 4)); return r.map((v, k) => { const q = k / N * Math.PI * 2; return [mid[0] + Math.cos(q) * v, mid[1] + Math.sin(q) * v]; });
};
// 捷運環狀線：貼著校園外面高架一圈
export const MID = [PITCH * .5 + 1, PITCH * 1.4 + 1], METRO = hug(MID, ends(CAMPUS), 2.6, 1.4, 120, .5), TUBE = [22, 42];   // TUBE：第幾點到第幾點鑽進地下，正門和松果大道才看得開

// ---------- 台灣與離島模型園區：照真的形狀和方位擺，一格一座。起點+幾格，從最北那一排往下 ----------
const MAIN = '45+1,42+4,41+5,40+6,39+6,38+6,37+6,36+7,35+7,36+7,35+7,34+7,35+7,34+7,33+7,34+6,33+7,34+6,33+6,34+6,33+6,32+7,33+6,32+6,33+6,32+6,33+6,32+6,31+6,32+6,31+6,32+6,33+5,32+5,33+5,32+5,33+4,34+3,33+4,34+3,35+2,36+2,37+1,36+2,37+1,38+1,37+1'.split(',').flatMap((s, k) => { const [c, n] = s.split('+').map(Number); return Array.from({ length: n }, (_, q) => [c + q * 2, k - 23]); });
const ISLETS = { 基隆嶼: '48 -28', 龜山島: '55 -13', 馬祖: '28 -22,30 -22,29 -21,27 -19,29 -19,28 -20,31 -21,28 -18', 金門: '24 -6,26 -6,28 -6,25 -7,27 -7,25 -5,27 -5,23 -5', 澎湖: '23 5,22 6,24 6,23 7,25 7,24 8,26 8,23 9,25 9', 小琉球: '28 18,30 18,29 19', 綠島: '48 10,50 10,49 11', 蘭嶼: '47 17,49 17,48 18' };
export const ISLES = Object.entries(ISLETS).map(([name, s]) => [name, s.split(',').map(p => p.split(' ').map(Number))]);
// 哪一格是哪一區：n 北、m 中、s 南、e 東、i 離島
const ZONE = new Map(), BAND = {}; { const right = {}; for (const [c, r] of MAIN) { right[r] = Math.max(right[r] ?? 0, c); BAND[r] = [Math.min(BAND[r]?.[0] ?? 99, c), right[r]]; } for (const [c, r] of MAIN) ZONE.set(key(...cell([c, r])), r < -14 || (r < -9 && c > 39) ? 'n' : r < 12 && right[r] - c < 4 ? 'e' : r < 1 ? 'm' : 's'); for (const [, l] of ISLES) for (const p of l) ZONE.set(key(...cell(p)), 'i'); }
export const zoneOf = (i, j) => ZONE.get(key(i, j)), ISLE = [...ZONE.keys()].map(k => k.split(',').map(Number));
// 海岸線：每一排最左、最右那一格的中心，跟上下排平均一下，就不會一格一格凸出來
export const COAST = (() => { const rows = {}; for (const [c, r] of MAIN) (rows[r] ??= []).push(c); const R = Object.keys(rows).map(Number).sort((a, b) => a - b), side = f => R.map((r, k) => [R.slice(Math.max(0, k - 1), k + 2).reduce((s, q) => s + f(...rows[q]), 0) / R.slice(Math.max(0, k - 1), k + 2).length, r]); return [...side(Math.min), ...side(Math.max).reverse()].map(([c, r]) => spot(c, r)); })();
export const SEA = hug(spot(40, -1), [...ends(ISLE), ...[[53, -9], [54, -1], [53, 8]].map(p => spot(...p))], 3.8, 3.2);

// ---------- 松果新城：買到、抽到的大型建築。從靠校園這一邊開始蓋 ----------
// 兩條大道十字交叉，交叉口是圓環（CORE 是正中間那一格）。松果大道從中大正門一直通到最西邊，機場大道從機場一直通到最南邊；高鐵高架底下那一排留成公園道
export const DOORWAY = '1,10', CORE = [-12, 11], FRONT = [1, 11];   // FRONT：正門外面的廣場，左右各多一格、往外再一格
const town = (i, j, a = 9.4, b = 16.5) => ((i - j + 25) / a) ** 2 + ((i + j) / b) ** 2 <= 1, WHOLE = [], CITY = [];
const band0 = (i, j) => (Math.max(Math.abs(i - CORE[0]), Math.abs(j - CORE[1])) < 2 ? 'heart' : Math.abs(i - FRONT[0]) < 2 && (j === FRONT[1] || j === FRONT[1] + 1) ? 'front' : (j === CORE[1] && i > -30 && i < FRONT[0]) || (i === CORE[0] && j > 2 && j < 30) ? 'blvd' : j === CORE[1] + 2 && town(i, j) ? 'strip' : '');
for (let i = -26; i <= 0; i++) for (let j = 0; j <= 26; j++) if (town(i, j)) { WHOLE.push([i, j]); if (!band0(i, j)) CITY.push([i, j]); }
// 上面的機場、下面的車站：[中心 c, 中心 r, 半寬, 半高]
export const AIR = [-3, -25.5, 14, 5.4], HUB = [1, 28, 7, 4];
const corners = ([c, r, w, h]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => spot(c + a * w, r + b * h));
// 環狀公路，外面再一圈環島鐵路：鐵路在最外面，路從校園接到公路就不用過平交道
export const LOOP = hug(spot(6, 0), [...ends(CAMPUS), ...ends(WHOLE), ...SEA, ...corners(AIR), ...corners(HUB)], 5.6, 5.2, 160, .42);
const outset = (P, d) => P.map((p, k) => { const a = P[(k + P.length - 1) % P.length], b = P[(k + 1) % P.length], u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v); return [p[0] + v / l * d(p), p[1] - u / l * d(p)]; });
export const RAIL = outset(LOOP, ([x, y]) => 2.7 + (x + y > 0 ? 2.6 * Math.exp(-((((x - y) / PITCH - 1) / 8) ** 2)) : 0));   // 在下面的車站那裡往外多彎一點，站房才放得下
export const nearest = (P, x, y) => P.reduce((a, p) => { const d = Math.hypot(p[0] - x, p[1] - y); return d < a.d ? { d, p } : a; }, { d: 1e9 }), toLoop = (x, y) => nearest(LOOP, x, y);
// 高鐵：一條直線沿著新城的街道、經過站前，兩頭鑽進隧道
const HY = 14 * PITCH - ROAD / 2, cross = LOOP.flatMap((p, k) => { const q = LOOP[(k + 1) % LOOP.length]; return (p[1] < HY) !== (q[1] < HY) ? [p[0] + (q[0] - p[0]) * (HY - p[1]) / (q[1] - p[1])] : []; }).sort((a, b) => a - b);
export const HSR = [[cross[0] - 8.86, HY], [cross.at(-1) + 11, HY]];   // 左邊剛好停在隧道口，橋才不會蓋到山上
// 幾條主要的路：[起點, 終點]。校園四個方向接出去，不再每座地標拉一條
const at = (i, j) => [i * PITCH - ROAD / 2, j * PITCH - ROAD / 2], onto = (p, d) => { let k = 1e9; LOOP.forEach((a, n) => { const b = LOOP[(n + 1) % LOOP.length], u = b[0] - a[0], v = b[1] - a[1], w = d[0] * v - d[1] * u, t = w && ((a[0] - p[0]) * v - (a[1] - p[1]) * u) / w, s = w && ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / w; if (t > 0 && s >= 0 && s <= 1) k = Math.min(k, t); }); return [p[0] + d[0] * k, p[1] + d[1] * k]; };
const X = i => i * PITCH + 1, FAR_W = [X(-23), X(CORE[1])], FAR_S = [X(CORE[0]), X(22)], DOOR = [X(FRONT[0]), X(FRONT[1])], NORTH = spot(-3.4, -20.6), NW = spot(-17, -20.6);
// 兩條大道：一格寬，中間有分隔島
export const BLVD = [[[X(FRONT[0]) - 1.9, X(CORE[1])], FAR_W], [[X(CORE[0]), X(3)], FAR_S]];
// 校門：正門、後門、東側門（去模型園區）、南側門（去車站）、北側門（去機場）。後面兩條是大道接到環狀公路
export const WAYS = [[DOOR, onto(DOOR, [0, 1])], [at(-6, 6), [X(CORE[0]) + 1, at(-6, 6)[1]]], [spot(11.6, -.5), spot(33.4, -.5)], [spot(1, 12.4), onto(spot(1, 12.4), [1, 1])], [spot(-3, -9.4), spot(-3, -20.6)], [spot(43, -4.5), onto(spot(43, -4.5), [1, -1])],
  [FAR_W, onto(FAR_W, [-1, 0])], [FAR_S, onto(FAR_S, [0, 1])], [[X(CORE[0]), X(3)], NORTH], [spot(-3, -20.6), NW, onto(NW, [-1, 0])]];
export const GATES = { back: WAYS[1][0], east: WAYS[2][0], south: WAYS[3][0], north: WAYS[4][0] };

// ---------- 兩個新的城區：右下靠海的松果港、右上在天文台和機場旁邊的鹿林星城 ----------
// 跟新城一樣兩條大道十字交叉、中間一座圓環。core：圓環那一格；ew、ns：兩條大道的兩頭；at：範圍的中心（c, r）和半寬、半高
// 用的是本來就能蓋的空地，每一塊的號碼都不變，蓋好的不會搬家；變成大道和圓環的那幾格（PAVED）不能再蓋，原本在上面的 core.js 會另外找地方
export const WARDS = { port: { core: [19, 3], ew: [11.1, 30.4], ns: [-3, 10.2], at: [17.5, 23.5, 16, 11.5] }, lulin: { core: [-5, -27], ew: [-10, .4], ns: [-35.6, -17], at: [24, -31.5, 14, 11] } };
for (const w of Object.values(WARDS)) { const [i, j] = w.core; w.mid = [X(i), X(j)]; w.roads = [[[X(w.ew[0]), X(j)], [X(w.ew[1]), X(j)]], [[X(i), X(w.ns[0])], [X(i), X(w.ns[1])]]]; }
// 接到別條路的小路：港口往環狀公路、往車站廣場、往校園南邊那條；星城往環狀公路兩個口、往機場前面
const [PW, PL] = WARDS.port.roads, [LW, LN] = WARDS.lulin.roads, PX = 12 * PITCH - ROAD / 2;
WARDS.port.links = [[PW[1], onto(PW[1], [1, 0])], [PL[1], spot(8.2, 30.2), spot(1, 30.2)], [[PX, 10 * PITCH - ROAD], [PX, PX - PITCH]]];
WARDS.lulin.links = [[LW[0], onto(LW[0], [-1, 0])], [LN[0], onto(LN[0], [0, -1])], [LN[1], spot(10.6, -20.6), spot(-3, -20.6)]];

// ---------- 車子繞的路 ----------
// 一段一段中線接起來，靠右邊開（每一段離中線多遠），轉角磨圓。每一條都是一圈，車才不會開到一半不見
const right = (P, d) => P.map((p, k) => { const n = (a, b) => { const u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v) || 1; return [-v / l, u / l]; }, e = n(P[Math.max(0, k - 1)], P[Math.max(1, k)]), f = n(P[Math.min(P.length - 2, k)], P[Math.min(P.length - 1, k + 1)]), x = e[0] + f[0], y = e[1] + f[1], l = Math.hypot(x, y) || 1, m = d / Math.max(.5, (x * e[0] + y * e[1]) / l); return [p[0] + x / l * m, p[1] + y / l * m]; });   // 轉角照兩邊的夾角往外推，兩個方向的車才不會在轉角貼在一起
const C0 = [X(CORE[0]), X(CORE[1])], round = (a, b, r, C = C0) => Array.from({ length: 13 }, (_, k) => { const q = (a + (b - a) * k / 12) * Math.PI / 180; return [C[0] + Math.cos(q) * r, C[1] + Math.sin(q) * r]; });   // 圓環：從哪個方向進、從哪個方向出，逆時針繞；r 是靠裡面還是外面；C 是哪一座
const near0 = p => LOOP.reduce((a, q, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < a[0] ? [d, k] : a; }, [1e9, 0])[1], along = (a, b, way) => { const n = LOOP.length, i = near0(a), j = near0(b), out = []; for (let k = i; k !== j; k = (k + way + n) % n) out.push(LOOP[k]); return out.slice(1); };   // 環狀公路上從 a 走到 b：way 1 順時針、-1 逆時針
const trip = legs => { const P = legs.flatMap(([l, d]) => right(l, d)), Q = [...P, P[0]], cum = [0]; for (let i = 1; i < Q.length; i++) cum.push(cum[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const len = cum.at(-1), n = Math.round(len / .5); let k = 0, out = Array.from({ length: n }, (_, m) => { const s = m / n * len; while (cum[k + 1] <= s) k++; const u = (s - cum[k]) / (cum[k + 1] - cum[k] || 1); return [Q[k][0] + (Q[k + 1][0] - Q[k][0]) * u, Q[k][1] + (Q[k + 1][1] - Q[k][1]) * u]; }); for (let r = 0; r < 7; r++) out = out.map((p, m) => { const a = out[(m + n - 1) % n], b = out[(m + 1) % n]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; }); return out; };
const [MJ, WJ, SJ, AJ] = [WAYS[0][1], WAYS[6][1], WAYS[7][1], WAYS[9][2]], [cx, cy] = C0, E1 = [cx + 3, cy], W1 = [cx - 3, cy], S1 = [cx, cy + 3], N1 = [cx, cy - 3], TOP = [cx, X(3)], LANE = .4, SIDE = .25, IN = .27, L0 = i => i * PITCH - ROAD / 2, AV = X(1), IN0 = [DOOR[0], DOOR[1] + 1];   // IN：環狀公路靠裡面那一線，外線留給一直繞的車
// 橢圓草坪那個圓環：兩頭半圓、中間兩段直的，跟 grounds.js 畫的同一個形狀。從哪個方向到哪個方向，逆時針
const [OX, OY] = [AV, 5 * PITCH + 1], OK = 2.62, ringway = (a, b, r) => Array.from({ length: 21 }, (_, k) => { const q = (a + (b - a) * k / 20) * Math.PI / 180, c = Math.cos(q); return [OX + (Math.abs(c) < .02 ? 0 : Math.sign(c) * OK) + c * r, OY + Math.sin(q) * r]; });
const [pc, lc] = [WARDS.port.mid, WARDS.lulin.mid], PE = WARDS.port.links[0][1], HS = WAYS[3][1], LE = WARDS.lulin.links[0][1], LT = WARDS.lulin.links[1][1];
export const TRIPS = [
  [[[DOOR, E1], LANE], [round(0, -270, 2.5), 0], [[S1, FAR_S], LANE], [[FAR_S, SJ], SIDE], [along(SJ, MJ, -1), IN], [[MJ, DOOR], SIDE]],   // 正門 → 松果大道 → 圓環 → 南門 → 環狀公路 → 回正門
  [[[SJ, FAR_S], SIDE], [[FAR_S, S1], LANE], [round(90, 0, 3.1), 0], [[E1, DOOR], LANE], [[DOOR, MJ], SIDE], [along(MJ, SJ, 1), IN]],   // 反過來
  [[[WJ, FAR_W], SIDE], [[FAR_W, W1], LANE], [round(180, -90, 2.8), 0], [[N1, TOP], LANE], [[TOP, NORTH, NW, AJ], SIDE], [along(AJ, WJ, -1), IN]],   // 西門 → 圓環 → 機場 → 環狀公路
  [[[AJ, NW, NORTH, TOP], SIDE], [[TOP, N1], LANE], [round(-90, -180, 3.1), 0], [[W1, FAR_W], LANE], [[FAR_W, WJ], SIDE], [along(WJ, AJ, 1), IN]],
  // 校園裡面：正門進來，沿著中大路到橢圓草坪的圓環，從上面出去，繞宿舍那一區，再回圓環、從正門出去。操場、球場、湖和擂台旁邊都不開進去
  [[[IN0, [AV, OY + 1.7]], .28], [ringway(90, -90, 1.33), 0], [[[L0(2), OY - 1.6], [L0(2), L0(4)], [L0(-3), L0(4)], [L0(-3), L0(5)], [OX - 4.4, L0(5)]], .15], [ringway(-112, -270, 1.33), 0], [[[AV, OY + 1.7], IN0], .28]],
  // 正門進來，圓環繞一整圈就出去
  [[[IN0, [AV, OY + 1.7]], .28], [ringway(90, -90, 1.03), 0], [ringway(-90, -270, 1.03), 0], [[[AV, OY + 1.7], IN0], .28]],
  // 松果港：環狀公路 → 碼頭大道 → 圓環 → 往校園那條小路 → 穿過車站廣場回環狀公路；反過來的從車站廣場進港，再從大道出去
  [[[PE, PW[1]], SIDE], [[PW[1], [pc[0] + 3, pc[1]]], LANE], [round(0, -180, 2.8, pc), 0], [[[pc[0] - 3, pc[1]], [PX, pc[1]]], LANE], [[[PX, pc[1] + 1], [PX, PX - PITCH], HS], SIDE], [along(HS, PE, -1), IN]],
  [[[HS, spot(1, 30.2), spot(8.2, 30.2), PL[1]], SIDE], [[PL[1], [pc[0], pc[1] + 3]], LANE], [round(90, 0, 3.1, pc), 0], [[[pc[0] + 3, pc[1]], PW[1]], LANE], [[PW[1], PE], SIDE], [along(PE, HS, 1), IN]],
  // 鹿林星城：環狀公路 → 星光大道 → 圓環 → 機場前面 → 回環狀公路；反過來的從機場進城，從最上面出去
  [[[LE, LW[0]], SIDE], [[LW[0], [lc[0] - 3, lc[1]]], LANE], [round(-180, -270, 2.8, lc), 0], [[[lc[0], lc[1] + 3], LN[1]], LANE], [[LN[1], spot(10.6, -20.6), spot(-3, -20.6), NW, AJ], SIDE], [along(AJ, LE, 1), IN]],
  [[[AJ, NW, spot(-3, -20.6), spot(10.6, -20.6), LN[1]], SIDE], [[LN[1], [lc[0], lc[1] + 3]], LANE], [round(90, -90, 3.1, lc), 0], [[[lc[0], lc[1] - 3], LN[0]], LANE], [[LN[0], LT], SIDE], [along(LT, AJ, -1), IN]],
].map(trip);

const SITES = new Set([...CITY, ...ISLE].map(p => key(...p)));
// 環狀公路裡面、離路和鐵路夠遠的空地：平常是樹林，想蓋就能蓋。離路多遠算夠，看路是不是跟格子平行
const within = (P, x, y) => { let on = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [p, q] = P[a], [u, v] = P[b]; if ((q > y) !== (v > y) && x < (u - p) * (y - q) / (v - q) + p) on = !on; } return on; };
const gap = ([a, b], [c, d], x, y) => { const u = c - a, v = d - b, k = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); return Math.hypot(a + u * k - x, b + v * k - y); };
const WILD = (() => {
  const out = [], far = (P, x, y) => { let m = 1e9; for (const p of P) { const u = p[0] - x, v = p[1] - y, d = u * u + v * v; if (d < m) m = d; } return Math.sqrt(m); }, box = ([c, r, w, h], x, y) => Math.abs((x - y) / PITCH - c) < w + 1.3 && Math.abs((x + y - 2) / PITCH - r) < h + 1.6;
  const lines = [[HSR, 2], ...BLVD.map(l => [l, 2.4]), ...WAYS.map(l => [l, l.length < 3 && (Math.abs(l[0][0] - l[1][0]) < .1 || Math.abs(l[0][1] - l[1][1]) < .1) ? 1.3 : 2.1])].flatMap(([l, d]) => l.slice(1).map((q, n) => [l[n], q, d]));
  for (let i = -40; i <= 40; i++) for (let j = -40; j <= 40; j++) { if (inside(i, j) || SITES.has(key(i, j)) || band0(i, j)) continue; const x = X(i), y = X(j); if (!within(LOOP, x, y) || within(SEA, x, y) || box(AIR, x, y) || box(HUB, x, y) || far(LOOP, x, y) < 2.8 || far(METRO, x, y) < 2.4 || far(SEA, x, y) < 2.7 || lines.some(([a, b, d]) => gap(a, b, x, y) < d)) continue; out.push([i, j]); }
  // 新城外圍那一圈排前面：校園的建地滿了，房子先往那裡蓋。其他的從校園旁邊往外
  const edge = ([i, j]) => town(i, j, 12.6, 20.5) && i - j < -17, far0 = p => (edge(p) ? Math.hypot(p[0] + 4, p[1] - 5) : 99 + Math.hypot(p[0], p[1] - 1)); return out.sort((a, b) => far0(a) - far0(b));
})();
const PAVED = new Set(WILD.filter(([i, j]) => Object.values(WARDS).some(w => Math.max(Math.abs(i - w.core[0]), Math.abs(j - w.core[1])) < 2 || [...w.roads.map(l => [l, 2.4]), ...w.links.map(l => [l, 1.3])].some(([l, d]) => l.slice(1).some((q, n) => gap(l[n], q, X(i), X(j)) < d)))).map(p => key(...p)));
for (const w of Object.values(WARDS)) { BLVD.push(...w.roads); WAYS.push(...w.links); }   // 空地的號碼照沒有這些路的時候算，所以現在才加
export const shut = n => PAVED.has(cellOf(n)), band = (i, j) => band0(i, j) || (PAVED.has(key(i, j)) ? 'blvd' : '');   // shut：第 n 塊建地被大道或圓環用掉了
// 校園外面這些地，大型建築和小房子都能放，一格不是一座大的，就是四棟小的
export const OUTER = WILD.filter(p => !PAVED.has(key(...p))); const FREE = new Set(OUTER.map(p => key(...p)));
export const wardOf = (i, j) => (FREE.has(key(i, j)) ? Object.keys(WARDS).find(k => { const [c, r, w, h] = WARDS[k].at; return ((i - j - c) / w) ** 2 + ((i + j - r) / h) ** 2 <= 1; }) : undefined), QUARTER = OUTER.filter(p => wardOf(...p));
export const kind = (i, j) => (inside(i, j) ? NAME[letter(i, j)] : SITES.has(key(i, j)) ? 'site' : FREE.has(key(i, j)) ? 'free' : Math.max(Math.abs(i), Math.abs(j)) > 45 ? 'lots' : band(i, j) || 'wood');
// 天文台在星座廣場的正中間，外圈十二格一格放一座星宮，照星座的順序繞一圈；別的東西不能放
export const DOME = [-1, -11], SEAT = Object.fromEntries([['ycapri', 0, -2], ['yaqua', 1, -2], ['ypisce', 2, -1], ['yaries', 2, 0], ['ytauru', 2, 1], ['ygemin', 1, 2], ['ycance', 0, 2], ['yleo', -1, 2], ['yvirgo', -2, 1], ['ylibra', -2, 0], ['yscorp', -2, -1], ['ysagit', -1, -2]].map(([id, a, b]) => [id, [DOME[0] + a, DOME[1] + b]]));
// 正門那一格是車子進出的地方，只有正門自己能放
export const canSit = (i, j, id) => SEAT[id]?.join() === key(i, j) || (kind(i, j) === 'site' && (key(i, j) !== DOORWAY || id === 'gate')) || kind(i, j) === 'free';
// 大型建築從哪裡開始放：先校園裡的空位，再來新城（靠校園的先），最後才是模型園區剩下的
export const BLOCKS = [...CAMPUS.filter(p => kind(...p) === 'site').sort((a, b) => Math.hypot(a[0] - .5, a[1] - 1) - Math.hypot(b[0] - .5, b[1] - 1)), ...CITY.sort((a, b) => Math.hypot(a[0] + 4, a[1] - 5) - Math.hypot(b[0] + 4, b[1] - 5)), ...ISLE];
export const inCity = (i, j) => !inside(i, j) && !ZONE.has(key(i, j)) && SITES.has(key(i, j));
// 同一種連在一起的（田徑場、湖）當成一大塊畫：[種類, i, j, 幾格寬, 幾格深]
export const AREAS = ['T', 'C', 'S', 'B', 'L', 'W', 'F', 'O', 'A', 'k', 'V'].map(c => { const l = CAMPUS.filter(([i, j]) => letter(i, j) === c), a = Math.min(...l.map(x => x[0])), b = Math.min(...l.map(x => x[1])); return [NAME[c], a, b, Math.max(...l.map(x => x[0])) - a + 1, Math.max(...l.map(x => x[1])) - b + 1]; });

// 第 n 塊建地在哪：校園裡從重訓室旁邊開始，校園滿了才往新城外圍蓋。校園變大以前就有的那一塊（8 × 12 格）排最前面，蓋好的房子才不會自己搬家
const LOTS = [], push = ([i, j]) => { for (const [x, y] of [[0, 1], [1, 0], [1, 1], [0, 0]]) LOTS.push({ x: i * PITCH + x, y: j * PITCH + y, i, j }); };
const first = ([i, j]) => i > -4 && i < 5 && j > -5 && j < 8;
CAMPUS.filter(([i, j]) => kind(i, j) === 'lots').sort((a, b) => first(b) - first(a) || Math.hypot(a[0] - .9, a[1] - 1.4) - Math.hypot(b[0] - .9, b[1] - 1.4)).forEach(push);
export const HOMEY = LOTS.length;   // 校園裡有幾塊建地
WILD.forEach(push); BLOCKS.filter(p => inCity(...p)).forEach(push);   // 新的地一律接在後面，前面的號碼不能動。新城留給大型建築，所以自動蓋的房子最後才輪到它
export const YARD = LOTS.length;   // 一共有幾塊建地可以選
let ring = 46;
export function lot(n) { for (; LOTS.length <= n; ring++) for (let i = -ring; i <= ring; i++) for (const j of [-ring, ring]) push([i, j]); return LOTS[n]; }
export const lots = n => { lot(n - 1); return LOTS.slice(0, n); };
export const cellOf = n => { const { i, j } = lot(n); return key(i, j); };   // 第 n 塊建地在哪一格：一格放了大型建築，就不能再蓋小房子，反過來也一樣

// 中大的放在校園裡差不多的位置
export const HERE = { lulin: [-3, -4], dish: [0, -4], banyan: [-1, 2], cone: [0, 1], lake: [2, 0], creek: [-2, 3], library: [1, 3], taiji: [4, 2], gate: [1, 10], snack: [-1, 6], friend: [3, -2], oldli: [0, 4], song: [3, 4], zhixi: [-1, -1], kting: [2, 3], study: [-2, -1], nine9: [-2, -3], ihous: [-3, 4], girl4: [-3, 5], scoot: [0, 7],
  stele: [0, 8], ncu60: [2, 8], bstop: [2, 10], climb: [5, -4], yiren: [4, -2], sci1d: [1, -4], radar: [4, 4] };
// 台灣各地的，照真的經緯度分到最近的一格，排好就記下來：以後再加新的，已經在的都不會搬
const KEPT = Object.fromEntries('color 14 -33,haime 14 -32,kltow 15 -31,tofur 13 -34,chaoj 13 -35,taipei101 15 -29,gondo 16 -28,ferri 14 -30,redhs 14 -29,north 13 -30,tpacs 12 -31,yuanh 13 -31,beili 11 -31,jiufen 15 -33,queen 12 -34,fort 10 -32,lantern 16 -30,danji 11 -30,shifen 16 -31,bitan 15 -28,lover 10 -31,houto 15 -32,layer 15 -34,wulai 16 -27,laome 11 -34,yingg 13 -28,goldw 14 -34,sanxi 14 -27,daxi 13 -27,shime 14 -26,lala 16 -26,yongn 10 -28,hengs 11 -28,airpt 10 -30,hsinchu 11 -27,hstat 12 -26,neiwa 14 -25,scale 10 -27,smang 15 -26,longteng 13 -24,sheng 13 -25,gongw 12 -25,hakka 11 -25,cowra 11 -24,gaomei 12 -22,opera 14 -22,pavil 15 -23,tcsta 16 -21,dinos 14 -23,ballp 13 -23,luces 13 -21,green 13 -22,miyah 15 -22,round 14 -21,fangy 15 -18,budda 15 -20,husen 13 -20,lukan 14 -20,sunmoon 18 -21,jade 20 -19,wulin 17 -24,sheep 17 -23,bambo 18 -19,paper 16 -23,xiang 17 -21,centr 17 -22,jiji 18 -20,gondl 18 -22,truss 16 -19,puppe 16 -18,beigu 16 -16,gukng 17 -18,jhsha 18 -18,alishan 20 -18,tropic 18 -16,clouds 19 -17,heel 18 -15,sunto 19 -16,fenqi 19 -18,palac 17 -16,hinok 18 -17,chihkan 20 -14,salt 18 -13,anping 19 -13,eterl 21 -11,hayas 20 -13,mangr 19 -12,chime 22 -11,confu 21 -13,zeela 20 -12,tiger 23 -11,weiwu 25 -11,dolig 24 -11,moonw 22 -12,grand 25 -9,kpopm 24 -10,takao 22 -10,cijin 24 -9,eluanbi 30 -8,hengc 28 -9,haish 28 -8,liuli 25 -12,jians 29 -8,dapng 27 -9,sailr 30 -7,lanyang 17 -31,taipi 17 -27,luodo 18 -27,dongs 18 -28,match 17 -28,taroko 18 -26,cliff 19 -26,sixty 23 -18,qxtan 20 -24,saoba 22 -20,carpl 19 -24,sugar 21 -22,sanxian 24 -18,balloon 25 -15,duol 27 -11,chish 24 -17,uphil 26 -15,jialu 26 -14,longs 13 -29,tastr 12 -30,sulfr 12 -32,elepm 15 -30,calla 11 -32,linfg 14 -28,trunk 14 -35,candl 12 -33,sandi 15 -35,agena 13 -33,baish 10 -29,crabw 10 -26,nfang 18 -29,dajia 11 -23,hlbrg 14 -24,apple 16 -25,wkung 14 -19,sugtr 16 -20,sevnc 19 -20,woodm 12 -24,hubri 17 -17,saltp 18 -14,firew 20 -16,wusht 20 -15,tainm 21 -12,pier2 23 -10,tw85b 25 -10,umbrm 23 -13,qisha 22 -13,longp 29 -9,wangc 26 -9,shiti 22 -21,lints 20 -22,beina 25 -14,baxia 23 -20,donge 25 -17,klisl 10 -38,turtle 21 -34,chinbe 4 -25,tears 4 -26,dongy 3 -25,deers 4 -24,mazus 5 -24,djulh 5 -23,kinmen 10 -15,jugua 10 -16,deyue 11 -17,kmbri 9 -15,zhais 11 -16,jiang 9 -14,penghu 16 -8,pengb 14 -8,kuibi 16 -9,basal 16 -7,whalc 15 -9,rainp 17 -8,vase 23 -5,ludao 29 -19,zhaor 30 -19,canoe 32 -15'.split(',').map(s => s.split(' ')).map(([id, i, j]) => [id, [+i, +j]]));
export function homes(marks) {
  const out = {}, used = new Set(); for (const [id] of marks) { const p = HERE[id] || KEPT[id]; if (p) { out[id] = p; used.add(p.join()); } }
  for (const [id] of marks) if (!out[id]) { out[id] = ISLE.find(p => !used.has(p.join())); used.add(out[id].join()); }   // 還沒排位子的新地標：先放園區的第一個空位
  return out;
}
