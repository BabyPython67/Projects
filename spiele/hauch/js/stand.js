// Der Lauf der Jahre: verbindet Familie, Partie und Kiste zu einem Spielstand. Ohne Bildschirm, damit prüfbar.
import { zufall } from './zufall.js';
import { neueFamilie, vergehen, nachfolge, naechstesJahr, finde, START, ZEIT, HEUTE } from './familie.js';
import { neueRunde, bescherung, WERKZEUGE, WERKAB } from './regeln.js';
import { VERSION } from './speicher.js';
export const KISTE_MAX = 36;
export function neuerStand(samen = (Math.random() * 2 ** 31) | 0) {
  return { version: VERSION, samen, partie: 0, jahr: START, familie: neueFamilie(zufall(samen)), kiste: [], chronik: [{ j: START, t: ZEIT[START], art: 'zeit' }], runde: null, buch: {}, letzte: [], gewuenscht: [], erg: [], tag: {}, hand: [], gezeigt: {}, licht: 0, werk: [], werkwahl: null, anspruch: 0, einst: { ton: null, musik: .7, klang: .8 }, zeit: 0 };
}
const wurzel = (s, k) => (s.samen ^ Math.imul(s.partie + 1, 0x9E3779B1) ^ Math.imul(k, 0x85EBCA6B)) >>> 0;
export function beginne(s) { if (!s.runde || s.runde.fertig) { s.runde = neueRunde(s, wurzel(s, 1)); s.gewuenscht = [...s.runde.wuensche.map(w => w.wer), ...s.gewuenscht].slice(0, 4); } return s.runde; }
export function merke(s, o) { const b = s.buch[o.f] ||= { n: 0, best: 0 }; b.n++; const rekord = o.g > b.best; if (rekord) { b.best = o.g; b.o = o; } s.hand.push(o.g); if (s.hand.length > 60) s.hand.shift(); return rekord; }
export function beschere(s) {
  const e = bescherung(s.runde); for (const w of e.wuensche) { const p = finde(s.familie, w.wer); if (w.ok && p) p.naehe = Math.min(9, p.naehe + 1); }
  // Aus der Kiste gehängte Stücke kommen zurück – oder sind zerbrochen
  for (const g of e.gefallen) if (g.o.h) s.chronik.push({ j: s.jahr, t: `${g.o.v ? g.o.v + 's' : 'Das'} altes Stück von ${g.o.j} ist zerbrochen.`, art: 'bruch' });
  for (const o of s.runde.baum.haengt) if (o && o.h) s.kiste.push(o);
  // Der Anspruch folgt dem Können: gute Jahre ziehen ihn hoch, magere lassen ihn sinken.
  e.bestes = s.partie > 0 && s.erg.every(q => q.p < e.punkte); s.licht += e.kerzen; s.anspruch = Math.max(0, Math.min(30, s.anspruch + [-2, -.8, .4, 1.3, 2][e.kerzen]));
  s.erg.push({ j: s.jahr, p: e.punkte, k: e.kerzen, u: s.runde.umstand }); s.letzte = [s.runde.umstand, ...s.letzte].slice(0, 4); return e;
}
/** Legt ein Stück in die Kiste. Ist sie zu voll, geht das schwächste – oder (selbst = true) der Spieler entscheidet danach. */
export function behalte(s, o, selbst = false) { if (o) { o.h = 1; s.kiste.push(o); if (s.kiste.length > KISTE_MAX && !selbst) { const i = s.kiste.reduce((b, x, k) => x.g + x.h * 6 < s.kiste[b].g + s.kiste[b].h * 6 ? k : b, 0); s.kiste.splice(i, 1); } } }
/** Weiter ins nächste gespielte Jahr. Gibt neue Chronikzeilen und ggf. Anwärter zurück. */
export function weiter(s) {
  const alt = s.jahr; s.jahr = naechstesJahr(alt); s.partie++; s.runde = null; const z = zufall(wurzel(s, 2));
  const neu = vergehen(s.familie, alt, s.jahr, z); if (ZEIT[s.jahr]) neu.unshift({ j: s.jahr, t: ZEIT[s.jahr], art: 'zeit' });
  s.chronik.push(...neu); const wahl = nachfolge(s.familie, s.jahr, z); s.wahl = wahl;
  const offen = Object.keys(WERKZEUGE).filter(k => !s.werk.includes(k)); if (offen.length && s.werk.length < WERKAB.length && s.licht >= WERKAB[s.werk.length]) s.werkwahl = z.mische(offen).slice(0, 3);
  return { neu, wahl, ende: alt < HEUTE && s.jahr >= HEUTE };
}
export function nimmWerkzeug(s, id) { if (s.werkwahl?.includes(id)) { s.werk.push(id); s.werkwahl = null; } }
export function nimmAusKiste(s, i) { const o = s.kiste.splice(i, 1)[0]; o.h = (o.h || 0) + 1; s.runde.kisteRest--; return o; }
export const handwert = s => s.hand.length ? Math.round(s.hand.slice(-10).reduce((a, b) => a + b, 0) / Math.min(10, s.hand.length)) : 0;
