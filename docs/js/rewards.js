// 獎勵：金幣、鑽石、成就、地標。全部從紀錄算出來，存檔只記買了什麼、穿了什麼，所以不用資料庫，也不會對不起來
import { boss, monday, proteinGoal, quests, strength, town, volume as moved, weekly, weightAt, ymd } from './core.js';
import { EX } from './data.js';
import { DOGS } from './cast.js';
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
  creek: ['百花川', '中央大學', '橫貫校園的水道，連到石門大圳。旁邊的文學步道刻了十位校友作家的作品。', -4, -2],
  snack: ['宵夜街', '中央大學', '學校旁邊的小吃街，練完來補蛋白質。', -6, 0],
  queen: ['女王頭', '新北', '野柳的蕈狀岩。海風和海水一直磨，脖子一年比一年細。', -2, -6],
  fort: ['紅毛城', '新北', '在淡水。1644 年荷蘭人蓋的，後來租給英國當領事館。', 2, -6],
  lantern: ['平溪天燈', '新北', '元宵節放天燈祈福，老街中間就是鐵軌。', -6, -4],
  turtle: ['龜山島', '宜蘭', '宜蘭外海的火山島，遠看像一隻浮在海上的烏龜。', 6, -4],
  balloon: ['鹿野熱氣球', '台東', '鹿野高台每年夏天的熱氣球嘉年華，從 2011 年開始。', 6, 0],
  tropic: ['北回歸線標', '嘉義', '夏至的正中午，太陽剛好在頭頂。1908 年就立了第一座。', 6, 4],
  salt: ['七股鹽山', '台南', '大約六層樓高的鹽堆。這裡曾經是台灣最大的鹽場，2002 年停止曬鹽。', 4, 6],
  truss: ['西螺大橋', '雲林', '1953 年通車，全長 1,939 公尺，橫跨濁水溪。', 0, 6],
  round: ['扇形車庫', '彰化', '1922 年啟用，全台灣只剩這一座。中間的轉盤會把火車頭轉進車庫。', -4, 6],
  chinbe: ['芹壁村', '馬祖', '沿著山坡蓋的石頭屋，屋瓦用石塊壓著，才不會被海風吹走。', -6, 4],
};
// 一個區域的地標全部解鎖，再多給一次鑽石
export const REGIONS = { 中大: [['中央大學', '玉山國家公園'], 10], 北部: [['台北', '新北', '新竹', '宜蘭'], 10], 中部: [['苗栗', '台中', '彰化', '南投', '雲林'], 8], 南部: [['嘉義', '台南', '高雄', '屏東'], 8], 東部: [['花蓮', '台東'], 6], 離島: [['澎湖', '金門', '馬祖'], 6] };
export const inRegion = r => Object.keys(MARKS).filter(id => REGIONS[r][0].includes(MARKS[id][1]));
// 環島：累積練幾天到下一站
const STOPS = [['taipei101', 3], ['jiufen', 6], ['lanyang', 10], ['taroko', 15], ['sanxian', 20], ['eluanbi', 26], ['tiger', 32], ['chihkan', 40], ['alishan', 48], ['sunmoon', 56], ['gaomei', 66], ['longteng', 76], ['hsinchu', 88], ['penghu', 100], ['kinmen', 120]];

// [代號, 名稱, 怎麼拿到, 單位, 每一級的門檻, 每一級給幾顆鑽石, 現在到哪, 提示]。代號跟地標或狗一樣的，第一級就解鎖那個地標或那隻狗；有提示的是隱藏成就，拿到之前只看得到提示
const RULES = [
  ['gate', '第一步', '記下第一次訓練', '天', [1], [2], f => f.days],
  ['lake', '環湖慢跑', '有氧累積 120 分鐘', '分鐘', [120], [4], f => f.cardio],
  ['library', '考試週也有來', '考試週至少練一天', '次', [1], [5], f => f.exam],
  ['cone', '松果滿分', '三個週任務全部完成，累積 3 週', '週', [3], [5], f => f.full],
  ['dish', '全身都有訊號', '胸、背、腿、肩、手臂、核心各練滿 20 組', '個部位', [6], [5], f => f.parts],
  ['banyan', '長成大樹', '蛋白質吃夠 30 天', '天', [30], [6], f => f.trees],
  ['lulin', '搬上鹿林', '總共舉起 286,200 公斤，是鹿林海拔的 100 倍', '公斤', [286200], [8], f => f.volume],
  ...STOPS.map(([id, n], i) => [id, `環島第 ${i + 1} 站`, `累積練 ${n} 天`, '天', [n], [2 + Math.floor(i / 4)], f => f.days]),
  // 每個部位各有一座
  ['fort', '銅牆鐵壁', '胸累積練 100 組', '組', [100], [5], f => f.part.chest],
  ['truss', '撐起一座橋', '背累積練 100 組', '組', [100], [5], f => f.part.back],
  ['round', '火車頭', '腿累積練 100 組', '組', [100], [5], f => f.part.legs],
  ['balloon', '升上去', '肩累積練 100 組', '組', [100], [5], f => f.part.shoulder],
  ['chinbe', '搬石頭蓋房子', '手臂累積練 100 組', '組', [100], [5], f => f.part.arms],
  ['queen', '撐得住', '核心累積練 100 組', '組', [100], [5], f => f.part.core],
  ['creek', '百花齊放', '做過 30 種不同的動作', '種', [30], [5], f => f.kinds],
  ['salt', '流汗成鹽', '訓練累積 50 小時', '小時', [50], [6], f => f.hours],
  ['turtle', '龜山朝日', '早上十點以前練，累積 5 天', '天', [5], [5], f => f.early],
  ['snack', '夜貓子', '晚上七點以後練，累積 10 天', '天', [10], [5], f => f.night],
  ['streak', '不斷線', '連續好幾週都有練', '週', [4, 12, 24], [3, 6, 10], f => f.streak],
  ['boss', '魔王剋星', '打贏每週的魔王', '次', [1, 5, 15], [2, 5, 10], f => f.boss],
  ['pr', '刷新紀錄', '同一個動作比以前的最好成績更強', '次', [5, 25, 80], [2, 5, 10], f => f.pr],
  ['quiet', '離峰達人', '重訓室很空的時候入場', '次', [5, 20], [2, 5], f => f.quiet],
  ['build', '越蓋越高', '合成出 Lv.4、Lv.5 的房子', '級', [4, 5], [3, 8], f => f.top],
  ['food', '有吃有記', '記下當天吃了什麼', '天', [7, 30, 100], [2, 4, 8], f => f.food],
  ['body', '固定量一下', '登錄 InBody', '次', [2, 6], [2, 4], f => f.inbody],
  ['team', '並肩作戰', '跟隊友一起打贏魔王', '次', [1, 5], [3, 8], f => f.team],
  ['taste', '什麼都試試', '做過幾種不同的動作', '種', [10, 20, 50], [2, 3, 8], f => f.kinds],
  ['tropic', '正中午', '中午 12 點到 1 點練一次', '次', [1], [4], f => f.noon, '太陽在頭頂的時候'],
  ['lantern', '新年第一練', '1 月 1 日到 7 日練一次', '次', [1], [4], f => f.newyear, '新的一年，許個願'],
  ['back', '回來就好', '停了三週以上，又回來練', '次', [1], [5], f => f.back, '隔很久也沒關係'],
  ['friday', '跟槓片約會', '星期五晚上七點以後練', '次', [1], [3], f => f.friday, '別人在約會的時候'],
  // 四隻狗：也可以用鑽石請牠來
  ['bone', '啃乾淨了', '吃過 5 次雞腿、排骨這種帶骨頭的', '次', [5], [3], f => f.bones, '牠在等你盤子裡剩下的那根'],
  ['sis', '天黑也不怕重', '晚上七點以後，一次搬滿 5,000 公斤', '次', [1], [3], f => f.heavy, '天黑以後，有一圈光在等力氣大的人'],
  ['egg', '慢慢吃', '蛋白質連續 7 天都吃夠', '天', [7], [3], f => f.fed, '慢慢吃，每天都要吃夠'],
  ['wood', '兩手空空', '一次訓練只做徒手動作，至少 6 組', '次', [1], [3], f => f.bare, '不用任何器材也練得起來'],
  ['fivehundred', '剛好五百', '一組的重量乘次數，剛好等於 500', '組', [1], [3], f => f.exact, '50 乘 10 是多少'],
];

// 把整份紀錄數一遍
export function tally(st, now = Date.now()) {
  const list = [...st.sessions, st.active].filter(s => s?.sets.length).sort((a, b) => a.start - b.start), goal = proteinGoal(st), sets = {}, part = {}, best = {}, weeks = [];
  let volume = 0, cardio = 0, pr = 0, streak = 0, run = 0, leave = 0, quest = 0, full = 0, won = 0, exam = 0, minutes = 0, noon = 0, newyear = 0, back = 0, friday = 0, exact = 0, heavy = 0, bare = 0, fed = 0, row = 0; const kinds = new Set(), early = new Set(), night = new Set();
  for (const s of list) {
    const top = {}, wk = monday(s.start), bw = weightAt(st, s.start), kg = moved(st, s); volume += kg; if (s.sets.length > 5 && s.sets.every(x => !x.kg && ['bw', 'sec'].includes(EX[x.ex]?.load))) bare++; sets[ymd(s.start)] = (sets[ymd(s.start)] || 0) + s.sets.length; if (weeks.at(-1) !== wk) weeks.push(wk);
    // 幾點練的只看當場記的；事後補記的沒有時間
    const d = new Date(s.start), h = d.getHours(), day = ymd(s.start), old = list[list.indexOf(s) - 1]; if (s.end) minutes += Math.min(240, (s.end - s.start) / 6e4); if (s.end || s === st.active) { if (h >= 5 && h < 10) early.add(day); if (h >= 19) { night.add(day); if (kg >= 5e3) heavy++; if (d.getDay() === 5) friday++; } if (h === 12) noon++; } if (!d.getMonth() && d.getDate() < 8) newyear++; if (old && s.start - old.start > 21 * 864e5) back++;
    for (const x of s.sets) { const e = EX[x.ex]; if (!e) continue; kinds.add(x.ex); if (x.kg && x.kg * x.reps === 500) exact++; part[e.main] = (part[e.main] || 0) + 1; if (e.load === 'min') cardio += x.reps; top[x.ex] = Math.max(top[x.ex] || 0, strength(x, bw)); }
    for (const id in top) { if (best[id] && top[id] > best[id] * 1.001) pr++; best[id] = Math.max(best[id] || 0, top[id]); }   // 第一次做的不算，一次訓練每個動作最多算一次
  }
  // 連續幾週：每連續 4 週送一張請假卡，最多存 2 張；哪週沒練就自動用掉一張，不會從頭算。這週還沒過完，不算缺席
  const came = new Set(weeks); if (weeks.length) for (let w = weeks[0]; w <= monday(now); w = monday(w + 7.5 * 864e5)) { if (came.has(w)) { run++; streak = Math.max(streak, run); if (run % 4 === 0) leave = Math.min(2, leave + 1); } else if (w !== monday(now)) { if (leave) leave--; else run = 0; } }
  for (const w of weeks) if (st.easy[w]) exam++;
  const get = weekly(st), first = Math.min(monday(now), weeks[0] ?? Infinity, ...Object.keys(st.food).map(d => monday(d + 'T12:00')));
  for (let w = first; w <= now; w = monday(w + 7.5 * 864e5)) { const q = quests(st, w, get).filter(x => x.done).length; quest += q; if (q === 3) full++; if (!boss(st, w, get).left) won++; }
  const homes = town(st), trees = homes.filter(b => b.part === 'tree').reduce((n, b) => n + b.from.length, 0), team = Object.keys(st.wins).length;
  const ate = homes.filter(b => b.part === 'tree').flatMap(b => b.from.map(x => +new Date(x[0] + 'T12:00'))).sort((a, b) => a - b); ate.forEach((d, i) => { row = i && Math.round((d - ate[i - 1]) / 864e5) === 1 ? row + 1 : 1; fed = Math.max(fed, row); });   // 連續幾天蛋白質吃夠
  const bones = Object.values(st.food).flatMap(f => f.items).filter(i => /排骨|雞腿|棒腿|雞翅|小排|肋排|豬腳|帶骨/.test(i.name) && !/去骨|無骨/.test(i.name)).length;
  const coin = WAGE.start + Object.values(sets).reduce((n, k) => n + WAGE.day + Math.min(WAGE.cap, k) * WAGE.set, 0) + trees * WAGE.protein + quest * WAGE.quest + won * WAGE.boss + team * WAGE.team;
  return { days: Object.keys(sets).length, volume: Math.round(volume), cardio, pr, streak, run, leave, part: { chest: 0, back: 0, legs: 0, shoulder: 0, arms: 0, core: 0, ...part }, kinds: kinds.size, hours: Math.floor(minutes / 60), early: early.size, night: night.size, noon, newyear, back, friday, exact, heavy, bare, fed, bones, full, boss: won, exam, trees, team, coin, goal, parts: ['chest', 'back', 'legs', 'shoulder', 'arms', 'core'].filter(m => part[m] >= 20).length, quiet: list.filter(s => s.quiet).length, top: Math.max(0, ...homes.map(b => b.lv)), food: Object.values(st.food).filter(f => f.items.length).length, inbody: st.inbody.length };
}

// 狗有兩種來法：用鑽石請，或達成牠的隱藏成就
export const owns = (st, id) => !!(ITEMS[id] && (ITEMS[id].free || st.own[id] || (ITEMS[id].slot === 'dog' && rewards(st).dogs.includes(id))));
// 錢包、成就、解鎖的地標，一次算好
export function rewards(st, now) {
  const f = tally(st, now), feat = ([id, name, how, unit, goals, gems, get, hint]) => { const n = get(f), lv = goals.filter(g => n >= g).length; return { id, name, how, unit, goals, gems, n, lv, goal: goals[Math.min(lv, goals.length - 1)], done: lv === goals.length, mark: MARKS[id] && id, dog: DOGS[id] && id, hint }; }, feats = RULES.map(feat), got = new Set(feats.filter(x => x.mark && x.lv).map(x => x.id));
  for (const r in REGIONS) { const ids = inRegion(r); feats.push({ ...feat([`set-${r}`, `${r}收集完成`, `解鎖${r}的 ${ids.length} 個地標`, '個', [ids.length], [REGIONS[r][1]], () => ids.filter(id => got.has(id)).length]), region: r }); }
  // 快蓋好的：進度過半的地標，最近的三座先在地圖上搭鷹架
  const soon = feats.filter(x => x.mark && !x.lv && !x.hint && x.n >= x.goal / 2).sort((a, b) => b.n / b.goal - a.n / a.goal).slice(0, 3).map(x => [x.id, Math.round(x.n / x.goal * 20) / 20]);
  const mine = Object.keys(st.own).map(id => ITEMS[id]).filter(Boolean), cost = k => mine.reduce((n, i) => n + i[k], 0);
  return { feats, coin: Math.max(0, f.coin - cost('coin')), gem: Math.max(0, feats.reduce((n, x) => n + x.gems.slice(0, x.lv).reduce((a, b) => a + b, 0), 0) - cost('gem')), marks: [...got], dogs: feats.filter(x => x.dog && x.lv).map(x => x.id), soon, days: f.days, run: f.run, leave: f.leave, next: feats.find(x => x.name.startsWith('環島') && !x.lv) };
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
  if (i.slot === 'dog') delete st.wear[who].neck;   // 換一隻狗，先戴牠自己的項圈
}
// 以前用松果解鎖的裝備，換成一樣的衣服
export const oldGear = cones => Object.fromEntries([[3, 'hat', 'band.0'], [8, 'wrist', 'wraps.0'], [15, 'waist', 'belt.0'], [25, 'back', 'cape.0']].filter(g => cones >= g[0]).map(g => [g[1], g[2]]));
// 這次之後多了什麼：練完的戰報用
export const gained = (a, b) => ({ coin: b.coin - a.coin, gem: b.gem - a.gem, feats: b.feats.filter((x, i) => x.lv > a.feats[i].lv) });
