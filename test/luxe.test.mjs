// 月奢華松果箱：十二個月的內容、機率、花多少鑽石、存檔、交通和髮型
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} });
const C = await import('../docs/js/core.js'); await import('../docs/js/cast.js');
const [L, P, R, U, G, W, Gd, Po, B, Ti, Li, V] = await Promise.all(['luxe', 'prize', 'rewards', 'union', 'garage', 'wear', 'goods', 'poses', 'loot', 'titles', 'life', 'vogue'].map(f => import(`../docs/js/${f}.js`)));
const NOW = +new Date('2027-03-20T12:00'), box = L.luxeNow(NOW), st = (more = {}) => ({ ...C.fresh(), ...more }), dice = s => () => (s = s * 48271 % 2147483647) / 2147483647, never = () => .999, always = () => 0, money = id => /^([gcxk]\d+|s1)$/.test(id);

test('十二個月的箱子：每箱五十格、五樣典藏賞，東西都存在，而且只在自己那個月', () => {
  const all = { ...W.ITEMS, ...Gd.GOODS, ...Li.CREW }, seen = []; assert.equal(L.BOXES.length, 12);
  for (const b of L.BOXES) {
    assert.equal(b.rows.length, L.CELLS); assert.equal(b.prime.length, 5); assert.equal(new Set(b.keep).size, 9); assert.deepEqual(b.prime.slice(0, 3).map(id => G.rideOf(id) === 'car' ? 'car' : /metro|rail|hsr/.test(G.rideOf(id)) ? 'train' : 'station'), ['car', 'train', 'station']);
    for (const id of [...b.keep, ...b.prime.flatMap(L.along)]) { assert.equal(all[id]?.limit, 'luxe', `${b.m + 1} 月的 ${id}`); seen.push(id); assert.deepEqual(L.monthOf(id), { m: b.m, prime: !b.keep.includes(id) }); }
    assert.equal(b.rows.filter(id => /^g\d/.test(id)).reduce((n, id) => n + +id.slice(1), 0), 100, '五十格裡面的鑽石一共一百顆'); assert.ok(b.rows.every(id => money(id) || b.keep.includes(id)));
  }
  assert.equal(new Set(seen).size, seen.length, '同一樣東西出現在兩個月'); assert.deepEqual(Object.values(all).filter(i => i.limit === 'luxe' && !seen.includes(i.id)).map(i => i.id), [], '這些限定的沒有地方抽');
  assert.deepEqual([...new Set(L.BOXES.map(b => G.rideOf(b.prime[1])))].sort(), ['hsr', 'metro', 'rail']); assert.deepEqual([...new Set(L.BOXES.map(b => G.rideOf(b.prime[2])))].sort(), ['air', 'hst', 'sta']); assert.equal(Object.keys(V.VOGUES).length, 24);
});

test('起訖跟每月松果箱同一天，隔年同一個月是同一箱、另一個代號', () => {
  for (const d of ['2026-12-31T23:59', '2027-01-01T00:00', '2027-02-28T12:00', '2028-02-29T12:00']) { const t = +new Date(d), a = L.luxeNow(t), p = P.pine(t); assert.deepEqual([a.from, a.to], [p.from, p.to], d); }
  assert.equal(L.luxeNow(+new Date('2026-12-31T23:59')).key, 'luxe2612'); assert.equal(L.luxeNow(+new Date('2027-01-01T00:00')).key, 'luxe2701'); assert.deepEqual(L.ofLuxe('luxe2803').rows, box.rows); assert.notEqual(L.ofLuxe('luxe2803').key, box.key);
});

test('開抽屜：自己挑哪一格，開過的不能再開，開滿五十格九樣限定全部都有；典藏賞沒有保底', () => {
  const s = st(), own = () => P.mine(s); assert.deepEqual(L.open(s, box, own(), 37, never).no, 37); assert.equal(L.open(s, box, own(), 37, never).no, 1, '那一格開過了，就換第一個空的'); assert.equal(L.luxeState(s, box).used, 2);
  for (let i = 2; i < 50; i++) assert.ok(L.open(s, box, own(), i, never)); assert.equal(L.open(s, box, own(), 5, never), null, '第五十一格'); const z = L.luxeState(s, box); assert.deepEqual([z.used, z.left.length, Object.keys(z.hits).length], [50, 0, 0], '運氣最差的時候一個典藏賞都沒有');
  assert.ok(box.keep.every(id => own().has(id))); assert.deepEqual(Object.values(s.draw[box.key]).sort(), [...box.rows].sort(), '五十格就是那五十樣');
});

test('典藏賞：前四十九格 0.5%，最後一格 5%；掉下來的不重複，五樣都有了換成鑽石，不占原本那一格', () => {
  assert.deepEqual([1, 25, 49, 50].map(L.oddsAt), [.005, .005, .005, .05]); const rnd = dice(20261228); let hit = 0, last = 0; const N = 4000; for (let i = 0; i < N; i++) { const s = st(); for (let j = 0; j < 50; j++) L.open(s, box, new Set(), 0, rnd); const h = L.luxeState(s, box).hits; hit += Object.keys(h).length; last += !!h[50]; }
  assert.ok(Math.abs(hit / N - (49 * .005 + .05)) < .03, `一箱平均 ${hit / N} 個`); assert.ok(Math.abs(last / N - .05) < .012, `最後一格 ${last / N}`);
  const s = st(), got = []; for (let i = 0; i < 7; i++) { const r = L.open(s, box, P.mine(s), i + 1, always); got.push(r.prime); } assert.deepEqual([...got.slice(0, 5)].sort(), [...box.prime].sort()); assert.deepEqual(got.slice(5), [L.FULL, L.FULL]); assert.equal(L.luxeState(s, box).used, 7); const had = P.mine(s); for (const id of box.prime.slice(3)) assert.ok(had.has(`p${id}`), '套裝帶著自己的姿勢');
});

test('花費：一格十顆鑽石，典藏賞不收錢；代幣、寶箱、重複的東西各自算對', () => {
  const s = st(); for (let i = 0; i < 50; i++) L.open(s, box, P.mine(s), 0, i === 4 ? always : never); assert.equal(L.luxeSpent(s), 500); const f = R.rewards(s, NOW).f; assert.deepEqual([f.luxe.n, f.luxe.full, f.luxe.prime, f.luxe.last, f.luxe.first], [50, 1, 1, 0, 0]);
  assert.equal(L.luxeKeys(s), 4); assert.equal(U.tokens(s, NOW).free - U.tokens(st(), NOW).free, 4); const x = B.chests(s, NOW).filter(c => c.key.startsWith('xluxe2703n')); assert.equal(x.length, 3); assert.ok(x.every(c => c.name === '月奢華松果箱' && c.tier === 4)); assert.equal(P.drawn(s).gem, 100); assert.equal(P.drawn(s).seed, 3);
  const y = { ...s, draw: { ...s.draw, luxe2803: Object.fromEntries(box.keep.map((id, i) => [i + 1, id])) } }; assert.equal(P.drawn(y).gem - 100, 2 * L.SPARE.lt + 2 * L.SPARE.lb + 5 * 10, '明年再抽到，換成鑽石'); assert.equal(P.drawn(y).got.size, P.drawn(s).got.size);
  const two = { ...s, draw: { luxe2703: { ...s.draw.luxe2703, 51: 'lca03' } } }; assert.equal(L.luxeSum(two).first, 1); const end = { ...s, draw: { luxe2703: { ...s.draw.luxe2703, 100: 'lst03' } } }; assert.ok(R.rewards(end, NOW).titles.find(t => t.id === 'lastk').got); assert.equal(R.rewards(s, NOW).titles.find(t => t.id === 'velvk').got, true); assert.equal(Ti.titleOf('velvk').gem, 50);
});

test('存檔：格子、典藏賞、交通留得住，亂寫的丟掉；貴賓直接入隊，彩虹種子開不出來；兩台手機合起來不會變少', () => {
  const s = st({ draw: { luxe2703: { 1: 'vip03', 50: 'c300', 53: 'ltr03', 100: 'lca03', 101: 'lst03', x: 'g5' } }, ride: { hsr: 'ltr03', metro: '', air: 'ltr03', sta: 'zz', off: ['lca03', 'ltr03', 5] }, sessions: [] }), b = C.readBackup(JSON.stringify(s)); assert.deepEqual(b.draw.luxe2703, { 1: 'vip03', 50: 'c300', 53: 'ltr03', 100: 'lca03' }); assert.deepEqual(b.ride, { hsr: 'ltr03', metro: '', off: ['lca03'] });
  C.settle(b); assert.match(b.met.vip03, /^\d{4}-/); assert.ok(R.rewards(b, NOW).crew.crew.some(c => c.id === 'vip03' && c.bio)); const free = R.rewards(st(), NOW).crew; for (const c of free.all) c.met = c.rare === 2 ? '' : '2027-01-01'; const q = st({ chest: { b2612211: 's1' } }); for (let i = 0; i < 300; i++) { q.pots = {}; assert.doesNotMatch(Li.plant(q, free, 1, () => i / 300), /^(vip|mate)/); }
  const a = { ...b, draw: { luxe2703: { 1: 'vip03', 2: 'g30' } } }, far = { ...b, draw: { luxe2703: { 1: 'vip03', 3: 'k1', 54: 'acu03' } } }, m = C.merge3(b, a, far); assert.deepEqual(m.draw.luxe2703, { 1: 'vip03', 2: 'g30', 3: 'k1', 54: 'acu03' });
});

test('交通：沒選過就用最早拿到的，選過原本的樣子就留原本的，車可以停回車庫', () => {
  const has = id => ['lca03', 'lca01', 'ltr03', 'ltr06', 'lst09'].includes(id); assert.deepEqual(G.rideSet({}, has), { metro: '', rail: '', hsr: 'ltr03', air: '', sta: 'lst09', hst: '', cars: ['lca01', 'lca03'] }); const r = G.rideSet({ hsr: 'ltr06', sta: '', metro: 'ltr02', off: ['lca01'] }, has); assert.deepEqual([r.hsr, r.sta, r.metro, r.cars], ['ltr06', '', '', ['lca03']]); assert.equal(G.rideSet({ hsr: 'ltr09' }, has).hsr, 'ltr03', '還沒有的不能選');
  assert.equal(G.RIDES.length, 36); for (const [id, name, kind, note, says] of G.RIDES) assert.ok(G.KINDS[kind] && name && note && says, id);
});

test('髮型和套裝：只有那幾個人能用，換人就拿掉；套裝要先有本人，那個人的姿勢每一套都能做', () => {
  assert.equal(W.outfit('pet', { dog: 'acu.0', hair: 'ahcom.1' }).hair, 'ahcom.1'); assert.equal(W.outfit('pet', { dog: 'acu05.0', hair: 'ahcom.1' }).hair, 'ahcom.1', '穿別套也能換髮型'); assert.equal(W.outfit('pet', { dog: 'yiyi.0', hair: 'ahcom.1' }).hair, undefined); assert.equal(W.outfit('me', { hair: 'ahcom.1' }).hair, undefined); assert.ok(W.suits('xhglw', 'ncuen02') && !W.suits('xhglw', 'iron'));
  const s = st({ own: { acu03: 2 } }); assert.equal(R.lacks(s, 'acu03'), 'acu'); s.own.acu = 2; assert.equal(R.lacks(s, 'acu03'), ''); assert.ok(Po.fits('acu01', 'acu08') && Po.fits('acu01', 'acu') && !Po.fits('acu01', 'yiyi') && Po.fits('duo07', 'ncumu02') && Po.fits('ode03', 'yiyi') && !Po.fits('duo07', 'iron')); for (const id of Object.keys(V.VOGUES)) assert.ok(V.TELLS[id]?.every(Boolean), id);
  assert.ok(Po.fits('king05', 'chen00') && Po.fits('king05', 'chen11') && Po.fits('blow05', 'yue11') && !Po.fits('king05', 'yue05'), '石曜辰、花令月不同月份的動作可以互相搭');
});

test('拼圖：整箱開完一次一片，十二片換一樣自己挑的，同一批只能換一次，備份帶得走', () => {
  const s = st(), key = i => `luxe${27 + Math.floor(i / 12)}${String(i % 12 + 1).padStart(2, '0')}`, fill = (i, n = L.CELLS) => { s.draw[key(i)] = Object.fromEntries(Array.from({ length: n }, (_, k) => [k + 1, 'c200'])); };
  for (let i = 0; i < 11; i++) fill(i); fill(11, 49); assert.deepEqual([L.jigsaw(s).have, L.jigsaw(s).ready, L.claim(s, P.mine(s), 'lca03')], [11, false, false], '四十九格不算開完');
  fill(11); assert.ok(L.jigsaw(s).ready); assert.equal(L.claim(s, P.mine(s), 'lta03'), false, '限定的東西不能用拼圖換'); assert.ok(L.claim(s, P.mine(s), 'acu03')); assert.ok(P.mine(s).has('acu03') && P.mine(s).has('pacu03'), '姿勢跟著套裝一起來');
  assert.deepEqual([L.jigsaw(s).have, L.claim(s, P.mine(s), 'lca03')], [0, false]); assert.equal(L.luxeSum(s).prime, 1); assert.equal(L.luxeSum(s).full, 12, '換掉拼圖，開過幾箱還是算數'); assert.equal(L.luxeSpent(s), 12 * 500);
  for (let i = 12; i < 24; i++) fill(i); assert.equal(L.claim(s, P.mine(s), 'acu03'), false, '有的不能再挑'); assert.ok(L.claim(s, P.mine(s), 'lst12')); assert.deepEqual(C.readBackup(JSON.stringify({ v: 1, sessions: [], draw: s.draw })).draw[L.JIG], { 1: 'acu03', 2: 'lst12' });
});
