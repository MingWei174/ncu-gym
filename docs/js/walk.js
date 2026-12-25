// 散步頁：步數、路邊的花、松鼠小隊、日記。哪一天都可以回去補
import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { crewStill } from './crew.js';
import { Crew } from './dex.js';
import { Face, still } from './doll.js';
import { CREW, FLOWER, flowers, garden, HUGE, hues, MOODS, stepper } from './life.js';
import { dayText, num } from './log.js';
import * as T from './town.js';
import { Art, Bars, Icon, Sheet, vibrate } from './ui.js';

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
  const [n, setN] = useState(0), [quiet, setQuiet] = useState(false), saved = useRef(0), now = useRef(0), day = useRef(C.ymd()).current;
  const keep = () => { const k = now.current - saved.current; if (k > 0) { saved.current = now.current; up(s => { s.steps[day] = Math.min(2e5, (s.steps[day] || 0) + k); }); } };
  useEffect(() => {
    let lock, seen = false; const count = stepper(), on = e => { const a = e.accelerationIncludingGravity; if (a?.x == null) return; seen = true; now.current = count(Math.hypot(a.x, a.y, a.z), performance.now()); setN(now.current); if (now.current - saved.current >= 50) keep(); }, awake = () => document.hidden || navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {});
    addEventListener('devicemotion', on); awake(); document.addEventListener('visibilitychange', awake); const t = setTimeout(() => seen || setQuiet(true), 2500); return () => { removeEventListener('devicemotion', on); document.removeEventListener('visibilitychange', awake); clearTimeout(t); lock?.release(); };
  }, []);
  const total = (st.steps[day] || 0) + n - saved.current, bloom = flowers(total) - flowers((st.steps[day] || 0) - saved.current), end = () => { keep(); say(now.current ? `走了 ${num(now.current)} 步${bloom ? `，種了 ${bloom} 朵花` : ''}` : '下次再走'); onClose(); };
  return html`<${Sheet} title="散步中" onClose=${end}><div class="stroll"><${Art} w=${SPACE} h=${300} live every=${40} deps=${[bloom]} draw=${(x, w, h, t) => drawStroll(x, w, h, t, { ...look, crew: rw.crew.crew.map(c => c.id).slice(-7), list: [...garden(st).list.slice(-4), { n: bloom, hues: hues(day) }], tone: T.toneAt(new Date().getHours()) })} /></div>
    <p class="steps"><b class="num">${num(n)}</b> 步</p><p>${quiet ? '這台裝置沒有給動作感應的資料，數不到步。可以用手機打開，或直接填手機顯示的步數。' : `今天一共 ${num(total)} 步，再 ${FLOWER - total % FLOWER} 步開下一朵花。`}</p><p class="soft">螢幕要亮著、停在這一頁才數得到，看路比看螢幕重要。回家以後填手機上的總步數會更準。</p><button class="btn big" onClick=${e => e.target.closest('dialog').close()}>走完了</button><//>`;
}
// iPhone 要在按下去的當下問能不能用動作感應
const allow = async () => { try { return !window.DeviceMotionEvent?.requestPermission || await DeviceMotionEvent.requestPermission() === 'granted'; } catch { return false; } };

const FACE = ['', 'tired', 'think', 'idle', 'peace', 'cheer'];
export function Mood({ st, up, day, look }) {
  const d = st.diary[day] || {}, put = x => up(s => { const n = { mood: 3, text: '', ...s.diary[day], ...x }; s.diary[day] = n; });
  return html`<div class="moods" role="group" aria-label="心情">${[1, 2, 3, 4, 5].map(m => html`<button aria-pressed=${d.mood === m} onClick=${() => { put({ mood: m }); vibrate(12); }}><${Face} d=${{ ...look.me, wear: { coat: st.wear.me.coat }, pose: FACE[m] }} size=${52} /><small>${MOODS[m]}</small></button>`)}</div>
    <textarea class="in" rows="3" maxlength="200" aria-label="日記" placeholder="一兩句就好，例如：下雨還是去了，腿好痠" value=${d.text || ''} onChange=${e => put({ text: e.target.value.trim() })}></textarea>`;
}
function Bud({ onClick, name }) {
  return html`<button class="bud" onClick=${onClick} aria-label=${`把${name}拔起來`}><${Art} w=${80} h=${84} live every=${50} draw=${(x, w, h, t) => { const s = Math.sin(t * 5) * .1; x.fillStyle = '#A87848'; x.beginPath(); x.ellipse(w / 2, h - 12, 27, 10, 0, 0, 7); x.fill(); x.fillStyle = '#8A5E34'; x.beginPath(); x.ellipse(w / 2, h - 14, 17, 6, 0, 0, 7); x.fill(); x.save(); x.translate(w / 2, h - 14); x.rotate(s); x.strokeStyle = '#5FAE5A'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -28); x.stroke(); for (const k of [-1, 1]) { x.save(); x.translate(0, -28); x.rotate(k * .75); x.fillStyle = k < 0 ? '#7CCB6E' : '#5FB95A'; x.beginPath(); x.ellipse(0, -13, 8, 15, 0, 0, 7); x.fill(); x.restore(); } x.restore(); }} /><b>拔起來</b></button>`;
}
export function Walk({ st, up, say, rw, look, go }) {
  const today = C.ymd(), [day, setDay] = useState(today), [on, setOn] = useState(false), [met, setMet] = useState(''), gd = garden(st), n = st.steps[day] || 0, week = Array.from({ length: 7 }, (_, i) => C.ymd(Date.now() - (6 - i) * C.DAY)), out = !week.includes(day), { crew, ripe, all } = rw.crew;
  const put = v => { const k = Math.min(2e5, Math.max(0, Math.round(+v || 0))); up(s => { k ? s.steps[day] = k : delete s.steps[day]; }); if (k) say(flowers(k) ? `${num(k)} 步，開了 ${flowers(k)} 朵花` : `${num(k)} 步，再走一點就會開花`); };
  const start = async () => { if (!(await allow())) return say('沒有允許動作感應，就不能自己數步'); setDay(today); setOn(true); };
  const pluck = c => { up(s => { s.met[c.id] = today; }); vibrate([20, 40, 20, 40, 60]); setMet(c.id); }, last30 = Array.from({ length: 30 }, (_, i) => C.ymd(Date.now() - (29 - i) * C.DAY)).map(d => ({ label: `${+d.slice(8)}`, name: dayText(d), v: st.steps[d] || 0 })), back = Object.entries(st.diary).sort().reverse();
  return html`${ripe.length > 0 && html`<section><h2>冒出 ${ripe.length} 株芽</h2><p>底下有松鼠。點一下拔起來，牠就會加入小隊。</p><div class="buds">${ripe.slice(0, 8).map(c => html`<${Bud} key=${c.id} name=${c.name} onClick=${() => pluck(c)} />`)}</div>${ripe.length > 8 && html`<button class="link" onClick=${() => { up(s => { for (const c of ripe) s.met[c.id] = today; }); say(`${ripe.length} 隻都加入了`); vibrate([20, 40, 20, 40, 60]); }}>全部拔起來</button>`}</section>`}
    <section><div class="row between"><h2>${day === today ? '今天' : dayText(day)}</h2><label class="btn alt pickday">選日子<input type="date" max=${today} value=${day} onChange=${e => e.target.value && e.target.value <= today && setDay(e.target.value)} /></label></div>
      <div class="days7">${(out ? [...week.slice(1), day].sort() : week).map(d => html`<button key=${d} aria-pressed=${d === day} onClick=${() => setDay(d)}><small>${'日一二三四五六'[new Date(d + 'T12:00').getDay()]}</small><b class="num">${+d.slice(8)}</b><i class=${`m${st.diary[d]?.mood || 0}`}></i><small class="num">${st.steps[d] ? `${(st.steps[d] / 1e3).toFixed(1)}k` : '－'}</small></button>`)}</div>
      <form class="row" onSubmit=${e => { e.preventDefault(); put(new FormData(e.target).get('n')); document.activeElement?.blur(); }}><label class="grow f">走了幾步<input key=${day + n} class="num" name="n" type="number" min="0" max="200000" inputmode="numeric" placeholder="照手機的健康 App 填" defaultValue=${n || ''} /></label><button class="btn">存</button></form>
      ${day === today && html`<button class="btn big alt" onClick=${start}><${Icon} n="walk" size=${20} />帶小隊去散步（自己數步）</button>`}<p class="soft">每 ${num(FLOWER)} 步在路邊開一朵花，一天最多 30 朵；顏色跟著季節換。走 6,000 步，松果賞多一張籤。</p>
      <h3>${day === today ? '今天過得怎樣' : '這天過得怎樣'}</h3><${Mood} key=${day} st=${st} up=${up} day=${day} look=${look} /></section>
    <section><div class="row between"><h2>路邊的花</h2><span class="num soft">${num(gd.n)} 朵</span></div><${Garden} list=${gd.list} huge=${gd.huge} /><p>${gd.n ? html`累積走了 <b class="num">${num(gd.steps)}</b> 步。再 <b class="num">${HUGE - gd.n % HUGE}</b> 朵，路口就會開出一朵巨大花。` : '還沒有花。填今天的步數，第一朵就會開在擂台旁邊。'}</p></section>
    <section><div class="row between"><h2>松鼠小隊</h2><button class="link" onClick=${() => go('dex', 'crew')}>看全部 ${crew.length}/${all.length}</button></div>${crew.length ? html`<div class="crew">${[...crew].reverse().slice(0, 12).map(c => html`<button key=${c.id} onClick=${() => setMet(c.id)}><${Crew} id=${c.id} size=${74} /><small>${c.name}</small></button>`)}</div><p class="soft">會跟著你在擂台旁邊散步，打魔王的時候也會一起出手。</p>` : html`<p>還沒有夥伴。吃過的東西、練的時間、走的路都會讓牠們冒出來，先記一餐試試看。</p>`}</section>
    <section><${Bars} name="最近 30 天的步數" unit="步" color="var(--green)" rows=${last30} /></section>
    ${back.length > 0 && html`<section><h2>日記</h2>${back.slice(0, 20).map(([d, x]) => html`<button class="item" key=${d} onClick=${() => { setDay(d); document.getElementById('page')?.scrollTo(0, 0); }}><b>${dayText(d)}</b><span class=${`mood m${x.mood}`}>${MOODS[x.mood]}</span>${x.text && html`<small>${x.text}</small>`}</button>`)}</section>`}
    ${on && html`<${Stroll} st=${st} up=${up} say=${say} look=${look} rw=${rw} onClose=${() => setOn(false)} />`}
    ${met && html`<${Sheet} title=${CREW[met].name} onClose=${() => setMet('')}><div class="sky pop-in"><${Art} w=${300} h=${190} live every=${40} deps=${[met]} label=${CREW[met].name} draw=${(x, w, h, t) => T.put(x, crewStill(met, { h: 170, res: 3, t }), w / 2, h - 14)} /></div><p>${st.met[met] === today ? '加入小隊了！' : `${st.met[met]?.replaceAll('-', '/')} 入隊。`}因為你${CREW[met].how}。</p><//>`}`;
}
// 一整片花圃，大約種了多少一眼看得出來
const Garden = ({ list, huge }) => html`<${Art} w=${440} h=${130} every=${90} deps=${[JSON.stringify(list), huge]} label="你種的花" draw=${(x, w, h, t) => {
  x.fillStyle = '#A7DDA0'; x.beginPath(); x.roundRect(0, 0, w, h, 16); x.fill(); x.fillStyle = '#97D187'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(rand(i) * w, rand(i + 4) * h, 46, 15, 0, 0, 7); x.fill(); }
  const all = list.flatMap(q => Array.from({ length: q.n }, (_, i) => q.hues[i % 3])).slice(-260), at = all.map((c, i) => ({ c, i, x: 12 + rand(i + 1) * (w - 24), y: 22 + rand(i * 3 + 5) * (h - 28) })); for (let k = 0; k < Math.min(6, huge); k++) at.push({ big: 1, c: all.at(-1 - k), i: k, x: 40 + k * 72, y: 96 + (k % 2) * 22 });
  for (const f of at.sort((a, b) => a.y - b.y)) { x.save(); x.translate(f.x, f.y); x.rotate(Math.sin(t * 1.4 + f.i) * .06); f.big ? T.put(x, T.sprite(`giant-${f.c}`, 60, 78, 30, 70, 2, 'day', () => T.giant(f.c)), 0, 0, 1) : T.put(x, T.sprite(`bloom-${f.c}-${f.i % 3}`, 16, 18, 8, 15, 3, 'day', () => T.bloom(f.c, f.i % 3)), 0, 0, 1.3); x.restore(); }
}} />`;
