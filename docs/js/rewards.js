// 獎勵：金幣、鑽石、成就、地標。全部從紀錄算出來，存檔只記買了什麼、穿了什麼，所以不用資料庫，也不會對不起來
import { boss, CHAIN, lands, monday, proteinGoal, quests, strength, town, volume as moved, weekly, weightAt, ymd } from './core.js';
import { EX } from './data.js';
import { BLOCKS, canSit, HERE, homes } from './campus.js';
import { DOGS } from './cast.js';
import { GOODS } from './goods.js';
import { garden, squad } from './life.js';
import { drawn, EVENTS, mine, spent } from './prize.js';
import { litOf, SIGNS } from './signs.js';
import { TITLES } from './titles.js';
import { breed, ITEMS, outfit } from './wear.js';

// 一天最多算 20 組，免得為了金幣硬練。step、link：連打的魔王每打掉三分之一、打倒一隻（phase、boss 是以前一週一隻的時候）；steps：每 1,000 步，一天最多算 10,000 步
export const WAGE = { start: 200, set: 2, cap: 20, day: 20, protein: 20, quest: 30, phase: 20, boss: 80, step: 10, link: 30, team: 100, steps: 1, diary: 5, visit: 10, pair: 60 };
export const BONUS = { boss: 1, team: 2 };   // 每贏一次給幾顆鑽石

// 地標：名稱、在哪裡、介紹、果果說的話。放在哪一格由 campus.js 照方位排
export const MARKS = {
  lulin: ['鹿林天文台', '玉山國家公園', '中大設在鹿林前山的天文台，海拔 2,862 公尺，全台灣最高。天文學家在這裡熬夜找小行星，其中好幾顆取了台灣的名字。', '在這裡練引體向上，空氣比較薄，藉口比較多。'],
  cone: ['松果大禮堂', '中央大學', '外型就是一顆大松果，一片一片往上疊，裡面坐得下 1,500 人。', '我第一次看到的時候，差點啃下去。'],
  dish: ['太遙中心天線', '中央大學', '太空及遙測研究中心的碟型天線，直徑 13 公尺。衛星飛過台灣上空，它就轉過去接資料。', '它每天舉著 13 公尺的大鍋，肩膀一定很強。'],
  library: ['總圖書館', '中央大學', '期中期末位子最難找的地方。平常反而很空，下午的陽光很漂亮。', '書很重，拿三本就是農夫走路。'],
  banyan: ['國泰樹', '中央大學', '中大人都知道的那棵大樹。約在樹下，沒有人會迷路。', '樹蔭下拉筋，十分鐘不知不覺就過了。'],
  lake: ['中大湖', '中央大學', '環湖步道旁邊種了柳樹，春天湖邊有櫻花。繞著走，一圈一圈步數就累積起來了。', '湖裡的鴨子有氧都做得比我好。'],
  gate: ['中大路牌樓', '中央大學', '春夏之交，整條中大路的木棉花都會開，橘紅色的花整朵掉下來，走路要抬頭。', '從這裡走到重訓室，剛好暖身完。'],
  taipei101: ['台北 101', '台北', '508 公尺高，2004 年完工時是全世界最高的大樓。裡面掛著一顆 660 公噸的大金球，風大的時候幫大樓穩住。', '660 公噸。我們先從 20 公斤開始。'],
  jiufen: ['九份老街', '新北', '沿著山坡蓋的老街，以前靠金礦熱鬧起來，礦停了以後剩下紅燈籠、茶樓和很多很多樓梯。', '那個樓梯。上去是有氧，下來是離心。'],
  lanyang: ['蘭陽博物館', '宜蘭', '斜斜插在地上的樣子，是學旁邊北關海岸的單面山：一邊陡、一邊緩。', '看久了會想把它扶正。這也是一種硬舉。'],
  taroko: ['太魯閣牌樓', '花蓮', '中橫公路東邊的起點，後面就是立霧溪切出來的大理石峽谷。', '水切石頭切了幾百萬年。我只要一週來兩次。'],
  sanxian: ['三仙台', '台東', '八個拱的跨海步橋，像一條龍浮在海上。走過去就是小島，台灣本島最早看到日出的地方之一。', '八個拱，走過去八次深蹲。'],
  eluanbi: ['鵝鑾鼻燈塔', '屏東', '1883 年完工，在台灣本島最南端。以前怕被攻擊，牆上還留著射擊用的小孔。', '它站了一百多年，核心非常穩。'],
  tiger: ['龍虎塔', '高雄', '在左營蓮池潭。照習俗要從龍口進、虎口出，把壞運留在裡面。', '我從兩個口都進去過。還是要練。'],
  chihkan: ['赤崁樓', '台南', '前身是荷蘭人在 1653 年蓋的普羅民遮城，後來一層一層改成現在的樣子。前面九隻石頭做的贔屭背著大石碑。', '九隻背著石碑，兩百多年沒放下。這叫肌耐力。'],
  alishan: ['阿里山小火車', '嘉義', '登山鐵路從平地一路爬到兩千多公尺，穿過檜木林，旁邊是上千年的神木。', '它爬坡也是慢慢來，一樣會到。'],
  sunmoon: ['慈恩塔', '南投', '在日月潭。塔高 46 公尺，蓋在海拔 954 公尺的山上，塔頂剛好是 1,000 公尺。', '整數就是舒服。像 100 公斤那種舒服。'],
  gaomei: ['高美濕地', '台中', '木棧道、風車和夕陽，退潮時地面像一面鏡子，天空有兩個。', '水面上那隻松鼠，手臂跟我一樣粗。'],
  longteng: ['龍騰斷橋', '苗栗', '1935 年大地震震斷的鐵道橋，紅磚橋墩留到現在，沒有拆也沒有修。', '斷掉的地方也可以很好看。受傷了就先休息。'],
  hsinchu: ['新竹東門城', '新竹', '正式名字叫迎曦門，是竹塹城唯一留下來的城門。現在在圓環中間，車子都繞著它跑。', '站在風城的正中間，頭毛完全沒救。'],
  penghu: ['雙心石滬', '澎湖', '在七美。用石頭一塊一塊疊成的捕魚陷阱，退潮時魚就游不出去。', '搬石頭疊成愛心。這是最浪漫的背部訓練。'],
  kinmen: ['風獅爺', '金門', '站在村子口的石獅子，替大家擋風避邪，很多還披著紅披風。', '披風、站姿、眼神。舉重隊需要牠。'],
  creek: ['百花川', '中央大學', '橫貫校園的水道，連到石門大圳。旁邊的文學步道刻了十位校友作家的作品。', '邊走邊念，念完一篇，心跳也降下來了。'],
  snack: ['宵夜街', '中央大學', '學校旁邊的小吃街，晚上最熱鬧。練完來補蛋白質，記得先看有沒有肉。', '老闆，雞排不要裹粉。老闆說那不叫雞排。'],
  queen: ['女王頭', '新北', '野柳的蕈狀岩。海風和海水一直磨，脖子一年比一年細，所以大家搶著看。', '頸部也要練。看看她。'],
  fort: ['紅毛城', '新北', '在淡水。1644 年荷蘭人蓋的，後來租給英國當領事館。紅磚牆又厚又方，像一座碉堡。', '這牆比我的胸厚很多。再給我一個月。'],
  lantern: ['平溪天燈', '新北', '元宵節放天燈祈福，老街中間就是鐵軌，火車來了大家一起讓開。', '我寫的願望是引體向上十下。它飛走了。'],
  turtle: ['龜山島', '宜蘭', '宜蘭外海的火山島，遠看像一隻浮在海上的烏龜，海底還在冒溫泉。', '慢慢游，也游到太平洋了。'],
  balloon: ['鹿野熱氣球', '台東', '鹿野高台每年夏天的熱氣球嘉年華，從 2011 年開始，天還沒亮就要去等。', '原來變輕就會飛。我選擇變重。'],
  tropic: ['北回歸線標', '嘉義', '夏至的正中午，太陽剛好在頭頂，影子會躲到腳底下。1908 年就立了第一座。', '這裡拍照沒有影子，看起來體脂比較低。'],
  salt: ['七股鹽山', '台南', '大約六層樓高的鹽堆。這裡曾經是台灣最大的鹽場，2002 年停止曬鹽。', '我以為是乳清蛋白。嚐了一口。不是。'],
  truss: ['西螺大橋', '雲林', '1953 年通車，全長 1,939 公尺，橫跨濁水溪。紅色的鋼架一格一格排過去。', '它撐著車子七十年，背一直是直的。'],
  round: ['扇形車庫', '彰化', '1922 年啟用，全台灣只剩這一座。中間的轉盤會把火車頭轉進車庫。', '幾十噸的火車頭，一個人就能轉。要會找支點。'],
  chinbe: ['芹壁村', '馬祖', '沿著山坡蓋的石頭屋，屋瓦用石塊壓著，才不會被海風吹走。', '石頭房子要一塊一塊搬。這個村子的人背都很厚。'],
  jade: ['玉山主峰', '南投', '海拔 3,952 公尺，台灣最高的地方。最後一段要拉著鐵鍊往上爬。', '走到這裡的每一步，都是從樓下便利商店開始的。'],
  clouds: ['太平雲梯', '嘉義', '掛在海拔大約 1,000 公尺的吊橋，長 281 公尺，2017 年開放。有雲的日子像走在天上。', '往下看的時候，腿自己做了等長收縮。'],
  taiji: ['太極銅雕', '中央大學', '雕刻家朱銘的作品，放在中大的太極銅雕草坪。用很少的線條，刻出整個人的重心。', '重心放低、慢慢吐氣。這不就是深蹲嗎。'],
  opera: ['台中歌劇院', '台中', '建築師伊東豊雄設計，2016 年開館。58 面彎彎的牆接在一起，整棟找不到一根樑柱。', '沒有柱子也站得住，全靠核心。'],
  tears: ['藍眼淚', '馬祖', '一種叫夜光藻的小生物，被海浪碰到就會發出藍光。四到六月最容易看到。', '被打擾就會發光。我被打擾只會休息過久。'],
  canoe: ['拼板舟', '台東', '蘭嶼達悟人的船，用一塊一塊木板拼起來，十人座的大船要 27 塊。做船沒有設計圖，全靠手和經驗。船是他們很重視的東西，去玩的時候別隨便碰、別坐上去。', '十個人一起划，划到同一個節拍才會前進。'],
  friend: ['友好之櫻', '中央大學', '中大湖畔的河津櫻，是中大和日本的中央大學結為姊妹校的時候種的。顏色比一般的櫻花深，開得也早。', '兩所學校名字一樣。約好一起練的朋友，也可以這樣。'],
  oldli: ['中正圖書館', '中央大學', '大家叫它「舊圖」。綠白相間的房子由校友陳其寬設計，照著井田和棋盤的格子排，中間有一座天井花園。', '一格一格填滿。跟我的訓練紀錄一樣。'],
  song: ['聽松台', '中央大學', '正門旁邊的觀景平台，四周都是松樹，風一來就聽得到松濤。', '閉上眼睛聽風，九十秒剛剛好。下一組。'],
  color: ['正濱漁港彩色屋', '基隆', '日治時期就有的老漁港。2017 年開始幫港邊十幾棟老房子換上新的顏色，從此大家都來這裡拍照。', '每一棟都不同顏色，像槓片。'],
  daxi: ['大溪橋', '桃園', '跨過大漢溪的行人橋，長 330 公尺，兩頭蓋得像一座小城堡，晚上會亮燈。', '走過去買豆乾，走回來。蛋白質和步數都有了。'],
  gondo: ['貓空纜車', '台北', '2007 年開始營運，從動物園一路坐到山上的茶園。有些車廂的地板是透明的。', '我選了透明地板那台。我沒有往下看。我閉著眼睛數到一百。'],
  danji: ['淡江大橋', '新北', '2026 年 5 月通車，連接淡水和八里。只用一座橋塔撐住 450 公尺的主跨，是全世界最長的單塔不對稱斜張橋。', '單邊撐全部。這就是單腳硬舉。'],
  shifen: ['十分瀑布', '新北', '台灣最大的簾幕式瀑布，水像一片窗簾往下掉。天氣好的時候，水氣裡會有彩虹。', '流了幾千年，中間沒有休息過。這才叫有氧。'],
  hstat: ['新竹車站', '新竹', '1913 年蓋好的，是台灣還在使用的車站裡最老的一座。尖尖的屋頂和鐘塔，現在還在準時報時間。', '一百多年來每天都在同一個地方。這就是規律訓練。'],
  sheng: ['勝興車站', '苗栗', '木造的小車站，在海拔 402.326 公尺，以前是縱貫鐵路的最高點。1998 年最後一班火車開走以後，留給大家慢慢走。', '火車爬上來都要喘。我爬上來也要喘。沒有誰比較差。'],
  pavil: ['湖心亭', '台中', '在台中公園的湖中間，兩個尖屋頂連在一起。1908 年為了慶祝縱貫鐵路全線通車蓋的。', '兩個屋頂靠在一起，誰也不會倒。找個練伴吧。'],
  fangy: ['芳苑燈塔', '彰化', '1983 年蓋的，塔高 37.4 公尺，是台灣本島最高的燈塔。退潮的時候，旁邊的潮間帶有海牛拉車去採蚵。', '牛走一步，蚵就近一步。牠從來不看手機。'],
  heel: ['高跟鞋教堂', '嘉義', '高 17.76 公尺，用 320 多片藍色玻璃拼起來的高跟鞋，2016 年拿到金氏世界紀錄。設計的由來，是紀念當年因為烏腳病截肢、穿不了高跟鞋的女孩。', '有腿可以練，是一件很幸運的事。'],
  anping: ['安平樹屋', '台南', '以前是洋行的倉庫。沒有人用以後，榕樹的根從牆壁爬到屋頂，房子和樹慢慢長成了同一個東西。', '一天長一點點，最後可以吃掉一棟房子。肌肉也是。'],
  weiwu: ['衛武營', '高雄', '以前是營區，2018 年變成國家級的表演場館。像波浪一樣的大屋頂，靈感來自園區裡枝葉連在一起的老榕樹。', '五個廳蓋在同一片屋頂下。五分化也可以是一家人。'],
  vase: ['花瓶岩', '屏東', '在小琉球的海邊。海水把礁岩的底部磨得細細的，上面大大的一塊還長著植物，像一只插了花的花瓶。', '肩寬、腰細、頭上長草。身材很好。'],
  cliff: ['清水斷崖', '花蓮', '山從太平洋裡直接站起來，懸崖沿著海岸連了二十公里左右。海水從岸邊到外海，會變好幾種藍。', '從海平面直接站起來，中間沒有休息。這是硬舉。'],
  duol: ['多良車站', '台東', '1992 年啟用、2006 年停用，火車不停了，人反而變多了。站在月台上，太平洋就在鐵軌旁邊。', '火車不停，我停。組間休息看海。'],
  pengb: ['澎湖跨海大橋', '澎湖', '連接白沙和西嶼，全長 2,494 公尺，兩頭有半圓形的大拱門。1970 年剛蓋好的時候，是遠東最長的跨海大橋。', '兩千多公尺，風都從旁邊來。核心要收緊。'],
  dongy: ['東引燈塔', '馬祖', '1904 年蓋的，白色的塔站在懸崖上，是國境最北邊的燈塔。因為像一間小洋房，當地人叫它「東引別墅」。', '住在最北邊，每天晚上都準時上班。我沒有理由不去練。'],
};
// 一個區域的地標全部解鎖，再多給一次鑽石
export const REGIONS = { 中大: [['中央大學', '玉山國家公園'], 10], 北部: [['基隆', '台北', '新北', '桃園', '新竹', '宜蘭'], 10], 中部: [['苗栗', '台中', '彰化', '南投', '雲林'], 8], 南部: [['嘉義', '台南', '高雄', '屏東'], 8], 東部: [['花蓮', '台東'], 6], 離島: [['澎湖', '金門', '馬祖'], 6] };
export const inRegion = r => Object.keys(MARKS).filter(id => REGIONS[r][0].includes(MARKS[id][1]));
// ---------- 地標和大型建築放在哪 ----------
const HOMES = homes(Object.entries(MARKS).map(([id, m]) => [id, m[1]]));
// 每一座現在在哪個街廓。拖過的記在 town.spot，其他照 MARKS 原本的位置；都沒有的放到最近的空位
export function sites(st) {
  const { spot } = st.town, used = new Set(), out = {}, all = [...Object.keys(MARKS), ...lands(st)], put = (id, s) => { if (!s || out[id] || used.has(s) || !canSit(...s.split(',').map(Number))) return; used.add(s); out[id] = s; };
  for (const id of all) put(id, spot[id]); for (const id in MARKS) put(id, HOMES[id].join()); for (const id of all) put(id, BLOCKS.map(b => b.join()).find(s => !used.has(s)));
  return Object.fromEntries(Object.entries(out).map(([id, s]) => [id, s.split(',').map(Number)]));
}
// 搬到 to（'i,j'）。那裡已經有別座，就兩座交換
export function moveSite(st, id, to) { const at = sites(st), from = at[id]?.join(), other = Object.keys(at).find(k => at[k].join() === to); if (!from || from === to || !canSit(...to.split(',').map(Number))) return; st.town.spot[id] = to; if (other) st.town.spot[other] = from; }
// 新的大型建築放到離重訓室最近的空位，先佔還沒解鎖的地標的位子；中大的地標都有固定的地方，留給它們
export function seat(st, id) { const at = sites(st), r = rewards(st), open = new Set([...r.marks, ...r.soon.map(x => x[0]), ...lands(st)].filter(x => x !== id)), kept = new Set(Object.values(HERE).map(String)), to = BLOCKS.find(b => !kept.has(b.join()) && !Object.keys(at).some(k => at[k].join() === b.join() && open.has(k))); if (to) moveSite(st, id, to.join()); }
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
  // 走路、日記、小隊換來的地標
  ['jade', '一步一步上玉山', '累積走 100,000 步', '步', [1e5], [6], f => f.steps],
  ['clouds', '走在雲上', '有一天走滿 12,000 步', '步', [12000], [5], f => f.far],
  ['taiji', '動靜之間', '寫滿 10 天日記', '天', [10], [5], f => f.diary],
  ['opera', '大合唱', '小隊有 12 隻', '隻', [12], [5], f => f.crew],
  ['tears', '夜裡會發光', '晚上七點以後練，累積 25 天', '天', [25], [6], f => f.night],
  ['canoe', '划同一條船', '跟隊友一起打贏魔王 3 次', '次', [3], [6], f => f.team],
  // 第三批
  ['friend', '有朋自遠方來', '參觀朋友的小鎮，累積 3 天', '天', [3], [4], f => f.visits],
  ['oldli', '書和鐵都要讀', '考試週也有練，累積 3 週', '週', [3], [7], f => f.exam],
  ['song', '早起聽松', '早上十點以前練，累積 15 天', '天', [15], [6], f => f.early],
  ['color', '每一種顏色都試過', '用過 12 種不同的器材', '種', [12], [5], f => f.equip.size],
  ['daxi', '一步一步過橋', '連續 8 週都有練', '週', [8], [7], f => f.streak],
  ['gondo', '慢慢上山', '累積走 250,000 步', '步', [25e4], [6], f => f.steps],
  ['danji', '一塔撐全橋', '背累積練 250 組', '組', [250], [8], f => f.part.back],
  ['shifen', '流不停', '有氧累積 600 分鐘', '分鐘', [600], [7], f => f.cardio],
  ['hstat', '準時進站', '累積練 150 天', '天', [150], [9], f => f.days],
  ['sheng', '爬到最高點', '刷新個人紀錄 40 次', '次', [40], [7], f => f.pr],
  ['pavil', '輕輕鬆鬆', '一次訓練只做徒手動作，累積 4 次', '次', [4], [5], f => f.bare],
  ['fangy', '海邊的光', '晚上七點以後練，累積 50 天', '天', [50], [8], f => f.night],
  ['heel', '站得穩', '腿累積練 250 組', '組', [250], [8], f => f.part.legs],
  ['anping', '房子長出樹', '蛋白質吃夠 90 天', '天', [90], [9], f => f.trees],
  ['weiwu', '滿座', '小隊有 30 隻', '隻', [30], [8], f => f.crew],
  ['vase', '腰要細', '核心累積練 250 組', '組', [250], [8], f => f.part.core],
  ['cliff', '從海裡站起來', '總共舉起 800,000 公斤', '公斤', [8e5], [10], f => f.volume],
  ['duol', '看過四季的海', '春、夏、秋、冬都練過', '季', [4], [7], f => f.season.filter(Boolean).length],
  ['pengb', '跨過整片海', '跟大家打贏世界魔王 3 個階段', '階段', [3], [8], f => f.world],
  ['dongy', '守住最北邊', '打贏魔王 30 隻', '隻', [30], [8], f => f.boss],
  ['streak', '不斷線', '連續好幾週都有練', '週', [4, 12, 24], [3, 6, 10], f => f.streak],
  ['boss', '魔王剋星', '打贏魔王', '隻', [1, 5, 15, 50, 150], [2, 5, 10, 15, 25], f => f.boss],
  ['pr', '刷新紀錄', '同一個動作比以前的最好成績更強', '次', [5, 25, 80], [2, 5, 10], f => f.pr],
  ['quiet', '離峰達人', '重訓室很空的時候入場', '次', [5, 20], [2, 5], f => f.quiet],
  ['build', '越蓋越高', '合成出 Lv.4、Lv.5、Lv.6 的房子', '級', [4, 5, 6], [3, 8, 12], f => f.top],
  ['food', '有吃有記', '記下當天吃了什麼', '天', [7, 30, 100], [2, 4, 8], f => f.food],
  ['body', '固定量一下', '登錄 InBody', '次', [2, 6], [2, 4], f => f.inbody],
  ['team', '並肩作戰', '跟隊友一起打贏魔王', '次', [1, 5], [3, 8], f => f.team],
  ['taste', '什麼都試試', '做過幾種不同的動作', '種', [10, 20, 50], [2, 3, 8], f => f.kinds],
  ['steps', '走走停停', '累積走多少步', '步', [3e4, 3e5, 1e6], [2, 5, 12], f => f.steps],
  ['tenk', '日行萬步', '一天走滿 10,000 步', '天', [3, 20, 60], [2, 5, 10], f => f.tenk],
  ['bloomy', '花開滿路', '在路邊種花', '朵', [30, 300, 1000], [2, 5, 10], f => f.flowers],
  ['crew', '小隊集合', '從花盆裡拔出松鼠', '隻', [5, 20, 35, 60, 90], [2, 6, 12, 15, 25], f => f.crew],
  ['diary', '今天過得怎樣', '寫日記', '天', [3, 30, 100], [1, 4, 10], f => f.diary],
  ['foe', '魔王圖鑑', '打贏過幾種不同的魔王', '種', [3, 8, 12, 24], [3, 6, 12, 20], f => f.foes.size],
  ['eat', '食物學家', '記過多少種不同的食物', '種', [15, 60, 150], [2, 4, 8], f => f.menu],
  ['hexa', '六角形的一週', '一週內六個部位都練到', '週', [1, 5, 15], [2, 5, 10], f => f.hex],
  ['world', '一起打贏', '跟大家打贏世界魔王', '階段', [1, 6, 20], [4, 10, 20], f => f.world],
  ['closet', '衣櫃滿滿', '擁有幾件服裝、姿勢和毛色', '件', [5, 20, 50], [2, 5, 10], f => f.closet],
  ['mayor', '鎮長的品味', '買過或抽到的裝飾和大型建築', '座', [1, 5, 12], [3, 6, 12], f => f.goods],
  ['zodiac', '黃道巡禮', '集滿幾個星座的神祕賞', '個', [1, 3, 6, 12], [10, 25, 60, 200], f => f.signs],
  ['plank', '地板很安靜', '棒式一口氣撐 120 秒', '秒', [120], [4], f => f.hold, '兩分鐘，一動也不動'],
  ['xmas', '聖誕老人也練腿', '12 月 24 日或 25 日練一次', '次', [1], [4], f => f.xmas, '那天路上有很多人戴紅帽子'],
  ['nye', '今年最後一組', '12 月 31 日練一次', '次', [1], [4], f => f.nye, '倒數之前'],
  ['tropic', '正中午', '中午 12 點到 1 點練一次', '次', [1], [4], f => f.noon, '太陽在頭頂的時候'],
  ['lantern', '新年第一練', '1 月 1 日到 7 日練一次', '次', [1], [4], f => f.newyear, '新的一年，許個願'],
  ['back', '回來就好', '停了三週以上，又回來練', '次', [1], [5], f => f.back, '隔很久也沒關係'],
  ['friday', '跟槓片約會', '星期五晚上七點以後練', '次', [1], [3], f => f.friday, '別人在約會的時候'],
  // 四隻狗：也可以用鑽石請牠來
  ['bone', '啃乾淨了', '吃過 5 次雞腿、排骨這種帶骨頭的', '次', [5], [3], f => f.bones, '牠在等你盤子裡剩下的那根'],
  ['sis', '天黑也不怕重', '晚上七點以後，一次搬滿 5,000 公斤', '次', [1], [3], f => f.heavy, '天黑以後，有一圈光在等力氣大的人'],
  ['egg', '慢慢吃', '蛋白質連續 7 天都吃夠', '天', [7], [3], f => f.fed, '慢慢吃，每天都要吃夠'],
  ['wood', '兩手空空', '一次訓練只做徒手動作，至少 6 組', '次', [1], [3], f => f.bare, '不用任何器材也練得起來'],
  ['capy', '泡到皮皮', '沒有練的日子也寫日記，累積 7 天', '天', [7], [3], f => f.lazy, '不練的那天，也記得寫一句話'],
  ['wolf', '夜裡的長嚎', '晚上九點以後練，累積 5 天', '天', [5], [3], f => f.late, '很晚了還有人在練，遠遠傳來一聲長嚎'],
  ['clou', '腳步很輕', '一週裡有 4 天蛋白質吃夠，又走滿 6,000 步', '週', [1], [3], f => f.airy, '走得多、又吃得剛剛好的那一週，牠會飄過來'],
  ['fivehundred', '剛好五百', '一組的重量乘次數，剛好等於 500', '組', [1], [3], f => f.exact, '50 乘 10 是多少'],
];

// 把整份紀錄數一遍
export function tally(st, now = Date.now()) {
  const list = [...st.sessions, st.active].filter(s => s?.sets.length).sort((a, b) => a.start - b.start), goal = proteinGoal(st), sets = {}, part = {}, best = {}, weeks = [];
  let volume = 0, cardio = 0, pr = 0, streak = 0, run = 0, leave = 0, quest = 0, full = 0, won = 0, exam = 0, minutes = 0, noon = 0, newyear = 0, back = 0, friday = 0, exact = 0, heavy = 0, bare = 0, fed = 0, row = 0, hold = 0, xmas = 0, nye = 0; const season = [0, 0, 0, 0], equip = new Set(), foes = new Set(), kinds = new Set(), early = new Set(), night = new Set(), late = new Set();
  for (const s of list) {
    const top = {}, wk = monday(s.start), bw = weightAt(st, s.start), kg = moved(st, s); volume += kg; if (s.sets.length > 5 && s.sets.every(x => !x.kg && ['bw', 'sec'].includes(EX[x.ex]?.load))) bare++; sets[ymd(s.start)] = (sets[ymd(s.start)] || 0) + s.sets.length; if (weeks.at(-1) !== wk) weeks.push(wk);
    // 幾點練的只看當場記的；事後補記的沒有時間
    const d = new Date(s.start), h = d.getHours(), day = ymd(s.start), old = list[list.indexOf(s) - 1]; if (s.end) minutes += Math.min(240, (s.end - s.start) / 6e4); if (s.end || s === st.active) { if (h >= 5 && h < 10) early.add(day); if (h >= 21) late.add(day); if (h >= 19) { night.add(day); if (kg >= 5e3) heavy++; if (d.getDay() === 5) friday++; } if (h === 12) noon++; } if (!d.getMonth() && d.getDate() < 8) newyear++; season[Math.floor((d.getMonth() + 1) % 12 / 3)]++; if (d.getMonth() === 11) { if ([24, 25].includes(d.getDate())) xmas++; if (d.getDate() === 31) nye++; } if (old && s.start - old.start > 21 * 864e5) back++;
    for (const x of s.sets) { const e = EX[x.ex]; if (!e) continue; kinds.add(x.ex); equip.add(e.equip); if (e.load === 'sec') hold = Math.max(hold, x.reps); if (x.kg && x.kg * x.reps === 500) exact++; part[e.main] = (part[e.main] || 0) + 1; if (e.load === 'min') cardio += x.reps; top[x.ex] = Math.max(top[x.ex] || 0, strength(x, bw)); }
    for (const id in top) { if (best[id] && top[id] > best[id] * 1.001) pr++; best[id] = Math.max(best[id] || 0, top[id]); }   // 第一次做的不算，一次訓練每個動作最多算一次
  }
  // 連續幾週：每連續 4 週送一張請假卡，最多存 2 張；哪週沒練就自動用掉一張，不會從頭算。這週還沒過完，不算缺席
  const came = new Set(weeks); if (weeks.length) for (let w = weeks[0]; w <= monday(now); w = monday(w + 7.5 * 864e5)) { if (came.has(w)) { run++; streak = Math.max(streak, run); if (run % 4 === 0) leave = Math.min(2, leave + 1); } else if (w !== monday(now)) { if (leave) leave--; else run = 0; } }
  for (const w of weeks) if (st.easy[w]) exam++;
  const get = weekly(st), first = Math.min(monday(now), weeks[0] ?? Infinity, ...Object.keys({ ...st.food, ...st.steps }).map(d => monday(d + 'T12:00'))); let hex = 0, chain = 0;
  for (let w = first; w <= now; w = monday(w + 7.5 * 864e5)) { const q = quests(st, w, get).filter(x => x.done).length; quest += q; if (q === 3) full++; const k = get(w).sets, [step, kill] = w < CHAIN ? [WAGE.phase, WAGE.boss] : [WAGE.step, WAGE.link]; for (const b of boss(st, w, get).list) { chain += Math.min(2, b.stage) * step; if (!b.left) { won++; chain += kill; foes.add(b.id); } } if (['chest', 'back', 'legs', 'shoulder', 'arms', 'core'].every(m => k[m])) hex++; }
  const homes = town(st), trees = homes.filter(b => b.part === 'tree').reduce((n, b) => n + b.from.length, 0), team = Object.keys(st.wins).length;
  const ate = homes.filter(b => b.part === 'tree').flatMap(b => b.from.map(x => +new Date(x[0] + 'T12:00'))).sort((a, b) => a - b); ate.forEach((d, i) => { row = i && Math.round((d - ate[i - 1]) / 864e5) === 1 ? row + 1 : 1; fed = Math.max(fed, row); });   // 連續幾天蛋白質吃夠
  const bones = Object.values(st.food).flatMap(f => f.items).filter(i => /排骨|雞腿|棒腿|雞翅|小排|肋排|豬腳|帶骨/.test(i.name) && !/去骨|無骨/.test(i.name)).length;
  const coin = WAGE.start + Object.keys(st.visits).length * WAGE.visit + Object.keys(st.paired).length * WAGE.pair + Object.values(sets).reduce((n, k) => n + WAGE.day + Math.min(WAGE.cap, k) * WAGE.set, 0) + trees * WAGE.protein + quest * WAGE.quest + chain + team * WAGE.team + Object.values(st.steps).reduce((n, k) => n + Math.min(10, Math.floor(k / 1e3)) * WAGE.steps, 0) + Object.keys(st.diary).length * WAGE.diary;
  const both = {}; for (const b of homes) if (b.part === 'tree') for (const [d] of b.from) if (st.steps[d] >= 6e3) { const w = monday(+new Date(d + 'T12:00')); both[w] = (both[w] || 0) + 1; }   // 吃夠又走滿的日子，一週有幾天
  const walk = Object.values(st.steps), had = mine(st), own = [...had], lit = Object.fromEntries(Object.keys(SIGNS).map(id => [id, litOf(id, had).length])), moods = new Set(Object.values(st.diary).map(x => x.mood)), menu = new Set(Object.values(st.food).flatMap(x => x.items.map(i => i.name))).size;
  return { late: late.size, lazy: Object.keys(st.diary).filter(d => !sets[d]).length, airy: Object.values(both).filter(n => n > 3).length, dates: Object.keys(sets), visits: Object.keys(st.visits).length, season, equip, foes, hold, xmas, nye, hex, moods, menu, steps: garden(st).steps, flowers: garden(st).n, far: Math.max(0, ...walk), tenk: walk.filter(n => n >= 1e4).length, diary: Object.keys(st.diary).length, crew: Object.keys(st.met).length, closet: own.filter(id => ITEMS[id] && !['bg', 'stick'].includes(ITEMS[id].slot)).length, opened: Object.keys(st.chest).length, skies: own.filter(id => ITEMS[id]?.slot === 'bg').length, secrets: Object.values(EVENTS).filter(e => !e.star && own.includes(e.rows.at(-1)[2][0])).length, lit, signs: Object.values(lit).filter(n => n > 7).length, goods: own.filter(id => GOODS[id] && GOODS[id].slot !== 'theme').length, days: Object.keys(sets).length, volume: Math.round(volume), cardio, pr, streak, run, leave, part: { chest: 0, back: 0, legs: 0, shoulder: 0, arms: 0, core: 0, ...part }, kinds: kinds.size, hours: Math.floor(minutes / 60), early: early.size, night: night.size, noon, newyear, back, friday, exact, heavy, bare, fed, bones, full, boss: won, exam, trees, team, world: Object.values(st.world).reduce((a, n) => a + n, 0), coin, goal, parts: ['chest', 'back', 'legs', 'shoulder', 'arms', 'core'].filter(m => part[m] >= 20).length, quiet: list.filter(s => s.quiet).length, top: Math.max(0, ...homes.map(b => b.lv)), food: Object.values(st.food).filter(f => f.items.length).length, inbody: st.inbody.length };
}

// 店裡的東西：衣服、姿勢、毛色、狗，加上松鼠鎮的裝飾和大型建築
export const goodsOf = id => ITEMS[id] || GOODS[id];
// 三種來法：買的、抽到的；狗還可以靠牠的隱藏成就
export const owns = (st, id) => !!(goodsOf(id) && (goodsOf(id).free || mine(st).has(id) || (ITEMS[id]?.slot === 'dog' && rewards(st).dogs.includes(id)) || (ITEMS[id]?.feat && rewards(st).gifts.includes(id))));
// 付了多少。st.own 記當時的價錢；舊版只記 1，那時候的價錢是 was
const paid = (st, k) => Object.entries(st.own).reduce((n, [id, v]) => { const i = goodsOf(id); return i && (i.gem ? 'gem' : 'coin') === k ? n + (v > 1 ? v : i.was || i[k]) : n; }, 0);
// 錢包、成就、解鎖的地標，一次算好
export function rewards(st, now) {
  const f = tally(st, now), feat = ([id, name, how, unit, goals, gems, get, hint]) => { const n = get(f), lv = goals.filter(g => n >= g).length; return { id, name, how, unit, goals, gems, n, lv, goal: goals[Math.min(lv, goals.length - 1)], done: lv === goals.length, mark: MARKS[id] && id, dog: DOGS[id] && id, hint }; }, feats = RULES.map(feat), got = new Set(feats.filter(x => x.mark && x.lv).map(x => x.id));
  for (const r in REGIONS) { const ids = inRegion(r); feats.push({ ...feat([`set-${r}`, `${r}收集完成`, `解鎖${r}的 ${ids.length} 個地標`, '個', [ids.length], [REGIONS[r][1]], () => ids.filter(id => got.has(id)).length]), region: r }); }
  // 快蓋好的：進度過半的地標，最近的三座先在地圖上搭鷹架
  const soon = feats.filter(x => x.mark && !x.lv && !x.hint && x.n >= x.goal / 2).sort((a, b) => b.n / b.goal - a.n / a.goal).slice(0, 3).map(x => [x.id, Math.round(x.n / x.goal * 20) / 20]);
  const won = drawn(st), titles = TITLES.map(t => { const n = Math.min(t.goal, t.get(f)); return { ...t, n, got: n >= t.goal }; }), sum = a => a.reduce((x, y) => x + y, 0);
  const gem = sum(feats.map(x => sum(x.gems.slice(0, x.lv)))) + f.boss * BONUS.boss + f.team * BONUS.team + sum(titles.filter(t => t.got).map(t => t.gem)) + won.gem;
  return { f, feats, titles, crew: squad(st, f), coin: Math.max(0, f.coin + won.coin - paid(st, 'coin') - spent(st)), gem: Math.max(0, gem - paid(st, 'gem')), marks: [...got], dogs: feats.filter(x => x.dog && x.lv).map(x => x.id), gifts: Object.values(ITEMS).filter(i => i.feat && feats.find(x => x.id === i.feat[0])?.lv >= i.feat[1]).map(i => i.id), soon, days: f.days, run: f.run, leave: f.leave, next: feats.find(x => x.name.startsWith('環島') && !x.lv) };
}
// 買東西。成功回傳空字串，買不起就回傳還差多少
export function buy(st, id) {
  const i = goodsOf(id), r = rewards(st); if (!i || i.limit || i.feat || owns(st, id)) return '';
  const [k, name] = i.gem ? ['gem', '顆鑽石'] : ['coin', '金幣'], less = i[k] - r[k];
  if (less > 0) return `還差 ${less} ${name}`;
  st.own[id] = i[k]; if (i.slot === 'land') seat(st, id); return '';
}
// 穿上或脫下：v 是「代號.第幾個顏色」。同一件再點一次就脫掉
export function wear(st, who, v) {
  const [id] = v.split('.'), i = ITEMS[id]; if (!i || !owns(st, id)) return;
  st.wear[who][i.slot] = outfit(who, st.wear[who])[i.slot] === v ? '' : v;
  if (i.slot === 'dog') delete st.wear[who].neck;   // 換一隻狗，先戴牠自己的項圈
}
// 換誰代表你：'me' 是果果，其他是夥伴的代號。地圖左上角、好友看到的、排行榜、貼圖、動畫的主角都是牠；背景跟著你，不用換
export const facing = st => (st.lead ? breed(st.wear.pet) : 'me');
export function face(st, id) { if (id !== 'me' && !owns(st, id)) return; st.lead = id === 'me' ? '' : 'pet'; if (id !== 'me' && breed(st.wear.pet) !== id) wear(st, 'pet', `${id}.0`); }
// 以前用松果解鎖的裝備，換成一樣的衣服
export const oldGear = cones => Object.fromEntries([[3, 'hat', 'band.0'], [8, 'wrist', 'wraps.0'], [15, 'waist', 'belt.0'], [25, 'back', 'cape.0']].filter(g => cones >= g[0]).map(g => [g[1], g[2]]));
// 這次之後多了什麼：練完的戰報用
export const gained = (a, b) => ({ coin: b.coin - a.coin, gem: b.gem - a.gem, feats: b.feats.filter((x, i) => x.lv > a.feats[i].lv), titles: b.titles.filter((x, i) => x.got && !a.titles[i].got) });
