// 立體公仔的引擎：所有東西都用同一片網格變形成橢圓、圓角方塊、圓環、膠囊，拼起來就是角色和衣服。沒有模型檔，不用套件
const D = Math.PI / 180, hex = h => (typeof h === 'string' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) : h);
export const mix = (a, b, k) => hex(a).map((v, i) => v + (hex(b)[i] - v) * k);

// ---------- 矩陣（直行排列） ----------
export const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const spin = (i, j, a) => { const o = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], c = Math.cos(a * D), s = Math.sin(a * D); o[i * 5] = o[j * 5] = c; o[i * 4 + j] = s; o[j * 4 + i] = -s; return o; };
// 先轉再移：rx 低頭抬頭、ry 左右轉、rz 歪頭，單位是度
export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = mul(spin(2, 0, ry), mul(spin(1, 2, rx), spin(0, 1, rz))); o[12] = x; o[13] = y; o[14] = z; return o; };
export const spot = (m, [x, y, z]) => [0, 1, 2].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);

// ---------- 著色器 ----------
const VS = `attribute vec3 a; uniform mat4 M, V; uniform vec3 S; uniform vec2 E; uniform float K, ink; uniform vec4 P, Q; varying vec3 n, p, o; varying vec2 u;
float w(float v, float e) { return sign(v) * pow(abs(v) + 1e-5, e); }
void main() {
  float cp = cos(a.x), sp = sin(a.x), ct = sin(a.y), st = cos(a.y); vec3 q, m;
  if (K < .5) { q = S * vec3(w(cp, E.x) * w(ct, E.y), w(sp, E.x), w(cp, E.x) * w(st, E.y)); m = vec3(w(cp, 2. - E.x) * w(ct, 2. - E.y), w(sp, 2. - E.x), w(cp, 2. - E.x) * w(st, 2. - E.y)) / S; }
  else if (K < 1.5) { float f = a.x * 2.; q = vec3((S.x + S.y * cos(f)) * ct, S.y * sin(f) * E.x, (S.z + S.y * cos(f)) * st); m = vec3(cos(f) * ct, sin(f) / E.x, cos(f) * st); }
  else if (K > 2.5) {   // 一束：沿著一條彎線（P 起點、S 拉彎的點、Q 終點）的扁葉子，E 是多寬和多扁，P.w 開頭多寬、Q.w 多晚才收尖
    float s = a.x / 3.14159 + .5; vec3 l = mix(P.xyz, S, s), g = mix(S, Q.xyz, s), c = mix(l, g, s), y = normalize(g - l), z = normalize(c - y * dot(c, y)), x = cross(y, z);
    float r = E.x * mix(P.w, 1., smoothstep(0., .4, s)) * pow(max(0., 1. - pow(s, Q.w)), .8); q = c + (x * ct + z * st * E.y) * r; m = normalize(x * ct * E.y + z * st) + y * (s > .4 ? E.x * 1.2 : 0.); }
  else { vec3 d = Q.xyz - P.xyz; float l = length(d); vec3 y = l > 1e-4 ? d / l : vec3(0., 1., 0.), x = normalize(cross(y, abs(y.z) < .9 ? vec3(0., 0., 1.) : vec3(1., 0., 0.))), z = cross(x, y); m = x * cp * ct + y * sp + z * cp * st; q = (mix(P.xyz, Q.xyz, a.z) + m * mix(P.w, Q.w, a.z)) * S; m = (m + y * cp * (P.w - Q.w) / max(l, .05)) / S; }
  o = q; u = vec2(a.y / 6.28318 + .5, a.x / 3.14159 + .5); vec4 r = M * vec4(q, 1.); n = (M * vec4(m, 0.)).xyz; if (ink > 0.) r.xyz += normalize(n) * ink; p = r.xyz; gl_Position = V * r;
}`;
// 光：左上方一盞主光、天空和地面的反光、邊緣光；O 是幾顆大球，用來算彼此擋到的陰影，看起來才像黏土
const FS = `precision highp float; uniform vec3 C, eye; uniform float G, skip, mode, glow, toon, ink; uniform vec4 X, R, O[5]; uniform sampler2D T; varying vec3 n, p, o; varying vec2 u;
void main() {
  if (dot(o, X.xyz) > X.w) discard;
  if (ink > 0.) { if (dot(n, eye - p) > 0.) discard; gl_FragColor = vec4(.165, .11, .2, 1.); return; }   // 描邊：把整個零件撐大一點，只畫背面，露出來的那圈就是線
  vec3 N = normalize(n), E = normalize(eye - p), L = normalize(vec3(-.46, .78, .62)), c = C; float back = 0.; if (dot(N, E) < 0.) { N = -N; back = 1.; }
  if (mode > .5) { vec2 q = mode < 1.5 ? (o.xy - R.xy) / R.zw + .5 : u * R.zw + R.xy; if (mode > 1.5 || (o.z > 0. && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.)) { vec4 t = texture2D(T, vec2(q.x, q.y)); c = mix(c, t.rgb / max(t.a, .001), t.a); } }
  c = pow(c, vec3(2.2)) * (1. - back * .45);
  float ao = 1., sh = 1.;
  for (int i = 0; i < 5; i++) { if (O[i].w <= 0. || abs(float(i) - skip) < .5) continue; vec3 d = O[i].xyz - p; float l = length(d), r = O[i].w; ao *= 1. - .75 * clamp(dot(N, d / l), 0., 1.) * min(1., r * r / (l * l)); float b = dot(d, L), h = l * l - b * b; if (b > 0.) sh *= mix(1., smoothstep(r * .72, r * 1.22, sqrt(max(h, 0.))), .62); }
  float k = max(0., (dot(N, L) + .34) / 1.34) * sh; vec3 H = normalize(L + E);
  vec3 lit = c * (mix(vec3(.5, .4, .42), vec3(.66, .72, .88), N.y * .5 + .5) * .62 * ao + vec3(1., .95, .87) * k * .82) + vec3(1., .97, .92) * pow(max(dot(N, H), 0.), 46.) * G * sh + vec3(.72, .8, 1.) * pow(1. - max(dot(N, E), 0.), 3.4) * .13 * ao;
  // 動畫風：明暗切成三塊，暗面偏紫，邊緣一道亮線
  if (toon > .5) { float a = k * mix(.55, 1., ao), f = 1. - max(dot(N, E), 0.); lit = mix(c * vec3(.5, .38, .58), c, smoothstep(.27, .31, a)) + c * .2 * smoothstep(.74, .77, a) + vec3(.5, .56, .72) * smoothstep(.7, .74, f) * smoothstep(.1, .3, dot(N, vec3(.62, .55, -.3))) * .7 + vec3(.95) * smoothstep(.955, .965, dot(N, H)) * step(.45, G); }
  gl_FragColor = vec4(pow(mix(lit, c * 1.12, glow), vec3(1. / 2.2)), 1.);
}`;

let gl, U, cv, mesh, blank, works = false, tried = 0; const pics = new WeakMap(), tell = () => setTimeout(() => dispatchEvent(new Event('gl')));   // gl：立體的部分剛斷掉或剛接回來，大家重畫
function boot() {
  cv = document.createElement('canvas'); gl = cv.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: false, powerPreference: 'low-power' }); if (!gl) return false;
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(x)); gl = null; return false; } gl.attachShader(pr, x); }
  gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr);
  U = Object.fromEntries(['M', 'V', 'S', 'E', 'K', 'P', 'Q', 'C', 'eye', 'G', 'skip', 'mode', 'glow', 'X', 'R', 'O', 'T', 'toon', 'ink'].map(k => [k, gl.getUniformLocation(pr, k === 'O' ? 'O[0]' : k)]));
  // 上下兩個半球，中間那圈重複一次，拉開就是膠囊。粗細三種放在一起，畫面上越小的零件用越粗的，看不出差別但快很多
  const v = [], ix = []; mesh = [[11, 34], [7, 22], [5, 14]].map(([N, W]) => {
    const base = v.length / 3, from = ix.length; for (const h of [0, 1]) for (let i = 0; i <= N; i++) for (let j = 0; j <= W; j++) v.push(((i / N) - 1 + h) * 90 * D, (j / W * 2 - 1) * Math.PI, h);
    for (let i = 0; i < 2 * N + 1; i++) for (let j = 0; j < W; j++) { const a = base + i * (W + 1) + j, b = a + W + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } return [ix.length - from, from * 2];
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST); gl.uniform1i(U.T, 0); blank = texture(Object.assign(document.createElement('canvas'), { width: 1, height: 1 }));
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = undefined; tell(); });   // 手機切到別的 App 可能會收回，下次再重建
  return true;
}
function texture(c) { let t = pics.get(c); if (!t || t.gl !== gl) { t = { gl, id: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_2D, t.id); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); pics.set(c, t); } return t.id; }
// 沒有 WebGL 的機器只試一次；以前成功過的（被手機收回去），每 3 秒再試
export const ready = () => { if (gl?.isContextLost()) gl = undefined; if (gl === undefined || (!gl && works && performance.now() - tried > 3e3)) { tried = performance.now(); if (boot()) { if (works) tell(); works = true; } } return !!gl; };

// ---------- 零件 ----------
// 每個零件：m 位置、c 顏色，其他可省。egg 橢圓（e 小一點就變圓角方塊或圓柱）、ring 圓環、limb 膠囊
export const egg = (m, S, c, o = {}) => ({ k: 0, m, S, c, e: [1, 1], ...o });
export const ring = (m, S, c, o = {}) => ({ k: 1, m, S, c, e: [o.tall || 1, 1], ...o });
export const limb = (m, p, r, q, s, c, o = {}) => ({ k: 2, m, P: [...p, r], Q: [...q, s], S: [1, 1, 1], c, e: [1, 1], ...o });
// 一束頭髮、緞帶、葉子：從 p 到 q，中間經過 v，w 多寬。扁的那面朝著 m 的原點
export const strand = (m, p, v, q, w, c, o = {}) => ({ k: 3, m, P: [...p, o.start ?? .5], Q: [...q, o.late ?? 2], S: v.map((n, i) => 2 * n - (p[i] + q[i]) / 2), c, e: [w, o.flat ?? .4], ...o });
// 一串點連成一條平滑的曲線，尾巴和繩子用。每個點是 [x, y, z, 粗細]
export function chain(m, pts, c, o, fine = 5) {
  const a = i => pts[Math.max(0, Math.min(pts.length - 1, i))], out = []; let was = pts[0];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 1; k <= fine; k++) { const t = k / fine, q = [0, 1, 2, 3].map(j => { const [p, b, d, e] = [a(i - 1)[j], a(i)[j], a(i + 1)[j], a(i + 2)[j]]; return .5 * (2 * b + (d - p) * t + (2 * p - 5 * b + 4 * d - e) * t * t + (3 * b - p - 3 * d + e) * t ** 3); }); out.push(limb(m, was.slice(0, 3), was[3], q.slice(0, 3), q[3], c, o)); was = q; }
  return out;
}

// 畫一組零件，回傳畫好的畫布（共用一張，要馬上貼走）。orb：會擋光的大球；turn、tip：整隻左右轉、上下看
// toon：動畫風的平塗加描邊，數字是線多粗（開場動畫和插圖用）；fov：鏡頭多廣，越大近的東西越誇張
export function render(parts, W, H, { orb = [], turn = 0, tip = 5, look = 2.3, size = 5.5, side = 0, toon = 0, fov = 11 } = {}) {
  if (!ready()) return null;
  if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, H); }
  gl.viewport(0, cv.height - H, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, cv.height - H - 2, W + 2, H + 2); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.scissor(0, cv.height - H, W, H);   // 多清兩格：貼圖縮放時會沾到旁邊上一張剩下的顏色，變成一條細線
  const f = 1 / Math.tan(fov * D), dist = size / 2 * f, near = Math.max(.2, dist - 6), far = dist + 6, eye = [side, look + Math.sin(tip * D) * dist, Math.cos(tip * D) * dist];
  const proj = [f * H / W, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0], V = mul(proj, mul(at(0, 0, -dist, tip), at(-side, -look, 0)));
  const whole = at(0, 0, 0, 0, turn), O = new Float32Array(20); orb.forEach((b, i) => O.set([...spot(mul(whole, b.m), [0, 0, 0]), b.r], i * 4));
  gl.uniformMatrix4fv(U.V, false, V); gl.uniform3fv(U.eye, eye); gl.uniform4fv(U.O, O);
  gl.uniform1f(U.toon, toon ? 1 : 0);
  let tex = null; const px = H / size;
  for (const ink of toon ? [0, toon] : [0]) for (const q of parts) {
    if (ink && (q.glow > .85 || q.thin)) continue; gl.uniform1f(U.ink, ink);
    gl.uniformMatrix4fv(U.M, false, mul(whole, q.m)); gl.uniform1f(U.K, q.k); gl.uniform3fv(U.S, q.S); gl.uniform2fv(U.E, q.e); if (q.k > 1) { gl.uniform4fv(U.P, q.P); gl.uniform4fv(U.Q, q.Q); }
    gl.uniform3fv(U.C, hex(q.c)); gl.uniform1f(U.G, q.gloss ?? .06); gl.uniform1f(U.glow, q.glow || 0); gl.uniform1f(U.skip, q.skip ?? -1); gl.uniform4fv(U.X, q.clip || [0, 0, 0, 1]);
    const pic = q.pic || q.wrap, want = pic ? texture(pic) : blank; if (want !== tex) { gl.bindTexture(gl.TEXTURE_2D, want); tex = want; } gl.uniform1f(U.mode, q.pic ? 1 : q.wrap ? 2 : 0); gl.uniform4fv(U.R, q.box || [0, 0, 1, 1]);
    const r = q.k > 2 ? q.e[0] * px * 3 : (q.k === 2 ? Math.max(q.P[3], q.Q[3]) : q.k ? q.S[0] + q.S[1] : Math.max(...q.S)) * px * (q.e[0] < .6 ? 2 : 1); gl.drawElements(gl.TRIANGLES, mesh[r > 60 ? 0 : r > 20 ? 1 : 2][0], gl.UNSIGNED_SHORT, mesh[r > 60 ? 0 : r > 20 ? 1 : 2][1]);
  }
  return cv;
}
// 用 2D 畫布畫圖案（字、條紋），貼在衣服上。同一個 key 只畫一次
const art = new Map();
export const pic = (key, w, h, draw) => { let c = art.get(key); if (!c) { c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d', { willReadFrequently: true }), w, h); art.set(key, c); } return c; };
export const redraw = () => art.clear();   // 字型載好之後重畫字
