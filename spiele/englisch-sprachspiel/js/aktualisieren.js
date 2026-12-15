// Version prüfen und auf Knopfdruck aktualisieren.
// version.json kommt immer frisch aus dem Netz, VERSION ist die gerade laufende Fassung.
import { VERSION } from './version.js';

const warte = (ms) => new Promise((r) => setTimeout(r, ms));

// Neueste Version im Netz; null, wenn kein Internet da ist
export async function neuesteVersion() {
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout?.(10000) });
    const v = r.ok ? await r.json() : null;
    return Number.isInteger(v?.nr) ? v : null;
  } catch { return null; }
}

// Lädt die neue Fassung in den Gerätespeicher. melde(text) zeigt den Zwischenstand.
// Ergebnis: 'aktuell' | 'offline' | 'bereit' (jetzt neu laden) | 'spaeter' | 'abbruch'
export async function aktualisiere(melde, { geduld = 120000 } = {}) {
  melde('Suche nach einer neuen Version …');
  const v = await neuesteVersion();
  if (!v) return { art: 'offline' };
  if (v.nr <= VERSION.nr) return { art: 'aktuell' };
  const reg = await navigator.serviceWorker?.getRegistration();
  if (!reg) return { art: 'bereit', v };

  melde(`Version ${v.nr} wird geladen …`);
  const name = `unredacted-v${v.nr}`;
  const fertig = async () => !reg.installing && !reg.waiting && reg.active?.state === 'activated' && await caches.has(name);
  let fehler = false;
  reg.update().catch(() => { fehler = true; });
  let leer = 0;
  for (const ende = Date.now() + geduld; Date.now() < ende; await warte(300)) {
    if (await fertig()) return { art: 'bereit', v };
    if (reg.installing || reg.waiting) {
      leer = 0;
      if (await caches.has(name)) {
        const n = (await (await caches.open(name)).keys()).length;
        melde(`Version ${v.nr} wird geladen … ${n}${v.dateien ? ` von ${v.dateien}` : ''} Dateien`);
      }
    } else if (fehler || ++leer > 25) return { art: fehler ? 'abbruch' : 'spaeter', v };
  }
  return { art: 'abbruch', v };
}
