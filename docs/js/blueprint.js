// 專屬規劃：把課表設定、InBody 和你自己的紀錄，照觀念頁（tips.js）那些原則算成 12 週的做法。全部在手機裡算，不用網路，也不會傳出去
import * as C from './core.js';
import { EX, MUSCLES, SPLIT } from './data.js';

// 體脂率：ok 是 InBody 報告上的標準範圍，gain 以下可以開始多吃，high 以上先減（tips.js 的 which 和 lose）
export const FAT = { m: { name: '男生', ok: [10, 20], gain: 15, high: 18 }, f: { name: '女生', ok: [18, 28], gain: 23, high: 26 } };
const PARTS = ['chest', 'back', 'legs', 'shoulder', 'arms', 'core'], DAYS = { 1: ['六'], 2: ['一', '四'], 3: ['一', '三', '五'], 4: ['一', '二', '四', '五'], 5: ['一', '二', '三', '五', '六'], 6: ['一', '二', '三', '四', '五', '六'] };
const r1 = n => Math.round(n * 10) / 10, mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), sign = (n, u) => `${n > 0 ? '多' : '少'}了 ${Math.abs(r1(n))} ${u}`;

// 身體：現在多少、跟三週以上之前比起來怎麼變
function shape(st) {
  const now = st.inbody.at(-1); if (!now) return null; const old = st.inbody.findLast(i => new Date(now.date) - new Date(i.date) >= 21 * C.DAY && (!now.pbf || i.pbf)), fat = i => (i.pbf ? i.kg * i.pbf / 100 : null), F = FAT[st.fat], d = old && { kg: r1(now.kg - old.kg), smm: now.smm && old.smm ? r1(now.smm - old.smm) : null, fat: fat(now) && fat(old) ? r1(fat(now) - fat(old)) : null, weeks: Math.round((new Date(now.date) - new Date(old.date)) / (7 * C.DAY)) };
  const say = []; if (F && now.pbf) say.push(now.pbf > F.ok[1] ? `體脂率 ${now.pbf}%，比 InBody 的${F.name}標準範圍（${F.ok.join(' 到 ')}%）高一些。` : now.pbf < F.ok[0] ? `體脂率 ${now.pbf}%，已經低於${F.name}標準範圍（${F.ok.join(' 到 ')}%），不要再往下減。` : `體脂率 ${now.pbf}%，在 InBody 的${F.name}標準範圍（${F.ok.join(' 到 ')}%）裡。`);
  if (d?.smm != null && d.fat != null) { const up = d.smm >= .3, down = d.smm <= -.3, lean = d.fat <= -.4, soft = d.fat >= .4; say.push(`跟 ${d.weeks} 週前比，骨骼肌${Math.abs(d.smm) < .3 ? '差不多' : sign(d.smm, '公斤')}，脂肪${Math.abs(d.fat) < .4 ? '差不多' : sign(d.fat, '公斤')}。${F && now.pbf < F.ok[0] ? '脂肪不要再往下掉了，接下來先把吃的補回來。' : up && lean ? '一邊長肌肉一邊掉脂肪，現在的做法很對，繼續。' : up && soft ? '有長肌肉，但脂肪也跟著上來，吃的量往回收一點。' : up ? '肌肉在長，方向是對的。' : down && lean ? '脂肪有掉，可是肌肉也掉了。蛋白質和重量都要守住，掉慢一點。' : down ? '肌肉變少了，先看蛋白質有沒有吃夠、有沒有持續去練。' : lean ? '肌肉守住、脂肪往下，減得很漂亮。' : soft ? '主要是脂肪增加，先把三天吃的東西全部記下來看看。' : '幾乎沒變，代表吃和動剛好打平，要改其中一樣。'}`); }
  // 三個部位的發達率差很多，弱的那個優先
  const zone = [['arm', '手臂', 'arms'], ['trunk', '軀幹', 'back'], ['leg', '腿', 'legs']].filter(([k]) => now[k]), low = zone.length > 1 && [...zone].sort((a, b) => now[a[0]] - now[b[0]])[0], gap = low && Math.max(...zone.map(z => now[z[0]])) - now[low[0]]; if (gap >= 6) say.push(`${low[1]}的發達率 ${now[low[0]]}%，比別的部位少 ${r1(gap)}%，先補這裡。`);
  return { now, d, say, weak: gap >= 6 ? low[2] : '' };
}
// 方向：先看體脂和練多久，再看你自己選的目標。兩個不一樣的時候講清楚為什麼
function aim(st, body, rookie) {
  const F = FAT[st.fat], p = body?.now.pbf, want = st.goal; if (!F || !p) return { goal: want, why: [body ? '還不知道要用哪個體脂標準，先照你選的目標排。' : '還沒有 InBody，先照你選的目標排。量過以後這裡會重算。'] };
  if (p < F.ok[0]) return { goal: want === 'cut' ? 'muscle' : want, turn: want === 'cut', why: ['體脂已經在標準範圍下面，再減會睡不好、沒力，肌肉也留不住。先把吃的補回來，好好練。'] };
  if (rookie) return p > F.high ? { goal: 'cut', turn: want === 'muscle', both: true, why: ['剛開始練的人可以一邊長肌肉一邊掉脂肪，這段時間只有一次。', '體脂偏高，所以稍微少吃一點，重訓照樣練滿：脂肪會往下，力氣還是會往上。'] } : { goal: want === 'cut' ? 'health' : want, turn: want === 'cut', both: true, why: ['剛開始練的人不用選增肌還是減脂，兩件事會一起發生。', '吃到平常的量、蛋白質吃夠，把動作練熟就好。'] };
  const kg = body.now.kg, weeks = Math.max(4, Math.round((kg - kg * (1 - p / 100) / (1 - F.gain / 100)) / (kg * .0075)));   // 一週掉體重的 0.75%，要幾週才到
  if (p >= F.high) return { goal: 'cut', turn: want === 'muscle', why: [`體脂 ${p}%，現在多吃，長的大多是脂肪。先減到 ${F.gain}% 上下再增肌，最後會比較快。照不掉肌肉的速度，大約 ${weeks} 週${weeks > 14 ? '，分成兩輪，中間正常吃兩三週' : ''}。`, '減的時候重訓強度不能掉，重量盡量守住。'] };
  if (p <= F.gain) return { goal: want === 'cut' ? 'health' : want, turn: want === 'cut', why: [want === 'cut' ? `體脂 ${p}% 已經不高，再減很容易掉到肌肉。先吃到打平，把力氣練上來。` : `體脂 ${p}%，現在多吃一點最划算，材料會拿去長肌肉。`] };
  return { goal: want, why: [`體脂 ${p}%，在中間，增肌或減脂都可以，照你選的「${C.GOALS[want]}」走。${want === 'muscle' ? `到 ${F.high}% 上下再收回來。` : ''}`] };
}
export function blueprint(st, now = Date.now()) {
  const past = [0, 1, 2, 3].map(i => C.week(st, C.monday(now - i * 7 * C.DAY + C.DAY / 2))), begun = st.sessions[0]?.start, months = begun ? (now - begun) / (30 * C.DAY) : 0, rookie = !st.exp && months < 9, body = shape(st), goal = aim(st, body, rookie);
  const did = Object.fromEntries(PARTS.map(m => [m, r1(mean(past.map(w => w.sets[m])))])), came = r1(mean(past.map(w => w.visits))), least = PARTS.filter(m => m !== 'core').sort((a, b) => did[a] - did[b])[0], focus = st.focus || body?.weak || (st.sessions.length > 5 && did[least] < 5 ? least : '');
  const me = { ...st, goal: goal.goal, focus }, split = SPLIT[st.days], week = Array.from({ length: st.days }, (_, i) => ({ day: DAYS[st.days][i], ...C.plan(me, i % split.length, {}) })), sets = Object.fromEntries(PARTS.map(m => [m, week.reduce((n, d) => n + d.items.reduce((a, x) => a + (EX[x.ex].main === m ? x.sets : 0), 0), 0)]));
  const en = C.energy(me), eat = C.macros(me), prot = C.proteinGoal(me), foods = Object.entries(st.food).sort().slice(-14).map(([, f]) => C.intake(f.items)).filter(e => e.p), p = Math.round(mean(foods.map(e => e.p))), k = Math.round(mean(foods.filter(e => e.k).map(e => e.k))), kg = body?.now.kg, stuck = C.stalls(st, now).slice(0, 2), hard = C.hard(past.flatMap((_, i) => st.sessions.filter(s => now - s.start < 28 * C.DAY).flatMap(s => s.sets)).slice(0, 400));
  // 12 週怎麼走。新手恢復得快，不用排減量週
  const steps = rookie ? [['第 1 到 2 週', '每組留 3 下的力氣，先把每個動作的路線走對。重量寧可輕。'], ['第 3 到 8 週', '每組留 1 到 2 下。做得到上限次數，下次就加最小的一格重量。'], ['第 9 到 12 週', `同一份課表繼續，${focus ? `${MUSCLES[focus]}多一組` : '每個部位多一組'}，最後一組做到只剩 1 下。`], ['第 12 週結束', '再量一次 InBody，跟今天比。課表不用換，除非哪個動作卡了三週。']]
    : [['第 1 到 2 週', '每組留 2 到 3 下，把重量重新抓準，關節也休息一下。'], ['第 3 到 6 週', '每組留 1 到 2 下，做到上限次數就加重量。'], ['第 7 週', '減量週：組數砍一半，重量差不多，輕鬆做完就走。累積的疲勞會在這週還掉。'], ['第 8 到 11 週', `${focus ? `${MUSCLES[focus]}每週多 2 組` : '最想加強的部位每週多 2 組'}，最後一組做到只剩 0 到 1 下。硬舉、深蹲還是留 1 下。`], ['第 12 週', '回到第 3 週的重量做一次，應該會覺得輕。再量一次 InBody，決定下一輪。']];
  // 先改哪幾件事：照「先去得了、再談強度、再談組數、最後才是吃的細節」的順序，最多三件
  const fix = [], add = (t, why, id) => fix.length < 3 && fix.push({ t, why, id });
  if (!st.sessions.length) add('先去練第一次', '照下面第一天的做，重量挑「做完還有 3 下力氣」的就好。練兩次以後，這裡就會照你的紀錄改。', 'new');
  if (st.sessions.length && came < st.days - .7) add(`先把一週 ${st.days} 天練滿`, `最近四週平均一週去 ${came} 天。這一項沒到，後面的都還輪不到。真的排不出來，就把天數改少一點，練滿 ${Math.max(1, Math.round(came))} 天比排 ${st.days} 天沒去好。`, 'order');
  if (prot && foods.length > 2 && p < prot * .9) add(`蛋白質每天多 ${Math.ceil((prot - p) / 5) * 5} 克`, `有記的日子平均 ${p} 克，目標 ${prot} 克。最省事的是固定在早餐加一份：${C.combo(prot - p).slice(0, 2).join('、') || '茶葉蛋兩顆'}。`, 'protein');
  if (hard.all >= 12 && hard.n / hard.all < .6) add('每一組再靠近沒力一點', `有記「還能做幾下」的 ${hard.all} 組裡，只有 ${Math.round(hard.n / hard.all * 100)}% 剩 3 下以內。重量不用變，多做兩下就對了。`, 'fail'); else if (st.sessions.length && hard.all < 12) add('開始記「還能再做幾下」', '記一組的時候順手按，兩週後就看得出你是不是夠用力。現在的紀錄看不出來。', 'fail');
  for (const id of stuck) { const u = C.unstick(st, id); add(`${EX[id].name}卡三週了`, `先降到 ${C.setText(st, { ex: id, kg: u.kg, reps: C.target(st, id).lo, start: now })}，每一下放慢、做完整，再一週加一格。${u.swap ? `還是不動就換成${u.swap.name}。` : ''}`, 'stuck'); }
  const thin = PARTS.filter(m => sets[m] - did[m] >= 3).sort((a, b) => sets[b] - did[b] - (sets[a] - did[a]))[0]; if (st.sessions.length > 3 && thin) add(`${MUSCLES[thin]}練太少`, `現在一週平均 ${did[thin]} 組，這份課表排 ${sets[thin]} 組。照著做就補得起來，不用另外加。`, 'sets');
  if (goal.goal === 'cut') add('重訓以外多走一點路', '一週三次、每次 30 分鐘，走到有點喘就好。先重訓再走，順序不要反。', 'cardio');
  if (!fix.length) add('照現在的做法繼續', '該做的都有做到。接下來 12 週只要做一件事：每次比上次多一下，或多一點重量。', 'slow');
  const rate = kg && goal.goal === 'cut' ? `一週瘦 ${r1(kg * .005)} 到 ${r1(kg * .01)} 公斤剛好。比這快，就是在掉肌肉。` : goal.goal === 'muscle' && kg ? `一個月重 ${r1(kg * .01)} 到 ${r1(kg * .015)} 公斤就好，更快的多半是脂肪。` : '體重不用動，看鏡子、褲頭和重量有沒有進步。';
  return { body, goal, rookie, focus, week, sets, did, came, steps, fix, eat: { en, macros: eat, prot, p, k, n: foods.length, meal: prot && Math.round(prot / 4), rate }, me };
}
// 給 AI 看的版本：只有方向、課表和要改的事。體重、體脂、骨骼肌不放，免費版的條款不准傳敏感個資
export function brief(st, b = blueprint(st)) {
  return [`12 週的方向：${C.GOALS[b.goal.goal]}${b.goal.both ? '（新手，增肌減脂同時進行）' : ''}`, `一週 ${st.days} 天：${b.week.map(d => `週${d.day} ${d.name}（${d.items.map(x => `${EX[x.ex].name}${x.sets}組`).join('、')}）`).join('；')}`,
    `每週組數，現在／這份：${PARTS.map(m => `${MUSCLES[m]} ${b.did[m]}／${b.sets[m]}`).join('、')}`, b.eat.macros && `吃：每天 ${b.eat.macros.k} 大卡、蛋白質 ${b.eat.prot} 克；最近平均 ${b.eat.k || '沒記'} 大卡、${b.eat.p || '沒記'} 克`, `先改的事：${b.fix.map(f => f.t).join('；')}`].filter(Boolean).join('\n');
}
