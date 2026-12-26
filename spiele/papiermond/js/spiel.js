// Der Spielablauf: Tisch (falten, schneiden) -> Aufklappen -> Nacht -> Morgen.
import * as G from './geo.js';
import * as R from './regeln.js';
import * as B from './bild.js';
import * as K from './klang.js';
import * as D from './stand.js';
import { besterZug, nachtSpielen } from './bot.js';
import { bogenAuf, bogenZu, bogenOffen, einrichten as bogenEinrichten, papiere } from './boegen.js';

const $ = i => document.getElementById(i), cv = $('bild'), c = cv.getContext('2d');
const arg = new URLSearchParams(location.search), PRUEF = arg.has('pruefen');
let versatz = 0; // nur für Prüfläufe: verstellte Uhr
const jetzt = () => Date.now() + versatz;
const speicher = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem() { throw 0; } }; } })();

let S = null, W = 0, H = 0, P = 1, feld = { x: 0, y: 0, w: 1, h: 1 };
let modus = 'start', werk = 'falten', verlauf = [], zeig = null, lernt = 0;
let blick = { x: 0, y: 0, s: 100 }, ziel = { x: 0, y: 0, s: 100 };
let papier = null, schatten = null, rueck = null, unterlage = null, land = null, himmel = null, marken = [];
let griff = null, falzLauf = null, strich = null, schnipsel = [], worte = [], wecker = [], N = null, dreck = true, ruhe = matchMedia('(prefers-reduced-motion:reduce)').matches;
const zahl = R.zahl, esc = t => String(t).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));

// ---------- Speichern ----------
let warnung = false, veraltet = false;
// Schreibt ein anderes Fenster, hält dieses still und überschreibt nichts
addEventListener('storage', e => { if (e.key !== 'papiermond.stand' || modus === 'start') return void (e.key === 'papiermond.stand' && e.newValue && (veraltet = true)); veraltet = true; bogenAuf('tabs'); });
let rueckkehr = null;
function zurueck() { // war das Spiel zu, im Hintergrund oder lag es offen da: der letzte Mond hat weiter geschienen
  const w = S && !zeig ? R.nachgeholt(S, jetzt()) : null; if (!w) return; sichern(); if (w.stunden > .5 && S.nacht > 3) rueckkehr = w;
}
function begruessen() { if (!rueckkehr || bogenOffen()) return false; const w = rueckkehr; rueckkehr = null; bogenAuf('wieder', w); return true; }
export function sichern() {
  if (zeig || !S || veraltet) return;
  if (!D.speichern(speicher, S) && !warnung) { warnung = true; sage('Achtung: Dieser Browser speichert gerade nicht. Hol dir im Menü einen Sicherungscode.'); }
}
// ---------- Maße ----------
function messen() {
  W = innerWidth; H = innerHeight; P = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * P); cv.height = Math.round(H * P);
  const r = $('feld').getBoundingClientRect(); feld = { x: r.left, y: r.top, w: r.width, h: r.height };
  himmel = B.himmelBild(Math.round(W * P), Math.round(H * P), B.farben(S), S.land.nr); land = null;
  if (N) nachtMasse(); einpassen(true); neuMalen();
}
const landHolen = () => land ||= B.landBild(S, Math.min(1400, Math.round(Math.max(W, H) * P * .8)));

// ---------- Tisch ----------
const T = () => S.tisch, falzeJetzt = () => T().falze.slice(0, T().tiefe);
let lagenJetzt = [], ecken = [], weit = 1.04;
function neuMalen() {
  if (!S) return;
  const t = T(); weit = B.weite(t.falze); const gr = Math.min(1900, Math.round(blickGroesse() * P * 2 * weit));
  lagenJetzt = G.lagen(t.falze, t.tiefe);
  papier = B.papierBild(t, S.papier, t.tiefe, gr, weit); unterlage = unterlageBild(t.tiefe, gr);
  if (unterlage) { const g = papier.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop'; g.drawImage(unterlage, 0, 0); }
  rueck = B.leinwand(gr, gr); const g = rueck.getContext('2d'); g.drawImage(papier, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(110,75,40,.2)'; g.fillRect(0, 0, gr, gr);
  const sg = Math.round(gr * .3), k = Math.round(sg * 1.2), r = (k - sg) / 2; schatten = B.leinwand(k, k); const h = schatten.getContext('2d'); h.shadowColor = 'rgba(0,0,0,.6)'; h.shadowBlur = 26 * sg / (blickGroesse() * 2 * weit); h.shadowOffsetX = k * 2; h.drawImage(papier, r - k * 2, r, sg, sg);
  ecken = eckenFinden(lagenJetzt); markenLegen(); dreck = true;
}
const blickGroesse = () => ziel.s;
function markenLegen() {
  const f = falzeJetzt(), rp = R.radius(S), l = [];
  for (const p of S.pflanzen) {
    const [x, y] = G.abbilden(f, [p.x, p.y]), nah = l.find(m => Math.hypot(m.x - x, m.y - y) < rp * .42 && m.art === p.art && (m.zu === (p.ruht > 0)));
    if (nah) { nah.alle.push(p); if (p.lv > nah.p.lv) nah.p = p; } else l.push({ x, y, art: p.art, zu: p.ruht > 0, p, alle: [p] });
  }
  const rang = { p: 0, g: 1, b: 2, z: 3, u: 4, f: 5, k: 6, s: 7 };
  marken = l.sort((a, b) => (a.zu ? 0 : 1) - (b.zu ? 0 : 1) || rang[a.art] - rang[b.art]);
}
function unterlageBild(k, gr) { // Wasser und Nebel scheinen durchs Papier, mitgefaltet
  const wa = R.wasser(S); if (!wa && !S.nebel.length) return null;
  let a = B.leinwand(gr, gr), g = a.getContext('2d'); const m = gr / 2 / weit;
  if (wa) { const w = Math.round(m * 2.08); g.globalAlpha = .34; g.drawImage(B.wasserBild(S, w, '#3c78a5'), (gr - w) / 2, (gr - w) / 2); g.globalAlpha = 1; }
  g.translate(gr / 2, gr / 2);
  for (const n of S.nebel) { const v = g.createRadialGradient(n.x * m, n.y * m, 0, n.x * m, n.y * m, n.r * m); v.addColorStop(0, 'rgba(95,100,115,.62)'); v.addColorStop(.85, 'rgba(95,100,115,.5)'); v.addColorStop(1, 'rgba(95,100,115,0)'); g.fillStyle = v; g.beginPath(); g.arc(n.x * m, n.y * m, n.r * m, 0, 7); g.fill(); }
  for (let i = 0; i < k; i++) {
    const f = T().falze[i], b = B.leinwand(gr, gr), h = b.getContext('2d'); h.translate(gr / 2, gr / 2);
    h.save(); halbe(h, f, m, 1); h.drawImage(a, -gr / 2, -gr / 2);
    klappMatrix(h, f, m, -1); h.save(); halbe(h, f, m, -1); h.drawImage(a, -gr / 2, -gr / 2); h.restore(); h.restore(); a = b;
  }
  return a;
}
function halbe(g, f, m, vz) { // Halbebene als Ausschnitt; vz 1: Seite, die liegen bleibt
  const tx = -f.ny, ty = f.nx, x = f.nx * f.d, y = f.ny * f.d, q = 4; g.beginPath();
  g.moveTo((x + tx * q) * m, (y + ty * q) * m); g.lineTo((x - tx * q) * m, (y - ty * q) * m); g.lineTo((x - tx * q - f.nx * q * vz) * m, (y - ty * q - f.ny * q * vz) * m); g.lineTo((x + tx * q - f.nx * q * vz) * m, (y + ty * q - f.ny * q * vz) * m); g.closePath(); g.clip();
}
function klappMatrix(g, f, m, k) { const e = k - 1; g.transform(1 + e * f.nx * f.nx, e * f.nx * f.ny, e * f.nx * f.ny, 1 + e * f.ny * f.ny, -e * f.d * f.nx * m, -e * f.d * f.ny * m); }
function eckenFinden(lg) {
  const l = [];
  for (const p of lg) for (let i = 0; i < p.length; i++) {
    const a = p[(i + p.length - 1) % p.length], b = p[i], d = p[(i + 1) % p.length], w = Math.abs(Math.atan2((b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]), (b[0] - a[0]) * (d[0] - b[0]) + (b[1] - a[1]) * (d[1] - b[1])));
    if (w > .45 && !l.some(q => Math.hypot(q[0] - b[0], q[1] - b[1]) < .03)) l.push(b); if (l.length > 60) return l;
  }
  return l;
}
function einpassen(sofort) {
  if (!S) return;
  let a = 9, b = 9, d = -9, e = -9; for (const p of G.lagen(T().falze, T().tiefe)) for (const q of p) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); d = Math.max(d, q[0]); e = Math.max(e, q[1]); }
  const rand = Math.min(26, feld.w * .05), s = Math.max(40, Math.min((feld.w - rand * 2) / (d - a), (feld.h - rand * 2) / (e - b), Math.min(feld.w, feld.h) * 1.7));
  ziel = { s, x: feld.x + feld.w / 2 - (a + d) / 2 * s, y: feld.y + feld.h / 2 - (b + e) / 2 * s };
  if (sofort || ruhe) blick = { ...ziel };
}
const zuPapier = e => [(e.clientX - blick.x) / blick.s, (e.clientY - blick.y) / blick.s];

// ---------- Finger ----------
let finger = null;
cv.addEventListener('pointerdown', e => {
  K.wecken(); if (finger !== null || zange) return;
  if (modus === 'nacht') { if (N) N.eile = 5; return; }
  if (modus !== 'tisch' || falzLauf || zeig) return;
  finger = e.pointerId; try { cv.setPointerCapture(finger); } catch { /* egal */ }
  const p = zuPapier(e);
  if (werk === 'falten') greifen(p); else { strich = [p]; letzterTon = p; }
  dreck = true;
});
// Ohne das hält der Browser einen schnellen Strich für Schwung und verschluckt den nächsten Tipp
let zange = null;
const naeher = (s, mx, my, v) => { // Papierpunkt unter den Fingern bleibt unter den Fingern
  const k = Math.max(zange?.fit || 0, Math.min(1200, s)) / v.s; ziel = { s: v.s * k, x: mx - (v.mx - v.x) * k, y: my - (v.my - v.y) * k }; blick = { ...ziel }; dreck = true;
};
const passend = () => { const z = { ...ziel }, b = { ...blick }; einpassen(); const s = ziel.s; ziel = z; blick = b; return s; };
cv.addEventListener('touchstart', e => { if (e.touches.length !== 2 || modus !== 'tisch' || falzLauf || zeig) return; const [a, b] = e.touches; griff = null; strich = null; finger = null; zange = { fit: passend(), d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), ...blick, mx: (a.clientX + b.clientX) / 2, my: (a.clientY + b.clientY) / 2 }; dreck = true; }, { passive: false });
cv.addEventListener('touchmove', e => { if (!zange || e.touches.length !== 2) return; const [a, b] = e.touches; naeher(zange.s * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / zange.d, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, zange); }, { passive: false });
for (const a of ['touchend', 'touchcancel']) cv.addEventListener(a, e => { if (!zange || e.touches.length > 1) return; const fit = zange.fit; zange = null; if (blick.s <= fit * 1.04) einpassen(); neuMalen(); });
let radUhr = 0;
cv.addEventListener('wheel', e => { if (modus !== 'tisch' || falzLauf || zeig || griff || strich) return; zange = { fit: passend() }; naeher(blick.s * Math.exp(-e.deltaY * .0016), e.clientX, e.clientY, { ...blick, mx: e.clientX, my: e.clientY }); const fit = zange.fit; zange = null; clearTimeout(radUhr); radUhr = setTimeout(() => { if (modus !== 'tisch') return; if (blick.s <= fit * 1.04) einpassen(); neuMalen(); }, 180); }, { passive: true });
for (const a of ['touchstart', 'touchmove', 'touchend']) cv.addEventListener(a, e => e.cancelable && e.preventDefault(), { passive: false });
let letzterTon = [0, 0];
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== finger || zange) return;
  for (const q of e.getCoalescedEvents?.() || [e]) {
    const p = zuPapier(q);
    if (griff) ziehen(p);
    else if (strich) { const l = strich[strich.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) * blick.s > 2.5) strich.push(p); const w = Math.hypot(p[0] - letzterTon[0], p[1] - letzterTon[1]) * blick.s; if (w > 46) { letzterTon = p; if (G.aufPapier(lagenJetzt, p)) K.schere(w / 300); } }
  }
  dreck = true;
});
const los = e => { if (e.pointerId !== finger) return; finger = null; if (griff) falzFertig(e.type === 'pointercancel'); if (strich) { const s = strich; strich = null; if (e.type !== 'pointercancel') schnittFertig(s); } dreck = true; };
cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);

function fangen(p, weite, ausser) { // Blüten ziehen am stärksten, dann Ecken
  const w = weite / blick.s; let best = null;
  for (const m of marken) { const d = Math.hypot(m.x - p[0], m.y - p[1]) * (m.zu || m.art === 's' ? 1.5 : 1); if (d < w && (!ausser || Math.hypot(m.x - ausser[0], m.y - ausser[1]) > .02) && (!best || d < best.d)) best = { d, p: [m.x, m.y], m }; }
  if (!best) for (const q of ecken) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < w * .8 && (!ausser || Math.hypot(q[0] - ausser[0], q[1] - ausser[1]) > .02) && (!best || d < best.d)) best = { d, p: q }; }
  return best;
}
function greifen(p) {
  if (T().schnitte.length) return sage('Nach dem ersten Schnitt lässt sich nicht mehr falten.');
  if (T().falze.length >= R.falzeFrei(S)) return sage('Mehr Falze hält das Blatt heute nicht. Jetzt schneiden.');
  const f = fangen(p, 30); let a = f ? f.p : p;
  if (!f && !G.aufPapier(lagenJetzt, p)) { let b = null; for (const l of lagenJetzt) for (const q of l) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!b || d < b.d) b = { d, q }; } if (b.d * blick.s > 44) return; a = b.q; }
  griff = { a, b: a, f: null, von: f?.m || null, auf: null, start: p }; K.geraeusch(K.eins(['schieb1', 'schieb2']), { v: .35 });
}
function ziehen(p) {
  const q = [griff.a[0] + p[0] - griff.start[0], griff.a[1] + p[1] - griff.start[1]], n = fangen(q, 22, griff.a);
  griff.b = n ? n.p : q; const vor = griff.auf; griff.auf = n?.m || (n ? 'ecke' : null);
  if (griff.auf && griff.auf !== vor) { K.geraeusch('leg1', { v: .4 }); navigator.vibrate?.(8); }
  griff.f = Math.hypot(griff.b[0] - griff.a[0], griff.b[1] - griff.a[1]) * blick.s > 14 ? G.falzVon(griff.a, griff.b) : null;
  if (griff.f && !n && !T().tiefe && Math.abs(griff.f.d) < .05) griff.f.d = 0; // rastet in der Mitte ein
}
function falzFertig(abbruch) {
  const g = griff; griff = null; const f = g.f; if (!f) return;
  if (abbruch || !G.falzGueltig(falzeJetzt(), f)) { K.geraeusch('leg2', { v: .3 }); if (!abbruch) sage('Dafür liegt zu wenig Papier auf einer Seite.'); falzLauf = { f, von: -1, nach: 1, t: 0, d: 220, fertig() {} }; return; }
  zugFalten(f);
}
const verlaufAus = t => [...t.falze.slice(t.frei).map((_, i) => ({ ...t, falze: t.falze.slice(0, t.frei + i), schnitte: [], tiefe: t.frei + i })), ...t.schnitte.map((k, i) => ({ ...t, schnitte: t.schnitte.slice(0, i), tiefe: k.tiefe }))].map(o => JSON.stringify(o)); // nach dem Neuladen
function merken() { verlauf.push(JSON.stringify(T())); }
function zugFalten(f) {
  merken(); R.falten(S, f); K.geraeusch(K.eins(['falz1', 'falz2']), { v: .9, h: .25 }); K.geraeusch('leg1', { v: .5, in: .12 });
  const l = T().falze.length; K.zunge(K.stufe(l), { v: .3, weich: .5, in: .1 });
  einpassen(); neuMalen(); if (T().falze.length >= R.falzeFrei(S)) werk = 'schneiden'; leiste(); lehre(); if (!zeig) sichern();
}
function schnittFertig(s) {
  if (s.length < 5) return sage('Zieh mit dem Finger um das, was herausfallen soll.');
  if (T().schnitte.length >= R.schnitteFrei(S)) return sage('Mehr Schnitte gibt es heute nicht. Häng den Mond auf.');
  const f = falzeJetzt(), poly = G.strichZuSchnitt(f, G.glaetten(s, 1.6 / blick.s)), fl = poly && G.flaeche(poly);
  if (!poly || fl * blick.s ** 2 < 90) return sage('Zieh mit dem Finger um das, was herausfallen soll.');
  if (!lagenJetzt.some(l => l.some(p => G.inPoly(poly, p[0], p[1]))) && !poly.some(p => G.aufPapier(lagenJetzt, p))) return sage('Der Schnitt hat das Papier verfehlt.');
  zugSchneiden(poly);
}
function zugSchneiden(poly) {
  const alt = papier; merken(); R.schneiden(S, poly);
  let mx = 0, my = 0;
  const e = R.scheinen(S, { falze: T().falze, schnitte: T().schnitte, papier: S.papier }), nr = T().schnitte.length - 1, k = e.schnitte[nr];
  if (!zeig && !e.raster.wem.includes(nr)) { Object.assign(T(), JSON.parse(verlauf.pop())); return sage('Hier ist schon ein Loch. Der Schnitt zählt nicht.'); }
  const n = k.treffer.length, wach = k.geweckt.length;
  for (const p of poly) { mx += Math.max(-1, Math.min(1, p[0])) / poly.length; my += Math.max(-1, Math.min(1, p[1])) / poly.length; }
  schnipsel.push({ poly, bild: alt, w: weit, t: 0, x: mx, y: my, dreh: (Math.random() - .5) * 2 });
  K.geraeusch('schnitt1', { v: .5 }); K.geraeusch('auf1', { v: .35, in: .15, h: .3 });
  for (let i = 0; i < Math.min(n, 14); i++) K.zunge(K.stufe(i % 12), { v: .3, in: .12 + i * .055, x: mx, weich: .2 });
  if (wach) K.wehe();
  worte.push({ x: mx, y: my, t: 0, text: wach ? 'Hier schläft jemand' : n ? (n === 1 ? '1 Blüte' : n + ' Blüten') : 'Saat', schlecht: !!wach });
  neuMalen(); leiste(); lehre(); if (!zeig) sichern();
}
$('k-zurueck').onclick = () => { if (!verlauf.length || modus !== 'tisch') return; Object.assign(T(), JSON.parse(verlauf.pop())); K.geraeusch('falz3', { v: .5, r: .9 }); schnipsel = []; einpassen(); neuMalen(); werk = T().schnitte.length || T().falze.length >= R.falzeFrei(S) ? 'schneiden' : 'falten'; leiste(); lehre(); sichern(); };
$('k-lage').onclick = () => { if (falzLauf || modus !== 'tisch' || !T().tiefe) return; merken(); lageAuf(330, () => { leiste(); sichern(); }); };
$('w-falten').onclick = () => { werk = 'falten'; leiste(); lehre(); }; $('w-schneiden').onclick = () => { werk = 'schneiden'; leiste(); lehre(); };
$('k-hoch').onclick = () => hochMitIhm();
function lageAuf(d, danach) {
  const t = T(), f = t.falze[t.tiefe - 1]; t.tiefe--; neuMalen(); einpassen();
  K.geraeusch(K.eins(['falz1', 'falz2', 'falz3', 'auf2']), { v: .7, r: 1.1, h: .3 }); K.zunge(K.stufe(t.falze.length - t.tiefe + 1), { v: .35, weich: .4 });
  falzLauf = { f, von: -1, nach: 1, t: 0, d, fertig: danach };
}

// ---------- Leiste und Hinweise ----------
let hinweisFest = '', hinweisUhr = 0;
export function sage(t, fest) { const h = $('hinweis'); if (fest) hinweisFest = t; h.textContent = t; clearTimeout(hinweisUhr); if (!fest) hinweisUhr = setTimeout(() => { h.textContent = hinweisFest; }, 3600); }
export function leiste() {
  if (!S) return; const t = T(), F = R.falzeFrei(S), C = R.schnitteFrei(S), da = !!t.schnitte.length;
  $('tau').textContent = zahl(S.tau); $('dicke').textContent = R.dickeText(S.falze);
  $('k-tau').hidden = S.nacht < 4; $('k-blatt').hidden = S.nacht < 4; $('k-himmel').hidden = !S.album.length;
  $('tau-punkt').hidden = !Object.keys(R.AUSBAU).some(a => S.ausbau[a] < R.AUSBAU[a].max && R.kosten(S, a) <= S.tau) || !!S.tag?.offen || !!zeig;
  $('n-falten').textContent = `${t.falze.length}/${F}`; $('n-schneiden').textContent = `${t.schnitte.length}/${C}`;
  $('w-falten').disabled = da || t.falze.length >= F; $('w-schneiden').disabled = t.schnitte.length >= C;
  $('w-falten').classList.toggle('an', werk === 'falten'); $('w-schneiden').classList.toggle('an', werk === 'schneiden');
  $('k-zurueck').disabled = !verlauf.length; $('k-hoch').disabled = !da && !zeig; $('k-lage').hidden = !(da && t.tiefe && t.schnitte.length < C) || S.nacht < 5;
  $('k-hoch').classList.toggle('ruf', da && S.nacht < 3); $('k-hoch').textContent = zeig ? 'Zurück zum Morgen' : S.tag?.offen ? 'Tagesmond aufhängen' : 'Mond aufhängen';
  $('wuensche').innerHTML = S.nacht >= 4 && !S.tag?.offen && !zeig ? R.offeneWuensche(S).slice(0, 3).map(w => `<div><span>${esc(R.WUNSCHTEXT[w.art](w.ziel))}</span><b>${zahl(Math.min(w.ist, w.ziel))}</b></div>`).join('') : '';
  const kopf = document.querySelector('header'); kopf.className = ''; for (const k of ['eng', 'enger']) if (kopf.scrollWidth > kopf.clientWidth + 1) kopf.className += ' ' + k;
  const p = R.PAPIERE[S.papier]; $('papierzeile').innerHTML = S.tag?.offen ? `<b>Mond des Tages</b>, Versuch ${S.tag.versuche + 1} von 3` : S.nacht >= 6 ? `<b>${p.name}</b>: ${p.plus}${p.minus ? ', ' + p.minus : ''}` : '';
}
let geist = null; // die gezeigte Hand im Einstieg
function lehre() {
  if (zeig || !S) return; geist = null; const t = T(), offen = S.pflanzen.filter(p => p.art === 'b' && !p.ruht);
  if (S.tag?.offen) return sage('Überall auf der Welt heute dasselbe Land. Vier Falze, drei Schnitte.', 1);
  if (S.nacht === 1) {
    if (!t.falze.length) { geist = { art: 'falz', a: [offen[0].x, offen[0].y], b: [offen[1].x, offen[1].y] }; return sage('Der Mond ist ein Blatt Papier. Zieh die eine Blüte auf die andere.', 1); }
    if (!t.schnitte.length) { const m = marken.find(m => !m.zu); if (m.alle.length < 2) return sage('Knapp daneben. Tipp unten auf den Pfeil zurück und zieh die eine Blüte genau auf die andere.', 1); geist = { art: 'kreis', a: [m.x, m.y] }; return sage('Jetzt liegen sie aufeinander. Schneide im Kreis um sie herum.', 1); }
    return sage('Ein Schnitt, zwei Löcher. Häng deinen Mond auf.', 1);
  }
  if (S.nacht === 2) return sage(t.falze.length < 2 && !t.schnitte.length ? 'Heute zwei Falze. Je mehr offene Blüten aufeinander liegen, desto mehr trifft ein Schnitt. Knospen ruhen.' : t.schnitte.length ? 'Du hast noch einen zweiten Schnitt, wenn du magst.' : 'Umkreise die Stelle, an der die meisten Blüten liegen.', 1);
  if (S.nacht === 3) return sage('Fällt Licht auf leeren Boden, keimt dort Neues. Aber je größer die Löcher, desto schwächer leuchtet der Mond.', 1);
  if (S.nacht === 4) return sage('Unten stehen Wünsche. Jeder erfüllte faltet das große Blatt oben einmal mehr. Den Tau gibst du am Tropfen aus.', 1);
  if (S.nacht === 5) return sage('Mit „Eine Lage auf“ kannst du zwischen zwei Schnitten aufklappen und den nächsten einfacher setzen.', 1);
  if (S.nacht === 8) return sage('Zum genauen Schneiden kannst du das Papier mit zwei Fingern größer ziehen.', 1);
  $('ui').classList.toggle('lang', S.land.nacht < 3);
  sage(S.land.eig.map(e => R.EIGENHEITEN[e].name + (S.land.nacht < 3 ? ': ' + R.EIGENHEITEN[e].text : '')).join(S.land.nacht < 3 ? ' ' : ' · '), 1);
}

// ---------- Zeichnen: Tisch ----------
function tischZeichnen(dt) {
  const k = 1 - Math.exp(-dt / 90); let ruht = true;
  for (const q of ['x', 'y', 's']) { const d = ziel[q] - blick[q]; if (Math.abs(d) > .2) { blick[q] += d * k; ruht = false; } else blick[q] = ziel[q]; }
  if (!ruht) dreck = true;
  if (falzLauf) { falzLauf.t += dt; dreck = true; }
  const rest = schnipsel.length || worte.length || geist; if (rest) dreck = true;
  if (!dreck) return; dreck = false;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.drawImage(himmel, 0, 0, cv.width, cv.height); c.fillStyle = 'rgba(4,9,18,.42)'; c.fillRect(0, 0, cv.width, cv.height);
  c.scale(P, P); const { x, y, s } = blick, gr = s * 2 * weit, ld = s * 2.08, rp = R.radius(S);
  c.translate(x, y); c.globalAlpha = .62; c.drawImage(landHolen(), -ld / 2, -ld / 2, ld, ld); c.globalAlpha = .3;
  const F = B.farben(S), mg = Math.max(13, rp * s * 1.95);
  if (T().tiefe || falzLauf) for (const p of S.pflanzen) zeichen(p, p.x * s, p.y * s, mg * .9, F);
  c.globalAlpha = 1;
  // Papier, eventuell mit einer Klappe in Bewegung
  let f = null, q = 1;
  if (griff?.f) { f = griff.f; q = -1; }
  if (falzLauf) { f = falzLauf.f; const t = Math.min(1, falzLauf.t / falzLauf.d), w = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2; q = falzLauf.von + (falzLauf.nach - falzLauf.von) * w; }
  const sw = gr * 1.2; // der Schatten ist vorab gemalt, das spart auf schwachen Geräten
  c.save(); if (!f) c.drawImage(schatten, -sw / 2, 9 - sw / 2, sw, sw); else { c.save(); c.translate(0, 9); halbe(c, f, s, 1); c.drawImage(schatten, -sw / 2, -sw / 2, sw, sw); c.restore(); if (q < 0) { c.save(); c.translate(0, 9); klappMatrix(c, f, s, q); halbe(c, f, s, -1); c.drawImage(schatten, -sw / 2, -sw / 2, sw, sw); c.restore(); } }
  if (!f) { c.drawImage(papier, -gr / 2, -gr / 2, gr, gr); c.restore(); }
  else {
    c.save(); halbe(c, f, s, 1); c.drawImage(papier, -gr / 2, -gr / 2, gr, gr); c.restore();
    c.save(); klappMatrix(c, f, s, q); halbe(c, f, s, -1); c.drawImage(q < 0 ? rueck : papier, -gr / 2, -gr / 2, gr, gr); c.restore(); c.restore();
    const tx = -f.ny, ty = f.nx, cx = f.nx * f.d, cy = f.ny * f.d, h = Math.sqrt(Math.max(0, 1 - f.d * f.d)); c.strokeStyle = 'rgba(80,50,20,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo((cx - tx * h) * s, (cy - ty * h) * s); c.lineTo((cx + tx * h) * s, (cy + ty * h) * s); c.stroke();
  }
  // Zeichen auf dem Papier
  for (const m of marken) {
    let mx = m.x, my = m.y; if (f) { const e = G.seite(f, [mx, my]); if (e > 0) { mx += (q - 1) * e * f.nx; my += (q - 1) * e * f.ny; } }
    zeichen(m.p, mx * s, my * s, mg, F);
  }
  for (const m of marken) if (m.alle.length > 1 && m.art !== 's' && !m.zu) { let mx = m.x, my = m.y; if (f) { const e = G.seite(f, [mx, my]); if (e > 0) { mx += (q - 1) * e * f.nx; my += (q - 1) * e * f.ny; } } schild(mx * s + mg * .42, my * s - mg * .42, m.alle.length, m.zu); }
  for (const m of marken) if (m.art === 'k') schild(m.x * s, m.y * s, m.p.braucht, false, '#3d1c52'); else if (m.art === 'u') schild(m.x * s, m.y * s, m.p.nr, false, '#143a57');
  if (griff) { ring(griff.a[0] * s, griff.a[1] * s, mg * .62, 'rgba(60,35,20,.5)'); if (griff.auf) ring(griff.b[0] * s, griff.b[1] * s, mg * .74, '#c4492a', 3.5); else if (griff.f) { const g = G.klappen(griff.f, griff.a); ring(g[0] * s, g[1] * s, mg * .6, 'rgba(196,73,42,.6)'); } }
  for (const t of schnipsel) { // herausgeschnittenes Stück fällt
    t.t += dt; const e = t.t / 900; if (e >= 1) continue; c.save(); c.globalAlpha = 1 - e * e; c.translate(t.x * s, t.y * s + e * e * 240); c.rotate(t.dreh * e * 1.6); c.scale(1 - e * .25, (1 - e * .25) * Math.cos(e * 5 * t.dreh)); c.translate(-t.x * s, -t.y * s); c.beginPath(); B.weg(c, t.poly, s); c.clip(); c.drawImage(t.bild, -t.w * s, -t.w * s, t.w * 2 * s, t.w * 2 * s); c.restore();
  }
  schnipsel = schnipsel.filter(t => t.t < 900);
  if (strich && strich.length > 1) { c.lineCap = c.lineJoin = 'round'; c.beginPath(); strich.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] * s, p[1] * s)); c.strokeStyle = 'rgba(255,170,60,.5)'; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#fffbe9'; c.lineWidth = 3; c.stroke(); const a = strich[0], b = strich[strich.length - 1]; if (G.aufPapier(lagenJetzt, a) || G.aufPapier(lagenJetzt, b)) { c.setLineDash([3, 8]); c.strokeStyle = 'rgba(120,60,20,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(b[0] * s, b[1] * s); c.lineTo(a[0] * s, a[1] * s); c.stroke(); c.setLineDash([]); } }
  worte = worte.filter(w => { w.t += dt; const e = w.t / 1500; if (e >= 1) return false; schrift(w.text, w.x * s, w.y * s - 24 - e * 34, 25, w.schlecht ? '#ff9b80' : '#ffe7b0', Math.min(1, 3 - e * 3)); return true; });
  if (geist && !griff && !strich && !falzLauf) geistZeichnen(s, mg);
  if (falzLauf && falzLauf.t >= falzLauf.d) { const l = falzLauf; falzLauf = null; dreck = true; l.fertig(); }
}
function zeichen(p, x, y, g, F) { const st = B.stufeVon(p), b = B.bildchen(p.art, st, F, g * P, 'oben'); c.drawImage(b, x - g / 2, y - g / 2, g, g); }
function ring(x, y, r, f, b = 2) { c.strokeStyle = f; c.lineWidth = b; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); }
function schild(x, y, n, zu, f) { const r = W < 500 ? 8.5 : 10; c.fillStyle = f || (zu ? '#8d7b69' : '#c4492a'); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = (W < 500 ? '700 12px' : '700 14px') + ' Averia,Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x, y + .5); }
function schrift(t, x, y, g, f, a = 1) { c.globalAlpha = Math.max(0, a); c.font = `700 ${g}px Averia,Georgia,serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const m = c.getTransform(), b = c.measureText(t).width / 2 + 8, xa = Math.max(b - m.e / P, Math.min(W - b - m.e / P, x)); c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(8,14,24,.85)'; c.strokeText(t, xa, y); c.fillStyle = f; c.fillText(t, xa, y); c.globalAlpha = 1; }
let geistZeit = 0;
function geistZeichnen(s, mg) {
  geistZeit = (geistZeit + 1 / 60) % 2.6; const t = Math.min(1, Math.max(0, (geistZeit - .4) / 1.5)), e = t * t * (3 - 2 * t); let x, y;
  c.strokeStyle = 'rgba(196,73,42,.85)'; c.lineWidth = 3; c.setLineDash([2, 9]); c.lineCap = 'round'; c.beginPath();
  if (geist.art === 'falz') { const { a, b } = geist; x = a[0] + (b[0] - a[0]) * e; y = a[1] + (b[1] - a[1]) * e - Math.sin(e * 3.14) * .12; c.moveTo(a[0] * s, a[1] * s); c.quadraticCurveTo((a[0] + b[0]) / 2 * s, ((a[1] + b[1]) / 2 - .24) * s, b[0] * s, b[1] * s); }
  else { const r = R.radius(S) * 1.35, w = e * 6.6 - 1.57; x = geist.a[0] + Math.cos(w) * r; y = geist.a[1] + Math.sin(w) * r; c.arc(geist.a[0] * s, geist.a[1] * s, r * s, -1.57, w); }
  c.stroke(); c.setLineDash([]); c.globalAlpha = .92; c.fillStyle = '#fff'; c.beginPath(); c.arc(x * s, y * s, 15, 0, 7); c.fill(); c.strokeStyle = '#c4492a'; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1;
}

// ---------- Aufhängen und Nacht ----------
function hochMitIhm() {
  if (zeig) return zeigenEnde();
  if (modus !== 'tisch' || !T().schnitte.length || falzLauf) return;
  zurueck();
  modus = 'auf'; geist = null; $('ui').classList.add('weg'); K.plattenspieler(null);
  const naechste = () => T().tiefe > 0 ? lageAuf(ruhe ? 60 : Math.max(200, 400 - T().falze.length * 22), naechste) : setTimeout(nachtBeginn, ruhe ? 30 : 160);
  naechste();
}
function nachtBeginn() {
  const vonBlick = { ...blick }, mal = S.papier, warTag = !!S.tag?.offen, altLand = landHolen(), farbe = B.farben(S);
  const mitInseln = papier, rpVor = R.radius(S), e = R.aufhaengen(S, jetzt()); sichern(); // erst sichern, dann zeigen
  verlauf = [];
  e.ausbauVorher = { ...S.ausbau };
  const gr = Math.min(1200, Math.round(papier.width * 1.04 / weit)), wv = weit, mond = B.mondBild({ ...e.mond, papier: mal }, gr, e.raster), insel = B.inselBild(e.raster, gr);
  N = { e, t: 0, eile: 1, vonBlick, mond, insel, mitInseln, wv, land: altLand, F: farbe, rp: rpVor, licht: B.lichtBild(e.mond, e.raster, 700, farbe.l), warTag, naechster: 0, tau: 0, pops: [], kette: 0 };
  const F = i => e.schnitte.findIndex(k => k.treffer.includes(i)), nr = e.schnitte.map(() => 0);
  N.auf = e.vorher.filter(p => ['auf', 'mit'].includes(e.status[p.id])).map(p => ({ p, w: K.winkel(p.x, p.y), k: F(p.id) })).sort((a, b) => a.w - b.w);
  for (const a of N.auf) a.n = ++nr[a.k];
  N.wach = e.vorher.filter(p => e.status[p.id] === 'geweckt').map(p => ({ p, w: K.winkel(p.x, p.y) }));
  N.stumm = K.notenAus(G.loecher(e.raster)); N.stummNr = 0;
  N.dauer = N.auf.length > 30 ? 8200 : N.auf.length > 8 ? 6600 : 4600; N.t1 = e.raster.inseln.length ? 1000 : 60; N.t2 = N.t1 + 1000; N.t3 = N.t2 + 900; N.t4 = N.t3 + N.dauer; N.t5 = N.t4 + 700;
  N.neu = S.pflanzen.filter(p => e.neu?.includes(p.id));
  nachtMasse(); modus = 'nacht'; K.padLaut(1.6); if (e.raster.inseln.length) K.geraeusch('auf1', { v: .4 });
}
function nachtMasse() {
  const quer = W > H * 1.05, R1 = quer ? Math.min(W * .34, H * .62) : Math.min(W * .46, H * .34), r = quer ? H * .2 : Math.min(W * .34, H * .18);
  const mx = quer ? W * .36 : W / 2;
  N.m = { R: R1, q: .42, gx: mx, gy: quer ? H * .73 : H * .7, r, mx, my: quer ? H * .27 : H * .31 }; N.strahl = N.hinten = null;
}
function strahlBild() { // Lichtsäulen einmal malen, dann nur noch einblenden
  const h = .5 * P, g0 = B.leinwand(W * h, H * h), g = g0.getContext('2d'), m = N.m; g.scale(h, h); g.globalCompositeOperation = 'lighter';
  const n = Math.round(Math.min(160, (m.gy - m.my) * h / 2.5)); for (let i = 0; i <= n; i++) { const t = i / n, rx = (m.r + (m.R - m.r) * t) * 1.04, ry = (m.r + (m.R * m.q - m.r) * t) * 1.04, y = m.my + (m.gy - m.my) * t; g.globalAlpha = (3.6 * (1 - t) ** 1.1 + .7) / n; g.drawImage(N.licht, m.mx - rx, y - ry, rx * 2, ry * 2); }
  return g0;
}
const weich = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
function nachtZeichnen(dt) {
  const { m, e, F } = N; N.t += dt * N.eile * (ruhe ? 2 : 1); const t = N.t;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(himmel, 0, 0, cv.width, cv.height); c.scale(P, P);
  if (N.ziel) { const d = N.ziel - (N.hub || 0); N.hub = Math.abs(d) < .5 || ruhe ? N.ziel : (N.hub || 0) + d * .16; if (N.hub !== N.ziel) requestAnimationFrame(() => { dreck = true; }); c.translate(0, N.hub); }
  const auf = weich(N.t1, N.t2, t), hell = weich(N.t2 - 150, N.t3, t), st = Math.max(0, Math.min(1, (t - N.t3) / N.dauer)), leucht = Math.min(1.25, .55 + e.hell * .24);
  if (auf < 1) { c.fillStyle = `rgba(4,9,18,${.42 * (1 - auf)})`; c.fillRect(0, 0, W, H); }
  // Land als schwebende Scheibe aus Papierlagen. Steht alles, wird der Hintergrund einmal gemerkt.
  const steht = t >= N.t3 && !N.hub; if (steht && N.hinten) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(N.hinten, 0, 0); c.scale(P, P); } else {
  c.save(); c.globalAlpha = auf; c.translate(m.gx, m.gy + (1 - auf) * 60);
  for (let i = 5; i >= 1; i--) { c.fillStyle = B.misch(F.b, '#04070f', .3 + i * .11); c.beginPath(); c.ellipse(0, i * m.R * .022, m.R * (1 - i * .035), m.R * m.q * (1 - i * .02), 0, 0, 7); c.fill(); }
  c.save(); c.scale(1, m.q); c.drawImage(N.land, -m.R * 1.04, -m.R * 1.04, m.R * 2.08, m.R * 2.08); c.fillStyle = 'rgba(3,8,18,.2)'; c.beginPath(); c.arc(0, 0, m.R * .995, 0, 7); c.fill();
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = auf * hell * .5 * leucht; c.drawImage(N.licht, -m.R * 1.04, -m.R * 1.04, m.R * 2.08, m.R * 2.08); c.restore(); c.restore();
  // Nebelbänke
  for (const n of e.nebelVorher) { const x = m.gx + n.x * m.R, y = m.gy + n.y * m.R * m.q, r = n.r * m.R * 1.2, v = c.createRadialGradient(0, 0, 0, 0, 0, r); v.addColorStop(0, 'rgba(190,200,215,.6)'); v.addColorStop(1, 'rgba(190,200,215,0)'); c.save(); c.globalAlpha = auf; c.translate(x, y - 6); c.scale(1, .5); c.fillStyle = v; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); }
  if (steht) { N.hinten = B.leinwand(cv.width, cv.height); N.hinten.getContext('2d').drawImage(cv, 0, 0); } }
  // Pflanzen, hinten zuerst
  const gr = Math.max(30, N.rp * m.R * 3.9), offen = new Map(N.auf.map(a => [a.p.id, a]));
  if (auf > .02) for (const p of e.vorher.slice().sort((a, b) => a.y - b.y)) {
    const x = m.gx + p.x * m.R, y = m.gy + p.y * m.R * m.q + (1 - auf) * 60, a = offen.get(p.id), da = a && st > a.w;
    let q = 1, sprung = 0, w = null; if (da) { const z = (st - a.w) * N.dauer / 420; q = z < 1 ? 1 + Math.sin(z * 3.14) * .5 : 1; }
    if (p.art === 's' && e.status[p.id] === 'geweckt') { w = N.wach.find(o => o.p === p); if (st > w.w) { const z = (st - w.w) * N.dauer / 900; sprung = Math.abs(Math.sin(z * 9)) * gr * .3 * Math.max(0, 1 - z); c.globalAlpha = auf * Math.max(0, 1.3 - z); } else c.globalAlpha = auf; } else c.globalAlpha = auf * (p.art === 'g' ? .7 + .3 * Math.sin(t / 300 + p.id) : 1);
    if (p.art === 'p' && e.status[p.id] === 'verbrannt' && hell > .5) c.globalAlpha *= 1 - st;
    const stf = p.art === 'b' ? Math.min(9, p.lv) * 2 + (da ? 0 : 1) : p.art === 'z' ? ((p.paar || 0) % 5) * 2 + (da ? 0 : 1) : p.art === 'k' ? (da ? 0 : 1) : 0;
    const g = gr * (p.art === 'k' ? 1.7 : 1) * q; if (c.globalAlpha > .01) c.drawImage(B.bildchen(p.art, stf, F, gr * P * 1.2, 'seite'), x - g / 2, y - g * .95 - sprung, g, g);
  }
  if (t > N.t4) { const z = weich(N.t4, N.t5, t); c.globalAlpha = 1; for (const p of N.neu) { const g = gr * .8 * z, x = m.gx + p.x * m.R, y = m.gy + p.y * m.R * m.q; if (g > 1) c.drawImage(B.bildchen(p.art, p.art === 'b' ? 1 : B.stufeVon(p), F, gr * P, 'seite'), x - g / 2, y - g * .95, g, g); } if (!N.keimton) { N.keimton = 1; N.neu.slice(0, 8).forEach((p, i) => K.zunge(K.stufe(7 + i), { v: .16, in: i * .06, x: p.x, weich: .5, lang: 1 })); } }
  // Licht von oben
  c.globalAlpha = 1; if (hell > 0) { N.strahl ||= strahlBild(); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, hell * leucht * .9); c.drawImage(N.strahl, 0, 0, W, H); c.restore(); }
  // Der Mond: vom Tisch in den Himmel
  const bs = N.vonBlick, s = bs.s + (m.r - bs.s) * auf, x = bs.x + (m.mx - bs.x) * auf, y = bs.y + (m.my - bs.y) * auf - Math.sin(auf * 3.14) * 20;
  if (hell > 0) { N.hof ||= (() => { const l = B.leinwand(256, 256), h = l.getContext('2d'), g = h.createRadialGradient(128, 128, 21.3, 128, 128, 115.2); g.addColorStop(0, F.l + '88'); g.addColorStop(1, F.l + '00'); h.fillStyle = g; h.fillRect(0, 0, 256, 256); return l; })(); c.globalAlpha = Math.min(1, hell * leucht * .75); c.drawImage(N.hof, x - s * 3, y - s * 3, s * 6, s * 6); c.globalAlpha = hell; c.fillStyle = '#fffaea'; c.beginPath(); c.arc(x, y, s * .985, 0, 7); c.fill(); }
  c.globalAlpha = 1; const g = s * 2.08; c.drawImage(N.mond, x - g / 2, y - g / 2, g, g);
  if (N.insel && t < N.t1 + 500) { const z = Math.max(0, (t - 180) / (N.t1 + 200)); if (z < 1) { N.inselStueck ||= (() => { const l = B.leinwand(N.mond.width, N.mond.width), h = l.getContext('2d'); const q = l.width * N.wv / 1.04; h.drawImage(N.mitInseln, (l.width - q) / 2, (l.width - q) / 2, q, q); h.globalCompositeOperation = 'destination-in'; h.drawImage(N.insel, 0, 0); return l; })(); if (!N.fallton) { N.fallton = 1; K.geraeusch('auf2', { v: .6, h: .4 }); } c.save(); c.globalAlpha = 1 - z * z; c.translate(x, y + z * z * H * .5); c.rotate(z * .5); c.drawImage(N.inselStueck, -g / 2, -g / 2, g, g); c.restore(); } }
  if (t > N.t3 && t < N.t4 && S.nacht < 5 && N.eile === 1) schrift('Tippen spult vor', W / 2, H - 46, 18, '#b9c3cf');
  // Der Zeiger der Spieluhr
  if (st > 0 && st < 1) { const w = (st - .25) * Math.PI * 2, cw = Math.cos(w), sw = Math.sin(w); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = F.l; c.globalAlpha = .9; c.lineWidth = 2; c.beginPath(); c.moveTo(m.mx, m.my); c.lineTo(m.mx + cw * m.r, m.my + sw * m.r); c.stroke(); c.globalAlpha = .28; c.lineWidth = 5; c.beginPath(); c.moveTo(m.gx, m.gy); c.lineTo(m.gx + cw * m.R, m.gy + sw * m.R * m.q); c.stroke(); c.restore(); }
  // Töne und Blüten, wenn der Zeiger sie trifft
  while (N.naechster < N.auf.length && N.auf[N.naechster].w <= st) { const a = N.auf[N.naechster++], sch = e.schnitte[a.k], riss = sch.geweckt.length; N.tau += sch.tau / sch.treffer.length; N.kette = Math.max(N.kette, riss ? 0 : a.n); K.zunge(K.tonFuer(Math.hypot(a.p.x, a.p.y)), { v: .5, x: a.p.x }); if (!riss && a.n > 3) K.zunge(K.tonFuer(Math.hypot(a.p.x, a.p.y)) + 12, { v: Math.min(.3, a.n * .03), x: a.p.x, lang: 1.2 }); N.pops.push({ x: m.gx + a.p.x * m.R, y: m.gy + a.p.y * m.R * m.q - gr * .9, t: 0, text: riss ? '1' : '×' + a.n, g: riss ? 15 : Math.min(30, 15 + a.n) }); }
  for (const w of N.wach) if (!w.ok && st > w.w) { w.ok = 1; K.wehe(); N.pops.push({ x: m.gx + w.p.x * m.R, y: m.gy + w.p.y * m.R * m.q - gr, t: 0, text: 'geweckt', g: 18, f: '#ff9b80' }); }
  while (N.stummNr < N.stumm.length && N.stumm[N.stummNr].w <= st) { const n = N.stumm[N.stummNr++]; K.zunge(n.m, { v: .13 * n.v, x: n.x, weich: .6, lang: 2.8 }); }
  N.pops = N.pops.filter(p => { p.t += dt * N.eile; const z = p.t / 1000; if (z > 1) return false; schrift(p.text, p.x, p.y - z * 30, p.g, p.f || '#ffe7b0', 2 - z * 2); return true; });
  $('zaehler').hidden = t < N.t3 || !!N.zu; $('zaehler').firstChild.textContent = zahl(st >= 1 ? e.tau : N.tau); $('zaehler').lastChild.textContent = N.kette > 1 ? `Kette ${N.kette}` : '';
  if (t > N.t5 + 350 && !N.zu) { N.zu = 1; modus = 'morgen'; $('zaehler').hidden = true; K.padLaut(1); morgen(); }
}

// ---------- Morgen ----------
function rat(e) { // woran es lag, das Teuerste zuerst
  const l = [], st = Object.values(e.status), n = x => st.filter(y => y === x).length;
  e.schnitte.forEach((k, i) => { if (k.geweckt.length && k.treffer.length > 1) l.push([k.summe * (k.treffer.length - 1) * e.mal, `Schnitt ${i + 1} hat einen Schläfer geweckt. Seine Kette riss, sonst hätte sie ×${k.treffer.length} gezählt.`]); });
  if (e.hell < .75) l.push([e.tau * (1 / e.hell - 1) * .6, `Der Mond war weit offen, Leuchtkraft nur ×${e.hell.toFixed(1).replace('.', ',')}. ${e.neu?.length ? 'Gut zum Säen. Für viel Tau' : 'Für mehr Tau'} schneide enger um die Blüten.`]);
  if (n('knapp')) l.push([n('knapp') * e.tau / Math.max(2, e.blueten), n('knapp') === 1 ? 'Eine Blüte wurde nur gestreift. Mindestens die Hälfte von ihr muss im Licht stehen.' : `${n('knapp')} Blüten wurden nur gestreift. Mindestens die Hälfte muss im Licht stehen.`]);
  const dunkel = e.vorher.filter(p => p.art === 'b' && !p.ruht && e.status[p.id] === 'dunkel').length;
  if (dunkel > 1) l.push([dunkel * e.tau / Math.max(2, e.blueten) * .7, `${dunkel} offene Blüten blieben im Dunkeln. Such Falze, die mehr davon aufeinanderlegen.`]);
  if (n('zu') > 1) l.push([n('zu') * e.tau / Math.max(2, e.blueten) * .4, `${n('zu')} getroffene Knospen ruhten noch.`]);
  if (n('allein')) l.push([e.tau * .3, 'Ein Zwilling stand allein im Licht. Leg die beiden aufeinander, dann trifft sie derselbe Schnitt.']);
  if (n('wenig')) l.push([e.tau, 'Die Königin stand im Licht, aber der Schnitt traf zu wenige andere Blüten.']);
  if (n('falsch')) l.push([e.tau * .25, 'Eine Zählblume wurde vom falschen Schnitt getroffen. Ihre Zahl sagt, der wievielte es sein muss.']);
  if (n('verbrannt')) l.push([e.tau * .1, 'Ein Glimmerpilz stand im Licht und verging. Er will dicht daneben stehen.']);
  l.sort((a, b) => b[0] - a[0]); return l.slice(0, 2).map(x => x[1]);
}
const malText = e => ['Papier', S.falze ? 'großes Blatt' : '', N.e.ausbauVorher.licht ? 'Mondlicht' : '', ['wind', 'wald'].some(x => R.eig(S, x)) ? 'Land' : ''].filter(Boolean).join(', ');
let letzterMorgen = null;
function morgen() {
  const e = N.e, tag = e.tag, h = $('morgen'); letzterMorgen = e; const tipps = rat(e);
  const rekord = !tag && S.nacht > 4 && e.tau >= S.best.tau && e.tau;
  // Bei vielen Schnitten steht der Rat vor der Rechnung, sonst rutscht er aus der Karte
  const viele = e.schnitte.length > 4, ratHtml = `<div class="rat">${tipps.length ? tipps.map(t => `<p>${t}</p>`).join('') : '<p class="gut">Sauber geschnitten.</p>'}${tag ? '<p id="meister" class="klein">Ich rechne nach, was möglich war …</p>' : ''}</div>`;
  h.innerHTML = `<div class="lauf"><h2>${tag ? `${zahl(e.tau)} im Mond des Tages` : `${zahl(e.tau)} Tau${rekord ? ', so viel wie noch nie' : ''}`}</h2>${viele ? ratHtml : ''}
    ${e.schnitte.map((k, i) => `<div class="zeile"><span>Schnitt ${i + 1}: ${k.treffer.length ? `${k.treffer.length} ${k.treffer.length === 1 ? 'Blüte' : 'Blüten'}` : 'nur Boden'}${k.geweckt.length ? ', <span class="schlecht">Kette gerissen</span>' : ''}</span><b>${k.treffer.length ? `${zahl(k.summe)} × ${String(k.kette).replace('.', ',')}` : '–'}</b></div>`).join('')}
    <div class="zeile"><span>Leuchtkraft ${e.neu?.length ? `· ${e.neu.length} ${e.neu.length === 1 ? 'neuer Keim' : 'neue Keime'}` : ''}</span><b>×${e.hell.toFixed(1).replace('.', ',')}</b></div>
    ${tag ? '' : `<div class="zeile"><span>${malText(e)}</span><b>×${e.mal / e.hell < 10 ? (e.mal / e.hell).toFixed(2).replace('.', ',') : zahl(e.mal / e.hell)}</b></div>`}
    ${viele ? '' : ratHtml}
    ${tag && e.gab ? `<p class="gut">Dafür kommen ${zahl(e.gab)} Tau in dein Land.</p>` : ''}</div><div id="papierwahl"></div><div class="reihe" id="m-knoepfe"></div>`;
  const r = $('m-knoepfe'), knopf = (t, f, k = 'neben') => { const b = document.createElement('button'); b.className = k; b.textContent = t; b.onclick = f; r.append(b); return b; };
  if (!tag && S.nacht > 3) knopf('Was wäre gegangen?', b => zeigenStart(e, b.target));
  if (tag) { knopf('Bild teilen', () => teilen({ ...e.mond, land: S.land.nr }, `Mein Papiermond vom ${S.tag.name.split('-').reverse().join('.')}: ${zahl(S.tag.best)}`)); setTimeout(() => meisterwert(e), 60); if (S.tag.versuche < 3) knopf('Noch ein Versuch', () => { R.tagOeffnen(S, S.tag.name); tischAuf(); }); knopf('Zurück in mein Land', tischAuf, 'haupt'); }
  else if (S.wahl) knopf('Weiter', () => feiern(e.erfuellt, landFertig), 'haupt');
  else if (S.angebot.length) {
    $('papierwahl').innerHTML = `<h3>Papier für Nacht ${S.nacht}</h3>${papiere(S)}`;
    for (const b of h.querySelectorAll('.pap')) b.onclick = () => { papierNehmen(b.dataset.p); feiern(e.erfuellt, tischAuf); };
    if (kaufbar()) knopf('Tau ausgeben', () => bogenAuf('ausbau'));
  } else knopf('Nächster Mond', () => feiern(e.erfuellt, tischAuf), 'haupt');
  h.hidden = false; h.firstChild.scrollTop = 0; begruessen();
  // Hochkant rückt die Szene nach oben, damit der Garten über der Karte zu sehen bleibt
  const oben = h.getBoundingClientRect().top + 40, m = N.m; N.ziel = W > H * 1.05 ? 0 : Math.min(0, oben - 60 - (m.gy + m.R * m.q * 1.16)); dreck = true;
}
function papierNehmen(p) { R.papierWaehlen(S, p); S.angebot = []; sichern(); K.geraeusch('bogen', { v: .8 }); }
const kaufbar = () => S.nacht >= 4 && Object.keys(R.AUSBAU).some(a => S.ausbau[a] < R.AUSBAU[a].max && R.kosten(S, a) <= S.tau);
function meisterwert(e) { const m = $('meister'); if (!m) return; const w = tagesMeister(S.tag.name); m.textContent = `Mein bester Mond für heute bringt ${zahl(w)}. Du hast ${Math.round(S.tag.best / w * 100)} % davon.`; }
const meister = {};
export function tagesMeister(name) { // für alle gleich, weil Zufall und Land aus dem Datum kommen
  if (meister[name]) return meister[name]; const s = R.neuesSpiel(1); R.tagOeffnen(s, name);
  return meister[name] = besterZug(s, R.zufall({ rng: R.streu('meister' + name) }), { kandidaten: 30, breite: 3, anlaeufe: 4 }).e.tau;
}
function feiern(liste, danach) {
  $('morgen').hidden = true; if (!liste?.length) return danach();
  const l = liste.slice(), f = $('feier'); let n = S.falze - l.length;
  const eins = () => { if (!l.length) { f.hidden = true; return danach(); } const w = l.shift(); n++;
    if (n === R.MOND_FALZE && !S.ende) return finale(eins);
    f.hidden = false; f.innerHTML = `<div class="falzblatt"><i></i><i></i></div><p>${esc(R.WUNSCHTEXT[w.art](w.ziel))}</p><div class="dick">${R.dickeText(n)}</div><p>Falz ${n}: ${R.vergleich(n)}</p><button class="haupt">Weiter</button>`; K.grosserFalz(n); f.querySelector('button').onclick = eins; };
  eins();
}
function finale(danach) {
  const f = $('feier'), gr = 900, a = B.leinwand(gr, gr), g = a.getContext('2d'), alle = S.album.slice().sort((a, b) => a.nacht - b.nacht); f.classList.add('ende');
  f.hidden = false; f.innerHTML = '<canvas width="900" height="900"></canvas><h2></h2><p></p><button class="haupt" hidden>Weiter</button>';
  const z = f.querySelector('canvas').getContext('2d'); let i = 0; g.globalCompositeOperation = 'lighter';
  const schritt = () => { if (f.hidden || !f.contains(z.canvas)) return; const m = alle[i]; if (m) { const F = B.FARBEN[(m.land - 1) % B.FARBEN.length]; g.globalAlpha = Math.min(.5, 3 / alle.length); g.drawImage(B.lichtBild(m, G.mondRaster(m, 128), gr, m.nacht % 2 ? F.f[0] : F.l), 0, 0); K.notenAus(G.loecher(G.mondRaster(m, 96))).slice(0, 6).forEach((n, k) => K.zunge(n.m, { v: .2, x: n.x, in: k * .05, weich: .4 })); }
    z.globalAlpha = 1; z.fillStyle = '#0c1626'; z.clearRect(0, 0, gr, gr); z.beginPath(); z.arc(gr / 2, gr / 2, gr * .48, 0, 7); z.fill(); z.drawImage(a, 0, 0); f.querySelector('p').textContent = m ? `Nacht ${m.nacht}` : ''; if (++i <= alle.length) return setTimeout(schritt, 260);
    K.grosserFalz(42); f.querySelector('h2').textContent = 'Dein Papier reicht bis zum Mond.'; f.querySelector('p').innerHTML = '42 Falze, 439.805 Kilometer. Und der Mond, bei dem du ankommst, ist aus den Monden gemacht, die du unterwegs geschnitten hast.<br>Dahinter geht es weiter.'; const b = f.querySelector('button'); b.hidden = false; S.ende = 1; sichern(); b.onclick = () => { f.classList.remove('ende'); danach(); }; };
  setTimeout(schritt, 600);
}
function landFertig() { bogenAuf('weiter'); }
export function weiterziehen(nr, e) { if (!R.weiterziehen(S, nr, e)) return; sichern(); $('bogen').scrollTop = 0; bogenZu(); messen(); K.stimmung(S.land.nr); tischAuf(); offenes(); }

function tischAuf() {
  N = null; modus = 'tisch'; verlauf = verlaufAus(T()); schnipsel = []; worte = []; $('morgen').hidden = true; $('ui').classList.remove('weg'); werk = T().schnitte.length || T().falze.length >= R.falzeFrei(S) ? 'schneiden' : 'falten';
  land = null; einpassen(true); neuMalen(); blick.y -= H * .9; K.geraeusch('bogen', { v: .7, h: .3 }); if (ruhe) blick = { ...ziel }; leiste(); lehre(); neueArten(); sichern();
  const m = S.album[S.album.length - 1]; K.plattenspieler(m ? G.loecher(G.mondRaster(m, 96)) : null);
}
function neueArten() { // Neues stellt sich einmal vor
  if (S.tag?.offen) return; const da = new Set(S.pflanzen.map(p => p.art)); if (S.nebel.length) da.add('n'); da.delete('b');
  for (const a of da) if (!S.gesehen[a]) { S.gesehen[a] = 1; return bogenAuf('neu', a); }
  if (S.nacht === 7 && !S.gesehen.app && !navigator.standalone && !matchMedia('(display-mode:standalone)').matches) { S.gesehen.app = 1; return bogenAuf('app'); }
}

// ---------- „Was wäre gegangen?“ ----------
function zeigenStart(e, knopf) {
  knopf.textContent = 'Ich überlege …'; knopf.disabled = true;
  setTimeout(() => {
    const echt = S, t = JSON.parse(JSON.stringify({ ...S, album: [], tag: null, wahl: null, land: { ...S.land, wasser: null } })); t.land.wasser = S.land.wasser; t.pflanzen = e.vorher.map(p => ({ ...p })); t.nebel = e.nebelVorher; t.papier = e.mond.papier; t.nacht = echt.nacht - 1; t.ausbau = e.ausbauVorher || echt.ausbau; t.falze = echt.falze - (e.erfuellt?.length || 0); t.angebot = [];
    if (t.papier === 'alt') t.letzte = { tau: 0, falze: e.mond.falze.slice(0, -1) };
    let b = null; const ende = performance.now() + 700; do { const z = besterZug(t, Math.random, { kandidaten: 34, breite: 2, anlaeufe: 1 }); if (!b || z.e.tau > b.e.tau) b = z; } while (performance.now() < ende);
    const wert = R.scheinen(t, { falze: b.plan.falze, schnitte: b.plan.schnitte.map(poly => ({ poly, tiefe: b.plan.falze.length })), papier: t.papier }).tau;
    if (wert <= e.tau * 1.03) { knopf.textContent = 'Besser hätte ich es auch nicht gekonnt'; return; }
    zeig = { echt, wert }; S = t; R.tischLeeren(S); const nWar = N; tischAufZeigen(nWar, b.plan, wert, e.tau);
  }, 40);
}
function tischAufZeigen(nWar, plan, wert, war) {
  zeig.N = nWar; N = null; modus = 'tisch'; $('morgen').hidden = true; $('ui').classList.remove('weg'); K.plattenspieler(null); geist = null; land = null; werk = 'falten'; einpassen(true); neuMalen(); leiste();
  sage(`So hätte derselbe Garten ${zahl(wert)} statt ${zahl(war)} Tau gebracht.`, 1);
  const f = plan.falze.slice(plan.start), k = plan.schnitte.slice(); const naechster = () => { if (!zeig) return; if (f.length) { const x = f.shift(); neuMalen(); falzLauf = { f: x, von: 1, nach: -1, t: 0, d: 620, fertig: () => { zugFalten(x); zeig && (zeig.u = setTimeout(naechster, 420)); } }; dreck = true; } else if (k.length) { zugSchneiden(k.shift()); zeig.u = setTimeout(naechster, 950); } }; zeig.u = setTimeout(naechster, 700);
}
function zeigenEnde() { clearTimeout(zeig.u); S = zeig.echt; N = zeig.N; zeig = null; falzLauf = null; verlauf = []; land = null; modus = 'morgen'; $('ui').classList.add('weg'); $('morgen').hidden = false; dreck = true; }

export async function teilen(mond, text) {
  const gr = 1080, a = B.leinwand(gr, gr), g = a.getContext('2d'), F = B.FARBEN[((mond.land || 1) - 1) % 7]; g.drawImage(B.himmelBild(gr, gr, F, mond.nacht || 1), 0, 0);
  const l = g.createRadialGradient(540, 500, 200, 540, 500, 620); l.addColorStop(0, F.l + 'aa'); l.addColorStop(1, F.l + '00'); g.fillStyle = l; g.fillRect(0, 0, gr, gr); g.drawImage(B.miniMond(mond, 800), 140, 100); g.fillStyle = '#f4ecdc'; g.font = '700 40px Averia,Georgia,serif'; g.textAlign = 'center'; g.fillText(text, 540, 980, 1000); g.font = '28px Averia,Georgia,serif'; g.fillText('Papiermond', 540, 1030);
  const b = await new Promise(j => a.toBlob(j, 'image/png')), d = new File([b], 'papiermond.png', { type: 'image/png' });
  try { if (navigator.canShare?.({ files: [d] })) return void await navigator.share({ files: [d], text }); } catch { return; }
  const u = URL.createObjectURL(b), x = document.createElement('a'); x.href = u; x.download = 'papiermond.png'; x.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}

// ---------- Rahmen ----------
$('k-tau').onclick = () => bogenAuf('ausbau'); $('k-blatt').onclick = () => bogenAuf('blatt'); $('k-himmel').onclick = () => bogenAuf('himmel'); $('k-menue').onclick = () => bogenAuf('menue');
export const spiel = {
  get S() { return S; }, jetzt, sichern, leiste, sage, teilen, weiterziehen, get N() { return N; },
  gekauft() { if (N === null) { land = null; einpassen(); neuMalen(); if (werk === 'schneiden' && !T().schnitte.length && T().falze.length < R.falzeFrei(S)) werk = 'falten'; leiste(); lehre(); neueArten(); } else if (letzterMorgen) leiste(); sichern(); },
  papier(p) { papierNehmen(p); neuMalen(); leiste(); },
  danach() { if (modus === 'tisch' && !bogenOffen() && !zeig && $('feier').hidden) offenes(); },
  uebernehmen(s) { S = s; veraltet = false; N = null; sichern(); messen(); K.stimmung(S.land.nr); weiterOderTisch(); },
  tag() { bogenZu(); if (R.tagOeffnen(S, R.tagName(jetzt()))) { sichern(); tischAuf(); } },
  ton(v) { S.opt.ton = v; K.lautstaerke(v); sichern(); }
};
function weiterOderTisch() { tischAuf(); if (S.falze >= R.MOND_FALZE && !S.ende) bogenZu(), finale(() => { $('feier').hidden = true; offenes(); }); else offenes(); }
function offenes() { if (begruessen()) return; if (S.wahl) landFertig(); else if (S.angebot.length && !T().falze.length && !T().schnitte.length && !S.tag?.offen && !bogenOffen()) bogenAuf('papier'); }
let zeit = 0;
function bild(t) { const dt = Math.min(60, t - zeit || 16) * (PRUEF ? +(arg.get('tempo') || 1) : 1); zeit = t; try { if (modus === 'nacht') nachtZeichnen(dt); else if (modus === 'morgen') { if (dreck && N) { dreck = false; nachtZeichnen(0); } } else if (modus !== 'start' || startMond) modus === 'start' ? startZeichnen(t) : tischZeichnen(dt); } finally { requestAnimationFrame(bild); } }
// Titelbild: ein fertiger Mond über dem Land
let startMond = null;
function startZeichnen(t) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(himmel, 0, 0, cv.width, cv.height); c.scale(P, P); const flach = W > H * 1.05 && H <= 500, r = flach ? Math.min(W * .2, H * .4) : Math.min(W * .36, H * .25), x = flach ? W * .27 : W / 2, y = flach ? H / 2 : H * .33, F = B.farben(S);
  const g = c.createRadialGradient(x, y, r * .4, x, y, r * 2.8); g.addColorStop(0, F.l + 'aa'); g.addColorStop(1, F.l + '00'); c.fillStyle = g; c.globalAlpha = .75 + .1 * Math.sin(t / 1300); c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.save(); c.translate(x, y); c.rotate(ruhe ? 0 : t / 30000); c.drawImage(startMond, -r * 1.04, -r * 1.04, r * 2.08, r * 2.08); c.restore();
}
const VORLAGE = () => { // der Mond auf dem Titelbild, im schmalen Sechzehntel gezeichnet
  const p = (r, w) => [Math.cos(w * Math.PI / 8) * r, Math.sin(w * Math.PI / 8) * r], tropfen = (r0, r1, w, b) => { const l = []; for (let i = 0; i <= 12; i++) l.push(p(r0 + (r1 - r0) * i / 12, w + b * Math.sin(Math.PI * (i / 12) ** 1.5))); for (let i = 11; i > 0; i--) l.push(p(r0 + (r1 - r0) * i / 12, w - b * Math.sin(Math.PI * (i / 12) ** 1.5))); return l; };
  return [tropfen(.2, .5, 0, .34), tropfen(.3, .62, 1, .22), G.kreis(...p(.58, .42), .028), tropfen(.58, .82, .02, .2), tropfen(.7, .9, .98, .3), G.kreis(...p(.86, .5), .03), G.kreis(...p(.13, .5), .02), tropfen(.4, .54, .56, .1), tropfen(.68, .8, .5, .1)].map(poly => ({ poly, tiefe: 4 }));
};
function anfang() {
  const l = D.laden(speicher); S = l.s || R.neuesSpiel(PRUEF && arg.get('saat') ? +arg.get('saat') : (Math.random() * 2 ** 31) | 0, jetzt());
  $('ui').hidden = false; messen(); K.lautstaerke(S.opt.ton);
  const vorbild = S.album.filter(m => m.schnitte.length).sort((a, b) => b.tau - a.tau)[0] || { papier: 'schreib', land: 1, falze: [[[0, -1], [0, 1]], [[-1, 0], [1, 0]], [[0, 1], [1, 0]], [[Math.SQRT1_2, Math.SQRT1_2], [1, 0]]].map(f => G.falzVon(...f)), schnitte: VORLAGE() };
  startMond = B.miniMond(vorbild, 900); $('ui').classList.add('weg');
  if (S.nacht > 1 || S.tisch.falze.length) $('k-start').textContent = 'Weiter';
  if (l.kaputt) $('start-klein').textContent = 'Der alte Spielstand war nicht lesbar. Im Menü kannst du einen Sicherungscode einspielen.'; else if (l.gesperrt) $('start-klein').textContent = 'Dieser Browser erlaubt kein Speichern.';
  $('k-start').onclick = () => { K.wecken(); K.lautstaerke(S.opt.ton); K.stimmung(S.land.nr); $('start').hidden = true; document.fonts?.ready.then(() => { messen(); }); if (veraltet) return location.reload(); zurueck(); sichern(); weiterOderTisch(); try { navigator.storage?.persist?.(); } catch { /* freiwillig */ } };
  requestAnimationFrame(bild);
}
addEventListener('resize', () => { if (S) messen(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { sichern(); K.schlafen(); } else { K.wecken(); zeit = performance.now(); if (veraltet) return location.reload(); if (!['tisch', 'morgen', 'nacht'].includes(modus)) return; zurueck(); if (modus === 'tisch' && !zeig) { neuMalen(); leiste(); begruessen(); } else if (modus === 'morgen') begruessen(); } });
addEventListener('pagehide', sichern);
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
bogenEinrichten(spiel);
if (PRUEF) window.papiermond = {
  // Nur mit ?pruefen: vorspulen, Uhr stellen, Tisch auslesen
  get stand() { return S; }, get modus() { return modus; }, get marken() { return marken; }, get blick() { return blick; }, get bereit() { return modus === 'tisch' && !falzLauf && Math.abs(blick.s - ziel.s) + Math.abs(blick.y - ziel.y) + Math.abs(blick.x - ziel.x) < 1; }, get nacht() { return N; },
  vorspulen(n, art = 'mittel') { const z = R.zufall({ rng: S.nacht * 31 + 5 }); for (let i = 0; i < n; i++) nachtSpielen(S, art, z); for (const a of S.pflanzen) S.gesehen[a.art] = 1; S.zeit = jetzt(); sichern(); bogenZu(); $('feier').hidden = true; messen(); weiterOderTisch(); },
  uhrVor(h) { versatz += h * 36e5; }, tau(n) { S.tau += n; leiste(); }, R, G
};
anfang();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  let hatte = !!navigator.serviceWorker.controller, neu = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hatte) { hatte = true; return; } neu = true; const w = () => { if (modus === 'nacht' || modus === 'auf' || griff || strich || zeig) return setTimeout(w, 800); sichern(); location.reload(); }; w(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { if (!r) return; const p = () => r.update().catch(() => {}); document.addEventListener('visibilitychange', () => { if (!document.hidden) p(); }); setInterval(p, 18e5); }).catch(() => {});
}
