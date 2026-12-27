// Die Überlage: feine Linien und Zahlen über dem Papier, auf einer zweiten Leinwand.
import { A, $, klemme } from './kern.js';

const cv = $('ueber'), c = cv.getContext('2d'), { PI, sin, cos, max, min, abs } = Math; let leer = true;
export const SCHRIFT = 'Schnitt,Averia,Georgia,serif', ZEILE = 'Averia,Georgia,serif';
export function groesse() { cv.width = Math.round(A.W * A.P); cv.height = Math.round(A.H * A.P); leer = true; }
export function leeren() { if (!leer) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); leer = true; } }
const los = () => { leer = false; c.setTransform(A.P, 0, 0, A.P, 0, 0); c.globalAlpha = 1; c.setLineDash([]); c.shadowColor = 'transparent'; c.lineCap = c.lineJoin = 'round'; };

export function ring(x, y, r, a = 1, stark) {
  los(); c.globalAlpha = a; c.strokeStyle = 'rgba(255,246,224,.95)'; c.lineWidth = stark ? 5 : 3.4; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.strokeStyle = '#b8371c'; c.lineWidth = stark ? 2.4 : 1.6; c.stroke();
}
export function glanz(x, y, r, a) { // warmer Schein um eine Blüte, die gerade umkreist wird: Bernstein hebt sich von jedem Papier ab
  los(); const v = c.createRadialGradient(x, y, r * .7, x, y, r * 1.5); v.addColorStop(0, 'rgba(255,226,120,0)'); v.addColorStop(.3, 'rgba(255,214,92,.74)'); v.addColorStop(.5, 'rgba(255,182,56,.42)'); v.addColorStop(1, 'rgba(255,150,30,0)');
  c.globalAlpha = a; c.fillStyle = v; c.beginPath(); c.arc(x, y, r * 1.5, 0, 7); c.fill();
}
export function kringel(x, y, r, flach, a) { if (a <= 0 || r <= 0) return; los(); c.globalAlpha = a; c.strokeStyle = 'rgba(214,232,255,.9)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, y, r, r * flach, 0, 0, 7); c.stroke(); }
export const schildMass = () => A.W < 500 ? 9.5 : 12;
export function schild(x, y, n, f, auf = 1, mal = 1) { // Zahl auf rotem Papierpunkt
  los(); const e = auf < 1 ? auf * (1 + sin(auf * PI) * .35) : 1, r = schildMass() * mal * e; if (r < 1) return; c.shadowColor = 'rgba(30,8,4,.5)'; c.shadowBlur = 4 * A.P; c.shadowOffsetY = 1.5 * A.P;
  c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = '#fff'; c.font = `400 ${r * 1.55}px ${SCHRIFT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x, y + r * .06);
}
// Eine Hand aus Papier, die zeigt, wie es geht
const HAND = new Path2D('M-5 0C-6-4 6-4 5 0L6 20C10 17 14 18 15 21C19 19 23 21 23 25C27 24 30 27 30 31L29 46C28 56 22 62 12 62L6 62C-1 62-5 58-9 52L-20 35C-23 30-17 26-13 30L-6 37Z');
export function hand(x, y, druck) {
  los(); c.save(); c.translate(x, y + (druck ? 0 : -8)); c.rotate(-.28); c.shadowColor = 'rgba(6,8,16,.55)'; c.shadowBlur = (druck ? 6 : 14) * A.P; c.shadowOffsetY = (druck ? 3 : 12) * A.P;
  c.fillStyle = '#fff7e6'; c.fill(HAND); c.shadowColor = 'transparent'; c.strokeStyle = 'rgba(120,70,40,.35)'; c.lineWidth = 1.2; c.beginPath(); for (const [a, b] of [[6, 20], [15, 22], [23, 26]]) { c.moveTo(a, b); c.lineTo(a - 1, b + 13); } c.stroke(); c.restore();
  if (druck) { c.strokeStyle = 'rgba(255,247,230,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 15, 0, 7); c.stroke(); }
}
export function falzstrich(f, v, t) { // der Finger streicht den Falz glatt
  los(); const h = Math.sqrt(max(.05, 1 - f.d * f.d)), e = t * 1.35, m = c, X = u => v.x + (f.nx * f.d - f.ny * u) * v.s, Y = u => v.y + (f.ny * f.d + f.nx * u) * v.s, a = -h + 2 * h * klemme(e - .35), b = -h + 2 * h * klemme(e);
  const g = m.createLinearGradient(X(a), Y(a), X(b), Y(b)); g.addColorStop(0, 'rgba(255,250,235,0)'); g.addColorStop(1, 'rgba(255,250,235,.95)'); m.strokeStyle = g; m.lineWidth = 3.5; m.beginPath(); m.moveTo(X(a), Y(a)); m.lineTo(X(b), Y(b)); m.stroke();
}
export function schnittlinie(l, weg, schluss, a = 1) { // offener Schlitz mit heller Kante, vorn die Schere
  los(); c.globalAlpha = a; const linie = (dx, dy) => { c.beginPath(); l.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] + dx, p[1] + dy)); c.stroke(); };
  c.strokeStyle = 'rgba(255,253,244,.9)'; c.lineWidth = 3.4; linie(.9, 1.1); c.strokeStyle = '#2a1710'; c.lineWidth = 2.2; linie(0, 0);
  const s = l[0], e = l[l.length - 1]; if (schluss) { c.setLineDash([2, 7]); c.strokeStyle = 'rgba(110,50,24,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(...e); c.lineTo(...s); c.stroke(); c.setLineDash([]); }
  let n = l.length - 2; while (n > 0 && Math.hypot(l[n][0] - e[0], l[n][1] - e[1]) < 12) n--; const q = l[max(0, n)], w = Math.atan2(e[1] - q[1], e[0] - q[0]), auf = .1 + .22 * Math.abs(sin(weg / 26));
  c.save(); c.translate(...e); c.rotate(w); c.scale(1.6, 1.6); c.shadowColor = 'rgba(10,6,14,.55)'; c.shadowBlur = 9 * A.P; c.shadowOffsetY = 6 * A.P;
  for (const v of [-1, 1]) { c.save(); c.translate(-8, 0); c.rotate(v * auf); c.fillStyle = v > 0 ? '#c9d2dc' : '#eef2f6'; c.beginPath(); c.moveTo(22, 0); c.quadraticCurveTo(8, v * -5.5, -7, v * -3); c.lineTo(-7, v * 1.4); c.closePath(); c.fill(); c.strokeStyle = '#b8371c'; c.lineWidth = 3.6; c.beginPath(); c.ellipse(-16, v * 4.6, 8, 5.2, v * .42, 0, 7); c.stroke(); c.restore(); }
  c.shadowColor = 'transparent'; c.fillStyle = '#6b7683'; c.beginPath(); c.arc(-8, 0, 1.8, 0, 7); c.fill(); c.restore();
}
// Die Meldung sucht sich neben dem Schnitt einen Platz, an dem sie weder das Loch noch Blüten oder Bewohner verdeckt
function platzFuer(w, v, s, b, h) {
  const x0 = v.x + w.x0 * s, x1 = v.x + w.x1 * s, y0 = v.y + w.y0 * s, y1 = v.y + w.y1 * s, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, r = (w.rs || .05) * s, f = A.feld, l = f.x + 4, o = f.y - 16, re = f.x + f.w - 4, u = f.y + f.h + 4; let best = null;
  for (let k = 0; k < 24; k++) for (const d of [0, .5, 1, 1.6, 2.4, 3.4]) {
    const a = k / 24 * PI * 2 - PI / 2, kx = cos(a), ky = sin(a), weit = 12 + d * h, x = klemme(mx + kx * ((x1 - x0) / 2 + b / 2 + weit), l + b / 2, max(l + b / 2, re - b / 2)), y = klemme(my + ky * ((y1 - y0) / 2 + h / 2 + weit), o + h / 2, max(o + h / 2, u - h / 2));
    let p = Math.hypot(x - mx, y - my) / 260 + (ky > .3 ? .25 : 0); // lieber darüber, unten liegt der Finger
    if (x + b / 2 > x0 - 4 && x - b / 2 < x1 + 4 && y + h / 2 > y0 - 4 && y - h / 2 < y1 + 4) p += 6;
    for (const [q, z] of w.meiden || []) { const e = Math.hypot(max(0, abs(v.x + q * s - x) - b / 2), max(0, abs(v.y + z * s - y) - h / 2)); if (e < r) p += .5 + 1.5 * (1 - e / r); }
    if (!best || p < best.p) best = { p, x, y };
  }
  return best;
}
// Meldung neben dem Schnitt, nie darauf
export function wort(w, v, s, F) {
  los(); const auf = klemme(w.t / 180), ab = klemme(((w.zeile ? 2400 : 1700) - w.t) / 260), e = auf * (1 + sin(auf * PI) * .12), klein = min(A.W, A.H) < 500, gz = klein ? 27 : 38, gt = klein ? 16 : 20; c.textBaseline = 'middle'; c.textAlign = 'left';
  c.font = `400 ${gt}px ${SCHRIFT}`; const bt = c.measureText(w.text).width; c.font = `400 ${gz}px ${SCHRIFT}`; const bn = w.n ? c.measureText(w.n).width + 8 : 0; c.font = `700 ${klein ? 14 : 16}px ${ZEILE}`; const bz = w.zeile ? c.measureText(w.zeile).width : 0, hz = w.zeile ? (klein ? 17 : 21) : 0, b = max(bn + bt, bz) + 24, h = gz + (klein ? 8 : 14) + hz, m = -hz / 2;
  const { x, y } = w.platz ||= platzFuer(w, v, s, b, h); c.save(); c.globalAlpha = min(auf * 2, ab); c.translate(x, y - (1 - ab) * 14); c.scale(e, e); c.rotate(-.025);
  c.shadowColor = 'rgba(4,6,14,.6)'; c.shadowBlur = 12 * A.P; c.shadowOffsetY = 5 * A.P; c.fillStyle = w.schlecht ? '#4a1a1c' : B0(F); c.beginPath(); c.moveTo(-b / 2, -h / 2 + 2); c.lineTo(b / 2 - 1, -h / 2); c.lineTo(b / 2, h / 2 - 2); c.lineTo(-b / 2 + 2, h / 2); c.closePath(); c.fill(); c.shadowColor = 'transparent';
  c.fillStyle = w.schlecht ? '#ffb9a6' : F.l; c.font = `400 ${gz}px ${SCHRIFT}`; if (w.n) c.fillText(w.n, -b / 2 + 13, 1 + m); c.font = `400 ${gt}px ${SCHRIFT}`; c.fillText(w.text, -b / 2 + 13 + bn, 2 + m); if (w.zeile) { c.font = `700 ${klein ? 14 : 16}px ${ZEILE}`; c.fillStyle = w.schlecht ? '#ffd9cd' : '#fff6e0'; c.fillText(w.zeile, -b / 2 + 13, h / 2 - hz * .72); } c.restore();
}
const B0 = F => F.h[0];
// Ein Zettel an einer Blüte: Name und Wert, darunter ein Satz. Er steht darüber, und nur wenn dort kein Platz ist, darunter
export function auskunft(x, y, r, { titel, wert, zeile }, F, a) {
  los(); const klein = min(A.W, A.H) < 500, gt = klein ? 20 : 23, gz = klein ? 15 : 17, breit = klein ? 214 : 262, zh = gz * 1.26; c.font = `400 ${gz}px ${ZEILE}`; const l = ['']; for (const w of zeile.split(' ')) { const t = (l[l.length - 1] + ' ' + w).trim(); if (c.measureText(t).width > breit && l[l.length - 1]) l.push(w); else l[l.length - 1] = t; }
  const bz = max(...l.map(t => c.measureText(t).width)); c.font = `400 ${gt}px ${SCHRIFT}`; const bt = c.measureText(titel).width, bw = wert ? c.measureText(wert).width + 18 : 0, b = max(bz, bt + bw) + 28, h = gt * 1.25 + l.length * zh + 20, oben = y - r - h - 13 > 6, m = klemme(x, 8 + b / 2, max(8 + b / 2, A.W - 8 - b / 2)), o = oben ? y - r - h - 13 : y + r + 13;
  c.save(); c.globalAlpha = a; c.translate(0, (1 - a) * (oben ? 7 : -7)); c.shadowColor = 'rgba(4,6,14,.65)'; c.shadowBlur = 14 * A.P; c.shadowOffsetY = 5 * A.P; c.fillStyle = B0(F); c.beginPath(); const k = klemme(x, m - b / 2 + 14, m + b / 2 - 14), e = oben ? o + h - 1 : o + 1;
  c.moveTo(m - b / 2, o + 3); c.lineTo(m + b / 2 - 1, o); c.lineTo(m + b / 2, o + h - 3); c.lineTo(m - b / 2 + 2, o + h); c.closePath(); c.moveTo(k - 9, e); c.lineTo(k, oben ? e + 10 : e - 10); c.lineTo(k + 9, e); c.closePath(); c.fill(); c.shadowColor = 'transparent';
  c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#fff6e0'; c.fillText(titel, m - b / 2 + 14, o + 10 + gt * .62); c.textAlign = 'right'; c.fillStyle = F.l; if (wert) c.fillText(wert, m + b / 2 - 14, o + 10 + gt * .62); c.textAlign = 'left'; c.font = `400 ${gz}px ${ZEILE}`; c.fillStyle = 'rgba(255,246,224,.88)'; l.forEach((t, i) => c.fillText(t, m - b / 2 + 14, o + 10 + gt * 1.25 + zh * (i + .55))); c.restore();
}
export function text(t, x, y, g, f, a = 1) { // frei schwebend, mit dunklem Saum
  if (a <= 0) return; los(); c.globalAlpha = min(1, a); c.font = `400 ${g}px ${SCHRIFT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const b = c.measureText(t).width / 2 + 8, X = max(b, min(A.W - b, x));
  c.lineWidth = g * .22; c.strokeStyle = 'rgba(6,10,20,.75)'; c.strokeText(t, X, y); c.fillStyle = f; c.fillText(t, X, y);
}
// Der Mond hängt am Faden. h: seine Haken in Mondradien, w: um wie viel er gerade pendelt. Zwei Haken: der Faden teilt sich an einem Knoten
export function haengen(x0, x, y, r, w, h, a) {
  if (a <= 0) return; const ort = ([u, v]) => [x + (u * Math.cos(w) + v * Math.sin(w)) * r, y + (v * Math.cos(w) - u * Math.sin(w)) * r]; if (h.length < 2) return h[0] && faden(x0, -4, ...ort(h[0]), a);
  const k = ort([0, Math.min(-1.12, h[0][1] - .34, h[1][1] - .34)]); faden(x0, -4, ...k, a); c.strokeStyle = `rgba(255,240,214,${a})`; c.fillStyle = `rgba(255,240,214,${Math.min(1, a * 1.7)})`; c.lineWidth = 1.3;
  for (const p of h) { const [u, v] = ort(p); c.beginPath(); c.moveTo(...k); c.lineTo(u, v); c.stroke(); c.beginPath(); c.arc(u, v, 1.9, 0, 7); c.fill(); } c.beginPath(); c.arc(...k, 2.2, 0, 7); c.fill();
}
export function faden(x0, y0, x1, y1, a) { los(); const v = c.createLinearGradient(x0, y1 - min(y1 - y0, 90), x1, y1); v.addColorStop(0, 'rgba(255,240,214,0)'); v.addColorStop(1, `rgba(255,240,214,${a})`); c.strokeStyle = v; // verliert sich oben im Dunkel, wo die Zahl steht
  c.lineWidth = 1.3; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
void cos;
