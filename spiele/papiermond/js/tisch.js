// Der Tisch: falten, schneiden, Lagen aufklappen.
import * as G from './geo.js';
import * as R from './regeln.js';
import * as B from './bild.js';
import * as K from './klang.js';
import * as Z from './buehne.js';
import * as Y from './szene.js';
import * as Pa from './papier.js';
import { leinwand, rgb1 } from './malen.js';
import { pflanzenBild, obenGroesse } from './pflanzen.js';
import { A, $, T, GROB, falzeJetzt, klemme, zahl, komma } from './kern.js';
import { sage, leiste, lehre } from './leiste.js';
import { sichern } from './spiel.js';
import * as O from './ueber.js';
import * as Fe from './feste.js';
import { bogenOffen } from './boegen.js';

let bogen = null, alt = null, lagenJetzt = [], ecken = [], marken = [], haufen = [], gefasst = 0, gefasstWert = 0, loecher = [], weit = 1.04, kleiner = 1;
let schleier = 0, tief = 1, griff = null, lauf = null, strich = null, stuecke = [], worte = [], funken = [], geist = null, geistZeit = 0, frisch = 0, gelandet = 999, davor = null, wirkung = null, umkreist = new Map(), auftakt = null, auskunft = null, tipp = null;
export const markenJetzt = () => marken, laeuft = () => !!lauf, beschaeftigt = () => !!(griff || strich), bogenJetzt = () => bogen, weitJetzt = () => weit;
export const darfZurueck = () => !!A.verlauf.length;
export const geistSetzen = g => { geist = g; geistZeit = 0; };
export const worteWeg = () => { worte = []; };
export function leeren() { stuecke = []; worte = []; funken = []; griff = strich = lauf = auftakt = auskunft = tipp = null; }
const druck = () => A.blick.s;
// Im gefalteten Blatt rücken die Blüten dicht zusammen. Kleiner gezeichnet, behält jede ihren sichtbaren Platz. Wer das kleine Bild umkreist, trifft trotzdem: siehe nachgeben()
function gedraenge() {
  const { S } = A, f = falzeJetzt(), rp = R.radius(S); if (!f.length) return 1; const l = S.pflanzen.map(p => G.abbilden(f, [p.x, p.y])), nah = [];
  for (const a of l) { let d = 9; for (const b of l) { const q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (q > rp * .42 && q < d) d = q; } nah.push(d); }
  return Math.max(.62, Math.min(1, nah.sort((a, b) => a - b)[nah.length * .4 | 0] / (rp * 1.9)));
}
// Welcher Teil einer Pflanze in der Linie liegt, mit denselben Proben wie in den Regeln. f: Größe des Bilds
const anteil = (l, m, f = 1) => { const r = R.radius(A.S) * f; let n = 0; for (const [x, y] of R.PROBEN) n += G.inPoly(l, m.x + x * r, m.y + y * r); return n / R.PROBEN.length; };
const umfasst = (l, m) => !m.zu && !'sv'.includes(m.art) && anteil(l, m, kleiner) >= .5;
// Die Schere gibt nach: Ist eine Blüte sichtbar umkreist und fehlt nur der Rand, den das kleine Bild nicht zeigt, wird der Schnitt um diesen Hauch weiter
function nachgeben(l) {
  if (kleiner > .98) return l; const f = falzeJetzt(), drin = marken.filter(m => umfasst(l, m)).flatMap(m => m.alle.map(p => { const [x, y] = G.abbilden(f, [p.x, p.y]); return { x, y }; }));
  const wach = q => marken.filter(m => 'sv'.includes(m.art) && anteil(q, m) >= .35).length, trifft = q => drin.filter(m => anteil(q, m) > .55).length, vz = G.flaecheMitSinn(l) > 0 ? 1 : -1, schon = wach(l); let gut = l, n = trifft(l);
  for (let i = 1; i <= 6 && n < drin.length; i++) {
    const w = R.radius(A.S) * (1 - kleiner) * i / 5, q = l.map((p, j) => { const a = l[(j + l.length - 1) % l.length], b = l[(j + 1) % l.length], x = b[1] - a[1], y = a[0] - b[0], n = Math.hypot(x, y) || 1; return [p[0] + x / n * w * vz, p[1] + y / n * w * vz]; });
    if (wach(q) > schon) break; const k = trifft(q); if (k > n) { gut = q; n = k; }
  }
  return gut;
}
const groesse = (p, s) => obenGroesse(p, A.S.land.nr, R.radius(A.S) * s) * kleiner;

// ---------- Blatt neu malen ----------
export function neuMalen() {
  if (nochOffen()) return ohneWind(neuMalen); const { S } = A; if (!S) return; const t = T(); weit = B.weite(t.falze); kleiner = gedraenge();
  const gr = Math.min(1900, Math.round(A.ziel.s * A.P * 2 * weit)); lagenJetzt = G.lagen(t.falze, t.tiefe); markenLegen();
  wirkung = t.schnitte.length ? ergebnis().status : null; // was die Schnitte bisher treffen
  loecher = []; for (const s of t.schnitte) if (s.tiefe >= t.tiefe) loecher.push(...G.schnittBilder(t.falze, s.poly, s.tiefe, t.tiefe));
  const unten = durchscheinen(t.tiefe, gr), neu = Pa.bogenBauen(t, S.papier, t.tiefe, gr, weit, (g, z, m) => { if (unten) g.drawImage(unten, 0, 0); zeichenMalen(g, z, m); });
  if (bogen && bogen !== lauf?.bogen) Pa.bogenWeg(bogen); bogen = neu; ecken = eckenFinden(lagenJetzt); A.dreck = true;
}
function zeichenMalen(g, gr, m) { // Blüten und Bewohner sind auf das Papier gemalt und biegen sich mit
  const F = B.farben(A.S), nr = A.S.land.nr;
  const gold = A.S.papier === 'gold'; g.save(); g.shadowColor = gold ? 'rgba(70,30,0,.95)' : 'rgba(58,28,4,.62)'; // ein Schatten löst jede Pflanze vom Blatt. Auf Gold ist er eine Kante, sonst verlöre sich Ocker darin
  for (const k of marken) { if (auftakt && 'xv'.includes(k.art)) continue; const b = Math.round(groesse(k.p, A.ziel.s) / A.ziel.s * m); g.shadowBlur = b * (gold ? .06 : .085); g.shadowOffsetY = b * .025; const q = pflanzenBild(k.p, F, nr, b, 'oben', 1); for (let i = 0; i <= gold; i++) g.drawImage(q, gr / 2 + k.x * m - b / 2, gr / 2 + k.y * m - b / 2, b, b); }
  g.restore();
}
const ergebnis = () => { const { S } = A, t = T(), k = JSON.stringify([t.falze, t.schnitte, S.papier, S.nacht]); if (schein?.k !== k) schein = { k, e: R.scheinen(S, { falze: t.falze, schnitte: t.schnitte, papier: S.papier }) }; return schein.e; };
let schein = null;
export const getroffen = () => ergebnis().schnitte.some(k => k.treffer.length);
export function markenLegen() {
  const { S } = A, f = falzeJetzt(), rp = R.radius(S), l = [];
  for (const p of S.pflanzen) {
    const [x, y] = G.abbilden(f, [p.x, p.y]), zu = p.ruht > 0, nah = l.find(m => Math.hypot(m.x - x, m.y - y) < rp * .42 && m.art === p.art && m.zu === zu);
    if (nah) { nah.alle.push(p); if (p.lv > nah.p.lv) nah.p = p; } else l.push({ x, y, art: p.art, zu, p, alle: [p] });
  }
  const rang = { p: 0, g: 1, b: 2, z: 3, u: 4, f: 5, k: 6, x: 7, s: 8, v: 8 };
  // Liegen Blüten dicht beieinander, sagt eine Zahl, wie viele es sind, auch wenn sie sich nicht genau decken
  haufen = []; for (const m of l.slice().sort((a, b) => b.alle.length - a.alle.length)) if (!m.zu && 'bz'.includes(m.art)) { const h = haufen.find(([o]) => Math.hypot(o.x - m.x, o.y - m.y) < rp * 1.05 * kleiner); if (h) h.push(m); else haufen.push([m]); }
  haufen = haufen.map(h => { const o = h.reduce((a, m) => m.x - m.y > a.x - a.y ? m : a); return { x: o.x, y: o.y, n: h.reduce((a, m) => a + m.alle.length, 0), h }; }).filter(h => h.n > 1);
  umkreist.clear(); auskunft = null; marken = l.sort((a, b) => (a.zu ? 0 : 1) - (b.zu ? 0 : 1) || rang[a.art] - rang[b.art]);
}
function durchscheinen(k, gr) { // Wasser und Nebel scheinen durchs Papier, mitgefaltet
  const { S } = A, wa = R.wasser(S); if (!wa && !S.nebel.length) return null;
  let a = leinwand(gr, gr), g = a.getContext('2d'); const m = gr / 2 / weit, zart = 1 / (1 + k * .8);
  if (wa) { const w = Math.round(m * 2.08); const d = (gr - w) / 2; g.globalAlpha = .27 * zart; g.drawImage(B.wasserBild(S, w, '#3c78a5', '#1d4f78'), d, d);
    const c = leinwand(w, w), h = c.getContext('2d'), z = w * .05; h.lineWidth = w * .0055; h.lineCap = 'round'; h.strokeStyle = '#1b4d77'; h.beginPath(); // Wellen, damit man auch auf buntem Papier sieht, dass es Wasser ist
    for (let j = 0; j * z < w; j++) for (let i = 0; i * z * 2.2 < w; i++) { if ((i * 7 + j * 5) % 4 > 1) continue; const x = (i + (j % 2) * .5) * z * 2.2, y = j * z; h.moveTo(x, y); h.quadraticCurveTo(x + z * .4, y - z * .42, x + z * .8, y); h.quadraticCurveTo(x + z * 1.2, y - z * .42, x + z * 1.6, y); } h.stroke();
    h.globalCompositeOperation = 'destination-in'; h.drawImage(B.wasserBild(S, w, '#000000'), 0, 0); g.globalAlpha = .3 * zart; g.drawImage(c, d, d); g.globalAlpha = 1; }
  g.translate(gr / 2, gr / 2);
  for (const n of S.nebel) { // genau der Kreis, den die Regel meint, darin Nebelbänder
    const x = n.x * m, y = n.y * m, r = n.r * m, z = r * .3; g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = 'rgba(98,108,132,.4)'; g.fill(); g.lineWidth = r * .035; g.strokeStyle = 'rgba(70,80,106,.4)'; g.stroke(); g.clip(); g.fillStyle = 'rgba(70,80,108,.34)';
    g.beginPath(); [[-.75, .1], [-.3, .5], [.05, .95], [-.55, .7], [-.05, .62]].forEach(([a, b], i) => { g.roundRect(x + a * r, y - r * .78 + i * z * 1.12, b * r + r * .35, z * .62, z * .31); }); g.fill(); g.restore();
  }
  for (let i = 0; i < k; i++) {
    const f = T().falze[i], b = leinwand(gr, gr), h = b.getContext('2d'); h.translate(gr / 2, gr / 2);
    h.save(); halbe(h, f, m, 1); h.drawImage(a, -gr / 2, -gr / 2);
    klappMatrix(h, f, m); h.save(); halbe(h, f, m, -1); h.drawImage(a, -gr / 2, -gr / 2); h.restore(); h.restore(); a = b;
  }
  return a;
}
function halbe(g, f, m, vz) { // Halbebene als Ausschnitt; vz 1: Seite, die liegen bleibt
  const tx = -f.ny, ty = f.nx, x = f.nx * f.d, y = f.ny * f.d, q = 4, o = [[1, 0], [-1, 0], [-1, 1], [1, 1]]; g.beginPath();
  o.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo']((x + tx * q * a - f.nx * q * vz * b) * m, (y + ty * q * a - f.ny * q * vz * b) * m)); g.closePath(); g.clip();
}
function klappMatrix(g, f, m) { g.transform(1 - 2 * f.nx * f.nx, -2 * f.nx * f.ny, -2 * f.nx * f.ny, 1 - 2 * f.ny * f.ny, 2 * f.d * f.nx * m, 2 * f.d * f.ny * m); }
function eckenFinden(lg) {
  const l = [];
  for (const p of lg) for (let i = 0; i < p.length; i++) {
    const a = p[(i + p.length - 1) % p.length], b = p[i], d = p[(i + 1) % p.length], w = Math.abs(Math.atan2((b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]), (b[0] - a[0]) * (d[0] - b[0]) + (b[1] - a[1]) * (d[1] - b[1])));
    if (w > .45 && !l.some(q => Math.hypot(q[0] - b[0], q[1] - b[1]) < .03)) l.push(b); if (l.length > 60) return l;
  }
  return l;
}
export function einpassen(sofort) {
  if (nochOffen()) return ohneWind(() => einpassen(sofort));
  const { S, feld } = A; if (!S) return;
  let a = 9, b = 9, d = -9, e = -9; for (const p of G.lagen(T().falze, T().tiefe)) for (const q of p) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); d = Math.max(d, q[0]); e = Math.max(e, q[1]); }
  { const f = falzeJetzt(), r = R.radius(S) * .85; if (f.length) for (const p of S.pflanzen) { const [x, y] = G.abbilden(f, [p.x, p.y]); a = Math.min(a, x - r); b = Math.min(b, y - r); d = Math.max(d, x + r); e = Math.max(e, y + r); } } // Blüten am Falz ragen über das Blatt hinaus und bleiben trotzdem ganz im Feld
  const rand = Math.min(26, feld.w * .05), s = Math.max(40, Math.min((feld.w - rand * 2) / (d - a), (feld.h - rand * 2) / (e - b), Math.min(feld.w, feld.h) * 1.7));
  A.ziel = { s, x: feld.x + feld.w / 2 - (a + d) / 2 * s, y: feld.y + feld.h / 2 - (b + e) / 2 * s };
  if (sofort || A.ruhe) A.blick = { ...A.ziel };
}

// Neben dem Blatt ist etwas gewachsen oder verschwunden: neu einpassen, sobald kein Finger mehr zieht
export function feldNeu(r) { const nah = A.S && A.ziel.s > passend() * 1.04; Object.assign(A.feld, r); passen = !nah; A.dreck = true; }

// ---------- Finger ----------
const cv = $('bild'), zuPapier = e => [(e.clientX - A.blick.x) / A.blick.s, (e.clientY - A.blick.y) / A.blick.s];
let finger = null, zange = null, letzterTon = [0, 0], schere = 0, schnipp = 0, passen = false;
cv.addEventListener('pointerdown', e => {
  K.wecken(); if (finger !== null || zange) return;
  if (A.modus === 'nacht') { if (A.N) A.N.eile = 5; return; }
  if (A.modus !== 'tisch' || lauf || A.zeig) return; if (auftakt) return auftaktEnde();
  finger = e.pointerId; try { cv.setPointerCapture(finger); } catch { /* egal */ }
  const p = zuPapier(e); auskunft = null; tipp = { x: e.clientX, y: e.clientY, m: fangen(p, 24)?.m, nein: '' }; if (A.werk === 'falten') greifen(p); else { strich = [p]; letzterTon = p; schnipp = 0; }
  A.dreck = true;
});
const naeher = (s, mx, my, v) => { // Papierpunkt unter den Fingern bleibt unter den Fingern
  const k = Math.max(zange?.fit || 0, Math.min(1200, s)) / v.s; A.ziel = { s: v.s * k, x: mx - (v.mx - v.x) * k, y: my - (v.my - v.y) * k }; A.blick = { ...A.ziel }; A.dreck = true;
};
const passend = () => { const z = { ...A.ziel }, b = { ...A.blick }; einpassen(); const s = A.ziel.s; A.ziel = z; A.blick = b; return s; };
cv.addEventListener('touchstart', e => {
  if (e.touches.length !== 2 || A.modus !== 'tisch' || lauf || A.zeig) return; const [a, b] = e.touches; griff = strich = finger = tipp = null;
  zange = { fit: passend(), d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), ...A.blick, mx: (a.clientX + b.clientX) / 2, my: (a.clientY + b.clientY) / 2 }; A.dreck = true;
}, { passive: false });
cv.addEventListener('touchmove', e => { if (!zange || e.touches.length !== 2) return; const [a, b] = e.touches; naeher(zange.s * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / zange.d, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, zange); }, { passive: false });
for (const a of ['touchend', 'touchcancel']) cv.addEventListener(a, e => { if (!zange || e.touches.length > 1) return; const fit = zange.fit; zange = null; if (A.blick.s <= fit * 1.04) einpassen(); neuMalen(); });
let radUhr = 0;
cv.addEventListener('wheel', e => {
  if (A.modus !== 'tisch' || lauf || A.zeig || griff || strich) return; zange = { fit: passend() }; naeher(A.blick.s * Math.exp(-e.deltaY * .0016), e.clientX, e.clientY, { ...A.blick, mx: e.clientX, my: e.clientY });
  const fit = zange.fit; zange = null; clearTimeout(radUhr); radUhr = setTimeout(() => { if (A.modus !== 'tisch') return; if (A.blick.s <= fit * 1.04) einpassen(); neuMalen(); }, 180);
}, { passive: true });
// Ohne das hält der Browser einen schnellen Strich für Schwung und verschluckt den nächsten Tipp
for (const a of ['touchstart', 'touchmove', 'touchend']) cv.addEventListener(a, e => e.cancelable && e.preventDefault(), { passive: false });
// Mit der Maus sagt der Zeiger, was die Hand gerade tut: greifen, ziehen oder schneiden
const SCHERE = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="none" stroke-linecap="round">' + ['1a120c" stroke-width="5.4', 'fff6e0" stroke-width="2.6'].map(f => `<path d="M3 13.5 21 21M3 18.5 21 11M19.7 8a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M19.7 24a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0" stroke="#${f}"/>`).join('') + '</svg>')}") 3 16, crosshair`;
function zeigerForm(e) {
  if (e.pointerType !== 'mouse') return; const p = zuPapier(e), tisch = A.modus === 'tisch' && !A.zeig && !lauf, drauf = tisch && (G.aufPapier(lagenJetzt, p) || fangen(p, 30));
  const m = tisch && !griff && !strich && !e.buttons ? fangen(p, 16)?.m : null; if (m !== auskunft?.m && (m || auskunft?.maus)) { auskunft = m ? { m, t: -380, maus: true } : null; A.dreck = true; }
  const c = griff ? 'grabbing' : !tisch ? '' : A.werk === 'schneiden' ? SCHERE : drauf && !T().schnitte.length ? 'grab' : ''; if (cv.dataset.c !== c) { cv.dataset.c = c; cv.style.cursor = c; }
}
cv.addEventListener('pointermove', e => {
  zeigerForm(e); if (e.pointerId !== finger || zange) return; if (tipp && Math.hypot(e.clientX - tipp.x, e.clientY - tipp.y) > 7) { if (tipp.nein) sage(tipp.nein); tipp = null; }
  const dazwischen = e.getCoalescedEvents?.() || []; for (const q of dazwischen.length ? dazwischen : [e]) {
    const p = zuPapier(q);
    if (griff) ziehen(p);
    else if (strich) {
      const l = strich[strich.length - 1], d = Math.hypot(p[0] - l[0], p[1] - l[1]) * druck(); if (d > 2.5) { strich.push(p); schere += d; }
      const w = Math.hypot(p[0] - letzterTon[0], p[1] - letzterTon[1]) * druck(); if (w > (schnipp ? 40 : 11)) { letzterTon = p; schnipp++; if (G.aufPapier(lagenJetzt, p)) K.schere(Math.max(w, 40) / 300); } // der erste Biss kommt sofort, auch bei ganz kleinen Schnitten
    }
  }
  A.dreck = true;
});
const los = e => { if (e.pointerId !== finger) return; finger = null; const t = tipp; tipp = null; if (t?.m && A.S.nacht > 1 && e.type !== 'pointercancel') { griff = strich = null; auskunft = { m: t.m, t: 0 }; A.dreck = true; return K.geraeusch('leg', { v: .3 }); } if (griff) falzFertig(e.type === 'pointercancel'); if (strich) { const s = strich; strich = null; if (e.type !== 'pointercancel') schnittFertig(s); } A.dreck = true; };
cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los); cv.addEventListener('pointerleave', () => { if (auskunft?.maus) { auskunft = null; A.dreck = true; } });

function fangen(p, weite, ausser) { // Blüten ziehen am stärksten, dann Ecken
  const w = weite / druck(), fern = q => !ausser || Math.hypot(q[0] - ausser[0], q[1] - ausser[1]) > .02; let best = null;
  for (const m of marken) { const d = Math.hypot(m.x - p[0], m.y - p[1]) * (m.zu || 'sv'.includes(m.art) ? 1.5 : 1); if (d < w && fern([m.x, m.y]) && (!best || d < best.d)) best = { d, p: [m.x, m.y], m }; }
  if (!best) for (const q of ecken) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < w * .8 && fern(q) && (!best || d < best.d)) best = { d, p: q }; }
  return best;
}
function greifen(p) {
  const nein = T().schnitte.length ? 'Nach dem ersten Schnitt lässt sich nicht mehr falten.' : T().falze.length >= R.falzeFrei(A.S) ? 'Mehr Falze hält das Blatt heute nicht. Jetzt schneiden.' : '';
  if (nein) { if (tipp?.m) tipp.nein = nein; else sage(nein); return; }
  const f = fangen(p, 30); let a = f ? f.p : p;
  if (!f && !G.aufPapier(lagenJetzt, p)) { let b = null; for (const l of lagenJetzt) for (const q of l) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!b || d < b.d) b = { d, q }; } if (b.d * druck() > 44) return; a = b.q; }
  griff = { a, b: a, f: null, von: f?.m || null, auf: null, start: p }; K.geraeusch('hoch', { v: .5 });
}
function ziehen(p) {
  const q = [griff.a[0] + p[0] - griff.start[0], griff.a[1] + p[1] - griff.start[1]], n = fangen(q, 22, griff.a);
  griff.b = n ? n.p : q; const vor = griff.auf; griff.auf = n?.m || (n ? 'ecke' : null);
  if (griff.auf && griff.auf !== vor) { K.geraeusch('leg', { v: .5 }); navigator.vibrate?.(8); }
  griff.f = Math.hypot(griff.b[0] - griff.a[0], griff.b[1] - griff.a[1]) * druck() > 14 ? G.falzVon(griff.a, griff.b) : null;
  if (griff.f && !n && !T().tiefe && Math.abs(griff.f.d) < .05) griff.f.d = 0; // rastet in der Mitte ein
}
// Je weiter gezogen, desto größer der Bogen; dickes Papier biegt sich sperriger
const bogenRadius = (a, b) => klemme(Math.hypot(a[0] - b[0], a[1] - b[1]) * .16, .012, .1 + .008 * T().falze.length);
function falzFertig(abbruch) {
  const g = griff; griff = null; const f = g.f; if (!f) return;
  if (abbruch || !G.falzGueltig(falzeJetzt(), f)) { // zurückschnellen
    K.geraeusch('leg', { v: .35 }); if (!abbruch) sage('Dafür liegt zu wenig Papier auf einer Seite.');
    lauf = { art: 'auf', bogen, f, t: 0, d: A.ruhe ? 60 : 330, fertig() {} }; return;
  }
  zugFalten(f, bogenRadius(g.a, g.b));
}

// ---------- Züge ----------
export const verlaufAus = t => [...t.falze.slice(t.frei).map((_, i) => ({ ...t, falze: t.falze.slice(0, t.frei + i), schnitte: [], tiefe: t.frei + i })), ...t.schnitte.map((k, i) => ({ ...t, schnitte: t.schnitte.slice(0, i), tiefe: k.tiefe }))].map(o => JSON.stringify(o)); // nach dem Neuladen
const merken = () => A.verlauf.push(JSON.stringify(T()));
export function zugFalten(f, rho = .07) {
  merken(); const vorher = bogen; Pa.rueckseite(vorher); R.falten(A.S, f); K.geraeusch('falz', { v: .75 });
  K.zunge(K.stufe(T().falze.length), { v: .3, weich: .5, in: .1 }); navigator.vibrate?.(12);
  bogen = null; einpassen(); neuMalen(); frisch = 0;
  lauf = { art: 'druck', bogen: vorher, f, rho, stapel: T().falze.length, t: 0, d: A.ruhe ? 40 : 300, fertig() { Pa.bogenWeg(davor?.bogen); davor = { bogen: vorher, f }; if (daneben) aufspringen(); } };
  const daneben = A.S.nacht === 1 && !A.zeig && !marken.some(m => m.alle.length > 1);
  if (!daneben && T().falze.length >= R.falzeFrei(A.S)) A.werk = 'schneiden'; leiste(); lehre(daneben); if (!A.zeig) sichern();
}
// In der allerersten Nacht verzeiht das Blatt: Liegt keine Blüte auf der anderen, klappt es nach einem Moment von selbst wieder auf
function aufspringen() {
  const f = T().falze[0]; Object.assign(T(), JSON.parse(A.verlauf.pop())); Pa.bogenWeg(davor.bogen); davor = null; einpassen(); neuMalen(); leiste(); lehre(true); sichern(); frisch = 0;
  lauf = { art: 'auf', bogen, f, t: A.ruhe ? 0 : -700, d: A.ruhe ? 60 : 460, fertig() {} }; K.geraeusch('auf', { v: .6, h: .25, in: A.ruhe ? 0 : .7 });
}
function schnittFertig(s) {
  if (s.length < 5) return sage('Zieh einmal ganz um das herum, was herausfallen soll.');
  if (T().schnitte.length >= R.schnitteFrei(A.S)) return sage('Mehr Schnitte gibt es heute nicht. Häng den Mond auf.');
  const f = falzeJetzt(), poly = G.strichZuSchnitt(f, G.glaetten(s, 1.1 / druck())), fl = poly && G.flaeche(poly);
  if (!poly || fl * druck() ** 2 < 90) return sage('Zieh einmal ganz um das herum, was herausfallen soll.');
  if (!lagenJetzt.some(l => l.some(p => G.inPoly(poly, p[0], p[1]))) && !poly.some(p => G.aufPapier(lagenJetzt, p))) return sage('Der Schnitt hat das Papier verfehlt.');
  zugSchneiden(nachgeben(poly));
}
export function zugSchneiden(poly) {
  const { S } = A; merken(); const vorher = bogen; R.schneiden(S, poly);
  const e = ergebnis(), nr = T().schnitte.length - 1, k = e.schnitte[nr], kahl = R.keimtNicht(S, S.papier, e, nr), flieht = marken.some(m => m.art === 'v' && imLoch(m, [poly]) && m.alle.some(p => e.status[p.id] === 'geweckt')), sterne = k.sterne.length, heiss = marken.some(m => m.art === 'p' && m.alle.some(p => e.status[p.id] === 'verbrannt') && imLoch(m, [poly]));
  if (!A.zeig && !e.raster.wem.includes(nr)) { Object.assign(T(), JSON.parse(A.verlauf.pop())); return sage('Hier ist schon ein Loch. Der Schnitt zählt nicht.'); }
  const n = k.treffer.length, wach = k.geweckt.length, knapp = !n && marken.some(m => !m.zu && m.alle.some(p => e.status[p.id] === 'knapp') && imLoch(m, [poly])), s = stueckAusschneiden(vorher, poly); if (s) stuecke.push(s);
  K.geraeusch('ab', { v: .8 }); navigator.vibrate?.(10);
  for (let i = 0; i < Math.min(n, 14); i++) K.zunge(K.stufe(i % 12), { v: .3, in: .12 + i * .055, x: s?.x || 0, weich: .2 });
  if (wach || flieht) K.wehe(); for (let i = 0; i < sterne; i++) K.zunge(K.stufe(9 + i * 2), { v: .35, in: .3 + i * .12, lang: 3 });
  neuMalen(); for (const w of worte) w.t = Math.max(w.t, 1520); if (s) worte.push({ ...s.kasten, y0: Math.min(s.kasten.y0, ...marken.filter(m => imLoch(m, [poly])).map(m => m.y - R.radius(S) * .85 - 11 / A.ziel.s)), meiden: marken.map(m => [m.x, m.y]), rs: R.radius(S), t: 0, n: wach ? 0 : n, text: wach ? 'Hier schläft jemand' : n ? (k.treffer.every(id => e.pilz.has(id)) ? n === 1 ? 'Glimmerpilz' : 'Glimmerpilze' : n === 1 ? 'Blüte' : 'Blüten') + (sterne ? ` ×${2 ** sterne}` : '') + (flieht ? ', Kranich weg' : '') : flieht ? 'Der Kranich fliegt auf' : sterne ? 'Ein Stern, aber keine Blüte' : heiss ? 'Zu hell für den Pilz' : knapp ? 'Nur gestreift' : kahl ? 'Nur Licht' : 'Neue Saat', schlecht: !!wach || !n && (heiss || flieht), zeile: !n ? (kahl && !(wach || flieht || sterne || heiss || knapp) ? kahl : '') : S.nacht < 3 ? '' : wach ? `${n} ${n === 1 ? 'Blüte zählt' : 'Blüten zählen'} nur ×1` : `Wert ${wertText(k.summe)} × Kette ${String(k.kette).replace('.', ',')}${sterne ? ` × ${2 ** sterne}` : ''}` });
  leiste(); lehre(); if (!A.zeig) sichern();
}
function stueckAusschneiden(b, poly) { // das Stück samt Bemalung, so wie es eben noch im Blatt lag
  let x0 = 9, y0 = 9, x1 = -9, y1 = -9; const p = poly.map(q => [klemme(q[0], -weit, weit), klemme(q[1], -weit, weit)]); for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const gr = Math.max(x1 - x0, y1 - y0) * 1.06, x = (x0 + x1) / 2, y = (y0 + y1) / 2, m = b.c.width / 2 / b.weit, z = Math.ceil(gr * m); if (!(z > 2)) return null;
  const c = leinwand(z, z), g = c.getContext('2d'); g.translate(z / 2 - x * m, z / 2 - y * m); g.beginPath(); B.weg(g, G.runden(poly), m); g.clip(); g.drawImage(b.c, -b.c.width / 2, -b.c.width / 2);
  return { c, gr, x, y, t: 0, dreh: (Math.random() > .5 ? 1 : -1) * (.5 + Math.random() * .5), zufall: Math.random(), kasten: { x0, y0, x1, y1 } };
}
export function zurueckNehmen() {
  if (!A.verlauf.length || A.modus !== 'tisch' || lauf) return; const falze = T().falze.length; Object.assign(T(), JSON.parse(A.verlauf.pop())); K.geraeusch('hoch', { v: .6 }); stuecke = []; worte = [];
  // Was zurückgenommen wurde, will man meist gleich noch einmal machen: Die Schere bleibt nach einem Schnitt in der Hand
  einpassen(); neuMalen(); A.werk = T().falze.length < falze ? 'falten' : 'schneiden'; leiste(); lehre(); sichern();
}
export function eineLage() { if (lauf || A.modus !== 'tisch' || !T().tiefe) return; merken(); lageAuf(520, () => { leiste(); lehre(); sichern(); }); }
export function lageAuf(d, danach) {
  const t = T(), f = t.falze[t.tiefe - 1]; t.tiefe--; neuMalen(); einpassen(); frisch = 0;
  K.geraeusch('auf', { v: .7, h: .25 }); K.zunge(K.stufe(t.falze.length - t.tiefe + 1), { v: .35, weich: .4 });
  lauf = { art: 'auf', bogen, f, t: 0, d: A.ruhe ? 60 : d, fertig: danach };
}
export function klappenZeigen(f, fertig) { neuMalen(); lauf = { art: 'zu', bogen, f, t: 0, d: 700, fertig }; A.dreck = true; }

// ---------- Zeichnen ----------
export const tischSicht = () => ({ gx: A.blick.x, gy: A.blick.y, R: A.blick.s, kipp: 0, leucht: 0, rund: 0, dunkel: .5, lampe: .5, zeit: 0, licht: null });
const glatt = t => t * t * (3 - 2 * t);
function biegungVon(l) {
  const t = klemme(l.t / l.d);
  if (l.art === 'druck') return Pa.rolle(Math.max(.002, l.rho * (1 - glatt(t)) ** 1.5));
  const e = l.art === 'auf' ? glatt(t) * .55 + t * t * .45 : 1 - glatt(t), kante = Math.sin(e * Math.PI) * (l.art === 'auf' ? .85 : -.5), nach = t > .9 && l.art === 'auf' ? Math.sin((t - .9) * 31.4) * .05 : 0;
  return Pa.schwung(Math.PI * (1 - e) + nach, kante);
}
// ---------- Besondere Nächte melden sich an, bevor man den ersten Falz macht ----------
export const auftaktLaeuft = () => !!auftakt;
// In der Sturmnacht liegt das Blatt offen da, bis der Wind es faltet. Der Spielstand weiß längst von dem Falz
let still = false; const nochOffen = () => !still && auftakt?.art === 'sturm' && !auftakt.zu && A.S && T().tiefe > 0;
const ohneWind = f => { const t = T(); t.tiefe--; still = true; try { f(); } finally { t.tiefe++; still = false; } };
export function auftaktStellen() {
  const art = R.festHeute(A.S), t = T(); if (!art || A.zeig || t.schnitte.length || t.falze.length > t.frei || A.ruhe) return;
  auftakt = { art, t: -240, da: 0, zu: false }; if (art === 'sturm') einpassen(true); neuMalen();
}
function auftaktEnde() { if (!auftakt) return; auftakt = null; einpassen(); neuMalen(); leiste(); }
function auftaktZeichnen(dt, v, F) {
  if (bogenOffen() || !$('feier').hidden) return; const a = auftakt, { S, W, H, P } = A, war = a.t; a.t += dt; A.dreck = true; if (a.t < 0) return;
  if (!a.da) { a.da = 1; const p = marken.filter(m => 'xv'.includes(m.art)).flatMap(m => m.alle.map(q => [A.blick.x + m.x * A.blick.s, A.blick.y + m.y * A.blick.s, q])); a.ziele = p; a.g = p.length ? groesse(p[0][2], A.blick.s) : 0; Fe.auftaktKlang(a.art, p.length); }
  if (a.art === 'sturm' && war < 620 && a.t >= 620 && T().tiefe) { const f = T().falze[T().tiefe - 1]; neuMalen(); a.zu = true; einpassen(); K.geraeusch('falz', { v: .8 }); lauf = { art: 'zu', bogen, f, t: 0, d: 760, fertig() { neuMalen(); } }; }
  Fe.auftakt({ art: a.art, F, W, H, P, ziele: a.ziele, g: a.g, land: S.land.nr }, a.t, v); if (a.t > Fe.AUFTAKT[a.art] && !lauf) auftaktEnde();
}
export function tischZeichnen(dt) {
  if (passen && finger === null && !zange && !lauf) { passen = false; const s = A.ziel.s; einpassen(); if (A.ziel.s > s * 1.08) neuMalen(); }
  const { S, blick, ziel } = A, k = 1 - Math.exp(-dt / 90), t0 = T(); let ruht = true;
  for (const q of ['x', 'y', 's']) { const d = ziel[q] - blick[q]; if (Math.abs(d) > .2) { blick[q] += d * k; ruht = false; } else blick[q] = ziel[q]; }
  if (lauf) { lauf.t += dt; gelandet = tief = 0; } else gelandet += dt; frisch += dt;
  { const z = t0.tiefe ? .3 + .06 * Math.min(4, t0.tiefe) : 0, d = z - schleier; if (Math.abs(d) > .004) { schleier = A.ruhe ? z : schleier + d * (1 - Math.exp(-dt / 160)); A.dreck = true; } else schleier = z; }
  if (!A.dreck && ruht && !lauf && !auftakt && !stuecke.length && !worte.length && !funken.length && !geist && !(auskunft && (!auskunft.maus || auskunft.t < 200)) && frisch > 400 && gelandet > 400) return;
  A.dreck = false;
  const v = tischSicht(), F = B.farben(S), mg = Math.max(13, R.radius(S) * blick.s * 1.95 * kleiner), t = T();
  const fest = R.festHeute(S);
  Z.leeren(0, 0, 0); if (ruht) Y.bodenFest(v, 'tisch'); else { Y.hintergrund(v); Y.boden(v); } if (fest) Fe.tisch({ art: fest, F, W: A.W, H: A.H }, v, auftakt?.t || 0);
  const gefaltet = t.tiefe || lauf || griff?.f; if (gefaltet) Y.pflanzen(S.pflanzen.map(p => ({ p, matt: .5 })), S, v);
  if (schleier > .004) Z.fuellen(.012, .02, .05, schleier); // was neben dem Papier liegt, tritt zurück
  // Vorführung: Die gezeigte Hand faltet das echte Blatt
  const wach = []; let g = griff; if (geist?.art === 'falz' && !griff && !lauf) g = vorfuehren(dt);
  if (lauf) Pa.geklappt(lauf.bogen, blick, lauf.f, biegungVon(lauf), { stapel: lauf.stapel || 1 });
  else if (g?.f) Pa.geklappt(bogen, blick, g.f, Pa.rolle(bogenRadius(g.a, g.b)), { stapel: 1 + t.tiefe });
  else {
    const da = klemme(gelandet / 200); tief = A.modus === 'auf' ? Math.max(0, tief - dt / 160) : Math.min(1, tief + dt / 380); if (tief > 0 && tief < 1) A.dreck = true; Pa.unterlage(bogen, blick, { a: .55 + .45 * da, loch: tief }); // nach dem Klappen kommt das Dunkel sanft in die Löcher. Geht der Mond gleich hoch, bleiben sie offen
    const drin = marken.filter(m => imLoch(m)); for (const m of drin) { // Was getroffen ist, leuchtet im Loch. Was nur hineinragt, bleibt matt
      const x = blick.x + m.x * blick.s, y = blick.y + m.y * blick.s, q = mg * 2.6, b = groesse(m.p, blick.s), st = m.alle.map(p => wirkung?.[p.id]), an = st.some(z => z === 'auf' || z === 'mit'), weh = st.includes('verbrannt') || st.includes('geweckt');
      if (an) { const nah = drin.filter(o => Math.hypot(o.x - m.x, o.y - m.y) * blick.s < mg * 1.9).length; Z.bild(Y.hofBild(), x - q / 2, y - q / 2, q, q, { farbe: rgb1(F.l), a: .8 / nah, plus: 1 }); } // Je dichter sie liegen, desto weniger trägt jede bei: zusammen so hell wie eine allein
      Z.bild(pflanzenBild(m.p, F, S.land.nr, b * A.P, 'oben', 1), x - b / 2, y - b / 2, b, b, { farbe: an ? [1.12, 1.08, 1] : weh ? [1, .62, .5] : [.42, .44, .5] });
    }
    Pa.liegend(bogen, blick, lagenJetzt.length);
    if (wirkung) for (const m of marken) if (m.alle.some(p => ['auf', 'mit'].includes(wirkung[p.id])) && !imLoch(m)) { // geht auf, obwohl das Loch daneben liegt: Pilze am Rand des Lichts und was Glühwürmchen wecken
      const x = blick.x + m.x * blick.s, y = blick.y + m.y * blick.s, b = groesse(m.p, blick.s); wach.push([x, y, b * .62]);
      Z.bild(pflanzenBild(m.p, F, S.land.nr, b * A.P, 'oben', 1), x - b / 2, y - b / 2, b, b, { farbe: [1.14, 1.12, 1.04] });
    }
    if (davor) { if (da < 1) Pa.geklappt(davor.bogen, blick, davor.f, Pa.rolle(.002), { a: 1 - da }); else { Pa.bogenWeg(davor.bogen); davor = null; } } // was jetzt durchscheint, taucht nach und nach auf
  }
  for (const s of stuecke) { s.t += dt; if (s.t < 1500) Pa.stueck(s, blick, s.t / 1500); else Z.weg(s.c); } stuecke = stuecke.filter(s => s.t < 1500);

  // ---------- Überlage: Ringe, Schnitt, Zahlen ----------
  O.leeren(); for (const [x, y, r] of wach) O.glanz(x, y, r, .9); const s = blick.s, ort = p => [blick.x + p[0] * s, blick.y + p[1] * s], still = !lauf && !g?.f, auf = klemme(frisch / 260);
  const zahlen = [], belegt = []; for (const m of marken) {
    if (g?.f && G.seite(g.f, [m.x, m.y]) > -mg / s * .5) continue; if (lauf) continue; const [x, y] = ort([m.x, m.y]);
    if (m.art === 'k') O.schild(x, y, m.p.braucht, '#3d1c52', auf); else if (m.art === 'u') O.schild(x, y, m.p.nr, '#143a57', auf);
    if ('ku'.includes(m.art)) belegt.push([x, y]); else if (nochDa(m) > 1 && !'sbzv'.includes(m.art) && !m.zu && !auftakt) zahlen.push([x, y, nochDa(m)]);
  }
  if (!lauf) for (const h of haufen) if (!(g?.f && G.seite(g.f, [h.x, h.y]) > -mg / s * .5)) { const n = h.h.reduce((a, m) => a + nochDa(m), 0); if (n > 1) zahlen.push([...ort([h.x, h.y]), n]); }
  for (const [x, y, n] of zahlen.sort((a, b) => b[2] - a[2])) { // Zwei Zahlen dicht nebeneinander lesen sich wie eine: Jede sucht sich eine freie Ecke ihrer Blüte
    const e = mg * .42, w = O.schildMass() * 2 + 4, q = [[e, -e], [-e, -e], [e, e], [-e, e], [0, -e * 1.6], [0, e * 1.6]].map(([a, b]) => [x + a, y + b]).find(q => belegt.every(b => Math.hypot(b[0] - q[0], b[1] - q[1]) > w)); if (q) { belegt.push(q); O.schild(...q, n, '#b8371c', auf); }
  }
  if (g && !lauf) {
    O.ring(...ort(g.a), mg * .62, .35, g === griff); const z = g.f ? G.klappen(g.f, g.a) : g.a;
    if (g.auf) O.ring(...ort(g.b), mg * .78, 1, true); else if (g.f && g === griff) O.ring(...ort(z), mg * .6, .55);
    if (g !== griff) O.hand(...ort(g.b), g.druck);
  }
  if (lauf?.art === 'druck') O.falzstrich(lauf.f, blick, klemme(lauf.t / lauf.d));
  if (strich || umkreist.size) { // Beim Umfahren leuchtet auf, was schon darin liegt
    const p = strich?.length > 5 ? strich : null; gefasst = gefasstWert = 0; for (const m of marken) {
      const drin = p && umfasst(p, m), a = klemme((umkreist.get(m) || 0) + (drin ? 1 : -1) * dt / 130); if (drin && 'bzfku'.includes(m.art)) { gefasst += m.alle.length; for (const q of m.alle) gefasstWert += R.wert(S, q); }
      if (a > 0) { umkreist.set(m, a); O.glanz(...ort([m.x, m.y]), mg * .62 * (1.25 - .25 * a), a); A.dreck = true; } else umkreist.delete(m);
    }
  }
  if (strich && strich.length > 1) O.schnittlinie(strich.map(ort), schere, G.aufPapier(lagenJetzt, strich[0]) || G.aufPapier(lagenJetzt, strich[strich.length - 1]));
  if (strich?.length > 5 && gefasst) { const [x, y] = ort(strich[strich.length - 1]); const h = y - (GROB ? 52 : 34); O.schild(x, h, gefasst, '#b8371c', 1, 1.5); if (S.nacht > 2) O.text(`Wert ${wertText(gefasstWert)}`, x, h - 27, GROB ? 17 : 19, '#ffe08a'); } // so viele hat die Schere schon umfasst
  if (auskunft) { const a = auskunft; a.t += dt; if (!marken.includes(a.m) || lauf || !a.maus && a.t > 4200) auskunft = null; else if (a.t > 0) { a.text ||= auskunftVon(a.m); const z = klemme(a.t / 140) * (a.maus ? 1 : klemme((4200 - a.t) / 300)), [x, y] = ort([a.m.x, a.m.y]); O.glanz(x, y, mg * .62, z * .9); O.auskunft(x, y, mg * .62, a.text, F, z); } }
  worte = worte.filter(w => { w.t += dt; if (w.t > (w.zeile ? 2400 : 1700)) return false; O.wort(w, blick, s, F); return true; });
  if (geist?.art === 'kreis' && still && !strich) { geistZeit = (geistZeit + dt / 1000) % 3; const e = glatt(klemme((geistZeit - .4) / 1.7)), r = R.radius(S) * 1.45, l = []; for (let i = 0; i <= 40 * e; i++) { const w = i / 40 * 6.6 - 1.57; l.push(ort([geist.a[0] + Math.cos(w) * r, geist.a[1] + Math.sin(w) * r])); } if (l.length > 1) O.schnittlinie(l, geistZeit * 300, false, .7); O.hand(...(l[l.length - 1] || ort(geist.a)), geistZeit > .3 && geistZeit < 2.3 ? 1 : 0); }
  if (auftakt) auftaktZeichnen(dt, v, F);
  if (lauf && lauf.t >= lauf.d) { const l = lauf; lauf = null; A.dreck = true; l.fertig(); }
}
// ---------- Auskunft: Wer eine Blüte antippt oder mit der Maus darauf stehen bleibt, erfährt, was sie wert ist ----------
const wertText = w => w < 1000 && w % 1 ? komma(w, 1) : zahl(w);
function auskunftVon({ p, zu, alle, art }) {
  const { S } = A, n = alle.length, w = alle.reduce((a, q) => a + R.wert(S, q), 0), noch = R.maxStufe(S) - p.lv, name = R.ARTEN[art]?.name || { x: 'Stern', v: 'Kranich' }[art];
  const zeile = art === 'b' ? (zu ? 'Ruht heute Nacht und ist dann wieder offen.' : n > 1 ? 'Ein Schnitt kann sie alle treffen.' : noch < 2 ? 'Blüht ein letztes Mal.' : `Blüht noch ${noch}-mal, jedes Mal doppelt so viel wert.`)
    : { s: 'Trifft ihn Licht, reißt die Kette.', p: 'Will dicht am Licht stehen, aber nicht darin.', z: zu ? 'Ruht heute Nacht.' : 'Geht nur auf, wenn derselbe Schnitt beide trifft.', g: 'Weckt die Blüten ringsum mit auf.', k: `Braucht ${p.braucht} andere Blüten im selben Schnitt.`, f: 'Triffst du ihn jede Nacht, verdoppelt sich sein Wert.', u: zu ? 'Ruht heute Nacht.' : `Nur der ${p.nr}. Schnitt öffnet sie.`, x: 'Verdoppelt den Tau des Schnitts, der ihn trifft.', v: 'Lass ihn schlafen, dann bleibt eine große Blüte zurück.' }[art];
  return { titel: art === 'b' ? (zu ? 'Knospe' : n > 1 ? `${n} Blüten` : name) : n > 1 ? `${n} × ${name}` : name, wert: 'sxv'.includes(art) ? '' : `Wert ${wertText(w)}`, zeile };
}
export const kleinerJetzt = () => kleiner, auskunftJetzt = () => auskunft?.t > 0 ? auskunft.text : null, wortJetzt = () => worte.at(-1);
const nochDa = m => m.alle.filter(p => !['auf', 'mit'].includes(wirkung?.[p.id])).length; // Was schon im Loch liegt, zählt nicht mehr mit
const imLoch = (m, l = loecher) => { const r = R.radius(A.S) * .8 * kleiner; return l.some(p => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([x, y]) => G.inPoly(p, m.x + x, m.y + y))); };
function vorfuehren(dt) {
  geistZeit = (geistZeit + dt / 1000) % 3.6; const { a, b } = geist, z = geistZeit, e = z < 2.3 ? glatt(klemme((z - .5) / 1.3)) : 1 - glatt(klemme((z - 2.6) / .6)), p = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e], weit = Math.hypot(p[0] - a[0], p[1] - a[1]);
  return { a, b: p, f: weit > .06 ? G.falzVon(a, p) : null, auf: e > .99, druck: z > .35 && z < 2.6 ? 1 : 0 };
}
export const herein = () => { A.blick.y -= A.H * .9; };
