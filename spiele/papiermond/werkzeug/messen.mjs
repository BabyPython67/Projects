// Simulation über die geplante Spieldauer: node werkzeug/messen.mjs [Nächte] [Läufe] [Art,Art]
// Ausgabe je Spielweise: erreichte Falze, wann Neues zum ersten Mal kommt, längste Strecke ohne Neues.
import * as R from '../js/regeln.js'; import { nachtSpielen } from '../js/bot.js';
const [, , N = '330', L = '6', A = 'klug,mittel,wahllos'] = process.argv, mitte = l => l.slice().sort((a, b) => a - b)[l.length >> 1], NAME = { s: 'Schläfer', p: 'Glimmerpilz', z: 'Zwillinge', g: 'Glühwürmchen', k: 'Königin', n: 'Nebel' };
for (const art of A.split(',')) {
  const zeilen = [], erst = {}, wegs = {};
  for (let l = 0; l < +L; l++) {
    const s = R.neuesSpiel(100 + l), r = R.zufall({ rng: 7 + l }), da = new Set(), wann = [1]; let durst = 0, letzt = 1, echt = 1, echtDurst = 0;
    const neu = (n, was) => { if (!da.has(was)) { da.add(was); (erst[was] ||= []).push(n); } };
    while (s.nacht <= +N) {
      const n = s.nacht, vor = { ...s.ausbau }, nr = s.land.nr, fest = R.festHeute(s), e = nachtSpielen(s, art, r); let was = 0, gross = 0;
      if (fest && !da.has(R.FESTE[fest].name)) { neu(n, R.FESTE[fest].name); was = gross = 1; }
      for (const p of s.pflanzen) if (NAME[p.art] && !da.has(NAME[p.art])) { neu(n, NAME[p.art]); was = gross = 1; } if (s.nebel.length && !da.has('Nebel')) { neu(n, 'Nebel'); was = gross = 1; }
      for (const p of s.angebot) if (!da.has('Papier ' + p)) { neu(n, 'Papier ' + p); was = gross = 1; }
      for (const a in vor) if (s.ausbau[a] > vor[a]) was = 1; if (e.erfuellt.length) was = gross = 1; if (s.land.nr !== nr) { was = gross = 1; wann.push(n); neu(n, 'Land ' + s.land.nr); }
      if (s.falze >= 42) neu(n, 'Falz 42');
      if (was) { durst = Math.max(durst, n - letzt); letzt = n; } if (gross) { echtDurst = Math.max(echtDurst, n - echt); echt = n; }
      if ([10, 30, 60, 120, 170, 240, 330].includes(n)) (wegs[n] ||= []).push(s.falze);
    }
    durst = Math.max(durst, +N - letzt); echtDurst = Math.max(echtDurst, +N - echt); zeilen.push({ f: s.falze, durst, echtDurst, k: s.best.kette, t: s.best.tau, wann });
  }
  console.log(`\n${art}: Falze nach ${N} Nächten ${zeilen.map(z => z.f).join(', ')} (Mitte ${mitte(zeilen.map(z => z.f))})`);
  console.log(`  Falze unterwegs (Mitte): ${Object.entries(wegs).map(([n, l]) => `Nacht ${n}: ${mitte(l)}`).join(', ')}`);
  console.log(`  längste Kette (Mitte) ${mitte(zeilen.map(z => z.k))}, beste Nacht (Mitte) ${R.zahl(mitte(zeilen.map(z => z.t)))} Tau`);
  console.log(`  längste Strecke ohne Kauf, Wunsch oder Neues: ${zeilen.map(z => z.durst).join(', ')} Nächte`);
  console.log(`  längste Strecke ohne Wunsch, Land oder neue Art: ${zeilen.map(z => z.echtDurst).join(', ')} Nächte`);
  console.log(`  zum ersten Mal (Mitte, Läufe): ${Object.entries(erst).map(([w, l]) => [w, mitte(l), l.length]).sort((a, b) => a[1] - b[1]).map(([w, n, z]) => `${w} ${n}${z < +L ? ` (${z}/${L})` : ''}`).join(' · ')}`);
}
