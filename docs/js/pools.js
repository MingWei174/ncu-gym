// 石破花開的畫面：上面切換兩池，中間是隱藏賞的展示台，下面是抽的地方、機率、八級的房子、獎品、十二個月。規則在 duet.js，走路的動畫在 stroll.js
import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import { scene } from './airs.js';
import * as C from './core.js';
import { drawDoll, still } from './doll.js';
import { CAP, COMMON, copies, GIFT, leftDays, levelOf, MOST, nowPool, poolAt, PRICE, pull, SIDES, STEPS, tierOf, TIERS, tries } from './duet.js';
import { burst, Count, isCash, kindOf, Prize, prizeName, wide } from './event.js';
import { gem } from './facet.js';
import { petal, posy } from './flora.js';
import { fr, glow, hump, rgba, rnd, starry, TAU } from './fx.js';
import { num } from './log.js';
import { BLOOMS, STONES, two } from './moons.js';
import { mine } from './prize.js';
import { goodsOf, rewards, seat } from './rewards.js';
import { darkbolt } from './rites.js';
import { sfx } from './sound.js';
import { calm } from './ticket.js';
import { titleOf } from './titles.js';
import * as T from './town.js';
import { Art, Coin, Icon, Sheet, vibrate } from './ui.js';

const { sin, cos, PI, min, max, abs, floor } = Math, NAMES = '一二三四五六七八九十'.split('').concat('十一', '十二'), LONG = 7.2, HOLD = { onyx: [.34, .5], petal: [.44, .84] };   // 專屬姿勢演一次幾秒；出力和完成的那一刻在哪裡
const hero = (p, pose) => ({ who: 'pet', wear: { dog: `${p.hide[0]}.0` }, pose: pose ? p.hide[1].slice(1) : p.stand.slice(1) });
const hexa = (x, X, Y, r, q = PI / 6) => { x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(X + cos(q + i * PI / 3) * r, Y + sin(q + i * PI / 3) * r); x.closePath(); };

// ---------- 看板：一道斜線切成兩邊，左邊石頭、右邊花 ----------
function drawDuet(x, w, h, t) {
  const m = new Date().getMonth(), a = nowPool('onyx'), b = nowPool('petal'), cut = y => w * .54 - (y / h - .5) * w * .2 + 3 * sin(y * .09 + t * 2);
  for (const [side, on, d, X, turn] of [['onyx', 0, a, w * .26, 14], ['petal', 1, b, w * .77, -14]]) { x.save(); x.beginPath(); x.moveTo(on ? w : 0, 0); for (let i = 0; i <= 14; i++) x.lineTo(cut(h * i / 14), h * i / 14); x.lineTo(on ? w : 0, h); x.closePath(); x.clip(); x.translate(on ? w * .3 : -w * .2, 0); scene(x, side, m, w * .9, h, t); x.translate(on ? -w * .3 : w * .2, 0); if (on) for (let i = 0; i < 9; i++) posy(x, d.list[m].f, w * (.5 + i * .064), h - 6 + 5 * sin(i * 2), 20, t + i); else { x.strokeStyle = rgba(d.list[m].glow, .8); x.lineWidth = 2.4; x.beginPath(); x.ellipse(X, h - 15, 84, 15, 0, 0, 7); x.stroke(); } T.put(x, still(hero(d), { h: h * 1.02, t, turn }), X, h - 12); x.restore(); }
  x.save(); x.lineJoin = 'round'; for (const [k, s] of [[9, 'rgba(120,200,255,.35)'], [3.4, '#FFFFFF']]) { x.strokeStyle = s; x.lineWidth = k; x.beginPath(); for (let y = -4; y <= h + 4; y += h / 14) x.lineTo(cut(y), y); x.stroke(); } x.restore(); for (let i = 0; i < 10; i++) { const k = fr(t * .2 + i / 10), y = h * k; i % 2 ? petal(x, BLOOMS[m].f, cut(y) + 16 + 24 * sin(t + i), y, 7, t * 2 + i, hump(k)) : gem(x, m, cut(y) - 18 - 22 * abs(sin(t + i)), h - y, 6, t + i, hump(k)); }
}
export const DuetCap = () => html`<${Art} w=${460} h=${250} live every=${40} label="石破花開的看板：左邊是石曜辰，右邊是花令月" draw=${drawDuet} />`;

// ---------- 上面的切換：選到的那一邊會張開 ----------
const Door = ({ p, on, free, onClick }) => html`<button role="tab" aria-selected=${on} class=${`door ${p.side}`} onClick=${onClick}><${Art} w=${230} h=${104} live=${on} every=${on ? 60 : 1e9} deps=${[p.key, on]} draw=${(x, w, h, t) => { scene(x, p.side, p.m, w, h, on ? t : 3, .5, .4); const g = x.createLinearGradient(0, h * .2, 0, h); g.addColorStop(0, rgba(p.side === 'onyx' ? '#0A0618' : '#FFFFFF', 0)); g.addColorStop(1, rgba(p.side === 'onyx' ? '#0A0618' : '#FFF4F8', .86)); x.fillStyle = g; x.fillRect(0, 0, w, h); }} /><span><b>${p.name}</b><small>${p.kind}</small></span>${free > 0 && html`<i class="num">免費 ${free}</i>`}</button>`;

// ---------- 隱藏賞的展示台：左右拖著轉，按一下看專屬姿勢 ----------
function Pedestal({ p, own }) {
  const [show, setShow] = useState(false), s = useRef({ turn: 0, v: 0, x: null, t0: 0 }).current, name = p.list[p.m].name; useEffect(() => { setShow(false); s.turn = 0; }, [p.key]);
  const play = () => { s.t0 = 0; s.turn = 0; setShow(v => !v); if (!show) sfx(p.side === 'onyx' ? 'rite1' : 'rite2'); };
  const down = e => { s.x = e.clientX; s.v = 0; const move = q => { s.v = (q.clientX - s.x) * .7; s.turn += s.v; s.x = q.clientX; }, end = () => { s.x = null; for (const k of ['pointermove', 'pointerup', 'pointercancel']) removeEventListener(k, k === 'pointermove' ? move : end); }; addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end); };
  const draw = (x, w, h, t) => {
    s.t0 ||= t; if (s.x == null) { s.turn += s.v; s.v *= .93; } const onyx = p.side === 'onyx', q = (t - s.t0) / LONG, k = show ? fr(q) : 0, hit = show && onyx && k > HOLD.onyx[1] && k < HOLD.onyx[1] + .07, X = w / 2 + (hit ? (rnd(floor(t * 40)) - .5) * 16 : 0), Y = h - 58 + (hit ? (rnd(floor(t * 40) + 9) - .5) * 12 : 0), S = p.list[p.m];
    if (show && q >= 2) { setTimeout(() => setShow(false), 0); s.t0 = t; }
    scene(x, p.side, p.m, w, h, t, .5, .3); if (onyx) { const v = x.createRadialGradient(X, h * .5, 60, X, h * .5, w * .72); v.addColorStop(0, 'rgba(8,4,24,0)'); v.addColorStop(1, 'rgba(8,4,24,.72)'); x.fillStyle = v; x.fillRect(0, 0, w, h); }
    else { glow(x, X, h * .5, 230, '#FFFFFF', .55); for (let i = 0; i < 11; i++) posy(x, S.f, w * (i + .5) / 11, h - 26 + 7 * sin(i * 2.3), 26 + 5 * rnd(i), t + i); }
    // 台子：石頭那邊是會轉的法陣，花那邊是一塊白色的圓台
    if (onyx) { x.save(); x.translate(X, Y + 4); x.scale(1, .24); for (const [r, a, c] of [[146, 3.4, S.glow], [128, 1.6, '#FFFFFF'], [94, 2.4, S.c[3]]]) { x.strokeStyle = c; x.lineWidth = a; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.rotate(t * .4); x.strokeStyle = rgba(S.glow, .8); x.lineWidth = 2; for (let j = 0; j < 3; j++) { x.beginPath(); for (let i = 0; i < 5; i++) x.lineTo(cos(i * PI / 2 + j * PI / 6) * 128, sin(i * PI / 2 + j * PI / 6) * 128); x.stroke(); } x.restore(); }
    else { const g = x.createLinearGradient(X - 120, 0, X + 120, 0); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, S.c[2]); x.fillStyle = g; x.beginPath(); x.ellipse(X, Y + 14, 124, 25, 0, 0, PI); x.lineTo(X - 124, Y + 4); x.lineTo(X + 124, Y + 4); x.fill(); x.fillStyle = '#FFFDFE'; x.beginPath(); x.ellipse(X, Y + 4, 124, 25, 0, 0, 7); x.fill(); x.strokeStyle = S.c[1] === '#FFFFFF' ? S.c[3] : S.c[1]; x.lineWidth = 2.4; x.beginPath(); x.ellipse(X, Y + 4, 112, 21, 0, 0, 7); x.stroke(); }
    drawDoll(x, hero(p, show), X, Y + 6, h * (show ? .8 : .92), { t: show ? k * LONG : t, turn: s.turn, blink: !show && t % 3.4 < .13 ? 1 : 0 });
    for (let i = 0; i < 14; i++) { const u = fr(t * (.07 + rnd(i) * .06) + rnd(i + 4)); onyx ? gem(x, i % 3 ? p.m : i % 12, rnd(i + 8) * w, h * (1 - u) + 10, 4 + rnd(i) * 4, t + i, hump(u) * .9) : petal(x, S.f, rnd(i + 8) * w + 20 * sin(t + i), h * u, 7 + 3 * rnd(i), t * 1.4 + i, hump(u)); }
    if (onyx && !show) { const e = fr(t / 2.6), n = floor(t / 2.6); if (e < .1) darkbolt(x, rnd(n) * w, 0, rnd(n + 3) * w, h * .6, 2.2, S.glow, n * 7, 1 - e / .1, 2); }
  };
  return html`<div class=${`dais ${p.side}`}><div onPointerDown=${down}><${Art} w=${460} h=${430} live every=${32} deps=${[p.key, show]} label=${`${p.hero}，${p.theme}`} draw=${draw} /></div><p class="tag"><b>隱藏賞</b><span class="num">0.5%</span></p>${own.length > 0 && html`<em>${own.length > 1 ? '人物和姿勢都有了' : own[0] === p.hide[0] ? '人物有了' : '姿勢有了'}</em>`}</div><div class="row between"><div class="name8"><b>${p.hero}</b><small>${NAMES[p.m]}月・${p.theme}</small></div><button class="btn see" aria-pressed=${show} onClick=${play}>${show ? '收起來' : html`<${Icon} n="play" size=${18} />專屬姿勢預覽`}</button></div><p class="soft">${name}的隱藏賞有兩個，人物「${p.hero}」和專屬姿勢「${p.pose}」。先抽到的一定是人物，第二次才是姿勢。</p>`;
}

// ---------- 抽的按鈕：六角形的能量核心、綁著緞帶的信封 ----------
const core = (x, X, Y, r, m, t, on) => { const { c, glow: g } = STONES[m], b = .5 + .5 * sin(t * 2.4); glow(x, X, Y, r * 1.7, g, on ? .5 + .2 * b : .2); for (const [k, s] of [[1, '#0E0A22'], [.94, '#3A3260'], [.84, '#171130']]) { hexa(x, X, Y, r * k); x.fillStyle = s; x.fill(); } hexa(x, X, Y, r * .89); x.strokeStyle = c[3]; x.lineWidth = r * .035; x.stroke(); x.save(); x.translate(X, Y); x.rotate(t * (on ? .5 : .1)); for (let i = 0; i < 6; i++) { x.rotate(PI / 3); x.fillStyle = i % 2 ? '#F0C25A' : c[3]; x.beginPath(); x.moveTo(r * .74, 0); x.lineTo(r * .63, r * .07); x.lineTo(r * .63, -r * .07); x.fill(); } x.strokeStyle = rgba(g, .8); x.lineWidth = r * .02; x.beginPath(); x.arc(0, 0, r * .6, 0, 7); x.stroke(); x.restore(); gem(x, m, X, Y, r * (.42 + .02 * b), .08 * sin(t)); if (on) { const e = fr(t * .9), n = floor(t * .9); if (e < .2) for (let i = 0; i < 2; i++) { const q = rnd(n + i) * TAU; darkbolt(x, X + cos(q) * r * .4, Y + sin(q) * r * .4, X + cos(q) * r * .92, Y + sin(q) * r * .92, r * .03, g, n * 5 + i, 1 - e / .2, 1); } } };
const envelope = (x, X, Y, s, m, t, on, q = 0) => { const { c, f } = BLOOMS[m], main = c[1] === '#FFFFFF' ? c[3] : c[1], w = s, h = s * .68; x.save(); x.translate(X, Y + (on ? 1.6 * sin(t * 2) : 0)); x.rotate(q); x.fillStyle = 'rgba(120,60,100,.2)'; x.beginPath(); x.roundRect(-w + 3, -h + 7, w * 2, h * 2, s * .1); x.fill(); const g = x.createLinearGradient(-w, -h, w, h); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, c[2]); x.fillStyle = g; x.strokeStyle = '#E3C48A'; x.lineWidth = s * .03; x.beginPath(); x.roundRect(-w, -h, w * 2, h * 2, s * .1); x.fill(); x.stroke(); x.beginPath(); x.moveTo(-w, -h + s * .08); x.lineTo(0, h * .22); x.lineTo(w, -h + s * .08); x.stroke(); for (const [a, b, W, H] of [[-s * .09, -h, s * .18, h * 2], [-w, -s * .01, w * 2, s * .17]]) { x.fillStyle = main; x.fillRect(a, b, W, H); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(a, b, W > H ? W : W * .3, W > H ? H * .3 : H); } x.fillStyle = main; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(0, s * .07); x.bezierCurveTo(k * s * .2, -s * .34, k * s * .62, -s * .3, k * s * .46, s * .02); x.bezierCurveTo(k * s * .4, s * .16, k * s * .2, s * .12, 0, s * .07); x.fill(); } posy(x, f, 0, s * .06, s * .27 * (1 + (on ? .04 * sin(t * 3) : 0)), t); x.restore(); };
const PullArt = ({ p, n, on }) => html`<${Art} w=${200} h=${150} live=${on} every=${on ? 40 : 1e9} deps=${[p.key, n, on]} draw=${(x, w, h, t) => {
  const X = w / 2, Y = h / 2 + 2, m = p.m;
  if (p.side === 'onyx') { if (n > 1) { for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + t * .16, a = X + cos(q) * 74, b = Y + sin(q) * 52; hexa(x, a, b, 17); x.fillStyle = '#171130'; x.fill(); x.strokeStyle = STONES[m].c[3]; x.lineWidth = 1.6; x.stroke(); gem(x, m, a, b, 9, t + i); } core(x, X, Y, 45, m, t, on); } else core(x, X, Y, 62, m, t, on); return; }
  if (n > 1) for (const [a, b, q] of [[-34, -8, -.34], [34, -8, .34], [-18, -15, -.16], [18, -15, .16]]) envelope(x, X + a, Y + b, 50, m, t, 0, q); envelope(x, X, Y + (n > 1 ? 8 : 0), n > 1 ? 56 : 70, m, t, on); for (let i = 0; i < 6; i++) { const k = fr(t * .2 + i / 6); petal(x, BLOOMS[m].f, w * rnd(i + 3) + 8 * sin(t + i), h * k, 5.4, t * 2 + i, on ? hump(k) : 0); }
}} />`;

// ---------- 開獎：十張一起翻開 ----------
const TONE = { S: ['#FFFFFF', '#B08CFF'], H: ['#FFE27A', '#FF7A3C'], R: ['#E6B4FF', '#8A3BE0'], N: ['#D9E6FF', '#7F9AC8'] }, RANK4 = { N: 0, R: 1, H: 2, S: 3 };
function Haul({ p, list, g, note, again, more, onClose }) {
  const ref = useRef(), [on, setOn] = useState(false), t0 = useRef(0), best = max(...list.map(r => RANK4[r.tier])), tone = TONE['NRHS'[best]], one = list.length === 1;
  useEffect(() => { ref.current.showModal(); const k = setTimeout(() => { setOn(true); sfx(`get${best}`); vibrate(best > 1 ? [40, 60, 40, 60, 200] : best ? [30, 50, 90] : 25); }, calm() ? 0 : 620); return () => clearTimeout(k); }, []);
  return html`<dialog ref=${ref} class=${`peel haul ${p.side} ${on ? 'open' : ''}`} style=${`--a:${tone[0]};--b:${tone[1]}`} onClose=${onClose} aria-label=${`抽到 ${list.length} 個`}><div>
    <${Art} key=${on} ...${wide()} live every=${40} deps=${[on]} draw=${(x, w, h, t) => { t0.current ||= t; x.save(); x.globalAlpha = .34; scene(x, p.side, p.m, w, h, t); x.restore(); if (on) burst(x, w, h, t - t0.current, t, tone[0], tone[1], best); }} />
    <h2>${p.name}</h2>
    <div class=${`cards ${one ? 'solo' : ''}`}>${list.map((r, i) => html`<div key=${r.no} class=${`flip t${r.tier}`} style=${`--i:${i}`}><div><span class="rear" aria-hidden="true"><${Art} w=${100} h=${130} every=${1e9} draw=${(x, w, h) => { if (p.side === 'onyx') core(x, w / 2, h / 2, 40, p.m, 1, 0); else envelope(x, w / 2, h / 2, 40, p.m, 1, 0); }} /></span><span class="front" aria-hidden=${!on}><small>${TIERS.find(q => q[0] === r.tier)[1]}</small><${Prize} id=${r.id} g=${g} size=${one ? 190 : 78} live=${on && r.tier !== 'N'} lv=${r.lv} /><b>${prizeName(r.id)}</b></span></div></div>`)}</div>
    <div class=${`after ${on ? 'on' : ''}`} inert=${!on}><p><b>${note}</b></p><div class="row"><button class="btn alt" onClick=${() => ref.current.close()}>收下</button>${again && html`<button class="btn" onClick=${() => { ref.current.close(); again(); }}>${more}</button>`}</div></div></div></dialog>`;
}

export function Duet({ st, up, say, rw, g, film, onEnd }) {
  const [side, setSide] = useState('onyx'), [see, setSee] = useState(null), [now, setNow] = useState(null), [busy, setBusy] = useState(false), [pick, setPick] = useState(''), live = nowPool(side), p = see == null || see === live.m ? live : poolAt(side, live.y + (see < live.m ? 1 : 0), see), open = p.key === live.key, had = mine(st), k = tries(st, live.key), ref = useRef(st); ref.current = st;
  const have = copies(st, side), lv = levelOf(have), next = STEPS[lv], own = p.hide.filter(id => had.has(id)), S = p.list[p.m], cost = n => max(0, n - k.spare) * PRICE;
  const go = n => {
    const s = ref.current, t = tries(s, live.key), sum = max(0, n - t.spare) * PRICE, coin = rewards(s).coin; if (!t.left) return say('這個月的 100 抽用完了，下個月見'); n = min(n, t.left);
    if (sum > coin) return say(`免費抽有 ${t.spare} 次，另外 ${n - t.spare} 次要 ${num(sum)} 金幣，還差 ${num(sum - coin)}`); if (sum && !confirm(`${t.spare ? `免費 ${t.spare} 次，另外 ${n - t.spare} 次` : '免費抽用完了，'}用 ${num(sum)} 金幣，好嗎？`)) return;
    // 十個結果先全部決定、存好，再播裡面最好的那一段
    const x = { ...s, draw: { ...s.draw, [live.key]: { ...s.draw[live.key] } } }, got = mine(s), was = levelOf(copies(s, side)), list = []; for (let i = 0; i < n; i++) { const r = pull(x, live, got); if (!r) break; got.add(r.id); if (r.id === live.hide[0]) got.add(live.stand); if (r.id === live.house) r.lv = levelOf(copies(x, side)); list.push(r); }
    up(z => { for (const r of list) { (z.draw[live.key] ||= {})[r.no] = r.id; if (goodsOf(r.id)?.slot === 'land') seat(z, r.id); } });
    const best = list.reduce((a, b) => (RANK4[b.tier] > RANK4[a.tier] ? b : a)), step = { N: 0, R: 1, H: 1, S: 2 }[best.tier], up8 = levelOf(copies(x, side)), sums = q => list.reduce((a, r) => a + (r.id[0] === q && isCash(r.id) ? +r.id.slice(1) : 0), 0), things = list.filter(r => !isCash(r.id) && r.id !== live.house).length;
    const note = [things && `${things} 件新東西`, up8 > was && `${live.home}升到 ${up8} 級`, sums('c') && `金幣 +${num(sums('c'))}`, sums('g') && `鑽石 +${sums('g')}`, sums('k') && `代幣 +${sums('k')}`, sums('s') && `彩虹種子 +${sums('s')}`, sums('x') && `星光寶箱 +${sums('x') / 4}`].filter(Boolean).join('、') || '都收好了';
    setBusy(true); film(`${side === 'onyx' ? 'gem' : 'bud'}${step}`, { m: live.m, id: best.id }, () => { setBusy(false); setNow({ list, note, n, up: up8 > was && up8 }); });
  };
  const shut = () => { const u = now?.up; setNow(null); if (u) film('home', { part: live.house, lv: u }); }, redo = now && k.left > 0 && (k.spare > 0 || rw.coin >= PRICE), price = n => (cost(n) ? html`${k.spare > 0 ? `${k.spare} 次免費＋` : ''}<${Coin} size=${14} />${num(cost(n))}` : `免費抽，還有 ${k.spare} 次`), ten = min(MOST, k.left);
  const cell = id => { const on = had.has(id); return html`<button key=${id} class=${on ? 'on' : ''} onClick=${() => setPick(id)}><${Prize} id=${id} g=${g} size=${82} /><b>${prizeName(id)}</b><small>${on ? '有了' : kindOf(id)}</small></button>`; };
  const ink = side === 'onyx' ? [S.c[3], S.c[2], S.c[0]] : [S.c[1] === '#FFFFFF' ? S.c[3] : S.c[1], S.c[0], S.c[2]];
  return html`<div class=${`duet ${side}`} aria-busy=${busy} style=${`--hi:${ink[0]};--mid:${ink[1]};--lo:${ink[2]};--pale:${S.c[4]}`}>
    <div class="doors" role="tablist" aria-label="哪一池">${Object.keys(SIDES).map(s => { const d = nowPool(s); return html`<${Door} key=${s} p=${see == null ? d : poolAt(s, 2027, see)} on=${s === side} free=${tries(st, d.key).spare} onClick=${() => { if (s !== side) sfx(s === 'onyx' ? 'king' : 'fairy'); setSide(s); }} />`; })}</div>
    <section class="hall"><div class="row between"><h2>${p.theme}</h2><b class="num">${p.m + 1} 月・${S.name}</b></div><p>${S.say}${side === 'petal' ? `花語是${S.word}。` : ''}</p><${Pedestal} key=${p.key} p=${p} own=${own} />
      ${open ? html`<div class="left8"><p><span>本月剩餘抽數</span><b class="num">${k.left}<small>/${CAP}</small></b></p><i><u style=${`width:${k.left}%`}></u></i></div>
      <div class="pulls"><button disabled=${!k.left} onClick=${() => go(1)}><${PullArt} p=${p} n=${1} on=${k.left > 0} /><b>抽 1 次</b><small>${k.left ? price(1) : '用完了'}</small></button><button disabled=${ten < 2} onClick=${() => go(ten)}><${PullArt} p=${p} n=${10} on=${ten > 1} /><b>抽 ${max(2, ten)} 次</b><small>${ten > 1 ? price(ten) : '用完了'}</small></button></div>
      <p class="soft">有 <${Coin} size=${14} /> ${num(rw.coin)}。結果在你按下去的時候就決定好了，再播裡面最好的那一段動畫；想直接看結果，按右上角跳過。</p><${Count} key=${p.key} to=${p.to} onEnd=${onEnd} />`
      : html`<p class="wait8"><b>${p.m + 1} 月才開</b><small>${C.ymd(new Date(p.from + 'T12:00')).replaceAll('-', '/')} 開始，每年同一個月都會回來</small></p><button class="btn alt" onClick=${() => setSee(null)}>回到這個月</button>`}</section>
    <section><h2>機率</h2><div class="odds8">${TIERS.map(([q, name, n]) => html`<p key=${q} class=${`t${q}`}><b class="num">${n / 10}%</b><span>${name}</span><small>${{ S: '人物、專屬姿勢', H: `${p.home}，八級`, R: `這個月的 ${p.rare.length} 樣`, N: '金幣、鑽石、代幣' }[q]}</small></p>`)}</div><p>每一抽的機率都一樣，沒有保底。抽滿 100 次，至少遇到一次隱藏賞的機會大約 39%，所以抽不到是正常的，明年這個月還會再來。</p><p class="soft">稀有賞只會給你還沒有的。那個月的全部收齊以後換成 2 顆鑽石；特別賞滿 8 級換 4 顆，隱藏賞兩個都有換 25 顆。</p></section>
    <section class="tower"><div class="row between"><h2>${p.home}</h2><b class="num">${lv ? `Lv.${lv}` : '還沒有'}</b></div><div class="now8"><${Prize} id=${p.house} g=${g} size=${190} live lv=${max(1, lv)} /><p><b>${next ? (have ? `再 ${next - have} 份，升到 ${lv + 1} 級` : '抽到第一份就蓋起來') : '八級，蓋到頂了'}</b><small>一共抽到 ${have} 份。不管哪個月抽到的都算在同一棟，不用自己合成。</small></p></div><ol class="steps8">${STEPS.map((n, i) => html`<li key=${n} class=${lv > i ? 'on' : ''}><${Prize} id=${p.house} g=${g} size=${66} lv=${i + 1} /><b class="num">Lv.${i + 1}</b><small class="num">${n} 份</small></li>`)}</ol><p class="soft">機率 3%，沒有保底。每個月抽滿 100 次，平均會拿到 3 份，大約七個月蓋到頂。</p></section>
    <section><h2>${p.m + 1} 月的稀有賞 <small class="num">${p.rare.filter(id => had.has(id)).length}/${p.rare.length}</small></h2><div class="wares">${p.rare.map(cell)}</div></section>
    <section><h2>普通賞</h2><div class="cash8">${COMMON.map(([id, w]) => html`<figure key=${id}><${Prize} id=${id} g=${g} size=${52} /><figcaption>${prizeName(id)}<small class="num">${w / 10}%</small></figcaption></figure>`)}</div></section>
    <section><h2>十二個月</h2><p class="soft">每年同一個月都會復刻，沒抽到的明年還在。點一下先看那個月有什麼。</p><div class="moons">${p.list.map((q, m) => { const d = poolAt(side, 2027, m), n = [...d.hide, ...d.rare].filter(id => had.has(id)).length; return html`<button key=${m} aria-pressed=${m === p.m} class=${m === live.m ? 'now' : ''} onClick=${() => { setSee(m); setTimeout(() => document.querySelector('.doors')?.scrollIntoView(), 30); }}><${Art} w=${64} h=${60} every=${1e9} deps=${[side]} draw=${(x, w, h) => (side === 'onyx' ? gem(x, m, w / 2, h / 2, 23) : posy(x, q.f, w / 2, h / 2, 25))} /><b>${m + 1} 月</b><small>${q.name}</small><small class="num">${n}/16</small></button>`; })}</div></section>
    <section><h2>免費抽怎麼來</h2><div>${k.from.map(([t, n]) => html`<div class="quest done" style="grid-template-columns:1fr auto" key=${t}><span>${t}</span><b class="num">+${n}</b></div>`)}</div><p>兩池分開算，這一池這個月有 ${k.free} 次，用了 ${min(k.used, k.free)} 次${k.paid ? `，另外 ${k.paid} 次用金幣` : ''}。</p><p class="soft">有練的那一天，兩池各送 1 次。先用金幣抽的，之後練出新的免費抽，金幣會自己退回來。這裡不能用真的錢買。還有 ${leftDays(live)} 天換下一個月。</p></section>
    ${pick && html`<${Sheet} title=${prizeName(pick)} onClose=${() => setPick('')}><div class="peek8"><${Prize} id=${pick} g=${g} size=${250} live /><p><b>${kindOf(pick)}</b></p><p>${goodsOf(pick)?.note || titleOf(pick)?.how || `石破花開${p.name} ${p.m + 1} 月的稀有賞。`}</p><p class="soft">${had.has(pick) ? '已經有了。' : `${p.name}的稀有賞，機率 16.5%，從還沒有的裡面隨機一樣。`}</p></div><//>`}
    ${now && html`<${Haul} key=${now.list.map(r => r.no).join()} p=${live} list=${now.list} note=${now.note} g=${g} again=${redo && !now.up && (() => setTimeout(() => go(min(now.n, k.left)), 60))} more=${`再抽 ${min(now.n, max(1, k.left))} 次`} onClose=${shut} />`}</div>`;
}
