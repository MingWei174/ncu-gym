// 回顧：把整份紀錄加成幾個大數字，再看你是哪一種人。只算不畫，畫面在 recap.js；朋友看得到的那幾個數字也從這裡拿
import { intake, volume, ymd } from './core.js';
import { EX, MUSCLES } from './data.js';
import { duetSpent, sideOf } from './duet.js';
import { luxeSpent } from './luxe.js';
import { boxOf, tickets } from './prize.js';
import { paid } from './rewards.js';
import { BOX, count, gotten, rounds, turnCost, veiled } from './union.js';

const add = a => a.reduce((x, y) => x + y, 0), top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0] || null, num = n => Math.round(n).toLocaleString();
export const SPAN = { all: '全部', year: '今年', month: '這個月' };
// 玩、練、吃、走：可以只看今年或這個月
export function doings(st, span = 'all', now = Date.now()) {
  const cut = { all: '', year: ymd(now).slice(0, 5), month: ymd(now).slice(0, 8) }[span], on = d => d.startsWith(cut) && d <= ymd(now), list = st.sessions.filter(s => s.sets.length && on(ymd(s.start)));
  const moves = {}, part = {}, date = new Set(), hour = { early: 0, noon: 0, night: 0, timed: 0 }; let sets = 0, reps = 0, kg = 0, min = 0;
  for (const s of list) {
    date.add(ymd(s.start)); kg += volume(st, s, true); if (s.end) { const h = new Date(s.start).getHours(); min += Math.min(240, (s.end - s.start) / 6e4); hour.timed++; if (h >= 5 && h < 10) hour.early++; if (h === 12) hour.noon++; if (h >= 19) hour.night++; }
    for (const x of s.sets) { const e = EX[x.ex]; sets++; if (!/sec|min/.test(e?.load)) reps += x.reps; if (e) { moves[x.ex] = (moves[x.ex] || 0) + 1; part[e.main] = (part[e.main] || 0) + 1; } }
  }
  const fed = Object.entries(st.food).filter(([d, f]) => on(d) && f.items.length), eats = fed.map(([, f]) => intake(f.items)), often = {}; for (const [, f] of fed) for (const i of f.items) often[i.name] = (often[i.name] || 0) + 1;
  const pick = o => Object.entries(o).filter(([d]) => on(d)), walk = pick(st.steps), m = top(moves), p = top(part), f = top(often);
  return {
    play: { sec: add(pick(st.play).map(x => x[1])), since: Object.keys(st.play).sort()[0] || '', opened: pick(st.login).length },
    train: { days: date.size, sets, reps, kg: Math.round(kg), min: Math.round(min), move: m && [EX[m[0]].name, m[1]], part: p && [MUSCLES[p[0]], p[1] / sets, p[0]], hour },
    food: { kcal: add(eats.map(e => e.k)), protein: add(eats.map(e => e.p)), meals: add(fed.map(([, x]) => x.items.length)), days: fed.length, hit: fed.filter(([, x]) => x.goal && intake(x.items).p >= x.goal).length, often: f?.[1] > 1 ? f : null },
    walk: { steps: add(walk.map(x => x[1])), days: walk.length, best: top(Object.fromEntries(walk)) },
  };
}
// 抽獎：每一種抽了幾次、付了多少（免費的不算錢）[名稱, 幾次, 金幣, 鑽石]。rare 是抽到幾個隱藏賞、特別獎
export function luck(st, f) {
  const row = { fair: ['松果賞', 0, 0, 0], star: ['星座神祕賞', 0, 0, 0], pine: ['每月松果箱', 0, 0, 0], duet: ['石破花開', 0, duetSpent(st), 0], pods: ['學生會、畢聯會、成為小行星', add(rounds().map(r => count(st, r))), turnCost(st).coin, turnCost(st).gem], luxe: ['月奢華松果箱', f.luxe.n, 0, luxeSpent(st)] };
  for (const [k, d] of Object.entries(st.draw)) { if (sideOf(k)) { row.duet[1] += Object.keys(d).length; continue; } const ev = boxOf(k); if (!ev) continue; const r = row[ev.star ? 'star' : ev.id === 'pine' ? 'pine' : 'fair']; r[1] += Object.keys(d).length; r[2] += tickets(st, ev).paid * ev.price; }
  const list = Object.values(row), all = i => add(list.map(r => r[i]));
  return { list, n: all(1), coin: all(2), gem: all(3), rare: f.secrets + f.luxe.prime + add(Object.keys(BOX).map(m => gotten(st, m).length + veiled(st, m).length)), shop: { coin: paid(st, 'coin'), gem: paid(st, 'gem') }, swap: add(Object.values(st.swap)) };
}
// 你是哪一種人：每一種算一個分數，最高的那個；都不夠明顯就是新鄰居。[代號, 稱呼, 姿勢, 分數（1 以上才算明顯）, 一句話]
const KINDS = [
  ['night', '深夜鐵粉', 'flex', ({ t }) => t.hour.timed > 5 && t.hour.night / t.hour.timed / .6, ({ t }) => `${Math.round(t.hour.night / t.hour.timed * 100)}% 的訓練在晚上七點以後。體育館的燈，常常是你走了才關。`],
  ['early', '開門的那個人', 'hips', ({ t }) => t.hour.timed > 5 && t.hour.early / t.hour.timed / .4, ({ t }) => `${Math.round(t.hour.early / t.hour.timed * 100)}% 的訓練在早上十點以前。管理員都認得你了。`],
  ['noon', '午休不睡的人', 'munch', ({ t }) => t.hour.timed > 5 && t.hour.noon / t.hour.timed / .3, ({ t }) => `有 ${t.hour.noon} 次是中午練的。別人在排隊買便當，你在排隊等臥推椅。`],
  ['legs', '腿日從不缺席', 'squat', ({ t }) => t.sets > 60 && t.part[2] === 'legs' && t.part[1] / .34, ({ t }) => `${Math.round(t.part[1] * 100)}% 的組數都在練腿。下樓梯的樣子看得出來。`],
  ['haul', '搬運公司老闆', 'chest', ({ t }) => t.days > 7 && t.kg / t.days / 8000, ({ t }) => `平均來一次就搬 ${num(t.kg / t.days)} 公斤。搬家可以找你。`],
  ['chef', '蛋白質會計師', 'munch', ({ f }) => f.days > 13 && f.hit / f.days / .72, ({ f }) => `有記的 ${f.days} 天裡，蛋白質有 ${f.hit} 天吃夠。帳算得很清楚。`],
  ['walk', '環校散步家', 'wave', ({ w }) => w.days > 6 && w.steps / w.days / 8500, ({ w }) => `平均一天走 ${num(w.steps / w.days)} 步。湖邊的鴨子看過你很多次。`],
  ['clock', '比鬧鐘還準', 'think', ({ rw }) => rw.f.streak / 9, ({ rw }) => `最長連續 ${rw.f.streak} 週都有來，沒有一週跳過。`],
  ['lucky', '手氣借一下', 'cheer', ({ l }) => l.rare && l.rare / l.n * 60, ({ l }) => `抽 ${num(l.n)} 次就遇到 ${l.rare} 個隱藏賞或特別獎。別人是用練的，你是用走過去的。`],
  ['fan', '抽獎區的常客', 'trophy', ({ l }) => l.n / 260, ({ l }) => `一共抽了 ${num(l.n)} 次。店員不用問，直接把籤筒推過來。`],
  ['house', '松鼠鎮收藏家', 'hips', ({ rw }) => rw.f.had.size / 170, ({ rw }) => `家裡有 ${rw.f.had.size} 樣東西。倉庫的門快要關不起來了。`],
  ['pals', '揪團的那個人', 'wave', ({ rw }) => rw.f.pairs / 6, ({ rw }) => `約朋友一起練了 ${rw.f.pairs} 次。有你在，就沒有人好意思說明天。`],
];
export function kindOf(d, rw, l) {
  const o = { t: d.train, f: d.food, w: d.walk, l, rw }, best = KINDS.map(k => [k[3](o) || 0, k]).sort((a, b) => b[0] - a[0])[0];
  return best[0] >= 1 ? { id: best[1][0], name: best[1][1], pose: best[1][2], line: best[1][4](o) } : { id: 'new', name: '剛搬來的鄰居', pose: 'wave', line: d.train.days ? `練了 ${d.train.days} 天，還看不出來你是哪一種人。再多來幾次就知道了。` : '紀錄還不多。練一次、吃一餐、走一段路，這裡就會開始有你的樣子。' };
}
// 換成有感覺的東西：總重量幾隻大象、熱量幾個便當、步數幾公里
export const like = {
  kg: n => (n < 5e3 ? `大約 ${Math.max(1, Math.round(n / 110))} 台機車` : `大約 ${num(n / 5e3)} 隻大象`), kcal: n => `大約 ${num(Math.max(1, n / 800))} 個雞腿便當`, protein: n => `大約 ${num(Math.max(1, n / 7))} 顆蛋`,
  steps: n => { const km = n * .7 / 1e3; return km < 900 ? `大約走了 ${num(km)} 公里` : `大約走了 ${num(km)} 公里，可以環島 ${(km / 900).toFixed(1)} 圈`; }, sec: n => (n < 3600 ? `${Math.floor(n / 60)} 分鐘` : `${num(Math.floor(n / 3600))} 小時 ${Math.floor(n % 3600 / 60)} 分`),
};
// 朋友看得到的七個數字：玩了幾秒、熱量、蛋白質、成就、稱號、組數、步數。只算練完的，正在練的不算，才不會每做一組就往雲端送一次
export const TOLD = [['sec', '總遊戲時間'], ['kcal', '總熱量'], ['protein', '總蛋白質'], ['feats', '成就'], ['titles', '稱號'], ['sets', '總組數'], ['steps', '總步數']];
export function told(st, rw) { const d = doings(st); return [Math.floor(d.play.sec / 600) * 600, d.food.kcal, d.food.protein, rw.f.medals, rw.titles.filter(t => t.got).length, d.train.sets, d.walk.steps]; }
