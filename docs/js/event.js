// 松果賞的畫面：活動看板、整箱的籤、獎品和機率、撕開的那一刻。規則在 prize.js
import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { ARTS } from './arts.js';
import { backdrop } from './backs.js';
import { Capsule, CapsuleCap } from './capsule.js';
import { Chest } from './chest.js';
import { Doll } from './dex.js';
import { drawDoll, Stage, still } from './doll.js';
import { drawGood, isLand } from './decor.js';
import { petal } from './flora.js';
import { aura, glow, rays, rgba, rnd, starry } from './fx.js';
import { GOODS } from './goods.js';
import { num } from './log.js';
import { Good } from './map.js';
import { POSES } from './poses.js';
import { sky } from './grounds.js';
import { coming, gradeName, gradeOf, LAMPS, mine, MONTHS, onNow, pine, pool, size, STAMPS, starNow, tear, tickets, titled } from './prize.js';
import { goodsOf, rewards, seat } from './rewards.js';
import { sfx } from './sound.js';
import { drawStarBoard, StarBox } from './stars.js';
import { inSet, S as STK, sticker } from './stickers.js';
import { THEMES } from './themes.js';
import { RANK, titleOf } from './titles.js';
import * as T from './town.js';
import { Art, Coin, Gem, Icon, Limit, vibrate } from './ui.js';
import { tokens } from './union.js';
import { ITEMS } from './wear.js';

const md = d => `${+d.slice(5, 7)}/${+d.slice(8)}`; export const last = to => C.ymd(new Date(to + 'T12:00') - C.DAY); const daysTo = d => Math.max(0, Math.round((new Date(d + 'T00:00') - new Date(C.ymd() + 'T00:00')) / C.DAY));
export const leftText = ev => { const n = daysTo(ev.to); return n > 1 ? `還有 ${n} 天` : `剩 ${Math.max(1, Math.ceil((new Date(ev.to + 'T00:00') - Date.now()) / 36e5))} 小時`; };
export const full = d => `${d.slice(0, 4)}/${md(d)}`;
// 倒數到最後一秒。結束的那一刻自己重算，不用重開
export function Count({ to, onEnd }) {
  const [, tick] = useState(0), s = Math.max(0, Math.floor((new Date(to + 'T00:00') - Date.now()) / 1e3)); useEffect(() => { const t = setInterval(() => tick(n => n + 1), 1e3); return () => clearInterval(t); }, []); useEffect(() => { if (!s) onEnd(); }, [!s]);
  return html`<div class=${`until ${s < 86400 ? 'hot' : ''}`} role="timer" aria-label="離結束還有"><small>離結束</small>${[[Math.floor(s / 86400), '天'], [Math.floor(s / 3600) % 24, '時'], [Math.floor(s / 60) % 60, '分'], [s % 60, '秒']].map(([n, u]) => html`<span key=${u}><b class="num">${String(n).padStart(2, '0')}</b><small>${u}</small></span>`)}</div>`;
}
// 獎品的代號：c 金幣、g 鑽石、t 松果賞的籤、s1 彩虹種子、x4 星光寶箱，其他是東西的代號
export const isCash = id => /^([gcx]\d+|t\d\w+|s1)$/.test(id), SHORT = { g: '顆鑽石', c: '金幣' };
// 扭蛋還會轉到商店裡沒有的東西：學生會館、稱號、插圖
const artOf = id => ARTS.find(a => a.id === id);
export const prizeName = id => (id === 's1' ? '彩虹種子' : id === 'x4' ? '星光寶箱' : /^t\d\w+$/.test(id) ? `松果賞的籤 ${id[1]} 張` : isCash(id) ? `${num(+id.slice(1))} ${SHORT[id[0]]}` : id === 'guild' ? '學生會館' : goodsOf(id)?.name || (artOf(id) ? `插圖「${artOf(id).name}」` : titleOf(id) ? `稱號「${titleOf(id).name}」` : id));
const KINDS = { dog: '夥伴', pose: '姿勢', coat: '毛色', land: '大型建築', deco: '裝飾', bg: '會動的背景', stick: '貼圖', theme: '佈景主題' }, kindOf = id => { const i = !isCash(id) && goodsOf(id); if (id === 'guild') return '可以合成的特殊房子'; if (!i && !isCash(id)) return artOf(id) ? '手繪插圖' : `${RANK[titleOf(id).rank]}稱號`; return i ? `${i.limit ? '限定' : ''}${KINDS[i.slot] || '服裝'}` : ''; };
const dollOf = (id, g) => { const i = ITEMS[id], w = i.slot === 'pose' ? POSES[id.slice(1)].who : 'me'; return i.slot === 'dog' ? { who: 'pet', wear: { dog: `${id}.0` } } : i.slot === 'pose' ? { who: w === 'me' ? 'me' : 'pet', g, wear: w === 'me' ? {} : { dog: `${w}.0` }, pose: id.slice(1) } : { who: 'me', g, wear: i.slot === 'bg' ? {} : { [i.slot]: `${id}.0` }, pose: i.slot === 'coat' || i.slot === 'bg' ? 'cheer' : i.slot === 'hand' ? 'wave' : 'peace' }; };
// 彩虹種子：會發光的一顆
export const Seed = ({ size = 60, rare = 1 }) => html`<span class="good" style=${`width:${size}px`}><${Art} w=${60} h=${60} every=${80} deps=${[rare]} draw=${(x, w, h, t) => { if (rare) glow(x, 30, 32, 28 + 2 * Math.sin(t * 3), '#FFFFFF', .8); const q = x.createLinearGradient(14, 10, 46, 54); rare ? ['#FF8FB0', '#FFD36B', '#8FE3B0', '#7CC8F5', '#B79AF0'].forEach((c, i) => q.addColorStop(i / 4, c)) : (q.addColorStop(0, '#D9A05E'), q.addColorStop(1, '#8A5428')); x.save(); x.translate(30, 33); x.rotate(.3 + .06 * Math.sin(t * 2)); x.fillStyle = q; x.beginPath(); x.moveTo(0, -20); x.bezierCurveTo(16, -8, 16, 16, 0, 18); x.bezierCurveTo(-16, 16, -16, -8, 0, -20); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(-5, -4, 3, 7, .3, 0, 7); x.fill(); x.restore(); if (rare) for (let i = 0; i < 4; i++) { const k = Math.sin((t * .6 + i * .25) * Math.PI) ** 2; starry(x, 10 + i * 13, 12 + (i % 2) * 34, 5 * k, '#FFFFFF', k); } }} /></span>`;
const TALL = [0, 62, 76, 80, 100, 136, 160, 238];   // 學生會館每一級大概多高，縮圖才會剛好填滿
export function Prize({ id, g, size: s = 84, live, lv }) {
  if (id === 'guild') { const n = lv || 1, k = Math.min(1.3, 104 / TALL[n]); return html`<span class="good" style=${`width:${s}px`}><${Art} w=${120} h=${120} live=${live} every=${live ? 40 : 1e9} deps=${[n]} draw=${(x, w, h, t) => { const Y = h - 4 - 24 * k; T.under(x, id, n, 60, Y, k, t, 'day'); T.put(x, T.building(id, n, 2.4 * k, 'day'), 60, Y - 24 * k, k); T.top(x, id, n, 60, Y, k, t, 'day'); }} /></span>`; }
  if (!isCash(id) && !goodsOf(id)) return artOf(id) ? html`<img class="pic" src=${`art/${id}.webp`} alt=${artOf(id).name} width=${s * .8} height=${s} loading="lazy" />` : html`<span class="good" style=${`width:${s}px`}><${Art} w=${120} h=${120} live=${live} every=${live ? 40 : 90} deps=${[id]} draw=${(x, w, h, t) => { const n = titleOf(id); aura(x, n, w / 2, h * .88, 66, t, 0); drawDoll(x, { who: 'me', g, wear: {}, pose: 'cheer' }, w / 2, h * .88, 66, { t, turn: -10 }); aura(x, n, w / 2, h * .88, 66, t, 1); }} /></span>`;
  if (isCash(id)) return html`<span class="cash" style=${`width:${s}px;height:${s}px`}>${id === 's1' ? html`<${Seed} size=${s * .8} />` : id === 'x4' ? html`<${Chest} tier=${4} size=${s} />` : id[0] === 't' ? html`<${Icon} n="ticket" size=${s * .6} /><b class="num">×${id[1]}</b>` : html`${id[0] === 'g' ? html`<${Gem} size=${s * .56} />` : html`<${Coin} size=${s * .56} />`}<b class="num">${id.slice(1)}</b>`}</span>`;
  if (GOODS[id]) return html`<${Good} id=${id} live=${live} size=${isLand(id) || GOODS[id].slot === 'theme' ? s * 1.1 : s * .9} />`;
  if (ITEMS[id].slot === 'bg') return html`<span class="good mini" style=${`width:${s * 1.1}px`}><${Art} w=${130} h=${96} live=${live} every=${live ? 40 : 90} deps=${[id]} draw=${(x, w, h, t) => { backdrop(id)(x, w, h, t); T.put(x, still(dollOf(id, g), { h: 88, t: live ? t : .9, turn: -12 }), w / 2, h - 5); }} /></span>`;
  if (ITEMS[id].slot === 'stick') return html`<span class="good" style=${`width:${s}px`}><${Art} w=${STK} h=${STK} every=${1e9} deps=${[id]} draw=${x => T.put(x, sticker(inSet(id)[0].id, { who: 'me', g, wear: {} }, 2), 0, 0)} /></span>`;
  return html`<${Doll} d=${dollOf(id, g)} size=${s} t=${.9} />`;
}
// 看板：這一箱的大獎站中間，後面是限定的大型建築，飄著這一季的東西
export function drawBoard(x, w, h, t, ev, g) {
  const q = x.createLinearGradient(0, 0, 0, h); ev.bg.forEach((c, i) => q.addColorStop(i / 2, c)); x.fillStyle = q; x.fillRect(0, 0, w, h); rays(x, w * .5, h * .62, w * .8, 18, t * .05, '#FFFFFF', .42);
  const all = ev.rows.flatMap(r => r[2]).filter(id => !isCash(id)), of = k => all.filter(id => goodsOf(id).slot === k), land = of('land')[0], dog = of('dog')[0];
  if (ev.id === 'pine') return drawCrate(x, w, h, t, ev, g);
  if (land) { drawGood(x, land, w * .5, h * .5, h / 250, t, 'day', 2); x.fillStyle = rgba(ev.bg[0], .42); x.fillRect(0, 0, w, h); }
  const dress = Object.fromEntries(all.filter(id => ['hat', 'top', 'coat', 'neck', 'back', 'wrist'].includes(goodsOf(id).slot)).map(id => [goodsOf(id).slot, `${id}.0`])), poses = of('pose').map(id => id.slice(1)), me = poses.filter(p => POSES[p].who === 'me'), pet = poses.find(p => POSES[p].who === 'pet');
  const left = dog ? { who: 'me', g, wear: dress, pose: me[0] } : { who: 'pet', wear: { dog: 'iron.0' }, pose: pet }, right = me[1] || !pet ? { who: 'me', g, wear: { ...dress, coat: dress.coat && dog ? 'nut.0' : dress.coat }, pose: me[1] || me[0] } : { who: 'pet', wear: { dog: `${dog ? 'iron' : 'bone'}.0`, ...(dress.hat && { hat: dress.hat }) }, pose: pet };
  x.fillStyle = 'rgba(40,24,70,.18)'; for (const [X, r] of [[w * .5, 66], [w * .19, 34], [w * .82, 34]]) { x.beginPath(); x.ellipse(X, h - 14, r, r * .2, 0, 0, 7); x.fill(); }
  T.put(x, still(left, { h: h * .66, t, turn: 14 }), w * .19, h - 14); T.put(x, still(right, { h: h * .66, t, turn: -26 }), w * .82, h - 14);
  drawDoll(x, dog ? { who: 'pet', wear: { dog: `${dog}.0` } } : { who: 'me', g, wear: dress, pose: me[0] }, w * .5, h - 14, h * (dog ? 1.02 : .92), { t, turn: Math.sin(t * .8) * 14 });
  sky(x, w, h, t, 0, 0, { fall: THEMES[ev.last].fall });
}
// 每月松果箱的看板：木箱打開，這個月的花燈從光裡升起來；果果穿著誕生石的毛色，後面是這個月的大型建築
function drawCrate(x, w, h, t, ev, g) {
  const [land, coat, lamp] = ev.rows.map(r => r[2][0]), X = w / 2, Y = h - 16, up = 7 * Math.sin(t * 1.3), plank = (x0, y0, W, H, s) => { x.fillStyle = s; x.beginPath(); x.roundRect(x0, y0, W, H, 5); x.fill(); };
  drawGood(x, land, X, h * .4, h / 268, t, 'day', 2); x.fillStyle = rgba(ev.bg[0], .3); x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(40,20,40,.22)'; for (const [a, r] of [[X, 104], [w * .15, 40], [w * .86, 40]]) { x.beginPath(); x.ellipse(a, Y + 3, r, r * .17, 0, 0, 7); x.fill(); }
  plank(X - 84, Y - 92, 168, 30, '#7A4A24'); plank(X - 78, Y - 88, 156, 20, '#9C6432'); const q = x.createLinearGradient(0, Y - 60, 0, 0); q.addColorStop(0, 'rgba(255,240,170,.95)'); q.addColorStop(1, 'rgba(255,240,170,0)'); x.fillStyle = q; x.beginPath(); x.moveTo(X - 62, Y - 58); x.lineTo(X - 112, 0); x.lineTo(X + 112, 0); x.lineTo(X + 62, Y - 58); x.fill(); glow(x, X, Y - 74, 120, '#FFF3B0', .8);
  drawGood(x, lamp, X, Y - 128 + up, 1.02, t, 'day', 2);
  plank(X - 90, Y - 62, 180, 62, '#6A3E1C'); for (let i = 0; i < 3; i++) plank(X - 86, Y - 58 + i * 19, 172, 17, ['#C98B4A', '#BD7E3E', '#B07236'][i]); for (const s of [-1, 1]) { plank(X + s * 78 - 8, Y - 62, 16, 62, '#8A5428'); for (const k of [-52, -10]) { x.fillStyle = '#F2C46A'; x.beginPath(); x.arc(X + s * 78, Y + k, 2.6, 0, 7); x.fill(); } }
  plank(X - 38, Y - 48, 76, 34, '#FFF3DC'); x.fillStyle = ev.ink; x.font = '700 21px GoRound, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${ev.m + 1} 月`, X, Y - 30);
  T.put(x, still({ who: 'me', g, wear: { coat: `${coat}.0` }, pose: 'cheer' }, { h: h * .7, t, turn: 16 }), w * .15, Y + 4); T.put(x, still({ who: 'pet', wear: {}, pose: 'yay' }, { h: h * .6, t, turn: -22 }), w * .86, Y + 4);
  for (let i = 0; i < 16; i++) { const k = (t * (.07 + rnd(i) * .05) + rnd(i + 5)) % 1; petal(x, ev.m, (rnd(i + 9) * 1.1 - .05) * w + Math.sin(t + i) * 16, -14 + k * (h + 28), 8 + rnd(i + 2) * 6, t * 1.2 + i, .92); }
}
export const EventCap = ({ st, g, box }) => { if (box === 'union') return html`<${CapsuleCap} st=${st} g=${g} />`; const star = box === 'star' && starNow(), ev = star || (box !== 'pine' && onNow()) || pine(); return html`<${Art} w=${460} h=${250} live every=${40} deps=${[ev.key]} label=${`${ev.name}的看板`} draw=${(x, w, h, t) => (star ? drawStarBoard : drawBoard)(x, w, h, t, ev, g)} />`; };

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
export const Got = ({ id, g, top, note, again, close, lv }) => html`<div class="got">${top && html`<b class="grade">${top}</b>`}<div class="show">${isCash(id) || !goodsOf(id) || ['bg', 'stick'].includes(ITEMS[id]?.slot) ? html`<${Prize} id=${id} g=${g} size=${id === 'guild' ? 230 : ITEMS[id]?.slot === 'bg' ? 260 : goodsOf(id) || isCash(id) ? 190 : 280} live lv=${lv} />` : GOODS[id] ? html`<${Good} id=${id} size=${270} live />` : html`<${Stage} dolls=${[dollOf(id, g)]} w=${340} h=${300} label=${prizeName(id)} />`}</div><p>${goodsOf(id)?.limit && html`<${Limit} id=${goodsOf(id).limit} />`}<b class="px">${prizeName(id)}</b></p>${kindOf(id) && html`<p>${kindOf(id)}</p>`}${note && html`<p>${note}</p>`}<div class="row"><button class="btn alt" onClick=${close}>收下</button>${again && html`<button class="btn" onClick=${again[1]}>${again[0]}</button>`}</div></div>`;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// 撕籤：往右拖，撕過一半就會全部打開。先決定結果才播動畫，所以怎麼撕都一樣
const HOT = { S: ['#FFFFFF', '#B08CFF'], A: ['#FFD54A', '#FF7A3C'], B: ['#E6B4FF', '#8A3BE0'], C: ['#9BE8FF', '#2F7FE0'], D: ['#B6F5C0', '#2FA85A'] }, rankOf = (gr, id) => (gr === 'S' || gr === 'last' ? 3 : gr === 'A' ? 2 : 'BCD'.includes(gr) && gr && !isCash(id) ? 1 : 0);
function Peel({ ev, no, id, dup, g, last, again, more, onClose }) {
  const ref = useRef(), [k, setK] = useState(0), [open, setOpen] = useState(!no), from = useRef(null), grade = no ? gradeOf(ev, id) || '' : 'last', rank = rankOf(grade, id), [c1, c2] = HOT[grade] || (grade === 'last' ? ['#FFE9A8', '#FF7AC0'] : ['#FFF3DC', '#C9A37A']), t0 = useRef(0), hot = rank > 1;
  useEffect(() => { ref.current.showModal(); if (!no) { vibrate([40, 60, 40, 60, 260]); sfx('get3'); } }, []);
  const show = () => { if (open) return; setK(1); sfx('rip'); if (rank > 2) sfx('charge'); setTimeout(() => sfx(`get${rank}`), calm() ? 0 : rank > 2 ? 900 : 420); vibrate(hot ? [40, 60, 40, 60, 200] : rank ? [30, 50, 90] : 30); setTimeout(() => { t0.current = 0; setOpen(true); }, calm() ? 0 : rank > 2 ? 900 : 420); };
  const down = e => { from.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }, move = e => { if (from.current == null || open) return; const v = Math.min(1, Math.max(0, (e.clientX - from.current) / 210)); setK(v); if (v > .55) { from.current = null; show(); } }, up = () => { if (from.current == null) return; from.current = null; k < .04 ? show() : setK(0); };
  return html`<dialog ref=${ref} class=${`peel ${ev.star ? 'star' : ev.id} ${open ? 'open' : ''} k${rank}`} style=${`--a:${c1};--b:${c2};--c1:${ev.bg[1]};--c2:${ev.bg[2]}`} onClose=${onClose} aria-label=${no ? `第 ${no} 張籤` : '最後賞'}><div>
    <${Art} key=${open} ...${wide()} live every=${33} deps=${[open]} draw=${(x, w, h, t) => { t0.current ||= t; if (open) return burst(x, w, h, t - t0.current, t, c1, c2, rank); glow(x, w / 2, h * .4, 170 + 16 * Math.sin(t * 4), hot ? c1 : '#FFFFFF', hot ? .55 : .2); if (rank > 2 && k === 1) { rays(x, w / 2, h * .4, 420, 30, t * 2, RAIN[Math.floor(t * 12) % 6], .8); } }} />
    ${open ? html`<${Got} id=${id} g=${g} top=${gradeName(grade)} note=${dup > 0 && `已經有了，換成 ${dup} 顆鑽石。`} close=${() => ref.current.close()} again=${last ? ['還有最後賞', () => { ref.current.close(); last(); }] : again && [more, () => { ref.current.close(); again(); }]} />`
      : html`<div class="slot"><div class="paper"><small>${ev.name}</small><b class="num">${String(no).padStart(2, '0')}</b></div><div class="cover" style=${`--k:${k}`} role="button" tabindex="0" aria-label="撕開" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${() => { from.current = null; setK(0); }} onKeyDown=${e => (e.key === 'Enter' || e.key === ' ') && show()}><i></i><small>往右撕開</small><${Icon} n="right" size=${26} /></div></div>`}</div></dialog>`;
}
// 隱藏賞：抽到以前只看得到一個問號
const Secret = ({ size: n = 150 }) => html`<span class="good mini" style=${`width:${n}px`}><${Art} w=${150} h=${112} live every=${40} label="隱藏賞" draw=${(x, w, h, t) => { const q = x.createConicGradient(t * .6, w / 2, h / 2); [...RAIN, RAIN[0]].forEach((c, i) => q.addColorStop(i / 6, c)); x.fillStyle = q; x.fillRect(0, 0, w, h); rays(x, w / 2, h / 2, 130, 14, -t * .25, '#FFFFFF', .5); glow(x, w / 2, h / 2, 66, '#2A1450', .95); x.fillStyle = '#FFFFFF'; x.font = `700 ${64 + 4 * Math.sin(t * 3)}px GoRound, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', w / 2, h / 2 + 3); for (let i = 0; i < 10; i++) { const k = Math.sin((t * .6 + rnd(i)) * Math.PI) ** 2, a = i / 10 * 6.283 + .3; starry(x, w / 2 + Math.cos(a) * w * (i % 2 ? .43 : .33), h / 2 + Math.sin(a) * h * (i % 2 ? .4 : .34), 9 * k, '#FFFFFF', k); } }} /></span>`;
// 撕一張的流程：松果賞和星座賞共用。回傳免費籤、撕第幾張、隨便挑一張、正在打開的那個畫面
export function useTear({ st, up, say, rw, g, ev, film }) {
  const [now, setNow] = useState(null), t = tickets(st, ev), all = size(ev), ref = useRef(st), word = ev.star ? '摘' : '撕', unit = ev.star ? '顆' : '張'; ref.current = st;
  const free = () => Array.from({ length: all }, (_, i) => i + 1).filter(n => !ref.current.draw[ev.key]?.[n]);
  const pull = no => {
    const s = structuredClone(ref.current), k = tickets(s, ev); if (!k.left) return say(ev.star ? '這片天空摘完了' : '整箱都撕完了');
    if (!k.spare) { const coin = rewards(s).coin; if (coin < ev.price) return say(`沒有免費籤了，用金幣要 ${ev.price}，還差 ${ev.price - coin}`); if (!confirm(`免費籤用完了，用 ${ev.price} 金幣${word}第 ${no} 號？`)) return; }
    const own = mine(s), id = tear(s, ev, no); if (!id) return; const dup = own.has(id) ? ev.rows.find(r => r[2].includes(id))[1] : 0;
    up(x => { (x.draw[ev.key] ||= {})[no] = id; if (GOODS[id]?.slot === 'land' && !own.has(id)) seat(x, id); }); setNow({ no, id, dup, end: k.left === 1 && { id: ev.last, dup: own.has(ev.last) ? 60 : 0 } });
  };
  const pal = now?.no && !now.dup && goodsOf(now.id)?.slot === 'dog' && now.id, grand = () => setNow({ ...now.end, no: 0 }), shut = () => { setNow(null); if (pal) film('mate', { id: pal }, now.end ? grand : undefined); };   // 抽到新夥伴：收下以後牠來敲門
  const lucky = () => { const f = free(); if (f.length) pull(f[Math.floor(Math.random() * f.length)]); };
  return { t, all, pull, lucky, view: now && html`<${Peel} key=${now.no || 'last'} ev=${ev} ...${now} g=${g} last=${now.end && (pal ? () => {} : () => setTimeout(grand, 60))} again=${!pal && t.left > 0 && (t.spare > 0 || rw.coin >= ev.price) && (() => setTimeout(lucky, 60))} more=${`再${word}一${unit}`} onClose=${shut} />` };
}
function Box({ st, up, say, rw, g, ev, onEnd, film }) {
  const { t, all, pull, lucky, view } = useTear({ st, up, say, rw, g, ev, film }), torn = st.draw[ev.key] || {}, rest = pool(st, ev), had = mine(st), secret = ev.rows.find(r => r[0] === 'S')?.[2][0], pct = n => (t.left ? `${(n / t.left * 100).toFixed(n / t.left < .1 ? 2 : 1)}%` : '');
  return html`<section class=${`fair ${ev.id}`} style=${`--k1:${ev.bg[1]};--k2:${ev.bg[2]}`}><div class="row between"><h2>${ev.id === 'pine' ? ev.name : titled(ev)}</h2>${ev.id !== 'pine' ? html`<${Limit} id=${ev.id} />` : html`<b class="num">${ev.m + 1} 月</b>`}</div><p>${ev.say}。${full(ev.from)} 到 ${full(last(ev.to))}${ev.again ? '，這次是復刻' : ''}。</p><${Count} key=${ev.key} to=${ev.to} onEnd=${onEnd} />
      <div class="grands">${ev.id === 'pine' && ev.rows.slice(0, 3).map(([gr, , [id]], i) => html`<figure key=${gr} class=${i ? 'grand' : 'grand all'}><small>${gr} 賞</small><${Prize} id=${id} g=${g} size=${i ? 128 : 164} live /><figcaption><b>${prizeName(id)}</b><small>${had.has(id) ? '拿到了' : `${kindOf(id)}，現在 ${pct(rest[i].left.length)}`}</small></figcaption></figure>`)}<figure class="grand"><small>最後賞</small><${Prize} id=${ev.last} g=${g} size=${136} live /><figcaption><b>${prizeName(ev.last)}</b><small>撕走最後一張的人，另外再拿</small></figcaption></figure>${secret && html`<figure class="grand"><small>隱藏賞</small>${had.has(secret) ? html`<${Prize} id=${secret} g=${g} size=${136} live />` : html`<${Secret} />`}<figcaption><b>${had.has(secret) ? prizeName(secret) : '會動的背景'}</b><small>${rest.at(-1).left.length ? `整箱只有 1 張，現在 ${pct(1)}` : '這箱已經抽到了'}</small></figcaption></figure>`}</div>
      <div class="stubs"><p><b class="num">${t.spare}</b><small>張免費籤</small></p><p><b class="num">${t.left}</b><small>箱子裡還有</small></p><p><b class="num"><${Coin} size=${20} />${num(rw.coin)}</b><small>一張 ${ev.price} 金幣</small></p></div>
      <div class="board" role="group" aria-label=${`${all} 張籤，挑一張`}>${Array.from({ length: all }, (_, i) => i + 1).map(n => { const id = torn[n], gr = id && gradeOf(ev, id), word = gr === 'S' ? '隱' : gr || '★'; return html`<button key=${n} disabled=${!!id} class=${id ? `out g${gr}` : ''} style=${`--r:${((n * 37) % 7) - 3}deg`} onClick=${() => pull(n)} aria-label=${id ? `${n} 號，${gradeName(gr)}，${prizeName(id)}` : `${n} 號`}>${id ? html`<b>${word}</b>` : html`<span class="num">${n}</span>`}</button>`; })}</div>
      <button class="btn big go" disabled=${!t.left} onClick=${lucky}>${t.left ? (t.spare ? '幫我挑一張' : `用 ${ev.price} 金幣撕一張`) : '這箱撕完了'}</button><p class="soft">每張都有獎。撕開哪一張是在你點下去的時候，從剩下的獎裡隨機決定的。</p></section>
    ${ev.id !== 'pine' && html`<section><h2>集章</h2><div class="stamps">${STAMPS.map(([n, id]) => html`<div class=${t.used >= n ? 'on' : ''}><${Prize} id=${id} size=${54} /><small>${t.used >= n ? '拿到了' : `撕滿 ${n} 張`}</small></div>`)}</div><p class="soft">這一箱撕了 ${t.used} 張，到了就自動送。</p></section>`}
    <section><h2>還剩哪些獎</h2>${ev.rows.filter(r => r[0] !== 'S').map(([gr, , ids], i) => { const n = rest[i].left.length, uniq = [...new Set(ids)]; return html`<div class=${`prize g${gr} ${n ? '' : 'gone'}`} key=${gr}><b>${gr}<small>賞</small></b><div class="pics">${uniq.map(id => html`<figure key=${id} class=${!isCash(id) && !rest[i].left.includes(id) ? 'gone' : ''}><${Prize} id=${id} g=${g} size=${isCash(id) ? 58 : 82} /><figcaption>${prizeName(id)}${kindOf(id) && html`<small>${kindOf(id)}</small>`}</figcaption></figure>`)}</div><p class="num"><b>${n}</b>/${ids.length}<small>${pct(n)}</small></p></div>`; })}
      <p class="soft">百分比是下一張抽中的機率，會跟著箱子裡剩下的變。A 賞和隱藏賞一開始都是 ${(100 / all).toFixed(2)}%，最多 ${all} 張一定抽到。已經有的東西又抽到，會換成鑽石。${ev.id === 'pine' ? '星光寶箱到「魔王」那一頁打開。' : ''}</p></section>
    ${ev.id === 'pine' && html`<section><h2>十二花神 <small class="num">${LAMPS.filter(id => had.has(id)).length}/12</small></h2><p class="soft">花燈一個月一盞，每年輪一圈，今年沒抽到的明年同一個月會再回來。十二盞都亮了，就是「十二花神」。</p><div class="flora">${LAMPS.map((id, m) => html`<figure key=${id} class=${`${had.has(id) ? 'on' : ''} ${m === ev.m ? 'now' : ''}`}><${Good} id=${id} size=${72} dim=${!had.has(id)} /><figcaption>${m + 1} 月<small>${MONTHS[m][0]}</small></figcaption></figure>`)}</div></section>`}
    <section><h2>免費籤怎麼來</h2><div>${t.from.filter(([, n], i) => n || i < t.from.length - 1).map(([k, n]) => html`<div class="quest done" style="grid-template-columns:1fr auto"><span>${k}</span><b class="num">+${n}</b></div>`)}</div><p>一共 ${t.free} 張，撕了 ${t.used} 張${t.paid ? `，其中 ${t.paid} 張用金幣` : ''}。</p><p class="soft">只算活動期間的紀錄。先用金幣撕的，之後練出新的免費籤，金幣會自己退回來。這裡不能用真的錢買。</p></section>
    ${view}`;
}

export function Fair({ st, up, say, rw, g, film, fit, setFit }) {
  const [, again] = useState(0), ev = onNow(), star = starNow(), next = coming(), tab = fit.box === 'union' ? 'union' : fit.box === 'star' && star ? 'star' : fit.box === 'pine' || !ev ? 'pine' : 'now', box = tab === 'pine' ? pine() : tab === 'star' ? star : ev, tabs = [ev && ['now', ev.name, ev], star && ['star', star.name, star], ['union', '學生會扭蛋'], ['pine', '每月松果箱', pine()]].filter(Boolean), end = () => again(n => n + 1);
  return html`<div class="seg fairs" role="group" aria-label="哪一箱">${tabs.map(([k, t, e]) => { const n = (k === 'union' ? tokens(st) : tickets(st, e)).spare; return html`<button aria-pressed=${tab === k} onClick=${() => setFit({ ...fit, box: k })}>${t}${n > 0 && html`<i class="num">${n}</i>`}</button>`; })}</div>
    ${tab === 'union' ? html`<${Capsule} st=${st} up=${up} say=${say} rw=${rw} g=${g} film=${film} />` : tab === 'star' ? html`<${StarBox} key=${box.key} st=${st} up=${up} say=${say} rw=${rw} g=${g} ev=${box} film=${film} onEnd=${end} />` : html`<${Box} key=${box.key} st=${st} up=${up} say=${say} rw=${rw} g=${g} ev=${box} film=${film} onEnd=${end} />`}
    ${!['star', 'union'].includes(tab) && next.length > 0 && html`<section><h2>之後的活動</h2><div class="year">${next.map((e, i) => html`<div key=${e.key} style=${`--k1:${e.bg[0]};--k2:${e.bg[1]};--ink:${e.ink}`}><${Prize} id=${e.rows[0][2][0]} g=${g} size=${i ? 62 : 88} /><div><b>${titled(e)}</b><p class="num">${full(e.from)} 到 ${full(last(e.to))}${i ? '' : `，還有 ${daysTo(e.from)} 天`}</p><small>${e.say}${e.again ? '（復刻）' : ''}</small></div></div>`)}</div><p class="soft">限定獎只有那一年的活動期間抽得到，隔年同一個節日不一定會再辦，獎也可能不一樣。要復刻的會寫出來。</p></section>`}`;
}
