// Eine Familie, die weiterlebt: Menschen altern, heiraten, werden geboren, ziehen fort, sterben.
// Nichts davon ist vorgeschrieben – die Chronik schreibt sich aus dem, was geschieht.
import { klemm } from './zufall.js';
import { MOTIVE } from './formen.js';
export const START = 1847, SCHRITT = 3, HEUTE = 2026;
export const naechstesJahr = j => j >= HEUTE ? j + 1 : Math.min(HEUTE, j + SCHRITT);
const NAMEN = [
  [1899, 'August Hermann Wilhelm Karl Friedrich Ernst Gustav Otto Heinrich Albin Bernhard Louis Eduard Traugott Christian Anton', 'Anna Marie Emma Bertha Ida Pauline Minna Auguste Lina Selma Klara Rosalie Karoline Frieda Therese Hulda'],
  [1944, 'Walter Kurt Rudolf Herbert Erich Alfred Hans Werner Paul Fritz Helmut Arno Gerhard Willi Georg Oskar', 'Gertrud Elsa Erna Hilde Käthe Margarete Charlotte Ilse Lotte Martha Elfriede Ruth Herta Edith Liesbeth Irma'],
  [1984, 'Klaus Peter Dieter Jürgen Uwe Frank Bernd Andreas Steffen Torsten Jens Ralf Holger Mario Rainer Matthias', 'Renate Karin Monika Sabine Petra Heike Kerstin Katrin Birgit Silke Anke Ramona Simone Ines Ute Christa'],
  [3000, 'Paul Jonas Emil Felix Anton Moritz Linus Ben Jakob Theo Oskar Lukas Matteo Henri Karl Noah', 'Lena Emma Mia Hannah Frieda Clara Ida Marie Lotte Johanna Greta Mathilda Paula Nele Charlotte Ella'],
].map(([b, m, w]) => [b, m.split(' '), w.split(' ')]);
export const TALENTE = {
  atem: { name: 'Langer Atem', text: 'Bläst kräftiger.', opt: { atem: 1.28 } },
  warm: { name: 'Warme Hände', text: 'Das Glas kühlt langsamer aus.', opt: { kaelte: .76 } },
  sparsam: { name: 'Sparsam', text: '40 Sekunden mehr Brennzeit.', zeit: 40 },
  auge: { name: 'Gutes Auge', text: 'Sieht vier Muster statt drei.', muster: 1 },
  ruhe: { name: 'Ruhige Hand', text: 'Dünnes Glas reißt später.', opt: { zaeh: .55 } },
  fein: { name: 'Feinsinn', text: 'Spürt schon beim Blasen die Güte.', fein: true },
};
const GENE = ['stirn', 'nase', 'spitz', 'lippe', 'kinn', 'nacken', 'haar', 'hoch'];
function person(f, z, o) {
  const p = { id: f.nr++, name: '', g: z() < .5 ? 'm' : 'w', geb: 0, tot: 0, el: [], mit: 0, gene: {}, talent: z.aus(Object.keys(TALENTE)), motiv: z.aus(Object.keys(MOTIVE)), farbe: z.aus(['rot', 'gold', 'gruen', 'blau', 'silber']), naehe: 0, fort: '', ...o };
  if (!p.name) { const l = NAMEN.find(n => p.geb <= n[0])[p.g === 'm' ? 1 : 2], frei = l.filter(n => !f.leute.some(q => q.name === n && !q.tot)); p.name = z.aus(frei.length ? frei : l); }
  for (const g of GENE) if (p.gene[g] == null) p.gene[g] = +z().toFixed(2);
  f.leute.push(p); return p;
}
const erbe = (a, b, z) => Object.fromEntries(GENE.map(g => [g, +klemm((z() < .5 ? a : b).gene[g] + z.zwischen(-.12, .12)).toFixed(2)]));
export const alter = (p, jahr) => (p.tot || jahr) - p.geb;
export const finde = (f, id) => f.leute.find(p => p.id === id);
export function neueFamilie(z) {
  const f = { nr: 1, leute: [], meister: 0, ruhe: [] };
  const v = person(f, z, { g: 'm', geb: START - 31, name: 'Elias', talent: 'warm' }), m = person(f, z, { g: 'w', geb: START - 28, name: 'Johanna', mit: v.id }); v.mit = m.id;
  const o = person(f, z, { g: 'w', geb: START - 58, name: 'Dorothea' }); v.el = [o.id];
  for (const [d, n, g] of [[7, 'August', 'm'], [4, 'Lina', 'w']]) person(f, z, { g, geb: START - d, name: n, el: [v.id, m.id], gene: erbe(v, m, z) });
  f.meister = v.id; return f;
}
/** Wer steht heute am Baum? */
export function amBaum(f, jahr) { return f.leute.filter(p => !p.tot && !p.fort && p.geb <= jahr); }
export const kinder = (f, p) => f.leute.filter(q => q.el.includes(p.id));
/** Lässt die Jahre von alt bis neu vergehen. Gibt Chronikzeilen zurück. */
export function vergehen(f, alt, neu, z) {
  const zeilen = [], j = neu, spanne = neu - alt, sag = (t, art) => zeilen.push({ j: neu, t, art });
  const krieg = (j >= 1914 && j <= 1918) || (j >= 1939 && j <= 1945);
  for (const p of f.leute.filter(p => !p.tot)) {
    const a = alter(p, j);
    if (p.fort === 'krieg' && !krieg) { if (z() < .28) { p.tot = j - 1; sag(`${p.name} kommt nicht zurück. Der Haken neben der Tür bleibt leer.`, 'tod'); continue; } p.fort = ''; sag(`${p.name} ist wieder da.`, 'heim'); }
    if (p.fort === 'krieg') continue;
    if (krieg && p.g === 'm' && a >= 18 && a <= 44 && p.id !== f.meister) { p.fort = 'krieg'; sag(`${p.name} ist im Krieg. Ein Teller steht trotzdem auf dem Tisch.`, 'krieg'); continue; }
    const pr = a > 94 ? 1 : a < 56 ? 0 : 1 - (1 - Math.min(.9, ((a - 50) / 44) ** 2.6 * .5)) ** (spanne / 3);
    if (z() < pr) {
      p.tot = j - z.ganz(0, Math.max(0, spanne - 1)); if (!p.fort) sag(`${p.name} fehlt in diesem Jahr am Baum. ${p.g === 'm' ? 'Er' : 'Sie'} wurde ${alter(p, p.tot)}.`, 'tod');
      const w = finde(f, p.mit); if (w) w.mit = 0; continue;
    }
    if (p.fort) continue;
    const ledig = !p.mit && a >= 21 && a <= 38 && p.id !== f.meister;
    if (ledig && z() < .5) {
      const q = person(f, z, { g: p.g === 'm' ? 'w' : 'm', geb: p.geb + z.ganz(-3, 3), mit: p.id }); p.mit = q.id;
      const paare = f.leute.filter(x => !x.tot && !x.fort && x.mit > x.id && x.id !== f.meister && x.mit !== f.meister && x.id !== p.id && x.mit !== p.id && alter(x, j) < 50).length;
      if (paare >= 1) { const ort = j < 1950 ? z.aus(['Sonneberg', 'Neuhaus', 'Steinach', 'Coburg']) : z.aus(['Erfurt', 'Jena', 'Suhl', 'Coburg']); p.fort = q.fort = ort; sag(`${p.name} heiratet ${q.name} und zieht nach ${ort}.`, 'weg'); }
      else sag(`${p.name} heiratet ${q.name}.`, 'hochzeit');
    }
  }
  for (const m of f.leute.filter(p => !p.tot && !p.fort && p.g === 'w' && p.mit)) {
    const v = finde(f, m.mit); if (!v || v.fort || v.tot) continue;
    const a = alter(m, j), n = kinder(f, m).length, enge = amBaum(f, j).length;
    if (a >= 21 && a <= 43 && n < 4 && enge < 9 && z() < (n < 2 ? .72 : .38)) { const k = person(f, z, { geb: j - z.ganz(0, Math.min(2, spanne - 1)), el: [v.id, m.id], gene: erbe(v, m, z) }); sag(`${k.name} ist auf der Welt, ${k.g === 'm' ? 'Sohn' : 'Tochter'} von ${m.name} und ${v.name}.`, 'geburt'); }
  }
  // Das Haus wird nie ganz leer: Verwandte rücken nach
  while (amBaum(f, j).length < 3) { const k = person(f, z, { geb: j - z.ganz(9, 26) }); sag(`${k.name} zieht mit ins Haus.`, 'heim'); }
  // Wer lange tot oder fort ist, zählt nur noch in der Kiste
  f.leute = f.leute.filter(p => !(p.tot && j - p.tot > 40) && !(p.fort && p.fort !== 'krieg' && alter(p, j) > 60 && !p.tot));
  return zeilen;
}
/** Wird ein neuer Mensch an der Flamme gebraucht? Dann bis zu drei Anwärter. */
export function nachfolge(f, jahr, z) {
  const m = finde(f, f.meister); if (m && !m.tot && alter(m, jahr) < 61) return null;
  let l = amBaum(f, jahr).filter(p => p.id !== f.meister && alter(p, jahr) >= 15 && alter(p, jahr) <= 50);
  if (l.length < 2) for (const p of f.leute) if (!p.tot && p.fort && p.fort !== 'krieg' && alter(p, jahr) >= 15 && alter(p, jahr) <= 48 && l.length < 3) l.push(p);
  if (!l.length) l = [person(f, z, { geb: jahr - 19, lehrling: true })];
  const gesehen = new Set(); l.sort((a, b) => b.naehe - a.naehe || alter(a, jahr) - alter(b, jahr));
  return l.filter(p => !gesehen.has(p.talent) && gesehen.add(p.talent)).slice(0, 3).map(p => p.id);
}
export function uebernimm(f, id) { const p = finde(f, id); if (p.fort) { const q = finde(f, p.mit); p.fort = ''; if (q) q.fort = ''; } f.meister = id; return p; }
export const rolle = (f, p, jahr) => {
  if (p.id === f.meister) return 'an der Flamme'; const m = finde(f, f.meister), a = alter(p, jahr); if (!m) return '';
  if (p.mit === m.id) return p.g === 'm' ? 'Mann' : 'Frau'; if (m.el.includes(p.id)) return p.g === 'm' ? 'Vater' : 'Mutter';
  if (p.el.includes(m.id)) return p.g === 'm' ? 'Sohn' : 'Tochter'; if (p.el.some(e => m.el.includes(e))) return p.g === 'm' ? 'Bruder' : 'Schwester';
  if (p.el.some(e => finde(f, e)?.el.includes(m.id))) return p.g === 'm' ? 'Enkel' : 'Enkelin'; return p.lehrling ? 'Lehrling' : a < 16 ? 'Kind im Haus' : 'im Haus';
};
export const ZEIT = {
  1847: 'Für Nüsse und Äpfel reicht das Geld nicht. Also bläst Elias sie aus Glas.', 1850: 'Eine Nachbarin fragt, ob die gläsernen Nüsse zu verkaufen seien.', 1859: 'Der Händler nimmt die gläsernen Früchte jetzt dutzendweise.',
  1868: 'Lauscha hat jetzt ein Gaswerk. Die Flamme steht ruhig wie nie.', 1871: 'Die Kugeln bekommen innen einen Spiegel aus Silber. Das Zimmer steht kopf darin.', 1880: 'Ein Herr Woolworth aus Amerika kauft kistenweise Kugeln.',
  1895: 'In jedem zweiten Haus brennt eine Lampe bis nach Mitternacht.', 1907: 'Ein Luftschiff am Himmel. Eine Woche später hängt es am Baum.', 1916: 'Das Gas ist knapp. Die Kerzen auch.', 1922: 'Der Händler zahlt am Abend, was am Morgen noch ein Brot wert war.',
  1931: 'Im Dorf steht ein Radio. Alle kommen zum Hören, keiner redet.', 1940: 'Die Fenster sind verdunkelt. Der Baum leuchtet nur nach innen.', 1943: 'Ein Zimmer im Haus ist still geworden. Niemand fragt laut.', 1946: 'Glas gibt es, Zucker nicht.',
  1949: 'Auf dem Werkstattschild steht jetzt ein anderer Name.', 1961: 'Das Paket aus Coburg kommt in diesem Jahr nicht.', 1973: 'Die Kugeln fahren in den Westen. Die Familie behält die schiefen.', 1988: 'Auf dem Marktplatz wird lauter gesprochen als sonst.', 1991: 'Die Grenze ist weg, viele Arbeitsplätze auch. Die Flamme bleibt an.',
  2009: 'Jemand filmt die Werkstatt mit dem Telefon.', 2021: 'Das Handwerk ist jetzt Kulturerbe. Die Tasse mit den Stiften steht trotzdem im Weg.', 2026: 'Die Kiste ist schwer geworden.',
};
