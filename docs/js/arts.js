// 手繪風的紀念插圖。圖檔在 docs/art/，看得到才下載。條件都從紀錄算
import { html } from '../vendor/preact-htm.js';
import { owns } from './rewards.js';

const has = id => st => owns(st, id);
// [代號, 標題, 誰, 條件, 說明, 有沒有]
export const ARTS = [
  ['me', '再一下', '果果', '練第一天', '牠把最後一下舉起來了。旁邊的人都在看，牠假裝沒發現。', (st, rw) => rw.days > 0],
  ['iron', '數到八', '阿鐵', '累積練 7 天', '你沒數的時候，牠都有在數。', (st, rw) => rw.days >= 7],
  ['bone', '最後一根', '骨頭', '骨頭來找你', '挖了一下午，挖到的是昨天自己埋的。', has('bone')],
  ['sis', '夜裡的光', '壯妹', '壯妹來找你', '操場的燈都關了，還有一圈光在跑。', has('sis')],
  ['egg', '慢慢來', '蛋堡', '蛋堡來找你', '牠吃飯的時候，連風都會慢下來。', has('egg')],
  ['wood', '路上撿到的春天', '小木', '小木來找你', '牠沒有摘花。這枝是風送的。', has('wood')],
  ['crew', '遠足日', '小隊', '小隊有 10 隻', '走到第三公里的時候，有人說想回家，然後大家都笑了。', (st, rw) => rw.crew.crew.length >= 10],
  ['foe', '週日晚上的決戰', '果果和小隊', '打贏 3 次魔王', '還剩一點點血。還剩一點點力氣。', (st, rw) => rw.f.boss >= 3],
  ['all', '全員到齊', '大家', '五隻狗都來了', '這張照片拍了十二次，每次都有人在動。', st => ['bone', 'sis', 'egg', 'wood'].every(id => owns(st, id))],
  ['puff', '雪停了', '雪球', '在冬夜松果賞抽到雪球', '牠一直不相信雪會停，所以自己帶了一點。', has('puff')],
  ['cake', '鼓聲', '年糕', '在新春松果賞抽到年糕', '咚、咚、鏘。整條街的人都探出頭來。', has('cake')],
  ['mochi', '樹下的位子', '麻糬', '在花見松果賞抽到麻糬', '牠五點就來佔位子了。花瓣是六點開始掉的。', has('mochi')],
].map(([id, name, who, how, text, got]) => ({ id, name, who, how, text, got }));

// 一張有白邊、貼著紙膠帶的卡片
export function Card({ a, on, full, shown, onClick }) {
  const body = html`<span class="photo">${on ? html`<img src=${`art/${a.id}.webp`} alt=${`${a.who}的插圖：${a.name}`} loading="lazy" width="480" height="600" />` : html`<i>？</i>`}</span><b>${on ? a.name : '？？？'}</b><small>${on ? a.who : a.how}</small>${shown ? html`<em>展示中</em>` : ''}`;
  return full ? html`<div class="print full">${body}</div>` : html`<button class=${`print ${on ? '' : 'off'}`} onClick=${onClick}>${body}</button>`;
}
