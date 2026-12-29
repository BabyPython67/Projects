// Klang: echte Aufnahmen über Web Audio. Ohne AudioContext oder ohne Datei bleibt es still, nie ein Fehler.
const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
export class Ton {
  constructor(pfad = 'klang/') { this.pfad = pfad; this.an = false; this.puffer = {}; this.info = null; this.schleifen = {}; this.protokoll = []; this.warte = {}; }
  async schalte(an) {
    this.an = an && !!AC; if (this.an && !this.ac) { try { this.ac = new AC(); const k = this.ac.createDynamicsCompressor(); k.threshold.value = -10; k.ratio.value = 6; k.connect(this.ac.destination); this.haupt = this.ac.createGain(); this.haupt.gain.value = 0; this.haupt.connect(k);
      this.hall = this.ac.createGain(); this.hall.gain.value = .35; const d1 = this.ac.createDelay(1), d2 = this.ac.createDelay(1), g = this.ac.createGain(), f = this.ac.createBiquadFilter(); d1.delayTime.value = .11; d2.delayTime.value = .19; g.gain.value = .42; f.type = 'lowpass'; f.frequency.value = 1900; this.hall.connect(d1); d1.connect(f); f.connect(d2); d2.connect(g); g.connect(d1); f.connect(this.haupt); this.rueck = g; } catch { this.an = false; } }
    if (!this.ac) return false; if (this.an) this.ac.resume?.().catch(() => {}); this.haupt.gain.setTargetAtTime(this.an ? .9 : 0, this.ac.currentTime, .12); if (this.an) this.ladeAlles(); return this.an;
  }
  async ladeAlles() { if (this.info) return; try { this.info = await (await fetch(this.pfad + 'klaenge.json')).json(); } catch { this.info = null; return; }
    const reihe = Object.keys(this.info).sort((a, b) => (a === 'schacht' ? -1 : 0) - (b === 'schacht' ? -1 : 0)); let i = 0; const lauf = async () => { while (i < reihe.length) { const n = reihe[i++]; try { const b = await (await fetch(this.pfad + this.info[n].datei)).arrayBuffer(); this.puffer[n] = await new Promise((j, k) => this.ac.decodeAudioData(b, j, k)); if (this.warte[n]) this.schleife(n, this.warte[n]); } catch { /* bleibt still */ } } }; await Promise.all([lauf(), lauf(), lauf()]); }
  hat(n) { return !!this.puffer[n]; }
  spiele(n, { pegel = 1, tempo = 1, streu = .04, hall = 0, spaeter = 0, seite = 0 } = {}) {
    this.protokoll.push(n); if (this.protokoll.length > 200) this.protokoll.shift(); const p = this.puffer[n]; if (!this.an || !p || this.ac.state !== 'running') return; const a = this.ac, q = a.createBufferSource(), g = a.createGain(); q.buffer = p; q.playbackRate.value = tempo * (1 + (Math.random() * 2 - 1) * streu); g.gain.value = (this.info[n].pegel ?? .5) * pegel; q.connect(g); let ziel = g; if (seite && a.createStereoPanner) { const s = a.createStereoPanner(); s.pan.value = seite; g.connect(s); ziel = s; } ziel.connect(this.haupt); if (hall) { const h = a.createGain(); h.gain.value = hall; ziel.connect(h); h.connect(this.hall); } q.start(a.currentTime + spaeter); }
  schleife(n, pegel, tempo = 1, filter = 20000) { this.warte[n] = pegel; const p = this.puffer[n]; if (!this.an || !p) return; let s = this.schleifen[n]; const a = this.ac;
    if (!s) { const q = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter(); f.type = 'lowpass'; q.buffer = p; q.loop = true; const l = this.info[n].schleife; if (l) { q.loopStart = l[0]; q.loopEnd = l[1]; } g.gain.value = 0; q.connect(f); f.connect(g); g.connect(this.haupt); q.start(0, l ? l[0] : 0); s = this.schleifen[n] = { q, g, f }; this.protokoll.push(n + '~'); }
    const t = a.currentTime; s.g.gain.setTargetAtTime(pegel * (this.info[n].pegel ?? .5), t, .5); s.q.playbackRate.setTargetAtTime(tempo, t, .6); s.f.frequency.setTargetAtTime(filter, t, .5); }
  ruhe(ja) { if (!this.ac) return; if (ja) this.ac.suspend?.().catch(() => {}); else if (this.an) this.ac.resume?.().catch(() => {}); }
}
