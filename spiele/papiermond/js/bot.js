// Ein Mitspieler, der dieselben Züge macht wie ein Mensch. Drei Aufgaben:
// Messung im README, „Was wäre gegangen?“ am Morgen und der Vergleichswert im Mond des Tages.
import { falzVon, falzGueltig, klappen, abbilden, kreis, lagen, aufPapier } from './geo.js';
import * as R from './regeln.js';

const zahlt = (s, p) => ({ b: 1, z: 1, k: 1, g: 1, f: 1, u: 1 })[p.art] && (p.ruht <= 0 || s.papier === 'loesch');
function haufen(orte, wach, rp, anzahl, lagenZahl, voll) {
  // beste Kreise um übereinanderliegende Blüten, gierig nacheinander
  let frei = orte.slice(), aus = [], ges = 0;
  for (let c = 0; c < anzahl && frei.length; c++) {
    let best = null;
    // Startpunkte: dort, wo schon viel Wert dicht beieinander liegt
    const saat = frei.length <= 12 ? frei : frei.map(m => ({ m, n: frei.reduce((n, o) => n + (Math.abs(o.x - m.x) < rp && Math.abs(o.y - m.y) < rp ? o.w : 0), 0) })).sort((a, b) => b.n - a.n).slice(0, 9).map(e => e.m);
    for (const m of saat) {
      const l = frei.map(o => ({ o, d: Math.hypot(o.x - m.x, o.y - m.y) })).sort((a, b) => a.d - b.d);
      const sd = Math.min(9, ...wach.map(w => Math.hypot(w.x - m.x, w.y - m.y))) - rp * .75;
      let sum = 0, zahl = 0, stern = 0;
      for (let k = 0; k < l.length && k < 40; k++) {
        if (l[k].o.st) stern++; else { sum += l[k].o.w; zahl++; }
        const r = l[k].d + rp * .98; if (r > sd || r > (voll ? .95 : .5)) break;
        const punkt = sum * zahl * 2 ** stern / (voll ? Math.min(.1, .035 + r * r * Math.min(lagenZahl, 24) * .55) : .035 + r * r * Math.min(lagenZahl, 24) * .55);
        if (!best || punkt > best.punkt) best = { punkt, x: m.x, y: m.y, r, l: l.slice(0, k + 1).map(e => e.o) };
      }
    }
    if (!best) break;
    aus.push(best); ges += best.punkt; const weg = new Set(best.l); frei = frei.filter(o => !weg.has(o));
  }
  return { aus, ges };
}
const anfangsFalze = s => { const t = { ...s, tisch: null }; R.tischLeeren(t); return t.tisch.falze.slice(); }; // Altpapier und Sturm: da ist schon gefaltet
export function planen(s, r, { kandidaten = 30, breite = 2, saeen = false } = {}) {
  const rp = R.radius(s), F = R.falzeFrei(s), C = R.schnitteFrei(s), start = anfangsFalze(s);
  const voll = R.festHeute(s) === 'voll', orte0 = s.pflanzen.filter(p => zahlt(s, p) || p.art === 'x').map(p => p.art === 'x' ? { id: p.id, x: p.x, y: p.y, w: 0, st: 1 } : { id: p.id, x: p.x, y: p.y, w: Math.max(1, R.wert(s, p)) });
  const wach0 = s.pflanzen.filter(p => p.art === 's' || p.art === 'v').map(p => ({ x: p.x, y: p.y }));
  const lege = (l, f) => l.map(o => { const [x, y] = klappen(f, [o.x, o.y]); return { ...o, x, y }; });
  let anf = { falze: start, orte: orte0, wach: wach0 };
  for (const f of start) { anf.orte = lege(anf.orte, f); anf.wach = lege(anf.wach, f); }
  const cE = Math.max(1, C - (saeen && C > 1 ? 1 : 0));
  anf.h = haufen(anf.orte, anf.wach, rp, cE, 2 ** start.length, voll);
  let beste = anf, strahl = [anf];
  for (let i = start.length; i < F; i++) {
    const neu = [];
    for (const b of strahl) {
      if (b.orte.length < 2) continue;
      for (let k = 0; k < kandidaten; k++) {
        const a = b.orte[Math.floor(r() * b.orte.length)], z = b.orte[Math.floor(r() * b.orte.length)];
        const f = falzVon([a.x, a.y], [z.x, z.y]);
        if (!f || Math.hypot(a.x - z.x, a.y - z.y) < rp * .5 || !falzGueltig(b.falze, f)) continue;
        const n = { falze: b.falze.concat([f]), orte: lege(b.orte, f), wach: lege(b.wach, f) };
        n.h = haufen(n.orte, n.wach, rp, cE, 2 ** n.falze.length, voll); neu.push(n);
      }
    }
    if (!neu.length) break;
    neu.sort((a, b) => b.h.ges - a.h.ges); strahl = neu.slice(0, breite);
    if (strahl[0].h.ges > beste.h.ges || saeen) beste = strahl[0];
  }
  const schnitte = beste.h.aus.map(c => kreis(c.x, c.y, c.r, 14));
  if (saeen && schnitte.length < C) {
    const lg = lagen(beste.falze); let bo = null;
    const alle = s.pflanzen.map(p => { const [x, y] = abbilden(beste.falze, [p.x, p.y]); return { x, y, s: p.art === 's' }; });
    for (let k = 0; k < 120; k++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * .9, x = Math.cos(a) * d, y = Math.sin(a) * d;
      if (!aufPapier(lg, [x, y])) continue;
      const m = Math.min(...alle.map(o => Math.hypot(o.x - x, o.y - y) - (o.s ? rp * .3 : rp * -.6)));
      const q = Math.min(m, .16); if (q > .03 && (!bo || q > bo.q)) bo = { q, x, y };
    }
    if (bo) schnitte.push(kreis(bo.x, bo.y, bo.q, 14));
  }
  return { falze: beste.falze, start: start.length, schnitte };
}
export function ausfuehren(s, plan) {
  R.tischLeeren(s);
  for (const f of plan.falze.slice(plan.start)) R.falten(s, f);
  for (const c of plan.schnitte) R.schneiden(s, c);
}
export function probe(s, plan, N = 64) {
  return R.scheinen(s, { falze: plan.falze, schnitte: plan.schnitte.map(poly => ({ poly, tiefe: plan.falze.length })), papier: s.papier }, N);
}
export function besterZug(s, r, o = {}) {
  let best = null;
  for (let i = 0; i < (o.anlaeufe || 2); i++) { const p = planen(s, r, o), e = probe(s, p); if (!best || e.tau > best.e.tau) best = { plan: p, e }; }
  return best;
}

const GEWICHT = { falz: 2.6, schnitt: 1.8, land: 2, licht: 1, boden: .7, wurzel: 1.6 };
export function klugKaufen(s) {
  for (let i = 0; i < 20; i++) {
    const l = Object.keys(R.AUSBAU).filter(a => s.ausbau[a] < R.AUSBAU[a].max).map(a => ({ a, q: R.kosten(s, a) / GEWICHT[a] })).sort((a, b) => a.q - b.q);
    if (!l.length || !R.kaufen(s, l[0].a)) return;
  }
}
export function wahllosKaufen(s, r) {
  for (let i = 0; i < 20; i++) {
    const l = Object.keys(R.AUSBAU).filter(a => s.ausbau[a] < R.AUSBAU[a].max && R.kosten(s, a) <= s.tau);
    if (!l.length) return; R.kaufen(s, l[Math.floor(r() * l.length)]);
  }
}
// Eine ganze Nacht spielen. art: 'klug' | 'mittel' | 'wahllos'
export function nachtSpielen(s, art, r) {
  if (s.wahl) R.weiterziehen(s, art === 'wahllos' ? Math.floor(r() * s.album.length) : s.album.length - 1, s.wahl.eig[art === 'klug' && s.wahl.gabe?.length ? s.wahl.gabe.reduce((b, g, i, l) => R.GABEN.indexOf(g) < R.GABEN.indexOf(l[b]) ? i : b, 0) : Math.floor(r() * s.wahl.eig.length)]);
  if (s.nacht === 4 && !s.wunsch.length) R.neueWuensche(s);
  if (s.nacht >= 4) art === 'wahllos' ? wahllosKaufen(s, r) : klugKaufen(s);
  if (art === 'wahllos') {
    if (s.angebot.length) R.papierWaehlen(s, s.angebot[Math.floor(r() * s.angebot.length)]);
    const rp = R.radius(s), F = R.falzeFrei(s), C = R.schnitteFrei(s);
    const ort = () => { const l = s.pflanzen.filter(p => p.art !== 's' && p.art !== 'v' && !(p.ruht > 0)), p = l[Math.floor(r() * l.length)]; return p ? abbilden(s.tisch.falze, [p.x, p.y]) : [0, 0]; };
    for (let i = 0; i < 12 && s.tisch.falze.length < F; i++) { const f = falzVon(ort(), ort()); if (f && falzGueltig(s.tisch.falze, f)) R.falten(s, f); }
    for (let i = 0; i < C; i++) { const p = ort(); R.schneiden(s, kreis(p[0], p[1], rp * (1.1 + r() * .8), 14)); }
    return R.aufhaengen(s, s.zeit);
  }
  const voll = R.wachsend(s) / R.platz(s), o = art === 'klug' ? { kandidaten: 26, breite: 2, anlaeufe: 1 } : { kandidaten: 6, breite: 1, anlaeufe: 1 };
  const w = R.offeneWuensche(s);
  o.saeen = voll < (w.some(x => x.art === 'garten') ? 1 : .75);
  let best = null;
  for (const p of s.angebot.length ? s.angebot : ['schreib']) {
    if (s.angebot.length) R.papierWaehlen(s, p);
    const b = besterZug(s, r, o); b.p = p;
    b.q = b.e.tau * (p === 'samen' && voll < .5 ? 3 : 1);
    if (!best || b.q > best.q) best = b;
  }
  if (s.angebot.length) R.papierWaehlen(s, best.p);
  if (w.some(x => x.art === 'einer') && r() < .34) best.plan.schnitte.length = 1;
  if (w.some(x => x.art === 'fein') && r() < .4) { // so viele Schnitte, wie die Leuchtkraft erlaubt
    const gut = [];
    for (const c of best.plan.schnitte) { gut.push(c); if (probe(s, { ...best.plan, schnitte: gut }).hell < 2.05) gut.pop(); }
    if (gut.length) best.plan.schnitte = gut;
  }
  ausfuehren(s, best.plan);
  return R.aufhaengen(s, s.zeit);
}
