// 首頁那張夾板。點一下會打開，往上拉也會：紙跟著手指拉長、夾子發亮、一路冒星星，拉過頭放手，整頁就彈開
import { html, useRef } from '../vendor/preact-htm.js';
import { sfx } from './sound.js';
import { calm } from './ticket.js';
import { Icon, vibrate } from './ui.js';

const FAR = 118, INKS = ['#FFD36B', '#FF9AC4', '#8FD8F5', '#9BE8A6', '#C9A6FF'];
export function Slip({ fold, off, open, children }) {
  const ref = useRef(), sky = useRef(), moved = useRef(false);
  const spark = n => { if (calm()) return; for (let i = 0; i < n; i++) { const s = document.createElement('i'), q = Math.random() * Math.PI, r = 50 + Math.random() * (n > 9 ? 190 : 80); s.style.cssText = `--x:${Math.cos(q) * r}px;--y:${-Math.sin(q) * r - 14}px;--r:${(Math.random() - .5) * 560}deg;--c:${INKS[Math.floor(Math.random() * 5)]};left:${50 + (Math.random() - .5) * (n > 9 ? 70 : 26)}%`; s.onanimationend = () => s.remove(); sky.current.append(s); } };
  const grab = e => {
    if (e.button) return; const el = ref.current, y0 = e.clientY, pad = parseFloat(getComputedStyle(el).paddingBottom); let dy = 0, step = 0; moved.current = false; el.setPointerCapture(e.pointerId);
    el.onpointermove = v => { dy = Math.max(0, y0 - v.clientY); if (dy > 6) moved.current = true; const k = Math.min(1, dy / FAR), s = Math.floor(dy / 24); el.style.setProperty('--k', k); el.style.paddingBottom = `${pad + dy * .92}px`; el.classList.toggle('tug', dy > 6); if (k === 1 && !el.classList.contains('full')) { sfx('get0'); vibrate([18, 30, 40]); spark(8); } el.classList.toggle('full', k === 1); if (s > step) { sfx('tick'); vibrate(5); spark(2); } step = s; };
    el.onpointerup = el.onpointercancel = v => { el.onpointermove = el.onpointerup = el.onpointercancel = null; const go = v.type === 'pointerup' && dy >= FAR; if (go) { spark(30); sfx('get1'); vibrate([30, 40, 90]); open(true); } el.classList.remove('tug', 'full'); el.style.paddingBottom = ''; el.style.setProperty('--k', 0); };
  };
  return html`<button ref=${ref} class=${`slip ${fold ? 'fold' : ''}`} inert=${off} onPointerDown=${grab} onClick=${() => { if (!moved.current) open(false); moved.current = false; }}><span class="lift" aria-hidden="true"><${Icon} n="up" size=${18} /><b></b></span><span class="motes" ref=${sky} aria-hidden="true"></span>${children}</button>`;
}
