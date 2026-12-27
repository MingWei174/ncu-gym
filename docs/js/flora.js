// 十二個月的花。每月松果箱的花燈、看板和稱號「十二花神」都用同一套畫法；後面 BLOOM 是「浮花秘境」用的另外十種。fx.js 會用到這裡，所以不能拿別的檔案
const { sin, cos, abs, PI } = Math, TAU = PI * 2;
// 花瓣的外形：從 (0, 0) 長到 (0, -1)，w 是多寬
export const PETAL = {
  round: (c, w) => { c.moveTo(0, 0); c.bezierCurveTo(-w * 1.3, -.22, -w * 1.2, -1, 0, -1); c.bezierCurveTo(w * 1.2, -1, w * 1.3, -.22, 0, 0); },
  notch: (c, w) => { c.moveTo(0, 0); c.bezierCurveTo(-w * 1.25, -.3, -w * 1.2, -.98, -.11, -1); c.lineTo(0, -.85); c.lineTo(.11, -1); c.bezierCurveTo(w * 1.2, -.98, w * 1.25, -.3, 0, 0); },
  point: (c, w) => { c.moveTo(0, 0); c.bezierCurveTo(-w * 1.5, -.3, -w * 1.05, -.8, 0, -1.05); c.bezierCurveTo(w * 1.05, -.8, w * 1.5, -.3, 0, 0); },
  tongue: (c, w) => { c.moveTo(0, 0); c.bezierCurveTo(-w * .7, -.3, -w * 1.25, -.96, -w * .3, -1); c.quadraticCurveTo(0, -.94, w * .3, -1); c.bezierCurveTo(w * 1.25, -.96, w * .7, -.3, 0, 0); },
  tooth: (c, w) => { c.moveTo(0, 0); c.bezierCurveTo(-w * .8, -.3, -w * 1.15, -.7, -w * .92, -.94); c.lineTo(-w * .5, -.88); c.lineTo(-w * .2, -1); c.lineTo(w * .12, -.89); c.lineTo(w * .48, -1); c.lineTo(w * .92, -.92); c.bezierCurveTo(w * 1.15, -.7, w * .8, -.3, 0, 0); },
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
// 浮花秘境的花，接在 F 後面：第 12 朵是紫羅蘭 …… 第 21 朵是聖誕紅（moons.js 記的號碼）。odd 是形狀特別、自己畫的
const BLOOM = [
  { petals: [[2, 1, .5, 'round', '#6A3BC0', '#A77BEE', -.42], [3, .98, .56, 'round', '#5A2BB0', '#9466E4', 2.1]], core: ['face', '#FFD23A', '#2E1068'] },
  { petals: [[5, 1, .5, 'notch', '#F58FB0', '#FFEAF1']], core: ['hair', '#D9587E', '#FFE9A0'] },
  { petals: [[17, 1, .15, 'tongue', '#F3F1FF', '#FFFFFF'], [17, .82, .14, 'tongue', '#E6E4F6', '#FFFFFF']], core: ['disk', '#FFCB2E', '#E8960E'] },
  { odd: 'bell' }, { odd: 'ball', c: ['#6F8AE6', '#9DB4FA', '#B9A2F2', '#D9C9FA'] },
  { petals: [[10, 1, .22, 'point', '#FFE3F0', '#F272AE'], [9, .8, .21, 'point', '#FFF0F7', '#F98FC0'], [7, .56, .2, 'point', '#FFFFFF', '#FFB3D6']], core: ['cup', '#FFD23A', '#F29A1E'] },
  { petals: [[16, 1, .17, 'point', '#F7A416', '#FFC629'], [16, .86, .17, 'point', '#FFB61E', '#FFDF56']], core: ['seed', '#8A4E1C', '#4A2510'] },
  { odd: 'horn' },
  { petals: [[8, 1, .36, 'tooth', '#E25C9E', '#FFC3DF']], core: ['disk', '#FFC52E', '#E08A12'] },
  { petals: [[7, 1, .26, 'point', '#2F8A4E', '#1F6A3A'], [7, .92, .27, 'point', '#F0364A', '#B8112A'], [6, .64, .26, 'point', '#FF5A66', '#D81E36']], core: ['bead', '#FFD94A', '#7FC24A'] },
]; export const ALL = [...F, ...BLOOM];
// 一朵花，正面。先畫好一張存起來，之後只要貼上去：花瓣多的一朵有六十幾片
const PIC = [];
const pic = m => {
  if (PIC[m]) return PIC[m]; const cv = document.createElement('canvas'), c = cv.getContext('2d'), f = ALL[m]; cv.width = cv.height = 216; PIC[m] = cv; c.translate(108, 108); c.scale(96, 96); c.lineJoin = 'round';
  if (f.cluster) { for (let i = 0; i < 19; i++) { const q = i * 2.4, d = Math.sqrt(i / 19) * .82, X = cos(q) * d, Y = sin(q) * d, s = .24; c.save(); c.translate(X, Y); c.rotate(q); for (let k = 0; k < 4; k++) { c.rotate(PI / 2); c.fillStyle = (i + k) % 3 ? f.cluster[0] : f.cluster[1]; c.beginPath(); c.ellipse(0, -s * .55, s * .42, s * .56, 0, 0, 7); c.fill(); } c.fillStyle = '#FFF3C0'; c.beginPath(); c.arc(0, 0, s * .22, 0, 7); c.fill(); c.restore(); } return cv; }
  if (f.odd) { ODD[f.odd](c, f); return cv; }
  f.petals.forEach(([n, len, w, kind, a, b, from], j) => { for (let i = 0; i < n; i++) { c.save(); c.rotate(from == null ? (i + j * .5) / n * TAU : from + i * (n > 2 ? 1.04 : .84)); c.scale(len, len); const g = c.createLinearGradient(0, 0, 0, -1); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); PETAL[kind](c, w); c.fill(); c.strokeStyle = 'rgba(70,16,60,.2)'; c.lineWidth = .025; c.stroke(); if (w > .2) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .035; c.lineCap = 'round'; c.beginPath(); c.moveTo(-w * .2, -.34); c.quadraticCurveTo(-w * .4, -.6, -w * .24, -.8); c.stroke(); } c.restore(); } });
  const [kind, a, b] = f.core, dot = (X, Y, R, s) => { c.fillStyle = s; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill(); };
  if (kind === 'cup') { dot(0, .02, .36, b); for (let i = 0; i < 10; i++) dot(cos(i * TAU / 10) * .32, sin(i * TAU / 10) * .32, .09, a); dot(0, 0, .29, a); dot(0, .02, .18, b); for (let i = 0; i < 3; i++) dot(cos(i * 2.1) * .07, sin(i * 2.1) * .07, .045, '#FFF6C8'); }
  else if (kind === 'pod') { for (let i = 0; i < 20; i++) dot(cos(i * TAU / 20) * .29, sin(i * TAU / 20) * .29, .05, a); dot(0, 0, .22, b); for (let i = 0; i < 6; i++) dot(cos(i * TAU / 6) * .12, sin(i * TAU / 6) * .12, .03, '#5E8022'); }
  else if (kind === 'disk' || kind === 'seed') { const R = kind === 'seed' ? .46 : .27; dot(0, 0, R, b); dot(0, -.01, R * .92, a); for (let i = 0; i < (R > .3 ? 90 : 40); i++) { const q = i * 2.4, d = Math.sqrt(i / (R > .3 ? 90 : 40)) * R * .9; dot(cos(q) * d, sin(q) * d, R * .07, i % 3 ? b : R > .3 ? '#C98A3A' : '#FFEFA0'); } }
  else if (kind === 'face') { c.strokeStyle = b; c.lineWidth = .022; for (const q of [-.5, -.25, 0, .25, .5]) { c.beginPath(); c.moveTo(0, .06); c.lineTo(sin(q) * .5, cos(q) * .5); c.stroke(); } dot(0, .05, .13, '#FFFFFF'); dot(0, .02, .085, a); }
  else if (kind === 'bead') { for (let i = 0; i < 7; i++) { const q = i * TAU / 6, d = i < 6 ? .13 : 0; dot(cos(q) * d, sin(q) * d, .085, b); dot(cos(q) * d, sin(q) * d - .02, .05, a); } }
  else { c.strokeStyle = a; c.lineWidth = .028; for (let i = 0; i < 12; i++) { const q = i * TAU / 12, d = .2 + (i % 3) * .05; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(q) * d, sin(q) * d); c.stroke(); dot(cos(q) * d, sin(q) * d, .042, i % 2 ? a : b); } dot(0, 0, .09, b); }
  return cv;
};
// 三種長得不一樣的：一串鈴蘭、一球繡球、喇叭一樣的牽牛花。格子一樣是半徑 1
const ODD = {
  bell: c => { c.lineCap = 'round'; c.strokeStyle = '#4F9A54'; c.lineWidth = .06; c.beginPath(); c.moveTo(-.5, 1); c.bezierCurveTo(-.62, .1, -.3, -.8, .62, -.72); c.stroke(); c.fillStyle = '#3F8A4E'; c.beginPath(); c.moveTo(-.5, 1.02); c.bezierCurveTo(-1.2, .3, -1.05, -.5, -.82, -.9); c.bezierCurveTo(-.55, -.3, -.3, .5, -.5, 1.02); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .03; c.beginPath(); c.moveTo(-.52, .9); c.quadraticCurveTo(-.86, .1, -.82, -.7); c.stroke();
    for (const [x, y, s, q] of [[-.3, .2, .3, .1], [.02, -.1, .33, .05], [.34, -.34, .3, -.05], [.66, -.5, .25, -.14]]) { c.strokeStyle = '#4F9A54'; c.lineWidth = .035; c.beginPath(); c.moveTo(x - .04, y - s * .9); c.quadraticCurveTo(x + .04, y - s * .7, x, y - s * .3); c.stroke(); c.save(); c.translate(x, y); c.rotate(q); c.scale(s, s); const g = c.createLinearGradient(-1, 0, 1, 0); g.addColorStop(0, '#FFFFFF'); g.addColorStop(.6, '#F7FFF4'); g.addColorStop(1, '#BFE0C4'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -.42); c.bezierCurveTo(-.95, -.4, -.9, .5, -1.02, .82); c.quadraticCurveTo(-.78, .7, -.62, .95); c.quadraticCurveTo(-.32, .72, 0, .98); c.quadraticCurveTo(.32, .72, .62, .95); c.quadraticCurveTo(.78, .7, 1.02, .82); c.bezierCurveTo(.9, .5, .95, -.4, 0, -.42); c.fill(); c.strokeStyle = 'rgba(60,120,80,.4)'; c.lineWidth = .06; c.stroke(); c.fillStyle = '#FFE27A'; c.beginPath(); c.arc(0, .98, .13, 0, 7); c.fill(); c.restore(); } },
  ball: (c, f) => { for (const [x, y, q] of [[-.72, .62, 2.5], [.76, .58, .6]]) { c.save(); c.translate(x, y); c.rotate(q); c.fillStyle = '#4E8A62'; c.beginPath(); PETAL.point(c, .34); c.fill(); c.restore(); } c.fillStyle = '#5470C8'; c.beginPath(); c.arc(0, 0, .86, 0, 7); c.fill(); for (let i = 0; i < 44; i++) { const q = i * 2.4, d = Math.sqrt((43 - i) / 44) * .84, X = cos(q) * d, Y = sin(q) * d, s = .23 - d * .05; c.save(); c.translate(X, Y); c.rotate(q * 1.7); c.fillStyle = f.c[(i * 7 + (Y > .2 ? 0 : 1)) % 4]; for (let k = 0; k < 4; k++) { c.rotate(PI / 2); c.beginPath(); c.ellipse(0, -s * .56, s * .5, s * .56, 0, 0, 7); c.fill(); } c.strokeStyle = 'rgba(50,60,150,.22)'; c.lineWidth = .015; for (let k = 0; k < 4; k++) { c.rotate(PI / 2); c.beginPath(); c.ellipse(0, -s * .56, s * .5, s * .56, 0, 0, 7); c.stroke(); } c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(0, 0, s * .18, 0, 7); c.fill(); c.restore(); } },
  horn: c => { const g = c.createRadialGradient(0, 0, .04, 0, 0, 1); [[0, '#FFF6C8'], [.16, '#FFFFFF'], [.34, '#C9D6FF'], [.62, '#5C7CF0'], [1, '#2F48CC']].forEach(([p, s]) => g.addColorStop(p, s)); c.fillStyle = g; c.beginPath(); for (let i = 0; i <= 60; i++) { const q = i / 60 * TAU, r = .95 + .05 * abs(cos(q * 2.5)); c.lineTo(sin(q) * r, -cos(q) * r); } c.fill(); c.strokeStyle = 'rgba(20,30,120,.35)'; c.lineWidth = .03; c.stroke(); for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5); const s = c.createLinearGradient(0, 0, 0, -.95); s.addColorStop(0, 'rgba(255,255,255,.95)'); s.addColorStop(1, 'rgba(255,255,255,.12)'); c.fillStyle = s; c.beginPath(); c.moveTo(-.08, 0); c.quadraticCurveTo(-.05, -.6, 0, -.95); c.quadraticCurveTo(.05, -.6, .08, 0); c.fill(); c.restore(); } c.fillStyle = '#FFE27A'; c.beginPath(); c.arc(0, 0, .07, 0, 7); c.fill(); },
};
// open 是開多大（0 到 1），turn 是轉多少
export const plate = m => pic(m);   // 一整張花的圖，貼在立體的東西上用
export const posy = (c, m, x, y, r, t = 0, open = 1, turn = 0) => { const k = r / 96 * (.3 + .7 * open) * (1 + .015 * sin(t * 2 + m)) * 108; c.save(); c.translate(x, y); c.rotate(turn + .04 * sin(t * 1.3)); c.drawImage(pic(m), -k, -k, k * 2, k * 2); c.restore(); };
// 一片花瓣，往下飄的時候用
export const petal = (c, m, x, y, r, q, al = 1, flat) => { const f = ALL[m], [, , w, kind, a, b] = f.petals?.at(m === 8 ? -1 : m === 21 ? 1 : 0) || [, , .5, 'round', ...f.cluster || { bell: ['#FFFFFF', '#E3F6E2'], ball: ['#D9C9FA', '#7F9AF0'], horn: ['#E3E9FF', '#5C7CF0'] }[f.odd]]; c.save(); c.globalAlpha *= al; c.translate(x, y); c.rotate(q); c.scale(flat ? r * flat : r * abs(cos(q * 1.7)) + r * .2, r); const g = c.createLinearGradient(0, 0, 0, -1); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); PETAL[kind](c, Math.max(.3, w)); c.fill(); c.restore(); };
