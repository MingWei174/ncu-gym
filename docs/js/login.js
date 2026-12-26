// 每日登入。存檔只記哪幾天打開過、那天第一次打開是幾點：st.login = { '2026-12-27': 9 }（存幾點加 1，才不會是 0）。連續幾天、拿過什麼都從這份紀錄算
import { ymd } from './core.js';

export const WEEK = [120, 130, 140, 160, 180, 200, 300], GEM = 5;   // 連續第 1 到第 7 天的金幣，一天至少夠轉一次扭蛋；第 7 天另外有鑽石；之後照這七天一直輪
export const more = run => Math.min(2, 1 + Math.floor((run - 1) / 7) * .2);   // 每多連續一週，金幣多兩成，最多兩倍
// 累積登入的里程碑，斷掉也不會歸零 [第幾天, 給什麼]。k5 是扭蛋代幣 5 個，其他代號跟松果賞一樣
export const PATH = [[3, 'g10'], [7, 'k5'], [14, 'x4'], [21, 'g20'], [30, 'mornb'], [50, 'k10'], [75, 'x4'], [100, 'sunlh'], [150, 'k20'], [200, 'bdayni'], [300, 'g100'], [365, 'gmsun']];
const gap = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
// 商店一頁問幾百次「這件有沒有」，每次都會算到這裡，所以同一份紀錄、同一天只算一次
const memo = new WeakMap(); export function logins(st, now = Date.now()) { const day = ymd(now), was = memo.get(st.login); if (was?.day === day) return was.out; const out = count(st, now); memo.set(st.login, { day, out }); return out; }
// 上一次打開是幾天前，今天的不算。第一次來是 0
export const away = (st, now = Date.now()) => { const last = Object.keys(st.login).filter(d => d < ymd(now)).sort().at(-1); return last ? gap(last, ymd(now)) : 0; };
// 從頭數一遍。連續 7 天送一張補簽卡（最多 2 張），漏掉一天就自動用掉一張，不會從第 1 天重來；補的那天沒有獎勵
function count(st, now) {
  const days = Object.keys(st.login).filter(d => d <= ymd(now)).sort(), today = ymd(now); let run = 0, best = 0, card = 0, saved = 0, broke = 0, again = 0, coin = 0, gem = 0, was = '';
  const step = d => { const miss = was ? gap(was, d) - 1 : 0; if (miss > card) { if (run > 6) broke++; run = 0; card = 0; } else if (miss) { card -= miss; saved += miss; } run++; if (run % 7 === 0) card = Math.min(2, card + 1); if (run === 7 && broke) again++; was = d; return prizeOn(run); };
  for (const d of days) { const p = step(d); coin += p.coin; gem += p.gem; best = Math.max(best, run); }
  const here = !!st.login[today], total = days.length, live = here || !was || gap(was, today) - 1 <= card, months = {}; for (const d of days) months[d.slice(0, 7)] = (months[d.slice(0, 7)] || 0) + 1;
  const got = PATH.filter(([n]) => total >= n).map(([, id]) => id), pay = id => got.filter(x => x[0] === id && /^.\d+$/.test(x)).reduce((n, x) => n + +x.slice(1), 0);
  // full 是一天都沒漏的月份，最後一天到了才算
  return { here, total, run: live ? run : 0, best, card: live ? card : 0, saved, again, coin, gem: gem + pay('g'), key: pay('k'), got, full: Object.entries(months).filter(([m, n]) => n === new Date(+m.slice(0, 4), +m.slice(5), 0).getDate()).length, hour: (lo, hi) => days.filter(d => st.login[d] - 1 >= lo && st.login[d] - 1 < hi).length, days, next: PATH.find(([n]) => total < n) || null };
}
// 連續第幾天會拿到多少，畫那七格用的
export const prizeOn = run => ({ coin: Math.round(WEEK[(run - 1) % 7] * more(run)), gem: run % 7 ? 0 : Math.min(10, GEM + Math.floor((run - 1) / 7)) });   // 每多連續一週，第 7 天多 1 顆，最多 10 顆
