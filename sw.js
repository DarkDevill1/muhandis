/**
 * The shell, cached so the app opens with no connection.
 *
 * The API is never cached: a solution belongs to the photo it was solved from.
 * A navigation request falls back to the cached shell when the network is gone,
 * so the interface, the history and the settings still open offline, and the
 * page says plainly that solving needs a connection.
 */

const VERSION = '1.0.0';
const CACHE = 'muhandis-' + VERSION;

const SHELL = [
  './',
  'index.html',
  'assets/styles.css',
  'assets/app.js',
  'assets/i18n.js',
  'assets/prompt.js',
  'assets/schema.js',
  'assets/render.js',
  'assets/store.js',
  'assets/sample.js',
  'assets/katex/katex.min.js',
  'assets/katex/katex.min.css',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (url.hostname === 'generativelanguage.googleapis.com') return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('index.html').then((hit) => hit || caches.match('./')))
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) return hit;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
