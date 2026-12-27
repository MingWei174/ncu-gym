// 校園外面的地：潟湖和台灣、離島，機場的跑道，站前廣場，環狀公路、鐵路和幾條主要的路。都畫在 map.js 存著的那張地面上
// x 是世界座標的畫筆（1 = 一塊地的寬），t 是 grounds.js 傳來的筆：run 線、rect 方塊、dot 圓、word 字、th 主題
import { AIR, COAST, HSR, HUB, ISLES, LOOP, METRO, PITCH as U, RAIL, SEA, spot, WAYS } from './campus.js';

const { sin, cos, PI, hypot, SQRT1_2: S } = Math, rnd = n => { const v = sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };
// 轉 45 度：在這裡面 x 是畫面往右、y 是畫面往下，跑道和標示才會是橫的。c、r 是哪裡
const level = (x, c, r, f) => { x.save(); x.translate(...spot(c, r)); x.rotate(-PI / 4); f(); x.restore(); };
const shape = (x, P, tint, c, w = 0) => { x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.lineJoin = 'round'; if (w) { x.strokeStyle = tint(c); x.lineWidth = w; x.stroke(); } x.fillStyle = tint(c); x.fill(); };
// 離島：相鄰的格子中心連起來，用很粗的圓頭線一畫就是一座島
const chain = l => { const P = l.map(([c, r]) => spot(c, r)), E = []; P.forEach((p, i) => P.forEach((q, j) => { if (j > i && hypot(p[0] - q[0], p[1] - q[1]) < U * 1.1) E.push([p, q]); })); return [...P.map(p => [p, [p[0] + .01, p[1]]]), ...E]; };
const ISLETS = ISLES.map(([name, l]) => ({ name, links: chain(l), c: l.reduce((s, p) => s + p[0], 0) / l.length, r: Math.max(...l.map(p => p[1])) }));
const NEAR = { 金門: [31, -5.4], 小琉球: [32.7, 18.6] };   // 下面沒地方寫的，寫在旁邊
export const LABELS = [['北部', 36.6, -20.6], ['中部', 31.4, -9.8], ['南部', 30, 13.4], ['東部', 48.4, 3], ...ISLETS.map(o => [o.name, ...(NEAR[o.name] || [o.c, o.r + 3.1])])];   // 海面上寫的地名
export function outskirts(x, { run, rect, dot, word, tint, th }) {
  const deep = th.water[0], light = th.water[1], sand = th.night || th.trees ? th.kerb : '#F3E3BC', land = (w, c) => { shape(x, COAST, tint, c, w); for (const o of ISLETS) for (const l of o.links) run(x, c, w - 1.5, l); };
  // 潟湖：外面一圈沙灘，水從淺到深；島旁邊是淺灘、白浪、沙灘、草地
  shape(x, SEA, tint, sand, 1.5); shape(x, SEA, tint, light, .5); x.save(); x.beginPath(); SEA.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.clip(); const [mx, my] = spot(40, -1), g = x.createRadialGradient(mx, my, 20, mx, my, 66); g.addColorStop(0, tint(deep)); g.addColorStop(.72, tint(deep)); g.addColorStop(1, tint(light)); x.fillStyle = g; x.fillRect(mx - 90, my - 90, 180, 180);
  x.globalAlpha = .34; for (let i = 0; i < 260; i++) { const [a, b] = spot(17 + 44 * rnd(i), -31 + 58 * rnd(i + 400)), l = .3 + .5 * rnd(i + 9); run(x, '#FFFFFF', .05, [[a - l, b + l], [a - l * .3, b + l * .16], [a + l * .3, b - l * .16], [a + l, b - l]]); } x.globalAlpha = 1;
  land(9.4, light); x.globalAlpha = .75; land(7.5, '#FFFFFF'); x.globalAlpha = 1; land(6.9, sand); land(5.7, th.lawn); x.restore();
  for (const [name, c, r] of LABELS) level(x, c, r, () => word(x, name, 0, 0, name.length > 2 ? 1.25 : 1.7, '#FFFFFF', th.night ? '#1B2A5E' : '#2F7FA8'));
  // 機場：停機坪、滑行道、跑道
  level(x, AIR[0], AIR[1], () => {
    const w = AIR[2] * U * S * 2, h = AIR[3] * U * S * 2; rect(x, th.kerb, -w / 2, -h / 2, w, h, 1.6); rect(x, th.lawn, -w / 2 + .3, -h / 2 + .3, w - .6, h - .6, 1.4); rect(x, th.road, -w / 2 + 1.2, -h / 2 + 1.1, w - 2.4, 4.6, .3); rect(x, '#FFFFFF', -w / 2 + 1.5, -h / 2 + 1.3, w - 3, .12, 0); rect(x, '#FFFFFF', -w / 2 + 1.5, -h / 2 + 5.4, w - 3, .12, 0); run(x, '#FFFFFF', .22, [[-w / 2 + 8, -h / 2 + 3.4], [w / 2 - 8, -h / 2 + 3.4]], { dash: [1.6, 1.2] });
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) rect(x, '#FFFFFF', s * (w / 2 - 4.6) - 1.1, -h / 2 + 1.7 + i * .62, 2.2, .34, 0); word(x, s < 0 ? '09' : '27', s * (w / 2 - 7), -h / 2 + 3.4, 1.3, '#FFFFFF'); }
    rect(x, th.road, -w / 2 + 3, 1.6, w - 6, 1.7, .2); run(x, '#FFD23C', .12, [[-w / 2 + 3.4, 2.45], [w / 2 - 3.4, 2.45]]); for (const s of [-1, 1]) { rect(x, th.road, s * (w / 2 - 5.2) - .9, -h / 2 + 5, 1.8, 7.4, .2); run(x, '#FFD23C', .12, [[s * (w / 2 - 5.2), -h / 2 + 4], [s * (w / 2 - 5.2), 2.45]]); }
    rect(x, '#C9CCD8', -14, 3, 28, h / 2 - 3.3, .4); for (const a of [-9, -3, 3, 9]) { run(x, '#FFD23C', .1, [[a, 2.45], [a, 6.4]]); x.strokeStyle = tint('#FFFFFF'); x.lineWidth = .1; x.strokeRect(a - 2.4, 3.6, 4.8, 3.4); }
  });
  // 站前廣場：右上噴水池，左下公車和計程車停的地方
  level(x, HUB[0], HUB[1], () => {
    const w = HUB[2] * U * S * 2, h = HUB[3] * U * S * 2; rect(x, th.kerb, -w / 2, -h / 2, w, h, 2); rect(x, th.night ? th.lot : '#E9E2EE', -w / 2 + .25, -h / 2 + .25, w - .5, h - .5, 1.8); for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) rect(x, th.night ? th.lawn : '#DCD2E6', -w / 2 + 1.7 + i * 2.06, -h / 2 + 1.2 + j * 2.06, 2.06, 2.06, 0);
    dot(x, th.lawn, 7.2, -2.7, 3.7); for (let i = 0; i < 34; i++) { const q = i / 34 * PI * 2; dot(x, ['#F2607D', '#FFC94A', '#FFFFFF', '#9B6BD8'][i % 4], 7.2 + cos(q) * 3.3, -2.7 + sin(q) * 3.3, .2); } dot(x, th.kerb, 7.2, -2.7, 2.7); dot(x, deep, 7.2, -2.7, 2.4); dot(x, light, 6.8, -3, 1.6);
    rect(x, th.road, -11.4, 1.4, 9.2, 5, .8); for (let i = 0; i < 5; i++) run(x, '#FFFFFF', .1, [[-10.6 + i * 1.9, 1.8], [-10.6 + i * 1.9, 6]]);
  });
  // 鐵路：碎石、枕木、兩條鐵軌
  const off = (P, d, closed = 1) => P.map((p, k) => { const a = P[closed ? (k + P.length - 1) % P.length : Math.max(0, k - 1)], b = P[closed ? (k + 1) % P.length : Math.min(P.length - 1, k + 1)], u = b[0] - a[0], v = b[1] - a[1], l = hypot(u, v) || 1; return [p[0] - v / l * d, p[1] + u / l * d]; });
  run(x, th.night ? '#5A5570' : '#CFC4B4', 1.96, RAIL, { close: 1 }); for (const t of [-.47, .47]) { run(x, '#8A6A54', .7, off(RAIL, t), { close: 1, dash: [.12, .3] }); for (const d of [-.2, .2]) run(x, '#6F7486', .08, off(RAIL, t + d), { close: 1 }); }
  // 高架底下的影子
  x.globalAlpha = .13; run(x, '#20184A', .8, off(METRO, -.5), { close: 1 }); run(x, '#20184A', .9, [[HSR[0][0] + .5, HSR[0][1] - .4], [HSR[1][0] + .5, HSR[1][1] - .4]]); x.globalAlpha = 1;
  // 馬路：先鋪完全部的路緣，再鋪路面，接起來才沒有縫。過海的那兩段是橋
  for (const w of WAYS) run(x, th.kerb, 1.18, w); run(x, th.kerb, 1.5, LOOP, { close: 1 }); for (const w of WAYS) run(x, th.road, .98, w); run(x, th.road, 1.28, LOOP, { close: 1 }); for (const w of WAYS) run(x, th.dash, .06, w, { dash: [.34, .3] }); run(x, th.dash, .07, LOOP, { close: 1, dash: [.44, .38] });
}
