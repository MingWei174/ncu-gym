// 動作示範用的立體零件：把骨架變成果果，加上器材。全部用 figure.js 的橢圓、圓角方塊、膠囊拼
import { COAT, noggin } from './cast.js';
import { at, chain, egg, limb, mix, mul, spot } from './figure.js';
import { add, between, dir, front, sub, unit } from './rig.js';

const I = at(), WORN = '#7A3B9A', SHOE = '#FFFFFF', HOT = '#E8412F', scale = k => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1], G = (m, x, y, z, a, b, c) => mul(m, at(x, y, z, a, b, c));
export const INK = '#2E2947', STEEL = '#A9AFC0', FRAME = '#565C74', RED = '#E2574C', PAD = '#3A3354', MAT = '#6FA5CF';

// ---------- 果果。hot：這個動作練到的肌肉，會變紅；k 是用力的程度 0 到 1 ----------
export function body(j, g, hot = [], k = 0, t = 0) {
  const { fur, deep, cream } = COAT, parts = [], red = mix(fur, HOT, .5 + .4 * k), put = (...a) => parts.push(...a), sides = [0, 1], m = i => (i ? 1 : -1), has = x => hot.includes(x);
  // 尾巴：站著翹在後面，坐著躺著就放到旁邊，才不會穿過椅子
  const T = { up: [[0, -.02, -.34, .17], [0, -.1, -.8, .3], [0, .22, -1.24, .4], [0, .9, -1.42, .44], [0, 1.52, -1.24, .38], [0, 1.8, -.92, .22]], side: [[.34, -.06, -.12, .17], [.8, -.14, -.24, .28], [1.32, .04, -.34, .36], [1.62, .6, -.36, .38], [1.5, 1.12, -.3, .3], [1.2, 1.32, -.22, .18]], low: [[.32, -.08, 0, .16], [.85, -.2, -.06, .26], [1.4, -.24, -.1, .32], [1.95, -.12, -.06, .32], [2.3, .16, .1, .22]] }[j.tail].map(([x, y, z, r]) => [j.P[0] + x, Math.max(r + .03, j.P[1] + y + Math.sin(t * 2) * .03 * r), j.P[2] + z, r]);
  put(...chain(I, T, deep, { skip: 2 }, 4), ...chain(I, T.map(([x, y, z, r], i) => (i < 2 ? [x, y, z, r * .5] : [x - (j.tail === 'up' ? 0 : .1), y + r * .1, z + r * .5, r * .62])), fur, { skip: 2 }, 4));
  // 軀幹
  const w = .54 + .12 * g.back, c = .38 + .1 * g.chest;
  put(limb(I, j.P, .45, j.M, .44, fur, { skip: 2 }), limb(I, j.M, .44, spot(j.Bc, [0, .3, 0]), .47, fur, { skip: 1 }), egg(G(j.Bc, 0, .42, 0), [w, .52, c], fur, { skip: 1 }), egg(G(j.Bc, 0, .66, -.02), [w * .92, .26, .32], fur, { skip: 1 }), limb(I, spot(j.Bc, [0, .8, 0]), .26, j.head, .3, fur, { skip: 1 }));
  put(limb(I, spot(j.Bp, [0, .34, .2]), .32, spot(j.Bc, [0, .02, .2]), .32, cream, { skip: 2 }), limb(I, spot(j.Bc, [0, .02, .2]), .32, spot(j.Bc, [0, .4, .14]), .25, cream, { skip: 1 }));
  put(egg(G(j.Bp, 0, -.05, 0), [.54, .4, .5], WORN, { skip: 2 }), egg(G(j.Bp, 0, .22, 0), [.49, .09, .485], '#5A2875', { skip: 2, e: [.6, 1] }));
  if (has('chest')) for (const s of [-1, 1]) put(egg(G(j.Bc, s * .25, .42, c - .06, -4, s * 18), [.27, .22, .13], red, { skip: 1 }));
  if (has('upper')) for (const s of [-1, 1]) put(egg(G(j.Bc, s * .23, .62, c - .13, -24, s * 14, s * 12), [.27, .13, .12], red, { skip: 1 }));
  if (has('lats')) for (const s of [-1, 1]) put(egg(G(j.Bc, s * (w - .12), .2, -.12, 0, s * -20, s * -12), [.17, .44, .29], red, { skip: 1 }));
  if (has('mid')) for (const s of [-1, 1]) put(egg(G(j.Bc, s * .19, .46, -.3, 8, 0, s * -14), [.18, .3, .12], red, { skip: 1 }));
  if (has('traps')) for (const s of [-1, 1]) put(limb(j.Bc, [s * .1, .98, -.1], .13, [s * .44, .8, -.05], .15, red, { skip: 1 }));
  if (has('abs')) put(limb(I, spot(j.Bp, [0, .32, .3]), .25, spot(j.Bc, [0, .02, .3]), .25, red, { skip: 2 }), limb(I, spot(j.Bc, [0, .02, .3]), .25, spot(j.Bc, [0, .2, .28]), .23, red, { skip: 1 }));
  if (has('waist')) for (const s of [-1, 1]) put(egg(G(j.Bp, s * .36, .5, .06), [.14, .32, .26], red, { skip: 2 }));
  if (has('low')) for (const s of [-1, 1]) put(egg(G(j.Bp, s * .15, .5, -.32), [.12, .34, .14], red, { skip: 2 }));
  if (has('glutes')) for (const s of [-1, 1]) put(egg(G(j.Bp, s * .25, -.06, -.27), [.26, .3, .24], mix(WORN, HOT, .55 + .4 * k), { skip: 2 }));
  if (has('hipside')) for (const s of [-1, 1]) put(egg(G(j.Bp, s * .42, .06, -.04), [.2, .27, .33], mix(WORN, HOT, .55 + .4 * k), { skip: 2 }));
  // 手腳
  const ua = .19 + .07 * g.arms, sh = .27 + .1 * g.shoulder, th = .31 + .1 * g.legs;
  for (const i of sides) {
    const [S, E, H, hip, K, F] = [j.S[i], j.E[i], j.H[i], j.hip[i], j.K[i], j.F[i]], own = !j.on || (j.on === 'near' ? !i : i), v = front(S, E, H, [0, -.2, 1]), q = front(hip, K, F, spot(j.Bp, [0, 0, 1]).map((x, n) => x - j.P[n])), [f, toe] = j.foot[i];
    const delt = own && ['front', 'side', 'rear'].find(has);
    put(egg(at(...S), [sh, sh, sh], fur, { skip: 1 }), limb(I, S, ua + .03, E, ua, fur), limb(I, E, ua, H, .15 + .03 * g.arms, own && has('fore') ? red : fur), egg(at(...j.G[i]), [.19, .19, .19], fur)); if (j.G[i] !== j.H[i]) put(limb(I, H, .14, j.G[i], .14, fur));
    if (delt) { const o = { front: [.04, .06, .15], side: [.12, .07, 0], rear: [.03, .03, -.16] }[delt]; put(egg(mul(j.Bc, at(m(i) * (.56 + o[0]), .72 + (S[1] - spot(j.Bc, [m(i) * .56, .72, 0])[1]) + o[1], o[2])), [sh * .82, sh * .86, sh * .82], red, { skip: 1 })); }
    if (own && has('biceps')) put(limb(I, add(between(S, E, .34), v, .1), ua * .86, add(between(S, E, .8), v, .1), ua * .7, red));
    if (own && has('triceps')) put(limb(I, add(between(S, E, .24), v, -.1), ua * .9, add(between(S, E, .78), v, -.09), ua * .68, red));
    put(limb(I, hip, th, K, .22 + .04 * g.legs, fur), limb(I, K, .22 + .04 * g.legs, F, .145, fur), limb(I, add(between(K, F, .16), q, -.05), .19 + .04 * g.legs, add(between(K, F, .5), q, -.03), .15, fur), limb(I, hip, th + .05, between(hip, K, .46), th + .02, WORN, { skip: 2 }));
    if (own && has('quads')) put(limb(I, add(between(hip, K, .42), q, .15), th * .78, add(between(hip, K, .9), q, .07), .2, red));
    if (own && has('hams')) put(limb(I, add(between(hip, K, .36), q, -.15), th * .74, add(between(hip, K, .86), q, -.07), .19, red));
    if (own && has('calves')) put(limb(I, add(between(K, F, .14), q, -.09), .19, add(between(K, F, .52), q, -.07), .15, red));
    put(egg(mul(at(...F, -f, toe), at(0, -.06, .17)), [.18, .135, .33], SHOE, { skip: 3 + i }));
  }
  put(...noggin(mul(j.Hm, scale(.6)), { t, blink: (t + 1) % 3.3 < .12 ? 1 : 0 }));
  return { parts, orb: [{ m: j.Hm, r: .62 }, { m: G(j.Bc, 0, .4, 0), r: .46 }, { m: j.Bp, r: .42 }, { m: at(...j.F[0]), r: .24 }, { m: at(...j.F[1]), r: .24 }] };
}

// ---------- 器材的零件 ----------
// 圓角方塊：中心、寬高深、低頭幾度、左右轉幾度
export const box = (x, y, z, w, h, d, c, rx = 0, ry = 0, o) => egg(at(x, y, z, rx, ry), [w / 2, h / 2, d / 2], c, { e: [.16, .16], ...o });
export const rod = (a, b, r = .06, c = STEEL) => limb(I, a, r, b, r, c, { gloss: .3 });
// 圓盤：axis 是軸的方向
export const disc = ([x, y, z], r, h, c, axis = 'x', o) => egg(at(x, y, z, axis === 'z' ? 90 : 0, 0, axis === 'x' ? 90 : 0), [r, h, r], c, { e: [.22, 1], ...o });
const plate = (p, r, m = 1) => [disc(p, r, .1, RED, 'x', { gloss: .3 }), disc(add(p, [m * .06, 0, 0]), r * .58, .08, mix(RED, INK, .3)), disc(add(p, [m * .1, 0, 0]), .13, .07, STEEL, 'x', { gloss: .6 })];
// 槓鈴：通過兩手中間，左右各一片槓片。w 槓的一半長
export const barbell = (j, r = .62, w = 1.95, off = [0, 0, 0]) => { const c = add(between(j.G[0], j.G[1]), off); return [rod(add(c, [-w, 0, 0]), add(c, [w, 0, 0]), .055), ...[-1, 1].flatMap(m => plate(add(c, [m * (w - .3), 0, 0]), r, m))]; };
export const pole = (j, w = .9, r = .055, c = STEEL) => { const p = between(j.G[0], j.G[1]); return [rod(add(p, [-w, 0, 0]), add(p, [w, 0, 0]), r, c)]; };
// 啞鈴：axis 是握把的方向
export const bell = (p, axis = [1, 0, 0], k = 1) => { const u = unit(axis), end = m => add(p, u, m * .27 * k), out = m => add(p, u, m * .44 * k); return [rod(end(-1), end(1), .06), ...[-1, 1].map(m => limb(I, end(m), .21 * k, out(m), .19 * k, INK, { gloss: .25 }))]; };
export const bells = (j, axis, k) => [0, 1].flatMap(i => bell(j.G[i], typeof axis === 'function' ? axis(i) : axis, k));
export const line = (a, b, c = '#1F1B33') => limb(I, a, .022, b, .022, c);
export const grip = (p, axis = [0, 1, 0], c = INK) => { const u = unit(axis); return rod(add(p, u, -.2), add(p, u, .2), .06, c); };
// 椅墊：從 a 到 b 的長條，w 寬、h 厚；兩端 [y, z]，x 都是 0
export const pad = ([y0, z0], [y1, z1], w = .8, h = .2, c = PAD, x = 0) => { const L = Math.hypot(y1 - y0, z1 - z0), a = Math.atan2(y1 - y0, z1 - z0) * 180 / Math.PI; return egg(at(x, (y0 + y1) / 2, (z0 + z1) / 2, -a), [w / 2, h / 2, L / 2], c, { e: [.24, .24] }); };
// 沿著身體的椅背：m 是骨盆或胸口的座標，y0 到 y1 是背的範圍，z 負的在背後
export const slab = (m, y0, y1, z, w = .9, c = PAD) => egg(G(m, 0, (y0 + y1) / 2, z), [w / 2, (y1 - y0) / 2, .11], c, { e: [.24, .24] });
export const legs = (y, zs, x = .3) => zs.flatMap(z => [rod([-x, y, z], [-x - .08, .04, z], .055, FRAME), rod([x, y, z], [x + .08, .04, z], .055, FRAME)]);
export const post = (x, z, y0, y1, w = .16, c = FRAME) => box(x, (y0 + y1) / 2, z, w, y1 - y0, w, c);
// 重量片塔：面向 +x 或 -z 都看得到一疊鐵片；lift 是被拉起來多高
export const tower = (x, z, lift = 0, h = 5.2) => [box(x, h / 2, z, .16, h, .7, FRAME), box(x, .1, z, .9, .2, .9, FRAME), box(x, h, z, .9, .16, .8, FRAME), ...[-1, 1].map(m => rod([x + m * .36, .2, z], [x + m * .36, h, z], .035)), ...Array.from({ length: 7 }, (_, i) => box(x, .36 + i * .2 + (i > 3 ? lift : 0), z, .8, .17, .5, i % 2 ? INK : '#443C66'))];
// 史密斯機：槓只能沿著兩根直的軌道上下
export const smith = (j, r = .5) => { const c = between(j.G[0], j.G[1]); return [...barbell(j, r, 2.05), ...[-1, 1].flatMap(m => [post(m * 1.5, c[2], 0, 6.4, .13, STEEL), post(m * 1.5, c[2] - .5, 0, 6.4, .2), box(m * 1.5, .06, c[2] - .1, .3, .12, 1.8, FRAME)]), box(0, 6.4, c[2] - .4, 3.3, .18, .3, FRAME)]; };
// 地墊：圓的，影子會落在上面；腳和手快碰到地的地方加深，才不會像飄著
export const floor = (j, r = 3.4) => [egg(at(0, -.07, 0), [r, .07, r], MAT, { e: [.3, 1] }), egg(at(0, -.09, 0), [r + .12, .06, r + .12], '#4F83AD', { e: [.3, 1] }), ...[...j.F, ...j.G, ...j.K].filter(p => p[1] < .5).map(p => egg(at(p[0], .004, p[2] + .1), [.3, .008, .42], mix(MAT, INK, .3 - p[1] * .4)))];
export { add, between, dir, sub };
