// Klang: echte Aufnahmen, live gespielt. Vier Wege (Musik, Klang, Raum, Bedienung) in einen gemeinsamen Begrenzer.
import { klemm } from './zufall.js';
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const m = s => N[s[0]] + (s.includes('#') ? 1 : s.includes('b') ? -1 : 0) + 12 * (+s.at(-1) + 1);
const lied = t => t.trim().split(/\s+/).filter(k => k !== '|').map(k => { const [n, d] = k.split(':'); return [n === '-' ? 0 : m(n), +d]; });
const AK = { C: [0, 4, 7], Dm: [2, 5, 9], Em: [4, 7, 11], F: [5, 9, 12], G: [7, 11, 14], G7: [7, 11, 17], Am: [9, 12, 16], E: [4, 8, 11], D: [2, 6, 9], D7: [2, 6, 12], Gm: [7, 10, 14], C7: [0, 4, 10], Bb: [10, 14, 17], B: [11, 15, 18], Bm: [11, 14, 18] };
// Gemeinfreie Weisen. takt = Einheiten je Takt, auf = Auftakt, tempo = Einheiten je Minute
export const LIEDER = {
  stille: { name: 'Stille Nacht', takt: 6, auf: 0, tempo: 132, dur: 0, t: lied('G4:3 A4:1 G4:2 | E4:6 | G4:3 A4:1 G4:2 | E4:6 | D5:4 D5:2 | B4:6 | C5:4 C5:2 | G4:6 | A4:4 A4:2 | C5:3 B4:1 A4:2 | G4:3 A4:1 G4:2 | E4:6 | A4:4 A4:2 | C5:3 B4:1 A4:2 | G4:3 A4:1 G4:2 | E4:6 | D5:4 D5:2 | F5:3 D5:1 B4:2 | C5:6 | E5:6 | C5:3 G4:1 E4:2 | G4:3 F4:1 D4:2 | C4:12'), a: 'C C C C G7 G C C F F C C F F C C G7 G7 C C C G7 C C' },
  tanne: { name: 'O Tannenbaum', takt: 12, auf: 2, tempo: 300, dur: 5, t: lied('C4:2 | F4:3 F4:1 F4:6 G4:2 | A4:3 A4:1 A4:6 A4:2 | G4:2 A4:2 Bb4:4 E4:4 | G4:4 F4:4 -:2 C5:2 | C5:2 A4:2 D5:6 C5:2 | C5:2 Bb4:2 Bb4:6 Bb4:2 | Bb4:2 G4:2 C5:6 Bb4:2 | Bb4:2 A4:2 A4:4 -:2 C4:2 | F4:3 F4:1 F4:6 G4:2 | A4:3 A4:1 A4:6 A4:2 | G4:2 A4:2 Bb4:4 E4:4 | G4:4 F4:6'), a: 'F F C7 F F Gm C7 F F F C7 F' },
  kinder: { name: 'Ihr Kinderlein, kommet', takt: 4, auf: 1, tempo: 168, dur: 0, t: lied('G4:1 | G4:2 E4:1 G4:1 | G4:2 E4:1 G4:1 | F4:2 D4:1 F4:1 | E4:3 G4:1 | G4:2 E4:1 G4:1 | G4:2 E4:1 G4:1 | F4:2 D4:1 F4:1 | E4:3 E4:1 | D4:2 D4:1 D4:1 | F4:2 F4:1 F4:1 | E4:2 E4:1 E4:1 | A4:3 A4:1 | G4:2 G4:1 G4:1 | C5:2 G4:1 E4:1 | G4:2 F4:1 D4:1 | C4:3'), a: 'C C G7 C C C G7 C G G7 C F C C G7 C' },
  morgen: { name: 'Morgen kommt der Weihnachtsmann', takt: 4, auf: 0, tempo: 138, dur: 0, t: lied('C4:1 C4:1 G4:1 G4:1 | A4:1 A4:1 G4:2 | F4:1 F4:1 E4:1 E4:1 | D4:1 D4:1 C4:2 | G4:1 G4:1 F4:1 F4:1 | E4:1 E4:1 D4:2 | G4:1 G4:1 F4:1 F4:1 | E4:1 E4:1 D4:2 | C4:1 C4:1 G4:1 G4:1 | A4:1 A4:1 G4:2 | F4:1 F4:1 E4:1 E4:1 | D4:1 D4:1 C4:2'), a: 'C F G7 C C G C G C F G7 C' },
  dulci: { name: 'In dulci jubilo', takt: 6, auf: 1, tempo: 210, dur: 5, t: lied('F4:1 | F4:2 F4:1 A4:2 Bb4:1 | C5:2 D5:1 C5:2 C5:1 | F4:2 F4:1 A4:2 Bb4:1 | C5:2 D5:1 C5:3 | C5:2 D5:1 C5:2 Bb4:1 | A4:3 F4:2 F4:1 | G4:2 G4:1 A4:2 G4:1 | F4:3 A4:2 A4:1 | D4:2 D4:1 E4:2 E4:1 | F4:3 C5:3 | A4:2 A4:1 G4:2 G4:1 | F4:5'), a: 'F F F F Bb F C7 F Dm F C7 F' },
  kind: { name: 'What Child Is This', takt: 6, auf: 1, tempo: 190, dur: 9, t: lied('A4:1 | C5:2 D5:1 E5:1.5 F5:.5 E5:1 | D5:2 B4:1 G4:1.5 A4:.5 B4:1 | C5:2 A4:1 A4:1.5 G#4:.5 A4:1 | B4:2 G#4:1 E4:2 A4:1 | C5:2 D5:1 E5:1.5 F5:.5 E5:1 | D5:2 B4:1 G4:1.5 A4:.5 B4:1 | C5:1.5 B4:.5 A4:1 G#4:1.5 F#4:.5 G#4:1 | A4:3 A4:3 | G5:3 G5:1.5 F#5:.5 E5:1 | D5:2 B4:1 G4:1.5 A4:.5 B4:1 | C5:2 A4:1 A4:1.5 G#4:.5 A4:1 | B4:2 G#4:1 E4:3 | G5:3 G5:1.5 F#5:.5 E5:1 | D5:2 B4:1 G4:1.5 A4:.5 B4:1 | C5:1.5 B4:.5 A4:1 G#4:1.5 F#4:.5 G#4:1 | A4:6'), a: 'Am G Am E Am G E Am C G Am E C G E Am' },
};
const BANK = { v: [50, 54, 58, 62, 66, 70, 74, 78, 82], g: [74, 79, 84, 89, 94, 99], p: [38, 41, 44, 47, 50, 53, 56, 59, 62, 65, 68, 71, 74, 77, 80, 83, 86], z: [45, 49, 53, 57, 61, 65, 69, 73, 77, 81], c: [38, 42, 46, 50, 54, 58, 62, 66] };
const EFFEKTE = ['flamme', 'atem', 'wind', 'kamin', 'schnurren', 'kirche', 'bruch0', 'bruch1', 'bruch2', 'glasglocke', 'zuend'];
export class Klang {
  constructor(einst) { this.e = einst; this.puffer = {}; this.schl = {}; this.lied = null; this.kraft = .2; this.an = false; this.dreh = 0; }
  async start() { // nach einem Tippen aufrufen
    if (!this.c) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = this.c = new AC(); this.haupt = c.createGain(); this.haupt.gain.value = 0;
      const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = .004; lim.release.value = .28; this.haupt.connect(lim).connect(c.destination);
      const weg = (v, ziel = this.haupt) => { const g = c.createGain(); g.gain.value = v; g.connect(ziel); return g; };
      this.musik = weg(0); this.duck = weg(1, this.musik); this.klang = weg(0); this.raum = weg(.5, this.klang);
      // Holzraum: kurze, warme Fahne
      const n = c.sampleRate * 1.9 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += ((Math.random() * 2 - 1) - y) * (.55 - t * .42); d[i] = y * (1 - t) ** 3.2; } }
      const hall = c.createConvolver(); hall.buffer = ir; this.hallM = weg(.30, hall); this.hallK = weg(.26, hall); hall.connect(this.haupt); this.duck.connect(this.hallM); this.klang.connect(this.hallK); this.hall = hall;
      this.lautstaerke(); this.lade();
    }
    if (this.c.state !== 'running') try { await this.c.resume(); } catch { /* kommt beim nächsten Tippen */ }
    this.an = true; this.lautstaerke();
  }
  lautstaerke() { if (!this.c) return; const t = this.c.currentTime, e = this.e; this.haupt.gain.setTargetAtTime(e.ton ? 2.5 : 0, t, .08); this.musik.gain.setTargetAtTime(e.musik ** 2 * 1.35, t, .1); this.klang.gain.setTargetAtTime(e.klang ** 2 * 1.2, t, .1); }
  async lade() { const l = [...EFFEKTE]; for (const k in BANK) for (const n of BANK[k]) l.push(k + n); let i = 0; const hol = async () => { while (i < l.length) { const n = l[i++]; try { const a = await (await fetch(`klang/${n}.mp3`)).arrayBuffer(); this.puffer[n] = await new Promise((ok, nein) => this.c.decodeAudioData(a, ok, nein)); } catch { /* dieser Klang fehlt, der Rest spielt */ } } }; await Promise.all([hol(), hol(), hol(), hol()]); this.bereit = true; }
  ruhe(an) { if (!this.c) return; if (an) this.c.suspend().catch(() => {}); else if (this.an && this.e.ton) this.c.resume().catch(() => {}); }
  spiel(n, { v = 1, r = 1, t = 0, pan = 0, ziel, dauer } = {}) { const b = this.puffer[n]; if (!b || !this.e.ton || !this.c) return null; const c = this.c, s = c.createBufferSource(), g = c.createGain(), T = Math.max(c.currentTime, t || 0); s.buffer = b; s.playbackRate.value = r; g.gain.value = v; if (dauer) { g.gain.setValueAtTime(v, T + dauer); g.gain.setTargetAtTime(0, T + dauer, .25); } let k = s.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; k = k.connect(p); } k.connect(ziel || this.klang); s.start(T); if (dauer) s.stop(T + dauer + 1.4); return s; }
  note(inst, midi, v, t, dauer, ziel) { let b = BANK[inst][0]; for (const n of BANK[inst]) if (Math.abs(n - midi) < Math.abs(b - midi)) b = n; return this.spiel(inst + b, { v, r: 2 ** ((midi - b) / 12), t, dauer, ziel: ziel || this.duck, pan: klemm((midi - 66) / 60, -.4, .4) }); }
  /** Dauerklang mit weicher Lautstärke; name → Pegel 0..1 */
  dauer(n, v, r = 1, ton = 9000) { if (!this.c || !this.puffer[n]) return; let q = this.schl[n]; if (!q) { if (v < .003 || !this.e.ton) return; const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.puffer[n]; s.loop = true; s.loopStart = .06; s.loopEnd = s.buffer.duration - .06; f.type = 'lowpass'; f.frequency.value = ton; g.gain.value = 0; s.connect(f).connect(g).connect(this.raum); s.start(0, Math.random() * s.buffer.duration); q = this.schl[n] = { s, f, g }; } const t = this.c.currentTime; q.g.gain.setTargetAtTime(v, t, .07); q.s.playbackRate.setTargetAtTime(r, t, .1); q.f.frequency.setTargetAtTime(ton, t, .08); }
  stille() { for (const n in this.schl) this.dauer(n, 0); }
  bruch() { const i = (this.letzt = ((this.letzt ?? 0) + 1 + Math.floor(Math.random() * 2)) % 3); this.spiel('bruch' + i, { v: .9, r: .95 + Math.random() * .25 }); this.ducke(.35, 1.2); }
  ducke(a, s) { if (!this.c) return; const t = this.c.currentTime, g = this.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(a, t, .04); g.setTargetAtTime(1, t + s, .4); }
  /** Jedes Stück hat einen eigenen Ton: Großes klingt tief, Kleines hell. */
  tonhoehe(o) { const st = [0, 2, 4, 7, 9], q = klemm((1.02 - o.l * .8 - rmittel(o) * 1.4) / .75), i = Math.round(q * 13); return 74 + st[i % 5] + 12 * Math.floor(i / 5); }
  stueck(o, v = .7, t = 0) { const h = this.tonhoehe(o); this.note('g', h, v, t, 0, this.klang); this.note('v', h - 12, v * .35, t, 0, this.klang); }
  musikAn(art, jahr = 1847) { // art: titel | werk | fest | null
    this.art = art; this.jahr = jahr; clearInterval(this.uhr); if (!art) return; this.naechst = 0; this.plan = null; this.uhr = setInterval(() => this.takt(), 120);
  }
  takt() {
    const c = this.c; if (!c || !this.e.ton || c.state !== 'running' || !this.bereit) return; const jetzt = c.currentTime;
    if (!this.plan) { if (jetzt < this.naechst) return; const k = Object.keys(LIEDER); this.dreh = this.art === 'fest' && this.festlied ? k.indexOf(this.festlied) : (this.dreh + 1 + Math.floor(Math.random() * (k.length - 1))) % k.length; const l = LIEDER[k[this.dreh]]; this.plan = { l, i: 0, z: -l.auf, t0: jetzt + .25, takt: 0, lauf: Math.random() < .5 }; this.liedname = l.name; }
    const p = this.plan, l = p.l, lang = 60 / l.tempo * (this.art === 'werk' ? 1.25 : this.art === 'titel' ? 1.12 : 1), zeit = u => p.t0 + (u + l.auf) * lang, akk = l.a.split(' '), inst = this.jahr < 1896 ? 'z' : this.jahr < 1946 ? 'v' : 'p', kr = this.kraft, werk = this.art === 'werk', fest = this.art === 'fest';
    while (p.i < l.t.length && zeit(p.z) < jetzt + .5) { const [n, d] = l.t[p.i++]; const T = zeit(p.z), hu = (Math.random() - .5) * .018; if (n && (!werk || kr > .25 || !p.lauf)) { const h = n + 2; this.note(inst, h, (werk ? .34 + kr * .16 : .55) * (.9 + Math.random() * .2), T + hu); if (fest) this.note('g', h + 12, .20, T + hu); if ((fest || kr > .72) && d * lang > .35) this.note('c', h - 12, .22, T, d * lang); } p.z += d; }
    while (p.takt < akk.length && zeit(p.takt * l.takt) < jetzt + .6) { const a = AK[akk[p.takt]], T = zeit(p.takt * l.takt), D = l.takt * lang, g = a[0] % 12 + 38; this.note('c', g, (werk ? .20 : .30) * (.6 + kr * .4), T, D * .92); if (kr > .4 || !werk) this.note('c', (a[2] % 12) + 50, .13, T, D * .92);
      const n = l.takt % 3 ? 4 : 6, w = werk ? .13 + kr * .1 : .20; for (let i = werk && kr < .3 ? 2 : 0; i < n; i += werk && kr < .55 ? 2 : 1) { const x = a[[0, 1, 2, 1, 2, 1][i]] + (i === 0 ? 48 : 60) + 2; this.note(inst === 'v' ? 'p' : inst, x, w * (.85 + Math.random() * .3), T + D * i / n + (Math.random() - .5) * .02); } p.takt++; }
    if (p.i >= l.t.length && zeit(p.z) < jetzt) { this.plan = null; this.naechst = jetzt + (werk ? 7 + Math.random() * 9 : fest ? 2.5 : 4); }
  }
}
function rmittel(o) { let s = 0; const Z = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; for (let i = 0; i < o.p.length; i += 2) s += Z.indexOf(o.p[i]); return s / (o.p.length / 2 || 1) / 63 * .42; }
