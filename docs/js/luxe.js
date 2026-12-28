// 月奢華松果箱：用鑽石抽。一個月一箱五十格抽屜，抽過的不會再出現；典藏賞是另外擲的，每一抽 0.5%，第五十抽 5%，沒有保底；整箱開完給一片拼圖，十二片換一樣
// 存檔跟其他抽獎放在一起：st.draw = { luxe2612: { 7: 'c300', 57: 'lca12' } }。1–50 是哪一格抽屜，自己挑的；50 加上第幾抽，是那一抽多掉的典藏賞
import { ymd } from './core.js';
import { two } from './moons.js';

export const CELLS = 50, COST = 10, ODDS = .005, FINAL = .05, MOST = 10, FULL = 'g100';   // 幾格、一抽幾顆鑽石、典藏賞的機率、最後一抽的機率、一次最多幾抽、這個月的典藏賞都有了又中的時候給什麼
const many = (id, n) => Array(n).fill(id);
// 四十一格一樣的：鑽石一共 100 顆，剛好抵十抽
const PLAIN = ['g30', ...many('g15', 2), ...many('g5', 8), ...many('x4', 3), ...many('s1', 3), ...many('k1', 4), ...many('c500', 4), ...many('c300', 8), ...many('c200', 8)];
export const SPARE = { lt: 20, lb: 15 };   // 明年同一個月再抽到有過的東西，換成幾顆鑽石：主題 20、背景 15，其他 10
// 每個月 [箱子的名字, 一句話, 三個顏色, 兩套高級套裝, 髮型, 小隊的貴賓]。車站、列車、汽車、主題、背景、動作的代號後兩位都是月份；致敬的東西有的是飾品、有的是動作
const ROWS = [
  ['石榴紅', '抽屜一打開，紅色的光先跑出來', ['#5A0E1E', '#E2304A', '#FFB0B8'], ['acu01', 'yiyi01'], 'ahcom', 'vip01'],
  ['紫水晶', '鑰匙轉到底，會聽到石頭裂開的聲音', ['#2E1458', '#9A6AF2', '#E4CCFF'], ['acu02', 'yiyi02'], 'yhbun', 'vip02'],
  ['海藍寶', '每一格都有一點點海浪的聲音', ['#0E3A56', '#35BBD2', '#CFF6FF'], ['acu03', 'yiyi03'], 'yhwav', 'vip03'],
  ['白鑽', '光照進去，會在牆上變成七個顏色', ['#2A3860', '#8FB4F0', '#FFFFFF'], ['acu04', 'yiyi04'], 'ahslk', 'vip04'],
  ['祖母綠', '最底下那格，好像有東西在長', ['#0E3A2A', '#3BC07E', '#CFFBE0'], ['acu05', 'yiyi05'], 'yhbob', 'vip05'],
  ['珍珠', '裡面鋪著黑色絲絨，東西都是暖的', ['#3A3458', '#C9BEF2', '#FFFDF6'], ['acu06', 'yiyi06'], 'ghdye', 'vip06'],
  ['紅寶石', '拉開的時候手會抖，那是心跳', ['#4A0818', '#FF3A5A', '#FFD0D6'], ['acu07', 'yiyi07'], 'shdye', 'vip07'],
  ['橄欖石', '這一箱是從天上掉下來的', ['#24320E', '#A8D04A', '#F2FFC8'], ['ncugirl01', 'ncuboy01'], 'ahwlf', 'vip08'],
  ['藍寶石', '關燈以後，抽屜縫裡還是藍的', ['#101E58', '#4A7CF0', '#CFE0FF'], ['ncumu01', 'ncuen01'], 'yhhlf', 'vip09'],
  ['蛋白石', '從左邊看是粉紅色，從右邊看是綠的', ['#3A2A50', '#F29AC4', '#CFF6E8'], ['ncugirl02', 'ncuboy02'], 'ahdye', 'vip10'],
  ['黃水晶', '有幾格會放電，記得戴手套', ['#4A2E0E', '#F2B632', '#FFF3C0'], ['ncumu02', 'ncuen02'], 'yhdye', 'stride'],
  ['丹泉石', '一年的最後一箱，每一格都包了緞帶', ['#141A4E', '#5F74DC', '#BFF0E4'], ['acu08', 'yiyi08'], 'xhglw', 'stvogu'],
];
const POSED = new Set(['03', '08', '09', '10', '22', '26', '29', '30', '32']);   // 二十四張素描裡，做成動作的這幾張；其他是戴的
const ode = no => (POSED.has(no) ? 'p' : '') + `ode${no}`;
export const BOXES = ROWS.map(([name, say, ink, wear, hair, vip], m) => { const mm = two(m), keep = [`lta${mm}`, `ltb${mm}`, `lba${mm}`, `lbb${mm}`, ode(mm), ode(String(m + 21)), `pduo${mm}`, hair, vip]; return { m, name, say, ink, prime: [`lca${mm}`, `ltr${mm}`, `lst${mm}`, ...wear], keep, rows: [...keep, ...PLAIN] }; });
export const luxeAt = (y, m) => { const from = ymd(new Date(y, m, 1)), to = ymd(new Date(y, m + 1, 1)); return { ...BOXES[m], y, from, to, key: `luxe${from.slice(2, 4)}${from.slice(5, 7)}` }; };   // 起訖跟每月松果箱一樣：一號到月底
export const luxeNow = (now = Date.now()) => { const d = new Date(now); return luxeAt(d.getFullYear(), d.getMonth()); };
export const isLuxe = key => /^luxe\d{4}$/.test(key), ofLuxe = key => luxeAt(2000 + +key.slice(4, 6), +key.slice(6) - 1);
const dice = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
// 這一箱抽到哪：used 抽了幾格、left 還剩哪些、hits 掉過的典藏賞 { 第幾抽: 什麼 }
export function luxeState(st, box) {
  const d = st.draw[box.key] || {}, ids = Object.entries(d), out = ids.filter(([n]) => +n <= CELLS).map(([, id]) => id), left = [...box.rows]; for (const id of out) { const i = left.indexOf(id); if (i >= 0) left.splice(i, 1); else left.pop(); }   // 兩台手機各抽各的，合起來會多出一樣的，就從最普通的扣
  return { used: out.length, left: left.slice(0, CELLS - out.length), hits: Object.fromEntries(ids.filter(([n]) => +n > CELLS).map(([n, id]) => [n - CELLS, id])) };
}
export const oddsAt = no => (no >= CELLS ? FINAL : ODDS);
// 開一格：先決定、先存檔，再播動畫。had 是已經有的東西，典藏賞只給還沒有的，五樣都有了就換成鑽石。cell 是挑哪一格，裡面是什麼打開才決定。rnd 給測試用
export function open(st, box, had, cell, rnd = dice) {
  const got = st.draw[box.key] ||= {}, { used, left } = luxeState(st, box), nth = used + 1; if (!left.length) return null;
  let no = cell; if (!(no >= 1 && no <= CELLS) || got[no]) { no = 1; while (got[no]) no++; }
  const id = got[no] = left[Math.floor(rnd() * left.length)], fresh = box.prime.filter(p => !had.has(p)), prime = rnd() < oddsAt(nth) ? got[CELLS + nth] = fresh.length ? fresh[Math.floor(rnd() * fresh.length)] : FULL : '';
  return { no, nth, id, prime };
}
export const spareOf = id => SPARE[id.slice(0, 2)] || 10;
// 哪個月的箱子抽得到這樣東西（套裝自己的姿勢也算）：{ m, prime: 是不是典藏賞 }
export const monthOf = id => { const b = BOXES.find(b => b.keep.includes(id) || b.prime.some(p => along(p).includes(id))); return b && { m: b.m, prime: !b.keep.includes(id) }; };
// 套裝帶著自己的姿勢一起來（代號一樣，前面加 p）
export const along = id => (/^(acu|yiyi|ncu[a-z]+)0\d$/.test(id) ? [id, `p${id}`] : [id]);
const each = st => Object.entries(st.draw).filter(([k]) => isLuxe(k)), cells = d => Object.keys(d).filter(n => +n <= CELLS).length;
// 拼圖：整箱開完一次給一片，十二片換一樣自己挑的典藏賞，六十樣都可以挑。挑過什麼跟抽獎放在一起：st.draw.jigsaw0000 = { 1: 'lca03' }
export const PIECES = 12, JIG = 'jigsaw0000', PRIMES = BOXES.flatMap(b => b.prime);
export const jigsaw = st => { const full = each(st).filter(([, d]) => cells(d) >= CELLS).map(([k]) => k).sort(), took = Object.values(st.draw[JIG] || {}), have = full.length - took.length * PIECES; return { full, took, have: Math.max(0, have), ready: have >= PIECES }; };
export const claim = (st, had, id) => { const j = jigsaw(st); if (!j.ready || had.has(id) || !PRIMES.includes(id)) return false; (st.draw[JIG] ||= {})[j.took.length + 1] = id; return true; };
export const luxeIds = st => [...each(st).sort(([a], [b]) => a.localeCompare(b)).flatMap(([, d]) => Object.values(d)), ...Object.values(st.draw[JIG] || {})];
export const luxeSpent = st => each(st).reduce((n, [, d]) => n + cells(d), 0) * COST;
export const luxeKeys = st => luxeIds(st).filter(id => id === 'k1').length;
// 成就和稱號用的：一共幾抽、清空幾箱、典藏賞幾樣、最後一抽中過幾次、集滿過幾個月的典藏賞
export function luxeSum(st) {
  const all = each(st), hits = all.flatMap(([k, d]) => Object.entries(d).filter(([n]) => +n > CELLS).map(([n, id]) => [k, n - CELLS, id])), prime = new Set([...hits.map(h => h[2]), ...jigsaw(st).took].filter(id => id !== FULL));
  return { n: all.reduce((a, [, d]) => a + cells(d), 0), full: all.filter(([, d]) => cells(d) >= CELLS).length, prime: prime.size, last: hits.filter(h => h[1] === CELLS).length, sets: BOXES.filter(b => b.prime.every(p => prime.has(p))).length, first: hits.some(h => h[1] === 1) ? 1 : 0 };
}
