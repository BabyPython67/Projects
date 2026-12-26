// Netz zuerst für das Programm (neue Fassungen kommen sofort an), Speicher zuerst für Klänge und Schriften.
// FASSUNG bei jeder Veröffentlichung erhöhen; der Logik-Test prüft, dass die Dateiliste vollständig ist.
const FASSUNG = '1.1.1', KASTEN = 'hauch-' + FASSUNG;
const KERN = ['./', 'index.html', 'stil.css', 'manifest.webmanifest', ...'spiel,glas,formen,zufall,familie,regeln,stand,speicher,szene,malglas,klang'.split(',').map(n => `js/${n}.js`),
  ...['grenze-latin-400-normal', 'grenze-latin-400-italic', 'grenze-latin-600-normal', 'grenze-gotisch-latin-600-normal'].map(n => `schrift/${n}.woff2`), 'bilder/icon-180.png', 'bilder/icon-192.png', 'bilder/icon-512.png'];
const TOENE = [...'flamme,atem,wind,kamin,schnurren,kirche,bruch0,bruch1,bruch2,glasglocke,zuend'.split(','), ...Object.entries({ v: '50,54,58,62,66,70,74,78,82', g: '74,79,84,89,94,99', p: '38,41,44,47,50,53,56,59,62,65,68,71,74,77,80,83,86', z: '45,49,53,57,61,65,69,73,77,81', c: '38,42,46,50,54,58,62,66' }).flatMap(([k, l]) => l.split(',').map(n => k + n))].map(n => `klang/${n}.mp3`);
self.addEventListener('install', e => e.waitUntil(caches.open(KASTEN).then(async c => { await c.addAll(KERN.map(u => new Request(u, { cache: 'reload' }))); c.addAll(TOENE).catch(() => {}); if (!self.registration.active) self.skipWaiting(); })));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('hauch-') && n !== KASTEN).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'jetzt') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return; const fest = /\.(mp3|woff2)$/.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(KASTEN), da = () => c.match(r, { ignoreSearch: true }).then(a => a || (r.mode === 'navigate' ? c.match('index.html') : undefined));
    if (fest) { const a = await da(); if (a) return a; }
    const ab = new AbortController(), uhr = setTimeout(() => ab.abort(), fest ? 20000 : 3500);
    try { const a = await fetch(r.mode === 'navigate' ? r.url : r, { cache: fest ? 'default' : 'no-cache', signal: ab.signal }); if (a.ok) c.put(r.mode === 'navigate' ? 'index.html' : r, a.clone()); return a; } catch (f) { const a = await da(); if (a) return a; throw f; } finally { clearTimeout(uhr); }
  })());
});
