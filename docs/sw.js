// 先抓最新版，沒網路才用上次存的，所以你 push 新版後重新打開就會更新。
const CACHE = 'gym-30';   // 換圖示或字型時加 1
const SHELL = ['./', 'style.css', 'manifest.webmanifest', 'dishes.json', 'foods.json', 'fonts/GoRound.css', 'fonts/GoRound.woff2', 'vendor/preact-htm.js', 'icons/192.png', 'icons/logo.svg', 'icons/logo-dark.svg', 'icons/run.webp', 'privacy.html', ...['acts', 'airs', 'antics', 'app', 'arena', 'arts', 'auras', 'backs', 'badge', 'beasts', 'bios', 'blueprint', 'brag', 'brutes', 'campus', 'caps', 'capsule', 'cast', 'charms', 'chat', 'chest', 'citadel', 'coach', 'config', 'core', 'crew', 'cues', 'cute', 'daily', 'data', 'decor', 'demo', 'dex', 'doll', 'dome', 'drills', 'duet', 'event', 'facet', 'farew', 'fests', 'figure', 'films', 'films2', 'films3', 'films4', 'flora', 'foes', 'food', 'fx', 'gala', 'gear', 'geodes', 'gifts', 'goods', 'gowns', 'grace', 'gradbg', 'grads', 'gradsk', 'grounds', 'guest', 'guide', 'hair', 'human', 'intro', 'jewel', 'joys', 'jubilee', 'keeps', 'kin', 'kith', 'lamps', 'learn', 'life', 'log', 'login', 'loot', 'map', 'marks', 'might', 'mine', 'moons', 'more', 'move', 'moves', 'muse', 'ocr', 'ogres', 'omens', 'pad', 'pages', 'pals2', 'pals3', 'parks', 'petals', 'places', 'pools', 'poses', 'prize', 'props', 'quick', 'recap', 'regalia', 'reigns', 'relics', 'replay', 'report', 'rewards', 'rig', 'rites', 'robes', 'seven', 'shop', 'shrine', 'shrines', 'sights', 'signs', 'sketch', 'social', 'sound', 'spots', 'sprite', 'stars', 'stats', 'stickers', 'strokes', 'stroll', 'sums', 'tailor', 'talk', 'themes', 'ticket', 'tips', 'titles', 'tour', 'town', 'trips', 'ui', 'union', 'views', 'visit', 'vistas', 'vows', 'walk', 'ways', 'wear', 'whims', 'wings', 'yards', 'zenith', 'zodiac'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(u))))); });
// 只清自己的舊快取：同一個 github.io 底下可能還有你的其他專案
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('gym-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const box = await caches.open(CACHE), old = await box.match(e.request);
    if (old && /\.(woff2|png)$/.test(new URL(e.request.url).pathname)) return old;   // 字型和圖示不會變
    try { const r = await fetch(e.request, { cache: 'no-cache' }); if (r.ok) box.put(e.request, r.clone()); return r; }
    catch (err) { if (old) return old; throw err; }
  })());
});
