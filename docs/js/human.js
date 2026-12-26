// 兩個動漫風的中大學生：小中和阿央。骨架跟夥伴一樣交出 f.A 那些位置，所以每個姿勢、每件衣服都通用；全程平塗加描邊（DOGS 的 toon）
import { G, LOOP, W } from './cast.js';
import { at, egg, limb, mix, mul, pic, ring, spot, strand } from './figure.js';
import { add, dir, len, sub, unit } from './rig.js';

const TAU = Math.PI * 2, S0 = { skip: 0 }, GOWN = '#34323F', FOLD = '#23212C', WHITE = '#F4F3FA', part = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), size = k => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1], both = f => [-1, 1].flatMap(f);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dots = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
// 膝蓋：大腿、小腿一樣長，往前彎
const knee = (H, F, L) => { const d = sub(F, H), l = Math.min(len(d), L * 2 - .002), u = unit(d), n = unit(add([0, .3, 1], u, -dots([0, .3, 1], u))); return add(add(H, u, l / 2), n, Math.sqrt(Math.max(0, L * L - l * l / 4))); };

// ---------- 臉：整張用畫的，貼在頭的正面。眼睛、嘴巴每種組合只畫一次 ----------
const INK = '#221A2B';
function face(who, eye, mouth, talk) {
  const F = who.girl, key = `face-${who.id}-${eye}-${mouth}-${talk}`; return pic(key, 512, 512, x => {
    x.lineCap = x.lineJoin = 'round'; const P = (s, w, f) => { x.strokeStyle = s; x.lineWidth = w; x.beginPath(); f(); x.stroke(); }, fill = (s, f) => { x.fillStyle = s; x.beginPath(); f(); x.fill(); };
    for (const k of [-1, 1]) {   // 腮紅
      const g = x.createRadialGradient(256 + k * 128, 322, 0, 256 + k * 128, 322, 44); g.addColorStop(0, `rgba(255,120,120,${F ? .5 : .3})`); g.addColorStop(1, 'rgba(255,120,120,0)'); x.fillStyle = g; x.fillRect(256 + k * 128 - 44, 278, 88, 88);
      if (F || eye === 'joy') for (let i = 0; i < 3; i++) P('rgba(226,84,96,.6)', 4, () => { x.moveTo(256 + k * 128 - 15 + i * 13, 328); x.lineTo(256 + k * 128 - 7 + i * 13, 314); });
    }
    for (const k of [-1, 1]) {
      x.save(); x.translate(256 + k * 94, F ? 268 : 266); x.scale(k, 1); const w = F ? 47 : 45, h = F ? 45 : 33, shut = eye === 'sleep', joy = eye === 'joy' || (eye === 'wink' && k > 0);
      // 眉毛
      const by = (F ? -76 : -62) + (eye === 'star' || mouth === 'o' ? -10 : 0), tilt = eye === 'mad' ? 17 : eye === 'sad' ? -15 : F ? -3 : 7; P(who.hair, F ? 7.5 : 12, () => { x.moveTo(-34, by + tilt); x.quadraticCurveTo(4, by - 13, 45, by + 4 - tilt * .4); });
      if (shut || joy) { const s = joy ? -1 : 1; P(INK, F ? 10 : 9, () => { x.moveTo(-w * .86, s * -4 + 6); x.quadraticCurveTo(0, s * 32 + 6, w * .92, s * -6 + 6); }); if (F) for (const [a, b] of [[.92, 1.24], [.68, 1.02]]) P(INK, 5, () => { x.moveTo(w * a, joy ? 9 : 4); x.lineTo(w * b, joy ? 17 : 13); }); x.restore(); continue; }
      const lid = () => { x.moveTo(-w * .9, h * .1); x.bezierCurveTo(-w * .72, -h * 1.12, w * .5, -h * 1.3, w * .98, -h * .28); }, low = () => { x.bezierCurveTo(w * .86, h * .74, w * .34, h * 1.0, -w * .06, h * .98); x.bezierCurveTo(-w * .5, h * .96, -w * .82, h * .62, -w * .9, h * .1); };
      x.save(); x.beginPath(); lid(); low(); x.closePath(); x.fillStyle = '#FFFFFF'; x.fill(); x.clip();
      const ix = -1, rx = F ? 32 : 26, ry = F ? 44 : 34, g = x.createLinearGradient(0, -ry, 0, ry); who.iris.forEach((c, i) => g.addColorStop(i / (who.iris.length - 1), c)); fill(INK, () => x.ellipse(ix, 0, rx + 3, ry + 3, 0, 0, 7)); fill(g, () => x.ellipse(ix, 0, rx, ry, 0, 0, 7));
      fill('rgba(26,16,34,.9)', () => x.ellipse(ix, -2, rx * .42, ry * .46, 0, 0, 7)); x.globalAlpha = .5; fill(who.iris.at(-1), () => x.ellipse(ix, ry * .56, rx * .6, ry * .26, 0, 0, 7)); x.globalAlpha = 1;
      fill('rgba(40,24,60,.34)', () => { x.rect(-w, -h * 1.4, w * 2, h * .9); });   // 上眼瞼的影子
      if (eye === 'star') { for (const [a, b, r] of [[0, -4, 26], [14, 20, 9]]) fill('#FFF3B8', () => { for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4, d = i % 2 ? r * .34 : r; x.lineTo(a + Math.sin(q) * d, b - Math.cos(q) * d); } }); }
      else { fill('#FFFFFF', () => x.ellipse(k * -11, -ry * .38, rx * .34, ry * .26, -.3, 0, 7)); fill('rgba(255,255,255,.92)', () => x.ellipse(k * 11, ry * .42, rx * .17, ry * .13, 0, 0, 7)); }
      x.restore();
      P(INK, F ? 12 : 11, () => { x.moveTo(-w * .92, h * .02); x.bezierCurveTo(-w * .72, -h * 1.16, w * .5, -h * 1.34, w * 1.04, -h * .3); }); if (F) { for (const [a, b, c, d] of [[1.02, -.34, 1.36, -.66], [.92, -.62, 1.2, -1.0]]) P(INK, 7, () => { x.moveTo(w * a, h * b); x.lineTo(w * c, h * d); }); } else P(INK, 8, () => { x.moveTo(w * 1.0, -h * .34); x.lineTo(w * 1.18, -h * .5); });
      P('rgba(90,50,60,.75)', 3.4, () => { x.moveTo(w * .8, h * .62); x.quadraticCurveTo(w * .3, h * 1.06, -w * .36, h * .98); }); P('rgba(150,84,74,.6)', 3.2, () => { x.moveTo(-w * .5, -h * 1.2); x.quadraticCurveTo(w * .1, -h * 1.56, w * .8, -h * 1.02); });
      if (eye === 'sad') fill('#9ED8FF', () => { x.ellipse(w * .5, h * 1.15, 7, 11, .3, 0, 7); });
      x.restore();
    }
    P('rgba(176,92,74,.8)', 5, () => { x.moveTo(F ? 253 : 251, 330); x.lineTo(261, 340); x.lineTo(255, 343); });   // 鼻子
    const my = 382, lip = '#9A3A44', open = (w, h, teeth) => { x.save(); x.beginPath(); x.moveTo(256 - w, my - 6); x.quadraticCurveTo(256, my + 5, 256 + w, my - 6); x.quadraticCurveTo(256 + w * .86, my + h, 256, my + h); x.quadraticCurveTo(256 - w * .86, my + h, 256 - w, my - 6); x.closePath(); x.fillStyle = '#7E2436'; x.fill(); x.clip(); fill('#F58A8C', () => x.ellipse(256, my + h + 3, w * .62, h * .5, 0, 0, 7)); if (teeth) fill('#FFFFFF', () => x.rect(256 - w, my - 14, w * 2, 19)); x.restore(); P(INK, 5, () => { x.moveTo(256 - w - 3, my - 8); x.quadraticCurveTo(256, my + 5, 256 + w + 3, my - 8); }); };
    if (mouth === 'grin') open(F ? 34 : 36, F ? 38 : 33, 1); else if (mouth === 'o' || talk > 1) { fill('#7E2436', () => x.ellipse(256, my + 4, 15, 20, 0, 0, 7)); fill('#F58A8C', () => x.ellipse(256, my + 14, 9, 8, 0, 0, 7)); } else if (talk) open(20, 17); else if (mouth === 'flat') P(lip, 6, () => { x.moveTo(236, my); x.lineTo(276, my); }); else if (mouth === 'sad') P(lip, 6, () => { x.moveTo(234, my + 8); x.quadraticCurveTo(256, my - 10, 278, my + 8); }); else if (mouth === 'tongue') { open(28, 26); fill('#F58A8C', () => x.ellipse(256, my + 24, 14, 16, 0, 0, 7)); } else P(lip, 6, () => { x.moveTo(F ? 234 : 236, my - 4); x.quadraticCurveTo(256, my + (F ? 12 : 9), F ? 278 : 284, my - (F ? 5 : 9)); });
  });
}
// 頭髮：一頂帽子加一束一束往尖端收的髮束。頭頂一圈天使光環是貼上去的
const shine = c => pic(`hair-${c}`, 512, 256, x => { x.fillStyle = c; x.fillRect(0, 0, 512, 256); const hi = `rgb(${mix(c, '#A9B4E6', .5).map(v => Math.round(v * 255))})`; x.fillStyle = hi; x.beginPath(); for (let i = 0; i <= 64; i++) x.lineTo(i * 8, 62 + (i % 2 ? 0 : 13) + 5 * Math.sin(i)); for (let i = 64; i >= 0; i--) x.lineTo(i * 8, 80 + (i % 2 ? 17 : 0) + 4 * Math.cos(i * 1.7)); x.fill(); });
// 頭皮上的一點：a 繞一圈的角度（0 是正面、90 是右邊），e 仰角，r 離中心多遠
const on = (a, e, r) => { const q = a * Math.PI / 180, w = e * Math.PI / 180; return [Math.sin(q) * Math.cos(w) * r * 1.02, .13 + Math.sin(w) * r, -.09 + Math.cos(q) * Math.cos(w) * r]; };
const HAIR = {
  boy: (C, c, t) => { const w = Math.sin(t * W) * .025, d = mix(c, '#0E0C16', .42), L = mix(c, '#5A5F86', .3), O = { ...S0, hair: 1 }, fall = (a, tip, r, s, e = 34, m = .8) => strand(C, on(a, 74, .62), on(a, e, m), tip, r, s, O); return [
    egg(G(C, 0, .13, -.09, -8), [.71, .69, .7], c, { wrap: shine(c), clip: [0, -.6, .8, .2], ...S0, hair: 1 }), egg(G(C, 0, -.1, -.24), [.57, .54, .42], d, { ...S0, hair: 1 }),
    ...both(k => [fall(k * 156, [k * .26, -.66, -.54], .3, k > 0 ? c : d, 8, .76), fall(k * 128, [k * .54, -.58 + w, -.34], .29, k > 0 ? d : c, 8, .76), fall(k * 100, [k * .7, -.5 - w, -.06], .26, c, 8, .76), fall(k * 78, [k * .69, -.34 + w, .24], .21, L, 12, .77)]), fall(180, [0, -.72, -.58], .28, d, 6, .76),
    ...[[-62, [-.7, -.12, .4], .2], [-44, [-.55, .04, .6], .2], [-26, [-.4, .1, .72], .19], [-8, [-.2, .0, .8], .19], [10, [.02, .1, .8], .18], [28, [.24, .02, .76], .19], [46, [.5, .08, .62], .2], [66, [.7, -.1, .38], .2]].map(([a, q, r], i) => fall(a, [q[0], q[1] + w * (i % 2 ? 1 : -1), q[2]], r, i % 2 ? c : L)),
    ...[[-70, [-.8, .62, .3], .17], [-30, [-.52, .94, .42], .16], [18, [.34, 1.0, .46], .17], [58, [.78, .72, .3], .17], [108, [.8, .7, -.34], .17], [152, [.36, .92, -.68], .17], [-150, [-.42, .9, -.66], .17], [-108, [-.78, .72, -.36], .17]].map(([a, q, r], i) => strand(C, on(a + 30, 82, .6), on(a, 60, .775), [q[0], q[1] + w * (i % 2 ? 1 : -1), q[2]], r, i % 2 ? L : c, { ...O, bow: 1, flat: .5, late: 1.7 }))]; },
  girl: (C, c, t) => { const w = Math.sin(t * W) * .06, d = mix(c, '#120C16', .36), L = mix(c, '#7A6C92', .24), O = { ...S0, hair: 1 }, fall = (a, tip, r, s, e = 34) => strand(C, on(a, 74, .62), on(a, e, .8), tip, r, s, O); return [
    egg(G(C, 0, .13, -.08, -6), [.72, .7, .71], c, { wrap: shine(c), clip: [0, -.62, .78, .17], ...S0, hair: 1 }), limb(C, [0, -.1, -.32], .48, [w, -1.2, -.4], .36, d, { S: [1.1, 1, .5], ...S0, hair: 1 }),
    ...[-162, -138, -112, 180, 112, 138, 162].map((a, i) => { const q = a * Math.PI / 180, X = Math.sin(q), Z = Math.cos(q); return strand(C, on(a, 70, .6), [X * .74 + w * .4, -.3, Z * .56 - .16], [X * .6 + w * 1.6, -1.86 - (i % 2) * .16, Z * .26 - .22], .33, i % 2 ? c : d, { ...O, late: 4 }); }),
    ...[[-60, [-.68, -.12, .42], .2], [-42, [-.48, .1, .66], .19], [-24, [-.31, .15, .75], .17], [-7, [-.13, .19, .8], .16], [9, [.07, .18, .8], .16], [26, [.27, .15, .75], .17], [44, [.5, .08, .64], .19], [62, [.68, -.12, .4], .2]].map(([a, q, r], i) => fall(a, q, r, i % 2 ? c : L)),
    ...both(k => [strand(C, on(k * 80, 64, .64), [k * .72, -.16, .26], [k * .5 + w, -1.3, .5], .17, c, { ...O, late: 3.4 }), strand(C, on(k * 98, 64, .64), [k * .75, -.3, .0], [k * .64 + w, -1.52, .12], .23, d, { ...O, late: 3.4 })]), strand(C, [.02, .78, -.04], [.1, 1.02, .02], [.36, .98 + w * .4, .16], .05, c, { ...O, bow: 1 })]; },
};
// 兩個人：膚色、髮色、眼睛由上到下的顏色、身高比例
export const WHO = {
  ncuboy: { id: 'boy', skin: '#FBD9BE', shade: '#E9AE92', hair: '#2A2937', iris: ['#2A2238', '#3F4E8A', '#8FB4F0'], tall: 1.03, wide: .47, hem: .72 },
  ncugirl: { id: 'girl', girl: 1, skin: '#FFE3CF', shade: '#F0B8A2', hair: '#302836', iris: ['#33202E', '#8A4A3C', '#F2B27A'], tall: .97, wide: .38, hem: .92 },
};
const FIST = [[-.05, 0], [.02, 0]], WAYS = { peace: [[-.045, .3, -.13], [.045, .3, .1]], point: [[-.03, .32, -.02]], open: [[-.09, .22, -.16], [-.03, .27, -.05], [.035, .27, .05], [.09, .22, .15]], thumb: [] };
const HANG = [-70, 60, -60, 44], CARRY = [-34, 34, 6, 4];
const seam = pic => pic;
// 學士袍的正面：白色 V 領、黑襯衫、中線、衣褶
const gownArt = girl => pic(`gown-${girl}`, 512, 640, (x, w, h) => {
  x.fillStyle = GOWN; x.fillRect(0, 0, w, h); const V = (a, b, c, s) => { x.fillStyle = s; x.beginPath(); x.moveTo(256 - a, 0); x.lineTo(256, b); x.lineTo(256 + a, 0); x.lineTo(256 + c, 0); x.lineTo(256, b * c / a * .98); x.lineTo(256 - c, 0); x.fill(); };
  x.strokeStyle = FOLD; x.lineCap = 'round'; for (const [a, b, c, d, l] of [[256, 330, 256, 640, 6], [150, 300, 118, 640, 7], [362, 300, 394, 640, 7], [204, 380, 190, 640, 5], [310, 380, 324, 640, 5], [84, 230, 60, 520, 6], [428, 230, 452, 520, 6]]) { x.lineWidth = l; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + c) / 2 + 8, (b + d) / 2, c, d); x.stroke(); }
  V(196, 336, 0, FOLD); x.fillStyle = WHITE; x.beginPath(); x.moveTo(256 - 184, 0); x.lineTo(256, 318); x.lineTo(256 + 184, 0); x.fill(); x.fillStyle = '#CFCDE0'; x.beginPath(); x.moveTo(256, 318); x.lineTo(256, 250); x.lineTo(256 + 122, 0); x.lineTo(256 + 184, 0); x.fill(); x.fillStyle = '#1F1D28'; x.beginPath(); x.moveTo(256 - 118, 0); x.lineTo(256, 210); x.lineTo(256 + 118, 0); x.fill();
  if (girl) { x.fillStyle = '#FFFFFF'; x.beginPath(); x.moveTo(256 - 66, 0); x.lineTo(256, 92); x.lineTo(256 + 66, 0); x.fill(); x.strokeStyle = '#B9B7CC'; x.lineWidth = 4; x.beginPath(); x.moveTo(256, 92); x.lineTo(256, 22); x.stroke(); } else { x.strokeStyle = '#46435A'; x.lineWidth = 5; x.beginPath(); x.moveTo(256, 200); x.lineTo(256, 20); x.stroke(); x.fillStyle = '#8A88A4'; for (const y of [58, 112]) { x.beginPath(); x.arc(256, y, 5, 0, 7); x.fill(); } }
});
export function human({ t = 0, turn = 0, nod = 0, tilt = 0, talk = 0, blink = 0, hop = 0, hold = 0, kind, pose = {} } = {}) {
  const D = WHO[kind], P = { R: HANG, L: HANG, al: 1, ...pose }; if (hold && !P.grip) P.R = CARRY; nod += P.nod || 0; turn += P.turn || 0; tilt += P.tilt || 0; talk = Math.max(talk, P.talk || 0);
  const b = Math.sin(t * W) * .016, z = D.tall, hy = 1.5 * z, sy = 2.44 * z + b, base = at(P.x || 0, hop + (P.y || 0), P.z || 0, 0, P.yaw || 0, 0), root = mul(base, mul(at(0, 1.1, 0, (P.lean || 0) * .8, 0, P.roll || 0), at(0, -1.1, 0))), low = P.whole ? mul(base, mul(at(0, .5, 0, P.lean || 0, 0, P.roll || 0), at(0, -.5, 0))) : base, up = P.whole ? low : root;
  const skin = D.skin, parts = [], arms = [], feet = [], gown = { strap: 1, skip: 1 }, wind = Math.sin(t * W) * .05 + (P.wind || 0) * (.5 + .5 * Math.sin(t * W * 2)), seat = Math.max(0, Math.min(1, -(P.y || 0) / .5)); let grip;
  // 腿：黑長褲或小腿，白球鞋
  const inv = p => { const q = spot(low, p), d = [q[0] - up[12], q[1] - up[13], q[2] - up[14]]; return [0, 1, 2].map(i => up[i * 4] * d[0] + up[i * 4 + 1] * d[1] + up[i * 4 + 2] * d[2]); };   // 腳在地上，換成身體的座標
  for (const k of [-1, 1]) {
    const [fx, fy, fz, fp = 0] = P[k > 0 ? 'RF' : 'LF'] || [0, 0, 0], F0 = G(low, k * .23 + fx * .8, fy * 1.1, fz * 1.15, fp, k * 9), H = [k * .19, hy, 0], A = inv([k * .23 + fx * .8, fy * 1.1 + .24, fz * 1.15 - .02]), K = knee(H, A, .66 * z), cloth = D.girl ? skin : '#24222D';
    parts.push(limb(up, H, .22, K, D.girl ? .135 : .17, D.girl ? '#24222D' : cloth, { skip: 1 }), limb(up, K, D.girl ? .13 : .165, A, D.girl ? .1 : .14, cloth)); if (D.girl) parts.push(limb(up, part(K, A, .8), .112, A, .112, '#FFFFFF')); else parts.push(limb(up, part(K, A, .9), .125, A, .12, '#FFFFFF'));
    parts.push(egg(G(F0, 0, .15, .1), [.18, .145, .31], '#FFFFFF', { e: [.8, .9] }), egg(G(F0, 0, .055, .1), [.195, .06, .335], '#D5D3E2', { e: [.4, .9] }), limb(F0, [-.08, .27, .16], .022, [.08, .25, .2], .022, '#B9B7CC'), limb(F0, [-.08, .235, .23], .022, [.08, .215, .27], .022, '#B9B7CC')); feet.push({ m: G(F0, 0, 0, .1), w: .2, l: .33, r: .2 });
  }
  // 身體：襯衫和褲頭永遠都在；學士袍可以換掉（標 strap）
  const wd = D.wide, chest = G(up, 0, 2.1 * z + b, 0); parts.push(limb(up, [0, sy - .18, 0], wd * .86, [0, hy + .1, 0], D.girl ? .29 : .35, D.girl ? '#F4F3FA' : '#2A2833', { S: [1, 1, .72], skip: 1 }), limb(up, [0, hy + .16, 0], .34, [0, hy - .08, 0], .36, '#24222D', { S: [1, 1, .8], skip: 1 }));
  const art = gownArt(D.girl ? 1 : 0), hem = D.hem, flare = .1 + seat * .1, SZ = [1, 1, .74];
  parts.push(limb(up, [0, sy - .15, 0], wd * 1.02, [0, hy + .1, 0], wd * 1.04, GOWN, { S: SZ, pic: art, box: [0, (sy + .28 + hem) / 2 - .02, wd * 2.7, sy + .3 - hem], ...gown }), limb(up, [0, hy + .3, 0], wd * 1.06, [wind * .8, hem - .1, seat * .5 - wind * .3], wd * 1.34 + flare, GOWN, { S: SZ, clip: [0, -1, 0, -hem], pic: art, box: [0, (sy + .28 + hem) / 2 - .02, wd * 2.7, sy + .3 - hem], ...gown }));
  // 領子繞到後面
  parts.push(ring(G(up, 0, sy + .13, -.03, 14), [wd * .66, .075, wd * .6], WHITE, { tall: 1.5, clip: [0, 0, 1, .12], ...gown }));
  for (const k of [-1, 1]) {
    const S = [k * (wd + .02), sy, 0], A = P[k > 0 ? 'R' : 'L'], wob = A === HANG ? Math.sin(t * W) * 1.5 : 0, E = add(S, dir(A[0], A[1] + wob, k), .5 * P.al ** .5 * z), F = add(E, dir(A[2], A[3] + wob, k), .5 * P.al ** .5 * z), M = part(E, F, .62), y = unit(sub(F, E)), side = Math.abs(y[2]) > .92 ? [0, 1, 0] : [0, 0, 1], xx = unit(cross(y, side)), B = mul(up, [...xx, 0, ...y, 0, ...cross(xx, y), 0, ...F, 1]), way = P[k > 0 ? 'rh' : 'lh'] || (P.mouth === 'grin' && P.eye === 'joy' && A[2] > 40 ? 'open' : '');
    parts.push(limb(up, S, .15, E, .125, D.girl ? '#F4F3FA' : '#2A2833'), limb(up, E, .12, part(E, F, .5), .11, D.girl ? '#F4F3FA' : '#2A2833'), limb(up, part(E, F, .45), .085, F, .07, skin), egg(G(B, 0, .07, 0), [.1, .115, .085], skin), limb(B, [k * -.08, .03, .03], .038, [k * -.12, .13, .07], .032, skin));
    parts.push(...(WAYS[way] || []).map(([a, l, d]) => limb(B, [a, .1, .02], .036, [a + d * .7, l + .1, .02], .03, skin))); if (way === 'thumb') parts.push(limb(B, [k * -.06, .08, .02], .04, [k * -.1, .3, .06], .036, skin));
    // 寬袖子：袖口垂下來一點
    const drop = add(M, [0, -.06, 0]), v = unit(sub(drop, E)); parts.push(egg(G(up, ...add(S, [k * -.05, .02, 0])), [.23, .2, .23], GOWN, gown), limb(up, S, .205, E, .22, GOWN, gown), limb(up, E, .22, add(drop, v, .02), .27, GOWN, { ...gown, clip: [...v, dots(drop, v)] }));
    arms.push({ k, S, E, F, r: .15, w: .11 }); if (k > 0) grip = at(...spot(up, add(F, y, .08)));
  }
  // 脖子和頭
  parts.push(limb(up, [0, sy + .02, -.02], .14, [0, sy + .42, .02], .125, D.shade, { skip: 1 })); if (!D.girl) parts.push(ring(G(up, 0, sy + .17, 0, 10), [.17, .05, .16], '#2A2833', { tall: 1.6, skip: 1 })); else parts.push(ring(G(up, 0, sy + .16, 0, 10), [.17, .045, .16], '#FFFFFF', { tall: 1.5, skip: 1 }));
  const H = G(up, 0, sy + .34, .02, -nod, turn, -tilt), C = G(H, 0, .6, .02), shut = blink > .5 && !['joy', 'sleep'].includes(P.eye) ? 'sleep' : P.eye || '', art2 = face(D, shut, talk > .05 ? '' : P.mouth || '', talk > .5 ? 2 : talk > .05 ? 1 : 0);
  parts.push(egg(G(C, 0, .0, -.02), [.625, D.girl ? .66 : .69, .6], skin, { pic: art2, box: [0, -.03, 1.5, 1.5], e: [D.girl ? 1.2 : 1.14, 1], glow: .5, ...S0 })); for (const k of [-1, 1]) parts.push(egg(G(C, k * .62, -.08, -.02, 0, k * 20), [.07, .15, .11], skin, { ...S0, hair: 1 }), egg(G(C, k * .655, -.08, .02, 0, k * 30), [.03, .09, .06], D.shade, { ...S0, hair: 1 }));
  parts.push(...HAIR[D.girl ? 'girl' : 'boy'](C, D.hair, t));
  // 衣服的位置：夥伴的衣服是照大頭大身體做的，把那套座標縮小、移到這個身體上
  const kb = .6, sh = [0, sy - 1.86 * kb, 0], body = mul(up, mul(at(...sh), size(kb))), to = p => p.map((v, i) => (v - sh[i]) / kb), look = mul(C, mul(at(0, -.11, .01), size(.6)));   // look：臉上的東西對準眼睛，帽子要罩得住頭髮，所以兩套
  const f = { parts, orb: [{ m: C, r: .66 }, { m: chest, r: wd * .9 }], view: { side: 0 }, A: { kind: 'dog', human: D, root: body, base, head: mul(C, mul(at(0, .1, -.06), size(.72))), hs: [1.17, 1.1, 1.17], look, body: G(body, 0, 1.16, 0), bs: [wd / kb * 1.02, .84, wd / kb * .78], arms: arms.map(a => ({ ...a, S: to(a.S), E: to(a.E), F: to(a.F), r: a.r / kb, w: a.w / kb })), feet, grip: mul(grip, size(.82)), t,
    waist: { m: G(up, 0, hy + .22, 0), x: .37, z: .29 }, neck: { m: G(up, 0, sy + .12, 0, 6), x: .27, z: .24 }, tag: mul(G(up, 0, sy - .3, wd * .74, -8), size(.62)), chest: { y: 1.5, z: wd / kb * .76, w: .8 },
    shell: (c, o = {}) => [limb(up, [0, sy - .13, 0], wd * 1.0, [0, hy + (o.long ? -.1 : .16), 0], wd * (D.girl ? .92 : .98), c, { S: [1, 1, .76], skip: 1, clip: [0, -1, 0, -(hy + (o.long ? -.16 : .04))], ...(o.x && { ...o.x, box: [0, sy - .34, wd * 1.5, wd * 1.0] }) })],
    sleeve: (c, long, cuff) => arms.flatMap(({ S, E, F }) => { const M = long ? part(E, F, .72) : part(S, E, .78); return [egg(G(up, ...S), [.21, .2, .21], c), limb(up, S, .19, long ? E : M, .18, c), ...(long ? [limb(up, E, .18, M, .15, c)] : []), ...(cuff ? [limb(up, part(long ? E : S, M, .88), .165, M, .165, cuff)] : [])]; }) } };
  f.bottom = (c, d, long, tall) => [limb(up, [0, hy + .2, 0], .37, [0, hy - .1, 0], .4, c, { S: [1, 1, .8], skip: 1 }), ring(G(up, 0, hy + .26, 0), [.36, .05, .29], d, { tall, skip: 1 })];
  parts.push(...(P.add?.({ ...f, A: { ...f.A, head: look } }) || []).map(q => ({ ...q, prop: 1 }))); return f;
}
