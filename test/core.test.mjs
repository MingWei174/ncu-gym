// 跑法：node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../docs/js/core.js';
import { EX, LIST, MIX, SPLIT, EQUIP, NCU_EQUIP, MUSCLES } from '../docs/js/data.js';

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

test('每個動作都有果果示範和三句要領', async () => {
  const D = await import('../docs/js/demo.js');
  for (const e of LIST) assert.equal(D.cuesOf(e.id)?.length, 3, `${e.name} 在 demo.js 沒有示範或要領`);
});

test('想練哪裡：每一份都排得出來，只用這間有的器材，時間不超過', () => {
  for (const [k, m] of Object.entries(MIX)) for (const [ids] of m.slots) for (const id of ids.split(' ')) assert.ok(EX[id], `${k} 的 ${id}`);
  for (const [equip, exp] of [[NCU_EQUIP, 0], [NCU_EQUIP, 1], [Object.keys(EQUIP), 1], [['db', 'mat'], 0]]) for (const k in MIX) {
    const s = st({ exp, minutes: 60 }); s.gyms.ncu.equip = equip; const p = C.mix(s, k), ids = p.items.map(x => x.ex);
    assert.ok(ids.length >= 2, `${k} 只排到 ${ids}`); assert.equal(new Set(ids).size, ids.length); assert.equal(p.index, null); assert.ok(p.mins <= 60, `${k} ${p.mins} 分`);
    assert.ok(ids.every(id => (MIX[k].only || equip).includes(EX[id].equip)), `${k} 用到沒有的器材：${ids}`);
  }
  const s = st({ exp: 1, minutes: 60 }), first = (k, o) => C.mix(s, k, o).items[0].ex; s.gyms.ncu.equip = Object.keys(EQUIP);
  assert.equal(first('chest'), 'incsmith'); assert.notEqual(first('chest', { avoid: ['smith'] }), 'incsmith', '有人在排隊就換下一個');
  assert.ok(C.mix(s, 'legs', { exam: true }).mins <= 30, '考試週縮成 30 分鐘');
});

test('觀念：每則都有原片，課表和動作都找得到對應的那一則', async () => {
  const { TIPS, TIP, TITLE, KINDS, OF, findTip, tipFor, today } = await import('../docs/js/tips.js');
  assert.equal(new Set(TIPS.map(t => t.id)).size, TIPS.length);
  for (const t of TIPS) { assert.ok(KINDS[t.kind] && t.lead && t.points.length > 1 && t.from.length, t.id); for (const v of t.from) assert.ok(TITLE[v], `${t.id} 的影片 ${v}`); }
  assert.deepEqual(Object.keys(OF), Object.keys(MIX)); assert.ok(Object.values(OF).every(k => TIP[k]));
  for (const e of LIST) if (e.pat !== 'calf') assert.ok(tipFor(e), e.name);
  assert.equal(findTip('有氧會不會掉肌肉').id, 'cardio', '先講到的主題優先'); assert.equal(findTip('推薦一部電影'), undefined);
  assert.notEqual(today(MON).id, today(MON + C.DAY).id);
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
  // 整張表格：有節次欄、只有時間、看不出是課表
  assert.deepEqual(C.gridClasses([['節次', '時間', '星期一', '星期二', '星期三', '星期四', '星期五'], ['2', '09:00~09:50', '資料庫', '', '微積分', '\u00a0', ''], ['Z', '12:00~12:50', '', '', '微積分', '', ''], ['A', '18:00~18:50', '', '', '', '', '統計']]), { 1: '2', 3: '2Z', 5: 'A' });
  assert.deepEqual(C.gridClasses([['課表'], ['Time', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'], ['08:00 - 08:50', 'PE', '', '', '', '']]), { 1: '1' });
  assert.deepEqual(C.gridClasses([['', '一', '二', '三', '四', '五', '六', '日'], ['第 3 節', '', '', '', '', '', '', 'X']]), { 0: '3' });
  assert.deepEqual(C.gridClasses([['課名', '時間'], ['微積分', '一234']]), {});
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

test('自訂課表：刪掉的動作會略過，次數照目標', () => {
  assert.deepEqual(C.fromTpl(st(), { items: [{ ex: 'bench', sets: 4 }, { ex: 'c_gone', sets: 3 }] }), [{ ex: 'bench', sets: 4, lo: 8, hi: 12, rest: 90 }]);
});

test('跟上次的自己比：同一份課表、同一個時間點', () => {
  const at = (min, kg) => ({ ...set('bench', kg, 10), t: MON + min * 6e4 }), old = ses(0, [at(5, 40), at(10, 40), at(40, 40)], { name: '全身 A', end: MON + 36e5 });
  const go = MON + 7 * C.DAY, active = { start: go, name: '全身 A', sets: [{ ...set('bench', 50, 10), t: go + 5 * 6e4 }], items: [] };
  const g = C.ghost(st({ sessions: [old], active }), go + 12 * 6e4);
  assert.equal(g.mine, 500); assert.equal(g.his, 800, '12 分鐘時上次做了兩組'); assert.equal(g.total, 1200);
  assert.equal(C.ghost(st({ sessions: [old], active: { ...active, name: '全身 B' } }), go), null, '不同課表不比');
  assert.equal(C.ghost(st({ sessions: [ses(0, [{ ...set('bench'), t: null }], { name: '全身 A' })], active }), go), null, '補記的沒有時間，不比');
});

test('用說的記一組：國字、阿拉伯數字、磅、聽不懂', () => {
  const say = (t, kg, reps) => assert.deepEqual(C.parseSet(t), { kg, reps }, t);
  say('60公斤8下', 60, 8); say('六十公斤八下', 60, 8); say('二十二點五公斤 十下', 22.5, 10); say('兩百公斤五下', 200, 5); say('一百二十公斤三下', 120, 3); say('一百二公斤三下', 120, 3); say('一百零五公斤三下', 105, 3);
  say('22公斤半12下', 22.5, 12); say('8下 60公斤', 60, 8); say('十二下', null, 12); say('45秒', null, 45); say('100磅十下', 45.5, 10); say('60x8', 60, 8); say('80kg 5次', 80, 5); say('六零公斤八下', 60, 8);
  for (const t of ['今天天氣很好', '', '零下', '9999公斤1下']) assert.equal(C.parseSet(t), null, t);
});

test('跟練時間軸：準備、開始、換下一個、結束', () => {
  const s = [{ ready: 5, len: 30 }, { ready: 20, len: 34 }], at = t => { const x = C.guideAt(s, t); return [x.i, x.mode, x.t]; };
  assert.deepEqual(at(0), [0, 'ready', 0]); assert.deepEqual(at(5), [0, 'go', 0]); assert.deepEqual(at(35), [1, 'ready', 0]); assert.deepEqual(at(60), [1, 'go', 5]); assert.equal(at(89)[1], 'done');
});

test('週報：跟上週比、抓出新紀錄、建議從最少的部位開始', () => {
  const now = MON + 10 * C.DAY, s = st({ sessions: [ses(0, times(6, () => set('bench', 50, 10)), { end: MON + 36e5 }), ses(7, times(12, () => set('bench', 60, 10)), { end: MON + 7 * C.DAY + 27e5 })], inbody: [{ date: '2026-12-01', kg: 65 }] });
  s.food = { '2026-12-22': { goal: 105, items: [{ name: 'a', p: 110, k: 1800 }] }, '2026-12-23': { goal: 105, items: [{ name: '舊紀錄', p: 50 }] } };
  const r = C.report(s, 'week', now);
  assert.deepEqual([r.total, r.old.total, r.visits, r.minutes, r.volume, r.kcal, r.protein], [12, 6, 1, 45, 7200, 1800, 1]);
  assert.equal(r.prs[0].id, 'bench'); assert.ok(Math.abs(r.prs[0].up - .2) < .001);
  const say = C.advice(s, r, 'week').join('');
  assert.match(say, /20%/); assert.match(say, /腿只有 0 組/);
  assert.equal(C.report(s, 'last', now).total, 6); assert.equal(C.report(s, 'month', now).total, 18);
  assert.match(C.advice(st(), C.report(st(), 'week', now), 'week')[0], /還沒有紀錄/);
});

test('營養：目標加起來等於總熱量、舊紀錄照樣能算', () => {
  const s = st({ goal: 'cut', inbody: [{ date: '2026-12-01', kg: 70, bmr: 1600 }] }), m = C.macros(s);
  assert.ok(m.k >= 1600, '不會建議低於基礎代謝'); assert.ok(Math.abs(m.p * 4 + m.f * 9 + m.c * 4 - m.k) < 30); assert.ok(m.f * 9 / m.k > .2 && m.f * 9 / m.k < .3);
  assert.equal(C.macros(st()), null, '沒量 InBody 就不猜');
  assert.deepEqual(C.intake([{ p: 7 }, { p: 3.6, k: 100.4, f: 1, c: 2 }]), { k: 100, p: 11, f: 1, c: 2 });
});

test('找食物：俗名也找得到，完全一樣的排前面', async () => {
  const { readFileSync } = await import('node:fs'), F = JSON.parse(readFileSync(new URL('../docs/foods.json', import.meta.url)));
  assert.ok(F.length > 1500 && F.every(f => f.length === 7 && f.slice(3).every(x => x >= 0 && x <= 1000)));
  assert.equal(C.findFood(F, '豆漿')[0][0], '豆漿'); assert.match(C.findFood(F, '香蕉')[0][1], /香蕉/); assert.equal(C.findFood(F, '吐司')[0][0], '土司'); assert.match(C.findFood(F, '雞胸')[0].join(), /雞胸/);
  assert.deepEqual(C.findFood(F, '  '), []); assert.deepEqual(C.findFood(F, '沒有這種東西'), []);
  const s = st({ food: { '2026-12-20': { items: [{ name: '御飯糰', p: 6, k: 210, code: '4710088412345' }, { name: '蛋', p: 7, k: 74 }] }, '2026-12-21': { items: [{ name: '蛋', p: 7, k: 74 }, { name: '舊的', p: 5 }] } } });
  assert.deepEqual(C.eaten(s).map(i => i.name), ['蛋', '御飯糰']); assert.equal(C.eaten(s, '4710088412345').name, '御飯糰');
});

test('外面來的營養資料：缺欄位、亂填、太大都擋掉', () => {
  assert.deepEqual(C.readProduct({ product: { product_name: '豆漿', nutriments: { 'energy-kcal_100g': 35, proteins_100g: '3.6', fat_100g: 1.9 } } }), { name: '豆漿', per: [35, 3.6, 1.9, 0] });
  for (const d of [null, {}, { product: { nutriments: {} } }, { product: { product_name: 'x', nutriments: { 'energy-kcal_100g': 99999, proteins_100g: 1 } } }]) assert.equal(C.readProduct(d), null);
  assert.deepEqual(C.readMeal('[{"name":"滷雞腿","grams":120,"kcal":240,"protein":25,"fat":15,"carbs":2},{"name":"","kcal":1,"protein":1},{"name":"壞的","kcal":"abc","protein":1},{"name":"負的","kcal":-5,"protein":1}]'), [{ name: '滷雞腿', g: 120, k: 240, p: 25, f: 15, c: 2 }]);
  assert.throws(() => C.readMeal('不是 JSON'));
});

test('條碼：模糊、雜訊、陰影都讀得出來，亂的不會讀出假號碼', () => {
  const A = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  const flip = s => [...s].map(b => 1 - b).join(''), back = s => [...s].reverse().join('');
  const bits = c => '101' + [...c.slice(1, 7)].map((d, i) => (P[c[0]][i] === 'L' ? A[d] : back(flip(A[d])))).join('') + '01010' + [...c.slice(7)].map(d => flip(A[d])).join('') + '101';
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const shot = (c, unit, blur, noise, left = 40) => { const b = bits(c), W = Math.round(left * 2 + 95 * unit), raw = times(W * 4, (_, i) => { const k = Math.floor((i / 4 - left) / unit); return b[k] === '1' ? 40 : 205; }); return times(W, (_, i) => { let s = 0, n = 0; for (let k = -Math.ceil(blur * 8); k <= blur * 8; k++) { const w = Math.exp(-(k * k) / (2 * (blur * 4) ** 2)); s += (raw[Math.min(raw.length - 1, Math.max(0, i * 4 + k))]) * w; n += w; } return s / n * (.6 + .5 * i / W) + (rnd() - .5) * noise; }); };
  const codes = ['4710088412348', '4902430735063', '9789573317241', '0012345678905', '8801043012348'].map(c => { const s = [...c.slice(0, 12)].reduce((a, d, i) => a + d * (i % 2 ? 3 : 1), 0); return c.slice(0, 12) + (10 - s % 10) % 10; });
  for (const c of codes) for (const [u, b, n] of [[4, .5, 10], [3, .8, 16], [2.3, .7, 8], [6.4, 1.6, 20]]) { assert.ok(C.eanOk(c)); assert.equal(C.ean(shot(c, u, b, n)), c, `${c} 每格 ${u}px`); }
  assert.equal(times(400, () => C.ean(times(640, () => rnd() * 255))).filter(Boolean).length, 0);
  assert.equal(C.eanOk('4710088412340'), false);
});

test('松鼠鎮：一天一個部位蓋一棟，組數越多越高，刪掉紀錄就拆掉', () => {
  const s = C.settle(st({ sessions: [ses(0, [set('bench'), set('squat'), set('squat'), set('squat'), set('squat')]), ses(1, times(8, () => set('bench')))] }));
  const list = C.town(s), of = p => list.filter(b => b.part === p).map(b => b.lv);
  assert.deepEqual(of('chest').sort(), [1, 3]); assert.deepEqual(of('legs'), [2]);
  assert.equal(new Set(list.map(b => b.at)).size, 3); assert.ok(list.every(b => b.at < 3), '蓋在最近的空地');
  s.sessions.pop(); C.settle(s); assert.equal(C.town(s).length, 2); assert.equal(Object.keys(s.town.at).length, 2);
});

test('松鼠鎮：同部位同等級才能合成，可以拆開，刪掉其中一天也不會壞', () => {
  const s = C.settle(st({ sessions: times(4, (_, i) => ses(i, [set('bench')])).concat(ses(5, [set('squat')])) }));
  const [a, b, c, d] = C.town(s).filter(x => x.part === 'chest').map(x => x.k), leg = C.town(s).find(x => x.part === 'legs').k;
  assert.equal(C.merge(s, a, leg), false); assert.equal(C.merge(s, a, a), false);
  assert.ok(C.merge(s, a, b)); assert.equal(C.merge(s, a, c), false, '2 級不能跟 1 級合');
  assert.ok(C.merge(s, c, d)); assert.ok(C.merge(s, c, a));
  let one = C.town(s).filter(x => x.part === 'chest'); assert.deepEqual([one.length, one[0].lv, one[0].from.length], [1, 3, 4]);
  const back = C.readBackup(JSON.stringify(s)); assert.deepEqual(back.town, s.town);
  s.sessions = s.sessions.filter(x => C.ymd(x.start) !== c.split('|')[0]); C.settle(s);
  one = C.town(s).filter(x => x.part === 'chest'); assert.equal(one.reduce((n, x) => n + x.from.length, 0), 3); assert.ok(one.every(x => Number.isInteger(x.at)));
  C.split(s, one[0].k); assert.equal(C.town(s).filter(x => x.part === 'chest').length, 3);
  assert.equal(C.mergeAll(s), 1); s.town.into = { [a]: b, [b]: a }; C.town(s);   // 繞圈的壞資料不會當機
});

test('松鼠鎮：蛋白質吃夠長一棵樹，之後目標變高也留著；搬家會交換', () => {
  const day = C.ymd(), s = st({ inbody: [{ date: '2026-12-01', kg: 60 }], food: { [day]: { items: [{ name: '雞胸', p: 100 }] } }, sessions: [ses(1, [set('bench')])] });
  C.settle(s); assert.deepEqual(C.town(s).map(b => b.part).sort(), ['chest', 'tree']);
  s.inbody.push({ date: '2026-12-20', kg: 90 }); C.settle(s); assert.equal(C.town(s).length, 2);
  const [x, y] = C.town(s), was = [x.at, y.at]; C.move(s, x.k, y.at); assert.deepEqual([s.town.at[x.k], s.town.at[y.k]], [was[1], was[0]]);
  s.food[day].items = []; C.settle(s); assert.equal(C.town(s).length, 1);
});

test('隨手記：三小時內算同一次，隔太久或跨天就另外開', () => {
  const s = st(), t0 = +new Date('2026-12-23T18:00'), x = { ex: 'bench', kg: 40, reps: 8 };
  C.jot(s, x, 12, true, t0); C.jot(s, x, null, false, t0 + 36e5); assert.equal(s.sessions.length, 1); assert.deepEqual([s.sessions[0].sets.length, s.sessions[0].crowd, s.sessions[0].quiet], [2, 12, true]);
  C.jot(s, x, null, false, t0 + 6 * 36e5 - 1); assert.equal(s.sessions.length, 2); C.jot(s, x, null, false, t0 + 6 * 36e5 + 1); assert.equal(s.sessions.length, 3);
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
  const me = st({ inbody: [{ date: '2026-12-01', kg: 71.3, smm: 33, pbf: 18 }] }), out = C.aiFacts(me, 45, false);
  assert.match(C.aiPrompt(me, '？', 45), /71\.3/); assert.doesNotMatch(out, /InBody|71\.3/); assert.match(out, /目標/);   // 直接送 Gemini 的不能有 InBody
});

test('Firebase 設定：沒開通是 null，開通就要三個欄位都有', async () => {
  const { FIREBASE } = await import('../docs/js/config.js');
  if (FIREBASE) for (const k of ['apiKey', 'authDomain', 'projectId']) assert.ok(FIREBASE[k], `config.js 少了 ${k}`);
});
