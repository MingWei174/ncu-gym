// 有聲動畫什麼時候演：拿剛剛的紀錄跟現在的比一比，回傳要演的 [哪一段, 資料, 等幾毫秒]。買東西、升級、打倒魔王那幾段是當場演的，在 app.js
// arts.js 會用到角色，所以這一支要在 core.js、cast.js 之後載入
import { ARTS } from './arts.js';
import { worldBoss } from './core.js';
import { veiled } from './prize.js';

const DAYS = [10, 30, 50, 75, 100, 150, 200, 250, 300, 365, 500, 730, 1000], RUNS = [7, 14, 30, 60, 100, 200, 365], PALS = [10, 25, 50, 100, 150, 200, 250];   // 練滿幾天、連續登入幾天、小隊幾隻
export const snap = (st, rw) => {
  const at = id => rw.feats.find(f => f.id === id).n, { login, crew, lit } = rw.f;
  return { full: at('perfe'), days: at('years'), top: at('build'), run: login.best, crew, world: st.world, veil: veiled(st), hush: rw.feats.filter(f => f.hint && f.lv && !f.dog).map(f => f.id), spots: rw.feats.filter(f => f.region && f.done).map(f => f.region), signs: Object.keys(lit).filter(id => lit[id] > 7), arts: ARTS.filter(a => !/^[gf]a[ab]\d/.test(a.id) && a.got(st, rw)).map(a => a.id) };   // 石破花開的插圖翻牌的時候就看過了，不用再演一次
};
export function cues(was, now) {
  if (now.days > was.days + 2 || now.crew > was.crew + 5 || now.run > was.run + 1) return [];   // 一次多這麼多是換手機、匯入備份，都不演
  const out = [], past = (k, list) => list.find(n => n > was[k] && n <= now[k]), fresh = (k, most) => { const got = now[k].filter(id => !was[k].includes(id)); return got.length > most ? [] : got; };
  const run = past('run', RUNS), days = past('days', DAYS), crew = past('crew', PALS), wk = Object.keys(now.world).filter(w => now.world[w] > (was.world[w] || 0)), veil = Object.keys(now.veil).filter(k => !was.veil[k]);
  if (run) out.push(['daily', { n: run }, 250]);   // 比每日登入的卡片早一點，看完才輪到卡片
  if (veil.length === 1) out.push(['veil', { id: now.veil[veil[0]] }, 700]);
  if (now.top === was.top + 1 && now.top > 2) out.push(['home', {}, 1400]);
  if (wk.length === 1) out.push(['world', { id: worldBoss(wk[0]).id, n: now.world[wk[0]] }, 900]);
  for (const id of fresh('signs', 1)) out.push(['stars', { id }, 1000]);   // 先看星座亮起來，再頒那個星座的稱號
  if (days) out.push(['days', { n: days }, 1700]);
  if (now.full === was.full + 1) out.push(['week', {}, 1800]);
  for (const id of fresh('hush', 2)) out.push(['hush', { id }, 1900]);
  if (crew) out.push(['march', { n: crew }, 2000]);
  for (const id of fresh('spots', 1)) out.push(['tour', { id }, 2100]);
  for (const id of fresh('arts', 2)) out.push(['print', { id }, 2300]);
  return out;
}
