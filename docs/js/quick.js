// 省時間的幾個入口：拍照問 AI（食物、菜單、器材、課表共用同一個視窗）、一句話記整次訓練
import { html, useEffect, useMemo, useState } from '../vendor/preact-htm.js';
import { FIREBASE, RECAPTCHA } from './config.js';
import * as C from './core.js';
import { EQUIP, EX, MUSCLES } from './data.js';
import { demoOf } from './demo.js';
import { stepOf } from './pad.js';
import * as S from './social.js';
import { DEAF, Icon, listen, Sheet, Shot, Voice } from './ui.js';

export const AI = !!(FIREBASE && RECAPTCHA);   // 有開通才顯示拍照鈕

// 拍一張照片問 AI：先登入、先同意，才會選照片。job(照片) 回傳結果；children(結果, 重拍) 畫結果，空的就當沒看到
export function Snap({ title, hint, none, job, st, up, soc, say, go, onClose, children }) {
  const [busy, setBusy] = useState(false), [got, setGot] = useState(null);
  const send = async f => { setBusy(true); try { const x = await job(f); (Array.isArray(x) ? x.length : x) ? setGot(x) : say(none); } catch (e) { say(e.say || '辨識失敗，等一下再試'); } finally { setBusy(false); } };
  const body = !soc.user ? html`<p>拍照辨識用的是 Google 的 AI，要先登入。</p><button class="btn" onClick=${() => { onClose(); go('friends'); }}>去登入</button>`
    : !st.ai ? html`<p>照片會傳給 Google 的 AI（Gemini 免費版）辨識，App 不會存下來。</p><p><b>Google 可能用這些照片改進產品，也可能有真人看到。</b>所以不要拍到人、證件，或有姓名的文件。</p><p>Google 規定滿 18 歲才能使用。</p><button class="btn" onClick=${() => up(s => { s.ai = true; })}>我滿 18 歲，同意</button>`
    : got ? children(got, () => setGot(null))
    : html`<p>${hint}</p><${Shot} big busy=${busy} onFile=${send} />`;
  return html`<${Sheet} title=${title} onClose=${onClose}>${body}<//>`;
}

// 讀身體數值：機器印的報告可以只在手機裡讀；手寫的要問 AI，送出前先把有名字的地方裁掉。讀到的先給人對過，onSave 才存
export function Scan({ file, st, up, soc, say, go, onClose, onSave }) {
  const src = useMemo(() => URL.createObjectURL(file), [file]), [cut, setCut] = useState(14), [busy, setBusy] = useState(false), [rows, setRows] = useState(null), can = AI && soc.user;
  useEffect(() => () => URL.revokeObjectURL(src), [src]);
  const read = async (job, none) => { setBusy(true); try { const r = await job(); r.length ? setRows(r) : say(none); } catch (e) { console.warn(e); say(e.say || (navigator.onLine ? '讀不出來，先自己填' : '現在沒有網路')); } finally { setBusy(false); } };
  const ask = () => { up(s => { s.ai = true; }); read(() => S.body(file, cut / 100), '這張讀不出數字，拍近一點、拍正再試'); };
  const here = () => read(async () => { const r = await (await import('./ocr.js')).readReport(file); return r ? [r] : []; }, '手機裡的辨識讀不出這張。手寫的要用 AI 讀');
  const save = ev => { ev.preventDefault(); const f = new FormData(ev.target), v = x => (x ? +x : null); if (onSave(rows.map((_, i) => ({ date: f.get(`date${i}`), ...Object.fromEntries(Object.keys(C.BODY).filter(k => f.has(k + i)).map(k => [k, v(f.get(k + i))])) })))) onClose(); };
  if (rows) return html`<${Sheet} title="跟紙上的對一下" onClose=${onClose}><form onSubmit=${save}>${rows.map((r, i) => html`<fieldset class="grid2" key=${i}><label class="f full">${rows.length > 1 ? `第 ${i + 1} 次的日期` : '日期'}<input type="date" name=${`date${i}`} max=${C.ymd()} defaultValue=${r.date || (rows.length > 1 ? '' : C.ymd())} required /></label>${Object.entries(C.BODY).filter(([k]) => k === 'kg' || r[k]).map(([k, [name, unit, lo, hi]]) => html`<label class="f">${name} ${unit}<input type="number" name=${k + i} step="0.1" min=${lo} max=${hi} required=${k === 'kg'} inputmode="decimal" defaultValue=${r[k]} /></label>`)}</fieldset>`)}
    ${rows.some(r => r.part) && html`<p class="note">紙上的骨骼肌是 %，換算成公斤了。它跟 InBody 機器量的算法不一樣，兩種不要拿來互相比。</p>`}${rows.some(r => r.bicep || r.thigh) && html`<p class="soft">手臂和大腿是左右的平均。</p>`}<button class="btn big">${rows.length > 1 ? `${rows.length} 次都存起來` : '存起來'}</button></form><//>`;
  return html`<${Sheet} title="讀這張" onClose=${onClose}><div class="peek"><img src=${src} alt="你選的照片" />${can && html`<i style=${`height:${cut}%`}></i>`}</div>
    ${busy ? html`<p class="btn big wait" role="status">讀取中，大約 10 到 20 秒</p>` : html`${can ? html`<label class="f">把有名字、學號的地方遮掉再送<input type="range" min="0" max="45" value=${cut} onInput=${e => setCut(+e.target.value)} /></label>
      <button class="btn big" onClick=${ask}>${st.ai ? '用 AI 讀，手寫也可以' : '我滿 18 歲，同意用 AI 讀'}</button><p class="soft">深色遮住的部分不會送出去，剩下的照片會傳給 Google 的 AI（Gemini 免費版）。<b>Google 可能用來改進產品，也可能有真人看到。</b>App 不會存照片。</p>` : AI && html`<p>手寫的要用 AI 才讀得出來，<button class="link" onClick=${() => { onClose(); go('friends'); }}>登入</button>後可以用。</p>`}
      <button class="btn alt" onClick=${here}>不上傳，在這台裝置裡讀</button><p class="soft">只認得 InBody 機器印出來的報告。第一次會下載約 7 MB 的辨識程式。</p>`}<//>`;
}

// 健康 App 的步數截圖：讀到的先給你看過再存
export function StepShot(props) {
  const { up, say, onClose } = props;
  return html`<${Snap} ...${props} title="讀健康 App 截圖" hint="選步數那一頁的截圖。只留步數那一塊，不要截到名字、心率這些。" none="這張看不到步數，換一張再試" job=${S.steps}>${(rows, again) => html`<form onSubmit=${e => { e.preventDefault(); const f = new FormData(e.target); up(s => { rows.forEach((r, i) => { const n = +f.get(`n${i}`); if (n > 0) s.steps[r.d] = Math.min(2e5, Math.round(n)); }); }); say(`${rows.length} 天的步數記好了`); onClose(); }}>${rows.map((r, i) => html`<label class="f" key=${r.d}>${r.d.replaceAll('-', '/')}<input class="num" type="number" name=${`n${i}`} min="0" max="200000" inputmode="numeric" defaultValue=${r.n} /></label>`)}<button class="btn big">存起來</button><button type="button" class="btn alt" onClick=${again}>換一張</button></form>`}<//>`;
}
// 拍器材：認出是哪台、練哪裡，點動作看示範。open(動作)：打開示範
export function Machine(props) {
  const { st, up, say, open } = props, gym = st.gyms[st.gym];
  return html`<${Snap} ...${props} title="這台怎麼用" hint="把整台器材拍進去，不要拍到其他人。認得出來就告訴你練哪裡、怎麼做。" none="看不出是哪一台，換個角度再拍一次" job=${f => S.machine(f).then(m => (m.name || m.moves.length ? m : null))}>${(m, again) => html`
    <h3>${EQUIP[m.equip] || m.name}</h3>${m.part && html`<p>主要練${MUSCLES[m.part]}。${m.moves.length ? '點動作，果果做給你看：' : ''}</p>`}
    ${m.moves.length ? html`<div class="chips">${m.moves.map(id => html`<button class="chip" disabled=${!demoOf(id)} onClick=${() => open(id)}>${EX[id].name}</button>`)}</div>` : html`<p>這台不在 App 的清單裡，問一下現場的教練怎麼用。</p>`}
    ${m.equip && (gym.equip.includes(m.equip) ? html`<p class="soft">${gym.name}的器材清單已經有這台。</p>` : html`<button class="btn" onClick=${() => { up(s => { const g = s.gyms[s.gym]; g.equip.push(m.equip); g.ok = true; }); say(`加進${gym.name}了，之後排課表會用到`); }}>加進${gym.name}的器材清單</button>`)}
    <p class="note">AI 用看的認，可能會認錯。第一次用請先看器材上的說明貼紙，或問現場的教練。</p><button class="btn alt" onClick=${again}>再拍一台</button>`}<//>`;
}

// 一句話記整次：先用手機裡的規則讀，讀不懂、也同意過用 AI，才問 AI。記之前一定讓你看過
export function Tell({ st, up, soc, say, crowd, text = '', onClose }) {
  const [t, setT] = useState(text), [list, setList] = useState(() => (text ? C.parseLog(st, text) : [])), [ear, setEar] = useState(false), [busy, setBusy] = useState(false), ago = C.daysAgo(t), heavy = o => ['kg', 'db'].includes(EX[o.ex].load), loaded = o => heavy(o) || EX[o.ex].load === 'as';
  const read = async x => {
    const got = C.parseLog(st, x); if (got.length) return setList(got);
    if (!AI || !soc.user || !st.chat) return say('沒聽懂。這樣說：臥推 60 公斤三組八下');
    setBusy(true); try { const g = await S.askLog(x); g.length ? setList(g) : say('沒讀到動作和次數，換個說法'); } catch (e) { say(e.say); } finally { setBusy(false); }
  };
  const hear = async () => { setEar(true); try { const x = (await listen())[0]; setT(x); await read(x); } catch (why) { say(DEAF[why] || '沒聽清楚，再說一次'); } finally { setEar(false); } };
  const edit = (i, f) => setList(l => l.map((o, k) => (k === i ? { ...o, sets: f(o.sets), guess: false } : o)).filter(o => o.sets.length)), kg = (i, d) => edit(i, s => s.map(x => ({ ...x, kg: Math.max(0, Math.round((x.kg + d) * 100) / 100) })));
  const unit = { min: '分鐘', sec: '秒' }, show = o => { const wt = x => `${EX[o.ex].load === 'as' ? '輔助 ' : ''}${x.add ? `${Math.round((x.kg - x.add) * 100) / 100}+${x.add}` : x.kg} kg × `, w = [...new Set(o.sets.map(wt))], u = unit[EX[o.ex].load] || '下'; return w.length === 1 ? `${o.sets[0].kg || heavy(o) ? w[0] : ''}${o.sets.map(x => x.reps).join('、')} ${u}` : o.sets.map(x => wt(x) + x.reps).join('、'); };
  const n = list.reduce((a, o) => a + o.sets.length, 0), blank = list.find(o => heavy(o) && o.sets.some(x => !x.kg)), ncu = st.gyms[st.gym].crowd;
  const save = () => { up(s => { C.logAll(s, list, ago, ncu ? crowd.n ?? null : null, !!(ncu && crowd.quiet)); }); say(`記好了：${list.length} 個動作，${n} 組`); onClose(); };
  return html`<${Sheet} title="一句話記整次" onClose=${onClose}><form class="block" style="padding:0;margin:0" onSubmit=${e => { e.preventDefault(); if (t.trim()) read(t); }}>
      <textarea class="in" rows="3" maxlength="400" aria-label="這次練了什麼" placeholder="臥推 60 三組八下，划船 50 三組十下" value=${t} onInput=${e => setT(e.target.value)}></textarea>
      <div class="row"><button class="btn grow" disabled=${busy}>${busy ? '讀取中' : '讀出來'}</button>${Voice && html`<button type="button" class="btn alt icon" aria-label="用說的" aria-pressed=${ear} disabled=${ear || busy} onClick=${hear}><${Icon} n="mic" size=${22} /></button>`}</div></form>
    ${list.length ? html`<div>${list.map((o, i) => html`<div class="tpl" key=${i}>${o.alt ? html`<select class="in" aria-label="換成別的動作" value=${o.ex} onChange=${e => { const ex = e.target.value; setList(l => l.map((x, k) => (k === i ? { ...x, ex } : x))); }}>${o.alt.map(id => html`<option value=${id}>${EX[id].name}</option>`)}</select>` : html`<b>${EX[o.ex].name}</b>`}<span class="num">${o.sets.length} 組</span><small>${show(o)}${o.guess ? '（沒聽到重量，先帶上次的）' : ''}</small>
        <div class="row wrap">${loaded(o) && html`<button type="button" class="btn alt" aria-label="重量減一點" onClick=${() => kg(i, -stepOf(EX[o.ex]))}>− kg</button><button type="button" class="btn alt" aria-label="重量加一點" onClick=${() => kg(i, stepOf(EX[o.ex]))}>＋ kg</button>`}<button type="button" class="btn alt" onClick=${() => edit(i, s => s.slice(0, -1))}>少一組</button><button type="button" class="btn alt" onClick=${() => edit(i, s => [...s, { ...s.at(-1) }])}>多一組</button><button type="button" class="link" onClick=${() => edit(i, () => [])}>刪掉</button></div></div>`)}</div>
      ${blank && html`<p class="note">${EX[blank.ex].name}還沒有重量，按 ＋ kg 補上，或在句子裡加「60 公斤」再讀一次。</p>`}
      <button class="btn big go" disabled=${!!blank} onClick=${save}>${ago ? `記到${ago > 1 ? '前天' : '昨天'}` : '全部記下來'}，${n} 組</button>`
      : html`<p class="soft">講動作、重量、組數和次數就好，一次講完全部。說「昨天」會補記到昨天；小加重說「40 加 1.5」。</p>`}<//>`;
}
