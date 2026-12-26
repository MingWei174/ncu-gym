// 每天的活動：三個圈（步數、活動時間、活動消耗）、整個月的月曆、近三十天的圖。數字從健康 App 的截圖、貼上的文字或自己填來；規則在 core.js 的 MOVE
import { html, useMemo, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { Face } from './doll.js';
import { dayText, num, Pager } from './log.js';
import { AI } from './quick.js';
import * as S from './social.js';
import { Bars, Sheet, Shot, vibrate } from './ui.js';

const HUE = { steps: '#2F9E5B', min: '#2F7FD8', kcal: '#E8692E', burn: '#A8542A', km: '#7A3B9A' }, show = (k, v) => (v == null ? '－' : k === 'km' ? `${v}` : num(v)), full = (st, x) => C.RINGS.every(k => x[k] >= C.aimOf(st)[k]);
// 三個圈，外圈是步數，走滿一圈就是達到目標
export const Rings = ({ x, aim, size = 34 }) => html`<svg class="rings" width=${size} height=${size} viewBox="0 0 100 100" aria-hidden="true">${C.RINGS.map((k, i) => { const r = 44 - i * 13, L = 2 * Math.PI * r, p = Math.min(1, (x[k] || 0) / aim[k]); return html`<g key=${k} transform="rotate(-90 50 50)" fill="none" stroke=${HUE[k]} stroke-width="10"><circle cx="50" cy="50" r=${r} opacity=".2" />${p > 0 && html`<circle cx="50" cy="50" r=${r} stroke-linecap="round" stroke-dasharray=${`${L * p} ${L}`} />`}</g>`; })}</svg>`;

export function MoveCard({ st, day, look }) {
  const x = C.moveAt(st, day), aim = C.aimOf(st), done = full(st, x);
  if (!Object.keys(x).length) return html`<div class="move none"><${Rings} x=${{}} aim=${aim} size=${84} /><p>${day === C.ymd() ? '今天' : '這天'}還沒有活動紀錄。讀一張健康 App 的截圖，或自己填。</p></div>`;
  return html`<div class="move"><div class="ring3"><${Rings} x=${x} aim=${aim} size=${126} /><span><${Face} d=${{ ...look.me, bg: '', title: '', pose: done ? 'cheer' : 'idle' }} size=${34} /></span></div>
      <ul>${C.RINGS.map(k => html`<li key=${k} style=${`--c:${HUE[k]}`}><small>${C.MOVE[k][0]}</small><p class="num"><b>${show(k, x[k])}</b> / ${num(aim[k])} ${C.MOVE[k][1]}</p></li>`)}</ul>
      <p class="num more">${['burn', 'km'].map(k => html`<span key=${k}><small>${k === 'burn' ? '整天總消耗' : '走跑距離'}</small><b>${show(k, x[k])}</b> ${C.MOVE[k][1]}</span>`)}</p>${done && html`<p class="all">三個圈都滿了</p>`}</div>`;
}

// 讀到的（或空白的）先給你看過、改過再存。rows：一天一列 { d, steps, min, kcal, burn, km }
export function MoveForm({ st, up, say, rows, day, onDone, children }) {
  const save = e => { e.preventDefault(); const f = new FormData(e.target), v = (k, i) => f.get(k + i); up(s => { rows.forEach((r, i) => C.putMove(s, v('d', i), { ...Object.fromEntries(Object.keys(C.MOVE).map(k => [k, v(k, i)])), goal: r.goal })); }); vibrate(20); say(rows.length > 1 ? `${rows.length} 天的活動記好了` : `${dayText(v('d', 0))}的活動記好了`); onDone(v('d', 0)); };
  return html`<form onSubmit=${save}>${rows.map((r, i) => html`<fieldset class="grid2" key=${i}><label class="f full">哪一天<input type="date" name=${`d${i}`} required max=${C.ymd()} defaultValue=${r.d || day} /></label>${Object.entries(C.MOVE).map(([k, [name, unit, lo, hi, p]]) => html`<label class="f" key=${k}>${name}（${unit}）<input class="num" type="number" name=${k + i} min=${lo} max=${hi} step=${p ? '0.01' : '1'} inputmode=${p ? 'decimal' : 'numeric'} placeholder="沒有就空著" defaultValue=${r[k] ?? ''} /></label>`)}</fieldset>`)}<button class="btn big">存起來</button>${children}</form>`;
}
// 健康 App 截圖：先在這台裝置裡讀，不用登入也不會傳出去；讀不到才問要不要用 AI
export function HealthShot({ st, up, soc, say, go, day, onDone, onClose }) {
  const [file, setFile] = useState(null), [rows, setRows] = useState(null), [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const read = async (job, none) => { setBusy(true); try { const got = (await job()).filter(Boolean); setRows(got.length ? got : [{}]); setNote(got.length ? '跟截圖對一下，不對可以直接改。' : none); } catch (e) { console.warn(e); setRows([{}]); setNote(e.say || '讀不出來，先自己填。'); } finally { setBusy(false); } };
  const here = f => { setFile(f); read(async () => [await (await import('./ocr.js')).readHealth(f)], '這張讀不到數字，先自己填，或換一張。'); }, ask = () => { if (!soc.user) { onClose(); return go('friends'); } up(s => { s.ai = true; }); read(() => S.steps(file), 'AI 也沒看到活動的數字，先自己填。'); };
  return html`<${Sheet} title="讀健康 App 截圖" onClose=${onClose}>${busy ? html`<p class="btn big wait" role="status">讀取中，通常不到 10 秒</p><p class="soft">第一次會先下載約 6 MB 的辨識程式，會久一點。</p>`
    : rows ? html`<p>${note}</p><${MoveForm} key=${JSON.stringify(rows)} st=${st} up=${up} say=${say} rows=${rows} day=${day} onDone=${onDone}><div class="row wrap"><button type="button" class="btn alt" onClick=${() => { setRows(null); setFile(null); }}>換一張</button>${AI && file && html`<button type="button" class="btn alt" onClick=${ask}>${!soc.user ? '登入後用 AI 讀' : st.ai ? '改用 AI 讀' : '我滿 18 歲，同意用 AI 讀'}</button>`}</div>${AI && file && html`<p class="soft">一次好幾天的長條圖，用 AI 讀比較準。AI 會把截圖傳給 Google（Gemini 免費版），可能用來改進產品，也可能有真人看到，先把名字裁掉。</p>`}<//>`
    : html`<p>打開健康 App 的「每日活動」或步數頁，截圖，再選那一張。步數、活動時間、消耗熱量、距離都會讀，看得到幾樣就讀幾樣。</p><${Shot} big album onFile=${here} /><p class="soft">在這台裝置裡讀，不會上傳，也不用登入。</p>`}<//>`;
}
export const MoveFill = ({ st, up, say, day, onDone, onClose }) => html`<${Sheet} title="自己填" onClose=${onClose}><${MoveForm} st=${st} up=${up} say=${say} rows=${[{ d: day, ...C.moveAt(st, day) }]} day=${day} onDone=${onDone} /><//>`;

// 一整個月：每天一組小圈圈，點哪天就看哪天
export function MoveMonth({ st, day, onPick }) {
  const at = new Date(day + 'T12:00'), today = new Date(), [back, setBack] = useState((today.getFullYear() - at.getFullYear()) * 12 + today.getMonth() - at.getMonth()), a = new Date(today.getFullYear(), today.getMonth() - back, 1), n = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate(), aim = C.aimOf(st), days = Array.from({ length: n }, (_, i) => C.ymd(new Date(a.getFullYear(), a.getMonth(), i + 1, 12))), list = days.map(d => C.moveAt(st, d)), first = useMemo(() => [...Object.keys(st.steps), ...Object.keys(st.move)].sort()[0], [st.steps, st.move]), sum = k => list.reduce((v, x) => v + (x[k] || 0), 0), walked = list.filter(x => x.steps).length;
  return html`<${Pager} title=${`${a.getFullYear()} 年 ${a.getMonth() + 1} 月`} more=${first < days[0]} back=${back} onMove=${setBack} />
    <p class="num sums"><span>一共 <b>${num(sum('steps'))}</b> 步</span><span>平均一天 <b>${num(Math.round(sum('steps') / (walked || 1)))}</b></span>${sum('km') > 0 && html`<span><b>${num(Math.round(sum('km') * 10) / 10)}</b> 公里</span>`}<span>三圈都滿 <b>${list.filter(x => full(st, x)).length}</b> 天</span></p>
    <div class="cal ringcal">${[...'一二三四五六日'].map(x => html`<b>${x}</b>`)}${Array.from({ length: (a.getDay() + 6) % 7 }, () => html`<span></span>`)}${days.map((d, i) => { const x = list[i]; return html`<button key=${d} disabled=${d > C.ymd()} aria-pressed=${d === day} aria-label=${`${dayText(d)}，${Object.keys(x).length ? Object.keys(C.MOVE).filter(k => x[k]).map(k => `${C.MOVE[k][0]} ${show(k, x[k])} ${C.MOVE[k][1]}`).join('、') : '沒有紀錄'}`} onClick=${() => onPick(d)}><${Rings} x=${x} aim=${aim} size=${36} /><small class="num">${i + 1}</small></button>`; })}</div>`;
}
export function MoveGraph({ st }) {
  const [k, setK] = useState('steps'), [name, unit] = C.MOVE[k], rows = Array.from({ length: 30 }, (_, i) => C.ymd(Date.now() - (29 - i) * C.DAY)).map(d => ({ label: `${+d.slice(8)}`, name: dayText(d), v: C.moveAt(st, d)[k] || 0 }));
  return html`<div class="chips">${Object.entries(C.MOVE).map(([q, [t]]) => html`<button class="chip" key=${q} aria-pressed=${q === k} onClick=${() => setK(q)}>${t}</button>`)}</div><${Bars} key=${k} name=${`最近 30 天的${name}`} unit=${unit} goal=${C.RINGS.includes(k) ? C.aimOf(st)[k] : 0} color=${HUE[k]} rows=${rows} />`;
}
