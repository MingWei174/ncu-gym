// 七宗罪 × 七美德：十四條線各自數什麼、稱號、鑽石
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../docs/js/core.js';
import '../docs/js/cast.js';
import { GEM7, OATHS, SEVEN, SINS, STEP, VOWS } from '../docs/js/seven.js';
import * as R from '../docs/js/rewards.js';
import { titleOf } from '../docs/js/titles.js';

const NOW = +new Date('2026-12-27T21:30'), day = n => C.ymd(NOW - n * C.DAY), times = (n, f) => Array.from({ length: n }, (_, i) => f(i)), st = (more = {}) => ({ ...C.fresh(), ...more });
const set = (ex, kg = 40, more = {}) => ({ ex, kg, reps: 10, rest: null, t: null, ...more }), ses = (d, sets, h = 14) => ({ start: +new Date(`${d}T${h}:00`), end: +new Date(`${d}T${h}:50`), gym: 'ncu', plan: null, name: '自由訓練', crowd: null, quiet: false, sets });
const f = s => R.rewards(s, NOW).f.seven, body = [{ date: day(300), kg: 60, smm: null, pbf: null, bmr: null }];

test('十四條線：一邊七條，七階越來越高，兩邊給的鑽石一樣多', () => {
  assert.deepEqual([SINS.length, VOWS.length, STEP.length, GEM7.length], [7, 7, 7, 7]); for (const s of SEVEN) { assert.equal(s.goals.length, 7, s.name); assert.ok(s.goals.every((g, i) => !i || g > s.goals[i - 1]), s.name); assert.ok(s.line && s.how && s.unit && s.t4 && s.t7 && s.art, s.name); }
  const r = R.rewards(st(), NOW); for (const s of SEVEN) { const x = r.feats.find(x => x.id === s.id); assert.deepEqual([x.n, x.lv, x.gems.length, x.dog, x.mark], [0, 0, 7, undefined, undefined], s.name); } assert.equal(new Set(OATHS.map(t => t[1])).size, 31); for (const t of OATHS) assert.ok(titleOf(t[0]).gem > 0 && titleOf(t[0]).how, t[0]);
});

test('七宗罪數的東西', () => {
  assert.equal(f(st({ inbody: body, sessions: [ses(day(3), [set('bench', 60), set('bench', 59.5), set('squat', 80)])] })).s7prid, 2, '不輕於自己的體重'); assert.equal(f(st({ sessions: [ses(day(3), [set('bench', 200)])] })).s7prid, 0, '沒量過體重就不算');
  assert.equal(f(st({ sessions: [ses(day(3), times(20, () => set('bench'))), ses(day(1), times(19, () => set('bench')))] })).s7gree, 1);
  assert.equal(f(st({ sessions: [ses(day(5), [set('bench', 40, { rir: 0 }), set('bench', 40, { rir: 2 })]), ses(day(2), [set('bench', 45)])] })).s7wrat, 2, '一次力竭、一次破紀錄');
  assert.equal(f(st({ sessions: [ses(day(4), [set('bench')], 17), ses(day(3), [set('bench')], 20), ses(day(2), [set('bench')], 21), { ...ses(day(1), [set('bench')], 18), end: null }] })).s7envy, 2, '補記的沒有時間，不算');
  const lazy = st({ diary: { [day(1)]: { mood: 3, text: '休息' }, [day(2)]: { mood: 3, text: '有練' } }, sessions: [ses(day(2), times(6, () => set('bench'))), ses(day(4), times(7, () => set('bench')))] }); assert.equal(f(lazy).s7slot, 2, '休息日的日記一次、六組以內一次'); lazy.active = { ...ses(day(0), [set('bench')]), end: null }; assert.equal(f(lazy).s7slot, 2, '還在練的不算短，數字才不會練著練著變少');
  assert.equal(f(st({ sessions: [ses(day(3), [set('bench'), set('squat'), set('bench')])] })).s7lust, 2); const fed = () => ({ goal: 50, items: [{ name: '雞胸', p: 200, k: 900 }] }); assert.equal(f(st({ inbody: body, sessions: [ses(day(3), [set('bench')])], food: { [day(3)]: fed(), [day(2)]: fed() } })).s7glut, 1, '有練又吃夠的那天');
});

test('七美德數的東西', () => {
  assert.equal(f(st({ sessions: [ses(day(4), [set('bench', 40), set('bench', 60)]), ses(day(2), [set('bench', 60), set('squat', 40)]), ses(day(1), [set('bench', 60), set('bench', 57.5)])] })).v7humb, 1, '輕一成以上才算');
  assert.equal(f(st({ paired: { [day(1)]: 1, [day(3)]: 1 }, visits: { [day(1)]: 1 }, wins: { [day(20)]: 1 }, world: { [day(20)]: 2, [day(13)]: 0 } })).v7char, 5); assert.equal(f(st({ sessions: [ses(day(2), [set('bench', 40, { rest: 89 }), set('bench', 40, { rest: 90 }), set('bench')])] })).v7pati, 1);
  assert.equal(f(st({ sessions: [ses(day(9), [set('bench')]), ses(day(8), [set('bench')]), ses(day(6), [set('bench')]), ses(day(5), [set('squat')]), ses(day(3), [set('squat'), set('bench')])] })).v7kind, 2, '隔一天不算、第一次練的部位不算'); assert.equal(f(st({ sessions: ['2026-12-14', '2026-12-16', '2026-12-18', '2026-12-21', '2026-12-22', '2026-12-22'].map(d => ses(d, [set('bench')])) })).v7dili, 1, '一天練兩次只算一天');
  assert.equal(f(st({ food: { [day(1)]: { goal: 50, items: [{ name: '雞胸', p: 1, k: 1 }, { name: '無糖綠茶', p: 0, k: 0 }] }, [day(2)]: { goal: 50, items: [{ name: '鹹酥雞', p: 1, k: 1 }, { name: '飯', p: 0, k: 0 }] }, [day(3)]: { goal: 50, items: [{ name: '飯', p: 1, k: 1 }] } } })).v7pure, 1);
});

test('稱號和鑽石：第四階一個、第七階一個，湊齊七條再一個，多記一筆不會變少', () => {
  const s = st({ sessions: times(100, i => ses(C.ymd(+new Date('2024-01-01T12:00') + i * 7 * C.DAY), [set('bench')])).concat(times(100, i => ses(C.ymd(+new Date('2024-01-03T12:00') + i * 7 * C.DAY), [set('bench')])), times(100, i => ses(C.ymd(+new Date('2024-01-05T12:00') + i * 7 * C.DAY), [set('bench')]))) });
  const r = R.rewards(s, NOW), t = id => r.titles.find(t => t.id === id); assert.equal(r.f.seven.lv.v7dili, 7); assert.ok(t('v7dilia').got && t('v7dilib').got && !t('v7all').got && !t('x7all').got); assert.equal(t('x7all').n, r.f.seven.all); const x = r.feats.find(x => x.id === 'v7dili'); assert.ok(x.done); assert.equal(x.gems.reduce((a, n) => a + n, 0), 218, '成就的鑽石多五成');
  const n = r.f.seven; s.sessions.push(ses(day(1), [set('squat', 80), set('squat', 60, { rir: 0, rest: 120 })])); const m = R.rewards(s, NOW).f.seven; for (const q of SEVEN) assert.ok(m[q.id] >= n[q.id], q.name);
});
