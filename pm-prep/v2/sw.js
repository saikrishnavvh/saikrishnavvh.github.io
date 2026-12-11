/* PM Reps offline shell: the app files are cached on install; fonts are cached as they load. */
const CACHE = 'pm-reps-v2-10';
const SHELL = ['./', 'index.html', 'app.css', 'tokens.css', 'base.css', 'core.js', 'games.js', 'data.js', 'bank.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const font = /fonts\.(googleapis|gstatic)\.com$|fontshare\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !font) return;
  if (u.origin === location.origin && !u.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  // app files: network first so a new version shows up, cache when offline; fonts: cache first
  e.respondWith(font
    ? caches.match(r).then(hit => hit || fetch(r).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); return res; }))
    : fetch(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); } return res; }).catch(() => caches.match(r, { ignoreSearch: true }).then(hit => hit || caches.match('index.html'))));
});
