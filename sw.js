const C = 'rams-v8';
const FILES = ['./', 'index.html', 'logo.png', 'icon-192.png', 'referto_tiri.html', 'tiri-patch.js', 'manifest.json'];
self.addEventListener('install', e => {
  self.skipWaiting();
  // ogni file viene aggiunto da solo: se uno manca, gli altri restano comunque in cache
  e.waitUntil(caches.open(C).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const r = e.request;
  // solo i file dell'app: le chiamate al server Apps Script non vengono toccate
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(C).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r).then(m => m || Response.error()))
  );
});
