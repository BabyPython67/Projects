// Alle Prüfungen auf einmal: Logik und drei Teile Browser-Tests nebeneinander, jeder mit eigenem Tor.
// node werkzeug/pruefen.mjs [Muster]
import { spawn } from 'node:child_process'; import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { stand, standWahl } from './staende.mjs';
const ort = fileURLToPath(new URL('..', import.meta.url)), muster = process.argv[2], t0 = Date.now(); for (const n of [7, 57, 187]) stand(n); standWahl();
const quelle = readFileSync(new URL('../test/browser.test.mjs', import.meta.url), 'utf8'), formate = ['kleines Handy', 'Handy quer', 'iPad', 'iPad quer', 'Computer'];
const namen = [...quelle.matchAll(/^test\('([^']+)'/gm)].map(m => m[1]).concat([187, 57, 7].flatMap(n => [...formate.map(f => `Nichts läuft über Ränder, ${f}, Nacht ${n}: alle Bögen`), ...['390×844', '844×390', '1180×820'].map(f => `Lesbar und gut zu treffen, ohne Eigenbewegung: ${f}, Nacht ${n}`)])).filter(n => !muster || new RegExp(muster).test(n));
const lauf = (args, tor) => new Promise(fertig => { let t = ''; const k = spawn('node', ['--test', '--test-reporter=tap', ...args], { cwd: ort, env: { ...process.env, TOR: tor } }); k.stdout.on('data', d => t += d); k.stderr.on('data', d => t += d); k.on('close', c => fertig({ c, t })); });
let gut = 0, schlecht = 0; const melden = (name, r) => { const n = +(r.t.match(/^# pass (\d+)/m) || [])[1] || 0, f = +(r.t.match(/^# fail (\d+)/m) || [])[1] || 0; gut += n; schlecht += f || (r.c ? 1 : 0); console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s  ${r.c ? 'FEHLER' : 'gut'}  ${name}`); if (r.c) console.log(r.t.split('\n').filter(z => !/SKIP|^TAP|^#|duration/.test(z)).slice(0, 40).join('\n')); };
const reihe = async tor => { while (namen.length) { const n = namen.shift(); melden(n, await lauf([`--test-name-pattern=^${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'test/browser.test.mjs'], tor)); } };
await Promise.all([...(muster ? [] : [lauf(['test/logik.test.mjs'], 0).then(r => melden('Logik', r))]), reihe(8141), reihe(8142), reihe(8143)]);
console.log(`${gut} bestanden, ${schlecht} nicht bestanden, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(schlecht ? 1 : 0);
