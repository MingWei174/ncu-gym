import { SIGNS } from './signs.js';
// 稱號：比成就難拿很多，朋友看得到。戴上以後名字旁邊有名牌，角色四周有特效
// rank 1 稀有、2 史詩、3 傳說、4 星座、5 尊爵。[代號, 名稱, 等級, 怎麼拿到, 單位, 門檻, 現在到哪, 特效, 兩個主色]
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
  ['kingk', '魔王終結者', 3, '二十四種魔王都打贏過，而且一共打贏 200 隻', '隻', 200, f => (f.foes.size < 24 ? Math.min(199, f.boss) : f.boss), 'dragon', ['#FF7A6B', '#7A1430']],
  ['heartk', '患難與共', 3, '跟隊友一起打贏 24 次魔王', '次', 24, f => f.team, 'aurora', ['#7FF0C8', '#9A6BFF']],
  ['worldk', '世界之盾', 3, '跟大家打贏世界魔王，累積 24 個階段', '階段', 24, f => f.world, 'shield', ['#8FE0FF', '#2F6FE0']],
  ['secretk', '隱藏賞獵人', 3, '抽到 5 種不同的隱藏賞', '種', 5, f => f.secrets, 'prism', ['#FFFFFF', '#B08CFF']],
  // ---- 星座神祕賞：集滿一個星座的八件才看得到名字 ----
  ...Object.values(SIGNS).map(s => [`z${s.id}`, s.title, 4, `集滿${s.name}神祕賞的八件限定`, '件', 8, f => f.lit[s.id], 'sign', [s.bg[2], s.bg[1]], s.id]),
  ['zodik', '黃道之主', 5, '十二個星座全部集滿', '個', 12, f => f.signs, 'zodiac', ['#FFE9A8', '#8A5BE8']],
];
export const RANK = ['', '稀有', '史詩', '傳說', '星座', '尊爵'], GEMS = [0, 15, 25, 50, 40, 300];
// sign：哪個星座的。還沒拿到以前，名字是隱藏的
export const TITLES = ROWS.map(([id, name, rank, how, unit, goal, get, fx, ink, sign]) => ({ id, name, rank, how, unit, goal, get, fx, ink, sign, gem: GEMS[rank] }));
export const titleOf = id => TITLES.find(t => t.id === String(id || '').split('.')[0]) || null;
