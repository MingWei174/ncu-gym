// 石破花開把一個月的十八樣全部收齊，才看得到的兩段進場：曜石星廊是晶洞裂開、登上王座，浮花秘境是一朵花開滿整個畫面、戴上花冠
// 兩段都照那個月的石頭、花、場景、人物換樣子，所以一共有二十四種。配樂在 sound.js 的 gem3、bud3，秒數要一起改
import { scene } from './airs.js';
import { drawDoll, still } from './doll.js';
import { gem } from './facet.js';
import { doll, fit, flash, label, unit } from './films.js';
import { petal, posy } from './flora.js';
import { aura, fr, glow, hump, oval, rays, rgba, rnd, starry, TAU } from './fx.js';
import { out, seg, shout, spring } from './intro.js';
import { BLOOMS, STONES, two } from './moons.js';
import { diadem } from './omens.js';
import { darkbolt } from './strokes.js';
import { crystal, mainOf } from './shrine.js';
import * as T from './town.js';

const { sin, cos, PI, min, max, floor, abs, hypot } = Math, ease = k => k * k * (3 - 2 * k), LONG = 10.8, N = 18, SIXTEEN = 16;
const poly = (x, p, c) => { x.fillStyle = c; x.beginPath(); p.forEach(q => x.lineTo(...q)); x.closePath(); x.fill(); };
const LIT = i => .3 + i * .125;   // 第幾樣什麼時候亮：十八樣一路亮到兩秒半
// 名牌：先從中間往兩邊拉開，字再一個一個蓋上去
function crest(x, onyx, name, X, Y, W, u, w, a, b) {
  const z = fit(x, name, min(W * .6, 560 * u), 60 * u), n = min(W / 2 - 46 * u, (x.font = `700 ${z}px GoRound, sans-serif`, x.measureText(name).width) / 2 + z * .7), k = spring(w / .4), h = z * .82; if (w <= 0) return 0; x.save(); x.translate(X, Y); x.scale(max(.01, k), 1);
  if (onyx) { const P = s => [[-n - 34 * u * s, 0], [-n, -h * s], [-n * .22, -h * s], [-n * .1, -h * s + 8 * u], [0, -h * s - 7 * u], [n * .1, -h * s + 8 * u], [n * .22, -h * s], [n, -h * s], [n + 34 * u * s, 0], [n, h * s], [n * .22, h * s], [n * .1, h * s - 8 * u], [0, h * s + 7 * u], [-n * .1, h * s - 8 * u], [-n * .22, h * s], [-n, h * s]]; const g = x.createLinearGradient(0, -h, 0, h); g.addColorStop(0, '#FFF3C4'); g.addColorStop(.5, '#C98A2A'); g.addColorStop(1, '#FFE9A8'); poly(x, P(1.12), g); const q = x.createLinearGradient(-n, 0, n, 0); q.addColorStop(0, b); q.addColorStop(.5, a); q.addColorStop(1, b); poly(x, P(1), q); }
  else { for (const s of [-1, 1]) { poly(x, [[s * n * .86, h * .1], [s * (n + 52 * u), h * .1], [s * (n + 34 * u), h * .72], [s * (n + 52 * u), h * 1.34], [s * n * .86, h * 1.34]], b); poly(x, [[s * n * .86, h * 1.34], [s * n, h], [s * n * .86, h]], 'rgba(60,10,40,.45)'); } const g = x.createLinearGradient(0, -h, 0, h); g.addColorStop(0, '#FFFFFF'); g.addColorStop(.18, a); g.addColorStop(1, a); x.fillStyle = g; x.beginPath(); x.moveTo(-n, -h); x.quadraticCurveTo(0, -h * 1.24, n, -h); x.lineTo(n, h); x.quadraticCurveTo(0, h * .78, -n, h); x.closePath(); x.fill(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2.4 * u; x.beginPath(); x.moveTo(-n + 8 * u, h * .76); x.quadraticCurveTo(0, h * .54, n - 8 * u, h * .76); x.stroke(); }
  x.restore(); x.font = `700 ${z}px GoRound, sans-serif`; const wd = [...name].map(c => x.measureText(c).width * 1.04); let p = X - wd.reduce((m, v) => m + v, 0) / 2; [...name].forEach((c, i) => { const q = spring((w - .22 - i * .055) / .24); p += wd[i]; if (q > 0) shout(x, c, p - wd[i] / 2, Y, z, '#FFFFFF', 0, q, 1); }); return z;
}
// 收尾：名牌、月份、鑽石
const ending = (x, W, H, u, w, onyx, d, a, b) => { const z = crest(x, onyx, d.name, W / 2, H * .13, W, u, w, a, b); if (w > .75) label(x, d.sub, W / 2, H * .13 + z * 1.42, fit(x, d.sub, W * .84, 20 * u), '#FFFFFF', onyx ? '#120B2A' : b); if (w > 1.25 && d.gems) { const k = spring((w - 1.25) / .3); x.save(); x.translate(W / 2, H * .945); x.scale(k, k); label(x, `鑽石 +${d.gems}`, 0, 0, 23 * u, '#3A2850', '#FFE9A8'); x.restore(); } };

// ---------- 曜石星廊：十八片晶石一片一片亮，合成一顆晶洞，裂開以後是王座 ----------
const slab = (x, X, Y, s, i, m, on, hit) => { const c = STONES[m].c, P = [[-.62, -1], [.4, -1.06], [.72, -.7], [.66, .86], [.3, 1.06], [-.5, 1], [-.72, .62], [-.7, -.72]].map(([a, b]) => [X + a * s, Y + b * s]); if (hit > 0) glow(x, X, Y, s * 3.4 * hit, '#FFFFFF', .9 * hit); if (!on) { x.strokeStyle = 'rgba(150,136,210,.34)'; x.lineWidth = max(1, s * .04); x.beginPath(); P.forEach(q => x.lineTo(...q)); x.closePath(); x.stroke(); return; }
  const g = x.createLinearGradient(X - s, Y - s, X + s, Y + s); g.addColorStop(0, c[3]); g.addColorStop(.34, c[1]); g.addColorStop(1, c[0]); x.fillStyle = g; x.beginPath(); P.forEach(q => x.lineTo(...q)); x.closePath(); x.fill(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = max(1, s * .06); x.stroke(); poly(x, [P[0], P[1], [X + s * .1, Y - s * .5], [X - s * .5, Y + s * .1], P[7]], 'rgba(255,255,255,.22)');
  if (i < SIXTEEN) gem(x, (m + i) % 12, X, Y, s * .4); else if (i === SIXTEEN) T.put(x, still({ who: 'pet', wear: { dog: `chen${two(m)}.0` } }, { h: 76, t: 1, face: 1, turn: -8 }), X, Y, s / 46); else { x.strokeStyle = '#FFFFFF'; x.lineWidth = s * .07; for (let j = 0; j < 3; j++) { x.beginPath(); for (let k = 0; k < 5; k++) x.lineTo(X + cos(k * PI / 2 + j * PI / 6) * s * .46, Y + sin(k * PI / 2 + j * PI / 6) * s * .46); x.stroke(); } } };
const boulder = (x, X, Y, R, t, k, c, g) => { const P = (i, r) => { const q = i / 30 * TAU; return [X + cos(q) * R * r * (1 + .05 * sin(q * 3 + 1) + .03 * sin(q * 7)), Y + sin(q) * R * 1.08 * r * (1 + .05 * sin(q * 3 + 1) + .03 * sin(q * 7))]; }, tone = ['#120D24', '#1E1636', '#2C2148', '#3E3060', '#574683']; glow(x, X, Y, R * 2.1, g, .3 + .6 * k); for (const [a, b, n] of [[1, .7, 0], [.7, .36, 3], [.36, 0, 6]]) for (let i = 0; i < 30; i += n > 3 ? 2 : 1) { const st = n > 3 ? 2 : 1, q = (i + .5) / 30 * TAU, lit = max(0, -cos(q - .9)) * .6 + max(0, -sin(q)) * .7; poly(x, [P(i, a), P(i + st, a), P(i + st * .5, b)], tone[min(4, floor(lit * 3.2 + rnd(i + n) * 1.6))]); if (b) poly(x, [P(i + st * .5, b), P(i + st, a), P(i + st * 1.5, b)], tone[min(4, floor(lit * 2.8 + rnd(i + n + 9) * 1.6))]); }
  x.lineCap = x.lineJoin = 'round'; for (let j = 0; j < 7; j++) { const q0 = j / 7 * TAU + .3, L = min(1, k * 1.5 - j * .05); if (L <= 0) continue; for (const [w, col, al] of [[13, g, .5], [4.4, '#FFFFFF', 1]]) { x.strokeStyle = rgba(col, al); x.lineWidth = w * R / 130 * (.5 + k); x.beginPath(); for (let i = 0; i <= 6; i++) { const r = i / 6 * L, q = q0 + (rnd(i * 3 + j) - .5) * .5 * (i ? 1 : 0); x.lineTo(X + cos(q) * R * r, Y + sin(q) * R * 1.08 * r); } x.stroke(); } } };
function gem3(x, W, H, t, d) {
  const u = unit(W, H), s = STONES[d.m], c = s.c, X = W / 2, far = hypot(W, H);
  if (t < 4.4) {
    const Y = H * .47, R = min(W * .39, H * .3), pull = ease(seg(t, 2.72, 3.12)), k = seg(t, 3.12, 4.4), beat = max(hump(min(.999, seg(t, 3.2, 3.42))), hump(min(.999, seg(t, 3.56, 3.8))), seg(t, 3.9, 4.4)), n = Array.from({ length: N }, (_, i) => LIT(i)).filter(v => t >= v).length;
    const g = x.createRadialGradient(X, Y, 0, X, Y, far * .6); g.addColorStop(0, c[0]); g.addColorStop(.5, '#0A0620'); g.addColorStop(1, '#030109'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.save(); x.globalAlpha = .1 + .5 * (n / N); rays(x, X, Y, far * .6, 24, t * .12, c[2], .5); x.restore(); for (let i = 0; i < 40; i++) starry(x, rnd(i) * W, fr(rnd(i + 5) - t * .03 * (1 + rnd(i + 2))) * H, (1.5 + 3 * rnd(i + 7)) * u, '#CFC4FF', .3 + .5 * hump(t * .4 + rnd(i)));
    if (t > 3.02) { const j = k * 11 * u; boulder(x, X + (rnd(floor(t * 40)) - .5) * j, Y + (rnd(floor(t * 40) + 7) - .5) * j, R * (.62 + .1 * beat + .12 * k) * out(seg(t, 3.02, 3.2)), t, k, c, s.glow); if (k > .3) for (let i = 0; i < 3; i++) if (rnd(floor(t * 16) + i) < k) darkbolt(x, X + (rnd(floor(t * 16) + i * 3) - .5) * W, -10, X + (rnd(i + 5) - .5) * R, Y - R * .5, 4 * u, s.glow, floor(t * 16) * 5 + i, k, 3); }
    if (pull < 1) { const spin = t * .55 + pull * 7 + max(0, t - 2.55) * 3, list = Array.from({ length: N }, (_, i) => { const q = i / N * TAU + spin, z = sin(q); return { i, z, X: X + cos(q) * R * 1.12 * (1 - pull), Y: Y + z * R * .42 * (1 - pull) + sin(q * 2 + t) * 8 * u * (1 - pull), s: (25 + 13 * z) * u * (1 - pull * .6) }; }).sort((a, b) => a.z - b.z), show = q => slab(x, q.X, q.Y, q.s, q.i, d.m, t >= LIT(q.i), t >= LIT(q.i) ? 1 - seg(t, LIT(q.i), LIT(q.i) + .3) : 0);
      list.filter(q => q.z < 0).forEach(show); if (t < 2.86 && n) { const last = LIT(n - 1), z = 1 + .35 * (1 - seg(t, last, last + .14)); shout(x, String(n), X, Y - R * .92, 104 * u, n === N ? '#FFE27A' : c[3], 0, z * (1 - pull)); if (pull < .1) label(x, `/ ${N}`, X + 92 * u, Y - R * .92 + 30 * u, 20 * u, '#FFFFFF', 'rgba(10,6,32,.8)'); } list.filter(q => q.z >= 0).forEach(show); }
    flash(x, W, H, max(1 - t * 3, 1 - abs(t - 3.06) / .1, seg(t, 4.18, 4.4)), t < 1 ? '#030109' : '#FFFFFF'); return;
  }
  // 王座：他站在後面，你站在前面，十二顆石頭繞過來變成王冠
  const p = t - 4.4, S = min(H * .56, W * 1.02), Y = H * .8, zoom = 1.42 - .42 * out(p / 2.1), fall = (1 - out(p / 1.7)) * H * .16, near = seg(p, 1.0, 2.05), on = p > 2.05, w = p - 2.7, shake = on ? max(0, 1 - (p - 2.05) / .5) * 10 * u : 0;
  scene(x, 'onyx', d.m, W, H, t, .5, .5); const v = x.createRadialGradient(X, H * .5, S * .2, X, H * .5, far * .62); v.addColorStop(0, 'rgba(8,4,24,.05)'); v.addColorStop(1, 'rgba(6,3,20,.86)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
  x.save(); x.translate(X + (rnd(floor(t * 40)) - .5) * shake, H * .6 + fall + (rnd(floor(t * 40) + 3) - .5) * shake); x.scale(zoom, zoom); x.translate(-X, -H * .6); rays(x, X, Y - S * .52, far * .6, 22, t * .07, c[3], .34); glow(x, X, Y - S * .5, S * .8, s.glow, .7);
  // 背後的光環，十二顆石頭嵌在上面
  const hx = X, hy = Y - S * .6, hr = S * .46; for (const [r, l, col, a] of [[1, .012, '#FFFFFF', .9], [1.09, .005, s.glow, .9], [.8, .004, '#FFFFFF', .5]]) oval(x, hx, hy, hr * r, hr * r, col, S * l, a); for (let i = 0; i < 12; i++) { const q = i / 12 * TAU + t * .16 - PI / 2, k = ease(near), e = k * 7, r = hr * (1 - k * .9) + S * .02, a = q + e, bx = hx + cos(a) * r, by = hy + sin(a) * r * (1 - k * .6) + k * S * .1; if (on) { oval(x, hx + cos(q) * hr, hy + sin(q) * hr, S * .022, S * .022, s.glow, S * .006, .9); continue; } glow(x, bx, by, S * .075, STONES[i].glow, .8); gem(x, i, bx, by, S * (i === d.m ? .036 : .028), t); }
  // 兩邊的水晶柱，越外面越近越高
  for (const sd of [-1, 1]) for (let i = 4; i >= 0; i--) { const a = X + sd * S * (.4 + (4 - i) * .2), b = Y + S * (-.06 + (4 - i) * .05), l = S * (.42 + (4 - i) * .17) * out(seg(p, .1 + i * .08, .6 + i * .08)); crystal(x, a, b, sd * .06, l, S * (.045 + (4 - i) * .012), c); crystal(x, a + sd * S * .06, b + S * .01, sd * .22, l * .5, S * .034, c); }
  // 階梯和地毯
  for (let i = 4; i >= 0; i--) { const a = S * (.34 + i * .13), b = Y + S * (-.02 + i * .062); poly(x, [[X - a, b], [X + a, b], [X + a + S * .05, b + S * .03], [X - a - S * .05, b + S * .03]], i % 2 ? '#5C4E8E' : '#6B5C9E'); poly(x, [[X - a - S * .05, b + S * .03], [X + a + S * .05, b + S * .03], [X + a + S * .05, b + S * .075], [X - a - S * .05, b + S * .075]], '#2A2050'); poly(x, [[X - S * .14 - i * S * .02, b], [X + S * .14 + i * S * .02, b], [X + S * .15 + i * S * .02, b + S * .03], [X - S * .15 - i * S * .02, b + S * .03]], c[1]); poly(x, [[X - S * .15 - i * S * .02, b + S * .03], [X + S * .15 + i * S * .02, b + S * .03], [X + S * .15 + i * S * .02, b + S * .075], [X - S * .15 - i * S * .02, b + S * .075]], c[0]); }
  const my = Y + S * .2, mh = S * .66; if (on) aura(x, d.title, X, my, mh * .94, t, 0);   // 光柱在他後面，才不會把他洗白
  drawDoll(x, { who: 'pet', wear: { dog: `chen${two(d.m)}.0` }, pose: 'kstand' }, X, Y - S * .02, S * 1.12, { t, turn: 6 }); if (on) { const k = spring((p - 2.05) / .5); diadem(x, d.m, X, my - mh * (1.5 - .58 * k), mh * .36, mh * 1.2); }
  doll(x, d.me, p > 2.3 ? 'cheer' : 'hips', X, my, mh, t, -6, { key: 'reign' }); if (on) aura(x, d.title, X, my, mh * .94, t, 1);
  if (on && p < 2.75) { const a = 1 - (p - 2.05) / .7; for (const sd of [-1, 1]) darkbolt(x, X + sd * S * .7, -H * .2, X + sd * S * .36, my, 7 * u, s.glow, 3 + sd + floor(p * 12), a, 4); glow(x, X, my - mh * .8, S * 1.1, '#FFFFFF', a); } x.restore();
  if (p < .9) { const k = p / .9; for (let i = 0; i < 30; i++) { const q = i / 30 * TAU + rnd(i), r = (.08 + out(k) * (.5 + .5 * rnd(i + 3))) * far * .62, z = (16 + 34 * rnd(i + 5)) * u * (1 + k); x.save(); x.globalAlpha = 1 - k; x.translate(X + cos(q) * r, H * .47 + sin(q) * r); x.rotate(k * 6 + i); poly(x, [[-z, -z * .5], [z * .2, -z], [z, z * .3], [-z * .3, z * .8]], i % 3 ? '#2C2148' : c[2]); x.restore(); } }
  for (let i = 0; i < 26; i++) { const k = fr(t * (.12 + rnd(i) * .1) + rnd(i + 8)); gem(x, i % 4 ? d.m : i % 12, rnd(i + 2) * W, H * (1.04 - k * 1.1), (3 + 5 * rnd(i)) * u, t + i, hump(k) * .9); }
  if (w > 0) { const q = x.createLinearGradient(0, 0, 0, H * .3); q.addColorStop(0, rgba('#060314', .62 * min(1, w * 3))); q.addColorStop(1, rgba('#060314', 0)); x.fillStyle = q; x.fillRect(0, 0, W, H * .3); ending(x, W, H, u, w, 1, d, c[2], c[0]); } flash(x, W, H, max(1 - p * 2.4, on ? 1 - (p - 2.05) * 5 : 0));
}

// ---------- 浮花秘境：十八片花瓣一片一片飛回來，開滿整個畫面，她吹出一顆心，變成花冠 ----------
const slot = i => (i < 11 ? [i / 11 * TAU - PI / 2, 1] : [(i - 11) / 7 * TAU - PI / 2 + .2, .56]);
function bud3(x, W, H, t, d) {
  const u = unit(W, H), { f, c } = BLOOMS[d.m], main = mainOf(d.m), X = W / 2, far = hypot(W, H);
  if (t < 4.4) {
    const Y = H * .46, R = min(W * .27, H * .17), n = Array.from({ length: N }, (_, i) => LIT(i) + .1).filter(v => t >= v).length, bloom = seg(t, 2.85, 3.9), turn = max(0, t - 2.5) ** 2 * .5;
    const g = x.createRadialGradient(X, Y, 0, X, Y, far * .6); g.addColorStop(0, '#FFFDF6'); g.addColorStop(.6, c[2]); g.addColorStop(1, c[1] === '#FFFFFF' ? c[0] : c[1]); x.fillStyle = g; x.fillRect(0, 0, W, H); rays(x, X, Y, far * .6, 22, t * .08, '#FFFFFF', .5); for (let i = 0; i < 16; i++) glow(x, rnd(i) * W + sin(t + i) * 20 * u, rnd(i + 4) * H, (26 + 50 * rnd(i + 8)) * u, '#FFFFFF', .5);
    glow(x, X, Y, R * 2.4, '#FFFFFF', .8); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2 * u; x.setLineDash([3 * u, 9 * u]); x.beginPath(); x.arc(X, Y, R * 1.5, 0, 7); x.stroke(); x.setLineDash([]);
    // 從畫面外飛進來，沿著弧線落到自己的位置
    for (const i of [...Array(N).keys()]) { const k = seg(t, LIT(i) - .42, LIT(i) + .1); if (k <= 0) continue; const [q0, r0] = slot(i), q = q0 + turn, e = ease(k), a = q0 + 2.6 * (1 - e), r = R * (r0 < 1 ? .16 : .3) + (1 - e) * far * .5, hit = 1 - seg(t, LIT(i) + .1, LIT(i) + .34); if (k === 1 && hit) glow(x, X + cos(q) * r, Y + sin(q) * r, R * 1.1, '#FFFFFF', hit); petal(x, f, X + cos(k < 1 ? a : q) * r, Y + sin(k < 1 ? a : q) * r, R * (r0 < 1 ? .82 : 1.2) * (1 + .2 * hit), (k < 1 ? a : q) + PI / 2 + (1 - e) * 5, 1, .84); }
    if (n && t < 3.1) { const last = LIT(n - 1) + .1, z = (1 + .35 * (1 - seg(t, last, last + .14))) * (1 - seg(t, 2.85, 3.05)); x.fillStyle = '#FFF6D8'; x.beginPath(); x.arc(X, Y, R * .4, 0, 7); x.fill(); if (z > 0) { shout(x, String(n), X, Y, 58 * u, n === N ? '#E8743C' : main, 0, z); if (n < N) label(x, `/ ${N}`, X, Y + R * 1.9, 19 * u, '#FFFFFF', c[0]); } }
    // 一朵一朵從中間往外開，蓋滿整個畫面
    if (bloom) { const L = []; for (let r = 0; r < 9; r++) for (let j = 0; j < max(1, r * 6); j++) L.push([X + cos(j / max(1, r * 6) * TAU + r) * r * 74 * u, Y + sin(j / max(1, r * 6) * TAU + r) * r * 74 * u, r + .4 * rnd(j + r)]); L.forEach(([a, b, r], i) => { const k = spring((bloom * 1.5 - r * .13) / .34); if (k > 0 && a > -80 * u && a < W + 80 * u && b > -80 * u && b < H + 80 * u) posy(x, f, a, b, (54 + 12 * rnd(i)) * u * max(.01, k), t + i, 1, i * 1.3); }); }
    flash(x, W, H, max(1 - t * 3, seg(t, 4.1, 4.4)), '#FFFDF6'); return;
  }
  const p = t - 4.4, wideS = W > H * 1.1, S = min(H * .56, W * .82), Y = H * .84, gap = wideS ? S * .52 : W * .235, zoom = 1.3 - .3 * out(p / 2.2), on = p > 2.3, w = p - 2.75, P = 2.4 * 3, clock = (.5 * P + p) % P, mx = X - gap, hx = X + gap;
  scene(x, 'petal', d.m, W, H, t, .5, .5); glow(x, X, H * .48, S * 1.1, '#FFFFFF', .8); rays(x, X, H * .48, far * .6, 20, t * .06, '#FFFFFF', .36); x.save(); x.translate(X, H * .62); x.scale(zoom, zoom); x.translate(-X, -H * .62);
  // 花做的拱門，一朵一朵接起來
  const ax = min(W * .46, S * 1.02), ay = Y - S * .56; if (!on) { x.strokeStyle = c[3]; x.lineWidth = S * .022; x.beginPath(); x.moveTo(X - ax, Y); x.lineTo(X - ax, ay); x.ellipse(X, ay, ax, S * .5, 0, PI, 0); x.lineTo(X + ax, Y); x.stroke(); } for (let i = 0; i < 27; i++) { const k = i / 26, q = k < .22 ? [X - ax, Y - (Y - ay) * k / .22] : k > .78 ? [X + ax, ay + (Y - ay) * (k - .78) / .22] : [X - cos((k - .22) / .56 * PI) * ax, ay - sin((k - .22) / .56 * PI) * S * .5], e = spring((p - .1 - abs(k - .5) * .9) / .4) * (1 - seg(p, 2.2 + k * .2, 2.5 + k * .2));   // 她的心送到以後，換成稱號自己的那座拱門
     if (e > 0) posy(x, f, q[0] + sin(i * 2.4) * S * .012, q[1], S * (.052 + .02 * (i % 3) / 2) * max(.01, e), t + i); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 15; i++) { const a = X + (i - 7) * S * .16 + (r % 2) * S * .08, b = Y + S * (.02 + r * .06) + sin(i * 2.3 + r) * S * .012; if (abs(a - X) < ax * 1.5) posy(x, f, a, b, S * (.045 + .012 * r), t + i, 1, i); }
  const mh = S * .86; if (on) aura(x, d.title, mx, Y, mh * .8, t, 0); doll(x, d.me, p > 2.6 ? 'cheer' : 'hips', mx, Y, mh, t, on ? -4 : 16, { key: 'reign' }); if (on) aura(x, d.title, mx, Y, mh * .8, t, 1);
  drawDoll(x, { who: 'pet', wear: { dog: `yue${two(d.m)}.0` }, pose: `blow${two(d.m)}` }, hx, Y, S, { t: clock, turn: -16 });
  // 她吹出來的花瓣飛過來，在你頭上繞成花冠
  if (p > 1.35 && p < 2.5) for (let i = 0; i < 26; i++) { const k = seg(p, 1.35 + i * .018, 2.1 + i * .018); if (k <= 0 || k >= 1) continue; const e = ease(k), a = hx - S * .1 + (mx - hx + S * .1) * e, b = Y - S * .56 + (-mh * .24) * e - sin(k * PI) * S * .24, q = k * 9 + i; petal(x, f, a + cos(q) * S * .07 * (1 + e), b + sin(q) * S * .04, S * .034, q, 1); if (i % 5 === 0) starry(x, a, b, S * .03, '#FFFFFF', hump(k)); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 13; i++) posy(x, f, X + (i - 6) * S * .2 + r * S * .1, Y + S * (.17 + r * .1) + sin(i * 1.9) * S * .014, S * (.075 + r * .02), t + i, 1, i * .7); x.restore();
  for (let i = 0; i < 34; i++) { const k = fr(t * (.1 + rnd(i) * .08) + rnd(i + 8)), a = rnd(i + 2) * W + sin(t + i) * 30 * u; if (abs(a - hx) < S * .13 && k > .3 && k < .6) continue; petal(x, f, a, H * (-.05 + k * 1.1), (6 + 7 * rnd(i)) * u, t * 1.6 + i, hump(k)); }
  // 名字出來的時候，花像煙火一樣開
  if (w > 0) { for (let j = 0; j < 5; j++) { const b0 = w - .1 - j * .42, k = b0 / .9; if (k <= 0 || k >= 1) continue; const a = W * [.16, .84, .3, .74, .5][j], b = H * [.34, .3, .24, .4, .3][j]; for (let i = 0; i < 14; i++) { const q = i / 14 * TAU, r = out(k) * 82 * u; petal(x, i % 2 ? f : f, a + cos(q) * r, b + sin(q) * r + k * k * 40 * u, 11 * u * (1 - k * .5), q + PI / 2, 1 - k * .4); } glow(x, a, b, 60 * u * (1 - k), '#FFFFFF', 1 - k); } const g = x.createLinearGradient(0, 0, 0, H * .26); g.addColorStop(0, rgba('#FFFDF6', .8 * min(1, w * 3))); g.addColorStop(1, rgba('#FFFDF6', 0)); x.fillStyle = g; x.fillRect(0, 0, W, H * .26); ending(x, W, H, u, w, 0, d, main, c[0]); }
  flash(x, W, H, max(1 - p * 2.2, on ? .8 - (p - 2.3) * 4 : 0), '#FFFDF6');
}
export const REIGN_REELS = {
  gem3: { name: '晶洞裡的王座', long: LONG, buzz: [[LIT(0), 20], [LIT(5), 20], [LIT(10), 30], [LIT(17), 60], [3.2, [70, 290, 70]], [4.2, [60, 40, 320]], [6.45, [90, 60, 200]], [7.3, [50, 50, 50]]], draw: gem3 },
  bud3: { name: '花開滿城', long: LONG, buzz: [[LIT(0), 15], [LIT(8), 15], [LIT(17), 40], [2.95, [20, 40, 20, 40, 20, 40, 60]], [6.7, [40, 60, 120]], [7.4, [30, 40, 30]]], draw: bud3 },
};
