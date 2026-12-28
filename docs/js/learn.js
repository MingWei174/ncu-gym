// 觀念頁：分主題看、用字找，看過的會打勾。內容都在 tips.js
import { html, useEffect, useState } from '../vendor/preact-htm.js';
import { ymd } from './core.js';
import { EX } from './data.js';
import { CHANNEL, KINDS, OF, pickOf, START, TIP, TIPS, TITLE, today, video } from './tips.js';
import { Icon, useView, Views } from './ui.js';

// go(動作)：打開示範，只有觀念頁會給。seen：看過了，onSee：打開的時候記下來
export const Tip = ({ t, open, go, seen, onSee }) => html`<details class="know" id=${`tip-${t.id}`} open=${open} onToggle=${e => e.currentTarget.open && onSee?.(t.id)}><summary><b>${t.title}${seen && html`<i class="read"><${Icon} n="ok" size=${13} />看過</i>`}</b><span>${t.lead}</span></summary><ul>${t.points.map(x => html`<li>${x}</li>`)}</ul>
  ${go && t.moves.length > 0 && html`<div class="chips">${t.moves.map(id => html`<button class="chip" onClick=${() => go(id)}><${Icon} n="play" size=${17} /> ${EX[id].name}</button>`)}</div>`}
  <p class="soft">原片：${t.from.map((v, i) => html`${i ? '、' : ''}<a href=${video(v)} target="_blank" rel="noopener">${TITLE[v]}</a>`)}</p></details>`;

// 首頁今天的觀念、課表下面跟著部位換的那一則
export const TipToday = () => html`<${Tip} t=${today()} />`, TipMix = ({ mix }) => html`<${Tip} t=${TIP[OF[mix]]} />`;
const listOf = k => (k === 'start' ? START.map(id => TIP[id]) : TIPS.filter(t => t.kind === k));
// aim：從別頁指定要看哪一則（tip-代號）
export function Learn({ st, up, open, go, aim, look }) {
  const want = TIP[aim.slice(4)]?.kind, [q, setQ] = useState(''), [kind, pick] = useView(want || aim, ...Object.keys(KINDS)), w = q.trim(), hit = w ? TIPS.filter(t => [t.title, t.lead, ...t.points].join('').includes(w) || t.find.test(w)) : [];
  const see = id => st.know[id] || up(s => { s.know[id] = ymd(); }), list = listOf(kind), left = TIPS.filter(t => !st.know[t.id]), one = pickOf(st.know, ymd()), row = (t, o) => html`<${Tip} key=${kind + t.id} t=${t} go=${open} seen=${!!st.know[t.id]} onSee=${see} open=${o} />`;
  useEffect(() => { if (want) setQ(''); }, [aim]);
  return html`<${Views} now=${w ? '' : kind} pick=${k => { setQ(''); pick(k); }} list=${Object.entries(KINDS).map(([k, [, icon, t]]) => [k, icon, t])} />
    <section><input class="in" type="search" aria-label="找觀念" placeholder="找找看，例如：蛋白質、沒感覺" value=${q} onInput=${e => setQ(e.target.value)} /></section>
    ${w ? html`<section>${hit.length ? hit.map(t => row(t, hit.length === 1)) : html`<p class="soft">沒找到。換個說法，或直接問${look.ai.name}。</p>`}</section>`
      : html`${kind === 'start' && html`<section><div class="row between"><h2>今天看這則</h2><span class="num soft">看過 ${TIPS.length - left.length} / ${TIPS.length}</span></div>${row(one)}</section>`}
    <section><div class="row between"><h2>${KINDS[kind][0]}</h2><span class="num soft">看過 ${list.filter(t => st.know[t.id]).length} / ${list.length}</span></div>${kind === 'start' && html`<p class="soft">剛開始練，照這個順序看完，就夠練半年。</p>`}${list.map(t => row(t))}</section>`}
    <section><div class="row wrap"><button class="btn alt" onClick=${() => go('coach')}>問${look.ai.name}</button><button class="btn alt" onClick=${() => go('moves')}>看動作示範</button></div>
      <p class="soft">整理自<a href=${CHANNEL} target="_blank" rel="noopener">楷教練</a>的 ${Object.keys(TITLE).length} 支影片，一共 ${TIPS.length} 則。重點是我們自己寫的，不是他本人寫的，安全和看醫生的提醒也是另外加的。每一則都附原片，想聽完整說明請看他的影片。</p></section>`;
}
