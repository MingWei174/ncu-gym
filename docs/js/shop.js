// 商店：果果和狗的衣服、毛色、姿勢，還有松鼠鎮的裝飾和大型建築
import { html } from '../vendor/preact-htm.js';
import { backdrop } from './backs.js';
import { isLand } from './decor.js';
import { Stage, still } from './doll.js';
import { GOODS } from './goods.js';
import { sky } from './grounds.js';
import { num } from './log.js';
import { Good, Quote } from './map.js';
import { fits, pickPose } from './poses.js';
import { EVENTS, onNow } from './prize.js';
import { buy, goodsOf, owns, WAGE, wear } from './rewards.js';
import { inSet, S as STK, sticker } from './stickers.js';
import { THEMES } from './themes.js';
import * as T from './town.js';
import { Art, Coin, Gem, Icon, Limit, vibrate } from './ui.js';
import { breed, dogName, ITEMS, kindOf, outfit, SLOTS } from './wear.js';

export const Money = ({ rw }) => html`<span class="money"><${Coin} />${num(rw.coin)}<${Gem} />${num(rw.gem)}</span>`;
export const RARE = ['', '一般', '稀有', '史詩', '傳說'];
const Price = ({ i }) => (i.feat ? html`<span class="lim feat">成就</span>` : i.limit ? html`<${Limit} id=${i.limit} />` : i.gem ? html`<${Gem} size=${16} />${i.gem}` : html`<${Coin} size=${16} />${num(i.coin)}`);
// 更衣室：一排置物櫃和一個圓台
function lockers(x, w, h) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#C9B1DE'); g.addColorStop(1, '#EADDF4'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const n = 9, a = w / n; for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#8E54AC' : '#9C66B8'; x.beginPath(); x.roundRect(i * a + 2, 26, a - 4, h * .62, 5); x.fill(); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(i * a + 6, 31, 3, h * .62 - 10); x.fillStyle = '#5A2875'; for (let k = 0; k < 4; k++) x.fillRect(i * a + a * .3, 42 + k * 6, a * .4, 2.4); x.fillStyle = '#F2B632'; x.beginPath(); x.arc(i * a + a - 11, 26 + h * .34, 2.6, 0, 7); x.fill(); }
  x.fillStyle = '#6FA5CF'; x.fillRect(0, h * .76, w, h * .24); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, h * .76, w, 3);
  x.fillStyle = '#5A2875'; x.beginPath(); x.ellipse(w / 2, h - 17, w * .27, 19, 0, 0, 7); x.fill(); x.fillStyle = '#F6A034'; x.beginPath(); x.ellipse(w / 2, h - 21, w * .27, 19, 0, 0, 7); x.fill(); x.fillStyle = '#FFE9C7'; x.beginPath(); x.ellipse(w / 2, h - 22, w * .245, 16.5, 0, 0, 7); x.fill();
}
const TOWN = { deco: '裝飾', land: '大型建築', theme: '主題' };
// 主題的小樣：三塊地、路、幾棵樹，加上那個主題的天氣
const TREES = [[.4, .5, 0], [1.5, .4, 2], [3.2, .6, 3], [4.1, 1.2, 1], [.5, 1.6, 5], [1.4, 3.1, 0], [.5, 4, 2], [1.7, 4.2, 4], [-.9, 1.2, 3], [4.9, -.5, 0]];
function Mini({ id, size, live }) {
  return html`<${Art} w=${240} h=${168} live=${live} every=${live ? 40 : 120} deps=${[id]} draw=${(x, w, h, t) => T.dressed(id, () => {
    const tn = THEMES[id].night ? 'night' : 'day', z = .72, at = (a, b) => [w / 2 + (a - b) * T.A * z, 18 + (a + b) * T.A / 2 * z], put = (k, a, b, ox, oy, f, p) => T.put(x, T.sprite(k, a, b, ox, oy, 2, tn, f), ...p, z), blocks = [[-1, 0], [0, -1], [0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => at(i * T.PITCH, j * T.PITCH));
    x.fillStyle = T.meadow(tn); x.fillRect(0, 0, w, h); for (const q of ['kerb', 'track', 'dash']) for (const p of blocks) put(q, 340, 172, 170, 34, T.road[q], p); for (const [i, p] of blocks.entries()) put(`lawn-lots-${i % 3}`, 206, 108, 103, 5, () => T.lawn('lots', i % 3), p);
    for (const [a, b, v] of [...TREES].sort((p, q) => p[0] + p[1] - q[0] - q[1])) put(`tree-${v}`, 74, 88, 30, 76, () => T.tree(v), at(a, b)); sky(x, w, h, t, 0, 0, THEMES[id]);
  })} />`;
}
const first = who => (who === 'town' ? 'land' : 'hat');
// fit：{ who: 誰, slot: 哪個部位, on: 正在試穿哪一件 }，上面的台子和下面的清單一起用
export function ShopCap({ st, g, rw, fit, setFit }) {
  const town = fit.who === 'town', w = { ...st.wear[fit.who] }, dog = fit.slot === 'dog'; if (fit.on && !town) { w[ITEMS[fit.on.split('.')[0]].slot] = fit.on; if (dog) { delete w.neck; delete w.pose; } }
  const show = fit.on || Object.values(GOODS).find(i => i.slot === fit.slot && !i.limit)?.id;
  return html`${town ? fit.slot === 'theme' ? html`<div class="plot full" key=${show}><${Mini} id=${show} live /></div>` : html`<div class="plot" key=${show}><${Good} id=${show} size=${isLand(show) ? 230 : 190} live /></div>` : html`<${Stage} dolls=${[{ who: fit.who, g, wear: w }]} h=${280} back=${(fit.slot === 'bg' && backdrop(w.bg)) || lockers} label=${`${fit.who === 'me' ? st.name || '果果' : dogName(w)}的穿搭`} />`}<${Money} rw=${rw} />
    <div class="who">${[['me', st.name || '果果'], ['pet', dogName(st.wear.pet)], ['town', '松鼠鎮']].map(([k, t]) => html`<button aria-pressed=${fit.who === k} onClick=${e => { e.stopPropagation(); setFit({ who: k, slot: k !== 'town' && SLOTS[fit.slot] && !(k === 'me' && dog) && !(k === 'pet' && ['coat', 'bg'].includes(fit.slot)) && fit.who !== 'town' ? fit.slot : first(k), on: '' }); }}>${t}</button>`)}</div>`;
}
// 每張縮圖一個不同的姿勢（換姿勢那一頁，本來就是看那個姿勢）
function Thumb({ who, g, base, slot, v, i }) {
  const face = slot === 'hat' || slot === 'face', wear = { ...base, [slot]: v }, d = { who, g, wear, ...(slot !== 'pose' && slot !== 'dog' && { pose: pickPose(kindOf(who, wear), slot, i) }) }, tall = ITEMS[v.split('.')[0]].tall ? 2 : 1;
  if (slot === 'bg') return html`<${Art} w=${130} h=${84} every=${90} deps=${[v]} draw=${(x, w, h, t) => { backdrop(v)(x, w, h, t + i); T.put(x, still({ who, g, wear: base }, { h: 78, turn: -12 }), w / 2 - 2, h - 5); }} />`;
  if (slot === 'stick') return html`<${Art} w=${STK} h=${STK} every=${1e9} deps=${[v, who]} draw=${x => T.put(x, sticker(inSet(v.split('.')[0])[0].id, { who, g, wear: base }, 2), 0, 0)} />`;
  return html`<${Art} w=${100} h=${face ? 100 : 104} every=${1e9} deps=${[JSON.stringify(d)]} draw=${(x, w, h) => (face ? T.put(x, still(d, { h: 104, face: tall, turn: -14 }), w / 2, h / 2) : T.put(x, still(d, { h: 124, turn: slot === 'back' ? (who === 'me' ? 40 : -40) : -12, t: slot === 'pose' ? 1.1 : null }), w / 2 - (who === 'me' ? 4 : 0), h - 5))} />`;
}
const how = i => { if (i.limit === 'world') return '世界魔王的寶箱會掉。大家一起打贏，有出手的人都有一個。'; const e = EVENTS[i.limit]; if (!e) return '之後的活動抽得到。'; const now = onNow()?.id === i.limit; return `${e.name}的限定獎。${now ? '現在就抽得到。' : '現在沒有活動，之後可能復刻，也可能不會。'}`; };
export function Shop({ st, up, say, g, rw, fit, setFit, go }) {
  const { who, slot, on } = fit, town = who === 'town', kind = !town && kindOf(who, st.wear[who]), list = Object.values(town ? GOODS : ITEMS).filter(i => i.slot === slot && (slot !== 'pose' || fits(i.id.slice(1), kind))), worn = town ? '' : outfit(who, st.wear[who])[slot] || '', now = on || worn, [id, tone = '0'] = now.split('.'), i = goodsOf(id), mine = i && owns(st, id);
  const dog = slot === 'dog', theme = slot === 'theme', stick = slot === 'stick', keep = ['dog', 'pose', 'coat', 'stick'].includes(slot), feat = i?.feat && rw.feats.find(f => f.id === i.feat[0]), set = v => { up(s => { s.theme = v; }); vibrate(15); say(v ? '回到地圖看看' : '換回原本的樣子了'); }, secret = dog && i && !mine && rw.feats.find(f => f.id === id);
  const look = v => setFit({ ...fit, on: v }), put = () => { up(s => wear(s, who, now)); look(''); vibrate(15); }, verb = dog ? '換牠陪你' : slot === 'bg' ? '用這個背景' : slot === 'pose' ? '用這個姿勢' : slot === 'coat' ? '換這個毛色' : '穿上';
  const pay = () => {
    const why = buy(structuredClone(st), id); if (why) return say(`${why}。${i.gem ? '達成成就、打贏魔王會拿到鑽石' : '練一次、吃夠蛋白質、完成任務都有金幣'}`);
    if ((i.gem || i.coin >= 2000) && !confirm(`用 ${i.gem ? `${i.gem} 顆鑽石` : `${num(i.coin)} 金幣`}${dog ? `請${i.name}來` : `買「${i.name}」`}？`)) return;
    up(s => { buy(s, id); if (theme) s.theme = id; if (!town && !stick && outfit(who, s.wear[who])[slot] !== now) wear(s, who, now); }); vibrate([20, 40, 60]); if (!town) look('');
    say(theme ? `換成「${i.name}」了，回到地圖看看` : stick ? `買到「${i.name}」了，聊天的時候用得到` : town ? `${i.name}蓋好了，回到地圖就看得到` : dog ? `${i.name}來陪你了` : slot === 'pose' ? `學會「${i.name}」了` : `買到${i.name}了，每個顏色都能換`);
  };
  const state = mine ? (theme ? (st.theme === id ? '現在的主題' : '已經有了，隨時可以換') : stick ? '聊天和參觀小鎮的時候用得到' : town ? '蓋在你的鎮上' : slot === 'bg' && worn === now ? '現在的背景' : worn === now ? (dog ? '現在陪你的是牠' : slot === 'pose' ? '現在用的姿勢' : '穿著') : dog ? '隨時可以換牠來' : '已經有了') : html`<span class="row" style="gap:5px"><${Price} i=${i} /></span>`;
  return html`<section class="buy">${i ? html`<div class="row between"><div><b>${i.name}</b><p class="soft">${state}</p></div>${mine ? (theme ? html`<button class=${`btn ${st.theme === id ? 'alt' : ''}`} onClick=${() => set(st.theme === id ? '' : id)}>${st.theme === id ? '換回原本' : '換上'}</button>` : stick ? '' : town ? html`<button class="btn alt" onClick=${() => go('')}>去看看</button>` : !(worn === now && (keep || now === 'shorts.0')) && html`<button class=${`btn ${worn === now ? 'alt' : ''}`} onClick=${put}>${worn === now ? (slot === 'bg' ? '不要背景' : '脫下來') : verb}</button>`) : feat ? html`<button class="btn go" onClick=${() => go('feats')}>看成就</button>` : i.limit ? html`<button class="btn go" onClick=${() => go(i.limit === 'world' ? 'boss' : 'event')}>${i.limit === 'world' ? '去打世界魔王' : '去松果賞'}</button>` : html`<button class="btn go" onClick=${pay}>${dog ? '請牠來' : slot === 'pose' ? '學起來' : '買下來'}</button>`}</div>
      ${i.rare && html`<p><span class=${`rare r${i.rare}`}>${RARE[i.rare]}</span></p>`}${feat && !mine && html`<p class="soft">達成「${feat.name}」第 ${i.feat[1]} 級就會拿到：${feat.how}，現在 ${Math.floor(feat.n).toLocaleString()} / ${feat.goals[i.feat[1] - 1].toLocaleString()} ${feat.unit}。</p>`}${stick && html`<div class="stks four">${inSet(id).map(s => html`<${Art} key=${s.id} w=${STK} h=${STK} every=${1e9} deps=${[s.id]} label=${s.say} draw=${x => T.put(x, sticker(s.id, { who, g, wear: st.wear[who] }, 2), 0, 0)} />`)}</div>`}${town && html`<p>${i.note}</p>${i.says && html`<${Quote}>${i.says}<//>`}`}${i.limit && !mine && html`<p class="soft">${how(i)}</p>`}${secret && html`<p class="soft">不花鑽石也可以：牠藏在一個隱藏成就裡。提示：${secret.hint}。</p>`}
      ${!town && i.colors.length > 1 && html`<div class="dots" role="group" aria-label="顏色">${i.colors.map((c, k) => html`<button aria-label=${`顏色 ${k + 1}`} aria-pressed=${+tone === k} style=${`background:linear-gradient(135deg,${c[0]} 55%,${c[1] || c[0]} 55%)`} onClick=${() => look(`${id}.${k}`)}></button>`)}</div>`}` : html`<p class="soft">${town ? theme ? '點一個看看，買了整個小鎮會一起換，朋友來參觀也看得到。' : '點一座看看，買了就會蓋在地圖上。長按可以拖到別的地方。' : slot === 'bg' ? '站在你後面、會動的背景，朋友點開你就看得到。越難拿到的越誇張。' : stick ? '一套四張，用你現在的穿搭畫出來。跟好友聊天、去朋友的小鎮留言都能用。' : '點一件試穿看看，買了才會扣錢。松鼠和狗共用，買一次都能穿，每個顏色都能換。'}</p>`}</section>
    <section><div class="chips">${Object.entries(town ? TOWN : SLOTS).filter(([k]) => town || (k === 'dog' ? who === 'pet' : k === 'coat' || k === 'bg' ? who === 'me' : true)).map(([k, t]) => html`<button class="chip" aria-pressed=${k === slot} onClick=${() => setFit({ who, slot: k, on: '' })}>${t}</button>`)}</div>
      ${slot === 'pose' && html`<p class="soft">${who === 'me' ? '果果會用這個姿勢站在地圖上、名片裡和朋友面前。' : `有些姿勢只有${dogName(st.wear.pet)}會。換一隻狗，會看到牠自己的。`}</p>`}
      <div class=${`rack ${theme || slot === 'bg' ? 'pics2' : town ? 'wide' : ''}`}>${list.map((x, n) => { const v = id === x.id && !town ? now : town ? x.id : `${x.id}.0`, has = owns(st, x.id), is = has && !town && worn.startsWith(x.id + '.'); return html`<button key=${x.id + who} class=${id === x.id ? 'on' : ''} onClick=${() => look(id === x.id && on ? '' : v)}>${theme ? html`<${Mini} id=${x.id} />` : town ? html`<${Good} id=${x.id} size=${isLand(x.id) ? 138 : 112} />` : html`<${Thumb} who=${who} g=${g} base=${who === 'pet' ? { dog: `${breed(st.wear.pet)}.0` } : { coat: st.wear.me.coat }} slot=${slot} v=${v} i=${n} />`}<b>${x.name}</b><small>${has ? (is || (theme && st.theme === x.id) ? (dog ? '陪著你' : slot === 'pose' || slot === 'bg' || theme ? '用這個' : '穿著') : html`<${Icon} n="ok" size=${13} />有了`) : html`<${Price} i=${x} />`}</small></button>`; })}</div></section>
    <section><h2>金幣和鑽石怎麼來</h2><p>金幣：練一天 ${WAGE.day}，每組再加 ${WAGE.set}（一天最多算 ${WAGE.cap} 組）；蛋白質吃夠一天 ${WAGE.protein}；每走 1,000 步 ${WAGE.steps}；寫一天日記 ${WAGE.diary}；完成一個週任務 ${WAGE.quest}；魔王每打掉一段血 ${WAGE.phase}，打贏再 ${WAGE.boss}；隊伍打贏魔王 ${WAGE.team}。</p><p>鑽石：<button class="link" onClick=${() => go('feats')}>成就和稱號</button>、每贏一次魔王 1 顆、隊伍贏一次 2 顆，還有<button class="link" onClick=${() => go('event')}>松果賞</button>。</p><p class="soft">都是從你的紀錄算出來的，不能用錢買。刪掉紀錄會一起扣回去。</p></section>`;
}
