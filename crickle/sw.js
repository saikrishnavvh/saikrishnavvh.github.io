// Crickle service worker. Bump CACHE when any shell file changes.
const CACHE = 'crickle-v13';

const SHELL = [
  './',
  'index.html',
  'style.css',
  'js/app.js',
  'js/archive.js',
  'js/card.js',
  'js/game.js',
  'js/hints.js',
  'js/motion.js',
  'js/store.js',
  'js/vendor/gsap.min.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
];
// Every tab works offline after the first visit, even tabs never opened.
const DATA = ['data/test.json', 'data/odi.json', 'data/t20i.json', 'data/ipl.json'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      // cache: 'reload' skips the HTTP cache (GitHub Pages sends max-age=600),
      // so a new worker never precaches the previous deploy's files.
      .then(cache => cache.addAll([...SHELL, ...DATA].map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('crickle-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Data: answer from the cache at once, refresh it in the background.
// waitUntil keeps the worker alive until the refreshed copy is stored.
function staleWhileRevalidate(event) {
  const { request } = event;
  const cachePromise = caches.open(CACHE);
  const update = cachePromise.then(cache => fetch(request).then(res => {
    if (!res.ok) return res;
    return cache.put(request, res.clone()).then(() => res);
  }));
  event.waitUntil(update.catch(() => {}));
  return cachePromise
    .then(cache => cache.match(request, { ignoreSearch: true }))
    .then(cached => cached || update.catch(() => Response.error()));
}

// Shell: cache first, network for anything not precached.
function cacheFirst(request) {
  return caches.match(request, { ignoreSearch: true }).then(cached => {
    if (cached) return cached;
    return fetch(request).catch(() => {
      if (request.mode === 'navigate') return caches.match('./');
      return Response.error();
    });
  });
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scope.pathname)) return;
  const path = url.pathname.slice(scope.pathname.length);
  if (path.startsWith('data/') && path.endsWith('.json')) {
    event.respondWith(staleWhileRevalidate(event));
  } else {
    event.respondWith(cacheFirst(request));
  }
});
