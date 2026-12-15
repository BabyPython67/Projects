// Offline: Jede Version liegt vollständig in einem eigenen Speicher und wird nie stückweise aufgefrischt,
// damit sich alte und neue Dateien nicht mischen. Eine neue Fassung braucht deshalb eine neue Nummer:
// node werkzeuge/version.mjs "Was ist neu"
const CACHE = 'unredacted-v8';
const DATEIEN = ['./', 'index.html', 'css/spiel.css', 'js/app.js', 'js/logik.js', 'js/stoff.js', 'js/varianten.js', 'js/ton.js', 'js/version.js', 'js/aktualisieren.js', 'js/sprechtexte.js', 'ton/liste.json', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // 'reload' umgeht den Zwischenspeicher des Browsers, sonst käme evtl. noch die alte Datei.
    const hole = async (d) => {
      const a = await fetch(new Request(d, { cache: 'reload' }));
      if (!a.ok) throw new Error(`${d}: ${a.status}`);
      await c.put(d, a);
    };
    try {
      await Promise.all(DATEIEN.map(hole));
      // Die Vorlese-Aufnahmen gleich mit, damit das Diktat auch offline die KI-Stimme hat.
      const ton = Object.keys((await (await c.match('ton/liste.json')).json()).dateien);
      for (let i = 0; i < ton.length; i += 10) await Promise.all(ton.slice(i, i + 10).map(hole));
    } catch (f) { await caches.delete(CACHE); throw f; }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('unredacted-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).pathname.endsWith('/version.json')) return;
  e.respondWith(caches.open(CACHE).then(async (c) => await c.match(e.request, { ignoreSearch: true }) || fetch(e.request)));
});
