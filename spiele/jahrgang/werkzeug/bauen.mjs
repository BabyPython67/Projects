// Baut quelle/ zu einer Datei spiel.js und trägt Fassung und Dateiliste in sw.js ein.
import { build } from 'esbuild'; import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'; import { createHash } from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const W = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const lies = p => readFileSync(path.join(W, p));
const alle = d => existsSync(path.join(W, d)) ? readdirSync(path.join(W, d)).filter(f => !/\.(md|json)$/.test(f) || f === 'klaenge.json').map(f => d + '/' + f) : [];
const dateien = ['index.html', 'stil.css', 'manifest.webmanifest', ...alle('schrift'), ...alle('bilder'), ...alle('modelle'), ...alle('klang'), ...alle('symbol')].filter(f => existsSync(path.join(W, f)));
const h = createHash('sha256'); for (const f of readdirSync(path.join(W, 'quelle')).sort()) h.update(lies('quelle/' + f)); for (const f of dateien) if (f !== 'index.html') h.update(lies(f)); h.update(lies('index.html').toString().replace(/v=[\w.-]+/g, ''));
const nr = JSON.parse(lies('package.json')).version, fassung = nr + '-' + h.digest('hex').slice(0, 7);
await build({ entryPoints: [W + '/quelle/haupt.js'], bundle: true, minify: true, format: 'esm', target: ['es2022', 'safari16.4'], outfile: W + '/spiel.js', define: { __FASSUNG__: JSON.stringify(fassung) }, legalComments: 'none', logLevel: 'warning' });
writeFileSync(W + '/index.html', lies('index.html').toString().replace(/((?:spiel\.js|stil\.css))(\?v=[\w.-]+)?"/g, `$1?v=${fassung}"`));
if (existsSync(W + '/quelle/sw.vorlage.js')) writeFileSync(W + '/sw.js', lies('quelle/sw.vorlage.js').toString().replace('__FASSUNG__', fassung).replace('__DATEIEN__', JSON.stringify(['./', ...dateien.filter(f => f !== 'index.html' && f !== 'stil.css'), `spiel.js?v=${fassung}`, `stil.css?v=${fassung}`])));
console.log('Fassung', fassung, 'spiel.js', Math.round(lies('spiel.js').length / 1024) + ' KB');
