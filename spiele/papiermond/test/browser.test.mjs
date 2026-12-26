import test, { before, after } from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
import { lesbar } from './lesbar.mjs';
import { starten } from '../werkzeug/server.mjs'; import { hand } from '../werkzeug/hand.mjs'; import { stand, standWahl } from '../werkzeug/staende.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'); let b, s, haken = null; const TOR = +(process.env.TOR || 8140), URL0 = `http://localhost:${TOR}/?pruefen&saat=5&tempo=4&guete=.4`; // TOR=8141 node --test --test-name-pattern=… : Teile gleichzeitig laufen lassen
before(async () => { s = await starten(TOR, (p, d) => haken?.(p, d)); b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); }); after(async () => { await b.close(); s.close(); });
async function seite(w, h, touch, mehr = {}) { const x = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block', ...mehr }), p = await x.newPage(), fehler = []; p.on('pageerror', e => fehler.push(e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Service Worker registration blocked|GL Driver Message|GPU stall/.test(m.text())) fehler.push(m.text()); }); return { x, p, fehler, H: hand(p, touch) }; }
const start = async (o, u = URL0) => { await o.p.goto(u); await o.H.tippen('#k-start'); await o.H.bereit(); };
const kern = p => p.evaluate(() => { const s = papiermond.stand; return { nacht: s.nacht, tau: s.tau, falze: s.falze, pflanzen: s.pflanzen.length, album: s.album.length, tisch: `${s.tisch.schnitte.length} Schnitte, ${s.tisch.falze.length} Falze, bei ${s.tisch.schnitte.map(c => c.poly[0].map(v => v.toFixed(2)))}` }; });
// Nichts ragt aus dem Bild, kein Text läuft über seinen Kasten
const ueberlauf = p => p.evaluate(async () => { await Promise.all(document.getAnimations().filter(a => a.effect.getComputedTiming().endTime < 3000).map(a => a.finished.catch(() => 0))); const l = []; // erst zu Ende bewegen lassen
  for (const e of document.querySelectorAll('button,p,h1,h2,h3,span,b,small,.zeile,.wunsch')) { if (!e.offsetParent || e.closest('[hidden]') || getComputedStyle(e).clipPath === 'inset(50%)' || getComputedStyle(e.closest('#ui') || e).visibility === 'hidden') continue; const r = e.getBoundingClientRect(); if (!r.width) continue; if (r.left < -1 || r.right > innerWidth + 1) l.push('Rand: ' + (e.id || e.textContent.slice(0, 40))); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') l.push('Text: ' + (e.id || e.textContent.slice(0, 40))); } for (const e of document.querySelectorAll('footer button')) { const r = e.getBoundingClientRect(); if (e.offsetParent && r.bottom > innerHeight) l.push('unten: ' + e.id); } return l; });

test('Handy, per Touch: vom Start mit der gezeigten Geste bis Nacht 6, neu laden, alles noch da', { timeout: 240000 }, async () => {
  const o = await seite(390, 844, true), { p, H } = o; await start(o);
  assert.match(await p.textContent('#hinweis'), /Zieh die eine Blüte auf die andere/);
  const z = await p.evaluate(() => papiermond.marken.map(m => [m.x, m.y])); await H.falten(z[0], z[1]); assert.equal((await p.evaluate(() => papiermond.marken.length)), 1, 'Blüten liegen aufeinander');
  assert.match(await p.textContent('#hinweis'), /Schneide im Kreis/); const m = await p.evaluate(() => [papiermond.marken[0].x, papiermond.marken[0].y]); await H.kreis(m, .15);
  await H.tippen('#k-hoch'); await p.waitForSelector('#morgen:not([hidden])', { timeout: 60000 }); assert.match(await p.textContent('#morgen'), /2 Blüten/); await H.weiter();
  while ((await kern(p)).nacht < 6) { await H.nacht(); assert.deepEqual(await ueberlauf(p), []); await H.weiter(); }
  await H.nacht('tisch'); const vor = await kern(p); assert.ok(vor.tau > 0 && vor.album >= 4 && !vor.tisch.startsWith('0'));
  await p.reload(); await H.tippen('#k-start'); await H.bereit(); assert.deepEqual(await kern(p), vor); await H.tippen('#k-zurueck'); assert.notEqual((await kern(p)).tisch, vor.tisch, 'Zurücknehmen geht auch nach dem Neuladen'); assert.deepEqual(o.fehler, []); await o.x.close();
});
test('Handy: Safari beendet die Seite mitten in der Nacht, der Ertrag ist trotzdem da', { timeout: 120000 }, async () => {
  const o = await seite(390, 844, true), { p, H } = o; await start(o); await H.nacht('tisch'); await H.tippen('#k-hoch'); await p.waitForFunction(() => papiermond.modus === 'nacht', null, { timeout: 30000 }); const tau = await p.evaluate(() => papiermond.stand.tau); assert.ok(tau > 0);
  await p.goto('about:blank'); await p.goto(URL0); await H.tippen('#k-start'); await H.bereit(); const k = await kern(p); assert.equal(k.tau, tau); assert.equal(k.nacht, 2); assert.deepEqual(o.fehler, []); await o.x.close();
});
test('Computer, mit der Maus: spielen, kaufen, zurücknehmen, Alternative ansehen, Himmel', { timeout: 240000 }, async () => {
  const o = await seite(1440, 900, false), { p, H } = o; await start(o); await H.nacht(); await H.weiter(); await p.evaluate(() => { papiermond.vorspulen(9, 'mittel'); papiermond.tau(500); }); await H.boegenZu(); await H.bereit();
  await H.nacht('tisch'); const n = await p.evaluate(() => papiermond.stand.tisch.schnitte.length); await p.click('#k-zurueck'); assert.equal(await p.evaluate(() => papiermond.stand.tisch.schnitte.length), n - 1); await H.nacht('tisch').catch(() => {}); await H.bereit();
  await p.click('#k-tau'); const tau = await p.evaluate(() => papiermond.stand.tau); await p.locator('.kauf.kann').last().click(); assert.ok(await p.evaluate(() => papiermond.stand.tau) < tau); await H.warte(100); if (await p.locator('.zu').count()) await p.click('.zu'); await H.boegenZu(); await H.bereit();
  await p.click('#k-hoch'); await p.waitForSelector('#morgen:not([hidden])', { timeout: 60000 }); await p.getByText('Was wäre gegangen?').click(); await p.waitForFunction(() => document.querySelector('#morgen').hidden || /Besser hätte/.test(document.querySelector('#morgen').textContent), null, { timeout: 20000 });
  if (await p.evaluate(() => document.querySelector('#morgen').hidden)) { assert.match(await p.textContent('#hinweis'), /statt/); await H.warte(800); await p.click('#k-hoch'); await p.waitForSelector('#morgen:not([hidden])'); }
  assert.deepEqual(await ueberlauf(p), []); if (!await p.evaluate(() => papiermond.stand.wahl)) { await H.weiter(); await p.click('#k-himmel'); await p.locator('.monde button').first().click(); await H.warte(700); assert.match(await p.textContent('#bogen'), /\d+ (Loch|Löcher)\./); } assert.deepEqual(o.fehler, []); await o.x.close();
});
// Spielstand von einer neutralen Adresse aus ablegen, sonst sichert das Spiel beim Verlassen seinen eigenen darüber
const einlegen = async (o, text, u = URL0) => { await o.p.goto(`http://localhost:${TOR}/js/geo.js`); await o.p.evaluate(t => { localStorage['papiermond.stand'] = t; }, JSON.stringify({ ...JSON.parse(text), zeit: Date.now() })); await o.p.goto(u); await o.H.tippen('#k-start'); };
for (const [name, w, h, t] of [['kleines Handy', 360, 640, true], ['Handy quer', 844, 390, true], ['iPad', 820, 1180, true], ['iPad quer', 1180, 820, true], ['Computer', 1440, 900, false]]) for (const n of [7, 57, 187]) test(`Nichts läuft über Ränder, ${name}, Nacht ${n}: alle Bögen`, { timeout: 120000 }, async () => {
  const o = await seite(w, h, t), { p, H } = o, laden = text => einlegen(o, text);
  if (n === 57) { await laden(standWahl()); await p.waitForSelector('#decke:not([hidden])'); assert.deepEqual(await ueberlauf(p), [], `${w} Wahl`); }
  await laden(stand(n)); assert.ok(await p.evaluate(() => papiermond.stand.nacht) > n);
  if (n === 187) { await p.locator('#feier .haupt').waitFor({ timeout: 60000 }); assert.deepEqual(await ueberlauf(p), [], `${w} Finale`); await H.tippen('#feier .haupt'); }
  await H.boegenZu(); await H.bereit(); assert.deepEqual(await ueberlauf(p), [], `${w} Tisch ${n}`);
  for (const k of ['#k-tau', '#k-blatt', '#k-himmel', '#k-menue']) { await H.tippen(k); assert.deepEqual(await ueberlauf(p), [], `${w} ${k} ${n}`); if (k === '#k-menue') { await H.tippen('#sich'); assert.deepEqual(await ueberlauf(p), []); } await H.tippen('.zu'); }
  await H.nacht(); await H.warte(500); assert.deepEqual(await ueberlauf(p), [], `${w} Morgen ${n}`);
  if (n === 57) { await p.evaluate(async () => (await import('./js/morgen.js')).feiern(Object.keys(papiermond.R.WUNSCHTEXT).slice(0, 2).map(art => ({ art, ziel: 12 })), () => {})); await p.locator('#feier .haupt').waitFor(); assert.deepEqual(await ueberlauf(p), [], `${w} Feier`); }
  assert.deepEqual(o.fehler, []); await o.x.close();
});
// Kontrast mindestens 4,5 zu 1, Tippflächen mindestens 44 Pixel. „Bewegung reduzieren“ ist dabei an: Dann darf sich nichts von selbst bewegen.
for (const [w, h] of [[390, 844], [844, 390], [1180, 820]]) for (const n of [7, 57, 187]) test(`Lesbar und gut zu treffen, ohne Eigenbewegung: ${w}×${h}, Nacht ${n}`, { timeout: 110000 }, async () => {
  const o = await seite(w, h, true, { reducedMotion: 'reduce' }), { p, H } = o, gut = async wo => { const r = await lesbar(p); assert.deepEqual([r.schlecht, r.klein], [[], []], wo); assert.equal(await p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect.getComputedTiming().iterations === Infinity).length), 0, wo + ': bewegt sich'); };
  if (n === 7) { await p.goto(URL0); await gut('Titel'); } await einlegen(o, stand(n)); if (n === 187) { await p.locator('#feier .haupt').waitFor({ timeout: 60000 }); await gut('Finale'); await H.tippen('#feier .haupt'); } await H.boegenZu(); await H.bereit(); await gut('Tisch');
  for (const k of ['#k-tau', '#k-blatt', '#k-himmel', '#k-menue']) { await H.tippen(k); await gut(k); if (k === '#k-himmel') { await H.tippen('.monde button:first-child'); await gut('ein Mond'); } await H.tippen('.zu'); }
  await H.nacht(); await H.warte(300); await gut('Morgen'); if (h > 500) assert.equal(await p.locator('.lauf.mehr').count(), 0, 'Morgenkarte zeigt alles'); assert.deepEqual(o.fehler, []); await o.x.close();
});
test('Die gezeigte Rechnung am Morgen ergibt genau den Ertrag', { timeout: 120000 }, async () => {
  const o = await seite(390, 844, true), { p, H } = o; for (const n of [7, 57]) { await einlegen(o, stand(n)); await H.boegenZu(); for (let i = 0; i < 3; i++) { const vor = await p.evaluate(() => papiermond.stand.tau); await H.nacht();
    const r = await p.evaluate(() => { const z = t => +t.replace(/[^0-9,]/g, '').replace(',', '.'), l = [...document.querySelectorAll('#morgen .rechnung .zeile')], s = l.filter(e => !e.matches('.mal')).map(e => e.querySelector('b').firstChild?.textContent || '').filter(Boolean), m = l.filter(e => e.matches('.mal')).map(e => z(e.querySelector('b').textContent)); return { summe: s.reduce((a, t) => a + t.split('×').map(z).reduce((x, y) => x * y, 1), 0), mal: m.reduce((a, b) => a * b, 1), wort: document.querySelector('#m-zahl').textContent, zeigt: z(document.querySelector('#m-zahl').textContent), stand: papiermond.stand.tau, roh: s.join(' + ') }; });
    assert.equal(r.wort, await p.evaluate(d => papiermond.zahl(d), r.stand - vor)); if (r.stand - vor < 1e4) { assert.equal(r.stand - vor, r.zeigt); assert.ok(Math.abs(r.summe * r.mal / Math.max(1, r.zeigt) - 1) < .012, JSON.stringify(r)); } if (await p.evaluate(() => !!papiermond.stand.wahl)) break; await H.weiter(); } }
  assert.deepEqual(o.fehler, []); await o.x.close();
});
test('Überspringen verliert nichts: durchgetippt oder angesehen, der Ertrag ist derselbe', { timeout: 120000 }, async () => {
  const lauf = async tippen => { const o = await seite(390, 844, true), { p, H } = o; await einlegen(o, stand(7), URL0.replace('tempo=4', 'tempo=2')); await H.nacht('tisch'); await H.tippen('#k-hoch');
    if (tippen) for (let i = 0; i < 40 && await p.evaluate(() => document.querySelector('#morgen').hidden); i++) { await H.zug([[195, 300]]); await H.warte(120); } await p.waitForSelector('#morgen:not([hidden])', { timeout: 60000 }); if (tippen) await H.zug([[195, 560]]); await H.warte(100);
    const r = await p.evaluate(() => { const s = papiermond.stand; return { tau: s.tau, nacht: s.nacht, pflanzen: s.pflanzen.map(p => [p.art, p.lv, p.x, p.y]), album: s.album.length }; }); assert.deepEqual(o.fehler, []); await o.x.close(); return r; };
  const [a, b] = await Promise.all([lauf(false), lauf(true)]); assert.deepEqual(b, a);
});
test('Umzug: die Szene endet am Tisch des neuen Landes, auch angetippt und ohne Bewegung', { timeout: 120000 }, async () => {
  for (const art of ['ganz', 'tippen', 'ruhe']) {
    const o = await seite(390, 844, true, art === 'ruhe' ? { reducedMotion: 'reduce' } : {}), { p, H } = o; await einlegen(o, standWahl(), URL0.replace('tempo=4', 'tempo=2')); await p.waitForSelector('#decke:not([hidden])'); const nr = await p.evaluate(() => papiermond.stand.land.nr);
    await p.evaluate(async () => { const { A } = papiermond, { spiel } = await import('./js/spiel.js'); spiel.weiterziehen(A.S.album.length - 1, A.S.wahl.eig[0]); }); await p.waitForFunction(() => papiermond.modus === 'umzug' && !document.querySelector('#ankunft').hidden, null, { timeout: 20000 });
    assert.match(await p.textContent('#ankunft'), new RegExp(`Land ${nr + 1}`)); assert.deepEqual(await ueberlauf(p), []); if (art === 'tippen') await p.touchscreen.tap(200, 500);
    await H.bereit(); assert.equal(await p.evaluate(() => papiermond.stand.land.nr), nr + 1); assert.ok(await p.locator('#ankunft').isHidden()); assert.ok(await p.locator('#k-tau').isVisible()); await H.warte(700); assert.equal(await p.locator('#bogen.mehr').count(), 0, 'die Papierwahl passt ganz ins Bild'); await H.boegenZu(); await H.bereit(); await H.falten([.8, 0], [-.4, .1]); assert.equal(await p.evaluate(() => papiermond.stand.tisch.falze.length), 1, art + ': danach geht das Spiel weiter'); assert.deepEqual(o.fehler, []); await o.x.close();
  }
});
test('Ein Kauf, der einen Wunsch erfüllt, wird sofort gefeiert', { timeout: 60000 }, async () => {
  const o = await seite(390, 844, true), { p, H } = o; await einlegen(o, stand(7)); await H.boegenZu(); await H.bereit();
  const vor = await p.evaluate(() => { const s = papiermond.stand; s.wunsch = s.wunsch.filter(w => w.art !== 'garten'); s.wunsch.unshift({ art: 'garten', ziel: s.pflanzen.length + 1, ist: 0, ok: 0 }); s.tau = 1e9; return s.falze; }); await H.tippen('#k-tau');
  for (let i = 0; i < 12 && await p.evaluate(v => papiermond.stand.falze === v, vor); i++) await H.tippen('.kauf.kann[data-k="land"]').catch(() => H.tippen(p.locator('.kauf.kann').last()));
  await p.locator('#feier:not([hidden]) .haupt').waitFor({ timeout: 10000 }); assert.equal(await p.evaluate(() => papiermond.stand.falze), vor + 1); assert.deepEqual(await ueberlauf(p), []); await H.tippen('#feier .haupt'); await H.boegenZu(); await H.bereit(); assert.deepEqual(o.fehler, []); await o.x.close();
});
test('Zu teuer: der Knopf sagt, wie viel fehlt, und nimmt nichts', { timeout: 60000 }, async () => {
  const o = await seite(390, 844, true), { p, H } = o; await einlegen(o, stand(7)); await H.boegenZu(); await H.bereit(); await p.evaluate(() => { papiermond.stand.tau = 1; }); await H.tippen('#k-tau'); const vor = await p.evaluate(() => JSON.stringify([papiermond.stand.tau, papiermond.stand.ausbau])); await H.warte(500); await p.locator('.kauf[aria-disabled]').first().click({ force: true });
  assert.match(await p.textContent('#bogen'), /Es fehlt|Es fehlen/); assert.equal(await p.evaluate(() => JSON.stringify([papiermond.stand.tau, papiermond.stand.ausbau])), vor); assert.deepEqual(o.fehler, []); await o.x.close();
});
test('Was gezeichnet ist, ist auch gemeint: der Kreis genau um eine Blüte trifft sie, in jedem Land', { timeout: 60000 }, async () => {
  const o = await seite(390, 844, true), { p } = o; await start(o);
  const l = await p.evaluate(async () => { const { pflanzenBild, obenGroesse } = await import('./js/pflanzen.js'), { landFarben } = await import('./js/bild.js'), l = [], rp = 30;
    for (const art of 'bpzkfugs') for (const land of art === 'b' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 13] : [1]) for (const lv of art === 'b' ? [0, 3, 6] : [0]) { const P = { art, lv, id: 1, ruht: 0, nr: 1, paar: 1 }, z = obenGroesse(P, land, rp), c = pflanzenBild(P, landFarben(land), land, z, 'oben', 1), n = c.width, d = c.getContext('2d').getImageData(0, 0, n, n).data, r = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 128) r.push(Math.hypot(x - n / 2, y - n / 2) / n * z / rp); r.sort((a, b) => a - b); l.push([art + lv + ' Land ' + land, r[r.length * .97 | 0]]); } return l; });
  assert.deepEqual(l.filter(([, r]) => !(r > .8 && r < 1.12)), []); assert.deepEqual(o.fehler, []); await o.x.close();
});
for (const [w, h] of [[844, 390], [667, 375], [320, 568], [360, 640]]) test(`Alle Knöpfe des Tisches liegen im Bild: ${w}×${h}`, { timeout: 60000 }, async () => {
  const o = await seite(w, h, true), { p, H } = o; await einlegen(o, stand(7)); await H.boegenZu(); await H.bereit();
  assert.deepEqual(await p.evaluate(() => ['k-tau', 'k-blatt', 'k-himmel', 'k-menue', 'w-falten', 'w-schneiden', 'k-hoch', 'k-zurueck'].filter(i => { const r = document.getElementById(i).getBoundingClientRect(); return !(r.width > 20 && r.left > -1 && r.top > -1 && r.right < innerWidth + 1 && r.bottom < innerHeight + 1); })), []); assert.deepEqual(o.fehler, []); await o.x.close();
});
test('Zurücknehmen lässt das Werkzeug in der Hand, Strg+Z auch, und ein gesperrtes Werkzeug sagt, warum', { timeout: 90000 }, async () => {
  const o = await seite(1180, 820, false), { p, H } = o; await einlegen(o, stand(57)); await H.boegenZu(); await H.bereit(); const T = () => p.evaluate(() => [papiermond.stand.tisch.falze.length, papiermond.stand.tisch.schnitte.length, papiermond.A.werk]), lage = () => p.evaluate(() => ['k-hoch', 'w-schneiden', 'wuensche'].map(i => Math.round(document.getElementById(i).getBoundingClientRect().top)));
  await p.evaluate(() => { const t = papiermond.stand.tisch; t.falze.length = t.schnitte.length = 0; papiermond.stand.papier = 'schreib'; }); await H.falten([.7, 0], [-.4, 0]); await p.click('#w-schneiden'); const vorher = await lage(); await H.kreis([-.35, .05], .14); await H.kreis([-.3, -.45], .12); assert.deepEqual(await T(), [1, 2, 'schneiden']); assert.deepEqual(await lage(), vorher, 'beim Schneiden rückt kein Knopf weg');
  await p.locator('#w-falten').click({ force: true }); await H.warte(80); assert.equal((await T())[2], 'schneiden'); assert.match(await p.textContent('#hinweis'), /Falten|Falz|gefaltet/i); await p.click('#k-zurueck'); await H.bereit(); assert.deepEqual(await T(), [1, 1, 'schneiden']); await p.keyboard.press('Control+z'); await H.bereit(); assert.deepEqual(await T(), [1, 0, 'schneiden']); await p.keyboard.press('Control+z'); await H.bereit(); assert.deepEqual(await T(), [0, 0, 'falten']); assert.deepEqual(o.fehler, []); await o.x.close();
});
for (const [w, h] of [[820, 1180], [390, 844]]) test(`Der Mond bleibt frei, wenn zum ersten Mal Wünsche erscheinen: ${w}×${h}`, { timeout: 150000 }, async () => {
  const o = await seite(w, h, true), { p, H } = o; await start(o); while (await p.evaluate(() => !document.querySelector('#wuensche').offsetHeight)) { await H.nacht(); await H.weiter(); assert.ok((await kern(p)).nacht < 9); }
  await H.warte(700); const m = await p.evaluate(() => [papiermond.blick.y + papiermond.blick.s, document.querySelector('#wuensche').getBoundingClientRect().top]); assert.ok(m[0] < m[1] + 6, `Rand des Papiers ${m[0]}, Tafel ab ${m[1]}`); assert.deepEqual(o.fehler, []); await o.x.close();
});
test('Morgen: die Zahl wächst nur, und auf dem Handy bleibt der Garten zu sehen', { timeout: 150000 }, async () => {
  for (const [w, h, n, frei] of [[390, 844, 57, .36], [390, 844, 120, .36], [360, 640, 120, .25]]) {
    const o = await seite(w, h, true), { p, H } = o; await einlegen(o, stand(n), URL0.replace('&tempo=4', '')); await H.boegenZu(); await H.bereit(); await H.nacht('tisch'); await p.evaluate(() => { window.lauf = []; const f = () => { const t = document.querySelector('#m-zahl')?.textContent; if (t && !document.querySelector('#morgen').hidden && t !== lauf.at(-1)) lauf.push(t); requestAnimationFrame(f); }; f(); }); await H.tippen('#k-hoch'); await p.waitForSelector('#morgen.fertig', { timeout: 60000 });
    const l = (await p.evaluate(() => lauf)).map(t => { const [z, e = ''] = t.split(/\s/); return parseFloat(z.replace(/\./g, '').replace(',', '.')) * ({ 'Tsd.': 1e3, 'Mio.': 1e6, 'Mrd.': 1e9 }[e] || 1); }); assert.ok(l.length > 3, 'zählt'); assert.ok(l.every((x, i) => !i || x >= l[i - 1]), 'rückwärts: ' + l.join(' '));
    const oben = await p.evaluate(() => document.querySelector('#morgen').offsetTop / innerHeight); assert.ok(oben >= frei, `${w}×${h}, Nacht ${n}: Karte ab ${oben.toFixed(2)}`); assert.deepEqual(o.fehler, []); await o.x.close();
  }
});
test('Jedes Vergleichsding ist ganz im Bild und keins angeschnitten', { timeout: 60000 }, async () => {
  const o = await seite(390, 844, true), { p } = o; await p.goto(URL0); assert.deepEqual(await p.evaluate(async () => {
    const V = await import('./js/vergleich.js'), { FARBEN } = await import('./js/bild.js'), l = []; for (const art of Object.keys(V.DING)) { const c = V.dingBild(art, FARBEN[0], 200, 3, '#102030').c, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height; let r = 0; for (let y = 0; y < H; y++) for (const x of [0, W - 1]) if (d[(y * W + x) * 4 + 3] > 90) r++; for (let x = 0; x < W; x++) if (d[x * 4 + 3] > 90) r++; if (r > 3) l.push(art + ' ' + r); } return l; }), []); await o.x.close();
});
for (const [w, h] of [[390, 844], [844, 390]]) test(`Die Große Nacht: eigene Feier mit den Monden dieses Landes, ${w}×${h}`, { timeout: 60000 }, async () => {
  const o = await seite(w, h, true), { p, H } = o; await einlegen(o, stand(57)); await H.boegenZu(); await H.bereit(); await p.evaluate(async () => (await import('./js/feier.js')).feiern([papiermond.stand.wunsch.find(w => w.art === 'land')], () => { window.fertig = 1; })); await p.locator('#feier .haupt').waitFor(); assert.match(await p.textContent('#feier'), /Die Große Nacht.*Tau auf einmal/s); await H.warte(900); assert.deepEqual(await ueberlauf(p), []); await H.tippen('#feier .haupt'); await p.waitForFunction(() => window.fertig); assert.deepEqual(o.fehler, []); await o.x.close();
});
test('Klang: jede Handlung klingt, nur mit Aufnahmen, und Stumm ist stumm', { timeout: 90000 }, async () => {
  const o = await seite(390, 844, true), { p, H } = o; await p.addInitScript(() => {
    window.klang = []; const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { klang.push([this.buffer.duration.toFixed(1), this.loop, a[1]]); return s.apply(this, a); };
    window.gerechnet = 0; const o = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { gerechnet++; return o.call(this); }; const c = AudioNode.prototype.connect; AudioNode.prototype.connect = function (z, ...r) { if (z instanceof AudioDestinationNode) { window.mess = this.context.createAnalyser(); mess.fftSize = 2048; c.call(this, mess); } return c.call(this, z, ...r); }; });
  const seit = async f => { await p.evaluate(() => { klang.length = 0; }); await f(); await p.waitForTimeout(250); return p.evaluate(() => klang.map(k => k[0])); }, laut = () => p.evaluate(async () => { let m = 0; const d = new Float32Array(2048); for (let i = 0; i < 12; i++) { mess.getFloatTimeDomainData(d); for (const v of d) m = Math.max(m, Math.abs(v)); await new Promise(r => setTimeout(r, 40)); } return m; });
  await start(o); await p.waitForFunction(() => klang.some(k => k[1])); const [ton, papier, schere] = ['52.0', '6.3', '4.3'];
  const z = await p.evaluate(() => papiermond.marken.map(m => [m.x, m.y])); let l = await seit(() => H.falten(z[0], z[1])); assert.ok(l.includes(papier) && l.includes(ton), 'Falten: ' + l); const m = await p.evaluate(() => [papiermond.marken[0].x, papiermond.marken[0].y]); l = await seit(() => H.kreis(m, .15)); assert.ok(l.includes(schere) && l.includes(ton), 'Schneiden: ' + l); assert.ok(await laut() > .002);
  l = await seit(async () => { await H.tippen('#k-hoch'); await p.waitForSelector('#morgen:not([hidden])', { timeout: 60000 }); }); assert.ok(l.filter(k => k === ton).length > 2 && l.includes(papier), 'Nacht: ' + l); assert.equal(await p.evaluate(() => gerechnet), 0);
  await H.weiter(); await H.tippen('#k-menue'); for (let i = 0; i < 3 && await p.evaluate(() => papiermond.stand.opt.ton) > 0; i++) await H.tippen('#ton'); await p.waitForTimeout(500); assert.ok(await laut() < .0005, 'stumm'); assert.deepEqual(o.fehler, []); await o.x.close();
});
test('Ohne Grafikkarte: falten, schneiden, Nacht, Morgen und Karten gehen auch', { timeout: 120000 }, async () => {
  const o = await seite(390, 844, true), { p, H } = o; await einlegen(o, stand(7), URL0 + '&ohnegl'); assert.equal(await p.evaluate(() => !!document.querySelector('canvas').getContext('webgl2')), false); await H.boegenZu(); await H.nacht(); assert.ok(await p.evaluate(() => papiermond.stand.nacht) > 8); await H.weiter();
  for (const k of ['#k-tau', '#k-blatt', '#k-himmel', '#k-menue']) { await H.tippen(k); await H.tippen('.zu'); } assert.deepEqual(o.fehler, []); await o.x.close();
});
test('Ein Spielstand der ersten Fassung öffnet sich im neuen Spiel unverändert', { timeout: 60000 }, async () => {
  for (const alt of JSON.parse(await readFile(new URL('./alte-staende.json', import.meta.url), 'utf8'))) { const o = await seite(390, 844, true), { p } = o; await einlegen(o, JSON.stringify(alt)); const k = await kern(p); assert.equal(k.tau, alt.tau); assert.equal(k.nacht, alt.nacht); assert.equal(k.falze, alt.falze); assert.equal(k.pflanzen, alt.pflanzen.length); assert.equal(k.album, alt.album.length); assert.deepEqual(o.fehler, []); await o.x.close(); }
});
test('Sicherungscode zieht auf ein anderes Gerät um', { timeout: 120000 }, async () => {
  const a = await seite(390, 844, true); await start(a); await a.p.evaluate(() => papiermond.vorspulen(20, 'mittel')); await a.H.boegenZu(); if (await a.p.evaluate(() => papiermond.stand.wahl)) await a.p.evaluate(() => papiermond.vorspulen(1)); await a.H.boegenZu(); await a.H.tippen('#k-menue'); await a.H.tippen('#sich'); await a.p.waitForFunction(() => document.querySelector('#aus').value.startsWith('MOND1')); const code = await a.p.inputValue('#aus'), ka = await kern(a.p);
  const c = await seite(1180, 820, true); await start(c, `http://localhost:${TOR}/?pruefen&saat=9&guete=.4`); await c.H.tippen('#k-menue'); await c.H.tippen('#sich'); await c.p.fill('#ein', 'Unsinn'); await c.H.tippen('#los'); assert.match(await c.p.textContent('#meldung'), /kein Sicherungscode/); await c.p.fill('#ein', code); await c.H.tippen('#los'); await c.p.waitForFunction(() => /Gefunden/.test(document.querySelector('#meldung').textContent)); await c.H.tippen('#los'); await c.H.boegenZu(); await c.H.bereit(); assert.deepEqual(await kern(c.p), ka); assert.deepEqual([...a.fehler, ...c.fehler], []); await a.x.close(); await c.x.close();
});
test('Acht Stunden weg: der letzte Mond hat weiter geschienen', { timeout: 90000 }, async () => {
  const o = await seite(390, 844, true), { p, H } = o; await start(o); await p.evaluate(() => papiermond.vorspulen(8, 'mittel')); await H.boegenZu(); const vor = await kern(p); await p.evaluate(() => { const s = JSON.parse(localStorage['papiermond.stand']); s.zeit -= 8 * 36e5; localStorage.probe = JSON.stringify(s); }); await p.addInitScript(() => { if (localStorage.probe) { localStorage['papiermond.stand'] = localStorage.probe; delete localStorage.probe; } }); await p.reload(); await H.tippen('#k-start'); const da = await p.waitForSelector('#decke:not([hidden])', { timeout: 5000 }).then(() => p.textContent('#bogen')).catch(() => ''); const k = await kern(p); assert.ok(k.tau > vor.tau, `${k.tau} > ${vor.tau}: ${da}`); assert.match(da, /8 Stunden/); await o.x.close();
});
test('Handy: mit zwei Fingern vergrößern, dabei wird nichts gefaltet', { timeout: 60000 }, async () => {
  const o = await seite(390, 844, true), { p, H, x } = o; await start(o); const vor = await p.evaluate(() => papiermond.blick.s), c = await x.newCDPSession(p), t = (type, l) => c.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], id) => ({ x, y, id })) });
  await t('touchStart', [[180, 400]]); await t('touchStart', [[180, 400], [220, 400]]); for (let i = 1; i <= 8; i++) await t('touchMove', [[180 - i * 8, 400], [220 + i * 8, 400]]); await t('touchEnd', []); await H.bereit(); const nach = await p.evaluate(() => papiermond.blick.s);
  assert.ok(nach > vor * 2, `${vor} -> ${nach}`); assert.equal(await p.evaluate(() => papiermond.stand.tisch.falze.length), 0); assert.deepEqual(o.fehler, []); await x.close();
});
test('Morgenkarte liegt acht Stunden offen: der Ertrag kommt und wird begrüßt', { timeout: 90000 }, async () => {
  const o = await seite(390, 844, true), { p, H } = o; await start(o); await p.evaluate(() => papiermond.vorspulen(8, 'mittel')); await H.boegenZu(); await H.nacht(); const vor = (await kern(p)).tau; await p.evaluate(() => { papiermond.uhrVor(8); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForSelector('#decke:not([hidden])'); assert.match(await p.textContent('#bogen'), /8 Stunden/); assert.ok((await kern(p)).tau > vor); await H.boegenZu(); await H.weiter(); assert.deepEqual(o.fehler, []); await o.x.close();
});
test('Zwei Fenster: das ältere hält still und überschreibt nichts', { timeout: 60000 }, async () => {
  const o = await seite(390, 844, true), { p, H, x } = o; await start(o); const q = await x.newPage(), Q = hand(q, true); await q.goto(URL0); await Q.tippen('#k-start'); await Q.bereit(); await q.evaluate(() => papiermond.vorspulen(3)); await p.waitForFunction(() => /anderen Fenster/.test(document.querySelector('#bogen').textContent)); await p.bringToFront(); await p.evaluate(() => dispatchEvent(new Event('pagehide')));
  assert.equal(await q.evaluate(() => JSON.parse(localStorage['papiermond.stand']).nacht), 4); await H.tippen('#hier'); await H.tippen('#k-start'); assert.equal((await kern(p)).nacht, 4); await x.close();
});
test('Service Worker: läuft ohne Netz und liefert neue Fassungen aus, der Stand bleibt', { timeout: 120000 }, async () => {
  const o = await seite(390, 844, true, { serviceWorkers: 'allow' }), { p, H, x } = o; await p.goto(URL0); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 }); await H.tippen('#k-start'); await p.evaluate(() => papiermond.vorspulen(3)); const k = await kern(p);
  await x.setOffline(true); await p.reload(); await H.tippen('#k-start'); assert.equal((await kern(p)).nacht, k.nacht); await x.setOffline(false);
  haken = (f, d) => f === '/sw.js' ? Buffer.from(String(d).replace(/papiermond-[0-9a-f]{12}/, 'papiermond-neueneueneue')) : f === '/index.html' ? Buffer.from(String(d).replace('<title>Papiermond', '<title>Neu')) : d;
  await p.evaluate(async () => { (await navigator.serviceWorker.getRegistration()).update(); }); await p.waitForFunction(() => document.title === 'Neu', null, { timeout: 30000 }); assert.equal(await p.evaluate(() => papiermond.stand.nacht), k.nacht); haken = null; assert.deepEqual(o.fehler.filter(f => !/ERR_INTERNET|Failed to load/.test(f)), []); await x.close();
});
