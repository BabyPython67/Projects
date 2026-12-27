// Der Ort als Ganzes: hält die gemalten Teile bereit und zeichnet sie in jeder Neigung,
// vom Blick senkrecht von oben (kipp 0, am Tisch) bis zum Blick ins Land (kipp 1, nachts).
import * as Z from './buehne.js';
import * as O from './ort.js';
import * as R from './regeln.js';
import { farben } from './bild.js';
import { rgb1, misch } from './malen.js';
import { pflanzenBild, obenGroesse, wuchs, beiRaeumen } from './pflanzen.js';

export const PER = .15, FLACH = .4;
let W = 1, H = 1, P = 1, teile = null;
beiRaeumen(l => Z.weg(...l));

let fest = null;
export const vergessen = () => { teile = fest = null; };
export function vorbereiten(s, w, h, p) {
  W = w; H = h; P = p;
  const nr = s.land.nr, F = farben(s), k = `${nr}|${w}|${h}|${p}|${s.tag?.offen ? 1 : 0}`;
  if (!teile || teile.k !== k) {
    if (teile) { Z.weg(teile.himmel, teile.ferne, teile.busch, teile.vorn, teile.umland, ...teile.wolken); Z.wegT(teile.hoehe); Z.wolkeWeg(teile.sterne); }
    const q = Math.min(p, 1.5), nrG = O.gesicht(nr), feld = O.hoehenfeld(nr);
    teile = {
      k, F, nr, seeK: null, dekorK: '', himmel: O.himmel(16, 512, F), ferne: O.ferne(Math.min(2200, w * q), Math.min(1100, h * .5 * q), F, nr), busch: O.buschBild(F, nr, 128), vorn: O.vordergrund(Math.min(2200, w * q), Math.min(900, vornHoehe() * q), F, nr),
      wolken: Array.from({ length: nrG.wolken }, (_, i) => O.wolkenBild(F, nr * 10 + i)), hoehe: Z.feld(256, feld), feld, umland: O.umland(Math.min(1500, Math.round(Math.min(w, h) * p * 2.1)), F, nr, feld), sterne: Z.wolke(O.sterne(nr))
    };
  }
  landNeu(s);
}
const vornHoehe = () => Math.min(H * .3, W * .62);
export function landNeu(s) { // nach jeder Nacht: die neue Spur, neue Büschel um neue Pflanzen
  const t = teile, px = Math.min(1500, Math.round(Math.min(W, H) * P * 1.05)), k = `${s.nacht}|${px}|${s.ausbau.land}|${s.pflanzen.length}`; if (t.dekorK === k) return; t.dekorK = k;
  Z.weg(t.dekor, t.see); Z.wolkeWeg(t.bueschel); t.dekor = O.dekor(s, px); t.see = O.see(s, px);
  const wa = R.wasser(s), rp = R.radius(s), hoehe = (x, y) => { const i = Math.min(255, Math.max(0, Math.floor((x + 3.4) / 6.8 * 256))), j = Math.min(255, Math.max(0, Math.floor((y + 3.4) / 6.8 * 256))); return stufeHoehe(Math.floor(t.feld[(j * 256 + i) * 2] * O.LAGEN)) - stufeHoehe(O.LAGEN); };
  t.bueschel = Z.bueschel(O.buschOrte(t.nr, (x, y) => !R.imWasser(wa, x, y) && s.pflanzen.every(p => Math.hypot(p.x - x, p.y - y) > rp * .75), hoehe));
}
// Höhe einer Papierlage über der tiefsten; das Land selbst liegt auf 0
const DICKE = .062, stufeHoehe = l => l * DICKE;

// ---------- Punkt im Land -> Bildschirm ----------
export function punkt(v, x, y, z = 0) { const s = 1 / (1 - y * PER * v.kipp); return [v.gx + x * v.R * s, v.gy + y * v.R * (1 + (FLACH - 1) * v.kipp) * s - z * v.R * v.kipp * s, s]; }
export const flach = v => 1 + (FLACH - 1) * v.kipp;

// ---------- Zeichnen ----------
// v: { gx, gy, R, kipp, leucht, rund, zeiger, dunkel, zeit, licht, mx, my, weit }
export function hintergrund(v) {
  const t = teile, a = v.kipp, dy = (v.oy || 0);
  Z.bild(t.himmel, -2, -2, W + 4, H + 4); if (a < .02) return;

  const mond = rgb1(t.F.l);
  Z.wolkeZeichnen('sterne', t.sterne, { uZeit: v.zeit / 1000, uStark: a * (1 - .35 * v.rund), uMond: mond, uO: [(v.ox || 0) * .06, dy * .06] });
  if (v.rund > 0) { const g = v.r * 7.4; Z.bild(hofBild(), v.mx - g / 2, v.my - g / 2, g, g, { a: v.rund * .34 * a, farbe: [mond[0], mond[1] * .82, mond[2] * .6], plus: 1 }); }
  v.himmel?.(v, a); // was in besonderen Nächten hinter den Bergen steht
  const fuss = punkt({ ...v, kipp: 1 }, 0, -2.2, 0)[1] + H * .02, hh = Math.min(H * .5, Math.max(H * .3, fuss * 1.12)); Z.bild(t.ferne, -W * .03 + (v.ox || 0) * .14, fuss - hh * .78 + (1 - a) * hh * .6, W * 1.06, hh, { a });
  t.wolken.forEach((w, i) => { const b = Math.min(W, H) * (.36 + i % 3 * .1), s = i % 2 ? 1 : -1, x = W / 2 + s * (W * .33 + (i >> 1) * W * .05) + Math.sin(v.zeit / 23000 + i * 2) * W * .05 + (v.ox || 0) * .2, y = H * (.1 + i * .1) + dy * .2 - (1 - a) * H * .4; Z.bild(w, x - b / 2, y, b, b * .46, { a: a * .85, farbe: [1 + v.rund * .25, 1 + v.rund * .2, 1 + v.rund * .1] }); });
}
let hof = null;
export function hofBild() { // weicher Lichtschein
  if (hof) return hof; hof = document.createElement('canvas'); hof.width = hof.height = 256; const g = hof.getContext('2d'), v = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let i = 0; i <= 12; i++) { const t = i / 12; v.addColorStop(t, `rgba(255,255,255,${((1 - t) ** 2.4 * .8).toFixed(3)})`); } g.fillStyle = v; g.fillRect(0, 0, 256, 256); return hof;
}
// teil 'unten': nur die Lagen des Umlands, 'oben': nur das Land selbst
export function boden(v, teil = '') {
  const t = teile, F = t.F, u = {
    uO: [v.gx, v.gy], uR: v.R, uQ: FLACH, uPer: PER, uKipp: v.kipp, uHoehe: t.hoehe, uDekor: Z.tex(t.dekor), uLicht: v.licht, uWasser: t.see ? Z.tex(t.see) : null, uSee: t.see ? 1 : 0, uNass: rgb1(F.w),
    uTief: rgb1(misch(F.b, F.h[0], .62)), uGrund: rgb1(misch(F.b, F.bh, .42)), uHell: rgb1(misch(F.bh, F.l, .12)), uDunst: rgb1(O.dunst(F)), uMond: rgb1(F.l), uLagen: O.LAGEN, uLeucht: v.leucht, uRund: v.rund, uZeit: v.zeit / 1000, uZeiger: v.zeiger ?? -1, uDunkel: v.dunkel
  };
  const oben = v.kipp < .02 ? 0 : punkt({ ...v, kipp: v.kipp }, 0, -3.35, 0)[1] - 4;
  Z.boden({ ...u, uUmland: Z.tex(t.umland), uOben: Math.max(-4, Math.min(H - 2, oben)), uDicke: DICKE, uLampe: v.lampe || 0, uVon: teil === 'oben' ? O.LAGEN : 0, uBis: O.LAGEN - (teil === 'unten' ? 1 : 0) });
}
// Steht die Kamera still, liegt der Boden als fertiges Bild bereit
export function bodenFest(v, marke) {
  const q = Z.schaerfe(), b = Math.round(W * q), h = Math.round(H * q), k = [marke, v.gx, v.gy, v.R, teile.k, teile.dekorK].join('|');
  if (!fest || fest.b !== b || fest.h !== h) { Z.zwischenbildWeg(fest); fest = Z.zwischenbild(b, h); } if (fest.k !== k) { fest.k = k; Z.hinein(fest, () => boden(v)); }
  Z.bild(fest.t, 0, 0, W, H, { teil: Z.KOPFUEBER });
}
export function bueschel(v, starker = 1) { const t = teile; if (v.kipp < .05) return; Z.bueschelZeichnen(t.bueschel, { uB: Z.tex(t.busch), uO: [v.gx, v.gy], uR: v.R, uQ: FLACH, uPer: PER, uKipp: v.kipp, uZ: 0, uZeit: v.zeit / 1000, uGr: v.R, uLicht: v.licht, uMond: rgb1(t.F.l), uLeucht: v.leucht, uDunkel: v.dunkel, uStark: starker, uRund: v.rund }); }
export function vorn(v) { const t = teile, h = vornHoehe(); if (v.kipp < .02) return; const y = H - h * v.kipp + (v.oy || 0) * -.12; Z.bild(t.vorn, -W * .02, y, W * 1.04, h * 1.02, { a: v.kipp, wieg: Math.sin(v.zeit / 2600) * 3, farbe: [.8 + v.rund * .3, .8 + v.rund * .3, .8 + v.rund * .3] }); }

// Pflanzengröße im Land
export const pflanzenGroesse = (s, v, p) => Math.max(38, (v.rp || R.radius(s)) * v.R * 5.1) * wuchs(p.art, p.lv);
// l: [{ p, offen, hell, a, sprung, wach, plus }], hinten zuerst
export function pflanzen(l, s, v) {
  const t = teile, F = t.F, mond = rgb1(F.l), hoch = v.kipp ** .8, dunkel = 1 - v.dunkel;
  for (const o of l) {
    const p = o.p, [x, y, k] = punkt(v, p.x, p.y), g = pflanzenGroesse(s, v, p) * k * (o.gr ?? 1), a = o.a ?? 1; if (a < .01 || g < 2) continue;
    if (v.kipp < .98) { const b = obenGroesse(p, t.nr, (v.rp || R.radius(s)) * v.R) * k; Z.bild(pflanzenBild(p, F, t.nr, b * P, 'oben', 1), x - b / 2, y - b / 2 * flach(v), b, b * flach(v), { a: a * (1 - v.kipp) * (o.matt ?? 1) }); }
    if (v.kipp < .02) continue;
    const h = o.hell ?? 0, amb = [.42 + dunkel * .5 + v.rund * .16, .5 + dunkel * .42 + v.rund * .14, .62 + dunkel * .32 + v.rund * .08], ruh = p.ruht > 0 && p.art !== 's' ? .62 : 1, farbe = amb.map((c, i) => c * ruh + h * (.5 + mond[i] * .42));
    Z.bild(schattenBild(), x - g * .3, y - g * .1, g * .6, g * .2, { a: a * .55 * v.kipp });
    const b = pflanzenBild(p, F, t.nr, g * P, 'seite', o.offen ?? 0, { wach: o.wach }), wieg = 'spxv'.includes(p.art) ? 0 : (Math.sin(v.zeit / 1150 + p.x * 4 + p.id * 1.7) * .035 + Math.sin(v.zeit / 470 + p.id * 3.1) * .012) * g, atem = p.art === 's' && !o.wach ? 1 + Math.sin(v.zeit / 900 + p.id) * .02 : 1, stauch = o.stauch ?? 1;
    if (o.schein) { const q = g * 1.9; Z.bild(hofBild(), x - q / 2, y - g * .82 * hoch - q / 2, q, q, { a: o.schein * (v.schein ?? .4) * a, farbe: rgb1(F.f[0]), plus: 1 }); }
    Z.bild(b, x - g / 2, y - g * .96 * hoch * atem * stauch - (o.sprung || 0), g, g * hoch * atem * stauch, { a: a * v.kipp, farbe, wieg, plus: 0 });
  }
}
let sch = null;
function schattenBild() { if (sch) return sch; sch = document.createElement('canvas'); sch.width = sch.height = 64; const g = sch.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, 'rgba(2,5,12,.85)'); v.addColorStop(1, 'rgba(2,5,12,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); return sch; }
export const teileJetzt = () => teile;

// ---------- Licht: weiche Masken aus dem gerasterten Mond ----------
export function lichtTextur(raster) {
  const N = raster.N, roh = new Float32Array(N * N); for (let i = 0; i < roh.length; i++) roh[i] = raster.wem[i] >= 0 ? 1 : 0;
  const w = (quelle, r) => { let a = quelle; for (let d = 0; d < 3; d++) { const b = new Float32Array(N * N), c = new Float32Array(N * N), n = 2 * r + 1; for (let y = 0; y < N; y++) { let s = 0; for (let x = -r; x < N; x++) { s += x + r < N ? a[y * N + x + r] : 0; if (x > r) s -= a[y * N + x - r - 1]; if (x >= 0) b[y * N + x] = s / n; } } for (let x = 0; x < N; x++) { let s = 0; for (let y = -r; y < N; y++) { s += y + r < N ? b[(y + r) * N + x] : 0; if (y > r) s -= b[(y - r - 1) * N + x]; if (y >= 0) c[y * N + x] = s / n; } } a = c; } return a; };
  const eng = w(roh, 1), breit = w(roh, 9), f = new Float32Array(N * N * 2); for (let i = 0; i < eng.length; i++) { f[i * 2] = eng[i]; f[i * 2 + 1] = Math.min(1, breit[i] * 1.6); }
  return Z.feld(N, f);
}
