// 參觀朋友的小鎮：整張地圖換成他的，可以留一張貼圖
import { html, useEffect, useMemo, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { Face } from './doll.js';
import { Town } from './map.js';
import { WAGE } from './rewards.js';
import * as S from './social.js';
import { titleOf } from './titles.js';
import { Icon, Plate, Sheet, vibrate } from './ui.js';

export function Visit({ guest: { f, d }, mark, st, up, soc, say, palLook, onChat, onClose }) {
  const [tray, setTray] = useState(null), [busy, setBusy] = useState(false), look = palLook(f), { lead, bg, ...pet } = f.pet || {}, today = C.ymd();
  const data = useMemo(() => ({ ...d, guest: 1, n: 0, word: '', visit: null, me: look, pet: { who: 'pet', wear: pet, name: '' }, pals: [{ ...mark, name: '你', title: '' }] }), [d]);
  useEffect(() => { if (st.visits[today]) return; up(s => { s.visits[today] = 1; }); const t = setTimeout(() => say(`今天第一次去朋友的小鎮，金幣 +${WAGE.visit}`), 900); return () => clearTimeout(t); }, []);
  useEffect(() => { const back = e => e.key === 'Escape' && !document.querySelector('dialog[open]') && onClose(); addEventListener('keydown', back); return () => removeEventListener('keydown', back); }, []);
  const leave = async id => { setBusy(true); try { soc.heard(f.pair, await S.tell(f.pair, 'visit', id)); vibrate([15, 40, 30]); setTray(null); say(`留了一張貼圖給${f.name}`); } catch (e) { say(e.say || '沒留成功，等一下再試'); } finally { setBusy(false); } };
  return html`<${Town} st=${st} up=${up} say=${say} data=${data} guest go=${() => {}} pen=${() => {}} onAdd=${() => {}} onPal=${() => {}} onSign=${() => {}} away=${!!tray} />
    <div class="host"><${Face} d=${look} size=${50} /><div><b>${f.name}的小鎮</b><p class="num">Lv.${f.level}，${d.list.length} 棟房子，${d.marks.length} 個地標</p>${titleOf(look.title) && html`<${Plate} t=${titleOf(look.title)} />`}</div></div>
    <div class="bye"><button class="btn alt" onClick=${onChat}><${Icon} n="chat" size=${20} />傳訊息</button><button class="btn go" disabled=${busy} onClick=${() => import('./chat.js').then(m => setTray(() => m.Tray))}><${Icon} n="smile" size=${20} />留貼圖</button><button class="btn" onClick=${onClose}><${Icon} n="home" size=${20} />回家</button></div>
    ${tray && html`<${Sheet} title=${`留一張貼圖給${f.name}`} onClose=${() => setTray(null)}><${tray} st=${st} d=${mark} say=${say} onPick=${leave} /><//>`}`;
}
