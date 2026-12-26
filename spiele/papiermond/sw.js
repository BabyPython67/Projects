// Erzeugt von werkzeug/fassung.mjs, nicht von Hand ändern
const FASSUNG = 'papiermond-5ff870151130';
const DATEIEN = ["./","index.html","stil.css","manifest.webmanifest","js/bild.js","js/boegen.js","js/bot.js","js/buehne.js","js/geo.js","js/klang.js","js/malen.js","js/ort.js","js/pflanzen.js","js/regeln.js","js/spiel.js","js/stand.js","js/szene.js","fonts/averia-serif-libre-latin-400-normal.woff2","fonts/averia-serif-libre-latin-700-normal.woff2","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maske.png","klang/auf1.mp3","klang/auf2.mp3","klang/bogen.mp3","klang/falz1.mp3","klang/falz2.mp3","klang/falz3.mp3","klang/klick.mp3","klang/leg1.mp3","klang/leg2.mp3","klang/rauschen.mp3","klang/schieb1.mp3","klang/schieb2.mp3","klang/schnitt1.mp3","klang/schnitt2.mp3"];
// Jede Fassung wird als Ganzes geladen, am HTTP-Cache vorbei. Erst wenn alles da ist, übernimmt sie.
self.addEventListener('install', e => e.waitUntil(caches.open(FASSUNG).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('papiermond-') && k !== FASSUNG).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(FASSUNG).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
