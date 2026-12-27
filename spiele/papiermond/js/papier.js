// Das Blatt als Körper: Es biegt sich beim Falten, wirft Schatten, hat Vorder- und Rückseite.
// Gerechnet wird quer zum Falz: jede Zeile des Netzes ist ein Abstand w von der Falzlinie.
import * as Z from './buehne.js';
import * as G from './geo.js';
import { papierBild } from './bild.js';
import { leinwand } from './malen.js';

const { sin, cos, min, max, PI } = Math;
const D = 3.4; // Augenhöhe über dem Tisch, in Mondradien
const L = [-.36, -.5, .79], N = 46, feld = new Float32Array((N + 1) * 16);
const glatt = t => t * t * (3 - 2 * t);

// ---------- Biegung ----------
// Um einen Zylinder gelegt: Der Punkt unter dem Finger bleibt genau unter dem Finger.
export function rolle(rho) {
  const w0 = -PI / 2 * rho, lang = PI * rho;
  return { von: w0, enge: [w0, w0 + lang], an(w) { if (w <= w0) return [w, 0, 0]; if (w < w0 + lang) { const a = (w - w0) / rho; return [w0 + rho * sin(a), rho * (1 - cos(a)), a]; } return [-w, 2 * rho, PI]; } };
}
// Aufschwingen um den Falz. winkel: 0 offen, PI zugeklappt; zug: wie weit die Kante hinterherhinkt
export function schwung(winkel, zug, weite = 2.2) {
  const n = 60, l = [[0, 0, 0]], d = weite / n; let o = 0, h = 0;
  for (let i = 1; i <= n; i++) { const w = i * d, a = max(-.12, min(PI + .05, winkel * min(1, w / .07) + zug * w * min(1, w / .2))); o += cos(a) * d; h += sin(a) * d; l.push([o, max(0, h), a]); }
  return { von: 0, enge: [0, .16], an(w) { if (w <= 0) return [w, 0, 0]; const q = min(n - .001, w / d), i = q | 0, t = q - i, a = l[i], b = l[i + 1]; return [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t); } };
}
const helle = (f, a) => { let nx = -sin(a) * f.nx, ny = -sin(a) * f.ny, nz = cos(a); if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; } return .34 + .66 * max(0, nx * L[0] + ny * L[1] + nz * L[2]) / L[2]; };

function zeilen(f, weit, von, bis, enge, biegung, v) {
  // In der engen Biegung liegen die Zeilen dichter
  const tx = -f.ny, ty = f.nx, q = weit * 1.45; let j = 0; const ws = [];
  if (enge) { const [a, b] = [max(von, enge[0]), min(bis, enge[1])]; const n1 = a > von ? 1 : 0, n2 = 26; for (let i = 0; i < n1; i++) ws.push(von); for (let i = 0; i <= n2; i++) ws.push(a + (b - a) * i / n2); const rest = N - ws.length + 1; for (let i = 1; i <= rest; i++) ws.push(b + (bis - b) * i / rest); } else ws.push(von, bis);
  for (const w of ws) {
    const [o, h, a] = biegung ? biegung.an(w) : [w, 0, 0], k = 1 - h / D, hell = helle(f, a), hinten = cos(a) < 0 ? 1 : 0;
    for (const s of [-1, 1]) {
      const px = f.nx * (f.d + w) + tx * q * s, py = f.ny * (f.d + w) + ty * q * s, rx = f.nx * (f.d + o) + tx * q * s, ry = f.ny * (f.d + o) + ty * q * s;
      feld.set([v.x + rx * v.s / k, v.y + ry * v.s / k, k, h, px / weit * .5 + .5, py / weit * .5 + .5, hell, hinten], j); j += 8;
    }
  }
  return j / 8;
}

// ---------- Ein Bogen: Bild, Schattenriss, Maße ----------
export function bogenBauen(tisch, art, tiefe, gr, weit, malen) {
  const c = papierBild(tisch, art, tiefe, gr, weit, true), g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop';
  let kante = null; if (malen && tiefe) { const k = Math.round(gr * .6); kante = leinwand(k, k); kante.getContext('2d').drawImage(c, 0, 0, k, k); } // die Lagen darunter sind unbemalt, sonst zögen Blüten am Rand Streifen
  malen?.(g, gr, gr / 2 / weit); g.globalCompositeOperation = 'source-over';
  const z = 320, m = z / 2 / (weit * 1.25), a = leinwand(z, z), h = a.getContext('2d'), riss = leinwand(z, z), r = riss.getContext('2d');
  h.translate(z / 2, z / 2); h.fillStyle = '#04060c'; h.beginPath(); for (const p of G.lagen(tisch.falze, tiefe)) { p.forEach((q, i) => h[i ? 'lineTo' : 'moveTo'](q[0] * m, q[1] * m)); h.closePath(); } h.fill('nonzero');
  r.shadowColor = '#04060c'; r.shadowBlur = z * .035; r.shadowOffsetX = z * 2; r.drawImage(a, -z * 2, 0); // nur der weiche Schatten
  const still = { falze: tisch.falze.slice(), schnitte: tisch.schnitte.slice() };
  return { c, kante, riss, scharf: a, weit, tiefe, rueck: () => { const u = papierBild(still, art, tiefe, gr, weit, true, true), g2 = u.getContext('2d'); g2.setTransform(1, 0, 0, 1, 0, 0); g2.globalAlpha = 1; g2.globalCompositeOperation = 'source-atop'; malen?.(g2, gr, gr / 2 / weit); g2.globalCompositeOperation = 'source-over'; return u; } };
}
export const bogenWeg = b => { if (b) Z.weg(b.c, b.kante, b.riss, b.scharf, b.unten); };
// Die Unterseite entsteht erst, wenn das Blatt wirklich umgeklappt wird
export const rueckseite = b => b.unten ||= b.rueck();

// Weicher Schatten unter dem liegenden Blatt, dazu Dunkel in den Löchern
export function unterlage(b, v, { a = 1, hoch = 0, loch = 1 } = {}) {
  const g = v.s * 2 * b.weit * 1.25;
  Z.bild(b.riss, v.x - g / 2 + 4 + hoch * 30, v.y - g / 2 + 10 + hoch * 70, g, g, { a: .82 * a });
  if (loch > 0) Z.bild(b.scharf, v.x - g / 2, v.y - g / 2, g, g, { a: .5 * a * loch });
}
// Offen liegend, mit sichtbarer Kante aus so vielen Lagen, wie gefaltet ist
export function liegend(b, v, lagen = 1, a = 1) {
  const g = v.s * 2 * b.weit, n = min(5, Math.ceil(Math.log2(lagen + 1))), t = max(.7, v.s * .0042);
  for (let i = n; i > 0; i--) Z.bild(b.kante || b.c, v.x - g / 2 + i * t * .35, v.y - g / 2 + i * t, g, g, { a, farbe: i % 2 ? [.62, .55, .46] : [.8, .73, .63] });
  Z.bild(b.c, v.x - g / 2, v.y - g / 2, g, g, { a });
}
// Mit Klappe in Bewegung. biegung aus rolle() oder schwung()
export function geklappt(b, v, f, biegung, { stapel = 1, sicht = 1, a = 1 } = {}) {
  const w = b.weit * 1.45 + Math.abs(f.d), bild = Z.tex(b.c), unten = Z.tex(rueckseite(b)), schatten = { uB: bild }, von = biegung.von;
  // Schatten des ganzen Blatts auf dem Boden, dann der feste Teil
  let n = zeilen(f, b.weit, -w, von, null, null, v);
  for (const [k, o] of [[1.6, .2], [.8, .26]]) Z.streifen(feld.subarray(0, n * 8), n, { ...schatten, uSchatten: o * a, uVers: [4 * k, 9 * k], uBias: 3.4 });
  const t = max(.7, v.s * .0042); if (a === 1) for (let i = min(4, stapel); i > 0; i--) Z.streifenNochmal(n, { uB: bild, uFarbe: [.7, .63, .53, 1], uVers: [i * t * .35, i * t] });
  Z.streifenNochmal(n, { uB: bild, uFarbe: [1, 1, 1, a] });
  // Klappe: erst das Stück, das unter der Rolle hochsteigt, damit auch darauf Schatten fällt, dann ihr Schatten (je höher, desto weiter und weicher), dann sie selbst
  if (von < 0) { n = zeilen(f, b.weit, von, 0, biegung.enge, biegung, v); const l = feld.subarray(0, n * 8); if (a === 1) for (let i = min(4, stapel); i > 0; i--) Z.streifen(l, n, { uB: bild, uFarbe: [.7, .63, .53, 1], uVers: [i * t * .35, i * t] }); n = zeilen(f, b.weit, von - .012, 0, biegung.enge, biegung, v); Z.streifen(feld.subarray(0, n * 8), n, { uB: bild, uFarbe: [1, 1, 1, a] }); } // greift ein wenig über, sonst blitzt an der Naht der Rand durch
  n = zeilen(f, b.weit, max(von, 0), w, biegung.enge, biegung, v); const s = v.s; let hub = 0; for (let i = 3; i < n * 8; i += 8) hub = max(hub, feld[i]);
  // Viele hauchdünne Abzüge dicht nebeneinander ergeben einen weichen Verlauf statt Streifen
  const zuege = Z.sparsam() ? 5 : max(4, min(20, Math.ceil(hub * s * .66 / 2.5))), je = 1 - (1 - .46 * sicht * a) ** (1 / zuege);
  for (let i = 0; i < zuege; i++) { const e = (i + .5) / zuege; Z[i ? 'streifenNochmal' : 'streifen'](...(i ? [] : [feld.subarray(0, n * 8)]), n, { ...schatten, uSchatten: je, uVers: [0, 0], uHub: [(.04 + .26 * e) * s, (.12 + .56 * e) * s], uBias: 3 + 2 * e }); }
  Z.streifenNochmal(n, { uB: bild, uFarbe: [1, 1, 1, a], uUnten: unten, uZwei: 1 });
}
// Ein ausgeschnittenes Stück: biegt sich, dreht sich, segelt davon. e läuft 0..1
export function stueck(s, v, e) {
  const g = s.gr * v.s, hub = sin(min(1, e * 2.2) * PI * .5) * .14 * (1 - e), a = e < .82 ? 1 : (1 - e) / .18;
  const x = v.x + s.x * v.s + sin(e * 7 + s.zufall * 6) * e * v.s * .22 + s.dreh * e * v.s * .35, y = v.y + s.y * v.s - hub * v.s * .7 + e * e * v.s * 1.5;
  const kipp = sin(e * 9 + s.zufall * 5) * min(1, e * 3) * .95, drall = s.dreh * e * 2.2, r = g / 2, gross = 1 + hub * 1.4, z = 12; let j = 0;
  for (let i = 0; i <= z; i++) { const t = i / z * 2 - 1, wolb = min(1, e * 4) * .55 * (1 - t * t), w = kipp + t * min(1, e * 4) * .7 * s.dreh; for (const q of [-1, 1]) { const px = t * r * cos(kipp) * gross, py = q * r * gross - wolb * r * .3, X = px * cos(drall) - py * sin(drall), Y = px * sin(drall) + py * cos(drall); feld.set([x + X, y + Y, 1, hub, t * .5 + .5, q * .5 + .5, .62 + .4 * cos(w - .4), cos(kipp) < 0 ? 1 : 0], j); j += 8; } }
  const n = j / 8, bild = Z.tex(s.c); Z.streifen(feld.subarray(0, j), n, { uB: bild, uSchatten: .34 * a, uVers: [8 + hub * 120, 14 + hub * 260 + e * 30], uBias: 2.5 }); Z.streifenNochmal(n, { uB: bild, uFarbe: [1, 1, 1, a], uFaser: Z.faser() });
}
export { glatt };
