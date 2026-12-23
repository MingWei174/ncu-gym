// 純計算，不碰畫面，所以可以用 node --test 測。
import { EX, LIST, MUSCLES, SPLIT, FOODS, EQUIP, NCU_EQUIP } from './data.js';

export const DAY = 864e5;
const two = n => String(n).padStart(2, '0');
export const ymd = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
export const hm = m => `${two(Math.floor(m / 60))}:${two(Math.round(m) % 60)}`;
export const minuteOf = (t = Date.now()) => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
export const monday = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return +d; };
const round = (n, k = 1) => Math.round(n / k) * k;
const sum = a => a.reduce((x, y) => x + y, 0);

export const fresh = () => ({
  v: 1, name: '', goal: 'muscle', days: 2, minutes: 60, exp: 0, focus: '', perKg: 1.6, gym: 'ncu', since: Date.now(),
  gyms: { ncu: { name: '中大運動中心', equip: [...NCU_EQUIP], crowd: true, limit: 60, ok: false } },
  sessions: [], active: null, inbody: [], food: {}, custom: [], rest: {},
});

// ---------- 訓練量 ----------
export const weightOf = st => st.inbody.at(-1)?.kg || 65;
// 一組造成的「傷害」= 重量 × 次數；徒手動作用體重換算
export function damage(s, bw = 65) {
  const e = EX[s.ex];
  if (!e) return 0;
  const kg = { kg: s.kg, db: s.kg * 2, bw: bw * .65 + s.kg, as: Math.max(bw - s.kg, 0), sec: 5, min: 60 }[e.load];
  return Math.round(kg * s.reps);
}
// 同一動作比強弱用（Epley 推估 1RM）
export function strength(s, bw = 65) {
  const load = EX[s.ex].load;
  if (load === 'sec' || load === 'min') return s.reps;
  return (load === 'bw' ? bw * .65 + s.kg : load === 'as' ? Math.max(bw - s.kg, 0) : s.kg) * (1 + s.reps / 30);
}
const all = st => (st.active ? [...st.sessions, st.active] : st.sessions).filter(s => s.sets.length).sort((a, b) => a.start - b.start);
export const setsOf = (st, ex) => all(st).flatMap(s => s.sets.filter(x => x.ex === ex).map(x => ({ ...x, start: s.start })));
// 進步曲線：每次訓練取最好的一組
export function history(st, ex) {
  const by = {};
  for (const s of setsOf(st, ex)) { const d = ymd(s.start); by[d] = Math.max(by[d] || 0, strength(s, weightOf(st))); }
  return Object.entries(by).map(([d, v]) => ({ d, v: Math.round(v * 10) / 10 }));
}
export const lifts = st => { const n = {}; for (const s of all(st)) for (const id of new Set(s.sets.map(x => x.ex))) if (EX[id]) n[id] = (n[id] || 0) + 1; return Object.keys(n).filter(id => n[id] > 1).sort((a, b) => n[b] - n[a]); };
export const best = (st, ex) => Math.max(0, ...setsOf(st, ex).map(s => strength(s, weightOf(st))));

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

// ---------- 每週：任務、魔王、松果 ----------
export function week(st, wk) {
  const end = monday(wk + 7.5 * DAY), ss = all(st).filter(s => s.start >= wk && s.start < end), bw = weightOf(st);
  const sets = Object.fromEntries(Object.keys(MUSCLES).map(m => [m, 0]));
  for (const s of ss) for (const x of s.sets) if (EX[x.ex]) sets[EX[x.ex].main]++;
  return {
    sets, visits: new Set(ss.map(s => ymd(s.start))).size, volume: sum(ss.flatMap(s => s.sets.map(x => damage(x, bw)))),
    protein: Object.entries(st.food).filter(([d, f]) => { const t = +new Date(d + 'T12:00'); return t >= wk && t < end && f.goal && sum(f.items.map(i => i.p)) >= f.goal; }).length,
  };
}
const before = (wk, n) => Array.from({ length: n }, (_, i) => monday(wk - (i + .5) * 7 * DAY));
export function boss(st, wk) {
  const past = before(wk, 8).map(w => week(st, w).volume).filter(v => v > 0).slice(0, 4);   // 最近 4 個有練的週，停練不會被懲罰
  const hp = past.length ? Math.max(1500, round(sum(past) / past.length * 1.05, 100)) : 3000, hit = week(st, wk).volume;
  return { kind: Math.floor(wk / (7 * DAY)) % 4, hp, left: Math.max(0, hp - hit), hit, first: !past.length };
}
export function quests(st, wk) {
  const w = week(st, wk), past = before(wk, 4).map(x => week(st, x)), parts = ['legs', 'back', 'chest', 'shoulder', 'core', 'arms'];
  const weak = parts.reduce((a, b) => (sum(past.map(p => p.sets[b])) < sum(past.map(p => p.sets[a])) ? b : a));
  return [
    { text: '練 2 天', now: w.visits, goal: 2 },
    { text: `${MUSCLES[weak]}做滿 6 組（最近最少練）`, now: w.sets[weak], goal: 6 },
    { text: '蛋白質達標 3 天', now: w.protein, goal: 3 },
  ].map(q => ({ ...q, done: q.now >= q.goal }));
}
export const GEAR = [[3, 'band', '頭帶'], [8, 'wrist', '護腕'], [15, 'belt', '舉重腰帶'], [25, 'cape', '披風']];
export function cones(st, now = Date.now()) {
  const first = Math.min(monday(now), ...all(st).map(s => monday(s.start)), ...Object.keys(st.food).map(d => monday(d + 'T12:00')));
  let n = 0;
  for (let w = first; w <= monday(now); w = monday(w + 7.5 * DAY)) n += quests(st, w).filter(q => q.done).length + (boss(st, w).left ? 0 : 2);
  return n;
}
export const gearOf = n => GEAR.filter(g => n >= g[0]).map(g => g[1]);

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

export function plan(st, index, busy = false) {
  const split = SPLIT[st.days], n = ((index % split.length) + split.length) % split.length, day = split[n], gym = st.gyms[st.gym], used = new Set();
  const cost = e => (busy && !FEW_QUEUES.includes(e.equip) ? 100 : 0) + LIST.indexOf(e) / 1000;
  const skip = e => TOO_EASY.includes(e.id) || (!st.exp && (e.equip === 'rack' || TOO_HARD.includes(e.id)));   // 有別的選擇就不排
  const run = LIST.find(e => e.kind === 't' && has(gym, e)), cardio = st.goal === 'cut' && st.minutes >= 50 && run ? 10 : 0;
  const items = [];
  for (const slot of day.slots) {
    const every = LIST.filter(e => e.pat === slot && has(gym, e) && !used.has(e.id)), good = every.filter(e => !skip(e));
    const c = (good.length ? good : every).sort((a, b) => cost(a) - cost(b));
    if (!c.length) continue;
    // 同一種動作在不同天輪流換；人多時只取不用排隊的；練力量固定做最重的那個
    const e = c[busy || st.goal === 'strength' ? 0 : n % Math.min(2, c.length)];
    used.add(e.id);
    items.push({ ex: e.id, sets: 3 + (e.main === st.focus ? 1 : 0), ...target(st, e.id) });
  }
  while (planMinutes(items) > st.minutes - (cardio && cardio + 1) && items.length > 1) {
    const cut = items.findLast(i => i.sets > 2 && EX[i.ex].main !== st.focus) || items.findLast(i => i.sets > 2);   // 想加強的部位最後才砍
    cut ? cut.sets-- : items.pop();
  }
  if (cardio) items.push({ ex: run.id, sets: 1, lo: cardio, hi: cardio, rest: 0 });
  return { index: n, name: day.name, items, mins: Math.round(planMinutes(items)) };
}
export const nextIndex = st => { const s = all(st).filter(x => x.plan != null).at(-1); return s ? s.plan + 1 : 0; };

// 器材有人用時換什麼：先找同動作模式、不同器材，再找同部位
export function swaps(st, id) {
  const cur = EX[id], gym = st.gyms[st.gym];
  const rank = e => (e.pat === cur.pat ? 0 : 2) + (e.equip === cur.equip ? 1 : 0);
  return LIST.filter(e => e.id !== id && e.main === cur.main && (has(gym, e) || !e.equip)).sort((a, b) => rank(a) - rank(b)).slice(0, 6);
}
// 上次做得到就加一點
export function suggest(st, id) {
  const e = EX[id], { lo, hi } = target(st, id), hist = setsOf(st, id).filter(s => s.start !== st.active?.start), t = hist.at(-1)?.start;
  const last = hist.filter(s => s.start === t);
  if (!last.length) return { kg: 0, reps: lo, last, why: e.kind === 't' || e.load === 'sec' ? '' : '第一次做：挑一個做完還剩 2 下力氣的重量' };
  const kg = last.at(-1).kg, top = last.every(s => s.reps >= hi);
  if (e.load === 'sec' || e.load === 'min') return { kg: 0, reps: last.at(-1).reps, last, why: '' };
  if (!top) return { kg, reps: Math.min(hi, last.at(-1).reps + 1), last, why: `上次還沒每組都到 ${hi} 下，先用同重量` };
  const step = e.load === 'as' ? -5 : e.load === 'db' ? 1 : 2.5;
  return { kg: Math.max(0, kg + step), reps: lo, last, why: e.load === 'as' ? '上次每組都到頂，輔助減 5 kg' : `上次每組都到頂，加 ${step} kg` };
}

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
// 還差幾克 → 用常見食物湊
export function combo(need) {
  const out = [];
  for (const [name, p] of [...FOODS].sort((a, b) => b[1] - a[1])) if (need >= p - 3 && out.length < 3) { out.push(name); need -= p; }
  return out;
}

// ---------- 問 AI：把資料整理成一段文字，貼到任何 AI 都能用 ----------
export function aiPrompt(st, question, live) {
  const wk = monday(Date.now()), gym = st.gyms[st.gym], w4 = [wk, ...before(wk, 3)].map(w => week(st, w));
  const show = s => { const by = {}; s.sets.forEach(x => EX[x.ex] && (by[EX[x.ex].name] ||= []).push(EX[x.ex].load === 'min' ? `${x.reps}分` : `${x.kg}kg×${x.reps}${x.rest ? `(休${x.rest}秒)` : ''}`)); return `${ymd(s.start)}：${Object.entries(by).map(([n, v]) => `${n} ${v.join('、')}`).join('；')}`; };
  const foods = Object.entries(st.food).sort().slice(-7).map(([d, f]) => `${d.slice(5)} ${sum(f.items.map(i => i.p))}g`);
  return [
    '你是我的健身與飲食教練，請用繁體中文回答，具體、簡短。資料不夠就先問我，不要猜。如果提到疼痛、受傷或疾病，請建議我找醫師或物理治療師。',
    `目標：${GOALS[st.goal]}；每週練 ${st.days} 天，每次 ${st.minutes} 分鐘；${st.exp ? '有半年以上重訓經驗' : '重訓新手'}`,
    `健身房：${gym.name}，器材：${gym.equip.map(k => EQUIP[k]).join('、')}${live != null ? `；現在 ${live} 人` : ''}`,
    st.inbody.length ? `InBody：${st.inbody.slice(-3).map(i => `${i.date} 體重${i.kg}kg 骨骼肌${i.smm || '?'}kg 體脂${i.pbf || '?'}%`).join('；')}` : 'InBody：還沒量',
    `最近 4 週每部位平均組數／週：${Object.keys(MUSCLES).map(m => `${MUSCLES[m]}${(sum(w4.map(w => w.sets[m])) / 4).toFixed(1)}`).join('、')}`,
    `最近訓練：\n${all(st).slice(-3).map(show).join('\n') || '還沒有紀錄'}`,
    `蛋白質目標 ${proteinGoal(st) || '未設定'}g／天，最近：${foods.join('、') || '沒有紀錄'}`,
    `我的問題：${question}`,
  ].join('\n\n');
}

// ---------- 匯入備份：外來資料，逐欄檢查 ----------
export function readBackup(text) {
  const d = JSON.parse(text), st = fresh(), n = (x, lo, hi) => { x = Number(x); return Number.isFinite(x) && x >= lo && x <= hi ? x : null; }, s = (x, k = 40) => String(x ?? '').slice(0, k);
  if (d?.v !== 1 || !Array.isArray(d.sessions)) throw new Error('這不是這個 app 的備份檔');
  st.name = s(d.name, 12); st.goal = GOALS[d.goal] ? d.goal : 'muscle'; st.days = n(d.days, 1, 6) || 2; st.minutes = n(d.minutes, 20, 180) || 60; st.exp = d.exp ? 1 : 0;
  st.focus = MUSCLES[d.focus] ? d.focus : ''; st.perKg = n(d.perKg, 1, 2.4) || 1.6; st.since = n(d.since, 0, 9e12) || Date.now();
  for (const [id, g] of Object.entries(d.gyms || {})) if (/^\w{1,24}$/.test(id)) st.gyms[id] = { name: s(g.name, 20) || '健身房', equip: (g.equip || []).filter(k => EQUIP[k]), crowd: id === 'ncu', limit: n(g.limit, 0, 300) || 0, ok: !!g.ok };
  st.gym = st.gyms[d.gym] ? d.gym : 'ncu';
  st.custom = (d.custom || []).filter(c => /^c\w{1,24}$/.test(c.id) && MUSCLES[c.main] && ['kg', 'db', 'bw', 'sec', 'min'].includes(c.load)).map(c => ({ id: c.id, name: s(c.name, 20), main: c.main, load: c.load }));
  const known = new Set([...LIST.map(e => e.id), ...st.custom.map(c => c.id)]);
  const session = x => ({
    start: n(x.start, 1, 9e12), end: n(x.end, 0, 9e12) || null, gym: st.gyms[x.gym] ? x.gym : 'ncu', plan: n(x.plan, 0, 9), name: s(x.name, 20), crowd: n(x.crowd, 0, 999), quiet: !!x.quiet,
    sets: (x.sets || []).filter(y => known.has(y.ex) && n(y.reps, 1, 999) != null).map(y => ({ ex: y.ex, kg: n(y.kg, 0, 600) || 0, reps: n(y.reps, 1, 999), rest: n(y.rest, 0, 3600), t: n(y.t, 0, 9e12) })),
  });
  st.sessions = d.sessions.map(session).filter(x => x.start && x.sets.length);
  st.inbody = (d.inbody || []).map(i => ({ date: s(i.date, 10), kg: n(i.kg, 25, 300), smm: n(i.smm, 5, 100), pbf: n(i.pbf, 2, 70), bmr: n(i.bmr, 500, 5000), arm: n(i.arm, 40, 250), trunk: n(i.trunk, 40, 250), leg: n(i.leg, 40, 250) })).filter(i => /^\d{4}-\d\d-\d\d$/.test(i.date) && i.kg).sort((a, b) => a.date.localeCompare(b.date));
  for (const [day, f] of Object.entries(d.food || {})) if (/^\d{4}-\d\d-\d\d$/.test(day)) st.food[day] = { goal: n(f.goal, 20, 400), items: (f.items || []).filter(i => n(i.p, 0, 300) != null).map(i => ({ name: s(i.name, 20), p: +i.p })) };
  for (const [id, v] of Object.entries(d.rest || {})) if (known.has(id) && n(v, 15, 600)) st.rest[id] = +v;
  return st;
}
