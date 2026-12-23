// 跑法：node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../docs/js/core.js';
import { EX, LIST, SPLIT, EQUIP, NCU_EQUIP, MUSCLES } from '../docs/js/data.js';

const MON = +new Date('2026-12-14T18:00'), set = (ex, kg = 40, reps = 10) => ({ ex, kg, reps, rest: 90, t: 0 });
const ses = (day, sets, more = {}) => ({ start: MON + day * C.DAY, end: null, gym: 'ncu', plan: null, crowd: null, quiet: false, sets, ...more });
const st = (more = {}) => ({ ...C.fresh(), ...more });
const times = (n, f) => Array.from({ length: n }, f);

test('動作庫完整：欄位都對得上', () => {
  for (const e of LIST) { assert.ok(MUSCLES[e.main] && EQUIP[e.equip] && 'cit'.includes(e.kind), e.id); e.also.forEach(m => assert.ok(MUSCLES[m], e.id)); }
  assert.equal(new Set(LIST.map(e => e.id)).size, LIST.length);
  assert.ok(NCU_EQUIP.every(k => EQUIP[k]));
  for (const d of Object.values(SPLIT).flat()) for (const s of d.slots) assert.ok(LIST.some(e => e.pat === s), s);
});

test('傷害：啞鈴算兩支、輔助引體扣掉輔助重量', () => {
  assert.equal(C.damage(set('bench', 60, 8)), 480);
  assert.equal(C.damage(set('dbbench', 20, 10)), 400);
  assert.equal(C.damage(set('asspull', 25, 10), 65), 400);
  assert.equal(C.damage(set('asspull', 90, 10), 65), 0);
});

test('經驗值：每週前 10 組滿分、11~20 組一半、再多沒有', () => {
  const xp = n => C.progress(st({ sessions: [ses(0, times(n, () => set('flym')))] })).xp.chest;
  assert.equal(xp(10), 100); assert.equal(xp(20), 150); assert.equal(xp(40), 150);
  assert.equal(C.progress(st({ sessions: [ses(0, times(40, () => set('flym'))), ses(7, [set('flym')])] })).xp.chest, 160, '換週重新計算');
  assert.equal(C.progress(st({ sessions: [ses(0, [set('flym')], { quiet: true })] })).xp.chest, 12, '離峰加 20%');
});

test('角色：只練胸就只有胸變大，體脂不影響', () => {
  const s = st({ sessions: times(6, (_, i) => ses(i * 7, times(10, () => set('flym')))), inbody: [{ date: '2026-12-01', kg: 70, smm: 32, pbf: 20 }] });
  const b = C.body(s);
  assert.ok(b.chest > b.legs + .2); assert.ok(Object.values(b).every(v => v >= 0 && v <= 1));
  s.inbody[0].pbf = 35; assert.deepEqual(C.body(s), b);
  Object.assign(s.inbody[0], { arm: 120, trunk: 100, leg: 80 }); const c = C.body(s);
  assert.ok(c.arms > c.legs + .3, 'InBody 部位發達率逐部位對應');
});

test('魔王血量 = 最近 4 個有練的週平均 ×1.05，停練不懲罰', () => {
  const v = times(10, () => set('bench', 50, 10)), wk = C.monday(MON + 28 * C.DAY);
  const b = C.boss(st({ sessions: [ses(0, v), ses(7, v)] }), wk);
  assert.equal(b.hp, 5300); assert.equal(b.left, 5300);
  assert.equal(C.boss(st(), wk).hp, 3000);
  assert.equal(C.boss(st({ sessions: [ses(0, times(8, () => set('bench', 50, 10)))] }), C.monday(MON)).left, 0);
});

test('任務與松果：弱點部位、達標天數', () => {
  const s = st({ sessions: [ses(0, times(6, () => set('flym'))), ses(2, times(6, () => set('legext')))] });
  const q = C.quests(s, C.monday(MON));
  assert.deepEqual(q.map(x => x.done), [true, true, false]);
  s.food = Object.fromEntries(['2026-12-14', '2026-12-15', '2026-12-16'].map(d => [d, { goal: 100, items: [{ name: 'x', p: 100 }] }]));
  assert.equal(C.week(s, C.monday(MON)).protein, 3);
  assert.equal(C.cones(s, MON + 3 * C.DAY), 5, '3 個任務 + 打贏魔王 2 顆');
});

test('課表：只用這間健身房有的器材，而且塞得進時間', () => {
  for (const days of [1, 2, 3, 4, 5, 6]) for (const goal of Object.keys(C.GOALS)) for (const minutes of [30, 45, 60, 90]) for (const busy of [false, true]) for (const exp of [0, 1]) {
    const s = st({ days, goal, minutes, exp });
    for (let i = 0; i < SPLIT[days].length; i++) {
      const p = C.plan(s, i, { busy });
      assert.ok(p.items.length >= 2, `${days} ${goal} ${minutes}`);
      assert.ok(p.mins <= minutes, `${p.name} ${p.mins} > ${minutes}`);
      assert.ok(p.items.every(x => NCU_EQUIP.includes(EX[x.ex].equip) && x.sets >= 1 && x.lo <= x.hi));
      assert.equal(new Set(p.items.map(x => x.ex)).size, p.items.length, '同一天不重複');
    }
  }
  assert.ok(C.plan(st({ exp: 1 }), 0, { busy: true }).items.slice(0, 5).every(x => ['db', 'mat', 'bar'].includes(EX[x.ex].equip) || !LIST.some(e => e.pat === EX[x.ex].pat && ['db', 'mat', 'bar'].includes(e.equip))), '人多版先用不必排隊的器材');
  assert.equal(C.plan(st({ focus: 'chest' }), 0).items.find(x => EX[x.ex].main === 'chest').sets, 4);
});

test('考試週模式：30 分鐘內、魔王血量減半', () => {
  assert.ok(C.examOn(st(), '考試週') && !C.examOn(st(), '學期') && !C.examOn(st({ exam: 'off' }), '考試週') && C.examOn(st({ exam: 'on' })));
  for (const days of [2, 3, 4, 5, 6]) for (let i = 0; i < days; i++) { const p = C.plan(st({ days }), i, { exam: true }); assert.ok(p.mins <= 30 && p.items.length >= 3, `${days}-${i} ${p.mins}`); }
  const wk = C.monday(MON); assert.equal(C.boss(st({ easy: { [wk]: 1 } }), wk).hp, C.boss(st(), wk).hp / 2);
});

test('有人回報排隊的器材，課表會避開', () => {
  const equips = o => C.plan(st(), 0, o).items.map(x => EX[x.ex].equip);
  assert.ok(equips({}).includes('lat')); assert.ok(!equips({ avoid: ['lat'] }).includes('lat'));
});

test('停滯提醒：三週沒進步才算，有進步或剛開始不算', () => {
  const now = MON + 35 * C.DAY, at = (...kgs) => st({ sessions: kgs.map((kg, i) => ses(i * 7, [set('bench', kg, 8)])) });
  assert.deepEqual(C.stalls(at(50, 60, 60, 60, 57.5), now), ['bench']);
  assert.deepEqual(C.stalls(at(50, 60, 60, 62.5, 60), now), []);
  assert.deepEqual(C.stalls(at(50, 50), now), []);
  assert.deepEqual(C.stalls({ ...at(50, 60, 60, 60, 57.5), eased: { bench: now - 7 * C.DAY } }, now), [], '剛處理過就先不吵');
  const u = C.unstick(at(50, 60, 60, 60, 60), 'bench'); assert.equal(u.kg, 55); assert.equal(u.swap.main, 'chest');
  assert.equal(C.unstick(st({ sessions: [ses(0, [set('asspull', 30)])] }), 'asspull').kg, 35, '輔助引體是加輔助');
});

test('課表：讀得懂中大節次，時間和教室不會誤判', () => {
  assert.deepEqual(C.parseClasses('一234 三56'), { 1: '234', 3: '56' });
  assert.deepEqual(C.parseClasses('二3,二4,四2 / E6-A204、五Z5a'), { 2: '34', 4: '2', 5: 'Z5A' });
  assert.deepEqual(C.parseClasses('四 ２３４/S4-209'), { 4: '234' });
  assert.deepEqual(C.parseClasses('星期一 9:00-12:00，第三節'), {});
  assert.equal(C.CLASS_START['1'], 480); assert.equal(C.CLASS_START.Z, 720); assert.equal(C.CLASS_START.A, 1080);
});

test('空堂：避開上課、寒假整天都空、沒資料不亂猜', () => {
  const curve = Array.from({ length: 73 }, (_, i) => [540 + i * 10, i < 36 ? 10 + i : 60 - i / 2]), now = +new Date('2027-03-01T08:00');
  const days = [{ date: '2027-03-02', type: '學期', curve }, { date: '2027-03-03', type: '寒假', curve }, { date: '2027-03-04', type: '學期', curve: [] }, { date: '2027-03-05', type: '閉館', curve }];
  const f = C.freeSlots(st({ classes: { 2: '1234', 3: '123456789ABC', 4: '9' } }), days, null, now), by = Object.fromEntries(f.map(x => [x.date, x]));
  assert.equal(by['2027-03-02'].from >= 12 * 60, true, '上午有課，不會排在上午'); assert.equal(by['2027-03-03'].from, 540); assert.equal(by['2027-03-04'].avg, null); assert.ok(!by['2027-03-05']);
  assert.equal(f[0].date, '2027-03-03'); assert.equal(f.at(-1).date, '2027-03-04');
  assert.equal(C.freeSlots(st({ classes: { 2: '23456789ABC' } }), days.slice(0, 1), null, now).length, 0, '整天滿堂');
});

test('隊伍魔王：比出席，每人最多算 3 天，隔週看得到上週結果，一個人不算', () => {
  const wk = '2026-12-14', m = (now, prev = 0, w = wk) => ({ name: 'a', level: 1, wk: w, now, prev });
  assert.equal(C.lastWeek('2026-12-21'), wk);
  assert.deepEqual(C.teamBoss({ a: m(1), b: m(7), c: m(0) }, wk), { kind: C.teamBoss({}, wk).kind, hp: 6, left: 2, win: false });
  assert.ok(C.teamBoss({ a: m(3), b: m(1) }, wk).win); assert.ok(!C.teamBoss({ a: m(3) }, wk).win);
  assert.ok(C.teamBoss({ a: m(0, 3, '2026-12-21'), b: m(1) }, wk).win, '隊友已經換到下一週，上週的出席還算');
  assert.equal(C.teamBoss({ a: m(3, 3, '2026-11-30') }, wk).left, 2, '太久以前的不算');
});

test('名片：看不出體重、InBody、重量、飲食', () => {
  const now = MON + 8 * C.DAY, base = { name: '小栗', sessions: [ses(0, times(3, () => set('bench', 87.5))), ses(7, times(10, () => set('bench', 92.5)), { name: '全身 A', end: MON + 7 * C.DAY + 50 * 6e4 })] };
  const a = C.card(st(base), now), b = C.card(st({ ...base, inbody: [{ date: '2026-12-01', kg: 73, smm: 34, pbf: 21, arm: 120 }], food: { '2026-12-21': { goal: 100, items: [{ name: '雞胸', p: 23 }] } } }), now);
  assert.deepEqual(a, b); assert.ok(!/87|92|kg|雞/.test(JSON.stringify({ ...a, didAt: 0 })));
  assert.equal(a.days, 1); assert.equal(a.prev, 1); assert.equal(a.wk, '2026-12-21'); assert.equal(a.did, '全身 A，10 組，50 分鐘，胸、肩、手臂升級');
  const r = C.readCard({ ...a, name: '小栗', cheers: ['x'] }); assert.equal(r.grow.chest, +a.grow.split(',')[0] / 100); assert.equal(C.card(st()).did, '');
  const bad = C.readCard({ name: {}, grow: '1e9,-5,NaN', level: 'x', didAt: Infinity, cheers: 7 });
  assert.ok(Object.values(bad.grow).every(v => v >= 0 && v <= 1)); assert.equal(bad.level, 0); assert.deepEqual(bad.cheers, []);
});

test('現場回報：看最新的一則，30 分鐘失效', () => {
  const now = MON, r = (equip, m, busy = true) => ({ equip, busy, at: now - m * 6e4 });
  assert.deepEqual(C.queues([r('rack', 10), r('lat', 5), r('lat', 2, false), r('cable', 31), r('nope', 1)], now).map(x => x.equip), ['rack']);
  assert.equal(C.ago(now - 5 * 6e4, now), '5 分鐘前'); assert.equal(C.ago(now - 3 * C.DAY, now), '12/11');
});

test('換動作：同部位、這裡有的器材、不同器材排前面', () => {
  const s = C.swaps(st(), 'bench');
  assert.ok(s.length && s.every(e => e.main === 'chest' && NCU_EQUIP.includes(e.equip) && e.id !== 'bench'));
  assert.notEqual(s[0].equip, 'rack'); assert.equal(s[0].pat, 'push');
});

test('建議重量：到頂才加，輔助引體是減輔助', () => {
  const s = (ex, ...reps) => C.suggest(st({ sessions: [ses(0, reps.map(r => set(ex, 40, r)))] }), ex);
  assert.equal(s('bench', 12, 12, 12).kg, 42.5);
  assert.equal(s('bench', 12, 12, 9).kg, 40);
  assert.equal(s('asspull', 12, 12).kg, 35);
  assert.equal(C.suggest(st(), 'bench').last.length, 0);
});

test('進步曲線：每天取最好的一組', () => {
  const s = st({ sessions: [ses(0, [set('bench', 40, 10), set('bench', 50, 6)]), ses(7, [set('bench', 50, 9)])] });
  assert.deepEqual(C.history(s, 'bench').map(x => x.v), [60, 65]); assert.deepEqual(C.lifts(s), ['bench']);
});

test('人潮預測：現在比平常多，差距隨時間縮小', () => {
  const curve = [[540, 10], [600, 20], [1200, 20], [1260, 5]];
  assert.equal(C.typical(curve, 570), 15); assert.equal(C.typical(curve, 100), null);
  assert.equal(C.forecast(curve, 40, 600, 600), 40);
  assert.equal(C.forecast(curve, 40, 600, 660), 30);
  assert.equal(C.forecast(curve, null, 600, 660), 20);
  assert.equal(C.quietest(curve, null, 600, 600).to, 1260);
  assert.equal(C.quietest(null, 3, 600, 600), null);
});

test('讀試算表：數字、N/A、格式變了', () => {
  assert.equal(C.parseSheet('SPA池,N/A\r\n重訓室,49'), 49);
  assert.equal(C.parseSheet('SPA池,2\r\n重訓室,N/A'), null);
  assert.throws(() => C.parseSheet('<html>'));
});

test('飲食：蛋白質目標、熱量不低於基礎代謝', () => {
  const s = st({ inbody: [{ date: '2026-12-01', kg: 70, smm: 32, pbf: 20, bmr: 1600 }], goal: 'cut' });
  assert.equal(C.proteinGoal(s), 110); assert.equal(C.proteinGoal(st()), null);
  assert.ok(C.energy(s).range[0] >= 1600); assert.equal(C.energy(st()), null);
  assert.ok(C.combo(45).length && !C.combo(2).length);
});

test('備份：匯出再匯入不變，壞資料會被擋掉', () => {
  const s = st({ name: '阿松', sessions: [ses(0, [set('bench')])], inbody: [{ date: '2026-12-01', kg: 70, smm: 32, pbf: 20, bmr: null }] });
  const r = C.readBackup(JSON.stringify(s));
  assert.deepEqual(r.sessions[0].sets, s.sessions[0].sets); assert.equal(r.inbody[0].kg, 70);
  assert.throws(() => C.readBackup('{"v":9}')); assert.throws(() => C.readBackup('oops'));
  s.sessions[0].sets.push(set('no-such'), set('bench', 'NaN', -5));
  assert.equal(C.readBackup(JSON.stringify(s)).sessions[0].sets.length, 1);
});

test('給 AI 的文字包含問題與近況', () => {
  const t = C.aiPrompt(st({ sessions: [ses(0, [set('bench')])] }), '怎麼練？', 45);
  assert.match(t, /怎麼練/); assert.match(t, /現在 45 人/); assert.match(t, /槓鈴臥推 40kg×10/);
});

test('Firebase 設定：沒開通是 null，開通就要三個欄位都有', async () => {
  const { FIREBASE } = await import('../docs/js/config.js');
  if (FIREBASE) for (const k of ['apiKey', 'authDomain', 'projectId']) assert.ok(FIREBASE[k], `config.js 少了 ${k}`);
});
