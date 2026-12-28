// 純計算，不碰畫面，所以可以用 node --test 測。
import { BLOCKS, cellOf, HERE, HOMEY, inCity, inside, SEAT, shut } from './campus.js';
import { CAP, copies, homeAt, levelOf, primeOf, SIDES, sideOf, tries } from './duet.js';
import { GOODS } from './goods.js';
import { KINDS, rideOf } from './garage.js';
import { CELLS, isLuxe } from './luxe.js';
import { drawn, mine, small } from './prize.js';   // 兩個檔互相拿，只在函式裡用
import { begun, BOX, boxAt, pieces, PIECES, tokens } from './union.js';
import { FOE, FOES, GIANTS, ROTA, WORLDS, EX, LIST, MIX, MUSCLES, SAID, SPLIT, FOODS, EQUIP, NCU_EQUIP, PERIODS, STACK } from './data.js';

export const DAY = 864e5;
const two = n => String(n).padStart(2, '0');
// 在 LINE、IG、Dcard 這些 App 裡面打開的網頁不是真的瀏覽器，Google 不讓人登入。LINE 有網址參數可以自己跳出去，其他的要使用者按選單
export const boxed = (ua, alone) => (/ Line\//.test(ua) ? 'line' : /; wv\)|FBA[NV]\/|Instagram|Barcelona/.test(ua) || (/iPhone|iPad/.test(ua) && !/Safari\//.test(ua) && !alone) ? 'app' : '');
export const ymd = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
export const hm = m => `${two(Math.floor(m / 60))}:${two(Math.round(m) % 60)}`;
export const minuteOf = (t = Date.now()) => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
export const monday = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return +d; };
const round = (n, k = 1) => +(Math.round(n / k) * k).toFixed(2);
const sum = a => a.reduce((x, y) => x + y, 0);

export const fresh = () => ({
  v: 1, name: '', goal: 'muscle', days: 2, minutes: 60, exp: 0, focus: '', perKg: 1.6, fat: '', gym: 'ncu', since: Date.now(),
  gyms: { ncu: { name: '中大運動中心', equip: [...NCU_EQUIP], crowd: true, limit: 60, ok: false } },
  sessions: [], active: null, inbody: [], food: {}, custom: [], rest: {},
  classes: {}, exam: 'auto', easy: {}, wins: {}, eased: {}, online: false, tpl: [], hush: false, ai: false,
  town: { at: {}, into: {}, spot: {} }, own: {}, wear: { me: {}, pet: {}, ai: {} }, unseen: false, chat: false,
  steps: {}, diary: {}, met: {}, draw: {}, notes: {}, title: '', show: '', lead: '', theme: '',
  move: {}, aim: {},   // 健康 App 的活動時間、熱量、距離（哪一天），和三個圈的目標；步數一樣放在 steps
  swap: {}, chest: {}, world: {}, pots: {},   // 什麼時候用幾顆鑽石換了金幣、開過的寶箱、每週跟大家打贏世界魔王幾階段、花盆（寫法在 loot.js、life.js）
  ride: {},   // 松鼠鎮的交通換成哪一款：{ metro, rail, hsr, air, sta, hst: 代號，'' 是原本的樣子, off: 停在車庫的車 }（garage.js）
  play: {}, mum: false,   // 哪一天玩了幾秒（畫面開著、有在用才算）；mum：不讓朋友看回顧的那幾個總數
  know: {}, read: {}, meets: {}, paired: {}, visits: {}, login: {}, block: {},   // block：封鎖了誰（關係的代號 → 名字）。know：看過的觀念。login：哪幾天打開過（login.js）。聊天看到哪、約好的時間、一起練過的日子、哪天去過朋友的小鎮。lead：'pet' 就讓朋友看到狗
  // 步數、日記、拔起來的小隊、抽獎、每個動作的備註、稱號、展示的插圖
  cloud: false, owner: '',   // cloud：true 存到帳號，'no' 自己關掉的，false 還沒問過。owner：這份紀錄是哪個帳號的
});

// ---------- 訓練量 ----------
// 那天的體重：那天以前最近一筆；更早的日子就用第一筆。沒填過是 null，計算時先當 65 公斤
// 身體數值的欄位：[名稱, 單位, 最小, 最大]。arm、trunk、leg 是 InBody 的部位發達率，最後四個是皮尺量的圍度
export const BODY = { kg: ['體重', 'kg', 25, 300], smm: ['骨骼肌', 'kg', 5, 100], pbf: ['體脂率', '%', 2, 70], bmr: ['基礎代謝', 'kcal', 500, 5000], arm: ['上肢發達率', '%', 40, 250], trunk: ['軀幹發達率', '%', 40, 250], leg: ['下肢發達率', '%', 40, 250], waist: ['腰圍', 'cm', 40, 200], hip: ['臀圍', 'cm', 50, 200], bicep: ['手臂圍', 'cm', 15, 70], thigh: ['大腿圍', 'cm', 25, 110] };
export const bodyLines = (st, on = () => true) => ['kg', 'smm', 'pbf', 'waist', 'hip', 'bicep', 'thigh'].map(k => ({ k, name: BODY[k][0], unit: BODY[k][1], points: st.inbody.filter(i => i[k] && on(i)).map(i => ({ d: i.date, v: i[k] })) })).filter(x => x.points.length);
// 同一天再存一次：有填的換成新的，沒填的留著
export function putBody(st, rows) {
  for (const r of rows) { const old = st.inbody.find(i => i.date === r.date), x = Object.fromEntries(Object.entries(r).filter(([, v]) => v != null)); old ? Object.assign(old, x) : st.inbody.push({ smm: null, pbf: null, bmr: null, ...x }); }
  st.inbody.sort((a, b) => a.date.localeCompare(b.date));
}
export const bodyAt = (st, t = Date.now()) => (st.inbody.findLast(i => i.date <= ymd(t)) || st.inbody[0])?.kg ?? null;
export const weightAt = (st, t) => bodyAt(st, t) || 65;
export const weightOf = st => st.inbody.at(-1)?.kg || 65;
// 實際舉起多重。引體向上和撐體是整個身體；其他徒手動作大約是體重的 65%；輔助機插越重幫越多，所以是體重減掉輔助
const WHOLE = ['pullup', 'dip'];
const lifted = (s, bw) => ({ bw: bw * (WHOLE.includes(s.ex) ? 1 : .65) + s.kg, as: Math.max(bw - s.kg, 0) }[EX[s.ex].load] ?? s.kg);
// 一組造成的「傷害」= 重量 × 次數
export function damage(s, bw = 65) {
  const load = EX[s.ex]?.load;
  return load ? Math.round(({ db: s.kg * 2, sec: 5, min: 60 }[load] ?? lifted(s, bw)) * s.reps) : 0;
}
// 同一動作比強弱用（Epley 推估 1RM）
export function strength(s, bw = 65) { const load = EX[s.ex].load; return load === 'sec' || load === 'min' ? s.reps : lifted(s, bw) * (1 + s.reps / 30); }
// 一組寫成文字。add 是機器上的小加重（已經算在 kg 裡）；輔助機寫實際拉起來的重量，不知道體重就只寫輔助多少
export function setText(st, x) {
  const l = EX[x.ex]?.load, bw = l === 'as' ? bodyAt(st, x.start ?? x.t ?? undefined) : null;
  if (l === 'min' || l === 'sec') return `${x.reps} ${l === 'min' ? '分鐘' : '秒'}`;
  if (l === 'as') return bw ? `${round(Math.max(bw - x.kg, 0), .1)} kg × ${x.reps}（輔助 ${x.kg}）` : `輔助 ${x.kg} kg × ${x.reps}`;
  return l === 'bw' && !x.kg ? `${x.reps} 下` : `${l === 'bw' ? '+' : ''}${x.add ? `${round(x.kg - x.add, .01)}+${x.add}` : x.kg} kg × ${x.reps}`;
}
// 同一個動作的好幾組寫成一行，一樣重的只寫一次重量：「60 kg × 8、8、6，62.5 kg × 5」
export const setLine = (st, sets) => { const out = []; for (const x of sets) { const t = setText(st, x), [, head, n] = t.match(/^(.+ × )(\d+)$/) || [], was = out.at(-1); if (head && was?.head === head) was.text += `、${n}`; else out.push({ head, text: t }); } return out.map(o => o.text).join('，').replace(/ /g, '\u00A0'); };
export const all = st => (st.active ? [...st.sessions, st.active] : st.sessions).filter(s => s.sets.length).sort((a, b) => a.start - b.start);
export const setsOf = (st, ex) => all(st).flatMap(s => s.sets.filter(x => x.ex === ex).map(x => ({ ...x, start: s.start })));
// 進步曲線：每次訓練取最好的一組
export function history(st, ex) {
  const by = {};
  for (const s of setsOf(st, ex)) { const d = ymd(s.start); by[d] = Math.max(by[d] || 0, strength(s, weightAt(st, s.start))); }
  return Object.entries(by).map(([d, v]) => ({ d, v: Math.round(v * 10) / 10 }));
}
export const lifts = st => { const n = {}; for (const s of all(st)) for (const id of new Set(s.sets.map(x => x.ex))) if (EX[id]) n[id] = (n[id] || 0) + 1; return Object.keys(n).filter(id => n[id] > 1).sort((a, b) => n[b] - n[a]); };
// 這次訓練裡進步最多的動作，跟以前最好的那一組比。第一次做的不算，沒有破就是 null
export function topPr(st, s) {
  const bw = weightAt(st, s.start), top = sets => sets.reduce((a, b) => (!a || strength(b, bw) > strength(a, bw) ? b : a), null), old = all(st).filter(x => x.start < s.start).flatMap(x => x.sets); let win = null;
  for (const id of new Set(s.sets.map(x => x.ex))) { const was = EX[id] && top(old.filter(x => x.ex === id)), now = top(s.sets.filter(x => x.ex === id)), up = was ? strength(now, bw) / strength(was, bw) - 1 : 0; if (up > .001 && up > (win?.up || 0)) win = { id, was, now, up }; }
  return win;
}
export const best = (st, ex) => Math.max(0, ...setsOf(st, ex).map(s => strength(s, weightAt(st, s.start))));

// ---------- 經驗值 ----------
// 每部位每週前 10 組拿滿分、11~20 組一半、再多不加分（ACSM 2026：每週 ≥10 組增肌較好；不鼓勵硬操）
export const level = xp => 1 + Math.floor(Math.sqrt(xp / 25));
export const levelBar = xp => { const l = level(xp); return (xp - 25 * (l - 1) ** 2) / (25 * (2 * l - 1)); };
export function progress(st) {
  const xp = Object.fromEntries(Object.keys(MUSCLES).map(m => [m, 0])), raw = {};
  for (const s of all(st)) {
    const wk = monday(s.start), k = s.quiet ? 1.2 : 1;   // 離峰入場多 20%
    const add = (m, x) => { const key = wk + m, had = raw[key] || 0; raw[key] = had + x; xp[m] += (had < 100 ? x : had < 200 ? x / 2 : 0) * k; };
    for (const x of s.sets) {
      const e = EX[x.ex];
      if (!e) continue;
      add(e.main, e.load === 'min' ? x.reps * 2 / 3 : 10);
      e.also.forEach(m => add(m, 3));
    }
  }
  const total = sum(Object.values(xp)), smm = Math.max(0, ...st.inbody.map(i => i.smm || 0));
  return { xp, total, level: level(total / 3), bar: levelBar(total / 3), power: Math.round(smm * 10 + sum(Object.values(xp).map(level)) * 15), smm };
}
// 畫角色用：InBody 決定起始體格，訓練決定各部位長多大。體脂不影響角色，避免鼓勵過度減重
// 有填「部位肌肉發達率」就逐部位對應（80% 最瘦、120% 最壯），沒填就看整體骨骼肌率
export function body(st, p = progress(st)) {
  const clamp = x => Math.min(1, Math.max(0, x)), r = Math.max(0, ...st.inbody.map(i => i.smm / i.kg || 0)), base = r ? clamp((r - .34) / .16) : .2;
  const seg = st.inbody.findLast(i => i.arm || i.trunk || i.leg) || {}, born = m => { const v = seg[{ arms: 'arm', legs: 'leg' }[m] || 'trunk']; return v ? clamp((v - 80) / 40) : base; };
  return Object.fromEntries(['chest', 'back', 'legs', 'shoulder', 'arms', 'core'].map(m => [m, .35 * born(m) + .65 * (1 - Math.exp(-(level(p.xp[m]) - 1) / 7))]));
}

// ---------- 每週：任務、魔王 ----------
// 一次訓練搬了幾公斤。打魔王時有氧和撐住的秒數也換算成傷害；real：只算真的重量，給紀錄和圖表用
export const volume = (st, s, real) => { const bw = weightAt(st, s.start); return sum(s.sets.map(x => (real && /sec|min/.test(EX[x.ex]?.load) ? 0 : damage(x, bw)))); };
export const week = (st, wk) => span(st, wk, monday(wk + 7.5 * DAY));
function span(st, from, end, real) {
  const ss = all(st).filter(s => s.start >= from && s.start < end);
  const sets = Object.fromEntries(Object.keys(MUSCLES).map(m => [m, 0])), kg = { ...sets };
  for (const s of ss) { const bw = weightAt(st, s.start); for (const x of s.sets) if (EX[x.ex]) { sets[EX[x.ex].main]++; kg[EX[x.ex].main] += damage(x, bw); } }
  return {
    sets, kg, steps: sum(Object.entries(st.steps).filter(([d]) => { const t = +new Date(d + 'T12:00'); return t >= from && t < end; }).map(x => x[1])), visits: new Set(ss.map(s => ymd(s.start))).size, volume: sum(ss.map(s => volume(st, s, real))),
    protein: Object.entries(st.food).filter(([d, f]) => { const t = +new Date(d + 'T12:00'); return t >= from && t < end && f.goal && sum(f.items.map(i => i.p)) >= f.goal; }).length,
  };
}
// 要看很多週的時候，一次把每週都數好，不用每週重翻整份紀錄
export function weekly(st) {
  const by = {}, zeros = () => Object.fromEntries(Object.keys(MUSCLES).map(m => [m, 0])), none = () => ({ sets: zeros(), kg: zeros(), days: new Set(), visits: 0, volume: 0, protein: 0, steps: 0 }), at = t => (by[monday(t)] ||= none());
  for (const s of all(st)) { const w = at(s.start); w.visits = w.days.add(ymd(s.start)).size; w.volume += volume(st, s); const bw = weightAt(st, s.start); for (const x of s.sets) if (EX[x.ex]) { w.sets[EX[x.ex].main]++; w.kg[EX[x.ex].main] += damage(x, bw); } }
  for (const [d, f] of Object.entries(st.food)) if (f.goal && sum(f.items.map(i => i.p)) >= f.goal) at(d + 'T12:00').protein++;
  for (const [d, n] of Object.entries(st.steps)) at(d + 'T12:00').steps += n;
  const zero = none(); return wk => by[wk] || zero;
}
const before = (wk, n) => Array.from({ length: n }, (_, i) => monday(wk - (i + .5) * 7 * DAY));
// 魔王。打弱點多五成；蛋白質吃夠、走路、松鼠小隊也會幫忙打
// 從這一週開始改成連打：打贏一隻馬上換下一隻，一週最多五隻。以前的週照舊一週一隻，贏過的不會變成沒贏
export const CHAIN = +new Date(2026, 11, 21), LINK = [.26, .33, .41, .52, .65];   // 每隻的血是「平常一週再多一點」的幾成，前三隻加起來剛好一整份
export const lineup = wk => { const n = 5 * Math.round((wk - CHAIN) / (7 * DAY)) + ROTA.indexOf(FOES[Math.floor(CHAIN / (7 * DAY)) % 12].id); return LINK.map((_, i) => FOE[ROTA[(n + i) % ROTA.length]]); };   // 第一週的第一隻，就是原本那週的那隻
// 這週每一下照時間排好。弱點照「當時在打的那隻」算，所以要一下一下打
function blows(st, wk, full) {
  const end = monday(wk + 7.5 * DAY), out = [], at = d => { const t = +new Date(d + 'T23:00'); return t >= wk && t < end ? t : 0; }, ss = all(st).filter(s => s.start >= wk && s.start < end).sort((a, b) => a.start - b.start);
  if (ss.some(s => s.sets.length)) out.push({ t: ss[0].start, k: 'crew', n: full * .003 * Math.min(30, Object.keys(st.met).length) });   // 小隊只在你有來的那週才出手
  for (const s of ss) { const bw = weightAt(st, s.start); s.sets.forEach((x, i) => EX[x.ex] && out.push({ t: s.start + i, k: 'lift', n: damage(x, bw), part: EX[x.ex].main })); }
  for (const [d, f] of Object.entries(st.food)) if (at(d) && f.goal && sum(f.items.map(i => i.p)) >= f.goal) out.push({ t: at(d), k: 'food', n: full * .03 });
  let n = 0; const fives = () => Math.min(10, Math.floor(n / 5e3)); for (const [d, k] of Object.entries(st.steps).sort()) if (at(d)) { const was = fives(); n += k; if (fives() > was) out.push({ t: at(d) + 1, k: 'walk', n: full * .01 * (fives() - was) }); }
  return out.sort((a, b) => a.t - b.t);
}
const staged = (hit, hp, left) => (left ? Math.min(2, Math.floor(hit / hp * 3)) : 3);   // 血量分三段，每打掉一段掉一次金幣
// 回傳現在要打的那隻。list 是這週的每一隻，won 是打贏幾隻，no 是第幾隻
export function boss(st, wk, get = w => week(st, w)) {
  const past = before(wk, 8).map(w => get(w).volume).filter(v => v > 0).slice(0, 4);   // 最近 4 個有練的週，停練不會被懲罰
  const full = past.length ? Math.max(1500, round(sum(past) / past.length * (wk < CHAIN ? 1.05 : 1.15), 100)) : 3000, hp = st.easy[wk] ? full / 2 : full;
  if (wk >= CHAIN) {
    const list = lineup(wk).map((f, i) => ({ ...f, hp: round(hp * LINK[i], 10), hit: 0, by: { lift: 0, weak: 0, food: 0, walk: 0, crew: 0 } })); let i = 0;
    for (const b of blows(st, wk, hp)) for (let n = b.n; n > 0 && list[i];) { const f = list[i], x = b.k === 'lift' && b.part === f.weak ? 1.5 : 1, use = Math.min(n, (f.hp - f.hit) / x); f.by[b.k] += use; if (x > 1) f.by.weak += use / 2; f.hit += use * x; n -= use; if (f.hp - f.hit < .5) { f.hit = f.hp; i++; } }
    for (const f of list) { for (const k in f.by) f.by[k] = Math.round(f.by[k]); f.hit = Math.round(f.hit); f.left = f.hp - f.hit; f.stage = staged(f.hit, f.hp, f.left); }
    const no = Math.min(i, list.length - 1); return { ...list[no], list, won: i, no: no + 1, first: !past.length };
  }
  const w = get(wk), foe = FOES[Math.floor(wk / (7 * DAY)) % 12];
  const by = { lift: w.volume, weak: w.kg[foe.weak] / 2, food: hp * .03 * w.protein, walk: hp * .01 * Math.min(10, Math.floor(w.steps / 5e3)), crew: w.volume ? hp * .003 * Math.min(30, Object.keys(st.met).length) : 0 };
  for (const k in by) by[k] = Math.round(by[k]); const hit = sum(Object.values(by)), left = Math.max(0, Math.round(hp - hit));
  const b = { ...foe, hp, left, hit, by, stage: staged(hit, hp, left) }; return { ...b, list: [b], won: left ? 0 : 1, no: 1, first: !past.length };
}
// 大隻的名單變長以前的週，照當時的 6 隻輪：打贏過的不會換成別隻。之後再加新的，這一行也要多記一段
const nth = (list, n, wk) => { const m = wk < '2026-12-28' ? 6 : wk < '2027-01-04' ? 9 : wk < '2027-01-11' ? 12 : list.length; return list[(n % m + m) % m]; };
// 世界魔王：所有登入的人一起打，每週一隻，打滿三階段。比有沒有來、有沒有吃好和走路，不比重量，一個人一週最多 100 下
export const SWING = { day: 12, food: 4, walk: 2 };
export const swing = (st, wk, w = week(st, wk)) => Math.min(100, Math.min(5, w.visits) * SWING.day + w.protein * SWING.food + Math.min(6, Math.floor(w.steps / 7e3)) * SWING.walk);
export const LEAST = 10;   // 至少打 10 下才分得到寶箱
// now、was 是資料庫裡這週和上週的 {n 總共幾下, who 幾個人}。血量照上週的人數算，人多人少都打得完
export function worldBoss(wk, now, was) {
  const hp = 30 * Math.max(1, was?.who || 0), n = now?.n || 0, lv = Math.min(3, Math.floor(n / hp)), hit = lv > 2 ? hp : n - lv * hp;
  return { ...nth(WORLDS, Math.round((+new Date(wk + 'T00:00') - CHAIN) / (7 * DAY)) - 1, wk), hp, hit, left: hp - hit, n, lv, who: now?.who || 0, stage: staged(hit, hp, hp - hit) };
}
export function quests(st, wk, get = x => week(st, x)) {
  const w = get(wk), past = before(wk, 4).map(get), parts = ['legs', 'back', 'chest', 'shoulder', 'core', 'arms'];
  const weak = parts.reduce((a, b) => (sum(past.map(p => p.sets[b])) < sum(past.map(p => p.sets[a])) ? b : a));
  return [
    { text: '練 2 天', now: w.visits, goal: 2 },
    { text: `${MUSCLES[weak]}做滿 6 組（最近最少練）`, now: w.sets[weak], goal: 6 },
    { text: '蛋白質達標 3 天', now: w.protein, goal: 3 },
  ].map(q => ({ ...q, done: q.now >= q.goal }));
}
// 松果：舊版的點數。現在只留在名片裡，讓還沒更新的朋友看得到裝備，也用來換算舊裝備
export function cones(st, now = Date.now()) {
  const first = Math.min(monday(now), ...all(st).map(s => monday(s.start)), ...Object.keys(st.food).map(d => monday(d + 'T12:00')));
  const get = weekly(st); let n = Object.keys(st.wins).length * 2;   // 隊伍打贏的週
  for (let w = first; w <= monday(now); w = monday(w + 7.5 * DAY)) n += quests(st, w, get).filter(q => q.done).length + (boss(st, w, get).left ? 0 : 2);
  return n;
}

// ---------- 課表 ----------
export const GOALS = { muscle: '增肌', strength: '變強壯', cut: '減脂留肌肉', health: '維持健康' };
const REPS = { muscle: { c: [8, 12], i: [10, 15] }, strength: { c: [4, 6], i: [8, 12] }, cut: { c: [8, 12], i: [10, 15] }, health: { c: [10, 15], i: [10, 15] } };
// 休息：>60 秒略好、超過 90 秒差別不大（Singer 2024）；練力量才拉長到 3 分鐘
const REST = { strength: { c: 180, i: 90 } }, REST_DEFAULT = { c: 90, i: 75 };
export const target = (st, id) => {
  const e = EX[id];
  if (e.kind === 't') return { lo: 10, hi: 20, rest: 0 };
  if (e.load === 'sec') return { lo: 30, hi: 60, rest: st.rest[id] || 60 };
  const [lo, hi] = REPS[st.goal][e.kind];
  return { lo, hi, rest: st.rest[id] || (REST[st.goal] || REST_DEFAULT)[e.kind] };
};
const has = (gym, e) => gym.equip.includes(e.equip);
const FEW_QUEUES = ['db', 'mat', 'bar'];   // 人多時優先：不太需要排隊的器材
const TOO_EASY = ['pushup', 'bwsquat', 'bridge'], TOO_HARD = ['pullup', 'dip'];
export const planMinutes = items => 5 + sum(items.map(i => EX[i.ex].kind === 't' ? i.lo + 1 : 1.5 + i.sets * (40 + i.rest) / 60));

// 考試週模式：課表縮成 30 分鐘、魔王血量減半，習慣不會斷
export const examOn = (st, type) => st.exam === 'on' || (st.exam === 'auto' && type === '考試週');

// 照格子填動作。格子可以是動作模式（squat），或 [候選動作, 組數]：候選前面的優先，這間沒有的器材就換下一個
// busy：現場人多；exam：考試週；avoid：盡量不用的器材（有人在排隊）；only、ban、off、minutes：臨時改課表用，只用這些器材、完全不用、不練的部位、幾分鐘
function fill(st, slots, turn, { busy = false, exam = false, avoid = [], only = null, ban = [], off = [], minutes: most } = {}) {
  const minutes = most || (exam ? Math.min(30, st.minutes) : st.minutes);
  const gym = only ? { equip: only } : st.gyms[st.gym], used = new Set();
  const cost = e => (avoid.includes(e.equip) ? 200 : 0) + (busy && !FEW_QUEUES.includes(e.equip) ? 100 : 0) + LIST.indexOf(e) / 1000;
  const skip = (e, rank) => (TOO_EASY.includes(e.id) && (st.exp || !rank)) || (!st.exp && (e.equip === 'rack' || TOO_HARD.includes(e.id)));   // 有別的選擇就不排
  const run = LIST.find(e => e.kind === 't' && has(gym, e)), cardio = st.goal === 'cut' && minutes >= 50 && run ? 10 : 0;
  const items = [];
  for (const slot of slots) {
    const [ids, sets] = Array.isArray(slot) ? slot : [], rank = ids?.split(' '), every = (rank ? rank.map(id => EX[id]) : LIST.filter(e => e.pat === slot)).filter(e => has(gym, e) && !used.has(e.id) && !ban?.includes(e.equip) && !off?.includes(e.main)), good = every.filter(e => !skip(e, rank));
    const c = (good.length ? good : every).sort((a, b) => (rank ? cost(a) - cost(b) + (rank.indexOf(a.id) - rank.indexOf(b.id)) + (LIST.indexOf(b) - LIST.indexOf(a)) / 1000 : cost(a) - cost(b)));
    if (!c.length) continue;
    // 同一種動作在不同天輪流換；人多時只取不用排隊的；練力量固定做最重的那個
    const e = c[rank || busy || avoid.length || st.goal === 'strength' ? 0 : turn % Math.min(2, c.length)];
    used.add(e.id);
    items.push({ ex: e.id, sets: sets || 3 + (e.main === st.focus ? 1 : 0), ...target(st, e.id) });
  }
  while (planMinutes(items) > minutes - (cardio && cardio + 1) && items.length > 1) {
    const cut = items.findLast(i => i.sets > 2 && EX[i.ex].main !== st.focus) || items.findLast(i => i.sets > 2);   // 想加強的部位最後才砍
    cut ? cut.sets-- : items.pop();
  }
  if (cardio) items.push({ ex: run.id, sets: 1, lo: cardio, hi: cardio, rest: 0 });
  return { items, mins: Math.round(planMinutes(items)) };
}
// 照每週天數輪流的課表
export function plan(st, index, opts) { const split = SPLIT[st.days], n = ((index % split.length) + split.length) % split.length; return { index: n, name: split[n].name, ...fill(st, split[n].slots, n, opts) }; }
// 想練哪裡就點哪裡（MIX）。index 是 null：不影響照順序輪的那份
export const mix = (st, id, opts) => ({ index: null, name: MIX[id].name, ...fill(st, MIX[id].slots, 0, { ...opts, ...(MIX[id].only && { only: MIX[id].only }) }) });
export const nextIndex = st => { const s = all(st).filter(x => x.plan != null).at(-1); return s ? s.plan + 1 : 0; };

// 器材有人用時換什麼：先找同動作模式、不同器材，再找同部位
export function swaps(st, id) {
  const cur = EX[id], gym = st.gyms[st.gym];
  const rank = e => (e.pat === cur.pat ? 0 : 2) + (e.equip === cur.equip ? 1 : 0);
  return LIST.filter(e => e.id !== id && e.main === cur.main && (has(gym, e) || !e.equip)).sort((a, b) => rank(a) - rank(b)).slice(0, 6);
}
// 小加重：重量片旁邊的小插銷，推進去才算。預設照 SportsArt 說明書，上面那支 1.5、下面那支 3，兩支都推是 4.5；每間健身房可以改
export const addsOf = st => st.gyms[st.gym].adds || [1.5, 3];
const sums = a => [...new Set([0, ...a, round(sum(a), .01)])];
// 還能再做幾下（set.rir）：0 做不動了，4 是還有 4 下以上，沒填就沒有。剩 3 下以內的才算夠用力
export const hard = sets => { const r = sets.filter(x => x.rir != null); return { n: r.filter(x => x.rir < 4).length, all: r.length }; };
// 熱身：照今天的重量排，越接近正式組越少下。今天練過同一個部位就不用再熱；只給人照著做，不記進紀錄
export function warmup(st, id, kg) {
  const e = EX[id], did = st.active?.sets.some(x => EX[x.ex]?.main === e.main), bw = weightAt(st);
  if (did || !kg || !['kg', 'db', 'as'].includes(e.load)) return [];
  const step = STACK.includes(e.equip) || e.load === 'as' ? 5 : e.equip === 'db' ? 1 : 2.5, least = ['rack', 'smith'].includes(e.equip) ? 20 : step, out = [];
  for (const [part, reps] of e.kind === 'i' ? [[.6, 6]] : [[.4, 8], [.6, 5], [.8, 3]]) {
    const w = e.load === 'as' ? Math.min(round(bw * .9, 5), round(bw - (bw - kg) * part, 5)) : Math.max(least, round(kg * part, step));
    if ((e.load === 'as' ? w > kg : w < kg * .95) && out.at(-1)?.kg !== w) out.push({ kg: w, reps });
  }
  return out;
}
// 上次做得到就加一點；上次留太多力氣，就加快一點
export function suggest(st, id) {
  const e = EX[id], { lo, hi } = target(st, id), hist = setsOf(st, id).filter(s => s.start !== st.active?.start), t = hist.at(-1)?.start;
  const last = hist.filter(s => s.start === t);
  if (!last.length) return { kg: 0, add: 0, reps: lo, last, why: e.kind === 't' || e.load === 'sec' ? '' : '第一次做：挑一個做完還剩 2 下力氣的重量' };
  const { kg, add = 0 } = last.at(-1), top = last.every(s => s.reps >= hi);
  if (e.load === 'sec' || e.load === 'min') return { kg: 0, add: 0, reps: last.at(-1).reps, last, why: '' };
  const loose = last.at(-1).rir >= 4; if (!top) return { kg, add, reps: Math.min(hi, last.at(-1).reps + (loose ? 2 : 1)), last, why: loose ? '上次最後一組還能再做 4 下以上，太輕鬆了，這次多做 2 下' : `上次還沒每組都到 ${hi} 下，先用同重量` };
  const big = last.every(s => s.rir >= 3) ? 2 : 1, why = big > 1 ? '上次每組都到頂，還留很多力氣' : '上次每組都到頂';
  if (STACK.includes(e.equip)) {   // 先用小加重，用完才往下插一格（一片 5 公斤）。至少多 2%，不然差太少
    const [w, a] = [0, 5].flatMap(p => sums(addsOf(st)).map(a => [round(kg - add + p + a, .01), a])).sort((x, y) => x[0] - y[0]).find(([w]) => w - kg >= Math.max(1, kg * .02) * big) || [kg + 5, 0];
    return { kg: w, add: a, reps: lo, last, why: `${why}，加 ${round(w - kg, .01)} kg${a ? `（插 ${round(w - a, .01)}，小加重 ${a}）` : '（重量片往下插一格）'}` };
  }
  const step = (e.load === 'as' ? -5 : e.load === 'db' ? 1 : 2.5) * big;
  return { kg: Math.max(0, kg + step), add: 0, reps: lo, last, why: e.load === 'as' ? `${why}，輔助減 ${-step} kg` : `${why}，加 ${step} kg` };
}

// 停滯：三週前就做過、最近三週又練了至少 3 次，最好成績卻沒超過以前。處理過（eased）的四週內不再提醒
export function stalls(st, now = Date.now()) {
  const cut = ymd(now - 21 * DAY);
  return lifts(st).filter(id => {
    const h = EX[id].kind === 't' || now - (st.eased[id] || 0) < 28 * DAY ? [] : history(st, id), old = h.filter(x => x.d < cut), late = h.filter(x => x.d >= cut);
    return old.length > 0 && late.length >= 3 && Math.max(...late.map(x => x.v)) <= Math.max(...old.map(x => x.v));
  });
}
// 停滯時的兩條路：換動作，或把重量降一成重新往上加
export function unstick(st, id) {
  const kg = setsOf(st, id).at(-1).kg, step = STACK.includes(EX[id].equip) ? 5 : { db: 1, as: 5 }[EX[id].load] || 2.5;
  return { swap: swaps(st, id)[0], kg: kg && (EX[id].load === 'as' ? kg + 5 : Math.max(step, round(kg * .9, step))) };
}

// ---------- 自訂課表 ----------
export const fromTpl = (st, t) => t.items.filter(i => EX[i.ex]).map(i => ({ ex: i.ex, sets: i.sets, ...target(st, i.ex) }));

// ---------- 跟上次的自己比：同一份課表、同一個時間點，誰搬得多 ----------
export function ghost(st, now = Date.now()) {
  const a = st.active, old = a && !a.past && a.name !== '自由訓練' && all({ ...st, active: null }).findLast(s => s.name === a.name && s.sets.every(x => x.t));
  if (!old) return null;
  const vol = (s, sets = s.sets) => volume(st, { start: s.start, sets });
  return { date: ymd(old.start), mine: vol(a), his: vol(old, old.sets.filter(x => x.t - old.start <= now - a.start)), total: vol(old) };
}

// ---------- 隨手記：不用開始訓練，直接記一組。三小時內接著記，算同一次 ----------
export function jot(st, set, crowd = null, quiet = false, now = Date.now()) {
  let s = st.sessions.at(-1);
  if (!s || s.name !== '隨手記' || !(now - s.end < 3 * 36e5) || ymd(s.start) !== ymd(now)) st.sessions.push(s = { start: now, end: now, gym: st.gym, plan: null, name: '隨手記', crowd, quiet, sets: [] });
  s.sets.push({ ...set, rest: null, t: now }); s.end = now;
}

// ---------- 改紀錄：哪一天、哪一組都可以改 ----------
// 有練的日子，新的在前：[日期, 那天的每一次訓練]
export function days(st) { const by = new Map(); for (const s of all(st)) { const d = ymd(s.start); by.set(d, [...(by.get(d) || []), s]); } return [...by].reverse(); }
export const visit = (st, start) => (st.active?.start === start ? st.active : st.sessions.find(s => s.start === start));
export const setAt = (st, [start, i]) => visit(st, start)?.sets[i];
export const freeStart = (st, t) => { while (visit(st, t)) t += 1e3; return t; };   // 每次訓練用開始時間當代號，兩次一樣的話雲端合併會少一次
// 在某一天加一組。start 是哪一次訓練；沒指定就加在那天最後一次，那天沒有紀錄就開一次「補記」
export function addSet(st, day, x, { start, crowd, quiet, now = Date.now() } = {}) {
  const today = day === ymd(now), on = s => s && ymd(s.start) === day;
  let s = visit(st, start) || (on(st.active) && st.active) || (!today && st.sessions.findLast(on));
  if (!s && today) return jot(st, x, crowd, quiet, now);
  if (!s) st.sessions.push(s = { start: freeStart(st, +new Date(day + 'T12:00')), end: null, gym: st.gym, plan: null, name: '補記', crowd: null, quiet: false, sets: [] });
  const i = s.sets.findLastIndex(y => y.ex === x.ex); s.sets.splice(i < 0 ? s.sets.length : i + 1, 0, { ...x, rest: null, t: today ? now : null });   // 同一個動作排在一起
}
// 改一組，[哪一次, 第幾組]；x 是 null 就是刪掉，day 換了就搬到那天。刪到一組都不剩，那次訓練也拿掉
export function fixSet(st, [start, i], x, day = ymd(start)) {
  const s = visit(st, start), was = s?.sets[i]; if (!was) return;
  if (x && day === ymd(start)) { s.sets[i] = { ...x, rest: was.rest, t: was.t }; return; }
  s.sets.splice(i, 1); if (x) addSet(st, day, x); if (!s.sets.length && s !== st.active) st.sessions = st.sessions.filter(y => y !== s);
}
// 整次換到別天，幾點開始不變
export function moveVisit(st, start, day) { const s = visit(st, start), t = freeStart(st, +new Date(`${day}T${hm(minuteOf(start))}`) + start % 6e4), k = t - start; s.start = t; if (s.end) s.end += k; for (const x of s.sets) if (x.t) x.t += k; }
export const brief = sets => { const n = new Map(); for (const x of sets) n.set(x.ex, (n.get(x.ex) || 0) + 1); return [...n].map(([id, k]) => `${EX[id]?.name || '已刪除的動作'}${EX[id]?.kind === 't' ? '' : ` ${k} 組`}`).join('、'); };

// ---------- 松鼠鎮：一天練一個部位蓋一棟，蛋白質吃夠的日子長一棵樹，熱量剛剛好的日子開一間小館 ----------
// 存檔只記「蓋在第幾塊地」和「合成進哪一棟」，其他都從訓練紀錄算出來，所以刪掉紀錄，房子也會跟著不見
export const EATEN = { tree: '蛋白質吃夠', kcal: '熱量剛剛好' }, topOf = part => (homeAt(part) ? 8 : EATEN[part] || boxAt(part) ? 7 : 6);   // 第 6 級會發光；吃出來的比較好蓋，多一級。學生會館、畢聯會館、飛鼠號地面站只有抽獎拿得到；曜辰殿和令月閣到 8 級
export const fair = (k, goal) => goal > 0 && k >= goal * .6 && k <= goal * 1.05;   // 熱量剛剛好：沒有超過目標，也不是餓肚子或只記了一餐
const grade = n => (n >= 8 ? 3 : n >= 4 ? 2 : 1);   // 那天做 4 組直接 2 級、8 組直接 3 級
function deeds(st) {
  const by = {}, goal = proteinGoal(st), want = macros(st)?.k, today = ymd(), { at, into } = st.town;
  for (const s of all(st)) for (const x of s.sets) { const e = EX[x.ex]; if (e) { const k = `${ymd(s.start)}|${e.main}`; by[k] = (by[k] || 0) + (e.load === 'min' ? x.reps / 7 : 1); } }
  // 種下去的樹會留著：之後體重變了、目標提高，也不會回頭砍掉
  for (const [d, f] of Object.entries(st.food)) { const e = intake(f.items), keep = k => f.items.length && (k in at || k in into), k = `${d}|tree`, q = `${d}|kcal`; if ((goal && e.p >= goal) || keep(k)) by[k] = 1; if (d < today && (fair(e.k, want) || keep(q))) by[q] = 1; }   // 熱量要等那天過完才算數
  Object.keys(BOX).forEach((m, i) => { for (const n of pieces(st, m)) by[`2000-0${i + 1}-${String(n).padStart(2, '0')}|${BOX[m].house}`] = PIECES[n - 1]; });   // 沒有日期的東西，用哪一台、第幾輪當日期
  Object.keys(SIDES).forEach((s, i) => { const n = copies(st, s); if (n) by[`2001-0${i + 1}-01|${SIDES[s].house}`] = n; });   // 石破花開的房子一池只有一棟，抽到幾份就疊幾份
  return by;
}
// 裝飾同一種可以有好幾個，第二個以後的代號後面加號碼：deco|fl11、deco|fl11|2
export const decos = st => { const { more } = drawn(st); return [...mine(st)].filter(small).flatMap(id => Array.from({ length: 1 + (more[id]?.length || 0) - (st.melt?.[id] || 0) }, (_, i) => { const k = `deco|${id}${i ? `|${i + 1}` : ''}`; return { k, deco: id, at: st.town.at[k] }; })); };
export const lands = st => [...mine(st)].filter(id => GOODS[id]?.slot === 'land');
export function town(st) {
  const by = deeds(st), { at, into } = st.town, out = {};
  for (const k in by) {
    let r = k; for (let i = 0; i < 99 && by[into[r]]; i++) r = into[r];
    const b = out[r] ||= { k: r, part: r.split('|')[1], at: at[r], n: 0, from: [] };
    b.n += boxAt(b.part) || homeAt(b.part) ? by[k] : 2 ** (grade(by[k]) - 1); b.from.push([k.split('|')[0], Math.ceil(by[k])]);
  }
  return Object.values(out).map(b => ({ ...b, lv: homeAt(b.part) ? levelOf(b.n) : Math.min(topOf(b.part), 1 + Math.floor(Math.log2(b.n))), from: b.from.sort() })).sort((a, b) => a.k.localeCompare(b.k));
}
// 舊的存檔沒有分助理：以前陪在旁邊的那隻，就是現在的 AI 助理；牠已經去代表你的話，換阿鐵來
const helper = st => (st.lead ? {} : { ...st.wear.pet });
// 新蓋的分到最近的空地；紀錄刪掉的，把地空出來；兩台裝置合併後撞在同一塊地的，後面那棟換地方
const TWINS = { wheel: 'flmwh', claw: 'pawgl', holo: 'holob', cotto: 'cottn', kbell: 'kbelb' };
export function settle(st) {
  st.sessions.sort((a, b) => a.start - b.start); st.wear.ai ||= helper(st);
  st.coined ||= { union: tokens(st).paid, ...Object.fromEntries(Object.keys(st.draw).filter(sideOf).map(k => [k, tries(st, k).paid])) };   // 改價錢以前付錢抽了幾次，只記這一次，那幾次照舊價算
  st.coined.begun ??= begun(st); st.melt ||= Object.fromEntries(Object.entries(drawn(st).more).map(([id, l]) => [id, l.length]));   // 扭蛋的鑽石調低那一次、裝飾改成可以放很多個那一次：已經領到的鑽石都不變
  st.prime ||= primeOf(st);   // 石破花開改規則那一次補送的原色版，也只看這一次
  const t = st.town; t.spot ||= {}; if (!t.star) { for (const id of Object.keys(SEAT)) delete t.spot[id]; t.star = 1; }   // 天文台蓋好那一次，把已經有的星宮都搬過去；之後自己搬走的不動
  // 地圖重排那一次：校園裡的都不動（沒拖過的照以前的順序補滿校園空位，先記下來）；散在校外的，地標回到台灣模型園區自己的位子，大型建築照順序排進松果新城
  if (!t.isle) {
    const at = v => v.split(',').map(Number), here = id => t.spot[id] && inside(...at(t.spot[id])), full = new Set(Object.keys(t.spot).filter(here).map(id => t.spot[id])), city = BLOCKS.filter(b => inCity(...b)); for (const id in HERE) if (!t.spot[id]) full.add(HERE[id].join());
    const room = BLOCKS.filter(b => inside(...b) && !full.has(b.join())); for (const id of lands(st)) if (!here(id) && (t.spot[id] || !SEAT[id])) { const to = (t.spot[id] ? city : room.length ? room : city).shift(); if (to) t.spot[id] = to.join(); }
    for (const id of Object.keys(t.spot)) if (!inside(...at(t.spot[id])) && !GOODS[id]) delete t.spot[id]; t.isle = 1;
  }
  // 有五件穿戴的以前跟建築共用代號，買一個會兩個都有。拆開那一次兩個都留著：付過的算在穿戴的那件，另一件記 2，就是送的
  if (!t.twin) { for (const [a, b] of Object.entries(TWINS)) { const drawn = Object.values(st.draw).some(l => Object.values(l).includes(a)); if (st.own[a] || drawn) { st.own[b] = st.own[a] || 2; if (st.own[a]) st.own[a] = 2; } for (const w of Object.values(st.wear)) for (const k in w) if (typeof w[k] === 'string' && w[k].startsWith(`${a}.`)) w[k] = w[k].replace(a, b); } t.twin = 1; }
  for (const id of drawn(st).got) if (/^(vip|mate)\d\d$/.test(id)) st.met[id] ||= ymd();   // 抽到的小隊成員，直接加入
  const list = [...town(st), ...decos(st)], here = new Set(list.map(b => b.k)), by = deeds(st), used = new Set();
  for (const k in t.at) here.has(k) && !used.has(t.at[k]) && !shut(t.at[k]) ? used.add(t.at[k]) : delete t.at[k];   // shut：後來變成大道或圓環的地，另外找地方
  for (const k in t.into) if (!by[k] || !by[t.into[k]]) delete t.into[k];
  let n = 0; const big = new Set(Object.values(t.spot));
  for (const b of list) if (t.at[b.k] == null) { while (used.has(n) || (n >= HOMEY && (big.has(cellOf(n)) || shut(n)))) n++; used.add(n); t.at[b.k] = n; }
  return st;
}
export const twins = (list, b) => (b.lv < topOf(b.part) ? list.filter(x => x.k !== b.k && x.part === b.part && x.lv === b.lv) : []);
// b 併進 a：兩棟一樣的變成一棟高一級的
export function merge(st, a, b) { const list = town(st), x = list.find(y => y.k === a); if (!x || !twins(list, x).some(y => y.k === b)) return false; st.town.into[b] = a; delete st.town.at[b]; return true; }
export function mergeAll(st) { let n = 0; for (let go = true; go;) { go = false; const list = town(st); for (const a of list) { const b = twins(list, a)[0]; if (b) { merge(st, a.k, b.k); n++; go = true; break; } } } return n; }
export function split(st, k) { const b = town(st).find(x => x.k === k); for (const [d] of b.from) delete st.town.into[`${d}|${b.part}`]; settle(st); }
export function move(st, k, lot) { const t = st.town.at, other = Object.keys(t).find(x => t[x] === lot); if (other) t[other] = t[k]; t[k] = lot; }   // 有人住就交換

// ---------- 用說的記一組 ----------
const NUM = '零一二三四五六七八九';
function chinese(s) {   // 六十二點五、兩百、一百二、六零
  const [a, b = ''] = s.split('點'), dec = [...b].map(c => NUM.indexOf(c)).join('');
  if (/^[零一二三四五六七八九]{2,}$/.test(a)) return +`${[...a].map(c => NUM.indexOf(c)).join('')}.${dec || 0}`;
  let n = 0, d = 0, unit = 1;
  for (const c of a) { if (c === '百' || c === '十') { unit = c === '百' ? 100 : 10; n += (d || 1) * unit; d = 0; } else d = NUM.indexOf(c); }
  return +`${n + (unit === 100 && !a.includes('零') ? d * 10 : d)}.${dec || 0}`;
}
// 「六十公斤八下」「22.5公斤半…」「100磅10下」「30秒」→ { kg, reps }；聽不懂就是 null
export function parseSet(text) {
  const t = digits(text.replace(/\s/g, ''));
  const kg = t.match(/(\d+(?:\.\d+)?)(公斤|kg|k)/), reps = t.replace(kg?.[0] || '', ' ').match(/(\d+)(下|次|個|遍|秒|分)/), bare = kg || reps ? null : t.match(/^(\d+(?:\.\d+)?)[x*乘,、](\d+)$/);
  const out = { kg: kg ? +kg[1] : bare ? +bare[1] : null, reps: reps ? +reps[1] : bare ? +bare[2] : null };
  return (out.kg == null && out.reps == null) || out.kg > 600 || out.reps > 999 || out.reps === 0 ? null : out;
}

// 數字和單位統一：國字變數字、全形變半形、磅換公斤。sp：國字數字前後要不要留空白（整句用，「60三組」才不會黏成 603）
const digits = (t, sp = '') => t.normalize('NFKC').toLowerCase().replace(/左右|大概|大約/g, '').replace(/兩/g, '二').replace(/〇/g, '零').replace(/[零一二三四五六七八九十百]+(點[零一二三四五六七八九]+)?/g, m => `${sp}${chinese(m)}${sp}`)
  .replace(/(\d+)\s*(公斤|kg|k)\s*半/g, (_, n) => `${+n + .5}公斤`).replace(/(\d+(?:\.\d+)?)\s*(磅|lbs?)/g, (_, n) => `${round(n * .4536, .5)}公斤`)
  .replace(/(\d+)\s*個?\s*半\s*(小時|鐘頭)/g, (_, n) => `${n * 60 + 30}分`).replace(/半\s*個?\s*(小時|鐘頭)/g, '30分').replace(/(\d+)\s*個?\s*(小時|鐘頭)(半)?/g, (_, n, u, h) => `${n * 60 + (h ? 30 : 0)}分`);
// 一句話裡提到哪些動作：從左到右，同一個位置取最長的名字
const tight = t => t.normalize('NFKC').toLowerCase().replace(/(?<=[\p{L}])\s+(?=\p{Script=Han})/gu, '');
export function spot(text) {
  const names = [...LIST.map(e => [tight(e.name).replace(/\s/g, ''), [e.id]]), ...SAID].sort((a, b) => b[0].length - a[0].length), out = [];
  for (let i = 0; i < text.length;) { const hit = names.find(([n]) => text.startsWith(n, i)); if (hit) out.push({ ids: hit[1], at: i, end: i += hit[0].length }); else i++; }
  return out;
}
// 同一個說法可能是好幾種動作（「划船」）：先挑你常做的、這間有器材的；有講重量就避開差太多的
function pick(st, ids, kg = 0) {
  const gym = st.gyms[st.gym], score = (id, i) => { const e = EX[id], old = st.sessions.flatMap(s => s.sets.filter(x => x.ex === id)), top = Math.max(0, ...old.map(x => x.kg || 0)), odd = kg && (top ? kg > top * 1.7 || kg < top * .3 : e.load === 'db' && kg > 40); return Math.min(99, old.length) * 10 + (!e.equip || has(gym, e) ? 9 : 0) - i - (odd ? 1e3 : 0); };
  return ids.map((id, i) => [id, score(id, i)]).sort((a, b) => b[1] - a[1])[0][0];
}
// 一個動作後面那串數字 → 每一組。「60公斤三組八下」「80x5x3」「60 8 8 6」「60公斤8下兩組 70公斤5下」
function setsIn(text, e) {
  const load = e.load, time = load === 'min' || load === 'sec', groups = [], open = kg => { groups.push({ kg, reps: [], sets: null }); return groups.at(-1); };
  let g = null, t = digits(text, ' '); const extra = {};
  if (STACK.includes(e.equip)) t = t.replace(/(\d+(?:\.\d+)?)\s*(?:公斤|kg)?\s*[+加]\s*(\d(?:\.\d+)?)\s*(?:公斤|kg)?(?![\d.下次])/g, (_, a, b) => { const w = round(+a + +b, .01); extra[w] = +b; return ` ${w}公斤 `; });   // 「40 加 1.5」：插 40，小加重 1.5
  // 重量×次數×組數；兩個數字的，前面大的當重量，不然就是幾組乘幾下
  t = t.replace(/(\d+(?:\.\d+)?)\s*(?:公斤|kg)?\s*[x*×乘]\s*(\d+)\s*(?:下|次)?\s*[x*×乘]\s*(\d+)\s*組?/g, (_, a, b, c) => ` ${a}公斤 ${+b > 6 || +c > 6 ? Math.max(b, c) : b}下 ${+b > 6 || +c > 6 ? Math.min(b, c) : c}組 `)
    .replace(/(\d+(?:\.\d+)?)\s*(公斤|kg)?\s*[x*×乘]\s*(\d+)\s*(?:下|次)?/g, (_, a, u, b) => (!time && load !== 'bw' && (u || +a > 12) ? ` ${a}公斤 ${b}下 ` : ` ${Math.min(a, b)}組 ${Math.max(a, b)}下 `));
  for (const [, v, u = ''] of t.matchAll(/(\d+(?:\.\d+)?)\s*(公斤|kg|k(?![a-z])|組|下|次|個|遍|秒|分鐘|分)?/g)) {
    let n = +v;
    if (/公斤|k/.test(u)) { if (!g || g.kg != null) g = open(n); else g.kg = n; }
    else if (u === '組') {
      if (n > 20) { const s = n % 10; g = open((n - s) / (n > 99 ? 10 : 1)); n = s; }   // 「六十三組」是 60 公斤做 3 組
      if (!g) g = open(null); else if (g.sets != null) g = open(g.kg); g.sets = n;
    } else {
      if (!u && !time && load !== 'bw' && (!g || (g.kg == null && !g.reps.length))) { if (g) g.kg = n; else g = open(n); continue; }   // 沒講單位的第一個數字是重量
      if (load === 'sec' && u[0] === '分') n *= 60; if (load === 'min' && u === '秒') continue;
      (g ||= open(null)).reps.push(n);
    }
  }
  return groups.flatMap(({ kg, reps, sets }) => (reps.length && sets !== 0 && (sets || 1) <= 20 && (kg || 0) <= 600 && reps.every(r => r > 0 && r < 1000) ? Array.from({ length: sets || reps.length }, (_, i) => ({ kg: time ? 0 : kg, reps: Math.round(reps[Math.min(i, reps.length - 1)]), ...(extra[kg] && { add: extra[kg] }) })) : []));
}
// 一句話記整次：「臥推 60 三組八下，划船 50 三組十下」→ [{ ex, sets }]。沒講重量就帶上次的，guess 是 true；同一個說法還有別的可能就放在 alt；一個都讀不到就是空的
export function parseLog(st, text) {
  const t = tight(text), found = spot(t), parts = [];
  // 一小段只講一個動作的，數字放前面放後面都算它的；沒講動作的小段算前一個的
  let from = 0; for (const c of [...t.split(/(?<=[，,。;；\n]|然後|接著|再來|還有)/)]) { const to = from + c.length, here = found.filter(f => f.at >= from && f.at < to); if (here.length === 1) parts.push([here[0].ids, `${t.slice(from, here[0].at)} ${t.slice(here[0].end, to)}`]); else if (here.length) here.forEach((f, i) => parts.push([f.ids, t.slice(f.end, here[i + 1]?.at ?? to)])); else if (parts.length) parts.at(-1)[1] += ` ${c}`; from = to; }
  const out = [];
  for (let [ids, s] of parts) {
    if (ids[0] === 'rower' && /公斤|kg|下|組/.test(s)) ids = ['rowm'];   // 「划船機」有公斤的是重訓那台
    const first = pick(st, ids), rough = setsIn(s, EX[first]), ex = pick(st, ids, Math.max(0, ...rough.map(x => x.kg || 0))), e = EX[ex], sets = e.load === EX[first].load ? rough : setsIn(s, e); if (!sets.length) continue;
    const guess = sets.some(x => x.kg == null) && e.load !== 'bw', last = guess ? suggest(st, ex).last.at(-1)?.kg || 0 : 0, was = out.find(o => o.ex === ex), full = sets.map(x => ({ ...x, kg: x.kg ?? last }));
    was ? was.sets.push(...full) : out.push({ ex, sets: full, ...(guess && { guess }), ...(ids.length > 1 && { alt: ids }) });
  }
  return out;
}
// 句子裡講的是哪一天：昨天、前天，其他都當今天
export const daysAgo = t => (/前天/.test(t) ? 2 : /昨天|昨晚/.test(t) ? 1 : 0);
// 整次一起記：正在訓練就加進去；講昨天的補成昨天；其他跟右下角的 ＋ 一樣算在今天
export function logAll(st, list, ago = 0, crowd = null, quiet = false, now = Date.now()) {
  const sets = list.flatMap(o => o.sets.map(x => ({ ex: o.ex, kg: x.kg || 0, reps: x.reps, ...(x.add && x.add < x.kg && { add: x.add }) })));
  if (ago) st.sessions.push({ start: freeStart(st, +new Date(ymd(now - ago * DAY) + 'T12:00')), end: null, gym: st.gym, plan: null, name: '補記', crowd: null, quiet: false, sets: sets.map(x => ({ ...x, rest: null, t: null })) });
  else if (st.active && !st.active.past) { st.active.sets.push(...sets.map(x => ({ ...x, rest: null, t: now }))); for (const o of list) if (!st.active.items.some(i => i.ex === o.ex)) st.active.items.push({ ex: o.ex, sets: o.sets.length, ...target(st, o.ex) }); }
  else for (const x of sets) jot(st, x, crowd, quiet, now);
}

// 臨時改課表：「今天只有 30 分鐘和啞鈴」「不想練腿」「沒有槓鈴」→ 條件；一樣都沒聽到就是 null
const GEAR = { db: /啞鈴/, rack: /槓鈴|臥推架|深蹲架/, smith: /史密斯/, cable: /滑輪機|繩索|cable|龍門/, bar: /單槓|雙槓/, mat: /徒手|沒有?器材|瑜珈墊|瑜伽墊|地板/, band: /彈力(帶|繩|圈)|阻力帶/, lat: /下拉機/, row: /划船機/, chest: /胸推機/, fly: /蝴蝶機/, shoulder: /肩推機/, legpress: /腿推機/, legext: /腿伸展機/, legcurl: /腿彎舉機/, assist: /輔助(引體|雙槓|撐體|訓練|機)/, tread: /跑步機/, bike: /飛輪|健身車/ };
const WANT = [['upper', /上半身|上身/], ['lower', /下半身|下身/], ['two', /全身/], ['glute', /臀|屁股|腿後/], ['quad', /腿前|股四頭/], ['arms', /手臂|二頭|三頭/], ['core', /腹|核心|肚子/], ['chest', /胸/], ['back', /背/], ['shoulder', /肩/], ['legs', /腿/]], MAIN = { chest: 'chest', back: 'back', shoulder: 'shoulder', arms: 'arms', core: 'core', legs: 'legs', quad: 'legs', glute: 'legs' };
export function parseWish(text) {
  const t = digits(text).replace(/\s/g, ''), min = sum([...t.matchAll(/(\d+)分/g)].map(m => +m[1])), out = {}; if (min) out.minutes = Math.min(180, Math.max(10, min));
  // 一小段一小段看，才知道「沒有」「不想」是在講哪一個
  const only = new Set(), avoid = new Set(), off = new Set(); let mix = '';
  for (const c of t.split(/[，,。;；、\n]|但是?|可是|還有|而且/)) {
    const no = /沒有|沒|不要|不想|不能|不練|避開|跳過|壞|佔|占|排隊|有人|人太?多|滿了|休息|[痠酸痛]|受傷|拉傷|扭到|閃到|不舒服|才練|練過/.test(c);
    for (const k in GEAR) { const m = c.match(GEAR[k]); if (m) k !== 'mat' && no && !/只有|只剩|只能/.test(c) ? avoid.add(k) : only.add(k); }
    const rest = Object.values(GEAR).reduce((x, r) => x.replace(r, ''), c), skip = no && (rest === c || !/(?<!不)[想要]練/.test(rest));   // 「腿推機壞了」是器材壞了，不是不練腿
    for (const [k, r] of WANT) if (r.test(rest)) { if (skip) MAIN[k] && off.add(MAIN[k]); else mix ||= k; break; }
  }
  if (/在家|家裡|宿舍|房間/.test(t)) only.add('mat'); if (only.has('db') || only.has('bar')) only.add('mat');
  if (only.size) out.only = [...only]; if (avoid.size) out.avoid = [...avoid]; if (off.size) out.off = [...off]; if (mix) out.mix = mix;
  return Object.keys(out).length ? out : null;
}
// 照條件重排：今天那份排不出三個動作，就換別天的、上半身、下半身，挑排得最滿的
export function wishPlan(st, index, w, opts) {
  const o = { ...opts, ...(w.minutes && { minutes: w.minutes, exam: false }), ...(w.only && { only: w.only }), avoid: [...(opts?.avoid || []), ...(w.avoid || [])], ban: w.avoid, off: w.off }; if (w.mix) return mix(st, w.mix, o);
  const all = [plan(st, index, o), ...SPLIT[st.days].map((_, i) => plan(st, i, o)), ...['upper', 'lower', 'home', 'core'].map(k => mix(st, k, o))];
  return all.find(p => p.items.length > 2) || all.sort((a, b) => b.items.length - a.items.length)[0];
}

// ---------- 跟練時間軸：從開始算第幾秒，現在該做什麼 ----------
export function guideAt(steps, sec) {
  let t = sec;
  for (let i = 0; i < steps.length; i++) for (const [mode, len] of [['ready', steps[i].ready], ['go', steps[i].len]]) { if (t < len) return { i, mode, t, left: len - t }; t -= len; }
  return { i: steps.length, mode: 'done', t: 0, left: 0 };
}

// ---------- 週報、月報 ----------
export const PERIOD = { week: ['這週', '上週'], last: ['上週', '前一週'], month: ['這個月', '上個月'] };
const months = (now, k) => { const d = new Date(now); return +new Date(d.getFullYear(), d.getMonth() + k, 1); };
export function report(st, kind, now = Date.now()) {
  const wk = monday(now), w = k => (k ? before(wk, k).at(-1) : wk);
  const [from, end, prev] = kind === 'month' ? [months(now, 0), months(now, 1), months(now, -1)] : kind === 'last' ? [w(1), wk, w(2)] : [wk, monday(wk + 7.5 * DAY), w(1)];
  const list = all(st), cur = span(st, from, end, true), old = span(st, prev, from, true), ss = list.filter(s => s.start >= from && s.start < end), total = x => sum(Object.values(x.sets));
  const power = x => strength(x, weightAt(st, x.start)), top = (arr, id) => arr.flatMap(s => s.sets.filter(x => x.ex === id).map(x => ({ ...x, start: s.start }))).reduce((a, x) => (power(x) > (a ? power(a) : 0) ? x : a), null);
  const prs = [...new Set(ss.flatMap(s => s.sets.map(x => x.ex)))].filter(id => EX[id]).map(id => { const was = top(list.filter(s => s.start < from), id), best = top(ss, id); return { id, best, up: was && best ? power(best) / power(was) - 1 : 0 }; }).filter(x => x.up > .001).sort((a, b) => b.up - a.up);
  const eats = Object.entries(st.food).filter(([d, f]) => { const t = +new Date(d + 'T12:00'); return t >= from && t < end && f.items.some(i => i.k); }).map(([, f]) => intake(f.items).k);
  return { ...cur, from, total: total(cur), minutes: Math.round(sum(ss.map(s => (s.end ? s.end - s.start : 0))) / 6e4), prs, hard: hard(ss.flatMap(s => s.sets)), kcal: eats.length ? round(sum(eats) / eats.length, 10) : null, old: { ...old, total: total(old) } };
}
// 看完數字，接下來該做什麼：最多三句
export function advice(st, r, kind) {
  if (!r.total) return ['還沒有紀錄。先排一次 30 分鐘的，有開始就好。'];
  const parts = ['legs', 'back', 'chest', 'shoulder'], weeks = kind === 'month' ? Math.max(1, Math.round((Math.min(Date.now(), months(r.from, 1)) - r.from) / (7 * DAY))) : 1, weak = parts.reduce((a, b) => (r.sets[b] < r.sets[a] ? b : a)), out = [];
  if (r.prs.length) out.push(`${EX[r.prs[0].id].name}比以前的最好成績強 ${Math.max(1, Math.round(r.prs[0].up * 100))}%，目前的練法有效，繼續。`);
  if (r.hard.all >= 5 && r.hard.n < r.hard.all * .6) out.push(`有記力氣的 ${r.hard.all} 組裡，${r.hard.all - r.hard.n} 組還能再做 4 下以上。加一點重量，做到剩 1 到 3 下才夠。`);
  if (r.sets[weak] < 10 * weeks) out.push(`${MUSCLES[weak]}只有 ${r.sets[weak]} 組，是最少的，下次先練${MUSCLES[weak]}。`);
  if (kind !== 'month' && r.old.volume > 3000 && r.volume > r.old.volume * 1.4) out.push(`總量比前一週多 ${Math.round((r.volume / r.old.volume - 1) * 100)}%，加得有點快，睡不好或痠很久就先維持這個量。`);
  if (proteinGoal(st) && r.protein < 3 * weeks) out.push(`蛋白質達標 ${r.protein} 天，每週先抓 3 天。`);
  return out.slice(0, 3);
}

// ---------- 課表空堂 ----------
const DAYS = '日一二三四五六', startOf = p => (8 + PERIODS.indexOf(p)) * 60;
export const CLASS_START = Object.fromEntries([...PERIODS].map(p => [p, startOf(p)]));
// 讀「一234 三56」「二3,二4,四2 / S4-209」這種寫法；9:00 這種時間不會被當成節次
export function parseClasses(text) {
  const out = {};
  for (const [, d, codes] of text.normalize('NFKC').toUpperCase().matchAll(/([日一二三四五六])\s*((?:[1-9ZABC][,、]?)+)(?![1-9ZABC,、]*:)/g)) {
    const k = DAYS.indexOf(d), has = new Set([...(out[k] || ''), ...codes]);
    out[k] = [...PERIODS].filter(p => has.has(p)).join('');
  }
  return out;
}
// 課表的表格（從選課系統複製的那張）：有星期的那列當標題，左邊找節次或上課時間，格子裡有字就是有課。rows：合併的格子要先攤開
export function gridClasses(rows) {
  const dayOf = t => { const m = t.normalize('NFKC').trim().match(/^(?:星期|週|周|禮拜)?([日天一二三四五六])$|^(sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?$/i); return !m ? -1 : m[1] ? DAYS.indexOf(m[1].replace('天', '日')) : ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(m[2].toLowerCase()); };
  const top = rows.findIndex(r => new Set(r.map(dayOf).filter(d => d >= 0)).size > 4), out = {}; if (top < 0) return out;
  const days = rows[top].map(dayOf), from = days.findIndex(d => d >= 0), last = rows[top].length;
  for (const r of rows.slice(top + 1)) {
    const head = r.slice(0, from).join(' ').normalize('NFKC').toUpperCase(), time = head.match(/(\d{1,2}):(\d{2})/), code = head.match(/(?:^|[^\d:A-Z])([1-9ZABC])(?![\d:A-Z])/)?.[1];
    const p = time ? [...PERIODS].find(x => Math.abs(CLASS_START[x] - (time[1] * 60 + +time[2])) <= 15) : code; if (!p) continue;
    for (let i = from; i < last; i++) if (days[i] >= 0 && /[\p{L}\p{N}]/u.test(r[i] || '')) out[days[i]] = [...PERIODS].filter(x => x === p || out[days[i]]?.includes(x)).join('');
  }
  return out;
}
// 未來幾天的空堂裡，哪段最空。上課前後各留 10 分鐘走路；還沒有人潮資料的日子 avg 是 null
export function freeSlots(st, days, live, now = Date.now()) {
  const out = [];
  for (const d of days) {
    const today = d.date === ymd(now), nowM = minuteOf(now), len = examOn(st, d.type) ? Math.min(30, st.minutes) : st.minutes;
    const classes = ['學期', '考試週'].includes(d.type) ? st.classes[new Date(d.date + 'T12:00').getDay()] || '' : '';
    if (['閉館', '放假'].includes(d.type) || d.date < ymd(now)) continue;
    const gaps = [];
    let from = Math.max(540, today ? nowM + 10 : 0);
    for (const m of [...[...classes].map(startOf), 1260]) { if (m - 10 - from >= len) gaps.push([from, m - 10]); from = Math.max(from, m + 60); }
    const best = gaps.map(([a, z]) => { const q = quietest(d.curve, today ? live : null, nowM, a, z, len); return { date: d.date, from: q ? q.from : a, to: q ? q.to : z, avg: q ? q.avg : null }; })
      .sort((a, b) => (a.avg ?? 1e3) - (b.avg ?? 1e3))[0];
    if (best) out.push(best);
  }
  return out.sort((a, b) => (a.avg ?? 1e3) - (b.avg ?? 1e3) || a.date.localeCompare(b.date));
}

// ---------- 好友圈 ----------
const PARTS = ['chest', 'back', 'legs', 'shoulder', 'arms', 'core'];
// 朋友看得到的名片：刻意不含體重、InBody、舉的重量、飲食，松鼠的樣子也只算訓練的部分
export function card(st, now = Date.now()) {
  const open = { ...st, inbody: [], active: null }, p = progress(open), last = all(open).at(-1), wk = monday(now);
  const was = last && progress({ ...open, sessions: st.sessions.filter(s => s.start !== last.start) }), ups = last ? Object.keys(MUSCLES).filter(m => level(p.xp[m]) > level(was.xp[m])) : [];
  return {
    level: p.level, cones: cones(st, now), grow: PARTS.map(m => Math.round(body(open, p)[m] * 100)).join(), wk: ymd(wk), days: week(open, wk).visits, prev: week(open, before(wk, 1)[0]).visits,
    did: last ? [last.name, `${last.sets.length} 組`, last.end && `${Math.round((last.end - last.start) / 6e4)} 分鐘`, ups.length && `${ups.map(m => MUSCLES[m]).join('、')}升級`].filter(Boolean).join('，').slice(0, 60) : '',
    didAt: last ? last.end || last.start : 0,
  };
}
// 別人的資料一律重新檢查才拿來畫，免得一個壞掉的數字讓畫面卡死
export function readCard(d) {
  const n = (x, hi) => Math.min(hi, Math.max(0, Math.round(+x) || 0)), g = String(d.grow).split(',');
  return { name: String(d.name).slice(0, 12), level: n(d.level, 999), cones: n(d.cones, 99999), grow: Object.fromEntries(PARTS.map((m, i) => [m, n(g[i], 100) / 100])), wk: String(d.wk), days: n(d.days, 7), did: String(d.did).slice(0, 60), didAt: n(d.didAt, 9e12), cheers: Array.isArray(d.cheers) ? d.cheers : [] };
}
// 組隊打魔王：比出席，不比重量。每人每週最多算 3 天，血量是人數 × 2，兩個人以上才開打
export const lastWeek = wk => ymd(before(+new Date(wk + 'T12:00'), 1)[0]);
export const cameIn = (m, wk) => (m.wk === wk ? m.now : lastWeek(m.wk) === wk ? m.prev : 0);
export function teamBoss(who, wk) {
  const days = Object.values(who).map(m => Math.min(3, cameIn(m, wk))), n = days.length, all = n > 1 && days.every(Boolean) ? 1 : 0, hp = n * 2, hit = sum(days) + all, left = Math.max(0, hp - hit);   // all：每個人都來過，多打一下
  return { ...nth(GIANTS, Math.floor(new Date(wk + 'T12:00') / (7 * DAY)), wk), hp, left, hit, all, win: n > 1 && !left, stage: left ? Math.min(2, Math.floor(hit / hp * 3)) : 3 };
}
// 現場回報：每種器材看最新的一則，30 分鐘後失效
export function queues(list, now = Date.now()) {
  const top = {};
  for (const r of list) if (EQUIP[r.equip] && now - r.at < 18e5 && r.at > (top[r.equip]?.at || 0)) top[r.equip] = r;
  return Object.values(top).filter(r => r.busy === true).sort((a, b) => b.at - a.at);
}
// 上線狀態、最近做的動作、穿搭：每隔幾分鐘更新，所以跟名片分開放。舉多重不寫進去
// 朋友看得到的樣子：重要的排前面。資料庫一欄最多 200 字，真的全身穿滿放不下時，從最後面整件拿掉，不會切到一半
const FIRST = ['title', 'show', 'pose', 'coat', 'dog', 'hat', 'face', 'top', 'back', 'hand', 'bottom', 'neck', 'feet'], turnOf = k => (FIRST.indexOf(k) + 1 || 99);
export const packWear = w => { const s = Object.entries(w).filter(([, v]) => v).sort(([a], [b]) => turnOf(a) - turnOf(b)).map(([k, v]) => `${k}:${v}`).join(); return s.length > 200 ? s.slice(0, 201).replace(/,[^,]*$/, '') : s; };
const readWear = s => Object.fromEntries(String(s ?? '').split(',').map(x => x.match(/^([a-z]{2,8}):([a-z0-9]{2,12}\.\d)$/)).filter(Boolean).map(m => [m[1], m[2]]));
export function live(st) {
  const s = all(st).at(-1), x = s?.sets.at(-1);
  return { on: st.unseen ? 0 : st.active && !st.active.past ? 2 : 1, move: x ? (EX[x.ex]?.name || '').slice(0, 20) : '', moveAt: x ? x.t || s.end || s.start : 0, me: packWear({ ...st.wear.me, bg: '', title: st.title && `${st.title}.0`, show: st.show && `${st.show}.0` }), pet: packWear({ ...(st.lead || /^me\./.test(st.wear.ai?.dog) ? st.wear.pet : st.wear.ai), lead: st.lead && 'pet.0', bg: st.wear.me.bg }) };   // 背景放在狗那格：松鼠那格穿滿了會超過 200 字
}
// 三分半內有回報才算在線上（每兩分鐘回報一次）。seen 是伺服器時間，沒有就是他不想讓人看
export function readLive(d, now = Date.now()) {
  if (!d) return { on: 0, seen: 0, move: '', moveAt: 0, me: null, pet: {} };
  const seen = d.seen?.toMillis?.() || 0;
  return { on: now - seen < 21e4 ? Math.min(2, Math.max(0, d.on | 0)) : 0, seen, move: String(d.move ?? '').slice(0, 20), moveAt: Number(d.moveAt) || 0, me: readWear(d.me), pet: readWear(d.pet) };
}
export const ago = (t, now = Date.now()) => { const m = Math.floor((now - t) / 6e4); return m < 1 ? '剛剛' : m < 60 ? `${m} 分鐘前` : m < 1440 ? `${Math.floor(m / 60)} 小時前` : ymd(t).slice(5).replace('-', '/'); };

// ---------- 聊天、約時間一起練 ----------
// 別人傳來的一律再檢查一次。k：text 文字、sticker 貼圖、visit 來玩過留的貼圖、meet 約練、yes 和 no 回覆那個約
const WHEN = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;
export const readChat = d => (Array.isArray(d) ? d : []).filter(m => /^(text|sticker|visit|meet|yes|no)$/.test(m?.k) && typeof m.v === 'string' && Number.isFinite(m.t)).map(m => ({ u: String(m.u), t: m.t, k: m.k, v: m.v.slice(0, 200) })).slice(-40);
// 每個約現在怎樣。meet 的 v 是「2026-12-28T18:00|中大運動中心」，回覆的 v 是那個約的 t
export function meetsIn(log) {
  const out = new Map();
  for (const m of readChat(log)) {
    if (m.k === 'meet') { const [at, place = ''] = m.v.split('|'); if (WHEN.test(at)) out.set(String(m.t), { id: String(m.t), by: m.u, at, place: place.slice(0, 20), state: 'ask' }); continue; }
    const x = out.get(m.v); if (m.k === 'yes' && x?.state === 'ask' && m.u !== x.by) x.state = 'yes'; if (m.k === 'no' && x) x.state = 'no';
  }
  return [...out.values()];
}
export const unread = (st, p, uid) => readChat(p.log).filter(m => m.u !== uid && m.t > (st.read[p.id] || 0)).length;
// 好友資料更新之後：約好的記下來、取消的拿掉；約的那天兩個人都練了，就算一起練過。沒有要改的就回傳 null
export function meetUp(st, pairs, pals, now = Date.now()) {
  const add = {}, drop = [], day = new Set();
  for (const p of pairs) { const uid = p.uids.find(u => pals.some(f => f.uid === u)), f = pals.find(x => x.uid === uid); for (const m of f ? meetsIn(p.log) : []) { const had = st.meets[m.id]; if (m.state === 'yes' && !had && +new Date(m.at) > now - 2 * DAY) add[m.id] = { uid, name: f.name, at: m.at, place: m.place }; if (m.state === 'no' && had) drop.push(m.id); } }
  for (const m of Object.values({ ...st.meets, ...add })) { const d = m.at.slice(0, 10), f = pals.find(x => x.uid === m.uid); if (!st.paired[d] && f?.didAt && ymd(f.didAt) === d && all(st).some(s => ymd(s.start) === d)) day.add(d); }
  return Object.keys(add).length || drop.length || day.size ? { add, drop, days: [...day] } : null;
}
export const nextMeets = (st, now = Date.now()) => Object.entries(st.meets).map(([id, m]) => ({ id, ...m, t: +new Date(m.at) })).filter(m => m.t > now - 2 * 36e5).sort((a, b) => a.t - b.t);

// ---------- 人潮 ----------
export const typical = (curve, m) => {
  if (!curve?.length || m < curve[0][0] - 10 || m > curve.at(-1)[0] + 10) return null;
  const i = curve.findIndex(p => p[0] >= m);
  if (i < 0) return curve.at(-1)[1];
  if (i === 0) return curve[0][1];
  const [a, x] = curve[i - 1], [b, y] = curve[i];
  return x + (y - x) * (m - a) / (b - a);
};
// 平常曲線 + 「現在比平常多幾人」，差距每小時減半
// shortcut: 半衰期 60 分鐘是暫定值，資料滿 4 週後用回測挑，或換成 LightGBM（要贏過這個基準才換）
export function forecast(curve, live, nowM, m) {
  const base = typical(curve, m), here = typical(curve, nowM);
  if (base == null) return null;
  return Math.max(0, Math.round(base + (live == null || here == null ? 0 : (live - here) * .5 ** ((m - nowM) / 60))));
}
export function quietest(curve, live, nowM, from, until = 1440, len = 60) {
  let top = null;
  if (!curve?.length) return null;
  for (let m = Math.ceil(Math.max(from, curve[0][0]) / 10) * 10; m + len <= Math.min(until, curve.at(-1)[0]); m += 10) {
    const v = [0, .25, .5, .75, 1].map(k => forecast(curve, live, nowM, m + k * len)), avg = sum(v) / v.length;
    if (!top || avg < top.avg - .5) top = { from: m, to: m + len, avg };
  }
  return top && { ...top, avg: Math.round(top.avg) };
}
// 讀官網那份試算表；N/A = 沒開放
export function parseSheet(csv) {
  const m = csv.match(/重訓室\s*,\s*"?([^",\r\n]*)/);
  if (!m) throw new Error('試算表格式變了');
  return /^\d+$/.test(m[1].trim()) ? +m[1] : null;
}

// ---------- 飲食 ----------
// 蛋白質：每公斤 1.6 g，再多對增肌沒有額外幫助（Morton 2018）
export const proteinGoal = st => (st.inbody.length ? round(weightOf(st) * st.perKg, 5) : null);
export function energy(st) {
  const bmr = st.inbody.at(-1)?.bmr;
  if (!bmr) return null;
  const keep = round(bmr * (st.days <= 3 ? 1.375 : st.days <= 5 ? 1.55 : 1.725), 50);
  const range = st.goal === 'cut' ? [Math.max(bmr, keep - 500), Math.max(bmr, keep - 300)] : st.goal === 'muscle' ? [keep + 150, keep + 300] : [keep - 100, keep + 100];
  return { keep, range: range.map(x => round(x, 50)) };
}
// 每日目標。脂肪抓熱量的 25%（國健署建議 20–30%），剩下的給碳水
export function macros(st) {
  const en = energy(st), p = proteinGoal(st);
  if (!en || !p) return null;
  const k = round((en.range[0] + en.range[1]) / 2, 50), f = round(k * .25 / 9, 5);
  return { k, p, f, c: round(Math.max(0, k - p * 4 - f * 9) / 4, 5) };
}
// 一天吃了多少；舊紀錄只有蛋白質，其他當作沒記
export const intake = items => Object.fromEntries(['k', 'p', 'f', 'c'].map(x => [x, Math.round(sum(items.map(i => i[x] || 0)))]));
// 記一餐、改一樣、刪一樣（x 是 null）、換到別天。那天的蛋白質目標在第一次記的時候定下來
export function eat(st, day, ...items) { const f = (st.food[day] ||= { items: [] }); f.goal ||= proteinGoal(st); f.items.push(...items.map(i => ({ ...i }))); }
export function fixFood(st, day, at, x, to = day) { const f = st.food[day]; if (!f?.items[at]) return; if (x && to === day) return void (f.items[at] = x); f.items.splice(at, 1); if (!f.items.length) delete st.food[day]; if (x) eat(st, to, x); }
// 食物表一列是 [名字, 別名, 份量或生熟, 大卡, 蛋白質, 脂肪, 碳水, 哪一種]。哪一種：2 自己吃過的、1 外食的一份（dishes.json）、沒有就是每 100 克的食材（foods.json）
// 別名用、隔開；後面的 | 接的是分類（早餐、超商），要整個一樣才算，會整類照順序列出來
// 同一樣東西大家寫法不同，先換成同一種寫法再比：整個一樣 > 開頭一樣 > 裡面有 > 縮寫（珍奶）> 有一半的字一樣
const SAME = [[/蕃/g, '番'], [/臺/g, '台'], [/鹹酥/g, '鹽酥'], [/[爌控炕]肉/g, '焢肉'], [/魯(?=肉|蛋|味)/g, '滷'], [/割包|虎咬豬/g, '刈包'], [/飯盒|飯包/g, '便當'], [/鮮乳|牛奶/g, '鮮奶'], [/咖[喱哩]/g, '咖哩'], [/比薩/g, '披薩'], [/土司/g, '吐司']], neat = new Map();
const tidy = s => { if (!neat.has(s)) neat.set(s, SAME.reduce((a, [x, y]) => a.replace(x, y), s.toLowerCase().replace(/[\s（）()，,.．。]/g, ''))); return neat.get(s); };
const twos = s => Array.from({ length: s.length - 1 }, (_, i) => s.slice(i, i + 2));
const SIZE = /[大中小]杯|(冰|熱)(?=拿鐵|美式|紅茶|綠茶|奶茶|咖啡|豆漿|鮮奶)|[去少微]冰|正常冰|加大|[一二兩三半\d.]+ *(份|碗|杯|個|盤|顆|塊|支|片|包|瓶|克|g|ml)/g;   // 份量是下一步選的，找的時候先拿掉
function alike(k, words, a) {
  const more = Math.min(20, Math.abs(a.length - k.length)); if (a === k) return 100; if (a.startsWith(k)) return 80 - more; if (a.includes(k)) return 60 - more; if (words.length > 1 && words.every(w => a.includes(w))) return 62 - more; if (k.length < 2) return 0;
  if (a.length > 1 && k.includes(a)) return Math.min(58, 30 + a.length * 4); let i = 0; for (const c of a) if (c === k[i]) i++; if (i === k.length) return 48 - more; const two = twos(k), same = two.filter(x => a.includes(x)).length / two.length; return same >= .5 ? 20 + same * 14 : 0;
}
// 回傳 [分數, 那一列]，45 分以上才算真的找到，其他只是比較像。吃過的最前面，再來是外食，生的食材排後面
export function rankFood(list, q) {
  const raw = q.toLowerCase(), cut = raw.replace(SIZE, ''), use = tidy(cut) ? cut : raw, k = tidy(use), ks = [...new Set([k, k.replace(/餐盒/g, '便當')])], words = use.trim().split(/\s+/).map(tidy).filter(Boolean); if (!k) return [];
  const near = a => Math.max(...ks.map(x => alike(x, words, tidy(a))));
  return list.map((f, i) => { const [names, kinds = ''] = f[1].split('|'), s = Math.max(near(f[0]), near(f[0].replace(/[（(].*/, '')) - 1, ...names.split('、').map(a => a && near(a) - 2), kinds.split('、').includes(k) ? 92 - i / 1e3 : 0); return [s < 20 ? 0 : s + (f[7] === 2 ? (s >= 45 ? 60 : 0) : f[7] ? 7 : f[2] === '生' ? -30 : 0), f]; }).filter(x => x[0] > 12).sort((a, b) => b[0] - a[0]);
}
export const findFood = (list, q, n = 16) => rankFood(list, q).slice(0, n).map(x => x[1]);
// 吃過的東西，常吃的排前面；掃過的條碼也從這裡認，超商標示只要輸入一次
export function eaten(st, code) {
  const by = {};
  for (const [d, f] of Object.entries(st.food).sort()) for (const i of f.items) if (i.k != null || i.code) { const x = by[i.name] ||= { n: 0 }; Object.assign(x, i, { n: x.n + 1, d }); }
  const list = Object.values(by).sort((a, b) => b.n - a.n || b.d.localeCompare(a.d));
  return code ? list.find(i => i.code === code) : list;
}

// 外面來的營養資料（條碼資料庫、AI），逐欄檢查；沒有熱量或蛋白質就當作查不到
const amount = (x, hi) => (x === null || x === '' || !Number.isFinite(+x) || +x < 0 || +x > hi ? null : Math.round(+x * 10) / 10);
export function readProduct(d) {
  const p = d?.product, u = p?.nutriments, per = u && [amount(u['energy-kcal_100g'], 950), amount(u.proteins_100g, 100), amount(u.fat_100g, 100) ?? 0, amount(u.carbohydrates_100g, 100) ?? 0];
  return per && per[0] != null && per[1] != null ? { name: String(p.product_name_zh || p.product_name || '這個商品').slice(0, 16), per } : null;
}
// 剪貼簿、捷徑傳來的文字裡找步數：1,234、1234 步、8.4 之類的小數不算
export const readSteps = text => { const n = String(text).replace(/(\d),(?=\d{3})/g, '$1').match(/(?<![\d.])\d{2,6}(?![\d.])/g)?.map(Number).filter(x => x >= 10 && x <= 2e5); return n?.length ? Math.max(...n) : 0; };
// 等太久就當作失敗。AI 和下載偶爾會一直不回，沒有這個畫面就卡在「辨識中」
export const within = (job, sec, say) => { let t; return Promise.race([job, new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error('timeout'), { late: 1, say })), sec * 1e3); })]).finally(() => clearTimeout(t)); };

// ---------- 每天的活動：健康 App 上的步數、活動時間、熱量、距離 ----------
// 步數放 st.steps，其他放 st.move[哪一天]。[名稱, 單位, 最小, 最大, 小數幾位]
export const MOVE = { steps: ['步數', '步', 1, 2e5, 0], min: ['活動時間', '分鐘', 1, 1440, 0], kcal: ['活動消耗', '大卡', 1, 1e4, 0], burn: ['總消耗', '大卡', 100, 2e4, 0], km: ['距離', '公里', .01, 300, 2] }, RINGS = ['steps', 'min', 'kcal'];
const fitMove = (k, v) => { const [, , lo, hi, p] = MOVE[k], n = v === '' || v == null ? NaN : +(+v).toFixed(p); return n >= lo && n <= hi ? n : null; };
export const aimOf = st => ({ steps: 6000, min: 90, kcal: 500, ...st.aim });
export const moveAt = (st, d) => ({ ...(st.steps[d] && { steps: st.steps[d] }), ...st.move[d] });
// 從使用的第一天到今天，五項的總覽。兩個月內一天一格，一年內一週一格，更久就一個月一格；每一格是有記的日子平均一天多少
export function moveAll(st, now = Date.now()) {
  const kept = [...Object.keys(st.steps), ...Object.keys(st.move)].sort(), today = ymd(now), first = [ymd(st.since || now), ...kept].sort()[0], noon = d => +new Date(d + 'T12:00'), n = Math.round((noon(today) - noon(first)) / DAY) + 1, step = n <= 62 ? 'day' : n <= 430 ? 'week' : 'month', rows = [], sum = Object.fromEntries(Object.keys(MOVE).map(k => [k, 0])), top = {}; let days = 0, full = 0;
  for (let i = 0; i < n; i++) {
    const d = ymd(noon(first) + i * DAY), at = step === 'day' ? d : step === 'week' ? ymd(monday(noon(d))) : d.slice(0, 7); if (rows.at(-1)?.at !== at) rows.push({ at, d, to: d, n: 0, all: {}, by: {} }); const r = rows.at(-1), x = moveAt(st, d); r.to = d; if (!Object.keys(x).length) continue; r.n++; r.last = d; days++; full += RINGS.every(k => x[k] >= aimOf(st)[k]);
    for (const k in x) { r.all[k] = (r.all[k] || 0) + x[k]; r.by[k] = (r.by[k] || 0) + 1; sum[k] += x[k]; if (!(top[k]?.v >= x[k])) top[k] = { v: x[k], d }; }
  }
  for (const r of rows) for (const k in r.all) r[k] = +(r.all[k] / r.by[k]).toFixed(MOVE[k][4]);
  const many = Object.fromEntries(Object.keys(MOVE).map(k => [k, rows.reduce((a, r) => a + (r.by[k] || 0), 0)]));
  return { first, n, step, rows, days, full, sum, top, avg: Object.fromEntries(Object.keys(MOVE).map(k => [k, many[k] ? +(sum[k] / many[k]).toFixed(MOVE[k][4]) : 0])) };
}
// x 裡有的欄位才改，空的就是刪掉
export function putMove(st, d, x) {
  const m = { ...st.move[d] }; for (const k in MOVE) if (k in x) { const v = fitMove(k, x[k]), o = k === 'steps' ? st.steps : m, at = k === 'steps' ? d : k; v == null ? delete o[at] : o[at] = v; }
  Object.keys(m).length ? st.move[d] = m : delete st.move[d]; for (const k of RINGS) { const v = fitMove(k, x.goal?.[k]); if (v) st.aim[k] = v; }
}
const TAG = { steps: /步數|^steps$/i, min: /(活動|運動)(時間|分鐘)|中高強度|active(time|min)/i, kcal: /活動消耗|(動態|活動)(能量|熱量|卡路里)|active(cal|energy)/i, burn: /總計?(燃燒|消耗|熱量|卡路里)|(消耗|燃燒)的(熱量|卡路里)|totalcal/i, km: /距離|distance/i }, UNIT = { steps: 's', min: 'm', kcal: 'c', burn: 'c', km: 'k' };
// 截圖上的每一行字 { t, x, y, w, h }（都用圖的寬度當 1，tall 是高度）整理成一天的活動。先看標籤旁邊、下面的數字，沒有標籤的再看單位；兩個熱量，多的那個是總消耗
export function readMove(lines, tall = 1, now = Date.now()) {
  const L = lines.map(l => ({ ...l, t: String(l.t).replace(/\s+/g, ''), X: l.x + l.w / 2, Y: l.y + l.h / 2 })).filter(l => l.t && l.Y > tall * .04), out = {}, goal = {}, at = {}, num = s => +s.replace(/,/g, ''), N = '\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?';
  const vals = L.flatMap(l => {
    if (/\d:\d\d|\d月|^\/|bpm|%|[~～]|\d{4}[/.-]\d/i.test(l.t)) return []; const hour = l.t.match(/(\d+)(?:小時|hr?)(?:(\d+)(?:分|m))?/i), m = l.t.match(new RegExp(`(${N})(?:/(${N}))?(.*)$`)); if (!m) return [];
    return [{ l, v: hour ? hour[1] * 60 + +(hour[2] || 0) : num(m[1]), g: m[2] && num(m[2]), u: hour ? 'm' : /公里|km/i.test(m[3]) ? 'k' : /大|卡|cal/i.test(m[3]) ? 'c' : /分|min/i.test(m[3]) ? 'm' : /步/.test(m[3]) ? 's' : '' }];
  });
  const set = (k, c) => { const v = fitMove(k, c.v); if (v == null || k in out) return; out[k] = v; at[k] = c.l; c.used = 1; if (c.g) goal[k] = c.g; };
  const near = vals.flatMap(c => L.flatMap(l => Object.keys(TAG).filter(k => TAG[k].test(l.t) && (!c.u || c.u === UNIT[k])).map(k => {
    const dx = c.l.X - l.X, dy = c.l.Y - l.Y; let cost = c.l === l ? 0 : c.l.x > l.X && Math.abs(dy) < Math.max(l.h, c.l.h) * .9 ? .02 + Math.abs(dy) * 3 + (c.l.x - l.x - l.w) * .1 : dy > 0 && dy < .16 && Math.abs(dx) < .15 ? dy + Math.abs(dx) * .6 : dy < 0 && dy > -.12 && Math.abs(dx) < .12 ? .1 - dy + Math.abs(dx) * .6 : 9; return { k, c, cost };
  }))).filter(p => p.cost < 9).sort((a, b) => a.cost - b.cost); for (const { k, c } of near) if (!c.used) set(k, c);
  const rest = vals.filter(c => !c.used), big = [...rest].sort((a, b) => b.l.h - a.l.h); for (const c of rest) if (c.u === 'k') set('km', c); else if (c.u === 'm') set('min', c); for (const c of rest.filter(c => c.u === 'c').sort((a, b) => b.v - a.v)) set('burn' in out || (c.v < 900 && !('kcal' in out)) ? 'kcal' : 'burn', c);
  const s = big.find(c => !c.used && 'ms'.includes(c.u || 's') && c.u !== 'm' && Number.isInteger(c.v) && c.v >= 50); if (s) set('steps', s); if (out.kcal > out.burn) [out.kcal, out.burn] = [out.burn, out.kcal];
  for (const l of L) { const m = l.t.match(/^\/([\d,]+)$/), k = m && RINGS.find(k => at[k] && Math.abs(at[k].X - l.X) < .12 && l.Y > at[k].Y && l.Y - at[k].Y < .18); if (k) goal[k] = num(m[1]); }
  if (!Object.keys(out).length) return null; const text = L.map(l => l.t).join(' '), m = text.match(/(\d{1,2})月(\d{1,2})日/) || text.match(/\d{4}[/.-](\d{1,2})[/.-](\d{1,2})/), y = new Date(now).getFullYear(); let d = /昨天|昨日/.test(text) ? ymd(now - DAY) : ''; if (m && m[1] > 0 && m[1] < 13 && m[2] > 0 && m[2] < 32) { d = `${y}-${two(+m[1])}-${two(+m[2])}`; if (d > ymd(now)) d = `${y - 1}${d.slice(4)}`; }
  return { ...out, ...(Object.keys(goal).length && { goal }), d };
}
// AI 讀的健康截圖：一天一列。只收最近 60 天、合理的數字，同一天只留一筆，新的排前面
export function readDays(text, now = Date.now()) {
  const lo = ymd(now - 60 * DAY), hi = ymd(now), by = {}; for (const r of JSON.parse(text)) { const x = Object.fromEntries(Object.keys(MOVE).map(k => [k, fitMove(k, r?.[k])]).filter(([, v]) => v != null)); if (/^\d{4}-\d\d-\d\d$/.test(r?.date) && r.date >= lo && r.date <= hi && Object.keys(x).length) by[r.date] = x; }
  return Object.entries(by).sort().reverse().slice(0, 14).map(([d, x]) => ({ d, ...x }));
}
export function readMeal(text) {
  return JSON.parse(text).slice(0, 12).map(x => ({ name: String(x.name || '').slice(0, 16), g: amount(x.grams, 3000), k: amount(x.kcal, 5000), p: amount(x.protein, 300), f: amount(x.fat, 500) ?? 0, c: amount(x.carbs, 1000) ?? 0 })).filter(x => x.name && x.k != null && x.p != null);
}
// 營養標示：都是一份的量。size 是一份幾公克（毫升），n 是這包有幾份；off：三大營養素換算回來跟熱量差太多，多半是讀錯欄
export function readLabel(text) {
  const d = Object(JSON.parse(text)), x = { name: String(d.name || '').slice(0, 20), size: amount(d.size, 2000) || 0, n: amount(d.count, 100) || 1, k: amount(d.kcal, 3000), p: amount(d.protein, 200), f: amount(d.fat, 200) ?? 0, c: amount(d.carbs, 500) ?? 0 };
  return x.k == null || x.p == null || !(x.k + x.p + x.f + x.c) ? null : { ...x, off: Math.abs(x.p * 4 + x.f * 9 + x.c * 4 - x.k) > Math.max(30, x.k * .3) };
}
// 下面幾個也是：AI 回的都再檢查一次，清單裡沒有的代號、離譜的數字都丟掉
const rowsOf = text => { const d = JSON.parse(text); return Array.isArray(d) ? d : []; };
export function readMachine(text) {
  const d = Object(JSON.parse(text)), equip = EQUIP[d.equip] ? d.equip : '', all = LIST.filter(e => e.equip === equip && equip).map(e => e.id), moves = [...new Set([].concat(d.moves || []))].filter(id => EX[id] && (!equip || EX[id].equip === equip));
  return { name: String(d.name || '').slice(0, 20), equip, moves: (moves.length ? moves : all).slice(0, 8), part: MUSCLES[d.part] ? d.part : EX[moves[0] || all[0]]?.main || '' };
}
export const readMenu = text => rowsOf(text).slice(0, 40).map(x => ({ name: String(x.name || '').slice(0, 20), price: amount(x.price, 5000) || null, k: amount(x.kcal, 5000), p: amount(x.protein, 300) })).filter(x => x.name && x.k > 0 && x.p != null);
export const readTable = text => parseClasses(rowsOf(text).join(' '));
export const readLog = text => rowsOf(text).slice(0, 20).flatMap(x => { const e = EX[x.id], n = Math.round(amount(x.sets, 20) || 1), reps = Math.round(amount(x.reps, 999) || 0); return e && reps ? [{ ex: e.id, sets: Array.from({ length: Math.max(1, n) }, () => ({ kg: e.load === 'min' || e.load === 'sec' ? 0 : amount(x.kg, 600) || 0, reps })) }] : []; });
export function readWish(text) {
  const d = Object(JSON.parse(text)), pick = (v, ok) => { const a = [...new Set([].concat(v || []))].filter(k => ok[k]); return a.length ? a : null; }, min = amount(d.minutes, 300), out = {};
  if (min) out.minutes = Math.min(180, Math.max(10, min)); const only = pick(d.only, EQUIP), avoid = pick(d.avoid, EQUIP), off = pick(d.off, MUSCLES); if (only) out.only = only; if (avoid) out.avoid = avoid; if (off) out.off = off; if (MIX[d.mix]) out.mix = d.mix;
  return Object.keys(out).length ? out : null;
}
// 身體數值的表：一次測量一列（前測、後測）。骨骼肌寫 % 的換成公斤，左右取平均；沒寫年份就當作最近過完的那一天
export function readBody(text, now = Date.now()) {
  const num = (x, k) => { x = Math.round(Number(x) * 10) / 10; return x >= BODY[k][2] && x <= BODY[k][3] ? x : null; }, mid = (k, ...v) => { v = v.map(x => num(x, k)).filter(Boolean); return v.length ? num(sum(v) / v.length, k) : null; };
  const day = t => { const m = String(t || '').match(/^(?:(\d{2,4})\D+)?(\d{1,2})\D+(\d{1,2})\D*$/); if (!m) return ''; const p = x => String(x).padStart(2, '0'), at = y => `${y}-${p(m[2])}-${p(m[3])}`, y = +m[1], this_ = new Date(now).getFullYear(), d = at(y ? (y < 1000 ? (y < 100 ? 2000 : 1911) + y : y) : at(this_) > ymd(now) ? this_ - 1 : this_); return ymd(new Date(d + 'T12:00')) === d && d <= ymd(now) ? d : ''; };
  return rowsOf(text).slice(0, 4).map(r => { const kg = num(r.weight, 'kg'), smm = num(r.muscle, 'smm'), part = smm == null && kg && r.rate >= 10 && r.rate <= 70; return { date: day(r.date), kg, smm: part ? num(kg * r.rate / 100, 'smm') : smm, part: !!part, pbf: num(r.fat, 'pbf'), bmr: num(r.bmr, 'bmr'), waist: num(r.waist, 'waist'), hip: num(r.hip, 'hip'), bicep: mid('bicep', r.armL, r.armR), thigh: mid('thigh', r.thighL, r.thighR) }; })
    .filter(r => Object.keys(BODY).some(k => r[k])).sort((a, b) => a.date.localeCompare(b.date));
}
// 菜單怎麼排：一餐先抓該補的蛋白質（剩下的除以今天還有幾餐），夠的排前面；減脂看同樣熱量有多少蛋白質
export function rankMenu(st, items, now = Date.now()) {
  const goal = proteinGoal(st), left = goal ? Math.max(0, goal - intake(st.food[ymd(now)]?.items || []).p) : 0, h = new Date(now).getHours(), want = Math.round(Math.min(50, Math.max(20, goal ? left / (h < 10 ? 3 : h < 15 ? 2 : 1) : 30)));
  const score = x => (x.p >= want * .8 ? 1e3 : 0) + (st.goal === 'cut' ? x.p / x.k * 400 : Math.min(x.p, want * 1.4) + x.p / x.k * 100);
  return { want, list: [...items].sort((a, b) => score(b) - score(a)) };
}

// ---------- InBody 報告：從一堆數字裡挑出對的 ----------
// 報告上的數字會互相對得起來：體脂率 = 體脂肪重 ÷ 體重；基礎代謝率 = 370 + 21.6 ×（體重 − 體脂肪重），是 Cunningham 1991 的公式；身體總水分大約是除脂體重的 73%。
// 體重和體脂肪重在表格和長條圖各印一次，骨骼肌重剛好夾在長條圖的體重和體脂肪重中間。所以不用看懂中文標題，數字對得上就是它；證據不夠的寧可說讀不到。
// reads：同一張讀好幾次，每次是 { text, words: [{ t, x, y }] }，位置用圖片高度當 1
export function solveInbody(reads) {
  const one = [], kcal = new Set(), tidy = t => t.normalize('NFKC').replace(/(\d)\s*[.,·:]\s*(?=\d)/g, '$1.'), spots = [];
  for (const { text, words = [] } of reads) {
    const seen = new Map(), add = (v, w) => seen.set(v, (seen.get(v) || 0) + w); one.push(seen);
    for (const [, a, b] of tidy(text).matchAll(/(\d+)(?:\.(\d+))?/g)) {
      if (b?.length === 1) add(+`${a}.${b}`, 1); else if (!b && a.length === 3 && !seen.has(a / 10)) add(a / 10, .4);   // 都是一位小數；小數點沒認出來的先打折，刻度 100、115 這種重複很多次的也只算一次
      if (!b && a.length === 4) kcal.add(+a); else if (b?.length === 3 && a.length === 1) kcal.add(+(a + b));   // 1,515
    }
    for (const w of words) { const m = tidy(w.t).match(/(\d+)(?:\.(\d))?(?!\d)/); if (m && (m[2] || m[1].length === 3)) spots.push({ v: m[2] ? +`${m[1]}.${m[2]}` : m[1] / 10, x: w.x, y: w.y }); }
  }
  const most = v => Math.min(2, Math.max(...one.map(s => s.get(v) || 0))), nums = [...new Set(one.flatMap(s => [...s.keys()]))], near = (v, d) => nums.filter(x => Math.abs(x - v) <= d).sort((a, b) => most(b) - most(a) || Math.abs(a - v) - Math.abs(b - v))[0];
  // 上面是體重、下面是體脂肪重、間隔差不多，中間那個就是骨骼肌重
  const between = (kg, fat, v) => spots.some(m => m.v === v && spots.some(a => a.v === kg && a.y < m.y && m.y - a.y < .08 && Math.abs(a.x - m.x) < .3 && spots.some(b => b.v === fat && b.y > m.y && Math.abs(b.y - m.y - (m.y - a.y)) < (m.y - a.y) * .4)));
  const all = [];
  for (const kg of nums) if (kg >= 25 && kg <= 250) for (const fat of nums) if (fat >= 1 && fat < kg * .65) {
    const lean = kg - fat, want = fat / kg * 100, bmr = [...kcal].find(v => Math.abs(v - 370 - 21.6 * lean) <= 2.5); let pbf = near(want, .12); if (pbf === fat && most(fat) < 2) pbf = undefined;
    if (!bmr && !pbf) continue;
    const mid = nums.filter(v => v > lean * .5 && v < lean * .62 && v !== fat && v !== pbf), sure = mid.find(v => between(kg, fat, v)), score = (bmr ? 5 : 0) + (most(kg) + most(fat)) * 1.5 + (pbf ? 2 : 0) + (near(lean * .733, lean * .012) ? 1 : 0) + (sure ? 3 : 0);
    if (score >= (pbf ? 12 : 14)) all.push({ score, fat, kg, pbf: pbf ?? Math.round(want * 10) / 10, smm: sure ?? null, bmr: bmr ?? null });   // 位置對不上的骨骼肌不猜，留給你自己填
  }
  const [best, next] = all.sort((a, b) => b.score - a.score); if (!best || next?.score > best.score - 1.5) return null;   // 有兩組都說得通，就當作讀不到
  const d = reads.map(r => r.text).join(' ').normalize('NFKC').match(/(20\d\d)\s*[.\-/年]\s*(\d{1,2})\s*[.\-/月]\s*(\d{1,2})/), { score, fat, ...r } = best;
  return { ...r, date: d && +d[2] > 0 && +d[2] < 13 && +d[3] > 0 && +d[3] < 32 ? `${d[1]}-${d[2].padStart(2, '0')}-${d[3].padStart(2, '0')}` : '' };
}

// ---------- 條碼（EAN-13）：從一條橫線的亮度讀出 13 碼 ----------
const BARS = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'].map(s => [...s].map(Number)), LEAD = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
export const eanOk = c => /^\d{13}$/.test(c) && [...c].reduce((a, d, i) => a + d * (i % 2 ? 3 : 1), 0) % 10 === 0;
export function ean(line) {
  // 先找亮暗交替的高點和低點（起伏太小的當雜訊），邊界取相鄰兩點的中間值，窄條模糊了也量得準
  const gap = (Math.max(...line) - Math.min(...line)) * .14, turn = [], edge = [];
  let top = 0, low = 0, up = null;
  for (let i = 1; i < line.length; i++) {
    if (line[i] > line[top]) top = i;
    if (line[i] < line[low]) low = i;
    if (up !== false && line[i] < line[top] - gap) { turn.push(top); up = false; low = i; } else if (up !== true && line[i] > line[low] + gap) { turn.push(low); up = true; top = i; }
  }
  turn.push(up ? top : low);
  for (let k = 1; k < turn.length; k++) { const [a, z] = [turn[k - 1], turn[k]], m = (line[a] + line[z]) / 2, dark = line[z] < line[a]; let i = a + 1; while (i < z && line[i] < m !== dark) i++; edge.push([i - 1 + (m - line[i - 1]) / (line[i] - line[i - 1] || 1), dark]); }
  const run = edge.slice(1).map((e, i) => e[0] - edge[i][0]);
  const digit = (i, unit, both) => { let best = [9, 0, 'L']; const r = [0, 1, 2, 3].map(k => run[i + k] / unit), s = 7 / sum(r); BARS.forEach((p, v) => { for (const t of both ? 'LG' : 'L') { const err = sum(p.map((w, k) => Math.abs((t === 'G' ? p[3 - k] : w) - r[k] * s))); if (err < best[0]) best = [err, v, t]; } }); return best; };
  for (let i = 0; i + 59 <= run.length; i++) {
    if (!edge[i][1]) continue;   // 從黑條開始
    const unit = sum(run.slice(i, i + 59)) / 95;
    if ([0, 1, 2, 27, 28, 29, 30, 31, 56, 57, 58].some(k => Math.abs(run[i + k] / unit - 1) > .75)) continue;
    const got = Array.from({ length: 12 }, (_, k) => digit(i + 3 + k * 4 + (k > 5 ? 5 : 0), unit, k < 6));
    if (got.some(g => g[0] > 1.7) || sum(got.map(g => g[0])) / 12 > 1) continue;   // 每個數字 7 格，平均差不到 1 格才算
    const lead = LEAD.indexOf(got.slice(0, 6).map(g => g[2]).join('')), code = lead + got.map(g => g[1]).join('');
    if (lead >= 0 && eanOk(code)) return code;
  }
  return null;
}

// 還差幾克 → 用常見食物湊（只挑蛋白質佔比夠高的）
export function combo(need) {
  const out = [];
  for (const [name, p] of FOODS.filter(f => f[1] * 4 > f[2] * .18).sort((a, b) => b[1] - a[1])) if (need >= p - 3 && out.length < 3) { out.push(name); need -= p; }
  return out;
}

// ---------- 問 AI：把近況整理成一段文字，貼到任何 AI 都能用 ----------
// body：附不附 InBody。複製給自己用的 AI 可以附；直接送 Gemini 免費版的不附，條款不准傳敏感個資
export function aiFacts(st, live, body = true) {
  const who = body ? st : { ...st, inbody: [] }, wk = monday(Date.now()), gym = st.gyms[st.gym], w4 = [wk, ...before(wk, 3)].map(w => week(st, w));
  const show = s => { const by = {}; s.sets.forEach(x => EX[x.ex] && (by[EX[x.ex].name] ||= []).push(`${setText(who, { ...x, start: s.start })}${x.rir != null ? `(還能做${x.rir}下)` : ''}${x.rest ? `(休${x.rest}秒)` : ''}`)); return `${ymd(s.start)}：${Object.entries(by).map(([n, v]) => `${n} ${v.join('、')}`).join('；')}`; };
  const foods = Object.entries(st.food).sort().slice(-7).map(([d, f]) => { const e = intake(f.items); return `${d.slice(5)} 蛋白質 ${e.p}g${e.k ? `、${e.k} 大卡` : ''}`; });
  return [
    `目標：${GOALS[st.goal]}；每週練 ${st.days} 天，每次 ${st.minutes} 分鐘；${st.exp ? '有半年以上重訓經驗' : '重訓新手'}`,
    `健身房：${gym.name}，器材：${gym.equip.map(k => EQUIP[k]).join('、')}${live != null ? `；現在 ${live} 人` : ''}`,
    body && (st.inbody.length ? `InBody：${st.inbody.slice(-3).map(i => `${i.date} 體重${i.kg}kg 骨骼肌${i.smm || '?'}kg 體脂${i.pbf || '?'}%`).join('；')}` : 'InBody：還沒量'),
    `最近 4 週每部位平均組數／週：${Object.keys(MUSCLES).map(m => `${MUSCLES[m]}${(sum(w4.map(w => w.sets[m])) / 4).toFixed(1)}`).join('、')}`,
    `最近訓練：\n${all(st).slice(-5).map(show).join('\n') || '還沒有紀錄'}`,
    `蛋白質目標${body ? ` ${proteinGoal(st) || '未設定'}g／天` : `是每公斤體重 ${st.perKg}g`}，最近：${foods.join('；') || '沒有紀錄'}`,   // 換算成克數就推得出體重，所以給 Gemini 的只寫比例
  ].filter(Boolean).join('\n\n');
}
export const aiPrompt = (st, question, live) => ['你是我的健身與飲食教練，請用繁體中文回答，具體、簡短。資料不夠就先問我，不要猜。如果提到疼痛、受傷或疾病，請建議我找醫師或物理治療師。', aiFacts(st, live), `我的問題：${question}`].join('\n\n');

// ---------- 匯入備份：外來資料，逐欄檢查 ----------
export function readBackup(text) {
  const d = JSON.parse(text), st = fresh(), n = (x, lo, hi) => { x = x == null || x === '' ? NaN : Number(x); return x >= lo && x <= hi ? x : null; }, s = (x, k = 40) => String(x ?? '').slice(0, k);
  if (d?.v !== 1 || !Array.isArray(d.sessions)) throw new Error('這不是這個 app 的備份檔');
  st.name = s(d.name, 12); st.goal = GOALS[d.goal] ? d.goal : 'muscle'; st.days = n(d.days, 1, 6) || 2; st.minutes = n(d.minutes, 20, 180) || 60; st.exp = d.exp ? 1 : 0;
  st.focus = MUSCLES[d.focus] ? d.focus : ''; st.fat = ['m', 'f'].includes(d.fat) ? d.fat : ''; st.perKg = n(d.perKg, 1, 2.4) || 1.6; st.since = n(d.since, 0, 9e12) || Date.now();
  for (const [id, g] of Object.entries(d.gyms || {})) if (/^\w{1,24}$/.test(id)) st.gyms[id] = { name: s(g.name, 20) || '健身房', equip: (g.equip || []).filter(k => EQUIP[k]), crowd: id === 'ncu', limit: n(g.limit, 0, 300) || 0, ok: !!g.ok, ...(Array.isArray(g.adds) && { adds: g.adds.map(Number).filter(x => x > 0 && x <= 10).slice(0, 2) }) };
  st.gym = st.gyms[d.gym] ? d.gym : 'ncu';
  st.custom = (d.custom || []).filter(c => /^c\w{1,24}$/.test(c.id) && MUSCLES[c.main] && ['kg', 'db', 'bw', 'sec', 'min'].includes(c.load)).map(c => ({ id: c.id, name: s(c.name, 20), main: c.main, load: c.load }));
  st.exam = ['auto', 'on', 'off'].includes(d.exam) ? d.exam : 'auto';
  for (const [k, v] of Object.entries(d.classes || {})) if (/^[0-6]$/.test(k)) st.classes[k] = [...PERIODS].filter(p => String(v).includes(p)).join('');
  for (const w of Object.keys(d.easy || {})) if (/^\d{12,13}$/.test(w)) st.easy[w] = 1;
  for (const w of Object.keys(d.wins || {})) if (/^\d{4}-\d\d-\d\d$/.test(w)) st.wins[w] = 1;
  const food = i => ({ name: s(i.name, 24), p: +i.p, ...Object.fromEntries([['k', 5000], ['f', 500], ['c', 1000]].filter(([k, hi]) => i[k] != null && n(i[k], 0, hi) != null).map(([k]) => [k, +i[k]])), ...(/^\d{8,14}$/.test(i.code) ? { code: String(i.code) } : {}) });
  const known = new Set([...LIST.map(e => e.id), ...st.custom.map(c => c.id)]);
  const session = x => ({
    start: n(x.start, 1, 9e12), end: n(x.end, 0, 9e12) || null, gym: st.gyms[x.gym] ? x.gym : 'ncu', plan: n(x.plan, 0, 9), name: s(x.name, 20), crowd: n(x.crowd, 0, 999), quiet: !!x.quiet,
    sets: (x.sets || []).filter(y => known.has(y.ex) && n(y.reps, 1, 999) != null).map(y => ({ ex: y.ex, kg: n(y.kg, 0, 600) || 0, reps: n(y.reps, 1, 999), ...(n(y.add, .1, 20) && { add: +y.add }), ...(n(y.rir, 0, 4) != null && { rir: Math.round(y.rir) }), rest: n(y.rest, 0, 3600), t: n(y.t, 0, 9e12) })),
  });
  st.tpl = (Array.isArray(d.tpl) ? d.tpl : []).slice(0, 50).map(t => ({ id: /^t\w{1,24}$/.test(t.id) ? t.id : 't0', name: s(t.name, 20) || '我的課表', items: (t.items || []).filter(i => known.has(i.ex)).map(i => ({ ex: i.ex, sets: n(i.sets, 1, 20) || 3 })) })).filter(t => t.items.length);
  st.hush = !!d.hush;
  const DAYS_ = /^\d{4}-\d\d-\d\d$/, ID = /^[a-z0-9]{2,12}$/, deed = k => /^\d{4}-\d\d-\d\d\|[a-z]{4,8}$/.test(k);
  for (const [k, v] of Object.entries(d.town?.at || {})) if ((deed(k) || /^deco\|[a-z0-9]{2,12}(\|\d{1,3})?$/.test(k)) && Number.isInteger(v) && v >= 0 && v < 2e4) st.town.at[k] = v;
  for (const [k, v] of Object.entries(d.town?.into || {})) if (deed(k) && deed(v) && k.split('|')[1] === v.split('|')[1]) st.town.into[k] = v;
  for (const k of ['star', 'isle', 'twin']) if (d.town?.[k]) st.town[k] = 1;
  for (const [id, v] of Object.entries(d.town?.spot || {})) if (ID.test(id) && /^-?\d{1,2},-?\d{1,2}$/.test(v)) st.town.spot[id] = v;
  for (const [id, v] of Object.entries(d.own || {})) if (ID.test(id)) st.own[id] = n(v, 1, 1e5) || 1;   // 記的是當時付多少；1 是舊版買的
  for (const [k, v] of Object.entries(d.steps || {})) if (DAYS_.test(k) && n(v, 1, 2e5)) st.steps[k] = Math.round(v);
  for (const [k, v] of Object.entries(d.move || {})) if (DAYS_.test(k)) { const x = Object.fromEntries(['min', 'kcal', 'burn', 'km'].map(q => [q, fitMove(q, v?.[q])]).filter(q => q[1] != null)); if (Object.keys(x).length) st.move[k] = x; } for (const k of RINGS) { const v = fitMove(k, d.aim?.[k]); if (v) st.aim[k] = v; }
  for (const [k, v] of Object.entries(d.diary || {})) if (DAYS_.test(k) && n(v?.mood, 1, 5)) st.diary[k] = { mood: Math.round(v.mood), text: s(v.text, 200) };
  for (const [id, v] of Object.entries(d.met || {})) if (ID.test(id) && DAYS_.test(v)) st.met[id] = v;
  for (const [id, v] of Object.entries(d.notes || {})) if (/^\w{1,25}$/.test(id) && String(v).trim()) st.notes[id] = s(v, 60);
  for (const [k, v] of Object.entries(d.draw || {})) if (/^[a-z]{3,8}\d{4}$/.test(k) && isMap(v)) { const got = Object.entries(v).filter(([no, id]) => n(no, 1, sideOf(k) || k.startsWith('radio') ? CAP : isLuxe(k) ? CELLS * 2 : 80) && ID.test(id)); if (got.length) st.draw[k] = Object.fromEntries(got); }
  for (const k of ['title', 'show']) st[k] = ID.test(d[k]) ? d[k] : '';
  st.lead = d.lead === 'pet' ? 'pet' : ''; st.theme = ID.test(d.theme) ? d.theme : '';
  for (const [id, v] of Object.entries(d.read || {})) if (/^\w{1,140}$/.test(id) && n(v, 1, 9e12)) st.read[id] = +v;
  for (const [id, v] of Object.entries(d.know || {})) if (ID.test(id)) st.know[id] = DAYS_.test(v) ? v : 1;   // 哪一天看的，以前記的是 1
  for (const [id, v] of Object.entries(d.block || {})) if (/^\w{3,260}$/.test(id) && v) st.block[id] = s(v, 12);
  for (const [id, v] of Object.entries(d.meets || {})) if (/^\d{12,14}$/.test(id) && WHEN.test(v?.at) && /^\w{1,128}$/.test(v.uid)) st.meets[id] = { uid: v.uid, name: s(v.name, 12), at: v.at, place: s(v.place, 20) };
  for (const k of ['paired', 'visits']) for (const x of Object.keys(d[k] || {})) if (DAYS_.test(x)) st[k][x] = 1;
  st.mum = !!d.mum; for (const [k, v] of Object.entries(d.play || {})) if (DAYS_.test(k) && n(v, 1, 86400)) st.play[k] = Math.round(v);
  for (const [k, v] of Object.entries(d.login || {})) if (DAYS_.test(k) && n(v, 1, 24)) st.login[k] = Math.round(v);
  for (const who of ['me', 'pet', 'ai']) st.wear[who] = Object.fromEntries(Object.entries(Object(d.wear?.[who])).filter(([k, v]) => /^[a-z]{2,8}$/.test(k) && (v === '' || /^[a-z0-9]{2,12}\.\d$/.test(v)))); if (!d.wear?.ai) st.wear.ai = helper(st);
  for (const [k, v] of Object.entries(d.chest || {})) if (/^([btw]\d{6}\d?|x[a-z]{3,8}\d{4}n\d{1,3})$/.test(k) && /^[a-z0-9]{2,14}$/.test(v)) st.chest[k] = v;
  for (const [k, v] of Object.entries(d.pots || {})) if (/^\d{1,5}$/.test(k) && ID.test(v?.id)) st.pots[k] = { id: v.id, ...(DAYS_.test(v.out) ? { out: v.out } : { base: n(v.base, 0, 1e10) || 0, at: DAYS_.test(v.at) ? v.at : ymd() }), ...(v.r && { r: 1 }) };
  for (const [k, v] of Object.entries(d.swap || {})) if (/^\d{12,14}$/.test(k) && n(v, 1, 1e5)) st.swap[k] = Math.round(v);
  for (const k of Object.keys(KINDS).slice(1)) if (d.ride?.[k] === '' || rideOf(d.ride?.[k]) === k) st.ride[k] = d.ride[k]; if (Array.isArray(d.ride?.off)) st.ride.off = d.ride.off.filter(id => rideOf(id) === 'car');
  if (isMap(d.coined)) st.coined = Object.fromEntries(Object.entries(d.coined).filter(([k, v]) => (k === 'union' || k === 'begun' || sideOf(k)) && n(v, 0, 1e4) != null).map(([k, v]) => [k, Math.round(v)]));
  if (isMap(d.melt)) st.melt = Object.fromEntries(Object.entries(d.melt).filter(([id, v]) => ID.test(id) && n(v, 1, 999)).map(([id, v]) => [id, Math.round(v)]));
  if (Array.isArray(d.prime)) st.prime = Object.values(SIDES).flatMap(s => s.hide).filter(id => d.prime.includes(id));
  for (const [k, v] of Object.entries(d.world || {})) if (DAYS_.test(k) && n(v, 0, 3) != null) st.world[k] = Math.round(v);
  st.unseen = !!d.unseen;
  st.sessions = d.sessions.map(session).filter(x => x.start && x.sets.length);
  st.inbody = (d.inbody || []).map(i => ({ date: s(i.date, 10), ...Object.fromEntries(Object.entries(BODY).map(([k, [, , lo, hi]]) => [k, n(i[k], lo, hi)])) })).filter(i => /^\d{4}-\d\d-\d\d$/.test(i.date) && i.kg).sort((a, b) => a.date.localeCompare(b.date));
  for (const [day, f] of Object.entries(d.food || {})) if (/^\d{4}-\d\d-\d\d$/.test(day)) st.food[day] = { goal: n(f.goal, 20, 400), items: (f.items || []).filter(i => n(i.p, 0, 300) != null).map(food) };
  for (const [id, v] of Object.entries(d.rest || {})) if (known.has(id) && n(v, 15, 600)) st.rest[id] = +v;
  for (const [id, v] of Object.entries(d.eased || {})) if (known.has(id) && n(v, 1, 9e12)) st.eased[id] = +v;
  return st;
}

// ---------- 存到帳號：兩台裝置都改過時怎麼合起來 ----------
// 只留在這台的：正在練的這次、這台的提醒和同意
const LOCAL = ['active', 'safe', 'backup', 'online', 'ai', 'chat', 'cloud', 'owner'];
// 整份紀錄變成可以上傳的樣子。還沒按結束的訓練也放進去，另一台才看得到今天練了什麼
export function portable(st) {
  const o = structuredClone(st), a = o.active;
  if (a?.sets.length) o.sessions = [...o.sessions, { start: a.start, end: null, gym: a.gym, plan: a.plan, name: a.name, crowd: a.crowd, quiet: a.quiet, sets: a.sets }].sort((x, y) => x.start - y.start);
  for (const k of LOCAL) delete o[k]; return o;
}
export const canon = x => JSON.stringify(x, (k, v) => (isMap(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));   // 欄位順序固定，內容一樣就會是同一段文字
// 雲端那份放回這台。正在練的那次在雲端是一筆普通紀錄，要放回「訓練中」，不然會算兩次
export function land(st, far) {
  const o = { ...far, coined: merge3(0, st.coined, far.coined, 'coined'), draw: merge3(0, st.draw, far.draw, 'draw'), prime: merge3(0, st.prime, far.prime, 'prime'), melt: far.melt || st.melt }; for (const k of LOCAL) if (k in st) o[k] = st[k];
  const mine = st.active && far.sessions.find(s => s.start === st.active.start);
  return mine ? { ...o, active: { ...st.active, sets: mine.sets }, sessions: far.sessions.filter(s => s !== mine) } : o;
}
const KEYS = { sessions: 'start', inbody: 'date', tpl: 'id', custom: 'id' }, isMap = x => !!x && typeof x === 'object' && !Array.isArray(x), json = JSON.stringify;
// o 是上次同步時的樣子，a 是這台，b 是雲端。只有一邊改過就用改過的；兩邊都改過，清單合併、其他以這台為準
export function merge3(o, a, b, key) {
  if (key === 'coined' && (a || b)) return Object.fromEntries(Object.keys({ ...a, ...b }).map(k => [k, Math.max(a?.[k] || 0, b?.[k] || 0)]));   // 只會越記越多；還沒更新的那台會把這格弄丟，要留住
  if (key === 'draw' && a && b) return Object.fromEntries(Object.keys({ ...b, ...a }).map(k => [k, { ...b[k], ...a[k] }]));   // 抽過的不會變少；還沒更新的那台認不得 101 抽以後的，不能聽它的
  if (key === 'melt' && !(o && a && b)) return Object.fromEntries(Object.keys({ ...a, ...b }).map(k => [k, Math.max(a?.[k] || 0, b?.[k] || 0)]));   // 還沒更新的那台會弄丟這格；兩台剛更新、還沒有共同的起點，就取多的，領過的鑽石才不會變少
  if (key === 'prime' && (a || b)) return [...new Set([...a || [], ...b || []])];
  if (key === 'play' && a && b) { const base = o && Object.keys(o).length, out = {}; for (const k of Object.keys({ ...a, ...b })) out[k] = base ? Math.max(0, (a[k] || 0) + (b[k] || 0) - (o[k] || 0)) : Math.max(a[k] || 0, b[k] || 0); return out; }   // 兩台各玩了一段，加起來；沒有共同的起點就取多的，不重複算
  if (json(a) === json(b) || json(b) === json(o)) return a;
  if (json(a) === json(o)) return b;
  const id = KEYS[key], list = x => Array.isArray(x) ? x : [];
  if (id && (Array.isArray(a) || Array.isArray(b))) { const m = x => Object.fromEntries(list(x).map(y => [y[id], y])); return Object.values(merge3(m(o), m(a), m(b))).sort((x, y) => (x[id] > y[id] ? 1 : -1)); }
  if (isMap(a) && isMap(b)) { const out = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const v = merge3(isMap(o) ? o[k] : undefined, a[k], b[k], k); if (v !== undefined) out[k] = v; } return out; }
  if (Array.isArray(a) && Array.isArray(b)) {   // 同一天在兩台都記了吃的：雲端多的加進來，雲端刪掉的拿掉
    const tag = x => { const n = {}; return new Map(list(x).map(y => { const k = json(y); n[k] = (n[k] || 0) + 1; return [`${k}#${n[k]}`, y]; })); }, was = tag(o), far = tag(b), out = tag(a);
    for (const k of was.keys()) if (!far.has(k)) out.delete(k);
    for (const [k, v] of far) if (!was.has(k)) out.set(k, v);
    return [...out.values()];
  }
  return a === undefined || (b !== undefined && a === null) ? b : a;
}
// 這台第一次接上帳號，沒有共同的起點：兩邊的紀錄都留。設定不一樣時聽帳號的；帳號還沒有紀錄就聽這台的
const blank = s => !s.sessions.length && !s.inbody.length && !Object.keys(s.food).length;
export const meet = (here, far) => { const o = portable(fresh()); return blank(far) ? merge3(o, here, far) : merge3(o, far, here); };
