// 三個不限時間的抽獎，各十二輪：學生會扭蛋（union）、畢聯會扭蛋（alumn）一輪三十顆，五個大獎、五個中獎、二十個小獎（有三輪是六個中獎）；成為小行星（radio）一輪四十抽，五個大獎、七個中獎、二十八個小獎
// 五個大獎都轉到了，下一輪就開；學生會十二輪都集滿，畢聯會才開，再來才是成為小行星。代幣三個共用
// 存檔跟松果賞放在一起：st.draw = { union0001: { 7: 'duck', 37: 'ncugirl' } }，第幾顆是什麼；特別獎記在那一顆的號碼加一輪的顆數，成為小行星的隱藏賞再加一輪
import { boss, intake, monday, quests, weekly, ymd } from './core.js';
import { duetKeys } from './duet.js';
import { logins } from './login.js';
import { luxeKeys } from './luxe.js';

const many = (id, n) => Array(n).fill(id);
export const SIZE = 30, PRICE = 5, COIN = 120, LUCK = .005, SINCE = '2026-12-26';   // PRICE：轉一次幾顆鑽石。COIN 是 2026-12-27 以前的價錢，那時候用金幣
// 每一台：特別獎（每一顆另外有 0.5% 會多掉一個，都有了就不再掉）、轉幾顆一定有一個、只有這台轉得到的房子。either 裡面只拿得到一個；hide 是隱藏賞，沒有保底
export const BOX = {
  union: { name: '學生會扭蛋', specials: ['bsketc', 'ncugirl', 'ncuboy'], sure: 120, house: 'guild', home: '學生會館' },
  alumn: { name: '畢聯會扭蛋', specials: ['bgradu', 'ncumu', 'ncuen', 'gradk'], sure: 90, house: 'gradh', home: '畢聯會館' },
  radio: { name: '成為小行星', size: 40, specials: ['borbi', 'bpape', 'acu', 'yiyi', 'asterk'], either: ['borbi', 'bpape'], sure: 120, hide: ['pskyhi', 'porbwk', 'pplane', 'pnogra', 'pmeteo', 'pstave'], house: 'radioh', home: '飛鼠號地面站' },
};
export const sizeOf = m => BOX[m].size || SIZE, goal = m => BOX[m].specials.length - (BOX[m].either ? 1 : 0), veil = r => (BOX[r.m].hide ? (r.n < 7 ? .005 : .01) : 0);   // 一輪幾顆、特別獎拿幾個算齊、這一輪每一抽有多少機會多一個隱藏賞
export const SPECIALS = Object.values(BOX).flatMap(b => b.specials), boxAt = house => Object.keys(BOX).find(m => BOX[m].house === house);   // 這棟房子是哪一台的；一般的房子沒有
export const PIECES = [1, 1, 1, 1, 2, 2, 4, 4, 8, 8, 16, 16];   // 特殊的房子每一輪給幾份。加起來 64，十二輪都轉到，剛好蓋到第 7 級
// 夥伴帶著自己的姿勢來；特別獎的兩個人連飾品也一起帶來
export const WITH = { duck: ['ppaddl'], foxy: ['pspeec'], batty: ['phangr'], frogy: ['ppuddl'], hedge: ['pcurls'], sloth: ['ppullo'], ncugirl: ['pvsign', 'kapob'], ncuboy: ['pentry', 'herof'], goose: ['pcharge'], owly: ['pextend'], oxie: ['povert'], otter: ['pfloat'], ncumu: ['ptubeu', 'gtube'], ncuen: ['pbearh', 'gbear'], acu: ['pshade', 'redsh'], yiyi: ['pglanc', 'slouc'], sambr: ['pantle'], nutcr: ['pcache'], tardi: ['ptumbr'], marte: ['ppeek'], glidr: ['pglide'] };
// 每一輪 [名字, 一句話, 大獎（第一個一定是特殊的房子）, 中獎（學生會第 2、3、8 輪多一個高級稱號；畢聯會最後一個是限定的衣服）, 看板的三個顏色, 字的顏色]
const rows = m => ([name, say, big, mid, bg, ink], i) => ({ m, n: i + 1, key: `${m}00${String(i + 1).padStart(2, '0')}`, name, say, big: [BOX[m].house, ...big], mid, bg, ink });
export const ROUNDS = [
  ['新生週', '剛搬進宿舍，路都還不認得，湖邊的鴨子先認識你了。', ['duck', 'breadb', 'wlarc', 'freshk'], ['wellz', 'pack', 'hoodie', 'pselfie', 'lamps'], ['#FFF4D9', '#FFCF6B', '#F28A2E'], '#8A3F12'],
  ['社團博覽會', '走一圈拿到三十張傳單，每一個都說零經驗可。', ['foxy', 'votes', 'clubt', 'arfair'], ['uke', 'headp', 'varsity', 'pguitar', 'neon', 'sweetc'], ['#FFEDE3', '#FF9E7A', '#C93A5A'], '#7A1F3C'],
  ['宿舍之夜', '十二點熄大燈，小燈一盞一盞亮起來。', ['dormy', 'basin', 'washr', 'bdorm'], ['pajam', 'paws', 'teddy', 'pjuggle', 'claw', 'wokk'], ['#EDE4FF', '#A98BE8', '#4A3A92'], '#33236E'],
  ['期中考週', '圖書館最後一個位子上，放著一瓶水和一本不知道是誰的書。', ['batty', 'lampy', 'studd', 'arseat'], ['phones', 'lab', 'firef', 'pzen', 'teles'], ['#FFF6D6', '#8E7BD0', '#3A2F6E'], '#2F2560'],
  ['校慶運動會', '最後一棒接到的時候，全系都站起來了。', ['relay', 'baton', 'stand', 'pfinis'], ['jersey', 'skate', 'medal', 'pcartw', 'cupft'], ['#FFF0E2', '#FF9A62', '#D2432F'], '#8E2A1A'],
  ['梅雨季', '中壢的雨下了三個禮拜，傘換過四個主人。', ['frogy', 'lotus', 'umbrl', 'rainyk'], ['rainc', 'frog', 'paras', 'pmwalk', 'fishp'], ['#E8F6F4', '#8FCBD6', '#3F7FA6'], '#1F5574'],
  ['湖畔約會', '說好只走一圈，最後走了五圈。', ['pierm', 'picnc', 'benchl', 'arlake'], ['dress', 'pearl', 'baskt', 'plove', 'swing'], ['#FFF0F6', '#F7A8C8', '#6A7FD0'], '#8A2F62'],
  ['期末地獄', '六科擠在同一個禮拜，便利貼貼到牆壁滿出來。', ['hedge', 'memos', 'allpa', 'bdead'], ['hwand', 'shell', 'vr', 'pdab', 'vendm', 'failk'], ['#FFE6DA', '#F2705A', '#7A1F2E'], '#6E1626'],
  ['寒訓宿營', '晚上十一點，隊呼喊到隔壁山頭都聽得見。', ['bonfi', 'duty', 'tentc', 'pchant'], ['cowbt', 'tools', 'camra', 'ppoppr', 'camp'], ['#FFF1D2', '#F2A24A', '#3F6B4A'], '#24462E'],
  ['演唱會', '前面的人比較高，後面的人聲音比較大。', ['fesst', 'ledsg', 'speak', 'tconc'], ['amp', 'glow', 'bling', 'pspin', 'stage'], ['#FFE4F4', '#E07AD8', '#4A2A9A'], '#3A1F7E'],
  ['專題實習', '教授說小改一下就好，所以重寫了。', ['sloth', 'pillw', 'servr', 'ardemo'], ['astro', 'pulse', 'jetpk', 'phero', 'robot'], ['#E6F4FF', '#7FB8EE', '#2A4C8A'], '#1C3A72'],
  ['畢業典禮', '帽子飛上去的時候，四年一起掉下來。', ['hallg', 'garln', 'capsp', 'ncuk'], ['grad', 'gown', 'sash', 'ptrophy', 'bubble'], ['#FFF8E0', '#F2B632', '#7A3B9A'], '#52226E'],
].map(rows('union'));
export const GRADS = [
  ['畢業照', '攝影師數到三，有一半的人剛好眨眼。', ['goose', 'stair', 'selfi', 'bfilm'], ['beret', 'round', 'bow', 'padjus', 'propb'], ['#EAF4FF', '#8FC3F2', '#3F6FC0'], '#1F4478'],
  ['學分審查', '系辦說還差兩學分。體育也算嗎？體育也算。', ['owly', 'cred2', 'lagsc', 'credk'], ['card', 'glasses', 'book', 'pboard', 'forms'], ['#FFF3DA', '#F2C063', '#B4622A'], '#7A3F12'],
  ['畢業專題展', '展板凌晨四點才貼好，早上十點就要拆。', ['expoh', 'poste', 'gdemo', 'gmfil'], ['goggles', 'cardi', 'holo', 'drone', 'badge'], ['#E9F8F2', '#7FD0B4', '#2A7F78'], '#14544F'],
  ['就業博覽會', '西裝是借的，夢想是自己的。', ['oxie', 'tower', 'suitr', 'hirek'], ['tote', 'watch', 'pbow', 'coint', 'suitj'], ['#EAF0F8', '#9FB4D6', '#34507F'], '#213660'],
  ['畢業旅行', '行程表排了三頁，最後大家都躺在沙灘上。', ['otter', 'beach', 'vanny', 'gsea'], ['lei', 'flwrg', 'hula', 'bbeac', 'swimr'], ['#E2FBFF', '#6FD3E2', '#F2925A'], '#0F5F78'],
  ['畢業舞會', '借來的禮服，自己的舞步。', ['ballr', 'punch', 'bprom', 'gmglt'], ['princ', 'glass', 'disco', 'ptwirl', 'maskb'], ['#FCE6FF', '#C77BE8', '#3A1F7E'], '#5A2490'],
  ['謝師宴', '老師說，他每次都有看到你在睡覺。', ['feast', 'carna', 'cake4', 'gthank'], ['chef', 'corsg', 'flowc', 'lovem', 'corsa'], ['#FFEDE6', '#F58B7E', '#A8323E'], '#7E2030'],
  ['最後一堂課', '老師把麥克風關掉，說就到這裡。沒有人先站起來。', ['lastc', 'chalk', 'glast', 'bellk'], ['sailo', 'pleat', 'pnap', 'pshy', 'schbg'], ['#F3F6E4', '#A9C08A', '#3E6B52'], '#28503C'],
  ['搬出宿舍', '四年前一個行李箱進來，四年後十二個紙箱出去。', ['boxes', 'truck', 'bempt', 'gempt'], ['overl', 'slides', 'cargo', 'catsl', 'boxht'], ['#FFF1DC', '#E0A96A', '#7E5238'], '#5E3820'],
  ['畢業前夜', '繞著湖走了四圈，沒有人說要回去。', ['lantn', 'swanb', 'tlast', 'gnigh'], ['stick', 'treeh', 'bnigh', 'scarf', 'lantb'], ['#E6E4FF', '#8C86D9', '#2A2766'], '#2B2768'],
  ['拋帽子', '三、二、一。都丟上去了，沒有人記得哪一頂是自己的。', ['capfl', 'capba', 'phoen', 'tflam'], ['pjump', 'ballo', 'party', 'fwork', 'tassl'], ['#FFF0DE', '#FF8E5A', '#C4303A'], '#8E1F28'],
  ['後會有期', '火車開了。群組裡有人問：下次什麼時候回來？', ['statn', 'tcaps', 'btrai', 'gplat'], ['rail', 'bclou', 'psalute', 'beanie', 'suitc'], ['#FBE9F0', '#C79BD6', '#4A3A86'], '#3C2B74'],
].map(rows('alumn'));
// 成為小行星：主題是使用者寫的（觀星、走下觀測台、確定軌道、取得自己的名字），十二頁日誌在 logbook.js。飛鼠號是中大師生自己做的衛星，2021 年上去，第二十二天斷了訊，一個半月以後又找到，當作送信的人。最後換我們自己入軌
export const RADIOS = [
  ['科館的第一眼', '排了一小時，看到土星三秒鐘。沒有人覺得虧。', ['rroof', 'bsatn', 'rscop', 'satk'], ['scope', 'starg', 'choke', 'bunny', 'phowl', 'skyga', 'rcape'], ['#FFF0CC', '#F2B65A', '#3A2C6E'], '#3A2A62'],
  ['鹿林的夜', '海拔 2,862 公尺。眼睛要先習慣黑，才看得到光。', ['sambr', 'rluln', 'rdown', 'rgsea'], ['bucket', 'boots', 'campg', 'bwood', 'bambt', 'plogup', 'rpole'], ['#E6F7DC', '#7FBF86', '#1F4E4A'], '#17463F'],
  ['看得見微光', '圓頂打開的那一刻，誰都沒有講話。', ['nutcr', 'rmirr', 'rpris', 'bligh'], ['crysc', 'laser', 'rbow', 'icew', 'gems', 'pyay', 'rband'], ['#FFFBE0', '#FFD76A', '#5A3A9A'], '#4A2E80'],
  ['走下觀測台', '典禮結束了。耳機裡沙沙的，好像有誰在叫你。', ['rshak', 'rdial', 'rears', 'bnois'], ['phone', 'mic', 'cap', 'pcoach', 'bell', 'beads', 'rantb'], ['#D8FFF0', '#4FE0B0', '#0E3B46'], '#0B3A40'],
  ['誠樸的底氣', '無塵衣穿了半小時，螺絲鎖了三分鐘。', ['rclea', 'rcube', 'rsuit', 'rgscr'], ['mask', 'mitts', 'safev', 'conek', 'pdig', 'dipb', 'rvisr'], ['#EAF6FF', '#8FC8F0', '#2B4E86'], '#1C3F72'],
  ['走出松濤', '三、二、一。手心都是汗。', ['rpadd', 'rcoun', 'rhelm', 'blaun'], ['launch', 'rckt', 'rocket', 'pfly', 'champ', 'dad', 'rmoon'], ['#FFE9C2', '#FF7A3C', '#3A1A3E'], '#6A1E22'],
  ['沒有星圖', '九十幾分鐘繞一圈，一邊繞一邊把圖畫出來。', ['tardi', 'rorry', 'rpane', 'rgday'], ['orbit', 'suit', 'ufo', 'pstand', 'galxs', 'bwarp', 'rhula'], ['#DDF3FF', '#5FB4F2', '#1B2A6E'], '#162A66'],
  ['那段迷惘', '第二十二天，螢幕上只剩下雜訊。', ['rwall', 'bsile', 'rdimm', 'silek'], ['rain', 'puddl', 'bstor', 'ptired', 'ghost', 'pixgl', 'rglit'], ['#E4E7EE', '#8A93A8', '#20242F'], '#2A2F3D'],
  ['不急著被看見', '每天同一個時間把天線轉過去，叫一次它的名字。', ['marte', 'rcamp', 'rgwat', 'rblan'], ['mug', 'sleep', 'pdoze', 'towel', 'vest', 'nitel', 'rmugg'], ['#FFEBD0', '#E09A4A', '#1E2448'], '#2A2A50'],
  ['試錯與修正', '一個半月以後，耳機裡有一聲很小的嗶。', ['glidr', 'rdish', 'rwave', 'gotk'], ['cheer', 'whistle', 'pfive', 'heart', 'cotto', 'bauro', 'rcomm'], ['#E0FFE9', '#3FE08A', '#103A5A'], '#0E4A4A'],
  ['自己的名字', '確定了軌道，就可以取名字。大家想了一個禮拜。', ['rstel', 'rring', 'rgnam', 'namek'], ['king', 'stars', 'gold', 'lockt', 'stkw', 'psit', 'rplat'], ['#FFE6D6', '#F0906A', '#4A2A5E'], '#4E2450'],
  ['各自的軌道', '走下觀測台，換我們自己發光。', ['rplaz', 'brbit', 'raste', 'rgrow'], ['balnp', 'wings', 'halo', 'rainb', 'dream', 'prun', 'rtail'], ['#F6E8FF', '#B08CFF', '#1C1650'], '#2A1C66'],
].map(rows('radio'));
const BY = { union: ROUNDS, alumn: GRADS, radio: RADIOS }, EVERY = Object.values(BY).flat(); export const rounds = m => (m ? BY[m] : EVERY), roundOf = key => EVERY.find(r => r.key === key);
const SMALL = { union: ['x4', ...many('s1', 2), 'g5', ...many('c300', 4), ...many('c200', 5), ...many('c100', 7)], alumn: ['x4', ...many('s1', 2), 'g10', ...many('c500', 2), ...many('c300', 6), ...many('c200', 8)], radio: ['x4', ...many('s1', 3), 'g10', 'g5', ...many('c500', 3), ...many('c300', 9), ...many('c200', 10)] };
// 2026-12-29 以前一輪最多拿得回六成五的鑽石，再加上代幣，常常不用付就轉完。那時候已經開始轉的輪次照舊，轉到一半不換規則（st.coined.begun：改的那一刻開始轉過幾輪）
const WAS = { union: ['x4', ...many('s1', 2), 'g10', ...many('g5', 2), ...many('c300', 3), ...many('c200', 4), ...many('c100', 7)], alumn: ['x4', ...many('s1', 2), 'g20', ...many('g10', 2), ...many('c500', 2), ...many('c300', 4), ...many('c200', 8)], radio: ['x4', ...many('s1', 3), ...many('g20', 2), ...many('g10', 3), ...many('c500', 3), ...many('c300', 6), ...many('c200', 10)] };
const early = (st, r) => EVERY.indexOf(r) < (st.coined?.begun || 0); export const begun = st => EVERY.filter(r => count(st, r)).length, twice = (st, r) => (early(st, r) ? 10 : 3);   // twice：已經有的東西又轉到，換幾顆鑽石
// 這一輪的三種賞 [代號, 名稱, 獎品]
export const tiers = (r, old) => [['A', '大獎', r.big], ['B', '中獎', r.mid], ['C', '小獎', (old ? WAS : SMALL)[r.m].slice(0, sizeOf(r.m) - r.big.length - r.mid.length)]];   // 有三輪的中獎多一個稱號，最後面的 100 金幣就少一份
export const tierOf = (r, id) => (BOX[r.m].hide?.includes(id) ? 'H' : BOX[r.m].specials.includes(id) ? 'S' : r.big.includes(id) ? 'A' : r.mid.includes(id) ? 'B' : 'C');
const box = (st, r) => Object.entries(st.draw[r.key] || {}).filter(([no]) => +no <= sizeOf(r.m)).map(([, id]) => id);
export const count = (st, r) => box(st, r).length;
// 還在機器裡的：每一種賞剩哪些
export const inside = (st, r) => { const out = box(st, r); return tiers(r, early(st, r)).map(([k, name, ids]) => ({ k, name, ids, left: ids.filter(id => { const i = out.indexOf(id); if (i < 0) return true; out.splice(i, 1); return false; }) })); };
export const cleared = (st, r) => { const got = box(st, r); return r.big.every(id => got.includes(id)); };
export const isOpen = (st, r) => EVERY.slice(0, EVERY.indexOf(r)).every(x => cleared(st, x));   // 前面的都集滿才開；畢聯會第 1 輪排在學生會第 12 輪後面，成為小行星再排在畢聯會後面
export const nowOn = st => EVERY.find(r => isOpen(st, r) && !cleared(st, r)) || EVERY.at(-1);   // 現在轉到哪一輪
export const turns = (st, m) => rounds(m).reduce((n, r) => n + count(st, r), 0);   // 不說是哪一台，就全部加起來
const gotOf = (st, m, ids) => ids.filter(id => rounds(m).some(r => Object.values(st.draw[r.key] || {}).includes(id))); export const gotten = (st, m) => gotOf(st, m, BOX[m].specials), veiled = (st, m) => gotOf(st, m, BOX[m].hide || []);   // 拿到哪幾個特別獎、哪幾個隱藏賞
export const until = (st, m) => { const n = gotten(st, m).length, b = BOX[m]; return n >= goal(m) ? 0 : Math.max(1, b.sure * (n + 1) - turns(st, m)); };   // 再幾顆一定有特別獎
export const pieces = (st, m) => rounds(m).filter(r => box(st, r).includes(BOX[m].house)).map(r => r.n);

// 扭蛋代幣：一個轉一次，三個抽獎都能用，從紀錄算。用完才花鑽石；之後練出新的代幣，鑽石會自己退回來
export function tokens(st, now = Date.now()) {
  const on = d => d >= SINCE, days = new Set([...st.sessions, st.active].filter(s => s?.sets.length).map(s => ymd(s.start)).filter(on)).size, fed = Object.keys(st.food).filter(d => on(d) && st.food[d].goal && intake(st.food[d].items).p >= st.food[d].goal).length, get = weekly(st);
  let full = 0, beat = 0; for (let w = monday(+new Date(SINCE + 'T12:00')); w <= now; w = monday(w + 7.5 * 864e5)) { if (quests(st, w, get).every(q => q.done)) full++; beat += boss(st, w, get).list.filter(b => !b.left).length; }
  const from = [['一開始送', 10], [`練一天 2 個（${days} 天）`, days * 2], [`蛋白質吃夠一天 1 個（${fed} 天）`, fed], [`三個週任務都完成，那週 5 個（${full} 週）`, full * 5], [`打倒一隻魔王 1 個（${beat} 隻）`, beat], ['每日登入送的', logins(st, now).key], ['石破花開抽到的', duetKeys(st)], ['月奢華松果箱抽到的', luxeKeys(st)]], free = from.reduce((n, [, k]) => n + k, 0), used = turns(st);
  return { from, free, used, spare: Math.max(0, free - used), paid: Math.max(0, used - free) };
}
// 花了多少。改成用鑽石以前就轉的，照當時的金幣算，不會突然變成欠鑽石（st.coined 是改價那一刻記下來的，寫在 core.js 的 settle）
export const turnCost = st => { const p = tokens(st).paid, old = Math.min(p, st.coined?.union || 0); return { coin: old * COIN, gem: (p - old) * PRICE }; };
// 轉一顆：先決定、先存檔，再播動畫。回傳第幾顆、是什麼、有沒有多掉特別獎（extra）或隱藏賞（bonus），兩種不會一起掉。rnd 給測試用
export function turn(st, r, rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) {
  const left = inside(st, r).flatMap(x => x.left); if (!left.length || !isOpen(st, r)) return null;
  const mine = st.draw[r.key] ||= {}, { specials, either = [], hide = [] } = BOX[r.m], size = sizeOf(r.m), got = gotten(st, r.m), pair = either.some(id => got.includes(id)) ? [] : either, want = specials.filter(id => !got.includes(id) && !either.includes(id)), any = a => a[Math.floor(rnd() * a.length)]; let no = 1; while (mine[no]) no++;
  if (pair.length) want.push(''); const last = want.length && until(st, r.m) === 1, rest = hide.filter(id => !veiled(st, r.m).includes(id)), id = mine[no] = any(left), k = want.length || rest.length ? rnd() : 1;   // '' 是兩張背景，先當一個抽，抽到了才決定是哪一張
  const extra = want.length && (k < LUCK || last) ? mine[size + no] = any(want) || any(pair) : '', bonus = !extra && rest.length && k >= LUCK && k < LUCK + veil(r) ? mine[size * 2 + no] = any(rest) : ''; return { no, id, extra, bonus };
}
