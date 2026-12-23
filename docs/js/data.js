// 靜態資料：部位、器材、動作庫、課表骨架、食物。想加動作或改課表，改這個檔就好。

export const MUSCLES = { chest: '胸', back: '背', legs: '腿', shoulder: '肩', arms: '手臂', core: '核心', cardio: '心肺' };

// 松鼠鎮：練哪個部位蓋哪種房子。顏色也用在記錄表單的部位按鈕
export const HALL = {
  chest: ['臥推館', '#E2574C'], back: ['攀岩塔', '#4C86D9'], legs: ['腿力神殿', '#3BA776'], shoulder: ['扛水塔', '#E0A21F'],
  arms: ['打鐵舖', '#D9782F'], core: ['瑜伽館', '#2FB0A6'], cardio: ['風車', '#E878A6'], tree: ['橡樹', '#5FB169'],
};

export const EQUIP = {
  rack: '槓鈴架（臥推／深蹲）', smith: '史密斯機', db: '啞鈴＋訓練椅', cable: 'Cable 滑輪機', mat: '墊上空間', bar: '單槓／雙槓',
  assist: '輔助引體向上機', lat: '滑輪下拉機', row: '坐姿划船機', chest: '坐姿胸推機', fly: '蝴蝶機', shoulder: '肩推機',
  legpress: '腿推機', legext: '腿伸展機', legcurl: '腿彎舉機', hip: '髖外展／內收機', back45: '羅馬椅', ab: '腹部訓練機', curl: '二頭彎舉機', tri: '三頭訓練機',
  tread: '跑步機', bike: '健身車', ellip: '橢圓機', rower: '划船機（有氧）', stair: '登階機',
};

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
flym,蝴蝶機夾胸,fly,chest,,fly,i,kg
cablefly,Cable 夾胸,fly,chest,,cable,i,kg
dbfly,啞鈴飛鳥,fly,chest,,db,i,db
ohp,槓鈴肩推,press,shoulder,arms,rack,c,kg
dbohp,坐姿啞鈴肩推,press,shoulder,arms,db,c,db
shoulderm,機械肩推,press,shoulder,arms,shoulder,c,kg
smithohp,史密斯肩推,press,shoulder,arms,smith,c,kg
lateral,啞鈴側平舉,side,shoulder,,db,i,db
cablelat,Cable 側平舉,side,shoulder,,cable,i,kg
facepull,Cable 面拉,rear,shoulder,back,cable,i,kg
rearfly,俯身啞鈴飛鳥,rear,shoulder,back,db,i,db
latpull,滑輪下拉,pulldown,back,arms,lat,c,kg
asspull,輔助引體向上,pulldown,back,arms,assist,c,as
pullup,引體向上,pulldown,back,arms,bar,c,bw
cablepull,Cable 直臂下壓,pulldown,back,,cable,i,kg
rowm,坐姿划船（機械）,row,back,arms,row,c,kg
cablerow,Cable 坐姿划船,row,back,arms,cable,c,kg
dbrow,單臂啞鈴划船,row,back,arms,db,c,kg
bbrow,槓鈴划船,row,back,arms,rack,c,kg
squat,槓鈴深蹲,squat,legs,core,rack,c,kg
goblet,高腳杯深蹲,squat,legs,core,db,c,kg
legpress,腿推,squat,legs,,legpress,c,kg
bss,保加利亞分腿蹲,squat,legs,core,db,c,db
smithsquat,史密斯深蹲,squat,legs,,smith,c,kg
bwsquat,徒手深蹲,squat,legs,,mat,c,bw
deadlift,槓鈴硬舉,hinge,legs,back core,rack,c,kg
dbrdl,啞鈴羅馬尼亞硬舉,hinge,legs,back,db,c,db
bbrdl,槓鈴羅馬尼亞硬舉,hinge,legs,back,rack,c,kg
backext,羅馬椅挺身,hinge,legs,back,back45,c,bw
bridge,臀橋,hinge,legs,core,mat,c,bw
legext,腿伸展,quad,legs,,legext,i,kg
legcurl,腿彎舉,ham,legs,,legcurl,i,kg
hipm,髖外展,ham,legs,,hip,i,kg
calf,啞鈴提踵,calf,legs,,db,i,db
dbcurl,啞鈴彎舉,curl,arms,,db,i,db
cablecurl,Cable 彎舉,curl,arms,,cable,i,kg
bbcurl,槓鈴彎舉,curl,arms,,rack,i,kg
curlm,二頭彎舉機,curl,arms,,curl,i,kg
pushdown,Cable 三頭下壓,tri,arms,,cable,i,kg
ohext,啞鈴過頭伸展,tri,arms,,db,i,kg
trim,三頭訓練機,tri,arms,,tri,i,kg
hangleg,懸吊抬腿,core,core,,bar,i,bw
crunch,捲腹,core,core,,mat,i,bw
plank,棒式,core,core,,mat,i,sec
cablecrunch,Cable 捲腹,core,core,,cable,i,kg
abm,腹部訓練機,core,core,,ab,i,kg
tread,跑步機,cardio,cardio,,tread,t,min
bike,健身車,cardio,cardio,,bike,t,min
ellip,橢圓機,cardio,cardio,,ellip,t,min
rower,划船機,cardio,cardio,,rower,t,min
stair,登階機,cardio,cardio,,stair,t,min
lunge,弓箭步,,legs,core,mat,c,bw
climber,登山者,,core,legs,mat,i,sec`;

export const LIST = ROWS.trim().split('\n').map(r => {
  const [id, name, pat, main, also, equip, kind, load] = r.split(',');
  return { id, name, pat, main, also: also ? also.split(' ') : [], equip, kind, load };
});
export const EX = Object.fromEntries(LIST.map(e => [e.id, e]));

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

// 中大節次，每節 50 分鐘：1 是 8:00，Z 是中午 12:00，A 是 18:00（課務組「課程時間表使用說明」）
export const PERIODS = '1234Z56789ABC';

// 一鍵加入：名稱、蛋白質、大卡、脂肪、碳水。約略值，實際以包裝營養標示為準
export const FOODS = [['雞蛋 1 顆', 7, 74, 5, 1], ['雞胸肉 100g', 23, 117, 2, 1], ['無糖豆漿 400ml', 14, 140, 7, 3], ['鮮乳 290ml', 9, 188, 10, 15], ['乳清 1 份', 24, 120, 2, 3], ['便當主菜一掌心', 21, 200, 12, 3], ['白飯 1 碗', 8, 280, 0, 60], ['香蕉 1 根', 2, 90, 0, 22]];
