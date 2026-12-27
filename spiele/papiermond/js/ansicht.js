// Ein Standbild des Landes mit einem Mond darüber, gemalt von derselben Bühne wie das Spiel.
// Für „Dein nächstes Land“ und zum Teilen. Danach muss der Rahmen die Bühne wieder einrichten.
import * as G from './geo.js';
import * as B from './bild.js';
import * as Z from './buehne.js';
import * as Y from './szene.js';
import { leinwand, rgb1 } from './malen.js';
import { radius } from './regeln.js';
import { auseinander } from './nacht.js';

// hell: wie stark das Licht steht, r und my: Größe und Höhe des Mondes, R und gy: Größe und Lage des Landes
export function landschaft(flaeche, s, mond, b, h, { p = 1, r, my, R, gy, kipp = 1, hell = 1, ohneMond = false } = {}) {
  Y.vorbereiten(s, b, h, p); Z.groesse(b, h, p);
  const F = B.farben(s), M = rgb1(F.l), raster = G.mondRaster(mond, 200), papier = B.mondBild(mond, Math.round(r * p * 2.1), raster), licht = Y.lichtTextur(raster), x = b / 2;
  const v = { gx: x, gy, R, kipp, leucht: hell, rund: 1, zeiger: -1, dunkel: 1, zeit: 4000, licht, mx: x, my, r, ox: 0, oy: 0, schein: .42 / Math.sqrt(1 + s.pflanzen.length / 5) };
  const an = q => raster.wem[Math.floor((q.y + 1) * 100) * 200 + Math.floor((q.x + 1) * 100)] >= 0;
  Z.leeren(0, 0, 0); Y.hintergrund(v); Y.boden(v); Y.bueschel(v);
  const rueckt = auseinander(s.pflanzen, radius(s)); Y.pflanzen(s.pflanzen.slice().sort((q, w) => q.y - w.y).map(q => ({ p: rueckt.get(q.id) || q, offen: q.ruht ? 0 : 1, hell: an(q) ? .45 : .2, schein: q.ruht || q.art === 's' ? 0 : .7 })), s, v);
  const strahl = Z.zwischenbild(Math.ceil(b * p / 3), Math.ceil(h * p / 3)); Z.hinein(strahl, () => Z.strahl({ uLicht: licht, uVon: [x, my], uNach: [x, gy], uK: r, uR: R, uQ: 1 + (Y.FLACH - 1) * kipp, uPer: Y.PER * kipp, uMond: M })); Z.bild(strahl.t, 0, 0, b, h, { a: .8 * hell, plus: 1, teil: Z.KOPFUEBER });
  if (!ohneMond) Z.mond({ uB: Z.tex(papier), uLicht: licht, uMond: M, uHell: 1, uZeiger: -1, uKraft: 1, uO: [x, my], uG: r * 2.08, uDreh: 0, uNacht: 1 }); Y.vorn(v);
  const c = leinwand(Math.round(b * p), Math.round(h * p)), g = c.getContext('2d'); g.drawImage(flaeche, 0, 0, c.width, c.height);
  if (!ohneMond) { g.strokeStyle = 'rgba(255,240,214,.45)'; g.lineWidth = 1.4 * p; g.beginPath(); g.moveTo(x * p, 0); g.lineTo(x * p, (my - r * .99) * p); g.stroke(); }
  Z.weg(papier); Z.wegT(licht); Z.zwischenbildWeg(strahl); return c;
}

// Zu einem alten Mond gibt es das Land von damals nicht mehr. Es lässt sich aber zeigen, was unter seinen Löchern gewachsen ist.
export function landZu(s, mond) {
  if (mond.land === s.land.nr) return { ...s, tag: null };
  const l = G.loecher(G.mondRaster(mond, 160)).filter(o => Math.hypot(o.x, o.y) < .92).slice(0, 26);
  return { ...s, tag: null, nebel: [], land: { ...s.land, nr: mond.land || 1, wasser: null }, pflanzen: l.map((o, i) => ({ art: 'b', lv: 1 + i % 4, id: i + 1, x: o.x, y: o.y, ruht: 0, paar: 0 })) };
}
