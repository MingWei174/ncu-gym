// 動作頁：每個動作都有立體示範。依部位、器材、自己的紀錄挑，也能用字找
import { html, useState } from '../vendor/preact-htm.js';
import { all, setsOf, setText, strength, weightAt } from './core.js';
import { EQUIP, LIST, MUSCLES, SAID } from './data.js';
import { demoOf, drawDemo, peak, SIZE } from './demo.js';
import { NAME } from './guide.js';
import { AI } from './social.js';
import { Art, useView, Views } from './ui.js';

const WARM = Object.entries(NAME).map(([id, name]) => ({ id, name, main: 'warm' })), PARTS = { ...MUSCLES, warm: '暖身伸展' }, ALL = () => [...LIST.filter(e => demoOf(e.id)), ...WARM];
const kit = e => EQUIP[e.equip] || PARTS[e.main];
// 找名字、器材、部位，也找平常的叫法（夾胸、滑步機）
export function find(q) {
  const w = q.trim().toLowerCase(), nick = new Set(SAID.filter(([n]) => n.toLowerCase().includes(w)).flatMap(([, ids]) => ids)); return ALL().filter(e => `${e.name} ${kit(e)} ${PARTS[e.main]}`.toLowerCase().includes(w) || nick.has(e.id));
}
// 每個動作做過幾次、最好的一組
export function mine(st) {
  const out = {}; for (const s of all(st)) for (const id of new Set(s.sets.map(x => x.ex))) (out[id] ||= { n: 0 }).n++;
  for (const id of Object.keys(out)) { const top = setsOf(st, id).reduce((a, b) => (!a || strength(b, weightAt(st, b.start)) > strength(a, weightAt(st, a.start)) ? b : a), null); out[id].top = setText(st, top); } return out;
}
export function Library({ st, g, open, setPop, aim }) {
  const gym = st.gyms[st.gym], has = e => !e.equip || gym.equip.includes(e.equip), tools = Object.keys(EQUIP).sort((a, b) => gym.equip.includes(b) - gym.equip.includes(a));
  const [by, pick] = useView(aim, 'part', 'gear', 'mine', 'new'), [part, setPart] = useState('chest'), [tool, setTool] = useState(tools[0]), [q, setQ] = useState(''), did = mine(st), own = by === 'mine' || by === 'new', chips = by === 'gear' ? tools.map(k => [k, EQUIP[k]]) : by === 'part' ? Object.entries(PARTS) : [], w = q.trim();
  const rows = w ? find(q).sort((a, b) => has(b) - has(a)) : by === 'mine' ? ALL().filter(e => did[e.id]).sort((a, b) => did[b.id].n - did[a.id].n) : by === 'new' ? ALL().filter(e => e.main !== 'warm' && has(e) && !did[e.id]) : ALL().filter(e => (by === 'gear' ? e.equip === tool : e.main === part)).sort((a, b) => has(b) - has(a));
  return html`<${Views} now=${w ? '' : by} pick=${k => { setQ(''); pick(k); }} list=${[['part', 'body', '依部位'], ['gear', 'machine', '依器材'], ['mine', 'log', '我做過的'], ['new', 'spark', '還沒試過']]} />
    <section><input class="in" type="search" aria-label="找動作" placeholder="找找看，例如：划船、夾胸、滑輪" value=${q} onInput=${e => setQ(e.target.value)} />
      ${!w && chips.length > 0 && html`<div class="chips">${chips.map(([k, t]) => html`<button class="chip" aria-pressed=${(by === 'gear' ? tool : part) === k} onClick=${() => (by === 'gear' ? setTool : setPart)(k)}>${t}</button>`)}</div>`}
      ${AI && html`<button class="btn alt" onClick=${() => setPop('machine')}>不知道這台叫什麼？拍照問</button>`}</section>
    <section><div class="row between"><h2>${w ? '找到的動作' : by === 'gear' ? EQUIP[tool] : by === 'part' ? PARTS[part] : by === 'mine' ? '我做過的' : `${gym.name}還沒試過的`}</h2><span class="num soft">${rows.length} 個</span></div>${rows.length ? own && !w ? '' : html`<p class="soft">點進去可以轉著看，下面有步驟和常犯的錯。</p>` : html`<p class="soft">${w ? '沒找到。換個說法，或用「依器材」找。' : by === 'mine' ? '還沒有紀錄。練過一次，這裡就會排出你最常做的動作。' : '這間的動作全部都做過了。'}</p>`}
      <div class="lib">${rows.map(e => html`<button key=${e.id} onClick=${() => open(e.id)}><${Art} w=${SIZE.w} h=${SIZE.h} every=${1e9} deps=${[e.id]} draw=${x => drawDemo(x, demoOf(e.id), peak(demoOf(e.id)), g)} /><b>${e.name}</b><small>${kit(e)}${has(e) ? '' : '，這間沒有'}</small>${did[e.id] && html`<small class="num">做過 ${did[e.id].n} 次，最好 ${did[e.id].top}</small>`}</button>`)}</div></section>`;
}
