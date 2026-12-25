// 記一組、改一組：選部位、選動作、按數字、打勾。自己的鍵盤，不跳手機鍵盤
import { html, useEffect, useMemo, useRef, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { EX, HALL, LIST, MUSCLES, STACK } from './data.js';
import { short, dayText } from './log.js';
import { House, nameOf } from './map.js';
import { sfx } from './sound.js';
import { DEAF, Icon, listen, Sheet, vibrate, Voice } from './ui.js';

export const stepOf = e => (STACK.includes(e.equip) ? 5 : { kg: 2.5, db: 1, bw: 2.5, as: 5 }[e.load]);
const near = n => Math.round(n * 100) / 100;

// 還能再做幾下：點一下就存，再點一次取消
export const Spare = ({ v, onPick, label = '還剩幾下' }) => html`<div class="pins spare" role="group" aria-label="還能再做幾下"><span>${label}</span>${[0, 1, 2, 3, 4].map(n => html`<button type="button" class="chip num" aria-pressed=${v === n} onClick=${() => onPick(v === n ? null : n)}>${n > 3 ? '4+' : n}</button>`)}</div>`;
// 重量下面那一行。有小加重的機器：推進去哪支就按哪支；輔助機：插越重幫越多，所以寫出實際拉起多重
export function Extra({ st, up, e, kg, add, onAdd, t }) {
  const [ask, setAsk] = useState(false), bw = C.bodyAt(st, t), pins = STACK.includes(e.equip) ? C.addsOf(st) : [], both = near(pins.reduce((a, b) => a + b, 0));
  const save = ev => { ev.preventDefault(); const v = +new FormData(ev.target).get('kg'), d = C.ymd(); up(s => { const old = s.inbody.find(i => i.date === d); old ? (old.kg = v) : s.inbody.push({ date: d, kg: v, smm: null, pbf: null, bmr: null }); }); setAsk(false); };
  if (pins.length) return html`<div class="pins"><span>小加重</span>${pins.map(p => { const on = add === p || add === both; return html`<button type="button" class="chip" aria-pressed=${on} onClick=${() => onAdd(on ? near(add - p) : add ? both : p)}>＋${p}</button>`; })}${add > 0 && html`<b class="num">共 ${near(kg + add)} kg</b>`}</div>`;
  if (e.load !== 'as') return null;
  return bw && !ask ? html`<p class="real">實際拉起 <b class="num">${near(Math.max(0, bw - kg))} kg</b><small>體重 ${bw} 減輔助 ${kg} <button type="button" class="link" onClick=${() => setAsk(true)}>改體重</button></small></p>`
    : html`<form class="row weigh" onSubmit=${save}><label>你的體重 <input class="in num" name="kg" type="number" inputmode="decimal" step="0.1" min="25" max="250" required defaultValue=${bw || ''} /> kg</label><button class="btn alt">存</button>${!bw && html`<small>輔助越重越輕鬆，要有體重才算得出你實際拉多少。</small>`}</form>`;
}

// init：{ at: [哪一次, 第幾組] } 改那一組；{ day, ex, start } 記到那一天、那個動作、那一次訓練
// 每個動作（每台機器）的備註：座椅第幾格、握哪裡。跟著帳號走，換手機也在
export function Memo({ st, up, id }) {
  const [edit, setEdit] = useState(false), text = st.notes[id] || '', save = q => { q.preventDefault(); const v = new FormData(q.target).get('t').trim(); up(s => { v ? s.notes[id] = v : delete s.notes[id]; }); setEdit(false); };
  return edit ? html`<form class="row memo" onSubmit=${save}><input class="in grow" name="t" maxlength="60" defaultValue=${text} aria-label=${`${EX[id].name}的備註`} placeholder="例如：座椅第 4 格、握寬的" autocomplete="off" ref=${el => el?.focus()} /><button class="btn">存</button></form>`
    : html`<button class=${`memo ${text ? 'on' : ''}`} onClick=${() => setEdit(true)}><${Icon} n="info" size=${17} />${text || '寫備註，例如座椅調第 4 格'}</button>`;
}
export function Pad({ st, up, say, crowd, init = {}, onMeal, onTell, onMore, onClose }) {
  const today = C.ymd(), used = useMemo(() => { const n = {}; for (const s of st.sessions) for (const x of s.sets) n[x.ex] = (n[x.ex] || 0) + 1; return n; }, [st.sessions]);
  // 常做的排前面，再來是這間健身房有器材的
  const pool = m => LIST.filter(e => e.main === m).map(e => ({ e, k: (used[e.id] || 0) * 9 + (!e.equip || st.gyms[st.gym].equip.includes(e.equip) ? 1 : 0) })).sort((a, b) => b.k - a.k).map(x => x.e.id);
  const [at, setAt] = useState(init.at || null), was = useRef(init.at && JSON.stringify(C.setAt(st, init.at))), [day, setDay] = useState(() => (init.at ? C.ymd(init.at[0]) : init.day || today));
  const [ex, setEx] = useState(() => [init.at && C.setAt(st, init.at)?.ex, init.ex, st.sessions.at(-1)?.sets.at(-1)?.ex].find(id => EX[id]) || pool('chest')[0]), e = EX[ex], part = e.main, time = e.load === 'sec' || e.load === 'min', hint = useMemo(() => C.suggest(st, ex), [ex]);
  // kg 是插的重量，不含小加重 add。on：正在改哪一格；typed：開始打字了沒（沒打過就整格換掉）。放在同一個 state，連按才不會漏字
  const fill = x => ({ kg: x.kg ? String(near(x.kg - (x.add || 0))) : e.load === 'bw' || e.load === 'as' ? '0' : '', add: x.add || 0, reps: String(x.reps || ''), rir: at || init.at ? x.rir ?? null : null, typed: false });
  const [v, setV] = useState(() => ({ ...fill(init.at ? C.setAt(st, init.at) || {} : hint), on: 'reps' })), [ear, setEar] = useState(false), [pop, setPop] = useState(0), { on } = v, put = x => setV(y => ({ ...y, ...x })), last = useRef();
  useEffect(() => { if (!at) setV({ ...fill(hint), on: time || hint.kg || e.load === 'bw' ? 'reps' : 'kg' }); }, [ex]);   // 改紀錄的時候換動作，重量次數不動
  const did = C.days(st).find(([d]) => d === day)?.[1].flatMap(s => s.sets.map((x, i) => ({ ...x, start: s.start, at: [s.start, i] }))) || [], mine = did.filter(x => x.ex === ex), here = C.town(st).find(b => b.part === part && b.from.some(f => f[0] === day)), n = did.filter(x => EX[x.ex]?.main === part).length, goal = n < 4 ? 4 : n < 8 ? 8 : 0, when = day === today ? '今天' : short(day);
  const key = k => { vibrate(8); setV(x => { const f = x.on, was = x.typed ? x[f] : ''; const t = k === '<' ? x[f].slice(0, -1) : k !== '.' ? (was + k).replace(/^0+(?=\d)/, '') : f === 'kg' && !was.includes('.') ? (was || '0') + '.' : was; return +t > (f === 'kg' ? 600 : 999) || /\.\d{3}/.test(t) ? x : { ...x, [f]: t, typed: true }; }); };
  const nudge = d => { vibrate(8); setV(x => ({ ...x, typed: false, [x.on]: String(Math.max(x.on === 'kg' ? 0 : 1, near((+x[x.on] || 0) + d * (x.on === 'kg' ? stepOf(e) : e.load === 'sec' ? 5 : 1)))) })); };
  const edit = x => { was.current = JSON.stringify(C.setAt(st, x.at)); setAt(x.at); setV({ ...fill(x), rir: x.rir ?? null, on: 'reps' }); }, leave = () => (init.at ? onClose() : setAt(null));
  const save = (kg = +v.kg || 0, reps = +v.reps || 0) => {
    if (!time && !kg && (e.load === 'kg' || e.load === 'db')) { put({ on: 'kg', typed: false }); return say('先按重量'); }
    if (!Number.isInteger(reps) || !reps) { put({ on: 'reps', typed: false }); return say(time ? '先按時間' : '先按次數'); }
    const add = STACK.includes(e.equip) ? v.add : 0, x = { ex, kg: time ? 0 : near(kg + add), reps, ...(add && { add }), ...(v.rir != null && !time && { rir: v.rir }) }, text = C.setText(st, { ...x, start: +new Date(day + 'T12:00') }), ncu = st.gyms[st.gym].crowd;
    if (at) { if (JSON.stringify(C.setAt(st, at)) !== was.current) return say('這一組剛剛在別的地方改過，關掉重開一次'); up(s => { C.fixSet(s, at, x, day); }); vibrate(30); say(`改好了：${e.name} ${text}${day === C.ymd(at[0]) ? '' : `，換到 ${short(day)}`}`); return leave(); }
    const old = C.best(st, ex), pr = old && C.strength(x, C.weightAt(st, +new Date(day + 'T12:00'))) > old * 1.001;
    up(s => { C.addSet(s, day, x, { start: C.ymd(init.start || 0) === day ? init.start : undefined, crowd: ncu ? crowd.n ?? null : null, quiet: !!(ncu && crowd.quiet) }); });
    vibrate(30); sfx(pr ? 'pr' : 'set'); put({ typed: false, rir: null }); setPop(k => k + 1); say(pr ? `新紀錄！${e.name} ${text}` : `${day === today ? '記好了' : `記到 ${short(day)} 了`}：${text}`);
  };
  const drop = () => { if (!confirm(`刪掉這一組？${e.name} ${C.setText(st, { ...C.setAt(st, at), start: at[0] })}`)) return; up(s => { C.fixSet(s, at, null); }); say('刪掉了'); leave(); };
  const hear = async () => { setEar(true); try { const said = await listen(), got = said.map(C.parseSet).find(Boolean); if (!got) return say(`聽到「${said[0]}」，沒聽懂。這樣說：60 公斤 8 下`); const kg = got.kg ?? (+v.kg || 0), reps = got.reps ?? +v.reps; put({ kg: String(kg), reps: String(reps) }); if (got.reps != null) save(kg, reps); } catch (why) { say(DEAF[why] || '沒聽清楚，再說一次'); } finally { setEar(false); } };
  // 電腦：直接用實體鍵盤打
  last.current = save;
  useEffect(() => { const f = q => { const k = q.key === 'Backspace' ? '<' : q.key; if (q.target.matches?.('input')) return; if (/^[\d.<]$/.test(k)) key(k); else if (q.key === 'Enter' && !q.repeat && q.target.closest?.('.keys, .nums, dialog:focus')) { q.preventDefault(); last.current(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const box = (k, unit) => html`<button class="digit num" aria-pressed=${on === k} aria-label=${`${unit} ${v[k] || '還沒填'}`} onClick=${() => put({ on: k, typed: false })}>${v[k] || '0'}<small>${unit}</small></button>`;
  return html`<${Sheet} title=${at ? '改這一組' : '記一組'} cls="pad" onClose=${onClose} head=${html`${at && html`<span>修改</span>`}<label class="when">${day === today ? '今天' : dayText(day)}<${Icon} n="down" size=${18} /><input type="date" aria-label="哪一天" max=${today} value=${day} onClick=${q => { try { q.target.showPicker(); } catch { /* 舊瀏覽器自己會開 */ } }} onChange=${q => { const d = q.target.value; if (d && d <= today) setDay(d); }} /></label>`}
      side=${at ? html`<button class="btn warn" onClick=${drop}>刪除</button>` : html`<button class="btn alt" onClick=${onTell}>一句話</button><button class="btn alt" onClick=${onMeal}>記一餐</button>`}>
    <div class="parts" role="group" aria-label="練哪裡">${Object.keys(MUSCLES).map(m => html`<button key=${m} aria-pressed=${part === m} style=${`--c:${HALL[m][1]}`} onClick=${() => m !== part && setEx(pool(m)[0])}><${House} part=${m} size=${44} />${MUSCLES[m]}</button>`)}</div>
    <div class="chips one">${[...new Set([ex, ...pool(part)])].slice(0, 6).map(id => html`<button class="chip" key=${id} aria-pressed=${id === ex} onClick=${() => setEx(id)}>${EX[id].name}</button>`)}<button class="chip" onClick=${() => onMore(setEx)}>其他動作</button></div>
    <div class="screen"><div class="grow1" key=${pop}><${House} part=${part} lv=${here?.lv || 1} size=${74} dim=${!here} /></div>
      <div><div class="nums">${!time && html`${box('kg', e.load === 'bw' ? '加重 kg' : e.load === 'as' ? '輔助 kg' : e.load === 'db' ? '單支 kg' : 'kg')}<i>×</i>`}${box('reps', { sec: '秒', min: '分鐘' }[e.load] || '下')}</div>
        <${Extra} st=${st} up=${up} e=${e} kg=${+v.kg || 0} add=${v.add} onAdd=${add => put({ add })} t=${+new Date(day + 'T12:00')} />${!time && html`<${Spare} v=${v.rir} onPick=${rir => put({ rir })} />`}<${Memo} key=${ex} st=${st} up=${up} id=${ex} />
        ${mine.length ? html`<div class="mine2" role="group" aria-label=${`${when}做的，點了可以改`}><span>${when}</span>${mine.map(x => html`<button class="set num" key=${x.at.join()} aria-pressed=${at?.join() === x.at.join()} onClick=${() => (at?.join() === x.at.join() ? leave() : edit(x))}>${C.setText(st, x)}</button>`)}</div>` : html`<p class="soft">${hint.last.length ? `上次 ${hint.last.slice(0, 3).map(x => C.setText(st, x)).join('、')}` : `記下去，鎮上就多一棟${nameOf(part)}`}</p>`}
        ${n > 0 && !at && part !== 'cardio' && html`<p class="soft">${when}${MUSCLES[part]} ${n} 組${goal ? `，再 ${goal - n} 組升級` : '，蓋到最高了'}</p>`}</div></div>
    ${ear && html`<p class="note" role="status">在聽了，說「${time ? '30 秒' : '60 公斤 8 下'}」</p>`}
    <div class="keys">${['7', '8', '9', '<', '4', '5', '6', '+', '1', '2', '3', '-', '.', '0'].map(k => html`<button class=${'<+-'.includes(k) ? 'fn' : ''} disabled=${k === '.' && on !== 'kg'} aria-label=${{ '<': '刪一個字', '+': '加一點', '-': '減一點', '.': '小數點' }[k]} onClick=${() => (k === '+' ? nudge(1) : k === '-' ? nudge(-1) : key(k))}>${k === '<' ? html`<${Icon} n="del" size=${26} />` : k === '+' ? '＋' : k === '-' ? '−' : k}</button>`)}
      ${Voice ? html`<button class="fn" aria-label="用說的" aria-pressed=${ear} disabled=${ear} onClick=${hear}><${Icon} n="mic" size=${24} /></button>` : html`<button class="fn" onClick=${() => put({ on: on === 'kg' ? 'reps' : 'kg', typed: false })} disabled=${time}>換格</button>`}<button class="ok" autofocus aria-label=${at ? '改好了，存起來' : '記下這一組'} onClick=${() => save()}><${Icon} n="ok" size=${32} /></button></div><//>`;
}
