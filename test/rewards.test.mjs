// 金幣、成就、地標、穿搭、圖表、兩台裝置合併
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../docs/js/core.js';
import * as K from '../docs/js/campus.js';
import { DOGS } from '../docs/js/cast.js';
import { chart, daily } from '../docs/js/stats.js';
import * as R from '../docs/js/rewards.js';
import { ITEMS, outfit, SLOTS } from '../docs/js/wear.js';
import { GOODS } from '../docs/js/goods.js';

const NOW = +new Date('2026-12-23T20:00'), set = (ex, kg = 40, reps = 10) => ({ ex, kg, reps, rest: null, t: null });
const ses = (day, sets, more = {}) => ({ start: +new Date(day + 'T18:00'), end: +new Date(day + 'T19:00'), gym: 'ncu', plan: null, name: '自由訓練', crowd: null, quiet: false, sets, ...more });
const st = (more = {}) => ({ ...C.fresh(), ...more }), times = (n, f) => Array.from({ length: n }, (_, i) => f(i)), day = i => C.ymd(+new Date('2026-09-01T12:00') + i * C.DAY);
const feat = (s, id) => R.rewards(s, NOW).feats.find(x => x.id === id);

test('金幣：一天最多算 20 組，刪掉紀錄就扣回去', () => {
  const none = R.rewards(st(), NOW); assert.equal(none.coin, R.WAGE.start); assert.equal(none.gem, 0); assert.deepEqual(none.marks, []);
  const one = st({ sessions: [ses('2026-12-22', times(5, () => set('flym', 1, 1)))] }), many = st({ sessions: [ses('2026-12-22', times(60, () => set('flym', 1, 1)))] });
  const { start, day: once, set: each, cap, quest } = R.WAGE; assert.equal(R.rewards(one, NOW).coin, start + once + 5 * each); assert.equal(R.tally(many, NOW).coin - start - once, cap * each + quest * C.quests(many, C.monday(NOW)).filter(q => q.done).length);
  one.sessions = []; assert.equal(R.rewards(one, NOW).coin, start);
});

// 一週練三天、每天打開、吃夠四天、走路和日記照一般的量，算四週：活動、星座、松果箱都抽得完，還剩一些抽石破花開，但兩池都抽滿就不夠；鑽石夠把扭蛋轉完一輪
test('一個月賺多少：活動抽得完，石破花開抽一部分，不用每天練', async () => {
  const P = await import('../docs/js/prize.js'), U = await import('../docs/js/union.js'), T0 = +new Date('2027-02-01T00:00'), s = st({ inbody: [{ date: '2027-01-20', kg: 70, smm: 32, pbf: 20, bmr: 1600 }] }), goal = C.proteinGoal(s), want = C.macros(s).k, end = T0 + 28 * C.DAY - 36e5;
  for (let i = 0; i < 28; i++) { const d = C.ymd(T0 + (i + .5) * C.DAY), w = i % 7; s.login[d] = 20; s.steps[d] = 6000 + w * 500; if (w % 2) s.diary[d] = { mood: 3, text: '' }; if (w < 4) s.food[d] = { goal, items: [{ name: '便當', p: goal, k: want * .9 }] }; if ([0, 2, 4].includes(w)) s.sessions.push(ses(d, times(15, j => set(['bench', 'latpull', 'squat', 'curl', 'shpress'][(j / 3 | 0) % 5], 40, 10)))); }
  const D = await import('../docs/js/duet.js'), got = R.rewards(C.settle(s), end).coin, evs = [P.RUNS.find(e => e.id === 'lion'), P.STARS.find(e => e.from <= '2027-02-01' && e.to > '2027-02-01'), P.pine(end)], cost = evs.reduce((n, e) => n + (P.size(e) - P.tickets(s, e).free) * e.price, 0), rest = 2 * (D.CAP - D.tries(s, 'onyx2702').free) * D.PRICE, gems = R.rewards(s, end).f;
  assert.ok(got > cost && got < cost + rest * .5, `四週賺 ${got}，活動要 ${cost}，石破花開抽滿要 ${rest}`); assert.ok(gems.login.gem + gems.days * R.BONUS.day + gems.boss * R.BONUS.boss > U.SIZE * U.PRICE, '光靠登入、練習、魔王的鑽石，也夠轉完一輪扭蛋');
});

test('商店：錢不夠買不了，買了會扣錢，沒買的穿不上', () => {
  const s = st(), dear = Object.values(ITEMS).find(i => i.coin > R.WAGE.start).id, gem = Object.values(ITEMS).find(i => i.gem).id;
  assert.match(R.buy(s, dear), /還差 \d+ 金幣/); assert.match(R.buy(s, gem), /還差 \d+ 顆鑽石/); assert.deepEqual(s.own, {});
  R.wear(s, 'me', `${dear}.0`); assert.deepEqual(s.wear.me, {});
  assert.equal(R.buy(s, 'wraps'), ''); assert.equal(R.rewards(s, NOW).coin, R.WAGE.start - ITEMS.wraps.coin); assert.equal(R.buy(s, 'wraps'), '', '重複買不會再扣'); assert.equal(R.rewards(s, NOW).coin, R.WAGE.start - ITEMS.wraps.coin);
  R.wear(s, 'pet', 'wraps.2'); assert.equal(s.wear.pet.wrist, 'wraps.2'); R.wear(s, 'pet', 'wraps.1'); assert.equal(s.wear.pet.wrist, 'wraps.1'); R.wear(s, 'pet', 'wraps.1'); assert.equal(s.wear.pet.wrist, '');
  R.wear(s, 'me', 'sneaker.1'); assert.equal(outfit('me', s.wear.me).feet, 'sneaker.1', '免費的不用買'); assert.equal(outfit('me', { bottom: '' }).bottom, 'shorts.0'); assert.equal(R.buy(s, 'no-such'), '');
});

test('衣櫃：代號、部位、價格都合理，全部買得完', () => {
  for (const i of Object.values(ITEMS)) { assert.ok(SLOTS[i.slot], i.id); assert.match(i.id, /^[a-z0-9]{2,12}$/); assert.ok(i.colors.length > 0 && i.colors.length < 10 && i.colors.flat().every(c => /^#[0-9A-F]{6}$/i.test(c)), i.id); }
  const top = R.rewards(st(), NOW).feats.reduce((n, f) => n + f.gems.reduce((a, b) => a + b, 0), 0), max = Math.max(...Object.values(ITEMS).map(i => i.gem)); assert.ok(max * 3 < top, `最貴一件 ${max} 顆，光靠成就 ${top} 顆買得到三件以上`);
  // 其他的靠每週的魔王慢慢換：一週 1 顆，加上隊伍 2 顆
  assert.ok(R.BONUS.boss > 0 && R.BONUS.team > 0);
});

test('成就：每一種都算得到，地標跟著解鎖', () => {
  const s = st({ sessions: [ses('2026-12-22', [set('bench')])] }); assert.deepEqual(R.rewards(s, NOW).marks, ['gate']); assert.equal(R.rewards(s, NOW).next.id, 'taipei101');
  s.sessions = times(30, i => ses(day(i * 3), [set('bench', 40 + i)])); let r = R.rewards(s, NOW);
  assert.equal(r.days, 30); assert.ok(['taipei101', 'jiufen', 'lanyang', 'taroko', 'sanxian', 'eluanbi'].every(k => r.marks.includes(k))); assert.ok(!r.marks.includes('tiger')); assert.equal(r.next.id, 'tiger');
  assert.equal(feat(s, 'pr').n, 29, '第一次不算破紀錄'); assert.equal(feat(s, 'pr').lv, 2); assert.equal(feat(s, 'streak').n, 13);
  s.sessions.splice(5, 5); assert.ok(feat(s, 'streak').n < 13, '中間斷了兩週');
  const all6 = ['bench', 'latpull', 'squat', 'ohp', 'dbcurl', 'crunch']; s.sessions = times(20, i => ses(day(i), all6.map(e => set(e)))); assert.equal(feat(s, 'dish').lv, 1);
  s.sessions = times(6, i => ses(day(i), [set('tread', 0, 20)])); assert.equal(feat(s, 'lake').lv, 1); assert.equal(feat(s, 'lulin').lv, 0);
  s.sessions = [ses('2026-12-22', times(20, () => set('squat', 100, 150)))]; assert.equal(feat(s, 'lulin').lv, 1);
  s.easy = { [C.monday(NOW)]: 1 }; assert.equal(feat(s, 'library').lv, 1); s.wins = { '2026-12-14': 1 }; assert.equal(feat(s, 'team').lv, 1);
  s.inbody = [{ date: '2026-09-01', kg: 60 }]; s.food = Object.fromEntries(times(30, i => [day(i), { goal: 95, items: [{ name: '雞胸', p: 100 }] }])); C.settle(s); assert.equal(feat(s, 'banyan').lv, 1); assert.equal(feat(s, 'food').lv, 2);
  const g = R.gained(R.rewards(st(), NOW), R.rewards(s, NOW)); assert.ok(g.coin > 0 && g.gem > 0 && g.feats.some(f => f.id === 'lulin'));
});

test('第五批成就和稱號：代號不重複、級數跟鑽石一樣多，每個數字都算得出來', () => {
  const r0 = R.rewards(st(), NOW); assert.equal(new Set(r0.feats.map(f => f.id)).size, r0.feats.length); assert.equal(new Set(r0.feats.map(f => f.name)).size, r0.feats.length);
  for (const f of r0.feats) { assert.equal(f.goals.length, f.gems.length, f.id); assert.ok(f.goals.length < 8 && f.goals.every((g, i) => !i || g > f.goals[i - 1]), f.id); assert.equal(f.n, 0, `${f.id} 沒有紀錄的時候是 0`); }
  for (const t of r0.titles) assert.equal(t.n, 0, t.id);
  // 2026-11-02 是星期一；14、15 日是週末；11/11 是雙十一。一個月練 12 天
  const days = [2, 4, 6, 9, 11, 14, 15, 16, 18, 20, 23, 25].map(d => `2026-11-${String(d).padStart(2, '0')}`), s = st({ inbody: [{ date: '2026-10-01', kg: 60, bmr: 1500 }], sessions: days.map(d => ses(d, [set('squat', 100, 5), set('bench', 60, 24), set('assdip', 80, 8), set('plank', 0, 45)])), steps: { '2026-11-03': 8881 } }), n = id => feat(s, id).n;
  assert.equal(n('month'), 1); assert.equal(n('monda'), 4); assert.equal(n('wkend'), 1); assert.equal(n('twobar'), 1); assert.equal(n('valen'), 0); assert.equal(n('lucky'), 1); assert.equal(n('cent'), 12); assert.equal(n('many'), 24); assert.equal(n('holdo'), 45);
  assert.equal(n('mirro'), 2, '輔助的重量是扣掉的，不算舉起自己'); s.inbody = []; assert.equal(n('mirro'), 0, '沒有體重就不猜');
  s.own = { mary: 1, bcherry: 1, hug: 1 }; assert.equal(n('shoes'), 1); assert.equal(n('cutey'), 1);
  // 蛋白質和熱量同一天都達標：隔天各蓋一間
  const t = st({ inbody: [{ date: '2026-09-01', kg: 60, smm: 28, pbf: 18, bmr: 1500 }] }), want = C.macros(t).k; C.eat(t, day(0), { name: '便當', p: 200, k: want }); C.eat(t, day(1), { name: '白飯', p: 5, k: want }); C.settle(t); assert.equal(feat(t, 'kcals').n, 2); assert.equal(feat(t, 'bals').n, 1);
});

test('地標：每個都有成就、畫法、不重複的街廓', async () => {
  const { DRAW } = await import('../docs/js/marks.js'), ids = Object.keys(R.MARKS), feats = R.rewards(st(), NOW).feats.map(f => f.id);
  for (const id of ids) { assert.ok(DRAW[id], `${id} 沒有畫`); assert.ok(feats.includes(id), `${id} 沒有成就`); }
  const at = Object.entries(R.sites(st())); assert.equal(new Set(at.map(([, p]) => String(p))).size, ids.length); assert.ok(at.every(([id, p]) => K.canSit(...p, id)));
  // 中大的在校園裡，其他縣市的在校園外面
  for (const id of ids) assert.equal(K.inside(...R.sites(st())[id]), /中央大學|玉山國家公園/.test(R.MARKS[id][1]), id);
  // 每一區的地標都在園區裡差不多的方位，而且每一區都還有空位可以加新的
  const zones = r => new Set(R.inRegion(r).map(id => K.zoneOf(...R.HOMES[id]))), spare = z => K.ISLE.filter(p => K.zoneOf(...p) === z && !Object.values(R.HOMES).some(q => q.join() === p.join())).length; assert.deepEqual([...zones('離島')], ['i']); for (const [r, z] of [['北部', 'n'], ['中部', 'm'], ['南部', 's'], ['東部', 'e']]) assert.ok(R.inRegion(r).filter(id => K.zoneOf(...R.HOMES[id]) === z).length > R.inRegion(r).length * .6, r); for (const z of 'nmsei') assert.ok(spare(z) >= 8, `${z} 剩 ${spare(z)} 格`);
  // 地圖重排那一次：校園裡的不動，散在校外的地標回園區、大型建築排進新城；之後自己搬的就不動
  const old = st({ own: { wheel: 1, carou: 1, swanl: 1 } }); old.town = { at: {}, into: {}, star: 1, spot: { taipei101: '-12,-4', wheel: '-12,4', carou: '20,-2', swanl: '-3,6', jiufen: '4,6' } }; const again = s => C.settle(C.readBackup(JSON.stringify(s))), back = again(old); let at2 = R.sites(back);
  assert.deepEqual([at2.taipei101, at2.swanl, at2.jiufen], [R.HOMES.taipei101, [-3, 6], [4, 6]]); assert.ok(K.inCity(...at2.wheel) && K.inCity(...at2.carou)); R.moveSite(back, 'taipei101', R.HOMES.penghu.join()); R.moveSite(back, 'wheel', '-20,10'); at2 = R.sites(again(back)); assert.deepEqual([at2.taipei101, at2.penghu, at2.wheel], [R.HOMES.penghu, R.HOMES.taipei101, [-20, 10]]); for (const [id, p] of Object.entries(K.HERE)) assert.deepEqual(at2[id], p); assert.equal(new Set(Object.values(at2).map(String)).size, ids.length + 3);
  // 買的、抽的混著來，前面蓋好的不會因為多了一座就自己搬家
  const s = C.settle(st()), lands = Object.values(GOODS).filter(g => g.slot === 'land').map(g => g.id), was = {}; lands.forEach((id, n) => { if (n % 3) s.own[id] = 1; else (s.draw.pine2612 ||= {})[n + 1] = id; R.seat(s, id); const now = R.sites(s); for (const k in was) assert.deepEqual(now[k], was[k], `${id} 把 ${k} 擠走了`); was[id] = now[id]; });
});

test('練出來的地標、隱藏成就：部位、時段、時間各算各的，事後補記的不算時段', () => {
  const at = (d, h, sets, more) => ses(d, sets, { start: +new Date(`${d}T${String(h).padStart(2, '0')}:00`), end: +new Date(`${d}T${String(h + 1).padStart(2, '0')}:00`), ...more });
  const s = st({ sessions: times(10, i => at(day(i), 19, times(10, () => set('bench')))) }); assert.equal(feat(s, 'fort').lv, 1); assert.equal(feat(s, 'truss').n, 0); assert.equal(feat(s, 'snack').lv, 1); assert.equal(feat(s, 'turtle').n, 0); assert.equal(feat(s, 'salt').n, 10);
  s.sessions.forEach(x => { x.end = null; }); assert.equal(feat(s, 'snack').n, 0); assert.equal(feat(s, 'salt').n, 0);
  s.sessions = times(5, i => at(day(i), 9, [set('squat')])); assert.equal(feat(s, 'turtle').lv, 1);
  for (const [id, sessions] of [['tropic', [at(day(1), 12, [set('squat')])]], ['lantern', [at('2026-01-03', 15, [set('squat')])]], ['friday', [at('2026-12-18', 20, [set('squat')])]], ['back', [at(day(0), 15, [set('squat')]), at(day(22), 15, [set('squat')])]], ['fivehundred', [at(day(1), 15, [set('squat', 50, 10)])]]]) {
    s.sessions = []; assert.equal(feat(s, id).lv, 0, id); assert.ok(feat(s, id).hint, `${id} 要有提示`); s.sessions = sessions; assert.equal(feat(s, id).lv, 1, id); }
  s.sessions = [at('2026-12-18', 18, [set('squat')]), at('2026-12-19', 20, [set('squat')])]; assert.equal(feat(s, 'friday').n, 0);
});

test('請假卡：連續 4 週送一張、最多 2 張，沒練的那週自動用掉', () => {
  const run = list => R.tally(st({ sessions: list.map(w => ses(day(w * 7), [set('squat')])) }), +new Date(day(list.at(-1) * 7) + 'T20:00'));
  let r = run([0, 1, 2, 3]); assert.deepEqual([r.run, r.leave, r.streak], [4, 1, 4]);
  r = run([0, 1, 2, 3, 5]); assert.deepEqual([r.run, r.leave, r.streak], [5, 0, 5], '少一週，用掉一張');
  r = run([0, 1, 2, 3, 6]); assert.deepEqual([r.run, r.leave, r.streak], [1, 0, 4], '少兩週，只有一張不夠用');
  r = run([0, 2]); assert.deepEqual([r.run, r.streak], [1, 1]); r = run(times(16, i => i)); assert.deepEqual([r.run, r.leave], [16, 2]);
  const late = R.tally(st({ sessions: times(3, i => ses(day(i * 7), [set('squat')])) }), +new Date(day(21) + 'T20:00')); assert.equal(late.run, 3, '這週還沒過完，不算斷掉');
});

test('第七批成就：炸物、同一份課表、遮名字、十乘十，各數各的', () => {
  const eat = (...names) => ({ goal: 80, items: names.map(name => ({ name, p: 5, kcal: 100 })) }), f = s => R.rewards(s, NOW).f, day = i => `2026-10-${String(i).padStart(2, '0')}`;
  assert.deepEqual([f(st({ food: { [day(1)]: eat('雞胸', '燙青菜'), [day(3)]: eat('無糖綠茶', '茶葉蛋'), [day(4)]: eat('氣炸雞胸') } })).clean, f(st({ food: { [day(1)]: eat('炸雞排'), [day(2)]: eat('珍珠奶茶'), [day(3)]: eat('水餃') } })).clean], [3, 1], '沒記的日子跳過，氣炸和無糖不算');
  const x = f(st({ food: { [day(1)]: eat('番茄炒蛋', '蛋糕', '水果', '荷包蛋') } })); assert.deepEqual([x.green, x.eggs, x.plate], [2, 2, 4]); assert.deepEqual([f(st({ name: '王○明' })).mask, f(st({ name: '王小明' })).mask], [1, 0]);
  const four = ['bench', 'squat', 'lat', 'row'].map(id => set(id)), s = f(st({ sessions: [ses(day(1), four), ses(day(3), [...four].reverse()), ses(day(5), four.slice(0, 3)), ses(day(7), four.slice(0, 3))] })); assert.equal(s.twin, 1, '至少四種動作才算'); assert.equal(s.setsum, 14);
  assert.deepEqual([10, 9].map(n => f(st({ sessions: [ses(day(1), Array(n).fill({ ex: 'bench', kg: 40, reps: 10 }))] })).tens), [1, 0]);
});

test('第九批成就：五乘五、金字塔、練二休一、一週四天、走幾公里、幾點開始練，各數各的', () => {
  const f = s => R.tally(s, NOW), at = (d, t, sets, min = 60) => ({ ...ses(d, sets), start: +new Date(`${d}T${t}`), end: +new Date(`${d}T${t}`) + min * 6e4 }), x = (ex, kgs, reps = 8) => kgs.map(kg => ({ ex, kg, reps }));
  const a = f(st({ sessions: [at('2026-12-07', '18:05', [...x('bench', [40, 50, 60, 50, 40]), ...x('squat', [80, 80, 80, 80, 80], 5)]), at('2026-12-08', '18:05', x('bench', [40, 50, 60, 60, 60])), at('2026-12-10', '18:05', x('bench', [40, 50, 45, 60, 40])), at('2026-12-12', '18:05', x('bench', [40, 40, 40, 40]))] }));
  assert.deepEqual([a.pyram, a.fives, a.four, a.rested], [1, 1, 1, 1], '最重的在最後、中間走回頭路都不算金字塔');
  const b = f(st({ sessions: [at('2026-12-14', '16:04', x('bench', [40, 40, 40, 40, 40, 40]), 18), at('2026-12-14', '19:00', [{ ex: 'tread', kg: 0, reps: 30 }])] })); assert.deepEqual([b.nf404, b.sharp, b.twice, b.quick, b.half], [1, 1, 1, 1, 1]);
  const c = f(st({ steps: { '2026-12-01': 1e4, '2026-12-02': 1e4 }, move: { '2026-12-02': { km: 5 }, '2026-12-03': { km: 3 } }, know: { ecc: 1, new: 1 }, diary: { '2026-12-01': { mood: 3, text: '字'.repeat(50) }, '2026-12-02': { mood: 3, text: '短' } }, food: { '2026-12-22': { items: [{ name: '芝麻湯圓', k: 300, p: 5 }] } }, own: { gasla: 1, popsi: 1, wheel: 1 } }));
  assert.deepEqual([c.km, c.knew, c.essay, c.tang, c.street, c.lands, c.decos], [15, 2, 1, 1, 2, 1, 2], '有填距離就用填的，沒有才用步數估');
});

test('從中大的梗變來的成就：連續、重複、隔很久、請假卡，各數各的', () => {
  const n = (s, id) => feat(s, id).n, DAY0 = 864e5, one = (d, id = 'bench', kg = 60, k = 3) => ses(C.ymd(d), times(k, () => ({ ex: id, kg, reps: 8 })), { end: null });
  // 連續寫日記：中間斷掉就重算；心情差的日子有練才算
  const s = st({ diary: { '2026-12-01': { mood: 1 }, '2026-12-02': { mood: 5 }, '2026-12-03': { mood: 2 }, '2026-12-05': { mood: 1 } } }); assert.equal(n(s, 'posts'), 3); assert.equal(n(s, 'polls'), 0);
  const d1 = +new Date('2026-12-01T20:00'); s.sessions = [one(d1)]; assert.equal(n(s, 'polls'), 1);
  // 同樣重量連續幾次，換重量就重算；隔 30 天以上再做
  s.sessions = [0, 2, 4, 6].map(i => one(d1 + i * DAY0)); assert.equal(n(s, 'repea'), 4); s.sessions.push(one(d1 + 8 * DAY0, 'bench', 62.5)); assert.equal(n(s, 'repea'), 4); assert.equal(n(s, 'seale'), 0); s.sessions.unshift(one(d1 - 40 * DAY0)); assert.equal(n(s, 'seale'), 1);
  // 同一樣東西吃幾次、一共記幾樣、又走滿 8,000 步
  s.food = { '2026-12-01': { items: [{ name: '茶葉蛋', p: 7, k: 80 }, { name: '茶葉蛋', p: 7, k: 80 }] }, '2026-12-02': { items: [{ name: '茶葉蛋', p: 7, k: 80 }] } }; s.steps = { '2026-12-01': 8000, '2026-12-02': 7999, '2026-12-03': 9000 }; assert.deepEqual([n(s, 'girl4'), n(s, 'ninet'), n(s, 'bento')], [3, 3, 1]);
  // 月底最後兩天；一次最多幾組；引體向上
  const t = st({ sessions: [one(+new Date('2026-11-29T19:00')), one(+new Date('2026-11-30T19:00'), 'pullup', 0, 5), one(+new Date('2026-12-31T19:00'), 'asspull', 20, 7)] }); assert.deepEqual([n(t, 'lasts'), n(t, 'kpopm'), n(t, 'uphil')], [1, 7, 12]);
  // 連續 4 週送一張請假卡，用掉以後連續還在
  const w = st({ sessions: [0, 1, 2, 3, 5].map(i => one(+new Date('2026-10-07T19:00') + i * 7 * DAY0)) }); assert.deepEqual([n(w, 'leave'), n(w, 'streak')], [1, 5]);
  // 抽到的次數；成就的成就不算自己
  const g = st({ draw: { union0001: { 1: 'c80', 2: 'g5' } } }), r = R.rewards(g, NOW), me = r.feats.find(f => f.id === 'godly'); assert.equal(n(g, 'excus'), 2); assert.equal(me.n, r.feats.filter(f => f.lv && f.id !== 'godly').length);
});

test('區域收集和鷹架：全部解鎖才給，進度過半的最多三座', () => {
  const all = Object.keys(R.REGIONS).flatMap(R.inRegion); assert.deepEqual([...all].sort(), Object.keys(R.MARKS).sort(), '每個地標剛好在一個區域'); assert.equal(all.length, 210); assert.deepEqual(Object.keys(R.REGIONS).map(r => R.inRegion(r).length), [27, 59, 42, 43, 21, 18]);
  const s = st({ sessions: times(20, i => ses(day(i * 3), times(6, k => set(k % 2 ? 'dbcurl' : 'ohp')), { end: null })) }), r = R.rewards(s, NOW), east = feat(s, 'set-東部');
  assert.deepEqual(east.goals, [6, 10, 12, 15, 16, R.inRegion('東部').length], '以前每一批收集完的數量也各給一次'); assert.equal(east.n, 2); assert.equal(east.lv, 0); assert.ok(r.soon.length > 0 && r.soon.length <= 3); assert.ok(r.soon.every(([id, k]) => R.MARKS[id] && !r.marks.includes(id) && k >= .5 && k < 1));
  s.sessions.push(...times(20, i => ses(day(i * 3), times(6, () => set('ohp')), { end: null }))); assert.equal(feat(s, 'balloon').lv, 1); assert.equal(feat(s, 'set-東部').n, 3);
  assert.ok(!R.rewards(st(), NOW).soon.length);
});

test('三年份的紀錄也算得動', () => {
  const s = st({ inbody: [{ date: '2023-12-01', kg: 70 }], sessions: times(470, i => ses(C.ymd(NOW - (470 - i) * 2.33 * C.DAY), times(18, k => set(['bench', 'squat', 'latpull', 'ohp', 'dbcurl', 'crunch'][k % 6], 40 + i / 10)))), food: Object.fromEntries(times(1095, i => [C.ymd(NOW - i * C.DAY), { goal: 110, items: [{ name: '雞胸', p: 60, k: 300 }, { name: '蛋', p: 60, k: 80 }] }])) });
  C.settle(s); const t = performance.now(); R.rewards(s, NOW); const ms = performance.now() - t; console.log(`# 三年份：成就 ${Math.round(ms)} ms，存檔 ${Math.round(JSON.stringify(s).length / 1024)} KB`); assert.ok(ms < 1500);
  const t2 = performance.now(); chart(s, 'all', 0, NOW); assert.ok(performance.now() - t2 < 300);
});

test('圖表：月、年、全部，往前翻，只平均有記的那幾天', () => {
  const s = st({ inbody: [{ date: '2026-01-01', kg: 60 }], sessions: [ses('2026-12-01', [set('bench'), set('squat')]), ses('2026-12-31', [set('bench')]), ses('2026-11-30', [set('bench')]), ses('2025-03-05', [set('squat')])], food: { '2026-12-01': { goal: 95, items: [{ name: 'a', p: 100, k: 500 }] }, '2026-12-02': { goal: 95, items: [{ name: 'b', p: 50 }] }, '2026-12-03': { goal: 95, items: [] } } });
  const m = chart(s, 'month', 0, NOW); assert.equal(m.title, '2026 年 12 月'); assert.equal(m.bars.length, 31); assert.deepEqual([m.sum.days, m.sum.sets, m.sum.part.chest, m.sum.hit, m.sum.ate, m.sum.p, m.sum.fed, m.sum.k], [2, 3, 2, 1, 2, 75, 1, 500]); assert.equal(m.old.sets, 1); assert.ok(m.more); assert.equal(m.bars[0].sets, 2); assert.equal(m.bars[30].sets, 1); assert.equal(m.bars[30].future, true);
  assert.equal(chart(s, 'month', 1, NOW).sum.sets, 1); assert.equal(chart(s, 'month', 21, NOW).title, '2025 年 3 月'); assert.equal(chart(s, 'month', 21, NOW).more, false);
  const y = chart(s, 'year', 0, NOW); assert.equal(y.sum.sets, 4); assert.equal(y.bars[11].sets, 3); assert.equal(chart(s, 'year', 1, NOW).sum.sets, 1);
  const a = chart(s, 'all', 0, NOW); assert.equal(a.bars.length, 22); assert.equal(a.sum.sets, 5); assert.equal(a.bars.at(-1).sets, 3); assert.equal(chart(st(), 'all', 0, NOW).sum.sets, 0);
  assert.equal(daily(s)['2026-12-02'].hit, false);
});

test('好友看得到的狀態：不含重量，可以不顯示上線', () => {
  const s = st({ sessions: [ses('2026-12-22', [set('bench', 87.5, 5)])] }); s.wear.me = { hat: 'cap.1', top: '' }; const l = C.live(s);
  assert.deepEqual([l.on, l.move, l.me, l.pet], [1, '槓鈴臥推', 'hat:cap.1', '']); assert.ok(!JSON.stringify(l).includes('87.5')); assert.equal(l.moveAt, s.sessions[0].end);
  s.active = { start: NOW, sets: [{ ...set('squat'), t: NOW }] }; assert.equal(C.live(s).on, 2); assert.equal(C.live(s).move, '槓鈴深蹲'); s.unseen = true; assert.equal(C.live(s).on, 0);
  const seen = t => ({ toMillis: () => t }), r = C.readLive({ ...l, seen: seen(NOW - 6e4) }, NOW); assert.equal(r.on, 1); assert.deepEqual(r.me, { hat: 'cap.1' }); assert.equal(C.readLive({ ...l, seen: seen(NOW - 4e5) }, NOW).on, 0, '太久沒回報就是離線');
  assert.equal(C.readLive(null).on, 0); assert.deepEqual(C.readLive({ me: 'x;y,hat:<b>.0,top:tee.99,face:shades.1', on: 9, seen: seen(NOW) }, NOW).me, { face: 'shades.1' }); assert.equal(C.readLive({ on: 9, seen: seen(NOW) }, NOW).on, 2);
});

test('備份：穿搭跟買過的東西都在，亂填的會被擋掉', () => {
  const s = st(); s.own = { cap: 1, '<x>': 1 }; s.wear.me = { hat: 'cap.1', bottom: '' }; s.unseen = true; const r = C.readBackup(JSON.stringify(s));
  assert.deepEqual(r.own, { cap: 1 }); assert.deepEqual(r.wear, { me: { hat: 'cap.1', bottom: '' }, pet: {}, ai: {} }); assert.equal(r.unseen, true);
  assert.deepEqual(C.readBackup(JSON.stringify({ ...s, wear: { me: 'oops', pet: { hat: 5 } } })).wear, { me: {}, pet: {}, ai: {} }); const old = st(); delete old.own; delete old.wear; assert.deepEqual(C.readBackup(JSON.stringify(old)).wear, { me: {}, pet: {}, ai: {} });
});

test('兩台裝置：各記各的會合在一起，刪掉的不會復活', () => {
  const base = C.portable(st({ sessions: [ses('2026-12-01', [set('bench')]), ses('2026-12-02', [set('squat')])], food: { '2026-12-01': { goal: 90, items: [{ name: '蛋', p: 7 }, { name: '蛋', p: 7 }] } }, inbody: [{ date: '2026-12-01', kg: 70 }] })), a = structuredClone(base), b = structuredClone(base);
  a.sessions.push(ses('2026-12-10', [set('ohp')])); a.sessions.splice(0, 1); a.food['2026-12-01'].items.push({ name: '雞胸', p: 23 }); a.goal = 'cut';
  b.sessions.push(ses('2026-12-11', [set('row')])); b.food['2026-12-01'].items.pop(); b.food['2026-12-12'] = { goal: 90, items: [{ name: '豆漿', p: 14 }] }; b.days = 5; b.inbody = []; b.own.cap = 1;
  const m = C.merge3(base, a, b); assert.deepEqual(m.sessions.map(s => C.ymd(s.start)), ['2026-12-02', '2026-12-10', '2026-12-11']); assert.deepEqual(m.food['2026-12-01'].items.map(i => i.name).sort(), ['蛋', '雞胸'].sort()); assert.ok(m.food['2026-12-12']); assert.deepEqual([m.goal, m.days, m.inbody.length, m.own.cap], ['cut', 5, 0, 1]);
  assert.deepEqual(C.merge3(base, a, base), a); assert.deepEqual(C.merge3(base, base, b), b); assert.deepEqual(C.merge3(base, m, m), m);
  const c = C.merge3(C.portable(C.fresh()), a, b); assert.equal(c.sessions.length, 4, '第一次同步：兩邊都留'); assert.equal(c.days, 5);
  const here = st({ active: { start: 1, sets: [] }, online: true }); assert.equal(C.land(here, C.portable(here)).active.start, 1); assert.ok(!('active' in C.portable(here)));
});

test('電腦第一次登入：接到手機的紀錄；誰先存上去都一樣', () => {
  const phone = C.portable(st({ days: 4, goal: 'cut', sessions: [ses('2026-12-20', [set('bench')])], food: { '2026-12-20': { goal: 90, items: [{ name: '蛋', p: 7 }] } } })), pc = C.portable(st({ days: 3, goal: 'cut', classes: { 1: '34' }, since: 5 }));
  for (const m of [C.meet(pc, phone), C.meet(phone, pc)]) { assert.equal(m.sessions.length, 1); assert.equal(m.days, 4, '空的那台不能蓋掉有紀錄的設定'); assert.deepEqual(m.classes, { 1: '34' }, '電腦先貼好的課表要留著'); assert.ok(m.food['2026-12-20']); }
  const more = structuredClone(pc); more.sessions.push(ses('2026-12-21', [set('squat')])); const m = C.meet(more, phone); assert.equal(m.sessions.length, 2); assert.equal(m.days, 4, '兩邊都有紀錄就聽帳號的');
});

test('還沒按結束的訓練：另一台看得到，回到這台不會算兩次', () => {
  const active = { start: NOW, plan: 1, name: '推', gym: 'ncu', crowd: 9, quiet: true, items: [{ ex: 'bench', sets: 3 }], cur: 'bench', rest: { from: NOW, sec: 90 }, sets: [{ ...set('bench', 60, 8), t: NOW }] }, here = st({ sessions: [{ ...ses('2026-12-01', [set('bench')]), plan: null, crowd: null }], active });
  const up = C.portable(C.readBackup(JSON.stringify(C.portable(here)))); assert.equal(up.sessions.length, 2); assert.deepEqual([up.sessions[0].plan, up.sessions[0].crowd], [null, null], '沒有的要還是沒有，不能變成 0'); assert.equal(up.sessions[1].end, null); assert.ok(!('items' in up.sessions[1]));
  const back = C.land(here, up); assert.equal(back.sessions.length, 1); assert.deepEqual(back.active, active); assert.equal(C.progress(back).level, C.progress(here).level);
  const pc = structuredClone(up); pc.sessions[1].sets.push(set('fly', 20, 12)); const both = C.land(here, C.merge3(up, up, pc)); assert.equal(both.active.sets.length, 2, '電腦補一組，手機的訓練中也看得到');
  const gone = structuredClone(up); gone.sessions.pop(); assert.equal(C.land(here, C.merge3(up, up, gone)).active.sets.length, 1, '正在練的不會被別台刪掉');
  assert.equal(C.portable(st({ active: { ...active, sets: [] } })).sessions.length, 0, '一組都沒有就不用傳');
});

test('一次數好每一週，跟一週一週數的結果一樣', () => {
  const s = st({ inbody: [{ date: '2026-09-01', kg: 72 }], sessions: times(40, i => ses(day(i * 2), times(1 + i % 7, k => set(['bench', 'squat', 'tread'][k % 3], 30 + i, 5 + k)))), food: Object.fromEntries(times(60, i => [day(i), { goal: 100, items: [{ name: 'a', p: 80 + i % 40 }] }])) }), get = C.weekly(s);
  for (let w = C.monday(+new Date('2026-08-20')); w < NOW; w = C.monday(w + 7.5 * C.DAY)) { const a = C.week(s, w), b = get(w); assert.deepEqual([b.sets, b.visits, b.volume, b.protein], [a.sets, a.visits, a.volume, a.protein]); assert.deepEqual(C.quests(s, w, get), C.quests(s, w)); assert.deepEqual(C.boss(s, w, get), C.boss(s, w)); }
});

test('合併後兩棟房子搶同一塊地：都還在，各有各的位置', () => {
  const base = C.portable(C.settle(st({ sessions: [ses('2026-12-01', [set('bench')])] }))), a = structuredClone(base), b = structuredClone(base);
  a.sessions.push(ses('2026-12-10', [set('ohp')])); C.settle(a); b.sessions.push(ses('2026-12-11', [set('squat')])); C.settle(b); assert.equal(a.town.at['2026-12-10|shoulder'], b.town.at['2026-12-11|legs'], '各自蓋在同一塊');
  const m = C.settle(C.land(st(), C.merge3(base, a, b))), list = C.town(m); assert.equal(list.length, 3); assert.equal(new Set(list.map(x => x.at)).size, 3); assert.ok(list.every(x => Number.isInteger(x.at)));
});

test('阿鐵：先擋受傷、不舒服、極端節食；認得動作名稱；不會的就說不會', async () => {
  const { answer, ASK, findMove } = await import('../docs/js/coach.js'), s = st({ inbody: [{ date: '2026-12-01', kg: 60 }], sessions: [ses('2026-12-20', [set('bench', 60, 8), set('squat', 80, 5)])] }), ctx = { now: NOW, plan: C.plan(s, 0), tip: '現在很空。', crowd: { n: 12, word: '很空' } }, say = q => answer(s, q, ctx)?.text;
  for (const q of ['臥推練到肩膀好痛還能練嗎', '膝蓋受傷了今天練什麼']) assert.match(say(q), /先停[\s\S]*物理治療師/, q);
  assert.match(say('深蹲完頭暈'), /119/); assert.match(say('我想斷食減脂'), /不建議/);
  for (const q of Object.values(ASK)) assert.ok(say(q)?.length > 10 && !/undefined|NaN|null/.test(say(q)), `${q}：${say(q)}`);
  assert.equal(findMove(s, '臥推上次多重'), 'bench'); assert.equal(findMove(s, '引體向上怎麼做'), 'pullup'); assert.equal(findMove(s, '今天天氣好嗎'), ''); assert.match(say('臥推上次多重'), /60 kg × 8/); assert.match(say('引體向上怎麼做'), /重點：/);
  assert.match(say('現在人多嗎？'), /12 人/); assert.equal(answer(s, '推薦一部電影', ctx), null);
  // 問道理就翻觀念；問自己的紀錄、會痛，都不能被觀念蓋掉
  assert.match(say('練背沒感覺怎麼辦'), /練背/); assert.deepEqual(answer(s, '練背沒感覺怎麼辦', ctx).acts[0][1], { go: 'learn', id: 'tip-feel' }); assert.match(say('痠痛要休息多久'), /痠/); assert.match(say('練背的時候下背好痛'), /會痛就先停/); assert.match(say('蛋白質還差多少'), /目標是 95 g/);
  // 吃得夠不夠：不能只報數字，要講差多少、這餐怎麼補、平常的習慣
  const at = (h, items, past) => ({ ...s, food: { [C.ymd(NOW)]: { items: items.map(p => ({ name: '飯', p, k: p * 8 })) }, ...Object.fromEntries((past || []).map((p, i) => [C.ymd(NOW - (i + 1) * C.DAY), { items: [{ name: '飯', p, k: p * 8 }] }])) } }), eat = (h, ...a) => { const d = new Date(NOW); d.setHours(h, 0, 0, 0); return answer(at(h, ...a), ASK.protein, { ...ctx, now: +d }).text; };
  assert.match(eat(12, [30], [50, 55, 40, 95]), /還不夠，差 65 g[\s\S]*還有 2 餐[\s\S]*自助餐[\s\S]*只有 1 天吃夠[\s\S]*早餐/); assert.match(eat(20, [100], [95, 96, 97, 98]), /^夠了[\s\S]*習慣已經養起來了/); assert.match(eat(22, [80]), /睡前吃一樣算數/); assert.match(answer(st(), ASK.grow, ctx).text, /還沒有紀錄/); assert.match(answer(st(), ASK.protein, ctx).text, /InBody/);
  // 講這次練了什麼就幫忙記，講今天的狀況就幫忙改課表；只是提到器材不算
  assert.deepEqual(answer(s, '臥推 60 三組八下', ctx).acts[0][1], { tell: '臥推 60 三組八下' }); for (const q of ['今天只有半小時', '不想練腿', '胸推機有人在用怎麼辦', '想練胸', '只有啞鈴可以練嗎']) assert.deepEqual(answer(s, q, ctx).acts[0][1], { wish: q }, q);
  for (const q of ['腿推機怎麼用', '跑步機可以減肥嗎', '划船機划不動', '飛輪跟跑步機哪個好', '瑜珈墊要帶嗎', '練 40 分鐘夠嗎', '重訓室有人嗎', '龍門架可以練什麼']) assert.ok(!answer(s, q, ctx)?.acts.some(a => a[1].wish || a[1].tell), q); assert.match(say('膝蓋痛，今天只有 30 分鐘'), /先停/);
});

test('五隻狗：隱藏成就或鑽石都能拿到，換狗會戴牠自己的項圈，朋友看得到是哪一隻', () => {
  const at = (d, h) => +new Date(`${d}T${String(h).padStart(2, '0')}:00`), s = st(), has = x => R.rewards(x, NOW).dogs;
  assert.deepEqual(has(s), []); assert.ok(R.owns(s, 'iron')); assert.ok(!R.owns(s, 'bone')); R.wear(s, 'pet', 'bone.0'); assert.ok(!s.wear.pet.dog, '還沒有的不能換');
  s.food = { '2026-12-01': { goal: 0, items: [...times(4, () => ({ name: '滷雞腿', p: 25 })), { name: '去骨雞腿排', p: 30 }] } }; assert.deepEqual(has(s), [], '去骨的不算'); s.food['2026-12-01'].items.push({ name: '排骨便當', p: 30 }); assert.deepEqual(has(s), ['bone']);
  s.sessions = [{ ...ses('2026-12-01', times(10, () => set('squat', 60, 10))), start: at('2026-12-01', 19), end: at('2026-12-01', 20) }]; assert.deepEqual(has(s), ['bone', 'sis']); s.sessions[0].start = at('2026-12-01', 18); assert.deepEqual(has(s), ['bone'], '白天不算');
  s.sessions = [ses('2026-12-02', times(6, () => set('pushup', 0, 12)))]; assert.deepEqual(has(s), ['bone', 'wood']); s.sessions[0].sets[0].ex = 'bench'; s.sessions[0].sets[0].kg = 20; assert.deepEqual(has(s), ['bone']);
  const fed = n => { const x = st({ inbody: [{ date: '2026-11-01', kg: 60 }] }); times(n, i => { x.food[`2026-12-${String(i + 1).padStart(2, '0')}`] = { goal: 90, items: [{ name: '蛋', p: 95 }] }; }); return x; }; assert.deepEqual(has(fed(6)), []); assert.deepEqual(has(fed(7)), ['egg']); const gap = fed(9); delete gap.food['2026-12-05']; assert.deepEqual(has(gap), [], '中間斷一天就重算');
  s.wear.pet = { neck: 'whistle.0', hat: 'cap.0' }; R.wear(s, 'pet', 'bone.0'); assert.deepEqual(s.wear.pet, { hat: 'cap.0', dog: 'bone.0' }); assert.equal(outfit('pet', s.wear.pet).neck, ''); assert.equal(outfit('pet', {}).neck, 'plate.0'); assert.equal(outfit('pet', { dog: 'cat.0' }).dog, 'iron.0');
  for (const id of Object.keys(DOGS)) assert.ok(Object.values(outfit('pet', { dog: `${id}.0` })).every(v => typeof v === 'string'), `${id} 的穿搭混進不是衣服的東西，商店會當掉`);
  const seen = x => C.readLive({ ...C.live(x), seen: { toMillis: () => NOW } }, NOW).pet; s.wear.ai = { dog: 'egg.0' }; assert.equal(seen(s).dog, 'egg.0', '沒有換代表的時候，朋友看到果果和助理'); assert.ok(!seen(s).lead); s.lead = 'pet'; assert.deepEqual([seen(s).dog, seen(s).lead], ['bone.0', 'pet.0']); assert.equal(C.readBackup(JSON.stringify(s)).wear.pet.dog, 'bone.0'); assert.equal(R.buy(st(), 'sis'), '還差 30 顆鑽石');
});

test('代表你的角色和 AI 助理各選各的，舊的存檔也接得上', () => {
  const s = st({ own: { bone: 1, sis: 1, cap: 1 } }); R.face(s, 'bone'); R.face(s, 'sis', 'ai'); R.wear(s, 'ai', 'cap.1'); assert.deepEqual([R.facing(s), R.facing(s, 'ai')], ['bone', 'sis']); assert.deepEqual([s.wear.pet, s.wear.ai], [{ dog: 'bone.0' }, { dog: 'sis.0', hat: 'cap.1' }]);
  R.face(s, 'me', 'ai'); assert.deepEqual(R.roleOf(s, 'ai', 5), { who: 'me', g: 5, wear: { dog: 'me.0', hat: 'cap.1' } }, '果果也能當助理'); R.face(s, 'me'); assert.deepEqual([R.facing(s), R.facing(s, 'ai'), R.keyOf(s)], ['me', 'me', 'me']); R.face(s, 'cat', 'ai'); assert.equal(R.facing(s, 'ai'), 'me', '還沒有的不能換');
  // 以前只有一隻夥伴：沒換代表的，那隻就是助理；牠已經代表你了，助理換回阿鐵
  const old = (lead, f) => { const x = st({ lead }); x.wear = { me: {}, pet: { dog: 'bone.0', hat: 'cap.0' } }; return f(x); }; for (const f of [C.settle, x => C.readBackup(JSON.stringify(x))]) { assert.deepEqual(old('', f).wear.ai, { dog: 'bone.0', hat: 'cap.0' }); assert.equal(R.facing(old('pet', f), 'ai'), 'iron'); }
});

test('以前跟建築共用代號的五件穿戴拆開：兩個都還在，金幣鑽石不變少，身上穿的也跟著換', () => {
  const s = st({ own: { wheel: 58, kbell: 320 }, draw: { union0001: { 3: 'claw' } } }); s.wear.me = { feet: 'wheel.1', hand: 'kbell.0' }; const gem0 = 58, r = R.rewards(C.settle(s)); assert.equal(R.paid(s, 'gem'), gem0); assert.equal(R.paid(s, 'coin'), 320);
  for (const id of ['wheel', 'flmwh', 'kbell', 'kbelb', 'claw', 'pawgl']) assert.ok(R.owns(s, id, r), id); assert.deepEqual([s.wear.me.feet, s.wear.me.hand], ['flmwh.1', 'kbelb.0']); const again = C.settle(C.readBackup(JSON.stringify(s))); assert.equal(again.own.flmwh, 58); assert.equal(again.own.wheel, 2);
  for (const id of Object.keys(ITEMS)) assert.ok(!GOODS[id], `${id} 又撞名了`);
});
