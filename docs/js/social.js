// 登入、好友、隊伍、現場回報、雲端備份：網路讀寫都在這裡。誰能做什麼由 firestore.rules 決定。
// 朋友看得到的只有 core.js 的 card() 和 live()；整份紀錄只有自己打開雲端備份才會上傳，而且只有自己讀得到。
import { FIREBASE, RECAPTCHA } from './config.js';
import { SYSTEM } from './coach.js';
import { card, live, readCard, readLive, readMeal } from './core.js';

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
export const refuse = id => F.updateDoc(ref('friends', id), { state: 'no', by: me(), name: '', code: '' });
export const cancel = id => F.deleteDoc(ref('friends', id));
export const clap = uid => change(ref('users', uid), d => ({ cheers: d.cheers.includes(me()) ? d.cheers.filter(u => u !== me()) : [...d.cheers, me()] }), '找不到這位好友');

export const newTeam = (st, name) => withCode(code => F.setDoc(ref('teams', code), { uids: [me()], who: { [me()]: cell(st, name) } }));
export const joinTeam = async (st, name, input) => change(ref('teams', tidy(input)), d => { if (d.uids.length > 5) throw stop('這隊已經滿 6 人'); return { uids: [...d.uids, me()], who: { ...d.who, [me()]: cell(st, name) } }; }, '找不到這個隊伍代碼');
export const leaveTeam = (id, uid = me()) => change(ref('teams', id), d => { const uids = d.uids.filter(u => u !== uid), { [uid]: gone, ...who } = d.who; return uids.length ? { uids, who } : null; }, '這隊已經解散了');

// shortcut: 只有中大重訓室有回報，要開放其他健身房時在 reports 加上健身房欄位
export const reports = async () => (await find('reports', 'at', '>', F.Timestamp.fromMillis(Date.now() - 18e5))).map(r => ({ ...r, at: r.at.toMillis() }));
export const report = (equip, busy) => F.setDoc(ref('reports', `${equip}_${me()}`), { equip, uid: me(), busy, at: F.serverTimestamp() }).catch(e => { throw e.code === 'permission-denied' ? stop('同一種器材一分鐘只能回報一次') : e; });

// 刪除帳號：雲端上跟自己有關的都刪掉，手機裡的訓練紀錄不動
export async function erase() {
  const user = F.auth.currentUser, uid = user.uid;
  await F.reauthenticateWithPopup(user, new F.GoogleAuthProvider());   // 刪帳號前 Google 會要求重新登入一次
  const [mine, pairs, teams, mineReports] = await Promise.all([read('users', uid), find('friends', 'uids', 'array-contains', uid), find('teams', 'uids', 'array-contains', uid), find('reports', 'uid', '==', uid)]);
  for (const t of teams) await leaveTeam(t.id);
  await Promise.all(['live', 'saves'].map(k => F.deleteDoc(ref(k, uid)).catch(() => {})));   // 規則還沒更新時沒有這兩份，刪不到就算了
  const b = F.writeBatch(F.db);
  for (const p of pairs) if (p.state !== 'no' || p.by === uid) b.delete(ref('friends', p.id));
  for (const r of mineReports) b.delete(ref('reports', r.id));
  if (mine) { b.delete(ref('codes', mine.code)); b.delete(ref('users', uid)); }
  await b.commit();
  await F.deleteUser(user);
}

// ---------- AI：Firebase AI Logic 的免費 Gemini。拍照算營養、跟阿鐵聊天 ----------
// 免費額度是整個專案一起用，每個模型分開算：輕量的一天大約 500 次，聰明的大約 20 次。其中一個用完、太忙或停用，就換另一個。
// 兩個都停用時，到 firebase.google.com/docs/ai-logic/models 挑寫著 billing not required 的
const LITE = 'gemini-3.5-flash-lite', SMART = 'gemini-4-hydrogen';
const either = async (job, a, b) => { try { return await job(a); } catch (e) { if (![404, 429, 503].includes(e.customErrorData?.status)) throw e; return job(b); } };
const PROMPT = '這是一餐的照片。列出看得到的每樣食物，用台灣習慣的中文名稱，估計可食部分的公克數，以及這個份量的熱量（大卡）、蛋白質、脂肪、碳水化合物（公克）。照片裡沒有食物就回傳空陣列。';
const gate = () => eye ||= load().then(() => get('ai', 'app-check')).then(([a, c]) => {
  c.initializeAppCheck(F.app, { provider: new c.ReCaptchaEnterpriseProvider(RECAPTCHA), isTokenAutoRefreshEnabled: true });
  return [a, a.getAI(F.app, { backend: new a.GoogleAIBackend() })];
}).catch(e => { eye = null; throw e; });
const lens = model => gate().then(([a, ai]) => {
  const n = a.Schema.number();
  return a.getGenerativeModel(ai, { model, generationConfig: { responseMimeType: 'application/json', responseSchema: a.Schema.array({ items: a.Schema.object({ properties: { name: a.Schema.string(), grams: n, kcal: n, protein: n, fat: n, carbs: n } }) }) } });
});
// 縮到 1024 再重新存成 JPEG：傳得快，也順便拿掉照片裡的拍攝地點
async function small(file) {
  const img = await createImageBitmap(file).catch(() => { throw stop('這個檔案打不開，換一張照片'); }), k = Math.min(1, 1024 / Math.max(img.width, img.height)), cv = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', .82).split(',')[1];
}
const WHY = { 401: '登入過期了，到「好友」重新登入', 403: 'App Check 沒過：檢查 reCAPTCHA 金鑰的網域，還有 App Check 有沒有註冊這個 App', 404: 'AI 模型停用了，要換 social.js 裡的 LITE 和 SMART', 429: '免費額度用完了。等一分鐘再試，還是不行就要等下午四點重新計算', 503: 'Google 那邊太忙，等一下再試' };
export async function photo(file) {
  const data = await small(file);
  try { return readMeal((await either(async m => (await lens(m)).generateContent([PROMPT, { inlineData: { data, mimeType: 'image/jpeg' } }]), SMART, LITE)).response.text()); }
  catch (e) { throw why(e, e instanceof SyntaxError ? 'AI 回的內容看不懂，再拍一次' : '辨識失敗，等一下再試'); }
}
const why = (e, say) => stop(e.code === 'api-not-enabled' ? 'Firebase 還沒開啟 AI Logic' : WHY[e.customErrorData?.status] || (navigator.onLine ? say : '現在沒有網路'));
// 聊天：past 是前幾句，facts 是使用者的近況。這次的問題放最後
export async function chat(q, past, facts) {
  try {
    const [a, ai] = await gate();
    // 對話要從使用者開始、一人一句輪流，剛才那句還沒回答的先拿掉
    const turns = []; for (const m of past) { const role = m.me ? 'user' : 'model'; if (role !== (turns.at(-1)?.role || 'model')) turns.push({ role, parts: [{ text: m.text }] }); } if (turns.at(-1)?.role === 'user') turns.pop();
    const say = m => a.getGenerativeModel(ai, { model: m, systemInstruction: SYSTEM, generationConfig: { maxOutputTokens: 2048 } }).startChat({ history: turns }).sendMessage(`使用者的近況（給你參考，不用重複）：\n${facts}\n\n他現在問：${q}`);
    const text = (await either(say, LITE, SMART)).response.text().trim(); if (!text) throw 0; return text.slice(0, 900);
  } catch (e) { throw why(e, '現在連不上 AI，等一下再問'); }
}
