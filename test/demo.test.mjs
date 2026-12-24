// 動作示範：每個動作從頭走到尾，關節都要合理。改姿勢（demo.js 的 POSES）之後跑一次：node --test test/demo.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { cuesOf, demoOf, frame, MOVES, repSec } from '../docs/js/demo.js';
import { add, angle, bend, between, BONE, dot, len, solve, sub, unit } from '../docs/js/rig.js';
import { LIST } from '../docs/js/data.js';

const walk = f => { for (const m of MOVES) for (let n = 0; n <= 60; n++) { const { p, j } = frame(m, repSec(m) * n / 60); f(m, j, p, n); } };
const gap = (a, b) => len(sub(a, b)), at = (m, n) => `${m} 第 ${n} 格`;

test('每個動作都有示範和要領', () => { for (const e of LIST) { assert.ok(demoOf(e.id), `${e.name} 沒有示範`); assert.ok(cuesOf(e.id)?.length >= 3, `${e.name} 要領不到三條`); } for (const m of MOVES) assert.ok(cuesOf(m), `${m} 沒有要領`); });
test('骨頭不會變長變短', () => walk((m, j, p, n) => { for (const i of [0, 1]) for (const [a, b, l] of [[j.S[i], j.E[i], BONE.up], [j.E[i], j.H[i], BONE.fore], [j.hip[i], j.K[i], BONE.thigh], [j.K[i], j.F[i], BONE.shank]]) assert.ok(Math.abs(gap(a, b) - l) < .001, at(m, n)); }));
test('手和腳都伸得到要去的地方', () => walk((m, j, p, n) => assert.ok(j.miss < .06, `${at(m, n)} 差 ${j.miss.toFixed(2)}`)));
test('沒有東西穿到地板下', () => walk((m, j, p, n) => { for (const i of [0, 1]) for (const [k, q, r] of [['手肘', j.E[i], .08], ['手', j.H[i], .02], ['膝蓋', j.K[i], .12], ['腳踝', j.F[i], .1]]) assert.ok(q[1] >= r, `${at(m, n)} ${k} ${q[1].toFixed(2)}`); assert.ok(j.head[1] > .5 && j.P[1] > .4, at(m, n)); }));
test('手臂不會穿過頭和身體', () => walk((m, j, p, n) => { for (const i of [0, 1]) { for (const [a, b] of [[j.S[i], j.E[i]], [j.E[i], j.H[i]]]) for (let t = .15; t <= 1; t += .05) { const q = sub(between(a, b, t), j.head); assert.ok(Math.hypot(q[0] / .72, q[1] / .6, q[2] / .6) > .95, `${at(m, n)} 手臂在頭裡`); }
  for (let t = .5; t <= 1; t += .1) { const q = between(j.E[i], j.H[i], t), u = sub(j.N, j.P), k = Math.max(0, Math.min(1, dot(sub(q, j.P), u) / dot(u, u))); assert.ok(gap(q, add(j.P, u, k)) > .3, `${at(m, n)} 前臂在身體裡`); } } }));
test('膝蓋和手肘只往該彎的方向彎，也不會折過頭', () => walk((m, j, p, n) => { for (const i of [0, 1]) {
  const elbow = angle(j.S[i], j.E[i], j.H[i]), knee = angle(j.hip[i], j.K[i], j.F[i]); assert.ok(elbow > 20 && knee > 28, `${at(m, n)} 折太緊 ${elbow.toFixed(0)} ${knee.toFixed(0)}`);
  const fwd = j.Bp.slice(8, 11), up = j.Bp.slice(4, 7), th = unit(sub(j.K[i], j.hip[i])), sh = unit(sub(j.F[i], j.K[i])), flex = Math.atan2(dot(th, fwd), -dot(th, up)), back = add(fwd.map(v => -v * Math.cos(flex)), up, -Math.sin(flex));
  assert.ok(knee > 172 || Math.abs(th[0]) > .5 || dot(sh, back) > -.12, `${at(m, n)} 膝蓋往前折`); assert.ok(flex * 57.3 > -50 && flex * 57.3 < 155, `${at(m, n)} 髖 ${(flex * 57.3).toFixed(0)} 度`);
} }));
test('兩邊對稱的動作，左右要一樣高', () => walk((m, j, p, n) => { if (p.c || [p.a, p.b].some(x => Object.keys(x).some(k => k.endsWith('2')))) return; for (const k of ['S', 'E', 'H', 'K', 'F']) assert.ok(Math.abs(j[k][0][1] - j[k][1][1]) < .001 && Math.abs(j[k][0][0] + j[k][1][0]) < .001, at(m, n)); }));
test('楷教練講過的細節', () => {
  const pose = (m, k) => solve(frame(m, 0).p[k]), tilt = m => 180 - frame(m, 0).p.a.t;
  assert.equal(tilt('incline'), 30); assert.equal(tilt('incbb'), 30);                                   // 上斜 30 度
  for (const m of ['dbohp', 'shoulderm']) { const j = pose(m, 'a'); assert.ok(gap([j.E[0][0], 0, j.E[0][2]], [j.H[0][0], 0, j.H[0][2]]) < .1, `${m} 拳頭在手肘正上方`); assert.ok(j.E[0][2] > j.S[0][2] + .2, `${m} 手肘在身體前面一點`); }
  for (const m of ['latpull', 'closepull']) { const { a, b } = frame(m, 0).p; assert.ok(Math.abs(a.t - b.t) <= 2, `${m} 腰不要往後仰`); }
  for (const m of ['bbrow', 'tbar', 'dbrow']) assert.ok(frame(m, 0).p.b.t <= 20, `${m} 上身接近平行地面`);
  const { a, b } = frame('legext', 0).p; assert.ok(a.t >= 105, '腿伸展椅背往後'); assert.ok(b.f < b.L[1] + 80, '腿伸展不勾腳尖');
  assert.ok(frame('smithsquat', 0).p.b.t > frame('squat', 0).p.b.t + 25, '史密斯深蹲身體比較直、往後靠');
  for (const m of ['curl', 'hammer', 'pushdown', 'preacher']) { const p = frame(m, 0).p; assert.ok(Math.abs(p.a.A[0] - p.b.A[0]) <= 5, `${m} 手肘固定`); }
  for (const m of ['flym', 'cablefly', 'dbfly']) { const p = frame(m, 0).p, e = k => { const j = solve(p[k]); return angle(j.S[0], j.E[0], j.H[0]); }; assert.ok(Math.abs(e('a') - e('b')) < 6, `${m} 手肘角度固定`); }
});
test('伸不到的時候停在最直，不會斷掉', () => { const [e, h, miss] = bend([0, 0, 0], [0, -9, 0], 1, 1, [0, 0, 1]); assert.ok(Math.abs(len(e) - 1) < 1e-6 && Math.abs(gap(e, h) - 1) < 1e-6 && miss > 6); });
