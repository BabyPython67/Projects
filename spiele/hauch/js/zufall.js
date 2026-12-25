// Fester, wiederholbarer Zufall (mulberry32) – gleicher Samen, gleiches Weihnachten.
export function zufall(samen) {
  let a = samen >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.zwischen = (a, b) => a + (b - a) * r();
  r.ganz = (a, b) => a + Math.floor(r() * (b - a + 1));
  r.aus = l => l[Math.floor(r() * l.length)];
  r.mische = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  return r;
}
export function streu(text) { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
export const klemm = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
