// 圖鑑：房子、地標、建設、角色、小隊、魔王、插圖。還沒遇到的只有影子和一句提示
import { html, useEffect, useState } from '../vendor/preact-htm.js';
import { Foe, won, worldly } from './arena.js';
import { ARTS, Card } from './arts.js';
import * as C from './core.js';
import { crewStill } from './crew.js';
import { FOE, FOES, GIANTS, HALL, MUSCLES, WORLDS } from './data.js';
import { isLand } from './depot.js';
import { Stage, still, tuck } from './doll.js';
import { glow, rays, starry } from './fx.js';
import { GOODS } from './goods.js';
import { CREW, SEED } from './life.js';
import { Good, House, Quote, Sight } from './map.js';
import { fits, POSES } from './poses.js';
import { EVENTS, mine, veiled } from './prize.js';
import { BOX, boxAt } from './union.js';
import { homeAt, SIDES, STEPS } from './duet.js';
import { LORE } from './gifts.js';
import { BOXES, monthOf } from './luxe.js';
import { TELLS, VOGUES } from './vogue.js';
import { face, facing, inRegion, lacks, MARKS, owns, REGIONS, roleOf } from './rewards.js';
import { origin } from './shop.js';
import { SIGNS } from './signs.js';
import { cast as reel } from './reels.js';
import { sfx } from './sound.js';
import * as T from './town.js';
import { Art, Limit, Sheet, useView, Views } from './ui.js';
import { cry, ITEMS, outfit } from './wear.js';

// [代號, 名字, 介紹, 牠會說的話, 還沒來的提示]。提示故意不說清楚
export const WHO = [
  ['me', '果果', '松鼠鎮的鎮長。你練哪裡，牠就長哪裡；你吃了什麼，牠的腮幫子也知道。', '再一下。真的只有一下。'],
  ['iron', '阿鐵', '健身教練。話不多，數組數數得很準，脖子上那塊槓片是牠的寶貝。', '重量不會騙人。人會。', ''],
  ['bone', '骨頭', '鼻子很靈。只要有人啃雞腿，牠三條街外就知道。', '那根，你還要嗎？', '牠在等你盤子裡剩下的那根'],
  ['sis', '壯妹', '晚上才出來跑步的黑狗，項圈會換顏色，力氣大得嚇人。', '天黑了？剛好，暖身。', '天黑以後，有一圈光在等力氣大的人'],
  ['egg', '蛋堡', '毛很多，動作很慢，但是每一餐都有吃完。', '慢慢來，比較快。', '慢慢吃，每天都要吃夠'],
  ['wood', '小木', '安靜的小黑狗，耳朵旁邊別著蝴蝶結，喜歡把路上撿到的花枝帶回家。', '這朵給你。', '不用任何器材也練得起來'],
  ['puff', '雪球', '全身蓬蓬的白狗，走到哪裡，雪就下到哪裡。', '好熱。現在才五度。', '聽說冬天才會路過'],
  ['cake', '年糕', '戴著獅頭帽的小狗，一聽到鼓聲就停不下來。', '恭喜恭喜！蛋白質拿來！', '鼓聲響起來的時候才會出現'],
  ['mochi', '麻糬', '圓滾滾的粉色小狗，頭上那圈花是自己編的。', '花掉下來了，我先吃一個糰子。', '樹開花的那幾個禮拜才看得到'],
  ['mango', '芒果', '曬得金黃的小狗，一整個夏天都在海邊，墨鏡從來沒有拿下來過。', '浪來了！喔，是洗衣機的聲音。', '最熱的那幾個禮拜才會上岸'],
  ['yutu', '小月', '月光色的小狗，耳朵長得像兔子。月亮越圓，牠越有精神。', '搗麻糬是全身運動，不信你試。', '抬頭看，最圓最亮的那幾天'],
  ['boo', '南瓜', '半夜才出來散步的黑狗，腳邊跟著三團鬼火。其實很怕鬼。', '我沒有發抖，是在暖身。', '家家戶戶門口都放著南瓜的時候'],
  ['ginge', '薑餅', '剛出爐的小狗，身上的糖霜每天要重新擠一次。', '不要聞我。聞可以，不要咬。', '年底，烤箱飄出香味的時候'],
  // ---- 狗以外的夥伴 ----
  ['tora', '橘子', '圓滾滾的橘貓。十隻橘貓九隻胖，牠說自己是第十隻。', '這不是肉，是增肌期。增了四年。', '商店有賣，用金幣就請得來'],
  ['tuxe', '西裝', '黑白賓士貓，出門從來不用換衣服。每一組做完都會先整理領結。', '力氣要大，姿勢要帥。順序不能反。', '商店有賣，用金幣就請得來'],
  ['clou', '雲朵', '長毛的布偶貓，藍眼睛，走路沒有聲音。心情好的時候，旁邊會多一朵雲。', '慢慢來。我從來沒有趕過，也沒有遲到過。', '走得多、又吃得剛剛好的那一週，牠會飄過來'],
  ['lopi', '草莓', '垂耳兔，耳朵太重所以站不起來。每天只挑一顆最紅的草莓。', '我不吃紅蘿蔔。大家都誤會了。', '商店有賣'],
  ['peng', '冰塊', '走路左右搖的企鵝，耳罩是在冰上撿到的。怕熱，所以都站在冷氣正下方。', '這台冷氣前面，是我的位子。', '魔王的寶箱裡，好像有東西在發抖'],
  ['capy', '泡湯', '什麼事都不急的水豚。毛巾和橘子永遠放在頭上，從來沒有掉過。', '痠就泡一下。不痠也泡一下。', '不練的那天，也記得寫一句話'],
  ['wolf', '阿嗚', '看起來很兇的灰狼。練腿日的晚上一定會嚎一聲，聽起來像在求救。', '我沒有哭。是汗，從眼睛出來。', '很晚了還有人在練，遠遠傳來一聲長嚎'],
  ['corg', '吐司', '腿很短的柯基，屁股是全鎮公認最像吐司的。深蹲蹲得比誰都低。', '我本來就在最低點了。', '商店有賣'],
  ['pood', '捲捲', '貴賓狗，毛是自己燙的。流汗以後會再捲一圈，所以越練越蓬。', '頭髮不能壓到。所以不做臥推，先做引體向上。', '商店有賣'],
  ['pand', '黑輪', '熊貓。黑眼圈不是熬夜，是天生的。至少牠是這麼說的。', '我沒有晚睡。我只是很早就醒著。', '魔王的寶箱裡，有一根咬過的竹子'],
  // ---- 十二星座 ----
  ['zgoat', '海鹽', '摩羯座的海山羊。上半身是羊、下半身是魚，所以爬山和游泳都算主場。', '目標寫下來，貼在海底。每天游過去看一次。', '冬天最冷的那個月，從海裡爬上來'],
  ['zaqua', '汽水', '水瓶座的水獺。隨身帶一條會自己流動的水，誰渴了就借誰喝一口。', '我想到一個沒有人試過的練法。有人試過了嗎？那我再想。', '一月底到二月，跟著一條發光的河過來'],
  ['zfish', '泡泡', '雙魚座的海豹。兩條小魚一直繞著牠游，一條說去練，一條說明天。', '我夢到自己做了十下引體向上。醒來手臂真的痠。', '二月底到三月，浮在泡泡裡'],
  ['zram', '棉花', '牡羊座的綿羊。看起來軟綿綿，衝第一的永遠是牠，忘記暖身的也是牠。', '衝啊！等一下，今天練哪裡？', '春天剛開始的那個月，最早到的那一隻'],
  ['zbull', '鮮奶', '金牛座的小牛。吃飯很慢，加重量也很慢，但是從來沒有停過。', '不急。這個重量我再待兩個禮拜。', '四月底到五月，在草地上慢慢走'],
  ['ztwin', '雙拼', '雙子座的雙色貓。左邊想練腿，右邊想回家，常常站在門口十分鐘。', '練啦。不要啦。好啦練啦。', '五月底到六月，太陽和月亮一起出現的時候'],
  ['zcrab', '阿鉗', '巨蟹座的小螃蟹。握力全鎮第一，但是抓不起雞蛋。', '來握個手。啊，對不起。真的很對不起。', '夏天剛開始，沙灘上會留下一排腳印'],
  ['zlion', '獅子頭', '獅子座的小獅子。鬃毛每天早上要吹四十分鐘，練完再吹四十分鐘。', '你有在看嗎？剛剛那下。沒有？好，我再做一次。', '最熱的那個月，大家都在看牠'],
  ['zvirg', '小麥', '處女座的小鹿。課表用三種顏色的筆寫，槓片一定照大小放回去。', '你的槓片，字沒有朝外。沒關係。我來。', '夏天快結束，麥子黃了的時候'],
  ['zlibr', '砝碼', '天秤座的貓頭鷹。左右各練一樣多才睡得著，所以常常失眠。', '左邊十下，右邊十下。你剛剛右邊十一下。我有在數。', '白天和晚上一樣長的那一天之後'],
  ['zscor', '麻辣', '天蠍座的狐狸，尾巴會發光。話很少，但是每次破紀錄都會假裝不小心讓你看到。', '沒什麼。隨便拉的。九十公斤。', '秋天深了，暗處有東西在發光'],
  ['zsagi', '流星', '射手座的小馬，永遠在跑，跑去哪不知道。有氧課唯一的滿分。', '那裡看起來很好玩！哪裡？不知道！', '年底前，一顆一直不肯落地的流星'],
  ['duck', '呱呱', '中大湖的鴨子，看過好幾屆的人來了又走。游得比誰都慢，但是每一圈都游完。', '划水是背部訓練。呱。', '學生會扭蛋第 1 輪'],
  ['foxy', '會長', '學生會長，競選海報自己拍、自己貼、自己修圖。政見只有一條：重訓室開到半夜。', '請投一號。不投也可以，但是要來練。', '學生會扭蛋第 2 輪'],
  ['batty', '熬夜', '期中考週才會出現在圖書館的天花板。白天找不到牠，晚上趕不走牠。', '我不是熬夜，我是有時差。', '學生會扭蛋第 4 輪'],
  ['frogy', '雨天', '中壢的雨養大的青蛙。別人在嘆氣的時候，牠已經跳下去了。', '下雨？好耶，地板自己會降溫。', '學生會扭蛋第 6 輪'],
  ['hedge', '圖釘', '身上插滿便利貼的刺蝟，每一張都寫著「今天」。壓力一大，就捲成球滾走。', '先做最小的那一件，做完就撕掉一張。', '學生會扭蛋第 8 輪'],
  ['sloth', '慢慢', '專題組員，訊息三天後一定會回。進度一天 1%，但是從來沒有停過。', '離心，四秒。對我來說算快了。', '學生會扭蛋第 11 輪'],
  ['ncugirl', '小中', '中大的學姐，頭上別著一朵木棉花。空堂都在重訓室，筆記還是全班最整齊。', '最後一下我幫你數，數到你做完為止。', '學生會扭蛋的特別獎'],
  ['ncuboy', '阿央', '多念了一學期，把那半年拿去練深蹲。話不多，不過登場的時候會有風。', '主角不是最強的那個，是下禮拜還會來的那個。', '學生會扭蛋的特別獎'],
  ['goose', '湖霸', '中大湖真正的管理員，沒有人敢跟牠搶路。過橋要給麵包，看不順眼的全部趕下水。', '這裡是我的湖。你可以跑，但是要跑快一點。', '畢聯會扭蛋第 1 輪'],
  ['owly', '學長', '大七的貓頭鷹，說這學期真的會畢業。教授是牠同學，系館的燈是牠關的。', '還差兩學分而已，不急。先做完這組。', '畢聯會扭蛋第 2 輪'],
  ['oxie', '哞哞', '剛上班三個月的牛。西裝是借的，黑眼圈是自己的，手上永遠有一杯冰美式。', '報告改到第十二版，我臥推也推到第十二下。', '畢聯會扭蛋第 4 輪'],
  ['otter', '海海', '畢業旅行走散的海獺，抱著一顆貝殼漂了三天，曬得很勻稱。', '躺著也是核心訓練，你看我都沒有沉。', '畢聯會扭蛋第 5 輪'],
  ['ncuen', '小恩', '畢業典禮那天抱著一隻戴學士帽的熊，笑得最開心，也哭得最久。', '等一下再走，再拍一張。再一張就好。', '畢聯會扭蛋的特別獎'],
  ['ncumu', '小沐', '把畢業證書筒扛在肩上走路的人。說要去很遠的地方，結果隔天還是來練腿。', '又不是不回來了。槓片先不要收。', '畢聯會扭蛋的特別獎'],
  ['sambr', '山霧', '鹿林的水鹿，每天傍晚從霧裡走出來。角上勾到幾顆星星，牠以為是樹枝。', '山上很安靜。你喘氣的聲音我都聽得到。', '成為小行星第 2 輪'],
  ['nutcr', '碎星', '高山的星鴉，全身都是白點。藏了一整座山的松子，大概記得一半在哪裡。', '我把蛋白粉藏好了。等一下，藏在哪？', '成為小行星第 3 輪'],
  ['tardi', '耐耐', '水熊蟲。曬乾過、冷凍過、丟進真空過，最怕的是期末報告。', '還有一組？可以啊，我連太空都待過。', '成為小行星第 7 輪'],
  ['marte', '阿蜜', '黃喉貂，走路沒有聲音。你以為沒人看到你少做兩下的時候，牠就在後面。', '我看到囉。補回來就當作沒看到。', '成為小行星第 9 輪'],
  ['glidr', '小飛', '跟那顆衛星同名的飛鼠。每天晚上把天線轉過去，叫一聲，等一下，再叫一聲。', '有聽到嗎？我在這裡。明天同一個時間，我還會在。', '成為小行星第 10 輪'],
  ['acu', '阿粗', '本名沒有人知道，問了他就推一下墨鏡。包包裡裝著鞋子、毛巾，和一本寫了四年的筆記。', '衣服寬一點，蹲得比較下去。', '成為小行星的特別獎'],
  ['yiyi', '小依', '走路很快，但是每次走遠了都會回頭看一下。天文社的，流星雨那天是她拉大家上山的。', '你先走，我看一下星星。騙你的，我在等你。', '成為小行星的特別獎'],
  ['alpac', '拉麵', '頂著一頭麵的羊駝。吃一碗要排四十分鐘、花三百八，牠說就當作組間休息。', '湯不要喝完。麵可以。', '記了很多次麵的人，會聞到味道'],
  ['leopc', '條碼', '住在淺山的石虎，額頭上有兩條白線。過馬路先看左、再看右，再看你。', '你慢一點，我就過得去。', '走了很多很多路的人，會在路邊看到牠'],
  ['blkbr', '阿黑', '台灣黑熊，胸口的 V 是自己練出來的。上山撿木頭，下山扛木頭。', '這個 V 是勝利，也是訓練量的 Volume。', '搬過很重很重的東西'],
  ['redpa', '小栗', '小熊貓，生氣的時候會站起來把手舉高，以為自己很大隻。', '嘎！……有嚇到嗎？沒有的話再來一組。', '商店有賣'],
  ['pango', '鱗鱗', '穿山甲，害羞又容易緊張。壓力大就捲起來，等事情過去再打開。', '捲腹我最會了，平常就在做。', '考試週還來的人會遇到'],
  ['magpi', '長尾', '台灣藍鵲，尾巴比身體長。便當打開的那一秒，牠會準時出現。', '你的蛋白質？現在是我的了。', '商店有賣'],
  ['koala', '抱抱', '無尾熊，一天睡二十個小時，剩下的四個小時都抱著槓鈴架。', '我沒有在用。我只是抱著。', '商店有賣'],
  ['roost', '不賣', '全重訓室最緊張的公雞。每次有人聊到雞胸肉，牠就停下來看一圈，再把胸口的牌子扶正。', '你剛剛……是在叫我嗎？', '商店有賣'],
  ['rexie', '短短', '手很短的小暴龍。臥推的行程只有別人的一半，所以牠每組都做兩倍。', '幫我拿一下那個。不是，不用了，我用嘴巴。', '商店有賣'],
  ['sharq', '鯊鯊', '組間休息一定要走來走去，停下來會沉下去。大家都以為牠在等器材。', '你還有幾組？沒事，我只是繞一下。', '商店有賣'],
  ['octop', '八組', '八隻手各做一組，算起來就是八組。教練說不能這樣算，牠說那你也長八隻手。', '左三，換你了。不對，是右二。', '商店有賣'],
  ['hamst', '滾輪', '每天晚上在滾輪上跑八公里，早上起來還在同一個地方。問牠嘴巴裡有什麼，牠都搖頭。', '沒有，我嘴巴裡沒有東西。', '商店有賣'],
  ['racco', '擦擦', '用完一定擦，還沒用的也擦。噴瓶掛在腰上，拔出來的速度全館最快。', '等一下，這裡還有一個指紋。', '商店有賣'],
  ['kanga', '口袋', '別人背包包，牠用口袋。彈力帶、護腕、香蕉、鑰匙都在裡面，找一樣東西要五分鐘。', '等我一下，我記得有帶。', '商店有賣'],
  ['turto', '有氧', '跑得很慢，但是從來沒有停過。超過牠的人，後來都在路邊喘。', '不急。還能聊天，就是剛剛好的速度。', '跑得很慢也沒關係，只要沒有停'],
  ['macaq', '阿吉', '從柴山下來的獼猴。塑膠袋的聲音，隔一座山都聽得到。', '這包是你的嗎？現在是我的了。', '桌上的香蕉少了一根，又少了一根'],
  ['spoon', '湯匙', '每年冬天飛來台灣過冬的黑面琵鷺。嘴巴就是餐具，喝高蛋白不用搖搖杯。', '我不用帶餐具，我就是餐具。', '冬天最冷的那三個月，有一群客人會飛過來'],
  ['drako', '滿百', '第一百位來到鎮上的小龍。大家說牠是等人到齊了才出現，牠說其實是迷路迷了很久。', '都到了嗎？那我點名。一、二……', '鎮上很熱鬧很熱鬧的時候，牠才敢出來'],
  ...LORE,   // 石曜辰、花令月，一個月一套
  ...Object.entries(TELLS).map(([id, [note, says]]) => [id, VOGUES[id].name, note, says, `${monthOf(id).m + 1} 月的月奢華松果箱，典藏賞`]),
];
export const Doll = ({ d, size = 100, dim, turn = -12, t }) => html`<span class=${`good ${dim ? 'shade' : ''}`} style=${`width:${size}px`}><${Art} w=${100} h=${108} every=${1e9} deps=${[JSON.stringify(d)]} draw=${(x, w, h) => tuck(x, d, w, h, { turn, t, most: 130 })} /></span>`;
export const Crew = ({ id, size = 90, dim, act = 'wave', gold }) => html`<span class=${`good ${dim ? 'shade' : ''}`} style=${`width:${size}px`}><${Art} w=${100} h=${100} every=${1e9} deps=${[id, gold]} label=${dim ? '' : CREW[id].name} draw=${(x, w, h) => T.put(x, crewStill(id, { h: 98, t: .7, act, gold }), w / 2 - 4, h - 4)} /></span>`;

// 小隊其中一隻的名片：會動的本人、自我介紹、友情到哪了。fresh：剛從花盆拔起來，again：又遇到同一隻
export function Mate({ st, rw, m, fresh, again, rare, onClose }) {
  const walked = Object.entries(st.steps).reduce((a, [d, n]) => a + (m.met && d >= m.met ? n : 0), 0), why = m.can || m.rare || m.test({ food: Object.values(st.food).flatMap(x => x.items.map(i => i.name)), f: rw.f });
  return html`<${Sheet} title=${m.name} onClose=${onClose}><div class="sky pop-in"><${Art} w=${300} h=${200} live every=${40} deps=${[m.id, m.hearts]} label=${m.name} draw=${(x, w, h, t) => { if (fresh) { glow(x, w / 2, h * .5, 150, rare ? '#FFE27A' : '#FFFFFF', .8); rays(x, w / 2, h * .5, 240, 16, t * .4, rare ? '#FFB6DC' : '#FFF3C4', .7); } T.put(x, crewStill(m.id, { h: 178, res: 3, t, gold: m.hearts > 3 }), w / 2, h - 14); if (fresh) for (let i = 0; i < 12; i++) { const k = Math.sin((t * .6 + T.rand(i)) * Math.PI) ** 2; starry(x, T.rand(i + 3) * w, T.rand(i + 9) * h * .8, 9 * k, ['#FFFFFF', '#FFD36B', '#FF9AC4'][i % 3], k); } }} /></div>
    <p><b>${fresh ? (again ? `又遇到${m.name}了，友情多一顆心。` : '加入小隊了！') : ''}</b>${m.bio}</p><p class="hearts big" aria-label=${`友情 ${m.hearts} 顆心`}>${'♥'.repeat(m.hearts)}<s>${'♥'.repeat(4 - m.hearts)}</s></p>
    <p class="soft">${m.met ? `${m.met.replaceAll('-', '/')} 入隊，${why ? `因為你${m.how}` : '是被風吹過來的'}。一起走了 ${walked.toLocaleString()} 步${m.hearts > 3 ? '，四顆心都滿了，牠圍上了金圍巾' : `，再 ${(SEED.heart - walked % SEED.heart).toLocaleString()} 步多一顆心`}。` : ''}</p><//>`;
}

// 上面的圖：一面掛滿照片的牆，來過的角色站成一排，還沒來的是影子
export const DexCap = ({ st, look, rw }) => html`<${Art} w=${460} h=${150} every=${60} deps=${[JSON.stringify([st.wear, st.own]), Object.keys(st.met).length]} label="大家站成一排" draw=${(x, w, h, t) => {
  const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#F6D9A8'); q.addColorStop(1, '#F2C27E'); x.fillStyle = q; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < 12; i++) x.fillRect(i * 40, 0, 20, h); x.fillStyle = '#9A5B2C'; x.fillRect(0, h * .84, w, h); x.fillStyle = '#B8733C'; x.fillRect(0, h * .84, w, 5);
  ['#8FD3EE', '#F8B4C8', '#B6E3A8', '#D9C4F6', '#FFE08A', '#8FD3EE'].forEach((c, i) => { x.save(); x.translate(28 + i * 82, 26 + (i % 2) * 7); x.rotate((i % 3 - 1) * .05); x.fillStyle = '#FFFDF6'; x.fillRect(-21, -19, 42, 44); x.fillStyle = c; x.fillRect(-17, -15, 34, 30); x.restore(); });
  WHO.slice(1, 9).forEach(([id], i) => { const on = owns(st, id, rw), X = [262, 316, 366, 412, 150, 446, 104, 20][i], big = i < 4 ? 104 : 84; x.save(); if (!on) x.filter = 'brightness(0) opacity(.2)'; T.put(x, still({ who: 'pet', wear: { dog: `${id}.0` } }, { h: big, t: on ? t + i * .4 : 1, turn: 8 }), X, h - (i < 4 ? 9 : 17)); x.restore(); });
  T.put(x, still({ ...look.me, pose: 'wave' }, { h: 142, t }), 205, h - 7);
}} />`;
function Person({ st, up, say, g, id, onClose, go, setFit }) {
  const [, name, note, says] = WHO.find(w => w[0] === id), me = id === 'me', who = me ? 'me' : 'pet', all = Object.values(POSES).filter(p => fits(p.id, me ? 'me' : id)).sort((a, b) => (a.who === 'pet') - (b.who === 'pet')), mine = all.filter(p => owns(st, `p${p.id}`)), role = facing(st) === id ? 'me' : facing(st, 'ai') === id ? 'ai' : '', need = lacks(st, id), base = role ? roleOf(st, role).wear : me ? st.wear.me : { dog: `${id}.0` }, now = role && outfit(who, base).pose, [pose, setPose] = useState(''), be = (r, t) => { up(s => face(s, id, r)); sfx('wear'); onClose(); say(t); };
  return html`<${Sheet} title=${name} onClose=${onClose}><div class="sky"><${Stage} dolls=${[{ who, g, wear: base, ...(pose && { pose }) }]} h=${250} label=${name} /></div><p>${note}</p><${Quote} who=${name}>${says}<//>
    <h3>姿勢 <small class="num">${mine.length}/${all.length}</small></h3><div class="rack">${all.map(p => { const has = owns(st, `p${p.id}`); return html`<button key=${p.id} class=${pose === p.id ? 'on' : ''} onClick=${() => setPose(pose === p.id ? '' : p.id)}><${Doll} d=${{ who, g, wear: me ? { coat: st.wear.me.coat } : { dog: `${id}.0` }, pose: p.id }} size=${88} t=${1.1} /><b>${p.name}</b><small>${p.limit && !has ? html`<${Limit} id=${p.limit} />` : now === `p${p.id}.0` ? '現在用這個' : has ? '學會了' : !me && p.who !== 'pet' ? '專屬' : '還沒學'}</small></button>`; })}</div>
    ${need && html`<p><b>還換不上。</b>要先在${origin(need)[2]}抽到${origin(need)[0]}。</p>`}<div class="row wrap">${!need && facing(st) !== id && html`<button class="btn" onClick=${() => be('me', `現在代表你的是${name}`)}>讓${me ? name : '牠'}代表我</button>`}${!need && facing(st, 'ai') !== id && html`<button class="btn alt" onClick=${() => be('ai', `現在的 AI 助理是${name}`)}>當我的 AI 助理</button>`}${role && html`<button class="btn alt" onClick=${() => { setFit({ who: role, slot: 'pose', on: '' }); onClose(); go('shop'); }}>去換姿勢</button>`}</div><//>`;
}
// 插圖換成 PNG 再分享：有些聊天 App 收不了 WebP
async function send(a, say) {
  try { const { give } = await import('./report.js'), im = new Image(); im.src = `art/${a.id}.webp`; await im.decode(); const cv = Object.assign(document.createElement('canvas'), { width: im.naturalWidth, height: im.naturalHeight }); cv.getContext('2d').drawImage(im, 0, 0); await give(await new Promise(ok => cv.toBlob(ok, 'image/png')), `${a.name}.png`, say); } catch (e) { console.warn(e); say('圖片做不出來，等一下再試'); }
}
// 有聲動畫：[哪一段, 名字, 什麼時候會播, 海報用第幾秒]
const SHOWS = [['recap', '我的回顧', '「成就」的「回顧」，按播放', 9.6], ['intro', '開場', '第一次打開 App，或點鎮口的招牌', 4.95], ['foe', '魔王登場', '每一隻新魔王第一次見面，隊伍魔王和世界魔王也有', 3.4], ['win', '打倒魔王', '每打倒一隻魔王，不管是哪一隻', 4.4], ['best', '新紀錄', '結束訓練時，有任何一個動作破紀錄', 3.6], ['level', '升級', '每升一級，從 Lv.1 開始都有', 3.6], ['mate', '新夥伴', '每來一個新角色，買的、抽到的都算', 3.4], ['build', '蓋好了', '每解鎖一座地標、多一座大型建築', 3.2], ['pull', '拔出來', '每拔出一隻新的小隊成員', 2.6], ['title', '頒稱號', '每拿到一個稱號', 3], ['union', '特別獎登場', '學生會扭蛋轉到三個特別獎的時候', 5.6], ['stamp', '集滿一輪', '扭蛋一輪的五個大獎都拿到，蓋一個章', 2.4], ['gates', '畢聯會扭蛋開張', '學生會扭蛋的十二輪全部集滿', 4.6], ['gradu', '畢聯會特別獎', '畢聯會扭蛋轉到四個特別獎的時候', 6.2], ['adieu', '畢業典禮', '畢聯會扭蛋的十二輪全部集滿，只有一次', 11.4], ['tuned', '走下觀測台', '畢業典禮之後，成為小行星的開場', 5.2], ['signa', '小行星的特別獎', '成為小行星收到四個特別獎的時候', 4.3], ['ghost', '不在名單上的訊號', '成為小行星收到隱藏賞的時候', 5.2], ['found', '後來的你', '成為小行星的十二輪全部收齊，只有一次', 8.9], ['week', '滿分週', '三個週任務全部完成的那一刻', 3.4], ['days', '練滿幾天', '練滿 10、30、50、75、100 天……最多到 1,000 天', 3.4], ['hush', '隱藏成就', '每解開一個有提示的隱藏成就', 3], ['home', '房子升級', '第一次合成出更高的等級，從 Lv.3 開始', 3.8],
  ['daily', '連續登入', '連續登入 7、14、30、60、100、200、365 天', 4.2], ['again', '好久不見', '隔了兩個星期以上才回來', 5], ['march', '小隊大遊行', '小隊有 10、25、50、100、150、200、250 隻的時候', 4], ['tour', '走完一個區域', '一個區域的地標全部解鎖', 5.6], ['stars', '星座集滿', '一個星座的八件限定都拿到', 4.6], ['veil', '隱藏賞', '撕到隱藏賞，收下之後', 4.6], ['world', '世界魔王退了一步', '大家一起把世界魔王打退一個階段', 5], ['print', '新插圖', '每收進一張新的插圖', 5.4],
  ['lux0', '抽屜打開了', '月奢華松果箱，每一次開抽屜', 1.7], ['lux1', '嗶嗶，門開了', '月奢華松果箱，抽到典藏賞的車', 3.8], ['lux2', '末班車後面還有一班', '月奢華松果箱，抽到典藏賞的列車', 2.9], ['lux3', '立體書', '月奢華松果箱，抽到典藏賞的車站或機場', 2.6], ['lux4', '這個月的封面', '月奢華松果箱，抽到典藏賞的套裝', 4.6],
  ['gem0', '礦洞裡的碎石', '石破花開・曜石星廊，抽到最好的是普通賞', 1.72], ['gem1', '岩壁裂開了', '曜石星廊，抽到稀有賞或曜辰殿', 3.4], ['gem4', '鏡子裡的人先動了', '曜石星廊，抽到那個月的特別賞', 5.6], ['gem2', '玄雷降臨', '曜石星廊，抽到隱藏賞', 8], ['bud0', '飄到眼前的花', '石破花開・浮花秘境，抽到最好的是普通賞', 4.2], ['bud1', '花藤拱門', '浮花秘境，抽到稀有賞或令月閣', 2.1], ['bud4', '花瓣記得她的樣子', '浮花秘境，抽到那個月的特別賞', 5.9], ['bud2', '花海中央', '浮花秘境，抽到隱藏賞', 9], ['gem3', '晶洞裡的王座', '曜石星廊，一個月的 18 樣全部收齊，拿到那個月的稱號', 8.6], ['bud3', '花開滿城', '浮花秘境，一個月的 18 樣全部收齊，拿到那個月的稱號', 8.8], ['gem5', '萬曜歸宗', '曜石星廊，十二個月和原色版全部收齊', 9], ['bud5', '一整年的花', '浮花秘境，十二個月和原色版全部收齊', 10.6]];
const NUMS = { days: [10, 30, 50, 100, 200, 365], daily: [7, 14, 30, 60, 100, 200, 365], again: [14, 21, 30, 60], march: [10, 25, 50, 100, 150, 200, 250] };
// 圖鑑裡重看的時候演誰：從你自己有的東西隨便挑一個，每次都不一樣
const any = a => a[Math.floor(Math.random() * a.length)], example = (k, { st, rw, foes, worlds, dogs, arts, level }) => { if (k === 'level') { const n = 1 + Math.floor(Math.random() * Math.max(1, level - 1)); return { from: n, to: n + 1 }; } if (k === 'best') { const id = any(C.lifts(st)); return id ? { win: { id, now: C.setsOf(st, id).at(-1) } } : {}; } if (NUMS[k]) return { n: any(NUMS[k]) }; if (k === 'lux0') return { n: 10, m: Math.floor(Math.random() * 12), tiers: [...'XXNNNNNNNN'] }; if (/^lux\d$/.test(k)) { const all = BOXES.flatMap(b => b.prime).filter(id => /^lca|^ltr|^lst|^(?!l)/.exec(id)[0] === ['lca', 'ltr', 'lst', ''][k[3] - 1]), got = mine(st), have = all.filter(id => got.has(id)); return { id: any(have.length ? have : all) }; } if (/^(gem|bud)\d$/.test(k)) return { m: Math.floor(Math.random() * 12) }; if (k === 'home') { const part = any(Object.keys(HALL).filter(p => !boxAt(p) && !homeAt(p))); return { part, lv: 3 + Math.floor(Math.random() * (C.topOf(part) - 2)) }; } const id = any({ foe: foes, win: foes, mate: dogs, build: rw.marks, pull: rw.crew.crew.map(c => c.id), title: rw.titles.filter(t => t.got).map(t => t.id), hush: rw.feats.filter(f => f.hint && f.lv && !f.dog).map(f => f.id), union: BOX.union.specials, gradu: BOX.alumn.specials, signa: BOX.radio.specials, ghost: BOX.radio.hide, tour: Object.keys(REGIONS), stars: Object.keys(SIGNS), veil: Object.values(veiled(st)), world: worlds, print: arts }[k] || []); return id ? { id } : {}; };
function Poster({ k, t, data }) {
  const [f, setF] = useState(null); useEffect(() => { (k === 'intro' ? import('./intro.js').then(m => m.film) : import('./films.js').then(async m => { await m.REELS[k].ready?.(data); return m.REELS[k].draw; })).then(d => setF(() => d)).catch(() => {}); }, []);
  return html`<${Art} w=${150} h=${206} every=${1e9} deps=${[!!f]} draw=${(x, w, h) => { x.fillStyle = '#2B1C38'; x.fillRect(0, 0, w, h); f?.(x, w, h, t, data); }} />`;
}
export function Dex({ st, up, say, rw, g, go, onVisit, setFit, aim, film, p, look, foe }) {
  const cast = (k, x = {}) => reel(k, x, { st, rw, p, look, foe });
  const [tab, pickTab] = useView(aim, 'who', 'crew', 'foe', 'mark', 'good', 'house', 'art', 'show'), [few, setFew] = useState('all'), [zone, setZone] = useState(Object.keys(REGIONS)[0]), [sort, setSort] = useState('land'), keep = on => few === 'all' || (few === 'mine') === !!on, [open, setOpen] = useState(null), list = C.town(st), feats = Object.fromEntries(rw.feats.map(f => [f.id, f])), ids = Object.keys(MARKS), got = ids.filter(id => feats[id].lv).length, goods = mine(st), beat = won(st), far = worldly(st), foes = [...FOES, ...GIANTS, ...WORLDS], down = f => rw.f.foes.has(f.id) || beat.has(f.id) || far.has(f.id), arts = ARTS.filter(a => a.got(st, rw)), here = WHO.filter(([id]) => id === 'me' || owns(st, id, rw));
  const pick = k => example(k, { st, rw, foes: [...foes.filter(down).map(f => f.id), ...C.boss(st, C.monday(Date.now())).list.map(f => f.id)], worlds: WORLDS.filter(down).map(f => f.id), dogs: here.slice(1).map(w => w[0]), arts: arts.map(a => a.id), level: C.progress(st).level }), [eg, setEg] = useState(() => Object.fromEntries(SHOWS.map(([k]) => [k, pick(k)])));
  const tabs = [['who', 'smile', '角色', here.length, WHO.length], ['crew', 'walk', '小隊', rw.crew.crew.length, rw.crew.all.length], ['foe', 'boss', '魔王', foes.filter(down).length, foes.length], ['mark', 'pin', '地標', got, ids.length], ['good', 'pot', '建設', Object.keys(GOODS).filter(id => goods.has(id)).length, Object.keys(GOODS).length], ['house', 'home', '房子'], ['art', 'photo', '插圖', arts.length, ARTS.length], ['show', 'play', '動畫']], now = tabs.find(t => t[0] === tab);
  const cell = (key, art, name, small, onClick, on) => keep(on) && html`<button key=${key} class=${on ? '' : 'off'} onClick=${onClick}>${art}<b>${on ? name : '？'}</b><small>${small}</small></button>`;
  const body = {
    who: () => html`<p class="soft">點一個看牠的介紹和所有姿勢。每個角色都有自己才會的姿勢。商店、寶箱、松果賞、星座賞、隱藏成就都有不同的夥伴。</p><div class="sights big">${WHO.map(([id, name, , , hint]) => { const on = id === 'me' || owns(st, id, rw), limit = ITEMS[id]?.limit; return cell(id, html`<${Doll} d=${id === 'me' ? { who: 'me', g, wear: { coat: st.wear.me.coat }, pose: 'wave' } : { who: 'pet', wear: { dog: `${id}.0` } }} size=${112} dim=${!on} t=${.9} />`, name, on ? '點開看介紹' : html`${limit && html`<${Limit} id=${limit} /><br />`}${hint}`, () => { if (!on) return say(`提示：${hint}`); setOpen({ who: id }); sfx(id === 'me' ? 'squeak' : cry({ dog: id })); }, on); })}</div>`,
    crew: () => html`<p class="soft">點一隻看牠的介紹。吃過什麼、練過什麼、走了多遠，決定種子會開出誰。到<button class="link" onClick=${() => go('walk', 'pots')}>散步頁</button>種下去，走路讓牠長大。</p><div class="sights">${rw.crew.all.map(c => cell(c.id, html`<${Crew} id=${c.id} size=${92} dim=${!c.met} gold=${c.hearts > 3} />`, c.name, c.met ? html`<i class="hearts" aria-label=${`友情 ${c.hearts} 顆心`}>${'♥'.repeat(c.hearts)}<s>${'♥'.repeat(4 - c.hearts)}</s></i><span class="bio">${c.bio}</span>` : c.can ? '現在種得出來' : c.hint, () => (c.met ? setOpen({ crew: c.id }) : c.can ? go('walk', 'pots') : say(`提示：${c.hint}`)), c.met))}</div>`,
    foe: () => html`<p class="soft">一個人打的 ${FOES.length} 隻，隊伍打的 ${GIANTS.length} 隻，大家一起打的世界魔王 ${WORLDS.length} 隻。打贏一次就會記在這裡。</p><div class="sights big">${foes.map(f => cell(f.id, html`<${Foe} id=${f.id} size=${116} dim=${!down(f)} />`, f.name, down(f) ? f.loot : f.weak ? `弱點好像是${MUSCLES[f.weak]}` : GIANTS.includes(f) ? '要跟隊友一起' : '大家一起打的世界魔王', () => (down(f) ? setOpen({ foe: f.id }) : go('boss')), down(f)))}</div>`,
    mark: () => [html`<div class="chips">${Object.keys(REGIONS).map(r => { const l = inRegion(r); return html`<button class="chip" aria-pressed=${r === zone} onClick=${() => setZone(r)}>${r} <small class="num">${l.filter(id => feats[id].lv).length}/${l.length}</small></button>`; })}</div>`].concat([[zone, inRegion(zone)]].map(([t, group]) => html`<div key=${t}><div class="sights">${group.map(id => { const f = feats[id]; return cell(id, html`<${Sight} id=${id} size=${104} dim=${!f.lv} />`, MARKS[id][0], f.lv ? MARKS[id][1] : f.hint || f.how, () => (f.lv ? onVisit(id) : say(f.hint ? `提示：${f.hint}` : `${f.how}就會蓋`)), f.lv); })}</div></div>`)).concat(html`<p class="soft">地標都是簡化過的樣子，跟本尊不會一模一樣。</p>`),
    good: () => [html`<div class="chips">${[['land', '大型建築'], ['deco', '裝飾'], ['theme', '主題'], ['ride', '交通']].map(([k, t]) => { const l = Object.values(GOODS).filter(i => i.slot === k); return html`<button class="chip" aria-pressed=${k === sort} onClick=${() => setSort(k)}>${t} <small class="num">${l.filter(i => goods.has(i.id)).length}/${l.length}</small></button>`; })}</div>`].concat([['一般', i => !i.limit], ['限定', i => i.limit]].map(([t, f]) => html`<h3>${t}</h3><div class="sights big">${Object.values(GOODS).filter(i => i.slot === sort && f(i)).map(i => cell(i.id, html`<${Good} id=${i.id} size=${isLand(i.id) ? 126 : 100} dim=${!goods.has(i.id)} />`, i.name, goods.has(i.id) ? '去看看' : i.limit ? html`<${Limit} id=${i.limit} />` : '商店有賣', () => (goods.has(i.id) && !/theme|ride/.test(i.slot) ? onVisit(i.id) : i.limit && !goods.has(i.id) ? say(i.limit === 'world' ? '世界魔王的寶箱才有' : i.limit === 'luxe' ? `月奢華松果箱 ${monthOf(i.id).m + 1} 月那一箱抽得到` : i.limit === 'pine' ? `每月松果箱 ${+i.id.slice(2)} 月那一箱抽得到` : i.limit === 'login' ? '每日登入累積到那一天就會送' : SIDES[i.limit] ? `石破花開・${SIDES[i.limit].name} ${+i.id.slice(3)} 月的稀有賞` : `${(BOX[i.limit] || EVENTS[i.limit])?.name || '之後的活動'}抽得到`) : (setFit({ who: 'town', slot: i.slot, on: i.id }), go('shop'))), goods.has(i.id)))}</div>`)),
    house: () => { const pairs = C.mergeAll(structuredClone(st)); return html`<p>一天練一個部位蓋一棟，那天做 4 組直接 Lv.2，8 組直接 Lv.3。蛋白質吃夠長一棵橡樹；熱量收在目標的六成到 105% 之間，隔天多一間暖胃小館。兩棟一樣的可以合成高一級，Lv.6 會發光。橡樹和小館比較好蓋，可以到 Lv.7。</p>
      ${pairs > 0 && html`<button class="btn big" onClick=${() => { up(s => { C.mergeAll(s); }); say(`合成了 ${pairs} 次`); }}>全部合成（${pairs} 次）</button>`}
      ${Object.entries(HALL).map(([p, [name]]) => { const mine = list.filter(b => b.part === p), top = Math.max(0, ...mine.map(b => b.lv)); return html`<div class=${`dex ${C.topOf(p) > 7 ? 'eight' : C.topOf(p) > 6 ? 'seven' : ''}`} key=${p}><p><b>${name}</b><small>${C.EATEN[p] ? `${C.EATEN[p]}的日子` : MUSCLES[p] ? `練${MUSCLES[p]}` : homeAt(p) ? `石破花開・${SIDES[homeAt(p)].name}的特別賞，${STEPS.at(-1)} 份蓋到滿` : `${BOX[boxAt(p)].name}的大獎，十二份蓋到滿`}</small></p>${Array.from({ length: C.topOf(p) }, (_, i) => i + 1).map(lv => { const n = mine.filter(b => b.lv === lv).length; return html`<span><${House} part=${p} lv=${lv} size=${50} dim=${lv > top} /><small class="num">${n ? `Lv.${lv}×${n}` : `Lv.${lv}`}</small></span>`; })}</div>`; })}`; },
    show: () => html`<p>這些短片平常會自己播。不管升到幾級、換到哪一隻魔王、來的是哪個夥伴，都會演當下的那一個。</p><p class="soft">下面是重看用的，海報從你自己的紀錄裡挑一個當例子，每次點都換一個。主角是你現在的角色和穿搭。</p><div class="shows">${SHOWS.map(([k, name, when, t]) => html`<button key=${k} onClick=${() => { film(k, eg[k]); setEg({ ...eg, [k]: pick(k) }); }}><${Poster} key=${JSON.stringify(eg[k].win?.id || eg[k])} k=${k} t=${t} data=${k === 'intro' ? {} : cast(k, eg[k])} /><b>${name}</b><small>${when}</small></button>`)}</div>`,
    art: () => html`<p class="soft">手繪風的紀念插圖。達成條件就會收進來，可以存成圖片、選一張展示給朋友看。</p><div class="arts">${ARTS.map(a => { const on = a.got(st, rw); return keep(on) && html`<${Card} key=${a.id} a=${a} on=${on} shown=${st.show === a.id} onClick=${() => (on ? setOpen({ art: a.id }) : say(`條件：${a.how}`))} />`; })}</div>`,
  };
  const f = open?.foe && FOE[open.foe], a = open?.art && ARTS.find(x => x.id === open.art);
  return html`<${Views} now=${tab} pick=${pickTab} list=${tabs.map(t => t.slice(0, 3))} /><section><div class="row between"><h2>${now[2]}</h2>${now[4] && html`<span class="num soft">${now[3]} / ${now[4]}</span>`}</div>${now[4] && html`<div class="seg few" role="group" aria-label="只看哪些">${[['all', '全部'], ['mine', '有的'], ['miss', '還沒有']].map(([k, t]) => html`<button aria-pressed=${few === k} onClick=${() => setFew(k)}>${t}</button>`)}</div>`}${body[tab]()}</section>
    ${open?.who && html`<${Person} st=${st} up=${up} say=${say} g=${g} id=${open.who} go=${go} setFit=${setFit} onClose=${() => setOpen(null)} />`}
    ${open?.crew && html`<${Mate} st=${st} rw=${rw} m=${rw.crew.all.find(c => c.id === open.crew)} onClose=${() => setOpen(null)} />`}
    ${f && html`<${Sheet} title=${f.name} onClose=${() => setOpen(null)}><div class="den" style=${`background:linear-gradient(${f.bg[0]},${f.bg[1]})`}><${Foe} id=${f.id} size=${230} live /></div><p>${f.note}</p><${Quote} who=${f.name}>${f.say}<//><p>戰利品：<b>${f.loot}</b></p><p class="soft">${f.weak ? `弱點是${MUSCLES[f.weak]}。` : '隊伍魔王，比有沒有來。'}</p><//>`}
    ${a && html`<${Sheet} title=${a.name} onClose=${() => setOpen(null)}><${Card} a=${a} on full /><p>${a.text}</p><div class="row wrap"><button class="btn" onClick=${() => { const off = st.show === a.id; up(s => { s.show = off ? '' : a.id; }); say(off ? '收起來了' : '朋友打開你的頁面就看得到'); }}>${st.show === a.id ? '不展示了' : '展示給朋友看'}</button><button class="btn alt" onClick=${() => send(a, say)}>分享或存成圖片</button></div><//>`}`;
}
