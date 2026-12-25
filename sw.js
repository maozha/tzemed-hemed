/* Saves the whole collection on the device, so it opens without internet.
   Each version is saved as one piece: RAISE THE NUMBER ON EVERY PUBLISH, or devices keep the old games. */
const NAME = 'zh-v2', FONT = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/art.js', 'js/qr.js', 'js/net.js', 'js/engine.js', 'js/games1.js', 'js/games2.js', 'js/games3.js', 'js/games4.js', 'js/app.js', 'icons/icon-192.png', 'icons/icon-512.png'];
async function font(c) { const r = await fetch(FONT); if (!r.ok) return; const css = await r.clone().text(); await c.put(FONT, r); await Promise.all([...new Set(css.match(/https:\/\/fonts\.gstatic\.com[^)"']+/g) || [])].map(u => fetch(u).then(f => f.ok && c.put(u, f)))); }
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(async c => { await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); await Promise.race([font(c).catch(() => { }), new Promise(r => setTimeout(r, 8000))]); await self.skipWaiting(); })));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return;
  e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: u.origin === location.origin, ignoreVary: true })).then(m => m || fetch(e.request)));
});
