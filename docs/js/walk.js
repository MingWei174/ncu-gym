// 散步頁：步數、路邊的花、松鼠小隊、日記。哪一天都可以回去補
import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { crewStill } from './crew.js';
import { Crew, Mate } from './dex.js';
import { Face, still } from './doll.js';
import { Seed } from './event.js';
import { FLOWER, flowers, garden, HUGE, hues, MOODS, plant, pull, SEED, stepper } from './life.js';
import { dayText, num } from './log.js';
import { HealthShot, MoveAll, MoveCard, MoveFill, MoveGraph, MoveMonth, Rings } from './move.js';
import { sfx } from './sound.js';
import * as T from './town.js';
import { Art, Icon, Sheet, useView, vibrate, Views } from './ui.js';

const { rand } = T, SPACE = 460;
// 走在花叢裡的那條路：遠山、草地、一排花往後退，果果帶著小隊往前走
export function drawStroll(x, w, h, t, { me, pet, crew = [], list = [], tone = 'day' }) {
  const g = x.createLinearGradient(0, 0, 0, h), [a, b, c, d] = { day: ['#9ADCF5', '#E9F8E0', '#A7DDA0', '#8CCB76'], dusk: ['#F49A6C', '#FFE0B0', '#B5B77A', '#93A35E'], night: ['#23265C', '#5A5AA0', '#3F6B74', '#2F5660'] }[tone]; g.addColorStop(0, a); g.addColorStop(.7, b); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const hill = (y, r, s, col, k) => { x.fillStyle = col; for (let i = -1; i < 5; i++) { const X = ((i * 150 - t * s) % 600 + 750) % 600 - 100; x.beginPath(); x.ellipse(X, y + (i % 2) * 8, r, r * k, 0, 0, 7); x.fill(); } }; hill(h * .66, 120, 4, c, .42); hill(h * .74, 100, 9, d, .34);
  x.fillStyle = d; x.fillRect(0, h * .7, w, h); x.fillStyle = tone === 'night' ? '#8E7A8E' : '#F1DFBE'; x.beginPath(); x.roundRect(-20, h * .8, w + 40, h * .13, 14); x.fill(); x.fillStyle = 'rgba(120,80,40,.16)'; for (let i = 0; i < 14; i++) { const X = ((i * 37 - t * 34) % 500 + 540) % 500 - 20; x.beginPath(); x.ellipse(X, h * (.83 + rand(i) * .07), 5, 1.8, 0, 0, 7); x.fill(); }
  const all = list.flatMap(q => Array.from({ length: q.n }, (_, i) => q.hues[i % 3])).slice(-90), bed = (y, from, z) => { for (let i = from; i < all.length; i += 2) { const X = ((i * 11.7 + rand(i) * 9 - t * 34) % 540 + 580) % 540 - 40; T.put(x, T.sprite(`bloom-${all[i]}-${i % 3}`, 16, 18, 8, 15, 3, 'day', () => T.bloom(all[i], i % 3)), X, y + rand(i + 7) * 9, z); } };
  if (!all.length) for (let i = 0; i < 12; i++) { const X = ((i * 45 - t * 34) % 540 + 580) % 540 - 40; x.strokeStyle = '#5FB169'; x.lineWidth = 2; x.beginPath(); x.moveTo(X, h * .79); x.lineTo(X - 2, h * .74); x.moveTo(X + 3, h * .79); x.lineTo(X + 5, h * .75); x.stroke(); }
  bed(h * .765, 0, 1.25); const Y = h * .89, shade = (X, r) => { x.fillStyle = 'rgba(30,20,60,.2)'; x.beginPath(); x.ellipse(X, Y, r, r * .24, 0, 0, 7); x.fill(); };
  crew.slice(0, 7).forEach((id, i) => { const X = w * .56 - 74 - i * 30; shade(X, 9); T.put(x, crewStill(id, { h: 50, res: 3, t: t * 1.5 + i * .31, act: 'step', turn: 44 }), X, Y); });
  if (pet) { shade(w * .56 + 62, 17); T.put(x, still({ ...pet, pose: 'dash' }, { h: h * .52, t, turn: 34 }), w * .56 + 62, Y); } shade(w * .56, 21); T.put(x, still({ ...me, pose: 'run' }, { h: h * .72, t, turn: 40 }), w * .56, Y);
  bed(h * .95, 1, 1.5);
}
export const WalkCap = ({ st, look, rw }) => html`<${Art} w=${SPACE} h=${170} every=${50} deps=${[JSON.stringify(st.wear), rw.crew.crew.length, st.steps]} label="果果帶著小隊在花叢裡散步" draw=${(x, w, h, t) => drawStroll(x, w, h, t, { ...look, crew: rw.crew.crew.map(c => c.id).slice(-7), list: garden(st).list, tone: T.toneAt(new Date().getHours()) })} />`;

// 散步模式：螢幕開著、手機帶在身上，自己數步。每 50 步存一次，中途關掉也不會全部不見
function Stroll({ st, up, say, look, rw, onClose }) {
  const [n, setN] = useState(0), [quiet, setQuiet] = useState(false), [dark, setDark] = useState(false), saved = useRef(0), now = useRef(0), day = useRef(C.ymd()).current;
  const keep = () => { const k = now.current - saved.current; if (k > 0) { saved.current = now.current; up(s => { s.steps[day] = Math.min(2e5, (s.steps[day] || 0) + k); }); } };
  useEffect(() => {
    let lock, seen = false; const count = stepper(), on = e => { const a = e.accelerationIncludingGravity; if (a?.x == null) return; seen = true; now.current = count(Math.hypot(a.x, a.y, a.z), performance.now()); setN(now.current); if (now.current - saved.current >= 50) keep(); }, awake = () => document.hidden || navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {});
    addEventListener('devicemotion', on); awake(); document.addEventListener('visibilitychange', awake); const t = setTimeout(() => seen || setQuiet(true), 2500); return () => { removeEventListener('devicemotion', on); document.removeEventListener('visibilitychange', awake); clearTimeout(t); lock?.release(); };
  }, []);
  const total = (st.steps[day] || 0) + n - saved.current, bloom = flowers(total) - flowers((st.steps[day] || 0) - saved.current), end = () => { keep(); say(now.current ? `走了 ${num(now.current)} 步${bloom ? `，種了 ${bloom} 朵花` : ''}` : '下次再走'); onClose(); };
  return html`<${Sheet} title="散步中" onClose=${end}><div class="stroll"><${Art} w=${SPACE} h=${300} live every=${40} deps=${[bloom]} draw=${(x, w, h, t) => drawStroll(x, w, h, t, { ...look, crew: rw.crew.crew.map(c => c.id).slice(-7), list: [...garden(st).list.slice(-4), { n: bloom, hues: hues(day) }], tone: T.toneAt(new Date().getHours()) })} /></div>
    <p class="steps"><b class="num">${num(n)}</b> 步</p><p>${quiet ? '這台裝置沒有給動作感應的資料，數不到步。可以用手機打開，或直接填手機顯示的步數。' : `今天一共 ${num(total)} 步，再 ${FLOWER - total % FLOWER} 步開下一朵花。`}</p><button class="btn big" onClick=${() => setDark(true)}><${Icon} n="moon" size=${20} />放進口袋</button><p class="soft">放進口袋：畫面變成全黑、鎖住觸控，螢幕幾乎不耗電，照樣數步。真的按掉電源鍵，瀏覽器就會被手機暫停，數不到；那段時間的步數，回家用健康 App 的數字補就好。</p><button class="btn alt" onClick=${e => e.target.closest('dialog').close()}>走完了</button>${dark && html`<${Pocket} n=${n} onOpen=${() => setDark(false)} />`}<//>`;
}
// 口袋模式：全黑、碰到也沒反應，按住 1.2 秒才會打開。每 1,000 步震一下
function Pocket({ n, onOpen }) {
  const ref = useRef(), [k, setK] = useState(0), t0 = useRef(0), raf = useRef(0), was = useRef(Math.floor(n / FLOWER));
  useEffect(() => { ref.current.showModal(); document.documentElement.requestFullscreen?.().catch(() => {}); return () => { cancelAnimationFrame(raf.current); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }; }, []);
  useEffect(() => { const q = Math.floor(n / FLOWER); if (q > was.current) vibrate([60, 80, 60]); was.current = q; }, [n]);
  const stop = () => { cancelAnimationFrame(raf.current); setK(0); }, hold = () => { t0.current = performance.now(); const go = () => { const q = (performance.now() - t0.current) / 1200; if (q >= 1) { vibrate(30); return ref.current?.close(); } setK(q); raf.current = requestAnimationFrame(go); }; go(); };
  return html`<dialog ref=${ref} class="pocket" aria-label="口袋模式，按住畫面 1 秒打開" onClose=${onOpen} onPointerDown=${hold} onPointerUp=${stop} onPointerCancel=${stop} onContextMenu=${e => e.preventDefault()} onKeyDown=${e => e.key === 'Enter' && ref.current.close()} tabindex="0"><p class="num">${num(n)}</p><small>按住畫面打開</small><i style=${`transform:scaleX(${k})`}></i></dialog>`;
}
// iPhone 要在按下去的當下問能不能用動作感應
const allow = async () => { try { return !window.DeviceMotionEvent?.requestPermission || await DeviceMotionEvent.requestPermission() === 'granted'; } catch { return false; } };

const FACE = ['', 'tired', 'think', 'idle', 'peace', 'cheer'];
export function Mood({ st, up, day, look }) {
  const d = st.diary[day] || {}, put = x => up(s => { const n = { mood: 3, text: '', ...s.diary[day], ...x }; s.diary[day] = n; });
  return html`<div class="moods" role="group" aria-label="心情">${[1, 2, 3, 4, 5].map(m => html`<button aria-pressed=${d.mood === m} onClick=${() => { put({ mood: m }); vibrate(12); }}><${Face} d=${{ who: 'me', g: look.me.g, wear: { coat: st.wear.me.coat }, pose: FACE[m] }} size=${52} /><small>${MOODS[m]}</small></button>`)}</div>
    <textarea class="in" rows="3" maxlength="200" aria-label="日記" placeholder="一兩句就好，例如：下雨還是去了，腿好痠" value=${d.text || ''} onChange=${e => put({ text: e.target.value.trim() })}></textarea>`;
}
// 花盆：空的、剛種下去、長葉子、長好了（葉子一直抖，土裡冒出兩隻耳朵）
const POT = ['#D98A5A', '#C97A8E', '#7FA3CC', '#8DB26A', '#B08CD0'];
const Pot = ({ i, q }) => html`<${Art} w=${100} h=${112} live=${!!q?.ripe} every=${q ? 60 : 1e9} deps=${[i, q?.no, q && Math.round(q.part * 20)]} draw=${(x, w, h, t) => {
  const c = POT[i % 5], k = q?.part || 0, X = w / 2, Y = h - 42, ripe = q?.ripe, sway = ripe ? Math.sin(t * 9) * .16 * Math.max(0, Math.sin(t * 2.1)) : Math.sin(t * 1.6) * .04;
  if (q?.r) { const g = x.createRadialGradient(X, Y - 20, 4, X, Y - 20, 48); g.addColorStop(0, 'rgba(255,236,150,.85)'); g.addColorStop(1, 'rgba(255,236,150,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  x.fillStyle = 'rgba(40,20,60,.16)'; x.beginPath(); x.ellipse(X, h - 7, 32, 6, 0, 0, 7); x.fill();
  if (k > 0 || q) { x.save(); x.translate(X, Y + 2); x.rotate(sway); const H = 8 + 38 * k; x.strokeStyle = '#5FAE5A'; x.lineWidth = 4 + k * 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(3, -H / 2, 0, -H); x.stroke(); for (const [d, y, z] of [[-1, 1, 1], [1, 1, 1], ...(k > .45 ? [[-1, .52, .72], [1, .62, .72]] : [])]) { x.save(); x.translate(0, -H * y); x.rotate(d * (y < 1 ? 1.15 : .72)); x.fillStyle = q.r ? (d < 0 ? '#FF9AC4' : '#7CC8F5') : d < 0 ? '#7CCB6E' : '#5FB95A'; x.beginPath(); x.ellipse(0, -(4 + 11 * k) * z, (3 + 6 * k) * z, (5 + 12 * k) * z, 0, 0, 7); x.fill(); x.restore(); } x.restore(); }
  x.fillStyle = '#7A4A2A'; x.beginPath(); x.ellipse(X, Y + 3, 27, 7, 0, 0, 7); x.fill(); if (ripe) for (const d of [-1, 1]) { x.save(); x.translate(X + d * 14, Y + 6 - 3 * Math.abs(Math.sin(t * 3 + d))); x.rotate(d * .22 + sway * .6); for (const [q1, a, b] of [['#A9683A', 8, 19], ['#F2C6A0', 4.4, 12]]) { x.fillStyle = q1; x.beginPath(); x.moveTo(-a, 0); x.quadraticCurveTo(-a * .5, -b, 0, -b); x.quadraticCurveTo(a * .5, -b, a, 0); x.fill(); } x.restore(); } x.fillStyle = c; x.beginPath(); x.moveTo(X - 27, Y + 6); x.lineTo(X - 20, h - 9); x.quadraticCurveTo(X, h - 2, X + 20, h - 9); x.lineTo(X + 27, Y + 6); x.quadraticCurveTo(X, Y + 16, X - 27, Y + 6); x.fill(); x.lineWidth = 6; x.strokeStyle = c; x.beginPath(); x.ellipse(X, Y + 3, 28, 7.5, 0, .1, Math.PI - .1); x.stroke(); x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.ellipse(X - 13, Y + 21, 3.4, 9, .16, 0, 7); x.fill();
}} />`;
// 走了多遠：從中大出發，大約到哪裡了
const WAY = [[1.7, '繞環校道路一圈'], [6, '中大到中壢車站'], [18, '中大到永安漁港'], [32, '中大到桃園機場來回'], [45, '中大到台北車站'], [70, '中大到台中的一半'], [130, '中大到台中'], [250, '中大到嘉義'], [330, '中大到高雄'], [430, '中大到鵝鑾鼻'], [1000, '環島一圈']];
const far = km => WAY.filter(([k]) => k <= km).at(-1);
export function Walk({ st, up, say, rw, look, go, soc, film, aim }) {
  const [view, pick] = useView(aim, 'day', 'pots', 'crew', 'road', 'book');
  const today = C.ymd(), [day, setDay] = useState(today), [on, setOn] = useState(false), [met, setMet] = useState(null), [help, setHelp] = useState(false), [shot, setShot] = useState(false), [fill, setFill] = useState(''), [cal, setCal] = useState(false), gd = garden(st), n = st.steps[day] || 0, week = Array.from({ length: 7 }, (_, i) => C.ymd(Date.now() - (6 - i) * C.DAY)), out = !week.includes(day), { crew, all, pots: pt } = rw.crew, km = gd.steps * .0007, way = far(km);
  const hop = n => C.ymd(+new Date(day + 'T12:00') + n * C.DAY), see = d => { setDay(d); document.getElementById('page')?.scrollTo(0, 0); };
  const put = (v, d = day) => { const k = Math.min(2e5, Math.max(0, Math.round(+v || 0))); up(s => { k ? s.steps[d] = k : delete s.steps[d]; }); if (k) say(flowers(k) ? `${num(k)} 步，開了 ${flowers(k)} 朵花` : `${num(k)} 步，再走一點就會開花`); };
  const start = async () => { if (!(await allow())) return say('沒有允許動作感應，就不能自己數步'); setDay(today); setOn(true); };
  const paste = async () => { try { const t = await navigator.clipboard.readText(), x = C.readMove(t.split(/[\n，、,;；](?!\d{3})/).map((t, y) => ({ t, x: 0, y, w: 1, h: .5 })), 0), v = C.readSteps(t); if (x && Object.keys(x).length > 2) { up(s => { C.putMove(s, x.d || day, x); }); return say('活動記好了'); } v ? put(v) : say('剛剛複製的東西裡沒有步數'); } catch { say('瀏覽器不讓我讀剪貼簿，直接打數字'); } };
  const sow = r => { const s = structuredClone(st), id = plant(s, rw.crew, r); if (!id) return; up(x => { x.pots = s.pots; }); vibrate(20); sfx('plant'); };
  const pluck = q => { const s = structuredClone(st), got = pull(s, q.no, today); if (!got) return; up(x => { x.pots = s.pots; x.met = s.met; }); film('pull', { id: got.id, rare: !!q.r }, () => setMet({ ...got, fresh: 1, rare: !!q.r })); };
  const back = Object.entries(st.diary).sort().reverse(), m = met && all.find(c => c.id === met.id);
  return html`<${Views} now=${view} pick=${pick} list=${[['day', 'follow', '活動'], ['pots', 'pot', '花盆', rw.crew.ripe.length], ['crew', 'smile', '小隊'], ['road', 'walk', '走過的路'], ['book', 'book', '日記']]} />
    ${view === 'day' && html`<section><div class="row between pager"><button class="btn alt icon" aria-label="前一天" onClick=${() => setDay(hop(-1))}><${Icon} n="left" size=${20} /></button><button class="daybtn" aria-expanded=${cal} onClick=${() => setCal(!cal)}><h2>${day === today ? '今天' : day === C.ymd(Date.now() - C.DAY) ? '昨天' : dayText(day)}的活動</h2><${Icon} n=${cal ? 'up' : 'down'} size=${18} /></button><button class="btn alt icon" aria-label="後一天" disabled=${day >= today} onClick=${() => setDay(hop(1))}><${Icon} n="right" size=${20} /></button></div>${day !== today && html`<button class="link" onClick=${() => setDay(today)}>回到今天</button>`}
      <div class="days7">${(out ? [...week.slice(1), day].sort() : week).map(d => html`<button key=${d} aria-pressed=${d === day} onClick=${() => setDay(d)}><small>${'日一二三四五六'[new Date(d + 'T12:00').getDay()]}</small><${Rings} x=${C.moveAt(st, d)} aim=${C.aimOf(st)} size=${32} /><b class="num">${+d.slice(8)}</b><i class=${`m${st.diary[d]?.mood || 0}`}></i></button>`)}</div>
      ${cal && html`<${MoveMonth} key=${day.slice(0, 7)} st=${st} day=${day} onPick=${setDay} />`}
      <${MoveCard} st=${st} day=${day} look=${look} onFix=${setFill} />
      <div class="row wrap"><button class="btn" onClick=${() => setShot(true)}>讀健康 App 截圖</button><button class="btn alt" onClick=${() => setFill('steps')}>${Object.keys(C.moveAt(st, day)).length ? '改這一天' : '自己填'}</button>${navigator.clipboard?.readText && html`<button class="btn alt" onClick=${paste}>貼上</button>`}<button class="link" onClick=${() => setHelp(true)}>怎麼帶進來？</button></div>
      ${day === today && html`<button class="btn big alt" onClick=${start}><${Icon} n="walk" size=${20} />帶小隊去散步（自己數步）</button>`}</section><section><${MoveGraph} st=${st} onPick=${see} /></section><section><${MoveAll} st=${st} onPick=${see} /></section>`}
    ${view === 'pots' && html`<section><div class="row between"><h2>花盆</h2><span class="seeds num"><${Seed} size=${24} rare=${0} />${pt.seeds}${pt.rainbow ? html`<${Seed} size=${28} />${pt.rainbow}` : ''}</span></div>
      <div class="pots">${Array.from({ length: pt.room }, (_, i) => { const q = pt.list[i]; return q ? html`<button key=${q.no} class=${q.ripe ? 'ripe' : ''} disabled=${!q.ripe} onClick=${() => pluck(q)}><${Pot} i=${+q.no} q=${q} />${q.ripe ? html`<b>拔起來</b>` : html`<div class="meter"><i style=${`width:${q.part * 100}%`}></i></div><small class="num">再 ${num(q.left)} 步</small>`}</button>` : html`<button key=${'e' + i} class="empty" disabled=${!pt.seeds && !pt.rainbow} onClick=${() => sow(pt.rainbow ? 1 : 0)}><${Pot} i=${i + 7} />${pt.rainbow ? html`<b>種彩虹種子</b>` : pt.seeds ? html`<b>種一顆</b>` : html`<small>沒有種子了</small>`}</button>`; })}</div>
      <p>走 ${num(SEED.grow)} 步就長好。沒走路也會長：練一天抵 ${num(SEED.train)} 步，蛋白質吃夠一天抵 ${num(SEED.food)} 步。</p>
      <details><summary>種子怎麼來、會開出誰</summary><p>一天走滿 ${num(SEED.walk)} 步一顆，有練一顆。<b>彩虹種子</b>從魔王的寶箱和松果賞來，一定是沒見過的。</p><p>會開出誰，看你吃過什麼、練過什麼、走了多遠：現在有 <b class="num">${all.filter(c => c.can).length}</b> 種可能出現，記得越多、可能的越多。遇到重複的，牠的友情會多一顆心。花盆現在 ${pt.room} 個，小隊滿 20 隻、45 隻各多一個。</p></details></section>`}
    ${view === 'crew' && html`<section><div class="row between"><h2>松鼠小隊</h2><button class="link" onClick=${() => go('dex', 'crew')}>看全部 ${crew.length}/${all.length}</button></div>${crew.length ? html`<div class="crew">${[...crew].reverse().map(c => html`<button key=${c.id} onClick=${() => setMet({ id: c.id })}><${Crew} id=${c.id} size=${74} gold=${c.hearts > 3} /><small>${c.name}</small><i class="hearts" aria-label=${`友情 ${c.hearts} 顆心`}>${'♥'.repeat(c.hearts)}<s>${'♥'.repeat(4 - c.hearts)}</s></i></button>`)}</div><p class="soft">認識之後一起走的路會變成友情，每 ${num(SEED.heart)} 步一顆心。四顆心都滿，牠會圍上金圍巾。打魔王的時候也會一起出手。</p>` : html`<p>還沒有夥伴。先去花盆種一顆種子，走一走牠就長出來了。</p>`}</section>`}
    ${view === 'road' && html`<section><div class="row between"><h2>走過的路</h2><span class="num soft">${num(Math.round(km * 10) / 10)} 公里</span></div><${Garden} list=${gd.list} huge=${gd.huge} /><p>${gd.n ? html`累積 <b class="num">${num(gd.steps)}</b> 步${way ? `，差不多是${way[1]}` : ''}。種了 <b class="num">${num(gd.n)}</b> 朵花，再 <b class="num">${HUGE - gd.n % HUGE}</b> 朵，路口就會開出一朵巨大花。` : '還沒有花。填今天的步數，第一朵就會開在擂台旁邊。'}</p><p class="soft">每 ${num(FLOWER)} 步開一朵，一天最多 30 朵，顏色跟著季節換。走滿 6,000 步，松果賞多一張籤。</p></section>`}
    ${view === 'book' && html`<section><div class="row between"><h2>${day === today ? '今天過得怎樣' : `${dayText(day)}過得怎樣`}</h2>${day !== today && html`<button class="link" onClick=${() => setDay(today)}>回到今天</button>`}</div><${Mood} key=${day} st=${st} up=${up} day=${day} look=${look} /></section>${back.length > 0 && html`<section><h2>寫過的日記</h2>${back.slice(0, 20).map(([d, x]) => html`<button class="item" key=${d} onClick=${() => { setDay(d); document.getElementById('page')?.scrollTo(0, 0); }}><b>${dayText(d)}</b><span class=${`mood m${x.mood}`}>${MOODS[x.mood]}</span>${x.text && html`<small>${x.text}</small>`}</button>`)}</section>`}`}
    ${on && html`<${Stroll} st=${st} up=${up} say=${say} look=${look} rw=${rw} onClose=${() => setOn(false)} />`}
    ${help && html`<${Link} say=${say} onClose=${() => setHelp(false)} />`}
    ${shot && html`<${HealthShot} st=${st} up=${up} soc=${soc} say=${say} go=${go} day=${day} onDone=${d => { setShot(false); setDay(d); }} onClose=${() => setShot(false)} />`}${fill && html`<${MoveFill} st=${st} up=${up} say=${say} day=${day} focus=${fill} onDone=${d => { setFill(''); setDay(d); }} onClose=${() => setFill('')} />`}
    ${m && html`<${Mate} st=${st} rw=${rw} m=${m} fresh=${met.fresh} again=${met.again} rare=${met.rare} onClose=${() => setMet(null)} />`}`;
}
// 手機的健康 App 怎麼接過來。網頁讀不到健康資料，所以靠捷徑複製、截圖或自己填
function Link({ say, onClose }) {
  const ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent)), url = `${location.origin}${location.pathname}#steps=`;
  const a = html`<h3>iPhone：做一個捷徑，按一下就帶進來</h3><ol class="how"><li>打開「捷徑」App，按右上角 ＋。</li><li>加入動作「<b>尋找健康樣本</b>」：類型選<b>步數</b>，再加一條「開始日期 是 今天」。</li><li>加入動作「<b>計算統計資料</b>」：選<b>總和</b>。</li><li>加入動作「<b>拷貝到剪貼簿</b>」。</li><li>存起來，加到主畫面，或設成輕點手機背面兩下。</li></ol><p>之後按一下捷徑，回到這裡按「貼上步數」就好。第一次執行，iPhone 會問你要不要讓捷徑讀健康資料。</p>`;
  const b = html`<h3>Android：截圖就讀得到</h3><p>打開三星健康、Google Health 這類 App 的「每日活動」或步數頁，截圖，回到這裡按「讀健康 App 截圖」。步數、活動時間、消耗的熱量、距離會一起讀，看過再存。截圖只在這台裝置裡讀，不會上傳。</p>`;
  return html`<${Sheet} title="從健康 App 帶步數進來" onClose=${onClose}>${ios ? [a, b] : [b, a]}<h3>為什麼不能直接連</h3><p>這是網頁，不是從商店下載的 App。iPhone 的「健康」和 Android 的「健康資料同步」只開放給商店裡的 App；Google 給網站用的健康介面，要通過它的隱私和安全審查才能用。之後如果做成商店版，就能自動讀了。</p><details><summary>會做捷徑的人：也可以直接開網址</summary><p>打開 <code>${url}8421</code> 就會把今天的步數記成 8,421。這個方法會在 Safari 打開，加到主畫面的版本要登入同一個帳號才會同步過去。</p><button class="btn alt" onClick=${() => navigator.clipboard.writeText(url).then(() => say('複製好了'), () => say('複製不了，手動打一下'))}>複製網址</button></details><//>`;
}
// 一整片花圃，大約種了多少一眼看得出來
const Garden = ({ list, huge }) => html`<${Art} w=${440} h=${130} every=${90} deps=${[JSON.stringify(list), huge]} label="你種的花" draw=${(x, w, h, t) => {
  x.fillStyle = '#A7DDA0'; x.beginPath(); x.roundRect(0, 0, w, h, 16); x.fill(); x.fillStyle = '#97D187'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(rand(i) * w, rand(i + 4) * h, 46, 15, 0, 0, 7); x.fill(); }
  const all = list.flatMap(q => Array.from({ length: q.n }, (_, i) => q.hues[i % 3])).slice(-260), at = all.map((c, i) => ({ c, i, x: 12 + rand(i + 1) * (w - 24), y: 22 + rand(i * 3 + 5) * (h - 28) })); for (let k = 0; k < Math.min(6, huge); k++) at.push({ big: 1, c: all.at(-1 - k), i: k, x: 40 + k * 72, y: 96 + (k % 2) * 22 });
  for (const f of at.sort((a, b) => a.y - b.y)) { x.save(); x.translate(f.x, f.y); x.rotate(Math.sin(t * 1.4 + f.i) * .06); f.big ? T.put(x, T.sprite(`giant-${f.c}`, 60, 78, 30, 70, 2, 'day', () => T.giant(f.c)), 0, 0, 1) : T.put(x, T.sprite(`bloom-${f.c}-${f.i % 3}`, 16, 18, 8, 15, 3, 'day', () => T.bloom(f.c, f.i % 3)), 0, 0, 1.3); x.restore(); }
}} />`;
