// Scoped Service Worker ausschließlich für spiele/taupunkt-gemini/
const CACHE_PREFIX = 'taupunkt-gemini-';
const CACHE_NAME = `${CACHE_PREFIX}v0.7.0`;

const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './hoerprobe.html',
  './vendor/three.module.min.js',
  './src/version.js',
  './src/data.js',
  './src/simulation.js',
  './src/textures.js',
  './src/audio.js',
  './src/controls.js',
  './src/world3d.js',
  './src/ui.js',
  './src/main.js',
  './assets/fonts/fraunces-latin-600-normal.woff2',
  './assets/fonts/source-sans-3-latin-400-normal.woff2',
  './assets/fonts/source-sans-3-latin-600-normal.woff2',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url)))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Nur eigene Dateien im TAUPUNKT-Ordner verwalten!
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL('./', self.location).pathname;
  if (!url.pathname.startsWith(scopePath)) return;

  const isStaticAsset =
    url.pathname.includes('/vendor/') ||
    url.pathname.includes('/assets/');

  if (isStaticAsset) {
    // Cache-first mit Hintergrund-Auffrischung für Audio, Fonts & Three.js
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // Network-first für HTML/JS/CSS, damit neue Fassungen sofort zuverlässig ankommen!
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
