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
      const p = C.plan(s, i, busy);
      assert.ok(p.items.length >= 2, `${days} ${goal} ${minutes}`);
      assert.ok(p.mins <= minutes, `${p.name} ${p.mins} > ${minutes}`);
      assert.ok(p.items.every(x => NCU_EQUIP.includes(EX[x.ex].equip) && x.sets >= 1 && x.lo <= x.hi));
      assert.equal(new Set(p.items.map(x => x.ex)).size, p.items.length, '同一天不重複');
    }
  }
  assert.ok(C.plan(st({ exp: 1 }), 0, true).items.slice(0, 5).every(x => ['db', 'mat', 'bar'].includes(EX[x.ex].equip) || !LIST.some(e => e.pat === EX[x.ex].pat && ['db', 'mat', 'bar'].includes(e.equip))), '人多版先用不必排隊的器材');
  assert.equal(C.plan(st({ focus: 'chest' }), 0).items.find(x => EX[x.ex].main === 'chest').sets, 4);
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
