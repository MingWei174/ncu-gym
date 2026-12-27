// 回顧：成就頁的第四個分頁。你玩了多久、練了多少、吃了多少、抽了多少，做成一段動畫（replay.js）或一張分享圖。數字都在 sums.js 算
import { html, useEffect, useMemo, useState } from '../vendor/preact-htm.js';
import { backdrop } from './backs.js';
import * as C from './core.js';
import { drawDoll } from './doll.js';
import { aura, glow, rays, rgba, rnd, starry } from './fx.js';
import { num } from './log.js';
import { give } from './report.js';
import { doings, kindOf, like, luck, SPAN, TOLD, told } from './sums.js';
import { titleOf } from './titles.js';
import { Art, Coin, Gem, Icon, Sheet } from './ui.js';

// 全部要的東西一次算好：頁面、動畫、分享圖共用
export function recapOf(st, rw, look) { const d = doings(st), l = luck(st, rw.f), days = C.days(st), first = [days.at(-1)?.[0], ...Object.keys(st.food), ...Object.keys(st.steps), ...Object.keys(st.login)].filter(Boolean).sort()[0] || C.ymd(); return { ...d, luck: l, kind: kindOf(d, rw, l), first, day: Math.floor((+new Date(C.ymd() + 'T12:00') - +new Date(first + 'T12:00')) / C.DAY) + 1, name: look.me.name, feats: rw.f.medals, titles: rw.titles.filter(t => t.got).length, marks: rw.f.marks, pals: rw.f.pals, crew: rw.crew.crew.map(c => c.id), beat: rw.f.boss, streak: rw.f.streak }; }

// 沒有買背景的人用這張：放射光加上幾片大槓片的影子
const plain = (c, d) => (x, w, h, t) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, c); g.addColorStop(1, d); x.fillStyle = g; x.fillRect(0, 0, w, h); rays(x, w / 2, h * .56, Math.hypot(w, h) * .6, 22, t * .06, '#FFFFFF', .22); glow(x, w / 2, h * .5, h * .5, '#FFF3D0', .6); for (let i = 0; i < 16; i++) starry(x, rnd(i) * w, rnd(i + 20) * h * .8, h * .02 * (.4 + rnd(i + 4)), '#FFFFFF', .7); };
// ---------- 分享圖：直的，剛好放限時動態。三種顏色自己選 ----------
const INKS = { night: ['夜空', '#1B1240', '#5A3398', '#C9A0F2', '#FFE08A'], dusk: ['夕陽', '#3A1438', '#B9466C', '#FFB07A', '#FFF0C0'], lake: ['湖水', '#0C2740', '#1D7488', '#8FE0CF', '#FFF3C4'] };
export async function poster(d, look, ink = 'night') {
  const [, a, b, c, gold] = INKS[ink], W = 1080, H = 1920, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = cv.getContext('2d'), logo = new Image(), me = { ...look.me, pose: undefined, bg: '' };
  const font = (z, w = 700) => { x.font = `${w} ${z}px GoRound, system-ui, sans-serif`; }, text = (s, X, Y, z, col = '#FFFFFF', al = 'left', max = 960) => { font(z); x.fillStyle = col; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillText(s, X, Y, max); };
  await document.fonts.load('700 60px GoRound', d.name + d.kind.name + d.kind.line).catch(() => {});
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(.55, b); g.addColorStop(1, a); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (const [X, Y, r] of [[1010, 1180, 330], [40, 1660, 300], [60, 120, 210]]) for (const [k, w] of [[1, 26], [.72, 8], [.2, 18]]) { x.strokeStyle = 'rgba(255,255,255,.06)'; x.lineWidth = w; x.beginPath(); x.arc(X, Y, r * k, 0, 7); x.stroke(); }
  // 上面一行：在鎮上第幾天、玩了多久
  text(`松鼠鎮的第 ${num(d.day)} 天`, 64, 112, 50); text(`${d.first.replaceAll('-', '.')} 到 ${C.ymd().replaceAll('-', '.')}`, 1016, 108, 32, c, 'right');
  // 照片：你的背景、你的角色、你的稱號特效
  x.save(); x.beginPath(); x.roundRect(60, 154, 960, 880, 60); x.clip(); x.translate(60, 154); (backdrop(look.me.bg) || plain(c, b))(x, 960, 880, 3.1); g = x.createLinearGradient(0, 560, 0, 880); g.addColorStop(0, rgba(a, 0)); g.addColorStop(1, rgba(a, .85)); const badge = titleOf(look.me.title); aura(x, badge, 480, 800, 500, 2.3, 0); drawDoll(x, me, 480, 812, 760, { t: .8, turn: -14 }); aura(x, badge, 480, 800, 500, 2.3, 1); x.fillStyle = g; x.fillRect(0, 0, 960, 880); x.restore(); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 8; x.beginPath(); x.roundRect(60, 154, 960, 880, 60); x.stroke();
  // 你是哪一種人，壓在照片的下緣
  font(100); const z = Math.min(150, 100 * 930 / x.measureText(d.kind.name).width); x.save(); x.translate(540, 1052); x.rotate(-.03); font(z); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = a; x.lineWidth = z * .34; x.strokeText(d.kind.name, 0, 0); x.fillStyle = gold; x.fillText(d.kind.name, 0, 0); x.restore();
  font(42); { const who = `${d.name}是`, w = x.measureText(who).width + 56; x.save(); x.translate(94, 906); x.rotate(-.03); x.fillStyle = '#FFFFFF'; x.beginPath(); x.roundRect(0, 0, Math.min(860, w), 70, 35); x.fill(); x.fillStyle = a; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(who, 28, 37, 800); x.restore(); }
  font(37); { const L = ['']; for (const k of d.kind.line) { if (x.measureText(L.at(-1) + k).width > 940 && !'，。、'.includes(k)) L.push(''); L[L.length - 1] += k; } L.slice(0, 2).forEach((l, i) => text(l, 540, 1188 + i * 52, 37, '#FFFFFF', 'center')); }
  const big = n => (n >= 1e6 ? [num(n / 1e4), '萬'] : [num(n), '']), [kg, ton] = d.train.kg >= 1e4 ? [num(Math.round(d.train.kg / 100) / 10), '公噸'] : [num(d.train.kg), '公斤'], [st, man] = big(d.walk.steps);
  [['一共練了', num(d.train.days), '天', `${num(d.train.sets)} 組，${num(d.train.reps)} 下`], ['一共搬了', kg, ton, like.kg(d.train.kg)], ['一共走了', st, `${man}步`, like.steps(d.walk.steps)], ['吃進蛋白質', num(d.food.protein), '公克', like.protein(d.food.protein)], ['拿到成就', num(d.feats), '個', `還有 ${d.titles} 個稱號、${d.marks} 座地標`], ['抽獎', num(d.luck.n), '次', d.luck.rare ? `抽到 ${d.luck.rare} 個隱藏賞和特別獎` : '隱藏賞還在路上']].forEach(([name, n, unit, note], i) => {
    const X = 60 + i % 2 * 490, Y = 1290 + Math.floor(i / 2) * 178; x.fillStyle = 'rgba(255,255,255,.13)'; x.beginPath(); x.roundRect(X, Y, 470, 160, 30); x.fill(); text(name, X + 28, Y + 46, 29, c); font(68); const w = Math.min(300, x.measureText(n).width); text(n, X + 28, Y + 111, 68, gold, 'left', 300); text(unit, X + 38 + w, Y + 111, 32); text(note, X + 28, Y + 145, 25, 'rgba(255,255,255,.85)', 'left', 420);
  });
  logo.src = 'icons/logo.svg'; try { await logo.decode(); x.fillStyle = '#FFFFFF'; x.beginPath(); x.roundRect(60, 1832, 64 * logo.width / logo.height + 32, 72, 20); x.fill(); x.drawImage(logo, 76, 1836, 64 * logo.width / logo.height, 64); } catch { text('健好就瘦', 60, 1885, 44, gold); }
  text(location.host + location.pathname.replace(/\/$/, ''), 1016, 1880, 28, c, 'right', 560);
  return new Promise(ok => cv.toBlob(ok, 'image/png'));
}
function Share({ d, look, say, onClose }) {
  const [ink, setInk] = useState('night'), [pic, setPic] = useState(null); useEffect(() => { let url, off; setPic(null); poster(d, look, ink).then(blob => { if (!off) setPic({ blob, url: url = URL.createObjectURL(blob) }); }).catch(e => { console.warn(e); say('圖片做不出來，等一下再試'); }); return () => { off = true; if (url) URL.revokeObjectURL(url); }; }, [ink]);
  return html`<${Sheet} title="分享你的回顧" cls="sharer" onClose=${onClose}><div class="chips" role="group" aria-label="顏色">${Object.entries(INKS).map(([k, [t, a, , c]]) => html`<button class="chip" aria-pressed=${k === ink} onClick=${() => setInk(k)}><i style=${`background:linear-gradient(135deg,${a},${c})`}></i>${t}</button>`)}</div>
    <div class="film9">${pic ? html`<img src=${pic.url} alt=${`${d.name}的回顧：${d.kind.name}`} />` : html`<p class="soft">畫圖中</p>`}</div><button class="btn big go" disabled=${!pic} onClick=${() => give(pic.blob, `健好就瘦回顧_${C.ymd()}.png`, say)}>分享或存起來</button><p class="soft">背景、角色、稱號特效都是你現在的樣子，到「商店」換了再回來做一張，就會不一樣。圖上沒有體重和 InBody。</p><//>`;
}

// ---------- 這一頁 ----------
const Big = ({ n, unit, name, note, icon }) => html`<div class="tally"><small><${Icon} n=${icon} size=${16} />${name}</small><p><b class="num">${n}</b>${unit}</p>${note && html`<small>${note}</small>`}</div>`;
const ton = n => (n >= 1e4 ? [num(Math.round(n / 100) / 10), ' 公噸'] : [num(n), ' 公斤']), hours = n => (n < 3600 ? [Math.floor(n / 60), ' 分鐘'] : [num(Math.round(n / 360) / 10), ' 小時']);
export function Recap({ st, up, rw, say, look, film, go }) {
  const all = useMemo(() => recapOf(st, rw, look), [st]), [span, setSpan] = useState('all'), d = useMemo(() => (span === 'all' ? all : doings(st, span)), [st, span]), [share, setShare] = useState(false), l = all.luck, mean = told(st, rw), { play, train, food, walk } = d;
  const back = backdrop(look.me.bg) || plain('#5A3398', '#1B1240');
  return html`<section class="recap9"><${Art} w=${460} h=${420} every=${40} deps=${[JSON.stringify(st.wear), st.title]} label=${`${all.name}：${all.kind.name}`} draw=${(x, w, h, t) => { back(x, w, h, t); const badge = titleOf(look.me.title), q = x.createLinearGradient(0, h * .6, 0, h); q.addColorStop(0, 'rgba(20,10,46,0)'); q.addColorStop(.62, 'rgba(20,10,46,.86)'); q.addColorStop(1, 'rgba(27,18,64,1)'); aura(x, badge, w / 2, h - 116, 200, t, 0); drawDoll(x, { ...look.me, pose: undefined }, w / 2, h - 112, 296, { t, turn: -12 }); aura(x, badge, w / 2, h - 116, 200, t, 1); x.fillStyle = q; x.fillRect(0, 0, w, h); }} />
      <div class="who9"><small>在松鼠鎮的第 ${num(all.day)} 天，${all.name}是</small><h2>${all.kind.name}</h2><p>${all.kind.line}</p></div>
      <div class="row"><button class="btn big hot grow" onClick=${() => film('recap', { d: all })}><${Icon} n="play" size=${20} />播放回顧</button><button class="btn big grow" onClick=${() => setShare(true)}><${Icon} n="photo" size=${20} />分享圖</button></div></section>
    <div class="chips one only" role="group" aria-label="看哪一段時間">${Object.entries(SPAN).map(([k, t]) => html`<button class="chip" aria-pressed=${span === k} onClick=${() => setSpan(k)}>${t}</button>`)}</div>
    <section><h2>玩了多久</h2><div class="tallies"><${Big} icon="play" name="遊戲時間" n=${hours(play.sec)[0]} unit=${hours(play.sec)[1]} note=${play.since ? `從 ${play.since.slice(5).replace('-', '/')} 開始計時` : '從這一版開始計時'} /><${Big} icon="home" name="打開過" n=${num(play.opened)} unit=" 天" note=${`最長連續 ${rw.f.login.best} 天`} /></div></section>
    <section><h2>訓練</h2><div class="tallies"><${Big} icon="train" name="練了" n=${num(train.days)} unit=" 天" note=${`一共 ${hours(train.min * 60).join('')}`} /><${Big} icon="log" name="做了" n=${num(train.sets)} unit=" 組" note=${`${num(train.reps)} 下`} /><${Big} icon="up" name="搬了" n=${ton(train.kg)[0]} unit=${ton(train.kg)[1]} note=${train.kg > 0 && like.kg(train.kg)} /><${Big} icon="cup" name="新紀錄" n=${num(rw.f.pr)} unit=" 次" note="從第一天算到現在" /></div>${train.move && html`<p>最常做的是<b>${train.move[0]}</b>，做了 ${num(train.move[1])} 組。最常練的部位是<b>${train.part[0]}</b>，佔 ${Math.round(train.part[1] * 100)}%。</p>`}</section>
    <section><h2>吃的</h2><div class="tallies"><${Big} icon="food" name="熱量" n=${num(food.kcal)} unit=" 大卡" note=${food.kcal > 0 && like.kcal(food.kcal)} /><${Big} icon="food" name="蛋白質" n=${num(food.protein)} unit=" 公克" note=${food.protein > 0 && like.protein(food.protein)} /><${Big} icon="log" name="記了" n=${num(food.meals)} unit=" 樣" note=${`分在 ${num(food.days)} 天`} /><${Big} icon="ok" name="蛋白質吃夠" n=${num(food.hit)} unit=" 天" note=${food.days > 0 && `有記的日子裡佔 ${Math.round(food.hit / food.days * 100)}%`} /></div>${food.often && html`<p>最常吃的是<b>${food.often[0]}</b>，吃了 ${num(food.often[1])} 次。</p>`}</section>
    <section><h2>走路</h2><div class="tallies"><${Big} icon="walk" name="走了" n=${num(walk.steps)} unit=" 步" note=${walk.steps > 0 && like.steps(walk.steps)} /><${Big} icon="date" name="最多的一天" n=${num(walk.best?.[1] || 0)} unit=" 步" note=${walk.best && walk.best[0].replaceAll('-', '/')} /></div></section>
    <section><h2>收集到現在</h2><div class="tallies three">${[['成就', all.feats, rw.feats.length, 'feat'], ['稱號', all.titles, rw.titles.length, 'title'], ['地標', all.marks, rw.feats.filter(f => f.mark).length], ['夥伴', all.pals], ['小隊', all.crew.length], ['打倒魔王', all.beat], ['開過寶箱', rw.f.opened], ['一起練', rw.f.pairs], ['連續幾週', all.streak]].map(([t, n, of]) => html`<${Big} icon="cup" name=${t} n=${num(n)} unit=${of ? ` / ${of}` : ''} />`)}</div></section>
    <section><h2>抽獎</h2><div class="tallies"><${Big} icon="ticket" name="一共抽了" n=${num(l.n)} unit=" 次" note=${l.rare ? `隱藏賞和特別獎 ${l.rare} 個，平均 ${num(l.n / l.rare)} 次一個` : '隱藏賞還沒出現'} /><div class="tally"><small><${Icon} n="cup" size=${16} />一共花了</small><p class="cost9"><${Coin} size=${18} /><b class="num">${num(l.coin)}</b></p><p class="cost9"><${Gem} size=${18} /><b class="num">${num(l.gem)}</b></p></div></div>
      <table class="spent9"><thead><tr><th></th><th>抽了</th><th>金幣</th><th>鑽石</th></tr></thead><tbody>${l.list.map(([t, n, c, g]) => html`<tr key=${t} class="num"><th scope="row">${t}</th><td>${num(n)}</td><td>${num(c)}</td><td>${num(g)}</td></tr>`)}<tr class="num"><th scope="row">商店買東西</th><td></td><td>${num(l.shop.coin)}</td><td>${num(l.shop.gem)}</td></tr>${l.swap > 0 && html`<tr class="num"><th scope="row">換成金幣</th><td></td><td></td><td>${num(l.swap)}</td></tr>`}</tbody></table><p class="soft">免費的籤、代幣、免費抽不算花費。都是遊戲裡的，沒有真的錢。</p></section>
    <section><h2>朋友看得到的數字</h2><${Told} sum=${mean} /><label class="row tick"><input type="checkbox" checked=${!st.mum} onChange=${e => { const v = !e.target.checked; up(s => { s.mum = v; }); }} />讓朋友看到這七個總數</label><p class="soft">朋友點你的名片就看得到。只有總數，看不到你哪一天吃了什麼、練了多重。遊戲時間十分鐘更新一次。</p></section>
    ${share && html`<${Share} d=${all} look=${look} say=${say} onClose=${() => setShare(false)} />`}`;
}
// 七個總數：自己的回顧頁和朋友的名片共用
export const Told = ({ sum }) => html`<ul class="told9">${sum.map((n, i) => { const [k, t] = TOLD[i]; return html`<li key=${k}><small>${t}</small><b class="num">${k === 'sec' ? hours(n).join('') : `${num(n)}${{ kcal: ' 大卡', protein: ' 公克', feats: ' 個', titles: ' 個', sets: ' 組', steps: ' 步' }[k]}`}</b></li>`; })}</ul>`;
