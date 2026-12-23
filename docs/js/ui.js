// 共用小元件：圖示、槓片進度、加減按鈕、圖表、彈窗
import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import { hm } from './core.js';

// 圓頭線條，跟 Logo 同一套粗細
const ICONS = {
  home: 'M4 11.2 12 4l8 7.2V18.6a1.9 1.9 0 0 1-1.9 1.9H5.9A1.9 1.9 0 0 1 4 18.6zM12 20.5v-5.5',
  train: 'M3 10v4M7 6.5v11M17 6.5v11M21 10v4M7 12h10',
  crowd: 'M9 10.8a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8zM3 20c0-3.6 2.6-5.6 6-5.6s6 2 6 5.6M16.2 4.4a3.4 3.4 0 0 1 0 6M18 14.8c2 .7 3 2.5 3 5.2',
  body: 'M12 7.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8zM4.5 10.6c4.8 1.3 10.2 1.3 15 0M12 11.6v4M8.4 21.4 12 15.6l3.6 5.8',
  friends: 'M7.2 12.4V7a1.6 1.6 0 0 1 3.2 0v4.6V4.9a1.6 1.6 0 0 1 3.2 0v6.7V6.3a1.6 1.6 0 0 1 3.2 0v6.5V9.6a1.6 1.6 0 0 1 3.2 0v4.6c0 4.2-2.8 7.2-6.8 7.2-3 0-4.8-1.3-6.2-3.7L4 13.8a1.6 1.6 0 0 1 2.7-1.7l.5.7',
  more: 'M4 6.5h8M18 6.5h2M4 12h2M12 12h8M4 17.5h9M19 17.5h1M15 8.7a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4zM9 14.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4zM16 19.7a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z',
  mic: 'M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 0 0-7 0v5A3.5 3.5 0 0 0 12 15zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3',
  sound: 'M4 9.5v5h3.4l4.6 4v-13l-4.6 4zM15.6 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8',
  mute: 'M4 9.5v5h3.4l4.6 4v-13l-4.6 4zM16 9.6l4.8 4.8M20.8 9.6 16 14.4',
  code: 'M4 6v12M8 6v12M11 6v12M15 6v12M17.6 6v12M20.4 6v12',
  photo: 'M4.8 7.8h2.8L9 5.4h6l1.4 2.4h2.8A1.8 1.8 0 0 1 21 9.6v8a1.8 1.8 0 0 1-1.8 1.8H4.8A1.8 1.8 0 0 1 3 17.6v-8a1.8 1.8 0 0 1 1.8-1.8zM12 16.6a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8z',
};
const NUT = 'M118 290C124 366 172 414 228 428C243 432 249 442 256 462C263 442 269 432 284 428C340 414 388 366 394 290Z', CAP = 'M88 238C88 184 160 158 256 158C352 158 424 184 424 238C424 262 410 272 390 272H122C102 272 88 262 88 238Z', GRIP = 'M176 186C146 140 146 66 206 66H306C366 66 366 140 336 186';
// 松果 = Logo 的壺鈴松果
export const Icon = ({ n, size = 24 }) => n === 'cone' ? html`<svg width=${size} height=${size} viewBox="38 36 436 436" fill="currentColor" aria-hidden="true"><path d=${GRIP} fill="none" stroke="currentColor" stroke-width="44" stroke-linecap="round" /><path d=${NUT} opacity=".72" /><path d=${CAP} /></svg>`
  : html`<svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${ICONS[n]} /></svg>`;

// ---------- 聲音、震動、畫布 ----------
export const vibrate = p => navigator.vibrate?.(p);
let audio;
// iPhone 要在按下按鈕的當下叫一次，之後才出得了聲音。說話會把音樂壓小聲，所以要出聲數的時候才開 voice
export const unlock = voice => { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); if (voice) window.speechSynthesis?.speak(new SpeechSynthesisUtterance(' ')); };
export const beep = (times = 2, pitch = 880) => { if (!audio) return; for (let k = 0; k < times; k++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + k * .25; o.frequency.value = pitch; g.gain.value = .12; o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .15); } };
export const speak = text => { if (!window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-TW'; u.rate = 1.15; speechSynthesis.speak(u); };
export const quiet = () => window.speechSynthesis?.cancel();

const calm = matchMedia('(prefers-reduced-motion: reduce)');
// 用 canvas 跑低幀率像素動畫；draw(ctx, w, h, 秒)。live：使用者自己打開的示範，減少動態時也要動
export function Pixels({ h, scale, minW, maxW, draw, deps, label, live, every = 120 }) {
  const ref = useRef();
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d', { willReadFrequently: true });
    let raf, last = -1e9, dirty = true;
    const fit = () => { if (!cv.clientWidth) return; const w = Math.max(minW, Math.min(maxW, Math.round(cv.clientWidth / scale))); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } dirty = true; };
    const ro = new ResizeObserver(fit); ro.observe(cv); fit();
    const still = () => calm.matches && !live;
    const loop = t => { raf = requestAnimationFrame(loop); if (document.hidden || !cv.clientWidth || (still() ? !dirty : t - last < every)) return;   // 看不到就不畫，省電
      last = t; dirty = false; draw(ctx, cv.width, h, still() ? .4 : t / 1000); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, deps);
  return html`<canvas ref=${ref} role="img" aria-label=${label}></canvas>`;
}

// 每 10% 套一片槓片，由重到輕：紅、藍、黃、綠、白
const PLATES = [['--red', 30], ['--red', 30], ['--red', 30], ['--blue', 28], ['--blue', 28], ['--yellow', 24], ['--yellow', 24], ['--green', 20], ['--green', 20], ['--panel', 15]];
export const Barbell = ({ v, label }) => html`<div class="barbell" role="img" aria-label=${label}>${PLATES.map(([c, h], i) => html`<i class=${v * 10 > i + .001 ? 'on' : ''} style=${`--c:var(${c});height:${h}px`}></i>`)}</div>`;

export function Step({ label, value, onChange, step = 1, min = 0, max = 600 }) {
  const [draft, setDraft] = useState(null);   // 打字打到一半時，不讓畫面更新把內容蓋掉
  const fix = v => Math.min(max, Math.max(min, Math.round(v * 100) / 100));
  return html`<div class="step"><div>
    <button type="button" aria-label=${`${label}減 ${step}`} onClick=${() => onChange(fix(value - step))}>−</button>
    <input type="number" inputmode="decimal" aria-label=${label} style=${String(draft ?? value).length > 4 ? 'font-size:21px' : ''} value=${draft ?? value} onFocus=${e => e.target.select()} onInput=${e => { setDraft(e.target.value); if (e.target.value !== '') onChange(fix(+e.target.value)); }} onBlur=${() => setDraft(null)} />
    <button type="button" aria-label=${`${label}加 ${step}`} onClick=${() => onChange(fix(value + step))}>＋</button>
  </div><small>${label}</small></div>`;
}

export function Sheet({ title, onClose, children }) {
  const ref = useRef();
  useEffect(() => { ref.current.showModal(); }, []);
  return html`<dialog ref=${ref} onClose=${onClose} onClick=${e => e.target === ref.current && ref.current.close()} aria-label=${title}><div>
    <div class="row between"><h2>${title}</h2><button class="btn alt" onClick=${() => ref.current.close()}>關閉</button></div>${children}</div></dialog>`;
}

const path = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
const ticks = (lo, hi) => { const raw = (hi - lo) / 3, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 5, 10].map(k => k * p).find(k => k >= raw); const out = []; for (let v = Math.ceil(lo / s) * s; v <= hi + 1e-9; v += s) out.push(+v.toFixed(6)); return out; };

// InBody 用：單一數值隨日期變化
export function Trend({ name, unit, points }) {
  const W = 340, H = 118, L = 34, R = 46, T = 12, B = 20, [pick, setPick] = useState(null);
  const vs = points.map(p => p.v), pad = Math.max(.5, (Math.max(...vs) - Math.min(...vs)) * .25), lo = Math.min(...vs) - pad, hi = Math.max(...vs) + pad;
  const t0 = +new Date(points[0].d), span = +new Date(points.at(-1).d) - t0 || 1;
  const X = d => points.length < 2 ? (L + W - R) / 2 : L + (new Date(d) - t0) / span * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const cur = points[pick ?? points.length - 1], diff = cur.v - points[0].v;
  const move = e => { const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W; setPick(points.reduce((a, p, i) => Math.abs(X(p.d) - x) < Math.abs(X(points[a].d) - x) ? i : a, 0)); };
  return html`<div><div class="row between wrap" style="gap:0 10px"><h3>${name}</h3><span class="num">${cur.d.slice(5)} <b>${cur.v}</b> ${unit}${points.length > 1 ? html`<small> 比第一次${diff >= 0 ? '多' : '少'} ${Math.abs(diff).toFixed(1)}</small>` : ''}</span></div>
    <svg class="chart" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${`${name}：${points.map(p => `${p.d} ${p.v}${unit}`).join('、')}`} onPointerMove=${move} onPointerDown=${move} onPointerLeave=${() => setPick(null)}>
      ${ticks(lo, hi).map(v => html`<g><line class="g" x1=${L} x2=${W - R} y1=${Y(v)} y2=${Y(v)} /><text x=${L - 6} y=${Y(v) + 4} text-anchor="end">${v}</text></g>`)}
      <text x=${L} y=${H - 4}>${points[0].d.slice(5)}</text>${points.length > 1 && html`<text x=${W - R} y=${H - 4} text-anchor="end">${points.at(-1).d.slice(5)}</text>`}
      <path d=${path(points.map(p => [X(p.d), Y(p.v)]))} fill="none" stroke="var(--beam)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
      ${points.map((p, i) => html`<circle cx=${X(p.d)} cy=${Y(p.v)} r=${p === cur ? 5 : 4} fill="var(--beam)" stroke="#fff" stroke-width="2" />`)}
      <text class="v" x=${X(points.at(-1).d) + 9} y=${Y(points.at(-1).v) + 4}>${points.at(-1).v}</text>
    </svg></div>`;
}

// 人潮：今天實際、接下來的預測、平常這天
export function CrowdChart({ today, usual, ahead, nowM, live }) {
  const W = 340, H = 190, L = 26, R = 10, T = 16, B = 22, [pick, setPick] = useState(null);
  const t0 = 540, t1 = 1260, top = Math.max(20, ...today.map(p => p[1]), ...usual.map(p => p[1]), ...ahead.map(p => p[1]), live || 0) * 1.1;
  const X = m => L + (m - t0) / (t1 - t0) * (W - L - R), Y = v => T + (1 - v / top) * (H - T - B), at = (a, m) => a.reduce((b, p) => (Math.abs(p[0] - m) < Math.abs((b?.[0] ?? 1e9) - m) ? p : b), null), near = (a, m) => { const p = at(a, m); return p && Math.abs(p[0] - m) <= 10 ? Math.round(p[1]) : null; };
  const m = pick ?? nowM, say = (live != null && Math.abs(m - nowM) < 6 ? [['現在', live], ['平常', near(usual, m)]] : [['今天', m < nowM ? near(today, m) : null], ['預測', m > nowM ? near(ahead, m) : null], ['平常', near(usual, m)]]).filter(x => x[1] != null);
  const move = e => { const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W; setPick(Math.round(Math.min(t1, Math.max(t0, t0 + (x - L) / (W - L - R) * (t1 - t0))) / 10) * 10); };
  const inside = a => a.filter(p => p[0] >= t0 && p[0] <= t1);
  return html`<div>
    <div class="legend"><span><i style="--c:var(--beam)"></i>今天</span>${ahead.length > 0 && html`<span><i class="d" style="--c:var(--beam)"></i>預測</span>`}${usual.length > 0 && html`<span><i style="--c:var(--floor)"></i>平常這天</span>`}</div>
    <p class="num" aria-live="off"><b>${hm(m)}</b> ${say.map(([k, v]) => `${k} ${v} 人`).join('，') || '沒有資料'}</p>
    <svg class="chart" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label="重訓室人數，早上九點到晚上九點" onPointerMove=${move} onPointerDown=${move} onPointerLeave=${() => setPick(null)}>
      ${ticks(0, top).map(v => html`<g><line class="g" x1=${L} x2=${W - R} y1=${Y(v)} y2=${Y(v)} /><text x=${L - 5} y=${Y(v) + 4} text-anchor="end">${v}</text></g>`)}
      ${[9, 12, 15, 18, 21].map(h => html`<text x=${X(h * 60)} y=${H - 5} text-anchor=${h === 21 ? 'end' : h === 9 ? 'start' : 'middle'}>${h}:00</text>`)}
      ${usual.length > 0 && html`<path d=${path(inside(usual).map(p => [X(p[0]), Y(p[1])]))} fill="none" stroke="var(--floor)" stroke-width="2" stroke-linejoin="round" />`}
      ${today.length > 0 && html`<path d=${path(inside(today).map(p => [X(p[0]), Y(p[1])]))} fill="none" stroke="var(--beam)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />`}
      ${ahead.length > 0 && html`<path d=${path(inside(ahead).map(p => [X(p[0]), Y(p[1])]))} fill="none" stroke="var(--beam)" stroke-width="2.5" stroke-dasharray="1 5" stroke-linecap="round" />`}
      ${m >= t0 && m <= t1 && html`<line x1=${X(m)} x2=${X(m)} y1=${T} y2=${H - B} stroke="var(--soft)" stroke-width="1" />`}
      ${live != null && nowM >= t0 && nowM <= t1 && html`<circle cx=${X(nowM)} cy=${Y(live)} r="5" fill="var(--beam)" stroke="#fff" stroke-width="2" />`}
    </svg>
  </div>`;
}

// 橫條圖，虛線是建議值：每部位幾組、每天幾克蛋白質都用這個
export function SetBars({ rows, goal = 10, unit = '組', label = '這週組數' }) {
  const W = 340, L = 44, R = 34, rh = 26, H = rows.length * rh + 22, max = Math.max(goal * 1.4, ...rows.map(r => r.n)), X = v => L + v / max * (W - L - R);
  return html`<svg class="chart" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${`${label}：${rows.map(r => `${r.name} ${r.n} ${unit}`).join('、')}，建議 ${goal} ${unit}`}>
    ${rows.map((r, i) => html`<g><text x=${L - 8} y=${i * rh + 17} text-anchor="end">${r.name}</text>${r.n > 0 && html`<path d=${`M${L} ${i * rh + 5}H${X(r.n) - 4}q4 0 4 4v8q0 4-4 4H${L}z`} fill="var(--beam)" />`}<text class="v" x=${X(r.n) + 6} y=${i * rh + 18}>${r.n}</text></g>`)}
    <line x1=${X(goal)} x2=${X(goal)} y1="0" y2=${H - 18} stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="6 4" /><text x=${X(goal)} y=${H - 5} text-anchor="middle">建議 ${goal} ${unit}</text>
  </svg>`;
}
