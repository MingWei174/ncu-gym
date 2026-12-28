// 松果賞：像一番賞那樣自己挑一張籤撕開。每張都有獎，整箱幾張、剩什麼都看得到；只能用練習換來的籤和金幣，沒有真錢
// 存檔只記「哪一箱的第幾張抽到什麼」：st.draw = { snow2612: { 7: 'g5' } }
import { SIGNS } from './signs.js';
import { GOODS } from './goods.js';
import { intake, monday, quests, weekly, ymd } from './core.js';
import { duetSpent, SIDES, sideOf } from './duet.js';
import { logins } from './login.js';
import { along, luxeIds, spareOf } from './luxe.js';
import { boxAt, rounds, turnCost, twice, WITH } from './union.js';

export const GIFT = 5, STAMPS = [[10, 'g15'], [20, 's1'], [30, 'g40'], [40, 's1']];   // 每次活動一進來先送幾張；集章：撕滿幾張另外送什麼
const many = (id, n) => Array(n).fill(id);
// 一箱的內容 [賞, 已經有的話換成幾顆鑽石, 獎品清單]。g5 是 5 顆鑽石，c200 是 200 金幣，s1 是彩虹種子，其他是東西的代號
// S 是隱藏賞，整箱只有一張。東西有 12 件以上開 60 張，不然 50 張，剩下的格子用金幣補滿。pal：這一箱的小隊員，換掉一格 100 金幣
const box = (a, b, c, d, e, s, pal) => { const n = 3 + c.length + d.length + e.length; return [['A', 40, [a]], ['B', 30, [b]], ['C', 20, c], ['D', 15, d], ['E', 10, pal ? [...e, pal] : e], ['F', 0, ['s1', 's1', ...many('g15', 4)]], ['G', 0, many('g6', 8)], ['H', 0, many('c200', 12)], ['I', 0, many('c100', (n > 11 ? 60 : 50) - n - 26 - !!pal)], ['S', 60, [s]]]; };
// runs：每次活動的 [第一天, 最後一天的隔天]。第二次以後就是復刻。last：撕走最後一張的人多拿的最後賞
export const EVENTS = {
  snow: { name: '冬夜松果賞', say: '雪球帶著一整箱冬天來了', runs: [['2026-12-25', '2027-01-11'], ['2027-12-28', '2028-01-17']], rows: box('puff', 'snowl', ['psnowm', 'pski', 'proll'], ['snowh', 'reind', 'globe', 'frost'], ['snowd', 'stwin'], 'bcabi'), last: 'tsnow', ink: '#1F4E86', bg: ['#E4F4FF', '#A9D6F5', '#5E9FD8'] },
  lion: { name: '新春松果賞', say: '年糕戴著獅頭來拜年', runs: [['2027-01-29', '2027-02-22']], rows: box('cake', 'lionl', ['pdrum', 'pluck', 'plion'], ['lionh', 'tang', 'crack', 'ruby'], ['liond', 'stluck'], 'bspar', 'mate01'), last: 'tlion', ink: '#8E1F1A', bg: ['#FFE9C2', '#F7B24A', '#D8402F'] },
  bloom: { name: '花見松果賞', say: '麻糬在樹下幫你佔好位子', runs: [['2027-03-12', '2027-04-06']], rows: box('mochi', 'bloml', ['ptoss', 'pdango', 'pbloom'], ['sakur', 'yuka', 'fanu', 'sakc'], ['blomd'], 'bthou', 'mate02'), last: 'tdusk', ink: '#8C2F52', bg: ['#FFF0F4', '#FBC6D6', '#EE8CAE'] },
  tung: { name: '桐花松果賞', say: '整座山都下起白色的雪', runs: [['2027-04-16', '2027-05-09']], rows: box('tungl', 'tungw', ['ptung', 'ptuns'], ['tungh', 'tungt', 'tungu'], ['tungd'], 'btung', 'mate03'), last: 'ttung', ink: '#2F6B3E', bg: ['#F6FBEF', '#CBE5B8', '#7DB56C'] },
  grad: { name: '畢業松果賞', say: '帽子往上丟，籤往右撕', runs: [['2027-05-14', '2027-06-03']], rows: box('gradl', 'gradw', ['pgrad', 'pgrdd'], ['gradn', 'gradt', 'gradu'], ['gradd', 'stgrad'], 'bgrad', 'mate04'), last: 'tgrad', ink: '#24508E', bg: ['#EAF3FF', '#A9CBF4', '#4C7FC8'] },
  boat: { name: '端午松果賞', say: '划完這一趟，粽子管飽', runs: [['2027-06-04', '2027-06-20']], rows: box('boatl', 'boatk', ['prow', 'pzong'], ['boath', 'boatt', 'boatu'], ['boatd'], 'bboat', 'mate05'), last: 'tboat', ink: '#14605A', bg: ['#E9F8EE', '#9AD9C2', '#2F9A8E'] },
  summ: { name: '盛夏松果賞', say: '芒果戴著墨鏡在池邊等你', runs: [['2027-07-02', '2027-07-25']], rows: box('mango', 'summl', ['psurf', 'pmeln', 'pcoco'], ['summh', 'summt', 'summu'], ['summd', 'stsumm'], 'bsumm', 'mate06'), last: 'tsumm', ink: '#0F6E94', bg: ['#FFF6D0', '#8FE0EE', '#2FA9D0'] },
  qixi: { name: '七夕松果賞', say: '約好一起練，就是我們的鵲橋', runs: [['2027-07-30', '2027-08-15']], rows: box('qixil', 'qixiw', ['pwish', 'prose'], ['qixih', 'qixit', 'qixiu'], ['qixid'], 'bqixi', 'mate07'), last: 'tqixi', ink: '#5A2F9A', bg: ['#F6E9FF', '#C9A9F4', '#6A4FC0'] },
  term: { name: '開學松果賞', say: '新學期第一堂課：深蹲', runs: [['2027-08-27', '2027-09-10']], rows: box('terml', 'termw', ['pread', 'pclas'], ['termh', 'termt', 'termu'], ['termd'], 'bterm', 'mate08'), last: 'tterm', ink: '#1F4A3A', bg: ['#F4F1E2', '#9CC7AE', '#3E7867'] },
  moon: { name: '中秋松果賞', say: '小月在月亮上搗麻糬', runs: [['2027-09-11', '2027-09-27']], rows: box('yutu', 'moonl', ['pmoon', 'pbbq', 'pmoch'], ['moonh', 'moont', 'moonu'], ['moond', 'stmoon'], 'bmoon', 'mate09'), last: 'tmoon', ink: '#7A4A12', bg: ['#FFF6DA', '#F6CC7A', '#5E5AA8'] },
  mapl: { name: '楓紅松果賞', say: '踩著落葉去泡溫泉', runs: [['2027-10-01', '2027-10-17']], rows: box('mapll', 'maplw', ['pleaf', 'ponsn'], ['maplh', 'maplt', 'maplu'], ['mapld'], 'bmapl', 'mate10'), last: 'tging', ink: '#8A3B1E', bg: ['#FFF1D6', '#F6B866', '#D2602F'] },
  spook: { name: '搗蛋松果賞', say: '南瓜戴著女巫帽來敲門', runs: [['2027-10-22', '2027-11-05']], rows: box('boo', 'spokl', ['pbroo', 'pghos', 'pspel'], ['spokh', 'spokt', 'spoku'], ['spokd', 'stspok'], 'bspok', 'mate11'), last: 'tspok', ink: '#4A2170', bg: ['#F4E6FF', '#B98BE0', '#5A3A92'] },
  sport: { name: '運動會松果賞', say: '聖火點起來了', runs: [['2027-11-12', '2027-11-28']], rows: box('sporl', 'sporw', ['psprn', 'pmedl'], ['sporh', 'sporv', 'sporu'], ['spord', 'stspor'], 'bspor', 'mate12'), last: 'tspor', ink: '#B8321F', bg: ['#FFF3E4', '#FFB98A', '#D8553A'] },
  xmas: { name: '聖誕松果賞', say: '薑餅剛出爐，還是熱的', runs: [['2027-12-10', '2027-12-27']], rows: box('ginge', 'xmasl', ['psack', 'pbell', 'picin'], ['xmash', 'xmast', 'xmasu'], ['xmasd'], 'bxmas', 'mate13'), last: 'txmas', ink: '#1F5A44', bg: ['#F2FBF4', '#8FCBA6', '#C4392F'] },
};
// ---------- 星座神祕賞：一個星座一箱、三十顆星，裡面八件限定。集滿八件，解開那個星座的隱藏稱號。x4 是星光寶箱，到魔王頁打開 ----------
const starry = (g, ...pal) => [['A', 80, [g[0]]], ['B', 50, [g[1]]], ['C', 40, [g[2]]], ['D', 25, [g[3], g[4]]], ['E', 20, g.slice(5)], ['F', 20, [...pal, 'x4', 'x4']], ['G', 0, many('s1', 3)], ['H', 0, ['g15', 'g15', ...many('g10', 3)]], ['I', 0, [...many('g3', 4), ...many('c150', 8 - pal.length)]]];
// shortcut: 每個星座排到 2031 年，到時候把 YEARS 加長
const YEARS = [2026, 2027, 2028, 2029, 2030], START = '2026-12-25', cross = s => s.from > s.to;
for (const [i, s] of Object.values(SIGNS).entries()) EVENTS[s.id] = { star: 1, price: 150, name: `${s.name}神祕賞`, say: s.say, ink: s.ink, bg: s.bg, last: 'g40', rows: starry(s.gifts, `mate${14 + i}`), runs: YEARS.map(y => [`${y}-${s.from}`, `${y + cross(s)}-${s.to}`]).filter(r => r[1] > START).map(([a, b]) => [a < START ? START : a, b]) };
// 已經開始的這一次，張數和價錢照開始那天的，撕到一半不能換規則
const FIRST = { snow2612: { price: 150, rows: [...EVENTS.snow.rows.slice(0, 5), ['F', 0, many('g10', 6)], ['G', 0, many('g3', 14)], ['H', 0, many('c200', 20)], ['I', 0, many('c100', 28)], EVENTS.snow.rows[9]] }, capri2612: { rows: starry(SIGNS.capri.gifts) } };
// 沒有活動的時候也抽得到：每個月換一箱。大型建築、誕生石毛色、花燈都跟著月份換，十二個月輪一圈
const GRAND = ['pirsh', 'dinop', 'arcad', 'clock', 'aquar', 'cryst', 'isle', 'gymtw', 'onsen', 'whale', 'launch', 'wheel'], SKIES = ['bauro', 'bflam', 'bbloo', 'bstor', 'bwarp', 'bsynt'];
const PINE = { id: 'pine', name: '每月松果箱', ink: '#5B3A1E' }, two = m => String(m + 1).padStart(2, '0');
// 每個月 [花, 誕生石, 看板的三個顏色]
export const MONTHS = [['水仙', '石榴石', '#F2FBF0', '#A9DBB9', '#3F8F78'], ['梅花', '紫水晶', '#FFF0F4', '#F2A3BA', '#A93A6A'], ['桃花', '海藍寶', '#FFF4F6', '#FBC0CE', '#DD7F9C'], ['牡丹', '鑽石', '#FFF0F9', '#F0A0CF', '#9C2F78'], ['石榴花', '祖母綠', '#FFF3E8', '#FFB08A', '#C4412A'], ['荷花', '珍珠', '#EDFCF6', '#93DCC9', '#2F8F8C'], ['蜀葵', '紅寶石', '#F8F1FF', '#CBA4F0', '#6A3DB4'], ['桂花', '橄欖石', '#FFFAE6', '#F5CF74', '#B87820'], ['菊花', '藍寶石', '#FFFCE8', '#F7D655', '#A87A14'], ['芙蓉', '蛋白石', '#FFF5F5', '#F5B5C2', '#B0547A'], ['茶花', '黃玉', '#FFF2EF', '#EE938C', '#96243A'], ['臘梅', '土耳其石', '#EEF6FF', '#9CC2EE', '#34609E']];
export const LAMPS = MONTHS.map((_, m) => `fl${two(m)}`);
const run = (id, i) => { const [from, to] = EVENTS[id].runs[i], key = id + from.slice(2, 4) + from.slice(5, 7); return { id, price: 350, ...EVENTS[id], ...FIRST[key], from, to, again: i > 0, key }; };
export const pine = (now = Date.now()) => {
  const d = new Date(now), m = d.getMonth(), from = ymd(new Date(d.getFullYear(), m, 1)), to = ymd(new Date(d.getFullYear(), m + 1, 1)), old = from < '2027';
  const [flower, stone, ...bg] = MONTHS[m]; return { ...PINE, m, bg, say: `${m + 1} 月的箱子：${flower}開了，誕生石是${stone}`, from, to, key: 'pine' + from.slice(2, 4) + from.slice(5, 7), price: old ? 150 : 200, last: 'g30',
    rows: [['A', 40, [GRAND[m]]], ['B', 30, [`gm${two(m)}`]], ['C', 15, [...many(LAMPS[m], 3), ...(old ? [] : [`mate${26 + m}`])]], ['D', 0, ['x4', 'x4']], ['E', 0, ['g15', 'g15', 's1', 's1']], ['F', 0, many('g6', 4)], ['G', 0, many('g4', 2)], ['H', 0, many('g2', 6)], ['I', 0, many('c100', 15 + old)], ['S', 60, [SKIES[m % 6]]]] };
};
const runsOf = star => Object.keys(EVENTS).filter(id => !!EVENTS[id].star === star).flatMap(id => EVENTS[id].runs.map((_, i) => run(id, i))).sort((a, b) => a.from.localeCompare(b.from));
export const RUNS = runsOf(false), STARS = runsOf(true), starNow = (now = Date.now()) => STARS.find(e => e.from <= ymd(now) && ymd(now) < e.to) || null;
export const onNow = (now = Date.now()) => RUNS.find(e => e.from <= ymd(now) && ymd(now) < e.to) || null;   // 現在的活動
export const coming = (now = Date.now()) => RUNS.filter(e => e.from > ymd(now));
export const size = ev => ev.rows.reduce((n, r) => n + r[2].length, 0);
export const gradeOf = (ev, id) => ev.rows.find(r => r[2].includes(id))?.[0] || '';
// 每一箱都講清楚是哪一年的：同一個節日，明年的獎不一定一樣
export const titled = ev => `${ev.from.slice(0, 4)} ${ev.name}`;
export const gradeName = gr => ({ S: '隱藏賞', last: '最後賞' }[gr] || (gr ? `${gr} 賞` : ''));
export const boxOf = key => (key.startsWith('pine') ? pine(+new Date(`20${key.slice(4, 6)}-${key.slice(6)}-15T12:00`)) : RUNS.find(e => e.key === key) || STARS.find(e => e.key === key));

// 免費籤從紀錄算：活動期間練一天 1 張，蛋白質吃夠、走滿 6,000 步各 2 天 1 張。用完才花金幣；之後又練出新的免費籤，金幣會自己退回來
export function tickets(st, ev) {
  const on = d => d >= ev.from && d < ev.to, used = Object.keys(st.draw[ev.key] || {}).length, walk = Object.keys(st.steps).filter(d => on(d) && st.steps[d] >= 6e3);
  const days = new Set([...st.sessions, st.active].filter(s => s?.sets.length).map(s => ymd(s.start)).filter(on)).size, fed = Object.keys(st.food).filter(d => on(d) && st.food[d].goal && intake(st.food[d].items).p >= st.food[d].goal);
  const crate = Object.values(st.chest).filter(v => /^t\d/.test(v) && v.slice(2) === ev.key).reduce((n, v) => n + +v[1], 0);   // 魔王寶箱開到的籤
  if (ev.star) {   // 星座賞的籤跟松果賞分開算：練一天一張、三個週任務都完成的那週兩張
    const get = weekly(st); let full = 0; for (let w = monday(+new Date(ev.from + 'T12:00')); ymd(w) < ev.to; w = monday(w + 7.5 * 864e5)) if (ymd(w) >= ev.from && w <= Date.now() && quests(st, w, get).every(q => q.done)) full++;
    const from = [['一開始送', 3], [`練一天 1 張（${days} 天）`, days], [`三個週任務都完成，那週 2 張（${full} 週）`, full * 2]], free = from.reduce((n, [, k]) => n + k, 0); return { from, free, used, spare: Math.max(0, free - used), paid: Math.max(0, used - free), left: size(ev) - used };
  }
  const from = [...(ev.id === 'pine' ? [['每個月送', 5], [`練 2 天 1 張（${days} 天）`, Math.floor(days / 2)]] : [['活動一開始送', GIFT], ...(ev.from < '2027' ? [[`練一天 2 張（${days} 天）`, days * 2], [`蛋白質吃夠一天 1 張（${fed.length} 天）`, fed.length], [`走滿 6,000 步一天 1 張（${walk.length} 天）`, walk.length]] : [[`練一天 1 張（${days} 天）`, days], [`蛋白質吃夠 2 天 1 張（${fed.length} 天）`, Math.floor(fed.length / 2)], [`走滿 6,000 步 2 天 1 張（${walk.length} 天）`, Math.floor(walk.length / 2)]])]), ['魔王的寶箱開到', crate]];
  const free = from.reduce((n, [, k]) => n + k, 0); return { from, free, used, spare: Math.max(0, free - used), paid: Math.max(0, used - free), left: size(ev) - used };
}
// 還在箱子裡的獎
export function pool(st, ev) {
  const out = Object.values(st.draw[ev.key] || {}), rows = ev.rows.map(([g, , ids]) => { const left = ids.filter(id => { const i = out.indexOf(id); if (i < 0) return true; out.splice(i, 1); return false; }); return { g, ids, left }; });
  for (const _ of out) rows.filter(r => r.g !== 'S' && r.left.length).at(-1)?.left.pop();   // 箱子換過內容：以前抽到、現在沒有的獎，從最普通的那一賞扣，剩下的張數才對
  return rows;
}
// 撕一張：先決定、先存檔，再播動畫，重新整理也不會重抽。rnd 給測試用
export function tear(st, ev, no, rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) {
  const mine = st.draw[ev.key] ||= {}, left = pool(st, ev).flatMap(r => r.left); if (mine[no] || !left.length || !(no >= 1 && no <= size(ev))) return null;
  return mine[no] = left[Math.floor(rnd() * left.length)];
}
// 抽到的東西加起來：東西、金幣、鑽石、彩虹種子。又抽到同一件，就照賞別換成鑽石；裝飾可以放很多個，所以先留著，玩家說要換才換
// more：每一種裝飾多的那幾個各值幾顆，貴的排前面。st.melt 記換掉了幾個；還沒有這一格的存檔，以前重複的都已經換掉了
export const small = id => GOODS[id]?.slot === 'deco', gone = (st, id, l) => Math.min(l.length, st.melt ? st.melt[id] || 0 : l.length), sumOf = l => l.reduce((a, b) => a + b, 0);
export function drawn(st) {
  const got = new Set(), had = new Set(Object.keys(st.own)), more = {}; let coin = 0, gem = 0, seed = 0, dupes = 0;
  const add = (id, dup = 0) => { const [, k, n] = id.match(/^([gcsx])(\d+)$/) || []; k === 'x' ? 0 : k === 'g' ? gem += +n : k === 'c' ? coin += +n : k ? seed += +n : got.has(id) || had.has(id) ? (dupes++, small(id) ? (more[id] ||= []).push(dup) : gem += dup) : got.add(id); };   // 自己買過的也算已經有
  for (const id of Object.values(st.chest)) if (!/^t\d/.test(id)) add(id);   // 魔王的寶箱。只開得到還沒有的，所以排最前面
  for (const key of Object.keys(st.draw).sort((a, b) => a.slice(-4).localeCompare(b.slice(-4)))) {
    const ev = boxOf(key); if (!ev) continue; const ids = Object.values(st.draw[key]);
    for (const id of ids) add(id, ev.rows.find(r => r[2].includes(id))?.[1]); if (ids.length >= size(ev)) add(ev.last, 60);
    if (ev.id !== 'pine' && !ev.star) for (const [n, id] of STAMPS) if (ids.length >= n) add(id);
  }
  for (const r of rounds()) for (const id of Object.values(st.draw[r.key] || {})) if (!boxAt(id)) for (const x of [id, ...WITH[id] || []]) add(x, twice(st, r));   // 三台扭蛋
  for (const id of st.prime || []) got.add(id);   // 石破花開：改規則那次補送的原色版
  for (const [k, d] of Object.entries(st.draw)) { const s = SIDES[sideOf(k)]; if (s) for (const id of Object.values(d)) if (id !== s.house && !/^k\d/.test(id)) add(id, 10); }
  for (const s of Object.values(SIDES)) if (got.has(s.hide[0])) for (const id of [s.stand, ...s.more]) got.add(id);   // 原色版的人物帶著平常站的姿勢來，花令月還有三個跟小狗小貓的
  for (const id of luxeIds(st)) if (!/^k\d/.test(id)) for (const x of along(id)) add(x, spareOf(id));   // 月奢華松果箱：套裝帶著自己的姿勢
  for (const id of logins(st).got) if (!/^[gkx]\d/.test(id)) add(id);   // 登入里程碑送的東西；鑽石、代幣、寶箱各自在別的地方算
  for (const id in more) { more[id].sort((a, b) => b - a); gem += sumOf(more[id].slice(0, gone(st, id, more[id]))); }
  return { got, coin, gem, seed, dupes, more };
}
// 有的那種裝飾，現在有幾個、換掉幾個；再換掉 k 個得幾顆（sell）、換回 k 個要幾顆（back）
export function copies(st, id, k = 1) { const l = drawn(st).more[id] || [], out = gone(st, id, l); return { n: 1 + l.length - out, out, sell: sumOf(l.slice(out, out + k)), back: sumOf(l.slice(Math.max(0, out - k), out)) }; }
// 有的東西：買的、抽到的、寶箱開到的
export const mine = st => new Set([...Object.keys(st.own), ...drawn(st).got]);
// 撕到過的隱藏賞 { 哪一箱: 什麼 }。每月松果箱的那幾張店裡也買得到，所以看的是籤，不是有沒有這件東西
export const veiled = st => Object.fromEntries(Object.keys(st.draw).flatMap(key => { const id = boxOf(key)?.rows.find(r => r[0] === 'S')?.[2][0]; return id && Object.values(st.draw[key]).includes(id) ? [[key, id]] : []; }));
export const again = (had, id, dup) => ({ dup: had && !small(id) ? dup : 0, more: had && small(id) });   // 又抽到一樣的：dup 是換成幾顆鑽石，more 是裝飾，先留著再問
// 一次撕好幾張，照號碼一張一張抽：前面剛抽到的，後面再抽到就算重複
export function pulls(st, ev, nos, rnd) { const s = structuredClone(st); return nos.flatMap(no => { const own = mine(s), id = tear(s, ev, no, rnd); return id ? [{ no, id, ...again(own.has(id), id, ev.rows.find(r => r[2].includes(id))[1]) }] : []; }); }
// 花在抽獎的金幣。過期的活動也要算，所以從存檔的箱子反推是哪一次
export const spent = st => Object.keys(st.draw).map(boxOf).filter(Boolean).reduce((n, ev) => n + tickets(st, ev).paid * ev.price, turnCost(st).coin + duetSpent(st));
// 還剩多久：首頁的按鈕和抽獎頁都用
export const daysTo = d => Math.max(0, Math.round((new Date(d + 'T00:00') - new Date(ymd() + 'T00:00')) / 864e5));
export const leftText = ev => { const n = daysTo(ev.to); return n > 1 ? `還有 ${n} 天` : `剩 ${Math.max(1, Math.ceil((new Date(ev.to + 'T00:00') - Date.now()) / 36e5))} 小時`; };
