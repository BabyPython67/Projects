// Der Umzug: Das alte Land sinkt weg wie ein Blatt Papier. Der Mond, den du ausgesucht hast, kommt herunter, legt sich hin
// und wird zum neuen Land. Wo er Löcher hatte, steht Wasser. Ein Tipp beschleunigt.
import * as G from './geo.js';
import * as R from './regeln.js';
import * as B from './bild.js';
import * as K from './klang.js';
import * as Z from './buehne.js';
import * as Y from './szene.js';
import * as O from './ueber.js';
import { rgb1, weich } from './malen.js';
import { A, $, esc } from './kern.js';
import { platzImBild, auseinander } from './nacht.js';
import { ortsname } from './gesicht.js';

const lerp = (a, b, t) => a + (b - a) * t;
const FLUG = 700, UNTEN = 2000, LIEGT = 2650, WEG = 3500, LAND = 4600, ZURUECK = 6700, ENDE = 7400;
let U = null;

// alt: das alte Land als Bild. Der Spielstand ist schon der neue, die Bühne schon eingerichtet
export function umziehen({ alt, mond, danach }) {
  const { S } = A, raster = G.mondRaster(mond, 200), l = $('ankunft');
  const rueckt = auseinander(S.pflanzen, R.radius(S));
  U = { pflanzen: S.pflanzen.map(p => rueckt.get(p.id) || p).sort((p, q) => p.y - q.y), t: A.ruhe ? LAND : 0, eile: 1, alt, danach, bild: B.mondBild(mond, Math.min(1300, Math.round(A.blick.s * A.P * 2.08)), raster), licht: Y.lichtTextur(raster), haken: G.haken(raster), noten: K.notenAus(G.loecher(raster)).slice(0, 9) };
  l.innerHTML = `<b>${ortsname(S.land.nr)}</b><span>${S.land.nr}. Land: ${esc(S.land.eig.map(e => R.EIGENHEITEN[e].name).join(' und '))}</span>`; l.hidden = true; A.modus = 'umzug'; K.phase('umzug'); $('ui').style.transition = 'none'; // die Bedienung verschwindet sofort, sonst blitzt sie über dem alten Land auf
  if (!A.ruhe) K.geraeusch('hoch', { v: .6, in: .3 });
}
const schneller = () => { if (!U) return; if (U.t < LAND) U.eile = 4; else { U.t = Math.max(U.t, ZURUECK); U.eile = 2; } };
addEventListener('pointerdown', schneller);
addEventListener('keydown', e => { if (U && ['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); schneller(); } });

export function umzugZeichnen(dt) {
  if (!U) return; U.t += dt * U.eile; const { S, W, H, blick: b } = A, { t } = U, m = platzImBild(W, H), M = rgb1(B.farben(S).l), uhr = performance.now(), da = g => { if (U[g] || t < zeiten[g]) return false; return U[g] = 1; }, zeiten = { leg: LIEGT - 120, noten: LIEGT + 100, titel: WEG + 350, weg: ZURUECK - 200 };
  const flug = weich(FLUG, UNTEN, t), liegt = weich(UNTEN, LIEGT, t), auf = weich(FLUG + 250, LIEGT, t), fort = weich(LIEGT + 150, WEG, t), k = weich(WEG - 250, LAND, t) * (1 - (A.ruhe ? 0 : weich(ZURUECK, ENDE, t)));
  // Das neue Land, erst von oben, dann mit gehobenem Blick
  const v = { gx: lerp(b.x, m.gx, k), gy: lerp(b.y, m.gy, k), R: lerp(b.s, m.R, k), kipp: k, leucht: .95 * k, rund: k, zeiger: -1, dunkel: lerp(.62, .95, k), zeit: uhr, licht: U.licht, mx: m.mx, my: m.my, r: m.r, ox: 0, oy: 0, schein: .3 };
  Z.leeren(0, 0, 0); if (auf > 0) { Y.hintergrund(v); Y.boden(v); Y.bueschel(v); if (k > .02) Y.pflanzen(U.pflanzen.map(p => ({ p, offen: 0, hell: .3 * k, gr: k })), S, v); if (auf < 1) Z.fuellen(.01, .02, .05, 1 - auf); }
  // Das alte sinkt weg
  if (U.alt && flug < 1) { const g = 1 + flug * flug * .85; Z.bild(U.alt, W * (1 - g) / 2, 0, W * g, H * g, { a: 1 - flug ** 1.6 }); } // das alte Land sinkt nach unten weg, ohne dass je ein Bildrand zu sehen ist
  // Der Mond löst sich vom Himmel, wird groß, sein Licht geht aus, und er liegt
  if (fort < 1 && !A.ruhe) {
    const steig = Math.sin(flug * Math.PI) * m.r * .3, x = lerp(m.mx, b.x, flug), y = lerp(m.my, b.y, flug) - steig, r = lerp(m.r, b.s * 1.2, flug) * lerp(1, 1 / 1.2, liegt), g = r * 2.08, tief = b.s * (2.3 + (1 - liegt) * .5);
    if (liegt > 0) Z.bild(Y.hofBild(), x - tief / 2, y - tief / 2 + b.s * .05 * (2 - liegt), tief, tief, { a: .8 * liegt * (1 - fort), farbe: [0, 0, 0] });
    if (liegt < 1) Z.mond({ uB: Z.tex(U.bild), uLicht: U.licht, uMond: M, uHell: 1 - liegt, uZeiger: -1, uKraft: 1, uO: [x, y], uG: g, uDreh: Math.sin(flug * Math.PI) * .12, uNacht: 1 - liegt });
    else Z.bild(U.bild, x - g / 2, y - g / 2, g, g, { a: 1 - fort });
    O.leeren(); if (flug < .4) O.haengen(m.mx, x, y, r, 0, U.haken, .45 * (1 - flug / .4));
  }
  Y.vorn(v);
  if (!A.ruhe && da('leg')) K.geraeusch('leg', { v: .8 });
  if (da('noten')) U.noten.forEach((n, i) => K.zunge(n.m, { v: .22, x: n.x, in: i * .09, weich: .5, lang: 1.6 }));
  if (da('titel')) { $('ankunft').hidden = false; $('ankunft').classList.remove('weg'); }
  if (da('weg')) $('ankunft').classList.add('weg');
  if (t >= (A.ruhe ? ZURUECK : ENDE)) { const u = U; U = null; O.leeren(); $('ankunft').hidden = true; $('ui').style.transition = ''; Z.weg(u.bild, u.alt); Z.wegT(u.licht); K.phase('tisch'); u.danach(); }
}
