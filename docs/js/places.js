// 每個功能在哪：阿鐵帶路用的清單。新增功能就在 ROWS 加一行。怎麼走過去、怎麼圈起來在 tour.js
// 代號｜名稱｜怎麼問會對到｜怎麼走。side 右邊的按鈕、nav 下面的選單、view 切換鈕、fair 抽獎的分頁、who 商店的對象、see 停在那裡圈起來；一個字的是固定的按鈕
const ROWS = `
add｜記一組｜記(一|這)?組|記錄?(訓練|重量)|怎麼記|加號｜add
plan｜今天的課表｜今天.{0,3}課表|^課表在｜nav:訓練 view:今天
tpl｜自己排的課表｜(自訂|自己排|我的).{0,1}課表|存課表｜nav:訓練 view:我的課表 see:自己排一份
follow｜跟著果果做｜跟著(果果)?做|徒手|伸展|瑜伽|暖身｜nav:訓練 view:跟著做
grow｜進步曲線｜進步曲線|最大重量|1 ?RM|卡關提醒｜nav:訓練 view:進步
wish｜臨時改課表｜(改|換|重排).{0,3}課表|臨時｜nav:訓練 view:今天 see:臨時改課表
tell｜一句話記整次｜一句話|整次.{0,2}記｜nav:訓練 view:今天 see:一句話記整次
past｜改以前的紀錄｜(改|刪|補|換日期).{0,8}(紀錄|記錄|以前|昨天)|(以前|過去|之前).{0,4}(紀錄|記錄)｜nav:紀錄 view:明細
charts｜訓練圖表｜圖表|統計|長條圖｜nav:紀錄 view:圖表
parts｜練了哪些部位｜哪些部位|部位.{0,3}(圖|統計)｜nav:紀錄 view:部位
crowd｜現在的人潮｜人潮|人數|幾個人｜nav:人潮 view:現在
free｜我的空堂和課表匯入｜空堂|功課表|選課|匯入.{0,3}課表|貼.{0,2}課表｜nav:人潮 view:我的空堂
days｜這幾天什麼時候去｜什麼時候去|人潮預測|趨勢｜nav:人潮 view:這幾天
queue｜排隊回報｜排隊|回報｜nav:人潮 view:排隊回報
food｜記吃的｜(記|找|加).{0,4}(吃的|餐|食物|飲食|熱量|蛋白質)|條碼|營養標示｜nav:身體 view:每一天 see:找食物
foodg｜飲食圖表｜(飲食|熱量|蛋白質|碳水|脂肪).{0,4}(圖|趨勢)｜nav:身體 view:飲食圖表
inbody｜登錄身體｜登錄|inbody|體脂|圍度|(記|登|填|改).{0,4}體重｜nav:身體 view:登錄身體
shape｜體態變化｜體態|體重.{0,4}(變化|圖|曲線)｜nav:身體 view:體態變化
mine｜專屬規劃｜專屬規劃|12 ?週|十二週｜nav:身體 view:專屬規劃
friends｜好友｜好友|朋友|邀請碼|聊天｜nav:好友 view:好友
team｜隊伍｜組隊|隊伍(?!魔王)｜nav:好友 view:隊伍
rank｜排行榜｜排行|排名｜nav:好友 view:排行
acct｜帳號和登入｜登入(?!獎)|登出|帳號|同步|換手機｜nav:好友 view:帳號
moves｜動作示範｜示範|動作(庫|教學|頁)|怎麼做動作｜side:動作 view:依部位
gear｜依器材找動作｜(器材|機器|機台).{0,6}(動作|怎麼用|能練)｜side:動作 view:依器材
did｜我做過的動作｜(做|練)過.{0,4}動作｜side:動作 view:我做過的
learn｜觀念｜觀念|楷教練|知識｜side:觀念 view:新手
steps｜活動總覽｜活動總覽|(步數|活動|距離).{0,4}(總覽|圖表|變化)|從第一天.{0,4}(步數|活動)｜side:散步 view:活動 see:從第一天
walk｜步數和健康 App｜步數|散步|走路|健康 ?app|活動紀錄｜side:散步 view:活動 see:讀健康
pots｜花盆｜花盆|種子|種花|拔起來｜side:散步 view:花盆
crew｜松鼠小隊｜小隊｜side:散步 view:小隊
diary｜日記｜日記|心情｜side:散步 view:日記
boss｜本週魔王｜魔王|打怪｜side:魔王 view:這週
chest｜寶箱｜寶箱|開箱｜side:魔王 view:寶箱
world｜世界魔王｜世界魔王｜side:魔王 view:世界魔王
teamb｜隊伍魔王｜隊伍魔王｜side:魔王 view:隊伍魔王
loot｜戰利品｜戰利品｜side:魔王 view:戰利品
shop｜換衣服｜商店|換裝|穿搭|衣服|配件|買東西｜side:商店 view:穿搭
pose｜換姿勢｜(換|改|學|買|用|設定|我的|選).{0,4}姿勢|姿勢在｜side:商店 view:姿勢
dog｜換角色｜換.{0,3}(角色|夥伴|狗)|角色在｜side:商店 view:角色
bg｜換背景｜背景｜side:商店 view:背景
stick｜貼圖｜貼圖｜side:商店 view:貼圖
land｜買建築和裝飾｜(買|蓋|放).{0,4}(建築|裝飾|房子)|裝飾小鎮｜side:商店 who:松鼠鎮 view:大型建築
theme｜換小鎮主題｜主題|(換|改).{0,3}(地圖|小鎮)｜side:商店 who:松鼠鎮 view:主題
earn｜怎麼賺金幣鑽石｜(賺|拿|存|哪來).{0,4}(金幣|鑽石|錢)|(金幣|鑽石).{0,8}(賺|來|拿|怎麼)｜side:商店 view:怎麼賺
swap｜鑽石換金幣｜鑽石.{0,3}換|換金幣｜side:商店 see:換金幣
ai｜換 AI 助理｜換.{0,4}助理|助理.{0,4}換｜side:問 see:換一隻當助理
feats｜成就｜成就｜side:成就 view:成就
login｜每日登入獎勵｜每日登入|登入獎勵|簽到｜side:成就 view:成就 see:看獎勵
seven｜罪與德｜七宗罪|七美德|罪與德｜side:成就 view:罪與德
title｜稱號｜稱號|名牌｜side:成就 view:稱號
recap｜回顧｜回顧|分享圖|總共.{0,4}(練|玩|抽)｜side:回顧 view:回顧
dex｜圖鑑｜圖鑑｜side:圖鑑 view:角色
mark｜地標｜地標｜side:圖鑑 view:地標
dome｜天文台｜天文台|星宮|十二座建築｜map:校園右上角
zcity｜松果新城｜松果新城|新城|圓環|大型建築.{0,3}區｜map:左邊
zport｜松果港｜松果港|港口|碼頭|燈塔｜map:右下角
zlulin｜鹿林星城｜鹿林星城|星城|熱氣球｜map:右上角
zgate｜中央大學正門｜正門|校門口?｜map:校園左下
zback｜後門宵夜街｜後門|宵夜街|夜市｜map:校園左邊
zisle｜台灣與離島模型園區｜台灣與離島模型園區|模型園?區|園區|(台灣|離島)區｜map:右邊
ride｜換列車、車站和車子｜(換|選|改|設定).{0,6}(列車|車站|機場|捷運|高鐵|火車|車子|塗裝)|車庫｜side:商店 who:松鼠鎮 view:交通
zair｜松果國際機場｜松果國際機場|機場|飛機｜map:上面
zrail｜松果車站｜松果車站|火車|車站|台鐵｜map:下面
zhsr｜高鐵松果站｜高鐵松果站|高鐵｜map:下面，車站前面
zmrt｜捷運｜捷運｜map:校園外面那一圈
art｜插圖｜插圖｜side:圖鑑 view:插圖
show｜重看動畫｜(重看|再看|回看).{0,4}動畫|動畫.{0,4}(重看|再看)|^動畫在|短片｜side:圖鑑 view:動畫
house｜合成房子｜合成|房子.{0,4}(升級|合)｜side:圖鑑 view:房子
duet｜石破花開｜石破花開|石曜辰|花令月|星廊|秘境｜strip fair:石破花開
luxe｜月奢華松果箱｜月奢華松果箱|月奢華|奢華|典藏賞|珠寶櫃|尊爵會員｜strip fair:月奢華
fair｜松果賞｜松果賞｜strip fair:松果賞
star｜星座賞｜星座.{0,2}賞|神祕賞|星座抽｜strip fair:神祕賞
union｜學生會扭蛋｜學生會|扭蛋｜strip fair:學生會
alumn｜畢聯會扭蛋｜畢聯會｜strip fair:畢聯會
radio｜成為小行星｜小行星|收訊號|飛鼠號|觀測日誌|阿粗|小依｜strip fair:成為小行星
pine｜每月松果箱｜松果箱｜strip fair:松果箱
more｜設定｜設定｜set
sound｜聲音和動畫開關｜聲音|音效|靜音|(關|開).{0,3}動畫|動畫.{0,3}(關|開)｜set see:聲音和動畫
gym｜換健身房和器材｜(換|加|改|設定).{0,4}(健身房|器材)｜set see:健身房
install｜裝成 App｜(裝|加).{0,5}(app|主畫面|桌面)｜set see:裝成 App
backup｜備份｜備份|匯出|匯入紀錄｜set see:存成檔案
quest｜本週任務｜任務｜slip see:本週任務
report｜成果報告｜報告|做成圖片｜slip see:成果報告`;
export const PLACES = ROWS.trim().split('\n').map(r => r.split('｜')).map(([id, name, find, path]) => ({ id, name, find: new RegExp(find, 'i'), path: path.split(' ').reduce((a, w) => (/^[a-z]+(:|$)/.test(w) ? [...a, w] : [...a.slice(0, -1), `${a.at(-1)} ${w}`]), []).map(w => w.split(':')) }));
export const PLACE = Object.fromEntries(PLACES.map(p => [p.id, p]));
// 在哪，寫成一句話
export const FIX = { add: '右下角的 ＋', set: '左上角金幣旁邊的齒輪', slip: '左下角那張今天的紙條', strip: '左上角的抽獎票' }, SAYS = { map: t => `地圖${t}`, side: t => `右邊的「${t === '問' ? '問' : t}」`, nav: t => `下面選單的「${t}」`, view: t => `上面切到「${t}」`, fair: t => `上面選「${t}」`, who: t => `右上切到「${t}」`, see: t => `找「${t}」` };
export const wayTo = id => PLACE[id].path.map(([k, t]) => (t ? SAYS[k](t) : FIX[k])).join('，');
const ASKS = /在哪|哪裡|哪邊|哪一頁|找不到|帶我|要去哪|怎麼(打開|開|進|去|找|看|用|弄|設|改|換|匯|備|加|登|抽|買|存|分享|蓋|合|搬|刪|補|連|記|關|調|賺|拿)|打開|開啟/;
// 他在問哪個功能；不是在問功能就是空的。對到的字越長越準
export function findPlace(q) { if (!ASKS.test(q)) return ''; let top = 0, id = ''; for (const p of PLACES) { const n = q.match(p.find)?.[0].length || 0; if (n > top) { top = n; id = p.id; } } return id; }
export const isPlace = id => id in PLACE, nameAt = id => PLACE[id].name;
