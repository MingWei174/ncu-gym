// 寶箱：打贏一隻魔王掉一個，打開的那一刻才決定裡面是什麼。存檔只記「哪一箱開到什麼」：st.chest = { b2612281: 'c60' }
// 代號：b 是自己打的（日期＋第幾隻）、t 是隊伍、w 是世界魔王（日期＋第幾階段）
import { boss, CHAIN, DAY, monday, ymd } from './core.js';
import { GIANTS } from './data.js';
import { GOODS } from './goods.js';
import { logins } from './login.js';
import { isLuxe } from './luxe.js';
import { EVENTS, mine, onNow, pine } from './prize.js';
import { BOX } from './union.js';
import { SIDES, sideOf } from './duet.js';
import { ITEMS } from './wear.js';

export const TIERS = ['', '木箱', '銀箱', '金箱', '星光箱'], SURE = 30;   // 每 30 箱至少一個大獎
// [種類, 名稱, 木、銀、金、星光箱各幾 %]，每一欄加起來都是 100
export const TABLE = [['c', '金幣', 56, 42, 28, 20], ['g', '鑽石', 22, 24, 26, 26], ['t', '松果賞的籤', 9, 12, 14, 14], ['s', '彩虹種子', 6, 10, 14, 12], ['i', '商店裡的東西', 6, 10, 14, 0], ['w', '世界魔王限定', 0, 0, 0, 22], ['j', '大獎', 1, 2, 4, 6]];
const CASH = { c: [[200, 300, 400], [400, 500, 800], [800, 1000, 1500], [1200, 1600, 2400]], g: [[6, 8, 10], [10, 12, 16], [16, 20, 30], [25, 30, 50]], t: [[1], [1], [1, 2], [2, 3]] }, CAP = [[800, 10], [1500, 20], [3000, 45]];   // CAP：商店裡的東西最貴開到多少
const SHOP = Object.values({ ...ITEMS, ...GOODS });
export const WORLDLY = SHOP.filter(i => i.limit === 'world').map(i => i.id);
// 大獎：已經辦過或正在辦的活動的 A、B、C 賞，加上商店裡最貴的那些
export const isBig = (i, now = Date.now()) => !!i && !i.feat && (i.limit === 'chest' || (i.limit ? EVENTS[i.limit]?.runs[0][0] <= ymd(now) && EVENTS[i.limit].rows.slice(0, 3).some(r => r[2].includes(i.id)) : i.coin >= 6000 || i.gem >= 55));
const pools = { i: (t, now) => SHOP.filter(i => !i.limit && !i.feat && !i.free && i.slot !== 'dog' && !isBig(i, now) && (i.gem ? i.gem <= CAP[t][1] : i.coin <= CAP[t][0])), w: () => SHOP.filter(i => i.limit === 'world'), j: (t, now) => SHOP.filter(i => isBig(i, now)) };
const tag = wk => ymd(wk).slice(2).replaceAll('-', '');

// 到現在為止拿到的每一個箱子，新的排前面。got 是開到什麼，還沒開就沒有
export function chests(st, now = Date.now()) {
  const out = [], put = (key, tier, name, id) => out.push({ key, tier, name, id, got: st.chest[key] });
  for (let w = CHAIN; w <= now; w = monday(w + 7.5 * DAY)) {
    const k = tag(w), b = boss(st, w), d = ymd(w); for (let i = 0; i < b.won; i++) put(`b${k}${i + 1}`, [1, 1, 2, 2, 3][i], b.list[i].name, b.list[i].id);
    if (st.wins[d]) put(`t${k}`, 3, '隊伍魔王', GIANTS[0].id); for (let i = 1; i <= (st.world[d] || 0); i++) put(`w${k}${i}`, 4, `世界第 ${i} 階段`, 'mam');
  }
  for (const [k, v] of Object.entries(st.draw)) for (const [no, id] of Object.entries(v)) if (id === 'x4') put(`x${k}n${no}`, 4, k.startsWith('pine') ? '每月松果箱' : isLuxe(k) ? '月奢華松果箱' : sideOf(k) ? SIDES[sideOf(k)].name : BOX[k.slice(0, 5)]?.name || '星座神祕賞', 'sign');
  logins(st, now).got.forEach((id, i) => id === 'x4' && put(`xlogin0001n${i + 1}`, 4, '每日登入', 'sign'));
  return out.reverse();
}
// 還差幾箱一定有大獎
export const until = st => { const got = Object.values(st.chest), big = got.filter(id => isBig(ITEMS[id] || GOODS[id])).length; return Math.max(1, SURE - (got.length - SURE * big)); };
const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
// 打開一個：先決定、先存檔，再播動畫。抽到的那一類都有了，就換成那一箱最多的鑽石
export function open(st, key, now = Date.now(), rnd = random) {
  const c = chests(st, now).find(x => x.key === key); if (!c || c.got) return null; const t = c.tier - 1, any = a => a[Math.floor(rnd() * a.length)];
  let r = rnd() * 100, kind = until(st) < 2 ? 'j' : TABLE.find(row => (r -= row[2 + t]) < 0)[0];
  if (pools[kind]) { const had = mine(st), left = pools[kind](t, now).filter(i => !had.has(i.id)); if (left.length) return st.chest[key] = any(left).id; if (kind === 'j') return st.chest[key] = 'g120'; kind = 'g'; }
  if (kind === 's') return st.chest[key] = 's1';
  const n = any(CASH[kind][t]); return st.chest[key] = `${kind}${n}${kind === 't' ? (onNow(now) || pine(now)).key : ''}`;
}
