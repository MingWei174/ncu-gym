// 動作頁：每個動作都有立體示範。依部位或器材挑，也能用字找
import { html, useState } from '../vendor/preact-htm.js';
import { EQUIP, LIST, MUSCLES, SAID } from './data.js';
import { demoOf, drawDemo, peak, SIZE } from './demo.js';
import { NAME } from './guide.js';
import { AI } from './quick.js';
import { Art } from './ui.js';

const WARM = Object.entries(NAME).map(([id, name]) => ({ id, name, main: 'warm' })), PARTS = { ...MUSCLES, warm: '暖身伸展' }, ALL = () => [...LIST.filter(e => demoOf(e.id)), ...WARM];
const kit = e => EQUIP[e.equip] || PARTS[e.main];
// 找名字、器材、部位，也找平常的叫法（夾胸、滑步機）
export function find(q) {
  const w = q.trim().toLowerCase(), nick = new Set(SAID.filter(([n]) => n.toLowerCase().includes(w)).flatMap(([, ids]) => ids)); return ALL().filter(e => `${e.name} ${kit(e)} ${PARTS[e.main]}`.toLowerCase().includes(w) || nick.has(e.id));
}
export function Library({ st, g, open, setPop }) {
  const gym = st.gyms[st.gym], has = e => !e.equip || gym.equip.includes(e.equip), tools = Object.keys(EQUIP).sort((a, b) => gym.equip.includes(b) - gym.equip.includes(a));
  const [by, setBy] = useState('part'), [part, setPart] = useState('chest'), [tool, setTool] = useState(tools[0]), [q, setQ] = useState(''), gear = by === 'gear', chips = gear ? tools.map(k => [k, EQUIP[k]]) : Object.entries(PARTS);
  const rows = (q.trim() ? find(q) : ALL().filter(e => (gear ? e.equip === tool : e.main === part))).sort((a, b) => has(b) - has(a));
  return html`<section><p>每個動作果果都做給你看，點進去可以轉著看，下面有步驟和常犯的錯。</p>
      <input class="in" type="search" aria-label="找動作" placeholder="找找看，例如：划船、夾胸、滑輪" value=${q} onInput=${e => setQ(e.target.value)} />
      ${!q.trim() && html`<div class="seg" role="group" aria-label="怎麼分">${[['part', '依部位'], ['gear', '依器材']].map(([k, t]) => html`<button aria-pressed=${by === k} onClick=${() => setBy(k)}>${t}</button>`)}</div>
      <div class="chips">${chips.map(([k, t]) => html`<button class="chip" aria-pressed=${(gear ? tool : part) === k} onClick=${() => (gear ? setTool : setPart)(k)}>${t}</button>`)}</div>`}
      ${AI && html`<button class="btn alt" onClick=${() => setPop('machine')}>不知道這台叫什麼？拍照問</button>`}</section>
    <section><h2>${q.trim() ? `找到 ${rows.length} 個` : gear ? EQUIP[tool] : PARTS[part]}</h2>${rows.length ? '' : html`<p class="soft">沒找到。換個說法，或用「依器材」找。</p>`}
      <div class="lib">${rows.map(e => html`<button key=${e.id} onClick=${() => open(e.id)}><${Art} w=${SIZE.w} h=${SIZE.h} every=${1e9} deps=${[e.id]} draw=${x => drawDemo(x, demoOf(e.id), peak(demoOf(e.id)), g)} /><b>${e.name}</b><small>${kit(e)}${has(e) ? '' : '，這間沒有'}</small></button>`)}</div></section>`;
}
