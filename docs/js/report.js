// 週報、月報：跟前一段時間比、下次該練什麼、存成一張可以分享的圖
import { html, useMemo, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { EX, MUSCLES } from './data.js';
import { picture as town, townOf } from './map.js';
import { MARKS, rewards } from './rewards.js';
import { DRAW } from './marks.js';
import { still } from './doll.js';
import * as T from './town.js';
import { dogName } from './wear.js';
import { SetBars } from './ui.js';

const SCOOTER = 110;   // 一台機車大約 110 公斤，拿來感受總重量
const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
async function picture(st, r, title, look, best) {
  const cv = canvas(1080, 1350), x = cv.getContext('2d'), px = canvas(1080, 590), y = px.getContext('2d'), logo = new Image();
  y.scale(2, 2); town(y, 'share', 540, 295, 2, { ...townOf(st, rewards(st)), soon: [], n: 0, word: '健好就瘦', ...look }); x.drawImage(px, 0, 0);
  x.fillStyle = '#FFF0D6'; x.fillRect(0, 590, 1080, 760);
  const text = (t, X, Y, size, color = '#2A2140', align = 'left') => { x.font = `700 ${size}px GoRound, system-ui, sans-serif`; x.fillStyle = color; x.textAlign = align; x.fillText(t, X, Y, 1080 - 144); };
  await document.fonts.load('700 60px GoRound', title).catch(() => {});
  text(title, 72, 700, 60);
  [[r.visits, '天'], [r.total, '組'], [r.minutes, '分鐘']].forEach(([n, unit], i) => { const X = 72 + i * 320; text(String(n), X, 860, 132, '#7A3B9A'); const W = x.measureText(String(n)).width; text(unit, X + W + 12, 860, 44); });
  text(`搬了 ${r.volume.toLocaleString()} 公斤，大約 ${Math.max(1, Math.round(r.volume / SCOOTER)).toLocaleString()} 台機車`, 72, 970, 46);
  if (best) text(`新紀錄：${best}`, 72, 1046, 46);
  logo.src = 'icons/logo.svg';
  try { await logo.decode(); x.drawImage(logo, 72, 1170, 110 * logo.width / logo.height, 110); } catch { text('健好就瘦', 72, 1250, 64, '#7A3B9A'); }
  text(location.host + location.pathname.replace(/\/$/, ''), 1008, 1250, 28, '#675D7E', 'right');
  return new Promise(ok => cv.toBlob(ok, 'image/png'));
}

// 把圖交給使用者：能分享就分享，不行就存檔
export async function give(blob, name, say) {
  const file = new File([blob], name, { type: 'image/png' }), save = () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); say('圖片存好了'); };
  navigator.canShare?.({ files: [file] }) ? await navigator.share({ files: [file] }).catch(e => e.name === 'AbortError' || save()) : save();   // 分享被系統擋掉就改成下載
}
// 地標明信片：左邊是地標和你們兩個，右邊像真的明信片，有郵戳
export async function postcard(st, id, look, say) {
  const W = 1500, H = 1000, cv = canvas(W, H), x = cv.getContext('2d'), [name, where] = MARKS[id], day = C.ymd().replace(/-/g, '.'), days = rewards(st).days, logo = new Image();
  const text = (t, X, Y, size, color = '#2A2140', align = 'left', w = 480) => { x.font = `700 ${size}px GoRound, system-ui, sans-serif`; x.fillStyle = color; x.textAlign = align; x.fillText(t, X, Y, w); };
  await document.fonts.load('700 60px GoRound', name + where).catch(() => {});
  x.fillStyle = '#FFFDF8'; x.fillRect(0, 0, W, H); x.save(); x.beginPath(); x.rect(40, 40, 900, 920); x.clip(); const g = x.createLinearGradient(0, 40, 0, 960); g.addColorStop(0, '#A9DDF3'); g.addColorStop(.62, '#E3F4F7'); g.addColorStop(.62, '#97D187'); g.addColorStop(1, '#7FC173'); x.fillStyle = g; x.fillRect(40, 40, 900, 920);
  x.fillStyle = 'rgba(255,255,255,.8)'; for (const [a, b, r] of [[170, 190, 46], [230, 172, 60], [300, 196, 44], [720, 130, 38], [775, 116, 50], [832, 136, 36]]) { x.beginPath(); x.ellipse(a, b, r, r * .62, 0, 0, 7); x.fill(); }
  T.put(x, T.sprite(`mark-${id}`, 250, 310, 125, 196, 3, 'day', DRAW[id]), 490, 560, 2.7); T.put(x, still(look.me, { h: 340, turn: -14 }), 300, 925); T.put(x, still({ who: 'pet', wear: look.pet?.wear || {} }, { h: 270, turn: 16 }), 640, 930); x.restore();
  text(name, 990, 160, 74); text(where, 990, 220, 38, '#675D7E'); text(`累積練了 ${days} 天，`, 990, 420, 44); text('我們走到這裡了。', 990, 482, 44); text(`${st.name || '果果'}和${dogName(look.pet?.wear)}`, 990, 580, 40, '#7A3B9A');
  x.strokeStyle = '#E0D9EB'; x.lineWidth = 3; for (const y of [660, 730, 800]) { x.beginPath(); x.moveTo(990, y); x.lineTo(1460, y); x.stroke(); }
  // 郵戳
  x.save(); x.translate(1360, 286); x.rotate(-.2); x.strokeStyle = 'rgba(122,59,154,.75)'; x.lineWidth = 5; for (const r of [84, 62]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } text('健好就瘦', 0, -6, 24, 'rgba(122,59,154,.85)', 'center'); text(day, 0, 24, 21, 'rgba(122,59,154,.85)', 'center'); x.restore();
  logo.src = 'icons/logo.svg'; try { await logo.decode(); x.drawImage(logo, 990, 860, 88 * logo.width / logo.height, 88); } catch { text('健好就瘦', 990, 930, 50, '#7A3B9A'); }
  await give(await new Promise(ok => cv.toBlob(ok, 'image/png')), `${name}明信片.png`, say);
}

export function Report({ st, say, look }) {
  const [kind, setKind] = useState(() => (C.report(st, 'week').total ? 'week' : 'last')), r = useMemo(() => C.report(st, kind), [st, kind]), [now, was] = C.PERIOD[kind], best = r.prs[0] && `${EX[r.prs[0].id].name} ${C.setText({ ...st, inbody: [] }, r.prs[0].best)}`;   // 這句會印在分享圖上，不能看得出體重
  const share = async () => {
    try { await give(await picture(st, r, `${now}的${st.name || '果果'}`, look, best), `健好就瘦_${C.ymd()}.png`, say); } catch { say('圖片做不出來，等一下再試'); }
  };
  const row = (name, a, b, unit) => html`<tr><th scope="row">${name}</th><td class="num"><b>${a.toLocaleString()}</b> ${unit}</td><td class="num soft">${was} ${b.toLocaleString()}</td></tr>`;
  return html`<section><div class="row between"><h2>成果報告</h2><div class="chips">${Object.entries(C.PERIOD).map(([k, [t]]) => html`<button class="chip" aria-pressed=${k === kind} onClick=${() => setKind(k)}>${t}</button>`)}</div></div>
    ${C.advice(st, r, kind).map(t => html`<p>${t}</p>`)}
    ${r.total > 0 && html`<table>${row('練了', r.visits, r.old.visits, '天')}${row('做了', r.total, r.old.total, '組')}${row('搬了', r.volume, r.old.volume, 'kg')}${r.minutes > 0 && html`<tr><th scope="row">花了</th><td class="num" colspan="2"><b>${r.minutes}</b> 分鐘</td></tr>`}${r.kcal && html`<tr><th scope="row">平均吃</th><td class="num" colspan="2"><b>${r.kcal.toLocaleString()}</b> 大卡（有記的日子）</td></tr>`}</table>
      ${r.hard.all > 0 && html`<p><b>夠用力的組：</b>有記的 ${r.hard.all} 組裡有 ${r.hard.n} 組（剩 3 下以內）</p>`}${r.prs.length > 0 && html`<p><b>新紀錄：</b>${r.prs.slice(0, 4).map(x => `${EX[x.id].name} ${C.setText(st, x.best)}`).join('、')}</p>`}
      ${kind !== 'month' && html`<${SetBars} rows=${Object.keys(MUSCLES).filter(m => m !== 'cardio').map(m => ({ name: MUSCLES[m], n: r.sets[m] }))} label=${`${now}組數`} />`}
      <button class="btn alt" onClick=${share}>做成圖片分享</button>`}</section>`;
}
