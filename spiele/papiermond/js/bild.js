// Alles Gemalte: Papier, Pflanzen, Land. Ein Stil: Scherenschnitt bei Nacht.
import { lagen, schnittBilder, mondRaster, SCHEIBE } from './geo.js';
import { imWasser, wasser, radius } from './regeln.js';
import { leinwand, rauschen, misch, faserMuster } from './malen.js';

export const FARBEN = [ // je Land: Himmel oben/unten, Boden, Boden hell, Wasser, zwei Blütenfarben, Licht
  { h: ['#0a1424', '#1d3a4a'], b: '#12302f', bh: '#2b5a4c', w: '#0d2b45', f: ['#ff8a5c', '#ffc37a'], l: '#ffe2a6' },
  { h: ['#170f26', '#43305c'], b: '#272140', bh: '#51437a', w: '#152a52', f: ['#ff6f91', '#ffd0a8'], l: '#ffe0c2' },
  { h: ['#0b1a14', '#31503a'], b: '#1c3322', bh: '#4b7046', w: '#0f3a3d', f: ['#f5d04c', '#fff0b0'], l: '#fbf3b8' },
  { h: ['#1d0f14', '#5c2f33'], b: '#38201f', bh: '#7c4a38', w: '#2a2440', f: ['#ffb03b', '#ffe2a0'], l: '#ffd58c' },
  { h: ['#071a22', '#1f5563'], b: '#113640', bh: '#357a80', w: '#0a2540', f: ['#8fe3d0', '#e8fff4'], l: '#d8fff0' },
  { h: ['#111522', '#4b5470'], b: '#2b3244', bh: '#75809a', w: '#18263f', f: ['#c9a6ff', '#f3e6ff'], l: '#eef0ff' },
  { h: ['#0a0d1c', '#2b2f6b'], b: '#1a1d47', bh: '#4a4fa0', w: '#0c1a4a', f: ['#ff9ec7', '#fff1d6'], l: '#fff4d2' }];
export const farben = s => FARBEN[(s.land.nr - 1) % FARBEN.length];
export const PAPIER = { schreib: ['#efe5cf', '#dfd2b6'], seide: ['#f3dfdc', '#e5c7c5'], pack: ['#cfa474', '#b98d5f'], samen: ['#dfe0bd', '#cbcfa1'], gold: ['#e8c35d', '#cfa23b'], perga: ['#ead9ae', '#d8c38f'], alt: ['#d6d3ca', '#c2beb3'], loesch: ['#ecaaa0', '#db9087'], russ: ['#aaa39c', '#8f8880'], noten: ['#eef0e6', '#d5dacd'] };

const TAU = Math.PI * 2;

export function weg(c, p, m) { c.moveTo(p[0][0] * m, p[0][1] * m); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0] * m, p[i][1] * m); c.closePath(); }

// ---- Papier in Faltstufe k ----
// weit: halbe Kantenlänge des Bilds in Mondradien. Umgeklapptes Papier kann über die alte Scheibe ragen.
export function weite(falze) { let w = 1; for (let k = 1; k <= falze.length; k++) for (const l of lagen(falze, k)) for (const p of l) w = Math.max(w, Math.abs(p[0]), Math.abs(p[1])); return w * 1.04; }
export function papierBild(tisch, papier, k, groesse, weit = 1.04, dick = false) {
  const c = leinwand(groesse, groesse), g = c.getContext('2d'), m = groesse / 2 / weit, [hell, dunkel] = PAPIER[papier] || PAPIER.schreib;
  g.translate(groesse / 2, groesse / 2);
  const lg = lagen(tisch.falze, k);
  g.fillStyle = hell; g.beginPath(); for (const p of lg) weg(g, p, m); g.fill('nonzero');
  // jede Lage wirft einen feinen Rand auf die darunter
  if (lg.length > 1) { g.save(); g.beginPath(); for (const p of lg) weg(g, p, m); g.clip('nonzero'); const n = Math.min(lg.length, 40), st = Math.max(1, Math.floor(lg.length / n)); for (let i = 0; i < lg.length; i += st) { g.beginPath(); weg(g, lg[i], m); g.fillStyle = i % 2 ? dunkel : hell; g.globalAlpha = .1; g.fill(); g.globalAlpha = .22; g.strokeStyle = '#6b4f33'; g.lineWidth = Math.max(1, m * .003); g.stroke(); } g.restore(); }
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
export function lochWeg(g, tisch, k, m) { g.beginPath(); for (const s of tisch.schnitte) if (s.tiefe >= k) for (const p of schnittBilder(tisch.falze, s.poly, s.tiefe, k)) weg(g, p, m); }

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
  const c = leinwand(groesse, groesse), g = c.getContext('2d'), F = FARBEN[((mond.land || 1) - 1) % FARBEN.length], h = groesse / 2, R = h * .955, raster = mondRaster(mond, 128), kreis = () => { g.beginPath(); g.arc(h, h, R, 0, TAU); g.fill(); };
  const pap = mondBild(mond, groesse, raster), q = pap.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop';
  const v = q.createRadialGradient(h, h, 0, h, h, R); v.addColorStop(0, misch('#a8683a', F.l, .16)); v.addColorStop(.7, misch('#7c4522', F.l, .07)); v.addColorStop(1, '#4a2612'); q.globalCompositeOperation = 'multiply'; q.fillStyle = v; q.fillRect(0, 0, groesse, groesse); q.globalCompositeOperation = 'destination-in'; q.drawImage(mondBild(mond, groesse, raster), 0, 0);
  const l = g.createRadialGradient(h, h, 0, h, h, R); l.addColorStop(0, '#fffdf2'); l.addColorStop(1, misch('#fff3d2', F.l, .5)); g.fillStyle = l; kreis(); g.drawImage(pap, 0, 0);
  // Das Licht blutet über die Ränder der Löcher
  const licht = lichtBild(mond, raster, groesse, misch(F.l, '#ffb066', .35)); g.globalCompositeOperation = 'lighter'; for (const [r, a] of [[.02, .42], [.055, .34]]) { g.save(); g.beginPath(); g.arc(h, h, R, 0, TAU); g.clip(); g.globalAlpha = a; g.shadowColor = misch(F.l, '#ffa050', .4); g.shadowBlur = groesse * r * 2; g.shadowOffsetX = groesse * 3; g.drawImage(licht, -groesse * 3, 0); g.restore(); }
  g.globalCompositeOperation = 'source-over'; return c;
}

// ---- Land von oben ----
export function wasserBild(s, groesse, farbe, saum) {
  const mond = s.land.wasser, k = wasser(s), r = mondRaster(mond, 128), m = groesse / 2 / 1.04; let c = lichtBild(mond, r, groesse, farbe);
  if (k.um) { const d = leinwand(groesse, groesse), h = d.getContext('2d'); h.fillStyle = farbe; h.beginPath(); h.arc(groesse / 2, groesse / 2, m, 0, TAU); h.fill(); h.globalCompositeOperation = 'destination-out'; h.drawImage(c, 0, 0); c = d; }
  if (!saum) return c;
  const d = leinwand(groesse, groesse), h = d.getContext('2d'), w = m * .012; for (let i = 0; i < 10; i++) h.drawImage(c, Math.cos(i * .628) * w, Math.sin(i * .628) * w); h.globalCompositeOperation = 'source-in'; h.fillStyle = saum; h.fillRect(0, 0, groesse, groesse); h.globalCompositeOperation = 'source-over'; h.drawImage(c, 0, 0); return d;
}
let flor = null;
function florBild(s, groesse) {
  if (s.tag?.offen) return null; const F = farben(s), l = s.album.filter(m => m.land === s.land.nr); if (!l.length) return null;
  const k = s.land.nr + '|' + groesse; if (!flor || flor.k !== k || flor.bis > l[l.length - 1].nacht) flor = { k, bis: 0, c: leinwand(groesse, groesse) };
  const g = flor.c.getContext('2d'), m = groesse / 2 / 1.04;
  for (const o of l) { if (o.nacht <= flor.bis) continue; flor.bis = o.nacht; const r = rauschen(o.nacht * 131), R = mondRaster(o, 96), t = lichtBild(o, R, groesse, misch(F.bh, F.l, .3)), h = t.getContext('2d'); g.globalAlpha = .17; g.drawImage(t, 0, 0);
    g.lineCap = 'round'; for (let i = 0; i < 900; i++) { const a = r() * TAU, d = Math.sqrt(r()) * .97, x = Math.cos(a) * d, y = Math.sin(a) * d; if (R.wem[Math.floor((y + 1) * 48) * 96 + Math.floor((x + 1) * 48)] < 0) continue; const L = m * (.012 + r() * .02), X = groesse / 2 + x * m, Y = groesse / 2 + y * m, q = r(); g.globalAlpha = .55; g.strokeStyle = q > .5 ? misch(F.bh, F.l, .35) : F.bh; g.lineWidth = Math.max(.8, m * .0034); g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X, Y - L, X + (r() - .5) * L, Y - L * 1.3); g.stroke(); if (q > .93) { g.globalAlpha = .8; g.fillStyle = F.f[1]; g.beginPath(); g.arc(X, Y - L * 1.3, Math.max(1, m * .0045), 0, TAU); g.fill(); } } }
  return flor.c;
}
export function landBild(s, groesse) {
  const c = leinwand(groesse, groesse), g = c.getContext('2d'), F = farben(s), m = groesse / 2 / 1.04, r = rauschen(s.land.nr * 77), k = wasser(s);
  g.translate(groesse / 2, groesse / 2);
  const v = g.createRadialGradient(0, -m * .2, m * .1, 0, 0, m); v.addColorStop(0, misch(F.b, F.bh, .45)); v.addColorStop(1, F.b);
  g.fillStyle = v; g.beginPath(); g.arc(0, 0, m, 0, TAU); g.fill(); g.save(); g.clip();
  for (let i = 0; i < 70; i++) { const x = (r() * 2 - 1) * m, y = (r() * 2 - 1) * m, q = m * (.06 + r() * .2), h = g.createRadialGradient(x, y, 0, x, y, q); h.addColorStop(0, r() > .5 ? F.bh + '55' : '#00000030'); h.addColorStop(1, F.bh + '00'); g.fillStyle = h; g.fillRect(x - q, y - q, q * 2, q * 2); }
  // Der Bewuchs: Jede Nacht in diesem Land hinterlässt ihr Lichtmuster als hellere Wiese
  const fl = florBild(s, groesse); if (fl) g.drawImage(fl, -groesse / 2, -groesse / 2);
  if (k) { // Wasser aus dem alten Mond, mit hellem Ufersaum
    g.drawImage(wasserBild(s, groesse, F.w, misch(F.bh, '#ffffff', .12)), -groesse / 2, -groesse / 2);
    g.lineWidth = Math.max(1, m * .004); g.strokeStyle = misch(F.w, '#ffffff', .22);
    for (let i = 0; i < 170; i++) { const x = r() * 2 - 1, y = r() * 2 - 1, l = .02 + r() * .05; if (imWasser(k, x - l, y) && imWasser(k, x + l, y) && x * x + y * y < .9) { g.globalAlpha = .35; g.beginPath(); g.moveTo((x - l) * m, y * m); g.quadraticCurveTo(x * m, (y - .008) * m, (x + l) * m, y * m); g.stroke(); } }
    g.globalAlpha = 1;
  }
  g.lineCap = 'round';
  for (let i = 0; i < 1100; i++) { const a = r() * TAU, d = Math.sqrt(r()), x = Math.cos(a) * d, y = Math.sin(a) * d; if (imWasser(k, x, y)) continue; const l = m * (.008 + r() * .014); g.strokeStyle = r() > .35 ? F.bh : misch(F.bh, '#ffffff', .25); g.globalAlpha = .25 + r() * .4; g.lineWidth = Math.max(.7, m * .0028); g.beginPath(); g.moveTo(x * m, y * m); g.quadraticCurveTo(x * m, y * m - l, x * m + (r() - .5) * l, y * m - l * 1.4); g.stroke(); }
  g.restore(); g.globalAlpha = 1; g.lineWidth = m * .014; g.strokeStyle = misch(F.b, '#000000', .35); g.beginPath(); g.arc(0, 0, m * .994, 0, TAU); g.stroke();
  return c;
}

// ---- Pflanzen, einmal gemalt und dann wiederverwendet ----
const vorrat = new Map();
export function bildchen(art, st, F, groesse, sicht) {
  const q = Math.max(24, Math.ceil(groesse / 16) * 16), k = `${art}|${st}|${F.f[0]}|${q}|${sicht}`;
  if (!vorrat.has(k)) { if (vorrat.size > 260) vorrat.clear(); const c = leinwand(q, q), g = c.getContext('2d'); g.translate(q / 2, q / 2); g.scale(q / 2, q / 2); g.lineJoin = g.lineCap = 'round'; (sicht === 'oben' ? oben : seitlich)(g, art, st, F); vorrat.set(k, c); }
  return vorrat.get(k);
}
function blatt(g, x, y, l, b, w, f) { g.save(); g.translate(x, y); g.rotate(w); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .3, -b, l * .75, -b, l, 0); g.bezierCurveTo(l * .75, b, l * .3, b, 0, 0); g.fillStyle = f; g.fill(); g.restore(); }
function rosette(g, n, r, b, f1, f2, dreh = 0) { for (let i = 0; i < n; i++) blatt(g, 0, 0, r, b, dreh + i * TAU / n, f1); for (let i = 0; i < n; i++) blatt(g, 0, 0, r * .6, b * .55, dreh + (i + .5) * TAU / n, f2); }
function oben(g, art, st, F) { // Zeichen auf dem Papier: kräftig, klar unterscheidbar
  const [f1, f2] = F.f, tinte = '#3b2a20', satt = misch(f1, '#7a2c12', .28);
  if (art === 'b') { const lv = st >> 1, n = 5 + Math.min(4, lv); if (st & 1) { g.globalAlpha = .55; g.strokeStyle = tinte; g.lineWidth = .1; g.beginPath(); g.arc(0, 0, .42, 0, TAU); g.stroke(); blatt(g, -.26, 0, .52, .2, 0, tinte); } else { const r = .7 + Math.min(.26, lv * .07); rosette(g, n, r, .2 + .5 / n, satt, misch(f2, '#ffffff', .25)); g.fillStyle = tinte; g.beginPath(); g.arc(0, 0, .13, 0, TAU); g.fill(); } }
  if (art === 'z') { const zu = st & 1, f = ['#3d7fb0', '#8a55b5', '#2f8f74', '#b04a78', '#6f7f22'][(st >> 1) % 5]; g.globalAlpha = zu ? .4 : 1; for (const x of [-.36, .36]) { g.save(); g.translate(x, 0); g.scale(.62, .62); rosette(g, 4, .95, .34, f, '#fff', .785); g.restore(); } g.strokeStyle = f; g.lineWidth = .12; g.beginPath(); g.arc(0, .1, .5, .5, 2.64); g.stroke(); }
  if (art === 's') { fuchs(g, tinte, '#c9562b', '#fff4e2'); }
  if (art === 'p') { g.fillStyle = '#157f86'; g.beginPath(); g.arc(0, 0, .72, 0, TAU); g.fill(); g.fillStyle = '#bff5ea'; for (const [x, y, r] of [[-.25, -.2, .17], [.3, -.1, .13], [0, .32, .15], [-.38, .28, .08], [.18, -.45, .08]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }
  if (art === 'g') { g.fillStyle = '#e9b91c'; for (const [x, y, r] of [[0, 0, .24], [-.5, -.25, .15], [.45, -.4, .16], [.38, .42, .14], [-.34, .5, .13]]) { g.globalAlpha = .3; g.beginPath(); g.arc(x, y, r * 1.8, 0, TAU); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }
  if (art === 'f') { for (const v of [-1, 1]) { g.save(); g.scale(v, 1); g.fillStyle = '#55688c'; g.beginPath(); g.moveTo(.04, -.1); g.quadraticCurveTo(.5, -.95, .95, -.6); g.quadraticCurveTo(.95, .05, .1, .15); g.fill(); g.fillStyle = '#7f93b8'; g.beginPath(); g.moveTo(.06, .1); g.quadraticCurveTo(.75, .05, .62, .62); g.quadraticCurveTo(.3, .85, .05, .3); g.fill(); g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(.58, -.42, .15, 0, TAU); g.fill(); g.strokeStyle = tinte; g.lineWidth = .06; g.beginPath(); g.moveTo(.03, -.35); g.quadraticCurveTo(.08, -.7, .26, -.8); g.stroke(); g.restore(); } g.fillStyle = tinte; g.beginPath(); g.ellipse(0, .02, .1, .42, 0, 0, TAU); g.fill(); }
  if (art === 'u') { g.globalAlpha = st & 1 ? .4 : 1; rosette(g, 8, .95, .26, '#2d6f9e', '#8cc4e6'); g.fillStyle = '#143a57'; g.beginPath(); g.arc(0, 0, .42, 0, TAU); g.fill(); }
  if (art === 'k') { rosette(g, 12, .98, .17, '#7d3f9e', '#f6e6ff'); g.fillStyle = '#3d1c52'; g.beginPath(); g.arc(0, 0, .36, 0, TAU); g.fill(); }
}
function fuchs(g, tinte, fell, hell) { // eingerollt schlafend, von oben
  g.lineCap = 'round'; g.strokeStyle = fell; g.lineWidth = .5; g.beginPath(); g.arc(0, .02, .52, -.5, 3.75); g.stroke();
  g.strokeStyle = hell; g.lineWidth = .3; g.beginPath(); g.arc(0, .02, .52, -.62, -.4); g.stroke();
  g.fillStyle = fell; g.beginPath(); g.moveTo(-.62, -.62); g.lineTo(-.5, -.98); g.lineTo(-.22, -.68); g.lineTo(-.02, -.92); g.lineTo(.06, -.5); g.quadraticCurveTo(.1, -.12, -.12, .1); g.quadraticCurveTo(-.55, -.1, -.62, -.62); g.fill();
  g.fillStyle = hell; g.beginPath(); g.moveTo(-.36, -.3); g.quadraticCurveTo(-.2, -.3, -.04, -.32); g.lineTo(-.12, .1); g.closePath(); g.fill();
  g.strokeStyle = tinte; g.lineWidth = .06; g.beginPath(); g.arc(-.4, -.44, .08, .2, 2.4); g.stroke(); g.beginPath(); g.arc(-.05, -.46, .08, .5, 2.7); g.stroke();
}
function seitlich(g, art, st, F) { // Fußpunkt bei (0,.9)
  const [f1, f2] = F.f, gr = misch(F.bh, '#0b1a14', .25), gh = misch(F.bh, '#ffffff', .18);
  if (art === 'b' || art === 'k') {
    const zu = st & 1, lv = st >> 1, koen = art === 'k', h = koen ? .2 : .25 - Math.min(5, lv) * .08;
    g.strokeStyle = gr; g.lineWidth = .07; g.beginPath(); g.moveTo(0, .92); g.quadraticCurveTo(-.09, .6, 0, h); g.stroke();
    blatt(g, -.02, .78, .5, .13, -2.65, gr); blatt(g, -.02, .72, .46, .12, -.5, gh); if (lv > 1) blatt(g, -.03, .56, .36, .09, -2.5, gh);
    g.translate(0, h - .05);
    if (zu) { blatt(g, 0, .12, .42, .13, -Math.PI / 2, misch(f1, F.b, .55)); blatt(g, 0, .1, .3, .08, -1.9, gr); blatt(g, 0, .1, .3, .08, -1.24, gr); return; }
    const n = koen ? 9 : 5 + Math.min(4, lv), r = koen ? .62 : .36 + Math.min(5, lv) * .05, a = koen ? '#c08be8' : f1, b = koen ? '#fff' : f2;
    const sch = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.7); sch.addColorStop(0, a + '70'); sch.addColorStop(1, a + '00'); g.fillStyle = sch; g.beginPath(); g.arc(0, 0, r * 1.7, 0, TAU); g.fill();
    g.scale(1, .82); rosette(g, n, r, .07 + .55 * r / n * 2, a, b, .3); g.fillStyle = '#fff7df'; g.beginPath(); g.arc(0, 0, r * .17, 0, TAU); g.fill();
  }
  if (art === 'z') { const zu = st & 1, f = ['#7fc4f5', '#c79bf2', '#7fe0bd', '#f58fb8', '#d3e36a'][(st >> 1) % 5]; for (const x of [-.3, .3]) { g.strokeStyle = gr; g.lineWidth = .06; g.beginPath(); g.moveTo(0, .92); g.quadraticCurveTo(x * .3, .5, x, .2); g.stroke(); g.save(); g.translate(x, .15); if (zu) blatt(g, 0, .1, .32, .1, -1.57, misch(f, F.b, .6)); else rosette(g, 4, .32, .12, f, '#fff', .785); g.restore(); } }
  if (art === 'f') { g.translate(0, .1); const s = g.createRadialGradient(0, 0, 0, 0, 0, .9); s.addColorStop(0, '#c9d8ff66'); s.addColorStop(1, '#c9d8ff00'); g.fillStyle = s; g.fillRect(-.9, -.9, 1.8, 1.8); g.rotate(-.3); g.scale(.55, .5); oben(g, 'f', 0, F); }
  if (art === 'u') { g.strokeStyle = gr; g.lineWidth = .07; g.beginPath(); g.moveTo(0, .92); g.lineTo(0, .2); g.stroke(); blatt(g, 0, .75, .4, .12, -.5, gr); g.translate(0, .15); g.scale(.46, .4); if (st & 1) g.scale(.6, .8); oben(g, 'u', 0, F); }
  if (art === 's') { g.translate(0, .5); g.scale(.72, .52); fuchs(g, '#20120c', misch('#c9562b', F.b, .25), '#f0dcc4'); }
  if (art === 'p') for (const [x, y, r] of [[-.26, .5, .24], [.2, .3, .34], [.46, .66, .15]]) { g.fillStyle = '#d9f3ea'; g.fillRect(x - r * .16, y, r * .32, .9 - y); const s = g.createRadialGradient(x, y, 0, x, y, r * 2); s.addColorStop(0, '#5ff0dc66'); s.addColorStop(1, '#5ff0dc00'); g.fillStyle = s; g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); g.fillStyle = '#35b9b0'; g.beginPath(); g.arc(x, y + .02, r, Math.PI, 0); g.closePath(); g.fill(); g.fillStyle = '#d4fff6'; g.beginPath(); g.arc(x - r * .35, y - r * .4, r * .16, 0, TAU); g.arc(x + r * .3, y - r * .3, r * .12, 0, TAU); g.fill(); }
  if (art === 'g') for (const [x, y, r] of [[0, 0, .11], [-.45, -.15, .08], [.42, -.3, .09], [.3, .25, .07], [-.28, .35, .07]]) { const s = g.createRadialGradient(x, y, 0, x, y, r * 3); s.addColorStop(0, '#fff6b8'); s.addColorStop(.25, '#ffdf5ccc'); s.addColorStop(1, '#ffdf5c00'); g.fillStyle = s; g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); }
}
export const stufeVon = p => p.art === 'u' ? (p.ruht > 0 ? 1 : 0) : p.art === 'z' ? ((p.paar || 0) % 5) * 2 + (p.ruht > 0 ? 1 : 0) : p.art === 'b' ? Math.min(9, p.lv) * 2 + (p.ruht > 0 ? 1 : 0) : 0;

// ---- Himmel ----
export function himmelBild(b, h, F, seed) {
  const c = leinwand(b, h), g = c.getContext('2d'), r = rauschen(seed + 9), v = g.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, F.h[0]); v.addColorStop(.75, F.h[1]); v.addColorStop(1, misch(F.h[1], F.b, .7)); g.fillStyle = v; g.fillRect(0, 0, b, h);
  for (let i = 0; i < b * h / 5200; i++) { const x = r() * b, y = r() ** 1.5 * h * .72, q = r(); g.globalAlpha = .15 + q * .6; g.fillStyle = q > .8 ? F.l : '#dfe8ff'; g.beginPath(); g.arc(x, y, (.35 + q * .9) * Math.max(1, b / 900), 0, TAU); g.fill(); }
  // ferne Höhenzüge aus Papier
  const hoehe = Math.min(h * .16, b * .3);
  for (let l = 0; l < 3; l++) { g.globalAlpha = 1; g.fillStyle = misch(F.h[1], F.b, .25 + l * .3); g.beginPath(); g.moveTo(0, h); const y0 = h * (.6 + l * .055), p1 = r() * 9, p2 = r() * 9; for (let x = 0; x <= b; x += Math.max(4, b / 160)) { const t = x / Math.max(b, 700); g.lineTo(x, y0 - hoehe * (.35 * Math.sin(t * 5 + p1) + .2 * Math.sin(t * 13 + p2) + .06 * Math.sin(t * 37 + p1)) * (1 - l * .25)); } g.lineTo(b, h); g.fill(); }
  return c;
}
export { SCHEIBE, radius };
export { leinwand, misch };
