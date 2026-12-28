// 登入、好友、隊伍、現場回報、紀錄存到帳號：網路讀寫都在這裡。誰能做什麼由 firestore.rules 決定。
// 朋友看得到的只有 core.js 的 card() 和 live()；整份紀錄登入後才會上傳，而且只有自己讀得到。
import { FIREBASE, RECAPTCHA } from './config.js';
import { card, live, readBody, readCard, readChat, readDays, readLabel, readLive, readLog, readMachine, readMeal, readMenu, readTable, readWish, within, ymd } from './core.js';
import { EQUIP, LIST, MIX, MUSCLES } from './data.js';
export const AI = !!(FIREBASE && RECAPTCHA);   // 有開通才顯示拍照鈕

// 從 Google 官方網址載入，有需要才載，所以不用好友圈的人不會多下載
let sdk, F, eye;
const get = (...names) => Promise.all(names.map(k => import(`https://www.gstatic.com/firebasejs/13.5.1/firebase-${k}.js`)));
const load = () => sdk ||= get('app', 'auth', 'firestore-lite')
  .then(([a, b, c]) => { const app = a.initializeApp(FIREBASE); F = { ...b, ...c, app, auth: b.getAuth(app), db: c.getFirestore(app) }; });
export const watch = cb => load().then(() => F.onAuthStateChanged(F.auth, cb));
export const login = () => F.signInWithPopup(F.auth, new F.GoogleAuthProvider());
export const ready = load;
export const logout = () => F.signOut(F.auth);

const stop = say => Object.assign(new Error(say), { say });   // 直接給使用者看的錯誤
const me = () => F.auth.currentUser.uid, ref = (...p) => F.doc(F.db, ...p);
const read = async (...p) => (await F.getDoc(ref(...p))).data() || null;
const find = async (name, ...w) => (await F.getDocs(F.query(F.collection(F.db, name), F.where(...w)))).docs.map(d => ({ id: d.id, ...d.data() }));
// 先讀再改，中間有人改過會自動重來，才不會蓋掉彼此。fn 回傳 null = 刪掉
const change = (r, fn, none) => F.runTransaction(F.db, async t => { const d = (await t.get(r)).data(); if (!d) throw stop(none); const n = fn(d); n ? t.update(r, n) : t.delete(r); });

const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map(n => ABC[n % 32]).join('');
// 整段分享訊息貼進來也讀得懂
const tidy = text => { const c = text.toUpperCase().split(/[^A-Z0-9]+/).find(x => /^[2-9A-HJ-NP-Z]{6}$/.test(x)); if (!c) throw stop('代碼是 6 個英文或數字，沒有 0、1、I、O'); return c; };
// 代碼有十億種。真的撞到別人的，規則會擋下來，換一個再試
const withCode = async job => { try { await job(newCode()); } catch (e) { if (e.code !== 'permission-denied') throw e; await job(newCode()); } };

export const signUp = (st, name) => withCode(code => { const { prev, ...c } = card(st), b = F.writeBatch(F.db); b.set(ref('codes', code), { uid: me() }); b.set(ref('users', me()), { ...c, name, code, cheers: [] }); return b.commit(); });

const diff = (now, was) => Object.fromEntries(Object.entries(now).filter(([k, v]) => v !== was[k]));
const cell = (st, name) => { const { level, wk, days, prev } = card(st); return { name, level, wk, now: days, prev }; };
// 更新自己的名片（有變才寫），再讀好友和隊伍。這台的紀錄比雲端舊就只更新名字，免得用電腦登入看好友時，把手機練的等級蓋掉
// shortcut: 每位好友每次讀 2 筆（名片＋規則查關係）。免費額度一天 5 萬筆，10 位好友大約撐 1,500 次開啟；不夠時改成一份彙整文件
export async function sync(st, name) {
  const mine = await read('users', me());
  if (!mine) return { mine, pairs: [], pals: [], team: null };
  const { prev, ...c } = card(st), newer = c.didAt >= mine.didAt, edit = diff({ ...(newer && c), name: name || mine.name }, mine);
  if (c.didAt > mine.didAt) edit.cheers = [];   // 新的一次訓練，擊掌重新算
  if (Object.keys(edit).length) await F.updateDoc(ref('users', me()), edit);
  Object.assign(mine, edit);
  const [pairs, [team = null]] = await Promise.all(['friends', 'teams'].map(n => find(n, 'uids', 'array-contains', me()))), spot = team && (newer ? cell(st, mine.name) : { ...team.who[me()], name: mine.name });
  if (team && Object.keys(diff(spot, team.who[me()])).length) { await F.updateDoc(ref('teams', team.id), { [`who.${me()}`]: spot }); team.who[me()] = spot; }
  const pals = await Promise.all(pairs.filter(p => p.state === 'yes').map(async p => { const uid = p.uids.find(u => u !== me()), d = await read('users', uid).catch(() => null); return d && { ...readCard(d), ...readLive(await read('live', uid).catch(() => null)), uid, pair: p.id }; }));
  return { mine: { ...readCard(mine), code: mine.code }, pairs, pals: pals.filter(Boolean).sort((a, b) => b.didAt - a.didAt), team };
}

// 上線狀態、最近的動作、穿搭。跟名片分開，安全規則還沒更新時只有這裡失敗，好友圈照常
export const beat = (st, on) => { const x = live(st); return F.setDoc(ref('live', me()), { ...x, on: on === false ? 0 : x.on, seen: st.unseen ? null : F.serverTimestamp() }); };
export const peek = pals => Promise.all(pals.map(async p => ({ ...p, ...readLive(await read('live', p.uid).catch(() => null)) })));

// ---------- 雲端備份：整份紀錄壓縮成一份文件，只有自己讀得到 ----------
const pipe = async (data, how) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(how)).arrayBuffer());
export async function pull() { const d = await read('saves', me()); return d && { n: d.n, text: new TextDecoder().decode(await pipe(d.z.toUint8Array(), new DecompressionStream('gzip'))) }; }
// was 要等於雲端現在那版的編號，規則才讓寫：別台先寫過就會被擋下來，要先合併
export async function push(text, n, was) {
  const z = await pipe(new TextEncoder().encode(text), new CompressionStream('gzip')); if (z.length > 9e5) throw stop('紀錄太大，雲端放不下，請改用匯出備份');
  return F.setDoc(ref('saves', me()), { z: F.Bytes.fromUint8Array(z), n, was, at: F.serverTimestamp() });
}
export const wipe = () => F.deleteDoc(ref('saves', me()));

export async function ask(input, { mine, pairs }) {
  const code = tidy(input);
  if (code === mine.code) throw stop('這是你自己的代碼');
  const uid = (await read('codes', code))?.uid;
  if (!uid) throw stop('找不到這個代碼，再檢查一次');
  const uids = [me(), uid].sort(), id = uids.join('_'), old = pairs.find(p => p.id === id), byMe = old?.by === me();
  if (old?.state === 'yes') throw stop('你們已經是好友了');
  if (old?.state === 'ask') { if (byMe) throw stop('已經送過了，等對方同意'); return accept(id); }
  if (old) { if (!byMe) throw stop('這個代碼目前不能加'); await cancel(id); }   // 之前是我移除的，重新邀請
  await F.setDoc(ref('friends', id), { uids, by: me(), state: 'ask', name: mine.name, code });
}
export const accept = id => F.updateDoc(ref('friends', id), { state: 'yes', by: me() });
// 拒絕、封鎖：這份關係留著，記成是我擋的，對方就不能再送邀請；cancel 是整份刪掉，對方可以再邀請
export const refuse = q => F.updateDoc(ref('friends', q.id), { state: 'no', by: me(), name: '', code: '', ...(q.log?.length && { log: [] }) });   // 聊天一起清掉
export const cancel = id => F.deleteDoc(ref('friends', id));
// ---------- 聊天、參觀小鎮 ----------
// 聊天就存在兩個人的那份關係裡，最多 40 則。只能在最後面加自己的一則，安全規則會檢查
export async function tell(id, k, v) { let log; await change(ref('friends', id), d => { if (d.state !== 'yes') throw stop('你們現在不是好友'); return { log: log = [...(d.log || []).slice(-39), { u: me(), t: Date.now(), k, v }] }; }, '找不到這位好友').catch(e => { throw e.code === 'permission-denied' ? stop('還不能傳：Firebase 的安全規則要更新一次') : e; }); return log; }
// 檢舉：m 是他傳的哪一則（沒選就是檢舉這個人的名字或造型），no 是那一則在聊天紀錄裡的第幾則，規則會對。寫進去以後只有開發者看得到
export async function flag(f, { m, why, note }) { const no = m ? (await read('friends', f.pair)).log.findIndex(x => x.t === m.t && x.u === f.uid) : 0; return F.setDoc(ref('flags', `${me()}_${f.uid}_${m ? m.t : 0}`), { by: me(), who: f.uid, name: f.name, why, kind: m ? m.k : 'name', text: m ? m.v : '', said: m ? m.t : 0, no, note, at: F.serverTimestamp() }); }
export const hear = async id => readChat((await read('friends', id))?.log);
export const inbox = () => find('friends', 'uids', 'array-contains', me());
export const putTown = z => F.setDoc(ref('towns', me()), { z, at: F.serverTimestamp() });
export const seeTown = async uid => (await read('towns', uid))?.z || '';
// 世界魔王：每週一份總和，底下是每個人自己打了幾下。wks 是這週、上週、上上週，pts 是我這週和上週該有幾下。
// 比資料庫裡記的多，就把多的補上去（自己的和總和一起寫，才不會對不起來）。上上週已經結束，開著的時候只讀一次
const over = {};
export async function world([now, last, old], pts) {
  const hit = (wk, n) => F.runTransaction(F.db, async t => { const all = ref('world', wk), own = ref('world', wk, 'hits', me()), d = (await t.get(all)).data() || { n: 0, who: 0 }, was = (await t.get(own)).data()?.n || 0; if (n <= was) return d; const sum = { n: d.n + n - was, who: d.who + (was ? 0 : 1) }; t.set(all, sum); t.set(own, { n }); return sum; }), get = (wk, n) => (n > 0 ? hit(wk, n) : read('world', wk));
  return { [now]: await get(now, pts[0]), [last]: await get(last, pts[1]), [old]: old in over ? over[old] : (over[old] = await read('world', old)) };
}
export const clap = uid => change(ref('users', uid), d => ({ cheers: d.cheers.includes(me()) ? d.cheers.filter(u => u !== me()) : [...d.cheers, me()] }), '找不到這位好友');

export const newTeam = (st, name) => withCode(code => F.setDoc(ref('teams', code), { uids: [me()], who: { [me()]: cell(st, name) } }));
export const joinTeam = async (st, name, input) => change(ref('teams', tidy(input)), d => { if (d.uids.length > 5) throw stop('這隊已經滿 6 人'); return { uids: [...d.uids, me()], who: { ...d.who, [me()]: cell(st, name) } }; }, '找不到這個隊伍代碼');
export const leaveTeam = (id, uid = me()) => change(ref('teams', id), d => { const uids = d.uids.filter(u => u !== uid), { [uid]: gone, ...who } = d.who; return uids.length ? { uids, who } : null; }, '這隊已經解散了');

// shortcut: 只有中大重訓室有回報，要開放其他健身房時在 reports 加上健身房欄位
export const reports = async () => (await find('reports', 'at', '>', F.Timestamp.fromMillis(Date.now() - 18e5))).map(r => ({ ...r, at: r.at.toMillis() }));
export const report = (equip, busy) => F.setDoc(ref('reports', `${equip}_${me()}`), { equip, uid: me(), busy, at: F.serverTimestamp() }).catch(e => { throw e.code === 'permission-denied' ? stop('同一種器材一分鐘只能回報一次') : e; });

// 刪除帳號：雲端上跟自己有關的都刪掉，手機裡的訓練紀錄不動
export async function erase(weeks) {
  const user = F.auth.currentUser, uid = user.uid;
  await F.reauthenticateWithPopup(user, new F.GoogleAuthProvider());   // 刪帳號前 Google 會要求重新登入一次
  const [mine, pairs, teams, mineReports] = await Promise.all([read('users', uid), find('friends', 'uids', 'array-contains', uid), find('teams', 'uids', 'array-contains', uid), find('reports', 'uid', '==', uid)]);
  for (const t of teams) await leaveTeam(t.id);
  await Promise.all(['live', 'saves', 'towns'].map(k => F.deleteDoc(ref(k, uid)).catch(() => {})));   // 規則還沒更新時沒有這兩份，刪不到就算了
  await Promise.all(weeks.map(wk => F.deleteDoc(ref('world', wk, 'hits', uid)).catch(() => {})));
  const b = F.writeBatch(F.db);
  for (const p of pairs) if (p.state !== 'no' || p.by === uid) b.delete(ref('friends', p.id));
  for (const r of mineReports) b.delete(ref('reports', r.id));
  if (mine) { b.delete(ref('codes', mine.code)); b.delete(ref('users', uid)); }
  await b.commit();
  await F.deleteUser(user);
}

// ---------- AI：Firebase AI Logic 的免費 Gemini。看照片（食物、菜單、器材、課表）、讀句子、跟阿鐵聊天 ----------
// 免費額度是整個專案一起用，每個模型分開算：輕量的一天大約 500 次，聰明的大約 20 次。其中一個用完、太忙或停用，就換另一個。
// 有時候會一直沒有回音，30 秒還沒回也換另一個。
// 兩個都停用時，到 firebase.google.com/docs/ai-logic/models 挑寫著 billing not required 的
const LITE = 'gemini-3.5-flash-lite', SMART = 'gemini-4-hydrogen';
const either = async (job, a, b) => { try { return await within(job(a), 30); } catch (e) { if (!e.late && ![404, 429, 503].includes(e.customErrorData?.status)) throw e; return within(job(b), 40); } };
const MEAL = '這是一餐的照片。列出看得到的每樣食物，用台灣習慣的中文名稱，估計可食部分的公克數，以及這個份量的熱量（大卡）、蛋白質、脂肪、碳水化合物（公克）。如果拍的是包裝上的營養標示，就只回一項，數字照標示的每份填，不要自己估。照片裡沒有食物就回傳空陣列。';
const gate = () => eye ||= load().then(() => get('ai', 'app-check')).then(([a, c]) => {
  c.initializeAppCheck(F.app, { provider: new c.ReCaptchaEnterpriseProvider(RECAPTCHA), isTokenAutoRefreshEnabled: true });
  return [a, a.getAI(F.app, { backend: new a.GoogleAIBackend() })];
}).catch(e => { eye = null; throw e; });
// shape：要 AI 照什麼格式回。文字 t、數字 n，一列一列的用 rows
const lens = (model, shape) => gate().then(([a, ai]) => { const { Schema: S } = a, t = S.string(), n = S.number(), row = properties => S.object({ properties }); return a.getGenerativeModel(ai, { model, generationConfig: { responseMimeType: 'application/json', responseSchema: shape({ t, n, row, rows: p => S.array({ items: row(p) }), list: S.array({ items: t }) }) } }); });
// 縮小再重新存成 JPEG：傳得快，也順便拿掉照片裡的拍攝地點
async function small(file, px, top) {   // top：上面裁掉幾成
  const img = await createImageBitmap(file, { resizeWidth: px, resizeQuality: 'high' }).catch(() => { throw stop('這個檔案打不開，換一張照片'); }), y = Math.round(img.height * top), h = img.height - y, k = Math.min(1, px / Math.max(img.width, h)), cv = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(h * k) });
  cv.getContext('2d').drawImage(img, 0, y, img.width, h, 0, 0, cv.width, cv.height); img.close();   // 手機一張照片攤開來要 50 MB 以上，用完馬上還
  return cv.toDataURL('image/jpeg', .82).split(',')[1];
}
const WHY = { 401: '登入過期了，到「好友」重新登入', 403: 'App Check 沒過：檢查 reCAPTCHA 金鑰的網域，還有 App Check 有沒有註冊這個 App', 404: 'AI 模型停用了，要換 social.js 裡的 LITE 和 SMART', 429: '免費額度用完了。等一分鐘再試，還是不行就要等下午四點重新計算', 503: 'Google 那邊太忙，等一下再試' };
// 看照片：px 是最長邊縮到多大；read：回來的一律再檢查一次
const see = async (file, px, prompt, shape, read, { top = 0, quick } = {}) => {   // quick：字很清楚的截圖，先用輕量的那個，快很多
  const data = await small(file, px, top);
  try { return read((await either(async m => (await lens(m, shape)).generateContent([prompt, { inlineData: { data, mimeType: 'image/jpeg' } }]), ...(quick ? [LITE, SMART] : [SMART, LITE]))).response.text()); }
  catch (e) { throw why(e, e instanceof SyntaxError ? 'AI 回的內容看不懂，再拍一次' : '辨識失敗，等一下再試'); }
};
const names = o => Object.entries(o).map(([k, v]) => `${k}=${v.name || v}`).join('、'), MOVES = () => LIST.filter(e => e.pat || e.equip).map(e => `${e.id}=${e.name}`).join('、');
export const photo = file => see(file, 1024, MEAL, ({ t, n, rows }) => rows({ name: t, grams: n, kcal: n, protein: n, fat: n, carbs: n }), readMeal);
export const label = file => see(file, 1600, '這是食品包裝上的營養標示。照標示上的字讀，不要估。size 是「每一份量」幾公克或毫升，count 是「本包裝含」幾份。kcal 熱量（大卡，只寫千焦就除以 4.184）、protein 蛋白質、fat 總脂肪、carbs 總碳水化合物（公克），都讀「每份」那一欄；標示只有「每 100 公克（毫升）」時就讀那一欄，size 填 100、count 填 1。name 是包裝上看得到的品名，看不到就留空。不是營養標示就全部填 0。', ({ t, n, row }) => row({ name: t, size: n, count: n, kcal: n, protein: n, fat: n, carbs: n }), readLabel);
export const steps = file => see(file, 1280, `這是手機健康 App 的截圖。今天是 ${ymd()}。每一天一列：date 是 YYYY-MM-DD，只看得到星期幾或「昨天」就自己換算，沒有日期就當成今天。steps 步數；min 活動或運動時間（換算成分鐘）；kcal 活動或動態消耗的熱量（大卡）；burn 整天總消耗的熱量；km 移動距離（公里）。看不到的填 0，不要猜。目標、平均值、心率、體重都不要列。都看不到就回傳空陣列。`, ({ t, n, rows }) => rows({ date: t, steps: n, min: n, kcal: n, burn: n, km: n }), readDays, { quick: 1 });
export const machine = file => see(file, 1024, `這是健身房裡的一台器材或訓練用品。equip 從器材清單選最像的一台填代號，都不像就填空字串。moves 從動作清單挑這台能做的，填代號，最多 6 個。part 填主要練的部位代號。name 用台灣健身房常講的中文名稱。照片裡沒有器材就全部留空。\n器材：${names(EQUIP)}\n動作：${MOVES()}\n部位：${names(MUSCLES)}`, ({ t, row, list }) => row({ name: t, equip: t, moves: list, part: t }), readMachine);
export const menu = file => see(file, 1600, '這是餐廳或攤販的菜單。列出看得到、可以當一餐主食或主菜的品項，最多 30 個，飲料和甜點不用。name 照菜單上的字，price 是價錢（看不到就填 0），再用台灣一般份量估計一份的熱量（大卡）和蛋白質（公克）。不是菜單就回傳空陣列。', ({ t, n, rows }) => rows({ name: t, price: n, kcal: n, protein: n }), readMenu);
export const body = (file, top) => see(file, 1600, '這是身體數值的紀錄，可能是 InBody 報告，也可能是手寫的表格。一次測量一列；同一張有前測和後測，就分成兩列，最多 4 列。看不清楚或沒寫的填 0，不要猜，也不要用別的數字推算。date 是測量日期，寫「月-日」，紙上有年份才寫「年-月-日」；weight 體重（公斤）；fat 體脂肪率（%）；bmr 基礎代謝率（大卡）；muscle 骨骼肌重（公斤）；rate 骨骼肌率（紙上寫 % 的填這裡，muscle 就填 0）；waist 腰圍、hip 臀圍（公分）；armL、armR 左手和右手彎曲時的手臂圍，沒分彎曲就填寫的那個；thighL、thighR 左腿和右腿的大腿圍。姓名、系級、學號、性別、年齡都不要回。不是身體數值的紀錄就回傳空陣列。', ({ t, n, rows }) => rows({ date: t, weight: n, fat: n, bmr: n, muscle: n, rate: n, waist: n, hip: n, armL: n, armR: n, thighL: n, thighR: n }), readBody, { top });
export const timetable = file => see(file, 1600, '這是大學的課表。一天一行，列出有課的節次，格式是星期的國字加節次代號，例如「一234」「三56」。節次代號只有 1 2 3 4 Z 5 6 7 8 9 A B C，對應 8 點到 20 點每小時一節，Z 是 12 點，5 是 13 點，A 是 18 點。課名、老師、姓名、學號都不要回。不是課表就回傳空陣列。', ({ list }) => list, readTable);
// 看句子：手機裡的規則讀不懂時才問
const parse = async (text, prompt, shape, read) => { try { return read((await either(async m => (await lens(m, shape)).generateContent(`${prompt}\n\n句子：${text.slice(0, 400)}`), LITE, SMART)).response.text()); } catch (e) { throw why(e, '現在連不上 AI，換個說法試試'); } };
export const askLog = text => parse(text, `把這句話裡做過的重訓和有氧整理出來。id 從清單選最接近的動作代號，清單沒有的就略過。kg 是重量（啞鈴填單支，沒講填 0），reps 是一組幾下（有氧填分鐘、棒式填秒數），sets 是幾組。沒有講次數的略過，不要自己編。\n動作：${MOVES()}`, ({ t, n, rows }) => rows({ id: t, kg: n, reps: n, sets: n }), readLog);
// 找不到的食物請 AI 估一份
export const askFood = text => parse(text, '使用者說他吃了這些東西。一樣一列，名稱用台灣習慣的說法；份量照他說的，沒說就抓台灣常見的一份（便當含飯和配菜算一樣）。估可食部分的公克數，以及這個份量的熱量（大卡）、蛋白質、脂肪、碳水化合物（公克）。不是食物就回傳空陣列。', ({ t, n, rows }) => rows({ name: t, grams: n, kcal: n, protein: n, fat: n, carbs: n }), readMeal);
export const askWish = text => parse(text, `使用者想臨時改今天的訓練。從這句話整理條件，沒講到的就留空或填 0，不要自己加。minutes 是有幾分鐘；only 是只能用的器材代號；avoid 是不能用的器材代號；off 是今天不練的部位代號；mix 是想練哪一份的代號。\n器材：${names(EQUIP)}\n部位：${names(MUSCLES)}\n課表：${names(MIX)}`, ({ t, n, row, list }) => row({ minutes: n, only: list, avoid: list, off: list, mix: t }), readWish);
const why = (e, say) => stop(e.late ? 'AI 太久沒有回，等一下再試' : e.code === 'api-not-enabled' ? 'Firebase 還沒開啟 AI Logic' : WHY[e.customErrorData?.status] || (navigator.onLine ? say : '現在沒有網路'));
// 聊天：past 是前幾句，facts 是使用者的近況，notes 是跟問題有關的觀念。這次的問題放最後
export async function chat(q, past, facts, notes, name) {
  try {
    const [[a, ai], { SYSTEM }] = await Promise.all([gate(), import('./coach.js')]);
    // 對話要從使用者開始、一人一句輪流，剛才那句還沒回答的先拿掉
    const turns = []; for (const m of past) { const role = m.me ? 'user' : 'model'; if (role !== (turns.at(-1)?.role || 'model')) turns.push({ role, parts: [{ text: m.text }] }); } if (turns.at(-1)?.role === 'user') turns.pop();
    const say = m => a.getGenerativeModel(ai, { model: m, systemInstruction: SYSTEM.replace('阿鐵', name), generationConfig: { maxOutputTokens: 2048 } }).startChat({ history: turns }).sendMessage(`筆記：\n${notes || '這題沒有對到的筆記'}\n\n使用者的近況（給你參考，不用重複）：\n${facts}\n\n他現在問：${q}`);
    const text = (await either(say, LITE, SMART)).response.text().trim(); if (!text) throw 0; return text.slice(0, 900);
  } catch (e) { throw why(e, '現在連不上 AI，等一下再問'); }
}
