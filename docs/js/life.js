// 貼近生活的部分：走路種花、松鼠小隊、日記、松鼠鎮日報。都從紀錄算，存檔只多記步數、日記、哪幾隻已經拔起來
import { BIO } from './bios.js';
import { BIO2 } from './pals2.js';
import { BIO3 } from './pals3.js';
import { VIPLIST } from './pals4.js';
import { LIST5 } from './pals5.js';
import { cameIn, DAY, fair, intake, macros, proteinGoal, setText, ymd } from './core.js';
import { EX } from './data.js';
import { drawn } from './prize.js';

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

// ---------- 松鼠小隊：生活裡做了什麼，就可能開出那一種 ----------
// 過節限定的日子：[第一天, 最後一天]，農曆的每年要補。那幾天有練才算
const FEST = { cny: [['2027-02-05', '2027-02-20'], ['2028-01-25', '2028-02-09']], boat: [['2027-06-05', '2027-06-13'], ['2028-05-24', '2028-06-01']], moon: [['2027-09-11', '2027-09-19'], ['2028-09-29', '2028-10-07']], yuan: [['2027-02-18', '2027-02-22'], ['2028-02-07', '2028-02-11']], qixi: [['2027-08-06', '2027-08-10'], ['2028-08-24', '2028-08-28']] };
const on = k => ({ f }) => f.dates.some(d => FEST[k].some(([a, b]) => d >= a && d <= b)), each = re => ({ f }) => f.dates.some(d => re.test(d.slice(5)));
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
  // 吃的，第二批
  ['lurou', '滷肉飯', '小碗就有大滿足', '記過滷肉飯或焢肉', ate(/滷肉|魯肉|焢肉|控肉/)],
  ['oyst', '蚵仔煎', '夜市一定排隊的那攤', '記過蚵仔', ate(/蚵仔/)],
  ['karaa', '鹹酥雞', '紙袋打開就聞得到九層塔', '記過鹹酥雞或雞排', ate(/鹹酥雞|鹽酥雞|炸雞|雞排|雞塊/)],
  ['stink', '臭豆腐', '還沒看到就先聞到', '記過臭豆腐', ate(/臭豆腐/)],
  ['ice', '芒果冰', '夏天的山', '記過冰', ate(/剉冰|刨冰|雪花冰|冰棒|冰淇淋|霜淇淋|芒果冰/)],
  ['pinec', '鳳梨酥', '出國都會帶一盒', '記過鳳梨酥', ate(/鳳梨酥/)],
  ['moonc', '月餅', '圓圓的，一年吃一次', '記過月餅或蛋黃酥', ate(/月餅|蛋黃酥|綠豆椪/)],
  ['zong', '粽子', '綁得很緊，要有耐心', '記過粽子', ate(/粽/)],
  ['tang', '湯圓', '咬下去會流出來', '記過湯圓或芋圓', ate(/湯圓|元宵|芋圓/)],
  ['tako', '章魚燒', '柴魚片一直在跳舞', '記過章魚燒', ate(/章魚/)],
  ['curry', '咖哩', '隔夜更好吃', '記過咖哩', ate(/咖哩/)],
  ['corn', '玉米', '一排一排啃', '記過玉米', ate(/玉米/)],
  ['tomat', '番茄', '是水果還是蔬菜', '記過番茄', ate(/番茄|蕃茄/)],
  ['avoca', '酪梨', '裡面有一顆大籽', '記過酪梨', ate(/酪梨/)],
  ['nut', '堅果', '松鼠的老本行', '記過堅果或花生', ate(/堅果|花生|杏仁|核桃|腰果|開心果/)],
  ['choco', '巧克力', '可以掰成很多塊', '記過巧克力', ate(/巧克力|可可/)],
  ['cake', '蛋糕', '有人生日', '記過蛋糕或布丁', ate(/蛋糕|甜甜圈|泡芙|布丁/)],
  ['cooki', '餅乾', '屑屑會掉在鍵盤裡', '記過餅乾', ate(/餅乾|曲奇/)],
  ['oat', '燕麥', '早上泡一碗，中午還不餓', '記過燕麥', ate(/燕麥/)],
  ['whey', '乳清', '搖一搖就有 20 公克', '記過乳清蛋白', ate(/乳清|高蛋白/)],
  ['steak', '牛排', '鐵板還在滋滋叫', '記過牛排或牛肉', ate(/牛排|牛肉/)],
  ['shrim', '蝦子', '燙一下就變紅', '記過蝦子', ate(/蝦/)],
  ['tea', '熱茶', '無糖的最好', '記過無糖的茶', ate(/綠茶|紅茶|烏龍|青茶|麥茶|抹茶/)],
  ['danbi', '蛋餅', '要酥皮還是粉漿的', '記過蛋餅', ate(/蛋餅/)],
  ['wheel', '車輪餅', '紅豆還是奶油', '記過車輪餅或雞蛋糕', ate(/車輪餅|紅豆餅|雞蛋糕|鯛魚燒/)],
  // 吃的，第三批
  ['hotdo', '熱狗', '巷口的攤子，夾著賣', '記過熱狗或香腸', ate(/熱狗|大亨堡|香腸/)],
  ['oden', '關東煮', '便利商店的角落，永遠熱著', '記過關東煮、貢丸或黑輪', ate(/關東煮|黑輪|甜不辣|貢丸|魚丸|米血/)],
  ['fries', '薯條', '沾番茄醬還是冰淇淋', '記過薯條或薯餅', ate(/薯條|薯餅|薯球|洋芋片/)],
  ['gimba', '紫菜飯捲', '一切下去，每一片都是一朵花', '記過飯捲或海苔', ate(/飯捲|手捲|紫菜|海苔/)],
  ['conge', '稀飯', '生病的時候最想念', '記過粥或稀飯', ate(/粥|稀飯/)],
  ['duckm', '小鴨', '搖搖擺擺走過來', '記過鴨肉或鵝肉', ate(/鴨|鵝/)],
  ['porkc', '炸豬排', '咬下去卡滋一聲', '記過豬排、排骨或豬肉', ate(/豬排|排骨|豬腳|豬肉|豬里肌/)],
  ['crabb', '螃蟹', '石頭下面有東西橫著走', '記過螃蟹', ate(/蟹/)],
  ['clamm', '蛤蜊', '要等牠自己打開', '記過蛤蜊或貝類', ate(/蛤|干貝|扇貝|淡菜|九孔/)],
  ['squid', '小卷', '十隻手一起揮', '記過魷魚、花枝或小卷', ate(/魷魚|花枝|透抽|小卷|中卷/)],
  ['enoki', '金針菇', '明天見', '記過菇類', ate(/菇|木耳/)],
  ['carro', '紅蘿蔔', '小時候都會挑出來', '記過紅蘿蔔', ate(/紅蘿蔔|胡蘿蔔/)],
  ['brocc', '花椰菜', '像一棵很小的樹', '記過花椰菜', ate(/花椰|青花菜/)],
  ['straw', '草莓', '冬天去大湖', '記過草莓', ate(/草莓/)],
  ['melon', '西瓜', '切開來是紅的，籽要吐', '記過西瓜', ate(/西瓜/)],
  ['grape', '葡萄', '一顆接一顆停不下來', '記過葡萄', ate(/葡萄/)],
  ['blueb', '藍莓', '很小，但是很多', '記過藍莓或莓果', ate(/藍莓|莓果/)],
  ['lemon', '檸檬', '看到就會流口水', '記過檸檬或愛玉', ate(/檸檬|愛玉/)],
  ['honey', '蜂蜜', '嗡嗡嗡的那邊', '記過蜂蜜', ate(/蜂蜜/)],
  ['waffl', '鬆餅', '一格一格裝滿糖漿', '記過鬆餅或可麗餅', ate(/鬆餅|可麗餅/)],
  ['daifu', '大福', '捏一下會凹下去', '記過麻糬或大福', ate(/麻糬|大福/)],
  ['kimch', '泡菜', '紅紅的，越放越酸', '記過泡菜', ate(/泡菜/)],
  ['popco', '爆米花', '看電影的時候才會出現', '記過爆米花', ate(/爆米花/)],
  ['spagh', '義大利麵', '用叉子捲三圈', '記過義大利麵或焗烤', ate(/義大利麵|焗烤|千層麵/)],
  ['tacos', '墨西哥捲', '要歪著頭才吃得到', '記過墨西哥捲或捲餅', ate(/墨西哥|塔可|捲餅/)],
  ['smoot', '果昔', '把水果全部打在一起', '記過果汁或奶昔', ate(/果昔|果汁|奶昔/)],
  ['grass', '仙草', '夏天吃冰的，冬天吃燒的', '記過仙草', ate(/仙草/)],
  ['scall', '蔥抓餅', '一層一層，要加蛋嗎', '記過蔥油餅或蔥抓餅', ate(/蔥油餅|蔥抓餅|抓餅/)],
  // 練的，第二批
  ['armor', '鎧甲', '穿在胸前的', '胸練滿 60 組', ({ f }) => f.part.chest >= 60],
  ['cape', '披風', '掛在背後的', '背練滿 60 組', ({ f }) => f.part.back >= 60],
  ['sprin', '彈簧', '踩下去會彈起來', '腿練滿 60 組', ({ f }) => f.part.legs >= 60],
  ['rock', '石頭', '扛在肩膀上的', '肩練滿 60 組', ({ f }) => f.part.shoulder >= 60],
  ['mitt', '拳套', '一左一右', '手臂練滿 60 組', ({ f }) => f.part.arms >= 60],
  ['shell', '龜殼', '縮起來就很硬', '核心練滿 60 組', ({ f }) => f.part.core >= 60],
  ['timer', '碼表', '滴答滴答，撐住', '棒式撐過 60 秒', ({ f }) => f.hold >= 60],
  ['medal', '金牌', '比上次的自己更強', '刷新 10 次紀錄', ({ f }) => f.pr >= 10],
  ['anchr', '船錨', '一百公噸重的東西', '總共舉過 100 公噸', ({ f }) => f.volume >= 1e5],
  ['kettl', '壺鈴', '有一個把手的鐵球', '用壺鈴練過', ({ f }) => f.equip.has('kb')],
  ['smith', '軌道車', '槓鈴只能直直上下的那一台', '用過史密斯機', ({ f }) => f.equip.has('smith')],
  ['pullb', '單槓', '抬頭看，有東西掛在上面', '用單槓或雙槓練過', ({ f }) => f.equip.has('bar')],
  ['legpr', '腿推車', '躺著用腳推的', '用過腿推機、哈克或鐘擺深蹲', ({ f }) => ['legpress', 'hack', 'pend'].some(k => f.equip.has(k))],
  ['bandd', '彈力帶', '放進口袋就能帶出門的器材', '用彈力帶練過', ({ f }) => f.equip.has('band')],
  ['bikee', '單車', '踩了很久，風景都沒有變', '騎過健身車或風扇車', ({ f }) => f.equip.has('bike') || f.equip.has('airb')],
  ['stair', '樓梯', '一直往上，但是沒有二樓', '用過登階機', ({ f }) => f.equip.has('stair')],
  ['rower', '小船', '在室內划船', '用過划船機', ({ f }) => f.equip.has('rower')],
  ['flami', '火苗', '連續來四週就點得起來', '連續 4 週都有練', ({ f }) => f.streak >= 4],
  ['calen', '日曆', '蓋滿五十個章', '累積練 50 天', ({ f }) => f.days >= 50],
  // 走的、玩的，第二批
  ['boots', '登山鞋', '走到腳底會記得的那一天', '一天走滿 15,000 步', ({ f }) => f.far >= 15e3],
  ['compa', '指南針', '走遠了也找得到路回來', '累積走 300,000 步', ({ f }) => f.steps >= 3e5],
  ['tent', '帳篷', '走到要在外面過夜了', '累積走 600,000 步', ({ f }) => f.steps >= 6e5],
  ['hamme', '鐵鎚', '鎮上在蓋東西', '蓋了 3 座裝飾或大型建築', ({ f }) => f.goods >= 3],
  ['mailb', '信差', '從別的鎮飛過來的', '去朋友的小鎮玩過', ({ f }) => f.visits],
  ['chest', '寶箱', '打開第十個的時候，它眨了一下眼睛', '打開過 10 個寶箱', ({ f }) => f.opened >= 10],
  ['sprou', '小樹苗', '吃夠蛋白質，土裡就會動', '蛋白質吃夠 10 天', ({ f }) => f.trees >= 10],
  ['resta', '小館', '有一間小小的店，每天準時收工', '熱量剛剛好 7 天', ({ f }) => f.fits >= 7],
  ['scale', '體重計', '站上去會說話', '記過一次 InBody', ({ f }) => f.inbody],
  // 過節，那幾天有練才開得出來
  ['lante', '天燈', '元宵節，天上比地上亮', '元宵節前後有練', on('yuan')],
  ['valen', '愛神', '那天路上都是花', '情人節有練', each(/^(02-14|05-20)$/)],
  ['qixie', '喜鵲橋', '一年排一次隊', '七夕前後有練', on('qixi')],
  ['natio', '沖天炮', '十月十日，晚上會有聲音', '國慶日前後有練', each(/^10-(09|10|11)$/)],
  ['gift', '禮物', '十二月底，樹下多了一個盒子', '聖誕節有練', ({ f }) => f.xmas],
  ['fwork', '煙火', '倒數結束的那一秒', '跨年那兩天有練', each(/^(12-31|01-01)$/)],
  ['lionh', '舞獅', '咚咚鏘', '過年有練', on('cny')],
  ['drago', '龍舟', '大家划同一個節拍', '端午節前後有練', on('boat')],
  ['rabbt', '玉兔', '在很亮很亮的地方搗東西', '中秋節前後有練', on('moon')],
  ['pumpk', '南瓜燈', '晚上會笑的那種', '萬聖節前後有練', each(/^10-(2[5-9]|3[01])$/)],
  ['grad', '畢業生', '六月，帽子飛得很高', '六月有練', each(/^06-/)],
  // 彩虹種子才開得出來
  ...[['king', '國王'], ['astro', '太空人'], ['ninja', '忍者'], ['wizar', '魔法師'], ['unico', '獨角獸'], ['robot', '機器人'], ['dino', '恐龍'], ['mushr', '香菇'], ['pirat', '海盜'], ['angel', '天使'], ['ufo', '幽浮'], ['kitty', '招財貓'], ['phoen', '鳳凰'], ['mermd', '美人魚'], ['vampi', '吸血蝙蝠'], ['samur', '武士'], ['snowm', '雪人']].map(([id, name]) => [id, name, '彩虹種子才開得出來', '種了彩虹種子', () => false, 1]),
  // ---- 第四批。新的一律接在最後面，前面的毛色才不會變 ----
  ['bawan', '肉圓', '晶瑩剔透，淋著紅紅的醬', '記過肉圓', ate(/肉圓/)],
  ['guaba', '割包', '白白的，夾著一塊五花肉', '記過割包', ate(/[割刈]包/)],
  ['frice', '炒飯', '粒粒分明', '記過炒飯', ate(/炒飯/)],
  ['luwei', '滷味', '晚上才會推出來的攤子', '記過滷味', ate(/滷味|滷蛋|滷豆|加熱滷/)],
  ['youti', '油條', '兩根抱在一起下鍋', '記過油條或燒餅', ate(/油條|燒餅/)],
  ['whtri', '白飯', '每一餐都坐在中間', '記過白飯、糙米或五穀飯', ate(/白飯|糙米|五穀|紫米|米飯/)],
  ['druma', '雞腿', '左邊一隻、右邊一隻', '記過雞腿或雞翅', ate(/雞腿|雞翅|棒棒腿/)],
  ['turke', '火雞肉飯', '嘉義人每天都在吃', '記過雞肉飯', ate(/火雞|雞肉飯|雞絲飯/)],
  ['yogur', '優格', '裡面住了一百億個朋友', '記過優格或優酪乳', ate(/優格|優酪乳/)],
  ['kiwif', '奇異果', '外面毛毛的，裡面綠綠的', '記過奇異果', ate(/奇異果/)],
  ['guava', '芭樂', '沾梅子粉還是直接咬', '記過芭樂', ate(/芭樂|番石榴/)],
  ['pinea', '鳳梨', '全身都是刺，很旺的那一種', '記過鳳梨', ate(/鳳梨(?!酥)/)],
  ['papay', '木瓜', '跟牛奶最要好', '記過木瓜', ate(/木瓜/)],
  ['dragf', '火龍果', '隔天會嚇一跳的水果', '記過火龍果', ate(/火龍果/)],
  ['orang', '橘子', '冬天在暖桌上等你', '記過橘子、柳丁或柚子', ate(/橘子|柳丁|柳橙|橙子|柚子/)],
  ['teaeg', '茶葉蛋', '在便利商店泡了一整夜', '記過茶葉蛋', ate(/茶葉蛋/)],
  ['bbqgr', '烤肉', '一家烤肉萬家香', '記過烤肉或燒肉', ate(/烤肉|燒肉|串燒|燒烤/)],
  ['colaa', '可樂', '打開的時候會「嘶」一聲', '記過可樂或汽水', ate(/可樂|汽水|雪碧|沙士|氣泡/)],
  ['puddi', '布丁', '走一步抖三下', '記過布丁', ate(/布丁/)],
  ['eggta', '蛋塔', '剛出爐的時候最燙', '記過蛋塔', ate(/蛋[塔撻]/)],
  ['misoa', '麵線', '沒有湯匙不行', '記過麵線', ate(/麵線/)],
  ['belty', '舉重腰帶', '真的很重的時候才會繫上', '總共舉過 250 公噸', ({ f }) => f.volume >= 25e4],
  ['chalk', '止滑粉', '手一拍，滿天都是白的', '刷新 30 次紀錄', ({ f }) => f.pr >= 30],
  ['foamr', '滾筒', '滾過的地方都會痛', '一次練滿 60 分鐘', ({ f }) => f.longs >= 1],
  ['plate', '大槓片', '紅色的，二十五公斤', '一次訓練搬滿 6,000 公斤', ({ f }) => f.load >= 6e3],
  ['towel', '毛巾', '鋪在椅子上，就是有人了', '累積練 80 天', ({ f }) => f.days >= 80],
  ['bottl', '水壺', '一天要見牠八次', '總共做滿 1,000 組', ({ f }) => f.setsum >= 1e3],
  ['podiu', '頒獎台', '一百個人一起站上去', '跟大家打贏世界魔王', ({ f }) => f.world >= 1],
  ['alarm', '鬧鐘', '每天都準時叫你', '連續登入 7 天', ({ f }) => f.login.best >= 7],
  ['stamp', '印章', '蓋滿三十個，牠就會動', '累積登入 30 天', ({ f }) => f.login.total >= 30],
  ['capsu', '扭蛋', '自己都還沒打開過自己', '各種賞和扭蛋抽過 30 次', ({ f }) => f.rolls >= 30],
  ['piggy', '撲滿', '花了很多錢以後才遇得到', '在商店花掉 8,000 金幣', ({ f }) => f.spent >= 8e3],
  ['crane', '怪手', '鎮上到處都在蓋東西', '蓋了 10 座裝飾或大型建築', ({ f }) => f.goods >= 10],
  ['ticke', '車票', '去過很多很多地方', '收集 50 座地標', ({ f }) => f.marks >= 50],
  ['puzzl', '拼圖', '兩個一樣的，併成一個', '在鎮上合成過 50 次', ({ f }) => f.fused >= 50],
  ['hangr', '衣架', '衣櫃快要關不起來了', '擁有 30 件服裝、姿勢和毛色', ({ f }) => f.closet >= 30],
  ['headp', '耳機', '戴上去，世界就安靜了', '晚上九點以後練過 10 天', ({ f }) => f.late >= 10],
  ['ncupi', '紀念碑', '在草地中間站了很多年', '學生會扭蛋集滿 3 輪', ({ f }) => f.eras.union >= 3],
  ['kapok', '木棉花', '掉下來的時候會「咚」一聲', '三月或四月練過', each(/^0[34]-/)],
  ['cicad', '蟬', '整個七月都在叫', '七月練過', each(/^07-/)],
  ['gradb', '學士熊', '畢業照裡站在最中間的那一個', '畢聯會扭蛋集滿 1 輪', ({ f }) => f.eras.alumn >= 1],
  ['diplo', '畢業證書', '捲起來的時候，手會有點抖', '畢聯會扭蛋集滿 6 輪', ({ f }) => f.eras.alumn >= 6],
  ...[['genie', '神燈精靈'], ['volca', '小火山'], ['whale', '空中鯨魚'], ['carou', '旋轉木馬'], ['aquar', '魚缸'], ['discb', '鏡球'], ['rainb', '彩虹'], ['satur', '土星']].map(([id, name]) => [id, name, '彩虹種子才開得出來', '種了彩虹種子', () => false, 1]),
  ...VIPLIST.map(([id, name, bio], i) => [id, name, `貴賓，${i + 1} 月的月奢華松果箱抽得到`, `在 ${i + 1} 月的月奢華松果箱抽到牠`, () => false, 2, bio, 'luxe']), ...LIST5,   // rare 2：種子開不出來，只有抽獎會來
];
export const CREW = Object.fromEntries(ROWS.map(([id, name, hint, how, test, rare, bio, limit]) => [id, { id, name, slot: 'crew', hint, how, test, rare, limit, bio: bio || BIO[id] || BIO2[id] || BIO3[id] }]));
// ---------- 花盆：種子種下去，走路和訓練讓它長大，熟了才拔得起來 ----------
// 種子從每天的生活來：走滿 walk 步一顆、有練一顆，一開始送 first 顆；彩虹種子從魔王的寶箱來
// 長大要 grow 步。沒走路也會長：練一天抵 train 步，蛋白質吃夠一天抵 food 步
export const SEED = { walk: 5000, first: 3, grow: 6000, train: 3000, food: 1000, room: [0, 20, 45], heart: 4e4 };
const SOWN = '2026-12-25';   // 花盆從這一天開始算；之前拔起來的照舊留著
const trained = st => new Set([...st.sessions, st.active].filter(s => s?.sets.length).map(s => ymd(s.start)));
const fedDays = st => Object.values(st.food).filter(f => f.goal && intake(f.items).p >= f.goal).length;
export const power = st => Object.values(st.steps).reduce((a, n) => a + n, 0) + trained(st).size * SEED.train + fedDays(st) * SEED.food;
export function pots(st) {
  const all = Object.entries(st.pots), days = [...trained(st)].filter(d => d >= SOWN).length, walks = Object.entries(st.steps).filter(([d, n]) => d >= SOWN && n >= SEED.walk).length, p = power(st), rare = all.filter(([, x]) => x.r).length;
  const list = all.filter(([, x]) => !x.out).map(([no, x]) => { const part = Math.min(1, Math.max(0, (p - x.base) / SEED.grow)); return { no, ...x, part, left: Math.max(0, Math.ceil(SEED.grow - (p - x.base))), ripe: part >= 1 }; }).sort((a, b) => a.no - b.no);
  return { list, room: SEED.room.filter(n => Object.keys(st.met).length >= n).length + 2, seeds: Math.max(0, SEED.first + days + walks - (all.length - rare)), rainbow: Math.max(0, drawn(st).seed - rare), days, walks };
}
// 種下去就決定裡面是誰，拔的時候才看得到。沒見過的比較容易出現；彩虹種子一定是沒見過的，優先開只有它開得出來的
export function plant(st, crew, r, rnd = Math.random) {
  const now = pots(st), busy = new Set(now.list.map(x => x.id)); if (now.list.length >= now.room || (r ? now.rainbow : now.seeds) < 1) return '';
  const free = crew.all.filter(c => !busy.has(c.id) && (c.rare !== 2 || c.met)), rare = free.filter(c => c.rare === 1 && !c.met), news = free.filter(c => !c.met && !c.rare), can = free.filter(c => c.can || c.met);
  const from = r ? (rare.length ? rare : news.length ? news : free) : can.flatMap(c => (c.met ? [c] : [c, c, c, c, c])), id = (from.length ? from : news.slice(0, 5))[Math.floor(rnd() * (from.length || 5))].id;
  st.pots[Math.max(0, ...Object.keys(st.pots)) + 1] = { id, base: power(st), at: ymd(), ...(r && { r: 1 }) }; return id;
}
// 拔起來。第二次遇到同一種，友情多一顆心
export function pull(st, no, day = ymd()) { const x = st.pots[no]; if (!x || x.out) return null; const again = !!st.met[x.id]; st.pots[no] = { id: x.id, out: day, ...(x.r && { r: 1 }) }; st.met[x.id] ||= day; return { id: x.id, again }; }
// can：條件到了，種子可能開出牠。hearts：認識之後一起走的路，每 40,000 步一顆，又遇到一次也多一顆，最多四顆
export function squad(st, f) {
  const food = [...new Set(Object.values(st.food).flatMap(x => x.items.map(i => i.name)))], more = {}; for (const x of Object.values(st.pots)) if (x.out) more[x.id] = (more[x.id] || 0) + 1;
  const walk = Object.entries(st.steps), all = Object.values(CREW).map(c => { const met = st.met[c.id]; return { ...c, met, can: !met && !!c.test({ food, f }), hearts: met ? Math.min(4, Math.max(0, (more[c.id] || 1) - 1) + Math.floor(walk.reduce((a, [d, n]) => a + (d >= met ? n : 0), 0) / SEED.heart)) : 0 }; }), p = pots(st);
  return { all, crew: all.filter(c => c.met).sort((a, b) => a.met.localeCompare(b.met)), pots: p, ripe: p.list.filter(x => x.ripe), gold: new Set(all.filter(c => c.hearts > 3).map(c => c.id)) };
}

// ---------- 日記 ----------
export const MOODS = ['', '很糟', '有點悶', '普通', '不錯', '超開心'];

// ---------- 今天還剩多少：熱量和蛋白質像預算一樣扣 ----------
// 蛋白質是要吃到，熱量是不要超過：所以蛋白質越少越提醒，熱量越接近 0 越提醒
export function remain(st, now = Date.now()) {
  const day = ymd(now), e = intake(st.food[day]?.items || []), m = macros(st), p = m?.p || proteinGoal(st), h = new Date(now).getHours();
  const kcal = m && { goal: m.k, ate: e.k, left: m.k - e.k, part: Math.min(1, e.k / m.k), fair: fair(e.k, m.k), tone: e.k > m.k * 1.05 ? 'over' : e.k > m.k * .85 ? 'near' : 'ok' };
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
  if (boss) city.push(boss.left ? [`${boss.name}還在廣場`, `牠說：「${boss.say}」剩 ${Math.ceil(boss.left / boss.hp * 100)}% 的血。`, 'boss'] : [`${boss.name}已經倒了`, '這週的都打完了，下週一會有新的來。', 'boss']);
  if (r.crew.ripe.length) city.push([`花盆裡有 ${r.crew.ripe.length} 株長好了`, '葉子一直在抖，好像有人在底下。到散步頁把牠拔起來。', 'crew']);
  if (r.run > 1) city.push([`連續第 ${r.run} 週有練`, r.leave ? `手上還有 ${r.leave} 張請假卡，可以安心休息。` : '再穩穩走下去就好。', 'feat']);
  const [t3, x3, a3] = pick(city.length ? city : [['今天沒有大事', '沒有大事就是好事。', 'feat']], day, 3); out.push({ tag: '鎮上', title: t3, text: x3, art: a3 });
  return out;
}
