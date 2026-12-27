// Alles, was wächst und wohnt: gezeichnet aus gefalteten Papierblättern.
// Ein Blütenblatt ist eine räumliche Kurve mit Breite. Dieselbe Blüte lässt sich dadurch
// von der Seite (im Land) und von oben (auf dem Papier) malen und Stück für Stück öffnen.
import { leinwand, misch, rauschen } from './malen.js';
import { gesichtVon } from './gesicht.js';

const TAU = Math.PI * 2, { sin, cos, min, max, hypot } = Math;

// ---------- Blätter im Raum ----------
const kamera = e => { const c = cos(e), s = sin(e); return (x, y, z) => [x, -y * c + z * s]; };
const FORM = { // Breite entlang des Blatts, t = 0 am Ansatz, 1 an der Spitze
  spitz: t => sin(Math.PI * t ** .72) ** .9 * (1 - .25 * t),
  rund: t => sin(Math.PI * min(1, t ** .62 * .97)) ** .62,
  herz: t => (t < .8 ? sin(Math.PI * .5 * (t / .8)) ** .9 : (1 - ((t - .8) / .2) ** 2) ** .5 * .92 + .06),
  schmal: t => (sin(Math.PI * t ** .55) * .9 + .1) * (1 - t ** 6),
  kelch: t => .35 + .65 * t ** .8 - max(0, t - .86) * 4.4,
  zunge: t => sin(Math.PI * t ** .5) ** .55
};
function blattRaum(g, K, o) { // o: a Richtung, l Länge, b Breite, u/v Neigung unten/oben, form, hohl, f1 außen, f2 innen
  const n = 9, mitte = [], links = [], rechts = [], ca = cos(o.a), sa = sin(o.a); let r = o.r || 0, h = o.h || 0, z = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = o.u + (o.v - o.u) * t ** 1.25, b = o.b * FORM[o.form](t);
    if (i) { r += sin(w) * o.l / n; h += cos(w) * o.l / n; }
    const hoch = (o.hohl ?? .25) * b, nx = -cos(w) * ca * hoch, ny = sin(w) * hoch, nz = -cos(w) * sa * hoch;
    mitte.push(K(r * ca, h, r * sa));
    links.push(K(r * ca - sa * b + nx, h + ny, r * sa + ca * b + nz));
    rechts.push(K(r * ca + sa * b + nx, h + ny, r * sa - ca * b + nz));
    z += r * sa;
  }
  const flaeche = (rand, hell) => {
    g.beginPath(); g.moveTo(...mitte[0]); for (const p of rand) g.lineTo(...p); for (let i = n; i > 0; i--) g.lineTo(...mitte[i]); g.closePath();
    const v = g.createLinearGradient(...mitte[0], ...mitte[n]); v.addColorStop(0, misch(o.f2, hell > 0 ? '#ffffff' : '#200a18', Math.abs(hell) * .8)); v.addColorStop(.42, misch(misch(o.f2, o.f1, .6), hell > 0 ? '#ffffff' : '#200a18', Math.abs(hell))); v.addColorStop(1, misch(o.f1, hell > 0 ? '#ffffff' : '#200a18', Math.abs(hell))); g.fillStyle = v;
  };
  g.save(); g.shadowColor = `rgba(10,6,20,${o.schatten ?? .45})`; g.shadowBlur = (o.weich ?? .05) * o.px; g.shadowOffsetY = .018 * o.px;
  g.beginPath(); g.moveTo(...mitte[0]); for (const p of links) g.lineTo(...p); for (let i = n; i > 0; i--) g.lineTo(...rechts[i]); g.closePath(); g.fillStyle = o.f1; g.fill(); g.restore();
  flaeche(links, .1); g.fill(); flaeche(rechts, -.17); g.fill();
  // Licht auf der Papierkante
  g.lineWidth = .013; g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); links.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke();
  g.lineWidth = .009; g.strokeStyle = 'rgba(40,10,20,.22)'; g.beginPath(); mitte.forEach((p, i) => i && g[i > 1 ? 'lineTo' : 'moveTo'](...p)); g.stroke();
}
// Eine Blüte aus Kränzen. offen 0..1
function bluete(g, K, kraenze, offen, px, dreh = 0) {
  const l = [];
  kraenze.forEach((k, nr) => {
    const auf = max(0, min(1, offen * 1.35 - nr * .16));
    for (let i = 0; i < k.n; i++) {
      const eigen = max(0, min(1, auf * 1.25 - (i * 7 % k.n) / k.n * .25)), q = eigen * eigen * (3 - 2 * eigen), a = dreh + (i + (k.versatz ?? (nr % 2) * .5)) * TAU / k.n;
      l.push({ ...k, a, u: k.zu[0] + (k.auf[0] - k.zu[0]) * q, v: k.zu[1] + (k.auf[1] - k.zu[1]) * q, b: k.b * (.62 + .38 * q), px, nr });
    }
  });
  // hinten zuerst, innere Kränze über äußeren
  l.sort((p, q) => (p.nr * .9 + sin(p.a) * .5) - (q.nr * .9 + sin(q.a) * .5)); for (const b of l) blattRaum(g, K, b);
}
const ZU = [.02, -.16];

// ---------- Die Nachtkerze: in jedem Land eine eigene Art ----------
const ART = [
  { form: 'spitz', n: 5, b: .19, auf: [.55, 1.62], innen: { form: 'spitz', b: .13, auf: [.3, 1.2] }, laub: 'lanze' },
  { form: 'rund', n: 6, b: .24, auf: [.35, 1.25], innen: { form: 'rund', b: .2, auf: [.1, .8] }, laub: 'schild' },
  { form: 'schmal', n: 9, b: .085, auf: [1.05, 1.62], innen: { form: 'schmal', b: .07, auf: [.8, 1.35] }, laub: 'feder' },
  { form: 'herz', n: 4, b: .31, auf: [.5, 1.35], innen: { form: 'herz', b: .2, auf: [.3, 1] }, laub: 'gezackt' },
  { form: 'kelch', n: 5, b: .2, auf: [.2, .75], innen: { form: 'spitz', b: .1, auf: [.1, .4] }, laub: 'lanze' },
  { form: 'zunge', n: 3, b: .25, auf: [.7, 2.0], innen: { form: 'spitz', b: .17, auf: [.05, .55] }, laub: 'schwert' },
  { form: 'schmal', n: 7, b: .12, auf: [.5, 2.05], innen: { form: 'schmal', b: .1, auf: [.25, 1.5] }, laub: 'schild' },
  { form: 'spitz', n: 6, b: .15, auf: [.9, 2.15], innen: { form: 'kelch', b: .17, auf: [.12, .5] }, laub: 'gezackt' }];
export const artVon = land => ART[gesichtVon(land).bluete];

function kraenzeFuer(A, lv, r, f1, f2) {
  const n = A.n + min(3, lv >> 1), l = [{ n, l: r, b: A.b * r * 2.4 * (A.n / n) ** .5, form: A.form, zu: ZU, auf: A.auf, f1, f2 }];
  if (lv >= 1) l.push({ n: max(3, n - 1), l: r * .74, b: A.innen.b * r * 2.4, form: A.innen.form, zu: ZU, auf: A.innen.auf, f1: misch(f1, f2, .45), f2: misch(f2, '#ffffff', .2) });
  if (lv >= 3) l.push({ n: max(3, n - 2), l: r * .5, b: A.innen.b * r * 1.9, form: A.innen.form, zu: ZU, auf: [A.innen.auf[0] * .6, A.innen.auf[1] * .7], f1: '#eda022', f2: '#fff0b4' }); // ab hier ist ihr Herz aus Gold, wie auf dem Papier
  return l;
}
function staub(g, K, r, offen, lv, f, px) { // Staubfäden, erst wenn die Blüte offen ist
  const q = max(0, (offen - .55) / .45); if (!q) return; const n = 5 + min(6, lv); g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const a = i * 2.4, s = .25 + (i % 3) * .13, p = K(cos(a) * r * s * .55 * q, r * (.42 + s * .4) * q, sin(a) * r * s * .55 * q); g.strokeStyle = 'rgba(255,245,210,.8)'; g.lineWidth = .014; g.beginPath(); g.moveTo(0, 0); g.lineTo(...p); g.stroke(); g.shadowColor = '#ffdf8a'; g.shadowBlur = .06 * px; g.fillStyle = '#fff4cf'; g.beginPath(); g.arc(...p, .022 + r * .02, 0, TAU); g.fill(); g.shadowBlur = 0; }
  g.restore();
}

// ---------- Laub ----------
function laubBlatt(g, art, x, y, l, w, f, px) { // eine Mittelrippe, zwei Papierhälften
  g.save(); g.translate(x, y); g.rotate(w);
  const rand = s => {
    g.beginPath(); g.moveTo(0, 0);
    if (art === 'schild') { g.bezierCurveTo(l * .1, s * l * .5, l * .75, s * l * .55, l, 0); }
    else if (art === 'schwert') { g.bezierCurveTo(l * .3, s * l * .13, l * .8, s * l * .12, l * 1.15, -l * .1); }
    else if (art === 'gezackt') { const n = 4; for (let i = 0; i < n; i++) { const a = (i + .55) / n, b = (i + 1) / n, h = sin(Math.PI * a ** .8) * l * .36; g.lineTo(l * a, s * h); g.lineTo(l * b * .96, s * h * .55); } g.lineTo(l, 0); }
    else if (art === 'feder') { const n = 5; for (let i = 0; i < n; i++) { const a = (i + 1) / (n + 1), h = sin(Math.PI * a ** .7) * l * .3; g.lineTo(l * (a - .06), s * l * .02); g.quadraticCurveTo(l * (a + .02), s * h * .7, l * (a + .13), s * h); g.quadraticCurveTo(l * (a + .1), s * h * .4, l * (a + .05), s * l * .02); } g.lineTo(l, 0); }
    else g.bezierCurveTo(l * .28, s * l * .27, l * .72, s * l * .22, l, 0);
    g.closePath();
  };
  g.shadowColor = 'rgba(4,8,16,.5)'; g.shadowBlur = .045 * px; g.shadowOffsetY = .015 * px; rand(1); g.fillStyle = misch(f, '#050a14', .22); g.fill(); g.shadowColor = 'transparent'; rand(-1); g.fillStyle = misch(f, '#ffffff', .1); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = .011; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .95, 0); g.stroke(); g.restore();
}
function stielZeichnen(g, x0, y0, cx, cy, x1, y1, b, f) {
  g.lineCap = 'round'; g.strokeStyle = misch(f, '#050a14', .3); g.lineWidth = b; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
  g.strokeStyle = misch(f, '#ffffff', .16); g.lineWidth = b * .38; g.beginPath(); g.moveTo(x0 - b * .2, y0); g.quadraticCurveTo(cx - b * .2, cy, x1 - b * .15, y1); g.stroke();
}
const aufStiel = (x0, y0, cx, cy, x1, y1, t) => [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1];

// ---------- Seitenansicht. Fußpunkt (0, .92), Bildkante ±1 ----------
export const wuchs = (art, lv) => art === 'b' ? 1 + min(6, lv) * .085 : art === 'k' ? 1.75 : 1;
function kerzeSeite(g, o) {
  const { lv, F, land, offen, ruht, v, px } = o, A = artVon(land), z = rauschen(v * 977 + lv * 31 + land), gr = misch(F.bh, '#081410', .18), [f1, f2] = F.f;
  const neig = (z() - .5) * .5, hoehe = .78 + min(5, lv) * .075 + z() * .1, r = .4 + min(5, lv) * .034, K = kamera(.68);
  // Wer ruht, lässt den Kopf hängen
  const kx = ruht ? neig + (neig < 0 ? -.3 : .3) : neig, ky = .92 - hoehe * (ruht ? .72 : 1), cx = -neig * .5, cy = .92 - hoehe * (ruht ? 1.02 : .55);
  const st = [0, .92, cx, cy, kx, ky];
  // Nebentriebe mit der Stufe
  const trieb = (t, w, l, blueht) => { const p = aufStiel(...st, t), q = [p[0] + cos(w) * l, p[1] + sin(w) * l]; stielZeichnen(g, ...p, p[0] + cos(w) * l * .7, p[1] + sin(w) * l * .15, ...q, .035, gr); g.save(); g.translate(...q); if (blueht) { bluete(g, K, kraenzeFuer(A, max(0, lv - 3), r * .52, f1, f2), ruht ? 0 : max(0, offen * 1.4 - .4), px, z() * 3); } else { g.rotate(w + 1.57); knospe(g, r * .5, f1, gr, px); } g.restore(); };
  if (lv >= 3) trieb(.5, z() > .5 ? -.75 : -2.4, .42, lv >= 4); if (lv >= 5) trieb(.36, z() > .5 ? -.95 : -2.2, .5, true);
  stielZeichnen(g, ...st, .052, gr);
  const laub = 2 + min(4, lv); for (let i = 0; i < laub; i++) { const t = .06 + i * .15, p = aufStiel(...st, t), s = (i + v) % 2 ? 1 : -1; laubBlatt(g, A.laub, ...p, (.5 - i * .045 + z() * .08) * (A.laub === 'schwert' ? 1.35 : 1), s > 0 ? -.32 - i * .13 - z() * .2 : Math.PI + .32 + i * .13 + z() * .2, i % 2 ? gr : misch(gr, F.bh, .5), px); }
  g.save(); g.translate(kx, ky); if (ruht) { g.rotate((neig < 0 ? -1 : 1) * 2.35); knospe(g, r * .86, misch(f1, F.b, .55), gr, px); g.restore(); return; }
  // Kelch hinter der Blüte
  for (const w of [-2.5, -.64, -1.57]) laubBlatt(g, 'lanze', 0, .035, r * .5, w + .04, gr, px);
  bluete(g, K, kraenzeFuer(A, lv, r, f1, f2), .13 + offen * .87, px, .3 + v); staub(g, K, r, offen, lv, f2, px); g.restore();
}
function knospe(g, r, f, gr, px) { // geschlossen, spitz nach oben, gedrehte Blätter
  const K = kamera(.25); for (const [a, s] of [[2.6, -.1], [.5, .1], [1.57, 0]]) blattRaum(g, K, { a, l: r * 1.25, b: r * .34, u: .34, v: -.42, form: 'zunge', f1: misch(f, '#ffffff', s + .1), f2: misch(f, gr, .5), px, schatten: .3 });
  for (const w of [-2.05, -1.1]) laubBlatt(g, 'lanze', 0, .02, r * .72, w, gr, px);
}

// ---------- Fuchs, der schläft (oder eben nicht mehr) ----------
function fuchs(g, o) {
  const fell = '#d2622f', dunkel = '#a9431c', hell = '#ffe9cf', tinte = '#2c140c', { px, wach } = o, S = (b, y = .02) => { g.shadowColor = 'rgba(8,4,12,.5)'; g.shadowBlur = b * px; g.shadowOffsetY = y * px; }, ohne = () => { g.shadowColor = 'transparent'; };
  const P = (f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach((q, i) => q.length === 2 ? g[i ? 'lineTo' : 'moveTo'](...q) : g.quadraticCurveTo(...q)); g.closePath(); g.fill(); };
  // Rücken als Bogen aus drei Papierlagen
  S(.08, .03); P(dunkel, [-.78, .34], [-.86, -.3, -.12, -.42], [.62, -.48, .84, .12], [.9, .5, .3, .56], [-.5, .62, -.78, .34]); ohne();
  P(fell, [-.7, .3], [-.76, -.24, -.1, -.36], [.5, -.4, .68, .02], [.3, -.12, .02, .1], [-.3, .4, -.7, .3]);
  P(misch(fell, '#ffffff', .12), [-.5, .02], [-.4, -.28, -.06, -.33], [.36, -.34, .56, -.06], [.2, -.22, -.1, -.1], [-.3, -.02, -.5, .02]);
  // Schweif legt sich um den Körper
  S(.06); P(fell, [.86, .02], [1.02, .42, .5, .68], [.0, .84, -.42, .62], [-.2, .5, .16, .46], [.6, .4, .86, .02]); ohne(); P(misch(fell, '#200', .18), [.86, .02], [1.02, .42, .5, .68], [.7, .4, .86, .02]);
  S(.03); P(hell, [-.42, .62], [-.2, .8, .02, .73], [-.08, .64, .0, .5], [-.24, .5, -.42, .62]); ohne();
  // Kopf
  g.save(); g.translate(-.34, wach ? -.02 : .22); if (wach) g.rotate(-.06);
  S(.06); P(dunkel, [-.36, -.18], [-.4, -.56], [-.1, -.3]); P(dunkel, [.36, -.18], [.4, -.56], [.1, -.3]); ohne(); P('#5b2413', [-.32, -.24], [-.35, -.46], [-.16, -.3]); P('#5b2413', [.32, -.24], [.35, -.46], [.16, -.3]);
  S(.05); P(fell, [-.4, -.16], [-.24, -.4, 0, -.38], [.24, -.4, .4, -.16], [.38, .1, 0, .34], [-.38, .1, -.4, -.16]); ohne();
  P(misch(fell, '#ffffff', .14), [-.4, -.16], [-.24, -.4, 0, -.38], [0, .34], [-.38, .1, -.4, -.16]);
  P(hell, [-.4, -.13], [-.2, -.04, -.07, .1], [0, .34], [-.3, .16, -.4, -.13]); P(misch(hell, '#c98', .25), [.4, -.13], [.2, -.04, .07, .1], [0, .34], [.3, .16, .4, -.13]);
  g.fillStyle = tinte; g.beginPath(); g.ellipse(0, .3, .055, .042, 0, 0, TAU); g.fill(); g.strokeStyle = tinte; g.lineWidth = .036; g.lineCap = 'round';
  for (const s of [-1, 1]) { g.beginPath(); if (wach) { g.fillStyle = '#ffd45e'; g.ellipse(s * .17, -.07, .06, .07, 0, 0, TAU); g.fill(); g.fillStyle = tinte; g.beginPath(); g.ellipse(s * .17, -.07, .022, .06, 0, 0, TAU); g.fill(); } else { g.arc(s * .18, -.09, .085, .35, 2.8); g.stroke(); } }
  g.restore();
}

// ---------- Übrige Bewohner, Seitenansicht ----------
function pilzSeite(g, o) {
  const { px } = o, z = rauschen(o.v + 3); for (const [x, y, r, s] of [[-.34, .44, .25, .1], [.44, .58, .17, -.06], [.08, .14, .38, .04]]) {
    g.save(); g.translate(x, 0); const fuss = .92 - z() * .03; g.shadowColor = 'rgba(0,10,20,.4)'; g.shadowBlur = .05 * px;
    const v = g.createLinearGradient(-r * .2, 0, r * .2, 0); v.addColorStop(0, '#f3fff9'); v.addColorStop(.5, '#cfeee3'); v.addColorStop(1, '#7fb9ae'); g.fillStyle = v; g.beginPath(); g.moveTo(s - r * .13, y); g.quadraticCurveTo(-r * .1, (y + fuss) / 2, -r * .22, fuss); g.lineTo(r * .22, fuss); g.quadraticCurveTo(r * .12, (y + fuss) / 2, s + r * .13, y); g.fill();
    g.translate(s, y); g.shadowColor = '#4ff0dc'; g.shadowBlur = .16 * px; const h = g.createLinearGradient(0, -r, 0, r * .3); h.addColorStop(0, '#7ff3e4'); h.addColorStop(.6, '#2fb3ab'); h.addColorStop(1, '#14777a'); g.fillStyle = h; g.beginPath(); g.moveTo(-r * 1.08, r * .1); g.bezierCurveTo(-r, -r * .95, r, -r * .95, r * 1.08, r * .1); g.quadraticCurveTo(0, -r * .16, -r * 1.08, r * .1); g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = '#0f5f66'; g.beginPath(); g.moveTo(-r * 1.08, r * .1); g.quadraticCurveTo(0, r * .34, r * 1.08, r * .1); g.quadraticCurveTo(0, -r * .16, -r * 1.08, r * .1); g.fill(); g.strokeStyle = 'rgba(190,255,245,.4)'; g.lineWidth = .012; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * r * .05, -.0); g.lineTo(i * r * .23, r * (.2 - Math.abs(i) * .022)); g.stroke(); }
    g.fillStyle = '#e8fffa'; for (const [a, b, c] of [[-.42, -.3, .13], [.1, -.5, .16], [.52, -.22, .1], [-.08, -.18, .07]]) { g.beginPath(); g.ellipse(a * r, b * r, c * r, c * r * .8, 0, 0, TAU); g.fill(); } g.restore();
  }
}
export const ZWILLING = ['#6fbdf5', '#c08cf0', '#68dcb4', '#f583b0', '#cfe05a'];
function zwillingSeite(g, o) {
  const { px, F, offen, ruht, st } = o, gr = misch(F.bh, '#081410', .18), f = ruht ? misch(ZWILLING[st], F.b, .55) : ZWILLING[st], K = kamera(.5);
  for (const s of [-1, 1]) { const x = s * .36, y = ruht ? .3 : .12; stielZeichnen(g, 0, .92, s * .02, .5, x, y, .045, gr); laubBlatt(g, 'schild', s * .05, .66, .36, s > 0 ? -.35 : Math.PI + .35, gr, px); g.save(); g.translate(x, y); if (ruht) { g.rotate(s * 2.2); knospe(g, .26, f, gr, px); } else bluete(g, K, [{ n: 4, l: .36, b: .17, form: 'herz', zu: ZU, auf: [.6, 1.5], f1: f, f2: '#ffffff' }, { n: 4, l: .2, b: .08, form: 'spitz', zu: ZU, auf: [.3, 1.1], f1: misch(f, '#ffffff', .5), f2: '#fff6d8' }], .13 + offen * .87, px, s); g.restore(); }
}
function koeniginSeite(g, o) {
  const { px, F, offen } = o, gr = misch(F.bh, '#081410', .15), K = kamera(.55), st = [0, .92, -.16, .6, .03, .26]; stielZeichnen(g, ...st, .06, gr);
  for (const [t, w, l] of [[.1, -.2, .62], [.16, Math.PI + .25, .6], [.42, -.55, .46], [.5, Math.PI + .6, .44]]) laubBlatt(g, 'gezackt', ...aufStiel(...st, t), l, w, gr, px);
  g.save(); g.translate(.03, .26); bluete(g, K, [{ n: 12, l: .72, b: .075, form: 'schmal', zu: ZU, auf: [1.15, 1.85], f1: '#8b4fb4', f2: '#d9b2f5' }, { n: 11, l: .62, b: .1, form: 'spitz', zu: ZU, auf: [.8, 1.45], f1: '#e6c9ff', f2: '#ffffff' }, { n: 8, l: .46, b: .1, form: 'spitz', zu: ZU, auf: [.4, .95], f1: '#ffffff', f2: '#fff1cf' }], .1 + offen * .9, px, .2); staub(g, K, .5, offen, 6, '#fff', px); g.restore();
}
function falterSeite(g, o) { // Flügel: offen 0..1 klappt sie zu
  const { px } = o, q = .35 + .65 * o.offen; g.save(); g.translate(0, .22); g.rotate(-.16); falter(g, px, q, ['#5f78ad', '#93aad6', '#f7f1ff']); g.restore();
}
function falter(g, px, q, [f1, f2, f3]) {
  for (const s of [-1, 1]) {
    g.save(); g.scale(s * q, 1); g.shadowColor = 'rgba(6,8,26,.5)'; g.shadowBlur = .06 * px; g.shadowOffsetY = .02 * px;
    g.fillStyle = f2; g.beginPath(); g.moveTo(.03, .06); g.bezierCurveTo(.4, .02, .8, .2, .6, .58); g.quadraticCurveTo(.5, .52, .44, .72); g.quadraticCurveTo(.2, .7, .03, .2); g.fill();
    const v = g.createLinearGradient(.05, 0, .9, -.5); v.addColorStop(0, f1); v.addColorStop(1, f2); g.fillStyle = v; g.beginPath(); g.moveTo(.02, -.12); g.bezierCurveTo(.2, -.62, .7, -.86, .98, -.68); g.quadraticCurveTo(.88, -.42, .84, -.12); g.bezierCurveTo(.6, .12, .3, .12, .02, .08); g.fill(); g.shadowColor = 'transparent';
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = .016; for (const [x, y] of [[.86, -.6], [.78, -.32], [.66, -.06]]) { g.beginPath(); g.moveTo(.04, -.03); g.quadraticCurveTo(x * .5, y * .6, x, y); g.stroke(); }
    g.fillStyle = f3; g.beginPath(); g.arc(.6, -.4, .12, 0, TAU); g.fill(); g.fillStyle = '#26305a'; g.beginPath(); g.arc(.6, -.4, .065, 0, TAU); g.fill(); g.fillStyle = f3; g.beginPath(); g.arc(.42, .38, .06, 0, TAU); g.fill(); g.restore();
  }
  g.fillStyle = '#2a2436'; g.beginPath(); g.ellipse(0, .04, .055, .32, 0, 0, TAU); g.fill(); g.strokeStyle = '#2a2436'; g.lineWidth = .025; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * .02, -.24); g.quadraticCurveTo(s * .08, -.5, s * .24, -.56); g.stroke(); }
}
function zaehlSeite(g, o) {
  const { px, F, offen, ruht } = o, gr = misch(F.bh, '#081410', .18), K = kamera(.75), f = ruht ? misch('#3f8fc4', F.b, .5) : '#3f8fc4', st = [0, .92, .1, .55, -.02, .12]; stielZeichnen(g, ...st, .05, gr); for (const [t, w] of [[.15, -.3], [.3, Math.PI + .4]]) laubBlatt(g, 'lanze', ...aufStiel(...st, t), .42, w, gr, px);
  g.save(); g.translate(-.02, .12); bluete(g, K, [{ n: 8, l: .5, b: .14, form: 'zunge', zu: ZU, auf: [1.1, 1.6], f1: f, f2: '#a9d8f2' }], ruht ? .1 : .3 + offen * .7, px); g.fillStyle = '#123a58'; g.beginPath(); g.ellipse(0, -.02, .17, .14, 0, 0, TAU); g.fill(); g.restore();
}
function gluehSeite(g, o) { const { px } = o; for (const [x, y, r] of [[0, 0, .1], [-.46, -.18, .07], [.43, -.32, .08], [.3, .26, .06], [-.28, .36, .06]]) { g.shadowColor = '#ffd84a'; g.shadowBlur = .3 * px; g.fillStyle = '#fff7c4'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x, y, r * .7, 0, TAU); g.fill(); } } }

// ---------- Gäste in besonderen Nächten ----------
const flaechen = (g, px, l, tiefe = .05) => { // gefaltetes Papier: jede Fläche fängt das Licht anders
  g.save(); g.shadowColor = 'rgba(8,8,24,.55)'; g.shadowBlur = tiefe * px; g.shadowOffsetY = .02 * px; const weg = p => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); };
  for (const [f, ...p] of l) { weg(p); g.fillStyle = f; g.fill(); } g.restore();
  for (const [f, ...p] of l) { weg(p); g.fillStyle = f; g.fill(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = .012; g.stroke(); }
};
function sternForm(g, px, r, schein) { // zehn Flächen, abwechselnd im Licht und im Schatten
  const P = i => { const q = i % 2 ? r * .47 : r, a = (i - 2.5) * Math.PI / 5; return [cos(a) * q, sin(a) * q]; }, rund = Array.from({ length: 10 }, (_, i) => P(i));
  g.save(); g.lineJoin = 'round'; g.shadowColor = schein ? '#ffd76a' : 'rgba(30,12,4,.6)'; g.shadowBlur = (schein ? .34 : .08) * px; g.beginPath(); rund.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); g.fillStyle = '#7a4a08'; g.strokeStyle = '#7a4a08'; g.lineWidth = r * .13; for (let i = 0; i < (schein ? 2 : 1); i++) { g.stroke(); g.fill(); } g.restore();
  for (let i = 0; i < 10; i++) { const hell = i % 2 === 0; g.fillStyle = hell ? ['#ffe89a', '#ffdf7d', '#fff3bf', '#ffd766', '#fff0b0'][i >> 1] : ['#e0a01f', '#c98412', '#f0b737', '#b9740c', '#e8ab2b'][i >> 1]; g.beginPath(); g.moveTo(0, 0); g.lineTo(...P(i)); g.lineTo(...P((i + 1) % 10)); g.closePath(); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = .008; g.stroke(); }
}
function sternSeite(g, o) { g.save(); g.translate(0, .36); g.rotate(-.2); sternForm(g, o.px, .52, true); g.restore(); }
// Kranich aus einem Blatt gefaltet. q: Flügel, 0 hängend bis 1 ganz oben
const KRANICH = ['#ffffff', '#dfe6f6', '#aab9dc', '#7e90c0', '#d8432f'];
export function kranichForm(g, px, q, [w, h, m, d, rot] = KRANICH) {
  const y = .42 - q * 1.18, y2 = .36 - q * .98;
  flaechen(g, px, [[d, [-.02, .3], [.34, y2 - .02], [.42, .36]], [m, [.34, y2 - .02], [.42, .36], [.52, .3]]]); // hinterer Flügel
  flaechen(g, px, [[m, [.2, .34], [.98, -.12], [.34, .5]], [h, [.2, .34], [.98, -.12], [.12, .3]], [m, [-.2, .36], [-.62, -.3], [-.12, .56]], [w, [-.2, .36], [-.62, -.3], [-.02, .32]], [rot, [-.62, -.3], [-.98, -.06], [-.56, -.17]], [h, [-.26, .4], [.06, .74], [.42, .42], [.08, .3]], [m, [.06, .74], [.42, .42], [.08, .42]]]);
  flaechen(g, px, [[w, [-.16, .34], [-.12, y], [.16, .44]], [h, [-.12, y], [.16, .44], [.34, .34]]], .09); // vorderer Flügel
}
function kranichSeite(g, o) { g.save(); g.translate(0, .22); g.scale(.92, .92); kranichForm(g, o.px, o.offen); g.restore(); }

// Ein Herz aus gefächertem Goldpapier: jede Falte fängt das Licht anders
function goldherz(g, q, weiss, dreh) {
  g.fillStyle = '#5e2a08'; g.beginPath(); g.arc(0, 0, q + .065, 0, TAU); g.fill(); const n = 18;
  for (let i = 0; i < n; i++) { const w = dreh + i * TAU / n, licht = .5 - .5 * sin(w + .7); g.fillStyle = misch(misch(weiss ? '#ffdf73' : '#f2a91c', '#fff6cf', licht * .55), '#a85a08', i % 2 ? .34 : 0); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, q, w, w + TAU / n + .02); g.closePath(); g.fill(); }
  const h = g.createRadialGradient(0, 0, 0, 0, 0, q * .62); h.addColorStop(0, '#fffdf0'); h.addColorStop(weiss ? .6 : .25, weiss ? '#fffbe2' : '#ffeeaa'); h.addColorStop(1, 'rgba(255,220,110,0)'); g.fillStyle = h; g.beginPath(); g.arc(0, 0, q, 0, TAU); g.fill();
}
// ---------- Draufsicht: Zeichen auf dem Papier, kräftig und klar unterscheidbar ----------
function oben(g, art, o) {
  const { F, land, lv, ruht, px, v } = o, K = kamera(Math.PI / 2), tinte = '#3b2a20', satt = F.t || misch(F.f[0], '#7a1f0a', .3), innen = misch(F.f[1], '#ffffff', .15);
  if (art === 'b') {
    const A = artVon(land); if (ruht) { // zusammengefaltet, in sich gedreht
      const f = misch(satt, '#8a7a66', .52), n = 5; for (let i = 0; i < n; i++) laubBlatt(g, 'lanze', 0, 0, .56, i * TAU / n + .3, '#8b8f74', px);
      for (let i = 0; i < n; i++) { g.save(); g.rotate(i * TAU / n); g.fillStyle = misch(f, i % 2 ? '#ffffff' : '#4a3020', .16); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(.02, -.4, .36, -.2); g.quadraticCurveTo(.3, .1, 0, 0); g.fill(); g.restore(); } return;
    }
    // Was sie wert ist, sieht man ihr an: jung steckt sie noch im Laub, dann füllt sie es aus, dann bekommt sie ein goldenes Herz, zuletzt eine goldene Krone
    const dreh = .3 + v * .37, gruen = misch('#5d7a45', F.bh, .25), kr = kraenzeFuer(A, min(2, lv), .94, satt, innen).map((k, i) => ({ ...k, l: k.l * (i ? 1 : 1.06), auf: [1.35, i ? 1.35 : 1.62], b: k.b * 1.12 }));
    if (lv < 2) { for (let i = 0; i < 6; i++) laubBlatt(g, lv ? 'lanze' : 'schild', 0, 0, .95, dreh + .2 + i * TAU / 6, i % 2 ? gruen : misch(gruen, '#ffffff', .14), px); g.save(); g.scale(lv ? .77 : .62, lv ? .77 : .62); }
    bluete(g, K, kr, 1, px, dreh); if (lv < 2) g.restore();
    if (lv >= 4) { const l = lv > 4 ? .82 : .58; g.fillStyle = 'rgba(92,38,8,.55)'; g.beginPath(); for (let i = 0; i < 16; i++) { const w = dreh + i * TAU / 16, r = i % 2 ? l * .62 : l + .05; g[i ? 'lineTo' : 'moveTo'](cos(w) * r, sin(w) * r); } g.closePath(); g.fill(); bluete(g, K, [{ n: 8, l, b: l * .3, form: 'spitz', versatz: 0, zu: ZU, auf: [1.4, 1.55], f1: '#e8930f', f2: '#ffe27a' }], 1, px, dreh); }
    if (lv >= 2) goldherz(g, [.13, .27, .27][lv - 2] || .3, lv > 4, dreh);
    else { const q = lv ? .12 : .1; g.fillStyle = tinte; g.beginPath(); g.arc(0, 0, q, 0, TAU); g.fill(); g.fillStyle = innen; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(cos(i * 1.047) * q * .84, sin(i * 1.047) * q * .84, .032, 0, TAU); g.fill(); } }
  }
  if (art === 's') { g.translate(0, -.08); fuchs(g, { px, wach: o.wach }); }
  if (art === 'z') { const f = misch(ZWILLING[o.st], '#20305a', .34); g.globalAlpha = ruht ? .45 : 1; g.strokeStyle = f; g.lineWidth = .1; g.lineCap = 'round'; g.beginPath(); g.arc(0, -.12, .62, .75, 2.4); g.stroke(); for (const s of [-1, 1]) { g.save(); g.translate(s * .42, -.1); bluete(g, K, [{ n: 4, l: .5, b: .24, form: 'herz', zu: ZU, auf: [1.3, 1.6], f1: f, f2: '#ffffff' }], ruht ? .3 : 1, px, .785); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, .09, 0, TAU); g.fill(); g.restore(); } }
  if (art === 'p') { g.shadowColor = 'rgba(10,40,50,.5)'; g.shadowBlur = .08 * px; const v = g.createRadialGradient(-.2, -.25, .05, 0, 0, .75); v.addColorStop(0, '#3fc4bb'); v.addColorStop(1, '#0d6a72'); g.fillStyle = v; g.beginPath(); g.arc(0, 0, .72, 0, TAU); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = '#d5fff6'; for (const [x, y, r] of [[-.25, -.2, .17], [.3, -.1, .13], [0, .32, .15], [-.4, .24, .08], [.18, -.45, .08]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }
  if (art === 'g') { for (const [x, y, r] of [[0, 0, .24], [-.5, -.25, .15], [.45, -.4, .16], [.38, .42, .14], [-.34, .5, .13]]) { const v = g.createRadialGradient(x, y, 0, x, y, r * 2.1); v.addColorStop(0, '#f2b705'); v.addColorStop(1, '#f2b70500'); g.fillStyle = v; g.beginPath(); g.arc(x, y, r * 2.1, 0, TAU); g.fill(); g.fillStyle = '#c98a00'; g.beginPath(); g.arc(x, y, r * .82, 0, TAU); g.fill(); g.fillStyle = '#fff0a8'; g.beginPath(); g.arc(x, y, r * .5, 0, TAU); g.fill(); } }
  if (art === 'x') sternForm(g, px, .92);
  if (art === 'v') { g.translate(.02, .16); g.scale(.98, .98); kranichForm(g, px, .86, ['#8fa9dd', '#6f8ccb', '#4a65a8', '#344a86', '#c8321e']); }
  if (art === 'f') falter(g, px, 1, ['#46597f', '#7288b3', '#fff3cf']);
  if (art === 'u') { g.globalAlpha = ruht ? .45 : 1; bluete(g, K, [{ n: 8, l: .95, b: .26, form: 'zunge', zu: ZU, auf: [1.4, 1.6], f1: '#25628c', f2: '#8cc4e6' }], 1, px); g.fillStyle = '#143a57'; g.beginPath(); g.arc(0, 0, .42, 0, TAU); g.fill(); }
  if (art === 'k') { bluete(g, K, [{ n: 12, l: 1, b: .13, form: 'spitz', zu: ZU, auf: [1.4, 1.6], f1: '#6f3392', f2: '#c79be6' }, { n: 10, l: .74, b: .13, form: 'spitz', zu: ZU, auf: [1.3, 1.5], f1: '#e9d2ff', f2: '#ffffff' }], 1, px); g.fillStyle = '#3d1c52'; g.beginPath(); g.arc(0, 0, .36, 0, TAU); g.fill(); }
}

// ---------- Vorrat ----------
const vorrat = new Map(); export const STUFEN = 9; // Bilder je Öffnung
export let raeumen = () => {}; export const beiRaeumen = f => { raeumen = f; };
// p: Pflanze aus dem Spielstand. sicht 'seite' oder 'oben'. offen 0..1
export function pflanzenBild(p, F, land, groesse, sicht, offen = 0, mehr = {}) {
  const q = max(32, Math.ceil(groesse / 24) * 24), i = Math.round(max(0, min(1, offen)) * (STUFEN - 1)), v = p.art === 'b' || sicht === 'seite' && p.art === 'z' ? p.id % 4 : 0, lv = p.art === 'b' ? min(6, p.lv) : 0, ruht = p.ruht > 0, st = p.art === 'z' ? (p.paar || 0) % 5 : 0;
  const k = [p.art, lv, ruht ? 1 : 0, st, v, i, q, sicht, F.f[0], gesichtVon(land).bluete, mehr.wach ? 1 : 0].join('|'); let c = vorrat.get(k); if (c) return c;
  if (vorrat.size > 420) { raeumen([...vorrat.values()]); vorrat.clear(); }
  c = leinwand(q, q); const g = c.getContext('2d'); g.translate(q / 2, q / 2); g.scale(q / 2, q / 2); g.lineJoin = 'round'; const o = { F, land, lv, ruht, st, v, px: q / 2, offen: i / (STUFEN - 1), wach: mehr.wach };
  if (sicht === 'oben') { g.scale(.94, .94); oben(g, p.art, o); } else if (p.art === 's') { g.translate(0, .42); g.scale(.86, .74); fuchs(g, o); } else ({ b: kerzeSeite, p: pilzSeite, z: zwillingSeite, k: koeniginSeite, f: falterSeite, u: zaehlSeite, g: gluehSeite, x: sternSeite, v: kranichSeite })[p.art](g, o);
  vorrat.set(k, c); return c;
}
// Wie weit eine Art von oben gesehen reicht, gemessen am fertigen Bild (Anteil der halben Bildbreite)
const reicht = {};
function umfang(p, land) {
  const lv = p.art === 'b' ? min(6, p.lv) : 0, k = p.art + lv + '|' + (p.art === 'b' ? gesichtVon(land).bluete : 0); if (reicht[k]) return reicht[k];
  const n = 96, c = leinwand(n, n), g = c.getContext('2d', { willReadFrequently: true }); g.translate(n / 2, n / 2); g.scale(n / 2 * .94, n / 2 * .94); g.lineJoin = 'round'; oben(g, p.art, { F: { b: '#222222', bh: '#444444', f: ['#ffffff', '#ffffff'], h: ['#000000', '#222222'], l: '#ffffff' }, land, lv, ruht: false, st: 0, v: 0, px: n / 2, offen: 1 });
  const d = g.getImageData(0, 0, n, n).data, r = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 128) r.push(hypot(x + .5 - n / 2, y + .5 - n / 2)); r.sort((a, b) => a - b); return reicht[k] = max(.4, (r[r.length * .97 | 0] || n / 2) / (n / 2));
}
// Bildbreite, mit der eine Pflanze auf dem Papier genau so groß ist wie die Fläche, die im Licht stehen muss. r: Trefferradius in Punkten
export const obenGroesse = (p, land, r) => max(13, 2 * r * (.93 + .012 * min(6, p.lv || 0)) / umfang(p, land));
export { laubBlatt, kamera, bluete, kraenzeFuer };
