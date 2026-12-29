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
  for (let i = 0; i < 400; i++) { const w = R.tageswunsch(s, 'T' + i); assert.deepEqual(w, R.tageswunsch(s, 'T' + i)); assert.ok(w.text.length < 150 && !w.text.includes('{')); assert.ok(gesucht(w)); assert.ok([...da].some(([k, x]) => passt(w, { s: k, roh: x.roh, a: x.a + (STUFEN[k].d || x.a || 1) * 0.6 })), JSON.stringify(w)); }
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
