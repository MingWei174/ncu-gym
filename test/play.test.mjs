// 飲食修改、散步和小隊、地標搬家、松果賞、稱號、日報、備份
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../docs/js/core.js';
import * as K from '../docs/js/campus.js';
import { FOES, GIANTS } from '../docs/js/data.js';
import { GOODS } from '../docs/js/goods.js';
import * as L from '../docs/js/life.js';
import * as P from '../docs/js/prize.js';
import * as R from '../docs/js/rewards.js';
import { titleOf, TITLES } from '../docs/js/titles.js';
import { ITEMS } from '../docs/js/wear.js';
import { fits, pickPose, POSES } from '../docs/js/poses.js';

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

test('小隊：條件到了先冒芽，拔起來才入隊', () => {
  const s = st(); assert.equal(R.rewards(s, NOW).crew.crew.length, 0); C.eat(s, TODAY, { name: '茶葉蛋', p: 7 }); let c = R.rewards(s, NOW).crew; assert.ok(c.ripe.some(x => x.id === 'egg')); assert.equal(c.crew.length, 0);
  s.met.egg = TODAY; c = R.rewards(s, NOW).crew; assert.ok(!c.ripe.some(x => x.id === 'egg')); assert.deepEqual(c.crew.map(x => x.id), ['egg']);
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
  assert.equal(all.length, Object.keys(R.MARKS).length + C.lands(s).length); assert.equal(new Set(all).size, all.length); assert.ok(Object.values(at).every(([i, j]) => K.canSit(i, j)));
  const [a, b] = Object.keys(at), A = at[a].join(), B = at[b].join(); R.moveSite(s, a, B); const now = R.sites(s); assert.equal(now[a].join(), B); assert.equal(now[b].join(), A); assert.equal(new Set(Object.values(now).map(String)).size, all.length);
  for (const bad of ['0,0', '2,2', '1,2', '0,-2', '99,0', 'x']) { R.moveSite(s, a, bad); assert.equal(R.sites(s)[a].join(), B, `${bad} 不能放`); }
});

test('商店：買過的記下付了多少，之後調價不會倒扣', () => {
  const s = st({ sessions: times(40, i => ses(day(i * 2), times(20, () => set('bench', 60)))) }), id = Object.values(GOODS).find(g => g.coin > 0 && g.coin < 1500 && g.slot === 'deco').id, before = R.rewards(s, NOW).coin; assert.equal(R.buy(s, id), ''); assert.equal(s.own[id], GOODS[id].coin);
  assert.equal(R.rewards(s, NOW).coin, before - GOODS[id].coin); s.own[id] = 5; assert.equal(R.rewards(s, NOW).coin, before - 5); C.settle(s); assert.ok(Number.isInteger(s.town.at[`deco|${id}`]), '買了就要在地圖上');
  const lim = Object.values({ ...ITEMS, ...GOODS }).find(i => i.limit); const z = st(); R.buy(z, lim.id); assert.deepEqual(z.own, {}, '限定的買不到');
});

test('松果賞：時間對、籤數對，撕完剛好是整箱，重抽到的換成鑽石', () => {
  const at = d => P.onNow(+new Date(d)); assert.equal(at('2026-12-24T23:59'), null); assert.equal(at('2026-12-25T00:00').id, 'snow'); assert.equal(at('2027-01-10T23:59').id, 'snow'); assert.equal(at('2027-01-11T00:00'), null); assert.equal(P.comingUp(+new Date('2027-01-15')).id, 'lion');
  const ev = at('2026-12-29T12:00'), s = st({ sessions: [ses('2026-12-26', [set('bench')]), ses('2026-12-20', [set('bench')])], steps: { '2026-12-27': 7000, '2026-12-28': 100 } }); assert.equal(P.size(ev), 80); assert.deepEqual([P.tickets(s, ev).free, P.tickets(s, ev).spare], [P.GIFT + 2 + 1, P.GIFT + 3], '活動以外的日子不算');
  assert.equal(P.tear(s, ev, 0), null); assert.equal(P.tear(s, ev, 81), null); let x = 1; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647; for (let n = 1; n <= 80; n++) assert.ok(P.tear(s, ev, n, rnd)); assert.equal(P.tear(s, ev, 5, rnd), null, '撕過的不能再撕');
  assert.deepEqual(Object.values(s.draw[ev.key]).sort(), ev.rows.flatMap(r => r[2]).sort()); assert.ok(P.pool(s, ev).every(r => !r.left.length)); assert.equal(P.tickets(s, ev).paid, 80 - P.GIFT - 3); assert.equal(P.spent(s), (80 - P.GIFT - 3) * P.PRICE);
  const d = P.drawn(s); assert.ok(d.got.has('puff') && d.got.has('snowl')); assert.equal(d.gem, 6 * 5 + 14 * 2 + 30, '最後一張多 30 顆'); assert.equal(d.coin, 20 * 200 + 30 * 100); assert.ok(C.mine(s).has('puff') && R.owns(s, 'puff')); assert.ok(R.sites(s).snowl, '抽到的城堡也有地方蓋');
  s.draw.snow2712 = { 1: 'puff' }; assert.equal(P.drawn(s).gem, d.gem + 40, '復刻又抽到同一隻');
  for (const id of Object.keys(P.EVENTS)) for (const r of P.EVENTS[id].rows) for (const p of r[2]) assert.ok(/^[gc]\d+$/.test(p) || ITEMS[p] || GOODS[p] || POSES[p.slice(1)] || ['puff', 'cake', 'mochi'].includes(p), `${id} 的 ${p} 沒有這個東西`);
});

test('稱號：一開始都沒有，代號可以放進好友看得到的欄位', () => {
  assert.equal(R.rewards(st(), NOW).titles.filter(t => t.on || t.lv).length, 0); assert.ok(TITLES.every(t => /^[a-z0-9]{2,12}$/.test(t.id) && t.goal > 0 && t.gem > 0)); assert.equal(titleOf('yeark.0').id, 'yeark'); assert.equal(titleOf('nope'), null);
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

test('縮圖的姿勢：同一頁每一件都不一樣，限定的不會先露出來', () => {
  const by = {}; for (const i of Object.values(ITEMS)) if (!i.limit) (by[i.slot] ||= []).push(i.id);
  for (const slot in by) for (const kind of ['me', 'iron', 'sis', 'wood']) { const l = by[slot].map((_, i) => pickPose(kind, slot, i)), can = Object.values(POSES).filter(p => fits(p.id, kind) && !p.limit).length; assert.ok(new Set(l).size >= Math.min(l.length, can - 12), `${kind} ${slot} ${l.length} 件只有 ${new Set(l).size} 種`); assert.ok(l.every(p => fits(p, kind) && !POSES[p].limit)); }
});

test('圖都在：插圖、每個開場要用的檔案、離線清單', async () => {
  const src = file('../docs/js/arts.js'), ids = [...src.matchAll(/^ {2}\['([a-z]+)', '/gm)].map(m => m[1]); assert.equal(ids.length, 12); for (const id of ids) assert.ok(fs.existsSync(new URL(`../docs/art/${id}.webp`, import.meta.url)), id);
  const js = fs.readdirSync(new URL('../docs/js', import.meta.url)).map(f => f.replace('.js', '')), sw = file('../docs/sw.js'), html = file('../docs/index.html'); for (const f of js) assert.ok(sw.includes(`'${f}'`), `sw.js 少了 ${f}`); for (const f of js) if (!['app', 'intro', 'ocr', 'chat'].includes(f)) assert.ok(html.includes(`js/${f}.js`), `index.html 少了 ${f}`);
  assert.equal(new Set([...FOES, ...GIANTS].map(f => f.id)).size, 18);
});

test('校園格局：每塊建地、每個地標格都不重複，環校道路包住整個校園', () => {
  const L = K.lots(600); assert.equal(new Set(L.map(l => `${l.x},${l.y}`)).size, 600); assert.ok(L.slice(0, K.HOMEY).every(l => K.inside(l.i, l.j)) && L.slice(K.HOMEY).every(l => !K.inside(l.i, l.j)));
  assert.ok(L.every(l => K.kind(l.i, l.j) === 'lots')); assert.ok(K.BLOCKS.every(([i, j]) => K.kind(i, j) === 'site')); assert.deepEqual([K.kind(0, 0), K.kind(1, 1), K.kind(2, 2)], ['gym', 'plaza', 'gate']);
  // 校園每個角落都在環校道路裡面，路也不會壓到房子；校外的地標不會蓋在路上
  const r = (x, y) => Math.hypot(x - K.MID[0], y - K.MID[1]); for (const [i, j] of K.CAMPUS) for (const [a, b] of [[0, 0], [2, 0], [0, 2], [2, 2]]) { const x = i * K.PITCH + a, y = j * K.PITCH + b, { d, p } = K.toLoop(x, y); assert.ok(d > .9 && r(x, y) < r(...p), `${i},${j}`); }
  for (const [i, j] of K.BLOCKS.filter(b => !K.inside(...b))) for (const [a, b] of [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1]]) assert.ok(K.toLoop(i * K.PITCH + a, j * K.PITCH + b).d > .5, `校外 ${i},${j} 壓到環校道路`);
});
