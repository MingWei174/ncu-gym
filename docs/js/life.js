// 貼近生活的部分：走路種花、松鼠小隊、日記、松鼠鎮日報。都從紀錄算，存檔只多記步數、日記、哪幾隻已經拔起來
import { cameIn, DAY, intake, macros, proteinGoal, setText, ymd } from './core.js';
import { EX } from './data.js';

// ---------- 走路種花：每 1,000 步一朵，一天最多算 30 朵；每 100 朵開出一朵巨大花 ----------
export const FLOWER = 1000, HUGE = 100;
const SEASON = [['#FFFFFF', '#9CC8F2', '#C9A6E4'], ['#F8A9C4', '#FFD0DE', '#FFFFFF'], ['#FFD54A', '#FF8A5C', '#F56C8B'], ['#F6A034', '#E2574C', '#B86BC9']];   // 冬、春、夏、秋
export const hues = day => SEASON[Math.floor((+day.slice(5, 7) % 12) / 3)];
export const flowers = n => Math.min(30, Math.floor((n || 0) / FLOWER));
export function garden(st) {
  const list = Object.entries(st.steps).sort().map(([d, n]) => ({ d, n: flowers(n), hues: hues(d) })).filter(x => x.n), n = list.reduce((a, x) => a + x.n, 0);
  return { list, n, huge: Math.floor(n / HUGE), steps: Object.values(st.steps).reduce((a, x) => a + x, 0) };
}
// 手機開著的時候自己數步：加速度大小減掉慢慢變的平均，超過門檻又隔了夠久才算一步
// shortcut: 門檻是走路時放口袋或拿在手上的經驗值，沒有拿真的手機校正過；差太多的話改成讓他走 20 步自動校正
export function stepper() {
  let avg = 9.8, up = false, last = -1e9, n = 0;
  return (a, t) => { avg += (a - avg) * .04; const d = a - avg; if (!up && d > 1.1 && t - last > 280) { up = true; last = t; n++; } if (d < .2) up = false; return n; };
}

// ---------- 松鼠小隊：生活裡做了什麼，就長出那一種 ----------
// [代號, 名字, 還沒遇到時的提示, 怎麼遇到的, 條件]。條件拿到 {food: 吃過的名字, f: 整份紀錄的統計}
const ate = re => ({ food }) => food.some(n => re.test(n));
const ROWS = [
  ['egg', '蛋蛋', '圓圓的，早餐店一定有', '記過雞蛋', ate(/蛋(?!白|糕|塔|捲|餅乾|黃酥)/)],
  ['bento', '便當', '打開蓋子會冒煙', '記過便當', ate(/便當|餐盒/)],
  ['boba', '珍奶', '喝到最後會吸到牠', '記過珍珠奶茶', ate(/珍珠|珍奶|波霸/)],
  ['pot', '火鍋', '冬天最想見到牠', '記過火鍋', ate(/火鍋|鍋物|麻辣鍋|涮涮鍋/)],
  ['nana', '香蕉', '練之前剝開就能吃', '記過香蕉', ate(/香蕉/)],
  ['soy', '豆漿', '黃豆做的，白白的', '記過豆漿或豆腐', ate(/豆漿|豆花|豆腐|豆干/)],
  ['rice', '飯糰', '三個角，穿著海苔', '記過飯糰', ate(/飯糰/)],
  ['noodl', '拉麵', '呼嚕呼嚕', '記過麵', ate(/麵(?!包|粉|線糊)/)],
  ['coffe', '咖啡', '考試週特別常出現', '記過咖啡', ate(/咖啡|拿鐵|美式|卡布/)],
  ['toast', '吐司', '兩面都要烤', '記過吐司、麵包或三明治', ate(/吐司|麵包|三明治|貝果/)],
  ['chick', '雞胸', '健身的人都認識牠', '記過雞胸肉', ate(/雞胸/)],
  ['sushi', '壽司', '一口一個，繞圈圈來', '記過壽司或生魚片', ate(/壽司|生魚片/)],
  ['dump', '水餃', '一盤十個起跳', '記過水餃、鍋貼或小籠包', ate(/水餃|鍋貼|煎餃|蒸餃|小籠包|湯包/)],
  ['pizza', '披薩', '三角形，會牽絲', '記過披薩', ate(/披薩|比薩|pizza/i)],
  ['burge', '漢堡', '一層一層疊起來', '記過漢堡', ate(/漢堡|堡(?!仔)/)],
  ['milk', '牛奶', '冰箱門邊的常客', '記過牛奶、優格或起司', ate(/牛奶|鮮奶|鮮乳|優格|優酪乳|起司/)],
  ['potat', '地瓜', '超商門口一直在烤', '記過地瓜或馬鈴薯', ate(/地瓜|番薯|馬鈴薯/)],
  ['salad', '沙拉', '綠綠的，每餐都該有', '記過青菜或沙拉', ate(/沙拉|青菜|花椰|高麗菜|菠菜|空心菜|地瓜葉/)],
  ['fruit', '蘋果', '一天一顆', '記過水果', ate(/蘋果|芭樂|奇異果|橘子|柳丁|葡萄|草莓|西瓜|鳳梨|芒果|水果/)],
  ['fish', '鮭魚', '會往上游', '記過魚', ate(/魚/)],
  ['dawn', '早起', '太陽剛出來的時候', '早上十點以前練過', ({ f }) => f.early],
  ['noon', '午休', '肚子餓的那個小時', '中午練過', ({ f }) => f.noon],
  ['moon', '月亮', '天黑以後才出門', '晚上七點以後練過', ({ f }) => f.night],
  ['sprng', '春天', '櫻花開的那幾個月', '三到五月練過', ({ f }) => f.season[1]],
  ['summr', '夏天', '西瓜最甜的時候', '六到八月練過', ({ f }) => f.season[2]],
  ['autum', '秋天', '葉子變色的時候', '九到十一月練過', ({ f }) => f.season[3]],
  ['wintr', '冬天', '不想離開被窩的季節', '十二到二月練過', ({ f }) => f.season[0]],
  ['exam', '考生', '眼睛下面有黑眼圈', '考試週練過', ({ f }) => f.exam],
  ['shoe', '散步', '出門走走就會遇到', '記過一次步數', ({ f }) => f.steps],
  ['map', '旅人', '一天走很遠很遠', '一天走滿一萬步', ({ f }) => f.tenk],
  ['kite', '風箏', '走到世界的另一邊', '累積走 100,000 步', ({ f }) => f.steps >= 1e5],
  ['dumb', '啞鈴', '兩頭重、中間細', '用啞鈴練過', ({ f }) => f.equip.has('db')],
  ['barb', '槓鈴', '旁邊掛著圓圓的片', '用槓鈴練過', ({ f }) => f.equip.has('rack')],
  ['cable', '滑輪', '拉一下，後面的重量就跟著動', '用過滑輪機', ({ f }) => f.equip.has('cable') || f.equip.has('lat')],
  ['run', '跑步', '一直往前，但是還在原地', '做過有氧', ({ f }) => f.cardio],
  ['mat', '瑜伽墊', '捲起來帶著走', '在墊子上練過', ({ f }) => f.equip.has('mat')],
  ['sun', '笑臉', '心情很好的那一天', '日記寫過開心的一天', ({ f }) => f.moods.has(5) || f.moods.has(4)],
  ['cloud', '烏雲', '心情不好也沒關係', '日記寫過難過的一天', ({ f }) => f.moods.has(1) || f.moods.has(2)],
  ['book', '日記本', '每天睡前寫一點', '寫滿 7 天日記', ({ f }) => f.diary >= 7],
  ['knight', '勇者', '第一次把魔王打倒', '打贏過魔王', ({ f }) => f.boss],
  ['heart', '隊友', '兩個人以上才做得到', '跟隊友一起打贏魔王', ({ f }) => f.team],
];
export const CREW = Object.fromEntries(ROWS.map(([id, name, hint, how, test]) => [id, { id, name, hint, how, test }]));
// 條件到了會先冒出一株芽，自己點一下拔起來才算入隊（st.met 記哪天拔的）
export function squad(st, f) {
  const food = [...new Set(Object.values(st.food).flatMap(x => x.items.map(i => i.name)))], all = Object.values(CREW).map(c => ({ ...c, met: st.met[c.id], ripe: !st.met[c.id] && !!c.test({ food, f }) }));
  return { all, crew: all.filter(c => c.met).sort((a, b) => a.met.localeCompare(b.met)), ripe: all.filter(c => c.ripe) };
}

// ---------- 日記 ----------
export const MOODS = ['', '很糟', '有點悶', '普通', '不錯', '超開心'];

// ---------- 今天還剩多少：熱量和蛋白質像預算一樣扣 ----------
// 蛋白質是要吃到，熱量是不要超過：所以蛋白質越少越提醒，熱量越接近 0 越提醒
export function remain(st, now = Date.now()) {
  const day = ymd(now), e = intake(st.food[day]?.items || []), m = macros(st), p = m?.p || proteinGoal(st), h = new Date(now).getHours();
  const kcal = m && { goal: m.k, ate: e.k, left: m.k - e.k, part: Math.min(1, e.k / m.k), tone: e.k > m.k * 1.05 ? 'over' : e.k > m.k * .85 ? 'near' : 'ok' };
  return { kcal, protein: p && { goal: p, ate: e.p, left: Math.max(0, p - e.p), part: Math.min(1, e.p / p), tone: e.p >= p ? 'done' : h >= 18 && e.p < p * .6 ? 'near' : 'ok' } };
}

// ---------- 好友週排行：比這週練幾天，不比重量；一樣多就並列 ----------
export function ranking(me, pals, wk) {
  const rows = [{ ...me, you: 1 }, ...pals.map(p => ({ ...p, days: cameIn({ wk: p.wk, now: p.days, prev: p.prev || 0 }, wk) }))].sort((a, b) => b.days - a.days || (b.you || 0) - (a.you || 0));
  return rows.map(r => ({ ...r, rank: 1 + rows.filter(x => x.days > r.days).length }));
}

// ---------- 松鼠鎮日報：每天三則，都是從紀錄寫出來的 ----------
const pick = (list, day, k = 0) => list[[...day].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7 + k) % list.length];
// 回傳 [{tag 版面, title 標題, text 內文, art 配圖}]。r 是 rewards(st)，extra 是人潮和魔王這些現成的東西
export function paper(st, r, { boss, name = '果果', now = Date.now() } = {}) {
  const day = ymd(now), y = ymd(now - DAY), out = [], list = [...st.sessions, st.active].filter(s => s?.sets.length).sort((a, b) => a.start - b.start), last = list.at(-1), gap = last ? Math.round((new Date(day + 'T12:00') - new Date(ymd(last.start) + 'T12:00')) / DAY) : null;
  const top = last && last.sets.reduce((a, x) => (EX[x.ex]?.load === 'kg' && x.kg > (a?.kg || 0) ? x : a), null), when = gap === 0 ? '今天' : gap === 1 ? '昨天' : `${gap} 天前`;
  // 頭條：最近一次訓練
  if (!last) out.push({ tag: '頭條', title: '新鎮長上任', text: `${name}說，第一棟房子要等第一次訓練才會蓋。全鎮都在看。`, art: 'me' });
  else if (gap > 6) out.push({ tag: '頭條', title: `${name}在門口等了 ${gap} 天`, text: pick(['牠說沒關係，做兩組也算回來。', '牠把啞鈴擦了三遍，現在很亮。', '牠說不急，慢慢來就好。'], day), art: 'me' });
  else if (top && last.sets.length >= 4) out.push({ tag: '頭條', title: pick([`${when}，有人搬起 ${top.kg} 公斤`, `${EX[top.ex].name} ${top.kg} 公斤，全鎮鼓掌`], day), text: `${when}做了 ${last.sets.length} 組。目擊者說${pick(['牠連眉毛都沒動', '地板有震一下', '旁邊的松鼠都停下來看'], day, 1)}。最重的一組是 ${EX[top.ex].name} ${setText(st, { ...top, start: last.start })}。`, art: 'me' });
  else out.push({ tag: '頭條', title: `${when}${last.sets.length} 組，準時收工`, text: pick(['沒有練很久，但是有來。鎮長說有來就很好。', '收工以後把器材歸位了，鎮民很感動。'], day), art: 'me' });
  // 生活版：昨天吃的、走的、寫的
  const e = intake(st.food[y]?.items || []), goal = st.food[y]?.goal, n = st.steps[y] || 0, mood = st.diary[y]?.mood, life = [];
  if (goal && e.p >= goal) life.push(['昨天的蛋白質達標', `一共 ${e.p} 公克。鎮上又多了一棵橡樹。`, 'food']); else if (e.p) life.push([`昨天的蛋白質吃了 ${e.p} 公克`, goal ? `離目標還差 ${goal - e.p} 公克。一杯無糖豆漿大約補 15。` : '填一次 InBody，就知道夠不夠。', 'food']);
  if (n) life.push([`昨天走了 ${n.toLocaleString()} 步`, flowers(n) ? `路邊多了 ${flowers(n)} 朵花，顏色是這一季的。` : '再走一點，路邊就會開花。', 'walk']);
  if (mood) life.push([`昨天的心情：${MOODS[mood]}`, mood < 3 ? '不好的日子也記下來了，今天重新開始。' : '編輯部決定把這一天貼在公佈欄。', 'diary']);
  if (!life.length) life.push(...[['路邊的花想長大', '走 1,000 步開一朵。去樓下買個東西也算。', 'walk'], ['廚房傳來消息', '昨天沒有人記吃了什麼。今天先記一餐就好。', 'food'], ['日記本是空的', '睡前點一個心情就好，不用寫字。', 'diary']]);
  const [t2, x2, a2] = pick(life, day); out.push({ tag: '生活', title: t2, text: x2, art: a2 });
  // 鎮上：快解鎖的地標、魔王、小隊、連續幾週
  const near = r.feats.filter(x => !x.done && !x.hint && x.n / x.goal > .5).sort((a, b) => b.n / b.goal - a.n / a.goal)[0], city = [];
  if (near) city.push([`「${near.name}」快完成了`, `${near.how}，現在 ${near.n.toLocaleString()}／${near.goal.toLocaleString()}。`, 'feat']);
  if (boss) city.push(boss.left ? [`${boss.name}還在廣場`, `牠說：「${boss.say}」剩 ${Math.ceil(boss.left / boss.hp * 100)}% 的血。`, 'boss'] : [`${boss.name}已經倒了`, '廣場可以散步了，下週一會有新的來。', 'boss']);
  if (r.crew.ripe.length) city.push([`路邊冒出 ${r.crew.ripe.length} 株芽`, '好像有松鼠在底下。到散步頁把牠拔起來。', 'crew']);
  if (r.run > 1) city.push([`連續第 ${r.run} 週有練`, r.leave ? `手上還有 ${r.leave} 張請假卡，可以安心休息。` : '再穩穩走下去就好。', 'feat']);
  const [t3, x3, a3] = pick(city.length ? city : [['今天沒有大事', '沒有大事就是好事。', 'feat']], day, 3); out.push({ tag: '鎮上', title: t3, text: x3, art: a3 });
  return out;
}
