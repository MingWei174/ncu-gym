// 跟練：松鼠示範、出聲數。做完的徒手動作會記成一次訓練。
import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import { guideAt } from './core.js';
import { EQUIP, EX, MUSCLES } from './data.js';
import { cuesOf, demoOf, drawDemo, repSec, SIZE } from './demo.js';
import { Tip } from './learn.js';
import { tipFor } from './tips.js';
import { Art, beep, Icon, quiet, Sheet, speak, unlock, vibrate } from './ui.js';

export const NAME = { jack: '開合跳', armcircle: '手臂繞圈', catcow: '貓牛式', birddog: '鳥狗式', child: '嬰兒式', downdog: '下犬式', cobra: '眼鏡蛇式', hipflex: '髖屈肌伸展', hamstring: '大腿後側伸展', quad: '大腿前側伸展', chestopen: '胸口伸展', sidebend: '體側伸展' };
const nameOf = m => EX[m]?.name || NAME[m];
// 動作:次數，或 動作:秒數s@補充。輪數、每個動作前的準備秒數
const ROUTINES = [
  ['練前暖身', '叫醒關節和心跳', 1, 8, 'jack:30s armcircle:30s catcow:30s bwsquat:10 lunge:10 birddog:8'],
  ['居家徒手', '沒去健身房也能練，3 輪', 3, 20, 'bwsquat:12 pushup:8 bridge:12 lunge:10 plank:30s'],
  ['核心', '不用器材，2 輪', 2, 15, 'plank:30s crunch:12 birddog:8 climber:30s'],
  ['練後伸展', '停住不彈，拉到緊就好', 1, 8, 'chestopen:30s quad:30s@左腳 quad:30s@右腳 hamstring:40s hipflex:30s@左腳在後 hipflex:30s@右腳在後 child:40s'],
  ['睡前瑜伽', '跟著呼吸慢慢做', 1, 8, 'catcow:45s downdog:30s cobra:20s hipflex:30s@左腳在後 hipflex:30s@右腳在後 sidebend:40s hamstring:40s child:60s'],
];
const stepsOf = ([, , rounds, ready, text]) => Array.from({ length: rounds }, () => text.split(' ')).flat().map((x, i) => { const [m, v, side = ''] = x.split(/[:@]/), n = v.endsWith('s') ? 0 : +v; return { m, n, side, len: n ? n * repSec(m) : parseInt(v), ready: i ? ready : 6 }; });
const mins = s => Math.round(s.reduce((a, x) => a + x.ready + x.len, 0) / 60);

// 左右滑可以轉著看
function Stage({ m, clock, g, deps, label }) {
  const s = useRef({ turn: 0 }).current;
  const down = e => { let x = e.clientX; const move = q => { s.turn += (q.clientX - x) * .7; x = q.clientX; }, end = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); }; addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end); };
  return html`<div class="demo" onPointerDown=${down}><${Art} w=${SIZE.w} h=${SIZE.h} live deps=${deps} label=${label} draw=${(ctx, w, h, t) => drawDemo(ctx, m, clock ? clock() : t, g, s.turn)} /></div>`;
}
const Cues = ({ m }) => html`<ol class="cues">${cuesOf(m).map(x => html`<li>${x}</li>`)}</ol>`;

// 單一動作的示範。onCount：在訓練中打開時，可以請松鼠帶著數
export function Demo({ id, g, onCount, onClose }) {
  const e = EX[id] || { name: NAME[id], also: [] }, m = demoOf(id), t = EX[id] && tipFor(e), from = useRef(performance.now());
  return html`<${Sheet} title=${e.name} onClose=${onClose}><${Stage} m=${m} g=${g} clock=${() => (performance.now() - from.current) / 1000} deps=${[m]} label=${`果果示範${e.name}`} />
    <p class="soft">${e.main && e.main !== 'cardio' ? `主要練${MUSCLES[e.main]}${e.also.length ? `，也會用到${e.also.map(k => MUSCLES[k]).join('、')}` : ''}。紅色是最用力的地方，` : ''}左右滑可以轉著看。</p>
    <${Cues} m=${id} />${onCount && html`<button class="btn big" onClick=${() => { unlock(true); onCount(); }}>果果帶我數</button>`}
    ${t && html`<${Tip} t=${t} />`}
    <p class="soft">${EQUIP[e.equip] ? `器材：${EQUIP[e.equip]}。` : ''}圖是示意，第一次做最好請教練看一下。會痛就停。</p><//>`;
}

export function Guide({ title, steps, g, st, up, onEnd, onClose }) {
  const [, tick] = useState(0), clock = useRef({ from: performance.now(), kept: 0, on: true }), got = useRef({}), said = useRef(''), hush = useRef(); hush.current = st.hush;
  const sec = () => { const c = clock.current; return c.kept + (c.on ? (performance.now() - c.from) / 1000 : 0); }, jump = s => { clock.current = { ...clock.current, from: performance.now(), kept: s }; tick(x => x + 1); };
  const now = guideAt(steps, sec()), s = steps[now.i], go = now.mode === 'go', reps = s?.n && go ? Math.floor(now.t / repSec(s.m)) : 0, left = Math.ceil(now.left), say = (key, f) => { if (said.current !== key) { said.current = key; f(); } }, talk = t => hush.current || speak(t);
  const hold = on => { clock.current = { from: performance.now(), kept: sec(), on }; if (!on) quiet(); tick(x => x + 1); };
  // 切到別的 App 或鎖螢幕就自動暫停，回來才不會跳掉好幾個動作
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 100), away = () => document.hidden && clock.current.on && hold(false); let lock; document.addEventListener('visibilitychange', away); navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {}); return () => { clearInterval(t); document.removeEventListener('visibilitychange', away); quiet(); lock?.release(); }; }, []);
  // 每個動作開始前報名字，做的時候出聲數；倒數 3 秒用嗶聲
  useEffect(() => {
    const was = steps[now.i - 1];
    if (now.mode !== 'go' && was && got.current[now.i - 1] === undefined) { got.current[now.i - 1] = was.n || Math.round(was.len); if (was.n) talk(String(was.n)); }
    if (now.mode === 'done') { talk('完成，做得好'); vibrate([200, 100, 200]); clock.current.on = false; onEnd(got.current); } else if (now.mode === 'ready') talk(`${now.i ? '接下來，' : ''}${nameOf(s.m)}，${s.side}${s.n ? `${s.n} 下` : `${s.len} 秒`}`); else { beep(1, 1175); vibrate(80); }
  }, [now.i, now.mode]);
  useEffect(() => { if (reps) talk(String(reps)); }, [reps]);
  useEffect(() => { if (clock.current.on && left > 0 && left <= 3 && (!go || !s.n)) say(`${now.i}${now.mode}${left}`, () => beep(1, 660)); }, [left]);
  if (!s) return null;
  const starts = i => steps.slice(0, i).reduce((a, x) => a + x.ready + x.len, 0), on = clock.current.on;
  const tally = () => { const did = s.n ? reps : Math.floor(now.t); got.current[now.i] = go && did >= (s.n || s.len) / 2 ? did : 0; };   // 做不到一半不算一組
  const skip = () => { tally(); quiet(); jump(starts(now.i + 1)); }, stop = () => { tally(); Object.values(got.current).some(Boolean) ? onEnd(got.current) : onClose(); };   // 中途關掉，做完的照樣記
  return html`<${Sheet} title=${title} onClose=${stop}>
    <${Stage} m=${s.m} g=${g} clock=${() => { const x = guideAt(steps, sec()); return x.t; }} deps=${[now.i]} label=${`果果示範${nameOf(s.m)}`} />
    <div class="row between top"><div><h2>${nameOf(s.m)}${s.side && `（${s.side}）`}</h2><p class="soft">${go ? (s.n ? `一共 ${s.n} 下` : '撐住') : now.i ? '休息，準備下一個' : '準備'}</p></div><b class="count num" aria-live="off">${go && s.n ? Math.min(reps + 1, s.n) : left}<small>${go && s.n ? '下' : '秒'}</small></b></div>
    <div class="meter"><i style=${`width:${Math.min(100, sec() / starts(steps.length) * 100)}%`}></i></div>
    <${Cues} m=${s.m} />
    <div class="row"><button class="btn grow" onClick=${() => hold(!on)}>${on ? '暫停' : '繼續'}</button><button class="btn alt" onClick=${skip}>跳過</button><button class="btn alt icon" aria-label=${st.hush ? '打開聲音' : '關掉聲音'} onClick=${() => { up(x => { x.hush = !x.hush; }); quiet(); }}><${Icon} n=${st.hush ? 'mute' : 'sound'} size=${22} /></button></div>
    ${steps.length > 1 && html`<p class="soft">第 ${now.i + 1} 個，一共 ${steps.length} 個。還有 ${Math.max(1, Math.ceil((starts(steps.length) - sec()) / 60))} 分鐘。</p>`}<//>`;
}

// 跟練清單。onLog(名稱, 組, 開始時間)：有做徒手肌力動作才會記
export function Follow({ st, up, say, g, onLog }) {
  const [run, setRun] = useState(null);
  const end = got => {
    const sets = run.steps.flatMap((x, i) => (EX[x.m] && got[i] > 0 ? [{ ex: x.m, kg: 0, reps: got[i], rest: null, t: null }] : [])), warm = run.name === '練前暖身';
    setRun(null); sets.length && !warm ? onLog(run.name, sets, run.start) : say(warm ? '暖身完成，開始練吧' : '完成了，今天辛苦了');
  };
  return html`<section id="follow"><h2>跟著果果做</h2><p class="soft">果果示範、出聲數，不用一直看手機。</p>
    <div>${ROUTINES.map(r => { const steps = stepsOf(r); return html`<button class="item" onClick=${() => { unlock(true); setRun({ name: r[0], steps, start: Date.now() }); }}><b>${r[0]}</b><span class="num">${mins(steps)} 分鐘</span><small>${r[1]}</small></button>`; })}</div>
    ${run && html`<${Guide} title=${run.name} steps=${run.steps} g=${g} st=${st} up=${up} onEnd=${end} onClose=${() => setRun(null)} />`}</section>`;
}
