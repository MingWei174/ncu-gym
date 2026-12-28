// 共用小元件：圖示、槓片進度、加減按鈕、圖表、彈窗
import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import { hm } from './core.js';
import { SEAL } from './badge.js';
import { back, lighten } from './town.js';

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
  pen: 'M12 5v14M5 12h14',
  ok: 'M4.5 12.8 9.8 18 19.5 6.8', x: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  del: 'M8.6 5.5h10.6A1.8 1.8 0 0 1 21 7.3v9.4a1.8 1.8 0 0 1-1.8 1.8H8.6L3 12zM11.4 9.6l4.8 4.8M16.2 9.6l-4.8 4.8',
  down: 'M5.5 9.2 12 15.6l6.5-6.4',
  flag: 'M6 21V4.2M6 5c4-2 7 1.6 12 0v8.6c-5 1.6-8-2-12 0',
  smile: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.2 14.2c1 1.5 2.3 2.2 3.8 2.2s2.8-.7 3.8-2.2M9 9.4v.6M15 9.4v.6',
  date: 'M5.6 5.2h12.8A1.6 1.6 0 0 1 20 6.8v11.6a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 18.4V6.8a1.6 1.6 0 0 1 1.6-1.6zM4 9.8h16M8.4 3v3.6M15.6 3v3.6M12 12.4v4.6M9.7 14.7h4.6',
  chat: 'M5.4 4.6h13.2A2.4 2.4 0 0 1 21 7v7.4a2.4 2.4 0 0 1-2.4 2.4h-6.2L8 20.4v-3.6H5.4A2.4 2.4 0 0 1 3 14.4V7a2.4 2.4 0 0 1 2.4-2.4zM8 10.6h.1M12 10.6h.1M16 10.6h.1',
  grid: 'M5.6 4h3.2a1.6 1.6 0 0 1 1.6 1.6v3.2a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 8.8V5.6A1.6 1.6 0 0 1 5.6 4zM15.2 4h3.2A1.6 1.6 0 0 1 20 5.6v3.2a1.6 1.6 0 0 1-1.6 1.6h-3.2a1.6 1.6 0 0 1-1.6-1.6V5.6A1.6 1.6 0 0 1 15.2 4zM5.6 13.6h3.2a1.6 1.6 0 0 1 1.6 1.6v3.2A1.6 1.6 0 0 1 8.8 20H5.6A1.6 1.6 0 0 1 4 18.4v-3.2a1.6 1.6 0 0 1 1.6-1.6zM15.2 13.6h3.2a1.6 1.6 0 0 1 1.6 1.6v3.2a1.6 1.6 0 0 1-1.6 1.6h-3.2a1.6 1.6 0 0 1-1.6-1.6v-3.2a1.6 1.6 0 0 1 1.6-1.6z',
  up: 'M5.5 15.2 12 8.8l6.5 6.4',
  info: 'M6 4h12a1.6 1.6 0 0 1 1.6 1.6v12.8A1.6 1.6 0 0 1 18 20H6a1.6 1.6 0 0 1-1.6-1.6V5.6A1.6 1.6 0 0 1 6 4zM8.4 9h7.2M8.4 13h7.2M8.4 16.6h4',
  merge: 'M6 20v-4.2L12 10l6 5.8V20M12 10V3.6M8.6 7 12 3.6 15.4 7',
  move: 'M12 3.4v17.2M3.4 12h17.2M9.4 6 12 3.4 14.6 6M9.4 18l2.6 2.6 2.6-2.6M6 9.4 3.4 12 6 14.6M18 9.4l2.6 2.6-2.6 2.6',
  book: 'M12 6.4C10 4.8 7.4 4.2 4 4.4v14c3.4-.2 6 .4 8 2 2-1.6 4.6-2.2 8-2v-14c-3.4-.2-6 .4-8 2zM12 6.4v14',
  bulb: 'M9 17.6h6M10.2 20.8h3.6M12 3.2a6.2 6.2 0 0 0-3.8 11.1c.6.5.9 1.1.9 1.9v1.4h5.8v-1.4c0-.8.3-1.4.9-1.9A6.2 6.2 0 0 0 12 3.2z',
  food: 'M7 3.5v5.8a2.3 2.3 0 0 0 4.6 0V3.5M9.3 3.5v17M17 3.5c-2.1 1-3 3.2-3 6.2 0 1.8 1 2.8 3 2.8zM17 12.5v8',
  machine: 'M4 20.6h12M7 11.2V3.6h10v5.4M13.6 9h6.8M4 11.4h6v6.2H4zM4 14.5h6M7 17.6v3',
  moon: 'M20 14.2A8.3 8.3 0 0 1 9.8 4a8.3 8.3 0 1 0 10.2 10.2z',
  play: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM10.2 8.6v6.8l5.4-3.4z',
  follow: 'M12.6 5.8a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8zM7 11l3.6-2.8 3.2 1.6 2 2.6h3M12.4 9.6l-1.6 5 3.4 2.6.6 4.6M10.6 15.2 8.8 19H5',
  log: 'M6.4 3.8h11.2A1.8 1.8 0 0 1 19.4 5.6v12.8a1.8 1.8 0 0 1-1.8 1.8H6.4a1.8 1.8 0 0 1-1.8-1.8V5.6a1.8 1.8 0 0 1 1.8-1.8zM8.4 8.6h.1M11.6 8.6h4M8.4 12h.1M11.6 12h4M8.4 15.4h.1M11.6 15.4h4',
  stats: 'M4 20.2h16.4M6.6 16.8v-5M11 16.8V6.4M15.4 16.8v-8M19.6 16.8V4',
  shirt: 'M8.4 4 3.4 7l2 4.4 2.2-1V20h8.8v-9.6l2.2 1 2-4.4-5-3c-.8 1.5-2 2.3-3.6 2.3S9.2 5.5 8.4 4z',
  cup: 'M7.4 4h9.2v5.6a4.6 4.6 0 0 1-9.2 0zM7.4 5.8H4.2c0 3 1.2 4.7 3.6 5M16.6 5.8h3.2c0 3-1.2 4.7-3.6 5M12 14.2v3.2M8.4 20.2h7.2M9.8 20.2c0-1.8.8-2.8 2.2-2.8s2.2 1 2.2 2.8',
  gear: 'M10.4 5.3L10.6 2.8L13.4 2.8L13.6 5.3L15.6 6.1L17.5 4.5L19.5 6.5L17.9 8.4L18.7 10.4L21.2 10.6L21.2 13.4L18.7 13.6L17.9 15.6L19.5 17.5L17.5 19.5L15.6 17.9L13.6 18.7L13.4 21.2L10.6 21.2L10.4 18.7L8.4 17.9L6.5 19.5L4.5 17.5L6.1 15.6L5.3 13.6L2.8 13.4L2.8 10.6L5.3 10.4L6.1 8.4L4.5 6.5L6.5 4.5L8.4 6.1zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  walk: 'M8 3.2c1.7 0 2.6 1.8 2.5 4.1-.1 2-.9 3.6-2.4 3.6S5.6 9.3 5.5 7.3C5.4 5 6.3 3.2 8 3.2zM6.4 13.3h3.4c0 1.7-.6 2.7-1.7 2.7s-1.7-1-1.7-2.7zM16 8c1.7 0 2.6 1.8 2.5 4.1-.1 2-1 3.6-2.5 3.6s-2.3-1.6-2.4-3.6C13.5 9.800 14.300 8 16 8zM14.300 18.100h3.400c0 1.700-.600 2.700-1.700 2.700s-1.700-1-1.700-2.700z',
  boss: 'M5.4 8.6C5.300 5.800 4.400 4.200 3.200 3.200c2.900.1 4.900 1.300 5.900 3a9.300 9.300 0 0 1 5.800 0c1-1.700 3-2.900 5.900-3-1.200 1-2.100 2.600-2.200 5.400M5.400 8.600a8 8 0 1 0 13.200 0M8.600 12.400l2.200 1.100M15.400 12.400l-2.200 1.100M9.300 17.200c1.700-1 3.700-1 5.400 0',
  spark: 'M12 3.200l2.300 6.500L20.800 12l-6.500 2.300L12 20.800l-2.300-6.500L3.200 12l6.500-2.300zM19 3.500v3M17.500 5h3',
  cap: 'M12 4.600 2 9.400l10 4.800 10-4.800zM6.200 11.600v4.600c0 1.500 2.600 2.900 5.800 2.900s5.800-1.400 5.800-2.900v-4.600M21.400 9.800v5.400',
  metro: 'M7.200 3.400h9.600a2.800 2.800 0 0 1 2.800 2.800v8a2.800 2.800 0 0 1-2.800 2.800H7.200a2.800 2.800 0 0 1-2.800-2.800v-8a2.800 2.800 0 0 1 2.800-2.800zM4.400 10.800h15.200M12 3.400v7.400M8.200 13.900h.1M15.700 13.900h.1M8.400 17l-2.200 3.600M15.600 17l2.200 3.600',
  luxe: 'M2.800 9.200 7 4h10l4.200 5.200L12 20.400zM2.800 9.200h18.400M8.600 9.200 12 20.400l3.400-11.200L12 4z',
  duet: 'M4 4.500h7l2 3.200-5.500 8.800L2 7.700zM2 7.700h11M7.500 4.500v12M17 13.200a2.600 2.600 0 1 1 0-.1zM17 10.600V8.400M19.300 14.600l1.900 1.300M14.700 14.600l-1.900 1.300M15.600 11.300l-1.300-1.700M18.400 11.300l1.300-1.700',
  radio: 'M4.200 7.800a8.700 8.700 0 0 0 12 12zM10.200 13.800l4.200-4.200M14.300 4.300a5.600 5.600 0 0 1 5.400 5.400M14.400 9.600h.010M7.400 18.200 5.800 21.400h7',
  pod: 'M4 12a8 8 0 0 1 16 0zM4 12a8 8 0 0 0 16 0M8 8.600a4.700 4.700 0 0 1 2.600-1.900',
  lock: 'M6.500 10.800h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM8.200 10.800V8a3.800 3.800 0 0 1 7.600 0v2.800M12 14.200v2.400',
  ticket: 'M4 7.200A1.700 1.700 0 0 1 5.700 5.500h12.600A1.700 1.700 0 0 1 20 7.200v2.400a2.400 2.400 0 0 0 0 4.800v2.400a1.700 1.700 0 0 1-1.700 1.700H5.700A1.700 1.700 0 0 1 4 16.800v-2.400a2.400 2.400 0 0 0 0-4.800zM14.200 5.900v2M14.200 11v2M14.200 16.100v2',
  paper: 'M4.500 4.500h12v13a2 2 0 0 0 4 0V9.300h-4M4.500 4.500v13a2 2 0 0 0 2 2h12M7.800 8.300h5.400M7.800 11.700h5.400M7.800 15.100h3.200',
  swap: 'M7 4 3.500 7.500 7 11M3.500 7.500h13M17 13l3.500 3.500L17 20M20.500 16.500h-13',
  send: 'M4 11.8 20.4 4 14 20.4l-3-6.8zM11 13.6 20.4 4',
  pot: 'M6.2 13.4h11.6l-1.500 7H7.700zM5.200 10.800h13.600v2.600H5.200zM12 10.800V7.200M12 7.600C9.400 7.800 7.800 6.300 7.600 3.800c2.600 0 4.200 1.300 4.400 3.800zM12 6.200c.2-1.900 1.500-3 3.700-3.100 0 2.200-1.300 3.500-3.700 3.600',
  chest: 'M4 11V9a4.500 4.500 0 0 1 4.500-4.500h7A4.500 4.500 0 0 1 20 9v2M4 11h16v7.500a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10.400 11v2.600a1.600 1.600 0 0 0 3.200 0V11',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.600 2.500 3.900 5.500 3.900 9S14.600 18.500 12 21M12 3c-2.600 2.500-3.900 5.500-3.900 9s1.300 6.500 3.900 9',
  pin: 'M12 21c4.400-4.300 6.600-7.900 6.600-10.800A6.600 6.600 0 0 0 12 3.600a6.600 6.600 0 0 0-6.600 6.600C5.400 13.100 7.600 16.700 12 21zM12 12.600a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.600 9.200v5.600M15.400 9.200v5.600M8.600 12h6.800M6.400 10.600v2.800M17.600 10.600v2.800',
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7',
  cloud: 'M7.2 18.6a4.3 4.3 0 0 1-.5-8.6 5.6 5.6 0 0 1 10.9 1.2 3.7 3.7 0 0 1-.4 7.4z',
  photo: 'M4.8 7.8h2.8L9 5.4h6l1.4 2.4h2.8A1.8 1.8 0 0 1 21 9.6v8a1.8 1.8 0 0 1-1.8 1.8H4.8A1.8 1.8 0 0 1 3 17.6v-8a1.8 1.8 0 0 1 1.8-1.8zM12 16.6a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8z',
};
// 一頁裡面有好幾個功能：最上面一排切換鈕，一次只看一個，不用往下找。list 是 [代號, 圖示, 名稱, 幾則新的]
// 抽獎頁中間那排切換鈕：一次只看一塊，不用一直往下捲。list：[[代號, 名字, 下面的小字], …]
export const Tabs8 = ({ list, now, pick, label }) => html`<div class="tabs8" role="group" aria-label=${label}>${list.map(([id, n, sub]) => html`<button key=${id} aria-pressed=${now === id} onClick=${() => pick(id)}><b>${n}</b><small class="num">${sub}</small></button>`)}</div>`;
export const Views = ({ list, now, pick }) => html`<div class="views" role="group" aria-label="這一頁的功能">${list.map(([k, n, t, dot]) => html`<button key=${k} aria-pressed=${k === now} onClick=${() => pick(k)}><${Icon} n=${n} size=${21} />${t}${dot > 0 && html`<i class="num">${dot}</i>`}</button>`)}</div>`;
// 現在看哪一個；aim 是從別頁點過來指定的。切換就回到最上面
export function useView(aim, ...known) {
  const [v, set] = useState(known.includes(aim) ? aim : known[0]); useEffect(() => { if (known.includes(aim)) set(aim); }, [aim]);
  return [v, k => { set(k); document.getElementById('page')?.scrollTo(0, 0); }];
}
export const Icon = ({ n, size = 24 }) => html`<svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${ICONS[n]} /></svg>`;

// 金幣中間是一支啞鈴，鑽石是切面
export const Coin = ({ size = 20 }) => html`<svg width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#D98A1C" /><circle cx="12" cy="11.4" r="10.2" fill="#F6B73C" /><circle cx="12" cy="11.4" r="7.7" fill="#FFD36B" /><path d="M8.2 8.8v5.2M15.8 8.8v5.2M6.4 10v2.8M17.6 10v2.8M8.2 11.4h7.6" stroke="#A8620E" stroke-width="1.9" stroke-linecap="round" /></svg>`;
export const Gem = ({ size = 20 }) => html`<svg width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 3.6h11.2L22.4 9.6 12 21.4 1.6 9.6z" fill="#4C9BE8" /><path d="M6.4 3.6 12 9.6l5.6-6zM1.6 9.6h20.8L12 21.4z" fill="#79BDF5" /><path d="M7.6 9.6h8.8L12 21.4z" fill="#B7DDFB" /><path d="M6.4 3.6h11.2L12 9.6z" fill="#D8EEFF" /></svg>`;

// 限定標籤：寫是哪裡來的，左邊的章和顏色在 badge.js
export const Limit = ({ id, say }) => { const [name, art, a, b] = SEAL[id]; return html`<span class="lim" style=${`--l1:${a};--l2:${b}`}><svg viewBox="0 0 24 24" aria-hidden="true">${(Array.isArray(art) ? art : [[art, 0]]).map(([d, q]) => html`<path d=${d} transform=${q ? `rotate(${q} 12 12)` : null} />`)}</svg>${say || `${name}限定`}</span>`; };
// 稱號的名牌：t 是 titles.js 的一筆
export const Plate = ({ t }) => (t ? html`<span class=${`plate r${t.rank} ${t.name.length > 7 ? 'long' : ''}`} style=${`--a:${t.ink[0]};--b:${t.ink[1]}`}>${t.name}</span>` : null);

// ---------- 聲音、震動、畫布 ----------
export const vibrate = p => navigator.vibrate?.(p);
let audio;
// iPhone 要在按下按鈕的當下叫一次，之後才出得了聲音。說話會把音樂壓小聲，所以要出聲數的時候才開 voice
export const unlock = voice => { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); if (voice) window.speechSynthesis?.speak(new SpeechSynthesisUtterance(' ')); };
export const beep = (times = 2, pitch = 880) => { if (!audio) return; for (let k = 0; k < times; k++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + k * .25; o.frequency.value = pitch; g.gain.value = .12; o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .15); } };
export const speak = text => { if (!window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-TW'; u.rate = 1.15; speechSynthesis.speak(u); };
export const quiet = () => window.speechSynthesis?.cancel();

// 語音記組：瀏覽器內建的語音辨識，沒有就不顯示按鈕
export const Voice = window.SpeechRecognition || window.webkitSpeechRecognition;
export const listen = () => new Promise((ok, no) => { const r = new Voice(); r.lang = 'zh-TW'; r.maxAlternatives = 4; r.onresult = e => ok([...e.results[0]].map(a => a.transcript)); r.onerror = e => no(e.error); r.onend = () => no('no-speech'); r.start(); });
export const DEAF = { 'not-allowed': '要允許使用麥克風才能用說的', 'service-not-allowed': '這個版本的瀏覽器不能語音輸入，改用 Safari 或 Chrome 直接打開', network: '語音辨識要有網路', 'no-speech': '沒聽到聲音，再按一次' };

const slow = matchMedia('(prefers-reduced-motion: reduce)'); export const calm = () => slow.matches;
let used = 0; for (const e of ['pointerdown', 'pointermove', 'wheel', 'keydown']) addEventListener(e, () => { used = performance.now(); }, { capture: true, passive: true });   // 45 秒沒碰，裝飾的圖就畫慢一點，省電
let frame = 0, spent = 0, late = 0;   // 這一格畫面大家一共花了幾毫秒；超過 10 就留到下一格，但每格至少讓一張還沒畫過的畫出來
// 會動的插圖。w、h 是畫的單位，實際大小跟著版面，多大都清楚；draw(ctx, w, h, 秒)。live：使用者自己打開的示範，減少動態時也要動
export function Art({ w, h, draw, deps = [], label, live, every = 40, cls, size }) {
  const ref = useRef(), now = useRef(); now.current = draw;   // 每次都用最新的畫法，換了背景不會停在舊的
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d'); let raf, last = -1e9, dirty = true, seen = true, wait = every, was = 0;
    const fit = () => { const k = cv.clientWidth * Math.min(devicePixelRatio, 2.5) / w; if (!k) return; const W = Math.round(w * k), H = Math.round(h * k); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } dirty = true; };
    const ro = new ResizeObserver(fit), io = new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; }); ro.observe(cv); io.observe(cv); fit(); document.fonts.ready.then(() => { dirty = true; }); const off = back(cv, () => { dirty = true; });
    const under = () => !cv.closest('dialog') && document.querySelector('dialog[open]');   // 有視窗蓋在上面，後面的圖先停，省電
    const still = () => calm() && !live;
    const loop = t => { raf = requestAnimationFrame(loop); if (t !== frame) { frame = t; spent = 0; } if (document.hidden || !seen || !cv.clientWidth || (!dirty && (still() || t - last < (live || t - used < 45e3 ? wait : wait * 4) || under()))) return;   // 看不到就不畫，省電
      if (spent > 10) { if (!dirty || late === t) return; late = t; }
      last = t; dirty = false; ctx.setTransform(cv.width / w, 0, 0, cv.width / w, 0, 0); ctx.clearRect(0, 0, w, h); const from = performance.now(); now.current(ctx, w, h, still() ? .4 : t / 1000); const ms = performance.now() - from; spent += ms; wait = Math.max(every, Math.min(was, ms) * 3); was = ms; };   // 畫得慢的裝置就少畫幾張，按鈕才不會卡。連兩張都慢才算慢：第一張要準備材料，本來就比較久
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); off(); };
  }, deps);
  return html`<canvas ref=${ref} class=${cls} style=${`${size ? `width:${size}px;` : ''}aspect-ratio:${w}/${h}`} role=${label ? 'img' : null} aria-label=${label} aria-hidden=${label ? null : 'true'}></canvas>`;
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

// 開在網頁裡的相機。onOpen(video) 開始之後叫一次，回傳收尾要做的事；打不開就叫 onBad
export function Cam({ onOpen, onBad, px = 1280, cls = '', children }) {
  const ref = useRef();
  useEffect(() => {
    let on = true, stream, off;
    Promise.resolve().then(() => navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: px }, height: { ideal: px } } })).then(s => { stream = s; if (!on) return s.getTracks().forEach(t => t.stop()); ref.current.srcObject = s; ref.current.play().catch(() => {}); off = onOpen(ref.current); }).catch(() => on && onBad());
    return () => { on = false; off?.(); stream?.getTracks().forEach(t => t.stop()); };
  }, []);
  return html`<div class=${`cam ${cls}`}><video ref=${ref} muted playsinline aria-label="相機畫面"></video>${children}</div>`;
}
// 拍照直接用上面的相機：手機切去相機 App 時，記憶體不夠會把網頁關掉（Chrome 會說「記憶體不足」），拍好的照片就不見了。相機打不開才切出去拍。
// 選照片另外一顆：只寫 accept="image/*"，新的 Android 會直接開相簿，沒有相機可以按。電腦只放一顆
const TOUCH = matchMedia('(pointer: coarse)').matches;
export function Shot({ busy, wait = '辨識中', big, album, onFile }) {   // album：只選圖，不放拍照
  const [cam, setCam] = useState(false), [bad, setBad] = useState(!navigator.mediaDevices?.getUserMedia), video = useRef();
  const pick = ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f) onFile(f); }, cls = big ? 'btn big' : 'btn alt';
  const snap = () => { const v = video.current; if (!v?.videoWidth) return; const cv = Object.assign(document.createElement('canvas'), { width: v.videoWidth, height: v.videoHeight }); cv.getContext('2d').drawImage(v, 0, 0); cv.toBlob(b => { setCam(false); onFile(new File([b], 'photo.jpg', { type: b.type })); }, 'image/jpeg', .9); };
  if (busy) return html`<p class=${`${cls} wait`} role="status">${wait}</p>`;
  if (cam) return html`<div><${Cam} cls="free" px=${1920} onOpen=${v => { video.current = v; }} onBad=${() => { setCam(false); setBad(true); }} /><div class="shutter"><span></span><button type="button" class="snap" aria-label="拍下來" onClick=${snap}></button><button type="button" class="link" onClick=${() => setCam(false)}>取消</button></div></div>`;
  return html`<div class="shot">${TOUCH && !album && (bad ? html`<label class=${cls} tabindex="0" onClick=${lighten}>拍照<input type="file" accept="image/*" capture="environment" onChange=${pick} class="hide" /></label>` : html`<button type="button" class=${cls} onClick=${() => setCam(true)}>拍照</button>`)}<label class=${TOUCH && big && !album ? 'btn big alt' : cls} tabindex="0" onClick=${lighten}>${album ? '選一張截圖' : TOUCH ? '從相簿選' : '選照片'}<input type="file" accept="image/*" onChange=${pick} class="hide" /></label></div>`;
}
// 用到才下載的頁面：先空著，載好換上去。from 是 () => import('./那個檔.js')，name 是裡面的哪一個。
// 載不到有兩種：沒網路又還沒存起來，或是 App 開著的時候剛好更新了、新舊兩版對不起來。瀏覽器會記住失敗的那一次，所以兩種都要重新整理，紀錄早就存好了
export const lazy = (from, name) => { let V; return p => { const [bad, setBad] = useState(false), [, tick] = useState(0); useEffect(() => { V || from().then(m => { V = m[name]; tick(1); }, () => setBad(true)); }, []); return V ? html`<${V} ...${p} />` : bad ? html`<section><p role="status">${navigator.onLine ? 'App 剛剛更新了，重新整理就能繼續，紀錄都還在。' : '這一頁還沒下載過，現在連不上網路。'}</p><button class="btn" onClick=${() => location.reload()}>重新整理</button></section>` : null; }; };
export function Sheet({ title, head, onClose, cls = '', side, children }) {
  const ref = useRef();
  useEffect(() => { ref.current.showModal(); }, []);
  return html`<dialog ref=${ref} onClose=${onClose} onClick=${e => e.target === ref.current && ref.current.close()} aria-label=${title} class=${cls}><div>
    <div class="row"><h2 class="grow">${head || title}</h2>${side}<button class="btn alt" onClick=${() => ref.current.close()}>關閉</button></div>${children}</div></dialog>`;
}

const path = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
export const ticks = (lo, hi) => { const raw = (hi - lo) / 3, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 5, 10].map(k => k * p).find(k => k >= raw); const out = []; for (let v = Math.ceil(lo / s) * s; v <= hi + 1e-9; v += s) out.push(+v.toFixed(6)); return out; };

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

// 人潮：今天實際、接下來的預測、拿來對照的那條（name：平常這天，或最近一天）
export function CrowdChart({ today, usual, name, ahead, nowM, live }) {
  const W = 340, H = 190, L = 26, R = 10, T = 16, B = 22, [pick, setPick] = useState(null);
  const t0 = 540, t1 = 1260, top = Math.max(20, ...today.map(p => p[1]), ...usual.map(p => p[1]), ...ahead.map(p => p[1]), live || 0) * 1.1;
  const X = m => L + (m - t0) / (t1 - t0) * (W - L - R), Y = v => T + (1 - v / top) * (H - T - B), at = (a, m) => a.reduce((b, p) => (Math.abs(p[0] - m) < Math.abs((b?.[0] ?? 1e9) - m) ? p : b), null), near = (a, m) => { const p = at(a, m); return p && Math.abs(p[0] - m) <= 10 ? Math.round(p[1]) : null; };
  const m = pick ?? nowM, say = (live != null && Math.abs(m - nowM) < 6 ? [['現在', live], [name, near(usual, m)]] : [['今天', m < nowM ? near(today, m) : null], ['預測', m > nowM ? near(ahead, m) : null], [name, near(usual, m)]]).filter(x => x[1] != null);
  const move = e => { const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W; setPick(Math.round(Math.min(t1, Math.max(t0, t0 + (x - L) / (W - L - R) * (t1 - t0))) / 10) * 10); };
  const inside = a => a.filter(p => p[0] >= t0 && p[0] <= t1);
  return html`<div>
    <div class="legend"><span><i style="--c:var(--beam)"></i>今天</span>${ahead.length > 0 && html`<span><i class="d" style="--c:var(--beam)"></i>預測</span>`}${usual.length > 0 && html`<span><i style="--c:var(--floor)"></i>${name}</span>`}</div>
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

// 直條圖：一天、一個月或一年一根，虛線是目標。按著看數字
export function Bars({ rows, unit, goal, name, color = 'var(--beam)', onPick }) {
  const W = 340, H = 148, L = 34, R = 6, T = 10, B = 20, [pick, setPick] = useState(null), top = Math.max(goal ? goal * 1.15 : 1, ...rows.map(r => r.v || 0)) * 1.06, gap = (W - L - R) / rows.length, w = Math.min(26, gap * .7), Y = v => T + (1 - v / top) * (H - T - B), every = Math.ceil(rows.length / 8);
  const cur = pick ?? rows.findLastIndex(r => r.v), at = rows[cur], out = e => e.pointerType === 'mouse' && setPick(null), move = e => { const b = e.currentTarget.getBoundingClientRect(); setPick(Math.min(rows.length - 1, Math.max(0, Math.floor(((e.clientX - b.left) / b.width * W - L) / gap)))); };
  return html`<div><div class="row between wrap" style="gap:0 10px"><h3>${name}</h3><span class="num">${at ? html`${at.name} <b>${(at.v || 0).toLocaleString()}</b> ${unit}` : ''}</span></div>
    <svg class="chart" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${`${name}：${rows.filter(r => r.v).map(r => `${r.name} ${r.v.toLocaleString()} ${unit}`).join('、') || '沒有紀錄'}${goal ? `，目標 ${goal} ${unit}` : ''}`} onPointerMove=${move} onPointerDown=${move} onPointerLeave=${out} onClick=${() => onPick?.(cur)}>
      ${ticks(0, top).map(v => html`<g><line class="g" x1=${L} x2=${W - R} y1=${Y(v)} y2=${Y(v)} /><text x=${L - 6} y=${Y(v) + 4} text-anchor="end">${v >= 1e4 ? `${v / 1e4}萬` : v.toLocaleString()}</text></g>`)}
      ${rows.map((r, i) => { const x = L + i * gap + (gap - w) / 2, y = Y(r.v || 0), q = Math.min(4, w / 2, H - B - y); return html`<g>${r.v > 0 && html`<path d=${`M${x} ${H - B}V${y + q}q0 ${-q} ${q} ${-q}H${x + w - q}q${q} 0 ${q} ${q}V${H - B}z`} fill=${color} opacity=${pick == null || i === cur ? 1 : .45} />`}${i % every === 0 && html`<text x=${x + w / 2} y=${H - 5} text-anchor="middle">${r.label}</text>`}</g>`; })}
      ${goal > 0 && html`<line x1=${L} x2=${W - R} y1=${Y(goal)} y2=${Y(goal)} stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="6 4" />`}
    </svg>${goal > 0 && html`<p class="soft" style="font-size:13px">虛線是目標 ${goal} ${unit}。</p>`}</div>`;
}
export const Money = ({ rw }) => html`<span class="money"><${Coin} />${rw.coin.toLocaleString()}<${Gem} />${rw.gem.toLocaleString()}</span>`;
