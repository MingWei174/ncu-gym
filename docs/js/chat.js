// 跟好友聊天：文字、貼圖、約時間一起練。訊息存在兩個人的那份關係裡，最多 40 則；沒有即時連線，開著的時候每 5 秒看一次
import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { Face } from './doll.js';
import { dayText } from './log.js';
import Guard, { saw } from './guard.js';
import { mine as owned } from './prize.js';
import { how } from './shop.js';
import { S as SIZE, SETS, STICKERS, sticker } from './stickers.js';
import * as S from './social.js';
import { sfx } from './sound.js';
import * as T from './town.js';
import { Art, Icon, Sheet, vibrate } from './ui.js';

export const Sticker = ({ id, d, size = 120 }) => html`<span class="stk" style=${`width:${size}px`}><${Art} w=${SIZE} h=${SIZE} every=${1e9} deps=${[id, JSON.stringify([d.who, d.wear, d.g])]} label=${`貼圖：${STICKERS[id].say}`} draw=${x => T.put(x, sticker(id, d, 2), 0, 0)} /></span>`;
// 貼圖盤：上面一排是哪一套，沒有的那套點了會說怎麼拿
export function Tray({ st, d, say, onPick }) {
  const [set, setSet] = useState('base'), own = owned(st), has = k => k === 'base' || own.has(k);
  return html`<div class="tray"><div class="chips one">${Object.entries(SETS).map(([k, [name]]) => html`<button type="button" class="chip" aria-pressed=${set === k} onClick=${() => (has(k) ? setSet(k) : say(`「${name}」還沒有：${SETS[k][2] ? how({ id: k, limit: SETS[k][2] }) : '商店的「貼圖」買得到。'}`))}>${name}${has(k) ? '' : html` <small>未擁有</small>`}</button>`)}</div>
    <div class="stks">${Object.values(STICKERS).filter(s => s.set === set).map(s => html`<button type="button" key=${s.id} aria-label=${s.say} onClick=${() => onPick(s.id)}><${Sticker} id=${s.id} d=${d} size=${84} /></button>`)}</div></div>`;
}
const when = m => { const [d, t] = m.at.split('T'); return `${dayText(d)} ${t}`; };
// 約時間：先列出你的空堂裡人最少的，也可以自己選。可以一次約好幾個人
function Meet({ f, st, soc, crowd, busy, onSend }) {
  const slots = crowd.hist && Object.values(st.classes).join('') ? C.freeSlots(st, crowd.hist.days, crowd.n).filter(x => x.avg != null && +new Date(x.date) < Date.now() + 9 * C.DAY).slice(0, 3) : [], [at, setAt] = useState(() => `${C.ymd(Date.now() + (new Date().getHours() < 17 ? 0 : C.DAY))}T18:00`), [more, setMore] = useState([]), [d, t] = at.split('T'), others = soc.pals.filter(p => p.uid !== f.uid), late = +new Date(at) < Date.now();
  return html`<div class="meet"><h3>約什麼時候一起練</h3>${slots.length > 0 && html`<p class="soft">你的空堂裡，這幾個時段人最少：</p><div class="chips">${slots.map(x => { const v = `${x.date}T${C.hm(x.from).padStart(5, '0')}`; return html`<button type="button" class="chip" aria-pressed=${at === v} onClick=${() => setAt(v)}>${dayText(x.date)} ${C.hm(x.from)}，約 ${x.avg} 人</button>`; })}</div>`}
    <div class="grid2"><label class="f">日期<input type="date" min=${C.ymd()} value=${d} onChange=${e => e.target.value && setAt(`${e.target.value}T${t}`)} /></label><label class="f">時間<input type="time" step="300" value=${t} onChange=${e => e.target.value && setAt(`${d}T${e.target.value}`)} /></label></div>
    ${others.length > 0 && html`<p class="soft">也約其他人：</p><div class="chips">${others.map(p => html`<label class="chip"><input type="checkbox" checked=${more.includes(p.pair)} onChange=${e => setMore(e.target.checked ? [...more, p.pair] : more.filter(x => x !== p.pair))} />${p.name}</label>`)}</div>`}
    <button type="button" class="btn big" disabled=${busy || late} onClick=${() => onSend(`${at}|${st.gyms[st.gym].name}`, more)}>${late ? '這個時間過了' : `約在${st.gyms[st.gym].name}`}</button><p class="soft">只會傳日期、時間和地點，朋友看不到你的課表。</p></div>`;
}

// 長按半秒（手指滑走就不算）；電腦按右鍵也可以
const hold = fn => { let t, a; const off = () => clearTimeout(t); return { onPointerDown: e => { a = [e.clientX, e.clientY]; t = setTimeout(fn, 500); }, onPointerMove: e => a && Math.hypot(e.clientX - a[0], e.clientY - a[1]) > 9 && off(), onPointerUp: off, onPointerCancel: off, onContextMenu: e => { e.preventDefault(); off(); fn(); } }; };
export default function Chat({ f, st, up, soc, say, look, crowd, onVisit, onClose }) {
  const id = f.pair, uid = soc.user.uid, [log, setLog] = useState(() => C.readChat(soc.pairs.find(p => p.id === id)?.log)), [tray, setTray] = useState(''), [guard, setGuard] = useState(null), [busy, setBusy] = useState(false), end = useRef(), now = useRef(); now.current = log;
  const fresh = l => { if (JSON.stringify(l) === JSON.stringify(now.current)) return; setLog(l); soc.heard(id, l); };
  useEffect(() => {
    let on = true, t, quiet = 0; const tick = async () => { if (!document.hidden) try { const was = now.current.length && now.current.at(-1).t, l = await S.hear(id); if (!on) return; quiet = (l.at(-1)?.t || 0) === was ? quiet + 1 : 0; fresh(l); } catch { /* 沒網路就等下一次 */ } if (on) t = setTimeout(tick, quiet > 24 ? 15e3 : 5e3); };
    tick(); return () => { on = false; clearTimeout(t); };
  }, [id]);
  useEffect(() => { const t = log.at(-1)?.t; if (t && t > (st.read[id] || 0)) up(s => { s.read[id] = t; }); end.current?.scrollIntoView({ block: 'end' }); }, [log]);
  const send = async (k, v, also = []) => { setBusy(true); try { for (const p of also) await S.tell(p, k, v); const l = await S.tell(id, k, v); sfx('send'); setLog(C.readChat(l)); soc.heard(id, l); setTray(''); vibrate(12); return true; } catch (e) { say(e.say || (navigator.onLine ? '沒傳出去，等一下再試' : '現在沒有網路')); } finally { setBusy(false); } };
  const text = ev => { ev.preventDefault(); const el = ev.target.elements.t, v = el.value.trim(); if (v) send('text', v.slice(0, 200)).then(ok => { if (ok) el.value = ''; }); };
  const meets = Object.fromEntries(C.meetsIn(log).map(m => [m.id, m])), face = u => (u === uid ? look : f.look); let day = '';
  const body = m => {
    if (m.k === 'text') return html`<p class="bub">${m.v}</p>`;
    if (m.k === 'sticker' && STICKERS[m.v]) return html`<${Sticker} id=${m.v} d=${face(m.u)} />`;
    if (m.k === 'visit') return html`<div class="bub"><small>${m.u === uid ? `你去${f.name}的小鎮玩` : '來你的小鎮玩'}</small>${STICKERS[m.v] && html`<${Sticker} id=${m.v} d=${face(m.u)} size=${104} />`}</div>`;
    if (m.k === 'yes' || m.k === 'no') { const x = meets[m.v]; return x && html`<p class="sys">${m.u === uid ? '你' : f.name}${m.k === 'yes' ? '答應了' : m.u === x.by ? '取消了' : '這次不行'}：${when(x)}</p>`; }
    const x = meets[m.t]; return x && html`<div class="bub date"><small>約你一起練</small><b>${when(x)}</b><span>${x.place}</span>${+new Date(x.at) < Date.now() ? html`<small>時間過了</small>` : x.state === 'no' ? html`<small>取消了</small>` : html`<div class="row">${x.state === 'yes' ? html`<small>約好了</small>` : x.by === uid ? html`<small>等${f.name}回覆</small>` : html`<button class="btn" disabled=${busy} onClick=${() => send('yes', x.id)}>好</button>`}<button class="link" disabled=${busy} onClick=${() => send('no', x.id)}>${x.state === 'yes' || x.by === uid ? '取消' : '這次不行'}</button></div>`}</div>`;
  };
  return html`<${Sheet} title=${f.name} cls="chat" onClose=${onClose} head=${html`<${Face} d=${f.look} size=${36} />${f.name}`} side=${html`<button class="btn alt icon" aria-label="檢舉或封鎖" onClick=${() => setGuard(0)}><${Icon} n="flag" size=${20} /></button><button class="btn alt" onClick=${onVisit}>去他的小鎮</button>`}>
    <div class="talk" aria-live="polite">${!log.length && html`<p class="soft">還沒有訊息。按左邊的笑臉傳一張貼圖，貼圖會用你現在的穿搭畫。</p>`}${log.map(m => { const d = C.ymd(m.t), head = d !== day; day = d; const b = body(m); return b && html`${head && html`<p class="sys">${dayText(d)}</p>`}<div key=${m.t} class=${`chatl ${m.u === uid ? 'own' : ''} ${/yes|no/.test(m.k) ? 'mid' : ''}`} ...${m.u !== uid && saw(m) ? hold(() => { vibrate(20); setGuard(m.t); }) : {}}>${b}${!/yes|no/.test(m.k) && html`<time class="num">${C.hm(new Date(m.t).getHours() * 60 + new Date(m.t).getMinutes())}</time>`}</div>`; })}<i ref=${end}></i></div>
    <form class="say" onSubmit=${text}><button type="button" class="btn alt icon" aria-label="貼圖" aria-expanded=${tray === 'stk'} onClick=${() => setTray(tray === 'stk' ? '' : 'stk')}><${Icon} n="smile" size=${22} /></button><button type="button" class="btn alt icon" aria-label="約時間一起練" aria-expanded=${tray === 'meet'} onClick=${() => setTray(tray === 'meet' ? '' : 'meet')}><${Icon} n="date" size=${22} /></button><input class="in grow" name="t" maxlength="200" autocomplete="off" placeholder="說點什麼" aria-label="訊息" onFocus=${() => setTray('')} /><button class="btn icon" aria-label="傳送" disabled=${busy}><${Icon} n="send" size=${22} /></button></form>
    ${tray === 'stk' && html`<${Tray} st=${st} d=${look} say=${say} onPick=${s => send('sticker', s)} />`}${tray === 'meet' && html`<${Meet} f=${f} st=${st} soc=${soc} crowd=${crowd} busy=${busy} onSend=${(v, more) => send('meet', v, more)} />`}${guard != null && html`<${Guard} f=${f} at=${guard} soc=${soc} up=${up} say=${say} done=${onClose} onClose=${() => setGuard(null)} />`}<//>`;
}
