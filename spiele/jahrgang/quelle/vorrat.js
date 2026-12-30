// Baut Dinge im Voraus und lässt die Grafikkarte sie kennenlernen, bevor man sie sieht. Sonst steht das Bild genau im Moment der Verwandlung still.
import { baueDing, raeumeWeg, imLager } from './tablett.js';
import { STUFEN } from './daten.js';
export const nachfolger = id => { const s = STUFEN[id]; return s ? [...new Set([...Object.values(s.w || {}), ...Object.values(s.neben || {})])] : []; };
export class Vorrat {
  // orte: { tab: [Szene, Kamera], welt: [Szene, Kamera] }
  constructor(bild, orte) { this.bild = bild; this.orte = orte; this.reihe = []; this.da = new Set(); this.laeuft = []; this.gebaut = 0; }
  // eilig: kommt als Nächstes dran, weil es auf dem Tablett bald so weit ist
  bitte(id, ort = 'tab') { const k = id + '@' + ort; if (!STUFEN[id] || this.da.has(k)) return; this.da.add(k); this.reihe.push({ id, ort }); }
  // Was auf dem Tablett als Nächstes entsteht, muss fertig daliegen, bei zwei gleichen Dingen zweimal
  bald(tablett) { const z = {}; for (const d of tablett) if (d) for (const n of nachfolger(d.s)) z[n] = (z[n] || 0) + 1; for (const n in z) { const da = imLager(n) + this.laeuft.filter(x => x.id === n).length + this.reihe.filter(x => x.eilig && x.id === n).length; for (let i = da; i < z[n]; i++) this.reihe.unshift({ id: n, ort: 'tab', eilig: true, paar: i > 0 }); } }
  get offen() { return this.reihe.length + this.laeuft.length; }
  // Kleine Schritte: bauen, übersetzen lassen (läuft nebenher), ein Bild lang winzig mitzeichnen, weglegen. Im Spiel eins nach dem anderen, hinter Titel und offenen Seiten mehrere zugleich.
  tick(ruhig = true, zugleich = 1, ms = 0) {
    const t0 = performance.now(); for (const j of [...this.laeuft]) this.weiter(j);
    while (this.laeuft.length < zugleich && this.reihe.length && (ruhig || this.reihe[0].eilig)) { const n = this.reihe.shift(), h = n.paar ? baueDing(n.id) : null; n.g = baueDing(n.id); if (h) raeumeWeg(h); n.st = 0; this.gebaut++; this.laeuft.push(n); if (performance.now() - t0 >= ms) break; if (ms) this.weiter(n); }
  }
  weiter(j) {
    const [sz, k] = this.orte[j.ort], r = this.bild.r;
    if (j.st === 0) { j.st = 1; const alt = r.getRenderTarget(); r.setRenderTarget(this.bild.rt); const fertig = () => { j.st = 2; }; try { r.compileAsync(j.g, k, sz).then(fertig, fertig); } catch { fertig(); } r.setRenderTarget(alt); }
    else if (j.st === 2) { j.st = 3; j.fc = []; j.g.traverse(o => { j.fc.push([o, o.frustumCulled]); o.frustumCulled = false; }); j.g.scale.setScalar(1e-5); j.g.position.copy(k.position); j.g.position.y -= .3; sz.add(j.g); }
    else if (j.st === 3) { for (const [o, f] of j.fc) o.frustumCulled = f; raeumeWeg(j.g); this.laeuft.splice(this.laeuft.indexOf(j), 1); }
  }
}
