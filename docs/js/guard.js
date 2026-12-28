// 檢舉和封鎖：聊天右上角的旗子、長按對方的一則訊息，或好友頁都打得開
import { html, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { dayText } from './log.js';
import * as S from './social.js';
import { STICKERS } from './stickers.js';
import { Sheet } from './ui.js';

const WHY = [['harass', '騷擾、罵人'], ['sexual', '色情內容'], ['scam', '詐騙、廣告'], ['threat', '威脅、恐嚇'], ['other', '其他']];
// 那一則說了什麼，檢舉的清單用的
export const saw = m => (m.k === 'text' ? m.v : m.k === 'sticker' || m.k === 'visit' ? `貼圖：${STICKERS[m.v]?.say || ''}` : m.k === 'meet' ? '約時間' : '');
// f 是哪位朋友，at 是長按的那一則；done：封鎖完，外面把聊天關掉
export default function Guard({ f, at = 0, soc, up, say, done, onClose }) {
  const log = C.readChat(soc.pairs.find(p => p.id === f.pair)?.log).filter(m => m.u === f.uid && saw(m)).filter((m, i, l) => i > l.length - 9 || m.t === at).reverse(), [pick, setPick] = useState(at), [why, setWhy] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  const tellUs = async () => { setBusy(true); try { await S.flag(f, { m: log.find(m => m.t === pick), why, note: note.trim() }); say('檢舉送出了，謝謝你告訴我們'); setWhy(''); setNote(''); } catch { say(navigator.onLine ? '沒送出去，等一下再試。一直不行的話，請用隱私權說明最下面的方式告訴我們' : '現在沒有網路'); } finally { setBusy(false); } };
  const block = async () => { if (!confirm(`封鎖${f.name}？聊天會清掉，他看不到你的名片和小鎮，也不能再加你。他不會收到通知。`)) return; if (await soc.act(() => S.refuse(soc.pairs.find(p => p.id === f.pair)), `已封鎖${f.name}`)) { up(s => { s.block[f.pair] = f.name; }); onClose(); done?.(); } };
  return html`<${Sheet} title=${`檢舉或封鎖${f.name}`} onClose=${onClose}><h3>檢舉</h3><p class="soft">只有開發者看得到，${f.name}不會知道是誰檢舉的。</p>
    <div class="flag9" role="radiogroup" aria-label="檢舉哪一則">${log.map(m => html`<label key=${m.t}><input type="radio" name="flag" checked=${pick === m.t} onChange=${() => setPick(m.t)} /><span>${saw(m)}</span><time class="num">${dayText(C.ymd(m.t))}</time></label>`)}<label><input type="radio" name="flag" checked=${!pick} onChange=${() => setPick(0)} /><span>他的名字或造型</span></label></div>
    <div class="chips" role="group" aria-label="為什麼">${WHY.map(([k, t]) => html`<button type="button" key=${k} class="chip" aria-pressed=${why === k} onClick=${() => setWhy(k)}>${t}</button>`)}</div><label class="f">想補充的（可以不寫）<input maxlength="200" value=${note} onInput=${e => setNote(e.target.value)} /></label>
    <button class="btn big" disabled=${!why || busy} onClick=${tellUs}>送出檢舉</button>
    <h3>封鎖</h3><p>聊天會清掉，他看不到你的名片和小鎮，也不能再加你。他不會收到通知。之後可以在好友頁最下面解除。</p><button class="btn alt" disabled=${busy || soc.wait} onClick=${block}>封鎖${f.name}</button><//>`;
}
