// Fertige Spielstände für Tests und Bilder: der kluge Mitspieler spielt n Nächte, das Ergebnis
// liegt danach im Zwischenspeicher des Systems, solange sich die Regeln nicht ändern.
import { createHash } from 'node:crypto'; import { readFileSync, writeFileSync, renameSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import * as R from '../js/regeln.js'; import { nachtSpielen } from '../js/bot.js'; import { packen } from '../js/stand.js';
const kennung = createHash('sha1').update(['regeln', 'bot', 'geo', 'stand'].map(n => readFileSync(new URL(`../js/${n}.js`, import.meta.url))).join()).digest('hex').slice(0, 12);

export function stand(n, saat = 5, tau = 3) {
  const datei = join(tmpdir(), `papiermond-${kennung}-${saat}-${n}-${tau}.json`); try { return readFileSync(datei, 'utf8'); } catch { /* noch nicht gerechnet */ }
  const s = R.neuesSpiel(saat, Date.now()), z = R.zufall({ rng: saat * 31 + 5 }); for (let i = 0; i < n; i++) nachtSpielen(s, 'klug', z);
  if (s.wahl) nachtSpielen(s, 'klug', z); // nicht mitten im Umzug
  for (const a of s.pflanzen) s.gesehen[a.art] = 1; for (const f in R.FESTE) s.gesehen['fest-' + f] = 1; s.tau *= tau; s.zeit = Date.now(); const t = packen(s); writeFileSync(`${datei}.${process.pid}`, t); renameSync(`${datei}.${process.pid}`, datei); return t;
}
// Der Abend, an dem eine besondere Nacht zum ersten Mal da ist. Nur ihre Karte steht noch aus
export function standFest(art, saat = 5) {
  const datei = join(tmpdir(), `papiermond-${kennung}-${saat}-fest-${art}.json`); try { return readFileSync(datei, 'utf8'); } catch { /* noch nicht gerechnet */ }
  const s = R.neuesSpiel(saat, Date.now()), z = R.zufall({ rng: saat * 31 + 5 }); while (R.festHeute(s) !== art) nachtSpielen(s, 'klug', z);
  for (const a of s.pflanzen) s.gesehen[a.art] = 1; for (const f in R.FESTE) if (f !== art) s.gesehen['fest-' + f] = 1; const t = packen(s); writeFileSync(`${datei}.${process.pid}`, t); renameSync(`${datei}.${process.pid}`, datei); return t;
}
// Der erste Stand ab Nacht n, bei dem gerade ein neuer Ort zu wählen ist
export function standWahl(saat = 5) {
  const datei = join(tmpdir(), `papiermond-${kennung}-${saat}-wahl.json`); try { return readFileSync(datei, 'utf8'); } catch { /* noch nicht gerechnet */ }
  const s = R.neuesSpiel(saat, Date.now()), z = R.zufall({ rng: saat * 31 + 5 }); while (!s.wahl) nachtSpielen(s, 'klug', z); const t = packen(s); writeFileSync(`${datei}.${process.pid}`, t); renameSync(`${datei}.${process.pid}`, datei); return t;
}
