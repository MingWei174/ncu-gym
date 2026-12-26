// 十二顆誕生石的平面畫法：按鈕、動畫、建築、稱號共用。立體的在 jewel.js，名字和顏色在 moons.js。fx.js 會用到這裡，所以不能拿公仔那邊的檔案
import { mix } from './figure.js';
import { STONES } from './moons.js';

const { sin, cos, PI, min, max, abs, sqrt, atan2 } = Math, TAU = PI * 2;
export const css = (c, a = 1) => `rgba(${mix(c, c, 0).map(v => Math.round(v * 255)).join()},${a})`;
// 切工的外框，半徑大約 1，順時針。多幾個點，刻面才會多
const ringOf = (n, f = () => 1, q0 = -PI / 2) => Array.from({ length: n }, (_, i) => { const q = q0 + i / n * TAU, r = f(q, i); return [cos(q) * r, sin(q) * r]; });
const CUT = {
  hex: () => ringOf(12, (q, i) => (i % 2 ? .9 : 1)),
  eye: () => ringOf(16, q => { const c = abs(sin(q)); return .56 + .5 * c ** 3.2 + .06 * c; }),
  drop: () => ringOf(16, q => { const k = max(0, -sin(q)); return .82 + .3 * k ** 6 - .1 * k ** 2; }).map(([x, y]) => [x * .96, y * 1.02 + .1]),
  cushion: () => ringOf(16, q => 1 / (abs(cos(q)) ** 3 + abs(sin(q)) ** 3) ** (1 / 3) * .92, -PI / 2 + PI / 4).map(([x, y]) => [(x - y) * .7071, (x + y) * .7071]),
  tri: () => ringOf(15, q => .78 + .3 * max(0, cos(3 * (q + PI / 2))) ** 1.4).map(([x, y]) => [x * 1.02, y * 1.02 + .12]),
  round: () => ringOf(16),
  kite: () => [[0, -1.08], [.36, -.68], [.68, -.3], [.52, .16], [.28, .62], [0, 1.08], [-.28, .62], [-.52, .16], [-.68, -.3], [-.36, -.68]],
  long: () => [[0, -1.1], [.3, -.86], [.58, -.62], [.58, 0], [.58, .62], [.3, .86], [0, 1.1], [-.3, .86], [-.58, .62], [-.58, 0], [-.58, -.62], [-.3, -.86]],
};
const PIC = [];
const facet = m => {
  if (PIC[m]) return PIC[m]; const { cut, c: [k0, k1, k2, k3, k4] } = STONES[m], cv = document.createElement('canvas'), c = cv.getContext('2d'), R = 100; cv.width = cv.height = 2.4 * R; PIC[m] = cv; c.translate(1.2 * R, 1.2 * R); c.scale(R, R); c.lineJoin = 'round';
  const tone = v => css(v < .25 ? mix(k0, k1, v * 4) : v < .5 ? mix(k1, k2, v * 4 - 1) : v < .78 ? mix(k2, k3, (v - .5) / .28) : mix(k3, k4, (v - .78) / .22)), poly = (p, f) => { c.fillStyle = f; c.strokeStyle = f; c.lineWidth = .012; c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.fill(); c.stroke(); };
  // 每一個刻面朝哪邊就決定多亮：光從左上來，相鄰的再錯開一點，才有切面的感覺
  const lit = (p, i, k = .2) => { const x = p.reduce((n, v) => n + v[0], 0) / p.length, y = p.reduce((n, v) => n + v[1], 0) / p.length; return poly(p, tone(max(.04, min(1, .5 + .42 * cos(atan2(y, x) - PI * 1.25) * min(1, Math.hypot(x, y) * 1.4) + (i % 2 ? k : -k) * .9)))); };
  const shine = (x, y, w, h, q, a = .85) => { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.ellipse(x, y, w, h, q, 0, 7); c.fill(); }, edge = p => { c.strokeStyle = css(k4, .8); c.lineWidth = .035; c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.stroke(); c.strokeStyle = css(k0, .55); c.lineWidth = .03; c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * 1.035, y * 1.035)); c.closePath(); c.stroke(); };
  if (cut === 'moon' || cut === 'opal') {   // 不切面、磨成圓的：月光石有一道會浮在裡面的月暈，歐泊是一格一格不同顏色
    const w = cut === 'opal' ? .84 : .95, g = c.createRadialGradient(-.3, -.36, .05, 0, 0, 1.02); g.addColorStop(0, css(k4)); g.addColorStop(.42, css(cut === 'opal' ? '#F6E3F4' : k3)); g.addColorStop(.8, css(k2)); g.addColorStop(1, css(k1)); c.save(); c.scale(w, 1); c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fillStyle = g; c.fill(); c.clip();
    if (cut === 'opal') { const Q = ['#FF7FA8', '#FFC45C', '#7FE6A8', '#5CC8FF', '#B48CFF', '#FFF3A8']; for (let i = 0; i < 46; i++) { const a = i * 2.4, d = sqrt(i / 46) * .96, X = cos(a) * d, Y = sin(a) * d, s = .1 + (i * 7 % 5) * .026; c.fillStyle = css(Q[(i * 5) % 6], .5 + (i % 3) * .14); c.beginPath(); for (let k = 0; k < 5; k++) { const q = a + k * TAU / 5, r = s * (.8 + ((i + k) % 3) * .28); c.lineTo(X + cos(q) * r, Y + sin(q) * r); } c.fill(); } const v = c.createRadialGradient(-.3, -.4, .1, 0, 0, 1); v.addColorStop(0, 'rgba(255,255,255,.5)'); v.addColorStop(.5, 'rgba(255,255,255,0)'); v.addColorStop(1, css(k0, .5)); c.fillStyle = v; c.fillRect(-1, -1, 2, 2); }
    else { const v = c.createRadialGradient(.12, .16, .1, .12, .16, .74); v.addColorStop(0, 'rgba(170,196,255,.95)'); v.addColorStop(.55, 'rgba(150,176,255,.4)'); v.addColorStop(1, 'rgba(150,176,255,0)'); c.fillStyle = v; c.fillRect(-1, -1, 2, 2); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(.1, .08, .56, -.2, PI * .96); c.arc(.0, -.08, .54, PI * .9, -.1, true); c.fill(); }
    c.restore(); shine(-.36, -.5, .24, .13, -.6); shine(-.56, -.18, .06, .1, .3, .6); c.strokeStyle = css(k4, .8); c.lineWidth = .035; c.beginPath(); c.ellipse(0, 0, w, 1, 0, 0, 7); c.stroke(); return cv;
  }
  if (cut === 'step') {   // 祖母綠切：一階一階往裡面收的長方形
    const o = s => [[-.5, -1], [.5, -1], [.78, -.72], [.78, .72], [.5, 1], [-.5, 1], [-.78, .72], [-.78, -.72]].map(([x, y]) => [x * s[0], y * s[1]]), L = [[1, 1], [.8, .84], [.6, .68], [.4, .52]].map(o); for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { const p = L[j], q = L[j + 1], n = (i + 1) % 8, A = [p[i], p[n], q[n], q[i]], x = A.reduce((a, v) => a + v[0], 0), y = A.reduce((a, v) => a + v[1], 0); poly(A, tone(max(.05, min(.98, .5 + .44 * cos(atan2(y, x) - PI * 1.25) + (j - 1) * -.1)))); } const g = c.createLinearGradient(-.3, -.5, .3, .5); g.addColorStop(0, css(k4)); g.addColorStop(.5, css(k3)); g.addColorStop(1, css(k2)); poly(L[3], g); c.strokeStyle = css(k4, .45); c.lineWidth = .018; for (const p of L) { c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.stroke(); } edge(L[0]); poly([[-.5, -.86], [-.2, -.86], [-.56, -.1], [-.68, -.36]], 'rgba(255,255,255,.34)'); return cv;
  }
  if (cut === 'side') {   // 鑽石：從側面看，上面一圈小刻面，下面收成一個尖
    const T = [[-.56, -.66], [-.2, -.66], [.2, -.66], [.56, -.66]], M = [[-1, -.2], [-.62, -.2], [-.2, -.2], [.2, -.2], [.62, -.2], [1, -.2]], B = [0, 1]; [[T[0], M[0], M[1]], [T[0], M[1], T[1]], [T[1], M[1], M[2]], [T[1], M[2], M[3], T[2]], [T[2], M[3], M[4]], [T[2], M[4], T[3]], [T[3], M[4], M[5]]].forEach((p, i) => poly(p, tone([.72, .98, .62, .9, .7, .52, .4][i]))); for (let i = 0; i < 5; i++) poly([M[i], M[i + 1], B], tone([.55, .86, .98, .6, .3][i])); poly([M[2], [0, -.2], [-.1, .4]], 'rgba(255,255,255,.7)'); const o = [...T, M[5], B, M[0]]; edge(o); for (const [x, y, s] of [['#FFB8D8', -.5, .1], ['#A8E8FF', .44, .22], ['#FFF0A8', .1, .5]]) { c.fillStyle = css(x, .35); c.beginPath(); c.arc(y, s, .14, 0, 7); c.fill(); } return cv;
  }
  const O = CUT[cut](), n = O.length, at = (i, k, h) => { const a = O[((i % n) + n) % n], b = O[(((i + 1) % n) + n) % n]; return [(a[0] + (b[0] - a[0]) * h) * k, (a[1] + (b[1] - a[1]) * h) * k]; };
  for (let i = 0; i < n; i++) { const q = at(i, .76, .5), r = at(i + 1, .76, .5); lit([O[i], O[(i + 1) % n], q], i); lit([O[(i + 1) % n], q, r], i + 1, .1); }
  for (let i = 0; i < n; i++) { const q = at(i, .76, .5), r = at(i + 1, .76, .5), a = at(i, .5, 0), b = at(i + 1, .5, 0); lit([q, a, b], i + 1, .16); lit([q, r, b], i, .08); }
  const T = O.map((_, i) => at(i, .5, 0)), g = c.createLinearGradient(-.4, -.5, .4, .5); g.addColorStop(0, css(k4)); g.addColorStop(.45, css(k3)); g.addColorStop(1, css(k2)); poly(T, g); for (let i = 0; i < n; i += 2) poly([T[i], T[(i + 1) % n], [0, .02]], i % 4 ? css(k4, .3) : css(k1, .22)); edge(O); shine(-.3, -.46, .2, .07, -.7, .8); return cv;
};
// 一顆寶石：x、y 是正中央，r 是半徑，turn 轉多少，al 透明度
export const gem = (c, m, x, y, r, turn = 0, al = 1) => { const k = r * 1.2; c.save(); c.globalAlpha *= al; c.translate(x, y); if (turn) c.rotate(turn); c.drawImage(facet(m), -k, -k, k * 2, k * 2); c.restore(); };
