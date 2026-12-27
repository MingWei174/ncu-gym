// 小中、阿央、畢聯會兩個人、阿粗和小依的頭髮，還有大家共用的筆。石曜辰、花令月的髮型在 coif.js。都用同一套做：頭皮、從髮旋往下包住整個頭的後髮、順著臉頰彎的鬢角、前面三到五片寬的瀏海。髮尾是圓的，光環由 figure.js 照頭的仰角畫一圈，不靠貼圖
import { egg, limb, mix, pic, ring, strand } from './figure.js';
import { G, W } from './cast.js';

const { sin, cos, abs, sign, PI } = Math, INK = '#2A1B2E', css = (c, a = 1) => `rgba(${mix(c, c, 0).map(v => Math.round(v * 255)).join()},${a})`, hex = c => '#' + mix(c, c, 0).map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
export const both = f => [-1, 1].flatMap(f);
// 一束的顏色：髮根深、髮尾淡，中間只有幾條很淡的線。tip：髮尾要染成別的顏色就給
export const soft = ([a, b, c], tip, deep = 0) => pic(`soft-${a}${b}${tip || ''}${deep}`, 64, 192, (x, w, h) => {
  const k = v => css(deep ? mix(v, INK, deep) : v), g = x.createLinearGradient(0, h, 0, 0); [[0, mix(a, INK, .16)], [.3, a], [.72, mix(a, b, .6)], [1, tip || b]].forEach(([p, v]) => g.addColorStop(p, k(v))); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) { const X = (i + .5) * w / 7, q = x.createLinearGradient(0, h, 0, 0); q.addColorStop(0, css(mix(a, INK, .3), .3)); q.addColorStop(1, css(mix(a, INK, .3), 0)); x.strokeStyle = i % 2 ? q : css(c, .12); x.lineWidth = i % 2 ? 2.4 : 3; x.beginPath(); x.moveTo(X, h); x.quadraticCurveTo(X + (i % 2 ? 3 : -3), h / 2, X, 0); x.stroke(); }
});
// 頭皮上的一點：a 繞一圈的角度（0 正面、90 右邊），e 仰角，r 多遠。臉變寬了，左右也跟著寬
export const on = (a, e, r) => { const q = a * PI / 180, w = e * PI / 180; return [sin(q) * cos(w) * r * 1.06, .1 + sin(w) * r, -.08 + cos(q) * cos(w) * r]; };
// 原本的臉比較窄，頭髮貼著窄一點的頭
const at0 = (a, e, r) => { const q = a * PI / 180, w = e * PI / 180; return [sin(q) * cos(w) * r * 1.02, .13 + sin(w) * r, -.09 + cos(q) * cos(w) * r]; };
const ang = a => [sin(a * PI / 180), cos(a * PI / 180)];
// 頭髮的筆：C 是頭。L 是 [髮根, 髮尾, 反光]。shine 是頭上那圈反光多亮
export function brush(C, L, shine = .9) {
  const O = { skip: 0, hair: 1, halo: { m: C, c: L[2], k: shine }, line: hex(mix(L[0], INK, .62)) }, wrap = soft(L);
  // 一片：p 起點、v 彎的地方、q 髮尾、w 多寬。round 小一點尾巴越圓，late 大一點越晚收，wave 是往旁邊甩多少
  const lock = (m, p, v, q, w, o = {}) => strand(m, p, v, q, w, L[0], { ...O, wrap, start: .62, late: 5, flat: .32, shape: [o.round || .5, o.wave || 0, o.turns || 2.6], ...o });
  const scalp = (s = [.75, .8, .75], y = .1, cut = .2) => egg(G(C, 0, y, -.08, -6), s, L[0], { ...O, clip: [0, -.62, .78, cut] });
  // 從髮旋出來、繞過頭最寬的地方再垂下去的一片：a 方向，l 垂多長，[rx, rz] 髮尾收多窄，bulge 頭最寬那裡離多遠
  const fall = (m, a, l, w, o = {}) => { const [X, Z] = ang(a), g = o.gust || 0, [rx, rz] = o.in || [.8, .62]; return lock(m, on(a, o.from || 76, .74), [X * (o.bulge || .98) + g * .3, o.mid ?? .02, Z * (o.bulge || .98) * .86 - .1], [X * rx + g * 1.6, -l, Z * rz - .14], w, { start: .5, ...o }); };
  // 頭頂那一層：從髮旋蓋下來，髮尾落在仰角 e 的地方
  const cap = (a, e, w, o = {}) => { const q = on(a, e, o.r || .95), g = o.gust || 0; return lock(C, on(a, 82, .76), on(a, o.via || 46, .95), [q[0] + g, q[1], q[2]], w, { start: .5, late: 4.4, ...o }); };
  // 瀏海：a 方向，髮尾落在 q，多寬
  const bang = (a, q, w, o = {}) => lock(C, on(o.from ?? a * .6, 78, .72), on(o.via ?? a * .98, o.high || 40, o.lift || .87), [q[0] + (o.gust || 0) * .5, q[1], q[2]], w, { late: 6, ...o });
  return { O, lock, scalp, fall, cap, bang, line: O.line };
}
const sway = (t, wd, k = .05) => sin(t * W) * k + wd, dark = (L, k = .2) => hex(mix(L[0], INK, k));
export const HAIR = {
  // 蓬鬆的長捲髮：後面兩層，髮尾往裡面捲；瀏海五片，往兩邊分
  wave: (C, L, t, wd, K) => { const gust = sway(t, wd), B = brush(C, L), { lock, fall, bang, O } = B, g = { gust }; return [B.scalp(),
    limb(K, [0, .0, -.4], .5, [gust * .6, -1.02, -.5], .42, dark(L), { ...O, S: [1.24, 1, .62], halo: 0 }),
    ...[[150, 1.6], [-150, 1.62], [180, 1.7]].map(([a, l]) => fall(K, a, l, .34, { ...g, from: 40, in: [.66, .6], late: 6, wave: sign(a) * .08, turns: 6 })),
    ...[[180, 1.34, 0], [-138, 1.3, -1], [138, 1.26, 1], [-104, 1.36, -1], [104, 1.4, 1]].map(([a, l, k]) => fall(K, a, l, .4, { ...g, in: [.9, .74], bulge: 1.04, late: 6.4, wave: k * .09, turns: 6.6 })),
    ...both(k => lock(C, on(k * 72, 58, .66), [k * .83, -.02, .34], [k * .6 + gust * .8, -.84, .5], .15, { start: .4, late: 6, wave: k * .05, turns: 6 })),
    bang(-60, [-.69, -.08, .46], .22, { ...g, wave: -.03 }), bang(62, [.71, -.12, .43], .22, { ...g, wave: .03 }), bang(-34, [-.5, .06, .64], .27, { ...g, wave: -.05 }), bang(37, [.53, .04, .62], .26, { ...g, wave: .05 }), bang(3, [-.04, .12, .75], .27, { ...g, from: 14, wave: -.06 }),
    lock(C, [.02, .84, -.04], [.0, 1.12, .02], [.3, 1.08 + gust * .5, .12], .065, { late: 2.4, bow: 1, halo: 0 }), lock(C, [-.02, .84, -.08], [-.1, 1.0, -.06], [-.24, .98 + gust * .3, .04], .045, { late: 2.4, bow: 1, halo: 0 })]; },
  // 清爽的短髮：一片一片比較寬，尾巴收尖一點點（不是圓的，才不會像香菇），後腦蓬、貼著脖子收進去；瀏海五片往右邊撥，中間那片最長
  spike: (C, L, t, wd) => { const gust = sway(t, wd * .6, .022), B = brush(C, L), { lock, fall, cap, bang, O } = B, g = { gust, round: .92 }; return [B.scalp([.74, .8, .75]), egg(G(C, 0, -.04, -.2), [.6, .5, .5], dark(L), { ...O, halo: 0 }),
    ...[[180, .66, .32], [-146, .6, .3], [146, .62, .3], [-116, .42, .24], [116, .44, .24]].map(([a, l, r], i) => fall(C, a, l, r, { ...g, in: [.7, .56], bulge: .86, mid: .08, late: 2.8, wave: i % 2 ? .06 : -.06 })),
    ...both(k => lock(C, on(k * 80, 56, .66), [k * .77, .0, .2], [k * .7 + gust * .4, -.42, .3], .13, { start: .4, late: 2.8, round: .92 })),
    ...[[-166, -4, .33], [140, 0, .32], [-134, 4, .3], [-108, 10, .28], [106, 6, .28], [176, 14, .3], [80, 14, .24], [-78, 18, .24]].map(([a, e, r], i) => cap(a, e, r, { ...g, r: i > 5 ? .99 : .97 + (i % 2) * .05, late: 2.9, wave: i % 2 ? .08 : -.06 })),
    ...[[-128, 34, .24, 1.06], [150, 36, .24, 1.05], [60, 40, .2, 1.03]].map(([a, e, r, d]) => ({ ...cap(a, e, r, { ...g, r: d, via: 62, late: 2.4, wave: .08 }), bow: 1 })),
    bang(-60, [-.74, -.1, .44], .2, { ...g, from: -26, late: 3.2 }), bang(64, [.8, -.02, .36], .21, { ...g, from: 34, late: 3.2, wave: .05 }), bang(42, [.7, .02, .54], .23, { ...g, from: 18, late: 3.2, wave: .07 }), bang(-34, [-.38, -.04, .72], .25, { ...g, from: -26, late: 3.2, wave: .08 }), bang(18, [.4, .1, .72], .22, { ...g, from: 2, late: 3.2, wave: .08 }), bang(-8, [.03, -.03, .79], .24, { ...g, from: -14, late: 3.2, wave: .09 }),
    lock(C, on(20, 84, .78), [.08, 1.06, -.06], [.36, 1.04, .0], .13, { late: 2.2, round: 1, bow: 1, halo: 0 }), lock(C, on(-30, 84, .78), [-.14, 1.04, -.1], [-.42, .98, -.08], .12, { late: 2.2, round: 1, bow: 1, halo: 0 })]; },
};
// ---------- 畢聯會的兩個人維持原來的畫法：一束一束尖尾巴，反光畫在貼圖上 ----------
// 一束頭髮的顏色：髮根深、中間一道反光、髮尾淡，還有一絲一絲的線。band 是反光在哪一段（0 髮根、1 髮尾）
const tress = ([a, b, c], band, deep = 0) => pic(`tress-${a}${b}${c}${band}${deep}`, 96, 256, (x, w, h) => {
  const Y = s => h * (1 - s), k = v => css(deep ? mix(v, INK, deep) : v), g = x.createLinearGradient(0, h, 0, 0); [[0, mix(a, INK, .4)], [.2, a], [.55, mix(a, b, .3)], [1, b]].forEach(([p, v]) => g.addColorStop(p, k(v))); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { x.strokeStyle = i % 3 ? css(mix(a, INK, .5), .3) : css(c, .3); x.lineWidth = i % 3 ? 2 : 1.4; const X = (i + .5) * 6; x.beginPath(); x.moveTo(X, h); x.quadraticCurveTo(X + (i % 2 ? 4 : -4), h / 2, X, 0); x.stroke(); }
  if (band) { x.fillStyle = css(c, deep ? .4 : .9); x.beginPath(); for (let i = 0; i <= 24; i++) x.lineTo(i * 4, Y(band + .07 + (i % 2 ? .035 : 0))); for (let i = 24; i >= 0; i--) x.lineTo(i * 4, Y(band - (i % 2 ? .06 : .015))); x.fill(); }
});
// 頭皮：從髮旋往下一絲一絲，斜上方一圈反光
const crown = ([a, b, c]) => pic(`scalp-${a}${c}`, 512, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, css(mix(a, INK, .4))); g.addColorStop(.22, css(a)); g.addColorStop(1, css(mix(a, b, .3))); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.strokeStyle = i % 3 ? css(mix(a, INK, .5), .3) : css(c, .26); x.lineWidth = 2; x.beginPath(); x.moveTo(i * 5.7, 0); x.lineTo(i * 5.7 + (i % 2 ? 5 : -5), h); x.stroke(); } x.fillStyle = css(c, .9); x.beginPath(); for (let i = 0; i <= 64; i++) x.lineTo(i * 8, 66 + (i % 2 ? 0 : 9)); for (let i = 64; i >= 0; i--) x.lineTo(i * 8, 80 + (i % 2 ? 17 : 0)); x.fill(); });
// 及胸的長直髮：外層深、裡層透出一點紫；空氣瀏海、臉旁兩撮。頭上的小學士帽在 human.js 的 PIN
HAIR.sleek = (C, L, t, wd, K) => { const w = sin(t * W) * .05 + wd, O = { skip: 0, hair: 1 }, A = { wrap: tress(L, .24) }, B = { wrap: tress(['#4A2E8A', '#A67BF0', '#E3CCFF'], .3) }, D = { wrap: tress(L, .46) }, f = (a, v, q, r, o) => strand(C, at0(a, 74, .6), v, q, r, L[0], { ...O, ...o }); return [
  egg(G(C, 0, .15, -.08, -6), [.72, .71, .71], L[0], { ...O, wrap: crown(L), clip: [0, -.62, .78, .17] }), limb(K, [0, .0, -.32], .45, [w * .7, -1.34, -.4], .36, mix(L[0], INK, .3), { S: [1.12, 1, .48], ...O }),
  ...[180, -150, 150, -122, 122, -100, 100].map((a, i) => { const q = a * PI / 180, X = sin(q), Z = cos(q), l = 1.98 - (i % 3) * .1; return strand(K, at0(a, 60, .66), [X * .62 + w * .5, -.7, Z * .5 - .2], [X * .54 + w * 1.7, -l, Z * .44 - .3], .26, L[0], { ...O, ...B, late: 5 }); }),
  ...[-168, 168, -141, 141, -116, 116, -92, 92].map((a, i) => { const q = a * PI / 180, X = sin(q), Z = cos(q), l = 1.62 - (i % 3) * .1; return strand(K, at0(a, 76, .7), [X * .79 + w * .4, -.26, Z * .72 - .12], [X * .63 + w * 1.3, -l, Z * .54 - .28], .25, L[0], { ...O, ...A, late: 5 }); }),
  ...both(k => [f(k * 74, [k * .69, -.3, .24], [k * .48 + w, -1.56, .46], .15, { ...A, late: 5 }), f(k * 64, [k * .67, -.12, .35], [k * .4 + w * .9, -1.22, .58], .085, { ...B, late: 5 }), f(k * 54, [k * .665, .06, .42], [k * .62, -.52, .52], .095, { ...D, late: 4 })]),
  ...[[-50, [-.6, -.04, .52], .16], [-37, [-.47, .0, .67], .14], [-24, [-.31, .05, .75], .13], [-11, [-.14, .02, .8], .13], [2, [.03, .06, .81], .125], [15, [.2, .02, .785], .13], [28, [.34, .03, .735], .14], [41, [.48, -.03, .665], .17], [53, [.61, -.06, .51], .17]].map(([a, q, r]) => strand(C, at0(a, 76, .6), at0(a, 36, .82), q, r, L[0], { ...O, ...D, late: 3.4 })),
  ...[[-30, [-.4, -.05, .71], .035], [-4, [-.05, -.05, .82], .035], [22, [.29, -.06, .76], .035]].map(([a, q, r]) => strand(C, at0(a, 70, .66), at0(a, 34, .85), q, r, L[1], { ...O, ...D }))]; };
// 側分短髮，後頸留長一點（狼尾）：瀏海從右邊分開，左邊那幾撮往裡面勾，耳朵上一個金耳環
HAIR.comma = (C, L, t, wd) => { const w = sin(t * W) * .03 + wd * .8, O = { skip: 0, hair: 1 }, A = { wrap: tress(L, .46) }, B = { wrap: tress([L[0], L[0], L[1]], .3, .3) }, D = { wrap: tress(L, .4) }, V = { wrap: tress(['#4A2E8A', '#8E5FD6', '#D9C2FF'], .4) }, f = (a, e, v, q, r, o) => strand(C, at0(a, e, .6), v, q, r, L[0], { ...O, ...o }), P0 = at0(16, 74, .7); return [
  egg(G(C, 0, .14, -.09, -8), [.72, .7, .71], L[0], { ...O, wrap: crown(L), clip: [0, -.6, .8, .2] }), egg(G(C, 0, -.12, -.26), [.56, .5, .4], mix(L[0], INK, .4), O),
  ...[180, -160, 160, -138, 138].map((a, i) => { const q = a * PI / 180, X = sin(q), Z = cos(q); return f(a, 50, [X * .7 + w * .4, -.42, Z * .66 - .12], [X * .86 + w * 1.6 + (i % 2 ? -.08 : .08), -1.12 + (i % 3) * .14, Z * .5 - .3], .19, { ...V, late: 2.4 }); }),
  ...both(k => [f(k * 132, 64, at0(k * 132, 2, .81), [k * .6 + w, -.56, -.44], .26, B), f(k * 104, 64, at0(k * 104, 4, .8), [k * .74 + w, -.44, -.1], .23, B), f(k * 80, 64, at0(k * 80, 6, .79), [k * .7 + w * .5, -.32, .2], .17, D), f(k * 68, 64, at0(k * 68, 10, .8), [k * .665, -.26, .36], .09, D)]),
  ...[[-172, [-.1, .1, -1.0]], [172, [.3, .02, -.96]], [-140, [-.66, .04, -.78]], [140, [.76, -.02, -.7]], [-108, [-.95, .02, -.24]], [108, [.96, .0, -.22]]].map(([a, q], i) => strand(C, at0(a, 84, .62), at0(a, 38, .87), [q[0] + w, q[1], q[2]], .25, L[0], { ...O, ...A, late: 2.6 })),
  ...[[-96, [-.96, .3, .14], .2], [-70, [-.88, .22, .46], .19], [82, [.94, .26, .2], .2], [58, [.84, .24, .5], .18], [120, [.72, .78, -.46], .2], [-124, [-.7, .82, -.44], .2], [160, [.26, .92, -.7], .2], [-160, [-.28, .94, -.68], .2]].map(([a, q, r], i) => strand(C, at0(a * .7 + 6, 84, .6), at0(a, 56, .86), [q[0] + w, q[1], q[2]], r, L[0], { ...O, ...(i % 3 ? A : D), bow: i > 5 ? 1 : 0, late: 2 })),
  ...[[[-.34, .6, .64], [-.8, .06, .5], .2], [[-.24, .56, .73], [-.62, -.1, .56], .19], [[-.12, .54, .77], [-.36, -.06, .76], .17], [[-.02, .52, .8], [-.14, .02, .85], .13], [[.5, .56, .58], [.84, .08, .38], .19], [[.42, .54, .66], [.7, -.06, .5], .17], [[.34, .54, .72], [.44, .02, .74], .15], [[.22, .52, .78], [.24, .16, .83], .11]].map(([v, q, r]) => strand(C, P0, v, [q[0] + w * .5, q[1], q[2]], r, L[0], { ...O, ...D, late: 2.3 })),
  strand(C, P0, [-.2, .5, .81], [.02, -.02, .84], .05, L[1], { ...O, ...D }), strand(C, at0(6, 86, .7), [.1, 1.0, .1], [-.16, 1.06, .34], .05, L[0], { ...O, ...A, bow: 1 }), strand(C, at0(20, 86, .7), [.3, .98, .04], [.46, 1.0, .3], .04, L[0], { ...O, ...A, bow: 1 }),
  ring(G(C, .68, -.27, .07, 0, 90, 90), [.05, .015, .05], '#F6C64A', { skip: 0, gloss: .9 }), limb(C, [.69, -.33, .08], .012, [.69, -.42, .08], .028, '#F6C64A', { skip: 0, gloss: .9 })]; };
// ---------- 成為小行星的兩個人 ----------
// 阿粗：耳朵上面推短、頭頂留長蓋下來的蓬鬆短髮，瀏海鬆鬆地從中間偏右撥開，剛好碰到墨鏡
HAIR.mop = (C, L, t, wd) => { const gust = sway(t, wd * .7, .024), B = brush(C, L), { lock, fall, cap, bang, O } = B, g = { gust, round: .72 }; return [B.scalp([.735, .8, .74]), egg(G(C, 0, -.1, -.24), [.56, .46, .46], dark(L), { ...O, halo: 0 }),
  ...both(k => [egg(G(C, k * .5, .1, -.1, 0, k * 6), [.15, .26, .3], dark(L, .08), { ...O, halo: 0 }), lock(C, on(k * 82, 40, .66), [k * .72, .04, .2], [k * .655, -.26, .27], .075, { start: .5, late: 2.6, round: 1 })]),   // 兩側推短的那一層和鬢角
  ...[[180, .42, .33], [-150, .36, .31], [150, .38, .31]].map(([a, l, r], i) => fall(C, a, l, r, { ...g, in: [.6, .52], bulge: .88, mid: .16, late: 3, wave: i % 2 ? .05 : -.05 })),
  ...[[-168, 2, .33, .92], [150, 4, .32, .92], [-136, 8, .31, .9], [-108, 8, .3, .855], [110, 6, .3, .855], [178, 20, .33, .97], [-84, 6, .25, .83], [84, 4, .25, .83]].map(([a, e, r, d], i) => cap(a, e, r, { ...g, r: d, late: 3.4, wave: i % 2 ? .06 : -.05 })),
  ...[[-150, 40, .26], [160, 38, .26]].map(([a, e, r]) => ({ ...cap(a, e, r, { ...g, r: .965, via: 66, late: 3, wave: .05 }), bow: 1 })),
  // 瀏海：一片一片寬窄不一，中間偏右空一點點，兩邊蓋到墨鏡的角
  bang(-66, [-.74, -.1, .42], .2, { ...g, from: -14, late: 3.6, wave: -.05 }), bang(-48, [-.6, -.02, .6], .22, { ...g, from: -8, late: 3.4, wave: -.06 }), bang(-27, [-.4, .05, .74], .21, { ...g, from: -2, late: 3.2, wave: -.07 }), bang(-8, [-.15, .1, .82], .17, { ...g, from: 6, late: 2.8, wave: -.07 }), bang(24, [.33, .11, .77], .18, { ...g, from: 16, late: 2.9, wave: .07 }), bang(44, [.58, .02, .62], .21, { ...g, from: 20, late: 3.2, wave: .07 }), bang(64, [.75, -.08, .42], .2, { ...g, from: 26, late: 3.6, wave: .05 }), bang(6, [.07, -.03, .85], .055, { ...g, from: 10, late: 2.4, wave: .06 }), bang(-18, [-.26, -.02, .8], .05, { ...g, from: 0, late: 2.4, wave: -.05 }),
  lock(C, on(30, 78, .82), [.16, .98, .06], [.4, .94, .14], .1, { late: 2.2, round: 1, bow: 1, halo: 0 }), lock(C, on(-40, 78, .82), [-.16, .98, .0], [-.42, .92, .08], .09, { late: 2.2, round: 1, bow: 1, halo: 0 }), lock(C, on(150, 80, .82), [.06, 1.0, -.2], [.2, .96, -.46], .09, { late: 2.2, round: 1, bow: 1, halo: 0 })]; };
// 小依：鬆鬆地往後紮一個低低的髮髻，掉幾根碎髮；瀏海中分往兩邊彎，耳朵前面兩束長的
HAIR.loose = (C, L, t, wd, K) => { const gust = sway(t, wd), B = brush(C, L), { lock, fall, bang, O } = B, g = { gust }, N = G(C, .1, -.36, -.8); return [B.scalp([.745, .83, .76]), egg(G(C, 0, -.08, -.24), [.6, .5, .5], dark(L, .1), { ...O, halo: 0 }),
  // 往後收到髮髻的幾片：從頭頂繞過耳朵上面
  ...both(k => [lock(C, on(k * 50, 80, .82), [k * .78, .52, -.22], [k * .16 + .06, -.22, -.88], .3, { start: .7, late: 8, wave: k * .02, turns: 3 }), lock(C, on(k * 72, 58, .78), [k * .84, .1, -.26], [k * .14 + .08, -.36, -.84], .24, { start: .7, late: 8 }), lock(C, on(k * 130, 70, .82), [k * .5, .5, -.8], [k * .1 + .08, -.22, -.92], .27, { start: .7, late: 8 })]), lock(C, on(180, 74, .82), [0, .46, -.98], [.08, -.24, -.96], .3, { start: .7, late: 8 }),
  // 髮髻：一圈一圈繞起來，尾巴翹出來三撮
  egg(G(N, 0, 0, -.12, 0, 0, 14), [.33, .29, .25], L[0], { ...O, wrap: soft(L), bow: 1 }), ring(G(N, .0, .0, -.22, 78, 0, 10), [.2, .085, .17], L[1], { ...O, halo: 0, bow: 1 }), ring(G(N, .02, .02, -.1, 60, 20, 30), [.3, .07, .25], L[0], { ...O, bow: 1 }), ...[[.3, .24, .1], [-.3, .2, .08], [.24, -.34, .09]].map(([a, b, r]) => lock(N, [a * .4, b * .4, -.2], [a * .9, b * .9, -.26], [a * 1.5 + gust * .5, b * 1.5, -.18], r, { late: 2.2, round: .9, halo: 0, bow: 1 })),
  ...both(k => [lock(C, on(k * 72, 58, .68), [k * .8, -.08, .34], [k * .56 + gust * 1.2, -.98, .5], .11, { start: .4, late: 5, wave: k * .07, turns: 5 }), lock(C, on(k * 80, 52, .7), [k * .8, -.2, .2], [k * .68 + gust * 1.4, -.8, .28], .055, { start: .4, late: 4, wave: k * -.06, turns: 5, halo: 0 })]),
  bang(-60, [-.73, -.26, .42], .19, { ...g, from: -8, late: 4.6, wave: -.06 }), bang(60, [.73, -.22, .42], .19, { ...g, from: 14, late: 4.6, wave: .06 }), bang(-40, [-.6, -.02, .6], .21, { ...g, from: -4, late: 4.2, wave: -.08 }), bang(42, [.61, .0, .58], .21, { ...g, from: 12, late: 4.2, wave: .08 }), bang(-18, [-.38, .15, .73], .17, { ...g, from: 2, late: 3.6, wave: -.08 }), bang(22, [.43, .16, .7], .17, { ...g, from: 6, late: 3.6, wave: .08 }), bang(-4, [-.1, .06, .83], .045, { ...g, from: 2, late: 2.4, wave: -.05 }), bang(10, [.17, .04, .82], .04, { ...g, from: 4, late: 2.4, wave: .06 }),
  lock(C, on(24, 78, .82), [.12, .97, .0], [.3, .98, .1], .05, { late: 2.2, bow: 1, halo: 0 })]; };
