// Kleine Porträts der Dinge fürs Kellerbuch, fertig aufgenommen auf einem Bogen (werkzeug/portraets.mjs). Live aufgenommen stand das Bild beim Öffnen des Buchs über eine Sekunde still.
import { KANTE, SPALTEN, REIHE } from './portraets.js';
const NR = new Map(REIHE.map((id, i) => [id, i]));
export class Foto {
  constructor() { this.warten = []; this.da = false; const b = this.bogen = new Image(); b.decoding = 'async'; b.onload = async () => { await b.decode?.().catch(() => 0); this.da = true; for (const [c, id] of this.warten) this.male(c, id); this.warten = []; }; b.src = 'bilder/dinge.webp'; }
  bild(id) { const c = document.createElement('canvas'); c.width = c.height = KANTE; if (this.da) this.male(c, id); else this.warten.push([c, id]); return c; }
  male(c, id) { const n = NR.get(id); if (n != null) c.getContext('2d').drawImage(this.bogen, n % SPALTEN * KANTE, Math.floor(n / SPALTEN) * KANTE, KANTE, KANTE, 0, 0, KANTE, KANTE); }
}
