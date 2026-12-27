// 聲音：沒有音檔，全部當場合成。sfx('coin') 放一個音效；score('intro', 秒) 從動畫的那一秒開始放配樂。兩個都回傳「停下來」
// 用 Web Audio，不用 <audio>：手機正在放的歌不會被停掉
const KEY = 'gym-sound', { random, max, min, ceil, floor } = Math, flag = k => { try { return localStorage[k] !== '0'; } catch { return true; } }, keep = (k, v) => { try { localStorage[k] = v ? '1' : '0'; } catch { /* 無痕模式：這次有效 */ } };
let ax, room, noise0, Q, sleep, on = flag(KEY), film = flag('gym-film');
export const sounding = () => on;
export const setSound = v => { on = v; keep(KEY, v); if (v) wake(); else ax?.suspend(); };
export const filming = () => film, setFilm = v => { film = v; keep('gym-film', v); };   // 要不要播動畫。聲音和動畫都是每台裝置自己記

// 出口：全部的聲音 → 壓縮（同時很多聲音也不會破音）→ 喇叭；另外一路送進殘響，聽起來像在一個空間裡
function wire(A) {
  const press = A.createDynamicsCompressor(), top = A.createWaveShaper(), verb = A.createConvolver(), back = A.createGain(), L = A.sampleRate * 1.9, ir = A.createBuffer(2, L, A.sampleRate);
  for (const c of [0, 1]) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < L; i++) { y += ((random() * 2 - 1) - y) * .42; d[i] = y * (1 - i / L) ** 3.2; } }
  press.threshold.value = -13; press.ratio.value = 6; press.attack.value = .003; press.release.value = .16; top.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * 1.15) * .86); verb.buffer = ir;   // 最後一關：再大聲也只會變飽滿，不會爆
  back.gain.value = .55; verb.connect(back).connect(press); press.connect(top).connect(A.destination);
  noise0 = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const n = noise0.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = random() * 2 - 1; return { press, verb };
}
// 瀏覽器規定要碰過畫面才能出聲，所以第一次按下去就先叫醒
export const wake = () => { if (!on) return null; if (!ax) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ax = new A(); room = wire(ax); try { navigator.audioSession.type = 'ambient'; } catch { /* 只有 iPhone 有 */ } } if (ax.state !== 'running') ax.resume().catch(() => {}); clearTimeout(sleep); sleep = setTimeout(() => ax.suspend(), 25e3); return ax; };
if (globalThis.addEventListener) { addEventListener('pointerdown', () => (ax || document.querySelector('.intro')) && wake(), true); document.addEventListener('visibilitychange', () => { if (document.hidden) ax?.suspend(); }); }
export const loud = () => on && ax?.state === 'running';   // 現在真的放得出來嗎

// ---------- 兩種原料：有音高的、沒音高的 ----------
const send = (g, pan, w) => { let o = g; if (pan && ax.createStereoPanner) { o = ax.createStereoPanner(); o.pan.value = pan; g.connect(o); } o.connect(Q.dry); if (w) { const s = ax.createGain(); s.gain.value = w; o.connect(s).connect(Q.wet); } };
// hold：按著不放（弦、銅管），不然就是敲一下自己消掉。to：滑到哪個音高；lp、lpTo：亮度從哪到哪
function tone(t, f, d, { type = 'sine', v = .2, a = .004, r = .08, to, glide = d, det = 0, lp, lpTo, bright = d, q = .8, pan = 0, w = .2, hold, vib = 0 } = {}) {
  const at = Q.t0 + t, end = at + d; if (at < ax.currentTime - .04) return; const g = ax.createGain(); let into = g; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + a);
  if (hold) { g.gain.setValueAtTime(v, max(at + a, end - r)); g.gain.linearRampToValueAtTime(0, end); } else g.gain.exponentialRampToValueAtTime(.0006, end);
  if (lp) { into = ax.createBiquadFilter(); into.type = 'lowpass'; into.Q.value = q; into.frequency.setValueAtTime(lp, at); if (lpTo) into.frequency.exponentialRampToValueAtTime(lpTo, at + bright); into.connect(g); }
  let lfo; if (vib) { lfo = ax.createOscillator(); lfo.frequency.value = 5.6; const k = ax.createGain(); k.gain.setValueAtTime(0, at); k.gain.linearRampToValueAtTime(vib, at + min(.3, d * .6)); lfo.connect(k); lfo.start(at); lfo.stop(end); lfo = k; }
  for (const c of [].concat(det)) { const o = ax.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + glide); o.detune.value = c; lfo?.connect(o.detune); o.connect(into); o.start(at); o.stop(end + .03); }
  send(g, pan, w);
}
function hiss(t, d, { v = .2, f = 1200, to, q = .8, type = 'bandpass', a = .003, pan = 0, w = .15, swell } = {}) {
  const at = Q.t0 + t, end = at + d; if (at < ax.currentTime - .04) return; const s = ax.createBufferSource(), F = ax.createBiquadFilter(), g = ax.createGain(); s.buffer = noise0; s.loop = true; F.type = type; F.Q.value = q; F.frequency.setValueAtTime(f, at); if (to) F.frequency.exponentialRampToValueAtTime(to, end);
  g.gain.setValueAtTime(.0005, at); if (swell) { g.gain.exponentialRampToValueAtTime(v, at + d * swell); g.gain.linearRampToValueAtTime(0, end); } else { g.gain.linearRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(.0006, end); }
  s.connect(F).connect(g); s.start(at, random()); s.stop(end + .03); send(g, pan, w);
}

// ---------- 樂器 ----------
const hz = n => 440 * 2 ** (('C D EF G A B'.indexOf(n[0]) + (n[1] === '#') + 12 * +n.at(-1) - 57) / 12);
const INS = {
  mar: (t, f, d, v) => { tone(t, f, .5, { v: v * .62, w: .3 }); tone(t, f * 3.95, .13, { v: v * .16, w: .3 }); hiss(t, .02, { v: v * .1, f: 2600 }); },   // 木琴
  bell: (t, f, d, v) => { for (const [m, k, q] of [[1, .4, 1], [2.76, .2, .62], [5.4, .1, .4], [8.93, .05, .22]]) if (f * m < 16e3) tone(t, f * m, max(.5, d) * 1.5 * q, { v: v * k, w: .6 }); },
  brass: (t, f, d, v) => tone(t, f, d, { type: 'sawtooth', det: [-8, 0, 9], v: v * .17, a: .018, r: .09, lp: 420, lpTo: 3400, bright: .1, hold: 1, w: .38 }),
  str: (t, f, d, v) => tone(t, f, d, { type: 'sawtooth', det: [-13, -4, 5, 12], v: v * .075, a: min(.16, d * .3), r: min(.3, d * .4), lp: 1900, hold: 1, w: .7 }),
  lead: (t, f, d, v) => tone(t, f, d, { type: 'square', det: [-4, 5], v: v * .11, a: .008, r: .05, lp: 3000, hold: 1, vib: d > .3 ? 14 : 0, w: .3 }),
  pick: (t, f, d, v) => tone(t, f, .34, { type: 'triangle', v: v * .5, lp: 5200, lpTo: 700, w: .3 }),
  bass: (t, f, d, v) => { tone(t, f, d, { type: 'sawtooth', v: v * .3, lp: 900, lpTo: 260, bright: .16, hold: 1, r: .04, w: 0 }); tone(t, f, d, { v: v * .34, hold: 1, r: .05, w: 0 }); },
  choir: (t, f, d, v) => { for (const [F, k] of [[700, 1], [1150, .5]]) tone(t, f, d, { type: 'sawtooth', det: [-10, 7], v: v * .12 * k, a: .14, r: .4, lp: F, q: 5, hold: 1, vib: 9, w: .8 }); },
};
const DRUM = {
  k: (t, v) => { tone(t, 165, .34, { to: 44, glide: .11, v: v * .95, w: .05 }); hiss(t, .02, { v: v * .3, f: 2400 }); },
  s: (t, v) => { hiss(t, .2, { v: v * .5, f: 2100, q: .5, type: 'highpass', w: .25 }); tone(t, 215, .12, { to: 150, type: 'triangle', v: v * .4 }); },
  h: (t, v) => hiss(t, .05, { v: v * .2, f: 8600, type: 'highpass', w: .05 }), o: (t, v) => hiss(t, .26, { v: v * .2, f: 7600, type: 'highpass', w: .1 }),
  c: (t, v) => { hiss(t, 1.7, { v: v * .34, f: 5200, type: 'highpass', w: .5 }); hiss(t, .5, { v: v * .2, f: 3000, w: .4 }); }, p: (t, v) => { for (const d of [0, .012, .027]) hiss(t + d, d ? .16 : .03, { v: v * .4, f: 1500, q: 1.1, w: .35 }); },
  t: (t, v) => tone(t, 240, .3, { to: 130, v: v * .7, w: .25 }), T: (t, v) => tone(t, 130, .5, { to: 62, v: v * .9, w: .3 }),
};
// 樂譜：一格一格寫，'C5 - E5:2 C4+E4+G4:4'，- 是休息，:2 是兩格長，+ 是一起彈
const line = (t, step, ins, notes, v = .5, len = .92) => { let n = 0; for (const w of notes.trim().split(/\s+/)) { const [p, k = 1] = w.split(':'); if (p !== '-') for (const q of p.split('+')) INS[ins](t + n * step, hz(q), k * step * len, v); n += +k; } };
const beat = (t, step, s, v = .5) => [...s].forEach((c, i) => DRUM[c]?.(t + i * step, v)), roll = (t, d, v = .4, n = 18) => { for (let i = 0; i < d * n; i++) DRUM.s(t + i / n, v * (.3 + .7 * i / (d * n))); };

// ---------- 音效的零件 ----------
const boom = (t, v = 1) => { tone(t, 118, 1.3, { to: 27, glide: .5, v: v * .95, w: .35 }); hiss(t, .5, { v: v * .5, f: 900, to: 90, q: .6, type: 'lowpass', w: .4 }); }, punch = (t, v = 1) => { boom(t, v); hiss(t, .09, { v: v * .8, f: 1900, q: .5 }); tone(t, 330, .1, { type: 'square', to: 70, v: v * .3, lp: 2200 }); };
const woosh = (t, d = .4, v = .4, pan = 0, up) => hiss(t, d, { v, f: up ? 500 : 700, to: up ? 5200 : 2600, q: 1.1, swell: up ? .85 : .45, pan, w: .3 }), rise = (t, d, v = .4) => { hiss(t, d, { v, f: 260, to: 7600, q: 1.6, swell: .97, w: .4 }); tone(t, 110, d, { type: 'sawtooth', to: 880, det: [-9, 8], v: v * .16, a: d * .9, r: .03, hold: 1, lp: 700, lpTo: 5200, w: .4 }); };
const twink = (t, n = 6, v = .3, top = 1) => { const S = ['E6', 'G6', 'B6', 'D7', 'E7', 'G7', 'B7']; for (let i = 0; i < n; i++) INS.bell(t + i * .052, hz(S[i % 7]) * top, .5, v * (1 - i / n * .4)); }, thud = (t, v = .7) => { tone(t, 150, .22, { to: 60, v: v * .8 }); hiss(t, .08, { v: v * .4, f: 700, type: 'lowpass' }); };
const knock = (t, v = .7, f = 250) => { tone(t, f, .09, { to: f * .66, type: 'triangle', v, w: .35 }); hiss(t, .035, { v: v * .5, f: f * 4, q: 2 }); }, clank = (t, v = .5, f = 520) => { for (const [m, k, d] of [[1, 1, .5], [1.51, .7, .42], [2.36, .6, .3], [3.81, .5, .2], [5.2, .3, .12]]) tone(t, f * m, d, { type: 'triangle', v: v * .3 * k, w: .35 }); hiss(t, .03, { v: v * .5, f: 5200 }); };
const cheer = (t, d = 1.6, v = .3) => { for (let i = 0; i < 9; i++) hiss(t + random() * .16, d * (.7 + random() * .3), { v: v * .3, f: 620 + i * 210, to: 760 + i * 230, q: 3.4, swell: .3, pan: i / 4 - 1, w: .4 }); for (let i = 0; i < d * 26; i++) hiss(t + .1 + random() * d * .85, .03, { v: v * (.16 + random() * .2), f: 1100 + random() * 900, q: 1.4, pan: random() * 1.6 - .8, w: .3 }); };
const roar = (t, d = 1.1, v = .8) => { for (const [f, k, F] of [[62, 1, 620], [93, .7, 940], [47, .8, 380]]) tone(t, f * 1.25, d, { type: 'sawtooth', det: [-34, 0, 31], to: f * .7, v: v * .22 * k, a: .09, r: d * .4, hold: 1, lp: F * .5, lpTo: F * 1.7, bright: d * .4, q: 4, vib: 95, w: .5 }); hiss(t, d, { v: v * .4, f: 420, to: 190, q: 1.3, swell: .25, w: .5 }); };
const spring = (t, v = .3, a = 260, b = 980, d = .2) => tone(t, a, d, { to: b, type: 'triangle', v, w: .25 }), step = (t, v = .3) => hiss(t, .06, { v, f: 420, q: .7, type: 'lowpass' }), rip = (t, d = .34, v = .5) => { for (let i = 0; i < 26; i++) hiss(t + d * i / 26 + random() * .008, .02 + random() * .02, { v: v * (.35 + random() * .65), f: 2600 + i * 90 + random() * 1600, q: 1.2, pan: i / 20 - .6, w: .12 }); };
const chord = (t, d, ins, s, v) => line(t, d, ins, s, v, 1);
// 走在洞裡、走在小路上：一步一步的腳步聲，加上那個地方的聲音
const cavern = d => { for (let t = .28, i = 0; t < min(d, 1.72); t += .6, i++) { knock(t, .34, 170 + (i % 2) * 24); hiss(t, .07, { v: .2, f: 900, q: .6, w: .6 }); } for (let t = 0; t < d; t += .09) if (random() < .55) hiss(t + random() * .05, .03, { v: .05 + random() * .06, f: 1500 + random() * 2600, pan: -.5, w: .3 }); chord(0, min(d, 2), 'str', 'D2+A2', .8); for (const t of [.5, 1.3]) tone(t, 1900, .12, { to: 1400, v: .07, pan: .6, w: .9 }); }, glade = d => { for (let t = .24, i = 0; t < min(d, 1.72); t += .64, i++) { hiss(t, .08, { v: .24, f: 2100, q: .5, w: .1 }); knock(t + .02, .12, 380 + (i % 2) * 40); } for (const [t, f] of [[.3, 2900], [.42, 3300], [.98, 2600], [1.08, 3100], [1.18, 2800]]) tone(t, f, .08, { to: f * 1.18, v: .045, pan: f > 2900 ? .6 : -.6, w: .4 }); hiss(0, min(d, 2.2), { v: .07, f: 700, to: 1100, q: .5, swell: .5 }); line(.1, .2, 'pick', 'D5 F#5 A5 F#5 B4 D5 F#5 D5', .3); };
// 開到東西那一刻：越稀有越長越亮。0 普通、1 不錯、2 大獎、3 隱藏賞
const reward = [
  () => { line(0, .09, 'mar', 'E5 G5 C6:2', .6); twink(.2, 3, .16); },
  () => { line(0, .085, 'mar', 'C5 E5 G5 C6 E6:3', .6); chord(.34, 1, 'str', 'C4+E4+G4+C5', .6); twink(.4, 6, .22); DRUM.c(.34, .4); },
  () => { boom(0, .7); line(0, .11, 'brass', 'G4+C5+E5 G4+C5+E5 - G4+C5+E5 A4+C5+F5:2 B4+D5+G5:2 C5+E5+G5+C6:7', .75); line(0, .11, 'bass', 'C2:4 F2:2 G2:2 C2:7', .6); beat(0, .11, 'c--kc-k-c', .6); twink(.9, 9, .24); cheer(.8, 1.7, .26); },
  () => { boom(0, 1); DRUM.c(0, .8); chord(0, 2.9, 'choir', 'C4+G4+C5+E5', .9); line(.1, .1, 'bell', 'C6 E6 G6 C7 G6 E6 C6 E6 G6 C7 E7:3', .34); line(.62, .12, 'brass', 'C5+E5+G5 C5+E5+G5 C5+E5+G5 D5+F5+A#5:3 D5+F5+A#5 E5+G5+C6:8', .8); line(.62, .12, 'bass', 'C2:3 A#1:4 C2:8', .7); beat(.62, .12, 'k-kc--kc--k-k', .7); cheer(1.4, 2, .3); twink(1.5, 14, .2, 2); },
];

// ---------- 音效 ----------
const SFX = {
  tap: () => tone(0, 720, .05, { to: 520, type: 'triangle', v: .16, w: .05 }), pop: () => spring(0, .34, 300, 1150, .11), coin: () => { INS.bell(0, hz('A5'), .3, .4); INS.bell(.075, hz('E6'), .6, .42); },
  buy: () => { SFX.coin(); hiss(.02, .05, { v: .2, f: 4200 }); line(.2, .08, 'mar', 'C6 E6 G6:2', .42); }, wear: () => { hiss(0, .16, { v: .2, f: 1500, to: 3600, swell: .5 }); hiss(.12, .12, { v: .16, f: 2600, to: 1300, swell: .4 }); spring(.2, .2, 420, 900, .1); },
  set: () => { clank(0, .55, 410); thud(.01, .6); clank(.09, .2, 430); }, pr: () => { clank(0, .5, 470); line(.1, .08, 'brass', 'G4+D5 G4+D5 C5+E5+G5:4', .6); twink(.3, 6, .2); }, rest: () => { line(0, .16, 'bell', 'E6 - C6 E6', .6); },
  hit: () => { punch(0, .55); woosh(.04, .16, .2); }, plant: () => { hiss(0, .12, { v: .3, f: 500, type: 'lowpass' }); hiss(.12, .1, { v: .24, f: 420, type: 'lowpass' }); line(.24, .09, 'mar', 'C5 G5', .5); }, send: () => { woosh(0, .16, .2, .2, 1); spring(.1, .22, 500, 1300, .09); }, place: () => { thud(0, .7); knock(.02, .3, 180); }, merge: () => { woosh(0, .26, .3, 0, 1); line(.24, .07, 'mar', 'C5 E5 G5 C6:3', .55); twink(.4, 5, .2); },
  squeak: () => { tone(0, 1250, .09, { to: 1900, v: .16, w: .2 }); tone(.1, 1500, .13, { to: 1050, v: .14, w: .2 }); }, bark: () => { for (const t of [0, .19]) { tone(t, 430, .11, { type: 'sawtooth', to: 190, v: .3, lp: 1500, lpTo: 500, w: .2 }); hiss(t, .06, { v: .16, f: 900 }); } }, cheer: () => cheer(0, 1.8, 1),
  // 夥伴的叫聲，名字對著 kin.js 的 voice；沒寫的都是汪
  cat: () => { tone(0, 620, .14, { type: 'sawtooth', to: 1020, v: .16, lp: 1300, lpTo: 2800, q: 3 }); tone(.13, 1020, .34, { type: 'sawtooth', to: 540, v: .16, lp: 2800, lpTo: 900, q: 3, r: .12 }); }, soft: () => { for (const [t, f] of [[0, 1500], [.1, 1750], [.2, 2050]]) tone(t, f, .07, { to: f * 1.25, v: .16 }); }, bird: () => { tone(0, 500, .15, { to: 420, type: 'triangle', v: .34 }); tone(.22, 440, .3, { to: 370, type: 'triangle', v: .34, vib: 30 }); },
  // 學生會扭蛋和校園裡的動物
  duck: () => { for (const t of [0, .2]) { tone(t, 560, .14, { type: 'sawtooth', to: 380, v: .2, lp: 1900, lpTo: 800, q: 5 }); tone(t, 1120, .1, { type: 'square', to: 760, v: .05, lp: 2400 }); } }, frog: () => { for (let i = 0; i < 3; i++) tone(i * .13, 170 + i * 26, .09, { type: 'sawtooth', to: 240 + i * 26, v: .24, lp: 800, lpTo: 1500, q: 6 }); },
  girl: () => { [[0, 784], [.09, 988], [.18, 1319]].forEach(([t, f]) => tone(t, f, .2, { to: f * 1.01, v: .13, w: .25 })); tone(.3, 1568, .4, { v: .1, w: .35, vib: 6 }); }, boy: () => { hiss(0, .22, { v: .12, f: 700 }); [[.06, 220], [.06, 330], [.2, 294], [.2, 440]].forEach(([t, f]) => tone(t, f, .34, { type: 'sawtooth', v: .1, lp: 1400, lpTo: 600, w: .25 })); },
  // 石曜辰、花令月登場，和展示台上看專屬姿勢（一次 7.2 秒，重音對著出手和愛心排好的那一刻）
  king: () => { tone(0, 98, .6, { type: 'sawtooth', to: 62, v: .26, lp: 720, lpTo: 240, q: 2 }); for (let i = 0; i < 7; i++) hiss(.04 + i * .045 + random() * .02, .03, { v: .15, f: 3600 + random() * 2800 }); INS.bell(.2, hz('D5'), .5, .3); INS.bell(.28, hz('A5'), .7, .24); }, fairy: () => { ['E6', 'G6', 'B6', 'E7'].forEach((n, i) => INS.bell(i * .07, hz(n), .5, .2)); tone(.3, 1760, .3, { v: .06, w: .4, vib: 7 }); },
  open1: () => { hiss(0, 1.1, { v: .3, f: 160, to: 700, type: 'lowpass', swell: .9, w: .4 }); [.1, .34, .55, .72, .86, .98].forEach((t, i) => { clank(t, .22 + i * .05, 800 + i * 220); hiss(t, .1, { v: .22, f: 2600 + i * 500, q: .7 }); }); rise(.2, .95, .5); boom(1.12, .7); }, open2: () => { woosh(0, .9, .3); for (let i = 0; i < 9; i++) INS.bell(.08 + i * .1, hz('G5') * 2 ** ([0, 4, 7, 11, 12, 16, 19, 23, 24][i] / 12), .3, .22); chord(.2, 1, 'str', 'G3+D4+B4', .5); twink(1.05, 8, .26); },   // 晶洞裂開、玻璃罩打開
  rite1: () => { rise(0, 3.5, .5); for (let i = 0; i < 12; i++) INS.bell(.5 + i * .16, hz('D5') * 2 ** (i / 12), .3, .16); for (let i = 0; i < 9; i++) hiss(2.5 + i * .11 + random() * .05, .04, { v: .14, f: 3400 + random() * 3000 }); punch(3.6, 1); thud(3.62, 1); for (let i = 0; i < 14; i++) hiss(3.62 + i * .05, .06, { v: .3 * (1 - i / 16), f: 2400 + random() * 3600 }); tone(3.62, 55, 1.6, { type: 'sawtooth', to: 38, v: .3, lp: 500, lpTo: 90 }); INS.choir(4.1, hz('D4'), 1.6, .5); INS.choir(4.1, hz('A4'), 1.6, .4); },
  rite2: () => { line(0, .3, 'mar', 'E5 G5 B5 D6 C6 B5 G5 A5', .3); hiss(3.15, .9, { v: .16, f: 1400, to: 3200, swell: .5 }); twink(3.3, 14, 2.6); line(5.95, .1, 'bell', 'E6 G6 B6 E7:4', .36); },
  low: () => tone(0, 210, .4, { type: 'sawtooth', to: 130, v: .28, lp: 520, lpTo: 900, q: 3, vib: 60 }), cow: () => tone(0, 150, .8, { type: 'sawtooth', to: 118, v: .3, a: .08, lp: 420, lpTo: 900, q: 3, r: .2 }), goat: () => { for (let i = 0; i < 8; i++) tone(i * .055, 470 - i * 10, .05, { type: 'sawtooth', v: .17, lp: 1700, q: 3 }); }, horse: () => { for (let i = 0; i < 10; i++) tone(i * .05, 1150 - i * 72, .05, { type: 'sawtooth', v: .14, lp: 2600, q: 2 }); },
  knock: () => { knock(0, .8, 210); for (let i = 0; i < 5; i++) clank(.03 + i * .045, .12 * (1 - i / 6), 900 + random() * 500); }, creak: () => { clank(0, .4, 1500); for (let i = 0; i < 11; i++) tone(.08 + i * .052, 190 + i * 21 + random() * 26, .06, { type: 'sawtooth', to: 240 + i * 24, v: .11, lp: 1300, q: 5, w: .4 }); rise(.05, .7, .3); chord(.2, .6, 'str', 'C5+E5+G5', .5); },
  charge: () => { rise(0, .88, .5); for (let i = 0; i < 9; i++) INS.bell(i * .1, hz('C5') * 2 ** (i / 6), .2, .16); }, rip: () => rip(0), tear: () => { for (let i = 0; i < 4; i++) hiss(i * .012, .03, { v: .2 + random() * .16, f: 2600 + random() * 2200, q: 1.1 }); }, crank: () => { for (let i = 0; i < 9; i++) { clank(i * .1, .13, 1500 + (i % 2) * 260); hiss(i * .1 + .03, .05, { v: .1, f: 1800 }); } }, drop: () => { knock(.05, .5, 420); knock(.32, .3, 520); knock(.47, .18, 560); }, whoosh: () => woosh(0, .34, .36), get0: reward[0], get1: reward[1], get2: reward[2], get3: reward[3],
};

// ---------- 動畫的配樂。秒數對著 intro.js 和 films.js 的分鏡 ----------
const fanfare = (t, s = .12, v = .72) => { line(t, s, 'brass', 'G4+C5 G4+C5 G4+C5 C5+E5+G5:3 A#4+D5+F5:2 C5+E5+G5+C6:7', v); line(t, s, 'bass', 'C2:3 C2:3 A#1:2 C2:7', v * .8); beat(t, s, 'k-kc--k-c---k---', v * .8); };
// 專屬回顧的長度每個人不一樣：前面 n 段，一段 L 秒，最後接揭曉
let CUTS = [7, 3.36]; export const cutAt = (n, L) => { CUTS = [n, L]; };
export const SCORE = {
  recap: () => {   // 我的回顧：一段八拍、四個和弦輪著走，揭曉那一下全部停住再炸開
    const [n, L] = CUTS, s = L / 16, CH = [['C4+E4+G4', 'C2', 'E5 G5 C6 G5 E5 G5 A5 G5'], ['G3+B3+D4', 'G1', 'D5 G5 B5 G5 D5 E5 G5 B5'], ['A3+C4+E4', 'A1', 'C5 E5 A5 E5 C5 E5 G5 A5'], ['F3+A3+C4', 'F1', 'A4 C5 F5 A5 G5 F5 E5 D5']];
    for (let i = 0; i < 3; i++) { tone(i * .42, i < 2 ? 880 : 1320, .16, { v: .22, w: .2 }); hiss(i * .42, .03, { v: .2, f: 3000 }); } boom(1.26, .6); DRUM.c(1.26, .6); chord(1.26, 1.9, 'brass', 'C4+E4+G4+C5', .7); line(1.26, s, 'mar', 'C5 E5 G5 C6 E6 C6 G5 E5 G5 C6', .5); twink(1.5, 8, .2);
    for (let i = 1; i < n; i++) { const t = i * L, [c, b, m] = CH[(i - 1) % 4], [c2, b2, m2] = CH[i % 4]; woosh(max(0, t - .16), .28, .32, i % 2 ? .5 : -.5); DRUM.c(t, .34); beat(t, s, 'k-h-s-hkk-h-s-hs', .5); line(t, s, 'bass', `${b}:2 ${b} - ${b} ${b}:2 - ${b2}:2 ${b2} - ${b2} ${b2}:2 -`, .55); chord(t, L / 2, 'str', c, .5); chord(t + L / 2, L / 2, 'str', c2, .5); line(t, s, i % 2 ? 'pick' : 'mar', `${m} ${m2}`, .5); for (let j = 0; j < 9; j++) tone(t + .1 + j * .13, 1500 + j * 90, .03, { v: .05, type: 'square', w: .1 }); twink(t + 1.4, 5, .16); }
    const T0 = n * L; roll(T0, 1.2, .3, 20); rise(T0 + .1, 1.1, .34); const t = T0 + 1.26; boom(t, .9); DRUM.c(t, 1); chord(t, 3.6, 'choir', 'C4+G4+C5+E5', .7); line(t, .14, 'brass', 'C5+E5+G5:2 G4+C5+E5 C5+E5+G5 F4+A4+C5:2 A4+C5+F5:2 G4+B4+D5:2 B4+D5+G5:2 C5+E5+G5+C6:12', .72); line(t, .14, 'bass', 'C2:4 F2:4 G2:4 C2:12', .7); line(t, .14, 'lead', 'E6 G6 E6 C6 F6 A6 F6 C6 D6 G6 B5 D6 E6:10', .4); beat(t, .14, 'k-s-k-s-k-s-kskc-----', .62); twink(t + .3, 12, .26); cheer(t + .2, 2.6, .3);
  },
  intro: () => {
    chord(0, 2.1, 'str', 'C4+G4+E5', .8); line(.25, .15, 'mar', 'G4 C5 E5 G5 - E5 G5 C6 - G5 C6 E6', .5); for (const t of [.35, .5, 1.05, 1.2, 1.32]) tone(t, 3100, .07, { to: 4100, v: .035, pan: t - .8 }); rise(1.15, .95, .42);
    punch(2.1, .6); DRUM.c(2.1, .4); for (const t of [2.14, 2.3, 2.44, 2.56]) DRUM.T(t, .5); clank(2.62, .3, 2100); twink(2.64, 8, .3); chord(2.62, .5, 'str', 'A4+C5+E5+A5', .7); hiss(2.7, .45, { v: .3, f: 5000, type: 'highpass', swell: .95, w: .3 });
    ['C4+E4+G4', 'D4+F#4+A4', 'E4+G#4+B4', 'F#4+A#4+C#5', 'G4+B4+D5+G5'].forEach((c, i) => { const t = 3.15 + i * .27; woosh(max(0, t - .1), .24, .4, i % 2 ? .6 : -.6); chord(t, i > 3 ? .6 : .22, 'brass', c, .85); DRUM.k(t, .8); DRUM.p(t + .135, .5); knock(t + .16, .34, 340 + i * 60); }); beat(3.15, .0675, 'h-hhh-hhh-hhh-hhh-hhh', .5); line(4.5, .108, 'bass', 'G1 G1 G1 G1 G1 G1', .7); beat(4.64, .0675, 's-s-ssss', .55);
    boom(5.15, .8); roar(5.17, .85, .8); line(5.15, .14, 'bass', 'E2 E2 G2 E2 A#2 A2 G2 F#2', .75); beat(5.15, .14, 'k-ks-kkk', .75); rise(5.6, .66, .45); punch(6.27, 1.25); DRUM.c(6.27, 1); clank(6.28, .3, 300); for (let i = 0; i < 5; i++) thud(6.42 + i * .09, .3 - i * .05);
    boom(6.95, .6); DRUM.c(6.95, .8); line(6.95, .135, 'brass', 'C5+E5+G5:2 G4+C5+E5 C5+E5+G5 C5+F5+A5:2 C5+F5+A5 D5+G5+B5 D5+G5+B5:2 E5+G5+C6:9', .7); line(6.95, .135, 'lead', 'E6 G6 E6 C6 F6 A6 F6 C6 D6 G6 G6:8', .55); line(6.95, .135, 'bass', 'C2 C2 G2 C2 F2 F2 C2 F2 G2 G2 C2:8', .8); beat(6.95, .135, 'k-s-k-s-kskc-----', .7); twink(7.5, 10, .3); cheer(7.5, 2, .3); twink(8, 8, .16, 2); chord(8.3, 1.4, 'str', 'C4+E4+G4+C5', .8);
  },
  foe: () => {   // 魔王登場
    for (let i = 0; i < 3; i++) { tone(i * .3, 620, .15, { type: 'square', v: .16, hold: 1, lp: 2400, w: .4 }); tone(i * .3 + .15, 440, .15, { type: 'square', v: .16, hold: 1, lp: 2400, w: .4 }); } chord(0, 2, 'str', 'E2+A#2', 1.1); for (const [i, t] of [1, 1.4, 1.8].entries()) { boom(t, .7 + i * .18); hiss(t + .05, .5, { v: .16, f: 300, type: 'lowpass' }); } rise(1.55, .62, .4);
    boom(2.2, 1.1); hiss(2.2, .4, { v: .7, f: 6200, to: 600, q: .5, w: .6 }); DRUM.c(2.2, .9); roar(2.26, 1.2, 1); line(2.6, .15, 'bass', 'E2 E2 - E2 G2 - F#2 F2 E2 E2 - A#1 E2:3', .95); line(2.6, .15, 'brass', 'E3+B3 - - E3+B3 G3+D4 - F#3+C#4 F3+C4 E3+B3 - - A#3+E4 E3+B3+E4:3', .7); beat(2.6, .15, 'k-ksk-kkk-ksc--', .8);
  },
  win: () => {   // 打倒魔王
    punch(0, .5); twink(.12, 5, .26); chord(0, .7, 'str', 'A3+C4+E4', .8); rise(.55, .95, .55); for (let i = 0; i < 12; i++) DRUM.t(.6 + i * .075, .2 + i * .04); punch(1.5, 1.3); DRUM.c(1.5, 1); clank(1.51, .3, 260);
    tone(1.7, 520, .95, { to: 2600, glide: .95, v: .13, vib: 40, hold: 1, w: .4 }); INS.bell(2.72, hz('E7'), .9, .5); INS.bell(2.78, hz('B7'), .6, .3); woosh(2.65, .3, .3); thud(2.98, 1); clank(3.0, .35, 700); clank(3.12, .16, 760); fanfare(3.1); cheer(3.3, 2.2, .36); twink(4, 8, .2, 2);
  },
  best: () => {   // 新紀錄
    DRUM.p(.12, .8); DRUM.p(.42, .7); hiss(.12, .5, { v: .12, f: 3000, type: 'highpass' }); for (const t of [.8, .98, 1.3, 1.48]) DRUM.T(t, .55); rise(.85, 1.1, .4); tone(.9, 82, 1.05, { type: 'sawtooth', to: 164, det: [-8, 9], v: .14, a: .3, hold: 1, lp: 420, lpTo: 1500, w: .3 }); clank(1.98, 1, 380); punch(2, .8); DRUM.c(2, .8);
    for (let i = 0; i < 9; i++) tone(2.12 + i * .06, 700 + i * 70, .04, { type: 'triangle', v: .16 }); fanfare(2.7, .1); twink(3, 8, .24); cheer(2.75, 1.8, .34);
  },
  level: () => {   // 升級變身
    line(0, .085, 'bell', 'C5 E5 G5 B5 C6 E6 G6 B6 C6 E6 G6 B6 C7 E7 G7 B7 C7 E7 G7 B7', .3); chord(0, 1.8, 'str', 'C4+E4+G4+B4', .8); rise(.7, 1.15, .5); boom(1.85, .9); DRUM.c(1.85, .9); chord(1.85, 1.9, 'choir', 'C4+G4+C5+E5', .8); line(1.85, .12, 'brass', 'C5+E5+G5:2 C5+E5+G5 D5+F#5+A5:2 D5+F#5+A5 E5+G5+C6:8', .75); line(1.85, .12, 'bass', 'C2:3 D2:3 C2:8', .7); beat(1.85, .12, 'k-kc-kc-----', .7); twink(2.6, 12, .2, 2);
  },
  mate: () => {   // 新夥伴
    for (const t of [.25, .47, .69]) knock(t, .9, 230); for (let i = 0; i < 8; i++) INS.pick(.95 + i * .07, hz('C4') * 2 ** (i / 12), .1, .3); roll(1, .55, .3); for (let i = 0; i < 6; i++) tone(1.02 + i * .05, 170 + i * 18, .06, { type: 'sawtooth', to: 220 + i * 20, v: .1, lp: 1200, q: 5, w: .4 });
    punch(1.6, .6); DRUM.c(1.6, .9); woosh(1.55, .4, .4, 0, 1); line(1.6, .12, 'brass', 'G4+B4+D5 G4+B4+D5 C5+E5+G5:6', .8); knock(2.1, .7, 420); thud(2.1, .7); line(2.35, .13, 'mar', 'G5 E5 C5 E5 G5 G5 A5 G5 E5 C5 D5 E5 C5:3', .6); line(2.35, .26, 'bass', 'C2 G2 C2 G2 F2 C2 G2 C2', .5); beat(2.35, .13, 'k-h-s-h-k-h-s-kk', .5); cheer(1.75, 1.3, .24); twink(3.9, 6, .2);
  },
  build: () => {   // 地標蓋好
    for (const [i, t] of [.1, .38, .66, .94, 1.08, 1.22].entries()) { knock(t, .7, i % 2 ? 300 : 260); clank(t, .3, 900 + i * 60); } line(.1, .14, 'pick', 'C4 - G4 - C4 - G4 - C4 G4 C4', .5); roll(1.35, .5, .34); woosh(1.8, .5, .5, .3, 1); boom(1.95, .5); DRUM.c(1.95, .8); fanfare(1.95, .115);
    for (const [t, p] of [[2.5, -.5], [2.95, .5], [3.35, 0]]) { tone(t - .32, 700, .3, { to: 1900, v: .05, pan: p, w: .4 }); boom(t, .45); for (let i = 0; i < 16; i++) hiss(t + .05 + random() * .55, .02, { v: .12, f: 5200 + random() * 3000, pan: p, w: .4 }); } cheer(2.2, 2, .3);
  },
  pull: () => {   // 拔出來
    for (const [t, f] of [[.1, 180], [.62, 230]]) { tone(t, f, .4, { to: f * 1.9, type: 'sawtooth', v: .13, a: .05, r: .05, hold: 1, lp: 700, q: 6, w: .2 }); hiss(t, .38, { v: .14, f: 700, to: 1300, swell: .8 }); } spring(1.18, .6, 180, 1500, .13); hiss(1.18, .1, { v: .5, f: 1400, q: .6 }); for (let i = 0; i < 6; i++) step(1.3 + i * .06, .16); tone(1.24, 620, .66, { to: 1700, v: .1, hold: 1, vib: 50, w: .3 }); thud(1.92, .5); line(2, .1, 'mar', 'C5 E5 G5 E5 C6:3', .6); twink(2.1, 5, .2);
  },
  union: () => {   // 特別獎登場
    rise(0, .45, .3); thud(.45, .8); knock(.45, .6, 220); thud(.95, .4); thud(1.3, .25); rise(1.1, .9, .6); for (let i = 0; i < 10; i++) INS.bell(1.12 + i * .085, hz('C5') * 2 ** (i / 6), .16, .13); [2, 2.5, 3].forEach((t, i) => { woosh(t - .1, .22, .5, i % 2 ? .6 : -.6); punch(t, .7); chord(t, .42, 'brass', ['E4+G#4+B4', 'F#4+A#4+C#5', 'G4+B4+D5+F5'][i], .8); }); beat(2, .125, 'k-ssk-ssk-ss----', .6); rise(3.4, .58, .5);
    boom(4, 1); DRUM.c(4, 1); chord(4, 3, 'choir', 'C4+G4+E5+C6', .9); line(4, .14, 'brass', 'C5+E5+G5:2 C5+E5+G5 D5+F#5+A5:2 E5+G#5+B5 C5+E5+G5+C6:5 B4+D5+G5:2 C5+E5+G5+C6:7', .8); line(4, .14, 'lead', 'G6 E6 C6 G6 A6 F#6 B6 G#6 C7:6 - B6 G6 C7:6', .4); line(4, .14, 'bass', 'C2:3 D2:3 E2:2 C2:5 G1:2 C2:7', .85); beat(4, .14, 'k-s-k-sskck-c---', .75); twink(4.4, 16, .28); cheer(4.5, 2.4, .32); twink(5.6, 12, .2, 2);
  },
  stamp: () => {   // 集滿一輪
    line(0, .12, 'mar', 'G4 A4 B4 D5 G4 A4 B4 D5', .5); roll(.6, .56, .3, 16); woosh(.7, .5, .5); boom(1.2, .9); thud(1.2, 1); DRUM.c(1.22, .7); chord(1.22, 2.6, 'str', 'G4+B4+D5+G5', .8); line(1.24, .13, 'brass', 'D5+G5+B5 D5+G5+B5 - E5+G5+C6:2 D5+F#5+A5:2 G5+B5+D6:9', .7); line(1.24, .13, 'bass', 'G1:3 C2:2 D2:2 G1:9', .75); beat(1.24, .13, 'k-skk-s-kskc----', .7); twink(1.8, 12, .24); cheer(1.9, 1.9, .26);
  },
  week: () => {   // 滿分週
    line(0, .15, 'pick', 'C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 F4 G4', .42); beat(0, .15, 'h-h-h-h-h-h-h-', .4); [.45, .95, 1.45].forEach((t, i) => { hiss(t, .18, { v: .5, f: 1800 + i * 500, to: 4200, q: 1.2 }); INS.bell(t + .16, hz(['C6', 'E6', 'G6'][i]), .7, .5); DRUM.T(t + .16, .4); }); rise(1.6, .5, .45);
    boom(2.1, .8); DRUM.c(2.1, .9); hiss(2.1, .3, { v: .5, f: 1600, to: 4600, q: 1 }); hiss(2.4, .16, { v: .4, f: 2200 }); hiss(2.55, .16, { v: .4, f: 2600 }); fanfare(2.1, .115); cheer(2.4, 2.2, .34); twink(3, 12, .22, 2); line(3.5, .11, 'mar', 'C6 E6 G6 C7:3 G6 C7:4', .4);
  },
  days: () => {   // 練滿幾天
    chord(0, 2.2, 'str', 'C3+G3+E4', .8); for (let i = 0; i < 26; i++) { const t = .12 + 1.9 * (1 - (1 - i / 26) ** .6); knock(t, .22 + i * .012, 300 + i * 13); if (i % 5 === 4) INS.mar(t, hz('C5') * 2 ** ((i / 5 | 0) * 2 / 12), .3, .5); } rise(1.1, 1.15, .5);
    boom(2.3, .7); DRUM.c(2.3, .8); chord(2.3, 2.6, 'choir', 'F4+A4+C5+F5', .8); line(2.3, .15, 'brass', 'C5+F5+A5:2 C5+F5+A5 D5+F5+A#5:3 C5+E5+G5:2 F5+A5+C6:8', .68); line(2.3, .15, 'bass', 'F2:3 A#1:3 C2:2 F2:8', .75); beat(2.3, .15, 'k--kk-s-k-c-----', .65); for (let i = 0; i < 7; i++) tone(2.7 + i * .3 + random() * .1, 2300 + random() * 900, .08, { to: 3300, v: .04, pan: random() * 1.6 - .8 }); twink(3.2, 10, .2); cheer(2.9, 1.9, .26);
  },
  hush: () => {   // 隱藏成就
    chord(0, 1.9, 'str', 'D3+A3+C4', .7); for (let i = 0; i < 9; i++) INS.pick(.08 + i * .2, hz(['D4', 'F4', 'G#4', 'D4', 'F4', 'B4', 'G#4', 'F4', 'D4'][i]), .1, .3); for (let i = 0; i < 12; i++) tone(.32 + i * .055, 1500 + (i % 3) * 160, .025, { type: 'square', v: .03, lp: 3000 }); [.5, .95, 1.4].forEach((t, i) => { clank(t, .5, 900 + i * 140); knock(t, .5, 300); }); rise(1.35, .56, .55); clank(1.86, .8, 620); hiss(1.86, .2, { v: .6, f: 3600 });
    boom(1.9, .9); DRUM.c(1.9, .9); line(1.9, .1, 'bell', 'D6 F#6 A6 D7 F#7 A6 D7 F#7 A7:4', .36); line(1.9, .13, 'brass', 'A4+D5+F#5:2 A4+D5+F#5 C5+E5+G5:2 C5+E5+G5 D5+F#5+A5+D6:8', .75); line(1.9, .13, 'bass', 'D2:3 C2:3 D2:8', .75); beat(1.9, .13, 'k-kc-kc-----', .7); chord(1.9, 2.4, 'choir', 'D4+A4+D5', .7); twink(2.6, 14, .24, 2); cheer(2.3, 1.8, .26);
  },
  home: () => {   // 房子升級
    for (let i = 0; i < 7; i++) { const t = .02 + i * .28; thud(t, .7); clank(t + .02, .24, 520 + i * 50); INS.mar(t + .04, hz(['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'E6'][i]), .3, .6); INS.bass(t, hz(['C2', 'D2', 'E2', 'G2', 'A2', 'C3', 'E3'][i]), .2, .5); } rise(1.4, .9, .5);
    boom(2.3, 1); DRUM.c(2.3, .9); fanfare(2.3, .125); chord(2.3, 2.9, 'choir', 'C4+G4+C5+E5', .8); for (const [t, p] of [[2.7, -.6], [3.1, .6], [3.55, 0], [4.1, -.4], [4.4, .4]]) { boom(t, .4); for (let i = 0; i < 14; i++) hiss(t + .05 + random() * .5, .02, { v: .12, f: 5200 + random() * 3000, pan: p, w: .4 }); } cheer(2.8, 2.2, .32); twink(3.4, 14, .22, 2);
  },
  gates: () => {   // 畢聯會扭蛋開張
    chord(0, 1.4, 'str', 'A3+E4+B4', .8); for (let i = 0; i < 12; i++) INS.bell(.05 + i * .055, hz('A4') * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][i] / 12), .3, .22); rise(.4, 1, .55); [1.5, 1.8, 2.1, 2.4].forEach((t, i) => { thud(t, .9); knock(t, .5, 240 + i * 30); DRUM.k(t, .8); chord(t, .24, 'brass', ['C4+E4+G4', 'D4+F4+A4', 'E4+G4+B4', 'G4+B4+D5'][i], .7); }); woosh(2.62, .34, .4); boom(2.95, .6); INS.bell(2.95, hz('E6'), .9, .5); INS.bell(2.97, hz('B6'), .7, .3); woosh(3.2, .3, .4);
    boom(3.5, .9); DRUM.c(3.5, .9); line(3.5, .15, 'brass', 'C5+E5+G5:3 D5+F5+A5 E5+G5+C6:2 D5+G5+B5:2 C5+F5+A5:3 D5+G5+B5 C5+E5+G5+C6:6', .72); line(3.5, .15, 'bass', 'C2:3 D2 C2:2 G1:2 F1:3 G1 C2:6', .75); beat(3.5, .15, 'k-skk-s-k-skc---', .65); chord(3.5, 2.6, 'choir', 'C4+G4+E5', .7); twink(4, 14, .24, 2); cheer(4, 2, .28);
  },
  gradu: () => {   // 畢聯會的特別獎
    tone(0, 1300, .4, { to: 420, glide: .4, v: .1, hold: 1, w: .4 }); thud(.4, .8); DRUM.T(.4, .5); chord(0, 2, 'str', 'D3+A3+F4', .75); hiss(.85, .5, { v: .22, f: 2600, to: 900, q: .8, swell: .5 }); hiss(1.36, .7, { v: .3, f: 1500, to: 4200, q: .9, swell: .6 }); rise(1.3, .9, .5); for (let i = 0; i < 9; i++) INS.bell(1.36 + i * .085, hz('D5') * 2 ** ([0, 3, 7, 10, 12, 15, 19, 22, 24][i] / 12), .2, .2);
    [2.2, 2.7, 3.2, 3.7].forEach((t, i) => { clank(t, .35, 1900); hiss(t + .02, .06, { v: .5, f: 4200 }); hiss(t + .09, .05, { v: .3, f: 2600 }); chord(t, .42, 'str', ['F4+A4+C5', 'G4+B4+D5', 'A4+C5+E5', 'C5+E5+G5'][i], .9); INS.mar(t + .02, hz(['C6', 'D6', 'E6', 'G6'][i]), .5, .6); }); rise(3.8, .58, .45);
    boom(4.4, 1); DRUM.c(4.4, 1); chord(4.4, 3.3, 'choir', 'C4+G4+E5+C6', .9); line(4.4, .18, 'brass', 'E5+G5+C6:3 D5+G5+B5 C5+F5+A5:2 D5+G5+B5:2 E5+G5+C6:3 F5+A5+D6 E5+G5+C6:5', .74); line(4.4, .18, 'bass', 'C2:3 G1 F1:2 G1:2 C2:3 G1 C2:5', .8); beat(4.4, .18, 'k-skk-skk-skc---', .6); twink(4.8, 16, .26); cheer(5, 2.4, .3); twink(6.2, 12, .2, 2);
  },
  adieu: () => {   // 畢業典禮
    line(.15, .3, 'mar', 'E5 G5 C6 G5 A5 G5 E5 D5', .5); chord(.1, 2.4, 'str', 'C4+G4+E5', .55); for (let i = 0; i < 7; i++) step(.2 + i * .32, .14); for (let i = 0; i < 4; i++) tone(.5 + i * .5, 2500 + i * 200, .08, { to: 3300, v: .03, pan: i % 2 ? .6 : -.6 });
    for (let i = 0; i < 46; i++) hiss(2.6 + i * .085, .02, { v: .06, f: 3200 + (i % 2) * 900 }); line(2.7, .2, 'pick', 'C4 G4 E4 A3 E4 C4 F3 C4 A3 G3 D4 B3 C4 G4 E4 A3 E4 G4', .42); line(2.7, .4, 'lead', 'G5 E5 A5 G5 F5 D5 G5 E5 C6', .36); for (const [i, c] of ['C4+E4+G4', 'A3+C4+E4', 'F3+A3+C4', 'G3+B3+D4', 'C4+E4+G4', 'A3+C4+E4'].entries()) chord(2.7 + i * .6, .58, 'str', c, .6);
    chord(6.7, 1.4, 'str', 'A3+E4', .5); INS.bell(6.9, hz('E6'), 1.2, .5); INS.bell(7.5, hz('B5'), 1.2, .4); rise(7.6, .6, .3); [8.2, 8.75, 9.3].forEach((t, i) => { DRUM.T(t, .8); DRUM.k(t, .6); chord(t, .4, 'brass', ['G4+B4', 'G4+B4+D5', 'G4+B4+D5+F5'][i], .6); }); roll(9.35, .55, .4, 18);
    boom(9.9, 1); DRUM.c(9.9, 1); woosh(9.85, .6, .5); cheer(10, 3.6, .36); line(9.9, .19, 'brass', 'E5+G5+C6:3 D5+G5+B5 C5+E5+A5:3 B4+D5+G5 A4+C5+F5:2 C5+E5+G5:2 B4+D5+G5:4 C5+E5+G5+C6:8', .72); line(9.9, .19, 'bass', 'C2:3 G1 A1:3 E1 F1:2 C2:2 G1:4 C2:8', .78); beat(9.9, .19, 'k-skk-skk-s-kskkc-------', .55); chord(9.9, 4.2, 'choir', 'C4+G4+E5+C6', .75); twink(10.4, 18, .22, 2); INS.bell(13.6, hz('C7'), 1, .4); INS.bell(13.85, hz('G6'), 1, .3);
  },
  // 石破花開的六段路。前一秒半一樣：石階是空洞洞的腳步和火把，小路是鵝卵石、鳥叫和一點風
  gem0: () => {   // 踢到碎石
    cavern(3.6); punch(1.76, .5); knock(1.78, .9, 330); woosh(1.72, .16, .4); for (const [t, v] of [[2.12, .6], [2.38, .42], [2.6, .28], [2.73, .16]]) { knock(t, v, 420 + v * 200); clank(t, v * .4, 1500); } for (let i = 0; i < 5; i++) hiss(2.76 + i * .07, .03, { v: .2 + i * .05, f: 3200 + i * 300 }); rise(2.7, .44, .28); clank(3.12, .5, 1700); line(3.12, .07, 'bell', 'E6 B6 E7:3', .5); twink(3.18, 6, .26);
  },
  gem1: () => {   // 岩壁裂開
    cavern(1.75); tone(1.7, 46, 2.7, { type: 'sawtooth', det: [-9, 8], v: .3, a: .5, r: .2, hold: 1, lp: 160, lpTo: 420, w: .4 }); hiss(1.7, 2.6, { v: .3, f: 130, to: 420, type: 'lowpass', swell: .85, w: .4 }); for (let i = 0; i < 9; i++) knock(1.9 + i * .21 + random() * .06, .2 + i * .05, 150 + random() * 90); [2.78, 2.95, 3.1, 3.22, 3.32, 3.41].forEach((t, i) => { clank(t, .3 + i * .05, 900 + i * 180); hiss(t, .16, { v: .34, f: 2400 + i * 500, q: .7 }); }); for (let i = 0; i < 8; i++) INS.bell(2.95 + i * .13, hz('D5') * 2 ** ([0, 3, 7, 10, 12, 15, 19, 22][i] / 12), .3, .2);
    chord(2.9, 1.4, 'choir', 'D3+A3+D4', .8); rise(3.4, .94, .6); thud(3.6, .9); clank(4.0, .4, 520); punch(4.35, 1.1); DRUM.c(4.35, .9); for (let i = 0; i < 26; i++) tone(4.36 + random() * .5, 2200 + random() * 3600, .07, { type: 'triangle', v: .07, pan: random() * 1.6 - .8, w: .4 }); line(4.35, .12, 'brass', 'D4+A4+D5 D4+A4+D5 F4+C5+F5:2 G4+D5+G5:2 A4+D5+F#5+A5:6', .75); line(4.35, .12, 'bass', 'D2:2 F2:2 G2:2 D2:6', .75); beat(4.35, .12, 'k-kck-s-c', .6); twink(4.6, 12, .28);
  },
  gem2: () => {   // 火把熄掉以後
    cavern(1.76); [1.95, 2.08, 2.2, 2.32, 2.43].forEach((t, i) => { hiss(t, .22, { v: .34, f: 1800 - i * 260, to: 240, q: .6, w: .5 }); tone(t, 90 - i * 8, .2, { to: 40, v: .3 }); }); tone(1.78, 58, 1.0, { to: 31, glide: 1, type: 'sawtooth', v: .34, lp: 260, hold: 1, w: .5 }); for (const t of [2.45, 2.62, 2.93, 3.1]) tone(t, 62, .2, { to: 38, v: .95, w: .5 });   // 兩下兩下的心跳
    for (const t of [2.62, 2.9, 3.05, 3.3, 3.42, 3.6]) { hiss(t, .09, { v: .3, f: 5200, type: 'highpass' }); tone(t, 2600, .07, { type: 'sawtooth', to: 300, v: .08, w: .4 }); } tone(3.35, 40, 1.0, { type: 'sawtooth', det: [-20, 0, 18], to: 72, v: .3, a: .4, hold: 1, lp: 200, lpTo: 900, w: .5 }); hiss(3.75, .5, { v: .6, f: 300, to: 5200, q: .6, w: .6 }); clank(3.78, .5, 210); chord(3.8, 1.7, 'choir', 'C3+G3+C4+D#4', 1);
    for (let i = 0; i < 12; i++) { const t = 4.0 + i * .055; woosh(t, .3, .16, i % 2 ? .7 : -.7, 1); INS.bell(t + .3, hz('C5') * 2 ** ([0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19][i] / 12), .5, .34); } rise(4.55, .98, .8); roll(4.8, .7, .5, 22);
    for (const [t, v] of [[5.55, 1.5], [5.72, .9], [5.86, .7]]) { boom(t, v); hiss(t, .5, { v: .9 * v, f: 7400, to: 260, q: .4, w: .6 }); tone(t, 3200, .22, { type: 'sawtooth', to: 70, v: .3, lp: 6000, lpTo: 300, w: .5 }); } roar(5.6, 1.3, .7); woosh(5.95, .16, .45, 0, 1); clank(6.3, .55, 2300); INS.bell(6.3, hz('C7'), 1, .5);   // 特寫切進來、睜眼
    for (const t of [6.45, 6.9, 7.5, 8.3]) { hiss(t, .3, { v: .36, f: 6200, to: 420, q: .5, w: .6 }); tone(t, 1900, .12, { type: 'sawtooth', to: 90, v: .14, w: .4 }); boom(t, .35); }
    chord(5.6, 4.1, 'choir', 'C3+G3+C4+D#4+G4', 1); line(6.1, .16, 'bass', 'C2:2 C2 C2 D#2:2 C2 F2 G2:2 G2 G2 A#2:2 G2 A#2 C2:6', .9); line(6.1, .16, 'brass', 'C4+G4:3 D#4+A#4 F4+C5:2 D#4+A#4 C4+G4 G4+D5:3 A#4+F5 C5+G5:2 A#4+F5 G4+D5 C5+D#5+G5:7', .85); beat(6.1, .16, 'k-kck-s-k-kck-skc--', .85); DRUM.c(7.0, .9); twink(7.1, 14, .24, 2);
  },
  bud0: () => {   // 落在腳邊的花
    glade(3.6); woosh(1.35, .85, .34, .3); for (let i = 0; i < 6; i++) INS.mar(1.5 + i * .12, hz(['B5', 'A5', 'F#5', 'E5', 'D5', 'B4'][i]), .3, .28); INS.bell(2.25, hz('D6'), .5, .3); hiss(2.35, .3, { v: .12, f: 1600, to: 900, swell: .5 }); spring(2.7, .2, 420, 900, .12); line(2.74, .08, 'mar', 'D5 F#5 A5 D6 F#6:3', .5); chord(2.8, .8, 'str', 'D4+F#4+A4', .6); twink(3.0, 7, .22);
  },
  bud1: () => {   // 花藤拱門
    glade(1.8); line(1.7, .14, 'pick', 'G4 B4 D5 G5 B4 D5 G5 B5 C5 E5 G5 C6', .42); chord(1.7, 1.7, 'str', 'G3+D4+B4', .6); woosh(2.35, .6, .3); chord(2.5, 2, 'choir', 'C4+E4+G4+B4', .6); for (let i = 0; i < 22; i++) tone(2.7 + i * .075, 2400 + random() * 1400, .04, { to: 3600, v: .03, pan: Math.sin(i) * .8 }); for (let i = 0; i < 12; i++) INS.bell(2.8 + i * .11, hz('G5') * 2 ** ([0, 4, 7, 11, 12, 16, 19, 16, 12, 16, 19, 23][i] / 12), .3, .2); rise(3.9, .6, .4);
    boom(4.5, .4); DRUM.c(4.5, .6); line(4.5, .11, 'mar', 'G5 B5 D6 G6 D6 G6 B6:4', .55); line(4.5, .22, 'brass', 'G4+B4+D5 C5+E5+G5 D5+G5+B5:4', .5); chord(4.5, 1.3, 'str', 'G3+D4+G4+B4', .9); twink(4.6, 14, .3, 2);
  },
  bud2: () => {   // 小狗和小貓
    glade(1.7); for (const t of [1.55, 1.68, 1.8, 1.95, 2.06, 2.2]) hiss(t, .1, { v: .3, f: 3400 + random() * 1200, q: .7, pan: t % .2 > .1 ? .6 : -.6 }); for (const [t, p] of [[1.86, 300], [2.12, 380], [2.17, 320], [2.42, 400]]) spring(t, .24, p, p * 2.4, .14); for (const t of [2.55, 2.74]) { tone(t, 620, .1, { type: 'sawtooth', to: 300, v: .24, lp: 2100, lpTo: 800, w: .2 }); hiss(t, .05, { v: .12, f: 1200 }); } tone(3.0, 780, .13, { type: 'sawtooth', to: 1240, v: .13, lp: 1700, lpTo: 3200, q: 3 }); tone(3.12, 1240, .3, { type: 'sawtooth', to: 700, v: .13, lp: 3200, lpTo: 1100, q: 3, r: .1 }); line(1.9, .15, 'pick', 'C5 - G4 E5 - G4 C5 E5 G5 - E5 C5', .42);
    rise(3.6, 1.0, .34); chord(3.75, 1.9, 'str', 'F3+C4+A4+E5', .8); for (let i = 0; i < 26; i++) INS.bell(3.95 + i * .06, hz('C5') * 2 ** ([0, 4, 7, 9, 12, 16, 19, 21][i % 8] / 12 + floor(i / 8) * .5), .3, .14); chord(4.4, 1.2, 'choir', 'C4+E4+G4+C5', .7);
    boom(5.5, .3); DRUM.c(5.5, .4); line(5.5, .3, 'mar', 'E5 G5 C6 B5 G5 A5 E5 G5 F5 A5 C6 E6 D6 G6 C7:2', .5); line(5.5, .6, 'pick', 'C4+E4 A3+C4 F3+A3 G3+B3 C4+E4 F3+A3 G3+B3 C4+G4', .5); chord(5.5, 1.2, 'str', 'C3+G3+E4', .7); chord(6.7, 1.2, 'str', 'F3+C4+A4', .7); chord(7.9, 2.1, 'str', 'C3+G3+E4+C5', .8); for (const [t, f] of [[5.74, 900], [5.98, 1050], [6.2, 960]]) spring(t, .1, f, f * 1.9, .13); tone(5.86, 700, .09, { type: 'sawtooth', to: 340, v: .18, lp: 2100, lpTo: 800, w: .2 }); spring(6.44, .3, 420, 1500, .12);   // 親親、汪、愛心打開
    hiss(6.15, .8, { v: .34, f: 900, to: 3200, q: .8, swell: .3, w: .5 }); twink(7.2, 10, .2); INS.bell(8.2, hz('G6'), 1, .5); INS.bell(8.32, hz('C7'), 1.2, .5); tone(8.2, 1500, .12, { to: 2600, v: .14 }); chord(8.2, 1.8, 'choir', 'C4+G4+C5+E5', .7); twink(8.35, 14, .28, 2);
  },
  // 十八樣一樣一樣歸位：每亮一片往上走一個音，心跳兩下，裂開；登上王座，王冠落下來，名字蓋上去
  gem3: () => {
    chord(0, 2.9, 'str', 'C2+G2+C3', .8); hiss(0, 2.9, { v: .1, f: 240, type: 'lowpass', w: .5 }); for (let i = 0; i < 18; i++) { const t = .3 + i * .125, f = hz('C4') * 2 ** ([0, 2, 3, 7, 8, 12, 14, 15, 19, 20, 24, 26, 27, 31, 32, 36, 38, 39][i] / 12); INS.bell(t, f, .6, .3 + i * .012); clank(t, .12 + i * .012, 700 + i * 90); if (i % 6 === 0) boom(t, .3 + i * .03); } INS.bell(2.43, hz('C7'), 1.2, .5); rise(2.3, .8, .6); woosh(2.72, .42, .5, 0, 1); boom(3.06, .9);
    for (const t of [3.2, 3.36, 3.56, 3.72]) tone(t, 60, .22, { to: 36, v: 1, w: .5 }); tone(3.2, 44, 1.2, { type: 'sawtooth', det: [-14, 0, 12], to: 92, v: .3, a: .3, hold: 1, lp: 180, lpTo: 1100, w: .5 }); for (let i = 0; i < 10; i++) { const t = 3.3 + i * .11; knock(t, .2 + i * .06, 160 + random() * 90); hiss(t, .1, { v: .16 + i * .03, f: 2400 + i * 340, q: .7 }); } for (const t of [3.75, 4.0, 4.18]) { hiss(t, .22, { v: .5, f: 6400, to: 300, q: .5, w: .6 }); tone(t, 2600, .14, { type: 'sawtooth', to: 80, v: .2, lp: 5000, lpTo: 400 }); } rise(3.7, .7, .7);
    boom(4.4, 1.5); DRUM.c(4.4, 1); hiss(4.4, .7, { v: .8, f: 7000, to: 240, q: .4, w: .6 }); for (let i = 0; i < 30; i++) tone(4.42 + random() * .6, 2200 + random() * 3800, .07, { type: 'triangle', v: .08, pan: random() * 1.6 - .8, w: .4 }); chord(4.4, 6.2, 'choir', 'C3+G3+C4+D#4+G4', 1); chord(4.4, 6.2, 'str', 'C2+G2+C3+G3', .9); line(4.5, .22, 'brass', 'C4+G4:2 D#4+A#4 F4+C5:2 G4+D5 G#4+D#5:2', .8); line(4.5, .22, 'bass', 'C2:2 D#2 F2:2 G2 G#2:2', .9); beat(4.5, .11, 'k-k-s-k-k-k-s-kk', .7);
    rise(5.6, .85, .6); for (let i = 0; i < 12; i++) INS.bell(5.4 + i * .085, hz('C5') * 2 ** ([0, 3, 7, 8, 12, 15, 19, 20, 24, 27, 31, 36][i] / 12), .5, .3); punch(6.45, 1.4); DRUM.c(6.45, 1); for (const t of [6.45, 6.62]) { hiss(t, .5, { v: .9, f: 7400, to: 260, q: .4, w: .6 }); tone(t, 3200, .2, { type: 'sawtooth', to: 70, v: .3, lp: 6000, lpTo: 300, w: .5 }); } clank(6.5, .6, 980); INS.bell(6.5, hz('G6'), 1.6, .6);
    for (let i = 0; i < 6; i++) { thud(7.3 + i * .055, .7); clank(7.3 + i * .055, .25, 500 + i * 60); } line(7.1, .14, 'brass', 'C5+G5:3 A#4+F5 C5+G5:2 D#5+A#5:3 D5+A5 C5+E5+G5+C6:12', .9); line(7.1, .14, 'bass', 'C2:4 G#1:2 A#1:4 C2:12', .9); beat(7.1, .14, 'k-kck-s-k-kck-skc-----', .85); DRUM.c(8.5, 1); twink(7.9, 16, .26, 2); cheer(8.5, 2, .3); clank(8.45, .4, 1500);
  },
  // 花瓣一片一片回來，開滿整個畫面；她吹出一顆心，變成花冠
  bud3: () => {
    glade(.2); chord(0, 3, 'str', 'F3+C4+A4', .7); for (let i = 0; i < 18; i++) { const t = .4 + i * .125; INS.mar(t, hz('F4') * 2 ** ([0, 4, 7, 9, 12, 16, 19, 21, 24, 21, 19, 24, 28, 31, 33, 31, 33, 36][i] / 12), .3, .4); if (i % 3 === 0) INS.bell(t, hz('F5') * 2 ** ([0, 4, 7, 9, 12, 16][i / 3] / 12), .7, .26); hiss(t - .16, .2, { v: .1, f: 1500, to: 3400, swell: .7, pan: i % 2 ? .7 : -.7 }); } INS.bell(2.52, hz('F7'), 1.3, .5); rise(2.5, .7, .4);
    for (let i = 0; i < 26; i++) { spring(2.9 + i * .045, .1, 500 + i * 26, 1100 + i * 40, .08); if (i % 2) INS.bell(2.95 + i * .045, hz('F5') * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + floor(i / 10)), .3, .16); } chord(2.95, 1.4, 'choir', 'A#3+D4+F4+A4', .7); woosh(3.9, .6, .4, 0, 1);
    boom(4.4, .6); DRUM.c(4.4, .7); chord(4.4, 2.3, 'str', 'F3+C4+A4+C5', .9); line(4.4, .28, 'mar', 'A5 C6 F6 E6 C6 D6 C6 A5', .5); line(4.4, .28, 'pick', 'F3+C4 A3+F4 C4+A4 A3+F4 D3+A3 F3+D4 A#3+D4 C4+E4', .5); hiss(5.6, .85, { v: .36, f: 900, to: 3400, q: .8, swell: .3, w: .5 }); for (let i = 0; i < 14; i++) INS.bell(5.75 + i * .065, hz('C6') * 2 ** ([0, 2, 4, 5, 7, 9, 12, 14, 16, 17, 19, 21, 24, 26][i] / 12), .3, .2);
    INS.bell(6.7, hz('A6'), 1.2, .55); INS.bell(6.82, hz('C7'), 1.4, .5); boom(6.7, .4); DRUM.c(6.7, .6); chord(6.7, 1.0, 'choir', 'A#3+D4+F4+A#4', .9); for (let i = 0; i < 6; i++) knock(7.36 + i * .055, .3, 460 + i * 40); line(7.15, .15, 'brass', 'C5+F5:2 C5+F5 D5+G5:2 E5+A5:2 F5+A#5 E5+G5+C6:2 F5+A5+C6:9', .6); line(7.15, .15, 'bass', 'F2:3 A#2:2 C3:2 A#2 C3:2 F2:9', .7); beat(7.15, .15, 'k-skk-s-k-sk--------', .5); chord(8.65, 2.1, 'str', 'F3+C4+A4+C5+F5', .9); chord(8.65, 2, 'choir', 'F4+A4+C5+F5', .8);
    for (const [t, p] of [[7.4, -.7], [7.82, .7], [8.24, -.3], [8.66, .4], [9.08, 0]]) { hiss(t, .4, { v: .2, f: 1200, to: 4200, swell: .2, pan: p }); for (let i = 0; i < 4; i++) INS.bell(t + .06 * i, hz(['F6', 'A6', 'C7', 'F7'][i]), .4, .2); } twink(8.7, 16, .26, 2); cheer(8.6, 1.9, .26);
  },
  // 特別賞：路的盡頭有一面鏡子，裡面的人敲了三下，玻璃碎掉
  gem4: () => {
    cavern(1.76); tone(1.7, 52, 1.95, { type: 'sawtooth', det: [-12, 0, 11], to: 78, v: .26, a: .6, hold: 1, lp: 170, lpTo: 720, w: .5 }); chord(1.9, 1.7, 'choir', 'D3+A3+D4', .6); for (const [i, n] of ['A5', 'D6', 'F6'].entries()) INS.bell(2.36 + i * .05, hz(n), 1, .34); tone(2.36, 1900, .4, { to: 2600, v: .06, w: .7 });
    [3.02, 3.26, 3.46].forEach((t, i) => { thud(t, .7 + i * .16); clank(t, .3 + i * .1, 1500 + i * 420); hiss(t + .02, .24, { v: .3 + i * .1, f: 4200 + i * 900, type: 'highpass', w: .5 }); for (let j = 0; j < 4 + i * 3; j++) tone(t + .03 + random() * .16, 2600 + random() * 3600, .05, { type: 'triangle', v: .06, pan: random() - .5, w: .4 }); }); rise(2.9, .72, .5);
    boom(3.62, 1.1); hiss(3.62, .6, { v: .8, f: 7800, to: 1600, type: 'highpass', w: .7 }); for (let i = 0; i < 40; i++) tone(3.63 + random() ** 2 * 1.3, 2400 + random() * 4200, .08, { type: 'triangle', v: .08, pan: random() * 1.8 - .9, w: .5 }); woosh(3.7, .4, .5, 0, 1);
    boom(4.05, .9); DRUM.c(4.05, .8); chord(4.05, 4.6, 'choir', 'D3+A3+D4+F4', .95); chord(4.05, 4.6, 'str', 'D2+A2+D3+A3', .8); line(4.05, .15, 'brass', 'D4+A4:2 F4+C5 G4+D5:2 A4+E5:2 D4+A4+D5:4', .8); line(4.05, .15, 'bass', 'D2:2 F2 G2:2 A2:2 D2:4', .9); beat(4.05, .15, 'k-k-s-kkssk', .7); rise(4.5, .6, .5);
    boom(5.1, 1.5); hiss(5.1, .6, { v: .9, f: 7200, to: 260, q: .4, w: .6 }); roar(5.12, .9, .5); DRUM.c(5.1, 1); line(5.8, .16, 'brass', 'D5+A5:3 C5+G5 D5+A5:2 F5+C6:2 E5+B5:2 D5+F#5+A5+D6:8', .85); line(5.8, .16, 'bass', 'D2:4 A#1:2 C2:4 D2:8', .9); beat(5.8, .16, 'k-kck-s-k-kck-----', .8); DRUM.c(7.4, .9); twink(6.4, 14, .24, 2);
  },
  // 特別賞：花瓣一片一片飛過來，叮叮咚咚拼成一個人
  bud4: () => {
    glade(1.8); woosh(1.45, 1.1, .4, .3); hiss(1.6, 1.9, { v: .2, f: 900, to: 3000, swell: .7, w: .5 }); for (let i = 0; i < 44; i++) { const t = 1.65 + i * .038; INS.mar(t, hz('G4') * 2 ** ([0, 2, 4, 7, 9][i * 3 % 5] / 12 + floor(i / 11) * .5), .2, .16 + i * .005); } line(1.7, .2, 'pick', 'G4 D5 B4 G5 D5 B5 G5 D6', .4); chord(2.1, 1.7, 'str', 'E3+B3+G4', .6); chord(3.0, 1.1, 'choir', 'C4+E4+G4+B4', .8); INS.bell(3.32, hz('D7'), 1.2, .5); INS.bell(3.44, hz('G7'), 1, .34); woosh(3.68, .5, .45, 0, 1); rise(3.3, .75, .4);
    boom(4.05, .5); DRUM.c(4.05, .6); chord(4.05, 1.2, 'str', 'G3+D4+B4+D5', .9); chord(5.25, 1.2, 'str', 'E3+B3+G4+B4', .9); chord(6.45, 2.3, 'str', 'C3+G3+E4+G4+D5', .9); line(4.05, .2, 'mar', 'D5 G5 B5 D6 C6 B5 G5 A5 B5 G5 E5 G5 A5 B5 D6 G6', .5); line(4.05, .4, 'pick', 'G4+B4 D4+B4 G4+D5 B3+G4 E4+G4 B3+G4 E4+B4 G4+D5 C4+E4 G4+E5 C4+G4 E4+D5', .45);
    INS.bell(5.2, hz('B6'), 1.2, .5); INS.bell(5.3, hz('D7'), 1.2, .42); boom(5.2, .35); chord(5.2, 3.3, 'choir', 'G4+B4+D5', .6); for (let i = 0; i < 4; i++) knock(5.82 + i * .055, .3, 480 + i * 50); twink(5.9, 16, .26, 2); line(6.5, .2, 'lead', 'B5:2 D6 G6:5', .3);
  },
  // 十二個月的石頭全部歸位：一下比一下近、一下比一下高，滿出來，安靜，炸開
  gem5: () => {
    const at = [.7, 1.2, 1.66, 2.08, 2.46, 2.8, 3.1, 3.37, 3.61, 3.82, 4.0, 4.16], up = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19]; tone(0, 41, 4.4, { type: 'sawtooth', det: [-10, 0, 9], v: .3, a: .5, hold: 1, lp: 130, lpTo: 460, bright: 4, w: .4 }); at.forEach((t, i) => { const f = hz('C4') * 2 ** (up[i] / 12); woosh(max(0, t - .3), .3, .28 + i * .02, i % 2 ? .7 : -.7, 1); boom(t, .5 + i * .06); clank(t, .3 + i * .02, 620 + i * 130); INS.bell(t, f * 2, 1, .5); for (const k of [1, 1.5]) INS.brass(t, f * k, .3, .5 + i * .03); hiss(t, .24, { v: .4, f: 5200, to: 500, q: .6, w: .5 }); });
    tone(4.3, 48, 2.2, { type: 'sawtooth', det: [-22, -7, 0, 9, 20], to: 210, glide: 2.1, v: .36, a: .3, hold: 1, lp: 240, lpTo: 3600, bright: 2.1, w: .5 }); chord(4.3, 2.2, 'choir', 'C3+G3+C4+D#4+G4+C5', 1); rise(4.4, 2.08, .9); roll(5.0, 1.5, .5, 20); for (let i = 0; i < 16; i++) { const t = 4.7 + 1.7 * (i / 16) ** .7; hiss(t, .14, { v: .36, f: 6800, to: 380, q: .5, w: .6, pan: random() * 1.4 - .7 }); tone(t, 2800, .1, { type: 'sawtooth', to: 90, v: .16, lp: 5200, lpTo: 400, w: .4 }); } roar(5.3, 1.1, .55);
    tone(6.56, 60, .3, { to: 36, v: .9, w: .7 }); tone(6.82, 60, .3, { to: 34, v: 1, w: .7 }); tone(6.6, 3400, .46, { v: .025, hold: 1, w: .8 });   // 安靜：只剩兩下心跳
    for (const [t, v] of [[7.1, 2], [7.22, 1.3], [7.4, 1]]) { boom(t, v); hiss(t, .9, { v: .95, f: 7600, to: 180, q: .35, w: .7 }); } DRUM.c(7.1, 1); DRUM.c(7.5, .9); tone(7.1, 130, 2.6, { to: 27, glide: 2.4, v: 1, w: .5 }); chord(7.1, 6.2, 'choir', 'C3+G3+C4+E4+G4+C5', 1); chord(7.1, 6.2, 'str', 'C2+G2+C3+E3+G3', 1);
    line(7.3, .17, 'brass', 'C4+E4+G4:3 C4+E4+G4 G4+C5+E5:4 F4+A4+C5:2 G4+B4+D5:2 C5+E5+G5:6', .9); line(7.3, .17, 'bass', 'C2:4 A1:4 F1:2 G1:2 C2:6', .95); beat(7.3, .17, 'k-kck-s-k-kkssk-c-', .85); for (let i = 0; i < 12; i++) INS.bell(7.6 + i * .11, hz('C5') * 2 ** ([0, 4, 7, 12, 16, 19, 24, 19, 24, 28, 31, 36][i] / 12), .5, .3);
    [9.17, 9.23, 9.28, 9.34].forEach((t, i) => { punch(t, .9); clank(t, .4, 700 + i * 160); }); line(10.0, .17, 'brass', 'G4+C5+E5:2 A4+C5+F5:2 B4+D5+G5:2 C5+E5+G5+C6:12', .9); line(10.0, .17, 'bass', 'C2:2 F1:2 G1:2 C2:12', .95); beat(10.0, .17, 'k-k-s-kcssk-------', .85); DRUM.c(11.0, 1); twink(10.6, 26, .28, 3); cheer(11.0, 2.4, .32); INS.bell(12.8, hz('C7'), 1.2, .4);
  },
  // 一整年的花：音樂盒一張照片一個音，心跳兩下，天亮，她轉過來
  bud5: () => {
    const box = (t, n, v = .5) => { INS.bell(t, hz(n), .9, v); INS.mar(t, hz(n), .3, v * .34); }; ['E6', 'D6', 'C6', 'G5', 'A5', 'C6', 'D6', 'G5', 'E6', 'G6', 'D6', 'C6'].forEach((n, i) => { const t = 1.0 + i * .4; box(t, n, .44); hiss(t - .12, .14, { v: .14, f: 2600, to: 1300, w: .1, pan: i % 2 ? .4 : -.4 }); thud(t + .01, .12); }); for (const [i, c] of ['C4+G4+E5', 'A3+E4+C5', 'F3+C4+A4', 'G3+D4+B4'].entries()) chord(.6 + i * 1.6, 1.6, 'str', c, .42); line(.6, .4, 'pick', 'C4 G4 E4 G4 A3 E4 C4 E4 F3 C4 A3 C4 G3 D4 B3 D4', .3);
    for (const t of [6.72, 6.92, 7.28, 7.46]) tone(t, 66, .24, { to: 42, v: .85, w: .4 }); hiss(6.6, 1.2, { v: .24, f: 800, to: 3600, swell: .8, w: .5 }); rise(6.9, .9, .36); chord(6.7, 1.1, 'choir', 'F4+A4+C5', .6); for (let i = 0; i < 20; i++) INS.bell(6.7 + i * .055, hz('F5') * 2 ** ([0, 4, 7, 9][i % 4] / 12 + floor(i / 4) * .25), .3, .12);
    boom(7.8, .5); DRUM.c(7.8, .6); for (const [i, c] of ['C3+G3+E4+G4+C5', 'E3+B3+G4+B4', 'F3+C4+A4+C5+E5', 'G3+D4+B4+D5+F5'].entries()) chord(7.8 + i * .92, .96, 'str', c, 1); line(7.8, .23, 'mar', 'G5 C6 E6 G6 F#6 E6 B5 E6 A5 C6 F6 A6 G6 F6 D6 G6', .42); line(7.8, .46, 'lead', 'E5:2 G5:2 A5:2 B5:2', .26); for (let i = 0; i < 5; i++) tone(8.0 + i * .33, 2700 + random() * 900, .07, { to: 3600, v: .035, pan: i % 2 ? .7 : -.7 }); INS.bell(8.86, hz('G6'), 1.2, .5); INS.bell(9.0, hz('C7'), 1.2, .46);   // 她轉過來
    for (let i = 0; i < 16; i++) INS.bell(9.75 + i * .07, hz('C6') * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 21, 24, 26, 28, 31][i] / 12), .3, .18); chord(9.9, 1.0, 'choir', 'G3+D4+G4+B4', .6); boom(10.9, .6); DRUM.c(10.9, .8); chord(10.9, 3.6, 'choir', 'C4+E4+G4+C5+E5', .85); chord(10.9, 3.6, 'str', 'C3+G3+C4+E4+G4+C5', 1); line(10.9, .2, 'brass', 'G4+C5+E5:3 A4+C5+F5 B4+D5+G5:2 C5+E5+A5:2 B4+D5+G5:2 C5+E5+G5+C6:7', .56); line(10.9, .2, 'bass', 'C2:3 F2 G2:2 A1:2 G1:2 C2:7', .7); beat(10.9, .2, 'k-s-k-s-k-c-------', .4); for (let i = 0; i < 7; i++) knock(11.65 + i * .055, .24, 480 + i * 40); twink(11.6, 24, .26, 3); ['E6', 'D6', 'C6', 'G5', 'C6'].forEach((n, i) => box(13.0 + i * .26, n, .36));
  },
  daily: () => {   // 連續登入
    for (let i = 0; i < 15; i++) { const t = .12 + 1.62 * (i / 15) ** .62; hiss(t, .09, { v: .34, f: 2400 + i * 90, to: 4600, q: .8 }); INS.mar(t + .03, hz('C5') * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + floor(i / 5)), .2, .5); if (i % 3 === 0) thud(t + .05, .5); } line(.1, .3, 'bass', 'C2 G2 A1 E2 F2 G2', .5); rise(1.1, .85, .45);
    boom(1.95, .8); DRUM.c(1.95, .9); chord(1.95, 2.9, 'choir', 'C4+G4+C5+E5', .75); line(1.95, .14, 'brass', 'G4+C5+E5:2 G4+C5+E5 A4+C5+F5:3 B4+D5+G5:2 C5+E5+G5+C6:4 B4+D5+G5:2 C5+E5+G5+C6:7', .7); line(1.95, .14, 'bass', 'C2:3 F2:3 G2:2 C2:4 G1:2 C2:7', .75); beat(1.95, .14, 'k-skk-s-k-s-kskc----', .6); for (let i = 0; i < 12; i++) knock(2.0 + i * .05, .16, 420 + i * 18); twink(2.7, 12, .24); cheer(2.5, 1.9, .28);
  },
  march: () => {   // 小隊大遊行
    beat(0, .125, 'k-sskksskkssk-ss', .75); [0, .5, 1].forEach((t, i) => { punch(t, .6); DRUM.T(t, .7); woosh(max(0, t - .08), .2, .4, i % 2 ? .6 : -.6); }); line(0, .125, 'bass', 'C2:2 G2:2 C2:2 G2:2 C2:2 G2:2 G2 G2', .6); tone(1.38, 2350, .1, { to: 2900, v: .1, hold: 1 }); tone(1.5, 2350, .24, { to: 2950, v: .1, hold: 1, vib: 40 }); chord(1.4, .4, 'brass', 'G4+B4+D5+G5', .8);
    boom(1.8, .7); DRUM.c(1.8, .9); line(1.8, .15, 'brass', 'C5+E5:2 G4+C5 C5+E5 E5+G5:2 C5+E5:2 D5+F5:2 A4+D5 D5+F5 F5+A5:2 D5+G5:2 E5+G5+C6:4', .72); line(1.8, .15, 'lead', 'G6 E6 C6 E6 G6 - E6 - A6 F6 D6 F6 A6 - B6 - C7:4', .42); line(1.8, .15, 'bass', 'C2 G2 C2 G2 C2 G2 C2 G2 D2 A2 D2 A2 G1 D2 G1 B1 C2:4', .75); beat(1.8, .075, 'k-ssk-ssk-ssk-ssk-ssk-ssk-ssksssk-------', .62); cheer(2.3, 2.6, .32); twink(3.9, 10, .2, 2);
  },
  tour: () => {   // 走完一個區域
    for (const [f, k] of [[392, 1], [494, .7], [587, .6]]) tone(.04, f, .5, { type: 'sawtooth', v: .1 * k, a: .05, r: .16, hold: 1, lp: 1500, w: .6 }); for (let i = 0; i < 9; i++) for (const d of [0, .09]) { thud(.1 + i * .36 + d, .34); hiss(.1 + i * .36 + d, .03, { v: .2, f: 2600 }); } line(.3, .175, 'pick', 'G4 C5 E5 C5 G4 C5 E5 C5 A4 C5 F5 C5 B4 D5 G5 D5', .5); line(.3, .7, 'bass', 'C2 C2 F2 G2', .5); for (let i = 0; i < 4; i++) { const t = .35 + i * .7; woosh(max(0, t - .05), .28, .36, i % 2 ? .6 : -.6); thud(t + .32, .95); knock(t + .32, .5, 260); INS.mar(t + .34, hz(['C6', 'D6', 'F6', 'G6'][i]), .4, .6); } rise(2.75, .64, .42);
    boom(3.4, .8); DRUM.c(3.4, .9); fanfare(3.4, .13, .74); chord(3.4, 2.8, 'str', 'C4+E4+G4+C5', .7); cheer(3.8, 2.4, .32); twink(4.2, 12, .24); line(5.5, .11, 'mar', 'G5 C6 E6 G6:3', .45);
  },
  stars: () => {   // 星座集滿
    chord(0, 2.7, 'str', 'D3+A3+F#4', .7); ['D5', 'F#5', 'A5', 'B5', 'D6', 'F#6', 'A6', 'D7'].forEach((n, i) => { const t = .3 + i * .26; INS.bell(t, hz(n), .9, .62); INS.bell(t + .06, hz(n) * 1.5, .5, .2); tone(t, hz(n) / 2, .3, { v: .1, w: .6 }); }); for (let i = 0; i < 3; i++) tone(.5 + i * .7, 2800, .4, { to: 900, v: .03, pan: i % 2 ? .7 : -.7, w: .6 }); rise(1.8, .9, .5);
    boom(2.7, .9); DRUM.c(2.7, .8); chord(2.7, 3.1, 'choir', 'D4+A4+D5+F#5', .9); line(2.7, .1, 'bell', 'D6 F#6 A6 D7 A6 F#6 D6 F#6 A6 D7 F#7:4', .34); line(2.7, .16, 'brass', 'A4+D5+F#5:3 B4+D5+G5:2 C#5+E5+A5:3 D5+F#5+A5+D6:8', .68); line(2.7, .16, 'bass', 'D2:3 G1:2 A1:3 D2:8', .75); beat(2.7, .16, 'k-kc-k-kc------', .55); twink(3.8, 16, .24, 2); twink(4.9, 10, .16, 2);
  },
  world: () => {   // 世界魔王退了一步
    chord(0, 2.2, 'choir', 'A3+E4+A4', .75); chord(0, 2.2, 'str', 'A2+E3', .9); for (const [i, t] of [.3, .72, 1.1, 1.42, 1.68, 1.88, 2.04].entries()) DRUM.T(t, .4 + i * .08); for (let i = 0; i < 18; i++) INS.bell(.3 + i * .1, hz('A4') * 2 ** ([0, 3, 7, 10, 12, 15][i % 6] / 12 + floor(i / 6) * .5), .2, .18); tone(.25, 160, 1.95, { to: 940, type: 'sawtooth', det: [-9, 8], v: .1, a: .6, hold: 1, lp: 600, lpTo: 4200, w: .4 }); rise(1.1, 1.1, .55);
    woosh(2.18, .38, .7, 0, 1); punch(2.54, 1.2); boom(2.54, 1); DRUM.c(2.54, 1); roar(2.6, .7, .8); for (let i = 0; i < 6; i++) thud(2.66 + i * .08, .34 - i * .05);
    boom(3.2, .6); DRUM.c(3.2, .8); fanfare(3.2, .13); chord(3.2, 2.9, 'choir', 'C4+G4+E5+C6', .75); cheer(3.4, 2.8, .42); twink(4.2, 14, .22, 2);
  },
  again: () => {   // 好久不見
    chord(0, 1.5, 'str', 'A2+E3+C4', .55); for (let i = 0; i < 5; i++) knock(.1 + i * .28, .16, i % 2 ? 520 : 640); for (let i = 0; i < 2; i++) tone(.2 + i * .6, 210, .42, { to: 170, type: 'sawtooth', v: .03, a: .16, r: .16, hold: 1, lp: 420 }); clank(1.35, .6, 1500); for (let i = 0; i < 12; i++) tone(1.5 + i * .07, 180 + i * 17 + random() * 20, .08, { type: 'sawtooth', to: 220 + i * 18, v: .08, lp: 1200, q: 5, w: .4 }); chord(1.5, 1.2, 'str', 'F3+C4+A4', .7); rise(1.8, .8, .4);
    boom(2.6, .6); DRUM.c(2.6, .8); for (const t of [2.62, 2.74, 2.9]) DRUM.p(t, .7); cheer(2.65, 3, .44); line(2.6, .15, 'brass', 'G4+C5+E5:2 G4+C5+E5 A4+C5+F5:2 G4+C5+E5 F4+B4+D5:2 G4+C5+E5:2 A4+C5+F5:2 B4+D5+G5:2 C5+E5+G5+C6:7', .62); line(2.6, .15, 'mar', 'C6 G5 E6 F6 A5 E6 D6 B5 E6 C6 F6 C6 G6 D6 C7:3', .5); line(2.6, .15, 'bass', 'C2:3 F2:3 G2:2 C2:2 F2:2 G2:2 C2:7', .72); beat(2.6, .15, 'k-skk-s-k-skk-skc-----', .58); chord(2.6, 3.3, 'str', 'C4+E4+G4', .55); twink(4.4, 10, .2);
  },
  print: () => {   // 新插圖
    line(.1, .22, 'pick', 'E4 G4 B4 E5 D5 B4', .42); for (let i = 0; i < 24; i++) hiss(.22 + i * .052, .05, { v: .16 + .08 * (i % 2), f: 3400 + (i % 2) * 1500, to: 2600 + (i % 3) * 800, q: 1.4, pan: i / 24 - .5 }); [1.62, 1.92, 2.22, 2.5].forEach((t, i) => { hiss(t, .26, { v: .4, f: 900 + i * 260, to: 2600 + i * 300, q: .7, swell: .4, pan: i % 2 ? .4 : -.4 }); line(t, .06, 'bell', ['C5 E5 G5', 'D5 F5 A5', 'E5 G5 B5', 'G5 B5 D6'][i], .34); }); chord(1.6, 1.4, 'str', 'C4+G4+D5', .7); rise(2.35, .65, .3);
    boom(3, .45); DRUM.c(3, .55); INS.bell(3, hz('E6'), 1.4, .6); chord(3, 3.4, 'str', 'C4+E4+G4+B4', .8); line(3, .28, 'mar', 'G5 C6 B5 G5 A5 F5 E5:2 G5 C6:3', .55); line(3, .56, 'bass', 'C2 E2 F2 G2 C2:2', .6); chord(3, 1.1, 'choir', 'C4+G4+E5', .6); chord(4.12, 1.9, 'choir', 'F4+A4+C5+E5', .5); twink(3.5, 10, .22); twink(5, 10, .16, 2);
  },
  veil: () => {   // 隱藏賞
    for (let i = 0; i < 26; i++) hiss(.05 + i * .06, .06, { v: .14, f: 2200 + random() * 2600, q: 1, pan: random() * 1.6 - .8 }); chord(0, 2.4, 'str', 'F3+B3+E4', .75); for (let i = 0; i < 12; i++) INS.bell(.3 + i * .12, hz('E5') * 2 ** ([0, 3, 7, 11, 14, 18][i % 6] / 12), .3, .2); [.9, 1.3, 1.66].forEach((t, i) => DRUM.T(t, .5 + i * .15)); rise(.8, 1.1, .4); rip(1.95, .46, .75); rise(2.1, .6, .55);
    boom(2.7, 1); DRUM.c(2.7, 1); chord(2.7, 3.4, 'choir', 'C4+G4+C5+E5', .95); line(2.75, .1, 'bell', 'C6 E6 G6 C7 G6 E6 C6 E6 G6 C7 E7:3', .34); line(2.7, .15, 'brass', 'C5+E5+G5:3 C5+E5+G5 D5+F5+A#5:4 D5+F5+A#5 E5+G5+C6:9', .78); line(2.7, .15, 'bass', 'C2:4 A#1:5 C2:9', .82); beat(2.7, .15, 'k-kck-k-kc-------', .68); cheer(3.3, 2.6, .34); twink(3.9, 16, .24, 2); twink(5, 12, .18, 2);
  },
  title: () => {   // 頒稱號
    clank(.1, .3, 1300); hiss(.1, .05, { v: .4, f: 2400 }); clank(.42, .3, 1300); hiss(.42, .05, { v: .4, f: 2400 }); roll(.7, .95, .36, 22); rise(.8, .85, .3); boom(1.68, .8); DRUM.c(1.68, .9); chord(1.68, 2.4, 'choir', 'D4+A4+D5+F#5', .85); line(1.68, .13, 'brass', 'A4+D5+F#5 - A4+D5+F#5 A4+D5+F#5 B4+E5+G5:3 C#5+E5+A5:3 D5+F#5+A5+D6:8', .75); line(1.68, .13, 'bass', 'D2:4 G1:3 A1:3 D2:8', .7); beat(1.68, .13, 'k-kkc--k--c-----', .7); twink(2.3, 10, .24); cheer(2, 2, .28);
  },
};
// 放在自己的一條線上，要停就只停這一條。from：動畫已經播到第幾秒，前面的就不補放
function run(f, from = 0, v = 1) {
  if (!wake() || ax.state === 'closed') return () => {}; const dry = ax.createGain(), wet = ax.createGain(); dry.gain.value = wet.gain.value = v; dry.connect(room.press); wet.connect(room.verb); Q = { dry, wet, t0: ax.currentTime + .02 - from }; f();
  return () => { const t = ax.currentTime; for (const g of [dry, wet]) { g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .18); } setTimeout(() => { dry.disconnect(); wet.disconnect(); }, 260); };
}
export const sfx = (name, v = 1) => (on && SFX[name] ? run(SFX[name], 0, v) : () => {}), score = (name, from = 0) => (on && SCORE[name] ? run(SCORE[name], from, .9) : () => {});
// 測試用：不出聲，直接算成一段聲波
export async function bake(name, secs) { const real = ax, keep = room, O = new OfflineAudioContext(2, ceil(secs * 44100), 44100); ax = O; room = wire(O); const dry = O.createGain(), wet = O.createGain(); dry.connect(room.press); wet.connect(room.verb); Q = { dry, wet, t0: .02 }; (SCORE[name] || SFX[name])(); const b = await O.startRendering(); ax = real; room = keep; return b; }
export const SOUNDS = Object.keys(SFX);
