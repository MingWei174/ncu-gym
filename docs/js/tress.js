// 六位同學的髮型和髮色：穿搭裡多的一欄。only 是誰能用，顏色就是髮色，每一種髮型都能染。髮型的畫法在 coif.js
import { COIF } from './coif.js';

// 髮色：[髮根, 髮尾, 反光]。第一個是原本的顏色
const HIS = [['#15141D', '#32344A', '#98A2D6'], ['#3A4356', '#6E7C98', '#C9D6EE'], ['#5A3E30', '#9A7454', '#E6C9A4'], ['#3A1420', '#7A2A3C', '#E08A96'], ['#8E92A6', '#D3D8E6', '#FFFFFF'], ['#101C3E', '#2A4A94', '#86B6F6'], ['#152A26', '#2F6A5A', '#9AE0C4']];
const HERS = [['#3E2620', '#8A5A42', '#EBBE94'], ['#8A6436', '#D9AE68', '#FFF0C4'], ['#7A3A4A', '#D98098', '#FFDCE4'], ['#1E1718', '#4A3632', '#C09A86'], ['#4A3A70', '#9A84CC', '#EFE6FF'], ['#7A2E14', '#D0662E', '#FFD0A0'], ['#3E5A58', '#8CB8B0', '#E8FFF8']];
const DUO = [['#6E4A2A', '#C99A5C', '#FFF0C8'], ['#3A1A2C', '#A0405E', '#FFB9C8'], ['#1F3A3E', '#4F9A92', '#D6FFF4'], ['#5A5F74', '#B9C2D8', '#FFFFFF'], ['#7A2A1A', '#E0683A', '#FFD9A8'], ['#17151E', '#3A3648', '#A9A2C4']];
const DUSK = [['#1C1140', '#7A3BC8', '#5CF2D6'], ['#2A0E2E', '#E0407E', '#FFD36B'], ['#0C2440', '#2F8FE0', '#B6F5C0'], ['#3A1E12', '#F28A2E', '#FF9AC4'], ['#101018', '#4A4A62', '#FFFFFF']];
const SIX = ['acu', 'yiyi', 'ncugirl', 'ncuboy', 'ncumu', 'ncuen'];
// [代號, 名稱, 誰能用, 髮色, 換成哪個髮型（沒有就只換顏色）]
const ROWS = [
  ['ahcom', '逗號瀏海', ['acu'], HIS, { open: 1, hair: COIF.comma() }], ['ahslk', '大背頭', ['acu'], HIS, { open: 1, hair: COIF.slick() }], ['ahwlf', '俐落狼尾', ['acu'], HIS, { hair: COIF.wolf() }], ['ahdye', '阿粗的染髮', ['acu'], HIS.slice(1)],
  ['yhbun', '雙丸子頭', ['yiyi'], HERS, { hair: COIF.buns({ part: 1, c: '#C25A2C' }) }], ['yhbob', '及肩短捲髮', ['yiyi'], HERS, { hair: COIF.bob({ part: 1 }) }], ['yhwav', '波浪長髮', ['yiyi'], HERS, { hair: COIF.waves({ part: 1 }) }], ['yhhlf', '半公主頭', ['yiyi'], HERS, { hair: COIF.half({ part: 1, c: '#C25A2C' }) }], ['yhdye', '小依的染髮', ['yiyi'], HERS.slice(1)],
  ['shdye', '小中和阿央的染髮', ['ncugirl', 'ncuboy'], DUO], ['ghdye', '小沐和小恩的染髮', ['ncumu', 'ncuen'], DUO], ['xhglw', '霓虹漸層染', SIX, DUSK],
];
const STYLE = Object.fromEntries(ROWS.map(r => [r[0], r]));
// 商店那邊的寫法（wear.js 的 ROWS）
export const TRESS = ROWS.map(([id, name, only, colors]) => [id, name, 'hair', 0, colors, () => [], { limit: 'luxe', only }]);
// 戴著的髮型 → 這個人身上要換掉的幾樣。帽子蓋著的（cap）只換顏色
export const trim = (v, D) => { const [id, c] = String(v || '').split('.'), r = STYLE[id]; return r ? { ...D, lock: r[3][c] || r[3][0], ...(!D.cap && r[4]), tone: v } : D; };
