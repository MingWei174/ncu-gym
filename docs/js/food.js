// 飲食：找食物、掃條碼、拍照，記熱量和三大營養素
import { html, useEffect, useMemo, useRef, useState } from '../vendor/preact-htm.js';
import * as C from './core.js';
import { FOODS } from './data.js';
import { AI, Snap } from './quick.js';
import { askFood, label, menu, photo } from './social.js';
import { dayText, num, Pager, short } from './log.js';
import { chart, KIND } from './stats.js';
import { Bars, Cam, Icon, Sheet, Step, vibrate } from './ui.js';

const one = x => Math.round(x * 10) / 10;
const brief = i => `${i.k == null ? '' : `${Math.round(i.k)} 大卡，`}蛋白質 ${one(i.p)} g`;
let table;
// 外食的一份（dishes.json）放前面，後面是每 100 克的食材（foods.json）
const foods = () => table ||= Promise.all(['dishes.json', 'foods.json'].map(u => fetch(u).then(r => { if (!r.ok) throw r; return r.json(); }))).then(([a, b]) => [...a.map(x => [...x, 1]), ...b]).catch(e => { table = null; throw e; });
const SORTS = ['便當', '早餐', '麵', '小吃', '超商', '速食', '火鍋', '飲料', '健身', '甜點', '水果'];
const NUTRI = [['k', '熱量 大卡', 3000], ['p', '蛋白質 g', 200], ['f', '脂肪 g', 200], ['c', '碳水 g', 500]];

// 選好食物之後，吃了多少。食材用公克；外食照份量寫的單位：「一碗 200 g」用碗、「十顆」就一顆一顆調
const COUNT = { 一: 1, 兩: 2, 三: 3, 四: 4, 六: 6, 八: 8, 十: 10 }, UNIT = '份顆個塊片條樣支貫碗杯盤包瓶罐根捲球鍋套排', sizeOf = name => name?.match(RegExp(` ([\\d.]+) ?(g|[${UNIT}])$`));
function Amount({ food, onAdd, onClose }) {
  const { unit } = food, [, num1 = 1, u = unit ? '份' : 'g'] = unit?.match(RegExp(`^(\\d+|[一兩三四六八十]) ?[大小]?([${UNIT}])`)) || [], full = unit ? COUNT[num1] || +num1 : 100, min = unit && full === 1 ? .5 : 1;
  const [n, setN] = useState(full), [k, p, f, c] = food.per.map(x => one(x * n / full)), say = x => (x === .5 ? `半${u}` : `${x} ${u}`);
  return html`<${Sheet} title=${food.name} onClose=${onClose}>${food.note && html`<p class="soft">${food.note}</p>`}
    <${Step} label=${unit ? u : '公克'} value=${n} onChange=${setN} step=${unit ? min : 10} min=${min} max=${unit ? full === 1 ? 10 : 60 : 2000} />
    <div class="chips">${(unit ? [.5, 1, 1.5, 2, 3].map(r => (full === 1 ? r : Math.round(full * r))) : [50, 100, 150, 200, 300]).map(x => html`<button class="chip" aria-pressed=${n === x} onClick=${() => setN(x)}>${say(x)}</button>`)}</div>
    <p class="num"><b>${Math.round(k)} 大卡</b>，蛋白質 ${p} g、脂肪 ${f} g、碳水 ${c} g</p>
    <button class="btn big" onClick=${() => onAdd({ name: `${food.name}${!unit ? ` ${n}g` : n === 1 && full === 1 ? '' : ` ${n} ${u}`}`.slice(0, 24), k: Math.round(k), p, f, c, ...(food.code && { code: food.code }) })}>加入</button><//>`;
}

// 照包裝上的標示填。有條碼就一起記，下次掃得到；init 是 AI 讀到的一份的量，吃幾份在這裡乘
function Nutri({ code, init, onAdd }) {
  const [n, setN] = useState(1), save = ev => { ev.preventDefault(); const f = new FormData(ev.target), v = k => (f.get(k) === '' ? null : one(f.get(k) * n)); onAdd({ name: `${f.get('name').trim() || '其他'}${n === 1 ? '' : ` ${n} 份`}`, p: v('p') ?? 0, ...Object.fromEntries(['k', 'f', 'c'].filter(k => v(k) != null).map(k => [k, v(k)])), ...(code && { code }) }); };
  return html`<form class="grid2" onSubmit=${save}><label class="f full">名稱<input name="name" maxlength="18" required=${!!code} defaultValue=${init?.name} placeholder="例如：鮪魚御飯糰" autocomplete="off" /></label>
      ${NUTRI.map(([k, t, hi]) => html`<label class="f">${t}<input type="number" name=${k} min="0" max=${hi} step="0.1" inputmode="decimal" defaultValue=${init?.[k]} required=${k === 'p' || (code && k === 'k')} /></label>`)}
      ${init && html`<div class="full"><small>吃了幾份？${init.size ? `一份 ${init.size} g（ml）` : ''}</small><div class="chips">${[...new Set([.5, 1, 2, init.n])].sort((a, b) => a - b).map(x => html`<button type="button" class="chip" aria-pressed=${n === x} onClick=${() => setN(x)}>${x === init.n && x > 1 ? `整包 ${x} 份` : x === .5 ? '半份' : `${x} 份`}</button>`)}</div></div>`}<button class="btn big full">加入${n === 1 ? '' : ` ${n} 份`}</button></form>`;
}
const Own = ({ code, onLabel, onAdd, onClose }) => html`<${Sheet} title=${code ? '照包裝輸入' : '自己輸入'} onClose=${onClose}>${code && html`<p>資料庫還沒有這個商品。照營養標示輸入一次，下次掃 <span class="num">${code}</span> 就會認得。</p>`}${AI && html`<button class="btn alt" onClick=${onLabel}>拍營養標示，自動填</button>`}
    <${Nutri} code=${code} onAdd=${onAdd} /><p class="soft">填你吃掉的那份的量。只知道蛋白質也可以。</p><//>`;
// 拍營養標示：AI 把數字填好，看過再加
const Label = props => html`<${Snap} ...${props} title="拍營養標示" hint="把整個標示拍正、字拍清楚。讀到的數字會先填好給你看。" none="讀不出營養標示，拍近一點、拍正再試" job=${label}>${(got, again) => html`${got.off && html`<p class="note">蛋白質、脂肪、碳水加起來跟熱量差很多，可能讀錯欄了，對一下包裝。</p>`}<${Nutri} code=${props.code} init=${got} onAdd=${props.onAdd} /><p class="soft">上面是一份的量，跟包裝對一下，不對可以直接改。</p><button class="btn alt" onClick=${again}>重拍</button>`}<//>`;

// 掃條碼：每次從畫面中間取 7 條橫線解，連續兩次一樣才算
function Scan({ onCode, onClose }) {
  const [bad, setBad] = useState(false);
  const watch = v => {
    let last = '', timer; const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
    const look = () => {
      const W = v.videoWidth, H = v.videoHeight;
      if (W) for (const y of [.5, .45, .55, .4, .6, .34, .66]) {
        if (cv.width !== W) { cv.width = W; cv.height = 4; }
        ctx.drawImage(v, 0, H * y - 2, W, 4, 0, 0, W, 4);
        const d = ctx.getImageData(0, 0, W, 4).data, line = Array.from({ length: W }, (_, x) => { let s = 0; for (let r = 0; r < 4; r++) { const i = (r * W + x) * 4; s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; } return s; });
        const c = C.ean(line) || C.ean(line.reverse());
        if (c && c === last) return onCode(c);
        if (c) { last = c; break; }
      }
      timer = setTimeout(look, 90);
    };
    look(); return () => clearTimeout(timer);
  };
  const typed = ev => { ev.preventDefault(); const c = new FormData(ev.target).get('c').replace(/\D/g, ''); onCode(c.padStart(13, '0')); };
  return html`<${Sheet} title="掃條碼" onClose=${onClose}>${bad ? html`<p>相機打不開，可能是沒有允許使用相機。直接輸入條碼下面的數字也可以。</p>` : html`<${Cam} onOpen=${watch} onBad=${() => setBad(true)}><i></i><//><p class="soft">把條碼橫著對準中間的線，離遠一點讓它清楚。</p>`}
    <form class="row" onSubmit=${typed}><input class="in grow num" name="c" required inputmode="numeric" pattern="[0-9 ]{8,16}" placeholder="或輸入條碼數字" aria-label="條碼數字" /><button class="btn alt">查</button></form><//>`;
}

// 拍食物、打字請 AI 估（text）：一樣一樣列出來，看過再加
function Shot(props) {
  const [off, setOff] = useState([]), way = props.text ? { title: '讓 AI 估', hint: `「${props.text}」`, none: '看不懂這是什麼食物，寫清楚一點再試', job: askFood } : { title: '拍照算熱量', hint: '整盤都拍進去，旁邊放筷子或湯匙，份量會比較準。', none: '照片裡沒看到食物，再拍一次', job: photo };
  return html`<${Snap} ...${props} ...${way}>${got => { const items = got.filter(x => !off.includes(x)); return html`
      <div>${items.map(x => html`<div class="item" style="cursor:default"><b>${x.name}${x.g ? ` ${Math.round(x.g)}g` : ''}</b><button class="link" style="padding:0" onClick=${() => setOff([...off, x])}>刪掉</button><small>${brief(x)}、脂肪 ${x.f} g、碳水 ${x.c} g</small></div>`)}</div>
      <p class="note">${props.text ? 'AI 照台灣一般的份量估，店家不同會差很多。' : 'AI 用看的估，份量可能差很多。看起來不對就刪掉，改用搜尋。'}</p><button class="btn big" disabled=${!items.length} onClick=${() => props.onAdd(...items.map(({ g, name, ...x }) => ({ name: `${name}${g ? ` ${Math.round(g)}g` : ''}`, ...x })))}>加入 ${items.length} 樣，共 ${C.intake(items).k} 大卡</button>`; }}<//>`;
}
// 拍菜單：照今天還差多少蛋白質排，夠的排前面
function Menu(props) {
  return html`<${Snap} ...${props} title="拍菜單選餐" hint="把菜單拍正、字拍清楚，不要拍到人。會照你今天還差的蛋白質，挑出比較適合的。" none="讀不到品項，拍近一點再試一次" job=${menu}>${(got, again) => { const { want, list } = C.rankMenu(props.st, got); return html`
      <p>${C.proteinGoal(props.st) ? `今天這餐先抓 ${want} g 蛋白質。` : '先抓一餐 30 g 蛋白質；登錄體重之後會照你的目標算。'}${props.st.goal === 'cut' ? '你在減脂，同樣熱量蛋白質比較多的排前面。' : ''}</p>
      <div>${list.map((x, i) => html`<div class="item" style="cursor:default"><b>${x.name}${i < 3 && x.p >= want * .8 ? html` <span class="hot">推薦</span>` : ''}</b><button class="link" style="padding:0" onClick=${() => props.onAdd({ name: x.name, k: x.k, p: x.p })}>吃這個</button><small>${brief(x)}${x.price ? `，${x.price} 元` : ''}</small></div>`)}</div>
      <p class="note">數字是 AI 照一般份量估的，可能差很多。只會記熱量和蛋白質，不含脂肪和碳水。</p><button class="btn alt" onClick=${again}>換一張菜單</button>`; }}<//>`;
}

// 改一樣吃過的東西：名字、每個數字、換到哪一天。名字後面有公克的，改公克數其他會照比例算
function Edit({ st, up, say, day, at, onClose }) {
  const was = st.food[day]?.items[at], [v, setV] = useState(() => ({ ...was })), [d, setD] = useState(day), [, g, u] = sizeOf(v.name) || []; if (!was) return null;
  const scale = r => { const n = { ...v }; for (const k of ['k', 'p', 'f', 'c']) if (n[k] != null && n[k] !== '') n[k] = k === 'k' ? Math.round(n[k] * r) : one(n[k] * r); if (g) n.name = n.name.slice(0, n.name.lastIndexOf(' ', n.name.length - u.length - 2)) + (u === 'g' ? ` ${Math.round(g * r)}g` : ` ${one(g * r)} ${u}`); setV(n); };
  const save = q => {
    q.preventDefault(); const x = { ...was, name: v.name.trim().slice(0, 24) || was.name, p: +v.p || 0 }; for (const k of ['k', 'f', 'c']) v[k] === '' || v[k] == null ? delete x[k] : x[k] = +v[k];
    up(s => { C.fixFood(s, day, at, x, d); }); vibrate(20); say(d === day ? `改好了：${x.name}` : `換到 ${short(d)} 了`); onClose();
  };
  const drop = () => { up(s => { C.fixFood(s, day, at, null); }); say(`刪掉${was.name}了`); onClose(); }, again = () => { up(s => { C.eat(s, C.ymd(), was); }); say(`今天也加了${was.name}`); onClose(); };
  return html`<${Sheet} title="改這一樣" onClose=${onClose}><form class="grid2" onSubmit=${save}><label class="f full">名稱<input maxlength="24" value=${v.name} onInput=${q => setV({ ...v, name: q.target.value })} autocomplete="off" /></label>
      ${NUTRI.map(([k, t, hi]) => html`<label class="f">${t}<input type="number" min="0" max=${hi} step="0.1" inputmode="decimal" required=${k === 'p'} value=${v[k] ?? ''} placeholder="沒填" onInput=${q => setV({ ...v, [k]: q.target.value })} /></label>`)}
      <div class="full"><small>${g ? `份量：${g} ${u === 'g' ? '克' : u}` : '份量'}</small><div class="chips">${[[.5, '一半'], [.75, '¾'], [1.5, '1.5 倍'], [2, '兩份']].map(([r, t]) => html`<button type="button" class="chip" onClick=${() => scale(r)}>${t}</button>`)}</div></div>
      <label class="f full">哪一天吃的<input type="date" max=${C.ymd()} value=${d} onChange=${q => q.target.value && q.target.value <= C.ymd() && setD(q.target.value)} /></label><button class="btn big full">存起來</button></form>
    <div class="row between wrap">${day !== C.ymd() ? html`<button class="btn alt" onClick=${again}>今天也吃了</button>` : html`<span></span>`}<button class="btn warn" onClick=${drop}>刪掉這一樣</button></div><//>`;
}
// 飲食的月曆：顏色是熱量離目標多近，橘點是蛋白質吃夠。點哪天就看哪天
function Diary({ st, day, onPick }) {
  const [back, setBack] = useState(() => { const a = new Date(), b = new Date(day + 'T12:00'); return (a.getFullYear() - b.getFullYear()) * 12 + a.getMonth() - b.getMonth(); }), c = useMemo(() => chart(st, 'month', back), [st, back]), goal = C.macros(st)?.k, lead = (new Date(c.from).getDay() + 6) % 7;
  const deep = d => (!d || d.p == null ? 0 : !goal || d.k == null ? 1 : d.k > goal * 1.1 ? 'x' : d.k > goal * .8 ? 3 : d.k > goal * .5 ? 2 : 1);
  return html`<${Pager} title=${c.title} more=${true} back=${back} onMove=${setBack} /><p class="num sums"><span>記了 <b>${c.sum.ate}</b> 天</span><span>蛋白質吃夠 <b>${c.sum.hit}</b> 天</span>${c.sum.k != null && html`<span>平均 <b>${num(c.sum.k)}</b> 大卡</span>`}</p>
    <div class="cal eatcal">${[...'一二三四五六日'].map(x => html`<b>${x}</b>`)}${Array.from({ length: lead }, () => html`<span></span>`)}${c.bars.map((b, i) => { const k = C.ymd(b.from), d = c.by[k]; return html`<button disabled=${b.future} aria-pressed=${day === k} aria-label=${`${b.name}，${d?.p != null ? `${d.k != null ? `${num(d.k)} 大卡，` : ''}蛋白質 ${d.p} 公克` : '沒有記'}`} class=${`d${deep(d)}`} onClick=${() => onPick(k)}>${i + 1}${d?.hit && html`<i></i>`}</button>`; })}</div>
    <p class="soft">${goal ? '綠色越深，吃得越接近目標；紅色是超過一成以上。' : '有顏色的是有記的日子。'}橘點是蛋白質吃夠。</p>`;
}
// 飲食的圖表：熱量、蛋白質、碳水、脂肪，看一個月、一年或全部
function Graph({ st }) {
  const [kind, setKind] = useState('month'), [back, setBack] = useState(0), c = useMemo(() => chart(st, kind, back), [st, kind, back]), m = C.macros(st), { sum } = c, all = sum.p * 4 + sum.c * 4 + sum.f * 9, avg = kind === 'month' ? '每天的' : '平均一天的';
  const bar = (k, name, unit, goal, color) => html`<${Bars} key=${k + kind + back} name=${avg + name} unit=${unit} goal=${goal} color=${color} rows=${c.bars.map(b => ({ label: b.label, name: b.name, v: b[k] }))} />`;
  return html`<div class="chips">${Object.entries(KIND).map(([k, t]) => html`<button class="chip" aria-pressed=${k === kind} onClick=${() => { setKind(k); setBack(0); }}>${t}</button>`)}</div><${Pager} title=${c.title} more=${c.more && kind !== 'all'} back=${back} onMove=${setBack} />
    ${!sum.ate ? html`<p class="soft">這段時間還沒有記吃的。</p>` : html`${sum.k != null ? bar('k', '熱量', '大卡', m?.k, 'var(--amber)') : ''}${bar('p', '蛋白質', 'g', c.goal, 'var(--beam)')}${sum.c != null && html`${bar('c', '碳水', 'g', m?.c, 'var(--floor)')}${bar('f', '脂肪', 'g', m?.f, 'var(--green)')}
      <h3>熱量從哪裡來</h3><div class="mix" role="img" aria-label=${`蛋白質 ${Math.round(sum.p * 400 / all)}%，碳水 ${Math.round(sum.c * 400 / all)}%，脂肪 ${Math.round(sum.f * 900 / all)}%`}>${[['蛋白質', sum.p * 4, 'var(--beam)'], ['碳水', sum.c * 4, 'var(--floor)'], ['脂肪', sum.f * 9, 'var(--green)']].map(([t, v, col]) => html`<span style=${`flex:${v};--c:${col}`}><b class="num">${Math.round(v / all * 100)}%</b><small>${t}</small></span>`)}</div>`}<p class="soft">只算有記的那幾天。按著長條看數字。</p>`}`;
}

export function Food({ st, up, say, soc, go }) {
  const today = C.ymd(), [day, setDay] = useState(today), [view, setView] = useState('day'), [cal, setCal] = useState(false), [fix, setFix] = useState(null), hop = n => C.ymd(new Date(day + 'T12:00').getTime() + n * C.DAY), [q, setQ] = useState(''), [list, setList] = useState([]), [pick, setPick] = useState(null), [sheet, setSheet] = useState(null);
  const log = st.food[day]?.items || [], e = C.intake(log), goal = C.proteinGoal(st), m = C.macros(st), en = C.energy(st), past = useMemo(() => C.eaten(st).slice(0, 6), [st.food]), shut = () => { setSheet(null); setPick(null); };
  const add = (...items) => { up(s => { C.eat(s, day, ...items); }); shut(); setQ(''); say(`${day === today ? '' : `${short(day)} `}加了${items.length > 1 ? ` ${items.length} 樣` : items[0].name}`); };
  useEffect(() => { if (q.trim()) foods().then(setList).catch(() => say('食物資料載不到，先按「自己輸入」')); }, [!!q.trim()]);
  // 吃過的一起找，排在最前面，點一下就照上次的量加
  const [more, setMore] = useState(false), mine = useMemo(() => C.eaten(st).map(i => [i.name, '', `${i.n} 次`, i.k ?? 0, i.p, i.f ?? 0, i.c ?? 0, 2, i]), [st.food]), found = useMemo(() => { let n = 0; return C.rankFood([...mine, ...list], q).filter(([, f]) => f[7] !== 2 || n++ < 5); }, [mine, list, q]), look = v => { setQ(v); setMore(false); };
  const line = ([, f]) => { const [name, alias, size, k, p, , , kind, item] = f; return html`<button class="item" key=${name + kind + k} onClick=${() => { if (kind === 2) { const { n, d, ...x } = item; return add(x); } setPick(kind ? { name, per: f.slice(3, 7), unit: size, note: `約略值，用${size}算的。店家的份量差很多，照你吃的調。` } : { name, per: f.slice(3), note: [size === '生' ? '以生重計算' : size === '熟' ? '以熟重計算' : '', alias && `又叫${alias.split('、').slice(0, 4).join('、')}`].filter(Boolean).join('。') }); }}><b>${name}${kind === 2 ? html` <span class="hot">吃過</span>` : ''}</b><span class="num">${Math.round(k)} 大卡</span><small>${kind === 2 ? `蛋白質 ${one(p)} g，點一下就加` : kind ? `${size}，蛋白質 ${p} g` : `每 100 g，蛋白質 ${p} g${size ? `，${size}的` : ''}`}</small></button>`; };
  const code = async c => {
    if (!C.eanOk(c)) return say('這不是完整的 13 碼條碼，再檢查一次');
    const mine = C.eaten(st, c);
    if (mine) { const { n, d, ...x } = mine; return add(x); }
    setSheet('wait');
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${c}.json?fields=product_name,product_name_zh,nutriments`).then(x => (x.ok ? x.json() : null)).then(C.readProduct).catch(() => null);
    if (r) { setSheet(null); setPick({ ...r, code: c, note: '資料來自 Open Food Facts，是大家一起填的，跟包裝標示對一下。' }); } else setSheet({ own: c });
  };
  const bar = (k, name, unit) => { const max = k === 'p' ? goal : m?.[k]; return html`<div class="eat"><span>${name}</span><div class="meter"><i style=${`width:${max ? Math.min(100, e[k] / max * 100) : 0}%`}></i></div><span class="num">${e[k].toLocaleString()}${max ? html`<small> / ${max.toLocaleString()} ${unit}</small>` : html`<small> ${unit}</small>`}</span></div>`; };
  const seg = html`<div class="seg" role="group" aria-label="怎麼看">${[['day', '每一天'], ['graph', '圖表']].map(([k, t]) => html`<button aria-pressed=${view === k} onClick=${() => setView(k)}>${t}</button>`)}</div>`;
  if (view === 'graph') return html`<section>${seg}<${Graph} st=${st} /></section>`;
  return html`<section>${seg}<div class="row between pager"><button class="btn alt icon" aria-label="前一天" onClick=${() => setDay(hop(-1))}><${Icon} n="left" size=${20} /></button><button class="daybtn" aria-expanded=${cal} onClick=${() => setCal(!cal)}><h2>${day === today ? '今天' : day === C.ymd(Date.now() - C.DAY) ? '昨天' : dayText(day)}吃的</h2><${Icon} n="down" size=${18} /></button><button class="btn alt icon" aria-label="後一天" disabled=${day >= today} onClick=${() => setDay(hop(1))}><${Icon} n="right" size=${20} /></button></div>
      ${cal && html`<${Diary} key=${day.slice(0, 7)} st=${st} day=${day} onPick=${d => setDay(d)} />`}${day !== today && html`<button class="link" onClick=${() => setDay(today)}>回到今天</button>`}
      <div>${bar('k', '熱量', '大卡')}${bar('p', '蛋白質', 'g')}${bar('c', '碳水', 'g')}${bar('f', '脂肪', 'g')}</div>
      ${!goal ? html`<p class="soft">先在下面登錄體重，就會算出每天要吃幾克蛋白質。</p>` : e.p >= goal ? html`<p>蛋白質吃夠了，果果的腮幫子塞滿了。</p>` : html`<p>蛋白質還差 ${goal - e.p} g${C.combo(goal - e.p).length ? `，可以補：${C.combo(goal - e.p).join('、')}` : ''}。</p>`}
      <div class="row"><input class="in grow" type="search" value=${q} onInput=${ev => look(ev.target.value)} placeholder="找食物，例如雞腿便當、珍奶" aria-label="找食物" /><button class="btn alt icon" aria-label="掃條碼" onClick=${() => setSheet('scan')}><${Icon} n="code" size=${22} /></button>${AI && html`<button class="btn alt icon" aria-label="拍照算熱量" onClick=${() => setSheet('photo')}><${Icon} n="photo" size=${22} /></button>`}</div>
      ${q.trim() ? html`${list.length > 0 && !(found[0]?.[0] >= 45) && html`<p class="soft">沒有「${q}」${found.length ? '，這幾個比較像：' : '，換個說法試試。'}</p>`}<div>${found.slice(0, more ? 80 : 12).map(line)}</div>${found.length > 12 && !more && html`<button class="btn alt" onClick=${() => setMore(true)}>再看 ${Math.min(80, found.length) - 12} 個</button>`}
          ${list.length > 0 && AI && html`<button class="btn alt" onClick=${() => setSheet({ guess: q.trim() })}>都不是？讓 AI 估「${q.trim().slice(0, 12)}」</button>`}`
        : html`<div class="chips sorts" role="group" aria-label="照種類找">${SORTS.map(t => html`<button class="chip" onClick=${() => look(t)}>${t}</button>`)}</div><small>常吃的，點一下就加</small><div class="chips">${past.map(({ n, d, ...i }) => html`<button class="chip" onClick=${() => add(i)}>${i.name}</button>`)}${FOODS.filter(f => !past.some(i => i.name === f[0])).map(([name, p, k, f, c]) => html`<button class="chip" onClick=${() => add({ name, p, k, f, c })}>${name}</button>`)}</div>`}
      <div class="row wrap">${AI && html`<button class="btn alt" onClick=${() => setSheet({ label: true })}>拍營養標示</button>`}<button class="btn alt" onClick=${() => setSheet('own')}>自己輸入</button>${AI && html`<button class="btn alt" onClick=${() => setSheet('menu')}>拍菜單選餐</button>`}<button class="btn alt" onClick=${() => go('learn', 'kind-food')}>飲食觀念</button></div>
      ${log.length > 0 && html`<div><h3>吃了 ${log.length} 樣</h3>${log.map((i, k) => html`<button class="item" key=${k + i.name} aria-label=${`修改${i.name}`} onClick=${() => setFix(k)}><b>${i.name}</b><span class="edit">改</span><small>${brief(i)}${i.c != null || i.f != null ? `，碳水 ${one(i.c || 0)} g、脂肪 ${one(i.f || 0)} g` : ''}</small></button>`)}<p class="soft">點一樣就能改名字、份量、每個數字或日期，也能刪掉。</p></div>`}
      <details><summary>目標怎麼算的</summary>${goal && html`<p>蛋白質：體重 ${C.weightOf(st)} kg × 每公斤 ${st.perKg} g，分成 4 餐大約一餐 ${Math.round(goal / 4)} g。研究整理發現超過 1.6 g 之後，對增肌沒有更多幫助（Morton 2018）。倍數可以在「設定」改。</p>`}
        ${en ? html`<p>熱量：用 InBody 的基礎代謝和每週練 ${st.days} 天估算，維持體重約 ${en.keep.toLocaleString()} 大卡；你的目標「${C.GOALS[st.goal]}」大約吃 ${en.range.map(x => x.toLocaleString()).join('～')} 大卡。這是估計值，看兩三週的體重變化再調整。</p><p>脂肪抓熱量的 25%，在國健署建議的 20 到 30% 之間，剩下的給碳水。</p>` : html`<p>InBody 有填基礎代謝率，這裡就會估每天的熱量、脂肪和碳水。</p>`}
        <p>找食物有兩份資料。食材是食藥署「食品營養成分資料集」（2014 年版，政府資料開放授權條款第 1 版），每 100 g 的量。便當、麵、小吃、飲料這些一份的，是照常見的份量，用上面那份資料的食材加起來估的，跟營養師和國健署公布的外食熱量比對過，大多差在一成五以內；店家的份量不同，差兩三成很正常。條碼來自 <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>（ODbL 授權）。都是約略值，有包裝就看包裝。</p><p>有腎臟病、懷孕、未成年或正在看診的人，請先問醫師或營養師。</p></details></section>
    ${fix != null && html`<${Edit} key=${day + fix} st=${st} up=${up} say=${say} day=${day} at=${fix} onClose=${() => setFix(null)} />`}${pick && html`<${Amount} food=${pick} onAdd=${add} onClose=${shut} />`}
    ${(sheet === 'own' || sheet?.own) && html`<${Own} code=${sheet.own} onLabel=${() => setSheet({ label: true, code: sheet.own })} onAdd=${add} onClose=${shut} />`}${sheet?.label && html`<${Label} code=${sheet.code} st=${st} up=${up} soc=${soc} say=${say} go=${go} onAdd=${add} onClose=${shut} />`}
    ${sheet === 'scan' && html`<${Scan} onCode=${code} onClose=${shut} />`}${sheet === 'wait' && html`<${Sheet} title="查詢中" onClose=${shut}><p class="soft">正在問 Open Food Facts。</p><//>`}
    ${(sheet === 'photo' || sheet?.guess) && html`<${Shot} text=${sheet.guess} st=${st} up=${up} soc=${soc} say=${say} go=${go} onAdd=${add} onClose=${shut} />`}${sheet === 'menu' && html`<${Menu} st=${st} up=${up} soc=${soc} say=${say} go=${go} onAdd=${add} onClose=${shut} />`}`;
}
