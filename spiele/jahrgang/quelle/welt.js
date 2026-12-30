// Der Schacht: Wendeltreppe um einen offenen Kern, neun Ebenen, hinter jeder Tür ein Gewölbe.
import * as THREE from 'three';
import { EBENEN } from './daten.js';
import { WINKEL, HOEHE, RAUM, PODEST, STUFE_W, WAND, KERN, TIEFSTE, HOEHLE, GANG, bodenHoehe, ausRaum, punkt } from './geo.js';
import { Netz, WELT, wandstoff, rausch } from './bau.js';
import { stoff, wuerfel } from './stoff.js';

const PI = Math.PI, V = THREE.Vector3;
// Farbe von Nebel und Türschein je Ebene: ein Verlauf vom Tageslicht bis zur Glut und zum Gold am Grund.
export const NEBEL = [0x222c33, 0x1f2422, 0x10211f, 0x241318, 0x141f12, 0x0a2129, 0x2a1e24, 0x1c0b08, 0x241707];
const SCHEIN = [[.75,.9,1.05],[1.25,.85,.42],[.35,.95,.80],[1.25,.42,.30],[.62,1.1,.30],[.28,.85,1.25],[1.25,.80,.86],[1.5,.42,.12],[1.4,.85,.32]];
const STIL = ['mauer','mauer','ziegel','ziegel','bruch','bruch','fels','fels','fels'];
const TH = 0.72, TS = 1.72; // Türöffnung: halbe Breite, Kämpferhöhe des Bogens
const bogen = d => TS + Math.sqrt(Math.max(0, TH * TH - d * d));
const decke = w => w - 2 * PI < WINKEL[0] - PODEST ? 4.7 : bodenHoehe(w - 2 * PI) - 0.34;
const naheTreppe = y => 1 - 0.55 * Math.exp(-y * 2.6);

export function ladeTexturen(pfad, fertig) {
  const l = new THREE.TextureLoader(), t = {}; const namen = ['mauer','ziegel','bruch','fels','boden','holz','erde']; let offen = namen.length * 2;
  for (const n of namen) for (const k of ['f','n']) { const x = l.load(`${pfad}bilder/${n}_${k}.webp`, () => --offen || fertig?.(), undefined, () => --offen || fertig?.()); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; if (k === 'f') x.colorSpace = THREE.SRGBColorSpace; t[n + '_' + k] = x; }
  return t;
}

export class Welt {
  constructor(szene, tex) {
    this.szene = szene; this.tex = tex; this.ebenen = []; this.plaetze = {}; this.tippbar = []; this.beweglich = []; this.hindernisse = Array.from({ length: 9 }, () => []);
    this.mats = {};
    for (const s of ['mauer','ziegel','bruch','fels']) this.mats[s] = wandstoff({ f: tex[s + '_f'], n: tex[s + '_n'], moos: { mauer: .55, ziegel: .7, bruch: .85, fels: 0 }[s], nass: { mauer: 0, ziegel: .25, bruch: .8, fels: .5 }[s], farbe: { mauer: 0xf2eee6, ziegel: 0xe6d6cc, bruch: 0xe8eae4, fels: 0xffffff }[s], nk: 1.15 });
    this.mats.boden = wandstoff({ f: tex.boden_f, n: tex.boden_n, nass: .45, moos: .18, farbe: 0xfaf2ea, nk: 1.1 }); this.mats.holz = wandstoff({ f: tex.holz_f, n: tex.holz_n, rau: .8 });
    this.mats.erde = wandstoff({ f: tex.erde_f, n: tex.erde_n, farbe: 0xb99c80 });
    this.mats.sims = wandstoff({ f: tex.mauer_f, n: tex.mauer_n, farbe: 0xd8d6cc, nk: .6, moos: .3 });
    NEBEL.forEach((c, i) => WELT.uNebel.value[i].set(c));
    for (let e = 0; e <= TIEFSTE; e++) this.baueEbene(e);
    this.baueKuppel(); this.baueHoehle(); this.baueStaub(); this.baueGitter();
  }
  mesh(netz, mat, lampen, wurf = false, gr = this.szene) { if (netz.leer) return null; const m = new THREE.Mesh(netz.fertig(lampen), this.mats[mat] || mat); m.receiveShadow = true; m.castShadow = wurf; m.matrixAutoUpdate = false; gr.add(m); return m; }

  baueEbene(e) {
    const gr = new THREE.Group(); gr.matrixAutoUpdate = false; this.szene.add(gr); this.ebenen[e] = gr;
    const A = WINKEL[e], a0 = A - PODEST, a1 = e < TIEFSTE ? WINKEL[e + 1] - PODEST : A; const y0 = HOEHE[e], stil = STIL[e];
    const wand = new Netz(), boden = new Netz(), sims = new Netz();
    const frei = w => e === 7 && w > A + PODEST + 0.9; // unter dem Flöz öffnet sich der Schacht zur Höhle
    if (e < TIEFSTE) {
      // Außenwand: links und rechts der Tür, über der Tür, dann der Treppe entlang
      const dw = TH / WAND; const wf = (wa, wb, unten, oben) => (s, t) => { const w = wa + (wb - wa) * s, yu = unten(w), yo = oben(w); return [Math.cos(w) * WAND, yu + (yo - yu) * t, Math.sin(w) * WAND]; };
      const uvW = (s, t, q) => [Math.atan2(q[2], q[0]) * WAND, q[1]];
      const scha = (s, t) => naheTreppe(t * 4.6) * (1 - 0.35 * Math.exp(-(1 - t) * 9));
      const stueck = (wa, wb, u, o, n) => { // Winkelnaht bei ±PI vermeiden: UV aus dem Winkel selbst
        const f = wf(wa, wb, u, o); wand.flaeche(f, n, 11, { schatten: scha, uvf: (s, t, q) => [(wa + (wb - wa) * s) * WAND, q[1]], nach: 'achse' }); };
      const bu = w => bodenHoehe(w) - 0.12;
      stueck(a0, A - dw, bu, decke, 3); stueck(A + dw, A + PODEST, bu, decke, 3);
      stueck(A - dw, A + dw, w => y0 + bogen((w - A) * WAND), decke, 10);
      const ende = e === 7 ? A + PODEST + 0.9 : a1; const n = Math.ceil((ende - A - PODEST) * 7.5); stueck(A + PODEST, ende, bu, decke, n);
      if (e === 7) { // Der Schacht bleibt Fels bis zur Höhlendecke; erst darunter öffnet er sich, mit rauer Kante
        const um = 2 * PI + A + PODEST, kante = w => HOEHE[TIEFSTE] + 7.75 + .16 * Math.sin(w * 5.1) + .10 * Math.sin(w * 11.7 + 1), unten = w => Math.min(kante(w), decke(w) - .02);
        stueck(ende, um, unten, decke, Math.ceil((um - ende) * 7.5)); wand.flaeche((s, t) => { const w = ende + (um - ende) * s; return [Math.cos(w) * (WAND + t * .95), unten(w) + .12 * Math.sin(t * PI), Math.sin(w) * (WAND + t * .95)]; }, Math.ceil((um - ende) * 7.5), 3, { nach: 'runter', beule: .05, schatten: (s, t) => .8 - .5 * t, uvf: (s, t) => [(ende + (um - ende) * s) * WAND, t] }); }
      // Türlaibung und Gewölbe des Durchgangs
      const prof = t => { const l1 = TS, l2 = PI * TH, g = l1 * 2 + l2, x = t * g; if (x < l1) return [-TH, x]; if (x < l1 + l2) { const p = PI - (x - l1) / TH; return [Math.cos(p) * TH, TS + Math.sin(p) * TH]; } return [TH, l1 - (x - l1 - l2)]; };
      wand.flaeche((s, t) => { const [u, y] = prof(s); const p = ausRaum(e, u, -0.06 + t * (GANG + 0.1)); return [p.x, y0 + y - (y < 0.02 ? 0.1 : 0), p.z]; }, 22, 3, { schatten: (s, t) => 0.45 + 0.3 * Math.abs(t - 0.5), nach: 'runter', beule: 0.02 });
      // Bogensteine um die Tür
      const mit = ausRaum(e, 0, -0.02); const st = 15; for (let k = 0; k < st; k++) { const p0 = PI - k / st * PI, p1 = PI - (k + 0.94) / st * PI; const ri = TH - 0.01, ra = TH + 0.27 + (k % 2) * 0.05; const vv = [-0.12, 0.0];
        const ecke = (r, p, v) => { const q = ausRaum(e, Math.cos(p) * r, v); return [q.x, y0 + TS + Math.sin(p) * r, q.z]; };
        sims.flaeche((s, t) => ecke(ri + (ra - ri) * t, p0 + (p1 - p0) * s, vv[0]), 1, 1, { nach: 'achse', beule: 0.012 }); sims.flaeche((s, t) => ecke(ri, p0 + (p1 - p0) * s, vv[0] + 0.2 * t), 1, 1, { nach: m => [mit.x - m[0], y0 + TS - m[1], mit.z - m[2]], beule: 0.012 }); sims.flaeche((s, t) => ecke(ra, p0 + (p1 - p0) * s, vv[0] + 0.2 * t), 1, 1, { nach: m => [m[0] - mit.x, m[1] - y0 - TS, m[2] - mit.z], beule: 0.012 }); }
      for (const sg of [-1, 1]) for (let k = 0; k < 5; k++) { const yk = y0 + k * TS / 5, hb = TS / 5 * 0.95, br = 0.24 + (k % 2) * 0.07; const q = (u, y, v) => { const p = ausRaum(e, u, v); return [p.x, y, p.z]; }; const u0 = sg * (TH - 0.01), u1 = sg * (TH + br);
        sims.flaeche((s, t) => q(u0 + (u1 - u0) * s, yk + hb * t, -0.12), 1, 1, { nach: 'achse', beule: 0.012 }); sims.flaeche((s, t) => q(u1, yk + hb * t, -0.12 + 0.2 * s), 1, 1, { nach: m => [m[0] - mit.x, 0, m[2] - mit.z], beule: 0.012 }); sims.flaeche((s, t) => q(u0, yk + hb * t, -0.12 + 0.2 * s), 1, 1, { nach: m => [mit.x - m[0], 0, mit.z - m[2]], beule: 0.012 }); sims.flaeche((s, t) => q(u0 + (u1 - u0) * s, yk + hb, -0.12 + 0.2 * t), 1, 1, { nach: 'hoch', beule: 0.012 }); }
      // Podest und Stufen
      const streifen = (wa, wb, y, n, sch) => boden.flaeche((s, t) => { const w = wa + (wb - wa) * s, r = KERN + (WAND + 0.05 - KERN) * t; return [Math.cos(w) * r, y, Math.sin(w) * r]; }, n, 7, { nach: 'hoch', beule: 0.014, schatten: sch, uvf: (s, t, q) => [q[0], q[2]] });
      const rand = (s, t) => 1 - 0.5 * Math.exp(-(1 - t) * 7) - 0.3 * Math.exp(-t * 9); streifen(a0, A + PODEST, y0, 7, rand);
      const sa = A + PODEST, sb = a1, anz = Math.round((sb - sa) / STUFE_W), dwS = (sb - sa) / anz;
      for (let k = 0; k < anz; k++) { const wa = sa + k * dwS, y = bodenHoehe(wa + dwS) + 0.0, yv = bodenHoehe(wa); const tief = 0.016 * Math.sin(k * 7.3);
        boden.flaeche((s, t) => { const w = wa - 0.012 + (dwS + 0.016) * s, r = KERN + (WAND + 0.05 - KERN) * t; const mulde = -0.018 * Math.exp(-(((r - 3.25) / 0.6) ** 2)) * (1 - s) ; return [Math.cos(w) * r, y + 0.008 + tief * 0.3 + mulde - (s < 0.01 ? 0.012 : 0), Math.sin(w) * r]; }, 7, 6, { nach: 'hoch', beule: 0.012, schatten: (s, t) => rand(s, t) * (s > .9 ? 1.45 : .42 + .5 * Math.min(1, s * 1.5)), uvf: (s, t, q) => [q[0] + k * 0.37, q[2]] });
        boden.flaeche((s, t) => { const w = wa - 0.012, r = KERN + (WAND + 0.05 - KERN) * s; return [Math.cos(w) * r, y + (yv - y + 0.008) * (1 - t) - 0.0, Math.sin(w) * r]; }, 6, 1, { nach: m => [-Math.sin(wa), 0, Math.cos(wa)], beule: 0.01, schatten: (s, t) => 0.62 * (0.7 + 0.3 * (1 - t)), uvf: (s, t, q) => [s * 2.6 + k * 0.7, t * 0.17] }); }
      // Unterseite der Wendel
      const nu = Math.ceil((a1 - a0) * 7); wand.flaeche((s, t) => { const w = a0 + (a1 - a0) * s, r = KERN + (WAND - KERN) * t; return [Math.cos(w) * r, bodenHoehe(w) - 0.34 + 0.10 * Math.sin(t * PI), Math.sin(w) * r]; }, nu, 5, { nach: 'runter', schatten: (s, t) => 0.55 + 0.25 * Math.sin(t * PI), uvf: (s, t, q) => [(a0 + (a1 - a0) * s) * 3.3, t * 2.6] });
      if (e === 0) wand.flaeche((s, t) => { const r = KERN + (WAND - KERN) * s; return [Math.cos(a0) * r, -0.4 + 5.2 * t, Math.sin(a0) * r]; }, 6, 10, { nach: [-Math.sin(a0), 0, Math.cos(a0)], schatten: (s, t) => naheTreppe(t * 5) });
      // Brüstung, Säulen und Bögen zum Kern hin
      const ri = KERN, ra = KERN + 0.24, br = w => bodenHoehe(w) + 0.86, np = Math.ceil((a1 - a0) * 9);
      const ring = (r, yu, yo, um, nt = 2, sch = 1) => sims.flaeche((s, t) => { const w = a0 + (a1 - a0) * s, u = yu(w); return [Math.cos(w) * r, u + (yo(w) - u) * t, Math.sin(w) * r]; }, np, nt, { nach: um ? 'weg' : 'achse', beule: 0.018, schatten: (s, t) => sch * (0.6 + 0.4 * t), uvf: (s, t, q) => [(a0 + (a1 - a0) * s) * 2.1, q[1]] });
      ring(ra, w => bodenHoehe(w) - 0.02, br, true); ring(ri, w => bodenHoehe(w) - 0.36, br, false, 3, .9);
      sims.flaeche((s, t) => { const w = a0 + (a1 - a0) * s, r = ri - 0.05 + (ra - ri + 0.1) * t; return [Math.cos(w) * r, br(w) + 0.05 * Math.sin(t * PI) + 0.03, Math.sin(w) * r]; }, np, 3, { nach: 'hoch', beule: 0.014 });
      for (const [r, um] of [[ra + 0.05, true], [ri - 0.05, false]]) sims.flaeche((s, t) => { const w = a0 + (a1 - a0) * s; return [Math.cos(w) * r, br(w) - 0.06 + 0.09 * t, Math.sin(w) * r]; }, np, 1, { nach: um ? 'weg' : 'achse', beule: 0.012 });
      const jo = PI / 5, k0 = Math.ceil(a0 / jo - .5 - 1e-6), k1 = Math.ceil(a1 / jo - .5 - 1e-6); const saeule = new THREE.CylinderGeometry(0.085, 0.10, 1, 10, 3), platte = new THREE.BoxGeometry(0.30, 0.10, 0.30);
      const spring = w => decke(w) - 1.05;
      for (let k = k0; k < k1; k++) { const w = (k + .5) * jo, rm = KERN + 0.12, u = br(w) + 0.05, o = spring(w); const x = Math.cos(w) * rm, z = Math.sin(w) * rm; const setz = (g, sy, y) => { const c = g.clone(); if (sy > 1.5) { const uv = c.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * .55, uv.getY(q) * sy * .85); } c.scale(1, sy, 1); c.rotateY(-w); c.translate(x, y, z); return c; };
        sims.dazu(setz(saeule, o - u - 0.16, (o + u) / 2), (X, Y) => 0.7 + 0.3 * Math.min(1, (Y - u) * 1.2), .5); sims.dazu(setz(platte, 1, u + 0.04), 0.85, .15); sims.dazu(setz(platte, 1.1, o - 0.05), 0.75, .15);
        const wb = w + jo, m = 8; const bo = s => { const x = (s - 0.5) * 2; return Math.sqrt(Math.max(0, 1 - x * x)) * 0.80; }; const ab = s => { const ww = w + (wb - w) * s; return Math.min(decke(ww) - 0.02, spring(w) + (spring(wb) - spring(w)) * s + bo(s)); };
        if (wb <= a1 + jo) for (const [r, um] of [[ra, true], [ri, false]]) sims.flaeche((s, t) => { const ww = w + (wb - w) * s, y = ab(s); return [Math.cos(ww) * r, y + (decke(ww) + 0.03 - y) * t, Math.sin(ww) * r]; }, m, 2, { nach: um ? 'weg' : 'achse', beule: 0.014, schatten: () => 0.8, uvf: (s, t, q) => [(w + (wb - w) * s) * 2.1, q[1]] });
        sims.flaeche((s, t) => { const ww = w + (wb - w) * s, r = ri + (ra - ri) * t; return [Math.cos(ww) * r, ab(s), Math.sin(ww) * r]; }, m, 1, { nach: 'runter', beule: 0.014, schatten: () => 0.6 }); }
      if (e === 7) { // frei hängender Lauf: zweite Brüstung außen
        const f0 = A + PODEST + 0.9, nn = Math.ceil((a1 - f0) * 8); for (const [r, um] of [[WAND - 0.02, false], [WAND + 0.2, true]]) sims.flaeche((s, t) => { const w = f0 + (a1 - f0) * s; return [Math.cos(w) * r, bodenHoehe(w) - 0.4 + 1.1 * t, Math.sin(w) * r]; }, nn, 3, { nach: um ? 'weg' : 'achse', beule: 0.03 });
        sims.flaeche((s, t) => { const w = f0 + (a1 - f0) * s, r = WAND - 0.04 + 0.26 * t; return [Math.cos(w) * r, bodenHoehe(w) + 0.7, Math.sin(w) * r]; }, nn, 1, { nach: 'hoch', beule: 0.02 }); }
    }
    const tuer = ausRaum(e, 0, -0.9); const f = SCHEIN[e]; const lampen = e < TIEFSTE ? [{ x: tuer.x, y: y0 + 1.5, z: tuer.z, f, kraft: 1.5, weit: 7 }, { ...punkt(A + 2.6, 3.6), y: bodenHoehe(A + 2.6) + 2.3, f: SCHEIN[Math.min(8, e + 1)].map((x, i) => (x + f[i]) * 0.5), kraft: 0.5, weit: 6 }] : [];
    if (e <= 1) lampen.push({ x: 0, y: 3.4, z: 0, f: [.75, .92, 1.1], kraft: 3.4, weit: 12 });
    this.mesh(wand, stil, lampen, false, gr); this.mesh(boden, 'boden', lampen, false, gr); this.mesh(sims, 'sims', lampen, true, gr);
    if (RAUM[e]) this.baueRaum(e, gr);
  }

  baueRaum(e, gr) {
    const m = RAUM[e], y0 = HOEHE[e], stil = e === 0 ? 'mauer' : STIL[e], wand = new Netz(), boden = new Netz(), sims = new Netz(); const hb = m.b / 2, rise = hb * 0.66;
    const ort = (u, y, v) => { const p = ausRaum(e, u, v); return [p.x, y0 + y, p.z]; };
    const prof = (t, inn = 0) => { const h = hb - inn, l1 = m.k, l2 = PI * (h + rise) / 2, g = 2 * l1 + l2, x = t * g; if (x < l1) return [-h, x]; if (x < l1 + l2) { const p = PI - (x - l1) / l2 * PI; return [Math.cos(p) * h, m.k + Math.sin(p) * (rise - inn)]; } return [h, l1 - (x - l1 - l2)]; };
    const top = u => m.k + Math.sqrt(Math.max(0, 1 - (u / hb) ** 2)) * rise; const umf = 2 * m.k + PI * (hb + rise) / 2;
    const ecke = (s, t) => { const y = prof(s)[1], v = t * (m.l - GANG); return naheTreppe(y) * (1 - 0.4 * Math.exp(-v * 2.2)) * (1 - 0.4 * Math.exp(-(m.l - GANG - v) * 2.2)); };
    wand.flaeche((s, t) => { const [u, y] = prof(s); return ort(u, y - (y < 0.01 ? 0.08 : 0), GANG - .1 + t * (m.l - GANG + .2)); }, 30, Math.ceil(m.l * 2), { nach: 'runter', schatten: ecke, uvf: (s, t) => [t * (m.l - GANG), s * umf], beule: STIL[e] === 'fels' ? 0.09 : 0.035 });
    const stirn = (v, um, tuer) => { const n = 24; const seg = (ua, ub, unten, nn) => wand.flaeche((s, t) => { const u = ua + (ub - ua) * s, a = unten(u), b = Math.max(a, top(u) + .14); return ort(u, a + (b - a) * t, v); }, nn, 8, { nach: um, schatten: (s, t) => naheTreppe(t * 3) * 0.9, uvf: (s, t, q) => [(ua + (ub - ua) * s), q[1]], beule: STIL[e] === 'fels' ? 0.09 : 0.035 });
      if (!tuer) seg(-hb, hb, () => -0.08, n); else { seg(-hb, -TH, () => -0.08, 8); seg(TH, hb, () => -0.08, 8); seg(-TH, TH, u => bogen(u), 10); } };
    const ru = [Math.cos(WINKEL[e]), 0, Math.sin(WINKEL[e])]; stirn(m.l, ru.map(x => -x), false); stirn(GANG, ru, true);
    boden.flaeche((s, t) => ort(-hb + m.b * s, 0, GANG + t * (m.l - GANG)), Math.ceil(m.b * 2), Math.ceil(m.l * 2), { nach: 'hoch', beule: 0.02, uvf: (s, t, q) => [q[0], q[2]], schatten: (s, t) => 1 - 0.55 * Math.exp(-Math.min(s, 1 - s) * m.b * 2.2) - 0.35 * Math.exp(-Math.min(t, 1 - t) * m.l * 2) });
    boden.flaeche((s, t) => ort(-TH + 2 * TH * s, 0, -0.1 + t * (GANG + 0.12)), 3, 3, { nach: 'hoch', beule: 0.012, uvf: (s, t, q) => [q[0], q[2]], schatten: () => 0.6 });
    // Gurtbögen
    if (e < 6) for (let g = 1; g <= 2; g++) { const v = e === 0 ? [0, 1.5, 5.78][g] : GANG + (m.l - GANG) * g / 3 - 0.2; sims.flaeche((s, t) => { const [u, y] = prof(s, 0.13); return ort(u, y, v + 0.4 * t); }, 26, 1, { nach: 'runter', beule: 0.015, uvf: (s, t) => [t * 0.4, s * umf], schatten: (s) => naheTreppe(prof(s)[1]) }); for (const [vv, um] of [[v, [-Math.cos(WINKEL[e]), 0, -Math.sin(WINKEL[e])]], [v + 0.4, [Math.cos(WINKEL[e]), 0, Math.sin(WINKEL[e])]]]) sims.flaeche((s, t) => { const [u, y] = prof(s, 0.13 * (1 - t)); return ort(u, y, vv); }, 26, 1, { nach: um, beule: 0.015, uvf: (s, t) => [t * 0.13, s * umf], schatten: () => 0.7 }); }
    // Lampen je Raum
    const f = SCHEIN[e], L = []; const lp = (u, y, v, fa, kraft, weit) => { const p = ausRaum(e, u, v); L.push({ x: p.x, y: y0 + y, z: p.z, f: fa, kraft, weit }); };
    if (e === 0) { lp(-0.3, 2.5, 5.9, [.8, 1.0, 1.25], 4.2, 9); lp(0, 2.35, 3.2, [1.5, .92, .46], 1.9, 7); }
    else if (e === 7) { lp(-hb + .4, .5, 3, f, 2.4, 7); lp(hb - .4, .4, 5, f, 2.0, 7); }
    else { lp(0, 2.2, m.l * 0.42, f, 2.0, 7.5); lp(0, 1.7, m.l * 0.82, f.map(x => x * 1.05), 2.2, 6); }
    this.lampen = this.lampen || []; this.lampen[e] = L;
    // Stellbord: fünf Plätze an der Rückwand
    const bv = m.l - 0.5, by = e === 4 ? 0.62 : 0.94, holz = new Netz(); const kasten = (u, y, v, bu, h, tv, n, k = 1) => { const g = new THREE.BoxGeometry(bu, h, tv); g.rotateY(-(WINKEL[e] + PI / 2)); const p = ausRaum(e, u, v); g.translate(p.x, y0 + y, p.z); n.dazu(g, .85, k); };
    if (e > 0) {
      if (e === 4) { const erd = new Netz(); kasten(0, .3, bv, 2.9, .5, .72, holz, .8); erd.flaeche((s, t) => ort(-1.36 + 2.72 * s, by - .05 + .05 * Math.sin(s * PI * 5) ** 2 * Math.sin(t * PI), bv - .32 + .64 * t), 30, 6, { nach: 'hoch', beule: .02 }); this.mesh(erd, 'erde', L, false, gr); }
      else if (e >= 5) { kasten(0, by - .09, bv, 2.9, .18, .66, sims, .6); kasten(-1.05, .42, bv, .4, .84, .5, sims, .5); kasten(1.05, .42, bv, .4, .84, .5, sims, .5); }
      else { kasten(0, by - .035, bv, 2.9, .07, .56, holz, .9); kasten(-1.1, .45, bv, .3, .9, .42, sims, .5); kasten(1.1, .45, bv, .3, .9, .42, sims, .5); }
      this.hindernisse[e].push({ u: -.9, v: bv + .1, r: .5 }, { u: 0, v: bv + .1, r: .5 }, { u: .9, v: bv + .1, r: .5 });
      for (let i = 0; i < 5; i++) { const p = ausRaum(e, (i - 2) * 0.54, bv - 0.02); this.plaetze[e + '.' + i] = new V(p.x, y0 + by + (e === 4 ? 0.0 : 0.002), p.z); }
    }
    this.mesh(wand, stil, L, false, gr); this.mesh(boden, 'boden', L, false, gr); this.mesh(sims, 'sims', L, true, gr); this.mesh(holz, 'holz', L, true, gr);
  }

  baueKuppel() {
    const n = new Netz(); // Gewölbe über dem Schacht mit Lichtauge
    n.flaeche((s, t) => { const w = s * 2 * PI - PODEST, r = WAND + (0.85 - WAND) * t, y = 4.7 + 1.5 * Math.sin(Math.acos(Math.min(1, (r - 0.4) / (WAND - 0.4)))); return [Math.cos(w) * r, y, Math.sin(w) * r]; }, 40, 10, { nach: 'runter', uvf: (s, t) => [s * 2 * PI * 3, t * 4.5] });
    const L = [{ x: 0, y: 4.2, z: 0, f: [.75, .95, 1.15], kraft: 3.2, weit: 9 }]; this.mesh(n, 'mauer', L);
    const auge = new THREE.Mesh(new THREE.CircleGeometry(0.9, 32), new THREE.MeshBasicMaterial({ color: 0xcfe6f2, fog: false })); auge.rotation.x = PI / 2; auge.position.y = 6.15; this.szene.add(auge); this.auge = auge;
    const gi = new THREE.Group(); const st = new THREE.MeshStandardMaterial({ color: 0x14181a, roughness: .7, metalness: .6 }); for (let i = -3; i <= 3; i++) for (const d of [0, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(d ? .035 : 1.8, .035, d ? 1.8 : .035), st); b.position.set(d ? i * .24 : 0, 6.1, d ? 0 : i * .24); gi.add(b); } this.szene.add(gi);
    // Lichtkegel, der nach unten im Dunkel verschwindet
    const kg = new THREE.CylinderGeometry(0.62, 1.35, 26, 40, 24, true); kg.translate(0, -13 + 6, 0);
    this.kegel = new THREE.Mesh(kg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uZeit: WELT.uZeit, uF: { value: new THREE.Color(0x9fc8dc) } },
      vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vB; void main(){ vP=position; vec4 w=modelViewMatrix*vec4(position,1.); vB=-w.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*w; }',
      fragmentShader: `varying vec3 vP,vN,vB; uniform float uZeit; uniform vec3 uF; float h(float n){return fract(sin(n)*43758.5);} float n1(float x){float i=floor(x);return mix(h(i),h(i+1.),smoothstep(0.,1.,fract(x)));}
        void main(){ float t=(6.-vP.y)/26.; float k=pow(abs(dot(normalize(vN),normalize(vB))),4.2); float a=atan(vP.z,vP.x); float s=.74+.36*n1(a*2.6+uZeit*.08)*n1(a*5.-uZeit*.05+4.); gl_FragColor=vec4(uF*s*k*.115*pow(max(0.,1.-t),2.4)*smoothstep(1.2,3.2,length(vB))*smoothstep(0.,.06,t+.02),1.); }` }));
    this.szene.add(this.kegel);
    const gl = document.createElement('canvas'); gl.width = gl.height = 64; const c = gl.getContext('2d'), v = c.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, '#fff'); v.addColorStop(.25, 'rgba(255,255,255,.45)'); v.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = v; c.fillRect(0, 0, 64, 64); this.scheinTex = new THREE.CanvasTexture(gl);
  }
  schein(x, y, z, farbe, groesse, staerke = 1, gr = this.szene) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.scheinTex, color: farbe, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: staerke, fog: false })); s.position.set(x, y, z); s.scale.setScalar(groesse); gr.add(s); return s; }

  baueHoehle() {
    const y0 = HOEHE[TIEFSTE], gr = this.ebenen[TIEFSTE], n = new Netz(), b = new Netz(); const R = HOEHLE.aussen + 1.3; const wa = WINKEL[7] + PODEST + 0.9;
    const f = [1.4, .85, .32]; const L = [{ x: 0, y: y0 + 1.2, z: 0, f, kraft: 6, weit: 16 }, { x: 0, y: y0 + 5, z: 0, f: [.5, .35, .2], kraft: 5, weit: 18 }];
    n.flaeche((s, t) => { const w = s * 2 * PI, p = t * PI * 0.5; const r = R * Math.cos(p) + (WAND + 0.1) * (1 - Math.cos(p)); const y = y0 - 0.3 + 8.4 * Math.sin(p); const k = 0.5 * rausch(Math.cos(w) * 3 + 9, y * 0.5, Math.sin(w) * 3 + 9); return [Math.cos(w) * (r + k), y, Math.sin(w) * (r + k)]; }, 64, 16, { nach: m => [-m[0], -(m[1] - y0 - 1), -m[2]], beule: 0.22, schatten: (s, t) => 0.5 + 0.5 * Math.sin(t * PI), uvf: (s, t) => [s * 2 * PI * 7, t * 12] });
    b.flaeche((s, t) => { const w = s * 2 * PI, r = 0.05 + (R + .4) * t; return [Math.cos(w) * r, y0 - (r < 2.5 ? 0.0 : 0) , Math.sin(w) * r]; }, 56, 20, { nach: 'hoch', beule: 0.05, uvf: (s, t, q) => [q[0], q[2]], schatten: (s, t) => 1 - 0.6 * Math.exp(-(1 - t) * 8) });
    void wa; this.mesh(n, 'fels', L, false, gr); this.mesh(b, 'boden', L, false, gr);
    this.grundschein = this.schein(0, y0 + 1.4, 0, 0xffa844, 9, 0.55); this.grundkern = this.schein(0, y0 + .7, 0, 0xffd08a, 3.4, 0.8);
  }

  baueStaub() { // Staub im Kerzenlicht: treibt oben träge, in der Tiefe jagt er
    const n = 260, p = new Float32Array(n * 3), s = new Float32Array(n), z = wuerfel(5); for (let i = 0; i < n; i++) { p[i * 3] = z() * 6; p[i * 3 + 1] = z() * 4; p[i * 3 + 2] = z() * 6; s[i] = z(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    this.staub = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uO: { value: new V() }, uT: { value: 0 }, uF: { value: new THREE.Color(0xffc890) }, uG: { value: 1 } },
      vertexShader: `attribute float aS; uniform vec3 uO; uniform float uT,uG; varying float vA; void main(){ vec3 b=vec3(6.,4.,6.); vec3 q=position+vec3(sin(uT*.31+aS*40.)*.5+uT*.10*(aS-.5),uT*.13*(aS-.35),cos(uT*.27+aS*70.)*.5); q=mod(q-uO,b)-b*.5+uO; vec4 v=viewMatrix*vec4(q,1.); float d=-v.z; vA=smoothstep(3.2,.9,d)*smoothstep(.15,.5,d)*(.35+.65*sin(uT*.9+aS*90.)*sin(uT*.9+aS*90.)); gl_PointSize=uG*(2.2+aS*3.)/max(.3,d); gl_Position=projectionMatrix*v; }`,
      fragmentShader: 'varying float vA; uniform vec3 uF; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(uF*vA*smoothstep(.5,.1,r)*.55,1.); }' })); this.staub.frustumCulled = false; this.szene.add(this.staub);
  }

  baueGitter() { // Eisentor quer über die Treppe, direkt hinter dem Podest
    const g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: 0x23282a, roughness: .55, metalness: .75 }), r = []; const L = WAND - KERN - 0.32; const stab = (x, y, l, d, quer) => { const c = quer ? new THREE.BoxGeometry(l, d, d) : new THREE.CylinderGeometry(d / 2, d / 2, l, 7); c.translate(x, y, 0); r.push(c); };
    for (let i = 0; i <= 13; i++) stab(i / 13 * L, 1.18, 2.3 + .16 * Math.sin(i / 13 * PI), .026); for (const y of [.12, 1.1, 2.12]) stab(L / 2, y, L, .045, true);
    for (let i = 0; i < 13; i++) { const t = new THREE.TorusGeometry(.075, .009, 6, 16); t.translate((i + .5) / 13 * L, 1.98, 0); r.push(t); }
    const schloss = new THREE.BoxGeometry(.16, .22, .07); schloss.translate(.12, 1.08, .02); r.push(schloss); const netz = new Netz(); r.forEach(x => netz.dazu(x)); const geo = netz.fertig(); const m = new THREE.Mesh(geo, st); m.castShadow = true; m.position.x = -L; g.add(m);
    this.gitter = g; this.gitterMesh = m; m.userData.tipp = { art: 'gitter' }; this.tippbar.push(m); this.szene.add(g); this.gitterStand = null;
  }
  setzeGitter(offen, dt = 0) {
    const g = this.gitter; if (this.gitterStand == null) this.gitterStand = offen; if (this.gitterStand !== offen && dt >= 0) { this.gitterAuf = Math.min(1, (this.gitterAuf || 0) + dt * 0.7); if (this.gitterAuf >= 1) { this.gitterStand = offen; this.gitterAuf = 0; } }
    g.visible = this.gitterStand < TIEFSTE; if (!g.visible) return; const w = WINKEL[this.gitterStand] + PODEST + 0.02, p = punkt(w, WAND - .05); g.position.set(p.x, HOEHE[this.gitterStand], p.z); const a = this.gitterAuf || 0; g.rotation.y = -w - 1.75 * a * a * (3 - 2 * a);
  }

  // Jahreszeiten, Flackern, Staub. ort: Spielerort, rate: Jahre je Sekunde.
  tick(dt, zeit, kamera, rate, tempo) {
    WELT.uZeit.value = zeit; const ph = WELT.uPhase.value; for (let e = 0; e < 9; e++) { ph[e] = (ph[e] + dt * Math.min(EBENEN[e].rate || 0.004, 0.10 + e * 0.012)) % 1; }
    WELT.uFlacker.value = 0.94 + 0.06 * Math.sin(zeit * 7.1) * Math.sin(zeit * 3.3 + 1); const u = this.staub.material.uniforms; u.uO.value.copy(kamera.position); u.uT.value += dt * (0.6 + tempo * 9); u.uG.value = innerHeight * Math.min(2, devicePixelRatio) / 300;
    const fl = 0.85 + 0.15 * Math.sin(zeit * 5.3) * Math.sin(zeit * 8.9 + 2); this.grundschein.material.opacity = 0.5 * fl; this.grundkern.material.opacity = 0.75 * fl;
    const y = kamera.position.y; for (let e = 0; e < 9; e++) { const oben = HOEHE[e] + 7, unten = e < 8 ? HOEHE[e + 1] - 1 : HOEHE[8] - 2; this.ebenen[e].visible = y < oben + 24 && y > unten - 16; }
    for (const b of this.beweglich) b(zeit, dt, y);
  }
}
