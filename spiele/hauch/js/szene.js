// Räume und Menschen: alles gezeichnet, nichts geladen. Werkstatt, Stube, Baum, Flammen, Schattenrisse.
import { zufall, klemm, streu } from './zufall.js';
export const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const T2 = Math.PI * 2;
function schein(x, cx, cy, r, stops, sy = 1) { x.save(); x.translate(cx, cy); x.scale(1, sy); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); for (const [a, f] of stops) g.addColorStop(a, f); x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore(); }
function korn(x, w, h, a, z) { const k = leinwand(160, 160), q = k.getContext('2d'), d = q.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { const v = z() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = a * 255; } q.putImageData(d, 0, 0); x.save(); x.globalCompositeOperation = 'overlay'; x.fillStyle = x.createPattern(k, 'repeat'); x.fillRect(0, 0, w, h); x.restore(); }
function bretter(x, X, Y, w, h, n, farbe, z, quer) { // Holz mit Maserung
  for (let i = 0; i < n; i++) {
    const a = quer ? X : X + w * i / n, b = quer ? Y + h * i / n : Y, bw = quer ? w : w / n + 1, bh = quer ? h / n + 1 : h, l = z.zwischen(-5, 5);
    x.fillStyle = `hsl(${farbe[0] + z.zwischen(-3, 3)} ${farbe[1]}% ${farbe[2] + l * .35}%)`; x.fillRect(a, b, bw, bh); x.save(); x.beginPath(); x.rect(a, b, bw, bh); x.clip(); x.lineWidth = 1;
    for (let k = 0; k < 9; k++) { x.strokeStyle = `rgba(${z() < .5 ? '0,0,0' : '255,190,120'},${z.zwischen(.02, .09)})`; x.beginPath(); const o = z(), am = z.zwischen(1, 5); for (let t = 0; t <= 1.001; t += .06) { const q = Math.sin(t * 7 + o * 9) * am; quer ? x.lineTo(a + t * bw, b + bh * (k + o) / 9 + q * .3) : x.lineTo(a + bw * (k + o) / 9 + q * .5, b + t * bh); } x.stroke(); }
    x.restore(); x.fillStyle = 'rgba(0,0,0,.5)'; quer ? x.fillRect(a, b, bw, 1.2) : x.fillRect(a, b, 1.2, bh); x.fillStyle = 'rgba(255,200,140,.05)'; quer ? x.fillRect(a, b + 1.5, bw, 1) : x.fillRect(a + 1.5, b, 1, bh);
  }
}
/** Sprossenfenster mit Blick aufs verschneite Dorf */
export function fenster(x, X, Y, w, h, z) {
  x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, '#0a1430'); g.addColorStop(.6, '#1f3763'); g.addColorStop(1, '#3f5c8a'); x.fillStyle = g; x.fillRect(X, Y, w, h);
  x.fillStyle = '#dfe9ff'; for (let i = 0; i < 26; i++) { x.globalAlpha = z.zwischen(.2, .8); x.fillRect(X + z() * w, Y + z() * h * .5, 1.3, 1.3); } x.globalAlpha = 1;
  for (const [y, f, n] of [[.62, '#27406b', 3], [.74, '#16264a', 5]]) { x.fillStyle = f; x.beginPath(); x.moveTo(X, Y + h); for (let i = 0; i <= 12; i++) x.lineTo(X + w * i / 12, Y + h * (y + .05 * Math.sin(i * 1.3 + n))); x.lineTo(X + w, Y + h); x.fill(); }
  for (let i = 0; i < 4; i++) { const hx = X + w * (.03 + i * .26 + z() * .05), hw = w * .19, hy = Y + h * z.zwischen(.72, .8), dh = h * .11; x.fillStyle = '#0c1630'; x.fillRect(hx, hy, hw, h); x.fillStyle = '#cddcf5'; x.beginPath(); x.moveTo(hx - hw * .12, hy); x.lineTo(hx + hw / 2, hy - dh); x.lineTo(hx + hw * 1.12, hy); x.fill(); for (let k = 0; k < 2; k++) if (z() < .75) { const fx = hx + hw * (.2 + k * .38), fy = hy + h * .05; schein(x, fx + 2, fy + 3, w * .09, [[0, 'rgba(255,190,90,.7)'], [1, 'rgba(255,160,60,0)']]); x.fillStyle = '#ffd890'; x.fillRect(fx, fy, hw * .2, h * .05); } }
  x.fillStyle = '#b9cbea'; x.beginPath(); x.moveTo(X, Y + h); x.lineTo(X, Y + h * .93); x.quadraticCurveTo(X + w * .5, Y + h * .88, X + w, Y + h * .95); x.lineTo(X + w, Y + h); x.fill();
  for (const [cx, cy] of [[0, 1], [1, 1], [0, 0], [1, 0]]) schein(x, X + cx * w, Y + cy * h, w * .42, [[0, 'rgba(220,235,255,.55)'], [.5, 'rgba(200,220,255,.18)'], [1, 'rgba(200,220,255,0)']]);
  x.restore();
}
export function rahmen(x, X, Y, w, h) {
  const b = Math.max(5, w * .055); x.fillStyle = '#3a2413'; x.fillRect(X - b, Y - b, w + 2 * b, b); x.fillRect(X - b, Y + h, w + 2 * b, b); x.fillRect(X - b, Y, b, h); x.fillRect(X + w, Y, b, h); x.fillRect(X + w / 2 - b * .3, Y, b * .6, h); x.fillRect(X, Y + h * .42 - b * .3, w, b * .6);
  x.fillStyle = 'rgba(255,205,140,.20)'; x.fillRect(X - b, Y - b, w + 2 * b, 1.5); x.fillRect(X + w, Y, 1.5, h); x.fillStyle = 'rgba(150,190,255,.3)'; x.fillRect(X + w / 2 + b * .3, Y, 1.2, h); x.fillRect(X, Y + h * .42 + b * .3, w, 1.2);
  x.fillStyle = '#4a2f1a'; x.fillRect(X - b * 1.8, Y + h + b, w + b * 3.6, b * .9); x.fillStyle = 'rgba(255,210,150,.25)'; x.fillRect(X - b * 1.8, Y + h + b, w + b * 3.6, 1.5);
}
export function werkstatt(w, h, a, dunkel) { // a: {tisch: y der Tischkante}
  const c = leinwand(w, h), x = c.getContext('2d'), z = zufall(41); bretter(x, 0, 0, w, h, Math.ceil(w / 74), [22, 34, 11.5], z);
  const quer = w > h, fw = quer ? Math.min(w * .19, h * .42) : w * .30, fh = fw * 1.25, fx = quer ? w * .07 : w * .08, fy = quer ? h * .10 : Math.max(86, h * .115); const f = [fx, fy, fw, Math.min(fh, a.tisch * .5)];
  fenster(x, ...f, z); rahmen(x, ...f); schein(x, fx + fw / 2, fy + f[3], fw * 1.5, [[0, 'rgba(110,150,230,.20)'], [1, 'rgba(110,150,230,0)']]);
  // Regal mit Gläsern, Farbtöpfen und halbfertigem Schmuck
  const rx = quer ? w * .60 : w * .50, rw = quer ? w * .34 : w * .46;
  for (const ry of quer ? [h * .20, h * .37] : [f[1] + f[3] * .42, f[1] + f[3] * .98]) {
    x.fillStyle = 'rgba(0,0,0,.42)'; x.fillRect(rx + 5, ry + 8, rw, 12); let p = rx + 8;
    while (p < rx + rw - 20) { const gw = z.zwischen(12, 24) * Math.min(1.5, Math.max(.8, h / 800)), gh = gw * z.zwischen(1, 1.9), hu = z.aus([8, 38, 130, 215, 28]), art = z(); x.save(); x.translate(p, ry);
      if (art < .55) { x.fillStyle = `hsl(${hu} 45% 17%)`; x.beginPath(); x.roundRect(0, -gh, gw, gh, 3); x.fill(); x.fillStyle = `hsl(${hu} 60% 28% / .8)`; x.fillRect(2, -gh * .6, gw - 4, gh * .55); x.fillStyle = 'rgba(255,230,190,.28)'; x.fillRect(gw * .2, -gh * .9, 2, gh * .75); x.fillStyle = '#5b3c20'; x.fillRect(1, -gh - 3, gw - 2, 5); }
      else if (art < .8) { const g = x.createRadialGradient(gw * .65, -gw * .7, 1, gw / 2, -gw / 2, gw * .6); g.addColorStop(0, '#ffe2ae'); g.addColorStop(.25, `hsl(${hu} 60% 34%)`); g.addColorStop(1, `hsl(${hu} 60% 8%)`); x.fillStyle = g; x.beginPath(); x.arc(gw / 2, -gw / 2, gw / 2, 0, T2); x.fill(); }
      else { x.strokeStyle = 'rgba(190,220,215,.28)'; x.lineWidth = 2.4; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(4 + k * 4, 0); x.lineTo(1 + k * 6, -gh * 1.5); x.stroke(); } x.fillStyle = '#2d1b0e'; x.fillRect(0, -gh * .6, gw, gh * .6); }
      x.restore(); p += gw + z.zwischen(4, 13); }
    x.fillStyle = '#4a2d17'; x.fillRect(rx, ry, rw, 8); x.fillStyle = 'rgba(255,205,140,.3)'; x.fillRect(rx, ry, rw, 1.5);
  }
  // Tisch
  const ty = a.tisch; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, ty - 14, w, 16); bretter(x, 0, ty, w, h - ty, Math.max(3, Math.round((h - ty) / 58)), [23, 42, 15], z, true); x.fillStyle = 'rgba(255,205,140,.35)'; x.fillRect(0, ty, w, 2); const g = x.createLinearGradient(0, ty, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.62)'); x.fillStyle = g; x.fillRect(0, ty, w, h - ty);
  // Lampenlicht von oben rechts, Vignette
  x.globalCompositeOperation = 'soft-light'; schein(x, w * .78, h * .02, Math.max(w, h) * .75, [[0, 'rgba(255,205,130,.95)'], [.5, 'rgba(255,160,80,.35)'], [1, 'rgba(0,0,0,0)']]); x.globalCompositeOperation = 'source-over';
  schein(x, w * .5, h * .42, Math.max(w, h) * .85, [[0, 'rgba(0,0,0,0)'], [.5, 'rgba(0,0,0,.12)'], [1, 'rgba(0,0,0,.8)']]); if (dunkel) { x.fillStyle = 'rgba(2,3,8,.80)'; x.fillRect(0, 0, w, h); }
  korn(x, w, h, .05, z); c.fenster = f; return c;
}
const ZEITEN = [[1890, '#22232e', '#3a302e', 0], [1918, '#1c2a26', '#33302a', 1], [1948, '#2c1e24', '#3a2b29', 2], [1968, '#26281f', '#3b3527', 3], [1990, '#33231a', '#42301f', 4], [2008, '#1f2630', '#35333a', 1], [9999, '#25282c', '#3b3633', 5]];
/** Die Stube wird alle paar Jahrzehnte neu tapeziert. */
export function stube(w, h, b, jahr = 1847) {
  const zt = ZEITEN.find(q => jahr < q[0]); // b: {cx, oben, th} Lage des Baums
  const c = leinwand(w, h), x = c.getContext('2d'), z = zufall(97), boden = Math.min(h * .97, b.oben + b.th * 1.03); let g = x.createLinearGradient(0, 0, 0, boden); g.addColorStop(0, zt[1]); g.addColorStop(1, zt[2]); x.fillStyle = g; x.fillRect(0, 0, w, boden);
  // Tapete mit gedrucktem Muster
  const m = 46; x.fillStyle = 'rgba(190,175,150,.055)'; for (let j = 0; j * m < boden; j++) for (let i = -1; i * m < w + m; i++) { x.save(); x.translate(i * m + (j % 2) * m / 2, j * m); if (zt[3] === 1) { x.fillRect(-m * .12, -m / 2, m * .24, m); x.restore(); continue; } if (zt[3] === 2) { x.beginPath(); x.moveTo(0, -m * .42); x.lineTo(m * .2, 0); x.lineTo(0, m * .42); x.lineTo(-m * .2, 0); x.fill(); x.restore(); continue; } if (zt[3] === 3) { x.fillRect(-9, -1.5, 18, 3); x.fillRect(-1.5, -9, 3, 18); x.beginPath(); x.arc(11, 11, 4, 0, 7); x.fill(); x.restore(); continue; } if (zt[3] === 4) { x.beginPath(); x.arc(0, 0, 19, 0, 7); x.arc(0, 0, 12, 0, 7, true); x.fill(); x.beginPath(); x.arc(0, 0, 6, 0, 7); x.fill(); x.restore(); continue; } if (zt[3] === 5) { x.restore(); continue; } for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.beginPath(); x.ellipse(0, -9, 3.4, 8, 0, 0, T2); x.fill(); } x.beginPath(); x.arc(0, 0, 2.4, 0, T2); x.fill(); x.restore(); }
  const quer = w > h * 1.1, fw = quer ? b.th * .23 : w * .165, fh = fw * 1.5, fx = quer ? Math.max(18, b.cx - b.th * .80) : w * .04, fy = Math.max(b.oben + b.th * .04, 64 + (b.ot || 0)); fenster(x, fx, fy, fw, fh, z); rahmen(x, fx, fy, fw, fh); c.fenster = [fx, fy, fw, fh];
  bretter(x, 0, boden - 34, w, 34, Math.ceil(w / 120), [24, 30, 12], z); bretter(x, 0, boden, w, h - boden, 4, [24, 40, 13], z, true); x.fillStyle = 'rgba(255,205,140,.22)'; x.fillRect(0, boden - 34, w, 1.5);
  g = x.createLinearGradient(0, boden, 0, h); g.addColorStop(0, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); x.fillStyle = g; x.fillRect(0, boden, w, h - boden);
  schein(x, b.cx, b.oben + b.th * .55, b.th * 1.1, [[0, 'rgba(255,170,80,.16)'], [.55, 'rgba(255,140,60,.05)'], [1, 'rgba(0,0,0,0)']]); schein(x, b.cx, b.oben + b.th * .5, Math.max(w, h) * .95, [[0, 'rgba(0,0,0,0)'], [.45, 'rgba(0,0,0,.18)'], [1, 'rgba(0,0,0,.86)']]); korn(x, w, h, .05, z); return c;
}
/** Die Tanne: Zweige Lage um Lage, Nadel für Nadel */
export function tanne(th, samen, hell = 0) {
  const w = th * 1.24, h = th * 1.1, c = leinwand(w, h), x = c.getContext('2d'), z = zufall(samen), cx = w / 2; x.lineCap = 'round';
  x.fillStyle = '#1d120a'; x.fillRect(cx - th * .02, th * .9, th * .04, th * .14); x.fillStyle = '#2b1a0d'; x.beginPath(); x.moveTo(cx - th * .11, th * 1.09); x.lineTo(cx - th * .08, th * .985); x.lineTo(cx + th * .08, th * .985); x.lineTo(cx + th * .11, th * 1.09); x.fill(); x.fillStyle = 'rgba(255,190,110,.25)'; x.fillRect(cx - th * .08, th * .985, th * .16, 1.5);
  const lagen = 15; for (let l = lagen; l >= 0; l--) { const y = th * (.04 + .87 * (l / lagen) ** 1.0), br = th * (.045 + .475 * (l / lagen) ** .92), n = 7 + Math.floor(l * .75);
    for (const vorn of [0, 1]) for (let i = 0; i < n; i++) { const u = (i + z.zwischen(.2, .8)) / n * 2 - 1, tiefe = Math.sqrt(1 - u * u), len = br * (Math.abs(u) * .75 + .25) * z.zwischen(.86, 1.12), ex = cx + u * br * z.zwischen(.92, 1.06), ey = y + th * .035 + (vorn ? tiefe * th * .062 : -tiefe * th * .02) + Math.abs(u) * br * .20, sx = cx + u * br * .1, sy = y - th * .03, kx = (sx + ex) / 2, ky = (sy + ey) / 2 - len * .07 + th * .012;
      const li = (vorn ? 15 : 7) + tiefe * 5 + l * .15 + z.zwischen(-2, 4), H = z.zwischen(132, 158); x.strokeStyle = `hsl(28 35% ${vorn ? 12 : 7}%)`; x.lineWidth = Math.max(1, th * .005); x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(kx, ky, ex, ey); x.stroke();
      const st = Math.max(7, Math.round(len / (th * .0085))); for (let k = 2; k <= st; k++) { const t = k / st, px = (1 - t) ** 2 * sx + 2 * t * (1 - t) * kx + t * t * ex, py = (1 - t) ** 2 * sy + 2 * t * (1 - t) * ky + t * t * ey, dx = 2 * (1 - t) * (kx - sx) + 2 * t * (ex - kx), dy = 2 * (1 - t) * (ky - sy) + 2 * t * (ey - ky), an = Math.atan2(dy, dx), nl = th * .032 * (1 - t * .45) * z.zwischen(.7, 1.15);
        for (const s of [-1, 1]) { const w2 = an + s * z.zwischen(.55, .95); x.strokeStyle = `hsl(${H} ${z.zwischen(26, 42)}% ${klemm(li + t * 8 + z.zwischen(-3, 4), 4, 36)}%)`; x.lineWidth = Math.max(.8, th * .0028); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(w2) * nl, py + Math.sin(w2) * nl + nl * .12); x.stroke(); } }
    }
    if (l > 0) { x.globalCompositeOperation = 'source-atop'; schein(x, cx, y - th * .015, br * 1.25 + th * .03, [[0, 'rgba(2,8,8,.62)'], [.6, 'rgba(2,8,8,.34)'], [1, 'rgba(2,8,8,0)']], .42); x.globalCompositeOperation = 'source-over'; }
  }
  x.globalCompositeOperation = 'source-atop'; schein(x, cx + th * .2, th * .25, th * .9, [[0, 'rgba(255,190,110,.16)'], [1, 'rgba(0,0,0,0)']]); schein(x, cx - th * .45, th * .4, th * .55, [[0, 'rgba(120,160,240,.20)'], [1, 'rgba(0,0,0,0)']]); return c;
}
export function kerze(x, X, Y, s, t, an, nr = 0) { // s = Höhe der Kerze
  const b = s * .26; x.fillStyle = '#8a6426'; x.beginPath(); x.ellipse(X, Y + s * .04, b * 1.15, b * .42, 0, 0, T2); x.fill(); x.fillStyle = '#e0b565'; x.beginPath(); x.ellipse(X, Y, b * 1.15, b * .4, 0, 0, T2); x.fill();
  const g = x.createLinearGradient(X - b / 2, 0, X + b / 2, 0); g.addColorStop(0, '#b79e78'); g.addColorStop(.6, an ? '#fff1cf' : '#efe0c0'); g.addColorStop(1, '#a88d66'); x.fillStyle = g; x.fillRect(X - b / 2, Y - s * .72, b, s * .74); x.strokeStyle = '#2a1b10'; x.lineWidth = Math.max(1, s * .035); x.beginPath(); x.moveTo(X, Y - s * .72); x.lineTo(X, Y - s * .82); x.stroke(); if (an > 0) kleineFlamme(x, X, Y - s * .8, s * .55 * an, t + nr * 3.7);
}
export function kleineFlamme(x, X, Y, s, t) { const f = Math.sin(t * 9) * .05 + Math.sin(t * 23 + 1) * .03, n = Math.sin(t * 3.1) * .1; x.save(); x.globalCompositeOperation = 'lighter'; schein(x, X, Y - s * .5, s * 4.2 * (1 + f), [[0, 'rgba(255,170,70,.34)'], [.3, 'rgba(255,130,40,.12)'], [1, 'rgba(255,110,30,0)']]); x.translate(X, Y); x.transform(1, 0, n, 1, 0, 0); tropfen(x, s * .24, s * (1.05 + f), [[0, 'rgba(255,120,20,.0)'], [.25, 'rgba(255,150,40,.95)'], [.6, 'rgba(255,215,120,1)'], [1, 'rgba(255,190,90,.7)']]); tropfen(x, s * .11, s * .55, [[0, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,235,.95)']]); x.restore(); }
function tropfen(x, b, h, st) { const g = x.createLinearGradient(0, 0, 0, -h); for (const [a, f] of st) g.addColorStop(a, f); x.fillStyle = g; x.beginPath(); x.moveTo(0, -h); x.bezierCurveTo(b * .35, -h * .62, b, -h * .42, b, -h * .2); x.bezierCurveTo(b, h * .04, -b, h * .04, -b, -h * .2); x.bezierCurveTo(-b, -h * .42, -b * .35, -h * .62, 0, -h); x.fill(); }
/** Brennerflamme: von der Düse (X, Y) nach oben bis zum Glas (Höhe H), Stärke 0..1, Breite b */
export function flamme(x, X, Y, H, b, st, t) {
  x.save(); x.globalCompositeOperation = 'lighter'; const fl = 1 + Math.sin(t * 31) * .02 + Math.sin(t * 47) * .015, h = (18 + (H * 1.12 - 18) * st) * fl, br = (5 + (b - 5) * st);
  schein(x, X, Y - h * .7, h * 1.25 * (.5 + st * .5), [[0, `rgba(90,130,255,${.10 + .20 * st})`], [.4, `rgba(80,110,255,${.05 + .07 * st})`], [1, 'rgba(60,80,255,0)']]); x.translate(X, Y); x.transform(1, 0, Math.sin(t * 5) * .015, 1, 0, 0);
  tropfen(x, br * 1.25, h * 1.12, [[0, 'rgba(40,80,255,.55)'], [.5, 'rgba(70,90,255,.26)'], [1, 'rgba(190,110,255,.10)']]); tropfen(x, br * .8, h * .92, [[0, 'rgba(60,130,255,.7)'], [.55, 'rgba(110,150,255,.40)'], [1, 'rgba(255,170,120,.35)']]); tropfen(x, br * .36, h * .46, [[0, 'rgba(120,210,255,.8)'], [1, 'rgba(225,245,255,.95)']]);
  if (st > .5) tropfen(x, br * .5, h * 1.3, [[0, 'rgba(255,120,40,0)'], [.6, 'rgba(255,140,60,.05)'], [1, 'rgba(255,180,90,.30)']]); x.restore();
}
export function brenner(x, X, Y, s) { const g = x.createLinearGradient(X - s * .3, 0, X + s * .3, 0); g.addColorStop(0, '#3d270b'); g.addColorStop(.32, '#f0cd80'); g.addColorStop(.5, '#b1802f'); g.addColorStop(1, '#38240a'); x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.ellipse(X, Y + s * 1.42, s * .62, s * .13, 0, 0, T2); x.fill(); x.fillStyle = g; x.beginPath(); x.moveTo(X - s * .13, Y); x.lineTo(X + s * .13, Y); x.lineTo(X + s * .17, Y + s * .7); x.lineTo(X + s * .5, Y + s * 1.25); x.quadraticCurveTo(X + s * .52, Y + s * 1.42, X, Y + s * 1.44); x.quadraticCurveTo(X - s * .52, Y + s * 1.42, X - s * .5, Y + s * 1.25); x.lineTo(X - s * .17, Y + s * .7); x.closePath(); x.fill(); x.fillStyle = '#5c3f14'; x.fillRect(X - s * .19, Y + s * .3, s * .38, s * .07); x.fillStyle = '#e9c777'; x.fillRect(X - s * .17, Y - s * .04, s * .34, s * .08); }

// ---- Schattenrisse: Profile aus Erbanlagen, Alter und Zeit
function glatt(x, p) { x.beginPath(); const n = p.length; x.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; x.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2); } x.closePath(); }
/** Kopf im Profil (blickt nach rechts), Kopfhöhe s, Mitte (X, Y). */
export function kopf(x, p, alt, jahr, X, Y, s, blick = 1, farbe = '#0b0706', buste = 1.05) {
  const g = p.gene, k = klemm((16 - alt) / 14), gr = klemm((alt - 50) / 35), z = zufall(streu(p.id + p.name)), W = p.g === 'w'; x.save(); x.translate(X, Y); x.scale(s * blick, s); x.fillStyle = farbe; x.strokeStyle = farbe; if (gr > .5) x.rotate(.10 * gr);
  const na = (g.nase * .11 + .015 + gr * .025) * (1 - k * .7), ki = (g.kinn * .07 + gr * .02) * (1 - k * .8) - k * .03, li = .02 + g.lippe * .025 - gr * .02, st = (g.stirn - .5) * .05 + k * .035;
  glatt(x, [[-.06, -.5 - .02 * g.hoch], [.13, -.485], [.255 + st, -.36], [.30 + st, -.21], [.305, -.13], [.275, -.075], [.31 + na * .35, .0], [.345 + na, .075 + .03 * g.spitz], [.35 + na * .9, .105 + .02 * g.spitz], [.30, .135], [.315 + li, .185], [.32 + li, .205], [.283, .228], [.312 + li * .8, .252], [.305 + li * .6, .285], [.272, .315], [.30 + ki, .36], [.285 + ki, .42], [.20 + ki * .5, .455], [.09, .47], [.075, .60], [.12, .74], [.30, .86], [.40, buste + .25], [-.52, buste + .25], [-.46, .88], [-.26, .76], [-.215, .58], [-.26, .40], [-.33 - g.nacken * .04, .25], [-.395 - g.nacken * .03, .02], [-.375, -.24], [-.25, -.42]]); x.fill();
  const alt19 = jahr < 1920, mitte = jahr < 1965, kreis = (a, b, r, r2 = r, w = 0) => { x.beginPath(); x.ellipse(a, b, r, r2, w, 0, T2); x.fill(); };
  if (alt >= 2) { const v = z();
    if (W) { if (alt < 15) { x.lineWidth = .085; x.lineCap = 'round'; if (v < .6) { x.beginPath(); x.moveTo(-.33, .12); x.quadraticCurveTo(-.46, .4, -.40, .74); x.stroke(); kreis(-.40, .60, .075, .04); } else kreis(-.42, -.12, .13, .16, .4); }
      else if (alt19 || gr > .6) { kreis(-.40, v < .5 ? -.10 : .12, .155, .14); kreis(-.12, -.45, .20, .10, -.25); if (v < .35 && alt > 45) { glatt(x, [[-.42, .2], [-.52, -.2], [-.3, -.56], [.08, -.58], [.22, -.40], [.05, -.36], [-.12, -.1], [-.18, .3]]); x.fill(); } }
      else if (mitte) { for (let i = 0; i < 6; i++) kreis(-.30 - .10 * Math.sin(i * .6), -.36 + i * .14, .11, .10); kreis(-.05, -.47, .22, .09, -.15); }
      else if (v < .4) { x.lineWidth = .12; x.lineCap = 'round'; x.beginPath(); x.moveTo(-.34, -.22); x.quadraticCurveTo(-.62, -.1, -.52, .36); x.stroke(); } else { glatt(x, [[.10, -.50], [-.24, -.55], [-.46, -.25], [-.47, .25], [-.40, .58], [-.16, .52], [-.08, .1]]); x.fill(); } }
    else { if (alt < 16) { kreis(-.10, -.46, .26, .09, -.12); if (v < .5) kreis(.10, -.49, .09, .05, .5); }
      else { if (gr < .7) { kreis(-.14, -.44, .27, .10, -.25); kreis(-.36, -.05, .06, .22); } if (alt19 && v < .75) { glatt(x, v < .4 ? [[.02, .16], [.27, .30], [.34 + ki, .44], [.24, .62 + g.kinn * .14], [.08, .60], [-.02, .40]] : [[.24, .10], [.37, .16], [.39, .23], [.29, .22]]); x.fill(); } else if (mitte && v < .3) kreis(.33, .165, .05, .025, .3);
        if (jahr < 1960 && v > .62) { glatt(x, [[-.42, -.22], [-.36, -.56], [.0, -.66], [.27, -.50], [.30, -.33], [.50, -.27], [.28, -.24], [-.1, -.27]]); x.fill(); } } }
  }
  x.restore();
}
/** Schattenriss im Oval, wie er früher an der Wand hing */
export function medaillon(p, alt, jahr, gr, dpr = 2) { const c = leinwand(gr * dpr, gr * dpr * 1.18), x = c.getContext('2d'); x.scale(dpr, dpr); const w = gr, h = gr * 1.18; x.fillStyle = '#7b5a28'; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, T2); x.fill(); x.fillStyle = '#e8c987'; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 - 1.2, h / 2 - 1.2, 0, 0, T2); x.fill(); x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 - 3.2, h / 2 - 3.2, 0, 0, T2); x.fillStyle = '#efe2c6'; x.fill(); x.save(); x.clip(); kopf(x, p, alt, jahr, w * .5, h * (alt < 10 ? .56 : .47), h * (alt < 10 ? .5 : .58), 1, '#17100c'); x.restore(); return c; }
export function katze(x, X, Y, s, t, farbe = '#080504') { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = farbe; x.strokeStyle = farbe; glatt(x, [[-.30, 0], [-.36, -.30], [-.22, -.62], [-.10, -.74], [-.17, -.86], [-.16, -1.0], [-.13, -1.12], [-.06, -1.01], [.06, -1.01], [.13, -1.12], [.16, -1.0], [.17, -.86], [.10, -.74], [.20, -.55], [.27, -.28], [.30, 0]]); x.fill(); x.lineWidth = .085; x.lineCap = 'round'; const w = Math.sin(t * 1.7) * .16; x.beginPath(); x.moveTo(-.22, -.06); x.bezierCurveTo(-.55, .04, -.72, -.1 + w * .4, -.66 + w * .3, -.42 + w); x.stroke(); x.fillStyle = 'rgba(255,205,90,.95)'; const z = (t % 5) < .15 ? .008 : .03; for (const a of [-.065, .065]) { x.beginPath(); x.ellipse(a, -.89, .032, z, 0, 0, T2); x.fill(); } x.restore(); }
export class Schnee { constructor(n) { const z = zufall(5); this.f = Array.from({ length: n }, () => [z(), z(), z.zwischen(.5, 1.6), z() * 7]); } male(x, X, Y, w, h, t, k = 1) { x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.fillStyle = '#eef4ff'; for (const [a, b, g, p] of this.f) { x.globalAlpha = .35 + g * .3; x.beginPath(); x.arc(X + ((a + Math.sin(t * .5 + p) * .05 + 1) % 1) * w, Y + ((b + t * .035 * g) % 1) * h, g * k, 0, T2); x.fill(); } x.restore(); } }
