import { html, render, useEffect, useMemo, useRef, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { addCustom, EQUIP, EX, FOODS, LIST, MUSCLES, SPLIT } from './data.js';
import { BOSS, BOSSES, drawBoss, HERO, room, scene } from './sprite.js';
import { Barbell, CrowdChart, Icon, SetBars, Sheet, Step, Trend } from './ui.js';

// ---------- 存檔：全部放在這支手機的 localStorage，不上傳 ----------
// shortcut: localStorage 上限約 5MB，純文字紀錄夠用好幾年；之後要存照片再換 IndexedDB
const KEY = 'gym';
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { return null; }
  if (!raw) return null;
  try {
    const s = { ...C.fresh(), ...JSON.parse(raw) };
    addCustom(s.custom);
    // 忘記按結束：超過 3 小時沒動作就自動收尾
    const a = s.active, last = a && Math.max(a.start, ...a.sets.map(x => x.t || 0));
    if (a && !a.past && Date.now() - last > 3 * 36e5) { if (a.sets.length) s.sessions.push(close(a, last)); s.active = null; }
    return s;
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

const vibrate = p => navigator.vibrate?.(p);
let audio;
const beep = () => { if (!audio) return; for (const k of [0, .25]) { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; g.gain.value = .12; o.connect(g).connect(audio.destination); o.start(audio.currentTime + k); o.stop(audio.currentTime + k + .15); } };
const useTick = (ms, on = true) => { const [, f] = useState(0); useEffect(() => { if (!on) return; const t = setInterval(() => f(x => x + 1), ms); return () => clearInterval(t); }, [ms, on]); };
const mmss = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const setText = x => { const l = EX[x.ex]?.load; return l === 'min' ? `${x.reps} 分鐘` : l === 'sec' ? `${x.reps} 秒` : l === 'bw' && !x.kg ? `${x.reps} 下` : `${l === 'as' ? '輔助 ' : l === 'bw' ? '+' : ''}${x.kg} kg × ${x.reps}`; };
const UNIT = { kg: '公斤', db: '公斤（單支）', bw: '額外負重', as: '輔助公斤' };

// 用 canvas 跑低幀率像素動畫；draw(ctx, w, h, 秒)
function Pixels({ h, scale, minW, maxW, draw, deps, label }) {
  const ref = useRef();
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d', { willReadFrequently: true });
    let raf, last = -1e9, dirty = true;
    const fit = () => { if (!cv.clientWidth) return; const w = Math.max(minW, Math.min(maxW, Math.round(cv.clientWidth / scale))); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } dirty = true; };
    const ro = new ResizeObserver(fit); ro.observe(cv); fit();
    const loop = t => { raf = requestAnimationFrame(loop); if (document.hidden || !cv.clientWidth || (calm.matches ? !dirty : t - last < 120)) return;   // 看不到就不畫，省電
      last = t; dirty = false; draw(ctx, cv.width, h, calm.matches ? .4 : t / 1000); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, deps);
  return html`<canvas ref=${ref} role="img" aria-label=${label}></canvas>`;
}

function Stage({ st, crowd, p, cones }) {
  const grow = useMemo(() => C.body(st, p), [st]), gear = C.gearOf(cones), ncu = st.gyms[st.gym].crowd, people = ncu ? crowd.n : 0, open = !ncu || crowd.open;
  const cache = useRef({}), hour = new Date().getHours() + new Date().getMinutes() / 60;
  const text = !ncu ? st.gyms[st.gym].name : crowd.live === undefined && crowd.open ? (crowd.fail ? '讀不到人數' : '讀取中') : open ? `${crowd.word}` : crowd.day?.type === '閉館' ? '今天閉館' : '沒有開放';
  return html`<div class="scene">
    <${Pixels} h=${112} scale=${2.5} minW=${130} maxW=${320} deps=${[people, open, JSON.stringify(grow), gear.join()]} label=${`${st.name || '你的松鼠'}站在重訓室裡${people ? `，後面有 ${people} 個人` : ''}`}
      draw=${(ctx, w, h, t) => { const k = `${w},${open},${Math.floor(hour * 4)}`; if (cache.current.k !== k) cache.current = { k, bg: room(w, h, hour, open) }; scene(ctx, cache.current.bg, w, h, people, { x: Math.round(w * .56 - 37), g: grow, gear }, t); }} />
    <div class="board"><span>${ncu ? '重訓室現在' : '今天在'}</span>${ncu && html`<b class="num">${people ?? '--'}<small>人</small></b>`}<span>${text}</span></div>
  </div>
  <div class="bar"><div class="row between"><span class="px" style="font-size:22px">${st.name || '松鼠'} Lv.${p.level}</span><small>戰力 <b class="num">${p.power}</b></small></div>
    <${Barbell} v=${p.bar} label=${`離下一級 ${Math.round(p.bar * 100)}%`} /></div>`;
}

// iPhone 的主畫面版和 Safari 各存各的資料，所以要在開始之前就提醒
const SAFARI = navigator.standalone === false;

// ---------- 基地 ----------
function Home({ st, up, crowd, p, cones, go }) {
  const wk = C.monday(Date.now()), b = C.boss(st, wk), qs = C.quests(st, wk), next = C.GEAR.find(g => g[0] > cones), plan = C.plan(st, C.nextIndex(st), crowd.busy), ncu = st.gyms[st.gym].crowd;
  const today = st.sessions.some(s => C.ymd(s.start) === C.ymd());
  const tip = !ncu ? null : crowd.day?.type === '閉館' ? '運動中心今天閉館。' : !crowd.open ? '現在沒有開放。' : crowd.best && crowd.best.from - crowd.now > 20 ? `${C.hm(crowd.best.from)} 到 ${C.hm(crowd.best.to)} 比較空，大約 ${crowd.best.avg} 人。` : crowd.quiet ? '現在就很空，出發吧。離峰入場經驗值多 20%。' : crowd.busy ? '現在人多，課表已換成少排隊的版本。' : '';
  return html`
    ${!st.safe && (st.sessions.length > 0 || st.inbody.length > 0) && matchMedia('(pointer: coarse)').matches && !matchMedia('(display-mode: standalone)').matches && html`<section><div class="note">${SAFARI ? '你現在用的是 Safari 版，太久沒開紀錄可能會被清掉。先到「設定」匯出備份，把這頁加到主畫面，再從主畫面版匯入。' : '用瀏覽器選單的「安裝應用程式」加到主畫面，紀錄比較不會被清掉。'}<button class="link" onClick=${() => up(s => { s.safe = true; })}>知道了</button></div></section>`}
    <section>${tip && html`<p>${tip}</p>`}
      ${st.active ? html`<button class="btn big go" onClick=${() => go('train')}>回到訓練中</button>` : html`<button class="btn big" onClick=${() => go('train')}>${today ? '今天練過了，再看課表' : `今天練${plan.name}`}</button><p class="soft">${plan.items.length} 個動作，約 ${plan.mins} 分鐘。</p>`}
    </section>
    <section><h2>本週魔王</h2><${Fight} b=${b} /></section>
    <section><div class="row between"><h2>本週任務</h2><span class="px" style="color:#9A5B2C"><${Icon} n="cone" size=${18} /> ${cones}</span></div>
      <div>${qs.map(q => html`<div class=${`quest ${q.done ? 'done' : ''}`}><${Icon} n="cone" /><span>${q.text}</span><span class="num soft">${Math.min(q.now, q.goal)}/${q.goal}</span></div>`)}</div>
      <p class="soft">完成一項得 1 顆松果，打贏魔王得 2 顆。${next ? `再 ${next[0] - cones} 顆解鎖${next[2]}。` : '裝備全部解鎖了。'}</p></section>
    <section><h2>各部位等級</h2><div class="lv">${Object.keys(MUSCLES).map(m => html`<span>${MUSCLES[m]}</span><div class="meter"><i style=${`width:${C.levelBar(p.xp[m]) * 100}%`}></i></div><span class="num">Lv.${C.level(p.xp[m])}</span>`)}</div>
      <p class="soft">練哪裡，角色就長哪裡。${p.smm ? '' : html`起始體格要看 InBody，<button class="link" onClick=${() => go('body')}>現在登錄</button>。`}</p></section>`;
}
function Fight({ b, hit }) {
  const dead = !b.left;
  return html`<div class=${`fight ${hit ? 'hit' : ''}`} key=${hit?.t}>
    <${Pixels} h=${BOSS.h} scale=${104 / BOSS.w} minW=${BOSS.w} maxW=${BOSS.w} deps=${[b.kind, dead, hit?.t]} label=${BOSSES[b.kind]} draw=${(ctx, w, h, t) => { ctx.clearRect(0, 0, w, h); drawBoss(ctx, 0, 0, b.kind, dead ? 0 : t, dead); }} />
    <div><div class="row between wrap" style="gap:0 10px"><span class="px" style="font-size:22px">${dead ? `打贏${BOSSES[b.kind]}了` : BOSSES[b.kind]}</span><span class="num soft">${b.left.toLocaleString()} / ${b.hp.toLocaleString()}</span></div>
      <div class="meter hp" style="margin:6px 0"><i style=${`width:${b.left / b.hp * 100}%`}></i></div>
      <small>${b.first ? '重量 × 次數就是傷害。下週起，血量會是你最近平均的 1.05 倍。' : '血量是你最近幾週平均訓練量的 1.05 倍，打贏就代表有進步。'}</small></div>
    ${hit && html`<span class="pop">-${hit.n.toLocaleString()}</span>`}</div>`;
}

// ---------- 訓練 ----------
function Train(props) { return props.st.active ? html`<${Session} ...${props} />` : html`<${Plans} ...${props} />`; }

function Plans({ st, up, crowd, say, go }) {
  const n = SPLIT[st.days].length, [i, setI] = useState(() => C.nextIndex(st) % n), [busy, setBusy] = useState(null), [past, setPast] = useState(''), [open, setOpen] = useState(null);
  const lifts = useMemo(() => C.lifts(st), [st]), [pickLift, setLift] = useState(''), lift = lifts.includes(pickLift) ? pickLift : lifts[0];
  const gym = st.gyms[st.gym], few = busy ?? (gym.crowd && crowd.busy), p = C.plan(st, i, few);
  const start = (items, name, plan) => {
    audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.();
    navigator.storage?.persist?.();
    const old = past && past < C.ymd();
    up(s => { s.active = { start: old ? +new Date(past + 'T12:00') : Date.now(), past: !!old, gym: s.gym, plan, name, items, sets: [], cur: items[0]?.ex || null, crowd: !old && gym.crowd ? crowd.n ?? null : null, quiet: !old && gym.crowd && crowd.quiet, rest: null }; });
    scrollTo(0, 0);
  };
  return html`<section><h1>今天練什麼</h1>
      <div class="chips">${SPLIT[st.days].map((d, k) => html`<button class="chip" aria-pressed=${k === i} onClick=${() => setI(k)}>${d.name}</button>`)}</div>
      ${gym.crowd && crowd.n != null && html`<div class="row between wrap"><span>現在 ${crowd.n} 人，${crowd.word}。</span><button class="btn alt" onClick=${() => setBusy(!few)}>${few ? '改回一般課表' : '換成少排隊版'}</button></div>`}
      ${gym.crowd && !gym.ok && html`<p class="note">中大的器材清單只勾了官網看得到的，到現場請<button class="link" onClick=${() => go('more')}>勾一次</button>，課表會更準。</p>`}
      <div>${p.items.map(x => html`<div class="item" style="cursor:default"><b>${EX[x.ex].name}</b><span class="num">${x.sets} 組 × ${x.lo === x.hi ? x.lo : `${x.lo}–${x.hi}`} ${{ min: '分鐘', sec: '秒' }[EX[x.ex].load] || '下'}</span><small>${MUSCLES[EX[x.ex].main]}，${EQUIP[EX[x.ex].equip]}${x.rest ? `，休 ${x.rest} 秒` : ''}</small></div>`)}</div>
      <button class="btn big go" onClick=${() => start(p.items, p.name, i)}>開始${p.name}（約 ${p.mins} 分）</button>
      <div class="row between wrap"><button class="btn alt" onClick=${() => start([], '自由訓練', null)}>自己選動作</button>
        <label class="row" style="font-size:14px">補記過去 <input class="in" style="width:auto;padding:6px 8px" type="date" max=${C.ymd()} value=${past} onChange=${e => setPast(e.target.value)} /></label></div>
      ${past && past < C.ymd() && html`<p class="soft">接下來開始的訓練會記在 ${past}，不計休息時間。</p>`}
    </section>
    ${lifts.length > 0 && html`<section><div class="row between"><h2>進步曲線</h2><select class="in" style="width:auto;max-width:60%" aria-label="選動作" value=${lift} onChange=${e => setLift(e.target.value)}>${lifts.map(id => html`<option value=${id}>${EX[id].name}</option>`)}</select></div>
      <${Trend} key=${lift} name=${{ sec: '最長秒數', min: '最長分鐘' }[EX[lift].load] || '推估最大重量'} unit=${{ sec: '秒', min: '分' }[EX[lift].load] || 'kg'} points=${C.history(st, lift)} /><p class="soft">用每次最好的一組換算成「只做一下能舉多重」，不同次數也能比較。</p></section>`}
    <section><h2>紀錄</h2>${st.sessions.length ? html`<div class="log">${[...st.sessions].sort((a, b) => b.start - a.start).slice(0, 30).map(s => html`<div>
        <button class="item" aria-expanded=${open === s.start} onClick=${() => setOpen(open === s.start ? null : s.start)}><b>${C.ymd(s.start).slice(5)} ${s.name}</b><span class="num">${s.sets.length} 組</span><small>${st.gyms[s.gym]?.name || ''}${s.end ? `，${Math.round((s.end - s.start) / 6e4)} 分鐘` : ''}，總量 ${C.week({ ...st, sessions: [s], active: null }, C.monday(s.start)).volume.toLocaleString()}${s.quiet ? '，離峰加成' : ''}</small></button>
        ${open === s.start && html`<${Log} sets=${s.sets} /><button class="link" onClick=${() => confirm('刪掉這次紀錄？經驗值也會一起扣掉，不能復原。') && (up(x => { x.sessions = x.sessions.filter(y => y.start !== s.start); }), say('已刪除'))}>刪除這次紀錄</button>`}</div>`)}</div>` : html`<p class="soft">還沒有紀錄。開始第一次訓練，每完成一組按一下就好，休息時間會自動記。</p>`}</section>`;
}
const Log = ({ sets }) => { const by = {}; sets.forEach(x => (by[x.ex] ||= []).push(x)); return html`<table>${Object.entries(by).map(([id, v]) => html`<tr><th scope="row">${EX[id]?.name || '已刪除的動作'}</th><td class="num">${v.map(x => setText(x) + (x.rest ? `（休 ${x.rest} 秒）` : '')).join('、')}</td></tr>`)}</table>`; };

function Session({ st, up, say, p, setDone }) {
  const a = st.active, e = EX[a.cur], [hit, setHit] = useState(null), [sheet, setSheet] = useState(''), wk = C.monday(a.start);
  useTick(1000, !a.past);
  const mine = a.sets.filter(x => x.ex === a.cur), item = a.items.find(x => x.ex === a.cur), hint = useMemo(() => e && C.suggest(st, a.cur), [a.cur, a.start]);
  const [kg, setKg] = useState(0), [reps, setReps] = useState(10);
  useEffect(() => { if (!hint) return; const l = mine.at(-1); setKg(l ? l.kg : hint.kg); setReps(l ? l.reps : hint.reps); }, [a.cur]);
  const used = (Date.now() - a.start) / 1000, limit = st.gyms[a.gym].limit, left = limit * 60 - used;
  useEffect(() => { if (!a.past && limit && left < 600 && left > 0 && !a.warned) { up(s => { s.active.warned = true; }); vibrate([300, 150, 300]); say('剩 10 分鐘，做最後一個動作'); } }, [left < 600]);

  const swap = id => { up(s => { const x = s.active, k = x.items.findIndex(i => i.ex === x.cur); if (!x.sets.some(y => y.ex === x.cur) && k >= 0) x.items[k] = { ...x.items[k], ex: id, ...C.target(s, id) }; else if (!x.items.some(i => i.ex === id)) x.items.splice(k + 1, 0, { ex: id, sets: 3, ...C.target(s, id) }); x.cur = id; }); setSheet(''); };
  const done = () => {
    if (!kg && (e.load === 'kg' || e.load === 'db')) return say('先填重量');
    const now = Date.now(), prev = a.sets.at(-1), x = { ex: a.cur, kg: e.load === 'min' || e.load === 'sec' ? 0 : kg, reps, rest: null, t: a.past ? null : now };
    // 實際休息 = 兩次按「完成」的間隔，扣掉做這組的時間（一下約 3.5 秒）
    if (prev && !a.past) { const r = Math.round((now - prev.t) / 1000 - (e.load === 'min' ? reps * 60 : e.load === 'sec' ? reps : reps * 3.5)); if (r > 0 && r < 900) x.rest = r; }
    const old = C.best(st, a.cur), pr = old && C.strength(x, C.weightOf(st)) > old * 1.001, n = C.damage(x, C.weightOf(st)), full = item && mine.length + 1 >= item.sets;
    up(s => { const y = s.active; y.sets.push(x); y.rest = a.past || e.kind === 't' ? null : { from: now, sec: item?.rest || C.target(s, x.ex).rest }; if (full) { const nx = y.items.find(i => y.sets.filter(z => z.ex === i.ex).length < i.sets); if (nx) y.cur = nx.ex; } });
    setHit({ n, t: now }); vibrate(30);
    if (pr) say(`新紀錄！${e.name} ${setText(x)}`);
  };
  const finish = () => {
    if (!a.sets.length) { if (confirm('還沒記任何一組，要取消這次訓練嗎？')) up(s => { s.active = null; }); return; }
    const was = C.progress({ ...st, active: null }), s = close(a, Date.now());
    up(x => { x.sessions.push(s); x.active = null; });
    setDone({ s, was, now: p, boss: C.boss(st, wk) });
  };
  const rest = a.rest && a.rest.sec - (Date.now() - a.rest.from) / 1000;
  useEffect(() => { if (a.rest && rest <= 0 && rest > -4 && !a.rest.rang) { up(s => { if (s.active?.rest) s.active.rest.rang = true; }); vibrate([200, 100, 200]); beep(); } }, [rest <= 0]);

  return html`<section><div class="row between"><div><h1>${a.name}</h1><span class="num soft">${a.past ? `補記 ${C.ymd(a.start)}` : `${mmss(used)}${limit ? (left > 0 ? `，單次票剩 ${Math.ceil(left / 60)} 分` : '，已超過單次票時間') : ''}`}</span></div><button class="btn warn" onClick=${finish}>結束</button></div>
      <${Fight} b=${C.boss(st, wk)} hit=${hit} /></section>
    ${e && html`<section><div class="row between top"><div class="grow"><h2>${e.name}</h2><small>${MUSCLES[e.main]}${e.equip ? `，${EQUIP[e.equip]}` : ''}</small></div><button class="btn alt" onClick=${() => setSheet('swap')}>有人在用</button></div>
      ${hint.last.length > 0 && html`<p class="num">上次 ${hint.last.map(setText).join('、')}</p>`}${hint.why && !mine.length && html`<p class="soft">${hint.why}</p>`}
      ${mine.length > 0 && html`<ul class="sets">${mine.map((x, k) => html`<li><span class="soft">第 ${k + 1} 組</span><b class="num">${setText(x)}</b><small class="num">${x.rest ? `休 ${x.rest} 秒` : ''}</small><button class="link" aria-label=${`刪除第 ${k + 1} 組`} onClick=${() => up(s => { const all = s.active.sets, i = all.findIndex(y => y.t === x.t && y.ex === x.ex && y.kg === x.kg && y.reps === x.reps); all.splice(i, 1); })}>刪除</button></li>`)}</ul>`}
      <div class="steps" style=${UNIT[e.load] ? '' : 'grid-template-columns:1fr'}>${UNIT[e.load] && html`<${Step} label=${UNIT[e.load]} value=${kg} onChange=${setKg} step=${e.load === 'db' ? 1 : e.load === 'as' ? 5 : 2.5} />`}<${Step} label=${{ min: '分鐘', sec: '秒' }[e.load] || '次數'} value=${reps} onChange=${setReps} step=${e.load === 'sec' ? 5 : 1} min=${1} max=${999} /></div>
      <button class="btn big go" onClick=${done}>完成第 ${mine.length + 1} 組${item ? `（共 ${item.sets} 組）` : ''}</button></section>`}
    <section><div class="row between"><h2>今天的動作</h2><button class="btn alt" onClick=${() => setSheet('add')}>加動作</button></div>
      <div>${a.items.map(x => { const k = a.sets.filter(y => y.ex === x.ex).length; return html`<button class=${`item ${x.ex === a.cur ? 'on' : ''}`} onClick=${() => up(s => { s.active.cur = x.ex; })}><b>${EX[x.ex].name}</b><span class="num">${k}/${x.sets} 組</span></button>`; })}</div>${!a.items.length && html`<p class="soft">按「加動作」選第一個動作。</p>`}</section>
    ${a.rest && html`<div class=${`rest ${rest <= 0 ? 'over' : ''}`} role="timer"><i style=${`width:${Math.max(0, rest) / a.rest.sec * 100}%`}></i><div class="row"><span class="t num">${rest > 0 ? mmss(rest) : '上！'}</span><span class="grow" style="font-size:14px">${rest > 0 ? html`接著<br />${e?.name}` : html`已經休息<br />${mmss(a.rest.sec - rest)}`}</span><button class="btn" onClick=${() => up(s => { s.active.rest.sec += 15; s.active.rest.rang = false; s.rest[a.sets.at(-1).ex] = Math.min(600, s.active.rest.sec); })}>+15 秒</button><button class="btn" onClick=${() => up(s => { s.active.rest = null; })}>收起</button></div></div><div style="height:72px"></div>`}
    ${sheet === 'swap' && html`<${Sheet} title="換一個動作" onClose=${() => setSheet('')}><p class="soft">練同一個部位，這裡有的器材。效果差不多，換了不用擔心。</p><div>${C.swaps(st, a.cur).map(x => html`<button class="item" onClick=${() => swap(x.id)}><b>${x.name}</b><small>${EQUIP[x.equip] || '自訂動作'}</small></button>`)}</div><//>`}
    ${sheet === 'add' && html`<${Picker} st=${st} up=${up} onPick=${id => { up(s => { if (!s.active.items.some(i => i.ex === id)) s.active.items.push({ ex: id, sets: 3, ...C.target(s, id) }); s.active.cur = id; }); setSheet(''); }} onClose=${() => setSheet('')} />`}`;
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

function Done({ d, st, onClose }) {
  const ups = Object.keys(MUSCLES).filter(m => C.level(d.now.xp[m]) > C.level(d.was.xp[m])), gain = Math.round(d.now.total - d.was.total);
  const grow = useMemo(() => C.body(st), [st]), gear = C.gearOf(C.cones(st)), rests = d.s.sets.map(x => x.rest).filter(Boolean);
  return html`<${Sheet} title="今日戰報" onClose=${onClose}>
    <${Pixels} h=${96} scale=${2.5} minW=${130} maxW=${210} deps=${[]} label="角色慶祝" draw=${(ctx, w, h, t) => { const k = ctx.canvas; k.bg ||= room(w, h, 12); scene(ctx, k.bg, w, h, 0, { x: Math.round(w / 2 - HERO.w / 2), g: grow, gear }, t * 1.6); }} />
    <p class="px" style="font-size:22px">經驗值 +${gain}${d.s.quiet ? '（含離峰 20%）' : ''}</p>
    ${ups.length > 0 && html`<p><b>升級了：</b>${ups.map(m => `${MUSCLES[m]} Lv.${C.level(d.now.xp[m])}`).join('、')}</p>`}
    <table><tr><th scope="row">完成</th><td class="num">${d.s.sets.length} 組，${new Set(d.s.sets.map(x => x.ex)).size} 個動作${d.s.end ? `，${Math.round((d.s.end - d.s.start) / 6e4)} 分鐘` : ''}</td></tr>
      ${rests.length > 0 && html`<tr><th scope="row">平均休息</th><td class="num">${Math.round(rests.reduce((a, b) => a + b) / rests.length)} 秒</td></tr>`}
      <tr><th scope="row">魔王</th><td class="num">${d.boss.left ? `還剩 ${d.boss.left.toLocaleString()} 血` : '本週打贏了！'}</td></tr></table>
    <${Log} sets=${d.s.sets} /><p class="soft">記得補蛋白質，在「身體」可以記。</p><//>`;
}

// ---------- 人潮 ----------
function Crowd({ st, crowd }) {
  const { day, n, now, hist } = crowd, usual = day?.curve || [], open = crowd.open, ahead = open && n != null && usual.length ? usual.filter(p => p[0] >= now).map(p => [p[0], C.forecast(usual, n, now, p[0])]) : [];
  const today = [...(hist?.updated.startsWith(C.ymd()) ? hist.today : []), ...(n != null ? [[now, n]] : [])];
  return html`<section><h1>重訓室人潮</h1>
      <p class="px" style="font-size:22px">${!open ? (day?.type === '閉館' ? '今天閉館' : '現在沒有開放') : n == null ? (crowd.fail ? '讀不到即時人數' : '讀取中') : `現在 ${n} 人，${crowd.word}`}</p>
      ${crowd.best && html`<p>接下來最空的一小時是 <b>${C.hm(crowd.best.from)} 到 ${C.hm(crowd.best.to)}</b>，大約 ${crowd.best.avg} 人。</p>`}
      <${CrowdChart} today=${today} usual=${usual} ahead=${ahead} nowM=${now} live=${n} />
      ${usual.length > 0 ? html`<p class="soft">平常曲線是過去 ${day.n} 天（${day.type === '學期' ? '學期中' : day.type}）的中位數。</p>` : html`<p class="note">歷史資料還在收集${hist ? `，目前 ${hist.collected} 天` : ''}。同一種日子滿 2 天才會畫平常曲線和預測，在那之前先看即時人數。</p>`}
      ${(today.length > 0 || usual.length > 0) && html`<details><summary>看數字</summary><table><tr><th>時間</th><th>今天</th><th>預測</th><th>平常</th></tr>${Array.from({ length: 25 }, (_, i) => 540 + i * 30).map(m => { const f = (a, d = 15) => { const q = a.find(x => Math.abs(x[0] - m) < d); return q ? Math.round(q[1]) : ''; }; return html`<tr class="num"><td>${C.hm(m)}</td><td>${f(today)}</td><td>${f(ahead, 6)}</td><td>${f(usual, 6)}</td></tr>`; })}</table></details>`}</section>
    ${hist?.days?.some(d => d.curve.length) && html`<section><h2>這幾天什麼時候去</h2><div>${hist.days.filter(d => d.date >= C.ymd()).map(d => { const q = [['白天', 540, 1020], ['晚上', 1020, 1260]].map(([t, a, z]) => [t, C.quietest(d.curve, null, 0, a, z)]).filter(x => x[1]); return html`<div class="item" style="cursor:default"><b style="white-space:nowrap">${d.date.slice(5)}（${'日一二三四五六'[new Date(d.date + 'T12:00').getDay()]}）</b><span class="num" style="text-align:right">${d.type === '閉館' ? '閉館' : q.length ? q.map(([t, x]) => html`<span style="display:inline-block;margin-left:12px">${t} ${C.hm(x.from)}，${x.avg} 人</span>`) : '資料不夠'}</span></div>`; })}</div><p class="soft">白天和晚上各自最空的一小時，從幾點開始、大約幾人。</p></section>`}
    <section><h2>為什麼跟官網不一樣</h2><p>官網的數字大約每 5 分鐘才更新一次，而且只有「當下」。你走過去的那段時間剛好下課，人就變多了。這裡會多告訴你「等你到的時候」大概幾人。</p><p class="soft">人數來自<a href="https://pe.ncu.edu.tw/about/66.html" target="_blank" rel="noopener">體育室公開頁面</a>，這不是學校官方的 app。</p></section>`;
}

// ---------- 身體 ----------
function Body({ st, up, say }) {
  const goal = C.proteinGoal(st), key = C.ymd(), log = st.food[key]?.items || [], ate = log.reduce((a, b) => a + b.p, 0), en = C.energy(st), w = C.week(st, C.monday(Date.now()));
  const eat = (name, p) => up(s => { const f = (s.food[key] ||= { items: [] }); f.goal = C.proteinGoal(s); f.items.push({ name, p }); });
  const save = ev => {
    ev.preventDefault(); const f = Object.fromEntries(new FormData(ev.target)), n = k => (f[k] ? +f[k] : null), r = { date: f.date, ...Object.fromEntries(['kg', 'smm', 'pbf', 'bmr', 'arm', 'trunk', 'leg'].map(k => [k, n(k)])) };
    if (r.smm && r.smm >= r.kg * .7) return say('骨骼肌重看起來太高，檢查一下是不是填到除脂體重');
    const top = Math.max(0, ...st.inbody.map(i => i.smm || 0));
    up(s => { s.inbody = [...s.inbody.filter(i => i.date !== r.date), r].sort((a, b) => a.date.localeCompare(b.date)); });
    ev.target.reset(); say(r.smm > top ? `角色進化！戰力 +${Math.round((r.smm - top) * 10)}` : '已存好這次 InBody');
  };
  const own = ev => { ev.preventDefault(); const f = new FormData(ev.target); eat(f.get('n') || '其他', +f.get('p')); ev.target.reset(); };
  const num = (name, label, min, max, req) => html`<label class="f">${label}<input type="number" name=${name} step="0.1" min=${min} max=${max} required=${req} inputmode="decimal" /></label>`;
  return html`<section><h1>今天的蛋白質</h1>${goal ? html`<div class="row between"><span class="px" style="font-size:27.5px">${ate} / ${goal} g</span><span class="soft">${ate >= goal ? '達標' : `還差 ${goal - ate} g`}</span></div>
      <div class="meter"><i style=${`width:${Math.min(100, ate / goal * 100)}%`}></i></div>
      ${ate < goal && C.combo(goal - ate).length > 0 && html`<p>可以這樣補：${C.combo(goal - ate).join('、')}。</p>`}` : html`<p class="soft">先在下面登錄體重，就會算出每天要吃幾克。</p>`}
      <div class="chips">${FOODS.map(([n, p]) => html`<button class="chip" onClick=${() => eat(n, p)}>${n} +${p}</button>`)}</div>
      <form class="row" onSubmit=${own}><input class="in grow" name="n" maxlength="20" placeholder="其他食物" aria-label="食物名稱" /><input class="in" style="width:92px" name="p" type="number" min="1" max="200" required placeholder="克" aria-label="蛋白質克數" /><button class="btn alt">加入</button></form>
      ${log.length > 0 && html`<p class="soft">${log.map(i => `${i.name} ${i.p}g`).join('、')} <button class="link" onClick=${() => up(s => { s.food[key].items.pop(); })}>刪掉最後一筆</button></p>`}
      <details><summary>怎麼算的，熱量呢</summary>${goal && html`<p>體重 ${C.weightOf(st)} kg × 每公斤 ${st.perKg} g，分成 4 餐大約一餐 ${Math.round(goal / 4)} g。研究整理發現超過 1.6 g 之後，對增肌沒有更多幫助（Morton 2018）。倍數可以在「設定」改。</p>`}
        ${en ? html`<p>用 InBody 的基礎代謝和每週練 ${st.days} 天估算，維持體重約 ${en.keep.toLocaleString()} 大卡；你的目標「${C.GOALS[st.goal]}」大約吃 ${en.range.map(x => x.toLocaleString()).join('～')} 大卡。這是估計值，看兩三週的體重變化再調整。</p>` : html`<p>InBody 有填基礎代謝率，這裡就會估每天的熱量。</p>`}
        <p>食物的克數是約略值，以包裝標示為準。有腎臟病、懷孕、未成年或正在看診的人，請先問醫師或營養師。</p></details></section>
    <section><h2>這週各部位組數</h2><${SetBars} rows=${Object.keys(MUSCLES).filter(m => m !== 'cardio').map(m => ({ name: MUSCLES[m], n: w.sets[m] }))} /></section>
    <section><h2>登錄 InBody</h2><form class="grid2" onSubmit=${save}><label class="f full">日期<input type="date" name="date" max=${key} defaultValue=${key} required /></label>${num('kg', '體重 kg', 25, 250, true)}${num('smm', '骨骼肌重 kg', 5, 90)}${num('pbf', '體脂率 %', 2, 70)}${num('bmr', '基礎代謝率 kcal', 500, 5000)}<details class="full"><summary>部位肌肉分析（填了角色會更像你）</summary><div class="grid2">${num('arm', '上肢發達率 %', 40, 250)}${num('trunk', '軀幹發達率 %', 40, 250)}${num('leg', '下肢發達率 %', 40, 250)}</div><p class="soft">報告上每個部位旁邊的百分比，左右取平均就好。</p></details><button class="btn full">存起來</button></form></section>
    ${st.inbody.length > 0 && html`<section><h2>體態變化</h2>${[['kg', '體重', 'kg'], ['smm', '骨骼肌', 'kg'], ['pbf', '體脂率', '%']].map(([k, name, unit]) => { const pts = st.inbody.filter(i => i[k]).map(i => ({ d: i.date, v: i[k] })); return pts.length ? html`<${Trend} name=${name} unit=${unit} points=${pts} />` : null; })}
      <details><summary>看表格或刪除</summary><table><tr><th>日期</th><th>體重</th><th>骨骼肌</th><th>體脂</th><th></th></tr>${[...st.inbody].reverse().map(i => html`<tr class="num"><td>${i.date}</td><td>${i.kg}</td><td>${i.smm ?? ''}</td><td>${i.pbf ?? ''}</td><td><button class="link" onClick=${() => confirm(`刪掉 ${i.date} 的 InBody？`) && up(s => { s.inbody = s.inbody.filter(x => x.date !== i.date); })}>刪除</button></td></tr>`)}</table></details></section>`}`;
}

// ---------- 設定 ----------
const ASK = ['這週練得夠不夠？哪裡該加強？', '幫我排下週課表，只用我健身房有的器材', '我卡關的動作要怎麼突破？', '照我的蛋白質目標排一天三餐，用學餐和超商買得到的'];
function More({ st, up, crowd, say }) {
  const gym = st.gyms[st.gym], [q, setQ] = useState(ASK[0]), text = C.aiPrompt(st, q, gym.crowd ? crowd.n : null), set = (k, v) => up(s => { s[k] = v; });
  const copy = async () => { try { await navigator.clipboard.writeText(text); say('複製好了，貼到 ChatGPT、Gemini 或 Claude'); } catch { say('這個瀏覽器不能自動複製，展開下面的文字手動複製'); } };
  const out = () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify({ ...st, active: null })], { type: 'application/json' })), download: `gym-backup_${C.ymd()}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); set('backup', Date.now()); };
  const inn = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const s = C.readBackup(await f.text()); if (!confirm(`備份裡有 ${s.sessions.length} 次訓練、${s.inbody.length} 筆 InBody。要用它取代這支手機現在的紀錄嗎？`)) return; addCustom(s.custom); up(() => s); say('匯入完成'); } catch { say('讀不懂這個檔案，請選這個 app 匯出的備份'); } };
  const pick = (k, label, opts) => html`<label class="f">${label}<select value=${String(st[k])} onChange=${e => set(k, typeof st[k] === 'number' ? +e.target.value : e.target.value)}>${opts.map(([v, t]) => html`<option value=${String(v)}>${t}</option>`)}</select></label>`;
  return html`<section><h1>問 AI 教練</h1><p class="soft">會把你的 InBody、最近訓練和器材整理成一段文字，貼到任何 AI 都能用。不用帳號，也不會自動上傳。</p>
      <div class="chips">${ASK.map(a => html`<button class="chip" aria-pressed=${q === a} onClick=${() => setQ(a)}>${a}</button>`)}</div>
      <label class="f">想問什麼<textarea value=${q} maxlength="500" onInput=${e => setQ(e.target.value)}></textarea></label>
      <div class="row"><button class="btn grow" onClick=${copy}>複製給 AI</button>${navigator.share && html`<button class="btn alt" onClick=${() => navigator.share({ text }).catch(() => {})}>分享</button>`}</div>
      <details><summary>先看會複製什麼</summary><p style="white-space:pre-wrap;font-size:13px">${text}</p></details></section>
    <section><h2>課表設定</h2><div class="grid2">${pick('goal', '目標', Object.entries(C.GOALS))}${pick('days', '每週幾天', [1, 2, 3, 4, 5, 6].map(n => [n, `${n} 天`]))}${pick('minutes', '每次多久', [30, 45, 60, 75, 90, 120].map(n => [n, `${n} 分鐘`]))}${pick('exp', '重訓經驗', [[0, '剛開始'], [1, '半年以上']])}${pick('focus', '想加強', [['', '平均練'], ...Object.entries(MUSCLES).filter(([m]) => m !== 'cardio')])}${pick('perKg', '蛋白質（每公斤）', [1.2, 1.4, 1.6, 1.8, 2, 2.2].map(n => [n, `${n} g`]))}<label class="f full">角色名字<input defaultValue=${st.name} maxlength="12" onChange=${e => set('name', e.target.value.trim())} /></label></div></section>
    <section><h2>健身房</h2><div class="chips">${Object.entries(st.gyms).map(([id, g]) => html`<button class="chip" aria-pressed=${st.gym === id} onClick=${() => set('gym', id)}>${g.name}</button>`)}
        <button class="chip" onClick=${() => { const name = prompt('健身房名稱（例如：健身工廠中壢店）')?.trim().slice(0, 20); if (name) up(s => { const id = 'g' + Date.now().toString(36); s.gyms[id] = { name, equip: Object.keys(EQUIP), crowd: false, limit: 0, ok: true }; s.gym = id; }); }}>＋ 新增</button></div>
      <p class="soft">勾選${gym.name}有的器材，課表和「換動作」只會用這些。</p>
      <div class="chips">${Object.entries(EQUIP).map(([k, n]) => html`<label class="chip"><input type="checkbox" checked=${gym.equip.includes(k)} onChange=${e => up(s => { const g = s.gyms[s.gym]; g.equip = e.target.checked ? [...g.equip, k] : g.equip.filter(x => x !== k); g.ok = true; })} />${n}</label>`)}</div>
      <label class="f">入場時間限制（分鐘，0 = 不提醒）<input key=${st.gym} type="number" min="0" max="300" defaultValue=${gym.limit} onChange=${e => up(s => { s.gyms[s.gym].limit = Math.min(300, Math.max(0, +e.target.value || 0)); })} /></label>
      ${gym.crowd && html`<p class="soft">中大單次票是刷進場後一小時，超時要補票，所以預設 60 分鐘，剩 10 分鐘會提醒。</p>`}
      ${st.gym !== 'ncu' && html`<button class="link" onClick=${() => confirm(`刪掉「${gym.name}」？訓練紀錄會留著。`) && up(s => { delete s.gyms[s.gym]; s.gym = 'ncu'; })}>刪掉這間健身房</button>`}</section>
    <section><h2>備份</h2><p>紀錄只存在這支手機。換手機或清瀏覽器前，先匯出備份。${st.backup ? `上次備份：${C.ymd(st.backup)}。` : ''}</p>
      <div class="row wrap"><button class="btn alt" onClick=${out}>匯出備份</button><label class="btn alt" tabindex="0">匯入備份<input type="file" accept="application/json,.json" onChange=${inn} style="position:absolute;opacity:0;width:1px" /></label></div></section>
    <section><h2>規則怎麼來的</h2><p>每部位每週前 10 組拿滿經驗值，11 到 20 組一半，再多不加分。這是照美國運動醫學會 2026 年的建議設計的：每週 10 組以上增肌較好，用哪種器材差別不大。</p>
      <ul class="soft" style="font-size:13px"><li><a href="https://doi.org/10.1249/MSS.0000000000003897" target="_blank" rel="noopener">ACSM 2026 阻力訓練立場聲明</a></li><li><a href="https://doi.org/10.3389/fspor.2024.1429789" target="_blank" rel="noopener">Singer 2024 組間休息與增肌</a></li><li><a href="https://doi.org/10.1136/bjsports-2017-097608" target="_blank" rel="noopener">Morton 2018 蛋白質與重訓</a></li></ul></section>`;
}

function Hello({ onStart }) {
  const [days, setDays] = useState(2), [goal, setGoal] = useState('muscle'), [exp, setExp] = useState(0);
  const chips = (v, set, o) => html`<div class="chips">${o.map(([k, t]) => html`<button type="button" class="chip" aria-pressed=${v === k} onClick=${() => set(k)}>${t}</button>`)}</div>`;
  const g = Object.fromEntries(['chest', 'back', 'legs', 'shoulder', 'arms', 'core'].map(m => [m, .05]));
  return html`<div style="max-width:480px;margin:auto"><div class="scene"><${Pixels} h=${112} scale=${2.5} minW=${130} maxW=${200} deps=${[]} label="一隻還沒開始練的松鼠" draw=${(ctx, w, h, t) => { ctx.canvas.bg ||= room(w, h, 10); scene(ctx, ctx.canvas.bg, w, h, 6, { x: Math.round(w / 2 - 37), g, gear: [] }, t); }} /></div>
    <main><section><h1>鼠量級</h1><p>你練，牠壯。記下每一組，松鼠的那個部位就會長大。</p>
      ${SAFARI && html`<p class="note">iPhone 請先按 Safari 的「分享」，選「加入主畫面」，再從主畫面打開來開始。主畫面版和 Safari 的紀錄是分開存的。</p>`}
      <form class="block" style="padding:0" onSubmit=${e => { e.preventDefault(); onStart({ name: new FormData(e.target).get('name').trim(), days, goal, exp }); }}>
        <label class="f">幫牠取名字<input name="name" maxlength="12" placeholder="松鼠" autocomplete="off" /></label>
        <h3>一週想練幾天</h3>${chips(days, setDays, [1, 2, 3, 4, 5, 6].map(n => [n, `${n} 天`]))}
        <h3>目標</h3>${chips(goal, setGoal, Object.entries(C.GOALS))}
        <h3>重訓經驗</h3>${chips(exp, setExp, [[0, '剛開始'], [1, '半年以上']])}
        <button class="btn big">開始</button><p class="soft">資料只存在這支手機，不用註冊。</p></form></section></main></div>`;
}

// ---------- 外框 ----------
const TABS = [['home', '基地', Home], ['train', '訓練', Train], ['crowd', '人潮', Crowd], ['body', '身體', Body], ['more', '設定', More]];
function App() {
  const [st, setSt] = useState(load), [tab, setTab] = useState(() => (st?.active ? 'train' : TABS.some(t => t[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'home')), [msg, setMsg] = useState(''), [done, setDone] = useState(null), crowd = useCrowd(), timer = useRef();
  useEffect(() => { const f = e => e.key === KEY && setSt(load()); addEventListener('storage', f); return () => removeEventListener('storage', f); }, []);   // 另一個分頁改了就跟著更新，才不會互相蓋掉
  const say = t => { setMsg(t); clearTimeout(timer.current); timer.current = setTimeout(() => setMsg(''), 3500); };
  const up = fn => setSt(s => { const n = structuredClone(s), r = fn(n) || n; try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { setTimeout(() => say('存不進手機，請先到設定匯出備份')); } return r; });
  const go = t => { setTab(t); history.replaceState(null, '', '#' + t); scrollTo(0, 0); };
  const p = useMemo(() => st && C.progress(st), [st]), cones = useMemo(() => st && C.cones(st), [st]);
  // 訓練時保持螢幕亮著，休息倒數才會響
  useEffect(() => { if (!st?.active || st.active.past) return; let lock; const on = () => document.hidden || navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {}); on(); document.addEventListener('visibilitychange', on); return () => { document.removeEventListener('visibilitychange', on); lock?.release(); }; }, [!!st?.active]);
  if (!st) return html`<${Hello} onStart=${v => { const s = { ...C.fresh(), ...v }; up(() => s); }} />`;
  const View = TABS.find(t => t[0] === tab)[2];
  return html`<div class="page"><aside class=${`stage ${tab === 'home' ? '' : 'away'}`}><${Stage} st=${st} crowd=${crowd} p=${p} cones=${cones} /></aside>
      <main key=${tab}><${View} st=${st} up=${up} crowd=${crowd} p=${p} cones=${cones} go=${go} say=${say} setDone=${setDone} /></main></div>
    <nav class="tabs" aria-label="主選單">${TABS.map(([k, t]) => html`<button aria-current=${tab === k ? 'page' : null} onClick=${() => go(k)}><${Icon} n=${k} size=${22} />${t}${k === 'train' && st.active && html`<i title="訓練中"></i>`}</button>`)}</nav>
    ${done && html`<${Done} d=${done} st=${st} onClose=${() => { setDone(null); go('home'); }} />`}
    <div role="status">${msg && html`<div class="toast">${msg}</div>`}</div>`;
}
render(html`<${App} />`, document.getElementById('app'));
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
