// 小型的 Firestore 規則檢查器：讀 firestore.rules，回答「這個人做這件事會不會過」。
// shortcut: 只支援這個專案用到的語法，不是 Google 的引擎；規則用到新語法時要在這裡補，或改用官方模擬器
const TOKEN = /\s+|\/\/[^\n]*|('(?:[^'\\]|\\.)*')|(\d+)|([A-Za-z_]\w*)|(&&|\|\||[=!<>]=|\$\(|[-+*/%<>!?:.,()[\]{};=])/gy;
const lex = src => { const out = []; TOKEN.lastIndex = 0; while (TOKEN.lastIndex < src.length) { const at = TOKEN.lastIndex, m = TOKEN.exec(src); if (!m) throw new Error('看不懂：' + src.slice(at, at + 40)); if (m[1] || m[2] || m[3] || m[4]) out.push(m[1] ? { s: m[1].slice(1, -1) } : m[2] ? { n: +m[2] } : m[3] ? { id: m[3] } : { op: m[4] }); } return out; };

export class Time { constructor(ms) { this.ms = ms; } }
class Span extends Time {}
class Bag { constructor(a) { this.a = a.filter((x, i) => a.findIndex(y => same(x, y)) === i); } }
class Diff { constructor(now, was) { Object.assign(this, { now, was }); } }
const kind = v => v === null ? 'null' : v instanceof Uint8Array ? 'bytes' : Array.isArray(v) ? 'list' : v instanceof Time ? 'timestamp' : v instanceof Bag ? 'set' : typeof v === 'object' ? 'map' : { boolean: 'bool', string: 'string' }[typeof v] || (Number.isInteger(v) ? 'int' : 'float');
const same = (a, b) => { const k = kind(a); if (k !== kind(b)) return false; if (k === 'timestamp') return a.ms === b.ms; if (k === 'list') return a.length === b.length && a.every((x, i) => same(x, b[i])); if (k === 'set') return a.a.length === b.a.length && a.a.every(x => has(b.a, x)); if (k === 'map') { const p = Object.keys(a); return p.length === Object.keys(b).length && p.every(x => Object.hasOwn(b, x) && same(a[x], b[x])); } return a === b; };
const has = (a, x) => a.some(y => same(x, y)), bad = m => { throw new Error(m); }, arr = v => (v instanceof Bag ? v.a : Array.isArray(v) ? v : bad('要清單'));
const group = { size: v => arr(v).length, hasOnly: (v, w) => arr(v).every(x => has(arr(w), x)), hasAll: (v, w) => arr(w).every(x => has(arr(v), x)), hasAny: (v, w) => arr(w).some(x => has(arr(v), x)) };
const METHOD = {
  timestamp: { toMillis: v => v.ms },
  bytes: { size: v => v.length },
  string: { size: v => v.length, matches: (v, re) => new RegExp(`^(?:${re})$`).test(v) },
  list: { ...group, concat: (v, w) => [...v, ...arr(w)], removeAll: (v, w) => v.filter(x => !has(arr(w), x)), toSet: v => new Bag(v) },
  set: group,
  map: { keys: v => Object.keys(v), get: (v, k, d) => (Object.hasOwn(v, k) ? v[k] : d), size: v => Object.keys(v).length, diff: (v, w) => new Diff(v, kind(w) === 'map' ? w : bad('要 map')) },
};
const changed = ({ now, was }) => new Bag([...Object.keys(now), ...Object.keys(was)].filter(k => !(Object.hasOwn(now, k) && Object.hasOwn(was, k) && same(now[k], was[k]))));

function parse(src) {
  const t = lex(src); let i = 0;
  const is = v => t[i]?.op === v || t[i]?.id === v, eat = v => (is(v) ? t[i++] : null), need = v => eat(v) || bad(`第 ${i} 個字要是 ${v}，卻是 ${JSON.stringify(t[i])}`), name = () => t[i]?.id ? t[i++].id : bad('要名稱：' + JSON.stringify(t[i]));
  const LEVEL = [['||'], ['&&'], ['==', '!='], ['<', '<=', '>', '>=', 'in', 'is'], ['+', '-'], ['*', '/', '%']];
  const expr = () => { const c = bin(0); if (!eat('?')) return c; const a = expr(); need(':'); return { k: 'if', c, a, b: expr() }; };
  const bin = l => { if (l === LEVEL.length) return unary(); let a = bin(l + 1); for (;;) { const o = LEVEL[l].find(is); if (!o) return a; i++; a = { k: o, a, b: o === 'is' ? name() : bin(l + 1) }; } };
  const unary = () => eat('!') ? { k: '!', a: unary() } : post();
  const list = end => { const out = []; while (!eat(end)) { out.push(expr()); eat(','); } return out; };
  const post = () => { let a = prim(); for (;;) { if (eat('.')) a = { k: '.', a, p: name() }; else if (eat('(')) a = { k: 'call', a, args: list(')') }; else if (eat('[')) { const n = expr(); a = eat(':') ? { k: 'cut', a, i: n, j: expr() } : { k: 'at', a, i: n }; need(']'); } else return a; } };
  const prim = () => {
    const x = t[i];
    if (x.s != null || x.n != null) { i++; return { k: 'lit', v: x.s ?? x.n }; }
    if (eat('(')) { const e = expr(); need(')'); return e; }
    if (eat('[')) return { k: 'list', v: list(']') };
    if (is('/')) { const v = []; while (eat('/')) if (eat('$(')) { v.push(expr()); need(')'); } else v.push({ k: 'lit', v: name() }); return { k: 'path', v }; }
    const n = name(); return ['true', 'false', 'null'].includes(n) ? { k: 'lit', v: { true: true, false: false, null: null }[n] } : { k: 'var', n };
  };
  const block = () => {
    const b = { fns: {}, allow: [], sub: [] }; need('{');
    while (!eat('}')) {
      if (eat('match')) { const path = []; while (eat('/')) path.push(eat('{') ? { v: [name(), need('}')][0] } : { n: name() }); b.sub.push({ path, ...block() }); }
      else if (eat('function')) { const n = name(), args = [], lets = []; need('('); while (!eat(')')) { args.push(name()); eat(','); } need('{'); while (eat('let')) { const v = name(); need('='); lets.push([v, expr()]); need(';'); } need('return'); b.fns[n] = { args, lets, body: expr() }; need(';'); need('}'); }
      else { need('allow'); const ops = [name()]; while (eat(',')) ops.push(name()); need(':'); need('if'); b.allow.push({ ops, e: expr() }); need(';'); }
    }
    return b;
  };
  need('rules_version'); need('='); i++; need(';'); need('service'); name(); need('.'); name();
  const root = block(); if (i !== t.length) bad('後面多了東西'); return root;
}

// 官方文件沒寫清楚「|| 左邊出錯時右邊算不算」，所以兩種都算：strict 用來證明會放行，寬鬆用來證明擋得住
export function compile(src) {
  const root = parse(src);
  return ({ op, path, uid = null, before = null, after = null, now, get, later = get, strict }) => {
    const ev = (e, s) => {
      const go = x => ev(x, s);
      switch (e.k) {
        case 'lit': return e.v;
        case 'list': return e.v.map(go);
        case 'path': return e.v.map(go).join('/');
        case 'var': return e.n in s.vars ? s.vars[e.n] : bad('沒有 ' + e.n);
        case '!': { const v = go(e.a); return typeof v === 'boolean' ? !v : bad('! 要布林'); }
        case '&&': return go(e.a) === true && go(e.b) === true;
        case '||': { let a; try { a = go(e.a); } catch (x) { if (strict) throw x; return go(e.b) === true || bad(x.message); } return a === true || go(e.b) === true; }
        case 'if': return go(e.c) === true ? go(e.a) : go(e.b);
        case '==': return same(go(e.a), go(e.b));
        case '!=': return !same(go(e.a), go(e.b));
        case 'in': { const b = go(e.b), a = go(e.a); return kind(b) === 'map' ? Object.hasOwn(b, a) : has(arr(b), a); }
        case 'is': return kind(go(e.a)) === e.b;
        case 'at': { const a = go(e.a), i = go(e.i), v = Array.isArray(a) ? a[i] : kind(a) === 'map' && Object.hasOwn(a, i) ? a[i] : undefined; return v === undefined ? bad('沒有這一格') : v; }
        case 'cut': { const a = go(e.a), i = go(e.i), j = go(e.j); return Array.isArray(a) && i >= 0 && i <= j && j <= a.length ? a.slice(i, j) : bad('切不了'); }
        case '.': { const a = go(e.a); return kind(a) === 'map' && Object.hasOwn(a, e.p) ? a[e.p] : bad('沒有欄位 ' + e.p); }
        case 'call': {
          const args = () => e.args.map(go);
          if (e.a.k === 'var') { if (['get', 'getAfter', 'exists'].includes(e.a.n)) { const at = args()[0].split('/').slice(3).join('/'); return e.a.n === 'exists' ? !!get(at) : e.a.n === 'get' ? get(at) : later(at); } const [f, home] = s.fn(e.a.n), v = { ...home.vars }; args().forEach((x, i) => { v[f.args[i]] = x; }); const inner = { ...home, vars: v }; for (const [n, x] of f.lets) v[n] = ev(x, inner); return ev(f.body, inner); }
          if (e.a.a.k === 'var' && e.a.a.n === 'duration') { const [n, u] = args(); return new Span(n * { s: 1e3, m: 6e4 }[u]); }
          const v = go(e.a.a); if (v instanceof Diff && e.a.p === 'affectedKeys') return changed(v);
          return (METHOD[kind(v)]?.[e.a.p] || bad(`${kind(v)} 沒有 ${e.a.p}()`))(v, ...args());
        }
      }
      const a = go(e.a), b = go(e.b);
      if (e.k === '+') return a instanceof Time && b instanceof Span ? new Time(a.ms + b.ms) : typeof a === typeof b && ['string', 'number'].includes(typeof a) ? a + b : bad('不能相加');
      if (e.k === '-') return typeof a === 'number' && typeof b === 'number' ? a - b : bad('不能相減');
      const [x, y] = a instanceof Time && b instanceof Time ? [a.ms, b.ms] : typeof a === typeof b && ['string', 'number'].includes(typeof a) ? [a, b] : bad('不能比大小');
      return { '<': x < y, '<=': x <= y, '>': x > y, '>=': x >= y }[e.k];
    };
    const request = { auth: uid && { uid }, time: now, resource: after && { data: after } }, segs = ['databases', '(default)', 'documents', ...path.split('/')];
    const walk = (b, rest, vars, fnOf) => {
      const s = { vars }; s.fn = n => (Object.hasOwn(b.fns, n) ? [b.fns[n], s] : fnOf(n));
      if (!rest.length && b.allow.some(a => (a.ops.includes(op) || (a.ops.includes('read') && ['get', 'list'].includes(op))) && (() => { try { return ev(a.e, s) === true; } catch { return false; } })())) return true;
      return b.sub.some(m => { if (m.path.length > rest.length) return false; const v = { ...vars }; return m.path.every((p, i) => (p.v ? (v[p.v] = rest[i], true) : p.n === rest[i])) && walk(m, rest.slice(m.path.length), v, s.fn); });
    };
    return walk(root, segs, { request, resource: before && { data: before } }, n => bad('沒有函式 ' + n));
  };
}

// 記憶體版資料庫：每次讀寫都先過規則。測試和本機假後端共用
export class Store {
  constructor(src) { this.rules = compile(src); this.docs = new Map(); this.now = Date.UTC(2026, 11, 23, 10); }
  ok(op, path, uid, after, strict, batch = []) { const all = new Map([...this.docs, ...batch]); return this.rules({ op, path, uid, strict, after, later: p => (all.get(p) ? { data: all.get(p) } : null), before: this.docs.get(path) || null, now: new Time(this.now), get: p => (this.docs.has(p) ? { data: this.docs.get(p) } : null) }); }
  // 兩種算法要一致，不一致代表規則依賴沒寫清楚的行為
  may(op, path, uid, after, batch) { const a = this.ok(op, path, uid, after, true, batch), b = this.ok(op, path, uid, after, false, batch); if (a !== b) throw new Error(`規則在 ${op} ${path} 的結果不明確`); return a; }
  get(uid, path) { return this.may('get', path, uid) ? { data: this.docs.get(path) || null } : null; }
  list(uid, name, test) { const hit = [...this.docs].filter(([p, d]) => p.startsWith(name + '/') && test(d)); return hit.every(([p]) => this.may('list', p, uid)) ? hit : null; }
  // writes：[路徑, 新內容或 null]。跟真的一樣，一批裡有一個不行就全部不算
  write(uid, ...writes) {
    const fill = v => (v === Store.NOW ? new Time(this.now) : Array.isArray(v) ? v.map(fill) : kind(v) === 'map' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x)])) : v);
    const done = writes.map(([p, d]) => [p, d && fill(d)]);
    if (!done.every(([p, d]) => this.may(d ? (this.docs.has(p) ? 'update' : 'create') : 'delete', p, uid, d, done))) return false;
    for (const [p, d] of done) d ? this.docs.set(p, d) : this.docs.delete(p);
    return true;
  }
}
Store.NOW = Symbol('now');
