// 金幣、成就、地標、穿搭、圖表、兩台裝置合併
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../docs/js/core.js';
import { chart, daily } from '../docs/js/stats.js';
import * as R from '../docs/js/rewards.js';
import { ITEMS, outfit, SLOTS } from '../docs/js/wear.js';

const NOW = +new Date('2026-12-23T20:00'), set = (ex, kg = 40, reps = 10) => ({ ex, kg, reps, rest: null, t: null });
const ses = (day, sets, more = {}) => ({ start: +new Date(day + 'T18:00'), end: +new Date(day + 'T19:00'), gym: 'ncu', plan: null, name: '自由訓練', crowd: null, quiet: false, sets, ...more });
const st = (more = {}) => ({ ...C.fresh(), ...more }), times = (n, f) => Array.from({ length: n }, (_, i) => f(i)), day = i => C.ymd(+new Date('2026-09-01T12:00') + i * C.DAY);
const feat = (s, id) => R.rewards(s, NOW).feats.find(x => x.id === id);

test('金幣：一天最多算 20 組，刪掉紀錄就扣回去', () => {
  const none = R.rewards(st(), NOW); assert.equal(none.coin, R.WAGE.start); assert.equal(none.gem, 0); assert.deepEqual(none.marks, []);
  const one = st({ sessions: [ses('2026-12-22', times(5, () => set('flym', 1, 1)))] }), many = st({ sessions: [ses('2026-12-22', times(60, () => set('flym', 1, 1)))] });
  assert.equal(R.rewards(one, NOW).coin, 200 + 20 + 10); assert.equal(R.tally(many, NOW).coin - 200 - 20, 40 + R.WAGE.quest * C.quests(many, C.monday(NOW)).filter(q => q.done).length);
  one.sessions = []; assert.equal(R.rewards(one, NOW).coin, 200);
});

test('商店：錢不夠買不了，買了會扣錢，沒買的穿不上', () => {
  const s = st(), dear = Object.values(ITEMS).find(i => i.coin > 200).id, gem = Object.values(ITEMS).find(i => i.gem).id;
  assert.match(R.buy(s, dear), /還差 \d+ 金幣/); assert.match(R.buy(s, gem), /還差 \d+ 顆鑽石/); assert.deepEqual(s.own, {});
  R.wear(s, 'me', `${dear}.0`); assert.deepEqual(s.wear.me, {});
  assert.equal(R.buy(s, 'wraps'), ''); assert.equal(R.rewards(s, NOW).coin, 200 - ITEMS.wraps.coin); assert.equal(R.buy(s, 'wraps'), '', '重複買不會再扣'); assert.equal(R.rewards(s, NOW).coin, 200 - ITEMS.wraps.coin);
  R.wear(s, 'pet', 'wraps.2'); assert.equal(s.wear.pet.wrist, 'wraps.2'); R.wear(s, 'pet', 'wraps.1'); assert.equal(s.wear.pet.wrist, 'wraps.1'); R.wear(s, 'pet', 'wraps.1'); assert.equal(s.wear.pet.wrist, '');
  R.wear(s, 'me', 'sneaker.1'); assert.equal(outfit('me', s.wear.me).feet, 'sneaker.1', '免費的不用買'); assert.equal(outfit('me', { bottom: '' }).bottom, 'shorts.0'); assert.equal(R.buy(s, 'no-such'), '');
});

test('衣櫃：代號、部位、價格都合理，全部買得完', () => {
  for (const i of Object.values(ITEMS)) { assert.ok(SLOTS[i.slot], i.id); assert.match(i.id, /^[a-z0-9]{2,12}$/); assert.ok(i.colors.length > 0 && i.colors.length < 10 && i.colors.flat().every(c => /^#[0-9A-F]{6}$/i.test(c)), i.id); }
  const top = R.rewards(st(), NOW).feats.reduce((n, f) => n + f.gems.reduce((a, b) => a + b, 0), 0), need = Object.values(ITEMS).reduce((n, i) => n + i.gem, 0); assert.ok(top >= need, `鑽石最多 ${top}，全部要 ${need}`);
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

test('地標：每個都有成就、畫法、不重複的街廓', async () => {
  const { DRAW } = await import('../docs/js/marks.js'), ids = Object.keys(R.MARKS), feats = R.rewards(st(), NOW).feats.map(f => f.id);
  for (const id of ids) { assert.ok(DRAW[id], `${id} 沒有畫`); assert.ok(feats.includes(id), `${id} 沒有成就`); }
  const spots = ids.map(id => R.MARKS[id].slice(3)); assert.equal(new Set(spots.map(String)).size, ids.length); assert.ok(spots.every(([i, j]) => i % 2 === 0 && j % 2 === 0 && !(i === 0 && j === 0) && !(i === 2 && j === 2)));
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
  assert.deepEqual(r.own, { cap: 1 }); assert.deepEqual(r.wear, { me: { hat: 'cap.1', bottom: '' }, pet: {} }); assert.equal(r.unseen, true);
  assert.deepEqual(C.readBackup(JSON.stringify({ ...s, wear: { me: 'oops', pet: { hat: 5 } } })).wear, { me: {}, pet: {} }); const old = st(); delete old.own; delete old.wear; assert.deepEqual(C.readBackup(JSON.stringify(old)).wear, { me: {}, pet: {} });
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
  assert.match(say('練背沒感覺怎麼辦'), /練背/); assert.deepEqual(answer(s, '練背沒感覺怎麼辦', ctx).acts[0][1], { go: 'learn', id: 'tip-back' }); assert.match(say('痠痛要休息多久'), /痠/); assert.match(say('練背的時候下背好痛'), /會痛就先停/); assert.match(say('蛋白質還差多少'), /還差|已經夠/); assert.match(answer(st(), ASK.grow, ctx).text, /還沒有紀錄/); assert.match(answer(st(), ASK.protein, ctx).text, /InBody/);
});
