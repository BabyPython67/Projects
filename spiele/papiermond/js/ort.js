// Der Ort: Himmel, Höhenzüge, Boden aus Papierlagen, Büschel, Wolken und Vordergrund.
import { leinwand, misch, rauschen, faserMuster } from './malen.js';
import { laubBlatt } from './pflanzen.js';
import { gesichtVon } from './gesicht.js';

const TAU = Math.PI * 2, { sin, cos, min, max, hypot } = Math;

// Was jeden Ort ausmacht. gelaende: Form der Höhenzüge, busch: was am Boden steht
export const GESICHT = [
  { grat: 'huegel', busch: 'gras', wolken: 3 }, { grat: 'kuppen', busch: 'schilf', wolken: 4 }, { grat: 'wald', busch: 'farn', wolken: 2 },
  { grat: 'tafel', busch: 'duerr', wolken: 1 }, { grat: 'inseln', busch: 'seegras', wolken: 4 }, { grat: 'zacken', busch: 'stein', wolken: 3 }, { grat: 'boegen', busch: 'stern', wolken: 5 }, { grat: 'saeulen', busch: 'koralle', wolken: 3 }];
export const gesicht = nr => { const g = gesichtVon(nr); return { ...GESICHT[g.grat], busch: GESICHT[g.busch].busch }; };
// Ein Korallenfächer: runde Äste, die sich teilen
function koralle(g, x, y, w, l, dick, tief, r) { const a = x + cos(w) * l, b = y + sin(w) * l; g.lineWidth = dick; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(w + .3) * l * .5, y + sin(w + .3) * l * .5, a, b); g.stroke(); if (tief) for (const s of [-1, 1]) koralle(g, a, b, w + s * (.32 + r() * .3), l * (.62 + r() * .16), dick * .74, tief - 1, r); else { g.beginPath(); g.arc(a, b, dick * .85, 0, TAU); g.fill(); } }

// ---------- glattes Rauschen ----------
function gitter(seed) {
  const r = rauschen(seed), t = new Float32Array(4096); for (let i = 0; i < 4096; i++) t[i] = r();
  const w = (x, y) => t[((x & 63) + (y & 63) * 64)];
  const eins = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10); return (w(i, j) * (1 - u) + w(i + 1, j) * u) * (1 - v) + (w(i, j + 1) * (1 - u) + w(i + 1, j + 1) * u) * v; };
  return (x, y) => eins(x, y) * .74 + eins(x * 2.03 + 9, y * 2.03 + 4) * .26;
}
// Höhenfeld: Kanal 1 stapelt das Umland, Kanal 2 gliedert das Land selbst. Reicht von -3,4 bis 3,4.
export const LAGEN = 8;
export function hoehenfeld(nr, n = 256) {
  const f = new Float32Array(n * n * 2), a = gitter(nr * 101), b = gitter(nr * 57 + 3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + .5) / n * 6.8 - 3.4, y = (j + .5) / n * 6.8 - 3.4, r = hypot(x, y), q = (j * n + i) * 2;
    const rand = 1.045 + (a(x * 1.3 + 20, y * 1.3 + 20) - .5) * .05;
    const raus = max(0, r - rand);
    // Der Übergang am Rand ist eine gerade Schräge, damit die Schnittkante glatt bleibt
    f[q] = r < rand ? 1 + (rand - r) * .8 : max(.02, min(1 - min(.0625, raus * .8), 1 - raus * .55 + (a(x * .85 + 5, y * .85 + 5) - .5) * 1.1 * min(1, max(0, raus - .06) * 2)));
    f[q + 1] = b(x * 1.55 + 9, y * 1.55 + 9);
  }
  return f;
}

// ---------- Himmel ----------
export function himmel(b, h, F) {
  const c = leinwand(b, h), g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, misch(F.h[0], '#02040a', .25)); v.addColorStop(.34, F.h[0]); v.addColorStop(.62, misch(F.h[0], F.h[1], .75)); v.addColorStop(1, misch(F.h[1], F.l, .1)); g.fillStyle = v; g.fillRect(0, 0, b, h); return c;
}
export function sterne(nr, n = 210) { const r = rauschen(nr * 13 + 1), l = []; for (let i = 0; i < n; i++) l.push(r(), r() ** 1.4 * .72, r() ** 3, r()); return new Float32Array(l); }

// ---------- Höhenzüge in der Ferne, jeder ein eigener Bogen Papier ----------
function gratLinie(art, t, l, p) {
  const [a, b, c] = p; let y = .5 * sin(t * 4.2 + a) + .3 * sin(t * 9.7 + b) + .1 * sin(t * 23 + c);
  if (art === 'kuppen') y = Math.abs(sin(t * 5.2 + a)) ** .7 * 1.2 - .4 + .12 * sin(t * 17 + b);
  if (art === 'tafel') { const s = sin(t * 3.6 + a) + .4 * sin(t * 8.3 + b); y = Math.max(-.55, Math.min(.62, s * 2.4)) + .05 * sin(t * 40 + c); }
  if (art === 'zacken') { const z = x => 1 - 2 * Math.abs((x % 1 + 1) % 1 - .5) * 1; y = z(t * 1.9 + a) * 1.3 - .7 + z(t * 5.3 + b) * .42; }
  if (art === 'inseln') y = max(-.9, sin(t * 5.1 + a) * 1.3 + .25 * sin(t * 13 + b) - .5);
  if (art === 'boegen') y = (1 - ((t * 1.7 + a) % 1 * 2 - 1) ** 2) * 1.25 - .6;
  if (art === 'saeulen') { const x = t * 5.6 + a, i = Math.floor(x), q = (x - i) * 2 - 1, h = (sin(i * 12.9 + b) * .5 + .5); y = -.75 + (h > .28 ? max(0, 1 - Math.abs(q / (.55 + h * .3)) ** 3.4) * (.55 + h * 1.25) : .06) + .05 * sin(t * 31 + c); }
  return y;
}
export function ferne(b, h, F, nr) { // durchsichtig über den Bergen; Bildhöhe entspricht dem Bereich von .3 H bis .75 H
  const c = leinwand(b, h), g = c.getContext('2d'), r = rauschen(nr * 31 + 5), G = gesicht(nr), L = 4;
  for (let l = 0; l < L; l++) {
    const q = l / (L - 1), y0 = h * (.26 + q * .28), hub = h * (.2 - q * .06), p = [r() * 9, r() * 9, r() * 9], f = misch(misch(F.h[1], F.l, .14 - q * .1), misch(F.b, F.h[0], .3), .12 + q * .72);
    const pfad = new Path2D(); pfad.moveTo(-9, h + 9); const n = 170, linie = [];
    for (let i = 0; i <= n; i++) { const x = i / n, t = x * max(.62, b / h * .42) + l * 3.7; linie.push([x * b, y0 - hub * gratLinie(G.grat, t, l, p)]); }
    for (const q2 of linie) pfad.lineTo(...q2); pfad.lineTo(b + 9, h + 9); pfad.closePath();
    g.save(); g.shadowColor = 'rgba(2,4,12,.5)'; g.shadowBlur = h * .035; g.shadowOffsetY = -h * .004; g.fillStyle = f; g.fill(pfad); g.restore();
    // Bäume auf dem Grat
    if (l > 0) { g.fillStyle = misch(f, '#02060c', .2); const baum = G.grat === 'wald' ? .75 : G.grat === 'huegel' ? .3 : G.grat === 'kuppen' ? .16 : 0; for (let i = 2; i < n; i++) if (r() < baum) { const [x, y] = linie[i], k = h * (.022 + r() * .03) * (.55 + q); if (G.grat === 'kuppen') { g.beginPath(); g.ellipse(x, y - k * .5, k * .5, k * .62, 0, 0, TAU); g.fill(); g.fillRect(x - k * .05, y - k * .3, k * .1, k * .5); } else for (let e = 0; e < 3; e++) { g.beginPath(); g.moveTo(x - k * (.42 - e * .1), y + k * (.1 - e * .34)); g.lineTo(x, y - k * (.5 + e * .32)); g.lineTo(x + k * (.42 - e * .1), y + k * (.1 - e * .34)); g.fill(); } } }
    g.save(); g.clip(pfad); const v = g.createLinearGradient(0, y0 - hub, 0, y0 + h * .3); v.addColorStop(0, misch(f, F.l, .16) + '88'); v.addColorStop(.35, f + '00'); v.addColorStop(1, misch(F.h[1], F.l, .18) + (q < 1 ? '99' : '00')); g.fillStyle = v; g.fillRect(0, 0, b, h); g.globalAlpha = .7; g.fillStyle = faserMuster(g); g.fillRect(0, 0, b, h); g.restore();
    g.strokeStyle = misch(f, '#ffffff', .22); g.globalAlpha = .55; g.lineWidth = max(1, h * .0022); g.beginPath(); linie.forEach((q2, i) => g[i ? 'lineTo' : 'moveTo'](...q2)); g.stroke(); g.globalAlpha = 1;
  }
  // Unten versinkt alles im selben Dunst, in dem auch der Boden beginnt
  const d = dunst(F), v = g.createLinearGradient(0, h * .62, 0, h * .9); v.addColorStop(0, d + '00'); v.addColorStop(1, d); g.globalCompositeOperation = 'source-atop'; g.fillStyle = v; g.fillRect(0, h * .6, b, h * .4);
  const w = g.createLinearGradient(0, h * .86, 0, h); w.addColorStop(0, '#000000'); w.addColorStop(1, '#00000000'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = w; g.fillRect(0, 0, b, h); g.globalCompositeOperation = 'source-over';
  return c;
}
export const dunst = F => misch(misch(F.h[1], F.l, .16), F.b, .3);

// ---------- Wolken aus Papier: flache Unterkante, ein einziger Umriss je Lage ----------
export function wolkenBild(F, seed, b = 560) {
  const h = Math.round(b * .42), c = leinwand(b, h), g = c.getContext('2d'), r = rauschen(seed * 71 + 9), grund = misch(F.h[1], F.l, .13);
  for (let l = 0; l < 3; l++) {
    const y = h * (.5 + l * .17), mitte = b * (.5 + (r() - .5) * .22), halb = b * (.4 - l * .05) * (.85 + r() * .2), pfad = new Path2D(), n = 5 + (r() * 2 | 0), hoch = h * (.36 - l * .07);
    for (let i = 0; i < n; i++) { const t = (i + .5) / n * 2 - 1, k = hoch * (1 - t * t * .8) * (.72 + r() * .4), x = mitte + t * halb * .86; pfad.moveTo(x + k * 1.25, y); pfad.ellipse(x, y, k * 1.25, k, 0, 0, TAU); }
    pfad.roundRect(mitte - halb, y - h * .05, halb * 2, h * .1, h * .05);
    const blatt = leinwand(b, h), q = blatt.getContext('2d'), f = misch(grund, F.h[0], .5 - l * .2);
    q.save(); q.beginPath(); q.rect(0, 0, b, y + h * .035); q.clip(); q.fillStyle = f; q.fill(pfad); q.restore();
    q.globalCompositeOperation = 'source-atop'; const v = q.createLinearGradient(0, y - hoch, 0, y + h * .04); v.addColorStop(0, misch(f, '#ffffff', .13)); v.addColorStop(1, misch(f, F.h[0], .42)); q.fillStyle = v; q.fillRect(0, 0, b, h); q.globalAlpha = .55; q.fillStyle = faserMuster(q); q.fillRect(0, 0, b, h);
    g.save(); g.shadowColor = 'rgba(2,4,14,.55)'; g.shadowBlur = b * .022; g.shadowOffsetY = b * .008; g.drawImage(blatt, 0, 0); g.restore();
  }
  return c;
}

// ---------- Nebel: Bänder aus dünnem Transparentpapier, waagrecht übereinander geschoben ----------
export function nebelBild(nr, b = 420) {
  const h = Math.round(b * .5), c = leinwand(b, h), g = c.getContext('2d'), r = rauschen(nr * 53 + 11), z = h * .19, pfad = new Path2D(), n = 4, sp = nr % 2 ? 1 : -1;
  const reihe = [[.36, .13], [.74, -.1], [.8, .09], [.42, -.12]].map(([l, x], i) => { const halb = b * .47 * l * (.88 + r() * .12), m = b * (.5 + x * sp); return { l: max(b * .03, m - halb), r: min(b * .97, m + halb), y: h * .5 + (i - 2) * z * .96 }; });
  for (const q of reihe) pfad.roundRect(q.l, q.y, q.r - q.l, z, z / 2);
  // Kehlen: Wo ein kurzes Band auf ein langes trifft, läuft die Kante weich aus
  for (let i = 0; i < n - 1; i++) for (const [k, o, y, w] of [[reihe[i], reihe[i + 1], reihe[i + 1].y + 1, -1], [reihe[i + 1], reihe[i], reihe[i].y + z - 1, 1]]) for (const [s, a, e] of [[1, k.r, o.r], [-1, k.l, o.l]]) {
    const frei = (e - a) * s - z * .5; if (frei < 2) continue; const f = min(frei, z * 1.5), ym = y + w * z * .5; pfad.moveTo(a - s * z * .6, y); // alle im selben Drehsinn, sonst löschen sich Überlappungen aus
    if (s * w < 0) { pfad.lineTo(a - s * z * .6, ym); pfad.lineTo(a, ym); pfad.quadraticCurveTo(a, y, a + s * f, y); } else { pfad.lineTo(a + s * f, y); pfad.quadraticCurveTo(a, y, a, ym); pfad.lineTo(a - s * z * .6, ym); } pfad.closePath();
  }
  g.save(); g.shadowColor = 'rgba(6,12,24,.6)'; g.shadowBlur = b * .02; g.shadowOffsetY = b * .012; g.fillStyle = '#c3cede'; g.fill(pfad); g.restore();
  g.save(); g.clip(pfad); const v = g.createLinearGradient(0, h * .1, 0, h * .9); v.addColorStop(0, '#f1f5fb'); v.addColorStop(.55, '#b9c6d9'); v.addColorStop(1, '#8395b0'); g.fillStyle = v; g.fillRect(0, 0, b, h); g.globalAlpha = .8; g.fillStyle = faserMuster(g); g.fillRect(0, 0, b, h);
  g.globalAlpha = 1; for (let i = 1; i < n; i++) { const y = reihe[i].y, q = g.createLinearGradient(0, y - z * .1, 0, y + z * .5); q.addColorStop(0, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, y, b, z * .5); } g.restore();
  return c;
}

// ---------- Büschel: acht Bilder nebeneinander ----------
export function buschBild(F, nr, z = 128) {
  const c = leinwand(z * 8, z), g = c.getContext('2d'), art = gesicht(nr).busch, r = rauschen(nr * 7 + 2);
  const halm = (x, w, l, b, f, bogen = .5) => { const ex = x + sin(w) * l, ey = 1 - cos(w) * l, mx = x + sin(w * (1 - bogen)) * l * .55, my = 1 - cos(w * (1 - bogen)) * l * .6; g.fillStyle = f; g.beginPath(); g.moveTo(x - b, 1.02); g.quadraticCurveTo(mx - b, my, ex, ey); g.quadraticCurveTo(mx + b, my, x + b, 1.02); g.fill(); };
  for (let i = 0; i < 8; i++) {
    g.save(); g.beginPath(); g.rect(i * z, 0, z, z); g.clip(); g.translate(i * z, 0); g.scale(z, z); g.translate(.5, 0); g.shadowColor = 'rgba(2,6,14,.45)'; g.shadowBlur = z * .02; const f = () => misch(misch(F.b, F.bh, .45 + r() * .5), '#ffffff', r() * .07);
    if (art === 'stein' && i < 5) { for (let k = 0; k < 2 + i % 2; k++) { const x = (r() - .5) * .5, b = .13 + r() * .13, h = .14 + r() * .2, f1 = misch(F.bh, F.h[1], r() * .5); g.fillStyle = f1; g.beginPath(); g.moveTo(x - b, 1); g.lineTo(x - b * .7, 1 - h * .8); g.lineTo(x - b * .1, 1 - h); g.lineTo(x + b * .7, 1 - h * .6); g.lineTo(x + b, 1); g.fill(); g.fillStyle = misch(f1, '#ffffff', .18); g.beginPath(); g.moveTo(x - b, 1); g.lineTo(x - b * .7, 1 - h * .8); g.lineTo(x - b * .1, 1 - h); g.lineTo(x - b * .2, 1); g.fill(); } }
    else if (art === 'farn') { for (let k = 0; k < 4; k++) { const w = (k - 1.5) * .5 + (r() - .5) * .2; laubBlatt(g, 'feder', 0, 1, .5 + r() * .22, -Math.PI / 2 + w, f(), z); } }
    else if (art === 'schilf') { for (let k = 0; k < 6; k++) { const x = (r() - .5) * .3, w = (r() - .5) * .7, l = .5 + r() * .35; halm(x, w, l, .02, f(), .2); if (k < 2 && i % 2) { g.save(); g.translate(x + sin(w) * l * .95, 1 - cos(w) * l * .95); g.rotate(w); g.fillStyle = misch(F.f[0], F.b, .55); g.beginPath(); g.ellipse(0, 0, .03, .1, 0, 0, TAU); g.fill(); g.restore(); } } }
    else if (art === 'duerr') { g.strokeStyle = f(); g.lineCap = 'round'; const ast = (x, y, w, l, d) => { const a = x + sin(w) * l, b = y - cos(w) * l; g.lineWidth = .012 + d * .008; g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); if (d) for (const s of [-1, 1]) ast(a, b, w + s * (.35 + r() * .35), l * (.6 + r() * .2), d - 1); }; if (i % 2) ast(0, 1, (r() - .5) * .3, .24, 3); else for (let k = 0; k < 7; k++) halm((r() - .5) * .3, (r() - .5) * 1.4, .25 + r() * .25, .014, f(), .8); }
    else if (art === 'koralle') { g.lineCap = 'round'; for (let k = 0; k < (i % 2 ? 1 : 3); k++) { g.strokeStyle = g.fillStyle = i % 4 === 1 ? misch(f(), F.f[0], .3) : f(); koralle(g, (k - (i % 2 ? 0 : 1)) * .2, 1, -Math.PI / 2 + (r() - .5) * .5, i % 2 ? .27 : .18, i % 2 ? .055 : .042, 2, r); } }
    else if (art === 'seegras') { for (let k = 0; k < 6; k++) { const x = (r() - .5) * .4, l = .4 + r() * .4, s = r() > .5 ? 1 : -1; g.strokeStyle = f(); g.lineWidth = .035; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 1.02); g.bezierCurveTo(x + s * .12, 1 - l * .35, x - s * .14, 1 - l * .7, x + s * .06, 1 - l); g.stroke(); } }
    else if (art === 'stern') { for (let k = 0; k < 5; k++) { const x = (r() - .5) * .3, w = (r() - .5) * 1.1, l = .3 + r() * .4; halm(x, w, l, .01, f(), .5); g.save(); g.translate(x + sin(w) * l, 1 - cos(w) * l); g.fillStyle = misch(F.f[1], F.bh, .5); for (let e = 0; e < 5; e++) { g.rotate(TAU / 5); g.beginPath(); g.ellipse(0, -.03, .012, .03, 0, 0, TAU); g.fill(); } g.restore(); } }
    else for (let k = 0; k < 8; k++) halm((r() - .5) * .34, (r() - .5) * 1.25, .3 + r() * .42 * (1 - Math.abs(k - 4) * .08), .022, f(), .55);
    g.restore();
  }
  return c;
}
// Verteilung der Büschel: x, y, Größe, Bild | spiegeln, –, Höhe, Zufall. Hinten zuerst.
export function buschOrte(nr, frei, hoehe) {
  const r = rauschen(nr * 17 + 4), l = [], n = gitter(nr * 23 + 1);
  for (let i = 0; i < 620; i++) { // im Land: klein, in Nestern
    const a = r() * TAU, d = Math.sqrt(r()) * 1.0, x = cos(a) * d, y = sin(a) * d; if (n(x * 2.6 + 4, y * 2.6 + 4) < .5 + r() * .07 || !frei(x, y)) continue;
    l.push([x, y, .055 + r() * .05, r() * 8 | 0, r(), 0, 0, r()]);
  }
  for (let i = 0; i < 520; i++) { // am Rand und im Umland: größer
    const a = r() * TAU, d = i < 170 ? 1.0 + r() * .06 : 1.1 + r() * 1.7, x = cos(a) * d, y = sin(a) * d; if (d > 1.1 && n(x * 1.4 + 1, y * 1.4 + 1) < .47) continue;
    l.push([x, y, (i < 170 ? .08 : .13) + r() * .09, r() * 8 | 0, r(), 0, hoehe(x, y), r()]);
  }
  for (let i = 0; i < 46; i++) { // die Stufen vorn, die hochkant das untere Viertel füllen: dichte Gruppen, nach vorn größer
    const mx = (r() - .5) * 2.5, my = 1.16 + r() ** .8 * 1.5, n = 4 + r() * 6 | 0; if (hypot(mx, my) < 1.14) continue;
    for (let k = 0; k < n; k++) { const x = mx + (r() - .5) * .3, y = my + (r() - .5) * .07; if (hypot(x, y) > 1.09) l.push([x, y, .1 + (y - 1) * .05 + r() * .1, r() * 8 | 0, r(), 0, hoehe(x, y), r()]); }
  }
  l.sort((p, q) => p[1] - q[1]); return new Float32Array(l.flat());
}

// ---------- Vordergrund: dunkle Schattenrisse, die den Blick einrahmen ----------
export function vordergrund(b, h, F, nr) {
  const c = leinwand(b, h), g = c.getContext('2d'), r = rauschen(nr * 41 + 8), art = gesicht(nr).busch, dunkel = misch(F.b, '#02040a', .72), k = min(b * .5, h);
  for (let l = 0; l < 2; l++) {
    const f = misch(dunkel, F.bh, .13 * (1 - l)); g.save(); g.shadowColor = 'rgba(0,2,8,.7)'; g.shadowBlur = k * .05;
    g.fillStyle = f; g.beginPath(); g.moveTo(-9, h + 9); for (let i = 0; i <= 60; i++) { const x = i / 60, rand = (Math.abs(x - .5) * 2) ** 2.2; g.lineTo(x * b, h - h * (.05 + l * -.02 + rand * .2 + sin(x * 11 + nr + l * 2) * .018)); } g.lineTo(b + 9, h + 9); g.fill(); g.restore();
    const n = Math.round(b / k * 13); for (let i = 0; i < n; i++) {
      const seite = r() > .5 ? 1 : 0, x = seite ? b - (r() ** 1.7) * b * .36 : (r() ** 1.7) * b * .36, rand = (Math.abs(x / b - .5) * 2) ** 2.2, y = h * (1.02 - rand * .16), s = k * (.24 + rand * .42 + r() * .16) * (1 - l * .25), w = -Math.PI / 2 + (r() - .5) * .9 + (seite ? -.16 : .16);
      g.save(); g.translate(x, y); g.scale(s, s); const f2 = misch(f, F.bh, r() * .16);
      if (art === 'farn' || (art === 'gras' && i % 4 === 0)) laubBlatt(g, 'feder', 0, 0, 1, w, f2, s); else if (art === 'stern' || art === 'schilf') laubBlatt(g, 'schwert', 0, 0, .95, w, f2, s); else if (art === 'duerr' || art === 'stein') laubBlatt(g, 'gezackt', 0, 0, .7, w, f2, s); else if (art === 'gras' && i % 4 === 1) laubBlatt(g, 'lanze', 0, 0, .8, w, f2, s);
      else if (art === 'koralle') { g.lineCap = 'round'; g.strokeStyle = g.fillStyle = f2; koralle(g, 0, .05, w, .36, .07, 3, r); }
      else for (let e = 0; e < 4; e++) { const q = w + (e - 1.5) * .22, L = .6 + r() * .4; g.fillStyle = misch(f2, '#000', e * .06); g.beginPath(); g.moveTo(-.035 + e * .02, .05); g.quadraticCurveTo(cos(q) * L * .4, sin(q) * L * .7, cos(q) * L + (e - 1.5) * .08, sin(q) * L); g.quadraticCurveTo(cos(q) * L * .4 + .06, sin(q) * L * .66, .045 + e * .02, .05); g.fill(); }
      g.restore();
    }
  }
  // Unten läuft alles in dieselbe Dunkelheit, damit kein Halm auf einer Kante steht
  const v = g.createLinearGradient(0, h * .5, 0, h * .86), ganz = misch(dunkel, '#000000', .35); v.addColorStop(0, ganz + '00'); v.addColorStop(.5, ganz + '8c'); v.addColorStop(1, ganz); g.globalCompositeOperation = 'source-atop'; g.fillStyle = v; g.fillRect(0, 0, b, h); g.globalCompositeOperation = 'source-over';
  return c;
}

// ---------- Was flach auf dem Land liegt: Moos, Steinchen und die Spur jeder eigenen Nacht ----------
import { farben, lichtBild, wasserBild } from './bild.js';
import { mondRaster } from './geo.js';
let flor = null;
function spuren(s, px) { // jede Nacht hinterlässt ihr Lichtmuster als hellere Wiese
  if (s.tag?.offen) return null; const F = farben(s), l = s.album.filter(m => m.land === s.land.nr); if (!l.length) return null;
  const k = `${s.land.nr}|${px}`; if (!flor || flor.k !== k || flor.bis > l[l.length - 1].nacht) flor = { k, bis: 0, c: leinwand(px, px) };
  const g = flor.c.getContext('2d'), m = px / 2 / 1.06, licht = misch(F.bh, F.l, .34);
  for (const o of l) {
    if (o.nacht <= flor.bis) continue; flor.bis = o.nacht; const r = rauschen(o.nacht * 131), R = mondRaster(o, 96), t = lichtBild(o, R, px * 1.04 / 1.06, licht), d = (px - t.width) / 2;
    g.save(); g.globalAlpha = .15; g.shadowColor = '#000'; g.shadowBlur = px * .008; g.shadowOffsetY = -px * .002; g.drawImage(t, d, d); g.restore(); g.lineCap = 'round';
    for (let i = 0; i < 620; i++) {
      const a = r() * TAU, e = Math.sqrt(r()) * .98, x = cos(a) * e, y = sin(a) * e; if (R.wem[Math.floor((y + 1) * 48) * 96 + Math.floor((x + 1) * 48)] < 0) continue;
      const X = px / 2 + x * m, Y = px / 2 + y * m, q = r(), n = q > .9 ? 5 : 3, z = m * (.006 + r() * .007); g.globalAlpha = q > .9 ? .85 : .5; g.fillStyle = q > .9 ? misch(F.f[1], F.bh, .25) : q > .5 ? licht : misch(F.bh, '#ffffff', .1);
      for (let b = 0; b < n; b++) { const w = q * 9 + b * TAU / n; g.beginPath(); g.ellipse(X + cos(w) * z, Y + sin(w) * z, z, z * .5, w, 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  return flor.c;
}
// Was man vom Tisch aus rings um das Land sieht: Baumkronen und Blattwerk von oben, aus Papierlagen. Reicht von -3,35 bis 3,35.
export function umland(px, F, nr, feld, n = 256) {
  const c = leinwand(px, px), g = c.getContext('2d'), r = rauschen(nr * 419 + 3), G = gesicht(nr), m = px / 6.7, art = G.grat === 'wald' || G.grat === 'huegel' ? 'tanne' : G.grat === 'kuppen' || G.grat === 'inseln' ? 'kuppel' : 'blatt'; g.translate(px / 2, px / 2);
  const lage = (x, y) => Math.floor(feld[(Math.min(n - 1, max(0, Math.floor((y + 3.4) / 6.8 * n))) * n + Math.min(n - 1, max(0, Math.floor((x + 3.4) / 6.8 * n)))) * 2] * LAGEN), eben = (x, y, q) => { const l = lage(x, y); return [[q, 0], [-q, 0], [0, q], [0, -q]].every(([a, b]) => lage(x + a, y + b) === l) ? l : -1; };
  const orte = []; for (let i = 0; i < 2600 && orte.length < 420; i++) { // in Gruppen, nie auf einer Kante
    const nah = orte.length && r() < .86 ? orte[Math.floor(r() * orte.length)] : null, w = r() * TAU, x = nah ? nah.x + cos(w) * nah.q * (1.5 + r() * .9) : (r() - .5) * 6.4, y = nah ? nah.y + sin(w) * nah.q * (1.5 + r() * .9) : (r() - .5) * 6.4, q = .06 + r() ** 1.6 * .13, d = hypot(x, y);
    if (d < 1.1 + q || Math.max(Math.abs(x), Math.abs(y)) > 3.2 || orte.some(o => hypot(o.x - x, o.y - y) < (o.q + q) * .8)) continue; const l = eben(x, y, q * .8); if (l >= 0) orte.push({ x, y, q, l, w });
  }
  orte.sort((a, b) => a.l - b.l || a.y - b.y); g.lineJoin = 'round';
  for (const o of orte) {
    const hell = o.l / LAGEN, grund = misch(misch(F.b, F.h[0], .5), F.bh, .34 + hell * .5), R = o.q * m, X = o.x * m, Y = o.y * m, stufen = art === 'blatt' ? 2 : 3, z = art === 'tanne' ? 8 + Math.floor(r() * 4) : art === 'kuppel' ? 6 + Math.floor(r() * 3) : 7;
    for (let e = 0; e < stufen; e++) {
      const k = R * (1 - e * (art === 'blatt' ? .42 : .31)), f = new Path2D(), dw = o.w + e * .4, X1 = X - e * R * .035, Y1 = Y - e * R * .06;
      for (let i = 0; i < z; i++) { const a = dw + i * TAU / z, b = a + TAU / z, h = (a + b) / 2, p = (w, q) => [X1 + cos(w) * k * q, Y1 + sin(w) * k * q];
        if (art === 'tanne') { if (!i) f.moveTo(...p(a, 1)); f.quadraticCurveTo(...p(a + .08, .74), ...p(h, .64)); f.quadraticCurveTo(...p(b - .08, .74), ...p(b, 1)); }
        else if (art === 'kuppel') { if (!i) f.moveTo(...p(a, .84)); f.bezierCurveTo(...p(a + .12, 1.14), ...p(b - .12, 1.14), ...p(b, .84)); }
        else { f.moveTo(X1, Y1); f.quadraticCurveTo(...p(a - .3, .6), ...p(a, 1)); f.quadraticCurveTo(...p(a + .3, .6), X1, Y1); } }
      f.closePath(); g.save(); g.shadowColor = 'rgba(0,4,8,.6)'; g.shadowBlur = R * (e ? .2 : .34); g.shadowOffsetX = R * (e ? .07 : .16); g.shadowOffsetY = R * (e ? .11 : .26); g.fillStyle = misch(grund, e === stufen - 1 && art !== 'tanne' && r() < .16 ? F.f[0] : F.bh, e * .22); g.fill(f); g.restore(); g.strokeStyle = misch(grund, F.l, .3); g.globalAlpha = .32; g.lineWidth = max(.7, R * .035); g.stroke(f); g.globalAlpha = 1;
    }
  }
  return c;
}
export function dekor(s, px) {
  const c = leinwand(px, px), g = c.getContext('2d'), F = farben(s), m = px / 2 / 1.06, r = rauschen(s.land.nr * 77); g.save(); g.beginPath(); g.arc(px / 2, px / 2, m * 1.03, 0, TAU); g.clip();
  const f = spuren(s, px); if (f) g.drawImage(f, 0, 0); g.translate(px / 2, px / 2);
  for (let i = 0; i < 420; i++) { // kleine geschnittene Blättchen
    const a = r() * TAU, d = Math.sqrt(r()) * 1.01, x = cos(a) * d * m, y = sin(a) * d * m, l = m * (.007 + r() * .012), w = r() * TAU, q = r(); g.globalAlpha = .18 + r() * .3; g.fillStyle = q > .82 ? misch(F.bh, '#ffffff', .3) : q > .4 ? F.bh : misch(F.b, '#000000', .35);
    g.save(); g.translate(x, y); g.rotate(w); g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .55, l, 0); g.quadraticCurveTo(0, l * .55, -l, 0); g.fill(); g.restore();
  }
  g.restore(); return c;
}
export const see = (s, px) => s.land.wasser && !s.tag?.offen ? wasserBild(s, px, '#ffffff') : null;
