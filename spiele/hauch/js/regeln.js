// Eine Partie = ein Weihnachten: Muster wählen, blasen, hängen. Dann wird der Baum angezündet.
import { zufall, klemm } from './zufall.js';
import { FORMEN, FORM, MOTIVE, variante, profil } from './formen.js';
import { amBaum, finde, alter, TALENTE, START } from './familie.js';
export const FARBEN = { rot: { name: 'Rot', adj: 'rote', ab: 1847 }, gold: { name: 'Gold', adj: 'goldene', ab: 1847 }, gruen: { name: 'Grün', adj: 'grüne', ab: 1847 }, blau: { name: 'Blau', adj: 'blaue', ab: 1853 }, silber: { name: 'Silber', adj: 'silberne', ab: 1871 } };
export const GEWICHT = ['', 'leicht', 'mittel', 'schwer'];
// Bäume: Haken als [x, y] in Baumkoordinaten (x −1..1, y 0 oben .. 1 unten), Reihe für Reihe
const BAEUME = [
  [[[0, .20]], [[-.30, .52], [.30, .52]], [[0, .80]]],
  [[[0, .18]], [[-.24, .45], [.24, .45]], [[-.44, .76], [0, .74], [.44, .76]]],
  [[[0, .17]], [[-.22, .40], [.22, .40]], [[-.36, .62], [.08, .62]], [[-.18, .85], [.42, .84]]],
  [[[0, .17]], [[-.2, .38], [.2, .38]], [[0, .58], [-.4, .62], [.4, .62]], [[-.24, .85], [.24, .85]]],
  [[[-.1, .24], [.13, .24]], [[-.28, .5], [.02, .48], [.30, .5]], [[-.44, .8], [-.14, .78], [.16, .78], [.46, .8]]].map((r, i) => i === 2 ? r.slice(0, 4).filter((_, k) => k !== 9) : r),
  [[[0, .16]], [[-.17, .36], [.17, .36]], [[-.32, .58], [0, .56], [.32, .58]], [[-.46, .83], [.46, .83]]],
  [[[.03, .18]], [[-.2, .4], [.24, .42]], [[-.02, .6], [.42, .66]], [[-.42, .8], [-.1, .86], [.24, .86]]],
];
export const UMSTAENDE = {
  katze: { name: 'Die Katze', text: 'Sie hat einen Haken im Auge. Was dort hängt, fällt am Ende – außer es ist schwer.' },
  frost: { name: 'Strenger Frost', text: 'Glas kühlt schneller aus.', opt: { kaelte: 1.38 } },
  knapp: { name: 'Knappes Gas', text: 'Eine Minute weniger Brennzeit.', zeit: -60 },
  dunkel: { name: 'Dunkle Stube', text: 'Kein Licht. Den Kreidestrich siehst du nur im Schein der Flamme.', dunkel: true },
  gast: { name: 'Besuch', text: 'Ein Wunsch mehr am Baum.', wunsch: 1 },
  brenner: { name: 'Neuer Brenner', text: 'Die Flamme ist heißer. Alles geht schneller.', opt: { hitze: 1.4 } },
  zugluft: { name: 'Zugluft', text: 'Die Flamme wandert.', zug: true },
  dutzend: { name: 'Bestellung', text: 'Drei gleiche Formen bringen 45 Punkte extra.' },
  schnee: { name: 'Eingeschneit', text: 'Nur zwei Muster zur Wahl, kein Nachschub.', muster: -1, fest: true },
  vorrat: { name: 'Leere Farbtöpfe', text: 'Nur zwei Farben im Haus.', farben: 2 },
  griff: { name: 'Kleine Hände', text: 'Leichtes in der untersten Reihe wird heruntergezogen.' },
  ruhig: { name: 'Stiller Abend', text: 'Eine Minute mehr Brennzeit, und jeder Bruch wiegt schwer: 15 Punkte.', zeit: 60, bruch: 15 },
};
export const q = g => (klemm(g, 0, 100) / 100) ** 1.35;

/** Wünsche: jeder prüft den Baum und nennt die beteiligten Haken. */
const farbe = (b, h) => b.haengt[h]?.c, motiv = (b, h) => b.haengt[h] && FORM[b.haengt[h].f].motiv;
const alle = b => b.haken.map((_, i) => i).filter(i => b.haengt[i]);
function gruppe(b, gleich) { // größte zusammenhängende Gruppe
  let best = []; const gesehen = new Set();
  for (const s of alle(b)) if (!gesehen.has(s) && gleich(s)) { const g = [], st = [s]; gesehen.add(s); while (st.length) { const k = st.pop(); g.push(k); for (const n of b.haken[k].nb) if (!gesehen.has(n) && b.haengt[n] && gleich(n)) { gesehen.add(n); st.push(n); } } if (g.length > best.length) best = g; }
  return best;
}
const unten = b => { const m = Math.max(...b.haken.map(h => h.reihe)); return b.haken.map((h, i) => i).filter(i => b.haken[i].reihe === m); };
export const WUENSCHE = {
  kette: { mach: (z, p, u) => ({ c: vorlieb(p, u, z) }), text: w => `Drei ${FARBEN[w.c].adj}, die sich berühren`, pruef: (b, w) => { const g = gruppe(b, i => farbe(b, i) === w.c); return [g.length >= 3, g, g.length + '/3']; } },
  motiv3: { mach: (z, p) => ({ m: p.motiv }), text: w => `Dreimal ${MOTIVE[w.m]}, egal wo`, pruef: (b, w) => { const g = alle(b).filter(i => motiv(b, i) === w.m); return [g.length >= 3, g, g.length + '/3']; } },
  spitze: { mach: (z, p) => ({ m: p.motiv }), text: w => `Ganz oben etwas aus „${MOTIVE[w.m]}“`, pruef: (b, w) => [motiv(b, 0) === w.m, [0], ''] },
  bunt: { mach: () => ({}), text: () => 'Voller Baum, nirgends zwei gleiche Farben nebeneinander', pruef: b => { const a = alle(b); return [a.length >= b.haken.length && a.every(i => b.haken[i].nb.every(n => farbe(b, n) !== farbe(b, i))), a, '']; } },
  meister: { mach: (z, p, u) => ({ n: u.partie < 6 ? 85 : 92 }), text: w => `Ein Stück mit Güte ${w.n} oder mehr`, pruef: (b, w) => { const g = alle(b).filter(i => b.haengt[i].g >= w.n); return [g.length > 0, g.slice(0, 1), '']; } },
  form: { mach: (z, p, u) => ({ f: z.aus(u.formen.filter(f => f.schwer >= (u.partie > 5 ? 2 : 1))).id }), text: w => `${FORM[w.f].artikel === 'der' ? 'Einen' : FORM[w.f].artikel === 'die' ? 'Eine' : 'Ein'} ${FORM[w.f].name}`, pruef: (b, w) => { const g = alle(b).filter(i => b.haengt[i].f === w.f); return [g.length > 0, g, '']; } },
  kerzen: { mach: (z, p, u) => ({ c: vorlieb(p, u, z) }), text: w => `An zwei Kerzen etwas in ${FARBEN[w.c].name}`, pruef: (b, w) => { const g = alle(b).filter(i => b.haken[i].kerze && farbe(b, i) === w.c); return [g.length >= 2, g, g.length + '/2']; } },
  farben: { mach: () => ({}), text: () => 'Vier verschiedene Farben', nur: u => u.farben.length >= 4, pruef: b => { const s = {}, g = alle(b).filter(i => !s[farbe(b, i)] && (s[farbe(b, i)] = 1)); return [g.length >= 4, g, g.length + '/4']; } },
  paar: { mach: () => ({}), text: () => 'Zwei gleiche Formen nebeneinander', pruef: b => { for (const i of alle(b)) for (const n of b.haken[i].nb) if (b.haengt[n]?.f === b.haengt[i].f) return [true, [i, n], '']; return [false, [], '']; } },
  spiegel: { mach: () => ({}), text: () => 'Links wie rechts: zwei Paare aus derselben Gruppe', pruef: b => { const g = []; for (const [a, c] of b.paare) if (motiv(b, a) && motiv(b, a) === motiv(b, c)) g.push(a, c); return [g.length >= 4, g, g.length / 2 + '/2']; }, nurBaum: b => b.paare.length >= 2 },
  alt: { mach: () => ({}), text: () => 'Etwas aus der Kiste', nur: u => u.kiste > 0, pruef: b => { const g = alle(b).filter(i => b.haengt[i].h > 0); return [g.length > 0, g, '']; } },
  sauber: { mach: (z, p, u) => ({ n: u.partie < 8 ? 55 : 68 }), text: w => `Voller Baum, nichts unter Güte ${w.n}`, pruef: (b, w) => { const a = alle(b); return [a.length >= b.haken.length && a.every(i => b.haengt[i].g >= w.n), a, '']; } },
  reihe: { mach: (z, p, u) => ({ c: vorlieb(p, u, z) }), text: w => `Unterste Reihe ganz in ${FARBEN[w.c].name}`, pruef: (b, w) => { const l = unten(b); const n = l.filter(i => farbe(b, i) === w.c).length; return [n === l.length, l, n + '/' + l.length]; } },
  schwerunten: { mach: () => ({}), text: () => 'Alles Schwere in der untersten Reihe, mindestens zwei', nur: u => u.formen.filter(f => f.gewicht === 3).length >= 3, pruef: b => { const l = unten(b), s = alle(b).filter(i => FORM[b.haengt[i].f].gewicht === 3); return [s.length >= 2 && s.every(i => l.includes(i)), s, s.length + '/2']; } },
};
const vorlieb = (p, u, z) => u.farben.includes(p.farbe) ? p.farbe : z.aus(u.farben);
const ERSTE = ['motiv3', 'spitze', 'form', 'paar'];

export function neuerBaum(nr, z) {
  const kl = BAEUME[nr], haken = []; kl.forEach((r, ri) => r.forEach(([x, y]) => haken.push({ x, y, reihe: ri, nb: [], kerze: false, trag: ri === 0 ? 1 : ri === 1 ? 2 : 3 })));
  haken.forEach((a, i) => haken.forEach((b, j) => { if (i !== j && Math.hypot((a.x - b.x) * .95, (a.y - b.y) * 1.15) < .455) a.nb.push(j); }));
  const paare = []; haken.forEach((a, i) => haken.forEach((b, j) => { if (i < j && a.reihe === b.reihe && Math.abs(a.x + b.x) < .09 && Math.abs(a.x) > .08) paare.push([i, j]); }));
  for (const i of z.mische(haken.map((_, i) => i)).slice(0, haken.length < 5 ? 1 : 3)) haken[i].kerze = true;
  return { nr, haken, paare, haengt: haken.map(() => null) };
}
/** Legt ein Weihnachten an. stand: {partie, jahr, familie, kiste, letzte} */
export function neueRunde(stand, samen) {
  const z = zufall(samen), { partie, jahr, familie } = stand, m = finde(familie, familie.meister), tal = TALENTE[m.talent];
  let uk = null;
  if (partie >= 3 && z() < .88) { const frei = Object.keys(UMSTAENDE).filter(k => !(stand.letzte || []).includes(k) && (partie >= 7 || !['vorrat', 'dunkel', 'dutzend', 'brenner'].includes(k)) && (k !== 'griff' || amBaum(familie, jahr).some(p => alter(p, jahr) <= 6))); uk = z.aus(frei); }
  const u = UMSTAENDE[uk] || {};
  let farben = Object.keys(FARBEN).filter(c => FARBEN[c].ab <= jahr); if (u.farben) farben = z.mische(farben).slice(0, u.farben);
  const alleFormen = FORMEN.filter(f => f.ab <= jahr);
  // Von den bekannten Formen sind je Weihnachten acht gefragt; Neues ist immer dabei.
  const neu = alleFormen.filter(f => f.ab > jahr - 3 && jahr > START), rest = z.mische(alleFormen.filter(f => !neu.includes(f))).sort((a, b) => (Math.abs(a.schwer - schwerZiel(partie)) - Math.abs(b.schwer - schwerZiel(partie))) + z.zwischen(-1.6, 1.6));
  const formen = [...neu, ...rest].slice(0, 8);
  const baum = neuerBaum(partie === 0 ? 0 : partie === 1 ? 1 : z.ganz(partie < 5 ? 1 : 2, BAEUME.length - 1), z);
  const info = { partie, jahr, formen, farben, kiste: stand.kiste.length };
  const r = { samen, partie, jahr, umstand: uk, farben, formen: formen.map(f => f.id), baum, wuensche: [], n: 0, muster: [], muss: [], zeit: 0, opt: { ...(tal.opt || {}) }, brueche: 0, fertig: false, kistegenutzt: false, meister: m.id, katze: -1 };
  for (const k in u.opt || {}) r.opt[k] = (r.opt[k] || 1) * u.opt[k];
  if (uk === 'katze' || uk === 'griff') { const l = unten(baum); if (uk === 'katze') r.katze = z.aus(l); }
  const zahl = partie === 0 ? 0 : partie === 1 ? 1 : partie < 4 ? 2 : 3 + (u.wunsch || 0);
  const leute = z.mische(amBaum(familie, jahr).filter(p => p.id !== m.id && alter(p, jahr) >= 2)).sort((a, b) => (stand.gewuenscht || []).includes(a.id) - (stand.gewuenscht || []).includes(b.id)); const arten = new Set();
  for (let i = 0; i < zahl; i++) {
    const p = leute[i % Math.max(1, leute.length)] || m;
    const l = (partie < 3 ? ERSTE : Object.keys(WUENSCHE)).filter(k => !arten.has(k) && (!WUENSCHE[k].nur || WUENSCHE[k].nur(info)) && (!WUENSCHE[k].nurBaum || WUENSCHE[k].nurBaum(baum)) && !(farben.length < 3 && k === 'bunt') && !(arten.has('bunt') && ['kette', 'reihe'].includes(k)) && !((arten.has('kette') || arten.has('reihe')) && k === 'bunt'));
    const art = z.aus(l); arten.add(art); const w = { art, wer: p.id, ...WUENSCHE[art].mach(z, p, info) }; r.wuensche.push(w); if (w.f) r.muss.push(w.f);
  }
  if (r.muss.length) for (const f of r.muss) if (!r.formen.includes(f)) r.formen.push(f);
  r.plaetze = klemm(3 + (tal.muster || 0) + (u.muster || 0), 2, 4); if (partie === 0) r.plaetze = 2;
  r.zeit = r.zeitMax = partie === 0 ? 9999 : Math.round(baum.haken.length * 39 + 20 + (tal.zeit || 0) + (u.zeit || 0));
  while (r.muster.length < r.plaetze) zieh(r);
  return r;
}
const schwerZiel = p => klemm(1.2 + p * .13, 1, 3.6);
function zieh(r, ort = r.muster.length) {
  const z = zufall(r.samen ^ Math.imul(++r.n, 2654435761)); let f;
  if (r.partie === 0) f = ['nuss', 'apfel', 'kugel', 'ei'][(r.n - 1) % 4];
  else if (r.muss.length && (r.n >= 3 || z() < .4)) f = r.muss.shift();
  else do f = z.aus(r.formen); while (r.muster.some(m => m && m.f === f) && z() < .75);
  const s = z.ganz(1, 1e9); r.muster[ort] = { f, c: z.aus(r.farben), s, k: r.n };
}
export const NACHSCHUB = 12;
export function neueMuster(r) { if (UMSTAENDE[r.umstand]?.fest || r.zeit <= NACHSCHUB) return false; r.zeit -= NACHSCHUB; for (let i = 0; i < r.plaetze; i++) zieh(r, i); return true; }
export function musterProfil(m) { const f = FORM[m.f]; return profil(variante(f, zufall(m.s), .8)); }
export const passt = (r, o, h) => r.baum.haengt[h] == null && FORM[o.f].gewicht <= r.baum.haken[h].trag;
export function haenge(r, o, h) { if (!passt(r, o, h)) return false; r.baum.haengt[h] = o; return true; }
export function verbraucht(r, i) { zieh(r, i); }
export const voll = r => r.baum.haengt.every(Boolean);
export const freieHaken = (r, o) => r.baum.haken.map((_, i) => i).filter(i => passt(r, o, i));
export const wunschStand = (r, w) => { const [ok, h, s] = WUENSCHE[w.art].pruef(r.baum, w); return { ok, haken: h, stand: s }; };
export const wunschText = w => WUENSCHE[w.art].text(w);
export function stueckWert(r, h) {
  const o = r.baum.haengt[h]; if (!o) return 0; const f = FORM[o.f];
  let p = (12 + f.schwer * 5) * q(o.g); if (r.baum.haken[h].kerze) p *= 1.5; if (o.h) p += Math.min(15, 3 * o.h); return Math.round(p);
}
/** Bescherung: Was fällt, was zählt, wie viele Kerzen brennen am Kranz? */
export function bescherung(r) {
  const b = r.baum, gefallen = []; const f = h => { if (b.haengt[h]) { gefallen.push({ h, o: b.haengt[h] }); b.haengt[h] = null; } };
  if (r.katze >= 0 && b.haengt[r.katze] && FORM[b.haengt[r.katze].f].gewicht < 3) f(r.katze);
  if (r.umstand === 'griff') for (const h of unten(b)) if (b.haengt[h] && FORM[b.haengt[h].f].gewicht === 1) f(h);
  const stuecke = b.haken.map((_, h) => ({ h, p: stueckWert(r, h) })).filter(s => b.haengt[s.h]);
  const wuensche = r.wuensche.map(w => { const { ok, haken } = wunschStand(r, w), l = haken.filter(h => b.haengt[h]); return { ...w, ok, haken: l, p: ok ? Math.round(24 + 34 * l.reduce((s, h) => s + q(b.haengt[h].g), 0) / Math.max(1, l.length)) : 0 }; });
  let extra = 0; if (r.umstand === 'dutzend') { const n = {}; for (const o of b.haengt) if (o) n[o.f] = (n[o.f] || 0) + 1; if (Object.values(n).some(v => v >= 3)) extra = 45; }
  if (UMSTAENDE[r.umstand]?.bruch) extra -= Math.min(45, UMSTAENDE[r.umstand].bruch * r.brueche);
  const punkte = Math.max(0, stuecke.reduce((s, x) => s + x.p, 0) + wuensche.reduce((s, w) => s + w.p, 0) + extra), soll = richtwert(r);
  const stufen = kerzenAb(r.partie), kerzen = stufen.filter(g => punkte >= Math.ceil(g * soll)).length;
  r.fertig = true; return { punkte, soll, kerzen, stuecke, wuensche, gefallen, extra, grenzen: stufen.map(g => Math.ceil(g * soll)) };
}
export const richtwert = r => Math.round(r.baum.haken.length * (19 + 2.6 * schwerZiel(r.partie)) + r.wuensche.length * 54 + 12);
/** Welcher Anteil des Richtwerts für die vier Kerzen nötig ist. Die Ansprüche der Familie wachsen über gut zwanzig Weihnachten. */
export const kerzenAb = p => { const u = klemm(p / 22); return [.24 + .10 * u, .42 + .14 * u, .60 + .16 * u, .76 + .18 * u]; };
