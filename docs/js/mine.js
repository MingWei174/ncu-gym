// 專屬規劃那一頁。怎麼算的在 blueprint.js
import { html, useMemo, useState } from '../vendor/preact-htm.js';
import { blueprint, brief, FAT } from './blueprint.js';
import { RECAPTCHA } from './config.js';
import * as C from './core.js';
import { EX, MUSCLES } from './data.js';
import { num } from './log.js';
import * as S from './social.js';
import { SetBars, vibrate } from './ui.js';
import { dogName } from './wear.js';

const RIR = b => (b.rookie ? '留 2 下' : '留 1 到 2 下');
export function Mine({ st, up, say, soc, go }) {
  const b = useMemo(() => blueprint(st), [st]), { body, goal, eat } = b, [note, setNote] = useState(''), [busy, setBusy] = useState(false), more = id => html`<button class="link" onClick=${() => go('learn', `tip-${id}`)}>為什麼</button>`, same = st.goal === goal.goal && st.focus === b.focus;
  const use = () => { up(s => { s.goal = goal.goal; s.focus = b.focus; }); vibrate(20); say('套用了，之後的課表和熱量都照這份'); };
  const ask = async () => { if (st.chat !== 2) { say('先在這一頁打開 AI，再回來按一次'); return go('coach'); } setBusy(true); try { setNote(await S.chat('看完我的規劃，告訴我最值得先做的一件事、最容易失敗的地方，還有遇到那個地方要怎麼辦。講具體一點。', [], `${brief(st, b)}\n\n${C.aiFacts(st, null, false)}`, '', dogName(st.wear.pet))); } catch (e) { say(e.say || '現在連不上 AI，等一下再試'); } finally { setBusy(false); } };
  return html`<section class="lead"><h2>${st.name || '你'}的 12 週</h2><p class="big2">${goal.both ? '一邊長肌肉，一邊掉脂肪' : { muscle: '這一輪先增肌', cut: '這一輪先減脂，把肌肉留住', strength: '這一輪練力氣', health: '這一輪吃平、把力氣練上來' }[goal.goal]}</p>${goal.why.map(t => html`<p>${t}</p>`)}${goal.turn && html`<p class="note">你設定的目標是「${C.GOALS[st.goal]}」，跟這裡的建議不一樣。要照哪個走你決定。</p>`}
      ${!same && html`<button class="btn big" onClick=${use}>套用到我的課表</button>`}<div class="row wrap">${more('which')}<button class="link" onClick=${() => go('more')}>改天數、時間、經驗</button></div></section>
    <section><h2>現在的你</h2>${body ? html`<div class="stats"><div class="stat"><small>體重</small><p><b class="num">${body.now.kg}</b> 公斤</p></div>${body.now.smm ? html`<div class="stat"><small>骨骼肌</small><p><b class="num">${body.now.smm}</b> 公斤</p></div>` : ''}${body.now.pbf ? html`<div class="stat"><small>體脂率</small><p><b class="num">${body.now.pbf}</b> %</p></div>` : ''}<div class="stat"><small>最近一週練</small><p><b class="num">${b.came}</b> 天</p></div></div>${body.say.map(t => html`<p>${t}</p>`)}` : html`<p>量一次 InBody，拍照就能讀進來。有體脂和骨骼肌，這份規劃才會真的照你的身體排。</p><button class="btn" onClick=${() => go('body', 'inbody')}>去登錄 InBody</button>`}
      ${body?.now.pbf && html`<p class="soft">體脂照哪個標準看：</p><div class="seg" role="group" aria-label="體脂標準">${Object.entries(FAT).map(([k, f]) => html`<button aria-pressed=${st.fat === k} onClick=${() => up(s => { s.fat = k; })}>${f.name} ${f.ok.join('–')}%</button>`)}</div>`}</section>
    <section><h2>先改這${'一兩三'[b.fix.length - 1]}件事</h2>${b.fix.map((f, i) => html`<div class="todo" key=${f.t}><b class="num">${i + 1}</b><div><b>${f.t}</b><p>${f.why} ${more(f.id)}</p></div></div>`)}</section>
    <section><h2>一週怎麼練</h2><p>${{ 1: '一週一天只能維持，能多一天就多一天。', 2: '每次都練全身，兩次中間隔兩天以上。', 3: '每次練全身，練一天休一天。', 4: '上半身、下半身輪流，每個部位一週兩次。', 5: '推、拉、腿，再加上下半身各一次。', 6: '推、拉、腿走兩輪，每輪換一個先練的部位。' }[st.days]}${b.focus ? `${MUSCLES[b.focus]}是重點，每次多一組。` : ''}</p>
      ${b.week.map((d, i) => html`<details key=${i} open=${!i}><summary><b>週${d.day}</b>　${d.name}　<span class="soft num">${d.mins} 分鐘</span></summary>${d.items.map(x => html`<div class="move"><span>${EX[x.ex].name}</span><span class="num">${x.sets} 組 × ${x.lo === x.hi ? x.lo : `${x.lo} 到 ${x.hi}`} ${EX[x.ex].load === 'min' ? '分鐘' : EX[x.ex].load === 'sec' ? '秒' : '下'}</span></div>`)}</details>`)}
      <p class="soft">每組${RIR(b)}的力氣。星期幾只是建議，隔開就好。</p><button class="btn alt" onClick=${() => go('train')}>去練</button></section>
    <section><h2>每個部位一週幾組</h2><${SetBars} rows=${Object.keys(b.sets).map(m => ({ name: MUSCLES[m], n: b.sets[m] }))} label="這份課表的每週組數" /><p class="soft">你最近四週平均：${Object.keys(b.did).map(m => `${MUSCLES[m]} ${b.did[m]}`).join('、')}。腿是腿前、腿後、臀和小腿加起來，所以比較多；推胸、划船也會練到手臂和肩，那兩個不用排滿。 ${more('sets')}</p></section>
    <section><h2>12 週怎麼走</h2><ol class="path">${b.steps.map(([w, t]) => html`<li key=${w}><b>${w}</b><p>${t}</p></li>`)}</ol>${more(b.rookie ? 'stage' : 'slow')}</section>
    <section><h2>怎麼吃</h2>${eat.macros ? html`<div class="stats"><div class="stat"><small>每天熱量</small><p><b class="num">${num(eat.en.range[0])}–${num(eat.en.range[1])}</b></p><small>大卡</small></div><div class="stat"><small>蛋白質</small><p><b class="num">${eat.prot}</b> g</p><small>一餐約 ${eat.meal} g</small></div><div class="stat"><small>碳水</small><p><b class="num">${eat.macros.c}</b> g</p></div><div class="stat"><small>脂肪</small><p><b class="num">${eat.macros.f}</b> g</p></div></div>` : eat.prot ? html`<p>蛋白質一天 <b class="num">${eat.prot}</b> 克，分四餐，一餐約 ${eat.meal} 克。InBody 多填「基礎代謝」，就能算熱量。</p>` : html`<p>填了體重，這裡會算出一天的熱量和蛋白質。</p>`}
      <p>${eat.rate}</p>${eat.n > 2 ? html`<p>最近有記的 ${eat.n} 天，平均${eat.k ? ` ${num(eat.k)} 大卡、` : ''}蛋白質 ${eat.p} 克${eat.prot ? eat.p >= eat.prot ? '，蛋白質夠了' : `，離目標還差 ${eat.prot - eat.p} 克` : ''}。</p>` : html`<p class="soft">連續記三天吃的東西，這裡就能告訴你差在哪。</p>`}${more(goal.goal === 'cut' ? 'deficit' : 'gain')}</section>
    <section><h2>什麼時候再看一次</h2><p>四到六週後，同一台機器、同一個時段、狀態差不多的時候再量 InBody。量完這頁會自己重算。</p>${RECAPTCHA && soc.user ? html`<button class="btn alt" disabled=${busy} onClick=${ask}>${busy ? '想一下' : `請${dogName(st.wear.pet)}再看一次（AI）`}</button>` : html`<p class="soft">登入以後，還可以請 AI 針對這份規劃再給意見。</p>`}${note && html`<p class="note" style="white-space:pre-line">${note}</p><p class="soft">AI 回答的，可能會錯。它看不到你的體重和 InBody。</p>`}
      <p class="soft">這份是照你的紀錄和公認的訓練原則算的，不是醫療建議。有疾病、受傷、懷孕或在吃藥，先問醫生。</p></section>`;
}
