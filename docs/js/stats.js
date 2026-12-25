// 圖表：把整份紀錄整理成一個月、一年或全部。純計算
import { DAY, intake, proteinGoal, volume, ymd } from './core.js';
import { EX, MUSCLES } from './data.js';

export const KIND = { month: '月', year: '年', all: '全部' };
const noon = d => +new Date(d + 'T12:00'), start = (y, m = 0, d = 1) => +new Date(y, m, d);
// 每一天做了什麼。一天一格，畫面上的數字都從這裡加起來
export function daily(st) {
  const by = {}, goal = proteinGoal(st), at = d => (by[d] ||= { sets: 0, vol: 0, part: {}, p: null, k: null, f: null, c: null, hit: false });
  for (const s of st.active ? [...st.sessions, st.active] : st.sessions) { if (s.sets.length) at(ymd(s.start)).vol += volume(st, s, true); for (const x of s.sets) { const e = EX[x.ex]; if (!e) continue; const d = at(ymd(s.start)); d.sets++; d.part[e.main] = (d.part[e.main] || 0) + 1; } }
  for (const [k, f] of Object.entries(st.food)) if (f.items.length) { const e = intake(f.items), d = at(k); d.p = e.p; d.k = f.items.some(i => i.k) ? e.k : null; for (const m of ['f', 'c']) d[m] = f.items.some(i => i[m]) ? e[m] : null; d.hit = !!(f.goal || goal) && e.p >= (f.goal || goal); }
  return by;
}
const add = (by, from, end) => {
  const o = { days: 0, sets: 0, vol: 0, part: Object.fromEntries(Object.keys(MUSCLES).map(m => [m, 0])), hit: 0, ate: 0, p: 0, fed: 0, k: 0, f: 0, c: 0, mac: 0 };
  for (const [key, d] of Object.entries(by)) { const t = noon(key); if (t < from || t >= end) continue; if (d.sets) o.days++; o.sets += d.sets; o.vol += d.vol; for (const m in d.part) o.part[m] += d.part[m]; if (d.hit) o.hit++; if (d.p != null) { o.ate++; o.p += d.p; } if (d.k != null) { o.fed++; o.k += d.k; } if (d.f != null || d.c != null) { o.mac++; o.f += d.f || 0; o.c += d.c || 0; } }
  return { ...o, p: o.ate ? Math.round(o.p / o.ate) : null, k: o.fed ? Math.round(o.k / o.fed) : null, f: o.mac ? Math.round(o.f / o.mac) : null, c: o.mac ? Math.round(o.c / o.mac) : null };   // 蛋白質和熱量是「有記的那幾天」的平均
};
// kind：月、年、全部；back：往前幾期
export function chart(st, kind, back = 0, now = Date.now()) {
  const by = daily(st), d = new Date(now), y = d.getFullYear(), m = d.getMonth(), first = Object.keys(by).sort()[0], y0 = first ? +first.slice(0, 4) : y, m0 = first ? +first.slice(5, 7) - 1 : m;
  let from, end, title, bars, old = null;
  if (kind === 'month') {
    from = start(y, m - back); end = start(y, m - back + 1); const q = new Date(from); title = `${q.getFullYear()} 年 ${q.getMonth() + 1} 月`; old = add(by, start(y, m - back - 1), from);
    bars = Array.from({ length: Math.round((end - from) / DAY) }, (_, i) => { const a = start(q.getFullYear(), q.getMonth(), i + 1); return { from: a, end: start(q.getFullYear(), q.getMonth(), i + 2), label: `${i + 1}`, name: `${q.getMonth() + 1}/${i + 1}` }; });
  } else if (kind === 'year') {
    from = start(y - back); end = start(y - back + 1); title = `${y - back} 年`; old = add(by, start(y - back - 1), from);
    bars = Array.from({ length: 12 }, (_, i) => ({ from: start(y - back, i), end: start(y - back, i + 1), label: `${i + 1}`, name: `${i + 1} 月` }));
  } else {
    const n = (y - y0) * 12 + m - m0 + 1, yearly = n > 36; from = yearly ? start(y0) : start(y0, m0); end = yearly ? start(y + 1) : start(y, m + 1); title = first ? `${y0} 年 ${m0 + 1} 月到現在` : '全部';
    bars = yearly ? Array.from({ length: y - y0 + 1 }, (_, i) => ({ from: start(y0 + i), end: start(y0 + i + 1), label: `${y0 + i}`, name: `${y0 + i} 年` })) : Array.from({ length: n }, (_, i) => { const a = start(y0, m0 + i), q = new Date(a); return { from: a, end: start(y0, m0 + i + 1), label: `${q.getMonth() + 1}`, name: `${q.getFullYear()} 年 ${q.getMonth() + 1} 月` }; });
  }
  const upto = Math.min(end, now), weeks = Math.max(1, (upto - Math.max(from, first ? start(...first.split('-').map((v, i) => v - (i === 1))) : from)) / (7 * DAY));
  // 還有更早的紀錄才能往前翻
  return { title, from, end, by, old, weeks, sum: add(by, from, end), goal: proteinGoal(st), more: !!first && noon(first) < from, bars: bars.map(b => ({ ...b, ...add(by, b.from, b.end), future: b.from > now })) };
}
