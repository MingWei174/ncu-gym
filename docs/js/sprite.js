// 像素繪圖：角色、健身房場景、魔王。全部用程式畫，沒有圖檔。

const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// ---------- 小畫布：每一格記「顏色」和「屬於哪個部位」，最後統一加陰影和描邊 ----------
export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.c = new Array(w * h); this.p = new Uint8Array(w * h); this.part = 0; }
  set(x, y, col) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.c[y * this.w + x] = col; this.p[y * this.w + x] = this.part;
  }
  shape(x0, y0, x1, y1, inside, col) {
    this.part++;
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) if (inside(x + .5, y + .5)) this.set(x, y, col);
  }
  ell(cx, cy, rx, ry, col) { this.shape(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, col); }
  // 一端粗一端細的膠囊形，拿來畫手腳
  limb(x0, y0, r0, x1, y1, r1, col) {
    const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1, R = Math.max(r0, r1);
    this.shape(Math.min(x0, x1) - R, Math.min(y0, y1) - R, Math.max(x0, x1) + R, Math.max(y0, y1) + R, (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L));
      return Math.hypot(x - x0 - t * dx, y - y0 - t * dy) <= r0 + (r1 - r0) * t;
    }, col);
  }
  rect(x, y, w, h, col) { this.part++; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, col); }
  dots(list, col) { for (const [x, y] of list) { const i = (y | 0) * this.w + (x | 0); if (this.c[i]) this.c[i] = col; } }
  paint(ctx, ox, oy, line) {
    const { w, h, c, p } = this, img = ctx.getImageData(ox, oy, w, h), d = img.data;
    const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : c[y * w + x] ? p[y * w + x] : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; let col = c[i];
      if (col) {
        const me = p[i], up = at(x, y - 1), dn = at(x, y + 1), rt = at(x + 1, y);
        if (up !== me && up < me) col = mix(col, [255, 255, 255], .28);
        else if ((dn !== me && dn < me) || (rt !== me && rt < me)) col = mix(col, line, .32);
      } else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) col = line;
      else continue;
      d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, ox, oy);
  }
}

const C = Object.fromEntries(Object.entries({
  fur: '#B8713A', furD: '#8E4F25', cream: '#F3DDB8', ink: '#2A2140', white: '#FFFFFF', blush: '#E58F6B',
  beam: '#7A3B9A', beamD: '#5A2875', wall: '#E9E4F1', wallD: '#D5CDE3', floor: '#6C97BA', floorL: '#83ABCB', floorD: '#5A84A6',
  red: '#D4402F', blue: '#2D6CC0', yellow: '#E8B21E', green: '#2F9455', steel: '#9AA0B2', steelD: '#5E6377', black: '#35304A',
}).map(([k, v]) => [k, rgb(v)]));

export const HERO = { w: 84, h: 74 };

// g：各部位 0~1 的成長程度；gear：已解鎖的裝備；t：秒。回傳兩層：後面（披風、尾巴）和身體
export function hero(g, gear = [], t = 0) {
  const B = new Pix(HERO.w, HERO.h), P = new Pix(HERO.w, HERO.h), X = 36;
  const b = Math.sin(t * 2.6) > 0 ? 1 : 0;             // 呼吸
  const sw = Math.round(Math.sin(t * 1.3) * 1.5);      // 尾巴晃動
  const lat = 10 + 5 * g.back, sx = lat + 2 + 1.5 * g.shoulder, sy = 34 - b;
  const arm = 3 + 2.4 * g.arms, el = sx + 8 + 2 * g.arms;

  const tail = [[48, 59, 6], [57, 57, 8], [65, 50, 9.5], [68 + sw, 39, 10.5], [66 + sw * 1.5, 27, 10], [60 + sw * 2, 17, 8], [54 + sw * 2, 13, 5]];
  for (const [x, y, r] of tail) { B.part = 0; B.ell(x, y, r, r, C.furD); }
  for (let i = 1; i < 5; i++) { B.part = 1; const [x, y, r] = tail[i], [u, v, q] = tail[i + 1]; B.limb(x, y, r * .42, u, v, q * .42, C.fur); }
  if (gear.includes('cape')) B.shape(X - 22, 32, X + 22, 69, (x, y) => Math.abs(x - X) < 12 + (y - 32) * .26 + Math.sin(t * 2 + y / 6) * .8, C.red);
  // 腿
  const th = 4.4 + 3 * g.legs, cf = 3.2 + 1.8 * g.legs, hip = 5 + 2.2 * g.legs, foot = 8 + 3.4 * g.legs;
  for (const s of [-1, 1]) {
    P.limb(X + s * hip, 55, th, X + s * foot, 62, cf + .6, C.fur);
    P.limb(X + s * foot, 62, cf + .4, X + s * foot, 67, cf - .6, C.fur);
    P.ell(X + s * (foot + 1), 70, 5, 2.6, C.furD);
  }
  // 身體：背越寬越像倒三角
  P.limb(X, 40 - b, lat, X, 52, 7.6 + g.core, C.fur);
  P.ell(X, 47, 5.6 + 1.2 * g.core, 9, C.cream);
  // 短褲
  P.limb(X - 4, 54, 4.6 + g.legs, X + 4, 54, 4.6 + g.legs, C.beam);
  for (const s of [-1, 1]) P.limb(X + s * hip, 55, th + .5, X + s * (hip + 1.4), 58, th + .3, C.beam);
  P.dots([54, 55, 56, 57, 58, 59, 60, 61, 62].map(y => [X, y]), C.beamD);
  if (gear.includes('belt')) { P.rect(X - 9, 48, 18, 4, C.black); P.rect(X - 2, 48, 4, 4, C.yellow); }
  // 胸
  const cw = 3.6 + 3 * g.chest, ch = 2.6 + 2.4 * g.chest;
  for (const s of [-1, 1]) P.ell(X + s * (cw * .92), 38 - b, cw, ch, mix(C.fur, C.cream, .45));
  // 腹肌線條
  if (g.core > .15 && !gear.includes('belt')) {
    const ab = mix(C.cream, C.furD, .45), n = g.core > .55 ? 3 : 2;
    for (let i = 0; i < n; i++) P.dots([-3, -2, 2, 3].map(x => [X + x, 45 + i * 3]), ab);
    P.dots(Array.from({ length: n * 3 }, (_, i) => [X, 43 + i]), ab);
  }
  // 手臂：秀二頭肌
  for (const s of [-1, 1]) {
    P.limb(X + s * sx, sy, arm + .4, X + s * el, sy + 1, arm, C.fur);
    P.ell(X + s * (sx + el) / 2, sy - 1.2 - 1.6 * g.arms - b * .5, 3 + 2.2 * g.arms, 1.6 + 3 * g.arms, C.fur);
    P.limb(X + s * el, sy + 1, arm * .85, X + s * (el + 1), sy - 9, arm * .72, C.fur);
    if (gear.includes('wrist')) P.rect(X + s * (el + 1) - 2, sy - 9, 5, 3, C.yellow);
    P.ell(X + s * (el + .6), sy - 12, 3.4, 3.2, C.fur);
    P.ell(X + s * sx, sy - .5, 3.6 + 2.8 * g.shoulder, 3.4 + 2.4 * g.shoulder, C.fur);
  }
  // 頭：圓耳朵加一撮毛、鼓臉頰、門牙
  const hy = 20 - b;
  for (const s of [-1, 1]) {
    P.limb(X + s * 9, hy - 10, 1.4, X + s * 11.5, hy - 17, .7, C.furD);
    P.ell(X + s * 8.6, hy - 8.6, 4.4, 5.2, C.fur); P.ell(X + s * 8.6, hy - 8, 2, 3, C.blush);
  }
  P.ell(X, hy, 13, 10, C.fur);
  P.part++; const f = P.part, full = g.cheek || 0;   // 今天蛋白質吃得越夠，腮幫子越鼓
  for (const s of [-1, 1]) { P.part = f; P.ell(X + s * (5.4 + 2.6 * full), hy + 4.2 + .8 * full, 6.6 + 1.6 * full, 5.2 + 1.8 * full, C.cream); }
  if (gear.includes('band')) { P.shape(X - 13, hy - 8, X + 13, hy - 4, (x, y) => ((x - X) / 13) ** 2 + ((y - hy) / 10) ** 2 <= 1 && y > hy - 7.4 && y < hy - 3.6, C.red); P.rect(X + 11, hy - 6, 3, 2, C.red); P.rect(X + 13, hy - 5, 2, 4, C.red); }
  const blink = t % 3.4 > 3.25;
  for (const s of [-1, 1]) {
    const x = X + s * 6 - (s > 0 ? 1 : 0);
    if (blink) P.dots([[x - 1, hy + 1], [x, hy + 1], [x + 1, hy + 1]], C.ink);
    else { P.dots([[x, hy - 2], [x, hy + 2], ...[-1, 0, 1].flatMap(j => [-1, 0, 1].map(i => [x + i, hy + j]))], C.ink); P.dots([[x - 1, hy - 1], [x, hy - 1], [x - 1, hy]], C.white); }
    P.dots([0, 1].map(i => [X + s * (9 + i) - (s > 0 ? 1 : 0), hy + 4]), C.blush);
  }
  P.dots([[X - 1, hy + 2], [X, hy + 2], [X - 2, hy + 2], [X + 1, hy + 2], [X, hy + 3], [X - 1, hy + 3]], C.ink);
  P.dots([[X - 3, hy + 5], [X - 2, hy + 6], [X - 1, hy + 5], [X, hy + 5], [X + 1, hy + 6], [X + 2, hy + 5]], C.furD);
  P.dots([[X - 1, hy + 6], [X, hy + 6], [X - 1, hy + 7], [X, hy + 7]], C.white);
  return [B, P];
}
export const drawHero = (ctx, x, y, g, gear, t) => hero(g, gear, t).forEach(l => l.paint(ctx, x, y, C.ink));

// ---------- 背景人潮：一隻小松鼠 = 重訓室裡的一個人 ----------
const MINI = ['.f..f....', '.ffff.tt.', 'fEffEfttt', 'fffffftft', '.ffff.tft', 'fssssf.tt', 'fssssf.t.', '.ssss.t..', '.p..p....', '.f..f....'];
const FUR = ['#B8713A', '#9A6236', '#7D7A86', '#C98B52', '#6E4A33'].map(rgb), SHIRT = ['#D4402F', '#2D6CC0', '#E8B21E', '#2F9455', '#FFFFFF', '#7A3B9A', '#35304A'].map(rgb);
const css = c => `rgb(${c})`;
const rand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const minis = {};   // 每隻只畫一次，之後直接貼圖
function mini(ctx, x, y, n, t) {
  const hop = Math.sin(t * (3 + rand(n + 3) * 3) + n) > .55 ? 1 : 0;
  ctx.drawImage(minis[n * 2 + hop] ||= drawMini(n, hop), x, y - 1);
}
function drawMini(n, hop) {
  const cv = Object.assign(document.createElement('canvas'), { width: 9, height: 12 }), ctx = cv.getContext('2d'), flip = rand(n + 9) > .5;
  const fur = FUR[Math.floor(rand(n) * FUR.length)], pal = { f: fur, t: mix(fur, C.ink, .3), s: SHIRT[Math.floor(rand(n + 50) * SHIRT.length)], p: C.black, E: C.ink };
  ctx.fillStyle = 'rgba(42,33,64,.25)'; ctx.fillRect(0, 11, 7, 1);
  MINI.forEach((row, j) => [...row].forEach((k, i) => { if (k !== '.') { ctx.fillStyle = css(pal[k]); ctx.fillRect(flip ? 8 - i : i, 1 + j - (j < 8 ? hop : 0), 1, 1); } }));
  return cv;
}

const SKY = [[0, '#1D1A3A'], [5.5, '#3B3566'], [6.5, '#F2B48C'], [8, '#A9D8F0'], [16, '#A9D8F0'], [17.2, '#F0A878'], [18, '#5B4A86'], [19, '#26224A'], [24, '#1D1A3A']];
const sky = h => { const i = SKY.findIndex(s => s[0] > h), [a, x] = SKY[i - 1], [b, y] = SKY[i]; return mix(rgb(x), rgb(y), (h - a) / (b - a)); };

// 房間不會動的部分只畫一次：牆、紫色橫樑、窗、地墊、器材剪影
export function room(w, h, hour, open = true) {
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = cv.getContext('2d');
  const R = (c, a, b, d, e) => { x.fillStyle = css(open ? c : mix(c, C.ink, .55)); x.fillRect(a, b, d, e); };
  const base = 46;
  R(C.wall, 0, 0, w, base);
  const s = sky(hour), n = Math.max(3, Math.round(w / 44)), gap = w / n;
  for (let i = 0; i < n; i++) {
    const a = Math.round(i * gap + 5), ww = Math.round(gap - 10);
    x.fillStyle = css(s); x.fillRect(a, 14, ww, 22);
    if (hour > 18.5 || hour < 5.5) for (let k = 0; k < 4; k++) { x.fillStyle = '#fff'; x.fillRect(a + Math.floor(rand(i * 7 + k) * ww), 15 + Math.floor(rand(i * 5 + k + 90) * 14), 1, 1); }
    for (let k = 0; k < ww; k++) { const t = 30 - Math.round(3 * Math.abs(Math.sin((a + k) * .23)) + 2 * rand(a + k)); x.fillStyle = css(mix(C.green, C.ink, hour > 17.8 || hour < 6 ? .65 : .25)); x.fillRect(a + k, t, 1, 36 - t); }
    R(C.white, a - 1, 13, ww + 2, 1); R(C.white, a - 1, 36, ww + 2, 1); R(C.white, a - 1, 13, 1, 24); R(C.white, a + ww, 13, 1, 24); R(C.white, a + (ww >> 1), 13, 1, 24);
  }
  for (let i = 0; i <= n; i++) { R(C.beam, Math.round(i * gap) - 3, 8, 5, base - 8); R(C.beamD, Math.round(i * gap) + 2, 8, 1, base - 8); }
  R(C.beam, 0, 0, w, 6); R(C.beamD, 0, 6, w, 2); R(C.wallD, 0, 8, w, 1);
  R(C.floor, 0, base, w, h - base); R(C.floorD, 0, base, w, 1);
  for (let i = 0; i < w * (h - base) / 14; i++) R(rand(i) > .5 ? C.floorL : C.floorD, Math.floor(rand(i + .3) * w), base + 2 + Math.floor(rand(i + .7) * (h - base - 2)), 1, 1);
  // 深蹲架、啞鈴架
  const rx = Math.round(w * .06);
  for (const k of [0, 20]) R(C.steelD, rx + k, 20, 2, 30);
  R(C.steelD, rx, 20, 22, 2); R(C.steel, rx - 6, 31, 34, 1);
  for (const [k, c, hh] of [[-6, C.red, 11], [-4, C.blue, 9], [26, C.red, 11], [24, C.blue, 9]]) R(c, rx + k, 31 - (hh >> 1), 2, hh);
  const dx = Math.round(w * .72);
  R(C.steelD, dx, 37, 34, 2); R(C.steelD, dx, 44, 34, 2); R(C.steelD, dx, 37, 1, 13); R(C.steelD, dx + 33, 37, 1, 13);
  for (let k = 0; k < 5; k++) for (const yy of [34, 41]) { R(C.black, dx + 2 + k * 6, yy, 2, 3); R(C.steel, dx + 4 + k * 6, yy + 1, 1, 1); R(C.black, dx + 5 + k * 6, yy, 2, 3); }
  return cv;
}
// people：現在幾個人（null = 沒資料）
export function scene(ctx, bg, w, h, people, me, t) {
  ctx.drawImage(bg, 0, 0);
  const n = Math.min(people || 0, 90), per = Math.floor((w - 4) / 10), rows = Math.max(1, Math.ceil(n / per)), step = Math.min(8, 26 / rows);
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / per), inRow = Math.min(per, n - r * per), slot = (w - 6) / inRow;
    mini(ctx, Math.round(3 + (i % per + .5) * slot - 4 + (rand(i + 7) - .5) * Math.max(0, slot - 9)), Math.round(44 + r * step + rand(i + 2) * 2), i, t);
  }
  ctx.fillStyle = 'rgba(42,33,64,.28)'; ctx.beginPath(); ctx.ellipse(me.x + 37, h - 5, 24, 4, 0, 0, 7); ctx.fill();
  drawHero(ctx, me.x, h - HERO.h - 2, me.g, me.gear, t);
}

// ---------- 每週魔王：四種懶惰的藉口 ----------
export const BOSSES = ['懶骨頭', '賴床精', '藉口怪', '手機黏黏怪'];
export const BOSS = { w: 56, h: 52 };
export function drawBoss(ctx, x, y, kind, t, hurt = false) {
  const P = new Pix(BOSS.w, BOSS.h), X = 28, b = Math.sin(t * 2.2) > 0 ? 1 : 0;
  const body = [['#3FA39A', '#2B7D77'], ['#6D8FD1', '#4B6BB0'], ['#F0EDF7', '#C9C1DB'], ['#4A4663', '#2F2B45']][kind].map(rgb);
  const eye = (ex, ey, r = 3) => { P.ell(ex, ey, r, r + .6, C.white); P.dots([[ex, ey], [ex - 1, ey], [ex, ey + 1], [ex - 1, ey + 1]], C.ink); P.rect(ex - r - 1, ey - r - 1, r * 2 + 2, 2, body[1]); };
  if (kind === 0) {   // 懶骨頭沙發：一坨軟軟的布袋，有車縫線和提把
    P.shape(3, 8, 53, 50, (a, c) => { const k = (c - 9 - b) / (40 - b); return k > 0 && k < 1 && Math.abs(a - X - (1 - k) * 5) < 9 + 15 * Math.sqrt(k) - Math.max(0, k - .86) * 28; }, body[0]);
    for (const s of [-1, 1]) P.dots(Array.from({ length: 30 }, (_, i) => [X + 5 * (1 - i / 34) + s * (3 + i * .42), 13 + b + i]).filter((_, i) => i % 4 < 3), body[1]);
    P.rect(X + 1, 7 + b, 8, 3, body[1]); eye(X - 5, 27 + b); eye(X + 7, 27 + b);
  }
  if (kind === 1) { P.limb(X - 12, 20 + b, 9, X + 12, 20 + b, 9, C.white); P.limb(X - 15, 37, 11, X + 15, 37, 11, body[0]); P.rect(X - 24, 28, 49, 4, body[1]); eye(X - 6, 20 + b); eye(X + 6, 20 + b); P.dots([[44, 6], [45, 6], [46, 6], [45, 7], [44, 8], [45, 8], [46, 8]].map(([a, c]) => [a, c + b]), C.ink); }
  if (kind === 2) { P.shape(4, 34, 24, 50, (a, c) => a > 10 && a < 24 - (c - 34) * .75, body[0]); P.limb(X - 13, 23 + b, 13, X + 13, 23 + b, 13, body[0]); eye(X - 8, 20 + b); eye(X + 8, 20 + b); P.rect(X - 6, 28 + b, 13, 2, body[1]); }
  if (kind === 3) { P.rect(X - 13, 6 + b, 27, 42 - b, body[0]); P.rect(X - 10, 10 + b, 21, 30, rgb('#8FD0E8')); eye(X - 5, 21 + b); eye(X + 6, 21 + b); P.ell(X, 44, 2, 2, body[1]); for (const s of [-1, 1]) P.limb(X + s * 14, 36, 3, X + s * 22, 46 - b * 2, 4, rgb('#5DBB7A')); }
  const my = [34, 27, 28, 30][kind] + b;
  if (kind !== 2) P.dots(hurt ? [[X - 2, my], [X - 1, my - 1], [X, my - 1], [X + 1, my]] : [[X - 3, my], [X - 2, my + 1], [X - 1, my + 1], [X, my + 1], [X + 1, my + 1], [X + 2, my]], C.ink);
  if (hurt) P.c = P.c.map(c => c && mix(c, C.white, .55));
  P.paint(ctx, x, y, C.ink);
}
export { C };
