// Offline: alles beim ersten Laden zwischenspeichern, danach zuerst aus dem Speicher, im Hintergrund auffrischen.
const CACHE = 'unredacted-v5';
const DATEIEN = ['./', 'index.html', 'css/spiel.css', 'js/app.js', 'js/logik.js', 'js/stoff.js', 'js/ton.js', 'js/sprechtexte.js', 'ton/liste.json', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(DATEIEN);
    // Die Vorlese-Aufnahmen gleich mit, damit das Diktat auch offline die KI-Stimme hat.
    const liste = await (await c.match('ton/liste.json')).json();
    await c.addAll(Object.keys(liste.dateien));
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      const alt = await c.match(e.request, { ignoreSearch: true });
      const neu = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => alt);
      return alt || neu;
    })
  );
});
