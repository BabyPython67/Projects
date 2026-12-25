// Das Glas: eine dünne, zähe Haut aus N Ringen. Hitze macht sie weich, Atem treibt sie nach außen,
// Oberflächenspannung zieht sie zusammen. Die eine Regel, die alles trägt: Dünnes Glas kühlt schneller –
// eine heiße, gleichmäßige Wand bläst sich von selbst glatt, eine fleckig erhitzte beult.
import { klemm } from './zufall.js';
import { M, HALS, radius } from './formen.js';
export const N = 90, DT = 1 / 90;
export const K = {
  heiz: 2.6, kuehl: .30, strahl: .27, leit: .0011,
  druck: .125, spannung: .0018, zug: .34, glatt: .00042,
  weichAb: .46, breite: .085, duenn: .5, riss: .13, fluss: .0016, vor: .9,
};
export class Glas {
  constructor(ziel, opt = {}) {
    this.ziel = ziel; this.opt = opt;
    // Start: ein Stück Rohr mit runder Kuppe, dessen Glasmenge genau für die Form reicht.
    const r0 = .078; let bauch = 0; for (let u = .45; u < .97; u += .04) bauch = Math.max(bauch, radius(ziel, ziel.laenge * u));
    // Runde Formen gelingen mit Heizen und Pusten allein. Lange muss man ziehen: Das Rohrstück ist nie länger als .56.
    const L0 = klemm(ziel.laenge - Math.max(0, bauch - r0) * K.vor, .24, .56);
    this.x = new Float64Array(N); this.r = new Float64Array(N); this.T = new Float64Array(N); this.m = new Float64Array(N); this.w = new Float64Array(N);
    const bogen = L0 - r0 + r0 * Math.PI / 2;
    for (let i = 0; i < N; i++) {
      const s = bogen * i / (N - 1);
      if (s < L0 - r0) { this.x[i] = s; this.r[i] = r0 - (r0 - HALS) * Math.max(0, 1 - s / .05) ** 2; }
      else { const a = (s - (L0 - r0)) / r0; this.x[i] = L0 - r0 + r0 * Math.sin(a); this.r[i] = r0 * Math.cos(a); }
    }
    this.r[N - 1] = 0;
    let flaeche = 0; const h = ziel.laenge / (M - 1);
    for (let i = 1; i < M; i++) flaeche += (ziel.r[i] + ziel.r[i - 1]) / 2 * Math.hypot(h, ziel.r[i] - ziel.r[i - 1]);
    this.menge = flaeche; let a0 = 0; const A = this.flaechen(); 
    // Der Kolben ist vorbereitet: Wo die Form dick wird, sitzt schon mehr Glas.
    const teil = i => { const u = (this.x[i] + this.x[i - 1]) / 2 / L0 * ziel.laenge; let s = 0; for (let k = -3; k <= 3; k++) s += Math.max(.05, radius(ziel, klemm(u + k * .03, 0, ziel.laenge * .97))); return A[i] * s; };
    for (let i = 1; i < N; i++) a0 += teil(i);
    for (let i = 1; i < N; i++) this.m[i] = flaeche * teil(i) / a0;
    this.P = 0; this.Z = 0; this.flamme = { x: L0 * .6, an: 0, breit: 1 }; this.zeit = 0; this.riss = 0; this.kaputt = false; this.wellen = 0;
    this.wand();
  }
  flaechen() { // Fläche / 2π des Rings zwischen Knoten i-1 und i; m[i] ist die Glasmenge darin
    const A = this.A ||= new Float64Array(N), { x, r } = this;
    for (let i = 1; i < N; i++) A[i] = Math.hypot(x[i] - x[i - 1], r[i] - r[i - 1]) * (r[i] + r[i - 1]) / 2;
    return A;
  }
  wand() {
    const A = this.flaechen(), { m, w } = this;
    for (let i = 1; i < N - 1; i++) w[i] = (m[i] + m[i + 1]) / Math.max(A[i] + A[i + 1], 1e-7);
    w[0] = w[1]; w[N - 1] = w[N - 2] = (m[N - 1] + m[N - 2] + m[N - 3]) / Math.max(1e-7, A[N - 1] + A[N - 2] + A[N - 3]);
  }
  /** ein: {x, an 0..1, breit .6..1.8, atem -1..1, zug -1..1} */
  schritt(ein) {
    if (this.kaputt) return;
    const { x, r, T, m, w, flamme: f } = this, o = this.opt, dt = DT;
    this.zeit += dt; f.x += klemm(ein.x - f.x, -3.2 * dt, 3.2 * dt); f.an += (ein.an - f.an) * Math.min(1, dt * 9); f.breit += (ein.breit - f.breit) * dt * 8;
    this.P += ((ein.atem || 0) - this.P) * Math.min(1, dt * 11); this.Z += ((ein.zug || 0) - this.Z) * Math.min(1, dt * 11);
    const br = K.breite * f.breit, kraft = K.heiz * f.an * (f.breit < 1 ? 1 + (1 - f.breit) * .35 : 1 / Math.sqrt(f.breit)) * (o.hitze || 1), kuehl = o.kaelte || 1;
    // Wärme
    for (let i = 0; i < N; i++) {
      const d = (x[i] - f.x) / br, traeg = .45 + .55 * Math.min(2.2, w[i]);
      const nb = (i ? T[i - 1] : 0) + (i < N - 1 ? T[i + 1] : T[i]) - 2 * T[i];
      T[i] += dt * ((kraft * Math.exp(-d * d) - kuehl * (K.kuehl * T[i] + K.strahl * T[i] ** 4)) / traeg) + K.leit * nb * dt * 1600;
      if (i < 3) T[i] *= .97;
      if (T[i] < 0) T[i] = 0;
    }
    // Zug und Stauchung entlang der Achse
    if (Math.abs(this.Z) > .02) {
      let summe = 0; const e = this.e ||= new Float64Array(N);
      for (let i = 1; i < N; i++) { const p = weich(T[i]); e[i] = p / (Math.max(.02, r[i]) * Math.max(.25, w[i])) * Math.max(0, x[i] - x[i - 1]); if (this.Z > 0 && r[i] < .016) e[i] = 0; summe += e[i]; }
      const v = this.Z * K.zug * (o.zug || 1) * Math.min(1, summe / .06) * dt; let schub = 0;
      if (summe > 1e-6) for (let i = 1; i < N; i++) {
        const dx = Math.max(1e-6, x[i] - x[i - 1] - 0), de = v * e[i] / summe, dehn = klemm(de / Math.max(dx, .002), -.05, .05);
        schub += dehn * Math.max(dx, .002); e[i] = schub; r[i] *= 1 - dehn * .5;
      }
      for (let i = 1; i < N; i++) x[i] += e[i];
    }
    // Atem gegen Oberflächenspannung: Bewegung entlang der Normalen
    const nx = this.nx ||= new Float64Array(N), nr = this.nr ||= new Float64Array(N), v = this.v ||= new Float64Array(N); let gefahr = 0;
    for (let i = 1; i < N; i++) {
      const a = i - 1, b = i < N - 1 ? i + 1 : i, bx = i < N - 1 ? x[b] : x[a], br2 = i < N - 1 ? r[b] : -r[a];
      let tx = bx - x[a], tr = br2 - r[a]; const l = Math.hypot(tx, tr) || 1; tx /= l; tr /= l;
      let ux = -tr, ur = tx; if (i === N - 1) { ux = 1; ur = 0; }
      const p = weich(T[i]); if (p <= 0) { nx[i] = nr[i] = v[i] = 0; continue; }
      const kr = Math.min(16, ur / Math.max(r[i], .02));
      const P = this.P > 0 ? this.P * K.druck * (o.atem || 1) : this.P * K.druck * .55;
      v[i] = p * (P / (.65 + .35 * Math.max(1, w[i])) * Math.min(1, w[i] * 1.15) ** .75 - K.spannung * Math.max(0, kr) / (.3 + .7 * Math.max(.6, w[i])));
      if (v[i] < 0 && i < N - 6) v[i] *= klemm((r[i] - .016) / .06);      // enge Stellen stützen sich selbst
      nx[i] = ux; nr[i] = ur;
      if (w[i] < K.riss * 1.6 && this.P > .15 && p > .05) gefahr = Math.max(gefahr, (K.riss * 1.6 - w[i]) / (K.riss * .6));
    }
    v[0] = 0; v[N - 1] = v[N - 2] = v[N - 3];
    for (let d = 0; d < 2; d++) { let vor = v[0]; for (let i = 1; i < N - 1; i++) { const alt = v[i]; v[i] = (vor + 2 * alt + v[i + 1]) / 4; vor = alt; } v[N - 1] = v[N - 2]; }
    for (let i = 1; i < N; i++) { x[i] += nx[i] * v[i] * dt; r[i] += nr[i] * v[i] * dt; }
    // Biegesteife Haut: heiße Knicke glätten sich
    for (let i = 1; i < N - 1; i++) { const p = Math.min(1.6, weich(T[i])) * K.glatt * dt * 3600; if (p > 0) { const q = p * (((x[i - 1] + x[i + 1]) / 2 - x[i]) * nx[i] + ((r[i - 1] + r[i + 1]) / 2 - r[i]) * nr[i]); x[i] += q * nx[i]; r[i] += q * nr[i]; } }
    for (let i = 1; i < N - 1; i++) { const u = x[i] < .05 ? .042 : Math.min(.014, .0012 * (N - 1 - i)); if (r[i] < u) r[i] = u; if (x[i] < x[i - 1] + 2e-4) x[i] = x[i - 1] + 2e-4; }   // kein Überhang
    for (let i = 3; i < N - 9; i++) {                                  // keine Klippen: steile Stufen ziehen sich glatt
      const g = 2.6 * (x[i] - x[i - 1]) + .0012, d = r[i] - r[i - 1]; if (Math.abs(d) > g) { const q = (Math.abs(d) - g) * .25 * Math.sign(d); r[i] -= q; r[i - 1] += q; }
    }
    r[N - 1] = 0; if (x[N - 1] < x[N - 2]) x[N - 1] = x[N - 2] + 1e-4;
    // Heißes Glas fließt von dicken zu dünnen Stellen
    const Fl = this.flaechen();
    for (let i = 2; i < N - 1; i++) { const p = Math.min(1.5, weich(T[i])); if (!p) continue; const a = m[i] / Math.max(1e-7, Fl[i]), b = m[i + 1] / Math.max(1e-7, Fl[i + 1]), q = klemm((a - b) * p * K.fluss * dt * 9, -m[i + 1] * .1, m[i] * .1); m[i] -= q; m[i + 1] += q; }
    this.wand();
    this.riss = klemm(this.riss + (gefahr > 0 ? gefahr * 2.2 * (o.zaeh || 1) : -1.2) * dt);
    if (this.riss >= 1) { this.kaputt = true; return; }
    if (++this.wellen % 6 === 0) this.neuteilen();
  }
  neuteilen() {
    const { x, r, T, m } = this; const s = new Float64Array(N); let mi = 9, ma = 0;
    for (let i = 1; i < N; i++) { const l = Math.hypot(x[i] - x[i - 1], r[i] - r[i - 1]); s[i] = s[i - 1] + l; mi = Math.min(mi, l); ma = Math.max(ma, l); }
    if (ma < mi * 2.4) return;
    const cm = new Float64Array(N); for (let i = 1; i < N; i++) cm[i] = cm[i - 1] + m[i];
    const X = new Float64Array(N), R = new Float64Array(N), TT = new Float64Array(N), C = new Float64Array(N); let j = 1;
    for (let i = 0; i < N; i++) {
      const z = s[N - 1] * i / (N - 1); while (j < N - 1 && s[j] < z) j++;
      const u = klemm((z - s[j - 1]) / Math.max(1e-9, s[j] - s[j - 1]));
      X[i] = x[j - 1] + (x[j] - x[j - 1]) * u; R[i] = r[j - 1] + (r[j] - r[j - 1]) * u; TT[i] = T[j - 1] + (T[j] - T[j - 1]) * u; C[i] = cm[j - 1] + (cm[j] - cm[j - 1]) * u;
    }
    for (let i = N - 1; i > 0; i--) m[i] = Math.max(1e-8, C[i] - C[i - 1]);
    x.set(X); r.set(R); T.set(TT); r[N - 1] = 0; this.wand();
  }
  spitze() { let m = 0; for (let i = 0; i < N; i++) if (this.x[i] > m) m = this.x[i]; return m; }
  /** Hüllprofil an n Stellen bis zur Länge L: Radius, Temperatur, Wandstärke */
  huelle(n, L, out = {}) {
    const R = out.r ||= new Float32Array(n), TT = out.T ||= new Float32Array(n), W = out.w ||= new Float32Array(n); R.fill(0);
    const { x, r, T, w } = this, h = L / (n - 1);
    for (let i = 1; i < N; i++) {
      const a = x[i - 1], b = x[i], lo = Math.min(a, b), hi = Math.max(a, b);
      for (let k = Math.max(0, Math.ceil(lo / h - 1e-6)); k <= Math.min(n - 1, Math.floor(hi / h + 1e-6)); k++) {
        const u = hi - lo < 1e-9 ? 1 : (k * h - a) / (b - a), v = r[i - 1] + (r[i] - r[i - 1]) * u;
        if (v > R[k]) { R[k] = v; TT[k] = T[i - 1] + (T[i] - T[i - 1]) * u; W[k] = w[i - 1] + (w[i] - w[i - 1]) * u; }
      }
    }
    return out;
  }
  /** Bewertung: Deckung mit dem Muster (0..1), Gleichmaß der Wand (0..1), Güte 0..100 und ein Hinweis, woran es lag. */
  bewerte() {
    const L = Math.max(this.ziel.laenge, this.spitze()) * 1.001, n = 140, h = this.huelle(n, L); let mi = 0, ma = 0; const ab = [0, 0, 0], betr = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const x = L * i / (n - 1), z = radius(this.ziel, x), g = h.r[i]; mi += Math.min(z, g); ma += Math.max(z, g);
      const k = Math.min(2, Math.floor(3 * x / this.ziel.laenge)); ab[k] += g - z; betr[k] += Math.abs(g - z);
    }
    const deckung = ma ? mi / ma : 0; let A = 0, S = 0, Q = 0; const F = this.flaechen();
    for (let i = 4; i < N; i++) { A += F[i]; S += F[i] * this.w[i]; Q += F[i] * this.w[i] ** 2; }
    const mw = S / A, cv = Math.sqrt(Math.max(0, Q / A - mw * mw)) / mw, wand = klemm(1.15 - cv * .75);
    const form = klemm((deckung - .5) / .46), guete = Math.round(100 * klemm(form ** 1.25 * .88 + wand * .12 * klemm(form * 2)));
    return { deckung, wand, guete, hinweis: hinweis(ab, betr, this.spitze() / this.ziel.laenge, wand, mi, guete) };
  }
}
export const weich = T => T <= K.weichAb ? 0 : Math.min(2.4, ((T - K.weichAb) / (1 - K.weichAb)) ** 2);
export const STUFEN = [[92, 'meisterlich'], [80, 'fein'], [62, 'ordentlich'], [38, 'schlicht'], [0, 'krumm']];
export const stufe = g => STUFEN.find(s => g >= s[0])[1];
function hinweis(ab, betr, laenge, wand, flaeche, guete) {
  if (guete >= 95) return 'Besser geht es kaum.';
  if (laenge > 1.07) return 'Zu lang geworden: Spitze heiß machen und stauchen.';
  if (laenge < .93) return 'Zu kurz: heiß machen und länger ziehen.';
  const k = betr.indexOf(Math.max(...betr)), wo = ['Oben am Hals', 'In der Mitte', 'Unten an der Spitze'][k];
  if (Math.abs(ab[k]) < betr[k] * .45) return wo + ' wellig: die Flamme ruhiger und breiter führen.';
  if (ab[k] > 0) return wo + ' zu dick: dort kürzer blasen oder heiß einfallen lassen.';
  if (wand < .5) return wo + ' zu dünn. Das Glas war dort nicht heiß genug, bevor du geblasen hast.';
  return wo + ' zu dünn: dort länger heizen, dann blasen.';
}
