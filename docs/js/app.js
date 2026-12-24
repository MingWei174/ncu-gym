import { html, render, useEffect, useMemo, useRef, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { FIREBASE } from './config.js';
import { addCustom, EQUIP, EX, HALL, LIST, MIX, MUSCLES, PERIODS, SPLIT } from './data.js';
import { demoOf, drawDemo, repSec, SIZE } from './demo.js';
import { Face, Stage, still } from './doll.js';
import { Food } from './food.js';
import { Demo, Follow, Guide } from './guide.js';
import { Learn, Tip } from './learn.js';
import { Dex, House, Inside, nameOf, Scene, Town } from './map.js';
import { Pad } from './pad.js';
import { Charts, Coach, CoachCap, Feats, Money, Shop, ShopCap } from './pages.js';
import { AI, Machine, Snap, Tell } from './quick.js';
import { Report } from './report.js';
import { gained, MARKS, oldGear, rewards, WAGE } from './rewards.js';
import * as S from './social.js';
import { hurt, warn } from './coach.js';
import { BOSS, BOSSES, drawBoss } from './sprite.js';
import { OF, TIP, today as tipToday } from './tips.js';
import * as T from './town.js';
import { Art, Barbell, beep, Coin, CrowdChart, DEAF, Gem, Icon, listen, Sheet, Step, Trend, unlock, vibrate, Voice } from './ui.js';

// ---------- 存檔：放在這支手機的 localStorage；打開雲端備份才會上傳 ----------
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
  useEffect(() => { if (!s.team) return; const wk = C.ymd(C.monday(Date.now())), won = [wk, C.lastWeek(wk)].filter(w => C.teamBoss(s.team.who, w).win && !now.current.wins[w]); if (won.length) { up(x => { for (const w of won) x.wins[w] = 1; }); say(`隊伍打贏魔王，金幣 +${won.length * WAGE.team}`); } }, [s.team]);
  return { ...s, queues: C.queues(s.reports), sync, act, fail, report };
}

// ---------- 雲端備份：先合併再上傳，兩台裝置才不會互相蓋掉 ----------
const BASE = 'gym-base', clean = text => C.portable(C.readBackup(text));   // BASE：上次同步時的樣子，用來判斷是誰改的
const keep = (uid, n, text) => { try { localStorage.setItem(BASE, JSON.stringify({ uid, n, text })); } catch { localStorage.removeItem(BASE); } };
const blank = s => !s.sessions.length && !s.inbody.length && !Object.keys(s.food).length;
function useCloud(st, up, uid) {
  const [s, set] = useState({ at: 0, err: '' }), now = useRef(), job = useRef(null), seen = useRef(false), last = useRef(0); now.current = st;
  const run = async () => {
    if (!now.current.cloud) return;
    let base = null; try { base = JSON.parse(localStorage.getItem(BASE)); } catch { /* 當作第一次 */ } if (base?.uid !== uid) base = null;
    for (let k = 0; k < 3; k++) {
      if (!seen.current) {   // 每次打開先看雲端有沒有別台寫的
        const far = await S.pull(); seen.current = true;
        if (!far && base) { localStorage.removeItem(BASE); up(x => { x.cloud = false; }); throw Object.assign(new Error('gone'), { say: '另一台裝置把雲端備份關掉了，所以這台也停了。這台的紀錄都還在。' }); }
        if (far) { const b = clean(far.text); addCustom(b.custom); up(x => { const a = clean(JSON.stringify(x)); return (now.current = C.land(x, !base && blank(a) ? b : C.merge3(base ? clean(base.text) : C.portable(C.fresh()), a, b))); }); base = { uid, n: far.n, text: C.canon(b) }; keep(uid, far.n, base.text); }
      }
      const text = C.canon(clean(JSON.stringify(now.current))); if (base?.text === text) return;
      try { const n = Date.now(); await S.push(text, n, base?.n || 0); return keep(uid, n, text); } catch (e) { if (e.code !== 'permission-denied' || k > 1) throw e; seen.current = false; }   // 別台剛好也寫了：重新合併
    }
  };
  const sync = () => (job.current ||= run().then(() => { last.current = Date.now(); set({ at: last.current, err: '' }); }, e => { console.warn(e); set(x => ({ ...x, err: e.say || (e.code === 'permission-denied' ? '沒有權限：安全規則可能還沒更新' : navigator.onLine ? '備份失敗，等一下會再試' : '現在沒有網路，連上之後會再試') })); }).finally(() => { job.current = null; }));
  const on = !!(uid && st?.cloud);
  useEffect(() => { if (!on) { seen.current = false; return; } const t = setTimeout(sync, seen.current ? 15e3 : 800), hide = () => { if (!document.hidden) { if (Date.now() - last.current < 3e5) return; seen.current = false; } sync(); }; document.addEventListener('visibilitychange', hide);   // 離開前存一次；隔五分鐘以上再回來，先看別台有沒有寫過
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', hide); }; }, [on, st]);
  // 先等正在傳的那次結束，刪的時候也不讓新的開始，才不會刪完又冒出一份
  const stop = async () => { await job.current; try { await (job.current = S.wipe()); } finally { job.current = null; } localStorage.removeItem(BASE); set({ at: 0, err: '' }); };
  return { ...s, on, sync, stop };
}
// 換手機：第一次打開就登入，把雲端那份載回來
async function restore() { const { user } = await S.login(), far = await S.pull(); if (!far) return null; const s = C.readBackup(far.text); addCustom(s.custom); keep(user.uid, far.n, C.canon(C.portable(s))); return { ...s, online: true, cloud: true }; }

const useTick = (ms, on = true) => { const [, f] = useState(0); useEffect(() => { if (!on) return; const t = setInterval(() => f(x => x + 1), ms); return () => clearInterval(t); }, [ms, on]); };
const mmss = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const setText = x => { const l = EX[x.ex]?.load; return l === 'min' ? `${x.reps} 分鐘` : l === 'sec' ? `${x.reps} 秒` : l === 'bw' && !x.kg ? `${x.reps} 下` : `${l === 'as' ? '輔助 ' : l === 'bw' ? '+' : ''}${x.kg} kg × ${x.reps}`; };
const UNIT = { kg: '公斤', db: '公斤（單支）', bw: '額外負重', as: '輔助公斤' };

// iPhone 的主畫面版和 Safari 各存各的資料，所以要在開始之前就提醒
const SAFARI = navigator.standalone === false, INSTALLED = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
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
function Today({ st, up, crowd, soc, say, p, look, rw, go, open }) {
  const wk = C.monday(Date.now()), b = C.boss(st, wk), qs = C.quests(st, wk), tip = tipOf(st, crowd);
  const plan = C.plan(st, C.nextIndex(st), planOpts(st, crowd, soc)), today = st.sessions.some(s => C.ymd(s.start) === C.ymd());
  return html`
    ${!st.safe && (st.sessions.length > 0 || st.inbody.length > 0) && matchMedia('(pointer: coarse)').matches && !INSTALLED && html`<section><div class="note">${SAFARI ? '你現在用的是 Safari 版，太久沒開紀錄可能會被清掉。先到「設定」匯出備份，把這頁加到主畫面，再從主畫面版匯入。' : '用瀏覽器選單的「安裝應用程式」加到主畫面，紀錄比較不會被清掉。'}<button class="link" onClick=${() => up(s => { s.safe = true; })}>知道了</button><${Install} bare /></div></section>`}
    <section><${Exam} st=${st} up=${up} type=${crowd.day?.type} />${tip && html`<p>${tip}</p>`}
      ${st.active ? html`<button class="btn big go" onClick=${() => go('train')}>回到訓練中</button>` : html`<button class="btn big" onClick=${() => go('train')}>${today ? '今天練過了，再看課表' : `今天練${plan.name}`}</button><p class="soft">${plan.items.length} 個動作，約 ${plan.mins} 分鐘。</p>`}
      <div class="tiles"><${Tile} label="看動作示範" w=${SIZE.w} h=${SIZE.h} draw=${(x, w, h, t) => drawDemo(x, 'squat', t, look.me.g)} onClick=${() => open('lib')} /><${Tile} label="跟著果果做" w=${SIZE.w} h=${SIZE.h} draw=${(x, w, h, t) => drawDemo(x, 'jack', t, look.me.g)} onClick=${() => go('train', 'follow')} />
        <${Tile} label="記一餐" w=${SIZE.w} h=${SIZE.h} draw=${(x, w, h, t) => { x.fillStyle = '#FFE9C7'; x.fillRect(0, 0, w, h); T.put(x, still({ ...look.me, wear: { ...look.me.wear, hand: 'drumstick.0' } }, { h: 150, t }), w / 2 - 6, h - 6); }} onClick=${() => go('body')} /></div>
    </section>
    <section id="me"><div class="hero"><${Stage} dolls=${[look.me]} w=${200} h=${200} label=${`${look.me.name}的樣子`} />
        <div><h2>${look.me.name}</h2><p class="lvl">Lv.${p.level}</p><p>戰力 <b class="num">${p.power}</b></p><${Barbell} v=${p.bar} label=${`離下一級 ${Math.round(p.bar * 100)}%`} /><div class="row wrap" style="margin-top:12px"><button class="btn alt" onClick=${() => go('shop')}>換裝</button><button class="btn alt" onClick=${() => go('feats')}>成就</button></div></div></div>
      <div class="lv">${Object.keys(MUSCLES).map(m => html`<span>${MUSCLES[m]}</span><div class="meter"><i style=${`width:${C.levelBar(p.xp[m]) * 100}%;background:${HALL[m][1]}`}></i></div><span class="num">Lv.${C.level(p.xp[m])}</span>`)}</div>
      <p class="soft">練哪裡，角色就長哪裡。${p.smm ? '' : html`起始體格要看 InBody，<button class="link" onClick=${() => go('body')}>現在登錄</button>。`}</p></section>
    <section id="boss"><h2>本週魔王</h2><${Fight} b=${b} /></section>
    <section><div class="row between"><h2>本週任務</h2><${Money} rw=${rw} /></div>
      <div>${qs.map(q => html`<div class=${`quest ${q.done ? 'done' : ''}`}><${Icon} n="ok" /><span>${q.text}</span><span class="num soft">${Math.min(q.now, q.goal)}/${q.goal}</span></div>`)}</div>
      ${rw.run > 0 && html`<p>連續練了 <b class="num">${rw.run}</b> 週${rw.leave ? `，有 ${rw.leave} 張請假卡` : ''}。</p>`}<p class="soft">完成一項 ${WAGE.quest} 金幣，打贏魔王 ${WAGE.boss} 金幣，自動入帳。每連續 4 週送一張請假卡，哪週沒空就自動用掉，不會從頭算。</p></section>
    <section><h2>今天的觀念</h2><${Tip} t=${tipToday()} /><button class="link" onClick=${() => go('learn')}>看全部觀念</button></section>
    ${st.sessions.length > 0 && html`<${Report} st=${st} say=${say} look=${look} setText=${setText} />`}
    <section><button class="link" onClick=${() => go('more')}>設定、備份、健身房</button></section>`;
}
function Fight({ b, hit, note, unit = '' }) {
  const dead = !b.left;
  return html`<div class=${`fight ${hit ? 'hit' : ''}`} key=${hit?.t}>
    <${Art} w=${BOSS.w} h=${BOSS.h} deps=${[b.kind, dead, hit?.t]} label=${BOSSES[b.kind]} draw=${(ctx, w, h, t) => { drawBoss(ctx, 0, 0, b.kind, dead ? 0 : t, dead); }} />
    <div><div class="row between wrap" style="gap:0 10px"><span class="px" style="font-size:22px">${dead ? `打贏${BOSSES[b.kind]}了` : BOSSES[b.kind]}</span><span class="num soft">${b.left.toLocaleString()} / ${b.hp.toLocaleString()}${unit}</span></div>
      <div class="meter hp" style="margin:6px 0"><i style=${`width:${b.left / b.hp * 100}%`}></i></div>
      <small>${note || (b.first ? '重量 × 次數就是傷害。下週起，血量會是你最近平均的 1.05 倍。' : '血量是你最近幾週平均訓練量的 1.05 倍，打贏就代表有進步。')}</small></div>
    ${hit && html`<span class="pop">-${hit.n.toLocaleString()}</span>`}</div>`;
}

// ---------- 訓練 ----------
const newTpl = (name, items) => ({ id: 't' + Date.now().toString(36), name, items });
// 一次訓練 → 樣板：同一個動作做幾組就記幾組
const fromLog = s => { const by = {}; for (const x of s.sets) by[x.ex] = (by[x.ex] || 0) + 1; return Object.entries(by).map(([ex, sets]) => ({ ex, sets })); };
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

function Plans({ st, up, crowd, soc, say, go, g, follow, wish, setWish, tell, setPop }) {
  const [demo, setDemo] = useState(''), [tpl, setTpl] = useState(null);
  const n = SPLIT[st.days].length, [i, setI] = useState(() => C.nextIndex(st) % n), [mix, setMix] = useState(''), [busy, setBusy] = useState(null), [past, setPast] = useState(''), [open, setOpen] = useState(null);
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
    up(s => { s.active = { start: old ? +new Date(past + 'T12:00') : Date.now(), past: !!old, gym: s.gym, plan, name, items, sets: [], cur: items[0]?.ex || null, crowd: !old && gym.crowd ? crowd.n ?? null : null, quiet: !old && gym.crowd && crowd.quiet, rest: null }; });
    document.getElementById('page')?.scrollTo(0, 0);
  };
  return html`<section><h2>今天練什麼</h2>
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
    </section>
    <section><div class="row between"><h2>我的課表</h2><button class="btn alt" onClick=${() => setTpl(newTpl('', []))}>自己排一份</button></div>
      ${st.tpl.length ? html`<div>${st.tpl.map(t => { const items = C.fromTpl(st, t); return html`<div class="tpl"><b>${t.name}</b><button class="btn go" disabled=${!items.length} onClick=${() => start(items, t.name, null)}>開始</button><small>${items.map(x => EX[x.ex].name).join('、') || '動作都被刪掉了'}</small><div class="row"><button class="link" onClick=${() => setTpl(t)}>修改</button><button class="link" onClick=${() => confirm(`刪掉「${t.name}」？練過的紀錄會留著。`) && up(s => { s.tpl = s.tpl.filter(x => x.id !== t.id); })}>刪除</button></div></div>`; })}</div>` : html`<p class="soft">排好的課表存在這裡，下次一鍵開始。練完也可以把那次存成課表。</p>`}</section>
    ${follow}
    ${stuck.length > 0 && html`<section><h2>卡關提醒</h2>${stuck.slice(0, 3).map(id => { const u = C.unstick(st, id); return html`<p><b>${EX[id].name}</b>三週沒有進步。可以${[u.kg && `${EX[id].load === 'as' ? '把輔助加到' : '降到'} ${u.kg} kg 練一兩週再往上加`, u.swap && `先換成${u.swap.name}`].filter(Boolean).join('，或')}。</p>`; })}<p class="soft">${st.goal === 'cut' ? '減脂期能守住重量就很好了，不急著突破。' : ''}做到這個動作時，會有按鈕讓你直接套用。</p></section>`}
    ${lifts.length > 0 && html`<section><div class="row between"><h2>進步曲線</h2><select class="in" style="width:auto;max-width:60%" aria-label="選動作" value=${lift} onChange=${e => setLift(e.target.value)}>${lifts.map(id => html`<option value=${id}>${EX[id].name}</option>`)}</select></div>
      <${Trend} key=${lift} name=${{ sec: '最長秒數', min: '最長分鐘' }[EX[lift].load] || '推估最大重量'} unit=${{ sec: '秒', min: '分' }[EX[lift].load] || 'kg'} points=${C.history(st, lift)} /><p class="soft">用每次最好的一組換算成「只做一下能舉多重」，不同次數也能比較。</p></section>`}
    ${demo && html`<${Demo} id=${demo} g=${g} onClose=${() => setDemo('')} />`}${tpl && html`<${Editor} st=${st} up=${up} say=${say} tpl=${tpl} onClose=${() => setTpl(null)} />`}
    <section><h2>紀錄</h2>${st.sessions.length ? html`<div class="log">${[...st.sessions].sort((a, b) => b.start - a.start).slice(0, 30).map(s => html`<div>
        <button class="item" aria-expanded=${open === s.start} onClick=${() => setOpen(open === s.start ? null : s.start)}><b>${C.ymd(s.start).slice(5)} ${s.name}</b><span class="num">${s.sets.length} 組</span><small>${st.gyms[s.gym]?.name || ''}${s.end ? `，${Math.round((s.end - s.start) / 6e4)} 分鐘` : ''}，總量 ${C.week({ ...st, sessions: [s], active: null }, C.monday(s.start)).volume.toLocaleString()}${s.quiet ? '，離峰加成' : ''}</small></button>
        ${open === s.start && html`<${Log} sets=${s.sets} /><button class="link" onClick=${() => confirm('刪掉這次紀錄？經驗值也會一起扣掉，不能復原。') && (up(x => { x.sessions = x.sessions.filter(y => y.start !== s.start); }), say('已刪除'))}>刪除這次紀錄</button>`}</div>`)}</div>` : html`<p class="soft">還沒有紀錄。開始第一次訓練，每完成一組按一下就好，休息時間會自動記。</p>`}</section>`;
}
const Log = ({ sets }) => { const by = {}; sets.forEach(x => (by[x.ex] ||= []).push(x)); return html`<table>${Object.entries(by).map(([id, v]) => html`<tr><th scope="row">${EX[id]?.name || '已刪除的動作'}</th><td class="num">${v.map(x => setText(x) + (x.rest ? `（休 ${x.rest} 秒）` : '')).join('、')}</td></tr>`)}</table>`; };

function Session({ st, up, soc, say, p, g, follow, setDone, hit: big }) {
  const a = st.active, e = EX[a.cur], [hit, setHit] = useState(null), [sheet, setSheet] = useState(''), wk = C.monday(a.start);
  useTick(1000, !a.past);
  const mine = a.sets.filter(x => x.ex === a.cur), item = a.items.find(x => x.ex === a.cur), hint = useMemo(() => e && C.suggest(st, a.cur), [a.cur, a.start]);
  const stuck = useMemo(() => e && C.stalls({ ...st, active: null }).includes(a.cur) && C.unstick(st, a.cur), [a.cur, a.start, st.eased]), ease = () => up(s => { s.eased[a.cur] = Date.now(); });
  const mayReport = soc.user && st.gyms[a.gym].crowd && !a.past, queued = k => soc.queues.some(q => q.equip === k);
  const [kg, setKg] = useState(0), [reps, setReps] = useState(10);
  useEffect(() => { if (!hint) return; const l = mine.at(-1); setKg(l ? l.kg : hint.kg); setReps(l ? l.reps : hint.reps); }, [a.cur]);
  const used = (Date.now() - a.start) / 1000, limit = st.gyms[a.gym].limit, left = limit * 60 - used;
  useEffect(() => { if (!a.past && limit && left < 600 && left > 0 && !a.warned) { up(s => { s.active.warned = true; }); vibrate([300, 150, 300]); say('剩 10 分鐘，做最後一個動作'); } }, [left < 600]);

  const swap = id => { up(s => { const x = s.active, k = x.items.findIndex(i => i.ex === x.cur); if (!x.sets.some(y => y.ex === x.cur) && k >= 0) x.items[k] = { ...x.items[k], ex: id, ...C.target(s, id) }; else if (!x.items.some(i => i.ex === id)) x.items.splice(k + 1, 0, { ex: id, sets: 3, ...C.target(s, id) }); x.cur = id; }); setSheet(''); };
  const done = (w = kg, r = reps) => {
    if (!w && (e.load === 'kg' || e.load === 'db')) return say('先填重量');
    unlock();
    const now = Date.now(), prev = a.sets.at(-1), x = { ex: a.cur, kg: e.load === 'min' || e.load === 'sec' ? 0 : w, reps: r, rest: null, t: a.past ? null : now };
    // 實際休息 = 兩次按「完成」的間隔，扣掉做這組的時間（一下約 3.5 秒）
    if (prev && !a.past) { const gone = Math.round((now - prev.t) / 1000 - (e.load === 'min' ? r * 60 : e.load === 'sec' ? r : r * 3.5)); if (gone > 0 && gone < 900) x.rest = gone; }
    const old = C.best(st, a.cur), pr = old && C.strength(x, C.weightOf(st)) > old * 1.001, n = C.damage(x, C.weightOf(st)), full = item && mine.length + 1 >= item.sets;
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
      if (done(w, r)) say(`記好了：${setText({ ex: a.cur, kg: w, reps: r })}`);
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

  return html`<section><div class="row between"><div><h2>${a.name}</h2><span class="num soft">${a.past ? `補記 ${C.ymd(a.start)}` : `${mmss(used)}${limit ? (left > 0 ? `，單次票剩 ${Math.ceil(left / 60)} 分` : '，已超過單次票時間') : ''}`}</span></div><button class="btn warn" onClick=${finish}>結束</button></div>
      <${Fight} b=${C.boss(st, wk)} hit=${hit} />
      ${race && html`<div class="race"><p>跟 ${race.date.slice(5).replace('-', '/')} 的自己比，${race.mine === race.his ? '現在平手' : `現在${race.mine > race.his ? '領先' : '落後'} ${Math.abs(race.mine - race.his).toLocaleString()} kg`}</p>${[['現在', race.mine, ''], ['上次', race.his, 'was']].map(([t, v, k]) => html`<span>${t}</span><div class="meter"><i class=${k} style=${`width:${Math.min(100, v / Math.max(race.total, race.mine) * 100)}%`}></i></div>`)}</div>`}</section>
    ${e && html`<section><div class="row between top"><div class="grow"><h2>${e.name}</h2><small>${MUSCLES[e.main]}${e.equip ? `，${EQUIP[e.equip]}` : ''}</small></div></div>
      <div class="row">${demoOf(e.id) && html`<button class="btn alt" onClick=${() => setSheet('demo')}>看示範</button>`}<button class="btn alt" onClick=${() => setSheet('swap')}>有人在用</button></div>
      ${hint.last.length > 0 && html`<p class="num">上次 ${hint.last.map(setText).join('、')}</p>`}${hint.why && !mine.length && !stuck && html`<p class="soft">${hint.why}</p>`}
      ${stuck && !mine.length && html`<div class="note"><p>這個動作三週沒有進步了，換個刺激試試。</p><div class="row wrap" style="margin-top:8px">${stuck.kg > 0 && html`<button class="btn alt" onClick=${() => { setKg(stuck.kg); ease(); }}>${e.load === 'as' ? '輔助加到' : '降到'} ${stuck.kg} kg</button>`}${stuck.swap && html`<button class="btn alt" onClick=${() => { ease(); swap(stuck.swap.id); }}>換成${stuck.swap.name}</button>`}<button class="link" onClick=${ease}>先不用</button></div></div>`}
      ${mine.length > 0 && html`<ul class="sets">${mine.map((x, k) => html`<li><span class="soft">第 ${k + 1} 組</span><b class="num">${setText(x)}</b><small class="num">${x.rest ? `休 ${x.rest} 秒` : ''}</small><button class="link" aria-label=${`刪除第 ${k + 1} 組`} onClick=${() => up(s => { const all = s.active.sets, i = all.findIndex(y => y.t === x.t && y.ex === x.ex && y.kg === x.kg && y.reps === x.reps); all.splice(i, 1); })}>刪除</button></li>`)}</ul>`}
      <div class="steps" style=${UNIT[e.load] ? '' : 'grid-template-columns:1fr'}>${UNIT[e.load] && html`<${Step} label=${UNIT[e.load]} value=${kg} onChange=${setKg} step=${e.load === 'db' ? 1 : e.load === 'as' ? 5 : 2.5} />`}<${Step} label=${{ min: '分鐘', sec: '秒' }[e.load] || '次數'} value=${reps} onChange=${setReps} step=${e.load === 'sec' ? 5 : 1} min=${1} max=${999} /></div>
      <div class="row"><button class="btn big go grow" onClick=${() => done()}>完成第 ${mine.length + 1} 組${item ? `（共 ${item.sets} 組）` : ''}</button>${Voice && html`<button class="btn icon" aria-label="用說的記一組" aria-pressed=${ear} disabled=${ear} onClick=${hear}><${Icon} n="mic" size=${26} /></button>`}</div>
      ${ear && html`<p class="note" role="status">在聽了，說「${UNIT[e.load] ? '60 公斤 8 下' : '30 秒'}」</p>`}</section>`}
    <section><div class="row between"><h2>今天的動作</h2><button class="btn alt" onClick=${() => setSheet('add')}>加動作</button></div>
      <div>${a.items.map(x => { const k = a.sets.filter(y => y.ex === x.ex).length; return html`<button class=${`item ${x.ex === a.cur ? 'on' : ''}`} onClick=${() => up(s => { s.active.cur = x.ex; })}><b>${EX[x.ex].name}</b><span class="num">${k}/${x.sets} 組</span></button>`; })}</div>${!a.items.length && html`<p class="soft">按「加動作」選第一個動作。</p>`}</section>
    ${follow}
    ${a.rest && html`<div class=${`rest ${rest <= 0 ? 'over' : ''}`} role="timer"><i style=${`width:${Math.max(0, rest) / a.rest.sec * 100}%`}></i><p class="t num">${rest > 0 ? mmss(rest) : '上！'}</p><div class="row"><span class="grow">${rest > 0 ? `接著${e?.name || ''}` : `已經休息 ${mmss(a.rest.sec - rest)}`}</span><button class="btn" onClick=${() => up(s => { s.active.rest.sec += 15; s.active.rest.rang = false; s.rest[a.sets.at(-1).ex] = Math.min(600, s.active.rest.sec); })}>+15 秒</button><button class="btn" onClick=${() => up(s => { s.active.rest = null; })}>收起</button></div></div>`}
    ${sheet === 'demo' && html`<${Demo} id=${a.cur} g=${g} onClose=${() => setSheet('')} onCount=${e.kind !== 't' && (() => setSheet('count'))} />`}
    ${sheet === 'count' && html`<${Guide} title="果果帶你數" g=${g} st=${st} up=${up} steps=${[{ m: demoOf(e.id), n: e.load === 'sec' ? 0 : reps, side: '', ready: 5, len: e.load === 'sec' ? reps : reps * repSec(demoOf(e.id)) }]} onClose=${() => setSheet('')} onEnd=${got => { setSheet(''); if (got[0] > 0) { setReps(got[0]); done(kg, got[0]); } }} />`}
    ${sheet === 'swap' && html`<${Sheet} title="換一個動作" onClose=${() => setSheet('')}><p class="soft">練同一個部位，這裡有的器材。效果差不多，換了不用擔心。</p><div>${C.swaps(st, a.cur).sort((x, y) => queued(x.equip) - queued(y.equip)).map(x => html`<button class="item" onClick=${() => swap(x.id)}><b>${x.name}</b><small>${EQUIP[x.equip] || '自訂動作'}${queued(x.equip) ? '（有人回報在排隊）' : ''}</small></button>`)}</div>
      ${mayReport && e.equip && html`<button class="btn alt" onClick=${() => { soc.report(e.equip, true); setSheet(''); }}>告訴大家：${EQUIP[e.equip]}在排隊</button>`}<//>`}
    ${sheet === 'add' && html`<${Picker} st=${st} up=${up} onPick=${id => { up(s => { if (!s.active.items.some(i => i.ex === id)) s.active.items.push({ ex: id, sets: 3, ...C.target(s, id) }); s.active.cur = id; }); setSheet(''); }} onClose=${() => setSheet('')} />`}`;
}

function Picker({ st, up, look, onPick, onClose }) {
  const [q, setQ] = useState(''), [m, setM] = useState('chest'), gym = st.gyms[st.gym], [own, setOwn] = useState(false), [load_, setLoad] = useState('kg');
  const rows = LIST.filter(e => !look || demoOf(e.id)).filter(e => (q ? e.name.toLowerCase().includes(q.toLowerCase()) : e.main === m)).map(e => ({ e, ok: !e.equip || gym.equip.includes(e.equip) })).sort((a, b) => b.ok - a.ok);
  const add = () => { const id = 'c' + Date.now().toString(36), c = { id, name: q.trim().slice(0, 20), main: m, load: load_ }; if (!c.name) return; addCustom([c]); up(s => { s.custom.push(c); }); onPick(id); };
  return html`<${Sheet} title=${look ? '動作示範' : '加動作'} onClose=${onClose}><label class="f">${look ? '搜尋動作' : '搜尋或輸入新動作名稱'}<input value=${q} maxlength="20" onInput=${e => setQ(e.target.value)} placeholder="例如：臥推" /></label>
    <div class="chips">${Object.keys(MUSCLES).map(k => html`<button class="chip" aria-pressed=${m === k} onClick=${() => setM(k)}>${MUSCLES[k]}</button>`)}</div>
    <div>${rows.map(({ e, ok }) => html`<button class="item" onClick=${() => onPick(e.id)}><b>${e.name}</b><span></span><small>${EQUIP[e.equip] || '自訂動作'}${ok ? '' : '（這裡沒勾這個器材）'}</small></button>`)}</div>
    ${!look && q.trim() && !LIST.some(e => e.name === q.trim()) && (own ? html`<label class="f">「${q.trim()}」怎麼記<select value=${load_} onChange=${e => setLoad(e.target.value)}><option value="kg">總重量 × 次數</option><option value="db">單支啞鈴 × 次數</option><option value="bw">徒手次數</option><option value="sec">秒數</option><option value="min">分鐘數</option></select></label><button class="btn big" onClick=${add}>新增到「${MUSCLES[m]}」</button>` : html`<button class="btn alt" onClick=${() => setOwn(true)}>新增「${q.trim()}」</button>`)}<//>`;
}

function Done({ d, st, up, say, onClose }) {
  const ups = Object.keys(MUSCLES).filter(m => C.level(d.now.xp[m]) > C.level(d.was.xp[m])), gain = Math.round(d.now.total - d.was.total);
  const g = useMemo(() => C.body(st), [st]), got = useMemo(() => gained(rewards({ ...st, sessions: st.sessions.filter(s => s.start !== d.s.start) }), rewards(st)), [st]), rests = d.s.sets.map(x => x.rest).filter(Boolean), day = C.ymd(d.s.start), built = C.town(st).filter(b => b.part !== 'tree' && b.from.some(f => f[0] === day)).slice(0, 4);
  return html`<${Sheet} title="今日戰報" onClose=${onClose}>
    <div class="cheer"><${Art} w=${150} h=${120} live label="果果慶祝" draw=${(x, w, h, t) => T.put(x, still({ who: 'me', g, wear: st.wear.me }, { h: 128, t: t * 1.5 }), w / 2 - 8, h - 6 - Math.abs(Math.sin(t * 4)) * 5)} />${built.map(m => html`<${House} part=${m.part} lv=${m.lv} size=${84} />`)}</div>
    ${built.length > 0 && html`<p>今天的訓練蓋了：${built.map(m => `Lv.${m.lv} ${nameOf(m.part)}`).join('、')}。</p>`}
    <p class="px" style="font-size:22px">經驗值 +${gain}${d.s.quiet ? '（含離峰 20%）' : ''}</p>
    ${got.coin > 0 && html`<p class="money"><${Coin} />+${got.coin}${got.gem > 0 && html`<${Gem} />+${got.gem}`}</p>`}
    ${got.feats.map(f => html`<p><b>成就達成：</b>${f.name}（${f.how}）${f.mark ? `，鎮上多了一座${MARKS[f.id][0]}` : ''}</p>`)}
    ${ups.length > 0 && html`<p><b>升級了：</b>${ups.map(m => `${MUSCLES[m]} Lv.${C.level(d.now.xp[m])}`).join('、')}</p>`}
    <table><tr><th scope="row">完成</th><td class="num">${d.s.sets.length} 組，${new Set(d.s.sets.map(x => x.ex)).size} 個動作${d.s.end ? `，${Math.round((d.s.end - d.s.start) / 6e4)} 分鐘` : ''}</td></tr>
      ${rests.length > 0 && html`<tr><th scope="row">平均休息</th><td class="num">${Math.round(rests.reduce((a, b) => a + b) / rests.length)} 秒</td></tr>`}
      <tr><th scope="row">魔王</th><td class="num">${d.boss.left ? `還剩 ${d.boss.left.toLocaleString()} 血` : '本週打贏了！'}</td></tr></table>
    <${Log} sets=${d.s.sets} /><div class="row between wrap"><button class="btn alt" onClick=${() => { const name = prompt('課表名字', d.s.name)?.trim().slice(0, 20); if (name) { up(s => { s.tpl.push(newTpl(name, fromLog(d.s))); }); say(`「${name}」存好了，在「訓練」一鍵開始`); } }}>存成我的課表</button><span class="soft">記得補蛋白質，在「身體」可以記。</span></div><//>`;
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
  const paste = ev => { ev.preventDefault(); const f = ev.target; use(C.parseClasses(new FormData(f).get('t'))) ? f.reset() : say('沒讀到節次，格式像「一234 三56」'); };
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
      <details><summary>怎麼從學校複製過來</summary><p>電腦打開 Portal → 選課系統 → 個人功能表 → 選課結果（或 A4 版課表），按 Ctrl + A 全選、Ctrl + C 複製，再到這格按 Ctrl + V。手機是長按、全選、複製，再長按這格貼上。</p><p class="soft">只會讀出星期和節次，課名、姓名、學號都不會存。</p></details>
      ${AI && html`<button class="btn alt" onClick=${() => setSnap(true)}>用課表截圖匯入</button>`}<p class="soft">也可以直接點有課的格子：</p>
      <div class="tt" style=${`--n:${days.length}`}><span></span>${days.map(d => html`<b>${'日一二三四五六'[d]}</b>`)}${[...PERIODS].map(c => html`<span class="num">${c} <small>${C.hm(C.CLASS_START[c])}</small></span>${days.map(d => { const on = !!st.classes[d]?.includes(c); return html`<button aria-pressed=${on} aria-label=${`星期${'日一二三四五六'[d]}第 ${c} 節`} onClick=${() => flip(d, c)}></button>`; })}`)}</div>`}
    ${snap && html`<${Snap} st=${st} up=${up} soc=${soc} say=${say} go=${go} title="用課表截圖匯入" hint="先把姓名和學號裁掉，只留格子。課表會傳給 Google 的 AI 讀，只拿回星期和節次。" none="讀不到課表，截清楚一點再試" job=${f => S.timetable(f).then(x => (Object.keys(x).length ? x : null))} onClose=${() => setSnap(false)}>${got => html`<p>讀到 ${Object.values(got).join('').length} 節：${Object.entries(got).map(([d, p]) => `${'日一二三四五六'[d]}${p}`).join('、')}。</p><button class="btn big" onClick=${() => { use(got); setSnap(false); }}>匯入</button>`}<//>`}
    <p class="soft">寒暑假不看課表。課表只存在這支手機。</p></section>`;
}

// 現場回報
function Queues({ st, soc, go }) {
  const [k, setK] = useState(st.gyms.ncu.equip[0]);
  return html`<section><h2>現場回報</h2>
    ${!soc.user ? html`<p>誰在排隊，現場的人最清楚。<button class="link" onClick=${() => go('friends')}>登入</button>後可以看，也可以回報。</p>` : html`
      ${soc.queues.length ? html`<div>${soc.queues.map(q => html`<div class="item" style="cursor:default"><b>${EQUIP[q.equip]}</b><button class="btn alt" onClick=${() => soc.report(q.equip, false)}>現在空了</button><small>在排隊，${C.ago(q.at)}</small></div>`)}</div>` : html`<p>最近 30 分鐘沒有人回報排隊。</p>`}
      <div class="row"><select class="in grow" style="width:auto" aria-label="選器材" value=${k} onChange=${e => setK(e.target.value)}>${st.gyms.ncu.equip.map(x => html`<option value=${x}>${EQUIP[x]}</option>`)}</select><button class="btn alt" disabled=${!k} onClick=${() => soc.report(k, true)}>在排隊</button></div><p class="soft">30 分鐘後自動失效，不會顯示是誰回報的。</p>`}</section>`;
}

function Crowd({ st, up, crowd, soc, say, go }) {
  const { day, n, now, hist } = crowd, usual = day?.curve || [], open = crowd.open, ahead = open && n != null && usual.length ? usual.filter(p => p[0] >= now).map(p => [p[0], C.forecast(usual, n, now, p[0])]) : [];
  const today = [...(hist?.updated.startsWith(C.ymd()) ? hist.today : []), ...(n != null ? [[now, n]] : [])];
  return html`<section>
      <h2>${!open ? (day?.type === '閉館' ? '今天閉館' : '現在沒有開放') : n == null ? (crowd.fail ? '讀不到即時人數' : '讀取中') : `現在 ${n} 人，${crowd.word}`}</h2>
      ${crowd.best && html`<p>接下來最空的一小時是 <b>${C.hm(crowd.best.from)} 到 ${C.hm(crowd.best.to)}</b>，大約 ${crowd.best.avg} 人。</p>`}
      <${CrowdChart} today=${today} usual=${usual} ahead=${ahead} nowM=${now} live=${n} />
      ${usual.length > 0 ? html`<p class="soft">平常曲線是過去 ${day.n} 天（${day.type === '學期' ? '學期中' : day.type}）的中位數。考試週、寒暑假和學期分開算。</p>` : html`<p class="note">歷史資料還在收集${hist ? `，目前 ${hist.collected} 天` : ''}。學期、考試週、寒暑假的人潮不同，會分開算；同一種日子滿 2 天才會畫平常曲線和預測，在那之前先看即時人數。</p>`}
      ${(today.length > 0 || usual.length > 0) && html`<details><summary>看數字</summary><table><tr><th>時間</th><th>今天</th><th>預測</th><th>平常</th></tr>${Array.from({ length: 25 }, (_, i) => 540 + i * 30).map(m => { const f = (a, d = 15) => { const q = a.find(x => Math.abs(x[0] - m) < d); return q ? Math.round(q[1]) : ''; }; return html`<tr class="num"><td>${C.hm(m)}</td><td>${f(today)}</td><td>${f(ahead, 6)}</td><td>${f(usual, 6)}</td></tr>`; })}</table></details>`}</section>
    <${FreeTime} st=${st} up=${up} crowd=${crowd} say=${say} soc=${soc} go=${go} />
    <${Queues} st=${st} soc=${soc} go=${go} />
    ${hist?.days?.some(d => d.curve.length) && html`<section><h2>這幾天什麼時候去</h2><div>${hist.days.filter(d => d.date >= C.ymd()).map(d => { const q = [['白天', 540, 1020], ['晚上', 1020, 1260]].map(([t, a, z]) => [t, C.quietest(d.curve, null, 0, a, z)]).filter(x => x[1]); return html`<div class="item" style="cursor:default"><b style="white-space:nowrap">${dayName(d.date)}</b><span class="num" style="text-align:right">${d.type === '閉館' ? '閉館' : d.type === '放假' ? '國定假日，看公告' : q.length ? q.map(([t, x]) => html`<span style="display:inline-block;margin-left:12px">${t} ${C.hm(x.from)}，${x.avg} 人</span>`) : '資料不夠'}</span></div>`; })}</div><p class="soft">白天和晚上各自最空的一小時，從幾點開始、大約幾人。</p></section>`}
    <section><h2>為什麼跟官網不一樣</h2><p>官網的數字大約每 5 分鐘才更新一次，而且只有「當下」。你走過去的那段時間剛好下課，人就變多了。這裡會多告訴你「等你到的時候」大概幾人。</p><p class="soft">人數來自<a href="https://pe.ncu.edu.tw/about/66.html" target="_blank" rel="noopener">體育室公開頁面</a>，這不是學校官方的 app。</p></section>`;
}

// ---------- 身體 ----------
const FIELD = { kg: '體重', smm: '骨骼肌重', pbf: '體脂率', bmr: '基礎代謝率' };
function Body({ st, up, say, soc, go }) {
  const key = C.ymd(), form = useRef(), [busy, setBusy] = useState(false), [read, setRead] = useState(null);
  // 拍報告：在這台裝置裡讀，填進下面的格子，看過再存
  const shoot = async ev => {
    const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; setBusy(true); setRead(null);
    try { const { readReport } = await import('./ocr.js'), r = await readReport(f), box = form.current?.elements; if (!r) return say('讀不清楚。攤平、拍正、不要有陰影，再拍一次'); if (!box) return; for (const k in FIELD) box[k].value = r[k] ?? ''; if (r.date && r.date <= key) box.date.value = r.date; setRead(Object.keys(FIELD).filter(k => r[k] == null).map(k => FIELD[k])); }
    catch (e) { console.warn(e); say(e.say || (navigator.onLine ? '辨識程式載不起來，先自己填' : '第一次要有網路，才能下載辨識程式')); } finally { setBusy(false); }
  };
  const save = ev => {
    ev.preventDefault(); const f = Object.fromEntries(new FormData(ev.target)), n = k => (f[k] ? +f[k] : null), r = { date: f.date, ...Object.fromEntries(['kg', 'smm', 'pbf', 'bmr', 'arm', 'trunk', 'leg'].map(k => [k, n(k)])) };
    if (r.smm && r.smm >= r.kg * .7) return say('骨骼肌重看起來太高，檢查一下是不是填到除脂體重');
    const top = Math.max(0, ...st.inbody.map(i => i.smm || 0));
    up(s => { s.inbody = [...s.inbody.filter(i => i.date !== r.date), r].sort((a, b) => a.date.localeCompare(b.date)); });
    ev.target.reset(); setRead(null); say(r.smm > top ? `角色進化！戰力 +${Math.round((r.smm - top) * 10)}` : '已存好這次 InBody');
  };
  const num = (name, label, min, max, req) => html`<label class="f">${label}<input type="number" name=${name} step="0.1" min=${min} max=${max} required=${req} inputmode="decimal" /></label>`;
  return html`<${Food} st=${st} up=${up} say=${say} soc=${soc} go=${go} />
    <section id="inbody"><h2>登錄 InBody</h2>
      <label class=${`btn alt ${busy ? 'wait' : ''}`} tabindex="0">${busy ? '讀取中，大約 10 到 20 秒' : '拍報告，自動填'}<input type="file" accept="image/*" disabled=${busy} onChange=${shoot} class="hide" /></label>
      ${read ? html`<p class="note">讀到了，跟報告對一下再存。${read.length ? `${read.join('、')}沒讀到，要自己填。` : ''}</p>` : html`<p class="soft">報告攤平、整張拍進去。照片只在這台裝置裡讀，不會傳出去。第一次會下載約 7 MB 的辨識程式。</p>`}
      <form class="grid2" ref=${form} onSubmit=${save}><label class="f full">日期<input type="date" name="date" max=${key} defaultValue=${key} required /></label>${num('kg', '體重 kg', 25, 250, true)}${num('smm', '骨骼肌重 kg', 5, 90)}${num('pbf', '體脂率 %', 2, 70)}${num('bmr', '基礎代謝率 kcal', 500, 5000)}<details class="full"><summary>部位肌肉分析（填了角色會更像你）</summary><div class="grid2">${num('arm', '上肢發達率 %', 40, 250)}${num('trunk', '軀幹發達率 %', 40, 250)}${num('leg', '下肢發達率 %', 40, 250)}</div><p class="soft">報告上每個部位旁邊的百分比，左右取平均就好。</p></details><button class="btn full">存起來</button></form></section>
    ${st.inbody.length > 0 && html`<section><h2>體態變化</h2>${[['kg', '體重', 'kg'], ['smm', '骨骼肌', 'kg'], ['pbf', '體脂率', '%']].map(([k, name, unit]) => { const pts = st.inbody.filter(i => i[k]).map(i => ({ d: i.date, v: i[k] })); return pts.length ? html`<${Trend} name=${name} unit=${unit} points=${pts} />` : null; })}
      <details><summary>看表格或刪除</summary><table><tr><th>日期</th><th>體重</th><th>骨骼肌</th><th>體脂</th><th></th></tr>${[...st.inbody].reverse().map(i => html`<tr class="num"><td>${i.date}</td><td>${i.kg}</td><td>${i.smm ?? ''}</td><td>${i.pbf ?? ''}</td><td><button class="link" onClick=${() => confirm(`刪掉 ${i.date} 的 InBody？`) && up(s => { s.inbody = s.inbody.filter(x => x.date !== i.date); })}>刪除</button></td></tr>`)}</table></details></section>`}`;
}

// ---------- 好友 ----------
// 朋友的樣子：還沒更新 App 的朋友沒有穿搭資料，用以前的裝備代替
const palLook = f => ({ who: 'me', g: f.grow, wear: f.me || oldGear(f.cones), name: f.name, uid: f.uid, on: f.on });
const STATE = f => (f.on > 1 ? '訓練中' : f.on ? '在線上' : f.seen ? `${C.ago(f.seen)}上線` : '');
const Dot = ({ f }) => STATE(f) && html`<span class=${`on${f.on}`}>${STATE(f)}</span>`;
// 地圖左邊的好友列：在線上的排前面。手機只放四個頭像和名字，電腦多一行最近做的動作（樣式在 style.css 的 .mates）
const Mates = ({ pals, onPal, go }) => html`<div class="mates">${pals.slice(0, 8).map(f => html`<button key=${f.uid} onClick=${() => onPal(f.uid)} aria-label=${`${f.name}，${STATE(f) || '還沒上線過'}`}><${Face} d=${palLook(f)} size=${44} />${f.on > 0 && html`<i class=${f.on > 1 ? 'busy' : ''}></i>`}<b>${f.name}</b><small>${f.on > 1 ? '訓練中' : ''}${f.on > 1 && f.move ? '，' : ''}${f.move ? `${f.move}${f.on > 1 ? '' : `，${C.ago(f.moveAt)}`}` : STATE(f) || '還沒有紀錄'}</small></button>`)}
  <button class="plus" onClick=${() => go('friends')}><span><${Icon} n="pen" size=${20} /></span><b>${pals.length ? '好友' : '加好友'}</b></button></div>`;
function Pal({ f, soc, onClose }) {
  const mine = f.cheers.includes(soc.user.uid), dolls = [palLook(f), { who: 'pet', wear: f.pet }];
  return html`<${Sheet} title=${f.name} onClose=${onClose}><div class="sky"><${Stage} dolls=${dolls} h=${250} label=${`${f.name}的松鼠和狗現在的穿搭`} /></div>
    <p class="row"><span class="px">Lv.${f.level}</span><${Dot} f=${f} /></p>${f.move && html`<p>最近做：<b>${f.move}</b>，${C.ago(f.moveAt)}。</p>`}${f.didAt > 0 && html`<p class="soft">上次練完：${C.ago(f.didAt)}，${f.did}</p>`}
    ${f.didAt > 0 && html`<button class="btn" aria-pressed=${mine} disabled=${soc.wait} onClick=${() => soc.act(() => S.clap(f.uid))}>${mine ? '擊掌了' : '擊掌'}${f.cheers.length ? ` ${f.cheers.length}` : ''}</button>`}<p class="soft">左右拖可以轉著看。</p><//>`;
}
const PROMISE = html`<p><b>朋友看得到：</b>你取的名字、松鼠和阿鐵的穿搭、等級、這週練幾天、最近一次的課表和組數、最近做的動作和時間，還有你在不在線上（可以關掉）。</p><p><b>朋友看不到：</b>體重、InBody、舉多重、吃了什麼。</p>`;

function Friends({ st, up, soc, say, onPal }) {
  const { user, mine, pairs, pals, team, act, wait, fail } = soc;
  const send = text => { const t = `${text}\n${location.origin}${location.pathname}`; navigator.share ? navigator.share({ text: t }).catch(() => {}) : navigator.clipboard.writeText(t).then(() => say('複製好了，貼給朋友')).catch(() => say(text)); };
  const form = (label, placeholder, button, job) => html`<form class="row" onSubmit=${ev => { ev.preventDefault(); const f = ev.target, v = new FormData(f).get('v').trim(); job(v).then(ok => ok && f.reset()); }}><input class="in grow" name="v" required aria-label=${label} placeholder=${placeholder} autocomplete="off" /><button class="btn" disabled=${wait}>${button}</button></form>`;
  const page = body => html`<section><h2>好友圈</h2>${body}</section>`;
  if (!FIREBASE) return page(html`<p>還沒開通。好友、隊伍和現場回報要有資料庫才能用。開通只要做一次，步驟在專案 README 的「開通好友圈」。</p><p class="soft">其他功能不受影響。</p>`);
  if (soc.down) return page(html`<p>連不上 Google，檢查網路後再試一次。</p><button class="btn" onClick=${() => location.reload()}>重新整理</button>`);
  if (!user) return page(html`<p>看朋友這週練了幾天、幫他擊掌，或組隊一起打魔王。</p>${PROMISE}<button class="btn big" disabled=${user === undefined} onClick=${() => S.login().catch(fail)}>${user === undefined ? '載入中' : '使用 Google 帳號登入'}</button><p class="soft">不登入，其他功能一樣能用。<a href="privacy.html">隱私權說明</a></p>`);
  if (mine === undefined) return page(soc.err ? html`<p>${soc.err}</p><button class="btn" onClick=${() => location.reload()}>再試一次</button>` : html`<p class="soft">載入中</p>`);
  if (!mine) return page(html`<p>取一個朋友認得出來的名字，之後可以改。</p><form class="block" style="padding:0" onSubmit=${ev => { ev.preventDefault(); const name = new FormData(ev.target).get('v').trim(); if (name) act(() => S.signUp(st, name)); }}><label class="f">朋友看到的名字<input name="v" required maxlength="12" defaultValue=${st.name} autocomplete="off" /></label>${PROMISE}<button class="btn big" disabled=${wait}>加入好友圈</button></form>`);

  const asks = pairs.filter(q => q.state === 'ask'), wk = C.ymd(C.monday(Date.now())), b = team && C.teamBoss(team.who, wk), cap = team?.uids[0] === user.uid;
  return html`
    <section><div class="row between"><h2>好友圈</h2><button class="btn alt" onClick=${() => send(`在「健好就瘦」加我好友，代碼 ${mine.code}`)}>分享我的代碼</button></div>
      <p>我的代碼 <b class="px" style="font-size:22px">${mine.code}</b></p>
      ${mine.cheers.length > 0 && html`<p>${mine.cheers.length} 個朋友為你上次的訓練擊掌。</p>`}
      ${form('好友代碼', '輸入朋友的 6 位代碼', '加好友', v => act(() => S.ask(v, soc), '送出了，等對方同意'))}
      ${asks.map(q => q.by === user.uid ? html`<div class="row between"><span><b class="num">${q.code}</b> 還沒回覆</span><button class="link" disabled=${wait} onClick=${() => act(() => S.cancel(q.id), '已收回')}>收回邀請</button></div>` : html`<div class="note"><p><b>${q.name}</b> 想加你好友。</p><div class="row" style="margin-top:8px"><button class="btn" disabled=${wait} onClick=${() => act(() => S.accept(q.id), `你和${q.name}是好友了`)}>同意</button><button class="btn alt" disabled=${wait} onClick=${() => act(() => S.refuse(q.id), '已拒絕，對方不能再送邀請')}>拒絕</button></div></div>`)}
      ${pals.length ? html`<div>${pals.map(f => { const on = f.cheers.includes(user.uid); return html`<div class="pal" key=${f.uid}><button class="face" aria-label=${`看${f.name}的穿搭`} onClick=${() => onPal(f.uid)}><${Face} d=${palLook(f)} size=${84} /></button><div>
          <div class="row between"><b>${f.name}</b><span class="px">Lv.${f.level}</span></div><p><${Dot} f=${f} /> 這週練 ${f.wk === wk ? f.days : 0} 天</p>${f.move ? html`<small>最近做 ${f.move}，${C.ago(f.moveAt)}</small>` : f.didAt > 0 && html`<small>${C.ago(f.didAt)}，${f.did}</small>`}
          <div class="row between">${f.didAt > 0 ? html`<button class="btn alt" aria-pressed=${on} disabled=${wait} onClick=${() => act(() => S.clap(f.uid))}>${on ? '擊掌了' : '擊掌'}${f.cheers.length ? ` ${f.cheers.length}` : ''}</button>` : html`<span></span>`}<button class="link" disabled=${wait} onClick=${() => confirm(`移除${f.name}？對方不能再加你；想加回來，輸入他的代碼就好。`) && act(() => S.refuse(f.pair), '已移除')}>移除</button></div></div></div>`; })}</div>` : html`<p class="soft">還沒有好友。把代碼傳給一起練的人，或輸入他的代碼。</p>`}${soc.old && html`<p class="note">上線狀態和穿搭還不能用：Firebase 的安全規則要更新一次，步驟在 README。</p>`}</section>
    <section><h2>組隊打魔王</h2>
      ${team ? html`${team.uids.length > 1 ? html`<${Fight} b=${b} unit=" 天" note="比出席，不比重量。每人每週最多算 3 天，打贏每人 100 金幣。" />` : html`<p>隊伍開好了，至少要兩個人才會開打。</p>`}
        <p>隊伍代碼 <b class="px" style="font-size:22px">${team.id}</b> <button class="link" onClick=${() => send(`一起打魔王！在「健好就瘦」輸入隊伍代碼 ${team.id}`)}>分享</button></p>
        <div>${team.uids.map(u => { const m = team.who[u], n = Math.min(3, C.cameIn(m, wk)); return html`<div class="item" style="cursor:default"><b>${m.name}${u === user.uid ? '（我）' : ''}</b><span class="cones" role="img" aria-label=${`這週 ${n} 天`}>${[0, 1, 2].map(i => html`<i class=${i < n ? 'on' : ''}><${Icon} n="ok" size=${20} /></i>`)}</span>${cap && u !== user.uid && html`<button class="link" style="grid-column:1/-1;text-align:left;padding:0" disabled=${wait} onClick=${() => confirm(`把${m.name}移出隊伍？`) && act(() => S.leaveTeam(team.id, u))}>移出隊伍</button>`}</div>`; })}</div>
        <button class="link" disabled=${wait} onClick=${() => confirm('要離開這個隊伍嗎？') && act(() => S.leaveTeam(team.id), '已離開隊伍')}>離開隊伍</button>` : html`<p>最多 6 個人一隊，比出席，不比重量。</p>
        ${form('隊伍代碼', '輸入隊伍代碼', '加入', v => act(() => S.joinTeam(st, mine.name, v), '加入隊伍了'))}<button class="btn alt" disabled=${wait} onClick=${() => act(() => S.newTeam(st, mine.name), '隊伍開好了，把代碼傳給隊友')}>開一個新隊伍</button>`}</section>
    <section><h2>帳號</h2><label class="f">朋友看到的名字<input key=${mine.name} defaultValue=${mine.name} maxlength="12" onChange=${e => { const v = e.target.value.trim(); v ? act(() => soc.sync(v), '改好了') : (e.target.value = mine.name); }} /></label>
      <label class="row tick"><input type="checkbox" checked=${!st.unseen} onChange=${e => { const v = !e.target.checked; up(s => { s.unseen = v; }); }} />讓朋友看到我在不在線上</label>
      ${PROMISE}<div class="row between wrap"><button class="btn alt" onClick=${() => S.logout().catch(fail)}>登出</button><a href="privacy.html">隱私權說明</a><button class="link" onClick=${() => confirm('刪除帳號後，好友、隊伍、雲端上的名片和備份都會消失，不能復原。手機裡的訓練紀錄會留著。') && S.erase().then(() => { localStorage.removeItem(BASE); up(s => { s.cloud = false; }); say('帳號刪除了'); }).catch(fail)}>刪除帳號</button></div></section>`;
}

// ---------- 設定 ----------
function More({ st, up, say, soc, cloud, go }) {
  const gym = st.gyms[st.gym], set = (k, v) => up(s => { s[k] = v; });
  const out = () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify({ ...st, active: null })], { type: 'application/json' })), download: `gym-backup_${C.ymd()}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); set('backup', Date.now()); };
  const inn = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const s = C.readBackup(await f.text()); if (!confirm(`備份裡有 ${s.sessions.length} 次訓練、${s.inbody.length} 筆 InBody。要用它取代這支手機現在的紀錄嗎？`)) return; addCustom(s.custom); up(x => C.land(x, C.portable(s))); say('匯入完成'); } catch { say('讀不懂這個檔案，請選這個 app 匯出的備份'); } };
  const pick = (k, label, opts) => html`<label class="f">${label}<select value=${String(st[k])} onChange=${e => set(k, typeof st[k] === 'number' ? +e.target.value : e.target.value)}>${opts.map(([v, t]) => html`<option value=${String(v)}>${t}</option>`)}</select></label>`;
  return html`${!INSTALLED && html`<section><h2>裝成 App</h2><p>裝起來有自己的圖示、沒有網址列、沒網路也能開，紀錄也比較不會被清掉。</p><${Install} /></section>`}
    <section><h2>課表設定</h2><div class="grid2">${pick('goal', '目標', Object.entries(C.GOALS))}${pick('days', '每週幾天', [1, 2, 3, 4, 5, 6].map(n => [n, `${n} 天`]))}${pick('minutes', '每次多久', [30, 45, 60, 75, 90, 120].map(n => [n, `${n} 分鐘`]))}${pick('exp', '重訓經驗', [[0, '剛開始'], [1, '半年以上']])}${pick('focus', '想加強', [['', '平均練'], ...Object.entries(MUSCLES).filter(([m]) => m !== 'cardio')])}${pick('perKg', '蛋白質（每公斤）', [1.2, 1.4, 1.6, 1.8, 2, 2.2].map(n => [n, `${n} g`]))}<label class="f">考試週模式<select value=${st.exam} onChange=${e => up(setExam(e.target.value))}><option value="auto">考試週自動開</option><option value="on">一直開著</option><option value="off">不要開</option></select></label><label class="f">角色名字<input defaultValue=${st.name} maxlength="12" onChange=${e => set('name', e.target.value.trim())} /></label></div></section>
    <section><h2>健身房</h2><div class="chips">${Object.entries(st.gyms).map(([id, g]) => html`<button class="chip" aria-pressed=${st.gym === id} onClick=${() => set('gym', id)}>${g.name}</button>`)}
        <button class="chip" onClick=${() => { const name = prompt('健身房名稱（例如：健身工廠中壢店）')?.trim().slice(0, 20); if (name) up(s => { const id = 'g' + Date.now().toString(36); s.gyms[id] = { name, equip: Object.keys(EQUIP), crowd: false, limit: 0, ok: true }; s.gym = id; }); }}>＋ 新增</button></div>
      <p class="soft">勾選${gym.name}有的器材，課表和「換動作」只會用這些。</p>
      <div class="chips">${Object.entries(EQUIP).map(([k, n]) => html`<label class="chip"><input type="checkbox" checked=${gym.equip.includes(k)} onChange=${e => up(s => { const g = s.gyms[s.gym]; g.equip = e.target.checked ? [...g.equip, k] : g.equip.filter(x => x !== k); g.ok = true; })} />${n}</label>`)}</div>
      <label class="f">入場時間限制（分鐘，0 = 不提醒）<input key=${st.gym} type="number" min="0" max="300" defaultValue=${gym.limit} onChange=${e => up(s => { s.gyms[s.gym].limit = Math.min(300, Math.max(0, +e.target.value || 0)); })} /></label>
      ${gym.crowd && html`<p class="soft">中大單次票是刷進場後一小時，超時要補票，所以預設 60 分鐘，剩 10 分鐘會提醒。</p>`}
      ${st.gym !== 'ncu' && html`<button class="link" onClick=${() => confirm(`刪掉「${gym.name}」？訓練紀錄會留著。`) && up(s => { delete s.gyms[s.gym]; s.gym = 'ncu'; })}>刪掉這間健身房</button>`}</section>
    <section id="backup"><h2>備份</h2>
      ${FIREBASE && html`<h3>雲端備份</h3>${!soc.user ? html`<p>登入後可以把整份紀錄備份到雲端，換手機、換電腦都接得上。</p><button class="btn alt" onClick=${() => go('friends')}>去登入</button>`
        : st.cloud ? html`<p>${cloud.err || (cloud.at ? `已經備份，${C.ago(cloud.at)}。` : '正在備份。')}</p><div class="row wrap"><button class="btn alt" onClick=${() => cloud.sync()}>現在備份</button><button class="link" onClick=${() => confirm('關掉雲端備份，並刪掉雲端那一份？其他裝置也會跟著停，每台裝置上的紀錄都會留著。') && cloud.stop().then(() => { set('cloud', false); say('雲端那份刪掉了'); }).catch(soc.fail)}>關掉並刪除雲端備份</button></div>`
        : html`${cloud.err && html`<p class="note">${cloud.err}</p>`}<p>會上傳整份紀錄：訓練、飲食、InBody、課表和設定。只有你登入才讀得到，朋友看不到；但管理這個 App 資料庫的人技術上打得開。之後每次記完會自動更新，手機和電腦會合併成同一份。</p><button class="btn" onClick=${() => { set('cloud', true); say('開始備份'); }}>打開雲端備份</button>`}`}
      <h3>存成檔案</h3><p>${st.cloud ? '想自己留一份的時候用。' : '紀錄只存在這台裝置。換手機或清瀏覽器前，先匯出備份。'}${st.backup ? `上次匯出：${C.ymd(st.backup)}。` : ''}</p>
      <div class="row wrap"><button class="btn alt" onClick=${out}>匯出備份</button><label class="btn alt" tabindex="0">匯入備份<input type="file" accept="application/json,.json" onChange=${inn} style="position:absolute;opacity:0;width:1px" /></label></div></section>
    <section><h2>規則怎麼來的</h2><p>每部位每週前 10 組拿滿經驗值，11 到 20 組一半，再多不加分。這是照美國運動醫學會 2026 年的建議設計的：每週 10 組以上增肌較好，用哪種器材差別不大。</p>
      <ul class="soft" style="font-size:13px"><li><a href="https://doi.org/10.1249/MSS.0000000000003897" target="_blank" rel="noopener">ACSM 2026 阻力訓練立場聲明</a></li><li><a href="https://doi.org/10.3389/fspor.2024.1429789" target="_blank" rel="noopener">Singer 2024 組間休息與增肌</a></li><li><a href="https://doi.org/10.1136/bjsports-2017-097608" target="_blank" rel="noopener">Morton 2018 蛋白質與重訓</a></li></ul></section>`;
}

function Hello({ onStart, say }) {
  const [days, setDays] = useState(2), [goal, setGoal] = useState('muscle'), [exp, setExp] = useState(0), [sdk, setSdk] = useState('');
  const back = async () => { setSdk('wait'); try { const s = await restore(); s ? onStart(s) : say('這個帳號沒有雲端備份，直接開始就好'); } catch (e) { say(SAY[e.code] || '連不上，等一下再試'); } setSdk('on'); };
  const chips = (v, set, o) => html`<div class="chips">${o.map(([k, t]) => html`<button type="button" class="chip" aria-pressed=${v === k} onClick=${() => set(k)}>${t}</button>`)}</div>`;
  const g = Object.fromEntries(['chest', 'back', 'legs', 'shoulder', 'arms', 'core'].map(m => [m, .05]));
  // 背景是練了一陣子之後的樣子
  const list = ['legs3', 'chest2', 'tree2', 'back2', 'core4', 'shoulder2', 'arms1', 'cardio3', 'back1', 'chest4', 'tree1', 'legs1', 'cardio1', 'arms3'].map((x, at) => ({ k: `demo${at}`, part: x.slice(0, -1), lv: +x.at(-1), at }));
  return html`<div class="hello"><div class="map"><${Scene} data=${{ list, n: 26, word: '26 人', me: { who: 'me', g: { ...g, arms: .5, chest: .4, shoulder: .4 }, wear: { hat: 'band.0' }, name: '你的松鼠' }, pet: { who: 'pet', wear: {}, name: '阿鐵' }, marks: ['cone', 'lake', 'taipei101'], boss: { kind: 2, left: 6, hp: 10 } }} w=${innerWidth} h=${innerHeight} spot="hello" label="松鼠鎮：練一次，鎮上就多一棟房子" /></div>
    <main><section><h1><img class="logo" src="icons/logo.svg" alt="健好就瘦 Fit then Lean" /></h1><p>你練瘦，牠練壯。練一次，松鼠鎮就多一棟房子；路上有幾隻松鼠，重訓室現在就有幾個人。</p>
      ${SAFARI && html`<p class="note">iPhone 請先按 Safari 的「分享」，選「加入主畫面」，再從主畫面打開來開始。主畫面版和 Safari 的紀錄是分開存的。</p>`}
      <form class="block" style="padding:0" onSubmit=${e => { e.preventDefault(); onStart({ name: new FormData(e.target).get('name').trim(), days, goal, exp }); }}>
        <label class="f">幫牠取名字<input name="name" maxlength="12" placeholder="果果" autocomplete="off" /></label>
        <h3>一週想練幾天</h3>${chips(days, setDays, [1, 2, 3, 4, 5, 6].map(n => [n, `${n} 天`]))}
        <h3>目標</h3>${chips(goal, setGoal, Object.entries(C.GOALS))}
        <h3>重訓經驗</h3>${chips(exp, setExp, [[0, '剛開始'], [1, '半年以上']])}
        <button class="btn big">開始</button><p class="soft">紀錄只存在這支手機，不用註冊。想加好友再登入就好。</p></form>
      ${FIREBASE && html`<details onToggle=${e => { if (e.target.open && !sdk) S.ready().then(() => setSdk('on'), () => say('連不上，等一下再試')); }}><summary>換手機？把雲端備份載回來</summary><button class="btn alt" disabled=${sdk !== 'on'} onClick=${back}>${sdk === 'on' ? '用 Google 登入載回' : '載入中'}</button></details>`}</section></main></div>`;
}

// ---------- 外框：地圖墊在最下面，其他頁是滑上來的卡片 ----------
const PAGES = { today: ['今天', Today], train: ['訓練', Train], crowd: ['人潮', Crowd], body: ['身體', Body], stats: ['圖表', Charts], friends: ['好友', Friends], shop: ['衣櫃', Shop], feats: ['成就', Feats], learn: ['觀念', Learn], coach: ['阿鐵', Coach], more: ['設定', More] }, TABS = ['train', 'crowd', 'body', 'stats', 'friends'], TALL = ['crowd', 'shop', 'coach'];
const wide = matchMedia('(min-width: 900px)'), hash = () => (PAGES[location.hash.slice(1)] ? location.hash.slice(1) : '');
// 手機：抓著卡片的頭往下拉，就收起來
function pull(e, close) {
  if (wide.matches || e.target.closest('button:not(.pet)')) return;
  const card = e.currentTarget.closest('.card'), y0 = e.clientY; let dy = 0; card.style.transition = 'none';
  const move = v => { dy = Math.max(0, v.clientY - y0); card.style.transform = `translateY(${dy}px)`; }, end = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); card.style.transition = card.style.transform = ''; if (dy > 90) close(); };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
}
function App() {
  const [st, setSt] = useState(load), [tab, setTab] = useState(() => (st?.active ? 'train' : hash())), [page, setPage] = useState(tab), [msg, setMsg] = useState(''), [done, setDone] = useState(null), [pop, setPop] = useState(''), [demo, setDemo] = useState(''), [more, setMore] = useState(null), [big, setBig] = useState(wide.matches), [fit, setFit] = useState({ who: 'me', slot: 'hat', on: '' }), [log, setLog] = useState([]), [pal, setPal] = useState(''), [visit, setVisit] = useState(null), [wish, setWish] = useState(''), [told, setTold] = useState(''), talk = useRef(false), crowd = useCrowd(), timer = useRef(), hit = useRef(), cur = useRef(); cur.current = st;
  useEffect(() => { const f = e => e.key === KEY && setSt(load()); addEventListener('storage', f); return () => removeEventListener('storage', f); }, []);   // 另一個分頁改了就跟著更新，才不會互相蓋掉
  // #pad：長按主畫面圖示的「記一組」
  useEffect(() => { const back = () => { setTab(hash()); if (location.hash === '#pad') { history.replaceState(null, '', location.pathname + location.search); cur.current?.active ? setTab('train') : setPop('pad'); } }, size = () => setBig(wide.matches); if (location.hash === '#pad') back(); addEventListener('popstate', back); wide.addEventListener('change', size); return () => { removeEventListener('popstate', back); wide.removeEventListener('change', size); }; }, []);
  useEffect(() => { if (tab) return setPage(tab); const t = setTimeout(() => setPage(''), 320); return () => clearTimeout(t); }, [tab]);   // 卡片滑下去之後才清掉內容
  const say = t => { setMsg(t); clearTimeout(timer.current); timer.current = setTimeout(() => setMsg(''), 3500); };
  const save = r => localStorage.setItem(KEY, JSON.stringify(r));
  const up = fn => setSt(s => { const n = structuredClone(s), r = C.settle(fn(n) || n); try { save(r); } catch { try { localStorage.removeItem(BASE); save(r); } catch { setTimeout(() => say('存不進手機，請先到設定匯出備份')); } } return r; });   // 空間滿了先丟掉同步用的副本，再存一次
  const soc = useSocial(st, up, say, tab), cloud = useCloud(st, up, soc.user?.uid), exam = !!st && C.examOn(st, crowd.day?.type), thisWeek = C.monday(Date.now());
  useEffect(() => { if (exam && !st.easy[thisWeek]) up(s => { s.easy[thisWeek] = 1; }); }, [exam, thisWeek, st?.exam]);   // 記下這週血量減半，之後回頭算松果才一致
  // 開一張卡片就多一筆瀏覽紀錄，所以手機的返回鍵會先收卡片，不會直接離開
  const go = (t, id) => {
    const next = PAGES[t] ? t : '';
    if (!next && history.state?.card) return history.back();
    if (next && !hash()) history.pushState({ card: 1 }, '', '#' + next); else history.replaceState(history.state, '', next ? '#' + next : location.pathname + location.search);
    setTab(next); setTimeout(() => { const el = id && document.getElementById(id); if (el?.tagName === 'DETAILS') el.open = true; el ? el.scrollIntoView() : document.getElementById('page')?.scrollTo(0, 0); }, 30);
  };
  const p = useMemo(() => st && C.progress(st), [st]), rw = useMemo(() => st && rewards(st), [st]), list = useMemo(() => st && C.town(st), [st]);
  const g = useMemo(() => st && { ...C.body(st, p), cheek: Math.min(1, C.intake(st.food[C.ymd()]?.items || []).p / (C.proteinGoal(st) || 1e9)) }, [st]);
  // 訓練時保持螢幕亮著，休息倒數才會響
  useEffect(() => { if (!st?.active || st.active.past) return; let lock; const on = () => document.hidden || navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {}); on(); document.addEventListener('visibilitychange', on); return () => { document.removeEventListener('visibilitychange', on); lock?.release(); }; }, [!!st?.active]);
  const toast = html`<div role="status">${msg && html`<div class="toast" key=${msg} popover="manual" ref=${el => { try { el?.showPopover(); } catch { /* 舊瀏覽器沒有，或已經開著 */ } }}>${msg}</div>`}</div>`;
  if (!st) return html`<${Hello} say=${say} onStart=${v => { const s = { ...C.fresh(), ...v }; up(() => s); }} />${toast}`;

  const tell = text => { setTold(text); setPop('tell'); }, opts = planOpts(st, crowd, soc);
  const ncu = st.gyms[st.gym].crowd, now = tab || page, View = PAGES[now]?.[1], lift = st.active && tab === 'train' && st.active.cur, add = () => (lift ? hit.current?.() : st.active ? go('train') : setPop('pad'));
  const word = !ncu ? st.gyms[st.gym].name : !crowd.open ? (crowd.day?.type === '閉館' ? '今天閉館' : '休息中') : crowd.n == null ? (crowd.fail ? '讀不到' : '讀取中') : `${crowd.n} 人`;
  const look = { me: { who: 'me', g, wear: st.wear.me, name: st.name || '果果' }, pet: { who: 'pet', wear: st.wear.pet, name: '阿鐵' } };
  const pals = [...soc.pals].sort((a, b) => b.on - a.on || (b.seen || 0) - (a.seen || 0));
  const data = { list, marks: rw.marks, soon: rw.soon, visit, n: ncu ? crowd.n || 0 : 0, word, ...look, look: JSON.stringify(st.wear), boss: C.boss(st, thisWeek), pals: pals.map(palLook) }, tip = tipOf(st, crowd), next = C.plan(st, C.nextIndex(st), opts), friend = soc.pals.find(f => f.uid === pal);
  const sets = [...st.sessions, ...(st.active ? [st.active] : [])].filter(s => C.ymd(s.start) === C.ymd()).reduce((n, s) => n + s.sets.length, 0), goal = C.proteinGoal(st), d = new Date();
  return html`<${Town} st=${st} up=${up} say=${say} data=${data} go=${go} onAdd=${add} onPal=${setPal} away=${(!!tab && !big) || !!pop || !!done} side=${tab && big ? 484 : 0} />
    <div class="hud" inert=${!!tab && !big}><div class="left"><button class="me" onClick=${() => go('today', 'me')} aria-label=${`${look.me.name}，等級 ${p.level}`}><${Face} d=${look.me} size=${48} /><span><b>${look.me.name}</b><small>Lv.${p.level}</small><i><i style=${`width:${p.bar * 100}%`}></i></i></span></button>
        <div class="row"><button class="purse" onClick=${() => go('shop')} aria-label=${`${rw.coin} 金幣，${rw.gem} 顆鑽石，去衣櫃`}><${Money} rw=${rw} /></button><button class="round" aria-label="設定" onClick=${() => go('more')}><${Icon} n="gear" size=${20} /></button></div>${FIREBASE && html`<${Mates} pals=${pals} onPal=${setPal} go=${go} />`}</div>
      <button class="led" onClick=${() => go('crowd')}><small>${ncu ? '重訓室現在' : '今天在'}</small><b class="num">${word}</b>${crowd.word && ncu ? html`<small>${crowd.word}</small>` : ''}</button>
      <div class="side"><button class="iron" onClick=${() => go('coach')}><${Face} d=${look.pet} size=${40} />問阿鐵</button><button onClick=${() => go('shop')}><${Icon} n="shirt" />換裝</button><button onClick=${() => go('feats')}><${Icon} n="cup" />成就</button><button onClick=${() => setPop('dex')}><${Icon} n="book" />圖鑑</button></div></div>
    <button class="slip" inert=${!!tab && !big} onClick=${() => go(st.active ? 'train' : 'today')}><span class="row between"><b>${d.getMonth() + 1}/${d.getDate()} 週${'日一二三四五六'[d.getDay()]}</b><span class="num">${sets} 組${goal ? `，蛋白質 ${C.intake(st.food[C.ymd()]?.items || []).p}/${goal} g` : ''}</span></span>
      <span class="soft">${st.active ? '訓練進行中，點這裡回去' : !list.length ? '按右下角的 ＋ 記第一組，鎮上就會蓋第一棟房子' : tip || `下次練${next.name}`}</span></button>
    <section class=${`card ${tab ? 'on' : ''}`} inert=${!tab} aria-label=${PAGES[now]?.[0]}>${View && html`<header class=${`cap ${TALL.includes(now) ? `tall ${now}` : ''}`} onPointerDown=${e => pull(e, () => go(''))}>${now === 'crowd' ? html`<${Inside} n=${data.n} word=${word} note=${ncu ? crowd.word : ''} open=${!ncu || crowd.open} me=${look.me} pet=${look.pet} />` : now === 'shop' ? html`<${ShopCap} st=${st} g=${g} rw=${rw} fit=${fit} setFit=${setFit} />` : now === 'coach' ? html`<${CoachCap} st=${st} talk=${talk} />` : html`<${Scene} key=${now} spot=${now} data=${data} w=${460} h=${112} />`}<h1>${PAGES[now][0]}</h1><button aria-label="收起來，回到地圖" onClick=${() => go('')}><${Icon} n="down" size=${22} /></button></header>
      <main id="page" key=${now}><${View} st=${st} up=${up} crowd=${crowd} soc=${soc} p=${p} g=${g} look=${look} rw=${rw} go=${go} say=${say} setDone=${setDone} open=${now === 'coach' || now === 'learn' ? setDemo : setPop} hit=${hit} fit=${fit} setFit=${setFit} log=${log} setLog=${setLog} talk=${talk} tip=${tip} plan=${next} opts=${opts} cloud=${cloud} onPal=${setPal} wish=${wish} setWish=${setWish} tell=${tell} setPop=${setPop} /></main>`}</section>
    <nav class="pill" aria-label="主選單">${TABS.map(k => html`<button aria-current=${tab === k ? 'page' : null} onClick=${() => go(tab === k ? '' : k)}><${Icon} n=${k} size=${23} />${PAGES[k][0]}${(k === 'train' && st.active && html`<i title="訓練中"></i>`) || (k === 'friends' && soc.pairs.some(q => q.state === 'ask' && q.by !== soc.user?.uid) && html`<i title="有好友邀請"></i>`)}</button>`)}</nav>
    <button class="add" aria-label=${lift ? '完成這一組' : st.active ? '回到訓練' : '記一組'} onClick=${add}><${Icon} n=${lift ? 'ok' : st.active ? 'train' : 'pen'} size=${30} /></button>
    ${pop === 'pad' && html`<${Pad} st=${st} up=${up} say=${say} crowd=${crowd} setText=${setText} onMeal=${() => { setPop(''); go('body'); }} onTell=${() => tell('')} onMore=${f => setMore(() => f)} onClose=${() => setPop('')} />`}${more && html`<${Picker} st=${st} up=${up} onPick=${id => { more(id); setMore(null); }} onClose=${() => setMore(null)} />`}
    ${pop === 'tell' && html`<${Tell} st=${st} up=${up} soc=${soc} say=${say} crowd=${crowd} text=${told} onClose=${() => setPop('')} />`}${pop === 'machine' && html`<${Machine} st=${st} up=${up} soc=${soc} say=${say} go=${go} open=${setDemo} onClose=${() => setPop('')} />`}
    ${pop === 'dex' && html`<${Dex} st=${st} up=${up} say=${say} onVisit=${id => { setPop(''); if (tab && !big) go(''); setVisit({ id }); }} onClose=${() => setPop('')} />`}${friend && html`<${Pal} f=${friend} soc=${soc} onClose=${() => setPal('')} />`}${pop === 'lib' && html`<${Picker} st=${st} look onPick=${setDemo} onClose=${() => setPop('')} />`}${demo && html`<${Demo} id=${demo} g=${g} onClose=${() => setDemo('')} />`}
    ${done && html`<${Done} d=${done} st=${st} up=${up} say=${say} onClose=${() => { setDone(null); go(''); }} />`}
    ${toast}`;
}
document.getElementById('splash')?.classList.add('bye');
render(html`<${App} />`, document.getElementById('app'));
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
