// 每一段動畫要的資料：升級、破紀錄、抽到誰……跟動畫一起用到才下載
import * as C from './core.js';
import { ARTS } from './arts.js';
import { DOGS } from './cast.js';
import { EX, FOE, MUSCLES } from './data.js';
import { WHO } from './dex.js';
import { homeAt, nowPool, poolAt, STEPS } from './duet.js';
import { wholeId } from './gifts.js';
import { GOODS } from './goods.js';
import { CREW } from './life.js';
import { vowOf } from './logbook.js';
import { luxeNow, monthOf } from './luxe.js';
import { nameOf } from './map.js';
import { EVENTS } from './prize.js';
import { recapOf } from './recap.js';
import { goodsOf, inRegion, MARKS } from './rewards.js';
import { SIGNS } from './signs.js';
import { RANK, titleOf, TITLES } from './titles.js';
import { boxAt, cleared, roundOf, rounds } from './union.js';
import { TELLS } from './vogue.js';
import { breed } from './wear.js';

// 每一段動畫要的東西。x 是剛剛發生的事；在圖鑑重看的時候沒有 x，就拿你自己的紀錄湊
const HUES = [['#7A3B9A', '#C9A0EA'], ['#D98A2B', '#FFD27A'], ['#1F8E7E', '#7FE3C8'], ['#C9483C', '#FFA590'], ['#D9558A', '#FFC0D6'], ['#2F6FD0', '#9ACBFF']];
export function cast(kind, x, { st, rw, p, look, foe }) {
  const base = { me: look.me, pet: look.pet, crew: rw.crew.crew.map(c => c.id).reverse() };
  if (kind === 'foe' || kind === 'win') { const f = FOE[x.id || foe.id]; return { ...base, foe: { ...f, part: MUSCLES[f.weak] }, world: !!x.world }; }
  if (kind === 'level') return { ...base, from: x.from || Math.max(1, p.level - 1), to: x.to || Math.max(2, p.level) };
  if (kind === 'best') { const w = x.win || (l => l && { id: l, now: C.setsOf(st, l).at(-1) })(C.lifts(st)[0]) || { id: 'bench', now: { kg: 40, reps: 8 } }, was = w.was || { ...w.now, kg: Math.max(0, w.now.kg - 2.5) }, kg = w.now.kg !== was.kg, t = EX[w.id]?.load; return { ...base, name: EX[w.id].name, was: kg ? was.kg : was.reps, now: kg ? w.now.kg : w.now.reps, unit: kg ? (t === 'as' ? '公斤輔助' : '公斤') : t === 'min' ? '分鐘' : t === 'sec' ? '秒' : `下${w.now.kg ? `（${w.now.kg} 公斤）` : ''}` }; }
  if (kind === 'mate') { const id = x.id || (look.pet.who === 'pet' ? breed(look.pet.wear) : 'iron'), i = WHO.findIndex(w => w[0] === id), lim = EVENTS[goodsOf(id)?.limit]; return { ...base, id, name: DOGS[id].name, line: WHO[i]?.[2].split(/[，。]/)[0], hue: lim ? [lim.bg[2], lim.bg[1]] : HUES[Math.max(0, i) % 6] }; }
  if (kind === 'build') { const id = x.id || rw.marks.at(-1) || 'taipei101'; return { ...base, id, name: MARKS[id]?.[0] || GOODS[id].name, where: MARKS[id]?.[1] || '蓋在你的鎮上' }; }
  if (kind === 'union' || kind === 'gradu') { const id = x.id || (kind === 'union' ? 'bsketc' : 'ncuen'); return { ...base, id, name: goodsOf(id)?.name || titleOf(id).name, line: { bsketc: '從一張鉛筆稿開始，畫到整個校園亮起來', bgradu: '那天的夕陽、帽子和人，都留在這張紙上', gradk: '四年的東西，都裝進這一個稱號裡' }[id] || WHO.find(w => w[0] === id)[3] }; }
  if (kind === 'signa' || kind === 'ghost') { const id = x.id || (kind === 'signa' ? 'acu' : 'pskyhi'); return { ...base, id, name: (goodsOf(id)?.name || titleOf(id).name).replace(/^姿勢/, ''), line: { borbi: '拋出去的帽子，變成一顆一顆的小行星', bpape: '紙飛機把那四年，一張一張串起來', asterk: '軌道已經確定，請放心發光' }[id] || WHO.find(w => w[0] === id)?.[3] }; }
  if (kind === 'stamp') { const r = roundOf(x.key) || rounds().filter(r => cleared(st, r)).at(-1) || rounds()[0]; return { ...base, m: r.m, n: r.n, name: r.name, next: rounds(r.m)[r.n]?.name || '', bg: r.bg, vow: r.m === 'radio' ? vowOf(r.n) : '' }; }
  if (/^lux\d$/.test(kind)) { const id = x.id || luxeNow().prime[0], [tale] = TELLS[id] || [goodsOf(id)?.note || '']; return { ...base, ...x, id, m: x.m ?? monthOf(id)?.m ?? luxeNow().m, name: goodsOf(id)?.name || '', line: tale.split('。')[0] }; }
  if (kind === 'recap') return { ...base, d: x.d || recapOf(st, rw, look) };
  if (kind === 'adieu') return { ...base, n: rw.days, vol: Math.round(rw.f.volume).toLocaleString(), pals: rw.f.crew };
  if (kind === 'pull') { const id = x.id || base.crew[0] || 'egg'; return { ...base, id, name: CREW[id].name, rare: x.rare }; }
  const many = id => Math.max(1, rw.feats.find(f => f.id === id).n);
  if (kind === 'week') return { ...base, n: many('perfe'), jobs: C.quests(st, C.monday(Date.now())).map(q => q.text) };
  if (kind === 'days') return { ...base, n: x.n || many('years') };
  if (kind === 'hush') { const f = rw.feats.find(f => f.id === x.id) || { name: '還不能說', hint: '做到了才看得到名字', how: '提示都寫在成就頁的最下面' }; return { ...base, name: f.name, hint: f.hint, how: f.how }; }
  if (kind === 'home') { const b = x.part ? x : C.town(st).filter(b => !boxAt(b.part) && !homeAt(b.part)).sort((a, b) => b.lv - a.lv)[0] || { part: 'legs', lv: 3 }; return { ...base, part: b.part, lv: b.lv, name: nameOf(b.part), n: b.from?.length || 2 ** (b.lv - 1), way: homeAt(b.part) ? `抽到 ${STEPS[b.lv - 1]} 份蓋起來的` : undefined }; }
  if (kind === 'daily' || kind === 'march' || kind === 'again') return { ...base, n: x.n || { daily: 7, march: 10, again: 14 }[kind] };
  if (kind === 'tour') { const r = x.id || '北部', ids = inRegion(r); return { ...base, name: r, n: ids.length, spots: [...new Set([...rw.marks.filter(id => ids.includes(id)).reverse(), ...ids])].slice(0, 6).map(id => [id, MARKS[id][0]]) }; }
  if (kind === 'stars') { const s = SIGNS[x.id || 'capri']; return { ...base, sign: s.id, name: `${s.name}座`, pal: s.gifts[0], line: s.say, bg: s.bg }; }
  if (kind === 'world') return { ...base, foe: FOE[x.id || C.worldBoss(C.ymd(C.monday(Date.now()))).id], n: x.n || 1 };
  if (kind === 'print') { const a = ARTS.find(a => a.id === x.id) || ARTS[0]; return { ...base, id: a.id, name: a.name, text: a.text }; }
  if (kind === 'veil') return { ...base, id: x.id, name: goodsOf(x.id)?.name || '？？？' };
  if (kind === 'gem5' || kind === 'bud5') { const title = titleOf(kind === 'gem5' ? 'xst00' : 'xfl00'); return { ...base, title, name: title.name, sub: kind === 'gem5' ? '曜石星廊・十二個月，全部歸位' : '浮花秘境・十二個月，每一朵都留著', gems: x.gems }; }
  if (kind === 'gem3' || kind === 'bud3') { const on = kind === 'gem3', now = nowPool(on ? 'onyx' : 'petal'), title = titleOf(x.id || wholeId(now.side, x.m ?? now.m)); return { ...base, m: title.m, title, name: title.name, sub: `${title.m + 1} 月・${poolAt(now.side, now.y, title.m).theme}，十八樣全部收齊`, gems: x.gems }; }
  if (/^(gem|bud)\d$/.test(kind)) { const now = nowPool(kind[0] === 'g' ? 'onyx' : 'petal'), p = poolAt(now.side, now.y, x.m ?? now.m), odd = kind[3] === '4', set = odd ? p.odd : p.hide, pose = x.id === set[1], full = /[24]/.test(kind[3]) && x.id && !set.includes(x.id), mon = `${'一 二 三 四 五 六 七 八 九 十 十一 十二'.split(' ')[p.m]}月`; return { ...base, m: p.m, name: pose ? (odd ? goodsOf(set[1]).name : p.pose) : p.hero, sub: full ? '已經收齊，這次換成鑽石' : pose ? (odd ? `${p.hero}・${mon}的專屬姿勢` : `${p.hero}的專屬姿勢`) : odd ? `${mon}・${p.theme}` : '原色版・十二個月都是從這裡開始的' }; }
  const title = titleOf(x.id || st.title) || TITLES[0]; return { ...base, title, rank: RANK[title.rank] };
}
