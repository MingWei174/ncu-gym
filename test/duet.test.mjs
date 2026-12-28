// 石破花開：機率、上限、免費抽、八級的房子、存檔
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../docs/js/core.js';
import '../docs/js/cast.js';
import * as D from '../docs/js/duet.js';
import { chests } from '../docs/js/loot.js';
import { drawn, mine, spent } from '../docs/js/prize.js';
import * as R from '../docs/js/rewards.js';
import { tokens } from '../docs/js/union.js';

const NOW = +new Date('2027-01-20T12:00'), P = D.poolAt('onyx', 2027, 0), F = D.poolAt('petal', 2027, 0), st = (more = {}) => ({ ...C.fresh(), ...more }), at = n => (n + .5) / 1000;
const ses = d => ({ start: +new Date(d + 'T18:00'), end: +new Date(d + 'T19:00'), gym: 'ncu', plan: null, name: '自由訓練', crowd: null, quiet: false, sets: [{ ex: 'bench', kg: 40, reps: 10, rest: null, t: null }] });
const roll = (...l) => { let i = 0; return () => l[i++ % l.length]; }, dice = s => () => (s = s * 48271 % 2147483647) / 2147483647;
const S = at(1), X = at(10), H = at(30), R0 = at(100), N = at(600);   // 五種賞各自的骰子

test('機率：加起來剛好 100%，隱藏賞 0.5%、特別賞 1.5%、殿堂賞 3%；特別賞因為有保底，一個月至少兩個', () => {
  assert.equal(D.TIERS.reduce((n, t) => n + t[2], 0), 1000); assert.deepEqual(D.TIERS.map(t => t[2]), [5, 15, 30, 165, 785]); assert.equal(D.COMMON.reduce((n, c) => n + c[1], 0), 785);
  const rnd = dice(20261227), n = {}; for (let i = 0; i < 400; i++) { const s = st(); let x = 0; for (let j = 0; j < D.CAP; j++) { const t = D.pull(s, P, mine(s), rnd).tier; n[t] = (n[t] || 0) + 1; x += t === 'X'; } assert.ok(x >= 2, '保底兩個'); }
  for (const [k, , w] of D.TIERS) if (k !== 'X') assert.ok(Math.abs(n[k] / 400 - w * .12) < Math.max(.15, w * .008), `${k} 一百二十抽平均 ${n[k] / 400}`);
});

test('保底：運氣最差的時候，第 60、120 抽剛好是特別賞，先給人再給姿勢；剛好轉到隱藏賞就順延一抽，最後一抽不順延', () => {
  const s = st(), go = r => D.pull(s, P, mine(s), () => r); assert.equal(D.sureIn(s, P), 60); for (let i = 1; i < 60; i++) assert.equal(go(N).tier, 'N'); assert.equal(D.sureIn(s, P), 1); assert.deepEqual(go(N), { no: 60, id: 'chen01', tier: 'X' }); assert.equal(D.sureIn(s, P), 60); for (let i = 61; i < 120; i++) assert.equal(go(N).tier, 'N'); assert.deepEqual(go(S), { no: 120, id: 'pking01', tier: 'X' }); assert.equal(D.sureIn(s, P), 0);
  const q = st(), pull = r => D.pull(q, P, mine(q), () => r); for (let i = 1; i < 60; i++) pull(N); assert.equal(pull(S).id, 'chen00'); assert.equal(D.sureIn(q, P), 1); assert.deepEqual(pull(N), { no: 61, id: 'chen01', tier: 'X' });
  const e = st(); D.pull(e, P, mine(e), () => X); assert.equal(D.sureIn(e, P), 119, '早早抽到一個，第二個照樣 120 抽以內'); assert.equal(D.sureIn(e, F), 60, '另一池分開算');
});

test('沒走完的保底帶到下個月：最多 20 次，兩池分開，拿到以後從那裡重新數，沒抽的月份會留著', () => {
  const on = (key, n, x = {}) => ({ [key]: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, x[i + 1] || 'c100'])) }), at = (draw, key) => { const p = D.ofKey(key); return [D.carried({ draw }, p), D.sureIn({ draw }, p)]; };
  assert.deepEqual(at(on('onyx2701', 45), 'onyx2702'), [20, 40]); assert.deepEqual(at(on('onyx2701', 12), 'onyx2702'), [12, 48]); assert.deepEqual(at(on('onyx2701', 45), 'petal2702'), [0, 60], '另一池不算'); assert.deepEqual(at(on('onyx2701', 45), 'onyx2704'), [20, 40], '中間兩個月沒抽，還在');
  assert.deepEqual(at(on('onyx2701', 70, { 60: 'chen01' }), 'onyx2702'), [10, 50]); assert.deepEqual(at(on('onyx2701', 40, { 5: 'chen01' }), 'onyx2702'), [0, 60], '第 5 抽就中了，離 120 還沒走到 60'); assert.deepEqual(at(on('onyx2701', 120, { 60: 'chen01', 120: 'pking01' }), 'onyx2702'), [0, 60]);
  assert.deepEqual(at({ ...on('onyx2701', 15), ...on('onyx2702', 15) }, 'onyx2703'), [20, 40], '兩個月加起來也是最多 20'); const s = st(); s.draw = on('onyx2612', 50); const p = D.ofKey('onyx2701'); for (let i = 1; i < 40; i++) assert.equal(D.pull(s, p, mine(s), () => N).tier, 'N'); assert.deepEqual(D.pull(s, p, mine(s), () => N), { no: 40, id: 'chen01', tier: 'X' }); assert.equal(D.sureIn(s, p), 60, '第二個在 100 抽以內');
});

test('一個月一池最多 120 抽，兩池、每個月分開算，隔年同一個月再開', () => {
  const s = st(); for (let i = 1; i <= 120; i++) assert.equal(D.pull(s, P, mine(s), () => N).no, i); assert.equal(D.pull(s, P, mine(s), () => N), null); assert.deepEqual([D.tries(s, P.key).left, D.tries(s, F.key).left, D.tries(s, 'onyx2702').left], [0, 120, 120]);
  assert.equal(D.nowPool('onyx', +new Date('2027-01-31T23:59')).key, 'onyx2701'); assert.equal(D.nowPool('petal', +new Date('2027-02-01T00:00')).key, 'petal2702'); const again = D.poolAt('onyx', 2028, 0); assert.notEqual(again.key, P.key); assert.deepEqual([again.odd, again.rare], [P.odd, P.rare]);
  assert.deepEqual([D.ofKey('petal2712').m, D.sideOf('petal2712'), D.sideOf('snow2612'), D.ofKey('onyx2612').to], [11, 'petal', undefined, '2027-01-01']);
});

test('隱藏賞是原色版、每個月都一樣；特別賞是那個月的；都先給人再給姿勢，全部都有了換鑽石', () => {
  const s = st(), go = (...r) => D.pull(s, P, mine(s), roll(...r)); assert.equal(go(X).id, 'chen01'); assert.ok(!mine(s).has('pkstand')); assert.equal(R.lacks(s, 'chen01'), 'chen00'); R.face(s, 'chen01', 'me'); assert.equal(R.facing(s), 'me', '還沒有原色版，換不上'); assert.equal(go(S).id, 'chen00'); assert.ok(mine(s).has('pkstand'), '站姿跟著原色版一起來'); R.face(s, 'chen01', 'me'); assert.equal(R.facing(s), 'chen01');
  assert.equal(go(X).id, 'pking01'); assert.equal(go(X).id, D.SPARE.X); assert.equal(D.pull(s, D.poolAt('onyx', 2027, 4), mine(s), () => S).id, 'pking00', '換一個月，隱藏賞接著給'); assert.equal(go(S).id, D.SPARE.S);
  const got = new Set(); for (let i = 0; i < P.rare.length; i++) got.add(go(R0, .999).id); assert.deepEqual([...got].sort(), [...P.rare].sort()); assert.equal(go(R0, .5).id, D.SPARE.R); assert.equal(D.pull(s, F, mine(s), roll(R0, 0)).id, 'tfl01', '另一池不受影響');
});

test('改規則以前抽到異色版的人，補送一次原色版；之後才抽到的不送；舊的那台蓋不掉 100 抽以後的', () => {
  const s = C.settle(st({ draw: { onyx2612: { 5: 'chen12', 9: 'c100' }, petal2612: { 3: 'pblow12' } } })); assert.deepEqual(s.prime, ['chen00', 'pblow00']); assert.ok(['chen00', 'pkstand', 'chen12', 'pblow00'].every(id => mine(s).has(id)) && !mine(s).has('yue00')); assert.equal(R.lacks(s, 'chen12'), '');
  s.draw.petal2701 = { 1: 'yue01' }; C.settle(s); assert.deepEqual(s.prime, ['chen00', 'pblow00']); assert.deepEqual(C.settle(st()).prime, []); assert.deepEqual(C.readBackup(JSON.stringify(C.portable(s))).prime, s.prime); assert.deepEqual(C.readBackup(JSON.stringify({ ...C.portable(s), prime: ['puff', 'yue00'] })).prime, ['yue00']);
  const now = C.portable(s); now.draw.onyx2612[120] = 'pking12'; const old = structuredClone(now); delete old.draw.onyx2612[120]; delete old.prime; old.name = '舊手機'; const m = C.land(now, C.merge3(now, structuredClone(now), old)); assert.equal(m.draw.onyx2612[120], 'pking12'); assert.deepEqual(m.prime, s.prime); assert.equal(m.name, '舊手機');
});

test('八級的房子：抽到幾份就幾級，每個月累積在同一棟，滿了換鑽石', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 6, 9, 12, 16, 19, 20, 99].map(D.levelOf), [0, 1, 2, 2, 3, 4, 5, 6, 7, 7, 8, 8]); assert.equal(C.topOf('onyxh'), 8);
  const s = st(); for (let i = 0; i < 3; i++) D.pull(s, P, mine(s), () => H); D.pull(s, D.poolAt('onyx', 2027, 1), mine(s), () => H); D.pull(s, F, mine(s), () => H); C.settle(s); const h = p => C.town(s).filter(b => b.part === p); assert.deepEqual([h('onyxh').length, h('onyxh')[0].lv, h('bloomh')[0].lv], [1, 3, 1]);
  assert.ok(Object.values(s.town.at).length >= 2, '抽到就有地方蓋'); const before = C.town(s).length; C.mergeAll(s); assert.equal(C.town(s).length, before, '不用合成，也不會被一鍵合成吃掉');
  for (let i = 0; i < 16; i++) D.pull(s, P, mine(s), () => H); assert.equal(D.copies(s, 'onyx'), 20); assert.equal(D.pull(s, P, mine(s), () => H).id, D.SPARE.H);
});

test('免費抽：每個月每池 5 次，練一天各多 1 次；先花的金幣之後會退', () => {
  const s = st({ sessions: ['2027-01-04', '2027-01-04', '2027-01-06', '2026-12-31'].map(ses) }); assert.equal(D.tries(s, P.key).free, D.GIFT + 2); assert.equal(D.tries(s, F.key).free, D.GIFT + 2); assert.equal(D.tries(s, 'onyx2612').free, D.GIFT + 1);
  for (let i = 0; i < 10; i++) D.pull(s, P, mine(s), () => N); assert.deepEqual([D.tries(s, P.key).paid, D.duetSpent(s), spent(s)], [3, 600, 600]); s.coined = { [P.key]: 2 }; assert.equal(spent(s), 400, '漲價以前抽的兩次照 100 算'); s.coined = {}; s.sessions.push(ses('2027-01-08')); assert.equal(spent(s), 400, '又練一天，退一抽'); assert.equal(D.tries(s, P.key).spare, 0);
  const got = R.rewards(s, NOW).coin; s.draw = {}; assert.equal(R.rewards(s, NOW).coin, got + 400, '錢包真的扣了那兩抽');
});

test('抽不會賺錢：全部換成金幣，平均比一抽便宜', () => {
  const v = id => ({ c: +id.slice(1), g: id.slice(1) * R.RATE, k: 0, s: 0, x: 0 }[id[0]]), low = D.COMMON.reduce((n, [id, w]) => n + v(id) * w / 1000, 0), full = low + .165 * v(D.SPARE.R) + .03 * v(D.SPARE.H) + .022 * v(D.SPARE.X) + .005 * v(D.SPARE.S);   // 特別賞算進保底，平均一抽 2.2%
  assert.ok(low < D.PRICE * .75, `普通賞平均 ${low}`); assert.ok(full < D.PRICE, `全部都有之後 ${full}`);
});

test('存檔：抽到的金幣、鑽石、代幣都算得到，備份帶得走一百二十抽，亂改的不收', () => {
  const s = st(); s.draw[P.key] = Object.fromEntries(Array.from({ length: 120 }, (_, i) => [i + 1, ['c50', 'g1', 'k1', 'onyxh', 'tst01'][i] || 'c100'])); s.draw.snow2612 = { 80: 'g5' }; const d = drawn(s); assert.equal(d.coin, 50 + 115 * 100); assert.equal(d.gem, 1 + 5); assert.equal(D.duetKeys(s), 1); s.draw[P.key][6] = 'x4'; s.draw[F.key] = { 1: 'yue00', 2: 'pblow00', 3: 'fka01', 4: 'yue01' }; assert.equal(chests(s).filter(c => c.tier === 4).length, 1, '星光寶箱'); const r = R.rewards(s, NOW); assert.equal(r.f.secrets, 2, '也算隱藏賞'); assert.ok(r.titles.find(t => t.id === 'fka01').got && !r.titles.find(t => t.id === 'fkb01').got); delete s.draw[F.key]; s.draw[P.key][6] = 'c100'; assert.ok(tokens(s).from.some(([t, n]) => /石破花開/.test(t) && n === 1));
  const b = C.readBackup(JSON.stringify(C.portable(s))); assert.deepEqual(b.draw, s.draw); const bad = C.readBackup(JSON.stringify({ v: 1, sessions: [], draw: { onyx2701: { 121: 'chen01', 0: 'chen01', 3: '<x>' }, snow2612: { 99: 'puff' } } })); assert.deepEqual(bad.draw, {});
});
