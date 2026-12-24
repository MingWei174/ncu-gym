// 觀念頁：分類看、用字找、每台器材能練什麼。內容都在 tips.js
import { html, useState } from '../vendor/preact-htm.js';
import { EQUIP, LIST, MUSCLES } from './data.js';
import { demoOf } from './demo.js';
import { AI } from './quick.js';
import { CHANNEL, KINDS, TIPS, TITLE, video } from './tips.js';

export const Tip = ({ t, open }) => html`<details class="know" id=${`tip-${t.id}`} open=${open}><summary><b>${t.title}</b><span>${t.lead}</span></summary><ul>${t.points.map(x => html`<li>${x}</li>`)}</ul>
  <p class="soft">原片：${t.from.map((v, i) => html`${i ? '、' : ''}<a href=${video(v)} target="_blank" rel="noopener">${TITLE[v]}</a>`)}</p></details>`;

const jump = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
// open(動作)：打開示範
export function Learn({ st, open, setPop }) {
  const [q, setQ] = useState(''), w = q.trim(), hit = w ? TIPS.filter(t => [t.title, t.lead, ...t.points].join('').includes(w) || t.find.test(w)) : [], gym = st.gyms[st.gym];
  return html`<section><p>整理自<a href=${CHANNEL} target="_blank" rel="noopener">楷教練</a>這一年的影片。這裡是我們自己寫的重點，不是他本人寫的，每一則都附原片，想聽完整說明請看他的影片。</p>
      <input class="in" type="search" aria-label="找觀念" placeholder="找找看，例如：蛋白質、沒感覺" value=${q} onInput=${e => setQ(e.target.value)} />
      ${!w && html`<div class="chips">${Object.entries(KINDS).map(([k, t]) => html`<button class="chip" onClick=${() => jump(`kind-${k}`)}>${t}</button>`)}</div>`}</section>
    ${w ? html`<section>${hit.length ? hit.map(t => html`<${Tip} key=${t.id} t=${t} open=${hit.length === 1} />`) : html`<p class="soft">沒找到。換個說法，或直接問阿鐵。</p>`}</section>`
      : Object.entries(KINDS).map(([k, t]) => html`<section id=${`kind-${k}`}><h2>${t}</h2>${TIPS.filter(x => x.kind === k).map(x => html`<${Tip} key=${x.id} t=${x} />`)}
        ${k === 'gear' && html`${AI && html`<button class="btn alt" onClick=${() => setPop('machine')}>拍器材，問這台怎麼用</button>`}<h3>每台能練什麼</h3><p class="soft">點動作，果果做給你看。${gym.name}有的排前面。</p>${Object.entries(EQUIP).sort(([a], [b]) => gym.equip.includes(b) - gym.equip.includes(a)).map(([e, name]) => html`<details class="know"><summary><b>${name}</b><span>${[...new Set(LIST.filter(x => x.equip === e).map(x => MUSCLES[x.main]))].join('、')}</span></summary><div class="chips">${LIST.filter(x => x.equip === e).map(x => html`<button class="chip" disabled=${!demoOf(x.id)} onClick=${() => open(x.id)}>${x.name}</button>`)}</div></details>`)}`}</section>`)}`;
}
