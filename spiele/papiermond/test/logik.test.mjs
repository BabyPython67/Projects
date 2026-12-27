import test from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises';
import * as G from '../js/geo.js'; import * as R from '../js/regeln.js'; import * as D from '../js/stand.js'; import { nachtSpielen, besterZug } from '../js/bot.js'; import { bauen } from '../werkzeug/fassung.mjs';
import { gesichtVon } from '../js/gesicht.js'; import { FARBEN } from '../js/bild.js'; import { GESICHT } from '../js/ort.js'; import { TONARTEN, plattenrunde } from '../js/klang.js'; import * as N from '../js/nachtklang.js'; import { readdir } from 'node:fs/promises';
const nah = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
const leer = () => { const s = R.neuesSpiel(1, 0); s.pflanzen = []; s.nacht = 10; return s; };
const mond = (falze, polys, papier = 'gold') => ({ falze, schnitte: polys.map(poly => ({ poly, tiefe: falze.length })), papier });
const speicher = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };

test('Falten legt den gezogenen Punkt genau auf sein Ziel', () => {
  const f = G.falzVon([-.4, .2], [.5, -.1]), p = G.klappen(f, [-.4, .2]); nah(p[0], .5); nah(p[1], -.1); assert.deepEqual(G.klappen(f, [.5, -.1]), [.5, -.1]);
});
test('Lagen behalten die Papierfläche und Urbilder kehren die Abbildung um', () => {
  const f = [G.falzVon([-.7, 0], [.6, .1]), G.falzVon([.2, .8], [.3, -.5]), G.falzVon([.8, -.3], [.2, 0])];
  nah(G.lagen(f).reduce((s, p) => s + G.flaeche(p), 0), G.flaeche(G.SCHEIBE), 1e-3);
  const q = G.abbilden(f, [-.3, .4]), u = G.urbilder(f, q); assert.ok(u.some(p => Math.hypot(p[0] + .3, p[1] - .4) < 1e-9)); for (const p of u) { const z = G.abbilden(f, p); nah(z[0], q[0]); nah(z[1], q[1]); }
});
test('Ein Schnitt durch drei Falze ergibt acht Löcher', () => {
  const f = [G.falzVon([0, -1], [0, 1]), G.falzVon([-1, 0], [1, 0]), G.falzVon([0, 1], [1, 0])]; assert.equal(G.loecher(G.mondRaster(mond(f, [G.kreis(.6, .25, .07)]))).length, 8);
});
test('Was nicht mehr am Papier hängt, fällt heraus', () => {
  const f = [G.falzVon([0, -1], [0, 1])], halb = []; for (let i = 0; i <= 20; i++) halb.push([Math.cos(i / 20 * Math.PI) * .6, Math.sin(i / 20 * Math.PI) * .6]); halb.push([-.6, -.1], [-.5, -.1]); for (let i = 20; i >= 0; i--) halb.push([Math.cos(i / 20 * Math.PI) * .5, Math.sin(i / 20 * Math.PI) * .5]); halb.push([.5, -.1], [.6, -.1]);
  const r = G.mondRaster(mond(f, [halb])); assert.equal(r.inseln.length, 1); assert.equal(G.wemBei(r, 0, .1), 0);
});
test('Quer durchs Papier: der kleinere Teil fällt', () => {
  const s = []; for (let i = 0; i <= 20; i++) s.push([.7, -1.1 + i * .11]); const p = G.strichZuSchnitt([], s), r = G.mondRaster(mond([], [p])); assert.equal(G.wemBei(r, .85, 0), 0); assert.equal(G.wemBei(r, 0, 0), -1);
});
test('Kette: Wert mal Zahl der Blüten auf einen Schnitt', () => {
  const s = leer(); s.pflanzen.push(R.pflanze(s, 'b', -.4, 0), R.pflanze(s, 'b', .4, 0)); const f = [G.falzVon([-.4, 0], [.4, 0])];
  const eins = R.scheinen(s, mond(f, [G.kreis(.4, 0, .12)], 'x')); assert.equal(eins.schnitte[0].kette, 2); nah(eins.tau, 2 * 2 * eins.mal, 1);
  const zwei = R.scheinen(s, mond([], [G.kreis(.4, 0, .12), G.kreis(-.4, 0, .12)], 'x')); assert.ok(eins.tau > zwei.tau * 1.8);
});
test('Schläfer im Licht zerreißt die Kette, Ruhende zählen nicht', () => {
  const s = leer(); s.pflanzen.push(R.pflanze(s, 'b', -.2, 0), R.pflanze(s, 'b', .1, 0), R.pflanze(s, 's', -.05, .2)); s.pflanzen[1].ruht = 1;
  const e = R.scheinen(s, mond([], [G.kreis(0, 0, .5)], 'x')); assert.equal(e.geweckt, 1); assert.equal(e.schnitte[0].treffer.length, 1); assert.equal(e.schnitte[0].kette, 1); assert.equal(e.status[s.pflanzen[1].id], 'zu');
});
test('Je mehr offen, desto schwächer; Wasser zählt nicht', () => {
  const s = leer(), klein = R.scheinen(s, mond([], [G.kreis(0, 0, .3)])), gross = R.scheinen(s, mond([], [G.kreis(0, 0, .7)])); assert.ok(klein.hell > gross.hell * 3);
  s.land.wasser = mond([], [G.kreis(0, 0, .5)]); assert.ok(R.scheinen(s, mond([], [G.kreis(0, 0, .3)])).hell === 3);
});
test('Nachtfalter: Treffer in Folge verdoppeln, eine dunkle Nacht setzt zurück, er folgt der letzten Blüte', () => {
  const s = leer(); s.land.nr = 7; s.ausbau.land = 1; s.pflanzen.push(R.pflanze(s, 'f', .5, .4, { lv: 2 }), R.pflanze(s, 'b', .3, .4)); const h = (x, y, r) => { s.tisch = { falze: [], schnitte: [{ poly: G.kreis(x, y, r), tiefe: 0 }], tiefe: 0, frei: 0 }; return R.aufhaengen(s, 0); }; const f = s.pflanzen[0], w = R.wert(s, f);
  h(.4, .4, .3); assert.equal(f.lv, 3); assert.equal(R.wert(s, f), 2 * w); assert.ok(Math.hypot(f.x - .3, f.y - .4) < .4); h(f.x > 0 ? -.8 : .8, 0, .05); assert.equal(f.lv, 0);
});
test('Zählblume geht nur beim richtigen Schnitt auf', () => {
  const s = leer(); s.pflanzen.push(R.pflanze(s, 'u', .4, 0, { nr: 2 })); const a = G.kreis(.4, 0, .15), b = G.kreis(-.4, 0, .15); assert.equal(R.scheinen(s, mond([], [a, b])).status[s.pflanzen[0].id], 'falsch'); assert.equal(R.scheinen(s, mond([], [b, a])).status[s.pflanzen[0].id], 'auf');
});
test('Wer an der Großen Nacht hängt, dem kommt sie entgegen', () => {
  const s = leer(); R.neueWuensche(s); s.wunsch.slice(0, 5).forEach(w => { w.ok = 1; }); const w = s.wunsch.at(-1), z = w.ziel, e = { tau: 10, schnitte: [], status: {}, kette: 0 }; for (let i = 0; i < 3; i++) R.wuenschePruefen(s, e); assert.equal(w.ziel, z); for (let i = 0; i < 10; i++) R.wuenschePruefen(s, e); assert.ok(w.ziel < z * .6);
});
test('Pilz, Zwillinge, Glühwürmchen, Königin und Nebel halten ihre Regel', () => {
  let s = leer(); s.pflanzen.push(R.pflanze(s, 'p', .28, 0)); assert.equal(R.scheinen(s, mond([], [G.kreis(0, 0, .15)])).status[s.pflanzen[0].id], 'auf'); assert.equal(R.scheinen(s, mond([], [G.kreis(.28, 0, .15)])).status[s.pflanzen[0].id], 'verbrannt');
  s = leer(); s.pflanzen.push(R.pflanze(s, 'z', -.5, 0, { paar: 1 }), R.pflanze(s, 'z', .5, 0, { paar: 1 })); assert.equal(R.scheinen(s, mond([], [G.kreis(.5, 0, .15), G.kreis(-.5, 0, .15)])).blueten, 0); assert.equal(R.scheinen(s, mond([G.falzVon([-.5, 0], [.5, 0])], [G.kreis(.5, 0, .15)])).blueten, 2);
  s = leer(); s.pflanzen.push(R.pflanze(s, 'g', 0, 0), R.pflanze(s, 'b', .2, 0)); assert.equal(R.scheinen(s, mond([], [G.kreis(0, 0, .13)])).status[s.pflanzen[1].id], 'mit');
  s = leer(); s.pflanzen.push(R.pflanze(s, 'k', 0, 0, { braucht: 2 }), R.pflanze(s, 'b', .25, 0)); assert.equal(R.scheinen(s, mond([], [G.kreis(0, 0, .45)])).koenigin, false); s.pflanzen.push(R.pflanze(s, 'b', -.25, 0)); assert.equal(R.scheinen(s, mond([], [G.kreis(0, 0, .45)])).koenigin, true);
  s.nebel = [{ x: .25, y: 0, r: .2, w: 0 }]; assert.equal(R.scheinen(s, mond([], [G.kreis(0, 0, .45)])).status[s.pflanzen[1].id], 'dunkel');
});
test('Kein Kauf ist umsonst: Jede Stufe bringt in jedem Land etwas, auch auf kargem Boden', () => {
  for (const e of [null, ...Object.keys(R.EIGENHEITEN)]) for (const a of Object.keys(R.AUSBAU)) { if (a === 'wurzel' && e === 'eile') continue; const s = R.neuesSpiel(3, 0); s.nacht = 5; s.land.eig = e ? [e] : []; for (let n = 0; n < Math.min(12, R.AUSBAU[a].max); n++) assert.ok(R.ausbauWert(s, a, n + 1) > R.ausbauWert(s, a, n), `${e}, ${a}, Stufe ${n}`); }
});
test('Keime gehen unter allen Abbildern eines Schnitts auf', () => {
  const s = leer(); s.ausbau.boden = 3; s.pflanzen.push(R.pflanze(s, 'b', -.8, -.3), R.pflanze(s, 'b', -.8, .3)); const f = [G.falzVon([0, -1], [0, 1]), G.falzVon([-1, 0], [1, 0])]; s.tisch = { falze: f, schnitte: [{ poly: G.kreis(.4, .4, .16), tiefe: 2 }], tiefe: 2, frei: 0 }; const e = R.aufhaengen(s, 0); assert.ok(e.neu.length >= 4);
  const n = s.pflanzen.filter(p => e.neu.includes(p.id) && Math.hypot(Math.abs(p.x) - .4, Math.abs(p.y) - .4) < .2); assert.ok(n.some(p => p.x < 0) && n.some(p => p.x > 0));
});
test('Züge: Falze und Schnitte sind begrenzt, nach dem Schnitt wird nicht mehr gefaltet', () => {
  const s = R.neuesSpiel(3, 0); s.nacht = 5; const f = G.falzVon([-1, 0], [1, 0]); assert.ok(R.falten(s, f)); assert.ok(R.schneiden(s, G.kreis(.5, 0, .1))); assert.equal(R.falten(s, f), false); assert.ok(R.aufklappen(s)); assert.ok(R.schneiden(s, G.kreis(.5, .5, .1))); assert.equal(R.schneiden(s, G.kreis(0, 0, .1)), false); assert.deepEqual(s.tisch.schnitte.map(c => c.tiefe), [1, 0]);
});
test('Jedes Papier und jede Eigenheit verändert, was sie verspricht', () => {
  const s = leer(); const F = R.falzeFrei(s), C = R.schnitteFrei(s); s.papier = 'seide'; assert.deepEqual([R.falzeFrei(s), R.schnitteFrei(s)], [F + 1, C - 1]); s.papier = 'pack'; assert.deepEqual([R.falzeFrei(s), R.schnitteFrei(s)], [F - 1, C + 2]); s.papier = 'gold'; assert.equal(R.schnitteFrei(s), 1);
  s.letzte.falze = [G.falzVon([-1, 0], [1, 0]), G.falzVon([0, 1], [0, -1])]; s.papier = 'alt'; R.tischLeeren(s); assert.equal(s.tisch.falze.length, 2); assert.equal(R.falzeFrei(s), 3); s.papier = 'schreib'; s.land.eig = ['duenn']; assert.deepEqual([R.falzeFrei(s), R.schnitteFrei(s)], [F - 1, C + 2]); s.land.eig = ['eile']; assert.equal(R.maxStufe(s), 3);
});
test('Wünsche falten das große Blatt, nach der Großen Nacht geht es weiter', () => {
  const s = R.neuesSpiel(11, 0), r = R.zufall({ rng: 5 }); let n = 0; while (!s.wahl && n++ < 120) nachtSpielen(s, 'klug', r); assert.ok(s.wahl); assert.equal(s.falze, 6); assert.ok(R.weiterziehen(s, 0, s.wahl.eig[0])); assert.equal(s.land.nr, 2); assert.equal(s.tau, 0); assert.equal(s.falze, 6); assert.ok(s.land.wasser);
});
test('Vergleiche steigen Falz für Falz, stimmen mit der Dicke überein und reichen weit über das letzte Ziel hinaus', () => {
  const V = R.VERGLEICHE.map(v => v[0]); assert.deepEqual(V, [...new Set(V)].sort((a, b) => a - b)); assert.equal(new Set(R.VERGLEICHE.map(v => v[1])).size, V.length, 'keiner doppelt'); assert.ok(V.at(-1) >= 150); const LJ = 9.46e15, all = 9.3e10 * LJ;
  for (const [n, mal, art] of [[52, 3, 1.5e11], [53, 6, 1.5e11], [57, 3, 4.5e12], [70, 3, 4.24 * LJ], [72, 12, 4.24 * LJ], [80, 9, 1344 * LJ], [86, 8, 1e5 * LJ], [90, 5, 2.5e6 * LJ], [92, 20, 2.5e6 * LJ], [103, 1, all], [104, 2, all], [105, 4, all], [107, 18, all], [108, 30, all], [109, 70, all], [110, 100, all], [113, 1e3, all], [123, 1e6, all], [133, 1e9, all], [143, 1e12, all]]) { const q = R.dicke(n) / art / mal; assert.ok(q > .97 && q < 1.5, `Falz ${n}: ${R.vergleich(n)}, wirklich ${(q * mal).toPrecision(3)}`); }
  for (let n = 0; n < 170; n++) assert.ok(R.dickeText(n).length <= 23, R.dickeText(n));
});
test('42 Falze reichen bis zum Mond, 41 nicht', () => { assert.ok(R.dicke(42) > 384400e3 && R.dicke(41) < 384400e3); assert.equal(R.vergleich(42), 'der Mond'); });
test('Speichern und Laden: gleicher Stand, gleiche nächste Nacht', () => {
  const s = R.neuesSpiel(21, 1000), r = R.zufall({ rng: 1 }); for (let i = 0; i < 40; i++) nachtSpielen(s, 'mittel', r); R.falten(s, G.falzVon([-.5, 0], [.5, .1])); const sp = speicher(); assert.ok(D.speichern(sp, s)); const t = D.laden(sp).s; assert.equal(D.packen(t), D.packen(s)); assert.equal(t.tisch.falze.length, s.tisch.falze.length);
  const u = D.entpacken(D.packen(s)); nachtSpielen(t, 'mittel', R.zufall({ rng: 9 })); nachtSpielen(u, 'mittel', R.zufall({ rng: 9 })); assert.equal(D.packen(t), D.packen(u));
});
test('Kaputter Stand: der vorige springt ein', () => { const s = R.neuesSpiel(2, 0), sp = speicher(); s.tau = 5; D.speichern(sp, s); s.tau = 6; D.speichern(sp, s); sp.m.set('papiermond.stand', '{kaputt'); const l = D.laden(sp); assert.equal(l.s.tau, 5); assert.ok(l.ersatz); });
test('Alte Stände ohne neuere Felder laufen weiter', () => { const o = JSON.parse(D.packen(R.neuesSpiel(2, 0))); for (const k of ['opt', 'best', 'gesehen', 'angebot', 'nebel', 'tag', 'ende']) delete o[k]; delete o.ausbau.wurzel; o.nacht = 9; const s = D.entpacken(JSON.stringify(o)); assert.equal(s.ausbau.wurzel, 0); nachtSpielen(s, 'mittel', R.zufall({ rng: 1 })); assert.equal(s.nacht, 10); });
test('Geschlossenes Spiel: Anteil der letzten Nacht, gedeckelt, nie weniger', () => {
  const s = leer(); s.letzte.tau = 1000; s.tau = 50; s.zeit = 0; s.pflanzen.push(R.pflanze(s, 'b', 0, 0)); s.pflanzen[0].ruht = 1; assert.equal(R.nachgeholt(s, 60e3), null); assert.equal(R.nachgeholt(s, 2 * 36e5).tau, 400); assert.equal(s.pflanzen[0].ruht, 1); assert.equal(R.nachgeholt(s, 102 * 36e5).tau, 2000); assert.equal(s.pflanzen[0].ruht, 0); assert.equal(s.tau, 2450); assert.equal(R.nachgeholt(s, 0), null); assert.equal(s.tau, 2450);
});
test('Sicherungscode: hin und zurück, auch mit Umbrüchen; Fehler werden erkannt', async () => {
  const s = R.neuesSpiel(4, 0), r = R.zufall({ rng: 2 }); for (let i = 0; i < 25; i++) nachtSpielen(s, 'mittel', r); const c = await D.codeAus(s), t = await D.codeEin('Mein Stand:\n' + c.replace(/(.{60})/g, '$1\n')); assert.equal(D.packen(t), D.packen(s));
  await assert.rejects(D.codeEin(c.slice(0, -9))); await assert.rejects(D.codeEin('hallo')); await assert.rejects(D.codeEin(c.slice(0, 40) + (c[40] === 'A' ? 'B' : 'A') + c.slice(41)));
});
test('Volles Album: jedes Land bleibt vertreten, Lieblinge bleiben', () => {
  const s = R.neuesSpiel(5, 0), r = R.zufall({ rng: 4 }); s.album = Array.from({ length: 69 }, (_, i) => ({ ...mond([], []), nacht: i, land: 1 + Math.floor(i / 10), tau: i, lieb: i === 3 ? 1 : 0 })); s.nacht = 70; s.land.nr = 7; for (let i = 0; i < 30; i++) { s.wahl = null; nachtSpielen(s, 'wahllos', r); }
  assert.equal(s.album.length, R.ALBUM); assert.ok(s.album.some(m => m.nacht === 3)); for (let l = 1; l <= 7; l++) assert.ok(s.album.some(m => m.land === l), 'Land ' + l);
});
test('Mond des Tages: für alle gleich, eigenes Land bleibt unberührt, höchstens drei Versuche', () => {
  assert.deepEqual(R.tagesland('2027-01-05'), R.tagesland('2027-01-05')); assert.notDeepEqual(R.tagesland('2027-01-05').pflanzen, R.tagesland('2027-01-06').pflanzen); const s = R.neuesSpiel(8, 0), r = R.zufall({ rng: 3 }); for (let i = 0; i < 12; i++) nachtSpielen(s, 'mittel', r); const vor = JSON.stringify([s.pflanzen, s.ausbau, s.nacht, s.tisch]);
  for (let i = 0; i < 3; i++) { assert.ok(R.tagOeffnen(s, '2027-01-05')); const z = besterZug(s, r, { kandidaten: 12 }); for (const f of z.plan.falze) R.falten(s, f); for (const p of z.plan.schnitte) R.schneiden(s, p); assert.ok(R.aufhaengen(s, 0).tag); } assert.equal(R.tagOeffnen(s, '2027-01-05'), false); assert.equal(JSON.stringify([s.pflanzen, s.ausbau, s.nacht, s.tisch]), vor); assert.ok(s.tag.best > 0);
});
test('Können zählt: der kluge Bot kommt mindestens doppelt so weit wie wahlloses Spielen', () => {
  const lauf = a => { const s = R.neuesSpiel(31, 0), r = R.zufall({ rng: 6 }); while (s.nacht < 90) nachtSpielen(s, a, r); return s.falze; }; const k = lauf('klug'), w = lauf('wahllos'); assert.ok(k >= 2 * w, `${k} gegen ${w}`);
});
test('Ausbau: „danach“ auf der Karte ist genau das, was der Kauf bewirkt', () => {
  const gemessen = { falz: s => R.falzeFrei(s), schnitt: s => R.schnitteFrei(s), land: s => R.platz(s), wurzel: s => R.maxStufe(s), licht: s => 1.3 ** s.ausbau.licht };
  let geprueft = 0; for (const saat of [3, 8]) { const s = R.neuesSpiel(saat, 0), r = R.zufall({ rng: saat }); for (let i = 0; i < 45; i++) {
    nachtSpielen(s, 'mittel', r); if (i % 4 || s.wahl) continue;
    for (const a of Object.keys(R.AUSBAU)) { const t = D.entpacken(D.packen(s)); if (t.ausbau[a] >= R.AUSBAU[a].max) continue; t.papier = 'schreib'; t.tau = 1e30; const vorher = R.ausbauWert(t, a), dann = R.ausbauWert(t, a, t.ausbau[a] + 1); if (gemessen[a]) nah(gemessen[a](t), vorher); assert.ok(R.kaufen(t, a)); if (gemessen[a]) nah(gemessen[a](t), dann); nah(R.ausbauWert(t, a), dann); geprueft++; } } }
  assert.ok(geprueft > 80);
  // Mondlicht und Boden an einer echten Nacht nachgemessen
  const nacht = (a, n) => { const s = leer(); s.ausbau[a] = n; s.ausbau.land = R.AUSBAU.land.max; s.falze = 40; s.pflanzen.push(R.pflanze(s, 'b', .4, .1)); s.pflanzen[0].lv = 5; R.schneiden(s, G.kreis(-.2, 0, .55, 30)); R.schneiden(s, G.kreis(.4, .1, .1, 20)); const e = R.scheinen(s, { ...s.tisch, papier: 'schreib' }), n2 = R.aufhaengen(s, 0).neu.length; return { tau: e.tau, neu: n2 }; };
  for (const n of [0, 3]) { const a = nacht('licht', n), b = nacht('licht', n + 1); assert.ok(Math.abs(b.tau / a.tau - R.ausbauWert(leer(), 'licht', n + 1) / R.ausbauWert(leer(), 'licht', n)) < .08, `${a.tau} -> ${b.tau}`); assert.equal(nacht('boden', n).neu, R.ausbauWert(leer(), 'boden', n)); }
});
test('Spielstände der ersten Fassung laden unverändert', async () => {
  for (const alt of JSON.parse(await readFile(new URL('./alte-staende.json', import.meta.url), 'utf8'))) { const s = D.entpacken(JSON.stringify(alt)), neu = JSON.parse(D.packen(s)); for (const k in alt) assert.deepEqual(k === 'opt' ? { ...neu.opt, ...alt.opt } : neu[k], k === 'opt' ? { ...alt.opt, hinten: 1 } : alt[k], k); const z = D.laden({ getItem: k => k === 'papiermond.stand' ? JSON.stringify(alt) : null, setItem() {} }); assert.equal(z.s.tau, alt.tau); nachtSpielen(s, 'mittel', R.zufall({ rng: 1 })); assert.equal(s.nacht, alt.nacht + 1); }
});
test('Acht Länder mit eigenem Gesicht, danach sieht keines aus wie ein früheres', () => {
  const g = Array.from({ length: 64 }, (_, i) => gesichtVon(i + 1)); for (const k of ['farbe', 'grat', 'busch', 'bluete', 'ton']) assert.equal(new Set(g.slice(0, 8).map(x => x[k])).size, 8, k);
  assert.equal(new Set(g.map(x => JSON.stringify(x))).size, 64); for (let i = 1; i < 64; i++) assert.notEqual(g[i].farbe, g[i - 1].farbe, `Land ${i + 1} hat die Farben von Land ${i}`);
  assert.ok(g.every(x => FARBEN[x.farbe] && GESICHT[x.grat] && GESICHT[x.busch] && TONARTEN[x.ton])); assert.equal(FARBEN.length, 8);
});
test('Lagen wissen, welche Seite oben liegt', () => {
  const f = [{ nx: 1, ny: 0, d: .2 }, { nx: 0, ny: 1, d: 0 }]; assert.deepEqual(G.lagenMitSeite([]).map(l => l.h), [false]); assert.deepEqual(G.lagenMitSeite(f, 1).map(l => l.h), [false, true]); assert.deepEqual(G.lagenMitSeite(f).map(l => l.h), [false, true, false, true]);
});
test('sw.js passt zu den ausgelieferten Dateien', async () => { assert.equal(await readFile(new URL('../sw.js', import.meta.url), 'utf8'), await bauen(), 'npm run fassung vergessen'); });

test('Ruhige Nächte zählen, seit der Wunsch auf der Liste steht. Ein voller Zähler aus einem alten Stand wird eingelöst', () => {
  const s = leer(), e = { tau: 0, schnitte: [], status: {}, kette: 4, blueten: 4, raster: { wem: [], N: 0 } }; s.wunsch = [{ art: 'kette', ziel: 4, ist: 0, ok: 0 }, { art: 'kette', ziel: 90, ist: 0, ok: 0 }, { art: 'nacht', ziel: 9e9, ist: 0, ok: 0 }, { art: 'ruhig', ziel: 3, ist: 0, ok: 0 }, { art: 'land', ziel: 9e9, ist: 0, ok: 0 }];
  s.land.ruhig = 5; assert.deepEqual(R.wuenschePruefen(s, e).map(w => w.art), ['kette']); const w = s.wunsch[3]; assert.equal(R.offeneWuensche(s)[2], w); assert.equal(w.ist, 0);
  s.land.ruhig = 7; R.offeneWuensche(s); assert.equal(w.ist, 2); s.land.ruhig = 0; R.offeneWuensche(s); assert.equal(w.ist, 0); s.land.ruhig = 3; assert.deepEqual(R.wuenschePruefen(s, e), [w]);
  const a = leer(); a.wunsch = [{ art: 'ruhig', ziel: 5, ist: 5, ok: 0 }]; a.land.ruhig = 0; assert.equal(R.wuenschePruefen(a, e).length, 1);
});
test('Jeder Wunsch hat eine kurze Fassung, jeder Ort einen eigenen Namen', async () => {
  assert.deepEqual(Object.keys(R.WUNSCHKURZ).sort(), Object.keys(R.WUNSCHTEXT).sort()); const { ortsname } = await import('../js/gesicht.js'), l = Array.from({ length: 24 }, (_, i) => ortsname(i + 1)); assert.equal(new Set(l).size, 24, l.join(' ')); assert.ok(l.every(n => /^[A-ZÄÖÜ][a-zäöüß]+$/.test(n)));
});
test('Der Faden hält den Mond dort, wo Papier ist', () => {
  assert.deepEqual(G.haken(G.mondRaster({ falze: [], schnitte: [] })), [[0, -.99]]);
  const r = G.mondRaster({ falze: [], schnitte: [{ poly: [[-.4, -1.1], [.4, -1.1], [.4, -.3], [-.4, -.3]], tiefe: 0 }] }), h = G.haken(r); assert.equal(h.length, 2); assert.ok(h[0][0] < -.38 && h[1][0] > .38 && h.every(([x, y]) => y < -.85 && y > -1), JSON.stringify(h));
});

// ---------- Die Nacht im Hintergrund ----------
const wuerfel = n => () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 2 ** 32; };
// Ein AudioContext aus Papier: merkt sich nur, was wann gespielt würde
function papierton() {
  const param = v => ({ value: v, setValueAtTime(x) { this.value = x; }, setTargetAtTime(x) { this.value = x; }, linearRampToValueAtTime(x) { this.value = x; }, cancelScheduledValues() {} }), knoten = () => ({ gain: param(1), frequency: param(0), Q: param(0), pan: param(0), playbackRate: param(1), connect() {} }), ac = { currentTime: 0, laeufe: [], createGain: knoten, createBiquadFilter: knoten, createStereoPanner: knoten };
  ac.createBufferSource = () => { const q = knoten(); q.start = (t, ab, l) => ac.laeufe.push(Object.assign(q, { t, ab, l, ende: q.loop ? Infinity : t + l })); q.stop = t => { q.ende = t; }; return q; }; return ac;
}
const sofort = m => ({ then(j) { j({ name: m.slice(6) }); return { catch() {} }; } });
function nachtProbe({ land = 1, fest = null, min = 60, saat = 1, lade = sofort, je = () => {} }) {
  const ac = papierton(), r = N.nachtklang({ ac, ziel: {}, hall: {}, lade, w: wuerfel(saat) }), rufe = [], boeden = []; r.protokoll = rufe; r.ort(land, fest); let n = 0;
  for (let t = 0; t < min * 60; t += .4) { ac.currentTime = t; for (const q of ac.laeufe) if (q.ende < t && !q.aus) { q.aus = 1; q.onended?.(); } const s = t % 110; r.phase(s < 72 ? 'tisch' : s < 86 ? 'nacht' : 'morgen'); if (n++ % 30 === 0) r.beruehrt(); r.takt(); const { boden, still } = r.stand; if (boden && boeden.at(-1)?.boden !== boden) boeden.push({ boden, t, still: 0 }); if (still) boeden.at(-1).still += .4; je(t, r, ac); }
  return { ac, r, rufe, boeden };
}
test('Nachtklang: jede Aufnahme liegt im Ordner und steht mit Quelle und Lizenz im Verzeichnis', async () => {
  const da = (await readdir(new URL('../klang/nacht/', import.meta.url))).map(f => f.replace('.mp3', '')).sort(), quellen = await readFile(new URL('../klang/QUELLEN.md', import.meta.url), 'utf8'), soll = [...Object.keys(N.BODEN), ...Object.keys(N.RUFE)].sort(); assert.deepEqual(da, soll); for (const n of soll) assert.match(quellen, new RegExp('`nacht/' + n + '\\.mp3`.*(Public Domain|CC0)'), n);
  const genutzt = new Set(); for (let l = 1; l <= 24; l++) for (const f of [null, 'regen', 'sturm', 'nord', 'voll', 'kranich', 'stern']) { const o = N.ortFuer(l, f); for (const k of [...Object.keys(o.boden), ...o.dazu, ...o.morgen]) { assert.ok(N.BODEN[k], k); genutzt.add(k); } for (const k of Object.keys(o.rufe)) { assert.ok(N.RUFE[k], k); genutzt.add(k); } } assert.deepEqual([...genutzt].sort(), soll);
  assert.equal(new Set(Array.from({ length: 24 }, (_, i) => { const o = N.ortFuer(i + 1); return JSON.stringify([o.boden, o.dazu, o.rufe]); })).size, 24);
});
test('Nachtklang: eine Stunde an jedem Ort, nichts wiederholt sich gleich, nichts wird lauter als früher', () => {
  for (let land = 1; land <= 8; land++) {
    let viele = 0, speicher = 0; const { rufe, boeden } = nachtProbe({ land, saat: land * 77, je(t, r) { viele = Math.max(viele, r.stimmen.size); speicher = Math.max(speicher, Object.keys(r.puffer).filter(k => N.BODEN[k]).length); assert.ok(r.stand.soll <= .3 * 1.15 + 1e-9); } });
    assert.ok(boeden.length > 35 && boeden.length < 95, `Land ${land}: ${boeden.length} Abschnitte`); for (let i = 1; i < boeden.length; i++) assert.notEqual(boeden[i].boden, boeden[i - 1].boden); assert.ok(new Set(boeden.map(b => b.boden)).size >= 3);
    const still = boeden.reduce((s, b) => s + b.still, 0) / 3600; assert.ok(still > .05 && still < .3, `Land ${land}: still ${still}`); assert.ok(viele <= 6 && speicher <= 6, `${viele} Stimmen, ${speicher} im Speicher`);
    assert.ok(rufe.length > 60 && rufe.length < 330, `Land ${land}: ${rufe.length} Rufe`); const letzte = {}; for (const q of rufe) { assert.notEqual(q.nr, letzte[q.art], q.art); letzte[q.art] = q.nr; } const arten = rufe.map(q => q.art).filter((a, i, l) => a !== l[i - 1]); assert.ok(new Set(arten).size >= 2 && arten.length > 25, `Land ${land}: ${arten.length}`);
  }
});
test('Nachtklang: bei Regen und Sturm ruft kein Tier, in der Kranichnacht kommen Kraniche', () => {
  assert.equal(nachtProbe({ fest: 'regen', min: 20 }).rufe.length, 0); assert.deepEqual([...new Set(nachtProbe({ land: 3, fest: 'sturm', min: 20 }).rufe.map(q => q.art))], ['boe']);
  const k = nachtProbe({ land: 2, fest: 'kranich', min: 6 }).rufe; assert.ok(k.length >= 3 && k.every(q => q.art === 'kraniche') && k[0].t < 8, JSON.stringify(k));
});
test('Nachtklang: ohne Netz bleibt es still, fehlt nur eine Aufnahme, spielen die anderen, und Aus heißt aus', () => {
  const kaputt = { then(j, f) { f(Error('kein Netz')); return { catch() {} }; } }, p = nachtProbe({ min: 5, lade: () => kaputt }); assert.equal(p.ac.laeufe.length, 0);
  const q = nachtProbe({ min: 12, lade: m => m === 'nacht/wiese' ? kaputt : sofort(m) }); assert.ok(q.boeden.length > 5 && q.boeden.every(b => b.boden !== 'wiese'));
  q.r.grund(0); const n = q.ac.laeufe.length, t = q.ac.currentTime; for (let i = 0; i < 300; i++) { q.ac.currentTime += .4; q.r.takt(); } assert.equal(q.ac.laeufe.length, n); assert.ok(q.ac.laeufe.every(l => l.ende <= Math.max(t + 1, l.loop ? 0 : l.t + l.l))); q.r.grund(1); q.r.takt(); q.r.takt(); assert.equal(q.ac.laeufe.slice(n).filter(l => l.loop).length, 1);
});
test('Der Mond von gestern spielt erst sein Lied und wird dann seltener, leiser und anders', () => {
  const noten = Array.from({ length: 12 }, (_, i) => ({ w: i / 12, m: 60 + i, x: 0, y: 0, v: 1 })), w = wuerfel(5), l = Array.from({ length: 40 }, (_, k) => plattenrunde(noten, k, () => noten.slice(0, 5), w)); assert.equal(l[0].noten, noten); assert.equal(new Set(l.slice(1).map(r => r.wie)).size, 4);
  for (const [k, r] of l.entries()) { assert.ok(r.noten.length && r.noten.every((n, i, a) => n.w >= 0 && n.w <= 1 && (!i || n.w >= a[i - 1].w)), 'Reihenfolge ' + k); if (k) assert.ok(r.pause >= 20 && r.v < l[0].v && r.dauer > 22); }
});

// ---------- Besondere Nächte und Mitgebrachtes ----------
const festnacht = (art, mehr = {}) => { const s = leer(); s.fest = { art, nacht: s.nacht, da: [art], ...mehr }; return s; };
test('Sternschnuppen: jeder Stern im Schnitt verdoppelt dessen Tau, allein bringt er nichts', () => {
  const s = festnacht('stern'), k = [G.kreis(.3, 0, .2)]; s.ausbau.licht = 20; s.pflanzen = [{ id: 1, art: 'b', x: .3, y: 0, lv: 0, ruht: 0 }]; const ohne = R.scheinen(s, mond([], k, 'schreib')).tau;
  s.pflanzen.push({ id: 2, art: 'x', x: .34, y: .05, lv: 0, ruht: 0 }); const e = R.scheinen(s, mond([], k, 'schreib')); nah(e.tau / ohne, 2, .01); assert.equal(e.schnitte[0].sterne.length, 1); assert.equal(e.blueten, 1);
  s.pflanzen.push({ id: 3, art: 'x', x: .26, y: -.05, lv: 0, ruht: 0 }); nah(R.scheinen(s, mond([], k, 'schreib')).tau / ohne, 4, .01); s.pflanzen.shift(); assert.equal(R.scheinen(s, mond([], k, 'schreib')).tau, 0);
});
test('Vollmond: große Löcher machen den Mond nicht dunkler als ×1, kleine bleiben heller', () => {
  const s = festnacht('voll'), t = leer(); for (const q of [s, t]) q.pflanzen = [{ id: 1, art: 'b', x: .3, y: 0, lv: 0, ruht: 0 }]; const gross = [G.kreis(0, 0, .8)], klein = [G.kreis(.3, 0, .1)];
  assert.ok(R.scheinen(t, mond([], gross)).hell < .3); nah(R.scheinen(s, mond([], gross)).hell, 1); assert.ok(R.scheinen(s, mond([], klein)).hell > 1); nah(R.scheinen(s, mond([], klein)).hell, R.scheinen(t, mond([], klein)).hell);
});
test('Regen weckt alles, Nordlicht lässt zwei Stufen wachsen, Sturm schenkt einen Falz, Kraniche lassen Blüten da', () => {
  // Echte Nächte, bis jede besondere Nacht einmal da war
  const weg = {}; for (let saat = 1; saat < 40 && Object.keys(weg).length < 6; saat++) { const s = R.neuesSpiel(saat, 0), r = R.zufall({ rng: saat }); s.land.nr = 7; for (let i = 0; i < 60 && Object.keys(weg).length < 6; i++) {
    const f = R.festHeute(s); if (f && !weg[f]) { weg[f] = 1; const g = s.pflanzen.filter(p => p.art === 'x' || p.art === 'v');
      if (f === 'stern' || f === 'kranich') assert.equal(g.length, 3, f); else assert.equal(g.length, 0, f);
      if (f === 'regen') assert.ok(s.pflanzen.every(p => !p.ruht));
      if (f === 'sturm') { assert.ok(s.fest.falz); s.papier = 'schreib'; R.tischLeeren(s); assert.equal(s.tisch.falze.length, 1); assert.equal(R.falzeFrei(s), 3 + s.ausbau.falz); let n = 0; for (const [a, b] of [[-.5, .5], [-.3, .4], [-.2, .3], [-.4, .1], [-.1, .5], [-.6, .2], [-.2, .6], [-.3, .1]]) if (R.falten(s, G.falzVon([a, .1], [b, -.1]))) n++; assert.equal(n, 2 + s.ausbau.falz, 'alle eigenen Falze sind noch da'); R.tischLeeren(s); }
      if (f === 'nord') { const b = s.pflanzen.find(p => p.art === 'b' && !p.ruht); if (b) { s.pflanzen = [b]; s.ausbau.wurzel = 4; s.papier = 'schreib'; R.tischLeeren(s); const lv = b.lv; assert.ok(R.schneiden(s, G.kreis(b.x, b.y, .12))); R.aufhaengen(s); assert.equal(s.pflanzen.find(p => p.id === b.id)?.lv ?? lv + 2, lv + 2); } } }
    if (s.wahl) R.weiterziehen(s, 0, s.wahl.eig[0]); else nachtSpielen(s, 'mittel', r);
    if (!['stern', 'kranich'].includes(R.festHeute(s))) assert.ok(!s.pflanzen.some(p => p.art === 'x' || p.art === 'v'), 'Gäste gehen nach ihrer Nacht');
  } } assert.deepEqual(Object.keys(weg).sort(), Object.keys(R.FESTE).sort());
  const s = festnacht('kranich'); s.pflanzen = [[0, .5], [.5, 0], [-.5, 0]].map(([x, y], i) => ({ id: i + 1, art: 'v', x, y, lv: 0, ruht: 0 })); s.papier = 'schreib'; R.tischLeeren(s); R.schneiden(s, G.kreis(0, .5, .12)); const e = R.aufhaengen(s);
  assert.equal(e.gaben, 2); assert.equal(e.status[1], 'geweckt'); assert.equal(e.geweckt, 0, 'ein Kranich zerreißt keine Kette'); assert.ok(!s.pflanzen.some(p => p.art === 'v')); assert.equal(s.pflanzen.filter(p => p.art === 'b' && p.lv > 0).length, 2);
});
test('Besondere Nächte: im ersten Land keine, danach kündigt sich jede an, und jede neue kommt zuerst', () => {
  const s = R.neuesSpiel(4, 0), r = R.zufall({ rng: 4 }); let vorher = 0; const erste = {}, abstand = []; let letzte = 0;
  for (let i = 0; i < 150; i++) { if (s.wahl) { R.weiterziehen(s, 0, s.wahl.eig[0]); letzte = 0; } const f = R.festHeute(s); if (s.land.nr === 1) assert.equal(f, null);
    if (f) { assert.equal(vorher, 1, 'gestern stand sie als „Morgen“ da'); assert.ok(R.FESTE[f].ab <= s.land.nr); erste[f] ??= s.land.nr; if (letzte) abstand.push(s.nacht - letzte); letzte = s.nacht; } vorher = R.festBald(s); nachtSpielen(s, 'klug', r); }
  for (const f in erste) assert.equal(erste[f], R.FESTE[f].ab, `${f} kommt gleich im ersten Land, das sie kennt`); assert.ok(Object.keys(erste).length >= 5); assert.ok(Math.min(...abstand) >= 3 && Math.max(...abstand) <= 8, abstand.join(' '));
});
test('Der Mond des Tages kennt keine besonderen Nächte', () => { const s = festnacht('voll'); assert.equal(R.festHeute(s), 'voll'); R.tagOeffnen(s, '2027-01-01'); assert.ok(s.tag.offen); assert.equal(R.festHeute(s), null); assert.equal(R.festBald(s), 0); });
test('Mitgebrachtes Werkzeug: gilt in jedem weiteren Land, verteuert nichts, ältere Stände bekommen es nach', () => {
  const s = R.neuesSpiel(6, 0); s.ausbau.falz = 3; s.wahl = { eig: ['klar', 'dicht', 'karg'], gabe: ['schnitt', 'falz', 'boden'] }; s.album = [{ falze: [], schnitte: [], land: 1, nacht: 1, tau: 1 }]; const preis = R.kosten({ ...s, ausbau: { ...s.ausbau, falz: 0 } }, 'falz');
  assert.ok(R.weiterziehen(s, 0, 'dicht')); assert.deepEqual(s.erbe, { falz: 1 }); assert.equal(s.ausbau.falz, 1); assert.equal(s.ausbau.schnitt, 0); assert.equal(R.kosten(s, 'falz'), preis * 3, 'die erste Stufe kostet so viel wie immer');
  s.wahl = { eig: ['klar', 'dicht', 'karg'], gabe: ['schnitt', 'falz', 'boden'] }; assert.ok(R.weiterziehen(s, 0, 'klar')); assert.deepEqual(s.erbe, { falz: 1, schnitt: 1 }); assert.equal(s.ausbau.falz, 1); assert.equal(s.ausbau.schnitt, 1);
  const alt = JSON.parse(D.packen(s)); delete alt.erbe; delete alt.fest; alt.land.nr = 5; alt.wahl = { eig: ['klar', 'dicht', 'karg'] }; const t = D.entpacken(JSON.stringify(alt)); assert.deepEqual(t.erbe, {}); assert.equal(t.wahl.gabe.length, 3); assert.ok(R.weiterziehen(t, 0, 'klar')); assert.equal(Object.values(t.erbe).reduce((a, b) => a + b, 0), 5); assert.ok(t.ausbau[Object.keys(t.erbe)[0]] >= 1);
});
test('Ein Wunsch über eins steht in der Einzahl da', () => { for (const T of [R.WUNSCHTEXT, R.WUNSCHKURZ]) for (const a in T) assert.ok(!/^1 |\b1 Nächte/.test(T[a](1)) || ['einer', 'nacht', 'garten', 'spitze'].includes(a), T[a](1)); });
test('Ein Wunsch, der kleiner wird, geht sofort auf, wenn die eigene Bestleistung jetzt reicht', () => {
  const s = leer(); s.land.nr = 3; s.wunsch = [{ art: 'pilze', ziel: 4, ist: 3, ok: 0 }, { art: 'schwarm', ziel: 6, ist: 0, ok: 0 }, { art: 'kette', ziel: 9, ist: 2, ok: 0 }, { art: 'land', ziel: 9e9, ist: 0, ok: 0 }]; s.papier = 'schreib'; const vor = s.falze; let n = 0, e;
  do { R.tischLeeren(s); R.schneiden(s, G.kreis(0, .9, .05)); e = R.aufhaengen(s); } while (!e.erfuellt.length && ++n < 12); assert.equal(e.erfuellt[0].art, 'pilze'); assert.ok(e.erfuellt[0].sanft); assert.equal(s.falze, vor + 1); assert.ok(n >= 3 && n <= 6, `nach ${n} Nächten`);
  assert.ok(R.offeneWuensche(s).every(w => w.ist < w.ziel)); const r = R.zufall({ rng: 3 }), t = R.neuesSpiel(21, 0); for (let i = 0; i < 90; i++) { nachtSpielen(t, 'mittel', r); if (!t.wahl) assert.ok(R.offeneWuensche(t).every(w => w.ist < w.ziel || w.art === 'garten' || w.art === 'ruhig'), `Nacht ${t.nacht}: erreicht, aber nicht erfüllt`); }
});
test('Der Mond des Tages zahlt nach dem Land, in dem man steht: in einem neuen reicht er für einen Ausbau, nicht für alle', () => {
  const frisch = R.neuesSpiel(3); frisch.nacht = 30; frisch.land.nr = 4; frisch.best.tau = 9e6; frisch.album = [{ land: 3, tau: 9e6, falze: [], schnitte: [], nacht: 20, kette: 3 }];
  const lohn = g => { assert.ok(R.tagOeffnen(g, '2027-01-05')); const z = besterZug(g, R.zufall({ rng: 4 }), { kandidaten: 20 }); for (const f of z.plan.falze) R.falten(g, f); for (const q of z.plan.schnitte) R.schneiden(g, q); return R.aufhaengen(g, 0).gab; };
  const preise = Object.keys(R.AUSBAU).map(a => R.kosten(frisch, a)), gab = lohn(frisch); assert.ok(gab > 0 && gab <= Math.min(...preise) * 1.5 + 1, `${gab} bei Preisen ${preise}`);
  const alt = R.neuesSpiel(3); alt.nacht = 30; alt.album = [{ land: 1, tau: 1000, falze: [], schnitte: [], nacht: 20, kette: 3 }]; const g = lohn(alt); assert.ok(g > 100 && g <= 1500, String(g));
});
