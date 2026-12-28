// 主畫面：可以拖、可以縮放的松鼠鎮。畫法在 town.js，規則在 core.js
import { html, useEffect, useMemo, useRef, useState } from '../vendor/preact-htm.js';
import { AIR, AREAS, band, BLOCKS, BLVD, CAMPUS, cellOf, DOME, DOORWAY, HOMEY, HSR, HUB, inCity, inside, ISLE, kind, lots, LOOP, METRO, OUTER, PITCH, QUARTER, RAIL, ridge, ROAD, SEA, SEAT, shut, spot, wardOf, WAYS, YARD, zoneOf } from './campus.js';
import * as C from './core.js';
import { crewStill } from './crew.js';
import { EX, HALL, MUSCLES } from './data.js';
import { drawGood, drawMark, isLand, markArt, stirs } from './depot.js';
import { drawDoll, still } from './doll.js';
import { ready } from './figure.js';
import { HOUSE, observatory, TWELVE } from './dome.js';
import { foeStill } from './foes.js';
import { aura } from './fx.js';
import { GOODS } from './goods.js';
import * as Ground from './grounds.js';
import { garden } from './life.js';
import { dayText, Moves } from './log.js';
import { MARKS, melt, moveSite, rewards, sites } from './rewards.js';
import { copies } from './prize.js';
import { homeAt, ofKey, SIDES, sideOf, STEPS } from './duet.js';
import { BOX, boxAt, rounds } from './union.js';
import { sfx } from './sound.js';
import { PLACES, sports } from './sports.js';
import { titleOf } from './titles.js';
import { cry } from './wear.js';
import { THEMES } from './themes.js';
import * as T from './town.js';
import { rideSet } from './garage.js';
import { PLAZA, ridePic, SAY, setRide, structures, traffic } from './transit.js';
import { Art, Icon, Sheet, vibrate } from './ui.js';

const bare = k => k.split('|')[1] || k;   // deco|fl11|2 → fl11
const CITY = BLOCKS.filter(b => inCity(...b)), PLOTS = [...BLOCKS, ...OUTER].filter(p => p.join() !== DOORWAY), DOOR = DOORWAY.split(',').map(Number), plots = id => (SEAT[id] ? [...PLOTS, SEAT[id]] : id === 'gate' ? [...PLOTS, DOOR] : PLOTS);   // 這一座可以放的地方：校園、新城、模型園區、外面的空地；星宮多一格，天文台旁邊自己那一格；正門多校門口那一格
const { A, P, rand } = T, RING = PITCH + 1, FAR = .14, EDGE = RAIL.map(p => P(...p)).reduce((e, [x, y]) => [Math.min(e[0], x), Math.max(e[1], x), Math.min(e[2], y), Math.max(e[3], y)], [1e9, -1e9, 1e9, -1e9]);   // RING：擂台中心。FAR：最遠縮到多小。EDGE：鏡頭最遠能到環島鐵路
const far = (i, j) => Math.max(Math.abs(i), Math.abs(j)), gap = ([a, b], [c, d], x, y) => { const u = c - a, v = d - b, k = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); return Math.hypot(a + u * k - x, b + v * k - y); };   // 點到一段路的距離

// 環狀公路裡面、還沒蓋東西的地方種樹：一格一格想，離路、鐵路、海、機場太近的不種。只算一次
let STILL, WOODS; const within = (P, x, y) => { let on = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [p, q] = P[a], [u, v] = P[b]; if ((q > y) !== (v > y) && x < (u - p) * (y - q) / (v - q) + p) on = !on; } return on; };
const woods = () => (WOODS ||= (() => {
  const out = [], away = (P, x, y) => { let m = 1e9; for (const p of P) { const u = p[0] - x, v = p[1] - y, d = u * u + v * v; if (d < m) m = d; } return Math.sqrt(m); }, box = ([c, r, w, h], x, y) => Math.abs((x - y) / PITCH - c) < w + .5 && Math.abs((x + y - 2) / PITCH - r) < h + .8;
  const keep = [[LOOP, 1.75], [RAIL, 1.7], [METRO, 1.2], [SEA, 1.5]], ways = [[HSR, 1.4], ...BLVD.map(w => [w, 1.8]), ...WAYS.map(w => [w, 1.1])].flatMap(([l, d]) => l.slice(1).map((q, n) => [l[n], q, d]));
  for (let c = -48; c < 71; c++) for (let r = -48; r < 46; r++) {
    const i = (r + c) / 2, j = (r - c) / 2; if (i % 1 || inside(i, j) || zoneOf(i, j) || band(i, j)) continue; const m = spot(c, r), D = keep.map(([P]) => away(P, ...m)), on = within(RAIL, ...m); if ((!on && D[1] > 7) || D[3] < 1.7 || within(SEA, ...m)) continue;
    const by = keep.filter((k, n) => D[n] < k[1] + 2.4), road = ways.filter(([a, b, d]) => gap(a, b, ...m) < d + 2), thick = on ? .34 + .34 * (Math.sin(i * .5 + 2) * Math.cos(j * .43)) : .62 - D[1] * .06;   // 附近有路的格子才一棵一棵量
    for (let q = 0; q < 9; q++) { const s = (i + 60) * 131 + (j + 60) * 17 + q; if (rand(s) > thick) continue; const x = i * PITCH - .3 + (q % 3 + rand(s + 5) * .8) * .87, y = j * PITCH - .3 + (Math.floor(q / 3) + rand(s + 9) * .8) * .87; if (by.some(([P, d]) => away(P, x, y) < d) || road.some(([a, b, d]) => gap(a, b, x, y) < d) || box(AIR, x, y) || box(HUB, x, y)) continue; out.push({ x, y, s, k: `${i},${j}` }); }
  }
  return out;
})());

// ---------- 鎮上有什麼：有變動才重算 ----------
// 校園、模型園區和新城一直都在，外面的空地蓋了什麼才開什麼地。marks：解鎖的地標；soon：快蓋好的 [代號, 進度]
// at：每座地標和大型建築在哪一格；land：買到或抽到的大型建築；garden：走路種的花
export function layout(list, { marks = [], soon = [], at = {}, land = [], garden, guest } = {}) {
  const SITE = Object.fromEntries(Object.entries(at).map(([id, p]) => [p.join(), id])), used = new Map(list.map(b => [b.at, b])), items = [], add = (x, y, o) => items.push({ x, y, d: x + y, ...o }), open = new Set([...marks, ...soon.map(x => x[0]), ...land]), half = new Map(soon);
  const big = new Set([...open].filter(id => at[id]).map(id => at[id].join())); let next = 0; while (used.has(next) || (next >= HOMEY && (big.has(cellOf(next)) || shut(next)))) next++;
  const LOTS = lots(Math.max(YARD, next + 4, ...[...used.keys()].map(q => q + 4))), out = new Set([...used.keys(), next].filter(q => q >= HOMEY).map(q => q - q % 4)), yard = [...Array(HOMEY).keys(), ...[...out].flatMap(q => [q, q + 1, q + 2, q + 3])], tidy = new Set([...out].map(cellOf)), bush = [], roads = new Map(), pave = (i, j) => { const id = SITE[`${i},${j}`], k = kind(i, j); if (!roads.has(`${i},${j}`)) roads.set(`${i},${j}`, { i, j, kind: open.has(id) && k !== 'dome' ? 'mark' : inCity(i, j) || k === 'free' ? 'lots' : k === 'site' && !id ? (`${i},${j}` === DOORWAY ? 'gate' : 'park') : k, id, zone: zoneOf(i, j), ward: wardOf(i, j) }); };
  for (const [i, j] of [...CAMPUS, ...ISLE]) pave(i, j); for (const q of out) pave(LOTS[q].i, LOTS[q].j); for (const id of open) if (at[id]) pave(...at[id]);
  for (const p of [...CITY, ...QUARTER]) pave(...p);
  const blocks = [...roads.values()], grove = (x, y, s) => (Math.sin(x * .55 + 1) + Math.cos(y * .5) > .2 + (rand(s) - .5) ? 2 + Math.floor(rand(s + 7) * 3) : Math.floor(rand(s + 9) * 2)), wood = (x, y, s) => add(x, y, { tree: grove(x, y, s) });
  for (const q of yard) {
    const l = LOTS[q], b = used.get(q);
    if (b) add(l.x + .5, l.y + .5, b.deco ? { good: b.deco, k: b.k, lot: l } : { b, lot: l }); else if (q === next && !guest) add(l.x, l.y, { next: 1, d: -1e6 });
    else for (const [x, y, s] of [[.3, .34, q], [.7, .68, q + 90]]) if (rand(s * 3.3) > .52) wood(l.x + x, l.y + y, s);
  }
  for (const { i, j, kind: k, id } of blocks) {
    const x = i * PITCH, y = j * PITCH;
    if (k === 'mark' || (k === 'dome' && open.has(id))) add(x + 1, y + 1, { [GOODS[id] ? 'good' : 'mark']: id, i, j, half: half.get(id) }); if (k === 'dome' && i === DOME[0] && j === DOME[1]) add(x + 1, y + 1, { dome: 1 });
    if (k === 'site') { const door = id === 'gate' && `${i},${j}` === DOORWAY; add(x + (door ? .2 : 1), y + (door ? 1.8 : 1.1), { site: id }); for (const [a, b, s] of door ? [[.1, .3, 1], [1.8, .4, 2]] : [[.3, .4, 1], [1.7, .4, 2], [.4, 1.7, 3]]) wood(x + a, y + b, i * 5 + j * 11 + s); }
    if (k === 'park' && ridge(i, j)) add(x + 1, y + 1, { mount: (i * 3 + j * 5 + 90) % 3, i, j }); else if (k === 'park') for (const [a, b, s] of [[.4, .5, 1], [1.5, .4, 2], [.5, 1.5, 3], [1.4, 1.3, 4]]) wood(x + a, y + b, i * 7 + j * 3 + s);
    if (k === 'lots' && (inCity(i, j) || wardOf(i, j)) && !tidy.has(`${i},${j}`)) { const s = i * 7 + j * 3; wood(x + [.35, 1.6][s & 1], y + [.4, 1.5][(s >> 1) & 1], s); for (const e of [1, 2]) bush.push({ x: x + .2 + rand(s + e) * 1.6, y: y + .2 + rand(s + e * 9) * 1.6, tree: 5 }); }   // 新城還空著的地
    if (k === 'hall' || k === 'dorm') add(x + 1.2, y + 1.2, { hall: k === 'dorm' ? 1 : ((i + j) & 1 ? 2 : 0) + (i & 2 ? 4 : 0), i, j });
    if (k === 'pond') for (const [a, b] of [[.12, .3], [1.86, .24], [.2, 1.84]]) add(x + a, y + b, { tree: 5 });
  }
  // 校園外面的樹：畫在地面那張圖上，鏡頭動的時候不用重畫。forest 是 {x, y, tree}
  const forest = [...bush, ...woods().filter(f => !roads.has(f.k)).map(f => ({ ...f, tree: grove(f.x, f.y, f.s) }))];
  const [lk, av] = ['lake', 'avenue'].map(k => AREAS.find(q => q[0] === k)), LX = lk[1] * PITCH - ROAD, LY = lk[2] * PITCH - ROAD, LW = lk[3] * PITCH + ROAD, AX = av[1] * PITCH + 1, AY = av[2] * PITCH;
  for (let q = 0; q < 22; q++) { const a = q / 22 * 6.283, r = LW / 2 - .12 + (q % 2) * .1; forest.push({ x: LX + LW / 2 + Math.max(-LW / 2 + .2, Math.min(LW / 2 - .2, Math.cos(a) * r * 1.12)), y: LY + LW / 2 + Math.max(-LW / 2 + .2, Math.min(LW / 2 - .2, Math.sin(a) * r * 1.12)), tree: q % 3 ? 8 : 6 }); } forest.push({ x: LX + LW / 2 + .2, y: LY + LW / 2, tree: 6 });
  for (const s of [-1, 1]) for (let k = .1; k < av[4] * PITCH - .4; k += .84) forest.push({ x: AX + s * .92, y: AY + k, tree: 7 });
  // 松林：照格子種，留出百花川
  for (const [i, j] of CAMPUS) if (kind(i, j) === 'pines') for (let q = 0; q < 9; q++) { const s = i * 31 + j * 57 + q * 7, x = i * PITCH + .05 + (q % 3 + rand(s) * .7) * .8, y = j * PITCH + .05 + (Math.floor(q / 3) + rand(s + 5) * .7) * .8; if (Math.abs(y - PITCH * 2 + ROAD / 2) > .55 && rand(s + 9) > .14) add(x, y, { tree: 2 + Math.floor(rand(s + 3) * 3) }); }
  for (const o of (STILL ||= structures())) items.push({ ...o, set: 1 }); for (const [id, x, y] of PLAZA) add(x, y, id === 'lamp' ? { lamp: 1 } : +id === id ? { tree: id } : { prop: id });
  add(1, 1, { gym: 1 }); add(PITCH * 2 + 1, PITCH * 2 + 1, { sign: 1 });
  for (const [x, y] of [[-.3, 2.3], [2.3, 2.3], [2.3, -.3], [PITCH + 2.3, 2.3]]) add(x, y, { lamp: 1 });
  // 花沿著草地邊緣種，從擂台旁邊開始往外；太多就只畫最近的 480 朵。巨大花開在路口
  const flowers = [], beds = blocks.filter(r => ['lots', 'site', 'mark', 'park', 'plaza', 'gate'].includes(r.kind)).sort((a, b) => far(a.i - 1, a.j - 1) - far(b.i - 1, b.j - 1) || a.i + a.j - b.i - b.j), all = (garden?.list || []).flatMap(x => Array.from({ length: x.n }, (_, i) => x.hues[i % 3])), from = Math.max(0, all.length - 480);
  all.slice(from).forEach((c, n) => { const r = beds[Math.floor(n / 32) % beds.length], q = n % 32, side = q % 4, k = .12 + (Math.floor(q / 4) + .2 + rand(n) * .6) * .22, e = .1 + rand(n + 9) * .07; flowers.push({ c, v: Math.floor(rand(n + 3) * 3), x: r.i * PITCH + [k, 2 + e, 2 - k, -e][side], y: r.j * PITCH + [2 + e, 2 - k, -e, k][side] }); });
  for (let i = 0; i < Math.min(beds.length, garden?.huge || 0); i++) add(beds[i].i * PITCH - ROAD / 2, beds[i].j * PITCH - ROAD / 2, { giant: all[(i + 1) * 100 - 1] });
  return { items: items.sort((a, b) => a.d - b.d), roads: blocks, forest: forest.sort((a, b) => a.x + a.y - b.x - b.y), lots: LOTS, used, next, big, lived: new Set([...used.keys()].map(cellOf)), flowers: flowers.sort((a, b) => a.x + a.y - b.x - b.y) };
}
// 一隻松鼠繞著一個街廓走：位置只跟時間有關，不用記狀態。人越多，重訓室附近越擠
function stroll(n, t) {
  const [i, j] = [[0, 0], [0, 0], [0, 0], [1, 1], [1, 1], [1, 0], [0, 1], [-1, 0], [0, -1]][Math.floor(rand(n + 11) * 9)], d = .08 + rand(n + 21) * .2, w = 2 + d * 2, turn = rand(n + 31) > .5 ? 1 : -1;
  const s = ((t * (.24 + rand(n + 41) * .2) * turn + rand(n) * w * 4) % (w * 4) + w * 4) % (w * 4), side = Math.floor(s / w), k = s % w, a = i * PITCH - d, b = j * PITCH - d;
  const [x, y] = [[a + k, b], [a + w, b + k], [a + w - k, b + w], [a, b + w - k]][side], dir = (side + (turn < 0 ? 2 : 0)) % 4;   // 0 右下、1 左下、2 左上、3 右上
  return { x, y, d: x + y, n, back: dir > 1, flip: dir === 1 || dir === 2, step: Math.floor(t * 7 + n) % 4 };
}
// 小隊排成一列，繞著擂台散步
function parade(id, i, t) {
  const d = ROAD / 2, w = 2 + d * 2, s = ((t * .3 - i * .72) % (w * 4) + w * 4) % (w * 4), side = Math.floor(s / w), k = s % w, a = PITCH - d, [x, y] = [[a + k, a], [a + w, a + k], [a + w - k, a + w], [a, a + w - k]][side];
  return { x, y, d: x + y, crew: id, turn: [38, -38, -142, 142][side] };
}

// ---------- 畫 ----------
const ease = k => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
const pill = (ctx, x, y, text, bg = 'rgba(42,33,64,.82)', fg = '#FFFFFF', size = 11.5) => { ctx.font = `700 ${size}px GoRound, sans-serif`; const w = ctx.measureText(text).width + 13; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * .78, w, size * 1.56, size); ctx.fill(); ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + .5); };
let logo; const brand = () => { if (!logo) { logo = new Image(); logo.onload = () => T.forget('sign'); logo.src = 'icons/logo.svg'; } return logo.complete && logo.naturalWidth ? logo : null; };
// 地面先畫成比畫面大一圈的一張，拖動時只搬圖；拖出範圍、縮放停下來或鎮變大才重畫
function ground(ctx, v, d, tn) {
  const { w, h, z, res } = v, M = 180, b = v.bg, k = b && z / b.z, X = k && w / 2 - (v.x - b.x) * z - b.w / 2 * k, Y = k && h / 2 - (v.y - b.y) * z - b.h / 2 * k;
  if (b && b.map === d.map && b.tn === tn && b.th === T.theme() && X <= 0 && Y <= 0 && X + b.w * k >= w && Y + b.h * k >= h && (k === 1 || (v.busy && k < 1.5))) return ctx.drawImage(b.c, X, Y, b.w * k, b.h * k);
  const n = v.bg = { map: d.map, tn, th: T.theme(), x: v.x, y: v.y, z, w: w + M * 2, h: h + M * 2, c: b?.c || document.createElement('canvas') }, W = Math.round(n.w * v.dpr), H = Math.round(n.h * v.dpr);
  if (n.c.width !== W || n.c.height !== H) { n.c.width = W; n.c.height = H; }
  const g = n.c.getContext('2d', { alpha: false }), at = (x, y) => [((x - y) * A - v.x) * z + n.w / 2, ((x + y) * A / 2 - v.y) * z + n.h / 2]; g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); g.fillStyle = T.meadow(tn); g.fillRect(0, 0, n.w, n.h);
  const world = f => { g.save(); g.transform(z * A, z * A / 2, -z * A, z * A / 2, ...at(0, 0)); f(g); g.restore(); }, big = new Set(AREAS.map(x => x[0]));
  world(Ground.roads);
  const roads = d.map.roads.map(r => ({ ...r, p: at(r.i * PITCH, r.j * PITCH), s: (r.i + r.j * 2 + 40) % 3 })).filter(({ p: [a, e] }) => a > -170 * z && a < n.w + 170 * z && e > -150 * z && e < n.h + 40 * z), flat = roads.filter(r => !big.has(r.kind)), put = (key, a, e, ox, oy, f, p) => T.put(g, T.sprite(key, a, e, ox, oy, res, tn, f), ...p, z);
  for (const q of ['kerb', 'track', 'dash', 'walk']) for (const r of flat) if ((q === 'walk') === !!r.zone) put(q, 340, 172, 170, 34, T.road[q], r.p);
  for (const r of flat) put(`lawn-${r.kind}-${r.s}-${r.zone || r.ward || ''}`, 206, 108, 103, 5, () => T.lawn(r.kind, r.s, r.zone || r.ward), r.p);
  for (const f of d.map.flowers) { const p = at(f.x, f.y); if (p[0] > -9 && p[1] > -2 && p[0] < n.w + 9 && p[1] < n.h + 16) put(`bloom-${f.c}-${f.v}`, 16, 18, 8, 15, () => T.bloom(f.c, f.v), p); }
  world(Ground.areas);
  for (const f of d.map.forest) { const p = at(f.x, f.y); if (p[0] > -40 * z && p[1] > -4 && p[0] < n.w + 40 * z && p[1] < n.h + 80 * z) put(`tree-${f.tree}`, 74, 88, 30, 76, () => T.tree(f.tree), p); }
  ctx.drawImage(n.c, -M, -M, n.w, n.h);
}
// v：畫面 {w, h, x, y, z, res, dpr}，x、y 是鏡頭看的地方；d：鎮上的資料；回傳每樣東西畫在哪，點選時用
export function drawTown(ctx, v, d, t) {
  const { w, h, z, res } = v, tn = d.tone, hits = [], X = w / 2 - v.x * z, Y = h / 2 - v.y * z, at = (x, y) => [(x - y) * A * z + X, (x + y) * A / 2 * z + Y], T0 = performance.now();
  const S = (key, a, b, ox, oy, draw) => T.sprite(key, a, b, ox, oy, res, tn, draw), show = (c, [x, y], s = 1) => T.put(ctx, c, x, y, z * s), see = ([a, b], m = 100) => a > -m * z && a < w + m * z && b > -m * .4 * z && b < h + m * 2 * z;
  ground(ctx, v, d, tn);
  const eye = `${v.x},${v.y},${z},${w},${h}`; if (v.eye !== eye || v.seen?.map !== d.map) { v.eye = eye; v.seen = { map: d.map, list: d.map.items.filter(o => see(at(o.x, o.y), o.wide || (o.dome ? 190 : 100))) }; }   // 鏡頭沒動，就不用重挑看得到的

  const live = []; for (let i = 0; i < Math.min(d.n || 0, 120); i++) live.push(stroll(i, t));
  if (d.me) live.push({ x: RING - .42, y: RING + .42, d: RING * 2, me: d.me });
  if (d.pet && ready()) live.push({ x: RING + .3, y: RING + .3, d: RING * 2 + .6, me: d.pet, pet: 1 });
  if (d.boss) live.push({ x: RING + .42, y: RING - .42, d: RING * 2 + .01, boss: d.boss });
  if (ready()) { const c = d.crew || [], n = Math.min(8, Math.ceil(c.length / 3)), rest = c.slice(n), k = rest.length > PLACES ? Math.floor(Date.now() / 9e5) * 7 % rest.length : 0; c.slice(0, n).forEach((id, i) => live.push(parade(id, i, t))); live.push(...sports([...rest.slice(k), ...rest.slice(0, k)], t)); }   // 三分之一（最多八隻）繞擂台，其他的去運動；放不下的每十五分鐘換一批
  (d.pals || []).slice(0, 5).forEach((f, i) => { const [x, y] = [[-.95, .95], [.95, -.95], [-.85, -.85], [.82, .82], [0, 1]][i]; live.push({ x: RING + x, y: RING + y, d: RING * 2 + x + y, me: f, small: 1 }); });
  if (!d.still) for (const o of traffic(t)) live.push(o);   // 路上的車、船和飛機
  const all = [...v.seen.list, ...live.filter(o => see(at(o.x, o.y), o.wide || 100))].sort((a, b) => a.d - b.d), glow = [], held = d.carry;
  if (held?.to) aimAt(held.to);
  for (const o of all) {
    const p = at(o.x, o.y); if (held && held.id === (o.b?.k || o.k || o.mark || o.good)) continue;
    if (o.run) { const h = o.run(ctx, at, z, t, tn, res); if (h?.hub) hits.push(h); }
    else if (o.prop) drawGood(ctx, o.prop, ...at(o.x - .5, o.y - .5), z, t, tn, res);
    else if (o.mount != null) show(S(`mount-${o.mount}`, 250, 230, 125, 150, () => T.mount(o.mount)), at(o.i * PITCH, o.j * PITCH));
    else if (o.tree != null) show(S(`tree-${o.tree}`, 74, 88, 30, 76, () => T.tree(o.tree)), p);
    else if (o.b) house(o, p);
    else if (o.mark) mark(o, p);
    else if (o.dome) dome(p);
    else if (o.good) good(o, p);
    else if (o.crew) { const c = crewStill(o.crew, { h: o.h || 44, res: Math.min(3, Math.ceil(res)), t: o.tt ?? t * 1.6 + o.x, act: o.act || 'step', turn: Math.abs(o.turn) }); if (!o.sink) { ctx.fillStyle = 'rgba(28,30,70,.18)'; ctx.beginPath(); ctx.ellipse(p[0] + z, p[1], 9 * z, 3.4 * z, 0, 0, 7); ctx.fill(); } ctx.save(); ctx.translate(...p); if (o.sink) { ctx.beginPath(); ctx.rect(-40 * z, -80 * z, 80 * z, 82 * z); ctx.clip(); } if (o.turn < 0) ctx.scale(-1, 1); T.put(ctx, c, 0, ((o.sink || 0) - (o.lift || 0)) * z, z); ctx.restore();   // sink：泡在水裡幾像素，水面以下不畫；lift：跳起來   // 往左走就把往右走的翻過來，少畫一半
      hits.push({ crew: 1, box: [p[0] - 14 * z, p[1] - 38 * z, p[0] + 14 * z, p[1] + 5 * z] }); }
    else if (o.giant) { const w = Math.sin(t * 1.1 + o.x) * .035; ctx.save(); ctx.translate(...p); ctx.rotate(w); show(S(`giant-${o.giant}`, 60, 78, 30, 70, () => T.giant(o.giant)), [0, 0]); ctx.restore(); hits.push({ crew: 1, box: [p[0] - 18 * z, p[1] - 62 * z, p[0] + 18 * z, p[1]] }); }
    else if (o.hall != null) show(S(`hall-${o.hall}`, 220, 210, 110, 106, () => T.hall(o.hall)), at(o.i * PITCH, o.j * PITCH));
    else if (o.site) { const c = S('board', 64, 66, 30, 56, T.board); show(c, p); hits.push({ site: o.site, box: [p[0] - 26 * z, p[1] - 50 * z, p[0] + 26 * z, p[1] + 4 * z] }); }
    else if (o.next) { show(S('next', 104, 56, 52, 4, T.nextLot), p); const [a, b] = at(o.x + .5, o.y + .5), k = Math.abs(Math.sin(t * 2.4)) * 5; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(a, b - (13 + k) * z, 10.5 * z, 0, 7); ctx.fill(); ctx.strokeStyle = '#2F9455'; ctx.lineWidth = 3 * z; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a - 4.6 * z, b - (13 + k) * z); ctx.lineTo(a + 4.6 * z, b - (13 + k) * z); ctx.moveTo(a, b - (17.6 + k) * z); ctx.lineTo(a, b - (8.4 + k) * z); ctx.stroke(); hits.push({ next: 1, box: [a - 40 * z, b - 26 * z, a + 40 * z, b + 20 * z] }); }
    else if (o.gym) { const c = S(`gym-${d.word}`, 220, 226, 110, 122, () => T.gym(d.word)), q = at(0, 0); show(c, q); hits.push({ gym: 1, c, x: q[0], y: q[1], s: z }); if (tn === 'night') glow.push([at(2, 2), 95, .34]); }
    else if (o.sign) { const l = brand(); show(S(l ? 'sign' : 'sign0', 146, 84, 66, 74, () => T.sign(l)), p); hits.push({ sign: 1, box: [p[0] - 62 * z, p[1] - 66 * z, p[0] + 62 * z, p[1] - 14 * z] }); }
    else if (o.lamp) { show(S('lamp', 26, 52, 11, 44, T.lamp), p); if (tn !== 'day') glow.push([[p[0], p[1] - 32 * z], 52, tn === 'night' ? .55 : .3]); }
    else if (o.boss) foe(o, p);
    else if (o.me) hero(o, p);
    else { const c = S(`walk-${o.n % 24}-${o.step}-${+o.back}`, 34, 34, 18, 28, () => T.walker(o.n % 24, o.step, o.back)); ctx.save(); ctx.translate(...p); if (o.flip) ctx.scale(-1, 1); show(c, [0, 0], .92); ctx.restore(); }
  }
  if (glow.length) { ctx.globalCompositeOperation = 'lighter'; for (const [[a, b], r, k] of glow) { const q = ctx.createRadialGradient(a, b, 1, a, b, r * z); q.addColorStop(0, `rgba(255,196,104,${k})`); q.addColorStop(1, 'rgba(255,160,70,0)'); ctx.fillStyle = q; ctx.fillRect(a - r * z, b - r * z, r * z * 2, r * z * 2); } ctx.globalCompositeOperation = 'source-over'; }
  if (d.sel && !d.moving) { ctx.fillStyle = 'rgba(24,17,51,.45)'; ctx.fillRect(0, 0, w, h); for (const o of all) if (o.b && (o.b.k === d.sel || d.twins?.has(o.b.k))) house(o, at(o.x, o.y)); }   // 選到一棟：其他變暗，能合成的一起亮
  const mode = held?.type || d.moving; if (mode) {   // 選地、拖著走的時候：能放的地全部亮起來，外面的空地也算。一次畫完，很多塊也不會慢
    const s = mode === 'site' ? 2 : 1, L = s > 1 ? plots(held?.id || d.lift).filter(p => !d.map.lived.has(p.join())).map(([i, j]) => [i * PITCH, j * PITCH]) : d.map.lots.slice(0, YARD).filter((l, q) => !d.map.used.has(q) && !shut(q) && !d.map.big.has(`${l.i},${l.j}`)).map(l => [l.x, l.y]);
    ctx.beginPath(); for (const [x, y] of L) if (see(at(x + s / 2, y + s / 2))) { [[.07, .07], [s - .07, .07], [s - .07, s - .07], [.07, s - .07]].forEach(([a, e], i) => ctx[i ? 'lineTo' : 'moveTo'](...at(x + a, y + e))); ctx.closePath(); }
    ctx.globalAlpha = held ? .45 : .7 + .25 * Math.sin(t * 4); ctx.fillStyle = 'rgba(201,237,184,.55)'; ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(.8, 2.2 * z); ctx.setLineDash(z > .5 ? [5 * z, 5 * z] : []); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  for (const f of d.ghosts || []) { const k = ease((T0 - f.t0) / 420); if (k < 1) { const [a, b] = at(f.from.x, f.from.y), [x, y] = at(f.to.x, f.to.y); show(T.building(f.part, f.lv, res, tn), [a + (x - a) * k, b + (y - b) * k - Math.sin(k * Math.PI) * 60 * z], 1 - k * .5); } }
  if (z < .42 && !d.moving && !held) for (const [id, [name, , , , , c, r]] of Object.entries(ZONES)) if (r != null) { const [a, b] = at(...spot(c, r)); if (!see([a, b])) continue; pill(ctx, a, b, name, 'rgba(90,40,117,.92)', '#FFFFFF', 13); const w = ctx.measureText(name).width / 2 + 12; hits.push({ zone: id, box: [a - w, b - 15, a + w, b + 15] }); }
  if (d.weather) Ground.sky(ctx, w, h, t, v.x * z, v.y * z);
  if (held) lifted();
  return hits;

  // 拖動：手上這一座跟著手指，底下亮出會放到哪
  function frame(x, y, s, c) { ctx.strokeStyle = c; ctx.lineWidth = 3.4 * z; ctx.lineJoin = 'round'; ctx.beginPath(); [[.04, .04], [s - .04, .04], [s - .04, s - .04], [.04, s - .04]].forEach(([a, e], i) => ctx[i ? 'lineTo' : 'moveTo'](...at(x + a, y + e))); ctx.closePath(); ctx.stroke(); }
  function aimAt({ x, y, s, swap }) { const p = [[0, 0], [s, 0], [s, s], [0, s]].map(([a, e]) => at(x + a, y + e)); ctx.fillStyle = swap ? 'rgba(246,160,52,.55)' : 'rgba(255,255,255,.6)'; ctx.beginPath(); p.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](...q)); ctx.fill(); frame(x, y, s, swap ? '#F6A034' : '#FFFFFF'); }
  function lifted() {
    const { id, x, y, t0, to, why } = held, k = ease((T0 - t0) / 200), q = [x + X, y + Y + (0 - 14 * k) * z], o = all.find(a => (a.b?.k || a.k || a.mark || a.good) === id), side = o?.lot ? 1 : 2; if (!o) return; q[0] = x * z + X; q[1] = y * z + Y - (side * A / 2 + 16 * k) * z;
    ctx.fillStyle = 'rgba(28,30,70,.28)'; ctx.beginPath(); ctx.ellipse(q[0], q[1] + (side * A / 2 + 20 * k) * z, 34 * side * z, 16 * side * z, 0, 0, 7); ctx.fill(); ctx.save(); ctx.translate(q[0], q[1]); ctx.scale(1 + .05 * k, 1 + .05 * k); ctx.rotate(Math.sin(T0 / 130) * .018);
    if (o.b) { T.under(ctx, o.b.part, o.b.lv, 0, A / 2 * z, z, t, tn); show(T.building(o.b.part, o.b.lv, res, tn), [0, 0]); T.top(ctx, o.b.part, o.b.lv, 0, A / 2 * z, z, t, tn); } else if (o.good) drawGood(ctx, o.good, 0, 0, z, t, tn, res); else drawMark(ctx, o.mark, 0, 0, z, t, tn, res); ctx.restore();
    pill(ctx, q[0], q[1] + (side * A + 22) * z, to ? (to.swap ? '放開就交換位置' : '放開就放這裡') : why || '這裡不能放', to ? (to.swap ? '#F6A034' : '#2F9455') : '#8A2E2E', to?.swap ? '#2A2140' : '#FFFFFF', 13);
  }
  // 天文台，和外圈還空著的星座圓台：點了都打開星座賞的收集表
  function dome(p) {
    const own = TWELVE.map(s => d.land?.includes(HOUSE[s.id])); hits.push({ dome: 1, c: observatory(ctx, ...p, z, t, tn, res, own), x: p[0], y: p[1], s: z });
    TWELVE.forEach((s, i) => { if (own[i]) return; const [a, b] = SEAT[HOUSE[s.id]], [x, y] = at(a * PITCH + 1, b * PITCH + 1); hits.unshift({ dome: 1, box: [x - 70 * z, y - 34 * z, x + 70 * z, y + 34 * z] }); });
  }
  function good(o, [cx, cy]) {
    const f = d.fx?.[`good:${o.k || o.good}`], k = f ? (T0 - f.t0) / 1000 : 9, q = o.lot ? at(o.lot.x, o.lot.y) : at(o.i * PITCH, o.j * PITCH); if (k < 0) return;
    const up = k < .5 ? (1 - (k / .5) ** 2) * 320 * z : 0, c = drawGood(ctx, o.good, q[0], q[1] - up, z, t, tn, res); if (!c) return; hits.push({ good: o.good, id: o.k || o.good, c, x: q[0], y: q[1], s: z }); if (d.sel === o.k && o.k) frame(o.lot.x, o.lot.y, 1, '#FFFFFF');
    if (k > .48 && k < 1.2) { const e = ease((k - .48) / .7), w = o.lot ? .5 : 1; ctx.fillStyle = `rgba(255,255,255,${.85 * (1 - e)})`; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (64 + 46 * e) * z * w, cy + Math.sin(a) * (32 + 22 * e) * z * w, (12 - 6 * e) * z * w, 0, 7); ctx.fill(); } }
  }
  function house({ b, lot: l }, [cx, cy]) {
    const f = d.fx?.[b.k], k = f ? (T0 - f.t0) / 1000 : 9, on = d.sel === b.k, q = at(l.x, l.y), foot = cy + 20 * z, lv = f?.kind === 'up' && k < 0 ? b.lv - 1 : b.lv, c = T.building(b.part, lv, res, tn);
    if (f?.kind === 'new' && k < 0) return;
    if (on) { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); [[-.04, -.04], [1.04, -.04], [1.04, 1.04], [-.04, 1.04]].forEach(([a, e], i) => ctx[i ? 'lineTo' : 'moveTo'](...at(l.x + a, l.y + e))); ctx.fill(); }
    let up = on ? (7 + Math.sin(t * 3) * 1.5) * z : d.sel && d.twins?.has(b.k) ? Math.abs(Math.sin(t * 4 + b.at)) * 5 * z : 0, sx = 1, sy = 1;
    if (f?.kind === 'new') { if (k < .42) up = (1 - (k / .42) ** 2) * 300 * z; else if (k < .8) { const e = Math.sin((k - .42) / .38 * Math.PI) * (1 - (k - .42) / .38); sy = 1 - .3 * e; sx = 1 + .16 * e; } }
    if (f?.kind === 'up' && k > 0 && k < .6) { const e = Math.sin(k / .6 * Math.PI); sx = sy = 1 + .17 * e; }
    ctx.save(); ctx.translate(cx, foot - up); ctx.scale(sx, sy); ctx.translate(-cx, -foot); T.under(ctx, b.part, lv, cx, cy, z, t + b.at, tn); show(c, q); T.top(ctx, b.part, lv, cx, cy, z, t + b.at, tn); ctx.restore();
    hits.push({ k: b.k, c, x: q[0], y: q[1], s: z });
    if (f?.kind === 'new' && k > .4 && k < 1) { const e = ease((k - .4) / .6); ctx.fillStyle = `rgba(255,255,255,${.85 * (1 - e)})`; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (22 + 34 * e) * z, foot - 8 * z + Math.sin(a) * (10 + 15 * e) * z, (9 - 4 * e) * z, 0, 7); ctx.fill(); } }
    if (f?.kind === 'up' && k > 0 && k < 1) { T.paint(ctx); const e = ease(k); ctx.globalAlpha = 1 - k; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 - 1.57; T.star(cx + Math.cos(a) * (14 + 44 * e) * z, cy - 44 * z + Math.sin(a) * (14 + 44 * e) * z, 6 * z, '#FFD36B'); } ctx.globalAlpha = 1; }
  }
  // 主角和狗用 24 格的快照輪播；朋友只有一格，靠輕輕起伏看起來像在呼吸
  function hero(o, [x, y]) {
    const s = (o.small ? .5 : o.pet ? .72 : .8) * z, b = o.small ? Math.sin(t * 2.6 + o.x * 9) * .02 : 0, c = still(o.me, { h: 100, res: Math.min(3, Math.max(1, Math.ceil(res * s / z * 1.1))), t: o.small ? null : t, turn: o.pet ? 10 : -12 });
    ctx.fillStyle = 'rgba(28,30,70,.2)'; ctx.beginPath(); ctx.ellipse(x + 2 * z, y, 22 * s, 8 * s, 0, 0, 7); ctx.fill(); const badge = titleOf(o.me.title); aura(ctx, badge, x, y, 72 * s, t + o.x, 0); ctx.save(); ctx.translate(x, y); ctx.scale(1 - b, 1 + b); T.put(ctx, c, 0, 0, s); ctx.restore(); aura(ctx, badge, x, y, 72 * s, t + o.x, 1);
    if (o.pet) { const a = x - 24 * s, e = y - 72 * s - Math.abs(Math.sin(t * 1.3)) * 3 * z; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(a - 10 * z, e - 7.5 * z, 24 * z, 15 * z, 7.5 * z); ctx.fill(); ctx.beginPath(); ctx.moveTo(a + 3 * z, e + 7 * z); ctx.lineTo(a + 12 * z, e + 12 * z); ctx.lineTo(a + 10 * z, e + 5 * z); ctx.fill(); ctx.fillStyle = '#7A3B9A'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(a - 4 * z + i * 6 * z, e, 1.8 * z, 0, 7); ctx.fill(); } }
    if (z > .75) { const Y = y + (o.small ? 8 : 11) * z; pill(ctx, x, Y, o.me.name); if (o.me.on) { const w = ctx.measureText(o.me.name).width / 2 + 6; ctx.fillStyle = o.me.on > 1 ? '#F6A034' : '#4FCB7A'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x + w, Y - 7, 4.4, 0, 7); ctx.fill(); ctx.stroke(); } if (badge) pill(ctx, x, y - 80 * s, badge.name, badge.ink[1], '#FFFFFF', o.small ? 8.5 : 10); }
    hits.push({ me: !o.small && !o.pet, pal: o.small && o.me.uid, pet: o.pet, box: [x - 22 * s, y - 76 * s, x + 22 * s, y + 8 * z] });
  }
  function mark(o, [cx, cy]) {
    const f = d.fx?.[`mark:${o.mark}`], k = f ? (T0 - f.t0) / 1000 : 9, q = at(o.i * PITCH, o.j * PITCH); if (k < 0) return;
    const up = k < .5 ? (1 - (k / .5) ** 2) * 320 * z : 0, c = o.half ? markArt(o.mark, res, tn) : drawMark(ctx, o.mark, q[0], q[1] - up, z, t, tn, res); if (!c) return; hits.push({ mark: o.mark, c, x: q[0], y: q[1], s: z });
    if (o.half) return build(c, q, o.half);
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
    const f = d.fx?.boss, k = f ? (T0 - f.t0) / 1000 : 9, dead = !b.left, sh = k < .45 ? Math.sin(k * 60) * 4 * z * (1 - k / .45) : 0;
    ctx.fillStyle = 'rgba(28,30,70,.2)'; ctx.beginPath(); ctx.ellipse(x + 2 * z, y, 27 * z, 10 * z, 0, 0, 7); ctx.fill(); T.put(ctx, foeStill(b.id, { h: 98, res: Math.min(3, Math.max(1, Math.ceil(res * 1.1))), t: dead ? null : t, dead, turn: -16 }), x + sh, y, z);
    const W = 54 * z, top = y - 80 * z; if (dead) pill(ctx, x, top + 4 * z, '打贏了', '#2F9455'); else { ctx.fillStyle = '#2A2140'; ctx.beginPath(); ctx.roundRect(x - W / 2 - 2, top - 2, W + 4, 9 * z, 5 * z); ctx.fill(); ctx.fillStyle = '#E2574C'; ctx.beginPath(); ctx.roundRect(x - W / 2, top, Math.max(5 * z, W * b.left / b.hp), 9 * z - 4, 4 * z); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.75)'; for (const q of [1, 2]) ctx.fillRect(x - W / 2 + W * q / 3 - .7, top, 1.4, 9 * z - 4); }
    if (k < 1.1) { ctx.globalAlpha = Math.min(1, 2.2 - k * 2); pill(ctx, x, top - (10 + k * 26) * z, `-${f.n.toLocaleString()}`, '#E2574C', '#FFFFFF', 15); ctx.globalAlpha = 1; }
    hits.push({ boss: 1, box: [x - 30 * z, y - 82 * z, x + 30 * z, y + 6 * z] });
  }
}
// 鎮上的幾個大地方：[名字, 介紹, 看哪裡 c, r, 放大多少, 名牌浮在哪 c, r]。縮到很小的時候浮出名牌，點了飛過去；導覽圖和阿鐵帶路也用這一份
const ZONES = {
  zcampus: ['校園', '重訓室、練出來的房子、中大的地標', 1, 0, .4, -2, -11], dome: ['松鼠天文台', '圓頂和十二座星宮', 10, -13, .62, 10, -16.4], zcity: ['松果新城', '圓環、兩條大道，大房子小房子都能蓋', -23, 0, .4, -25, -18], zisle: ['台灣與離島', '各地的地標，照真的位置擺', 39, -2, .22, 40, -31],
  zair: ['松果國際機場', '每分鐘都有飛機起降', -3, -25, .42, -3, -33], zrail: ['松果車站', '環島鐵路，區間車、自強號和蒸汽火車', 1, 36, .8, 1, 33.4], zhsr: ['高鐵松果站', '從山裡鑽出來，停一下再走', 1, 28, .7], zmrt: ['捷運環狀線', '繞校園一圈，四個站', -3, -15, .62], zgate: ['中央大學正門', '出去右轉是松果大道', -8.8, 11.4, .9], zback: ['後門宵夜街', '鹹酥雞、珍奶、滷味、蛋餅', -14, -1.6, .9],
  zport: ['松果港', '靠海的新城區：碼頭、燈塔、海產攤，空地都能蓋', 18, 21, .42, 13, 12], zlulin: ['鹿林星城', '天文台後面的新城區：渾天儀、望遠鏡台、熱氣球，空地都能蓋', 22, -31, .42, 25, -39.6],
};
// 地圖要的資料，一次整理好。rw 是 rewards(st)
export const townOf = (st, rw) => ({ list: C.town(st), decos: C.decos(st), land: C.lands(st), marks: rw.marks, soon: rw.soon, at: sites(st), garden: garden(st), theme: st.theme, ride: rideSet(st.ride, id => rw.f.had.has(id)) });
const hour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const HOME = [...P(RING - .72, RING - .72), Math.min(1.6, Math.max(.84, Math.min(innerWidth / 620, innerHeight / 700)))];   // 一打開看到的地方：重訓室和擂台中間。螢幕大就拉近一點
export const nameOf = part => HALL[part][0];

// 把鎮的一角畫成一張不會動的圖：第一次打開的背景、分享圖。[x, y, 放大, 往上看多少]
const SPOT = { hello: [RING - .4, RING - .4, 1.1, -30], share: [RING - .85, RING - .85, 1.02, 22] };
export function picture(ctx, spot, w, h, k, data) { const [x, y, z, lift] = SPOT[spot], [a, b] = P(x, y), wide = spot === 'hello' && w > 700 ? 1.5 : 1; drawTown(ctx, { w, h, x: a, y: b - lift, z: z * wide, res: Math.min(3, Math.ceil(k * Math.max(1, z * wide) * .9)), dpr: k }, { ...data, map: layout([...data.list, ...(data.decos || [])], data), tone: 'day' }, 2.2); }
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
  const [w, h, X, Y] = T.lot(lv); return html`<${Art} cls=${`house ${dim ? 'dim' : ''}`} size=${size} w=${w} h=${h} every=${1e9} deps=${[part, lv]} draw=${x => { T.under(x, part, lv, X, Y + 24, 1, .4, 'day'); x.drawImage(T.building(part, lv, 2, 'day'), 0, 0, w, h); T.top(x, part, lv, X, Y + 24, 1, .4, 'day'); }} />`;
}

const calm = matchMedia('(prefers-reduced-motion: reduce)'), near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// away：有卡片蓋住地圖；side：電腦版右邊卡片的寬度，鏡頭要往左讓
export function Town({ st, up, say, data, away, side = 0, go, pen, onAdd, onPal, onSign, onStar, guest, film }) {
  const [later, again] = useState(0), cv = useRef(), tip = useRef(), W = useRef({ x: HOME[0], y: HOME[1], z: HOME[2], w: 0, h: 0, ptr: new Map(), fx: {}, ghosts: [], hits: [], view: {}, trail: [], used: performance.now(), dirty: true }).current, now = useRef(), [sel, setSel] = useState(''), [moving, setMoving] = useState(null), [info, setInfo] = useState(false), [lost, setLost] = useState(false), [place, setPlace] = useState(''), [guide, setGuide] = useState(false);
  const { list, marks, decos } = data, homes = [...list, ...decos], sig = `${homes.map(b => `${b.k}${b.lv}@${b.at}`)}|${marks}|${data.soon}|${data.land}|${JSON.stringify(data.at)}|${data.garden.n}`, map = useMemo(() => layout(homes, data), [sig]), cur = list.find(b => b.k === sel), twins = cur ? C.twins(list, cur) : [], twin = twins.sort((a, b) => near(map.lots[a.at], map.lots[cur.at]) - near(map.lots[b.at], map.lots[cur.at]))[0];
  now.current = { data, map, sel: cur ? sel : '', moving: moving?.type, lift: moving?.id, away, side, list, twins: new Set(twins.map(b => b.k)) }; W.dirty = true;
  const fly = (x, y, z = W.z) => { W.v = null; W.fly = { x0: W.x, y0: W.y, z0: W.z, x, y, z, t0: performance.now() }; };
  const look = b => { const l = map.lots[b.at], [x, y] = P(l.x + .5, l.y + .5); fly(x, y - 20, Math.max(HOME[2], W.z)); };
  const zone = id => { const [, , c, r, z] = ZONES[id]; fly(...P(...spot(c, r)), z * Math.min(1.3, Math.max(.8, W.w / 700))); };
  const visit = id => { if (ZONES[id]) return zone(id); const home = decos.find(b => b.k === id || b.deco === id); if (home) return look(home); const [i, j] = data.at[id], [x, y] = P(i * PITCH + 1, j * PITCH + 1); fly(x, y - 40, Math.max(1, Math.min(1.3, W.z))); };
  useEffect(() => { W.dirty = true; W.used = performance.now(); }, [side, away]);
  useEffect(() => { if (data.visit && !away) { visit(data.visit.id); } }, [data.visit, away]);   // 從圖鑑按「去看看」

  // 有新房子、升級、打到魔王：等看得到地圖的時候才演
  useEffect(() => {
    const is = Object.fromEntries([...list.map(b => [b.k, b.lv]), ...marks.map(id => [`mark:${id}`, 1]), ...[...decos.map(b => b.k), ...data.land].map(id => [`good:${id}`, 1])]), was = W.shown, t = performance.now() + 380;
    if (guest || (away && was)) return;
    if (was && document.querySelector('dialog.peel[open]')) { const id = setInterval(() => !document.querySelector('dialog.peel[open]') && (clearInterval(id), again(n => n + 1)), 300); return () => clearInterval(id); }   // 籤、扭蛋、寶箱還沒打開，先別說蓋好了什麼，會破梗
    W.shown = { is, hp: data.boss.left, kind: data.boss.id };
    if (!was) return;
    if (was.kind === data.boss.id && data.boss.left < was.hp) W.fx.boss = { t0: performance.now() + 100, n: was.hp - data.boss.left };
    const sights = marks.filter(id => !was.is[`mark:${id}`]), fresh = list.filter(b => !was.is[b.k]), grown = list.filter(b => was.is[b.k] && b.lv > was.is[b.k] && !W.fx[b.k]);
    fresh.slice(0, 12).forEach((b, i) => { W.fx[b.k] = { kind: 'new', t0: t + i * 260 }; }); grown.forEach(b => { W.fx[b.k] = { kind: 'up', t0: t }; });
    const bought = [...data.land, ...decos.map(b => b.k)].filter(id => !was.is[`good:${id}`]); if (bought.length) { bought.slice(0, 6).forEach((id, i) => { W.fx[`good:${id}`] = { t0: t + 300 + i * 300 }; }); visit(bought[0]); setTimeout(() => vibrate([30, 60, 60]), 1100); return void setTimeout(() => document.querySelector('dialog[open]') || say(`${[...new Set(bought.map(id => GOODS[bare(id)].name))].join('、')}蓋好了。長按可以拖著搬家`), 120); }   // 還在開獎就先不說，字才不會蓋在獎品上
    if (sights.length) return film('build', { id: sights[0] }, () => { sights.slice(0, 6).forEach((id, i) => { W.fx[`mark:${id}`] = { t0: performance.now() + 500 + i * 300 }; }); visit(sights[0]); say(sights.length > 1 ? `解鎖 ${sights.length} 個地標：${sights.map(id => MARKS[id][0]).join('、')}` : `解鎖地標：${MARKS[sights[0]][0]}`); });
    const one = fresh[0] || grown[0]; if (!one) return;
    look(one); setTimeout(() => vibrate(30), 800);
    say(fresh.length > 1 ? `蓋好 ${fresh.length} 棟新房子` : fresh.length ? `蓋好一棟${nameOf(one.part)}` : `${nameOf(one.part)}升到 Lv.${one.lv}`);
  }, [sig, away, data.boss?.left, later]);

  const join = () => {
    if (!twin) return say(cur.lv >= C.topOf(cur.part) ? '已經是最高級了' : homeAt(cur.part) ? `不用合成，再抽到 ${STEPS[cur.lv] - cur.n} 份就升到 Lv.${cur.lv + 1}` : `還要另一棟 Lv.${cur.lv} 的${nameOf(cur.part)}才能合成`);
    const t = performance.now(); W.ghosts = [{ part: twin.part, lv: twin.lv, from: map.lots[twin.at], to: map.lots[cur.at], t0: t }]; W.fx[cur.k] = { kind: 'up', t0: t + 400 };
    up(s => { C.merge(s, cur.k, twin.k); }); setTimeout(() => { vibrate([20, 60, 40]); sfx('merge'); }, 400); say(`合成 Lv.${cur.lv + 1} 的${nameOf(cur.part)}`);
  };

  useEffect(() => {
    const el = cv.current, ctx = el.getContext('2d', { alpha: false }); let raf, last = 0, quiet;
    const fit = () => { const D = Math.min(devicePixelRatio, 2); W.w = el.clientWidth; W.h = el.clientHeight; el.width = W.w * D; el.height = W.h * D; W.D = D; W.dirty = true; };
    const ro = new ResizeObserver(fit); ro.observe(el); fit(); document.fonts.ready.then(() => { T.forget('gym'); W.dirty = true; }); const stop = T.back(el, () => { W.view.bg = null; W.dirty = true; });
    const clamp = () => { W.x = Math.min(EDGE[1], Math.max(EDGE[0], W.x)); W.y = Math.min(EDGE[3], Math.max(EDGE[2], W.y)); W.z = Math.min(1.9, Math.max(FAR, W.z)); };
    const loop = ms => {
      raf = requestAnimationFrame(loop);
      const n = now.current, t = performance.now(); for (const k in W.fx) if (t - W.fx[k].t0 > 1300) delete W.fx[k]; W.ghosts = W.ghosts.filter(f => t - f.t0 < 420);
      const busy = W.ptr.size || W.carry || W.v || W.fly || Object.keys(W.fx).length || W.ghosts.length;
      if (document.hidden || !W.w || (n.away && !W.dirty) || (!busy && !W.dirty && (calm.matches || ms - last < (t - W.used > 45e3 ? 64 : W.cost > 14 ? 46 : 30)))) return;   // 沒人在動就畫慢一點，省電；畫一張要很久的裝置也慢一點
      const dt = Math.min(50, ms - last); last = ms; W.dirty = false;
      if (W.fly) { const f = W.fly, k = ease((t - f.t0) / 600); W.x = f.x0 + (f.x - f.x0) * k; W.y = f.y0 + (f.y - f.y0) * k; W.z = f.z0 + (f.z - f.z0) * k; if (k >= 1) W.fly = null; }
      if (W.v) { W.x -= W.v.x * dt / W.z; W.y -= W.v.y * dt / W.z; const f = .994 ** dt; W.v.x *= f; W.v.y *= f; if (Math.hypot(W.v.x, W.v.y) < .02) W.v = null; }
      if (W.carry) { const { p } = W.carry, m = 64, e = W.w - n.side, dx = p.x < m ? p.x - m : p.x > e - m ? p.x - e + m : 0, dy = p.y < m + 40 ? p.y - m - 40 : p.y > W.h - m - 90 ? p.y - W.h + m + 90 : 0; W.x += dx * dt * .007 / W.z; W.y += dy * dt * .007 / W.z; aim(); }   // 拖到畫面邊緣，鏡頭跟著走
      T.setTheme(n.data.theme); setRide(n.data.ride); clamp(); const tn = T.theme().night ? 'night' : T.toneAt(hour()); if (tn !== W.tone || W.skin !== n.data.theme) { W.tone = tn; W.skin = n.data.theme; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = T.meadow(tn); }   // 手機最上面的狀態列跟草地同色
      ctx.setTransform(W.D, 0, 0, W.D, 0, 0);
      const open = W.w - n.side; W.cx = open / 2; W.res = W.D * (W.z > 1.05 ? 1.5 : 1);
      ctx.save(); ctx.translate(open / 2 - W.w / 2, 0);
      Object.assign(W.view, { w: W.w + n.side, h: W.h, x: W.x + n.side / 2 / W.z, y: W.y, z: W.z, res: W.res, dpr: W.D, busy: !!busy });
      W.hits = drawTown(ctx, W.view, { ...n.data, map: n.map, sel: n.sel, twins: n.twins, moving: n.moving, lift: n.lift, carry: W.carry, fx: W.fx, ghosts: W.ghosts, tone: tn, weather: 1 }, calm.matches ? .4 : ms / 1000); ctx.restore(); W.cost = (W.cost || 0) * .9 + (performance.now() - t) * .1;
      if (n.sel && tip.current) { const l = n.map.lots[n.list.find(b => b.k === n.sel).at], [a, b] = P(l.x + .5, l.y + .5); tip.current.style.transform = `translate(${Math.round((a - W.x) * W.z + open / 2)}px, ${Math.round((b - W.y) * W.z + W.h / 2 + 30 * W.z)}px)`; }
      const off = Math.hypot(W.x - HOME[0], W.y - HOME[1]) * W.z > Math.min(open, W.h) * .62; if (off !== W.off) { W.off = off; setLost(off); }
    };
    raf = requestAnimationFrame(loop);
    // 拖著的東西現在對準哪一塊：房子和裝飾找最近的建地，地標和大型建築找最近的街廓
    const aim = () => {
      const c = W.carry, n = now.current, x = (c.p.x - W.cx) / W.z + W.x, y = (c.p.y - 30 - W.h / 2) / W.z + W.y, u = (y / (A / 2) + x / A) / 2, v = (y / (A / 2) - x / A) / 2; Object.assign(c, { x, y, to: null, why: '' }); W.dirty = true;
      if (c.type === 'lot') { const L = n.map.lots, gap = l => Math.hypot(l.x + .5 - u, l.y + .5 - v), k = L.reduce((a, l, i) => (gap(l) < gap(L[a]) ? i : a), 0), l = L[k], own = n.map.used.get(k)?.k; if (gap(l) < 1.2 && n.map.big.has(`${l.i},${l.j}`)) c.why = '這裡有大型建築了'; else if (gap(l) < 1.2) c.to = { x: l.x, y: l.y, s: 1, n: k, swap: !!own && own !== c.id }; return; }
      const [i, j] = plots(c.id).reduce((a, b) => { const q = c => Math.hypot(c[0] * PITCH + 1 - u, c[1] * PITCH + 1 - v); return q(b) < q(a) ? b : a; }), at = n.data.at, other = Object.keys(at).find(k => at[k][0] === i && at[k][1] === j); if (n.map.lived.has(`${i},${j}`)) c.why = '這裡有小房子了'; else if (Math.hypot(i * PITCH + 1 - u, j * PITCH + 1 - v) < 2.4) c.to = { x: i * PITCH, y: j * PITCH, s: 2, key: `${i},${j}`, swap: !!other && other !== c.id && n.map.roads.some(r => r.i === i && r.j === j && r.kind === 'mark') };
    };
    W.aim = aim;
    // 手指：一根拖、兩根縮放，第三根不理；一根拖完放開還會滑一下。兩根的時候不記速度，不然會把兩根手指的距離當成滑的速度，整張地圖飛出去
    const spot = e => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }, zoom = (k, p) => { const z = Math.min(1.9, Math.max(FAR, W.z * k)), q = 1 / W.z - 1 / z; W.x += (p.x - W.cx) * q; W.y += (p.y - W.h / 2) * q; W.z = z; W.dirty = true; };
    const drag = on => { clearTimeout(quiet); on ? document.body.classList.add('panning') : (quiet = setTimeout(() => document.body.classList.remove('panning'), 260)); };
    const wake = () => { W.used = performance.now(); }, any = ['pointerdown', 'pointermove', 'touchmove', 'wheel', 'keydown']; for (const k of any) addEventListener(k, wake, { passive: true, capture: true });   // 在別頁捲動也算有人在用，不然一直看紀錄，旁邊的地圖會慢下來，要點一下才變順
    const down = e => { el.setPointerCapture(e.pointerId); if (e.isPrimary) W.ptr.clear(); const p = spot(e); W.ptr.set(e.pointerId, p); W.v = W.fly = null; clearTimeout(W.hold); if (W.ptr.size === 1) { W.tap = { ...p, t: performance.now() }; W.hold = setTimeout(() => W.tap && el.dispatchEvent(new CustomEvent('hold', { detail: p })), 420); } else W.tap = null; W.trail = [{ ...p, t: performance.now() }]; };
    const move = e => {
      const a = W.ptr.get(e.pointerId); if (!a) return; const p = spot(e), two = [...W.ptr.keys()].slice(0, 2), other = two.includes(e.pointerId) && W.ptr.get(two.find(id => id !== e.pointerId)); if (W.carry) { W.ptr.set(e.pointerId, p); W.carry.p = p; return aim(); }
      if (W.tap && near(p, W.tap) < 7) return;
      if (W.tap) { W.tap = null; clearTimeout(W.hold); drag(true); }
      if (!two.includes(e.pointerId)) return void W.ptr.set(e.pointerId, p);
      if (other) { W.pinch = performance.now(); W.dirty = true; const k = near(p, other) / (near(a, other) || 1); zoom(k, { x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 }); W.x -= (p.x - a.x) / 2 / W.z; W.y -= (p.y - a.y) / 2 / W.z; } else { W.x -= (p.x - a.x) / W.z; W.y -= (p.y - a.y) / W.z; }
      W.ptr.set(e.pointerId, p); W.trail = other ? [] : [...W.trail, { ...p, t: performance.now() }].slice(-6);
    };
    const lift = e => {
      const p = W.ptr.get(e.pointerId); if (!W.ptr.delete(e.pointerId)) return; if (!W.ptr.size) drag(false); clearTimeout(W.hold); if (W.carry) return el.dispatchEvent(new CustomEvent('put', { detail: e.type === 'pointerup' }));
      if (W.tap && e.type === 'pointerup') { W.tap = null; return el.dispatchEvent(new CustomEvent('tap', { detail: p })); }
      const n = performance.now(); if (W.ptr.size) return void (W.trail = []); const a = W.trail[0], b = W.trail.at(-1), dt = b && n - a.t; if (dt > 20 && n - b.t < 60 && n - (W.pinch || 0) > 200 && !calm.matches) { const v = Math.hypot(b.x - a.x, b.y - a.y) / dt, k = Math.min(1, 2.6 / (v || 1)) / dt; W.v = { x: (b.x - a.x) * k, y: (b.y - a.y) * k }; }
    };
    const wheel = e => { e.preventDefault(); W.v = W.fly = null; zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), spot(e)); };
    const keys = e => { const s = 60 / W.z, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (k) { e.preventDefault(); W.x += k[0]; W.y += k[1]; W.dirty = true; } if (e.key === '+' || e.key === '-') zoom(e.key === '+' ? 1.2 : 1 / 1.2, { x: W.cx, y: W.h / 2 }); if (e.key === 'Escape') { setSel(''); setMoving(null); } };
    const on = [['pointerdown', down], ['pointermove', move], ['pointerup', lift], ['pointercancel', lift], ['wheel', wheel, { passive: false }], ['keydown', keys]]; for (const x of on) el.addEventListener(...x);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); stop(); clearTimeout(W.hold); for (const k of any) removeEventListener(k, wake, true); for (const x of on) el.removeEventListener(...x); document.body.classList.remove('panning'); };
  }, []);

  // 點到什麼：從最前面的開始找，透明的地方不算
  const inside = (h, p) => { if (h.box) return p.x > h.box[0] && p.x < h.box[2] && p.y > h.box[1] && p.y < h.box[3]; const c = h.c, k = c.width / c.w, x = ((p.x - h.x) / h.s + c.ox) * k, y = ((p.y - h.y) / h.s + c.oy) * k; return x > 0 && y > 0 && x < c.width && y < c.height && c.getContext('2d').getImageData(x, y, 1, 1).data[3] > 90; };
  // 手指沒那麼準：剛好點在小東西旁邊也算
  const pick = p => { const L = [...W.hits].reverse(); for (const [dx, dy] of [[0, 0], [0, -9], [0, 9], [-9, 0], [9, 0]]) { const h = L.find(x => inside(x, { x: p.x + dx, y: p.y + dy })); if (h) return h; } };
  const tap = ({ detail: q }) => {
    if (away) return go('');
    const p = { x: q.x - (W.cx - W.w / 2), y: q.y };
    if (moving) { W.carry = { id: moving.id, type: moving.type, p: { x: q.x, y: q.y + 30 }, t0: 0 }; W.aim(); const { to, why } = W.carry; W.carry = null; if (!to) return say(why || '點一塊亮起來的地'); settle(moving.type, moving.id, to); setMoving(null); return setSel(''); }
    const h = pick(p); if (h?.zone) return zone(h.zone); if (h?.hub) return say(h.hub === 'ride' ? `${GOODS[h.id].name}：${GOODS[h.id].note}` : SAY[h.hub]); if (guest) { const b = h?.k && list.find(x => x.k === h.k), id = h && (h.good || h.mark), text = h?.dome ? '松鼠天文台' : b ? `Lv.${b.lv} ${nameOf(b.part)}` : MARKS[id] ? `${MARKS[id][0]}，${MARKS[id][1]}` : GOODS[id]?.name; return text && say(text); } if (!h) return setSel('');
    if (h.k) { setSel(h.k === sel ? '' : h.k); return h.k !== sel && look(list.find(b => b.k === h.k)); }
    setSel(''); if (!h.sign) sfx(h.pet ? (data.pet.who === 'me' ? 'squeak' : cry(data.pet.wear)) : h.me || h.crew || h.pal ? 'squeak' : h.boss ? 'hit' : 'tap'); h.dome ? setPlace('dome') : h.good ? setPlace(h.id) : h.mark || h.site ? setPlace(h.mark || h.site) : h.gym ? go('crowd') : h.boss ? go('boss') : h.crew ? go('walk') : h.sign ? onSign() : h.pet ? go('coach') : h.me ? go('today', 'me') : h.pal ? onPal(h.pal) : onAdd();
  };
  // 長按拿起來，放開就放下。蓋到一半的地標也可以搬
  const settle = (type, id, to) => up(s => { type === 'lot' ? C.move(s, id, to.n) : moveSite(s, id, to.key); });
  const hold = ({ detail: q }) => {
    if (away || moving || guest) return; const p = { x: q.x - (W.cx - W.w / 2), y: q.y }, h = pick(p), id = h && (h.k || h.id || h.mark); if (!id) return;
    W.tap = null; W.carry = { id, type: h.k || id.startsWith('deco|') ? 'lot' : 'site', p: q, t0: performance.now() }; document.body.classList.add('panning'); setSel(''); vibrate(25); W.aim();
  };
  const drop = ({ detail: ok }) => { const c = W.carry; W.carry = null; W.dirty = true; if (!ok || !c?.to) return; vibrate(15); sfx('place'); settle(c.type, c.id, c.to); };
  useEffect(() => { document.body.classList.toggle('moving', !!moving); return () => document.body.classList.remove('moving'); }, [moving]);   // 選地的時候把蓋在地圖上的東西收起來
  const relocate = id => { setPlace(''); setMoving(decos.some(b => b.k === id) ? { type: 'lot', id, name: GOODS[bare(id)].name } : { type: 'site', id, name: MARKS[id]?.[0] || GOODS[id].name }); };
  return html`<div class="map"><canvas ref=${cv} tabindex="0" role="application" aria-label=${`松鼠鎮，${list.length} 棟建築。${data.word ? `重訓室看板：${data.word}。` : ''}方向鍵移動，加減鍵縮放。`} ontap=${tap} onhold=${hold} onput=${drop}></canvas>
    ${cur && !moving && html`<div class="tip" ref=${tip}><div><b>${nameOf(cur.part)}</b><span>Lv.${cur.lv}</span></div><div class="row"><button onClick=${() => setInfo(true)}><${Icon} n="info" />看紀錄</button><button class=${twin ? 'hot' : ''} onClick=${join}><${Icon} n="merge" />合成</button><button onClick=${() => setMoving({ type: 'lot', id: sel, name: nameOf(cur.part) })}><${Icon} n="move" />搬家</button></div><small>長按可以直接拖</small></div>`}
    ${moving && html`<div class="hint">點一塊亮起來的地，${moving.name}就搬過去。新城和外面的空地也可以<button class="link" onClick=${() => setMoving(null)}>取消</button></div>`}
    ${!moving && !away && html`<div class="back"><button aria-label="小鎮導覽圖" onClick=${() => setGuide(true)}><${Icon} n="pin" size=${20} /></button>${lost && html`<button onClick=${() => fly(...HOME)}><${Icon} n="home" size=${20} />回到重訓室</button>`}</div>`}
    ${guide && html`<${Guide} eye=${W} onGo=${(x, y, z) => { setGuide(false); typeof x === 'string' ? zone(x) : fly(x, y, z); }} onClose=${() => setGuide(false)} />`}
    ${place && html`<${Place} st=${st} up=${up} say=${say} look=${data} id=${place} onMove=${relocate} onStar=${() => { setPlace(''); onStar(); }} onClose=${() => setPlace('')} />`}
    ${info && cur && html`<${Sheet} title=${`Lv.${cur.lv} ${nameOf(cur.part)}`} onClose=${() => setInfo(false)}><div class="row"><${House} part=${cur.part} lv=${cur.lv} size=${112} /><div><p>${C.EATEN[cur.part] ? `${C.EATEN[cur.part]}的日子蓋的：` : MUSCLES[cur.part] ? `這幾天練${MUSCLES[cur.part]}蓋的：` : homeAt(cur.part) ? `石破花開抽到的，一共 ${cur.n} 份：` : `${BOX[boxAt(cur.part)].name}轉到的：`}</p><p class="soft">${cur.lv < C.topOf(cur.part) ? homeAt(cur.part) ? `再抽到 ${STEPS[cur.lv] - cur.n} 份，就升到 Lv.${cur.lv + 1}。` : `再有一棟 Lv.${cur.lv} 的${nameOf(cur.part)}，就能合成 Lv.${cur.lv + 1}。` : '最高級了，晚上會自己發光。'}</p></div></div>
      ${homeAt(cur.part) ? Object.entries(st.draw).filter(([k]) => SIDES[sideOf(k)]?.house === cur.part).map(([k, d]) => [ofKey(k), Object.values(d).filter(id => id === cur.part).length]).filter(([, n]) => n).map(([p, n]) => html`<p key=${p.key}>${p.y} 年 ${p.m + 1} 月　${n} 份</p>`) : [...cur.from].reverse().map(([d]) => boxAt(cur.part) ? html`<p key=${d}>第 ${+d.slice(8)} 輪　${rounds(boxAt(cur.part))[d.slice(8) - 1].name}</p>` : html`<div class="day" key=${d}><h3>${dayText(d)}</h3>${C.EATEN[cur.part] ? (e => html`<p class="num">${cur.part === 'tree' ? `蛋白質 ${e.p} g` : `${e.k.toLocaleString()} 大卡`}</p>`)(C.intake(st.food[d]?.items || [])) : (C.days(st).find(([k]) => k === d)?.[1] || []).filter(s => s.sets.some(x => EX[x.ex]?.main === cur.part)).map(s => html`<${Moves} key=${s.start} st=${st} s=${s} part=${cur.part} pen=${pen} />`)}</div>`)}
      ${cur.from.length > 1 && html`<button class="btn alt" onClick=${() => { up(s => { C.split(s, cur.k); }); setInfo(false); setSel(''); }}>拆回 ${cur.from.length} 棟</button>`}<//>`}</div>`;
}

// 小鎮導覽圖：整張地圖縮成一張，點圖上哪裡、或下面的名字，就飛過去
const ATLAS = [460, 208, .0325, ...P(...spot(11.6, -1.6))];
function Guide({ eye, onGo, onClose }) {
  const [w, h, k, X, Y] = ATLAS, jump = e => { const b = e.currentTarget.getBoundingClientRect(); onGo(((e.clientX - b.left) / b.width - .5) * w / k + X, ((e.clientY - b.top) / b.height - .5) * h / k + Y, .5); };
  return html`<${Sheet} title="小鎮導覽圖" onClose=${onClose}><div class="atlas" onClick=${jump}><${Art} w=${w} h=${h} every=${1e9} label="整個小鎮的地圖：中間校園，左邊松果新城，右邊台灣與離島，上面機場，下面車站" draw=${x => {
    const th = T.theme(), at = (a, b) => { const [p, q] = P(a, b); return [w / 2 + (p - X) * k, h / 2 + (q - Y) * k]; }, line = (pts, c, n, close) => { x.strokeStyle = c; x.lineWidth = n; x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...at(...p))); if (close) x.closePath(); x.stroke(); };
    x.fillStyle = T.meadow('day'); x.fillRect(0, 0, w, h); x.save(); x.transform(k * A, k * A / 2, -k * A, k * A / 2, ...at(0, 0)); Ground.roads(x); for (const [i, j] of [...CAMPUS, ...PLOTS.filter(b => !inside(...b))]) { x.fillStyle = inside(i, j) ? th.lot : { n: '#7FD3B4', m: '#8ED67E', s: '#DCDC74', e: '#7FDCC0', i: '#C6E39A' }[zoneOf(i, j)] || { port: '#EADFB0', lulin: '#B5D3EE' }[wardOf(i, j)] || (inCity(i, j) ? '#D9CFE8' : 'rgba(255,255,255,.16)'); x.fillRect(i * PITCH, j * PITCH, 2, 2); } x.restore();
    line(METRO, '#7A3B9A', 2.2, 1); line(HSR, '#F2762E', 2.2); x.strokeStyle = '#E2574C'; x.lineWidth = 2; x.strokeRect(w / 2 + (eye.x - X - eye.w / 2 / eye.z) * k, h / 2 + (eye.y - Y - eye.h / 2 / eye.z) * k, eye.w / eye.z * k, eye.h / eye.z * k);
    for (const [name, , c, r, , a, b] of Object.values(ZONES)) if (b != null) pill(x, ...at(...spot(c, r)), name, 'rgba(90,40,117,.9)', '#FFFFFF', 11);
  }} /></div><div class="spots">${Object.entries(ZONES).map(([id, [name, note]]) => html`<button key=${id} onClick=${() => onGo(id)}><b>${name}</b><small>${note}</small></button>`)}</div><p class="soft">紅框是現在看的地方。地圖上也可以用兩根手指縮小，點紫色的名牌直接過去。蓋東西不限校園：新城和公路裡面的空地都能放，長按房子就能拖過去。</p><//>`;
}

// 單獨一個地標：圖鑑、介紹用。還沒解鎖就是影子；放大看的時候，會動的就讓它動
export function Sight({ id, size = 120, dim }) {
  return html`<${Art} cls=${`house ${dim ? 'dim' : ''}`} size=${size} w=${250} h=${310} every=${size > 150 && !dim && stirs(id) ? 40 : 1e9} deps=${[id]} draw=${(x, w, h, t) => drawMark(x, id, 125, 196, 1, t, 'day', 2)} />`;
}
// 同一種裝飾抽到好幾個：多的可以換成鑽石，換掉的用一樣多的鑽石換得回來。k 是地圖上點的那一個
export function Copies({ st, up, say, id, k, onSell }) {
  const c = copies(st, id); if (c.n + c.out < 2) return null;
  const go = n => { let less = 0; up(s => { less = melt(s, id, n, k); }); if (less) return say({ gem: less }); vibrate(15); if (n > 0) onSell?.(); say(n > 0 ? `換成 ${c.sell} 顆鑽石了` : `換回來了，${GOODS[id].name}有 ${c.n + 1} 個`); };
  return html`<p>這種有 ${c.n} 個${c.out ? `，另外 ${c.out} 個換成鑽石了` : ''}。</p><div class="row wrap">${c.n > 1 && c.sell > 0 && html`<button class="btn alt" onClick=${() => go(1)}>把${k ? '這個' : '一個'}換成 ${c.sell} 顆鑽石</button>`}${c.out > 0 && html`<button class="btn alt" onClick=${() => go(-1)}>用 ${c.back} 顆鑽石換回一個</button>`}</div>`;
}
const count = n => (n >= 1e4 ? `${Math.floor(n / 1e3) / 10} 萬` : n.toLocaleString());
export const Goal = ({ f }) => html`<div class="goal"><div class="meter"><i style=${`width:${Math.min(100, f.n / f.goal * 100)}%`}></i></div><small class="num">${count(Math.min(f.n, f.goal))} / ${count(f.goal)} ${f.unit}</small></div>`;
function Place({ st, up, id, look, say, onMove, onStar, onClose }) {
  if (id === 'dome') { const own = look.land, n = TWELVE.filter(s => own.includes(HOUSE[s.id])).length; return html`<${Sheet} title="松鼠天文台" onClose=${onClose}><p>圓頂外面那圈黃道有十二個星座。抽到一座星宮，它就會自己蓋在旁邊的圓台上，黃道也跟著亮一格。</p><div class="flora" style="grid-template-columns:repeat(4,minmax(0,1fr))">${TWELVE.map(s => html`<figure key=${s.id} class=${own.includes(HOUSE[s.id]) ? 'on' : ''}><${Good} id=${HOUSE[s.id]} size=${70} dim=${!own.includes(HOUSE[s.id])} /><figcaption>${s.name}</figcaption></figure>`)}</div>
    <p class="soft">${n > 11 ? '十二座都到齊了，黃道整圈是金色的，晚上會一直有星星往上飄。' : `蓋好 ${n} 座，還差 ${12 - n} 座。每個月的星座賞抽得到當月那一座。`}</p>${n < 12 && html`<button class="btn" onClick=${onStar}>去這個月的星座賞</button>`}<//>`; }
  const [busy, setBusy] = useState(false), good = GOODS[bare(id)]; if (good) return html`<${Sheet} title=${good.name} onClose=${onClose}><div class="sight"><${Good} id=${good.id} size=${230} live /></div><p>${good.note}</p><${Quote}>${good.says}<//><button class="btn" onClick=${() => onMove(id)}>搬家</button><p class="soft">也可以在地圖上長按，直接拖著走。</p>${good.slot === 'deco' && html`<${Copies} st=${st} up=${up} say=${say} id=${good.id} k=${id} onSell=${onClose} />`}<//>`;
  const [name, where, note, says] = MARKS[id], f = rewards(st).feats.find(x => x.id === id);
  const post = async () => { setBusy(true); try { await (await import('./report.js')).postcard(st, id, look, say); } catch (e) { console.warn(e); say('圖片做不出來，等一下再試'); } finally { setBusy(false); } };
  return html`<${Sheet} title=${f.lv ? name : '地標預定地'} onClose=${onClose}><div class="sight"><${Sight} id=${id} size=${220} dim=${!f.lv} /></div>
    ${f.lv ? html`<p><span class="place">${where}</span>${note}</p><${Quote}>${says}<//><p class="soft">${f.how}換來的。</p><div class="row wrap"><button class="btn" disabled=${busy} onClick=${post}>寄一張明信片</button><button class="btn alt" onClick=${() => onMove(id)}>搬家</button></div>` : f.hint ? html`<p>這裡會蓋什麼還是秘密。提示：${f.hint}。</p>` : html`<p>${f.how}，這裡就會蓋一座地標。</p><${Goal} f=${f} />`}<//>`;
}
// 果果說的話
export const Quote = ({ who = '果果', children }) => html`<blockquote class="quote"><b>${who}</b>${children}</blockquote>`;
// 單獨畫一座裝飾或大型建築。live：會動
// 主題的小樣：三塊地、路、幾棵樹，加上那個主題的天氣
const TREES = [[.4, .5, 0], [1.5, .4, 2], [3.2, .6, 3], [4.1, 1.2, 1], [.5, 1.6, 5], [1.4, 3.1, 0], [.5, 4, 2], [1.7, 4.2, 4], [-.9, 1.2, 3], [4.9, -.5, 0]];
export function Mini({ id, live }) {
  if (GOODS[id].slot === 'ride') return html`<${Art} w=${240} h=${168} live=${live} every=${live ? 40 : 1e9} deps=${[id]} draw=${(x, w, h, t) => ridePic(id, x, w, h, live ? t : 2.3)} />`;   // 車、列車、車站：在自己的路上開
  return html`<${Art} w=${240} h=${168} live=${live} every=${live ? 40 : 120} deps=${[id]} draw=${(x, w, h, t) => T.dressed(id, () => {
    const tn = THEMES[id].night ? 'night' : 'day', z = .72, at = (a, b) => [w / 2 + (a - b) * T.A * z, 18 + (a + b) * T.A / 2 * z], put = (k, a, b, ox, oy, f, p) => T.put(x, T.sprite(k, a, b, ox, oy, 2, tn, f), ...p, z), blocks = [[-1, 0], [0, -1], [0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => at(i * T.PITCH, j * T.PITCH));
    x.fillStyle = T.meadow(tn); x.fillRect(0, 0, w, h); for (const q of ['kerb', 'track', 'dash']) for (const p of blocks) put(q, 340, 172, 170, 34, T.road[q], p); for (const [i, p] of blocks.entries()) put(`lawn-lots-${i % 3}`, 206, 108, 103, 5, () => T.lawn('lots', i % 3), p);
    for (const [a, b, v] of [...TREES].sort((p, q) => p[0] + p[1] - q[0] - q[1])) put(`tree-${v}`, 74, 88, 30, 76, () => T.tree(v), at(a, b)); Ground.sky(x, w, h, t, 0, 0, THEMES[id]);
  })} />`;
}
export function Good({ id, size = 120, live, dim }) {
  if (GOODS[id].slot === 'theme' || GOODS[id].slot === 'ride') return html`<span class=${`good mini ${dim ? 'shade' : ''}`} style=${`width:${size}px`}><${Mini} id=${id} live=${live} /></span>`;
  const big = isLand(id), w = big ? 250 : 150, h = big ? 310 : 200, ox = w / 2, oy = big ? 196 : 148;
  return html`<span class=${`good ${dim ? 'shade' : ''}`} style=${`width:${size}px`}><${Art} w=${w} h=${h} live=${live} every=${live ? 40 : 1e9} deps=${[id]} label=${dim ? '' : GOODS[id].name} draw=${(x, a, b, t) => drawGood(x, id, ox, oy, 1, live ? t : 9.2, 'day', 2)} /></span>`;
}
