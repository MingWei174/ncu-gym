// 動作示範的骨架：骨頭長度固定，只算關節在哪裡，所以怎麼動都不會拉長、折斷。純計算，可以用 node --test 測
// 座標：x 左右（近的那邊是負的）、y 高、z 前後（臉朝 +z），地板是 y = 0。角度：0 朝前、90 朝上、180 朝後、-90 朝下
import { at, spot } from './figure.js';

const R = Math.PI / 180;
export const BONE = { low: .72, high: .9, up: 1, fore: .94, thigh: 1.28, shank: 1.2, sole: .2 };
export const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0), len = a => Math.hypot(...a), unit = a => a.map(v => v / (len(a) || 1)), between = (a, b, k = .5) => a.map((v, i) => v + (b[i] - v) * k);
// el 是上面那種角度，az 是往外偏幾度，m 是哪一邊
export const dir = (el, az = 0, m = 1) => [m * Math.cos(el * R) * Math.sin(az * R), Math.sin(el * R), Math.cos(el * R) * Math.cos(az * R)];
const flat = (v, u) => add(v, u, -dot(v, u));   // 拿掉順著 u 的那一份，剩下垂直的
// 兩節骨頭：知道兩端，算中間的關節；pole 是關節往哪邊凸。伸不到就停在最直的地方，miss 是差多少
export function bend(p, q, a, b, pole) {
  const d = sub(q, p), L = len(d), u = L > 1e-6 ? unit(d) : [0, -1, 0], k = Math.min(Math.max(L, Math.abs(a - b) + .02), a + b - .004), x = (a * a - b * b + k * k) / (2 * k), h = Math.sqrt(Math.max(0, a * a - x * x)); let n = flat(pole, u); if (len(n) < 1e-3) n = flat([0, .01, 1], u);
  return [add(add(p, u, x), unit(n), h), add(p, u, k), Math.abs(L - k)];
}
// 姿勢 → 關節。[0] 是近的那邊，[1] 是遠的；欄位後面加 2 是遠的那邊另外指定
//   h 骨盆 [y, z]；t 腰的角度、u 胸口的角度（沒寫就跟 t 一樣）；n 臉朝的角度；side 側彎；shrug 聳肩；yaw 轉頭
//   tw 胸口往旁邊轉幾度
//   手三選一：hand 位置 [往外, y, z]；hb 相對胸口；A 角度 [上臂, 前臂]，az 往外偏幾度。el 手肘往哪凸；w 手腕彎幾度
//   腳二選一：foot 腳底 [往外, y, z]；L 角度 [大腿, 小腿]，la 往外偏幾度。kn 膝蓋往哪凸；f 腳尖抬幾度；toe 腳尖往外幾度
export function solve(p) {
  const { u = p.t, side = 0 } = p, P = [p.x || 0, ...p.h], Bp = at(...P, 90 - p.t, 0, side * -.4), M = spot(Bp, [0, BONE.low, 0]), Bc = at(...M, 90 - u, p.tw || 0, -side), N = spot(Bc, [0, BONE.high, 0]), n = p.n ?? Math.max(-40, Math.min(40, (u - 90) * .4));
  const Hd = at(0, 0, 0, -n, p.yaw || 0, -side * .6), top = spot(Bc, [0, BONE.high + .26, 0]), head = add(add(top, spot(Hd, [0, 1, 0]), .4), spot(Hd, [0, 0, 1]), .06), j = { P, M, N, Bp, Bc, n, side, head, Hm: at(...head, -n, p.yaw || 0, -side * .6), S: [], E: [], H: [], G: [], hip: [], K: [], F: [], foot: [], miss: 0, tail: p.tail || 'up' };
  [-1, 1].forEach((m, i) => {
    const q = k => (i && p[k + '2'] !== undefined ? p[k + '2'] : p[k]), own = i && ['hand2', 'hb2', 'A2'].some(k => p[k] !== undefined), S = spot(Bc, [m * .56, .72 + (p.shrug || 0), (p.reach || 0)]), pole = (q('el') || [.45, -1, -.3]).map((v, k) => (k ? v : v * m)); let E, H, miss = 0;
    const A = own ? p.A2 : p.A, hb = own ? p.hb2 : p.hb, hand = own ? p.hand2 : p.hand;
    if (A) { const az = [].concat(q('az') ?? 0); E = add(S, dir(A[0], az[0], m), BONE.up); H = add(E, dir(A[1], az[1] ?? az[0], m), BONE.fore); }
    else [E, H, miss] = bend(S, hb ? spot(Bc, [hb[0] * m, hb[1], hb[2]]) : [hand[0] * m + P[0], hand[1], hand[2]], BONE.up, BONE.fore, pole);
    const w = q('w'), fa = unit(sub(H, E)), G = w == null ? H : add(H, unit(add(fa.map(v => v * Math.cos(w * R)), unit(flat([0, 1, 0], fa)), Math.sin(w * R))), .3); j.S.push(S); j.E.push(E); j.H.push(H); j.G.push(G); j.miss = Math.max(j.miss, miss);
    const hip = spot(Bp, [m * .29, -.06, 0]), L = i && (p.L2 || p.foot2) ? p.L2 : p.L, foot = i && (p.L2 || p.foot2) ? p.foot2 : p.foot, knee = (q('kn') || [.16, 0, 1]).map((v, k) => (k ? v : v * m)); let K, F, f = q('f'), ma = 0;
    if (L) { const la = [].concat(q('la') ?? 0); K = add(hip, dir(L[0], la[0], m), BONE.thigh); F = add(K, dir(L[1], la[1] ?? la[0], m), BONE.shank); f ??= L[1] + 90; }
    else [K, F, ma] = bend(hip, [foot[0] * m, foot[1] + BONE.sole, foot[2]], BONE.thigh, BONE.shank, knee);
    j.hip.push(hip); j.K.push(K); j.F.push(F); j.foot.push([f || 0, m * (q('toe') ?? 8)]); j.miss = Math.max(j.miss, ma);
  });
  return j;
}
// 兩節之間的夾角：180 是打直
export const angle = (a, b, c) => Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(a, b)), unit(sub(c, b)))))) / R;
// 關節的正面：往小腿（前臂）彎過去的反方向；打直的時候看 pole
export const front = (a, b, c, pole) => { const u = unit(sub(b, a)), v = flat(sub(c, b), u); return len(v) > .12 ? unit(v).map(x => -x) : unit(flat(pole, u)); };
const lerp = (a, b, k) => (Array.isArray(b) && !Array.isArray(a) ? lerp(b.map(() => a), b, k) : Array.isArray(a) ? a.map((v, i) => v + ((Array.isArray(b) ? b[i] : b ?? v) - v) * k) : typeof a === 'number' ? a + ((b ?? a) - a) * k : a);
export const blend = (p, q, k) => { const a = { u: p.t, ...p }, b = { u: q.t, ...q }, o = { ...b, ...a }; for (const key in b) if (a[key] !== undefined) o[key] = lerp(a[key], b[key], k); return o; };
