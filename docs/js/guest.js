// 參觀朋友的小鎮：把鎮的樣子包成一小段文字，朋友打開再畫出來。只有哪種房子、幾級、在哪，加上回顧的七個總數；沒有日期、重量、每一餐吃了什麼
import { BLOCKS, canSit, cellOf, inCity, inside } from './campus.js';
import { decos, lands, topOf, town } from './core.js';
import { HALL } from './data.js';
import { RIDES, rideSet } from './garage.js';
import { GOODS } from './goods.js';
import { CREW, garden, hues, HUGE } from './life.js';
import { HOMES, MARKS, sites } from './rewards.js';
import { TOLD, told } from './sums.js';
import { THEMES } from './themes.js';

// 一塊地寫一個字，代表「哪種房子、幾級」，空地是空白，所以全部的房子都帶得走。以前一棟要寫 16 個字，才只放得下最近的 1,400 棟
// shortcut: 最多 20,000 塊地，資料庫規則一份最多 30,000 個字；有人蓋得比這還多時，規則放寬再改
const ABC = Array.from({ length: 91 }, (_, i) => String.fromCharCode(35 + i + (i > 56))), MOST = 2e4;   // 看得到的字，跳過存成 JSON 會變兩個字的 " 和 \
export function pack(st, rw) {
  const at = sites(st), open = [...rw.marks, ...lands(st)], bed = {}; for (const x of garden(st).list) bed[x.d.slice(0, 7)] = (bed[x.d.slice(0, 7)] || 0) + x.n;
  const row = [], key = []; for (const b of town(st)) { const k = `${b.part} ${b.lv}`; if (!key.includes(k)) key.push(k); row[b.at] = ABC[key.indexOf(k)]; }
  return JSON.stringify({ v: 2, plan: 3, key, lots: Array.from(row, c => c || ' ').join('').slice(0, MOST), decos: decos(st).map(b => [b.deco, b.at]), open: open.filter(id => at[id]).map(id => [id, ...at[id]]), bed: Object.entries(bed).slice(-24), crew: rw.crew.crew.map(c => c.id).reverse().slice(0, 12), theme: st.theme || '', ride: Object.values(rideSet(st.ride, id => rw.f.had.has(id))).flat().filter(Boolean), ...(!st.mum && { sum: told(st, rw) }) });
}
// 別人傳來的一律再檢查一次：沒見過的代號、放不下的位置、疊在一起的都丟掉。讀不懂就是 null。朋友還沒更新的話，傳來的是舊的寫法（v 是 1）
export function unpack(text) {
  let d; try { d = JSON.parse(text); } catch { return null; } if (d?.v !== 1 && d?.v !== 2) return null;
  const arr = (x, n) => (Array.isArray(x) ? x.slice(0, n) : []).filter(Array.isArray), spot = new Set(), free = n => Number.isInteger(n) && n >= 0 && n < MOST && !spot.has(n) && !!spot.add(n), used = new Set(), at = {}, marks = [], land = [];
  const key = (Array.isArray(d.key) ? d.key : []).map(k => String(k).split(' ')).map(([p, lv]) => [p, +lv]), rows = d.v === 1 ? arr(d.list, 1500) : [...String(d.lots || '').slice(0, MOST)].flatMap((c, n) => { const k = key[ABC.indexOf(c)]; return k ? [[...k, n]] : []; });
  const list = rows.filter(([p, lv, n]) => HALL[p] && Number.isInteger(lv) && lv > 0 && lv <= topOf(p) && free(n)).map(([part, lv, n], i) => ({ k: `g|${i}`, part, lv, at: n }));
  const deco = arr(d.decos, 600).filter(([id, n]) => GOODS[id]?.slot === 'deco' && free(n)).map(([id, n], i) => ({ k: `deco|${id}|${i}`, deco: id, at: n }));
  for (const b of [...list, ...deco]) used.add(cellOf(b.at));
  // plan：地圖重排以前包的，校外的照新的規則重新找位子。2 是新城開大道以前包的，剛好在大道上的也重新找。位子沒問題的不動
  const city = BLOCKS.filter(b => inCity(...b)), ok = ([id, a, b]) => d.plan > 2 || inside(a, b) || (d.plan === 2 && canSit(a, b, id)), open = arr(d.open, 600).filter(([id]) => Object.hasOwn(MARKS, id) || GOODS[id]?.slot === 'land'), kept = new Set(open.filter(ok).map(p => `${p[1]},${p[2]}`));
  for (const p of open) { const [id] = p, [i, j] = ok(p) ? p.slice(1) : (MARKS[id] ? HOMES[id] : city.find(b => !used.has(b.join()) && !kept.has(b.join()))) || []; if (at[id] || !Number.isInteger(i) || !Number.isInteger(j) || !canSit(i, j, id) || used.has(`${i},${j}`)) continue; at[id] = [i, j]; used.add(`${i},${j}`); (MARKS[id] ? marks : land).push(id); }
  const bed = arr(d.bed, 24).filter(([m, n]) => /^\d{4}-\d\d$/.test(m) && n > 0 && n <= 930).map(([m, n]) => ({ d: `${m}-01`, n: Math.floor(n), hues: hues(`${m}-01`) })), n = bed.reduce((a, x) => a + x.n, 0);
  return { list, decos: deco, marks, land, soon: [], at, garden: { list: bed, n, huge: Math.min(60, Math.floor(n / HUGE)) }, crew: (Array.isArray(d.crew) ? d.crew : []).filter(id => CREW[id]).slice(0, 12), theme: THEMES[d.theme] ? d.theme : '', ride: rideSet({}, id => arr(d.ride, 36).includes(id)), sum: Array.isArray(d.sum) && d.sum.length === TOLD.length && d.sum.every(n => Number.isInteger(n) && n >= 0 && n < 1e12) ? d.sum : null };
}
