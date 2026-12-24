// 兩個立體角色：松鼠（你）和狗（教練阿鐵）。尺寸單位：全身大約 4.4 高，腳底 y = 0，z 朝向你
import { at, chain, egg, limb, mix, mul, ring, spot } from './figure.js';

export const LOOP = 2.4, W = Math.PI * 2 / LOOP;   // 所有動作都是 2.4 秒一圈的倍數，做成快照輪播才接得起來
const INK = '#2B2233'; export const G = (m, x, y, z, a, b, c) => mul(m, at(x, y, z, a, b, c));
// 眼睛：眨眼就壓扁；look 讓亮點跟著看的方向跑
const eyes = (m, x, y, z, s, blink, side) => [-1, 1].flatMap(k => blink > .5 ? [egg(G(m, k * x, y - .04, z + .03, 0, k * 14, k * -6), [s, .035, .06], INK, { skip: 0 })] : [egg(G(m, k * x, y, z, -4, k * 20), [s, s * 1.32, s * .62], INK, { gloss: .9, skip: 0 }), egg(G(m, k * x - .045 + side * .03, y + s * .5, z + s * .56), [s * .34, s * .38, s * .2], '#FFFFFF', { glow: .7, skip: 0 }), egg(G(m, k * x + .055 + side * .03, y - s * .42, z + s * .5), [s * .17, s * .17, s * .1], '#FFFFFF', { glow: .5, skip: 0 })]);
// 嘴：兩個小半圓。talk 0 到 1 是張嘴的程度
const mouth = (m, y, z, r, talk, c) => [...[-1, 1].map(k => ring(G(m, k * r, y, z, 90), [r, r * .19, r], c, { clip: [0, 0, -1, .005], skip: 0 })), ...(talk > .05 ? [egg(G(m, 0, y - r * .95 - talk * .05, z - .06), [r * .92, r * (.5 + talk * 1.1), .1], '#7A2E3A', { skip: 0 }), egg(G(m, 0, y - r * 1.25 - talk * .14, z - .01), [r * .62, r * .5 * talk + .02, .07], '#F08A8A', { skip: 0 })] : [])];

// o：turn 左右看、nod 上下看、tilt 歪頭（度）；t 秒；talk、blink 0 到 1；wag 尾巴搖多快
export function dog({ t = 0, turn = 0, nod = 0, tilt = 0, talk = 0, blink = 0, wag = 1, hop = 0, hold = 0 } = {}) {
  const coat = '#FFF3E0', patch = '#D08A4A', pink = '#F2B09C', b = Math.sin(t * W) * .018, root = at(0, hop, 0), H = G(root, 0, 2.06 + b, .02, -nod, turn, -tilt), C = G(H, 0, .98, .05), hs = [1.2, 1.04, 1.02], parts = [];
  const body = G(root, 0, 1.16, 0), bs = [.86, 1.02 + b, .76], arms = [], feet = []; let grip;
  parts.push(egg(body, bs, coat, { skip: 1 }), egg(body, bs.map(v => v * 1.012), patch, { skip: 1, clip: [.62, -.42, .66, -.42] }));   // 屁股旁邊一塊棕色
  for (const k of [-1, 1]) {
    parts.push(egg(G(root, k * .43, .2, .2, 0, k * 8), [.35, .21, .47], '#FFFFFF')); for (const x of [-.1, .1]) parts.push(limb(root, [k * .43 + x, .17, .655], .018, [k * .43 + x, .29, .625], .018, mix(coat, '#B99A80', .6)));
    const up = k > 0 ? hold : 0, A = G(root, k * .8, 1.86, .06, -14 - up * 62, 0, k * (20 - up * 8 + Math.sin(t * W) * 1.5)); parts.push(limb(A, [0, 0, 0], .25, [0, -.66, 0], .21, coat), egg(G(A, 0, -.82, .02), [.25, .24, .27], '#FFFFFF')); arms.push({ m: A, k, r: .25 }); feet.push({ m: G(root, k * .43, 0, .2, 0, k * 8), w: .36, l: .48, r: .37 }); if (k > 0) grip = at(...spot(A, [0, -.86, .1]));
  }
  const tl = G(root, .12, .78, -.6, 0, 0, Math.sin(t * W * 4) * 13 * wag); parts.push(...chain(tl, [[0, 0, 0, .2], [.62, .1, -.2, .24], [1.02, .55, -.26, .26], [1.06, 1.02, -.24, .24]], coat), ...chain(tl, [[1.06, 1.02, -.24, .245], [.8, 1.28, -.18, .2], [.52, 1.16, -.12, .13]], patch));   // 台灣犬的捲尾巴
  // 頭：右眼一塊棕色、一耳立一耳折
  parts.push(egg(C, hs, coat, { skip: 0 }), egg(C, hs.map(v => v * 1.008), patch, { skip: 0, clip: [-.5, -.3, -.8, -.84] }));
  for (const k of [-1, 1]) parts.push(egg(G(C, k * .5, -.36, .36, 0, k * 20), [.56, .42, .5], coat, { skip: 0 }));
  parts.push(egg(G(C, 0, -.24, .82), [.5, .38, .4], '#FFFFFF', { skip: 0 }), egg(G(C, 0, -.03, 1.19, -10), [.185, .13, .11], '#3A2B33', { gloss: .8, skip: 0 }), limb(C, [0, -.14, 1.215], .022, [0, -.27, 1.215], .02, INK, { skip: 0 }), ...mouth(C, -.27, 1.2, .125, talk, INK), ...eyes(C, .47, .1, .9, .155, blink, turn / 40));
  for (const k of [-1, 1]) parts.push(egg(G(C, k * .8, -.13, .73, 0, k * 44), [.16, .095, .05], pink, { skip: 0 }));
  const ear = G(C, -.66, .72, -.05, -6, 14, 14 + Math.sin(t * W) * 2), S = { S: [1, 1, .52], skip: 0, ear: 1 }; parts.push(limb(ear, [0, 0, 0], .36, [-.06, .78, 0], .1, coat, S), limb(ear, [0, .06, .2], .22, [-.045, .66, .13], .06, pink, S));
  const fold = G(C, .68, .7, -.05, -4, -12, -20 - Math.sin(t * W + 1) * 2); parts.push(limb(fold, [0, 0, 0], .36, [.04, .42, 0], .26, patch, S), limb(fold, [.04, .44, .06], .25, [.2, .16, .68], .11, mix(patch, '#6A3A1C', .22), { S: [1, 1, .62], skip: 0, ear: 1 }));
  return { parts, orb: [{ m: C, r: 1.08 }, { m: body, r: .84 }], view: { side: .1, size: 5.35, look: 2.28 }, A: { kind: 'dog', root, head: C, hs, body, bs, arms, feet, grip, t, waist: { m: G(root, 0, .98, 0), x: .9, z: .81 }, neck: { m: G(root, 0, 2.08, 0, 5), x: .66, z: .62 }, tag: G(root, 0, 1.8, .82, -14), chest: { y: 1.5, z: .78, w: 1 },
    shell: (c, o = {}) => [egg(body, bs.map(v => v * (o.k || 1.055)), c, { skip: 1, clip: [0, -1, 0, o.long ? .8 : .46], box: [0, .16, 1.02, .66], ...o.x })],
    sleeve: (c, long, cuff) => arms.flatMap(({ m }) => [limb(m, [0, .02, 0], .295, [0, long ? -.6 : -.26, 0], long ? .255 : .285, c), ...(cuff ? [ring(G(m, 0, long ? -.62 : -.36, 0), [.21, .06, .21], cuff, { tall: 1.4 })] : [])]) } };
}

// 松鼠的頭：C 是頭的中心。動作示範也用這顆，所以分出來
const FUR = '#C67C3E', DEEP = '#8E5228', CREAM = '#FBE4C2'; export const COAT = { fur: FUR, deep: DEEP, cream: CREAM };
export function noggin(C, { t = 0, turn = 0, talk = 0, blink = 0, full = 0 } = {}) {
  const parts = [], fur = FUR, deep = DEEP, cream = CREAM;
  parts.push(egg(C, [1.2, 1, 1], fur, { skip: 0 })); for (const k of [-1, 1]) parts.push(egg(G(C, k * (.4 + .1 * full), -.34, .55), [.5 + .15 * full, .4 + .13 * full, .48 + .08 * full], cream, { skip: 0 }));
  for (const k of [-1, 1]) { const e = G(C, k * .7, .68, -.04, -4, k * -14, k * -(16 + Math.sin(t * W + k) * 1.5)), S = { S: [1, 1, .55], skip: 0, ear: 1 }; parts.push(limb(e, [0, 0, 0], .33, [k * .08, .7, 0], .1, fur, S), limb(e, [0, .05, .2], .2, [k * .06, .56, .14], .06, '#EBA48C', S), limb(e, [k * .06, .6, 0], .13, [k * .2, 1.0, 0], .02, deep, S)); parts.push(egg(G(C, k * (.86 + .06 * full), -.06, .67, 0, k * 50), [.14, .085, .05], '#F0967C', { skip: 0 })); }
  parts.push(limb(C, [-.1, .9, .3], .13, [.12, 1.22, .34], .03, deep, { skip: 0 }), limb(C, [.12, .9, .3], .12, [.32, 1.12, .32], .03, deep, { skip: 0 }), ...eyes(C, .46, .1, .87, .15, blink, turn / 40));
  for (const k of [-1, 1]) parts.push(limb(C, [k * .3, .43, .93], .034, [k * .62, .5, .8], .028, deep, { skip: 0 }));
  parts.push(egg(G(C, 0, -.12, 1.04, -8), [.12, .085, .08], INK, { gloss: .8, skip: 0 }), ...mouth(C, -.3, 1.0, .1, talk, '#7A4526'), egg(G(C, 0, -.44 - talk * .04, .97), [.085, .09, .035], '#FFFFFF', { e: [.4, .4], skip: 0 }));
  return parts;
}
// g：各部位 0 到 1 的肌肉量，練哪裡就大哪裡
export function squirrel({ t = 0, turn = 0, nod = 0, tilt = 0, talk = 0, blink = 0, hop = 0, hold = 0, g = {} } = {}) {
  const q = { chest: 0, back: 0, legs: 0, shoulder: 0, arms: 0, core: 0, cheek: 0, ...g }, { fur, deep, cream } = COAT, b = Math.sin(t * W) * .02, root = at(0, hop, 0), parts = [];
  const wide = .7 + .36 * q.back, chest = G(root, 0, 1.72 + b, 0), cs = [wide, .6, .52 + .1 * q.chest], hips = G(root, 0, 1.06, 0), ps = [.62 + .06 * q.core, .56, .52], sx = wide + .1 + .12 * q.shoulder, sy = 2.0 + b;
  // 尾巴：一大團，尖端往外捲
  const sway = G(root, 0, 0, 0, 0, 0, Math.sin(t * W - 1) * 1.6), tail = [[.3, .62, -.5, .34], [.95, .6, -.8, .56], [1.5, 1.1, -.9, .74], [1.74, 1.9, -.9, .82], [1.6, 2.72, -.86, .76], [1.2, 3.3, -.8, .58], [.92, 3.36, -.72, .4]]; parts.push(...chain(sway, tail, deep), ...chain(sway, tail.map(([x, y, z, r]) => [x, y, z + r * .52, r * .58]), fur));
  parts.push(limb(root, [0, 1.72 + b, 0], .5, [0, 1.1, 0], .5, fur, { S: [1.12, 1, .96], skip: 1 }), egg(chest, cs, fur, { skip: 1 }), egg(hips, ps, fur, { skip: 1 }), egg(G(root, 0, 1.44, .13), [.44 + .04 * q.core, .56, .42], cream, { skip: 1 }));
  for (const k of [-1, 1]) parts.push(egg(G(root, k * (.27 + .06 * q.chest), 1.86 + b, .38 + .03 * q.chest, -8, k * 14), [.29 + .13 * q.chest, .2 + .1 * q.chest, .13 + .13 * q.chest], mix(fur, cream, .46), { skip: 1 }));
  if (q.core > .15) { const c = mix(cream, deep, .34), n = q.core > .55 ? 3 : 2, z = .588; parts.push(limb(root, [0, 1.62, z], .014, [0, 1.62 - n * .15, z - .02], .014, c, { skip: 1 })); for (let i = 1; i < n + 1; i++) parts.push(limb(root, [-.19, 1.64 - i * .15, z - .045], .013, [.19, 1.64 - i * .15, z - .045], .013, c, { skip: 1 })); }
  // 腿和腳
  const lr = .3 + .13 * q.legs, foot = .4 + .08 * q.legs;
  for (const k of [-1, 1]) parts.push(limb(root, [k * .3, .86, 0], lr, [k * foot, .3, .02], .2 + .06 * q.legs, fur), egg(G(root, k * (foot + .03), .15, .12, 0, k * 10), [.26, .15, .4], deep));
  const bottom = (c, d, long, tall) => [...[-1, 1].map(k => limb(root, [k * .29, .9, 0], lr + .06, long ? [k * foot, .36, .02] : [k * (foot - .03), .62, .02], long ? .26 + .06 * q.legs : lr + .04, c, { skip: 1 })), egg(G(root, 0, .98, .01), [ps[0] * 1.13, .5, ps[2] * 1.14], c, { skip: 1, clip: [0, 1, 0, .25] }), ring(G(root, 0, 1.22, .01), [ps[0], .055, ps[2] * 1.02], d, { skip: 1, tall })];
  // 手臂：秀二頭肌；拿東西時右手放到前面
  const ar = .21 + .12 * q.arms, arms = []; let grip;
  for (const k of [-1, 1]) {
    const up = k > 0 ? hold : 0, S = [k * sx, sy, 0], E = [k * (sx + .56 + .12 * q.arms - up * .3), sy - .1 - up * .42, up * .16], F = [k * (sx + .66 + .12 * q.arms - up * .5), sy + .62 - up * .72, .08 + up * .62], M = S.map((v, i) => (v + E[i]) / 2);
    parts.push(egg(G(root, ...S), [.26 + .17 * q.shoulder, .25 + .15 * q.shoulder, .25 + .12 * q.shoulder], fur), limb(root, S, ar + .02, E, ar, fur), egg(G(root, M[0], M[1] + (.05 + .12 * q.arms) * (1 - up), .04), [.25 + .1 * q.arms, .16 + .19 * q.arms, .2 + .08 * q.arms], fur), limb(root, E, ar * .92, F, ar * .74, fur), egg(G(root, F[0], F[1] + .16 * (1 - up), F[2] + .1 * up), [.23, .21, .22], fur)); arms.push({ k, S, E, F, r: ar }); if (k > 0) grip = G(root, F[0], F[1] + .16 * (1 - up), F[2] + .1 * up);
  }
  const H = G(root, 0, 2.2 + b, 0, -nod, turn, -tilt), C = G(H, 0, .98, .06), hs = [1.2, 1, 1], full = q.cheek;
  parts.push(...noggin(C, { t, turn, talk, blink, full }));
  return { parts, bottom, view: { side: .36, size: 5.6, look: 2.32 }, orb: [{ m: C, r: 1.04 }, { m: chest, r: .62 }], A: { kind: 'squirrel', root, head: C, hs, body: chest, bs: cs, arms, grip, t, feet: [-1, 1].map(k => ({ m: G(root, k * (foot + .03), 0, .12, 0, k * 10), w: .3, l: .46, r: lr + .1 })), waist: { m: G(root, 0, 1.27, .02), x: ps[0] * 1.09, z: ps[2] * 1.18 }, neck: { m: G(root, 0, 2.2 + b, .02, 8), x: .5 + .1 * q.back, z: .46 }, tag: G(root, 0, 1.92 + b, .6 + .12 * q.chest, -12), chest: { y: 1.74, z: .62 + .14 * q.chest, w: .9 },
    shell: (c, o = {}) => [egg(G(root, 0, 1.7 + b, .02), [cs[0] + .07, .66, .6 + .15 * q.chest], c, { skip: 1, box: [0, .03, .98, .64], ...o.x }), egg(G(root, 0, 1.36, .02), [Math.min(cs[0] + .02, .82), .52, .6], c, { skip: 1, clip: [0, -1, 0, o.long ? .5 : .14], e: [.7, 1], ...(o.x?.wrap ? o.x : {}) })],
    sleeve: (c, long, cuff) => arms.flatMap(({ S, E, F, r }) => { const M = S.map((v, i) => v + (E[i] - v) * .62); return [egg(G(root, ...S), [.31 + .17 * q.shoulder, .3 + .15 * q.shoulder, .3 + .12 * q.shoulder], c), ...(long ? [limb(root, S, r + .1, E, r + .06, c), egg(G(root, (S[0] + E[0]) / 2, (S[1] + E[1]) / 2 + .06, .03), [.3, .24 + .2 * q.arms, .26 + .07 * q.arms], c), limb(root, E, r + .05, F.map((v, i) => E[i] + (v - E[i]) * .86), r * .8 + .04, c)] : [limb(root, S, r + .11, M, r + .12, c)]), ...(cuff ? [limb(root, ...(long ? [F.map((v, i) => E[i] + (v - E[i]) * .8), r * .82 + .06, F.map((v, i) => E[i] + (v - E[i]) * .94), r * .8 + .06] : [M, r + .13, M.map((v, i) => v + (E[i] - S[i]) * .05), r + .13]), cuff)] : [])]; }) } };
}
