// 石破花開的另外四段：抽到特別賞（鏡子裡走出來的人、花瓣拼成的人），和十二個月全部收齊的兩個永恆稱號（十二石一起爆發、一整年的花）
// 配樂在 sound.js 的 gem4、bud4、gem5、bud5，秒數要一起改
import { scene } from './airs.js';
import { G } from './cast.js';
import { drawDoll, still } from './doll.js';
import { gem } from './facet.js';
import { cloth, limb } from './figure.js';
import { doll, fit, flash, label, unit, words } from './films.js';
import { petal, posy } from './flora.js';
import { aura, fr, glow, hump, oval, rays, rgba, rnd, starry, TAU } from './fx.js';
import { HEART } from './grace.js';
import { cel, focus, out, seg, shout, spring } from './intro.js';
import { bud3 } from './jewel.js';
import { PEAK } from './might.js';
import { BLOOMS, STONES, two } from './moons.js';
import { POSES } from './poses.js';
import { crystal } from './shrine.js';
import { plant } from './glade.js';
import { carry, cave, dig, gait, lens, poly, shafts } from './grotto.js';
import { amble, lane, lying, shards } from './stroll.js';
import { darkbolt } from './strokes.js';
import { bow, fab } from './tailor.js';
import * as T from './town.js';

const { sin, cos, PI, min, max, floor, abs, hypot } = Math, ease = k => k * k * (3 - 2 * k), LOOP3 = 7.2, W1 = '#FFFFFF', MON = '一二三四五六七八九十'.split('').concat('十一', '十二');
const who = (id, pose) => ({ who: 'pet', wear: { dog: `${id}.0` }, ...(pose && { pose }) });
// 一個人在場景中央把那個月的姿勢演出來。at 是最用力的那一刻、lead 是提早幾秒開始演
function perform(x, W, H, q, { id, pose, at, lead, Y, S, turn = -6 }) { const clock = ((at * LOOP3 - lead + q) % LOOP3 + LOOP3) % LOOP3, P = POSES[pose].f(clock / LOOP3), one = S / 6.3, layer = f => { x.save(); x.translate(W / 2, Y); x.scale(one, one); f?.(x, clock); x.restore(); }; layer(P.back); cel(x, `zen-${pose}`, W / 2, Y, S, clock, (p, a, b, h, v) => drawDoll(p, who(id, pose), a, b, h, { t: v, turn, toon: .02, plain: 1 })); layer(P.front); }
// 名字、第幾個月、那個月的一句話
const naming = (x, W, H, u, w, name, sub, say, ink, back, foot) => { if (w <= 0) return; const z = fit(x, name, W * .92, 76 * u); words(x, name, W / 2, H * .115, z, ink, w, -.03); if (w > .35) label(x, sub, W / 2, H * .115 + z * .86, fit(x, sub, W * .8, 21 * u), W1, back); if (w > .65) label(x, say, W / 2, H * .945, fit(x, say, W * .9, 18 * u), foot[0], foot[1]); };

// ==================== 特別賞・曜石星廊：路的盡頭是一面水晶鏡子，裡面那個人比你先動 ====================
const GLASS = 3.62;
function gem4(x, W, H, t, { me, m, name, sub }) {
  const u = unit(W, H), s = STONES[m], X = W / 2, id = `chen${two(m)}`;
  if (t < 4.05) {
    const near = seg(t, 1.7, 3.05), go = t < 1.7 ? t * 1.02 : 1.73 + 2.2 * ease(near), boom = t - GLASS, knock = [3.02, 3.26, 3.46].reduce((a, v) => (t > v ? max(a, 1 - (t - v) * 6) : a), 0), jolt = (knock * 9 + max(0, 1 - abs(boom) * 4) * 16) * u, c = gait(go, me, { t, stop: 3, pitch: .015 * near });
    x.save(); x.translate(sin(t * 91) * jolt, cos(t * 77) * jolt); const o = { rock: .32 + .5 * near, warm: 1 - .75 * near, lamp: 1 - seg(t, 2.3, 2.8), hand: 0 }; cave(x, W, H, c, m, t, o); if (t < 2) lying(x, W, H, c, m, t);
    const S = lens(W, H, c), wz = 6.2, [cx, by, f] = S(0, -.15 * floor(wz / .62), wz), h = f * 2.95, w = f * .98, top = by - h, on = seg(t, 1.2, 1.9), P = [[-w, by], [-w * 1.04, top + h * .2], [-w * .56, top + h * .04], [0, top - h * .04], [w * .5, top + h * .05], [w * 1.06, top + h * .24], [w * .98, by]].map(([a, b]) => [cx + a, b]), edge = k => { x.beginPath(); P.forEach(([a, b]) => x.lineTo(cx + (a - cx) * k, by + (b - by) * k)); x.closePath(); };
    if (boom < 0) {
      x.save(); x.globalAlpha = on; for (const sd of [-1, 1]) for (let i = 3; i >= 0; i--) crystal(x, cx + sd * w * (1.02 + i * .3), by + f * .04, sd * (.1 + i * .12), f * (1.5 - i * .3), f * (.2 - i * .02), s.c); glow(x, cx, by - h * .5, h * .9, s.glow, .5 + .4 * near); edge(1.045); x.fillStyle = s.c[3]; x.fill(); edge(1); x.fillStyle = '#080414'; x.fill(); x.save(); x.clip();
      // 鏡子裡面：那個月的地方，和一個黑影
      x.globalAlpha = on * (.3 + .4 * near); x.save(); x.translate(cx - w * 1.1, top - h * .05); scene(x, 'onyx', m, w * 2.2, h * 1.1, t, .5, .5); x.restore(); x.globalAlpha = on; const g = x.createLinearGradient(0, top, 0, by); g.addColorStop(0, 'rgba(8,4,24,.2)'); g.addColorStop(1, 'rgba(8,4,24,.75)'); x.fillStyle = g; x.fillRect(cx - w * 1.2, top - h * .1, w * 2.4, h * 1.2);
      const Z = h * (.92 + .16 * near), foot = by - f * .04, one = Z / 6.3, lit = seg(t, 2.35, 2.6); glow(x, cx, foot - Z * .45, Z * .5, s.glow, .55 * near); x.filter = 'brightness(0)'; cel(x, `mirror-${id}`, cx, foot, Z, t * .8, (p, a, b, v, n) => drawDoll(p, who(id, 'kstand'), a, b, v, { t: n, turn: 4, toon: .02, plain: 1 })); x.filter = 'none'; if (lit) for (const k of [-1, 1]) { glow(x, cx + k * .27 * one, foot - 3.36 * one, .7 * one * lit, k < 0 ? '#FFC83C' : s.glow, .95); starry(x, cx + k * .27 * one, foot - 3.36 * one, .34 * one * lit * (1 + .3 * knock), W1, 1); }
      // 玻璃的反光，和從裡面敲出來的裂痕
      poly(x, [[cx - w * .9, by], [cx - w * .3, top], [cx + w * .1, top], [cx - w * .5, by]], 'rgba(255,255,255,.1)'); poly(x, [[cx + w * .1, by], [cx + w * .7, top], [cx + w * .82, top], [cx + w * .22, by]], 'rgba(255,255,255,.07)');
      const hx = cx + w * .3, hy = by - h * .52; for (const [j, v] of [3.02, 3.26, 3.46].entries()) { const k = out((t - v) * 7); if (t < v) continue; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + j * .37, L = f * (.36 + j * .42) * k * (.7 + .6 * rnd(i + j * 9)); let a0 = hx, b0 = hy; x.beginPath(); x.moveTo(a0, b0); for (let n = 1; n < 5; n++) { const q = a + (rnd(i * 5 + n + j) - .5) * .8; a0 += cos(q) * L / 4; b0 += sin(q) * L / 4; x.lineTo(a0, b0); } for (const [lw, col] of [[.05, rgba(s.glow, .6)], [.016, W1]]) { x.lineWidth = f * lw; x.strokeStyle = col; x.stroke(); } } glow(x, hx, hy, f * .7 * knock, W1, knock); } x.restore();
      edge(1); x.lineWidth = f * .03; x.strokeStyle = 'rgba(255,255,255,.9)'; x.stroke(); x.restore(); carry(x, W, H, c, m, t, o);
    } else { const e = out(boom / .43); glow(x, X, H * .46, H * .6 * e, W1, 1); rays(x, X, H * .46, hypot(W, H) * .6 * e, 22, t, s.c[3], .8); shards(x, m, X, H * .46, boom / .5, 620 * u, 60, 5); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + rnd(i), d = (60 + 460 * e * (.5 + rnd(i))) * u, r = (24 + 60 * rnd(i + 3)) * u * (.5 + e); x.save(); x.translate(X + cos(a) * d, H * .46 + sin(a) * d); x.rotate(a + e * 3); x.globalAlpha = 1 - e * .6; poly(x, [[-r, -r * .3], [r * .3, -r], [r * .8, r * .5]], i % 2 ? 'rgba(255,255,255,.8)' : rgba(s.c[3], .9)); x.restore(); } }
    x.restore(); flash(x, W, H, max(seg(t, 3.8, 4.05), 1 - abs(boom) * 9)); flash(x, W, H, 1 - t * 3, '#06030D'); return;
  }
  // 鏡子碎掉，他站在自己的那個月裡
  const q = t - 4.05, LEAD = 1.05, hit = q - LEAD, zoom = 1.42 - .42 * out(q / 1.5), S = min(H * .84, W * 1.5), Y = H * .86, sh = max(0, 1 - abs(hit) * 3) * 15 * u, far = hypot(W, H);
  x.save(); x.translate(sin(t * 97) * sh, cos(t * 83) * sh); x.translate(X, H * .56); x.scale(zoom, zoom); x.translate(-X, -H * .56); scene(x, 'onyx', m, W, H, t, .5, .5); const v = x.createRadialGradient(X, H * .5, S * .2, X, H * .5, far * .6); v.addColorStop(0, 'rgba(8,4,24,.05)'); v.addColorStop(1, 'rgba(6,3,20,.86)'); x.fillStyle = v; x.fillRect(-W, -H, W * 3, H * 3);
  rays(x, X, H * .5, far * .62, 20, t * .08, s.c[3], .24); if (abs(hit) < .55) focus(x, W, H, X, H * .5, t, rgba(s.c[4], .5), 80, .36); perform(x, W, H, q, { id, pose: `king${two(m)}`, at: PEAK[m], lead: LEAD, Y, S }); x.restore();
  for (let i = 0; i < 14; i++) { const k = seg(q, 0, 1.2 + rnd(i)); if (k >= 1) continue; const a = rnd(i) * TAU, d = (120 + 420 * out(k)) * u, r = (20 + 44 * rnd(i + 3)) * u; x.save(); x.globalAlpha = 1 - k; x.translate(X + cos(a) * d, H * .5 + sin(a) * d * 1.3 + 90 * k * k * u); x.rotate(k * 5 + i); poly(x, [[-r, -r * .3], [r * .3, -r], [r * .8, r * .5]], i % 2 ? 'rgba(255,255,255,.75)' : rgba(s.c[3], .8)); x.restore(); }
  for (let i = 0; i < 20; i++) { const k = fr(t * (.12 + rnd(i) * .1) + rnd(i + 8)); gem(x, m, rnd(i + 2) * W, H * (1.04 - k * 1.1), (3 + 5 * rnd(i)) * u, t + i, hump(k) * .9); }
  naming(x, W, H, u, q - 1.75, name, sub, s.say, s.c[4], s.c[1], [W1, 'rgba(8,4,18,.72)']); flash(x, W, H, max(1 - q * 3, hit > 0 ? .7 - hit * 5 : 0));
}

// ==================== 特別賞・浮花秘境：風把花瓣吹起來，拼成一個人，花瓣散開，她就站在那裡 ====================
// 先把她畫在一張小圖上，一格一格記下顏色，每一格就是一片花瓣
const grain = {}, grains = id => (grain[id] ||= (() => { const w = 96, h = 124, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), p = c.getContext('2d', { willReadFrequently: true }); drawDoll(p, who(id, 'ystand'), w / 2, h - 5, 118, { t: 1, soft: 1, plain: 1, toon: .02 }); const d = p.getImageData(0, 0, w, h).data, l = []; const q = BLOOMS[+id.slice(3) - 1].c[2], soft = [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16)); for (let y = 1; y < h; y += 2) for (let a = 1 + (y >> 1) % 2; a < w; a += 2) { const i = (y * w + a) * 4; if (d[i + 3] < 150) continue; const k = max(0, min(d[i], d[i + 1], d[i + 2]) - 190) / 65 * .6; l.push([a - w / 2, y - h + 5, `rgb(${soft.map((v, j) => (d[i + j] + (v - d[i + j]) * k) | 0)})`]); } return l; })());   // 太白的地方帶一點那種花的顏色，才不會跟背景混在一起
function bud4(x, W, H, t, { me, m, name, sub }) {
  const u = unit(W, H), { f, c } = BLOOMS[m], X = W / 2, id = `yue${two(m)}`;
  if (t < 4.05) {
    const wind = seg(t, 1.5, 2.3), go = t < 1.72 ? t * .95 : 1.634 + .5 * ease(seg(t, 1.72, 3)), k0 = amble(go, me, { pitch: -.01 }), done = seg(t, 3.25, 3.6), away = seg(t, 3.72, 4.05), Z = min(H * .6, W * 1.12), Y = H * .84, one = Z / 118; lane(x, W, H, k0, m, t, { gust: .2 + wind * 1.3, gold: .2 + .6 * done, near: 1 - .5 * wind });
    if (wind) { x.fillStyle = rgba(c[0], .3 * wind); x.fillRect(0, 0, W, H); glow(x, X, Y - Z * .45, Z * (.6 + .3 * done), '#FFFBEA', (.25 + .5 * done) * wind); shafts(x, X, Y - Z * .45, hypot(W, H) * .6 * wind, t * .6, '#FFDD9A', .4 + .5 * done, 17);
      for (let i = 0; i < 46; i++) { const k = fr(t * .5 + rnd(i)), a = i * 2.4 + t * 4 - k * 5, r = (40 + 130 * k) * u; petal(x, f, X + cos(a) * r, Y + 20 * u - k * Z * 1.05 + sin(a) * r * .22, (6 + 5 * rnd(i)) * u, a * 2, hump(k) * wind * (1 - away)); }
      grains(id).forEach(([a, b, col], i) => { const k = ease(seg(t, 1.6 + rnd(i) * .75, 2.5 + rnd(i) * .85)); if (k <= 0) return; const q0 = i * 2.4 + rnd(i) * 6, r = (1 - k) * (220 + 260 * rnd(i + 3)) * u, q = q0 + (1 - k) * 5, blow = away ? out(away) * (120 + 260 * rnd(i + 7)) * u : 0, A = X + a * one + cos(q) * r + cos(q0) * blow, B = Y + b * one + sin(q) * r * .8 + sin(q0) * blow + (k === 1 ? 1.4 * sin(t * 3 + i) * u : 0); x.save(); x.globalAlpha = min(1, k * 3) * (1 - away); x.translate(A, B); x.rotate(q + t * (1 - k) * 4 + i); x.scale(one * 1.75, one * 1.3); x.fillStyle = col; x.beginPath(); x.moveTo(0, -.9); x.quadraticCurveTo(.95, -.3, 0, .95); x.quadraticCurveTo(-.95, -.3, 0, -.9); x.fill(); x.restore(); });
      if (done) for (let i = 0; i < 16; i++) { const k = fr(t * 1.2 + rnd(i)); starry(x, X + (rnd(i + 4) - .5) * Z * .8, Y - rnd(i + 8) * Z, 13 * u * hump(k) * done, W1, 1); } }
    flash(x, W, H, seg(t, 3.75, 4.05), '#FFFBEF'); flash(x, W, H, 1 - t * 3, '#FFFDF6'); return;
  }
  const q = t - 4.05, LEAD = 1.15, zoom = 1.3 - .3 * out(q / 1.8), S = min(H * .8, W * 1.42), Y = H * .84, main = c[1] === W1 ? c[0] : c[1];
  x.save(); x.translate(X, H * .56); x.scale(zoom, zoom); x.translate(-X, -H * .56); scene(x, 'petal', m, W, H, t, .5, .5); glow(x, X, H * .5, S * .7, W1, .7); rays(x, X, H * .5, hypot(W, H) * .6, 20, t * .06, W1, .4); perform(x, W, H, q, { id, pose: `blow${two(m)}`, at: HEART[m], lead: LEAD, Y, S }); x.restore();
  for (let i = 0; i < 60; i++) { const k = seg(q, 0, 1.5 + rnd(i)); if (k >= 1) continue; const a = rnd(i) * TAU, d = (60 + 460 * out(k)) * u; petal(x, f, X + cos(a) * d, H * .5 + sin(a) * d * 1.3 + 80 * k * k * u, (9 + 12 * rnd(i + 3)) * u, t * 3 + i, 1 - k); }
  for (let i = 0; i < 18; i++) { const k = fr(t * (.1 + rnd(i) * .08) + rnd(i + 8)); petal(x, f, rnd(i + 2) * W + sin(t + i) * 24 * u, H * (-.05 + k * 1.1), (6 + 8 * rnd(i)) * u, t * 1.6 + i, hump(k)); }
  naming(x, W, H, u, q - 1.75, name, sub, BLOOMS[m].say, main, c[0], [c[0], 'rgba(255,255,255,.88)']); flash(x, W, H, 1 - q * 2.8, '#FFFBEF');
}

// ==================== 永恆・萬曜歸宗：十二顆石頭一顆一顆砸進圓環，力量滿出來，安靜一秒，炸開 ====================
const HIT = [.7, 1.2, 1.66, 2.08, 2.46, 2.8, 3.1, 3.37, 3.61, 3.82, 4.0, 4.16], OVER = 4.4, HUSH = 6.5, BURST = 7.1;
const socket = (x, X, Y, r, i, on) => { x.fillStyle = '#0C0820'; x.beginPath(); for (let j = 0; j < 6; j++) x.lineTo(X + cos(j * PI / 3) * r * 1.34, Y + sin(j * PI / 3) * r * 1.34); x.closePath(); x.fill(); x.strokeStyle = on ? STONES[i].c[3] : '#8A6A2A'; x.lineWidth = r * .16; x.stroke(); if (on) { glow(x, X, Y, r * 2.8, STONES[i].glow, .85); gem(x, i, X, Y, r, 0); } };
function gem5(x, W, H, t, d) {
  const u = unit(W, H), X = W / 2, far = hypot(W, H), R = min(W * .37, H * .22), cy = H * .4;
  if (t < BURST) {
    const n = HIT.filter(v => t >= v).length, i0 = max(0, n - 1), since = n ? t - HIT[i0] : 9, over = seg(t, OVER, HUSH), quiet = t >= HUSH, sh = (max(0, 1 - since * 5) * 14 + over ** 2 * 13) * (quiet ? 0 : 1) * u, spin = -PI / 2 + over ** 2 * 9;
    if (quiet) {   // 全部的聲音停掉，只剩一條光和一個影子
      const k = seg(t, HUSH, BURST); x.fillStyle = '#000000'; x.fillRect(0, 0, W, H); x.save(); x.filter = 'brightness(0) invert(1)'; doll(x, d.me, 'chest', X, H * .78, 330 * u, t, 0, { key: 'zen5' }); x.restore(); x.fillStyle = '#000000'; const gap = 2.5 * u + 330 * u * (1 - out(k * 2.4)); x.fillRect(0, 0, W, H * .56 - gap); x.fillRect(0, H * .56 + gap, W, H); glow(x, X, H * .56, W * .6 * (1 - k), W1, .5); x.fillStyle = W1; x.fillRect(X - W * .5 * out(k * 3), H * .56 - 1.4 * u, W * out(k * 3), 2.8 * u); if (k > .8) flash(x, W, H, (k - .8) * 5); return;
    }
    if (n < 12) still(who(`chen${two(n)}`), { h: 150, t: .5, turn: n < 6 ? 14 : -14 });   // 等一下要站在後面的十二個人，趁現在一次做一個
    x.save(); x.translate((rnd(floor(t * 40)) - .5) * sh, (rnd(floor(t * 40) + 7) - .5) * sh); x.fillStyle = '#05030F'; x.fillRect(-30, -30, W + 60, H + 60);
    if (n) { x.save(); x.globalAlpha = (1 - over) * (.86 - .3 * seg(since, 0, .5)); scene(x, 'onyx', i0, W, H, t, .5, .5); x.restore(); } const v = x.createRadialGradient(X, cy, R * .4, X, cy, far * .56); v.addColorStop(0, 'rgba(5,3,16,.12)'); v.addColorStop(1, 'rgba(5,3,16,.94)'); x.fillStyle = v; x.fillRect(-30, -30, W + 60, H + 60); for (let i = 0; i < 40; i++) starry(x, rnd(i) * W, rnd(i + 5) * H, (1.5 + 3 * rnd(i + 7)) * u, '#CFC4FF', .3 + .5 * hump(fr(t * .4 + rnd(i))));
    if (n && since < .5) { rays(x, X, cy, far * .6, 20, t, STONES[i0].c[3], .8 * (1 - since * 2)); focus(x, W, H, X, cy, t, rgba(STONES[i0].c[4], .6 * (1 - since * 2)), 70, .32); }
    // 大圓環，十二個位子
    for (const [r, l, c] of [[1.16, 15, '#241A4A'], [1.16, 9, '#8A6A2A'], [1.22, 2.4, '#FFE9A8'], [1.08, 2.4, '#FFE9A8'], [.8, 2, 'rgba(255,233,168,.6)']]) { x.strokeStyle = c; x.lineWidth = l * u; x.beginPath(); x.arc(X, cy, R * r, 0, 7); x.stroke(); } if (n) glow(x, X, cy, R * 1.5, STONES[i0].glow, .2 + .06 * n);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + spin, k = 1 - over ** 3 * .7, sx = X + cos(a) * R * 1.16 * k, sy = cy + sin(a) * R * 1.16 * k, on = t >= HIT[i]; if (on && n > 1) { const b = (i + 5) / 12 * TAU + spin; if (t >= HIT[(i + 5) % 12]) { x.strokeStyle = rgba(STONES[i].glow, .5 + .4 * over); x.lineWidth = (1.4 + 3 * over) * u; x.beginPath(); x.moveTo(sx, sy); x.lineTo(X + cos(b) * R * 1.16 * k, cy + sin(b) * R * 1.16 * k); x.stroke(); } } socket(x, sx, sy, 15 * u, i, on); const fly = seg(t, HIT[i] - .34, HIT[i]); if (fly > 0 && fly < 1) { const e = fly ** 2, q = rnd(i + 3) * TAU, fx = X + cos(q) * far * .6 * (1 - e) + (sx - X) * e, fy = cy + sin(q) * far * .6 * (1 - e) + (sy - cy) * e; for (let j = 4; j >= 0; j--) glow(x, fx + cos(q) * j * 22 * u, fy + sin(q) * j * 22 * u, (46 - j * 6) * u, STONES[i].glow, .8 - j * .14); gem(x, i, fx, fy, 26 * u, t * 9); } if (on) { const e = (t - HIT[i]) / .42; if (e < 1) { for (let j = 0; j < 2; j++) oval(x, sx, sy, (20 + 150 * out(e)) * u * (1 - j * .3), (20 + 150 * out(e)) * u * (1 - j * .3), j ? W1 : STONES[i].glow, 7 * u * (1 - e), 1 - e); shards(x, i, sx, sy, e, 120 * u, 12, i); } } }
    // 你：背對著，力量滿出來的時候轉過來，飄起來
    const up = ease(over) * 46 * u + (over ? sin(t * 9) * 3 * u : 0), S = 300 * u * (1 + .22 * over), Y = H * .9 - up; for (let i = 0; i < 12 && over > 0; i++) { const a = i / 12 * TAU + spin, k = 1 - over ** 3 * .7, sx = X + cos(a) * R * 1.16 * k, sy = cy + sin(a) * R * 1.16 * k, g = x.createLinearGradient(sx, sy, X, Y - S * .34); g.addColorStop(0, rgba(STONES[i].glow, .95 * over)); g.addColorStop(1, rgba(W1, .9 * over)); x.strokeStyle = g; x.lineWidth = (2 + 6 * over * (.7 + .3 * sin(t * 30 + i))) * u; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(X + cos(a) * R * .5, (sy + Y - S * .34) / 2, X, Y - S * .34); x.stroke(); }
    if (over) { glow(x, X, Y - S * .34, S * (.4 + .6 * over), W1, .4 + .5 * over); for (let i = 0; i < 22; i++) { const k = fr(t * (.5 + rnd(i)) + rnd(i + 3)); x.fillStyle = i % 3 ? '#4A3E78' : STONES[i % 12].c[2]; const r = (4 + 9 * rnd(i + 5)) * u, a = X + (rnd(i + 8) - .5) * W, b = H * (1.02 - .8 * k); x.save(); x.globalAlpha = hump(k) * over; x.translate(a, b); x.rotate(t * 3 + i); poly(x, [[-r, -r * .5], [r * .3, -r], [r, r * .3], [-r * .3, r * .8]], x.fillStyle); x.restore(); } }
    else { x.fillStyle = 'rgba(0,0,0,.5)'; x.beginPath(); x.ellipse(X, Y, 80 * u, 14 * u, 0, 0, 7); x.fill(); } doll(x, d.me, over > .12 ? 'chest' : 'hips', X, Y, S, t, over > .12 ? 0 : 168, { key: `zen${over > .12 ? 5 : 4}` }); if (over > .3) { const k = floor(t * 18); for (let i = 0; i < 7; i++) if (rnd(k + i) < over) darkbolt(x, X + (rnd(k * 3 + i) - .5) * W * 1.1, rnd(k + i * 7) * H, X + (rnd(k + i * 3) - .5) * S * .4, Y - S * (.1 + .5 * rnd(k * 2 + i)), 3.4 * u, STONES[(k + i) % 12].glow, k * 7 + i, over, 2); }
    if (n && !over) { shout(x, String(n), X, cy, 112 * u, STONES[i0].c[3], 0, 1 + .5 * max(0, 1 - since * 7)); } x.restore(); flash(x, W, H, max(1 - t * 2.5, .55 - since * 5, over > .9 ? (over - .9) * 6 : 0), t < .5 ? '#05030F' : W1); return;
  }
  // 炸開，十二個月的他全部站在你後面
  const p = t - BURST, S = min(H * .44, W * .8), Y = H * .86, zoom = 1.7 - .7 * out(p / 2.4), w = p - 1.9, sh = max(0, 1 - p * .9) * 20 * u, blast = seg(p, 0, 1.5);
  x.save(); x.translate((rnd(floor(t * 40)) - .5) * sh, (rnd(floor(t * 40) + 3) - .5) * sh); const g = x.createRadialGradient(X, H * .5, 0, X, H * .5, far * .62); g.addColorStop(0, '#6A4BC8'); g.addColorStop(.36, '#2A1A66'); g.addColorStop(1, '#070414'); x.fillStyle = g; x.fillRect(-40, -40, W + 80, H + 80); x.translate(X, H * .62); x.scale(zoom, zoom); x.translate(-X, -H * .62);
  for (let i = 0; i < 12; i++) { const a = -PI / 2 + (i - 5.5) * .235, L = far * (.9 + .06 * sin(t * 2 + i)), q = x.createRadialGradient(X, Y - S * .3, 0, X, Y - S * .3, L); q.addColorStop(0, rgba(STONES[i].glow, .85)); q.addColorStop(.7, rgba(STONES[i].c[2], .4)); q.addColorStop(1, rgba(STONES[i].c[1], 0)); poly(x, [[X, Y - S * .3], [X + cos(a - .085) * L, Y - S * .3 + sin(a - .085) * L], [X + cos(a + .085) * L, Y - S * .3 + sin(a + .085) * L]], q); } for (let i = 0; i < 46; i++) starry(x, rnd(i) * W, rnd(i + 5) * H * .7, (2 + 4 * rnd(i + 7)) * u, W1, .4 + .6 * hump(fr(t * .5 + rnd(i))));
  for (let i = 3; i >= 0; i--) { const a = S * (.3 + i * .12), b = Y + S * (-.02 + i * .05); poly(x, [[X - a, b], [X + a, b], [X + a + S * .05, b + S * .026], [X - a - S * .05, b + S * .026]], i % 2 ? '#6B5CB0' : '#7F70C8'); poly(x, [[X - a - S * .05, b + S * .026], [X + a + S * .05, b + S * .026], [X + a + S * .05, b + S * .062], [X - a - S * .05, b + S * .062]], '#2A2050'); }
  const my = Y + S * .1, mh = S * .74, gap = min(S * .23, (W / 2 - S * .24) / 2.6); aura(x, d.title, X, my, mh * .9, t, 0);
  // 十二個人前後兩排，左邊六個、右邊六個，每個人腳下是自己的石頭
  for (const i of [3, 8, 4, 7, 5, 6, 0, 11, 1, 10, 2, 9]) { const side = i < 6 ? -1 : 1, n = i < 6 ? i : 11 - i, back = n > 2, j = 2 - n % 3, k = spring((p - .5 - (back ? 0 : .4) - j * .12) / .4); if (k <= 0) continue; const a = X + side * (S * .25 + (j + (back ? .1 : .5)) * gap), b = Y - S * (back ? .5 : .24) + j * S * .02, z = S * (back ? .0032 : .0037); glow(x, a, b - S * .2, S * .24, STONES[i].glow, .5 * k); oval(x, a, b, S * .13, S * .034, STONES[i].c[3], 2.4 * u, k); T.put(x, still(who(`chen${two(i)}`), { h: 150, t: .5, turn: i < 6 ? 14 : -14 }), a, b + (1 - k) * S * .3, z); }
  { const k = spring((p - .2) / .5); if (k > 0) drawDoll(x, who('chen00', 'kstand'), X, Y - S * .2 + (1 - k) * S * .2, S * 1.24, { t, turn: 0 }); }
  doll(x, d.me, p > 1.2 ? 'cheer' : 'chest', X, my, mh, t, -4, { key: `zen${p > 1.2 ? 7 : 6}` }); aura(x, d.title, X, my, mh * .9, t, 1);
  if (blast < 1) { const e = out(blast); for (let i = 0; i < 12; i++) oval(x, X, my - mh * .4, far * e * (1 - i * .055), far * e * (1 - i * .055) * .92, STONES[i].glow, 16 * u * (1 - blast), 1 - blast); glow(x, X, my - mh * .4, far * .8 * (1 - blast), W1, 1 - blast); } x.restore();
  for (let i = 0; i < 40; i++) { const k = fr(t * (.12 + rnd(i) * .1) + rnd(i + 8)); gem(x, i % 12, rnd(i + 2) * W, H * (1.04 - k * 1.1), (4 + 6 * rnd(i)) * u, t + i, hump(k) * .9); }
  if (w > 0) { const q = x.createLinearGradient(0, 0, 0, H * .34); q.addColorStop(0, rgba('#060314', .75 * min(1, w * 3))); q.addColorStop(1, rgba('#060314', 0)); x.fillStyle = q; x.fillRect(0, 0, W, H * .34); last(x, W, H, u, w, d, '#FFF3C0', '#5A2FC0', ['#FFE9A8', '#C98A2A']); } flash(x, W, H, 1 - p * 1.6);
}
// 永恆稱號的名牌：兩條金線往外拉開，名字一個一個蓋上去，底下一行怎麼來的，再來是鑽石
const last = (x, W, H, u, w, d, ink, back, [a, b]) => { const X = W / 2, Y = H * .15, z = fit(x, d.name, W * .9, 82 * u), L = W * .44 * out(w * 2); for (const k of [-1, 1]) { const g = x.createLinearGradient(X - L, 0, X + L, 0); g.addColorStop(0, rgba(a, 0)); g.addColorStop(.5, a); g.addColorStop(1, rgba(a, 0)); x.fillStyle = g; x.fillRect(X - L, Y + k * z * .82 - 1.6 * u, L * 2, 3.2 * u); starry(x, X, Y + k * z * .82, 13 * u * spring(w / .4), W1, 1); } words(x, d.name, X, Y, z, ink, w - .15, 0); if (w > .9) label(x, d.sub, X, Y + z * 1.28, fit(x, d.sub, W * .86, 19 * u), W1, back); if (w > 1.5 && d.gems) { const k = spring((w - 1.5) / .3); x.save(); x.translate(X, H * .95); x.scale(k, k); label(x, `鑽石 +${d.gems}`, 0, 0, 24 * u, '#3A2850', a); x.restore(); } };

// ==================== 永恆・整年的花都給你：她一個月留一朵，十二張照片排成一顆心，最後整束交給你 ====================
const PIN = i => 1.0 + i * .4, SAY = [[.5, 2.3, '每個月，我都留了一朵。'], [2.5, 4.2, '你在忙的時候，我先幫你收著。'], [4.4, 6.5, '一整年，都在這裡了。']], LIFT = 6.6, FIELD = 7.8;
const heartAt = q => { const a = q * TAU; return [sin(a) ** 3, -(13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 16]; };
// 一張拍立得：那個月的她，下面寫花的名字。SHOT 是那支舞的哪一刻最上相
const SHOT = [.46, .58, .7, .8, .56, .76, .92, .8, .7, .5, .66, .7];
const photo = i => T.sprite(`bouquet-${i}`, 120, 142, 60, 71, 2, 'day', () => { const p = T.kit.pen(); p.save(); p.fillStyle = '#FFFDF8'; p.shadowColor = 'rgba(60,20,50,.35)'; p.shadowBlur = 8; p.beginPath(); p.roundRect(-52, -62, 104, 124, 5); p.fill(); p.shadowBlur = 0; p.beginPath(); p.rect(-45, -55, 90, 88); p.clip(); p.translate(-45, -55); scene(p, 'petal', i, 90, 88, i * 1.7, .5, .5); drawDoll(p, who(`yue${two(i)}`, `blow${two(i)}`), 45, 96, 104, { t: SHOT[i] * LOOP3, plain: 1, soft: 1 }); p.restore(); p.fillStyle = BLOOMS[i].c[0]; p.font = '700 13px GoRound, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText(`${MON[i]}月　${BLOOMS[i].name}`, 0, 47); });
// 手上那一束：十二種花包在紙裡
const bunch = f => { const a = f.A.arms, q = [0, 1, 2].map(i => (a[0].F[i] + a[1].F[i]) / 2), M = G(f.A.root, q[0], q[1] + .02, q[2] + .24, 16, 0, 0); return [cloth(M, [0, -.5, 0], .12, [0, .5, .04], .8, '#FFF3E4', { n: 9, wave: .05, flare: .8, deep: 1, wrap: fab('bunch', ['#F9C9D6', '#FFE6EC', '#FFF8F2'], { w: 512, h: 256 }), lining: '#FFF8F2' }), ...Array.from({ length: 13 }, (_, i) => { const e = i * 2.4, r = i ? .2 + .15 * Math.sqrt(i) : 0; return [limb(M, [0, -.3, 0], .03, [sin(e) * r, .6, cos(e) * r], .03, '#5E9A4A', { thin: 1 }), ...bud3(G(M, sin(e) * r, .86 - r * .36, cos(e) * r + .1, -34 + 40 * cos(e) * r, 40 * sin(e) * r, 0), i % 12, .34)]; }).flat(), ...bow(G(M, 0, -.36, .2), .6, '#D9417C')]; };
export const GIVE = { long: 3, f: p => ({ R: [-46, 12, 14, -30], L: [-46, 12, 14, -30], al: 1.06, rh: 'fist', lh: 'fist', lean: 8, nod: 2, tilt: 7 + 3 * sin(p * TAU * 2), RF: [-.03, 0, .02], LF: [.05, .1, -.16, 28], wind: .7, eye: p % .34 > .3 ? 'joy' : '', mouth: 'grin', y: .03 * abs(sin(p * TAU * 3)), pets: { hop: 1 }, add: bunch }) }, BACK = { long: 3, f: p => ({ R: [-52, 24, -20, -20], L: [-52, 24, -20, -20], al: 1.04, nod: -8, tilt: 4 * sin(p * TAU), wind: 1.1, pets: {} }) };
function bud5(x, W, H, t, d) {
  const u = unit(W, H), X = W / 2, far = hypot(W, H);
  if (t < FIELD) {
    const cy = H * .43, R = min(W * .33, H * .225), lift = seg(t, LIFT, FIELD), beat = [6.72, 6.92, 7.28, 7.46].reduce((a, v) => max(a, hump(min(.999, max(0, (t - v) / .22)))), 0), fold = ease(seg(t, 7.3, FIELD));
    const g = x.createRadialGradient(X, cy, 0, X, cy, far * .62); g.addColorStop(0, '#5A3A6E'); g.addColorStop(.6, '#33214E'); g.addColorStop(1, '#1A1030'); x.fillStyle = g; x.fillRect(0, 0, W, H); glow(x, X, cy, R * (2 + .4 * beat), '#FFC98A', .34 + .4 * lift); for (let i = 0; i < 26; i++) { const k = fr(t * .06 * (1 + rnd(i)) + rnd(i + 3)); glow(x, rnd(i + 5) * W + sin(t * .7 + i) * 16 * u, H * (1 - k), (5 + 10 * rnd(i)) * u, '#FFE3B0', hump(k) * .7); }
    if (t < PIN(11) + .4) photo(min(11, floor(max(0, t - .3) / .4)));   // 照片一張一張先洗好，不要全部擠在同一格
    // 一張一張放到桌上，排成一顆心
    for (let i = 0; i < 12; i++) { const k = seg(t, PIN(i) - .42, PIN(i)); if (k <= 0) continue; const [a, b] = heartAt((i + .5) / 12), e = out(k), s = min(W * .215, H * .13) / 104 * (1 + .7 * (1 - e)) * (1 + .06 * beat) * (1 - fold * .9), hx = X + a * R * 1.12 * (1 + .06 * beat), hy = cy + b * R * 1.12, px = hx + (1 - e) * (i % 2 ? 1 : -1) * W * .7, py = hy + (1 - e) * H * .3; x.save(); x.translate(px + (X - px) * fold, py + (cy - py) * fold); x.rotate((rnd(i + 2) - .5) * .4 + (1 - e) * 1.4 + fold * 4); x.scale(s, s); T.put(x, photo(i), 0, 0); if (lift) { x.globalAlpha = lift; posy(x, BLOOMS[i].f, 0, -10, 34 * (1 + .3 * beat), t + i); x.globalAlpha = 1; } else posy(x, BLOOMS[i].f, 38, 44, 15, i); x.restore(); const land = seg(t, PIN(i), PIN(i) + .5); if (land > 0 && land < 1) for (let j = 0; j < 7; j++) { const q = j / 7 * TAU, r = out(land) * 74 * u; petal(x, BLOOMS[i].f, hx + cos(q) * r, hy + sin(q) * r, 7 * u, q + land * 3, 1 - land); } }
    // 中間慢慢寫出來的字
    for (const [a, b, s] of SAY) { const k = min(seg(t, a, a + .4), 1 - seg(t, b - .3, b)); if (k <= 0) continue; const z = fit(x, s, W * .84, 25 * u), n = [...s], w = (x.font = `700 ${z}px GoRound, sans-serif`, n.map(c => x.measureText(c).width)), all = w.reduce((m, v) => m + v, 0); let p = X - all / 2; x.textAlign = 'left'; x.textBaseline = 'middle'; n.forEach((c, i) => { const on = seg(t, a + i * .06, a + i * .06 + .25); x.globalAlpha = min(k, on); x.fillStyle = '#FFEFDC'; x.shadowColor = 'rgba(30,10,40,.9)'; x.shadowBlur = 6 * u; x.fillText(c, p, H * .85 + (1 - on) * 6 * u); p += w[i]; }); x.globalAlpha = 1; x.shadowBlur = 0; }
    // 花瓣從每張照片裡升起來，往中間收
    if (lift) for (let i = 0; i < 90; i++) { const k = fr(rnd(i) + t * .7), [a, b] = heartAt(rnd(i + 4)), q = i * 2.4 + t * 3, r = (1 - k) * R * 1.2; petal(x, BLOOMS[i % 12].f, X + a * r + cos(q) * 20 * u, cy + b * r + sin(q) * 20 * u, (6 + 7 * rnd(i + 2)) * u, q, hump(k) * lift); } if (fold) { glow(x, X, cy, R * 2.4 * fold, '#FFF6E0', fold); rays(x, X, cy, far * .6 * fold, 22, t * .4, '#FFF3D0', fold); } flash(x, W, H, seg(t, 7.55, FIELD), '#FFF8EC'); flash(x, W, H, 1 - t * 1.6, '#1A1030'); return;
  }
  // 天亮的花田。她背對著你在等，轉過來，把那一束交給你
  const p = t - FIELD, S = min(H * .5, W * .84), Y = H * .84, gap = W > H * 1.1 ? S * .46 : W * .22, turn = ease(seg(p, 1.0, 1.7)), sun = out(p / 3), given = p > 3.1, w = p - 3.7, hx = X + gap, mx = X - gap, HY = H * .56, zoom = 1.14 - .14 * out(p / 3);
  x.save(); x.translate(X, H * .6); x.scale(zoom, zoom); x.translate(-X, -H * .6); const g = x.createLinearGradient(0, 0, 0, HY); g.addColorStop(0, '#8FB4F0'); g.addColorStop(.5, '#FFC9CF'); g.addColorStop(1, '#FFEBC4'); x.fillStyle = g; x.fillRect(-W, -H, W * 3, H * 3); const sy = HY - H * .1 * sun; rays(x, X, sy, far * .7, 24, t * .05, '#FFF6D8', .6 * sun); glow(x, X, sy, H * .5, '#FFF0C0', .95); x.fillStyle = '#FFFBEA'; x.beginPath(); x.arc(X, sy, 54 * u, 0, 7); x.fill();
  for (let i = 0; i < 7; i++) { const a = ((rnd(i) * 1.5 + t * .012 * (1 + rnd(i + 2))) % 1.4 - .2) * W, b = H * (.08 + rnd(i + 5) * .3), s = (30 + rnd(i + 8) * 40) * u; x.fillStyle = 'rgba(255,250,244,.8)'; for (const [c, e, r] of [[0, 0, 1], [-.9, .16, .62], [.9, .14, .7], [.3, -.34, .7]]) { x.beginPath(); x.ellipse(a + c * s, b + e * s, r * s, r * s * .46, 0, 0, 7); x.fill(); } }
  // 十二排花，一個月一排，越近越大，太陽照到哪一排，哪一排就開
  const rows = (from, to) => { for (let r = from; r < to; r++) { const k = r / 11, b = HY + (H * 1.02 - HY) * k ** 1.5, z = (7 + 30 * k ** 1.3) * u, n = Math.ceil(W * 1.2 / (z * 1.7)), open = ease(seg(p, .1 + r * .07, .8 + r * .07)); x.fillStyle = r % 2 ? '#8CC47A' : '#A3D48E'; x.fillRect(-W * .1, b, W * 1.2, H); for (let i = 0; i <= n; i++) { const a = -W * .1 + (i + .5 * (r % 2)) * z * 1.7 + sin(t * .9 + i + r) * 3 * u * k; posy(x, BLOOMS[r].f, a, b + sin(i * 2.3 + r) * z * .3, z * (.8 + .3 * rnd(i + r * 7)) * (.3 + .7 * open), t + i, .25 + .75 * open, i * 1.3); } } }; rows(0, 9);
  if (given) aura(x, d.title, mx, Y, S * .66, t, 0); doll(x, d.me, given ? 'cheer' : 'hips', mx, Y, S * .74, t, given ? -8 : 20, { key: `zen${given ? 9 : 8}` }); if (given) aura(x, d.title, mx, Y, S * .66, t, 1);
  drawDoll(x, { ...who('yue00', turn > .3 ? 'give' : 'back'), move: turn > .3 ? GIVE : BACK }, hx, Y + (turn > .3 ? 0 : -S * .03), S, { t: turn > .3 ? p - 1.2 : p, turn: turn > .3 ? -34 + 90 * (1 - seg(turn, .3, 1)) * -1 : 180 + 40 * seg(turn, 0, .3) }); rows(9, 11);
  if (p > 1.2 && p < 3.4) for (let i = 0; i < 24; i++) { const k = seg(p, 1.9 + i * .03, 3.0 + i * .03); if (k <= 0 || k >= 1) continue; const e = ease(k), a = hx - S * .16 + (mx - hx + S * .16) * e, b = Y - S * .34 - S * .1 * e - sin(k * PI) * S * .2, q = k * 9 + i; petal(x, BLOOMS[i % 12].f, a + cos(q) * S * .05, b + sin(q) * S * .04, S * .03, q, 1); if (i % 4 === 0) starry(x, a, b, S * .03, W1, hump(k)); } rows(11, 12); x.restore();
  for (let i = 0; i < 44; i++) { const k = fr(t * (.09 + rnd(i) * .07) + rnd(i + 8)); petal(x, BLOOMS[i % 12].f, rnd(i + 2) * W + sin(t + i) * 30 * u, H * (-.05 + k * 1.1), (6 + 7 * rnd(i)) * u, t * 1.6 + i, hump(k)); }
  if (p > 1.9 && p < 3.7) { const s = '整年的花，都給你。', k = min(seg(p, 1.9, 2.3), 1 - seg(p, 3.4, 3.7)); x.globalAlpha = k; label(x, s, X, H * .2, fit(x, s, W * .8, 30 * u), '#A02A5E', 'rgba(255,253,248,.92)'); x.globalAlpha = 1; }
  if (w > 0) { const q = x.createLinearGradient(0, 0, 0, H * .32); q.addColorStop(0, rgba('#FFFDF6', .86 * min(1, w * 3))); q.addColorStop(1, rgba('#FFFDF6', 0)); x.fillStyle = q; x.fillRect(0, 0, W, H * .32); last(x, W, H, u, w, d, '#D9417C', '#A02A5E', ['#FFD98A', '#E8A03A']); } flash(x, W, H, 1 - p * 1.6, '#FFF8EC');
}

export const ZENITH_REELS = {
  gem4: { name: '鏡子裡的人先動了', long: 8.9, buzz: [[3.02, 40], [3.26, 50], [3.46, 60], [GLASS, [40, 30, 260]], [5.1, [60, 30, 160]]], draw: gem4, ready: ({ m }) => dig(m) },
  bud4: { name: '花瓣記得她的樣子', long: 8.9, buzz: [[1.6, [15, 40, 15, 40, 15]], [3.3, 40], [3.8, [30, 40, 90]]], draw: bud4, ready: ({ m }) => plant(m) },
  gem5: { name: '萬曜歸宗', long: 13.6, buzz: [...HIT.map((v, i) => [v, 30 + i * 6]), [OVER, [40, 60, 40, 60, 60, 40, 80, 30, 120]], [BURST, [80, 30, 500]], [9.1, [60, 40, 60]]], draw: gem5 },
  bud5: { name: '一整年的花', long: 14.6, buzz: [...[0, 3, 6, 9, 11].map(i => [PIN(i), 15]), [6.72, 40], [6.92, 60], [7.28, 40], [7.46, 60], [FIELD, [30, 60, 120]], [11.6, [30, 40, 30]]], draw: bud5 },
};
