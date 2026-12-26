// node werkzeug/fotos.mjs <Zielordner> [Format,…]  – Bildschirmfotos durch das ganze Spiel
import { createRequire } from 'node:module'; import { starten } from './server.mjs'; import { hand } from './hand.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), [, , ziel = '/tmp/fotos', nur = ''] = process.argv;
const FORMATE = { handy: [390, 844, 1], handyquer: [844, 390, 1], ipad: [820, 1180, 1], ipadquer: [1180, 820, 1], pc: [1440, 900, 0] };
const s = await starten(8123), b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
for (const [n, [w, h, t]] of Object.entries(FORMATE)) {
  if (nur && !nur.split(',').includes(n)) continue;
  const x = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!t, isMobile: !!t, deviceScaleFactor: 1, serviceWorkers: 'block' }), p = await x.newPage(), H = hand(p, t); let i = 0; const f = async a => { await p.screenshot({ path: `${ziel}/${n}-${String(i++).padStart(2, '0')}-${a}.png` }); };
  p.on('pageerror', e => console.log(n, 'FEHLER', e.message)); p.on('console', m => m.type() === 'error' && console.log(n, 'KONSOLE', m.text()));
  await p.goto('http://localhost:8123/?pruefen&saat=5&tempo=2'); await H.warte(500); await f('start'); await H.tippen('#k-start'); await H.warte(900); await f('nacht1');
  await H.nacht('tisch'); await f('geschnitten'); await H.tippen('#k-hoch'); await p.waitForFunction(() => papiermond.modus === 'nacht' && papiermond.nacht.t > papiermond.nacht.t3 + 1500, null, { timeout: 60000 }); await f('mond1'); await p.waitForSelector('#morgen:not([hidden])', { timeout: 60000 }); await H.warte(500); await f('morgen1'); await H.weiter();
  await H.nacht(); await H.weiter(); await H.nacht(); await H.weiter(); await H.warte(300); await f('nacht4');
  await p.evaluate(() => papiermond.vorspulen(10, 'klug')); await H.boegenZu(); await H.bereit(); await f('nacht14'); await H.nacht('tisch'); await H.warte(300); await f('tisch14'); await H.tippen('#k-hoch'); await p.waitForFunction(() => papiermond.modus === 'nacht' && papiermond.nacht.t > papiermond.nacht.t3 + 3500, null, { timeout: 60000 }); await f('mond14'); await p.waitForSelector('#morgen:not([hidden])', { timeout: 60000 }); await H.warte(500); await f('morgen14');
  const wahl = await p.evaluate(() => !!papiermond.stand.wahl); if (!wahl) await H.weiter();
  for (const k of ['ausbau', 'blatt', 'himmel', 'menue']) { if (wahl) break; await H.tippen({ ausbau: '#k-tau', blatt: '#k-blatt', himmel: '#k-himmel', menue: '#k-menue' }[k]); await H.warte(450); await f(k); await H.tippen('.zu'); await H.warte(80); }
  await p.evaluate(() => papiermond.vorspulen(45, 'klug')); await H.warte(300); if (await p.evaluate(() => !!papiermond.stand.wahl)) { await f('weiter'); await p.evaluate(() => papiermond.vorspulen(3, 'klug')); }
  await H.boegenZu(); await H.bereit(); await f('spaet'); await H.nacht('tisch'); await H.warte(1100); await f('spaettisch'); await H.tippen('#k-hoch'); await p.waitForFunction(() => papiermond.modus === 'nacht' && papiermond.nacht.t > papiermond.nacht.t3 + 5000, null, { timeout: 90000 }); await f('spaetmond');
  await x.close(); console.log(n, i, 'Fotos');
}
await b.close(); s.close();
