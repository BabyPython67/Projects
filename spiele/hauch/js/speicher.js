// Spielstand: doppelt abgelegt (localStorage und IndexedDB), dazu ein Sicherungscode zum Mitnehmen.
import { FORMEN, FORM, M } from './formen.js';
import { streu, klemm } from './zufall.js';
export const SCHLUESSEL = 'hauch-stand', VERSION = 1;
const Z = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', RMAX = .42, PN = 40;
export const packeProfil = (r) => { let s = ''; for (let i = 0; i < PN; i++) { const u = i / (PN - 1) * (r.length - 1), a = Math.min(r.length - 2, u | 0), v = r[a] + (r[a + 1] - r[a]) * (u - a); const q = Math.round(klemm(v / RMAX) * 4095); s += Z[q >> 6] + Z[q & 63]; } return s; };
export function entpackeProfil(s, laenge) { const r = new Float32Array(M), v = Array.from({ length: s.length >> 1 }, (_, i) => (Math.max(0, Z.indexOf(s[2 * i])) * 64 + Math.max(0, Z.indexOf(s[2 * i + 1]))) / 4095 * RMAX); for (let i = 0; i < M; i++) { const u = i / (M - 1) * (v.length - 1), a = Math.min(v.length - 2, u | 0), t = u - a, p0 = v[Math.max(0, a - 1)], p1 = v[a], p2 = v[a + 1], p3 = v[Math.min(v.length - 1, a + 2)]; r[i] = Math.max(0, p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)))); } r[M - 1] = 0; return { laenge, r }; }
/** Ein fertiges Stück: f Form, c Farbe, g Güte, j Jahr, l Länge, p Profil, s Samen fürs Muster, v von wem, h wie oft gehängt */
export function stueck(glas, muster, guete, jahr, von) { const l = glas.spitze(), h = glas.huelle(M, l); return { f: muster.f, c: muster.c, g: guete, j: jahr, l: +l.toFixed(3), p: packeProfil(h.r), s: muster.s, v: von, h: 0 }; }

const b64 = u => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function presse(u, zurueck) { const s = zurueck ? new DecompressionStream('deflate-raw') : new CompressionStream('deflate-raw'); return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer()); }
/** Geschenk: ein einzelnes Stück als kurzer Text für einen Link */
export const alsGeschenk = (o, gruss = '') => { const t = JSON.stringify([FORMEN.findIndex(f => f.id === o.f), o.c, o.g, o.j, Math.round(o.l * 1000), o.p, o.s, o.v, gruss.slice(0, 60)]); return b64(new TextEncoder().encode(t)) + '.' + (streu(t) % 46656).toString(36); };
export function ausGeschenk(text) {
  try {
    const [a, p] = text.trim().split('.'), t = new TextDecoder().decode(un64(a)); if ((streu(t) % 46656).toString(36) !== p) return null;
    const [f, c, g, j, l, pr, s, v, gruss] = JSON.parse(t), form = FORMEN[f];
    if (!form || !['rot', 'gold', 'gruen', 'blau', 'silber'].includes(c) || typeof pr !== 'string' || pr.length !== PN * 2 || !(l > 100 && l < 1600)) return null;
    return { stueck: { f: form.id, c, g: klemm(+g || 0, 0, 100), j: +j || 0, l: l / 1000, p: pr, s: +s || 1, v: String(v).slice(0, 20), h: 0, von: 1 }, gruss: String(gruss || '').slice(0, 60) };
  } catch { return null; }
}
export async function alsCode(stand) {
  const t = JSON.stringify(stand), roh = new TextEncoder().encode(t), p = (streu(t) % 2176782336).toString(36);
  if (typeof CompressionStream !== 'undefined') try { return 'HAUCH1z.' + b64(await presse(roh)) + '.' + p; } catch { /* dann ungepackt */ }
  return 'HAUCH1p.' + b64(roh) + '.' + p;
}
export async function ausCode(code) {
  const m = String(code).replace(/\s+/g, '').match(/HAUCH1([zp])\.([\w-]+)\.([0-9a-z]+)/); if (!m) throw new Error('Das ist kein Hauch-Code.');
  let t; try { let u = un64(m[2]); if (m[1] === 'z') u = await presse(u, true); t = new TextDecoder().decode(u); } catch { throw new Error('Der Code ist unvollständig.'); }
  if ((streu(t) % 2176782336).toString(36) !== m[3]) throw new Error('Der Code ist beschädigt.');
  const s = pruefe(JSON.parse(t)); if (!s) throw new Error('Der Code passt nicht zu diesem Spiel.'); return s;
}
export function pruefe(s) { return s && s.version === VERSION && Number.isInteger(s.partie) && s.familie && Array.isArray(s.familie.leute) && Array.isArray(s.kiste) && s.kiste.every(o => FORM[o.f]) ? s : null; }

function db() { return new Promise((ok, nein) => { const a = indexedDB.open('hauch', 1); a.onupgradeneeded = () => a.result.createObjectStore('s'); a.onsuccess = () => ok(a.result); a.onerror = () => nein(a.error); }); }
export async function dbSchreib(v) { try { const d = await db(); await new Promise((ok, nein) => { const t = d.transaction('s', 'readwrite'); t.objectStore('s').put(v, 'stand'); t.oncomplete = ok; t.onerror = nein; }); d.close(); } catch { /* localStorage bleibt */ } }
export async function dbLies() { try { const d = await db(); const v = await new Promise((ok, nein) => { const a = d.transaction('s').objectStore('s').get('stand'); a.onsuccess = () => ok(a.result); a.onerror = nein; }); d.close(); return v; } catch { return null; } }
export function sichere(stand, ls = globalThis.localStorage) { stand.zeit = Date.now(); const t = JSON.stringify(stand); try { ls.setItem(SCHLUESSEL, t); } catch { /* voll oder gesperrt */ } if (globalThis.indexedDB) dbSchreib(t); }
/** Nimmt den jüngeren der beiden Stände. */
export async function lade(ls = globalThis.localStorage) {
  const l = []; const nimm = t => { try { const s = pruefe(JSON.parse(t)); if (s) l.push(s); } catch { /* unlesbar */ } };
  try { nimm(ls.getItem(SCHLUESSEL)); } catch { /* gesperrt */ } if (globalThis.indexedDB) nimm(await dbLies());
  return l.sort((a, b) => (b.zeit || 0) - (a.zeit || 0))[0] || null;
}
