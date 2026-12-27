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
const VS = `attribute vec3 a; uniform mat4 M, V; uniform vec3 S; uniform vec2 E; uniform float K, ink; uniform vec4 P, Q; uniform vec4 Y, F; varying vec3 n, p, o; varying vec2 u;
// 一片布上的一點：v 上緣到下緣、h 繞到哪個方向。Y：幾道波浪、裙襬撐開的曲線、波浪走到哪、中間鼓多少；E：波浪多深、下襬跟著起伏多少；F.z 下襬往旁邊飄多少
vec3 drape(float v, float h) { float r = mix(P.w, Q.w, pow(v, Y.y)) + Y.w * sin(v * 3.14159), g = h * Y.x + Y.z, a = v * v; r += E.x * a * (sin(g) + .38 * sin(g * 2. + 1.3 + v * 1.5)); return mix(P.xyz, Q.xyz, v) + vec3(r * sin(h) * S.x + F.z * a, E.y * a * cos(g + .5), r * cos(h) * S.z + F.w * a * sin(h * 2. + Y.z)); }
float w(float v, float e) { return sign(v) * pow(abs(v) + 1e-5, e); }
// 繞著中線轉的一股：中線跟「一束」一樣彎。Y：尾巴多圓、往旁邊繞多開（自己粗細的幾倍）、總共轉多少、從哪裡開始；F：前後那個方向轉幾倍（1 是螺旋、2 是編辮子）、貼圖跟著轉多少、前後繞多開、差多少
vec3 ax, az; float spun; vec3 twine(float v, float h) { vec3 l = mix(P.xyz, S, v), g = mix(S, Q.xyz, v), c = mix(l, g, v), y = normalize(g - l); az = normalize(c - y * dot(c, y)); ax = cross(y, az); spun = Y.w + Y.z * v * (.78 + .22 * v); float r = E.x * mix(P.w, 1., smoothstep(0., .3, v)) * pow(max(0., 1. - pow(v, Q.w)), Y.x); float b = min(1., v * 7.); return c + r * (ax * (sin(h) + b * Y.y * sin(spun)) + az * (cos(h) * E.y + b * F.z * sin(F.x * spun + F.w))); }
void main() {
  float cp = cos(a.x), sp = sin(a.x), ct = sin(a.y), st = cos(a.y), s = a.x / 3.14159 + .5, f = 0.; vec3 q, m;
  if (K < .5) { q = S * vec3(w(cp, E.x) * w(ct, E.y), w(sp, E.x), w(cp, E.x) * w(st, E.y)); m = vec3(w(cp, 2. - E.x) * w(ct, 2. - E.y), w(sp, 2. - E.x), w(cp, 2. - E.x) * w(st, 2. - E.y)) / S; if (Y.y > 0.) { float d = (q.y / S.y + .26) / .46; q.xz *= 1. + Y.y * exp(-d * d) * vec2(1., .5); } }   // 臉頰：中間偏下鼓一點，像麻糬
  else if (K < 1.5) { float f = a.x * 2.; q = vec3((S.x + S.y * cos(f)) * ct, S.y * sin(f) * E.x, (S.z + S.y * cos(f)) * st); m = vec3(cos(f) * ct, sin(f) / E.x, cos(f) * st); }
  else if (K > 4.5) { q = twine(s, a.y); f = F.y * spun; vec3 e = ax * ct * E.y + az * st, T = twine(s + (s > .9 ? -.02 : .02), a.y) - q; m = normalize(e - T * dot(T, e) / dot(T, T)); }
  else if (K > 3.5) { float h = F.x + a.y * F.y, d = s > .9 ? -.03 : .03; q = drape(s, h); m = cross(drape(s + d, h) - q, drape(s, h + .02) - q) * sign(d); }   // 布：裙子、長袍、披風
  else if (K > 2.5) {   // 一束：沿著一條彎線（P 起點、S 拉彎的點、Q 終點）的扁葉子，E 是多寬和多扁，P.w 開頭多寬、Q.w 多晚才收尖
    s = 1. - (1. - s) * (1. - s); vec3 l = mix(P.xyz, S, s), g = mix(S, Q.xyz, s), c = mix(l, g, s), y = normalize(g - l), z = normalize(c - y * dot(c, y)), x = cross(y, z);
    float r = E.x * mix(P.w, 1., smoothstep(0., .4, s)) * pow(max(0., 1. - pow(s, Q.w)), Y.x > 0. ? Y.x : .8); c += x * (sin(s * s * Y.z + Y.w) - sin(Y.w)) * Y.y; q = c + (x * ct + z * st * E.y) * r; m = normalize(x * ct * E.y + z * st) + y * (s > .4 ? E.x * 1.2 : 0.); }
  else { vec3 d = Q.xyz - P.xyz; float l = length(d); vec3 y = l > 1e-4 ? d / l : vec3(0., 1., 0.), x = normalize(cross(y, abs(y.z) < .9 ? vec3(0., 0., 1.) : vec3(1., 0., 0.))), z = cross(x, y); m = x * cp * ct + y * sp + z * cp * st; q = (mix(P.xyz, Q.xyz, a.z) + m * mix(P.w, Q.w, a.z)) * S; m = (m + y * cp * (P.w - Q.w) / max(l, .05)) / S; }
  o = q; u = vec2((a.y - f) / 6.28318 + .5, s); vec4 r = M * vec4(q, 1.); n = (M * vec4(m, 0.)).xyz; if (ink > 0.) r.xyz += normalize(n) * ink; p = r.xyz; gl_Position = V * r;
}`;
// 光：左上方一盞主光、天空和地面的反光、邊緣光；O 是幾顆大球，用來算彼此擋到的陰影，看起來才像黏土
const FS = `precision highp float; uniform vec3 C, eye; uniform float G, skip, mode, glow, toon, ink; uniform vec4 X, R, O[5], halo; uniform mat4 HI; uniform vec3 thin; uniform vec4 B; uniform sampler2D T; varying vec3 n, p, o; varying vec2 u;
float hash(vec2 g) { return fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453); }
float blot(vec2 g) { vec2 i = floor(g), f = fract(g); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
void main() {
  if (dot(o, X.xyz) > X.w) discard;
  // thin.x 薄紗有多不透明；thin.y 布從哪裡開始破洞、散成一片一片的光；thin.z 蕾絲：貼圖透明的地方就是洞
  float burn = 0., A = thin.x > 0. ? thin.x : 1.; if (thin.z > 0. && texture2D(T, u * R.zw + R.xy).a < .5) discard;
  if (thin.y > 0.) { vec2 g = u * vec2(17., 9.); float k = smoothstep(thin.y, 1.04, u.y + .07 * sin(u.x * 21.)), h = mix(blot(g), hash(floor(vec2(g.x * 2. + g.y * 2., g.x * 2. - g.y * 2.))), .45 * k); if (h < k * 1.02) discard; burn = (1. - smoothstep(.0, .13, h - k)) * step(.03, k); }
  if (ink > 0.) { if (dot(n, eye - p) > 0.) discard; gl_FragColor = vec4(C, 1.); return; }   // 描邊：把整個零件撐大一點，只畫背面，露出來的那圈就是線。線的顏色每個零件可以自己帶（line），頭髮用深一點的髮色，比全黑的柔和
  vec3 N = normalize(n), E = normalize(eye - p), L = normalize(vec3(-.46, .78, .62)), c = C; float back = 0.; if (dot(N, E) < 0.) { N = -N; back = 1.; }
  if (mode > .5) { vec2 q = mode < 1.5 ? (o.xy - R.xy) / R.zw + .5 : u * R.zw + R.xy; if (mode > 1.5 && (q.x < 0. || q.x > 1.)) q.x = fract(q.x); if (mode > 1.5 || (o.z > 0. && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.)) { vec4 t = texture2D(T, vec2(q.x, q.y)); c = mix(c, t.rgb / max(t.a, .001), t.a); } }
  if (back > .5 && B.w > 0.) c = mix(c, B.rgb, B.w); c = pow(c, vec3(2.2)) * (1. - back * (B.w > 0. ? .3 : .45));   // 背面：有裡布就用裡布的顏色
  float ao = 1., sh = 1.;
  for (int i = 0; i < 5; i++) { if (O[i].w <= 0. || abs(float(i) - skip) < .5) continue; vec3 d = O[i].xyz - p; float l = length(d), r = O[i].w; ao *= 1. - .75 * clamp(dot(N, d / l), 0., 1.) * min(1., r * r / (l * l)); float b = dot(d, L), h = l * l - b * b; if (b > 0.) sh *= mix(1., smoothstep(r * .72, r * 1.22, sqrt(max(h, 0.))), .62); }
  // 天使光環：照著頭的仰角畫一圈柔和的弧，每一束都接得起來
  float ring = 0.; if (halo.w > 0.) { vec3 h = (HI * vec4(p, 1.)).xyz; float el = atan(h.y - .1, length(h.xz)), az = atan(h.x, h.z), d = el - .66 - .03 * sin(az * 3. + .5); ring = smoothstep(-.17, -.04, d + .035 * sin(az * 17.) * step(d, 0.)) * (1. - smoothstep(.03, .13, d)) * smoothstep(-1.25, -.35, sin(az * 5. + 1.4 * sin(az * 2.) + 1.2)); }
  float k = max(0., (dot(N, L) + .34) / 1.34) * sh; vec3 H = normalize(L + E);
  vec3 lit = c * (mix(vec3(.5, .4, .42), vec3(.66, .72, .88), N.y * .5 + .5) * .62 * ao + vec3(1., .95, .87) * k * .82) + vec3(1., .97, .92) * pow(max(dot(N, H), 0.), 46.) * G * sh + vec3(.72, .8, 1.) * pow(1. - max(dot(N, E), 0.), 3.4) * .13 * ao;
  // 動畫風：明暗切成三塊，暗面偏紫，邊緣一道亮線
  if (toon > .5) { float a = k * mix(.55, 1., ao), f = 1. - max(dot(N, E), 0.), soft = step(.001, halo.w); lit = mix(c * mix(vec3(.5, .38, .58), vec3(.6, .5, .66), soft), c, smoothstep(.27 - soft * .12, .31 + soft * .14, a)) + c * .2 * smoothstep(.74, .77, a) + vec3(.5, .56, .72) * smoothstep(.7, .74, f) * smoothstep(.1, .3, dot(N, vec3(.62, .55, -.3))) * (.7 - soft * .5) + vec3(.95) * smoothstep(.955, .965, dot(N, H)) * step(.45, G); }
  if (ring > 0.) lit = mix(lit, pow(halo.rgb, vec3(2.2)), min(1., ring) * halo.w * (.55 + .45 * k));
  if (burn > 0.) lit = mix(lit, pow(B.rgb, vec3(2.2)) * 1.25 + .06, burn);
  gl_FragColor = vec4(pow(mix(lit, c * 1.12, glow), vec3(1. / 2.2)) * A, A);
}`;

let gl, U, cv, mesh, blank, works = false, tried = 0; const pics = new WeakMap(), tell = () => setTimeout(() => dispatchEvent(new Event('gl')));   // gl：立體的部分剛斷掉或剛接回來，大家重畫
function boot() {
  cv = document.createElement('canvas'); gl = cv.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: false, powerPreference: 'low-power' }); if (!gl) return false;
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(x)); gl = null; return false; } gl.attachShader(pr, x); }
  gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr);
  U = Object.fromEntries(['M', 'V', 'S', 'E', 'K', 'P', 'Q', 'C', 'eye', 'G', 'skip', 'mode', 'glow', 'X', 'R', 'O', 'T', 'toon', 'ink', 'Y', 'F', 'B', 'halo', 'HI', 'thin'].map(k => [k, gl.getUniformLocation(pr, k === 'O' ? 'O[0]' : k)]));
  // 上下兩個半球，中間那圈重複一次，拉開就是膠囊。粗細三種放在一起，畫面上越小的零件用越粗的，看不出差別但快很多。接下來兩種是布用的，繞一圈切得很細；最後一種給螺旋和長緞帶（fine）用，沿著長的方向切得很細
  const v = [], ix = []; mesh = [[11, 34], [7, 22], [5, 14], [6, 150], [5, 84], [26, 18]].map(([N, W]) => {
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
// 繞著中線轉的一股：coil 繞多開、turns 轉幾圈、from 從哪個方向開始，貼圖跟著轉，所以陰影和反光是斜的。weave 有給就是辮子裡的一股：往一邊晃一次、往另一邊晃兩次，寬的那面朝著離頭最遠的方向；edge 是寬的那面朝前後
export const twine = (m, p, v, q, w, c, o = {}) => { const a = (o.turns ?? 3) * 2 * Math.PI, k = o.coil ?? .5, f = o.from || 0; return { ...strand(m, p, v, q, w, c, { flat: 1, ...o }), k: 5, shape: o.edge ? [o.round ?? .7, o.weave, a * 2, f * 2] : [o.round ?? .7, k, a, f], fold: o.edge ? [.5, 0, k, 0] : o.weave ? [2, 0, o.weave, 0] : [1, 1, k, Math.PI / 2] }; };
// 一片布：從上緣（圓心 p、半徑 r）到下緣（圓心 q、半徑 s）。wave 波浪多深、n 幾道、lift 下襬起伏、flare 撐開的曲線（小於 1 像鐘、大於 1 像喇叭）、phase 波浪走到哪、puff 中間鼓多少；
// from、arc 只做其中一段（度數，0 是正面）：披風是背後那一段；deep 前後扁一點；sway 下襬往旁邊飄。lining 裡布的顏色、worn 從哪裡開始破
export const cloth = (m, p, r, q, s, c, o = {}) => ({ k: 4, m, P: [...p, r], Q: [...q, s], S: [1, 1, o.deep ?? .82], c, e: [o.wave ?? .05, o.lift ?? 0], shape: [o.n ?? 9, o.flare ?? 1, o.phase || 0, o.puff || 0], fold: [(o.from || 0) * D, (o.arc ?? 360) / 360, o.sway || 0, o.flap || 0], ...o });
// 一束上面的某一點（s：0 起點、1 尾巴），跟著色器算的一樣：流蘇、蝴蝶結要接在布的尾端
export const along = ({ P, S, Q, shape: [, a = 0, k = 0, f = 0] = [] }, s) => { const m = (u, v) => [0, 1, 2].map(i => u[i] + (v[i] - u[i]) * s), l = m(P, S), g = m(S, Q), c = m(l, g), n = v => { const r = Math.hypot(...v) || 1; return v.map(i => i / r); }, y = n(g.map((v, i) => v - l[i])), d = c.reduce((t, v, i) => t + v * y[i], 0), z = n(c.map((v, i) => v - y[i] * d)), x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]], w = (Math.sin(s * s * k + f) - Math.sin(f)) * a; return { p: c.map((v, i) => v + x[i] * w), x, y, z }; };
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
  let tex = null, crown = null; const px = H / size;
  // 頭的反矩陣：算這一點在頭的哪個仰角
  const back = m => { const s = m[0] ** 2 + m[1] ** 2 + m[2] ** 2, r = [0, 1, 2].map(i => [0, 1, 2].map(j => m[i * 4 + j] / s)), t = r.map(v => -(v[0] * m[12] + v[1] * m[13] + v[2] * m[14])); return [r[0][0], r[1][0], r[2][0], 0, r[0][1], r[1][1], r[2][1], 0, r[0][2], r[1][2], r[2][2], 0, ...t, 1]; };
  // 先畫實的、再描邊，薄紗最後疊上去（看得到後面，所以不寫深度）
  const veil = parts.filter(q => q.gauze), solid = veil.length ? parts.filter(q => !q.gauze) : parts;
  for (const [ink, list] of [[0, solid], ...(toon ? [[toon, solid]] : []), ...(veil.length ? [[0, veil]] : [])]) { if (list === veil) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } for (const q of list) {
    if (ink && (q.glow > .85 || q.thin)) continue; gl.uniform1f(U.ink, ink); const y = q.shape || [], z = q.fold || [0, 1, 0, 0], b = q.lining; gl.uniform4f(U.Y, y[0] || 0, y[1] || 0, y[2] || 0, y[3] || 0); gl.uniform3f(U.thin, q.gauze || 0, q.worn || 0, q.lace ? 1 : 0); gl.uniform4f(U.F, ...z); gl.uniform4f(U.B, ...(b ? [...hex(b), 1] : [0, 0, 0, 0]));
    if (q.halo && crown !== q.halo) { crown = q.halo; gl.uniformMatrix4fv(U.HI, false, back(mul(whole, crown.m))); } gl.uniform4fv(U.halo, q.halo ? [...hex(q.halo.c), q.halo.k ?? .9] : [0, 0, 0, 0]);
    gl.uniformMatrix4fv(U.M, false, mul(whole, q.m)); gl.uniform1f(U.K, q.k); gl.uniform3fv(U.S, q.S); gl.uniform2fv(U.E, q.e); if (q.k > 1) { gl.uniform4fv(U.P, q.P); gl.uniform4fv(U.Q, q.Q); }
    gl.uniform3fv(U.C, ink ? hex(q.line || '#2A1C33') : hex(q.c)); gl.uniform1f(U.G, q.gloss ?? .06); gl.uniform1f(U.glow, q.glow || 0); gl.uniform1f(U.skip, q.skip ?? -1); gl.uniform4fv(U.X, q.clip || [0, 0, 0, 1]);
    const pic = q.pic || q.wrap, want = pic ? texture(pic) : blank; if (want !== tex) { gl.bindTexture(gl.TEXTURE_2D, want); tex = want; } gl.uniform1f(U.mode, q.pic ? 1 : q.wrap ? 2 : 0); gl.uniform4fv(U.R, q.box || [0, 0, 1, 1]);
    if (q.k > 4 || q.fine) { gl.drawElements(gl.TRIANGLES, mesh[5][0], gl.UNSIGNED_SHORT, mesh[5][1]); continue; }
    if (q.k > 3) { const [n, at] = mesh[Math.max(q.P[3], q.Q[3]) * px > 46 ? 3 : 4]; gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, at); continue; }
    const r = q.k > 2 ? q.e[0] * px * 3 : (q.k === 2 ? Math.max(q.P[3], q.Q[3]) : q.k ? q.S[0] + q.S[1] : Math.max(...q.S)) * px * (q.e[0] < .6 ? 2 : 1); gl.drawElements(gl.TRIANGLES, mesh[r > 60 ? 0 : r > 20 ? 1 : 2][0], gl.UNSIGNED_SHORT, mesh[r > 60 ? 0 : r > 20 ? 1 : 2][1]);
  } if (list === veil) { gl.disable(gl.BLEND); gl.depthMask(true); } }
  return cv;
}
// 用 2D 畫布畫圖案（字、條紋），貼在衣服上。同一個 key 只畫一次
const art = new Map();
export const pic = (key, w, h, draw) => { let c = art.get(key); if (!c) { c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d', { willReadFrequently: true }), w, h); art.set(key, c); } return c; };
export const redraw = () => art.clear();   // 字型載好之後重畫字
