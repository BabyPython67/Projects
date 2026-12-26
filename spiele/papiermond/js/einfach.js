// Ersatz für Geräte ohne WebGL 2: dieselben Befehle wie in buehne.js, gezeichnet mit der
// gewöhnlichen Leinwand. Gröber im Licht, aber vollständig spielbar.
import { faserBild, leinwand } from './malen.js';

let haupt = null, g = null, W = 1, H = 1, P = 1, streifenDaten = null;
const { min, max, round, PI } = Math, klemme = x => min(1, max(0, x)), farbig = (f, a = 1) => `rgba(${f.map(x => round(klemme(x) * 255)).join(',')},${a})`;
const misch = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

export function starten(canvas) { haupt = g = canvas.getContext('2d', { alpha: false }); return !!g; }
export const verloren = () => false, aufbauen = () => {}, schaerfe = () => P;
export function groesse(w, h, p) { W = w; H = h; P = p; const c = haupt.canvas; c.width = round(w * p); c.height = round(h * p); haupt.setTransform(p, 0, 0, p, 0, 0); }
export const tex = c => c, weg = () => {}, wegT = () => {}, faser = faserBild, feld = (n, f) => ({ n, f }), wolke = w => ({ w, n: w.length / 4 }), bueschel = w => ({ w, n: w.length / 8 }), wolkeWeg = () => {};
export function zwischenbild(b, h) { const t = leinwand(b, h); return { t, b, h, g: t.getContext('2d') }; }
export function hinein(z, malen) { const alt = g; g = z.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, z.b, z.h); g.setTransform(z.b / W, 0, 0, z.h / H, 0, 0); malen(); g = alt; }
export const zwischenbildWeg = z => { if (z) z.t.width = z.t.height = 1; };

// ---------- Eingefärbte Kopien, in groben Stufen gemerkt ----------
const toene = new WeakMap();
function gefaerbt(c, f, gross = 900) {
  const q = f.map(x => round(min(1.5, max(0, x)) * 8) / 8); if (q.every(x => x === 1)) return c;
  let m = toene.get(c); if (!m) toene.set(c, m = new Map()); const k = q.join(); let t = m.get(k); if (t) return t;
  if (m.size > 14) m.delete(m.keys().next().value);
  const z = min(1, gross / max(c.width, c.height)); t = leinwand(c.width * z, c.height * z); const h = t.getContext('2d'), b = [t.width, t.height];
  h.drawImage(c, 0, 0, ...b); h.globalCompositeOperation = 'multiply'; h.fillStyle = farbig(q); h.fillRect(0, 0, ...b);
  if (q.some(x => x > 1)) { h.globalCompositeOperation = 'lighter'; h.globalAlpha = max(...q) - 1; h.drawImage(c, 0, 0, ...b); h.globalAlpha = 1; }
  h.globalCompositeOperation = 'destination-in'; h.drawImage(c, 0, 0, ...b); m.set(k, t); return t;
}
const risse = new WeakMap();
function riss(c) { let t = risse.get(c); if (t) return t; t = leinwand(90, 90); const h = t.getContext('2d'); h.drawImage(c, 0, 0, 90, 90); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#000'; h.fillRect(0, 0, 90, 90); risse.set(c, t); return t; } // klein, damit er weich wird

// ---------- Bilder ----------
export function leeren(r, gr, b) { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = farbig([r, gr, b]); g.fillRect(-1, -1, W + 2, H + 2); }
export function fuellen(r, gr, b, a) { g.fillStyle = farbig([r, gr, b], a); g.fillRect(-1, -1, W + 2, H + 2); }
export function bild(c, x, y, b, h, { a = 1, farbe = null, plus = 0, wieg = 0, dreh = 0, mx = .5, my = .5, spiegel = false } = {}) {
  if (a <= 0 || !c.width) return; g.save(); g.globalAlpha = klemme(a); if (plus > .5) g.globalCompositeOperation = 'lighter';
  g.translate(x + b * mx, y + h * my); if (dreh) g.rotate(dreh); if (spiegel) g.scale(-1, 1); if (wieg) g.transform(1, 0, -wieg / h, 1, wieg * (1 - my), 0);
  g.drawImage(farbe ? gefaerbt(c, farbe) : c, -b * mx, -h * my, b, h); g.restore();
}

// ---------- Boden: jede Papierlage als Umriss ----------
const umrisse = new WeakMap();
function umriss(hoehe, lagen) { // Höhenlinien aus dem Höhenfeld
  let u = umrisse.get(hoehe); if (u) return u; u = []; const n = hoehe.n, q = 2, m = n / q | 0;
  const wert = (i, j) => i < 0 || j < 0 || i >= m || j >= m ? -1 : hoehe.f[(j * q * n + i * q) * 2] * lagen, ort = i => (i * q + .5) / n * 6.8 - 3.4;
  for (let l = 1; l <= lagen; l++) {
    const naechster = new Map(), z = l - .001;
    for (let j = -1; j < m; j++) for (let i = -1; i < m; i++) {
      const a = wert(i, j), b = wert(i + 1, j), c = wert(i + 1, j + 1), d = wert(i, j + 1), fall = (a > z) | (b > z) << 1 | (c > z) << 2 | (d > z) << 3; if (!fall || fall === 15) continue;
      const t = (p, r) => klemme((z - p) / (r - p)), kante = { o: [`${i},${j}h`, i + t(a, b), j], r: [`${i + 1},${j}v`, i + 1, j + t(b, c)], u: [`${i},${j + 1}h`, i + t(d, c), j + 1], l: [`${i},${j}v`, i, j + t(a, d)] };
      const wege = { 1: ['lo'], 2: ['or'], 3: ['lr'], 4: ['ru'], 5: ['lo', 'ru'], 6: ['ou'], 7: ['lu'], 8: ['ul'], 9: ['uo'], 10: ['or', 'ul'], 11: ['ur'], 12: ['rl'], 13: ['ro'], 14: ['ol'] }[fall];
      for (const [von, nach] of wege) naechster.set(kante[von][0], { p: kante[von], nach: kante[nach][0] });
    }
    const linien = []; while (naechster.size) { let [k, e] = naechster.entries().next().value; const linie = []; while (e) { linie.push(ort(e.p[1]), ort(e.p[2])); naechster.delete(k); k = e.nach; e = naechster.get(k); } if (linie.length > 8) linien.push(linie); }
    u.push(linien);
  }
  umrisse.set(hoehe, u); return u;
}
// Ein Bild flach auf das Land legen, streifenweise wegen der Tiefe
function flachBild(c, u, weite, a, art = 'source-over') {
  if (!c?.width || a <= 0) return; const n = u.uKipp < .02 ? 1 : 28, ky = (1 + (u.uQ - 1) * u.uKipp) * u.uR; g.globalAlpha = klemme(a); g.globalCompositeOperation = art;
  for (let i = 0; i < n; i++) { const y0 = (i / n * 2 - 1) * weite, y1 = ((i + 1) / n * 2 - 1) * weite, s0 = 1 / (1 - y0 * u.uPer * u.uKipp), s1 = 1 / (1 - y1 * u.uPer * u.uKipp), b = weite * u.uR * (s0 + s1) / 2, o = u.uO[1] + y0 * ky * s0; g.drawImage(c, 0, i / n * c.height, c.width, c.height / n, u.uO[0] - b, o, b * 2, u.uO[1] + y1 * ky * s1 - o + (n > 1 ? .6 : 0)); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
const lichtBilder = new WeakMap();
function lichtBild(l, farbe) { // Lichtmaske als Bild: eng und breit
  let o = lichtBilder.get(l); if (o) return o; const n = l.n; o = [0, 1].map(k => { const c = leinwand(n, n), h = c.getContext('2d'), d = h.createImageData(n, n); for (let i = 0; i < n * n; i++) { const x = i % n / n * 2 - 1, y = (i / n | 0) / n * 2 - 1; for (let j = 0; j < 3; j++) d.data[i * 4 + j] = farbe[j] * 255; d.data[i * 4 + 3] = x * x + y * y < .97 ? l.f[i * 2 + k] * 255 : 0; } h.putImageData(d, 0, 0); return c; });
  lichtBilder.set(l, o); return o;
}
// Wellenstriche auf dem Wasser, wahlweise nur dort, wo Licht darauf fällt
const wellen = new WeakMap();
function glitzer(see, licht, farbe) {
  const k = licht || see; let m = wellen.get(see); if (!m) wellen.set(see, m = new WeakMap()); let c = m.get(k); if (c) return c;
  const n = see.width; c = leinwand(n, n); const h = c.getContext('2d'), r = (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(77); h.fillStyle = farbig(farbe); h.beginPath();
  for (let i = 0; i < 520; i++) { const x = r() * n, y = r() * n, b = n * (.02 + r() * .05), d = n * (.003 + r() * .004); h.moveTo(x - b, y); h.quadraticCurveTo(x, y - d, x + b, y); h.quadraticCurveTo(x, y + d, x - b, y); } h.fill();
  h.globalCompositeOperation = 'destination-in'; h.drawImage(see, 0, 0); if (licht) { const q = n / 1.04; h.drawImage(lichtBild(licht, farbe)[0], (n - q) / 2, (n - q) / 2, q, q); } m.set(k, c); return c;
}
export function boden(u) {
  const l = umriss(u.uHoehe, u.uLagen), ky = 1 + (u.uQ - 1) * u.uKipp, nacht = misch([1, 1, 1], [.34, .42, .56], u.uDunkel);
  const pfad = (linien, z) => { g.beginPath(); for (const p of linien) { for (let i = 0; i < p.length; i += 2) { const s = 1 / (1 - p[i + 1] * u.uPer * u.uKipp); g[i ? 'lineTo' : 'moveTo'](u.uO[0] + p[i] * u.uR * s, u.uO[1] + p[i + 1] * u.uR * ky * s - z * u.uR * u.uKipp * s); } g.closePath(); } };
  g.save(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (!u.uVon) { g.fillStyle = farbig(u.uTief.map((c, i) => c * nacht[i] * .8)); if (u.uKipp < .5) g.fillRect(-1, -1, W + 2, H + 2); }
  if (!u.uVon && u.uKipp >= .5) { // unter allem: Boden bis zum Bildrand, damit die Welt nirgends aufhört
    const o = u.uO[1] - 3.3 * u.uR * ky / (1 + 3.3 * u.uPer * u.uKipp), v = g.createLinearGradient(0, o, 0, o + u.uR * ky * .5), f = u.uTief.map((c, i) => c * nacht[i]); v.addColorStop(0, farbig(f, 0)); v.addColorStop(1, farbig(f)); g.fillStyle = v; g.fillRect(-1, o, W + 2, H - o + 2);
  }
  for (let i = max(1, u.uVon); i <= u.uBis; i++) {
    const k = i / u.uLagen, z = (i - u.uLagen) * u.uDicke, f = misch(misch(u.uTief, u.uGrund, k), u.uHell, klemme((k - .86) / .14) * .34).map((c, j) => c * (.9 + .2 * (i % 2)) * nacht[j] * (1 + u.uRund * .5 * u.uMond[j] * k + (u.uLampe || 0) * k));
    pfad(l[i - 1], z - u.uDicke * .7); g.fillStyle = farbig(f.map(c => c * .45)); g.fill('evenodd');
    if (u.uKipp < .98) { g.save(); g.translate(2, 4); g.fillStyle = `rgba(2,6,14,${.3 * (1 - u.uKipp)})`; g.fill('evenodd'); g.restore(); }
    pfad(l[i - 1], z); g.fillStyle = farbig(f); g.fill('evenodd');
  }
  if (u.uKipp > .3 && !u.uVon) { // Dunst hinten, Dunkel vorn
    const s = 1 / (1 + 3.3 * u.uPer * u.uKipp), o = u.uO[1] - 3.3 * u.uR * ky * s, m = u.uO[1] - .8 * u.uR * ky, v = g.createLinearGradient(0, o, 0, m); v.addColorStop(0, farbig(u.uDunst, 0)); v.addColorStop(.12, farbig(u.uDunst, .8 * u.uKipp)); v.addColorStop(1, farbig(u.uDunst, 0)); g.fillStyle = v; g.fillRect(-1, o, W + 2, m - o);
    const w = g.createLinearGradient(0, u.uO[1] + u.uR * ky, 0, H); w.addColorStop(0, 'rgba(2,5,12,0)'); w.addColorStop(1, `rgba(2,5,12,${.6 * u.uKipp})`); g.fillStyle = w; g.fillRect(-1, u.uO[1] + u.uR * ky, W + 2, H);
  }
  if (u.uBis >= u.uLagen) {
    if (u.uKipp < .98) flachBild(u.uUmland, u, 3.35, 1 - u.uKipp);
    flachBild(gefaerbt(u.uDekor, nacht), u, 1.06, 1);
    if (u.uLeucht > 0 && u.uLicht) { const [eng, breit] = lichtBild(u.uLicht, misch(u.uMond, [1, .92, .7], .35)); flachBild(breit, u, 1, u.uLeucht * .16, 'lighter'); flachBild(eng, u, 1, u.uLeucht * .62, 'lighter'); }
    if (u.uSee) { flachBild(gefaerbt(u.uWasser, u.uNass), u, 1.04, .9); flachBild(glitzer(u.uWasser, null, u.uMond), u, 1.04, .1 + u.uRund * .2, 'lighter'); if (u.uLeucht > 0 && u.uLicht) flachBild(glitzer(u.uWasser, u.uLicht, u.uMond), u, 1.04, klemme(u.uLeucht), 'lighter'); }
  }
  g.restore();
}

// ---------- Mond und Lichtbündel ----------
const gegenlicht = new WeakMap();
function gegen(c, licht, mond) { // dasselbe Blatt, von hinten beleuchtet
  let t = gegenlicht.get(c); if (t) return t; t = leinwand(c.width, c.height); const h = t.getContext('2d'), n = c.width, v = h.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2), hell = misch([.86, .5, .26], mond.map(x => x * .7), .22); h.drawImage(c, 0, 0);
  for (const [o, k] of [[0, 1.05], [.55, .8], [.9, .55], [1, .34]]) v.addColorStop(o, farbig(hell.map(x => x * k))); h.globalCompositeOperation = 'multiply'; h.fillStyle = v; h.fillRect(0, 0, n, n);
  const r = n / 2 / 1.04, [, breit] = lichtBild(licht, mond); h.globalCompositeOperation = 'lighter'; h.globalAlpha = .4; h.drawImage(breit, n / 2 - r, n / 2 - r, r * 2, r * 2); h.globalAlpha = 1; h.globalCompositeOperation = 'destination-in'; h.drawImage(c, 0, 0); gegenlicht.set(c, t); return t;
}
export function mond(u) {
  const G = u.uG, r = G / 2 / 1.04, hell = klemme(u.uHell); g.save(); g.translate(...u.uO); g.rotate(u.uDreh);
  if (hell > 0) { const v = g.createRadialGradient(0, 0, 0, 0, 0, r); v.addColorStop(0, farbig(misch(u.uMond, [1, .99, .95], .8), hell)); v.addColorStop(1, farbig(misch(u.uMond, [1, .99, .95], .5), hell)); g.fillStyle = v; g.beginPath(); g.arc(0, 0, r * .992, 0, PI * 2); g.fill(); }
  g.drawImage(gefaerbt(u.uB, misch([1, 1, 1], [.2, .24, .33], u.uNacht), 1600), -G / 2, -G / 2, G, G);
  if (hell > 0) { g.globalAlpha = hell; g.drawImage(gegen(u.uB, u.uLicht, u.uMond), -G / 2, -G / 2, G, G); g.globalAlpha = 1; }
  if (u.uZeiger >= 0) { const w = (u.uZeiger - .25) * PI * 2; g.globalCompositeOperation = 'lighter'; g.strokeStyle = farbig(u.uMond, .85 * hell); g.lineWidth = max(1.2, r * .012); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(w) * r, Math.sin(w) * r); g.stroke(); for (let i = 0; i < 6; i++) { g.fillStyle = farbig(u.uMond, .05 * hell); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, w - .05 * (i + 1), w); g.fill(); } }
  g.restore();
}
export function strahl(u) {
  const [, breit] = lichtBild(u.uLicht, misch(u.uMond, [1, .9, .72], .4)), n = 44; g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = u.uVon[0] + (u.uNach[0] - u.uVon[0]) * t, y = u.uVon[1] + (u.uNach[1] - u.uVon[1]) * t, b = u.uK * (1 - t) + u.uR * t, h = (1 - t) * u.uK + t * u.uR * u.uQ; g.globalAlpha = .042 * (1.25 - t); g.drawImage(breit, x - b, y - h, b * 2, h * 2); }
  g.restore();
}

// ---------- Gefaltetes Papier: das Netz aus papier.js, Zeile für Zeile ----------
export function streifen(daten, n, u) { streifenDaten = daten; streifenNochmal(n, u); }
let dunst = null; // Hier entsteht alles Durchscheinende am Stück, sonst sieht man, dass es aus Streifen besteht. Schatten halb so fein
export function streifenNochmal(n, u) {
  const d = streifenDaten, c = u.uB, [vx, vy] = u.uVers || [0, 0], [hx, hy] = u.uHub || [0, 0], F = u.uFarbe || [1, 1, 1, 1], schatten = u.uSchatten > 0;
  const wohin = g, breit = schatten ? 1 : .5, einzeln = schatten || F[3] < .995, f = schatten ? .5 : P, w = Math.ceil(W * f), h = Math.ceil(H * f);
  if (einzeln) { dunst ||= document.createElement('canvas').getContext('2d'); if (dunst.canvas.width !== w || dunst.canvas.height !== h) { dunst.canvas.width = w; dunst.canvas.height = h; } g = dunst; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(f, 0, 0, f, 0, 0); }
  g.save(); g.globalAlpha = 1;
  // Aus drei Ecken die Abbildung Bild -> Schirm; ecken umreißen, was davon zu sehen ist, eine Spur größer, sonst blitzen Nähte
  const zieh = (p, q, r, ecken) => {
    const u1 = q[2] - p[2], v1 = q[3] - p[3], u2 = r[2] - p[2], v2 = r[3] - p[3], det = u1 * v2 - u2 * v1; if (Math.abs(det) < 1e-9) return;
    const ax = ((q[0] - p[0]) * v2 - (r[0] - p[0]) * v1) / det, ay = ((q[1] - p[1]) * v2 - (r[1] - p[1]) * v1) / det, bx = ((r[0] - p[0]) * u1 - (q[0] - p[0]) * u2) / det, by = ((r[1] - p[1]) * u1 - (q[1] - p[1]) * u2) / det;
    g.save(); g.beginPath(); ecken.forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.clip(); g.transform(ax, ay, bx, by, p[0] - ax * p[2] - bx * p[3], p[1] - ay * p[2] - by * p[3]);
    const hinten = p[5] > .5; g.drawImage(schatten ? riss(c) : gefaerbt(hinten && u.uZwei ? u.uUnten : c, [0, 1, 2].map(k => F[k] * min(1.12, p[4]) * (hinten && !u.uZwei ? [.93, .83, .7][k] : 1)), 700), 0, 0, 1, 1); g.restore();
  };
  for (let i = 0; i + 3 < n; i += 2) {
    const [p, q, r, s] = [0, 1, 2, 3].map(k => { const o = (i + k) * 8, h = d[o + 3]; return [d[o] + vx + hx * h, d[o + 1] + vy + hy * h, d[o + 4], d[o + 5], d[o + 6], d[o + 7]]; });
    if (Math.hypot(r[0] - p[0], r[1] - p[1]) < .05 && Math.hypot(s[0] - q[0], s[1] - q[1]) < .05) continue;
    // Läuft der Streifen schräg zu, teilen ihn Spalten: So bleibt der Rand glatt
    const schief = Math.hypot(p[0] + s[0] - q[0] - r[0], p[1] + s[1] - q[1] - r[1]), m = Math.max(1, min(9, Math.ceil(schief / 1.1))), auf = (a, b, t) => a.map((x, k) => k > 3 ? x : x + (b[k] - x) * t);
    for (let k = 0; k < m; k++) {
      const a = auf(p, q, k / m), b = auf(p, q, (k + 1) / m), c = auf(r, s, k / m), d = auf(r, s, (k + 1) / m), nx = c[0] - a[0], ny = c[1] - a[1], nl = Math.hypot(nx, ny) || 1, sx = nx / nl * breit, sy = ny / nl * breit, tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1, ux = tx / tl * .5, uy = ty / tl * .5;
      zieh(a, b, c, [[a[0] - sx - ux, a[1] - sy - uy], [b[0] - sx + ux, b[1] - sy + uy], [d[0] + sx + ux, d[1] + sy + uy], [c[0] + sx - ux, c[1] + sy - uy]]);
    }
  }
  g.restore(); g = wohin;
  if (einzeln) { g.save(); g.globalAlpha = schatten ? u.uSchatten : F[3]; g.drawImage(dunst.canvas, 0, 0, w / f, h / f); g.restore(); }
}

// ---------- Sterne, Staub, Büschel ----------
export function wolkeZeichnen(name, w, u) {
  const d = w.w; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = farbig(misch([.85, .9, 1], u.uMond, .45));
  for (let i = 0; i < d.length; i += 4) {
    let x, y, a, r;
    if (name === 'sterne') { x = d[i] * W + u.uO[0]; y = d[i + 1] * H + u.uO[1]; r = (1 + d[i + 2] ** 2 * 2.6) / 2; a = (.35 + .65 * d[i + 2]) * (.72 + .28 * Math.sin(u.uZeit * (.6 + d[i + 3] * 1.8) + d[i + 2] * 70)) * u.uStark; }
    else { const t = (d[i + 2] + u.uZeit * (.012 + d[i + 3] * .02)) % 1, mx = d[i], my = d[i + 1], s = 1 / (1 - my * u.uPer), n = u.uLicht.n, k = (min(n - 1, (my * .5 + .5) * n | 0) * n + min(n - 1, (mx * .5 + .5) * n | 0)) * 2; x = (u.uVon[0] + mx * u.uK) * (1 - t) + (u.uNach[0] + mx * u.uR * s) * t; y = (u.uVon[1] + my * u.uK) * (1 - t) + (u.uNach[1] + my * u.uR * u.uQ * s) * t; r = (1.4 + d[i + 3] * 2.6) / 2; a = u.uLicht.f[k] * u.uStark * Math.sin(t * PI) * .6; }
    if (a < .03) continue; g.globalAlpha = klemme(a); g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill();
  }
  g.restore();
}
export function bueschelZeichnen(w, u, von = 0, bis = w.n) {
  const d = w.w, c = gefaerbt(u.uB, misch([1, 1, 1], [.34, .42, .56], u.uDunkel).map(x => x * (1 + u.uRund * .5)), 2000), k = c.height, L = u.uLicht; g.save(); g.globalAlpha = klemme(u.uStark);
  for (let i = von * 8; i < bis * 8; i += 8) {
    const x = d[i], y = d[i + 1], s = 1 / (1 - y * u.uPer * u.uKipp), gr = d[i + 2] * u.uGr * s, X = u.uO[0] + x * u.uR * s, Y = u.uO[1] + y * u.uR * (1 + (u.uQ - 1) * u.uKipp) * s - (u.uZ + d[i + 6]) * u.uR * u.uKipp * s, h = gr * u.uKipp; if (gr < 2 || X < -gr || X > W + gr) continue;
    g.drawImage(c, d[i + 3] * k, 0, k, k, X - gr / 2, Y - h, gr, h);
    if (L && u.uLeucht > 0 && x * x + y * y < 1) { const a = L.f[(((y * .5 + .5) * L.n | 0) * L.n + ((x * .5 + .5) * L.n | 0)) * 2] * u.uLeucht; if (a > .1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .8; g.drawImage(u.uB, d[i + 3] * u.uB.height, 0, u.uB.height, u.uB.height, X - gr / 2, Y - h, gr, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = klemme(u.uStark); } }
  }
  g.restore();
}
