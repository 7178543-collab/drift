// DRIFT service worker: network first, so a new build shows up on the next launch;
// falls back to the cached copy when offline.
const CACHE = 'drift-v2';
const FILES = ['./', './index.html', './app/manifest.webmanifest', './app/icon-192.png', './app/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Dec 4 (Carson was stuck on an old build): the page itself always asks GitHub whether it changed, skipping the browser's 10-minute cache
  const page = e.request.mode === 'navigate' || /\/(index\.html)?$/.test(new URL(e.request.url).pathname);
  e.respondWith(fetch(page ? new Request(e.request, { cache: 'no-cache' }) : e.request).then(r => {
    if (r.ok && new URL(e.request.url).origin === location.origin) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request).then(m => m || caches.match('./index.html'))));
});
