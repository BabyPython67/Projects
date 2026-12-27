// Gezeichnetes für die Karten: der Querschnitt durchs Land, Tonpapier, Bögen, Blattturm.
import * as R from './regeln.js';
import * as B from './bild.js';
import { runden, lagen } from './geo.js';
import { faserBild, leinwand, misch, rauschen, faserMuster } from './malen.js';
import { pflanzenBild } from './pflanzen.js';
import { nebelBild } from './ort.js';
import { SCHRIFT } from './ueber.js';

const TAU = Math.PI * 2;
// Farben des Ortes für die Bedienung, dazu die Papierfaser als Hintergrund
export function faerben(s) {
  const F = B.farben(s), w = document.documentElement.style, karte = misch(misch(F.b, F.h[0], .52), '#05080f', .12);
  const satz = { karte, karte2: misch(karte, F.bh, .3), karte3: misch(karte, '#000000', .38), rand: misch(karte, F.l, .34), licht: F.l, glut: F.f[0], warm: misch(F.l, F.f[0], .42), dunst: misch(karte, F.l, .2), nacht: F.h[0], leise: misch(misch(F.bh, '#ffffff', .62), F.l, .3) };
  for (const k in satz) w.setProperty('--' + k, satz[k]);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', F.h[0]);
}
let faserFertig = false;
export function faserAnlegen() {
  if (faserFertig) return; faserFertig = true; const c = leinwand(256, 256); c.getContext('2d').drawImage(faserBild(), 0, 0, 256, 256, 0, 0, 256, 256);
  c.toBlob(b => b && document.documentElement.style.setProperty('--faser', `url(${URL.createObjectURL(b)})`));
}

// ---------- Ausbau als Querschnitt ----------
// zeilen: Mitte und Höhe jeder Zeile in CSS-Pixeln, stufe: Ausbaustufen (dürfen beim Wachsen Bruchteile sein)
export const REIHE = ['licht', 'falz', 'schnitt', 'land', 'boden', 'wurzel'];
export function querschnitt(c, s, zeilen, stufe, kann, p) {
  const b = c.width / p, h = c.height / p, g = c.getContext('2d'), F = B.farben(s), z = Object.fromEntries(REIHE.map((k, i) => [k, zeilen[i]])), x0 = Math.min(104, b * .17); g.setTransform(p, 0, 0, p, 0, 0); g.clearRect(0, 0, b, h);
  const v = g.createLinearGradient(0, 0, 0, z.land.y); v.addColorStop(0, misch(F.h[0], '#02040a', .3)); v.addColorStop(1, misch(F.h[1], F.l, .06)); g.fillStyle = v; g.fillRect(0, 0, b, h); let r = rauschen(9);
  for (let i = 0; i < 46; i++) { g.fillStyle = F.l; g.globalAlpha = r() * .6; g.beginPath(); g.arc(r() * b, r() * z.schnitt.y, .5 + r() * 1, 0, TAU); g.fill(); } g.globalAlpha = 1;
  // Ferne und Boden aus Papierlagen
  const lage = (y, hub, f, seed) => { r = rauschen(seed); const a = r() * 9, q = new Path2D(); q.moveTo(-5, h + 5); for (let i = 0; i <= 40; i++) q.lineTo(i / 40 * (b + 10) - 5, y - hub * (Math.sin(i * .21 + a) * .6 + Math.sin(i * .53 + a * 2) * .3)); q.lineTo(b + 5, h + 5); g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 12 * p; g.shadowOffsetY = -3 * p; g.fillStyle = f; g.fill(q); g.restore(); g.save(); g.clip(q); g.globalAlpha = .6; g.fillStyle = faserMuster(g); g.fillRect(0, 0, b, h); g.restore(); };
  const boden = z.land.y + z.land.h * .3; lage(boden - z.land.h * .42, 12, misch(F.h[1], F.b, .55), 3); lage(boden - z.land.h * .14, 8, misch(F.b, F.bh, .35), 4); lage(boden, 4, misch(F.b, F.bh, .7), 5);
  lage(z.boden.y - z.boden.h * .36, 5, misch('#3a2418', F.b, .45), 6); lage(z.wurzel.y - z.wurzel.h * .5, 6, misch('#24160f', F.h[0], .4), 7); lage(z.wurzel.y + z.wurzel.h * .34, 5, misch('#150d0a', F.h[0], .5), 8);
  const schein = (x, y, q, a) => { const w = g.createRadialGradient(x, y, 0, x, y, q); w.addColorStop(0, F.l + 'cc'); w.addColorStop(1, F.l + '00'); g.save(); g.globalAlpha = a; g.fillStyle = w; g.fillRect(x - q, y - q, q * 2, q * 2); g.restore(); };
  // Fäden, an denen alles hängt
  g.strokeStyle = 'rgba(255,240,214,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0, z.licht.y); g.moveTo(x0 - 15, z.licht.y); g.lineTo(x0 - 15, z.falz.y); g.moveTo(x0 + 13, z.licht.y); g.lineTo(x0 + 13, z.schnitt.y - 16); g.stroke();
  // Mond: mit jeder Stufe mehr Löcher und mehr Schein
  { const n = stufe.licht, R0 = Math.min(z.licht.h * .4, 34); schein(x0, z.licht.y, R0 * (2.1 + Math.min(1.8, n * .16)), .35 + Math.min(.5, n * .06)); g.fillStyle = '#fff6dd'; g.beginPath(); g.arc(x0, z.licht.y, R0, 0, TAU); g.fill();
    const pap = leinwand(R0 * 2 * p, R0 * 2 * p), q = pap.getContext('2d'); q.scale(p, p); q.translate(R0, R0); const f = q.createRadialGradient(0, 0, 0, 0, 0, R0); f.addColorStop(0, '#b9753a'); f.addColorStop(1, '#6d3c1c'); q.fillStyle = f; q.beginPath(); q.arc(0, 0, R0, 0, TAU); q.fill(); q.globalCompositeOperation = 'destination-out';
    const ring = Math.min(3, 1 + n / 4), k = 6; for (let e = 0; e < Math.ceil(ring); e++) for (let i = 0; i < k + e * 2; i++) { const w = i * TAU / (k + e * 2) + e * .4, d = R0 * (.3 + e * .24), gr = R0 * (.085 + .02 * e) * Math.min(1, ring - e) * (1 + Math.min(1, n * .12)); q.save(); q.rotate(w); q.beginPath(); q.ellipse(d, 0, gr * 1.5, gr, 0, 0, TAU); q.fill(); q.restore(); }
    q.beginPath(); q.arc(0, 0, R0 * .12, 0, TAU); q.fill(); g.drawImage(pap, x0 - R0, z.licht.y - R0, R0 * 2, R0 * 2); }
  const papier = f => { g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 8 * p; g.shadowOffsetY = 3 * p; f(); g.restore(); };
  // Falzbein mit einem gefalteten Blatt, das je Stufe eine Kante mehr hat
  { const y = z.falz.y, H = Math.min(z.falz.h * .36, 34); if (kann.falz) schein(x0, y, H * 2, .4); papier(() => { g.translate(x0 - 15, y); g.rotate(.12); g.fillStyle = '#efe6d2'; g.beginPath(); g.moveTo(-5, -H); g.quadraticCurveTo(0, -H - 6, 5, -H); g.lineTo(6, H * .6); g.quadraticCurveTo(3, H * 1.05, 0, H * 1.12); g.quadraticCurveTo(-5, H * .9, -6, H * .6); g.closePath(); g.fill(); g.fillStyle = 'rgba(90,60,30,.35)'; g.beginPath(); g.arc(0, -H + 3, 1.6, 0, TAU); g.fill(); });
    const n = 2 + stufe.falz, w = 40 / n; for (let i = 0; i < Math.ceil(n); i++) { const t = Math.min(1, n - i), x = x0 + 4 + i * w; g.fillStyle = i % 2 ? '#d9c9a4' : '#fff3d8'; g.beginPath(); g.moveTo(x, y - 13 + (i % 2) * 5); g.lineTo(x + w * t, y - 13 + ((i + 1) % 2) * 5); g.lineTo(x + w * t, y + 15 + ((i + 1) % 2) * 5); g.lineTo(x, y + 15 + (i % 2) * 5); g.fill(); } }
  // Schere, daneben je Schnitt ein leuchtendes Loch
  { const y = z.schnitt.y; if (kann.schnitt) schein(x0, y, 60, .4); papier(() => { g.translate(x0 + 13, y); g.rotate(1.57); for (const q of [-1, 1]) { g.save(); g.rotate(q * .24); g.fillStyle = q > 0 ? '#b9c4cf' : '#e8eef3'; g.beginPath(); g.moveTo(28, 0); g.quadraticCurveTo(12, q * -6, -2, q * -3); g.lineTo(-2, q * 1.5); g.fill(); g.strokeStyle = misch(F.f[0], '#7a1f0a', .35); g.lineWidth = 4; g.beginPath(); g.ellipse(-11, q * 5, 9, 5.8, q * .4, 0, TAU); g.stroke(); g.restore(); } });
    const n = 2 + stufe.schnitt; for (let i = 0; i < Math.ceil(n); i++) { const t = Math.min(1, n - i), X = x0 - 20 - (i % 2) * 14, Y = y - 20 + (i >> 1) * 13; schein(X, Y, 11 * t, .8); g.fillStyle = '#fff4d6'; g.beginPath(); g.arc(X, Y, 3.6 * t, 0, TAU); g.fill(); } }
  // Wurzeln, dann Keime, dann Pflanzen darüber
  { g.lineCap = 'round'; g.strokeStyle = misch(F.f[1], '#7a5a3a', .45); r = rauschen(21); const n = 1 + stufe.wurzel; for (const X of [x0 - 34, x0, x0 + 32]) for (let i = 0; i < Math.ceil(n) + 1; i++) { const t = Math.min(1, n + 1 - i); let x = X, y = boden, w = (r() - .5) * 1.5, l = (h - boden) * (.17 + .035 * Math.min(4, stufe.wurzel)) * t; for (let k = 0; k < 4; k++) { const a = x + Math.sin(w) * l * .7, e = y + Math.cos(w) * l; g.lineWidth = 3.6 - k * .8; g.globalAlpha = .8 - k * .12; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (a - x) * .1, (y + e) / 2, a, e); g.stroke(); x = a; y = e; w += (r() - .5) * 1.5; l *= .86; } } g.globalAlpha = 1; }
  { r = rauschen(33); const n = R.ausbauWert(s, 'boden', Math.floor(stufe.boden)) + stufe.boden % 1; for (let i = 0; i < Math.ceil(n); i++) { const t = Math.min(1, n - i), x = x0 - 46 + (i * 37 % 92) + r() * 6, y = z.boden.y - 10 + (i * 23 % 34) * (z.boden.h / 90); schein(x, y, 13 * t, kann.boden ? .9 : .5); g.fillStyle = '#ffedbd'; g.beginPath(); g.ellipse(x, y, 2.6 * t, 3.8 * t, .4, 0, TAU); g.fill(); } }
  { if (kann.land) schein(x0, boden - 24, 70, .4); const n = 3 + stufe.land, gr = Math.min(z.land.h * .86, 84) * (1 - Math.min(5, stufe.land) * .055); for (let i = 0; i < Math.ceil(n); i++) { const t = Math.min(1, n - i), k = i % 2 ? 1 : -1, x = x0 + k * Math.ceil(i / 2) * (104 / Math.max(4, n + 1)), q = gr * t * (i % 3 ? .84 : 1); g.drawImage(pflanzenBild({ art: 'b', lv: Math.min(4, i % 3 + (stufe.wurzel | 0) % 2), id: i, ruht: 0 }, F, s.land.nr, gr * p, 'seite', 1), x - q / 2, boden - q * .95 + (i % 3) * 3, q, q); } }
  const d = g.createLinearGradient(b * .3, 0, b * .52, 0); d.addColorStop(0, 'rgba(4,8,14,0)'); d.addColorStop(1, 'rgba(4,8,14,.5)'); g.fillStyle = d; g.fillRect(0, 0, b, h);
}

// ---------- Das große Blatt neben Dingen, die man kennt (jeder Schritt verdoppelt) ----------
export function turm(c, s) {
  const f = s.falze, F = B.farben(s), g = c.getContext('2d'), b = c.width, h = c.height, ganz = f < R.MOND_FALZE ? R.MOND_FALZE : f < R.RAND_FALZE ? R.RAND_FALZE : R.RAND_FALZE + 30 * Math.floor((f - R.RAND_FALZE) / 30 + 1), // danach in Etappen von dreißig Falzen
     v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, misch(F.h[0], '#02040a', .3)); v.addColorStop(1, F.h[1]); g.fillStyle = v; g.fillRect(0, 0, b, h); const r = rauschen(17);
  for (let i = 0; i < 90; i++) { g.fillStyle = F.l; g.globalAlpha = r() * .7; g.beginPath(); g.arc(r() * b, r() * h * .7, .8 + r() * 1.8, 0, TAU); g.fill(); } g.globalAlpha = 1;
  // Eine Treppe aus Papier führt zum Mond
  const x0 = 46, x1 = b - 150, y0 = h - 40, X = n => x0 + (x1 - x0) * n / ganz, Y = n => y0 - (h - 170) * (n / ganz) ** 1.5, mx = b - 86, my = 92;
  const l = g.createRadialGradient(mx, my, 20, mx, my, 230); l.addColorStop(0, F.l + 'cc'); l.addColorStop(1, F.l + '00'); g.globalAlpha = .3 + .6 * Math.min(1, f / ganz); g.fillStyle = l; g.fillRect(0, 0, b, h); g.globalAlpha = 1; g.fillStyle = F.l; g.beginPath(); g.arc(mx, my, 54, 0, TAU); g.fill(); g.fillStyle = '#ffffff66'; for (const [x, y, q] of [[-18, -12, 9], [14, 16, 12], [20, -20, 6]]) { g.beginPath(); g.arc(mx + x, my + y, q, 0, TAU); g.fill(); }
  for (let i = 0; i < ganz; i++) { const da = i < f, w = (x1 - x0) / ganz; g.fillStyle = da ? misch(i % 2 ? '#efe2c4' : '#d9c69c', F.l, .2) : 'rgba(255,255,255,.09)'; if (da) { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10; } g.beginPath(); g.moveTo(X(i) + 1, y0); g.lineTo(X(i) + 1, Y(i + 1) + 3); g.lineTo(X(i) + w - 1, Y(i + 1)); g.lineTo(X(i) + w - 1, y0); g.fill(); g.shadowColor = 'transparent'; }
  g.fillStyle = F.l; g.font = `400 58px ${SCHRIFT}`; g.textAlign = f > ganz * .6 ? 'right' : f < ganz * .25 ? 'left' : 'center'; g.fillText(R.dickeText(f), f < ganz * .25 ? x0 : X(f), Math.max(66, Y(f) - 26));
}

// ---------- Form eines Schnitts, wie sie am Morgen aufleuchtet ----------
export function schnittForm({ poly, tiefe }, falze) { // Was weit über den Stapel hinausragt, wird abgeschnitten. Der Stapel kann nach dem Falten irgendwo liegen
  const e = lagen(falze, tiefe).flat(), rand = k => [Math.min(...e.map(q => q[k])) - .15, Math.max(...e.map(q => q[k])) + .15], [xa, xb] = rand(0), [ya, yb] = rand(1), p = runden(poly).map(q => [Math.max(xa, Math.min(xb, q[0])), Math.max(ya, Math.min(yb, q[1]))]), x = p.map(q => q[0]), y = p.map(q => q[1]), x0 = Math.min(...x), y0 = Math.min(...y), g = Math.max(Math.max(...x) - x0, Math.max(...y) - y0, .01), ox = (g - (Math.max(...x) - x0)) / 2, oy = (g - (Math.max(...y) - y0)) / 2;
  return `<svg class="form" viewBox="-6 -6 112 112" aria-hidden="true"><path d="M${p.map(q => `${((q[0] - x0 + ox) / g * 100).toFixed(1)} ${((q[1] - y0 + oy) / g * 100).toFixed(1)}`).join('L')}Z"/></svg>`;
}
// Die Werkzeuge, die man in jedes Land mitnimmt, als kleine Papierbilder auf hellem Bogen
export function werkzeugBild(s, a, gr = 96) {
  const c = leinwand(gr, gr), g = c.getContext('2d'), F = B.farben(s), q = gr / 96, P = (f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach((o, i) => g[i ? o.length > 2 ? 'quadraticCurveTo' : 'lineTo' : 'moveTo'](...o)); g.closePath(); g.fill(); }; g.scale(q, q); g.lineCap = g.lineJoin = 'round'; g.shadowColor = 'rgba(60,30,10,.45)'; g.shadowBlur = 5 * q; g.shadowOffsetY = 2 * q;
  if (a === 'falz') { for (let i = 0; i < 4; i++) P(i % 2 ? '#b98d5f' : '#e0b888', [34 + i * 13, 22 + (i % 2) * 7], [47 + i * 13, 22 + ((i + 1) % 2) * 7], [47 + i * 13, 72 + ((i + 1) % 2) * 7], [34 + i * 13, 72 + (i % 2) * 7]); g.save(); g.translate(24, 48); g.rotate(.18); P('#fffaf0', [-7, -30], [0, -41, 7, -30], [8, 20], [4, 36, 0, 39], [-7, 30, -8, 20]); g.restore(); }
  if (a === 'schnitt') { g.translate(42, 57); g.rotate(-.62); g.scale(1.42, 1.42); for (const k of [-1, 1]) { g.save(); g.rotate(k * .24); P(k > 0 ? '#8d9aa8' : '#c3ccd6', [34, 0], [14, k * -7, -3, k * -4], [-3, k * 2]); g.strokeStyle = '#b8371c'; g.lineWidth = 5; g.beginPath(); g.ellipse(-18, k * 7, 11.5, 7.5, k * .4, 0, TAU); g.stroke(); g.restore(); } g.fillStyle = '#5a6470'; g.beginPath(); g.arc(-2, 0, 2.6, 0, TAU); g.fill(); }
  if (a === 'land') { P(misch(F.b, F.bh, .2), [4, 80], [6, 56, 48, 60], [90, 56, 92, 80], [48, 92, 4, 80]); P(misch(F.b, F.bh, .8), [12, 78], [18, 63, 48, 66], [82, 63, 84, 78], [48, 87, 12, 78]); [[26, 72, 44], [70, 73, 44], [48, 80, 60]].forEach(([x, y, w], i) => g.drawImage(pflanzenBild({ art: 'b', lv: 1 + i, id: i, ruht: 0 }, F, s.land.nr, w * 3, 'seite', 1), x - w / 2, y - w * .95, w, w)); }
  if (a === 'boden') { P('#5a3a22', [6, 58], [30, 46, 50, 54], [74, 62, 90, 52], [90, 84], [48, 92, 6, 84]); P('#7a5233', [6, 58], [30, 46, 50, 54], [74, 62, 90, 52], [90, 62], [70, 70, 48, 63], [26, 56, 6, 68]); g.fillStyle = '#ffdf8f'; for (const [x, y] of [[24, 74], [48, 78], [71, 74]]) { g.beginPath(); g.ellipse(x, y, 4.6, 6.6, .4, 0, TAU); g.fill(); } g.strokeStyle = misch(F.bh, '#2c5a2c', .5); g.lineWidth = 3.4; g.beginPath(); g.moveTo(48, 54); g.quadraticCurveTo(49, 40, 47, 32); g.stroke(); for (const k of [-1, 1]) P(misch(F.bh, k > 0 ? '#2c5a2c' : '#8fc46a', .5), [47, 36], [47 + k * 6, 18, 47 + k * 25, 17], [47 + k * 22, 36, 47, 36]); }
  if (a === 'wurzel') { g.strokeStyle = '#7d5630'; const ast = (x, y, w, l, b) => { const X = x + Math.sin(w) * l, Y = y + Math.cos(w) * l; g.lineWidth = b; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(w) * l * .2, y + l * .6, X, Y); g.stroke(); if (b > 2) { ast(X, Y, w - .5, l * .72, b * .62); ast(X, Y, w + .42, l * .72, b * .62); } }; ast(48, 40, 0, 20, 6.5); ast(48, 42, -.9, 21, 5); ast(48, 42, .9, 21, 5); g.drawImage(pflanzenBild({ art: 'b', lv: 2, id: 1, ruht: 0 }, F, s.land.nr, 150, 'seite', 1), 22, -4, 52, 52); }
  return c;
}
export function artBild(s, a, gr = 128) {
  const c = leinwand(gr, gr), g = c.getContext('2d');
  if (a === 'n') [[1, -.04, .06, .62, .8], [0, .1, .36, .9, .95]].forEach(([nr, x, y, b, al]) => { g.globalAlpha = al; g.drawImage(nebelBild(nr), gr * x, gr * y, gr * b, gr * b * .5); g.globalAlpha = 1; });
  else g.drawImage(pflanzenBild({ art: a, lv: 2, id: 1, ruht: 0, paar: 1 }, B.farben(s), s.land.nr, gr, 'seite', 1), 0, 0, gr, gr);
  return c;
}
