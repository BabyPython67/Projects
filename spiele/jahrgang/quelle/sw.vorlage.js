// Erzeugt von werkzeug/bauen.mjs. Neue Fassung: neuer Speicher, alter wird gelöscht. Seite immer zuerst aus dem Netz.
const FASSUNG = 'jahrgang-__FASSUNG__', DATEIEN = __DATEIEN__;
self.addEventListener('install', e => { e.waitUntil(caches.open(FASSUNG).then(c => Promise.all(DATEIEN.map(d => c.add(new Request(d, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(n => Promise.all(n.filter(x => x.startsWith('jahrgang-') && x !== FASSUNG).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  if (r.mode === 'navigate') { e.respondWith((async () => { const c = await caches.open(FASSUNG); try { const a = await Promise.race([fetch(r, { cache: 'no-cache' }), new Promise((_, n) => setTimeout(() => n(new Error('langsam')), 4000))]); if (a.ok) c.put('./', a.clone()); return a; } catch { return (await c.match('./')) || fetch(r); } })()); return; }
  e.respondWith((async () => { const c = await caches.open(FASSUNG); const da = await c.match(r); if (da) return da; const a = await fetch(r); if (a.ok && a.status === 200) c.put(r, a.clone()); return a; })());
});
