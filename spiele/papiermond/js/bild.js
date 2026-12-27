// Farben der Orte, die Papiere, der Mond und das Wasser aus einem alten Mond.
import { gesichtVon } from './gesicht.js';
import { lagen, lagenMitSeite, schnittBilder, mondRaster, runden } from './geo.js';
import { wasser } from './regeln.js';
import { leinwand, misch, faserMuster, rgb1 } from './malen.js';

export const FARBEN = [ // je Land: Himmel oben/unten, Boden, Boden hell, Wasser, zwei Blütenfarben, Licht. t: die Blüte auf dem Papier, wo die helle Farbe dort zu blass wäre
  { h: ['#0a1424', '#1d3a4a'], b: '#12302f', bh: '#2b5a4c', w: '#0d2b45', f: ['#ff8a5c', '#ffc37a'], l: '#ffe2a6' },
  { h: ['#170f26', '#43305c'], b: '#272140', bh: '#51437a', w: '#152a52', f: ['#ff6f91', '#ffd0a8'], l: '#ffe0c2' },
  { h: ['#0b1a14', '#31503a'], b: '#1c3322', bh: '#4b7046', w: '#0f3a3d', f: ['#f5d04c', '#fff0b0'], l: '#fbf3b8' },
  { h: ['#1d0f14', '#5c2f33'], b: '#38201f', bh: '#7c4a38', w: '#2a2440', f: ['#ffb03b', '#ffe2a0'], l: '#ffd58c' },
  { h: ['#071a22', '#1f5563'], b: '#113640', bh: '#357a80', w: '#0a2540', f: ['#8fe3d0', '#e8fff4'], l: '#d8fff0', t: '#0f9468' },
  { h: ['#111522', '#4b5470'], b: '#2b3244', bh: '#75809a', w: '#18263f', f: ['#c9a6ff', '#f3e6ff'], l: '#eef0ff' },
  { h: ['#0a0d1c', '#2b2f6b'], b: '#1a1d47', bh: '#4a4fa0', w: '#0c1a4a', f: ['#ff9ec7', '#fff1d6'], l: '#fff4d2' },
  { h: ['#1b0a17', '#6a2c4c'], b: '#3a162c', bh: '#8c4463', w: '#1c2450', f: ['#4fd8c8', '#d8fff2'], l: '#ffdcd2' }];
export const landFarben = nr => FARBEN[gesichtVon(nr).farbe], farben = s => landFarben(s.land.nr);
export const PAPIER = { schreib: ['#efe5cf', '#dfd2b6'], seide: ['#f3dfdc', '#e5c7c5'], pack: ['#cfa474', '#b98d5f'], samen: ['#dfe0bd', '#cbcfa1'], gold: ['#e8c35d', '#cfa23b'], perga: ['#ead9ae', '#d8c38f'], alt: ['#d6d3ca', '#c2beb3'], loesch: ['#ecaaa0', '#db9087'], russ: ['#aaa39c', '#8f8880'], noten: ['#eef0e6', '#d5dacd'] };

const TAU = Math.PI * 2;

export function weg(c, p, m) { c.moveTo(p[0][0] * m, p[0][1] * m); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0] * m, p[i][1] * m); c.closePath(); }

// ---- Papier in Faltstufe k ----
// weit: halbe Kantenlänge des Bilds in Mondradien. Umgeklapptes Papier kann über die alte Scheibe ragen.
export function weite(falze) { let w = 1; for (let k = 1; k <= falze.length; k++) for (const l of lagen(falze, k)) for (const p of l) w = Math.max(w, Math.abs(p[0]), Math.abs(p[1])); return w * 1.04; }
// Die Rückseite ist ungebleicht: matter und wärmer als die Vorderseite
const rueckfarbe = f => { const c = rgb1(f), g = c[0] * .36 + c[1] * .5 + c[2] * .14; return `rgb(${[.95, .87, .76].map((k, i) => Math.round((c[i] * .65 + g * .35) * k * 255))})`; };
// unten: dasselbe gefaltete Blatt von der Unterseite gesehen. Beim Umklappen wird genau diese Seite zur neuen Oberseite.
export function papierBild(tisch, papier, k, groesse, weit = 1.04, dick = false, unten = false) {
  const c = leinwand(groesse, groesse), g = c.getContext('2d'), m = groesse / 2 / weit, [hell, dunkel] = PAPIER[papier] || PAPIER.schreib, rueck = rueckfarbe(hell);
  g.translate(groesse / 2, groesse / 2);
  const mitSeite = lagenMitSeite(tisch.falze, k), lg = mitSeite.map(l => l.p); if (unten) mitSeite.reverse();
  g.fillStyle = mitSeite[0].h !== unten ? rueck : hell; g.beginPath(); for (const p of lg) weg(g, p, m); g.fill('nonzero');
  if (lg.length > 1) { // Lage für Lage übereinander: jede zeigt ihre Seite und wirft einen Schatten auf die darunter
    g.save(); g.beginPath(); for (const p of lg) weg(g, p, m); g.clip('nonzero'); const saum = lg.length > 48 ? [[.022, .3]] : [[.075, .07], [.044, .1], [.02, .16]]; g.lineJoin = 'round';
    mitSeite.forEach(({ p, h }, i) => {
      const f = new Path2D(); weg(f, p, m); if (i) { g.save(); g.translate(m * .005, m * .012); g.strokeStyle = '#3f270f'; for (const [w, a] of saum) { g.globalAlpha = a; g.lineWidth = m * w; g.stroke(f); } g.restore(); }
      g.fillStyle = h !== unten ? rueck : hell; g.fill(f); g.strokeStyle = 'rgba(255,250,236,.5)'; g.lineWidth = Math.max(1, m * .005); g.stroke(f);
    });
    g.restore();
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop';
  const v = g.createRadialGradient(-m * .4, -m * .5, m * .1, 0, 0, m * 1.25); v.addColorStop(0, 'rgba(255,255,255,.28)'); v.addColorStop(.6, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(70,45,20,.22)');
  g.fillStyle = v; g.fillRect(-m * weit, -m * weit, m * 2 * weit, m * 2 * weit);
  g.fillStyle = faserMuster(g); g.fillRect(-m * weit, -m * weit, m * 2 * weit, m * 2 * weit);
  { // Falzlinien, die beim Aufklappen zurückbleiben
    for (let i = k; i < tisch.falze.length; i++) for (const l of falzSpuren(tisch.falze, i, k)) {
      const [a, b] = l; g.lineWidth = m * .006; g.strokeStyle = 'rgba(80,55,30,.22)'; g.beginPath(); g.moveTo(a[0] * m, a[1] * m); g.lineTo(b[0] * m, b[1] * m); g.stroke();
      g.lineWidth = m * .003; g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(a[0] * m + m * .004, a[1] * m + m * .004); g.lineTo(b[0] * m + m * .004, b[1] * m + m * .004); g.stroke();
    }
  }
  if (!tisch.schnitte.some(s => s.tiefe >= k)) return c;
  // Schnittkante: außen fängt sie Licht, innen sieht man die Dicke der Lagen
  g.lineWidth = m * .014; g.strokeStyle = 'rgba(255,252,240,.6)'; lochWeg(g, tisch, k, m); g.stroke();
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.strokeStyle = '#000'; lochWeg(g, tisch, k, m); g.fill('nonzero'); g.lineWidth = m * .004; g.stroke();
  if (dick) {
    const w = leinwand(groesse, groesse), h = w.getContext('2d'), t = m * (.007 + .004 * Math.min(6, k)); h.translate(groesse / 2, groesse / 2);
    h.fillStyle = misch(dunkel, '#5a3a1c', .42); lochWeg(h, tisch, k, m); h.fill('nonzero'); h.strokeStyle = h.fillStyle; h.lineWidth = 1.5; h.stroke();
    h.globalCompositeOperation = 'destination-out'; h.fillStyle = '#000'; h.translate(t * .45, t); lochWeg(h, tisch, k, m); h.fill('nonzero');
    h.setTransform(1, 0, 0, 1, groesse / 2, groesse / 2); h.globalCompositeOperation = 'destination-in'; h.beginPath(); for (const p of lg) weg(h, p, m); h.fill('nonzero'); // nur, wo Papier war
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.drawImage(w, 0, 0); g.translate(groesse / 2, groesse / 2);
  }
  return c;
}
function falzSpuren(falze, i, k) {
  const f = falze[i], tx = -f.ny, ty = f.nx, x = f.nx * f.d, y = f.ny * f.d, h = Math.sqrt(Math.max(0, 1 - f.d * f.d));
  // die Linie in Stufe i, dann durch die früheren Falze zurückgespiegelt (gekappt an deren Kante)
  let l = [[[x - tx * h, y - ty * h], [x + tx * h, y + ty * h]]];
  for (let j = i - 1; j >= k; j--) {
    const q = falze[j], n = [];
    for (let [a, b] of l) {
      let sa = q.nx * a[0] + q.ny * a[1] - q.d, sb = q.nx * b[0] + q.ny * b[1] - q.d;
      if (sa > 0 && sb > 0) continue;
      if (sa * sb < 0) { const t = sa / (sa - sb), s = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (sa > 0) { a = s; sa = 0; } else { b = s; sb = 0; } }
      n.push([a, b], [[a[0] - 2 * sa * q.nx, a[1] - 2 * sa * q.ny], [b[0] - 2 * sb * q.nx, b[1] - 2 * sb * q.ny]]);
    }
    l = n;
  }
  return l;
}
const abbilder = new WeakMap(); // je Schnitt die zuletzt gebrauchten Abbilder
function bilderVon(tisch, s, k) { const o = abbilder.get(s), f = tisch.falze; if (o && o.k === k && o.n === f.length && o.f === f[0] && o.t === s.tiefe) return o.l; const l = schnittBilder(f, runden(s.poly), s.tiefe, k); abbilder.set(s, { k, n: f.length, f: f[0], t: s.tiefe, l }); return l; }
export function lochWeg(g, tisch, k, m) { g.beginPath(); for (const s of tisch.schnitte) if (s.tiefe >= k) for (const p of bilderVon(tisch, s, k)) weg(g, p, m); }

// Herausgefallene Inseln als Fläche, leicht geweitet: ihr Rand liegt immer in einem Loch
export function inselBild(raster, groesse) {
  if (!raster.inseln.length) return null;
  const N = raster.N, a = leinwand(N, N), g = a.getContext('2d'), d = g.createImageData(N, N);
  const setze = q => { d.data[q * 4 + 3] = 255; d.data[q * 4] = d.data[q * 4 + 1] = d.data[q * 4 + 2] = 255; };
  for (const t of raster.inseln) for (const q of t.zellen) for (const o of [q, q - 1, q + 1, q - N, q + N]) setze(o);
  g.putImageData(d, 0, 0);
  const c = leinwand(groesse, groesse), h = c.getContext('2d'), m = groesse / 1.04; h.imageSmoothingQuality = 'high';
  h.drawImage(a, (groesse - m) / 2, (groesse - m) / 2, m, m); return c;
}
// Nur das Licht: weiß, wo der Mond offen ist
export function lichtBild(mond, raster, groesse, farbe = '#fff') {
  const c = leinwand(groesse, groesse), g = c.getContext('2d'), m = groesse / 2 / 1.04;
  g.translate(groesse / 2, groesse / 2); g.beginPath(); g.arc(0, 0, m, 0, TAU); g.clip();
  g.fillStyle = farbe; lochWeg(g, mond, 0, m); g.fill('nonzero'); g.lineWidth = m * .004; g.strokeStyle = farbe; g.stroke();
  const i = inselBild(raster, groesse); if (i) { g.setTransform(1, 0, 0, 1, 0, 0); const t = leinwand(groesse, groesse), h = t.getContext('2d'); h.fillStyle = farbe; h.fillRect(0, 0, groesse, groesse); h.globalCompositeOperation = 'destination-in'; h.drawImage(i, 0, 0); g.drawImage(t, 0, 0); }
  return c;
}
export function mondBild(mond, groesse, raster = null) { // offener Mond, Löcher durchsichtig
  raster ||= mondRaster(mond, 128);
  const c = papierBild(mond, mond.papier, 0, groesse), i = inselBild(raster, groesse);
  if (i) { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(i, 0, 0); }
  return c;
}
// Ein Mond im Gegenlicht, als stilles Bild: dunkles warmes Papier, die Löcher strahlen
export function miniMond(mond, groesse) {
  const c = leinwand(groesse, groesse), g = c.getContext('2d'), F = landFarben(mond.land), h = groesse / 2, R = h * .955, raster = mondRaster(mond, 128), kreis = () => { g.beginPath(); g.arc(h, h, R, 0, TAU); g.fill(); };
  const pap = mondBild(mond, groesse, raster), q = pap.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop';
  const v = q.createRadialGradient(h, h, 0, h, h, R); v.addColorStop(0, misch('#a8683a', F.l, .16)); v.addColorStop(.7, misch('#7c4522', F.l, .07)); v.addColorStop(1, '#4a2612'); q.globalCompositeOperation = 'multiply'; q.fillStyle = v; q.fillRect(0, 0, groesse, groesse); q.globalCompositeOperation = 'destination-in'; q.drawImage(mondBild(mond, groesse, raster), 0, 0);
  const l = g.createRadialGradient(h, h, 0, h, h, R); l.addColorStop(0, '#fffdf2'); l.addColorStop(1, misch('#fff3d2', F.l, .5)); g.fillStyle = l; kreis(); g.drawImage(pap, 0, 0);
  // Das Licht blutet über die Ränder der Löcher
  const licht = lichtBild(mond, raster, groesse, misch(F.l, '#ffb066', .35)); g.globalCompositeOperation = 'lighter'; for (const [r, a] of [[.02, .42], [.055, .34]]) { g.save(); g.beginPath(); g.arc(h, h, R, 0, TAU); g.clip(); g.globalAlpha = a; g.shadowColor = misch(F.l, '#ffa050', .4); g.shadowBlur = groesse * r * 2; g.shadowOffsetX = groesse * 3; g.drawImage(licht, -groesse * 3, 0); g.restore(); }
  // Die Löcher selbst: hell in der Mitte, zum Rand hin wärmer, nie nur weiß
  const loch = lichtBild(mond, raster, groesse, '#ffffff'), q2 = loch.getContext('2d'), w = q2.createRadialGradient(h, h, 0, h, h, R); w.addColorStop(0, '#fffaeb'); w.addColorStop(.5, misch(F.l, '#fff3d8', .4)); w.addColorStop(1, misch(F.l, F.f[0], .42)); q2.setTransform(1, 0, 0, 1, 0, 0); q2.globalCompositeOperation = 'source-in'; q2.fillStyle = w; q2.fillRect(0, 0, groesse, groesse);
  g.globalCompositeOperation = 'source-over'; g.save(); g.beginPath(); g.arc(h, h, R, 0, TAU); g.clip(); g.drawImage(loch, 0, 0); g.restore(); return c;
}

// ---- Wasser aus einem alten Mond ----
export function wasserBild(s, groesse, farbe, saum) {
  const mond = s.land.wasser, k = wasser(s), r = mondRaster(mond, 128), m = groesse / 2 / 1.04; let c = lichtBild(mond, r, groesse, farbe);
  if (k.um) { const d = leinwand(groesse, groesse), h = d.getContext('2d'); h.fillStyle = farbe; h.beginPath(); h.arc(groesse / 2, groesse / 2, m, 0, TAU); h.fill(); h.globalCompositeOperation = 'destination-out'; h.drawImage(c, 0, 0); c = d; }
  if (!saum) return c;
  const d = leinwand(groesse, groesse), h = d.getContext('2d'), w = m * .012; for (let i = 0; i < 10; i++) h.drawImage(c, Math.cos(i * .628) * w, Math.sin(i * .628) * w); h.globalCompositeOperation = 'source-in'; h.fillStyle = saum; h.fillRect(0, 0, groesse, groesse); h.globalCompositeOperation = 'source-over'; h.drawImage(c, 0, 0); return d;
}
export { leinwand, misch };
