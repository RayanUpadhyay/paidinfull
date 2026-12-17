/* Past Due: offline cache, separate from Paid in Full's (its scope is this folder). Bump VERSION whenever a file changes. */
const VERSION = 'pd-v10';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  '../js/core.js', '../js/world.js', '../js/actors.js', '../js/story.js', '../js/roam.js', '../js/life.js', '../tools/part2-stub.js', '../js/r3d.js', '../js/cine.js',
  '../js/pdroom.js', '../js/pastdue.js', '../js/pdroomdata.js', '../js/pdmlwdata.js', '../js/pdlofidata.js', '../js/main.js', '../vendor/three-0.187.0.min.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pd-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(hit => hit || caches.match('index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); return res; })));
  }
});
