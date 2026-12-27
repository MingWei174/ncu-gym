// 每天的活動：三個圈（步數、活動時間、活動消耗）、整個月的月曆、近三十天的圖。數字從健康 App 的截圖、貼上的文字或自己填來；規則在 core.js 的 MOVE
import { html, useMemo, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { flowers } from './life.js';
import { Face } from './doll.js';
import { dayText, num, Pager } from './log.js';
import { AI } from './quick.js';
import * as S from './social.js';
import { Bars, Sheet, Shot, ticks, vibrate } from './ui.js';

const HUE = { steps: '#2F9E5B', min: '#2F7FD8', kcal: '#E8692E', burn: '#A8542A', km: '#7A3B9A' }, show = (k, v) => (v == null ? '－' : k === 'km' ? `${v}` : num(v)), full = (st, x) => C.RINGS.every(k => x[k] >= C.aimOf(st)[k]);
// 三個圈，外圈是步數，走滿一圈就是達到目標
export const Rings = ({ x, aim, size = 34 }) => html`<svg class="rings" width=${size} height=${size} viewBox="0 0 100 100" aria-hidden="true">${C.RINGS.map((k, i) => { const r = 44 - i * 13, L = 2 * Math.PI * r, p = Math.min(1, (x[k] || 0) / aim[k]); return html`<g key=${k} transform="rotate(-90 50 50)" fill="none" stroke=${HUE[k]} stroke-width="10"><circle cx="50" cy="50" r=${r} opacity=".2" />${p > 0 && html`<circle cx="50" cy="50" r=${r} stroke-linecap="round" stroke-dasharray=${`${L * p} ${L}`} />`}</g>`; })}</svg>`;

// 某一天的五項：每個數字都點得進去改，還沒記的點了就填
export function MoveCard({ st, day, look, onFix }) {
  const x = C.moveAt(st, day), aim = C.aimOf(st), done = full(st, x), has = Object.keys(x).length > 0, row = (k, goal) => html`<button key=${k} style=${`--c:${HUE[k]}`} aria-label=${`${C.MOVE[k][0]}${x[k] == null ? '還沒記，點一下填' : ` ${show(k, x[k])} ${C.MOVE[k][1]}，點一下修改`}`} onClick=${() => onFix(k)}><small>${C.MOVE[k][0]}</small><p class="num"><b>${show(k, x[k])}</b> ${goal ? `/ ${num(aim[k])} ` : ''}${C.MOVE[k][1]}</p><i>${x[k] == null ? '填' : '改'}</i></button>`;
  return html`<div class="move"><div class="ring3"><${Rings} x=${x} aim=${aim} size=${126} /><span><${Face} d=${{ ...look.me, bg: '', title: '', pose: done ? 'cheer' : 'idle' }} size=${34} /></span></div><div class="mv">${C.RINGS.map(k => row(k, 1))}</div><div class="mv two">${row('burn')}${row('km')}</div>
      <p class=${done ? 'all' : 'say'}>${done ? '三個圈都滿了' : has ? `${flowers(x.steps || 0) ? `走的路開了 ${flowers(x.steps)} 朵花。` : ''}哪個數字不對，點它就能改。` : `${day === C.ymd() ? '今天' : '這天'}還沒有活動紀錄。點數字自己填，或讀一張健康 App 的截圖。`}</p></div>`;
}

// 讀到的（或空白的）先給你看過、改過再存。rows：一天一列 { d, steps, min, kcal, burn, km }
export function MoveForm({ st, up, say, rows, day, onDone, focus, children }) {
  const save = e => { e.preventDefault(); const f = new FormData(e.target), v = (k, i) => f.get(k + i); up(s => { rows.forEach((r, i) => C.putMove(s, v('d', i), { ...Object.fromEntries(Object.keys(C.MOVE).map(k => [k, v(k, i)])), goal: r.goal })); }); vibrate(20); say(rows.length > 1 ? `${rows.length} 天的活動記好了` : `${dayText(v('d', 0))}的活動記好了`); onDone(v('d', 0)); };
  return html`<form onSubmit=${save}>${rows.map((r, i) => html`<fieldset class="grid2" key=${i}><label class="f full">哪一天<input type="date" name=${`d${i}`} required max=${C.ymd()} defaultValue=${r.d || day} /></label>${Object.entries(C.MOVE).map(([k, [name, unit, lo, hi, p]]) => html`<label class="f" key=${k}>${name}（${unit}）<input class="num" type="number" name=${k + i} min=${lo} max=${hi} step=${p ? '0.01' : '1'} inputmode=${p ? 'decimal' : 'numeric'} placeholder="沒有就空著" defaultValue=${r[k] ?? ''} autofocus=${k === focus} onFocus=${e => k === focus && e.target.select()} /></label>`)}</fieldset>`)}<button class="btn big">存起來</button>${children}</form>`;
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
export function MoveFill({ st, up, say, day, focus, onDone, onClose }) {
  const x = C.moveAt(st, day), wipe = () => { up(s => { C.putMove(s, day, Object.fromEntries(Object.keys(C.MOVE).map(k => [k, '']))); }); say(`${dayText(day)}的活動清掉了`); onDone(day); };
  return html`<${Sheet} title=${Object.keys(x).length ? '改這一天的數字' : '自己填'} onClose=${onClose}><${MoveForm} st=${st} up=${up} say=${say} rows=${[{ d: day, ...x }]} day=${day} focus=${focus} onDone=${onDone}>${Object.keys(x).length > 0 && html`<button type="button" class="link" onClick=${wipe}>這一天的活動全部清掉</button>`}<//><//>`;
}

// 一整個月：每天一組小圈圈，點哪天就看哪天
export function MoveMonth({ st, day, onPick }) {
  const at = new Date(day + 'T12:00'), today = new Date(), [back, setBack] = useState((today.getFullYear() - at.getFullYear()) * 12 + today.getMonth() - at.getMonth()), a = new Date(today.getFullYear(), today.getMonth() - back, 1), n = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate(), aim = C.aimOf(st), days = Array.from({ length: n }, (_, i) => C.ymd(new Date(a.getFullYear(), a.getMonth(), i + 1, 12))), list = days.map(d => C.moveAt(st, d)), first = useMemo(() => [...Object.keys(st.steps), ...Object.keys(st.move)].sort()[0], [st.steps, st.move]), sum = k => list.reduce((v, x) => v + (x[k] || 0), 0), walked = list.filter(x => x.steps).length;
  return html`<${Pager} title=${`${a.getFullYear()} 年 ${a.getMonth() + 1} 月`} more=${first < days[0]} back=${back} onMove=${setBack} />
    <p class="num sums"><span>一共 <b>${num(sum('steps'))}</b> 步</span><span>平均一天 <b>${num(Math.round(sum('steps') / (walked || 1)))}</b></span>${sum('km') > 0 && html`<span><b>${num(Math.round(sum('km') * 10) / 10)}</b> 公里</span>`}<span>三圈都滿 <b>${list.filter(x => full(st, x)).length}</b> 天</span></p>
    <div class="cal ringcal">${[...'一二三四五六日'].map(x => html`<b>${x}</b>`)}${Array.from({ length: (a.getDay() + 6) % 7 }, () => html`<span></span>`)}${days.map((d, i) => { const x = list[i]; return html`<button key=${d} disabled=${d > C.ymd()} aria-pressed=${d === day} aria-label=${`${dayText(d)}，${Object.keys(x).length ? Object.keys(C.MOVE).filter(k => x[k]).map(k => `${C.MOVE[k][0]} ${show(k, x[k])} ${C.MOVE[k][1]}`).join('、') : '沒有紀錄'}`} onClick=${() => onPick(d)}><${Rings} x=${x} aim=${aim} size=${36} /><small class="num">${i + 1}</small></button>`; })}</div>`;
}
export function MoveGraph({ st, onPick }) {
  const [k, setK] = useState('steps'), [on, setOn] = useState(''), [name, unit] = C.MOVE[k], days = Array.from({ length: 30 }, (_, i) => C.ymd(Date.now() - (29 - i) * C.DAY)), rows = days.map(d => ({ label: `${+d.slice(8)}`, name: dayText(d), v: C.moveAt(st, d)[k] || 0 }));
  return html`<div class="chips">${Object.entries(C.MOVE).map(([q, [t]]) => html`<button class="chip" key=${q} aria-pressed=${q === k} onClick=${() => setK(q)}>${t}</button>`)}</div><${Bars} key=${k} name=${`最近 30 天的${name}`} unit=${unit} goal=${C.RINGS.includes(k) ? C.aimOf(st)[k] : 0} color=${HUE[k]} rows=${rows} onPick=${i => setOn(days[i] || '')} />${on && html`<button class="link" onClick=${() => onPick(on)}>看 ${dayText(on)}這一天</button>`}`;
}
// 從第一天到現在的總覽：五項疊成五排，用同一條時間軸。點一格，五項那段時間的數字一起出來
const PER = { day: '一天一格', week: '一週一格，數字是平均一天', month: '一個月一格，數字是平均一天' }, md = d => `${+d.slice(5, 7)}/${+d.slice(8)}`;
export function MoveAll({ st, onPick }) {
  const a = useMemo(() => C.moveAll(st), [st.steps, st.move, st.aim, st.since]), [over, setOver] = useState(null), [pin, setPin] = useState(null), at = over ?? pin, { rows, step } = a, aim = C.aimOf(st), W = 340, L = 34, R = 4, gap = (W - L - R) / rows.length, w = Math.max(1, Math.min(22, gap * .72)), cur = rows[at], when = r => (step === 'day' ? dayText(r.d) : step === 'week' ? `${md(r.d)}～${md(r.to)}` : `${+r.d.slice(0, 4)} 年 ${+r.d.slice(5, 7)} 月`);
  const hover = e => { const b = e.currentTarget.getBoundingClientRect(); (e.type === 'click' ? setPin : setOver)(Math.min(rows.length - 1, Math.max(0, Math.floor(((e.clientX - b.left) / b.width * W - L) / gap)))); }, every = Math.ceil(rows.length / 6);
  if (!a.days) return html`<h2>從第一天到現在</h2><p>還沒有活動紀錄。記了第一天，這裡就會開始長出來。</p>`;
  const months = Object.values(Object.keys({ ...st.steps, ...st.move }).reduce((o, d) => { const r = (o[d.slice(0, 7)] ||= { m: d.slice(0, 7), n: 0 }), x = C.moveAt(st, d); r.n++; for (const k in x) r[k] = (r[k] || 0) + x[k]; return o; }, {})).sort((p, q) => (p.m < q.m ? 1 : -1));
  return html`<h2>從第一天到現在</h2><p class="num sums"><span>${a.first.replaceAll('-', '/')} 開始，第 <b>${num(a.n)}</b> 天</span><span>記了 <b>${num(a.days)}</b> 天</span><span>一共 <b>${num(a.sum.steps)}</b> 步</span>${a.sum.km > 0 && html`<span><b>${num(Math.round(a.sum.km * 10) / 10)}</b> 公里</span>`}<span>三圈都滿 <b>${a.full}</b> 天</span></p>
    <div class="row between wrap allpick"><span class="num">${cur ? html`<b>${when(cur)}</b>${step !== 'day' ? `　記了 ${cur.n} 天` : ''}` : html`<span class="soft">${PER[step]}。點圖看那段時間</span>`}</span>${cur?.last && html`<button class="link" onClick=${() => onPick(cur.last)}>${step === 'day' ? '看這一天' : `看 ${dayText(cur.last)}`}</button>`}</div>
    ${Object.entries(C.MOVE).map(([k, [name, unit]], i, list) => {
      const H = i === list.length - 1 ? 74 : 56, B = i === list.length - 1 ? 20 : 4, goal = C.RINGS.includes(k) ? aim[k] : 0, top = Math.max(goal * 1.1, 1, ...rows.map(r => r[k] || 0)) * 1.05, Y = v => 5 + (1 - v / top) * (H - 5 - B), tick = ticks(0, top).at(-1), best = a.top[k];
      return html`<div class="allrow" key=${k} style=${`--c:${HUE[k]}`}><p class="row between"><b><i></i>${name}</b><span class="num">${cur ? html`<b>${show(k, cur[k])}</b> ${unit}` : a.avg[k] ? html`平均一天 <b>${show(k, a.avg[k])}</b> ${unit}` : html`<span class="soft">還沒記過</span>`}</span></p>
        <svg class="chart" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${`${name}：${a.avg[k] ? `平均一天 ${show(k, a.avg[k])} ${unit}，最高 ${dayText(best.d)} ${show(k, best.v)} ${unit}` : '還沒記過'}`} onPointerMove=${hover} onPointerDown=${hover} onClick=${hover} onPointerLeave=${() => setOver(null)}>
          ${[0, tick].map(v => html`<line class="g" x1=${L} x2=${W - R} y1=${Y(v)} y2=${Y(v)} />`)}<text x=${L - 6} y=${Y(tick) + 4} text-anchor="end">${tick >= 1e4 ? `${tick / 1e4}萬` : num(tick)}</text>
          ${cur && html`<rect x=${L + at * gap} width=${gap} y="0" height=${H - B} fill="var(--line)" opacity=".8" />`}
          ${rows.map((r, j) => { if (!r[k]) return null; const x = L + j * gap + (gap - w) / 2, y = Math.min(H - B - 1, Y(r[k])), q = Math.min(3, w / 2, H - B - y); return html`<path d=${`M${x} ${H - B}V${y + q}q0 ${-q} ${q} ${-q}H${x + w - q}q${q} 0 ${q} ${q}V${H - B}z`} fill=${HUE[k]} opacity=${!cur || j === at ? 1 : .45} />`; })}
          ${goal > 0 && html`<line x1=${L} x2=${W - R} y1=${Y(goal)} y2=${Y(goal)} stroke="var(--soft)" stroke-width="1.2" stroke-dasharray="5 4" />`}
          ${i === list.length - 1 && rows.map((r, j) => j % every === 0 && html`<text x=${Math.min(W - 16, L + j * gap + gap / 2)} y=${H - 5} text-anchor="middle">${step === 'month' ? `${r.d.slice(2, 4)}/${+r.d.slice(5, 7)}` : md(r.d)}</text>`)}
        </svg></div>`;
    })}
    <p class="soft">虛線是目標，空白是那天沒有記。</p>
    <details><summary>每個月的合計</summary><div class="wide"><table class="num"><thead><tr><th scope="col">月份</th><th scope="col">記了</th>${Object.values(C.MOVE).map(([n, u]) => html`<th scope="col">${n}<small>${u}</small></th>`)}</tr></thead><tbody>${months.map(x => html`<tr key=${x.m}><th scope="row">${+x.m.slice(0, 4)}/${+x.m.slice(5)}</th><td>${x.n} 天</td>${Object.keys(C.MOVE).map(k => html`<td>${x[k] ? num(Math.round(x[k] * 10) / 10) : '－'}</td>`)}</tr>`)}</tbody></table></div></details>`;
}
