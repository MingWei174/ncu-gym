// 動畫的放映機，還有開場那一段。第一次打開會播，之後點鎮口的招牌、或到圖鑑的「動畫」可以再看。其他段在 films.js
// 沒有影片檔，全部當場畫，用到才下載；配樂在 sound.js，秒數要對著這裡的分鏡
import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import { drawCrew } from './crew.js';
import { drawDoll } from './doll.js';
import { ready } from './figure.js';
import { drawFoe } from './foes.js';
import { glow, rays, rgba, rnd, starry, TAU } from './fx.js';
import { loud, score, setSound, sounding, wake } from './sound.js';
import { Icon, vibrate } from './ui.js';

const { sin, cos, PI, min, max, floor } = Math;
export const lim = (v, a = 0, b = 1) => min(b, max(a, v)), out = k => 1 - (1 - lim(k)) ** 3, spring = k => { k = lim(k); return 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; }, seg = (t, a, b) => lim((t - a) / (b - a));
export const LONG = 9.4;   // 整段幾秒
export const INK = '#2B1C38', BODY = { chest: .55, back: .55, legs: .45, shoulder: .55, arms: .6, core: .5 };
// 集中線：從畫面邊緣往中心收，每秒換 14 次，像手繪的
export function focus(x, W, H, cx, cy, t, col, n = 70, r0 = .3) { const s = floor(t * 14), R = Math.hypot(W, H); x.fillStyle = col; x.beginPath(); for (let i = 0; i < n; i++) { const a = (i + rnd(i + s * 7)) / n * TAU, w = .006 + rnd(i * 3 + s) * .022, r = R * (r0 + rnd(i * 5 + s) * .16); x.moveTo(cx + cos(a) * r, cy + sin(a) * r); x.lineTo(cx + cos(a - w) * R, cy + sin(a - w) * R); x.lineTo(cx + cos(a + w) * R, cy + sin(a + w) * R); } x.fill(); }
// 橫的速度線
export function dash(x, W, H, t, col, n = 34, v = 5) { x.fillStyle = col; for (let i = 0; i < n; i++) { const L = W * (.2 + rnd(i) * .6), X = W * 1.4 - ((t * v * (.6 + rnd(i + 3)) + rnd(i + 7) * 3) % 1.9) * W * 1.25, y = rnd(i + 11) * H, h = 1.5 + rnd(i + 5) * H * .008; x.beginPath(); x.moveTo(X, y); x.lineTo(X + L, y - h); x.lineTo(X + L, y + h); x.fill(); } }
export function dots(x, X, Y, w, h, s, col) { x.fillStyle = col; for (let j = 0; j * s < h + s; j++) for (let i = 0; i * s < w + s; i++) { const r = s * .42 * (1 - j * s / h); if (r > .4) { x.beginPath(); x.arc(X + (i + (j % 2) / 2) * s, Y + j * s * .86, r, 0, 7); x.fill(); } } }
// 角色照手繪動畫的「一拍二」：一秒只換 12 張，背景照樣順順地動。看起來更像動畫，手機也輕鬆很多
const cels = new Map();
export function cel(x, key, X, Y, h, t, draw) {
  const m = x.getTransform(), n = floor(t * 12); let c = cels.get(key);
  if (!c || c.n !== n || c.h < h * .7) { const k = Math.hypot(m.a, m.b); c = { n, h, cv: c?.cv || document.createElement('canvas') }; c.cv.width = Math.ceil(h * 1.5 * k); c.cv.height = Math.ceil(h * 1.2 * k); const p = c.cv.getContext('2d'); p.scale(k, k); draw(p, h * .75, h * 1.05, h, n / 12); cels.set(key, c); }
  x.drawImage(c.cv, X - h * .75, Y - h * 1.05, h * 1.5, h * 1.2);
}
export const pup = (x, id, pose, X, Y, h, t, turn, toon = .05) => cel(x, `${id}-${pose}`, X, Y, h, t, (p, a, b, s, q) => drawDoll(p, { who: 'pet', wear: { dog: `${id}.0` }, pose }, a, b, s, { t: q, turn, toon })), hero = (x, me, pose, X, Y, h, t, turn, toon = .045) => cel(x, `me-${pose}-${turn}`, X, Y, h, t, (p, a, b, s, q) => drawDoll(p, { ...me, pose }, a, b, s, { t: q, turn, toon })), mini = (x, id, act, X, Y, h, t, turn) => cel(x, `c-${id}-${act}`, X, Y, h, t, (p, a, b, s, q) => drawCrew(p, id, a, b, s, { t: q, act, turn, toon: .07 }));
// 描邊的大字。bare：字已經是白的，就不用再包一圈白
export function shout(x, s, X, Y, size, fill, turn = 0, k = 1, bare) { x.save(); x.translate(X, Y); x.rotate(turn); x.scale(k, k); x.font = `700 ${size}px GoRound, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = INK; x.lineWidth = size * (bare ? .2 : .3); x.strokeText(s, 0, 0); if (!bare) { x.strokeStyle = '#FFFFFF'; x.lineWidth = size * .14; x.strokeText(s, 0, 0); } x.fillStyle = fill; x.fillText(s, 0, 0); x.restore(); }

// ---- 一：天亮，松鼠鎮的剪影，果果站在山坡上 ----
function dawn(x, W, H, t, u, me) {
  const k = out(t / 2.1), g = x.createLinearGradient(0, 0, 0, H * .8); g.addColorStop(0, '#2B2A6E'); g.addColorStop(.42, '#A04A9A'); g.addColorStop(.72, '#FF8E6E'); g.addColorStop(1, '#FFD98A'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const sx = W * .5, sy = H * (.74 - .24 * k); x.globalAlpha = k; rays(x, sx, sy, H * .9, 18, t * .12, '#FFF3C4', .6); x.globalAlpha = 1; glow(x, sx, sy, 210 * u, '#FFE9A8', .9); x.fillStyle = '#FFF8DC'; x.beginPath(); x.arc(sx, sy, 62 * u, 0, 7); x.fill();
  for (let i = 0; i < 7; i++) { const X = ((rnd(i) * 1.5 + t * .02 * (1 + rnd(i + 2))) % 1.4 - .2) * W, y = H * (.1 + rnd(i + 5) * .34), s = (34 + rnd(i + 8) * 40) * u; x.fillStyle = i % 2 ? 'rgba(255,214,190,.75)' : 'rgba(255,240,220,.85)'; for (const [a, b, r] of [[0, 0, 1], [-.9, .16, .62], [.9, .14, .7], [.3, -.34, .7]]) { x.beginPath(); x.ellipse(X + a * s, y + b * s, r * s, r * s * .46, 0, 0, 7); x.fill(); } }
  // 三層房子，越近越深，往上推的速度不一樣
  [['#C4628E', .60, .7], ['#8A3F86', .67, 1], ['#53286A', .745, 1.35]].forEach(([c, y0, s], q) => { const Y = H * (y0 + (1 - k) * .05 * (q + 1)); x.fillStyle = c; x.fillRect(0, Y, W, H); for (let i = -1; i < W / (58 * u * s) + 2; i++) { const w = 58 * u * s, X = i * w * 1.06 + (q * 23 % w) - t * 5 * (q + 1), h = (26 + rnd(i * 5 + q * 31) * 46) * u * s, m = (i + q * 2 + 9) % 5; x.beginPath(); if (m === 0) { x.rect(X + w * .1, Y - h, w * .8, h + 2); x.moveTo(X, Y - h); x.lineTo(X + w * .5, Y - h - 22 * u * s); x.lineTo(X + w, Y - h); } else if (m === 1) { x.rect(X + w * .28, Y - h * 1.25, w * .44, h * 1.3); x.ellipse(X + w * .5, Y - h * 1.25, w * .3, w * .16, 0, 0, 7); } else if (m === 2) { x.ellipse(X + w * .5, Y - h * .6, w * .44, h * .62, 0, 0, 7); x.rect(X + w * .44, Y - h * .4, w * .12, h * .5); } else if (m === 3) { x.rect(X + w * .06, Y - h * .8, w * .88, h); x.ellipse(X + w * .5, Y - h * .8, w * .4, h * .42, 0, PI, TAU); } else { x.moveTo(X + w * .5, Y - h * 1.4); x.lineTo(X + w * .9, Y + 2); x.lineTo(X + w * .1, Y + 2); } x.fill(); if (q && m !== 4 && m !== 2) { x.fillStyle = '#FFD98A'; x.fillRect(X + w * .36, Y - h * .52, w * .1, h * .16); x.fillRect(X + w * .56, Y - h * .52, w * .1, h * .16); x.fillStyle = c; } } });
  x.fillStyle = '#2E1A45'; x.beginPath(); x.moveTo(-10, H); x.quadraticCurveTo(W * .5, H * (.64 + (1 - k) * .1), W + 10, H); x.fill(); const Y = H * (.85 + (1 - k) * .09); glow(x, W * .5, Y - 130 * u, 200 * u, '#FFE9A8', .35);
  hero(x, me, 'hips', W * .5, Y, 330 * u * (1 + .08 * k), t * 1.4, 158);
  for (let i = 0; i < 12; i++) { const p = (t * .32 + rnd(i)) % 1; x.save(); x.translate(W * (1.1 - p * 1.3), H * (.3 + rnd(i + 4) * .55 + .06 * sin(t * 2 + i))); x.rotate(t * 3 + i); x.fillStyle = i % 2 ? '#FFC2A8' : '#FFE9A8'; x.beginPath(); x.ellipse(0, 0, 7 * u, 3 * u, 0, 0, 7); x.fill(); x.restore(); }
  x.globalAlpha = seg(t, .5, .9) * (1 - seg(t, 1.8, 2.05)); x.fillStyle = '#FFF6E0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${22 * u}px GoRound, sans-serif`; x.fillText('早上七點，松鼠鎮', W / 2, H * .13); x.globalAlpha = 1;
}
// ---- 二：眼睛睜開 ----
function eyes(x, W, H, t, u, me) {
  const k = spring(t / .3), h = H * .36 * k, y = H * .5, o = t > .52; x.fillStyle = INK; x.fillRect(0, 0, W, H); x.save(); x.beginPath(); x.moveTo(0, y - h / 2 + 22 * u); x.lineTo(W, y - h / 2 - 22 * u); x.lineTo(W, y + h / 2 - 22 * u); x.lineTo(0, y + h / 2 + 22 * u); x.clip(); const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#F6872E'); g.addColorStop(1, '#FFC23C'); x.fillStyle = g; x.fillRect(0, 0, W, H); dash(x, W, H, t, 'rgba(255,255,255,.55)', 40, 6);
  const z = H * (.63 + t * .04); drawDoll(x, { ...me, pose: 'box' }, W * .5 + (o ? 0 : sin(t * 50) * 1.4), y + z * .1, z, { face: 1, t: .5, blink: o ? 0 : 1, turn: -6, toon: .03 }); x.restore();
  if (o) { const q = seg(t, .52, .95), s = sin(q * PI); for (const [a, b, r] of [[.36, .045, 70], [.66, .03, 52]]) { starry(x, W * a, y + H * b, r * u * s * 1.5, '#FFFFFF', s); glow(x, W * a, y + H * b, 80 * u, '#FFE9A8', s * .8); } } if (t < .1) { x.fillStyle = `rgba(255,255,255,${1 - t * 10})`; x.fillRect(0, 0, W, H); }
}
// ---- 三：夥伴一個一個斜著切進來 ----
const TEAM = [['iron', '阿鐵', 'coach', '#7A3B9A', '#B07CD8', 14], ['bone', '骨頭', 'dig', '#D98A2B', '#FFC861', 10], ['sis', '壯妹', 'pump', '#1F8E7E', '#6FE3C4', -10], ['egg', '蛋堡', 'slow', '#C9483C', '#FF9A80', 10], ['wood', '小木', 'posy', '#D9558A', '#FFB3CC', -10]];
function team(x, W, H, t, u) {
  x.fillStyle = INK; x.fillRect(0, 0, W, H); const tall = H > W, n = 5, L = (tall ? H : W) / n, cut = (tall ? W : H) * .1;
  TEAM.forEach(([id, name, pose, c1, c2, turn], i) => {
    const k = out((t - i * .27) / .24); if (k <= 0) return; const s = (1 - k) * (i % 2 ? 1 : -1) * (tall ? W : H) * 1.1, a = i * L, b = a + L, m = 3.5 * u; x.save(); x.translate(tall ? s : 0, tall ? 0 : s); x.beginPath();
    const p = tall ? [[0, a + (i ? cut / 2 : -cut) + m], [W, a - (i ? cut / 2 : cut) + m], [W, b - (i < 4 ? cut / 2 : -cut) - m], [0, b + (i < 4 ? cut / 2 : cut) - m]] : [[a + (i ? cut / 2 : -cut) + m, 0], [b + (i < 4 ? cut / 2 : cut) - m, 0], [b - (i < 4 ? cut / 2 : -cut) - m, H], [a - (i ? cut / 2 : cut) + m, H]]; p.forEach(([X, Y], j) => x[j ? 'lineTo' : 'moveTo'](X, Y)); x.closePath(); x.clip();
    const g = tall ? x.createLinearGradient(0, a, W, b) : x.createLinearGradient(a, 0, b, H); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(-W, -H, W * 3, H * 3); x.save(); tall ? x.translate(0, a) : x.translate(a, 0); dots(x, 0, 0, tall ? W : L, tall ? L * 1.1 : H, 15 * u, 'rgba(255,255,255,.2)'); x.restore(); if (tall) { x.save(); x.translate(0, a - H * .1); dash(x, W, L * 1.4, t + i, 'rgba(255,255,255,.4)', 12, 4); x.restore(); }
    const side = i % 2 ? -1 : 1, X = tall ? W * (.5 + side * .2) : (a + b) / 2, z = tall ? L * 1.85 : min(H * .8, L * 1.9), Y = tall ? a + L * 1.3 : H * .92, go = 1 + (t - i * .27) * .03; pup(x, id, pose, X, Y, z * go, t * 1.2 + i * .5, turn);
    const q = spring((t - i * .27 - .14) / .26); if (q > 0) shout(x, name, tall ? W * (.5 - side * .24) : (a + b) / 2, tall ? (a + b) / 2 : H * .16, (tall ? L * .34 : L * .28), '#FFFFFF', -.1, max(.01, q), 1); x.restore();
  });
}
// ---- 四：大魔王，衝上去打一拳 ----
function clash(x, W, H, t, u, me, crew) {
  const hit = 1.12, k = out(t / .5), g = x.createRadialGradient(W * .56, H * .4, 0, W * .5, H * .5, H * .8); g.addColorStop(0, '#FF7A5C'); g.addColorStop(.45, '#8E1F4A'); g.addColorStop(1, '#1D0F2E'); x.fillStyle = g; x.fillRect(0, 0, W, H); const land = t > hit, q = t - hit, sh = land ? sin(q * 90) * 16 * u * max(0, 1 - q * 2.6) : sin(t * 34) * 1.6 * u;
  x.save(); x.translate(sh, sh * .6); focus(x, W, H, W * .55, H * .42, t, land ? 'rgba(255,255,255,.9)' : 'rgba(20,8,30,.55)', land ? 90 : 60, land ? .2 : .34);
  const B = min(H * .74, W * 1.5) * (.82 + .18 * k); { const X = W * .58 + (land ? 74 * u * out(q * 3) : 0), Y = H * .74; x.save(); x.translate(X, Y); if (land) x.rotate(.12 * out(q * 4)); cel(x, `boss-${land}`, 0, 0, B, t * 1.4, (p, a, b, s, n) => drawFoe(p, 'boba', a, b, s, { t: n, hurt: land, turn: -14, toon: .05 })); x.restore(); }
  crew.forEach((id, i) => { const p = out((t - .3 - i * .05) / .5); mini(x, id, 'hit', W * (-.2 + p * (.27 + i * .165)), H * .95 - Math.abs(sin(t * 7 + i)) * 26 * u, 150 * u, t + i * .3, 30); });
  const m = seg(t, .42, hit), X = -W * .35 + W * .6 * m ** 1.5, Y = H * (.88 - .2 * sin(m * PI / 2)), S = 380 * u;   // 跳過去、收拳、打出去
  if (m > 0 && !land) for (let i = 3; i >= 0; i--) { x.save(); x.globalAlpha = i ? .24 - i * .05 : 1; x.translate(X - i * 40 * u, Y + i * 16 * u); x.rotate(.3 - m * .12); hero(x, me, 'hero', 0, 0, S, .6, 40); x.restore(); }
  if (land) {
    const e = out(q * 3.4), fx = W * .25 + .37 * S - 14 * u * out(q * 4), fy = Y - .3 * S; glow(x, fx, fy, 230 * u * (1 - q * .5), '#FFF3C0', max(0, 1 - q)); x.save(); x.translate(fx, fy); x.rotate(-.1); x.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = (i % 2 ? 42 : 78 + rnd(i) * 44) * u * e; x.lineTo(cos(a) * r, sin(a) * r); } x.closePath(); x.fillStyle = '#FFE36B'; x.fill(); x.lineWidth = 6 * u; x.strokeStyle = INK; x.lineJoin = 'round'; x.stroke(); x.restore();
    x.save(); x.translate(W * .25 - 14 * u * out(q * 4), Y); cel(x, 'punch', 0, 0, S, 0, (p, a, b, s) => drawDoll(p, { ...me, pose: 'box' }, a, b, s, { t: .6, turn: 60, toon: .045 })); x.restore(); shout(x, '碰！', W * .6, H * .2, 104 * u, '#E2382E', -.12, max(.01, spring(q / .2)));
  }
  x.restore(); if (land && q < .12) { x.fillStyle = `rgba(255,255,255,${1 - q / .12})`; x.fillRect(0, 0, W, H); }
}
// ---- 五：標題，大家一起跳起來 ----
function title(x, W, H, t, u, me, crew, logo) {
  const k = out(t / .5), g = x.createRadialGradient(W / 2, H * .44, 0, W / 2, H * .44, H * .85); g.addColorStop(0, '#FFF3C8'); g.addColorStop(.4, '#FFC04A'); g.addColorStop(1, '#8A3FA8'); x.fillStyle = g; x.fillRect(0, 0, W, H); rays(x, W / 2, H * .44, H * 1.1, 22, t * .22, '#FFFFFF', .7); dots(x, 0, H * .7, W, -H * .7, 18 * u, 'rgba(255,255,255,0)');
  const wide = min(W, H * .62), z = wide / 390, cx = W / 2, base = min(H * .9, H * .5 + 330 * z), hop = (i, s = 5.2) => Math.abs(sin(t * s + i * .7)) * 24 * z; x.fillStyle = 'rgba(70,20,90,.22)'; x.beginPath(); x.ellipse(cx, base + 6 * z, wide * .5, 30 * z, 0, 0, 7); x.fill();
  const row = list => list.forEach(([id, pose, dx, dy, turn], i) => { const p = spring((t - .1 - i * .07 - (dy ? 0 : .3)) / .4); pup(x, id, pose, cx + dx * wide, base - dy * z - hop(i + dy) + (1 - p) * H * .5, 212 * z, t * 1.3 + i * .4, turn, .055); });
  row([['egg', 'five', .02, 176, 0], ['bone', 'yay', -.27, 112, 24], ['wood', 'twirl', .29, 112, -24]]);
  { const p = spring((t - .3) / .4); hero(x, me, 'cheer', cx - 6 * z, base + 4 * z - hop(1, 4.6) + (1 - p) * H * .6, 330 * z, t * 1.2, -8); }
  row([['iron', 'coach', -.35, 0, 18], ['sis', 'pump', .37, 0, -18]]);
  crew.forEach((id, i) => { const p = spring((t - .5 - i * .05) / .35); mini(x, id, 'wave', cx + (i - (crew.length - 1) / 2) * wide * .15, base + 44 * z - hop(i, 7) * .7 + (1 - p) * 200 * z, 106 * z, t + i * .3, -14); });
  for (let i = 0; i < 46; i++) { const p = (t * (.2 + rnd(i) * .16) + rnd(i + 9)) % 1; x.save(); x.translate(rnd(i + 3) * W + sin(t * 2 + i) * 14 * u, H * (p * 1.15 - .08)); x.rotate(t * 4 + i); x.fillStyle = ['#7A3B9A', '#FF6B8B', '#FFFFFF', '#3BA776', '#F6872E'][i % 5]; x.fillRect(-6 * u, -3.4 * u * cos(t * 5 + i), 12 * u, 6.8 * u * cos(t * 5 + i)); x.restore(); }
  const p = spring((t - .55) / .42); if (p > 0) { const w = min(W * .8, H * .5) * p, h = w * 1498 / 5353, y = H * .5 - 250 * z; glow(x, cx, y, w * .62, '#FFFFFF', .9); x.save(); x.translate(cx, y); x.rotate((1 - k) * -.2 - .025); x.fillStyle = '#FFFFFF'; x.strokeStyle = INK; x.lineWidth = 5 * u; x.beginPath(); x.roundRect(-w / 2 - 20 * u, -h / 2 - 17 * u, w + 40 * u, h + 34 * u, 26 * u); x.fill(); x.stroke(); if (logo) x.drawImage(logo, -w / 2, -h / 2, w, h); x.restore(); const s = seg(t, 1, 1.7); if (s > 0 && s < 1) { x.save(); x.beginPath(); x.rect(cx - w / 2 - 20 * u, y - h, w + 40 * u, h * 2); x.clip(); x.translate(cx - w * .7 + w * 1.4 * s, y); x.rotate(.35); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(-16 * u, -h * 1.6, 32 * u, h * 3.2); x.restore(); } for (let i = 0; i < 9; i++) { const q = sin((t * .7 + rnd(i)) % 1 * PI); starry(x, cx + (rnd(i + 2) - .5) * w * 1.25, y + (rnd(i + 6) - .5) * h * 2.4, 17 * u * q, '#FFFFFF', q); } }
  if (t < .22) { x.fillStyle = `rgba(255,255,255,${1 - t / .22})`; x.fillRect(0, 0, W, H); }
}
// t 秒時的那一格。測試和插圖也用這個
export function film(x, W, H, t, { me = { who: 'me', g: BODY, wear: { hat: 'band.0' } }, crew = ['egg', 'boba', 'sushi', 'fruit', 'bento'], logo } = {}) {
  const u = min(W / 390, H / 760); x.save(); if (t < 2.1) dawn(x, W, H, t, u, me); else if (t < 3.15) eyes(x, W, H, t - 2.1, u, me); else if (t < 5.15) team(x, W, H, t - 3.15, u); else if (t < 6.95) clash(x, W, H, t - 5.15, u, me, crew); else title(x, W, H, t - 6.95, u, me, crew, logo); x.restore();
}
// 放映機。kind：哪一段；data：主角是誰、打倒了誰這些；films.js 的每一段都是 { long 幾秒, buzz 什麼時候震一下, draw(畫布, 寬, 高, 秒, data) }
const INTRO = { long: LONG, buzz: [[6.27, [20, 30, 60]]], draw: film };
export default function Film({ kind = 'intro', data = {}, g, more, onClose }) {
  const box = useRef(), ref = useRef(), [bye, setBye] = useState(false), [on, setOn] = useState(sounding()), [mute, setMute] = useState(false), done = useRef(false), hush = useRef(null);
  const end = all => { if (done.current) return; done.current = true; if (kind === 'intro') try { localStorage['gym-intro'] = 1; } catch { /* 存不了就下次再播 */ } hush.current?.(); setBye(true); setTimeout(() => { box.current?.close(); onClose(all === true); }, 380); };
  const flip = () => { const v = !loud(); setSound(v); setOn(v); if (!v) { hush.current?.(); hush.current = null; } };
  useEffect(() => {
    if (!ready()) { onClose(); return; }   // 畫不出立體的裝置就不播
    let raf, from = 0, ok = false, gone = false; const cv = ref.current, x = cv.getContext('2d'), logo = new Image(), still = matchMedia('(prefers-reduced-motion: reduce)').matches; box.current.showModal(); cels.clear(); logo.onload = () => { ok = true; }; logo.src = 'icons/logo.svg';
    const me = { who: 'me', g: { ...BODY, ...(g && Object.fromEntries(Object.entries(g).map(([k, v]) => [k, max(v, .4)]))) }, wear: { hat: 'band.0' } };
    const play = reel => { const left = [...(reel.buzz || [])]; const loop = ms => {
      from ||= ms; const t = still ? reel.long - .5 : (ms - from) / 1e3, D = min(devicePixelRatio, 2), W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
      x.setTransform(D, 0, 0, D, 0, 0); reel.draw(x, W, H, min(t, reel.long + 3), { me, ...data, logo: ok && logo }); document.getElementById('splash')?.classList.add('bye'); if (!still) { if (!hush.current && sounding() && loud()) hush.current = score(kind, t); while (left[0]?.[0] <= t) vibrate(left.shift()[1]); }
      if (still ? ms - from > 2200 : t > reel.long) return end(); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); };
    wake();   // 先把聲音叫醒。從沒碰過畫面的話瀏覽器不准，會等第一次按下去
    kind === 'intro' ? play(INTRO) : Promise.all([import('./films.js'), import('./depot.js').then(d => d.stocked())]).then(async ([m]) => { await m.REELS[kind].ready?.(data); if (!gone) play(m.REELS[kind]); }).catch(end); const t = setInterval(() => setMute(sounding() && !loud()), 600);
    return () => { gone = true; cancelAnimationFrame(raf); clearInterval(t); hush.current?.(); };
  }, []);
  return html`<dialog ref=${box} class=${`intro ${bye ? 'bye' : ''}`} aria-label="動畫" onCancel=${e => { e.preventDefault(); end(); }}><canvas ref=${ref} aria-hidden="true"></canvas><div class="row"><button class="btn alt" aria-label=${on && !mute ? '關掉聲音' : '打開聲音'} onClick=${() => (mute ? setMute(false) : flip())}><${Icon} n=${on && !mute ? 'sound' : 'mute'} size=${19} />${mute ? '點一下有聲音' : ''}</button><button class="btn alt" onClick=${() => end()}>跳過</button>${more && html`<button class="btn alt" onClick=${() => end(true)}>全部跳過</button>`}</div></dialog>`;
}
