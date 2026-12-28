import { html, render, useEffect, useMemo, useRef, useState } from '../vendor/preact-htm.js';
import { Arena, BossCap, Fight } from './arena.js';
import { ARTS, Card } from './arts.js';
import { backdrop } from './backs.js';
import { Cap } from './caps.js';
import * as C from './core.js';
import { FIREBASE } from './config.js';
import { cues, snap } from './cues.js';
import { addCustom, EQUIP, EX, FOE, HALL, LIST, MIX, MUSCLES, PERIODS, SPLIT } from './data.js';
import { demoOf, drawDemo, repSec, SIZE } from './demo.js';
import { Dex, DexCap, WHO } from './dex.js';
import { Face, Stage, still } from './doll.js';
import { Daily } from './daily.js';
import { EventCap, Fair, leftText } from './event.js';
import { Food } from './food.js';
import { Demo, Follow, Guide } from './guide.js';
import { Learn, Tip } from './learn.js';
import { vowOf } from './logbook.js';
import { paper, ranking, remain } from './life.js';
import { Book, Day, dayText, Moves, newTpl, saveTpl } from './log.js';
import { away } from './login.js';
import { chests } from './loot.js';
import { House, Inside, nameOf, Scene, Town, townOf } from './map.js';
import { GOODS } from './goods.js';
import { CREW } from './life.js';
import { Mine } from './mine.js';
import { Library } from './moves.js';
import { Extra, Memo, Pad, Spare, stepOf } from './pad.js';
import { Charts, Coach, CoachCap, Feats } from './pages.js';
import { EVENTS, onNow, pine, starNow, tickets } from './prize.js';
import { AI, Machine, Scan, Snap, Tell } from './quick.js';
import { Report } from './report.js';
import { recapOf, Told } from './recap.js';
import { BONUS, face, facing, gained, goodsOf, inRegion, MARKS, oldGear, rewards, roleOf, WAGE } from './rewards.js';
import { Money, Roles, Shop, ShopCap, Short } from './shop.js';
import { Slip } from './slip.js';
import * as S from './social.js';
import { pack, unpack } from './guest.js';
import { Visit } from './visit.js';
import { hurt, warn } from './coach.js';
import { OF, TIP, today as tipToday } from './tips.js';
import { Tour } from './tour.js';
import { filming, setFilm, setSound, sounding } from './sound.js';
import { SIGNS } from './signs.js';
import { Medals } from './stars.js';
import { RANK, titleOf, TITLES } from './titles.js';
import { homeAt, nowPool, poolAt, STEPS, tries } from './duet.js';
import { luxeNow, monthOf } from './luxe.js';
import { TELLS } from './vogue.js';
import { wholeId } from './gifts.js';
import { BOX, boxAt, cleared, nowOn, roundOf, rounds, tokens } from './union.js';
import { WalkCap, Walk } from './walk.js';
import * as T from './town.js';
import { DOGS } from './cast.js';
import { breed, paintCoat } from './wear.js';
import { Art, Barbell, beep, Coin, CrowdChart, DEAF, Gem, Icon, listen, Plate, Sheet, Shot, Step, Trend, unlock, useView, vibrate, Views, Voice } from './ui.js';

// ---------- 存檔：先放在這台的 localStorage，登入後再存到帳號 ----------
// shortcut: localStorage 上限約 5MB，純文字紀錄夠用好幾年；之後要存照片再換 IndexedDB
const KEY = 'gym';
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { return null; }
  if (!raw) return null;
  try {
    const old = JSON.parse(raw), s = { ...C.fresh(), ...old };
    addCustom(s.custom);
    if (!old.own) for (const [k, v] of Object.entries(oldGear(C.cones(s)))) { s.own[v.split('.')[0]] = 1; s.wear.me[k] = v; }   // 舊版用松果解鎖的裝備，換成一樣的衣服
    // 忘記按結束：超過 3 小時沒動作就自動收尾
    const a = s.active, last = a && Math.max(a.start, ...a.sets.map(x => x.t || 0));
    if (a && !a.past && Date.now() - last > 3 * 36e5) { if (a.sets.length) s.sessions.push(close(a, last)); s.active = null; }
    return C.settle(s);
  } catch { try { localStorage.setItem(KEY + '-broken', raw); } catch { /* 存不了就算了 */ } return null; }   // 壞掉的存檔留一份，不直接蓋掉
}
const close = (a, end) => ({ start: a.start, end: a.past ? null : end, gym: a.gym, plan: a.plan, name: a.name, crowd: a.crowd, quiet: a.quiet, sets: a.sets });

// ---------- 即時人數：瀏覽器直接讀官網那份試算表；歷史曲線讀 repo 的 data 分支 ----------
const SHEET = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTi7PeVb_4bE22ioWlIMlYwoaDbOQiq7fdn3VRAmS_5V60_9cmTh3P8e97jfvT5X867teqRsMoGY_Ou/pub?gid=0&single=true&output=csv';
const HIST = location.hostname.endsWith('.github.io') ? `https://raw.githubusercontent.com/${location.hostname.split('.')[0]}/${location.pathname.split('/')[1]}/data/crowd.json` : 'crowd.json';
function useCrowd() {
  const [c, set] = useState({ live: undefined, at: 0, hist: null, fail: false });
  useEffect(() => {
    const live = async () => {
      if (document.hidden) return;
      try { const r = await fetch(SHEET, { cache: 'no-store' }); if (!r.ok) throw 0; const n = C.parseSheet(await r.text()); set(x => ({ ...x, live: n, at: Date.now(), fail: false })); }
      catch { set(x => (Date.now() - x.at > 6e5 ? { ...x, live: undefined, fail: true } : x)); }   // 讀不到就沿用，超過 10 分鐘才當作沒資料
    };
    const hist = () => fetch(HIST, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).then(h => h && set(x => ({ ...x, hist: h }))).catch(() => {});
    live(); hist();
    const a = setInterval(live, 6e4), b = setInterval(hist, 6e5);
    document.addEventListener('visibilitychange', live);
    return () => { clearInterval(a); clearInterval(b); document.removeEventListener('visibilitychange', live); };
  }, []);
  const now = C.minuteOf(), day = c.hist?.days.find(d => d.date === C.ymd()), lv = c.hist?.levels || [25, 45];
  const open = day?.type !== '閉館' && now >= 540 && now < 1255 && c.live !== null;
  const n = open ? c.live : undefined;
  return { ...c, now, day, open, n, quiet: n != null && n <= lv[0], busy: n != null && n > lv[1], word: n == null ? '' : n <= lv[0] ? '很空' : n <= lv[1] ? '普通' : '偏擠', best: open && day ? C.quietest(day.curve, n, now, now) : null };
}

// ---------- 好友圈：登入狀態和雲端資料 ----------
const SAY = {
  'auth/popup-closed-by-user': '沒有完成登入', 'auth/cancelled-popup-request': '沒有完成登入', 'auth/popup-blocked': '瀏覽器擋住了登入視窗，允許彈出視窗後再按一次',
  'auth/unauthorized-domain': '這個網址還沒加進 Firebase 的授權網域', 'auth/operation-not-allowed': 'Firebase 還沒開啟 Google 登入', 'auth/configuration-not-found': 'Firebase 還沒開啟 Google 登入',
  'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'config.js 的 Firebase 設定貼錯了', 'auth/user-mismatch': '要選原本登入的那個 Google 帳號',
  'permission-denied': '沒有權限：資料可能剛變動，或安全規則還沒發布', 'not-found': '找不到資料：可能剛被刪掉，或 Firestore 資料庫還沒建立',
};
function useSocial(st, up, say, tab) {
  const [s, set] = useState({ user: undefined, down: false, wait: false, err: '', mine: undefined, pairs: [], pals: [], team: null, reports: [] }), put = x => set(y => ({ ...y, ...x }));
  const now = useRef(), on = useRef(false), here = tab === 'friends', uid = s.user?.uid; now.current = st;
  const why = e => { console.warn(e); return e.say || SAY[e.code] || (navigator.onLine ? '好友資料連不上，等一下再試' : '現在沒有網路'); }, fail = e => say(why(e));
  const sync = name => S.sync(now.current, name).then(put);
  const act = async (job, ok) => { put({ wait: true }); try { await job(); await sync(); if (ok) say(ok); return true; } catch (e) { fail(e); } finally { put({ wait: false }); } };
  // 上線、最近的動作、穿搭：一有變動就更新，之後每兩分鐘報一次
  const mood = s.mine && JSON.stringify(C.live(st)), pals = useRef(); pals.current = s.pals;
  useEffect(() => {
    if (!s.mine) return; const on = () => document.hidden || S.beat(now.current).then(() => put({ old: false }), e => put({ old: e.code === 'permission-denied' })), flip = () => (document.hidden ? S.beat(now.current, false).catch(() => {}) : on());
    const a = setTimeout(on, 1500), b = setInterval(on, 12e4); document.addEventListener('visibilitychange', flip); return () => { clearTimeout(a); clearInterval(b); document.removeEventListener('visibilitychange', flip); };
  }, [mood]);
  useEffect(() => { if (!s.pals.length) return; const t = setInterval(() => document.hidden || S.peek(pals.current).then(x => put({ pals: x })).catch(() => {}), here ? 6e4 : 18e4); return () => clearInterval(t); }, [here, s.pals.length]);
  // 好友傳來的訊息：沒有即時連線，每 90 秒看一次；聊天視窗開著的時候它自己會看
  const heard = (id, log) => set(y => ({ ...y, pairs: y.pairs.map(p => (p.id === id ? { ...p, log } : p)) })), bell = useRef(null);
  useEffect(() => { if (!s.pals.length) return; const t = setInterval(() => document.hidden || S.inbox().then(pairs => put({ pairs })).catch(() => {}), 9e4); return () => clearInterval(t); }, [s.pals.length]);
  useEffect(() => {
    if (!s.pals.length) return; const m = C.meetUp(now.current, s.pairs, s.pals); if (m) up(x => { Object.assign(x.meets, m.add); for (const id of m.drop) delete x.meets[id]; for (const d of m.days) x.paired[d] = 1; }); if (m?.days.length) say('跟朋友約好一起練，做到了');
    // 開著的時候收到新訊息，說一聲
    const last = s.pairs.flatMap(p => C.readChat(p.log).filter(q => q.u !== uid && q.t > (now.current.read[p.id] || 0)).slice(-1).map(q => ({ ...q, name: s.pals.find(f => f.pair === p.id)?.name }))).sort((a, b) => b.t - a.t)[0]; if (last?.name && bell.current != null && last.t > bell.current && !document.querySelector('dialog.chat')) say(`${last.name}傳訊息給你`); bell.current = Math.max(bell.current || 0, last?.t || 0);
  }, [s.pairs, s.pals]);
  const report = (equip, busy) => S.report(equip, busy).then(() => { say(busy ? '謝謝回報，30 分鐘後自動失效' : '謝謝，已更新'); return S.reports(); }).then(reports => put({ reports })).catch(fail);
  // 登入過的人一打開就更新名片；沒登入過的人，打開好友頁才載入 Firebase
  useEffect(() => {
    if (!FIREBASE || !st || on.current || !(st.online || here)) return;
    on.current = true;
    S.watch(user => { put({ user, mine: undefined, pairs: [], pals: [], team: null, reports: [] }); if (now.current.online !== !!user) up(x => { x.online = !!user; }); }).catch(() => put({ down: true }));
  }, [st?.online, here]);
  useEffect(() => { if (uid) sync().catch(e => put({ err: why(e) })); }, [uid, st?.sessions.length, st?.sessions.at(-1)?.sets.length]);
  useEffect(() => { if (here && s.mine !== undefined) sync().catch(fail); }, [here]);
  useEffect(() => { if (uid && (tab === 'crowd' || tab === 'train')) S.reports().then(reports => put({ reports })).catch(() => {}); }, [uid, tab]);
  // 隊伍打贏就記下來，松果才算得到；上週的也看，免得週日深夜打贏沒人開 app
  useEffect(() => { if (!s.team) return; const wk = C.ymd(C.monday(Date.now())), won = [wk, C.lastWeek(wk)].filter(w => C.teamBoss(s.team.who, w).win && !now.current.wins[w]); if (won.length) { up(x => { for (const w of won) x.wins[w] = 1; }); say(`隊伍打贏魔王，金幣 +${won.length * WAGE.team}，鑽石 +${won.length * BONUS.team}`); } }, [s.team]);
  return { ...s, queues: C.queues(s.reports), heard, sync, act, fail, report };
}

// ---------- 存到帳號：先合併再上傳，兩台裝置才不會互相蓋掉 ----------
const BASE = 'gym-base', clean = text => C.portable(C.readBackup(text)), whole = st => clean(JSON.stringify(C.portable(st)));   // BASE：上次同步時的樣子，用來判斷是誰改的
const keep = (uid, n, text) => { try { localStorage.setItem(BASE, JSON.stringify({ uid, n, text })); } catch { localStorage.removeItem(BASE); } };
function useCloud(st, up, uid, say) {
  const [s, set] = useState({ at: 0, err: '', other: false }), now = useRef(), job = useRef(null), seen = useRef(false), last = useRef(0); now.current = st;
  const run = async () => {
    const { cloud, owner } = now.current; if (cloud !== true) return;
    if (owner && owner !== uid) return set(x => ({ ...x, other: true }));   // 這台是另一個帳號的紀錄：先問，不能混在一起
    let base = null; try { base = JSON.parse(localStorage.getItem(BASE)); } catch { /* 當作第一次 */ } if (base?.uid !== uid) base = null;
    const mine = () => { if (now.current.owner !== uid) up(x => { x.owner = uid; }); };
    for (let k = 0; k < 3; k++) {
      if (!seen.current) {   // 先看別台有沒有寫過
        const far = await S.pull(); seen.current = true;
        if (!far && base) { localStorage.removeItem(BASE); up(x => { x.cloud = 'no'; }); throw Object.assign(new Error('gone'), { say: '另一台裝置把帳號裡的紀錄刪掉了，所以這台也停了。這台的紀錄都還在。' }); }
        if (far && far.n !== base?.n) {
          const b = clean(far.text), was = base && clean(base.text); addCustom(b.custom);
          up(x => { const a = whole(x); return (now.current = C.land(x, was ? C.merge3(was, a, b) : C.meet(a, b))); });
          if (!was) say('和帳號裡的紀錄合起來了'); base = { uid, n: far.n, text: C.canon(b) }; keep(uid, far.n, base.text);
        }
      }
      const text = C.canon(whole(now.current)); if (base?.text === text) return mine();
      try { const n = Date.now(); await S.push(text, n, base?.n || 0); keep(uid, n, text); return mine(); } catch (e) { if (e.code !== 'permission-denied' || k > 1) throw e; seen.current = false; }   // 別台剛好也寫了：重新合併
    }
  };
  const sync = () => (job.current ||= run().then(() => { last.current = Date.now(); set(x => ({ ...x, at: last.current, err: '' })); return true; }, e => { console.warn(e); set(x => ({ ...x, err: e.say || (e.code === 'permission-denied' ? '存不進帳號：資料庫的安全規則還沒更新' : navigator.onLine ? '存不進帳號，等一下會再試' : '現在沒有網路，連上之後會自動存') })); return false; }).finally(() => { job.current = null; }));
  const on = !!uid && st?.cloud === true;
  useEffect(() => { if (!on) { seen.current = false; return; } const t = setTimeout(sync, seen.current ? 5e3 : 800); return () => clearTimeout(t); }, [on, st]);
  // 離開前存一次；回來的時候、還有開著的時候每分鐘，看別台有沒有寫過
  useEffect(() => { if (!on) return; const look = () => { if (!document.hidden) { if (Date.now() - last.current < 2e4) return; seen.current = false; } sync(); }, t = setInterval(() => document.hidden || look(), 6e4); document.addEventListener('visibilitychange', look); return () => { clearInterval(t); document.removeEventListener('visibilitychange', look); }; }, [on, uid]);
  // 先等正在傳的那次結束，刪的時候也不讓新的開始，才不會刪完又冒出一份
  const stop = async () => { await job.current; try { await (job.current = S.wipe()); } finally { job.current = null; } localStorage.removeItem(BASE); set({ at: 0, err: '', other: false }); };
  // 登出就把這台清空：紀錄已經在帳號裡，借別人的電腦用也不會留下東西
  const leave = async () => {
    if (st.cloud !== true || s.other) return S.logout();
    if (st.active) return say('先結束這次訓練，再登出');
    if (!confirm('登出後，這台不會留下紀錄。登入同一個帳號就會回來。')) return;
    await job.current; if (!(await sync()) && !confirm(`${navigator.onLine ? '剛剛沒有存成功' : '現在沒有網路'}，還沒存到帳號的紀錄會不見。還是要登出嗎？`)) return;
    await S.logout(); forget();
  };
  return { ...s, on, sync, stop, leave };
}
let gone = false;   // 清掉之後到換頁之前，不能再存回去
const forget = () => { gone = true; localStorage.removeItem(KEY); localStorage.removeItem(BASE); location.replace(location.pathname); };
// 新裝置一打開就登入：帳號裡有紀錄就接回來。沒有的話 sessions 是空的，填完開始再存上去
async function enter() {
  const { user } = await S.login(), mark = { online: true, cloud: true, owner: user.uid }, far = await S.pull(); if (!far) return mark;
  const s = C.readBackup(far.text); addCustom(s.custom); keep(user.uid, far.n, C.canon(C.portable(s))); return { ...s, ...mark };
}
const KEEP = html`<p class="soft">登入後，訓練、飲食、InBody、課表和設定會存到你的帳號，手機和電腦打開都是同一份。只有你登入才讀得到，朋友看不到；管理這個 App 資料庫的人技術上打得開。<a href="privacy.html">隱私權說明</a></p>`;
// 紀錄現在存到哪了
const where = (st, cloud) => cloud.err || (st.cloud !== true ? '紀錄只留在這台，沒有存到帳號。' : (cloud.at ? `已經存到帳號（${C.ago(cloud.at)}）。手機和電腦是同一份。` : '正在存到帳號。'));
// 這一版以前就登入的人，紀錄還只在自己那台，問一次要不要存上去
function Ask({ st, up, cloud, onClose }) {
  return html`<${Sheet} title="把紀錄存到你的帳號" onClose=${onClose}>${st.cloud === true
    ? html`<p>${where(st, cloud)}</p>${cloud.at > 0 && !cloud.err && html`<p>另一台也打開、按一次「存到我的帳號」，兩台就會接在一起。</p>`}${cloud.err && html`<button class="btn" onClick=${cloud.sync}>再試一次</button>`}`
    : html`<p>你登入了，但紀錄還只在這台，所以別台打開是空的。存到帳號之後，手機和電腦都是同一份，兩台各自記的也會合起來。</p>${KEEP}<button class="btn big" onClick=${() => up(s => { s.cloud = true; })}>存到我的帳號</button><button class="link" onClick=${() => { up(s => { s.cloud = 'no'; }); onClose(); }}>不要，只留在這台</button>`}<//>`;
}

const useTick = (ms, on = true) => { const [, f] = useState(0); useEffect(() => { if (!on) return; const t = setInterval(() => f(x => x + 1), ms); return () => clearInterval(t); }, [ms, on]); };
const mmss = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const UNIT = { kg: '公斤', db: '公斤（單支）', bw: '額外負重', as: '輔助公斤' };

// iPhone 的主畫面版和 Safari 各存各的資料，所以要在開始之前就提醒
const BOXED = C.boxed(navigator.userAgent, navigator.standalone), SAFARI = !BOXED && navigator.standalone === false, INSTALLED = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const Outside = () => html`<div class="note"><p>你是從${BOXED === 'line' ? ' LINE ' : '別的 App '}裡面打開的，Google 不讓這裡登入${BOXED === 'line' ? '。' : '。按右上角的選單，選「在瀏覽器開啟」。'}</p>${BOXED === 'line' && html`<a class="btn big" href="?openExternalBrowser=1">用瀏覽器打開</a>`}</div>`;
// Android 和電腦的 Chrome 會先問能不能安裝，把它留著，等使用者按按鈕再跳出來
let asked; addEventListener('beforeinstallprompt', e => { e.preventDefault(); asked = e; dispatchEvent(new Event('installable')); });
function Install({ bare }) {
  const [can, set] = useState(!!asked); useEffect(() => { const f = () => set(!!asked); addEventListener('installable', f); addEventListener('appinstalled', f); return () => { removeEventListener('installable', f); removeEventListener('appinstalled', f); }; }, []);
  if (can) return html`<button class="btn" onClick=${async () => { const e = asked; asked = null; await e.prompt(); set(false); }}>安裝到這台裝置</button>`;
  return bare ? null : html`<p class="soft">${/iPhone|iPad/.test(navigator.userAgent) ? '用 Safari 打開，按「分享」，選「加入主畫面」。' : '用 Chrome 打開，按右上角選單，選「安裝應用程式」。'}</p>`;
}

// 考試週模式的開關。關掉時，這週魔王的血量也恢復
const setExam = v => s => { s.exam = v; if (v === 'off') delete s.easy[C.monday(Date.now())]; };
const Exam = ({ st, up, type }) => C.examOn(st, type) ? html`<p class="note">考試週模式：課表縮成 30 分鐘，魔王血量減半。<button class="link" onClick=${() => up(setExam('off'))}>關掉</button></p>` : type === '考試週' ? html`<p class="soft">考試週模式關著。<button class="link" onClick=${() => up(setExam('auto'))}>打開</button></p>` : null;

// ---------- 今天 ----------
// 現在去好不好：地圖下面的夾板和「今天」頁都用同一句
function tipOf(st, crowd) {
  if (!st.gyms[st.gym].crowd) return '';
  const free = crowd.open && crowd.day && Object.values(st.classes).some(Boolean) ? C.freeSlots(st, [crowd.day], crowd.n)[0] || 'none' : null;
  return crowd.day?.type === '閉館' ? '運動中心今天閉館。' : !crowd.open ? '現在沒有開放。' : free === 'none' ? '今天剩下的空堂不夠練一次。' : free?.avg != null ? `今天的空堂 ${C.hm(free.from)} 到 ${C.hm(free.to)} 最空，大約 ${free.avg} 人。` : crowd.best && crowd.best.from - crowd.now > 20 ? `${C.hm(crowd.best.from)} 到 ${C.hm(crowd.best.to)} 比較空，大約 ${crowd.best.avg} 人。` : crowd.quiet ? '現在就很空，出發吧。離峰入場經驗值多 20%。' : crowd.busy ? '現在人多，課表已換成少排隊的版本。' : '';
}
const Tile = ({ label, w, h, draw, onClick }) => html`<button class="tile" onClick=${onClick}><${Art} w=${w} h=${h} draw=${draw} />${label}</button>`;
function Today({ st, up, crowd, soc, say, p, g, look, rw, go, open, pen, onChat }) {
  const wk = C.monday(Date.now()), b = C.boss(st, wk), qs = C.quests(st, wk), tip = tipOf(st, crowd), left = remain(st);
  const plan = C.plan(st, C.nextIndex(st), planOpts(st, crowd, soc)), today = C.days(st).find(([d]) => d === C.ymd());
  return html`
    ${!st.safe && (st.sessions.length > 0 || st.inbody.length > 0) && matchMedia('(pointer: coarse)').matches && !INSTALLED && html`<section><div class="note">${SAFARI ? '你現在用的是 Safari 版，太久沒開紀錄可能會被清掉。先到「設定」匯出備份，把這頁加到主畫面，再從主畫面版匯入。' : '用瀏覽器選單的「安裝應用程式」加到主畫面，紀錄比較不會被清掉。'}<button class="link" onClick=${() => up(s => { s.safe = true; })}>知道了</button><${Install} bare /></div></section>`}
    <${Paper} st=${st} rw=${rw} b=${b} look=${look} go=${go} />
    ${C.nextMeets(st).length > 0 && html`<section><h2>約好一起練</h2>${C.nextMeets(st).slice(0, 4).map(m => html`<button class="item" key=${m.id} onClick=${() => (soc.pals.some(f => f.uid === m.uid) ? onChat(m.uid) : go('friends'))}><b>${m.at.slice(0, 10) === C.ymd() ? '今天' : dayText(m.at.slice(0, 10))} ${m.at.slice(11)}</b><span>${m.name}</span><small>${m.place}。那天兩個人都練了，各拿 ${WAGE.pair} 金幣</small></button>`)}</section>`}
    ${left.protein && html`<section><div class="row between"><h2>今天還剩</h2><button class="btn alt" onClick=${() => go('body')}>記一餐</button></div><${Budget} left=${left} />${!left.kcal && html`<p class="soft">InBody 有填基礎代謝率，這裡也會算熱量。</p>`}</section>`}
    <section><${Exam} st=${st} up=${up} type=${crowd.day?.type} />${tip && html`<p>${tip}</p>`}
      ${st.active ? html`<button class="btn big go" onClick=${() => go('train')}>回到訓練中</button>` : html`<button class="btn big" onClick=${() => go('train')}>${today ? '今天練過了，再看課表' : `今天練${plan.name}`}</button><p class="soft">${plan.items.length} 個動作，約 ${plan.mins} 分鐘。</p>`}
      ${today && html`<${Day} st=${st} up=${up} say=${say} d=${today[0]} list=${today[1]} pen=${pen} title="今天的紀錄" />`}
      <div class="tiles"><${Tile} label="看動作示範" w=${SIZE.w} h=${SIZE.h} draw=${(x, w, h, t) => drawDemo(x, 'squat', t, g)} onClick=${() => go('moves')} /><${Tile} label="跟著果果做" w=${SIZE.w} h=${SIZE.h} draw=${(x, w, h, t) => drawDemo(x, 'jack', t, g)} onClick=${() => go('train', 'follow')} />
        <${Tile} label="記一餐" w=${SIZE.w} h=${SIZE.h} draw=${(x, w, h, t) => drawMeal(x, w, h, t, look.me)} onClick=${() => go('body')} /></div>
    </section>
    <section id="me"><div class="hero"><${Stage} dolls=${[look.me]} w=${200} h=${200} back=${backdrop(look.me.bg)} label=${`${look.me.name}的樣子`} />
        <div><h2>${look.me.name}</h2>${titleOf(st.title) ? html`<p><${Plate} t=${titleOf(st.title)} /></p>` : ''}<p class="lvl">Lv.${p.level}</p><p>戰力 <b class="num">${p.power}</b></p><${Barbell} v=${p.bar} label=${`離下一級 ${Math.round(p.bar * 100)}%`} /><div class="row wrap" style="margin-top:12px"><button class="btn alt" onClick=${() => go('shop')}>換裝</button><button class="btn alt" onClick=${() => go('feats')}>成就</button></div></div></div>
      <div class="lv">${Object.keys(MUSCLES).map(m => html`<span>${MUSCLES[m]}</span><div class="meter"><i style=${`width:${C.levelBar(p.xp[m]) * 100}%;background:${HALL[m][1]}`}></i></div><span class="num">Lv.${C.level(p.xp[m])}</span>`)}</div><${Medals} st=${st} />
      <p class="soft">練哪裡，角色就長哪裡。${p.smm ? '' : html`起始體格要看 InBody，<button class="link" onClick=${() => go('body')}>現在登錄</button>。`}</p></section>
    <section id="boss"><h2>本週魔王</h2><${Fight} b=${b} go=${() => go('boss')} /></section>
    <section><div class="row between"><h2>本週任務</h2><${Money} rw=${rw} /></div>
      <div>${qs.map(q => html`<div class=${`quest ${q.done ? 'done' : ''}`}><${Icon} n="ok" /><span>${q.text}</span><span class="num soft">${Math.min(q.now, q.goal)}/${q.goal}</span></div>`)}</div>
      ${rw.run > 0 && html`<p>連續練了 <b class="num">${rw.run}</b> 週${rw.leave ? `，有 ${rw.leave} 張請假卡` : ''}。</p>`}<p class="soft">完成一項 ${WAGE.quest} 金幣，打倒一隻魔王 ${WAGE.link + WAGE.step * 2} 金幣、${BONUS.boss} 顆鑽石和一個寶箱，自動入帳。每連續 4 週送一張請假卡，哪週沒空就自動用掉，不會從頭算。</p></section>
    <section><h2>今天的觀念</h2><${Tip} t=${tipToday()} /><button class="link" onClick=${() => go('learn')}>看全部觀念</button></section>
    ${st.sessions.length > 0 && html`<${Report} st=${st} say=${say} look=${look} />`}
    <section><button class="link" onClick=${() => go('more')}>設定、備份、健身房</button></section>`;
}
// 今天還剩多少，像預算一樣。熱量快用完變黃、超過變紅；蛋白質吃夠變綠，晚上還差很多變黃
const Budget = ({ left: { kcal: k, protein: p } }) => html`<div class="budget">${k && html`<div class=${`k ${k.tone}`}><small>${k.left < 0 ? '熱量超過' : '熱量還可以吃'}</small><b class="num">${Math.abs(k.left).toLocaleString()}<small>大卡</small></b><i><i style=${`width:${k.part * 100}%`}></i></i></div>`}${p && html`<div class=${`p ${p.tone}`}><small>${p.left ? '蛋白質還差' : '蛋白質吃夠了'}</small><b class="num">${p.left || p.ate}<small>公克</small></b><i><i style=${`width:${p.part * 100}%`}></i></i></div>`}</div>${k?.fair && html`<p class="soft">熱量剛剛好。今天收在這裡，明天會多一間暖胃小館。</p>`}`;
// 松鼠鎮日報：每天三則，從紀錄寫出來
const GOTO = { me: 'log', food: 'body', walk: 'walk', diary: 'walk', feat: 'feats', boss: 'boss', crew: 'walk' };
function Paper({ st, rw, b, look, go }) {
  const [top, ...rest] = paper(st, rw, { boss: b, name: look.me.name }), d = new Date();
  return html`<section class="news"><header><b>松鼠鎮日報</b><small class="num">${d.getMonth() + 1} 月 ${d.getDate()} 日　星期${'日一二三四五六'[d.getDay()]}　第 ${Math.max(1, Math.floor((Date.now() - st.since) / C.DAY) + 1)} 號</small></header>
    <button class="lead" onClick=${() => go(GOTO[top.art])}><${Art} w=${120} h=${112} every=${1e9} deps=${[JSON.stringify(look.me.wear), top.title]} draw=${(x, w, h) => { x.fillStyle = '#E9DFC8'; x.fillRect(0, 0, w, h); T.put(x, still({ ...look.me, pose: ['trophy', 'cheer', 'flex', 'think'][d.getDate() % 4] }, { h: 138 }), w / 2 - 4, h - 4); }} /><span><b>${top.title}</b><small>${top.text}</small></span></button>
    <div class="cols">${rest.map(n => html`<button onClick=${() => go(GOTO[n.art])}><i>${n.tag}</i><b>${n.title}</b><small>${n.text}</small></button>`)}</div></section>`;
}
// 「記一餐」的圖：果果坐在餐桌後面，桌上一份便當
function drawMeal(x, w, h, t, me) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#FFE2AE'); g.addColorStop(1, '#FFD08A'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(w * (.08 + i * .3), h * .16 + (i % 2) * 14, 11, 0, 7); x.fill(); }
  T.put(x, still({ ...me, wear: { ...me.wear, hand: '' }, pose: 'munch' }, { h: h * .98, t }), w / 2 - 3, h * .93); const y = h * .77; x.fillStyle = '#C98B52'; x.fillRect(0, y, w, h); x.fillStyle = '#DDA367'; x.fillRect(0, y, w, 5);
  const o = (a, b, c, d, f) => { x.fillStyle = f; x.beginPath(); x.ellipse(a, b, c, d, 0, 0, 7); x.fill(); }, X = w / 2; x.fillStyle = 'rgba(90,50,20,.25)'; x.beginPath(); x.ellipse(X, y + 21, 40, 7, 0, 0, 7); x.fill(); x.fillStyle = '#C93A35'; x.beginPath(); x.roundRect(X - 36, y - 1, 72, 21, 6); x.fill(); x.fillStyle = '#A82E2A'; x.fillRect(X - 36, y + 13, 72, 3); o(X - 17, y, 16, 7, '#FFFFFF'); o(X - 17, y - 2, 3, 2.4, '#D9483C'); o(X + 6, y - 1, 9, 6, '#FFC23C'); o(X + 6, y - 2, 4, 2.6, '#FFE08A'); o(X + 23, y, 9, 6, '#5FAE5A'); o(X + 20, y - 3, 5, 4, '#7CC46E');
  for (const k of [0, 1]) { const q = (t * .5 + k / 2) % 1; x.strokeStyle = `rgba(255,255,255,${.8 * Math.sin(q * Math.PI)})`; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(X - 18 + k * 10, y - 8 - q * 16); x.quadraticCurveTo(X - 14 + k * 10, y - 14 - q * 16, X - 18 + k * 10, y - 20 - q * 16); x.stroke(); }
}

// ---------- 訓練 ----------
function Editor({ st, up, say, tpl, onClose }) {
  const [t, setT] = useState(tpl), [add, setAdd] = useState(false), edit = f => setT(x => { const n = structuredClone(x); f(n.items); return n; });
  const save = () => { const name = t.name.trim(); if (!name || !t.items.length) return say(name ? '至少加一個動作' : '先取名字'); up(s => { const i = s.tpl.findIndex(x => x.id === t.id), n = { ...t, name }; i < 0 ? s.tpl.push(n) : (s.tpl[i] = n); }); say(`「${name}」存好了`); onClose(); };
  return html`<${Sheet} title=${st.tpl.some(x => x.id === t.id) ? '改課表' : '自己排課表'} onClose=${onClose}><label class="f">課表名字<input value=${t.name} maxlength="20" placeholder="例如：週五胸背" onInput=${e => setT({ ...t, name: e.target.value })} /></label>
    <div>${t.items.map((x, i) => html`<div class="tpl" key=${x.ex}><b>${EX[x.ex]?.name || '已刪除的動作'}</b><div class="row"><button class="btn alt" aria-label="少一組" onClick=${() => edit(a => { a[i].sets = Math.max(1, a[i].sets - 1); })}>−</button><span class="num">${x.sets} 組</span><button class="btn alt" aria-label="多一組" onClick=${() => edit(a => { a[i].sets = Math.min(20, a[i].sets + 1); })}>＋</button></div>
      <div class="row">${i > 0 && html`<button class="link" onClick=${() => edit(a => { a.splice(i - 1, 0, ...a.splice(i, 1)); })}>往上移</button>`}<button class="link" onClick=${() => edit(a => { a.splice(i, 1); })}>移除</button></div></div>`)}</div>
    <button class="btn alt" onClick=${() => setAdd(true)}>加動作</button><button class="btn big" onClick=${save}>存起來</button>
    ${add && html`<${Picker} st=${st} up=${up} onPick=${id => { edit(a => { if (!a.some(x => x.ex === id)) a.push({ ex: id, sets: 3 }); }); setAdd(false); }} onClose=${() => setAdd(false)} />`}<//>`;
}
// 排課表時要避開的：人多、考試週、有人回報在排隊的器材
const planOpts = (st, crowd, soc, busy) => { const ncu = st.gyms[st.gym].crowd; return { busy: busy ?? (ncu && !!crowd.busy), exam: C.examOn(st, crowd.day?.type), avoid: ncu ? soc.queues.map(q => q.equip) : [] }; };
function Train(props) {
  const { st, up, say, g, p, setDone } = props, log = (name, sets, from) => { const s = { start: from, end: Date.now(), gym: st.gym, plan: null, name, crowd: null, quiet: false, sets }, x = { ...st, sessions: [...st.sessions, s] }; up(y => { y.sessions.push(s); }); setDone({ s, was: p, now: C.progress(x), boss: C.boss(x, C.monday(from)) }); };
  const follow = html`<${Follow} st=${st} up=${up} say=${say} g=${g} onLog=${log} />`;
  return st.active ? html`<${Session} ...${props} follow=${follow} />` : html`<${Plans} ...${props} follow=${follow} />`;
}

function Plans({ st, up, crowd, soc, say, go, g, follow, wish, setWish, tell, setPop, pen, aim }) {
  const [view, pick] = useView(aim, 'plan', 'tpl', 'follow', 'grow', 'past');
  const [demo, setDemo] = useState(''), [tpl, setTpl] = useState(null);
  const n = SPLIT[st.days].length, [i, setI] = useState(() => C.nextIndex(st) % n), [mix, setMix] = useState(''), [busy, setBusy] = useState(null), [past, setPast] = useState('');
  const lifts = useMemo(() => C.lifts(st), [st]), [pickLift, setLift] = useState(''), lift = lifts.includes(pickLift) ? pickLift : lifts[0];
  const gym = st.gyms[st.gym], opts = planOpts(st, crowd, soc, busy), few = opts.busy, [w, setW] = useState(null), p = w ? C.wishPlan(st, i, w, opts) : mix ? C.mix(st, mix, opts) : C.plan(st, i, opts), stuck = useMemo(() => C.stalls(st), [st]);
  // 臨時改課表：先用手機裡的規則讀，讀不懂、也同意過用 AI，才問 AI
  const [asking, setAsking] = useState(false), [ear, setEar] = useState(false), change = async q => {
    if (!q.trim()) return; const stop = warn(q), got = C.parseWish(q); if (stop) { say(stop.slice(0, stop.indexOf('。') + 1)); if (!got?.off || !hurt(q)) return; } if (got) return setW(got);   // 「肩膀痛」就排一份不練肩的，也提醒要停
    if (!AI || !soc.user || !st.chat) return say('沒聽懂。說幾分鐘、有什麼器材、想練或不想練哪裡'); setAsking(true); try { const x = await S.askWish(q); x ? setW(x) : say('沒聽懂，換個說法'); } catch (e) { say(e.say); } finally { setAsking(false); }
  };
  useEffect(() => { if (wish) { change(wish); setWish(''); } }, [wish]);
  const hear = async () => { setEar(true); try { await change((await listen())[0]); } catch (why) { say(DEAF[why] || '沒聽清楚，再說一次'); } finally { setEar(false); } };
  const start = (items, name, plan) => {
    unlock();
    navigator.storage?.persist?.();
    const old = past && past < C.ymd();
    up(s => { s.active = { start: C.freeStart(s, old ? +new Date(past + 'T12:00') : Date.now()), past: !!old, gym: s.gym, plan, name, items, sets: [], cur: items[0]?.ex || null, crowd: !old && gym.crowd ? crowd.n ?? null : null, quiet: !old && gym.crowd && crowd.quiet, rest: null }; });
    document.getElementById('page')?.scrollTo(0, 0);
  };
  return html`<${Views} now=${view} pick=${pick} list=${[['plan', 'train', '今天'], ['tpl', 'log', '我的課表'], ['follow', 'play', '跟著做'], ['grow', 'stats', '進步', stuck.length], ['past', 'date', '最近']]} />
    ${view === 'plan' && html`<section><h2>今天練什麼</h2>
      <p class="soft">照順序輪，每個部位都練得到</p><div class="chips">${SPLIT[st.days].map((d, k) => html`<button class="chip" aria-pressed=${!w && !mix && k === i} onClick=${() => { setI(k); setMix(''); setW(null); }}>${d.name}</button>`)}</div>
      <p class="soft">或是今天想練哪裡</p><div class="chips">${Object.entries(MIX).map(([k, d]) => html`<button class="chip" aria-pressed=${!w && mix === k} onClick=${() => { setMix(mix === k && !w ? '' : k); setW(null); }}>${d.name}</button>`)}</div>
      ${w ? html`<p class="note">照你說的排：${[w.minutes && `${w.minutes} 分鐘`, w.only && `只用${w.only.map(k => EQUIP[k]).join('、')}`, w.avoid && `不用${w.avoid.map(k => EQUIP[k]).join('、')}`, w.off && `不練${w.off.map(m => MUSCLES[m]).join('、')}`, w.mix && `練${MIX[w.mix].name}`].filter(Boolean).join('，')}。<button class="link" onClick=${() => setW(null)}>改回來</button></p>`
        : html`<form class="row" onSubmit=${e => { e.preventDefault(); const f = e.target; change(f.q.value); f.reset(); }}><input class="in grow" name="q" maxlength="100" aria-label="臨時改課表" placeholder="只有 30 分鐘和啞鈴" autocomplete="off" />${Voice && html`<button type="button" class="btn alt icon" aria-label="用說的" aria-pressed=${ear} disabled=${ear || asking} onClick=${hear}><${Icon} n="mic" size=${22} /></button>`}<button class="btn alt" disabled=${asking}>${asking ? '讀取中' : '重排'}</button></form>`}
      <${Exam} st=${st} up=${up} type=${crowd.day?.type} />
      ${opts.avoid.length > 0 && html`<p class="note">有人回報在排隊：${opts.avoid.map(k => EQUIP[k]).join('、')}。課表先避開了。</p>`}
      ${gym.crowd && crowd.n != null && html`<div class="row between wrap"><span>現在 ${crowd.n} 人，${crowd.word}。</span><button class="btn alt" onClick=${() => setBusy(!few)}>${few ? '改回一般課表' : '換成少排隊版'}</button></div>`}
      ${gym.crowd && !gym.ok && html`<p class="note">中大的器材清單只勾了官網看得到的，到現場請<button class="link" onClick=${() => go('more')}>勾一次</button>，課表會更準。</p>`}
      ${!w && mix && html`<p>${MIX[mix].why}</p>`}<p class="soft">點動作，果果做給你看。</p>
      <div>${p.items.map(x => html`<button class="item" onClick=${() => demoOf(x.ex) && setDemo(x.ex)}><b>${EX[x.ex].name}</b><span class="num">${x.sets} 組 × ${x.lo === x.hi ? x.lo : `${x.lo}–${x.hi}`} ${{ min: '分鐘', sec: '秒' }[EX[x.ex].load] || '下'}</span><small>${MUSCLES[EX[x.ex].main]}，${EQUIP[EX[x.ex].equip]}${x.rest ? `，休 ${x.rest} 秒` : ''}</small></button>`)}</div>
      ${!w && mix && html`<${Tip} key=${mix} t=${TIP[OF[mix]]} />`}
      ${p.items.length ? html`<button class="btn big go" onClick=${() => start(p.items, p.name, p.index)}>開始${p.index == null ? '練' : ''}${p.name}，約 ${p.mins} 分鐘</button>` : html`<p class="soft">這樣沒有動作可以排，放寬一點再試。</p>`}
      <div class="row wrap"><button class="btn alt" onClick=${() => start([], '自由訓練', null)}>自己選動作</button><button class="btn alt" onClick=${() => tell('')}>一句話記整次</button>${AI && html`<button class="btn alt" onClick=${() => setPop('machine')}>拍器材</button>`}<button class="btn alt" onClick=${() => go('learn')}>訓練觀念</button>
        <label class="row" style="font-size:14px">補記過去 <input class="in" style="width:auto;padding:6px 8px" type="date" max=${C.ymd()} value=${past} onChange=${e => setPast(e.target.value)} /></label></div>
      ${past && past < C.ymd() && html`<p class="soft">接下來開始的訓練會記在 ${past}，不計休息時間。</p>`}
    </section>`}
    ${view === 'tpl' && html`<section><div class="row between"><h2>我的課表</h2><button class="btn alt" onClick=${() => setTpl(newTpl('', []))}>自己排一份</button></div>
      ${st.tpl.length ? html`<div>${st.tpl.map(t => { const items = C.fromTpl(st, t); return html`<div class="tpl"><b>${t.name}</b><button class="btn go" disabled=${!items.length} onClick=${() => start(items, t.name, null)}>開始</button><small>${items.map(x => EX[x.ex].name).join('、') || '動作都被刪掉了'}</small><div class="row"><button class="link" onClick=${() => setTpl(t)}>修改</button><button class="link" onClick=${() => confirm(`刪掉「${t.name}」？練過的紀錄會留著。`) && up(s => { s.tpl = s.tpl.filter(x => x.id !== t.id); })}>刪除</button></div></div>`; })}</div>` : html`<p class="soft">排好的課表存在這裡，下次一鍵開始。練完也可以把那次存成課表。</p>`}</section>`}
    ${view === 'follow' && follow}
    ${view === 'grow' && !lifts.length && html`<section><h2>進步曲線</h2><p>同一個動作練過兩次，這裡就會有線，看得到自己變強多少。</p></section>`}
    ${view === 'grow' && stuck.length > 0 && html`<section><h2>卡關提醒</h2>${stuck.slice(0, 3).map(id => { const u = C.unstick(st, id); return html`<p><b>${EX[id].name}</b>三週沒有進步。可以${[u.kg && `${EX[id].load === 'as' ? '把輔助加到' : '降到'} ${u.kg} kg 練一兩週再往上加`, u.swap && `先換成${u.swap.name}`].filter(Boolean).join('，或')}。</p>`; })}<p class="soft">${st.goal === 'cut' ? '減脂期能守住重量就很好了，不急著突破。' : ''}做到這個動作時，會有按鈕讓你直接套用。</p></section>`}
    ${view === 'grow' && lifts.length > 0 && html`<section><div class="row between"><h2>進步曲線</h2><select class="in" style="width:auto;max-width:60%" aria-label="選動作" value=${lift} onChange=${e => setLift(e.target.value)}>${lifts.map(id => html`<option value=${id}>${EX[id].name}</option>`)}</select></div>
      <${Trend} key=${lift} name=${{ sec: '最長秒數', min: '最長分鐘' }[EX[lift].load] || '推估最大重量'} unit=${{ sec: '秒', min: '分' }[EX[lift].load] || 'kg'} points=${C.history(st, lift)} /><p class="soft">用每次最好的一組換算成「只做一下能舉多重」，不同次數也能比較。</p></section>`}
    ${demo && html`<${Demo} id=${demo} g=${g} onClose=${() => setDemo('')} />`}${tpl && html`<${Editor} st=${st} up=${up} say=${say} tpl=${tpl} onClose=${() => setTpl(null)} />`}
    ${view === 'past' && html`<section><div class="row between"><h2>最近的紀錄</h2><button class="btn alt" onClick=${() => go('log')}>看全部</button></div>${st.sessions.length ? C.days(st).slice(0, 3).map(([d, v]) => html`<${Day} key=${d} st=${st} up=${up} say=${say} d=${d} list=${v} pen=${pen} />`) : html`<p class="soft">還沒有紀錄。開始第一次訓練，每完成一組按一下就好，休息時間會自動記。</p>`}</section>`}`;
}

function Session({ st, up, soc, say, p, g, follow, setDone, hit: big, pen, aim }) {
  const [view, pick] = useView(aim, 'now', 'moves', 'follow');
  const a = st.active, e = EX[a.cur], setText = x => C.setText(st, { start: a.start, ...x }), [hit, setHit] = useState(null), [sheet, setSheet] = useState(''), wk = C.monday(a.start);
  useTick(1000, !a.past);
  const [heat, setHeat] = useState([]), mine = a.sets.filter(x => x.ex === a.cur), item = a.items.find(x => x.ex === a.cur), hint = useMemo(() => e && C.suggest(st, a.cur), [a.cur, a.start]);
  const stuck = useMemo(() => e && C.stalls({ ...st, active: null }).includes(a.cur) && C.unstick(st, a.cur), [a.cur, a.start, st.eased]), ease = () => up(s => { s.eased[a.cur] = Date.now(); });
  const mayReport = soc.user && st.gyms[a.gym].crowd && !a.past, queued = k => soc.queues.some(q => q.equip === k);
  const [kg, setKg] = useState(0), [add, setAdd] = useState(0), [reps, setReps] = useState(10);   // kg 是插的重量，add 是小加重
  const warm = e && !a.past && !mine.length ? C.warmup(st, a.cur, Math.round((kg + add) * 100) / 100) : [];
  useEffect(() => { if (!hint) return; const l = mine.at(-1) || hint; setKg(l.kg - (l.add || 0)); setAdd(l.add || 0); setReps(l.reps); }, [a.cur]);
  const used = (Date.now() - a.start) / 1000, limit = st.gyms[a.gym].limit, left = limit * 60 - used;
  useEffect(() => { if (!a.past && limit && left < 600 && left > 0 && !a.warned) { up(s => { s.active.warned = true; }); vibrate([300, 150, 300]); say('剩 10 分鐘，做最後一個動作'); } }, [left < 600]);

  const swap = id => { up(s => { const x = s.active, k = x.items.findIndex(i => i.ex === x.cur); if (!x.sets.some(y => y.ex === x.cur) && k >= 0) x.items[k] = { ...x.items[k], ex: id, ...C.target(s, id) }; else if (!x.items.some(i => i.ex === id)) x.items.splice(k + 1, 0, { ex: id, sets: 3, ...C.target(s, id) }); x.cur = id; }); setSheet(''); };
  const done = (w = kg, r = reps) => {
    if (!w && (e.load === 'kg' || e.load === 'db')) return say('先填重量');
    unlock();
    const now = Date.now(), prev = a.sets.at(-1), x = { ex: a.cur, kg: e.load === 'min' || e.load === 'sec' ? 0 : Math.round((w + add) * 100) / 100, reps: r, ...(add && { add }), rest: null, t: a.past ? null : now };
    // 實際休息 = 兩次按「完成」的間隔，扣掉做這組的時間（一下約 3.5 秒）
    if (prev && !a.past) { const gone = Math.round((now - prev.t) / 1000 - (e.load === 'min' ? r * 60 : e.load === 'sec' ? r : r * 3.5)); if (gone > 0 && gone < 900) x.rest = gone; }
    const old = C.best(st, a.cur), bw = C.weightAt(st, a.start), pr = old && C.strength(x, bw) > old * 1.001, n = Math.round(C.damage(x, bw) * (e.main === C.boss(st, wk).weak ? 1.5 : 1)), full = item && mine.length + 1 >= item.sets;
    up(s => { const y = s.active; y.sets.push(x); y.rest = a.past || e.kind === 't' ? null : { from: now, sec: item?.rest || C.target(s, x.ex).rest }; if (full) { const nx = y.items.find(i => y.sets.filter(z => z.ex === i.ex).length < i.sets); if (nx) y.cur = nx.ex; } });
    setHit({ n, t: now }); vibrate(30);
    if (pr) say(`新紀錄！${e.name} ${setText(x)}`);
    return !pr;
  };
  big.current = e && done;   // 右下角的大按鈕：不用捲動就能記這一組
  const [ear, setEar] = useState(false), race = C.ghost(st);
  const hear = async () => {
    setEar(true);
    try {
      const said = await listen(), got = said.map(C.parseSet).find(Boolean);
      if (!got) return say(`聽到「${said[0]}」，沒聽懂。這樣說：60 公斤 8 下`);
      const w = got.kg ?? kg, r = got.reps ?? reps; setKg(w); setReps(r);
      if (got.reps == null) return say(`重量改成 ${w} kg`);
      if (done(w, r)) say(`記好了：${setText({ ex: a.cur, kg: w + add, add, reps: r })}`);
    } catch (why) { say(DEAF[why] || '沒聽清楚，再說一次'); } finally { setEar(false); }
  };
  const finish = () => {
    if (!a.sets.length) { if (confirm('還沒記任何一組，要取消這次訓練嗎？')) up(s => { s.active = null; }); return; }
    const was = C.progress({ ...st, active: null }), s = close(a, Date.now());
    up(x => { x.sessions.push(s); x.active = null; });
    setDone({ s, was, now: p, boss: C.boss(st, wk) });
  };
  const rest = a.rest && a.rest.sec - (Date.now() - a.rest.from) / 1000;
  useEffect(() => { if (a.rest && rest <= 0 && rest > -4 && !a.rest.rang) { up(s => { if (s.active?.rest) s.active.rest.rang = true; }); vibrate([200, 100, 200]); beep(); } }, [rest <= 0]);

  const did = a.items.filter(x => a.sets.filter(y => y.ex === x.ex).length >= x.sets).length;
  return html`<${Views} now=${view} pick=${pick} list=${[['now', 'train', '這一組'], ['moves', 'log', `動作 ${did}/${a.items.length}`], ['follow', 'play', '跟著做']]} />
    <section><div class="row between"><div><h2>${a.name}</h2><span class="num soft">${a.past ? `補記 ${C.ymd(a.start)}` : `${mmss(used)}${limit ? (left > 0 ? `，單次票剩 ${Math.ceil(left / 60)} 分` : '，已超過單次票時間') : ''}`}</span></div><button class="btn warn" onClick=${finish}>結束</button></div>
      ${view === 'now' && html`<${Fight} b=${C.boss(st, wk)} hit=${hit} />`}
      ${view === 'now' && race && html`<div class="race"><p>跟 ${race.date.slice(5).replace('-', '/')} 的自己比，${race.mine === race.his ? '現在平手' : `現在${race.mine > race.his ? '領先' : '落後'} ${Math.abs(race.mine - race.his).toLocaleString()} kg`}</p>${[['現在', race.mine, ''], ['上次', race.his, 'was']].map(([t, v, k]) => html`<span>${t}</span><div class="meter"><i class=${k} style=${`width:${Math.min(100, v / Math.max(race.total, race.mine) * 100)}%`}></i></div>`)}</div>`}</section>
    ${view === 'now' && !e && html`<section><p>按上面的「動作」選第一個要練的。</p><button class="btn big" onClick=${() => setSheet('add')}>加動作</button></section>`}
    ${view === 'now' && e && html`<section><div class="row between top"><div class="grow"><h2>${e.name}</h2><small>${MUSCLES[e.main]}${e.equip ? `，${EQUIP[e.equip]}` : ''}</small></div></div>
      <div class="row">${demoOf(e.id) && html`<button class="btn alt" onClick=${() => setSheet('demo')}>看示範</button>`}<button class="btn alt" onClick=${() => setSheet('swap')}>有人在用</button></div><${Memo} key=${a.cur} st=${st} up=${up} id=${a.cur} />
      ${hint.last.length > 0 && html`<p class="num">上次 ${hint.last.map(setText).join('、')}</p>`}${hint.why && !mine.length && !stuck && html`<p class="soft">${hint.why}</p>`}
      ${stuck && !mine.length && html`<div class="note"><p>這個動作三週沒有進步了，換個刺激試試。</p><div class="row wrap" style="margin-top:8px">${stuck.kg > 0 && html`<button class="btn alt" onClick=${() => { setKg(stuck.kg); setAdd(0); ease(); }}>${e.load === 'as' ? '輔助加到' : '降到'} ${stuck.kg} kg</button>`}${stuck.swap && html`<button class="btn alt" onClick=${() => { ease(); swap(stuck.swap.id); }}>換成${stuck.swap.name}</button>`}<button class="link" onClick=${ease}>先不用</button></div></div>`}
      ${mine.length > 0 && html`<ul class="sets">${mine.map((x, k) => html`<li><span class="soft">第 ${k + 1} 組</span><b class="num">${setText(x)}</b><small class="num">${[x.rir != null && `剩 ${x.rir > 3 ? '4+' : x.rir} 下`, x.rest && `休 ${x.rest} 秒`].filter(Boolean).join('，')}</small><button class="link" aria-label=${`修改第 ${k + 1} 組`} onClick=${() => pen({ at: [a.start, a.sets.indexOf(x)] })}>修改</button></li>`)}</ul>`}
      ${mine.length > 0 && mine.at(-1).rir == null && !/min|sec/.test(e.load) && html`<${Spare} label=${`第 ${mine.length} 組還能再做幾下？`} onPick=${n => up(s => { const y = s.active.sets.findLast(z => z.ex === s.active.cur); if (y) y.rir = n; })} />`}
      ${warm.length > 0 && html`<div class="pins warm" role="group" aria-label="熱身"><span>先熱身</span>${warm.map((w, i) => html`<button type="button" class="chip num" aria-pressed=${heat.includes(a.cur + i)} onClick=${() => { const on = heat.includes(a.cur + i); setHeat(on ? heat.filter(k => k !== a.cur + i) : [...heat, a.cur + i]); if (!on) { unlock(); up(s => { s.active.rest = { from: Date.now(), sec: i < warm.length - 1 ? 45 : 90, warm: true }; }); } }}>${e.load === 'as' ? '輔助 ' : ''}${w.kg} × ${w.reps}</button>`)}<small>做完點一下。輕鬆就好，不算組數。</small></div>`}
      <div class="steps" style=${UNIT[e.load] ? '' : 'grid-template-columns:1fr'}>${UNIT[e.load] && html`<${Step} label=${UNIT[e.load]} value=${kg} onChange=${setKg} step=${stepOf(e)} />`}<${Step} label=${{ min: '分鐘', sec: '秒' }[e.load] || '次數'} value=${reps} onChange=${setReps} step=${e.load === 'sec' ? 5 : 1} min=${1} max=${999} /></div><${Extra} st=${st} up=${up} e=${e} kg=${kg} add=${add} onAdd=${setAdd} t=${a.start} />
      <div class="row"><button class="btn big go grow" onClick=${() => done()}>完成第 ${mine.length + 1} 組${item ? `（共 ${item.sets} 組）` : ''}</button>${Voice && html`<button class="btn icon" aria-label="用說的記一組" aria-pressed=${ear} disabled=${ear} onClick=${hear}><${Icon} n="mic" size=${26} /></button>`}</div>
      ${ear && html`<p class="note" role="status">在聽了，說「${UNIT[e.load] ? '60 公斤 8 下' : '30 秒'}」</p>`}</section>`}
    ${view === 'moves' && html`<section><div class="row between"><h2>今天的動作</h2><button class="btn alt" onClick=${() => setSheet('add')}>加動作</button></div>
      <div>${a.items.map(x => { const k = a.sets.filter(y => y.ex === x.ex).length; return html`<button class=${`item ${x.ex === a.cur ? 'on' : ''}`} onClick=${() => { up(s => { s.active.cur = x.ex; }); pick('now'); }}><b>${EX[x.ex].name}</b><span class="num">${k}/${x.sets} 組</span></button>`; })}</div>${a.items.length ? html`<p class="soft">點一個就換到那個動作。</p>` : html`<p class="soft">按「加動作」選第一個動作。</p>`}</section>`}
    ${view === 'follow' && follow}
    ${a.rest && html`<div class=${`rest ${rest <= 0 ? 'over' : ''}`} role="timer"><i style=${`width:${Math.max(0, rest) / a.rest.sec * 100}%`}></i><p class="t num">${rest > 0 ? mmss(rest) : '上！'}</p><div class="row"><span class="grow">${rest > 0 ? `接著${e?.name || ''}` : `已經休息 ${mmss(a.rest.sec - rest)}`}</span><button class="btn" onClick=${() => up(s => { s.active.rest.sec += 15; s.active.rest.rang = false; if (!s.active.rest.warm) s.rest[a.sets.at(-1).ex] = Math.min(600, s.active.rest.sec); })}>+15 秒</button><button class="btn" onClick=${() => up(s => { s.active.rest = null; })}>收起</button></div></div>`}
    ${sheet === 'demo' && html`<${Demo} id=${a.cur} g=${g} onClose=${() => setSheet('')} onCount=${e.kind !== 't' && (() => setSheet('count'))} />`}
    ${sheet === 'count' && html`<${Guide} title="果果帶你數" g=${g} st=${st} up=${up} steps=${[{ m: demoOf(e.id), n: e.load === 'sec' ? 0 : reps, side: '', ready: 5, len: e.load === 'sec' ? reps : reps * repSec(demoOf(e.id)) }]} onClose=${() => setSheet('')} onEnd=${got => { setSheet(''); if (got[0] > 0) { setReps(got[0]); done(kg, got[0]); } }} />`}
    ${sheet === 'swap' && html`<${Sheet} title="換一個動作" onClose=${() => setSheet('')}><p class="soft">練同一個部位，這裡有的器材。效果差不多，換了不用擔心。</p><div>${C.swaps(st, a.cur).sort((x, y) => queued(x.equip) - queued(y.equip)).map(x => html`<button class="item" onClick=${() => swap(x.id)}><b>${x.name}</b><small>${EQUIP[x.equip] || '自訂動作'}${queued(x.equip) ? '（有人回報在排隊）' : ''}</small></button>`)}</div>
      ${mayReport && e.equip && html`<button class="btn alt" onClick=${() => { soc.report(e.equip, true); setSheet(''); }}>告訴大家：${EQUIP[e.equip]}在排隊</button>`}<//>`}
    ${sheet === 'add' && html`<${Picker} st=${st} up=${up} onPick=${id => { up(s => { if (!s.active.items.some(i => i.ex === id)) s.active.items.push({ ex: id, sets: 3, ...C.target(s, id) }); s.active.cur = id; }); setSheet(''); pick('now'); }} onClose=${() => setSheet('')} />`}`;
}

function Picker({ st, up, onPick, onClose }) {
  const [q, setQ] = useState(''), [m, setM] = useState('chest'), gym = st.gyms[st.gym], [own, setOwn] = useState(false), [load_, setLoad] = useState('kg');
  const rows = LIST.filter(e => (q ? e.name.toLowerCase().includes(q.toLowerCase()) : e.main === m)).map(e => ({ e, ok: !e.equip || gym.equip.includes(e.equip) })).sort((a, b) => b.ok - a.ok);
  const add = () => { const id = 'c' + Date.now().toString(36), c = { id, name: q.trim().slice(0, 20), main: m, load: load_ }; if (!c.name) return; addCustom([c]); up(s => { s.custom.push(c); }); onPick(id); };
  return html`<${Sheet} title="加動作" onClose=${onClose}><label class="f">搜尋或輸入新動作名稱<input value=${q} maxlength="20" onInput=${e => setQ(e.target.value)} placeholder="例如：臥推" /></label>
    <div class="chips">${Object.keys(MUSCLES).map(k => html`<button class="chip" aria-pressed=${m === k} onClick=${() => setM(k)}>${MUSCLES[k]}</button>`)}</div>
    <div>${rows.map(({ e, ok }) => html`<button class="item" onClick=${() => onPick(e.id)}><b>${e.name}</b><span></span><small>${EQUIP[e.equip] || '自訂動作'}${ok ? '' : '（這裡沒勾這個器材）'}</small></button>`)}</div>
    ${q.trim() && !LIST.some(e => e.name === q.trim()) && (own ? html`<label class="f">「${q.trim()}」怎麼記<select value=${load_} onChange=${e => setLoad(e.target.value)}><option value="kg">總重量 × 次數</option><option value="db">單支啞鈴 × 次數</option><option value="bw">徒手次數</option><option value="sec">秒數</option><option value="min">分鐘數</option></select></label><button class="btn big" onClick=${add}>新增到「${MUSCLES[m]}」</button>` : html`<button class="btn alt" onClick=${() => setOwn(true)}>新增「${q.trim()}」</button>`)}<//>`;
}

function Done({ d, st, up, say, pen, look, onClose }) {
  const ups = Object.keys(MUSCLES).filter(m => C.level(d.now.xp[m]) > C.level(d.was.xp[m])), gain = Math.round(d.now.total - d.was.total);
  const got = useMemo(() => gained(rewards({ ...st, sessions: st.sessions.filter(s => s.start !== d.s.start) }), rewards(st)), [st]), rests = d.s.sets.map(x => x.rest).filter(Boolean), day = C.ymd(d.s.start), built = C.town(st).filter(b => !C.EATEN[b.part] && b.from.some(f => f[0] === day)).slice(0, 4);
  return html`<${Sheet} title="今日戰報" onClose=${onClose}>
    <div class="cheer"><${Art} w=${150} h=${120} live label=${`${look.me.name}慶祝`} draw=${(x, w, h, t) => T.put(x, still({ ...look.me, pose: ['cheer', 'trophy', 'jump', 'hero'][d.s.sets.length % 4] }, { h: 128, t }), w / 2 - 8, h - 6)} />${built.map(m => html`<${House} part=${m.part} lv=${m.lv} size=${84} />`)}</div>
    ${built.length > 0 && html`<p>今天的訓練蓋了：${built.map(m => `Lv.${m.lv} ${nameOf(m.part)}`).join('、')}。</p>`}
    <p class="px" style="font-size:22px">經驗值 +${gain}${d.s.quiet ? '（含離峰 20%）' : ''}</p>
    ${got.coin > 0 && html`<p class="money"><${Coin} />+${got.coin}${got.gem > 0 && html`<${Gem} />+${got.gem}`}</p>`}
    ${got.titles.map(t => html`<p><b>拿到稱號：</b><${Plate} t=${t} /></p>`)}${got.feats.map(f => html`<p><b>成就達成：</b>${f.name}（${f.how}）${f.mark ? `，鎮上多了一座${MARKS[f.id][0]}` : ''}</p>`)}
    ${ups.length > 0 && html`<p><b>升級了：</b>${ups.map(m => `${MUSCLES[m]} Lv.${C.level(d.now.xp[m])}`).join('、')}</p>`}
    <table><tr><th scope="row">完成</th><td class="num">${d.s.sets.length} 組，${new Set(d.s.sets.map(x => x.ex)).size} 個動作${d.s.end ? `，${Math.round((d.s.end - d.s.start) / 6e4)} 分鐘` : ''}</td></tr>
      ${rests.length > 0 && html`<tr><th scope="row">平均休息</th><td class="num">${Math.round(rests.reduce((a, b) => a + b) / rests.length)} 秒</td></tr>`}
      <tr><th scope="row">魔王</th><td class="num">${`${d.boss.won ? `這週打倒 ${d.boss.won} 隻${d.boss.left ? '，' : '，全部打完了！'}` : ''}${d.boss.left ? `${d.boss.name}還剩 ${d.boss.left.toLocaleString()} 血` : ''}`}</td></tr></table>
    <${Moves} st=${st} s=${C.visit(st, d.s.start) || d.s} pen=${pen} /><div class="row between wrap"><button class="btn alt" onClick=${() => saveTpl(up, say, d.s)}>存成我的課表</button><span class="soft">記得補蛋白質，在「身體」可以記。</span></div><//>`;
}

// 聲音和動畫開關：每台裝置自己記，健身房的手機可以關、家裡的電腦可以開
function Shows() {
  const [a, setA] = useState(sounding()), [b, setB] = useState(filming());
  return html`<section><h2>聲音和動畫</h2><div class="chips"><label class="chip"><input type="checkbox" checked=${a} onChange=${e => { setSound(e.target.checked); setA(e.target.checked); }} />音效和配樂</label><label class="chip"><input type="checkbox" checked=${b} onChange=${e => { setFilm(e.target.checked); setB(e.target.checked); }} />自動播動畫</label></div><p class="soft">打倒魔王、破紀錄、升級、新夥伴來的時候會播一小段，隨時可以跳過。不會打斷你正在聽的歌。到「圖鑑」的「動畫」可以重看。只影響這台裝置。</p></section>`;
}

// ---------- 人潮 ----------
const dayName = d => `${d.slice(5).replace('-', '/')}（${'日一二三四五六'[new Date(d + 'T12:00').getDay()]}）`;

// 貼上的網頁裡的表格 → 一格一格的字，合併的格子攤開，每一格都有字
const cells = table => { const g = []; [...table.rows].forEach((tr, y) => { let x = 0; for (const c of tr.cells) { while (g[y]?.[x] !== undefined) x++; const t = c.innerText ?? c.textContent; for (let a = 0; a < Math.min(c.rowSpan || 1, 30); a++) for (let b = 0; b < Math.min(c.colSpan || 1, 10); b++) (g[y + a] ||= [])[x + b] = t.trim(); } }); return g.map(r => Array.from(r, t => t ?? '')); };
// 空堂 × 人潮
function FreeTime({ st, up, crowd, say, soc, go }) {
  const n = Object.values(st.classes).join('').length, [open, setOpen] = useState(!n), [snap, setSnap] = useState(false), days = ['1', '2', '3', '4', '5', ...['6', '0'].filter(k => st.classes[k])];
  const slots = n && crowd.hist ? C.freeSlots(st, crowd.hist.days, crowd.n) : [], top = slots[0]?.avg != null ? slots[0] : null;
  const use = got => { const k = Object.values(got).join('').length; if (k) { up(s => { s.classes = got; }); say(`讀到 ${k} 節課，看一下格子對不對`); } return k; };
  const paste = ev => { ev.preventDefault(); const f = ev.target; use(C.parseClasses(new FormData(f).get('t'))) ? f.reset() : say('沒讀到節次。eeclass 只有課名，要貼選課系統的「選課結果」'); };
  // 直接貼上整頁：裡面有課表的表格就讀表格，沒有就當成文字，按讀取再讀
  const grab = ev => { const h = ev.clipboardData?.getData('text/html'); if (!h) return; for (const t of new DOMParser().parseFromString(h, 'text/html').querySelectorAll('table')) if (use(C.gridClasses(cells(t)))) { ev.preventDefault(); return; } };
  const flip = (d, c) => up(s => { const has = s.classes[d] || ''; s.classes[d] = [...PERIODS].filter(x => (x === c ? !has.includes(c) : has.includes(x))).join(''); });
  return html`<section><h2>我的空堂</h2>
    ${top && html`<p>這幾天最空的空堂是 <b>${dayName(top.date)}${C.hm(top.from)} 到 ${C.hm(top.to)}</b>，大約 ${top.avg} 人。</p>`}
    ${slots.length > 0 && html`<div>${[...slots].sort((a, b) => a.date.localeCompare(b.date)).map(x => html`<div class="item" style="cursor:default"><b>${dayName(x.date)}</b><span class="num">${C.hm(x.from)} 到 ${C.hm(x.to)}</span><small>${x.avg == null ? '空堂，這天還沒有人潮資料' : `大約 ${x.avg} 人`}</small></div>`)}</div>`}
    ${n > 0 && crowd.hist && !slots.length && html`<p class="soft">接下來幾天沒有夠長的空堂，或是閉館。</p>`}
    ${!n && html`<p>放進課表，就會告訴你哪個空堂去最不用排隊。</p>`}
    <button class="btn alt" aria-expanded=${open} onClick=${() => setOpen(!open)}>${open ? '收起課表' : `改課表（${n} 節）`}</button>
    ${open && html`<form class="row" onSubmit=${paste}><input class="in grow" name="t" required placeholder="貼上課表，或打 一234 三56" aria-label="貼上課表或節次" onPaste=${grab} /><button class="btn alt">讀取</button></form>
      <details open=${!n}><summary>最快的方法：整張課表一次貼上</summary><ol class="cues"><li><span>打開<a href="https://cis.ncu.edu.tw/Course/" target="_blank" rel="noopener">選課系統</a>，用 Portal 帳號登入。</span></li><li>個人功能表 → 選課結果（或 A4 版課表）。</li><li>電腦按 Ctrl + A、Ctrl + C，手機長按選「全選」再複製。</li><li>回來貼在上面那格。</li></ol><p class="soft">用電腦貼一次，手機登入同一個帳號就有。只會讀出星期和節次，課名、姓名、學號都不會存。</p></details>
      ${AI && html`<button class="btn alt" onClick=${() => setSnap(true)}>用課表截圖匯入</button>`}<p class="soft">也可以直接點有課的格子：</p>
      <div class="tt" style=${`--n:${days.length}`}><span></span>${days.map(d => html`<b>${'日一二三四五六'[d]}</b>`)}${[...PERIODS].map(c => html`<span class="num">${c} <small>${C.hm(C.CLASS_START[c])}</small></span>${days.map(d => { const on = !!st.classes[d]?.includes(c); return html`<button aria-pressed=${on} aria-label=${`星期${'日一二三四五六'[d]}第 ${c} 節`} onClick=${() => flip(d, c)}></button>`; })}`)}</div>`}
    ${snap && html`<${Snap} st=${st} up=${up} soc=${soc} say=${say} go=${go} title="用課表截圖匯入" hint="先把姓名和學號裁掉，只留格子。課表會傳給 Google 的 AI 讀，只拿回星期和節次。" none="讀不到課表，截清楚一點再試" job=${f => S.timetable(f).then(x => (Object.keys(x).length ? x : null))} onClose=${() => setSnap(false)}>${got => html`<p>讀到 ${Object.values(got).join('').length} 節：${Object.entries(got).map(([d, p]) => `${'日一二三四五六'[d]}${p}`).join('、')}。</p><button class="btn big" onClick=${() => { use(got); setSnap(false); }}>匯入</button>`}<//>`}
    <p class="soft">寒暑假不看課表。</p></section>`;
}

// 現場回報
function Queues({ st, soc, go }) {
  const [k, setK] = useState(st.gyms.ncu.equip[0]);
  return html`<section><h2>現場回報</h2>
    ${!soc.user ? html`<p>誰在排隊，現場的人最清楚。<button class="link" onClick=${() => go('friends')}>登入</button>後可以看，也可以回報。</p>` : html`
      ${soc.queues.length ? html`<div>${soc.queues.map(q => html`<div class="item" style="cursor:default"><b>${EQUIP[q.equip]}</b><button class="btn alt" onClick=${() => soc.report(q.equip, false)}>現在空了</button><small>在排隊，${C.ago(q.at)}</small></div>`)}</div>` : html`<p>最近 30 分鐘沒有人回報排隊。</p>`}
      <div class="row"><select class="in grow" style="width:auto" aria-label="選器材" value=${k} onChange=${e => setK(e.target.value)}>${st.gyms.ncu.equip.map(x => html`<option value=${x}>${EQUIP[x]}</option>`)}</select><button class="btn alt" disabled=${!k} onClick=${() => soc.report(k, true)}>在排隊</button></div><p class="soft">30 分鐘後自動失效，不會顯示是誰回報的。</p>`}</section>`;
}

function Crowd({ st, up, crowd, soc, say, go, aim }) {
  const [view, pick] = useView(aim, 'now', 'free', 'days', 'queue');
  const { day, n, now, hist } = crowd, usual = day?.curve || [], open = crowd.open, ahead = open && n != null && usual.length ? usual.filter(p => p[0] >= now).map(p => [p[0], C.forecast(usual, n, now, p[0])]) : [];
  const fresh = hist?.updated.startsWith(C.ymd()), today = [...(fresh ? hist.today : []), ...(n != null ? [[now, n]] : [])];
  // 還沒有平常曲線時，拿最近一天的紀錄對照。收集器今天還沒跑，檔案裡的「今天」就是上次那天
  const last = usual.length || !hist ? null : !fresh && hist.today.length ? { date: hist.updated.slice(0, 10), points: hist.today } : hist.last, was = last && last.date.slice(5).replace('-', '/');
  return html`<${Views} now=${view} pick=${pick} list=${[['now', 'crowd', '現在'], ['free', 'date', '我的空堂'], ['days', 'stats', '這幾天'], ['queue', 'machine', '排隊回報', soc.queues.length]]} />
    ${view === 'now' && html`<section>
      <h2>${!open ? (day?.type === '閉館' ? '今天閉館' : '現在沒有開放') : n == null ? (crowd.fail ? '讀不到即時人數' : '讀取中') : `現在 ${n} 人，${crowd.word}`}</h2>
      ${crowd.best && html`<p>接下來最空的一小時是 <b>${C.hm(crowd.best.from)} 到 ${C.hm(crowd.best.to)}</b>，大約 ${crowd.best.avg} 人。</p>`}
      <${CrowdChart} today=${today} usual=${last ? last.points : usual} name=${last ? `${was} 那天` : '平常這天'} ahead=${ahead} nowM=${now} live=${n} />
      ${usual.length > 0 ? html`<p class="soft">平常曲線是過去 ${day.n} 天（${day.type === '學期' ? '學期中' : day.type}）的中位數。考試週、寒暑假和學期分開算。</p>` : html`<p class="note">${last ? `${today.length < 2 ? '今天的線還沒開始畫。' : ''}淺色那條是 ${was} 的紀錄，先拿來參考。` : ''}學期、考試週、寒暑假的人潮不同，會分開算；同一種日子收滿 2 天，才會畫平常曲線和預測。</p>`}
      ${(today.length > 0 || usual.length > 0 || last) && html`<details><summary>看數字</summary><table><tr><th>時間</th><th>今天</th><th>預測</th><th>${last ? was : '平常'}</th></tr>${Array.from({ length: 25 }, (_, i) => 540 + i * 30).map(m => { const f = (a, d = 15) => { const q = a.find(x => Math.abs(x[0] - m) < d); return q ? Math.round(q[1]) : ''; }; return html`<tr class="num"><td>${C.hm(m)}</td><td>${f(today)}</td><td>${f(ahead, 6)}</td><td>${last ? f(last.points) : f(usual, 6)}</td></tr>`; })}</table></details>`}
      <details><summary>為什麼跟官網不一樣</summary><p>官網的數字大約每 5 分鐘才更新一次，而且只有「當下」。你走過去的那段時間剛好下課，人就變多了。這裡會多告訴你「等你到的時候」大概幾人。</p></details><p class="soft">人數來自<a href="https://pe.ncu.edu.tw/about/66.html" target="_blank" rel="noopener">體育室公開頁面</a>，這不是學校官方的 app。</p></section>`}
    ${view === 'free' && html`<${FreeTime} st=${st} up=${up} crowd=${crowd} say=${say} soc=${soc} go=${go} />`}
    ${view === 'queue' && html`<${Queues} st=${st} soc=${soc} go=${go} />`}
    ${view === 'days' && !hist?.days?.some(d => d.curve.length) && html`<section><h2>這幾天什麼時候去</h2><p>同一種日子（學期中、考試週、寒暑假）收滿 2 天的人數，這裡就會告訴你哪一天、幾點最空。</p></section>`}
    ${view === 'days' && hist?.days?.some(d => d.curve.length) && html`<section><h2>這幾天什麼時候去</h2><div>${hist.days.filter(d => d.date >= C.ymd()).map(d => { const q = [['白天', 540, 1020], ['晚上', 1020, 1260]].map(([t, a, z]) => [t, C.quietest(d.curve, null, 0, a, z)]).filter(x => x[1]); return html`<div class="item" style="cursor:default"><b style="white-space:nowrap">${dayName(d.date)}</b><span class="num" style="text-align:right">${d.type === '閉館' ? '閉館' : d.type === '放假' ? '國定假日，看公告' : q.length ? q.map(([t, x]) => html`<span style="display:inline-block;margin-left:12px">${t} ${C.hm(x.from)}，${x.avg} 人</span>`) : '資料不夠'}</span></div>`; })}</div><p class="soft">白天和晚上各自最空的一小時，從幾點開始、大約幾人。</p></section>`}`;
}

// ---------- 身體 ----------
function Body({ st, up, say, soc, go, look, aim }) {
  const [view, pick] = useView(aim === 'inbody' ? 'put' : aim, 'day', 'graph', 'put', 'shape', 'mine');
  const key = C.ymd(), [shot, setShot] = useState(null);
  const store = rows => {
    if (rows.some(r => r.smm && r.smm >= r.kg * .7)) return say('骨骼肌重看起來太高，檢查一下是不是填到除脂體重');
    const top = Math.max(0, ...st.inbody.map(i => i.smm || 0)), best = Math.max(0, ...rows.map(r => r.smm || 0));
    up(s => C.putBody(s, rows)); say(best > top ? `角色進化！戰力 +${Math.round((best - top) * 10)}` : rows.length > 1 ? `存好了，共 ${rows.length} 次` : '存好了'); return true;
  };
  const save = ev => { ev.preventDefault(); const f = new FormData(ev.target); if (store([{ date: f.get('date'), ...Object.fromEntries(Object.keys(C.BODY).map(k => [k, f.get(k) ? +f.get(k) : null])) }])) ev.target.reset(); };
  const num = k => { const [name, unit, lo, hi] = C.BODY[k]; return html`<label class="f">${name} ${unit}<input type="number" name=${k} step="0.1" min=${lo} max=${hi} required=${k === 'kg'} inputmode="decimal" /></label>`; }, more = st.inbody.some(i => i.waist);
  const none = html`<section><p>登錄一次 InBody 或體重，這裡才算得出來。</p><button class="btn big" onClick=${() => pick('put')}>現在登錄</button></section>`;
  return html`<${Views} now=${view} pick=${pick} list=${[['day', 'food', '每一天'], ['graph', 'stats', '飲食圖表'], ['put', 'pen', '登錄身體'], ['shape', 'body', '體態變化'], ['mine', 'spark', '專屬規劃']]} />
    ${['day', 'graph'].includes(view) && html`<${Food} st=${st} up=${up} say=${say} soc=${soc} go=${go} view=${view} />`}
    ${view === 'put' && html`<section><h2>登錄 InBody 或圍度</h2><p>機器印的報告、手寫的紀錄表都可以拍。讀到的數字會先給你對過再存。</p><${Shot} onFile=${setShot} />
      <h3>自己填</h3><form class="grid2" onSubmit=${save}><label class="f full">日期<input type="date" name="date" max=${key} defaultValue=${key} required /></label>${['kg', 'smm', 'pbf', 'bmr'].map(num)}<details class="full"><summary>圍度（皮尺量的）</summary><div class="grid2">${['waist', 'hip', 'bicep', 'thigh'].map(num)}</div><p class="soft">手臂和大腿填左右的平均。</p></details><details class="full"><summary>部位肌肉分析（填了角色會更像你）</summary><div class="grid2">${['arm', 'trunk', 'leg'].map(num)}</div><p class="soft">報告上每個部位旁邊的百分比，左右取平均就好。</p></details><button class="btn full">存起來</button></form></section>`}
    ${shot && html`<${Scan} key=${shot.name + shot.lastModified} file=${shot} st=${st} up=${up} soc=${soc} say=${say} go=${go} onSave=${store} onClose=${() => setShot(null)} />`}
    ${view === 'mine' && (st.inbody.length ? html`<${Mine} st=${st} up=${up} say=${say} soc=${soc} look=${look} go=${go} />` : none)}
    ${view === 'shape' && (!st.inbody.length ? none : html`<section><h2>體態變化</h2>${C.bodyLines(st).map(x => html`<${Trend} key=${x.k} name=${x.name} unit=${x.unit} points=${x.points} />`)}
      <details><summary>看表格或刪除</summary><table><tr><th>日期</th><th>體重</th><th>骨骼肌</th><th>體脂</th>${more && html`<th>腰圍</th>`}<th></th></tr>${[...st.inbody].reverse().map(i => html`<tr class="num"><td>${i.date.slice(2)}</td><td>${i.kg}</td><td>${i.smm ?? ''}</td><td>${i.pbf ?? ''}</td>${more && html`<td>${i.waist ?? ''}</td>`}<td><button class="link" onClick=${() => confirm(`刪掉 ${i.date} 的紀錄？`) && up(s => { s.inbody = s.inbody.filter(x => x.date !== i.date); })}>刪除</button></td></tr>`)}</table></details></section>`)}`;
}

// ---------- 好友 ----------
// 朋友的樣子：還沒更新 App 的朋友沒有穿搭資料，用以前的裝備代替
// 朋友看到的樣子：他選了帶狗出場（lead），就用他的狗
const palPair = f => { const { title, show, ...wear } = f.me || oldGear(f.cones), { lead, bg, ...pet } = f.pet || {}, two = [{ who: 'me', g: f.grow, wear }, { who: 'pet', wear: pet }], [a, b] = lead ? two.reverse() : two; return [{ ...a, title: title || '', bg: bg || '', name: f.name, uid: f.uid, on: f.on }, { ...b, name: '' }]; }, palLook = f => palPair(f)[0];   // [代表他的, 站在旁邊的]
const STATE = f => (f.on > 1 ? '訓練中' : f.on ? '在線上' : f.seen ? `${C.ago(f.seen)}上線` : '');
const Dot = ({ f }) => STATE(f) && html`<span class=${`on${f.on}`}>${STATE(f)}</span>`;
// 地圖左邊的好友列：在線上的排前面。手機只放四個頭像和名字，電腦多一行最近做的動作（樣式在 style.css 的 .mates）
const Mates = ({ pals, onPal, go, news }) => html`<div class="mates">${pals.slice(0, 8).map(f => html`<button key=${f.uid} onClick=${() => onPal(f.uid)} aria-label=${`${f.name}，${STATE(f) || '還沒上線過'}`}><${Face} d=${palLook(f)} size=${44} />${f.on > 0 && html`<i class=${f.on > 1 ? 'busy' : ''}></i>`}${news(f) > 0 && html`<i class="new num">${news(f)}</i>`}<b>${f.name}</b><small>${f.on > 1 ? '訓練中' : ''}${f.on > 1 && f.move ? '，' : ''}${f.move ? `${f.move}${f.on > 1 ? '' : `，${C.ago(f.moveAt)}`}` : STATE(f) || '還沒有紀錄'}</small></button>`)}
  <button class="plus" onClick=${() => go('friends')}><span><${Icon} n="pen" size=${20} /></span><b>${pals.length ? '好友' : '加好友'}</b></button></div>`;
function Pal({ f, soc, news, onChat, onVisit, onClose }) {
  const [sum, setSum] = useState(), mine = f.cheers.includes(soc.user.uid), dolls = palPair(f), [me] = dolls, art = ARTS.find(a => `${a.id}.0` === f.me?.show);
  useEffect(() => { let off; S.seeTown(f.uid).then(z => off || setSum(unpack(z)?.sum || null)).catch(() => off || setSum(null)); return () => { off = true; }; }, [f.uid]);   // 總數跟小鎮放在一起，打開名片才去拿
  return html`<${Sheet} title=${f.name} onClose=${onClose}><div class="sky"><${Stage} dolls=${dolls} h=${250} back=${backdrop(me.bg)} label=${`${f.name}的角色現在的穿搭`} /></div>
    <p class="row wrap"><${Plate} t=${titleOf(me.title)} /><span class="px">Lv.${f.level}</span><${Dot} f=${f} /></p>${f.move && html`<p>最近做：<b>${f.move}</b>，${C.ago(f.moveAt)}。</p>`}${f.didAt > 0 && html`<p class="soft">上次練完：${C.ago(f.didAt)}，${f.did}</p>`}
    <div class="row wrap"><button class="btn" onClick=${onChat}><${Icon} n="chat" size=${20} />傳訊息${news > 0 ? `（${news}）` : ''}</button><button class="btn alt" onClick=${onVisit}>去他的小鎮</button></div>${f.didAt > 0 && html`<button class="btn alt" aria-pressed=${mine} disabled=${soc.wait} onClick=${() => soc.act(() => S.clap(f.uid))}>${mine ? '擊掌了' : '擊掌'}${f.cheers.length ? ` ${f.cheers.length}` : ''}</button>`}${sum ? html`<h3>${f.name}到現在</h3><${Told} sum=${sum} />` : sum === null ? html`<p class="soft">他沒有公開總紀錄，或還沒更新 App。</p>` : html`<p class="soft">正在拿他的總紀錄。</p>`}${art && html`<h3>${f.name}展示的插圖</h3><${Card} a=${art} on full />`}<p class="soft">左右拖可以轉著看。</p><//>`;
}
const PROMISE = html`<p><b>朋友看得到：</b>你取的名字、代表你的角色和助理的穿搭和姿勢、戴著的稱號、展示的插圖、等級、這週練幾天、最近一次的課表和組數、最近做的動作和時間、你的小鎮長什麼樣子、你在不在線上，還有「回顧」的七個總數：遊戲時間、總熱量、總蛋白質、成就、稱號、總組數、總步數。後面兩項可以關掉。聊天只有你們兩個看得到，最多留 40 則，移除好友就會清掉。</p><p><b>朋友看不到：</b>體重、InBody、舉多重、哪一天吃了什麼。</p>`;

function Friends({ st, up, soc, say, cloud, onPal, onChat, onVisitPal, news, look, g, go, aim }) {
  const [view, pick] = useView(aim, 'pals', 'team', 'rank', 'role', 'acct');
  const { user, mine, pairs, pals, team, act, wait, fail } = soc;
  const send = text => { const t = `${text}\n${location.origin}${location.pathname}?openExternalBrowser=1`; navigator.share ? navigator.share({ text: t }).catch(() => {}) : navigator.clipboard.writeText(t).then(() => say('複製好了，貼給朋友')).catch(() => say(text)); };
  const form = (label, placeholder, button, job) => html`<form class="row" onSubmit=${ev => { ev.preventDefault(); const f = ev.target, v = new FormData(f).get('v').trim(); job(v).then(ok => ok && f.reset()); }}><input class="in grow" name="v" required aria-label=${label} placeholder=${placeholder} autocomplete="off" /><button class="btn" disabled=${wait}>${button}</button></form>`;
  const page = body => html`<section><h2>好友圈</h2>${body}</section>`;
  if (!FIREBASE) return page(html`<p>還沒開通。好友、隊伍和現場回報要有資料庫才能用。開通只要做一次，步驟在專案 README 的「開通好友圈」。</p><p class="soft">其他功能不受影響。</p>`);
  if (soc.down) return page(html`<p>連不上 Google，檢查網路後再試一次。</p><button class="btn" onClick=${() => location.reload()}>重新整理</button>`);
  if (!user) return page(html`<p>登入後，手機記的在電腦打開也看得到，還能加好友、組隊打魔王。</p>${BOXED ? html`<${Outside} />` : html`<button class="btn big" disabled=${user === undefined} onClick=${() => { up(s => { s.cloud = true; }); S.login().catch(fail); }}>${user === undefined ? '載入中' : '使用 Google 帳號登入'}</button>`}${KEEP}<p class="soft">${st.sessions.length > 0 ? `這台現在的 ${st.sessions.length} 次訓練也會一起存進去。` : ''}不登入，記錄功能一樣能用，只是紀錄只在這台。</p>`);
  const account = html`<p>${where(st, cloud)}</p>`, bye = html`<button class="btn alt" onClick=${() => cloud.leave().catch(fail)}>登出</button>`;
  if (mine === undefined) return page(soc.err ? html`<p>${soc.err}</p><button class="btn" onClick=${() => location.reload()}>再試一次</button>` : html`<p class="soft">載入中</p>`);
  if (!mine) return page(html`<p>取一個朋友認得出來的名字，之後可以改。</p><form class="block" style="padding:0" onSubmit=${ev => { ev.preventDefault(); const name = new FormData(ev.target).get('v').trim(); if (name) act(() => S.signUp(st, name)); }}><label class="f">朋友看到的名字<input name="v" required maxlength="12" defaultValue=${st.name} autocomplete="off" /></label>${PROMISE}<button class="btn big" disabled=${wait}>加入好友圈</button></form><h3>帳號</h3>${account}${bye}`);

  const asks = pairs.filter(q => q.state === 'ask'), wk = C.ymd(C.monday(Date.now())), b = team && C.teamBoss(team.who, wk), cap = team?.uids[0] === user.uid;
  return html`<${Views} now=${view} pick=${pick} list=${[['pals', 'friends', '好友', asks.filter(q => q.by !== user.uid).length + pals.reduce((n, f) => n + news(f), 0)], ['team', 'boss', '隊伍'], ['rank', 'cup', '排行'], ['role', 'shirt', '我的角色'], ['acct', 'gear', '帳號']]} />
    ${view === 'pals' && html`<section><div class="row between"><h2>好友圈</h2><button class="btn alt" onClick=${() => send(`在「健好就瘦」加我好友，代碼 ${mine.code}`)}>分享我的代碼</button></div>
      <p>我的代碼 <b class="px" style="font-size:22px">${mine.code}</b></p>
      ${mine.cheers.length > 0 && html`<p>${mine.cheers.length} 個朋友為你上次的訓練擊掌。</p>`}
      ${form('好友代碼', '輸入朋友的 6 位代碼', '加好友', v => act(() => S.ask(v, soc), '送出了，等對方同意'))}
      ${asks.map(q => q.by === user.uid ? html`<div class="row between"><span><b class="num">${q.code}</b> 還沒回覆</span><button class="link" disabled=${wait} onClick=${() => act(() => S.cancel(q.id), '已收回')}>收回邀請</button></div>` : html`<div class="note"><p><b>${q.name}</b> 想加你好友。</p><div class="row" style="margin-top:8px"><button class="btn" disabled=${wait} onClick=${() => act(() => S.accept(q.id), `你和${q.name}是好友了`)}>同意</button><button class="btn alt" disabled=${wait} onClick=${() => act(() => S.refuse(q), '已拒絕，對方不能再送邀請')}>拒絕</button></div></div>`)}
      ${pals.length ? html`<div>${pals.map(f => { const on = f.cheers.includes(user.uid); return html`<div class="pal" key=${f.uid}><button class="face" aria-label=${`看${f.name}的穿搭`} onClick=${() => onPal(f.uid)}><${Face} d=${palLook(f)} size=${84} /></button><div>
          <div class="row between"><b>${f.name}</b><span class="px">Lv.${f.level}</span></div><p><${Dot} f=${f} /> 這週練 ${f.wk === wk ? f.days : 0} 天</p>${f.move ? html`<small>最近做 ${f.move}，${C.ago(f.moveAt)}</small>` : f.didAt > 0 && html`<small>${C.ago(f.didAt)}，${f.did}</small>`}
          <div class="row wrap"><button class="btn" onClick=${() => onChat(f.uid)}>傳訊息${news(f) > 0 ? `（${news(f)}）` : ''}</button><button class="btn alt" onClick=${() => onVisitPal(f)}>小鎮</button>${f.didAt > 0 && html`<button class="btn alt" aria-pressed=${on} disabled=${wait} onClick=${() => act(() => S.clap(f.uid))}>${on ? '擊掌了' : '擊掌'}${f.cheers.length ? ` ${f.cheers.length}` : ''}</button>`}<button class="link" disabled=${wait} onClick=${() => confirm(`移除${f.name}？對方不能再加你，聊天會清掉；想加回來，輸入他的代碼就好。`) && act(() => S.refuse(pairs.find(q => q.id === f.pair)), '已移除')}>移除</button></div></div></div>`; })}</div>` : html`<p class="soft">還沒有好友。把代碼傳給一起練的人，或輸入他的代碼。</p>`}${soc.old && html`<p class="note">上線狀態和穿搭還不能用：Firebase 的安全規則要更新一次，步驟在 README。</p>`}</section>`}
    ${view === 'role' && html`<section><h2>代表你的角色</h2><p class="soft">好友看到的、左上角、今天頁、排行榜、貼圖和動畫的主角都是這一隻。背景跟著你走，換誰都是同一張。穿搭到「商店」改。</p><${Roles} st=${st} up=${up} g=${g} /></section>`}
    ${view === 'rank' && html`<section><h2>這週練幾天</h2><div>${ranking({ name: mine.name, days: C.week(st, C.monday(Date.now())).visits, look: look.me }, pals.map(f => ({ ...f, look: palLook(f) })), wk).map(r => html`<div class=${`rankr ${r.you ? 'on' : ''}`} key=${r.uid || 'me'}><b class=${`n${r.rank}`}>${r.rank}</b><${Face} d=${r.look} size=${40} /><span>${r.name}${r.you ? '（我）' : ''}<i>${[0, 1, 2, 3, 4, 5, 6].map(i => html`<i class=${i < r.days ? 'on' : ''}></i>`)}</i></span><b class="num">${r.days} 天</b></div>`)}</div><p class="soft">只比有來幾天，不比重量。一樣多就並列，每週一重新開始。${pals.length ? '' : '加了好友，他們也會出現在這裡。'}</p></section>`}
    ${view === 'team' && html`<section><h2>組隊打魔王</h2>
      ${team ? html`${team.uids.length > 1 ? html`<${Fight} b=${b} unit=" 擊" go=${() => go('boss')} note=${`比出席，不比重量。每人每週最多三下${b.all ? '，全員到齊多打一下' : '，全員都來過再多一下'}。打贏每人 ${WAGE.team} 金幣和 ${BONUS.team} 顆鑽石。`} />` : html`<p>隊伍開好了，至少要兩個人才會開打。</p>`}
        <p>隊伍代碼 <b class="px" style="font-size:22px">${team.id}</b> <button class="link" onClick=${() => send(`一起打魔王！在「健好就瘦」輸入隊伍代碼 ${team.id}`)}>分享</button></p>
        <div>${team.uids.map(u => { const m = team.who[u], n = Math.min(3, C.cameIn(m, wk)); return html`<div class="item" style="cursor:default"><b>${m.name}${u === user.uid ? '（我）' : ''}</b><span class="cones" role="img" aria-label=${`這週 ${n} 天`}>${[0, 1, 2].map(i => html`<i class=${i < n ? 'on' : ''}><${Icon} n="ok" size=${20} /></i>`)}</span>${cap && u !== user.uid && html`<button class="link" style="grid-column:1/-1;text-align:left;padding:0" disabled=${wait} onClick=${() => confirm(`把${m.name}移出隊伍？`) && act(() => S.leaveTeam(team.id, u))}>移出隊伍</button>`}</div>`; })}</div>
        <button class="link" disabled=${wait} onClick=${() => confirm('要離開這個隊伍嗎？') && act(() => S.leaveTeam(team.id), '已離開隊伍')}>離開隊伍</button>` : html`<p>最多 6 個人一隊，比出席，不比重量。</p>
        ${form('隊伍代碼', '輸入隊伍代碼', '加入', v => act(() => S.joinTeam(st, mine.name, v), '加入隊伍了'))}<button class="btn alt" disabled=${wait} onClick=${() => act(() => S.newTeam(st, mine.name), '隊伍開好了，把代碼傳給隊友')}>開一個新隊伍</button>`}</section>`}
    ${view === 'acct' && html`<section><h2>帳號</h2>${account}<label class="f">朋友看到的名字<input key=${mine.name} defaultValue=${mine.name} maxlength="12" onChange=${e => { const v = e.target.value.trim(); v ? act(() => soc.sync(v), '改好了') : (e.target.value = mine.name); }} /></label>
      <label class="row tick"><input type="checkbox" checked=${!st.unseen} onChange=${e => { const v = !e.target.checked; up(s => { s.unseen = v; }); }} />讓朋友看到我在不在線上</label><label class="row tick"><input type="checkbox" checked=${!st.mum} onChange=${e => { const v = !e.target.checked; up(s => { s.mum = v; }); }} />讓朋友看到我的七個總數（在「成就」的「回顧」）</label>
      ${PROMISE}<div class="row between wrap">${bye}<a href="privacy.html">隱私權說明</a><button class="link" onClick=${() => confirm('刪除帳號後，好友、隊伍、名片和帳號裡的紀錄都會消失，不能復原。這台的紀錄會留著。') && S.erase(Object.keys(st.world)).then(() => { localStorage.removeItem(BASE); up(s => { s.cloud = false; s.owner = ''; }); say('帳號刪除了'); }).catch(fail)}>刪除帳號</button></div></section>`}`;
}

// ---------- 設定 ----------
function More({ st, up, say, soc, cloud, go }) {
  const gym = st.gyms[st.gym], set = (k, v) => up(s => { s[k] = v; });
  const out = () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify({ ...st, active: null })], { type: 'application/json' })), download: `gym-backup_${C.ymd()}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); set('backup', Date.now()); };
  const inn = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const s = C.readBackup(await f.text()); if (!confirm(`備份裡有 ${s.sessions.length} 次訓練、${s.inbody.length} 筆 InBody。要用它取代現在的紀錄嗎？`)) return; addCustom(s.custom); up(x => C.land(x, C.portable(s))); say('匯入完成'); } catch { say('讀不懂這個檔案，請選這個 app 匯出的備份'); } };
  const pick = (k, label, opts) => html`<label class="f">${label}<select value=${String(st[k])} onChange=${e => set(k, typeof st[k] === 'number' ? +e.target.value : e.target.value)}>${opts.map(([v, t]) => html`<option value=${String(v)}>${t}</option>`)}</select></label>`;
  return html`${!INSTALLED && html`<section><h2>裝成 App</h2><p>裝起來有自己的圖示、沒有網址列、沒網路也能開，紀錄也比較不會被清掉。</p><${Install} /></section>`}
    <section><h2>課表設定</h2><div class="grid2">${pick('goal', '目標', Object.entries(C.GOALS))}${pick('days', '每週幾天', [1, 2, 3, 4, 5, 6].map(n => [n, `${n} 天`]))}${pick('minutes', '每次多久', [30, 45, 60, 75, 90, 120].map(n => [n, `${n} 分鐘`]))}${pick('exp', '重訓經驗', [[0, '剛開始'], [1, '半年以上']])}${pick('focus', '想加強', [['', '平均練'], ...Object.entries(MUSCLES).filter(([m]) => m !== 'cardio')])}${pick('perKg', '蛋白質（每公斤）', [1.2, 1.4, 1.6, 1.8, 2, 2.2].map(n => [n, `${n} g`]))}<label class="f">考試週模式<select value=${st.exam} onChange=${e => up(setExam(e.target.value))}><option value="auto">考試週自動開</option><option value="on">一直開著</option><option value="off">不要開</option></select></label><label class="f">角色名字<input defaultValue=${st.name} maxlength="12" onChange=${e => set('name', e.target.value.trim())} /></label></div><button class="btn big" onClick=${() => go('mine')}>照這些和 InBody，排我的 12 週規劃</button></section>
    <section><h2>健身房</h2><div class="chips">${Object.entries(st.gyms).map(([id, g]) => html`<button class="chip" aria-pressed=${st.gym === id} onClick=${() => set('gym', id)}>${g.name}</button>`)}
        <button class="chip" onClick=${() => { const name = prompt('健身房名稱（例如：健身工廠中壢店）')?.trim().slice(0, 20); if (name) up(s => { const id = 'g' + Date.now().toString(36); s.gyms[id] = { name, equip: Object.keys(EQUIP), crowd: false, limit: 0, ok: true }; s.gym = id; }); }}>＋ 新增</button></div>
      <p class="soft">勾選${gym.name}有的器材，課表和「換動作」只會用這些。</p>
      <div class="chips">${Object.entries(EQUIP).map(([k, n]) => html`<label class="chip"><input type="checkbox" checked=${gym.equip.includes(k)} onChange=${e => up(s => { const g = s.gyms[s.gym]; g.equip = e.target.checked ? [...g.equip, k] : g.equip.filter(x => x !== k); g.ok = true; })} />${n}</label>`)}</div>
      <label class="f">機器的小加重（kg，沒有就清空）<input key=${`${st.gym}-add`} inputmode="decimal" maxlength="12" defaultValue=${(gym.adds || [1.5, 3]).join('、')} onChange=${e => { const a = [...new Set((e.target.value.normalize('NFKC').match(/\d+(\.\d+)?/g) || []).map(Number).filter(n => n > 0 && n <= 10))].slice(0, 2); up(s => { s.gyms[s.gym].adds = a; }); e.target.value = a.join('、'); }} /></label><p class="soft">重量片旁邊的小插銷，推進去才算。中大這批（SportsArt）上面那支 1.5、下面那支 3，兩支都推是 4.5。別間不一樣就改這裡。</p>
      <label class="f">入場時間限制（分鐘，0 = 不提醒）<input key=${st.gym} type="number" min="0" max="300" defaultValue=${gym.limit} onChange=${e => up(s => { s.gyms[s.gym].limit = Math.min(300, Math.max(0, +e.target.value || 0)); })} /></label>
      ${gym.crowd && html`<p class="soft">中大單次票是刷進場後一小時，超時要補票，所以預設 60 分鐘，剩 10 分鐘會提醒。</p>`}
      ${st.gym !== 'ncu' && html`<button class="link" onClick=${() => confirm(`刪掉「${gym.name}」？訓練紀錄會留著。`) && up(s => { delete s.gyms[s.gym]; s.gym = 'ncu'; })}>刪掉這間健身房</button>`}</section>
    <${Shows} />
    <section id="backup"><h2>紀錄存在哪</h2>
      ${FIREBASE && (!soc.user ? html`<p>現在只存在這台。登入後會存到你的帳號，換手機、用電腦都接得上。</p><button class="btn" onClick=${() => go('friends')}>去登入</button>`
        : st.cloud === true ? html`<p>${where(st, cloud)}</p><div class="row wrap"><button class="btn alt" onClick=${cloud.sync}>現在存一次</button><button class="link" onClick=${() => confirm('不再存到帳號，並刪掉帳號裡那一份？其他裝置也會跟著停，每台裝置上的紀錄都會留著。') && cloud.stop().then(() => { set('cloud', 'no'); say('帳號裡那份刪掉了'); }).catch(soc.fail)}>不要存到帳號</button></div>`
        : html`<p>${where(st, cloud)}</p>${KEEP}<button class="btn" onClick=${() => { set('cloud', true); say('開始存到帳號'); }}>存到我的帳號</button>`)}
      <h3>存成檔案</h3><p>${st.cloud === true && soc.user ? '想自己留一份的時候用。' : '換手機或清瀏覽器前，先匯出備份。'}${st.backup ? `上次匯出：${C.ymd(st.backup)}。` : ''}</p>
      <div class="row wrap"><button class="btn alt" onClick=${out}>匯出備份</button><label class="btn alt" tabindex="0">匯入備份<input type="file" accept="application/json,.json" onChange=${inn} class="hide" /></label></div></section>
    <section><h2>規則怎麼來的</h2><p>每部位每週前 10 組拿滿經驗值，11 到 20 組一半，再多不加分。這是照美國運動醫學會 2026 年的建議設計的：每週 10 組以上增肌較好，用哪種器材差別不大。</p>
      <ul class="soft" style="font-size:13px"><li><a href="https://doi.org/10.1249/MSS.0000000000003897" target="_blank" rel="noopener">ACSM 2026 阻力訓練立場聲明</a></li><li><a href="https://doi.org/10.3389/fspor.2024.1429789" target="_blank" rel="noopener">Singer 2024 組間休息與增肌</a></li><li><a href="https://doi.org/10.1136/bjsports-2017-097608" target="_blank" rel="noopener">Morton 2018 蛋白質與重訓</a></li></ul></section>`;
}

function Hello({ onStart, say }) {
  const [days, setDays] = useState(2), [goal, setGoal] = useState('muscle'), [exp, setExp] = useState(0), [sdk, setSdk] = useState('wait'), [mark, setMark] = useState(null);
  useEffect(() => { if (FIREBASE) S.ready().then(() => setSdk('on'), () => setSdk('off')); }, []);   // 先載好，按下去才能馬上跳登入視窗（晚一點會被瀏覽器擋掉）
  const back = async () => { setSdk('wait'); try { const s = await enter(); s.sessions ? onStart(s) : (setMark(s), say('登入好了。這個帳號還沒有紀錄，填一下就開始')); } catch (e) { say(SAY[e.code] || '連不上，等一下再試'); } setSdk('on'); };
  const chips = (v, set, o) => html`<div class="chips">${o.map(([k, t]) => html`<button type="button" class="chip" aria-pressed=${v === k} onClick=${() => set(k)}>${t}</button>`)}</div>`;
  const g = Object.fromEntries(['chest', 'back', 'legs', 'shoulder', 'arms', 'core'].map(m => [m, .05]));
  // 背景是練了一陣子之後的樣子
  const list = ['legs3', 'chest2', 'tree2', 'back2', 'core4', 'shoulder2', 'arms1', 'cardio3', 'back1', 'chest4', 'tree1', 'legs1', 'cardio1', 'arms3'].map((x, at) => ({ k: `demo${at}`, part: x.slice(0, -1), lv: +x.at(-1), at }));
  return html`<div class="hello"><div class="map"><${Scene} data=${{ list, n: 26, word: '26 人', me: { who: 'me', g: { ...g, arms: .5, chest: .4, shoulder: .4 }, wear: { hat: 'band.0' }, name: '你的松鼠' }, pet: { who: 'pet', wear: {}, name: '阿鐵' }, marks: ['cone', 'lake', 'taipei101'], at: { cone: [0, -2], lake: [2, 0], taipei101: [-4, -4] }, crew: ['egg', 'boba', 'salad'], boss: { id: 'boba', left: 6, hp: 10 } }} w=${innerWidth} h=${innerHeight} spot="hello" label="松鼠鎮：練一次，鎮上就多一棟房子" /></div>
    <main><section><h1><img class="logo" src="icons/logo.svg" alt="健好就瘦 Fit then Lean" /></h1><p>你練瘦，牠練壯。練一次，松鼠鎮就多一棟房子；路上有幾隻松鼠，重訓室現在就有幾個人。</p>
      ${SAFARI && html`<p class="note">iPhone 請先按 Safari 的「分享」，選「加入主畫面」，再從主畫面打開來開始。主畫面版和 Safari 的紀錄是分開存的。</p>`}
      ${FIREBASE && !mark && html`<h3>登入帳號</h3><p>紀錄跟著帳號走，手機和電腦是同一份。用過的話，登入就接著上次的。</p>${BOXED ? html`<${Outside} />` : html`<button class="btn big" disabled=${sdk !== 'on'} onClick=${back}>${sdk === 'off' ? '連不上 Google' : sdk === 'on' ? '使用 Google 帳號登入' : '載入中'}</button>`}${KEEP}<h3>第一次用，先設定</h3>`}
      <form class="block" style="padding:0" onSubmit=${e => { e.preventDefault(); onStart({ name: new FormData(e.target).get('name').trim(), days, goal, exp, ...mark }); }}>
        <label class="f">幫牠取名字<input name="name" maxlength="12" placeholder="果果" autocomplete="off" /></label>
        <h3>一週想練幾天</h3>${chips(days, setDays, [1, 2, 3, 4, 5, 6].map(n => [n, `${n} 天`]))}
        <h3>目標</h3>${chips(goal, setGoal, Object.entries(C.GOALS))}
        <h3>重訓經驗</h3>${chips(exp, setExp, [[0, '剛開始'], [1, '半年以上']])}
        <button class="btn big">開始</button><p class="soft">${mark ? '已經登入，紀錄會存到你的帳號。' : '不登入也能開始，紀錄先留在這台，之後登入再一起存到帳號。'}</p></form></section></main></div>`;
}

// ---------- 外框：地圖墊在最下面，其他頁是滑上來的卡片 ----------
const PAGES = { today: ['今天', Today], train: ['訓練', Train], crowd: ['人潮', Crowd], body: ['身體', Body], log: ['紀錄', Book], stats: ['紀錄', Charts], friends: ['好友', Friends], shop: ['商店', Shop], feats: ['成就', Feats], boss: ['魔王', Arena], walk: ['散步', Walk], event: ['抽獎', Fair], dex: ['圖鑑', Dex], learn: ['觀念', Learn], moves: ['動作', Library], coach: ['阿鐵', Coach], mine: ['專屬規劃', Mine], more: ['設定', More] }, TABS = ['train', 'crowd', 'body', 'log', 'friends'], TALL = ['crowd', 'shop', 'coach', 'boss', 'event', 'walk'];
const wide = matchMedia('(min-width: 900px)'), hash = () => (PAGES[location.hash.slice(1)] ? location.hash.slice(1) : '');
// 手機：抓著卡片的頭往下拉，就收起來
function pull(e, close) {
  if (wide.matches || e.target.closest('button:not(.pet)')) return;
  const card = e.currentTarget.closest('.card'), y0 = e.clientY; let dy = 0; card.style.transition = 'none';
  const move = v => { dy = Math.max(0, v.clientY - y0); card.style.transform = `translateY(${dy}px)`; }, end = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); card.style.transition = card.style.transform = ''; if (dy > 90) close(); };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
}
// 用到才下載的畫面
// 每一段動畫要的東西。x 是剛剛發生的事；在圖鑑重看的時候沒有 x，就拿你自己的紀錄湊
const HUES = [['#7A3B9A', '#C9A0EA'], ['#D98A2B', '#FFD27A'], ['#1F8E7E', '#7FE3C8'], ['#C9483C', '#FFA590'], ['#D9558A', '#FFC0D6'], ['#2F6FD0', '#9ACBFF']];
function cast(kind, x, { st, rw, p, look, foe }) {
  const base = { me: look.me, pet: look.pet, crew: rw.crew.crew.map(c => c.id).reverse() };
  if (kind === 'foe' || kind === 'win') { const f = FOE[x.id || foe.id]; return { ...base, foe: { ...f, part: MUSCLES[f.weak] }, world: !!x.world }; }
  if (kind === 'level') return { ...base, from: x.from || Math.max(1, p.level - 1), to: x.to || Math.max(2, p.level) };
  if (kind === 'best') { const w = x.win || (l => l && { id: l, now: C.setsOf(st, l).at(-1) })(C.lifts(st)[0]) || { id: 'bench', now: { kg: 40, reps: 8 } }, was = w.was || { ...w.now, kg: Math.max(0, w.now.kg - 2.5) }, kg = w.now.kg !== was.kg, t = EX[w.id]?.load; return { ...base, name: EX[w.id].name, was: kg ? was.kg : was.reps, now: kg ? w.now.kg : w.now.reps, unit: kg ? (t === 'as' ? '公斤輔助' : '公斤') : t === 'min' ? '分鐘' : t === 'sec' ? '秒' : `下${w.now.kg ? `（${w.now.kg} 公斤）` : ''}` }; }
  if (kind === 'mate') { const id = x.id || (look.pet.who === 'pet' ? breed(look.pet.wear) : 'iron'), i = WHO.findIndex(w => w[0] === id), lim = EVENTS[goodsOf(id)?.limit]; return { ...base, id, name: DOGS[id].name, line: WHO[i]?.[2].split(/[，。]/)[0], hue: lim ? [lim.bg[2], lim.bg[1]] : HUES[Math.max(0, i) % 6] }; }
  if (kind === 'build') { const id = x.id || rw.marks.at(-1) || 'taipei101'; return { ...base, id, name: MARKS[id]?.[0] || GOODS[id].name, where: MARKS[id]?.[1] || '蓋在你的鎮上' }; }
  if (kind === 'union' || kind === 'gradu') { const id = x.id || (kind === 'union' ? 'bsketc' : 'ncuen'); return { ...base, id, name: goodsOf(id)?.name || titleOf(id).name, line: { bsketc: '從一張鉛筆稿開始，畫到整個校園亮起來', bgradu: '那天的夕陽、帽子和人，都留在這張紙上', gradk: '四年的東西，都裝進這一個稱號裡' }[id] || WHO.find(w => w[0] === id)[3] }; }
  if (kind === 'signa' || kind === 'ghost') { const id = x.id || (kind === 'signa' ? 'acu' : 'pskyhi'); return { ...base, id, name: (goodsOf(id)?.name || titleOf(id).name).replace(/^姿勢/, ''), line: { borbi: '拋出去的帽子，變成一顆一顆的小行星', bpape: '紙飛機把那四年，一張一張串起來', asterk: '軌道已經確定，請放心發光' }[id] || WHO.find(w => w[0] === id)?.[3] }; }
  if (kind === 'stamp') { const r = roundOf(x.key) || rounds().filter(r => cleared(st, r)).at(-1) || rounds()[0]; return { ...base, m: r.m, n: r.n, name: r.name, next: rounds(r.m)[r.n]?.name || '', bg: r.bg, vow: r.m === 'radio' ? vowOf(r.n) : '' }; }
  if (/^lux\d$/.test(kind)) { const id = x.id || luxeNow().prime[0], [tale] = TELLS[id] || [goodsOf(id)?.note || '']; return { ...base, ...x, id, m: x.m ?? monthOf(id)?.m ?? luxeNow().m, name: goodsOf(id)?.name || '', line: tale.split('。')[0] }; }
  if (kind === 'recap') return { ...base, d: x.d || recapOf(st, rw, look) };
  if (kind === 'adieu') return { ...base, n: rw.days, vol: Math.round(rw.f.volume).toLocaleString(), pals: rw.f.crew };
  if (kind === 'pull') { const id = x.id || base.crew[0] || 'egg'; return { ...base, id, name: CREW[id].name, rare: x.rare }; }
  const many = id => Math.max(1, rw.feats.find(f => f.id === id).n);
  if (kind === 'week') return { ...base, n: many('perfe'), jobs: C.quests(st, C.monday(Date.now())).map(q => q.text) };
  if (kind === 'days') return { ...base, n: x.n || many('years') };
  if (kind === 'hush') { const f = rw.feats.find(f => f.id === x.id) || { name: '還不能說', hint: '做到了才看得到名字', how: '提示都寫在成就頁的最下面' }; return { ...base, name: f.name, hint: f.hint, how: f.how }; }
  if (kind === 'home') { const b = x.part ? x : C.town(st).filter(b => !boxAt(b.part) && !homeAt(b.part)).sort((a, b) => b.lv - a.lv)[0] || { part: 'legs', lv: 3 }; return { ...base, part: b.part, lv: b.lv, name: nameOf(b.part), n: b.from?.length || 2 ** (b.lv - 1), way: homeAt(b.part) ? `抽到 ${STEPS[b.lv - 1]} 份蓋起來的` : undefined }; }
  if (kind === 'daily' || kind === 'march' || kind === 'again') return { ...base, n: x.n || { daily: 7, march: 10, again: 14 }[kind] };
  if (kind === 'tour') { const r = x.id || '北部', ids = inRegion(r); return { ...base, name: r, n: ids.length, spots: [...new Set([...rw.marks.filter(id => ids.includes(id)).reverse(), ...ids])].slice(0, 6).map(id => [id, MARKS[id][0]]) }; }
  if (kind === 'stars') { const s = SIGNS[x.id || 'capri']; return { ...base, sign: s.id, name: `${s.name}座`, pal: s.gifts[0], line: s.say, bg: s.bg }; }
  if (kind === 'world') return { ...base, foe: FOE[x.id || C.worldBoss(C.ymd(C.monday(Date.now()))).id], n: x.n || 1 };
  if (kind === 'print') { const a = ARTS.find(a => a.id === x.id) || ARTS[0]; return { ...base, id: a.id, name: a.name, text: a.text }; }
  if (kind === 'veil') return { ...base, id: x.id, name: goodsOf(x.id)?.name || '？？？' };
  if (kind === 'gem5' || kind === 'bud5') { const title = titleOf(kind === 'gem5' ? 'xst00' : 'xfl00'); return { ...base, title, name: title.name, sub: kind === 'gem5' ? '曜石星廊・十二個月，全部歸位' : '浮花秘境・十二個月，每一朵都留著', gems: x.gems }; }
  if (kind === 'gem3' || kind === 'bud3') { const on = kind === 'gem3', now = nowPool(on ? 'onyx' : 'petal'), title = titleOf(x.id || wholeId(now.side, x.m ?? now.m)); return { ...base, m: title.m, title, name: title.name, sub: `${title.m + 1} 月・${poolAt(now.side, now.y, title.m).theme}，十八樣全部收齊`, gems: x.gems }; }
  if (/^(gem|bud)\d$/.test(kind)) { const now = nowPool(kind[0] === 'g' ? 'onyx' : 'petal'), p = poolAt(now.side, now.y, x.m ?? now.m), odd = kind[3] === '4', set = odd ? p.odd : p.hide, pose = x.id === set[1], full = /[24]/.test(kind[3]) && x.id && !set.includes(x.id), mon = `${'一 二 三 四 五 六 七 八 九 十 十一 十二'.split(' ')[p.m]}月`; return { ...base, m: p.m, name: pose ? (odd ? goodsOf(set[1]).name : p.pose) : p.hero, sub: full ? '已經收齊，這次換成鑽石' : pose ? (odd ? `${p.hero}・${mon}的專屬姿勢` : `${p.hero}的專屬姿勢`) : odd ? `${mon}・${p.theme}` : '原色版・十二個月都是從這裡開始的' }; }
  const title = titleOf(x.id || st.title) || TITLES[0]; return { ...base, title, rank: RANK[title.rank] };
}
// 畫面上的角色。me 代表你；ai 是助理；pet 站在你旁邊，平常就是助理，兩個選同一隻的時候換另一隻來，才不會變成雙胞胎
const nick = (st, id) => (id === 'me' ? '果果' : (DOGS[id] || DOGS.iron).name), looks = (st, g) => { const bg = st.wear.me.bg, a = facing(st), b = facing(st, 'ai'), ai = { ...roleOf(st, 'ai', g), name: nick(st, b), bg }; return { me: { ...roleOf(st, 'me', g), name: st.name && st.name !== '果果' ? st.name : nick(st, a), title: st.title, bg }, ai, pet: a !== b ? ai : a === 'me' ? { who: 'pet', wear: {}, name: '阿鐵', bg } : { who: 'me', g, wear: st.wear.me, name: '果果', bg } }; };
function Lazy({ from, ...props }) { const [V, set] = useState(null); useEffect(() => { from().then(m => set(() => m.default), () => props.onClose()); }, []); return V && html`<${V} ...${props} />`; }
// 第一次打開先播開場動畫，之後只有進度條。從主畫面捷徑進來的就不播
const flag = (k, v) => { try { return v ? (localStorage[k] = v) : localStorage[k]; } catch { return v; } };   // 這台裝置自己記的小事；無痕模式記不住就算了
const folded = () => { try { return !wide.matches && localStorage['gym-fold'] !== '0'; } catch { return !wide.matches; } };   // 手機的地圖上先只留幾顆鈕，每台裝置自己記
const FIRST = (() => { try { return !localStorage['gym-intro'] && !location.hash; } catch { return false; } })();
function App() {
  const [st, setSt] = useState(load), [rise, setRise] = useState(false), [tour, setTour] = useState(''), [reel, setReel] = useState(FIRST ? { kind: 'intro' } : null), [tab, setTab] = useState(() => (st?.active ? 'train' : hash())), [page, setPage] = useState(tab), [msg, setMsg] = useState(''), [done, setDone] = useState(null), [pop, setPop] = useState(''), [demo, setDemo] = useState(''), [more, setMore] = useState(null), [big, setBig] = useState(wide.matches), [fit, setFit] = useState({ who: 'me', slot: 'hat', on: '' }), [log, setLog] = useState([]), [pal, setPal] = useState(''), [visit, setVisit] = useState(null), [wish, setWish] = useState(''), [told, setTold] = useState(''), [ink, setInk] = useState({}), [aim, setAim] = useState(''), [chatTo, setChatTo] = useState(''), [guest, setGuest] = useState(null), [fold, setFold] = useState(folded), talk = useRef(false), crowd = useCrowd(), timer = useRef(), hit = useRef(), cur = useRef(); cur.current = st;
  useEffect(() => { const f = e => e.key === KEY && setSt(load()); addEventListener('storage', f); return () => removeEventListener('storage', f); }, []);   // 另一個分頁改了就跟著更新，才不會互相蓋掉
  // #pad：長按主畫面圖示的「記一組」。#steps=8421 或 #steps=2026-12-25:8421：iPhone 捷徑帶步數進來，只會往上加，不會蓋掉比較多的
  useEffect(() => { const back = () => { setTab(hash()); if (location.hash === '#pad') { history.replaceState(null, '', location.pathname + location.search); cur.current?.active ? setTab('train') : (setInk({}), setPop('pad')); } const w = location.hash.match(/^#steps=(?:(\d{4}-\d\d-\d\d):)?(\d{1,6})$/); if (w && cur.current) { const d = w[1] && w[1] <= C.ymd() ? w[1] : C.ymd(), n = Math.min(2e5, +w[2]); history.replaceState(null, '', location.pathname + location.search); up(s => { if (n > (s.steps[d] || 0)) s.steps[d] = n; }); setTimeout(() => say(`${d === C.ymd() ? '今天' : d.slice(5).replace('-', '/')} ${n.toLocaleString()} 步，記好了`), 600); go('walk'); } }, size = () => setBig(wide.matches); if (/^#(pad|steps=.*)$/.test(location.hash)) back(); addEventListener('popstate', back); wide.addEventListener('change', size); return () => { removeEventListener('popstate', back); wide.removeEventListener('change', size); }; }, []);
  useEffect(() => { if (tab) return setPage(tab); const t = setTimeout(() => setPage(''), 320); return () => clearTimeout(t); }, [tab]);   // 卡片滑下去之後才清掉內容
  useEffect(() => { if (st) paintCoat(st.wear.me); }, [st?.wear.me.coat]);   // 示範動作的松鼠跟你的同一個毛色
  useEffect(() => { if (!reel) document.getElementById('splash')?.classList.add('bye'); }, [reel]);
  // 有聲動畫：一次播一段。練完那一刻常常同時升級、蓋好地標、拿到稱號，後面來的排隊，最多排四段，再多的跳過直接做後面的事
  const queue = useRef([]), busy = useRef(FIRST), nth = useRef(0), [waiting, setWaiting] = useState(0), play = (kind, data, then) => { if (!filming()) return then?.(); const it = { kind, data, then, no: ++nth.current }; if (!busy.current) { busy.current = true; setReel(it); } else if (queue.current.length < 4) setWaiting(queue.current.push(it)); else then?.(); }, over = all => { const was = reel, cut = all ? queue.current.splice(0) : [], next = queue.current.shift(); setWaiting(queue.current.length); busy.current = !!next; setReel(next || null); for (const r of [was, ...cut]) r?.then?.(all); };
  const soon = (f, ms) => setTimeout(() => (document.querySelector('dialog.peel[open], .machine:disabled, .duet[aria-busy=true]') ? soon(f, 600) : f()), ms);   // 正在撕籤、開箱、轉扭蛋，就等收下之後再演
  const [need, setNeed] = useState(null), say = t => { if (t?.coin || t?.gem) return setNeed(t);   // 給的是 { coin: 還差幾個 }，就不是一句話，跳出怎麼賺
    setMsg(t); clearTimeout(timer.current); timer.current = setTimeout(() => setMsg(''), 3500); };
  const save = r => gone || localStorage.setItem(KEY, JSON.stringify(r));
  // 玩了多久：畫面開著、五分鐘內有碰過才算。先放在手上，下次存檔或離開的時候一起寫，才不會一直往雲端送
  const held = useRef(0), touch = useRef(Date.now());
  useEffect(() => { const t = setInterval(() => { if (!document.hidden && Date.now() - touch.current < 3e5) held.current += 10; }, 1e4), hit = () => { touch.current = Date.now(); }, bye = () => { if (document.hidden && held.current > 30 && cur.current) up(() => {}); }, on = ['pointerdown', 'pointermove', 'wheel', 'keydown']; for (const k of on) addEventListener(k, hit, { capture: true, passive: true }); document.addEventListener('visibilitychange', bye); return () => { clearInterval(t); for (const k of on) removeEventListener(k, hit, true); document.removeEventListener('visibilitychange', bye); }; }, []);
  const up = fn => setSt(s => { const n = structuredClone(s); if (held.current && n) { const d = C.ymd(); n.play[d] = (n.play[d] || 0) + held.current; held.current = 0; } const r = C.settle(fn(n) || n); try { save(r); } catch { try { localStorage.removeItem(BASE); save(r); } catch { setTimeout(() => say('存不進手機，請先到設定匯出備份')); } } return r; });   // 空間滿了先丟掉同步用的副本，再存一次
  const soc = useSocial(st, up, say, tab), uid = soc.user?.uid, cloud = useCloud(st, up, uid, say), exam = !!st && C.examOn(st, crowd.day?.type), thisWeek = C.monday(Date.now());
  useEffect(() => { if (exam && !st.easy[thisWeek]) up(s => { s.easy[thisWeek] = 1; }); }, [exam, thisWeek, st?.exam]);   // 記下這週血量減半，之後回頭算松果才一致
  useEffect(() => { if (uid && st.cloud === false && !st.active && !pop) setPop('keep'); }, [uid]);
  // 開一張卡片就多一筆瀏覽紀錄，所以手機的返回鍵會先收卡片，不會直接離開
  const go = (t, id) => {
    const next = PAGES[t] ? t : '';
    if (!next && history.state?.card) return history.back();
    if (next && !hash()) history.pushState({ card: 1 }, '', '#' + next); else history.replaceState(history.state, '', next ? '#' + next : location.pathname + location.search);
    setAim(id || ''); setTab(next); setTimeout(() => { const el = id && document.getElementById(id); if (el?.tagName === 'DETAILS') el.open = true; el ? el.scrollIntoView() : document.getElementById('page')?.scrollTo(0, 0); }, 30);
  };
  const dogs = useRef(), p = useMemo(() => st && C.progress(st), [st]), rw = useMemo(() => st && rewards(st), [st]), list = useMemo(() => st && C.town(st), [st]);
  const g = useMemo(() => st && { ...C.body(st, p), cheek: Math.min(1, C.intake(st.food[C.ymd()]?.items || []).p / (C.proteinGoal(st) || 1e9)) }, [st]);
  // 剛達成狗的隱藏成就：等地圖的通知過了再說
  useEffect(() => { const was = dogs.current, got = was && rw?.dogs.find(id => !was.includes(id)); dogs.current = rw?.dogs; if (got) soon(() => play('mate', { id: got }, () => say(`${DOGS[got].name}來找你了，到「商店」就能換牠陪你`)), 1500); }, [rw]);
  // 每日登入：打開就先記下今天（和幾點），獎勵不會漏；回到地圖、沒有在播動畫的時候才拿出來看，每台裝置一天一次
  const [today, setToday] = useState(C.ymd()); useEffect(() => { const f = () => document.hidden || setToday(C.ymd()), t = setInterval(f, 6e4); document.addEventListener('visibilitychange', f); return () => { clearInterval(t); document.removeEventListener('visibilitychange', f); }; }, []);
  useEffect(() => { if (st && !st.login[today]) up(s => { s.login[today] = new Date().getHours() + 1; }); }, [!!st, today]);
  useEffect(() => { if (!st || tab || reel || pop || done || guest || st.active || flag('gym-daily') === today) return; const t = setTimeout(() => { flag('gym-daily', today); setPop('today'); }, 900); return () => clearTimeout(t); }, [!!st, today, tab, !!reel, pop, !!done, !!guest, !!st?.active]);
  // 升級、拿到稱號。一次跳超過三級是換手機、匯入備份，不演
  const lv = useRef(), named = useRef(); useEffect(() => { const was = lv.current; lv.current = p?.level; if (was && p.level > was && p.level < was + 4) soon(() => play('level', { from: was, to: p.level }), 1200); }, [p?.level]);
  useEffect(() => { const now = rw?.titles.filter(t => t.got && (t.m == null || t.rank > 5)).map(t => t.id), was = named.current, got = was && now?.filter(id => !was.includes(id)); named.current = now; if (got?.length === 1) { const t = titleOf(got[0]); soon(() => (t.rank > 5 ? play((t.id[1] === 's' ? 'gem' : 'bud') + (t.rank - 3 + (t.rank > 6)), { id: t.id, gems: t.gem }) : play('title', { id: t.id })), 1600); } }, [rw]);   // 收齊一個月的，演專屬的進場
  // 滿分週、練滿幾天、連續登入、走完一個區域……什麼時候演哪一段，都寫在 cues.js
  const before = useRef(); useEffect(() => { const was = before.current, now = before.current = rw && snap(st, rw); if (was && now) for (const [kind, data, ms] of cues(was, now)) soon(() => play(kind, data), ms); }, [rw]);
  // 隔兩個星期以上才回來，每台裝置一次。有跟帳號同步的，等對過別台的紀錄再說，才不會手機天天在用、電腦卻說好久不見
  const known = !!st && (st.cloud !== true || !!cloud.at); useEffect(() => { if (!known || flag('gym-again') === today) return; flag('gym-again', today); const n = away(cur.current); if (n > 13) soon(() => play('again', { n }), 200); }, [known, today]);
  // 小鎮有變，過 8 秒存一份給朋友參觀；跟上次存的一樣就不存
  useEffect(() => { if (!soc.mine || !rw) return; const t = setTimeout(() => { const z = pack(st, rw), k = `${uid} ${[...z].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, z.length)}`; if (localStorage['gym-town'] !== k) S.putTown(z).then(() => { localStorage['gym-town'] = k; }).catch(e => console.warn('小鎮沒存上去', e.code)); }, 8e3); return () => clearTimeout(t); }, [!!soc.mine, st]);
  // 打倒一隻：不管是練的、吃的還是走的，當場說一聲
  const foe = useMemo(() => st && C.boss(st, thisWeek), [st, thisWeek]), fell = useRef(), boxes = useMemo(() => (st ? chests(st).filter(c => !c.got).length : 0), [st]);
  useEffect(() => { const was = fell.current; fell.current = foe?.won; if (was == null || !(foe?.won > was)) return; const dead = foe.list[foe.won - 1]; setTimeout(() => play('win', { id: dead.id }, () => say(`打倒${dead.name}了！掉了一個寶箱${foe.left ? `，接下來是${foe.name}` : ''}`)), 500); }, [foe?.won]);
  // 新的魔王第一次見面：打開魔王頁的時候登場。這週的、隊伍的、世界的一隻接一隻，每台裝置每隻一次
  const group = soc.team?.uids.length > 1;
  useEffect(() => {
    if (tab !== 'boss' || !foe) return; const wk = C.ymd(thisWeek), list = [foe.left && [foe.id], group && [C.teamBoss(soc.team.who, wk).id], soc.mine && [C.worldBoss(wk).id, 1]].filter(Boolean);
    const next = all => { try { const seen = (localStorage['gym-foe'] || '').split(',').filter(k => k.startsWith(wk)), left = list.filter(([id]) => !seen.includes(wk + id)), [x] = left; if (!x) return; localStorage['gym-foe'] = [...seen, ...(all ? left : [x]).map(([id]) => wk + id)].join(); if (!all) play('foe', { id: x[0], world: !!x[1], more: left.length > 1 }, next); } catch { /* 無痕模式記不住，就不演 */ } }, t = setTimeout(() => next(), 450); return () => clearTimeout(t);
  }, [tab, foe?.id, group, !!soc.mine]);
  const giants = useRef(); useEffect(() => { const now = st && Object.keys(st.wins), was = giants.current; giants.current = now; const wk = was && now?.find(w => !was.includes(w)); if (wk && now.length === was.length + 1) soon(() => play('win', { id: C.teamBoss({}, wk).id }), 900); }, [st?.wins]);   // 隊伍打贏的那一刻
  // 世界魔王：我這週打了幾下有變、或打開魔王頁，就跟資料庫對一次。跟大家打贏幾階段記在 st.world，寶箱照它發
  const [globe, setGlobe] = useState(null), wks = useMemo(() => [0, 1, 2].map(i => C.ymd(C.monday(thisWeek - i * 7 * C.DAY + C.DAY / 2))), [thisWeek]), pts = useMemo(() => (st ? [0, 1].map(i => (wks[i] >= C.ymd(C.CHAIN) ? C.swing(st, +new Date(wks[i] + 'T00:00')) : 0)) : [0, 0]), [st, thisWeek]);
  useEffect(() => { if (!soc.mine) return; const t = setTimeout(() => S.world(wks, pts).then(w => { setGlobe(w); const won = [0, 1].map(i => [wks[i], pts[i] >= C.LEAST ? C.worldBoss(wks[i], w[wks[i]], w[wks[i + 1]]).lv : 0, pts[i]]).filter(([wk, lv, n]) => n && (st.world[wk] ?? -1) < lv); if (!won.length) return; up(s => { for (const [wk, lv] of won) s.world[wk] = Math.max(s.world[wk] || 0, lv); }); if (won.some(([, lv]) => lv)) say('世界魔王有進展，多了星光箱'); }).catch(e => { console.warn('世界魔王沒對上', e.code || e); setGlobe({ bad: 1 }); }), tab === 'boss' ? 300 : 5e3); return () => clearTimeout(t); }, [!!soc.mine, pts.join(), tab === 'boss']);
  // 訓練時保持螢幕亮著，休息倒數才會響
  useEffect(() => { if (!st?.active || st.active.past) return; let lock; const on = () => document.hidden || navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {}); on(); document.addEventListener('visibilitychange', on); return () => { document.removeEventListener('visibilitychange', on); lock?.release(); }; }, [!!st?.active]);
  const toast = html`<div role="status">${msg && html`<div class="toast" key=${msg} popover="manual" ref=${el => { try { el?.showPopover(); } catch { /* 舊瀏覽器沒有，或已經開著 */ } }}>${msg}</div>`}</div>`;
  const look = st && looks(st, g), film = reel && html`<${Lazy} key=${reel.no} from=${() => import('./intro.js')} kind=${reel.kind} data=${reel.kind === 'intro' ? {} : cast(reel.kind, reel.data || {}, { st, rw, p, look, foe })} g=${g} more=${waiting > 0 || !!reel.data?.more} onClose=${over} />`;
  if (!st) return html`<${Hello} say=${say} onStart=${v => { const s = { ...C.fresh(), ...v }; up(() => s); }} />${film}${toast}`;

  const tell = text => { setTold(text); setPop('tell'); }, pen = (x = {}) => { setInk(x); setPop('pad'); }, opts = planOpts(st, crowd, soc);
  const ncu = st.gyms[st.gym].crowd, now = tab || page, View = PAGES[now]?.[1], lift = st.active && tab === 'train' && st.active.cur, add = () => (lift ? hit.current?.() : st.active ? go('train') : pen());
  const word = !ncu ? st.gyms[st.gym].name : !crowd.open ? (crowd.day?.type === '閉館' ? '今天閉館' : '休息中') : crowd.n == null ? (crowd.fail ? '讀不到' : '讀取中') : `${crowd.n} 人`;
  const pals = [...soc.pals].sort((a, b) => b.on - a.on || (b.seen || 0) - (a.seen || 0)), visitPal = async f => { say(`走去${f.name}的小鎮`); try { const d = unpack(await S.seeTown(f.uid)); if (!d) return say(`${f.name}的小鎮還沒存上來，等他更新 App 再打開一次就看得到`); setPal(''); setChatTo(''); go(''); setGuest({ f, d }); } catch (e) { console.warn(e); say(e.code === 'permission-denied' ? '還不能參觀：Firebase 的安全規則要更新一次' : '現在去不了，等一下再試'); } };
  const data = { ...townOf(st, rw), list, visit, crew: rw.crew.crew.map(c => c.id).reverse(), n: ncu ? crowd.n || 0 : 0, word, ...look, look: JSON.stringify([st.wear, st.title]), boss: foe, pals: pals.map(palLook) }, tip = tipOf(st, crowd), next = C.plan(st, C.nextIndex(st), opts), friend = soc.pals.find(f => f.uid === pal), talkTo = soc.pals.find(f => f.uid === chatTo), news = f => { const q = soc.pairs.find(x => x.id === f.pair); return q ? C.unread(st, q, uid) : 0; }, fresh = soc.pals.reduce((a, f) => a + news(f), 0), mark = look.me;
  const sets = (C.days(st).find(([k]) => k === C.ymd())?.[1] || []).flatMap(s => s.sets), left = remain(st), fair = onNow(), tix = tickets(st, fair || pine()).spare, star = starNow(), glow = star ? tickets(st, star).spare : 0, pods = tokens(st).spare, round = nowOn(st), gift = ['onyx', 'petal'].reduce((a, s) => a + tries(st, nowPool(s).key).spare, 0), d = new Date(), daily = st.active || tip ? '' : paper(st, rw, { boss: data.boss, name: look.me.name })[0].title;
  const tuck = () => { setFold(!fold); try { localStorage['gym-fold'] = fold ? '0' : '1'; } catch { /* 無痕模式：這次有效 */ } }, tabs = [['moves', 'play', '動作'], ['learn', 'bulb', '觀念'], ['walk', 'walk', '散步', rw.crew.ripe.length], ['boss', 'boss', '魔王', boxes], ['shop', 'shirt', '商店'], ['feats', 'cup', '成就'], ['dex', 'book', '圖鑑'], ['recap', 'follow', '回顧']], dots = tabs.reduce((a, t) => a + (t[3] || 0), 0);
  if (guest) return html`<${Visit} key=${guest.f.uid} guest=${guest} look=${look} mark=${mark} st=${st} up=${up} soc=${soc} say=${say} pair=${palPair(guest.f)} onChat=${() => { setGuest(null); setChatTo(guest.f.uid); }} onClose=${() => setGuest(null)} />${toast}`;
  return html`<${Town} st=${st} up=${up} say=${say} data=${data} go=${go} pen=${pen} onAdd=${add} film=${play} onPal=${setPal} onSign=${() => play('intro')} onStar=${() => { setFit({ ...fit, box: 'star' }); go('event'); }} away=${(!!tab && !big) || !!pop || !!done || !!reel} side=${tab && big ? 484 : 0} />
    <div class=${`hud ${fold ? 'fold' : ''}`} inert=${!!tab && !big}><div class="left"><button class="me" onClick=${() => go('today', 'me')} aria-label=${`${look.me.name}，等級 ${p.level}${titleOf(st.title) ? `，稱號${titleOf(st.title).name}` : ''}`}><span class="ava" style=${`--p:${p.bar}`}><${Face} d=${mark} size=${52} /><i class="num">${p.level}</i></span><span class="id"><b>${look.me.name}</b>${titleOf(st.title) ? html`<${Plate} t=${titleOf(st.title)} />` : html`<small class="num">Lv.${p.level}　再 ${Math.max(1, Math.round((1 - p.bar) * 100))}% 升級</small>`}</span></button>
        <div class="row"><button class="purse" onClick=${() => go('shop')} aria-label=${`${rw.coin} 金幣，${rw.gem} 顆鑽石，去商店`}><${Money} rw=${rw} /></button><button class="round" aria-label="設定" onClick=${() => go('more')}><${Icon} n="gear" size=${22} /></button></div>
        <div class="strip"><button class="ticket duet" onClick=${() => { setFit({ ...fit, box: 'duet' }); go('event'); }} aria-label=${`石破花開，免費抽 ${gift} 次`}><${Icon} n="duet" size=${22} /><span><b>石破花開</b><small>${d.getMonth() + 1} 月　${leftText(nowPool('onyx'))}</small></span>${gift > 0 && html`<i class="num">${gift}</i>`}</button><button class="ticket luxe" onClick=${() => { setFit({ ...fit, box: 'luxe' }); go('event'); }}><${Icon} n="luxe" size=${22} /><span><b>月奢華松果箱</b><small>${d.getMonth() + 1} 月　${luxeNow().name}</small></span></button><button class=${`ticket ${fair?.id || 'pine'}`} style=${fair ? `--t1:color-mix(in srgb, ${fair.bg[2]}, ${fair.ink} 30%);--t2:${fair.ink}` : ''} onClick=${() => { setFit({ ...fit, box: '' }); go('event'); }} aria-label=${`${fair?.name || '每月松果箱'}，${tix} 張免費籤`}><${Icon} n="ticket" size=${22} /><span><b>${fair?.name || '每月松果箱'}</b><small>${fair ? leftText(fair) : '每張都有獎'}</small></span>${tix > 0 && html`<i class="num">${tix}</i>`}</button>${star && html`<button class="ticket star" onClick=${() => { setFit({ ...fit, box: 'star' }); go('event'); }} aria-label=${`${star.name}，${glow} 張免費籤`}><${Icon} n="spark" size=${22} /><span><b>${star.name}</b><small>${leftText(star)}</small></span>${glow > 0 && html`<i class="num">${glow}</i>`}</button>`}<button class=${`ticket ${round.m}`} onClick=${() => { setFit({ ...fit, box: round.m }); go('event'); }} aria-label=${`${BOX[round.m].name}第 ${round.n} 輪，${pods} 個代幣`}><${Icon} n=${{ alumn: 'cap', radio: 'radio' }[round.m] || 'pod'} size=${22} /><span><b>${BOX[round.m].name}</b><small>第 ${round.n} 輪　${round.name}</small></span>${pods > 0 && html`<i class="num">${pods}</i>`}</button></div>${FIREBASE && html`<${Mates} pals=${pals} onPal=${setPal} go=${go} news=${news} />`}</div>
      <button class="led" onClick=${() => go('crowd')}><small>${ncu ? '重訓室現在' : '今天在'}</small><b class="num">${word}</b>${crowd.word && ncu ? html`<small>${crowd.word}</small>` : ''}</button>
      <div class="side"><button class="menu" aria-expanded=${!fold} onClick=${tuck}><${Icon} n=${fold ? 'grid' : 'up'} />${fold ? '全部' : '收起'}${fold && dots > 0 && html`<i class="num">${dots}</i>`}</button><button class="iron" onClick=${() => go('coach')}><${Face} d=${{ ...look.ai, bg: '' }} size=${36} />問${look.ai.name}</button>${!fold && tabs.map(([k, n, t, dot]) => html`<button key=${k} onClick=${() => (k === 'recap' ? go('feats', k) : go(k))}><${Icon} n=${n} />${t}${dot > 0 && html`<i class="num">${dot}</i>`}</button>`)}</div></div>
    <${Slip} fold=${fold} off=${!!tab && !big} open=${pulled => { setRise(pulled); go(st.active ? 'train' : 'today'); if (pulled) setTimeout(() => setRise(false), 900); }}><span class="row between"><b>${d.getMonth() + 1}/${d.getDate()} 週${'日一二三四五六'[d.getDay()]}</b><span class="num">${sets.length ? `${sets.length} 組` : '還沒練'}</span></span>${left.protein && (fold ? html`<span class="num">${left.kcal && `${left.kcal.left < 0 ? '熱量超過' : '還可以吃'} ${Math.abs(left.kcal.left).toLocaleString()} 大卡，`}${left.protein.left > 0 ? `蛋白質還差 ${left.protein.left} g` : '蛋白質吃夠了'}</span>` : html`<${Budget} left=${left} />`)}
      <span class="soft">${st.active ? '訓練進行中，點這裡回去' : !list.length ? '按右下角的 ＋ 記第一組，鎮上就會蓋第一棟房子' : sets.length ? C.brief(sets) : tip || `日報：${daily}`}</span><//>
    <section class=${`card ${tab ? 'on' : ''} ${rise ? 'unroll' : ''}`} inert=${!tab} aria-label=${PAGES[now]?.[0]}>${View && html`<header class=${`cap ${TALL.includes(now) && !(now === 'event' && BOX[fit.box] && fit.box !== 'radio') ? `tall ${now}` : ''}`} onPointerDown=${e => pull(e, () => go(''))}>${now === 'crowd' ? html`<${Inside} n=${data.n} word=${word} note=${ncu ? crowd.word : ''} open=${!ncu || crowd.open} me=${look.me} pet=${look.pet} />` : now === 'shop' ? html`<${ShopCap} st=${st} up=${up} say=${say} g=${g} rw=${rw} fit=${fit} setFit=${setFit} />` : now === 'coach' ? html`<${CoachCap} d=${look.ai} talk=${talk} />` : now === 'boss' ? html`<${BossCap} st=${st} look=${look} rw=${rw} />` : now === 'event' ? html`<${EventCap} st=${st} g=${g} box=${fit.box} />` : now === 'walk' ? html`<${WalkCap} st=${st} look=${look} rw=${rw} />` : now === 'dex' ? html`<${DexCap} st=${st} look=${look} rw=${rw} />` : html`<${Cap} key=${now} spot=${now === 'mine' ? 'train' : now} d=${{ ...look, pals: data.pals }} deps=${[JSON.stringify([st.wear, g]), data.pals.length]} />`}<h1>${now === 'coach' ? look.ai.name : now === 'event' && fit.box === 'star' ? '星座賞' : now === 'event' && fit.box === 'luxe' ? '月奢華' : now === 'event' && BOX[fit.box] ? BOX[fit.box].name : PAGES[now][0]}</h1><button aria-label="收起來，回到地圖" onClick=${() => go('')}><${Icon} n="down" size=${22} /></button></header>
      <main id="page" key=${now}><${View} st=${st} up=${up} crowd=${crowd} soc=${soc} globe=${globe} wks=${wks} p=${p} g=${g} look=${look} rw=${rw} go=${go} say=${say} film=${play} cast=${(k, x = {}) => cast(k, x, { st, rw, p, look, foe })} setDone=${d => { const w = C.topPr(st, d.s); w ? play('best', { win: w }, () => setDone(d)) : setDone(d); }} open=${['coach', 'learn', 'moves'].includes(now) ? setDemo : setPop} hit=${hit} fit=${fit} setFit=${setFit} log=${log} setLog=${setLog} talk=${talk} tip=${tip} plan=${next} opts=${opts} cloud=${cloud} onPal=${setPal} onChat=${setChatTo} onVisitPal=${visitPal} news=${news} wish=${wish} setWish=${setWish} tell=${tell} setPop=${setPop} pen=${pen} lead=${setTour} aim=${aim} onVisit=${id => { if (!big) go(''); setVisit({ id }); }} /></main>`}</section>
    <nav class="pill" aria-label="主選單">${TABS.map(k => html`<button aria-current=${tab === k || (k === 'log' && tab === 'stats') ? 'page' : null} onClick=${() => go(tab === k ? '' : k)}><${Icon} n=${k} size=${23} />${PAGES[k][0]}${(k === 'train' && st.active && html`<i title="訓練中"></i>`) || (k === 'friends' && (fresh > 0 || soc.pairs.some(q => q.state === 'ask' && q.by !== soc.user?.uid)) && html`<i title=${fresh ? '有新訊息' : '有好友邀請'}></i>`)}</button>`)}</nav>
    <button class="add" aria-label=${lift ? '完成這一組' : st.active ? '回到訓練' : '記一組'} onClick=${add}><${Icon} n=${lift ? 'ok' : st.active ? 'train' : 'pen'} size=${30} /></button>
    ${pop === 'pad' && html`<${Pad} st=${st} up=${up} say=${say} crowd=${crowd} init=${ink} onMeal=${() => { setPop(''); go('body'); }} onTell=${() => tell('')} onMore=${f => setMore(() => f)} onClose=${() => setPop('')} />`}${more && html`<${Picker} st=${st} up=${up} onPick=${id => { more(id); setMore(null); }} onClose=${() => setMore(null)} />`}
    ${['daily', 'today'].includes(pop) && html`<${Daily} st=${st} g=${g} look=${look.me} fresh=${pop === 'today'} onClose=${() => setPop('')} />`}
    ${need && html`<${Short} need=${need} st=${st} up=${up} say=${say} rw=${rw} go=${go} onClose=${() => setNeed(null)} />`}
    ${pop === 'keep' && html`<${Ask} st=${st} up=${up} cloud=${cloud} onClose=${() => setPop('')} />`}${cloud.other && uid && html`<${Sheet} title="這台是另一個帳號的紀錄" onClose=${() => S.logout().catch(soc.fail)}><p>兩個人的紀錄不能混在一起。要換人用，這台原本的紀錄會清掉，再用你的帳號登入；原本那個人的紀錄在他自己的帳號裡。</p><button class="btn big" onClick=${() => confirm('清掉這台原本的紀錄？') && S.logout().then(forget).catch(soc.fail)}>換我用，清掉這台</button><button class="link" onClick=${() => S.logout().catch(soc.fail)}>登出，留著這台的紀錄</button><//>`}
    ${pop === 'tell' && html`<${Tell} st=${st} up=${up} soc=${soc} say=${say} crowd=${crowd} text=${told} onClose=${() => setPop('')} />`}${pop === 'machine' && html`<${Machine} st=${st} up=${up} soc=${soc} say=${say} go=${go} open=${setDemo} onClose=${() => setPop('')} />`}
    ${film}${friend && !talkTo && html`<${Pal} f=${friend} soc=${soc} news=${news(friend)} onChat=${() => { setPal(''); setChatTo(friend.uid); }} onVisit=${() => visitPal(friend)} onClose=${() => setPal('')} />`}${talkTo && html`<${Lazy} key=${chatTo} from=${() => import('./chat.js')} f=${{ ...talkTo, look: palLook(talkTo) }} st=${st} up=${up} soc=${soc} say=${say} look=${mark} crowd=${crowd} onVisit=${() => visitPal(talkTo)} onClose=${() => setChatTo('')} />`}${demo && html`<${Demo} id=${demo} g=${g} onClose=${() => setDemo('')} />`}
    ${done && html`<${Done} d=${done} look=${look} st=${st} up=${up} say=${say} pen=${pen} onClose=${() => { setDone(null); go(''); }} />`}
    ${tour && html`<${Tour} key=${tour} id=${tour} go=${go} d=${look.ai} onVisit=${id => setVisit({ id })} onEnd=${() => setTour('')} />`}${toast}`;
}
document.documentElement.style.setProperty('--load', 1);
render(html`<${App} />`, document.getElementById('app'));
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
