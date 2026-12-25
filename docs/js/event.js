// 松果賞的畫面：活動看板、整箱的籤、獎品和機率、撕開的那一刻。規則在 prize.js
import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { Doll } from './dex.js';
import { drawDoll, Stage, still } from './doll.js';
import { drawGood, isLand } from './decor.js';
import { glow, rays, rgba, rnd, starry } from './fx.js';
import { GOODS } from './goods.js';
import { num } from './log.js';
import { Good } from './map.js';
import { POSES } from './poses.js';
import { comingUp, gradeOf, onNow, pine, pool, PRICE, size, tear, tickets } from './prize.js';
import { goodsOf, rewards, seat } from './rewards.js';
import * as T from './town.js';
import { Art, Coin, Gem, Icon, Limit, vibrate } from './ui.js';
import { ITEMS } from './wear.js';

const md = d => `${+d.slice(5, 7)}/${+d.slice(8)}`, last = to => C.ymd(new Date(to + 'T12:00') - C.DAY), daysTo = d => Math.max(0, Math.round((new Date(d + 'T00:00') - new Date(C.ymd() + 'T00:00')) / C.DAY));
export const leftText = ev => { const n = daysTo(ev.to); return n > 1 ? `還有 ${n} 天` : '今天最後一天'; };
const isCash = id => /^[gc]\d+$/.test(id);
export const prizeName = id => { const n = +id.slice(1); return isCash(id) ? `${num(n)} ${id[0] === 'g' ? '顆鑽石' : '金幣'}` : goodsOf(id)?.name || id; };
const KINDS = { dog: '限定夥伴', pose: '限定姿勢', coat: '限定毛色', land: '限定大型建築', deco: '限定裝飾' }, kindOf = id => (isCash(id) ? '' : KINDS[goodsOf(id).slot] || '限定服裝');
const dollOf = (id, g) => { const i = ITEMS[id], w = i.slot === 'pose' ? POSES[id.slice(1)].who : 'me'; return i.slot === 'dog' ? { who: 'pet', wear: { dog: `${id}.0` } } : i.slot === 'pose' ? { who: w === 'me' ? 'me' : 'pet', g, wear: w === 'me' ? {} : { dog: `${w}.0` }, pose: id.slice(1) } : { who: 'me', g, wear: { [i.slot]: `${id}.0` }, pose: i.slot === 'coat' ? 'cheer' : i.slot === 'hand' ? 'wave' : 'peace' }; };
export function Prize({ id, g, size: s = 84 }) {
  if (isCash(id)) return html`<span class="cash" style=${`width:${s}px;height:${s}px`}>${id[0] === 'g' ? html`<${Gem} size=${s * .56} />` : html`<${Coin} size=${s * .56} />`}<b class="num">${id.slice(1)}</b></span>`;
  return GOODS[id] ? html`<${Good} id=${id} size=${isLand(id) ? s * 1.1 : s * .9} />` : html`<${Doll} d=${dollOf(id, g)} size=${s} t=${.9} />`;
}
// 看板：限定夥伴站中間，後面是限定的大型建築，飄著這一季的東西
export function drawBoard(x, w, h, t, ev, g) {
  const q = x.createLinearGradient(0, 0, 0, h); ev.bg.forEach((c, i) => q.addColorStop(i / 2, c)); x.fillStyle = q; x.fillRect(0, 0, w, h); rays(x, w * .5, h * .62, w * .8, 18, t * .05, '#FFFFFF', .42);
  const [a, b] = [ev.rows[0][2][0], ev.rows[1][2][0]], fall = (n, f) => { for (let i = 0; i < n; i++) { const k = (t * (.05 + rnd(i) * .05) + rnd(i + 20)) % 1; x.save(); x.translate(rnd(i + 3) * w + Math.sin(t + i) * 14, h * 1.1 * k - 8); x.rotate(t * (rnd(i) - .5) * 3 + i); f(i, 3 + rnd(i + 8) * 4); x.restore(); } };
  if (ev.id === 'pine') { for (const [X, Y, s, id] of [[w * .28, h - 18, 1, 0], [w * .72, h - 18, 1, 1]]) glow(x, X, Y - 60, 90, '#FFE9A8', .6); x.fillStyle = '#8A5428'; x.beginPath(); x.roundRect(w / 2 - 70, h - 118, 140, 96, 14); x.fill(); x.fillStyle = '#C98B4A'; x.beginPath(); x.roundRect(w / 2 - 78, h - 130, 156, 26, 10); x.fill(); x.fillStyle = '#FFE9A8'; x.beginPath(); x.roundRect(w / 2 - 34, h - 84, 68, 38, 8); x.fill(); x.fillStyle = '#5B3A1E'; x.font = '700 20px GoRound, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('松果箱', w / 2, h - 64); T.put(x, still({ who: 'me', g, wear: {}, pose: 'cheer' }, { h: 170, t }), w * .24, h - 14); T.put(x, still({ who: 'pet', wear: {}, pose: 'yay' }, { h: 150, t }), w * .77, h - 14); return; }
  drawGood(x, b, w * .5, h * .5, h / 250, t, 'day', 2); x.fillStyle = rgba(ev.bg[0], .42); x.fillRect(0, 0, w, h);
  const c = { snow: () => fall(34, (i, r) => { x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.arc(0, 0, r * .62, 0, 7); x.fill(); }), lion: () => fall(26, (i, r) => { x.fillStyle = ['#F2B632', '#E2382E', '#FFF3DC'][i % 3]; x.fillRect(-r * .7, -r * .4, r * 1.4, r * .8); }), bloom: () => fall(30, (i, r) => { x.fillStyle = i % 3 ? '#F48FB0' : '#FFFFFF'; x.beginPath(); x.ellipse(0, 0, r, r * .6, 0, 0, 7); x.fill(); }) }[ev.id];
  const [p1, p2] = ev.rows[2][2].map(id => id.slice(1)).filter(p => POSES[p].who === 'me'); x.fillStyle = 'rgba(40,24,70,.18)'; for (const [X, r] of [[w * .5, 66], [w * .19, 34], [w * .82, 34]]) { x.beginPath(); x.ellipse(X, h - 14, r, r * .2, 0, 0, 7); x.fill(); }
  const wearing = ev.rows[3][2].filter(id => ['hat', 'top', 'coat'].includes(ITEMS[id].slot)), dress = Object.fromEntries(wearing.map(id => [ITEMS[id].slot, `${id}.0`])); T.put(x, still({ who: 'me', g, wear: dress, pose: p1 }, { h: h * .66, t, turn: 14 }), w * .19, h - 14); T.put(x, still({ who: 'me', g, wear: { ...dress, coat: 'nut.0' }, pose: p2 }, { h: h * .66, t, turn: -26 }), w * .82, h - 14);
  drawDoll(x, { who: 'pet', wear: { dog: `${a}.0` } }, w * .5, h - 14, h * 1.02, { t, turn: Math.sin(t * .8) * 14 }); c();
}
export const EventCap = ({ g }) => { const ev = onNow() || pine(); return html`<${Art} w=${460} h=${250} live every=${40} deps=${[ev.key]} label=${`${ev.name}的看板`} draw=${(x, w, h, t) => drawBoard(x, w, h, t, ev, g)} />`; };

// 撕籤：往右拖，撕過一半就會全部打開。先決定結果才播動畫，所以怎麼撕都一樣
const HOT = { A: ['#FFD54A', '#FF7A3C'], B: ['#E6B4FF', '#8A3BE0'], C: ['#9BE8FF', '#2F7FE0'], D: ['#B6F5C0', '#2FA85A'] };
function Peel({ ev, no, id, dup, g, again, onClose }) {
  const ref = useRef(), [k, setK] = useState(0), [open, setOpen] = useState(false), from = useRef(null), grade = gradeOf(ev, id) || '', [c1, c2] = HOT[grade] || ['#FFF3DC', '#C9A37A'], t0 = useRef(0), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => { ref.current.showModal(); }, []);
  const show = () => { if (open) return; setK(1); vibrate(grade === 'A' ? [40, 60, 40, 60, 200] : grade < 'E' && grade ? [30, 50, 90] : 30); setTimeout(() => { t0.current = 0; setOpen(true); }, calm ? 0 : 420); };
  const down = e => { from.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }, move = e => { if (from.current == null || open) return; const v = Math.min(1, Math.max(0, (e.clientX - from.current) / 210)); setK(v); if (v > .55) { from.current = null; show(); } }, up = () => { if (from.current == null) return; from.current = null; k < .04 ? show() : setK(0); };
  const cash = isCash(id), big = 'ABCD'.includes(grade) && grade && !cash;
  return html`<dialog ref=${ref} class=${`peel ${ev.id} ${open ? 'open' : ''}`} style=${`--a:${c1};--b:${c2}`} onClose=${onClose} aria-label=${`第 ${no} 張籤`}><div>
    <${Art} key=${open} w=${400} h=${700} live every=${33} deps=${[open]} draw=${(x, w, h, t) => { t0.current ||= t; const s = t - t0.current, X = w / 2, Y = h * .4; if (!open) { glow(x, X, Y, 170 + 16 * Math.sin(t * 4), grade && grade < 'C' ? c1 : '#FFFFFF', grade && grade < 'C' ? .55 : .2); return; } const pop = Math.min(1, s * 1.6); glow(x, X, Y, 330 * pop, c1, .8); rays(x, X, Y, 460 * pop, grade === 'A' ? 24 : 16, t * .3, c1, big ? .85 : .5); if (big) rays(x, X, Y, 420 * pop, 12, -t * .22, c2, .5); const n = grade === 'A' ? 90 : big ? 50 : 18; for (let i = 0; i < n; i++) { const q = rnd(i) * 6.283, v = 160 + rnd(i + 5) * 340, a = Math.max(0, 1 - s / (2.6 + rnd(i + 3))), u = X + Math.cos(q) * v * Math.min(1.4, s * 1.3), y = Y + Math.sin(q) * v * Math.min(1.4, s * 1.3) + 150 * s * s * .5; if (a <= 0) continue; if (i % 3) { x.save(); x.translate(u, y); x.rotate(t * 5 + i); x.fillStyle = rgba([c1, c2, '#FFFFFF', '#FFD54A', '#FF8FB0'][i % 5], a); x.fillRect(-5, -3, 10, 6); x.restore(); } else starry(x, u, y, 12 * a, '#FFFFFF', a); } for (let i = 0; i < 12; i++) { const q = Math.sin((t * .5 + rnd(i)) * Math.PI) ** 2; starry(x, X + (rnd(i + 2) - .5) * 330, Y + (rnd(i + 6) - .5) * 330, 14 * q, '#FFFFFF', q); } }} />
    ${open ? html`<div class="got"><b class="grade">${grade ? `${grade} 賞` : ''}</b><div class="show">${cash ? html`<${Prize} id=${id} size=${190} />` : GOODS[id] ? html`<${Good} id=${id} size=${270} live />` : html`<${Stage} dolls=${[dollOf(id, g)]} w=${340} h=${300} label=${prizeName(id)} />`}</div><p>${kindOf(id) && html`<${Limit} id=${ev.id} />`}<b class="px">${prizeName(id)}</b></p>${dup > 0 && html`<p>已經有了，換成 ${dup} 顆鑽石。</p>`}<div class="row"><button class="btn alt" onClick=${() => ref.current.close()}>收下</button>${again && html`<button class="btn" onClick=${() => { ref.current.close(); again(); }}>再撕一張</button>`}</div></div>`
      : html`<div class="slot"><div class="paper"><small>${ev.name}</small><b class="num">${String(no).padStart(2, '0')}</b></div><div class="cover" style=${`--k:${k}`} role="button" tabindex="0" aria-label="撕開" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${() => { from.current = null; setK(0); }} onKeyDown=${e => (e.key === 'Enter' || e.key === ' ') && show()}><i></i><small>往右撕開</small><${Icon} n="right" size=${26} /></div></div>`}</div></dialog>`;
}
function Box({ st, up, say, rw, g, ev }) {
  const [now, setNow] = useState(null), t = tickets(st, ev), mine = st.draw[ev.key] || {}, rest = pool(st, ev), all = size(ev), ref = useRef(st); ref.current = st;
  const free = () => Array.from({ length: all }, (_, i) => i + 1).filter(n => !ref.current.draw[ev.key]?.[n]);
  const pull = no => {
    const s = structuredClone(ref.current), k = tickets(s, ev); if (!k.left) return say('整箱都撕完了');
    if (!k.spare) { const coin = rewards(s).coin; if (coin < PRICE) return say(`沒有免費籤了，用金幣要 ${PRICE}，還差 ${PRICE - coin}`); if (!confirm(`免費籤用完了，用 ${PRICE} 金幣撕第 ${no} 號？`)) return; }
    const had = C.mine(s), id = tear(s, ev, no); if (!id) return; const dup = had.has(id) && !isCash(id) ? ev.rows.find(r => r[2].includes(id))[1] : 0;
    up(x => { (x.draw[ev.key] ||= {})[no] = id; if (GOODS[id]?.slot === 'land' && !had.has(id)) seat(x, id); }); setNow({ no, id, dup });
  };
  const lucky = () => { const f = free(); if (f.length) pull(f[Math.floor(Math.random() * f.length)]); };
  return html`<section class=${`fair ${ev.id}`}><div class="row between"><h2>${ev.name}</h2>${ev.id !== 'pine' ? html`<${Limit} id=${ev.id} />` : ''}</div><p>${ev.say}。${md(ev.from)} 到 ${md(last(ev.to))}，<b>${leftText(ev)}</b>${ev.again ? '。這次是復刻' : ''}。</p>
      <div class="stubs"><p><b class="num">${t.spare}</b><small>張免費籤</small></p><p><b class="num">${t.left}</b><small>箱子裡還有</small></p><p><b class="num"><${Coin} size=${20} />${num(rw.coin)}</b><small>一張 ${PRICE} 金幣</small></p></div>
      <div class="board" role="group" aria-label=${`${all} 張籤，挑一張`}>${Array.from({ length: all }, (_, i) => i + 1).map(n => { const id = mine[n], gr = id && gradeOf(ev, id); return html`<button key=${n} disabled=${!!id} class=${id ? `out g${gr}` : ''} style=${`--r:${((n * 37) % 7) - 3}deg`} onClick=${() => pull(n)} aria-label=${id ? `${n} 號，${gr} 賞，${prizeName(id)}` : `${n} 號`}>${id ? html`<b>${gr}</b>` : html`<span class="num">${n}</span>`}</button>`; })}</div>
      <button class="btn big go" disabled=${!t.left} onClick=${lucky}>${t.left ? (t.spare ? '幫我挑一張' : `用 ${PRICE} 金幣撕一張`) : '這箱撕完了'}</button><p class="soft">每張都有獎。撕開哪一張是在你點下去的時候，從剩下的獎裡隨機決定的。</p></section>
    <section><h2>還剩哪些獎</h2>${ev.rows.map(([gr, , ids], i) => { const n = rest[i].left.length, uniq = [...new Set(ids)]; return html`<div class=${`prize g${gr} ${n ? '' : 'gone'}`} key=${gr}><b>${gr}<small>賞</small></b><div class="pics">${uniq.map(id => html`<figure key=${id} class=${!isCash(id) && !rest[i].left.includes(id) ? 'gone' : ''}><${Prize} id=${id} g=${g} size=${isCash(id) ? 58 : 82} /><figcaption>${prizeName(id)}${kindOf(id) && html`<small>${kindOf(id)}</small>`}</figcaption></figure>`)}</div><p class="num"><b>${n}</b>/${ids.length}<small>${t.left ? `${(n / t.left * 100).toFixed(n / t.left < .1 ? 2 : 1)}%` : ''}</small></p></div>`; })}
      <p class="soft">百分比是下一張抽中的機率，會跟著箱子裡剩下的變。A 賞一開始是 ${(100 / all).toFixed(2)}%，最多 ${all} 張一定抽到。把整箱撕完，另外送最後賞：${prizeName(ev.last)}。${ev.rows[0][1] ? '復刻時又抽到同一件，會換成鑽石。' : ''}</p></section>
    <section><h2>免費籤怎麼來</h2><div>${(ev.id === 'pine' ? [['每個月送', 1]] : [['活動一開始送', 3], [`練一天 2 張（${t.days} 天）`, t.days * 2], [`蛋白質吃夠一天 1 張（${t.fed} 天）`, t.fed], [`走滿 6,000 步一天 1 張（${t.walked} 天）`, t.walked]]).map(([k, n]) => html`<div class="quest done" style="grid-template-columns:1fr auto"><span>${k}</span><b class="num">+${n}</b></div>`)}</div><p>一共 ${t.free} 張，撕了 ${t.used} 張${t.paid ? `，其中 ${t.paid} 張用金幣` : ''}。</p><p class="soft">只算活動期間的紀錄。先用金幣撕的，之後練出新的免費籤，金幣會自己退回來。這裡不能用真的錢買。</p></section>
    ${now && html`<${Peel} key=${now.no} ev=${ev} ...${now} g=${g} again=${t.left > 0 && (t.spare > 0 || rw.coin >= PRICE) && (() => setTimeout(lucky, 60))} onClose=${() => setNow(null)} />`}`;
}

export function Fair({ st, up, say, rw, g }) {
  const ev = onNow(), next = comingUp(), [tab, setTab] = useState(ev ? ev.id : 'pine'), box = tab === 'pine' ? pine() : ev;
  return html`${ev ? html`<div class="seg fairs" role="group" aria-label="哪一箱">${[[ev.id, ev.name], ['pine', '每月松果箱']].map(([k, t]) => html`<button aria-pressed=${tab === k} onClick=${() => setTab(k)}>${t}</button>`)}</div>` : ''}
    <${Box} key=${box.key} st=${st} up=${up} say=${say} rw=${rw} g=${g} ev=${box} />
    <section><h2>之後的活動</h2>${next ? html`<div class="row"><${Prize} id=${next.rows[0][2][0]} g=${g} size=${88} /><div><b>${next.name}</b><p>${md(next.from)} 開始，還有 ${daysTo(next.from)} 天。</p><p class="soft">${next.say}。</p></div></div>` : html`<p>下一個活動還在準備。每月松果箱一直都在。</p>`}<p class="soft">限定獎只有活動期間抽得到，之後可能復刻，也可能不會。</p></section>`;
}
