// 角色和魔王：全部用程式畫，沒有圖檔。單位是「格」，畫多大都清楚。

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// ---------- 小畫布：先記下每個形狀屬於哪個部位，最後一起畫，部位之間才有清楚的邊 ----------
export class Pix {
  constructor() { this.part = 0; this.list = []; }
  add(path, col, line = 0) { this.list.push({ path, col, line, part: ++this.part }); }
  ell(x, y, rx, ry, col, turn = 0) { const p = new Path2D(); p.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), turn, 0, 7); this.add(p, col); }
  // 一端粗一端細的膠囊形，拿來畫手腳
  limb(x0, y0, r0, x1, y1, r1, col) {
    const d = Math.hypot(x1 - x0, y1 - y0);
    if (d <= Math.abs(r0 - r1)) return r0 > r1 ? this.ell(x0, y0, r0, r0, col) : this.ell(x1, y1, r1, r1, col);
    const p = new Path2D(), a = Math.atan2(y1 - y0, x1 - x0), k = Math.acos((r0 - r1) / d);
    p.arc(x0, y0, r0, a + k, a - k + 2 * Math.PI); p.arc(x1, y1, r1, a - k, a + k); p.closePath(); this.add(p, col);
  }
  rect(x, y, w, h, col, r = Math.min(w, h) * .3) { const p = new Path2D(); p.roundRect(x, y, w, h, r); this.add(p, col); }
  svg(d, col) { this.add(new Path2D(d), col); }
  line(d, w, col) { this.add(new Path2D(d), col, w); }          // 線條：嘴巴、肌肉線
  spot(x, y, r, col) { this.ell(x, y, r, r, col); this.list.at(-1).bare = 1; }   // 小點：不描邊
  eye(x, y, r = 1.7) { this.ell(x, y, r, r * 1.24, C.ink); this.list.at(-1).bare = 1; this.spot(x - r * .3, y - r * .45, r * .42, C.white); }
  paint(ctx, ox, oy) {
    const css = c => `rgb(${c})`, { list } = this;
    ctx.save(); ctx.translate(ox, oy); ctx.lineJoin = ctx.lineCap = 'round';
    for (let i = 0, j; i < list.length; i = j) {
      for (j = i; j < list.length && list[j].part === list[i].part; j++);
      const same = list.slice(i, j);
      for (const s of same) if (!s.line && !s.bare) { ctx.strokeStyle = css(mix(s.col, C.ink, .36)); ctx.lineWidth = 1.1; ctx.stroke(s.path); }
      for (const s of same) { if (s.line) { ctx.strokeStyle = css(s.col); ctx.lineWidth = s.line; ctx.stroke(s.path); } else { ctx.fillStyle = css(s.col); ctx.fill(s.path); } }
    }
    ctx.restore();
  }
}

export const C = Object.fromEntries(Object.entries({
  fur: '#C07A40', furD: '#8E5228', cream: '#FAE6C8', ink: '#2A2140', white: '#FFFFFF', blush: '#F0A287', pink: '#EBA48C',
  beam: '#7A3B9A', beamD: '#5A2875', wall: '#E9E4F1', wallD: '#D5CDE3', floor: '#6C97BA', floorL: '#83ABCB', floorD: '#5A84A6',
  red: '#E2574C', blue: '#2D6CC0', yellow: '#F2B632', green: '#2F9455', steel: '#A9AFC0', steelD: '#6A7086', black: '#3C3654',
}).map(([k, v]) => [k, rgb(v)]));

export const HERO = { w: 84, h: 74 };

// g：各部位 0 到 1 的成長程度；gear：已解鎖的裝備；t：秒。回傳兩層：後面（披風、尾巴）和身體
export function hero(g, gear = [], t = 0) {
  const B = new Pix(), P = new Pix(), X = 36, b = (1 + Math.sin(t * 2.6)) / 2, w = Math.sin(t * 1.3) * 1.8;   // 呼吸、尾巴晃動
  const lat = 9.4 + 4.6 * g.back, sx = lat + 1.6 + 1.5 * g.shoulder, sy = 35 - b * .8, arm = 3 + 2.3 * g.arms, el = sx + 7.6 + 2 * g.arms;
  // 尾巴：一大團，尖端往外捲
  B.svg(`M41 60C51 71 73 68 78 51C${82 + w} 35 ${78 + w} 14 ${61 + w} 10C${51 + w} 8 ${46 + w} 16 ${50 + w} 21.5C${54 + w} 25.5 ${58 + w} 22 ${61 + w * .6} 27C65 35 63 45 55 49C48 51.5 42 54 41 60Z`, C.furD);
  B.line(`M52 60C64 61 71 53 ${71.5 + w * .4} 42C${72.5 + w} 29 ${68 + w} 18 ${59 + w} 16`, 6.4, C.fur);
  if (gear.includes('cape')) { const k = Math.sin(t * 2) * 1.4; B.svg(`M${X - 11} 33H${X + 11}C${X + 18} 46 ${X + 22 + k} 58 ${X + 21 + k} 69Q${X + 14} 66.5 ${X + 8} 69.5T${X - 6} 69T${X - 21 + k} 69C${X - 22 + k} 58 ${X - 18} 46 ${X - 11} 33Z`, C.red); }
  // 腿、球鞋
  const th = 4.6 + 2.8 * g.legs, cf = 3.3 + 1.7 * g.legs, hip = 5 + 2.2 * g.legs, foot = 7.6 + 3.2 * g.legs;
  for (const s of [-1, 1]) {
    P.limb(X + s * hip, 55, th, X + s * foot, 62, cf + .6, C.fur); const q = P.part; P.part = q - 1; P.limb(X + s * foot, 62, cf + .5, X + s * foot, 67, cf - .5, C.fur);
    P.svg(`M${X + s * (foot - 4)} 71.6V68.4Q${X + s * (foot - 3.6)} 66 ${X + s * foot} 66Q${X + s * (foot + 6.6)} 67 ${X + s * (foot + 6.6)} 71.6Z`, C.white); P.line(`M${X + s * (foot - 3.6)} 71.6H${X + s * (foot + 6.2)}`, 1.7, C.yellow);
  }
  // 身體：背越寬越像倒三角
  P.limb(X, 40.5 - b * .8, lat, X, 52, 7.8 + g.core, C.fur); P.ell(X, 48, 5.8 + 1.2 * g.core, 9, C.cream); P.list.at(-1).bare = 1;
  // 短褲
  P.limb(X - 4, 54, 5 + g.legs, X + 4, 54, 5 + g.legs, C.beam); { const q = P.part; for (const s of [-1, 1]) { P.part = q - 1; P.limb(X + s * hip, 55, th + .7, X + s * (hip + 1.5), 59, th + .5, C.beam); } } P.line(`M${X} 55V60.5`, 1, C.beamD);
  if (gear.includes('belt')) { P.rect(X - 9.6, 48.4, 19.2, 4.4, C.black, 1.6); P.rect(X - 2.4, 47.9, 4.8, 5.4, C.yellow, 1.2); }
  // 胸、腹肌線
  const cw = 3.7 + 2.9 * g.chest, ch = 2.6 + 2.3 * g.chest;
  for (const s of [-1, 1]) P.ell(X + s * cw * .93, 38.8 - b * .8, cw, ch, mix(C.fur, C.cream, .42));
  if (g.core > .15 && !gear.includes('belt')) { const n = g.core > .55 ? 3 : 2, ab = mix(C.cream, C.furD, .45); P.line(`M${X} 43.6V${43 + n * 3.1}`, .8, ab); for (let i = 0; i < n - 1; i++) P.line(`M${X - 3.6} ${46.4 + i * 3}Q${X} ${47.2 + i * 3} ${X + 3.6} ${46.4 + i * 3}`, .8, ab); }
  // 手臂：秀二頭肌
  for (const s of [-1, 1]) {
    P.limb(X + s * sx, sy, arm + .4, X + s * el, sy + 1, arm, C.fur); const q = P.part;
    P.part = q - 1; P.ell(X + s * (sx + el) / 2, sy - 1.2 - 1.6 * g.arms - b * .4, 3 + 2.2 * g.arms, 1.6 + 3 * g.arms, C.fur);
    P.part = q - 1; P.limb(X + s * el, sy + 1, arm * .88, X + s * (el + 1), sy - 9, arm * .76, C.fur);
    if (gear.includes('wrist')) P.rect(X + s * (el + .9) - arm * .8 - .4, sy - 9.6, arm * 1.6 + .8, 3.4, C.yellow, 1.4);
    P.ell(X + s * (el + .6), sy - 12.2, 3.7, 3.5, C.fur); P.line(`M${X + s * (el - 1.6)} ${sy - 11.6}Q${X + s * (el + .6)} ${sy - 10.4} ${X + s * (el + 2.4)} ${sy - 11.8}`, .8, C.furD);
    P.ell(X + s * sx, sy - .3, 3.6 + 2.7 * g.shoulder, 3.5 + 2.3 * g.shoulder, C.fur);
  }
  // 頭：尖耳朵、瀏海、鼓臉頰、門牙
  const y = 20.6 - b * .8, full = g.cheek || 0;   // 今天蛋白質吃得越夠，腮幫子越鼓
  for (const s of [-1, 1]) {
    const e = (a, c) => `${X + s * a} ${y + c * .86}`;
    P.svg(`M${e(11, -16.4)}Q${e(13.2, -21)} ${e(15.8, -22)}Q${e(16.2, -17)} ${e(14.2, -14)}Z`, C.furD);
    P.svg(`M${e(3.6, -8)}Q${e(7.4, -17.4)} ${e(12.6, -18.6)}Q${e(16.4, -11)} ${e(12.4, -3)}Z`, C.fur); P.svg(`M${e(7, -9.4)}Q${e(9.2, -14.6)} ${e(12, -15.4)}Q${e(13.6, -10.6)} ${e(11.4, -6)}Z`, C.pink); P.list.at(-1).bare = 1;
  }
  P.ell(X, y, 14.2, 11.6, C.fur);
  P.svg(`M${X - 4} ${y - 10.6}Q${X - 2.4} ${y - 15} ${X + 1.6} ${y - 16}Q${X + .8} ${y - 13.6} ${X + 4.6} ${y - 14}Q${X + 3.4} ${y - 11.6} ${X + 4.2} ${y - 9.6}Q${X} ${y - 8} ${X - 4} ${y - 10.6}Z`, C.furD); P.list.at(-1).bare = 1;
  const f = P.part; for (const s of [-1, 1]) { P.part = f; P.ell(X + s * (5.4 + 2.8 * full), y + 4.8 + .7 * full, 6.6 + 1.9 * full, 5.2 + 1.9 * full, C.cream); P.list.at(-1).bare = 1; }
  if (gear.includes('band')) { P.svg(`M${X - 11.4} ${y - 7}Q${X} ${y - 10.6} ${X + 11.4} ${y - 7}L${X + 13.4} ${y - 3.4}Q${X} ${y - 7.4} ${X - 13.4} ${y - 3.4}Z`, C.red); P.svg(`M${X + 12.4} ${y - 5.4}L${X + 18.4} ${y - 7.6}L${X + 17} ${y - 4.6}L${X + 19.4} ${y - 1.4}L${X + 13} ${y - 3.6}Z`, C.red); }
  for (const s of [-1, 1]) {
    if (t % 3.4 > 3.26) P.line(`M${X + s * 6.2 - 2} ${y + 1}Q${X + s * 6.2} ${y + 2.4} ${X + s * 6.2 + 2} ${y + 1}`, 1.1, C.ink); else P.eye(X + s * 6.2, y + .8, 2);
    if (!gear.includes('band')) P.line(`M${X + s * 4.2} ${y - 3.8}L${X + s * 8.2} ${y - 4.6}`, 1.1, C.furD);
    P.ell(X + s * (9.6 + 1.6 * full), y + 5, 1.9, 1.2, C.blush); P.list.at(-1).bare = 1;
  }
  P.rect(X - 1.5, y + 6.4, 3, 2.9, C.white, .7); P.list.at(-1).bare = 1; P.line(`M${X} ${y + 6.7}V${y + 8.8}`, .4, C.wallD);
  P.line(`M${X - 3.6} ${y + 5.6}Q${X - 1.8} ${y + 7.6} ${X} ${y + 5.8}Q${X + 1.8} ${y + 7.6} ${X + 3.6} ${y + 5.6}`, .9, C.furD);
  P.svg(`M${X - 1.9} ${y + 2.9}Q${X} ${y + 2.1} ${X + 1.9} ${y + 2.9}Q${X + 1.4} ${y + 4.9} ${X} ${y + 5.1}Q${X - 1.4} ${y + 4.9} ${X - 1.9} ${y + 2.9}Z`, C.ink); P.list.at(-1).bare = 1;
  return [B, P];
}
export const drawHero = (ctx, x, y, g, gear, t) => hero(g, gear, t).forEach(l => l.paint(ctx, x, y));

// ---------- 每週魔王：四種懶惰的藉口 ----------
export const BOSSES = ['懶骨頭', '賴床精', '藉口怪', '手機黏黏怪'];
export const BOSS = { w: 56, h: 52 };
export function drawBoss(ctx, x, y, kind, t, hurt = false) {
  const P = new Pix(), X = 28, b = (1 + Math.sin(t * 2.2)) / 2;
  const [body, deep] = [['#43B3A8', '#2B7D77'], ['#7C9DE0', '#4B6BB0'], ['#FFFFFF', '#B9AFD0'], ['#4A4663', '#2F2B45']][kind].map(rgb);
  // 半睜的眼睛，一副懶得動的樣子；被打趴就變成叉叉
  const eye = (ex, ey, r = 3.6) => { if (hurt) return P.line(`M${ex - 2} ${ey - 2}L${ex + 2} ${ey + 2}M${ex + 2} ${ey - 2}L${ex - 2} ${ey + 2}`, 1.3, C.ink); P.ell(ex, ey, r, r + .5, C.white); P.spot(ex, ey + 1.1, 1.7, C.ink); P.svg(`M${ex - r - .8} ${ey - .5}A${r + .8} ${r + 1.2} 0 0 1 ${ex + r + .8} ${ey - .5}Z`, kind === 2 ? deep : mix(body, deep, .5)); };
  const mouth = (mx, my) => P.line(hurt ? `M${mx - 3} ${my + 1.4}Q${mx} ${my - 1.6} ${mx + 3} ${my + 1.4}` : `M${mx - 2.6} ${my}Q${mx + .4} ${my + 1.8} ${mx + 3} ${my - .6}`, 1.3, C.ink);
  if (kind === 0) {   // 懶骨頭沙發
    P.svg(`M25 ${7 + b}Q31 ${3 + b} 38 ${7 + b}L37 ${12 + b}H27Z`, deep);
    P.svg(`M31 ${9 + b}C44 ${11 + b} 54 34 54 43C54 50 47 51 28 51C9 51 2 50 2 43C2 34 14 ${13 + b} 31 ${9 + b}Z`, body);
    P.line(`M29 ${12 + b}C20 ${22 + b} 16 34 16 48M35 ${12 + b}C43 ${22 + b} 45 36 45 48`, .9, deep); eye(23.5, 29 + b); eye(37, 29 + b); mouth(30, 38 + b);
  }
  if (kind === 1) {   // 賴床精：枕頭加棉被
    P.svg(`M8 ${10 + b}Q28 ${5 + b} 48 ${10 + b}Q52 ${20 + b} 47 32H9Q4 ${20 + b} 8 ${10 + b}Z`, C.white); eye(21, 20 + b); eye(35, 20 + b);
    P.svg(`M3 34Q3 27 10 27H46Q53 27 53 34V44Q53 51 46 51H10Q3 51 3 44Z`, body); P.svg(`M3 35Q3 27 10 27H46Q53 27 53 35Q40 31.6 28 34T3 35Z`, deep);
    for (const s of [-1, 1]) P.ell(X + s * 12, 30, 4, 3, C.cream); P.line(`M44 ${6 - b}H49L44 ${11 - b}H49M50 ${1 - b}H53.4L50 ${4.4 - b}H53.4`, 1.2, deep);
  }
  if (kind === 2) {   // 藉口怪：一個會說話的對話框
    P.svg(`M14 ${7 + b}H42Q54 ${7 + b} 54 ${19 + b}V${27 + b}Q54 ${38 + b} 42 ${38 + b}H26L12 49L14 ${38 + b}Q2 ${38 + b} 2 ${27 + b}V${19 + b}Q2 ${7 + b} 14 ${7 + b}Z`, body); eye(20, 18 + b); eye(36, 18 + b);
    P.text = [hurt ? '好啦我去' : '明天再練', X, 31 + b];
  }
  if (kind === 3) {   // 手機黏黏怪
    for (const s of [-1, 1]) { P.limb(X + s * 12, 34, 3, X + s * 21, 44 - b * 2, 3.6, rgb('#5DBB7A')); P.ell(X + s * 22, 47 - b, 4.6, 3.6, rgb('#5DBB7A')); }
    P.rect(X - 14, 3 + b, 28, 46, body, 6); P.rect(X - 11, 7 + b, 22, 35, rgb('#9AD9F0'), 3); eye(X - 5.2, 21 + b); eye(X + 5.2, 21 + b); mouth(X, 31 + b); P.spot(X, 45.4 + b * .6, 1.6, C.steel); P.ell(X + 12.6, 6 + b, 4.4, 4.4, C.red); P.line(`M${X + 12.6} ${4 + b}V${6.4 + b}M${X + 12.6} ${8.4 + b}V${8.5 + b}`, 1.3, C.white);
  }
  if (hurt) for (const s of P.list) if (!s.line) s.col = mix(s.col, C.white, .45);
  P.paint(ctx, x, y);
  if (P.text) { ctx.fillStyle = '#5A2875'; ctx.font = '700 9.4px GoRound, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(P.text[0], x + P.text[1], y + P.text[2]); }
}
