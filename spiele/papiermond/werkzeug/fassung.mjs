// Schreibt sw.js mit einer Prüfsumme über alle Spieldateien. Nach jeder Änderung: npm run fassung
import { readFile, readdir, writeFile } from 'node:fs/promises'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path'; import { spawnSync } from 'node:child_process';
const W = fileURLToPath(new URL('..', import.meta.url));
export async function bauen() {
  const l = ['index.html', 'stil.css', 'manifest.webmanifest']; for (const o of ['js', 'fonts', 'icons', 'klang']) for (const f of (await readdir(join(W, o))).sort()) if (/\.\w+$/.test(f) && !/\.(txt|md)$/.test(f)) l.push(`${o}/${f}`);
  const nacht = (await readdir(join(W, 'klang/nacht'))).sort().map(f => `klang/nacht/${f}`), summe = async l => { const h = createHash('sha256'); for (const f of l) h.update(f).update(await readFile(join(W, f))); return h.digest('hex').slice(0, 12); };
  return `// Erzeugt von werkzeug/fassung.mjs, nicht von Hand ändern
const FASSUNG = 'papiermond-${await summe(l)}';
// Die langen Nachtklänge sind groß. Sie kommen erst, wenn das Spiel sie braucht, und überstehen neue Fassungen
const NACHT = 'papiermond-nacht-${await summe(nacht)}';
const DATEIEN = ${JSON.stringify(['./', ...l])};
// Jede Fassung wird als Ganzes geladen, am HTTP-Cache vorbei. Erst wenn alles da ist, übernimmt sie.
self.addEventListener('install', e => e.waitUntil(caches.open(FASSUNG).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('papiermond-') && k !== FASSUNG && k !== NACHT).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.includes('/klang/nacht/')) return e.respondWith(caches.open(NACHT).then(async c => (await c.match(e.request)) || fetch(e.request.url, { cache: 'no-cache' }).then(a => { if (a.status === 200) e.waitUntil(c.put(e.request.url, a.clone()).catch(() => {})); return a; })));
  e.respondWith(caches.open(FASSUNG).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const f of await readdir(join(W, 'js'))) { const r = spawnSync(process.execPath, ['--check', join(W, 'js', f)], { encoding: 'utf8' }); if (r.status) { console.error(r.stderr); process.exit(1); } } // nie eine kaputte Datei ausliefern
  await writeFile(join(W, 'sw.js'), await bauen()); console.log('sw.js geschrieben'); }
