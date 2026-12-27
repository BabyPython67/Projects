// Besondere Nächte: was dann am Himmel, über dem Land, auf dem Tisch und auf den Karten zu sehen ist.
// Was sie bewirken, steht in regeln.js.
import * as Z from './buehne.js';
import * as O from './ueber.js';
import * as Y from './szene.js';
import { farben, papierBild } from './bild.js';
import { leinwand, misch, rauschen, rgb1, weich, faserMuster } from './malen.js';
import { pflanzenBild, laubBlatt } from './pflanzen.js';
import * as K from './klang.js';
import { klemme } from './kern.js';

const TAU = Math.PI * 2, { sin, cos, PI, floor, min, max } = Math;
const vorrat = {}; const einmal = (k, f) => vorrat[k] ||= f();
const wuerfel = (n, s = 0) => { const x = sin(n * 127.1 + s * 311.7) * 43758.5453; return x - floor(x); };

// ---------- Bausteine ----------
const schweif = () => einmal('schweif', () => { // Sternschnuppe: Kopf rechts, der Schweif läuft nach links aus
  const c = leinwand(512, 64), g = c.getContext('2d'); for (const [h, a, f] of [[15, .22, '255,205,110'], [7, .5, '255,226,160'], [2.6, 1, '255,250,232']]) { const v = g.createLinearGradient(0, 0, 480, 0); v.addColorStop(0, `rgba(${f},0)`); v.addColorStop(1, `rgba(${f},${a})`); g.fillStyle = v; g.beginPath(); g.moveTo(0, 32); g.quadraticCurveTo(380, 32 - h * .5, 478, 32 - h); g.arc(478, 32, h, -PI / 2, PI / 2); g.quadraticCurveTo(380, 32 + h * .5, 0, 32); g.fill(); }
  const k = g.createRadialGradient(478, 32, 0, 478, 32, 32); k.addColorStop(0, 'rgba(255,252,238,1)'); k.addColorStop(.3, 'rgba(255,228,150,.5)'); k.addColorStop(1, 'rgba(255,205,110,0)'); g.fillStyle = k; g.fillRect(440, 0, 72, 64); return c;
});
// Kopf bei x, y; w: Flugrichtung
function schnuppe(x, y, w, l, a) { const h = l / 8; Z.bild(schweif(), x - l * .934, y - h / 2, l, h, { a, plus: .7, dreh: w, mx: .934, my: .5 }); }
const ring = () => einmal('ring', () => { const c = leinwand(512, 512), g = c.getContext('2d'), v = g.createRadialGradient(256, 256, 0, 256, 256, 256); for (const [t, a] of [[0, 0], [.7, 0], [.8, .1], [.86, .5], [.89, .34], [.94, .1], [1, 0]]) v.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = v; g.fillRect(0, 0, 512, 512); return c; });
const regenBild = () => einmal('regen', () => { // Fäden aus Seidenpapier, kachelt nach oben und unten
  const c = leinwand(512, 512), g = c.getContext('2d'), r = rauschen(4); g.lineCap = 'round'; for (let i = 0; i < 74; i++) { const x = r() * 512, y = r() * 512, l = 34 + r() * 64, a = .3 + r() * .55; for (const o of [0, -512, 512]) { const v = g.createLinearGradient(0, y + o, 0, y + o + l); v.addColorStop(0, 'rgba(206,226,255,0)'); v.addColorStop(1, `rgba(222,238,255,${a})`); g.strokeStyle = v; g.lineWidth = 1.5 + r() * 1.5; g.beginPath(); g.moveTo(x + l * .1, y + o); g.lineTo(x, y + o + l); g.stroke(); } } return c;
});
const vorhang = nr => einmal('vorhang' + nr, () => { // Nordlicht: ein gefaltetes Tuch aus Licht, unten hell, nach oben verloren
  const b = 768, h = 384, c = leinwand(b, h), g = c.getContext('2d'), r = rauschen(nr * 17 + 3), [u, m, o] = [['#7dffc8', '#35d6a4', '#6f6bff'], ['#a4ffd9', '#3fc7d6', '#b45cff'], ['#86f7ff', '#5a8bff', '#d65cd0']][nr % 3], p = r() * 9;
  for (let x = 0; x < b; x += 3) {
    const t = x / b, y = h * (.72 + sin(t * 5.2 + p) * .13 + sin(t * 11 + p * 2) * .05), hoch = h * (.42 + .2 * sin(t * 7 + p) + r() * .09), falte = .45 + .55 * sin(t * 46 + sin(t * 9 + p) * 5) ** 2, a = falte * sin(PI * t) ** .8;
    const v = g.createLinearGradient(0, y + 20, 0, y - hoch); v.addColorStop(0, u + '00'); v.addColorStop(.1, u + zwei(a * .95)); v.addColorStop(.36, m + zwei(a * .55)); v.addColorStop(1, o + '00'); g.fillStyle = v; g.fillRect(x, y - hoch, 3.6, hoch + 20);
  } return c;
});
const zwei = a => max(0, min(255, Math.round(a * 255))).toString(16).padStart(2, '0');
const schnipsel = (F, i) => einmal(`blatt${F.f[0]}${i}`, () => { // was der Wind mitnimmt: Laub und Papierschnipsel
  const c = leinwand(64, 64), g = c.getContext('2d'); g.translate(32, 32); g.scale(30, 30); if (i % 3 < 2) { g.translate(-.7, 0); laubBlatt(g, ['lanze', 'schild'][i % 2], 0, 0, 1.4, 0, i % 4 ? F.bh : misch(F.f[0], F.bh, .4), 30); }
  else { g.fillStyle = '#efe5cf'; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 3; g.beginPath(); g.moveTo(-.6, -.3); g.lineTo(.4, -.5); g.lineTo(.6, .3); g.lineTo(-.35, .45); g.fill(); } return c;
});
const kranich = (F, q, g) => pflanzenBild({ art: 'v', lv: 0, id: 0 }, F, 1, g, 'seite', q);

// ---------- Nacht: hinter den Bergen ----------
// f: { art, F, W, H }, v: die Sicht der Szene, a: wie weit sich der Blick schon gehoben hat
export function hinten(f, v, a) {
  const { art, F, W, H } = f, t = v.zeit, m = rgb1(F.l), kl = min(W, H);
  if (art === 'stern') for (let k = 0; k < 3; k++) { // alle paar Sekunden eine, hinter dem Mond vorbei
    const T = 4300, z0 = (t + k * 1570) / T, n = floor(z0), z = (z0 - n) * T / 760; if (z > 1) continue; const s = wuerfel(n, k) > .5 ? 1 : -1, x0 = W * (s > 0 ? .02 + wuerfel(n, k + 3) * .6 : .98 - wuerfel(n, k + 3) * .6), y0 = H * (.02 + wuerfel(n, k + 6) * .2), w = s > 0 ? .42 + wuerfel(n, 9) * .3 : PI - .42 - wuerfel(n, 9) * .3, weg = kl * .46;
    schnuppe(x0 + cos(w) * weg * z, y0 + sin(w) * weg * z, w, kl * (.16 + .2 * sin(z * PI)), a * sin(z * PI) ** .6);
  }
  if (art === 'voll') { const g = v.r * 13, q = v.r * 4.1 * (1 + .014 * sin(t / 1900)); Z.bild(Y.hofBild(), v.mx - g / 2, v.my - g / 2, g, g, { a: .62 * a, farbe: [m[0], m[1] * .94, m[2] * .9], plus: 1 }); Z.bild(ring(), v.mx - q / 2, v.my - q / 2, q, q, { a: a * (.5 + .4 * v.rund), farbe: m, plus: 1 }); }
  if (art === 'nord') for (let i = 0; i < 3; i++) { // die Säume hängen knapp über den Bergen, damit man sie auch im Querformat ganz sieht
    const fuss = Y.punkt({ ...v, kipp: 1 }, 0, -2.2)[1], grat = fuss - min(H * .5, max(H * .3, fuss * 1.12)) * .42, b = W * (1.2 + i * .12), h = max(grat * 1.5, min(W, H) * .5) * (1 - i * .1), x = W / 2 - b / 2 + sin(t / 5200 + i * 2.1) * W * .07, y = grat - h * (.78 + i * .1) + sin(t / 3900 + i) * H * .012; Z.bild(vorhang(i), x, y, b, h, { a: a * (.8 + .2 * sin(t / 1700 + i * 1.9)) * (1 - i * .14), wieg: sin(t / 2300 + i * 1.3) * W * .035, plus: .92, spiegel: i === 1 }); }
  if (art === 'kranich') { const T = 21000, z = (t % T) / T, links = floor(t / T) % 2 ? -1 : 1; for (let i = 0; i < 5; i++) { const reihe = Math.ceil(i / 2), seite = i % 2 ? 1 : -1, g = kl * (.082 - reihe * .006), x = W / 2 - links * (W * .72 - z * W * 1.5) - links * reihe * g * 1.15, y = H * (.13 - .05 * z) + reihe * seite * g * .52 + sin(t / 900 + i) * 3, q = .5 + .5 * sin(t / 210 + i * 1.1); Z.bild(kranich(F, q, 96), x - g / 2, y - g / 2, g, g, { a: a * .95, farbe: [.62 + m[0] * .3, .66 + m[1] * .28, .78 + m[2] * .2], spiegel: links > 0 }); } }
}

// ---------- Nacht: vor dem Land ----------
export function vorne(f, v, a) {
  const { art, F, W, H } = f, t = v.zeit;
  if (art === 'regen') {
    const g = max(420, min(W, H) * .9); for (const [mal, tempo, al] of [[.72, .62, .62], [1.2, 1.05, 1]]) { const q = g * mal, y0 = (t * tempo) % q - q; for (let x = -((t * tempo * .1) % q); x < W; x += q) for (let y = y0; y < H; y += q) Z.bild(regenBild(), x, y, q, q, { a: a * al * (1 - .2 * v.rund), plus: .5 }); }
    kringel(v, a, 14, W, H);
  }
  if (art === 'sturm') wirbel(F, t, a, W, H, 18);
  if (art === 'nord') { const h = H * .8; Z.bild(vorhang(1), -W * .3 + sin(t / 6100) * W * .1, H * .16, W * 1.6, h, { a: a * .15, plus: 1, wieg: sin(t / 2900) * W * .05 }); } // ein Abglanz fällt aufs Land
}
function kringel(v, a, n) { // Tropfen auf dem Boden: Ringe, die auseinanderlaufen
  for (let i = 0; i < n; i++) { const T = 900 + i * 37, z0 = v.zeit / T + i * .37, k = floor(z0), z = z0 - k, w = wuerfel(k, i) * TAU, d = Math.sqrt(wuerfel(k, i + 40)) * 1.02, [x, y, s] = Y.punkt(v, cos(w) * d, sin(w) * d); O.kringel(x, y, v.R * .075 * z * s, Y.flach(v), a * .5 * (1 - z)); }
}
function wirbel(F, t, a, W, H, n) {
  for (let i = 0; i < n; i++) { const T = 2300 + wuerfel(i, 1) * 2200, z0 = t / T + wuerfel(i, 2), k = floor(z0), z = z0 - k, g = (17 + wuerfel(i, 3) * 24) * (min(W, H) > 700 ? 1.35 : 1), x = -60 + z * (W + 120), y = H * (.06 + wuerfel(k, i + 9) * .86) + sin(z * 7 + i) * H * .05 - z * H * .08; Z.bild(schnipsel(F, i), x - g / 2, y - g / 2, g, g, { a: a * min(1, z * 8, (1 - z) * 8), dreh: t / 300 * (i % 2 ? 1 : -1) + i, farbe: [.86, .88, .95] }); }
}

// ---------- Tisch: So kündigt sich die Nacht an ----------
// Was davon liegen bleibt, solange man faltet: steht still, damit der Tisch nicht dauernd neu gemalt werden muss
// t: wie lange der Auftakt schon läuft. Sein Licht zieht unter dem Papier durch, sonst sähe man die Blüten nicht mehr
export function tisch({ art, F, W, H }, v, t = 0) {
  const z = klemme(t / AUFTAKT[art]), huelle = t > 0 ? sin(z * PI) ** .7 : 0; if (huelle) schwelle({ art, F, W, H }, t, z, huelle, 1);
  const kl = min(W, H), h = (x, y, g, a, f) => Z.bild(Y.hofBild(), x - g / 2, y - g / 2, g, g, { a, farbe: f, plus: 1 });
  if (art === 'voll') { h(v.gx, v.gy, v.R * 4.4, .34, rgb1(misch(F.l, '#ffffff', .3))); const q = v.R * 2.9; Z.bild(ring(), v.gx - q / 2, v.gy - q / 2, q, q, { a: .34, farbe: rgb1(F.l), plus: 1 }); }
  if (art === 'nord') for (let i = 0; i < 2; i++) Z.bild(vorhang(i), -W * .25, H * (-.1 + i * .46), W * 1.5, max(H * .62, W * .5), { a: .34, plus: .95, spiegel: i === 1 });
  if (art === 'regen') { Z.fuellen(.05, .1, .2, .22); const q = max(420, kl * .8); for (let x = 0; x < W; x += q) for (let y = 0; y < H; y += q) Z.bild(regenBild(), x, y, q, q, { a: .34, plus: .4 }); }
  if (art === 'sturm') for (let i = 0; i < 15; i++) { const g = (15 + wuerfel(i, 3) * 20) * (kl > 700 ? 1.35 : 1), x = wuerfel(i, 21) * W, y = wuerfel(i, 22) * H; Z.bild(schnipsel(F, i), x - g / 2, y - g / 2, g, g, { a: .8, dreh: i * 2.3, farbe: [.62, .66, .74] }); }
  if (art === 'stern') for (let i = 0; i < 22; i++) { const g = 5 + wuerfel(i, 31) * 11, x = wuerfel(i, 32) * W, y = wuerfel(i, 33) * H; h(x, y, g, .75, [1, .86, .5]); }
}
export function auftaktKlang(art, n) { // nur Töne und Papier, die schon ausgesucht sind
  const z = (i, k, v = .28, lang = 3) => K.zunge(K.stufe(i), { v, in: k, lang, weich: .4, x: sin(i * 1.7) * .6 });
  if (art === 'stern') for (let i = 0; i < n; i++) { z(12 - i, i * .33 + .2, .12, 1.2); z(7 + i * 2, i * .33 + .7, .34); }
  if (art === 'voll') [0, 2, 4, 7, 9].forEach((i, k) => z(i, k * .16, .26, 4)); if (art === 'nord') [2, 4, 7, 9, 11, 9].forEach((i, k) => z(i, k * .3, .2, 4));
  if (art === 'regen') for (let k = 0; k < 14; k++) z(5 + floor(wuerfel(k, 5) * 8), k * .12 + wuerfel(k, 6) * .07, .08 + wuerfel(k, 7) * .1, .8);
  if (art === 'sturm') K.geraeusch('hoch', { v: .7 }); if (art === 'kranich') for (let i = 0; i < n; i++) { K.geraeusch('leg', { v: .3, in: .9 + i * .26 }); z(4 + i * 2, 1 + i * .26, .24); }
}
export const AUFTAKT = { stern: 1700, voll: 1900, regen: 2300, sturm: 2300, nord: 2600, kranich: 2100 };
// ziele: wo Sterne und Kraniche landen, als Bildschirmpunkte. g: ihre Größe auf dem Papier
export function auftakt({ art, F, W, H, ziele, g, P, land }, t, v) {
  const e = AUFTAKT[art], z = klemme(t / e), huelle = sin(z * PI) ** .7, kl = min(W, H);
  if (art === 'stern') ziele.forEach(([x, y, p], i) => { const q = (t - i * 330) / 720; if (q <= 0) return; const n = min(1, q), w = 2.15 - i * .16, weit = (1 - n * n) * (y + kl * .5), X = x - cos(w) * weit, Yy = y - sin(w) * weit; if (q < 1) schnuppe(X, Yy, w, kl * .5, 1); const s = q < 1 ? g * 1.25 : g * (1 + .35 * Math.exp(-(q - 1) * 5) * cos((q - 1) * 14)); Z.bild(pflanzenBild(p, F, land, g * P, 'oben', 1), X - s / 2, Yy - s / 2, s, s, { dreh: (1 - n) * 5 }); if (q >= 1) { const k = klemme((q - 1) / .8), h = g * (1.4 + k * 4); Z.bild(Y.hofBild(), x - h / 2, y - h / 2, h, h, { a: (1 - k) * .9, farbe: [1, .84, .44], plus: 1 }); } });
  if (art === 'kranich') ziele.forEach(([x, y, p], i) => { const q = klemme((t - i * 260) / 1450), n = 1 - (1 - q) ** 3, s = g * (1 + (1 - n) * 1.9), X = x + (1 - n) * W * (.62 + i * .1), Yy = y - (1 - n) * H * .5 + sin(q * PI) * -20; if (!q) return; const flug = 1 - weich(.8, 1, q); if (flug > 0) Z.bild(kranich(F, .5 + .5 * sin(t / 95 + i), s * P * 1.5), X - s * .75, Yy - s * .75, s * 1.5, s * 1.5, { a: flug }); if (flug < 1) Z.bild(pflanzenBild(p, F, land, g * P, 'oben', 1), x - g / 2, y - g / 2, g, g, { a: 1 - flug }); });
  schwelle({ art, F, W, H }, t, z, huelle, .2);
  if (art === 'regen') vorne({ art, F, W, H }, { ...v, zeit: t + 5000, rund: 0 }, huelle);
  if (art === 'sturm') wirbel(F, t * 1.7 + 900, huelle, W, H, 28);
}
function schwelle({ art, F, W, H }, t, z, huelle, a) {
  const kl = min(W, H);
  if (art === 'voll') { const h = Math.hypot(W, H) * 1.7; Z.bild(Y.hofBild(), W / 2 - h / 2, H * .42 - h / 2, h, h, { a: huelle * .6 * a, farbe: rgb1(F.l), plus: 1 }); const q = kl * (.3 + z * 2.1); Z.bild(ring(), W / 2 - q / 2, H * .42 - q / 2, q, q, { a: huelle * .8 * a, farbe: rgb1(F.l), plus: 1 }); }
  if (art === 'nord') for (let i = 0; i < 3; i++) { const b = W * 1.7, h = H * .95, x = -W * 1.1 + z * W * (1.5 + i * .25), y = H * (-.12 + i * .16); Z.bild(vorhang(i), x, y, b, h, { a: huelle * .75 * a, wieg: sin(t / 500 + i) * W * .06, plus: .95 }); }
}

// ---------- Bild für die Karte ----------
export function festBild(s, art, gr = 320) { // ein runder Ausschnitt: dieselbe Papierwelt, von der Seite
  const c = leinwand(gr, gr), g = c.getContext('2d'), F = farben(s), nr = s.land.nr, q = gr / 320, r = rauschen(7); g.save(); g.scale(q, q);
  g.beginPath(); g.arc(160, 160, 150, 0, TAU); g.clip(); const h = g.createLinearGradient(0, 0, 0, 230); h.addColorStop(0, misch(F.h[0], '#02040a', .25)); h.addColorStop(1, misch(F.h[1], F.l, .1)); g.fillStyle = h; g.fillRect(0, 0, 320, 320);
  g.fillStyle = F.l; for (let i = 0; i < 40; i++) { g.globalAlpha = r() * .7; g.beginPath(); g.arc(r() * 320, r() * 190, .7 + r() * 1.3, 0, TAU); g.fill(); } g.globalAlpha = 1;
  const licht = (x, y, w, a, f = F.l) => { const v = g.createRadialGradient(x, y, 0, x, y, w); v.addColorStop(0, f + zwei(a)); v.addColorStop(1, f + '00'); g.fillStyle = v; g.fillRect(x - w, y - w, w * 2, w * 2); };
  if (art === 'nord') { g.globalCompositeOperation = 'lighter'; [[0, -70, -6, .95], [1, -30, 18, .8]].forEach(([n, x, y, a]) => { g.globalAlpha = a; g.drawImage(vorhang(n), x, y, 420, 214); }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  const mond = (x, y, w) => { licht(x, y, w * 3, .5); g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 8; g.fillStyle = '#fff6dd'; g.beginPath(); g.arc(x, y, w, 0, TAU); g.fill(); g.restore(); g.fillStyle = 'rgba(200,170,110,.32)'; for (const [a, b, z] of [[-.35, -.2, .2], [.3, .3, .26], [.32, -.42, .13], [-.2, .45, .12]]) { g.beginPath(); g.arc(x + a * w, y + b * w, z * w, 0, TAU); g.fill(); } };
  if (art === 'voll') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .6; g.drawImage(ring(), 160 - 152, 122 - 152, 304, 304); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; licht(160, 122, 200, .5); mond(160, 122, 72); }
  if (art === 'kranich') mond(206, 98, 40);
  const lage = (y, hub, f, p) => { g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 12 * q; g.shadowOffsetY = -3 * q; g.beginPath(); g.moveTo(-10, 330); for (let i = 0; i <= 32; i++) g.lineTo(i * 10.6 - 5, y - hub * (sin(i * .26 + p) * .6 + sin(i * .6 + p * 2) * .3)); g.lineTo(340, 330); g.closePath(); g.fillStyle = f; g.fill(); g.restore(); g.save(); g.clip(); g.globalAlpha = .5; g.fillStyle = faserMuster(g); g.fillRect(0, 0, 320, 330); g.restore(); };
  lage(212, 18, misch(F.h[1], F.b, .55), 1); lage(236, 11, misch(F.b, F.bh, .4), 3); lage(262, 6, misch(F.b, F.bh, .75), 5);
  const pfl = (p, x, y, w, offen = 1) => g.drawImage(pflanzenBild({ lv: 2, id: 1, ruht: 0, ...p }, F, nr, w * q, 'seite', offen), x - w / 2, y - w * .95, w, w);
  if (art === 'stern') { for (const [x, y, w, l] of [[238, 62, .62, 190], [96, 74, .7, 130]]) { g.save(); g.translate(x, y); g.rotate(PI - w); g.drawImage(schweif(), -l * .934, -l / 16, l, l / 8); g.restore(); } for (const [x, y, w] of [[104, 262, 74], [168, 284, 112], [232, 260, 70]]) { licht(x, y - w * .3, w * .9, .55, '#ffd97a'); pfl({ art: 'x' }, x, y, w); } }
  if (art === 'gross') [[52, 262, 60], [110, 280, 84], [172, 264, 62], [222, 286, 88], [276, 262, 58]].forEach(([x, y, w], i) => pfl({ art: 'b', id: i, lv: 1 + i % 3 }, x, y, w, 0)); // noch schläft das Land
  if (art === 'voll') [[96, 268, 84], [160, 286, 104], [226, 268, 84]].forEach(([x, y, w], i) => pfl({ art: 'b', id: i, lv: 1 + i }, x, y, w));
  if (art === 'regen') { [[104, 270, 92], [164, 288, 110], [226, 268, 88]].forEach(([x, y, w], i) => pfl({ art: 'b', id: i, lv: 1 }, x, y, w, .8)); g.globalAlpha = 1; g.drawImage(regenBild(), 0, 0, 512, 512, 0, 0, 320, 320); g.drawImage(regenBild(), 130, 90, 380, 380, 0, 0, 320, 320); g.strokeStyle = 'rgba(222,238,255,.5)'; g.lineWidth = 1.6; for (const [x, y, w] of [[70, 286, 15], [212, 296, 18], [134, 302, 11]]) { g.beginPath(); g.ellipse(x, y, w, w * .36, 0, 0, TAU); g.stroke(); } }
  if (art === 'nord') [[92, 270, 84, 1], [160, 288, 118, 4], [230, 270, 90, 2]].forEach(([x, y, w, lv], i) => pfl({ art: 'b', id: i, lv }, x, y, w));
  if (art === 'kranich') { [[92, 78, 58, .9, 1], [132, 122, 44, .25, 1]].forEach(([x, y, w, o]) => g.drawImage(kranich(F, o, 160), x - w / 2, y - w / 2, w, w)); pfl({ art: 'v' }, 118, 276, 120, .75); pfl({ art: 'v' }, 212, 288, 96, .35); }
  if (art === 'sturm') { // der Mond liegt schon gefaltet in der Luft
    const blatt = einmal('sturmblatt', () => papierBild({ falze: [{ nx: .82, ny: -.57, d: .16 }], schnitte: [] }, 'schreib', 1, 360)); licht(160, 130, 150, .3); g.save(); g.translate(168, 132); g.rotate(.2); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 16 * q; g.shadowOffsetY = 8 * q; g.drawImage(blatt, -92, -92, 184, 184); g.restore();
    g.lineCap = 'round'; g.lineWidth = 2.4; g.strokeStyle = F.l + '88'; for (const [x, y, l] of [[18, 86, 80], [30, 176, 62], [232, 206, 70], [236, 58, 62]]) { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * .5, y - 14, x + l * 1.1, y - 6, x + l, y + 6); g.bezierCurveTo(x + l * .93, y + 13, x + l * .8, y + 6, x + l * .86, y); g.stroke(); }
    [[60, 128, 24, 1], [262, 112, 26, 0], [84, 226, 22, 2], [226, 244, 26, 1], [120, 40, 20, 4]].forEach(([x, y, w, i]) => { g.save(); g.translate(x, y); g.rotate(i * 1.3 + x); g.drawImage(schnipsel(F, i), -w / 2, -w / 2, w, w); g.restore(); }); }
  g.restore(); g.strokeStyle = misch(F.h[1], F.l, .35); g.globalAlpha = .5; g.lineWidth = 1.6 * q; g.beginPath(); g.arc(160 * q, 160 * q, 150 * q, 0, TAU); g.stroke(); g.globalAlpha = 1; return c;
}
