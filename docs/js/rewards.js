// 獎勵：金幣、鑽石、成就、地標。全部從紀錄算出來，存檔只記買了什麼、穿了什麼，所以不用資料庫，也不會對不起來
import { boss, damage, monday, proteinGoal, quests, strength, town, weekly, weightOf, ymd } from './core.js';
import { EX } from './data.js';
import { ITEMS, outfit } from './wear.js';

// 一天最多算 20 組，免得為了金幣硬練
export const WAGE = { start: 200, set: 2, cap: 20, day: 20, protein: 20, quest: 30, boss: 80, team: 100 };

// 地標：名稱、在哪裡、一句介紹、放在地圖的哪個街廓（兩個座標都是偶數的留給地標）
export const MARKS = {
  lulin: ['鹿林天文台', '玉山國家公園', '中大設在鹿林前山的天文台，海拔 2,862 公尺，是全台灣最高的天文台。', -2, -2],
  cone: ['松果大禮堂', '中央大學', '外型是一顆大松果，裡面坐得下 1,500 人。', 0, -2],
  dish: ['太遙中心天線', '中央大學', '太空及遙測研究中心的碟型天線，直徑 13 公尺，用來接收衛星資料。', -2, 0],
  library: ['總圖書館', '中央大學', '期中期末位子最難找的地方。', 2, -2],
  banyan: ['國泰樹', '中央大學', '中大人都知道的那棵大樹，樹下最適合休息。', -2, 2],
  lake: ['中大湖', '中央大學', '環湖步道旁邊種了柳樹，湖邊還有櫻花。', 2, 0],
  gate: ['中大路牌樓', '中央大學', '春夏之交，整條中大路的木棉花都會開。', 0, 2],
  taipei101: ['台北 101', '台北', '508 公尺高，2004 年完工時是全世界最高的大樓。', -4, -4],
  jiufen: ['九份老街', '新北', '沿著山坡蓋的老街，以前靠金礦熱鬧起來，現在有紅燈籠和茶樓。', -2, -4],
  lanyang: ['蘭陽博物館', '宜蘭', '斜斜插在地上的樣子，是學當地海邊的單面山。', 0, -4],
  taroko: ['太魯閣牌樓', '花蓮', '中橫公路東邊的起點，後面就是大理石峽谷。', 2, -4],
  sanxian: ['三仙台', '台東', '八個拱的跨海步橋，走過去就是小島。', 4, -4],
  eluanbi: ['鵝鑾鼻燈塔', '屏東', '1883 年完工，在台灣本島最南端。', 4, -2],
  tiger: ['龍虎塔', '高雄', '在左營蓮池潭。照習俗要從龍口進、虎口出。', 4, 0],
  chihkan: ['赤崁樓', '台南', '前身是荷蘭人在 1653 年蓋的普羅民遮城。', 4, 2],
  alishan: ['阿里山小火車', '嘉義', '登山鐵路穿過檜木林，旁邊是上千年的神木。', 4, 4],
  sunmoon: ['慈恩塔', '南投', '在日月潭。塔高 46 公尺，塔頂剛好是海拔 1,000 公尺。', 2, 4],
  gaomei: ['高美濕地', '台中', '木棧道、風車和夕陽，退潮時地面像一面鏡子。', 0, 4],
  longteng: ['龍騰斷橋', '苗栗', '1935 年大地震震斷的鐵道橋，紅磚橋墩留到現在。', -2, 4],
  hsinchu: ['新竹東門城', '新竹', '正式名字叫迎曦門，是竹塹城唯一留下來的城門。', -4, 4],
  penghu: ['雙心石滬', '澎湖', '在七美。用石頭疊成的捕魚陷阱，退潮時魚就游不出去。', -4, 2],
  kinmen: ['風獅爺', '金門', '村子口的石獅子，替大家擋風避邪。', -4, 0],
};
// 環島：累積練幾天到下一站
const STOPS = [['taipei101', 3], ['jiufen', 6], ['lanyang', 10], ['taroko', 15], ['sanxian', 20], ['eluanbi', 26], ['tiger', 32], ['chihkan', 40], ['alishan', 48], ['sunmoon', 56], ['gaomei', 66], ['longteng', 76], ['hsinchu', 88], ['penghu', 100], ['kinmen', 120]];

// [代號, 名稱, 怎麼拿到, 單位, 每一級的門檻, 每一級給幾顆鑽石, 現在到哪]。代號跟地標一樣的，第一級就解鎖那個地標
const RULES = [
  ['gate', '第一步', '記下第一次訓練', '天', [1], [2], f => f.days],
  ['lake', '環湖慢跑', '有氧累積 120 分鐘', '分鐘', [120], [4], f => f.cardio],
  ['library', '考試週也有來', '考試週至少練一天', '次', [1], [5], f => f.exam],
  ['cone', '松果滿分', '三個週任務全部完成，累積 3 週', '週', [3], [5], f => f.full],
  ['dish', '全身都有訊號', '胸、背、腿、肩、手臂、核心各練滿 20 組', '個部位', [6], [5], f => f.parts],
  ['banyan', '長成大樹', '蛋白質吃夠 30 天', '天', [30], [6], f => f.trees],
  ['lulin', '搬上鹿林', '總共舉起 286,200 公斤，是鹿林海拔的 100 倍', '公斤', [286200], [8], f => f.volume],
  ...STOPS.map(([id, n], i) => [id, `環島第 ${i + 1} 站`, `累積練 ${n} 天`, '天', [n], [2 + Math.floor(i / 4)], f => f.days]),
  ['streak', '不斷線', '連續好幾週都有練', '週', [4, 12, 24], [3, 6, 10], f => f.streak],
  ['boss', '魔王剋星', '打贏每週的魔王', '次', [1, 5, 15], [2, 5, 10], f => f.boss],
  ['pr', '刷新紀錄', '同一個動作比以前的最好成績更強', '次', [5, 25, 80], [2, 5, 10], f => f.pr],
  ['quiet', '離峰達人', '重訓室很空的時候入場', '次', [5, 20], [2, 5], f => f.quiet],
  ['build', '越蓋越高', '合成出 Lv.4、Lv.5 的房子', '級', [4, 5], [3, 8], f => f.top],
  ['food', '有吃有記', '記下當天吃了什麼', '天', [7, 30, 100], [2, 4, 8], f => f.food],
  ['body', '固定量一下', '登錄 InBody', '次', [2, 6], [2, 4], f => f.inbody],
  ['team', '並肩作戰', '跟隊友一起打贏魔王', '次', [1, 5], [3, 8], f => f.team],
];

// 把整份紀錄數一遍
export function tally(st, now = Date.now()) {
  const list = [...st.sessions, st.active].filter(s => s?.sets.length).sort((a, b) => a.start - b.start), bw = weightOf(st), goal = proteinGoal(st), sets = {}, part = {}, best = {}, weeks = [];
  let volume = 0, cardio = 0, pr = 0, streak = 0, run = 0, quest = 0, full = 0, won = 0, exam = 0;
  for (const s of list) {
    const top = {}, wk = monday(s.start); sets[ymd(s.start)] = (sets[ymd(s.start)] || 0) + s.sets.length; if (weeks.at(-1) !== wk) weeks.push(wk);
    for (const x of s.sets) { const e = EX[x.ex]; if (!e) continue; volume += damage(x, bw); part[e.main] = (part[e.main] || 0) + 1; if (e.load === 'min') cardio += x.reps; top[x.ex] = Math.max(top[x.ex] || 0, strength(x, bw)); }
    for (const id in top) { if (best[id] && top[id] > best[id] * 1.001) pr++; best[id] = Math.max(best[id] || 0, top[id]); }   // 第一次做的不算，一次訓練每個動作最多算一次
  }
  weeks.forEach((w, i) => { run = i && monday(weeks[i - 1] + 7.5 * 864e5) === w ? run + 1 : 1; streak = Math.max(streak, run); if (st.easy[w]) exam++; });
  const get = weekly(st), first = Math.min(monday(now), weeks[0] ?? Infinity, ...Object.keys(st.food).map(d => monday(d + 'T12:00')));
  for (let w = first; w <= now; w = monday(w + 7.5 * 864e5)) { const q = quests(st, w, get).filter(x => x.done).length; quest += q; if (q === 3) full++; if (!boss(st, w, get).left) won++; }
  const homes = town(st), trees = homes.filter(b => b.part === 'tree').reduce((n, b) => n + b.from.length, 0), team = Object.keys(st.wins).length;
  const coin = WAGE.start + Object.values(sets).reduce((n, k) => n + WAGE.day + Math.min(WAGE.cap, k) * WAGE.set, 0) + trees * WAGE.protein + quest * WAGE.quest + won * WAGE.boss + team * WAGE.team;
  return { days: Object.keys(sets).length, volume: Math.round(volume), cardio, pr, streak, full, boss: won, exam, trees, team, coin, goal, parts: ['chest', 'back', 'legs', 'shoulder', 'arms', 'core'].filter(m => part[m] >= 20).length, quiet: list.filter(s => s.quiet).length, top: Math.max(0, ...homes.map(b => b.lv)), food: Object.values(st.food).filter(f => f.items.length).length, inbody: st.inbody.length };
}

export const owns = (st, id) => !!(ITEMS[id] && (ITEMS[id].free || st.own[id]));
// 錢包、成就、解鎖的地標，一次算好
export function rewards(st, now) {
  const f = tally(st, now), feats = RULES.map(([id, name, how, unit, goals, gems, get]) => { const n = get(f), lv = goals.filter(g => n >= g).length; return { id, name, how, unit, goals, gems, n, lv, goal: goals[Math.min(lv, goals.length - 1)], done: lv === goals.length, mark: MARKS[id] && id }; });
  const mine = Object.keys(st.own).map(id => ITEMS[id]).filter(Boolean), cost = k => mine.reduce((n, i) => n + i[k], 0);
  return { feats, coin: Math.max(0, f.coin - cost('coin')), gem: Math.max(0, feats.reduce((n, x) => n + x.gems.slice(0, x.lv).reduce((a, b) => a + b, 0), 0) - cost('gem')), marks: feats.filter(x => x.mark && x.lv).map(x => x.id), days: f.days, next: feats.find(x => x.name.startsWith('環島') && !x.lv) };
}
// 買東西。成功回傳空字串，買不起就回傳還差多少
export function buy(st, id) {
  const i = ITEMS[id], r = rewards(st); if (!i || owns(st, id)) return '';
  const [k, name] = i.gem ? ['gem', '顆鑽石'] : ['coin', '金幣'], less = i[k] - r[k];
  if (less > 0) return `還差 ${less} ${name}`;
  st.own[id] = 1; return '';
}
// 穿上或脫下：v 是「代號.第幾個顏色」。同一件再點一次就脫掉
export function wear(st, who, v) {
  const [id] = v.split('.'), i = ITEMS[id]; if (!i || !owns(st, id)) return;
  st.wear[who][i.slot] = outfit(who, st.wear[who])[i.slot] === v ? '' : v;
}
// 以前用松果解鎖的裝備，換成一樣的衣服
export const oldGear = cones => Object.fromEntries([[3, 'hat', 'band.0'], [8, 'wrist', 'wraps.0'], [15, 'waist', 'belt.0'], [25, 'back', 'cape.0']].filter(g => cones >= g[0]).map(g => [g[1], g[2]]));
// 這次之後多了什麼：練完的戰報用
export const gained = (a, b) => ({ coin: b.coin - a.coin, gem: b.gem - a.gem, feats: b.feats.filter((x, i) => x.lv > a.feats[i].lv) });
