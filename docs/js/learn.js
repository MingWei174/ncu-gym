// 觀念頁：分主題看、用字找。內容都在 tips.js
import { html, useEffect, useState } from '../vendor/preact-htm.js';
import { EX } from './data.js';
import { CHANNEL, KINDS, START, TIP, TIPS, TITLE, video } from './tips.js';
import { Icon } from './ui.js';

// go(動作)：打開示範，只有觀念頁會給
export const Tip = ({ t, open, go }) => html`<details class="know" id=${`tip-${t.id}`} open=${open}><summary><b>${t.title}</b><span>${t.lead}</span></summary><ul>${t.points.map(x => html`<li>${x}</li>`)}</ul>
  ${go && t.moves.length > 0 && html`<div class="chips">${t.moves.map(id => html`<button class="chip" onClick=${() => go(id)}><${Icon} n="play" size=${17} /> ${EX[id].name}</button>`)}</div>`}
  <p class="soft">原片：${t.from.map((v, i) => html`${i ? '、' : ''}<a href=${video(v)} target="_blank" rel="noopener">${TITLE[v]}</a>`)}</p></details>`;

const listOf = k => (k === 'start' ? START.map(id => TIP[id]) : TIPS.filter(t => t.kind === k));
// aim：從別頁指定要看哪一則（tip-代號）
export function Learn({ open, go, aim, look }) {
  const want = TIP[aim.slice(4)]?.kind, [q, setQ] = useState(''), [kind, setKind] = useState(want || 'start'), w = q.trim(), hit = w ? TIPS.filter(t => [t.title, t.lead, ...t.points].join('').includes(w) || t.find.test(w)) : [];
  useEffect(() => { if (want) { setQ(''); setKind(want); } }, [aim]);
  return html`<section><p>整理自<a href=${CHANNEL} target="_blank" rel="noopener">楷教練</a>的 ${Object.keys(TITLE).length} 支影片，一共 ${TIPS.length} 則。重點是我們自己寫的，不是他本人寫的，安全和看醫生的提醒也是另外加的。每一則都附原片，想聽完整說明請看他的影片。</p>
      <input class="in" type="search" aria-label="找觀念" placeholder="找找看，例如：蛋白質、沒感覺" value=${q} onInput=${e => setQ(e.target.value)} />
      ${!w && html`<div class="topics">${Object.entries(KINDS).map(([k, [name, icon]]) => html`<button aria-pressed=${k === kind} onClick=${() => setKind(k)}><${Icon} n=${icon} size=${26} /><b>${name}</b><small>${listOf(k).length} 則</small></button>`)}</div>`}</section>
    ${w ? html`<section>${hit.length ? hit.map(t => html`<${Tip} key=${t.id} t=${t} go=${open} open=${hit.length === 1} />`) : html`<p class="soft">沒找到。換個說法，或直接問${look.pet.name}。</p>`}</section>`
      : html`<section><h2>${KINDS[kind][0]}</h2>${kind === 'start' && html`<p class="soft">剛開始練，照這個順序看完，就夠練半年。</p>`}${listOf(kind).map(x => html`<${Tip} key=${kind + x.id} t=${x} go=${open} />`)}</section>`}
    <section><div class="row wrap"><button class="btn alt" onClick=${() => go('coach')}>問${look.pet.name}</button><button class="btn alt" onClick=${() => go('moves')}>看動作示範</button></div><p class="soft">${look.pet.name}也讀過這些，用講的問他就好。</p></section>`;
}
