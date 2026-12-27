// Der Rahmen: Spielstand, Maße, Bildtakt und der Weg Tisch, Nacht, Morgen, Tisch.
import * as G from './geo.js';
import * as R from './regeln.js';
import * as B from './bild.js';
import * as K from './klang.js';
import * as D from './stand.js';
import * as Z from './buehne.js';
import * as Y from './szene.js';
import * as O from './ueber.js';
import * as M from './schmuck.js';
import { nachtSpielen } from './bot.js';
import { leinwand } from './malen.js';
import { A, $, T, PRUEF, arg, jetzt, zahl } from './kern.js';
import { bogenAuf, bogenZu, bogenOffen, einrichten as bogenEinrichten } from './boegen.js';
import { sage, leiste, lehre, streifenNeu } from './leiste.js';
import * as Ti from './tisch.js';
import { hochMitIhm, nachtZeichnen, nachtMasse, nachtEnde, platzImBild } from './nacht.js';
import { umziehen, umzugZeichnen } from './umzug.js';
import { papierNehmen, feiern, finale, letzterMorgen, platzSuchen, tagesMeister } from './morgen.js';
import { startBauen, startZeichnen } from './titel.js';
import { landschaft, landZu } from './ansicht.js';

const speicher = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem() { throw 0; } }; } })();
const cv = $('bild');

// ---------- Speichern ----------
let warnung = false, veraltet = false, rueckkehr = null, nachtrag = null; // nachtrag: die letzte Nacht, wenn man ging, bevor sie erzählt war
// Schreibt ein anderes Fenster, hält dieses still und überschreibt nichts
addEventListener('storage', e => { if (e.key !== 'papiermond.stand') return; if (A.modus === 'start') { if (e.newValue) veraltet = true; return; } veraltet = true; bogenAuf('tabs'); });
export function sichern() {
  if (A.zeig || !A.S || veraltet) return;
  const t = T(), tiefe = t.tiefe; if (A.modus === 'auf') t.tiefe = A.tiefeVorher; const ok = D.speichern(speicher, A.S); t.tiefe = tiefe; // Wer mitten im Aufklappen geht, findet den Tisch so vor, wie er war
  if (!ok && !warnung) { warnung = true; sage('Achtung: Dieser Browser speichert gerade nicht. Hol dir im Menü einen Sicherungscode.'); }
}
export function zurueck() { // war das Spiel zu, im Hintergrund oder lag es offen da: der letzte Mond hat weiter geschienen
  const w = A.S && !A.zeig ? R.nachgeholt(A.S, jetzt()) : null; if (!w) return; sichern(); if (w.stunden > .5 && A.S.nacht > 3 && (w.tau || w.wach)) rueckkehr = w;
}
export const nochNicht = () => !A.zeig && rueckkehr?.tau || 0;
export function begruessen() { if (!rueckkehr || bogenOffen()) return false; const w = rueckkehr; rueckkehr = null; bogenAuf('wieder', w); return true; }

// ---------- Maße und Schärfe ----------
let guete = PRUEF && +arg.get('guete') || 1; // sinkt von selbst, wenn das Gerät nicht mitkommt
// Wächst oder schrumpft die Wunschtafel, passt sich das Blatt an
const feldMass = () => { const r = $('feld').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
if (window.ResizeObserver) new ResizeObserver(() => { const r = feldMass(), f = A.feld; if (A.modus === 'tisch' && f && innerWidth === A.W && r.w && Math.abs(r.h - f.h) + Math.abs(r.y - f.y) + Math.abs(r.w - f.w) > 1) Ti.feldNeu(r); }).observe($('feld'));
function messen() {
  A.W = innerWidth; A.H = innerHeight; A.P = Math.min(2, devicePixelRatio || 1); A.quer = A.W > A.H * 1.05; schaerfeSetzen(); O.groesse();
  streifenNeu(); A.feld = feldMass();
  szenenWechsel(); if (A.modus === 'start') return startBauen(); if (A.N) { nachtMasse(); platzSuchen(true); } Ti.einpassen(true); Ti.neuMalen();
}
function schaerfeSetzen() { Z.groesse(A.W, A.H, Math.max(PRUEF ? .2 : .6, A.P * guete)); A.dreck = true; }
export function szenenWechsel() { M.faerben(A.S); Y.vorbereiten(A.S, A.W, A.H, A.P); }
let traege = 0, bilder = 0, probe = PRUEF && arg.has('guete') ? 'fest' : null, faellig = 0;
function gueteWaechter(ms) { // im Mittel zu langsam: weniger Punkte rechnen, nie weniger Spiel
  if (ms > 300 || faellig || probe === 'fest') return; traege += ms; if (++bilder < 24) return; const mittel = traege / bilder; traege = bilder = 0;
  if (probe && mittel > probe.mittel * .88) { faellig = probe.guete; probe = 'fest'; return; } // hat nichts gebracht (etwa Stromsparmodus mit 30 Bildern): zurück
  if (mittel > 24 && guete > .45) { probe = { mittel, guete }; faellig = guete * .78; } else probe = null;
}
function gueteSetzen() { guete = faellig; faellig = 0; schaerfeSetzen(); } // immer vor dem Zeichnen, sonst blitzt ein leeres Bild auf

// ---------- Ablauf ----------
export function tischAuf() {
  nachtEnde(); delete A.S.bericht; A.modus = 'tisch'; A.verlauf = Ti.verlaufAus(T()); Ti.leeren(); $('morgen').hidden = true; $('ui').classList.remove('weg'); A.werk = T().schnitte.length || T().falze.length >= R.falzeFrei(A.S) ? 'schneiden' : 'falten';
  szenenWechsel(); Ti.einpassen(true); Ti.neuMalen(); Ti.herein(); K.geraeusch('auf', { v: .5, h: .2 }); if (A.ruhe) A.blick = { ...A.ziel }; leiste(); lehre(); neueArten(); Ti.auftaktStellen(); sichern();
  const l = A.S.album, m = l[l.length - 1], hier = l.slice(0, -1).filter(o => o.land === A.S.land.nr), loecher = o => G.loecher(G.mondRaster(o, 96)); K.stimmung(A.S.land.nr, R.festHeute(A.S)); K.phase('tisch'); K.plattenspieler(m ? loecher(m) : null, () => hier.length ? loecher(K.eins(hier)) : null);
}
function neueArten() { // Neues stellt sich einmal vor
  const { S } = A; if (S.tag?.offen) return; if (R.offeneWuensche(S)[0]?.art === 'land' && S.gesehen.gross !== S.land.nr && !S.wahl) { S.gesehen.gross = S.land.nr; return bogenAuf('gross'); } const da = new Set(S.pflanzen.map(p => p.art)); if (S.nebel.length) da.add('n'); for (const a of 'bxv') da.delete(a); const fest = R.festHeute(S);
  if (fest && !S.gesehen['fest-' + fest]) { S.gesehen['fest-' + fest] = 1; return bogenAuf('fest', fest); }
  for (const a of da) if (!S.gesehen[a]) { S.gesehen[a] = 1; return bogenAuf('neu', a); }
  if (S.nacht === 7 && !S.gesehen.app && navigator.standalone === false) { S.gesehen.app = 1; return bogenAuf('app'); }
}
function weiterOderTisch() { nachtrag = A.S.bericht; tischAuf(); if (A.S.falze >= R.MOND_FALZE && !A.S.ende) { nachtrag = null; bogenZu(); finale(() => { $('feier').hidden = true; offenes(); }); } else offenes(); }
function offenes() {
  const { S } = A;
  if (nachtrag && !nachtrag.da) { if (!bogenOffen()) { nachtrag.da = 1; bogenAuf('nachtrag', nachtrag); } return; }
  if (nachtrag) { const l = nachtrag.erf; nachtrag = null; return feiern(l, () => { leiste(); offenes(); }); }
  if (begruessen()) return; if (S.wahl) bogenAuf('weiter'); else if (S.angebot.length && !T().falze.length && !T().schnitte.length && !S.tag?.offen && !bogenOffen()) bogenAuf('papier');
}
export function weiterziehen(nr, e) {
  const { S, W, H } = A; if (!S.wahl) return; const mond = S.album[nr] || S.album[S.album.length - 1], m = platzImBild(W, H);
  const alt = A.ruhe ? null : standbild(() => landschaft(cv, { ...S, tag: null }, mond, W, H, { ...m, p: Math.min(1.5, A.P * guete), ohneMond: true }));
  if (!R.weiterziehen(S, nr, e)) return; sichern(); $('bogen').scrollTop = 0; bogenZu(); nachtEnde(); $('morgen').hidden = true; $('ui').classList.add('weg'); K.stimmung(S.land.nr);
  szenenWechsel(); Ti.einpassen(true); umziehen({ alt, mond, danach: () => { tischAuf(); offenes(); } });
}

// ---------- Standbilder ----------
// Die große Bühne malt kurz etwas anderes und steht danach wieder da wie vorher
function standbild(malen) { const c = malen(); schaerfeSetzen(); szenenWechsel(); if (A.modus === 'start') startBauen(); return c; }
export const mondUeberLand = (o, b, h, p = 1) => standbild(() => landschaft(cv, landZu(A.S, o), o, b, h, { p, r: b * .27, my: b * .31, R: b * .5, gy: h * .755 }));
export const neuesLand = (s, o, b, h, p = 1) => standbild(() => landschaft(cv, s, o, b, h, { p, r: b * .19, my: b * .215, R: b * .45, gy: h * .7, kipp: .62, hell: .55 }));
export async function teilen(mond, text) {
  const a = leinwand(1080, 1350), g = a.getContext('2d'), F = B.landFarben(mond.land); g.drawImage(mondUeberLand(mond, 1080, 1350), 0, 0);
  const v = g.createLinearGradient(0, 1060, 0, 1350); v.addColorStop(0, F.h[0] + '00'); v.addColorStop(.75, F.h[0] + 'e6'); g.fillStyle = v; g.fillRect(0, 1060, 1080, 290);
  g.fillStyle = F.l; g.textAlign = 'center'; g.font = '64px Schnitt'; g.fillText(text, 540, 1252, 1000); g.font = `30px ${O.SCHRIFT}`; g.globalAlpha = .85; g.fillText('Papiermond', 540, 1306);
  const b = await new Promise(j => a.toBlob(j, 'image/png')), d = new File([b], 'papiermond.png', { type: 'image/png' });
  try { if (navigator.canShare?.({ files: [d] })) return void await navigator.share({ files: [d], text }); } catch { return; }
  const u = URL.createObjectURL(b), x = document.createElement('a'); x.href = u; x.download = 'papiermond.png'; x.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}

// ---------- Knöpfe ----------
for (const [k, f] of Object.entries({
  'k-tau': () => A.S.nacht < 4 ? sage('Dein Tau. Sammle noch ein wenig, bald kannst du damit etwas ausbauen.') : bogenAuf('ausbau'), 'k-blatt': () => bogenAuf('blatt'), 'k-himmel': () => bogenAuf('himmel'), 'k-menue': () => bogenAuf('menue'),
  'k-zurueck': Ti.zurueckNehmen, 'k-lage': Ti.eineLage, 'k-hoch': () => hochMitIhm(),
  'w-falten': () => werkzeug('falten'), 'w-schneiden': () => werkzeug('schneiden')
})) $(k).onclick = f;
function werkzeug(w) { // geht es heute nicht mehr, sagt der Knopf warum
  const nein = $('w-' + w).getAttribute('aria-disabled') === 'true'; K.geraeusch('leg', { v: nein ? .15 : .3 }); if (nein) return sage(w === 'schneiden' ? 'Mehr Schnitte gibt es heute nicht. Häng den Mond auf.' : T().schnitte.length ? 'Nach dem ersten Schnitt lässt sich nicht mehr falten.' : 'Mehr Falze hält das Blatt heute nicht. Jetzt schneiden.');
  A.werk = w; leiste(); lehre();
}
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && A.modus === 'tisch' && !bogenOffen() && !A.zeig && $('feier').hidden) { e.preventDefault(); Ti.zurueckNehmen(); } });

export const spiel = {
  get S() { return A.S; }, get N() { return A.N; }, jetzt, sichern, leiste, sage, teilen, weiterziehen, mondUeberLand, neuesLand,
  gekauft() {
    const { S } = A; if (A.N === null) { szenenWechsel(); Ti.einpassen(); Ti.neuMalen(); if (A.werk === 'schneiden' && !T().schnitte.length && T().falze.length < R.falzeFrei(S)) A.werk = 'falten'; leiste(); lehre(); if (!bogenOffen()) neueArten(); else spaeterNeu = true; } else if (letzterMorgen()) leiste();
    sichern();
  },
  feiern,
  papier(p) { papierNehmen(p); Ti.einpassen(); Ti.neuMalen(); Ti.auftaktStellen(); leiste(); },
  neues() { if (A.modus !== 'tisch') return; neueArten(); if (!bogenOffen()) offenes(); },
  danach() { if (A.modus === 'tisch') leiste(); if (A.modus === 'tisch' && !bogenOffen() && !A.zeig && $('feier').hidden) offenes(); },
  uebernehmen(s) { A.S = s; veraltet = false; nachtEnde(); sichern(); messen(); K.lautstaerke(s.opt.ton); K.hintergrund(s.opt.hinten); K.stimmung(s.land.nr, R.festHeute(s)); weiterOderTisch(); },
  tag() { bogenZu(); if (R.tagOeffnen(A.S, R.tagName(jetzt()))) { sichern(); tischAuf(); } },
  zu() { if (spaeterNeu && A.modus === 'tisch') { spaeterNeu = false; neueArten(); } },
  ton(v) { A.S.opt.ton = v; K.lautstaerke(v); sichern(); },
  hinten(v) { A.S.opt.hinten = v; K.hintergrund(v); sichern(); }
};
let spaeterNeu = false;

// ---------- Bildtakt ----------
let zeit = 0;
function bild(t) {
  const echt = Math.max(0, t - zeit) || 16, tempo = PRUEF ? +(arg.get('tempo') || 1) : 1, dt = Math.min(60, echt) * tempo; zeit = t;
  try {
    if (Z.verloren()) return; if (faellig) gueteSetzen();
    if (A.modus === 'start') startZeichnen(t);
    else if (A.modus === 'nacht' && A.N) { nachtZeichnen(Math.min(260, echt) * tempo, Math.min(60, echt)); gueteWaechter(echt); }
    else if (A.modus === 'morgen') { if (A.N && !(A.ruhe && !A.dreck)) { A.dreck = false; nachtZeichnen(0, Math.min(60, echt)); gueteWaechter(echt); } }
    else if (A.modus === 'umzug') umzugZeichnen(dt);
    else Ti.tischZeichnen(dt);
  } finally { requestAnimationFrame(bild); }
}
function anfang() {
  const l = D.laden(speicher); A.S = l.s || R.neuesSpiel(PRUEF && arg.get('saat') ? +arg.get('saat') : (Math.random() * 2 ** 31) | 0, jetzt()); const { S } = A;
  Z.starten(cv, !(PRUEF && arg.has('ohnegl'))); cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { Z.aufbauen(); Y.vergessen(); if (A.N) A.N.unten = A.N.strahl = null; messen(); });
  M.faerben(S); M.faserAnlegen(); $('ui').hidden = false; $('ui').classList.add('weg'); messen(); K.lautstaerke(S.opt.ton); K.hintergrund(S.opt.hinten); K.vorladen();
  if (S.nacht > 1 || S.tisch.falze.length) $('k-start').textContent = 'Weiter';
  if (l.kaputt) $('start-klein').textContent = 'Der alte Spielstand war nicht lesbar. Im Menü kannst du einen Sicherungscode einspielen.'; else if (l.gesperrt) $('start-klein').textContent = 'Dieser Browser erlaubt kein Speichern.';
  $('k-start').onclick = () => {
    if (veraltet) return location.reload(); K.wecken(); K.lautstaerke(S.opt.ton); K.hintergrund(S.opt.hinten); K.stimmung(S.land.nr, R.festHeute(S)); $('start').hidden = true; A.modus = 'tisch'; messen(); document.fonts?.ready.then(() => { if (A.modus === 'tisch') messen(); });
    zurueck(); sichern(); weiterOderTisch(); try { navigator.storage?.persist?.(); } catch { /* freiwillig */ }
  };
  for (const f of ['20px Schnitt', '700 15px Averia']) document.fonts?.load(f).catch(() => {}); requestAnimationFrame(bild);
}
let messUhr = 0; addEventListener('resize', () => { if (!A.S) return; messen(); clearTimeout(messUhr); messUhr = setTimeout(messen, 250); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { sichern(); K.schlafen(); return; } K.wecken(); zeit = performance.now(); if (veraltet) return location.reload(); if (!['tisch', 'morgen', 'nacht'].includes(A.modus)) return;
  zurueck(); if (A.modus === 'tisch' && !A.zeig) { Ti.neuMalen(); leiste(); begruessen(); } else if (A.modus === 'morgen') begruessen();
});
addEventListener('pagehide', sichern);
for (const a of ['gesturestart', 'dblclick']) document.addEventListener(a, e => e.preventDefault());
bogenEinrichten(spiel);
if (PRUEF) window.papiermond = {
  // Nur mit ?pruefen: vorspulen, Uhr stellen, Tisch auslesen
  get stand() { return A.S; }, get modus() { return A.modus; }, get marken() { return Ti.markenJetzt(); }, get blick() { return A.blick; }, get nacht() { return A.N; }, get auskunft() { return Ti.auskunftJetzt(); }, get wort() { return Ti.wortJetzt(); }, get kleiner() { return Ti.kleinerJetzt(); }, get guete() { return guete; }, set guete(g) { faellig = g; probe = 'fest'; }, A,
  get bereit() { return A.modus === 'tisch' && !Ti.laeuft() && !Ti.auftaktLaeuft() && Math.abs(A.blick.s - A.ziel.s) + Math.abs(A.blick.y - A.ziel.y) + Math.abs(A.blick.x - A.ziel.x) < 1; },
  vorspulen(n, art = 'mittel') { const { S } = A, z = R.zufall({ rng: S.nacht * 31 + 5 }); for (let i = 0; i < n; i++) nachtSpielen(S, art, z); for (const a of S.pflanzen) S.gesehen[a.art] = 1; for (const f in R.FESTE) S.gesehen['fest-' + f] = 1; S.gesehen.gross = S.land.nr; S.zeit = jetzt(); sichern(); bogenZu(); $('feier').hidden = true; weiterOderTisch(); },
  uhrVor(h) { A.versatz += h * 36e5; }, tau(n) { A.S.tau += n; leiste(); }, R, G, zahl, tagesMeister, nachtklang: K.nachtstand
};
anfang();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  let hatte = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hatte) { hatte = true; return; } const w = () => { if (['nacht', 'auf', 'umzug'].includes(A.modus) || Ti.beschaeftigt() || A.zeig) return setTimeout(w, 800); sichern(); location.reload(); }; w(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { if (!r) return; const p = () => r.update().catch(() => {}); document.addEventListener('visibilitychange', () => { if (!document.hidden) p(); }); setInterval(p, 18e5); }).catch(() => {});
}
