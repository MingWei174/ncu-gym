// 背景「畢業那天」：畢聯會扭蛋的特別獎。圖是使用者給的畢業素描，拆成線稿、水彩底色、字、五個人、帽子
// 一圈 28 秒：鉛筆畫出校門 → 夕陽暈開、金色的字寫上去 → 鏡頭走到紀念碑 → 帽子全部丟上天 → 五個人看著天空 → 天黑放天燈和煙火 → 變成一張拍立得
import { glow, hump, rays, rgba, rnd, starry, TAU } from './fx.js';
import { bloom, ink, leafy, on, paper, PAPER, pencil, soft, tinted } from './sketch.js';

const W = 460, H = 260, { sin, cos, min, max, PI, floor, abs } = Math, GOLD = '#FFD75E', FLAME = ['#F4553A', '#FF7A3C', '#FFA24A', '#E0342E'];
const IM = {}, NAMES = ['a', 'a2', 'at', 'b', 'b2', 'bt', 'p', 'cap'];
const ready = () => { if (IM.wa) return true; let ok = true; for (const n of NAMES) { IM[n] ||= Object.assign(new Image(), { src: `art/gr-${n}.webp` }); ok &&= IM[n].complete && IM[n].naturalWidth > 0; } if (ok) { IM.ga = tinted(IM.at, GOLD); IM.gb = tinted(IM.bt, GOLD); IM.wb = tinted(IM.bt, '#3A2A5E'); IM.dim = tinted(IM.p, '#1C2466'); IM.wa = tinted(IM.at, '#3A2A5E'); } return ok; };
const cap = (x, i, X, Y, s, q, a = 1) => { if (a <= 0) return; x.save(); x.globalAlpha *= a; x.translate(X, Y); x.rotate(q); x.drawImage(IM.cap, (i % 6) * 128, 0, 128, 128, -s / 2, -s / 2, s, s); x.restore(); };
// 金色的字：從左寫到右，寫到的地方冒星星
const write = (x, im, dark, X, Y, w, h, k, t) => { if (k <= 0) return; const e = X - 14 + (w + 34) * k; x.save(); x.beginPath(); x.moveTo(X - 20, Y - 9); x.lineTo(e + 14, Y - 9); x.lineTo(e - 14, Y + h + 9); x.lineTo(X - 20, Y + h + 9); x.clip(); x.globalAlpha = .55; x.drawImage(dark, X + 1.2, Y + 1.6, w, h); x.globalAlpha = 1; x.shadowColor = 'rgba(255,196,70,.9)'; x.shadowBlur = 9 + 3 * sin(t * 2.4); x.drawImage(im, X, Y, w, h); x.restore(); if (k < 1) for (let i = 0; i < 5; i++) starry(x, e + (rnd(i + floor(t * 9)) - .5) * 20, Y + h * rnd(i * 3 + floor(t * 9)), 6 * rnd(i + 4), '#FFF6D0', .95); };
const lantern = (x, X, Y, s, a) => { glow(x, X, Y, 30 * s, '#FFB84A', .7 * a); x.save(); x.globalAlpha *= a; const g = x.createLinearGradient(0, Y - 9 * s, 0, Y + 9 * s); g.addColorStop(0, '#FF8A3C'); g.addColorStop(1, '#FFE9A0'); x.fillStyle = g; x.beginPath(); x.moveTo(X - 5.4 * s, Y + 8 * s); x.quadraticCurveTo(X - 9 * s, Y - 4 * s, X - 4 * s, Y - 9 * s); x.lineTo(X + 4 * s, Y - 9 * s); x.quadraticCurveTo(X + 9 * s, Y - 4 * s, X + 5.4 * s, Y + 8 * s); x.fill(); x.fillStyle = '#FFFBE0'; x.fillRect(X - 2 * s, Y + 7 * s, 4 * s, 2 * s); x.restore(); };

// 第一張：校門走到紀念碑。z 是走多遠
function first(x, t, p) {
  const z = soft(on(p, 6.2, 11.6)), c = soft(on(p, 3.5, 6)), s = .548 + .03 * z, a = -8 - (1536 * s - W - 22) * z * .93, b = -8 - 8 * z, w = 1536 * s, h = 503 * s; let tip; paper(x); x.save();
  if (p < 3.6) { const n = 10, k = p / 3.6 * n, r = floor(k), f = k - r, L = i => -50 + i * (W + 100) / n, T = r % 2 ? 1 - f : f, wob = sin(t * 38) * 5; x.beginPath(); x.rect(-60, -10, L(r) + 60, H + 20); x.rect(L(r) - 1, r % 2 ? T * H : -10, L(1) - L(0) + 1 + wob, r % 2 ? H - T * H + 10 : T * H + 10); x.clip(); tip = [L(r) + (L(1) - L(0)) * (.5 + .45 * sin(t * 26)), T * H]; }
  if (c) { x.save(); if (c < 1) bloom(x, c); x.drawImage(IM.a2, a, b, w, h); x.restore(); const X = a + 985 * s, Y = b + 372 * s; glow(x, X, Y, 150, '#FFB46A', .75 * c); glow(x, X, Y, 60, '#FFF3C4', .9 * c); rays(x, X, Y, 330, 15, t * .05, '#FFE9B8', .3 * c); }
  ink(x, IM.a, a, b, w, h, 1 - .34 * c); x.restore();
  write(x, IM.ga, IM.wa, a + 126 * s, b + 24 * s, 354 * s, 184 * s, soft(on(p, 4.4, 7)), t);
  if (c) { for (let i = 0; i < 5; i++) { const k = (t * .05 + i * .23) % 1.2, X = W + 40 - k * (W + 90), Y = 44 + i * 13 + sin(t * 1.4 + i) * 5, f = sin(t * 7 + i * 2) * 3.4; x.strokeStyle = `rgba(60,44,90,${.7 * c})`; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X - 6, Y - f); x.quadraticCurveTo(X - 2, Y - 2, X, Y); x.quadraticCurveTo(X + 2, Y - 2, X + 6, Y - f); x.stroke(); } leafy(x, t, 20, FLAME, on(c, .5, 1)); }
  // 原本畫在天上的三頂帽子：上色以後真的飛起來
  [[118, 74, 62, 0], [610, 156, 74, 1], [933, 221, 48, 2], [1290, 120, 58, 3], [360, 250, 44, 4]].forEach(([u, v, d, i]) => { const f = on(p, 2 + i * .2, 2.6 + i * .2); cap(x, i, a + u * s + 12 * sin(t * .9 + i * 2) * c, b + v * s + 9 * sin(t * 1.3 + i) * c, d * (1 + .06 * sin(t + i)), .16 * sin(t * 1.1 + i * 2) * c, i < 3 ? f : f * c); });
  if (tip) pencil(x, ...tip, -.75 + .12 * sin(t * 30));
}
// 第二張：五個人抬頭看。人單獨一層，天燈和煙火在他們後面
function second(x, t, p, pad) {
  const e = soft(on(p, 12.4, 23)), s = .515 + .05 * e, X0 = 344 - 8 * e, a = min(0, X0 - 893 * s), b = H - 512 * s + 1, w = 1536 * s, h = 512 * s, at = (u, v) => [a + u * s, b + (v - 512) * s], n = soft(on(p, 18.4, 20.4)), rose = hump(on(p, 16.6, 20.6));
  x.drawImage(IM.b2, a, b, w, h); { const [X, Y] = at(300, 560); glow(x, X, Y, 210, '#FFF0C0', .8 * (1 - n)); rays(x, X, Y, 480, 18, t * .045, '#FFF6D8', .34 * (1 - n)); } ink(x, IM.b, a, b, w, h, .72);
  x.globalCompositeOperation = 'multiply'; if (rose) { x.fillStyle = `rgba(255,150,130,${.55 * rose})`; x.fillRect(0, 0, W, H); } if (n) { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(38,32,118,${.92 * n})`); g.addColorStop(1, `rgba(92,84,184,${.8 * n})`); x.fillStyle = g; x.fillRect(0, 0, W, H); } x.globalCompositeOperation = 'source-over';
  if (n) {
    for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${n * (.3 + .7 * abs(sin(t * (1 + rnd(i)) + i)))})`; x.fillRect(rnd(i) * W, rnd(i + 60) * 150, 1.5, 1.5); }
    for (let i = 0; i < 110; i++) { const [R, q, k] = i < 34 ? [656, 875, 8] : [1090, 910, 20], j = i < 34 ? i : i - 34, [u, v] = at(R + (j % k) * (i < 34 ? 14 : 16.4), q + floor(j / k) * 22); if (rnd(i + floor(t * .4 + rnd(i))) > .3) { x.fillStyle = `rgba(255,222,130,${n * .9})`; x.fillRect(u, v, 6 * s, 9 * s); } }
    if (p > 20) for (let i = 0; i < 4; i++) { const f = t * .5 + i / 4, k = f % 1, m = i + floor(f) * 4, X = 30 + rnd(m) * 400, Y = 24 + rnd(m + 3) * 76, r = 60 * (1 - (1 - k) ** 3), c = ['#FFD36B', '#FF7A9E', '#8FE3FF', '#C9A0FF', '#9BF0A8'][floor(rnd(m + 7) * 5)], A = on(p, 20, 20.6); if (k < .16) glow(x, X, Y, 90, c, (1 - k / .16) * .7 * A); for (let j = 0; j < 26; j++) { const q = j / 26 * TAU + m, d = r * (j % 2 ? 1 : .62), U = X + cos(q) * d, V = Y + sin(q) * d + 26 * k * k; x.strokeStyle = rgba(j % 2 ? c : '#FFFFFF', (1 - k) * A); x.lineWidth = 2.2 * (1 - k) + .3; x.beginPath(); x.moveTo(U, V); x.lineTo(U - cos(q) * 9 * (1 - k), V - sin(q) * 9 * (1 - k)); x.stroke(); } }
    for (let i = 0; i < 15; i++) { const k = (t * .06 * (.7 + rnd(i) * .6) + rnd(i + 5)) % 1; lantern(x, rnd(i + 9) * W + 12 * sin(t * .7 + i), H * (.92 - k * 1.05), .55 + rnd(i + 2) * .75, n * min(1, k * 7) * min(1, (1 - k) * 5)); }
    glow(x, ...at(893, 1000), 190, '#FFC47A', .4 * n);
  }
  { const [u, v] = at(680, 696), d = 430 * s, g = 328 * s; x.drawImage(IM.p, u, v, d, g); if (n) { x.save(); x.globalAlpha = .52 * n; x.drawImage(IM.dim, u, v, d, g); x.restore(); } }
  write(x, IM.gb, IM.wb, pad + 16, 118, 138, 91, soft(on(p, 14, 16.2)), t);   // 寫在左邊的天空，不壓到碑和人
  if (n < 1) leafy(x, t, 24, FLAME, 1 - n * .8); if (p > 13.2) for (let i = 0; i < 9; i++) { const k = ((p - 13.2) * (.2 + rnd(i) * .1) + rnd(i + 2) * .5) % 1.15, X = 40 + rnd(i + 6) * 400 + sin(t + i) * 14, Y = 210 - 260 * k + 40 * k * k; cap(x, i, X, Y, 20 + rnd(i) * 26, t * (.5 + rnd(i)) * (i % 2 ? 1 : -1) + i, min(1, k * 6) * (1 - .35 * n)); }
}
export function gradSketch(x, t, pad = 0) {
  if (!ready()) { paper(x); return pencil(x, 200 + 60 * sin(t * 2), 130 + 26 * sin(t * 5), -.75); }
  const p = (t + 8) % 28, fly = on(p, 11.2, 13.4);
  if (p < 12.3) first(x, t, p); else if (p < 24.4) second(x, t, p, pad);
  else {   // 縮成一張拍立得，貼在紙上
    const k = soft(on(p, 24.4, 25.8)), out = soft(on(p, 27.3, 28)), s = 1 - .46 * k; paper(x); x.save(); x.globalAlpha = 1 - out; x.translate(W / 2 - 4 * k, H / 2 - 12 * k); x.rotate(-.05 * k); x.scale(s, s); x.shadowColor = 'rgba(60,40,70,.45)'; x.shadowBlur = 16 * k; x.shadowOffsetY = 6 * k; x.fillStyle = '#FFFFFF'; if (k) x.fillRect(-W / 2 - 16, -H / 2 - 16, W + 32, H + 92); x.shadowColor = 'transparent'; x.beginPath(); x.rect(-W / 2, -H / 2, W, H); x.clip(); x.translate(-W / 2, -H / 2); second(x, t, 24.4); x.restore();
    x.save(); x.globalAlpha = on(p, 25.4, 26.2) * (1 - out); x.translate(W / 2 - 4, H / 2 - 12); x.rotate(-.05); x.fillStyle = '#4A3A6E'; x.font = '700 17px GoRound, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('國立中央大學　畢業快樂', 0, 96); x.fillStyle = 'rgba(255,214,120,.8)'; x.translate(-104, -70); x.rotate(-.6); x.fillRect(-26, -7, 52, 14); x.restore(); leafy(x, t, 8, FLAME, k * (1 - out));
  }
  if (fly > 0 && fly < 1) { const f = hump(on(p, 11.9, 12.7)); for (let i = 0; i < 46; i++) { const d = rnd(i) * .35, k = (fly - d) / .62; if (k <= 0 || k >= 1) continue; const z = 34 + rnd(i + 3) * 96; cap(x, i, rnd(i + 11) * W * 1.1 - 20, H + 60 - (H + 150) * k * (1.05 + .3 * rnd(i + 8)), z, (rnd(i + 5) - .5) * 3 + t * (rnd(i) > .5 ? 2 : -2), 1); } if (f) { x.fillStyle = `rgba(255,250,236,${f * .92})`; x.fillRect(0, 0, W, H); } }
}
