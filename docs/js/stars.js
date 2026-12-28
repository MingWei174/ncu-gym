// 星座神祕賞那一頁：會亮起來的星圖、三十顆星、八件限定、十二宮的進度。規則在 prize.js，星座的資料在 signs.js
import { html, useState } from '../vendor/preact-htm.js';
import { drawDoll, Stage, still } from './doll.js';
import { Count, full, kindOf, last, MOST, podium, Prize, prizeName, useTear } from './event.js';
import { glow, starry } from './fx.js';
import { num } from './log.js';
import { gradeName, gradeOf, mine, pool, STARS, titled } from './prize.js';
import { goodsOf, roleOf } from './rewards.js';
import { drawSign, heaven, litOf, SIGNS } from './signs.js';
import { titleOf } from './titles.js';
import * as T from './town.js';
import { Art, Coin, Limit, Plate, Sheet, Tabs8 } from './ui.js';
import { ITEMS } from './wear.js';

const KIND = { dog: '夥伴', pose: '專屬姿勢', land: '大型建築', bg: '會動的背景' }, kind = id => KIND[goodsOf(id).slot] || '服裝', suit = id => Object.fromEntries(SIGNS[id].gifts.slice(4).filter(g => ITEMS[g].slot !== 'face').map(g => [ITEMS[g].slot, `${g}.0`]));
// 看板：星空裡站著這個月的夥伴，果果和阿鐵穿著這個星座的一整套
export function drawStarBoard(x, w, h, t, ev, g) {
  const s = SIGNS[ev.id]; heaven(x, w, h, t, s.bg, 90); drawSign(x, s.id, w / 2, h * .44, h * .46, t, { color: s.bg[2], width: 1.5 }); glow(x, w / 2, h * .7, 150, s.bg[2], .5);
  x.fillStyle = 'rgba(12,8,40,.45)'; x.beginPath(); x.ellipse(w / 2, h + 14, w * .62, 46, 0, 0, 7); x.fill();
  const wear = suit(s.id); for (const X of [w * .17, w * .85]) podium(x, X, h - 60, h); T.put(x, still({ who: 'me', g, wear, pose: 'cheer' }, { h: h * .6, t, turn: 14 }), w * .17, h - 59); T.put(x, still({ who: 'pet', wear: { dog: 'iron.0', ...wear }, pose: 'yay' }, { h: h * .6, t: t + .8, turn: -20 }), w * .85, h - 59);
  drawDoll(x, { who: 'pet', wear: { dog: `${s.gifts[0]}.0` } }, w / 2, h - 12, h * 1.0, { t, turn: Math.sin(t * .8) * 14 }); for (let i = 0; i < 8; i++) { const k = Math.sin((t * .5 + i * .31) * Math.PI) ** 2; starry(x, w * (.1 + i * .115), 24 + (i * 47) % 90, 8 * k, '#FFFFFF', k); }
}
// 星圖：有幾件就亮幾顆
const Chart = ({ id, lit, w = 400, h = 240, live = true }) => html`<${Art} w=${w} h=${h} live=${live} every=${live ? 50 : 1e9} deps=${[id, lit.join()]} label=${`${SIGNS[id].name}的星圖，亮了 ${lit.length} 顆`} draw=${(x, w, h, t) => { heaven(x, w, h, live ? t : 1, SIGNS[id].bg, w > 200 ? 60 : 14); if (lit.length > 7) glow(x, w / 2, h / 2, w * .5, SIGNS[id].bg[2], .5 + .2 * Math.sin(t * 2)); drawSign(x, id, w / 2, h * .49, Math.min(w * .42, h * .44), live ? t : 1, { on: lit, color: SIGNS[id].bg[2], width: w / 260 }); }} />`;
// 一個星座的八件限定
const Gifts = ({ id, got, g }) => html`<div class="gifts">${SIGNS[id].gifts.map(k => html`<figure key=${k} class=${got.has(k) ? 'on' : ''}><${Prize} id=${k} g=${g} size=${84} /><figcaption>${prizeName(k)}<small>${got.has(k) ? '拿到了' : kind(k)}</small></figcaption></figure>`)}</div>`;
// 集滿的隱藏獎：還沒集滿是一個問號，集滿就看得到自己戴上的樣子
function Hidden({ id, done, st, g }) {
  const t = titleOf(`z${id}`), me = roleOf(st, 'me', g);
  return done ? html`<div class="hidden on"><${Stage} dolls=${[{ ...me, title: t.id }]} h=${250} back=${(x, w, h, s) => heaven(x, w, h, s, SIGNS[id].bg, 60)} label=${`戴上${t.name}的樣子`} /><p><${Plate} t=${t} /></p><p class="soft">隱藏稱號解開了，附 40 顆鑽石。到「成就」的稱號戴上，朋友也看得到這片星圖。</p></div>` : html`<div class="hidden"><b>？</b><p>八顆星全部亮起來，會解開一個隱藏獎。戴在身上，朋友也看得到。</p></div>`;
}
// 我的頁面上，集滿的星座排成一排星章
export const Medals = ({ st }) => { const got = mine(st), full = Object.values(SIGNS).filter(s => litOf(s.id, got).length > 7); return full.length > 0 && html`<div class="medals" role="group" aria-label=${`集滿 ${full.length} 個星座`}>${full.map(s => html`<figure key=${s.id}><${Chart} id=${s.id} lit=${s.gifts.map((_, i) => i)} w=${72} h=${72} /><figcaption>${s.name}</figcaption></figure>`)}</div>`; };
export function StarBox({ st, up, say, rw, g, ev, film, onEnd }) {
  const { t, all, pick, picks, bar, view } = useTear({ st, up, say, rw, g, ev, film }), got = mine(st), lit = litOf(ev.id, got), torn = st.draw[ev.key] || {}, rest = pool(st, ev), cash = ev.rows.slice(5), next = STARS.filter(e => e.from >= ev.to).slice(0, 11), [open, setOpen] = useState(''), pct = n => (t.left ? `${(n / t.left * 100).toFixed(1)}%` : ''), full12 = Object.keys(SIGNS).filter(id => litOf(id, got).length > 7).length, [tab, setTab] = useState('gifts'), tabs = [['gifts', '八件限定', `${lit.length}/8`], ['cash', '其他的獎', `${cash.reduce((n, _, i) => n + rest[i + 5].left.length, 0)} 顆`], ['twelve', '十二宮', `${full12}/12`], ['free', '免費籤', `${t.spare} 張`]];
  return html`<section class="fair stars" style=${`--k1:${ev.bg[1]};--k2:${ev.bg[0]};--k3:${ev.bg[2]}`}><div class="row between"><h2>${titled(ev)}</h2><${Limit} id=${ev.id} /></div><p>${ev.say}。${full(ev.from)} 到 ${full(last(ev.to))}。</p><${Count} key=${ev.key} to=${ev.to} onEnd=${onEnd} />
      <div class="sky2"><${Chart} id=${ev.id} lit=${lit} /><p><b class="num">${lit.length}</b> / 8 顆亮了</p></div>
      <div class="stubs"><p><b class="num">${t.spare}</b><small>張免費籤</small></p><p><b class="num">${t.left}</b><small>顆還沒摘</small></p><p><b class="num"><${Coin} size=${20} />${num(rw.coin)}</b><small>一顆 ${ev.price} 金幣</small></p></div>
      <div class="board night" role="group" aria-label=${`${all} 顆星，最多挑 ${MOST} 顆`}>${Array.from({ length: all }, (_, i) => i + 1).map(n => { const id = torn[n], gr = id && gradeOf(ev, id); return html`<button key=${n} disabled=${!!id} class=${id ? `out g${gr}` : ''} style=${`--d:${(n * 37) % 23 / 10}s`} aria-pressed=${picks.includes(n)} onClick=${() => pick(n)} aria-label=${id ? `${n} 號，${gradeName(gr)}，${prizeName(id)}` : `${n} 號`}><i></i>${id ? html`<b>${gr}</b>` : html`<span class="num">${n}</span>`}</button>`; })}</div>
      ${bar}<p class="soft">三十顆星，八顆是限定${cash[0][2].length > 2 ? '、一顆是這個星座的小隊員' : ''}，每顆都有獎。點一顆自己挑，一次最多 ${MOST} 顆；裡面是什麼，在你按下去的時候才從剩下的獎裡隨機決定。</p></section>
    <${Tabs8} list=${tabs} now=${tab} pick=${setTab} label="這個星座有什麼" />
    ${tab === 'gifts' && html`<section><h2>八件限定</h2><${Gifts} id=${ev.id} got=${got} g=${g} /><${Hidden} id=${ev.id} done=${lit.length > 7} st=${st} g=${g} /></section>`}
    ${tab === 'cash' && html`<section><h2>其他的獎</h2>${cash.map(([gr, , ids], i) => { const n = rest[i + 5].left.length; return html`<div class=${`prize g${gr} ${n ? '' : 'gone'}`} key=${gr}><b>${gr}<small>賞</small></b><div class="pics">${[...new Set(ids)].map(id => html`<figure key=${id}><${Prize} id=${id} g=${g} size=${kindOf(id) ? 82 : 58} /><figcaption>${prizeName(id)}${kindOf(id) && html`<small>${kindOf(id)}</small>`}</figcaption></figure>`)}</div><p class="num"><b>${n}</b>/${ids.length}<small>${pct(n)}</small></p></div>`; })}
      <p class="soft">每一件限定，下一顆抽中的機率現在是 ${pct(1) || '0%'}。已經有的又抽到，會換成鑽石。星光寶箱到「魔王」那一頁打開。</p></section>`}
    ${tab === 'twelve' && html`<section><h2>十二宮 <small class="num">${full12}/12</small></h2><p class="soft">一個月換一個星座，每年輪一圈。今年沒集滿的，明年同一個星座回來時可以接著集。十二個都集滿，會拿到最高級的稱號和背景。</p>
      <div class="wheel12">${Object.values(SIGNS).map(s => { const l = litOf(s.id, got); return html`<button key=${s.id} class=${`${l.length > 7 ? 'on' : ''} ${s.id === ev.id ? 'now' : ''}`} onClick=${() => setOpen(s.id)}><${Chart} id=${s.id} lit=${l} w=${110} h=${92} live=${false} /><b>${s.name}</b><small class="num">${l.length > 7 ? '集滿了' : `${l.length}/8`}</small></button>`; })}</div></section>`}
    ${tab === 'free' && html`<section><h2>免費籤怎麼來</h2>${t.from.map(([k, n]) => html`<div class="quest done" style="grid-template-columns:1fr auto"><span>${k}</span><b class="num">+${n}</b></div>`)}<p>一共 ${t.free} 張，用了 ${t.used} 張${t.paid ? `，其中 ${t.paid} 張用金幣` : ''}。</p><p class="soft">跟松果賞分開算，同一次訓練兩邊都拿得到。只算這個月的紀錄，不能用真的錢買。</p></section>`}
    ${open && html`<${Sheet} title=${`${SIGNS[open].name}神祕賞`} onClose=${() => setOpen('')}><${Chart} id=${open} lit=${litOf(open, got)} /><p>${SIGNS[open].say}。${open === ev.id ? '就是現在這一箱。' : (e => `下一次是 ${full(e.from)} 到 ${full(last(e.to))}。`)(next.find(e => e.id === open))}</p><${Gifts} id=${open} got=${got} g=${g} />${litOf(open, got).length > 7 && html`<${Hidden} id=${open} done st=${st} g=${g} />`}<//>`}${view}`;
}
