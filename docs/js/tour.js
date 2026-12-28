// 阿鐵帶路：問「某某在哪」，牠就直接操作畫面走過去，每一步圈出要按的地方。去哪裡的清單在 places.js
import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import { Face } from './doll.js';
import { FIX, PLACE, SAYS } from './places.js';

const wait = ms => new Promise(ok => setTimeout(ok, ms)), text = e => `${e.getAttribute('aria-label') || ''} ${e.placeholder || ''} ${e.innerText || ''}`, seen = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
const pickBy = (sel, t) => [...document.querySelectorAll(sel)].filter(e => seen(e) && (!t || text(e).replace(/\s+/g, ' ').includes(t))).sort((a, b) => text(a).length - text(b).length)[0];
const FIND = { side: t => pickBy('.side button', t), nav: t => pickBy('.pill button', t), view: t => pickBy('.views button', t), fair: t => pickBy('.fairs button', t), who: t => pickBy('.who button', t), see: t => pickBy('#page button, #page input, .swap', t) || pickBy('#page h2, #page h3, #page summary', t), map: () => document.querySelector('.map canvas'), add: () => pickBy('.add'), set: () => pickBy('.hud .round'), slip: () => pickBy('.slip'), strip: () => pickBy('.strip .ticket') };
// 等它出現在畫面上。右邊那排收起來的話先打開
async function seek([k, t], live) { for (let i = 0; i < 25 && live(); i++) { const el = FIND[k](t); if (el) return el; const m = k === 'side' && document.querySelector('.side .menu[aria-expanded=false]'); if (m) m.click(); await wait(100); } return null; }

export function Tour({ id, go, d, onVisit, onEnd }) {
  const p = PLACE[id], [box, setBox] = useState(null), [i, setI] = useState(0), [end, setEnd] = useState(''), el = useRef();
  useEffect(() => {
    let on = true; const live = () => on, look = setInterval(() => { const r = el.current?.isConnected && (el.current.matches('.map canvas') ? { left: innerWidth / 2 - 150, top: innerHeight / 2 - 150, width: 300, height: 250 } : el.current.getBoundingClientRect()); setBox(r ? [r.left - 7, r.top - 7, r.width + 14, r.height + 14].map(Math.round) : null); }, 60);
    // 在地圖上：點一下只是關掉，不要順便點到後面的建築
    const stop = e => { if (!el.last) return; if (p.path[0][0] === 'map' && e.type === 'pointerdown') e.stopPropagation(); onEnd(); }; addEventListener('pointerdown', stop, true); addEventListener('keydown', stop, true);
    (async () => {
      go(''); await wait(420); el.last = false; if (p.path[0][0] === 'map') { el.last = true; onVisit(id); await wait(700); if (!on) return; }
      for (let k = 0; k < p.path.length && on; k++) {
        const e = await seek(p.path[k], live), last = k === p.path.length - 1; if (!on) return; if (!e) { el.current = null; setEnd(/^(friends|team|rank|acct)$/.test(id) ? '這裡要先登入才看得到。' : '現在看不到這個按鈕，可能要先有紀錄，或還沒開放。'); await wait(400); el.last = true; return; }
        const inside = e.closest('#page'); if (inside && !e.closest('.views')) e.scrollIntoView({ block: 'center' }); el.current = e; setI(k); await wait(last ? 500 : 1050); if (!on) return; if (!last || p.path[k][0] === 'view' || p.path[k][0] === 'fair') { e.click(); await wait(380); } if (last) { if (!e.isConnected) el.current = await seek(p.path[k], live); el.last = true; }   // 按下去以後整排按鈕可能換了一批，重新圈
      }
    })();
    return () => { on = false; clearInterval(look); removeEventListener('pointerdown', stop, true); removeEventListener('keydown', stop, true); };
  }, [id]);
  const low = !box || box[1] + box[3] / 2 < innerHeight / 2, last = i === p.path.length - 1, [k, t] = p.path[i];
  return html`<div class="tour" role="status">${box && html`<i class="hole" style=${`left:${box[0]}px;top:${box[1]}px;width:${box[2]}px;height:${box[3]}px`}></i>`}<div class="lead" style=${box ? (low ? `top:${Math.min(innerHeight - 130, box[1] + box[3] + 16)}px` : `bottom:${Math.min(innerHeight - 130, innerHeight - box[1] + 16)}px`) : 'top:42%'}><${Face} d=${{ ...d, bg: '' }} size=${50} /><p><b>${end || (last ? `到了，${p.name}在這裡` : `先按${t ? SAYS[k](t) : FIX[k]}`)}</b><small>${end || last ? '點一下畫面就關掉' : `第 ${i + 1} 步，一共 ${p.path.length} 步`}</small></p></div></div>`;
}
