// 石破花開的規則：曜石星廊（誕生石）和浮花秘境（月份花語），兩池各自算。每個月換一批，隔年同一個月再開一次
// 存檔跟松果賞放在一起：st.draw = { onyx2612: { 7: 'c100' } }，第幾抽是什麼。沒有保底，每一抽的機率都一樣
import { DAY, ymd } from './core.js';
import { BLOOMS, STONES, two } from './moons.js';

export const CAP = 100, PRICE = 200, WAS = 100, MOST = 10, GIFT = 5;   // 一池一個月最多幾抽、一抽多少金幣（WAS 是 2026-12-27 以前的價錢）、一次最多幾抽、每個月每池先送幾抽
// [代號, 名稱, 千分之幾]，加起來 1000
export const TIERS = [['S', '隱藏賞', 5], ['H', '特別賞', 30], ['R', '稀有賞', 165], ['N', '普通賞', 800]];
export const COMMON = [['c100', 270], ['c200', 120], ['c500', 20], ['g3', 150], ['g10', 30], ['k1', 110], ['s1', 75], ['x4', 25]];
export const SPARE = { S: 'g60', H: 'g10', R: 'g4' };   // 這一種的東西都有了，就換成鑽石
export const STEPS = [1, 2, 4, 6, 9, 12, 16, 20];   // 特別賞的房子：一共抽到幾份，就是第幾級。每個月都是同一棟，份數一直累積
export const SIDES = {
  onyx: { side: 'onyx', name: '曜石星廊', kind: '誕生石', house: 'onyxh', home: '曜辰殿', who: 'chen', hero: '石曜辰', pose: '十二石歸位', stand: 'pkstand', more: [], list: STONES, hide: m => [`chen${m}`, `pking${m}`], rare: m => [`tst${m}`, `gla${m}`, `gtw${m}`, `gde${m}`, `gst${m}`, `gma${m}`, `gdr${m}`, `gha${m}`, `gwe${m}`, `gpe${m}`, `gor${m}`, `gka${m}`, `gkb${m}`, `gaa${m}`, `gab${m}`, `bst${m}`] },
  petal: { side: 'petal', name: '浮花秘境', kind: '月份花語', house: 'bloomh', home: '令月閣', who: 'yue', hero: '花令月', pose: '吹成一顆心', stand: 'pystand', more: ['pylick', 'pyrub', 'pyboth'], list: BLOOMS, hide: m => [`yue${m}`, `pblow${m}`], rare: m => [`tfl${m}`, `fla${m}`, `fpa${m}`, `fde${m}`, `fca${m}`, `fdr${m}`, `fsu${m}`, `fha${m}`, `fbo${m}`, `fbe${m}`, `fgh${m}`, `fka${m}`, `fkb${m}`, `faa${m}`, `fab${m}`, `bfl${m}`] },
};
export const homeAt = part => Object.keys(SIDES).find(s => SIDES[s].house === part), sideOf = key => key.match(/^(onyx|petal)\d{4}$/)?.[1];
// 某一池的某個月：key 是存檔的代號，from、to 是第一天和最後一天的隔天
export function poolAt(side, y, m) { const d = SIDES[side], from = ymd(new Date(y, m, 1)), to = ymd(new Date(y, m + 1, 1)), mm = two(m); return { ...d, m, y, from, to, key: side + from.slice(2, 4) + from.slice(5, 7), hide: d.hide(mm), rare: d.rare(mm), theme: d.list[m].theme }; }
export const nowPool = (side, now = Date.now()) => { const d = new Date(now); return poolAt(side, d.getFullYear(), d.getMonth()); };
export const ofKey = key => poolAt(sideOf(key), 2000 + +key.slice(-4, -2), +key.slice(-2) - 1);
export const tierOf = (p, id) => (p.hide.includes(id) || id === SPARE.S ? 'S' : id === p.house || id === SPARE.H ? 'H' : p.rare.includes(id) || id === SPARE.R ? 'R' : 'N');
// 房子：所有月份加起來抽到幾份 → 第幾級
export const copies = (st, side) => Object.entries(st.draw).reduce((n, [k, d]) => n + (sideOf(k) === side ? Object.values(d).filter(id => id === SIDES[side].house).length : 0), 0);
export const levelOf = n => STEPS.filter(k => n >= k).length;
// 免費抽從紀錄算，兩池各有一份：每個月送的，加上那個月有練的每一天。用完才花金幣；之後又練出新的，金幣會自己退回來
export function tries(st, key) {
  const p = ofKey(key), on = d => d >= p.from && d < p.to, used = Object.keys(st.draw[key] || {}).length, days = new Set([...st.sessions, st.active].filter(s => s?.sets.length).map(s => ymd(s.start)).filter(on)).size, from = [['每個月送', GIFT], [`練一天 1 抽（${days} 天）`, days]], free = GIFT + days;
  return { from, free, used, spare: Math.min(CAP - used, Math.max(0, free - used)), paid: Math.max(0, used - free), left: CAP - used };
}
const dice = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32, by = (rows, r) => rows.find(x => (r -= x.at(-1)) < 0)[0];
// 抽一次：先決定、先存檔，再播動畫。had 是已經有的東西；隱藏賞一定先給人，有了人才給他的姿勢。rnd 給測試用
export function pull(st, p, had, rnd = dice) {
  const got = st.draw[p.key] ||= {}; let no = 1; while (got[no]) no++; if (no > CAP) return null;
  const k = by(TIERS, rnd() * 1000), fresh = ids => ids.filter(id => !had.has(id)), left = fresh(p.rare), id = k === 'N' ? by(COMMON, rnd() * 800) : k === 'H' ? (copies(st, p.side) < STEPS.at(-1) ? p.house : SPARE.H) : k === 'S' ? fresh(p.hide)[0] || SPARE.S : left[Math.floor(rnd() * left.length)] || SPARE.R;
  got[no] = id; return { no, id, tier: k };
}
// 花在這裡的金幣（漲價以前抽的照舊價）、抽到的扭蛋代幣
export const duetSpent = st => Object.keys(st.draw).filter(sideOf).reduce((n, k) => { const p = tries(st, k).paid, old = Math.min(p, st.coined?.[k] || 0); return n + old * WAS + (p - old) * PRICE; }, 0);
export const duetKeys = st => Object.entries(st.draw).reduce((n, [k, d]) => n + (sideOf(k) ? Object.values(d).filter(id => id === 'k1').length : 0), 0);
export const leftDays = (p, now = Date.now()) => Math.max(1, Math.ceil((new Date(p.to + 'T00:00') - now) / DAY));
