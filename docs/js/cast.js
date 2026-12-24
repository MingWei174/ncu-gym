// 立體角色：松鼠（你）和五隻狗。尺寸單位：全身大約 4.4 高，腳底 y = 0，z 朝向你
import { at, chain, egg, limb, mix, mul, pic, ring, spot } from './figure.js';

export const LOOP = 2.4, W = Math.PI * 2 / LOOP;   // 所有動作都是 2.4 秒一圈的倍數，做成快照輪播才接得起來
const INK = '#2B2233'; export const G = (m, x, y, z, a, b, c) => mul(m, at(x, y, z, a, b, c));
// 眼睛：眨眼就壓扁；look 讓亮點跟著看的方向跑。rim：黑狗的眼睛外面要有一圈咖啡色，不然看不見
const eyes = (m, x, y, z, s, blink, side, rim) => [-1, 1].flatMap(k => blink > .5 ? [egg(G(m, k * x, y - .04, z + .03, 0, k * 14, k * -6), [s, .035, .06], rim || INK, { skip: 0 })] : [...(rim ? [egg(G(m, k * x, y, z - .03, -4, k * 20), [s * 1.2, s * 1.5, s * .62], rim, { gloss: .5, skip: 0 })] : []), egg(G(m, k * x, y, z, -4, k * 20), [s, s * 1.32, s * .62], INK, { gloss: .9, skip: 0 }), egg(G(m, k * x - .045 + side * .03, y + s * .5, z + s * .56), [s * .34, s * .38, s * .2], '#FFFFFF', { glow: .7, skip: 0 }), egg(G(m, k * x + .055 + side * .03, y - s * .42, z + s * .5), [s * .17, s * .17, s * .1], '#FFFFFF', { glow: .5, skip: 0 })]);
// 嘴：兩個小半圓。talk 0 到 1 是張嘴的程度
const mouth = (m, y, z, r, talk, c) => [...[-1, 1].map(k => ring(G(m, k * r, y, z, 90), [r, r * .19, r], c, { clip: [0, 0, -1, .005], skip: 0 })), ...(talk > .05 ? [egg(G(m, 0, y - r * .95 - talk * .05, z - .06), [r * .92, r * (.5 + talk * 1.1), .1], '#7A2E3A', { skip: 0 }), egg(G(m, 0, y - r * 1.25 - talk * .14, z - .01), [r * .62, r * .5 * talk + .02, .07], '#F08A8A', { skip: 0 })] : [])];

// ---------- 五隻狗：同一副骨架，差在毛色、耳朵、身材、尾巴、隨身的東西和習慣動作 ----------
// 虎斑：身體是直的，條紋就橫著繞。固定的亂數，每次畫出來都一樣
const brindle = (key, base, dark, n, size = 1, w = 512, h = 256) => pic(`br-${key}`, w, h, x => { let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; x.fillStyle = base; x.fillRect(0, 0, w, h); x.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = r() * w, y = r() * h, L = (16 + r() * 58) * size, d = (r() - .5) * 34, T = 1.5 + r() * 5; x.strokeStyle = dark; x.globalAlpha = .45 + r() * .45; for (const X of [a - w, a, a + w]) for (let k = 0; k < 5; k++) { x.lineWidth = T * (1 - Math.abs(k - 2) * .3); x.beginPath(); x.moveTo(X + L * k / 5, y + d * k / 5 + Math.sin(k + i) * 2); x.lineTo(X + L * (k + 1.1) / 5, y + d * (k + 1) / 5 + Math.sin(k + 1 + i) * 2); x.stroke(); } } x.globalAlpha = 1; });
const rope = () => pic('rope', 128, 16, x => { x.fillStyle = '#E8862E'; x.fillRect(0, 0, 128, 16); x.fillStyle = '#FFD9A8'; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 16, 16); x.lineTo(i * 16 + 6, 16); x.lineTo(i * 16 + 14, 0); x.lineTo(i * 16 + 8, 0); x.fill(); } });
const hue = h => [0, 4, 2].map(n => { const k = (h * 6 + n) % 6; return .5 + .5 * Math.min(1, Math.max(0, Math.abs(k - 3) - 1)); });   // 淺一點的彩虹色
const wave = (p, n = 1) => Math.sin(p * n * Math.PI * 2), hill = x => (x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI) ** 2);
// 胸背帶：身體一圈，前後各兩條往脖子
const harness = (f, c, w, clip) => { const { body, root } = f.A, [bx, , bz] = f.A.bs, S = { skip: 1, strap: 1 }; return [ring(G(root, 0, 1.36, 0), [bx * 1.0, w, bz * 1.01], c, { tall: 1.7, ...S }), ...[-1, 1].flatMap(k => [chain(root, [[k * .36, 1.98, bz * .5, w], [k * .4, 1.7, bz * .98, w], [k * .34, 1.36, bz * 1.02, w]], c, S, 3), chain(root, [[k * .34, 1.98, -bz * .5, w], [k * .36, 1.7, -bz * .98, w], [k * .3, 1.36, -bz * 1.02, w]], c, S, 3)]).flat(), egg(G(root, bx * .82, 1.36, bz * .6, 0, 50), [.12, .09, .05], clip, { e: [.4, .4], gloss: .5, ...S })]; };
const BLACK = { coat: '#3A3541', patch: '#3A3541', paw: '#3A3541', muzzle: '#4B4553', blush: '#5C4A58', inner: '#7B6470', nose: '#17131C', line: '#17131C', rim: '#A8743F', gloss: .3, tail: 'sickle' };
export const DOGS = {
  iron: { name: '阿鐵', coat: '#FFF3E0', patch: '#D08A4A', paw: '#FFFFFF', muzzle: '#FFFFFF', blush: '#F2B09C', inner: '#F2B09C', nose: '#3A2B33', line: INK, bs: [.86, 1.02, .76], ears: ['up', 'fold'], tail: 'curl', spot: 1 },
  // 骨頭：米白短毛、立耳、瘦長。鼻子貼著地聞，後面拖著橘色的繩子
  bone: { name: '骨頭', coat: '#EED7B0', patch: '#EED7B0', paw: '#FBF0DC', muzzle: '#FAEEDA', blush: '#E9B790', inner: '#DDA98A', nose: '#2E2430', line: INK, tip: '#D2AC78', bs: [.74, 1.02, .66], face: [.94, .8, 1.18], ears: ['up', 'up'], tail: 'sickle',
    act: p => { const d = .55 + .45 * hill((p + .12) % 1 / .86); return { nod: -36 * d, turn: wave(p) * 24 * d, lean: 13 * d, sniff: d, wag: 1.3 }; },
    gear: f => [...harness(f, '#8A8F5A', .036, '#6E7284'), ...chain(f.A.root, [[.2, 1.4, -.7, .05], [.62, .98, -1.02, .05], [1.02, .34, -.9, .05], [1.3, .07, -.34, .05], [1.66, .06, .1, .05], [2.1, .06, -.06, .05]], '#E8862E', { wrap: rope(), strap: 1 }, 4)] },
  // 壯妹：黑的、很壯，脖子一圈會發光的項圈，顏色一直換。沒事就舉手秀肌肉
  sis: { name: '壯妹', ...BLACK, bs: [.96, 1.0, .85], arm: 1.24, ears: ['up', 'up'],
    act: p => ({ flex: .86 + .14 * wave(p, 2), hop: Math.max(0, wave(p, 2)) * .1, tilt: wave(p) * 7, nod: 6, wag: 1.8 }),
    gear: f => { const { m, x, z } = f.A.neck, n = 16, P = i => { const q = i / n * 6.2832; return [Math.sin(q) * (x + .05), 0, Math.cos(q) * (z + .05)]; }, p = f.A.t / LOOP, c = i => { const k = (i / n * 2 + p * 2) % 1; return mix2(hue((i / n + p) % 1), k); }; return Array.from({ length: n }, (_, i) => limb(m, P(i), .105, P(i + 1), .105, c(i), { glow: 1, skip: 1, collar: 1 })); } },
  // 蛋堡：虎斑、垂耳、黑嘴巴，湖水綠胸背帶加紫色項圈。吃飯用慢食碗，吃幾口抬頭嚼一嚼
  egg: { name: '蛋堡', coat: '#B07F4E', patch: '#B07F4E', paw: '#A5744A', muzzle: '#5B4038', blush: '#9A6748', inner: '#8A5A40', nose: '#1D171C', line: '#1D171C', rim: '#D9A35C', stripe: ['#B07F4E', '#2F2320'], bs: [.8, 1.04, .74], face: [1, .92, 1.06], ears: ['drop', 'drop'], tail: 'whip',
    act: p => { const up = hill((p - .58) / .42), eat = 1 - up; return { nod: up * 6 - eat * (32 + wave(p, 5) * 4), lean: eat * 7, talk: up * Math.abs(wave(p, 5)) * .5, both: 1, wag: .8 }; },
    gear: f => [...harness(f, '#6FB7A9', .055, '#8A93A6'), ring(f.A.neck.m, [f.A.neck.x + .01, .07, f.A.neck.z + .01], '#7A5BB0', { gloss: .3, skip: 1, collar: 1 })],
    prop: f => { const m = G(f.A.root, 0, 1.12, 1.12, 12), y = '#F3E7A6'; return [egg(m, [.62, .26, .5], y, { e: [.45, .55], clip: [0, 1, 0, .1], gloss: .4 }), ring(G(m, 0, .1, 0), [.55, .06, .43], y, { gloss: .4 }), egg(G(m, 0, .06, 0), [.54, .05, .42], '#8A5B34', { e: [.6, .7] }), ...[[-.26, .12], [.02, -.14], [.26, .1]].map(([a, b], i) => limb(m, [a - .08, .13, b], .06, [a + .1, .13, b + (i - 1) * .1], .06, y, { gloss: .4 })), ...Array.from({ length: 14 }, (_, i) => egg(G(m, Math.sin(i * 2.4) * .44, .1, Math.cos(i * 1.7) * .32), [.045, .035, .045], i % 2 ? '#7A4A28' : '#A06A3C'))]; } },
  // 小木：全黑、沒有項圈，拿著一根樹枝等你丟
  wood: { name: '小木', ...BLACK, bs: [.84, 1.02, .74], ears: ['up', 'up'], act: p => ({ tilt: wave(p) * 15, nod: 4, hop: Math.max(0, wave(p, 4)) * .05, wag: 2.2, hold: 1 }),
    prop: f => { const m = G(f.A.grip, 0, .02, .1, 0, 0, 74), c = '#8A5B34'; return [...chain(m, [[0, -1.0, 0, .07], [.05, -.35, 0, .085], [-.03, .35, 0, .08], [.06, 1.0, 0, .06]], c, {}, 3), limb(m, [0, .4, 0], .05, [.3, .72, .06], .035, c), egg(G(m, .36, .8, .08, 0, 0, -40), [.15, .07, .04], '#5FA85A'), egg(G(m, .06, 1.02, 0), [.055, .02, .055], '#E0BE8C')]; } },
};
const mix2 = (c, k) => { const w = .5 + .5 * Math.cos(k * 6.2832); return c.map(v => v + (1 - v) * w * .85); };   // 白色燈管，中間帶顏色

// o：turn 左右看、nod 上下看、tilt 歪頭（度）；t 秒；talk、blink 0 到 1；wag 尾巴搖多快；kind 哪一隻；act 0 到 1 是習慣動作做多少
export function dog({ t = 0, turn = 0, nod = 0, tilt = 0, talk = 0, blink = 0, wag = 1, hop = 0, hold = 0, kind = 'iron', act = 0 } = {}) {
  const D = DOGS[kind] || DOGS.iron, a = act && D.act ? D.act(((t % LOOP) + LOOP) % LOOP / LOOP) : {}, w = k => (a[k] || 0) * act; nod += w('nod'); turn += w('turn'); tilt += w('tilt'); talk = Math.max(talk, w('talk')); hop += w('hop'); if (a.wag) wag *= a.wag;
  const { coat, patch, paw } = D, fx = w('flex'), X = D.gloss ? { gloss: D.gloss } : {}, fur = D.stripe ? { wrap: brindle('body', ...D.stripe, 230) } : {}, furry = D.stripe ? { wrap: brindle('head', ...D.stripe, 64, .6) } : {}, slim = D.arm || (D.bs[0] < .8 ? .86 : 1);
  const b = Math.sin(t * W) * .018, root = at(0, hop, 0, w('lean')), H = G(root, 0, 2.06 + b, .02, -nod, turn, -tilt), C = G(H, 0, .98, .05), hs = [1.2, 1.04, 1.02], parts = [];
  const body = G(root, 0, 1.16, 0), bs = [D.bs[0], D.bs[1] + b, D.bs[2]], arms = [], feet = []; let grip;
  parts.push(egg(body, bs, coat, { skip: 1, ...X, ...fur })); if (D.spot) parts.push(egg(body, bs.map(v => v * 1.012), patch, { skip: 1, clip: [.62, -.42, .66, -.42] }));   // 屁股旁邊一塊棕色
  for (const k of [-1, 1]) {
    parts.push(egg(G(root, k * .43 * (D.bs[0] / .86), .2, .2, 0, k * 8), [.35, .21, .47], paw, X)); for (const x of [-.1, .1]) parts.push(limb(root, [k * .43 * (D.bs[0] / .86) + x, .17, .655], .018, [k * .43 * (D.bs[0] / .86) + x, .29, .625], .018, mix(coat, D.rim ? '#17131C' : '#B99A80', .6)));
    const up = k > 0 || a.both ? Math.max(k > 0 ? Math.max(hold, w('hold')) : 0, w('both')) : 0, A = G(root, k * (D.bs[0] - .06), 1.86, .06, -14 - up * 62, 0, k * (20 - up * (a.both ? 34 : 8) + Math.sin(t * W) * 1.5 + fx * 82)), J = G(A, 0, -.5, 0, 0, 0, k * fx * 118), fist = fx ? G(J, 0, -.5, .02) : G(A, 0, -.82, .02); parts.push(...(fx ? [limb(A, [0, 0, 0], .25 * slim, [0, -.5, 0], .2 * slim, coat, X), egg(G(A, -k * .07, -.27, .03), [.25 * slim, .2, .24 * slim], coat, X), limb(J, [0, 0, 0], .2 * slim, [0, -.36, 0], .19 * slim, coat, X)] : [limb(A, [0, 0, 0], .25 * slim, [0, -.66, 0], .21 * slim, coat, { ...X, ...furry })]), egg(fist, [.25 * slim, .24, .27 * slim], paw, X)); arms.push({ m: A, k, r: .25 }); feet.push({ m: G(root, k * .43 * (D.bs[0] / .86), 0, .2, 0, k * 8), w: .36, l: .48, r: .37 }); if (k > 0) grip = at(...spot(A, [0, -.86, .1]));
  }
  // 尾巴：curl 台灣犬的捲尾巴、sickle 往上翹的鐮刀尾、whip 細長垂下再翹起來
  const tl = G(root, .12, .78, -.6, 0, 0, Math.sin(t * W * 4) * 13 * wag), TX = { ...X, ...furry };
  parts.push(...(D.tail === 'curl' ? [...chain(tl, [[0, 0, 0, .2], [.62, .1, -.2, .24], [1.02, .55, -.26, .26], [1.06, 1.02, -.24, .24]], coat), ...chain(tl, [[1.06, 1.02, -.24, .245], [.8, 1.28, -.18, .2], [.52, 1.16, -.12, .13]], patch)] : D.tail === 'whip' ? chain(tl, [[0, 0, 0, .15], [.5, -.28, -.22, .13], [1.0, -.2, -.26, .11], [1.34, .22, -.2, .085], [1.42, .6, -.14, .05]], coat, TX) : chain(tl, [[0, 0, 0, .19], [.6, .06, -.2, .2], [1.04, .46, -.24, .18], [1.16, .96, -.2, .13], [1.02, 1.32, -.16, .07]], coat, TX)));
  // 頭：face 是 [臉頰寬, 嘴巴寬, 嘴巴長]
  const [cw, mw, ml] = D.face || [1, 1, 1], mz = .82 + (ml - 1) * .34, nz = 1.19 + (ml - 1) * .74, tw = a.sniff ? Math.sin(t * W * 14) * .018 * a.sniff * act : 0;
  parts.push(egg(C, hs, coat, { skip: 0, ...X, ...furry })); if (D.spot) parts.push(egg(C, hs.map(v => v * 1.008), patch, { skip: 0, clip: [-.5, -.3, -.8, -.84] }));
  for (const k of [-1, 1]) parts.push(egg(G(C, k * .5 * cw, -.36, .36, 0, k * 20), [.56 * cw, .42, .5], coat, { skip: 0, ...X, ...furry }));
  parts.push(egg(G(C, 0, -.24 + tw, mz), [.5 * mw, .38 * (.6 + .4 * mw), .4 * ml], D.muzzle, { skip: 0, ...X }), egg(G(C, 0, -.03 + tw, nz, -10), [.185, .13, .11], D.nose, { gloss: .8, skip: 0 }), limb(C, [0, -.14, nz + .025], .022, [0, -.27, nz + .025], .02, D.line, { skip: 0 }), ...mouth(C, -.27, nz + .01, .125 * mw, talk, D.line), ...eyes(C, .47, .1, .9, .155, blink, turn / 40, D.rim));
  for (const k of [-1, 1]) parts.push(egg(G(C, k * .8, -.13, .73, 0, k * 44), [.16, .095, .05], D.blush, { skip: 0 }));
  const S = { S: [1, 1, .52], skip: 0, ear: 1 };
  D.ears.forEach((e, i) => {
    const k = i ? 1 : -1, sw = Math.sin(t * W + i) * 2;
    if (e === 'up') { const m = G(C, k * .66, .72, -.05, -6, k * -14, k * -(14 + sw)); parts.push(limb(m, [0, 0, 0], .36, [k * .06, .78, 0], .1, coat, { ...S, ...X }), limb(m, [0, .06, .2], .22, [k * .045, .66, .13], .06, D.inner, S)); if (D.tip) parts.push(limb(m, [k * .05, .62, -.02], .165, [k * .062, .8, -.01], .095, D.tip, S)); }
    if (e === 'fold') { const m = G(C, k * .68, .7, -.05, -4, -12, -20 - sw); parts.push(limb(m, [0, 0, 0], .36, [.04, .42, 0], .26, patch, S), limb(m, [.04, .44, .06], .25, [.2, .16, .68], .11, mix(patch, '#6A3A1C', .22), { S: [1, 1, .62], skip: 0, ear: 1 })); }
    if (e === 'drop') { const m = G(C, k * .84, .62, .02, 6 + nod * .8, 0, k * (14 + sw * 2)), Z = { S: [.5, 1, 1], skip: 0, ear: 1 }; parts.push(limb(m, [0, .06, 0], .27, [k * .34, -.5, .06], .36, mix(coat, '#3A2620', .3), Z), limb(m, [k * .34, -.5, .06], .36, [k * .36, -.84, .1], .2, mix(coat, '#3A2620', .3), Z)); }
  });
  const f = { parts, orb: [{ m: C, r: 1.08 }, { m: body, r: .84 * (D.bs[0] / .86) }], view: { side: .1, size: 5.35, look: 2.28 }, A: { kind: 'dog', root, head: C, hs, body, bs, arms, feet, grip, t, waist: { m: G(root, 0, .98, 0), x: bs[0] + .04, z: bs[2] + .05 }, neck: { m: G(root, 0, 2.08, 0, 5), x: .66 * (D.bs[0] / .86) ** .5, z: .62 }, tag: G(root, 0, 1.8, .82 * (D.bs[2] / .76), -14), chest: { y: 1.5, z: bs[2] + .02, w: 1 },
    shell: (c, o = {}) => [egg(body, bs.map(v => v * (o.k || 1.055)), c, { skip: 1, clip: [0, -1, 0, o.long ? .8 : .46], box: [0, .16, 1.02, .66], ...o.x })],
    sleeve: (c, long, cuff) => arms.flatMap(({ m }) => [limb(m, [0, .02, 0], .295 * Math.max(1, slim), [0, long ? -.6 : -.26, 0], (long ? .255 : .285) * Math.max(1, slim), c), ...(cuff ? [ring(G(m, 0, long ? -.62 : -.36, 0), [.21, .06, .21], cuff, { tall: 1.4 })] : [])]) } };
  parts.push(...(D.gear?.(f) || []), ...(act && D.prop ? D.prop(f).map(q => ({ ...q, prop: 1 })) : [])); return f;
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
