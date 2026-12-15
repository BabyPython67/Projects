// Neue Version ausgeben: node werkzeuge/version.mjs "Was ist neu"
// Zählt die Nummer hoch und trägt sie in version.json, js/version.js und sw.js ein.
// Ohne Text: nur prüfen, ob seit der letzten Version etwas geändert wurde (Ende-Code 1).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ort = (p) => new URL('../' + p, import.meta.url);
const text = (p) => readFileSync(ort(p), 'utf8').replaceAll('\r\n', '\n');

// Fingerabdruck über alles, was das Gerät speichert (ohne die Versionsangaben selbst)
export function fingerabdruck() {
  const sw = text('sw.js');
  const dateien = [...sw.match(/const DATEIEN = \[(.*?)\]/s)[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
    .filter((d) => d !== './' && d !== 'js/version.js');
  const h = createHash('sha256').update(sw.replace(/unredacted-v\d+/, ''));
  for (const d of dateien) h.update(d).update(d.endsWith('.png') ? readFileSync(ort(d)) : text(d));
  for (const d of Object.keys(JSON.parse(text('ton/liste.json')).dateien)) h.update(readFileSync(ort(d)));
  return h.digest('hex').slice(0, 12);
}
export const version = () => JSON.parse(text('version.json'));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const neu = process.argv[2];
  const alt = version();
  if (!neu) {
    const gleich = alt.stand === fingerabdruck();
    console.log(gleich ? `Version ${alt.nr} ist aktuell.` : 'Geändert seit der letzten Version: node werkzeuge/version.mjs "Was ist neu"');
    process.exit(gleich ? 0 : 1);
  }
  const datum = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const dateien = text('sw.js').match(/const DATEIEN = \[(.*?)\]/s)[1].split(',').length + Object.keys(JSON.parse(text('ton/liste.json')).dateien).length;
  const v = { nr: alt.nr + 1, datum, neu, dateien, stand: fingerabdruck() };
  writeFileSync(ort('version.json'), JSON.stringify(v, null, 2) + '\n');
  writeFileSync(ort('js/version.js'), `// Erzeugt von werkzeuge/version.mjs, nicht von Hand ändern.\nexport const VERSION = ${JSON.stringify({ nr: v.nr, datum, neu })};\n`);
  writeFileSync(ort('sw.js'), readFileSync(ort('sw.js'), 'utf8').replace(/unredacted-v\d+/, `unredacted-v${v.nr}`));
  console.log(`Version ${v.nr} vom ${datum}: ${neu}`);
}
