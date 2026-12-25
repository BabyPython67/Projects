// Eine Hand für die Browser-Tests: spielt über echte Touch-Ereignisse (Chrome DevTools), nicht über Spielfunktionen.
import { bot } from '../js/bot.js';
export class Hand {
  constructor(seite, cdp) { this.p = seite; this.c = cdp; this.akt = new Map(); }
  static async neu(seite) { return new Hand(seite, await seite.context().newCDPSession(seite)); }
  /** Finger id auf einen Punkt setzen oder (ohne Punkt) heben. Beim Heben nennt Chrome den gehobenen Finger. */
  async setz(id, pt) {
    const alt = this.akt.get(id); if (!pt && !alt) return; const form = (q, i) => ({ x: Math.round(q.x), y: Math.round(q.y), id: i, radiusX: 8, radiusY: 8 });
    if (!pt) { this.akt.delete(id); return this.c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [form(alt, id)] }); }
    this.akt.set(id, pt); await this.c.send('Input.dispatchTouchEvent', { type: alt ? 'touchMove' : 'touchStart', touchPoints: [...this.akt].map(([i, q]) => form(q, i)) });
  }
  /** Bläst das offene Stück. Liest nur den Zustand des Glases (wie ein Auge) und bewegt zwei Finger. */
  async blase({ bis = 80, max = 240, foto, koennen = 1 } = {}) {
    let i = 0, still = 0, best = 0;
    while (i++ < max) {
      const z = await this.p.evaluate(() => { const h = window.hauch, v = h.v; if (h.sicht !== 'flamme' || v.ende) return null; const g = v.glas, b = h.buehne(), k = h.stickLage(), q = {}; for (const n of Object.keys(g)) { const w = g[n]; if (typeof w === 'number' || typeof w === 'boolean') q[n] = w; else if (w && w.length) q[n] = Array.from(w); } return { q, ziel: { laenge: v.p.laenge, r: Array.from(v.p.r) }, b, k, ay: b.ay, H: innerHeight, W: innerWidth, wert: g.bewerte(), kaputt: g.kaputt || v.platz > 0, flamme: { ...g.flamme }, voll: v.voll }; });
      if (!z) return best; best = z.wert.guete; if (foto) await foto(i, z); if (z.kaputt) { await this.setz(1); await this.setz(2); await this.p.waitForTimeout(300); continue; }
      if (z.wert.guete >= bis && ++still > 1) break;
      const e = await this.denk(z, koennen); const quer = z.W > z.H * 1.05, nah = z.b.ay + z.b.S * .17, weit = nah + (quer ? z.H * .28 : z.H * .20);
      await this.setz(1, e.an ? { x: Math.max(4, z.b.x0 + e.x * z.b.S), y: 34 + nah + (e.breit - .62) / 1.15 * (weit - nah) } : null);
      const aus = q => Math.abs(q) < .05 ? 0 : Math.sign(q) * (.14 + .8 * Math.min(1, Math.abs(q))); const ax = aus(e.zug || 0), ay = aus(e.atem || 0);
      if (ax || ay) { if (!this.akt.has(2)) await this.setz(2, { x: z.k.x, y: z.k.y }); await this.setz(2, { x: z.k.x + ax * z.k.q, y: z.k.y - ay * z.k.q }); } else await this.setz(2);
      await this.p.waitForTimeout(25);
    }
    await this.setz(1); await this.setz(2); return best;
  }
  async denk(z, koennen) { // der Bot aus der Messung, auf dem gelesenen Glas
    const { Glas } = await import('../js/glas.js'); const { zufall } = await import('../js/zufall.js'); if (!this.g || this.zl !== z.ziel.laenge || this.zr !== z.ziel.r[40]) { this.zl = z.ziel.laenge; this.zr = z.ziel.r[40]; this.g = new Glas({ laenge: z.ziel.laenge, r: Float32Array.from(z.ziel.r) }); this.b = bot(this.g, zufall(3), koennen, z.voll); }
    for (const n in z.q) { const w = z.q[n]; if (Array.isArray(w)) { if (this.g[n]?.set && this.g[n].length === w.length) this.g[n].set(w); } else this.g[n] = w; } Object.assign(this.g.flamme, z.flamme); let e; for (let i = 0; i < 6; i++) e = this.b.schritt(); return e;
  }
}
