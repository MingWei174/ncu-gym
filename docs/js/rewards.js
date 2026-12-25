// 獎勵：金幣、鑽石、成就、地標。全部從紀錄算出來，存檔只記買了什麼、穿了什麼，所以不用資料庫，也不會對不起來
import { bodyAt, boss, CHAIN, lands, monday, proteinGoal, quests, strength, town, volume as moved, weekly, weightAt, ymd } from './core.js';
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
export const WAGE = { start: 200, set: 2, cap: 20, day: 20, protein: 20, kcal: 10, quest: 30, phase: 20, boss: 80, step: 10, link: 30, team: 100, steps: 1, diary: 5, visit: 10, pair: 60 };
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
  // 第四批：接在最後面，舊的位置才不會動
  zhixi: ['志希館前的小木屋', '中央大學', '管理學院的辦公室在志希館。館前面的露天廣場有一間賣鬆餅的小木屋，路過很難假裝沒聞到。', '聞到鬆餅的味道，雞胸肉在便當盒裡哭了。'],
  kting: ['國鼎圖書資料館', '中央大學', '紀念校友李國鼎先生的館舍。2000 年 10 月設了國鼎分館，收藏他捐給學校的圖書和文物。', '捐書給學校，學校替他留了一棟樓。我捐了三顆松果。'],
  haime: ['海門天險', '基隆', '正式的名字是二沙灣砲台，1840 年鴉片戰爭的時候蓋的，守著基隆港。城門上刻著「海門天險」四個字。', '爬完樓梯，整個港口都在腳下。守城的人小腿一定很壯。'],
  ferri: ['美麗華摩天輪', '台北', '2004 年開始轉，直徑 70 公尺，最高點離地面 100 公尺，轉一圈大約 17 分鐘。', '十七分鐘一圈，夠我練完兩個動作。'],
  redhs: ['西門紅樓', '台北', '1908 年蓋的市場。入口是一座八角形的紅磚樓，後面接著十字形的樓，所以又叫八角樓和十字樓。', '八個角，每一個都站得一樣穩。'],
  north: ['台北北門', '台北', '正式的名字叫承恩門，1884 年跟台北城一起完工，是現在還保留清代樣子的那一座城門。', '旁邊的高架道路都拆了，它還在。基礎打得好就是這樣。'],
  bitan: ['碧潭吊橋', '新北', '1937 年完工，橫跨新店溪，長大約 200 公尺。潭水又深又綠，可以踩天鵝船。', '踩天鵝船一個小時。腿說：這不是來玩的嗎？'],
  lover: ['淡水情人橋', '新北', '在漁人碼頭，2003 年 2 月 14 日情人節啟用。白色的橋像一面船帆，大家都來這裡等夕陽。', '兩個人走過去很浪漫。一個人走過去，也是三百步。'],
  houto: ['猴硐貓村', '新北', '以前是產量很大的煤礦。礦停了以後，留下來的人和很多很多貓住在一起，變成愛貓的人都想去的地方。', '貓叫我放下啞鈴，先摸牠。牠說了算。'],
  shime: ['石門水庫', '桃園', '1964 年完工，大壩高 133 公尺，桃園和附近很多人喝的水都從這裡來。洩洪的時候像一整面瀑布。', '記得喝水。這句話是水庫說的。'],
  lala: ['拉拉山神木', '桃園', '步道旁邊站著二十多棵紅檜巨木，最老的那棵大約兩千多歲。', '兩千多年只做一件事，就是慢慢長。沒有急過。'],
  neiwa: ['內灣車站', '新竹', '內灣線的終點，1951 年通車。以前載木材、煤和水泥，現在載大家來逛老街、吃野薑花粽。', '終點站到了。最後一下也是終點站，然後再一下。'],
  taipi: ['太平山蹦蹦車', '宜蘭', '以前運木材的森林鐵路，現在載大家看山。車子一路蹦蹦蹦地響，所以叫蹦蹦車。', '坐著也一直上下震動。這算有氧嗎？不算。'],
  luodo: ['羅東林場', '宜蘭', '太平山的木材以前都先泡在這裡的貯木池。現在池子長滿水草，水鳥很多，旁邊停著老蒸汽火車頭。', '木頭泡水才不會裂。我泡水只會皺。'],
  gongw: ['功維敘隧道', '苗栗', '1903 年完工的鐵路隧道，北口用紅磚砌得像一座城堡。1998 年火車改道以後，裡面裝了會變色的燈，可以慢慢走過去。', '四百多公尺，走完心跳剛好降下來。'],
  tcsta: ['台中驛', '台中', '1917 年蓋好的紅磚車站，牆上有一條一條白色的飾帶。2016 年火車搬到旁邊的高架新站，老車站留了下來。', '換了新的，舊的也沒有丟。舊鞋子我拿來練腿。'],
  dinos: ['自然科學博物館', '台中', '1986 年開館，是台灣第一座大型的科學博物館。最紅的是會動會吼的暴龍，很多人小時候都被牠嚇過。', '手那麼短，臥推的行程一定很短。天生的臥推選手。'],
  budda: ['八卦山大佛', '彰化', '1961 年完成，加上蓮花座大約 22 公尺高，肚子裡有好幾層樓，可以走進去。', '坐了六十幾年，背一直是直的。這叫核心。'],
  wulin: ['武嶺', '南投', '海拔 3,275 公尺，是台灣公路的最高點。很多人騎腳踏車從埔里一路爬上來，就為了跟這塊石頭合照。', '腿說我們走錯路了。沒有，就是這條。'],
  sheep: ['清境草原', '南投', '海拔 1,700 多公尺的大草原，綿羊整群放出來吃草，還有剪羊毛的表演。', '毛剪掉以後，才看得到肌肉。羊跟我說的。'],
  bambo: ['溪頭大學池', '南投', '溪頭森林裡的小水池，一座拱起來的竹橋跨過池面，早上常常有霧。', '竹子會彎，所以不會斷。今天先伸展。'],
  paper: ['紙教堂', '南投', '原本在日本神戶，1995 年大地震以後，用 58 根紙管蓋起來的教堂。後來整座拆下來搬到埔里，2008 年重新打開門。', '紙捲起來，也撐得住一整片屋頂。'],
  puppe: ['虎尾布袋戲館', '雲林', '房子是 1931 年蓋的虎尾郡役所，後來當過警察局，現在住著滿屋子的布袋戲偶。', '一隻手撐起一個大俠。前臂會痠是正常的。'],
  sunto: ['射日塔', '嘉義', '在嘉義公園裡，高 62 公尺，樣子是一棵裂開的阿里山神木，中間留了一道 40 公尺高的「一線天」。', '太陽太大，就把它射下來。我選擇晚上七點再來。'],
  fenqi: ['奮起湖', '嘉義', '海拔 1,403 公尺的山中小站。這裡沒有湖，只是三面都是山，像一支畚箕。火車中午剛好停在這裡，所以便當最有名。', '火車到站，便當也到站。準時吃飯的人長得最快。'],
  eterl: ['億載金城', '台南', '正式的名字叫二鯤鯓砲台，1874 年開始蓋，是台灣第一座西式砲台，四個角像星星一樣尖出去。', '四個角都守住，中間才安全。深蹲也是這樣站。'],
  hayas: ['林百貨', '台南', '1932 年開幕，台南人叫它「五層樓仔」。裡面有當時很稀奇的電梯，頂樓還有一座小神社。', '有電梯，但是我走樓梯。五樓而已。'],
  mangr: ['四草綠色隧道', '台南', '坐著竹筏穿過紅樹林，兩邊的樹在頭頂上長在一起，水面又倒映一次，變成一條圓圓的綠色隧道。', '頭要低。低頭的時候，順便把肚子收起來。'],
  dolig: ['光之穹頂', '高雄', '在捷運美麗島站的大廳，直徑 30 公尺，用 4,500 片玻璃拼起來的彩色大圓頂。', '躺在地上看最清楚，剛好做幾下臀橋。'],
  moonw: ['田寮月世界', '高雄', '泥岩被雨水沖出一條一條的溝，幾乎長不出草，光禿禿的，像走在月球上。', '月球的重力只有六分之一。這裡沒有。我試過了。'],
  grand: ['大港橋', '高雄', '2020 年啟用，長 110 公尺，是台灣第一座水平旋轉的橋。船要過的時候，整座橋三分鐘就轉開。', '中間穩住，兩邊就跟著轉。這叫旋轉核心。'],
  hengc: ['恆春古城', '屏東', '1875 年開始蓋，1879 年完工。東西南北四座城門都還在，是台灣保存得最完整的古城。', '四個門都在。推、拉、蹲、舉，也是一個都不能少。'],
  haish: ['海生館', '屏東', '2000 年開館，門口的廣場有好幾隻噴水的大鯨魚。館裡有一條海底隧道，魚就從頭頂游過去。', '企鵝一整天都在練平衡。'],
  sixty: ['六十石山', '花蓮', '海拔大約 800 公尺，整片山坡都種金針花。八月到九月開花的時候，一路黃到看不見的地方。', '六十石？我今天也想舉六十石。'],
  qxtan: ['七星潭', '花蓮', '名字叫潭，其實是一個彎彎的海灣，整片都是被海浪磨圓的石頭，旁邊就是中央山脈。', '每一顆石頭都是一天磨一點。跟我一樣。'],
  chish: ['池上稻田', '台東', '看不到電線桿的大片稻田，路一直通到山腳下。秋天稻子變成金黃色，還會在田中間辦音樂會。', '碳水化合物的老家。謝謝你們。'],
  zhaor: ['朝日溫泉', '台東', '在綠島的海邊。湧出來的是海水溫泉，全世界都很少見，可以一邊泡一邊等日出。', '練完腿的隔天，全身都在說：帶我去。'],
  kuibi: ['奎壁山分海', '澎湖', '退潮的時候，海水會慢慢分開，露出一條彎彎的石頭路，可以走到對面的赤嶼。漲潮以前，一定要走回來。', '路不會一直開著，要看時間。重訓室也是。'],
  jugua: ['莒光樓', '金門', '1952 年蓋的三層樓，照著古代宮殿的樣子設計，以前很多郵票上都有它。', '上過郵票的房子。我的目標是先上排行榜。'],
  deers: ['大坵島', '馬祖', '從北竿坐船五分鐘就到的小島。現在沒有人住，住著大約兩百隻梅花鹿。', '鹿每天都在練腿，只是牠們不用器材。'],
};
// 一個區域的地標全部解鎖，再多給一次鑽石。後面的數字是第一批有幾個：地標變多以後，先收集到這麼多也給一次
export const REGIONS = { 中大: [['中央大學', '玉山國家公園'], 10, 13], 北部: [['基隆', '台北', '新北', '桃園', '新竹', '宜蘭'], 10, 14], 中部: [['苗栗', '台中', '彰化', '南投', '雲林'], 8, 10], 南部: [['嘉義', '台南', '高雄', '屏東'], 8, 11], 東部: [['花蓮', '台東'], 6, 6], 離島: [['澎湖', '金門', '馬祖'], 6] };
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
  // 第四批
  ['zhixi', '鬆餅的香味', '熱量剛剛好 3 天', '天', [3], [3], f => f.fits],
  ['kting', '一頁一頁讀', '寫滿 30 天日記', '天', [30], [6], f => f.diary],
  ['haime', '守住港口', '打贏魔王 10 隻', '隻', [10], [5], f => f.boss],
  ['ferri', '慢慢轉一圈', '有氧累積 300 分鐘', '分鐘', [300], [5], f => f.cardio],
  ['redhs', '每一個角都到齊', '一週內六個部位都練到，累積 2 週', '週', [2], [5], f => f.hex],
  ['north', '留下來的那一座', '累積練 12 天', '天', [12], [3], f => f.days],
  ['bitan', '走過吊橋', '累積走 50,000 步', '步', [5e4], [4], f => f.steps],
  ['lover', '兩個人的橋', '跟好友約好一起練，累積 2 天', '天', [2], [5], f => f.pairs],
  ['houto', '貓的地盤', '買到或抽到 3 個新夥伴', '個', [3], [5], f => f.pals],
  ['shime', '存滿一座水庫', '總共舉起 133,000 公斤', '公斤', [133e3], [6], f => f.volume],
  ['lala', '兩千年的耐心', '連續 16 週都有練', '週', [16], [10], f => f.streak],
  ['neiwa', '終點站', '累積練 36 天', '天', [36], [5], f => f.days],
  ['taipi', '蹦蹦蹦', '刷新個人紀錄 10 次', '次', [10], [4], f => f.pr],
  ['luodo', '讓木頭休息', '沒有練的日子也寫日記，累積 20 天', '天', [20], [6], f => f.lazy],
  ['gongw', '走進隧道', '晚上七點以後練，累積 5 天', '天', [5], [3], f => f.night],
  ['tcsta', '準點的人', '早上十點以前練，累積 2 天', '天', [2], [3], f => f.early],
  ['dinos', '從化石開始', '胸累積練 40 組', '組', [40], [4], f => f.part.chest],
  ['budda', '坐著也要直', '背累積練 40 組', '組', [40], [4], f => f.part.back],
  ['eterl', '四個角都站穩', '腿累積練 40 組', '組', [40], [4], f => f.part.legs],
  ['sunto', '把太陽射下來', '肩累積練 40 組', '組', [40], [4], f => f.part.shoulder],
  ['puppe', '一隻手的功夫', '手臂累積練 40 組', '組', [40], [4], f => f.part.arms],
  ['bambo', '彎得下去', '核心累積練 40 組', '組', [40], [4], f => f.part.core],
  ['wulin', '最高的那條路', '累積走 500,000 步', '步', [5e5], [10], f => f.steps],
  ['sheep', '草原上的一天', '有一天走滿 10,000 步', '步', [1e4], [4], f => f.far],
  ['paper', '紙也撐得起來', '一次訓練只做徒手動作，累積 2 次', '次', [2], [4], f => f.bare],
  ['fenqi', '便當到站', '記下 14 天吃了什麼', '天', [14], [4], f => f.food],
  ['hayas', '樓上還有樓上', '合成出 Lv.5 的房子', '級', [5], [6], f => f.top],
  ['mangr', '慢慢划過去', '做過 15 種不同的動作', '種', [15], [4], f => f.kinds],
  ['dolig', '一片一片拼起來', '總共做滿 450 組', '組', [450], [6], f => Object.values(f.part).reduce((a, n) => a + n, 0)],
  ['moonw', '登月', '晚上七點以後練，累積 15 天', '天', [15], [5], f => f.night],
  ['grand', '轉過去就到了', '跟大家打贏世界魔王 1 個階段', '階段', [1], [5], f => f.world],
  ['hengc', '四座門都走過', '用過 8 種不同的器材', '種', [8], [4], f => f.equip.size],
  ['haish', '一整群', '小隊有 20 隻', '隻', [20], [6], f => f.crew],
  ['sixty', '滿山都是金色', '蛋白質吃夠 60 天', '天', [60], [8], f => f.trees],
  ['qxtan', '七顆星', '三個週任務全部完成，累積 7 週', '週', [7], [8], f => f.full],
  ['chish', '一碗飯的重量', '熱量剛剛好 30 天', '天', [30], [8], f => f.fits],
  ['zhaor', '泡完再走', '訓練累積 20 小時', '小時', [20], [5], f => f.hours],
  ['kuibi', '等潮水退', '重訓室很空的時候入場 8 次', '次', [8], [5], f => f.quiet],
  ['jugua', '印在郵票上', '打贏過 10 種不同的魔王', '種', [10], [6], f => f.foes.size],
  ['deers', '兩百隻鄰居', '在路邊種滿 200 朵花', '朵', [200], [6], f => f.flowers],
  ['streak', '不斷線', '連續好幾週都有練', '週', [4, 12, 24, 40, 52], [3, 6, 10, 15, 25], f => f.streak],
  ['boss', '魔王剋星', '打贏魔王', '隻', [1, 5, 15, 50, 150, 300], [2, 5, 10, 15, 25, 40], f => f.boss],
  ['pr', '刷新紀錄', '同一個動作比以前的最好成績更強', '次', [5, 25, 80, 200], [2, 5, 10, 20], f => f.pr],
  ['quiet', '離峰達人', '重訓室很空的時候入場', '次', [5, 20, 60], [2, 5, 10], f => f.quiet],
  ['build', '越蓋越高', '合成出 Lv.4 以上的房子', '級', [4, 5, 6, 7], [3, 8, 12, 20], f => f.top],
  ['food', '有吃有記', '記下當天吃了什麼', '天', [7, 30, 100, 200, 365], [2, 4, 8, 12, 25], f => f.food],
  ['body', '固定量一下', '登錄 InBody', '次', [2, 6, 12], [2, 4, 8], f => f.inbody],
  ['team', '並肩作戰', '跟隊友一起打贏魔王', '次', [1, 5, 15, 40], [3, 8, 12, 20], f => f.team],
  ['taste', '什麼都試試', '做過幾種不同的動作', '種', [10, 20, 50, 80, 120], [2, 3, 8, 12, 20], f => f.kinds],
  ['steps', '走走停停', '累積走多少步', '步', [3e4, 3e5, 1e6, 2e6], [2, 5, 12, 20], f => f.steps],
  ['tenk', '日行萬步', '一天走滿 10,000 步', '天', [3, 20, 60, 150], [2, 5, 10, 20], f => f.tenk],
  ['bloomy', '花開滿路', '在路邊種花', '朵', [30, 300, 1000, 3000], [2, 5, 10, 20], f => f.flowers],
  ['crew', '小隊集合', '從花盆裡拔出松鼠', '隻', [5, 20, 35, 60, 90, 120, 150], [2, 6, 12, 15, 25, 35, 60], f => f.crew],
  ['diary', '今天過得怎樣', '寫日記', '天', [3, 30, 100, 200, 365], [1, 4, 10, 15, 30], f => f.diary],
  ['foe', '魔王圖鑑', '打贏過幾種不同的魔王', '種', [3, 8, 12, 24, 32], [3, 6, 12, 20, 25], f => f.foes.size],
  ['eat', '食物學家', '記過多少種不同的食物', '種', [15, 60, 150, 300], [2, 4, 8, 12], f => f.menu],
  ['hexa', '六角形的一週', '一週內六個部位都練到', '週', [1, 5, 15, 30], [2, 5, 10, 15], f => f.hex],
  ['world', '一起打贏', '跟大家打贏世界魔王', '階段', [1, 6, 20, 45], [4, 10, 20, 30], f => f.world],
  ['closet', '衣櫃滿滿', '擁有幾件服裝、姿勢和毛色', '件', [5, 20, 50, 100, 200], [2, 5, 10, 18, 35], f => f.closet],
  ['mayor', '鎮長的品味', '買過或抽到的裝飾和大型建築', '座', [1, 5, 12, 25, 50], [3, 6, 12, 20, 40], f => f.goods],
  // 第五批
  ['kcals', '不多也不少', '熱量剛剛好', '天', [7, 45, 100, 200], [2, 6, 12, 25], f => f.fits],
  ['bals', '兩個都剛好', '蛋白質吃夠，熱量也剛剛好', '天', [5, 30, 80, 150], [2, 8, 16, 30], f => f.both],
  ['trees', '一整片樹林', '蛋白質吃夠', '天', [10, 120, 200, 365], [2, 10, 18, 35], f => f.trees],
  ['duo', '有人在等你', '跟好友約好一起練', '天', [1, 5, 15, 40], [2, 6, 12, 25], f => f.pairs],
  ['guest', '串門子', '參觀朋友的小鎮', '天', [1, 10, 30, 80], [1, 4, 8, 15], f => f.visits],
  ['pals', '家裡越來越熱鬧', '買到或抽到幾個新夥伴', '個', [1, 6, 12, 20, 30], [2, 8, 15, 25, 50], f => f.pals],
  ['sunup', '跟太陽一起到', '早上十點以前練', '天', [10, 40, 100], [3, 8, 18], f => f.early],
  ['dusk', '最後關燈的人', '晚上七點以後練', '天', [35, 80, 160], [5, 10, 18], f => f.night],
  ['rest', '休息也是訓練', '沒有練的日子也寫日記', '天', [3, 40, 100], [1, 8, 16], f => f.lazy],
  ['airys', '輕飄飄的一週', '一週裡有 4 天蛋白質吃夠，又走滿 6,000 步', '週', [3, 8, 20], [4, 10, 20], f => f.airy],
  ['crate', '喀噠一聲', '打開寶箱', '個', [5, 30, 80, 200], [1, 5, 12, 25], f => f.opened],
  ['tons', '搬走一座山', '總共舉起多少公斤', '公斤', [1e4, 1e5, 5e5, 15e5, 3e6], [1, 4, 10, 20, 40], f => f.volume],
  ['hours', '時間看得見', '訓練累積多少小時', '小時', [10, 100, 200, 400], [2, 8, 15, 30], f => f.hours],
  ['beat', '聽得見心跳', '有氧累積多少分鐘', '分鐘', [60, 1200, 3000], [1, 8, 16], f => f.cardio],
  ['years', '一年四季都有你', '累積練幾天', '天', [180, 250, 365], [15, 25, 50], f => f.days],
  ['month', '很滿的一個月', '一個月練滿 12 天', '個月', [1, 3, 6, 12], [2, 6, 12, 25], f => f.months],
  ['monda', '星期一的勇氣', '星期一有練', '次', [5, 20, 50], [1, 5, 10], f => f.mondays],
  ['mirro', '舉得起自己', '做過幾種比自己體重還重的動作', '種', [1, 3, 6], [3, 8, 15], f => f.self],
  ['many', '數到忘記', '一組最多做幾下', '下', [20, 50, 100], [1, 3, 6], f => f.most],
  ['perfe', '週週都滿分', '三個週任務全部完成', '週', [12, 26, 40], [8, 15, 30], f => f.full],
  ['holdo', '地板的朋友', '棒式一口氣撐多久', '秒', [30, 60, 180], [1, 2, 8], f => f.hold],
  ['mches', '胸懷大志', '胸累積練幾組', '組', [500, 1000], [10, 20], f => f.part.chest],
  ['mback', '背影很好認', '背累積練幾組', '組', [500, 1000], [10, 20], f => f.part.back],
  ['mlegs', '樹根一樣的腿', '腿累積練幾組', '組', [500, 1000], [10, 20], f => f.part.legs],
  ['mshou', '扛得住', '肩累積練幾組', '組', [500, 1000], [10, 20], f => f.part.shoulder],
  ['marms', '袖子快撐破', '手臂累積練幾組', '組', [500, 1000], [10, 20], f => f.part.arms],
  ['mcore', '站得跟樹一樣直', '核心累積練幾組', '組', [500, 1000], [10, 20], f => f.part.core],
  ['tool', '每一台都坐過', '用過幾種不同的器材', '種', [5, 20, 30], [1, 6, 12], f => f.equip.size],
  ['shoes', '鞋櫃關不起來', '擁有幾雙鞋', '雙', [3, 10, 25], [1, 5, 12], f => f.slots.feet],
  ['hats', '每天換一頂', '頭上的東西有幾件', '件', [5, 15, 35], [1, 5, 12], f => f.slots.hat],
  ['poser', '鏡頭在哪裡', '會幾種姿勢', '種', [5, 20, 50], [1, 5, 12], f => f.slots.pose],
  ['cutey', '可愛就是正義', '擁有幾件可愛風的配件', '件', [5, 25, 60], [1, 6, 15], f => f.cute],
  ['skies', '換一種心情', '擁有幾張背景', '張', [1, 8, 20, 40], [1, 5, 12, 25], f => f.skies],
  ['suits', '整座鎮都換裝', '擁有幾個佈景主題', '個', [1, 4, 10], [2, 8, 20], f => f.slots.theme],
  ['lamps', '看不見的那一張', '抽到幾種隱藏賞', '種', [1, 3, 8], [8, 15, 40], f => f.secrets],
  ['stars', '一顆一顆點亮', '收集幾件星座限定', '件', [1, 16, 48, 96], [1, 8, 20, 50], f => f.stars],
  ['moods', '心情也有天氣', '日記裡五種心情都寫過', '種', [5], [3], f => f.moods.size],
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
  ['valen', '槓鈴也是伴', '2 月 14 日練一次', '次', [1], [3], f => f.on('02-14'), '別人在排隊買巧克力的那天'],
  ['pie', '三點一四', '3 月 14 日練一次', '次', [1], [3], f => f.on('03-14'), '圓周率的生日'],
  ['kids', '今天也是小孩', '4 月 4 日練一次', '次', [1], [3], f => f.on('04-04'), '兒童節，大人也可以來'],
  ['spook', '不給槓就搗蛋', '10 月 31 日練一次', '次', [1], [3], f => f.on('10-31'), '搗蛋的那一晚'],
  ['twobar', '四根槓子', '11 月 11 日練一次', '次', [1], [3], f => f.on('11-11'), '日期長得像四根槓子的那天'],
  ['unluc', '不信邪', '13 號星期五練一次', '次', [1], [4], f => f.dates.filter(d => d.endsWith('-13') && new Date(d + 'T12:00').getDay() === 5).length, '有些人不敢出門的日子'],
  ['wkend', '週末沒有放假', '星期六和星期日都練，累積 4 個週末', '個週末', [4], [4], f => f.wkend, '別人在睡懶覺的那兩天'],
  ['lucky', '發發發', '有一天的步數裡有 888', '次', [1], [3], f => f.lucky, '走到三個八連在一起'],
  ['cent', '整整一百', '有一組剛好做 100 公斤', '組', [1], [5], f => f.cent, '槓子兩邊各掛兩片二十'],
  ['fivehundred', '剛好五百', '一組的重量乘次數，剛好等於 500', '組', [1], [3], f => f.exact, '50 乘 10 是多少'],
];

// 把整份紀錄數一遍
export function tally(st, now = Date.now()) {
  const list = [...st.sessions, st.active].filter(s => s?.sets.length).sort((a, b) => a.start - b.start), goal = proteinGoal(st), sets = {}, part = {}, best = {}, weeks = [];
  let volume = 0, cardio = 0, pr = 0, streak = 0, run = 0, leave = 0, quest = 0, full = 0, won = 0, exam = 0, minutes = 0, noon = 0, newyear = 0, back = 0, friday = 0, exact = 0, heavy = 0, bare = 0, fed = 0, row = 0, hold = 0, xmas = 0, nye = 0, most = 0, cent = 0; const self = new Set(), season = [0, 0, 0, 0], equip = new Set(), foes = new Set(), kinds = new Set(), early = new Set(), night = new Set(), late = new Set();
  for (const s of list) {
    const top = {}, wk = monday(s.start), bw = weightAt(st, s.start), own = bodyAt(st, s.start), kg = moved(st, s); volume += kg; if (s.sets.length > 5 && s.sets.every(x => !x.kg && ['bw', 'sec'].includes(EX[x.ex]?.load))) bare++; sets[ymd(s.start)] = (sets[ymd(s.start)] || 0) + s.sets.length; if (weeks.at(-1) !== wk) weeks.push(wk);
    // 幾點練的只看當場記的；事後補記的沒有時間
    const d = new Date(s.start), h = d.getHours(), day = ymd(s.start), old = list[list.indexOf(s) - 1]; if (s.end) minutes += Math.min(240, (s.end - s.start) / 6e4); if (s.end || s === st.active) { if (h >= 5 && h < 10) early.add(day); if (h >= 21) late.add(day); if (h >= 19) { night.add(day); if (kg >= 5e3) heavy++; if (d.getDay() === 5) friday++; } if (h === 12) noon++; } if (!d.getMonth() && d.getDate() < 8) newyear++; season[Math.floor((d.getMonth() + 1) % 12 / 3)]++; if (d.getMonth() === 11) { if ([24, 25].includes(d.getDate())) xmas++; if (d.getDate() === 31) nye++; } if (old && s.start - old.start > 21 * 864e5) back++;
    for (const x of s.sets) { const e = EX[x.ex]; if (!e) continue; kinds.add(x.ex); equip.add(e.equip); if (e.load === 'sec') hold = Math.max(hold, x.reps); if (x.kg && x.kg * x.reps === 500) exact++; if (x.kg === 100) cent++; if (own && e.load !== 'as' && x.kg >= own) self.add(x.ex); if (!['sec', 'min'].includes(e.load)) most = Math.max(most, x.reps); part[e.main] = (part[e.main] || 0) + 1; if (e.load === 'min') cardio += x.reps; top[x.ex] = Math.max(top[x.ex] || 0, strength(x, bw)); }
    for (const id in top) { if (best[id] && top[id] > best[id] * 1.001) pr++; best[id] = Math.max(best[id] || 0, top[id]); }   // 第一次做的不算，一次訓練每個動作最多算一次
  }
  // 連續幾週：每連續 4 週送一張請假卡，最多存 2 張；哪週沒練就自動用掉一張，不會從頭算。這週還沒過完，不算缺席
  const came = new Set(weeks); if (weeks.length) for (let w = weeks[0]; w <= monday(now); w = monday(w + 7.5 * 864e5)) { if (came.has(w)) { run++; streak = Math.max(streak, run); if (run % 4 === 0) leave = Math.min(2, leave + 1); } else if (w !== monday(now)) { if (leave) leave--; else run = 0; } }
  for (const w of weeks) if (st.easy[w]) exam++;
  const get = weekly(st), first = Math.min(monday(now), weeks[0] ?? Infinity, ...Object.keys({ ...st.food, ...st.steps }).map(d => monday(d + 'T12:00'))); let hex = 0, chain = 0;
  for (let w = first; w <= now; w = monday(w + 7.5 * 864e5)) { const q = quests(st, w, get).filter(x => x.done).length; quest += q; if (q === 3) full++; const k = get(w).sets, [step, kill] = w < CHAIN ? [WAGE.phase, WAGE.boss] : [WAGE.step, WAGE.link]; for (const b of boss(st, w, get).list) { chain += Math.min(2, b.stage) * step; if (!b.left) { won++; chain += kill; foes.add(b.id); } } if (['chest', 'back', 'legs', 'shoulder', 'arms', 'core'].every(m => k[m])) hex++; }
  const homes = town(st), [trees, fits] = ['tree', 'kcal'].map(p => homes.filter(b => b.part === p).reduce((n, b) => n + b.from.length, 0)), team = Object.keys(st.wins).length;
  const ate = homes.filter(b => b.part === 'tree').flatMap(b => b.from.map(x => +new Date(x[0] + 'T12:00'))).sort((a, b) => a - b); ate.forEach((d, i) => { row = i && Math.round((d - ate[i - 1]) / 864e5) === 1 ? row + 1 : 1; fed = Math.max(fed, row); });   // 連續幾天蛋白質吃夠
  const bones = Object.values(st.food).flatMap(f => f.items).filter(i => /排骨|雞腿|棒腿|雞翅|小排|肋排|豬腳|帶骨/.test(i.name) && !/去骨|無骨/.test(i.name)).length;
  const coin = WAGE.start + Object.keys(st.visits).length * WAGE.visit + Object.keys(st.paired).length * WAGE.pair + Object.values(sets).reduce((n, k) => n + WAGE.day + Math.min(WAGE.cap, k) * WAGE.set, 0) + trees * WAGE.protein + fits * WAGE.kcal + quest * WAGE.quest + chain + team * WAGE.team + Object.values(st.steps).reduce((n, k) => n + Math.min(10, Math.floor(k / 1e3)) * WAGE.steps, 0) + Object.keys(st.diary).length * WAGE.diary;
  const both = {}; for (const b of homes) if (b.part === 'tree') for (const [d] of b.from) if (st.steps[d] >= 6e3) { const w = monday(+new Date(d + 'T12:00')); both[w] = (both[w] || 0) + 1; }   // 吃夠又走滿的日子，一週有幾天
  const eaten = new Set(homes.filter(b => b.part === 'tree').flatMap(b => b.from.map(x => x[0]))), dates = Object.keys(sets), dow = d => new Date(d + 'T12:00').getDay(), bymonth = {}; for (const d of dates) bymonth[d.slice(0, 7)] = (bymonth[d.slice(0, 7)] || 0) + 1;
  const walk = Object.values(st.steps), had = mine(st), own = [...had], lit = Object.fromEntries(Object.keys(SIGNS).map(id => [id, litOf(id, had).length])), moods = new Set(Object.values(st.diary).map(x => x.mood)), menu = new Set(Object.values(st.food).flatMap(x => x.items.map(i => i.name))).size;
  return { fits, both: homes.filter(b => b.part === 'kcal').flatMap(b => b.from).filter(x => eaten.has(x[0])).length, months: Object.values(bymonth).filter(n => n > 11).length, mondays: dates.filter(d => dow(d) === 1).length, wkend: dates.filter(d => dow(d) === 6 && sets[ymd(+new Date(d + 'T12:00') + 864e5)]).length, on: md => dates.filter(d => d.endsWith(md)).length, lucky: walk.filter(n => /888/.test(n)).length, self: self.size, most, cent, slots: Object.fromEntries(['feet', 'hat', 'pose', 'theme'].map(k => [k, own.filter(id => goodsOf(id)?.slot === k).length])), cute: own.filter(id => ITEMS[id]?.cute).length, stars: Object.values(lit).reduce((a, n) => a + n, 0), pairs: Object.keys(st.paired).length, pals: own.filter(id => ITEMS[id]?.slot === 'dog').length, late: late.size, lazy: Object.keys(st.diary).filter(d => !sets[d]).length, airy: Object.values(both).filter(n => n > 3).length, dates, visits: Object.keys(st.visits).length, season, equip, foes, hold, xmas, nye, hex, moods, menu, steps: garden(st).steps, flowers: garden(st).n, far: Math.max(0, ...walk), tenk: walk.filter(n => n >= 1e4).length, diary: Object.keys(st.diary).length, crew: Object.keys(st.met).length, closet: own.filter(id => ITEMS[id] && !['bg', 'stick'].includes(ITEMS[id].slot)).length, opened: Object.keys(st.chest).length, skies: own.filter(id => ITEMS[id]?.slot === 'bg').length, secrets: Object.values(EVENTS).filter(e => !e.star && own.includes(e.rows.at(-1)[2][0])).length, lit, signs: Object.values(lit).filter(n => n > 7).length, goods: own.filter(id => GOODS[id] && GOODS[id].slot !== 'theme').length, days: Object.keys(sets).length, volume: Math.round(volume), cardio, pr, streak, run, leave, part: { chest: 0, back: 0, legs: 0, shoulder: 0, arms: 0, core: 0, ...part }, kinds: kinds.size, hours: Math.floor(minutes / 60), early: early.size, night: night.size, noon, newyear, back, friday, exact, heavy, bare, fed, bones, full, boss: won, exam, trees, team, world: Object.values(st.world).reduce((a, n) => a + n, 0), coin, goal, parts: ['chest', 'back', 'legs', 'shoulder', 'arms', 'core'].filter(m => part[m] >= 20).length, quiet: list.filter(s => s.quiet).length, top: Math.max(0, ...homes.map(b => b.lv)), food: Object.values(st.food).filter(f => f.items.length).length, inbody: st.inbody.length };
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
  for (const r in REGIONS) { const ids = inRegion(r), [, gem, first] = REGIONS[r], goals = first ? [first, ids.length] : [ids.length]; feats.push({ ...feat([`set-${r}`, `${r}收集完成`, `解鎖${r}的地標`, '個', goals, goals.map(() => gem), () => ids.filter(id => got.has(id)).length]), region: r }); }
  f.marks = got.size; feats.push(feat(['atlas', '台灣走透透', '收集幾座地標', '座', [10, 25, 50, 75, 100], [3, 6, 12, 25, 50], () => f.marks]));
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
