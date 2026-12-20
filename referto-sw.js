/* referto-sw.js - tiene in cache la pagina del genitore per aprirla anche senza rete.
   Gestisce SOLO i quattro file qui sotto: il resto del gestionale non viene toccato. */
const CACHE = 'referto-ospite-v1';
const FILES = /\/(referto_tiri\.html|referto-ospite\.js|manifest\.json|icon-192\.png)$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(
    ['referto_tiri.html', 'referto-ospite.js', 'manifest.json', 'icon-192.png'].map(f => c.add(f).catch(() => { }))
  )).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !FILES.test(u.pathname)) return;
  const key = u.origin + u.pathname;                       // senza ?inv=...
  e.respondWith(fetch(e.request).then(r => {
    if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
    return r;
  }).catch(() => caches.match(key, { ignoreSearch: true })));
});
