// 靜態資料：部位、器材、動作庫、課表骨架、食物。想加動作或改課表，改這個檔就好。

export const MUSCLES = { chest: '胸', back: '背', legs: '腿', shoulder: '肩', arms: '手臂', core: '核心', cardio: '心肺' };

// 松鼠鎮：練哪個部位蓋哪種房子。顏色也用在記錄表單的部位按鈕
export const HALL = {
  chest: ['臥推館', '#E2574C'], back: ['攀岩塔', '#4C86D9'], legs: ['腿力神殿', '#3BA776'], shoulder: ['扛水塔', '#E0A21F'],
  arms: ['打鐵舖', '#D9782F'], core: ['瑜伽館', '#2FB0A6'], cardio: ['風車', '#E878A6'], tree: ['橡樹', '#5FB169'], kcal: ['暖胃小館', '#9B7BD8'], guild: ['學生會館', '#C9489A'], gradh: ['畢聯會館', '#6A35A0'], radioh: ['飛鼠號地面站', '#2F8E8A'], onyxh: ['曜辰殿', '#4A3FA8'], bloomh: ['令月閣', '#E07FA8'],
};

export const EQUIP = {
  rack: '槓鈴架（臥推／深蹲）', smith: '史密斯機', db: '啞鈴＋訓練椅', cable: 'Cable 滑輪機', mat: '墊上空間', bar: '單槓／雙槓',
  assist: '單／雙槓重量輔助訓練機', lat: '滑輪下拉機', row: '坐姿划船機', chest: '坐姿胸推機', fly: '蝴蝶機', shoulder: '肩推機',
  legpress: '腿推機', hack: '哈克深蹲機', legext: '腿伸展機', legcurl: '腿彎舉機', hip: '髖外展／內收機', glute: '臀推機', calf: '提踵機', back45: '羅馬椅', ab: '腹部訓練機', curl: '二頭彎舉機', tri: '三頭訓練機', band: '彈力帶／彈力圈',
  trap: '六角槓', kb: '壺鈴', latm: '側平舉機', hirow: '高拉背機', dipm: '坐姿撐體機', pend: '鐘擺深蹲機', kickm: '後踢機', lowb: '下背伸展機', twist: '轉體機', trx: '懸吊訓練帶', wheel: '健腹輪', swiss: '抗力球', ball: '藥球', plyo: '跳箱',
  tread: '跑步機', bike: '健身車', ellip: '橢圓機', rower: '划船機（有氧）', stair: '登階機', airb: '風扇車', ski: '滑雪機', sled: '雪橇', rope: '戰繩', jumpr: '跳繩',
};

// 用插銷選重量片的機器：旁邊通常有小加重
export const STACK = ['cable', 'lat', 'row', 'chest', 'fly', 'shoulder', 'legpress', 'legext', 'legcurl', 'hip', 'glute', 'calf', 'ab', 'curl', 'tri', 'latm', 'dipm', 'kickm', 'lowb', 'twist'];

// 中大重訓室：只預選有根據的器材（官網場館介紹的文字與照片、實際用過的），其他到現場再勾
export const NCU_EQUIP = ['rack', 'db', 'cable', 'mat', 'bar', 'assist', 'lat', 'legext', 'legcurl', 'tread', 'bike'];

// 重量怎麼記：kg 總重｜db 單支啞鈴｜bw 徒手（數字 = 額外負重）｜as 輔助重量（越少越強）｜sec 秒｜min 分鐘
// 欄位：id, 名稱, 動作模式, 主要部位, 次要部位, 器材, 多關節 c／單關節 i／有氧 t, 重量記法
const ROWS = `
bench,槓鈴臥推,push,chest,shoulder arms,rack,c,kg
dbbench,啞鈴臥推,push,chest,shoulder arms,db,c,db
incdb,上斜啞鈴臥推,push,chest,shoulder arms,db,c,db
chestpress,坐姿胸推,push,chest,shoulder arms,chest,c,kg
smithbench,史密斯臥推,push,chest,shoulder arms,smith,c,kg
dip,雙槓撐體,push,chest,shoulder arms,bar,c,bw
pushup,伏地挺身,push,chest,shoulder arms,mat,c,bw
incbb,上斜槓鈴臥推,push,chest,shoulder arms,rack,c,kg
incsmith,史密斯上斜臥推,push,chest,shoulder arms,smith,c,kg
incm,上斜胸推機,push,chest,shoulder arms,chest,c,kg
assdip,輔助雙槓撐體,push,chest,shoulder arms,assist,c,as
flym,蝴蝶機夾胸,fly,chest,,fly,i,kg
cablefly,Cable 夾胸,fly,chest,,cable,i,kg
dbfly,啞鈴飛鳥,fly,chest,,db,i,db
lowfly,Cable 由下往上夾胸,fly,chest,shoulder,cable,i,kg
ohp,槓鈴肩推,press,shoulder,arms,rack,c,kg
dbohp,坐姿啞鈴肩推,press,shoulder,arms,db,c,db
shoulderm,機械肩推,press,shoulder,arms,shoulder,c,kg
smithohp,史密斯肩推,press,shoulder,arms,smith,c,kg
lateral,啞鈴側平舉,side,shoulder,,db,i,db
cablelat,Cable 側平舉,side,shoulder,,cable,i,kg
seatlat,坐姿啞鈴側平舉,side,shoulder,,db,i,db
pike,屈體倒立伏地挺身,,shoulder,arms chest,mat,c,bw
bandext,彈力帶外旋,,shoulder,back,band,i,bw
facepull,Cable 面拉,rear,shoulder,back,cable,i,kg
rearfly,俯身啞鈴飛鳥,rear,shoulder,back,db,i,db
rearm,反向蝴蝶機,rear,shoulder,back,fly,i,kg
cablerear,Cable 後三角,rear,shoulder,back,cable,i,kg
shrug,啞鈴聳肩,trap,shoulder,back,db,i,db
smithshrug,史密斯聳肩,trap,shoulder,back,smith,i,kg
neck,槓片點頭（練脖子）,,shoulder,,mat,i,kg
latpull,滑輪下拉,pulldown,back,arms,lat,c,kg
asspull,輔助引體向上,pulldown,back,arms,assist,c,as
pullup,引體向上,pulldown,back,arms,bar,c,bw
cablepull,Cable 直臂下壓,pulldown,back,,cable,i,kg
closepull,窄握下拉,pulldown,back,arms,lat,c,kg
rowm,坐姿划船（機械）,row,back,arms,row,c,kg
cablerow,Cable 坐姿划船,row,back,arms,cable,c,kg
dbrow,單臂啞鈴划船,row,back,arms,db,c,kg
csrow,胸靠啞鈴划船,row,back,arms,db,c,db
bbrow,槓鈴划船,row,back,arms,rack,c,kg
tbar,T 槓划船,row,back,arms,rack,c,kg
invrow,反式划船,row,back,arms,bar,c,bw
squat,槓鈴深蹲,squat,legs,core,rack,c,kg
goblet,高腳杯深蹲,squat,legs,core,db,c,kg
legpress,腿推,squat,legs,,legpress,c,kg
bss,保加利亞分腿蹲,squat,legs,core,db,c,db
smithsquat,史密斯深蹲,squat,legs,,smith,c,kg
bwsquat,徒手深蹲,squat,legs,,mat,c,bw
hack,哈克深蹲,squat,legs,,hack,c,kg
fsquat,槓鈴前蹲,squat,legs,core,rack,c,kg
stepup,啞鈴登階,squat,legs,core,db,c,db
onesquat,單腳蹲（坐到椅子）,,legs,core,mat,c,bw
deadlift,槓鈴硬舉,hinge,legs,back core,rack,c,kg
dbrdl,啞鈴羅馬尼亞硬舉,hinge,legs,back,db,c,db
bbrdl,槓鈴羅馬尼亞硬舉,hinge,legs,back,rack,c,kg
sldl,槓鈴直腿硬舉,hinge,legs,back,rack,c,kg
smithsl,史密斯單腳直腿硬舉,hinge,legs,back,smith,c,kg
backext,羅馬椅挺身,hinge,legs,back,back45,c,bw
bridge,臀橋,hinge,legs,core,mat,c,bw
hipthrust,槓鈴臀推,glute,legs,core,rack,c,kg
glutem,機械臀推,glute,legs,,glute,c,kg
smithhip,史密斯臀推,glute,legs,core,smith,c,kg
bandwalk,彈力圈側走,,legs,,band,i,bw
kickback,Cable 後踢腿,glute,legs,,cable,i,kg
legext,腿伸展,quad,legs,,legext,i,kg
legcurl,腿彎舉,ham,legs,,legcurl,i,kg
seatcurl,坐姿腿彎舉,ham,legs,,legcurl,i,kg
hipm,髖外展,ham,legs,,hip,i,kg
adduct,髖內收,,legs,,hip,i,kg
calf,啞鈴提踵,calf,legs,,db,i,db
calfm,機械提踵,calf,legs,,calf,i,kg
dbcurl,啞鈴彎舉,curl,arms,,db,i,db
cablecurl,Cable 彎舉,curl,arms,,cable,i,kg
bbcurl,槓鈴彎舉,curl,arms,,rack,i,kg
curlm,二頭彎舉機,curl,arms,,curl,i,kg
incurl,上斜啞鈴彎舉,curl,arms,,db,i,db
hammer,錘式彎舉,curl,arms,,db,i,db
preacher,牧師椅彎舉,curl,arms,,curl,i,kg
pushdown,Cable 三頭下壓,tri,arms,,cable,i,kg
ohext,啞鈴過頭伸展,tri,arms,,db,i,kg
trim,三頭訓練機,tri,arms,,tri,i,kg
ohcable,Cable 過頭伸展,tri,arms,,cable,i,kg
skull,仰臥啞鈴三頭伸展,tri,arms,,db,i,db
wrist,啞鈴腕彎舉,fore,arms,,db,i,db
wristup,啞鈴反向腕彎舉,fore,arms,,db,i,db
hangleg,懸吊抬腿,core,core,,bar,i,bw
crunch,捲腹,core,core,,mat,i,bw
plank,棒式,core,core,,mat,i,sec
cablecrunch,Cable 捲腹,core,core,,cable,i,kg
abm,腹部訓練機,core,core,,ab,i,kg
kneeraise,懸吊抬膝,core,core,,bar,i,bw
benchleg,坐姿抬腿,core,core,,db,i,bw
vup,V 字捲腹,core,core,,mat,i,bw
tread,跑步機,cardio,cardio,,tread,t,min
bike,健身車,cardio,cardio,,bike,t,min
ellip,橢圓機,cardio,cardio,,ellip,t,min
rower,划船機,cardio,cardio,,rower,t,min
stair,登階機,cardio,cardio,,stair,t,min
lunge,弓箭步,,legs,core,mat,c,bw
climber,登山者,,core,legs,mat,i,sec
decline,下斜槓鈴臥推,push,chest,shoulder arms,rack,c,kg
closebench,窄握臥推,tri,arms,chest shoulder,rack,c,kg
benchdip,椅上撐體,tri,arms,chest shoulder,db,c,bw
dipm,坐姿機械撐體,tri,arms,chest,dipm,c,kg
arnold,阿諾肩推,press,shoulder,arms,db,c,db
frontraise,啞鈴前平舉,,shoulder,,db,i,db
latm,機械側平舉,side,shoulder,,latm,i,kg
conc,集中彎舉,curl,arms,,db,i,db
revcurl,槓鈴反手彎舉,fore,arms,,rack,i,kg
chinup,反手引體向上,pulldown,back,arms,bar,c,bw
highrow,機械高拉背,pulldown,back,arms,hirow,c,kg
trxrow,懸吊划船,row,back,arms,trx,c,bw
superman,超人式,,back,legs,mat,i,bw
lowbackm,機械下背伸展,,back,,lowb,i,kg
sumo,相撲硬舉,hinge,legs,back,rack,c,kg
trapdl,六角槓硬舉,hinge,legs,back,trap,c,kg
swing,壺鈴擺盪,hinge,legs,back core,kb,c,kg
pullthru,Cable 穿腿拉,hinge,legs,,cable,c,kg
pendsq,鐘擺深蹲,squat,legs,,pend,c,kg
kickm,機械後踢腿,glute,legs,,kickm,i,kg
seatcalf,坐姿提踵,calf,legs,,calf,i,kg
boxjump,跳箱,,legs,,plyo,c,bw
wallball,藥球深蹲拋,,legs,shoulder core,ball,c,kg
abwheel,健腹輪,core,core,,wheel,i,bw
ballcrunch,抗力球捲腹,core,core,,swiss,i,bw
russian,俄羅斯轉體,core,core,,mat,i,bw
sideplank,側棒式,core,core,,mat,i,sec
deadbug,死蟲式,core,core,,mat,i,bw
twistm,機械轉體,core,core,,twist,i,kg
woodchop,Cable 伐木,core,core,,cable,i,kg
pallof,Cable 抗旋轉前推,core,core,,cable,i,kg
farmer,農夫走路（記步數）,,core,back arms,db,c,db
sledpush,推雪橇,cardio,cardio,legs,sled,t,min
ropes,戰繩,cardio,cardio,,rope,t,min
jumprope,跳繩,cardio,cardio,,jumpr,t,min
airbike,風扇車,cardio,cardio,,airb,t,min
ski,滑雪機,cardio,cardio,,ski,t,min
pullover,啞鈴仰臥拉舉,,back,chest,db,i,kg
bpress,彈力帶推胸,push,chest,shoulder arms,band,c,bw
bpulld,彈力帶直臂下壓,pulldown,back,,band,i,bw
brow,彈力帶坐姿划船,row,back,arms,band,c,bw
bface,彈力帶面拉,rear,shoulder,back,band,i,bw
blat,彈力帶側平舉,side,shoulder,,band,i,bw
bohp,彈力帶肩推,press,shoulder,arms,band,c,bw
bsquat,彈力帶深蹲,squat,legs,core,band,c,bw
brdl,彈力帶硬舉,hinge,legs,back,band,c,bw
bcurl,彈力帶彎舉,curl,arms,,band,i,bw
btri,彈力帶過頭伸展,tri,arms,,band,i,bw`;

export const LIST = ROWS.trim().split('\n').map(r => {
  const [id, name, pat, main, also, equip, kind, load] = r.split(',');
  return { id, name, pat, main, also: also ? also.split(' ') : [], equip, kind, load };
});
export const EX = Object.fromEntries(LIST.map(e => [e.id, e]));

// 平常怎麼叫：俗名 → 可能是哪些動作。前面的優先，常做的和這間有的會再往前排
export const SAID = Object.entries({
  '胸靠划船 胸墊划船': 'csrow rowm', '直腿硬舉': 'sldl smithsl', '前蹲': 'fsquat', '單腳蹲': 'onesquat', '登階 踩階': 'stepup', '夾腿 內收 大腿內側': 'adduct', '坐姿側平舉': 'seatlat', '仰臥三頭 躺著三頭': 'skull', '脖子 頸部 點頭': 'neck', '彈力帶 彈力圈 彈力繩 阻力帶': 'bpress brow bsquat blat bcurl brdl bpulld bface bohp btri bandext bandwalk', '仰臥拉舉 拉舉 啞鈴拉舉': 'pullover', '倒立伏地挺身 倒立挺身': 'pike', '史密斯臀推': 'smithhip',
  '臥推 卧推': 'bench dbbench smithbench', '上斜臥推 上斜胸推 上斜推': 'incdb incbb incsmith incm', '胸推 胸推機 推胸': 'chestpress dbbench bench', '夾胸 蝴蝶機 飛鳥': 'flym cablefly dbfly', '伏地挺身 俯臥撐': 'pushup', '雙槓 撐體': 'dip',
  '肩推 推肩 軍推': 'dbohp shoulderm smithohp ohp', '側平舉 平舉 側舉': 'lateral cablelat', '面拉 臉拉': 'facepull', '後三角 反向飛鳥 反飛': 'rearm cablerear rearfly', '聳肩': 'shrug smithshrug',
  '下拉 高拉 背部下拉': 'latpull closepull', '引體 拉單槓 單槓': 'pullup asspull', '輔助引體': 'asspull', '輔助雙槓 輔助撐體': 'assdip', '直臂下壓': 'cablepull', '划船 坐姿划船': 'rowm cablerow dbrow bbrow tbar', '啞鈴划船': 'dbrow', 't槓': 'tbar',
  '深蹲 蹲舉': 'squat smithsquat goblet hack bwsquat', '哈克': 'hack', '高腳杯': 'goblet', '腿推 腿推機 腿舉 蹬腿': 'legpress', '保加利亞 分腿蹲 單腿蹲': 'bss', '硬舉': 'deadlift bbrdl dbrdl', '羅馬尼亞 羅馬尼亞硬舉 rdl': 'bbrdl dbrdl', '臀推': 'hipthrust glutem bridge', '腿伸展機 腿伸屈 腿伸 踢腿': 'legext', '腿彎舉機 腿彎 勾腿': 'legcurl', '外展': 'hipm', '提踵 小腿': 'calf calfm',
  '彎舉 二頭 二頭彎舉': 'dbcurl bbcurl cablecurl curlm', '錘式 槌式': 'hammer', '牧師椅': 'preacher', '三頭 下壓 三頭下壓': 'pushdown trim', '過頭伸展 法式推舉': 'ohext ohcable',
  '下斜臥推 下斜': 'decline', '窄握臥推': 'closebench', '椅上撐體 板凳撐體': 'benchdip', '阿諾 阿諾德': 'arnold', '前平舉': 'frontraise', '側平舉機': 'latm', '集中彎舉': 'conc', '反手彎舉 反握彎舉': 'revcurl', '反手引體 反握引體': 'chinup', '高拉背': 'highrow', '懸吊划船': 'trxrow', '超人': 'superman', '下背機': 'lowbackm backext', '相撲 相撲硬舉': 'sumo', '六角槓 六角槓硬舉': 'trapdl', '壺鈴 壺鈴擺盪 擺盪': 'swing', '穿腿拉': 'pullthru', '鐘擺 鐘擺深蹲': 'pendsq', '後踢機 後踢腿 後踢': 'kickm kickback', '坐姿提踵 坐姿小腿': 'seatcalf', '跳箱': 'boxjump', '藥球 牆球': 'wallball', '健腹輪 滾輪': 'abwheel', '抗力球 瑜伽球': 'ballcrunch', '俄羅斯轉體 俄轉': 'russian', '側棒式 側平板': 'sideplank', '死蟲 死蟲式': 'deadbug', '轉體機': 'twistm', '伐木': 'woodchop', '抗旋轉': 'pallof', '農夫走路': 'farmer', '雪橇 推雪橇': 'sledpush', '戰繩': 'ropes', '跳繩': 'jumprope', '風扇車 空氣腳踏車': 'airbike', '滑雪機': 'ski',
  '仰臥起坐': 'crunch', '抬腿 舉腿': 'hangleg benchleg', '平板 平板撐 核心撐': 'plank', '跑步 慢跑 跑': 'tread', '飛輪 腳踏車 踩腳踏車 單車': 'bike', '滑步機': 'ellip', '樓梯機 爬樓梯': 'stair',
}).flatMap(([k, v]) => k.split(' ').map(n => [n, v.split(' ')]));

// 使用者自己加的動作：沒有動作模式，不會被課表自動選到
export function addCustom(list) {
  for (const c of list) if (!EX[c.id]) { const e = { ...c, pat: '', also: [], equip: '', kind: c.main === 'cardio' ? 't' : 'i' }; LIST.push(e); EX[c.id] = e; }
}

const FULL = [
  { name: '全身 A', slots: ['squat', 'push', 'pulldown', 'hinge', 'side', 'core'] },
  { name: '全身 B', slots: ['hinge', 'press', 'row', 'squat', 'fly', 'curl'] },
  { name: '全身 C', slots: ['squat', 'push', 'row', 'rear', 'tri', 'core'] },
];
const UPLOW = [
  { name: '上半身 A', slots: ['push', 'row', 'press', 'pulldown', 'tri', 'curl'] },
  { name: '下半身 A', slots: ['squat', 'hinge', 'quad', 'ham', 'calf', 'core'] },
  { name: '上半身 B', slots: ['pulldown', 'press', 'row', 'fly', 'side', 'tri'] },
  { name: '下半身 B', slots: ['hinge', 'squat', 'ham', 'quad', 'calf', 'core'] },
];
const PPL = [
  { name: '推（胸肩三頭）', slots: ['push', 'press', 'fly', 'side', 'tri'] },
  { name: '拉（背與二頭）', slots: ['pulldown', 'row', 'rear', 'curl', 'core'] },
  { name: '腿', slots: ['squat', 'hinge', 'quad', 'ham', 'calf'] },
];
// 一週練幾天 → 用哪種分法（每個部位每週至少練到 2 次）
export const SPLIT = { 1: FULL.slice(0, 2), 2: FULL.slice(0, 2), 3: FULL, 4: UPLOW, 5: [...PPL, UPLOW[0], UPLOW[1]], 6: [...PPL, ...PPL] };

// 想練哪裡就點哪裡。why：為什麼這樣排；only：只用這些器材。每一格：動作候選（前面的優先，這間沒有的器材會自動換下一個）、組數
// 順序和組數參考楷教練的影片，說明在 tips.js
export const MIX = {
  chest: { name: '胸', why: '先練上胸，再推平的，最後用夾的收尾。', slots: [['incsmith incbb incm incdb', 3], ['chestpress smithbench bench dbbench pushup', 3], ['lowfly flym cablefly dbfly', 2]] },
  back: { name: '背', why: '先叫醒背，再從上往下拉、往後拉、往兩側打開。', slots: [['cablepull', 1], ['latpull closepull asspull pullup', 3], ['tbar rowm cablerow dbrow bbrow invrow', 3], ['rearm cablerear rearfly facepull', 2]] },
  shoulder: { name: '肩', why: '一個推、一個側平舉，再補後面和斜方。', slots: [['dbohp shoulderm smithohp ohp', 3], ['lateral latm cablelat', 3], ['rearm cablerear rearfly facepull', 2], ['smithshrug shrug', 2]] },
  arms: { name: '手臂', why: '二頭三頭輪流做，一個練的時候另一個休息，最後練前臂。', slots: [['preacher curlm cablecurl bbcurl dbcurl', 2], ['ohcable ohext', 2], ['incurl hammer dbcurl', 2], ['pushdown trim', 2], ['wrist', 2], ['wristup', 2]] },
  quad: { name: '腿前側', why: '先徒手蹲和腿伸展，讓腿先累，之後不用扛很重。', slots: [['bwsquat', 1], ['legext', 3], ['hack pendsq smithsquat legpress squat goblet bss', 3], ['legpress goblet lunge', 2]] },
  glute: { name: '臀和腿後', why: '先把腿後拉長，再推臀，最後練臀的側邊。', slots: [['bbrdl dbrdl', 3], ['glutem hipthrust bridge', 3], ['legcurl backext', 2], ['hipm kickm kickback', 3]] },
  core: { name: '核心', why: '往上捲、往下捲、撐住，各一種。', slots: [['cablecrunch abm crunch', 3], ['kneeraise hangleg benchleg', 3], ['vup', 2], ['plank', 2]] },
  upper: { name: '上半身', why: '胸、背、肩都有。跟下半身輪流，一週各兩次。', slots: [['incsmith incbb incm incdb', 3], ['latpull asspull pullup', 3], ['dbohp shoulderm smithohp ohp', 2], ['rowm cablerow tbar dbrow bbrow', 3], ['lateral latm cablelat', 2]] },
  lower: { name: '下半身', why: '腿前、腿後、臀、小腿都有。跟上半身輪流，一週各兩次。', slots: [['hack legpress smithsquat squat goblet', 3], ['bbrdl dbrdl', 3], ['legext', 2], ['legcurl', 2], ['hipm', 2], ['calfm calf', 2]] },
  push: { name: '推', why: '胸、肩、三頭，都是往外推的動作。', slots: [['incsmith incbb incm incdb', 3], ['chestpress smithbench bench dbbench', 2], ['dbohp shoulderm smithohp ohp', 2], ['lateral latm cablelat', 3], ['ohcable pushdown ohext trim', 2]] },
  pull: { name: '拉', why: '背、後三角、二頭，都是往身體拉的動作。', slots: [['latpull asspull pullup', 3], ['tbar rowm cablerow dbrow bbrow', 3], ['rearm cablerear rearfly facepull', 2], ['preacher curlm cablecurl dbcurl bbcurl', 2], ['hammer incurl', 2]] },
  legs: { name: '腿', why: '整條腿一次練完。', slots: [['hack legpress smithsquat squat goblet', 3], ['bbrdl dbrdl', 3], ['legext', 2], ['legcurl backext', 2], ['glutem hipthrust hipm bridge', 2], ['calfm calf', 2]] },
  two: { name: '全身（兩天版）', why: '一週只能來兩天，就每次都練全身。', slots: [['hack legpress smithsquat squat goblet', 3], ['bbrdl dbrdl', 3], ['incsmith chestpress incdb bench dbbench', 3], ['dbohp shoulderm smithohp ohp', 2], ['latpull rowm asspull dbrow', 3], ['rearm cablerear rearfly facepull', 2]] },
  home: { name: '在家啞鈴', only: ['db', 'mat'], why: '只要一對啞鈴和地板。放下去數 3 秒，輕的也會變難。', slots: [['goblet', 3], ['dbrdl', 3], ['dbbench', 2], ['pushup', 1], ['dbrow', 3], ['lateral', 2]] },
  band: { name: '一條彈力帶', only: ['band', 'mat'], why: '宿舍就能練。拉到最緊的地方停半秒，放回去慢慢數 3 秒。', slots: [['bsquat', 3], ['brdl', 3], ['bpress', 3], ['brow', 3], ['blat', 2], ['bcurl', 2], ['btri', 2]] },
};

// 中大節次，每節 50 分鐘：1 是 8:00，Z 是中午 12:00，A 是 18:00（課務組「課程時間表使用說明」）
export const PERIODS = '1234Z56789ABC';

// 一鍵加入：名稱、蛋白質、大卡、脂肪、碳水。約略值，實際以包裝營養標示為準
export const FOODS = [['雞蛋 1 顆', 7, 74, 5, 1], ['雞胸肉 100g', 23, 117, 2, 1], ['無糖豆漿 400ml', 14, 140, 7, 3], ['鮮乳 290ml', 9, 188, 10, 15], ['乳清 1 份', 24, 120, 2, 3], ['便當主菜一掌心', 21, 200, 12, 3], ['白飯 1 碗', 8, 280, 0, 60], ['香蕉 1 根', 2, 90, 0, 22]];

// 魔王。每週換一隻自己打的（FOES），隊伍打的是另外一批大隻的（GIANTS）。長相在 foes.js，照同樣的代號畫
// [代號, 名字, 弱點部位, 牠的口頭禪, 介紹, 打贏掉的戰利品, 背景色]
const foe = ([id, name, weak, say, note, loot, bg]) => ({ id, name, weak, say, note, loot, bg });
export const FOES = [
  ['sofa', '懶骨頭', 'core', '再躺五分鐘就好。', '坐下去就起不來的沙發。肚子用力，才能從牠身上爬起來。', '軟掉的遙控器', ['#BFE8E0', '#6FC2B4']],
  ['bed', '賴床精', 'legs', '外面好冷，被窩好暖。', '鬧鐘響一次，牠就變重一點。腿先下床，牠就輸了。', '永遠慢十分的鬧鐘', ['#D9E2FA', '#8FA6E0']],
  ['talk', '藉口怪', 'back', '明天再練。', '身體是一個對話框，每天換一句藉口。把牠往回拉，話就講不下去。', '寫著「明天」的便利貼', ['#EFE3F8', '#B79AD8']],
  ['phone', '手機黏黏怪', 'arms', '再滑一支短影音。', '黏在手上甩不掉。手臂有力氣，才能把牠放下來。', '零通知的螢幕', ['#CDEFDB', '#63B98A']],
  ['wing', '宵夜炸雞王', 'cardio', '加起司嗎？加大只要十元。', '十一點以後特別香。牠怕喘，跑一跑牠就追不上。', '半根骨頭權杖', ['#FFE3B8', '#F0A04B']],
  ['boba', '珍奶史萊姆', 'core', '全糖，少冰，大杯。', '全身都是黑糖和珍珠，Q 彈到打不痛，要打中間。', '一顆會發光的珍珠', ['#F6E2CC', '#C99566']],
  ['owl', '熬夜貓頭鷹', 'shoulder', '才兩點而已。', '黑眼圈比眼睛還大。專門在你睡前五分鐘出現。', '沒喝完的第四杯咖啡', ['#4A4A86', '#23224E']],
  ['due', '死線龍', 'back', '今天 23:59 截止。', '用沒交的報告摺成的龍，越接近期末長得越大。', '按時繳交的收據', ['#FBD9D3', '#D9705F']],
  ['rain', '下雨雲', 'cardio', '下雨了，不用去了吧。', '其實重訓室有屋頂。牠一直沒發現。', '摺得很漂亮的雨傘', ['#C6D5E8', '#6E86AC']],
  ['snail', '拖延蝸牛', 'legs', '等一下，我先整理書桌。', '殼是一個時鐘，走得很慢，但是你一不注意就過了三小時。', '還在轉的發條', ['#E9F0C8', '#A2BE62']],
  ['ache', '痠痛幽靈', 'shoulder', '你昨天練過了，今天會痛喔。', '練完第二天才現身。痠是牠，痛不是；真的痛要休息。', '涼涼的痠痛貼布', ['#E4DDF6', '#9C86CC']],
  ['lift', '電梯怪', 'legs', '三樓而已，坐電梯吧。', '門一開就把人吞進去。走樓梯的人牠吞不到。', '頂樓的風景', ['#DDE3EC', '#8894AC']],
  // 第二批，2026 年 12 月 28 日那週開始加進來
  ['towel', '占位毛巾', 'chest', '這台有人喔。', '人去滑手機了，毛巾還在。客氣地問一句「可以輪流嗎」，牠就會自己飛走。', '摺好的毛巾', ['#D6F0FA', '#7CB9D9']],
  ['cup', '泡麵小鬼', 'core', '三分鐘就好，加蛋嗎？', '半夜十二點自己燒開水。蛋可以留下，湯不要喝完。', '一雙免洗筷', ['#FFE9C9', '#E8A06A']],
  ['chair', '駝背椅精', 'back', '背再彎一點，很舒服吧。', '坐一整天，連椅子都駝背了。多划幾下船，把自己拉直。', '會轉的小輪子', ['#DCE5F8', '#8DA4D8']],
  ['mos', '蚊子大王', 'cardio', '嗡——你停下來我就叮。', '夏天操場邊的地頭蛇。一直動，牠就追不上。', '一頂迷你皇冠', ['#DDE4F5', '#8C9BC8']],
  ['tv', '追劇電視', 'shoulder', '下一集，五秒後播放。', '從來沒有人按過取消。伸手拿遙控器，也算用到肩膀。', '沒電的遙控器', ['#E6DBF7', '#9A7BCB']],
  ['bag', '忘東忘西包', 'arms', '啊，鞋子放在宿舍。', '每次都少一樣。前一天晚上先收好，牠就沒話說了。', '另一隻襪子', ['#EADDF2', '#A27FBC']],
  ['ego', '氣球大隻佬', 'legs', '再加兩片！姿勢不重要！', '上半身吹得很大，兩條腿跟筷子一樣。重量是拿來練的，不是拿來秀的。', '洩了氣的氣球', ['#FFDCE3', '#EE93A8']],
  ['scale', '體重計小鬼', 'chest', '你看，又多 0.3。', '牠只會報一個數字，不知道你多了肌肉，也不知道你剛喝完水。挺起胸膛，不用理牠。', '轉不回去的指針', ['#ECE3F6', '#B7A2D6']],
  ['soda', '汽水火箭', 'core', '白開水沒有味道啦。', '搖一搖就衝上天。裡面有十顆方糖，牠不會跟你說。', '一個拉環', ['#FFDAD4', '#E58476']],
  ['cal', '行程滿滿怪', 'back', '這週滿了，下週再說。', '每一格都塗滿顏色，仔細看，有一半是「想一下要做什麼」。', '空白的一格', ['#FBE3DD', '#DE9A8C']],
  ['quack', '偏方大師', 'chest', '三天瘦十公斤，不用動。', '每週換一種神奇配方。真的有效的都很無聊：練、吃、睡。', '寫著「多喝水」的處方', ['#DDF4E3', '#84C69A']],
  ['cat', '不讓你走貓', 'arms', '呼嚕……你一動我就醒了。', '牠沒有惡意，牠只是很重。用手臂的力氣，輕輕把牠抱到旁邊。', '一撮橘色的毛', ['#FFEBCF', '#EDB46E']],
  // 第三批，2026 年 12 月 28 日那週一起加進來
  ['gaze', '大家都在看你', 'chest', '那個新來的，姿勢怪怪的喔。', '第一次進重訓室都會遇到。其實每個人都在看鏡子裡的自己，抬頭挺胸走進去就好。', '一副不在意的墨鏡', ['#E3DDFB', '#A496E8']],
  ['card', '會員卡幽靈', 'chest', '有繳錢，就等於有練。', '一年份的會員，來過零次，角落都長蜘蛛網了。刷一次，牠就會變薄一點。', '第一個到訪章', ['#FFEFC9', '#F2BE62']],
  ['dust', '灰塵兔', 'arms', '這組啞鈴現在是我家。', '啞鈴放著不動，就會長出一隻。沒有惡意，很好抱，舉起來拍一拍就搬走了。', '一團軟軟的灰塵', ['#F6E9F2', '#D3B4CC']],
  ['plug', '延長線蛇', 'arms', '我還剩 3%，先不要走。', '繞著插座睡覺，只要手機在充電，人就跟著不動。伸手拔掉，兩個都自由了。', '充飽的行動電源', ['#FFE9D1', '#F0B074']],
  ['mirro', '自拍魔鏡', 'shoulder', '這張角度不好，再拍一張。', '拍了四十分鐘，一組都還沒做。先練完再拍，那時候的肩膀最好看。', '一張沒修過的照片', ['#DDF1FA', '#93C8E0']],
  ['parro', '比較鸚鵡', 'shoulder', '人家三個月就練成了。', '只會重複別人的進度，從來不說那個人練了幾年。你要比的只有上禮拜的自己。', '一把只量自己的尺', ['#E0F5DC', '#93CF8E']],
  ['hotpo', '麻辣鍋大王', 'cardio', '湯可以續，飯也可以續。', '一半紅一半白，兩邊都很會講話。多吃肉和菜、少喝湯，牠就沒有台詞了。', '一瓶解辣的鮮奶', ['#FFDCD2', '#EC8A74']],
  ['sunny', '三十八度太陽', 'cardio', '出去會融化喔。', '夏天中午的大魔王。等牠下山再去操場，或者躲進有冷氣的重訓室，都算你贏。', '一支冰透的水壺', ['#FFF0C2', '#F9C14E']],
  // 第四批
  ['slipp', '拖鞋大王', 'legs', '出門還要換鞋子，好麻煩。', '穿上牠，走路就只剩半步。把鞋帶綁好的那一刻，牠就輸了一半。', '一雙綁好的鞋帶', ['#D9ECFB', '#86B9E6']],
  ['bills', '帳單蝙蝠', 'back', '你這個月，又超支了喔。', '月底才會從錢包裡飛出來。學校的重訓室幾十塊就能練一次，牠聽到就安靜了。', '一張沒有紅字的收據', ['#F2E2D2', '#C9946C']],
  ['bus', '慢吞吞公車', 'cardio', '還有十二分鐘進站。……十三分鐘。', '你越等，牠越遠。用跑的過去，剛好當熱身。', '準時的時刻表', ['#DDF3E2', '#8CCB9E']],
  ['shirt', '縮水襯衫', 'chest', '是衣服縮水，不是我。', '去年還扣得起來。胸肌也會把扣子撐開，所以牠最怕你練胸，那樣就不能怪牠了。', '一顆飛出去的扣子', ['#EFEAF8', '#BDB0DC']],
  ['chips', '只吃一片', 'core', '只吃一片，真的。', '打開的時候是滿的，回過神來在舔手指。倒一小碗出來、把袋子夾起來，牠就吵不動了。', '一個密封夾', ['#FFE9C4', '#F0A868']],
  ['jar', '打不開的罐頭', 'arms', '來啊，轉得開再說。', '傳了三個人都轉不開。練手臂和握力就是為了這一刻，啵的一聲，全家都會看你。', '啵的一聲', ['#E0F4EC', '#8CCBB0']],
  ['windy', '中壢妖風', 'shoulder', '傘？借我玩一下。', '走在路上會被吹到隔壁系。肩膀撐得住，傘就撐得住；傘開花了，就往重訓室的方向跑。', '一把沒有開花的傘', ['#E4EFF7', '#9FBDD4']],
  ['queue', '排隊人龍', 'legs', '前面還有七位。', '尖峰時間的重訓室特產。站著等也是等，旁邊先做兩組深蹲，牠就自己散開了。', '一張一號的號碼牌', ['#FFE4E6', '#F2A0A8']],
  ['sheep', '數不完的羊', 'back', '九千五百二十七隻……', '躺在床上越數越清醒。白天練過背的那天，數到第三隻就會睡著。', '一個安靜的晚上', ['#E6E0F8', '#A698D6']],
  ['bomb', '末班車炸彈', 'cardio', '最後一班車，三分鐘後開！', '滴、滴、滴。心跳跟牠一起變快的時候，就是在做有氧。跑過去，剛好趕上。', '一張趕上的車票', ['#E2DEF0', '#9088B4']],
  ['canon', '嘴砲', 'chest', '我以前可以推一百。', '講的永遠是以前。你今天推的那一下，比牠講的一百公斤還重。', '一顆安靜的砲彈', ['#E4E7F2', '#99A2C6']],
  ['fridg', '半夜的冰箱', 'core', '開門看一下，又不會怎樣。', '晚上十一點，牠的燈是全家最亮的。看一下就好，關起來，去刷牙。', '一口溫開水', ['#DDF1F6', '#92C6D6']],
  ['claw', '夾娃娃機', 'arms', '再十塊，這次一定夾到。', '爪子永遠差一點點。同樣的時間，你的二頭已經做完四組，而且不會鬆掉。', '一隻真的夾到的娃娃', ['#FFE1EA', '#F29AB4']],
  ['wokkk', '甩鍋大王', 'shoulder', '這不是我弄的，是他。', '隨手一甩，鍋就飛到你背上。肩膀練好一點，鍋子不用背，接住再丟回去就好。', '一只刷乾淨的鍋子', ['#E6E3EE', '#9C96B0']],
  // 第五批
  ['redli', '紅燈大王', 'cardio', '還有九十九秒。', '每個路口都剛好是紅的。站著等的時候原地踏步，等牠變綠，你已經熱好身了。', '一盞一路都是綠的燈', ['#FFE1DC', '#EE9384']],
  ['scoot', '兩百公尺騎一下', 'legs', '才兩百公尺，騎一下就到了。', '從宿舍到教室也要騎。走過去只多三分鐘，腿會記得。', '一雙走到教室的鞋', ['#DDF5EE', '#86CDB8']],
  ['unrea', '未讀九十九', 'chest', '你有九十九則未讀。現在是一百則。', '一直跳一直跳，連深呼吸都忘了。把胸口打開，先推完這組，訊息不會跑掉。', '已讀的那個勾勾', ['#FFE0E4', '#F08C9A']],
  ['boxup', '搬宿舍紙箱', 'back', '我很輕，真的。小心你的腰。', '一年只出現兩次，每次都疊到天花板。背挺直、用腿站起來，牠就只是一堆紙箱。', '一捲還沒用完的膠帶', ['#F6E6CC', '#D3A56C']],
  ['carts', '湊免運購物車', 'arms', '再買八十七元就免運了。', '為了省六十塊，多花了三百。把車推回去，手臂痠一點，錢包就不痠了。', '一張沒有用掉的折價券', ['#FFEBCB', '#F0B25E']],
  ['loadi', '轉圈圈', 'shoulder', '讀取中……百分之九十九。', '停在百分之九十九，已經二十分鐘了。學牠的樣子轉轉肩膀，轉十五圈，牠就跑完了。', '百分之百', ['#E0E6FA', '#98A8E4']],
].map(foe);
// 打贏一隻馬上換下一隻：照這個順序輪，連著五隻的弱點都不一樣（最後接回第一隻也是）
export const ROTA = 'rain towel sofa bag bed owl talk wing phone scale mirro snail due dust hotpo gaze ache boba lift cat mos chair quack parro cup ego cal sunny card soda plug tv slipp bills bus shirt chips jar windy queue sheep bomb canon fridg claw wokkk redli scoot unrea boxup carts loadi'.split(' ');   // 新的只能接在最後面，已經打過的那幾週才不會換成別隻
export const GIANTS = [
  ['yeti', '冷氣雪怪', '', '外面三十五度，別出門。', '頭上頂著一台永遠十六度的冷氣。要大家一起把牠推出去曬太陽。', '冰箱貼：雪怪的腳印', ['#D6EEFB', '#7FB4DA']],
  ['octo', '遊戲機大章魚', '', '再一場，真的最後一場。', '八隻手各拿一支搖桿，要同時打掉才會停。', '破關的記憶卡', ['#E8D9F8', '#8E63C4']],
  ['tome', '期末巨人', '', '還有十二章沒讀。', '整棟圖書館疊成的石頭人。一個人搬不動，一隊人可以。', '畫滿重點的那一頁', ['#F3E6CC', '#C09A62']],
  ['donut', '甜甜圈三頭怪', '', '吃一個，不，三個。', '三顆頭輪流勸你再吃一口。分給隊友，一人一口就沒事。', '糖霜徽章', ['#FFDDE8', '#EE8CAE']],
  ['hole', '懶惰黑洞', '', '……', '中大天文台觀測到的。靠太近，時間會變慢，一個下午就不見了。', '一小瓶星塵', ['#2E2A60', '#0E0C2A']],
  ['bird', '外送大鵬鳥', '', '已送達，請到樓下領取。', '一張開翅膀，整條宵夜街都暗下來。', '一根金色的羽毛', ['#D5F0EA', '#4FAE9C']],
  ['jam', '塞車長龍', '', '前面回堵三公里，叭——', '從校門口一路排到交流道。用走的反而比較快，還順便熱身。', '一個一直綠燈的路口', ['#E3E8F2', '#96A3BE']],
  ['whale', '吃到飽鯨魚', '', '用餐九十分鐘，現在開始。', '為了吃回本，什麼都往嘴裡倒。大家約好一人先夾一盤菜，牠就吃不到那麼多了。', '剛剛好的七分飽', ['#D3E6F8', '#7FA8D9']],
  ['laund', '髒衣服山', '', '再放一天，又不會長腳。', '室友四個人，誰也不先洗，最下面那件是去年的。一人抱一堆，三分鐘就平了。', '一雙成對的襪子', ['#E8E3F8', '#A99CD6']],
  ['hydra', '分組報告九頭蛇', '', '我以為是你要做。', '砍掉一個藉口，又長出兩個。目前只看得到五個頭，另外四個從開學就沒有出現過。', '一份大家都有寫的報告', ['#E2F2E2', '#92C49E']],
  ['mahjo', '麻將山大王', '', '三缺一，就等你。', '一坐下去就是八圈。剛好四個人，不如改成一人一台輪流練，輪一輪也是一圈。', '一張沒有人要的北風', ['#E0F3E8', '#7FBF9C']],
  ['karok', '夜唱音響王', '', '再一首，真的最後一首。', '從九點唱到早上六點，隔天的課全部睡過去。大家一起把插頭拔掉，回音要三分鐘才會停。', '一支還熱熱的麥克風', ['#DCD3F6', '#7C66B8']],
  ['elder', '長輩圖大蓮花', '', '早安，平安喜樂。你是不是胖了？', '每天早上六點準時開花，一開花就問薪水、問對象、問體重。大家輪流回一句「早安」，牠就滿意地合起來了。', '一張會發光的早安圖', ['#FFE4F1', '#F0A2C8']],
  ['scalp', '搶票大黃牛', '', '內野兩張，八千，不二價。', '開賣三秒就全部賣完，票都黏在牠身上。一隊人一起推，票就一張一張掉下來了。', '一張原價的票', ['#FFF0BE', '#EEBE3C']],
].map(foe);
// 世界魔王：所有登入的人一起打，每週一隻
export const WORLDS = [
  ['mam', '冬眠長毛象', '', '呼……春天再叫我。', '從上一個冰河期睡到現在，打呼把整個校園都凍住了。要很多人一起來，才能把牠吵醒。', '一根會發熱的長毛', ['#DDF1FB', '#8FBBDB']],
  ['sugar', '糖霜龍王', '', '全世界的下午茶，都歸我管。', '身體是蛋糕，角是拐杖糖，翅膀是巧克力棒。看起來很可愛，一口下去是一整天的熱量。', '一片不會融化的翅膀', ['#FFE4EE', '#F0A3BF']],
  ['typh', '放假颱風', '', '明天放假，對吧？對吧？', '眼睛裡只看得到停班停課的公告。放假可以，練的那一天不能一起吹走。', '颱風眼裡的那片藍天', ['#D3DFEE', '#7E95B8']],
  ['moon', '不睡月亮', '', '全世界都醒著，你睡什麼。', '黑眼圈比隕石坑還深。大家一起早點睡，牠就沒有觀眾了。', '一小塊會發光的月石', ['#3E3E7C', '#1C1B45']],
  ['statue', '久坐石像', '', '坐著，就好。', '坐了一萬年，身上長滿青苔，頭上住了一隻鳥。大家一起推，牠才會想起自己有腳。', '長在肩膀上的小草', ['#E4EDD8', '#9DB484']],
  ['grav', '地心引力', '', '放下吧。大家最後都會放下。', '全世界最老的對手。牠每天都贏，但是只要你再舉一下，那一下就是你贏。', '一顆飄著的小石頭', ['#E3DCF0', '#7F739C']],
  ['volca', '壓力火山', '', '期中、報告、實習，全部一起來。', '全世界的煩惱都塞在牠肚子裡，快要噴出來了。流汗是最好的洩氣閥，大家一起幫牠消一點。', '一塊涼掉的火山石', ['#FBD9C9', '#E08A66']],
  ['quilt', '棉被海嘯', '', '外面十度，被窩二十八度。', '冬天早上六點，從宿舍一路捲到校門口。一個人爬不出來，一百個人可以一起把牠摺好。', '一塊摺成豆腐的棉被', ['#FFE3EB', '#F0A6BC']],
  ['spide', '演算法蜘蛛', '', '下一支，你一定會喜歡。', '牠知道你喜歡什麼，所以你走不掉。全世界一起把手機放下十分鐘，牠的網就破了。', '十分鐘的安靜', ['#3B3570', '#191640']],
  ['price', '漲價暴龍', '', '雞胸肉又漲五塊，要不要？', '牠一走過，菜單上的數字就全部改一遍。大家一起買、一起煮、一起分，牠就變小了。', '一張去年的菜單', ['#E9F2CC', '#A3C070']],
  ['smog', '紫爆霾霾', '', '今天空氣不好，全部待在家吧。', '從煙囪裡長出來的，把整座城市罩成紫色。那天不要在外面跑，全部的人進重訓室集合。', '一口很乾淨的空氣', ['#E0D6EC', '#8E7CB0']],
  ['busyy', '忙完這陣子大樓', '', '等我忙完這陣子再說。', '一百零一層，每一層的燈都亮著，每一層都在說下禮拜就會好一點。先空三十分鐘出來，燈會一盞一盞關掉。', '準時下班的一張卡', ['#DCE5F4', '#7F98C6']],
  ['monda', '星期一', '', '又是我。', '全世界最準時的魔王，七天來一次，從來不請假。一個人面對牠很難，大家一起，就只是星期一而已。', '一個星期五的下午', ['#DAE2F4', '#7C90C6']],
  ['virus', '哈啾大王', '', '哈……哈……哈啾！', '一個噴嚏就傳遍整間教室。用完器材擦一下、水喝夠、早點睡，大家都做，牠就沒有地方住了。', '一包還沒拆的衛生紙', ['#E2F3D2', '#9CC678']],
].map(foe);
export const FOE = Object.fromEntries([...FOES, ...GIANTS, ...WORLDS].map(f => [f.id, f]));
