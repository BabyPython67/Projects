// Misst, ob Können zählt und ob nach vielen Partien noch Neues kommt.  node test/messung.mjs [Familien] [Weihnachten]
import { neuerStand, beginne, merke, beschere, behalte, weiter, nimmWerkzeug } from '../js/stand.js';
import { stueck } from '../js/speicher.js';
import { uebernimm, finde } from '../js/familie.js';
import * as R from '../js/regeln.js';
import { FORM, FORMEN, MOTIVE } from '../js/formen.js';
import { spieleForm, neuling } from '../js/bot.js';
import { zufall } from '../js/zufall.js';
const [FAM, JAHRE] = [+(process.argv[2] || 3), +(process.argv[3] || 30)];
/** hand: Können beim Blasen (0 Zufall, 'neu' Neuling, .6 Geübte, 1 Meister). kopf: plant Muster und Haken oder greift blind. */
export const ART = { 'Zufall': { hand: 0, kopf: false }, 'Neuling': { hand: 'neu', kopf: false }, 'Gute Hand, blinde Wahl': { hand: .8, kopf: false }, 'Gute Hand, guter Plan': { hand: .8, kopf: true } };
const punkteNah = (r, mitHand) => { let p = 0; for (const w of r.wuensche) { const s = R.wunschStand(r, w); p += s.ok ? 52 : Math.min(24, s.haken.length * 9); } return p; };
function waehle(r, z, kopf) {
  const zuege = []; r.muster.forEach((m, i) => { const o = { f: m.f, c: m.c, g: 80, h: 0 }; for (const h of R.freieHaken(r, o)) zuege.push([i, h, o]); }); if (!zuege.length) return [0, -1]; if (!kopf) return z.aus(zuege);
  const vor = punkteNah(r); let best = null, bw = -1e9; for (const zg of zuege) { const [i, h, o] = zg; r.baum.haengt[h] = o; let w = R.stueckWert(r, h) * (FORM[o.f].schwer >= 4 ? .85 : 1) + punkteNah(r) - vor; if (h === r.katze && FORM[o.f].gewicht < 3) w -= 40; if (r.umstand === 'griff' && FORM[o.f].gewicht === 1 && r.baum.haken[h].y > .55) w -= 25; w -= (r.baum.haken[h].trag - FORM[o.f].gewicht) * 3; r.baum.haengt[h] = null; if (w > bw) { bw = w; best = zg; } } best.wert = bw; return best;
}
export function weihnacht(s, z, { hand, kopf }) {
  const r = beginne(s); let schritte = 0;
  while (!R.voll(r) && r.zeit > 0 && schritte++ < 20) {
    let [i, h, o] = waehle(r, z, kopf); if (h < 0 || (kopf && r.zeit > 80 && r.partie > 0 && R.UMSTAENDE[r.umstand]?.fest !== true && FORM[r.muster[i].f] && waehle(r, z, true).wert < 14)) { if (R.neueMuster(r)) continue; if (h < 0) break; }
    const m = r.muster[i], p = R.musterProfil(m), frei = r.baum.haengt.filter(q => !q).length, zeit = Math.min(r.zeit, r.partie === 0 ? 45 : Math.max(14, r.zeit / frei * 1.15)), e = hand === 'neu' ? neuling(p, z, zeit, r.opt) : spieleForm(p, z, hand, zeit, r.opt);
    r.zeit = Math.max(0, r.zeit - e.zeit); r.brueche += e.brueche; const st = stueck(e.glas, m, e.guete, s.jahr, finde(s.familie, r.meister).name); merke(s, st); R.haenge(r, st, h); R.verbraucht(r, i);
  }
  const neu = r.baum.haengt.filter(q => q && !q.h).sort((a, b) => b.g - a.g)[0], w = { u: r.umstand, baum: r.baum.nr, formen: r.formen }, e = beschere(s); behalte(s, neu); const n = weiter(s); if (n.wahl) uebernimm(s.familie, n.wahl[0]); if (s.werkwahl) nimmWerkzeug(s, s.werkwahl[0]); return { ...e, ...w };
}
const mittel = l => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), pr = x => (100 * x).toFixed(0).padStart(4) + ' %';
if (process.argv[1].endsWith('messung.mjs')) {
  const namen = Object.keys(ART), erg = {};
  console.log(`(a) Zählt Können? ${FAM} Familien, je ${JAHRE} Weihnachten\n${'Spielweise'.padEnd(26)}Punkte  Anteil am Richtwert  ab 3 Kerzen  4 Kerzen  Wünsche erfüllt  Ø Güte`);
  for (const n of namen) { const l = [], g = []; for (let f = 1; f <= FAM; f++) { const s = neuerStand(f * 101), z = zufall(f * 13); for (let i = 0; i < JAHRE; i++) { l.push(weihnacht(s, z, ART[n])); } g.push(...s.hand); } erg[n] = l; const w = l.flatMap(e => e.wuensche); console.log(n.padEnd(26) + mittel(l.map(e => e.punkte)).toFixed(0).padStart(5), pr(mittel(l.map(e => e.punkte / e.soll))).padStart(18), pr(mittel(l.map(e => +(e.kerzen >= 3)))).padStart(14), pr(mittel(l.map(e => +(e.kerzen === 4)))).padStart(9), pr(mittel(w.map(q => +q.ok))).padStart(14), mittel(g).toFixed(0).padStart(10)); }
  const v = mittel(erg['Gute Hand, guter Plan'].map(e => e.punkte)) / Math.max(1, mittel(erg['Zufall'].map(e => e.punkte))); console.log(`Guter Bot gegen Zufall: ${v.toFixed(1)}-fache Punkte`);
  for (const n of namen) { const lo = erg[n]; console.log(`Kerzen nach Partie, ${n}:`, [[0, 5], [5, 10], [10, 20], [20, 30], [30, 60]].filter(([a]) => a < JAHRE).map(([a, b]) => `${a + 1}–${Math.min(b, JAHRE)}: ${mittel(lo.filter((_, i) => i % JAHRE >= a && i % JAHRE < b).map(e => e.kerzen)).toFixed(1)}`).join('  ')); }
  console.log('\n(b) Was ist nach Partie n zum ersten Mal da? (Mittel über 10 Familien, 60 Weihnachten)'); const G = [[1, 10], [11, 20], [21, 30], [31, 45], [46, 60]], zahl = { Formen: G.map(() => 0), 'Umstände': G.map(() => 0), Wunscharten: G.map(() => 0), 'Baumformen': G.map(() => 0), 'Wunsch mit Umstand': G.map(() => 0) }; let gleich = 0, alle = 0;
  for (let f = 1; f <= 10; f++) { const s = neuerStand(f * 7), ge = {}; const seh = []; for (let i = 0; i < 60; i++) { const r = beginne(s), gi = G.findIndex(([a, b]) => i + 1 >= a && i + 1 <= b), neu = (k, x) => { const q = ge[k] ||= new Set(); if (!q.has(x)) { q.add(x); zahl[k][gi] += .1; } }; r.formen.forEach(x => neu('Formen', x)); r.umstand && neu('Umstände', r.umstand); r.wuensche.forEach(w => { neu('Wunscharten', w.art); neu('Wunsch mit Umstand', w.art + r.umstand); }); neu('Baumformen', r.baum.nr); const k = r.umstand + r.baum.nr + r.wuensche.map(w => w.art).sort(); alle++; if (seh.includes(k)) gleich++; seh.push(k); beschere(s); const w = weiter(s); if (w.wahl) uebernimm(s.familie, w.wahl[0]); } }
  console.log('Partie'.padEnd(22) + G.map(([a, b]) => `${a}–${b}`.padStart(8)).join('')); for (const k in zahl) console.log(k.padEnd(22) + zahl[k].map(x => x.toFixed(1).padStart(8)).join('')); console.log(`Gleiche Kombination aus Umstand, Baum und Wünschen schon einmal gehabt: ${(100 * gleich / alle).toFixed(1)} % der Partien`);
  const z = zufall(9), m = FORMEN.map(f => { const p = R.musterProfil({ f: f.id, s: 77 }); return [f, Math.max(...[1, 2, 3].map(() => neuling(p, z, 40).guete)), mittel([1, 2, 3].map(() => spieleForm(p, z, .8, 40).guete))]; }); console.log(`Meistern: Neuling erreicht bei ${m.filter(q => q[1] >= 62).length} von ${FORMEN.length} Formen „ordentlich“ (62+), bei ${m.filter(q => q[1] >= 92).length} „meisterlich“ (92+); die gute Hand im Schnitt bei ${m.filter(q => q[2] >= 62).length} und ${m.filter(q => q[2] >= 92).length}.`);
}
