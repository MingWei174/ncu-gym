// 三個比較大的頁面：圖表、成就和稱號、跟阿鐵聊天
import { html, useEffect, useMemo, useRef, useState } from '../vendor/preact-htm.js';
import { answer, ASK, guide, readTour, study, todayFacts, WHERE } from './coach.js';
import { RECAPTCHA } from './config.js';
import { drawCap } from './caps.js';
import * as C from './core.js';
import { MUSCLES } from './data.js';
import { DailyCard } from './daily.js';
import { drawDoll, Face, still } from './doll.js';
import { ready } from './figure.js';
import { num, Pager, Switch } from './log.js';
import { Goal, Sight } from './map.js';
import { aura } from './fx.js';
import { inRegion, MARKS } from './rewards.js';
import { Roles } from './shop.js';
import * as S from './social.js';
import { chart, KIND } from './stats.js';
import * as T from './town.js';
import { GEM7, SINS, STEP, VOWS } from './seven.js';
import { RANK, titleOf } from './titles.js';
import { Art, Bars, DEAF, Gem, Icon, listen, Money, Plate, SetBars, Sheet, speak, Trend, useView, vibrate, Views, Voice } from './ui.js';
import { Recap } from './recap.js';
import { sfx } from './sound.js';
import { drawOath } from './wings.js';
import { breed, cry, ITEMS } from './wear.js';

// ---------- 圖表 ----------
export function Charts({ st, go, aim }) {
  const view = ['part', 'shape', 'table'].includes(aim) ? aim : 'bars';
  const [kind, setKind] = useState('month'), [back, setBack] = useState(0), c = useMemo(() => chart(st, kind, back), [st, kind, back]), { sum, old } = c, open = k => { setKind(k); setBack(0); };
  const less = (a, b, unit) => (!old || (!old.sets && !old.ate) ? '' : a === b ? `跟${kind === 'month' ? '上個月' : '前一年'}一樣` : `比${kind === 'month' ? '上個月' : '前一年'}${a > b ? '多' : '少'} ${num(Math.abs(a - b))} ${unit}`);
  const tile = (n, unit, name, note) => html`<div class="stat"><small>${name}</small><p><b class="num">${n}</b> ${unit}</p>${note && html`<small>${note}</small>`}</div>`, body = C.bodyLines(st, i => { const t = +new Date(i.date + 'T12:00'); return t >= c.from && t < c.end; });
  return html`<${Switch} now=${view} go=${go} /><section><div class="chips">${Object.entries(KIND).map(([k, t]) => html`<button class="chip" aria-pressed=${k === kind} onClick=${() => open(k)}>${t}</button>`)}</div>
      <${Pager} title=${c.title} more=${c.more && kind !== 'all'} back=${back} onMove=${setBack} />
      ${view === 'bars' && html`<div class="stats">${tile(num(sum.days), '天', '練了', less(sum.days, old?.days, '天'))}${tile(num(sum.sets), '組', '做了', less(sum.sets, old?.sets, '組'))}${tile(sum.vol >= 1e4 ? num(Math.round(sum.vol / 100) / 10) : num(sum.vol), sum.vol >= 1e4 ? '公噸' : '公斤', '搬了')}${tile(num(sum.hit), '天', '蛋白質吃夠', sum.p != null ? `有記的日子平均 ${sum.p} g` : '')}</div>`}
      ${!sum.sets && !sum.ate && html`<p class="soft">這段時間還沒有紀錄。</p>`}</section>
    ${view === 'bars' && html`<section><${Bars} key=${`s${kind}${back}`} name="組數" unit="組" rows=${c.bars.map(b => ({ label: b.label, name: b.name, v: b.sets }))} /></section>
    <section><${Bars} key=${`v${kind}${back}`} name="總重量" unit="公斤" rows=${c.bars.map(b => ({ label: b.label, name: b.name, v: b.vol }))} /><p class="soft">重量 × 次數，全部加起來。</p></section>
    <section><${Bars} key=${`p${kind}${back}`} name=${kind === 'month' ? '每天的蛋白質' : '平均一天的蛋白質'} unit="g" goal=${c.goal} color="var(--amber)" rows=${c.bars.map(b => ({ label: b.label, name: b.name, v: b.p }))} />${!c.goal && html`<p class="soft">登錄 InBody 之後，這裡會多一條目標線。</p>`}${sum.k != null && html`<p class="soft">有記熱量的日子，平均 ${num(sum.k)} 大卡。</p>`}</section>`}
    ${view === 'part' && html`<section><h2>練了哪些部位</h2><${SetBars} rows=${Object.keys(MUSCLES).filter(m => m !== 'cardio').map(m => ({ name: MUSCLES[m], n: Math.round(sum.part[m] / c.weeks * 10) / 10 }))} label="平均每週組數" /><p class="soft">平均一週幾組。</p></section>`}
    ${view === 'shape' && html`<section><h2>體態變化</h2>${!body.length && html`<p>這段時間沒有登錄 InBody 或圍度。</p>`}${body.map(x => html`<${Trend} key=${x.k + kind + back} name=${x.name} unit=${x.unit} points=${x.points} />`)}</section>`}
    <section>${view === 'table' && html`<table><tr><th></th><th>天</th><th>組</th><th>公斤</th><th>蛋白質</th></tr>${c.bars.filter(b => b.sets || b.ate).map(b => html`<tr class="num"><th scope="row">${b.name}</th><td>${b.days}</td><td>${b.sets}</td><td>${num(b.vol)}</td><td>${b.p != null ? `${b.p} g` : ''}</td></tr>`)}</table>`}
      <p class="soft">紀錄會一直留著，不會自動刪除。${st.cloud === true && st.online ? '也存在你的帳號裡。' : html`現在只存在這台，<button class="link" onClick=${() => go('more', 'backup')}>存到帳號</button>就不怕換手機。`}</p></section>`;
}

// ---------- 成就 ----------
const LORE = ['cares', 'posts', 'excus', 'broke', 'bento', 'ninet', 'labra', 'stayi', 'polls', 'volun', 'recei', 'black', 'trips'];   // 中大的梗，其他的在隱藏成就
export function Feats({ st, up, rw, go, say, look, aim, open, film }) {
  const [tab, setTab] = useView(aim, 'feat', 'seven', 'title', 'recap');
  const secret = rw.feats.filter(f => f.hint), stops = rw.feats.filter(f => f.name.startsWith('環島')), sets = rw.feats.filter(f => f.region), ncu = inRegion('中大'), mine = rw.feats.filter(f => ncu.includes(f.id)), far = rw.feats.filter(f => f.mark && !f.hint && !mine.includes(f) && !stops.includes(f)), rest = rw.feats.filter(f => !f.mark && !f.hint && !f.region && !LORE.includes(f.id) && !(f.id in rw.f.seven.lv)), { next } = rw, ref = useRef();
  useEffect(() => { ref.current?.querySelector('.now')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, []);
  const row = f => html`<div class=${`feat ${f.done ? 'done' : ''}`}><span class="badge" data-lv=${f.lv}>${f.mark ? html`<${Sight} id=${f.id} size=${52} dim=${!f.lv} />` : f.dog ? html`<${Face} d=${{ who: 'pet', wear: { dog: `${f.dog}.0` } }} size=${52} />` : html`<${Icon} n="cup" size=${26} />`}</span><div><div class="row between"><b>${f.name}${f.goals.length > 1 && f.lv ? ` ${'ⅠⅡⅢⅣⅤⅥⅦ'[f.lv - 1]}` : ''}</b><span class="gems">${f.done ? '完成' : html`<${Gem} size=${15} />+${f.gems[f.lv]}`}</span></div><small>${f.how}${f.mark ? `，蓋${MARKS[f.id][0].replace(/^(?=\w)/, ' ')}` : f.dog ? `，${ITEMS[f.dog].name}就會來` : ''}</small>${!f.done && html`<${Goal} f=${f} />`}</div></div>`;
  const tabs = html`<${Views} now=${tab} pick=${setTab} list=${[['feat', 'cup', '成就'], ['seven', 'spark', '罪與德'], ['title', 'cap', '稱號'], ['recap', 'follow', '回顧']]} />`;
  if (tab === 'recap') return html`${tabs}<${Recap} st=${st} up=${up} rw=${rw} say=${say} look=${look} film=${film} go=${go} />`;
  if (tab === 'seven') return html`${tabs}<${Seven} st=${st} up=${up} rw=${rw} say=${say} look=${look} />`;
  if (tab === 'title') return html`${tabs}<section><p>拿到 <b class="num">${rw.titles.filter(t => t.got).length}/${rw.titles.length}</b> 個。比成就難很多，達成就自動拿到。戴上以後，名字旁邊有名牌、腳下有光環，朋友在地圖上和你的頁面都看得到。</p></section><${Titles} st=${st} up=${up} rw=${rw} say=${say} look=${look} />`;
  return html`${tabs}<section><${DailyCard} st=${st} open=${() => open('daily')} /></section><section><div class="row between"><h2>環島進度</h2><${Money} rw=${rw} /></div><p>${next ? html`累積練了 ${rw.days} 天，再 <b>${next.goal - rw.days} 天</b>到${MARKS[next.id][0]}。` : `環島一圈完成了，累積練了 ${rw.days} 天。`}</p>
      <div class="route" ref=${ref} tabindex="0" role="group" aria-label="環島進度，可以左右捲">${stops.map(f => html`<div class=${f.lv ? 'got' : f === next ? 'now' : ''}><${Sight} id=${f.id} size=${78} dim=${!f.lv} /><i></i><small class="num">${f.goals[0]} 天</small><b>${MARKS[f.id][0]}</b></div>`)}</div>
      <button class="btn alt" onClick=${() => go('shop')}>去商店花掉</button></section>
    <section><h2>中大人才懂</h2><p class="soft">從大家抱怨中大的話和這幾年的新聞變來的，只留梗，不點名任何人。還有幾個藏在隱藏成就，五個變成了校園地標。</p>${rw.feats.filter(f => LORE.includes(f.id)).map(row)}</section>
    <section><h2>各地收集</h2><p class="soft">一個區域的地標全部蓋好，再多給一次鑽石。</p>${sets.map(row)}</section>
    <section><h2>中大的地標</h2>${mine.map(row)}</section><section><h2>練出來的地標</h2><p class="soft">每個部位、每種習慣各有一座，進度過半就會在地圖上搭鷹架。</p>${far.map(row)}</section><section><h2>其他成就</h2>${rest.map(row)}<p class="soft">達成就自動拿到，不用按領取。</p></section>
    <section><h2>隱藏成就</h2><p class="soft">拿到之前只有提示。</p>${secret.map(f => (f.lv ? row(f) : html`<div class="feat"><span class="badge" data-lv="0"><b>？</b></span><div><b>？？？</b><small>提示：${f.hint}</small></div></div>`))}</section>`;
}
// 七宗罪 × 七美德：主圖的兩片翅膀就是進度，一宗一片；下面十四張可以打開看七階和兩個稱號
const ARC = Array.from({ length: 7 }, (_, i) => { const p = q => { const a = (-90 + q * 360 / 7) * Math.PI / 180; return `${(32 + 29 * Math.cos(a)).toFixed(2)} ${(32 + 29 * Math.sin(a)).toFixed(2)}`; }; return `M${p(i + .09)}A29 29 0 0 1 ${p(i + .91)}`; }), HEPTA = Array.from({ length: 7 }, (_, i) => { const a = (-90 + i * 360 / 7) * Math.PI / 180; return `${(32 + 23.5 * Math.cos(a)).toFixed(2)},${(32 + 23.5 * Math.sin(a)).toFixed(2)}`; }).join(' ');
const Sigil = ({ s, lv }) => html`<svg class="sigil" viewBox="0 0 64 64" aria-hidden="true">${ARC.map((d, i) => html`<path d=${d} class=${i < lv ? 'on' : ''} />`)}${s.side === 'sin' ? html`<polygon points=${HEPTA} />` : html`<circle cx="32" cy="32" r="23" />`}<path class="art" d=${s.art} transform="translate(18.5 18.5) scale(1.125)" /></svg>`;
function Seven({ st, up, rw, say, look }) {
  const { lv } = rw.f.seven, sum = l => l.reduce((n, s) => n + lv[s.id], 0), a = sum(SINS), b = sum(VOWS), wear = t => { const off = st.title === t.id; up(s => { s.title = off ? '' : t.id; }); vibrate(20); say(off ? '稱號拿下來了' : `戴上「${t.name}」了`); };
  const word = !a && !b ? '照平常的樣子練、吃、休息，翅膀自己會長。' : Math.abs(a - b) < 5 ? '兩邊的翅膀差不多大，這樣飛得最穩。' : a > b ? '黑色的那邊比較大。練得兇，也要休息。' : '白色的那邊比較大。偶爾瘋一次也可以。';
  const card = s => { const f = rw.feats.find(f => f.id === s.id), n = lv[s.id], pair = [[4, `${s.id}a`], [7, `${s.id}b`]].map(([k, id]) => [k, titleOf(id)]); return html`<details key=${s.id} class=${`orow ${n ? 'has' : ''}`} style=${`--a:${s.ink[0]};--b:${s.ink[1]}`}><summary><${Sigil} s=${s} lv=${n} /><div><div class="row between"><b>${s.name}</b><small>${n ? `第${STEP[n - 1]}階` : '還沒開始'}</small></div><p>${s.line}</p><small>${s.how}</small>${!f.done && html`<${Goal} f=${f} />`}</div></summary>
    <ol>${s.goals.map((g, i) => html`<li class=${i < n ? 'on' : ''}><b>${STEP[i]}</b><span class="num">${num(g)} ${s.unit}</span><small class="row"><${Gem} size=${12} />${GEM7[i]}</small></li>`)}</ol>${pair.map(([k, t]) => html`<div class="row between oname" key=${t.id}><span><small>第${STEP[k - 1]}階的稱號</small><${Plate} t=${t} /></span>${n >= k ? html`<button class=${`btn ${st.title === t.id ? 'alt' : ''}`} onClick=${() => wear(t)}>${st.title === t.id ? '拿下來' : '戴上'}</button>` : html`<small class="num">還差 ${num(s.goals[k - 1] - Math.min(f.n, s.goals[k - 1]))} ${s.unit}</small>`}</div>`)}</details>`; };
  const whole = id => { const t = rw.titles.find(t => t.id === id); return html`<div class="row between oname"><span><small>${t.how}</small><${Plate} t=${t} /></span>${t.got ? html`<button class=${`btn ${st.title === id ? 'alt' : ''}`} onClick=${() => wear(t)}>${st.title === id ? '拿下來' : '戴上'}</button>` : html`<small class="num">${t.n}/${t.goal}</small>`}</div>`; };
  return html`<section class="oath"><${Art} w=${460} h=${330} live every=${40} deps=${[JSON.stringify([lv, st.wear, st.lead])]} label=${`左邊是罪的翅膀，${a} 階；右邊是德的翅膀，${b} 階`} draw=${(x, w, h, t) => drawOath(x, w, h, t, lv, (c, X, Y, H) => T.put(c, still(look.me, { h: H, t, res: 2 }), X, Y))} /><div class="row between"><p><b>罪</b> <span class="num">${a}<small>/49</small></span></p><p><b>德</b> <span class="num">${b}<small>/49</small></span></p></div><p>${word}</p></section>
    <section class="sins"><h2>七宗罪</h2><p class="soft">狂熱、極限，還有一點反差。都是玩笑話，累了就停，沒有人會扣你分。</p>${SINS.map(card)}${whole('s7all')}</section>
    <section class="vows"><h2>七美德</h2><p class="soft">自律、穩定，慢慢來。罪和德給的鑽石一樣多。</p>${VOWS.map(card)}${whole('v7all')}</section>
    <section><h2>罪與德</h2>${whole('x7all')}<p class="soft">一條線有七階，走到底要兩三年。都是從你以前到現在的紀錄算的，不用另外按什麼。朋友看得到你戴的稱號，看不到這一頁。</p></section>`;
}
// 稱號：每張都是自己的角色站在那個特效裡。還沒拿到的一樣看得到，才知道在拚什麼
function Titles({ st, up, rw, say, look }) {
  const put = t => { const off = st.title === t.id; up(s => { s.title = off ? '' : t.id; }); vibrate(20); say(off ? '稱號拿下來了' : `戴上「${t.name}」了`); };
  return [7, 5, 6, 4, 3, 2, 1].map(r => html`<section key=${r}><h2>${RANK[r]} <small class="num">${rw.titles.filter(t => t.rank === r && t.got).length}/${rw.titles.filter(t => t.rank === r).length}</small></h2>${r === 4 ? html`<p class="soft">集滿一個星座的八件限定，名字和特效才會打開。背後那張星圖就是那個星座。</p>` : r === 5 ? html`<p class="soft">十二個星座全部集滿，或是七宗罪和七美德全部走到第七階。</p>` : r === 7 ? html`<p class="soft">石破花開一整池只有一個：十二個月全部收齊，再加上原色版的人物和姿勢。第一次拿到會播最長的那段進場動畫。</p>` : r === 6 ? html`<p class="soft">石破花開一個月的 18 樣全部收齊才有：異色版的人物、姿勢和十六樣稀有賞。兩池各十二個，第一次拿到會播專屬的進場動畫。</p>` : ''}<div class="titles">${rw.titles.filter(t => t.rank === r).map(t => html`<div key=${t.id} class=${`ttl ${t.got ? 'got' : ''} ${st.title === t.id ? 'on' : ''}`} style=${`--a:${t.ink[0]};--b:${t.ink[1]}`}>
      <${Art} w=${170} h=${190} every=${50} deps=${[t.id, JSON.stringify(st.wear.me)]} label=${`${t.name}的特效`} draw=${(x, w, h, s) => { if (t.sign && !t.got) { x.fillStyle = '#FFE27A'; x.font = '700 84px Rounded, sans-serif'; x.textAlign = 'center'; return x.fillText('？', w / 2, h * .62 + 5 * Math.sin(s * 2)); } aura(x, t, w / 2, h - 34, 104, s, 0); T.put(x, still(look.me, { h: 142, res: 2, turn: -12 }), w / 2, h - 34); aura(x, t, w / 2, h - 34, 104, s, 1); }} />
      <${Plate} t=${t.sign && !t.got ? { ...t, name: '？？？' } : t} /><small>${t.how}</small>${t.got ? html`<button class=${`btn ${st.title === t.id ? 'alt' : ''}`} onClick=${() => put(t)}>${st.title === t.id ? '拿下來' : '戴上'}</button>` : html`<${Goal} f=${t} />${t.gem > 0 && html`<small class="row" style="gap:4px;justify-content:center"><${Gem} size=${14} />+${t.gem}</small>`}`}</div>`)}</div></section>`);
}

// ---------- 跟阿鐵聊天 ----------
const LOOK = { x: 0, y: 0, at: -9e9, tilt: 0, poke: -9e9 };
export function CoachCap({ d, talk }) {
  const box = useRef(), now = useRef({ ...LOOK, h: 0, n: 0, k: 0, a: 1 }).current;
  // 頭會跟著手指或滑鼠，點牠會歪頭跳一下
  useEffect(() => { const f = e => { const r = box.current?.getBoundingClientRect(); if (r) Object.assign(now, { x: (e.clientX - r.left - r.width / 2) / r.width, y: (e.clientY - r.top - r.height * .42) / r.width, at: performance.now() / 1000 }); }; addEventListener('pointermove', f); addEventListener('pointerdown', f); return () => { removeEventListener('pointermove', f); removeEventListener('pointerdown', f); }; }, []);
  const poke = () => { now.poke = performance.now() / 1000; now.tilt = now.x > 0 ? 16 : -16; vibrate(20); sfx(d.who === 'me' ? 'squeak' : cry(d.wear)); };
  return html`<button class="pet" ref=${box} aria-label=${`摸摸${d.name}`} onClick=${poke}><${Art} w=${460} h=${250} live every=${32} deps=${[JSON.stringify(d.wear)]} draw=${(x, w, h, t) => {
    T.put(x, T.sprite(`doll-office-${ready()}`, w, h, 0, 0, 2.5, 'day', () => drawCap(T.kit.pen(), 'office')), 0, 0);
    const idle = t - now.at > 3.5, p = t - now.poke; let to = idle ? [Math.sin(t * .55) * 16, Math.sin(t * .4) * 5, t % 9 < 1.8 ? 9 : 0] : [Math.max(-42, Math.min(42, now.x * 95)), Math.max(-20, Math.min(24, -now.y * 60)), 0]; if (p < 1.1) to[2] = now.tilt;
    now.a += ((idle && !talk.current ? 1 : 0) - now.a) * .08; if (idle && now.a > .5 && breed(d.wear) !== 'iron') to = [0, 0, 0];   // 沒人理牠的時候才做習慣動作
    now.h += (to[0] - now.h) * .13; now.n += (to[1] - now.n) * .13; now.k += (to[2] - now.k) * .16;
    const X = w / 2, Y = h - 10; x.fillStyle = 'rgba(28,30,70,.28)'; x.beginPath(); x.ellipse(X + 4, Y, 58, 11, 0, 0, 7); x.fill();
    drawDoll(x, d, X, Y, 262, { t, act: now.a < .02 ? 0 : now.a, head: now.h, nod: now.n, tilt: now.k, talk: talk.current ? Math.abs(Math.sin(t * 13)) * (.5 + .5 * Math.sin(t * 3.1) ** 2) : 0, wag: p < 1.4 ? 1.9 : 1, hop: p < .5 ? Math.sin(p / .5 * Math.PI) * .28 : 0, blink: t % 3.7 < .13 ? 1 : 0 });
    if (!ready()) { x.fillStyle = '#FFFFFF'; x.font = '700 15px GoRound, sans-serif'; x.textAlign = 'center'; x.fillText('這台裝置畫不出立體的角色，問問題不受影響', X, 60); }
  }} /></button>`;
}
export function Coach({ st, up, say, crowd, soc, tip, plan, opts, go, open, talk, log, setLog, tell, setWish, setPop, look, g, setFit, lead }) {
  const [busy, setBusy] = useState(false), [shown, setShown] = useState(0), [ear, setEar] = useState(false), [swap, setSwap] = useState(false), { name } = look.ai, end = useRef(), again = useRef(), last = log.at(-1), full = last?.dog && last.text ? last.text.length : 0, typing = shown < full;
  const ncu = st.gyms[st.gym].crowd, ai = RECAPTCHA && soc.user, ctx = { tip, plan, opts, crowd: ncu ? crowd : {} };
  // 一個字一個字冒出來，嘴巴跟著動
  useEffect(() => { if (!last?.dog || last.seen) { setShown(full); return; } setShown(0); const t = setInterval(() => setShown(n => { if (n + 2 >= full) { clearInterval(t); last.seen = 1; } return n + 2; }), matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 34); return () => clearInterval(t); }, [log.length]);
  useEffect(() => { talk.current = typing; return () => { talk.current = false; }; }, [typing]);
  useEffect(() => { end.current?.closest('main').scrollTo(0, 1e6); }, [log.length, typing, busy, shown >> 5]);   // 輸入框會蓋住下面，所以捲到最底，不是捲到最後一句
  const add = (...m) => setLog(l => [...l, ...m]);
  const ask = async (q, aloud) => {
    q = q.trim(); if (!q || busy) return; const got = answer(st, q, ctx), free = ai && st.chat === 2, hand = got && (got.stop || got.acts.some(a => a?.[1].tell || a?.[1].wish)), reply = m => { add({ dog: 1, ...m }); if (aloud) speak(m.text); if (m.tour) setTimeout(() => lead(m.tour), 1500); }; add({ me: 1, text: q });
    if (got && (hand || !free || got.tour)) return reply(!hand && ai && !got.tour ? { ...got, acts: [...got.acts, ['問 AI，講得更完整', { consent: q }]] } : got);
    if (!free) return add({ dog: 1, text: ai ? '這題要問 AI 才知道。' : '這題翻紀錄找不到答案。你可以把問題和最近的紀錄一起複製，貼給 ChatGPT、Gemini 或 Claude。', acts: [[ai ? '看看要傳什麼' : '複製問題和紀錄', ai ? { consent: q } : { copy: q }]] });
    setBusy(true);
    try { const text = await S.chat(q, log.filter(m => m.text && !m.err).slice(-8).map(m => (/（輔助 \d/.test(m.text) && !m.me && !m.ai ? { ...m, text: '（從手機裡的紀錄回答了）' } : m)), `${todayFacts(st, plan, got)}\n\n${C.aiFacts(st, ncu ? crowd.n : null, false)}`, study(st, q), name), t = readTour(text); reply({ text: t.text, ai: 1, tour: t.tour, acts: t.tour ? guide(t.tour).acts : got?.acts }); }
    catch (e) { got ? reply(got) : add({ dog: 1, err: 1, text: e.say || '現在連不上 AI，等一下再問。', acts: [['複製問題和紀錄', { copy: q }]] }); } finally { setBusy(false); }
  };
  const act = async a => {
    if (a.go) return go(a.go, a.id); if (a.tour) return lead(a.tour); if (a.demo) return open(a.demo); if (a.tell) return tell(a.tell); if (a.wish) { setWish(a.wish); return go('train'); }
    if (a.copy) { try { await navigator.clipboard.writeText(C.aiPrompt(st, a.copy, ncu ? crowd.n : null)); say('複製好了，貼到 ChatGPT、Gemini 或 Claude'); } catch { say('這個瀏覽器不能自動複製'); } }
    if (a.consent) add({ dog: 1, consent: a.consent, seen: 1 });
  };
  useEffect(() => { const q = again.current; again.current = null; if (q) ask(q); }, [st.chat]);   // 按了同意，剛才那題直接再問一次
  const hear = async () => { setEar(true); try { ask((await listen())[0], true); } catch (why) { say(DEAF[why] || '沒聽清楚，再說一次'); } finally { setEar(false); } };
  const send = e => { e.preventDefault(); const f = e.target; ask(f.q.value); f.reset(); };
  return html`<section class="chat" aria-live="polite"><div class="dog"><p>我是${name}，你的健身教練。問我今天練什麼、吃得夠不夠、哪裡練太少，或直接打動作名稱。也可以跟我說「臥推 60 三組八下」，我幫你記；說「只有 30 分鐘和啞鈴」，我幫你重排。找不到功能就問我「稱號在哪」，我直接帶你走過去。</p><div class="row wrap">${RECAPTCHA && st.chat !== 2 && html`<button class="btn alt" onClick=${() => (ai ? add({ dog: 1, consent: 1, seen: 1 }) : go('friends'))}>${ai ? '打開 AI，回答會更像真人教練' : '登入後可以打開 AI 回答'}</button>`}<button class="btn alt" onClick=${() => setSwap(true)}>換一隻當助理</button></div></div>
      ${log.map((m, i) => { const now = i === log.length - 1; return m.me ? html`<p class="mine">${m.text}</p>` : m.consent ? html`<div class="dog"><p>打開以後，問題都會交給 Google 的 AI（Gemini 免費版），回答會照你今天吃的、練的來講。會傳出去的有：你的問題、前幾句對話、目標、器材、課表、最近的訓練和飲食、熱量和蛋白質的目標。不含名字、體重和 InBody。照 Google 的條款，免費版收到的內容可能用來改進產品，也可能有真人看到，所以不要打姓名、電話或病歷。要滿 18 歲才能用。</p><div class="row wrap"><button class="btn" onClick=${() => { up(s => { s.chat = 2; }); setLog(l => l.filter(x => x !== m)); say(m.consent === 1 ? '好了，問問看' : '好了，用 AI 再答一次'); if (m.consent !== 1) again.current = m.consent; }}>我滿 18 歲，同意</button><button class="btn alt" onClick=${() => setLog(l => l.filter(x => x !== m))}>不要</button></div></div>`
        : html`<div class="dog"><p>${now && typing ? m.text.slice(0, shown) : m.text}</p>${m.ai && !(now && typing) && html`<small>AI 回答的，可能會錯。</small>`}${m.acts?.filter(Boolean).length > 0 && !(now && typing) && html`<div class="row wrap">${m.acts.filter(Boolean).map(([t, a]) => html`<button class="btn alt" onClick=${() => act(a)}>${t}</button>`)}</div>`}</div>`; })}
      ${swap && html`<${Sheet} title="誰當你的 AI 助理" onClose=${() => setSwap(false)}><p>你有的角色都能當，跟代表你的角色分開選。右邊的「問」、這一頁，還有地圖上陪著你的都是牠。</p><${Roles} st=${st} up=${up} g=${g} role="ai" /><div class="row wrap"><button class="btn" onClick=${() => { setFit({ who: 'ai', slot: 'hat', on: '' }); go('shop'); }}>幫${name}換裝</button><button class="btn alt" onClick=${() => setSwap(false)}>就是牠了</button></div><//>`}${busy && html`<div class="dog"><p>想一下</p></div>`}<span ref=${end}></span></section>
    <section class="ask"><div class="chips one">${ai && html`<button class="chip" onClick=${() => setPop('machine')}><${Icon} n="photo" size=${17} /> 這台怎麼用</button>`}${[WHERE, ...Object.values(ASK)].map(q => html`<button class="chip" disabled=${busy} onClick=${() => ask(q)}>${q}</button>`)}</div>
      <form class="row" onSubmit=${send}><input class="in grow" name="q" maxlength="200" aria-label=${`問${name}`} placeholder="例如：臥推上次多重" autocomplete="off" enterkeyhint="send" />${Voice && html`<button type="button" class="btn alt icon" aria-label="用說的" aria-pressed=${ear} disabled=${ear || busy} onClick=${hear}><${Icon} n="mic" size=${22} /></button>`}<button class="btn icon2" aria-label="送出" disabled=${busy}><${Icon} n="send" size=${22} /></button></form>
      ${st.chat === 2 && html`<p class="soft">AI 開著，可以自由聊天。<button class="link" onClick=${() => { up(s => { s.chat = false; }); say('關掉了，之後只用你的紀錄回答'); }}>關掉 AI</button></p>`}</section>`;
}

