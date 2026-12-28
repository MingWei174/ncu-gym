// 每日登入：每天第一次打開跳出來，成就頁也看得到。給什麼、連續幾天都在 login.js 算；打開那一刻就記下了，不按收下也不會少
import { html, useEffect, useRef } from '../vendor/preact-htm.js';
import { drawDoll } from './doll.js';
import { Prize, prizeName } from './event.js';
import { glow, hump, rays, rgba, rnd, starry } from './fx.js';
import { logins, more, PATH, prizeOn } from './login.js';
import { sfx } from './sound.js';
import { Art, Coin, Gem, Icon, Sheet, vibrate } from './ui.js';

// 上面那張圖：天色跟著現在幾點，代表你的角色在鎮口跟你打招呼。剛領的時候金幣從郵筒噴出來
const SKY = [[5, '#1B2458', '#4A4A8E', '#C98AA8'], [8, '#7FB4EE', '#FFD0A8', '#FFF0CE'], [16, '#5CB0F0', '#A9DEFA', '#EAF8E0'], [19, '#6A5AB8', '#F28A6A', '#FFD98A'], [25, '#0E1438', '#26306E', '#5A4A8E']];
function scene(x, w, h, t, look, hot) {
  const H = new Date().getHours(), [, ...c] = SKY.find(s => H < s[0]), nite = H < 5 || H >= 19, q = x.createLinearGradient(0, 0, 0, h); c.forEach((k, i) => q.addColorStop(i / 2, k)); x.fillStyle = q; x.fillRect(0, 0, w, h);
  const X = w * .7, Y = h * .4; rays(x, X, Y, 220, 16, t * .12, nite ? '#C9D4FF' : '#FFF3B8', nite ? .3 : .6); glow(x, X, Y, 90, nite ? '#E6EBFF' : '#FFE27A', .8); x.fillStyle = nite ? '#FFF8E0' : '#FFD23C'; x.beginPath(); x.arc(X, Y, 27, 0, 7); x.fill(); if (nite) { x.fillStyle = c[0]; x.beginPath(); x.arc(X + 11, Y - 7, 22, 0, 7); x.fill(); for (let i = 0; i < 26; i++) starry(x, rnd(i) * w, rnd(i + 9) * h * .6, 1.6 + 2 * hump(t * .4 + rnd(i)), '#FFFFFF', .8); }
  for (let i = 0; i < 3; i++) { const a = (rnd(i) * w + t * (5 + i * 2)) % (w + 120) - 60; x.fillStyle = `rgba(255,255,255,${nite ? .18 : .8})`; for (const [d, r] of [[-20, 10], [0, 15], [19, 11]]) { x.beginPath(); x.ellipse(a + d, 30 + i * 26, r * 1.5, r * .75, 0, 0, 7); x.fill(); } }
  for (const [y, k, a] of [[h * .74, nite ? '#2E3A6E' : '#8CC98A', 30], [h * .86, nite ? '#1E2850' : '#6DB56E', 16]]) { x.fillStyle = k; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 20; i++) x.lineTo(i / 20 * w, y + Math.sin(i * .5 + a) * a * .4); x.lineTo(w, h); x.fill(); }
  const mx = w * .83, my = h - 16, rr = (a, b, u, v, r, k) => { x.fillStyle = k; x.beginPath(); x.roundRect(a, b, u, v, r); x.fill(); }; x.fillStyle = 'rgba(30,20,60,.22)'; x.beginPath(); x.ellipse(mx, my, 30, 7, 0, 0, 7); x.fill(); rr(mx - 19, my - 62, 38, 62, 5, '#D8392E'); rr(mx - 19, my - 62, 10, 62, 5, '#B82A22'); rr(mx - 24, my - 70, 48, 11, 5, '#E9574A'); rr(mx - 11, my - 50, 25, 5, 2, '#5A140F'); rr(mx - 11, my - 38, 25, 18, 3, '#FFF6E2');
  drawDoll(x, { ...look, bg: '', title: '', pose: undefined }, w * .24, h - 14, h * 1.02, { t, turn: 12 });
  if (hot > 0 && hot < 2.6) for (let i = 0; i < 26; i++) { const s = hot - rnd(i) * .7; if (s < 0) continue; const u = mx + (rnd(i + 3) - .75) * 260 * s, v = my - 66 - (190 + rnd(i + 5) * 150) * s + 210 * s * s, a = Math.max(0, 1 - s / 1.7); if (!a) continue; x.save(); x.globalAlpha = a; x.translate(u, v); x.scale(Math.abs(Math.cos(s * 9 + i)) * .85 + .15, 1); x.fillStyle = '#C97A1E'; x.beginPath(); x.arc(0, 0, 9, 0, 7); x.fill(); x.fillStyle = '#FFC94A'; x.beginPath(); x.arc(0, 0, 7.4, 0, 7); x.fill(); x.restore(); }
}
const Pay = ({ p, size = 15 }) => html`<${Coin} size=${size} />${p.coin}${p.gem > 0 && html`<${Gem} size=${size} />${p.gem}`}`;
export function Daily({ st, g, look, fresh, onClose }) {
  const l = logins(st), n = l.run || 1, from = n - (n - 1) % 7, got = fresh && PATH.find(([d]) => d === l.total), t0 = useRef(0), road = useRef(), left = l.next && l.next[0] - l.total, p = prizeOn(n, l.fit), top = more(n);
  useEffect(() => { road.current?.querySelector('.now')?.scrollIntoView({ inline: 'center', block: 'nearest' }); road.current.closest('dialog').firstElementChild.scrollTop = 0; if (fresh) { sfx(got ? 'get2' : 'get1'); vibrate(got ? [30, 50, 90] : 25); } }, []);
  return html`<${Sheet} title="每日登入" cls="daily" onClose=${onClose}>
    <div class="dawn"><${Art} w=${460} h=${190} live every=${33} deps=${[]} label="你的角色在鎮口跟你打招呼" draw=${(x, w, h, t) => { t0.current ||= t; scene(x, w, h, t, look, fresh ? t - t0.current - .35 : 0); }} /><p><small>連續</small><b class="num">${n}</b><small>天</small></p></div>
    ${fresh && html`<p class="todays"><b>今天領到 <${Pay} p=${p} size=${20} /></b>${got && html`<span>累積第 ${got[0]} 天，另外送你<b>${prizeName(got[1])}</b></span>`}</p>`}
    <ol class="seven">${Array.from({ length: 7 }, (_, i) => { const d = from + i, x = l.paid[d] || prizeOn(d, l.fit); return html`<li key=${d} class=${`${d <= n ? 'got' : ''} ${d === n ? 'now' : ''} ${i > 5 ? 'big' : ''}`} aria-label=${`連續第 ${d} 天，${x.coin} 金幣和 ${x.gem} 顆鑽石${d <= n ? '，已經領了' : ''}`}><small class="num">${d}</small><b class="num"><${Coin} size=${18} />${x.coin}</b><b class="num"><${Gem} size=${18} />${x.gem}</b>${d <= n && html`<i>✓</i>`}</li>`; })}</ol>
    <p class="soft">每多連續一週，金幣和鑽石都多兩成，最多兩倍。最近七天有練過才會加倍${top > 1 ? (l.fit ? `，現在 ${top} 倍` : `，今天練一次就回到 ${top} 倍，今天的也會補給你`) : ''}。連續 7 天送一張補簽卡，漏一天會自動用掉；你有 ${l.card} 張。</p>
    <h3>累積 ${l.total} 天</h3><p class="soft">${left ? html`再 ${left} 天拿到<b>${prizeName(l.next[1])}</b>，斷掉也不會歸零。` : '一整年都走完了，謝謝你一直都在。'}</p>
    <ol class="trail" ref=${road}>${PATH.map(([d, id]) => html`<li key=${d} class=${l.total >= d ? 'got' : l.next?.[0] === d ? 'now' : ''}><span><${Prize} id=${id} g=${g} size=${62} /></span><b class="num">${d} 天</b><small>${prizeName(id)}</small></li>`)}</ol>
    <button class="btn big" autofocus onClick=${e => e.currentTarget.closest('dialog').close()}>${fresh ? '收下' : '知道了'}</button></${Sheet}>`;
}
// 成就頁最上面那一條
export function DailyCard({ st, open }) {
  const l = logins(st), n = l.run || 1, from = n - (n - 1) % 7;
  return html`<div class="dailyc"><div class="row between"><h2>每日登入</h2><span class="num soft">累積 ${l.total} 天</span></div><p>連續 <b class="num">${l.run}</b> 天，最長 ${l.best} 天。${l.next ? html`再 ${l.next[0] - l.total} 天拿到${prizeName(l.next[1])}。` : ''}</p><div class="dots7">${Array.from({ length: 7 }, (_, i) => html`<i class=${from + i <= l.run ? 'on' : ''}>${from + i}</i>`)}</div><button class="btn alt" onClick=${open}>看獎勵</button></div>`;
}
