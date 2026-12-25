/* keeps the games available even when the internet is slow */
const NAME = 'zh-v1';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/art.js', 'js/net.js', 'js/engine.js', 'js/games1.js', 'js/games2.js', 'js/games3.js', 'js/games4.js', 'js/app.js', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname); if (u.origin !== location.origin && !font) return;
  const net = fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(NAME).then(c => c.put(e.request, k)); } return r; });
  if (font) { e.respondWith(caches.match(e.request).then(m => m || net)); return; }
  const slow = new Promise(res => setTimeout(() => caches.match(e.request, { ignoreSearch: true }).then(m => m && res(m)), 2500));
  e.respondWith(Promise.race([net, slow]).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
