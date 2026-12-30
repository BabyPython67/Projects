// Spielregeln ohne Browser: Reifen, Kerze, Wünsche, Belohnungen, Kellerbuch.
import { EBENEN, STUFEN, ROHDINGE, rohStufe } from './daten.js';
import { WUENSCHE, passt, trifft, GOLD, zufall, umschreibe } from './wuensche.js';
import { rateBei, ebeneBei, TIEFSTE } from './geo.js';
import { neuesVolk, VOLKSRATE } from './chronik.js';
import { BESTELLUNGEN, wen } from './bestellungen.js';

export const FASSUNG = 1;
export const PLAETZE = 5; // Stellplätze je Raum
export const KERZEN = {
  talg:   { n: 'Talgkerze', vorrat: 210, farbe: 0xffb060, t: 'Reicht bis in den Weinkeller und zurück.' },
  bienen: { n: 'Bienenwachskerze', vorrat: 420, farbe: 0xffbe70, t: 'Brennt doppelt so lang und riecht nach Sommer.' },
  bienen2:{ n: 'Dicke Altarkerze', vorrat: 760, farbe: 0xffc27a, t: 'Damit kommt man bis ins Flöz.' },
  gruben: { n: 'Grubenlicht', vorrat: 1700, farbe: 0xffd9a0, t: 'Dr. Kalks altes Geleucht. Reicht bis zum Grund.' },
};
export const GLAESER = {
  honig: { n: 'Honigglas', grenze: 5000, t: 'Was darin steckt, altert nicht. Hält ungefähr 5.000 Jahre.' },
  salz:  { n: 'Salzkristall-Dose', grenze: 5e8, t: 'Was darin steckt, altert nicht. Hält bis zum Grund.' },
};

export function neuerStand(saat = Math.floor(Math.random() * 1e9)) {
  return { v: FASSUNG, saat, spielzeit: 0, tablett: [null, null, null], plaetze: {}, kerze: 1, kerzenart: 'talg', glas: null, glasalter: 0, seilzug: false,
    offen: 2, roh: ['milch'], erledigt: [], aktiv: ['kaese'], neu: ['kaese'], buch: {}, tage: {}, volk: neuesVolk(), stets: { tiefste: 0, geliefert: 0, runter: 0 }, einst: {}, lehre: {}, ende: false, stamm: {}, stammnr: 0, siegel: [], zuletzt: 0,
    schirm: false, muster: 0, gold: {}, takt: false, seiten: [], post: [], ehre: {}, fluege: 0 };
}
export function neuesDing(roh) { return { s: rohStufe(roh), roh, a: 0, st: 0 }; }

// Lässt ein Ding um `jahre` altern. nachbarn: Stufen-ids daneben. Gibt die Verwandlungen zurück.
export function reife(ding, jahre, klima = 'treppe', nachbarn = []) {
  const wandel = []; let n = 0;
  while (jahre > 0 && n++ < 60) {
    const s = STUFEN[ding.s]; if (!s || !s.d) { ding.a += jahre; ding.st += jahre; break; }
    const rest = s.d - ding.st;
    if (jahre < rest) { ding.a += jahre; ding.st += jahre; break; }
    ding.a += rest; jahre -= rest; const von = ding.s;
    ding.s = ziel(von, klima, nachbarn); ding.st = 0; wandel.push({ von, zu: ding.s, a: ding.a });
    if (ding.s === von) { ding.a += jahre; break; }
  }
  return wandel;
}
export function ziel(stufe, klima, nachbarn = []) {
  const s = STUFEN[stufe];
  if (s.neben) for (const k of Object.keys(s.neben)) if (nachbarn.includes(k)) return s.neben[k];
  return (s.w && (s.w[klima] || s.w._)) || stufe;
}
export function reifgrad(ding) { const s = STUFEN[ding.s]; return s && s.d ? Math.min(1, ding.st / s.d) : 0; }

// ---- Auf den Punkt: Jede Reifestufe hat in der Mitte eine goldene Zeit. Wer genau dann liefert, bekommt das goldene Siegel. ----
export const GOLDZEIT = [.5, .85], VORSCHAU_AB = 2;
export const goldzone = stand => stand.takt ? [GOLDZEIT[0] - .12, GOLDZEIT[1] + .06] : GOLDZEIT;
// Was sich auf der tiefsten offenen Ebene in anderthalb Minuten nicht verändert, ist immer auf dem Punkt
export const zeitlos = (stand, stufe) => { const s = STUFEN[stufe]; return !s.d || s.d > EBENEN[Math.max(2, stand.offen)].rate * 90; };
export function aufDenPunkt(stand, ding) { if (!ding || ding.s === 'staub') return false; if (zeitlos(stand, ding.s)) return true; const g = reifgrad(ding), [a, b] = goldzone(stand); return g >= a && g <= b; }
// Für Wünsche, die den goldenen Moment verlangen. Großzügig gemessen, damit niemand an der Kante scheitert.
GOLD.probe = ding => { const s = STUFEN[ding.s]; if (!s?.d || ding.s === 'staub') return false; const g = reifgrad(ding); return g >= GOLDZEIT[0] - .02 && g <= GOLDZEIT[1] + .06; };
export const goldzahl = stand => Object.keys(stand.gold).length;
// Siegel gibt es für jedes Ding, das zum ersten Mal auf den Punkt ankommt, und für jeden weiteren Wunsch, der auf demselben Gang erfüllt wird
export const siegelzahl = stand => goldzahl(stand) + (stand.gaenge || 0);
export const MUSTER = [{ ab: 0, n: 'Der graue Alte' }, { ab: 3, n: 'Kellerstreifen' }, { ab: 6, n: 'Klee und Moos' }, { ab: 10, n: 'Nachthimmel' }, { ab: 16, n: 'Pfauenauge' }, { ab: 25, n: 'Lauter Gold' }, { seiten: 8, n: 'Nadelstreif' }];
export const musterFrei = stand => MUSTER.map((m, i) => (m.seiten ? stand.seiten.length >= m.seiten : siegelzahl(stand) >= m.ab) ? i : -1).filter(i => i >= 0);
export function findeSeite(stand, nr) { if (stand.seiten.includes(nr)) return null; stand.seiten.push(nr); const er = []; if (stand.seiten.length === 8) er.push({ art: 'lohn', was: 'muster', id: MUSTER.length - 1 }); return { nr, zahl: stand.seiten.length, er }; }
// Wo steht das Ding, wenn man jetzt umkehrt und hinaufgeht? Anteil der Reifestufe, über 1: es hat sich dann schon verwandelt.
export function vorschau(stand, ding, tiefe, tempo = .9) { const s = STUFEN[ding.s]; if (!s.d) return 0; let st = ding.st; const dt = .2; for (let t = tiefe; t > 0 && st < s.d * 1.2; t -= tempo * dt) st += rateBei(t) * dt; return st / s.d; }
export function klimaVon(ort) { return ort.art === 'raum' && ort.v > 0.6 ? EBENEN[ort.e].klima : ort.art === 'grund' ? 'grund' : 'treppe'; }
export function brennrate(rate) { return rate <= 0 ? 0 : Math.max(0.5, 1 + Math.log10(rate / 0.02)); }

// Sekunden, die das Aufblühen am Grund dauert: Es soll zu sehen sein
export const BLUEHT = { zwiebel: 3.2, schneeglocke: 9 };
// Ein Zeitschritt des ganzen Kellers. ort: Position (siehe geo.js). Rückgabe: Ereignisse für Bild und Ton.
export function schritt(stand, ort, dt) {
  const er = []; const tiefe = -ort.y; const rate = rateBei(tiefe); const klima = klimaVon(ort);
  stand.spielzeit += dt; stand.volk.jahre += VOLKSRATE * dt;
  if (rate > 0) {
    stand.kette = 0; const jahre = rate * dt; const dicht = glasDicht(stand);
    const nachbarn = i => stand.tablett.flatMap((d, j) => d && j !== i ? [d.s] : []);
    if (stand.glas && stand.tablett[2]) stand.glasalter += jahre;
    if (dicht && !glasDicht(stand)) er.push({ art: 'glas' });
    const nb = [0, 1, 2].map(nachbarn);
    stand.tablett.forEach((d, i) => {
      if (!d || (i === 2 && stand.glas && glasDicht(stand))) return;
      for (const w of reife(d, klima === 'grund' && BLUEHT[d.s] ? Math.min(jahre, STUFEN[d.s].d / BLUEHT[d.s] * dt) : jahre, klima, nb[i])) { er.push({ art: 'wandel', wo: 'tablett', i, ...w }); merke(stand, d, er, w.zu, w.a); }
    });
    stand.kerze = Math.max(0, stand.kerze - brennrate(rate) * dt / (KERZEN[stand.kerzenart].vorrat * (stand.volk.andenken.includes('docht') ? 1.25 : 1)));
    if (stand.kerze <= 0) er.push({ art: 'dunkel' });
  } else { stand.kerze = 1; if (!stand.tablett[2]) stand.glasalter = 0; }
  for (const k in stand.plaetze) {
    const d = stand.plaetze[k]; if (!d) continue; const e = +k.split('.')[0]; if (!EBENEN[e].rate) continue;
    const nb = []; for (let j = 0; j < PLAETZE; j++) { const q = stand.plaetze[e + '.' + j]; if (q && q !== d && Math.abs(j - +k.split('.')[1]) === 1) nb.push(q.s); }
    for (const w of reife(d, EBENEN[e].rate * dt, EBENEN[e].klima, nb)) er.push({ art: 'wandel', wo: k, ...w });
  }
  const eb = ebeneBei(tiefe); if (eb > stand.stets.tiefste) stand.stets.tiefste = Math.min(TIEFSTE, eb);
  return er;
}
export const glasDicht = stand => !!stand.glas && stand.glasalter < GLAESER[stand.glas].grenze;

// Kellerbuch: was man auf dem Tablett hatte, gilt als gesehen.
export function merke(stand, ding, er = [], s = ding.s, a = ding.a) {
  const b = stand.buch[s]; if (!b) { stand.buch[s] = { z: 1, von: ding.roh }; if (s !== 'staub' || true) er.push({ art: 'entdeckt', s }); } else b.z++;
  return er;
}

export function nimmRoh(stand, roh) {
  if (!stand.roh.includes(roh)) return null; const i = freierPlatz(stand); if (i < 0) return null;
  stand.tablett[i] = neuesDing(roh); merke(stand, stand.tablett[i]); return i;
}
export function freierPlatz(stand) { if (!stand.tablett[0]) return 0; if (!stand.tablett[1]) return 1; if (stand.glas && !stand.tablett[2]) { return 2; } return -1; }
export function stelle(stand, i, platz) { const d = stand.tablett[i]; if (!d || stand.plaetze[platz]) return false; stand.plaetze[platz] = d; stand.tablett[i] = null; return true; }
export function nimm(stand, platz) { const d = stand.plaetze[platz]; const i = freierPlatz(stand); if (!d || i < 0) return -1; stand.tablett[i] = d; delete stand.plaetze[platz]; merke(stand, d); return i; }
export function tausche(stand, a, b) { if ((a === 2 || b === 2) && !stand.glas) return false; const t = stand.tablett; [t[a], t[b]] = [t[b], t[a]]; return true; }

// ---- Wünsche ---------------------------------------------------------------
export const wunschVon = (stand, id) => WUENSCHE.find(w => w.id === id) || (stand.tage[id] && stand.tage[id].w) || (stand.stamm && stand.stamm[id]) || (stand.volk.wunsch && stand.volk.wunsch.id === id ? stand.volk.wunsch : null);
export const offeneWuensche = stand => stand.aktiv.map(id => wunschVon(stand, id)).filter(Boolean);
export const passendeWuensche = (stand, ding) => offeneWuensche(stand).filter(w => !w.unten && passt(w, ding));

export function belohne(stand, lohn, er = []) {
  if (!lohn) return er;
  for (const r of lohn.roh || []) if (!stand.roh.includes(r)) { stand.roh.push(r); er.push({ art: 'lohn', was: 'roh', id: r }); }
  if (lohn.schluessel && lohn.schluessel > stand.offen) { stand.offen = lohn.schluessel; er.push({ art: 'lohn', was: 'schluessel', id: lohn.schluessel }); }
  if (lohn.kerze && KERZEN[lohn.kerze].vorrat > KERZEN[stand.kerzenart].vorrat) { stand.kerzenart = lohn.kerze; stand.kerze = 1; er.push({ art: 'lohn', was: 'kerze', id: lohn.kerze }); }
  if (lohn.glas && (!stand.glas || GLAESER[lohn.glas].grenze > GLAESER[stand.glas].grenze)) { stand.glas = lohn.glas; stand.glasalter = 0; er.push({ art: 'lohn', was: 'glas', id: lohn.glas }); }
  if (lohn.seilzug && !stand.seilzug) { stand.seilzug = true; er.push({ art: 'lohn', was: 'seilzug' }); }
  if (lohn.schirm && !stand.schirm) { stand.schirm = true; er.push({ art: 'lohn', was: 'schirm' }); }
  if (lohn.takt && !stand.takt) { stand.takt = true; er.push({ art: 'lohn', was: 'takt' }); }
  if (lohn.buch) er.push({ art: 'lohn', was: 'buch' });
  return er;
}
// Zu welchem Platz gehört das zweite Ding eines Doppelwunsches? -1: fehlt noch
export function paar(stand, w, i) { const t = stand.tablett, d = t[i]; for (const [a, b] of [[w.p, w.dazu], [w.dazu, w.p]]) if (trifft(a, d)) { const j = t.findIndex((x, n) => n !== i && x && trifft(b, x)); if (j >= 0) return j; } return -1; }
export const bereit = (stand, w, i) => !w.dazu || paar(stand, w, i) >= 0;
export const fehlt = (w, d) => ({ id: w.id, p: trifft(w.p, d) ? w.dazu : w.p });
export function schickeHoch(stand, i, wunschId) {
  const d = stand.tablett[i]; if (!d) return null;
  const w = wunschId ? wunschVon(stand, wunschId) : passendeWuensche(stand, d).find(x => bereit(stand, x, i)); if (!w || !passt(w, d) || !bereit(stand, w, i)) return null;
  const j = w.dazu ? paar(stand, w, i) : -1, d2 = j >= 0 ? stand.tablett[j] : null; const gold = aufDenPunkt(stand, d) && (!d2 || aufDenPunkt(stand, d2)); stand.tablett[i] = null; if (d2) stand.tablett[j] = null; const er = [], vorher = siegelzahl(stand); stand.aktiv = stand.aktiv.filter(x => x !== w.id); stand.stets.geliefert++; stand.kette = (stand.kette || 0) + 1; if (stand.kette > 1) { stand.gaenge = (stand.gaenge || 0) + 1; er.push({ art: 'lohn', was: 'gang', id: stand.kette }); }
  if (gold) { const vor = goldzahl(stand); stand.gold[d.s] = (stand.gold[d.s] || 0) + 1; const n = goldzahl(stand); for (const k in stand.ehre) if (stand.ehre[k].s === d.s) stand.ehre[k].g = 1; er.push({ art: 'gold', neu: n > vor, zahl: n }); if (n > vor && n === VORSCHAU_AB) er.push({ art: 'lohn', was: 'vorschau' }); }
  MUSTER.forEach((m, j) => { if (m.ab > vorher && m.ab <= siegelzahl(stand)) er.push({ art: 'lohn', was: 'muster', id: j }); });
  if (stand.tage[w.id]) { stand.tage[w.id].fertig = true; stand.siegel.push(w.id.slice(4)); er.push({ art: 'lohn', was: 'flasche', id: w.id.slice(4) }); } else if (stand.stamm[w.id]) delete stand.stamm[w.id]; else { stand.erledigt.push(w.id); stand.ehre[w.id] = { s: d.s, g: gold ? 1 : 0 }; }
  belohne(stand, w.lohn, er); neueWuensche(stand, er); stammgaeste(stand, er); return { wunsch: w, ding: d, ding2: d2, platz2: j, er, gold };
}
export function neueWuensche(stand, er = []) {
  for (const w of WUENSCHE) {
    if (stand.erledigt.includes(w.id) || stand.aktiv.includes(w.id) || stand.post.includes(w.id)) continue;
    if (!w.nach.every(x => stand.erledigt.includes(x))) continue;
    if (w.wenn && !w.wenn(stand)) continue;
    if (w.post) { stand.post.push(w.id); continue; } // kommt nicht ans Brett, sondern schwebt den Schacht herauf
    stand.aktiv.push(w.id); stand.neu.push(w.id); belohne(stand, w.vorab, er); er.push({ art: 'wunsch', id: w.id });
  }
  return er;
}
export function fange(stand) { const id = stand.post.shift(); if (!id) return null; stand.aktiv.push(id); stand.neu.unshift(id); return id; }
export function entsorge(stand, i) { const d = stand.tablett[i]; stand.tablett[i] = null; return d; }

// Kerze aus: Man tastet sich im Dunkeln nach oben. Die Dinge altern dabei den Weg entlang weiter.
export function heimtasten(stand, ort) {
  const er = []; const start = -ort.y; const dt = 0.25, tempo = 0.95;
  for (let t = start; t > 0.3; t -= tempo * dt) { const jahre = rateBei(t) * dt; if (stand.glas && stand.tablett[2]) stand.glasalter += jahre;
    stand.tablett.forEach((d, i) => { if (!d || (i === 2 && glasDicht(stand))) return; for (const w of reife(d, jahre, 'treppe', stand.tablett.flatMap((x, j) => x && j !== i ? [x.s] : []))) merke(stand, d, er, w.zu, w.a); }); }
  stand.kerze = 1; return er;
}

// Welche Stufen kann man mit dem heutigen Keller überhaupt erreichen? Für Tageswünsche und Hinweise.
export function erreichbar(stand) {
  const klima = new Set(['treppe']); for (let e = 1; e <= stand.offen; e++) klima.add(EBENEN[e].klima);
  const weg = EBENEN[stand.offen].rate * 40; const da = new Map(); const q = stand.roh.map(r => [rohStufe(r), 0, r]);
  while (q.length) { const [k, a, r] = q.pop(); if (da.has(k)) continue; da.set(k, { a, roh: r }); const s = STUFEN[k]; if (!s.d || a + s.d > weg) continue;
    for (const [kl, z] of Object.entries(s.w || {})) if (kl === '_' || klima.has(kl)) q.push([z, a + s.d, r]);
    for (const [n, z] of Object.entries(s.neben || {})) if (stand.roh.includes(n) || da.has(n)) q.push([z, a + s.d, r]); }
  return da;
}

// Beschreibungen: „etwas, das …“
const TAGTEXT = {
  olm: ['Die Nachbarin gegenüber hat {x}. Ich will das auch.', 'Für Sonntag fehlt mir nur noch {x}.', 'Ich habe Gäste und nichts im Haus. Jetzt rettet mich nur noch {x}.'],
  zwirn: ['Wenn es keine Umstände macht, hätte ich gern {x}.', 'Mir ist heute nach einer Ausnahme. Am liebsten {x}.', 'Mir fehlt schon den ganzen Tag {x}.'],
  kinder: ['Für die Schule!!! Wir brauchen {x}. Bis morgen. Ups.', 'Wir spielen Kaufladen, und es fehlt {x}!!', 'Geheimmission. Wir brauchen {x}. Mehr dürfen wir nicht sagen.'],
  kalk: ['In meiner Sammlung fehlt noch {x}.', 'Rein wissenschaftlich betrachtet brauche ich {x}.', 'Ich zahle in Anerkennung. Gesucht wird {x}.'],
};
// Für ein bestimmtes Ding, immer mit „wen oder was“
const TAGGENAU = {
  olm: ['Auf meinem Einkaufszettel ist nur noch eins offen. Bringen Sie mir {x}.', 'Ich sage nur zwei Dinge. Erstens: bitte. Zweitens: Ich möchte {x}.', 'Fragen Sie nicht, wofür. Ich brauche {x}.'],
  zwirn: ['Ich habe davon geträumt und es gleich aufgeschrieben: Ich möchte {x}.', 'Es eilt nicht, aber ich hätte gern {x}.', 'Im alten Hausbuch steht, der Keller habe einmal {x} geliefert. Geht das noch?'],
  kinder: ['Für die Schule!!! Wir müssen {x} mitbringen. Bis morgen. Ups.', 'Jon sagt, {x} kriegt man nirgends. Doch, oder?', 'Wir haben gewettet, dass Sie {x} haben. Bitte nicht blamieren!!'],
  kalk: ['In der Vitrine ist ein Fach leer. Ich möchte {x} hineinlegen.', 'Ein Kollege behauptet, niemand könne {x} liefern. Beweisen Sie das Gegenteil.', 'Für den Vortrag am Montag brauche ich {x}. Als Beispiel. Wofür, sehe ich dann.'],
};
// Ein bestimmtes Alter
const TAGALT = {
  olm: 'Nicht zu jung und nicht zu alt, wie bei allem. Bringen Sie mir {x}.', zwirn: 'Auf das Alter kommt es an, hat mein Lehrer immer gesagt. Ich hätte gern {x}.',
  kinder: 'Wir haben nachgerechnet!! Wir brauchen {x}, und das Alter muss STIMMEN.', kalk: 'In meiner Zeitreihe fehlt ein Messpunkt. Ich brauche {x}, und das Alter bitte genau.',
};
const DANKTEXT = {
  olm: ['Sie werden langsam brauchbar.', 'Genau so. Ich habe nichts anderes erwartet.', 'Das nehme ich. Und ich nehme es Ihnen nicht übel, dass es gut ist.', 'Meine Schwester glaubt mir das nie.'],
  zwirn: ['Ich danke sehr. Setzen Sie sich doch. Ach so, der Aufzug.', 'Vollkommen richtig. Sie haben ein Gefühl dafür.', 'Das hebe ich auf. Für wann, weiß ich noch nicht.', 'Ich habe es ihr gezeigt. Sie hat gelacht. Also die gute Sorte.'],
  kinder: ['BOAH. Danke!!', 'Jon hat Pia fünf Murmeln gegeben. Wir sagen nicht, warum.', 'Eins mit Sternchen!', 'Es liegt jetzt unter dem Bett. Bei den anderen Sachen.'],
  kalk: ['Bemerkenswert. Ich notiere: bemerkenswert.', 'Der Kollege schweigt seit einer Stunde.', 'Ich habe es dreimal nachgemessen, nur aus Freude.', 'Kommt in die Vitrine, neben den Hut.'],
};
// Auf den Punkt: Hier zählt der goldene Teil des Balkens
const TAGGOLD = {
  olm: ['Diesmal bitte nicht ungefähr, sondern genau: {x}, auf den Punkt.', 'Meine Schwester kommt, und sie merkt alles. Ich brauche {x}, auf den Punkt.'],
  zwirn: ['Ich habe so lange gewartet, da soll es auch stimmen: {x}, keinen Tag zu früh und keinen zu spät.', 'Für alles gibt es den richtigen Augenblick. Bringen Sie mir {x}, und zwar genau dann.'],
  kinder: ['Pia sagt, das schafft niemand: {x}, genau im goldenen Teil. Jon hat dagegen gewettet!!', 'Die Wette läuft bis heute Abend!! Wir brauchen {x}. Aber GENAU richtig.'],
  kalk: ['Für die Messung brauche ich {x}, und zwar im exakten Moment.', 'Ungefähr kann jeder. Ich bitte um Genauigkeit: {x}, auf den Punkt.'],
};
// Zwei Dinge auf einmal, zusammen auf einem Tablett
const GEDECKE = [
  ['olm', 'Käse und Wein, mehr braucht ein Abend nicht. Aber blauer Käse und ein Großer Jahrgang, bitte.', { s: ['blaukaese'] }, { s: ['grosswein'] }, 'Der Abend war gut. Ich sage nicht, mit wem.'],
  ['olm', 'Sauerkraut und Rhabarber, zusammen. Fragen Sie nicht. In meinem Alter darf man das.', { s: ['sauerkraut'] }, { s: ['rhabarber'] }, 'Es war furchtbar. Ich hatte zwei Portionen.'],
  ['olm', 'Ein ordentliches Frühstück: ein Solei und dazu Hartkäse. Kaffee habe ich selbst.', { s: ['solei'] }, { s: ['hartkaese'] }, 'So fängt ein Tag an. Es war allerdings schon vier.'],
  ['zwirn', 'Ein Duett: eine Meistergeige und dazu etwas, das leuchtet, damit ich die Noten sehe.', { s: ['meistergeige'] }, { m: ['leuchtet'] }, 'Ich habe die Noten gesehen. Gespielt habe ich dann andere.'],
  ['zwirn', 'Einen vergilbten Brief und Alten Wein. Das eine macht das andere leichter.', { s: ['altbrief'] }, { s: ['wein'] }, 'Beides geöffnet. Beides nicht bereut.'],
  ['zwirn', 'Traubensaft für sie, Alten Wein für mich. Wir stoßen darauf an, dass wir verschieden sind.', { s: ['saft'] }, { s: ['wein'] }, 'Sie hat den Wein genommen.'],
  ['kinder', 'Wir spielen Zoo! Eine Raupe und ein Kellerfalter reichen. Die Raupe darf nicht wissen, was aus ihr wird!!', { s: ['raupe'] }, { s: ['falter'] }, 'Sie hat es gemerkt. Sie freut sich.'],
  ['kinder', 'Eine Kartoffel mit Haaren und ein Hut mit Motten. Wir basteln einen Opa.', { s: ['keimkartoffel'] }, { s: ['mottenhut'] }, 'Er sitzt jetzt am Fenster. Herr Zwirn hat ihn gegrüßt.'],
  ['kinder', 'Für die Stinkeparty: ein faules Ei UND etwas anderes, das stinkt. Doppelt hält besser.', { s: ['faulei'] }, { s: ['uraltkaese', 'schrumpel', 'faulkohl', 'blaukaese', 'wanderkaese'], n: 'etwas anderes, das stinkt' }, 'Die Party war nach zwei Minuten vorbei. REKORD.'],
  ['kalk', 'Ein rein wissenschaftlicher Vergleich: ein Steinernes Ei und ein Steinhut. Ich will sehen, wer gewinnt.', { s: ['steinei'] }, { s: ['steinhut'] }, 'Das Ei. Ich bin selbst überrascht.'],
  ['kalk', 'Ein Hufeisen, frisch, und daneben ein rostiges. Damit die Studenten endlich verstehen, was Zeit ist.', { s: ['eisen'] }, { s: ['rosteisen'] }, 'Sie haben es verstanden. Einer hat geweint.'],
  ['kalk', 'Harz und Kopal, nebeneinander. Dazwischen liegen Jahrtausende, und man sieht es kaum.', { s: ['harz'] }, { s: ['kopal'] }, 'Man sieht es kaum. Ich sehe es seit drei Stunden.'],
  ['kalk', 'Kohle und Graphit. Derselbe Stoff, sagt man. Ich möchte beide in der Hand halten.', { s: ['kohle'] }, { s: ['graphit'] }, 'Beide Hände schwarz. Ich bin glücklich.'],
];
const geht = (da, p) => [...da.keys()].some(k => p.s ? p.s.includes(k) : p.m.every(m => STUFEN[k].m.includes(m)));
// Was ein Merkmal schon verrät: „aus Stein und hart“ wäre doppelt gesagt
const KLAR = { stein: ['hart'], holz: ['hart', 'braun', 'brennt'], metall: ['hart'], kaese: ['essbar', 'weiss', 'weich', 'hart', 'gelb', 'blau'], wein: ['trinkbar', 'rot', 'edel'], stoff: ['weich'], papier: ['leicht', 'weiss'], pflanze: ['gruen', 'lebt'], salz: ['weiss', 'salzig', 'stein'], falter: ['leicht', 'lebt'], bluete: ['pflanze', 'lebt'] };
// Was der Keller sich ausdenkt, wenn die Geschichte gerade nichts will: meist ein geschriebener Zettel (bestellungen.js), sonst zwei Dinge auf einmal, auf den Punkt, ein Alter oder eine Beschreibung.
// Nie, was frisch im Regal steht, nie, was schon jemand will, und möglichst nichts, was gerade erst dran war (stand.gehabt).
function erfinde(stand, r, id, schwer = 0) {
  const alle = erreichbar(stand), regal = new Set(stand.roh.map(rohStufe)), offen = offeneWuensche(stand).filter(w => w.id !== id), gehabt = stand.gehabt || [], wo = l => l[Math.floor(r() * l.length)];
  const kennt = v => v !== 'kalk' || stand.erledigt.includes('stein'), spaeter = k => WUENSCHE.some(w => w.p.s?.includes(k) && !stand.erledigt.includes(w.id)); // Dr. Kalk stellt sich erst noch vor, und die Geschichte behält ihre Überraschungen
  const will = k => spaeter(k) || offen.some(w => w.p.s?.includes(k) || w.dazu?.s?.includes(k)), kann = k => k !== 'staub' && alle.get(k)?.a > 0 && !regal.has(k) && !will(k), ruhig = l => { const x = l.filter(b => !offen.some(w => w.von === b.von)); return x.length ? x : l; };
  const wurf = r(), rat = k => `Eine Möglichkeit: Fang mit ${STUFEN[rohStufe(alle.get(k).roh)].n} an.`, buch = ' Welcher Raum der richtige ist, steht im Kellerbuch, sobald du ihn einmal ausprobiert hast.';
  if (stand.erledigt.includes('jahrgang') && wurf < .16 + schwer * .15) { const g = GEDECKE.map((x, i) => ({ von: x[0], x, i })).filter(({ x, i }) => kennt(x[0]) && !gehabt.includes('g' + i) && geht(alle, x[2]) && geht(alle, x[3]) && ![...(x[2].s || []), ...(x[3].s || [])].some(will)); if (g.length) { const { x: [von, text, p, dazu, danke], i } = wo(ruhig(g)); return { id, von, text, p, dazu, danke, lohn: null, kern: 'g' + i, tipp: 'Beide Dinge müssen zusammen auf dem Tablett stehen, wenn du den Aufzug antippst. Oben vergeht keine Zeit: Was fertig ist, kann unter dem Fenster warten.' }; } }
  if (wurf < .78) { const b = BESTELLUNGEN.map((x, i) => ({ ...x, i })).filter(x => kennt(x.von) && !gehabt.includes('b' + x.i) && (!x.ab || stand.erledigt.includes(x.ab)) && x.s.some(kann) && !x.s.some(will)); if (b.length) { const x = wo(ruhig(b)); return { id, von: x.von, text: x.t, p: { s: x.s }, danke: x.d, lohn: null, kern: 'b' + x.i, tipp: rat(x.s.find(kann)) + buch }; } }
  let da = [...alle.keys()].filter(kann); if (!da.length) da = [...alle.keys()].filter(k => k !== 'staub'); if (!da.length) return null; const frisch = da.filter(k => !gehabt.slice(-14).includes('s:' + k)); if (frisch.length) da = frisch;
  const von = wo(ruhig(Object.keys(TAGTEXT).filter(kennt).map(v => ({ von: v })))).von, k = wo(da), info = alle.get(k), s = STUFEN[k], art = r(), name = wen(k, s.n); let p = { s: [k] }, x = name, liste = TAGGENAU[von];
  if (goldzahl(stand) && s.d && !zeitlos(stand, k) && art < .45) { p = { s: [k], gold: 1 }; liste = TAGGOLD[von]; }
  else if (art < .60 && s.d && info.a > 0) { const min = rund(info.a + s.d * .35), max = rund(info.a + s.d * (.85 - schwer * .2)); p = { s: [k], min, max }; liste = [TAGALT[von]]; }
  else if (art < .85) { const l = s.m.filter(m => m !== 'frisch' && !s.m.some(n => KLAR[n]?.includes(m))), m = l.map(q => [r(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]).slice(0, 2 + (r() < schwer && l.length > 2 ? 1 : 0)); const q = { m }; if (m.length > 1 && !stand.roh.some(y => trifft(q, { s: rohStufe(y), roh: y, a: 0, st: 0 })) && !offen.some(w => trifft(w.p, { s: k, roh: info.roh, a: 1, st: 0 }))) { p = q; x = umschreibe(m); liste = TAGTEXT[von]; } }
  return { id, von, text: wo(liste).replaceAll('{x}', x), p, danke: wo(DANKTEXT[von]), lohn: null, kern: 's:' + k, tipp: rat(k) + (p.gold ? ' Der Balken muss oben im goldenen Teil stehen. Kehr also um, bevor er ihn erreicht.' : p.min != null ? ' Das Alter steht auf dem Etikett.' : buch) };
}
const vermerke = (stand, w) => { stand.gehabt = [...(stand.gehabt || []), w.kern].slice(-32); };
export function tageswunsch(stand, tag) { const w = erfinde(stand, zufall(stand.saat + '/' + tag), 'tag-' + tag, .2); if (w) w.tag = true; return w; }
// Nach der Geschichte bleiben die Hausbewohner Stammgäste: immer zwei offene Wünsche, langsam anspruchsvoller.
export function stammgaeste(stand, er = []) {
  if (!stand.erledigt.includes('ring')) return er; let n = 0;
  while (Object.keys(stand.stamm).length < 2 && n++ < 9) { const id = 'stamm-' + ++stand.stammnr; const w = erfinde(stand, zufall(stand.saat + '/' + id), id, Math.min(.7, stand.stammnr * .02)); if (!w) break; vermerke(stand, w); stand.stamm[id] = w; stand.aktiv.push(id); stand.neu.push(id); er.push({ art: 'wunsch', id }); }
  return er;
}
export const RAENGE = [[0, 'Neu im Keller'], [2, 'Kellergehilfe'], [6, 'Kellergeselle'], [12, 'Kellermeister'], [20, 'Hüter der Jahrgänge'], [40, 'Der alte Keller persönlich']];
export const rang = stand => RAENGE.filter(([n]) => stand.stets.geliefert >= n).pop()[1];
const rund = x => { if (x < 1) return x; const z = 10 ** Math.floor(Math.log10(x)); return Math.round(x / z * 10) / 10 * z; };
export function tagHeute(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
export function pruefeTag(stand, tag, er = []) {
  if (!stand.erledigt.includes('blau')) return er; const id = 'tag-' + tag; if (stand.tage[id]) return er;
  for (const k of Object.keys(stand.tage)) if (!stand.tage[k].fertig) { delete stand.tage[k]; stand.aktiv = stand.aktiv.filter(x => x !== k); stand.neu = stand.neu.filter(x => x !== k); }
  const w = tageswunsch(stand, tag); if (!w) return er; vermerke(stand, w); stand.tage[id] = { w }; stand.aktiv.push(id); stand.neu.push(id); er.push({ art: 'wunsch', id }); return er;
}
