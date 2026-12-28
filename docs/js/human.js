// 動漫 Q 版的大學生：小中、阿央，還有畢聯會的小沐、小恩。骨架跟夥伴一樣交出 f.A 那些位置，所以每個姿勢、每件衣服都通用；全程平塗加描邊（DOGS 的 toon）
import { G, LOOP, W } from './cast.js';
import { at, egg, limb, mix, mul, pic, ring, spot, strand } from './figure.js';
import { muse } from './muse.js';
import { STREET } from './street.js';
import { trim } from './tress.js';
import { vogue } from './vogue.js';
import { HAIR } from './hair.js';
import { add, dir, len, sub, unit } from './rig.js';

const TAU = Math.PI * 2, PI2 = TAU, S0 = { skip: 0 }; export const css = (c, a = 1) => `rgba(${mix(c, c, 0).map(v => Math.round(v * 255)).join()},${a})`; const BLACK = ['#3B384E', '#312E43', '#1F1C29'], WHITE = '#F7F6FC', INK = '#2A1B2E', part = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), size = k => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1], both = f => [-1, 1].flatMap(f), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dots = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
// 膝蓋：大腿、小腿一樣長，往前彎
const knee = (H, F, L) => { const d = sub(F, H), l = Math.min(len(d), L * 2 - .002), u = unit(d), n = unit(add([0, .3, 1], u, -dots([0, .3, 1], u))); return add(add(H, u, l / 2), n, Math.sqrt(Math.max(0, L * L - l * l / 4))); };
// 膚色、陰影、頭髮（髮根、髮尾、反光）、眼睛由上到下的顏色、身高、肩寬、下襬、頭多大。open：額頭露出來，不畫瀏海的影子。slim：下巴尖一點的臉，畢聯會和石曜辰是這種，其他人是圓圓的麻糬臉
export const WHO = {
  ncugirl: { id: 'girl', girl: 1, style: 'wave', shoe: 'mary', skin: '#FFE7D6', shade: '#F0AF9C', lock: ['#4E2E2C', '#A2654A', '#E3A67E'], iris: ['#3B1A22', '#A04A2C', '#F5A850', '#FFE9B0'], tall: .93, wide: .37, hem: .84, head: 1.17 },
  ncuboy: { id: 'boy', style: 'spike', shoe: 'sneak', skin: '#FCDFC8', shade: '#E6A78C', lock: ['#23273A', '#3F4D78', '#93ABE0'], iris: ['#141A40', '#2A55B8', '#66B9FA', '#DDF6FF'], tall: 1, wide: .46, hem: .7, head: 1.12 },
  // 畢聯會的兩個人：白襯衫、黑領帶、金邊的紫色領巾，袖子翻過來是紫的
  ncuen: { id: 'en', girl: 1, style: 'sleek', shoe: 'mary', skin: '#FFE9DD', shade: '#EDA8A6', lock: ['#1F1934', '#43356E', '#A996F2'], iris: ['#2C1454', '#6B3CC2', '#C08EFF', '#F8E2FF'], tall: .95, wide: .37, hem: .8, head: 1.16, gown: ['#38324F', '#2D2843', '#6A35A0'], sock: '#2B2540', stole: 1, slim: 1 },
  ncumu: { id: 'mu', style: 'comma', shoe: 'boot', skin: '#FBDECD', shade: '#DC9F96', lock: ['#4A4070', '#A99CD6', '#F1EAFF'], iris: ['#4A2208', '#C57812', '#FFC94A', '#FFF4C0'], tall: 1.04, wide: .46, hem: .62, head: 1.1, gown: ['#38324F', '#2D2843', '#6A35A0'], stole: 1, slim: 1 },
};
const stoled = D => D.girl || D.stole;

// 石曜辰的眼睛：細長、眼尾往上挑，瞳孔是直的一條，眉毛壓低；金色那隻裡面有一圈法陣。k：-1 是畫面左邊那隻。畫的時候外側一律是正的
function glare(x, who, k, P, fill, mad) {
  const w = 60, h = mad ? 40 : 45, gold = k < 0, [i0, i1, i2, i3] = (gold && who.iris2) || who.iris; x.save(); x.translate(256 + k * 97, 292); x.scale(k, 1);
  fill(css(who.lock[0]), () => { x.moveTo(-50, -30); x.quadraticCurveTo(6, -74, 78, -92); x.quadraticCurveTo(20, -56, -40, -8); x.quadraticCurveTo(-56, -14, -50, -30); }); if (gold) P(css(who.skin), 7, () => { x.moveTo(34, -92); x.lineTo(44, -52); });   // 斷眉
  x.rotate(-.2); const lid = () => { x.moveTo(-w * .98, h * .5); x.bezierCurveTo(-w * .62, -h * .62, w * .28, -h * 1.02, w * 1.06, -h * .62); }, low = () => { x.bezierCurveTo(w * .9, h * .36, w * .42, h * .96, -w * .08, h * .95); x.bezierCurveTo(-w * .5, h * .94, -w * .8, h * .72, -w * .98, h * .5); };
  fill('rgba(96,34,92,.2)', () => { x.ellipse(0, h * .5, w * 1.02, h * .92, 0, 0, PI2 / 2); });   // 眼睛底下的陰影
  x.save(); x.beginPath(); lid(); low(); x.closePath(); x.fillStyle = '#F4F1FA'; x.fill(); x.clip();
  const cx = 1, cy = -1, rx = 31, ry = 45, g = x.createLinearGradient(0, cy - ry, 0, cy + ry); [[0, i0], [.36, i0], [.62, i1], [.86, i2], [1, i3]].forEach(([p, c]) => g.addColorStop(p, c)); x.save(); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fillStyle = g; x.fill(); x.clip();
  for (let i = 0; i < 26; i++) { const a = i / 26 * PI2, q = .42 + (i % 3) * .12; P(css(i % 2 ? i3 : i1, .5), i % 2 ? 1.8 : 2.6, () => { x.moveTo(cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q); x.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); }); }
  const q = x.createRadialGradient(cx, cy + ry * .72, 2, cx, cy + ry * .72, ry * .7); q.addColorStop(0, css(i3, .95)); q.addColorStop(1, css(i3, 0)); x.fillStyle = q; x.fillRect(-90, -90, 180, 180);
  if (gold) { P(css(i3, .9), 2.4, () => x.ellipse(cx, cy, rx * .7, ry * .7, 0, 0, 7)); for (let i = 0; i < 6; i++) { const a = i / 6 * PI2; P(css(i3, .9), 2.6, () => { x.moveTo(cx + Math.cos(a) * rx * .7, cy + Math.sin(a) * ry * .7); x.lineTo(cx + Math.cos(a) * rx * .9, cy + Math.sin(a) * ry * .9); }); } }
  fill(css(i3, .85), () => x.ellipse(cx, cy, 9.4, ry * .66, 0, 0, 7)); fill('#0E0716', () => x.ellipse(cx, cy, 6, ry * .6, 0, 0, 7)); x.restore();
  P(css(mix(i0, INK, .6)), 5.5, () => x.ellipse(cx, cy, rx, ry, 0, 0, 7)); fill('rgba(30,10,52,.52)', () => { x.moveTo(-90, -120); x.lineTo(90, -120); x.lineTo(90, -h * .5); x.quadraticCurveTo(10, -h * .34, -90, h * .36); });   // 眉骨和上眼瞼的影子
  fill('#FFFFFF', () => x.ellipse(k * -10, -ry * .24, 7.6, 9.6, -.4 * k, 0, 7)); fill('rgba(255,255,255,.9)', () => x.ellipse(k * 12, ry * .4, 4, 4.6, 0, 0, 7)); x.restore();
  // 上睫毛：粗，往眼尾越來越厚，最後甩出去；眼尾底下一抹石頭的顏色
  fill(css(who.lock[4], .9), () => { x.moveTo(w * .5, h * .86); x.quadraticCurveTo(w * 1.04, h * .5, w * 1.46, -h * .62); x.quadraticCurveTo(w * 1.12, h * .06, w * .5, h * .86); });
  fill(INK, () => { x.moveTo(-w * 1.16, h * .74); x.bezierCurveTo(-w * .72, -h * .78, w * .2, -h * 1.34, w * 1.0, -h * 1.0); x.lineTo(w * 1.56, -h * 1.46); x.quadraticCurveTo(w * 1.36, -h * .74, w * 1.02, -h * .34); x.bezierCurveTo(w * .5, -h * .92, -w * .5, -h * .5, -w * 1.16, h * .74); });
  P(INK, 5.4, () => { x.moveTo(w * 1.0, -h * .36); x.quadraticCurveTo(w * .84, h * .56, w * .2, h * .96); }); P(INK, 4.4, () => { x.moveTo(w * .97, -h * .06); x.lineTo(w * 1.24, -h * .02); }); P(css(mix(who.shade, INK, .4)), 3.4, () => { x.moveTo(w * .2, h * .96); x.quadraticCurveTo(-w * .5, h * 1.06, -w * .96, h * .58); });
  P(css(who.shade, .95), 3.6, () => { x.moveTo(-w * .5, -h * .7); x.quadraticCurveTo(w * .2, -h * 1.5, w * 1.02, -h * 1.32); }); x.restore();
}
// ---------- 臉：整張用畫的，貼在頭的正面。眼睛、嘴巴每種組合只畫一次 ----------
function face(who, eye, mouth, talk) {
  const F = who.girl; return pic(`face-${who.id}-${who.tone || ''}-${eye}-${mouth}-${talk}`, 640, 640, x => {
    x.scale(1.25, 1.25); x.lineCap = x.lineJoin = 'round'; const P = (s, w, f) => { x.strokeStyle = s; x.lineWidth = w; x.beginPath(); f(); x.stroke(); }, fill = (s, f) => { x.fillStyle = s; x.beginPath(); f(); x.fill(); };
    if (who.fierce || who.open) { const g = x.createLinearGradient(0, 40, 0, who.open ? 200 : 236); g.addColorStop(0, css(who.shade, who.open ? .5 : .85)); g.addColorStop(1, css(who.shade, 0)); x.fillStyle = g; x.fillRect(20, 0, 472, 240); } else fill(css(who.shade, .42), () => { x.moveTo(20, 0); x.lineTo(492, 0); x.lineTo(492, 250); [[452, 176], [410, 232], [372, 172], [322, 222], [284, 168], [246, 214], [206, 168], [160, 226], [116, 176], [72, 236], [20, 190]].forEach(p => x.lineTo(...p)); });   // 瀏海落在額頭上的影子
    if (!who.fierce) for (const k of [-1, 1]) {   // 腮紅
      const X = 256 + k * 132, Y = F ? 356 : 352, g = x.createRadialGradient(X, Y, 0, X, Y, 48); g.addColorStop(0, `rgba(255,112,118,${F ? .55 : .32})`); g.addColorStop(1, 'rgba(255,112,118,0)'); x.fillStyle = g; x.fillRect(X - 48, Y - 48, 96, 96);
      if ((F && !who.cool) || eye === 'joy') for (let i = 0; i < 3; i++) P('rgba(228,78,92,.62)', 4, () => { x.moveTo(X - 14 + i * 13, Y + 8); x.lineTo(X - 6 + i * 13, Y - 7); }); if (F) fill('rgba(255,255,255,.8)', () => x.ellipse(X - k * 16, Y - 13, 6, 4, -.5, 0, 7));
    }
    for (const k of [-1, 1]) {
      if (who.fierce && (!eye || eye === 'keen' || eye === 'mad')) { glare(x, who, k, P, fill, eye === 'mad'); continue; }
      const sharp = eye === 'keen' || eye === 'mad', calm = who.cool && !eye, w = F ? 57 : 53, h = (F ? 66 : 55) * (sharp ? .84 : calm ? .86 : eye === 'sad' ? .88 : 1), shut = eye === 'sleep', joy = eye === 'joy' || (eye === 'wink' && k > 0);
      x.save(); x.translate(256 + k * (F ? 98 : 96), F ? 294 : 290); x.scale(k, 1);
      // 眉毛：裡面粗、外面收尖
      const by = (F ? -98 : -82) + (eye === 'star' || mouth === 'o' ? -9 : 0) + (sharp ? 9 : calm ? 7 : 0) + (joy && eye === 'wink' ? 8 : 0), tilt = sharp ? 15 : eye === 'sad' ? -14 : F ? -2 : 5, fat = F ? 8 : 14;
      fill(css(who.lock[0]), () => { x.moveTo(-39, by + tilt); x.quadraticCurveTo(8, by - 17, 53, by + 5 - tilt * .5); x.quadraticCurveTo(8, by - 17 + fat, -36, by + tilt + fat); x.quadraticCurveTo(-44, by + tilt + fat * .6, -39, by + tilt); });
      x.rotate(-(sharp ? 9 : calm ? 6 : eye === 'sad' ? -7 : F ? 2 : 5) * Math.PI / 180);
      if (shut || joy) {   // 閉著：笑起來往上彎，睡著往下彎
        const s = joy ? -1 : 1, Y = joy ? 14 : 4; fill(INK, () => { x.moveTo(-w * .96, Y - s * 2); x.quadraticCurveTo(0, Y + s * 46, w * 1.04, Y - s * 6); x.quadraticCurveTo(0, Y + s * (joy ? 26 : 30), -w * .96, Y - s * 2); }); P(INK, 5, () => { x.moveTo(-w * .96, Y - s * 2); x.quadraticCurveTo(0, Y + s * 36, w * 1.04, Y - s * 6); });
        if (F) for (const [a, b, q] of [[1.0, 1.36, 13], [.82, 1.14, 21], [.6, .84, 25]]) P(INK, 5.4, () => { x.moveTo(w * a, Y + (joy ? 5 : -2) - (1 - a) * 22 * -s); x.lineTo(w * b, Y + (joy ? q : q - 2)); }); x.restore(); continue;
      }
      const lid = () => { x.moveTo(-w * .9, h * .2); if (sharp || calm) x.bezierCurveTo(-w * .74, -h * .74, w * .36, -h * 1.12, w * 1.0, -h * .42); else x.bezierCurveTo(-w * .84, -h * 1.0, w * .42, -h * 1.26, w * .98, -h * .24); }, low = () => { x.bezierCurveTo(w * .97, h * .62, w * .46, h * 1.0, 0, h * .99); x.bezierCurveTo(-w * .52, h * .97, -w * .86, h * .7, -w * .9, h * .2); };
      x.save(); x.beginPath(); lid(); low(); x.closePath(); x.fillStyle = '#FFFEFC'; x.fill(); x.clip();
      // 虹膜：上深下亮、一絲一絲的紋路、瞳孔、下緣的反光
      const cx = -1, cy = F ? 3 : 2, rx = F ? 39 : 34, ry = F ? 58 : 50, [i0, i1, i2, i3] = (k < 0 && who.iris2) || who.iris, g = x.createLinearGradient(0, cy - ry, 0, cy + ry); [[0, i0], [.34, i0], [.6, i1], [.88, i2], [1, i3]].forEach(([p, c]) => g.addColorStop(p, c));
      x.save(); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fillStyle = g; x.fill(); x.clip();
      for (let i = 0; i < 25; i++) { const a = (i - 1) / 23 * Math.PI, r = .5 + (i % 3) * .1; P(css(i % 2 ? i3 : i1, .42), i % 2 ? 2.2 : 3, () => { x.moveTo(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r); x.lineTo(cx + Math.cos(a) * rx * .97, cy + Math.sin(a) * ry * .97); }); }
      const q = x.createRadialGradient(cx, cy + ry * .78, 2, cx, cy + ry * .78, ry * .66); q.addColorStop(0, css(i3, .95)); q.addColorStop(1, css(i3, 0)); x.fillStyle = q; x.fillRect(-90, -90, 180, 180);
      fill('#170D1C', () => x.ellipse(cx, cy - ry * .06, rx * .4, ry * .4, 0, 0, 7)); fill(css(i2, .5), () => x.ellipse(cx, cy + ry * .13, rx * .24, ry * .13, 0, 0, 7)); x.restore();
      P(css(mix(i0, INK, .45)), 5.5, () => x.ellipse(cx, cy, rx, ry, 0, 0, 7)); fill('rgba(52,24,72,.34)', () => { x.moveTo(-90, -120); x.lineTo(90, -120); x.lineTo(90, -h * (calm ? .3 : .42)); x.quadraticCurveTo(0, -h * (calm ? .46 : .62), -90, -h * .2); });   // 上眼瞼的影子
      if (eye === 'star') for (const [a, b, r] of [[0, -4, 30], [17, 26, 11]]) fill('#FFF3B8', () => { for (let i = 0; i < 8; i++) { const u = i * Math.PI / 4, d = i % 2 ? r * .34 : r; x.lineTo(a + Math.sin(u) * d, b - Math.cos(u) * d); } });
      else { fill('#FFFFFF', () => x.ellipse(k * -13, -ry * .36, rx * .37, ry * .25, -.35 * k, 0, 7)); fill('rgba(255,255,255,.95)', () => x.ellipse(k * 14, ry * .44, rx * .2, ry * .14, 0, 0, 7)); fill('rgba(255,255,255,.75)', () => x.ellipse(k * -19, ry * .16, rx * .1, ry * .07, 0, 0, 7)); if (sharp) fill('#FFFFFF', () => { for (let i = 0; i < 8; i++) { const u = i * Math.PI / 4, d = i % 2 ? 2.6 : 11; x.lineTo(k * 17 + Math.sin(u) * d, -ry * .28 - Math.cos(u) * d); } }); }
      x.restore();
      // 上睫毛：中間厚、外面翹起來
      fill(INK, () => { x.moveTo(-w * 1.0, h * .3); if (sharp || calm) { x.bezierCurveTo(-w * .86, -h * .84, w * .34, -h * 1.34, w * 1.08, -h * .6); x.lineTo(w * 1.3, -h * .78); x.quadraticCurveTo(w * 1.2, -h * .36, w * .97, -h * .24); x.bezierCurveTo(w * .4, -h * .9, -w * .62, -h * .6, -w * .84, h * .22); } else { x.bezierCurveTo(-w * .98, -h * 1.14, w * .42, -h * 1.5, w * 1.08, -h * .42); x.lineTo(w * (F ? 1.4 : 1.24), -h * (F ? .62 : .56)); x.quadraticCurveTo(w * 1.24, -h * .16, w * .95, -h * .04); x.bezierCurveTo(w * .5, -h * 1.02, -w * .74, -h * .86, -w * .82, h * .24); } });
      if (F) for (const [a, b, c, d] of [[1.0, -.18, 1.4, -.2], [.9, -.74, 1.2, -1.02], [.62, -1.0, .8, -1.3]]) P(INK, 6.4, () => { x.moveTo(w * a, h * b); x.quadraticCurveTo(w * (a + c) / 2 + 3, h * (b + d) / 2 + 5, w * c, h * d); });
      P(css(mix(who.shade, INK, .5)), 4, () => { x.moveTo(w * .93, h * .4); x.quadraticCurveTo(w * .6, h * 1.03, 0, h * 1.04); }); if (F) for (const [a, b] of [[.86, .6], [.62, .84]]) P(css(mix(who.shade, INK, .6)), 3.6, () => { x.moveTo(w * a, h * b); x.lineTo(w * (a + .14), h * (b + .17)); });
      P(css(who.shade, .95), 3.6, () => { x.moveTo(-w * .6, -h * (sharp || calm ? .98 : 1.18)); x.quadraticCurveTo(w * .16, -h * (sharp || calm ? 1.42 : 1.56), w * .92, -h * (sharp || calm ? .98 : .92)); });   // 雙眼皮
      if (eye === 'sad') { const X = w * .5, Y = h * 1.12; fill('#8FD0FF', () => x.ellipse(X, Y, 9, 14, .2, 0, 7)); fill('#FFFFFF', () => x.ellipse(X - 3, Y - 4, 3, 5, 0, 0, 7)); }
      x.restore();
    }
    fill(css(who.shade, .95), () => { x.moveTo(253, 350); x.quadraticCurveTo(262, 356, 264, 364); x.quadraticCurveTo(256, 366, 250, 362); x.quadraticCurveTo(256, 358, 253, 350); }); fill('rgba(255,255,255,.7)', () => x.ellipse(251, 348, 3.4, 5, .2, 0, 7));   // 鼻子
    const my = F ? 398 : 400, lip = '#A23E4A', open = (w, h, teeth) => { const u = () => { x.moveTo(256 - w, my - 7); x.quadraticCurveTo(256, my + 5, 256 + w, my - 7); x.bezierCurveTo(256 + w * .96, my + h * .74, 256 + w * .5, my + h, 256, my + h); x.bezierCurveTo(256 - w * .5, my + h, 256 - w * .96, my + h * .74, 256 - w, my - 7); }; x.save(); x.beginPath(); u(); x.fillStyle = '#7A2036'; x.fill(); x.clip(); fill('#F47F88', () => x.ellipse(256, my + h + 2, w * .66, h * .52, 0, 0, 7)); fill('rgba(255,255,255,.45)', () => x.ellipse(248, my + h * .74, w * .2, 3, -.1, 0, 7)); if (teeth) { fill('#FFFFFF', () => x.rect(256 - w, my - 14, w * 2, 20)); if (F) fill('#FFFFFF', () => { x.moveTo(256 + w * .4, my - 2); x.lineTo(256 + w * .56, my + 15); x.lineTo(256 + w * .72, my - 4); }); } x.restore(); P(INK, 5, () => { u(); }); };
    if (mouth === 'grin') open(F ? 37 : 38, F ? 41 : 35, 1); else if (mouth === 'o' || talk > 1) { fill('#7A2036', () => x.ellipse(256, my + 4, 16, 21, 0, 0, 7)); fill('#F47F88', () => x.ellipse(256, my + 15, 10, 9, 0, 0, 7)); P(INK, 4.5, () => x.ellipse(256, my + 4, 16, 21, 0, 0, 7)); } else if (talk) open(21, 18); else if (mouth === 'flat') P(lip, 6, () => { x.moveTo(236, my); x.lineTo(276, my); }); else if (mouth === 'sad') P(lip, 6, () => { x.moveTo(234, my + 8); x.quadraticCurveTo(256, my - 10, 278, my + 8); }); else if (mouth === 'tongue') { open(29, 26); fill('#F47F88', () => x.ellipse(258, my + 24, 14, 17, 0, 0, 7)); P(INK, 4.5, () => { x.moveTo(244, my + 24); x.bezierCurveTo(244, my + 48, 272, my + 48, 272, my + 24); }); }
    else if (mouth === 'smirk' && who.fierce) {   // 一邊嘴角勾得很高，露出一顆虎牙
      const top = () => { x.moveTo(212, my + 2); x.quadraticCurveTo(254, my + 20, 306, my - 24); }; x.save(); x.beginPath(); x.moveTo(236, my + 8); x.quadraticCurveTo(262, my + 12, 306, my - 24); x.bezierCurveTo(304, my + 8, 268, my + 34, 236, my + 8); x.fillStyle = '#5A1428'; x.fill(); x.clip(); fill('#FFFFFF', () => { x.moveTo(230, my + 2); x.quadraticCurveTo(262, my + 12, 308, my - 26); x.lineTo(306, my - 12); x.quadraticCurveTo(268, my + 22, 230, my + 10); }); fill('#FFFFFF', () => { x.moveTo(274, my + 2); x.lineTo(286, my + 24); x.lineTo(294, my - 12); }); x.restore();
      P(INK, 6.4, top); P(INK, 4.4, () => { x.moveTo(306, my - 24); x.bezierCurveTo(304, my + 8, 268, my + 34, 236, my + 8); }); P(INK, 5, () => { x.moveTo(300, my - 33); x.quadraticCurveTo(313, my - 25, 310, my - 12); }); }
    else if (mouth === 'smirk') { P(INK, 6, () => { x.moveTo(230, my + 3); x.quadraticCurveTo(260, my + 9, 288, my - 13); }); P(INK, 4.6, () => { x.moveTo(283, my - 20); x.quadraticCurveTo(294, my - 14, 291, my - 5); }); P(css(who.shade), 4, () => { x.moveTo(250, my + 19); x.quadraticCurveTo(262, my + 21, 272, my + 15); }); }   // 嘴角往一邊勾
    else { P(INK, 5.6, () => { x.moveTo(F ? 230 : 234, my - 5); x.quadraticCurveTo(256, my + (F ? 14 : 10), F ? 282 : 284, my - (F ? 6 : 9)); }); P(css(who.shade), 4, () => { x.moveTo(248, my + 19); x.quadraticCurveTo(256, my + 22, 264, my + 19); }); }
    who.mark?.(x);
  });
}
// 頭上別的東西：小中的木棉花、小沐的小學士帽。頭髮在 hair.js
const PIN = { wave: C => kapok(mul(G(C, -.68, .46, .4, -14, -52, 8), size(.21)), ['#F0442A', '#FFA45A']), sleek: (C, w) => board(mul(G(C, .4, .74, .1, -10, 20, -22), size(.42)), ['#3A3452', '#F6C64A'], w * 2) };
// 學士帽：m 是帽口正中央，s 是帽穗晃多少
export const board = (m, [c, d], s = 0, o = {}) => [egg(G(m, 0, .02, 0), [.4, .3, .4], c, { clip: [0, -1, 0, .12], ...o }), ring(G(m, 0, -.02, 0), [.37, .045, .37], mix(c, '#000000', .25), o), egg(G(m, 0, .27, 0, 0, 45), [.6, .035, .6], c, { e: [.25, .16], ...o }), egg(G(m, 0, .32, 0), [.07, .03, .07], d, o), limb(m, [0, .315, 0], .018, [.56, .3, .2], .018, d, o), limb(m, [.56, .3, .2], .022, [.58 + s * .6, .0, .22], .03, d, o), limb(m, [.58 + s * .6, .02, .22], .045, [.59 + s, -.24, .22], .085, d, { clip: [0, -1, 0, .2], ...o })];
// 學士熊：深藍上衣印校名，頭上一頂小學士帽。m 是肚子正中央
export const bear = (m, s = 0, [N, Y] = ['#26264F', '#F6C64A']) => { const F = '#D9A468', L = '#F0CB98', x = { glow: .1 }; return [
  egg(m, [.34, .36, .28], N, { pic: pic(`bear-${Y}`, 256, 128, x => { x.fillStyle = Y; x.font = '700 104px GoRound, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('NCU', 128, 70); }), box: [0, .1, .42, .21] }), egg(G(m, 0, -.27, 0), [.3, .16, .26], F, x),
  ...both(k => [limb(m, [k * .26, .18, .04], .12, [k * .4, -.02, .16], .11, N), egg(G(m, k * .42, -.07, .19), [.115, .11, .115], F, x), limb(m, [k * .17, -.32, .06], .13, [k * .24, -.36, .34], .13, F, x), egg(G(m, k * .245, -.36, .4, 0, k * 8), [.145, .16, .07], L, { ...x, ...(k > 0 && { pic: pic('bear-foot', 128, 64, x => { x.fillStyle = '#8A5A34'; x.font = '700 44px GoRound, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('畢業', 64, 34); }), box: [0, 0, .24, .12] }) }), egg(G(m, k * .3, .84, -.02, 0, k * 14), [.13, .13, .07], F, x), egg(G(m, k * .3, .84, .035, 0, k * 14), [.075, .075, .04], L, x)]),
  egg(G(m, 0, .56, .03), [.39, .35, .34], F, x), egg(G(m, 0, .47, .33), [.17, .13, .11], L, x), egg(G(m, 0, .525, .435), [.06, .045, .04], '#2A1B24', { gloss: 1 }), ...both(k => [egg(G(m, k * .15, .62, .335), [.036, .045, .026], '#2A1B24', { gloss: 1 }), egg(G(m, k * .25, .5, .28), [.055, .035, .03], '#F2907A', { glow: .3 })]), limb(m, [-.05, .435, .43], .01, [0, .42, .44], .01, '#7A4A2C', { thin: 1 }), limb(m, [0, .42, .44], .01, [.05, .435, .43], .01, '#7A4A2C', { thin: 1 }),
  ...board(mul(G(m, 0, .86, .02, 6, 0, -6), size(.62)), ['#322C48', '#F6B632'], s)]; };
// 畢業證書筒：m 是筒子正中央，直的
export const scroll = (m, c = '#6A35A0', d = '#F6C64A') => [egg(m, [.15, .92, .15], c, { e: [.12, 1], gloss: .5, pic: pic(`scroll-${c}`, 96, 512, (x, w, h) => { x.fillStyle = d; x.font = '700 66px GoRound, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; [...'畢業證書'].forEach((s, i) => x.fillText(s, w / 2, 118 + i * 92)); }), box: [0, 0, .24, 1.5] }), ...[-.9, -.62, .62, .9].map((y, i) => ring(G(m, 0, y, 0), [.145, i % 3 ? .025 : .045, .145], d, { gloss: .8 })), ...both(k => egg(G(m, 0, k * .95, 0), [.13, .04, .13], '#FFF6E2', {}))];
// 紫色領巾：金邊，左右各一條，右邊那條印校名。貼圖沿著布面繞一圈，中間那一半是正面，而且上下左右是反的
const stoleArt = k => pic(`stole-${k}`, 512, 1024, (x, w, h) => { x.fillStyle = '#7B3FC0'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(160, 0, 352, 0); g.addColorStop(0, 'rgba(60,20,110,.45)'); g.addColorStop(.35, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(60,20,110,.4)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#F6C64A'; for (const a of [138, 344]) x.fillRect(a, 0, 30, h); if (k) x.fillRect(0, 0, w, 40);
  if (!k) return; x.translate(w / 2, h / 2); x.rotate(Math.PI); x.fillStyle = '#FFEFC0'; x.textAlign = 'center'; x.textBaseline = 'middle'; const T = (s, y, z) => { x.font = `700 ${z}px GoRound, sans-serif`; x.fillText(s, 0, y, 150); }; if (k > 0) { T('NCU', 30, 74); T('National', 92, 38); T('Central', 134, 38); T('University', 176, 38); } else [...'中央大學'].forEach((s, i) => T(s, 14 + i * 66, 70)); });
const stole = (up, D, sy, hem, blow) => both(k => { const wd = D.wide, X = wd * .58, z = wd * .84 + .04, q = hem(k), hy = 1.5 * D.tall, o = { start: 1, late: 16, flat: .16, strap: 1, skip: 1 }; return [strand(up, [k * X * 1.05, sy + .2, -.12], [k * X * 1.1, sy + .05, wd * .62], [k * X, sy - .5, z], .118, '#7B3FC0', { ...o, late: 40, wrap: stoleArt(0) }), strand(up, [k * X * 1.08, sy - .16, wd * .7], [k * X * .98, hy + .28, z + .05], [k * X * 1.1 + blow * .4, q[1] + .32, q[2] + .13], .12, '#7B3FC0', { ...o, wrap: stoleArt(k) })]; });
// 木棉花：五片厚厚的紅花瓣往外翻，中間一叢黃色花蕊。m 是花心朝前的位置，c：花瓣、花瓣根部
export const kapok = (m, [c, d], o = {}, n = 6) => { const wrap = pic(`kapok-${c}${d}`, 32, 128, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, d); g.addColorStop(.4, c); g.addColorStop(1, css(mix(c, '#8E1220', .22))); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = css(mix(c, '#8E1220', .4), .5); for (const X of [8, 16, 24]) { x.beginPath(); x.moveTo(X, h); x.lineTo(X, 26); x.stroke(); } }); return [
  egg(G(m, 0, 0, -.14), [.3, .3, .2], '#6E5A34', o), ...many(5, i => { const a = i * 1.2566 + .3, s = Math.sin(a), k = Math.cos(a); return strand(m, [s * .12, k * .12, 0], [s * .66, k * .66, .34], [s * 1.12, k * 1.12, .02], .42, c, { start: .55, late: 5, flat: .3, wrap, glow: .12, ...o }); }),
  ...many(n + 1, i => { const a = i / n * TAU, r = i < n ? .24 : 0; return [limb(m, [Math.sin(a) * r * .4, Math.cos(a) * r * .4, .1], .06, [Math.sin(a) * r, Math.cos(a) * r, .46], .085, i % 2 ? '#FFD24A' : '#FFB52E', { glow: .3, ...o })]; })]; };
// 一整束木棉花：七朵大的、兩顆花苞、滿天星，牛皮紙和紫色緞帶包起來
export const bouquet = (m, c = '#E8351F', d = '#FFB04A') => [limb(m, [0, -.62, 0], .1, [0, .34, .02], .5, '#FFF4E2', { clip: [.3, 1, 0, .2] }), limb(m, [0, -.58, .03], .1, [0, .24, .06], .5, '#E9CFA6', { clip: [-.5, 1, 0, .06] }), limb(m, [0, -.56, .06], .1, [0, .16, .1], .46, '#7A3B9A', { clip: [.62, 1, 0, -.1] }),
  ...many(11, i => { const a = i * 2.4, r = .34 + (i % 3) * .1; return egg(G(m, Math.sin(a) * r * 1.5, .5 + Math.cos(a) * .3 + (i % 2) * .16, .06 + (i % 3) * .05), [.055, .055, .055], '#FFFFFF', { glow: .4 }); }), ...both(k => [limb(m, [k * .3, .3, 0], .05, [k * .74, .86, .02], .04, '#6E7A3C'), egg(G(m, k * .8, .95, .02, 0, 0, -k * 34), [.12, .17, .12], c, { gloss: .5 }), egg(G(m, k * .76, .86, .02, 0, 0, -k * 34), [.13, .1, .13], '#6E5A34')]),
  ...[[0, .56, .4, .37], [-.43, .5, .2, .33], [.43, .52, .2, .33], [-.22, .9, .12, .33], [.25, .92, .1, .33], [0, .2, .46, .28], [0, 1.18, -.04, .28]].flatMap(([x, y, z, s], i) => kapok(mul(G(m, x, y, z, -14 - y * 24, x * 70, i * 25), size(s)), i % 3 === 1 ? [mix(c, '#FF8A5A', .3).reduce((h, v) => h + Math.round(v * 255).toString(16).padStart(2, '0'), '#'), d] : [c, d], {}, 4)),
  ring(G(m, 0, -.26, .05), [.23, .045, .23], '#F2C65A', { gloss: .7 }), ...both(k => [limb(m, [k * .05, -.24, .3], .05, [k * .27, -.14, .34], .1, '#F2C65A', { S: [1, 1, .5], gloss: .7 }), limb(m, [k * .04, -.28, .3], .04, [k * .16, -.66, .32], .06, '#F2C65A', { S: [1, 1, .5], gloss: .7 })])];
// 一片飄下來的花瓣
export const fallen = (m, s, c = '#E8412A') => strand(m, [0, -s, 0], [0, 0, s * .5], [0, s, 0], s * .62, c, { start: .5, late: 3, flat: .3, glow: .2, keep: 1, fly: 1 });
// ---------- 鞋子：鞋底、鞋身、鞋頭、鞋舌、鞋帶分開做 ----------
const SHOE = {
  mary: F => [egg(G(F, 0, .035, .1), [.19, .045, .335], '#15121C', { e: [.35, .85] }), egg(G(F, 0, .07, -.12), [.15, .07, .12], '#15121C', { e: [.35, .8] }), egg(G(F, 0, .145, .09), [.178, .125, .3], '#332E40', { e: [.85, .95] }), limb(F, [-.09, .235, .2], .013, [-.03, .262, .27], .017, '#A8A2C4', { glow: .5, thin: 1 }), egg(G(F, 0, .2, .02), [.115, .1, .15], WHITE), ring(G(F, 0, .205, .06, 14), [.115, .026, .165], '#1E1A28'), ...[0, 1, 2, 3].map(i => { const a = -1.25 + i * .62, b = a + .7, r = .162; return limb(F, [Math.sin(a) * r, .13 + Math.cos(a) * .14, .13], .027, [Math.sin(b) * r, .13 + Math.cos(b) * .14, .13], .027, '#1E1A28'); }), egg(G(F, .13, .23, .155, 0, 40), [.03, .034, .02], '#F2C65A', { gloss: .8 })],
  sneak: F => [egg(G(F, 0, .035, .1), [.205, .04, .35], '#FFFFFF', { e: [.35, .85] }), egg(G(F, 0, .085, .1), [.2, .038, .345], '#7A3B9A', { e: [.35, .85] }), egg(G(F, 0, .17, .09), [.18, .12, .3], '#F7F6FC', { e: [.85, .95] }), egg(G(F, 0, .125, .32), [.168, .085, .125], '#D9D6E6', { e: [.7, .95], clip: [0, 0, -1, .02] }), egg(G(F, 0, .22, -.13), [.13, .13, .1], '#7A3B9A', { e: [.7, .9] }), limb(F, [0, .28, .2], .062, [0, .4, .04], .07, '#EDEBF6', { S: [1.1, 1, 1] }), ...[0, 1, 2].map(i => limb(F, [-.075, .262 + i * .04, .235 - i * .062], .02, [.075, .27 + i * .04, .225 - i * .062], .02, i % 2 ? '#7A3B9A' : '#B9A4D6')), ...both(k => limb(F, [k * .172, .13, .2], .02, [k * .165, .23, .02], .026, '#7A3B9A')), ring(G(F, 0, .33, -.03, 12), [.115, .035, .13], '#EDEBF6')],
  boot: F => [egg(G(F, 0, .035, .1), [.205, .045, .35], '#15111F', { e: [.35, .85] }), egg(G(F, 0, .082, .1), [.198, .016, .342], '#F6C64A', { e: [.35, .85] }), egg(G(F, 0, .17, .09), [.18, .125, .3], '#332C47', { e: [.85, .95], gloss: .6 }), limb(F, [0, .2, -.03], .142, [0, .5, -.05], .15, '#332C47'), ring(G(F, 0, .52, -.05), [.135, .04, .135], '#6A35A0'), limb(F, [0, .28, .17], .05, [0, .5, .07], .05, '#231D33'), ...[0, 1, 2, 3].map(i => limb(F, [-.07, .27 + i * .065, .215 - i * .036], .016, [.07, .285 + i * .065, .21 - i * .036], .016, '#F6C64A')), limb(F, [-.1, .235, .2], .013, [-.02, .262, .28], .017, '#B4A8D8', { glow: .5, thin: 1 })],
};
const FIST = [[-.05, .05], [0, .06], [.05, .05]], WAYS = { peace: [[-.045, .3, -.13], [.045, .3, .1]], point: [[-.03, .32, -.02]], open: [[-.09, .22, -.16], [-.03, .27, -.05], [.035, .27, .05], [.09, .22, .15]], thumb: [] };
const CARRY = [-34, 34, 6, 4];
// 姿勢沒有另外指定的時候怎麼站：重心在一隻腳、另一腳往前或踮起來，頭微微歪、肩膀一高一低，兩手各做各的
const HANG = [-70, 60, -60, 44], STILL = { R: HANG, L: HANG, roll: 0, tilt: 0, sink: 0, slope: 0 }, EASE = {
  girl: { R: [-66, 48, -38, 26], L: [-58, 38, -4, -42], RF: [.02, 0, .12], LF: [-.03, 0, -.08], roll: -1.6, tilt: 5, sink: .03, slope: .03 },   // 一手垂著、一手放在肚子前
  boy: { R: [-66, 56, -50, 34], L: [-42, 105, -38, -62], RF: [.1, 0, .16], LF: [-.04, 0, -.08], roll: 2, tilt: -4, sink: .04, slope: -.035 },   // 左手插腰
  en: STILL, mu: STILL,   // 畢聯會兩個人維持原來的站法
  acu: { R: [-70, 42, -74, 18], L: [-64, 84, -72, -46], RF: [.12, 0, .2], LF: [-.08, 0, -.1], roll: 2.4, tilt: -5, sink: .05, slope: -.04 },   // 右手提包包、左手插口袋
  yiyi: { R: [-68, 44, -52, 22], L: [-62, 65, 48, -48], RF: [-.02, 0, .1], LF: [.02, 0, -.1], roll: -1.8, tilt: 6, sink: .03, slope: .03 },   // 左手搭在包包的帶子上
  chen: { R: [-58, 62, -44, 30], L: [-62, 48, -28, -34], RF: [.1, 0, .18], LF: [-.1, 0, -.1], roll: 1.6, tilt: -3, sink: .05, slope: -.03 },
  yue: { R: [-62, 42, -18, 12], L: [-60, 36, -10, -42], RF: [-.03, 0, .02], LF: [.04, .08, -.14, 26], roll: -1.6, tilt: 6, sink: .02, slope: .025 },
}, FLAT = [0, 0, 0];
// 學士袍胸前 V 領裡面：女生白襯衫打黑色領結，男生黑襯衫有扣子
const gownArt = (D, GOWN) => { const girl = stoled(D); return pic(`gown-${D.id}`, 512, 640, (x, w, h) => {
  x.fillStyle = GOWN[0]; x.fillRect(0, 0, w, h); const V = (a, b, s) => { x.fillStyle = s; x.beginPath(); x.moveTo(256 - a, 0); x.lineTo(256, b); x.lineTo(256 + a, 0); x.fill(); };
  V(190, 326, GOWN[2]); V(128, 224, girl ? '#FFFFFF' : '#2B2838'); if (girl) { x.fillStyle = '#D8D5E8'; x.beginPath(); x.moveTo(256, 224); x.lineTo(256, 60); x.lineTo(384, 0); x.fill(); x.strokeStyle = '#C9C5DC'; x.lineWidth = 4; x.beginPath(); x.moveTo(256, 90); x.lineTo(256, 210); x.stroke(); }
  else { x.strokeStyle = '#4C4862'; x.lineWidth = 5; x.beginPath(); x.moveTo(256, 214); x.lineTo(256, 20); x.stroke(); x.fillStyle = '#A9A4C4'; for (const y of [62, 118, 170]) { x.beginPath(); x.arc(256, y, 6, 0, 7); x.fill(); } }
}); };
export function human({ t = 0, turn = 0, nod = 0, tilt = 0, talk = 0, blink = 0, hop = 0, hold = 0, kind, cut, lid, pose = {} } = {}) {   // lid：戴著整個罩住頭頂的帽子
  const D = trim(cut, WHO[kind] || STREET[kind] || vogue(kind) || muse(kind)), GOWN = D.gown || BLACK, Z = EASE[D.id.replace(/\d+/, '')], own = !pose.RF && !pose.LF && !pose.y && !pose.whole, P = { R: Z.R, L: Z.L, al: 1, bag: !pose.R, tilt: Z.tilt, roll: Z.roll, ...(own && { RF: Z.RF, LF: Z.LF }), ...pose }, sink = own ? Z.sink : 0; if (hold && !P.grip && !P.left) P.R = CARRY; nod += P.nod || 0; turn += P.turn || 0; tilt += P.tilt || 0; talk = Math.max(talk, P.talk || 0);
  const b = Math.sin(t * W) * .016, z = D.tall, hy = 1.5 * z, sy = 2.44 * z + b, base = at(P.x || 0, hop + (P.y || 0), P.z || 0, 0, P.yaw || 0, 0), root = mul(base, mul(at(0, 1.1 - sink, 0, (P.lean || 0) * .8, 0, P.roll || 0), at(0, -1.1, 0))), low = P.whole ? mul(base, mul(at(0, .5, 0, P.lean || 0, 0, P.roll || 0), at(0, -.5, 0))) : base, up = P.whole ? low : root;
  const skin = D.skin, parts = [], arms = [], feet = [], gown = { strap: 1, skip: 1 }, wind = Math.sin(t * W) * .05 + (P.wind || 0) * (.5 + .5 * Math.sin(t * W * 2)), seat = Math.max(0, Math.min(1, -(P.y || 0) / .5)); let grip;
  // 腿：男生黑長褲，女生小腿和白襪子
  const inv = p => { const q = spot(low, p), d = [q[0] - up[12], q[1] - up[13], q[2] - up[14]]; return [0, 1, 2].map(i => up[i * 4] * d[0] + up[i * 4 + 1] * d[1] + up[i * 4 + 2] * d[2]); };   // 腳在地上，換成身體的座標
  const legs = []; for (const k of [-1, 1]) {
    const [fx, fy, fz, fp = 0] = P[k > 0 ? 'RF' : 'LF'] || FLAT, F0 = G(low, k * .23 + fx * .8, fy * 1.1, fz * 1.15, fp, k * 9), H = [k * .19, hy, 0], A = inv([k * .23 + fx * .8, fy * 1.1 + .24, fz * 1.15 - .02]), K = knee(H, A, .66 * z), pant = D.pant || '#2C2939'; legs.push([K, A, H]);
    if (D.girl) parts.push(limb(up, H, .22, K, .135, pant, { skip: 1 }), limb(up, K, .125, A, .1, D.calf || skin), limb(up, part(K, A, .66), .118, A, .112, D.sock || WHITE), ring(mul(up, at(...part(K, A, .66), 0, 0, 0)), [.112, .03, .112], D.lace || (D.sock ? '#7B3FC0' : '#E4E1F0')));
    else parts.push(limb(up, H, .23, K, .17, pant, { skip: 1 }), limb(up, K, .165, part(K, A, .88), .15, pant), ring(mul(up, at(...part(K, A, .86), 0, 0, 0)), [.13, .035, .13], '#1F1C2A'), limb(up, part(K, A, .9), .11, A, .11, WHITE));
    parts.push(...(D.kicks || SHOE[D.shoe])(F0, k)); feet.push({ m: G(F0, 0, 0, .1), w: .2, l: .33, r: .2 });
  }
  // 身體：襯衫和褲頭永遠都在；學士袍可以換掉（標 strap）
  const pants = D.pant || '#2C2939', wd = D.wide, chest = G(up, 0, 2.1 * z + b, 0), shirt = D.shirt || (stoled(D) ? WHITE : '#2B2838'); parts.push(limb(up, [0, sy - .18, 0], wd * .86, [0, hy + .1, 0], D.girl ? .29 : .35, shirt, { S: [1, 1, .72], skip: 1 }), limb(up, [0, hy + .16, 0], .34, [0, hy - .08, 0], .36, pants, { S: [1, 1, .8], skip: 1 }));
  const art = gownArt(D, GOWN), hem = D.hem, SZ = [1, 1, .74], rb = wd * 1.36 + .1 + seat * .12, blow = Math.tanh(wind * .6), B0 = [blow * .46, hem - .1, seat * .5 - blow * .24], top = sy - .5, N = 14, thick = D.girl ? .16 : .2;
  // 下襬在 a 方向（0 是正面）的那一點：風再大，吹不到的那一面也是貼在腿上，不會從腿中間穿過去。膝蓋往前頂的時候，布跟著被頂出去
  const skirt = (a, y0, w) => { const d = unit([Math.sin(a), 0, Math.cos(a) * .74]), lee = Math.max(0, d[0] * Math.sign(blow)) * Math.abs(blow), R = rb * .9 * (1 + .05 * Math.abs(blow) * Math.sin(a * 3 - t * W * 2)), q = [B0[0] + Math.sin(a) * R, B0[1] + lee * .16, B0[2] + Math.cos(a) * R * .74], from = [Math.sin(a) * w, Math.cos(a) * w * .74], far = p => p[0] * d[0] + p[2] * d[2] + thick; let push = 0;
    for (const [K, A] of legs) { const u = Math.min(1, Math.max(0, (K[1] - hem) / Math.max(.01, K[1] - A[1]))); push = Math.max(push, far(part(K, A, u)) - dots(q, d)); const v = (y0 - K[1]) / (y0 - q[1]); if (v > .2 && v < 1) push = Math.max(push, (far(K) - (from[0] + (q[0] - from[0]) * v) * d[0] - (from[1] + (q[2] - from[1]) * v) * d[2]) / v); } return add(q, d, Math.min(push, .7)); };
  if (D.suit) parts.push(...D.suit({ D, up, base, sy, hy, wd, z, t, wind, seat, hold, legs, P }).map(q => ({ ...q, ...gown }))); else {   // 石曜辰、花令月穿自己的衣服，寫在 muse.js
  parts.push(limb(up, [0, sy - .15, 0], wd * 1.02, [0, hy + .1, 0], wd * 1.0, GOWN[0], { S: SZ, pic: art, box: [0, (sy + .28 + hem) / 2 - .02, wd * 2.7, sy + .3 - hem], ...gown }), limb(up, [0, hy + .3, 0], wd * .98, B0, rb * .92, GOWN[1], { S: SZ, clip: [0, -1, 0, -hem], ...gown }));
  // 百褶：一條一條從胸口垂到下襬，越往下越寬，下襬才有波浪
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * TAU, s = Math.sin(a), c = Math.cos(a), y0 = c > .6 ? top - .24 : top; parts.push(limb(up, [s * wd * .9, y0, c * wd * .9 * .74], .085, skirt(a, y0, wd * .9), rb * .27, GOWN[i % 2], { clip: [0, -1, 0, -(hem + (i % 2) * .02)], ...gown })); }
  // 白色領口：立體的兩條，從後頸繞到胸前收成 V
  const VM = G(up, 0, sy - .28, 0), vz = wd * .78; parts.push(ring(G(up, 0, sy + .1, -.03, 14), [wd * .64, .075, wd * .56], WHITE, { tall: 1.7, clip: [0, 0, 1, .1], ...gown }), ...both(k => strand(VM, [k * wd * .56, .45, wd * .3], [k * wd * .47, .04, vz * .93], [k * .012, -.42, vz + .035], .09, WHITE, { start: 1, late: 14, flat: .34, ...gown })).slice(D.stole ? 2 : 0), ...(D.stole ? both(k => strand(up, [k * .03, sy + .17, wd * .66], [k * .105, sy + .06, wd * .8], [k * .19, sy - .16, wd * .82], .1, WHITE, { start: 1, late: 3.4, flat: .3, ...gown })) : []));
  if (D.stole) parts.push(...stole(up, D, sy, k => skirt(k * .42, top - .24, wd * .9), blow), egg(G(up, 0, sy + .01, wd * .76, 10), [.055, .05, .035], '#221D30', gown), strand(up, [0, sy, wd * .78], [0, sy - .17, wd * .84], [0, sy - .42, wd * .86], .062, '#221D30', { start: .6, late: 9, flat: .3, ...gown }));
  else if (D.girl) parts.push(...both(k => limb(up, [k * .02, sy + .03, wd * .72], .03, [k * .115, sy + .06, wd * .66], .055, '#2B2838', { S: [1, 1, .9], ...gown })), egg(G(up, 0, sy + .035, wd * .75), [.035, .04, .03], '#2B2838', gown));
  }
  // 舉到頭旁邊的手：頭和頭髮比較大，手推到頭髮外面才看得到
  const hs = D.head, up0 = D.slim ? .59 : .56, HC = [0, sy + .32 + up0 * hs, .04], HR = [(D.slim ? .86 : .94) * hs, .8 * hs, (D.slim ? .76 : .78) * hs], apart = p => { const q = p.map((v, i) => (v - HC[i]) / HR[i]), l = len(q); return l > 1.1 || !l ? p : q.map((v, i) => HC[i] + v / l * 1.1 * HR[i]); };
  for (const k of [-1, 1]) {
    const S = [k * (wd + .02), sy + k * Z.slope, 0], A = P[k > 0 ? 'R' : 'L'], wob = A === Z.R || A === Z.L ? Math.sin(t * W) * 1.5 : 0, E = add(S, dir(A[0], A[1] + wob, k), .5 * P.al ** .5 * z), F = apart(add(E, dir(A[2], A[3] + wob, k), .5 * P.al ** .5 * z)), M = part(E, F, .62), y = unit(sub(F, E)), side = Math.abs(y[2]) > .92 ? [0, 1, 0] : [0, 0, 1], xx = unit(cross(y, side)), zz = cross(xx, y), B = mul(up, [...xx, 0, ...y, 0, ...zz, 0, ...F, 1]), way = P[k > 0 ? 'rh' : 'lh'] || (P.mouth === 'grin' && P.eye === 'joy' && A[2] > 40 ? 'open' : '');
    const palm = D.glove || skin, bare = D.bare ? skin : shirt; parts.push(limb(up, S, .15, E, D.bare ? .1 : .125, bare), limb(up, E, D.bare ? .095 : .12, part(E, F, .5), D.bare ? .085 : .11, bare), limb(up, part(E, F, .4), .085, F, .07, palm), ...(D.suit ? [] : [limb(up, part(E, F, .56), .112, part(E, F, .74), .112, WHITE, { clip: [...y, dots(part(E, F, .8), y)], ...gown })]), egg(G(B, 0, .07, 0), [.1, .115, .085], palm), limb(B, [k * -.08, .03, .03], .038, [k * -.12, .13, .07], .032, palm));
    parts.push(...(WAYS[way] || FIST.map(([a, l]) => [a, l, 0])).map(([a, l, d]) => limb(B, [a, .1, .02], .036, [a + d * .7, l + .1, way ? .02 : .045], .032, palm))); if (way === 'thumb') parts.push(limb(B, [k * -.06, .08, .02], .04, [k * -.1, .3, .06], .036, palm));
    // 寬袖子：袖子也是一褶一褶的，袖口垂下來一點，裡面看得到深色的襯裡
    if (D.arm) parts.push(...D.arm({ D, up, k, S, E, F, B, y, t }).map(q => ({ ...q, ...gown }))); else {
    const drop = add(M, [0, -.07, 0]), v = unit(sub(drop, E)), end = add(drop, v, .02), cut = { clip: [...v, dots(drop, v)], ...gown }; parts.push(egg(G(up, ...add(S, [k * -.05, .02, 0])), [.235, .205, .235], GOWN[0], gown), limb(up, S, .205, E, .2, GOWN[1], gown), limb(up, E, .19, end, .235, GOWN[2], cut));
    parts.push(...many(7, i => { const a = i / 7 * TAU, u = [0, 1, 2].map(j => xx[j] * Math.cos(a) + zz[j] * Math.sin(a)); return limb(up, add(E, u, .1), .115, add(end, u, .185), .105, GOWN[i % 2], cut); }), ring(mul(up, [...(q => [...q, 0, ...v, 0, ...cross(q, v), 0])(unit(cross(v, side))), ...drop, 1]), [.258, .02, .258], D.stole ? '#F6C64A' : GOWN[1], gown)); 
    }
    arms.push({ k, S, E, F, r: .15, w: .11 }); if (k === (P.left ? -1 : 1)) grip = at(...spot(up, add(F, y, .08)));
  }
  // 脖子和頭。頭放大一點，帽子、眼鏡、耳環跟著放大
  parts.push(limb(up, [0, sy + .02, -.02], .14, [0, sy + .42, .02], .125, D.shade, { skip: 1 })); parts.push(ring(G(up, 0, sy + .16, 0, 10), [.17, D.girl ? .045 : .05, .16], D.choker || (stoled(D) ? '#FFFFFF' : '#2B2838'), { tall: 1.55, skip: 1 }));
  const H = G(up, 0, sy + .32, .02, -nod, turn, -tilt), C = mul(G(H, 0, up0 * hs, .02), size(hs)), shut = blink > .5 && !['joy', 'sleep'].includes(P.eye) ? 'sleep' : P.eye || D.eye || '', art2 = face(D, shut, talk > .05 ? '' : P.mouth || D.lips || '', talk > .5 ? 2 : talk > .05 ? 1 : 0);
  parts.push(D.slim ? egg(G(C, 0, .0, -.02), [.625, D.girl ? .655 : .68, .6], skin, { pic: art2, box: [0, -.03, 1.5, 1.5], e: [D.girl ? 1.27 : 1.2, 1], glow: .76, ...S0 }) : egg(G(C, 0, .02, -.02), D.girl ? [.68, .6, .61] : [.665, .61, .6], skin, { pic: art2, box: [0, -.05, 1.5, 1.5], e: [.9, 1], shape: [0, D.girl ? .055 : .035, 0], glow: .76, ...S0 }));
  for (const k of [-1, 1]) { const [X, Y, Z] = D.slim ? [.62, -.08, -.02] : [.685, -.09, -.04]; parts.push(egg(G(C, k * X, Y, Z, 0, k * 20), D.slim ? [.07, .15, .11] : [.065, .13, .1], skin, { ...S0, hair: 1 }), egg(G(C, k * (X + .033), Y, Z + .04, 0, k * 30), [.03, .085, .057], D.shade, { ...S0, hair: 1 })); }
  // 長髮垂在背後，抬頭、趴下的時候不能跟著頭轉，不然會從胸口穿出來：位置跟頭一樣，角度只跟一點點
  const back = mul(G(up, 0, sy + .32, .02, -Math.max(0, nod) * .5, turn * .85, -tilt * .6), size(hs)); back.splice(12, 3, C[12], C[13], C[14]);
  const gust = (P.wind || 0) * -.07 * (1 + .5 * Math.sin(t * W * 2)); if (!P.veil) parts.push(...((lid && D.under) || D.hair || HAIR[D.style])(C, D.lock, t, gust, back), ...((!D.plain && PIN[D.style]?.(C, gust)) || []).map(q => ({ ...q, ...S0, hair: 1, bow: 1 })));
  if (D.near) parts.push(...D.near({ D, base, up, C, sy, hy, wd, arms, t, P }).map(q => (q.fly ? { ...q, air: 1 } : q)));   // 飄在旁邊的寶石、腳邊的小狗小貓
  // 衣服的位置：夥伴的衣服是照大頭大身體做的，把那套座標縮小、移到這個身體上
  const kb = .6, sh = [0, sy - 1.86 * kb, 0], body = mul(up, mul(at(...sh), size(kb))), to = p => p.map((v, i) => (v - sh[i]) / kb), look = mul(C, mul(at(0, -.13, .01), size(.6))), lip = mul(C, mul(at(0, -.24, .02), size(.6)));   // look：眼鏡對準眼睛；lip：叼著、咬著的東西對準嘴巴；帽子要罩得住頭髮，所以三套
  const f = { parts, orb: [{ m: C, r: .66 * hs }, { m: chest, r: wd * .9 }], view: { side: 0 }, A: { kind: 'dog', human: D, root: body, base, head: mul(C, D.slim ? mul(at(0, .12, -.05), size(.83)) : mul(at(0, .09, -.07), size(.86))), hs: [1.17, D.slim ? 1.1 : 1.08, 1.17], look, body: G(body, 0, 1.16, 0), bs: [wd / kb * 1.02, .84, wd / kb * .78], arms: arms.map(a => ({ ...a, S: to(a.S), E: to(a.E), F: to(a.F), r: a.r / kb, w: a.w / kb })), feet, grip: mul(grip, size(.82)), t,
    waist: { m: G(up, 0, hy + .22, 0), x: .37, z: .29 }, neck: { m: G(up, 0, sy + .12, 0, 6), x: .27, z: .24 }, tag: mul(G(up, 0, sy - .3, wd * .74, -8), size(.62)), chest: { y: 1.5, z: wd / kb * .76, w: .8 },
    shell: (c, o = {}) => [limb(up, [0, sy - .13, 0], wd * 1.0, [0, hy + (o.long ? -.1 : .16), 0], wd * (D.girl ? .92 : .98), c, { S: [1, 1, .76], skip: 1, clip: [0, -1, 0, -(hy + (o.long ? -.16 : .04))], ...(o.x && { ...o.x, box: [0, sy - .34, wd * 1.5, wd * 1.0] }) })],
    sleeve: (c, long, cuff) => arms.flatMap(({ S, E, F }) => { const M = long ? part(E, F, .72) : part(S, E, .78); return [egg(G(up, ...S), [.21, .2, .21], c), limb(up, S, .19, long ? E : M, .18, c), ...(long ? [limb(up, E, .18, M, .15, c)] : []), ...(cuff ? [limb(up, part(long ? E : S, M, .88), .165, M, .165, cuff)] : [])]; }) } };
  f.bottom = (c, d, long, tall) => [limb(up, [0, hy + .2, 0], .37, [0, hy - .1, 0], .4, c, { S: [1, 1, .8], skip: 1 }), ring(G(up, 0, hy + .26, 0), [.36, .05, .29], d, { tall, skip: 1 })];
  parts.push(...(P.add?.({ ...f, A: { ...f.A, head: P.veil ? f.A.head : lip } }) || []).map(q => ({ ...q, air: q.fly, prop: q.keep ? 0 : 1 }))); return f;   // keep：手上拿別的東西時也留著（飄在旁邊的）
}
