// 立體角色：松鼠（你）和狗。尺寸單位：全身大約 4.4 高，腳底 y = 0，z 朝向你。姿勢在 poses.js，這裡只管身體怎麼長
import { at, chain, egg, limb, mix, mul, pic, ring, spot } from './figure.js';
import { human } from './human.js';
import { beak, EARS, KIN, TAILS, whisker } from './kin.js';
import { KITH } from './kith.js';
import { WILDS } from './wilds.js';
import { HERD } from './herd.js';
import { MUSES } from './muse.js';
import { VOGUES } from './vogue.js';
import { add, dir, dot, unit } from './rig.js';

export const LOOP = 2.4, W = Math.PI * 2 / LOOP;   // 所有動作都是 2.4 秒一圈的倍數，做成快照輪播才接得起來
const INK = '#2B2233'; export const G = (m, x, y, z, a, b, c) => mul(m, at(x, y, z, a, b, c));
export const wave = (p, n = 1) => Math.sin(p * n * Math.PI * 2), hill = x => (x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI) ** 2);
const part = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const basis = (m, o, x, y) => mul(m, [...x, 0, ...y, 0, ...cross(x, y), 0, ...o, 1]);   // x 軸、y 軸朝哪的座標
// 兩節手腳：[上臂抬幾度, 往外幾度, 前臂抬幾度, 往外幾度]。0 朝前、90 朝上；往外 90 是正側面，負的是往身體裡面
const reach = (S, [a, b, c, d], k, A, B) => { const E = add(S, dir(a, b, k), A); return [E, add(E, dir(c, d, k), B)]; };

// ---------- 表情 ----------
// 眼睛：blink 眨眼；side 讓亮點跟著看的方向跑；rim 是黑狗眼睛外面那圈咖啡色，不然看不見；lash 睫毛
// eye：joy 笑彎了、sleep 閉著、wink 眨一邊、star 發亮、mad 瞪人、sad 委屈
const arc = (m, r, c, up, w = .2) => ring(G(m, 0, 0, 0, 90), [r, r * w, r], c, { clip: [0, 0, up ? 1 : -1, .005], skip: 0 });
const eyes = (m, x, y, z, s, { blink, side, rim, eye, lash }) => [-1, 1].flatMap(k => {
  const q = G(m, k * x, y, z, -4, k * 20), rm = Array.isArray(rim) ? rim[k > 0 ? 1 : 0] : rim, c = rm || INK, open = [...(rm ? [egg(G(q, 0, 0, -.03), [s * 1.24, s * 1.5, s * .62], rm, { gloss: .5, skip: 0 })] : []), egg(q, [s, s * 1.32, s * .62], INK, { gloss: .9, skip: 0 }), egg(G(m, k * x - .045 + side * .03, y + s * .5, z + s * .56), [s * .34, s * .38, s * .2], '#FFFFFF', { glow: .7, skip: 0 }), egg(G(m, k * x + .055 + side * .03, y - s * .42, z + s * .5), [s * .17, s * .17, s * .1], '#FFFFFF', { glow: .5, skip: 0 })];
  const lashes = lash ? [[.62, .92, 1.5, 1.42], [.95, .5, 1.72, .86]].map(([a, b, d, e]) => limb(q, [k * s * a, s * b, s * .3], .024, [k * s * d, s * e, s * .1], .012, INK, { skip: 0 })) : [];
  if (blink > .5 || eye === 'sleep') return [arc(G(m, k * x, y + s * .3, z + .05, 0, k * 18), s * 1.05, c, 0), ...lashes];
  if (eye === 'joy' || (eye === 'wink' && k > 0)) return [arc(G(m, k * x, y - s * .45, z + .05, 0, k * 18), s * 1.05, c, 1, .24), ...lashes];
  if (eye === 'star') return [...open, ...[0, 90].map(a => egg(G(q, 0, s * .1, s * .56, 0, 0, a), [s * .8, s * .17, s * .12], '#FFD36B', { glow: .9, skip: 0 })), ...lashes];
  if (eye === 'mad' || eye === 'sad') return [...open, limb(q, [-k * s * 1.3, s * (eye === 'mad' ? 1.05 : 2.05), s * .4], .05, [k * s * 1.3, s * (eye === 'mad' ? 2.05 : 1.35), s * .2], .045, c, { skip: 0 })];
  return [...open, ...lashes];
});
// 嘴：兩個小半圓。talk 0 到 1 是張嘴的程度；say：grin 大笑、o 驚訝、flat 抿著、sad 下垂、tongue 吐舌頭
const mouth = (m, y, z, r, talk, c, say) => {
  const M = [r * 1.9, r * 2.1, .1], hole = '#7A2E3A', lip = '#F08A8A';
  if (say === 'grin') return [egg(G(m, 0, y + .01, z - .05, 12), M, hole, { clip: [0, 1, 0, 0], skip: 0 }), egg(G(m, 0, y - r * 1.35, z - .01, 12), [r * 1.15, r * .72, .07], lip, { skip: 0 }), limb(m, [-r * 1.95, y + .012, z - .03], .024, [r * 1.95, y + .012, z - .03], .024, c, { skip: 0 })];
  if (say === 'o') return [egg(G(m, 0, y - r * .7, z - .03), [r * .85, r * 1.05, .09], hole, { skip: 0 }), egg(G(m, 0, y - r * 1.25, z + .01), [r * .5, r * .4, .06], lip, { skip: 0 })];
  if (say === 'flat') return [limb(m, [-r * 1.1, y - r * .5, z], .026, [r * 1.1, y - r * .5, z], .026, c, { skip: 0 })];
  if (say === 'sad') return [arc(G(m, 0, y - r * 1.2, z), r, c, 1, .22)];
  return [...[-1, 1].map(k => ring(G(m, k * r, y, z, 90), [r, r * .19, r], c, { clip: [0, 0, -1, .005], skip: 0 })), ...(talk > .05 ? [egg(G(m, 0, y - r * .95 - talk * .05, z - .06), [r * .92, r * (.5 + talk * 1.1), .1], hole, { skip: 0 }), egg(G(m, 0, y - r * 1.25 - talk * .14, z - .01), [r * .62, r * .5 * talk + .02, .07], lip, { skip: 0 })] : []), ...(say === 'tongue' ? [limb(m, [0, y - r * .8, z - .02], r * .72, [0, y - r * 2.5, z - .03], r * .8, lip, { S: [1, 1, 1], skip: 0 }), limb(m, [0, y - r, z + r * .7], .014, [0, y - r * 2.5, z + r * .74], .014, '#D96A72', { skip: 0 })] : [])];
};

// ---------- 狗：同一副骨架，差在毛色、耳朵、身材、尾巴、隨身的東西 ----------
// 虎斑：身體是直的，條紋就橫著繞。固定的亂數，每次畫出來都一樣
const brindle = (key, base, dark, n, size = 1, w = 512, h = 256) => pic(`br-${key}`, w, h, x => { let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; x.fillStyle = base; x.fillRect(0, 0, w, h); x.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = r() * w, y = r() * h, L = (16 + r() * 58) * size, d = (r() - .5) * 34, T = 1.5 + r() * 5; x.strokeStyle = dark; x.globalAlpha = .45 + r() * .45; for (const X of [a - w, a, a + w]) for (let k = 0; k < 5; k++) { x.lineWidth = T * (1 - Math.abs(k - 2) * .3); x.beginPath(); x.moveTo(X + L * k / 5, y + d * k / 5 + Math.sin(k + i) * 2); x.lineTo(X + L * (k + 1.1) / 5, y + d * (k + 1) / 5 + Math.sin(k + 1 + i) * 2); x.stroke(); } } x.globalAlpha = 1; });
const rope = () => pic('rope', 128, 16, x => { x.fillStyle = '#E8862E'; x.fillRect(0, 0, 128, 16); x.fillStyle = '#FFD9A8'; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 16, 16); x.lineTo(i * 16 + 6, 16); x.lineTo(i * 16 + 14, 0); x.lineTo(i * 16 + 8, 0); x.fill(); } });
export const hue = h => [0, 4, 2].map(n => { const k = (h * 6 + n) % 6; return .5 + .5 * Math.min(1, Math.max(0, Math.abs(k - 3) - 1)); });   // 淺一點的彩虹色
const tube = (c, k) => { const w = .5 + .5 * Math.cos(k * 6.2832); return c.map(v => v + (1 - v) * w * .85); };   // 白色燈管，中間帶顏色
// 胸背帶：身體一圈，前後各兩條往脖子
const harness = (f, c, w, clip) => { const { root } = f.A, [bx, , bz] = f.A.bs, S = { skip: 1, strap: 1 }; return [ring(G(root, 0, 1.36, 0), [bx * 1.0, w, bz * 1.01], c, { tall: 1.7, ...S }), ...[-1, 1].flatMap(k => [chain(root, [[k * .36, 1.98, bz * .5, w], [k * .4, 1.7, bz * .98, w], [k * .34, 1.36, bz * 1.02, w]], c, S, 3), chain(root, [[k * .34, 1.98, -bz * .5, w], [k * .36, 1.7, -bz * .98, w], [k * .3, 1.36, -bz * 1.02, w]], c, S, 3)]).flat(), egg(G(root, bx * .82, 1.36, bz * .6, 0, 50), [.12, .09, .05], clip, { e: [.4, .4], gloss: .5, ...S })]; };
// 項圈一圈小東西：n 顆，q(i, 角度) 回傳零件
export const round = (f, n, q, out = .05) => { const { m, x, z } = f.A.neck; return Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832; return q(G(m, Math.sin(a) * (x + out), 0, Math.cos(a) * (z + out), 0, a * 57.3), i, a); }); };
export const ribbon = (m, c, s = 1) => [egg(m, [.09 * s, .1 * s, .09 * s], mix(c, '#7A2E4A', .22), { skip: 0 }), ...[-1, 1].flatMap(k => [limb(m, [k * .06 * s, 0, 0], .06 * s, [k * .32 * s, .1 * s, 0], .17 * s, c, { S: [1, 1, .5], skip: 0 }), limb(m, [k * .03 * s, -.05 * s, 0], .04 * s, [k * .2 * s, -.34 * s, .02], .075 * s, c, { S: [1, 1, .5], skip: 0 })])];
// 黑狗：帶一點咖啡的黑，嘴巴長、鼻子大，耳朵往兩邊開，才不會像貓
const BLACK = { coat: '#463B3C', patch: '#463B3C', paw: '#3B3132', muzzle: '#66564F', blush: '#A8605F', inner: '#C08A85', nose: '#17110F', line: '#1B1413', rim: '#C08643', gloss: .26, tail: 'sickle', snout: 1.18 };
export const DOGS = {
  iron: { name: '阿鐵', coat: '#FFF3E0', patch: '#D08A4A', paw: '#FFFFFF', muzzle: '#FFFFFF', blush: '#F2B09C', inner: '#F2B09C', nose: '#3A2B33', line: INK, bs: [.86, 1.02, .76], ears: ['up', 'fold'], tail: 'curl', spot: 1 },
  // 骨頭：米白短毛、立耳、瘦長，後面拖著橘色的繩子
  bone: { name: '骨頭', coat: '#EED7B0', patch: '#EED7B0', paw: '#FBF0DC', muzzle: '#FAEEDA', blush: '#E9B790', inner: '#DDA98A', nose: '#2E2430', line: INK, tip: '#D2AC78', bs: [.74, 1.02, .66], face: [.94, .8, 1.18], ears: ['up', 'up'], tail: 'sickle',
    gear: f => [...harness(f, '#8A8F5A', .036, '#6E7284'), ...chain(f.A.base, [[.2, 1.4, -.7, .05], [.62, .98, -1.02, .05], [1.02, .34, -.9, .05], [1.3, .07, -.34, .05], [1.66, .06, .1, .05], [2.1, .06, -.06, .05]], '#E8862E', { wrap: rope(), strap: 1 }, 4)] },
  // 壯妹：很壯，兩隻耳朵往外開，脖子一圈會發光的項圈，顏色一直換
  sis: { name: '壯妹', ...BLACK, bs: [1.0, 1.0, .88], arm: 1.24, face: [1.06, 1.2, 1.42], ears: ['wing', 'wing'], brow: '#9A6A3E', say: 'tongue',
    gear: f => { const { m, x, z } = f.A.neck, n = 16, P = i => { const q = i / n * 6.2832; return [Math.sin(q) * (x + .06), 0, Math.cos(q) * (z + .06)]; }, p = f.A.t / LOOP; return Array.from({ length: n }, (_, i) => limb(m, P(i), .125, P(i + 1), .125, tube(hue((i / n + p) % 1), (i / n * 2 + p * 2) % 1), { glow: 1, skip: 1, collar: 1 })); } },
  // 蛋堡：虎斑、垂耳、黑嘴巴，湖水綠胸背帶加紫色項圈
  egg: { name: '蛋堡', coat: '#B07F4E', patch: '#B07F4E', paw: '#A5744A', muzzle: '#5B4038', blush: '#9A6748', inner: '#8A5A40', nose: '#1D171C', line: '#1D171C', rim: '#D9A35C', stripe: ['#B07F4E', '#2F2320'], bs: [.8, 1.04, .74], face: [1, .92, 1.06], ears: ['drop', 'drop'], tail: 'whip',
    gear: f => [...harness(f, '#6FB7A9', .055, '#8A93A6'), ring(f.A.neck.m, [f.A.neck.x + .01, .07, f.A.neck.z + .01], '#7A5BB0', { gloss: .3, skip: 1, collar: 1 })] },
  // 小木：秀氣的小黑狗。耳朵垂下來像兩條小辮子、長睫毛、耳朵旁邊一個蝴蝶結，脖子圍一條小花領巾，胸口一點白
  wood: { name: '小木', ...BLACK, coat: '#4B3F42', patch: '#4B3F42', paw: '#40363A', muzzle: '#75635D', blush: '#E0797F', inner: '#D99A98', bib: '#F6ECE4', lash: 1, bs: [.78, 1.02, .7], arm: .84, face: [1.04, 1.02, 1.22], ears: ['flop', 'flop'], brow: '#9A6A3E', big: 1.14,
    gear: f => { const c = '#F7B9C9', { m, x, z } = f.A.neck, dots = pic('hanky', 256, 128, g => { g.fillStyle = c; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 40; i++) { const a = (i % 10 + (Math.floor(i / 10) % 2) / 2) * 25.6 + 8, b = Math.floor(i / 10) * 32 + 14; g.fillStyle = '#FFFFFF'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(a + Math.cos(k * 1.257) * 4, b + Math.sin(k * 1.257) * 4, 3, 0, 7); g.fill(); } g.fillStyle = '#F2B632'; g.beginPath(); g.arc(a, b, 2.2, 0, 7); g.fill(); } });
      return [ring(m, [x + .02, .1, z + .02], c, { wrap: dots, skip: 1, collar: 1, tall: 1.2 }), limb(f.A.root, [0, 1.98, z + .1], .34, [0, 1.52, f.A.bs[2] + .12], .06, c, { S: [1.25, 1, .34], wrap: dots, skip: 1, collar: 1 }), ...ribbon(G(f.A.head, -.92, .82, .34, 0, -14, 16), '#F48FB1', 1.15).map(q => ({ ...q, bow: 1 }))]; } },
  // ---- 限時活動才抽得到 ----
  // 雪球：蓬蓬的白狗，圍著冰藍色圍巾，走到哪雪花飄到哪
  puff: { name: '雪球', limit: 'snow', coat: '#FBFAF6', patch: '#FBFAF6', paw: '#FFFFFF', muzzle: '#FFFFFF', blush: '#F6BFC6', inner: '#F2C9C9', nose: '#2B2430', line: INK, bs: [.98, 1.02, .9], face: [1.2, .96, 1.04], ears: ['round', 'round'], tail: 'puff',
    gear: f => { const { m, x, z } = f.A.neck, p = f.A.t / LOOP, c = '#8FCBEF'; return [...round(f, 11, (q, i) => egg(q, [.3, .26, .2], '#FFFFFF', { skip: 1 }), .02), ...[-1, 1].flatMap(k => [[.98, -.3, .3], [1.02, -.02, .1], [.86, -.56, .42]].map(([a, b, d]) => egg(G(f.A.head, k * a, b, d), [.3, .28, .3], '#FBFAF6', { skip: 0 }))), ring(m, [x + .14, .12, z + .14], c, { skip: 1, collar: 1, tall: 1.2 }), limb(f.A.root, [.34, 2.0, z + .16], .16, [.42, 1.36, f.A.bs[2] + .12], .19, c, { S: [1, 1, .5], skip: 1, collar: 1 }), ...[0, 60, 120].map(a => limb(G(f.A.root, .42, 1.42, f.A.bs[2] + .26, 0, 0, a), [0, -.13, 0], .022, [0, .13, 0], .022, '#FFFFFF', { glow: .6, collar: 1 })),
      ...[0, 1, 2, 3, 4, 5].map(i => { const q = (p + i / 6) % 1, a = i * 2.4 + q * 1.5; return egg(G(f.A.base, Math.sin(a) * 1.7, 4.4 - q * 4.2, Math.cos(a) * .9), [.055 * hill(q) + .012, .055 * hill(q) + .012, .05 * hill(q) + .01], '#FFFFFF', { glow: 1 }); })]; } },
  // 年糕：過年舞獅的小狗。紅金色獅頭帽、毛球、金鈴鐺
  cake: { name: '年糕', limit: 'lion', coat: '#FFEFD6', patch: '#FFEFD6', paw: '#FFFFFF', muzzle: '#FFFFFF', blush: '#F2957F', inner: '#F2B09C', nose: '#3A2B33', line: INK, bs: [.94, 1.0, .84], face: [1.12, .98, 1.0], ears: [], tail: 'curl',
    gear: f => { const p = f.A.t / LOOP, R = '#D93A2F', Y = '#F7C23C', h = f.A.head, b = { bow: 1, skip: 0 }; return [egg(G(h, 0, .02, -.04), [1.34, 1.2, 1.18], R, { clip: [0, -.4, 1, .42], ...b }), ...Array.from({ length: 15 }, (_, i) => { const a = i / 15 * 6.2832; return egg(G(h, Math.sin(a) * 1.18, .06 + Math.cos(a) * 1.02, .3), [.21, .21, .2], i % 2 ? '#FFFFFF' : Y, b); }), ...[-1, 1].flatMap(k => [egg(G(h, k * .5, .98, .7), [.25, .27, .17], '#FFFFFF', b), egg(G(h, k * .5, 1.0 + .03 * wave(p, 2), .85), [.12, .15, .08], INK, { gloss: .9, ...b }), limb(G(h, k * .5, 1.32, .6), [-.24, k * -.06, 0], .065, [.24, k * .06, 0], .065, Y, b), limb(G(h, k * 1.02, .84, -.1, 0, 0, k * -(50 + 8 * wave(p, 2))), [0, 0, 0], .2, [0, .42, 0], .1, R, b), egg(G(h, k * 1.42, 1.12, -.1), [.13, .13, .13], Y, b)]), egg(G(h, 0, 1.3, .5), [.17, .17, .17], '#5FC1EE', { gloss: 1, ...b }), limb(G(h, 0, 1.44, .36), [0, 0, 0], .11, [0, .44, -.1], .02, Y, b),
      ring(f.A.neck.m, [f.A.neck.x + .02, .1, f.A.neck.z + .02], R, { gloss: .3, skip: 1, collar: 1 }), egg(G(f.A.tag, 0, -.1, .05, 0, 0, 8 * wave(p, 2)), [.23, .23, .2], Y, { gloss: 1.1, collar: 1 }), limb(f.A.tag, [0, -.18, .24], .03, [0, -.28, .2], .03, '#4A3226', { collar: 1 }), ...f.A.arms.map(a => egg(G(f.A.root, ...part(a.E, a.F, .5)), [.27, .2, .27], '#FFFFFF')), ...f.A.feet.map(({ m }) => egg(G(m, 0, .38, -.06), [.38, .16, .38], '#FFFFFF'))]; } },
  // 麻糬：圓滾滾的粉色小狗，頭上一圈櫻花
  mochi: { name: '麻糬', limit: 'bloom', coat: '#FBE0E4', patch: '#F6BECB', paw: '#FFFFFF', muzzle: '#FFFFFF', blush: '#F48FA6', inner: '#F48FA6', nose: '#5A3440', line: '#5A3440', bs: [1.0, .98, .9], face: [1.2, .88, .92], ears: ['up', 'up'], tip: '#F6BECB', tail: 'curl', big: 1.1,
    gear: f => { const p = f.A.t / LOOP, h = f.A.head, b = { bow: 1, skip: 0 }; return [...Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * .42, m = G(h, Math.sin(a) * 1.1, .74 + .12 * Math.cos(a), Math.cos(a) * .82, -20, a * 57.3), c = i % 2 ? '#FFFFFF' : '#F79BB4', s = i === 3 ? .34 : .25; return [...[0, 1, 2, 3, 4].map(k => egg(G(m, Math.sin(k * 1.2566) * s * .5, Math.cos(k * 1.2566) * s * .5, 0, 0, 0, -k * 72), [s * .32, s * .44, s * .12], c, b)), egg(G(m, 0, 0, s * .08), [s * .2, s * .2, s * .16], '#F2B632', b)]; }).flat(), ring(f.A.neck.m, [f.A.neck.x + .02, .08, f.A.neck.z + .02], '#7FBF7A', { skip: 1, collar: 1 }), ...round(f, 9, (q, i) => egg(q, [.12, .07, .05], i % 2 ? '#7FBF7A' : '#F79BB4', { skip: 1, collar: 1 })),
      ...[0, 1, 2, 3, 4].map(i => { const q = (p + i / 5) % 1, a = i * 2.4 + q * 2; return egg(G(f.A.base, Math.sin(a) * 1.7, 4.3 - q * 4.0, Math.cos(a) * .9, q * 360, 0, i * 60), [.12 * hill(q) + .01, .07 * hill(q) + .01, .02], '#F8B4C8', { glow: .4 }); })]; } },
  // 芒果：曬得金黃的小狗，鼻尖白白的，戴太陽眼鏡和花圈，旁邊一直有水珠跳起來
  mango: { name: '芒果', limit: 'summ', coat: '#F6B54A', patch: '#F6B54A', paw: '#FFF6E2', muzzle: '#FFF6E2', blush: '#F2875C', inner: '#F2A08A', nose: '#3A2620', line: INK, tip: '#E89A2E', bs: [.88, 1.02, .78], face: [1.0, .96, 1.12], ears: ['fold', 'fold'], tail: 'curl', say: 'tongue', big: 1.04,
    gear: f => { const p = f.A.t / LOOP, h = f.A.head, b = { bow: 1, skip: 0 }; return [...[-1, 1].flatMap(k => [egg(G(h, k * .42, .92, .74, -34, k * 16), [.36, .27, .1], '#2A2140', { gloss: 1.4, ...b }), ring(G(h, k * .42, .92, .76, 56, k * 16), [.36, .05, .27], '#F2607D', b), egg(G(h, k * .42 - .1, 1.0, .84, -34, k * 16), [.1, .05, .03], '#FFFFFF', { glow: .7, ...b })]), limb(h, [-.14, .96, .82], .05, [.14, .96, .82], .05, '#F2607D', b),
      ...round(f, 12, (q, i) => [0, 1, 2, 3, 4].map(k => egg(G(q, Math.sin(k * 1.2566) * .11, Math.cos(k * 1.2566) * .11, .04, 0, 0, -k * 72), [.08, .12, .05], ['#F2607D', '#FFFFFF', '#FFD36B', '#7CC8F5'][i % 4], { skip: 1, collar: 1 })), .06).flat(), ...[0, 1, 2, 3].map(i => { const q = (p + i / 4) % 1, a = i * 1.9 + .6; return egg(G(f.A.base, Math.sin(a) * 1.7, .2 + 2.6 * hill(q), Math.cos(a) * .9), [.1 * hill(q) + .01, .13 * hill(q) + .01, .1 * hill(q) + .01], '#7CCBF2', { glow: .5, gloss: 1 }); })]; } },
  // 小月：月光色的小狗，耳朵尖尖長長像兔子，額頭一枚月牙，背後一輪滿月
  yutu: { name: '小月', limit: 'moon', coat: '#F7F3E4', patch: '#F7F3E4', paw: '#FFFFFF', muzzle: '#FFFFFF', blush: '#F6B8C8', inner: '#F6B8C8', nose: '#6A4A5A', line: '#4A3A4A', bs: [.84, 1.02, .76], face: [1.08, .94, .98], ears: ['up', 'up'], tail: 'puff', lash: 1, big: 1.12,
    gear: f => { const p = f.A.t / LOOP, h = f.A.head, b = { bow: 1, skip: 0 }; return [...[-1, 1].flatMap(k => [limb(G(h, k * .5, .92, -.02, 0, 0, k * (-10 - 5 * wave(p, 2))), [0, 0, 0], .27, [0, 1.15, -.08], .16, '#F7F3E4', b), limb(G(h, k * .5, .92, .12, 0, 0, k * (-10 - 5 * wave(p, 2))), [0, .1, 0], .13, [0, 1.02, -.04], .07, '#F6B8C8', b)]), ...chain(G(h, 0, .66, 1.0, -22), Array.from({ length: 9 }, (_, i) => { const a = .5 + i * .52; return [Math.sin(a) * .15, Math.cos(a) * .17, 0, .015 + .055 * Math.sin(i / 8 * Math.PI)]; }), '#FFD36B', { glow: .8, ...b }, 2),
      egg(G(f.A.root, 0, 2.3, -1.5), [1.75, 1.75, .06], '#FFF0B8', { glow: .9 }), ...[[-.7, .6, .3], [.8, -.3, .22], [.3, .9, .16]].map(([x, y, r]) => egg(G(f.A.root, x, 2.3 + y, -1.45), [r, r, .03], '#F2DC92', { glow: .8 })), ring(f.A.neck.m, [f.A.neck.x + .02, .08, f.A.neck.z + .02], '#7A6BD0', { skip: 1, collar: 1 }), egg(G(f.A.tag, 0, -.08, .05), [.19, .19, .16], '#FFE9A0', { glow: .7, collar: 1 })]; } },
  // 南瓜：黑色的小狗，戴女巫帽、圍橘色披肩，眼睛附近一圈橘，腳邊有鬼火
  boo: { name: '南瓜', limit: 'spook', ...BLACK, coat: '#4A3F52', patch: '#F0933A', paw: '#F0933A', muzzle: '#6E5F78', blush: '#E07A4A', inner: '#F0933A', bs: [.86, 1.0, .76], face: [1.06, 1.0, 1.12], ears: ['up', 'fold'], tail: 'curl', spot: 1, brow: '#F0933A',
    gear: f => { const p = f.A.t / LOOP, h = f.A.head, b = { bow: 1, skip: 0 }, { x, z } = f.A.neck; return [egg(G(h, .1, .84, -.02, -4, 0, -10), [1.1, .07, 1.0], '#5A2F86', b), ...chain(G(h, .1, .84, -.02, -4, 0, -10), [[0, 0, 0, .58], [.03, .44, -.02, .38], [.14, .8, -.08, .2], [.42, 1.0 + .04 * wave(p, 2), -.1, .06]], '#5A2F86', b, 4), ring(G(h, .12, .98, -.02, -4, 0, -10), [.57, .08, .53], '#F28A2E', { tall: 1.4, ...b }), ...round(f, 14, (q, i) => limb(q, [0, .06, 0], .13, [0, -.3 - (i % 2) * .12, .05], .03, i % 2 ? '#F28A2E' : '#5A2F86', { skip: 1, collar: 1 }), .04), egg(G(f.A.tag, 0, -.04, .08), [.21, .18, .17], '#F68A2A', { gloss: .6, collar: 1 }), ...[-1, 1].map(k => egg(G(f.A.tag, k * .08, 0, .24), [.035, .045, .02], '#FFE27A', { glow: 1, collar: 1 })),
      ...[0, 1, 2].map(i => { const a = (p + i / 3) * 6.2832; return limb(G(f.A.base, Math.sin(a) * 1.6, .5 + .2 * wave(p * 2 + i / 3), Math.cos(a) * 1.0), [0, 0, 0], .13, [.03, .36 + .06 * wave(p, 5), 0], .01, i % 2 ? '#8FF0B8' : '#B98CFF', { glow: 1 }); })]; } },
  // 薑餅：薑餅色的小狗，身上一圈一圈白色糖霜，戴聖誕帽，胸口兩顆糖果鈕釦
  ginge: { name: '薑餅', limit: 'xmas', coat: '#C98750', patch: '#C98750', paw: '#D99A62', muzzle: '#E8BC8C', blush: '#F2857A', inner: '#E8A08A', nose: '#4A2A1C', line: '#4A2A1C', tip: '#A8683A', bs: [.92, 1.0, .82], face: [1.12, .96, 1.0], ears: ['round', 'round'], tail: 'curl', big: 1.04,
    gear: f => { const p = f.A.t / LOOP, h = f.A.head, b = { bow: 1, skip: 0 }, W = '#FFFDF6', zig = (m, r, z, y, n) => Array.from({ length: n }, (_, i) => { const at = q => { const a = q / n * 6.2832; return [Math.sin(a) * r, y + (q % 2 ? .07 : -.07), Math.cos(a) * z]; }; return limb(m, at(i), .04, at(i + 1), .04, W, { gloss: .6, skip: 1 }); }); return [...zig(f.A.root, f.A.bs[0] + .04, f.A.bs[2] + .05, .62, 20), ...f.A.arms.flatMap(a => { const m = a.F.map((v, i) => a.E[i] + (v - a.E[i]) * .62); return [egg(G(f.A.root, ...m), [a.w + .05, .06, a.w + .05], W, { gloss: .6 })]; }), ...[['#E2382E', 1.52], ['#2F8E5B', 1.12]].map(([c, y]) => egg(G(f.A.root, 0, y, f.A.bs[2] + .08), [.12, .12, .07], c, { gloss: 1.2, skip: 1 })),
      egg(G(h, .06, .74, 0, 0, 0, -8), [1.0, .2, .96], W, b), ...chain(G(h, .06, .8, 0, 0, 0, -8), [[0, 0, 0, .8], [.1, .44, -.06, .56], [.42, .74, -.14, .32], [.86, .66 + .05 * wave(p, 2), -.12, .16]], '#D8302A', b, 4), egg(G(h, 1.04, .62 + .05 * wave(p, 2), -.12), [.22, .22, .22], W, b), limb(f.A.root, [-.3, 1.94, f.A.bs[2] + .02], .13, [.02, 1.86, f.A.bs[2] + .14], .06, '#2F8E5B', { skip: 1, collar: 1 }), limb(f.A.root, [.34, 1.94, f.A.bs[2] + .02], .13, [.02, 1.86, f.A.bs[2] + .14], .06, '#2F8E5B', { skip: 1, collar: 1 }), egg(G(f.A.root, .02, 1.86, f.A.bs[2] + .18), [.09, .09, .07], '#F2B632', { gloss: 1.2, skip: 1, collar: 1 }),
      ...[0, 1, 2, 3].map(i => { const q = (p + i / 4) % 1, a = i * 1.9 + q; return egg(G(f.A.base, Math.sin(a) * 1.7, 4.2 - q * 4, Math.cos(a) * .9), [.06 * hill(q) + .01, .06 * hill(q) + .01, .05 * hill(q) + .01], '#FFFFFF', { glow: 1 }); })]; } },
  ...KIN, ...KITH, ...WILDS, ...MUSES, ...VOGUES, ...HERD,
};

// o：turn 左右看、nod 抬頭低頭、tilt 歪頭（度）；t 秒；talk、blink 0 到 1；wag 尾巴搖多快；kind 哪一隻；pose 現在這一刻的姿勢（poses.js 算好的）
const HANG = [-66, 56, -66, 56], CARRY = [-30, 30, 5, 2];
export function dog({ t = 0, turn = 0, nod = 0, tilt = 0, talk = 0, blink = 0, wag = 1, hop = 0, hold = 0, kind = 'iron', cut, lid, pose = {} } = {}) {
  const D = DOGS[kind] || DOGS.iron; if (D.human) return human({ t, turn, nod, tilt, talk, blink, hop, hold, kind, cut, lid, pose });
  const P = { R: HANG, L: HANG, wag: 1, al: 1, ...pose }; if (hold && !P.grip) P.R = CARRY; nod += P.nod || 0; turn += P.turn || 0; tilt += P.tilt || 0; talk = Math.max(talk, P.talk || 0); wag *= P.wag;
  const { coat, patch, paw } = D, X = D.gloss ? { gloss: D.gloss } : {}, fur = D.stripe ? { wrap: brindle('body-' + coat, ...D.stripe, 230) } : {}, furry = D.stripe ? { wrap: brindle('head-' + coat, ...D.stripe, 64, .6) } : {}, slim = D.arm || (D.bs[0] < .8 ? .86 : 1);
  // base：腳踩的地方；root：身體，從屁股的高度彎。whole：腳也跟著身體翻
  const b = Math.sin(t * W) * .018, base = at(P.x || 0, hop + (P.y || 0), P.z || 0, 0, P.yaw || 0, 0), root = mul(base, mul(at(0, .5, 0, P.lean || 0, 0, P.roll || 0), at(0, -.5, 0))), low = P.whole ? root : base, H = G(root, 0, 2.06 + b, .02, -nod, turn, -tilt), C = G(H, 0, .98, .05), hs = D.hs || [1.2, 1.04, 1.02], arm = D.sleeve || coat, parts = [];
  const body = G(root, 0, 1.16, 0), bs = [D.bs[0], D.bs[1] + b, D.bs[2]], arms = [], feet = [], wide = .43 * (D.bs[0] / .86); let grip;
  parts.push(egg(body, bs, coat, { skip: 1, ...X, ...fur })); if (D.spot) parts.push(egg(body, bs.map(v => v * 1.012), patch, { skip: 1, clip: [.62, -.42, .66, -.42] })); if (D.bib) parts.push(egg(body, bs.map(v => v * 1.012), D.bib, { skip: 1, clip: [0, -.4, -.92, -.665] })); if (D.belly) parts.push(egg(body, bs.map(v => v * 1.012), D.belly, { skip: 1, clip: [0, .16, -1, -bs[2] * .6] }));
  for (const k of [-1, 1]) {
    const [fx, fy, fz, fp = 0] = P[k > 0 ? 'RF' : 'LF'] || [0, 0, 0], F0 = G(low, k * wide + fx, fy, fz, fp, k * 8), line = mix(coat, D.rim ? '#17110F' : '#B99A80', .6);
    parts.push(egg(G(F0, 0, .2, .2), [.35, .21, .47], paw, X)); for (const x of [-.1, .1]) parts.push(limb(F0, [x, .17, .655], .018, [x, .29, .625], .018, line)); feet.push({ m: G(F0, 0, 0, .2), w: .36, l: .48, r: .37 });
    const S = [k * (D.bs[0] - .06), 1.86, .06], A = P[k > 0 ? 'R' : 'L'], wob = A === HANG ? Math.sin(t * W) * 1.5 : 0, [E, F] = reach(S, [A[0], A[1] + wob, A[2], A[3] + wob], k, .44 * P.al * (D.reach || 1), .4 * P.al * (D.reach || 1)), q = part(E, F, .72);   // reach：天生手短的
   
    if (D.fin) { const B = basis(root, F, ...hand(E, F)); parts.push(limb(root, S, .27, E, .25, arm, X), limb(root, E, .25, F, .17, arm, X), egg(G(B, 0, -.04, 0), [.22, .3, .12], arm, X)); }   // 鰭和翅膀：沒有手掌
    else parts.push(limb(root, S, .25 * slim, E, .225 * slim, arm, X), limb(root, E, .225 * slim, q, .2 * slim, arm, { ...X, ...furry }), egg(basis(root, F, ...hand(E, F)), [.25 * slim, .27 * slim, .24], paw, X)); if (D.arm > 1) parts.push(egg(G(root, ...part(S, E, .55)), [.27 * slim, .24 * slim, .25 * slim], arm, X));
    arms.push({ k, S, E, F, r: .225 * slim, w: .2 * slim }); if (k > 0) grip = at(...spot(root, add(F, [0, 0, .1])));
  }
  // 尾巴：curl 台灣犬的捲尾巴、sickle 往上翹的鐮刀尾、whip 細長垂下再翹起來、puff 一大團
  const tl = G(root, .12, .78, -.6, 0, 0, Math.sin(t * W * 4) * 13 * wag), TX = { ...X, ...furry };
  parts.push(...(TAILS[D.tail] ? TAILS[D.tail](tl, D, TX) : D.tail === 'curl' ? [...chain(tl, [[0, 0, 0, .2], [.62, .1, -.2, .24], [1.02, .55, -.26, .26], [1.06, 1.02, -.24, .24]], coat), ...chain(tl, [[1.06, 1.02, -.24, .245], [.8, 1.28, -.18, .2], [.52, 1.16, -.12, .13]], patch)] : D.tail === 'puff' ? chain(tl, [[0, 0, 0, .24], [.56, .16, -.2, .38], [.94, .62, -.24, .46], [.86, 1.12, -.2, .4], [.5, 1.26, -.12, .24]], coat, TX) : D.tail === 'whip' ? chain(tl, [[0, 0, 0, .15], [.5, -.28, -.22, .13], [1.0, -.2, -.26, .11], [1.34, .22, -.2, .085], [1.42, .6, -.14, .05]], coat, TX) : chain(tl, [[0, 0, 0, .19], [.6, .06, -.2, .2], [1.04, .46, -.24, .18], [1.16, .96, -.2, .13], [1.02, 1.32, -.16, .07]], coat, TX)));
  // 頭：face 是 [臉頰寬, 嘴巴寬, 嘴巴長]；snout 鼻子多大；big 眼睛多大
  const [cw, mw, ml] = D.face || [1, 1, 1], ns = D.snout || 1, mz = .82 + (ml - 1) * .34, nz = 1.19 + (ml - 1) * .74, tw = P.sniff ? Math.sin(t * W * 14) * .018 * P.sniff : 0;
  parts.push(egg(C, hs, coat, { skip: 0, ...X, ...furry })); if (D.spot) parts.push(egg(C, hs.map(v => v * 1.008), patch, { skip: 0, clip: [-.5, -.3, -.8, -.84] }));
  for (const k of [-1, 1]) parts.push(egg(G(C, k * .5 * cw, -.36, .36, 0, k * 20), [.56 * cw, .42, .5], coat, { skip: 0, ...X, ...furry }));
  const lip = P.mouth || (talk > .05 ? '' : D.say); if (D.beak) parts.push(...beak(C, D, Math.max(talk, { grin: .7, o: 1, tongue: .4 }[lip] || 0)));
  else parts.push(egg(G(C, 0, -.24 + tw, mz), [.5 * mw, .38 * (.6 + .4 * mw), .4 * ml], D.muzzle, { skip: 0, ...X }), egg(G(C, 0, -.03 + tw, nz, -10), [.185 * ns, .13 * ns, .11 * ns], D.nose, { gloss: .8, skip: 0 }), limb(C, [0, -.14, nz + .025], .022, [0, -.27, nz + .025], .02, D.line, { skip: 0 }), ...mouth(C, -.27, nz + .01, .125 * mw, talk, D.line, lip), ...(D.whisk ? whisker(C, D.whisk) : []));
  parts.push(...eyes(C, .47, D.eyey ?? .1, .9, .155 * (D.big || 1), { blink, side: turn / 40, rim: D.rim, eye: P.eye, lash: D.lash }));
  for (const k of [-1, 1]) parts.push(egg(G(C, k * .8, -.13, .73, 0, k * 44), [.17, .1, .05], D.blush, { skip: 0 }), ...(D.brow ? [egg(G(C, k * .36, .47, .9, -22, k * 18, k * 14), [.12, .075, .05], D.brow, { skip: 0 })] : []));
  const S = { S: [1, 1, .52], skip: 0, ear: 1 };
  D.ears.forEach((e, i) => {
    const k = i ? 1 : -1, sw = Math.sin(t * W + i) * 2 + (P.ear || 0); if (EARS[e]) return parts.push(...EARS[e](C, k, sw, D, S));
    if (e === 'up') { const m = G(C, k * .66, .72, -.05, -6, k * -14, k * -(14 + sw)); parts.push(limb(m, [0, 0, 0], .36, [k * .06, .78, 0], .1, coat, { ...S, ...X }), limb(m, [0, .06, .2], .22, [k * .045, .66, .13], .06, D.inner, S)); if (D.tip) parts.push(limb(m, [k * .05, .62, -.02], .165, [k * .062, .8, -.01], .095, D.tip, S)); }
    if (e === 'wing') { const m = G(C, k * .8, .62, -.06, -4, k * -8, k * -(34 + sw)); parts.push(limb(m, [0, 0, 0], .42, [k * .02, .5, 0], .27, coat, { ...S, ...X }), limb(m, [0, .06, .2], .26, [k * .02, .44, .16], .17, D.inner, S), limb(m, [k * .02, .54, .06], .265, [k * .42, .36, .42], .1, mix(coat, '#8A7570', .2), { S: [1, 1, .7], skip: 0, ear: 1, ...X })); }
    if (e === 'flop') { const m = G(C, k * .8, .74, .04, 4 + nod * .7, k * -10, k * (22 + sw * 2)), Z = { S: [1, 1, .5], skip: 0, ear: 1, ...X }, c = mix(coat, '#1B1413', .28); parts.push(limb(m, [k * -.1, .02, 0], .26, [k * .3, -.2, .06], .3, c, Z), limb(m, [k * .3, -.2, .06], .3, [k * .42, -.86, .16], .26, c, Z), limb(m, [k * .36, -.34, .16], .15, [k * .42, -.84, .26], .12, mix(coat, D.inner, .35), Z)); }
    if (e === 'fold') { const m = G(C, k * .68, .7, -.05, -4, k * -12, k * -(20 + sw)); parts.push(limb(m, [0, 0, 0], .36, [k * .04, .42, 0], .26, patch, { ...S, ...X }), limb(m, [k * .04, .44, .06], .25, [k * .2, .16, .68], .11, mix(patch, D.rim ? '#8A7570' : '#6A3A1C', .22), { S: [1, 1, .62], skip: 0, ear: 1 })); }
    if (e === 'drop') { const m = G(C, k * .84, .62, .02, 6 + nod * .8, 0, k * (14 + sw * 2)), Z = { S: [.5, 1, 1], skip: 0, ear: 1 }; parts.push(limb(m, [0, .06, 0], .27, [k * .34, -.5, .06], .36, mix(coat, '#3A2620', .3), Z), limb(m, [k * .34, -.5, .06], .36, [k * .36, -.84, .1], .2, mix(coat, '#3A2620', .3), Z)); }
    if (e === 'round') { const m = G(C, k * .74, .74, -.02, -4, k * -10, k * -(24 + sw)); parts.push(limb(m, [0, 0, 0], .36, [0, .34, 0], .27, coat, { ...S, ...X }), limb(m, [0, .06, .2], .2, [0, .32, .16], .15, D.inner, S)); }
  });
  const f = { parts, orb: [{ m: C, r: 1.08 }, { m: body, r: .84 * (D.bs[0] / .86) }], view: { side: .1 }, A: { kind: 'dog', root, base, head: C, hs, body, bs, arms, feet, grip, t, waist: { m: G(root, 0, .98, 0), x: bs[0] + .04, z: bs[2] + .05 }, neck: { m: G(root, 0, 2.08, 0, 5), x: .66 * (D.bs[0] / .86) ** .5, z: .62 }, tag: G(root, 0, 1.8, .82 * (D.bs[2] / .76), -14), chest: { y: 1.5, z: bs[2] + .02, w: 1 },
    shell: (c, o = {}) => [egg(body, bs.map(v => v * (o.k || 1.055)), c, { skip: 1, clip: [0, -1, 0, o.long ? .8 : .46], box: [0, .16, 1.02, .66], ...o.x })],
    sleeve: (c, long, cuff) => arms.flatMap(({ S, E, F, r }) => { const M = long ? part(E, F, .55) : part(S, E, .8), q = long ? E : S; return [limb(root, S, r + .07, long ? E : M, r + .06, c), ...(long ? [limb(root, E, r + .06, M, r + .045, c)] : []), ...(cuff ? [limb(root, part(q, M, .86), r + .065, M, r + .065, cuff)] : [])]; }) } };
  parts.push(...(D.gear?.(f) || []), ...(P.add?.(f) || []).map(q => ({ ...q, prop: 1 }))); return f;
}
// 手掌的方向：y 順著前臂，x 朝旁邊
function hand(E, F) { const y = unit(F.map((v, i) => v - E[i])), z = Math.abs(y[2]) > .92 ? [0, 1, 0] : [0, 0, 1], x = unit(cross(y, z)); return [x, y]; }

// ---------- 松鼠 ----------
export const COAT = { fur: '#C67C3E', deep: '#8E5228', cream: '#FBE4C2' };   // 原本的毛色，別的顏色在 wear.js
// 松鼠的頭：C 是頭的中心。動作示範也用這顆，所以分出來
export function noggin(C, { t = 0, turn = 0, talk = 0, blink = 0, full = 0, eye, say, coat = COAT } = {}) {
  const parts = [], { fur, deep, cream } = coat;
  parts.push(egg(C, [1.2, 1, 1], fur, { skip: 0 })); for (const k of [-1, 1]) parts.push(egg(G(C, k * (.4 + .1 * full), -.34, .55), [.5 + .15 * full, .4 + .13 * full, .48 + .08 * full], cream, { skip: 0 }));
  for (const k of [-1, 1]) { const e = G(C, k * .7, .68, -.04, -4, k * -14, k * -(16 + Math.sin(t * W + k) * 1.5)), S = { S: [1, 1, .55], skip: 0, ear: 1 }; parts.push(limb(e, [0, 0, 0], .33, [k * .08, .7, 0], .1, fur, S), limb(e, [0, .05, .2], .2, [k * .06, .56, .14], .06, '#EBA48C', S), limb(e, [k * .06, .6, 0], .13, [k * .2, 1.0, 0], .02, deep, S)); parts.push(egg(G(C, k * (.86 + .06 * full), -.06, .67, 0, k * 50), [.14, .085, .05], '#F0967C', { skip: 0 })); }
  parts.push(limb(C, [-.1, .9, .3], .13, [.12, 1.22, .34], .03, deep, { skip: 0 }), limb(C, [.12, .9, .3], .12, [.32, 1.12, .32], .03, deep, { skip: 0 }), ...eyes(C, .46, .1, .87, .15, { blink, side: turn / 40, eye }));
  if (eye !== 'mad' && eye !== 'sad') for (const k of [-1, 1]) parts.push(limb(C, [k * .3, .43, .93], .034, [k * .62, .5, .8], .028, deep, { skip: 0 }));
  parts.push(egg(G(C, 0, -.12, 1.04, -8), [.12, .085, .08], INK, { gloss: .8, skip: 0 }), ...mouth(C, -.3, 1.0, .1, talk, '#7A4526', say)); if (say !== 'o' && say !== 'flat' && say !== 'sad') parts.push(egg(G(C, 0, say === 'grin' ? -.36 : -.44 - talk * .04, say === 'grin' ? 1.02 : .97), [.085, .08, .035], '#FFFFFF', { e: [.4, .4], skip: 0 }));
  return parts;
}
// g：各部位 0 到 1 的肌肉量，練哪裡就大哪裡。R、L 是右手左手（畫面右邊是 R），RL、LL 是腿，w 是腰怎麼彎 [往前, 轉, 側]
const FLEX = [-10, 90, 82, 90], HOLD = [-60, 58, 37, -8], STAND = [-78, 86, -78, 86];
export function squirrel({ t = 0, turn = 0, nod = 0, tilt = 0, talk = 0, blink = 0, hop = 0, hold = 0, g = {}, pose = {}, coat = COAT } = {}) {
  const q = { chest: 0, back: 0, legs: 0, shoulder: 0, arms: 0, core: 0, cheek: 0, ...g }, { fur, deep, cream } = coat, P = { R: FLEX, L: FLEX, RL: STAND, LL: STAND, al: 1, ll: 1, ...pose }, b = Math.sin(t * W) * .02, parts = []; if (hold && !P.grip) P.R = HOLD; nod += P.nod || 0; turn += P.turn || 0; tilt += P.tilt || 0; talk = Math.max(talk, P.talk || 0);
  // root：骨盆和腿；up：腰以上
  const root = at(P.x || 0, hop + (P.y || 0), P.z || 0, P.lean || 0, P.yaw || 0, P.roll || 0), up = P.w ? mul(root, mul(at(0, 1, 0, P.w[0], P.w[1], P.w[2]), at(0, -1, 0))) : root;
  const wide = .7 + .36 * q.back, chest = G(up, 0, 1.72 + b, 0), cs = [wide, .6, .52 + .1 * q.chest], hips = G(root, 0, 1.06, 0), ps = [.62 + .06 * q.core, .56, .52], sx = wide + .1 + .12 * q.shoulder, sy = 2.0 + b;
  // 尾巴：一大團，尖端往外捲
  const sway = G(root, 0, 0, 0, 0, 0, Math.sin(t * W - 1) * 1.6 + (P.tail || 0)), tail = [[.3, .62, -.5, .34], [.95, .6, -.8, .56], [1.5, 1.1, -.9, .74], [1.74, 1.9, -.9, .82], [1.6, 2.72, -.86, .76], [1.2, 3.3, -.8, .58], [.92, 3.36, -.72, .4]]; parts.push(...chain(sway, tail, deep), ...chain(sway, tail.map(([x, y, z, r]) => [x, y, z + r * .52, r * .58]), fur));
  parts.push(limb(up, [0, 1.72 + b, 0], .5, [0, 1.1, 0], .5, fur, { S: [1.12, 1, .96], skip: 1 }), egg(chest, cs, fur, { skip: 1 }), egg(hips, ps, fur, { skip: 1 }), egg(G(up, 0, 1.44, .13), [.44 + .04 * q.core, .56, .42], cream, { skip: 1 }));
  for (const k of [-1, 1]) parts.push(egg(G(up, k * (.27 + .06 * q.chest), 1.86 + b, .38 + .03 * q.chest, -8, k * 14), [.29 + .13 * q.chest, .2 + .1 * q.chest, .13 + .13 * q.chest], mix(fur, cream, .46), { skip: 1 }));
  if (q.core > .15) { const c = mix(cream, deep, .34), n = q.core > .55 ? 3 : 2, z = .588; parts.push(limb(up, [0, 1.62, z], .014, [0, 1.62 - n * .15, z - .02], .014, c, { skip: 1 })); for (let i = 1; i < n + 1; i++) parts.push(limb(up, [-.19, 1.64 - i * .15, z - .045], .013, [.19, 1.64 - i * .15, z - .045], .013, c, { skip: 1 })); }
  // 腿和腳
  const lr = .3 + .13 * q.legs, ar_ = .2 + .06 * q.legs, legs = [-1, 1].map(k => { const v = P[k > 0 ? 'RL' : 'LL'], H = [k * .3, .86, 0], [K, F] = reach(H, v, k, .285 * P.ll, .285 * P.ll); return { k, H, K, F, m: G(root, ...F, v[4] || 0, k * (10 + (v[5] || 0))) }; });
  for (const { k, H, K, F, m } of legs) parts.push(limb(root, H, lr, K, (lr + ar_) / 2, fur), limb(root, K, (lr + ar_) / 2, F, ar_, fur), egg(G(m, k * .03, -.15, .1), [.26, .15, .4], deep));
  const bottom = (c, d, long, tall) => [...legs.flatMap(({ H, K, F }) => (long ? [limb(root, H, lr + .06, K, (lr + ar_) / 2 + .06, c, { skip: 1 }), limb(root, K, (lr + ar_) / 2 + .06, part(K, F, .82), ar_ + .06, c, { skip: 1 })] : [limb(root, H, lr + .06, part(H, K, .86), lr + .045, c, { skip: 1 })])), egg(G(root, 0, .98, .01), [ps[0] * 1.13, .5, ps[2] * 1.14], c, { skip: 1, clip: [0, 1, 0, .25] }), ring(G(root, 0, 1.22, .01), [ps[0], .055, ps[2] * 1.02], d, { skip: 1, tall })];
  // 手臂：手肘彎得越多，二頭越鼓
  const ar = .21 + .12 * q.arms, La = (.57 + .12 * q.arms) * P.al, Lb = .73 * P.al, arms = []; let grip;
  for (const k of [-1, 1]) {
    const A = P[k > 0 ? 'R' : 'L'], S = [k * sx, sy, 0], [E, F] = reach(S, A, k, La, Lb), u = unit(E.map((v, i) => v - S[i])), v = unit(F.map((a, i) => a - E[i])), c = dot(u, v), n = 1 - c * c > .02 ? unit(v.map((a, i) => a - u[i] * c)) : unit(cross(u, Math.abs(u[0]) > .9 ? [0, 0, 1] : [1, 0, 0])), fat = .45 + .55 * Math.min(1, Math.max(0, 1 - c)), M = add(part(S, E, .5), n, (.05 + .12 * q.arms) * fat), B = basis(up, M, u, n), fist = add(F, v, .16), [hx, hy] = hand(E, F), palm = basis(up, fist, hx, hy), way = P[k > 0 ? 'rh' : 'lh'], T = [.23, .21, .22];
    parts.push(egg(G(up, ...S), [.26 + .17 * q.shoulder, .25 + .15 * q.shoulder, .25 + .12 * q.shoulder], fur), limb(up, S, ar + .02, E, ar, fur), egg(B, [.25 + .1 * q.arms, (.16 + .19 * q.arms) * (.6 + .4 * fat), .2 + .08 * q.arms], fur), limb(up, E, ar * .92, F, ar * .74, fur), egg(palm, T, fur));
    if (way && !(hold && k > 0)) parts.push(...{ peace: [[.07, .1, .16, .44], [-.07, .1, -.14, .44]], point: [[0, .1, 0, .48]], thumb: [[0, 0, 0, .4]], open: [[-.15, .08, -.25, .32], [-.05, .12, -.09, .4], [.06, .12, .09, .4], [.16, .08, .25, .3]] }[way].map(([a, c, d, e]) => limb(way === 'thumb' ? at(...spot(up, fist)) : palm, [a, c, .02], .082, [d, e, .02], .07, fur)));
    arms.push({ k, S, E, F, r: ar, w: ar * .8 }); if (k > 0) grip = at(...spot(up, fist));
  }
  const H = G(up, 0, 2.2 + b, 0, -nod, turn, -tilt), C = G(H, 0, .98, .06), hs = [1.2, 1, 1];
  parts.push(...noggin(C, { t, turn, talk, blink, full: Math.max(q.cheek, P.full || 0), eye: P.eye, say: P.mouth, coat }));
  const f = { parts, bottom, view: { side: .36 }, orb: [{ m: C, r: 1.04 }, { m: chest, r: .62 }], A: { kind: 'squirrel', root: up, base: root, head: C, hs, body: chest, bs: cs, arms, grip, t, feet: legs.map(({ k, m }) => ({ m: G(m, k * .03, -.3, .1), w: .3, l: .46, r: lr + .1 })), waist: { m: G(root, 0, 1.27, .02), x: ps[0] * 1.09, z: ps[2] * 1.18 }, neck: { m: G(up, 0, 2.2 + b, .02, 8), x: .5 + .1 * q.back, z: .46 }, tag: G(up, 0, 1.92 + b, .6 + .12 * q.chest, -12), chest: { y: 1.74, z: .62 + .14 * q.chest, w: .9 },
    shell: (c, o = {}) => [egg(G(up, 0, 1.7 + b, .02), [cs[0] + .07, .66, .6 + .15 * q.chest], c, { skip: 1, box: [0, .03, .98, .64], ...o.x }), egg(G(up, 0, 1.36, .02), [Math.min(cs[0] + .02, .82), .52, .6], c, { skip: 1, clip: [0, -1, 0, o.long ? .5 : .14], e: [.7, 1], ...(o.x?.wrap ? o.x : {}) })],
    sleeve: (c, long, cuff) => arms.flatMap(({ S, E, F, r }) => { const M = part(S, E, .62), u = unit(E.map((v, i) => v - S[i])), v = unit(F.map((a, i) => a - E[i])), k = dot(u, v), n = 1 - k * k > .02 ? unit(v.map((a, i) => a - u[i] * k)) : unit(cross(u, Math.abs(u[0]) > .9 ? [0, 0, 1] : [1, 0, 0])); return [egg(G(up, ...S), [.31 + .17 * q.shoulder, .3 + .15 * q.shoulder, .3 + .12 * q.shoulder], c), ...(long ? [limb(up, S, r + .1, E, r + .06, c), egg(basis(up, add(part(S, E, .5), n, .06), u, n), [.3, .24 + .2 * q.arms, .26 + .07 * q.arms], c), limb(up, E, r + .05, part(E, F, .86), r * .8 + .04, c)] : [limb(up, S, r + .11, M, r + .12, c)]), ...(cuff ? [limb(up, ...(long ? [part(E, F, .8), r * .82 + .06, part(E, F, .94), r * .8 + .06] : [M, r + .13, add(M, E.map((v, i) => v - S[i]), .05), r + .13]), cuff)] : [])]; }) } };
  if (coat.gloss) for (const q of parts) if (q.c === fur || q.c === deep) q.gloss = coat.gloss;
  parts.push(...(P.add?.(f) || []).map(q => ({ ...q, prop: 1 }))); return f;
}
