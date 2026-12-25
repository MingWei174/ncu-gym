// 十二星座：日期、顏色、星圖。每一張星圖剛好八顆亮星，對應那個月箱子裡的八件限定
// [代號, 星座, 一句話, 從哪天, 深色, 背景三個顏色, 八顆星（0 到 100）, 哪兩顆連起來, 稱號, 稱號怎麼唸]
const ROWS = [
  ['capri', '摩羯', '海底也有重訓室，牠每天第一個到', '12-22', '#0F4A6E', ['#0B2A4A', '#1B6E8C', '#7FD9D2'], [[8, 20], [16, 36], [34, 72], [47, 84], [69, 72], [92, 34], [71, 38], [45, 41]], '01 12 23 34 45 56 67 71', '深海攀岩者'],
  ['aqua', '水瓶', '一瓶倒不完的星光，喝了不會抽筋', '01-20', '#1B5E9E', ['#12245A', '#2F7FC9', '#9BE4F7'], [[6, 32], [24, 22], [40, 36], [55, 22], [68, 32], [75, 52], [62, 68], [86, 84]], '01 12 23 34 45 56 67', '星河調水師'],
  ['pisce', '雙魚', '兩條魚一直繞圈，因為組間休息', '02-19', '#4A4FA8', ['#1E1F5E', '#6A74D8', '#F5B8DC'], [[8, 20], [20, 10], [25, 28], [50, 80], [70, 56], [85, 34], [95, 46], [88, 60]], '01 12 20 23 34 45 56 67 74', '夢境潛水員'],
  ['aries', '牡羊', '頭低下去，就是要衝了', '03-21', '#A8361E', ['#4A1426', '#D8502E', '#FFC98A'], [[6, 68], [17, 52], [30, 41], [46, 34], [62, 29], [78, 30], [90, 40], [94, 56]], '01 12 23 34 45 56 67', '烈焰衝鋒'],
  ['tauru', '金牛', '重量慢慢加，草慢慢嚼', '04-20', '#3F6B2E', ['#1F3A22', '#5E9A46', '#F6E7A8'], [[6, 12], [29, 37], [43, 51], [50, 63], [58, 51], [71, 35], [95, 9], [52, 88]], '01 12 23 34 45 56 37', '不動如山'],
  ['gemin', '雙子', '一個想練腿，一個想回家', '05-21', '#5A3BA8', ['#2A1650', '#8A5BE0', '#FFD98A'], [[24, 12], [68, 8], [27, 40], [65, 36], [13, 84], [39, 88], [58, 84], [86, 77]], '02 13 23 24 25 36 37', '日月分身'],
  ['cance', '巨蟹', '握力是牠的名片', '06-22', '#A83A2A', ['#3A1838', '#D8563E', '#FFD3A8'], [[50, 7], [50, 32], [42, 50], [60, 50], [17, 82], [85, 84], [31, 66], [72, 67]], '01 12 13 23 26 64 37 75', '鐵鉗守護者'],
  ['leo', '獅子', '全場的燈都打在牠身上', '07-23', '#9A5A0E', ['#4A2008', '#E08A1E', '#FFE79A'], [[8, 24], [15, 9], [29, 14], [33, 33], [23, 57], [74, 54], [95, 46], [70, 31]], '01 12 23 34 45 56 67 73 75', '烈日之王'],
  ['virgo', '處女', '課表用三種顏色的筆寫', '08-23', '#5E7A2E', ['#2A3A1E', '#8AA84E', '#FFE9C2'], [[7, 32], [27, 36], [47, 46], [67, 33], [86, 12], [52, 86], [73, 63], [94, 54]], '01 12 23 34 25 36 67', '麥田女神'],
  ['libra', '天秤', '左邊幾下，右邊就幾下', '09-23', '#5A3F96', ['#251A4A', '#7F62C0', '#F6D98A'], [[50, 7], [15, 34], [85, 34], [22, 66], [12, 88], [78, 66], [90, 86], [50, 36]], '01 02 17 72 13 34 25 56', '絕對平衡'],
  ['scorp', '天蠍', '話很少，但是破紀錄都會叫你看', '10-24', '#6A1F5E', ['#260A2E', '#8A2A7A', '#FF8A6A'], [[8, 10], [5, 31], [29, 28], [38, 46], [46, 68], [64, 86], [85, 79], [92, 56]], '02 12 23 34 45 56 67', '暗夜毒刺'],
  ['sagit', '射手', '弓拉滿了，不知道要射哪', '11-23', '#3A3FA0', ['#14153E', '#4F5ED8', '#F2A3DC'], [[12, 58], [32, 36], [52, 14], [65, 38], [89, 44], [83, 70], [41, 74], [64, 66]], '01 12 23 31 34 45 57 73 76 61 60', '追逐流星'],
];
// 八件限定：夥伴、星宮、背景、夥伴的姿勢、四件服裝。第幾件就點亮星圖的第幾顆
const GIFTS = {
  capri: 'zgoat ycapri bcapri pwavey zcaph zcapf zcapw zcapu', aqua: 'zaqua yaqua baqua ppour zaqub zaquf zaquw zaquu', pisce: 'zfish ypisce bpisce pbubbl zpish zpisf zpisw zpisu', aries: 'zram yaries baries pcharg zarih zarif zariw zariu',
  tauru: 'zbull ytauru btauru pmilk ztaun ztauf ztauw ztauu', gemin: 'ztwin ygemin bgemin pmirro zgemm zgemf zgemw zgemu', cance: 'zcrab ycance bcance psnip zcanh zcanf zcans zcanw', leo: 'zlion yleo bleo proar zleoh zleof zleow zleou',
  virgo: 'zvirg yvirgo bvirgo pcheck zvirh zvirf zvirw zvirb', libra: 'zlibr ylibra blibra pscale zlibh zlibf zlibw zlibu', scorp: 'zscor yscorp bscorp pspicy zscob zscof zscow zscou', sagit: 'zsagi ysagit bsagit parrow zsagb zsagf zsagw zsagu',
};
export const SIGNS = Object.fromEntries(ROWS.map(([id, name, say, from, ink, bg, stars, lines, title], i) => [id, { id, i, name, say, from, to: ROWS[(i + 1) % 12][3], ink, bg, stars, lines: lines.split(' ').map(p => [+p[0], +p[1]]), title, gifts: GIFTS[id].split(' ') }]));
// 這個星座的八件有了哪幾件（第幾顆星），全部都有就是集滿
export const litOf = (id, got) => SIGNS[id].gifts.flatMap((g, i) => (got.has(g) ? [i] : []));
const TAU = Math.PI * 2, rnd = i => { const v = Math.sin(i * 91.7 + 13.3) * 47453.5453; return v - Math.floor(v); };
const beam = (x, a, b, r, c, k = 1) => { x.globalAlpha *= k; x.fillStyle = c; x.beginPath(); for (let i = 0; i < 8; i++) { const s = i % 2 ? r * .2 : r, q = i * TAU / 8 - TAU / 4; x.lineTo(a + Math.cos(q) * s, b + Math.sin(q) * s); } x.fill(); x.globalAlpha /= k; };
// 畫星圖：中心 (X, Y)、大小 r；on 是亮了哪幾顆（沒給就全亮）；color 是線和光的顏色
export function drawSign(x, id, X, Y, r, t, { on, color = '#FFFFFF', width = 1 } = {}) {
  const s = SIGNS[id], P = s.stars.map(([a, b]) => [X + (a - 50) / 50 * r, Y + (b - 48) / 50 * r * .9]), lit = i => !on || on.includes(i); x.save(); x.lineCap = 'round';
  for (const [a, b] of s.lines) { const k = lit(a) && lit(b); x.strokeStyle = color; x.globalAlpha = k ? .75 + .2 * Math.sin(t * 2 + a) : .16; x.lineWidth = (k ? 2.2 : 1.2) * width; if (!k) x.setLineDash([3 * width, 5 * width]); x.beginPath(); x.moveTo(...P[a]); x.lineTo(...P[b]); x.stroke(); x.setLineDash([]); if (k) { const q = (t * .35 + a * .13) % 1; x.globalAlpha = Math.sin(q * Math.PI); beam(x, P[a][0] + (P[b][0] - P[a][0]) * q, P[a][1] + (P[b][1] - P[a][1]) * q, r * .05, '#FFFFFF'); } }
  P.forEach(([a, b], i) => { const k = lit(i), big = r * (i % 3 ? .085 : .115); x.globalAlpha = 1; if (k) { const g = x.createRadialGradient(a, b, 0, a, b, big * 2.4); g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,255,0)'); x.globalAlpha = .55; x.fillStyle = g; x.beginPath(); x.arc(a, b, big * 2.4, 0, 7); x.fill(); x.globalAlpha = 1; beam(x, a, b, big * (1.1 + .22 * Math.sin(t * 3 + i * 1.7)), '#FFFFFF'); x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(a, b, big * .36, 0, 7); x.fill(); } else { x.globalAlpha = .4; x.fillStyle = color; x.beginPath(); x.arc(a, b, big * .28, 0, 7); x.fill(); } });
  x.restore();
}
// 星空底：漸層、銀河、一閃一閃的小星星。背景、星座賞的看板、專屬卡片共用
export function heaven(x, w, h, t, [a, b, c], n = 70) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(.62, b); g.addColorStop(1, c); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.save(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const k = i / 15, X = k * w * 1.1 - w * .05, Y = h * (.62 - k * .5) + Math.sin(k * 6 + t * .15) * h * .05, r = h * (.16 + .1 * rnd(i)), q = x.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, i % 3 ? 'rgba(170,190,255,.14)' : 'rgba(255,190,230,.14)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(X - r, Y - r, r * 2, r * 2); } x.restore();
  for (let i = 0; i < n; i++) { const k = .35 + .65 * Math.abs(Math.sin(t * (.4 + rnd(i)) + i * 2)); x.fillStyle = `rgba(255,255,255,${k})`; x.beginPath(); x.arc(rnd(i + 3) * w, rnd(i + 90) * h * .86, (.5 + rnd(i + 7) * 1.1) * h / 260, 0, 7); x.fill(); if (i % 11 === 0) beam(x, rnd(i + 3) * w, rnd(i + 90) * h * .86, h * .022 * k, '#FFFFFF'); }
}
