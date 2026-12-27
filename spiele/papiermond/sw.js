// Erzeugt von werkzeug/fassung.mjs, nicht von Hand ändern
const FASSUNG = 'papiermond-61680d21c66a';
// Die langen Nachtklänge sind groß. Sie kommen erst, wenn das Spiel sie braucht, und überstehen neue Fassungen
const NACHT = 'papiermond-nacht-62f911f391f9';
const DATEIEN = ["./","index.html","stil.css","manifest.webmanifest","js/ansicht.js","js/bild.js","js/boegen.js","js/bot.js","js/buehne.js","js/einfach.js","js/feier.js","js/feste.js","js/geo.js","js/gesicht.js","js/kern.js","js/klang.js","js/leiste.js","js/malen.js","js/morgen.js","js/nacht.js","js/nachtklang.js","js/ort.js","js/papier.js","js/pflanzen.js","js/regeln.js","js/schmuck.js","js/spiel.js","js/stand.js","js/stapel.js","js/szene.js","js/tisch.js","js/titel.js","js/ueber.js","js/umzug.js","js/vergleich.js","fonts/averia-serif-libre-latin-400-normal.woff2","fonts/averia-serif-libre-latin-700-normal.woff2","fonts/londrina-solid-latin-400-normal.woff2","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maske.png","klang/schnipp.mp3","klang/vibra.mp3","klang/weich.mp3"];
// Jede Fassung wird als Ganzes geladen, am HTTP-Cache vorbei. Erst wenn alles da ist, übernimmt sie.
self.addEventListener('install', e => e.waitUntil(caches.open(FASSUNG).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('papiermond-') && k !== FASSUNG && k !== NACHT).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.includes('/klang/nacht/')) return e.respondWith(caches.open(NACHT).then(async c => (await c.match(e.request)) || fetch(e.request.url, { cache: 'no-cache' }).then(a => { if (a.status === 200) e.waitUntil(c.put(e.request.url, a.clone()).catch(() => {})); return a; })));
  e.respondWith(caches.open(FASSUNG).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
