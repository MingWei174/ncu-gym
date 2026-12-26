// 參觀朋友的小鎮：把鎮的樣子包成一小段文字，朋友打開再畫出來。只有哪種房子、幾級、在哪，沒有日期、重量、吃了什麼
import { canSit } from './campus.js';
import { decos, lands, topOf, town } from './core.js';
import { HALL } from './data.js';
import { GOODS } from './goods.js';
import { CREW, garden, hues, HUGE } from './life.js';
import { MARKS, sites } from './rewards.js';
import { THEMES } from './themes.js';

// shortcut: 只帶最近的 1,400 棟，資料庫規則一份最多 30,000 個字；蓋更多的人出現時，規則放寬再改
export function pack(st, rw) {
  const at = sites(st), open = [...rw.marks, ...lands(st)], bed = {}; for (const x of garden(st).list) bed[x.d.slice(0, 7)] = (bed[x.d.slice(0, 7)] || 0) + x.n;
  return JSON.stringify({ v: 1, list: town(st).slice(-1400).map(b => [b.part, b.lv, b.at]), decos: decos(st).map(b => [b.deco, b.at]), open: open.filter(id => at[id]).map(id => [id, ...at[id]]), bed: Object.entries(bed).slice(-24), crew: rw.crew.crew.map(c => c.id).reverse().slice(0, 12), theme: st.theme || '' });
}
// 別人傳來的一律再檢查一次：沒見過的代號、放不下的位置、疊在一起的都丟掉。讀不懂就是 null
export function unpack(text) {
  let d; try { d = JSON.parse(text); } catch { return null; } if (d?.v !== 1) return null;
  const arr = (x, n) => (Array.isArray(x) ? x.slice(0, n) : []).filter(Array.isArray), spot = new Set(), free = n => Number.isInteger(n) && n >= 0 && n < 5000 && !spot.has(n) && !!spot.add(n), used = new Set(), at = {}, marks = [], land = [];
  const list = arr(d.list, 1500).filter(([p, lv, n]) => HALL[p] && Number.isInteger(lv) && lv > 0 && lv <= topOf(p) && free(n)).map(([part, lv, n], i) => ({ k: `g|${i}`, part, lv, at: n }));
  const deco = arr(d.decos, 200).filter(([id, n]) => GOODS[id]?.slot === 'deco' && free(n)).map(([id, n]) => ({ k: `deco|${id}`, deco: id, at: n }));
  for (const [id, i, j] of arr(d.open, 400)) { if (!(MARKS[id] || GOODS[id]?.slot === 'land') || at[id] || !Number.isInteger(i) || !Number.isInteger(j) || !canSit(i, j) || used.has(`${i},${j}`)) continue; at[id] = [i, j]; used.add(`${i},${j}`); (MARKS[id] ? marks : land).push(id); }
  const bed = arr(d.bed, 24).filter(([m, n]) => /^\d{4}-\d\d$/.test(m) && n > 0 && n <= 930).map(([m, n]) => ({ d: `${m}-01`, n: Math.floor(n), hues: hues(`${m}-01`) })), n = bed.reduce((a, x) => a + x.n, 0);
  return { list, decos: deco, marks, land, soon: [], at, garden: { list: bed, n, huge: Math.min(60, Math.floor(n / HUGE)) }, crew: (Array.isArray(d.crew) ? d.crew : []).filter(id => CREW[id]).slice(0, 12), theme: THEMES[d.theme] ? d.theme : '' };
}
