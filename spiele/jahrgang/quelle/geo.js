// Grundriss des Schachts als Rechenvorschrift. Ohne Browser, damit Tests ihn begehen können.
// Weltachsen: x = r·cos(w), z = r·sin(w). Größerer Winkel w heißt: weiter unten.
import { EBENEN } from './daten.js';

export const KERN = 2.0, INNEN = 2.38, AUSSEN = 4.28, WAND = 4.6, PODEST = 0.5, STUFE_W = 0.147;
const W = Math.PI * 5 / 3;
export const WINKEL = [], HOEHE = [];
for (let i = 0; i < EBENEN.length; i++) {
  if (i < 8) { WINKEL.push(i * W); HOEHE.push(i ? -5 * i : 0); } else { WINKEL.push(7 * W + 9.0); HOEHE.push(-44); }
}
export const TIEFSTE = EBENEN.length - 1;
// Räume: Breite, Länge, Kämpferhöhe (darüber Halbtonne)
export const RAUM = [
  { b: 5.6, l: 7.0, k: 1.9 }, { b: 4.4, l: 6.0, k: 1.7 }, { b: 4.4, l: 6.4, k: 1.6 }, { b: 5.2, l: 8.6, k: 1.5 }, { b: 5.6, l: 7.4, k: 1.5 },
  { b: 5.4, l: 7.4, k: 1.6 }, { b: 5.0, l: 7.0, k: 1.7 }, { b: 4.6, l: 6.2, k: 1.3 }, null,
];
export const TUER = 0.66, GANG = 1.0; // halbe Türbreite, Länge des Durchgangs
export const HOEHLE = { innen: 2.6, aussen: 9.4 };

export function bodenHoehe(w) {
  if (w <= WINKEL[0] + PODEST) return 0;
  for (let i = 0; i < TIEFSTE; i++) {
    const a = WINKEL[i] + PODEST, b = WINKEL[i + 1] - PODEST;
    if (w < a) return HOEHE[i];
    if (w < b) return HOEHE[i] + (HOEHE[i + 1] - HOEHE[i]) * (w - a) / (b - a);
  }
  return HOEHE[TIEFSTE];
}
// Welche Ebene: ganzzahlig auf dem Podest, dazwischen gebrochen.
export function ebeneBei(tiefe) {
  const y = -tiefe; if (y >= 0) return 0;
  for (let i = 0; i < TIEFSTE; i++) if (y >= HOEHE[i + 1]) return i + (HOEHE[i] - y) / (HOEHE[i] - HOEHE[i + 1]);
  return TIEFSTE;
}
export function rateBei(tiefe) {
  const e = ebeneBei(tiefe); if (e <= 0.04) return 0;
  const i = Math.min(TIEFSTE - 1, Math.floor(e)), f = e - i;
  const a = Math.log(i === 0 ? 0.0012 : EBENEN[i].rate), b = Math.log(EBENEN[i + 1].rate);
  return Math.exp(a + (b - a) * f);
}
export const punkt = (w, r) => ({ x: Math.cos(w) * r, z: Math.sin(w) * r });
// Raumkoordinaten (u quer, v nach außen ab Schachtwand) in Welt und zurück.
export function ausRaum(e, u, v) { const c = Math.cos(WINKEL[e]), s = Math.sin(WINKEL[e]); return { x: c * (WAND + v) - s * u, z: s * (WAND + v) + c * u }; }
export function inRaum(e, x, z) { const c = Math.cos(WINKEL[e]), s = Math.sin(WINKEL[e]); return { u: -s * x + c * z, v: c * x + s * z - WAND }; }

// Bewegt ort um (dx, dz) und hält ihn im Begehbaren. ort: {art:'schacht'|'raum'|'grund', w, r, e, u, v, x, z, y}
// sperre: tiefste offene Ebene. hindernis: (e) => [{u,v,r}]. Rückgabe: Winkeländerung für den mitdrehenden Blick.
export function bewege(ort, dx, dz, sperre = TIEFSTE, hindernis = () => []) {
  let dreh = 0;
  if (ort.art === 'raum') {
    const m = RAUM[ort.e], c = Math.cos(WINKEL[ort.e]), s = Math.sin(WINKEL[ort.e]);
    let u = ort.u - s * dx + c * dz, v = ort.v + c * dx + s * dz; const rand = ort.e ? 0.5 : 0.95, links = ort.e ? 0.5 : 1.3, vorne = ort.e ? 1.45 : 1.05; // Abstand zu Wand, Regal, Zettelbrett und Bord, damit niemand mit der Nase davorsteht
    if (ort.v >= GANG && v < GANG && Math.abs(u) > TUER - 0.02) v = GANG;
    if (v < GANG) u = Math.max(-TUER + 0.02, Math.min(TUER - 0.02, u));
    u = Math.max(-m.b / 2 + links, Math.min(m.b / 2 - rand, u)); v = Math.min(m.l - vorne, v);
    for (const h of hindernis(ort.e)) { const du = u - h.u, dv = v - h.v, d = Math.hypot(du, dv), mind = h.r + 0.27; if (d < mind && d > 1e-4) { u = h.u + du / d * mind; v = h.v + dv / d * mind; } }
    u = Math.max(-m.b / 2 + links, Math.min(m.b / 2 - rand, u)); v = Math.min(m.l - vorne, v);
    if (v < -0.4) { const p = ausRaum(ort.e, u, v); ort.art = 'schacht'; ort.r = Math.min(AUSSEN, Math.hypot(p.x, p.z)); ort.w = WINKEL[ort.e] + Math.atan2(u, WAND + v); }
    else { ort.u = u; ort.v = v; }
  } else if (ort.art === 'grund') {
    let x = ort.x + dx, z = ort.z + dz; let r = Math.hypot(x, z);
    const f = r < HOEHLE.innen ? HOEHLE.innen / r : r > HOEHLE.aussen ? HOEHLE.aussen / r : 1; x *= f; z *= f; r *= f;
    // zurück auf die Treppe: Anfang der Stufen liegt bei WINKEL[8]-PODEST
    const wTreppe = WINKEL[TIEFSTE] - PODEST, alt = Math.atan2(ort.z, ort.x) - wTreppe, neu = Math.atan2(z, x) - wTreppe;
    const n = a => Math.atan2(Math.sin(a), Math.cos(a));
    if (n(alt) >= 0 && n(neu) < 0 && n(alt) < 1 && r < AUSSEN + 0.25 && r > INNEN - 0.1) { ort.art = 'schacht'; ort.w = wTreppe + n(neu); ort.r = Math.min(AUSSEN, Math.max(INNEN, r)); }
    else if (n(alt) < 0 && n(neu) >= 0 && n(alt) > -1 && false) { /* von hinten gegen die Treppe: egal, man steht darunter */ }
    else { ort.x = x; ort.z = z; }
  } else {
    const c = Math.cos(ort.w), s = Math.sin(ort.w); const dr = c * dx + s * dz, dt = -s * dx + c * dz;
    let r = ort.r + dr, w = ort.w + dt / ort.r;
    if (w < -PODEST + 0.1) w = -PODEST + 0.1;
    if (sperre < TIEFSTE && w > WINKEL[sperre] + PODEST - 0.2) w = WINKEL[sperre] + PODEST - 0.2; // mit Abstand, sonst steckt das Auge im Gitter
    if (r > AUSSEN) {
      const e = ebenePodest(w); const u = e >= 0 ? Math.sin(w - WINKEL[e]) * r : 9;
      if (e >= 0 && e < TIEFSTE && Math.abs(u) < TUER) { ort.art = 'raum'; ort.e = e; ort.u = u; ort.v = Math.cos(w - WINKEL[e]) * r - WAND; ort.w = w; ort.r = AUSSEN; }
      else r = AUSSEN;
    }
    if (ort.art === 'schacht') {
      r = Math.max(INNEN, Math.min(AUSSEN, r)); dreh = w - ort.w; ort.w = w; ort.r = r;
      if (w >= WINKEL[TIEFSTE] - PODEST) { ort.art = 'grund'; const p = punkt(w, r); ort.x = p.x; ort.z = p.z; }
    }
  }
  setzeWelt(ort); return dreh;
}
export function ebenePodest(w) { for (let i = 0; i <= TIEFSTE; i++) if (Math.abs(w - WINKEL[i]) <= PODEST + 0.02) return i; return -1; }
export function setzeWelt(ort) {
  if (ort.art === 'raum') { const p = ausRaum(ort.e, ort.u, ort.v); ort.x = p.x; ort.z = p.z; ort.y = HOEHE[ort.e]; }
  else if (ort.art === 'schacht') { const p = punkt(ort.w, ort.r); ort.x = p.x; ort.z = p.z; ort.y = bodenHoehe(ort.w); const e = ebenePodest(ort.w); if (e >= 0) ort.e = e; }
  else { ort.y = HOEHE[TIEFSTE]; ort.e = TIEFSTE; }
  return ort;
}
