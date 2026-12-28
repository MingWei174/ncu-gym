// 松果賞的畫面：活動看板、整箱的籤、獎品和機率、撕開的那一刻。規則在 prize.js
import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { ARTS } from './arts.js';
import { backdrop } from './backs.js';
import { Capsule, CapsuleCap } from './capsule.js';
import { Chest } from './chest.js';
import { DOGS } from './cast.js';
import { Crew, Doll } from './dex.js';
import { drawDoll, Stage, still } from './doll.js';
import { drawGood, isLand } from './depot.js';
import { petal, posy } from './flora.js';
import { aura, glow, rays, rgba, rnd, starry } from './fx.js';
import { KINDS as LINES } from './garage.js';
import { GOODS } from './goods.js';
import { num } from './log.js';
import { Good } from './map.js';
import { POSES } from './poses.js';
import { sky } from './grounds.js';
import { coming, copies, daysTo, gradeName, gradeOf, LAMPS, mine, MONTHS, onNow, pine, pool, pulls, size, STAMPS, starNow, tickets, titled } from './prize.js';
import { goodsOf, melt, rewards, seat } from './rewards.js';
import { sfx } from './sound.js';
import { drawStarBoard, StarBox } from './stars.js';
import { H, Kuji, W } from './ticket.js';
import { inSet, S as STK, sticker } from './stickers.js';
import { THEMES } from './themes.js';
import { RANK, titleOf } from './titles.js';
import * as T from './town.js';
import { Art, calm, Coin, Gem, Icon, Limit, Tabs8, vibrate } from './ui.js';
import { homeAt, nowPool, SIDES, tries } from './duet.js';
import { Duet, DuetCap } from './pools.js';
import { Luxe, LuxeCap } from './salon.js';
import { luxeNow } from './luxe.js';
import { BOX, boxAt, isOpen, rounds, tokens } from './union.js';
import { ITEMS } from './wear.js';

const md = d => `${+d.slice(5, 7)}/${+d.slice(8)}`; export const last = to => C.ymd(new Date(to + 'T12:00') - C.DAY);
export const full = d => `${d.slice(0, 4)}/${md(d)}`;
// 倒數到最後一秒。結束的那一刻自己重算，不用重開
export function Count({ to, onEnd }) {
  const [, tick] = useState(0), s = Math.max(0, Math.floor((new Date(to + 'T00:00') - Date.now()) / 1e3)); useEffect(() => { const t = setInterval(() => tick(n => n + 1), 1e3); return () => clearInterval(t); }, []); useEffect(() => { if (!s) onEnd(); }, [!s]);
  return html`<div class=${`until ${s < 86400 ? 'hot' : ''}`} role="timer" aria-label="離結束還有"><small>離結束</small>${[[Math.floor(s / 86400), '天'], [Math.floor(s / 3600) % 24, '時'], [Math.floor(s / 60) % 60, '分'], [s % 60, '秒']].map(([n, u]) => html`<span key=${u}><b class="num">${String(n).padStart(2, '0')}</b><small>${u}</small></span>`)}</div>`;
}
// 獎品的代號：c 金幣、g 鑽石、k 扭蛋代幣、t 松果賞的籤、s1 彩虹種子、x4 星光寶箱，其他是東西的代號
export const isCash = id => /^([gcxk]\d+|t\d\w+|s1)$/.test(id), SHORT = { g: '顆鑽石', c: '金幣' };
// 扭蛋還會轉到商店裡沒有的東西：學生會館、畢聯會館、稱號、插圖
const artOf = id => ARTS.find(a => a.id === id);
export const prizeName = id => (id === 's1' ? '彩虹種子' : id === 'x4' ? '星光寶箱' : /^k\d+$/.test(id) ? `扭蛋代幣 ${id.slice(1)} 個` : /^t\d\w+$/.test(id) ? `松果賞的籤 ${id[1]} 張` : isCash(id) ? `${num(+id.slice(1))} ${SHORT[id[0]]}` : boxAt(id) ? BOX[boxAt(id)].home : homeAt(id) ? SIDES[homeAt(id)].home : goodsOf(id)?.name || (artOf(id) ? `插圖「${artOf(id).name}」` : titleOf(id) ? `稱號「${titleOf(id).name}」` : id));
const KINDS = { hair: '髮型', crew: '小隊的貴賓', dog: '角色', pose: '姿勢', coat: '毛色', land: '大型建築', deco: '裝飾', bg: '會動的背景', stick: '貼圖', theme: '佈景主題' }; export const kindOf = id => { const i = !isCash(id) && goodsOf(id); if (boxAt(id)) return '可以合成的特殊房子'; if (homeAt(id)) return '可以升到八級的房子'; if (!i && !isCash(id)) return artOf(id) ? '手繪插圖' : `${RANK[titleOf(id).rank]}稱號`; return i ? i.slot === 'ride' ? LINES[i.kind] : i.slot === 'crew' && i.limit !== 'luxe' ? '限定小隊員' : `${i.limit ? '限定' : ''}${KINDS[i.slot] || '服裝'}` : ''; };
const dollOf = (id, g) => { const i = ITEMS[id], p = i.slot === 'pose' ? POSES[id.slice(1)].who : 'me', w = /^(chen|yue)$/.test(p) ? p + (id.match(/\d\d$/)?.[0] || '00') : DOGS[id.slice(1)] ? id.slice(1) : p === 'lead' ? ['yiyi', 'acu', 'ncugirl', 'ncuboy', 'ncumu', 'ncuen'][id.charCodeAt(id.length - 1) % 6] : p;   // 石曜辰、花令月的姿勢由那個月的他來做；套裝的姿勢由穿那一套的人來做；六位同學共用的，輪流示範
  if (i.only) return { who: 'pet', wear: { dog: `${i.only[0]}.0`, [i.slot]: `${id}.${Math.min(1, i.colors.length - 1)}` } };   // 髮型：戴在能用的那個人頭上
  return i.slot === 'dog' ? { who: 'pet', wear: { dog: `${id}.0` } } : i.slot === 'pose' ? { who: w === 'me' ? 'me' : 'pet', g, wear: w === 'me' ? {} : { dog: `${w}.0` }, pose: id.slice(1) } : { who: 'me', g, wear: i.slot === 'bg' ? {} : { [i.slot]: `${id}.0` }, pose: i.slot === 'coat' || i.slot === 'bg' ? 'cheer' : i.slot === 'hand' ? 'wave' : 'peace' }; };
// 彩虹種子：會發光的一顆
export const Seed = ({ size = 60, rare = 1 }) => html`<span class="good" style=${`width:${size}px`}><${Art} w=${60} h=${60} every=${80} deps=${[rare]} draw=${(x, w, h, t) => { if (rare) glow(x, 30, 32, 28 + 2 * Math.sin(t * 3), '#FFFFFF', .8); const q = x.createLinearGradient(14, 10, 46, 54); rare ? ['#FF8FB0', '#FFD36B', '#8FE3B0', '#7CC8F5', '#B79AF0'].forEach((c, i) => q.addColorStop(i / 4, c)) : (q.addColorStop(0, '#D9A05E'), q.addColorStop(1, '#8A5428')); x.save(); x.translate(30, 33); x.rotate(.3 + .06 * Math.sin(t * 2)); x.fillStyle = q; x.beginPath(); x.moveTo(0, -20); x.bezierCurveTo(16, -8, 16, 16, 0, 18); x.bezierCurveTo(-16, 16, -16, -8, 0, -20); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(-5, -4, 3, 7, .3, 0, 7); x.fill(); x.restore(); if (rare) for (let i = 0; i < 4; i++) { const k = Math.sin((t * .6 + i * .25) * Math.PI) ** 2; starry(x, 10 + i * 13, 12 + (i % 2) * 34, 5 * k, '#FFFFFF', k); } }} /></span>`;
const TALL = { guild: [0, 62, 76, 80, 100, 136, 160, 238], gradh: [0, 62, 74, 86, 104, 164, 146, 214], radioh: [0, 58, 96, 78, 104, 104, 150, 236], onyxh: [0, 60, 70, 92, 106, 142, 152, 180, 226], bloomh: [0, 58, 70, 80, 92, 128, 142, 176, 222] };   // 特殊的房子每一級大概多高，縮圖才會剛好填滿
export function Prize({ id, g, size: s = 84, live, lv }) {
  if (boxAt(id) || homeAt(id)) { const n = lv || 1, k = Math.min(1.3, 104 / TALL[id][n]); return html`<span class="good" style=${`width:${s}px`}><${Art} w=${120} h=${120} live=${live} every=${live ? 40 : 1e9} deps=${[id, n]} draw=${(x, w, h, t) => { const Y = h - 4 - 24 * k; T.under(x, id, n, 60, Y, k, t, 'day'); T.put(x, T.building(id, n, 2.4 * k, 'day'), 60, Y - 24 * k, k); T.top(x, id, n, 60, Y, k, t, 'day'); }} /></span>`; }
  if (!isCash(id) && !goodsOf(id)) return artOf(id) ? html`<img class="pic" src=${`art/${id}.webp`} alt=${artOf(id).name} width=${s * .8} height=${s} loading="lazy" />` : html`<span class="good soft8" style=${`width:${s}px`}><${Art} w=${120} h=${120} live=${live} every=${live ? 40 : 90} deps=${[id]} draw=${(x, w, h, t) => { const n = titleOf(id); aura(x, n, w / 2, h * .88, 66, t, 0); drawDoll(x, { who: 'me', g, wear: {}, pose: 'cheer' }, w / 2, h * .88, 66, { t, turn: -10 }); aura(x, n, w / 2, h * .88, 66, t, 1); }} /></span>`;
  if (isCash(id)) return html`<span class="cash" style=${`width:${s}px;height:${s}px`}>${id === 's1' ? html`<${Seed} size=${s * .8} />` : id === 'x4' ? html`<${Chest} tier=${4} size=${s} />` : id[0] === 't' || id[0] === 'k' ? html`<${Icon} n=${id[0] === 'k' ? 'pod' : 'ticket'} size=${s * .6} /><b class="num">×${id[1]}</b>` : html`${id[0] === 'g' ? html`<${Gem} size=${s * .56} />` : html`<${Coin} size=${s * .56} />`}<b class="num">${id.slice(1)}</b>`}</span>`;
  if (GOODS[id]) return html`<${Good} id=${id} live=${live} size=${isLand(id) || /theme|ride/.test(GOODS[id].slot) ? s * 1.1 : s * .9} />`;
  if (!ITEMS[id]) return html`<${Crew} id=${id} size=${s} />`;
  if (ITEMS[id].slot === 'bg') return html`<span class="good mini" style=${`width:${s * 1.1}px`}><${Art} w=${130} h=${96} live=${live} every=${live ? 40 : 90} deps=${[id]} draw=${(x, w, h, t) => { backdrop(id)(x, w, h, t); T.put(x, still(dollOf(id, g), { h: 88, t: live ? t : .9, turn: -12 }), w / 2, h - 5); }} /></span>`;
  if (ITEMS[id].slot === 'stick') return html`<span class="good" style=${`width:${s}px`}><${Art} w=${STK} h=${STK} every=${1e9} deps=${[id]} draw=${x => T.put(x, sticker(inSet(id)[0].id, { who: 'me', g, wear: {} }, 2), 0, 0)} /></span>`;
  return html`<${Doll} d=${dollOf(id, g)} size=${s} t=${.9} />`;
}
// 兩個小的站的白色台子
export const podium = (x, X, Y, h) => { const q = x.createLinearGradient(X - 58, 0, X + 58, 0); [.62, .34, .14].forEach((a, i) => q.addColorStop(i / 2, rgba('#FFFFFF', a))); x.fillStyle = q; x.beginPath(); x.ellipse(X, Y, 58, 11, 0, 0, Math.PI); x.lineTo(X - 58, h); x.lineTo(X + 58, h); x.lineTo(X + 58, Y); x.fill(); x.fillStyle = 'rgba(255,255,255,.86)'; x.beginPath(); x.ellipse(X, Y, 58, 11, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(40,24,70,.2)'; x.beginPath(); x.ellipse(X, Y, 31, 5.4, 0, 0, 7); x.fill(); };
// 看板：這一箱的主角站中間，兩個小的站在旁邊的台子上（左下角會蓋一塊標題牌，只會蓋到台子），飄著這一季的東西
export function drawBoard(x, w, h, t, ev, g) {
  const q = x.createLinearGradient(0, 0, 0, h); ev.bg.forEach((c, i) => q.addColorStop(i / 2, c)); x.fillStyle = q; x.fillRect(0, 0, w, h); rays(x, w * .5, h * .62, w * .8, 18, t * .05, '#FFFFFF', .42);
  const all = ev.rows.flatMap(r => r[2]).filter(id => !isCash(id)), of = k => all.filter(id => goodsOf(id).slot === k), dog = of('dog')[0], Y = h - 60;
  if (ev.id === 'pine') return drawCrate(x, w, h, t, ev, g);
  const dress = Object.fromEntries(all.filter(id => ['hat', 'top', 'coat', 'neck', 'back', 'wrist'].includes(goodsOf(id).slot)).map(id => [goodsOf(id).slot, `${id}.0`])), poses = of('pose').map(id => id.slice(1)), me = poses.filter(p => POSES[p].who === 'me'), pet = poses.find(p => POSES[p].who === 'pet');
  const left = dog ? { who: 'me', g, wear: dress, pose: me[0] } : { who: 'pet', wear: { dog: 'iron.0' }, pose: pet }, right = me[1] || !pet ? { who: 'me', g, wear: { ...dress, coat: dress.coat && dog ? 'nut.0' : dress.coat }, pose: me[1] || me[0] } : { who: 'pet', wear: { dog: `${dog ? 'iron' : 'bone'}.0`, ...(dress.hat && { hat: dress.hat }) }, pose: pet };
  for (const X of [w * .17, w * .85]) podium(x, X, Y, h);
  for (const [c, a, b] of [['rgba(255,255,255,.5)', 92, 16], ['rgba(40,24,70,.2)', 62, 10]]) { x.fillStyle = c; x.beginPath(); x.ellipse(w * .5, h - 13, a, b, 0, 0, 7); x.fill(); }
  T.put(x, still(left, { h: h * .6, t, turn: 14 }), w * .17, Y + 1); T.put(x, still(right, { h: h * .6, t, turn: -26 }), w * .85, Y + 1);
  drawDoll(x, dog ? { who: 'pet', wear: { dog: `${dog}.0` } } : { who: 'me', g, wear: dress, pose: me[0] }, w * .5, h - 14, h * (dog ? 1.02 : .92), { t, turn: Math.sin(t * .8) * 14 });
  sky(x, w, h, t, 0, 0, { fall: THEMES[ev.last].fall });
}
// 每月松果箱的看板：一張長檯子，果果（誕生石毛色）、這個月的大型建築、這個月的花燈各站各的，月份掛在檯子正面
function drawCrate(x, w, h, t, ev, g) {
  const [land, coat, lamp] = ev.rows.map(r => r[2][0]), Y = h - 57, X = w / 2, box = (a, b, W, H, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, W, H, r); x.fill(); };
  glow(x, X, Y - 84, 190, '#FFFFFF', .7);
  x.strokeStyle = rgba(ev.ink, .32); x.lineWidth = 2; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(X + s * 236, 4); x.quadraticCurveTo(X + s * 150, 46, X + s * 62, -6); x.stroke(); for (let i = 0; i < 5; i++) { const k = .12 + i * .19, q = 1 - k; posy(x, ev.m, X + s * (q * q * 236 + 2 * q * k * 150 + k * k * 62), q * q * 4 + 2 * q * k * 46 - k * k * 6 + 3, 9 + (i % 2) * 3, t + i, 1, .1 * Math.sin(t * 1.4 + i)); } }
  box(-6, Y + 7, w + 12, h, 0, '#B97C40'); x.fillStyle = 'rgba(90,48,20,.28)'; x.fillRect(0, Y + 33, w, 2); box(-6, Y - 5, w + 12, 13, 3, '#E9BC7E'); box(-6, Y + 6, w + 12, 4, 0, 'rgba(90,48,20,.32)');
  x.fillStyle = 'rgba(70,34,14,.26)'; for (const [a, r] of [[88, 34], [X, 74], [w - 82, 34]]) { x.beginPath(); x.ellipse(a, Y + 1, r, 4.5, 0, 0, 7); x.fill(); }
  drawGood(x, land, X, Y - 59, .68, t, 'day', 2); drawGood(x, lamp, w - 82, Y - 37, .92, t, 'day', 2); T.put(x, still({ who: 'me', g, wear: { coat: `${coat}.0` }, pose: 'cheer' }, { h: 178, t, turn: 16 }), 88, Y + 2);
  box(X - 49, Y + 15, 98, 33, 9, rgba(ev.ink, .9)); box(X - 46, Y + 18, 92, 27, 7, '#FFF6E2'); x.fillStyle = ev.ink; x.font = '700 21px GoRound, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${ev.m + 1} 月`, X, Y + 32);
  for (let i = 0; i < 9; i++) { const k = (t * (.07 + rnd(i) * .05) + rnd(i + 5)) % 1; petal(x, ev.m, (rnd(i + 9) * 1.1 - .05) * w + Math.sin(t + i) * 16, -14 + k * (h + 28), 7 + rnd(i + 2) * 4, t * 1.2 + i, .85 * Math.min(1, (1 - k) * 5)); }
}
export const EventCap = ({ st, g, box }) => { if (box === 'duet') return html`<${DuetCap} />`; if (box === 'luxe') return html`<${LuxeCap} g=${g} />`; if (BOX[box]) return html`<${CapsuleCap} key=${box} m=${box} st=${st} g=${g} />`; const star = box === 'star' && starNow(), ev = star || (box !== 'pine' && onNow()) || pine(); return html`<${Art} w=${460} h=${250} live every=${40} deps=${[ev.key]} label=${`${ev.name}的看板`} draw=${(x, w, h, t) => (star ? drawStarBoard : drawBoard)(x, w, h, t, ev, g)} />`; };

// ---------- 打開的那一刻：撕籤、開寶箱共用 ----------
// 整個畫面的畫布：中間 400×700 是主角站的地方，電腦螢幕比較寬，就往兩邊多畫，不會把主角放大
export const wide = () => { const k = Math.min(innerWidth / 400, innerHeight / 700); return { w: Math.round(innerWidth / k), h: Math.round(innerHeight / k) }; };
// rank：0 普通、1 不錯、2 大獎、3 隱藏賞和最後賞（整個畫面變成彩虹）。s 是打開多久了
const RAIN = ['#FF6B8A', '#FFB347', '#FFE45C', '#6FE3A0', '#5CC8FF', '#B08CFF'];
export function burst(x, w, h, s, t, c1, c2, rank) {
  const X = w / 2, Y = h * .4, far = Math.hypot(w, h) * .62, pop = Math.min(1, s * 1.6), n = [18, 50, 90, 130][rank];
  if (rank > 2) { const q = x.createConicGradient(t * .5, X, Y); RAIN.forEach((c, i) => q.addColorStop(i / 6, rgba(c, .5))); q.addColorStop(1, rgba(RAIN[0], .5)); x.fillStyle = q; x.beginPath(); x.arc(X, Y, far * pop, 0, 7); x.fill(); for (let i = 0; i < 3; i++) { const k = (s * .7 + i / 3) % 1; x.strokeStyle = rgba('#FFFFFF', .7 * (1 - k)); x.lineWidth = 7 * (1 - k); x.beginPath(); x.arc(X, Y, 60 + 420 * k, 0, 7); x.stroke(); } }
  glow(x, X, Y, 330 * pop, c1, .8); rays(x, X, Y, far * pop, rank > 1 ? 24 : 16, t * .3, rank > 2 ? '#FFFFFF' : c1, rank ? .85 : .5); if (rank) rays(x, X, Y, far * .9 * pop, 12, -t * .22, c2, .5);
  for (let i = 0; i < n; i++) { const q = rnd(i) * 6.283, v = 160 + rnd(i + 5) * 340, a = Math.max(0, 1 - s / (2.6 + rnd(i + 3))), k = Math.min(1.4, s * 1.3), u = X + Math.cos(q) * v * k, y = Y + Math.sin(q) * v * k + 150 * s * s * .5; if (a <= 0) continue; if (i % 3) { x.save(); x.translate(u, y); x.rotate(t * 5 + i); x.fillStyle = rgba((rank > 2 ? RAIN : [c1, c2, '#FFFFFF', '#FFD54A', '#FF8FB0'])[i % (rank > 2 ? 6 : 5)], a); x.fillRect(-5, -3, 10, 6); x.restore(); } else starry(x, u, y, 12 * a, '#FFFFFF', a); }
  for (let i = 0; i < 12; i++) { const q = Math.sin((t * .5 + rnd(i)) * Math.PI) ** 2, a = i / 12 * 6.283, d = i % 2 ? 175 : 130; starry(x, X + Math.cos(a) * d, Y + Math.sin(a) * d, 14 * q, '#FFFFFF', q); }
}
// 抽到什麼。top：上面的大字；again：下一張的字和要做的事
export const Got = ({ id, g, top, note, again, close, lv }) => html`<div class="got">${top && html`<b class="grade">${top}</b>`}<div class="show">${isCash(id) || !goodsOf(id) || ['bg', 'stick'].includes(ITEMS[id]?.slot) ? html`<${Prize} id=${id} g=${g} size=${boxAt(id) ? 230 : ITEMS[id]?.slot === 'bg' ? 260 : goodsOf(id) || isCash(id) ? 190 : 280} live lv=${lv} />` : GOODS[id] ? html`<${Good} id=${id} size=${270} live />` : html`<${Stage} dolls=${[dollOf(id, g)]} w=${340} h=${300} label=${prizeName(id)} />`}</div><p>${goodsOf(id)?.limit && html`<${Limit} id=${goodsOf(id).limit} />`}<b class="px">${prizeName(id)}</b></p>${kindOf(id) && html`<p>${kindOf(id)}</p>`}${typeof note === 'string' ? note && html`<p>${note}</p>` : note}<div class="row"><button class="btn alt" onClick=${close}>收下</button>${again && html`<button class="btn" onClick=${again[1]}>${again[0]}</button>`}</div></div>`;

// 又抽到已經有的裝飾：先留著，這裡問他要多放一個，還是換成鑽石。之後在地圖上點它也能改。list 是這次抽到的
export function Twice({ st, up, say, list }) {
  const [sold, setSold] = useState({}), n = {}; for (const it of list) if (it.more) n[it.id] = (n[it.id] || 0) + 1;
  return Object.entries(n).map(([id, k]) => {
    const c = copies(st, id, k), on = !!sold[id], gem = on ? c.back : c.sell; if (!gem) return null;
    const set = to => { if (to === on) return; let less = 0; up(s => { less = melt(s, id, to ? k : -k); }); if (less) return say({ gem: less }); setSold({ ...sold, [id]: to }); vibrate(12); sfx(to ? 'buy' : 'place'); };
    return html`<div class="twice" key=${id}><p>${goodsOf(id).name}已經有了，多的${k > 1 ? ` ${k} 個` : '這個'}要留著嗎？</p><div class="seg" role="group" aria-label=${`多的${goodsOf(id).name}`}><button aria-pressed=${!on} onClick=${() => set(false)}>留著，放在地圖上</button><button aria-pressed=${on} onClick=${() => set(true)}>換成 ${gem} 顆鑽石</button></div></div>`;
  });
}

// 撕籤：一次最多五張，可以一張一張慢慢撕，也可以全部撕開、一張一張跳出來。先決定結果才播動畫，所以怎麼撕都一樣
export const MOST = 5;
const HOT = { S: ['#FFFFFF', '#B08CFF'], last: ['#FFE9A8', '#FF7AC0'], A: ['#FFD54A', '#FF7A3C'], B: ['#E6B4FF', '#8A3BE0'], C: ['#9BE8FF', '#2F7FE0'], D: ['#B6F5C0', '#2FA85A'] }, rankOf = (gr, id) => (gr === 'S' || gr === 'last' ? 3 : gr === 'A' ? 2 : 'BCD'.includes(gr) && gr && !isCash(id) ? 1 : 0);
// 幾張籤排幾欄最大：手機直的排一欄，電腦排三欄。asks：下面要問幾種裝飾要不要留，一種留 82 高
const fitting = (n, asks) => { const box = [innerWidth - 32, innerHeight - (n > 1 ? 170 : 300) - asks * 82]; return Math.max(...[1, 2, 3].map(c => { const r = Math.ceil(n / c); return c > n ? 0 : Math.floor(Math.min(n > 1 ? 330 : 460, (box[0] - (c - 1) * 14) / c, (box[1] - (r - 1) * 12) / r * W / H)); })); };
function Tear({ st, up, say, ev, list, g, last, again, more, onClose }) {
  const ref = useRef(), [open, setOpen] = useState({}), [run, setRun] = useState({}), asks = new Set(list.filter(it => it.more).map(it => it.id)).size, [w, setW] = useState(() => fitting(list.length, asks)), t0 = useRef(0), n = list.length, one = n === 1 && list[0], done = Object.keys(open).length, all = done === n, tick = useRef([]);
  const gr = list.map(it => (it.no ? gradeOf(ev, it.id) || '' : 'last')), rank = list.map((it, i) => rankOf(gr[i], it.id)), best = Math.max(...rank), tone = i => HOT[gr[i]] || ['#FFF3DC', '#C9A37A'], [c1, c2] = tone(rank.indexOf(best));
  useEffect(() => { ref.current.showModal(); const f = () => setW(fitting(n, asks)); addEventListener('resize', f); return () => { removeEventListener('resize', f); tick.current.forEach(clearTimeout); }; }, []);
  const opened = i => { setOpen(o => ({ ...o, [i]: 1 })); sfx(`get${rank[i]}`); vibrate(rank[i] > 1 ? [40, 60, 40, 60, 200] : rank[i] ? [30, 50, 90] : 25); };
  const every = () => list.map((_, i) => i).filter(i => !open[i]).sort((a, b) => rank[a] - rank[b]).forEach((i, j) => tick.current.push(setTimeout(() => setRun(r => ({ ...r, [i]: 1 })), calm() ? 0 : j * 620)));   // 最好的留到最後撕
  const sum = k => list.reduce((m, it) => m + (it.id[0] === k && isCash(it.id) ? +it.id.slice(1) : 0) + (k === 'g' ? it.dup : 0), 0), things = list.filter(it => !isCash(it.id) && !it.dup).length;
  return html`<dialog ref=${ref} class=${`peel tear ${ev.star ? 'star' : ev.id} ${all ? 'open' : ''}`} style=${`--a:${c1};--b:${c2};--c1:${ev.bg[1]};--c2:${ev.bg[2]}`} onClose=${onClose} aria-label=${one ? (one.no ? `第 ${one.no} 張籤` : '最後賞') : `${n} 張籤`}><div>
    <${Art} key=${all} ...${wide()} live every=${40} deps=${[all]} draw=${(x, w, h, t) => { t0.current ||= t; if (all && one) return burst(x, w, h, t - t0.current, t, c1, c2, best); glow(x, w / 2, h * .42, 260 + 16 * Math.sin(t * 3), ev.bg[1], .28); if (all && best > 1) rays(x, w / 2, h * .42, Math.hypot(w, h) * .6, 24, t * .2, best > 2 ? RAIN[Math.floor(t * 4) % 6] : c1, .6); for (let i = 0; i < 24; i++) { const k = (t * (.05 + rnd(i) * .05) + rnd(i + 3)) % 1; starry(x, rnd(i + 5) * w, h * (1 - k), 8 * Math.sin(k * Math.PI), '#FFFFFF', .8 * Math.sin(k * Math.PI)); } }} />
    <h2>${one && !one.no ? '最後賞' : ev.name}${n > 1 ? html` <span class="num">${done}/${n}</span>` : ''}</h2>
    <div class="sheet" style=${`--w:${w}px`}>${list.map((it, i) => html`<span key=${it.no} style=${`--i:${i}`}><${Kuji} ev=${ev} no=${it.no} g=${g} w=${w} rank=${rank[i]} tone=${tone(i)} run=${run[i]} wait=${!done} label=${`第 ${it.no} 張籤，按 Enter 撕開，按右鍵一點一點撕`} onOpen=${() => opened(i)}><b class=${`gr g${gr[i]}`}>${{ S: '隱藏', last: '最後' }[gr[i]] || gr[i]}<small>賞</small></b><span class="pic2"><${Prize} id=${it.id} g=${g} size=${Math.round(w * .39)} live=${!!open[i] && rank[i] > 0} /></span><span class="nm">${prizeName(it.id)}${it.dup > 0 ? html`<em>換成 ${it.dup} 鑽</em>` : it.more && html`<em>又一個</em>`}</span><//></span>`)}</div>
    ${!all ? html`<div class="after"><p>${one ? '從左邊慢慢往右撕，隨時可以停下來偷看' : '可以一張一張慢慢撕'}</p><button class="btn" onClick=${every}>${one ? '直接撕開' : '全部撕開'}</button></div>`
      : html`<div class="after on">${one ? html`<p>${goodsOf(one.id)?.limit && html`<${Limit} id=${goodsOf(one.id).limit} />`}<b class="px">${prizeName(one.id)}</b></p>${(one.dup > 0 || kindOf(one.id)) && html`<p>${one.dup > 0 ? `已經有了，換成 ${one.dup} 顆鑽石。` : kindOf(one.id)}</p>`}` : html`<p><b>${[things && `${things} 件東西`, sum('c') && `金幣 +${num(sum('c'))}`, sum('g') && `鑽石 +${sum('g')}`].filter(Boolean).join('、') || '都收好了'}</b></p>`}<${Twice} st=${st} up=${up} say=${say} list=${list} /><div class="row"><button class="btn alt" autofocus onClick=${() => ref.current.close()}>收下</button>${last ? html`<button class="btn" onClick=${() => { ref.current.close(); last(); }}>還有最後賞</button>` : again && html`<button class="btn" onClick=${() => { ref.current.close(); again(); }}>${more}</button>`}</div></div>`}</div></dialog>`;
}
// 隱藏賞：抽到以前只看得到一個問號
const Secret = ({ size: n = 150 }) => html`<span class="good mini" style=${`width:${n}px`}><${Art} w=${150} h=${112} live every=${40} label="隱藏賞" draw=${(x, w, h, t) => { const q = x.createConicGradient(t * .6, w / 2, h / 2); [...RAIN, RAIN[0]].forEach((c, i) => q.addColorStop(i / 6, c)); x.fillStyle = q; x.fillRect(0, 0, w, h); rays(x, w / 2, h / 2, 130, 14, -t * .25, '#FFFFFF', .5); glow(x, w / 2, h / 2, 66, '#2A1450', .95); x.fillStyle = '#FFFFFF'; x.font = `700 ${64 + 4 * Math.sin(t * 3)}px GoRound, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', w / 2, h / 2 + 3); for (let i = 0; i < 10; i++) { const k = Math.sin((t * .6 + rnd(i)) * Math.PI) ** 2, a = i / 10 * 6.283 + .3; starry(x, w / 2 + Math.cos(a) * w * (i % 2 ? .43 : .33), h / 2 + Math.sin(a) * h * (i % 2 ? .4 : .34), 9 * k, '#FFFFFF', k); } }} /></span>`;
// 撕籤的流程：松果賞和星座賞共用。點號碼是先挑起來（最多五張），按下去才一次撕；picks 是挑了哪幾張
export function useTear({ st, up, say, rw, g, ev, film }) {
  const [now, setNow] = useState(null), [picks, setPicks] = useState([]), t = tickets(st, ev), all = size(ev), ref = useRef(st), word = ev.star ? '摘' : '撕', unit = ev.star ? '顆' : '張', most = Math.min(MOST, t.left), cost = n => Math.max(0, n - t.spare) * ev.price; ref.current = st;
  const free = () => Array.from({ length: all }, (_, i) => i + 1).filter(n => !ref.current.draw[ev.key]?.[n]);
  const pick = n => (picks.includes(n) ? setPicks(picks.filter(x => x !== n)) : picks.length < MOST ? (setPicks([...picks, n]), vibrate(8), sfx('tap')) : say(`一次最多${word} ${MOST} ${unit}`));
  const pull = nos => {
    const s = ref.current, k = tickets(s, ev), pay = Math.max(0, nos.length - k.spare), sum = pay * ev.price, coin = rewards(s).coin; if (!k.left) return say(ev.star ? '這片天空摘完了' : '整箱都撕完了');
    if (sum > coin) return say({ coin: sum - coin }); if (pay && !confirm(`${k.spare ? `免費籤 ${k.spare} 張，另外 ${pay} ${unit}` : '免費籤用完了，'}用 ${num(sum)} 金幣，好嗎？`)) return;
    const list = pulls(s, ev, nos); if (!list.length) return;
    up(x => { for (const it of list) { (x.draw[ev.key] ||= {})[it.no] = it.id; if (isLand(it.id) && !it.dup) seat(x, it.id); } }); setPicks([]); setNow({ list, end: k.left === list.length && { no: 0, id: ev.last, dup: mine(s).has(ev.last) || list.some(it => it.id === ev.last) ? 60 : 0 } });
  };
  const pals = now ? now.list.filter(it => it.no && !it.dup && goodsOf(it.id)?.slot === 'dog') : [], grand = () => setNow({ list: [now.end] }), shut = () => { setNow(null); pals.forEach((it, i) => film('mate', { id: it.id }, now.end && i === pals.length - 1 ? grand : undefined)); };   // 抽到新夥伴：收下以後牠來敲門
  const lucky = n => { const f = free(), nos = []; while (nos.length < n && f.length) nos.push(f.splice(Math.floor(Math.random() * f.length), 1)[0]); if (nos.length) pull(nos.sort((a, b) => a - b)); };
  const n = Math.min(now?.list.length || 1, t.left), redo = now?.list[0].no > 0 && !pals.length && n > 0 && (t.spare > 0 || rw.coin >= ev.price);
  // 下面那排按鈕：沒挑就幫你挑，挑了就撕挑的
  const price = k => (cost(k) ? html`${t.spare > 0 && t.spare < k ? `${t.spare} 張免費＋` : ''}<${Coin} size=${14} />${num(cost(k))}` : `用 ${k} 張免費籤`);
  const bar = !t.left ? html`<button class="btn big go" disabled>${ev.star ? '這片天空摘完了' : '這箱撕完了'}</button>` : picks.length ? html`<div class="row turns"><button class="btn big hot" onClick=${() => pull(picks)}>${word}開這 ${picks.length} ${unit}<small>${price(picks.length)}</small></button><button class="btn big alt" onClick=${() => setPicks([])}>放回去</button></div>` : html`<div class="row turns"><button class="btn big" onClick=${() => lucky(1)}>幫我挑 1 ${unit}<small>${price(1)}</small></button>${most > 1 && html`<button class="btn big hot" onClick=${() => lucky(most)}>一次${word} ${most} ${unit}<small>${price(most)}</small></button>`}</div>`;
  return { t, all, pick, picks, bar, view: now && html`<${Tear} key=${now.list.map(it => it.no).join()} st=${st} up=${up} say=${say} ev=${ev} list=${now.list} g=${g} last=${now.end && !pals.length && (() => setTimeout(grand, 60))} again=${redo && (() => setTimeout(() => lucky(n), 60))} more=${`再${word} ${n} ${unit}`} onClose=${shut} />` };
}
function Box({ st, up, say, rw, g, ev, onEnd, film, next }) {
  const { t, all, pick, picks, bar, view } = useTear({ st, up, say, rw, g, ev, film }), torn = st.draw[ev.key] || {}, rest = pool(st, ev), had = mine(st), secret = ev.rows.find(r => r[0] === 'S')?.[2][0], pct = n => (t.left ? `${(n / t.left * 100).toFixed(n / t.left < .1 ? 2 : 1)}%` : ''), [tab, setTab] = useState('big'), hot = [...ev.rows.slice(0, ev.id === 'pine' ? 3 : 2).map(r => r[2][0]), ev.last, secret].filter(Boolean),
    tabs = [['big', '大獎', `${hot.filter(id => had.has(id)).length}/${hot.length}`], ['left', '還剩什麼', `${t.left} 張`], ev.id === 'pine' ? ['flora', '十二花神', `${LAMPS.filter(id => had.has(id)).length}/12`] : ['stamp', '集章', `${STAMPS.filter(([n]) => t.used >= n).length}/${STAMPS.length}`], ['free', '免費籤', `${t.spare} 張`], next.length > 0 && ['next', '之後', `${next.length} 場`]].filter(Boolean);
  return html`<section class=${`fair ${ev.id}`} style=${`--k1:${ev.bg[1]};--k2:${ev.bg[2]}`}><div class="row between"><h2>${ev.id === 'pine' ? ev.name : titled(ev)}</h2>${ev.id !== 'pine' ? html`<${Limit} id=${ev.id} />` : html`<b class="num">${ev.m + 1} 月</b>`}</div><p>${ev.say}。${full(ev.from)} 到 ${full(last(ev.to))}${ev.again ? '，這次是復刻' : ''}。</p><${Count} key=${ev.key} to=${ev.to} onEnd=${onEnd} />
      <div class="stubs"><p><b class="num">${t.spare}</b><small>張免費籤</small></p><p><b class="num">${t.left}</b><small>箱子裡還有</small></p><p><b class="num"><${Coin} size=${20} />${num(rw.coin)}</b><small>一張 ${ev.price} 金幣</small></p></div>
      <div class="board" role="group" aria-label=${`${all} 張籤，最多挑 ${MOST} 張`}>${Array.from({ length: all }, (_, i) => i + 1).map(n => { const id = torn[n], gr = id && gradeOf(ev, id), word = gr === 'S' ? '隱' : gr || '★'; return html`<button key=${n} disabled=${!!id} class=${id ? `out g${gr}` : ''} style=${`--r:${((n * 37) % 5) - 2}deg`} aria-pressed=${picks.includes(n)} onClick=${() => pick(n)} aria-label=${id ? `${n} 號，${gradeName(gr)}，${prizeName(id)}` : `${n} 號`}>${id ? html`<b>${word}</b>` : html`<span class="num">${n}</span>`}</button>`; })}</div>
      ${bar}<p class="soft">點號碼自己挑，一次最多 ${MOST} 張。每張都有獎，裡面是什麼，在你按下去的時候從剩下的獎裡隨機決定。</p></section>
    <${Tabs8} list=${tabs} now=${tab} pick=${setTab} label="這一箱有什麼" />
    ${tab === 'big' && html`<section><h2>大獎</h2><div class="grands">${ev.rows.slice(0, ev.id === 'pine' ? 3 : 2).map(([gr, , [id]], i) => html`<figure key=${gr} class=${i ? 'grand' : 'grand all'}><small>${gr} 賞</small><${Prize} id=${id} g=${g} size=${i ? 128 : 164} live /><figcaption><b>${prizeName(id)}</b><small>${had.has(id) ? '拿到了' : `${kindOf(id)}，現在 ${pct(rest[i].left.length)}`}</small></figcaption></figure>`)}<figure class="grand"><small>最後賞</small><${Prize} id=${ev.last} g=${g} size=${136} live /><figcaption><b>${prizeName(ev.last)}</b><small>撕走最後一張的人，另外再拿</small></figcaption></figure>${secret && html`<figure class="grand"><small>隱藏賞</small>${had.has(secret) ? html`<${Prize} id=${secret} g=${g} size=${136} live />` : html`<${Secret} />`}<figcaption><b>${had.has(secret) ? prizeName(secret) : '會動的背景'}</b><small>${rest.at(-1).left.length ? `整箱只有 1 張，現在 ${pct(1)}` : '這箱已經抽到了'}</small></figcaption></figure>`}</div></section>`}
    ${tab === 'left' && html`<section><h2>還剩哪些獎</h2>${ev.rows.filter(r => r[0] !== 'S').map(([gr, , ids], i) => { const n = rest[i].left.length, uniq = [...new Set(ids)]; return html`<div class=${`prize g${gr} ${n ? '' : 'gone'}`} key=${gr}><b>${gr}<small>賞</small></b><div class="pics">${uniq.map(id => html`<figure key=${id} class=${!isCash(id) && !rest[i].left.includes(id) ? 'gone' : ''}><${Prize} id=${id} g=${g} size=${isCash(id) ? 58 : 82} /><figcaption>${prizeName(id)}${kindOf(id) && html`<small>${kindOf(id)}</small>`}</figcaption></figure>`)}</div><p class="num"><b>${n}</b>/${ids.length}<small>${pct(n)}</small></p></div>`; })}
      <p class="soft">百分比是下一張抽中的機率，會跟著箱子裡剩下的變。A 賞和隱藏賞一開始都是 ${(100 / all).toFixed(2)}%，最多 ${all} 張一定抽到。已經有的東西又抽到，會換成鑽石；裝飾可以留著，在地圖上多放一個。${ev.id === 'pine' ? '星光寶箱到「魔王」那一頁打開。' : ''}</p></section>`}
    ${tab === 'stamp' && html`<section><h2>集章</h2><div class="stamps">${STAMPS.map(([n, id]) => html`<div class=${t.used >= n ? 'on' : ''}><${Prize} id=${id} size=${54} /><small>${t.used >= n ? '拿到了' : `撕滿 ${n} 張`}</small></div>`)}</div><p class="soft">這一箱撕了 ${t.used} 張，到了就自動送。</p></section>`}
    ${tab === 'flora' && html`<section><h2>十二花神 <small class="num">${LAMPS.filter(id => had.has(id)).length}/12</small></h2><p class="soft">花燈一個月一盞，每年輪一圈，今年沒抽到的明年同一個月會再回來。十二盞都亮了，就是「十二花神」。</p><div class="flora">${LAMPS.map((id, m) => html`<figure key=${id} class=${`${had.has(id) ? 'on' : ''} ${m === ev.m ? 'now' : ''}`}><${Good} id=${id} size=${72} dim=${!had.has(id)} /><figcaption>${m + 1} 月<small>${MONTHS[m][0]}</small></figcaption></figure>`)}</div></section>`}
    ${tab === 'free' && html`<section><h2>免費籤怎麼來</h2><div>${t.from.filter(([, n], i) => n || i < t.from.length - 1).map(([k, n]) => html`<div class="quest done" style="grid-template-columns:1fr auto"><span>${k}</span><b class="num">+${n}</b></div>`)}</div><p>一共 ${t.free} 張，撕了 ${t.used} 張${t.paid ? `，其中 ${t.paid} 張用金幣` : ''}。</p><p class="soft">只算活動期間的紀錄。先用金幣撕的，之後練出新的免費籤，金幣會自己退回來。這裡不能用真的錢買。</p></section>`}
    ${tab === 'next' && html`<section><h2>之後的活動</h2><div class="year">${next.map((e, i) => html`<div key=${e.key} style=${`--k1:${e.bg[0]};--k2:${e.bg[1]};--ink:${e.ink}`}><${Prize} id=${e.rows[0][2][0]} g=${g} size=${i ? 62 : 88} /><div><b>${titled(e)}</b><p class="num">${full(e.from)} 到 ${full(last(e.to))}${i ? '' : `，還有 ${daysTo(e.from)} 天`}</p><small>${e.say}${e.again ? '（復刻）' : ''}</small></div></div>`)}</div><p class="soft">限定獎只有那一年的活動期間抽得到，隔年同一個節日不一定會再辦，獎也可能不一樣。要復刻的會寫出來。</p></section>`}
    ${view}`;
}

export function Fair({ st, up, say, rw, g, film, fit, setFit }) {
  const [, again] = useState(0), ev = onNow(), star = starNow(), next = coming(), tab = BOX[fit.box] || fit.box === 'duet' || fit.box === 'luxe' ? fit.box : fit.box === 'star' && star ? 'star' : fit.box === 'pine' || !ev ? 'pine' : 'now', box = tab === 'pine' ? pine() : tab === 'star' ? star : ev, tabs = [['duet', '石破花開'], ['luxe', '月奢華松果箱'], ev && ['now', ev.name, ev], star && ['star', star.name, star], ['pine', '每月松果箱', pine()], ...Object.entries(BOX).map(([k, b]) => [k, b.name])].filter(Boolean), end = () => again(n => n + 1);
  const tail = (tabs.length - 2) % 3;   // 最後一排沒有剛好三個：一個就拉滿，兩個就對半
  return html`<div class="seg fairs" role="group" aria-label="哪一箱">${tabs.map(([k, t, e], i) => { const shut = BOX[k] && !isOpen(st, rounds(k)[0]), n = shut || k === 'luxe' ? 0 : k === 'duet' ? Object.keys(SIDES).reduce((a, s) => a + tries(st, nowPool(s).key).spare, 0) : (BOX[k] ? tokens(st) : tickets(st, e)).spare; return html`<button class=${k === 'luxe' ? 'half lux' : k === 'duet' || i >= tabs.length - tail ? (tail === 1 && i > 1 ? 'wide' : 'half') : ''} aria-pressed=${tab === k} onClick=${() => setFit({ ...fit, box: k })}>${t}${shut ? html` <${Icon} n="lock" size=${14} />` : n > 0 && html`<i class="num">${n}</i>`}</button>`; })}</div>
    ${tab === 'luxe' ? html`<${Luxe} key=${luxeNow().key} st=${st} up=${up} say=${say} rw=${rw} g=${g} film=${film} onEnd=${end} />` : tab === 'duet' ? html`<${Duet} st=${st} up=${up} say=${say} rw=${rw} g=${g} film=${film} onEnd=${end} />` : BOX[tab] ? html`<${Capsule} key=${tab} m=${tab} st=${st} up=${up} say=${say} rw=${rw} g=${g} film=${film} />` : tab === 'star' ? html`<${StarBox} key=${box.key} st=${st} up=${up} say=${say} rw=${rw} g=${g} ev=${box} film=${film} onEnd=${end} />` : html`<${Box} key=${box.key} st=${st} up=${up} say=${say} rw=${rw} g=${g} ev=${box} film=${film} onEnd=${end} next=${next} />`}`;
}
