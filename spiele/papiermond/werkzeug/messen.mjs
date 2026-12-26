// Simulation: node werkzeug/messen.mjs [Nächte] [Läufe] [Art,Art]
import * as R from '../js/regeln.js';
import { nachtSpielen } from '../js/bot.js';
const [, , N = '120', L = '2', A = 'klug,mittel,wahllos', V = ''] = process.argv;
for (const art of A.split(',')) for (let l = 0; l < +L; l++) {
  const s = R.neuesSpiel(100 + l), z = { rng: 7 + l }, r = R.zufall(z);
  const t0 = Date.now(), landAb = [1], falzAb = [], neu = []; let letztNeu = 1, durst = 0, wo = 0;
  const merke = (n, was) => { neu.push(n + ':' + was); if (n - letztNeu > durst) { durst = n - letztNeu; wo = letztNeu; } letztNeu = n; };
  let arten = new Set(['b']), gr = 0, pap = new Set(), nr = 1, spur = [];
  while (s.nacht <= +N) {
    const n = s.nacht, vor = { ...s.ausbau };
    const e = nachtSpielen(s, art, r);
    for (const p of s.pflanzen) if (!arten.has(p.art)) { arten.add(p.art); merke(n, p.art); }
    if (s.nebel.length && !arten.has('n')) { arten.add('n'); merke(n, 'nebel'); }
    for (const a in vor) if (s.ausbau[a] > vor[a]) merke(n, a + s.ausbau[a]);
    for (const w of e.erfuellt) { falzAb.push(n); merke(n, 'Wunsch-' + w.art); }
    if (s.land.nr !== nr) { nr = s.land.nr; landAb.push(n); merke(n, 'LAND' + nr); }
    if (V) spur.push(`${n} L${s.land.nr} g${s.ausbau.land} pfl${s.pflanzen.length} kette${e.kette} hell${e.hell.toFixed(1)} tau${e.tau} ${e.mond.papier} [${R.offeneWuensche(s).map(w => w.art + w.ziel + '/' + w.ist)}]`);
  }
  console.log(`${art} #${l}: Falze ${s.falze}, Land ${s.land.nr} ab ${landAb}, beste Kette ${s.best.kette}, bester Tau ${R.zahl(s.best.tau)}, Durststrecke ${durst} (ab ${wo}), ${((Date.now() - t0) / +N).toFixed(0)} ms/Nacht`);
  if (V) { console.log(spur.join('\n')); console.log(neu.join(' ')); }
}
