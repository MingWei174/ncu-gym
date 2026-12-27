import { CROWNS, EVERS, WHOLES } from './gifts.js';
import { OATHS } from './seven.js';
import { SIGNS } from './signs.js';
// 稱號：比成就難拿很多，朋友看得到。戴上以後名字旁邊有名牌，角色四周有特效
// rank 1 稀有、2 史詩、3 傳說、4 星座、5 尊爵、6 收齊、7 永恆。[代號, 名稱, 等級, 怎麼拿到, 單位, 門檻, 現在到哪, 特效, 兩個主色]
const ROWS = [
  ['dawnk', '晨光使者', 1, '早上十點以前練，累積 25 天', '天', 25, f => f.early, 'sun', ['#FFC057', '#FF8A5C']],
  ['nightk', '夜行者', 1, '晚上七點以後練，累積 60 天', '天', 60, f => f.night, 'fly', ['#7FE3A1', '#2F6E8E']],
  ['walkk', '行路人', 1, '累積走 600,000 步', '步', 6e5, f => f.steps, 'leaf', ['#8FDB6E', '#3BA776']],
  ['chefk', '營養管家', 1, '記下當天吃了什麼，累積 200 天', '天', 200, f => f.food, 'steam', ['#FFD98A', '#E88A4B']],
  ['ghostk', '空場獵人', 1, '重訓室很空的時候入場 50 次', '次', 50, f => f.quiet, 'bubble', ['#A6E4F5', '#4C86D9']],
  ['penk', '生活作家', 1, '寫滿 150 天日記', '天', 150, f => f.diary, 'paper', ['#F7C6DA', '#C95CA0']],
  ['cratek', '開箱大師', 1, '打開 120 個寶箱', '個', 120, f => f.opened, 'coin', ['#FFD36B', '#C9822A']],
  ['ironk', '鋼鐵之軀', 2, '總共舉起 500,000 公斤', '公斤', 5e5, f => f.volume, 'spark', ['#C9D2E6', '#5E6E96']],
  ['huntk', '魔王獵人', 2, '打贏 80 隻魔王', '隻', 80, f => f.boss, 'flame', ['#C98BFF', '#6A2FB8']],
  ['hexk', '六邊形戰士', 2, '六個部位都累積練滿 200 組', '個部位', 6, f => Object.values(f.part).slice(0, 6).filter(n => n >= 200).length, 'hexa', ['#6FE3E0', '#2A7FD0']],
  ['breakk', '極限突破', 2, '刷新紀錄 150 次', '次', 150, f => f.pr, 'bolt', ['#FFE36B', '#F08A24']],
  ['crewk', '小隊長', 2, '小隊有 36 隻', '隻', 36, f => f.crew, 'acorn', ['#F6B45A', '#B8652A']],
  ['stylek', '時尚主編', 2, '擁有 70 件服裝、姿勢和毛色', '件', 70, f => f.closet, 'confet', ['#FF9AC4', '#9A5BE0']],
  ['footk', '萬里長征', 2, '一天走滿 10,000 步，累積 120 天', '天', 120, f => f.tenk, 'petal', ['#FFC2D6', '#E8658F']],
  ['skyk', '布景大師', 2, '擁有 15 張會動的背景', '張', 15, f => f.skies, 'ribbon', ['#7CC8F5', '#FF8FB0']],
  ['yeark', '不滅之火', 3, '連續 40 週都有練', '週', 40, f => f.streak, 'fire', ['#FFD24A', '#F0402A']],
  ['tonk', '百萬噸位', 3, '總共舉起 1,000,000 公斤', '公斤', 1e6, f => f.volume, 'meteor', ['#8FB8FF', '#3A2FA8']],
  ['legk', '兩百日傳說', 3, '累積練 200 天', '天', 200, f => f.days, 'halo', ['#FFE9A3', '#E0A21F']],
  ['kingk', '魔王終結者', 3, '打贏過 24 種魔王，而且一共打贏 200 隻', '隻', 200, f => (f.foes.size < 24 ? Math.min(199, f.boss) : f.boss), 'dragon', ['#FF7A6B', '#7A1430']],
  ['heartk', '患難與共', 3, '跟隊友一起打贏 24 次魔王', '次', 24, f => f.team, 'aurora', ['#7FF0C8', '#9A6BFF']],
  ['worldk', '世界之盾', 3, '跟大家打贏世界魔王，累積 24 個階段', '階段', 24, f => f.world, 'shield', ['#8FE0FF', '#2F6FE0']],
  ['secretk', '隱藏賞獵人', 3, '抽到 5 種不同的隱藏賞', '種', 5, f => f.secrets, 'prism', ['#FFFFFF', '#8A5FE8']],
  // ---- 第二批 ----
  ['sweetk', '甜度剛好', 1, '熱量剛剛好，累積 60 天', '天', 60, f => f.fits, 'candy', ['#FFB3D1', '#F0609A']],
  ['pairk', '最佳搭檔', 1, '跟好友約好一起練，累積 20 天', '天', 20, f => f.pairs, 'heart', ['#FF9DB8', '#E8457A']],
  ['restk', '休息大師', 1, '沒有練的日子也寫日記，累積 60 天', '天', 60, f => f.lazy, 'cloud', ['#CFE6FF', '#7C9BE0']],
  ['owlk', '貓頭鷹', 1, '晚上九點以後練，累積 40 天', '天', 40, f => f.late, 'moon', ['#FFE9A0', '#5A5FC0']],
  ['guestk', '鎮上的熟面孔', 1, '參觀朋友的小鎮，累積 60 天', '天', 60, f => f.visits, 'lamp', ['#FFC36B', '#E8653A']],
  ['bloomk', '花園主人', 1, '在路邊種滿 2,000 朵花', '朵', 2e3, f => f.flowers, 'bfly', ['#FFC0E0', '#9A7BFF']],
  ['beatk', '心跳製造機', 1, '有氧累積 2,000 分鐘', '分鐘', 2e3, f => f.cardio, 'beat', ['#FF7A8A', '#D92C4E']],
  ['shoek', '鞋櫃爆滿', 1, '擁有 20 雙鞋', '雙', 20, f => f.slots.feet, 'steps', ['#FFD08A', '#C97A3E']],
  ['cutek', '可愛擔當', 1, '擁有 40 件可愛風的配件', '件', 40, f => f.cute, 'bow', ['#FFB8DA', '#C79BFF']],
  ['posek', '鏡頭寵兒', 1, '會 30 種姿勢', '種', 30, f => f.slots.pose, 'flash', ['#A9DCFA', '#3F8FD6']],
  ['airyk', '雲端漫步', 2, '一週裡有 4 天蛋白質吃夠，又走滿 6,000 步，累積 12 週', '週', 12, f => f.airy, 'feath', ['#FFFFFF', '#5E97E0']],
  ['zook', '動物園園長', 2, '買到或抽到 15 個夥伴', '個', 15, f => f.pals, 'paws', ['#F9C58A', '#A8683A']],
  ['tourk', '環島達人', 2, '收集 60 座地標', '座', 60, f => f.marks, 'comp', ['#FFE08A', '#2F8E8A']],
  ['tidek', '深海呼吸', 2, '訓練累積 200 小時', '小時', 200, f => f.hours, 'wave', ['#7FE3F0', '#2A6FD0']],
  ['songk', '週週滿分', 2, '三個週任務全部完成，累積 26 週', '週', 26, f => f.full, 'note', ['#FFB3E0', '#7A5BE8']],
  ['fourk', '四季如常', 2, '春、夏、秋、冬各練滿 20 次', '季', 4, f => f.season.filter(n => n >= 20).length, 'four', ['#FFE3A0', '#7CC8F5']],
  ['gearsk', '器材博士', 2, '做過 80 種不同的動作', '種', 80, f => f.kinds, 'gear', ['#D3DAE8', '#7A88A8']],
  ['corek', '核心引力', 2, '核心累積練 600 組', '組', 600, f => f.part.core, 'planet', ['#FFC98A', '#6A4FD0']],
  ['mayork', '大鎮長', 2, '擁有 30 座裝飾和大型建築', '座', 30, f => f.goods, 'firew', ['#FFD36B', '#FF6B8A']],
  ['balk', '剛剛好的人', 2, '蛋白質吃夠，熱量也剛剛好，累積 100 天', '天', 100, f => f.both, 'koi', ['#FF9A6A', '#5AC8D8']],
  ['starrk', '追星的人', 2, '收集 40 件星座限定', '件', 40, f => f.stars, 'galaxy', ['#BFA8FF', '#3A2FA8']],
  ['squadk', '松鼠總司令', 3, '小隊有 120 隻', '隻', 120, f => f.crew, 'parade', ['#FFD08A', '#C9622A']],
  ['islek', '福爾摩沙', 3, '收集 100 座地標', '座', 100, f => f.marks, 'isle', ['#8FE8C0', '#1E8E7A']],
  ['phoek', '燒不完的人', 3, '連續 52 週都有練', '週', 52, f => f.streak, 'phoen', ['#FFC24A', '#FF5A2A']],
  ['platek', '三百天的年輪', 3, '累積練 300 天', '天', 300, f => f.days, 'plate', ['#FFE3A0', '#B0762A']],
  ['nightmk', '惡夢終結', 3, '三十二種魔王都打贏過', '種', 32, f => f.foes.size, 'crown', ['#D9A6FF', '#4A1E8A']],
  ['rainbk', '彩虹的盡頭', 3, '抽到 10 種不同的隱藏賞', '種', 10, f => f.secrets, 'rainb', ['#FFF3C0', '#FF8FB0']],
  ['lovek', '形影不離', 3, '跟好友約好一起練，累積 60 天', '天', 60, f => f.pairs, 'rose', ['#FFB3C6', '#C92A5A']],
  ['quakek', '大地會記得', 3, '總共舉起 3,000,000 公斤', '公斤', 3e6, f => f.volume, 'quake', ['#FFC08A', '#B0452A']],
  ['florak', '十二花神', 3, '每月松果箱的十二盞花燈全部點亮', '盞', 12, f => f.flora, 'flora', ['#FFD0E0', '#5FB87A']],
  // ---- 學生會扭蛋的大獎 ----
  ['freshk', '新鮮的肝', 2, '學生會扭蛋第 1 輪的大獎', '個', 1, f => +f.had.has('freshk'), 'liver', ['#FF8FA3', '#C93A5A']],
  ['rainyk', '雨神的同學', 2, '學生會扭蛋第 6 輪的大獎', '個', 1, f => +f.had.has('rainyk'), 'rainy', ['#9AD0F2', '#3F6FA8']],
  ['ncuk', '中央人', 3, '學生會扭蛋第 12 輪的大獎', '個', 1, f => +f.had.has('ncuk'), 'ncu', ['#FFD36B', '#7A3B9A']],
  // ---- 從大家抱怨中大的話變來的 ----
  ['postk', '發脆代表', 1, '連續 40 天都寫日記', '天', 40, f => f.wrote, 'posts', ['#E9E4F5', '#4A4466']],
  ['noodk', '拉麵小股東', 1, '吃過 50 次麵', '次', 50, f => f.noodle, 'ramen', ['#FFC98A', '#D8382E']],
  ['parkk', '車位獵人', 2, '累積走 1,000,000 步', '步', 1e6, f => f.steps, 'moped', ['#9AD0F2', '#2F6BC4']],
  ['bookk', '末代書房讀者', 2, '考試週也有練，累積 8 週', '週', 8, f => f.exam, 'books', ['#F2D9A8', '#8A5A3A']],
  ['soonk', '快好了', 2, '松鼠鎮一共蓋過 360 棟房子', '棟', 360, f => f.built, 'crane', ['#FFD36B', '#E88A24']],
  ['carek', '我自己 care', 3, '同一天有練、蛋白質吃夠、熱量也剛剛好，累積 60 天', '天', 60, f => f.cared, 'care', ['#FF9AB8', '#7A3B9A']],
  ['godk', '中央神人', 3, '拿到 160 個成就', '個', 160, f => f.medals, 'godly', ['#FFE9A0', '#8A4FE0']],
  ['wholek', '走透透', 3, '收集 130 座地標', '座', 130, f => f.marks, 'train', ['#8FD3FF', '#E2574C']],
  // ---- 每日登入 ----
  ['dailyk', '天天見', 1, '連續登入 21 天', '天', 21, f => f.login.best, 'calen', ['#FFC46B', '#E8653A']],
  ['fullk', '全勤之神', 2, '一整個月每天都登入，累積 3 個月', '個月', 3, f => f.login.full, 'punch', ['#9AE3B0', '#2F8E6A']],
  ['sunk', '三百六十五個早安', 3, '累積登入 365 天', '天', 365, f => f.login.total, 'sunup', ['#FFD36B', '#F0703A']],
  // ---- 高級特效：中大學生才懂的六句話，三個靠自己，三個在學生會扭蛋 ----
  ['studyk', '你撐得比管院書房還久', 3, '連續登入 100 天', '天', 100, f => f.login.best, 'bookrm', ['#FFD9A0', '#7A4A2E']],
  ['ihousk', '跟iHouse一樣意義不明', 3, '解開 20 個隱藏成就', '個', 20, f => f.hush, 'glitch', ['#6FF0E0', '#E05AD8']],
  ['ballk', '想跟校長約打球', 3, '跟好友約好一起練，累積 30 天', '天', 30, f => f.pairs, 'hoops', ['#FFB054', '#C9482A']],
  ['sweetc', '這課又涼又甜', 3, '學生會扭蛋第 2 輪', '個', 1, f => +f.had.has('sweetc'), 'icecr', ['#BFF3FF', '#FF9AC8']],
  ['wokk', '鼎記還在輸出', 3, '學生會扭蛋第 3 輪', '個', 1, f => +f.had.has('wokk'), 'wok', ['#FFC23C', '#D8382E']],
  ['failk', '全部死當明年見 !', 3, '學生會扭蛋第 8 輪', '個', 1, f => +f.had.has('failk'), 'fail', ['#FF6A6A', '#5A1440']],
  // ---- 畢聯會扭蛋 ----
  ['credk', '還差兩學分', 2, '畢聯會扭蛋第 2 輪的大獎', '個', 1, f => +f.had.has('credk'), 'lack2', ['#FFC76B', '#B4622A']],
  ['hirek', '錄取通知', 3, '畢聯會扭蛋第 4 輪的大獎', '個', 1, f => +f.had.has('hirek'), 'offer', ['#FFD98A', '#34507F']],
  ['bellk', '下課鐘響了', 3, '畢聯會扭蛋第 8 輪的大獎', '個', 1, f => +f.had.has('bellk'), 'bell', ['#FFD36B', '#A8642A']],
  ['gradk', '把青春留在中大', 5, '畢聯會扭蛋的特別獎', '個', 1, f => +f.had.has('gradk'), 'gradk', ['#FFE27A', '#6A35A0']],
  // ---- 成為小行星 ----
  ['satk', '排隊看過土星的人', 3, '成為小行星第 1 輪的大獎', '個', 1, f => +f.had.has('satk'), 'ringd', ['#FFE0A0', '#8A5A3A']],
  ['namek', '替星星取過名字', 3, '成為小行星第 11 輪的大獎', '個', 1, f => +f.had.has('namek'), 'chart', ['#FFD9A8', '#7A3A5E']],
  ['silek', '雜訊裡還在聽的人', 3, '成為小行星第 8 輪的大獎', '個', 1, f => +f.had.has('silek'), 'hiss', ['#BFCBE6', '#3A4258']],
  ['gotk', '收到，請回答', 3, '成為小行星第 10 輪的大獎', '個', 1, f => +f.had.has('gotk'), 'reply', ['#5FF0A8', '#0E5A5A']],
  ['asterk', '以我為名的小行星', 5, '成為小行星的特別獎', '個', 1, f => +f.had.has('asterk'), 'asterk', ['#FFE27A', '#4A3AC4']],
  ['eachk', '在各自的軌道上發光', 6, '成為小行星十二輪全部集滿，阿粗、小依、稱號和其中一張背景都收到', '樣', 16, f => Math.min(12, f.eras.radio) + ['acu', 'yiyi', 'asterk'].filter(id => f.had.has(id)).length + +['borbi', 'bpape'].some(id => f.had.has(id)), 'eachs', ['#FFE9A8', '#5A3AE0']],
  // ---- 中大這幾年的梗：不點名任何人 ----
  ['hourk', '時數是真的', 2, '訓練累積 120 小時', '小時', 120, f => f.hours, 'hours', ['#BFE3FF', '#3F7FC4']],
  ['gluek', '收據黏貼組長', 2, '在商店花掉 150,000 金幣', '金幣', 15e4, f => f.spent, 'recpt', ['#FFE9A8', '#C98A3E']],
  ['nosuk', '拒絕往來戶', 2, '記的東西裡連續 45 天沒有炸物和含糖飲料', '天', 45, f => f.clean, 'nope', ['#9AE8FF', '#3F6FD0']],
  // ---- 練、蓋、吃 ----
  ['repk', '十萬下', 3, '總共做滿 100,000 下', '下', 1e5, f => f.reps, 'count', ['#FFD36B', '#8A3FD0']],
  ['fusek', '合成狂人', 2, '在鎮上合成 400 次', '次', 400, f => f.fused, 'fuse', ['#FFD08A', '#E8653A']],
  ['vegk', '菜市場常客', 1, '記下蔬菜或水果 200 次', '次', 200, f => f.green, 'veggi', ['#BFE88A', '#4FA552']],
  // ---- 星座神祕賞：集滿一個星座的八件才看得到名字 ----
  ...Object.values(SIGNS).map(s => [`z${s.id}`, s.title, 4, `集滿${s.name}神祕賞的八件限定`, '件', 8, f => f.lit[s.id], 'sign', [s.bg[2], s.bg[1]], s.id]),
  ...CROWNS,   // 石破花開的四十八個：本身就是獎品，不另外送鑽石
  ...WHOLES,   // 一個月的十八樣全部收齊，兩池各十二個
  ...EVERS,   // 十二個月都收齊，兩池各一個
  ...OATHS,   // 七宗罪和七美德的三十一個，在 seven.js
  ['zodik', '黃道之主', 5, '十二個星座全部集滿', '個', 12, f => f.signs, 'zodiac', ['#FFE9A8', '#8A5BE8']],
];
export const RANK = ['', '稀有', '史詩', '傳說', '星座', '尊爵', '收齊', '永恆'], GEMS = [0, 15, 25, 50, 40, 300, 300, 1200];
// sign：哪個星座的。還沒拿到以前，名字是隱藏的
export const TITLES = ROWS.map(([id, name, rank, how, unit, goal, get, fx, ink, sign, m]) => ({ id, name, rank, how, unit, goal, get, fx, ink, sign, m, gem: m == null || rank === 6 ? GEMS[rank] : 0 }));
export const titleOf = id => TITLES.find(t => t.id === String(id || '').split('.')[0]) || null;
