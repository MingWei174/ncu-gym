// 回顧：加總、抽獎花費、朋友看得到的七個數字、玩了多久在兩台裝置之間怎麼加
import assert from 'node:assert/strict'; import test from 'node:test';
globalThis.window ??= globalThis; const C = await import('../docs/js/core.js'); await import('../docs/js/cast.js'); const S = await import('../docs/js/sums.js'), R = await import('../docs/js/rewards.js'), G = await import('../docs/js/guest.js'), D = await import('../docs/js/duet.js');
const NOW = +new Date('2026-12-26T20:00+08:00'), at = (d, h = 20) => +new Date(`${d}T${String(h).padStart(2, '0')}:00`), ses = (d, sets, h) => ({ start: at(d, h), end: at(d, h) + 36e5, gym: 'ncu', plan: null, name: '自由訓練', crowd: null, quiet: false, sets: sets.map(([ex, kg, reps]) => ({ ex, kg, reps, rest: 60, t: null })) }), st = o => Object.assign(C.fresh(), { since: at('2026-01-01') }, o);
const eat = (n, p, k) => ({ goal: 100, items: Array.from({ length: n }, () => ({ name: '便當', p, k })) });

test('加總：全部、今年、這個月；正在練的不算', () => {
  const s = st({ sessions: [ses('2025-12-30', [['bench', 50, 10]]), ses('2026-11-03', [['bench', 50, 10], ['bench', 50, 8]]), ses('2026-12-02', [['squat', 80, 5]])], active: ses('2026-12-26', [['bench', 50, 10]]), food: { '2026-11-03': eat(2, 60, 700), '2026-12-02': eat(1, 30, 700) }, steps: { '2026-12-01': 7000, '2026-12-02': 9000 }, play: { '2026-12-25': 600, '2026-11-25': 60 } });
  const [all, year, month] = ['all', 'year', 'month'].map(k => S.doings(s, k, NOW)); assert.deepEqual([all.train.sets, year.train.sets, month.train.sets], [4, 3, 1]); assert.equal(all.train.kg, 500 + 900 + 400); assert.deepEqual([all.food.kcal, all.food.protein, all.food.hit], [2100, 150, 1]); assert.deepEqual([all.walk.steps, all.walk.best], [16000, ['2026-12-02', 9000]]); assert.deepEqual([all.play.sec, month.play.sec, all.play.since], [660, 600, '2026-11-25']); assert.equal(all.train.move[0], '槓鈴臥推');
});
test('抽獎花費：免費的不算，漲價以前的照舊價，扭蛋用鑽石', () => {
  const p = 'onyx2612', s = st({ draw: { [p]: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [i + 1, 'c100'])), union0001: Object.fromEntries(Array.from({ length: 13 }, (_, i) => [i + 1, 'c100'])), pine2612: { 1: 'c100' } }, coined: { [p]: 1 } }), r = R.rewards(s, NOW), l = S.luck(s, r.f);
  assert.equal(l.n, 23); assert.equal(l.coin, D.WAS + 3 * D.PRICE); assert.equal(l.gem, 3 * 5); assert.equal(l.rare, 0);
});
test('朋友看得到的七個總數：跟著小鎮走，可以關掉，亂寫的不收', () => {
  const s = st({ sessions: [ses('2026-12-02', [['bench', 50, 10]])], steps: { '2026-12-01': 7000 }, food: { '2026-12-02': eat(1, 30, 700) }, play: { '2026-12-02': 1500 } }), rw = R.rewards(s, NOW), z = G.unpack(G.pack(s, rw)); assert.deepEqual(z.sum, S.told(s, rw)); assert.equal(z.sum[0], 1200, '十分鐘一格'); assert.equal(z.sum.length, S.TOLD.length);
  s.mum = true; assert.equal(G.unpack(G.pack(s, rw)).sum, null); assert.ok(!G.pack(s, rw).includes('sum')); const d = JSON.parse(G.pack({ ...s, mum: false }, rw)); for (const bad of [[1, 2], 'x', [1, 2, 3, 4, 5, 6, '<b>'], [1, 2, 3, 4, 5, 6, -1]]) assert.equal(G.unpack(JSON.stringify({ ...d, sum: bad })).sum, null);
});
test('玩了多久：兩台各玩一段加起來，沒有共同起點取多的，備份留得住', () => {
  const o = st({ play: { '2026-12-25': 100 } }), a = { ...o, play: { '2026-12-25': 160, '2026-12-26': 50 } }, b = { ...o, play: { '2026-12-25': 130, '2026-12-26': 70 } }; assert.deepEqual(C.merge3(o, a, b).play, { '2026-12-25': 190, '2026-12-26': 120 }); assert.deepEqual(C.merge3(st(), a, b).play, { '2026-12-25': 160, '2026-12-26': 70 }); assert.deepEqual(C.merge3(a, a, a).play, a.play, '沒有人改就不變');
  assert.deepEqual(C.readBackup(JSON.stringify({ v: 1, sessions: [], play: { '2026-12-25': 99, x: 3, '2026-12-26': -1 }, mum: 1 })).play, { '2026-12-25': 99 });
});
test('你是哪一種人：紀錄少是新鄰居，每一種都有名字和一句話，不會出現 NaN', () => {
  const none = st(), r = R.rewards(none, NOW); assert.equal(S.kindOf(S.doings(none), r, S.luck(none, r.f)).id, 'new');
  const night = st({ sessions: Array.from({ length: 8 }, (_, i) => ses(`2026-12-${String(i + 1).padStart(2, '0')}`, [['bench', 40, 10]], 21)) }), q = R.rewards(night, NOW), k = S.kindOf(S.doings(night, 'all', NOW), q, S.luck(night, q.f)); assert.equal(k.id, 'night'); assert.ok(!/NaN|undefined|Infinity/.test(k.line));
});
