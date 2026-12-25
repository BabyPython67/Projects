// Die Musterformen. Jede Form ist eine Vereinigung einfacher Drehkörper entlang der Achse (x = 0 am Hals).
// Ellipse: ['e', mitte, halbe Länge, Radius]   Kegel: ['k', von, bis, Radius von, Radius bis]
import { klemm } from './zufall.js';
export const M = 96;                 // Stützstellen eines Profils
export const HALS = 0.05;            // Radius des Glasrohrs am Hals
export const MOTIVE = { frucht: 'Frucht', wald: 'Wald', himmel: 'Himmel', stube: 'Stube' };

export const FORMEN = [
  // id, Name, Artikel, Motiv, ab Jahr, Schwierigkeit 1–5, Gewicht 1–3, Bauteile
  F('nuss', 'Walnuss', 'die', 'frucht', 1847, 1, 1, [['e', .27, .21, .19]]),
  F('kugel', 'Kugel', 'die', 'himmel', 1847, 1, 2, [['e', .30, .24, .24]]),
  F('apfel', 'Apfel', 'der', 'frucht', 1847, 1, 2, [['e', .27, .20, .25], ['e', .37, .11, .19]]),
  F('ei', 'Vogelei', 'das', 'wald', 1847, 1, 1, [['e', .28, .22, .17], ['e', .33, .17, .18]]),
  F('eichel', 'Eichel', 'die', 'wald', 1847, 2, 1, [['e', .16, .10, .165], ['e', .29, .20, .13]]),
  F('birne', 'Birne', 'die', 'frucht', 1850, 2, 2, [['e', .20, .17, .11], ['e', .44, .20, .22]]),
  F('tropfen', 'Tropfen', 'der', 'himmel', 1850, 2, 2, [['k', .02, .40, .045, .17], ['e', .46, .19, .20]]),
  F('glocke', 'Glocke', 'die', 'stube', 1853, 3, 2, [['e', .17, .12, .13], ['k', .18, .46, .12, .23], ['e', .47, .06, .24]]),
  F('zapfen', 'Tannenzapfen', 'der', 'wald', 1853, 2, 2, [['e', .24, .20, .17], ['k', .28, .72, .17, .05], ['e', .70, .06, .06]]),
  F('zwiebel', 'Zwiebel', 'die', 'stube', 1856, 2, 2, [['e', .25, .18, .25], ['k', .34, .66, .16, .03], ['e', .64, .05, .035]]),
  F('pilz', 'Pilz', 'der', 'wald', 1856, 3, 1, [['e', .16, .13, .23], ['k', .20, .52, .085, .10], ['e', .52, .06, .11]]),
  F('eiszapfen', 'Eiszapfen', 'der', 'himmel', 1859, 2, 1, [['e', .13, .10, .10], ['k', .14, .92, .10, .018]]),
  F('gurke', 'Gurke', 'die', 'frucht', 1862, 3, 2, [['e', .22, .18, .13], ['k', .22, .66, .13, .14], ['e', .66, .16, .14]]),
  F('kreisel', 'Kreisel', 'der', 'stube', 1862, 3, 2, [['k', .04, .22, .05, .09], ['k', .22, .34, .09, .24], ['k', .34, .66, .24, .025]]),
  F('doppel', 'Doppelkugel', 'die', 'himmel', 1868, 3, 2, [['e', .20, .16, .16], ['e', .54, .21, .21]]),
  F('schneemann', 'Schneemann', 'der', 'stube', 1871, 4, 2, [['e', .14, .10, .10], ['e', .34, .14, .15], ['e', .60, .18, .205]]),
  F('zitrone', 'Zitrone', 'die', 'frucht', 1874, 3, 1, [['k', .05, .16, .05, .10], ['e', .30, .18, .18], ['k', .42, .56, .10, .025]]),
  F('komet', 'Komet', 'der', 'himmel', 1877, 4, 2, [['e', .24, .18, .19], ['k', .30, .94, .13, .018]]),
  F('laterne', 'Laterne', 'die', 'stube', 1880, 4, 2, [['e', .10, .06, .10], ['e', .32, .18, .20], ['e', .53, .06, .11], ['e', .63, .05, .05]]),
  F('tanne', 'Tännchen', 'das', 'wald', 1883, 4, 3, [['k', .05, .24, .05, .13], ['k', .24, .45, .09, .19], ['k', .45, .68, .13, .24], ['e', .68, .05, .24]]),
  F('trompete', 'Trompete', 'die', 'stube', 1886, 4, 2, [['e', .12, .08, .085], ['k', .1, .58, .05, .07], ['k', .58, .82, .07, .23], ['e', .82, .04, .23]]),
  F('ballon', 'Luftballon', 'der', 'himmel', 1889, 3, 3, [['e', .29, .25, .28], ['k', .44, .64, .19, .07], ['e', .70, .06, .085]]),
  F('traube', 'Traube', 'die', 'frucht', 1892, 5, 2, [['e', .15, .11, .20], ['e', .33, .11, .175], ['e', .50, .10, .135], ['e', .65, .085, .085]]),
  F('kanne', 'Kaffeekanne', 'die', 'stube', 1898, 5, 3, [['e', .08, .045, .055], ['e', .17, .06, .13], ['k', .18, .30, .08, .09], ['e', .46, .19, .23], ['e', .67, .04, .15]]),
  F('zeppelin', 'Luftschiff', 'das', 'himmel', 1907, 4, 3, [['e', .46, .42, .16], ['e', .84, .06, .10]]),
  F('kuerbis', 'Kürbis', 'der', 'frucht', 1910, 3, 3, [['e', .24, .19, .30]]),
  F('eule', 'Eule', 'die', 'wald', 1922, 4, 2, [['e', .17, .13, .165], ['e', .42, .22, .19]]),
  F('spitze', 'Baumspitze', 'die', 'himmel', 1928, 5, 3, [['e', .18, .13, .17], ['e', .39, .10, .125], ['e', .54, .07, .085], ['k', .55, 1.0, .06, .015]]),
  F('radio', 'Mikrofon', 'das', 'stube', 1931, 4, 2, [['e', .17, .14, .17], ['e', .33, .04, .13], ['k', .33, .74, .075, .06], ['e', .74, .04, .10]]),
  F('rakete', 'Rakete', 'die', 'himmel', 1958, 5, 3, [['k', .04, .16, .19, .12], ['e', .06, .05, .19], ['e', .42, .32, .15], ['k', .6, .92, .12, .015]]),
  F('ananas', 'Ananas', 'die', 'frucht', 1961, 4, 3, [['e', .09, .05, .13], ['e', .19, .05, .085], ['e', .46, .24, .19]]),
  // Neue Formen immer ans Ende: Geschenklinks merken sich die Nummer in dieser Liste.
  F('rolle', 'Garnrolle', 'die', 'stube', 1850, 2, 1, [['e', .10, .06, .14], ['k', .08, .42, .10, .10], ['e', .42, .07, .14]]),
  F('schelle', 'Schelle', 'die', 'stube', 1865, 2, 1, [['e', .19, .14, .15], ['e', .33, .06, .10]]),
  F('turm', 'Fernsehturm', 'der', 'stube', 1970, 5, 2, [['k', .03, .30, .05, .055], ['e', .38, .11, .17], ['k', .42, .86, .06, .10]]),
  F('disko', 'Diskokugel', 'die', 'himmel', 1979, 3, 3, [['e', .31, .27, .27]]),
  F('eis', 'Eistüte', 'die', 'frucht', 1985, 4, 1, [['e', .17, .13, .16], ['e', .30, .07, .17], ['k', .30, .78, .14, .02]]),
  F('leuchtturm', 'Leuchtturm', 'der', 'himmel', 1994, 5, 2, [['e', .10, .07, .09], ['e', .20, .03, .13], ['k', .20, .70, .085, .16], ['e', .71, .04, .19]]),
  F('kaktus', 'Kaktus', 'der', 'wald', 2009, 3, 2, [['e', .27, .23, .14], ['k', .46, .52, .18, .18], ['k', .52, .72, .19, .13]]),
  F('avocado', 'Avocado', 'die', 'frucht', 2018, 3, 2, [['e', .20, .17, .12], ['e', .43, .21, .20]]),
  F('wichtel', 'Wichtel', 'der', 'stube', 2024, 5, 3, [['k', .03, .34, .045, .19], ['e', .37, .05, .215], ['e', .47, .11, .15], ['e', .68, .17, .22]]),
];
function F(id, name, artikel, motiv, ab, schwer, gewicht, teile) { return { id, name, artikel, motiv, ab, schwer, gewicht, teile }; }
export const FORM = Object.fromEntries(FORMEN.map(f => [f.id, f]));

/** Profil einer Form: Radien an M gleichmäßigen Stellen von x = 0 bis laenge. */
export function profil(teile) {
  let laenge = 0;
  for (const t of teile) laenge = Math.max(laenge, t[0] === 'e' ? t[1] + t[2] : t[2]);
  const r = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const x = laenge * i / (M - 1); let s = 0;
    for (const t of teile) {
      let v = 0;
      if (t[0] === 'e') { const u = (x - t[1]) / t[2]; if (u * u < 1) v = t[3] * Math.sqrt(1 - u * u); }
      else if (x >= t[1] && x <= t[2]) v = t[3] + (t[4] - t[3]) * (x - t[1]) / (t[2] - t[1]);
      s += v ** 9;                                   // weiche Vereinigung
    }
    r[i] = s ** (1 / 9);
  }
  // Glas kennt keine scharfen Ecken
  for (let d = 0; d < 3; d++) { const q = r.slice(); for (let i = 1; i < M - 1; i++) r[i] = (q[i - 1] + 2 * q[i] + q[i + 1]) / 4; }
  for (let i = 0; i < M && laenge * i / (M - 1) < .1; i++) r[i] = Math.max(r[i], HALS);
  const kappe = Math.max(.02, r[M - 6]);              // runde Kuppe
  for (let k = 0; k < 5; k++) r[M - 1 - k] = Math.min(r[M - 1 - k], kappe * Math.sqrt(1 - ((5 - k) / 5) ** 2) + .002);
  r[M - 1] = 0;
  return { laenge, r };
}

/** Jedes Muster fällt ein wenig anders aus: Bauteile werden leicht verzogen. */
export function variante(form, z, stark = 1) {
  const dehn = z.zwischen(1 - .10 * stark, 1 + .10 * stark), dick = z.zwischen(1 - .09 * stark, 1 + .09 * stark);
  return form.teile.map(t => t[0] === 'e'
    ? ['e', t[1] * dehn, t[2] * dehn, t[3] * dick * z.zwischen(1 - .07 * stark, 1 + .07 * stark)]
    : ['k', t[1] * dehn, t[2] * dehn, t[3] * dick, t[4] * dick]);
}
/** Freie Form für Eigenentwürfe: zwei bis vier Bäuche, jedes Mal anders. */
export function eigenform(z) {
  const n = z.ganz(2, 4), teile = []; let x = .03;
  for (let i = 0; i < n; i++) { const h = z.zwischen(.08, .17) * (n === 4 ? .8 : 1), r = z.zwischen(.08, .23); teile.push(['e', x + h, h, r]); x += h * z.zwischen(1.45, 1.75); }
  if (z() < .45) teile.push(['k', x, x + z.zwischen(.12, .3), .07, .018]);
  return teile;
}
export function radius(p, x) {
  const u = klemm(x / p.laenge) * (M - 1), i = Math.min(M - 2, u | 0); if (x > p.laenge || x < 0) return 0;
  return p.r[i] + (p.r[i + 1] - p.r[i]) * (u - i);
}
