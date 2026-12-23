// 好友圈的安全規則：正常操作要過，壞人的操作要擋
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Store } from './rules.mjs';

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
