// 十二個月的花。每月松果箱的花燈、看板和稱號「十二花神」都用同一套畫法。fx.js 會用到這裡，所以不能拿別的檔案
const { sin, cos, abs, PI } = Math, TAU = PI * 2;
// 花瓣的外形：從 (0, 0) 長到 (0, -1)，w 是多寬
export const PETAL = {
  round: (c, w) => { c.moveTo(0, 0); c.bezierCurveTo(-w * 1.3, -.22, -w * 1.2, -1, 0, -1); c.bezierCurveTo(w * 1.2, -1, w * 1.3, -.22, 0, 0); },
  notch: (c, w) => { c.moveTo(0, 0); c.bezierCurveTo(-w * 1.25, -.3, -w * 1.2, -.98, -.11, -1); c.lineTo(0, -.85); c.lineTo(.11, -1); c.bezierCurveTo(w * 1.2, -.98, w * 1.25, -.3, 0, 0); },
  point: (c, w) => { c.moveTo(0, 0); c.bezierCurveTo(-w * 1.5, -.3, -w * 1.05, -.8, 0, -1.05); c.bezierCurveTo(w * 1.05, -.8, w * 1.5, -.3, 0, 0); },
  wavy: (c, w) => { c.moveTo(0, 0); c.quadraticCurveTo(-w * 1.2, -.24, -w, -.7); for (let i = 0; i < 5; i++) { const a = -w + (i + 1) * w * .4, m = a - w * .2, up = k => -.72 - .3 * (1 - (k / w) ** 2); c.quadraticCurveTo(m, up(m) - .13, a, up(a)); } c.quadraticCurveTo(w * 1.2, -.24, 0, 0); },
};
// 每一層花瓣：[幾片, 多長, 多寬, 形狀, 裡面的顏色, 外面的顏色]，由外往裡；core：花心
export const F = [
  { petals: [[6, 1, .34, 'point', '#FFFFFF', '#E6EEF0']], core: ['cup', '#FFC52E', '#F07E1E'] },
  { petals: [[5, 1, .56, 'round', '#FF9AB4', '#DB2F60']], core: ['hair', '#FFE27A', '#FFF3C0'] },
  { petals: [[5, 1, .5, 'notch', '#FFE2EA', '#FF86A8']], core: ['hair', '#F0508A', '#FFE27A'] },
  { petals: [[8, 1, .4, 'wavy', '#F58AC8', '#B8247C'], [8, .8, .36, 'wavy', '#FBA8D6', '#CC3A92'], [7, .6, .34, 'wavy', '#FFC4E4', '#E05CAC'], [5, .4, .32, 'wavy', '#FFE0F0', '#F07FC0']], core: ['hair', '#FFD23A', '#FFF3B0'] },
  { petals: [[7, 1, .4, 'wavy', '#FF9A4E', '#E02A1A'], [6, .7, .38, 'wavy', '#FFB765', '#F2502A']], core: ['hair', '#FFE27A', '#FFF8D0'] },
  { petals: [[9, 1, .27, 'point', '#FFF1F6', '#FF6FA6'], [8, .8, .28, 'point', '#FFF6FA', '#FF8FBA'], [6, .56, .28, 'point', '#FFFFFF', '#FFB3D0']], core: ['pod', '#F5CF3E', '#8FB83A'] },
  { petals: [[5, 1, .6, 'wavy', '#6A1E9A', '#D79BFF']], core: ['hair', '#FFF0A0', '#FFFFFF'] },
  { cluster: ['#FFC23A', '#FF9A1E'] },
  { petals: [[22, 1, .1, 'round', '#FFE24A', '#F2A200'], [18, .8, .1, 'round', '#FFEA6E', '#F7B21A'], [14, .58, .1, 'round', '#FFF08F', '#FBC02E'], [9, .36, .1, 'round', '#FFF6B8', '#FFD24A']], core: ['hair', '#E89A00', '#FFD24A'] },
  { petals: [[5, 1, .62, 'wavy', '#FFF6F2', '#FF9DB6'], [5, .66, .54, 'wavy', '#FFFFFF', '#FFBCCB']], core: ['hair', '#FFD84A', '#FFF6C8'] },
  { petals: [[7, 1, .44, 'round', '#FF6A78', '#B80F2C'], [6, .76, .42, 'round', '#FF8490', '#CC1E3A'], [5, .5, .42, 'round', '#FFA0A6', '#DC3048']], core: ['hair', '#FFD23A', '#FFF3B0'] },
  { petals: [[8, 1, .27, 'point', '#FFF6B0', '#F2B90E'], [6, .58, .27, 'point', '#F2B04A', '#B84E24']], core: ['hair', '#8A3420', '#FFE27A'] },
];
// 一朵花，正面。先畫好一張存起來，之後只要貼上去：花瓣多的一朵有六十幾片
const PIC = [];
const pic = m => {
  if (PIC[m]) return PIC[m]; const cv = document.createElement('canvas'), c = cv.getContext('2d'), f = F[m]; cv.width = cv.height = 216; PIC[m] = cv; c.translate(108, 108); c.scale(96, 96); c.lineJoin = 'round';
  if (f.cluster) { for (let i = 0; i < 19; i++) { const q = i * 2.4, d = Math.sqrt(i / 19) * .82, X = cos(q) * d, Y = sin(q) * d, s = .24; c.save(); c.translate(X, Y); c.rotate(q); for (let k = 0; k < 4; k++) { c.rotate(PI / 2); c.fillStyle = (i + k) % 3 ? f.cluster[0] : f.cluster[1]; c.beginPath(); c.ellipse(0, -s * .55, s * .42, s * .56, 0, 0, 7); c.fill(); } c.fillStyle = '#FFF3C0'; c.beginPath(); c.arc(0, 0, s * .22, 0, 7); c.fill(); c.restore(); } return cv; }
  f.petals.forEach(([n, len, w, kind, a, b], j) => { for (let i = 0; i < n; i++) { c.save(); c.rotate((i + j * .5) / n * TAU); c.scale(len, len); const g = c.createLinearGradient(0, 0, 0, -1); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); PETAL[kind](c, w); c.fill(); c.strokeStyle = 'rgba(70,16,60,.2)'; c.lineWidth = .025; c.stroke(); if (w > .2) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .035; c.lineCap = 'round'; c.beginPath(); c.moveTo(-w * .2, -.34); c.quadraticCurveTo(-w * .4, -.6, -w * .24, -.8); c.stroke(); } c.restore(); } });
  const [kind, a, b] = f.core, dot = (X, Y, R, s) => { c.fillStyle = s; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill(); };
  if (kind === 'cup') { dot(0, .02, .36, b); for (let i = 0; i < 10; i++) dot(cos(i * TAU / 10) * .32, sin(i * TAU / 10) * .32, .09, a); dot(0, 0, .29, a); dot(0, .02, .18, b); for (let i = 0; i < 3; i++) dot(cos(i * 2.1) * .07, sin(i * 2.1) * .07, .045, '#FFF6C8'); }
  else if (kind === 'pod') { for (let i = 0; i < 20; i++) dot(cos(i * TAU / 20) * .29, sin(i * TAU / 20) * .29, .05, a); dot(0, 0, .22, b); for (let i = 0; i < 6; i++) dot(cos(i * TAU / 6) * .12, sin(i * TAU / 6) * .12, .03, '#5E8022'); }
  else { c.strokeStyle = a; c.lineWidth = .028; for (let i = 0; i < 12; i++) { const q = i * TAU / 12, d = .2 + (i % 3) * .05; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(q) * d, sin(q) * d); c.stroke(); dot(cos(q) * d, sin(q) * d, .042, i % 2 ? a : b); } dot(0, 0, .09, b); }
  return cv;
};
// open 是開多大（0 到 1），turn 是轉多少
export const posy = (c, m, x, y, r, t = 0, open = 1, turn = 0) => { const k = r / 96 * (.3 + .7 * open) * (1 + .015 * sin(t * 2 + m)) * 108; c.save(); c.translate(x, y); c.rotate(turn + .04 * sin(t * 1.3)); c.drawImage(pic(m), -k, -k, k * 2, k * 2); c.restore(); };
// 一片花瓣，往下飄的時候用
export const petal = (c, m, x, y, r, q, al = 1) => { const f = F[m], [, , w, kind, a, b] = f.petals?.at(m === 8 ? -1 : 0) || [, , .5, 'round', ...f.cluster]; c.save(); c.globalAlpha *= al; c.translate(x, y); c.rotate(q); c.scale(r * abs(cos(q * 1.7)) + r * .2, r); const g = c.createLinearGradient(0, 0, 0, -1); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); PETAL[kind](c, Math.max(.3, w)); c.fill(); c.restore(); };
