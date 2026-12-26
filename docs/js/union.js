// 學生會扭蛋的規則：不限時間，一共十二輪，一輪三十顆：五個大獎、五個中獎、二十個小獎。五個大獎都轉到了，下一輪就開
// 存檔跟松果賞放在一起：st.draw = { union0001: { 7: 'duck', 37: 'ncugirl' } }，第幾顆是什麼；特別獎記在那一顆的號碼加 30
import { boss, intake, monday, quests, weekly, ymd } from './core.js';

const many = (id, n) => Array(n).fill(id);
export const SIZE = 30, PRICE = 120, LUCK = .005, SURE = 120, SINCE = '2026-12-26';
export const SPECIALS = ['bsketc', 'ncugirl', 'ncuboy'];   // 特別獎：每一顆另外有 0.5% 會多掉一個，三個都有了就不再掉
export const PIECES = [1, 1, 1, 1, 2, 2, 4, 4, 8, 8, 16, 16];   // 學生會館每一輪給幾份。加起來 64，十二輪都轉到，剛好蓋到第 7 級
// 夥伴帶著自己的姿勢來；特別獎的兩個人連飾品也一起帶來
export const WITH = { duck: ['ppaddl'], foxy: ['pspeec'], batty: ['phangr'], frogy: ['ppuddl'], hedge: ['pcurls'], sloth: ['ppullo'], ncugirl: ['pvsign', 'kapob'], ncuboy: ['pentry', 'herof'] };
// 每一輪 [名字, 一句話, 大獎（第一個一定是學生會館）, 中獎, 看板的三個顏色, 字的顏色]
export const ROUNDS = [
  ['新生週', '剛搬進宿舍，路都還不認得，湖邊的鴨子先認識你了。', ['guild', 'duck', 'breadb', 'wlarc', 'freshk'], ['wellz', 'pack', 'hoodie', 'pselfie', 'lamps'], ['#FFF4D9', '#FFCF6B', '#F28A2E'], '#8A3F12'],
  ['社團博覽會', '走一圈拿到三十張傳單，每一個都說零經驗可。', ['guild', 'foxy', 'votes', 'clubt', 'arfair'], ['uke', 'headp', 'varsity', 'pguitar', 'neon'], ['#FFEDE3', '#FF9E7A', '#C93A5A'], '#7A1F3C'],
  ['宿舍之夜', '十二點熄大燈，小燈一盞一盞亮起來。', ['guild', 'dormy', 'basin', 'washr', 'bdorm'], ['pajam', 'paws', 'teddy', 'pjuggle', 'claw'], ['#EDE4FF', '#A98BE8', '#4A3A92'], '#33236E'],
  ['期中考週', '圖書館最後一個位子上，放著一瓶水和一本不知道是誰的書。', ['guild', 'batty', 'lampy', 'studd', 'arseat'], ['phones', 'lab', 'firef', 'pzen', 'teles'], ['#FFF6D6', '#8E7BD0', '#3A2F6E'], '#2F2560'],
  ['校慶運動會', '最後一棒接到的時候，全系都站起來了。', ['guild', 'relay', 'baton', 'stand', 'pfinis'], ['jersey', 'skate', 'medal', 'pcartw', 'cupft'], ['#FFF0E2', '#FF9A62', '#D2432F'], '#8E2A1A'],
  ['梅雨季', '中壢的雨下了三個禮拜，傘換過四個主人。', ['guild', 'frogy', 'lotus', 'umbrl', 'rainyk'], ['rainc', 'frog', 'paras', 'pmwalk', 'fishp'], ['#E8F6F4', '#8FCBD6', '#3F7FA6'], '#1F5574'],
  ['湖畔約會', '說好只走一圈，最後走了五圈。', ['guild', 'pierm', 'picnc', 'benchl', 'arlake'], ['dress', 'pearl', 'baskt', 'plove', 'swing'], ['#FFF0F6', '#F7A8C8', '#6A7FD0'], '#8A2F62'],
  ['期末地獄', '六科擠在同一個禮拜，便利貼貼到牆壁滿出來。', ['guild', 'hedge', 'memos', 'allpa', 'bdead'], ['hwand', 'shell', 'vr', 'pdab', 'vendm'], ['#FFE6DA', '#F2705A', '#7A1F2E'], '#6E1626'],
  ['寒訓宿營', '晚上十一點，隊呼喊到隔壁山頭都聽得見。', ['guild', 'bonfi', 'duty', 'tentc', 'pchant'], ['cowbt', 'tools', 'camra', 'ppoppr', 'camp'], ['#FFF1D2', '#F2A24A', '#3F6B4A'], '#24462E'],
  ['演唱會', '前面的人比較高，後面的人聲音比較大。', ['guild', 'fesst', 'ledsg', 'speak', 'tconc'], ['amp', 'glow', 'bling', 'pspin', 'stage'], ['#FFE4F4', '#E07AD8', '#4A2A9A'], '#3A1F7E'],
  ['專題實習', '教授說小改一下就好，所以重寫了。', ['guild', 'sloth', 'pillw', 'servr', 'ardemo'], ['astro', 'pulse', 'jetpk', 'phero', 'robot'], ['#E6F4FF', '#7FB8EE', '#2A4C8A'], '#1C3A72'],
  ['畢業典禮', '帽子飛上去的時候，四年一起掉下來。', ['guild', 'hallg', 'garln', 'capsp', 'ncuk'], ['grad', 'gown', 'sash', 'ptrophy', 'bubble'], ['#FFF8E0', '#F2B632', '#7A3B9A'], '#52226E'],
].map(([name, say, big, mid, bg, ink], i) => ({ n: i + 1, key: `union00${String(i + 1).padStart(2, '0')}`, name, say, big, mid, bg, ink }));
const SMALL = ['x4', ...many('s1', 2), 'g10', ...many('g5', 2), ...many('c300', 3), ...many('c200', 4), ...many('c100', 7)];
// 這一輪的三種賞 [代號, 名稱, 獎品]
export const tiers = r => [['A', '大獎', r.big], ['B', '中獎', r.mid], ['C', '小獎', SMALL]];
export const tierOf = (r, id) => (SPECIALS.includes(id) ? 'S' : r.big.includes(id) ? 'A' : r.mid.includes(id) ? 'B' : 'C');
const box = (st, r) => Object.entries(st.draw[r.key] || {}).filter(([no]) => +no <= SIZE).map(([, id]) => id);
export const count = (st, r) => box(st, r).length;
// 還在機器裡的：每一種賞剩哪些
export const inside = (st, r) => { const out = box(st, r); return tiers(r).map(([k, name, ids]) => ({ k, name, ids, left: ids.filter(id => { const i = out.indexOf(id); if (i < 0) return true; out.splice(i, 1); return false; }) })); };
export const cleared = (st, r) => { const got = box(st, r); return r.big.every(id => got.includes(id)); };
export const isOpen = (st, r) => ROUNDS.slice(0, r.n - 1).every(x => cleared(st, x));
export const turns = st => ROUNDS.reduce((n, r) => n + count(st, r), 0);
export const gotten = st => SPECIALS.filter(id => ROUNDS.some(r => Object.values(st.draw[r.key] || {}).includes(id)));
export const until = st => { const n = gotten(st).length; return n > 2 ? 0 : Math.max(1, SURE * (n + 1) - turns(st)); };   // 再幾顆一定有特別獎
export const pieces = st => ROUNDS.filter(r => box(st, r).includes('guild')).map(r => r.n);

// 學生會代幣：一個轉一次，從紀錄算。用完才花金幣；之後練出新的代幣，金幣會自己退回來
export function tokens(st, now = Date.now()) {
  const on = d => d >= SINCE, days = new Set([...st.sessions, st.active].filter(s => s?.sets.length).map(s => ymd(s.start)).filter(on)).size, fed = Object.keys(st.food).filter(d => on(d) && st.food[d].goal && intake(st.food[d].items).p >= st.food[d].goal).length, get = weekly(st);
  let full = 0, beat = 0; for (let w = monday(+new Date(SINCE + 'T12:00')); w <= now; w = monday(w + 7.5 * 864e5)) { if (quests(st, w, get).every(q => q.done)) full++; beat += boss(st, w, get).list.filter(b => !b.left).length; }
  const from = [['一開始送', 10], [`練一天 1 個（${days} 天）`, days], [`蛋白質吃夠 2 天 1 個（${fed} 天）`, Math.floor(fed / 2)], [`三個週任務都完成，那週 3 個（${full} 週）`, full * 3], [`打倒一隻魔王 1 個（${beat} 隻）`, beat]], free = from.reduce((n, [, k]) => n + k, 0), used = turns(st);
  return { from, free, used, spare: Math.max(0, free - used), paid: Math.max(0, used - free) };
}
// 轉一顆：先決定、先存檔，再播動畫。回傳第幾顆、是什麼、有沒有多掉特別獎。rnd 給測試用
export function turn(st, r, rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) {
  const left = inside(st, r).flatMap(x => x.left); if (!left.length || !isOpen(st, r)) return null;
  const mine = st.draw[r.key] ||= {}, want = SPECIALS.filter(id => !gotten(st).includes(id)), any = a => a[Math.floor(rnd() * a.length)]; let no = 1; while (mine[no]) no++;
  const last = want.length && until(st) === 1, id = mine[no] = any(left), extra = want.length && (rnd() < LUCK || last) ? mine[SIZE + no] = any(want) : ''; return { no, id, extra };
}
