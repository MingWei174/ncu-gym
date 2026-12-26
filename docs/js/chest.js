// 寶箱的畫面：立體的箱子、點三下打開、還沒開的一排、機率。規則在 loot.js
import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { G, LOOP, wave } from './cast.js';
import { burst, Got, wide } from './event.js';
import { calm } from './ticket.js';
import { mine } from './prize.js';
import { at, egg, limb, pic, ready, render, ring } from './figure.js';
import { glow, rays, rnd, starry } from './fx.js';
import { chests, isBig, open, SURE, TABLE, TIERS, until } from './loot.js';
import { goodsOf, seat } from './rewards.js';
import { sfx } from './sound.js';
import * as T from './town.js';
import { Art, vibrate } from './ui.js';

const S0 = { skip: 0 }, B = { e: [.14, .14] };
// 每一級的箱子：[木板, 木板暗, 鐵條, 鎖, 打開時的光]
const SKIN = [['#B9783F', '#8A5428', '#7C879E', '#F2B632', '#FFE9A8'], ['#7FA3CC', '#4E74A6', '#E8EEF8', '#F2B632', '#CFE9FF'], ['#7A3B9A', '#5A2875', '#F2B632', '#FF6B8A', '#FFD54A'], ['#2A2460', '#17123E', '#9CE8FF', '#FF9AE0', '#C9A6FF']];
const plank = (key, c, d, star) => pic(`chest-${key}`, 256, 128, x => { x.fillStyle = c; x.fillRect(0, 0, 256, 128); x.fillStyle = d; for (let i = 1; i < 4; i++) x.fillRect(0, i * 32 - 2, 256, 4); if (star) for (let i = 0; i < 46; i++) { x.fillStyle = ['#FFFFFF', '#9CE8FF', '#FF9AE0'][i % 3]; x.beginPath(); x.arc(rnd(i) * 256, rnd(i + 60) * 128, .8 + rnd(i + 9) * 2, 0, 7); x.fill(); } });
// k：蓋子開多少（0 到 1），shake：晃多大
export function drawChest(ctx, tier, x, y, h, { t = 0, k = 0, shake = 0, turn = -22 } = {}) {
  const [c, d, f, l, g] = SKIN[tier - 1]; if (!ready()) { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x - h * .42, y - h * .55, h * .84, h * .55, h * .08); ctx.fill(); ctx.fillStyle = f; ctx.fillRect(x - h * .42, y - h * .36, h * .84, h * .05); ctx.fillStyle = l; ctx.fillRect(x - h * .06, y - h * .4, h * .12, h * .14); return; }
  const p = ((t % LOOP) + LOOP) % LOOP / LOOP, wood = { ...B, pic: plank(tier, c, d, tier > 3), box: [0, 0, 2.7, 1.3], gloss: tier > 1 ? .7 : .2 }, m = at(0, .02 + .03 * Math.abs(wave(p)) * (k ? 0 : 1), 0, 0, 0, shake * 7), lid = G(m, 0, 1.3, -.86, -k * 108), top = G(lid, 0, 0, .86), glowing = tier > 3 ? { glow: .5 + .4 * Math.abs(wave(p)) } : { gloss: 1.2 };
  const parts = [egg(G(m, 0, .66, 0), [1.36, .66, .9], c, wood), ...(k > .05 ? [egg(G(m, 0, 1.24, 0), [1.24, .12, .8], g, { ...B, glow: 1 })] : []), ...[-.86, .86].map(q => egg(G(m, q, .66, 0), [.13, .69, .94], f, { ...B, ...glowing })), ...[-1, 1].flatMap(a => [-1, 1].map(b => egg(G(m, a * 1.3, .1, b * .84), [.16, .14, .16], f, { ...B, ...glowing }))), egg(G(m, 0, 1.24, 0), [1.4, .08, .94], f, { ...B, ...glowing }),
    egg(G(top, 0, -.04, 0), [1.24, .06, .78], d, { ...B, ...S0 }), egg(G(top, 0, 0, 0, 0, 0, 90), [.8, 1.36, .9], d, { e: [.16, 1], clip: [-1, 0, 0, 0], gloss: tier > 1 ? .7 : .2 }), ...[-.86, .86].map(q => egg(G(top, q, 0, 0, 0, 0, 90), [.85, .13, .95], f, { e: [.2, 1], clip: [-1, 0, 0, 0], ...glowing })), egg(G(top, 0, .04, 0), [1.42, .08, .95], f, { ...B, ...glowing }),
    egg(G(top, 0, .02, .95), [.24, .28, .1], l, { ...B, gloss: 1.3 }), egg(G(top, 0, .06, 1.05), [.07, .07, .03], '#2A2140', S0), limb(top, [0, .02, 1.05], .035, [0, -.12, 1.05], .03, '#2A2140', S0), ...(tier > 2 ? [ring(G(m, -1.42, .72, 0, 0, 90, 90), [.26, .06, .26], f, glowing), ring(G(m, 1.42, .72, 0, 0, 90, 90), [.26, .06, .26], f, glowing)] : []), ...(tier > 2 ? [egg(G(top, 0, .84, .1), [.2, .2, .2], l, { gloss: 1.4, glow: .3 })] : [])];
  const T0 = ctx.getTransform(), s = Math.hypot(T0.a, T0.b), w = h * 1.2, W = Math.max(1, Math.round(w * s)), H = Math.max(1, Math.round(h * s)); ctx.drawImage(render(parts, W, H, { orb: [], turn, tip: 14, look: 1.25, size: 3.7 }), 0, 0, W, H, x - w / 2, y - h * (.5 + 1.25 / 3.7), w, h);
}
export const Chest = ({ tier, size = 90, dim }) => html`<span class=${`good ${dim ? 'shade' : ''}`} style=${`width:${size}px`}><${Art} w=${120} h=${104} every=${1e9} deps=${[tier]} label=${TIERS[tier]} draw=${(x, w, h) => { if (tier > 2) glow(x, w / 2, h * .55, 52, SKIN[tier - 1][4], .5); drawChest(x, tier, w / 2, h - 14, 104, { t: .3 }); }} /></span>`;

// 點三下打開。先決定、先存檔，動畫只是演出來
function Opening({ c, id, g, again, onClose }) {
  const ref = useRef(), [n, setN] = useState(0), at0 = useRef(0), [show, setShow] = useState(false), big = isBig(goodsOf(id)), light = SKIN[c.tier - 1][4], c1 = big ? '#FFD54A' : light, c2 = big ? '#FF7A3C' : SKIN[c.tier - 1][0], rank = big ? (goodsOf(id).limit ? 3 : 2) : goodsOf(id) ? 1 : 0, ends = useRef(0);
  useEffect(() => { ref.current.showModal(); }, []);
  const tap = () => { if (n > 2) return; const k = calm() ? 3 : n + 1; at0.current = 0; setN(k); sfx(k > 2 ? 'creak' : 'knock'); if (k > 2) setTimeout(() => sfx(`get${rank}`), calm() ? 0 : 760); vibrate(k > 2 ? (big ? [40, 60, 40, 60, 220] : [30, 50, 90]) : 25); if (k > 2) setTimeout(() => { ends.current = 0; setShow(true); }, calm() ? 0 : 760); };
  return html`<dialog ref=${ref} class=${`peel chest ${show ? 'open' : ''} k${rank}`} style=${`--a:${c1};--b:${c2}`} onClose=${onClose} aria-label=${`打開${TIERS[c.tier]}`}><div>
    <${Art} key=${show} ...${wide()} live every=${33} deps=${[show, n]} draw=${(x, w, h, t) => { if (show) { ends.current ||= t; return burst(x, w, h, t - ends.current, t, c1, c2, rank); } at0.current ||= t; const s = t - at0.current, Y = h * .44, k = n > 2 ? Math.min(1, s / .7) : 0, sh = n && n < 3 ? Math.sin(s * 34) * Math.max(0, 1 - s * 2.4) : n > 2 ? 0 : .3 * Math.sin(t * 2); glow(x, w / 2, Y, 150 + n * 26 + 260 * k, n > 1 && big ? '#FFD54A' : light, .35 + n * .12 + .4 * k); if (n) rays(x, w / 2, Y, 240 + 300 * k, 14, t * .4, light, .16 * n + .4 * k); drawChest(x, c.tier, w / 2, Y + 104, 300, { t, k: 1 - (1 - k) ** 3, shake: sh }); if (n && n < 3) for (let i = 0; i < 10; i++) { const a = rnd(i + n) * 6.283, q = Math.min(1, s * 2.6); starry(x, w / 2 + Math.cos(a) * 170 * q, Y + Math.sin(a) * 130 * q, 11 * (1 - q), '#FFFFFF', 1 - q); } }} />
    ${show ? html`<${Got} id=${id} g=${g} top=${big ? '大獎' : ''} note=${`來自${c.name}`} close=${() => ref.current.close()} again=${again && ['再開一箱', () => { ref.current.close(); again(); }]} />`
      : html`<button class="tapme" onClick=${tap} aria-label=${`打開${TIERS[c.tier]}`}><b class="px">${TIERS[c.tier]}</b><span>${n > 2 ? '' : n ? `再點 ${3 - n} 下` : '點三下打開'}</span></button>`}</div></dialog>`;
}
// 還沒開的箱子、最近開到什麼、機率
export function Chests({ st, up, say, g, film }) {
  const [now, setNow] = useState(null), ref = useRef(st); ref.current = st; const all = chests(st), left = all.filter(c => !c.got);
  const go = c => { const s = structuredClone(ref.current), had = mine(s), id = open(s, c.key); if (!id) return say('這一箱開過了'); up(x => { x.chest[c.key] = id; if (goodsOf(id)?.slot === 'land' && !had.has(id)) seat(x, id); }); setNow({ c, id, fresh: goodsOf(id)?.slot === 'dog' && !had.has(id) }); };
  const pal = now?.fresh && now.id, shut = () => { setNow(null); if (pal) film('mate', { id: pal }); };
  const next = () => { const c = chests(ref.current).find(x => !x.got); if (c) go(c); };
  return html`<section class="chests"><div class="row between"><h2>寶箱</h2><span class="num soft">${left.length ? `${left.length} 個還沒開` : `開過 ${Object.keys(st.chest).length} 個`}</span></div>
    ${left.length ? html`<div class="crates">${left.slice(0, 8).map(c => html`<button key=${c.key} onClick=${() => go(c)}><${Chest} tier=${c.tier} size=${88} /><b>${TIERS[c.tier]}</b><small>${c.name}</small></button>`)}</div>${left.length > 8 && html`<p class="soft">還有 ${left.length - 8} 個排在後面。</p>`}` : html`<div class="row"><${Chest} tier=${1} size=${84} dim /><p>打贏一隻就掉一個。這週第 3 隻開始是銀箱，第 5 隻和隊伍魔王是金箱，世界魔王是星光箱。</p></div>`}
    <details><summary>裡面有什麼、機率多少</summary><table class="odds"><thead><tr><th></th>${TIERS.slice(1).map(t => html`<th>${t}</th>`)}</tr></thead><tbody>${TABLE.map(([k, name, ...p]) => html`<tr key=${k}><th>${name}</th>${p.map(n => html`<td class="num">${n ? `${n}%` : '－'}</td>`)}</tr>`)}</tbody></table><p class="soft">裡面是什麼，在你打開的那一刻才決定。大獎是只有寶箱才有的夥伴（冰塊、黑輪）、辦過的松果賞和星座賞的 A、B、C 賞，或商店裡最貴的東西；每 ${SURE} 箱至少一個，現在再開 <b class="num">${until(st)}</b> 箱之內一定有。每一類都不會重複，全部都有了就換成鑽石。</p></details>
    ${now && html`<${Opening} key=${now.c.key} ...${now} g=${g} again=${!pal && left.length > 0 && (() => setTimeout(next, 60))} onClose=${shut} />`}</section>`;
}
