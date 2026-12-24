// 動作示範：果果的立體骨架在兩個姿勢之間來回。骨頭長度固定（rig.js），身體和器材的樣子在 gear.js
import { ready, render } from './figure.js';
import { add, barbell, bell, bells, between, body, box, dir, disc, floor, FRAME, grip, INK, legs, line, pad, PAD, pole, post, rod, slab, smith, STEEL, tower } from './gear.js';
import { blend, solve } from './rig.js';

export const SIZE = { w: 104, h: 76 };
// ---------- 姿勢 ----------
// 欄位的意思寫在 rig.js 的 solve。a 是開始、b 是另一頭，up 代表 a → b 是出力的那段；m 是中途要繞過去的點（槓繞過臉）
// hot 練到的肌肉；v 鏡頭 [轉幾度, 往下看幾度]；g 器材
const STAND = { h: [2.68, 0], t: 90, foot: [.34, 0, -.05] }, SPLIT = { h: [2.58, 0], t: 88, foot: [.3, 0, .55], foot2: [.3, 0, -.55], f2: -8 };
const LIE = { h: [1.62, .75], t: 180, n: 86, foot: [.62, 0, 1.85], tail: 'side' }, SIT = { h: [1.62, -.3], t: 94, n: 0, foot: [.42, 0, .98], tail: 'side' }, SLOPE = { h: [1.5, .5], t: 150, n: 58, foot: [.6, 0, 1.65], tail: 'side' };
const SQUAT = { h: [1.36, -.74], t: 56, n: 0, foot: [.44, 0, 0], toe: 18, kn: [.32, 0, 1] }, WIDE = { ...STAND, foot: [.44, 0, 0], toe: 18, kn: [.32, 0, 1] };
// 從腳尖撐著的平板：th 是身體跟地面的角度
const prone = (th, o) => { const r = th * Math.PI / 180; return { h: [.32 + 2.54 * Math.sin(r), -2.15 + 2.54 * Math.cos(r)], t: th, n: th - 58, L: [180 + th, 180 + th], f: -68, ...o }; };
const supine = (th, o) => { const r = th * Math.PI / 180; return { h: [.42 + 2.54 * Math.sin(r), 2.2 - 2.54 * Math.cos(r)], t: 180 - th, n: 86 - th, L: [-th, -th], f: 82, tail: 'low', ...o }; };
const FOUR = { h: [1.52, -.75], t: 18, n: -34, L: [270, 180], f: -90, tail: 'side' };
const bench = () => [pad([1.08, -1.75], [1.08, 1.05]), ...legs(1, [-1.4, .75])], seat = (y = 1.08) => [pad([y, -.78], [y, .5], .95), post(0, -.15, 0, y - .1), box(0, .05, -.15, 1.1, .1, 1.3, FRAME)], chair = j => [...seat(), slab(j.Bp, .1, 1.62, -.58, .9)], slope = j => [pad([1, .3], [1.06, 1.25], .85), slab(j.Bp, -.05, 1.9, -.58, .85), ...legs(.95, [.95]), rod([0, .95, .4], [0, .05, -1.1], .08, FRAME)];
const hang = y => [rod([-2, y, .15], [2, y, .15], .07), ...[-1, 1].map(m => post(m * 2, .15, 0, y, .14))], up = (j, z, y = 6.3, c) => [line(between(j.G[0], j.G[1]), [0, y, z], c)], cross = (j, y, z) => [0, 1].map(i => line(j.G[i], [i ? -3.1 : 3.1, y, z])), out = (j, y, z) => [0, 1].map(i => line(j.G[i], [i ? 3.1 : -3.1, y, z])), hold = (j, a) => j.G.map(p => grip(p, a)), towers = z => [tower(-3.3, z, 0, 6), tower(3.3, z, 0, 6)];
const POSES = {
  // 胸
  bench: { a: { ...LIE, hand: [1.18, 3.32, -.62], el: [1, -.5, .35] }, b: { ...LIE, hand: [1.22, 2.18, -.3], el: [1, -.5, .35] }, hot: ['chest'], v: [66, 14], g: j => [...bench(), ...barbell(j, .5, 2.05)] },
  dbbench: { a: { ...LIE, hand: [.72, 3.38, -.65], el: [1, -.5, .3] }, b: { ...LIE, hand: [1.3, 2.12, -.42], el: [1, -.5, .3] }, hot: ['chest'], v: [66, 14], g: j => [...bench(), ...bells(j)] },
  incline: { a: { ...SLOPE, hand: [.72, 4.02, -.72], el: [1, -.5, .2] }, b: { ...SLOPE, hand: [1.3, 2.72, -.42], el: [1, -.5, .2] }, hot: ['upper'], v: [62, 12], g: j => [...slope(j), ...bells(j)] },
  incbb: { a: { ...SLOPE, hand: [1.16, 3.92, -.7], el: [1, -.5, .2] }, b: { ...SLOPE, hand: [1.22, 2.72, -.36], el: [1, -.5, .2] }, hot: ['upper'], v: [62, 12], g: j => [...slope(j), ...barbell(j, .5, 2.05)] },
  chestpress: { a: { ...SIT, hb: [1.12, .42, .46], el: [1, -.35, -.3] }, b: { ...SIT, hb: [.78, .46, 1.82], el: [1, -.35, -.3] }, up: 1, hot: ['chest'], v: [58, 9], g: (j, k) => [...chair(j), tower(0, -1.75, k * .7, 4.6), ...j.G.flatMap((p, i) => { const x = i ? 1.35 : -1.35; return [grip(p, [0, 1, 0]), rod(p, [x, p[1] - .1, p[2] - .3], .06, FRAME), rod([x, p[1] - .1, p[2] - .3], [x, 4.5, -1.1], .08, FRAME)]; })] },
  incm: { a: { ...SIT, t: 112, n: 12, hb: [1.05, .66, .46], el: [1, -.4, -.2] }, b: { ...SIT, t: 112, n: 12, hb: [.74, 1.12, 1.72], el: [1, -.4, -.2] }, up: 1, hot: ['upper'], v: [58, 9], g: (j, k) => [...chair(j), tower(0, -2.3, k * .7, 4.6), ...j.G.flatMap((p, i) => { const x = i ? 1.35 : -1.35; return [grip(p, [1, 0, 0]), rod(p, [x, p[1], p[2]], .06, FRAME), rod([x, p[1], p[2]], [x, 1.5, -1.5], .08, FRAME)]; })] },
  dip: { a: { h: [3.2, -.05], t: 86, L: [-94, 205], hand: [.76, 2.72, 0], el: [.25, .2, -1] }, b: { h: [2.26, -.04], t: 72, n: -8, L: [-100, 200], hand: [.76, 2.72, 0], el: [.25, .2, -1] }, hot: ['chest', 'triceps'], v: [48, 7], g: j => [...[-1, 1].flatMap(m => [rod([m * .76, 2.66, -1.2], [m * .76, 2.66, 1], .07), post(m * .76, -1.1, 0, 2.66, .14), post(m * .76, .9, 0, 2.66, .14)])] },
  assdip: { a: { h: [3.2, -.05], t: 88, L: [-90, 180], f: -90, hand: [.76, 2.72, 0], el: [.25, .2, -1] }, b: { h: [2.3, -.04], t: 76, n: -6, L: [-90, 180], f: -90, hand: [.76, 2.72, 0], el: [.25, .2, -1] }, hot: ['chest', 'triceps'], v: [48, 7], g: j => [...[-1, 1].map(m => rod([m * .76, 2.66, -.7], [m * .76, 2.66, 1.4], .07)), ...knee(j)] },
  pushup: { a: prone(24, { hand: [.82, .06, 1.72], el: [.8, .2, -1], w: 80 }), b: prone(7, { hand: [.82, .06, 1.72], el: [.8, .2, -1], w: 80 }), hot: ['chest', 'triceps'], v: [66, 12], g: () => [] },
  flym: { a: { ...SIT, A: [-10, -10], az: [80, 62] }, b: { ...SIT, A: [-10, -10], az: [-3, -21] }, up: 1, hot: ['chest'], v: [34, 9], g: (j, k) => [...chair(j), tower(0, -1.75, k * .7, 5.2), ...beams(j)] },
  cablefly: { a: { ...SPLIT, t: 84, A: [-6, 2], az: [82, 66] }, b: { ...SPLIT, t: 84, A: [-30, -24], az: [-4, -20] }, up: 1, hot: ['chest'], v: [20, 7], g: j => [...out(j, 5.6, -.6), ...towers(-.6), ...hold(j, [0, 1, .2])] },
  lowfly: { a: { ...SPLIT, t: 88, A: [-52, -44], az: [72, 56] }, b: { ...SPLIT, t: 88, A: [2, 22], az: [-2, -22] }, up: 1, hot: ['upper'], v: [20, 7], g: j => [...out(j, .5, -.6), ...towers(-.6), ...hold(j, [0, 1, .2])] },
  dbfly: { a: { ...LIE, A: [80, 97], az: 90 }, b: { ...LIE, A: [2, 19], az: 90 }, hot: ['chest'], v: [40, 24], g: j => [...bench(), ...bells(j, [0, 0, 1], .9)] },
  // 肩
  ohp: { a: { ...STAND, t: 91, hand: [1.02, 4.1, .56], el: [.7, -1, .2] }, m: { ...STAND, t: 91, hand: [1.05, 5.3, 1.35], el: [.7, -1, .2] }, b: { ...STAND, t: 91, hand: [1.05, 5.92, -.04], el: [1, -.2, .3] }, up: 1, hot: ['side'], v: [40, 5], g: j => barbell(j, .5, 2.05) },
  dbohp: { a: { ...SIT, t: 95, A: [-34, 90], az: 62 }, b: { ...SIT, t: 95, A: [66, 88], az: 62 }, up: 1, hot: ['side'], v: [34, 8], g: j => [...chair(j), ...bells(j)] },
  shoulderm: { a: { ...SIT, t: 95, A: [-34, 90], az: 62 }, b: { ...SIT, t: 95, A: [66, 88], az: 62 }, up: 1, hot: ['side'], v: [34, 8], g: (j, k) => [...chair(j), tower(0, -1.75, k * .7, 5), ...j.G.flatMap((p, i) => { const x = i ? 1.62 : -1.62; return [rod(add(p, [i ? -.2 : .2, 0, 0]), [x, p[1], p[2]], .07, INK), rod([x, p[1], p[2]], [x, 2.2, -1.2], .08, FRAME)]; })] },
  lateral: { a: { ...STAND, A: [-82, -76], az: 74 }, b: { ...STAND, A: [-3, 6], az: 74 }, up: 1, hot: ['side'], v: [26, 7], g: j => bells(j, [0, 0, 1]) },
  cablelat: { a: { ...STAND, A: [-68, -62], az: [20, -30], hand2: [.62, 2.7, .1], el2: [1, 0, -.4] }, b: { ...STAND, A: [-3, 6], az: 74, hand2: [.62, 2.7, .1], el2: [1, 0, -.4] }, up: 1, on: 'near', hot: ['side'], v: [22, 7], g: j => [line(j.G[0], [2.7, .45, .5]), tower(3, .4, 0, 5.6), grip(j.G[0], [0, 0, 1])] },
  facepull: { a: { ...SPLIT, t: 92, A: [2, 6], az: [4, -16] }, b: { ...SPLIT, t: 92, A: [-2, 62], az: [84, 58] }, up: 1, hot: ['rear', 'mid'], v: [42, 7], g: j => [...[0, 1].map(i => line(j.G[i], [i ? -1.3 : 1.3, 4.4, 4])), ...[-1, 1].map(m => tower(m * 1.3, 4.35, 0, 5.4)), ...hold(j, [0, 1, 0])] },
  rearfly: { a: { h: [2.42, -.82], t: 16, n: -48, foot: [.4, 0, 0], A: [-84, -90], az: 90 }, b: { h: [2.42, -.82], t: 16, n: -48, foot: [.4, 0, 0], A: [-4, 6], az: 90 }, up: 1, hot: ['rear', 'mid'], v: [40, 14], g: j => bells(j, [0, 0, 1]) },
  rearm: { a: { ...SIT, h: [1.62, -.55], t: 88, foot: [.75, 0, .55], A: [0, 0], az: [-4, -12] }, b: { ...SIT, h: [1.62, -.55], t: 88, foot: [.75, 0, .55], A: [0, 0], az: [86, 90] }, up: 1, hot: ['rear', 'mid'], v: [128, 10], g: (j, k) => [pad([1.08, -.98], [1.08, .2], .9), post(0, -.4, 0, 1), slab(j.Bp, .5, 1.6, .6, .55), post(0, .55, 0, 2.4), tower(0, 2, k * .7, 5.2), ...beams(j)] },
  cablerear: { a: { ...SPLIT, t: 92, A: [0, 0], az: [-14, -30] }, b: { ...SPLIT, t: 92, A: [2, 4], az: [84, 92] }, up: 1, hot: ['rear', 'mid'], v: [24, 7], g: j => [...cross(j, 4.1, 1.1), ...towers(1.1)] },
  shrug: { a: { ...STAND, A: [-86, -86], az: 60, shrug: -.08 }, b: { ...STAND, A: [-86, -86], az: 60, shrug: .24 }, up: 1, hot: ['traps'], v: [30, 7], g: j => bells(j, [0, 0, 1]) },
  smithshrug: { a: { ...STAND, t: 84, hand: [.78, 2.12, .5], shrug: -.08 }, b: { ...STAND, t: 84, hand: [.78, 2.44, .5], shrug: .24 }, up: 1, hot: ['traps'], v: [36, 7], g: j => smith(j) },
  // 背
  latpull: { a: { ...SIT, h: [1.62, -.2], t: 97, n: 14, shrug: .16, hand: [1.24, 4.82, .28], el: [1, -.1, .2] }, m: { ...SIT, h: [1.62, -.2], t: 97, n: 14, shrug: .1, hand: [1.24, 4.2, 1.05], el: [1, -.6, .1] }, b: { ...SIT, h: [1.62, -.2], t: 97, n: 14, shrug: -.08, hand: [1.24, 3.12, .32], el: [.8, -1, -.35] }, up: 1, hot: ['lats'], v: [60, 7], g: (j, k) => [...seat(), box(0, 2.08, .72, 1.5, .26, .3, INK), post(0, 1.5, 0, 6.3), box(0, 6.3, .85, .2, .2, 1.4, FRAME), ...up(j, .3), ...pole(j, 1.62), tower(0, 1.95, k * .8, 5)] },
  closepull: { a: { ...SIT, h: [1.62, -.3], t: 102, n: 14, shrug: .16, hand: [.18, 4.5, .7], el: [1, 0, .4] }, b: { ...SIT, h: [1.62, -.3], t: 100, n: 12, shrug: -.06, hand: [.18, 2.95, .42], el: [.9, -1, -.3] }, up: 1, hot: ['lats'], v: [60, 7], g: (j, k) => [...seat(), box(0, 2.08, .62, 1.5, .26, .3, INK), post(0, 1.6, 0, 6.3), box(0, 6.3, 1, .2, .2, 1.4, FRAME), ...up(j, .8), ...vbar(j), tower(0, 2.05, k * .8, 5)] },
  pullup: { a: { h: [1.98, -.12], t: 91, n: 12, shrug: .16, L: [-86, 205], hand: [1.12, 5.4, .15], el: [1, -.2, -.2] }, b: { h: [3.46, -.62], t: 96, n: 12, shrug: -.06, L: [-86, 205], hand: [1.12, 5.4, .15], el: [.8, -1, -.3] }, up: 1, hot: ['lats'], v: [44, 5], g: () => hang(5.4) },
  asspull: { a: { h: [1.98, -.12], t: 91, n: 12, shrug: .16, L: [-90, 180], f: -90, hand: [1.12, 5.4, .15], el: [1, -.2, -.2] }, b: { h: [3.46, -.62], t: 96, n: 12, shrug: -.06, L: [-90, 180], f: -90, hand: [1.12, 5.4, .15], el: [.8, -1, -.3] }, up: 1, hot: ['lats'], v: [44, 5], g: j => [...hang(5.4), ...knee(j)] },
  straight: { a: { ...STAND, h: [2.62, -.32], t: 70, n: 4, A: [38, 32], az: -6 }, b: { ...STAND, h: [2.62, -.32], t: 72, n: 0, A: [-86, -78], az: -4 }, up: 1, hot: ['lats'], v: [58, 7], g: (j, k) => [...up(j, 2.3, 6.1), tower(0, 2.6, k * .8, 6.2), ...pole(j, .8)] },
  row: { a: { h: [1.2, -.95], t: 82, n: 0, reach: .2, foot: [.34, .62, 1.2], f: 62, tail: 'side', hand: [.2, 2, 1.05], el: [.5, -.6, -1] }, b: { h: [1.2, -.95], t: 92, n: 0, reach: -.08, foot: [.34, .62, 1.2], f: 62, tail: 'side', hand: [.3, 1.62, -.36], el: [.5, -.5, -1] }, up: 1, hot: ['lats', 'mid'], v: [62, 8], g: (j, k) => [pad([.68, -1.5], [.68, .1], .85), ...legs(.6, [-1.3, 0]), box(0, .85, 1.62, 1.3, .9, .12, FRAME, -28), ...up(j, 2.5, 1.5), ...vbar(j), tower(0, 2.75, k * .8, 5)] },
  rowm: { a: { ...SIT, h: [1.62, -.5], t: 88, reach: .18, hand: [.62, 2.72, 1.35], el: [.6, -.5, -1] }, b: { ...SIT, h: [1.62, -.5], t: 88, reach: -.08, hand: [.72, 2.42, .06], el: [.6, -.4, -1] }, up: 1, hot: ['lats', 'mid'], v: [62, 8], g: (j, k) => [pad([1.08, -.98], [1.08, .3], .9), post(0, -.35, 0, 1), slab(j.Bp, .6, 1.35, .58, .5), post(0, .5, 0, 2.3), tower(0, 2.5, k * .7, 5), ...j.G.flatMap((p, i) => [grip(p), rod(p, [p[0], p[1], p[2] + .5], .06, FRAME), rod([p[0], p[1], p[2] + .5], [i ? .9 : -.9, 4.2, 2.1], .07, FRAME)])] },
  bbrow: { a: { h: [2.4, -.86], t: 14, n: -40, foot: [.4, 0, 0], reach: .06, hand: [.8, .84, .5], el: [.5, .5, -1] }, b: { h: [2.4, -.86], t: 14, n: -40, foot: [.4, 0, 0], hand: [.8, 1.98, .06], el: [.5, .5, -1] }, up: 1, hot: ['lats', 'mid'], v: [54, 12], g: j => barbell(j, .5, 2.05) },
  tbar: { a: { h: [2.4, -.86], t: 16, n: -36, foot: [.52, 0, 0], reach: .06, hand: [.16, .92, .52], el: [.6, .5, -1] }, b: { h: [2.4, -.86], t: 16, n: -36, foot: [.52, 0, 0], hand: [.16, 1.92, .16], el: [.6, .5, -1] }, up: 1, hot: ['lats', 'mid'], v: [54, 12], g: j => { const c = between(j.G[0], j.G[1]), p = [0, .12, -2.3], q = add(p, c.map((v, i) => v - p[i]), 1.32); return [rod(p, q, .07), box(0, .1, -2.35, .6, .2, .5, FRAME), disc(add(p, c.map((v, i) => v - p[i]), 1.22), .5, .14, '#E2574C', 'z'), ...vbar(j)]; } },
  invrow: { a: supine(7, { hand: [.92, 2.56, -1.44], el: [.8, -.6, .8] }), b: supine(26, { hand: [.92, 2.56, -1.44], el: [.8, -.6, .8] }), up: 1, hot: ['lats', 'mid'], v: [64, 10], g: () => [rod([-1.7, 2.56, -1.44], [1.7, 2.56, -1.44], .07), ...[-1, 1].map(m => post(m * 1.7, -1.44, 0, 3.6))] },
  dbrow: { a: { h: [2.34, -.7], t: 9, n: -44, foot: [.34, 0, -.95], foot2: [.34, 0, .35], reach: .08, hand: [.56, .8, .8], hand2: [.5, 1.5, 1.05], el: [.2, .4, -1], el2: [.4, 0, -1], w2: 60 }, b: { h: [2.34, -.7], t: 9, n: -44, foot: [.34, 0, -.95], foot2: [.34, 0, .35], hand: [.56, 2.02, -.12], hand2: [.5, 1.5, 1.05], el: [.2, .4, -1], el2: [.4, 0, -1], w2: 60 }, up: 1, on: 'near', hot: ['lats', 'mid'], v: [62, 10], g: j => [pad([1.32, .7], [1.32, 2.5], .8, .2, PAD, .5), ...[.9, 2.3].flatMap(z => [rod([.2, 1.25, z], [.15, .04, z], .055, FRAME), rod([.8, 1.25, z], [.85, .04, z], .055, FRAME)]), ...bell(j.G[0], [0, 0, 1])] },
  // 腿
  squat: { a: { ...WIDE, hb: [1.02, .84, -.4], el: [.3, -1, -.7] }, b: { ...SQUAT, hb: [1.02, .84, -.4], el: [.3, -1, -.7] }, hot: ['quads', 'glutes'], v: [56, 8], g: j => barbell(j, .5, 2.05) },
  smithsquat: { a: { ...STAND, h: [2.55, -.05], t: 96, n: 0, foot: [.42, 0, .5], toe: 14, hb: [1.02, .84, -.4], el: [.3, -1, -.7] }, b: { h: [1.34, -.16], t: 88, n: 0, foot: [.42, 0, .5], toe: 14, kn: [.3, 0, 1], hb: [1.02, .84, -.4], el: [.3, -1, -.7] }, hot: ['quads'], v: [56, 7], g: j => smith(j) },
  goblet: { a: { ...WIDE, hb: [.18, .5, .72], el: [.5, -1, .1] }, b: { ...SQUAT, h: [1.32, -.62], t: 66, hb: [.18, .5, .72], el: [.5, -1, .1] }, hot: ['quads', 'glutes'], v: [48, 8], g: j => bell(add(between(j.G[0], j.G[1]), [0, -.12, 0]), [0, 1, 0], 1.15) },
  bwsquat: { a: { ...WIDE, A: [-84, -80], az: 6 }, b: { ...SQUAT, A: [4, 8], az: -4 }, hot: ['quads', 'glutes'], v: [52, 8], g: () => [] },
  legpress: { a: { h: [.98, -1], t: 142, n: 34, foot: [.42, 2.34, .86], f: 130, kn: [.3, 1, -.7], tail: 'side', hand: [.82, .86, -.95], el: [1, .2, -.3] }, b: { h: [.98, -1], t: 142, n: 34, foot: [.42, 1.62, .02], f: 130, kn: [.3, 1, -.7], tail: 'side', hand: [.82, .86, -.95], el: [1, .2, -.3] }, hot: ['quads', 'glutes'], v: [62, 9], g: j => { const c = between(j.F[0], j.F[1]), q = add(c, dir(40), .32); return [slab(j.Bp, -.15, 1.8, -.58, 1), pad([.46, -1.2], [.42, -.3], 1), box(0, q[1], q[2], 1.9, 1.5, .16, FRAME, -40), ...[-1, 1].map(m => rod([m * .85, .12, -.6], [m * .85, 3.1, 2.9], .07)), ...[-1, 1].map(m => disc([m * 1.12, q[1] + .1, q[2] + .15], .45, .16, '#E2574C')), box(0, .08, .4, 2, .12, 4, FRAME)]; } },
  hack: { a: { h: [2.5, -.55], t: 110, n: 8, foot: [.42, .22, .5], f: 14, kn: [.28, .2, 1], hb: [.74, .98, .42], el: [.5, -1, .3] }, b: { h: [1.38, -.14], t: 110, n: 8, foot: [.42, .22, .5], f: 14, kn: [.28, .2, 1], hb: [.74, .98, .42], el: [.5, -1, .3] }, hot: ['quads'], v: [60, 7], g: j => [slab(j.Bp, -.2, 1.75, -.6, 1), ...[-1, 1].flatMap(m => [rod([m * .9, .15, .5], [m * .9, 5.3, -1.75], .07), limbPad(j, m)]), box(0, .24, .75, 1.8, .16, 1.2, FRAME, -14)] },
  bss: { a: { h: [2.34, -.05], t: 84, n: 0, foot: [.27, 0, .55], foot2: [.27, 1.22, -1.75], f2: 176, kn2: [.05, -1, .5], A: [-90, -88], az: 30 }, b: { h: [1.5, -.22], t: 74, n: 0, foot: [.27, 0, .55], foot2: [.27, 1.22, -1.75], f2: 176, kn2: [.05, -1, .5], A: [-90, -88], az: 30 }, hot: ['glutes', 'quads'], v: [60, 8], g: j => [box(0, 1.08, -2, 2, .22, .8, PAD), ...[-.8, .8].map(x => rod([x, 1, -2], [x, .05, -2], .07, FRAME)), ...bells(j, [0, 0, 1])] },
  lunge: { a: { h: [2.38, 0], t: 90, n: 0, foot: [.24, 0, .85], foot2: [.24, .16, -.95], f2: -38, kn2: [.05, -.4, 1], hb: [.55, -.72, .12], el: [1, 0, -.5] }, b: { h: [1.52, 0], t: 90, n: 0, foot: [.24, 0, .85], foot2: [.24, .2, -1.05], f2: -52, kn2: [.05, -.4, 1], hb: [.55, -.72, .12], el: [1, 0, -.5] }, hot: ['quads', 'glutes'], v: [60, 8], g: () => [] },
  legext: { a: { h: [1.95, -.55], t: 110, n: 6, L: [-2, -98], la: 7, f: -32, tail: 'side', hand: [.72, 1.62, -.5], el: [.8, -.2, -1] }, b: { h: [1.95, -.55], t: 110, n: 6, L: [-2, -8], la: 7, f: 56, tail: 'side', hand: [.72, 1.62, -.5], el: [.8, -.2, -1] }, up: 1, hot: ['quads'], v: [62, 8], g: (j, k) => [slab(j.Bp, .1, 1.7, -.58, .95), pad([1.42, -.95], [1.42, .5], 1.1), post(0, -.4, 0, 1.4), box(0, .06, -.2, 1.4, .12, 2, FRAME), tower(0, -1.95, k * .7, 4.4), ...lever(j, -1)] },
  legcurl: { a: { h: [1.72, -.25], t: 2, n: -22, L: [182, 182], la: 5, tail: 'side', hand: [.52, 1.2, 1.72], el: [.8, -1, 0] }, b: { h: [1.72, -.25], t: 2, n: -22, L: [182, 74], la: 5, tail: 'side', hand: [.52, 1.2, 1.72], el: [.8, -1, 0] }, up: 1, hot: ['hams'], v: [64, 11], g: (j, k) => [pad([1.14, -1.3], [1.18, 1.4], 1), ...legs(1.05, [-.6, 1.1]), rod([-.55, 1.15, 1.72], [.55, 1.15, 1.72], .06), ...lever(j, 1)] },
  abduct: { a: { ...SIT, t: 88, L: [-2, -90], la: [3, 0], f: 0, toe: 4, hand: [.72, 1.5, -.1], el: [1, 0, -.6] }, b: { ...SIT, t: 88, L: [-2, -90], la: [42, 0], f: 0, toe: 30, hand: [.72, 1.5, -.1], el: [1, 0, -.6] }, up: 1, hot: ['hipside'], v: [34, 12], g: j => [...chair(j), ...[0, 1].flatMap(i => { const p = between(j.hip[i], j.K[i], .82), m = i ? 1 : -1; return [box(p[0] + m * .36, p[1], p[2], .16, .62, .5, INK), rod([p[0] + m * .42, p[1], p[2]], [m * .5, .5, 0], .07, FRAME)]; })] },
  calf: { a: { h: [2.98, -.05], t: 90, foot: [.32, .33, -.02], f: 16, A: [-87, -85], az: 40 }, b: { h: [3.28, .08], t: 90, foot: [.32, .63, .13], f: -40, A: [-87, -85], az: 40 }, up: 1, hot: ['calves'], v: [116, 7], g: j => [box(0, .225, .55, 1.7, .45, .7, FRAME), ...bells(j, [0, 0, 1])] },
  calfm: { a: { h: [2.98, -.05], t: 90, foot: [.32, .33, -.02], f: 16, hb: [.86, .9, .5], el: [.7, -1, .2] }, b: { h: [3.28, .08], t: 90, foot: [.32, .63, .13], f: -40, hb: [.86, .9, .5], el: [.7, -1, .2] }, up: 1, hot: ['calves'], v: [116, 7], g: j => [box(0, .225, .55, 1.7, .45, .7, FRAME), ...[-1, 1].flatMap(m => [limbPad(j, m), rod([m * .62, j.S[0][1] + .3, .1], [m * .62, j.S[0][1] + .3, 1.6], .07, FRAME)]), post(0, 1.6, 0, 5.4, .2), box(0, j.S[0][1] + .3, 1.6, 1.5, .16, .2, FRAME)] },
  // 臀腿後
  deadlift: { a: { h: [1.66, -.88], t: 38, n: -14, foot: [.34, 0, 0], A: [-89, -89], az: 6 }, b: { ...STAND, A: [-76, -73], az: 6 }, up: 1, hot: ['glutes', 'hams', 'low'], v: [56, 9], g: j => barbell(j, .58, 2.05) },
  rdl: { a: { ...STAND, A: [-76, -73], az: 6 }, b: { h: [2.44, -.92], t: 14, n: -40, foot: [.34, 0, 0], A: [-94, -90], az: 6 }, hot: ['hams', 'glutes'], v: [58, 9], g: j => barbell(j, .5, 2.05) },
  dbrdl: { a: { ...STAND, A: [-76, -73], az: 4 }, b: { h: [2.44, -.92], t: 14, n: -40, foot: [.34, 0, 0], A: [-90, -87], az: 4 }, hot: ['hams', 'glutes'], v: [58, 9], g: j => bells(j, undefined, .9) },
  backext: { a: { h: [2.42, -.08], t: -38, n: -96, L: [225, 225], f: -45, tail: 'side', hb: [-.2, .5, .62], el: [1, -.4, .2] }, b: { h: [2.42, -.08], t: 44, n: -20, L: [225, 225], f: -45, tail: 'side', hb: [-.2, .5, .62], el: [1, -.4, .2] }, up: 1, hot: ['glutes', 'hams', 'low'], v: [64, 8], g: j => [box(0, 1.92, .16, 1.2, .3, .9, PAD, -45), rod([0, 1.8, .1], [0, .08, .35], .09, FRAME), rod([0, .1, .4], [0, .1, -2.2], .09, FRAME), ...[-1, 1].map(m => rod([m * .1, .62, -1.55], [m * .62, .62, -1.55], .14, INK)), rod([0, .1, -1.4], [0, .62, -1.55], .07, FRAME), box(0, .3, -2.08, 1.3, .1, .7, FRAME, 45)] },
  bridge: { a: { h: [.52, .22], t: 180, n: 88, foot: [.38, 0, 1.28], tail: 'low', A: [-4, -2], az: 24 }, b: { h: [1.42, -.02], t: 224, u: 199, n: 74, foot: [.38, 0, 1.28], tail: 'low', A: [-24, -6], az: 24 }, up: 1, hot: ['glutes', 'hams'], v: [66, 12], g: () => [] },
  hipthrust: { a: { h: [.92, .42], t: 150, n: 40, foot: [.44, 0, 1.72], tail: 'low', hand: [.82, 1.36, .5], el: [1, 0, -.4] }, b: { h: [1.62, .55], t: 178, n: 56, foot: [.44, 0, 1.72], tail: 'low', hand: [.82, 2.06, .5], el: [1, 0, -.4] }, up: 1, hot: ['glutes'], v: [62, 10], g: j => [box(0, 1.1, -1.12, 2.4, .24, .95, PAD), ...[-1, 1].map(m => rod([m, 1, -1.12], [m, .05, -1.12], .07, FRAME)), ...barbell(j, .5, 2.05)] },
  glutem: { a: { h: [.92, .42], t: 150, n: 40, foot: [.44, 0, 1.72], tail: 'low', hand: [.8, 1.1, .2], el: [1, 0, -.4] }, b: { h: [1.62, .55], t: 178, n: 56, foot: [.44, 0, 1.72], tail: 'low', hand: [.8, 1.1, .2], el: [1, 0, -.4] }, up: 1, hot: ['glutes'], v: [62, 10], g: j => [box(0, 1.1, -1.12, 1.3, .24, 1, PAD), post(0, -1.12, 0, 1), box(0, j.P[1] + .52, j.P[2] + .12, 1.3, .3, .42, INK), ...[-1, 1].flatMap(m => [rod([m * .95, j.P[1] + .52, j.P[2] + .12], [m * .95, .7, -1.5], .08, FRAME), rod([m * .68, 1.05, .2], [m * .95, 1.05, .2], .06)]), box(0, .06, .1, 2.1, .12, 4, FRAME)] },
  kickback: { a: { ...STAND, h: [2.66, -.1], t: 68, n: 0, L: [-84, -92], foot2: [.3, 0, -.05], hand: [.42, 3.4, 1.5], el: [.6, -1, -.2] }, b: { ...STAND, h: [2.66, -.1], t: 66, n: 0, L: [-140, -146], foot2: [.3, 0, -.05], hand: [.42, 3.4, 1.5], el: [.6, -1, -.2] }, up: 1, on: 'near', hot: ['glutes', 'hams'], v: [62, 7], g: (j, k) => [tower(0, 2.2, k * .6, 5.4), line(j.F[0], [0, .35, 1.95]), rod([-.6, 3.4, 1.52], [.6, 3.4, 1.52], .06), rod([0, 3.4, 1.52], [0, 3.4, 2.1], .06, FRAME), disc(j.F[0], .2, .2, INK, 'x')] },
  // 手臂
  curl: { a: { ...STAND, A: [-88, -82], az: 10 }, b: { ...STAND, A: [-84, 58], az: [10, 0] }, up: 1, hot: ['biceps'], v: [46, 7], g: j => bells(j) },
  hammer: { a: { ...STAND, A: [-88, -82], az: 10 }, b: { ...STAND, A: [-84, 58], az: [10, 0] }, up: 1, hot: ['biceps', 'fore'], v: [46, 7], g: (j, k) => bells(j, dir(-172 + 140 * k)) },
  bbcurl: { a: { ...STAND, A: [-88, -82], az: 6 }, b: { ...STAND, A: [-84, 58], az: [6, 0] }, up: 1, hot: ['biceps'], v: [46, 7], g: j => barbell(j, .42, 1.8) },
  cablecurl: { a: { ...STAND, t: 91, A: [-88, -76], az: 0 }, b: { ...STAND, t: 91, A: [-84, 56], az: 0 }, up: 1, hot: ['biceps'], v: [56, 7], g: (j, k) => [...up(j, 1.75, .4), ...pole(j, .8), tower(0, 2.1, k * .7, 5.6)] },
  incurl: { a: { ...SLOPE, t: 128, n: 36, h: [1.5, .35], foot: [.6, 0, 1.55], A: [-94, -88], az: 12 }, b: { ...SLOPE, t: 128, n: 36, h: [1.5, .35], foot: [.6, 0, 1.55], A: [-92, 46], az: 12 }, up: 1, hot: ['biceps'], v: [60, 9], g: j => [...slope(j), ...bells(j)] },
  preacher: { a: { ...SIT, h: [1.62, -.55], t: 80, foot: [.6, 0, .72], A: [-46, -42], az: -4 }, b: { ...SIT, h: [1.62, -.55], t: 80, foot: [.6, 0, .72], A: [-46, 80], az: -4 }, up: 1, hot: ['biceps'], v: [58, 8], g: j => [pad([1.08, -1.05], [1.08, .1], .9), post(0, -.5, 0, 1), ...scott(j), ...pole(j, .8), ...barbell(j, .3, 1.25).slice(1)] },
  curlm: { a: { ...SIT, h: [1.62, -.55], t: 80, foot: [.6, 0, .72], A: [-40, -36], az: -4 }, b: { ...SIT, h: [1.62, -.55], t: 80, foot: [.6, 0, .72], A: [-40, 84], az: -4 }, up: 1, hot: ['biceps'], v: [58, 8], g: (j, k) => [pad([1.08, -1.05], [1.08, .1], .9), post(0, -.5, 0, 1), ...scott(j), ...pole(j, .72), ...[0, 1].map(i => { const x = i ? .92 : -.92; return rod([x, j.G[i][1], j.G[i][2]], [x, j.E[i][1], j.E[i][2]], .07, FRAME); }), tower(0, 2.3, k * .7, 4.6)] },
  pushdown: { a: { ...STAND, t: 82, n: 0, A: [-96, 34], az: [4, -14] }, b: { ...STAND, t: 82, n: 0, A: [-96, -80], az: [4, -8] }, up: 1, hot: ['triceps'], v: [58, 7], g: (j, k) => [...up(j, 1.35, 6), ...pole(j, .62), tower(0, 1.75, k * .8, 6.1)] },
  ohext: { a: { ...SIT, t: 93, hand: [.3, 3.62, -1.28], el: [.75, 1, .5] }, b: { ...SIT, t: 93, hand: [.34, 4.86, -.42], el: [.95, .3, .5] }, up: 1, hot: ['triceps'], v: [66, 7], g: j => [...seat(), slab(j.Bp, .1, .95, -.58, .9), ...bell(between(j.G[0], j.G[1]), [0, 1, .2], 1.25)] },
  ohcable: { a: { ...SPLIT, h: [2.52, -.1], t: 66, n: -4, hand: [.3, 4.55, -.95], el: [1, .8, .7] }, m: { ...SPLIT, h: [2.52, -.1], t: 66, n: -4, hand: [.9, 6.1, .1], el: [1.4, .5, .3] }, b: { ...SPLIT, h: [2.52, -.1], t: 66, n: -4, hand: [.5, 5.1, 1.62], el: [1.4, .6, .2] }, up: 1, hot: ['triceps'], v: [62, 6], g: (j, k) => [...j.G.map(p => line(p, [0, 4.3, -2.3], INK)), tower(0, -2.65, k * .8, 5.6)] },
  wrist: { a: { ...SIT, t: 58, n: -26, hand: [.42, 2.02, 1.12], el: [.3, -.8, -1], w: -42 }, b: { ...SIT, t: 58, n: -26, hand: [.42, 2.02, 1.12], el: [.3, -.8, -1], w: 38 }, up: 1, hot: ['fore'], v: [50, 10], g: j => [...seat(), ...bells(j, [1, 0, 0], .8)] },
  // 核心
  hang: { a: { h: [3.05, -.05], t: 90, shrug: .14, L: [-90, -94], hand: [.95, 6.45, .15], el: [1, 0, .3] }, b: { h: [3.19, .12], t: 114, u: 96, n: -10, shrug: .02, L: [6, -2], hand: [.95, 6.45, .15], el: [1, 0, .3] }, up: 1, hot: ['abs'], v: [60, 5], g: () => hang(6.45) },
  kneeraise: { a: { h: [3.05, -.05], t: 90, shrug: .14, L: [-90, -94], hand: [.95, 6.45, .15], el: [1, 0, .3] }, b: { h: [3.19, .12], t: 116, u: 96, n: -10, shrug: .02, L: [26, -82], hand: [.95, 6.45, .15], el: [1, 0, .3] }, up: 1, hot: ['abs'], v: [60, 5], g: () => hang(6.45) },
  crunch: { a: { h: [.52, .3], t: 180, n: 86, foot: [.38, 0, 1.42], tail: 'low', hb: [-.2, .5, .62], el: [1, -.4, .3] }, b: { h: [.52, .3], t: 172, u: 138, n: 44, foot: [.38, 0, 1.42], tail: 'low', hb: [-.2, .5, .62], el: [1, -.4, .3] }, up: 1, hot: ['abs'], v: [66, 12], g: () => [] },
  plank: { a: prone(11, { A: [-88, 2], az: [4, -22], w: 0 }), b: prone(11.6, { A: [-88, 2], az: [4, -22], w: 0 }), hold: 1, hot: ['abs'], v: [66, 11], g: () => [] },
  cablecrunch: { a: { h: [1.52, -.45], t: 86, n: -8, L: [-92, 180], f: -90, tail: 'side', hb: [.8, 1.32, .5], el: [.6, -1, .6] }, b: { h: [1.52, -.45], t: 58, u: 6, n: -84, L: [-92, 180], f: -90, tail: 'side', hb: [.8, 1.32, .5], el: [.6, -1, .6] }, up: 1, hot: ['abs'], v: [62, 7], g: (j, k) => [...j.G.map(p => line(p, [0, 5.6, 2])), tower(0, 2.5, k * .8, 5.8)] },
  abm: { a: { ...SIT, t: 98, n: 6, hb: [.86, 1.06, .42], el: [.6, -1, .4] }, b: { ...SIT, t: 82, u: 40, n: -34, hb: [.86, 1.06, .42], el: [.6, -1, .4] }, up: 1, hot: ['abs'], v: [60, 8], g: (j, k) => [...seat(), slab(j.Bp, -.1, .7, -.58, .9), slab(j.Bc, .1, .8, -.52, .8), ...hold(j, [1, 0, 0]), ...[0, 1].map(i => rod(j.G[i], [i ? 1.05 : -1.05, 2.2, -1.2], .07, FRAME)), tower(0, -1.95, k * .7, 4.6)] },
  benchleg: { a: { h: [1.62, -.15], t: 122, n: 14, L: [-10, -14], tail: 'side', hand: [.66, 1.2, -1.05], el: [.5, 0, -1], w: 60 }, b: { h: [1.62, -.15], t: 108, n: 0, L: [46, -48], tail: 'side', hand: [.66, 1.2, -1.05], el: [.5, 0, -1], w: 60 }, up: 1, hot: ['abs'], v: [62, 9], g: () => [pad([1.08, -1.9], [1.08, .3]), ...legs(1, [-1.6, 0])] },
  vup: { a: { h: [.52, .1], t: 180, n: 88, L: [2, 2], tail: 'low', A: [178, 180], az: -28 }, b: { h: [.52, .1], t: 158, u: 124, n: 30, L: [48, 46], tail: 'low', A: [34, 34], az: 0 }, up: 1, hot: ['abs'], v: [68, 11], g: () => [] },
  climber: { c: t => { const s = (1 - Math.cos(t * 4.5)) / 2, leg = s => [214 + 108 * s, 214 - 19 * s - 17 * Math.sin(Math.PI * s)]; return { h: [1.74, .02], t: 10, n: -44, L: leg(s), L2: leg(1 - s), f: -66, hand: [.7, .06, 1.52], el: [.6, 0, -1], w: 80 }; }, sec: 1.4, hot: ['abs'], v: [66, 12], g: () => [] },
  // 有氧：用時間直接算姿勢
  tread: { c: t => { const s = Math.sin(t * 6), k = Math.cos(t * 6), leg = (s, k) => [-88 + 32 * s, -98 + 28 * s - 52 * Math.max(0, k)], arm = s => [-92 - 34 * s, -6 - 34 * s]; return { h: [2.72 + .1 * Math.abs(k), 0], t: 82, L: leg(s, k), L2: leg(-s, -k), A: arm(s), A2: arm(-s), az: 14 }; }, hot: [], v: [62, 7], g: () => [box(0, .02, .1, 1.9, .16, 4.6, INK), ...[-1, 1].flatMap(m => [box(m * .95, .1, .1, .18, .24, 4.6, FRAME), rod([m * .95, .2, 2.1], [m * .85, 3.4, 1.8], .08, FRAME), rod([m * .85, 3.1, 1.85], [m * .85, 3, .9], .06)]), box(0, 3.5, 1.85, 1.8, .7, .14, INK, -20)] },
  bike: { c: t => { const a = -t * 5, f = b => [.24, .92 + Math.sin(b) * .42, .62 + Math.cos(b) * .42]; return { h: [2.92, -.5], t: 60, n: 0, foot: f(a), foot2: f(a + Math.PI), kn: [.05, .2, 1], hand: [.5, 3.35, 1.25], el: [.4, -1, -.2] }; }, hot: [], v: [64, 7], g: j => [pad([2.42, -.95], [2.4, -.1], .6, .18), rod([0, 2.45, -.5], [0, .3, -.3], .1, FRAME), rod([0, .3, -.9], [0, .3, 1.9], .1, FRAME), rod([0, .4, 1.4], [0, 3.35, 1.3], .1, FRAME), rod([-.55, 3.35, 1.25], [.55, 3.35, 1.25], .07, INK), disc([0, .95, 1.55], .62, .16, STEEL), disc([0, .95, .62], .3, .2, INK), ...[0, 1].flatMap(i => { const p = [i ? .24 : -.24, j.F[i][1] - .26, j.F[i][2] + .1]; return [rod([p[0], .95, .62], p, .05, STEEL), box(p[0], p[1], p[2], .3, .08, .5, INK)]; }), box(0, 3.75, 1.45, .7, .5, .1, INK, -25)] },
  ellip: { c: t => { const a = t * 4.4, f = b => [.32, .42 + Math.sin(b) * .22, .1 + Math.cos(b) * .62], s = Math.cos(a); return { h: [2.92, -.05], t: 86, foot: f(a), foot2: f(a + Math.PI), hand: [.72, 3.6, .95 - s * .45], hand2: [.72, 3.6, .95 + s * .45], el: [.7, -1, -.3] }; }, hot: [], v: [62, 7], g: j => [...[0, 1].flatMap(i => { const x = i ? .34 : -.34, y = j.F[i][1] - .26; return [box(x, y, j.F[i][2] + .15, .42, .1, .9, INK), rod([x, y, j.F[i][2] - .2], [x * 1.6, .7, -1.7], .06, STEEL), rod(j.G[i], [i ? .72 : -.72, .7, 1.5], .07, STEEL)]; }), disc([0, .85, -1.75], .8, .3, FRAME), rod([0, .2, -1.8], [0, .2, 1.8], .1, FRAME), rod([0, .2, 1.6], [0, 4, 1.7], .1, FRAME), box(0, 4.1, 1.7, 1, .6, .12, INK, -20)] },
  rower: { c: t => { const k = (1 - Math.cos(t * 3)) / 2; return { h: [1.08, .05 - 1.12 * k], t: 68 + 38 * k, n: 0, foot: [.3, .5, 1.35], f: 48, tail: 'side', kn: [.15, 1, .6], hand: [.34, 1.9 + .25 * k, 1.42 - 1.92 * k], el: [.6, -.3, -1] }; }, hot: [], v: [66, 9], g: j => [rod([0, .42, -2.2], [0, .5, 1.7], .1, FRAME), box(0, .58, j.P[2], .8, .16, .7, PAD), box(0, .75, 1.72, 1, .7, .1, FRAME, -42), disc([0, 1.2, 2.3], .75, .4, FRAME), ...up(j, 2.3, 1.7), ...pole(j, .55, .06, INK), rod([0, .1, -2.1], [0, .42, -2.1], .08, FRAME), box(0, .1, 2.1, 1.2, .2, 1, FRAME)] },
  stair: { c: t => { const k = (1 - Math.cos(t * 4)) / 2; return { h: [3.2, -.1], t: 80, foot: [.3, .55 + .72 * k, .4], foot2: [.3, .55 + .72 * (1 - k), .4], hand: [.8, 3.4, 1.15], el: [.7, -1, -.3] }; }, hot: [], v: [62, 7], g: j => [...[0, 1].map(i => box(i ? .32 : -.32, j.F[i][1] - .28, j.F[i][2] + .15, .55, .14, 1.1, INK)), ...[-1, 1].flatMap(m => [rod([m * .8, 3.4, .4], [m * .8, 3.4, 1.6], .07), rod([m * .8, 3.4, 1.6], [m * .8, .2, 1.3], .08, FRAME)]), box(0, .12, .5, 1.9, .24, 2.6, FRAME), box(0, 3.9, 1.7, 1, .6, .12, INK, -20)] },
  // 徒手、暖身、伸展
  jack: { a: { ...STAND, foot: [.22, 0, 0], A: [-80, -84], az: 86 }, b: { ...STAND, h: [2.55, 0], foot: [.98, .06, 0], A: [62, 78], az: 86 }, up: 1, sec: 1.3, hot: [], v: [16, 5], g: () => [] },
  armcircle: { c: t => { const s = Math.sin(t * 5) * 15, k = Math.cos(t * 5) * 13; return { ...STAND, A: [s, s], az: 84 + k }; }, hot: [], v: [26, 6], g: () => [] },
  catcow: { a: { ...FOUR, t: 2, u: 34, n: 8, hand: [.54, .06, .62], w: 80, el: [.5, 0, -1] }, b: { ...FOUR, t: 38, u: 0, n: -98, hand: [.54, .06, .62], w: 80, el: [.5, 0, -1] }, sec: 5, hot: [], v: [66, 11], g: () => [] },
  birddog: { a: { ...FOUR, L2: [-90, 180], f2: -90, hand: [.54, .06, .64], w: 80, A2: [-88, -88], az2: 16, w2: 80, el: [.5, 0, -1] }, b: { ...FOUR, L: [186, 184], f: -86, L2: [-90, 180], f2: -90, hand: [.54, .06, .64], w: 80, A2: [16, 14], az2: 16, w2: 0, el: [.5, 0, -1] }, up: 1, sec: 5, hot: ['glutes', 'low'], v: [64, 11], g: () => [] },
  child: { a: { h: [.86, -1.05], t: 4, u: -4, n: -84, L: [-28, 180], la: [16, -6], f: -90, tail: 'side', hand: [.6, .12, 1.95], el: [1, 0, 0], w: 10 }, b: { h: [.8, -1.1], t: 2, u: -6, n: -86, L: [-26, 180], la: [16, -6], f: -90, tail: 'side', hand: [.6, .12, 2], el: [1, 0, 0], w: 10 }, hold: 1, hot: [], v: [62, 14], g: () => [] },
  downdog: { a: { tail: 'side', h: [2.6, -.2], t: -46, n: -132, L: [-107, -107], f: -4, A: [-47, -46], az: 14, w: 34 }, b: { tail: 'side', h: [2.68, -.26], t: -47, n: -134, L: [-105, -106], f: 0, A: [-48, -47], az: 14, w: 34 }, hold: 1, hot: [], v: [66, 9], g: () => [] },
  cobra: { a: { h: [.44, -.3], t: 14, u: 48, n: 6, L: [180, 180], f: -92, tail: 'side', hand: [.72, .06, .98], w: 80, el: [.4, 0, -1] }, b: { h: [.44, -.3], t: 18, u: 58, n: 14, L: [180, 180], f: -92, tail: 'side', hand: [.72, .06, .98], w: 80, el: [.4, 0, -1] }, hold: 1, hot: [], v: [64, 11], g: () => [] },
  hipflex: { a: { h: [1.5, .05], t: 92, n: 0, foot: [.26, 0, 1.12], L2: [-104, 180], f2: -90, hb: [.42, -.6, .62], el: [1, 0, -.4] }, b: { h: [1.42, .3], t: 96, n: 0, foot: [.26, 0, 1.12], L2: [-116, 180], f2: -90, hb: [.42, -.6, .62], el: [1, 0, -.4] }, hold: 1, hot: [], v: [62, 8], g: () => [] },
  hamstring: { a: { h: [.52, -.8], t: 62, u: 44, n: -20, L: [-3, -5], f: 72, tail: 'side', hand: [.36, .92, .82], el: [.7, -.4, -.4] }, b: { h: [.52, -.8], t: 52, u: 30, n: -34, L: [-3, -5], f: 72, tail: 'side', hand: [.36, .72, 1.16], el: [.7, -.4, -.4] }, hold: 1, hot: [], v: [62, 11], g: () => [] },
  quad: { a: { ...STAND, L: [-94, 122], f: 212, foot2: [.28, 0, 0], hand: [.34, 2.42, -.8], el: [.6, 0, -1], hand2: [.5, 3.85, 1.25], el2: [.5, -1, 0], w2: 70 }, b: { ...STAND, L: [-99, 117], f: 207, foot2: [.28, 0, 0], hand: [.34, 2.4, -.84], el: [.6, 0, -1], hand2: [.5, 3.85, 1.25], el2: [.5, -1, 0], w2: 70 }, hold: 1, hot: [], v: [60, 7], g: () => [box(.5, 2.6, 1.62, 2.2, 5.2, .16, '#C9D6E4')] },
  chestopen: { a: { ...SPLIT, t: 88, A: [0, 90], az: 86, h: [2.56, -.1] }, b: { ...SPLIT, t: 84, A: [0, 90], az: 96, h: [2.54, .14] }, hold: 1, hot: [], v: [28, 6], g: () => [-1, 1].map(m => box(m * 1.62, 2.9, -.3, .3, 5.8, .3, '#B9C7D6')) },
  sidebend: { c: t => ({ ...STAND, side: Math.sin(t * 1.2) * 20, hb: [.74, 2.46, .05], el: [1, 0, 0] }), hot: [], v: [18, 5], g: () => [] },
};
// 同樣的姿勢，換成史密斯機
for (const [k, m] of [['smithbench', 'bench'], ['incsmith', 'incbb'], ['smithohp', 'ohp']]) POSES[k] = { ...POSES[m], g: j => [...(k === 'smithbench' ? bench() : k === 'incsmith' ? slope(j) : []), ...smith(j)] };
// 幾台機器共用的零件
function knee(j) { const c = between(j.K[0], j.K[1]); return [box(0, c[1] - .34, c[2] - .1, 1.5, .22, .9, PAD), rod([0, c[1] - .4, c[2]], [0, c[1] - .4, 1.7], .09, FRAME), tower(0, 1.95, 0, 5.2)]; }
function beams(j) { return [0, 1].flatMap(i => { const S = j.S[i], p = j.G[i], c = [p[0], 5.15, p[2]]; return [grip(p), rod(p, c, .07, FRAME), rod(c, [S[0] * .6, 5.15, S[2]], .09, FRAME)]; }); }
function vbar(j) { const c = between(j.G[0], j.G[1]); return [...j.G.map(p => grip(p)), rod(j.G[0], j.G[1], .06, INK), rod(c, c, .1, STEEL)]; }
function lever(j, s) { const n = i => add(j.F[i], [0, 0, 0]), [K, F] = [between(j.K[0], j.K[1]), between(n(0), n(1))], u = F.map((v, i) => v - K[i]), L = Math.hypot(...u), q = [0, -u[2] / L, u[1] / L], c = add(F, q, .28 * s); return [rod([-.6, c[1], c[2]], [.6, c[1], c[2]], .16, INK), ...[-1, 1].map(m => rod([m * .74, K[1], K[2]], [m * .74, c[1], c[2]], .07, FRAME)), ...[-1, 1].map(m => rod([m * .6, c[1], c[2]], [m * .74, c[1], c[2]], .06, FRAME)), ...[-1, 1].map(m => disc([m * .74, K[1], K[2]], .16, .12, STEEL))]; }
function scott(j) { const S = between(j.S[0], j.S[1]), E = between(j.E[0], j.E[1]), a = Math.atan2(E[1] - S[1], E[2] - S[2]), o = [0, -Math.cos(a) * .34, Math.sin(a) * .34]; const p = add(between(S, E, .3), o), q = add(between(S, E, 1.15), o); return [pad([p[1], p[2]], [q[1], q[2]], 1.5, .2), rod([0, q[1], q[2]], [0, .08, q[2]], .1, FRAME), box(0, .05, q[2], 1.2, .1, .8, FRAME)]; }
function limbPad(j, m) { const S = j.S[m < 0 ? 0 : 1]; return rod([S[0], S[1] + .32, S[2] - .3], [S[0], S[1] + .32, S[2] + .3], .13, INK); }

const ease = x => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;
// 一下幾秒：用力 1 秒、放回 2 秒，中間停一下
export const repSec = m => POSES[m]?.sec || 3.4;
// 縮圖用：做到另一頭的那一刻
export const peak = m => { const p = POSES[m]; return p.c ? 1 : p.hold ? 0 : repSec(m) * (p.up ? .37 : .53); };
function phase(p, t) {
  if (p.hold) return (1 - Math.cos(t * 1.8)) / 2;
  const T = p.sec || 3.4, x = (t % T) / T, a = p.up ? .32 : .5, b = p.up ? .42 : .56, c = p.up ? .94 : .9;   // 去 → 停 → 回
  return x < a ? ease(x / a) : x < b ? 1 : 1 - ease((x - b) / (c - b));
}
// 某個動作在 t 秒時的骨架，k 是做到哪裡（0 開始、1 另一頭）
export function frame(m, t) { const p = POSES[m], k = p.c ? 0 : phase(p, t); return { p, k, j: { ...solve(p.c ? p.c(t) : p.m ? blend(blend(p.a, p.m, k), blend(p.m, p.b, k), k) : blend(p.a, p.b, k)), on: p.on } }; }

// 鏡頭：整個動作從頭到尾都要在畫面裡，所以先走一遍，看最高、最低、最左、最右在哪
const seen = {};
function view(m) {
  if (seen[m]) return seen[m]; const { v: [turn, tip], c, sec } = POSES[m], r = turn * Math.PI / 180, T = c ? 2 * Math.PI : sec || 3.4, X = [], Y = [0];
  for (let i = 0; i < 24; i++) { const { j } = frame(m, T * i / 24); for (const [p, a, b] of [[j.head, .72, 1.05], ...j.G.map(p => [p, .3, .55]), ...[...j.E, ...j.F, ...j.K].map(p => [p, .3, .3]), [j.P, .5, .4], j.tail === 'up' ? [add(j.P, [0, 1.8, -1.1]), .6, .35] : j.tail === 'side' ? [add(j.P, [1.4, 1.3, -.3]), .4, .3] : [add(j.P, [2.2, .2, 0]), .2, .2]]) { const x = p[0] * Math.cos(r) + p[2] * Math.sin(r); X.push(x - a, x + a); Y.push(p[1] + b); } }
  const lo = Math.min(...X), hi = Math.max(...X), top = Math.max(...Y), size = Math.max(5, (top + .75) * 1.04, (hi - lo + .7) * SIZE.h / SIZE.w); return seen[m] = { turn, tip, size, look: size / 2 - .62, side: (lo + hi) / 2 };
}

const FLAT_G = { chest: .25, back: .25, legs: .25, shoulder: .25, arms: .25, core: .25 };
// t：從動作開始算的秒數；g：使用者松鼠的體格；turn：使用者自己轉的角度
export function drawDemo(ctx, m, t, g = FLAT_G, turn = 0) {
  const { w, h } = SIZE, sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#DCEBF7'); sky.addColorStop(1, '#F4F8FB'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  if (!ready()) { ctx.fillStyle = '#5A6B80'; ctx.font = '6px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('這台裝置畫不出立體示範', w / 2, h / 2 - 3); ctx.fillText('請看下面的步驟', w / 2, h / 2 + 6); return; }
  const { p, k, j } = frame(m, t), b = body(j, g, p.hot, p.hold ? .5 : p.up || p.c ? k : 1 - k * .4, t), q = ctx.getTransform(), s = Math.hypot(q.a, q.b), W = Math.round(w * s), H = Math.round(h * s), v = view(m);
  ctx.drawImage(render([...floor(j), ...p.g(j, k).flat(2), ...b.parts], W, H, { orb: b.orb, ...v, turn: v.turn + turn, side: v.side * Math.cos(turn * Math.PI / 180) }), 0, 0, W, H, 0, 0, w, h);
}
export const MOVES = Object.keys(POSES);
// 名字不同但動起來一樣的動作，共用一個示範
const SAME = { incdb: 'incline', cablepull: 'straight', cablerow: 'row', bbrdl: 'rdl', hipm: 'abduct', dbcurl: 'curl', trim: 'pushdown', hangleg: 'hang', wristup: 'wrist' };
export const demoOf = id => (POSES[id] ? id : SAME[id]);

// ---------- 要領：起始、動作、常犯的錯 ----------
const HOW = `
rowm|胸口貼住墊子，腳踩穩，身體完全不動|手肘往後帶過身體，把手到肚子旁邊|回去時肩膀往前伸，讓重量把背拉長；拳頭不要握太緊
smithsquat|腳往前站一點，身體微微往後靠著槓|往下蹲到大腿跟地面平行或更低，膝蓋跟腳尖同方向|站起來不要鎖死；身體往前倒就會變成練臀
smithohp|坐直，槓落在臉的前面一點點|從鎖骨往上推，手肘快打直就好|身體往後仰就會變成練上胸，重量先降下來
incsmith|椅背調斜約 30 度，椅子移到槓會落在鎖骨下面|手肘往鎖骨方向放，拳頭在手肘正上方|放到上胸有被拉開的感覺；安全擋先調好
smithbench|椅子擺在槓的正下方，放下來要落在胸口中間偏下|槓的路線是固定的，專心讓胸出力|放到槓快碰到胸口再推，安全擋先調好
incbb|椅背調斜約 30 度，超過 45 度會變成練肩膀|手肘往鎖骨方向放，拳頭保持在手肘正上方|放到上胸有被拉開的感覺，再往斜上方推
incm|握把對齊上胸，肩膀不要聳|往斜上方推，手肘不要被機器卡得不舒服|慢慢放到最深；肩膀內側會痛就換別台
lowfly|滑輪放低，手肘微彎固定|從大腿旁往鎖骨前方捧上來，停一下|身體站穩，不要前後晃
rearm|椅子調到手臂能水平，肩膀往下放|手臂打直往兩側打開，手握外側一點行程更長|不要彎手肘、不要用腰甩
cablerear|左右手交叉抓對面的滑輪|手臂打直，像展開翅膀往後打開|慢慢回來，手不要先出力
shrug|手自然垂下，身體站直|肩膀往耳朵抬，停一下|慢慢放到最低，不要轉肩膀
smithshrug|槓調低，手比肩膀寬一點|肩膀往上往後抬，停一下|慢慢放到最低，手臂不要彎
closepull|窄把手，大腿卡緊|手肘往口袋方向拉，肩胛往下|回去時讓重量把背拉長，手不要完全放鬆
tbar|屁股往後坐，上身盡量跟地面平行|手肘往後帶，想像肩胛中間夾住一張紙鈔|越重腰的壓力越大，身體站起來就是太重
invrow|抓住低的槓，身體一直線|胸口往槓拉，手肘夾近身體|太難就把身體站直一點
hack|背貼好，腳放低一點練腿前，放高一點練臀|第二個腳趾、膝蓋、髖關節同一條線|蹲到自己控制得住的最深，不要彈
hipthrust|上背靠在椅邊，槓墊在骨盆上|腳跟踩地把骨盆頂平，停 1 秒|下巴收著，腰不要往後折；有機器或史密斯就用那個，比較好專心
kickback|手扶穩，身體微微前傾|用屁股把腿往後推|腰不要跟著折，慢慢放回來
incurl|椅背調斜，手臂垂在身體後面一點，用輕的|手肘不動，往上彎|慢慢放到打直，這時二頭拉得最長
preacher|手肘整段貼在斜墊上，腋下卡住|往上彎，停一下|放到快打直就好；墊子是幫你專心，不是用來借力
wrist|前臂靠在大腿上，手掌朝上|放到手指快鬆開，再捲回來|用很輕的，做到痠
kneeraise|抓穩單槓，肩膀往下壓|把骨盆往上捲，不是只抬大腿|手會先沒力就改坐在椅子上做
benchleg|坐在椅子前緣，手撐後面|肚子出力，把膝蓋往胸口收|慢慢伸直，腳不要碰地
vup|躺平，手腳伸直|手和腳一起往中間靠，胸口往肚子捲|腰會痠就把膝蓋彎起來
wristup|前臂靠在大腿上，手掌朝下|手背往上抬，停一下|這塊很小，用很輕的就好
ohcable|背對滑輪，一腳前一腳後，繩子舉過頭|手肘固定，往前伸直|回去時讓三頭拉到最長，腰不要拱
hammer|掌心相對，手肘固定在身體兩側|往上彎，手腕保持直|慢慢放，身體不要晃
glutem|背貼好，墊子壓在骨盆上|用屁股把骨盆頂平，停 1 秒|慢慢放回去，腰不要往後折
calfm|前腳掌踩穩|腳跟抬到最高，停 1 秒|慢慢放到底，讓小腿拉長
bench|肩胛穩住，握到拳頭在手肘正上方，腳踩穩地板|槓放到胸口中間偏下，不要只放一半，也不要彈胸口|保護架調到胸口上面一點點，或請人在旁邊
dbbench|肩胛穩住，腳踩穩地板|啞鈴放到胸口兩側，拳頭保持在手肘正上方|推到手臂快打直就好，不用互撞
incline|椅背調斜約 30 度，超過 45 度會變成練肩膀|手肘往鎖骨方向放，拳頭保持在手肘正上方|往上推，背和屁股不要離開椅子
chestpress|調椅子，讓把手對齊胸口中間|背貼著椅背往前推，肩膀不要聳起來|慢慢放到最深；肩膀內側有壓力就調椅子
assdip|膝蓋跪穩墊子，插越重的格子越輕鬆|往下到上臂跟地面平行，再撐上來|先一腳踩穩踏板，讓重量慢慢回去，再放下另一腳
dip|肩膀往下壓，身體微微前傾|往下到上臂跟地面平行就好|肩膀前面會痛就換別的動作
pushup|手比肩膀寬一點，從頭到腳一直線|往下到胸口快碰地，手肘往斜後方|撐不住就改成膝蓋著地
dbfly|躺在椅子上，用 3 到 6 公斤就好|手肘微彎，像抱大樹一樣往兩側打開到最開|回到上面靠攏那段沒有阻力，不用停
flym|調椅子，讓把手跟胸口一樣高|手肘微彎，角度固定，往中間合起來，停一下|慢慢打到最開；手肘一彎一伸就變成在推了
cablefly|一腳前一腳後站穩，手肘微彎|往胸口中間合起來，停一下，身體不要前後晃|慢慢打開；站不穩就先用蝴蝶機
ohp|屁股夾緊，腰不要往後仰|推到頭頂，槓在肩膀的正上方|下來時經過額頭前面，慢慢回到鎖骨
dbohp|背貼椅背坐直，手肘放在身體前面一點|拳頭在手肘正上方，往上推到快打直|慢慢放到肩膀拉到最長；腰拱起來就是太重
shoulderm|調椅子，讓把手跟肩膀一樣高|背貼椅背往上推，手肘快鎖死就停|慢慢放到最低；身體往後仰會變成練上胸
lateral|手在身體前面一點點，手肘微彎|往兩側抬到肩膀高度，要能停 2 秒，停不住就太重|站著會甩就改成坐著，腳往前踩穩
cablelat|手肘微彎，往外側抬到肩膀高度|肩膀不要聳起來|慢慢放，不要讓重量把手拉回去
facepull|左右手交叉抓對面的滑輪，用很輕的重量|往臉的兩側打開，再把拳頭往後轉|後面變成手臂在出力，就是太重；想練後三角優先用反向蝴蝶機
rearfly|屁股往後坐，上身前傾，背打直|手肘微彎，往兩側打開|用很輕的重量，不要甩
latpull|大腿卡緊，從頭到尾腰不要動|肩胛先往下沉，手肘往身體兩側拉，拉到底停一下|慢慢回去，讓重量把背拉長；一直後仰是下背在做
pullup|從手臂打直開始，先把肩膀往下壓|想著頭頂找天花板、手肘找身體，下巴過槓|拉不起來就用輔助機，或踩上去只練慢慢放下
asspull|膝蓋跪穩墊子，插越重的格子越輕鬆|肩胛先往下沉，手肘往下拉，下巴過把手|先一腳踩穩踏板，讓重量慢慢回去，再放下另一腳
straight|身體微微前傾，手臂幾乎打直|從眼睛高度往下壓到大腿前面|用背出力，不是用手臂
row|坐穩，背打直，腰不要跟著前後晃|手肘往後帶過身體，把手到肚臍|放回去時肩膀往前伸，把背拉長
bbrow|屁股往後坐，上身盡量跟地面平行，手握到手臂貼得到身體|手肘往後帶，槓往肚臍拉|用兩三秒放到最長；下背或腿先沒力，就改趴在斜椅上划
dbrow|一手撐椅子，兩腳一前一後站，上身盡量跟地面平行|手肘往屁股的方向拉，放下時肩膀往前伸|身體不要跟著轉，轉的時候是腰在拉
squat|槓放在上背，不是脖子上|膝蓋往前、屁股往後坐下去，膝蓋跟腳尖同方向|蹲到骨盆快捲起來就停，再快速站起來；蹲重的要架保護槓
goblet|啞鈴直立，抱在胸口|往下坐，膝蓋跟腳尖同方向|腳跟不要離地
bwsquat|腳與肩同寬，腳尖微微朝外|屁股往後往下坐，膝蓋跟腳尖同方向|腳跟不要離地
legpress|背和屁股貼緊椅墊，第二個腳趾對準膝蓋|放到屁股快翹起來就停；腳放低練腿前多，放高放寬練臀多|往上推，膝蓋不要完全鎖死
bss|後腳背放在椅子上，前腳站遠一點，重心在前腳上方|垂直往下，前腳腳跟踩穩|先空手練穩，再拿啞鈴；另一隻腳別幫太多忙
lunge|往前跨一大步|後膝往下靠近地面，前膝跟腳尖同方向|前腳用力站回來，左右輪流
deadlift|槓在腳掌中間的正上方，貼近小腿|背打直，先把槓拉緊，再用腳推地板|站直就好，不要往後仰；背會拱就減重量
rdl|腳站近一點，膝蓋微彎不變，屁股往後推到最遠|槓貼著腿慢慢往下，到大腿後側拉緊就好，不用碰地|背全程打直，站直就停，不要往後折腰
dbrdl|膝蓋微彎不變，屁股往後推到最遠|啞鈴在腿的前面慢慢往下，到大腿後側拉緊就好|離腿遠一點會更有感，輕的就夠；背全程打直
backext|墊子上緣在骨盆下面一點，先夾住屁股再下去|背打直，抬到跟腿成一直線就停|覺得都是下背在做，就把膝蓋微彎、放慢一點
bridge|躺著，腳掌踩在膝蓋下方|夾屁股抬起骨盆，膝蓋到肩膀一直線|停 1 秒，不要用腰去頂
legext|椅背往後調一點，背和屁股貼好，膝蓋對準轉軸|往上伸直，腳踝放鬆，不要勾腳尖|放下 2 秒放到最深；推不上去也不要甩
legcurl|膝蓋對準機器的轉軸，滾筒在腳踝上方|腳跟往屁股勾，腳踝放鬆，小腿才不會搶|骨盆貼著墊子；坐姿和趴姿都有的話，先選坐姿
abduct|背貼椅背坐好，手扶著就好，不要幫忙|膝蓋往外推開，停一下|慢慢合起來；能輕鬆超過 15 下再加重
calf|腳掌前半踩穩|腳跟抬到最高，停 1 秒|慢慢放到底
curl|手肘固定在身體兩側，手腕打直|往上彎，肩膀不要跟著抬|慢慢放到手臂打直，身體不要晃
bbcurl|手肘固定在身體兩側|往上彎，手腕保持直|慢慢放到手臂打直，腰不要往後仰
cablecurl|手肘固定在身體兩側|往上彎，停一下|慢慢放，不要讓重量把手拉下去
curlm|調椅子，腋下貼著墊子|往上彎，停一下|慢慢放到手臂快打直
pushdown|手肘夾在身體兩側不動|往下壓到手臂打直|慢慢回到手肘 90 度
ohext|雙手握一支啞鈴，舉到頭頂|手肘朝前，彎到頭的後面|往上伸直，腰不要拱
hang|抓穩單槓，肩膀往下壓|把骨盆往上捲，不是只抬腿，不要甩|太難就抬膝蓋；手先沒力就改坐在椅子上做
crunch|手交叉放胸前，下背貼地|一節一節捲起來，讓胸口靠近肚子|脖子不要出力；腰痠就夾住屁股、動作做小一點
plank|手肘在肩膀正下方|肚子和屁股夾緊，身體一直線|腰開始往下掉就休息
cablecrunch|跪好，繩子固定在頭的兩側|肚子出力，把上身往下捲|屁股不要往後坐
abm|調好椅子，抓穩把手|用肚子把上身往下捲|慢慢放回來
tread|夾好安全扣，先慢走 2 分鐘|眼睛看前面，不要一直抓扶手|結束前慢走到不喘再停
bike|座椅調到：踩到最低點時膝蓋還微彎|肩膀放鬆|阻力調到講話有點喘
ellip|整個腳掌踩滿踏板|身體站直，手腳一起出力|阻力調到講話有點喘
rower|順序是腳蹬、身體後仰、手拉|回去反過來：手、身體、腳|背打直，不要用腰甩
stair|站直，手輕輕扶就好|整個腳掌踩在踏板上|跟不上就降一級
jack|腳打開時，手舉過頭|輕輕落地，膝蓋微彎|不方便跳就改成左右踏步
climber|手撐直，身體一直線|膝蓋輪流往胸口收|屁股不要翹高
armcircle|手打平，往前畫圈，一半時間後往後|圈圈由小到大|肩膀放鬆
catcow|四足跪姿，手在肩膀下方|吸氣塌腰看前面，吐氣拱背看肚子|跟著呼吸慢慢來
birddog|四足跪姿，肚子用力|一手往前、對側的腳往後伸直|身體不要晃，左右輪流
child|屁股坐向腳跟，額頭靠地|手往前伸，慢慢深呼吸|膝蓋不舒服就在屁股下墊枕頭
downdog|手腳撐地，屁股往上推|膝蓋可以彎，先把背拉長|腳跟慢慢往地板踩
cobra|趴著，手放在肩膀旁邊|輕輕推起胸口，骨盆留在地上|腰不舒服就放低
hipflex|後腳膝蓋著地，前腳踩穩|骨盆往前推，感覺後腳大腿根部拉開|上身保持直立
hamstring|坐著腳伸直，膝蓋可以微彎|從骨盆往前折，手往腳的方向|拉到緊就好，不要彈
quad|一手扶牆，另一手抓同側的腳背|膝蓋靠攏，腳跟往屁股|身體站直，不要往前倒
chestopen|站在門框中間，手肘 90 度靠在兩側|身體慢慢往前，感覺胸口拉開|肩膀不要聳起來
sidebend|手舉高，身體往旁邊彎|左右慢慢換|不要往前倒`;
const CUES = Object.fromEntries(HOW.trim().split('\n').map(r => { const [k, ...v] = r.split('|'); return [k, v]; }));
export const cuesOf = id => CUES[id] || CUES[demoOf(id)];   // 自己有寫要領就用自己的，沒有才用同一個姿勢的那份
