// 四個比較大的頁面：圖表、衣櫃、成就、跟阿鐵聊天
import { html, useEffect, useMemo, useRef, useState } from '../vendor/preact-htm.js';
import { answer, ASK } from './coach.js';
import { RECAPTCHA } from './config.js';
import * as C from './core.js';
import { MUSCLES } from './data.js';
import { drawDoll, Stage, still } from './doll.js';
import { ready } from './figure.js';
import { Goal, Sight } from './map.js';
import { buy, inRegion, MARKS, owns, WAGE, wear } from './rewards.js';
import * as S from './social.js';
import { chart, KIND } from './stats.js';
import * as T from './town.js';
import { Art, Bars, Coin, DEAF, Gem, Icon, listen, SetBars, speak, Trend, vibrate, Voice } from './ui.js';
import { ITEMS, outfit, SLOTS } from './wear.js';

const num = n => n.toLocaleString(), day = d => `${+d.slice(5, 7)}/${+d.slice(8)}`;

// ---------- 圖表 ----------
export function Charts({ st, go }) {
  const [kind, setKind] = useState('month'), [back, setBack] = useState(0), [pick, setPick] = useState(''), c = useMemo(() => chart(st, kind, back), [st, kind, back]), { sum, old } = c, open = k => { setKind(k); setBack(0); setPick(''); };
  const less = (a, b, unit) => (!old || (!old.sets && !old.ate) ? '' : a === b ? `跟${kind === 'month' ? '上個月' : '前一年'}一樣` : `比${kind === 'month' ? '上個月' : '前一年'}${a > b ? '多' : '少'} ${num(Math.abs(a - b))} ${unit}`);
  const tile = (n, unit, name, note) => html`<div class="stat"><small>${name}</small><p><b class="num">${n}</b> ${unit}</p>${note && html`<small>${note}</small>`}</div>`, body = [['kg', '體重', 'kg'], ['smm', '骨骼肌', 'kg'], ['pbf', '體脂率', '%']].map(([k, name, unit]) => [name, unit, st.inbody.filter(i => i[k] && +new Date(i.date + 'T12:00') >= c.from && +new Date(i.date + 'T12:00') < c.end).map(i => ({ d: i.date, v: i[k] }))]).filter(x => x[2].length);
  const it = c.by[pick], first = new Date(c.from), pad = (first.getDay() + 6) % 7;
  return html`<section><div class="chips">${Object.entries(KIND).map(([k, t]) => html`<button class="chip" aria-pressed=${k === kind} onClick=${() => open(k)}>${t}</button>`)}</div>
      <div class="row between pager"><button class="btn alt icon" aria-label="往前" disabled=${!c.more || kind === 'all'} onClick=${() => { setBack(back + 1); setPick(''); }}><${Icon} n="left" size=${20} /></button><h2>${c.title}</h2><button class="btn alt icon" aria-label="往後" disabled=${!back} onClick=${() => { setBack(back - 1); setPick(''); }}><${Icon} n="right" size=${20} /></button></div>
      <div class="stats">${tile(num(sum.days), '天', '練了', less(sum.days, old?.days, '天'))}${tile(num(sum.sets), '組', '做了', less(sum.sets, old?.sets, '組'))}${tile(sum.vol >= 1e4 ? num(Math.round(sum.vol / 100) / 10) : num(sum.vol), sum.vol >= 1e4 ? '公噸' : '公斤', '搬了')}${tile(num(sum.hit), '天', '蛋白質吃夠', sum.p != null ? `有記的日子平均 ${sum.p} g` : '')}</div>
      ${!sum.sets && !sum.ate && html`<p class="soft">這段時間還沒有紀錄。</p>`}</section>
    ${kind === 'month' && html`<section><h2>這個月的每一天</h2><div class="cal">${'一二三四五六日'.split('').map(x => html`<b>${x}</b>`)}${Array.from({ length: pad }, () => html`<span></span>`)}${c.bars.map((b, i) => { const k = C.ymd(b.from), d = c.by[k], n = d?.sets || 0; return html`<button disabled=${b.future} aria-pressed=${pick === k} aria-label=${`${b.name}，${n ? `${n} 組` : '沒有練'}${d?.hit ? '，蛋白質吃夠' : ''}`} class=${`d${n > 15 ? 3 : n > 7 ? 2 : n ? 1 : 0}`} onClick=${() => setPick(pick === k ? '' : k)}>${i + 1}${d?.hit && html`<i></i>`}</button>`; })}</div>
        ${pick ? html`<p class="note"><b>${day(pick)}</b>　${it?.sets ? `${it.sets} 組（${Object.entries(it.part).map(([m, n]) => `${MUSCLES[m]} ${n}`).join('、')}），搬了 ${num(it.vol)} 公斤` : '沒有練'}${it?.p != null ? `；蛋白質 ${it.p} g${it.hit ? '，吃夠了' : ''}${it.k != null ? `，${num(it.k)} 大卡` : ''}` : ''}。</p>` : html`<p class="soft">顏色越深，那天做越多組。右上角的橘點是蛋白質吃夠。點一天看內容。</p>`}</section>`}
    <section><${Bars} key=${`s${kind}${back}`} name="組數" unit="組" rows=${c.bars.map(b => ({ label: b.label, name: b.name, v: b.sets }))} /></section>
    <section><${Bars} key=${`v${kind}${back}`} name="總重量" unit="公斤" rows=${c.bars.map(b => ({ label: b.label, name: b.name, v: b.vol }))} /><p class="soft">重量 × 次數，全部加起來。</p></section>
    <section><${Bars} key=${`p${kind}${back}`} name=${kind === 'month' ? '每天的蛋白質' : '平均一天的蛋白質'} unit="g" goal=${c.goal} color="var(--amber)" rows=${c.bars.map(b => ({ label: b.label, name: b.name, v: b.p }))} />${!c.goal && html`<p class="soft">登錄 InBody 之後，這裡會多一條目標線。</p>`}${sum.k != null && html`<p class="soft">有記熱量的日子，平均 ${num(sum.k)} 大卡。</p>`}</section>
    <section><h2>練了哪些部位</h2><${SetBars} rows=${Object.keys(MUSCLES).filter(m => m !== 'cardio').map(m => ({ name: MUSCLES[m], n: Math.round(sum.part[m] / c.weeks * 10) / 10 }))} label="平均每週組數" /><p class="soft">平均一週幾組。</p></section>
    ${body.length > 0 && html`<section><h2>體態變化</h2>${body.map(([name, unit, points]) => html`<${Trend} key=${name + kind + back} name=${name} unit=${unit} points=${points} />`)}</section>`}
    <section><details><summary>看數字</summary><table><tr><th></th><th>天</th><th>組</th><th>公斤</th><th>蛋白質</th></tr>${c.bars.filter(b => b.sets || b.ate).map(b => html`<tr class="num"><th scope="row">${b.name}</th><td>${b.days}</td><td>${b.sets}</td><td>${num(b.vol)}</td><td>${b.p != null ? `${b.p} g` : ''}</td></tr>`)}</table></details>
      <p class="soft">紀錄會一直留著，不會自動刪除。${st.cloud ? '雲端也有一份。' : html`只存在這台裝置，換手機前先到<button class="link" onClick=${() => go('more', 'backup')}>備份</button>。`}</p></section>`;
}

// ---------- 衣櫃 ----------
// 更衣室：一排置物櫃和一個圓台
function lockers(x, w, h) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#C9B1DE'); g.addColorStop(1, '#EADDF4'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const n = 9, a = w / n; for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#8E54AC' : '#9C66B8'; x.beginPath(); x.roundRect(i * a + 2, 26, a - 4, h * .62, 5); x.fill(); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(i * a + 6, 31, 3, h * .62 - 10); x.fillStyle = '#5A2875'; for (let k = 0; k < 4; k++) x.fillRect(i * a + a * .3, 42 + k * 6, a * .4, 2.4); x.fillStyle = '#F2B632'; x.beginPath(); x.arc(i * a + a - 11, 26 + h * .34, 2.6, 0, 7); x.fill(); }
  x.fillStyle = '#6FA5CF'; x.fillRect(0, h * .76, w, h * .24); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, h * .76, w, 3);
  x.fillStyle = '#5A2875'; x.beginPath(); x.ellipse(w / 2, h - 17, w * .27, 19, 0, 0, 7); x.fill(); x.fillStyle = '#F6A034'; x.beginPath(); x.ellipse(w / 2, h - 21, w * .27, 19, 0, 0, 7); x.fill(); x.fillStyle = '#FFE9C7'; x.beginPath(); x.ellipse(w / 2, h - 22, w * .245, 16.5, 0, 0, 7); x.fill();
}
const Money = ({ rw }) => html`<span class="money"><${Coin} />${num(rw.coin)}<${Gem} />${rw.gem}</span>`;
export { Money };
const Price = ({ i }) => i.gem ? html`<${Gem} size=${16} />${i.gem}` : html`<${Coin} size=${16} />${i.coin}`;
// fit：{ who: 誰, slot: 哪個部位, on: 正在試穿哪一件 }，上面的台子和下面的清單一起用
export function ShopCap({ st, g, rw, fit, setFit }) {
  const w = { ...st.wear[fit.who] }; if (fit.on) w[ITEMS[fit.on.split('.')[0]].slot] = fit.on;
  return html`<${Stage} dolls=${[{ who: fit.who, g, wear: w }]} h=${280} back=${lockers} label=${`${fit.who === 'me' ? st.name || '果果' : '阿鐵'}的穿搭`} /><${Money} rw=${rw} />
    <div class="who">${[['me', st.name || '果果'], ['pet', '阿鐵']].map(([k, t]) => html`<button aria-pressed=${fit.who === k} onClick=${e => { e.stopPropagation(); setFit({ ...fit, who: k, on: '' }); }}>${t}</button>`)}</div>`;
}
function Thumb({ d, slot }) {
  const face = slot === 'hat' || slot === 'face';
  return html`<${Art} w=${100} h=${face ? 100 : 104} every=${1e9} deps=${[JSON.stringify(d)]} draw=${(x, w, h) => (face ? T.put(x, still(d, { h: 104, face: 1, turn: -14 }), w / 2, h / 2) : T.put(x, still(d, { h: 128, turn: slot === 'back' ? (d.who === 'me' ? 40 : -40) : -12 }), w / 2 - (d.who === 'me' ? 4 : 0), h - 4))} />`;
}
export function Shop({ st, up, say, g, rw, fit, setFit, go }) {
  const { who, slot, on } = fit, list = Object.values(ITEMS).filter(i => i.slot === slot), worn = outfit(who, st.wear[who])[slot] || '', now = on || worn, [id, tone = '0'] = now.split('.'), i = ITEMS[id], mine = i && owns(st, id);
  const look = v => setFit({ ...fit, on: v }), put = () => { up(s => wear(s, who, now)); look(''); vibrate(15); };
  const pay = () => { const why = buy(structuredClone(st), id); if (why) return say(`${why}。${i.gem ? '達成成就會拿到鑽石' : '練一次、吃夠蛋白質、完成任務都有金幣'}`); if (i.gem && !confirm(`用 ${i.gem} 顆鑽石買「${i.name}」？`)) return; up(s => { buy(s, id); if (outfit(who, s.wear[who])[slot] !== now) wear(s, who, now); }); look(''); vibrate([20, 40, 60]); say(`買到${i.name}了，每個顏色都能換`); };
  return html`<section class="buy">${i ? html`<div class="row between"><div><b>${i.name}</b><p class="soft">${mine ? (worn === now ? '穿著' : '已經有了') : html`<span class="row" style="gap:5px"><${Price} i=${i} /></span>`}</p></div>${mine ? !(who === 'me' && worn === now && now === 'shorts.0') && html`<button class=${`btn ${worn === now ? 'alt' : ''}`} onClick=${put}>${worn === now ? '脫下來' : '穿上'}</button>` : html`<button class="btn go" onClick=${pay}>買下來</button>`}</div>
      ${i.colors.length > 1 && html`<div class="dots" role="group" aria-label="顏色">${i.colors.map((c, k) => html`<button aria-label=${`顏色 ${k + 1}`} aria-pressed=${+tone === k} style=${`background:linear-gradient(135deg,${c[0]} 55%,${c[1] || c[0]} 55%)`} onClick=${() => look(`${id}.${k}`)}></button>`)}</div>`}` : html`<p class="soft">點一件試穿看看，買了才會扣錢。松鼠和阿鐵共用，買一次兩個都能穿，每個顏色都能換。</p>`}</section>
    <section><div class="chips">${Object.entries(SLOTS).map(([k, t]) => html`<button class="chip" aria-pressed=${k === slot} onClick=${() => setFit({ who, slot: k, on: '' })}>${t}</button>`)}</div>
      <div class="rack">${list.map(x => { const v = id === x.id ? now : `${x.id}.0`, has = owns(st, x.id); return html`<button key=${x.id + who} class=${id === x.id ? 'on' : ''} onClick=${() => look(id === x.id && on ? '' : v)}><${Thumb} d=${{ who, g, wear: { [slot]: v } }} slot=${slot} /><b>${x.name}</b><small>${has ? (worn.startsWith(x.id + '.') ? '穿著' : '有了') : html`<${Price} i=${x} />`}</small></button>`; })}</div></section>
    <section><h2>金幣和鑽石怎麼來</h2><p>金幣：練一天 ${WAGE.day}，每組再加 ${WAGE.set}（一天最多算 ${WAGE.cap} 組）；蛋白質吃夠一天 ${WAGE.protein}；完成一個週任務 ${WAGE.quest}；打贏魔王 ${WAGE.boss}；隊伍打贏魔王 ${WAGE.team}。</p><p>鑽石：<button class="link" onClick=${() => go('feats')}>達成成就</button>就有。</p><p class="soft">都是從你的紀錄算出來的，不能用錢買。刪掉紀錄會一起扣回去。</p></section>`;
}

// ---------- 成就 ----------
export function Feats({ st, rw, go, say }) {
  const secret = rw.feats.filter(f => f.hint), stops = rw.feats.filter(f => f.name.startsWith('環島')), sets = rw.feats.filter(f => f.region), ncu = inRegion('中大'), mine = rw.feats.filter(f => ncu.includes(f.id)), far = rw.feats.filter(f => f.mark && !f.hint && !mine.includes(f) && !stops.includes(f)), rest = rw.feats.filter(f => !f.mark && !f.hint && !f.region), { next } = rw, ref = useRef();
  useEffect(() => { ref.current?.querySelector('.now')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, []);
  const row = f => html`<div class=${`feat ${f.done ? 'done' : ''}`}><span class="badge" data-lv=${f.lv}>${f.mark ? html`<${Sight} id=${f.id} size=${52} dim=${!f.lv} />` : html`<${Icon} n="cup" size=${26} />`}</span><div><div class="row between"><b>${f.name}${f.goals.length > 1 && f.lv ? ` ${'ⅠⅡⅢ'[f.lv - 1]}` : ''}</b><span class="gems">${f.done ? '完成' : html`<${Gem} size=${15} />+${f.gems[f.lv]}`}</span></div><small>${f.how}${f.mark ? `，蓋${MARKS[f.id][0]}` : ''}</small>${!f.done && html`<${Goal} f=${f} />`}</div></div>`;
  return html`<section><div class="row between"><h2>環島進度</h2><${Money} rw=${rw} /></div><p>${next ? html`累積練了 ${rw.days} 天，再 <b>${next.goal - rw.days} 天</b>到${MARKS[next.id][0]}。` : `環島一圈完成了，累積練了 ${rw.days} 天。`}</p>
      <div class="route" ref=${ref}>${stops.map(f => html`<div class=${f.lv ? 'got' : f === next ? 'now' : ''}><${Sight} id=${f.id} size=${78} dim=${!f.lv} /><i></i><small class="num">${f.goals[0]} 天</small><b>${MARKS[f.id][0]}</b></div>`)}</div>
      <button class="btn alt" onClick=${() => go('shop')}>去衣櫃花掉</button></section>
    <section><h2>各地收集</h2><p class="soft">一個區域的地標全部蓋好，再多給一次鑽石。</p>${sets.map(row)}</section>
    <section><h2>中大的地標</h2>${mine.map(row)}</section><section><h2>練出來的地標</h2><p class="soft">每個部位、每種習慣各有一座，進度過半就會在地圖上搭鷹架。</p>${far.map(row)}</section><section><h2>其他成就</h2>${rest.map(row)}<p class="soft">達成就自動拿到，不用按領取。</p></section>
    <section><h2>隱藏成就</h2><p class="soft">拿到之前只有提示。</p>${secret.map(f => (f.lv ? row(f) : html`<div class="feat"><span class="badge" data-lv="0"><b>？</b></span><div><b>？？？</b><small>提示：${f.hint}</small></div></div>`))}</section>`;
}

// ---------- 跟阿鐵聊天 ----------
const LOOK = { x: 0, y: 0, at: -9e9, tilt: 0, poke: -9e9 };
export function CoachCap({ st, talk }) {
  const box = useRef(), now = useRef({ ...LOOK, h: 0, n: 0, k: 0 }).current, d = { who: 'pet', wear: st.wear.pet };
  // 頭會跟著手指或滑鼠，點牠會歪頭跳一下
  useEffect(() => { const f = e => { const r = box.current?.getBoundingClientRect(); if (r) Object.assign(now, { x: (e.clientX - r.left - r.width / 2) / r.width, y: (e.clientY - r.top - r.height * .42) / r.width, at: performance.now() / 1000 }); }; addEventListener('pointermove', f); addEventListener('pointerdown', f); return () => { removeEventListener('pointermove', f); removeEventListener('pointerdown', f); }; }, []);
  const poke = () => { now.poke = performance.now() / 1000; now.tilt = now.x > 0 ? 16 : -16; vibrate(20); };
  return html`<button class="pet" ref=${box} aria-label="摸摸阿鐵" onClick=${poke}><${Art} w=${460} h=${250} live every=${32} deps=${[JSON.stringify(d.wear)]} draw=${(x, w, h, t) => {
    T.put(x, T.sprite('room-coach', w, 224, 0, 0, 2, 'day', () => T.room(w, 224, T.toneAt(new Date().getHours()))), 0, h - 224); x.fillStyle = '#7A3B9A'; x.fillRect(0, 0, w, h - 224 + 1);
    const idle = t - now.at > 3.5, p = t - now.poke, to = idle ? [Math.sin(t * .55) * 16, Math.sin(t * .4) * 5, t % 9 < 1.8 ? 9 : 0] : [Math.max(-42, Math.min(42, now.x * 95)), Math.max(-20, Math.min(24, -now.y * 60)), 0]; if (p < 1.1) to[2] = now.tilt;
    now.h += (to[0] - now.h) * .13; now.n += (to[1] - now.n) * .13; now.k += (to[2] - now.k) * .16;
    const X = w / 2, Y = h - 10; x.fillStyle = 'rgba(28,30,70,.28)'; x.beginPath(); x.ellipse(X + 4, Y, 58, 11, 0, 0, 7); x.fill();
    drawDoll(x, d, X, Y, 262, { t, head: now.h, nod: now.n, tilt: now.k, talk: talk.current ? Math.abs(Math.sin(t * 13)) * (.5 + .5 * Math.sin(t * 3.1) ** 2) : 0, wag: p < 1.4 ? 1.9 : 1, hop: p < .5 ? Math.sin(p / .5 * Math.PI) * .28 : 0, blink: t % 3.7 < .13 ? 1 : 0 });
    if (!ready()) { x.fillStyle = '#FFFFFF'; x.font = '700 15px GoRound, sans-serif'; x.textAlign = 'center'; x.fillText('這台裝置畫不出立體的阿鐵，問問題不受影響', X, 60); }
  }} /></button>`;
}
export function Coach({ st, up, say, crowd, soc, tip, plan, opts, go, open, talk, log, setLog, tell, setWish, setPop }) {
  const [busy, setBusy] = useState(false), [shown, setShown] = useState(0), [ear, setEar] = useState(false), end = useRef(), last = log.at(-1), full = last?.dog && last.text ? last.text.length : 0, typing = shown < full;
  const ncu = st.gyms[st.gym].crowd, ai = RECAPTCHA && soc.user, ctx = { tip, plan, opts, crowd: ncu ? crowd : {} };
  // 一個字一個字冒出來，嘴巴跟著動
  useEffect(() => { if (!last?.dog || last.seen) { setShown(full); return; } setShown(0); const t = setInterval(() => setShown(n => { if (n + 2 >= full) { clearInterval(t); last.seen = 1; } return n + 2; }), matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 34); return () => clearInterval(t); }, [log.length]);
  useEffect(() => { talk.current = typing; return () => { talk.current = false; }; }, [typing]);
  useEffect(() => { end.current?.closest('main').scrollTo(0, 1e6); }, [log.length, typing, busy, shown >> 5]);   // 輸入框會蓋住下面，所以捲到最底，不是捲到最後一句
  const add = (...m) => setLog(l => [...l, ...m]);
  const ask = async (q, aloud) => {
    q = q.trim(); if (!q || busy) return; const got = answer(st, q, ctx); add({ me: 1, text: q });
    if (got) { add({ dog: 1, ...got }); if (aloud) speak(got.text); return; }
    if (!ai || !st.chat) return add({ dog: 1, text: ai ? '這題要問 AI 才知道。' : '這題翻紀錄找不到答案。你可以把問題和最近的紀錄一起複製，貼給 ChatGPT、Gemini 或 Claude。', acts: [[ai ? '看看要傳什麼' : '複製問題和紀錄', ai ? { consent: q } : { copy: q }]] });
    setBusy(true);
    try { const text = await S.chat(q, log.filter(m => m.text && !m.err).slice(-8), C.aiFacts(st, ncu ? crowd.n : null, false)); add({ dog: 1, text, ai: 1 }); if (aloud) speak(text); }
    catch (e) { add({ dog: 1, err: 1, text: e.say || '現在連不上 AI，等一下再問。', acts: [['複製問題和紀錄', { copy: q }]] }); } finally { setBusy(false); }
  };
  const act = async a => {
    if (a.go) return go(a.go, a.id); if (a.demo) return open(a.demo); if (a.tell) return tell(a.tell); if (a.wish) { setWish(a.wish); return go('train'); }
    if (a.copy) { try { await navigator.clipboard.writeText(C.aiPrompt(st, a.copy, ncu ? crowd.n : null)); say('複製好了，貼到 ChatGPT、Gemini 或 Claude'); } catch { say('這個瀏覽器不能自動複製'); } }
    if (a.consent) add({ dog: 1, consent: a.consent, seen: 1 });
  };
  const hear = async () => { setEar(true); try { ask((await listen())[0], true); } catch (why) { say(DEAF[why] || '沒聽清楚，再說一次'); } finally { setEar(false); } };
  const send = e => { e.preventDefault(); const f = e.target; ask(f.q.value); f.reset(); };
  return html`<section class="chat" aria-live="polite"><div class="dog"><p>我是阿鐵，你的健身教練。問我今天練什麼、哪裡練太少，或直接打動作名稱。也可以跟我說「臥推 60 三組八下」，我幫你記；說「只有 30 分鐘和啞鈴」，我幫你重排。</p></div>
      ${log.map((m, i) => { const now = i === log.length - 1; return m.me ? html`<p class="mine">${m.text}</p>` : m.consent ? html`<div class="dog"><p>沒看過的問題，我會問 Google 的 AI（Gemini 免費版）。會傳出去的有：你的問題、前幾句對話、目標、器材、最近的訓練和飲食，不含名字和 InBody。照 Google 的條款，免費版收到的內容可能用來改進產品，也可能有真人看到，所以不要打姓名、電話或病歷。要滿 18 歲才能用。</p><div class="row wrap"><button class="btn" onClick=${() => { up(s => { s.chat = true; }); setLog(l => l.filter(x => x !== m)); say('好了，再問一次就會問 AI'); }}>我滿 18 歲，同意</button><button class="btn alt" onClick=${() => setLog(l => l.filter(x => x !== m))}>不要</button></div></div>`
        : html`<div class="dog"><p>${now && typing ? m.text.slice(0, shown) : m.text}</p>${m.ai && !(now && typing) && html`<small>AI 回答的，可能會錯。</small>`}${m.acts?.filter(Boolean).length > 0 && !(now && typing) && html`<div class="row wrap">${m.acts.filter(Boolean).map(([t, a]) => html`<button class="btn alt" onClick=${() => act(a)}>${t}</button>`)}</div>`}</div>`; })}
      ${busy && html`<div class="dog"><p>想一下</p></div>`}<span ref=${end}></span></section>
    <section class="ask"><div class="chips one">${ai && html`<button class="chip" onClick=${() => setPop('machine')}><${Icon} n="photo" size=${17} /> 這台怎麼用</button>`}${Object.values(ASK).map(q => html`<button class="chip" disabled=${busy} onClick=${() => ask(q)}>${q}</button>`)}</div>
      <form class="row" onSubmit=${send}><input class="in grow" name="q" maxlength="200" aria-label="問阿鐵" placeholder="例如：臥推上次多重" autocomplete="off" enterkeyhint="send" />${Voice && html`<button type="button" class="btn alt icon" aria-label="用說的" aria-pressed=${ear} disabled=${ear || busy} onClick=${hear}><${Icon} n="mic" size=${22} /></button>`}<button class="btn icon2" aria-label="送出" disabled=${busy}><${Icon} n="send" size=${22} /></button></form>
      ${st.chat && html`<p class="soft">可以自由聊天。<button class="link" onClick=${() => { up(s => { s.chat = false; }); say('關掉了，之後只用你的紀錄回答'); }}>關掉 AI</button></p>`}</section>`;
}

