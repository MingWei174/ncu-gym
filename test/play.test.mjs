// 飲食修改、散步和小隊、地標搬家、松果賞、稱號、日報、備份
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../docs/js/core.js';
import * as D from '../docs/js/duet.js';
import { LORE } from '../docs/js/gifts.js';
import { ARTS } from '../docs/js/arts.js';
import * as K from '../docs/js/campus.js';
import { DOGS } from '../docs/js/cast.js';
import { FOES, GIANTS, ROTA, WORLDS } from '../docs/js/data.js';
import { GOODS } from '../docs/js/goods.js';
import { SEAL } from '../docs/js/badge.js';
import { pack, unpack } from '../docs/js/guest.js';
import * as L from '../docs/js/life.js';
import * as LG from '../docs/js/login.js';
import { cues, snap } from '../docs/js/cues.js';
import { blueprint, brief } from '../docs/js/blueprint.js';
import * as B from '../docs/js/loot.js';
import * as X from '../docs/js/luxe.js';
import * as P from '../docs/js/prize.js';
import * as R from '../docs/js/rewards.js';
import { PLACES, sports } from '../docs/js/sports.js';
import * as U from '../docs/js/union.js';
import { PAGES } from '../docs/js/logbook.js';
import { litOf, SIGNS } from '../docs/js/signs.js';
import { titleOf, TITLES } from '../docs/js/titles.js';
import { TELLS } from '../docs/js/vogue.js';
import { ITEMS } from '../docs/js/wear.js';
import { fits, pickPose, POSES } from '../docs/js/poses.js';
import { pickOf, TIPS } from '../docs/js/tips.js';

const NOW = +new Date('2026-12-29T19:20'), TODAY = C.ymd(NOW), day = n => C.ymd(NOW - n * C.DAY), times = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const set = (ex, kg = 40, reps = 10) => ({ ex, kg, reps, rest: null, t: null }), ses = (d, sets) => ({ start: +new Date(d + 'T18:00'), end: +new Date(d + 'T19:00'), gym: 'ncu', plan: null, name: '自由訓練', crowd: null, quiet: false, sets });
const st = (more = {}) => ({ ...C.fresh(), ...more }), file = p => fs.readFileSync(new URL(p, import.meta.url), 'utf8');

test('飲食：任何一天都能改，換日期會搬過去，刪光那天就不留空的', () => {
  const s = st(); C.eat(s, day(9), { name: '雞胸', p: 30, k: 165 }, { name: '香蕉', p: 1, k: 90 });
  C.fixFood(s, day(9), 0, { name: '雞胸肉', p: 35, k: 180 }); assert.deepEqual(s.food[day(9)].items.map(i => i.p), [35, 1], '改了還在原來的位置');
  C.fixFood(s, day(9), 1, s.food[day(9)].items[1], day(2)); assert.equal(s.food[day(9)].items.length, 1); assert.equal(s.food[day(2)].items[0].name, '香蕉');
  C.fixFood(s, day(9), 5, null); assert.equal(s.food[day(9)].items.length, 1, '沒有那一樣就不動');
  C.fixFood(s, day(9), 0, null); assert.equal(s.food[day(9)], undefined);
});

test('暖胃小館：熱量收在目標附近隔天蓋一間，吃太少、超過、還沒過完都不算，可以合成到 Lv.7', () => {
  const s = st({ inbody: [{ date: '2026-10-01', kg: 70, smm: 32, pbf: 20, bmr: 1600 }] }), want = C.macros(s).k, at = [30, 29, 28, 27], eat = [want, want * .4, want * 1.2, want * 1.04]; at.forEach((n, i) => C.eat(s, day(n), { name: '便當', p: 5, k: Math.round(eat[i]) })); C.eat(s, C.ymd(), { name: '便當', p: 5, k: want });
  const built = () => C.town(C.settle(s)).filter(b => b.part === 'kcal'); assert.deepEqual(built().map(b => b.from[0][0]).sort(), [day(30), day(27)].sort());
  s.inbody.push({ ...s.inbody[0], date: day(1), bmr: 5000 }); assert.equal(built().length, 2, '目標變了，蓋好的不會拆掉');
  const f = st({ inbody: s.inbody.slice(0, 1) }); for (let i = 10; i < 74; i++) C.eat(f, day(i), { name: '便當', p: 5, k: want }); C.settle(f); C.mergeAll(f); const top = C.town(f).filter(b => b.part === 'kcal'); assert.deepEqual(top.map(b => b.lv), [7]); assert.equal(C.twins([...top, { ...top[0], k: 'x' }], top[0]).length, 0, '最高級不能再合'); assert.equal(C.topOf('chest'), 6);
  assert.equal(R.rewards(f, NOW).f.fits, 64); assert.equal(L.remain(st({ inbody: s.inbody.slice(0, 1), food: { [C.ymd()]: s.food[C.ymd()] } })).kcal.fair, true); const z = unpack(pack(f, R.rewards(f, NOW))); assert.deepEqual(z.list.filter(b => b.part === 'kcal').map(b => b.lv), [7], '朋友來參觀也看得到');
});

test('今天還剩多少：熱量超過變紅，蛋白質吃夠變綠，晚上還差很多會提醒', () => {
  const s = st({ inbody: [{ date: '2026-12-01', kg: 70, smm: 32, pbf: 18, bmr: 1590 }] }), g = L.remain(s, NOW); assert.equal(g.kcal.left, g.kcal.goal); assert.equal(g.protein.tone, 'near'); assert.equal(L.remain(s, NOW - 9 * 36e5).protein.tone, 'ok');
  C.eat(s, TODAY, { name: 'x', p: g.protein.goal, k: Math.round(g.kcal.goal * .9) }); let r = L.remain(s, NOW); assert.deepEqual([r.kcal.tone, r.protein.tone, r.protein.left], ['near', 'done', 0]);
  C.eat(s, TODAY, { name: 'y', p: 0, k: g.kcal.goal }); r = L.remain(s, NOW); assert.equal(r.kcal.tone, 'over'); assert.ok(r.kcal.left < 0); assert.equal(r.kcal.part, 1);
});

test('數步：走路算得到，拿在手上晃一下不算', () => {
  const walk = L.stepper(); let n = 0; for (let i = 0; i < 600; i++) n = walk(9.8 + 3 * Math.sin(i / 50 * Math.PI * 4), i * 20); assert.ok(Math.abs(n - 24) <= 2, `12 秒走 24 步，數到 ${n}`);
  const still = L.stepper(); for (let i = 0; i < 600; i++) n = still(9.8 + .5 * Math.sin(i), i * 20); assert.equal(n, 0);
});

test('種花：每 1,000 步一朵，一天最多 30 朵', () => {
  assert.deepEqual([0, 999, 1000, 8123, 99999, undefined].map(L.flowers), [0, 0, 1, 8, 30, 0]); const g = L.garden(st({ steps: { [day(1)]: 60000, [day(2)]: 60000, [day(3)]: 60000, [day(4)]: 12000 } })); assert.equal(g.n, 102); assert.equal(g.huge, 1);
});

test('小隊：種子要種下去、走夠路才拔得起來；記再多東西也不會一次冒出一堆', () => {
  const s = st(), crew = () => R.rewards(s, NOW).crew; for (const n of ['茶葉蛋', '豆漿', '香蕉', '雞胸', '地瓜', '水餃', '牛奶']) C.eat(s, TODAY, { name: n, p: 7 }); s.food[TODAY].goal = 500; let c = crew();
  assert.equal(c.all.filter(x => x.can).length, 8, '茶葉蛋算蛋蛋，也算茶葉蛋'); assert.deepEqual([c.crew.length, c.ripe.length, c.pots.seeds, c.pots.room, c.pots.rainbow], [0, 0, 3, 3, 0]);
  const ids = times(5, () => L.plant(s, crew(), 0, () => .5)); assert.deepEqual(ids.map(Boolean), [true, true, true, false, false], '一開始三顆種子、三個花盆'); assert.equal(new Set(ids.slice(0, 3)).size, 3); assert.ok(ids.slice(0, 3).every(id => c.all.find(x => x.id === id).can), '只會開出條件到了的');
  assert.equal(crew().ripe.length, 0); s.steps[TODAY] = 5999; assert.equal(crew().ripe.length, 0); s.steps[TODAY] = 6000; c = crew(); assert.equal(c.ripe.length, 3); assert.equal(c.pots.seeds, 1, '今天走滿 5,000 步，多一顆');
  assert.deepEqual(L.pull(s, '1', TODAY), { id: ids[0], again: false }); assert.equal(L.pull(s, '1', TODAY), null, '不能拔兩次'); assert.equal(s.met[ids[0]], TODAY); assert.equal(crew().crew.length, 1); assert.equal(crew().pots.list.length, 2);
  s.pots[9] = { id: ids[0], base: 0, at: TODAY }; assert.equal(L.pull(s, '9', TODAY).again, true); assert.equal(crew().all.find(x => x.id === ids[0]).hearts, 1, '又遇到同一種，多一顆心'); s.steps[TODAY] = 2e5; assert.equal(crew().all.find(x => x.id === ids[0]).hearts, 4); assert.ok(crew().gold.has(ids[0]));
  const t = st({ chest: { b2612211: 's1' } }), q = () => R.rewards(t, NOW).crew; assert.equal(q().pots.rainbow, 1); const r = L.plant(t, q(), 1); assert.ok(L.CREW[r].rare); assert.deepEqual([q().pots.rainbow, q().pots.seeds], [0, 3], '彩虹種子不佔一般種子'); assert.ok(L.plant(t, q(), 0), '什麼都還沒記，也種得出東西');
  assert.equal(Object.keys(L.CREW).length, 260, '250 隻加 10 位貴賓'); assert.ok(Object.values(L.CREW).every(c => c.bio && c.hint && c.how), '每一隻都有自我介紹'); assert.ok(!L.CREW.clamm.test({ food: ['貝果'] }), '貝果不是貝類'); assert.ok(L.CREW.fwork.test({ food: [], f: { dates: ['2026-12-31'] } })); assert.ok(L.CREW.lionh.test({ food: [], f: { dates: ['2027-02-06'] } }) && !L.CREW.lionh.test({ food: [], f: { dates: ['2027-03-06'] } }));
});

test('寶箱：打贏一隻一個，只能開一次；機率加起來 100；最多 30 箱一定有大獎', () => {
  for (const c of [2, 3, 4, 5]) assert.equal(B.TABLE.reduce((n, r) => n + r[c], 0), 100);
  const s = st({ sessions: [ses('2026-12-22', times(12, () => set('bench', 50, 10)))] }), all = B.chests(s, NOW); assert.equal(all.length, C.boss(s, C.CHAIN).won); assert.ok(all.length >= 3); assert.match(all[0].key, /^b261221\d$/); assert.equal(B.chests(st({ sessions: [ses('2026-12-15', times(40, () => set('bench', 50, 10)))] }), NOW).length, 0, '改版前的不補發');
  const before = R.rewards(s, NOW).coin, id = B.open(s, 'b2612211', NOW, () => .1); assert.match(id, /^c\d+$/); assert.equal(B.open(s, 'b2612211', NOW), null); assert.equal(R.rewards(s, NOW).coin, before + +id.slice(1)); assert.equal(B.open(s, 'b2612219', NOW), null, '沒有的箱子開不了');
  s.wins['2026-12-21'] = 1; s.world['2026-12-21'] = 3; assert.equal(B.chests(s, NOW).filter(c => c.tier > 2).length, 4 + (all.length > 4 ? 1 : 0));
  // 開很多很多箱：每一種都開得到、比例差不多、沒有重複的東西、不會有還沒開始的活動獎品
  let seed = 7; const rnd = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646, kinds = {};
  const one = st({ world: { '2026-12-21': 3, '2026-12-28': 3 } }); for (let i = 0; i < 3000; i++) { delete one.chest.w2612211; const g = B.open(one, 'w2612211', NOW, rnd), k = /^[cg]\d+$/.test(g) ? g[0] : /^t\d/.test(g) ? 't' : g === 's1' ? 's' : B.WORLDLY.includes(g) ? 'w' : 'j'; kinds[k] = (kinds[k] || 0) + 1; if (k === 'j') assert.ok(B.isBig(ITEMS[g] || GOODS[g], NOW), g); assert.ok(!['cake', 'mochi'].includes(g), '還沒開始的活動'); }
  for (const [k, , , , , p] of B.TABLE) if (p) assert.ok(Math.abs(kinds[k] / 30 - p) < 3, `${k} 開出 ${kinds[k] / 30}%，應該是 ${p}%`);
  const cold = st({ world: { '2026-12-21': 3 } }); for (let i = 0; i < 29; i++) cold.chest[`b26010${i % 10}${Math.floor(i / 10)}`] = 'c40'; assert.equal(B.until(cold), 1); assert.ok(B.isBig(ITEMS[B.open(cold, 'w2612211', NOW, () => 0)] || GOODS[cold.chest.w2612211], NOW), '第 30 箱一定是大獎'); assert.equal(B.until(cold), 30);
  const tick = st({ chest: { b2612211: 't2snow2612' } }), ev = P.onNow(NOW); assert.equal(P.tickets(tick, ev).free, P.tickets(st(), ev).free + 2);
});

test('好友排行：比天數，並列同名次，自己排前面', () => {
  const wk = '2026-12-28', pal = (name, days, w = wk) => ({ name, days, wk: w, uid: name, me: { hat: 'cap.0' } }), r = L.ranking({ name: '我', days: 2 }, [pal('甲', 4), pal('乙', 2), pal('丙', 5, '2026-12-14')], wk);
  assert.deepEqual(r.map(x => [x.name, x.rank]), [['甲', 1], ['我', 2], ['乙', 2], ['丙', 4]]); assert.deepEqual(r.filter(x => x.you).map(x => x.name), ['我'], '朋友身上的穿搭也叫 me，不能拿來分是不是自己');
});

test('日報：每天三則都有字，同一天打開都一樣，不會寫出沒有的數字', () => {
  for (const s of [st(), st({ sessions: times(12, i => ses(day(i * 2), [set('bench', 60), set('squat', 80)])), steps: { [day(1)]: 8000 }, diary: { [day(1)]: { mood: 5, text: '好累' } } })]) for (let i = 0; i < 20; i++) {
    const now = NOW + i * C.DAY, r = R.rewards(s, now), a = L.paper(s, r, { now }); assert.equal(a.length, 3); for (const x of a) { assert.ok(x.title && x.text && x.tag); assert.doesNotMatch(x.title + x.text, /undefined|NaN|null|Infinity/); } assert.deepEqual(L.paper(s, r, { now }), a); }
});

test('地標：每座都有自己的位置，買滿也放得下；搬到有別座的地方就交換', () => {
  const s = st({ own: Object.fromEntries(Object.values(GOODS).filter(g => g.slot === 'land').map(g => [g.id, 1])) }), at = R.sites(s), all = Object.values(at).map(String);
  assert.equal(all.length, Object.keys(R.MARKS).length + C.lands(s).length); assert.equal(new Set(all).size, all.length); assert.ok(Object.entries(at).every(([id, [i, j]]) => K.canSit(i, j, id)));
  const [a, b] = Object.keys(R.MARKS), A = at[a].join(), B = at[b].join(); R.moveSite(s, a, B); const now = R.sites(s); assert.equal(now[a].join(), B); assert.equal(now[b].join(), A); assert.equal(new Set(Object.values(now).map(String)).size, all.length);
  for (const bad of ['0,0', '2,2', '1,2', '0,-2', '99,0', 'x']) { R.moveSite(s, a, bad); assert.equal(R.sites(s)[a].join(), B, `${bad} 不能放`); }
  // 星宮預設在天文台旁邊自己那一格，別的不能佔；搬到有人的地方，那一座會搬到最近的空位，兩座都還在
  assert.equal(Object.keys(K.SEAT).length, 12); for (const id in K.SEAT) assert.deepEqual(at[id], K.SEAT[id]); R.moveSite(s, a, K.SEAT.yleo.join()); assert.equal(R.sites(s)[a].join(), B);
  R.moveSite(s, 'yleo', B); const after = R.sites(s); assert.equal(after.yleo.join(), B); assert.equal(new Set(Object.values(after).map(String)).size, all.length); assert.ok(Object.entries(after).every(([id, [i, j]]) => K.canSit(i, j, id))); R.moveSite(s, 'yleo', K.SEAT.yleo.join()); assert.deepEqual(R.sites(s).yleo, K.SEAT.yleo);
  const old = st({ own: { yleo: 1 } }); old.town.spot = { yleo: '3,4' }; delete old.town.star; C.settle(old); assert.deepEqual(R.sites(old).yleo, K.SEAT.yleo, '蓋好天文台那一次，已經有的星宮搬過去'); const far = K.BLOCKS.at(-1).join(); R.moveSite(old, 'yleo', far); C.settle(old); assert.equal(R.sites(old).yleo.join(), far, '之後自己搬走的不動');
});

test('商店：買過的記下付了多少，之後調價不會倒扣', () => {
  const s = st({ sessions: times(40, i => ses(day(i * 2), times(20, () => set('bench', 60)))) }), id = Object.values(GOODS).find(g => g.coin > 0 && g.coin < 1500 && g.slot === 'deco').id, before = R.rewards(s, NOW).coin; assert.equal(R.buy(s, id), ''); assert.equal(s.own[id], GOODS[id].coin);
  assert.equal(R.rewards(s, NOW).coin, before - GOODS[id].coin); s.own[id] = 5; assert.equal(R.rewards(s, NOW).coin, before - 5); C.settle(s); assert.ok(Number.isInteger(s.town.at[`deco|${id}`]), '買了就要在地圖上');
  const lim = Object.values({ ...ITEMS, ...GOODS }).find(i => i.limit); const z = st(); R.buy(z, lim.id); assert.deepEqual(z.own, {}, '限定的買不到');
});

test('松果賞：時間對、籤數對，撕完剛好是整箱，重抽到的換成鑽石', () => {
  const at = d => P.onNow(+new Date(d)); assert.equal(at('2026-12-24T23:59'), null); assert.equal(at('2026-12-25T00:00').id, 'snow'); assert.equal(at('2027-01-10T23:59').id, 'snow'); assert.equal(at('2027-01-11T00:00'), null); assert.equal(P.coming(+new Date('2027-01-15'))[0].id, 'lion');
  const ev = at('2026-12-29T12:00'), s = st({ sessions: [ses('2026-12-26', [set('bench')]), ses('2026-12-20', [set('bench')])], steps: { '2026-12-27': 7000, '2026-12-28': 100 } }); assert.equal(P.size(ev), 80); assert.equal(ev.price, 150, '已經開始的這一次不漲價'); assert.deepEqual([P.tickets(s, ev).free, P.tickets(s, ev).spare], [P.GIFT + 2 + 1, P.GIFT + 3], '活動以外的日子不算');
  assert.equal(P.tear(s, ev, 0), null); assert.equal(P.tear(s, ev, 81), null); let x = 1; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647; for (let n = 1; n <= 80; n++) { assert.equal(P.mine(s).has('tsnow'), false, '最後一張還沒撕，最後賞拿不到'); assert.ok(P.tear(s, ev, n, rnd)); } assert.equal(P.tear(s, ev, 5, rnd), null, '撕過的不能再撕');
  assert.deepEqual(Object.values(s.draw[ev.key]).sort(), ev.rows.flatMap(r => r[2]).sort()); assert.ok(P.pool(s, ev).every(r => !r.left.length)); assert.equal(P.tickets(s, ev).paid, 80 - P.GIFT - 3); assert.equal(P.spent(s), (80 - P.GIFT - 3) * 150);
  const d = P.drawn(s); assert.ok(['puff', 'snowl', 'bcabi', 'tsnow'].every(id => d.got.has(id) && P.mine(s).has(id)), '夥伴、建築、隱藏賞、最後賞都到手'); assert.equal(d.gem, 6 * 10 + 14 * 3 + 15 + 40, '集章的鑽石也算'); assert.equal(d.seed, 2, '集章的彩虹種子'); assert.equal(d.coin, 20 * 200 + 28 * 100); assert.ok(R.owns(s, 'puff') && R.sites(s).snowl, '抽到的城堡也有地方蓋');
  s.draw.snow2712 = { 1: 'puff', 2: 'bcabi' }; assert.equal(P.drawn(s).gem, d.gem + 40 + 60, '復刻又抽到同一隻'); s.draw.nope2801 = { 1: 'puff' }; assert.equal(P.drawn(s).gem, d.gem + 100, '不認得的箱子跳過');
});

test('2027 整年的活動：不重疊、每一箱都對得起來，限定的東西都抽得到', () => {
  P.RUNS.forEach((e, i) => { const n = P.RUNS[i + 1]; assert.ok(e.from < e.to && (!n || e.to <= n.from), `${e.key} 和下一個重疊`); }); assert.equal(new Set(P.RUNS.filter(e => e.from.startsWith('2027')).map(e => +e.from.slice(5, 7))).size, 11);
  const all = { ...L.CREW, ...ITEMS, ...GOODS }, seen = new Set();
  for (const e of P.RUNS) { const ids = e.rows.flatMap(r => r[2]), own = [...ids, e.last].filter(id => !/^([gc]\d+|s1)$/.test(id)); assert.ok([50, 60, 80].includes(ids.length), `${e.key} ${ids.length} 張`); assert.equal(e.rows.find(r => r[0] === 'S')[2].length, 1); assert.equal(new Set(own).size, own.length); for (const id of own) { assert.equal(all[id]?.limit, e.id, `${e.key} 的 ${id}`); seen.add(id); } assert.equal(all[e.last].slot, 'theme'); assert.equal(e.price, e.key === 'snow2612' ? 150 : 350); }
  for (const e of P.STARS) for (const id of e.rows.flatMap(r => r[2]).filter(id => all[id])) { assert.equal(all[id]?.limit, e.id, `${e.key} 的 ${id}`); seen.add(id); }
  for (let m = 0; m < 12; m++) { const e = P.pine(+new Date(2027, m, 9)); for (const r of e.rows.slice(1, 3)) { assert.equal(all[r[2][0]]?.limit, 'pine', r[2][0]); seen.add(r[2][0]); } const pal = e.rows[2][2][3]; assert.equal(all[pal].limit, 'pine'); seen.add(pal); }
  for (const [m, b] of Object.entries(U.BOX)) { const here = [...U.rounds(m).flatMap(r => (m === 'union' ? r.big : [...r.big, r.mid.at(-1)])), ...b.specials, ...(b.hide || [])]; for (const id of [...here, ...here.flatMap(id => U.WITH[id] || [])]) if (all[id]) { assert.equal(all[id].limit, m, id); seen.add(id); } }
  for (const [, id] of LG.PATH) if (all[id]) { assert.equal(all[id].limit, 'login', id); seen.add(id); }
  for (const s of Object.keys(D.SIDES)) for (let m = 0; m < 12; m++) { const p = D.poolAt(s, 2027, m), pics = p.rare.filter(id => /^[gf]a[ab]/.test(id)); assert.equal(new Set([...p.odd, ...p.rare]).size, 18, p.key); for (const id of [...p.hide, ...p.odd, ...p.rare, p.stand, ...p.more]) if (all[id]) { assert.equal(all[id].limit, s, id); seen.add(id); } else assert.ok(pics.includes(id) ? ARTS.some(a => a.id === id) : titleOf(id)?.m === m, `${p.key} 沒有 ${id}`); }
  for (const b of X.BOXES) for (const id of [...b.keep, ...b.prime.flatMap(X.along)]) seen.add(id);   // 月奢華松果箱，細的在 luxe.test.mjs
  assert.deepEqual(Object.values(all).filter(i => i.limit && !['world', 'chest'].includes(i.limit) && !seen.has(i.id)).map(i => i.id), [], '這些限定的沒有地方抽');
  for (const id of new Set([...Object.values(all).map(i => i.limit).filter(Boolean), 'feat'])) { const [name, art, ...ink] = SEAL[id] || []; assert.ok(name?.length > 1 && name.length < 4 && art.length && ink.length === 2 && ink.every(c => /^#[0-9A-F]{6}$/i.test(c)), `限定標籤少了 ${id}`); }
  const cash = e => e.rows.flatMap(r => r[2]).filter(id => id[0] === 'c' && /^c\d+$/.test(id)).reduce((n, id) => n + +id.slice(1), 0) / P.size(e); for (let m = 0; m < 12; m++) { const e = P.pine(+new Date(2027, m, 9)); assert.equal(P.size(e), 40); assert.equal(e.price, 200); assert.ok(cash(e) + [...e.rows.flatMap(r => r[2]), e.last].filter(id => /^g\d+$/.test(id)).reduce((n, id) => n + +id.slice(1), 0) * R.RATE / 40 <= e.price, '鑽石換成金幣也不能賺錢'); for (const id of [e.rows[0][2][0], e.rows.at(-1)[2][0]]) assert.ok(all[id] && !all[id].limit, id); } for (const e of P.RUNS) assert.ok(cash(e) < e.price);
  const ev = P.RUNS.find(e => e.id === 'tung'), day = '2027-04-20', s = st({ sessions: [ses(day, [set('bench')])], steps: { [day]: 7000, '2027-04-21': 9000 }, food: { [day]: { goal: 10, items: [{ name: '雞胸', p: 30, kcal: 160 }] }, '2027-04-22': { goal: 10, items: [{ name: '雞胸', p: 30, kcal: 160 }] } } });
  assert.equal(P.tickets(s, ev).free, P.GIFT + 1 + 1 + 1, '練一天 1 張，吃夠、走滿各兩天 1 張'); for (let n = 1; n <= P.GIFT + 5; n++) P.tear(s, ev, n, () => .999); assert.equal(P.spent(s), 2 * 350); assert.equal(P.drawn(s).got.has('btung'), true, '排在最後面的是隱藏賞');
});

test('每月松果箱：換過內容，以前抽到的還在，剩下的張數對得上；十二盞花燈集滿是十二花神', () => {
  const ev = P.pine(+new Date('2026-12-26T12:00')), s = st({ sessions: ['01', '03', '05', '07'].map(d => ses(`2026-12-${d}`, [set('bench')])), draw: { pine2612: { 1: 'g30', 2: 'c50', 3: 'g5' } } }); assert.equal(P.size(ev), 40); assert.equal(P.tickets(s, ev).free, 5 + 2, '每個月 5 張，練 2 天 1 張');
  const left = P.pool(s, ev); assert.equal(left.reduce((n, r) => n + r.left.length, 0), 37); assert.equal(left.at(-1).left.length, 1, '隱藏賞還在'); for (let n = 4; n <= 40; n++) assert.ok(P.tear(s, ev, n)); assert.equal(P.tear(s, ev, 41), null); const had = P.mine(s); assert.ok(['wheel', 'gm12', 'fl12', 'bsynt'].every(id => had.has(id))); assert.equal(B.chests(s).filter(c => c.key.startsWith('xpine2612n')).length, 2, '兩個星光寶箱'); assert.ok(C.readBackup(JSON.stringify({ ...s, chest: { xpine2612n40: 'c300' } })).chest.xpine2612n40);
  assert.equal(R.rewards(s, NOW).titles.find(t => t.id === 'florak').n, 1); P.LAMPS.forEach((id, m) => { s.draw[`pine27${String(m + 1).padStart(2, '0')}`] = { 1: id }; }); assert.ok(R.rewards(s, NOW).titles.find(t => t.id === 'florak').got);
});

test('一次撕好幾張：同一批裡第二件重複的裝飾先留著，原本的存檔不會先被動到，剩幾張就撕幾張', () => {
  const ev = P.pine(+new Date('2026-12-26T12:00')), s = st(), lamp = ev.rows[2][2][0], [, , before] = P.pool(s, ev), at = P.pool(s, ev).slice(0, 2).flatMap(r => r.left).length, n = P.pool(s, ev).flatMap(r => r.left).length;
  let i = 0; const list = P.pulls(s, ev, [3, 9, 9, 12], () => (at + .5) / (n - i++)); assert.deepEqual(list.map(x => [x.no, x.id]), [[3, lamp], [9, lamp], [12, lamp]], '同一號不會撕兩次'); assert.deepEqual(list.map(x => [x.dup, x.more]), [[0, false], [0, true], [0, true]]); assert.deepEqual(P.again(true, 'puff', 40), { dup: 40, more: false }, '不是裝飾的照舊換鑽石'); assert.deepEqual(s.draw, {}); assert.equal(before.left.length, 3);
  for (let k = 1; k <= 38; k++) P.tear(s, ev, k); assert.equal(P.pulls(s, ev, [38, 39, 40, 41, 42]).length, 2); assert.equal(Object.keys(s.draw[ev.key]).length, 38);
});

test('學生會扭蛋：十二輪各三十顆，五個大獎都轉到才開下一輪，學生會館十二份剛好七級', () => {
  const all = { ...ITEMS, ...GOODS }, arts = file('../docs/js/arts.js'), mids = U.ROUNDS.flatMap(r => r.mid), bigs = U.ROUNDS.flatMap(r => r.big).filter(id => id !== 'guild'); assert.equal(U.ROUNDS.length, 12); assert.equal(new Set(mids).size, 63, '中獎沒有重複'); assert.equal(new Set(bigs).size, 48, '大獎沒有重複');
  for (const r of U.ROUNDS) { assert.equal(U.tiers(r).flatMap(t => t[2]).length, U.SIZE); assert.deepEqual([r.big.length, r.big[0], r.mid.length], [5, 'guild', [2, 3, 8].includes(r.n) ? 6 : 5]); for (const id of r.mid) assert.ok(all[id] ? !all[id].limit && !all[id].feat : titleOf(id)?.rank === 3, id); for (const id of r.big.slice(1)) assert.ok(all[id] || titleOf(id) || arts.includes(`['${id}', '`), `${id} 是什麼`); }
  const s = st(); assert.equal(U.tokens(s, NOW).spare, 10); assert.equal(U.turn(s, U.ROUNDS[1], () => .5), null, '第二輪還沒開'); let at = [];
  for (const r of U.ROUNDS) for (let i = 0; i < U.SIZE; i++) { const x = U.turn(s, r, () => .5); assert.ok(x, `第 ${r.n} 輪第 ${i + 1} 顆`); if (x.extra) at.push(U.turns(s)); }
  assert.deepEqual(at, [120, 240, 360], '運氣再差，每 120 顆也有一個特別獎'); assert.equal(U.turn(s, U.ROUNDS[0], () => .5), null, '轉完就沒有了'); const had = P.mine(s); for (const id of [...bigs, ...U.BOX.union.specials, 'pvsign', 'herof', 'ppaddl']) assert.ok(had.has(id), id); assert.ok(!had.has('guild')); assert.deepEqual([P.spent(s), U.turnCost(s)], [0, { coin: 0, gem: 350 * U.PRICE }], '送的 10 個用完才花鑽石'); { const old = { ...s, coined: { union: 40 } }; assert.deepEqual(U.turnCost(old), { coin: 40 * U.COIN, gem: 310 * U.PRICE }, '改用鑽石以前轉的，照當時的金幣算'); assert.equal(P.spent(old), 40 * U.COIN); }
  C.settle(s); C.mergeAll(s); const home = C.town(s).filter(b => b.part === 'guild'); assert.deepEqual([home.length, home[0].lv, home[0].from.length], [1, 7, 12]); const b = C.readBackup(JSON.stringify({ ...s, v: 1 })); assert.equal(U.turns(b), 360); assert.equal(Object.keys(b.town.into).length, 11, '合成的紀錄也留著'); assert.ok(R.rewards(s, NOW).titles.find(t => t.id === 'ncuk').got);
  const two = st(); for (let i = 0; i < 12; i++) U.turn(two, U.ROUNDS[0], () => 0); assert.ok(U.gotten(two, 'union').length > 0, '0.5% 中了'); assert.equal(B.chests(two).filter(c => c.key.startsWith('xunion')).length, Object.values(two.draw.union0001).filter(id => id === 'x4').length);
});

test('畢聯會扭蛋：學生會十二輪都集滿才開，十二輪各三十顆，每 90 顆一定有一個特別獎，畢聯會館也剛好七級', () => {
  const all = { ...ITEMS, ...GOODS }, arts = file('../docs/js/arts.js'), G = U.GRADS, bigs = G.flatMap(r => r.big.slice(1)); assert.deepEqual([G.length, new Set(bigs).size], [12, 48]); assert.equal(new Set([...U.ROUNDS, ...G].flatMap(r => r.mid)).size, 63 + 60, '兩台的中獎都不重複');
  for (const r of G) { assert.equal(U.tiers(r).flatMap(t => t[2]).length, U.SIZE); assert.deepEqual([r.big.length, r.big[0], r.mid.length], [5, 'gradh', 5]); for (const id of r.mid.slice(0, 4)) assert.ok(all[id] && !all[id].limit && !all[id].feat, id); for (const id of r.big.slice(1)) assert.ok(all[id] || titleOf(id) || arts.includes(`['${id}', '`), id); }
  const s = st(); assert.equal(U.turn(s, G[0], () => .5), null, '學生會還沒轉完'); for (const r of U.ROUNDS) for (const id of r.big) (s.draw[r.key] ||= {})[Object.keys(s.draw[r.key]).length + 1] = id; assert.equal(U.nowOn(s), G[0]); assert.equal(U.turn(s, G[1], () => .5), null, '第二輪還沒開'); const at = [], paid = U.tokens(s, NOW).paid;
  for (const r of G) for (let i = 0; i < U.SIZE; i++) { const x = U.turn(s, r, () => .5); assert.ok(x, `第 ${r.n} 輪第 ${i + 1} 顆`); if (x.extra) at.push(U.turns(s, 'alumn')); }
  assert.deepEqual(at, [90, 180, 270, 360], '運氣再差，每 90 顆也有一個特別獎'); assert.equal(U.tokens(s, NOW).paid - paid, 360, '代幣兩台共用'); const had = P.mine(s); for (const id of [...bigs, ...U.BOX.alumn.specials, 'pbearh', 'gbear', 'ptubeu', 'gtube', 'pcharge']) assert.ok(had.has(id), id); assert.ok(!had.has('gradh'));
  C.settle(s); C.mergeAll(s); assert.deepEqual(['guild', 'gradh'].map(p => C.town(s).filter(b => b.part === p).map(b => b.lv)), [[7], [7]]); const b = C.readBackup(JSON.stringify({ ...s, v: 1 })); assert.equal(U.turns(b, 'alumn'), 360); assert.equal(Object.keys(b.town.into).length, 22);
  const rw = R.rewards(s, NOW), lv = id => rw.feats.find(f => f.id === id).lv; assert.deepEqual(['uniro', 'alure', 'gradd', 'fours', 'whole'].map(lv), [4, 4, 1, 1, 2]); for (const id of ['gradk', 'credk', 'hirek', 'bellk']) assert.ok(rw.titles.find(t => t.id === id).got, id);
});

test('成為小行星：畢聯會集滿才開，十二輪各四十次，120 次一定有一個特別獎，背景只會有一張，隱藏賞沒有保底，地面站剛好七級', () => {
  const all = { ...ITEMS, ...GOODS }, arts = file('../docs/js/arts.js'), G = U.RADIOS, B = U.BOX.radio, bigs = G.flatMap(r => r.big.slice(1)); assert.deepEqual([G.length, new Set(bigs).size, PAGES.length, new Set(G.map(r => r.name)).size], [12, 48, 12, 12]); assert.equal(new Set([...U.ROUNDS, ...U.GRADS, ...G].flatMap(r => r.mid)).size, 63 + 60 + 84, '三個抽獎的中獎都不重複');
  for (const r of G) { assert.equal(U.tiers(r).flatMap(t => t[2]).length, 40); assert.deepEqual([r.big.length, r.big[0], r.mid.length], [5, 'radioh', 7]); for (const id of r.mid.slice(0, 6)) assert.ok(all[id] && !all[id].limit && !all[id].feat, id); for (const id of r.big.slice(1)) assert.ok(all[id] || titleOf(id) || arts.includes(`['${id}', '`), id); }
  const s = st(), fill = rs => { for (const r of rs) for (const id of r.big) { const d = s.draw[r.key] ||= {}; d[Object.keys(d).length + 1] = id; } }; fill(U.ROUNDS); assert.equal(U.turn(s, G[0], () => .5), null, '畢聯會還沒轉完'); fill(U.GRADS); assert.equal(U.nowOn(s), G[0]); const at = [];
  for (const r of G) for (let i = 0; i < 40; i++) { const x = U.turn(s, r, () => .5); assert.ok(x && !x.bonus, `第 ${r.n} 輪第 ${i + 1} 次`); if (x.extra) at.push(U.turns(s, 'radio')); }
  assert.deepEqual(at, [120, 240, 360, 480], '運氣再差，每 120 次也有一個特別獎'); const got = U.gotten(s, 'radio'); assert.equal(got.length, 4); assert.equal(got.filter(id => B.either.includes(id)).length, 1, '背景二選一'); assert.equal(U.turn(s, G[11], () => 0), null); assert.deepEqual(U.veiled(s, 'radio'), []);
  C.settle(s); C.mergeAll(s); assert.deepEqual(['guild', 'gradh', 'radioh'].map(p => C.town(s).filter(b => b.part === p).map(b => b.lv)).at(-1), [7]); const b = C.readBackup(JSON.stringify({ ...s, v: 1 })); assert.equal(U.turns(b, 'radio'), 480); assert.deepEqual(U.gotten(b, 'radio'), got, '特別獎記在 41 到 80 號，備份帶得走');
  const rw = R.rewards(s, NOW); assert.ok(['eachk', 'satk', 'namek', 'silek', 'gotk', 'asterk'].every(id => rw.titles.find(t => t.id === id).got)); assert.deepEqual(['dials', 'named'].map(id => rw.feats.find(f => f.id === id).lv), [4, 1]);
  // 隱藏賞：前六輪 0.5%、後六輪 1%，只有沒中特別獎的時候才會擲；六個都拿過就不會再出現
  assert.deepEqual([U.veil(G[5]), U.veil(G[6])], [.005, .01]); const lucky = st(); lucky.draw = structuredClone(s.draw); for (const r of G) delete lucky.draw[r.key]; let k = 0; const seq = [.9, .001, .3, .5], x = U.turn(lucky, G[0], () => seq[k++ % 4]); assert.ok(x.extra || x.bonus); assert.ok(!(x.extra && x.bonus));
});

test('抽到自己買過的，換成的鑽石真的有進帳', () => {
  const s = st({ draw: { union0001: { 1: 'hoodie' } } }), dup = () => R.rewards(s, NOW).feats.find(f => f.id === 'tendr').n; assert.deepEqual([P.drawn(s).gem, dup()], [0, 0]); s.own.hoodie = 900; assert.deepEqual([P.drawn(s).gem, dup()], [3, 1]); s.coined = { begun: 1 }; assert.equal(P.drawn(s).gem, 10, '調低以前就開始轉的那一輪，照舊的算'); s.draw = { union0001: { 1: 'x4' } }; s.own = {}; s.chest = { b2612281: 'hoodie' }; s.draw.union0002 = { 1: 'hoodie' }; assert.equal(P.drawn(s).gem, 3, '寶箱先開到、扭蛋又轉到，也算重複'); assert.ok(P.mine(s).has('hoodie'));
});

test('扭蛋的鑽石調低：已經開始轉的那一輪照舊，下一輪才用新的；一輪拿回來的不到兩成', () => {
  const small = (s, r) => U.inside(s, r).find(x => x.k === 'C').ids, gems = l => l.reduce((n, id) => n + (id[0] === 'g' ? +id.slice(1) : 0), 0), s = st(); U.turn(s, U.ROUNDS[0], () => .99); s.coined = { union: 0 }; C.settle(s); assert.equal(s.coined.begun, 1);
  assert.deepEqual([gems(small(s, U.ROUNDS[0])), gems(small(s, U.ROUNDS[1]))], [20, 5]); for (let i = 1; i < U.SIZE; i++) assert.ok(U.turn(s, U.ROUNDS[0], () => .5)); assert.equal(U.count(s, U.ROUNDS[0]), U.SIZE); assert.equal(U.inside(s, U.ROUNDS[0]).flatMap(x => x.left).length, 0); C.settle(s); assert.equal(s.coined.begun, 1, '只記那一次');
  for (const m of ['union', 'alumn', 'radio']) { const r = U.rounds(m)[4], all = gems(small(st(), r)) + 3 * r.mid.length; assert.ok(all < U.sizeOf(m) * U.PRICE * .2, `${m} 全部都有了，拿回 ${all}`); }
});

test('裝飾可以放很多個：又抽到先留著，要換鑽石才換，換了也換得回來；以前自動換掉的鑽石不變', () => {
  const ev = P.pine(+new Date('2026-12-26T12:00')), lamp = ev.rows[2][2][0], s = st({ draw: { [ev.key]: { 1: lamp, 2: lamp } } }), at = () => Object.keys(s.town.at).filter(k => k.startsWith('deco|')).sort(), gem = () => R.rewards(s, NOW).gem;
  const old = gem(); C.settle(s); assert.deepEqual([s.melt, gem(), at()], [{ [lamp]: 1 }, old, [`deco|${lamp}`]], '以前的：第二個已經換成鑽石了'); assert.deepEqual(P.copies(s, lamp), { n: 1, out: 1, sell: 0, back: 15 });
  s.draw[ev.key][3] = lamp; C.settle(s); assert.deepEqual([gem(), at()], [old, [`deco|${lamp}`, `deco|${lamp}|2`]], '新抽到的先留著，多放一個'); assert.notEqual(s.town.at[`deco|${lamp}`], s.town.at[`deco|${lamp}|2`]);
  const spot = s.town.at[`deco|${lamp}|2`]; assert.equal(R.melt(s, lamp, 1, `deco|${lamp}`), 0); C.settle(s); assert.deepEqual([gem(), at(), s.town.at[`deco|${lamp}`]], [old + 15, [`deco|${lamp}`], spot], '換掉第一個，第二個留在原地'); R.melt(s, lamp, 1); assert.equal(s.melt[lamp], 2, '最少留一個');
  assert.equal(R.melt(s, lamp, -2), 0); C.settle(s); assert.deepEqual([gem(), at().length, s.melt], [old - 15, 3, {}], '兩個都換回來'); s.swap = { 1766700000000: 1e4 }; R.melt(s, lamp, 1); assert.ok(R.melt(s, lamp, -1) > 0, '鑽石不夠就換不回來'); assert.equal(s.melt[lamp], 1);
  const b = C.settle(C.readBackup(JSON.stringify({ ...s, v: 1 }))); assert.deepEqual([b.melt, b.town.at], [s.melt, C.settle(s).town.at], '備份帶得走'); assert.deepEqual(C.readBackup(JSON.stringify({ v: 1, sessions: [], melt: { fl11: -1, 'x<': 2, fl10: 3 } })).melt, { fl10: 3 });
  assert.deepEqual(C.merge3({}, { melt: { fl11: 1 } }, { melt: { fl11: 2, fl10: 1 } }).melt, { fl11: 2, fl10: 1 }, '兩台都剛更新，取多的'); assert.deepEqual(C.merge3({ melt: { fl11: 2 } }, { melt: { fl11: 1 } }, { name: '還沒更新的那台' }).melt, { fl11: 1 });
});

test('改價錢：第一次打開新版就記下以前付錢轉了幾次，之後再轉不會多記；備份、兩台合併都留得住', () => {
  const s = st(); for (let i = 0; i < 16; i++) U.turn(s, U.ROUNDS[0], () => .9); s.draw.onyx2612 = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [i + 1, 'c100'])); C.settle(s); assert.deepEqual(s.coined, { union: 6, onyx2612: 4, begun: 1 }); const was = R.rewards(s, NOW); assert.equal(P.spent(s), 6 * U.COIN + 4 * 100);
  for (let i = 0; i < 3; i++) U.turn(s, U.ROUNDS[0], () => .9); C.settle(s); assert.equal(s.coined.union, 6); assert.ok(U.turnCost(s).gem === 3 * U.PRICE && R.rewards(s, NOW).coin >= was.coin, '新轉的用鑽石，金幣不會少'); assert.deepEqual(C.settle(C.readBackup(JSON.stringify(C.portable(s)))).coined, s.coined);
  assert.deepEqual(C.land(s, C.merge3(s, { ...s }, { ...s, coined: undefined, name: '別台' })).coined, s.coined, '還沒更新的那台把它弄丟了，也留得住'); assert.deepEqual(C.merge3(st(), { ...st(), coined: { union: 2 } }, { ...st(), coined: { union: 5, onyx2612: 1 } }).coined, { union: 5, onyx2612: 1 });
  assert.equal(C.readBackup(JSON.stringify({ v: 1, sessions: [], coined: { union: -4, 'x<': 5, onyx2612: 3 } })).coined.union, undefined);
});

test('鑽石換金幣：1 換 60，換掉的鑽石會扣，亂寫的不算', () => {
  const s = st({ draw: { pine2612: { 1: 'g10', 2: 'g10' } } }), a = R.rewards(s, NOW); s.swap[NOW] = 7; const b = R.rewards(s, NOW); assert.deepEqual([b.gem - a.gem, b.coin - a.coin], [-7 + 2, 7 * R.RATE], '第一次換，成就會送 2 顆');
  assert.deepEqual(C.readBackup(JSON.stringify({ v: 1, sessions: [], swap: { [NOW]: 7, x: 5, [NOW + 1]: -3, [NOW + 2]: 'a' } })).swap, { [NOW]: 7 }); assert.deepEqual(C.merge3(st(), { ...st(), swap: { 1798000000000: 5 } }, { ...st(), swap: { 1798000000001: 6 } }).swap, { 1798000000000: 5, 1798000000001: 6 }, '兩台裝置各換一次都要算');
});

test('每日登入：連續、補簽卡、里程碑、全勤，全部從哪幾天打開過算出來', () => {
  const run = (from, n, h = 9) => Object.fromEntries(Array.from({ length: n }, (_, i) => [C.ymd(+new Date(from + 'T12:00') + i * 864e5), h])), at = (login, now) => LG.logins({ login }, +new Date(now + 'T12:00')), pick = (l, ...ks) => ks.map(k => l[k]);
  assert.deepEqual(pick(at({}, '2026-10-01'), 'run', 'total', 'here', 'coin', 'gem'), [0, 0, false, 0, 0]); assert.deepEqual(pick(at(run('2026-10-01', 3), '2026-10-03'), 'run', 'total', 'here', 'coin', 'gem'), [3, 3, true, 200 + 220 + 240, 2 + 2 + 3 + 30], '第 3 天的里程碑是 30 顆鑽石');
  assert.deepEqual(pick(at(run('2026-10-01', 3), '2026-10-04'), 'run', 'here'), [3, false], '今天還沒打開，昨天有來就還在連續'); assert.equal(at(run('2026-10-01', 3), '2026-10-05').run, 0, '漏了一天又沒有補簽卡');
  assert.deepEqual(pick(at({ ...run('2026-10-01', 7), '2026-10-09': 9 }, '2026-10-09'), 'run', 'card', 'saved', 'best'), [8, 0, 1, 8], '用掉一張，從第 8 天接著算'); assert.deepEqual(pick(at({ ...run('2026-10-01', 14), '2026-10-18': 9 }, '2026-10-18'), 'run', 'card', 'best', 'again'), [1, 0, 14, 0], '漏三天，兩張不夠'); assert.equal(at({ ...run('2026-10-01', 7), ...run('2026-10-20', 7) }, '2026-10-26').again, 1);
  assert.deepEqual([LG.prizeOn(1), LG.prizeOn(7), LG.prizeOn(8), LG.prizeOn(700)], [{ coin: 200, gem: 2 }, { coin: 500, gem: 15 }, { coin: 240, gem: 2 }, { coin: 1000, gem: 30 }]); for (let n = 1; n < 60; n++) assert.ok(LG.prizeOn(n).coin >= 200 && LG.prizeOn(n).gem > 0 && LG.prizeOn(n + 7).coin >= LG.prizeOn(n).coin && LG.prizeOn(n + 7).gem >= LG.prizeOn(n).gem, '每天至少夠抽一次石破花開，連續愈多天，同一格不會變少');
  assert.deepEqual([at(run('2026-11-01', 30), '2026-11-30').full, at(run('2026-11-01', 29), '2026-11-29').full], [1, 0]); assert.deepEqual([at(run('2026-10-01', 3, 4), '2026-10-03').hour(2, 5), at(run('2026-10-01', 3, 4), '2026-10-03').hour(4, 8)], [3, 0], '存的是幾點加 1');
  const s = st({ login: run('2026-10-01', 30) }), r = R.rewards(s, NOW), z = R.rewards(st(), NOW); assert.ok(P.mine(s).has('mornb') && !P.mine(s).has('sunlh')); assert.equal(U.tokens(s, NOW).spare - U.tokens(st(), NOW).spare, 5); assert.ok(B.chests(s, NOW).some(c => c.key === 'xlogin0001n3')); assert.equal(r.f.coin - z.f.coin, r.f.login.coin); assert.ok(r.titles.find(t => t.id === 'dailyk').got); assert.equal(new Set(LG.PATH.map(x => x[0])).size, LG.PATH.length);
  const back = C.readBackup(JSON.stringify({ v: 1, sessions: [], login: { '2026-10-01': 9, '2026-10-02': 99, nope: 3, '2026-10-03': 24 }, chest: { xlogin0001n3: 'g5' } })); assert.deepEqual(back.login, { '2026-10-01': 9, '2026-10-03': 24 }); assert.deepEqual(back.chest, { xlogin0001n3: 'g5' });
  // 2027 年起，加倍要最近七天有練過
  const old = run('2026-12-01', 20), y = run('2027-01-01', 28), set = (...ds) => ds.map(d => ({ start: +new Date(d + 'T20:00'), sets: [{}] })), sum = (login, sessions, now) => LG.logins({ login, sessions }, +new Date(now + 'T12:00')).coin, full = n => Array.from({ length: n }, (_, i) => LG.prizeOn(i + 1).coin).reduce((a, b) => a + b, 0), flat = n => Array.from({ length: n }, (_, i) => LG.prizeOn(i + 1, false).coin).reduce((a, b) => a + b, 0);
  assert.equal(sum(old, [], '2026-12-20'), full(20), '規則改以前領的一毛都不能少'); assert.equal(sum(y, [], '2027-01-28'), flat(28), '只打開不練，沒有加倍'); assert.equal(sum(y, set('2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25'), '2027-01-28'), full(28), '一週練一次就跟以前一模一樣');
  assert.equal(sum(y, set('2027-01-28'), '2027-01-28') - flat(28), LG.prizeOn(28).coin - LG.prizeOn(28, false).coin, '晚上才練，今天早上領的也補上'); assert.deepEqual([at(y, '2027-01-28').fit, LG.logins({ login: y, sessions: set('2027-01-22') }, +new Date('2027-01-28T12:00')).fit, LG.logins({ login: y, sessions: set('2027-01-21') }, +new Date('2027-01-28T12:00')).fit], [false, true, false], '第七天還算，第八天就不算');
});

test('星座賞：一個月一個星座接著換，集滿八件解開稱號，十二個都集滿是尊爵', () => {
  const year = P.STARS.slice(0, 13); assert.equal(P.starNow(+new Date('2026-12-24T23:59')), null); assert.equal(P.starNow(+new Date('2026-12-25T00:00')).id, 'capri'); assert.equal(P.starNow(+new Date('2027-01-20T00:00')).id, 'aqua'); year.forEach((e, i) => i && assert.equal(e.from, year[i - 1].to, `${e.key} 沒有接上`)); assert.equal(new Set(year.map(e => e.id)).size, 12); assert.equal(year[12].id, 'capri', '輪一圈回到摩羯');
  for (const e of year) { const ids = e.rows.flatMap(r => r[2]), s = SIGNS[e.id]; assert.equal(ids.length, 30); assert.deepEqual([...ids.slice(0, 8)].sort(), [...s.gifts].sort(), `${s.name}的八件`); assert.equal(new Set(s.gifts).size, 8); assert.equal(s.stars.length, 8); const cash = ids.filter(i => /^c\d+$/.test(i)).reduce((n, i) => n + +i.slice(1), 0) / 30; assert.ok(cash < e.price, '不能一直抽就賺錢'); }
  const ev = year[0], s = st({ sessions: ['2026-12-26', '2026-12-27'].map(d => ses(d, [set('bench')])) }); assert.equal(P.tickets(s, ev).free, 3 + 2, '練一天一張'); assert.equal(litOf('capri', P.mine(s)).length, 0);
  let x = 7; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647; for (let n = 1; n <= 30; n++) assert.ok(P.tear(s, ev, n, rnd)); assert.equal(P.tear(s, ev, 31, rnd), null); assert.equal(litOf('capri', P.mine(s)).length, 8);
  let r = R.rewards(s, NOW); assert.ok(r.titles.find(t => t.id === 'zcapri').got); assert.ok(!r.titles.find(t => t.id === 'zaqua').got && !r.titles.find(t => t.id === 'zodik').got); assert.equal(B.chests(s).filter(c => c.tier === 4).length, 2, '兩個星光寶箱'); assert.ok(!R.owns(s, 'bzodia'));
  for (const e of year.slice(1, 12)) s.draw[e.key] = Object.fromEntries(SIGNS[e.id].gifts.map((g, i) => [i + 1, g])); r = R.rewards(s, NOW); assert.ok(r.titles.find(t => t.id === 'zodik').got, '黃道之主'); assert.ok(R.owns(s, 'bzodia'), '超華麗背景');
});

test('夥伴：八十九隻和二十四套套裝都有介紹、有自己的姿勢、有地方可以拿', () => {
  const ids = Object.keys(DOGS), dex = file('../docs/js/dex.js'); assert.equal(ids.length + 1, 100 + 24, '加上果果和二十四套'); assert.deepEqual(ids.filter(id => !new RegExp(`\\['${id}', '`).test(dex) && !LORE.some(l => l[0] === id && l.every(Boolean)) && !TELLS[id]?.every(Boolean)), [], '少了介紹'); assert.deepEqual(ids.filter(id => !Object.values(POSES).some(p => p.who === (DOGS[id].of || id))), [], '少了專屬姿勢');
  for (const id of ids.slice(1)) { const i = ITEMS[id]; assert.ok(i.cost || i.coin || i.gem || i.limit || i.feat, `${id} 沒有地方拿`); if (i.feat) assert.ok(R.rewards(st(), NOW).feats.some(f => f.id === i.feat[0]), `${id} 的成就`); }
  const s = st({ sessions: times(6, i => ({ ...ses(day(i), [set('bench')]), start: +new Date(`${day(i)}T21:10`), end: +new Date(`${day(i)}T22:00`) })) }); assert.ok(R.owns(s, 'wolf'), '晚上練五天'); assert.ok(!R.owns(st(), 'wolf'));
});

test('稱號：一開始都沒有，代號可以放進好友看得到的欄位', () => {
  assert.equal(R.rewards(st(), NOW).titles.filter(t => t.on || t.lv).length, 0); assert.ok(TITLES.every(t => /^[a-z0-9]{2,12}$/.test(t.id) && t.goal > 0 && (t.m == null || t.rank === 6 ? t.gem > 0 : !t.gem))); assert.equal(titleOf('yeark.0').id, 'yeark'); assert.equal(titleOf('nope'), null);
});

test('石破花開收齊一個月的 18 樣：少一樣就沒有稱號，齊了給稱號和 300 鑽，兩池二十四個都對得上', () => {
  const whole = TITLES.filter(t => t.rank === 6 && t.m != null); assert.equal(whole.length, 24); assert.equal(new Set(TITLES.map(t => t.name)).size, TITLES.length, '稱號重複了');
  for (const side of ['onyx', 'petal']) for (const m of [0, 11]) { const p = D.poolAt(side, 2026, m), l = [...p.odd, ...p.rare], id = `${side === 'onyx' ? 'xst' : 'xfl'}${String(m + 1).padStart(2, '0')}`, get = n => { const s = st({ draw: { [p.key]: Object.fromEntries(l.slice(0, n).map((q, i) => [i + 1, q])) } }), rw = R.rewards(s, NOW); return [rw.titles.find(t => t.id === id), rw.gem]; }, [a, ga] = get(17), [b, gb] = get(18); assert.ok(!a.got && a.n === 17, id); assert.ok(b.got && b.gem === 300, id); assert.ok(gb - ga >= 300, id); }
});

test('十二個月都收齊：兩池各一個永恆稱號，少一樣（包括原色版）就沒有', () => {
  for (const [side, id] of [['onyx', 'xst00'], ['petal', 'xfl00']]) { const draw = {}, p = m => D.poolAt(side, 2027, m); for (let m = 0; m < 12; m++) draw[p(m).key] = Object.fromEntries([...p(m).odd, ...p(m).rare].map((q, i) => [i + 1, q])); const get = d => R.rewards(st({ draw: d }), NOW).titles.find(t => t.id === id), a = get(draw); assert.deepEqual([a.goal, a.n, a.got, a.rank, a.gem], [218, 216, false, 7, 1200], id); draw[p(3).key][30] = p(3).hide[0]; draw[p(7).key][31] = p(7).hide[1]; assert.ok(get(draw).got, id); }
});

test('給朋友看的穿搭：符合安全規則、不超過 200 字，稱號和插圖不會被擠掉', () => {
  const ok = s => s.length <= 200 && /^([a-z]{2,8}:[a-z0-9]{2,12}[.][0-9],?)*$/.test(s), full = Object.fromEntries(['coat', 'pose', 'hat', 'face', 'neck', 'top', 'bottom', 'feet', 'waist', 'wrist', 'hand', 'back'].map(k => [k, 'abcdefghijkl.9'])), s = st({ title: 'yeark', show: 'mochi' }); s.wear.me = full; s.wear.pet = { ...full, dog: 'mochi.0' };
  const l = C.live(s); assert.ok(ok(l.me), l.me); assert.ok(ok(l.pet)); assert.match(l.me, /title:yeark\.0/); assert.match(l.me, /show:mochi\.0/); assert.match(file('../firestore.rules'), /\[a-z\]\{2,8\}:\[a-z0-9\]\{2,12\}\[\.\]\[0-9\],\?/, '規則改了，這裡要一起改');
  assert.ok(Object.keys({ ...ITEMS, ...GOODS }).every(k => /^[a-z0-9]{2,12}$/.test(k)));
});

test('備份：新的欄位存得回來，亂改的檔案不會壞', () => {
  const s = st({ steps: { [TODAY]: 8123 }, diary: { [TODAY]: { mood: 5, text: '好' } }, met: { egg: TODAY }, notes: { bench: '座椅第 4 格' }, draw: { snow2612: { 7: 'puff' } }, title: 'yeark', show: 'me' }); s.own.camp = 900; s.town.spot.gate = '4,2'; const b = C.readBackup(JSON.stringify(C.portable(s)));
  for (const k of ['steps', 'diary', 'met', 'notes', 'draw', 'title', 'show', 'own']) assert.deepEqual(b[k], s[k], k); assert.equal(b.town.spot.gate, '4,2');
  const bad = C.readBackup(JSON.stringify({ v: 1, sessions: [], steps: { x: 5, [TODAY]: 'a' }, diary: { [TODAY]: null, [day(1)]: { mood: 9 } }, met: { '<b>': TODAY, egg: 'x' }, notes: { '<i>': 'x', bench: 'y'.repeat(500) }, draw: { snow2612: [1], evil: { 1: 'puff' }, pine2612: { 99: 'g5', 2: '<x>' } }, title: '<script>', show: {}, own: { camp: 'x' }, town: { spot: { gate: 'a,b', '<x>': '2,2' } } }));
  assert.deepEqual([bad.steps, bad.diary, bad.met, bad.draw, bad.title, bad.show, bad.town.spot], [{}, {}, {}, {}, '', '', {}]); assert.equal(bad.notes.bench.length, 60); assert.deepEqual(Object.keys(bad.notes), ['bench']); R.rewards(C.settle(bad), NOW);
});

test('兩台裝置：步數、日記、小隊、抽獎、備註各自改過都留得下來', () => {
  const base = C.portable(st({ steps: { [day(1)]: 5000 }, draw: { snow2612: { 1: 'c100' } } })), a = structuredClone(base), b = structuredClone(base);
  a.met.egg = TODAY; a.draw.snow2612[7] = 'puff'; a.notes.bench = '座椅 4'; a.town.spot.gate = '4,2'; b.diary[TODAY] = { mood: 4, text: '好' }; b.draw.snow2612[8] = 'g5'; b.steps[TODAY] = 9000; b.own.camp = 900; b.town.spot.dish = '4,2';
  const m = C.settle({ ...C.fresh(), ...C.merge3(base, a, b) }); assert.deepEqual(m.draw.snow2612, { 1: 'c100', 7: 'puff', 8: 'g5' }); assert.deepEqual([m.met.egg, m.notes.bench, m.diary[TODAY].mood, m.steps[TODAY], m.steps[day(1)], m.own.camp], [TODAY, '座椅 4', 4, 9000, 5000, 900]);
  const at = Object.values(R.sites(m)).map(String); assert.equal(new Set(at).size, at.length, '兩座搬到同一塊地也不會疊在一起');
});

test('抽獎裡的三十七隻小隊員：每一隻剛好在一個箱子裡，已經開始的箱子一格都沒有動，抽到就入隊', () => {
  const mates = ev => ev.rows.flatMap(r => r[2]).filter(id => /^mate/.test(id)), pines = Array.from({ length: 13 }, (_, m) => P.pine(+new Date(2026, 11 + m, 15)));
  assert.deepEqual([...P.RUNS, ...P.STARS].filter(e => e.from < '2028').concat(pines).flatMap(mates).sort(), Object.keys(L.CREW).filter(id => /^mate/.test(id))); for (const key of ['snow2612', 'capri2612', 'pine2612']) assert.deepEqual(mates(P.boxOf(key)), [], key);
  assert.deepEqual([P.size(P.boxOf('capri2612')), P.boxOf('capri2612').rows.flatMap(r => r[2]).filter(id => id === 'c150').length], [30, 8]); for (const p of pines) assert.equal(P.size(p), 40); for (const e of P.STARS) assert.equal(P.size(e), 30);
  const s = C.settle(st({ draw: { lion2701: { 5: 'mate01' } } })); assert.ok(s.met.mate01 && !s.met.mate02); assert.equal(R.rewards(s, NOW).f.crew, 1); for (let i = 0; i < 200; i++) { const t = st({ chest: { b2612211: 's1' } }); assert.ok(!/^(mate|vip)/.test(L.plant(t, R.rewards(t, NOW).crew, i % 2)), '種子開不出來'); }
});

test('縮圖的姿勢：同一頁每一件都不一樣，限定的不會先露出來', () => {
  const by = {}; for (const i of Object.values(ITEMS)) if (!i.limit) (by[i.slot] ||= []).push(i.id);
  for (const slot in by) for (const kind of ['me', 'iron', 'sis', 'wood']) { const l = by[slot].map((_, i) => pickPose(kind, slot, i)), can = Object.values(POSES).filter(p => fits(p.id, kind) && !p.limit).length; assert.ok(new Set(l).size >= Math.min(l.length, slot === 'hand' ? 15 : can - 12), `${kind} ${slot} ${l.length} 件只有 ${new Set(l).size} 種`); assert.ok(l.every(p => fits(p, kind) && !POSES[p].limit)); }
});

test('圖都在：插圖、每個開場要用的檔案、離線清單', async () => {
  const src = file('../docs/js/arts.js'), ids = [...src.matchAll(/^ {2}\['([a-z]+)', '/gm)].map(m => m[1]); assert.equal(ids.length, 100); for (const id of [...ids, ...['gate', 'road', 'lawn', 'gate2', 'road2', 'lawn2', 'glow'].map(k => `sk-${k}`), ...['a', 'a2', 'at', 'b', 'b2', 'bt', 'p', 'cap'].map(k => `gr-${k}`), ...['oa-l', 'oa-d', 'oa-n', 'oa-p', 'oa-c', 'oa-t', 'ob-a', 'ob-ap', 'ob-b', 'ob-bs', 'ob-c', 'ob-cf', 'ob-p', 'ob-t'], ...['onyx', 'petal'].flatMap(s => Array.from({ length: 12 }, (_, m) => `tab-${s}${String(m + 1).padStart(2, '0')}`))]) assert.ok(fs.existsSync(new URL(`../docs/art/${id}.webp`, import.meta.url)), id);
  assert.equal(ARTS.length, 160); assert.equal(new Set(ARTS.map(a => a.id)).size, 160); for (const a of ARTS) { assert.ok(fs.existsSync(new URL(`../docs/art/${a.id}.webp`, import.meta.url)), a.id); assert.ok(a.name && a.who && a.how && a.text, a.id); }
  // 合照：同一個月兩張單人照都有才有，隔壁月的不算
  const has = (...l) => { const s = st({ draw: { [D.poolAt('onyx', 2027, 0).key]: Object.fromEntries(l.map((id, i) => [i + 1, id])) } }), rw = R.rewards(s, NOW); return id => ARTS.find(a => a.id === id).got(s, rw); }; assert.deepEqual([has('gaa01')('both01'), has('gaa01', 'faa02')('both01'), has('gaa01', 'faa01')('both01'), has('gaa01', 'faa01')('both02')], [false, false, true, false]);
  const js = fs.readdirSync(new URL('../docs/js', import.meta.url)).map(f => f.replace('.js', '')), sw = file('../docs/sw.js'), html = file('../docs/index.html'); for (const f of js) assert.ok(sw.includes(`'${f}'`), `sw.js 少了 ${f}`); 
  // 預先載入的剛好是 app.js 一開始就要的：少了會一支等一支，多了第一次打開會變慢（2026-12-28 從 1.9 MB 減到 1.3 MB）
  const now = new Set(), q = ['app']; while (q.length) { const f = q.pop(); if (now.has(f)) continue; now.add(f); q.push(...[...file(`../docs/js/${f}.js`).matchAll(/^(?:import|export)[^'\n(]*?'\.\/([\w-]+)\.js'/gm)].map(m => m[1])); }
  const pre = [...html.matchAll(/rel="modulepreload" href="js\/(\w+)\.js"/g)].map(m => m[1]); assert.deepEqual(pre.sort(), [...now].filter(f => f !== 'app').sort()); for (const f of ['marks', 'decor', 'event', 'tips', 'shop', 'dex']) assert.ok(!now.has(f), `${f} 又變成一打開就要載了`);
  assert.equal(new Set([...FOES, ...GIANTS, ...WORLDS].map(f => f.id)).size, 80); assert.deepEqual([...ROTA].sort(), FOES.map(f => f.id).sort());
  const weak = Object.fromEntries(FOES.map(f => [f.id, f.weak])); ROTA.forEach((_, i) => assert.equal(new Set([0, 1, 2, 3, 4].map(k => weak[ROTA[(i + k) % ROTA.length]])).size, 5, `從 ${ROTA[i]} 開始的五隻有重複的弱點`));
  assert.deepEqual(C.lineup(+new Date(2026, 11, 21)).map(f => f.id), ['rain', 'towel', 'sofa', 'bag', 'bed'], '這週已經在打的不能換'); assert.deepEqual([C.teamBoss({}, '2026-12-21').id, C.worldBoss('2026-12-21').id], ['tome', 'grav'], '名單變長，打贏過的不會換成別隻'); assert.deepEqual([C.teamBoss({}, '2026-12-28').id, C.worldBoss('2026-12-28').id], ['donut', 'mam'], '下一週的也不換'); assert.deepEqual([C.teamBoss({}, '2027-01-04').id, C.worldBoss('2027-01-04').id], ['mahjo', 'sugar'], '名單變成八十隻以前就排好的那一週');
});

// 少一個名字，那一頁就整個打不開，而且要有人點進去才會發現（聊天是按下去才下載的）
test('每個檔要拿的名字，那邊都真的有', async () => {
  const dir = new URL('../docs/js/', import.meta.url); for (const f of fs.readdirSync(dir)) {
    const e = await import(new URL(f, dir)).then(() => 0, e => e); assert.ok(!(e instanceof SyntaxError), `${f}：${e.message}`);   // Node 沒有畫面，跑不起來沒關係，只看連不連得上
    const src = file('../docs/js/' + f); for (const [, as, mod] of src.matchAll(/import \* as (\w+) from '\.\/(\w+\.js)'/g)) { const all = await import(new URL(mod, dir)).catch(() => 0); if (all) for (const [, n] of src.matchAll(new RegExp(`(?<![\\w.$])${as}\\.(\\w+)`, 'g'))) assert.ok(n in all, `${f}：${mod} 沒有 ${n}`); }
  }
});

test('校園格局：每塊建地、每個地標格都不重複，環校道路包住整個校園', () => {
  const L = K.lots(600); assert.equal(new Set(L.map(l => `${l.x},${l.y}`)).size, 600); assert.ok(L.slice(0, K.HOMEY).every(l => K.inside(l.i, l.j)) && L.slice(K.HOMEY).every(l => !K.inside(l.i, l.j)));
  // 校園放大到 16 × 19 格，放得下 500 棟以上；放大以前就有的 124 塊建地，號碼和位置都不能變，不然蓋好的房子會自己搬家
  assert.ok(K.HOMEY > 500, String(K.HOMEY)); assert.deepEqual([0, 50, 123].map(n => [L[n].i, L[n].j]), [[1, 2], [1, 4], [-3, -3]]); assert.ok(L.slice(0, 124).every(l => l.i > -4 && l.i < 5 && l.j > -5 && l.j < 8));
  assert.ok(L.every(l => ['lots', 'free'].includes(K.kind(l.i, l.j)))); assert.ok(K.BLOCKS.every(([i, j]) => K.kind(i, j) === 'site')); assert.deepEqual([K.kind(0, 0), K.kind(1, 1), K.kind(2, 2)], ['gym', 'plaza', 'gate']);
  // 捷運繞在校園外面；環狀公路包住校園、新城、園區、機場和車站，路和鐵路都不會壓到街廓
  const inn = (P, x, y) => { let on = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [p, q] = P[a], [u, v] = P[b]; if ((q > y) !== (v > y) && x < (u - p) * (y - q) / (v - q) + p) on = !on; } return on; }, four = l => l.flatMap(([i, j]) => [[0, 0], [2, 0], [0, 2], [2, 2]].map(([a, b]) => [i * K.PITCH + a, j * K.PITCH + b])), out = K.BLOCKS.filter(b => !K.inside(...b)), hold = [K.AIR, K.HUB].flatMap(([c, r, w, h]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => K.spot(c + a * w, r + b * h)));
  for (const p of four(K.CAMPUS)) assert.ok(inn(K.METRO, ...p) && K.nearest(K.METRO, ...p).d > 1.2, `捷運壓到校園 ${p}`); for (const p of four(out.filter(b => K.inCity(...b)))) assert.ok(!inn(K.METRO, ...p) && K.nearest(K.METRO, ...p).d > 1.2, `捷運壓到新城 ${p}`); for (const p of [...four(K.BLOCKS), ...hold, ...K.SEA]) assert.ok(inn(K.LOOP, ...p) && K.nearest(K.LOOP, ...p).d > 2, `公路壓到 ${p}`); for (const p of K.LOOP) assert.ok(inn(K.RAIL, ...p) && K.nearest(K.RAIL, ...p).d > 2.2, '鐵路壓到公路'); for (const p of four(K.ISLE)) assert.ok(inn(K.SEA, ...p), `島跑到海外面 ${p}`);
  assert.ok(out.filter(b => K.inCity(...b)).length > Object.values(GOODS).filter(g => g.slot === 'land').length, '新城放得下全部的大型建築');
  // 進城繞行的車都是一整圈，不會開到能蓋房子的地上（轉角磨圓，容許切到一點點）；可以蓋的地都離環狀公路夠遠
  const lot = (x, y) => { const i = Math.floor((x + .31) / K.PITCH), j = Math.floor((y + .31) / K.PITCH), a = x - i * K.PITCH, b = y - j * K.PITCH; return a > .05 && a < 1.95 && b > .05 && b < 1.95 && (K.canSit(i, j) || K.kind(i, j) === 'lots') ? `${i},${j}` : ''; };
  assert.equal(K.TRIPS.length, 10); for (const [n, T] of K.TRIPS.entries()) { assert.ok(T.every((p, k) => Math.hypot(p[0] - T.at(k - 1)[0], p[1] - T.at(k - 1)[1]) < 1), `第 ${n} 條斷掉了`); assert.deepEqual([...new Set(T.map(p => lot(...p)).filter(Boolean))], [], `第 ${n} 條開到房子上`); }
  assert.ok(K.OUTER.length > 800, String(K.OUTER.length)); assert.equal(new Set(K.lots(K.YARD).map(l => `${l.x},${l.y}`)).size, K.YARD); for (const p of four(K.OUTER)) assert.ok(inn(K.LOOP, ...p) && K.nearest(K.LOOP, ...p).d > 1.2, `公路壓到空地 ${p}`);
});

test('一格不是一座大的，就是四棟小的：新城和外面的空地兩種都能蓋，但是不會疊在一起', () => {
  const big = { own: { wheel: 1, carou: 1 } }, s = C.settle(st({ sessions: [ses('2026-12-01', [set('bench'), set('squat')])], ...big })), home = C.town(s)[0].k, L = K.lots(K.YARD), at = (i, j) => L.findIndex(l => l.i === i && l.j === j), city = K.BLOCKS.filter(b => K.inCity(...b)), [a, b] = city, wild = K.OUTER.at(-1);
  C.move(s, home, at(...a)); C.settle(s); assert.equal(K.cellOf(s.town.at[home]), a.join(), '小房子能蓋在新城'); R.moveSite(s, 'wheel', a.join()); assert.notEqual(R.sites(s).wheel.join(), a.join(), '有小房子的格子不能放大的'); R.moveSite(s, 'wheel', wild.join()); assert.deepEqual(R.sites(s).wheel, wild, '大型建築能放在外面的空地');
  // 兩台裝置合併後撞在一起：大的讓開，搬到最近的空位
  s.town.spot.carou = a.join(); const now = R.sites(s); assert.notEqual(now.carou.join(), a.join()); assert.ok(Math.hypot(now.carou[0] - a[0], now.carou[1] - a[1]) < 3, String(now.carou));
  // 校園滿了，新房子不會自己蓋到大型建築那一格；新的大型建築也不會放到有小房子的格子
  const full = C.settle(st({ inbody: [{ date: '2020-01-01', kg: 70, smm: 32, pbf: 18, bmr: 1600 }], food: Object.fromEntries(Array.from({ length: 700 }, (_, i) => [C.ymd(+new Date('2026-12-01') - i * C.DAY), { goal: 100, items: [{ name: '便當', p: 150, k: 100 }] }])), ...big })); assert.ok(C.town(full).length > K.HOMEY); const first = K.cellOf(K.HOMEY); assert.ok(C.town(full).some(b => K.cellOf(b.at) === first)); const again = C.settle({ ...full, town: { ...full.town, at: {}, spot: { wheel: first } } }); assert.ok(!C.town(again).some(b => K.cellOf(b.at) === first), '這一格有摩天輪了'); assert.equal(R.sites(again).wheel.join(), first);
  // 以前蓋在大道上的：搬到旁邊的空位。校門口那一格只有正門能放
  const old = st(big); old.town.spot = { wheel: '-8,11', carou: K.DOORWAY }; C.settle(old); old.town.spot = { wheel: '-8,11', carou: K.DOORWAY }; const moved = R.sites(old); assert.ok(K.inCity(...moved.wheel) && Math.hypot(moved.wheel[0] + 8, moved.wheel[1] - 11) < 2, String(moved.wheel)); assert.notEqual(moved.carou.join(), K.DOORWAY); assert.equal(moved.gate.join(), K.DOORWAY);
});

test('專屬規劃：看體脂和經驗決定方向，跟自己選的不一樣要講出來；給 AI 的不含身體數值', () => {
  const now = +new Date('2026-12-29T19:00:00+08:00'), who = (more, pbf) => ({ ...C.fresh(), exp: 1, inbody: pbf ? [{ date: '2026-12-20', kg: 71.3, smm: 31.7, pbf, bmr: 1590 }] : [], ...more }), go = (...a) => { const { goal, fix, week, eat, rookie } = blueprint(who(...a), now); return { ...goal, fix, week, eat, rookie }; };
  assert.deepEqual([go({ fat: 'm', goal: 'muscle' }, 24)].map(x => [x.goal, x.turn])[0], ['cut', true]); assert.deepEqual([go({ fat: 'f', goal: 'muscle' }, 21)].map(x => [x.goal, !!x.turn])[0], ['muscle', false], '同樣的體脂，女生不用先減');
  assert.notEqual(go({ fat: 'f', goal: 'cut' }, 16).goal, 'cut', '已經低於標準就不叫人減'); assert.notEqual(go({ fat: 'm', goal: 'cut', exp: 0 }, 9).goal, 'cut'); assert.equal(go({ fat: 'm', exp: 0 }, 26).both, true); assert.equal(go({ goal: 'strength' }).goal, 'strength', '沒有 InBody 就照自己選的');
  for (let days = 1; days <= 6; days++) for (const goal of Object.keys(C.GOALS)) { const b = go({ days, goal, fat: 'm' }, 17); assert.equal(b.week.length, days); assert.equal(new Set(b.week.map(d => d.day)).size, days); assert.ok(b.fix.length > 0 && b.fix.length < 4 && b.eat.meal > 15); assert.ok(!/undefined|NaN|null/.test(JSON.stringify([b.why, b.fix, b.eat.rate]))); }
  const t = brief(who({ fat: 'm' }, 24)); assert.ok(!/71\.3|31\.7|24%|體脂|骨骼肌/.test(t), t); assert.deepEqual(['x', 'f'].map(fat => C.readBackup(JSON.stringify({ ...C.fresh(), fat })).fat), ['', 'f']);
});

test('角色：選誰代表就是誰出場；小隊每一隻都有自己的介紹；賞的名字有年份', () => {
  const s = C.fresh(); assert.equal(R.facing(s), 'me'); const d = structuredClone(s); R.face(d, 'iron'); assert.equal(R.facing(d), 'iron'); R.face(d, 'me'); assert.equal(R.facing(d), 'me');
  const crew = Object.values(L.CREW); assert.ok(crew.every(c => c.bio?.length > 7), crew.filter(c => !c.bio).map(c => c.name).join()); assert.equal(new Set(crew.map(c => c.bio)).size, crew.length);
  for (const ev of P.RUNS) assert.match(P.titled(ev), /^20\d\d /);
});

test('動畫什麼時候演：剛好做到的那一刻演一次，換手機、匯入備份不演', () => {
  const look = s => snap(s, R.rewards(s, NOW)), kinds = (a, b) => cues(look(a), look(b)).map(([k, x]) => [k, x.n ?? x.id]), has = (list, k) => list.find(x => x[0] === k)?.[1];
  const come = n => st({ login: Object.fromEntries(times(n, i => [day(n - 1 - i), 9])) }); assert.equal(has(kinds(come(6), come(7)), 'daily'), 7); assert.equal(has(kinds(come(7), come(8)), 'daily'), undefined); assert.equal(has(kinds(come(7), come(7)), 'daily'), undefined);
  const crew = n => st({ met: Object.fromEntries(Object.keys(L.CREW).slice(0, n).map(id => [id, TODAY])) }); assert.equal(has(kinds(crew(9), crew(10)), 'march'), 10); assert.deepEqual(kinds(crew(0), crew(60)), [], '一次多六十隻是換手機');
  // 隱藏賞看的是籤：撕到才演，在店裡買到同一張背景不演
  assert.equal(has(kinds(st(), st({ draw: { snow2612: { 7: 'bcabi' } } })), 'veil'), 'bcabi'); assert.equal(has(kinds(st(), st({ own: { bauro: 900 } })), 'veil'), undefined); assert.equal(has(kinds(st(), st({ draw: { snow2612: { 7: 'c100' } } })), 'veil'), undefined);
  assert.deepEqual(kinds(st({ world: { '2026-12-28': 1 } }), st({ world: { '2026-12-28': 2 } })).filter(x => x[0] === 'world'), [['world', 2]]); assert.equal(cues(look(st()), look(st({ world: { '2026-12-28': 1 } })))[0][1].id, C.worldBoss('2026-12-28').id);
  const zodiac = st({ own: Object.fromEntries(SIGNS.capri.gifts.map(id => [id, 1])) }), part = structuredClone(zodiac); delete part.own[SIGNS.capri.gifts[5]]; assert.equal(has(kinds(part, zodiac), 'stars'), 'capri');
  const base = look(st()); assert.deepEqual(cues(base, { ...base, spots: ['離島'], arts: ['me', 'iron'] }).map(([k, x]) => k + x.id), ['tour離島', 'printme', 'printiron']); assert.deepEqual(cues(base, { ...base, arts: ['me', 'iron', 'bone'] }), []);
  assert.equal(LG.away(st({ login: { [day(20)]: 9, [TODAY]: 9 } }), NOW), 20); assert.equal(LG.away(st({ login: { [TODAY]: 9 } }), NOW), 0);
});

test('阿鐵帶路：每個功能用自己的名字問得到，平常的健身問題不會被當成在找功能', async () => {
  const { findPlace, PLACES, wayTo } = await import('../docs/js/places.js');
  assert.equal(new Set(PLACES.map(p => p.id)).size, PLACES.length);
  for (const p of PLACES) { assert.equal(findPlace(`${p.name}在哪？`), p.id, p.name); assert.ok(wayTo(p.id).length > 3); }
  for (const [q, id] of [['怎麼換背景', 'bg'], ['我要去哪裡看稱號', 'title'], ['帶我去匯入課表', 'free'], ['步數怎麼匯入', 'walk'], ['找不到寶箱', 'chest'], ['怎麼賺鑽石', 'earn']]) assert.equal(findPlace(q), id, q);
  for (const q of ['臥推怎麼做', '哪裡練太少？', '今天吃得夠嗎？', '練背沒感覺怎麼辦', '臥推 60 三組八下', '現在人多嗎？']) assert.equal(findPlace(q), '', q);
  const { readTour } = await import('../docs/js/coach.js');
  assert.deepEqual(readTour('在右邊的成就裡面。\n【帶路:title】'), { text: '在右邊的成就裡面。', tour: 'title' }); assert.equal(readTour('練背先想手肘。【帶路:亂寫】').tour, ''); assert.equal(readTour('【帶路:nope】好').tour, '');
});

test('活動的 id 會直接當成樣式的名字，不可以跟別的樣式撞名（撞到的話整張卡片會浮起來）', () => {
  const css = file('../docs/style.css'); for (const id of [...Object.keys(P.EVENTS), 'pine', ...Object.keys(U.BOX)]) assert.ok(!new RegExp(`(^|[{},]) *\\.${id} *[{,]`, 'm').test(css), `.${id}`);
});

test('小隊去運動：幾隻都排得下，不會跑出場地、不會瞬間移動，也不會疊在一起', () => {
  const box = ['field', 'court', 'pool', 'ball'].map(k => { const [, i, j, m, n] = K.AREAS.find(q => q[0] === k); return [i * K.PITCH - K.ROAD, j * K.PITCH - K.ROAD, m * K.PITCH + K.ROAD, n * K.PITCH + K.ROAD]; });
  for (const n of [0, 1, 5, 12, PLACES, PLACES + 9]) { const last = {}; for (let t = 0; t < 60; t += .1) {
    const c = sports(Array.from({ length: n }, (_, i) => `m${i}`), t).filter(o => o.crew); assert.equal(c.length, Math.min(n, PLACES));
    for (const o of c) { assert.ok(box.some(([a, b, w, h]) => o.x > a && o.x < a + w && o.y > b && o.y < b + h), `${o.crew} ${t}`); const l = last[o.crew]; if (l) assert.ok(Math.hypot(o.x - l.x, o.y - l.y) < .15, `${o.crew} ${t} 瞬間移動`); last[o.crew] = o; }
    for (const p of c) for (const q of c) if (p.crew < q.crew) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > .12, `${p.crew} 和 ${q.crew} 疊在一起 ${t}`);
  } }
});

test('松果港和鹿林星城：空地夠多、號碼沒變，變成大道的地不能蓋，原本蓋在上面的自己換到別的地方', () => {
  const n = k => K.QUARTER.filter(p => K.wardOf(...p) === k).length; assert.ok(n('port') > 150 && n('lulin') > 120, `${n('port')} ${n('lulin')}`); assert.ok(K.QUARTER.every(p => K.canSit(...p)));
  // 每一塊地的號碼都不能動：動了，大家蓋好的房子會搬家。這串數字是 2026-12-28 記下來的
  assert.equal(K.YARD, 5048); assert.equal(K.lots(K.YARD).reduce((h, l) => (h * 31 + l.i * 97 + l.j * 7 + (l.x % K.PITCH > .5 ? 3 : 1)) % 1000003, 7), 734626);
  const shut = [...Array(K.YARD).keys()].filter(K.shut); assert.equal(shut.length, 69 * 4); for (const q of shut) { const { i, j } = K.lot(q); assert.ok(K.band(i, j) && !K.canSit(i, j)); }
  const s = C.settle(st({ sessions: [ses('2026-12-01', [set('bench')])], own: { wheel: 1 } })), home = C.town(s)[0].k; s.town.at[home] = shut[0]; s.town.spot.wheel = K.cellOf(shut[5]); C.settle(s);
  assert.ok(!K.shut(s.town.at[home]) && s.town.at[home] < K.HOMEY); assert.ok(K.canSit(...R.sites(s).wheel));
});

test('戴髮箍只換掉自己頭上的裝飾，頭髮一根都不少；戴帽子才把頭頂的丸子和馬尾收起來', async () => {
  // 有幾個月的衣服會用畫布做花紋，node 沒有，給假的
  const any = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 1 : any()), apply: () => any(), construct: () => any(), set: () => true }), old = [globalThis.Path2D, globalThis.document]; globalThis.Path2D = any(); globalThis.document = { createElement: () => ({ getContext: any }), addEventListener() {} };
  try {
    const { model } = await import('../docs/js/wear.js'), who = Object.keys(DOGS).filter(id => DOGS[id].human); assert.ok(who.length > 50, String(who.length));
    for (const id of who) {
      const [bare, band, cap] = ['', 'snowh.0', 'cap.0'].map(hat => model({ who: 'pet', wear: { dog: id, ...(hat && { hat }) } }).parts), hair = l => l.filter(p => p.hair).length, bow = (l, k) => l.filter(p => p.bow === k).length;
      assert.ok(hair(bare) > 9, `${id} 沒有頭髮`); assert.equal(hair(band), hair(bare) - bare.filter(p => p.hair && p.bow === 1).length, `${id} 戴髮箍少了頭髮`); assert.equal(bow(band, 2), bow(bare, 2), id); assert.equal(bow(band, 1), 0, id); assert.equal(bow(cap, 2), 0, `${id} 的丸子從帽子穿出來`);
    }
  } finally { [globalThis.Path2D, globalThis.document] = old; }
});

test('今天看這則：同一天都是同一則，看過了也不換；明天不會再挑到看過的', () => {
  const day = '2026-12-29', first = pickOf({}, day), know = { [first.id]: day }; assert.equal(pickOf(know, day).id, first.id, '看完就換掉了'); assert.equal(pickOf({ ...know, squat: 1 }, day).id, first.id);
  assert.notEqual(pickOf(know, '2026-12-30').id, first.id); const all = Object.fromEntries(TIPS.map(t => [t.id, 1])); assert.ok(pickOf(all, day), '全部看完也要有一則');
});

