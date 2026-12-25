// 松果賞：像一番賞那樣自己挑一張籤撕開。每張都有獎，整箱幾張、剩什麼都看得到；只能用練習換來的籤和金幣，沒有真錢
// 存檔只記「哪一箱的第幾張抽到什麼」：st.draw = { snow2612: { 7: 'g5' } }
import { intake, ymd } from './core.js';

export const PRICE = 150, GIFT = 3;   // 一張籤幾枚金幣、每次活動一進來先送幾張
const box = (a, b, c, d, e) => [['A', 40, [a]], ['B', 30, [b]], ['C', 20, c], ['D', 15, d], ['E', 10, [e]], ['F', 0, Array(6).fill('g5')], ['G', 0, Array(14).fill('g2')], ['H', 0, Array(20).fill('c200')], ['I', 0, Array(30).fill('c100')]];
// runs：每次活動的 [第一天, 最後一天的隔天]。第二次以後就是復刻
// rows：[賞, 已經有的話換成幾顆鑽石, 獎品清單]。g5 是 5 顆鑽石，c200 是 200 金幣，其他是東西的代號。最後一張撕開的人多拿 last
export const EVENTS = {
  snow: { name: '冬夜松果賞', say: '雪球帶著一整箱冬天來了', runs: [['2026-12-25', '2027-01-11']], rows: box('puff', 'snowl', ['psnowm', 'pski', 'proll'], ['snowh', 'reind', 'globe', 'frost'], 'snowd'), last: 'g30', ink: '#1F4E86', bg: ['#E4F4FF', '#A9D6F5', '#5E9FD8'], tag: '冬' },
  lion: { name: '新春松果賞', say: '年糕戴著獅頭來拜年', runs: [['2027-01-29', '2027-02-22']], rows: box('cake', 'lionl', ['pdrum', 'pluck', 'plion'], ['lionh', 'tang', 'crack', 'ruby'], 'liond'), last: 'g30', ink: '#8E1F1A', bg: ['#FFE9C2', '#F7B24A', '#D8402F'], tag: '春' },
  bloom: { name: '花見松果賞', say: '麻糬在樹下幫你佔好位子', runs: [['2027-03-12', '2027-04-06']], rows: box('mochi', 'bloml', ['ptoss', 'pdango', 'pbloom'], ['sakur', 'yuka', 'fanu', 'sakc'], 'blomd'), last: 'g30', ink: '#8C2F52', bg: ['#FFF0F4', '#FBC6D6', '#EE8CAE'], tag: '花' },
};
// 沒有活動的時候也抽得到：每個月換一箱新的
const PINE = { id: 'pine', name: '每月松果箱', say: '每個月一號換一箱新的', rows: [['A', 0, ['g30']], ['B', 0, ['g10', 'g10']], ['C', 0, ['g5', 'g5', 'g5']], ['D', 0, Array(4).fill('c500')], ['E', 0, Array(8).fill('c200')], ['F', 0, Array(22).fill('c50')]], last: 'g10', ink: '#5B3A1E', bg: ['#FFF3DC', '#F0C98B', '#C98B4A'], tag: '' };
const run = (id, i) => { const [from, to] = EVENTS[id].runs[i]; return { id, ...EVENTS[id], from, to, again: i > 0, key: id + from.slice(2, 4) + from.slice(5, 7) }; };
export const pine = (now = Date.now()) => { const d = new Date(now), from = ymd(new Date(d.getFullYear(), d.getMonth(), 1)), to = ymd(new Date(d.getFullYear(), d.getMonth() + 1, 1)); return { ...PINE, from, to, key: 'pine' + from.slice(2, 4) + from.slice(5, 7) }; };
const RUNS = Object.keys(EVENTS).flatMap(id => EVENTS[id].runs.map((_, i) => run(id, i))).sort((a, b) => a.from.localeCompare(b.from));
export const onNow = (now = Date.now()) => RUNS.find(e => e.from <= ymd(now) && ymd(now) < e.to) || null;   // 現在的活動
export const comingUp = (now = Date.now()) => RUNS.find(e => e.from > ymd(now)) || null;
export const size = ev => ev.rows.reduce((n, r) => n + r[2].length, 0);
export const gradeOf = (ev, id) => ev.rows.find(r => r[2].includes(id))?.[0] || '';
const boxOf = key => (key.startsWith('pine') ? PINE : EVENTS[key.slice(0, -4)]);

// 免費籤從紀錄算：活動期間練一天 2 張、蛋白質吃夠或走滿 6,000 步各 1 張。用完才花金幣；之後又練出新的免費籤，金幣會自己退回來
export function tickets(st, ev) {
  const on = d => d >= ev.from && d < ev.to, used = Object.keys(st.draw[ev.key] || {}).length;
  const days = new Set([...st.sessions, st.active].filter(s => s?.sets.length).map(s => ymd(s.start)).filter(on)).size, fed = Object.entries(st.food).filter(([d, f]) => on(d) && f.goal && intake(f.items).p >= f.goal).length, walked = Object.entries(st.steps).filter(([d, n]) => on(d) && n >= 6e3).length;
  const free = ev.id === 'pine' ? 1 : GIFT + days * 2 + fed + walked;
  return { days, fed, walked, free, used, spare: Math.max(0, free - used), paid: Math.max(0, used - free), left: size(ev) - used };
}
// 還在箱子裡的獎
export function pool(st, ev) { const out = Object.values(st.draw[ev.key] || {}); return ev.rows.map(([g, , ids]) => { const left = ids.filter(id => { const i = out.indexOf(id); if (i < 0) return true; out.splice(i, 1); return false; }); return { g, ids, left }; }); }
// 撕一張：先決定、先存檔，再播動畫，重新整理也不會重抽。rnd 給測試用
export function tear(st, ev, no, rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) {
  const mine = st.draw[ev.key] ||= {}, left = pool(st, ev).flatMap(r => r.left); if (mine[no] || !left.length || !(no >= 1 && no <= size(ev))) return null;
  return mine[no] = left[Math.floor(rnd() * left.length)];
}
// 抽到的東西加起來：東西、金幣、鑽石。復刻又抽到同一件，就照賞別換成鑽石
export function drawn(st) {
  const got = new Set(); let coin = 0, gem = 0;
  for (const key of Object.keys(st.draw).sort((a, b) => a.slice(-4).localeCompare(b.slice(-4)))) {
    const ev = boxOf(key); if (!ev) continue; const ids = Object.values(st.draw[key]);
    for (const id of [...ids, ...(ids.length >= size(ev) ? [ev.last] : [])]) { const [, k, n] = id.match(/^([gc])(\d+)$/) || []; if (k === 'g') gem += +n; else if (k) coin += +n; else if (got.has(id)) gem += ev.rows.find(r => r[2].includes(id))?.[1] || 0; else got.add(id); }
  }
  return { got, coin, gem };
}
// 花在抽獎的金幣。過期的活動也要算，所以從存檔的箱子反推是哪一次
export function spent(st) {
  let n = 0; for (const key of Object.keys(st.draw)) { const from = `20${key.slice(-4, -2)}-${key.slice(-2)}`, ev = key.startsWith('pine') ? pine(+new Date(`${from}-15T12:00`)) : RUNS.find(e => e.key === key); if (ev) n += tickets(st, ev).paid * PRICE; }
  return n;
}
