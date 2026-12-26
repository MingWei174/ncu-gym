// 公仔身上、飄在旁邊的立體寶石和花。平面的寶石在 facet.js，名字和顏色在 moons.js
import { G } from './cast.js';
import { css } from './facet.js';
import { egg, limb, pic, strand } from './figure.js';
import { BLOOMS, STONES } from './moons.js';

const { sin, cos, PI, abs, floor } = Math, TAU = PI * 2;
// 刻面用畫的，貼在兩個對接的圓錐上；轉一下，亮的那面就會換
const skin = (m, up) => pic(`gem-${m}-${up}`, 256, 64, (x, w, h) => { const { c: [k0, k1, k2, k3, k4], cut } = STONES[m], C = cut === 'opal' ? ['#FF9AC0', '#9BF0D0', '#8FC8FF', '#FFE08A', '#D9B0FF', '#FFFFFF'] : up ? [k3, k2, k4, k3, k2, k3] : [k2, k1, k3, k1, k2, k0], n = 12; for (let i = 0; i < n; i++) { const a = i * w / n, b = (i + 1) * w / n; x.fillStyle = css(C[i % 6]); x.fillRect(a, 0, b - a + 1, h); x.fillStyle = css(C[(i + 2) % 6]); x.beginPath(); x.moveTo(a, 0); x.lineTo(b, 0); x.lineTo((a + b) / 2, h); x.fill(); } x.strokeStyle = css(k4, .55); x.lineWidth = 1.6; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * w / n, 0); x.lineTo(i * w / n, h); x.stroke(); } });
// q 是繞著自己轉幾度。moon、opal 磨成圓的；其他的上短下長，像一顆切好的寶石
export const gem3 = (m, k, s = .2, q = 0, o = {}) => { const { c, cut } = STONES[k], O = { gloss: 1.5, glow: .42, ...o }, M = G(m, 0, 0, 0, 0, q); if (cut === 'moon' || cut === 'opal') return [egg(M, [s * .92, s, s * .8], c[2], { ...O, wrap: skin(k, 1), gloss: 1.8, ...(cut === 'moon' && { wrap: undefined, c: c[3], glow: .55 }) })]; const [w, a, b] = { eye: [.62, 1.15, 1.15], drop: [.8, 1.25, .8], step: [.78, .9, .9], tri: [.95, .5, 1.05], kite: [.66, .7, 1.4], long: [.6, 1.2, 1.2], side: [1.05, .42, 1.1] }[cut] || [.92, .62, 1.0]; return [limb(M, [0, 0, 0], s * w, [0, s * a, 0], s * (a < .8 ? .46 : .06), c[3], { ...O, wrap: skin(k, 1), clip: [0, 1, 0, s * a] }), limb(M, [0, 0, 0], s * w, [0, -s * b, 0], s * .04, c[2], { ...O, wrap: skin(k, 0), clip: [0, 1, 0, .001] }), ...(a < .8 ? [egg(G(M, 0, s * a, 0), [s * .5, s * .04, s * .5], c[4], { ...O, e: [.3, 1] })] : [])]; };
// 從石頭裡長出來的水晶柱：從 p 往 v 的方向長 l 那麼長
export const spike = (m, k, p, v, l, w, o = {}) => { const { c } = STONES[k], e = p.map((n, i) => n + v[i] * l), n = p.map((a, i) => a + v[i] * l * .72); return [limb(m, p, w, n, w * .92, c[2], { gloss: 1.4, glow: .34, wrap: skin(k, 0), ...o }), limb(m, n, w * .92, e, w * .06, c[3], { gloss: 1.4, glow: .4, wrap: skin(k, 1), ...o })]; };

// 每種花的立體花瓣 [幾片, 多長, 多寬, 翹多少, 收尖多晚, 裡面顏色, 外面顏色]，由外往裡。bell 是一顆一顆的鈴蘭
const PETALS = [
  [[5, 1, .5, .18, 5, '#FF9AB4', '#E23A6A']], [[5, 1, .46, .1, 5, '#5A2BB0', '#9F72EA']], [[5, 1, .42, .16, 6, '#F78FB2', '#FFE3EC']], [[11, 1, .17, .06, 8, '#F1EEFF', '#FFFFFF']], [], [[4, 1, .58, .05, 6, '#7F9AF0', '#B9C6FF']], [[8, 1, .24, .34, 3, '#FFE3F0', '#F67FB6'], [6, .66, .22, .6, 3, '#FFFFFF', '#FFB3D6']], [[14, 1, .19, .08, 3, '#F7A416', '#FFCB2E']], [[7, .96, .5, .3, 9, '#FFFFFF', '#4A68E4']], [[8, 1, .34, .12, 9, '#E25C9E', '#FFB8D8']], [[7, 1, .42, .3, 6, '#F27FC0', '#C92E8A'], [6, .66, .38, .6, 6, '#FFB0DA', '#E0499A']], [[6, 1, .3, .06, 2.6, '#2F8A4E', '#1F6A3A'], [6, .9, .3, .14, 2.6, '#F0364A', '#C4142E'], [5, .56, .26, .26, 2.6, '#FF6A74', '#DE2038']],
];
const HEART = [['#FFE27A', .16], ['#FFD23A', .13], ['#FFC0D2', .13], ['#FFC52E', .3], [], ['#FFFFFF', .12], ['#FFD23A', .24], ['#6B3A14', .46], ['#FFE27A', .1], ['#FFC52E', .26], ['#FFD23A', .2], ['#FFD94A', .22]];
const ramp = (a, b) => pic(`pet-${a}${b}`, 16, 64, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, css(a)); g.addColorStop(.55, css(b)); g.addColorStop(1, css(b)); x.fillStyle = g; x.fillRect(0, 0, w, h); });
// 一朵立體的花：m 是花心，臉朝 +z；s 是半徑
export const bud3 = (m, k, s = .2, o = {}) => {
  if (k === 4) return [-1, 0, 1].flatMap(i => { const x = i * s * .62, y = -abs(i) * s * .1 - s * .1; return [limb(m, [0, s * .7, 0], s * .06, [x, y + s * .36, 0], s * .06, '#4F9A54', o), limb(m, [x, y + s * .2, 0], s * .2, [x, y - s * .2, s * .05], s * .36, '#FFFFFF', { ...o, clip: [0, -1, 0, -(y - s * .26)], glow: .2 }), egg(G(m, x, y - s * .3, s * .06), [s * .1, s * .1, s * .1], '#FFE27A', o)]; });
  const [c, r] = HEART[k]; return [...PETALS[k].flatMap(([n, L, w, up, late, a, b], j) => Array.from({ length: n }, (_, i) => { const q = (i + j * .5) / n * TAU, X = sin(q), Y = cos(q); return strand(m, [X * s * .08, Y * s * .08, s * .02 * j], [X * s * L * .55, Y * s * L * .55, s * (up * .7 + .05 * j)], [X * s * L, Y * s * L, s * (up * .5 + .04 * j)], s * w, b, { start: .4, late, flat: .22, wrap: ramp(a, b), glow: .16, ...o }); })), egg(G(m, 0, 0, s * .12), [s * r, s * r, s * r * .6], c, { glow: .2, ...o }), ...(k === 7 ? [egg(G(m, 0, 0, s * .2), [s * .3, s * .3, s * .24], '#8A4E1C', o)] : k === 11 ? [0, 1, 2, 3].map(i => egg(G(m, sin(i * 1.57) * s * .1, cos(i * 1.57) * s * .1, s * .22), [s * .07, s * .07, s * .07], '#9AD24A', o)) : [])];
};
// 一片花瓣
export const petal3 = (m, k, s, o = {}) => egg(m, [s, s * .62, s * .14], BLOOMS[k].c[k === 3 || k === 4 ? 1 : floor(s * 100) % 2 ? 1 : 2], { glow: .4, ...o });
