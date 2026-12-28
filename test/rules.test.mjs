// 好友圈的安全規則：正常操作要過，壞人的操作要擋
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Store, Time } from './rules.mjs';

const RULES = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), CODE = { ann: 'AAAAA2', bob: 'BBBBB2', cat: 'CCCCC2' };
const card = (name, code, more = {}) => ({ name, code, level: 3, cones: 4, grow: '10,20,30,40,50,60', wk: '2026-12-21', days: 1, did: '全身 A，10 組', didAt: 1, cheers: [], ...more });
const yes = (v, m) => assert.ok(v, m), no = (v, m) => assert.ok(!v, m);
const world = () => { const s = new Store(RULES); for (const [u, c] of Object.entries(CODE)) yes(s.write(u, [`codes/${c}`, { uid: u }], [`users/${u}`, card(u, c)]), u); return s; };
const ask = (from, to, more = {}) => { const uids = [from, to].sort(); return [`friends/${uids.join('_')}`, { uids, by: from, state: 'ask', name: from, code: CODE[to], ...more }]; };
const edit = (s, p, more) => [p, { ...s.docs.get(p), ...more }], drop = by => ({ state: 'no', name: '', code: '', by });
const befriend = (s, a, b) => { const q = ask(a, b); yes(s.write(a, q)); yes(s.write(b, edit(s, q[0], { state: 'yes', by: b }))); return q[0]; };

test('名片：只能寫自己的，欄位不能多也不能少', () => {
  const s = world(), mine = more => s.write('ann', ['users/ann', card('ann', CODE.ann, more)]);
  yes(mine()); no(s.write('bob', ['users/ann', card('ann', CODE.ann)]), '改別人的'); no(s.write(null, ['users/ann', card('ann', CODE.ann)]), '沒登入');
  for (const more of [{ kg: 70 }, { name: '一'.repeat(13) }, { name: '' }, { name: 5 }, { code: 'abc' }, { level: '9' }, { level: -1 }, { cones: 1e6 }, { grow: '1,2' }, { wk: '昨天' }, { days: 8 }, { did: 'x'.repeat(61) }, { did: ['x'] }, { didAt: 'x' }, { cheers: 'x' }, { cheers: Array(201).fill('x') }]) no(mine(more), JSON.stringify(more).slice(0, 60));
  const { did, ...short } = card('ann', CODE.ann); no(s.write('ann', ['users/ann', short]), '少欄位');
  no(s.write('bob', ['users/ann', null])); yes(s.write('ann', ['users/ann', null]));
});

test('名片：陌生人、還沒同意、已經移除的都看不到', () => {
  const s = world(), sees = (who, whose) => !!s.get(who, `users/${whose}`);
  yes(sees('ann', 'ann')); no(sees('bob', 'ann')); no(sees(null, 'ann')); no(s.list('bob', 'users', () => true), '不能列出所有人');
  const q = ask('ann', 'bob'); yes(s.write('ann', q)); no(sees('ann', 'bob'), '只是送了邀請'); no(sees('bob', 'ann'));
  yes(s.write('bob', edit(s, q[0], { state: 'yes', by: 'bob' }))); yes(sees('ann', 'bob')); yes(sees('bob', 'ann')); no(sees('cat', 'ann')); no(s.list('bob', 'users', () => true));
  yes(s.write('ann', edit(s, q[0], drop('ann')))); no(sees('bob', 'ann')); no(sees('ann', 'bob'));
});

test('擊掌：好友一人一次，動不到別的', () => {
  const s = world(), p = 'users/ann', clap = (who, cheers, more = {}) => s.write(who, edit(s, p, { cheers, ...more })); befriend(s, 'ann', 'bob');
  no(clap('cat', ['cat']), '不是好友'); yes(clap('bob', ['bob'])); no(clap('bob', ['bob', 'bob']), '灌票'); no(clap('bob', ['bob', 'cat']), '冒用別人'); no(clap('bob', ['bob'], { level: 99 }), '順便改等級');
  befriend(s, 'cat', 'ann'); yes(clap('cat', ['bob', 'cat'])); no(clap('cat', ['cat']), '拿掉別人的'); yes(clap('bob', ['cat']), '收回自己的'); yes(clap('ann', []), '下次練完重新計算');
  const many = Array.from({ length: 200 }, (_, i) => 'u' + i); yes(clap('ann', many)); no(clap('bob', [...many, 'bob']), '超過上限');
});

test('代碼：要完整代碼才查得到，不能搶別人的', () => {
  const s = world();
  yes(s.get('bob', 'codes/AAAAA2').data.uid === 'ann'); no(s.get(null, 'codes/AAAAA2')); no(s.list('bob', 'codes', () => true)); yes(s.get('bob', 'codes/ZZZZZ2').data === null);
  no(s.write('bob', ['codes/DDDDD2', { uid: 'ann' }])); no(s.write('bob', ['codes/DDDDD2', { uid: 'bob', x: 1 }])); no(s.write('bob', ['codes/AAAAA2', { uid: 'bob' }]), '蓋掉別人的'); no(s.write('bob', ['codes/abc', { uid: 'bob' }])); no(s.write('bob', ['codes/AAAAA2', null])); yes(s.write('ann', ['codes/AAAAA2', null]));
});

test('加好友：要有對方代碼，只有對方能同意', () => {
  const s = world(), bad = more => no(s.write('ann', ask('ann', 'bob', more)), JSON.stringify(more));
  bad({ code: CODE.cat }); bad({ code: CODE.ann }); bad({ code: 'ZZZZZ2' }); bad({ state: 'yes' }); bad({ by: 'bob' }); bad({ name: '一'.repeat(13) }); bad({ uids: ['bob', 'ann'] }); bad({ uids: ['ann', 'bob', 'cat'] }); bad({ uids: ['ann', 'bob', 'ann'] }); bad({ extra: 1 });
  no(s.write('ann', ['friends/ann_ann', { uids: ['ann', 'ann'], by: 'ann', state: 'ask', name: 'a', code: CODE.ann }]), '加自己'); no(s.write('cat', ask('ann', 'bob')), '幫別人牽線'); no(s.write('ann', ['friends/xx', ask('ann', 'bob')[1]]));
  no(s.write('bob', ['friends/bob_ann', { ...ask('bob', 'ann')[1], uids: ['bob', 'ann'] }]), '順序顛倒會變成第二份，能繞過封鎖');
  const q = ask('ann', 'bob'), p = q[0]; yes(s.write('ann', q)); no(s.write('ann', edit(s, p, { state: 'yes' })), '自己同意自己'); no(s.write('ann', edit(s, p, { ...drop('ann'), state: 'yes' })), '清掉暱稱混進另一條規則'); no(s.write('cat', edit(s, p, { state: 'yes', by: 'cat' }))); no(s.write('cat', [p, null]), '第三人刪掉');
  for (const more of [{ by: 'ann' }, { name: '改名' }, { uids: ['bob', 'cat'] }, { state: '也許' }]) no(s.write('bob', edit(s, p, { state: 'yes', by: 'bob', ...more })), JSON.stringify(more));
  yes(s.list('ann', 'friends', d => d.uids.includes('ann'))); no(s.list('cat', 'friends', () => true)); yes(s.write('bob', edit(s, p, { state: 'yes', by: 'bob' })));
});

test('移除：對方不能再加，動作的人可以重來', () => {
  const s = world(), p = befriend(s, 'ann', 'bob');
  no(s.write('cat', edit(s, p, drop('cat')))); for (const more of [{ name: 'ann' }, { code: CODE.bob }, { by: 'bob' }, { uids: ['ann', 'cat'] }]) no(s.write('ann', edit(s, p, { ...drop('ann'), name: '', ...more })), JSON.stringify(more)); yes(s.write('ann', edit(s, p, drop('ann'))));
  no(s.write('bob', ask('bob', 'ann')), '被移除的人重送'); no(s.write('bob', [p, null]), '刪掉紀錄再送'); no(s.write('bob', edit(s, p, { state: 'yes', by: 'bob' }))); no(s.write('bob', edit(s, p, drop('bob'))), '搶走決定權');
  yes(s.write('ann', [p, null])); yes(s.write('ann', ask('ann', 'bob'))); yes(s.write('ann', [p, null]), '收回邀請');
});

test('隊伍：只能動自己那格，最多 6 人，隊長才能移除別人', () => {
  const s = world(), T = 'teams/TTTTT2', m = (name, now = 0, more = {}) => ({ name, level: 1, wk: '2026-12-21', now, prev: 0, ...more }), team = more => ({ ...s.docs.get(T), ...more }), save = (who, d) => s.write(who, [T, d]);
  const start = { uids: ['ann'], who: { ann: m('a') } };
  for (const more of [{ uids: ['ann', 'bob'] }, { who: { ann: m('a'), bob: m('b') } }, { note: 1 }, { who: { ann: m('a', 99) } }]) no(save('ann', { ...start, ...more }), JSON.stringify(more)); no(s.write('ann', ['teams/x', start])); no(save('bob', start)); yes(save('ann', start));
  const join = u => save(u, team({ uids: [...team().uids, u], who: { ...team().who, [u]: m(u) } })), mine = (u, cell) => save(u, team({ who: { ...team().who, [u]: cell } }));
  no(save('bob', team({ uids: ['ann', 'cat'], who: { ...team().who, cat: m('c') } })), '幫別人加入'); no(save('bob', team({ uids: ['bob', 'ann'], who: { ...team().who, bob: m('b') } })), '插隊當隊長'); no(save('bob', team({ uids: ['ann', 'bob'], who: { ann: m('a', 7), bob: m('b') } })), '順便改別人'); no(save('bob', team({ uids: ['ann', 'bob'], who: { ...team().who, bob: m('b') }, note: 1 })));
  yes(join('bob')); no(join('bob'), '重複加入'); yes(mine('bob', m('b', 2))); no(save('bob', team({ who: { ...team().who, ann: m('a', 3) } }))); no(mine('cat', m('c')), '沒加入就寫');
  for (const cell of [m('b', 8), m('b', 0, { prev: 8 }), m('b', 0, { kg: 80 }), m('', 0), m('b', 0, { level: 1000 }), m('b', 0, { wk: 'x' })]) no(mine('bob', cell), JSON.stringify(cell));
  for (const u of ['cat', 'dan', 'eve', 'fay']) yes(join(u)); no(join('gus'), '第 7 個');
  const less = (...u) => team({ uids: team().uids.filter(x => !u.includes(x)), who: Object.fromEntries(Object.entries(team().who).filter(([k]) => !u.includes(k))) });
  no(save('bob', less('cat')), '隊員踢人'); no(save('gus', less('cat'))); no(save('ann', less('cat', 'dan')), '一次踢兩個'); no(save('ann', { ...less('cat'), who: team().who }), '留下殘影');
  no(save('bob', { ...less('bob'), uids: [...less('bob').uids].reverse() }), '離開時換隊長'); no(save('bob', { ...less('bob'), who: { ...less('bob').who, ann: m('a', 7) } }), '離開時改別人'); no(save('bob', { ...less('bob'), note: 1 }));
  yes(save('ann', less('cat'))); yes(save('ann', less('ann')), '隊長離開'); yes(save('bob', less('dan')), '下一位接隊長'); no(save('bob', null), '還有人就刪'); yes(save('bob', less('eve'))); yes(save('fay', less('fay'))); no(save('fay', null)); no(save('bob', less('bob')), '最後一個人要用刪除'); yes(save('bob', null));
  yes(save('ann', start)); yes(s.get('bob', T)); no(s.get(null, T)); no(s.list('bob', 'teams', () => true)); yes(s.list('ann', 'teams', d => d.uids.includes('ann')));
});

test('現場回報：一人一種一份，一分鐘一次', () => {
  const s = world(), r = (uid, more = {}) => ({ equip: 'rack', uid, busy: true, at: Store.NOW, ...more }), put = (who, id, d) => s.write(who, [`reports/${id}`, d]);
  for (const more of [{ uid: 'cat' }, { busy: '是' }, { at: 5 }, { note: '髒話' }]) no(put('ann', 'rack_ann', r('ann', more)), JSON.stringify(more)); no(put('ann', 'RACK!_ann', r('ann', { equip: 'RACK!' })));
  yes(put('ann', 'rack_ann', r('ann'))); no(put('bob', 'rack_ann', r('bob'))); no(put('bob', 'rack_cat', r('cat')), '假冒別人'); no(put('bob', 'lat_bob', r('bob')), '編號對不上'); no(put(null, 'rack_x', r('x')));
  s.now += 3e4; no(put('ann', 'rack_ann', r('ann', { busy: false })), '太快'); s.now += 4e4; no(put('ann', 'rack_ann', r('ann', { note: 1 }))); yes(put('ann', 'rack_ann', r('ann', { busy: false })));
  yes(s.list('bob', 'reports', () => true)); no(s.list(null, 'reports', () => true)); no(put('bob', 'rack_ann', null)); yes(put('ann', 'rack_ann', null));
});

test('沒寫到的地方一律不能碰', () => { const s = world(); no(s.write('ann', ['other/x', { a: 1 }])); no(s.get('ann', 'other/x')); no(s.write('ann', ['users/ann/x/y', { a: 1 }])); });

test('上線狀態：只有好友看得到，只能寫自己的，不能多塞東西', () => {
  const s = world(), d = (more = {}) => ({ on: 1, seen: Store.NOW, move: '槓鈴臥推', moveAt: 1, me: 'hat:cap.1,top:tee.0', pet: '', ...more }), put = (who, uid, x) => s.write(who, [`live/${uid}`, x]);
  yes(put('ann', 'ann', d())); yes(put('ann', 'ann', d({ on: 0, seen: null, me: '' })), '不顯示上線'); no(put('bob', 'ann', d()), '寫別人的'); no(put(null, 'ann', d()));
  for (const more of [{ kg: 80 }, { on: 3 }, { on: true }, { seen: 5 }, { move: '一'.repeat(21) }, { move: 5 }, { moveAt: 'x' }, { me: 'hat:<b>.0' }, { me: 5 }, { pet: 'hat:cap.1;' }, { me: 'hat:cap.1,'.repeat(31) }]) no(put('ann', 'ann', d(more)), JSON.stringify(more));
  const { pet, ...short } = d(); no(put('ann', 'ann', short), '少欄位'); no(s.get('bob', 'live/ann'), '還不是好友'); befriend(s, 'ann', 'bob'); yes(s.get('bob', 'live/ann')); no(s.get('cat', 'live/ann')); no(s.list('bob', 'live', () => true)); no(put('bob', 'ann', null)); yes(put('ann', 'ann', null));
});

test('雲端備份：好友也讀不到，別台先寫過就要先合併', () => {
  const s = world(), d = (n, was, more = {}) => ({ z: new Uint8Array(100), n, was, at: Store.NOW, ...more }), put = (who, uid, x) => s.write(who, [`saves/${uid}`, x]); befriend(s, 'ann', 'bob');
  no(put('ann', 'ann', d(50, 40)), '還沒有第一份，was 要是 0'); yes(put('ann', 'ann', d(50, 0))); no(put('ann', 'ann', d(60, 0)), '沒看過雲端那份就想蓋掉'); no(put('ann', 'ann', d(60, 40)), '看到的是舊的'); yes(put('ann', 'ann', d(60, 50)));
  for (const x of [d(70, 60, { z: '文字' }), d(70, 60, { z: new Uint8Array(900001) }), d(70, 60, { at: 5 }), d(70, 60, { note: 1 }), d('70', 60), d(0, 60)]) no(put('ann', 'ann', x)); no(put('bob', 'ann', d(70, 60)));
  yes(s.get('ann', 'saves/ann')); no(s.get('bob', 'saves/ann'), '好友不行'); no(s.get(null, 'saves/ann')); no(s.list('ann', 'saves', () => true)); no(put('bob', 'ann', null));
  yes(put('ann', 'ann', null)); no(put('ann', 'ann', d(70, 60)), '別台刪掉之後，這台不會又把它寫回去'); yes(put('ann', 'ann', d(80, 0)), '重新打開'); no(put('ann', 'ann', d(90, 60)), '刪掉重來的跟舊的不會撞號');
});

test('檢舉：要真的是他說過的那一則，寫進去以後誰都讀不到；封鎖以後對方加不回來', () => {
  const s = world(), id = befriend(s, 'ann', 'bob'); s.docs.set(id, { ...s.docs.get(id), log: [{ u: 'ann', t: 1700000000001, k: 'text', v: '嗨' }, { u: 'bob', t: 1700000000002, k: 'text', v: '難聽的話' }] });
  const flag = (by, who, more = {}) => ({ by, who, name: who, why: 'harass', kind: 'text', text: '難聽的話', said: 1700000000002, no: 1, note: '', at: new Time(s.now), ...more }), put = (u, d, key = `flags/${d.by}_${d.who}_${d.said}`) => s.write(u, [key, d]);
  yes(put('ann', flag('ann', 'bob'))); yes(put('ann', flag('ann', 'bob', { note: '一直傳' })), '同一則改一下補充'); no(s.get('ann', 'flags/ann_bob_1700000000002')); no(s.get('bob', 'flags/ann_bob_1700000000002')); no(s.list('bob', 'flags', () => true)); no(s.write('bob', ['flags/ann_bob_1700000000002', null]), '自己刪掉');
  for (const more of [{ text: '他沒說過' }, { no: 0 }, { said: 1700000000009 }, { kind: 'sticker' }, { why: '沒有原因' }, { note: 'x'.repeat(201) }, { by: 'cat' }, { x: 1 }]) no(put('ann', flag('ann', 'bob', more)), JSON.stringify(more).slice(0, 40)); no(put('cat', flag('cat', 'bob')), '不認識的人'); no(put('ann', flag('ann', 'ann', { text: '嗨', no: 0, said: 1700000000001 })), '檢舉自己'); no(put('ann', flag('ann', 'bob'), 'flags/xx'));
  yes(put('ann', flag('ann', 'bob', { kind: 'name', text: '', said: 0, no: 0 })), '名字或造型'); no(put('cat', flag('cat', 'bob', { kind: 'name', text: '', said: 0, no: 0 })));
  yes(s.write('ann', edit(s, id, { ...drop('ann'), log: [] }))); no(s.write('bob', ask('bob', 'ann')), '封鎖以後加不回來'); yes(s.write('ann', [id, null])); yes(s.write('bob', ask('bob', 'ann')), '解除以後可以');
});

test('聊天：好友才能傳，只能在最後面加自己的一則，滿 40 則擠掉最舊的', () => {
  const s = world(), id = befriend(s, 'ann', 'bob'), msg = (u, v = '嗨', more = {}) => ({ u, t: s.now, k: 'text', v, ...more }), log = () => s.docs.get(id).log || [], put = (who, l) => s.write(who, edit(s, id, { log: l }));
  yes(put('ann', [msg('ann')])); yes(put('bob', [...log(), msg('bob')])); no(put('ann', [...log(), msg('bob')]), '假裝是別人'); no(put('cat', [...log(), msg('cat')]), '外人'); no(put(null, [...log(), msg('ann')]), '沒登入');
  no(put('ann', [msg('ann')]), '刪別人的'); no(put('ann', []), '清空'); no(put('ann', [msg('bob', '改過'), ...log().slice(1), msg('ann')]), '改內容'); no(put('ann', [...log(), msg('ann'), msg('ann')]), '一次兩則');
  for (const more of [{ v: '' }, { v: 'x'.repeat(201) }, { v: 5 }, { k: 'T' }, { t: 1 }, { t: s.now + 9e8 }, { x: 1 }]) no(put('ann', [...log(), msg('ann', '嗨', more)]), JSON.stringify(more).slice(0, 40)); no(put('ann', [...log(), 'x']), '不是 map');
  while (log().length < 40) yes(put('ann', [...log(), msg('ann', String(log().length))])); no(put('ann', [...log(), msg('ann')]), '41 則'); yes(put('bob', [...log().slice(1), msg('bob', '新的')])); assert.equal(log().length, 40); no(put('bob', [...log().slice(2), msg('bob')]), '少兩則');
  no(s.write('ann', edit(s, id, { log: [...log().slice(1), msg('ann')], state: 'no' })), '順便改狀態'); no(s.write('ann', edit(s, id, drop('ann'))), '移除要清掉聊天'); yes(s.write('ann', edit(s, id, { ...drop('ann'), log: [] }))); no(put('ann', [msg('ann')]), '已經移除');
  const q = ask('cat', 'bob'); yes(s.write('cat', q)); no(s.write('cat', edit(s, q[0], { log: [msg('cat')] })), '還沒同意');
});

test('小鎮：只有自己能改，好友看得到', () => {
  const s = world(), put = (who, more = {}) => s.write(who, ['towns/ann', { z: '{}', at: Store.NOW, ...more }]); yes(put('ann')); no(put('bob')); no(put('ann', { z: 'x'.repeat(30001) })); no(put('ann', { kg: 1 })); no(put('ann', { at: 5 }));
  no(s.get('bob', 'towns/ann')); befriend(s, 'ann', 'bob'); yes(s.get('bob', 'towns/ann')); no(s.get('cat', 'towns/ann')); yes(s.write('ann', ['towns/ann', null]));
});

test('世界魔王：總和只能多出自己新打的那幾下', () => {
  const s = world(), W = 'world/2026-12-28', hit = (who, n, sum, ppl, more = {}) => s.write(who, [`${W}/hits/${who}`, { n, ...more }], [W, { n: sum, who: ppl }]);
  no(s.write('ann', [W, { n: 5, who: 1 }]), '沒有自己的那份'); no(hit('ann', 5, 50, 1), '多報'); no(hit('ann', 5, 5, 9), '灌人數'); yes(hit('ann', 5, 5, 1)); yes(hit('bob', 7, 12, 2)); no(hit('ann', 9, 12, 2), '總和沒跟著加'); no(hit('ann', 9, 16, 3), '重複算人數'); yes(hit('ann', 9, 16, 2));
  no(hit('ann', 101, 108, 2), '超過一個人的上限'); no(hit('ann', 3, 10, 2), '變少'); no(s.write('bob', [`${W}/hits/ann`, { n: 10 }]), '改別人的'); no(hit(null, 1, 17, 3)); no(s.write('cat', ['world/abc/hits/cat', { n: 1 }], ['world/abc', { n: 1, who: 1 }]), '不是日期');
  yes(s.get('cat', W)); no(s.get(null, W)); no(s.get('bob', `${W}/hits/ann`), '看不到別人打多少'); yes(s.write('ann', [`${W}/hits/ann`, null]));
});
