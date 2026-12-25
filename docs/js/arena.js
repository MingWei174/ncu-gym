// 魔王：對戰畫面、這週打了多少、怎麼打更痛、隊伍魔王、戰利品
import { html } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { crewStill } from './crew.js';
import { FOE, FOES, GIANTS, HALL, MUSCLES } from './data.js';
import { still } from './doll.js';
import { drawFoe, foeStill } from './foes.js';
import { glow, rays, rnd, starry } from './fx.js';
import { num } from './log.js';
import { BONUS, WAGE } from './rewards.js';
import * as T from './town.js';
import { Art, Coin, Gem, Icon } from './ui.js';

export const won = st => new Set(Object.keys(st.wins).map(w => C.teamBoss({}, w).id));   // 跟隊友打贏過的大魔王
const hop = x => (x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI));
// 一回合 3 秒：小隊和果果輪流出手，東西飛過去打中，魔王再撲過來一次
export function drawBattle(x, w, h, t, { b, me, pet, crew = [], big }) {
  const p = t / 3 % 1, dead = !b.left, X = w * .68, Y = h - 26, H = h * (big ? 1.06 : .96), g = x.createLinearGradient(0, 0, 0, h), night = ['owl', 'hole'].includes(b.id); g.addColorStop(0, b.bg[0]); g.addColorStop(1, b.bg[1]); x.fillStyle = g; x.fillRect(0, 0, w, h);
  rays(x, X, Y - H * .36, w * .8, 16, t * .06, '#FFFFFF', night ? .12 : .3); for (let i = 0; i < 16; i++) { const k = (t * (.03 + rnd(i) * .03) + rnd(i + 5)) % 1; starry(x, rnd(i + 9) * w, h * (1 - k), 2 + rnd(i) * 3.4, '#FFFFFF', .5 * hop(k)); }
  x.fillStyle = 'rgba(30,18,60,.2)'; x.beginPath(); x.ellipse(w / 2, h + 34, w * .72, 82, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.ellipse(w / 2, h + 40, w * .69, 80, 0, 0, 7); x.fill();
  const shot = [[.06, .22, 108, 74], [.3, .46, 60, 60], [.42, .58, 160, 34]], hurt = !dead && shot.some(([, e]) => p > e && p < e + .07), lunge = dead ? 0 : (p - .68) / .24, shake = hurt ? Math.sin(t * 70) * 5 : 0;
  x.fillStyle = 'rgba(30,18,60,.26)'; x.beginPath(); x.ellipse(X, Y, H * .3, H * .075, 0, 0, 7); x.fill(); drawFoe(x, b.id, X + shake - hop(lunge) * 34, Y, H, { t, hurt, dead, hit: lunge, turn: -18 });
  const back = !dead ? hop((p - .78) / .18) * 14 : 0, act = (a, e, d) => (dead ? Math.abs(Math.sin(t * 5 + d)) * 9 : hop((p - a + .06) / (e - a + .04)) * 12), shade = (a, e, r) => { x.fillStyle = 'rgba(30,18,60,.24)'; x.beginPath(); x.ellipse(a, e, r, r * .26, 0, 0, 7); x.fill(); };
  if (pet) { shade(52 - back, h - 40, 24); T.put(x, still({ ...pet, pose: dead ? 'yay' : 'dash' }, { h: 118, t, turn: 34 }), 52 - back, h - 40 - act(.3, .46, 1)); }
  shade(112 - back, h - 22, 32); T.put(x, still({ ...me, pose: dead ? 'cheer' : 'box' }, { h: 158, t, turn: 34 }), 112 - back, h - 22 - act(.06, .22, 0));
  crew.slice(0, 6).forEach((id, i) => { const a = 156 + (i % 3) * 25 - back * .7, e = h - 8 - Math.floor(i / 3) * 17; shade(a, e, 11); T.put(x, crewStill(id, { h: 52, res: 3, t: t + i * .3, act: 'hit', turn: 40 }), a, e - act(.42, .58, i)); });
  if (!dead) shot.forEach(([a, e, sx, sy], i) => { if (i === 2 && !crew.length) return; const k = (p - a) / (e - a); if (k > 0 && k < 1) { const u = sx + (X - 30 - sx) * k, v = h - sy - (H * .3) * k - Math.sin(k * Math.PI) * 34; x.save(); x.translate(u, v); x.rotate(t * 14); if (i === 2) { x.fillStyle = '#F6A034'; x.beginPath(); x.ellipse(0, 2, 5, 6, 0, 0, 7); x.fill(); x.fillStyle = '#8A5428'; x.beginPath(); x.ellipse(0, -3, 6, 3.4, 0, 0, 7); x.fill(); } else { x.fillStyle = '#C9CEDC'; x.fillRect(-10, -2, 20, 4); x.fillStyle = i ? '#F6A034' : '#3C3654'; for (const q of [-13, 8]) { x.beginPath(); x.roundRect(q, -7, 5, 14, 2); x.fill(); } } x.restore(); }
    const q = (p - e) / .1; if (q > 0 && q < 1) { const u = X - 32 + i * 16, v = h - sy - H * .3 + i * 12; glow(x, u, v, 52 * (1 - q * .4), '#FFE9A8', 1 - q); for (let j = 0; j < 7; j++) starry(x, u + Math.cos(j * .9 + i) * 44 * q, v + Math.sin(j * .9 + i) * 40 * q, 9 * (1 - q), j % 2 ? '#FFFFFF' : '#FFC23C'); } });
}
// 血條分三段，每打掉一段掉一次金幣
export const Hp = ({ b, unit = '' }) => html`<div class="hpbar" role="img" aria-label=${`剩 ${num(b.left)} / ${num(b.hp)}${unit}`}><i style=${`width:${b.left / b.hp * 100}%`}></i>${[1, 2].map(k => html`<b class=${b.stage >= 3 - k ? 'got' : ''} style=${`left:${k / 3 * 100}%`}></b>`)}</div>`;
// 小張的，放在「今天」、訓練中和好友頁。hit：剛剛打了多少 { n, t }
export function Fight({ b, hit, note, unit = '', go }) {
  const dead = !b.left, body = html`<${Art} w=${110} h=${100} deps=${[b.id, dead, hit?.t]} label=${b.name} draw=${(x, w, h, t) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, b.bg[0]); g.addColorStop(1, b.bg[1]); x.fillStyle = g; x.beginPath(); x.roundRect(0, 0, w, h, 16); x.fill(); x.fillStyle = 'rgba(30,18,60,.22)'; x.beginPath(); x.ellipse(w / 2, h - 13, 32, 7, 0, 0, 7); x.fill(); T.put(x, foeStill(b.id, { h: 108, res: 2, t: dead ? null : t, dead, turn: -14 }), w / 2, h - 13); }} />
    <div><div class="row between wrap" style="gap:0 10px"><span class="px" style="font-size:20px">${dead ? `打贏${b.name}了` : b.name}</span><span class="num soft">${num(b.left)} / ${num(b.hp)}${unit}</span></div><${Hp} b=${b} unit=${unit} />
      <small>${note || (dead ? `${b.loot}拿到了。` : `「${b.say}」弱點是${MUSCLES[b.weak]}，練${MUSCLES[b.weak]}的傷害多五成。`)}</small></div>${hit && html`<span class="pop">-${num(hit.n)}</span>`}`;
  return go ? html`<button class="fight" key=${b.id} onClick=${go}>${body}</button>` : html`<div class=${`fight ${hit ? 'hit' : ''}`} key=${hit?.t}>${body}</div>`;
}
export const BossCap = ({ st, look, rw }) => { const b = C.boss(st, C.monday(Date.now())); return html`<${Art} w=${460} h=${250} live every=${40} deps=${[b.id, b.left, JSON.stringify(st.wear), rw.crew.crew.length]} label=${`${look.me.name}和小隊在打${b.name}`} draw=${(x, w, h, t) => drawBattle(x, w, h, t, { b, ...look, crew: rw.crew.crew.map(c => c.id).slice(-6) })} />`; };
const SRC = { lift: ['train', '舉起來的重量', '重量 × 次數'], weak: ['boss', '打中弱點', '弱點部位的傷害多五成'], food: ['food', '蛋白質吃夠', '每天加 3% 血量的傷害'], walk: ['walk', '走路', '每 5,000 步加 1%'], crew: ['friends', '松鼠小隊', '每隻加 0.3%，你有來才會出手'] };
export function Arena({ st, rw, look, go, soc }) {
  const wk = C.monday(Date.now()), b = C.boss(st, wk), all = rw.f.foes, days = Math.ceil((C.monday(wk + 7.5 * C.DAY) - Date.now()) / C.DAY), key = C.ymd(wk), team = soc.team, big = team?.uids.length > 1 && C.teamBoss(team.who, key), next = FOES[(FOES.findIndex(f => f.id === b.id) + 1) % FOES.length], beat = won(st);
  return html`<section><div class="row between"><h2>${b.name}</h2><span class="tag" style=${`--c:${HALL[b.weak][1]}`}>弱點：${MUSCLES[b.weak]}</span></div><p>${b.note}</p><blockquote class="quote foe"><b>${b.name}</b>${b.left ? b.say : '……下週換別人來。'}</blockquote>
      <${Hp} b=${b} /><p class="num">${b.left ? html`打了 <b>${num(b.hit)}</b>，還剩 <b>${num(b.left)}</b>。還有 ${days} 天。` : html`一共打了 <b>${num(b.hit)}</b>，打贏了。拿到${b.loot}。`}</p>
      <div class="drops">${[1, 2, 3].map(k => html`<span class=${b.stage >= k ? 'got' : ''}><small>${k < 3 ? `第 ${k} 段` : '打倒'}</small><b><${Coin} size=${17} />${k < 3 ? WAGE.phase : WAGE.boss}${k === 3 ? html`<${Gem} size=${17} />${BONUS.boss}` : ''}</b></span>`)}</div>
      <button class="btn big" onClick=${() => go('train')}>去練，練${MUSCLES[b.weak]}更痛</button></section>
    <section><h2>這週的傷害</h2>${Object.entries(SRC).map(([k, [icon, name, how]]) => html`<div class="src" key=${k}><${Icon} n=${icon} size=${22} /><p><b>${name}</b><small>${how}</small></p><b class="num">${num(b.by[k])}</b></div>`)}<p class="soft">${b.first ? '第一週的血量固定 3,000。之後會照你最近四週的平均算。' : `血量是你最近幾週平均訓練量的 ${wk < +new Date(2026, 11, 28) ? '1.05' : '1.15'} 倍${st.easy[wk] ? '，考試週減半' : ''}。`}不用一次打完，練到平常的量，加上吃和走路就會贏。</p></section>
    <section><h2>隊伍魔王</h2>${big ? html`<${Fight} b=${big} unit=" 擊" note=${`「${big.say}」一人來一天打一下，每人每週最多三下${big.all ? '；全員到齊，多打一下' : '，全員都來過再多一下'}。`} />` : html`<div class="row"><${Foe} id=${C.teamBoss({}, key).id} size=${92} /><p>兩個人以上組隊，才打得到${C.teamBoss({}, key).name}。比有沒有來，不比舉多重。</p></div>`}<button class="btn alt" onClick=${() => go('friends')}>${team ? '看隊伍' : '去組隊'}</button></section>
    <section><h2>戰利品 <small class="num">${all.size + beat.size}/${FOES.length + GIANTS.length}</small></h2><div class="sights">${[...FOES, ...GIANTS].map(f => { const got = all.has(f.id) || beat.has(f.id); return html`<button key=${f.id} onClick=${() => go('dex', 'foe')}><${Foe} id=${f.id} size=${92} dim=${!got} /><b>${got ? f.name : '？'}</b><small>${got ? f.loot : f.weak ? '還沒打贏' : '隊伍魔王'}</small></button>`; })}</div><p class="soft">每週一換一隻，下週是${next.name}。</p></section>`;
}
// 單獨一隻，圖鑑用
export const Foe = ({ id, size = 100, dim, live }) => html`<span class=${`good ${dim ? 'shade' : ''}`} style=${`width:${size}px`}><${Art} w=${116} h=${112} live=${live} every=${live ? 40 : 1e9} deps=${[id]} label=${dim ? '' : FOE[id].name} draw=${(x, w, h, t) => (live ? drawFoe(x, id, w / 2, h - 8, 112, { t, turn: -14 }) : T.put(x, foeStill(id, { h: 112, turn: -14 }), w / 2, h - 8))} /></span>`;
