// Ein Wunsch ist erfüllt: Das große Blatt wird gefaltet, der Stapel ist doppelt so hoch, und die Kamera
// weicht zurück, bis er wieder ins Bild passt. So schrumpft die Welt daneben von Falz zu Falz:
// erst Tautropfen, dann Halme, Häuser, Berge, zuletzt die Erde selbst. Alles in echten Metern.
import { leinwand, misch, rauschen, faserMuster, weich } from './malen.js';
import { wolkenBild } from './ort.js';
import { pflanzenBild } from './pflanzen.js';
import { dicke } from './regeln.js';
import { ALL, DING, dingMalen, neben } from './vergleich.js';

const { min, max, sin, cos, abs, floor, log2, PI } = Math, ERDE = 6.371e6, MOND = 3.844e8;
const lerp = (a, b, t) => a + (b - a) * t, raus = t => 1 - (1 - t) ** 3, sanft = t => t * t * (3 - 2 * t);

// ---------- Was am Weg steht: h in Metern, der Abstand x als Vielfaches davon ----------
const DINGE = (() => {
  const r = rauschen(42), l = [], streue = (art, n, h0, h1, nah, weit) => { for (let i = 0; i < n; i++) { const h = h0 * (h1 / h0) ** r(); l.push({ art, h, x: (i % 2 ? 1 : -1) * h * nah * (weit / nah) ** ((i + r()) / n), q: r() }); } };
  streue('tropfen', 14, .0009, .003, .8, 9); streue('moos', 30, .004, .014, .4, 6); streue('halm', 64, .035, .17, .3, 9); streue('kerze', 18, .24, .5, .5, 9); streue('fuchs', 2, .4, .46, 1.6, 3);
  streue('busch', 12, .8, 2, 1.2, 12); streue('tanne', 54, 8, 24, .5, 16); streue('haus', 18, 7, 11, 1.3, 20); streue('hochhaus', 22, 70, 330, .5, 5); streue('berg', 16, 1100, 5200, .75, 5); streue('wolke', 12, 1300, 5200, .4, 7);
  return l.sort((a, b) => b.h - a.h);
})();
function huegel(x, seed) { const i = floor(x), f = x - i, q = k => { const s = sin((k + seed * 57) * 127.1) * 43758.5453; return s - floor(s); }; return lerp(q(i), q(i + 1), f * f * (3 - 2 * f)); }

// ---------- Aufteilung ----------
// Zwischen x0 und x1 stehen der Stapel und rechts daneben das Ding, mit dem er verglichen wird. Die Kamera geht so weit
// zurück, dass beide ganz zu sehen sind, und wenn die Erde zur Kugel wird, auch sie. weg läuft von einem Falz zum nächsten.
const BERGE = ['schneeberg', 'zugspitze', 'kilimandscharo'];
function fassung(n, { x0, x1, y0, y1 }) {
  const platz = x1 - x0, H1 = dicke(n), w = neben(n), kugel = 2 * ERDE / H1, rechts = x1 - max(9, platz * .025); let cx = x0 + platz * (platz < 520 ? .245 : .28); const dick = min(platz * .26, 170), links = cx + dick * .7; let voll = y0 * .56, boden = y0;
  if (w?.art && !w.ab) { const [l, r, o] = DING[w.art], breit = BERGE.includes(w.art) ? 0 : (l + r) / 100 * w.h; if (breit) voll = min(voll, H1 * (rechts - links) / breit); voll = min(voll, H1 * y0 * .84 / (o / 100 * w.h)); }
  if (kugel < 1.95) { voll = min(voll, (y1 - y0 * .3) / (1 + kugel)); boden = min(y0, y1 - kugel * voll); cx = max(cx, x0 + kugel * voll / 2 + 12); } // die ganze Erde unter dem Stapel
  return { s: voll / H1, voll, y0: boden, B: min(dick, max(voll * .6, dick * .62)), cx, links, rechts };
}
export function stand(n, weg, W, H, o) {
  const a = fassung(max(0, n - 1), o), b = fassung(n, o), l = q => lerp(a[q], b[q], weg), s = a.s * (b.s / a.s) ** weg, y0 = l('y0'), platz = o.x1 - o.x0, alt = o.y0 / s, M = min(platz, H), B = l('B'), cx = l('cx');
  const klein = weich(1.6e9, 1.4e10, alt), mr = lerp(M * .06, M * .1, weich(5e7, 6e8, alt)) * lerp(1, .22, klein), my = max(H * .055 + mr, y0 - MOND * s), mx = n < 40 ? cx + B * .08 : lerp(o.x0 + platz * .74, cx + B * .84, klein); // der Mond hängt über dem Stapel, der ihm entgegenwächst, und zuletzt daneben
  return { s, voll: l('voll'), y0, B, cx, links: b.links, rechts: b.rechts, alt, mx, my, mr };
}

// ---------- Die Bühne ----------
let himmel = null;
export function stapelSzene(g, W, H, F, n, zeit, { x0 = 0, x1 = W, y0: boden = H * .6, y1 = H * .6, ruhe = false } = {}) {
  // Ablauf: liegen, umklappen, aufsetzen, zurückweichen
  const t = ruhe ? 1e9 : zeit, klapp = sanft(max(0, min(1, (t - 350) / 850))), zu = klapp >= 1, setz = zu ? max(0, 1 - (t - 1200) / 260) : 0, weg = sanft(max(0, min(1, (t - 1500) / 1700)));
  const { s, voll, y0, B, cx, links, rechts, alt, mx, my, mr } = stand(n, weg, W, H, { x0, x1, y0: boden, y1 }), H1 = dicke(n), gross = boden * .56, hoehe = zu ? H1 * s : H1 / 2 * s, platz = x1 - x0, weit = max(0, min(1, (Math.log10(alt) - 3.9) / 1.7));
  const grund = misch(F.b, '#02040c', .35), tief = misch(F.b, '#02040c', .35 + weit * .4), dunkel = [0, 1, 2].map(i => misch(grund, F.bh, .16 + i * .07));
  if (!himmel || himmel.width !== Math.round(W)) { himmel = leinwand(W, H); const q = himmel.getContext('2d'), r = rauschen(3); for (let i = 0; i < W * H / 2600; i++) { q.globalAlpha = .2 + r() * .7; q.fillStyle = '#fff'; const k = .4 + r() ** 4 * 1.5; q.beginPath(); q.arc(r() * W, r() * H, k, 0, PI * 2); q.fill(); } }
  const v = g.createLinearGradient(0, 0, 0, y0); v.addColorStop(0, misch(F.h[0], '#02040c', weit)); v.addColorStop(1, misch(misch(F.h[1], F.l, .12), '#040817', weit)); g.globalAlpha = 1; g.fillStyle = v; g.fillRect(0, 0, W, H); g.globalAlpha = .45 + weit * .55; g.drawImage(himmel, 0, 0, W, H); g.globalAlpha = 1;

  const nochDa = 1 - weich(4e10, 2e11, alt);
  const hof = g.createRadialGradient(mx, my, mr * .6, mx, my, mr * 5); hof.addColorStop(0, F.l + '55'); hof.addColorStop(1, F.l + '00'); if (nochDa) { g.globalAlpha = nochDa; g.fillStyle = hof; g.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10); dingMalen(g, 'mond', F, mx, my + mr, mr * 2, 1, '', nochDa); }
  const frei = (x, breit, oben) => abs(x - mx) > breit + mr * 1.5 || oben > my + mr * 1.6; // verdeckt den Mond nicht

  // Boden: von nah hügelig in jedem Maßstab, von fern eine Kugel
  const R = max(ERDE * s, 4), rund = R < W * 60, fern = weich(3e4, 4e5, alt);
  const zeichneDing = d => {
    const h = d.h * s, x = cx + d.x * s;
    if (d.art === 'wolke') { const b = 2600 * s * (.7 + d.q); if (b < 9 || b > W * 2.4 || x < -b || x > W + b) return; const y = y0 - h; if (y > y0 - 4 || y < -b || !frei(x, b / 2, y - b * .2)) return; g.globalAlpha = min(1, (b - 9) / 30) * min(1, max(0, (W * 2.4 - b) / W)) * .9; g.drawImage(wolke(F, d.q * 3 | 0), x - b / 2, y - b * .2, b, b * .42); g.globalAlpha = 1; return; }
    const berg = d.art === 'berg', hoch = d.art === 'halm' || d.art === 'moos' ? gross * 1.5 : gross * 1.15, breit = berg ? 0 : max(DING[d.art]?.[0] || 50, DING[d.art]?.[1] || 50) / 100 * h; if (h < 2.5 || h > hoch || (!berg && abs(x - cx) < B * .62 + breit) || x < -h || x > W + h || x1 < W * .7 && x + breit > x1) return; // neben der Texttafel schaut nichts Angeschnittenes hervor
    const y = berg ? y0 + 6 : y0 + 2 + d.q * 7; if (!frei(x, max(breit, h * .2), y - h) ) return;
    const a = (berg ? 1 - fern : platzIst(x, breit) ? max(0, 1 - da * 5) : 1) * min(1, (h - 2.5) / 6) * min(1, (hoch - h) / (hoch * .25));
    if (d.art === 'kerze' || d.art === 'fuchs') { const c = pflanzenBild({ art: d.art === 'fuchs' ? 's' : 'b', lv: 1 + (d.q * 4 | 0), id: d.q * 50 | 0, ruht: 0 }, F, 1, min(420, h * 2), 'seite', 1); g.globalAlpha = a; g.drawImage(c, x - h * .5, y - h * .97, h, h); g.globalAlpha = 1; }
    else dingMalen(g, d.art, F, x, y, h, 1 + (d.q * 3 | 0), dunkel[d.q * 9 % 3 | 0], a);
  };
  // Das Ding aus dem Satz darunter, so groß oder so hoch, wie es wirklich ist
  const viele = n > 103, w = viele ? null : neben(n), da = w?.art ? sanft(max(0, min(1, (t - 1900) / 900))) : 0, mass = da && DING[w.art], raum = rechts - links, dh = da && (w.ab ? min(w.h * gross, raum / (mass[0] + mass[1]) * 100) : w.h * s), dl = da && mass[0] / 100 * dh, dr = da && mass[1] / 100 * dh, dx = da && (dl + dr > raum + 1 ? lerp(links, x1, .52) : lerp(links + dl, rechts - dr, .5));
  const platzIst = (x, breit) => da && !w.ab && x + breit > dx - min(dl, dx - links) - 8 && x - breit < dx + min(dr, x1 - dx) + 8;
  const vergleich = () => { if (!da) return; if (w.ab) { const y = y0 - w.ab * s, mitte = min(y, y0 - dh * .5); if (y > -dh) { g.globalAlpha = da * .55; g.strokeStyle = '#fff3d8'; g.lineWidth = 1.2; g.setLineDash([2, 5]); g.beginPath(); g.moveTo(cx + B * .5 + B * .1, y); g.lineTo(dx - dl * .8, y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; dingMalen(g, w.art, F, dx, mitte + dh / 2 + (1 - da) * 14, dh, 1, dunkel[0], da); } } else { g.save(); g.beginPath(); g.rect(0, 0, W, y0 + 5 + dh * .3 * max(0, da * 5 - 4)); g.clip(); dingMalen(g, w.art, F, dx, y0 + 4 + (1 - raus(da)) * dh * 1.4, dh, 1, dunkel[0]); g.restore(); } }; // klappt aus dem Boden wie im Aufstellbuch
  // Hinter dem Rand des Sichtbaren: so viele ganze Weltalle übereinander, wie das Blatt dick ist, zuletzt nur noch ein Faden aus Licht
  const alle = () => {
    const a = sanft(max(0, min(1, (t - 1900) / 1300))), q = ALL * s, h = H1 * s * a, x = lerp(links, rechts, .5); if (!a) return; g.save(); g.beginPath(); g.rect(links - 20, y0 - h, rechts - links + 40, h + 2); g.clip();
    if (q > 7) for (let i = 0; i * q < h; i++) dingMalen(g, 'netz', F, x, y0 - i * q, q * .96, 1 + i % 4, dunkel[0]);
    else { const b = max(1.6, q * .5), hof = g.createLinearGradient(x - 26, 0, x + 26, 0); for (const [o, c] of [[0, '00'], [.5, '55'], [1, '00']]) hof.addColorStop(o, '#ffd9b0' + c); g.fillStyle = hof; g.fillRect(x - 26, y0 - h, 52, h); g.fillStyle = '#fff4dc'; if (q > 2.4) for (let i = 0; i * q < h; i++) { g.beginPath(); g.arc(x, y0 - (i + .5) * q, b * .72, 0, PI * 2); g.fill(); } else g.fillRect(x - b / 2, y0 - h, b, h); }
    g.restore();
  };
  for (let l = 2; l >= 0 && fern < 1; l--) { // drei Höhenzüge hintereinander
    g.fillStyle = misch(misch(F.h[1], F.l, .1), tief, .35 + (2 - l) * .27); g.globalAlpha = 1 - fern; g.beginPath(); g.moveTo(0, H);
    for (let px = 0; px <= W + 6; px += 6) { const x = (px - cx) / s * (1 - l * .28), o = log2(W / s) - 1.2, k = floor(o); let y = 0; for (const j of [k, k + 1]) { const L = 2 ** j, gew = 1 - abs(j - o); y += max(0, gew) * huegel(x / L + 40, l * 9 + (j % 17 + 17) % 17) * min(.24 * L, 3600) * s; } g.lineTo(px, y0 - l * H * .012 - y * (.35 + l * .4) * (l ? 1 : min(1, abs(px - cx) / (W * .34)))); }
    g.lineTo(W + 6, H); g.fill(); if (l === 2) for (const d of DINGE) if (d.art === 'berg') zeichneDing(d); if (l === 1) for (const d of DINGE) if (d.art === 'wolke') zeichneDing(d); }
  g.globalAlpha = 1;
  if (rund) { g.save(); g.globalAlpha = max(fern, .001); if (R < W * .9) dingMalen(g, 'erde', F, cx, y0 + R * 2, R * 2, 1, dunkel[0], max(fern, .001)); else { g.shadowColor = '#8fd6ff'; g.shadowBlur = 26; const q = g.createLinearGradient(0, y0, 0, H); q.addColorStop(0, '#5f9fb4'); q.addColorStop(.12, '#285a78'); q.addColorStop(1, '#0a1c33'); g.fillStyle = q; g.beginPath(); g.arc(cx, y0 + R, R, 0, PI * 2); g.fill(); } g.restore(); }
  if (fern < 1) { const q = g.createLinearGradient(0, y0 - 4, 0, H); q.addColorStop(0, misch(F.b, F.bh, .4)); q.addColorStop(.16, tief); q.addColorStop(1, misch(tief, '#000000', .45)); g.globalAlpha = 1 - fern; g.fillStyle = q; g.fillRect(0, y0, W, H - y0); g.globalAlpha = (1 - fern) * .5; g.fillStyle = faserMuster(g); g.fillRect(0, y0, W, H - y0); g.globalAlpha = 1; for (const d of DINGE) if (d.art !== 'wolke' && d.art !== 'berg') zeichneDing(d); }
  vergleich(); if (viele) alle();

  // Der Stapel
  const lagen = min(34, 2 ** min(12, zu ? n : n - 1)), quetsch = 1 - setz * setz * .05, dreh = -PI * klapp, sx = cx - B / 2 - B / 2 * (1 - klapp), tiefe = B * .16;
  const block = (h, oben, dunkel) => { // Ursprung: Oberkante links. Jede Lage liegt ein wenig anders
    const r = rauschen(lagen * 7 + (dunkel ? 1 : 0)), hoch = h / lagen, q = g.createLinearGradient(0, 0, B, 0); q.addColorStop(0, '#d2ba89'); q.addColorStop(.6, '#f0e0ba'); q.addColorStop(1, '#fff4d9'); g.fillStyle = q;
    if (hoch > 2) { for (let i = 0; i < lagen; i++) { const v = (r() - .5) * min(2.6, hoch * .34); g.fillRect(v, i * hoch, B, hoch + .5); } g.fillStyle = '#5d4522'; for (let i = 1; i < lagen; i++) { g.globalAlpha = .16 + (i * 7 % 5) * .06; g.fillRect(0, i * hoch, B, max(.6, min(1.5, hoch * .14))); } } else { g.fillRect(0, 0, B, h); g.fillStyle = '#5d4522'; g.globalAlpha = .15; for (let y = 2; y < h; y += 3) g.fillRect(0, y, B, 1); }
    g.globalAlpha = .4; g.fillStyle = faserMuster(g); g.fillRect(0, 0, B, h); g.globalAlpha = 1; if (dunkel) { g.fillStyle = '#0002'; g.fillRect(0, 0, B, h); }
    if (oben > 0) { g.beginPath(); g.moveTo(0, .5); g.lineTo(tiefe * .75, -tiefe * .42 * oben); g.lineTo(B + tiefe * .75, -tiefe * .42 * oben); g.lineTo(B, .5); g.closePath(); g.shadowColor = '#0000'; const k = g.createLinearGradient(0, 0, B, 0); k.addColorStop(0, '#f0e2be'); k.addColorStop(1, '#fffaea'); g.fillStyle = k; g.fill(); g.globalAlpha = .6; g.fillStyle = faserMuster(g); g.fill(); g.globalAlpha = 1; }
    if (oben > 0) { g.beginPath(); g.moveTo(B, .5); g.lineTo(B + tiefe * .75, -tiefe * .42); g.lineTo(B + tiefe * .75, h - tiefe * .42); g.lineTo(B, h); g.closePath(); const k = g.createLinearGradient(B, 0, B + tiefe, 0); k.addColorStop(0, '#fff1cd'); k.addColorStop(1, '#e2cc99'); g.fillStyle = k; g.fill(); g.globalAlpha = .16; g.fillStyle = '#5d4522'; const d = max(3, hoch); for (let y = d; y < h; y += d) { g.beginPath(); g.moveTo(B, y); g.lineTo(B + tiefe * .75, y - tiefe * .42); g.lineTo(B + tiefe * .75, y - tiefe * .42 + 1); g.lineTo(B, y + 1); g.fill(); } g.globalAlpha = 1; }
  };
  g.save(); g.translate(sx, y0 + 3); g.save(); g.globalAlpha = .5; g.fillStyle = '#000'; g.filter = 'none'; g.beginPath(); g.ellipse(B / 2, 0, B * (zu ? .62 : .62 + (1 - klapp) * .5), 7, 0, 0, PI * 2); g.fill(); g.restore();
  g.scale(1, quetsch); const h = max(1.2, hoehe); g.save(); g.shadowColor = '#000a'; g.shadowBlur = 18; g.translate(0, -h); block(h, 1); g.restore();
  if (!zu) { g.save(); g.translate(B, -h); g.rotate(dreh); g.shadowColor = '#0008'; g.shadowBlur = 14; block(h, klapp < .5 ? 1 : 0, klapp > .5); g.restore(); }
  g.restore();
  if (setz > 0) { g.fillStyle = '#fff3d8'; const r = rauschen(n); for (let i = 0; i < 22; i++) { const v = r() < .5 ? -1 : 1, e = 1 - setz, d = (.3 + r()) * B * .7 * raus(e); g.globalAlpha = setz * .7; g.beginPath(); g.arc(cx + v * (B * .5 + d), y0 - hoehe * .5 - r() * 18 * e + 14 * e * e, 1 + r() * 1.6, 0, PI * 2); g.fill(); } g.globalAlpha = 1; }
  return { fertig: t > 3250, zu };
}
let wolken = {};
function wolke(F, i) { if (wolken.l !== F.l) wolken = { l: F.l }; return wolken[i] ||= wolkenBild(F, 60 + i); }
