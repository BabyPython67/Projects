// Spielstand: packen, prüfen, umziehen. Browser-frei testbar (der Speicher wird hereingereicht).
import { neuesSpiel, FASSUNG, leererAusbau, tischLeeren, gabenZiehen } from './regeln.js';

const Q = 2000, FQ = 1e8;
// Punkte als Schritte vom vorigen Punkt: kleine Zahlen, kürzerer Sicherungscode
const polyRein = p => { let x = 0, y = 0; return p.flatMap(q => { const a = Math.round(q[0] * Q), b = Math.round(q[1] * Q), l = [a - x, b - y]; x = a; y = b; return l; }); };
const polyRaus = a => { const p = []; let x = 0, y = 0; for (let i = 0; i + 1 < a.length; i += 2) p.push([(x += a[i]) / Q, (y += a[i + 1]) / Q]); return p; };
const falzRein = f => [Math.round(f.nx * FQ), Math.round(f.ny * FQ), Math.round(f.d * FQ)];
const falzRaus = a => ({ nx: a[0] / FQ, ny: a[1] / FQ, d: a[2] / FQ });
const mondRein = m => m && { ...m, falze: m.falze.map(falzRein), schnitte: m.schnitte.map(s => [s.tiefe, ...polyRein(s.poly)]) };
const mondRaus = m => m && { ...m, falze: m.falze.map(falzRaus), schnitte: m.schnitte.map(a => ({ tiefe: a[0], poly: polyRaus(a.slice(1)) })) };
const rund = p => ({ ...p, x: Math.round(p.x * 1e5) / 1e5, y: Math.round(p.y * 1e5) / 1e5 });

export function packen(s) {
  const o = { ...s, album: s.album.map(mondRein), tisch: mondRein(s.tisch), letzte: { ...s.letzte, falze: s.letzte.falze.map(falzRein) }, land: { ...s.land, wasser: mondRein(s.land.wasser) }, pflanzen: s.pflanzen.map(rund) };
  if (s.tag) o.tag = { ...s.tag, mond: mondRein(s.tag.mond), heim: s.tag.heim && { ...s.tag.heim, tisch: mondRein(s.tag.heim.tisch) } };
  return JSON.stringify(o);
}
export function entpacken(text) {
  const o = JSON.parse(text);
  if (!o || typeof o !== 'object' || !Number.isFinite(o.v) || !Array.isArray(o.pflanzen) || !(o.nacht >= 1)) throw new Error('kein Spielstand');
  if (o.v > FASSUNG) throw new Error('neuer');
  // Ältere Stände: fehlende Felder bekommen die heutigen Vorgaben
  const n = neuesSpiel(o.rng || 1, o.zeit || 0), s = { ...n, ...o, v: FASSUNG };
  s.ausbau = { ...leererAusbau(), ...o.ausbau }; s.land = { ...n.land, ...o.land }; s.best = { ...n.best, ...o.best }; s.opt = { ...n.opt, ...o.opt };
  s.album = (o.album || []).map(mondRaus); s.land.wasser = mondRaus(o.land?.wasser) || null;
  s.letzte = { ...n.letzte, ...o.letzte, falze: (o.letzte?.falze || []).map(falzRaus) };
  if (o.tisch) s.tisch = { ...n.tisch, ...mondRaus(o.tisch) }; else tischLeeren(s);
  if (o.tag) { s.tag = { ...o.tag, mond: mondRaus(o.tag.mond) }; if (o.tag.heim) s.tag.heim = { ...o.tag.heim, tisch: mondRaus(o.tag.heim.tisch) }; }
  if (!Number.isFinite(s.tau)) s.tau = 0; s.erbe = { ...o.erbe }; if (s.wahl && !s.wahl.gabe) s.wahl = { ...s.wahl, gabe: gabenZiehen(s) }; // wer schon vor der Wahl stand, bekommt sein Werkzeug auch
  return s;
}

const A = 'papiermond.stand', B = 'papiermond.davor';
export function speichern(sp, s) {
  const t = packen(s);
  try {
    const alt = sp.getItem(A);
    if (alt && alt !== t) try { JSON.parse(alt); sp.setItem(B, alt); } catch { /* kaputten Stand nicht aufheben */ }
    sp.setItem(A, t); return true;
  } catch { return false; }
}
export function laden(sp) {
  let kaputt = false;
  for (const k of [A, B]) { let t = null; try { t = sp.getItem(k); } catch { return { s: null, gesperrt: true }; } if (t) try { return { s: entpacken(t), ersatz: k === B }; } catch { kaputt = true; } }
  return { s: null, kaputt };
}

// ---- Sicherungscode ----
function pruef(b) { let h = 2166136261; for (const c of b) h = Math.imul(h ^ c, 16777619); return (h >>> 0).toString(36).padStart(7, '0'); }
const b64 = b => { let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const strom = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
export async function codeAus(s) {
  let b = new TextEncoder().encode(packen(s)), art = 'r';
  if (typeof CompressionStream !== 'undefined') try { b = await strom(b, new CompressionStream('deflate-raw')); art = 'd'; } catch { /* unverdichtet geht auch */ }
  return `MOND1${art}.${pruef(b)}.${b64(b)}`;
}
export async function codeEin(text) {
  const m = /MOND1([rd])\.([0-9a-z]{7})\.([\w-]+)/.exec(String(text).replace(/\s+/g, ''));
  if (!m) throw new Error('Das ist kein Sicherungscode von Papiermond.');
  let b; try { b = unb64(m[3]); } catch { throw new Error('Der Code ist beschädigt.'); }
  if (pruef(b) !== m[2]) throw new Error('Der Code ist unvollständig. Kopier ihn noch einmal ganz.');
  if (m[1] === 'd') { if (typeof DecompressionStream === 'undefined') throw new Error('Dieser Browser ist zu alt für den Code.'); b = await strom(b, new DecompressionStream('deflate-raw')); }
  try { return entpacken(new TextDecoder().decode(b)); }
  catch (e) { throw new Error(e.message === 'neuer' ? 'Der Code stammt aus einer neueren Fassung. Lade das Spiel neu.' : 'Der Code enthält keinen lesbaren Spielstand.'); }
}
