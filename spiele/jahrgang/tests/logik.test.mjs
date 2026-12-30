import test from 'node:test'; import assert from 'node:assert/strict';
import { STUFEN, ROHDINGE, rohStufe, MERKMALE, EBENEN } from '../quelle/daten.js';
import * as G from '../quelle/geo.js'; import * as R from '../quelle/regeln.js'; import * as S from '../quelle/stand.js';
import { WUENSCHE, passt, gesucht, alterText } from '../quelle/wuensche.js';

const start = () => G.setzeWelt({ art: 'raum', e: 0, u: 0, v: 3, w: 0, r: 4 });
// Läuft wie ein Spieler: zur Tür, dann die Treppe bis Ebene ziel, wahlweise in den Raum hinein. jeSchritt(dt) nach jedem Schritt.
export function laufe(ort, ziel, raum, jeSchritt, tempo = 3.2, sperre = 8) {
  const dt = 1 / 30; let n = 0; const geh = (dx, dz) => { const l = Math.hypot(dx, dz) || 1; G.bewege(ort, dx / l * tempo * dt, dz / l * tempo * dt, sperre); jeSchritt?.(dt); };
  while (ort.art === 'raum' && n++ < 2000) { const v = G.ausRaum(ort.e, ort.v > 1.05 ? 0 : 0, Math.abs(ort.u) > 0.4 && ort.v > 1 ? 1.3 : -1); geh(v.x - ort.x, v.z - ort.z); }
  while (n++ < 20000) { const w = ort.art === 'grund' ? G.WINKEL[8] - 0.4 : ort.w; const diff = G.WINKEL[ziel] - w; if (Math.abs(diff) < 0.06 || (ort.art === 'grund' && ziel === 8)) break; const vor = Math.sign(diff); const p = G.punkt(w + vor * 0.12, 3.3); geh(p.x - ort.x, p.z - ort.z); if (ort.art === 'raum') { const q = G.ausRaum(ort.e, 0, -1.4); geh(q.x - ort.x, q.z - ort.z); } }
  if (raum) while (n++ < 24000 && !(ort.art === 'raum' && ort.v > 2)) { const p = G.ausRaum(ziel, 0, 3); geh(p.x - ort.x, p.z - ort.z); }
  return ort;
}
test('Daten: jede Verwandlung führt irgendwohin, jedes Merkmal hat einen Namen', () => {
  for (const [k, s] of Object.entries(STUFEN)) { for (const z of [...Object.values(s.w || {}), ...Object.values(s.neben || {})]) assert.ok(STUFEN[z], k + '→' + z); for (const m of s.m) assert.ok(MERKMALE[m], m); if (s.w) assert.ok(s.d > 0, k); }
});
test('Schacht: man kommt zu Fuß bis zum Grund, in jeden Raum und wieder hinauf', () => {
  const o = start(); for (let e = 1; e < 8; e++) { laufe(o, e, true); assert.equal(o.art, 'raum'); assert.equal(o.e, e); assert.equal(o.y, G.HOEHE[e]); }
  laufe(o, 8, false); assert.equal(o.art, 'grund'); assert.equal(o.y, -44); laufe(o, 0, true); assert.equal(o.e, 0); assert.equal(o.y, 0);
});
test('Schacht: das Gitter hält, bis der Schlüssel da ist', () => { const o = start(); laufe(o, 4, false, null, 3.2, 2); assert.ok(o.w <= G.WINKEL[2] + G.PODEST + 1e-6); });
test('Schacht: aus Räumen und Treppe fällt man nie heraus (Zufallsläufe)', () => {
  let a = 7; const r = () => (a = (a * 16807) % 2147483647) / 2147483647; const o = start(); let bl = 0;
  for (let i = 0; i < 60000; i++) { if (i % 40 === 0) bl = r() * 6.283; G.bewege(o, Math.cos(bl) * 0.12, Math.sin(bl) * 0.12); const q = Math.hypot(o.x, o.z); assert.ok(Number.isFinite(o.x + o.y + o.z)); if (o.art === 'schacht') assert.ok(q >= G.INNEN - 0.01 && q <= G.AUSSEN + 0.01); if (o.art === 'raum') { const m = G.RAUM[o.e]; assert.ok(Math.abs(o.u) < m.b / 2 && o.v < m.l && o.v > -0.6); } if (o.art === 'grund') assert.ok(q >= 2.59 && q <= 9.41); }
});
test('Zeit: oben steht sie, nach unten wird sie nur schneller', () => { assert.equal(G.rateBei(0), 0); let v = 0; for (let t = 0.5; t <= 44; t += 0.25) { const x = G.rateBei(t); assert.ok(x > v); v = x; } EBENEN.forEach((e, i) => i && assert.ok(Math.abs(G.rateBei(-G.HOEHE[i]) / e.rate - 1) < 1e-6)); });
test('Reifen: in einem Zug oder in vielen kleinen Schritten kommt dasselbe heraus', () => { for (const r of ROHDINGE) { const a = R.neuesDing(r), b = R.neuesDing(r); R.reife(a, 37); for (let i = 0; i < 1000; i++) R.reife(b, 0.037); assert.equal(a.s, b.s, r); assert.ok(Math.abs(a.a - b.a) < 1e-6); } });
test('Reifen: Klima und Nachbarn entscheiden', () => {
  const k = R.neuesDing('milch'); R.reife(k, 1.0); assert.equal(k.s, 'frischkaese'); const b = structuredClone(k); R.reife(k, 1, 'schimmel'); R.reife(b, 1, 'treppe'); assert.equal(k.s, 'blaukaese'); assert.equal(b.s, 'hartkaese');
  const c = R.neuesDing('kohl'); R.reife(c, 0.2, 'treppe', ['salz']); assert.equal(c.s, 'sauerkraut');
});
test('Honigglas: was darin steckt, altert nicht, bis das Glas aufgibt', () => {
  const s = R.neuerStand(1); s.glas = 'honig'; s.tablett[2] = R.neuesDing('eichel'); const o = { art: 'schacht', y: -20, w: G.WINKEL[4], r: 3 }; for (let i = 0; i < 300; i++) R.schritt(s, o, 0.1); assert.equal(s.tablett[2].s, 'eichel');
  o.y = -30; for (let i = 0; i < 40; i++) R.schritt(s, o, 0.1); assert.notEqual(s.tablett[2].s, 'eichel');
});
test('Wünsche: der ganze Faden ist mit echten Wegen spielbar', () => {
  const s = R.neuerStand(5); const ort = start(); const lauf = (z, raum, warte) => { laufe(ort, z, raum, dt => R.schritt(s, ort, dt), 3.2, s.offen); if (warte) for (let i = 0; i < 3000 && !warte(); i++) R.schritt(s, ort, 1 / 30); };
  const hoch = () => { lauf(0, true); assert.ok(s.kerze > 0, 'Kerze reicht'); };
  const liefer = id => { const i = s.tablett.findIndex(d => passt(R.wunschVon(s, id), d)); assert.ok(i >= 0, id + ' passt nicht: ' + s.tablett.map(d => d && d.s + '@' + d.a.toFixed(2))); assert.ok(R.schickeHoch(s, i, id)); s.tablett = [null, null, null]; s.kerze = 1; };
  const ist = (i, x) => () => s.tablett[i] && [].concat(x).includes(s.tablett[i].s); const roh = (...r) => r.forEach(x => assert.ok(R.nimmRoh(s, x) !== null, x));
  let min = 1; const mk = R.schritt; void mk;
  roh('milch'); lauf(1, false, ist(0, 'frischkaese')); hoch(); liefer('kaese');
  roh('saft'); lauf(2, false, ist(0, 'jungwein')); hoch(); liefer('wein');
  roh('kartoffel'); lauf(1, false, ist(0, 'keimkartoffel')); hoch(); liefer('haarig');
  roh('milch'); lauf(2, true, ist(0, 'blaukaese')); hoch(); liefer('blau');
  roh('ei'); lauf(2, false, ist(0, 'faulei')); hoch(); liefer('stinker');
  roh('saft'); lauf(3, true, ist(0, 'grosswein')); hoch(); liefer('jahrgang');
  roh('rhabarber_roh'); lauf(1, true, ist(0, 'rhabarber')); hoch(); liefer('kuchen');
  roh('kohl', 'salz'); lauf(1, false, ist(0, 'sauerkraut')); hoch(); liefer('kraut');
  roh('geige'); lauf(3, true, ist(0, 'meistergeige')); hoch(); liefer('geige');
  roh('hut'); lauf(5, true, ist(0, 'steinhut')); hoch(); liefer('stein');
  roh('eichel'); R.tausche(s, 0, 2); lauf(4, true); R.tausche(s, 0, 2); for (let i = 0; i < 400 && !ist(0, 'eiche')(); i++) R.schritt(s, ort, 1 / 30); hoch(); liefer('baum');
  roh('hut'); lauf(4, true, ist(0, 'pilzhut')); hoch(); liefer('licht');
  roh('honig'); lauf(5, false, () => s.tablett[0].a > 4400); hoch(); liefer('suess');
  roh('brief'); lauf(3, false, ist(0, 'altbrief')); hoch(); liefer('brief');
  roh('harz'); lauf(7, false, () => s.tablett[0].a > 4.4e5); hoch(); liefer('knopf');
  assert.equal(s.offen, 8); void min;
  roh('farn'); lauf(7, true, ist(0, 'kohle')); lauf(8, false, ist(0, 'diamant')); hoch(); liefer('ring');
  // Falter im Bernstein: Raupe wird im Vorratskeller zum Falter, dann ins Glas, Harz daneben
  roh('harz', 'raupe'); lauf(1, false, ist(1, 'falter')); R.tausche(s, 1, 2); lauf(6, false, ist(0, 'falterkopal')); lauf(7, false, () => s.tablett[0].a > 4.4e5); hoch(); liefer('falter');
  assert.equal(s.erledigt.length, WUENSCHE.filter(w => w.von !== 'unten').length);
});
test('Dunkelheit nimmt nichts weg: Dinge kommen gealtert oben an', () => { const s = R.neuerStand(2); s.tablett[0] = R.neuesDing('milch'); const o = { art: 'schacht', y: -5, w: G.WINKEL[1], r: 3 }; let d = false; for (let i = 0; i < 9000 && !d; i++) d = R.schritt(s, o, 1 / 30).some(e => e.art === 'dunkel'); assert.ok(d); R.heimtasten(s, o); assert.ok(s.tablett[0]); assert.equal(s.kerze, 1); });
test('Tageswunsch: jeden Tag einer, immer erfüllbar, für denselben Tag derselbe', () => {
  const s = R.neuerStand(9); s.erledigt.push('blau'); s.roh = [...ROHDINGE]; s.offen = 8; const da = R.erreichbar(s);
  for (let i = 0; i < 400; i++) { const w = R.tageswunsch(s, 'T' + i); assert.deepEqual(w, R.tageswunsch(s, 'T' + i)); assert.ok(w.text.length < 150 && !w.text.includes('{')); assert.ok(gesucht(w)); assert.ok([...da].some(([k, x]) => passt(w, { s: k, roh: x.roh, a: x.a + (STUFEN[k].d || x.a || 1) * 0.6, st: (STUFEN[k].d || 0) * 0.6 })), JSON.stringify(w)); }
  R.pruefeTag(s, '2026-12-29'); assert.equal(s.aktiv.filter(x => x.startsWith('tag-')).length, 1); R.pruefeTag(s, '2026-12-30'); assert.equal(s.aktiv.filter(x => x.startsWith('tag-')).length, 1);
});
const speicher = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
test('Speichern und Laden: alles kommt wieder, kaputte Stände fallen auf die Sicherung zurück', () => {
  const p = speicher(); const s = R.neuerStand(3); s.tablett[1] = R.neuesDing('saft'); s.plaetze['2.1'] = R.neuesDing('milch'); R.merke(s, s.tablett[1]); S.sichere(p, s); assert.deepEqual(S.lade(p), s); s.offen = 5; S.sichere(p, s); p.setItem(S.SCHLUESSEL, '{kaputt'); assert.equal(S.lade(p).offen, 2); assert.equal(S.lade(speicher()), null);
});
test('Sicherungscode: hin und zurück, auch mit Umbrüchen; Fehler werden erklärt', () => {
  const s = R.neuerStand(4); s.tablett[0] = R.neuesDing('ei'); s.offen = 6; const c = S.code(s); assert.deepEqual(S.ausCode(c.replace(/(.{40})/g, '$1\n ')).stand, s); assert.ok(S.ausCode(c.slice(0, -5)).fehler); assert.ok(S.ausCode('hallo').fehler);
});
test('Altersangaben sind lesbar', () => { assert.equal(alterText(0.01), '3 Tage'); assert.equal(alterText(0.1), '5 Wochen'); assert.equal(alterText(1), '12 Monate'); assert.equal(alterText(12.4), '12 Jahre'); assert.equal(alterText(4600), '4.600 Jahre'); assert.equal(alterText(3.2e6), '3,2 Mio. Jahre'); });

// ---- Das Volk am Grund -----------------------------------------------------
import * as C from '../quelle/chronik.js'; import { readdirSync, readFileSync, existsSync } from 'node:fs';
test('Chronik: zu jedem Zustand gibt es ein eigenes Zeitalter', () => { for (const k of Object.keys(STUFEN)) { const z = C.ZEITALTER[k]; assert.ok(z && z.length === 3, k); assert.ok(z[2].length < 105, k + ' zu lang'); } for (const [k, z] of Object.entries(C.STAUBZEIT)) assert.ok(ROHDINGE.includes(k) && z[2].length < 105, k); const n = Object.entries(C.ZEITALTER).filter(([k]) => k !== 'zwiebel').map(([, z]) => z[1]); assert.equal(new Set(n).size, n.length); });
test('Sturz: im freien Fall altert alles, manches übersteht es', () => { const w = r => C.sturz(R.neuesDing(r), 1).ding.s; assert.equal(w('milch'), 'staub'); assert.equal(w('saft'), 'weinstein'); assert.equal(w('eisen'), 'ocker'); assert.equal(w('harz'), 'bernstein'); assert.equal(w('farn'), 'staub'); assert.equal(w('salz'), 'salz'); assert.equal(w('kupfer'), 'malachit'); const s = C.sturz(R.neuesDing('farn'), 0); assert.ok(s.t > 2.5 && s.t < 5); assert.ok(Math.abs(C.sturzHoehe(0, s.t) + 44) < .6); });
test('Gaben: jede begründet ein Zeitalter, erfüllte Bitten lassen die Stadt wachsen, Danebenliegen kostet nichts', () => {
  const s = R.neuerStand(11); s.erledigt = ['kaese', 'wein', 'haarig']; s.roh = ['milch', 'saft', 'kartoffel', 'ei']; R.neueWuensche(s); assert.deepEqual(s.post, ['regen'], 'schwebt erst herauf'); R.fange(s); assert.ok(s.aktiv.includes('regen')); const e = C.gib(s, C.sturz(R.neuesDing('milch'), 0).ding);
  assert.equal(e.eintrag.s, 'staub'); assert.equal(s.volk.stufe, 1); assert.deepEqual(s.volk.andenken, ['uhr']); assert.ok(!s.aktiv.includes('regen') && s.erledigt.includes('regen')); assert.ok(s.volk.wunsch, 'neue Bitte'); const st = s.volk.stufe; C.gib(s, { s: 'staub', roh: 'milch', a: 1, st: 0 }); assert.ok(s.volk.stufe >= st);
});
test('Bitten von unten sind immer erfüllbar, vom ersten Wurf bis zur vollen Stadt', () => {
  for (const [offen, roh, glas] of [[3, ['milch', 'saft', 'kartoffel', 'ei'], null], [5, ROHDINGE.slice(0, 11), null], [8, ROHDINGE, 'honig'], [8, ROHDINGE, 'salz']]) { const s = R.neuerStand(offen); s.offen = offen; s.roh = [...roh]; s.glas = glas; C.gib(s, { s: 'staub', roh: 'milch', a: 1, st: 0 });
    for (let i = 0; i < 40; i++) { const w = s.volk.wunsch; if (!w) break; const da = [...C.ankommend(s)].filter(k => w.p.m.every(m => STUFEN[k].m.includes(m))); assert.ok(da.length, w.text); C.gib(s, { s: da[i % da.length], roh: 'milch', a: 1, st: 0 }); assert.notEqual(s.volk.wunsch?.id, w.id); } assert.ok(s.volk.zahl > (offen > 3 ? 20 : 1), offen + ': ' + s.volk.zahl); if (offen > 3) { assert.equal(s.volk.stufe, 7); assert.equal(s.volk.andenken.length, 7); } }
});
test('Finale: die Zwiebel kommt in der Salzdose schlafend an, danach geht es weiter', () => {
  const s = R.neuerStand(6); s.erledigt = WUENSCHE.filter(w => w.id !== 'neu').map(w => w.id); s.offen = 8; s.roh = [...ROHDINGE]; s.glas = 'salz'; s.kerzenart = 'gruben'; s.aktiv = []; R.neueWuensche(s); assert.ok(s.aktiv.includes('neu'));
  s.tablett[2] = R.neuesDing('zwiebel'); const o = start(); laufe(o, 8, false, dt => R.schritt(s, o, dt)); assert.equal(s.tablett[2].s, 'zwiebel'); const e = C.gib(s, s.tablett[2]); assert.equal(e.fest.id, 'neu'); assert.equal(s.ende, true); R.stammgaeste(s); assert.equal(Object.keys(s.stamm).length, 2);
});
test('Stammgäste: nach der Geschichte sind immer zwei erfüllbare Wünsche offen', () => { const s = R.neuerStand(8); s.erledigt = ['ring']; s.roh = [...ROHDINGE]; s.offen = 8; for (let i = 0; i < 60; i++) { R.stammgaeste(s); const w = Object.values(s.stamm)[0]; const da = R.erreichbar(s); assert.ok([...da.keys()].some(k => passt({ p: { ...w.p, min: undefined, max: undefined, gold: undefined } }, { s: k, a: 1, roh: 'milch' })), w.text); assert.ok(!/undefined|\{/.test(w.text + gesucht(w)), w.text); const nehme = p => { const k = [...da.keys()].find(k => passt({ p: { ...p, min: undefined, max: undefined, gold: undefined } }, { s: k, a: 1, roh: 'milch' })); return { s: k, a: p.min || 1, st: (STUFEN[k].d || 0) * .7, roh: 'milch' }; }; s.tablett[0] = nehme(w.p); if (w.dazu) { assert.equal(R.schickeHoch(s, 0, w.id), null, 'Doppelwunsch geht nicht mit einem Ding'); assert.ok(s.tablett[0]); s.tablett[1] = nehme(w.dazu); } assert.ok(R.schickeHoch(s, w.dazu ? 1 : 0, w.id), w.text); assert.deepEqual(s.tablett, [null, null, null]); } });
test('Auf den Punkt: Der Wunsch verlangt den goldenen Teil des Balkens', () => { const w = { id: 'stamm-1', p: { s: ['wein'], gold: 1 } }, d = STUFEN.wein.d; for (const [g, gut] of [[.2, false], [.6, true], [.84, true], [.97, false]]) assert.equal(passt(w, { s: 'wein', roh: 'saft', a: 20, st: d * g }), gut, g); assert.match(gesucht(w), /auf den Punkt/); });
test('Pause: unten vergeht die Zeit weiter, und es liegt ein Fundstück bereit', () => { const s = R.neuerStand(3); assert.equal(C.warteten(s, 9e7), null); C.gib(s, { s: 'staub', roh: 'milch', a: 1, st: 0 }); const w = C.warteten(s, 86400e3); assert.ok(w.jahre > 1e11 && w.fund && s.plaetze[w.platz]); assert.equal(C.warteten(s, 60e3), null); });
test('Alte Spielstände: laden, behalten alles und bekommen Neues dazu', () => {
  const o = new URL('./alte-staende/', import.meta.url); for (const f of existsSync(o) ? readdirSync(o) : []) { const t = JSON.parse(readFileSync(new URL(f, o), 'utf8')); const p = speicher(); p.setItem(S.SCHLUESSEL, JSON.stringify(t)); const s = S.lade(p); assert.ok(s, f); for (const k of t.erledigt) assert.ok(s.erledigt.includes(k)); for (const k of t.roh) assert.ok(s.roh.includes(k)); assert.equal(Object.keys(s.buch).length, Object.keys(t.buch).length); assert.ok(s.volk.andenken && s.stamm && s.siegel); assert.equal(s.schirm, t.erledigt.includes('kaese'), f + ': Schirm'); assert.equal(s.seilzug, t.seilzug || t.erledigt.includes('haarig')); assert.ok(t.erledigt.includes('regen') || t.aktiv.includes('regen') ? !s.post.length : !t.erledigt.includes('kaese') || s.post[0] === 'regen', f + ': Zettel'); for (const k of t.aktiv) assert.ok(s.aktiv.includes(k), f + ': offener Wunsch ' + k); for (const w of WUENSCHE) if (!w.unten && t.erledigt.includes(w.id)) assert.ok(STUFEN[s.ehre[w.id].s] && s.ehre[w.id].s !== 'staub', w.id); assert.equal(s.kerzenart, t.kerzenart); assert.equal(s.glas, t.glas); assert.equal(s.volk.zahl, t.volk?.zahl || 0); assert.deepEqual(S.ausCode(S.code(s)).stand, s); }
});

test('Auf den Punkt: Gold gibt es nur in der Mitte der Reife, und jeder Wunsch der Geschichte kann golden werden', () => {
  const s = R.neuerStand(5), d = { s: 'frischkaese', roh: 'milch', a: 1, st: 0 }; assert.equal(R.aufDenPunkt(s, d), false); d.st = 1.2 * .7; assert.equal(R.aufDenPunkt(s, d), true); d.st = 1.2 * .95; assert.equal(R.aufDenPunkt(s, d), false); s.takt = true; d.st = 1.2 * .9; assert.equal(R.aufDenPunkt(s, d), true); assert.equal(R.aufDenPunkt(s, { s: 'staub', st: 0 }), false); assert.equal(R.aufDenPunkt(s, { s: 'salz', st: 0 }), true);
  s.takt = false; s.tablett[0] = { ...d, st: 1.2 * .7 }; const e = R.schickeHoch(s, 0); assert.ok(e.gold && s.gold.frischkaese === 1 && s.schirm && s.post.includes('regen')); assert.equal(R.fange(s), 'regen'); assert.ok(s.aktiv.includes('regen') && !s.post.length);
  const v = R.vorschau(s, { s: 'frischkaese', a: 0, st: .5 }, 10), w = R.vorschau(s, { s: 'frischkaese', a: 0, st: .5 }, 5); assert.ok(v > w && w > .5 / 1.2, 'tiefer umkehren heißt oben reifer'); });
test('Shader: keine Potenz eines Randwerts ohne Schutz (gab weiße Streifen auf dem Boden)', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'); const ordner = new URL('../quelle/', import.meta.url);
  for (const f of readdirSync(ordner)) assert.doesNotMatch(readFileSync(new URL(f, ordner), 'utf8'), /pow\(\s*v[A-Z]\w*\.[xyzrgb],/, f);
});

// ---- Runde 4 ---------------------------------------------------------------
import { BESTELLUNGEN } from '../quelle/bestellungen.js';
test('Bestellungen: jede ist eigen, erfüllbar und hat ihren eigenen Dank', () => {
  const s = R.neuerStand(5); s.erledigt = WUENSCHE.map(w => w.id); s.roh = [...ROHDINGE]; s.offen = 8; const da = R.erreichbar(s);
  for (const b of BESTELLUNGEN) { assert.ok(b.s.some(k => STUFEN[k] && da.has(k)), b.t); assert.ok(b.t.length < 170 && b.d.length < 130, b.t); } for (const f of ['t', 'd']) assert.equal(new Set(BESTELLUNGEN.map(b => b[f])).size, BESTELLUNGEN.length, f); assert.ok(BESTELLUNGEN.length >= 40);
});
test('Stammgäste: nichts frisch aus dem Regal, keine schnelle Wiederholung, und Dr. Kalk erst, wenn man ihn kennt', () => {
  for (const kennt of [true, false]) { const s = R.neuerStand(21); s.erledigt = WUENSCHE.map(w => w.id).filter(x => kennt || x !== 'stein'); s.roh = [...ROHDINGE]; s.offen = 8; const kern = [], regal = new Set(s.roh.map(rohStufe));
    for (let i = 0; i < 80; i++) { R.stammgaeste(s); const w = Object.values(s.stamm)[0]; assert.ok(kennt || w.von !== 'kalk', w.text); if (w.p.s && !w.dazu) assert.ok(w.p.s.some(k => !regal.has(k)), w.text); if (!/^s:/.test(w.kern)) assert.ok(!kern.slice(-20).includes(w.kern), 'doppelt: ' + w.text); kern.push(w.kern); delete s.stamm[w.id]; s.aktiv = s.aktiv.filter(x => x !== w.id); } }
});
test('Zwei Wünsche auf einen Gang: Das Siegel gibt es nur ohne Abstieg dazwischen', () => {
  const s = R.neuerStand(6); s.offen = 8; s.erledigt = ['kaese']; const bestelle = n => { s.stamm['stamm-' + n] = { id: 'stamm-' + n, von: 'olm', text: 'x', p: { s: ['wein'] }, danke: 'y', lohn: null }; s.aktiv.push('stamm-' + n); s.tablett[0] = { s: 'wein', roh: 'saft', a: 20, st: 0 }; return R.schickeHoch(s, 0, 'stamm-' + n).er.some(e => e.was === 'gang'); };
  const vor = R.siegelzahl(s); assert.equal(bestelle(1), false); assert.equal(bestelle(2), true); assert.equal(R.siegelzahl(s), vor + 1); R.schritt(s, laufe(start(), 1, false), 1 / 30); assert.equal(bestelle(3), false); assert.equal(R.siegelzahl(s), vor + 1);
});
test('Grund: Die Zwiebel blüht so langsam auf, dass man zusehen kann', () => {
  const s = R.neuerStand(7); s.offen = 8; const o = laufe(start(), 8, false); assert.equal(o.art, 'grund'); s.tablett[0] = R.neuesDing('zwiebel'); const wann = {}; for (let t = 0; t < 20; t += 1 / 30) { R.schritt(s, o, 1 / 30); wann[s.tablett[0].s] ??= t; }
  assert.ok(wann.schneeglocke > 2 && wann.schneeglocke < 5, 'Glöckchen nach ' + wann.schneeglocke); assert.ok(wann.blumenmeer > 9 && wann.blumenmeer < 15, 'Blumen nach ' + wann.blumenmeer);
});
test('Chronik: erzählt nichts zweimal kurz hintereinander, und Jahre zählen auch bei kurzer Pause', () => {
  const s = R.neuerStand(8); s.offen = 8; s.roh = [...ROHDINGE]; const k = [...C.ankommend(s)]; let a = 5; const r = n => (a = (a * 16807) % 2147483647) % n; const saetze = []; for (let i = 0; i < 300; i++) { const e = C.gib(s, { s: k[r(k.length)], roh: 'milch', a: 1, st: 0 }); const f = e.eintrag.f > 0 ? e.folge : null; assert.ok(!f || !saetze.slice(-24).includes(f), f); saetze.push(f); } assert.ok(saetze.filter(Boolean).length > 75, 'zu selten: ' + saetze.filter(Boolean).length);
  const vor = s.volk.jahre; assert.equal(C.warteten(s, 300e3), null); assert.ok(s.volk.jahre > vor); assert.ok(C.warteten(s, 3700e3)?.zeit);
});
