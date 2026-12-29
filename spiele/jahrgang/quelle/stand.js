// Speichern, Laden, Sicherungscode. Alte Stände werden ergänzt, nie verworfen.
import { neuerStand, FASSUNG, KERZEN, GLAESER, neueWuensche, stammgaeste, wunschVon } from './regeln.js';
import { STUFEN, ROHDINGE, rohStufe } from './daten.js';
export const SCHLUESSEL = 'jahrgang.stand';

export function heile(roh) {
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return null;
  const n = neuerStand(typeof roh.saat === 'number' ? roh.saat : undefined); const s = { ...n, ...roh };
  for (const k of ['stets', 'einst', 'lehre', 'volk', 'buch', 'tage', 'plaetze', 'stamm']) s[k] = { ...n[k], ...(roh[k] && typeof roh[k] === 'object' ? roh[k] : {}) };
  const ding = d => d && STUFEN[d.s] ? { ...d, s: d.s, roh: ROHDINGE.includes(d.roh) ? d.roh : 'milch', a: +d.a || 0, st: +d.st || 0 } : null;
  s.tablett = [0, 1, 2].map(i => ding((roh.tablett || [])[i])); for (const k in s.plaetze) { const d = ding(s.plaetze[k]); if (d) s.plaetze[k] = d; else delete s.plaetze[k]; }
  for (const k of ['zeitalter', 'andenken']) if (!Array.isArray(s.volk[k])) s.volk[k] = []; if (!s.volk.gaben || typeof s.volk.gaben !== 'object') s.volk.gaben = {}; s.volk.zeitalter = s.volk.zeitalter.filter(z => z && (STUFEN[z.s] || z.warte >= 0));
  for (const k of ['roh', 'erledigt', 'aktiv', 'neu', 'siegel']) if (!Array.isArray(s[k])) s[k] = n[k];
  s.roh = s.roh.filter(r => ROHDINGE.includes(r) && STUFEN[rohStufe(r)]); if (!s.roh.length) s.roh = ['milch'];
  for (const k in s.buch) if (!STUFEN[k]) delete s.buch[k];
  if (!KERZEN[s.kerzenart]) s.kerzenart = 'talg'; if (s.glas && !GLAESER[s.glas]) s.glas = 'honig'; if (!(s.kerze > 0)) s.kerze = 1; s.kerze = Math.min(1, s.kerze);
  s.offen = Math.max(2, Math.min(8, +s.offen || 2)); s.v = FASSUNG;
  neueWuensche(s); stammgaeste(s); s.aktiv = [...new Set(s.aktiv)].filter(id => wunschVon(s, id)); s.neu = s.neu.filter(id => s.aktiv.includes(id)); return s;
}
export function lade(speicher) {
  for (const k of [SCHLUESSEL, SCHLUESSEL + '.vorher']) { try { const t = speicher.getItem(k); if (t) { const s = heile(JSON.parse(t)); if (s) return s; } } catch { /* nächster Versuch */ } }
  return null;
}
export function sichere(speicher, stand) {
  try { const alt = speicher.getItem(SCHLUESSEL); const neu = JSON.stringify(stand); if (alt && alt !== neu) speicher.setItem(SCHLUESSEL + '.vorher', alt); speicher.setItem(SCHLUESSEL, neu); return true; } catch { return false; }
}
// Sicherungscode: JG1-<Prüfsumme>-<Base64url>. Kurz genug zum Kopieren, robust gegen Umbrüche.
const summe = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
export function code(stand) {
  const s = structuredClone(stand); for (const d of [...s.tablett, ...Object.values(s.plaetze)]) if (d) { d.a = +d.a.toPrecision(7); d.st = +d.st.toPrecision(7); }
  const t = JSON.stringify(s); const b = new TextEncoder().encode(t); let r = ''; for (const x of b) r += String.fromCharCode(x);
  const e = btoa(r).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); return 'JG1.' + summe(e) + '.' + e;
}
export function ausCode(text) {
  const t = String(text || '').replace(/\s+/g, ''); const m = /JG1\.([a-z0-9]+)\.([A-Za-z0-9_-]+)/.exec(t);
  if (!m) return { fehler: 'Das ist kein Sicherungscode. Er beginnt mit JG1.' };
  if (summe(m[2]) !== m[1]) return { fehler: 'Der Code ist unvollständig. Bitte noch einmal ganz kopieren.' };
  try { const r = atob(m[2].replaceAll('-', '+').replaceAll('_', '/')); const s = heile(JSON.parse(new TextDecoder().decode(Uint8Array.from(r, c => c.charCodeAt(0))))); return s ? { stand: s } : { fehler: 'Der Code enthält keinen Spielstand.' }; }
  catch { return { fehler: 'Der Code lässt sich nicht lesen.' }; }
}
