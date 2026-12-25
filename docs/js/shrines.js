// 十二星座的星宮：同一座圓形神殿，星門裡是那個星座的星圖，門口站著夥伴的金像，四周的東西每一座都不一樣
import { dot, fire, fr, hump, jet, petals, seg } from './decor.js';   // 互相拿：這裡只在畫的時候才用到
import { drawDoll } from './doll.js';
import { glow, rays, rgba, rnd, starry, TAU } from './fx.js';
import { drawSign, heaven, SIGNS } from './signs.js';
import * as T from './town.js';

const { P, disc, cyl, line, poly, oval, box, col, lite, SHADE, pen } = T.kit, { sin, cos, abs } = Math;
const GATE = 92, RAD = 58, Y = '#F2C04A';   // 星門中心多高、半徑（畫面座標）
// 每一座四周的東西
const AROUND = {
  capri: o => { const { c, S, z, t } = o; for (const [x, y] of [[.3, 1.5], [1.5, .3], [1.72, 1.3], [1.3, 1.72]]) for (const d of [-9, 9]) jet(o, S(x, y, 2), 26, d, rgba('#BDF2F2', .85), x); bubbles(o, '#D9FBFF', 12); },
  aqua: o => { const { c, S, z, t } = o; for (let k = 0; k < 2; k++) for (let i = 0; i < 40; i++) { const q = i / 40, a = q * TAU * 1.1 + t * .8 + k * Math.PI, [x, y] = S(1 + cos(a) * .86, 1 + sin(a) * .86, 14 + 60 * q + 5 * sin(q * 18 - t * 3)); dot(c, [x, y], (2.2 + 3.4 * hump(q)) * z, i % 5 ? rgba('#6FD0F8', .85) : '#FFFFFF'); } },
  pisce: o => { const { c, S, z, t } = o; bubbles(o, '#FFE3F2', 12); for (const [k, s] of [[0, '#FF9DBB'], [1, '#7CC8F5']]) { const a = t * .7 + k * Math.PI, [x, y] = S(1 + cos(a) * .92, 1 + sin(a) * .92, 44 + 8 * sin(t * 2 + k)), d = cos(a + .8) > 0 ? -1 : 1; c.fillStyle = s; c.beginPath(); c.ellipse(x, y, 11 * z, 6 * z, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - d * 9 * z, y); c.lineTo(x - d * 19 * z, y - 6 * z); c.lineTo(x - d * 19 * z, y + 6 * z); c.fill(); dot(c, [x + d * 6 * z, y - 1.6 * z], 1.5 * z, '#2A2140'); } },
  aries: o => { for (const [x, y] of [[.26, 1.44], [1.44, .26], [1.74, 1.24], [1.24, 1.74]]) fire(o, o.S(x, y, 16), 11, 30); embers(o, '#FFB03A', 12); },
  tauru: o => petals(o, 20, 2, 120, ['#8FCB6A', '#FFE27A', '#FFFFFF']),
  gemin: o => { const { c, S, z, t } = o; for (const k of [0, 1]) { const a = t * .6 + k * Math.PI, [x, y] = S(1 + cos(a) * .9, 1 + sin(a) * .9, 70 + 14 * sin(a * 2)); glow(c, x, y, 30 * z, k ? '#C9BEFF' : '#FFD36B', .8); dot(c, [x, y], 9 * z, k ? '#D9D2FF' : '#FFC94A'); if (k) dot(c, [x + 4 * z, y - 2 * z], 7.6 * z, '#5A3BA8'); else for (let i = 0; i < 8; i++) { const q = i / 8 * TAU + t; seg(c, [x + cos(q) * 11 * z, y + sin(q) * 11 * z], [x + cos(q) * 16 * z, y + sin(q) * 16 * z], '#FFC94A', 2.4 * z); } } },
  cance: o => { const { c, S, z, t } = o; for (let i = 0; i < 3; i++) { const k = fr(t * .3 + i / 3), [x, y] = S(1, 1, 1); c.strokeStyle = rgba('#FFFFFF', .7 * (1 - k)); c.lineWidth = 3 * z * (1 - k); c.beginPath(); c.ellipse(x, y, (54 + 40 * k) * z, (27 + 20 * k) * z, 0, 0, 7); c.stroke(); } bubbles(o, '#FFF0E0', 10); },
  leo: o => { const { c, S, z, t } = o, p = S(1, 1, GATE); embers(o, '#FFE27A', 14); for (let i = 0; i < 6; i++) { const k = hump(t * .4 + i / 6); starry(c, p[0] + cos(i * 1.05) * 78 * z, p[1] + sin(i * 1.05) * 66 * z, 9 * z * k, '#FFF3C0', k); } },
  virgo: o => petals(o, 22, 2, 130, ['#FFD98A', '#F9A8C0', '#FFFFFF']),
  libra: o => { const { c, S, z, t } = o, s = .16 * sin(t * 1.1); for (const k of [-1, 1]) { const [x, y] = S(1, 1, GATE + 74), X = x + k * 62 * z * cos(s), Yk = y + k * 62 * z * sin(s); seg(c, [x, y], [X, Yk], Y, 3.4 * z); for (const d of [-9, 9]) seg(c, [X, Yk], [X + d * z, Yk + 26 * z], Y, 1.2 * z); c.fillStyle = Y; c.beginPath(); c.ellipse(X, Yk + 26 * z, 13 * z, 6 * z, 0, 0, Math.PI); c.fill(); starry(c, X, Yk + 18 * z, 8 * z, k > 0 ? '#C9D8FF' : '#FFD9A8'); } petals(o, 10, 2, 120, ['#FFFFFF', '#E6D9F7']); },
  scorp: o => { for (const [x, y] of [[.26, 1.44], [1.44, .26], [1.74, 1.24], [1.24, 1.74]]) { const [a, b] = o.S(x, y, 14); for (let i = 0; i < 5; i++) { const k = fr(o.t * .8 + i / 5 + x); dot(o.c, [a + sin(o.t * 3 + i * 2) * 3 * o.z, b - k * 30 * o.z], 6.5 * o.z * (1 - k), rgba(i % 2 ? '#C95BFF' : '#FF7AA8', .85 * (1 - k))); } } embers(o, '#D98CFF', 12); },
  sagit: o => { const { c, S, z, t } = o, [x, y] = S(1, 1, GATE); for (let i = 0; i < 5; i++) { const k = fr(t * .4 + i / 5), a = x + (110 - 190 * k + (i % 2) * 30) * z, b = y + (-88 + 130 * k - (i % 3) * 14) * z, q = c.createLinearGradient(a, b, a + 40 * z, b - 28 * z); q.addColorStop(0, rgba('#FFFFFF', hump(k))); q.addColorStop(1, rgba('#9A8BFF', 0)); c.strokeStyle = q; c.lineWidth = 3 * z; c.lineCap = 'round'; c.beginPath(); c.moveTo(a, b); c.lineTo(a + 40 * z, b - 28 * z); c.stroke(); starry(c, a, b, 7 * z * hump(k), '#FFE9A8', hump(k)); } },
};
const bubbles = ({ c, S, z, t }, s, n) => { for (let i = 0; i < n; i++) { const k = fr(t * .22 + rnd(i)), a = rnd(i + 5) * TAU, [x, y] = S(1 + cos(a) * .9, 1 + sin(a) * .9, k * 130), r = (2 + rnd(i + 9) * 3.4) * z; c.strokeStyle = rgba(s, .9 * hump(k)); c.lineWidth = 1.2 * z; c.beginPath(); c.arc(x + sin(t * 2 + i) * 4 * z, y, r, 0, 7); c.stroke(); dot(c, [x + sin(t * 2 + i) * 4 * z - r * .35, y - r * .35], r * .28, rgba('#FFFFFF', hump(k))); } };
const embers = ({ c, S, z, t }, s, n) => { for (let i = 0; i < n; i++) { const k = fr(t * .4 + rnd(i)), a = rnd(i + 5) * TAU, [x, y] = S(1 + cos(a) * .8, 1 + sin(a) * .8, k * 140); glow(c, x, y, 7 * z * (1 - k), s, .9 * (1 - k)); dot(c, [x, y], 1.7 * z * (1 - k), '#FFFDF0'); } };
const shrine = s => ({
  base: () => {
    const [n, m, l] = s.bg, [a, b] = P(1, 1), g = pen(); disc(1, 1, 0, .98, m); disc(1, 1, 1, .92, lite(m, .35)); disc(1, 1, 3, .84, n); disc(1, 1, 4, .8, lite(n, .1));
    for (let i = 0; i < 26; i++) { const q = rnd(i) * TAU, d = Math.sqrt(rnd(i + 40)) * .74, [x, y] = P(1 + cos(q) * d, 1 + sin(q) * d, 4); oval(x, y, .8 + rnd(i + 9), .6 + rnd(i + 9) * .6, i % 4 ? '#FFFFFF' : '#FFE27A', true); }
    for (let i = 0; i < 8; i++) { const q = i / 8 * TAU + .39, x = 1 + cos(q) * .88, y = 1 + sin(q) * .88; if (cos(q) + sin(q) > 1.2) continue; cyl(x, y, .05, 2, 18, '#F6EFE0', .04, null); const [u, v] = P(x, y, 23); oval(u, v, 3.6, 3.6, Y); }
    cyl(1, 1, .62, 4, 6, lite(m, .5), .62, lite(m, .7)); cyl(1, 1, .5, 10, 6, '#F6EFE0', .5, '#FFFDF6'); oval(a + 8, b - 14, 44, 14, SHADE, 2);
    // 星門的外框：兩圈金環，中間挖空給 live 畫星空
    const cy = b - GATE; g.lineWidth = 15; g.strokeStyle = col('#B9822A'); g.beginPath(); g.arc(a + 3, cy + 2, RAD + 4, 0, 7); g.stroke(); g.lineWidth = 13; g.strokeStyle = col(Y); g.beginPath(); g.arc(a, cy, RAD + 4, 0, 7); g.stroke(); g.lineWidth = 3; g.strokeStyle = col('#FFF3C4'); g.beginPath(); g.arc(a - 1, cy - 1, RAD + 8, 2.6, 5.4); g.stroke();
    for (let i = 0; i < 12; i++) { const q = i / 12 * TAU - TAU / 4, x = a + cos(q) * (RAD + 4), y = cy + sin(q) * (RAD + 4); oval(x, y, 4.4, 4.4, i === s.i ? '#FFFFFF' : m); if (i === s.i) oval(x, y, 2.6, 2.6, l, true); }
    poly([[a - 26, b - 16], [a - 14, b - 34], [a + 14, b - 34], [a + 26, b - 16]], '#F6EFE0', 2);
  },
  live: ({ c, S, z, t, dark }) => {
    const [x, y] = S(1, 1, GATE), r = (RAD - 2) * z; if (dark) glow(c, x, y, 130 * z, s.bg[1], .55); c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.translate(x - r, y - r); heaven(c, r * 2, r * 2, t, s.bg, 26); rays(c, r, r, r * 1.2, 12, t * .1, '#FFFFFF', .12); drawSign(c, s.id, r, r * .92, r * .74, t, { color: s.bg[2], width: z }); c.restore();
  },
  top: () => { const [a, b] = P(1.2, 1.2, 14); oval(a, b + 2, 22, 8, SHADE, 2); cyl(1.2, 1.2, .2, 4, 12, '#B9822A', .2, Y); drawDoll(pen(), { who: 'pet', wear: { dog: `${s.gifts[0]}.0` } }, a, b - 1, 84, { t: .5, turn: -14, stone: Y }); },
  fin: o => { const { c, S, z, t } = o, [x, y] = S(1, 1, GATE); for (let i = 0; i < 10; i++) { const q = t * .5 + i * TAU / 10, k = .5 + .5 * sin(q); if (k > .25) starry(c, x + cos(q) * (RAD + 18) * z, y + sin(q) * 20 * z, (3 + 4 * k) * z, i % 2 ? s.bg[2] : '#FFFFFF', k); } AROUND[s.id](o); },
});
export const SHRINES = Object.fromEntries(Object.values(SIGNS).map(s => [`y${s.id}`, shrine(s)]));
