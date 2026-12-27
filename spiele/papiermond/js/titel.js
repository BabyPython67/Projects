// Titelbild: ein fertiger Mond hängt leuchtend über dem Land.
import * as G from './geo.js';
import * as B from './bild.js';
import * as Z from './buehne.js';
import * as Y from './szene.js';
import * as O from './ueber.js';
import { rgb1 } from './malen.js';
import { A } from './kern.js';

const VORLAGE = () => { // der Mond auf dem Titelbild, im schmalen Sechzehntel gezeichnet
  const p = (r, w) => [Math.cos(w * Math.PI / 8) * r, Math.sin(w * Math.PI / 8) * r], tropfen = (r0, r1, w, b) => { const l = []; for (let i = 0; i <= 12; i++) l.push(p(r0 + (r1 - r0) * i / 12, w + b * Math.sin(Math.PI * (i / 12) ** 1.5))); for (let i = 11; i > 0; i--) l.push(p(r0 + (r1 - r0) * i / 12, w - b * Math.sin(Math.PI * (i / 12) ** 1.5))); return l; };
  return [tropfen(.2, .5, 0, .34), tropfen(.3, .62, 1, .22), G.kreis(...p(.58, .42), .028), tropfen(.58, .82, .02, .2), tropfen(.7, .9, .98, .3), G.kreis(...p(.86, .5), .03), G.kreis(...p(.13, .5), .02), tropfen(.4, .54, .56, .1), tropfen(.68, .8, .5, .1)].map(poly => ({ poly, tiefe: 4 }));
};
let T = null;
export function startBauen() {
  const { S, W, H, P } = A; if (T) { Z.weg(T.bild); Z.wegT(T.licht); Z.zwischenbildWeg(T.strahl); Z.wolkeWeg(T.staub); }
  const mond = S.album.filter(m => m.schnitte.length).sort((a, b) => b.tau - a.tau)[0] || { papier: 'schreib', land: 1, falze: [[[0, -1], [0, 1]], [[-1, 0], [1, 0]], [[0, 1], [1, 0]], [[Math.SQRT1_2, Math.SQRT1_2], [1, 0]]].map(f => G.falzVon(...f)), schnitte: VORLAGE() };
  const raster = G.mondRaster(mond, 200), quer = W > H * 1.05, r = quer ? Math.min(W * .16, H * .3) : Math.min(W * .37, H * .2), x = quer ? W * .29 : W / 2;
  T = { bild: B.mondBild(mond, Math.round(r * P * 2.1), raster), licht: Y.lichtTextur(raster), strahl: null, r, m: { x, y: quer ? H * .37 : H * .255, gx: x, gy: quer ? H * .86 : H * .625, R: quer ? Math.min(W * .3, H * .66) : Math.min(W * .52, H * .3) }, staub: Z.wolke(new Float32Array(Array.from({ length: 200 }, () => { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()); return [Math.cos(a) * d, Math.sin(a) * d, Math.random(), Math.random()]; }).flat())) };
  T.flaeche = raster.wem.reduce((a, x) => a + (x >= 0), 0) / (raster.wem.length * .785); T.mild = 1 / (1 + Math.max(0, T.flaeche - .2) * 1.5); T.offen = new Map(S.pflanzen.map(p => [p.id, raster.wem[Math.floor((p.y + 1) * 100) * 200 + Math.floor((p.x + 1) * 100)] >= 0]));
}
export function startZeichnen(t) {
  if (!T) return; const { S, W, H, P, ruhe } = A, F = B.farben(S), { m, r } = T, M = rgb1(F.l), an = ruhe ? 1 : Math.min(1, t / 1600), atem = .94 + .06 * Math.sin(t / 1700), pendel = ruhe ? 0 : Math.sin(t / 2300) * .012;
  const v = { gx: m.gx, gy: m.gy, R: m.R, kipp: 1, leucht: an * atem * T.mild, rund: an, zeiger: -1, dunkel: 1, zeit: t, licht: T.licht, mx: m.x, my: m.y, r, ox: 0, oy: 0, schein: .35 }, bahn = { uLicht: T.licht, uVon: [m.x, m.y], uNach: [m.gx, m.gy], uK: r, uR: m.R, uQ: Y.FLACH, uPer: Y.PER, uMond: M };
  Z.leeren(0, 0, 0); Y.hintergrund(v); if (an === 1) Y.bodenFest({ ...v, leucht: T.mild }, 'titel'); else Y.boden(v); Y.bueschel(v);
  Y.pflanzen(S.pflanzen.slice().sort((a, b) => a.y - b.y).map(p => ({ p, offen: p.ruht ? 0 : an, hell: an * (T.offen.get(p.id) ? .5 : .2), schein: p.ruht || p.art === 's' ? 0 : an * .7 })), S, v);
  if (!T.strahl) { T.strahl = Z.zwischenbild(Math.ceil(W * P / 3), Math.ceil(H * P / 3)); Z.hinein(T.strahl, () => Z.strahl(bahn)); } Z.bild(T.strahl.t, 0, 0, W, H, { a: Math.min(.8, 1.35 / (1 + T.flaeche * 3.4)) * an * atem, plus: 1, teil: Z.KOPFUEBER });
  if (!ruhe) Z.wolkeZeichnen('staub', T.staub, { ...bahn, uZeit: t / 1000, uStark: an });
  const mx = m.x + pendel * m.y; Z.mond({ uB: Z.tex(T.bild), uLicht: T.licht, uMond: M, uHell: an, uZeiger: -1, uKraft: atem, uO: [mx, m.y], uG: r * 2.08, uDreh: pendel * 1.5, uNacht: 1 });
  Y.vorn(v); O.leeren(); O.faden(m.x, -4, mx, m.y - r * .99, .5);
}
