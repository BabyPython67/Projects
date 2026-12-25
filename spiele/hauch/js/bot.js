// Spielt die Flamme wie ein Mensch: schauen, wo es fehlt – heizen – absetzen – blasen. Dient Messung, Tests und Vorführung.
import { Glas, DT, weich } from './glas.js';
import { radius } from './formen.js';
/** koennen 0..1: 0 = zufällig, 1 = geduldiger Meister. Liefert je Schritt eine Eingabe. */
export function bot(glas, z, koennen = 1) {
  let ein = { x: .2, an: 0, breit: 1, atem: 0, zug: 0 }, warte = 0, n = 60, h = {}, fertig = false;
  const reakt = .09 + (1 - koennen) * .28, zitter = .025 + (1 - koennen) * .1, blick = (1 - koennen) * .05;
  return { get fertig() { return fertig; }, schritt() {
    warte -= DT; if (warte > 0) return ein; warte = reakt * z.zwischen(.8, 1.2);
    if (koennen <= 0) { ein = { x: z() * glas.ziel.laenge, an: z() < .7 ? 1 : 0, breit: z.zwischen(.6, 1.8), atem: z() < .55 ? z() : z() < .3 ? -z() : 0, zug: z() < .25 ? z.zwischen(-1, 1) : 0 }; warte = z.zwischen(.2, 1.2); return ein; }
    const ziel = glas.ziel, L = Math.max(ziel.laenge, glas.spitze()); glas.huelle(n, L, h);
    const liste = []; let best = 0, bx = .2, bd = 0, plus = 0, heissPlus = 0, heissMinus = 0;
    for (let i = 3; i < n; i++) {
      const x = L * i / (n - 1); let s = 0, g = 0; for (let k = -4; k <= 4; k++) { const j = i + k; if (j < 2 || j >= n) continue; const q = Math.exp(-k * k / 8), d = radius(ziel, L * j / (n - 1)) - h.r[j] + z.zwischen(-blick, blick); s += d * q; g += q; }
      s /= g; const p = weich(h.T[i]) * (h.r[i] > 0 ? 1 : 0); if (s > 0) heissPlus += p * s; else heissMinus -= p * s;
      const wert = s > 0 ? s : -s * .55; liste.push([x, s, wert, h.T[i]]); if (wert > best) { best = wert; bx = x; bd = s; } plus = Math.max(plus, s);
    }
    const lang = ziel.laenge - glas.spitze(), sp = glas.spitze(); ein = { ...ein, zug: 0, atem: 0 };
    const Tbei = x => { let b = 0, d = 9; for (let i = 3; i < glas.x.length; i++) { const e = Math.abs(glas.x[i] - x); if (e < d) { d = e; b = glas.T[i]; } } return b; };
    if (best < .012 && Math.abs(lang) < .02) { fertig = true; ein.an = 0; return ein; }
    // Unter den Stellen, denen es am meisten fehlt, zuerst die kälteste – so wandert die Flamme gleichmäßig.
    let kalt = 9; for (const [x, s, w, T] of liste) if (w > best * .55 && Math.sign(s) === Math.sign(bd) && x < sp && T < kalt) { kalt = T; bx = x; }
    let hx = Math.min(bx, sp - .02), breit = best > .05 ? 1.5 : best > .025 ? 1 : .7; const soll = 1.02;
    if (lang > .035 && (lang > best * .9)) { hx = Math.min(sp - .05, klemmX(engste(glas, ziel, sp), sp)); breit = 1.5; if (Tbei(hx) > .72) ein.zug = Math.min(1, lang * 9); }
    else if (lang < -.03 && -lang > best * .8) { hx = sp - .05; breit = 1.4; if (Tbei(hx) > .72) ein.zug = Math.max(-1, lang * 9); }
    ein.breit = breit; ein.x = hx + z.zwischen(-zitter, zitter); ein.an = Tbei(hx) < soll ? 1 : 0;
    if (ein.zug === 0) {
      if (heissPlus > heissMinus * 1.35 && heissPlus > .01) ein.atem = Math.min(1, .25 + plus * 9 + (Tbei(hx) > .7 ? .2 : 0));
      else if (bd < 0 && heissMinus > .01) ein.atem = -.7;
    } else if (heissPlus > .05 && lang > 0) ein.atem = .3;
    return ein;
  } };
}
const klemmX = (x, sp) => Math.max(.08, Math.min(sp - .04, x));
function engste(glas, ziel, sp) { let b = sp * .7, d = -9; for (let i = 8; i < glas.x.length - 6; i++) { const x = glas.x[i], u = x / sp * ziel.laenge, e = glas.r[i] - radius(ziel, u); if (e > d) { d = e; b = x; } } return b; }
export function spieleForm(ziel, z, koennen, zeit = 45, opt = {}) {
  let g = new Glas(ziel, opt), t = 0, brueche = 0, b = bot(g, z, koennen);
  while (t < zeit && !b.fertig) { g.schritt(b.schritt()); t += DT; if (g.kaputt) { brueche++; g = new Glas(ziel, opt); b = bot(g, z, koennen); } }
  return { ...g.bewerte(), zeit: t, brueche, glas: g };
}
