// Spielregeln ohne Anzeige: läuft genauso im Browser wie in Node (Tests, Bots).
import { abbilden, urbilder, mondRaster, loecher, wemBei, falzGueltig } from './geo.js';

export const FASSUNG = 1;
export const GROESSEN = [
  { r: .110, platz: 9 }, { r: .094, platz: 15 }, { r: .080, platz: 23 },
  { r: .068, platz: 34 }, { r: .058, platz: 48 }, { r: .050, platz: 66 }];
export const MOND_FALZE = 42;      // 0,1 mm · 2^42 = 439.805 km, der Mond ist 384.400 km weit weg
export const RAND_FALZE = 103;     // ungefähr der Durchmesser des sichtbaren Alls
export const WEG_STUNDEN = 10, WEG_ANTEIL = .2;

export const PAPIERE = {
  schreib: { name: 'Schreib\u00adpapier', plus: '+25 % Tau', minus: '', ab: 1 },
  seide: { name: 'Seiden\u00adpapier', plus: '+1 Falz', minus: '−1 Schnitt', ab: 1 },
  pack: { name: 'Pack\u00adpapier', plus: '+2 Schnitte', minus: '−1 Falz', ab: 1 },
  samen: { name: 'Samen\u00adpapier', plus: 'dreimal so viele Keime', minus: 'halber Tau', ab: 1 },
  gold: { name: 'Gold\u00adpapier', plus: 'Kette zählt doppelt', minus: 'nur 1\u00a0Schnitt', ab: 2 },
  perga: { name: 'Perga\u00adment', plus: 'Licht sickert über den Rand', minus: 'weckt auch leichter', ab: 3 },
  alt: { name: 'Alt\u00adpapier', plus: 'die Falze von gestern bleiben drin', minus: 'nur 1 neuer Falz', ab: 4 },
  loesch: { name: 'Lösch\u00adpapier', plus: 'auch Knospen gehen auf', minus: 'und verwelken danach', ab: 5 },
  russ: { name: 'Ruß\u00adpapier', plus: 'doppelte Leuchtkraft', minus: 'keine neuen Keime', ab: 6 },
  noten: { name: 'Noten\u00adpapier', plus: 'jede Kette zählt 3 mehr', minus: '−1 Schnitt', ab: 7 }
};
export const EIGENHEITEN = {
  wind: { name: 'Drehwind', text: 'Jeden Morgen hat sich das ganze Land um ein Zwölftel gedreht. Dafür 40 % mehr Tau.' },
  eile: { name: 'Kurzer Sommer', text: 'Blüten ruhen nie, verwelken aber schon nach dem dritten Mal.' },
  karg: { name: 'Karger Boden', text: 'Nur halb so viele Keime. Jede Blüte ist doppelt so viel wert.' },
  wald: { name: 'Fuchsbau', text: 'Doppelt so viele Schläfer. Jeder, der durchschläft, gibt 8 % mehr Tau.' },
  klar: { name: 'Klare Luft', text: 'Feine Schnitte leuchten viel stärker, grobe viel schwächer.' },
  duenn: { name: 'Sprödes Papier', text: 'Ein Falz weniger, dafür zwei Schnitte mehr.' },
  weit: { name: 'Weites Land', text: 'Platz für halb so viele Pflanzen mehr, aber alles kostet 30 % mehr.' },
  blank: { name: 'Blankes Wasser', ab: 4, text: 'Es spiegelt das Licht. Je mehr davon hineinfällt, desto heller der Mond, bis doppelt.' },
  echo: { name: 'Langes Echo', ab: 5, text: 'Jeder Schnitt erbt die halbe Kette des vorigen. Die Reihenfolge zählt.' }
};
// Besondere Nächte: Alle paar Nächte ist eine anders und verlangt einen anderen Plan. Jedes Land bringt eine neue mit
export const FESTE = {
  stern: { name: 'Sternschnuppen', ab: 2, kurz: 'jeder Stern verdoppelt seinen Schnitt', text: 'Drei Sterne sind ins Land gefallen. Jeder Stern in einem Schnitt verdoppelt dessen Tau.' },
  voll: { name: 'Vollmond', ab: 3, kurz: 'große Löcher kosten kein Licht', text: 'Heute reicht das Licht für alles: So groß ein Loch auch ist, der Mond wird nie dunkler als ×1.' },
  regen: { name: 'Regennacht', ab: 4, kurz: 'alles ist wach, doppelte Saat', text: 'Der Regen hat alle Knospen geweckt, und es keimt doppelt so viel.' },
  sturm: { name: 'Sturmnacht', ab: 5, kurz: 'ein Falz ist geschenkt', text: 'Der Wind hat den Mond schon einmal gefaltet. Dieser Falz ist geschenkt.' },
  nord: { name: 'Nordlicht', ab: 6, kurz: 'Blüten wachsen zwei Stufen', text: 'Jede Blüte, die heute aufgeht, wächst gleich zwei Stufen.' },
  kranich: { name: 'Kraniche', ab: 7, kurz: 'lass die drei Gäste schlafen', text: 'Drei Kraniche rasten im Land. Wen kein Licht weckt, der lässt am Morgen eine große Blüte zurück.' }
};
export const ARTEN = {
  b: { name: 'Nachtkerze', text: 'Geht auf, wenn Licht auf sie fällt, und ruht dann eine Nacht. Jedes Mal ist sie doppelt so viel wert. Nach dem letzten Mal verwelkt sie.' },
  s: { name: 'Schläfer', text: 'Will Dunkelheit. Weckt ihn ein Schnitt, reißt dessen Kette: Seine Blüten zählen nur einfach. Der Schläfer zieht um.' },
  p: { name: 'Glimmerpilz', text: 'Will im Dunkeln stehen, aber dicht am Licht. Trifft es ihn selbst, vergeht er.' },
  z: { name: 'Zwillinge', text: 'Gehen nur auf, wenn derselbe Schnitt beide trifft. Leg sie aufeinander.' },
  g: { name: 'Glühwürmchen', text: 'Wandern jede Nacht weiter. Trifft Licht sie, gehen alle Blüten in ihrer Nähe mit auf.' },
  k: { name: 'Königin der Nacht', text: 'Geht nur auf, wenn derselbe Schnitt genug andere Blüten trifft. Die Zahl steht an ihr.' },
  f: { name: 'Nachtfalter', text: 'Sitzt morgens neben der Blüte, die zuletzt aufging. Triffst du ihn Nacht für Nacht, wird er jedes Mal doppelt so viel wert. Eine Nacht im Dunkeln, und er fängt von vorn an.' },
  u: { name: 'Zählblume', text: 'Trägt eine Zahl und geht nur auf, wenn genau der sovielte Schnitt sie trifft.' },
  n: { name: 'Nebel', text: 'Hier kommt kein Licht durch. Die Bank zieht jede Nacht weiter.' }
};
export const AUSBAU = {
  schnitt: { name: 'Schere', text: 'ein Schnitt mehr je Mond', basis: 25, mal: 7, max: 5 },
  falz: { name: 'Falzbein', text: 'ein Falz mehr je Mond', basis: 40, mal: 11, max: 5 },
  land: { name: 'Land', text: 'mehr Platz, alles wird feiner, Neues zieht ein', basis: 60, mal: 7, max: 5 },
  licht: { name: 'Mondlicht', text: '30 % mehr Tau', basis: 30, mal: 2.5, max: 99 },
  boden: { name: 'Boden', text: 'ein Keim mehr je Nacht', basis: 20, mal: 3, max: 7 },
  wurzel: { name: 'Wurzeln', text: 'Nachtkerzen gehen einmal öfter auf', basis: 300, mal: 16, max: 4 }
};

export function zufall(z) { // mulberry32, Zustand liegt im Spielstand
  return () => {
    z.rng = (z.rng + 0x6D2B79F5) | 0;
    let t = z.rng; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export function streu(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h | 0; }
const mische = (l, r) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

export function neuesSpiel(seed = 1, jetzt = 0) {
  const s = {
    v: FASSUNG, rng: seed | 0, nid: 1, tau: 0, nacht: 1, falze: 0, zeit: jetzt,
    ausbau: leererAusbau(), land: { nr: 1, eig: [], wasser: null, nacht: 1, ruhig: 0 },
    pflanzen: [], nebel: [], wunsch: [], wunschNr: 0,
    papier: 'schreib', angebot: [], tisch: { falze: [], schnitte: [], tiefe: 0, frei: 0 },
    letzte: { tau: 0, falze: [] }, album: [], gesehen: {}, best: { kette: 0, tau: 0 },
    tag: null, ende: 0, wahl: null, erbe: {}, fest: null, opt: { ton: 1, hinten: 1, ruhe: 0 }, sicher: 0
  };
  s.pflanzen.push(pflanze(s, 'b', -.42, .14), pflanze(s, 'b', .38, -.12));
  return s;
}
export const leererAusbau = () => ({ schnitt: 0, falz: 0, land: 0, licht: 0, boden: 0, wurzel: 0 });
// Was zu einer besonderen Nacht gehört, ist nur zu Gast: Sterne (x) und Kraniche (v) zählen nicht als Pflanzen
const GAST = { x: 1, v: 1 };
export const wachsend = s => s.pflanzen.reduce((n, p) => n + !GAST[p.art], 0);
export const festHeute = s => s.fest && s.fest.nacht === s.nacht && !s.tag?.offen && !s.wahl ? s.fest.art : null;
export function pflanze(s, art, x, y, mehr = {}) { return { id: s.nid++, art, x, y, lv: 0, ruht: 0, ...mehr }; }

export const eig = (s, e) => s.land.eig.includes(e);
export const radius = s => GROESSEN[s.ausbau.land].r;
export const platz = s => Math.round(GROESSEN[s.ausbau.land].platz * (eig(s, 'weit') ? 1.5 : 1));
export const maxStufe = s => eig(s, 'eile') ? 3 : 5 + s.ausbau.wurzel;
export function falzeFrei(s) {
  if (s.tag?.offen) return 4;
  if (s.nacht === 1) return 1;
  const p = s.papier;
  const wind = festHeute(s) === 'sturm' && s.fest.falz ? 1 : 0;
  if (p === 'alt') return s.letzte.falze.length + 1 + wind;
  return Math.max(1, 2 + s.ausbau.falz + (p === 'seide') - (p === 'pack') - eig(s, 'duenn')) + wind;
}
export function schnitteFrei(s) {
  if (s.tag?.offen) return 3;
  if (s.nacht === 1) return 1;
  const p = s.papier;
  if (p === 'gold') return 1;
  return Math.max(1, 2 + s.ausbau.schnitt - (p === 'seide') - (p === 'noten') + 2 * (p === 'pack') + 2 * eig(s, 'duenn'));
}
// Was man mitgebracht hat, verteuert nichts: Der Preis zählt nur, was hier gekauft ist
export const kosten = (s, a) => Math.round(AUSBAU[a].basis * AUSBAU[a].mal ** Math.max(0, s.ausbau[a] - (s.erbe?.[a] || 0)) * 3 ** (s.land.nr - 1) * (eig(s, 'weit') ? 1.3 : 1));
// Für die Anzeige „jetzt, danach“: was eine Stufe bewirkt, gerechnet mit Schreibpapier. Liest nur.
export function ausbauWert(s, a, stufe = s.ausbau[a]) {
  const t = { ...s, tag: null, nacht: Math.max(2, s.nacht), papier: 'schreib', ausbau: { ...s.ausbau, [a]: stufe } };
  if (a === 'schnitt') return schnitteFrei(t); if (a === 'falz') return falzeFrei(t); if (a === 'land') return platz(t);
  if (a === 'licht') return 1.3 ** stufe; if (a === 'boden') return keime(s, stufe);
  return maxStufe(t);
}
// Karger Boden gibt die Hälfte. Bleibt ein halber Keim übrig, geht er jede zweite Nacht auf, damit jede Stufe etwas bringt
const keime = (s, stufe = s.ausbau.boden) => eig(s, 'karg') ? 2 + stufe / 2 : 3 + stufe;
export const blattFaktor = s => 1.2 ** s.falze;
export function kaufen(s, a) {
  const k = kosten(s, a);
  if (s.ausbau[a] >= AUSBAU[a].max || s.tau < k) return false;
  s.tau -= k; s.ausbau[a]++;
  if (a === 'land') landWaechst(s);
  return wuenschePruefen(s, null); // ein Kauf kann einen Wunsch erfüllen, etwa mehr Pflanzen im Land
}
export function wert(s, p) {
  const k = eig(s, 'karg') ? 2 : 1;
  if (p.art === 'b') return k * 2 ** p.lv;
  if (p.art === 'f') return k * 4 * 2 ** Math.min(p.lv, 6);
  return k * ({ p: 3, z: 6, k: 40, g: 1, u: 12 }[p.art] || 0) * (1 + s.ausbau.land * .5);
}

// ---- Wasser: der gewählte alte Mond wird zur Landkarte ----
export function wasserKarte(mond) {
  if (!mond) return null;
  const r = mondRaster(mond, 96); let auf = 0, da = 0;
  for (const w of r.wem) { if (w > -2) da++; if (w >= 0) auf++; }
  const um = auf > da * .45; // mehr Loch als Papier: dann ist das Loch das Land
  const k = new Uint8Array(96 * 96);
  for (let i = 0; i < k.length; i++) k[i] = r.wem[i] === -2 ? 0 : (r.wem[i] >= 0) !== um ? 1 : 0;
  k.um = um; return k;
}
let wkM = null, wkK = null;
export function wasser(s) { const m = s.tag?.offen ? null : s.land.wasser; if (m !== wkM) { wkM = m; wkK = wasserKarte(m); } return wkK; }
export const imWasser = (k, x, y) => !!k && k[Math.min(95, Math.floor((y + 1) * 48)) * 96 + Math.min(95, Math.floor((x + 1) * 48))] === 1;

const TIERE = 'skfv';
function platzFinden(s, r, abst = 2.3, versuche = 60, gross = false) {
  const w = wasser(s), rp = radius(s);
  for (let i = 0; i < versuche; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (1 - rp * 1.6), x = Math.cos(a) * d, y = Math.sin(a) * d;
    if (imWasser(w, x, y)) continue;
    const ab = i > versuche * .7 ? abst * .7 : abst;
    if (gross && i < versuche * .6 && s.pflanzen.some(p => TIERE.includes(p.art) && Math.hypot(p.x - x, (p.y - y) * .62) < 4.4 * rp)) continue; // nachts schaut man schräg aufs Land: Tiere stünden sonst hintereinander
    if (s.pflanzen.every(p => Math.hypot(p.x - x, p.y - y) > ab * rp)) return [x, y];
  }
  return null;
}
export const zaehl = (s, art) => s.pflanzen.reduce((n, p) => n + (p.art === art), 0);
const bluehend = s => s.pflanzen.filter(p => p.art === 'b' || p.art === 'z').length;
function dazu(s, r, art, mehr) { const q = platzFinden(s, r, 2.3, 60, TIERE.includes(art)); if (q) s.pflanzen.push(pflanze(s, art, q[0], q[1], mehr)); return !!q; }
const SCHLAEFER = [0, 1, 2, 3, 5, 7];
function bewohner(s, r) { // hält Schläfer, Glühwürmchen, Königin und Nebel auf Soll
  const g = s.ausbau.land, l = s.land.nr;
  while (zaehl(s, 's') < SCHLAEFER[g] * (eig(s, 'wald') ? 2 : 1)) if (!dazu(s, r, 's')) break;
  if (l >= 4 && g >= 1) while (zaehl(s, 'g') < Math.ceil(g / 2)) if (!dazu(s, r, 'g', { w: r() * 6.283 })) break;
  if (l >= 5 && g >= 2 && !zaehl(s, 'k') && r() < .5) dazu(s, r, 'k', { braucht: 4 + g * 2 });
  if (l >= 7 && g >= 1) while (zaehl(s, 'f') < (g >= 3 ? 2 : 1)) if (!dazu(s, r, 'f')) break;
  if (l >= 8 && g >= 1) while (zaehl(s, 'u') < 1 + Math.floor(g / 2)) if (!dazu(s, r, 'u', { nr: 1 + Math.floor(r() * 3) })) break;
  if (l >= 6 && g >= 1) while (s.nebel.length < Math.ceil(g / 2)) { const a = r() * 6.283; s.nebel.push({ x: Math.cos(a) * .5, y: Math.sin(a) * .5, r: .2, w: r() * 6.283 }); }
}
function landWaechst(s) {
  const r = zufall(s);
  for (let i = 0; i < 3 + s.ausbau.land; i++) if (wachsend(s) < platz(s)) dazu(s, r, 'b');
  bewohner(s, r);
}

// ---- Der Mond scheint ----
export const PROBEN = [[0, 0]]; for (let i = 0; i < 8; i++) PROBEN.push([.5 * Math.cos(i * .785), .5 * Math.sin(i * .785)]); for (let i = 0; i < 12; i++) PROBEN.push([.92 * Math.cos(i * .5236), .92 * Math.sin(i * .5236)]);
const imNebel = (s, x, y) => s.nebel.some(n => Math.hypot(n.x - x, n.y - y) < n.r);
export function scheinen(s, mond, N = 160) {
  const raster = mondRaster(mond, N), rp = radius(s), karte = wasser(s), papier = mond.papier || 'schreib';
  let auf = 0, da = 0, leer = 0, nass = 0; const leere = [];
  const nah = s.pflanzen.filter(p => p.art !== 's');
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const w = raster.wem[j * N + i]; if (w === -2) continue; da++;
    if (w < 0) continue;
    const x = -1 + (i + .5) * 2 / N, y = -1 + (j + .5) * 2 / N;
    if (imWasser(karte, x, y)) { nass++; continue; }
    auf++;
    if (x * x + y * y < (1 - rp) ** 2 && !imNebel(s, x, y) && nah.every(p => (p.x - x) ** 2 + (p.y - y) ** 2 > (1.9 * rp) ** 2)) { leer++; if ((i * 7 + j * 13) % 5 === 0) leere.push([x, y, w]); }
  }
  const offen = auf / da, klar = eig(s, 'klar'), fest = festHeute(s);
  // Das Mondlicht ist immer gleich viel: Je mehr offen ist, desto dünner verteilt es sich
  const hell = Math.max(fest === 'voll' ? 1 : 0, Math.min(klar ? 5 : 3, (.1 / Math.max(offen, .002)) ** (klar ? 1.5 : 1))) * (papier === 'russ' ? 2 : 1) * (eig(s, 'blank') ? 1 + Math.min(1, nass / da * 8) : 1);
  const schnitte = mond.schnitte.map(() => ({ treffer: [], geweckt: [], summe: 0, kette: 0, tau: 0, sterne: [] }));
  const status = {}; // je Pflanze: wie es ihr erging
  const sicker = papier === 'perga' ? 1.55 : 1;
  const messen = (p, f = 1) => { // Anteil im Licht und welcher Schnitt
    const z = {}; let n = 0;
    for (const o of PROBEN) {
      const x = p.x + o[0] * rp * f, y = p.y + o[1] * rp * f;
      if (imNebel(s, x, y)) continue;
      const w = wemBei(raster, x, y);
      if (w >= 0) { n++; z[w] = (z[w] || 0) + 1; }
    }
    let b = -1, bn = 0; for (const k in z) if (z[k] > bn) { bn = z[k]; b = +k; }
    return [n / PROBEN.length, b];
  };
  const licht = new Map();
  for (const p of s.pflanzen) {
    let [a, c] = messen(p);
    if (sicker > 1) { const m = messen(p, sicker); if (m[0] >= .3) { a = Math.max(a, .5); if (c < 0) c = m[1]; } }
    licht.set(p, [a, c]);
  }
  const auchZu = papier === 'loesch';
  const kann = p => auchZu || p.ruht <= 0;
  const getroffen = new Map();
  const treffe = (p, c, st) => { getroffen.set(p, c); schnitte[c].treffer.push(p.id); status[p.id] = st; };
  for (const p of s.pflanzen) {
    const [a, c] = licht.get(p);
    if (p.art === 's') { if (a >= .35) { schnitte[c].geweckt.push(p.id); status[p.id] = 'geweckt'; } else status[p.id] = 'schlaeft'; }
    else if (p.art === 'x') { if (a >= .5) { schnitte[c].sterne.push(p.id); status[p.id] = 'auf'; } else status[p.id] = 'dunkel'; }
    else if (p.art === 'v') status[p.id] = a >= .35 ? 'geweckt' : 'schlaeft';
    else if (p.art === 'b') { if (a >= .5) { if (kann(p)) treffe(p, c, 'auf'); else status[p.id] = 'zu'; } else status[p.id] = a > .12 ? 'knapp' : 'dunkel'; }
    else if (p.art === 'g' || p.art === 'f') { if (a >= .5) treffe(p, c, 'auf'); else status[p.id] = 'dunkel'; }
    else if (p.art === 'u') { if (a < .5) status[p.id] = 'dunkel'; else if (!kann(p)) status[p.id] = 'zu'; else if (c + 1 === p.nr) treffe(p, c, 'auf'); else status[p.id] = 'falsch'; }
    else if (p.art === 'p') {
      if (a >= .5) { status[p.id] = 'verbrannt'; continue; }
      const z = {}; for (let i = 0; i < 16; i++) { const w = wemBei(raster, p.x + Math.cos(i * .3927) * rp * 2.1, p.y + Math.sin(i * .3927) * rp * 2.1); if (w >= 0) z[w] = (z[w] || 0) + 1; }
      let b = -1, bn = 0; for (const k in z) if (z[k] > bn) { bn = z[k]; b = +k; }
      if (b >= 0 && kann(p)) treffe(p, b, 'auf'); else status[p.id] = 'dunkel';
    }
  }
  for (const g of s.pflanzen) if (g.art === 'g' && getroffen.has(g)) for (const p of s.pflanzen)
    if ((p.art === 'b') && !getroffen.has(p) && kann(p) && Math.hypot(p.x - g.x, p.y - g.y) < .24) treffe(p, getroffen.get(g), 'mit');
  const paare = {}; let zwillinge = 0;
  for (const p of s.pflanzen) if (p.art === 'z') (paare[p.paar] ||= []).push(p);
  for (const k in paare) {
    const [a, b] = paare[k];
    if (!b) continue;
    const la = licht.get(a), lb = licht.get(b);
    if (la[0] >= .5 && lb[0] >= .5 && la[1] === lb[1] && kann(a)) { treffe(a, la[1], 'auf'); treffe(b, lb[1], 'auf'); zwillinge++; }
    else for (const p of [a, b]) status[p.id] = licht.get(p)[0] >= .5 ? (kann(p) ? 'allein' : 'zu') : 'dunkel';
  }
  for (const p of s.pflanzen) if (p.art === 'k') {
    const [a, c] = licht.get(p);
    if (a >= .5 && schnitte[c].treffer.length >= p.braucht) treffe(p, c, 'auf'); else status[p.id] = a >= .5 ? 'wenig' : 'dunkel';
  }
  const nachId = new Map(s.pflanzen.map(p => [p.id, p]));
  const mal = hell * (s.tag?.offen ? 1 : 1.3 ** s.ausbau.licht * blattFaktor(s))
    * ({ schreib: 1.25, samen: .5 }[papier] || 1) * (eig(s, 'wind') ? 1.4 : 1)
    * (eig(s, 'wald') ? 1.08 ** s.pflanzen.filter(p => p.art === 's' && status[p.id] === 'schlaeft').length : 1);
  let tau = 0, blueten = 0, kette = 0, erbe = 0;
  for (const c of schnitte) {
    c.summe = c.treffer.reduce((n, id) => n + wert(s, nachId.get(id)), 0);
    c.kette = c.geweckt.length ? Math.min(1, c.treffer.length) : c.treffer.length * (papier === 'gold' ? 2 : 1) + (papier === 'noten' && c.treffer.length ? 3 : 0) + (c.treffer.length ? erbe : 0);
    if (eig(s, 'echo')) erbe = Math.floor(c.kette / 2);
    c.tau = c.summe * c.kette * 2 ** c.sterne.length * mal; tau += c.tau; blueten += c.treffer.length;
    if (!c.geweckt.length) kette = Math.max(kette, c.treffer.length);
  }
  const pilz = new Set(s.pflanzen.filter(p => p.art === "p").map(p => p.id)), koenigin = s.pflanzen.some(p => p.art === "k" && status[p.id] === "auf");
  const zaehl = new Set(s.pflanzen.filter(p => p.art === 'u').map(p => p.id));
  return { fest, paare: zwillinge, pilz, zaehl, koenigin, raster, offen, hell, mal, schnitte, status, tau: Math.round(tau), blueten, kette, leer: leer / da, leere, geweckt: schnitte.reduce((n, c) => n + c.geweckt.length, 0) };
}

// So viele Keime weckt das Licht auf leerem Boden, wenn sie Platz finden
const keimzahl = (s, papier, e) => papier === 'russ' ? 0 : Math.round(Math.floor(keime(s) + s.nacht % 2 / 2) * (papier === 'samen' ? 3 : 1) * (e.fest === 'regen' ? 2 : 1) * Math.min(1, e.leer / .035));
// Warum unter diesem Schnitt nichts keimen kann. Leer, wenn doch
export function keimtNicht(s, papier, e, nr) {
  if (s.tag?.offen) return 'Heute keimt nichts nach'; if (papier === 'russ') return 'Auf Rußpapier keimt nichts'; if (!e.leere.some(q => q[2] === nr)) return 'Hier ist kein freier Boden';
  return !keimzahl(s, papier, e) ? 'Für Keime zu wenig Licht' : wachsend(s) >= platz(s) ? 'Das Land ist voll' : '';
}
// Wie viele Keime passen und wo: Jeder Keim geht unter allen Abbildern seines Schnitts auf
function saeen(s, mond, e, r) {
  let menge = keimzahl(s, mond.papier, e); if (!menge) return [];
  const rp = radius(s), karte = wasser(s), neu = [];
  let versuche = 0;
  while (menge > 0 && e.leere.length && versuche++ < 80 && wachsend(s) < platz(s)) {
    const [x, y, c] = e.leere[Math.floor(r() * e.leere.length)], t = mond.schnitte[c].tiefe;
    const q = abbilden(mond.falze, [x, y], 0, t), orte = mische(urbilder(mond.falze, q, t), r);
    for (const o of orte) {
      if (menge <= 0 || wachsend(s) >= platz(s)) break;
      if (o[0] ** 2 + o[1] ** 2 > (1 - rp) ** 2 || imWasser(karte, o[0], o[1]) || !s.pflanzen.every(p => Math.hypot(p.x - o[0], p.y - o[1]) > 1.9 * rp)) continue;
      const p = pflanze(s, 'b', o[0], o[1], { neu: 1 }); s.pflanzen.push(p); neu.push(p.id); menge--;
    }
  }
  return neu;
}

export function aufhaengen(s, jetzt = s.zeit) {
  const t = s.tisch;
  const mond = { falze: t.falze.slice(), schnitte: t.schnitte.map(c => ({ poly: c.poly, tiefe: c.tiefe })), papier: s.papier };
  if (s.tag?.offen) return tagAbschliessen(s, mond);
  const davor = { fest: s.fest && { ...s.fest }, letzte: s.letzte }; // damit sich die Nacht noch einmal stellen lässt
  const r = zufall(s), e = scheinen(s, mond), rp = radius(s);
  const vorher = s.pflanzen.map(p => ({ ...p })), nebelVorher = s.nebel.map(n => ({ ...n }));
  s.tau += e.tau;
  for (const p of s.pflanzen) p.neu = 0;
  const traf = new Set(e.schnitte.flatMap(c => c.treffer));
  const weg = new Set(); let verwelkt = 0;
  for (const p of s.pflanzen) {
    if (p.ruht > 0) p.ruht--;
    if (traf.has(p.id)) {
      if (p.art === 'b') { p.lv += e.fest === 'nord' ? 2 : 1; p.ruht = eig(s, 'eile') ? 0 : 1; if (p.lv >= maxStufe(s) || mond.papier === 'loesch') { weg.add(p.id); verwelkt++; } }
      if (p.art === 'z') { p.lv++; p.ruht = 1; if (p.lv >= 3) weg.add(p.id); }
      if (p.art === 'p') { p.lv++; if (p.lv >= 4) weg.add(p.id); }
      if (p.art === 'k') weg.add(p.id);
      if (p.art === 'f') p.lv++;
      if (p.art === 'u') { p.lv++; p.ruht = 1; if (p.lv >= 3) weg.add(p.id); else p.nr = 1 + p.nr % 3; }
    }
    if (e.status[p.id] === 'verbrannt' || GAST[p.art]) weg.add(p.id);
  }
  s.pflanzen = s.pflanzen.filter(p => !weg.has(p.id));
  const gaben = vorher.filter(p => p.art === 'v' && e.status[p.id] === 'schlaeft').map(p => pflanze(s, 'b', p.x, p.y, { lv: 3, neu: 1 })); s.pflanzen.push(...gaben);
  for (const p of s.pflanzen) if (e.status[p.id] === 'geweckt') { const q = platzFinden({ ...s, pflanzen: s.pflanzen.filter(o => o !== p) }, r, 2.3, 60, true); if (q) { p.x = q[0]; p.y = q[1]; } }
  for (const p of s.pflanzen) if (p.art === 'f' && !traf.has(p.id)) p.lv = 0;
  falterSetzen(s, vorher, e, r);
  const neu = [...gaben.map(p => p.id), ...saeen(s, mond, e, r)];
  // Pilze kommen am Rand des Lichts
  if (s.land.nr >= 2) {
    const soll = 1 + Math.ceil(s.ausbau.land * 1.5), karte = wasser(s);
    for (let i = 0, n = 0; i < 60 && n < 2 && zaehl(s, 'p') < soll; i++) {
      const q = platzFinden(s, r, 2, 4); if (!q) continue;
      if (wemBei(e.raster, q[0], q[1]) === -1 && !imWasser(karte, q[0], q[1])) for (let k = 0; k < 8; k++) if (wemBei(e.raster, q[0] + Math.cos(k * .785) * rp * 2.4, q[1] + Math.sin(k * .785) * rp * 2.4) >= 0) { s.pflanzen.push(pflanze(s, 'p', q[0], q[1], { neu: 1 })); n++; break; }
    }
  }
  if (s.land.nr >= 3 && zaehl(s, 'z') < 2 * Math.ceil(s.ausbau.land / 2) && r() < .6) {
    const paar = s.nid; if (dazu(s, r, 'z', { paar, neu: 1 }) && !dazu(s, r, 'z', { paar, neu: 1 })) s.pflanzen.pop();
  }
  if (bluehend(s) < platz(s) * .5) dazu(s, r, 'b', { neu: 1 });
  for (let i = 0; i < 4 && s.pflanzen.filter(p => p.art === 'b' && !p.ruht).length < 2; i++) if (!dazu(s, r, 'b', { neu: 1 })) break;
  bewohner(s, r);
  for (const p of s.pflanzen) if (p.art === 'g') wandern(s, p, .3, r);
  for (const n of s.nebel) wandern(s, n, .35, r);
  if (eig(s, 'wind')) { const c = Math.cos(Math.PI / 6), n = Math.sin(Math.PI / 6); for (const p of [...s.pflanzen, ...s.nebel]) [p.x, p.y] = [p.x * c - p.y * n, p.x * n + p.y * c]; }
  s.land.ruhig = e.geweckt || e.blueten < 3 ? 0 : s.land.ruhig + 1;
  s.letzte = { tau: e.tau, falze: mond.falze };
  s.best.kette = Math.max(s.best.kette, e.kette); s.best.tau = Math.max(s.best.tau, e.tau);
  if (mond.schnitte.length) {
    s.album.push({ ...mond, nacht: s.nacht, land: s.land.nr, tau: e.tau, kette: e.kette, lieb: 0, ...(e.fest && { fest: e.fest }) });
    while (s.album.length > ALBUM) albumLichten(s);
  }
  if (s.nacht === 1) for (let i = 0; i < 4; i++) dazu(s, r, 'b', { neu: 1 });
  s.nacht++; s.land.nacht++; s.zeit = jetzt;
  if (s.nacht === 4) neueWuensche(s);
  const erfuellt = wuenschePruefen(s, e);
  if (!s.wahl) { if (!s.fest || s.fest.nacht < s.nacht) festPlanen(s, r); if (s.fest?.nacht === s.nacht) festBeginnen(s, r); }
  s.papier = 'schreib'; s.angebot = papiereZiehen(s, r); tischLeeren(s);
  return { ...e, mond, vorher, nebelVorher, davor, neu, gaben: gaben.length, verwelkt, erfuellt };
}
// ---- Besondere Nächte ----
// In wie vielen Nächten die nächste kommt, sobald man es wissen darf
export const festBald = s => { const n = s.fest && !s.tag?.offen && !s.wahl ? s.fest.nacht - s.nacht : 0; return n === 1 || n === 2 ? n : 0; };
export const festeAb = s => Object.keys(FESTE).filter(f => FESTE[f].ab <= s.land.nr);
function festPlanen(s, r, erste) { // was noch nie da war, kommt zuerst
  const da = s.fest?.da || [], alle = festeAb(s); if (!alle.length) return void (s.fest = null);
  const neu = alle.find(f => !da.includes(f)), rest = alle.filter(f => f !== s.fest?.art), art = neu || (rest.length ? rest : alle)[Math.floor(r() * (rest.length || 1))];
  s.fest = { art, nacht: s.nacht + (erste ? 3 : 4) + Math.floor(r() * 2), da };
}
function festBeginnen(s, r) {
  const { art, da } = s.fest; if (!da.includes(art)) da.push(art);
  if (art === 'regen') for (const p of s.pflanzen) p.ruht = 0;
  if (art === 'stern' || art === 'kranich') for (let i = 0; i < 3; i++) { const q = platzFinden(s, r, 2.2, 60, true) || platzFinden(s, r, 1.6); if (q) s.pflanzen.push(pflanze(s, art === 'stern' ? 'x' : 'v', q[0], q[1])); }
  if (art === 'sturm') { const a = r() * 6.283; s.fest.falz = { nx: Math.cos(a), ny: Math.sin(a), d: .06 + r() * .3 }; }
}
const umlauf = p => (Math.atan2(p.y, p.x) / (Math.PI * 2) + 1.25) % 1;
function falterSetzen(s, vorher, e, r) { // Falter setzen sich neben die Blüten, die in der Runde der Spieluhr zuletzt aufgingen, und nicht auf einen Fuchs
  const falter = s.pflanzen.filter(p => p.art === 'f'); if (!falter.length) return;
  const auf = vorher.filter(p => p.art !== 'f' && ['auf', 'mit'].includes(e.status[p.id])).sort((a, b) => umlauf(b) - umlauf(a)), rp = radius(s), karte = wasser(s);
  falter.forEach((f, i) => { const b = auf[i]; if (!b) return; for (let k = 0; k < 24; k++) { const a = r() * 6.283, d = rp * (2.1 + k * .06), x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d; if (x * x + y * y > (1 - rp) ** 2 || imWasser(karte, x, y) || s.pflanzen.some(p => p !== f && Math.hypot(p.x - x, p.y - y) < rp * (p.art === 's' && k < 16 ? 3.4 : 1.7))) continue; f.x = x; f.y = y; return; } });
}
function wandern(s, p, w, r) {
  p.w += (r() - .5) * .9; let x = p.x + Math.cos(p.w) * w, y = p.y + Math.sin(p.w) * w;
  if (Math.hypot(x, y) > .82) { p.w = Math.atan2(-p.y, -p.x) + (r() - .5); x = p.x + Math.cos(p.w) * w; y = p.y + Math.sin(p.w) * w; }
  const d = Math.hypot(x, y); if (d > .85) { x *= .85 / d; y *= .85 / d; }
  p.x = x; p.y = y;
}
export const papiereAb = s => Object.keys(PAPIERE).filter(k => PAPIERE[k].ab <= s.land.nr || s.falze >= MOND_FALZE);
function papiereZiehen(s, r) { return s.nacht < 6 ? [] : mische(papiereAb(s), r).slice(0, 3); }
export function papierWaehlen(s, p) { if (!s.angebot.includes(p) || s.tisch.falze.length > s.tisch.frei || s.tisch.schnitte.length) return false; s.papier = p; tischLeeren(s); return true; }
export function tischLeeren(s) {
  const alt = s.papier === 'alt' && !s.tag?.offen ? s.letzte.falze.slice() : [];
  if (festHeute(s) === 'sturm' && s.fest.falz && falzGueltig(alt, s.fest.falz)) alt.push(s.fest.falz);
  s.tisch = { falze: alt, schnitte: [], tiefe: alt.length, frei: alt.length };
}
// Tisch-Züge
export function falten(s, f) { const t = s.tisch; if (t.schnitte.length || t.falze.length >= falzeFrei(s)) return false; t.falze.push(f); t.tiefe = t.falze.length; return true; }
export function schneiden(s, poly) { const t = s.tisch; if (t.schnitte.length >= schnitteFrei(s)) return false; t.schnitte.push({ poly, tiefe: t.tiefe }); return true; }
export function aufklappen(s) { const t = s.tisch; if (!t.tiefe) return false; t.tiefe--; if (!t.schnitte.length) { t.falze.pop(); t.frei = Math.min(t.frei, t.falze.length); } return true; }

// ---- Wünsche: jeder erfüllte ist ein Falz im großen Blatt ----
const rund = x => { if (x < 20) return Math.round(x); const p = 10 ** (Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
export function neueWuensche(s) {
  const r = zufall(s), l = s.land.nr, k = 3 ** (l - 1), h = Math.min(1 + (l - 1) * .09, 1.9);
  const n = x => Math.round(x * h);
  const alle = [
    { art: 'kette', ziel: n(8) }, { art: 'nacht', ziel: rund(450 * k * h) }, { art: 'garten', ziel: Math.min(56, n(20)) },
    { art: 'ruhig', ziel: Math.min(5, 2 + Math.floor((l + 1) / 3)) }, { art: 'einer', ziel: rund(320 * k * h) },
    { art: 'fein', ziel: n(6) }, { art: 'spitze', ziel: Math.min(40, n(12)) }
  ];
  if (l >= 2) alle.push({ art: 'pilze', ziel: Math.min(6, 2 + Math.floor(l / 2)) });
  if (l >= 3) alle.push({ art: 'zwilling', ziel: Math.min(3, 1 + Math.floor(l / 4)) });
  if (l >= 4) alle.push({ art: 'schwarm', ziel: Math.min(8, 1 + l - 3) });
  if (l >= 5) alle.push({ art: 'koenigin', ziel: 1 });
  if (l >= 7) alle.push({ art: 'falter', ziel: 3 });
  if (l >= 8) alle.push({ art: 'zaehl', ziel: 2 });
  // Kette und Garten führen in jedes Land ein, der Rest wird gemischt, sortiert wird nach Schwere
  s.wunsch = l === 1
    ? [{ art: 'kette', ziel: 4 }, { art: 'garten', ziel: 12 }, { art: 'nacht', ziel: 120 }, { art: 'ruhig', ziel: 2 }, { art: 'spitze', ziel: 10 }, { art: 'einer', ziel: 200 }]
    : mische(alle, r);
  // Was in diesem Land neu ist, steht von Anfang an unter den ersten drei
  const erst = s.wunsch.findIndex(w => w.art === NEUER_WUNSCH[l]); if (erst > 2) s.wunsch.splice(2, 0, ...s.wunsch.splice(erst, 1)); s.wunsch = s.wunsch.slice(0, 8);
  // Der erste Wunsch in einem neuen Land geht schnell auf
  if (l > 2) { const w = s.wunsch.find(w => LEICHT[w.art]); s.wunsch.splice(s.wunsch.indexOf(w), 1); w.ziel = w.ziel >= 100 ? rund(w.ziel * LEICHT[w.art]) : Math.max(2, Math.round(w.ziel * LEICHT[w.art])); s.wunsch.unshift(w); }
  s.wunsch.push({ art: 'land', ziel: rund((l === 1 ? 3600 : 36000) * k * h) });
  for (const w of s.wunsch) { w.ok = 0; w.ist = 0; }
}
const LEICHT = { kette: .55, nacht: .3, garten: .55, einer: .3, spitze: .55 };
const NEUER_WUNSCH = { 2: 'pilze', 3: 'zwilling', 4: 'schwarm', 5: 'koenigin', 7: 'falter', 8: 'zaehl' };
const viele = (z, eins, mehr, ein = 'Eine') => z === 1 ? `${ein} ${eins}` : `${z} ${mehr}`;
export const WUNSCHTEXT = {
  kette: z => `${viele(z, 'Blüte', 'Blüten')} mit einem einzigen Schnitt`, nacht: z => `${zahl(z)} Tau in einer Nacht`,
  garten: z => `${z} Pflanzen wachsen gleichzeitig`, ruhig: z => z === 1 ? 'Eine Nacht lang blüht es, und kein Schläfer wacht auf' : `${z} Nächte in Folge blüht es, und kein Schläfer wacht auf`,
  einer: z => `${zahl(z)} Tau mit nur einem Schnitt im Mond`, fein: z => `${viele(z, 'Blüte', 'Blüten')} bei Leuchtkraft ×2 oder mehr`,
  spitze: z => `Ein Mond mit ${z} Löchern`, pilze: z => `${viele(z, 'Glimmerpilz', 'Glimmerpilze', 'Ein')} in einer Nacht`,
  zwilling: z => z === 1 ? 'Ein Zwillingspaar geht gemeinsam auf' : `${z} Zwillingspaare in einer Nacht`,
  schwarm: z => `${viele(z, 'Blüte', 'Blüten')} von Glühwürmchen mitgeweckt`, koenigin: () => 'Die Königin der Nacht blüht',
  falter: z => z === 1 ? 'Einen Nachtfalter treffen' : `Einen Nachtfalter ${z} Nächte in Folge treffen`, zaehl: z => `${viele(z, 'Zählblume', 'Zählblumen')} in einer Nacht`,
  land: z => `Große Nacht: ${zahl(z)} Tau auf einmal`
};
// Dieselben Wünsche in einer Zeile, für kleine Bildschirme. Ganz stehen sie auf der Karte „Das große Blatt“
export const WUNSCHKURZ = {
  kette: z => `${viele(z, 'Blüte', 'Blüten')}, ein Schnitt`, nacht: z => `${zahl(z)} Tau in einer Nacht`, garten: z => `${z} Pflanzen im Land`, ruhig: z => z === 1 ? 'Eine Nacht niemanden wecken' : `${z} Nächte niemanden wecken`,
  einer: z => `${zahl(z)} Tau, ein Schnitt`, fein: z => `${viele(z, 'Blüte', 'Blüten')}, Leuchtkraft ×2`, spitze: z => `${z} Löcher im Mond`, pilze: z => `${viele(z, 'Pilz', 'Pilze', 'Ein')} in einer Nacht`,
  zwilling: z => z === 1 ? 'Ein Zwillingspaar blüht' : `${z} Zwillingspaare`, schwarm: z => `Glühwürmchen wecken ${z === 1 ? 'eine' : z}`, koenigin: () => 'Die Königin blüht', falter: z => z === 1 ? 'Einen Falter treffen' : `Falter ${z} Nächte in Folge`, zaehl: z => `${viele(z, 'Zählblume', 'Zählblumen')} in einer Nacht`,
  land: z => `Große Nacht: ${zahl(z)} Tau`
};
// Fünf Wünsche reichen, dann kommt die Große Nacht. Wer an einem hängt, nimmt einen anderen.
export const WUENSCHE_JE_LAND = 5;
// Wer an der Großen Nacht hängt, dem kommt sie ab der vierten Nacht entgegen
export const NACHLASS = .88;
// Der Garten zählt immer. Ruhige Nächte zählen, seit der Wunsch auf der Liste steht: ab merkt sich, wie viele es da schon waren
const ruhige = (s, w) => { if (w.ab === undefined) w.ab = w.ist ? 0 : s.land.ruhig; if (s.land.ruhig < w.ab) w.ab = 0; return s.land.ruhig - w.ab; };
const laufend = (s, w) => { if (w.art === 'garten') w.ist = wachsend(s); else if (w.art === 'ruhig') w.ist = ruhige(s, w); return w; };
export function offeneWuensche(s) {
  if (s.wunsch.filter(w => w.ok).length < WUENSCHE_JE_LAND) {
    const fremd = w => w.art === 'ruhig' && s.land.nr === 1 && !s.pflanzen.some(p => p.art === 's'); // vom Schläfer ist erst die Rede, wenn es einen gibt
    return s.wunsch.filter(w => !w.ok && w.art !== 'land').sort((a, b) => fremd(a) - fremd(b)).slice(0, 3).map(w => laufend(s, w));
  }
  return s.wunsch.filter(w => !w.ok && w.art === 'land');
}
export function wuenschePruefen(s, e) {
  const fertig = [];
  if (!s.wunsch.length || s.wahl) return fertig;
  const voll = s.wunsch.filter(w => !w.ok && w.art === 'ruhig' && w.ist >= w.ziel); // aus einem älteren Stand: war schon geschafft, ohne gefeiert zu sein
  const offen = offeneWuensche(s);
  for (const w of offen) {
    if (s.wunsch.filter(x => x.ok).length >= WUENSCHE_JE_LAND && w.art !== 'land') break;
    let v = 0;
    if (w.art === 'garten') v = wachsend(s);
    else if (w.art === 'ruhig') v = voll.includes(w) ? w.ziel : ruhige(s, w);
    else if (!e) continue;
    else if (w.art === 'kette') v = e.kette;
    else if (w.art === 'nacht' || w.art === 'land') v = e.tau;
    else if (w.art === 'einer') v = e.schnitte.length === 1 ? e.tau : 0;
    else if (w.art === 'fein') v = e.hell >= 2 ? e.blueten : 0;
    else if (w.art === 'spitze') v = loecher(e.raster).length;
    else if (w.art === 'pilze') v = e.schnitte.reduce((n, c) => n + c.treffer.filter(id => e.status[id] === 'auf' && e.pilz?.has(id)).length, 0);
    else if (w.art === 'zwilling') v = e.paare || 0;
    else if (w.art === 'schwarm') v = Object.values(e.status).filter(x => x === 'mit').length;
    else if (w.art === 'koenigin') v = e.koenigin ? 1 : 0;
    else if (w.art === 'falter') v = Math.max(0, ...s.pflanzen.filter(p => p.art === 'f').map(p => p.lv));
    else if (w.art === 'zaehl') v = e.schnitte.reduce((n, c) => n + c.treffer.filter(id => e.zaehl?.has(id)).length, 0);
    if (w.art === 'land' && v < w.ziel) { w.nacht = (w.nacht || 0) + 1; if (w.nacht > 3) { w.ziel = rund(w.ziel * NACHLASS); v = Math.max(v, w.ist); } }
    w.ist = w.art === 'ruhig' || w.art === 'garten' ? v : Math.max(w.ist, v);
    if ((w.art === 'ruhig' || w.art === 'garten' ? v : w.ist) >= w.ziel) { w.ok = 1; s.falze++; fertig.push(w); }
  }
  // Rückt der Wunsch nach einem vollen Garten nach und der Garten ist längst voll, zählt er gleich mit. Die Feier sagt das dazu
  if (fertig.length) for (let w; (w = offeneWuensche(s).find(q => q.art === 'garten' && q.ist >= q.ziel));) { w.ok = 1; w.schon = 1; s.falze++; fertig.push(w); }
  // Auch die kleinen Wünsche werden bescheidener, wenn lange keiner aufgeht. Reicht dann, was man schon geschafft hat, geht er gleich auf
  if (e) { s.land.warte = fertig.length ? 0 : (s.land.warte || 0) + 1; if (s.land.warte > 4 && s.land.warte % 2 === 1) for (const w of offeneWuensche(s)) if (w.art !== 'land') { w.ziel = w.ziel >= 100 ? rund(w.ziel * .82) : Math.max(1, w.ziel - 1 - Math.floor(w.ziel / 12)); if (w.ist >= w.ziel && s.wunsch.filter(x => x.ok).length < WUENSCHE_JE_LAND) { w.ok = w.sanft = 1; s.land.warte = 0; s.falze++; fertig.push(w); } } }
  if (s.wunsch.some(w => w.art === 'land' && w.ok)) s.wahl = wahlBauen(s);
  return fertig;
}
function wahlBauen(s) { const r = zufall(s); return { gabe: gabenZiehen(s, r), eig: mische(Object.keys(EIGENHEITEN).filter(e => (EIGENHEITEN[e].ab || 1) <= s.land.nr), r).slice(0, 3) }; }
// Zu jeder Eigenheit gehört ein Werkzeug, das man für immer mitnimmt: In jedem weiteren Land ist es von Anfang an eine Stufe weiter
export const GABEN = ['falz', 'schnitt', 'land', 'boden', 'wurzel'];
const gabenFrei = s => GABEN.filter(a => (s.erbe?.[a] || 0) < AUSBAU[a].max);
export const gabenZiehen = (s, r = zufall(s)) => mische(gabenFrei(s), r).slice(0, 3);
export const ALBUM = 70;
// Ist das Album voll, geht der schwächste Mond des Landes, von dem am meisten da sind. So bleibt jedes Land vertreten.
function albumLichten(s) {
  const zahl = {}, frei = s.album.slice(0, -12).filter(m => !m.lieb && m !== s.land.wasser && m.nacht > 1); if (!frei.length) return s.album.splice(0, 1);
  for (const m of frei) zahl[m.land] = (zahl[m.land] || 0) + 1; const voll = Math.max(...Object.values(zahl)), l = frei.filter(m => zahl[m.land] === voll).filter((m, i, a) => m.land === a[0].land);
  s.album.splice(s.album.indexOf(l.reduce((a, m) => m.tau < a.tau ? m : a)), 1);
}
export function weiterziehen(s, albumNr, eigenheit) {
  if (!s.wahl || !s.wahl.eig.includes(eigenheit)) return false;
  const m = s.album[albumNr] || s.album[s.album.length - 1], nr = s.land.nr + 1;
  // Ältere Stände haben noch nichts mitgenommen und bekommen es jetzt nach
  const nimm = a => { if (a && gabenFrei(s).includes(a)) s.erbe[a] = (s.erbe[a] || 0) + 1; }; s.erbe = { ...s.erbe }; nimm(s.wahl.gabe?.[s.wahl.eig.indexOf(eigenheit)]);
  for (let i = 0; i < GABEN.length * 7 && Object.values(s.erbe).reduce((n, k) => n + k, 0) < nr - 1; i++) nimm(GABEN[i % GABEN.length]);
  s.land = { nr, eig: [eigenheit], wasser: m ? { falze: m.falze, schnitte: m.schnitte } : null, nacht: 1, ruhig: 0 };
  // Hinter dem Mond hat jedes Land zwei Eigenheiten
  if (s.falze >= MOND_FALZE) { const r = zufall(s), rest = Object.keys(EIGENHEITEN).filter(e => e !== eigenheit); s.land.eig.push(rest[Math.floor(r() * rest.length)]); }
  s.wahl = null; s.tau = 0; s.ausbau = { ...leererAusbau(), ...s.erbe }; s.pflanzen = []; s.nebel = []; s.letzte = { tau: 0, falze: [] };
  s.papier = 'schreib'; const r = zufall(s); s.angebot = papiereZiehen(s, r); tischLeeren(s);
  for (let i = 0; i < 6; i++) dazu(s, r, 'b');
  neueWuensche(s); festPlanen(s, r, true); bewohner(s, r);
  return true;
}

// ---- Geschlossenes Spiel: der letzte Mond bleibt hängen ----
export function nachgeholt(s, jetzt) {
  const h = (jetzt - s.zeit) / 36e5;
  if (!(h > 0)) { if (h < 0) s.zeit = jetzt; return null; } // Uhr zurückgestellt: nichts geben, nichts nehmen
  if (h < .1) return null;
  const st = Math.min(WEG_STUNDEN, h), tau = Math.round(s.letzte.tau * WEG_ANTEIL * st);
  let wach = 0;
  if (h >= 4) for (const p of s.tag?.offen ? s.tag.heim.pflanzen : s.pflanzen) if (p.ruht > 0) { p.ruht = 0; wach++; }
  s.tau += tau; s.zeit = jetzt;
  return { stunden: h, gezaehlt: st, tau, wach };
}

// ---- Mond des Tages: für alle dasselbe Land, drei Versuche ----
export const tagName = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function tagesland(name) {
  const t = neuesSpiel(streu('papiermond' + name)); t.nacht = 99; t.ausbau.land = 3; t.pflanzen = [];
  const r = zufall(t);
  t.tag = { offen: 1 };
  for (let i = 0; i < 20; i++) dazu(t, r, 'b', { lv: Math.floor(r() * 4) });
  for (let i = 0; i < 4; i++) dazu(t, r, 's');
  return { pflanzen: t.pflanzen, nebel: [] };
}
export function tagOeffnen(s, name) {
  if (!s.tag || s.tag.name !== name) s.tag = { name, versuche: 0, best: 0, mond: null, offen: 0, serie: s.tag?.best && s.tag.name === gestern(name) ? (s.tag.serie || 0) : 0 };
  if (s.tag.versuche >= 3 || s.tag.offen) return !!s.tag.offen;
  const l = tagesland(name);
  s.tag.offen = 1; s.tag.heim = { pflanzen: s.pflanzen, nebel: s.nebel, ausbau: s.ausbau, eig: s.land.eig, tisch: s.tisch, papier: s.papier };
  s.pflanzen = l.pflanzen; s.nebel = l.nebel; s.ausbau = { ...leererAusbau(), land: 3 }; s.land.eig = []; s.papier = 'schreib'; tischLeeren(s);
  return true;
}
const gestern = n => { const [y, m, d] = n.split('-').map(Number); return tagName(new Date(y, m - 1, d - 1, 12).getTime()); };
export function tagHeim(s) { const h = s.tag?.heim; if (!h) return; s.pflanzen = h.pflanzen; s.nebel = h.nebel; s.ausbau = h.ausbau; s.land.eig = h.eig; s.tisch = h.tisch; s.papier = h.papier; s.tag.offen = 0; s.tag.heim = null; }
function tagAbschliessen(s, mond) {
  const e = scheinen(s, mond), vorher = s.pflanzen.map(p => ({ ...p }));
  const t = s.tag, erstes = !t.versuche; t.versuche++;
  tagHeim(s);
  if (erstes && e.tau) t.serie = (t.serie || 0) + 1;
  // Belohnung nur für den Zuwachs über den bisherigen Tagesbestwert
  const vor = tagAnteil(t.best); if (e.tau > t.best) { t.best = e.tau; t.mond = mond; }
  // Gemessen am besten Mond dieses Landes, nicht am besten überhaupt: Sonst zahlte er in einem neuen Land den ganzen Ausbau auf einmal
  const hier = Math.max(0, ...s.album.filter(m => m.land === s.land.nr).map(m => m.tau)), billig = Math.min(...Object.keys(AUSBAU).filter(a => s.ausbau[a] < AUSBAU[a].max).map(a => kosten(s, a)), 1e99), gab = Math.round((tagAnteil(t.best) - vor) * (hier || (billig < 1e99 ? billig : 0))); s.tau += gab;
  return { ...e, mond, vorher, nebelVorher: [], neu: [], verwelkt: 0, erfuellt: [], tag: true, gab };
}
const tagAnteil = b => Math.min(1.5, b / 400);

export function zahl(n) {
  if (n < 1e4) return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
  const e = [[1e24, 'Quadr.'], [1e21, 'Trd.'], [1e18, 'Trio.'], [1e15, 'Brd.'], [1e12, 'Bio.'], [1e9, 'Mrd.'], [1e6, 'Mio.'], [1e3, 'Tsd.']];
  if (n >= 1e27) { const x = Math.floor(Math.log10(n)); return (n / 10 ** x).toFixed(2).replace('.', ',') + '·10^' + x; }
  for (const [g, t] of e) if (n >= g * .9999) { const v = n / g; return v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0).replace('.', ',') + ' ' + t; }
}
// Dicke des großen Blatts nach n Falzen, in Metern
export const dicke = n => 1e-4 * 2 ** n;
export function dickeText(n) {
  const m = dicke(n);
  if (m < .01) return (m * 1000).toFixed(1).replace('.', ',') + ' mm';
  if (m < 1) return (m * 100).toFixed(m < .1 ? 1 : 0).replace('.', ',') + ' cm';
  if (m < 1000) return m.toFixed(m < 10 ? 1 : 0).replace('.', ',') + ' m';
  const km = m / 1000;
  if (km < 9.46e12) return zahl(km) + ' km';
  const lj = km / 9.46e12; return zahl(lj) + ' Lichtjahre';
}
export const VERGLEICHE = [[0, 'ein Blatt Papier'], [1, 'fast wie ein Sandkorn'], [2, 'dicker als ein Sandkorn'], [3, 'ein Mohnkorn'], [4, 'eine Ameise'], [5, 'höher als eine Ameise'], [6, 'höher als ein Marienkäfer'], [7, 'eine Haselnuss'], [8, 'eine Kirsche'], [9, 'ein Hühnerei'], [10, 'ein Apfel'], [11, 'eine Melone'], [12, 'ein Hocker'], [13, 'ein Tisch'], [14, 'fast so groß wie du'], [15, 'höher als ein Zimmer'], [17, 'ein Baum'], [18, 'ein Wohnblock'], [19, 'zwei Wohnblöcke übereinander'], [20, 'höher als die Freiheitsstatue'], [22, 'höher als der Berliner Fernsehturm'], [23, 'der höchste Turm der Welt'], [24, 'ein Berg mit Schnee'], [25, 'höher als die Zugspitze'], [26, 'höher als der Kilimandscharo'], [27, 'Flugzeuge fliegen darunter'], [28, 'mitten in der Ozonschicht'], [29, 'höher als jeder Ballon'], [30, 'der Rand des Weltraums'], [31, 'schon im Weltraum'], [32, 'höher als die Raumstation'], [34, 'zweimal Deutschland, der Länge nach'], [35, 'viermal Deutschland, der Länge nach'], [36, 'so weit wie zum Mittelpunkt der Erde'], [37, 'einmal quer durch die Erde'], [38, 'zweimal quer durch die Erde'], [39, 'weiter als die Wettersatelliten'], [40, 'über ein Viertel des Weges zum Mond'], [41, 'über die Hälfte des Weges'], [42, 'der Mond'], [43, 'doppelt so weit wie der Mond'], [44, 'viermal so weit wie der Mond'], [45, 'neunmal so weit wie der Mond'], [46, 'achtzehnmal so weit wie der Mond'], [47, 'über dreißigmal so weit wie der Mond'], [48, 'über siebzigmal so weit wie der Mond'], [49, 'weiter als zur Venus'], [50, 'drei Viertel des Wegs zur Sonne'], [51, 'weiter als die Sonne'], [52, 'dreimal so weit wie die Sonne'], [53, 'sechsmal so weit wie die Sonne'], [54, 'weiter als der Saturn'], [55, 'am Uranus vorbei'], [56, 'hinter dem Neptun'], [57, 'dreimal so weit wie der Neptun'], [58, 'weiter als jede Raumsonde'], [60, 'über vier Lichttage'], [61, 'über eine Lichtwoche'], [62, 'über zwei Lichtwochen'], [63, 'über einen Lichtmonat'], [64, 'über zwei Lichtmonate'], [65, 'über vier Lichtmonate'], [66, 'über neun Lichtmonate'], [67, 'weiter, als Licht in einem Jahr kommt'], [68, 'über die Hälfte des Wegs zum nächsten Stern'],
  [69, 'weiter als der nächste Stern'], [70, 'dreimal so weit wie der nächste Stern'], [71, 'sechsmal so weit wie der nächste Stern'], [72, 'zwölfmal so weit wie der nächste Stern'], [73, 'so weit wie die Sterne im Großen Wagen'], [74, 'weiter als der ganze Große Wagen'], [76, 'weiter als der Polarstern'], [77, 'weiter als der Orionnebel'], [78, 'doppelt so weit wie der Orionnebel'], [79, 'über viermal so weit wie der Orionnebel'], [80, 'über neunmal so weit wie der Orionnebel'], [81, 'ein Viertel der Milchstraße'], [82, 'weiter als die Mitte der Milchstraße'],
  [83, 'quer durch die Milchstraße'], [84, 'zweimal quer durch die Milchstraße'], [85, 'viermal quer durch die Milchstraße'], [86, 'achtmal quer durch die Milchstraße'], [87, 'über die Hälfte des Wegs zur Andromedagalaxie'], [88, 'weiter als die Andromedagalaxie'], [89, 'doppelt so weit wie die Andromedagalaxie'], [90, 'fünfmal so weit wie die Andromedagalaxie'], [91, 'zehnmal so weit wie die Andromedagalaxie'], [92, 'zwanzigmal so weit wie die Andromedagalaxie'], [93, 'weiter als der nächste große Galaxienhaufen'],
  [95, 'hinter einem Haufen aus tausend Galaxien'], [96, 'Licht von dort ist älter als jedes Tier'], [99, 'Licht von dort ist älter als die Erde'], [100, 'fast so viele Lichtjahre, wie das All Jahre alt ist'], [101, 'über die Hälfte des Wegs zum Rand des Sichtbaren'], [102, 'über den Rand des Sichtbaren hinaus'], [103, 'quer durch alles Sichtbare'],
  // Von hier an gemessen am Durchmesser des sichtbaren Alls, 93 Milliarden Lichtjahre
  [104, 'zweimal quer durch alles Sichtbare'], [105, 'viermal quer durch alles Sichtbare'], [107, 'achtzehnmal quer durch alles Sichtbare'], [108, 'über dreißigmal quer durch alles Sichtbare'], [109, 'über siebzigmal quer durch alles Sichtbare'], [110, 'über hundertmal quer durch alles Sichtbare'], [111, 'fast dreihundertmal quer durch alles Sichtbare'], [112, 'fast sechshundertmal quer durch alles Sichtbare'], [113, 'tausendmal quer durch alles Sichtbare'], [123, 'eine Million Mal quer durch alles Sichtbare'], [133, 'eine Milliarde Mal quer durch alles Sichtbare'], [143, 'eine Billion Mal quer durch alles Sichtbare'], [153, 'weiter, als es Vergleiche gibt']];
export const vergleich = n => { let t = ''; for (const [k, x] of VERGLEICHE) if (n >= k) t = x; return t; };
