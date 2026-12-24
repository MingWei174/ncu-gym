// 主畫面：可以拖、可以縮放的松鼠鎮。畫法在 town.js，規則在 core.js
import { html, useEffect, useMemo, useRef, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { EX, HALL, MUSCLES } from './data.js';
import { drawDoll, still } from './doll.js';
import { ready } from './figure.js';
import { dayText, Moves } from './log.js';
import { DRAW } from './marks.js';
import { inRegion, MARKS, REGIONS, rewards } from './rewards.js';
import { drawBoss } from './sprite.js';
import * as T from './town.js';
import { Art, Icon, Sheet, vibrate } from './ui.js';

const { A, P, PITCH, ROAD, rand } = T, RING = PITCH + 1;   // RING：擂台中心
const far = (i, j) => Math.max(Math.abs(i), Math.abs(j));
// 街廓 (i, j)：正中間是重訓室，前面是擂台和鎮口；兩個座標都是偶數的留給地標，其他是建地，偶爾一座公園
const SITE = Object.fromEntries(Object.entries(MARKS).map(([id, m]) => [`${m[3]},${m[4]}`, id]));
const kind = (i, j) => (!i && !j ? 'gym' : i === 1 && j === 1 ? 'plaza' : i === 2 && j === 2 ? 'gate' : SITE[`${i},${j}`] ? 'site' : (i === -1 && j === -1) || (far(i, j) > 1 && rand(i * 13 + j * 7 + 5) > .86) ? 'park' : 'lots');
// 第 n 塊建地在哪：從重訓室旁邊開始，一圈一圈往外
const LOTS = []; let ring = 0;
function lot(n) {
  for (; LOTS.length <= n; ring++) {
    const out = []; for (let i = -ring; i <= ring; i++) for (let j = -ring; j <= ring; j++) if (far(i, j) === ring && kind(i, j) === 'lots') out.push([i, j]);
    const w = ([i, j]) => (Math.abs(i) + Math.abs(j)) * 2 - i - j; out.sort((a, b) => w(a) - w(b));
    for (const [i, j] of out) for (const [x, y] of [[0, 1], [1, 0], [1, 1], [0, 0]]) LOTS.push({ x: i * PITCH + x, y: j * PITCH + y, i, j });
  }
  return LOTS[n];
}

// ---------- 鎮上有什麼：有變動才重算 ----------
// 蓋到哪，跑道就鋪到哪；還沒輪到的地先長著樹。marks：解鎖的地標，離得遠的會鋪一條路過去；soon：快蓋好的 [代號, 進度]
export function layout(list, marks = [], soon = []) {
  const used = new Map(list.map(b => [b.at, b])), n = Math.ceil((Math.max(12, ...used.keys()) + 4) / 4) * 4, roads = new Map(), items = [], add = (x, y, o) => items.push({ x, y, d: x + y, ...o });
  lot(n - 1); const R = Math.max(...LOTS.slice(0, n).map(l => far(l.i, l.j))), on = (i, j) => roads.has(`${i},${j}`), open = new Set([...marks, ...soon.map(x => x[0])]), half = new Map(soon), pave = (i, j) => { const id = SITE[`${i},${j}`]; if (!on(i, j)) roads.set(`${i},${j}`, { i, j, kind: open.has(id) ? 'mark' : kind(i, j), id }); };
  for (const [i, j] of [[0, 0], [1, 1], [2, 2], [-1, -1], ...LOTS.slice(0, n).map(l => [l.i, l.j])]) pave(i, j);
  for (let i = 1 - R; i < R; i++) for (let j = 1 - R; j < R; j++) pave(i, j);   // 被包在鎮裡面的公園
  const built = new Set(roads.keys()); let E = R;
  for (const id of open) { const [, , , i, j] = MARKS[id], f = far(i, j); E = Math.max(E, f); for (let k = f; k > 0; k--) pave(Math.round(i * k / f), Math.round(j * k / f)); }
  let next = 0; while (used.has(next)) next++;
  const wood = (x, y, s) => add(x, y, { tree: Math.sin(x * .55 + 1) + Math.cos(y * .5) > .2 + (rand(s) - .5) ? 2 + Math.floor(rand(s + 7) * 3) : Math.floor(rand(s + 9) * 2) });
  for (let q = 0; q < n; q++) {
    const l = LOTS[q], b = used.get(q);
    if (b) add(l.x + .5, l.y + .5, { b, lot: l }); else if (q === next) add(l.x, l.y, { next: 1, d: -1e6 });
    else for (const [x, y, s] of [[.3, .34, q], [.7, .68, q + 90]]) if (rand(s * 3.3) > .22) wood(l.x + x, l.y + y, s);
  }
  for (const { i, j, kind: k, id } of roads.values()) {
    if (k === 'mark') add(i * PITCH + 1, j * PITCH + 1, { mark: id, i, j, half: half.get(id) });
    if (k === 'site') { add(i * PITCH + 1, j * PITCH + 1.1, { site: id }); for (const [x, y, s] of [[.3, .4, 1], [1.7, .4, 2], [.4, 1.7, 3]]) wood(i * PITCH + x, j * PITCH + y, i * 5 + j * 11 + s); }
    if (k === 'lots' && !built.has(`${i},${j}`)) for (let q = 0; q < 8; q++) if (rand(i * 31 + j * 7 + q) > .2) wood(i * PITCH + .3 + q % 2 + (q > 3 ? .36 : 0), j * PITCH + .34 + (q >> 1) % 2 + (q > 3 ? .34 : 0), i * 13 + j * 5 + q);   // 只是路過的地方：樹林
  }
  for (const { i, j, kind: k } of roads.values()) if (k === 'park') for (const [x, y, s] of [[.2, .3, 1], [.24, 1.8, 2], [1.8, .24, 3]]) wood(i * PITCH + x, j * PITCH + y, i * 7 + j * 3 + s);
  for (let i = -E - 5; i <= E + 6; i++) for (let j = -E - 5; j <= E + 6; j++) if (!on(i, j)) for (let k = 0; k < 9; k++) {
    const s = i * 91 + j * 17 + k, x = i * PITCH - ROAD / 2 + (k % 3 + .15 + rand(s) * .7) * PITCH / 3, y = j * PITCH - ROAD / 2 + (Math.floor(k / 3) + .15 + rand(s + 33) * .7) * PITCH / 3;
    let ok = rand(s + 5) > .14; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) if (on(a, b) && x > a * PITCH - ROAD - .22 && x < a * PITCH + 2 + ROAD + .22 && y > b * PITCH - ROAD - .22 && y < b * PITCH + 2 + ROAD + .22) ok = false;
    if (ok) wood(x, y, s);
  }
  add(1, 1, { gym: 1 }); add(PITCH * 2 + 1, PITCH * 2 + 1, { sign: 1 });
  for (const [x, y] of [[-.3, 2.3], [2.3, 2.3], [2.3, -.3], [PITCH + 2.3, 2.3], [2.3, PITCH + 2.3]]) add(x, y, { lamp: 1 });
  return { items: items.sort((a, b) => a.d - b.d), roads: [...roads.values()], R: E, n, used, next };
}
// 一隻松鼠繞著一個街廓走：位置只跟時間有關，不用記狀態。人越多，重訓室附近越擠
function stroll(n, t) {
  const [i, j] = [[0, 0], [0, 0], [0, 0], [1, 1], [1, 1], [1, 0], [0, 1], [-1, 0], [0, -1]][Math.floor(rand(n + 11) * 9)], d = .08 + rand(n + 21) * (ROAD - .16), w = 2 + d * 2, turn = rand(n + 31) > .5 ? 1 : -1;
  const s = ((t * (.24 + rand(n + 41) * .2) * turn + rand(n) * w * 4) % (w * 4) + w * 4) % (w * 4), side = Math.floor(s / w), k = s % w, a = i * PITCH - d, b = j * PITCH - d;
  const [x, y] = [[a + k, b], [a + w, b + k], [a + w - k, b + w], [a, b + w - k]][side], dir = (side + (turn < 0 ? 2 : 0)) % 4;   // 0 右下、1 左下、2 左上、3 右上
  return { x, y, d: x + y, n, back: dir > 1, flip: dir === 1 || dir === 2, step: Math.floor(t * 7 + n) % 4 };
}

// ---------- 畫 ----------
const ease = k => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
const pill = (ctx, x, y, text, bg = 'rgba(42,33,64,.82)', fg = '#FFFFFF', size = 11.5) => { ctx.font = `700 ${size}px GoRound, sans-serif`; const w = ctx.measureText(text).width + 13; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * .78, w, size * 1.56, size); ctx.fill(); ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + .5); };
let logo; const brand = () => { if (!logo) { logo = new Image(); logo.onload = () => T.forget('sign'); logo.src = 'icons/logo.svg'; } return logo.complete && logo.naturalWidth ? logo : null; };
// 地面先畫成比畫面大一圈的一張，拖動時只搬圖；拖出範圍、縮放停下來或鎮變大才重畫
function ground(ctx, v, d, tn) {
  const { w, h, z, res } = v, M = 180, b = v.bg, k = b && z / b.z, X = k && w / 2 - (v.x - b.x) * z - b.w / 2 * k, Y = k && h / 2 - (v.y - b.y) * z - b.h / 2 * k;
  if (b && b.map === d.map && b.tn === tn && X <= 0 && Y <= 0 && X + b.w * k >= w && Y + b.h * k >= h && (k === 1 || (v.busy && k < 1.5))) return ctx.drawImage(b.c, X, Y, b.w * k, b.h * k);
  const n = v.bg = { map: d.map, tn, x: v.x, y: v.y, z, w: w + M * 2, h: h + M * 2, c: b?.c || document.createElement('canvas') }, W = Math.round(n.w * v.dpr), H = Math.round(n.h * v.dpr);
  if (n.c.width !== W || n.c.height !== H) { n.c.width = W; n.c.height = H; }
  const g = n.c.getContext('2d', { alpha: false }), at = (x, y) => [((x - y) * A - v.x) * z + n.w / 2, ((x + y) * A / 2 - v.y) * z + n.h / 2]; g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); g.fillStyle = T.meadow(tn); g.fillRect(0, 0, n.w, n.h);
  const roads = d.map.roads.map(r => ({ ...r, p: at(r.i * PITCH, r.j * PITCH), s: (r.i + r.j * 2 + 40) % 3 })).filter(({ p: [a, e] }) => a > -170 * z && a < n.w + 170 * z && e > -150 * z && e < n.h + 40 * z), put = (key, a, e, ox, oy, f, p) => T.put(g, T.sprite(key, a, e, ox, oy, res, tn, f), ...p, z);
  for (const q of ['kerb', 'track', 'dash']) for (const r of roads) put(q, 340, 172, 170, 34, T.road[q], r.p);
  for (const r of roads) put(`lawn-${r.kind}-${r.s}`, 206, 108, 103, 5, () => T.lawn(r.kind, r.s), r.p);
  ctx.drawImage(n.c, -M, -M, n.w, n.h);
}
// v：畫面 {w, h, x, y, z, res, dpr}，x、y 是鏡頭看的地方；d：鎮上的資料；回傳每樣東西畫在哪，點選時用
export function drawTown(ctx, v, d, t) {
  const { w, h, z, res } = v, tn = d.tone, hits = [], X = w / 2 - v.x * z, Y = h / 2 - v.y * z, at = (x, y) => [(x - y) * A * z + X, (x + y) * A / 2 * z + Y], T0 = performance.now();
  const S = (key, a, b, ox, oy, draw) => T.sprite(key, a, b, ox, oy, res, tn, draw), show = (c, [x, y], s = 1) => T.put(ctx, c, x, y, z * s), see = ([a, b], m = 100) => a > -m * z && a < w + m * z && b > -40 * z && b < h + 200 * z;
  ground(ctx, v, d, tn);
  const eye = `${v.x},${v.y},${z},${w},${h}`; if (v.eye !== eye || v.seen?.map !== d.map) { v.eye = eye; v.seen = { map: d.map, list: d.map.items.filter(o => see(at(o.x, o.y))) }; }   // 鏡頭沒動，就不用重挑看得到的

  const live = []; for (let i = 0; i < Math.min(d.n || 0, 120); i++) live.push(stroll(i, t));
  if (d.me) live.push({ x: RING - .42, y: RING + .42, d: RING * 2, me: d.me });
  if (d.pet && ready()) live.push({ x: RING + .3, y: RING + .3, d: RING * 2 + .6, me: d.pet, pet: 1 });
  if (d.boss) live.push({ x: RING + .4, y: RING - .4, d: RING * 2 + .01, boss: d.boss });
  (d.pals || []).slice(0, 5).forEach((f, i) => { const [x, y] = [[-.95, .95], [.95, -.95], [-.85, -.85], [.82, .82], [0, 1]][i]; live.push({ x: RING + x, y: RING + y, d: RING * 2 + x + y, me: f, small: 1 }); });
  const all = [...v.seen.list, ...live.filter(o => see(at(o.x, o.y)))].sort((a, b) => a.d - b.d), glow = [];
  for (const o of all) {
    const p = at(o.x, o.y);
    if (o.tree != null) show(S(`tree-${o.tree}`, 74, 88, 30, 76, () => T.tree(o.tree)), p);
    else if (o.b) house(o, p);
    else if (o.mark) mark(o, p);
    else if (o.site) { const c = S('board', 64, 66, 30, 56, T.board); show(c, p); hits.push({ site: o.site, box: [p[0] - 26 * z, p[1] - 50 * z, p[0] + 26 * z, p[1] + 4 * z] }); }
    else if (o.next) { show(S('next', 104, 56, 52, 4, T.nextLot), p); const [a, b] = at(o.x + .5, o.y + .5), k = Math.abs(Math.sin(t * 2.4)) * 5; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(a, b - (13 + k) * z, 10.5 * z, 0, 7); ctx.fill(); ctx.strokeStyle = '#2F9455'; ctx.lineWidth = 3 * z; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a - 4.6 * z, b - (13 + k) * z); ctx.lineTo(a + 4.6 * z, b - (13 + k) * z); ctx.moveTo(a, b - (17.6 + k) * z); ctx.lineTo(a, b - (8.4 + k) * z); ctx.stroke(); hits.push({ next: 1, box: [a - 40 * z, b - 26 * z, a + 40 * z, b + 20 * z] }); }
    else if (o.gym) { const c = S(`gym-${d.word}`, 220, 226, 110, 122, () => T.gym(d.word)), q = at(0, 0); show(c, q); hits.push({ gym: 1, c, x: q[0], y: q[1], s: z }); if (tn === 'night') glow.push([at(2, 2), 95, .34]); }
    else if (o.sign) { const l = brand(); show(S(l ? 'sign' : 'sign0', 146, 84, 66, 74, () => T.sign(l)), p); }
    else if (o.lamp) { show(S('lamp', 26, 52, 11, 44, T.lamp), p); if (tn !== 'day') glow.push([[p[0], p[1] - 32 * z], 52, tn === 'night' ? .55 : .3]); }
    else if (o.boss) foe(o, p);
    else if (o.me) hero(o, p);
    else { const c = S(`walk-${o.n % 24}-${o.step}-${+o.back}`, 34, 34, 18, 28, () => T.walker(o.n % 24, o.step, o.back)); ctx.save(); ctx.translate(...p); if (o.flip) ctx.scale(-1, 1); show(c, [0, 0], .92); ctx.restore(); }
  }
  if (glow.length) { ctx.globalCompositeOperation = 'lighter'; for (const [[a, b], r, k] of glow) { const q = ctx.createRadialGradient(a, b, 1, a, b, r * z); q.addColorStop(0, `rgba(255,196,104,${k})`); q.addColorStop(1, 'rgba(255,160,70,0)'); ctx.fillStyle = q; ctx.fillRect(a - r * z, b - r * z, r * z * 2, r * z * 2); } ctx.globalCompositeOperation = 'source-over'; }
  if (d.sel && !d.moving) { ctx.fillStyle = 'rgba(24,17,51,.45)'; ctx.fillRect(0, 0, w, h); for (const o of all) if (o.b && (o.b.k === d.sel || d.twins?.has(o.b.k))) house(o, at(o.x, o.y)); }   // 選到一棟：其他變暗，能合成的一起亮
  if (d.moving) for (const [q, l] of LOTS.slice(0, d.map.n).entries()) if (!d.map.used.has(q)) { ctx.globalAlpha = .75 + .25 * Math.sin(t * 4); show(S('next', 104, 56, 52, 4, T.nextLot), at(l.x, l.y)); ctx.globalAlpha = 1; }
  for (const f of d.ghosts || []) { const k = ease((T0 - f.t0) / 420); if (k < 1) { const [a, b] = at(f.from.x, f.from.y), [x, y] = at(f.to.x, f.to.y); show(T.building(f.part, f.lv, res, tn), [a + (x - a) * k, b + (y - b) * k - Math.sin(k * Math.PI) * 60 * z], 1 - k * .5); } }
  return hits;

  function house({ b, lot: l }, [cx, cy]) {
    const f = d.fx?.[b.k], k = f ? (T0 - f.t0) / 1000 : 9, on = d.sel === b.k, q = at(l.x, l.y), foot = cy + 20 * z, lv = f?.kind === 'up' && k < 0 ? b.lv - 1 : b.lv, c = T.building(b.part, lv, res, tn);
    if (f?.kind === 'new' && k < 0) return;
    if (on) { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); [[-.04, -.04], [1.04, -.04], [1.04, 1.04], [-.04, 1.04]].forEach(([a, e], i) => ctx[i ? 'lineTo' : 'moveTo'](...at(l.x + a, l.y + e))); ctx.fill(); }
    let up = on ? (7 + Math.sin(t * 3) * 1.5) * z : d.sel && d.twins?.has(b.k) ? Math.abs(Math.sin(t * 4 + b.at)) * 5 * z : 0, sx = 1, sy = 1;
    if (f?.kind === 'new') { if (k < .42) up = (1 - (k / .42) ** 2) * 300 * z; else if (k < .8) { const e = Math.sin((k - .42) / .38 * Math.PI) * (1 - (k - .42) / .38); sy = 1 - .3 * e; sx = 1 + .16 * e; } }
    if (f?.kind === 'up' && k > 0 && k < .6) { const e = Math.sin(k / .6 * Math.PI); sx = sy = 1 + .17 * e; }
    ctx.save(); ctx.translate(cx, foot - up); ctx.scale(sx, sy); ctx.translate(-cx, -foot); show(c, q); T.top(ctx, b.part, lv, cx, cy, z, t + b.at, tn); ctx.restore();
    hits.push({ k: b.k, c, x: q[0], y: q[1], s: z });
    if (f?.kind === 'new' && k > .4 && k < 1) { const e = ease((k - .4) / .6); ctx.fillStyle = `rgba(255,255,255,${.85 * (1 - e)})`; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (22 + 34 * e) * z, foot - 8 * z + Math.sin(a) * (10 + 15 * e) * z, (9 - 4 * e) * z, 0, 7); ctx.fill(); } }
    if (f?.kind === 'up' && k > 0 && k < 1) { T.paint(ctx); const e = ease(k); ctx.globalAlpha = 1 - k; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 - 1.57; T.star(cx + Math.cos(a) * (14 + 44 * e) * z, cy - 44 * z + Math.sin(a) * (14 + 44 * e) * z, 6 * z, '#FFD36B'); } ctx.globalAlpha = 1; }
  }
  // 主角和狗用 24 格的快照輪播；朋友只有一格，靠輕輕起伏看起來像在呼吸
  function hero(o, [x, y]) {
    const s = (o.small ? .5 : o.pet ? .72 : .8) * z, b = o.small ? Math.sin(t * 2.6 + o.x * 9) * .02 : 0, c = still(o.me, { h: 100, res: Math.min(3, Math.max(1, Math.ceil(res * s / z * 1.1))), t: o.small ? null : t, turn: o.pet ? 10 : -12 });
    ctx.fillStyle = 'rgba(28,30,70,.2)'; ctx.beginPath(); ctx.ellipse(x + 2 * z, y, 22 * s, 8 * s, 0, 0, 7); ctx.fill(); ctx.save(); ctx.translate(x, y); ctx.scale(1 - b, 1 + b); T.put(ctx, c, 0, 0, s); ctx.restore();
    if (o.pet) { const a = x - 24 * s, e = y - 72 * s - Math.abs(Math.sin(t * 1.3)) * 3 * z; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(a - 10 * z, e - 7.5 * z, 24 * z, 15 * z, 7.5 * z); ctx.fill(); ctx.beginPath(); ctx.moveTo(a + 3 * z, e + 7 * z); ctx.lineTo(a + 12 * z, e + 12 * z); ctx.lineTo(a + 10 * z, e + 5 * z); ctx.fill(); ctx.fillStyle = '#7A3B9A'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(a - 4 * z + i * 6 * z, e, 1.8 * z, 0, 7); ctx.fill(); } }
    if (z > .75) { const Y = y + (o.small ? 8 : 11) * z; pill(ctx, x, Y, o.me.name); if (o.me.on) { const w = ctx.measureText(o.me.name).width / 2 + 6; ctx.fillStyle = o.me.on > 1 ? '#F6A034' : '#4FCB7A'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x + w, Y - 7, 4.4, 0, 7); ctx.fill(); ctx.stroke(); } }
    hits.push({ me: !o.small && !o.pet, pal: o.small && o.me.uid, pet: o.pet, box: [x - 22 * s, y - 76 * s, x + 22 * s, y + 8 * z] });
  }
  function mark(o, [cx, cy]) {
    const f = d.fx?.[`mark:${o.mark}`], k = f ? (T0 - f.t0) / 1000 : 9, q = at(o.i * PITCH, o.j * PITCH); if (k < 0) return;
    const up = k < .5 ? (1 - (k / .5) ** 2) * 320 * z : 0, c = S(`mark-${o.mark}`, 250, 310, 125, 196, DRAW[o.mark]); hits.push({ mark: o.mark, c, x: q[0], y: q[1], s: z });
    if (o.half) return build(c, q, o.half); show(c, [q[0], q[1] - up]);
    if (k > .48 && k < 1.2) { const e = ease((k - .48) / .7); ctx.fillStyle = `rgba(255,255,255,${.85 * (1 - e)})`; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (64 + 46 * e) * z, cy + Math.sin(a) * (32 + 22 * e) * z, (12 - 6 * e) * z, 0, 7); ctx.fill(); } }
  }
  // 還沒解鎖、但進度過半的地標：照進度只蓋到一部分，外面搭鷹架，上面寫幾 %
  function build(c, [a, b], k) {
    const high = (26 + k * 104) * z, E = [[-96, 48], [-48, 72], [0, 96], [48, 72], [96, 48]].map(([x, y]) => [a + x * .86 * z, b + (y - 8) * z]), pole = (pts, w, s) => { ctx.strokeStyle = s; ctx.lineWidth = w * z; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
    ctx.save(); ctx.beginPath(); ctx.rect(a - 130 * z, b + 40 * z - high, 260 * z, 400 * z); ctx.clip(); show(c, [a, b]); ctx.restore();
    for (const [x, y] of E) pole([[x, y], [x, y - high]], 2.4, '#C98B3A'); for (let h = 22 * z; h < high; h += 24 * z) { pole(E.map(([x, y]) => [x, y - h]), 2, '#F6A034'); pole([[E[0][0], E[0][1] - h], [E[1][0], E[1][1] - Math.min(high, h + 22 * z)]], 1.3, '#E3C08A'); pole([[E[4][0], E[4][1] - h], [E[3][0], E[3][1] - Math.min(high, h + 22 * z)]], 1.3, '#E3C08A'); }
    if (z > .6) pill(ctx, a, b + 62 * z, `蓋了 ${Math.round(k * 100)}%`, '#F6A034', '#2A2140');
  }
  function foe({ boss: b }, [x, y]) {
    const s = .84 * z, f = d.fx?.boss, k = f ? (T0 - f.t0) / 1000 : 9, dead = !b.left, sh = k < .45 ? Math.sin(k * 60) * 4 * z * (1 - k / .45) : 0;
    ctx.fillStyle = 'rgba(28,30,70,.2)'; ctx.beginPath(); ctx.ellipse(x + 2 * z, y, 26 * s, 9 * s, 0, 0, 7); ctx.fill(); ctx.save(); ctx.translate(x - 28 * s + sh, y - 49 * s); ctx.scale(s, s); drawBoss(ctx, 0, 0, b.kind, dead ? 0 : t, dead || k < .3); ctx.restore();
    const W = 52 * z, top = y - 60 * s; if (dead) pill(ctx, x, top + 4 * z, '打贏了', '#2F9455'); else { ctx.fillStyle = '#2A2140'; ctx.beginPath(); ctx.roundRect(x - W / 2 - 2, top - 2, W + 4, 9 * z, 5 * z); ctx.fill(); ctx.fillStyle = '#E2574C'; ctx.beginPath(); ctx.roundRect(x - W / 2, top, Math.max(5 * z, W * b.left / b.hp), 9 * z - 4, 4 * z); ctx.fill(); }
    if (k < 1.1) { ctx.globalAlpha = Math.min(1, 2.2 - k * 2); pill(ctx, x, top - (10 + k * 26) * z, `-${f.n.toLocaleString()}`, '#E2574C', '#FFFFFF', 15); ctx.globalAlpha = 1; }
    hits.push({ boss: 1, box: [x - 28 * s, y - 60 * s, x + 28 * s, y + 6 * z] });
  }
}
const hour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const HOME = [...P(RING - .72, RING - .72), Math.min(1.6, Math.max(1, Math.min(innerWidth / 620, innerHeight / 700)))];   // 一打開看到的地方：重訓室和擂台中間。螢幕大就拉近一點
export const nameOf = part => HALL[part][0];

// 把鎮的一角畫成一張不會動的圖：各頁的橫幅、第一次打開的背景、分享圖。[x, y, 放大, 往上看多少]
const SPOT = { today: [RING, RING, 1.36, 26], train: [1.05, 1.05, 1.02, 58], crowd: [1, 1.95, 1.62, 40], body: [RING - .25, RING + .55, 1.75, 32], friends: [RING, RING, 1.1, 14], stats: [-1.5, 1.2, 1.2, 26], log: [1.3, -1.4, 1.2, 30], feats: [1, -4, 1.05, 44], learn: [RING + .1, RING - .1, 1.7, 40], more: [PITCH * 2 + 1, PITCH * 2 + 1, 1.25, 34], hello: [RING - .4, RING - .4, 1.1, -30], share: [RING - .85, RING - .85, 1.02, 22] };
export function picture(ctx, spot, w, h, k, data) { const [x, y, z, lift] = SPOT[spot], [a, b] = P(x, y), wide = spot === 'hello' && w > 700 ? 1.5 : 1; drawTown(ctx, { w, h, x: a, y: b - lift, z: z * wide, res: Math.min(3, Math.ceil(k * Math.max(1, z * wide) * .9)), dpr: k }, { ...data, map: layout(data.list, data.marks, data.soon), tone: spot === 'share' || spot === 'hello' ? 'day' : T.toneAt(hour()) }, 2.2); }
export function Scene({ spot, data, w, h, label }) {
  const ref = useRef();
  useEffect(() => { const cv = ref.current, k = Math.min(devicePixelRatio, 2); let off, on = false; const go = () => { if (off) return; cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d'); c.scale(k, k); picture(c, spot, w, h, k, data); if (!on && !brand()) { on = true; logo.addEventListener('load', go); } }; go(); document.fonts.load('700 18px GoRound', '人').then(go, () => {}); const stop = T.back(cv, go); return () => { off = true; stop(); }; }, [spot, w, h, data.list.length, data.n, data.word, data.look]);
  return html`<canvas ref=${ref} style=${`aspect-ratio:${w}/${h}`} role=${label ? 'img' : null} aria-label=${label} aria-hidden=${label ? null : 'true'}></canvas>`;
}
// 重訓室裡面：你的松鼠站前面，後面的小松鼠一隻 = 一個人
export function Inside({ n, word, open, note, me, pet }) {
  const W = 460, H = 224, some = Math.min(n || 0, 120), rows = Math.max(1, Math.min(6, Math.ceil(some / 15))), per = Math.ceil(some / rows), spot = [];
  for (let i = 0; i < some; i++) { const r = Math.floor(i / per), k = i % per, m = Math.min(per, some - r * per), far = rows === 1 ? .55 : r / (rows - 1); spot.push({ i, x: (k + .5 + (rand(i + 7) - .5) * .6) * W / m, y: 126 + far * 62 + rand(i + 3) * 4, s: .95 + far * .42 }); }
  return html`<${Art} w=${W} h=${H} deps=${[n, word, open, note, JSON.stringify([me.g, me.wear, pet.wear])]} label=${`重訓室裡面，${word}。果果站在前面${some ? `，後面有 ${some} 隻松鼠` : ''}`} draw=${(x, w, h, t) => {
    const tn = T.toneAt(hour()); T.put(x, T.sprite(`room-${tn}`, w, h, 0, 0, 2, 'day', () => T.room(w, h, tn)), 0, 0);
    for (const o of spot) { const beat = Math.floor(t * (4 + rand(o.i) * 3) + o.i * 1.7) % 8, f = beat < 4 ? beat : 0; x.save(); x.translate(o.x, o.y); if (rand(o.i + 60) > .5) x.scale(-1, 1); T.put(x, T.sprite(`walk-${o.i % 24}-${f}-0`, 34, 34, 18, 28, 3, 'day', () => T.walker(o.i % 24, f, false)), 0, 0, o.s); x.restore(); }
    if (!open) { x.fillStyle = 'rgba(20,14,48,.58)'; x.fillRect(0, 0, w, h); }
    const Y = h - 8, shade = (a, r) => { x.fillStyle = 'rgba(28,30,70,.28)'; x.beginPath(); x.ellipse(a, Y, r, r * .2, 0, 0, 7); x.fill(); }; shade(w / 2 + 6, 46); drawDoll(x, me, w / 2, Y, 198, { t, turn: -12, blink: t % 3.3 < .13 ? 1 : 0 }); shade(w / 2 + 128, 34); drawDoll(x, pet, w / 2 + 124, Y + 2, 158, { t: t + .8, turn: -24, blink: t % 2.9 < .13 ? 1 : 0 });
    x.fillStyle = '#5A2875'; x.beginPath(); x.roundRect(13, 23, 124, 72, 13); x.fill(); x.fillStyle = '#1D1633'; x.beginPath(); x.roundRect(17, 27, 116, 64, 10); x.fill(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFC057'; x.font = '700 28px GoRound, sans-serif'; x.fillText(word, 75, note ? 60 : 59, 106); x.fillStyle = '#E3D6F0'; x.font = '600 11.5px GoRound, sans-serif'; x.fillText('現在', 75, 38); if (note) x.fillText(note, 75, 81);
  }} />`;
}
// 單獨一棟：圖鑑、記錄表單用
export function House({ part, lv = 1, size = 76, dim }) {
  const ref = useRef(); useEffect(() => { const go = () => { const c = T.building(part, lv, 2, 'day'), cv = ref.current, x = cv.getContext('2d'); cv.width = c.width; cv.height = c.height; x.drawImage(c, 0, 0); x.scale(2, 2); T.top(x, part, lv, 64, 162, 1, .4, 'day'); }; go(); return T.back(ref.current, go); }, [part, lv]);
  return html`<canvas ref=${ref} class=${`house ${dim ? 'dim' : ''}`} style=${`width:${size}px;aspect-ratio:128/190`} aria-hidden="true"></canvas>`;
}

const calm = matchMedia('(prefers-reduced-motion: reduce)'), near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// away：有卡片蓋住地圖；side：電腦版右邊卡片的寬度，鏡頭要往左讓
export function Town({ st, up, say, data, away, side = 0, go, pen, onAdd, onPal }) {
  const cv = useRef(), tip = useRef(), W = useRef({ x: HOME[0], y: HOME[1], z: HOME[2], w: 0, h: 0, ptr: new Map(), fx: {}, ghosts: [], hits: [], view: {}, used: performance.now(), dirty: true }).current, now = useRef(), [sel, setSel] = useState(''), [moving, setMoving] = useState(false), [info, setInfo] = useState(false), [lost, setLost] = useState(false), [place, setPlace] = useState('');
  const { list, marks } = data, sig = `${list.map(b => `${b.k}${b.lv}@${b.at}`)}|${marks}|${data.soon}`, map = useMemo(() => layout(list, marks, data.soon), [sig]), cur = list.find(b => b.k === sel), twins = cur ? C.twins(list, cur) : [], twin = twins.sort((a, b) => near(LOTS[a.at], LOTS[cur.at]) - near(LOTS[b.at], LOTS[cur.at]))[0];
  now.current = { data, map, sel: cur ? sel : '', moving, away, side, list, twins: new Set(twins.map(b => b.k)) }; W.dirty = true;
  const fly = (x, y, z = W.z) => { W.v = null; W.fly = { x0: W.x, y0: W.y, z0: W.z, x, y, z, t0: performance.now() }; };
  const look = b => { const l = LOTS[b.at], [x, y] = P(l.x + .5, l.y + .5); fly(x, y - 20, Math.max(HOME[2], W.z)); };
  const visit = id => { const [, , , i, j] = MARKS[id], [x, y] = P(i * PITCH + 1, j * PITCH + 1); fly(x, y - 40, Math.max(1, Math.min(1.3, W.z))); };
  useEffect(() => { W.dirty = true; }, [side]);
  useEffect(() => { if (data.visit && !away) { visit(data.visit.id); } }, [data.visit, away]);   // 從圖鑑按「去看看」

  // 有新房子、升級、打到魔王：等看得到地圖的時候才演
  useEffect(() => {
    const is = Object.fromEntries([...list.map(b => [b.k, b.lv]), ...marks.map(id => [`mark:${id}`, 1])]), was = W.shown, t = performance.now() + 380;
    if (away && was) return;
    W.shown = { is, hp: data.boss.left, kind: data.boss.kind };
    if (!was) return;
    if (was.kind === data.boss.kind && data.boss.left < was.hp) W.fx.boss = { t0: performance.now() + 100, n: was.hp - data.boss.left };
    const sights = marks.filter(id => !was.is[`mark:${id}`]), fresh = list.filter(b => !was.is[b.k]), grown = list.filter(b => was.is[b.k] && b.lv > was.is[b.k] && !W.fx[b.k]);
    fresh.slice(0, 12).forEach((b, i) => { W.fx[b.k] = { kind: 'new', t0: t + i * 260 }; }); grown.forEach(b => { W.fx[b.k] = { kind: 'up', t0: t }; });
    if (sights.length) { sights.slice(0, 6).forEach((id, i) => { W.fx[`mark:${id}`] = { t0: t + 300 + i * 300 }; }); visit(sights[0]); setTimeout(() => vibrate([30, 60, 60]), 1100); return say(sights.length > 1 ? `解鎖 ${sights.length} 個地標：${sights.map(id => MARKS[id][0]).join('、')}` : `解鎖地標：${MARKS[sights[0]][0]}`); }
    const one = fresh[0] || grown[0]; if (!one) return;
    look(one); setTimeout(() => vibrate(30), 800);
    say(fresh.length > 1 ? `蓋好 ${fresh.length} 棟新房子` : fresh.length ? `蓋好一棟${nameOf(one.part)}` : `${nameOf(one.part)}升到 Lv.${one.lv}`);
  }, [sig, away, data.boss.left]);

  const join = () => {
    if (!twin) return say(cur.lv >= C.TOP ? '已經是最高級了' : `還要另一棟 Lv.${cur.lv} 的${nameOf(cur.part)}才能合成`);
    const t = performance.now(); W.ghosts = [{ part: twin.part, lv: twin.lv, from: LOTS[twin.at], to: LOTS[cur.at], t0: t }]; W.fx[cur.k] = { kind: 'up', t0: t + 400 };
    up(s => { C.merge(s, cur.k, twin.k); }); setTimeout(() => vibrate([20, 60, 40]), 400); say(`合成 Lv.${cur.lv + 1} 的${nameOf(cur.part)}`);
  };

  useEffect(() => {
    const el = cv.current, ctx = el.getContext('2d', { alpha: false }); let raf, last = 0, quiet;
    const fit = () => { const D = Math.min(devicePixelRatio, 2); W.w = el.clientWidth; W.h = el.clientHeight; el.width = W.w * D; el.height = W.h * D; W.D = D; W.dirty = true; };
    const ro = new ResizeObserver(fit); ro.observe(el); fit(); document.fonts.ready.then(() => { T.forget('gym'); W.dirty = true; }); const stop = T.back(el, () => { W.view.bg = null; W.dirty = true; });
    const clamp = () => { const R = (now.current.map.R + 1) * PITCH, m = a => Math.min(R + 1, Math.max(-R, a)), x = m((W.y / (A / 2) + W.x / A) / 2), y = m((W.y / (A / 2) - W.x / A) / 2); [W.x, W.y] = P(x, y); W.z = Math.min(1.9, Math.max(.55, W.z)); };
    const loop = ms => {
      raf = requestAnimationFrame(loop);
      const n = now.current, t = performance.now(); for (const k in W.fx) if (t - W.fx[k].t0 > 1300) delete W.fx[k]; W.ghosts = W.ghosts.filter(f => t - f.t0 < 420);
      const busy = W.ptr.size || W.v || W.fly || Object.keys(W.fx).length || W.ghosts.length;
      if (document.hidden || !W.w || (n.away && !W.dirty) || (!busy && !W.dirty && (calm.matches || ms - last < (t - W.used > 45e3 ? 110 : 38)))) return;   // 沒人在動就畫慢一點，省電
      const dt = Math.min(50, ms - last); last = ms; W.dirty = false;
      if (W.fly) { const f = W.fly, k = ease((t - f.t0) / 600); W.x = f.x0 + (f.x - f.x0) * k; W.y = f.y0 + (f.y - f.y0) * k; W.z = f.z0 + (f.z - f.z0) * k; if (k >= 1) W.fly = null; }
      if (W.v) { W.x -= W.v.x * dt / W.z; W.y -= W.v.y * dt / W.z; const f = .994 ** dt; W.v.x *= f; W.v.y *= f; if (Math.hypot(W.v.x, W.v.y) < .02) W.v = null; }
      clamp(); const tn = T.toneAt(hour()); if (tn !== W.tone) { W.tone = tn; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = T.meadow(tn); }   // 手機最上面的狀態列跟草地同色
      ctx.setTransform(W.D, 0, 0, W.D, 0, 0);
      const open = W.w - n.side; W.cx = open / 2; W.res = W.D * (W.z > 1.05 ? 1.5 : 1);
      ctx.save(); ctx.translate(open / 2 - W.w / 2, 0);
      Object.assign(W.view, { w: W.w + n.side, h: W.h, x: W.x + n.side / 2 / W.z, y: W.y, z: W.z, res: W.res, dpr: W.D, busy: !!busy });
      W.hits = drawTown(ctx, W.view, { ...n.data, map: n.map, sel: n.sel, twins: n.twins, moving: n.moving, fx: W.fx, ghosts: W.ghosts, tone: tn }, calm.matches ? .4 : ms / 1000); ctx.restore();
      if (n.sel && tip.current) { const l = LOTS[n.list.find(b => b.k === n.sel).at], [a, b] = P(l.x + .5, l.y + .5); tip.current.style.transform = `translate(${Math.round((a - W.x) * W.z + open / 2)}px, ${Math.round((b - W.y) * W.z + W.h / 2 + 30 * W.z)}px)`; }
      const off = Math.hypot(W.x - HOME[0], W.y - HOME[1]) * W.z > Math.min(open, W.h) * .62; if (off !== W.off) { W.off = off; setLost(off); }
    };
    raf = requestAnimationFrame(loop);
    // 手指：一根拖、兩根縮放；放開還會滑一下
    const spot = e => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }, zoom = (k, p) => { const z = Math.min(1.9, Math.max(.55, W.z * k)), q = 1 / W.z - 1 / z; W.x += (p.x - W.cx) * q; W.y += (p.y - W.h / 2) * q; W.z = z; W.dirty = true; };
    const drag = on => { clearTimeout(quiet); on ? document.body.classList.add('panning') : (quiet = setTimeout(() => document.body.classList.remove('panning'), 260)); };
    const down = e => { W.used = performance.now(); el.setPointerCapture(e.pointerId); const p = spot(e); W.ptr.set(e.pointerId, p); W.v = W.fly = null; if (W.ptr.size === 1) W.tap = { ...p, t: performance.now() }; else W.tap = null; W.trail = [{ ...p, t: performance.now() }]; };
    const move = e => {
      const a = W.ptr.get(e.pointerId); if (!a) return; const p = spot(e), other = [...W.ptr.entries()].find(([id]) => id !== e.pointerId)?.[1];
      if (W.tap && near(p, W.tap) < 7) return;
      if (W.tap) { W.tap = null; drag(true); }
      if (other) { const k = near(p, other) / (near(a, other) || 1); zoom(k, { x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 }); W.x -= (p.x - a.x) / 2 / W.z; W.y -= (p.y - a.y) / 2 / W.z; } else { W.x -= (p.x - a.x) / W.z; W.y -= (p.y - a.y) / W.z; }
      W.ptr.set(e.pointerId, p); W.trail = [...(W.trail || []), { ...p, t: performance.now() }].slice(-6);
    };
    const lift = e => {
      const p = W.ptr.get(e.pointerId); if (!W.ptr.delete(e.pointerId)) return; if (!W.ptr.size) drag(false);
      if (W.tap && e.type === 'pointerup') { W.tap = null; return el.dispatchEvent(new CustomEvent('tap', { detail: p })); }
      const a = W.trail?.[0], b = W.trail?.at(-1), dt = b && performance.now() - a.t; if (!W.ptr.size && dt > 0 && performance.now() - b.t < 60 && !calm.matches) W.v = { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt };
    };
    const wheel = e => { e.preventDefault(); W.v = W.fly = null; zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), spot(e)); };
    const keys = e => { const s = 60 / W.z, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (k) { e.preventDefault(); W.x += k[0]; W.y += k[1]; W.dirty = true; } if (e.key === '+' || e.key === '-') zoom(e.key === '+' ? 1.2 : 1 / 1.2, { x: W.cx, y: W.h / 2 }); if (e.key === 'Escape') { setSel(''); setMoving(false); } };
    const on = [['pointerdown', down], ['pointermove', move], ['pointerup', lift], ['pointercancel', lift], ['wheel', wheel, { passive: false }], ['keydown', keys]]; for (const x of on) el.addEventListener(...x);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); stop(); for (const x of on) el.removeEventListener(...x); document.body.classList.remove('panning'); };
  }, []);

  // 點到什麼：從最前面的開始找，透明的地方不算
  const inside = (h, p) => { if (h.box) return p.x > h.box[0] && p.x < h.box[2] && p.y > h.box[1] && p.y < h.box[3]; const c = h.c, k = c.width / c.w, x = ((p.x - h.x) / h.s + c.ox) * k, y = ((p.y - h.y) / h.s + c.oy) * k; return x > 0 && y > 0 && x < c.width && y < c.height && c.getContext('2d').getImageData(x, y, 1, 1).data[3] > 90; };
  const tap = ({ detail: q }) => {
    if (away) return go('');
    const p = { x: q.x - (W.cx - W.w / 2), y: q.y };
    if (moving) { const a = (q.x - W.cx) / W.z + W.x, b = (q.y - W.h / 2) / W.z + W.y, x = (b / (A / 2) + a / A) / 2, y = (b / (A / 2) - a / A) / 2, gap = l => Math.hypot(l.x + .5 - x, l.y + .5 - y), n = LOTS.slice(0, map.n).reduce((a, l, i) => (gap(l) < gap(LOTS[a]) ? i : a), 0); if (gap(LOTS[n]) > 1.1) return say('點一塊建地'); up(s => { C.move(s, sel, n); }); setMoving(false); return setSel(''); }
    const h = [...W.hits].reverse().find(x => inside(x, p)); if (!h) return setSel('');
    if (h.k) { setSel(h.k === sel ? '' : h.k); return h.k !== sel && look(list.find(b => b.k === h.k)); }
    setSel(''); h.mark || h.site ? setPlace(h.mark || h.site) : h.gym ? go('crowd') : h.boss ? go('today', 'boss') : h.pet ? go('coach') : h.me ? go('today', 'me') : h.pal ? onPal(h.pal) : onAdd();
  };
  return html`<div class="map"><canvas ref=${cv} tabindex="0" role="application" aria-label=${`松鼠鎮，${list.length} 棟建築。${data.word ? `重訓室看板：${data.word}。` : ''}方向鍵移動，加減鍵縮放。`} ontap=${tap}></canvas>
    ${cur && !moving && html`<div class="tip" ref=${tip}><div><b>${nameOf(cur.part)}</b><span>Lv.${cur.lv}</span></div><div class="row"><button onClick=${() => setInfo(true)}><${Icon} n="info" />看紀錄</button><button class=${twin ? 'hot' : ''} onClick=${join}><${Icon} n="merge" />合成</button><button onClick=${() => setMoving(true)}><${Icon} n="move" />搬家</button></div></div>`}
    ${moving && html`<div class="hint">點一塊地，${nameOf(cur?.part || 'tree')}就搬過去<button class="link" onClick=${() => setMoving(false)}>取消</button></div>`}
    ${lost && !moving && !away && html`<button class="back" onClick=${() => fly(...HOME)}><${Icon} n="home" size=${20} />回到重訓室</button>`}
    ${place && html`<${Place} st=${st} say=${say} look=${data} id=${place} onClose=${() => setPlace('')} />`}
    ${info && cur && html`<${Sheet} title=${`Lv.${cur.lv} ${nameOf(cur.part)}`} onClose=${() => setInfo(false)}><div class="row"><${House} part=${cur.part} lv=${cur.lv} size=${112} /><div><p>${cur.part === 'tree' ? '蛋白質吃夠的日子種的：' : `這幾天練${MUSCLES[cur.part]}蓋的：`}</p><p class="soft">${cur.lv < C.TOP ? `再有一棟 Lv.${cur.lv} 的${nameOf(cur.part)}，就能合成 Lv.${cur.lv + 1}。` : '最高級了，屋頂都是金的。'}</p></div></div>
      ${[...cur.from].reverse().map(([d]) => html`<div class="day" key=${d}><h3>${dayText(d)}</h3>${cur.part === 'tree' ? html`<p class="num">蛋白質 ${C.intake(st.food[d]?.items || []).p} g</p>` : (C.days(st).find(([k]) => k === d)?.[1] || []).filter(s => s.sets.some(x => EX[x.ex]?.main === cur.part)).map(s => html`<${Moves} key=${s.start} st=${st} s=${s} part=${cur.part} pen=${pen} />`)}</div>`)}
      ${cur.from.length > 1 && html`<button class="btn alt" onClick=${() => { up(s => { C.split(s, cur.k); }); setInfo(false); setSel(''); }}>拆回 ${cur.from.length} 棟</button>`}<//>`}</div>`;
}

// 單獨一個地標：圖鑑、介紹用。還沒解鎖就是影子
export function Sight({ id, size = 120, dim }) {
  const ref = useRef(); useEffect(() => { const go = () => { const c = T.sprite(`mark-${id}`, 250, 310, 125, 196, 2, 'day', DRAW[id]), cv = ref.current; cv.width = c.width; cv.height = c.height; cv.getContext('2d').drawImage(c, 0, 0); }; go(); return T.back(ref.current, go); }, [id]);
  return html`<canvas ref=${ref} class=${`house ${dim ? 'dim' : ''}`} style=${`width:${size}px;aspect-ratio:250/310`} aria-hidden="true"></canvas>`;
}
const count = n => (n >= 1e4 ? `${Math.floor(n / 1e3) / 10} 萬` : n.toLocaleString());
export const Goal = ({ f }) => html`<div class="goal"><div class="meter"><i style=${`width:${Math.min(100, f.n / f.goal * 100)}%`}></i></div><small class="num">${count(Math.min(f.n, f.goal))} / ${count(f.goal)} ${f.unit}</small></div>`;
function Place({ st, id, look, say, onClose }) {
  const [name, where, note] = MARKS[id], f = rewards(st).feats.find(x => x.id === id), [busy, setBusy] = useState(false);
  const post = async () => { setBusy(true); try { await (await import('./report.js')).postcard(st, id, look, say); } catch (e) { console.warn(e); say('圖片做不出來，等一下再試'); } finally { setBusy(false); } };
  return html`<${Sheet} title=${f.lv ? name : '地標預定地'} onClose=${onClose}><div class="sight"><${Sight} id=${id} size=${220} dim=${!f.lv} /></div>
    ${f.lv ? html`<p><b>${where}</b>　${note}</p><p class="soft">${f.how}解鎖的。圖是簡化過的樣子。</p><button class="btn" disabled=${busy} onClick=${post}>寄一張明信片</button>` : f.hint ? html`<p>這裡會蓋什麼還是秘密。提示：${f.hint}。</p>` : html`<p>${f.how}，這裡就會蓋一座地標。</p><${Goal} f=${f} />`}<//>`;
}

// 圖鑑：房子五級，蓋過的才有顏色，也可以一次合成；地標解鎖的可以按過去看
export function Dex({ st, up, say, onVisit, onClose }) {
  const [tab, setTab] = useState('house'), list = C.town(st), pairs = C.mergeAll(structuredClone(st)), feats = Object.fromEntries(rewards(st).feats.map(f => [f.id, f])), ids = Object.keys(MARKS), got = ids.filter(id => feats[id].lv).length;
  return html`<${Sheet} title="圖鑑" onClose=${onClose}><div class="chips">${[['house', '房子'], ['mark', `地標 ${got}/${ids.length}`]].map(([k, t]) => html`<button class="chip" aria-pressed=${tab === k} onClick=${() => setTab(k)}>${t}</button>`)}</div>
    ${tab === 'mark' ? html`${Object.keys(REGIONS).map(r => [r, inRegion(r)]).map(([t, group]) => html`<div key=${t}><h3>${t} <small class="num">${group.filter(id => feats[id].lv).length}/${group.length}</small></h3><div class="sights">${group.map(id => { const f = feats[id]; return html`<button disabled=${!f.lv} onClick=${() => onVisit(id)}><${Sight} id=${id} size=${104} dim=${!f.lv} /><b>${f.lv ? MARKS[id][0] : '？'}</b><small>${f.lv ? MARKS[id][1] : f.hint || f.how}</small></button>`; })}</div></div>`)}`
    : html`<p>一天練一個部位蓋一棟，那天做 4 組直接 Lv.2，8 組直接 Lv.3。兩棟一樣的可以合成高一級。</p>
    ${pairs > 0 && html`<button class="btn big" onClick=${() => { up(s => { C.mergeAll(s); }); say(`合成了 ${pairs} 次`); }}>全部合成（${pairs} 次）</button>`}
    ${Object.entries(HALL).map(([p, [name]]) => { const mine = list.filter(b => b.part === p), top = Math.max(0, ...mine.map(b => b.lv)); return html`<div class="dex"><p><b>${name}</b><small>${p === 'tree' ? '蛋白質吃夠的日子' : `練${MUSCLES[p]}`}</small></p>${[1, 2, 3, 4, 5].map(lv => { const n = mine.filter(b => b.lv === lv).length; return html`<span><${House} part=${p} lv=${lv} size=${56} dim=${lv > top} /><small class="num">${n ? `Lv.${lv} × ${n}` : `Lv.${lv}`}</small></span>`; })}</div>`; })}`}<//>`;
}
