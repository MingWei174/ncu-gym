// 貼圖：用傳的人自己的角色現場畫，所以每個人傳出來的都不一樣
import { still } from './doll.js';
import { SETS } from './goods.js';
export { SETS };
import * as T from './town.js';

// ---------- 旁邊的小圖：畫在 (0, 0) 附近，大約 30 見方 ----------
const fill = (x, c, f) => { x.fillStyle = c; x.beginPath(); f(); x.fill(); }, line = (x, c, w, ...pts) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; for (const p of pts) { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); } }, ball = (x, c, a, b, r) => fill(x, c, () => x.arc(a, b, r, 0, 7));
const heart = (x, a, b, s, c) => fill(x, c, () => { x.moveTo(a, b + s); x.bezierCurveTo(a - s * 1.5, b - s * .1, a - s * .9, b - s * 1.2, a, b - s * .4); x.bezierCurveTo(a + s * .9, b - s * 1.2, a + s * 1.5, b - s * .1, a, b + s); }), star = (x, a, b, r, c) => fill(x, c, () => { for (let i = 0; i < 10; i++) { const q = i / 10 * 6.283 - 1.57, k = i % 2 ? r * .46 : r; x.lineTo(a + Math.cos(q) * k, b + Math.sin(q) * k); } });
const drop = (x, a, b, s, c = '#5FB4EE') => fill(x, c, () => { x.moveTo(a, b - s * 1.5); x.quadraticCurveTo(a + s * 1.3, b + s * .2, a, b + s); x.quadraticCurveTo(a - s * 1.3, b + s * .2, a, b - s * 1.5); });
const ART = {
  wind: x => line(x, '#9CC6E8', 4, [[-14, -8], [10, -8]], [[-8, 2], [16, 2]], [[-16, 12], [4, 12]]), spark: x => { star(x, 0, 0, 13, '#FFC94A'); star(x, 15, -13, 6, '#FFC94A'); }, sweat: x => { drop(x, -4, 0, 9); drop(x, 12, -8, 6); }, star: x => { star(x, 0, 0, 16, '#FFC94A'); star(x, -17, 12, 7, '#FFC94A'); star(x, 17, 11, 6, '#FFC94A'); },
  heart: x => { heart(x, 0, 0, 12, '#F2607D'); heart(x, 16, -13, 6, '#F59BB0'); }, bolt: x => fill(x, '#FFC94A', () => { x.moveTo(4, -18); x.lineTo(-10, 3); x.lineTo(-1, 3); x.lineTo(-5, 18); x.lineTo(11, -5); x.lineTo(2, -5); x.closePath(); }), moon: x => { fill(x, '#FFD76B', () => { x.arc(0, 0, 13, .6, 5.2); x.quadraticCurveTo(-4, -2, 11, 7); }); line(x, '#8FB4E8', 3, [[10, -14], [18, -14], [10, -5], [18, -5]]); },
  sun: x => { ball(x, '#FFB52E', 0, 0, 9); line(x, '#FFB52E', 3.4, ...Array.from({ length: 8 }, (_, i) => { const q = i * .785; return [[Math.cos(q) * 13, Math.sin(q) * 13], [Math.cos(q) * 18, Math.sin(q) * 18]]; })); }, ok: x => { ball(x, '#2F9455', 0, 0, 14); line(x, '#FFFFFF', 4, [[-6, 0], [-1, 5], [7, -5]]); }, cross: x => line(x, '#E2574C', 6, [[-9, -9], [9, 9]], [[9, -9], [-9, 9]]),
  leg: x => { fill(x, '#C9762E', () => x.ellipse(-3, -4, 12, 9, .7, 0, 7)); line(x, '#FBF3E2', 5, [[5, 5], [12, 12]]); ball(x, '#FBF3E2', 14, 11, 3.6); ball(x, '#FBF3E2', 11, 14, 3.6); }, flower: x => { for (let i = 0; i < 5; i++) ball(x, '#F59BB0', Math.cos(i * 1.257) * 8, Math.sin(i * 1.257) * 8, 6.5); ball(x, '#FFC94A', 0, 0, 5); }, pin: x => { fill(x, '#E2574C', () => { x.arc(0, -5, 11, 2.7, .44); x.lineTo(0, 17); x.closePath(); }); ball(x, '#FFFFFF', 0, -5, 4.4); },
  crowd: x => { for (const [a, b, s] of [[-13, 3, 6], [13, 3, 6], [0, -3, 7.5]]) { ball(x, '#B98F6A', a, b - s, s * .8); fill(x, '#8E6B4A', () => x.ellipse(a, b + s * .8, s, s * .9, 0, Math.PI, 0)); } }, fire: x => { fill(x, '#F2622E', () => { x.moveTo(0, -19); x.bezierCurveTo(15, -6, 15, 14, 0, 15); x.bezierCurveTo(-15, 14, -13, 0, -5, -5); x.quadraticCurveTo(-3, -9, 0, -19); }); fill(x, '#FFC94A', () => { x.moveTo(1, -4); x.bezierCurveTo(9, 3, 7, 13, 0, 13); x.bezierCurveTo(-8, 12, -5, 3, 1, -4); }); },
  mad: x => line(x, '#E2574C', 4.4, [[-12, -4], [-4, -4], [-4, -12]], [[12, -4], [4, -4], [4, -12]], [[-12, 4], [-4, 4], [-4, 12]], [[12, 4], [4, 4], [4, 12]]), tear: x => { drop(x, -7, 4, 7); drop(x, 7, 8, 9); }, note: x => { ball(x, '#7A3B9A', -8, 9, 5.4); ball(x, '#7A3B9A', 9, 5, 5.4); line(x, '#7A3B9A', 3.4, [[-3.4, 9], [-3.4, -12], [13.4, -15], [13.4, 5]]); }, dots: x => { for (const i of [-1, 0, 1]) ball(x, '#8A84A0', i * 12, 0, 4.2); },
  snow: x => line(x, '#6FB4E8', 3, ...[0, 1, 2].map(i => { const q = i * 1.047; return [[Math.cos(q) * 15, Math.sin(q) * 15], [-Math.cos(q) * 15, -Math.sin(q) * 15]]; }), ...Array.from({ length: 6 }, (_, i) => { const q = i * 1.047, p = (r, e) => [Math.cos(q + e) * r, Math.sin(q + e) * r]; return [p(13, .3), p(8, 0), p(13, -.3)]; })), gift: x => { fill(x, '#E2574C', () => x.roundRect(-13, -4, 26, 18, 3)); fill(x, '#C9392F', () => x.roundRect(-15, -9, 30, 7, 2.5)); fill(x, '#FFC94A', () => x.rect(-3, -9, 6, 23)); line(x, '#FFC94A', 3.6, [[0, -9], [-8, -16], [-9, -10], [0, -9]], [[0, -9], [8, -16], [9, -10], [0, -9]]); },
  book: x => { fill(x, '#3E7CC2', () => x.roundRect(-15, -10, 30, 21, 3)); fill(x, '#FFFFFF', () => { x.moveTo(-12, -8); x.quadraticCurveTo(-4, -11, 0, -6); x.quadraticCurveTo(4, -11, 12, -8); x.lineTo(12, 7); x.quadraticCurveTo(4, 4, 0, 9); x.quadraticCurveTo(-4, 4, -12, 7); }); line(x, '#A9B8D0', 2, [[0, -6], [0, 9]]); }, chest: x => { fill(x, '#8A5B34', () => x.roundRect(-15, -3, 30, 16, 3)); fill(x, '#A8733F', () => x.ellipse(0, -3, 15, 11, 0, Math.PI, 0)); line(x, '#FFC94A', 3.4, [[-15, -3], [15, -3]]); fill(x, '#FFC94A', () => x.roundRect(-4, -6, 8, 9, 2)); }, coin: x => { ball(x, '#F2B632', 0, 0, 14); ball(x, '#FFDB7A', 0, 0, 10); line(x, '#B87A12', 3.4, [[-5, 0], [5, 0]], [[-5, -4], [-5, 4]], [[5, -4], [5, 4]]); }, eye: x => { for (const a of [-9, 9]) { fill(x, '#FFFFFF', () => x.ellipse(a, 0, 8, 10, 0, 0, 7)); ball(x, '#2A2140', a + 2, 1, 4.6); } },
};

// [代號, 說什麼, 松鼠的姿勢, 狗的姿勢, 字的顏色, 旁邊的小圖, 哪一套]
export const STICKERS = Object.fromEntries([
  ['go', '出發去練', 'run', 'dash', '#D8472F', 'wind'], ['join', '一起練嗎', 'peace', 'hi', '#7A3B9A', 'spark'], ['wait', '等我一下', 'think', 'beg', '#2F6FB8', 'sweat'], ['here', '我到了', 'wave', 'hi', '#2F9455', 'pin'],
  ['busy', '人好多', 'tired', 'guard', '#B5531B', 'crowd'], ['free', '沒人快來', 'cheer', 'yay', '#2F9455', 'spark'], ['sore', '腿好痠', 'sit', 'down', '#4F5BA3', 'bolt'], ['done', '練完了', 'flex', 'five', '#D8472F', 'fire'],
  ['pr', '新紀錄', 'trophy', 'yay', '#B87A12', 'star'], ['wow', '太強了', 'love', 'adore', '#D9527A', 'heart'], ['ok', '沒問題', 'salute', 'guard', '#2F9455', 'ok'], ['nope', '今天不行', 'shy', 'doze', '#4F5BA3', 'cross'],
  ['food', '吃蛋白質', 'munch', 'beg', '#B5531B', 'leg'], ['night', '晚安', 'nap', 'doze', '#4B4FA0', 'moon'], ['morn', '早安', 'side', 'play', '#C97A0E', 'sun'], ['thx', '謝謝', 'bow', 'hug', '#D9527A', 'flower'],
  ['spot', '幫我保護', 'squat', 'beg', '#D8472F', 'bolt', 'stgym'], ['last', '最後一下', 'squat', 'dash', '#B5531B', 'sweat', 'stgym'], ['rest', '休息太久', 'hips', 'guard', '#4F5BA3', 'dots', 'stgym'], ['light', '這週練輕的', 'tree', 'play', '#2F9455', 'flower', 'stgym'],
  ['exam', '要考試了', 'tired', 'doze', '#4F5BA3', 'book', 'stuni'], ['over', '考完了', 'jump', 'yay', '#D8472F', 'star', 'stuni'], ['spy', '松鼠在看你', 'munch', 'idle', '#B5531B', 'eye', 'stuni'], ['lake', '中大湖見', 'run', 'dash', '#2F6FB8', 'wind', 'stuni'],
  ['haha', '哈哈哈', 'cheer', 'play', '#C97A0E', 'note', 'stmood'], ['cry', '哭了', 'shy', 'howl', '#2F6FB8', 'tear', 'stmood'], ['mad', '生氣', 'box', 'guard', '#D8472F', 'mad', 'stmood'], ['dots', '無言', 'hips', 'idle', '#6B6480', 'dots', 'stmood'],
  ['best', '最強隊友', 'chest', 'five', '#7A3B9A', 'star', 'stlove'], ['miss', '好久沒一起練', 'sit', 'adore', '#D9527A', 'tear', 'stlove'], ['hug', '抱一個', 'love', 'hug', '#D9527A', 'heart', 'stlove'], ['proud', '你做到了', 'trophy', 'yay', '#B87A12', 'heart', 'stlove'],
  ['cold', '好冷不想動', 'nap', 'down', '#2F6FB8', 'snow', 'stwin'], ['xmas', '聖誕快樂', 'cheer', 'yay', '#C9392F', 'gift', 'stwin'], ['bun', '暖身先', 'side', 'play', '#C97A0E', 'fire', 'stwin'], ['snowy', '下雪了', 'jump', 'catch', '#2F6FB8', 'snow', 'stwin'],
  ['rich', '恭喜發財', 'luck', 'beg', '#C9392F', 'coin', 'stluck'], ['newy', '新年快樂', 'jump', 'yay', '#C9392F', 'fire', 'stluck'], ['cake', '少吃年糕', 'think', 'guard', '#B5531B', 'leg', 'stluck'], ['lucky', '開工大吉', 'flex', 'dash', '#B87A12', 'coin', 'stluck'],
  ['atk', '一起打魔王', 'box', 'dash', '#7A3B9A', 'fire', 'stboss'], ['near', '就差一點', 'run', 'dash', '#D8472F', 'bolt', 'stboss'], ['win', '打贏了', 'hero', 'yay', '#B87A12', 'star', 'stboss'], ['box', '開到寶箱', 'trophy', 'five', '#B5531B', 'chest', 'stboss'],
].map(([id, say, me, pet, ink, art, set = 'base']) => [id, { id, say, me, pet, ink, art, set }]));
export const inSet = k => Object.values(STICKERS).filter(s => s.set === k);

// 白邊：把整個人塗白，往外多蓋一圈
function outlined(x, c, a, b, r = 4) {
  const w = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }), q = w.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#FFFFFF'; q.fillRect(0, 0, w.width, w.height); Object.assign(w, { w: c.w, h: c.h, ox: c.ox, oy: c.oy });
  for (let i = 0; i < 14; i++) T.put(x, w, a + Math.cos(i * .449) * r, b + Math.sin(i * .449) * r); T.put(x, c, a, b);
}
export const S = 150;   // 一張 150 見方
export function sticker(id, d, res = 2) {
  const s = STICKERS[id], who = { ...d, pose: s[d.who === 'pet' ? 'pet' : 'me'] };
  return T.sprite(`stick-${id}-${d.who}-${JSON.stringify(d.wear)}-${d.g ? Object.values(d.g).map(n => Math.round(n * 9)).join('') : ''}`, S, S, 0, 0, res, 'day', () => {
    const x = T.kit.pen(), c = still(who, { h: 126, res: res + 1, t: 1.1, turn: d.who === 'pet' ? 10 : -10 }); outlined(x, c, 74, 124);
    x.save(); x.translate(120, 30); x.shadowColor = '#FFFFFF'; x.shadowBlur = 0; ART[s.art](x); x.restore();
    let size = 27; x.font = `700 ${size}px GoRound, sans-serif`; const w = x.measureText(s.say).width; if (w > 132) size *= 132 / w; x.font = `700 ${size}px GoRound, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.translate(S / 2, 131); x.rotate(-.05); x.strokeStyle = '#FFFFFF'; x.lineWidth = 9; x.strokeText(s.say, 0, 0); x.fillStyle = s.ink; x.fillText(s.say, 0, 0);
  });
}
