// 記一組：選部位、選動作、按數字、打勾。自己的鍵盤，不跳手機鍵盤
import { html, useEffect, useMemo, useRef, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { EX, HALL, LIST, MUSCLES } from './data.js';
import { House, nameOf } from './map.js';
import { DEAF, Icon, listen, Sheet, vibrate, Voice } from './ui.js';

const STEP = { kg: 2.5, db: 1, bw: 2.5, as: 5 };
export function Pad({ st, up, say, crowd, setText, onMeal, onTell, onMore, onClose }) {
  const today = C.ymd(), used = useMemo(() => { const n = {}; for (const s of st.sessions) for (const x of s.sets) n[x.ex] = (n[x.ex] || 0) + 1; return n; }, [st.sessions]);
  // 常做的排前面，再來是這間健身房有器材的
  const pool = m => LIST.filter(e => e.main === m).map(e => ({ e, k: (used[e.id] || 0) * 9 + (!e.equip || st.gyms[st.gym].equip.includes(e.equip) ? 1 : 0) })).sort((a, b) => b.k - a.k).map(x => x.e.id);
  const [part, setPart] = useState(() => EX[st.sessions.at(-1)?.sets.at(-1)?.ex]?.main || 'chest'), [ex, setEx] = useState(() => { const last = st.sessions.at(-1)?.sets.at(-1)?.ex; return EX[last] ? last : pool(part)[0]; });
  // on：正在改哪一格；typed：開始打字了沒（沒打過就整格換掉）。放在同一個 state，連按才不會漏字
  const [v, setV] = useState({ kg: '', reps: '', on: 'reps', typed: false }), [ear, setEar] = useState(false), [pop, setPop] = useState(0), { on } = v, put = x => setV(y => ({ ...y, ...x })), last = useRef();
  const e = EX[ex], time = e.load === 'sec' || e.load === 'min', ids = [...new Set([ex, ...pool(part)])].slice(0, 6), hint = useMemo(() => C.suggest(st, ex), [ex]);
  useEffect(() => { setV({ kg: hint.kg ? String(hint.kg) : e.load === 'bw' || e.load === 'as' ? '0' : '', reps: String(hint.reps || ''), on: time || hint.kg || e.load === 'bw' ? 'reps' : 'kg', typed: false }); }, [ex]);
  const did = st.sessions.filter(s => C.ymd(s.start) === today).flatMap(s => s.sets), mine = did.filter(x => x.ex === ex), here = C.town(st).find(b => b.part === part && b.from.some(f => f[0] === today)), n = did.filter(x => EX[x.ex]?.main === part).length, goal = n < 4 ? 4 : n < 8 ? 8 : 0;
  const key = k => { vibrate(8); setV(x => { const f = x.on, was = x.typed ? x[f] : ''; const t = k === '<' ? x[f].slice(0, -1) : k !== '.' ? (was + k).replace(/^0+(?=\d)/, '') : f === 'kg' && !was.includes('.') ? (was || '0') + '.' : was; return +t > (f === 'kg' ? 600 : 999) || /\.\d{3}/.test(t) ? x : { ...x, [f]: t, typed: true }; }); };
  const nudge = d => { vibrate(8); setV(x => ({ ...x, typed: false, [x.on]: String(Math.max(x.on === 'kg' ? 0 : 1, Math.round(((+x[x.on] || 0) + d * (x.on === 'kg' ? STEP[e.load] : e.load === 'sec' ? 5 : 1)) * 100) / 100)) })); };
  const save = (kg = +v.kg || 0, reps = +v.reps || 0) => {
    if (!time && !kg && (e.load === 'kg' || e.load === 'db')) { put({ on: 'kg', typed: false }); return say('先按重量'); }
    if (!Number.isInteger(reps) || !reps) { put({ on: 'reps', typed: false }); return say(time ? '先按時間' : '先按次數'); }
    const x = { ex, kg: time ? 0 : kg, reps }, old = C.best(st, ex), pr = old && C.strength(x, C.weightOf(st)) > old * 1.001, ncu = st.gyms[st.gym].crowd;
    up(s => { C.jot(s, x, ncu ? crowd.n ?? null : null, ncu && crowd.quiet); });
    vibrate(30); put({ typed: false }); setPop(k => k + 1); say(pr ? `新紀錄！${e.name} ${setText(x)}` : `記好了：${setText(x)}`);
  };
  const undo = () => up(s => { for (const q of [...s.sessions].reverse()) { const i = q.sets.findLastIndex(x => x.ex === ex); if (i >= 0 && C.ymd(q.start) === today) { q.sets.splice(i, 1); if (!q.sets.length) s.sessions = s.sessions.filter(y => y !== q); return; } } });
  const hear = async () => { setEar(true); try { const said = await listen(), got = said.map(C.parseSet).find(Boolean); if (!got) return say(`聽到「${said[0]}」，沒聽懂。這樣說：60 公斤 8 下`); const kg = got.kg ?? (+v.kg || 0), reps = got.reps ?? +v.reps; put({ kg: String(kg), reps: String(reps) }); if (got.reps != null) save(kg, reps); } catch (why) { say(DEAF[why] || '沒聽清楚，再說一次'); } finally { setEar(false); } };
  // 電腦：直接用實體鍵盤打
  last.current = save;
  useEffect(() => { const f = q => { const k = q.key === 'Backspace' ? '<' : q.key; if (q.target.matches?.('input')) return; if (/^[\d.<]$/.test(k)) key(k); else if (q.key === 'Enter' && !q.repeat && q.target.closest?.('.keys, .nums, dialog:focus')) { q.preventDefault(); last.current(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const box = (k, unit) => html`<button class="digit num" aria-pressed=${on === k} aria-label=${`${unit} ${v[k] || '還沒填'}`} onClick=${() => put({ on: k, typed: false })}>${v[k] || '0'}<small>${unit}</small></button>`;
  return html`<${Sheet} title="記一組" cls="pad" onClose=${onClose} side=${html`<button class="btn alt" onClick=${onTell}>一句話</button><button class="btn alt" onClick=${onMeal}>記一餐</button>`}>
    <div class="parts" role="group" aria-label="練哪裡">${Object.keys(MUSCLES).map(m => html`<button key=${m} aria-pressed=${part === m} style=${`--c:${HALL[m][1]}`} onClick=${() => { setPart(m); setEx(pool(m)[0]); }}><${House} part=${m} size=${44} />${MUSCLES[m]}</button>`)}</div>
    <div class="chips one">${ids.map(id => html`<button class="chip" key=${id} aria-pressed=${id === ex} onClick=${() => setEx(id)}>${EX[id].name}</button>`)}<button class="chip" onClick=${() => onMore(id => { setPart(EX[id].main); setEx(id); })}>其他動作</button></div>
    <div class="screen"><div class="grow1" key=${pop}><${House} part=${part} lv=${here?.lv || 1} size=${74} dim=${!here} /></div>
      <div><div class="nums">${!time && html`${box('kg', e.load === 'bw' ? '加重 kg' : e.load === 'as' ? '輔助 kg' : e.load === 'db' ? '單支 kg' : 'kg')}<i>×</i>`}${box('reps', { sec: '秒', min: '分鐘' }[e.load] || '下')}</div>
        <p class="soft">${mine.length ? html`今天 ${mine.slice(-4).map(setText).join('、')} <button class="link" onClick=${undo}>刪上一組</button>` : hint.last.length ? `上次 ${hint.last.slice(0, 3).map(setText).join('、')}` : `記下去，鎮上就多一棟${nameOf(part)}`}</p>
        ${n > 0 && part !== 'cardio' && html`<p class="soft">今天${MUSCLES[part]} ${n} 組${goal ? `，再 ${goal - n} 組升級` : '，今天蓋到最高了'}</p>`}</div></div>
    ${ear && html`<p class="note" role="status">在聽了，說「${time ? '30 秒' : '60 公斤 8 下'}」</p>`}
    <div class="keys">${['7', '8', '9', '<', '4', '5', '6', '+', '1', '2', '3', '-', '.', '0'].map(k => html`<button class=${'<+-'.includes(k) ? 'fn' : ''} disabled=${k === '.' && on !== 'kg'} aria-label=${{ '<': '刪一個字', '+': '加一點', '-': '減一點', '.': '小數點' }[k]} onClick=${() => (k === '+' ? nudge(1) : k === '-' ? nudge(-1) : key(k))}>${k === '<' ? html`<${Icon} n="del" size=${26} />` : k === '+' ? '＋' : k === '-' ? '−' : k}</button>`)}
      ${Voice ? html`<button class="fn" aria-label="用說的" aria-pressed=${ear} disabled=${ear} onClick=${hear}><${Icon} n="mic" size=${24} /></button>` : html`<button class="fn" onClick=${() => put({ on: on === 'kg' ? 'reps' : 'kg', typed: false })} disabled=${time}>換格</button>`}<button class="ok" autofocus aria-label="記下這一組" onClick=${() => save()}><${Icon} n="ok" size=${32} /></button></div><//>`;
}
