// Ein Wunsch ist erfüllt: Das große Blatt wird gefaltet, der Stapel ist doppelt so hoch, und die Kamera
// weicht zurück, bis er wieder ins Bild passt. So schrumpft die Welt daneben von Falz zu Falz:
// erst Tautropfen, dann Halme, Häuser, Berge, zuletzt die Erde selbst. Alles in echten Metern.
import { leinwand, misch, rauschen, faserMuster, weich } from './malen.js';
import { wolkenBild } from './ort.js';
import { pflanzenBild } from './pflanzen.js';
import { dicke } from './regeln.js';

const { min, max, sin, cos, abs, floor, log2, PI } = Math, ERDE = 6.371e6, MOND = 3.844e8;
const lerp = (a, b, t) => a + (b - a) * t, raus = t => 1 - (1 - t) ** 3, sanft = t => t * t * (3 - 2 * t);

// ---------- Was neben dem Stapel steht: h in Metern, der Abstand x als Vielfaches davon ----------
const DINGE = (() => {
  const r = rauschen(42), l = [], streue = (art, n, h0, h1, nah, weit) => { for (let i = 0; i < n; i++) { const h = h0 * (h1 / h0) ** r(); l.push({ art, h, x: (i % 2 ? 1 : -1) * h * nah * (weit / nah) ** ((i + r()) / n), q: r() }); } };
  streue('tropfen', 14, .0009, .003, .8, 9); streue('moos', 30, .004, .014, .4, 6); streue('halm', 64, .035, .17, .3, 9); streue('kerze', 18, .24, .5, .5, 9); streue('fuchs', 2, .4, .46, 1.6, 3);
  streue('busch', 12, .8, 2, 1.2, 12); streue('baum', 54, 8, 24, .5, 16); streue('haus', 18, 7, 11, 1.3, 20); streue('turm', 3, 48, 80, .9, 3.2); streue('hochhaus', 22, 70, 330, .5, 5); streue('berg', 16, 1100, 5200, .75, 5); streue('wolke', 12, 1300, 5200, .4, 7);
  return l.sort((a, b) => b.h - a.h);
})();
function ding(g, d, x, y, h, F, tief) { // Scherenschnitt mit hellem Rand zum Licht hin
  const f = misch(tief, F.bh, .16 + d.q * .16), v = d.q < .5 ? 1 : -1; g.fillStyle = f; g.strokeStyle = misch(f, F.l, .3); g.lineWidth = max(.6, min(2, h * .012)); g.save(); g.translate(x, y);
  if (d.art === 'tropfen') { const k = g.createRadialGradient(-h * .2, -h * .62, 0, 0, -h * .45, h * .62); k.addColorStop(0, '#f2fbff'); k.addColorStop(.35, '#8fd0ea'); k.addColorStop(1, '#2b6f93'); g.fillStyle = k; g.beginPath(); g.ellipse(0, -h * .46, h * .6, h * .5, 0, 0, PI * 2); g.fill(); }
  else if (d.art === 'moos' || d.art === 'halm') { const b = h * (d.art === 'halm' ? .035 : .06), n = h * (.1 + d.q * .22) * v; g.beginPath(); g.moveTo(-b, 2); g.quadraticCurveTo(-b * .4, -h * .6, n, -h); g.quadraticCurveTo(b * 1.3, -h * .5, b, 2); g.fill(); g.stroke(); if (d.art === 'moos') { g.beginPath(); g.ellipse(n, -h, b * 1.7, b * 2.8, .3 * v, 0, PI * 2); g.fill(); g.stroke(); } }
  else if (d.art === 'baum' || d.art === 'busch') { const n = d.art === 'baum' ? 4 : 2, w = h * (d.art === 'baum' ? .24 : .7); g.fillRect(-h * .02, -h * .3, h * .04, h * .3); for (let i = 0; i < n; i++) { const k = i / n, o = -h * (.14 + k * .86); g.fillStyle = misch(f, F.l, k * .1); g.beginPath(); g.moveTo(0, o - h * (1.05 - k) * .52); g.quadraticCurveTo(w * (1 - k) * .4, o - h * .06, w * (1 - k), o); g.quadraticCurveTo(0, o + h * .035, -w * (1 - k), o); g.quadraticCurveTo(-w * (1 - k) * .4, o - h * .06, 0, o - h * (1.05 - k) * .52); g.fill(); g.stroke(); } }
  else if (d.art === 'haus') { const w = h * .62; g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w, -h * .55); g.lineTo(-w * 1.12, -h * .52); g.lineTo(0, -h); g.lineTo(w * 1.12, -h * .52); g.lineTo(w, -h * .55); g.lineTo(w, 0); g.fill(); g.stroke(); g.fillStyle = F.l; g.shadowColor = F.f[0]; g.shadowBlur = h * .3; for (const [a, b] of [[-.5, -.4], [.18, -.4], [.18, -.16]]) g.fillRect(a * w, b * h, w * .3, h * .15); }
  else if (d.art === 'turm') { const w = h * .09; g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w, -h * .62); g.lineTo(0, -h); g.lineTo(w, -h * .62); g.lineTo(w, -h * .3); g.lineTo(w * 3.6 * v, -h * .3 - (v > 0 ? 0 : 0)); g.lineTo(w * 3.9 * v, -h * .16); g.lineTo(w * 3.9 * v, 0); g.fill(); g.stroke(); g.fillStyle = F.l; g.fillRect(-w * .3, -h * .5, w * .6, h * .05); }
  else if (d.art === 'berg') { const r = rauschen(d.q * 1e6 | 0), k = [[-1.15, 0]], w = h * 1.05; for (let i = 1; i < 12; i++) { const t = i / 12; k.push([-1.15 + 2.3 * t, -(1 - abs(t * 2 - 1) ** .9) * (.82 + (i % 2 ? .1 : -.08) + r() * .12)]); } k.push([1.15, 0]); g.fillStyle = misch(misch(F.h[1], F.l, .06), tief, .3 + d.q * .3);
    const pfad = new Path2D(); k.forEach(([a, o], i) => pfad[i ? 'lineTo' : 'moveTo'](a * w, o * h)); g.fill(pfad); g.stroke(pfad); g.clip(pfad); g.fillStyle = misch(F.l, '#ffffff', .4); g.globalAlpha *= .75; g.beginPath(); g.moveTo(-w, -h * 1.2); g.lineTo(-w, -h * .74); for (let i = 0; i <= 14; i++) g.lineTo(-w + i / 7 * w, -h * (.7 + (i % 2) * .09 + r() * .04)); g.lineTo(w, -h * 1.2); g.fill(); g.globalAlpha /= .75; g.fillStyle = '#0003'; g.beginPath(); g.moveTo(0, -h * 1.2); g.lineTo(-w * .12, -h * .6); g.lineTo(w * .06, -h * .3); g.lineTo(-w * .1, 0); g.lineTo(-w * 1.2, 0); g.lineTo(-w * 1.2, -h * 1.2); g.fill(); }
  else if (d.art === 'hochhaus') { const w = h * .13; g.fillRect(-w, -h, w * 2, h); g.strokeRect(-w, -h, w * 2, h); g.fillStyle = F.l; g.globalAlpha **= 4; const r = rauschen(d.q * 1e6), z = 14; for (let i = 0; i < z; i++) for (let j = 0; j < 4; j++) if (r() < .34) g.fillRect(-w * .78 + j * w * .42, -h * (.95 - i / z * .9), w * .22, h * .03); }
  g.restore();
}
const erdBild = (() => { let c = null; return F => { // Nachtseite mit Lichtern, wird nur weit draußen gebraucht
  if (c) return c; c = leinwand(700, 700); const g = c.getContext('2d'), r = rauschen(8), v = g.createRadialGradient(430, 190, 40, 350, 350, 350); v.addColorStop(0, '#5f9fb4'); v.addColorStop(.45, '#285a78'); v.addColorStop(1, '#0a1c33'); g.beginPath(); g.arc(350, 350, 348, 0, PI * 2); g.clip(); g.fillStyle = v; g.fillRect(0, 0, 700, 700);
  for (let i = 0; i < 9; i++) { const x = r() * 700, y = r() * 700, k = 40 + r() * 90; g.fillStyle = misch('#3f7a5f', '#1c3c3a', r()); g.shadowColor = '#04101c'; g.shadowBlur = 10; g.beginPath(); for (let j = 0; j < 60; j++) { const w = j / 60 * PI * 2, q = k * (.75 + .22 * sin(w * 2 + i) + .16 * sin(w * 3 + i * 2.1) + .07 * sin(w * 7 + i) + .05 * sin(w * 11 + i * 3)); g.lineTo(x + cos(w) * q * 1.3, y + sin(w) * q); } g.fill(); g.shadowBlur = 0; g.fillStyle = F.l; for (let j = 0; j < 26; j++) { g.globalAlpha = .3 + r() * .6; g.fillRect(x + (r() - .5) * k * 1.3, y + (r() - .5) * k * .9, 1.6, 1.6); } g.globalAlpha = 1; }
  g.fillStyle = faserMuster(g); g.globalAlpha = .7; g.fillRect(0, 0, 700, 700); return c;
}; })();
function huegel(x, seed) { const i = floor(x), f = x - i, q = k => { const s = sin((k + seed * 57) * 127.1) * 43758.5453; return s - floor(s); }; return lerp(q(i), q(i + 1), f * f * (3 - 2 * f)); }

// ---------- Die Bühne ----------
let himmel = null;
export function stapelSzene(g, W, H, F, n, zeit, { cx = W / 2, y0 = H * .6, ruhe = false } = {}) {
  // Ablauf: liegen, umklappen, aufsetzen, zurückweichen
  const t = ruhe ? 1e9 : zeit, klapp = sanft(max(0, min(1, (t - 350) / 850))), zu = klapp >= 1, setz = zu ? max(0, 1 - (t - 1200) / 260) : 0, weg = sanft(max(0, min(1, (t - 1500) / 1700)));
  const H1 = dicke(n), voll = y0 * .56, s = voll / H1 * 2 ** (1 - weg), hoehe = zu ? H1 * s : H1 / 2 * s, B = min(W * .3, 170), alt = y0 / s, weit = max(0, min(1, (Math.log10(alt) - 3.9) / 1.7));
  const tief = misch(F.b, '#02040c', .35 + weit * .4);
  if (!himmel || himmel.width !== Math.round(W)) { himmel = leinwand(W, H); const q = himmel.getContext('2d'), r = rauschen(3); for (let i = 0; i < W * H / 2600; i++) { q.globalAlpha = .2 + r() * .7; q.fillStyle = '#fff'; const k = .4 + r() ** 4 * 1.5; q.beginPath(); q.arc(r() * W, r() * H, k, 0, PI * 2); q.fill(); } }
  const v = g.createLinearGradient(0, 0, 0, y0); v.addColorStop(0, misch(F.h[0], '#02040c', weit)); v.addColorStop(1, misch(misch(F.h[1], F.l, .12), '#040817', weit)); g.globalAlpha = 1; g.fillStyle = v; g.fillRect(0, 0, W, H); g.globalAlpha = .45 + weit * .55; g.drawImage(himmel, 0, 0, W, H); g.globalAlpha = 1;

  // Der Mond hängt fern oben rechts, bis der Stapel an ihn heranreicht
  const my = max(H * .15, y0 - MOND * s), mr = lerp(min(W, H) * .062, min(W, H) * .085, weich(5e6, 4e8, alt)), mx = cx + max(B * .5 + mr * 1.5, W * (cx < W * .4 ? .13 : .27) * (1 - weich(1e8, 5e8, alt) * .4)), hof = g.createRadialGradient(mx, my, mr * .6, mx, my, mr * 5); hof.addColorStop(0, F.l + '66'); hof.addColorStop(1, F.l + '00'); g.fillStyle = hof; g.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
  const m = g.createRadialGradient(mx - mr * .2, my - mr * .2, 0, mx, my, mr); m.addColorStop(0, '#fffaf0'); m.addColorStop(1, misch(F.l, '#c8a878', .3)); g.fillStyle = m; g.beginPath(); g.arc(mx, my, mr, 0, PI * 2); g.fill(); g.fillStyle = '#a8875a'; g.globalAlpha = .22; for (const [a, b, c] of [[-.3, -.2, .26], [.28, .1, .2], [-.05, .42, .16], [.2, -.45, .12]]) { g.beginPath(); g.arc(mx + a * mr, my + b * mr, c * mr, 0, PI * 2); g.fill(); } g.globalAlpha = 1;

  // Boden: von nah hügelig in jedem Maßstab, von fern eine Kugel
  const R = max(ERDE * s, 4), rund = R < W * 60, fern = weich(3e4, 4e5, alt);
  const zeichneDing = d => { const h = d.h * s, x = cx + d.x * s; if (d.art === 'wolke') { const b = 2600 * s * (.7 + d.q); if (b < 9 || b > W * 2.4 || x < -b || x > W + b) return; const y = y0 - h; if (y > y0 - 4 || y < -b) return; g.globalAlpha = min(1, (b - 9) / 30) * min(1, max(0, (W * 2.4 - b) / W)) * .9; g.drawImage(wolke(F, d.q * 3 | 0), x - b / 2, y - b * .2, b, b * .42); g.globalAlpha = 1; return; }
    if (h < 2.5 || h > H * 9 || abs(d.x * s) < (d.art === 'berg' ? 0 : B * .5 + min(h * .16, B * .5)) || x < -h || x > W + h) return; const nah = d.art === 'halm' || d.art === 'moos' ? 9 : 1.5; if (h > H * nah) return;
    g.globalAlpha = (d.art === 'berg' ? 1 - fern : 1) * min(1, (h - 2.5) / 6) * min(1, (H * nah - h) / (H * nah * .3)); const y = d.art === 'berg' ? y0 + 6 : y0 + 2 + d.q * 7;
    if (d.art === 'kerze' || d.art === 'fuchs') { const c = pflanzenBild({ art: d.art === 'fuchs' ? 's' : 'b', lv: 1 + (d.q * 4 | 0), id: d.q * 50 | 0, ruht: 0 }, F, 1, min(420, h * 2), 'seite', 1); g.drawImage(c, x - h * .5, y - h * .97, h, h); } else ding(g, d, x, y, h, F, tief); g.globalAlpha = 1; };
  for (let l = 2; l >= 0 && fern < 1; l--) { // drei Höhenzüge hintereinander
    g.fillStyle = misch(misch(F.h[1], F.l, .1), tief, .35 + (2 - l) * .27); g.globalAlpha = 1 - fern; g.beginPath(); g.moveTo(0, H);
    for (let px = 0; px <= W + 6; px += 6) { const x = (px - cx) / s * (1 - l * .28), o = log2(W / s) - 1.2, k = floor(o); let y = 0; for (const j of [k, k + 1]) { const L = 2 ** j, gew = 1 - abs(j - o); y += max(0, gew) * huegel(x / L + 40, l * 9 + (j % 17 + 17) % 17) * min(.24 * L, 3600) * s; } g.lineTo(px, y0 - l * H * .012 - y * (.35 + l * .4) * (l ? 1 : min(1, abs(px - cx) / (W * .34)))); }
    g.lineTo(W + 6, H); g.fill(); if (l === 2) for (const d of DINGE) if (d.art === 'berg') zeichneDing(d); if (l === 1) for (const d of DINGE) if (d.art === 'wolke') zeichneDing(d); }
  g.globalAlpha = 1;
  if (rund) { const c = erdBild(F); g.save(); g.globalAlpha = max(fern, .001); g.shadowColor = '#8fd6ff'; g.shadowBlur = 26; if (R < W * 2) g.drawImage(c, cx - R, y0, R * 2, R * 2); else { const q = g.createLinearGradient(0, y0, 0, H); q.addColorStop(0, '#5f9fb4'); q.addColorStop(.12, '#285a78'); q.addColorStop(1, '#0a1c33'); g.fillStyle = q; g.beginPath(); g.arc(cx, y0 + R, R, 0, PI * 2); g.fill(); } g.restore(); }
  if (fern < 1) { const q = g.createLinearGradient(0, y0 - 4, 0, H); q.addColorStop(0, misch(F.b, F.bh, .4)); q.addColorStop(.16, tief); q.addColorStop(1, misch(tief, '#000000', .45)); g.globalAlpha = 1 - fern; g.fillStyle = q; g.fillRect(0, y0, W, H - y0); g.globalAlpha = (1 - fern) * .5; g.fillStyle = faserMuster(g); g.fillRect(0, y0, W, H - y0); g.globalAlpha = 1; for (const d of DINGE) if (d.art !== 'wolke' && d.art !== 'berg') zeichneDing(d); }

  // Der Stapel
  const lagen = min(34, 2 ** min(12, zu ? n : n - 1)), quetsch = 1 - setz * setz * .05, dreh = -PI * klapp, x0 = cx - B / 2 - B / 2 * (1 - klapp), tiefe = B * .16;
  const block = (h, oben, dunkel) => { // Ursprung: Oberkante links. Jede Lage liegt ein wenig anders
    const r = rauschen(lagen * 7 + (dunkel ? 1 : 0)), hoch = h / lagen, q = g.createLinearGradient(0, 0, B, 0); q.addColorStop(0, '#d2ba89'); q.addColorStop(.6, '#f0e0ba'); q.addColorStop(1, '#fff4d9'); g.fillStyle = q;
    if (hoch > 2) { for (let i = 0; i < lagen; i++) { const v = (r() - .5) * min(2.6, hoch * .34); g.fillRect(v, i * hoch, B, hoch + .5); } g.fillStyle = '#5d4522'; for (let i = 1; i < lagen; i++) { g.globalAlpha = .16 + (i * 7 % 5) * .06; g.fillRect(0, i * hoch, B, max(.6, min(1.5, hoch * .14))); } } else { g.fillRect(0, 0, B, h); g.fillStyle = '#5d4522'; g.globalAlpha = .15; for (let y = 2; y < h; y += 3) g.fillRect(0, y, B, 1); }
    g.globalAlpha = .4; g.fillStyle = faserMuster(g); g.fillRect(0, 0, B, h); g.globalAlpha = 1; if (dunkel) { g.fillStyle = '#0002'; g.fillRect(0, 0, B, h); }
    if (oben > 0) { g.beginPath(); g.moveTo(0, .5); g.lineTo(tiefe * .75, -tiefe * .42 * oben); g.lineTo(B + tiefe * .75, -tiefe * .42 * oben); g.lineTo(B, .5); g.closePath(); g.shadowColor = '#0000'; const k = g.createLinearGradient(0, 0, B, 0); k.addColorStop(0, '#f0e2be'); k.addColorStop(1, '#fffaea'); g.fillStyle = k; g.fill(); g.globalAlpha = .6; g.fillStyle = faserMuster(g); g.fill(); g.globalAlpha = 1; }
    if (oben > 0) { g.beginPath(); g.moveTo(B, .5); g.lineTo(B + tiefe * .75, -tiefe * .42); g.lineTo(B + tiefe * .75, h - tiefe * .42); g.lineTo(B, h); g.closePath(); const k = g.createLinearGradient(B, 0, B + tiefe, 0); k.addColorStop(0, '#fff1cd'); k.addColorStop(1, '#e2cc99'); g.fillStyle = k; g.fill(); g.globalAlpha = .16; g.fillStyle = '#5d4522'; const d = max(3, hoch); for (let y = d; y < h; y += d) { g.beginPath(); g.moveTo(B, y); g.lineTo(B + tiefe * .75, y - tiefe * .42); g.lineTo(B + tiefe * .75, y - tiefe * .42 + 1); g.lineTo(B, y + 1); g.fill(); } g.globalAlpha = 1; }
  };
  g.save(); g.translate(x0, y0 + 3); g.save(); g.globalAlpha = .5; g.fillStyle = '#000'; g.filter = 'none'; g.beginPath(); g.ellipse(B / 2, 0, B * (zu ? .62 : .62 + (1 - klapp) * .5), 7, 0, 0, PI * 2); g.fill(); g.restore();
  g.scale(1, quetsch); const h = max(1.2, hoehe); g.save(); g.shadowColor = '#000a'; g.shadowBlur = 18; g.translate(0, -h); block(h, 1); g.restore();
  if (!zu) { g.save(); g.translate(B, -h); g.rotate(dreh); g.shadowColor = '#0008'; g.shadowBlur = 14; block(h, klapp < .5 ? 1 : 0, klapp > .5); g.restore(); }
  g.restore();
  if (setz > 0) { g.fillStyle = '#fff3d8'; const r = rauschen(n); for (let i = 0; i < 22; i++) { const v = r() < .5 ? -1 : 1, e = 1 - setz, d = (.3 + r()) * B * .7 * raus(e); g.globalAlpha = setz * .7; g.beginPath(); g.arc(cx + v * (B * .5 + d), y0 - hoehe * .5 - r() * 18 * e + 14 * e * e, 1 + r() * 1.6, 0, PI * 2); g.fill(); } g.globalAlpha = 1; }
  return { fertig: t > 3250, zu };
}
let wolken = {};
function wolke(F, i) { if (wolken.l !== F.l) wolken = { l: F.l }; return wolken[i] ||= wolkenBild(F, 60 + i); }
