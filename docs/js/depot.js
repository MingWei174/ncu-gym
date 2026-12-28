// 地標、大型建築和裝飾的畫法最大（兩個加起來快 300 KB）：第一個畫面先畫地、路、房子和角色，它們載好再補上去。
// 還沒載好的時候，畫什麼都是空的（回傳 undefined），map.js 就先跳過那一座
import { GOODS } from './goods.js';
import { lighten } from './town.js';

let M, D, asked = false;
// 等它們載好（畫分享圖、播動畫以前要等）。lighten：抽獎的房子和主題的樹也寫在 decor.js，先前畫的空殼要丟掉；gl：請大家重畫
export const stocked = async () => { if (M) return; const [m, d] = await Promise.all([import('./marks.js'), import('./decor.js')]); D = d; M = m; lighten(); dispatchEvent(new Event('gl')); };
const get = () => stocked().catch(() => setTimeout(get, 5000));   // 沒網路就過一會再試
// 第一次來的人，開場畫面收掉以後才去載，不跟開場動畫搶網路；來過的檔案都存在手機裡（有 service worker），馬上載
const go = () => (navigator.serviceWorker?.controller || document.getElementById('splash')?.classList.contains('bye') ? get() : setTimeout(go, 150)), need = () => { if (!asked) { asked = true; setTimeout(go); } };
export const drawMark = (...a) => (M ? M.drawMark(...a) : need()), markArt = (...a) => (M ? M.markArt(...a) : need()), drawGood = (...a) => (D ? D.drawGood(...a) : need());
export const stirs = id => !!M?.stirs(id), isLand = id => GOODS[id]?.slot === 'land';
