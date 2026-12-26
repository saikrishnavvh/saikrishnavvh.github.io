// Crickle service worker. Bump CACHE when any shell file changes.
const CACHE = 'crickle-v1';

const SHELL = [
  './',
  'index.html',
  'style.css',
  'js/app.js',
  'js/game.js',
  'js/store.js',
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
      .then(cache => cache.addAll([...SHELL, ...DATA]))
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
function staleWhileRevalidate(request) {
  return caches.open(CACHE).then(cache => cache.match(request, { ignoreSearch: true }).then(cached => {
    const network = fetch(request)
      .then(res => {
        if (res.ok) cache.put(request, res.clone());
        return res;
      })
      .catch(() => cached || Response.error());
    return cached || network;
  }));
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
    event.respondWith(staleWhileRevalidate(request));
  } else {
    event.respondWith(cacheFirst(request));
  }
});
