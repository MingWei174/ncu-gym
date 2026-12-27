// 石破花開的畫面零件：曜石星廊是一顆裂開的大晶洞、浮花秘境是一個花草玻璃罩，還有上面那條十二個月、獎品相簿、收齊的證書。規則在 duet.js，抽的流程在 pools.js
import { html, useEffect, useRef } from '../vendor/preact-htm.js';
import { scene } from './airs.js';
import { drawDoll, still } from './doll.js';
import { poolAt, TIERS } from './duet.js';
import { Prize, prizeName } from './event.js';
import { gem } from './facet.js';
import { petal, posy } from './flora.js';
import { aura, fr, glow, hump, rays, rgba, rnd, starry, TAU } from './fx.js';
import { BLOOMS, STONES, two } from './moons.js';
import { darkbolt } from './strokes.js';
import * as T from './town.js';
import { sfx } from './sound.js';
import { Art, vibrate } from './ui.js';

const { PI, sin, cos, min, max, abs, floor } = Math, CX = 230, CY = 226, DEEP = 430, H1 = 25, GOLD = '#F0C25A';
export const NAMES = '一二三四五六七八九十'.split('').concat('十一', '十二');
const ease = k => k * k * (3 - 2 * k), poly = (x, p, c) => { x.fillStyle = c; x.beginPath(); p.forEach(q => x.lineTo(...q)); x.closePath(); x.fill(); }, box = (x, a, b, w, h, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); }, down = (x, a, b, ...cs) => { const g = x.createLinearGradient(0, a, 0, b); cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c)); return g; }, text = (x, s, a, b, z, c, al = 'center') => { x.fillStyle = c; x.font = `700 ${z}px GoRound, sans-serif`; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(s, a, b); };
export const mainOf = m => (BLOOMS[m].c[1] === '#FFFFFF' ? BLOOMS[m].c[3] : BLOOMS[m].c[1]);
export const hero = (p, pose, m = p.m) => ({ who: 'pet', wear: { dog: `${p.who}${two(m)}.0` }, pose: pose || p.stand.slice(1) });   // m 是 -1 就是原色版

// ---------- 底座：五層，由下往上越來越小、越來越難 ----------
const TIER = [...TIERS].reverse().map(([, n, w]) => [n, `${w / 10}%`]), ROCK = [['#2A2442', '#4A4168', '#CFC6EE'], ['#2E1A58', '#5A36A0', '#D9C2FF'], ['#4A3108', '#8E6416', '#FFE7A0'], ['#5A0F2E', '#B8325E', '#FFE0EA'], ['#3A2A66', '#8A6AD8', '#FFFFFF']], GIFT = [['#E9DDF0', '#FFFFFF', '#7A5A86'], ['#D9C2FA', '#F1E6FF', '#5A3A96'], ['#FFE09A', '#FFF4D0', '#8A5A10'], ['#FFB0C8', '#FFE0EA', '#A8184A'], ['#C9D8FF', '#FFFFFF', '#5A3AA0']];
const plinth = (x, i, onyx, tint) => {
  const u = 158 - i * 11.5, y = DEEP + (4 - i) * H1, [a, b, c] = (onyx ? ROCK : GIFT)[i], [s, n] = TIER[i];
  if (onyx) { poly(x, [[CX - u + 9, y], [CX + u - 9, y], [CX + u, y + 9], [CX + u - 4, y + H1 - 1], [CX - u + 4, y + H1 - 1], [CX - u, y + 9]], down(x, y, y + H1 - 1, b, a)); poly(x, [[CX - u + 9, y], [CX + u - 9, y], [CX + u, y + 9], [CX - u, y + 9]], 'rgba(255,255,255,.2)'); for (let j = 0; j < 5; j++) { const X = CX - u + 20 + rnd(i * 7 + j) * (u * 2 - 40); poly(x, [[X, y + 9], [X + 13, y + 9], [X + 5, y + H1 - 1], [X - 5, y + H1 - 1]], j % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.18)'); } x.fillStyle = tint; x.fillRect(CX - u + 5, y + H1 - 3, u * 2 - 10, 2); }
  else { box(x, CX - u, y, u * 2, H1, 5, down(x, y, y + H1, b, a)); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(CX - u, y + 7, u * 2, 1.6); box(x, CX - 9, y, 18, H1, 0, tint); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(CX - 9, y, 5, H1); x.fillStyle = 'rgba(90,40,80,.16)'; x.fillRect(CX - u + 3, y + H1 - 2, u * 2 - 6, 2); }
  text(x, s, CX - 74, y + 14, 12.5, c); text(x, n, CX + 78, y + 14, 12.5, c);
};
// 兩邊站的人：左邊是你，穿這個月的衣服；右邊換一個朋友來
const PALS = { onyx: ['wolf', 'batty', 'otter', 'puff', 'zaqua', 'tuxe', 'zlion', 'pango', 'zlibr', 'leopc', 'tora', 'peng'], petal: ['cake', 'zvirg', 'lopi', 'mochi', 'zram', 'frogy', 'duck', 'mango', 'ginge', 'corg', 'redpa', 'capy'] };
const people = (x, h, t, p, g) => { const m = two(p.m), a = p.side === 'onyx' ? { hat: `gha${m}.0`, top: `gma${m}.0`, hand: `gwe${m}.0` } : { hat: `fha${m}.0`, top: `fdr${m}.0`, hand: `fbo${m}.0` }, b = p.side === 'onyx' ? { top: `gdr${m}.0` } : { top: `fsu${m}.0` }; T.put(x, still({ who: 'me', g, wear: a, pose: 'hips' }, { h: 158, t, turn: 20 }), 50, h - 12); T.put(x, still({ who: 'pet', wear: { dog: `${PALS[p.side][p.m]}.0`, ...b } }, { h: 158, t: t + 1, turn: -22 }), 412, h - 12); };
// 名牌
const plaque = (x, s, y, onyx, c) => { if (onyx) { poly(x, [[CX - 112, y], [CX - 98, y - 17], [CX + 98, y - 17], [CX + 112, y], [CX + 98, y + 17], [CX - 98, y + 17]], '#0C0820'); x.strokeStyle = GOLD; x.lineWidth = 2.6; x.stroke(); text(x, s, CX, y + 1, 17, '#FFF3D0'); } else { box(x, CX - 108, y - 17, 216, 34, 17, c); box(x, CX - 104, y - 13, 208, 26, 13, '#FFFDFE'); text(x, s, CX, y + 1, 16.5, '#7A2F58'); } };

// ---------- 晶洞 ----------
const rad = q => 1 + .045 * sin(q * 3 + 1) + .03 * sin(q * 7 + 2) + .018 * sin(q * 13), N = 44, SHARD = [33, 40], rim = (i, k, lift = 0) => { const q = i / N * TAU - PI / 2, r = rad(q) * k, on = i >= SHARD[0] && i <= SHARD[1], a = (SHARD[0] + SHARD[1]) / 2 / N * TAU - PI / 2; return [CX + cos(q) * 176 * r + (on ? cos(a) * lift : 0), CY + sin(q) * 190 * r + (on ? sin(a) * lift : 0)]; };
export const crystal = (x, a, b, q, l, w, c, al = 1) => { x.save(); x.globalAlpha *= al; x.translate(a, b); x.rotate(q); for (const [p, f] of [[[[-w, 0], [-w * .82, -l * .74], [0, -l], [-w * .2, 0]], c[3]], [[[-w * .2, 0], [0, -l], [w * .5, -l * .7], [w * .5, 0]], c[2]], [[[w * .5, 0], [w * .5, -l * .7], [0, -l], [w * .82, -l * .72], [w, 0]], c[1]]]) poly(x, p, f); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-w * .2, -2); x.lineTo(0, -l); x.stroke(); x.restore(); };
export function geode(x, w, h, t, { p, g, turn = 0, k = 0, pose, bare, drag = 0, n = 1, busy }) {
  const s = STONES[p.m], c = s.c, X0 = k ? (rnd(floor(t * 38)) - .5) * 9 * k : 0, lift = 15 + 4 * sin(t * 1.3) + 44 * ease(k), beat = .5 + .5 * sin(t * 1.7);
  scene(x, 'onyx', p.m, w, h, t, .5, .3); const v = x.createRadialGradient(CX, CY, 90, CX, CY, 330); v.addColorStop(0, 'rgba(8,4,24,.1)'); v.addColorStop(1, 'rgba(8,4,24,.86)'); x.fillStyle = v; x.fillRect(0, 0, w, h); rays(x, CX, CY, 330, 18, t * .05, c[3], .16 + .5 * k); glow(x, CX, CY, 250, s.glow, .42 + .4 * k);
  x.fillStyle = 'rgba(4,2,14,.6)'; x.beginPath(); x.ellipse(CX, DEEP + 126, 190, 20, 0, 0, 7); x.fill(); if (!bare) for (let i = 0; i < 5; i++) plinth(x, i, 1, c[2]);
  x.save(); x.translate(X0, 0);
  // 洞裡面：從中間往外變深
  x.beginPath(); for (let i = 0; i < N; i++) x.lineTo(...rim(i, .8)); x.closePath(); const q = x.createRadialGradient(CX, CY + 20, 10, CX, CY, 170); q.addColorStop(0, s.c[4]); q.addColorStop(.28, rgba(s.glow, .95)); q.addColorStop(.66, c[1]); q.addColorStop(1, c[0]); x.fillStyle = q; x.fill();
  x.save(); x.clip(); rays(x, CX, CY + 10, 210, 20, -t * .09, '#FFFFFF', .22); for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + .09, r = .8 * rad(a), low = max(0, sin(a)), l = 26 + 30 * rnd(i) + low * 26, hit = max(0, 1 - abs(fr(t / 6) * 34 - i) * .35); crystal(x, CX + cos(a) * 176 * r, CY + sin(a) * 190 * r, a - PI / 2 + (rnd(i + 5) - .5) * .5, l, 8 + 6 * rnd(i + 2) + low * 4, c, .96); if (hit || k) glow(x, CX + cos(a) * (150 * r - l), CY + sin(a) * (162 * r - l), 26, s.glow, max(hit, k)); } for (let i = 0; i < 16; i++) { const u = fr(t * .11 + rnd(i)), a = i * 2.4; starry(x, CX + cos(a) * 120 * rnd(i + 3), CY + 130 - 240 * u, 5 * hump(u), '#FFFFFF', hump(u)); } x.restore();
  // 殼：外面是黑曜石，裡面三圈瑪瑙。右上那一塊裂開浮在旁邊
  const ring = (a, b, f) => { for (let i = 0; i < N; i++) { if (i === SHARD[0] - 1 || i === SHARD[1]) { poly(x, [rim(i, a), rim(i + 1, a), rim(i + 1, b), rim(i, b)].map((z, j) => (i === SHARD[1] ? (j === 1 || j === 2 ? z : rim(i, j ? b : a)) : j === 0 || j === 3 ? z : rim(i + 1, j === 1 ? a : b))), f(i)); continue; } const L = i >= SHARD[0] && i < SHARD[1] ? lift : 0; poly(x, [rim(i, a, L), rim(i + 1, a, L), rim(i + 1, b, L), rim(i, b, L)], f(i)); } };
  ring(.86, .78, i => (i % 2 ? c[1] : c[2])); ring(.9, .86, () => '#F4EEFF'); ring(.94, .9, i => (i % 3 ? c[2] : c[3]));
  for (let i = 0; i < N; i++) { const L = i >= SHARD[0] && i < SHARD[1] ? lift : 0, a = i / N * TAU - PI / 2, lit = max(0, -cos(a - .9)) * .5 + max(0, -sin(a)) * .6, tone = ['#17112A', '#241C3E', '#332850', '#463868', '#5C4C84'], pick = f => tone[min(4, max(0, floor(f * 3.4 + rnd(i * 3) * 1.5)))]; const A = rim(i, 1.03, L), B = rim(i + 1, 1.03, L), C = rim(i + 1, .935, L), D = rim(i, .935, L), M = rim(i + .5, .985 + .02 * rnd(i), L); poly(x, [A, B, M], pick(lit)); poly(x, [B, C, M], pick(lit * .8)); poly(x, [C, D, M], pick(lit * .45)); poly(x, [D, A, M], pick(lit * .9)); }
  // 殼上面的裂縫會發光，拉下去的時候整顆亮起來
  x.lineCap = x.lineJoin = 'round'; for (const [i0, n] of [[4, 5], [13, 4], [22, 6], [28, 4]]) for (const [wd, al, col] of [[7, .3, s.glow], [2.2, .95, '#FFFFFF']]) { x.strokeStyle = rgba(col, min(1, al * (.45 + .4 * beat + k))); x.lineWidth = wd * (1 + k); x.beginPath(); for (let j = 0; j < n; j++) x.lineTo(...rim(i0 + j * .62 + (j % 2) * .5, .9 + j * .028)); x.stroke(); }
  // 中間的台子和人
  const Y = CY + 132; x.save(); x.translate(CX, Y); x.scale(1, .24); x.fillStyle = down(x, -90, 90, c[3], c[1]); x.beginPath(); x.arc(0, 0, 100, 0, 7); x.fill(); x.fillStyle = 'rgba(12,6,34,.62)'; x.beginPath(); x.arc(0, 0, 92, 0, 7); x.fill(); x.rotate(t * .4); for (const [r, l, col] of [[86, 3, s.glow], [64, 2, '#FFFFFF']]) { x.strokeStyle = col; x.lineWidth = l; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.strokeStyle = rgba(s.glow, .9); x.lineWidth = 2.4; for (let j = 0; j < 3; j++) { x.beginPath(); for (let i = 0; i < 5; i++) x.lineTo(cos(i * PI / 2 + j * PI / 6) * 86, sin(i * PI / 2 + j * PI / 6) * 86); x.stroke(); } x.restore();
  drawDoll(x, hero(p, pose), CX, Y + 4, 322, { t, turn, blink: t % 3.4 < .13 ? 1 : 0 });
  for (const [a, b, r, l] of [[-104, 30, -.42, 62], [-82, 40, -.2, 44], [-126, 12, -.6, 40], [106, 30, .42, 58], [84, 41, .2, 40], [127, 10, .62, 42], [-58, 47, -.08, 24], [60, 47, .1, 26]]) crystal(x, CX + a, Y + b, r, l * (1 + .06 * beat + .3 * k), 9 + l * .09, c);
  for (let i = 0; i < 12; i++) { const u = fr(t * (.07 + rnd(i) * .05) + rnd(i + 4)), a = i / 12 * TAU; gem(x, i % 3 ? p.m : i, CX + cos(a) * (150 + 60 * rnd(i)), CY + 190 - 400 * u, 4 + 4 * rnd(i), t + i, hump(u)); }
  if (!bare) plaque(x, `${NAMES[p.m]}月　${p.theme}`, DEEP - 21, 1); x.restore();
  { const e = fr(t / 2.8), n = floor(t / 2.8); if (e < .08) darkbolt(x, rnd(n) * w, 0, rnd(n + 3) * w, h * .5, 2.2, s.glow, n * 7, 1 - e / .08, 2); } if (k > .15) { const n = floor(t * 14); for (let i = 0; i < 3; i++) if (rnd(n + i) < k) darkbolt(x, CX + (rnd(n + i * 3) - .5) * 460, -6, CX + (rnd(n + i * 5) - .5) * 150, CY - 120, 4.4, s.glow, n * 5 + i * 13, k, 3); glow(x, CX, CY, 300 * k, '#FFFFFF', .7 * max(0, k - .55) / .45); }
  if (bare) return; people(x, h, t, p, g);
  // 右上垂下來的鎖鏈，是拉桿
  const a = 418, b = 92 + LONG * drag + 3 * sin(t * 1.6); x.strokeStyle = '#8A80B0'; x.lineWidth = 3; for (let y = -4; y < b - 26; y += 13) { x.beginPath(); x.ellipse(a, y, 3.6, 8, 0, 0, 7); x.stroke(); } glow(x, a, b, 44, s.glow, .5 + .3 * beat); for (const [r, f] of [[27, '#0E0A22'], [24, '#4A3E78'], [20, '#171130']]) { x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(a + cos(PI / 6 + i * PI / 3) * r, b + sin(PI / 6 + i * PI / 3) * r); x.fillStyle = f; x.fill(); } gem(x, p.m, a, b, 13, .1 * sin(t)); hint(x, a, b + 36, t, drag, n, busy);
}
const LONG = 104;   // 拉桿可以往下拉多長
const hint = (x, a, b, t, d, n, busy) => {
  if (busy) return; const q = fr(t * .8), full = d >= .92, say = (s, y, z) => { x.font = `700 ${z}px GoRound, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = 'rgba(30,14,60,.82)'; x.strokeText(s, a, y); x.fillStyle = full ? '#FFE27A' : '#FFFFFF'; x.fillText(s, a, y); }; x.strokeStyle = `rgba(255,255,255,${.95 * (1 - q)})`; x.lineWidth = 3.4; x.lineCap = 'round';
  if (!full) { x.beginPath(); for (const e of [0, 9]) { x.moveTo(a - 8, b + q * 10 + e); x.lineTo(a, b + 7 + q * 10 + e); x.lineTo(a + 8, b + q * 10 + e); } x.stroke(); } say(full ? '放手！' : '往下拉', b + (full ? 12 : 38), full ? 19 : 16); if (!full) say(`抽 ${n} 次`, b + 58, 15);
};

// ---------- 玻璃罩 ----------
const bow = (x, X, Y, s, c, d, t, open = 0) => { for (const k of [-1, 1]) { x.fillStyle = d; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + k * s * .5, Y + s * .7, X + k * s * (.62 + .1 * open) + 2 * sin(t * 1.6 + k), Y + s * 1.5); x.lineTo(X + k * s * .3, Y + s * 1.24); x.quadraticCurveTo(X + k * s * .14, Y + s * .6, X, Y); x.fill(); x.save(); x.translate(X, Y); x.rotate(k * (.06 * sin(t * 1.5) + .5 * open)); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(k * s * .3, -s * .86, k * s * 1.3, -s * .84, k * s * 1.16, -s * .04); x.bezierCurveTo(k * s * 1.12, s * .5, k * s * .4, s * .4, 0, 0); x.fill(); x.fillStyle = d; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(k * s * .3, -s * .3, k * s * .8, -s * .46, k * s * .84, -s * .1); x.bezierCurveTo(k * s * .8, s * .14, k * s * .36, s * .14, 0, 0); x.fill(); x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.ellipse(k * s * .72, -s * .5, s * .28, s * .08, k * .3, 0, 7); x.fill(); x.restore(); } x.fillStyle = c; x.beginPath(); x.ellipse(X, Y, s * .24, s * .28, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(X - s * .07, Y - s * .09, s * .08, s * .1, 0, 0, 7); x.fill(); };
const dome = (x, y0, y1) => { x.beginPath(); x.moveTo(CX - 158, y1); x.bezierCurveTo(CX - 164, y1 - 150, CX - 150, y0, CX, y0); x.bezierCurveTo(CX + 150, y0, CX + 164, y1 - 150, CX + 158, y1); x.ellipse(CX, y1, 158, 27, 0, 0, PI); x.closePath(); };
const flit = (x, X, Y, r, t, a, b) => { const f = .25 + .75 * abs(sin(t * 11)); x.save(); x.translate(X, Y); x.rotate(.3 * sin(t * 3)); for (const s of [-1, 1]) { x.fillStyle = a; x.beginPath(); x.ellipse(s * r * .8 * f, -r * .3, r * f, r, s * .5, 0, 7); x.fill(); x.fillStyle = b; x.beginPath(); x.ellipse(s * r * .6 * f, r * .7, r * .66 * f, r * .6, -s * .4, 0, 7); x.fill(); } x.fillStyle = '#4A2740'; x.beginPath(); x.ellipse(0, 0, r * .14, r * .7, 0, 0, 7); x.fill(); x.restore(); };
export function cloche(x, w, h, t, { p, g, turn = 0, k = 0, pose, bare, drag = 0, n = 1, busy }) {
  const { f, c } = BLOOMS[p.m], main = mainOf(p.m), Y1 = 396, up = 62 * ease(k), Y = Y1 - 8, open = ease(k);
  scene(x, 'petal', p.m, w, h, t, .5, .4); glow(x, CX, CY, 300, '#FFFFFF', .75); rays(x, CX, CY, 340, 18, t * .05, '#FFFFFF', .3); for (let i = 0; i < 12; i++) if (abs(i - 5.5) > 2) posy(x, f, w * (i + .5) / 12, h - 92 + 12 * sin(i * 2.3) + 26 * (1 - abs(i - 5.5) / 5.5), 26 + 6 * rnd(i), t + i);
  x.fillStyle = down(x, h - 90, h, rgba(c[2], 0), rgba(main, .5)); x.fillRect(0, h - 90, w, 90); x.fillStyle = 'rgba(110,50,90,.24)'; x.beginPath(); x.ellipse(CX, DEEP + 126, 186, 18, 0, 0, 7); x.fill(); if (!bare) for (let i = 0; i < 5; i++) plinth(x, i, 0, main);
  // 金色的底盤
  for (const [a, r, q] of [[12, 172, ['#C98A2A', '#FFE9A8', '#C98A2A']], [0, 172, ['#E8B44A', '#FFF6D0', '#E8B44A']]]) { const l = x.createLinearGradient(CX - r, 0, CX + r, 0); q.forEach((s, i) => l.addColorStop(i / 2, s)); x.fillStyle = l; x.beginPath(); x.ellipse(CX, Y1 + a, r, 31, 0, 0, 7); x.fill(); }
  // 罩子裡面：一圈花當背景，草地，人站在中間
  x.save(); dome(x, 34 - up, Y1 - up * .2); x.fillStyle = down(x, 30, Y1 + 20, rgba('#FFFFFF', .72), rgba(c[4], .86), rgba(c[2], .95)); x.fill(); x.restore(); glow(x, CX, CY + 20, 160, '#FFFFFF', .9); x.strokeStyle = BLOOMS[p.m].c[3]; x.lineWidth = 7; x.beginPath(); x.arc(CX, CY + 10, 118, -PI * 1.12, PI * .12); x.stroke(); for (let i = 0; i < 17; i++) { const q = -PI * 1.12 + i / 16 * PI * 1.24, n = fr(t / 7) * 20 - i, hit = n > 0 && n < 2 ? hump(n / 2) : 0; posy(x, f, CX + cos(q) * 118 + 3 * sin(i * 2.4), CY + 10 + sin(q) * 118, (21 + 7 * (i % 3) / 2) * (1 + .22 * hit + .12 * k), t + i); }
  x.fillStyle = down(x, Y - 22, Y + 20, '#CFEBC0', '#8CC47A'); x.beginPath(); x.ellipse(CX, Y, 146, 24, 0, 0, 7); x.fill(); for (let i = 0; i < 15; i++) { const q = PI + (i + .5) / 15 * PI; posy(x, f, CX + cos(q) * 132, Y + sin(q) * 17, 15 + 4 * rnd(i), t + i); }
  drawDoll(x, hero(p, pose), CX, Y + 4, 312, { t, turn, blink: t % 3.4 < .13 ? 1 : 0 }); for (let i = 0; i < 12; i++) { const q = (i + .5) / 12 * PI; if (abs(cos(q)) > .34) posy(x, f, CX + cos(q) * 134, Y + sin(q) * 17 + 3, 16 + 5 * rnd(i + 3), t + i); }
  for (let i = 0; i < 26; i++) { const u = fr(t * (.05 + .2 * k + rnd(i) * .03) + rnd(i + 2)), q = i * 2.4 + t * (.5 + 4 * k), z = sin(q), r = 60 + 82 * rnd(i + 6) + 130 * open; if (abs(cos(q)) * r < 56 && u > .3 && u < .86) continue; petal(x, f, CX + cos(q) * r, 70 - up + u * 300 + z * 14, 7 + 3 * rnd(i), t * 2 + i, hump(u)); }
  for (const [i, a, b] of [[0, '#FFE27A', '#FFFFFF'], [1, '#BFE3FF', '#FFFFFF'], [2, main, '#FFFFFF']]) flit(x, CX + cos(t * .5 + i * 2.1) * (124 + 90 * open), 150 - up + i * 46 + 16 * sin(t * 1.1 + i) - 40 * open, 9, t + i, a, b);
  // 玻璃和反光
  x.save(); dome(x, 34 - up, Y1 - up); const l = x.createLinearGradient(CX - 160, 0, CX + 160, 0); [[0, .5], [.1, .16], [.5, 0], [.88, .1], [1, .46]].forEach(([a, b]) => l.addColorStop(a, `rgba(255,255,255,${b})`)); x.fillStyle = l; x.fill(); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 3.6; x.stroke(); x.lineCap = 'round'; x.lineWidth = 10; x.strokeStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.moveTo(CX - 136, 262 - up); x.quadraticCurveTo(CX - 142, 150 - up, CX - 92, 92 - up); x.stroke(); x.lineWidth = 6; x.beginPath(); x.moveTo(CX - 78, 78 - up); x.lineTo(CX - 66, 69 - up); x.stroke(); x.restore();
  box(x, CX - 12, 18 - up, 24, 18, 8, GOLD); bow(x, CX, 36 - up, 46, main, c[0], t, open); posy(x, f, CX, 36 - up, 21, t); if (!bare) plaque(x, `${NAMES[p.m]}月　${p.theme}`, DEEP - 20, 0, main);
  if (k) { for (let i = 0; i < 3; i++) { x.strokeStyle = `rgba(255,255,255,${.7 * k})`; x.lineWidth = 3; x.beginPath(); for (let j = 0; j < 40; j++) { const q = j / 40, a = t * 6 + i * TAU / 3 - q * 4.6; x.lineTo(CX + cos(a) * (40 + q * 170), Y - q * 330 + sin(a) * (6 + q * 30)); } x.stroke(); } glow(x, CX, CY, 320 * k, '#FFFFFF', .85 * max(0, k - .5) / .5); }
  if (bare) return; people(x, h, t, p, g);
  // 右上的緞帶，是拉桿
  const a = 418, b = 104 + LONG * drag + 3 * sin(t * 1.5), S = 5 * sin(t * 1.3); x.strokeStyle = main; x.lineWidth = 9; x.lineCap = 'butt'; x.beginPath(); x.moveTo(a - 6, -4); x.bezierCurveTo(a - 16 + S, 30, a + 14 - S, 56, a, b); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 3; x.stroke(); for (const s of [-1, 1]) poly(x, [[a, b], [a + s * 13, b + 34], [a + s * 5, b + 28], [a - s * 1, b + 34]], c[0]); glow(x, a, b, 40, '#FFFFFF', .7); posy(x, f, a, b, 25, t); hint(x, a, b + 42, t, drag, n, busy);
}
// 機器本身。左右拖著轉人；右上的鎖鏈（緞帶）往下拉到底、放手才會抽，點一下只會晃。鍵盤和報讀軟體按下去就算拉。charge 是剛拉完，演一秒多再接動畫；call 變了就晃一下，提醒要用拉的
export function Machine({ p, g, charge, off, n, call, onPull }) {
  const s = useRef({ turn: 0, v: 0, x: null, at: 0, d: 0, y: null, b: 0 }).current, onyx = p.side === 'onyx'; useEffect(() => { s.turn = 0; }, [p.key]); useEffect(() => { if (call) s.b = 1; }, [call]);
  const grab = e => { s.x = e.clientX; s.v = 0; const move = q => { s.v = (q.clientX - s.x) * .7; s.turn += s.v; s.x = q.clientX; }, end = () => { s.x = null; for (const k of ['pointermove', 'pointerup', 'pointercancel']) removeEventListener(k, k === 'pointermove' ? move : end); }; addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end); };
  const hold = e => {
    const el = e.currentTarget, y0 = e.clientY, long = el.parentNode.clientWidth / 460 * LONG; let last = 0; el.setPointerCapture(e.pointerId); s.y = y0; s.b = 0; s.pulled = 0;
    el.onpointermove = q => { s.d = min(1, max(0, (q.clientY - y0) / long)); const k = floor(s.d * 6); if (k !== last) { last = k; sfx(k > 5 ? (onyx ? 'knock' : 'tap') : 'tick'); vibrate(k > 5 ? [20, 30, 40] : 6); } };
    el.onpointerup = el.onpointercancel = q => { el.onpointermove = el.onpointerup = el.onpointercancel = null; s.y = null; if (q.type === 'pointerup' && s.d >= .92) { s.pulled = 1; onPull(); } else s.b = .8; };
  };
  const draw = (x, w, h, t) => {
    const dt = min(.1, max(0, t - (s.last || t))); s.last = t; if (s.x == null) { s.turn += s.v; s.v *= .93; } if (charge && s.seen !== charge) { s.seen = charge; s.at = t; } const k = charge ? min(1, (t - s.at) / CHARGE) : 0; if (s.y == null) s.d *= .001 ** dt; s.b *= .12 ** dt;
    (onyx ? geode : cloche)(x, w, h, t, { p, g, turn: s.turn, k: charge ? k : .22 * s.d, drag: charge && !s.pulled ? .56 * hump(min(1, k * 1.6)) : s.d + s.b * .26 * abs(sin(t * 7)), n, busy: !!charge });
  };
  return html`<div class=${`vessel ${p.side}`}><div class="turner" onPointerDown=${grab}><${Art} w=${460} h=${DEEP + 151} live every=${s.y == null ? 32 : 16} deps=${[p.key, !!charge, n]} label=${`${p.hero}，${p.theme}。左右拖可以轉`} draw=${draw} /></div>${!off && html`<button class="lever8" disabled=${!!charge} onPointerDown=${hold} onClick=${e => { if (!e.detail) onPull(); }} aria-label=${`${onyx ? '把鎖鏈往下拉' : '把緞帶往下拉'}，抽 ${n} 次`}></button>`}</div>`;
}
export const CHARGE = 1.15;

// ---------- 上面那一條：十二個月。石頭是礦脈，花是壓在書籤裡的 ----------
export const Strip = ({ p, live, had, pick }) => { const ref = useRef(), go = () => { const el = ref.current, b = el.children[p.m]; el.scrollLeft = b.offsetLeft - el.children[0].offsetLeft - el.clientWidth / 2 + b.offsetWidth / 2 + 14; }; useEffect(go, [p.m, p.side]); return html`<div class="strip12" role="group" aria-label="十二個月" ref=${ref}>${p.list.map((q, m) => { const d = poolAt(p.side, 2027, m), n = [...d.odd, ...d.rare].filter(id => had.has(id)).length, all = d.odd.length + d.rare.length; return html`<button key=${m} aria-pressed=${m === p.m} class=${n === all ? 'ok' : ''} style=${`--k:${p.side === 'onyx' ? q.c[1] : q.c[2]};--g:${p.side === 'onyx' ? q.glow : mainOf(m)}`} onClick=${() => pick(m)}><${Art} w=${64} h=${54} every=${1e9} deps=${[p.side]} draw=${(x, w, h) => { if (p.side === 'onyx') { glow(x, w / 2, h / 2, 30, q.glow, .8); gem(x, m, w / 2, h / 2, 21); } else posy(x, q.f, w / 2, h / 2 + 1, 25); }} /><b>${m + 1} 月</b><small class="num">${n}/${all}</small>${n === all ? html`<i>收齊</i>` : m === live ? html`<i class="now">現在</i>` : ''}</button>`; })}</div>`; };

// ---------- 這個月的稀有賞：貼在相簿裡的拍立得。一次看一類 ----------
export const Album = ({ ids, had, g, pick }) => html`<div class="album8">${ids.map((id, i) => html`<button key=${id} class=${had.has(id) ? 'have' : ''} style=${`--r:${[-1.8, 1.4, 1.2, -1.4, .9, -1.1][i % 6]}deg`} onClick=${() => pick(id)}><span><${Prize} id=${id} g=${g} size=${118} live=${had.has(id)} /></span><b>${prizeName(id)}</b>${had.has(id) && html`<i>拿到了</i>`}</button>`)}</div>`;

// ---------- 收齊的證書：你站在那個月的特效裡 ----------
export const Honor = ({ p, g, title, got, ever }) => html`<div class="honor8"><${Art} w=${460} h=${360} live every=${33} deps=${[title.id, got]} label=${`${title.name}的特效`} draw=${(x, w, h, t) => {
  const onyx = p.side === 'onyx'; scene(x, p.side, ever ? floor(t / 4) % 12 : p.m, w, h, t, .5, .5); if (onyx) { x.fillStyle = `rgba(8,4,24,${ever ? .6 : .42})`; x.fillRect(0, 0, w, h); } else glow(x, w / 2, h * .56, 230, '#FFFFFF', .8);
  aura(x, title, w / 2, h - 46, 196, t, 0); T.put(x, still({ who: 'me', g, wear: onyx ? { top: `gma${two(p.m)}.0`, hand: `gwe${two(p.m)}.0` } : { top: `fdr${two(p.m)}.0`, hand: `fbo${two(p.m)}.0` }, pose: 'cheer' }, { h: 196, t, turn: -10 }), w / 2, h - 46); aura(x, title, w / 2, h - 46, 196, t, 1);
  for (const [a, b, q] of [[12, 12, 0], [w - 12, 12, 1], [w - 12, h - 12, 2], [12, h - 12, 3]]) { x.save(); x.translate(a, b); x.rotate(q * PI / 2); x.strokeStyle = GOLD; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 46); x.lineTo(0, 0); x.lineTo(46, 0); x.stroke(); x.restore(); const n = ever ? (floor(t / 4) + q * 3) % 12 : p.m; onyx ? gem(x, n, a, b, 11) : posy(x, BLOOMS[n].f, a, b, 15, t + q); }
}} /></div>`;
// 十二個章
export const Seals = ({ p, rw, pick }) => html`<div class="seals8">${p.list.map((q, m) => { const t = rw.titles.find(t => t.id === `${p.side === 'onyx' ? 'xst' : 'xfl'}${two(m)}`); return html`<button key=${m} class=${t.got ? 'on' : ''} aria-pressed=${m === p.m} onClick=${() => pick(m)}><${Art} w=${56} h=${56} every=${1e9} deps=${[p.side, t.got]} draw=${(x, w, h) => { x.beginPath(); for (let i = 0; i < 32; i++) x.lineTo(28 + cos(i / 32 * TAU) * (i % 2 ? 24 : 27), 28 + sin(i / 32 * TAU) * (i % 2 ? 24 : 27)); x.fillStyle = t.got ? '#E8B44A' : p.side === 'onyx' ? '#3A3260' : '#EBD9E6'; x.fill(); x.fillStyle = t.got ? '#FFF3C8' : p.side === 'onyx' ? '#221A42' : '#FFF8FC'; x.beginPath(); x.arc(28, 28, 20, 0, 7); x.fill(); x.globalAlpha = t.got ? 1 : .34; p.side === 'onyx' ? gem(x, m, 28, 28, 13) : posy(x, q.f, 28, 28, 16); }} /><small class="num">${m + 1} 月<br />${t.got ? '收齊' : `${t.n}/${t.goal}`}</small></button>`; })}</div>`;
