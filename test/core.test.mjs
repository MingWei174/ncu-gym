// 跑法：node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../docs/js/core.js';
import { EX, LIST, MIX, SPLIT, EQUIP, NCU_EQUIP, MUSCLES } from '../docs/js/data.js';

const MON = +new Date('2026-12-14T18:00'), set = (ex, kg = 40, reps = 10) => ({ ex, kg, reps, rest: 90, t: 0 });
const ses = (day, sets, more = {}) => ({ start: MON + day * C.DAY, end: null, gym: 'ncu', plan: null, crowd: null, quiet: false, sets, ...more });
const st = (more = {}) => ({ ...C.fresh(), ...more });
const times = (n, f) => Array.from({ length: n }, f);

test('在別的 App 裡面打開的網頁認得出來，Safari、Chrome 和主畫面版不會被誤認', () => {
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)', droid = 'Mozilla/5.0 (Linux; Android 15; Pixel 8', tail = 'AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36';
  assert.equal(C.boxed(`${ios} Mobile/15E148 Safari Line/15.20.0`), 'line'); assert.equal(C.boxed(`${droid}; wv) ${tail} Line/15.20.0/IAB`), 'line');
  assert.equal(C.boxed(`${ios} Mobile/15E148 Instagram 390.0.0.0`), 'app'); assert.equal(C.boxed(`${droid}; wv) ${tail}`), 'app'); assert.equal(C.boxed(`${ios} Mobile/15E148`), 'app');
  assert.equal(C.boxed(`${ios} Mobile/15E148`, true), '', '加到主畫面的'); assert.equal(C.boxed(`${ios} Version/18.5 Mobile/15E148 Safari/604.1`, false), ''); assert.equal(C.boxed(`${ios} CriOS/140.0 Mobile/15E148 Safari/604.1`), ''); assert.equal(C.boxed(`${droid}) ${tail}`), '');
});

test('動作庫完整：欄位都對得上', () => {
  for (const e of LIST) { assert.ok(MUSCLES[e.main] && EQUIP[e.equip] && 'cit'.includes(e.kind), e.id); e.also.forEach(m => assert.ok(MUSCLES[m], e.id)); }
  assert.equal(new Set(LIST.map(e => e.id)).size, LIST.length);
  assert.ok(NCU_EQUIP.every(k => EQUIP[k]));
  for (const d of Object.values(SPLIT).flat()) for (const s of d.slots) assert.ok(LIST.some(e => e.pat === s), s);
});

test('每個動作都有果果示範和三句要領', async () => {
  const D = await import('../docs/js/demo.js');
  for (const e of LIST) assert.equal(D.cuesOf(e.id)?.length, 3, `${e.name} 在 demo.js 沒有示範或要領`);
});

test('想練哪裡：每一份都排得出來，只用這間有的器材，時間不超過', () => {
  for (const [k, m] of Object.entries(MIX)) for (const [ids] of m.slots) for (const id of ids.split(' ')) assert.ok(EX[id], `${k} 的 ${id}`);
  for (const [equip, exp] of [[NCU_EQUIP, 0], [NCU_EQUIP, 1], [Object.keys(EQUIP), 1], [['db', 'mat'], 0]]) for (const k in MIX) {
    const s = st({ exp, minutes: 60 }); s.gyms.ncu.equip = equip; const p = C.mix(s, k), ids = p.items.map(x => x.ex);
    assert.ok(ids.length >= 2, `${k} 只排到 ${ids}`); assert.equal(new Set(ids).size, ids.length); assert.equal(p.index, null); assert.ok(p.mins <= 60, `${k} ${p.mins} 分`);
    assert.ok(ids.every(id => (MIX[k].only || equip).includes(EX[id].equip)), `${k} 用到沒有的器材：${ids}`);
  }
  const s = st({ exp: 1, minutes: 60 }), first = (k, o) => C.mix(s, k, o).items[0].ex; s.gyms.ncu.equip = Object.keys(EQUIP);
  assert.equal(first('chest'), 'incsmith'); assert.notEqual(first('chest', { avoid: ['smith'] }), 'incsmith', '有人在排隊就換下一個');
  assert.ok(C.mix(s, 'legs', { exam: true }).mins <= 30, '考試週縮成 30 分鐘');
});

test('觀念：每則都有原片，課表和動作都找得到對應的那一則', async () => {
  const { TIPS, TIP, TITLE, KINDS, OF, START, findTip, near, notes, tipFor, today } = await import('../docs/js/tips.js'), { demoOf } = await import('../docs/js/demo.js');
  assert.equal(new Set(TIPS.map(t => t.id)).size, TIPS.length);
  for (const t of TIPS) { assert.ok(KINDS[t.kind] && t.lead && t.points.length > 1 && t.from.length, t.id); for (const v of t.from) assert.ok(TITLE[v], `${t.id} 的影片 ${v}`); }
  assert.ok(Object.values(KINDS).every(k => k[2]), '切換鈕要有短的名字'); assert.deepEqual(Object.keys(OF), Object.keys(MIX)); assert.ok(Object.values(OF).every(k => TIP[k]));
  for (const e of LIST) if (e.pat !== 'calf') assert.ok(tipFor(e), e.name);
  assert.equal(findTip('有氧會不會掉肌肉').id, 'cardio', '先講到的主題優先'); assert.equal(findTip('推薦一部電影'), undefined);
  assert.notEqual(today(MON).id, today(MON + C.DAY).id);
  for (const t of TIPS) for (const m of t.moves) assert.ok(EX[m] && demoOf(m), `${t.id} 要看的示範 ${m}`); assert.ok(START.every(k => TIP[k])); assert.deepEqual(Object.keys(TITLE).filter(v => !TIPS.some(t => t.from.includes(v))), [], '每支影片都有用到');
  // 大家常問的話，要找到對的那一則
  const ASKED = { 我是新手第一天去健身房要做什麼: 'new', 彈力帶怎麼練背: 'bandup', 彈力帶可以練腿嗎: 'bandlow', 宿舍只有一條彈力帶: 'band', 絕對力竭是什麼: 'twofail', 只做一組可以嗎: 'oneset', 做不到12下怎麼辦: 'nine', 健力和健美差在哪: 'strong', 跟室友一起徒手練: 'pair', 怎麼練出線條: 'lines', 血流限制訓練有用嗎: 'tie', 練完多久內要吃蛋白質: 'when', 睡前可以吃東西嗎: 'when', 跑步跑久了是不是沒效: 'usedto', 伏地挺身練不到胸: 'pushup', 深蹲一直蹲不下去: 'squat', 胸推機跟臥推哪個好: 'chestpress', 我想要練出倒三角: 'back', 怎麼讓手臂變粗: 'arms', 可以每天都練嗎: 'split', 今天練胸明天可以練背嗎: 'split', 練完一定要喝乳清嗎: 'whey', 晚餐可以不吃飯嗎: 'carb', 減脂一天要吃多少蛋白質: 'protein', '我體脂 22% 該先減脂還是增肌': 'which', 為什麼我體重都沒變: 'stall', 跑步會掉肌肉嗎: 'cardio', 減脂會掉肌肉嗎: 'lose', 拉背的時候手臂先痠: 'feel', 側平舉一直聳肩: 'side', 離心要多慢: 'ecc', 組間要休息幾分鐘: 'pause', 一組要做幾下: 'weight', 器材跟自由重量哪個好: 'free', 女生練重訓會變壯嗎: 'girl', 生理期可以練嗎: 'girl', 睡不好可以重訓嗎: 'after', 考試週很忙怎麼練: 'two', 滑輪下拉要拉到哪裡: 'pulldown', 划船要用什麼握把: 'rowgrip', 引體向上怎麼進步: 'pullup', 腹肌怎麼練出來: 'core', 屁股沒感覺: 'glute', 肌酸怎麼吃: 'creatine', 練腿隔天鐵腿還能練嗎: 'sore', 要不要戴腰帶: 'belt', 'InBody 要多久量一次': 'fat', 外食怎麼選: 'out', 便利商店可以吃什麼: 'out', 宵夜吃什麼不會胖: 'myth', 喝酒會影響增肌嗎: 'after', 左邊胸比較小怎麼辦: 'body', 怎麼知道有沒有練到力竭: 'fail', 超級組怎麼做: 'tricks', 教練說要換動作對嗎: 'slow', 為什麼我練不大: 'wrong', 可以邊減脂邊增肌嗎: 'which', 基因不好練得起來嗎: 'body', 小腿怎麼練: 'lag', 深蹲可以用史密斯嗎: 'smith', 背一直沒感覺: 'feel', 有氧要放前面還後面: 'cardio', 要練多久才會有效果: 'long', 多久才會瘦: 'expect', 感冒可以重訓嗎: 'after', 臥推一直卡關: 'stuck', 痠痛要休息多久: 'sore', 深蹲膝蓋可以超過腳尖嗎: 'squat', 長肌肉會變易瘦體質嗎: 'metab', 練背沒感覺怎麼辦: 'feel', 我爸爸六十歲可以重訓嗎: 'old', 受傷了要冰敷嗎: 'hurt', 練之前要拉筋嗎: 'stretch', 圓肩怎麼改善: 'round', 推薦一部電影: undefined, 幫我寫作業: undefined, 你好嗎: undefined };
  for (const [q, id] of Object.entries(ASKED)) assert.equal(findTip(q)?.id, id, q);
  // 給 AI 的筆記：最多四則、整則都在；跟健身無關的問題就沒有筆記
  assert.ok(notes('離心要做幾秒').startsWith(`【${TIP.ecc.title}】${TIP.ecc.lead}`)); assert.ok(notes('練背沒感覺').split('\n').length <= 4); assert.equal(notes('推薦一部電影'), ''); assert.equal(near('下拉的口訣', TIP.back).split('\n').length, 4);
});

test('輔助機：插越重越輕鬆，用那天的體重減掉輔助', () => {
  const s = st({ inbody: [{ date: '2026-11-01', kg: 65 }, { date: '2026-12-20', kg: 63 }] }), x = (d, ex = 'asspull') => ({ ex, kg: 20, reps: 8, start: +new Date(d) });
  assert.equal(C.setText(s, x('2026-12-01')), '45 kg × 8（輔助 20）'); assert.equal(C.setText(s, x('2026-12-24')), '43 kg × 8（輔助 20）'); assert.equal(C.setText(s, x('2026-10-01')), '45 kg × 8（輔助 20）', '比第一筆還早就用第一筆');
  assert.equal(C.setText(st(), x('2026-12-01')), '輔助 20 kg × 8', '沒填體重就不亂寫');
  assert.equal(C.volume(s, ses(0, [set('asspull', 20, 8), set('assdip', 25, 10)])), 45 * 8 + 40 * 10);
  assert.ok(C.strength(set('pullup', 0, 5), 65) > C.strength(set('asspull', 10, 5), 65), '不用輔助的一定比有輔助的強');
  assert.ok(C.strength(set('asspull', 10, 5), 65) > C.strength(set('asspull', 30, 5), 65));
});

test('小加重：算進總重，寫得出插幾公斤，下次先加小加重再往下插一格', () => {
  const s = st(), log = (kg, add) => ({ ...s, sessions: [ses(0, times(3, () => ({ ...set('latpull', kg, 12), ...(add && { add }) })))] }), next = (kg, add, m = log(kg, add)) => { const r = C.suggest(m, 'latpull'); return [r.kg, r.add]; };
  assert.equal(C.setText(s, { ex: 'latpull', kg: 41.5, add: 1.5, reps: 10 }), '40+1.5 kg × 10'); assert.equal(C.damage({ ex: 'latpull', kg: 41.5, add: 1.5, reps: 10 }), 415);
  assert.deepEqual([next(40), next(41.5, 1.5), next(43, 3), next(44.5, 4.5), next(100)], [[41.5, 1.5], [43, 3], [44.5, 4.5], [46.5, 1.5], [103, 3]]);
  const no = log(40); no.gyms = { ncu: { ...s.gyms.ncu, adds: [] } }; assert.deepEqual(next(0, 0, no), [45, 0], '這間沒有小加重就往下插一格');
  const say = t => C.parseLog(s, t)[0].sets; assert.deepEqual(say('滑輪下拉 40加1.5十下三組')[2], { kg: 41.5, reps: 10, add: 1.5 }); assert.deepEqual(say('滑輪下拉 40+3 公斤 12下 兩組'), times(2, () => ({ kg: 43, reps: 12, add: 3 }))); assert.deepEqual(say('滑輪下拉 40 十下加一組'), [{ kg: 40, reps: 10 }]);
  const kept = C.readBackup(JSON.stringify({ ...log(41.5, 1.5), gyms: { ncu: { ...s.gyms.ncu, adds: [2.5, 99] } } })); assert.equal(kept.sessions[0].sets[0].add, 1.5); assert.deepEqual(kept.gyms.ncu.adds, [2.5]);
});

test('改紀錄：改內容、換日期、刪掉、補到過去，房子跟著變', () => {
  const now = MON + 3 * C.DAY, s = C.settle(st({ sessions: [ses(0, [set('bench', 60, 8), set('latpull', 40, 10)], { name: '上半身 A', end: MON + 36e5 }), ses(1, [set('squat', 80, 5)], { name: '隨手記' })] })), day = d => C.ymd(MON + d * C.DAY);
  C.fixSet(s, [MON, 0], { ex: 'bench', kg: 62.5, reps: 6 }); assert.deepEqual(s.sessions[0].sets[0], { ex: 'bench', kg: 62.5, reps: 6, rest: 90, t: 0 }, '休息和時間留著');
  C.fixSet(s, [MON, 1], { ex: 'latpull', kg: 40, reps: 10 }, day(1)); assert.deepEqual(s.sessions.map(x => x.sets.length), [1, 2]); assert.equal(s.sessions[1].sets[1].rest, null, '換到別天就不算休息');
  C.fixSet(s, [MON, 0], null); assert.equal(s.sessions.length, 1, '刪到沒有，那次也拿掉');
  C.addSet(s, day(-5), { ex: 'plank', kg: 0, reps: 40 }, { now }); C.addSet(s, day(-5), { ex: 'plank', kg: 0, reps: 50 }, { now }); C.settle(s);
  assert.deepEqual(C.days(s).map(([d, v]) => [d, v.length, v[0].sets.length]), [[day(1), 1, 2], [day(-5), 1, 2]]); assert.equal(s.sessions[0].name, '補記'); assert.deepEqual(C.town(s).map(b => b.k).sort(), [`${day(-5)}|core`, `${day(1)}|back`, `${day(1)}|legs`].sort());
  C.addSet(s, day(3), { ex: 'bench', kg: 50, reps: 10 }, { now }); assert.equal(s.sessions.at(-1).name, '隨手記'); assert.equal(s.sessions.at(-1).sets[0].t, now);
  C.moveVisit(s, s.sessions[1].start, day(-5)); C.settle(s); assert.equal(C.days(s).length, 2); assert.equal(new Set(s.sessions.map(x => x.start)).size, 3, '代號不能重複');
  const live = st({ active: { start: now, items: [], sets: [set('bench')] } }); C.addSet(live, day(3), { ex: 'bench', kg: 50, reps: 9 }, { now }); C.fixSet(live, [now, 0], null); assert.deepEqual(live.active.sets.map(x => x.reps), [9]); assert.equal(live.sessions.length, 0, '正在練的那次也能改');
  C.fixSet(s, [123, 0], null); C.fixSet(s, [now, 9], null);   // 已經不在的，不能出錯
  assert.equal(C.brief([set('bench'), set('bench'), set('tread', 0, 20)]), '槓鈴臥推 2 組、跑步機');
  assert.equal(C.setLine(s, [set('bench', 60, 8), set('bench', 60, 6), set('bench', 62.5, 5)]).replaceAll('\u00A0', ' '), '60 kg × 8、6，62.5 kg × 5');
});

test('傷害：啞鈴算兩支、輔助引體扣掉輔助重量', () => {
  assert.equal(C.damage(set('bench', 60, 8)), 480);
  assert.equal(C.damage(set('dbbench', 20, 10)), 400);
  assert.equal(C.damage(set('asspull', 25, 10), 65), 400);
  assert.equal(C.damage(set('asspull', 90, 10), 65), 0);
});

test('經驗值：每週前 10 組滿分、11~20 組一半、再多沒有', () => {
  const xp = n => C.progress(st({ sessions: [ses(0, times(n, () => set('flym')))] })).xp.chest;
  assert.equal(xp(10), 100); assert.equal(xp(20), 150); assert.equal(xp(40), 150);
  assert.equal(C.progress(st({ sessions: [ses(0, times(40, () => set('flym'))), ses(7, [set('flym')])] })).xp.chest, 160, '換週重新計算');
  assert.equal(C.progress(st({ sessions: [ses(0, [set('flym')], { quiet: true })] })).xp.chest, 12, '離峰加 20%');
});

test('角色：只練胸就只有胸變大，體脂不影響', () => {
  const s = st({ sessions: times(6, (_, i) => ses(i * 7, times(10, () => set('flym')))), inbody: [{ date: '2026-12-01', kg: 70, smm: 32, pbf: 20 }] });
  const b = C.body(s);
  assert.ok(b.chest > b.legs + .2); assert.ok(Object.values(b).every(v => v >= 0 && v <= 1));
  s.inbody[0].pbf = 35; assert.deepEqual(C.body(s), b);
  Object.assign(s.inbody[0], { arm: 120, trunk: 100, leg: 80 }); const c = C.body(s);
  assert.ok(c.arms > c.legs + .3, 'InBody 部位發達率逐部位對應');
});

test('步數：從剪貼簿的文字、AI 讀回來的資料裡挑合理的', () => {
  for (const [t, n] of [['8421', 8421], ['今天 12,345 步', 12345], ['8,421 步，5.9 公里，312 大卡', 8421], ['沒有數字', 0], ['', 0], ['1234567', 0], ['7.5', 0]]) assert.equal(C.readSteps(t), n, t);
  const now = +new Date('2026-12-25T12:00'); assert.deepEqual(C.readDays(JSON.stringify([{ date: '2026-12-24', steps: 5000, min: 0, km: 3.456 }, { date: '2026-12-25', steps: 8000.4, kcal: 9e9 }, { date: '2026-12-26', steps: 9 }, { date: '2025-01-01', steps: 9000 }, { date: '昨天', steps: 1 }, { date: '2026-12-23', steps: 9e9 }, null]), now), [{ d: '2026-12-25', steps: 8000 }, { d: '2026-12-24', steps: 5000, km: 3.46 }]);
});

test('健康 App 截圖：讀出來的字連同位置，配對成步數、時間、熱量、距離', () => {
  // [字, 左, 上, 寬, 高]，都用圖的寬度當 1；從真的辨識結果抄下來的，包括讀錯的雜字
  const now = +new Date('2026-12-26T20:30'), read = (l, tall = 2.167) => C.readMove(l.map(([t, x, y, w, h]) => ({ t, x, y, w, h })), tall, now);
  const cards = [['20:05 C> 國', 0.05, 0.04, 0.18, 0.03], ['5G 點 70', 0.81, 0.04, 0.15, 0.033], ['《', 0.05, 0.17, 0.01, 0.024], ['每 日 活動', 0.12, 0.16, 0.22, 0.053], ['本 日', 0.46, 0.31, 0.08, 0.042], ['四', 0.63, 0.45, 0.03, 0.027], ['五', 0.77, 0.45, 0.03, 0.026], ['六', 0.92, 0.44, 0.03, 0.031], ['步 數', 0.18, 1.05, 0.07, 0.035], ['活動 時 間', 0.42, 1.05, 0.15, 0.036], ['活動 消耗 熱量', 0.67, 1.05, 0.23, 0.035], ['10,071', 0.11, 1.13, 0.21, 0.063], ['92', 0.46, 1.13, 0.07, 0.05], ['325', 0.73, 1.13, 0.11, 0.05], ['分 鐘', 0.47, 1.2, 0.06, 0.031], ['大 卡', 0.76, 1.2, 0.06, 0.031], ['/6,000', 0.17, 1.27, 0.09, 0.031], ['/90', 0.48, 1.27, 0.05, 0.031], ['/500', 0.75, 1.27, 0.07, 0.031], ['總 計 燃 燒 熱 量', 0.08, 1.37, 0.23, 0.035], ['1,614 大 卡', 0.73, 1.37, 0.19, 0.041], ['移動 距離', 0.08, 1.47, 0.15, 0.035], ['8.05 公里', 0.76, 1.47, 0.17, 0.034], ['步 數', 0.08, 1.69, 0.09, 0.042], ['活動 量 最 大 的 時 段 :11:00-12:00', 0.08, 1.79, 0.52, 0.032]];
  assert.deepEqual(read(cards), { burn: 1614, km: 8.05, min: 92, kcal: 325, steps: 10071, goal: { steps: 6000, min: 90, kcal: 500 }, d: '' });
  const page = [['20:05 C> 國', 0.05, 0.04, 0.18, 0.03], ['5G 點 70', 0.81, 0.04, 0.15, 0.033], ['步 數', 0.05, 0.17, 0.16, 0.079], ['總 計', 0.05, 0.33, 0.09, 0.04], ['8,421。', 0.05, 0.47, 0.34, 0.108], ['12 月 25 日 週 五', 0.05, 0.64, 0.28, 0.04], ['步行 十 跑步 距離', 0.08, 1.56, 0.31, 0.041], ['5.6 公里', 0.76, 1.56, 0.16, 0.041], ['動態 能 量', 0.08, 1.67, 0.17, 0.041], ['412 大 卡', 0.74, 1.67, 0.17, 0.042], ['運動 分 鐘 數', 0.08, 1.78, 0.22, 0.041], ['47 分 鐘', 0.77, 1.78, 0.15, 0.042]];
  assert.deepEqual(read(page), { km: 5.6, min: 47, kcal: 412, steps: 8421, d: '2026-12-25' });
  const list = [['20:05 > 國', 0.05, 0.04, 0.18, 0.03], ['5G 點 70', 0.81, 0.04, 0.15, 0.033], ['今天', 0.05, 0.16, 0.11, 0.053], ['步 數', 0.08, 0.43, 0.08, 0.041], ['6,238', 0.73, 0.42, 0.19, 0.069], ['距離', 0.08, 0.57, 0.09, 0.041], ['4.32 Km', 0.64, 0.56, 0.27, 0.058], ['消耗 的 熱量', 0.08, 0.72, 0.22, 0.041], ['1,987 kcal', 0.57, 0.71, 0.35, 0.073], ['活動 時 間', 0.08, 0.87, 0.17, 0.041], ['1 小 時 8 分', 0.58, 0.85, 0.34, 0.068], ['心率', 0.08, 1.01, 0.09, 0.042], ['72 bpm', 0.66, 1.0, 0.26, 0.073]];
  assert.deepEqual(read(list), { burn: 1987, min: 68, km: 4.32, steps: 6238, d: '' }, '心率不是活動');
  assert.equal(read([['20:05', .1, .03, .1, .03], ['沒有數字', .1, 1, .3, .04]]), null); assert.deepEqual(read([['12月30日', .1, .5, .3, .04], ['步數', .1, .8, .1, .04], ['900步', .1, .9, .2, .08]]), { steps: 900, d: '2025-12-30' }, '還沒到的日子就是去年');
});

test('每天的活動：存、改、刪，備份和同步都帶著走', () => {
  const s = st(); C.putMove(s, '2026-12-26', { steps: '10071', min: 92, kcal: '325', burn: 1614, km: '8.05', goal: { steps: 6000, min: 60 } }); assert.deepEqual(C.moveAt(s, '2026-12-26'), { steps: 10071, min: 92, kcal: 325, burn: 1614, km: 8.05 }); assert.deepEqual(C.aimOf(s), { steps: 6000, min: 60, kcal: 500 });
  C.putMove(s, '2026-12-26', { min: '', km: 9999 }); assert.deepEqual(C.moveAt(s, '2026-12-26'), { steps: 10071, kcal: 325, burn: 1614 }, '空的、離譜的就拿掉，沒提到的不動'); C.putMove(s, '2026-12-27', { steps: 50 }); assert.equal('2026-12-27' in s.move, false);
  const b = C.readBackup(JSON.stringify(C.portable(s))); assert.deepEqual([b.move, b.aim, b.steps], [s.move, s.aim, s.steps]); assert.deepEqual(C.readBackup(JSON.stringify({ v: 1, sessions: [], move: { x: { min: 3 }, '2026-12-01': { min: -1, kcal: 'a' }, '2026-12-02': { km: 3 } }, aim: { min: 1e9 } })).move, { '2026-12-02': { km: 3 } });
  const o = C.portable(s), far = structuredClone(o); far.move['2026-12-20'] = { min: 30 }; const near = structuredClone(o); near.move['2026-12-26'].min = 40; assert.deepEqual(C.merge3(o, near, far).move, { '2026-12-20': { min: 30 }, '2026-12-26': { kcal: 325, burn: 1614, min: 40 } });
});

test('等太久就放棄，不會一直卡在「辨識中」', async () => {
  assert.equal(await C.within(Promise.resolve(3), 1), 3); await assert.rejects(C.within(new Promise(() => {}), .02, '太久了'), e => e.late === 1 && e.say === '太久了'); await assert.rejects(C.within(Promise.reject(new Error('x')), 1), /x/);
});

test('世界魔王：比有沒有來不比重量，三個階段，血量照上週的人數', () => {
  const s = st({ sessions: [0, 1, 2].map(d => ses(d, [set('bench', 200, 10)])), steps: { '2026-12-15': 9000, '2026-12-16': 9000 } }), wk = C.monday(MON); assert.equal(C.swing(s, wk), 3 * 12 + 2 * 2); assert.equal(C.swing(st(), wk), 0);
  const a = C.worldBoss('2026-12-28', { n: 70, who: 2 }, { who: 1 }); assert.deepEqual([a.hp, a.lv, a.left, a.who], [30, 2, 20, 2]); const b = C.worldBoss('2026-12-28', { n: 900, who: 9 }, { who: 4 }); assert.deepEqual([b.lv, b.left], [3, 0]); assert.equal(C.worldBoss('2026-12-28', null, null).left, 30, '沒有人打過也不會除以零');
  assert.equal(C.worldBoss('2026-12-28').id, 'mam'); assert.notEqual(C.worldBoss('2027-01-04').id, 'mam'); assert.ok(C.worldBoss('2026-12-21').id);
});

test('魔王：一週五隻連著打，前三隻的血剛好是最近 4 週平均 ×1.15；改版前一週一隻、×1.05', () => {
  const v = times(10, () => set('bench', 50, 10)), wk = C.monday(MON + 28 * C.DAY);
  const b = C.boss(st({ sessions: [ses(0, v), ses(7, v)] }), wk);
  assert.deepEqual(b.list.map(f => f.hp), [1510, 1910, 2380, 3020, 3770]); assert.deepEqual([b.no, b.won, b.left, b.id], [1, 0, 1510, C.lineup(wk)[0].id]);
  const now = n => C.boss(st({ sessions: [ses(0, v), ses(7, v), ses(28, times(n, () => set('squat', 50, 10)))] }), wk), part = now(2), some = now(10), all = now(60);
  assert.equal(part.won, 0); assert.equal(part.left, part.hp - part.hit); assert.ok(some.won >= 1 && some.won < 5 && some.list[some.won].hit > 0, '多出來的傷害接著打下一隻'); assert.ok(some.list.reduce((n, f) => n + f.hit, 0) >= 5000);
  assert.deepEqual([all.won, all.no, all.left], [5, 5, 0]); assert.ok(all.list.some(f => f.weak === 'legs' ? f.by.weak > 0 : false) === all.list.some(f => f.weak === 'legs'), '打到弱點的那隻才多五成');
  for (let i = 0, w = wk; i < 24; i++, w = C.monday(w + 7.5 * C.DAY)) { const l = C.lineup(w); assert.equal(new Set(l.map(f => f.id)).size, 5); assert.equal(new Set(l.map(f => f.weak)).size, 5, '同一週的弱點都不一樣'); }
  assert.equal(C.boss(st({ sessions: [ses(-7, v)] }), C.monday(MON)).hp, 5300, '改版前打贏的不能因為血變厚就變成輸');
  assert.equal(C.boss(st(), wk).hp, 780);
  assert.equal(C.boss(st({ sessions: [ses(0, times(8, () => set('bench', 50, 10)))] }), C.monday(MON)).left, 0);
});

test('任務與松果：弱點部位、達標天數', () => {
  const s = st({ sessions: [ses(0, times(6, () => set('flym'))), ses(2, times(6, () => set('legext')))] });
  const q = C.quests(s, C.monday(MON));
  assert.deepEqual(q.map(x => x.done), [true, true, false]);
  s.food = Object.fromEntries(['2026-12-14', '2026-12-15', '2026-12-16'].map(d => [d, { goal: 100, items: [{ name: 'x', p: 100 }] }]));
  assert.equal(C.week(s, C.monday(MON)).protein, 3);
  assert.equal(C.cones(s, MON + 3 * C.DAY), 5, '3 個任務 + 打贏魔王 2 顆');
});

test('課表：只用這間健身房有的器材，而且塞得進時間', () => {
  for (const days of [1, 2, 3, 4, 5, 6]) for (const goal of Object.keys(C.GOALS)) for (const minutes of [30, 45, 60, 90]) for (const busy of [false, true]) for (const exp of [0, 1]) {
    const s = st({ days, goal, minutes, exp });
    for (let i = 0; i < SPLIT[days].length; i++) {
      const p = C.plan(s, i, { busy });
      assert.ok(p.items.length >= 2, `${days} ${goal} ${minutes}`);
      assert.ok(p.mins <= minutes, `${p.name} ${p.mins} > ${minutes}`);
      assert.ok(p.items.every(x => NCU_EQUIP.includes(EX[x.ex].equip) && x.sets >= 1 && x.lo <= x.hi));
      assert.equal(new Set(p.items.map(x => x.ex)).size, p.items.length, '同一天不重複');
    }
  }
  assert.ok(C.plan(st({ exp: 1 }), 0, { busy: true }).items.slice(0, 5).every(x => ['db', 'mat', 'bar'].includes(EX[x.ex].equip) || !LIST.some(e => e.pat === EX[x.ex].pat && ['db', 'mat', 'bar'].includes(e.equip))), '人多版先用不必排隊的器材');
  assert.equal(C.plan(st({ focus: 'chest' }), 0).items.find(x => EX[x.ex].main === 'chest').sets, 4);
});

test('考試週模式：30 分鐘內、魔王血量減半', () => {
  assert.ok(C.examOn(st(), '考試週') && !C.examOn(st(), '學期') && !C.examOn(st({ exam: 'off' }), '考試週') && C.examOn(st({ exam: 'on' })));
  for (const days of [2, 3, 4, 5, 6]) for (let i = 0; i < days; i++) { const p = C.plan(st({ days }), i, { exam: true }); assert.ok(p.mins <= 30 && p.items.length >= 3, `${days}-${i} ${p.mins}`); }
  const wk = C.monday(MON); assert.equal(C.boss(st({ easy: { [wk]: 1 } }), wk).hp, C.boss(st(), wk).hp / 2);
});

test('有人回報排隊的器材，課表會避開', () => {
  const equips = o => C.plan(st(), 0, o).items.map(x => EX[x.ex].equip);
  assert.ok(equips({}).includes('lat')); assert.ok(!equips({ avoid: ['lat'] }).includes('lat'));
});

test('停滯提醒：三週沒進步才算，有進步或剛開始不算', () => {
  const now = MON + 35 * C.DAY, at = (...kgs) => st({ sessions: kgs.map((kg, i) => ses(i * 7, [set('bench', kg, 8)])) });
  assert.deepEqual(C.stalls(at(50, 60, 60, 60, 57.5), now), ['bench']);
  assert.deepEqual(C.stalls(at(50, 60, 60, 62.5, 60), now), []);
  assert.deepEqual(C.stalls(at(50, 50), now), []);
  assert.deepEqual(C.stalls({ ...at(50, 60, 60, 60, 57.5), eased: { bench: now - 7 * C.DAY } }, now), [], '剛處理過就先不吵');
  const u = C.unstick(at(50, 60, 60, 60, 60), 'bench'); assert.equal(u.kg, 55); assert.equal(u.swap.main, 'chest');
  assert.equal(C.unstick(st({ sessions: [ses(0, [set('asspull', 30)])] }), 'asspull').kg, 35, '輔助引體是加輔助');
});

test('課表：讀得懂中大節次，時間和教室不會誤判', () => {
  assert.deepEqual(C.parseClasses('一234 三56'), { 1: '234', 3: '56' });
  assert.deepEqual(C.parseClasses('二3,二4,四2 / E6-A204、五Z5a'), { 2: '34', 4: '2', 5: 'Z5A' });
  assert.deepEqual(C.parseClasses('四 ２３４/S4-209'), { 4: '234' });
  assert.deepEqual(C.parseClasses('星期一 9:00-12:00，第三節'), {});
  // 整張表格：有節次欄、只有時間、看不出是課表
  assert.deepEqual(C.gridClasses([['節次', '時間', '星期一', '星期二', '星期三', '星期四', '星期五'], ['2', '09:00~09:50', '資料庫', '', '微積分', '\u00a0', ''], ['Z', '12:00~12:50', '', '', '微積分', '', ''], ['A', '18:00~18:50', '', '', '', '', '統計']]), { 1: '2', 3: '2Z', 5: 'A' });
  assert.deepEqual(C.gridClasses([['課表'], ['Time', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'], ['08:00 - 08:50', 'PE', '', '', '', '']]), { 1: '1' });
  assert.deepEqual(C.gridClasses([['', '一', '二', '三', '四', '五', '六', '日'], ['第 3 節', '', '', '', '', '', '', 'X']]), { 0: '3' });
  assert.deepEqual(C.gridClasses([['課名', '時間'], ['微積分', '一234']]), {});
  assert.equal(C.CLASS_START['1'], 480); assert.equal(C.CLASS_START.Z, 720); assert.equal(C.CLASS_START.A, 1080);
});

test('空堂：避開上課、寒假整天都空、沒資料不亂猜', () => {
  const curve = Array.from({ length: 73 }, (_, i) => [540 + i * 10, i < 36 ? 10 + i : 60 - i / 2]), now = +new Date('2027-03-01T08:00');
  const days = [{ date: '2027-03-02', type: '學期', curve }, { date: '2027-03-03', type: '寒假', curve }, { date: '2027-03-04', type: '學期', curve: [] }, { date: '2027-03-05', type: '閉館', curve }];
  const f = C.freeSlots(st({ classes: { 2: '1234', 3: '123456789ABC', 4: '9' } }), days, null, now), by = Object.fromEntries(f.map(x => [x.date, x]));
  assert.equal(by['2027-03-02'].from >= 12 * 60, true, '上午有課，不會排在上午'); assert.equal(by['2027-03-03'].from, 540); assert.equal(by['2027-03-04'].avg, null); assert.ok(!by['2027-03-05']);
  assert.equal(f[0].date, '2027-03-03'); assert.equal(f.at(-1).date, '2027-03-04');
  assert.equal(C.freeSlots(st({ classes: { 2: '23456789ABC' } }), days.slice(0, 1), null, now).length, 0, '整天滿堂');
});

test('隊伍魔王：比出席，每人最多算 3 天，隔週看得到上週結果，一個人不算', () => {
  const wk = '2026-12-14', m = (now, prev = 0, w = wk) => ({ name: 'a', level: 1, wk: w, now, prev });
  assert.equal(C.lastWeek('2026-12-21'), wk);
  const t = C.teamBoss({ a: m(1), b: m(7), c: m(0) }, wk); assert.equal(t.id, C.teamBoss({}, wk).id); assert.deepEqual([t.hp, t.left, t.hit, t.all, t.win, t.stage], [6, 2, 4, 0, false, 2]);
  const all = C.teamBoss({ a: m(1), b: m(1), c: m(1) }, wk); assert.deepEqual([all.hit, all.all], [4, 1], '每個人都來過，多打一下');
  assert.ok(C.teamBoss({ a: m(3), b: m(1) }, wk).win); assert.ok(!C.teamBoss({ a: m(3) }, wk).win);
  assert.ok(C.teamBoss({ a: m(0, 3, '2026-12-21'), b: m(1) }, wk).win, '隊友已經換到下一週，上週的出席還算');
  assert.equal(C.teamBoss({ a: m(3, 3, '2026-11-30') }, wk).left, 2, '太久以前的不算');
});

test('名片：看不出體重、InBody、重量、飲食', () => {
  const now = MON + 8 * C.DAY, base = { name: '小栗', sessions: [ses(0, times(3, () => set('bench', 87.5))), ses(7, times(10, () => set('bench', 92.5)), { name: '全身 A', end: MON + 7 * C.DAY + 50 * 6e4 })] };
  const a = C.card(st(base), now), b = C.card(st({ ...base, inbody: [{ date: '2026-12-01', kg: 73, smm: 34, pbf: 21, arm: 120 }], food: { '2026-12-21': { goal: 100, items: [{ name: '雞胸', p: 23 }] } } }), now);
  assert.deepEqual(a, b); assert.ok(!/87|92|kg|雞/.test(JSON.stringify({ ...a, didAt: 0 })));
  assert.equal(a.days, 1); assert.equal(a.prev, 1); assert.equal(a.wk, '2026-12-21'); assert.equal(a.did, '全身 A，10 組，50 分鐘，胸、肩、手臂升級');
  const r = C.readCard({ ...a, name: '小栗', cheers: ['x'] }); assert.equal(r.grow.chest, +a.grow.split(',')[0] / 100); assert.equal(C.card(st()).did, '');
  const bad = C.readCard({ name: {}, grow: '1e9,-5,NaN', level: 'x', didAt: Infinity, cheers: 7 });
  assert.ok(Object.values(bad.grow).every(v => v >= 0 && v <= 1)); assert.equal(bad.level, 0); assert.deepEqual(bad.cheers, []);
});

test('現場回報：看最新的一則，30 分鐘失效', () => {
  const now = MON, r = (equip, m, busy = true) => ({ equip, busy, at: now - m * 6e4 });
  assert.deepEqual(C.queues([r('rack', 10), r('lat', 5), r('lat', 2, false), r('cable', 31), r('nope', 1)], now).map(x => x.equip), ['rack']);
  assert.equal(C.ago(now - 5 * 6e4, now), '5 分鐘前'); assert.equal(C.ago(now - 3 * C.DAY, now), '12/11');
});

test('換動作：同部位、這裡有的器材、不同器材排前面', () => {
  const s = C.swaps(st(), 'bench');
  assert.ok(s.length && s.every(e => e.main === 'chest' && NCU_EQUIP.includes(e.equip) && e.id !== 'bench'));
  assert.notEqual(s[0].equip, 'rack'); assert.equal(s[0].pat, 'push');
});

test('建議重量：到頂才加，輔助引體是減輔助', () => {
  const s = (ex, ...reps) => C.suggest(st({ sessions: [ses(0, reps.map(r => set(ex, 40, r)))] }), ex);
  assert.equal(s('bench', 12, 12, 12).kg, 42.5);
  assert.equal(s('bench', 12, 12, 9).kg, 40);
  assert.equal(s('asspull', 12, 12).kg, 35);
  assert.equal(C.suggest(st(), 'bench').last.length, 0);
});

test('進步曲線：每天取最好的一組', () => {
  const s = st({ sessions: [ses(0, [set('bench', 40, 10), set('bench', 50, 6)]), ses(7, [set('bench', 50, 9)])] });
  assert.deepEqual(C.history(s, 'bench').map(x => x.v), [60, 65]); assert.deepEqual(C.lifts(s), ['bench']);
});

test('人潮預測：現在比平常多，差距隨時間縮小', () => {
  const curve = [[540, 10], [600, 20], [1200, 20], [1260, 5]];
  assert.equal(C.typical(curve, 570), 15); assert.equal(C.typical(curve, 100), null);
  assert.equal(C.forecast(curve, 40, 600, 600), 40);
  assert.equal(C.forecast(curve, 40, 600, 660), 30);
  assert.equal(C.forecast(curve, null, 600, 660), 20);
  assert.equal(C.quietest(curve, null, 600, 600).to, 1260);
  assert.equal(C.quietest(null, 3, 600, 600), null);
});

test('讀試算表：數字、N/A、格式變了', () => {
  assert.equal(C.parseSheet('SPA池,N/A\r\n重訓室,49'), 49);
  assert.equal(C.parseSheet('SPA池,2\r\n重訓室,N/A'), null);
  assert.throws(() => C.parseSheet('<html>'));
});

test('飲食：蛋白質目標、熱量不低於基礎代謝', () => {
  const s = st({ inbody: [{ date: '2026-12-01', kg: 70, smm: 32, pbf: 20, bmr: 1600 }], goal: 'cut' });
  assert.equal(C.proteinGoal(s), 110); assert.equal(C.proteinGoal(st()), null);
  assert.ok(C.energy(s).range[0] >= 1600); assert.equal(C.energy(st()), null);
  assert.ok(C.combo(45).length && !C.combo(2).length);
});

test('自訂課表：刪掉的動作會略過，次數照目標', () => {
  assert.deepEqual(C.fromTpl(st(), { items: [{ ex: 'bench', sets: 4 }, { ex: 'c_gone', sets: 3 }] }), [{ ex: 'bench', sets: 4, lo: 8, hi: 12, rest: 90 }]);
});

test('跟上次的自己比：同一份課表、同一個時間點', () => {
  const at = (min, kg) => ({ ...set('bench', kg, 10), t: MON + min * 6e4 }), old = ses(0, [at(5, 40), at(10, 40), at(40, 40)], { name: '全身 A', end: MON + 36e5 });
  const go = MON + 7 * C.DAY, active = { start: go, name: '全身 A', sets: [{ ...set('bench', 50, 10), t: go + 5 * 6e4 }], items: [] };
  const g = C.ghost(st({ sessions: [old], active }), go + 12 * 6e4);
  assert.equal(g.mine, 500); assert.equal(g.his, 800, '12 分鐘時上次做了兩組'); assert.equal(g.total, 1200);
  assert.equal(C.ghost(st({ sessions: [old], active: { ...active, name: '全身 B' } }), go), null, '不同課表不比');
  assert.equal(C.ghost(st({ sessions: [ses(0, [{ ...set('bench'), t: null }], { name: '全身 A' })], active }), go), null, '補記的沒有時間，不比');
});

test('用說的記一組：國字、阿拉伯數字、磅、聽不懂', () => {
  const say = (t, kg, reps) => assert.deepEqual(C.parseSet(t), { kg, reps }, t);
  say('60公斤8下', 60, 8); say('六十公斤八下', 60, 8); say('二十二點五公斤 十下', 22.5, 10); say('兩百公斤五下', 200, 5); say('一百二十公斤三下', 120, 3); say('一百二公斤三下', 120, 3); say('一百零五公斤三下', 105, 3);
  say('22公斤半12下', 22.5, 12); say('8下 60公斤', 60, 8); say('十二下', null, 12); say('45秒', null, 45); say('100磅十下', 45.5, 10); say('60x8', 60, 8); say('80kg 5次', 80, 5); say('六零公斤八下', 60, 8);
  for (const t of ['今天天氣很好', '', '零下', '9999公斤1下']) assert.equal(C.parseSet(t), null, t);
});

test('跟練時間軸：準備、開始、換下一個、結束', () => {
  const s = [{ ready: 5, len: 30 }, { ready: 20, len: 34 }], at = t => { const x = C.guideAt(s, t); return [x.i, x.mode, x.t]; };
  assert.deepEqual(at(0), [0, 'ready', 0]); assert.deepEqual(at(5), [0, 'go', 0]); assert.deepEqual(at(35), [1, 'ready', 0]); assert.deepEqual(at(60), [1, 'go', 5]); assert.equal(at(89)[1], 'done');
});

test('週報：跟上週比、抓出新紀錄、建議從最少的部位開始', () => {
  const now = MON + 10 * C.DAY, s = st({ sessions: [ses(0, times(6, () => set('bench', 50, 10)), { end: MON + 36e5 }), ses(7, times(12, () => set('bench', 60, 10)), { end: MON + 7 * C.DAY + 27e5 })], inbody: [{ date: '2026-12-01', kg: 65 }] });
  s.food = { '2026-12-22': { goal: 105, items: [{ name: 'a', p: 110, k: 1800 }] }, '2026-12-23': { goal: 105, items: [{ name: '舊紀錄', p: 50 }] } };
  const r = C.report(s, 'week', now);
  assert.deepEqual([r.total, r.old.total, r.visits, r.minutes, r.volume, r.kcal, r.protein], [12, 6, 1, 45, 7200, 1800, 1]);
  assert.equal(r.prs[0].id, 'bench'); assert.ok(Math.abs(r.prs[0].up - .2) < .001);
  const say = C.advice(s, r, 'week').join('');
  assert.match(say, /20%/); assert.match(say, /腿只有 0 組/);
  assert.equal(C.report(s, 'last', now).total, 6); assert.equal(C.report(s, 'month', now).total, 18);
  assert.match(C.advice(st(), C.report(st(), 'week', now), 'week')[0], /還沒有紀錄/);
});

test('營養：目標加起來等於總熱量、舊紀錄照樣能算', () => {
  const s = st({ goal: 'cut', inbody: [{ date: '2026-12-01', kg: 70, bmr: 1600 }] }), m = C.macros(s);
  assert.ok(m.k >= 1600, '不會建議低於基礎代謝'); assert.ok(Math.abs(m.p * 4 + m.f * 9 + m.c * 4 - m.k) < 30); assert.ok(m.f * 9 / m.k > .2 && m.f * 9 / m.k < .3);
  assert.equal(C.macros(st()), null, '沒量 InBody 就不猜');
  assert.deepEqual(C.intake([{ p: 7 }, { p: 3.6, k: 100.4, f: 1, c: 2 }]), { k: 100, p: 11, f: 1, c: 2 });
});

test('找食物：俗名也找得到，完全一樣的排前面', async () => {
  const { readFileSync } = await import('node:fs'), F = JSON.parse(readFileSync(new URL('../docs/foods.json', import.meta.url)));
  assert.ok(F.length > 1500 && F.every(f => f.length === 7 && f.slice(3).every(x => x >= 0 && x <= 1000)));
  assert.equal(C.findFood(F, '豆漿')[0][0], '豆漿'); assert.match(C.findFood(F, '香蕉')[0][1], /香蕉/); assert.equal(C.findFood(F, '吐司')[0][0], '土司'); assert.match(C.findFood(F, '雞胸')[0].join(), /雞胸/);
  assert.deepEqual(C.findFood(F, '  '), []); assert.deepEqual(C.findFood(F, '沒有這種東西'), []);
  // 外食一份的表：數字對得起來、名字不重複；便當、縮寫、不同寫法、帶份量都找得到，排在生的食材前面
  const D = JSON.parse(readFileSync(new URL('../docs/dishes.json', import.meta.url))), all = [...D.map(x => [...x, 1]), ...F], top = q => C.findFood(all, q)[0][0], best = q => C.rankFood(all, q)[0]?.[0] || 0;
  assert.ok(D.length > 380 && new Set(D.map(x => x[0])).size === D.length); for (const [name, alias, unit, k, p, f, c] of D) { assert.ok(name.length <= 14 && unit && alias.includes('|') && [k, p, f, c].every(x => x >= 0 && x < 1300), name); if (k > 60 && !/酒/.test(name)) assert.ok(Math.abs(p * 4 + f * 9 + c * 4 - k) < k * .16 + 12, name); }
  assert.ok(C.findFood(all, '便當').every(x => /便當|餐盒/.test(x[0]) && x[7])); assert.equal(top('雞腿飯盒'), '炸雞腿便當'); assert.match(top('珍奶'), /^珍珠奶茶/); assert.match(top('珍珠奶茶半糖'), /半糖/); assert.match(top('魯肉飯'), /^滷肉飯/); assert.equal(top('控肉飯'), '焢肉飯'); assert.equal(top('鹹酥雞'), '鹽酥雞'); assert.equal(top('水餃 12 顆'), '水餃'); assert.match(top('大杯冰拿鐵'), /^拿鐵/); assert.match(top('蛋'), /蛋$/);
  assert.ok(C.rankFood(all, '早餐').length > 40 && D.find(x => x[0] === C.findFood(all, '早餐')[0][0])[1].includes('早餐')); assert.ok(best('雞排便當加蛋') >= 45 && best('麥當勞') >= 45 && best('沒有這種東西') < 45); assert.equal(C.findFood([...all, ['滷雞腿便當', '', '3 次', 700, 30, 20, 90, 2]], '雞腿便當')[0][7], 2);
  const s = st({ food: { '2026-12-20': { items: [{ name: '御飯糰', p: 6, k: 210, code: '4710088412345' }, { name: '蛋', p: 7, k: 74 }] }, '2026-12-21': { items: [{ name: '蛋', p: 7, k: 74 }, { name: '舊的', p: 5 }] } } });
  assert.deepEqual(C.eaten(s).map(i => i.name), ['蛋', '御飯糰']); assert.equal(C.eaten(s, '4710088412345').name, '御飯糰');
});

test('外面來的營養資料：缺欄位、亂填、太大都擋掉', () => {
  assert.deepEqual(C.readProduct({ product: { product_name: '豆漿', nutriments: { 'energy-kcal_100g': 35, proteins_100g: '3.6', fat_100g: 1.9 } } }), { name: '豆漿', per: [35, 3.6, 1.9, 0] });
  for (const d of [null, {}, { product: { nutriments: {} } }, { product: { product_name: 'x', nutriments: { 'energy-kcal_100g': 99999, proteins_100g: 1 } } }]) assert.equal(C.readProduct(d), null);
  assert.deepEqual(C.readMeal('[{"name":"滷雞腿","grams":120,"kcal":240,"protein":25,"fat":15,"carbs":2},{"name":"","kcal":1,"protein":1},{"name":"壞的","kcal":"abc","protein":1},{"name":"負的","kcal":-5,"protein":1}]'), [{ name: '滷雞腿', g: 120, k: 240, p: 25, f: 15, c: 2 }]);
  assert.throws(() => C.readMeal('不是 JSON'));
  // 營養標示：讀錯欄（三大營養素跟熱量對不起來）要提醒，空的當沒讀到
  const tag = x => C.readLabel(JSON.stringify({ name: '洋芋片', size: 30, count: 3, kcal: 160, protein: 1.8, fat: 9.6, carbs: 16.5, ...x }));
  assert.deepEqual(tag(), { name: '洋芋片', size: 30, n: 3, k: 160, p: 1.8, f: 9.6, c: 16.5, off: false }); assert.equal(tag({ kcal: 533 }).off, true); assert.equal(tag({ kcal: 0, protein: 0, fat: 0, carbs: 0 }), null); assert.equal(tag({ kcal: 'x' }), null); assert.equal(tag({ count: 0 }).n, 1);
});

test('條碼：模糊、雜訊、陰影都讀得出來，亂的不會讀出假號碼', () => {
  const A = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  const flip = s => [...s].map(b => 1 - b).join(''), back = s => [...s].reverse().join('');
  const bits = c => '101' + [...c.slice(1, 7)].map((d, i) => (P[c[0]][i] === 'L' ? A[d] : back(flip(A[d])))).join('') + '01010' + [...c.slice(7)].map(d => flip(A[d])).join('') + '101';
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const shot = (c, unit, blur, noise, left = 40) => { const b = bits(c), W = Math.round(left * 2 + 95 * unit), raw = times(W * 4, (_, i) => { const k = Math.floor((i / 4 - left) / unit); return b[k] === '1' ? 40 : 205; }); return times(W, (_, i) => { let s = 0, n = 0; for (let k = -Math.ceil(blur * 8); k <= blur * 8; k++) { const w = Math.exp(-(k * k) / (2 * (blur * 4) ** 2)); s += (raw[Math.min(raw.length - 1, Math.max(0, i * 4 + k))]) * w; n += w; } return s / n * (.6 + .5 * i / W) + (rnd() - .5) * noise; }); };
  const codes = ['4710088412348', '4902430735063', '9789573317241', '0012345678905', '8801043012348'].map(c => { const s = [...c.slice(0, 12)].reduce((a, d, i) => a + d * (i % 2 ? 3 : 1), 0); return c.slice(0, 12) + (10 - s % 10) % 10; });
  for (const c of codes) for (const [u, b, n] of [[4, .5, 10], [3, .8, 16], [2.3, .7, 8], [6.4, 1.6, 20]]) { assert.ok(C.eanOk(c)); assert.equal(C.ean(shot(c, u, b, n)), c, `${c} 每格 ${u}px`); }
  assert.equal(times(400, () => C.ean(times(640, () => rnd() * 255))).filter(Boolean).length, 0);
  assert.equal(C.eanOk('4710088412340'), false);
});

test('松鼠鎮：一天一個部位蓋一棟，組數越多越高，刪掉紀錄就拆掉', () => {
  const s = C.settle(st({ sessions: [ses(0, [set('bench'), set('squat'), set('squat'), set('squat'), set('squat')]), ses(1, times(8, () => set('bench')))] }));
  const list = C.town(s), of = p => list.filter(b => b.part === p).map(b => b.lv);
  assert.deepEqual(of('chest').sort(), [1, 3]); assert.deepEqual(of('legs'), [2]);
  assert.equal(new Set(list.map(b => b.at)).size, 3); assert.ok(list.every(b => b.at < 3), '蓋在最近的空地');
  s.sessions.pop(); C.settle(s); assert.equal(C.town(s).length, 2); assert.equal(Object.keys(s.town.at).length, 2);
});

test('松鼠鎮：同部位同等級才能合成，可以拆開，刪掉其中一天也不會壞', () => {
  const s = C.settle(st({ sessions: times(4, (_, i) => ses(i, [set('bench')])).concat(ses(5, [set('squat')])) }));
  const [a, b, c, d] = C.town(s).filter(x => x.part === 'chest').map(x => x.k), leg = C.town(s).find(x => x.part === 'legs').k;
  assert.equal(C.merge(s, a, leg), false); assert.equal(C.merge(s, a, a), false);
  assert.ok(C.merge(s, a, b)); assert.equal(C.merge(s, a, c), false, '2 級不能跟 1 級合');
  assert.ok(C.merge(s, c, d)); assert.ok(C.merge(s, c, a));
  let one = C.town(s).filter(x => x.part === 'chest'); assert.deepEqual([one.length, one[0].lv, one[0].from.length], [1, 3, 4]);
  const back = C.readBackup(JSON.stringify(s)); assert.deepEqual(back.town, s.town);
  s.sessions = s.sessions.filter(x => C.ymd(x.start) !== c.split('|')[0]); C.settle(s);
  one = C.town(s).filter(x => x.part === 'chest'); assert.equal(one.reduce((n, x) => n + x.from.length, 0), 3); assert.ok(one.every(x => Number.isInteger(x.at)));
  C.split(s, one[0].k); assert.equal(C.town(s).filter(x => x.part === 'chest').length, 3);
  assert.equal(C.mergeAll(s), 1); s.town.into = { [a]: b, [b]: a }; C.town(s);   // 繞圈的壞資料不會當機
});

test('松鼠鎮：蛋白質吃夠長一棵樹，之後目標變高也留著；搬家會交換', () => {
  const day = C.ymd(), s = st({ inbody: [{ date: '2026-12-01', kg: 60 }], food: { [day]: { items: [{ name: '雞胸', p: 100 }] } }, sessions: [ses(1, [set('bench')])] });
  C.settle(s); assert.deepEqual(C.town(s).map(b => b.part).sort(), ['chest', 'tree']);
  s.inbody.push({ date: '2026-12-20', kg: 90 }); C.settle(s); assert.equal(C.town(s).length, 2);
  const [x, y] = C.town(s), was = [x.at, y.at]; C.move(s, x.k, y.at); assert.deepEqual([s.town.at[x.k], s.town.at[y.k]], [was[1], was[0]]);
  s.food[day].items = []; C.settle(s); assert.equal(C.town(s).length, 1);
});

test('隨手記：三小時內算同一次，隔太久或跨天就另外開', () => {
  const s = st(), t0 = +new Date('2026-12-23T18:00'), x = { ex: 'bench', kg: 40, reps: 8 };
  C.jot(s, x, 12, true, t0); C.jot(s, x, null, false, t0 + 36e5); assert.equal(s.sessions.length, 1); assert.deepEqual([s.sessions[0].sets.length, s.sessions[0].crowd, s.sessions[0].quiet], [2, 12, true]);
  C.jot(s, x, null, false, t0 + 6 * 36e5 - 1); assert.equal(s.sessions.length, 2); C.jot(s, x, null, false, t0 + 6 * 36e5 + 1); assert.equal(s.sessions.length, 3);
});

test('一句話記整次：動作、重量、組數、次數都讀得對，讀不懂就是空的', () => {
  const read = (t, s = st()) => C.parseLog(s, t).map(o => `${o.ex} ${o.sets.map(x => `${x.kg}x${x.reps}`).join(' ')}${o.guess ? ' ?' : ''}`).join(' / ');
  for (const [t, want] of [
    ['臥推 60 三組八下，划船 50 三組十下', 'bench 60x8 60x8 60x8 / cablerow 50x10 50x10 50x10'],
    ['深蹲 100x5x3', 'squat 100x5 100x5 100x5'], ['臥推 60 8 8 6', 'bench 60x8 60x8 60x6'], ['臥推60公斤8下兩組 70公斤5下', 'bench 60x8 60x8 70x5'],
    ['今天做了滑輪下拉四十公斤十二下兩組然後二頭彎舉十公斤十下兩組', 'latpull 40x12 40x12 / dbcurl 10x10 10x10'], ['60公斤臥推做了兩組八下', 'bench 60x8 60x8'],
    ['臥推六十三組八下', 'bench 60x8 60x8 60x8'], ['啞鈴臥推 20 磅 兩組十下', 'dbbench 9x10 9x10'],
    ['跑步機 30 分鐘', 'tread 0x30'], ['飛輪半小時', 'bike 0x30'], ['棒式 60 秒兩組', 'plank 0x60 0x60'], ['引體向上 8 下 兩組', 'pullup 0x8 0x8'],
    ['划船機 45 公斤 12 下 2 組', 'rowm 45x12 45x12'], ['划船機 20 分鐘', 'rower 0x20'], ['今天天氣很好', ''], ['臥推', ''], ['臥推 9999 公斤 8 下', ''],
  ]) assert.equal(read(t), want, t);
  assert.equal(read('臥推三組八下', st({ sessions: [ses(0, [set('bench', 55)])] })), 'bench 55x8 55x8 55x8 ?', '沒講重量就帶上次的');
  const mine = st({ sessions: [ses(0, times(3, () => set('dbrow', 22)))] }); assert.equal(read('划船 24 一組十下', mine), 'dbrow 24x10', '先當作你常做的那個'); assert.equal(read('划船 50 一組十下', mine), 'cablerow 50x10', '重量差太多就換一個'); assert.ok(C.parseLog(mine, '划船 50 一組十下')[0].alt.includes('dbrow'), '可以自己換回來');
  assert.deepEqual(['昨天深蹲 80 公斤 5 下', '前天練胸', '臥推 60'].map(C.daysAgo), [1, 2, 0]);
});

test('整次一起記：訓練中就加進去，講昨天就補在昨天', () => {
  const list = [{ ex: 'bench', sets: [{ kg: 60, reps: 8 }, { kg: 60, reps: 8 }] }, { ex: 'squat', sets: [{ kg: 80, reps: 5 }] }], now = +new Date('2026-12-23T20:00');
  let s = st(); C.logAll(s, list, 0, 20, true, now); assert.equal(s.sessions.length, 1); assert.deepEqual([s.sessions[0].sets.length, s.sessions[0].crowd, s.sessions[0].quiet], [3, 20, true]);
  s = st(); C.logAll(s, list, 1, 20, true, now); assert.deepEqual([C.ymd(s.sessions[0].start), s.sessions[0].end, s.sessions[0].crowd, s.sessions[0].sets.length], ['2026-12-22', null, null, 3]);
  s = st({ active: { start: now, sets: [], items: [{ ex: 'bench', sets: 3 }] } }); C.logAll(s, list, 0, null, false, now); assert.equal(s.sessions.length, 0); assert.equal(s.active.sets.length, 3); assert.deepEqual(s.active.items.map(i => i.ex), ['bench', 'squat']);
});

test('臨時改課表：聽得懂時間、器材、不想練的部位，排出來的真的照做', () => {
  for (const [t, want] of [
    ['今天只有 30 分鐘和啞鈴', { minutes: 30, only: ['db', 'mat'] }], ['不想練腿', { off: ['legs'] }], ['沒有槓鈴', { avoid: ['rack'] }], ['一個半小時', { minutes: 90 }],
    ['今天想練胸，但是史密斯有人在用', { avoid: ['smith'], mix: 'chest' }], ['腿推機壞了', { avoid: ['legpress'] }], ['肩膀痠，跳過', { off: ['shoulder'] }], ['肩膀痛', { off: ['shoulder'] }], ['在宿舍 20 分鐘', { minutes: 20, only: ['mat'] }], ['宿舍只有彈力帶', { only: ['band', 'mat'] }],
    ['半小時練屁股', { minutes: 30, mix: 'glute' }], ['不想練腿也沒有槓鈴', { avoid: ['rack'], off: ['legs'] }], ['今天好累', null], ['', null],
  ]) assert.deepEqual(C.parseWish(t), want, t);
  const s = st(); s.gyms.ncu.equip = NCU_EQUIP;
  for (const t of ['今天只有 30 分鐘和啞鈴', '在宿舍 20 分鐘', '不想練腿', '沒有槓鈴', '半小時練屁股', '只有單槓', '宿舍只有彈力帶']) {
    const w = C.parseWish(t), p = C.wishPlan(s, 0, w, {}), ex = p.items.map(i => EX[i.ex]); assert.ok(ex.length > 1, `${t} 只排到 ${ex.length} 個`); assert.ok(p.mins <= (w.minutes || 60), `${t} 排了 ${p.mins} 分鐘`);
    if (w.only) assert.ok(ex.every(e => w.only.includes(e.equip)), t); if (w.avoid) assert.ok(ex.every(e => !w.avoid.includes(e.equip)), t); if (w.off) assert.ok(ex.every(e => !w.off.includes(e.main)), t);
  }
});

test('AI 回的東西一律再檢查：清單外的代號、離譜的數字、亂寫的格式都丟掉', () => {
  assert.deepEqual(C.readMachine('{"name":"腿推機","equip":"legpress","moves":["legpress","no-such","bench"],"part":"legs"}'), { name: '腿推機', equip: 'legpress', moves: ['legpress'], part: 'legs' });
  assert.deepEqual(C.readMachine('{"name":"<b>不明</b>","equip":"nuke","moves":"bench","part":"x"}'), { name: '<b>不明</b>', equip: '', moves: ['bench'], part: 'chest' }); assert.deepEqual(C.readMachine('null'), { name: '', equip: '', moves: [], part: '' });
  assert.deepEqual(C.readMenu('[{"name":"雞腿飯","price":100,"kcal":750,"protein":35},{"name":"","kcal":1,"protein":1},{"name":"怪","kcal":-5,"protein":3},{"name":"沒價錢","price":0,"kcal":500,"protein":20}]'), [{ name: '雞腿飯', price: 100, k: 750, p: 35 }, { name: '沒價錢', price: null, k: 500, p: 20 }]); assert.deepEqual(C.readMenu('{}'), []);
  assert.deepEqual(C.readLog('[{"id":"bench","kg":60,"reps":8,"sets":3},{"id":"hack2","kg":1,"reps":1,"sets":1},{"id":"tread","kg":50,"reps":30,"sets":1},{"id":"squat","kg":80,"reps":0,"sets":2},{"id":"squat","kg":99999,"reps":5,"sets":999}]').map(o => [o.ex, o.sets.length, o.sets[0].kg]), [['bench', 3, 60], ['tread', 1, 0], ['squat', 1, 0]], '離譜的重量變 0，畫面會擋住不給記');
  assert.deepEqual(C.readWish('{"minutes":30,"only":["db","gun"],"off":["legs"],"mix":"nope"}'), { minutes: 30, only: ['db'], off: ['legs'] }); assert.equal(C.readWish('{"minutes":0,"only":[]}'), null); assert.throws(() => C.readWish('不是 JSON'));
  assert.deepEqual(C.readTable('["一234","三56","天機"]'), C.parseClasses('一234 三56'));
});

test('拍菜單：蛋白質夠的排前面，減脂的看同樣熱量有多少蛋白質', () => {
  const menu = [{ name: '炒飯', price: 80, k: 800, p: 18 }, { name: '雞胸餐', price: 120, k: 480, p: 42 }, { name: '排骨飯', price: 100, k: 950, p: 45 }], noon = +new Date('2026-12-23T12:00');
  let r = C.rankMenu(st({ inbody: [{ date: '2026-12-01', kg: 60 }] }), menu, noon); assert.equal(r.list.at(-1).name, '炒飯'); assert.ok(r.want >= 20 && r.want <= 50);
  r = C.rankMenu(st({ goal: 'cut', inbody: [{ date: '2026-12-01', kg: 60 }] }), menu, noon); assert.equal(r.list[0].name, '雞胸餐'); assert.equal(C.rankMenu(st(), menu, noon).want, 30, '還沒填體重就先抓 30 克'); assert.equal(menu[0].name, '炒飯', '不動到原本的');
});

test('InBody 報告：數字互相對得起來才算讀到，不確定的欄位留空', () => {
  const words = (kg, smm, fat) => [[kg, .30], [smm, .33], [fat, .36]].map(([t, y], i) => ({ t: String(t), x: .4 + i / 100, y })), text = 'InBody270 2026.12.20 10:35\n42.8 11.6 3.98 12.8 71.3\n71.3\n33.0\n12.8\n22.8\n18.0\n1634 kcal', page = { text, words: words(71.3, '33.0', 12.8) }, all = { kg: 71.3, pbf: 18, smm: 33, bmr: 1634, date: '2026-12-20' };
  assert.deepEqual(C.solveInbody([page, page]), all); assert.deepEqual(C.solveInbody([{ text: text.replace(/71\.3/g, '713').replace(/12\.8/g, '128'), words: words('713', '330', '128') }, page]), all, '小數點沒認出來');
  assert.deepEqual(C.solveInbody([{ text, words: [] }]), { ...all, smm: null }, '骨骼肌的位置對不上就不猜'); assert.deepEqual(C.solveInbody([page, page].map(p => ({ ...p, text: text.replace('1634 kcal', '') }))), { ...all, bmr: null });
  for (const t of ['', '電話 03-4227151 共 3 頁 2026/12/20 18:30', '雞腿飯 100 排骨飯 95 炒飯 80 1200 大卡', '71.3']) assert.equal(C.solveInbody([{ text: t, words: [] }]), null, t);
});

test('備份：匯出再匯入不變，壞資料會被擋掉', () => {
  const s = st({ name: '阿松', sessions: [ses(0, [set('bench')])], inbody: [{ date: '2026-12-01', kg: 70, smm: 32, pbf: 20, bmr: null }] });
  const r = C.readBackup(JSON.stringify(s));
  assert.deepEqual(r.sessions[0].sets, s.sessions[0].sets); assert.equal(r.inbody[0].kg, 70);
  assert.throws(() => C.readBackup('{"v":9}')); assert.throws(() => C.readBackup('oops'));
  s.sessions[0].sets.push(set('no-such'), set('bench', 'NaN', -5));
  assert.equal(C.readBackup(JSON.stringify(s)).sessions[0].sets.length, 1);
});

test('給 AI 的文字包含問題與近況', () => {
  const t = C.aiPrompt(st({ sessions: [ses(0, [set('bench')])] }), '怎麼練？', 45);
  assert.match(t, /怎麼練/); assert.match(t, /現在 45 人/); assert.match(t, /槓鈴臥推 40 kg × 10/);
  const me = st({ inbody: [{ date: '2026-12-01', kg: 71.3, smm: 33, pbf: 18 }] }), out = C.aiFacts(me, 45, false);
  assert.match(C.aiPrompt(me, '？', 45), /71\.3/); assert.doesNotMatch(out, /InBody|71\.3/); assert.match(out, /目標/);   // 直接送 Gemini 的不能有 InBody
  const pull = { ...me, sessions: [ses(0, [set('asspull', 20, 8)])] }; assert.match(C.aiFacts(pull, 0), /51\.3 kg × 8（輔助 20）/); assert.match(C.aiFacts(pull, 0, false), /輔助 20 kg × 8/); assert.doesNotMatch(C.aiFacts(pull, 0, false), /51\.3|115g/, '實際重量和蛋白質克數推得出體重，也不能送'); assert.match(C.aiFacts(pull, 0), /蛋白質目標 115g/);
});

test('Firebase 設定：沒開通是 null，開通就要三個欄位都有', async () => {
  const { FIREBASE } = await import('../docs/js/config.js');
  if (FIREBASE) for (const k of ['apiKey', 'authDomain', 'projectId']) assert.ok(FIREBASE[k], `config.js 少了 ${k}`);
});

test('手寫的身體數值表：前測後測分成兩次，% 換成公斤，亂填的丟掉', () => {
  const now = +new Date('2026-12-25T10:00:00+08:00'), row = x => ({ date: '', weight: 0, fat: 0, bmr: 0, muscle: 0, rate: 0, waist: 0, hip: 0, armL: 0, armR: 0, thighL: 0, thighR: 0, ...x });
  const [a, b] = C.readBody(JSON.stringify([row({ date: '12-15', weight: 70, fat: 17, rate: 38, armL: 30, armR: 31, thighL: 50 }), row({ date: '9-15', weight: 72.04, muscle: 33.1, rate: 40, waist: 85, bmr: 1600 })]), now);
  assert.deepEqual([a.date, b.date], ['2026-09-15', '2026-12-15'], '沒寫年份，照日期先後排'); assert.deepEqual([a.kg, a.smm, a.part, a.waist, a.bmr], [72, 33.1, false, 85, 1600]); assert.deepEqual([b.smm, b.part, b.bicep, b.thigh, b.waist], [26.6, true, 30.5, 50, null]);
  const day = d => C.readBody(JSON.stringify([row({ date: d, weight: 70 })]), now)[0].date;
  assert.deepEqual(['12/31', '115/3/2', '2026-02-30', '2027-01-01', '3月5日', '25-11-02', 'x'].map(day), ['2025-12-31', '2026-03-02', '', '', '2026-03-05', '2025-11-02', '']);
  assert.deepEqual(C.readBody(JSON.stringify([row({ weight: 9999 }), row({})]), now), []); assert.equal(C.readBody('{}').length, 0);
  const st = C.fresh(); C.putBody(st, [{ date: '2026-12-15', kg: 70, smm: 30, waist: 80 }]); C.putBody(st, [{ date: '2026-12-15', kg: 71, smm: null, hip: 95 }, { date: '2026-09-15', kg: 72 }]);
  assert.deepEqual(st.inbody.map(i => [i.date, i.kg, i.smm, i.waist, i.hip]), [['2026-09-15', 72, null, undefined, undefined], ['2026-12-15', 71, 30, 80, 95]]); assert.equal(C.readBackup(JSON.stringify(st)).inbody[1].waist, 80); assert.deepEqual(C.bodyLines(st).map(x => x.k), ['kg', 'smm', 'waist', 'hip']);
});

test('還能再做幾下：太輕鬆就加快、讀回來不會掉、報告數得到', () => {
  const go = (rirs, reps, kg = 40, ex = 'dbbench') => C.suggest(st({ sessions: [ses(0, rirs.map(rir => ({ ...set(ex, kg, reps), ...(rir != null && { rir }) })))] }), ex), { hi } = C.target(st(), 'dbbench');
  assert.equal(go([null, null], hi).kg, 41); assert.equal(go([3, 4], hi).kg, 42); assert.equal(go([4, 1], hi).kg, 41);
  assert.equal(go([1, 4], hi - 3).reps, hi - 1); assert.equal(go([1, 1], hi - 3).reps, hi - 2);
  assert.ok(go([4, 4], C.target(st(), 'latpull').hi, 40, 'latpull').kg > go([1, 1], C.target(st(), 'latpull').hi, 40, 'latpull').kg);
  const back = C.readBackup(JSON.stringify(st({ sessions: [ses(0, [{ ...set('bench'), rir: 0 }, { ...set('bench'), rir: 9 }, set('bench')])] }))).sessions[0].sets;
  assert.deepEqual(back.map(x => x.rir), [0, undefined, undefined]); assert.deepEqual(C.hard([{ rir: 0 }, { rir: 4 }, {}]), { n: 1, all: 2 });
});

test('熱身組：越來越重、不超過正式組、練過同部位就不用', () => {
  const w = (id, kg, sets = []) => C.warmup(st({ active: { start: MON, sets } }), id, kg);
  assert.deepEqual(w('bench', 60), [{ kg: 25, reps: 8 }, { kg: 35, reps: 5 }, { kg: 47.5, reps: 3 }]); assert.deepEqual(w('bench', 20), []); assert.deepEqual(w('bench', 30), [{ kg: 20, reps: 8 }, { kg: 25, reps: 3 }]);
  assert.deepEqual(w('lateral', 6), [{ kg: 4, reps: 6 }]); assert.deepEqual(w('bench', 60, [set('dbbench')]), []); assert.deepEqual(w('plank', 0), []);
  for (const x of w('asspull', 30)) assert.ok(x.kg > 30 && x.kg < 65);
  for (const e of LIST) for (const kg of [5, 12, 40, 100]) { const l = w(e.id, kg).map(x => x.kg); assert.equal(new Set(l).size, l.length, e.id); }
});

test('聊天：壞資料丟掉、約的時間誰能答應、一起練過要兩邊那天都有練', () => {
  const at = '2026-12-14T18:00', m = (u, t, k, v) => ({ u, t, k, v }), chat = [m('a', 1, 'meet', `${at}|中大運動中心`), m('a', 2, 'yes', '1')];
  assert.equal(C.meetsIn(chat)[0].state, 'ask', '自己不能答應自己約的'); chat.push(m('b', 3, 'yes', '1')); assert.deepEqual(C.meetsIn(chat), [{ id: '1', by: 'a', at, place: '中大運動中心', state: 'yes' }]); assert.equal(C.meetsIn([...chat, m('a', 4, 'no', '1'), m('b', 5, 'yes', '1')])[0].state, 'no', '取消了就不能再答應');
  assert.deepEqual(C.readChat([null, 5, { k: 'x', v: 'a', t: 1 }, { k: 'text', v: 5, t: 1 }, { k: 'text', v: 'a' }, m('a', 1, 'text', 'x'.repeat(300))]).map(x => x.v.length), [200]); assert.deepEqual(C.meetsIn([m('a', 1, 'meet', '昨天|家')]), []);
  const now = MON + 5 * 36e5, p = { id: 'a_b', uids: ['a', 'b'], log: chat.map(x => ({ ...x, t: x.t + 1.7e12, v: x.v === '1' ? String(1.7e12 + 1) : x.v })) }, pal = { uid: 'b', name: '小美', didAt: MON + 36e5 }, s = st({ sessions: [ses(0, [set('bench')])] });
  const r = C.meetUp(s, [p], [pal], now); assert.deepEqual(r.days, ['2026-12-14']); assert.equal(Object.values(r.add)[0].name, '小美'); assert.deepEqual(C.meetUp(s, [p], [{ ...pal, didAt: MON - C.DAY }], now).days, []); assert.deepEqual(C.meetUp(st(), [p], [pal], now).days, []);
  Object.assign(s.meets, r.add); s.paired['2026-12-14'] = 1; assert.equal(C.meetUp(s, [p], [pal], now), null, '記過就不用再改'); assert.equal(C.nextMeets(s, MON - 36e5).length, 1); assert.equal(C.nextMeets(s, now).length, 0);
  assert.equal(C.unread(st({ read: { a_b: 1.7e12 + 1 } }), p, 'a'), 1); const back = C.readBackup(JSON.stringify({ ...s, read: { a_b: 5, '<b>': 1 }, visits: { '2026-12-14': 1, x: 1 }, lead: 'pet' })); assert.deepEqual([back.meets, back.paired, back.read, back.visits, back.lead], [s.meets, s.paired, { a_b: 5 }, { '2026-12-14': 1 }, 'pet']);
});

test('參觀小鎮：包起來再打開一樣，別人亂塞的東西畫不出來就丟掉', async () => {
  const { pack, unpack } = await import('../docs/js/guest.js'), { inCity } = await import('../docs/js/campus.js'), R = await import('../docs/js/rewards.js'), s = C.settle(st({ sessions: times(20, i => ses(-i * 2, times(5, () => set(['bench', 'squat', 'latpull'][i % 3])))), own: { camp: 900, wheel: 9800 }, steps: { '2026-12-01': 9000, '2026-11-01': 4000 }, met: { egg: '2026-12-01' } }));
  const z = pack(s, R.rewards(s)), g = unpack(z); const same = l => l.map(b => `${b.at} ${b.part} ${b.lv}`).sort(); assert.ok(z.length < 1500, String(z.length)); assert.deepEqual(same(g.list), same(C.town(s))); assert.deepEqual(g.decos.map(b => b.deco), ['camp']); assert.deepEqual(g.land, ['wheel']); assert.equal(g.garden.n, 13); assert.ok(!/2026-12-14|kg|60/.test(z), '沒有日期和重量');
  // 練了好幾年、什麼都有的小鎮，也不能超過資料庫一份的上限
  const big = st({ inbody: [{ date: '2020-01-01', kg: 70, smm: 32, pbf: 18, bmr: 1600 }] }), want = C.macros(big).k, { GOODS } = await import('../docs/js/goods.js'); for (let i = 1; i < 1200; i++) big.food[C.ymd(Date.now() - i * C.DAY)] = { goal: 100, kcal: want, items: [{ name: '便當', p: 150, k: want }] }; for (const g of Object.values(GOODS)) if (g.slot !== 'theme') big.own[g.id] = 1;
  C.settle(big); const rb = R.rewards(big), full = pack(big, { ...rb, marks: Object.keys(R.MARKS) }); assert.ok(C.town(big).length > 2000, String(C.town(big).length)); assert.ok(full.length < 12000, `包起來 ${full.length} 個字`); assert.equal(unpack(full).marks.length, 210); assert.deepEqual(same(unpack(full).list), same(C.town(big)), '一棟都不能少');
  for (const bad of ['', 'x', '{}', '[]', '{"v":3}']) assert.equal(unpack(bad), null); assert.equal(unpack('{"v":2}').list.length, 0); assert.deepEqual(unpack(JSON.stringify({ v: 2, key: ['chest 2', 'back 99', '<b> 1'], lots: '# $%#"~' })).list.map(b => [b.part, b.lv, b.at]), [['chest', 2, 0], ['chest', 2, 4]]);
  // 朋友還沒更新，傳來舊的寫法
  const w = unpack(JSON.stringify({ v: 1, list: [['chest', 1, 0], ['chest', 1, 0], ['<b>', 1, 1], ['back', 99, 2], ['legs', 1, 1e9], 5], decos: [['camp', 0], ['wheel', 5]], open: [['taipei101', 0, 0], ['taipei101', -12, -4], ['jiufen', -12, -4], ['wheel', 20, 2], ['cone', 0, 1], ['nope', 1, 1]], bed: [['2026-12', 1e9]], crew: ['egg', 'zzz'], theme: '<x>' }));
  assert.equal(w.list.length, 1); assert.equal(w.decos.length, 0); assert.deepEqual(w.marks, ['taipei101', 'jiufen', 'cone']); assert.deepEqual([w.at.taipei101, w.at.jiufen, w.at.cone], [R.HOMES.taipei101, R.HOMES.jiufen, [0, 1]], '地圖重排以前包的：校園裡的照舊，校外的地標回園區'); assert.ok(inCity(...w.at.wheel), '大型建築去新城'); assert.deepEqual(unpack(JSON.stringify({ v: 2, plan: 2, open: [['taipei101', 0, 0], ['jiufen', ...R.HOMES.jiufen], ['wheel', ...R.HOMES.jiufen]] })).marks, ['jiufen'], '新的寫法放錯位置就丟掉'); assert.equal(w.garden.n, 0); assert.deepEqual(w.crew, ['egg']); assert.equal(w.theme, '');
});

test('活動總覽：從第一天算起，天數多了合成一週、一個月一格；平均只算有記的日子', () => {
  const now = +new Date('2026-12-29T19:00:00+08:00'), at = n => C.ymd(now - n * C.DAY), s = { ...C.fresh(), since: now - 9 * C.DAY, steps: { [at(0)]: 8000, [at(2)]: 4000 }, move: { [at(0)]: { min: 95, kcal: 520, km: 5.5 }, [at(4)]: { min: 20 } } }, a = C.moveAll(s, now);
  assert.deepEqual([a.first, a.n, a.step, a.rows.length, a.days, a.full], [at(9), 10, 'day', 10, 3, 1]); assert.deepEqual([a.sum.steps, a.avg.steps, a.avg.min, a.avg.burn, a.top.steps.d], [12000, 6000, 58, 0, at(0)]); assert.equal(a.rows[8].steps, undefined, '沒記的那天是空的，不是 0'); assert.deepEqual([a.rows[9].steps, a.rows[9].km], [8000, 5.5]);
  s.steps[at(12)] = 100; assert.equal(C.moveAll(s, now).first, at(12), '補記更早的日子，就從那天算起');
  const w = C.moveAll({ ...s, since: now - 200 * C.DAY }, now), last = w.rows.at(-1); assert.equal(w.step, 'week'); assert.equal(w.rows.reduce((n, r) => n + r.n, 0), 4); assert.deepEqual([last.steps, last.n, last.last], [8000, 1, at(0)]); assert.ok(w.rows.length < 32);
  const m = C.moveAll({ ...s, since: now - 900 * C.DAY }, now); assert.equal(m.step, 'month'); assert.equal(m.rows.length, 30); assert.equal(m.rows.at(-1).steps, 4033, '（8000 + 4000 + 100）÷ 3 天');
  const none = C.moveAll({ ...C.fresh(), since: now }, now); assert.deepEqual([none.n, none.days, none.avg.steps], [1, 0, 0]);
});
