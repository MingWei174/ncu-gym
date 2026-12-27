// 訓練明細：哪一天、做了什麼動作、幾公斤幾下。每一組都是一顆按鈕，點了就能改
import { html, useMemo, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { EX, HALL, MUSCLES } from './data.js';
import { chart } from './stats.js';
import { Icon, Sheet, Views } from './ui.js';

export const num = n => n.toLocaleString();
export const short = d => `${+d.slice(5, 7)}/${+d.slice(8)}`;
export const dayText = d => `${short(d)}（${'日一二三四五六'[new Date(d + 'T12:00').getDay()]}）`;
export const newTpl = (name, items) => ({ id: 't' + Date.now().toString(36), name, items });
// 一次訓練 → 樣板：同一個動作做幾組就記幾組
export const fromLog = s => { const by = {}; for (const x of s.sets) by[x.ex] = (by[x.ex] || 0) + 1; return Object.entries(by).map(([ex, sets]) => ({ ex, sets })); };
export const saveTpl = (up, say, s) => { const name = prompt('課表名字', s.name)?.trim().slice(0, 20); if (name) { up(x => { x.tpl.push(newTpl(name, fromLog(s))); }); say(`「${name}」存好了，在「訓練」一鍵開始`); } };

// 一次訓練，一個動作一列。part：只看這個部位；pen({ at }) 改那一組，pen({ day, ex, start }) 在這次多記一組
export function Moves({ st, s, part, pen }) {
  const by = new Map(); s.sets.forEach((x, i) => { if (!part || EX[x.ex]?.main === part) by.set(x.ex, [...(by.get(x.ex) || []), i]); });
  return html`<ul class="moves">${[...by].map(([ex, ids]) => { const e = EX[ex], kg = C.volume(st, { start: s.start, sets: ids.map(i => s.sets[i]) }, true); return html`<li key=${ex}>
      <i style=${`--c:${HALL[e?.main]?.[1] || '#9AA0B2'}`} aria-hidden="true">${{ arms: '臂', core: '核', cardio: '心' }[e?.main] || MUSCLES[e?.main] || '？'}</i><p><b>${e?.name || '已刪除的動作'}</b> <small class="num">${ids.length} 組${kg ? `，${num(kg)} 公斤` : ''}</small></p>${e && html`<button class="set more" aria-label=${`${e.name}多記一組`} onClick=${() => pen({ day: C.ymd(s.start), ex, start: s.start })}>＋</button>`}
      <div>${ids.map(i => { const t = C.setText(st, { ...s.sets[i], start: s.start }); return html`<button class="set num" aria-label=${`修改 ${e?.name || ''} ${t}`} onClick=${() => pen({ at: [s.start, i] })}>${t}${s.sets[i].rir != null && html`<small>剩 ${s.sets[i].rir > 3 ? '4+' : s.sets[i].rir}</small>`}</button>`; })}</div></li>`; })}</ul>`;
}
// 一整天。list 是那天的每一次訓練
// fold：一開始收起來，點標題才打開（紀錄頁一個月很長）
export function Day({ st, up, say, d, list, part, pen, title = dayText(d), fold }) {
  const [shut, setShut] = useState(fold), [whole, setWhole] = useState(null), kg = list.reduce((n, s) => n + C.volume(st, s, true), 0), now = whole && C.visit(st, whole);
  const head = html`<h3>${title}</h3><span class="num soft">${list.reduce((n, s) => n + s.sets.length, 0)} 組${kg ? `，${num(kg)} 公斤` : ''}</span>`;
  return html`<div class="day">${fold == null ? html`<div class="row between">${head}</div>` : html`<button class="dayh" aria-expanded=${!shut} onClick=${() => setShut(!shut)}>${head}<${Icon} n=${shut ? 'down' : 'up'} size=${18} /></button>`}
    ${shut && html`<p class="soft">${[...new Set(list.flatMap(s => s.sets.map(x => EX[x.ex]?.name || '已刪除的動作')))].join('、')}</p>`}${!shut && list.filter(s => !part || s.sets.some(x => EX[x.ex]?.main === part)).map(s => html`<div key=${s.start}><p class="visit"><small class="num">${[s === st.active ? '訓練中' : s.name, s.end && `${C.hm(C.minuteOf(s.start))} 開始`, s.end - s.start > 6e4 && `${Math.round((s.end - s.start) / 6e4)} 分鐘`, st.gyms[s.gym]?.name, s.quiet && '離峰加成'].filter(Boolean).join('，')}</small>${s !== st.active && html`<button class="link" onClick=${() => setWhole(s.start)}>換日期、刪除</button>`}</p>
      <${Moves} st=${st} s=${s} part=${part} pen=${pen} /></div>`)}
    ${now && html`<${Sheet} title=${`${dayText(C.ymd(now.start))} ${now.name}`} onClose=${() => setWhole(null)}><p>${C.brief(now.sets)}</p>
      <label class="f">換到哪一天<input type="date" max=${C.ymd()} value=${C.ymd(now.start)} onChange=${e => { const v = e.target.value; if (!v || v > C.ymd() || v === C.ymd(now.start)) return; up(x => { C.moveVisit(x, now.start, v); }); setWhole(null); say(`整次換到 ${dayText(v)} 了`); }} /></label>
      <div class="row between wrap"><button class="btn alt" onClick=${() => saveTpl(up, say, now)}>存成我的課表</button><button class="btn warn" onClick=${() => { if (!confirm(`刪掉這次的 ${now.sets.length} 組？經驗值也會一起扣掉，不能復原。`)) return; up(x => { x.sessions = x.sessions.filter(y => y.start !== now.start); }); setWhole(null); say('刪掉了'); }}>刪掉整次</button></div>
      <p class="soft">只想改一組，關掉這裡，直接點那一組。</p><//>`}</div>`;
}

// 紀錄這一區的切換鈕：明細自己一頁，其他四個在圖表那一頁（pages.js 的 Charts）
export const Switch = ({ now, go }) => html`<${Views} now=${now} pick=${k => k !== now && (k === 'log' ? go('log') : go('stats', k))} list=${[['log', 'log', '明細'], ['bars', 'stats', '圖表'], ['part', 'train', '部位'], ['shape', 'body', '體態'], ['table', 'grid', '數字']]} />`;
// 換月、換年的那一列
export const Pager = ({ title, more, back, onMove }) => html`<div class="row between pager"><button class="btn alt icon" aria-label="往前" disabled=${!more} onClick=${() => onMove(back + 1)}><${Icon} n="left" size=${20} /></button><h2>${title}</h2><button class="btn alt icon" aria-label="往後" disabled=${!back} onClick=${() => onMove(back - 1)}><${Icon} n="right" size=${20} /></button></div>`;

// 紀錄頁：一個月一頁，月曆在上面，每天的明細在下面
export function Book({ st, up, say, go, pen }) {
  const [back, setBack] = useState(0), [pick, setPick] = useState(''), [part, setPart] = useState(''), c = useMemo(() => chart(st, 'month', back), [st, back]), { sum } = c, move = n => { setBack(n); setPick(''); setPart(''); };
  const month = C.ymd(c.from).slice(0, 7), has = v => v.some(s => s.sets.some(x => EX[x.ex]?.main === part)), list = useMemo(() => C.days(st), [st]).filter(([d, v]) => d.startsWith(month) && (!pick || d === pick) && (!part || has(v))), parts = Object.keys(MUSCLES).filter(m => sum.part[m]), it = c.by[pick], lead = (new Date(c.from).getDay() + 6) % 7;
  return html`<${Switch} now="log" go=${go} /><section><${Pager} title=${c.title} more=${true} back=${back} onMove=${move} />
      <p class="num sums"><span>練了 <b>${sum.days}</b> 天</span><span><b>${num(sum.sets)}</b> 組</span><span><b>${num(sum.vol)}</b> 公斤</span></p>
      <div class="cal">${[...'一二三四五六日'].map(x => html`<b>${x}</b>`)}${Array.from({ length: lead }, () => html`<span></span>`)}${c.bars.map((b, i) => { const k = C.ymd(b.from), d = c.by[k], n = d?.sets || 0; return html`<button disabled=${b.future} aria-pressed=${pick === k} aria-label=${`${b.name}，${n ? `${n} 組` : '沒有練'}${d?.hit ? '，蛋白質吃夠' : ''}`} class=${`d${n > 15 ? 3 : n > 7 ? 2 : n ? 1 : 0}`} onClick=${() => setPick(pick === k ? '' : k)}>${i + 1}${d?.hit && html`<i></i>`}</button>`; })}</div>
      ${pick ? html`<div class="row between wrap"><p>${it?.p != null ? `蛋白質 ${it.p} g${it.hit ? '，吃夠了' : ''}${it.k != null ? `，${num(it.k)} 大卡` : ''}` : dayText(pick)}</p><button class="btn" onClick=${() => pen({ day: pick })}>${pick === C.ymd() ? '記一組' : `補記 ${short(pick)}`}</button></div>` : html`<p class="soft">顏色越深，那天做越多組；橘點是蛋白質吃夠。點一天只看那天，也可以補記。</p>`}</section>
    ${parts.length > 1 && !pick && html`<div class="chips one only">${[['', '全部'], ...parts.map(m => [m, MUSCLES[m]])].map(([m, t]) => html`<button class="chip" aria-pressed=${part === m} onClick=${() => setPart(m)}>${t}</button>`)}</div>`}
    ${list.length ? list.map(([d, v], i) => html`<section key=${d + part + !!pick}><${Day} st=${st} up=${up} say=${say} d=${d} list=${v} part=${part} pen=${pen} fold=${i > 0 && !part} /></section>`) : html`<section><p>${pick ? `${dayText(pick)}沒有訓練紀錄。` : '這個月還沒有訓練紀錄。'}</p>${!pick && html`<p class="soft">按右下角的 ＋ 記第一組，或點月曆上的日子補記。</p>`}</section>`}
    ${list.length > 0 && html`<p class="soft hintline">點日期打開那一天；點任何一組就能改重量、次數、動作或日期，也能刪掉。</p>`}`;
}
