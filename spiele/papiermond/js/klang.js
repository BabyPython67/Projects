// Klang: echte Papiergeräusche (Kenney, CC0) plus eine Spieluhr, die der Mond selbst spielt.
let ac = null, aus, hall, trocken, pad = null, laut = 1, puffer = {}, laden = null;
const NAMEN = ['falz1', 'falz2', 'falz3', 'schieb1', 'schieb2', 'auf1', 'auf2', 'schnitt1', 'schnitt2', 'leg1', 'leg2', 'bogen', 'rauschen', 'klick'];
// Grundton und Tonvorrat je Land
export const TONARTEN = [
  { g: 45, t: [0, 3, 5, 7, 10] }, { g: 43, t: [0, 2, 4, 7, 9] }, { g: 47, t: [0, 2, 3, 7, 8] }, { g: 41, t: [0, 2, 4, 6, 7, 11] },
  { g: 44, t: [0, 1, 5, 7, 8] }, { g: 46, t: [0, 2, 5, 7, 10] }, { g: 42, t: [0, 2, 3, 5, 7, 9] }];
let art = TONARTEN[0];
const hz = m => 440 * 2 ** ((m - 69) / 12);

export function wecken() {
  if (!ac) {
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
    ac = new K({ latencyHint: 'interactive' });
    const dyn = ac.createDynamicsCompressor(); dyn.threshold.value = -16; dyn.ratio.value = 3; dyn.connect(ac.destination);
    aus = ac.createGain(); aus.gain.value = laut; aus.connect(dyn);
    trocken = ac.createGain(); trocken.connect(aus);
    const k = ac.createConvolver(), n = Math.floor(ac.sampleRate * 3.2), b = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let v = 0; for (let i = 0; i < n; i++) { const t = i / n, s = Math.random() * 2 - 1; v += (s - v) * (.75 - .6 * t); d[i] = v * (1 - t) ** 3.2 * Math.min(1, i / 400); } }
    k.buffer = b; hall = ac.createGain(); hall.gain.value = .9; const r = ac.createGain(); r.gain.value = .55; hall.connect(k); k.connect(r); r.connect(aus);
    laden = Promise.all(NAMEN.map(async n => { try { const a = await (await fetch(`klang/${n}.mp3`)).arrayBuffer(); puffer[n] = await new Promise((j, f) => ac.decodeAudioData(a, j, f)); } catch { /* ohne diese Datei geht es weiter */ } }));
    flaeche();
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export const schlafen = () => ac && ac.state === 'running' && ac.suspend().catch(() => {});
export function lautstaerke(v) { laut = v; if (ac) aus.gain.setTargetAtTime(v, ac.currentTime, .05); }
export function stimmung(nr) { art = TONARTEN[(nr - 1) % TONARTEN.length]; if (ac) flaeche(); }

export function geraeusch(name, { v = 1, r = 1, x = 0, h = .15, in: t = 0 } = {}) {
  if (!ac || !puffer[name] || ac.state !== 'running') return;
  const q = ac.createBufferSource(), g = ac.createGain(); q.buffer = puffer[name]; q.playbackRate.value = r * (.95 + Math.random() * .1);
  g.gain.value = v; q.connect(g); const p = ort(g, x); p.connect(trocken); const s = ac.createGain(); s.gain.value = h; p.connect(s); s.connect(hall); q.start(ac.currentTime + t);
}
function ort(q, x) { if (!ac.createStereoPanner) return q; const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x * .8)); q.connect(p); return p; }
export const eins = l => l[Math.floor(Math.random() * l.length)];

// Zunge einer Spieluhr: Grundton, leicht verstimmte Obertöne, kurzer metallischer Anriss
export function zunge(m, { v = .5, x = 0, in: t = 0, lang = 2.2, weich = 0 } = {}) {
  if (!ac || ac.state !== 'running') return;
  const a = ac.currentTime + Math.max(0, t), f = hz(m), g = ac.createGain(), p = ort(g, x);
  g.gain.value = 1; p.connect(trocken); const s = ac.createGain(); s.gain.value = .5 + weich * .4; p.connect(s); s.connect(hall);
  for (const [k, l, d] of [[1, 1, 1], [2.005, .32, .6], [3.01, .16, .4], [5.42, .12 * (1 - weich), .12], [8.9, .05 * (1 - weich), .05]]) {
    if (f * k > 15000) continue;
    const o = ac.createOscillator(), e = ac.createGain(); o.type = 'sine'; o.frequency.value = f * k;
    e.gain.setValueAtTime(0, a); e.gain.linearRampToValueAtTime(v * l * .24, a + .003 + weich * .02); e.gain.exponentialRampToValueAtTime(.0001, a + lang * d);
    o.connect(e); e.connect(g); o.start(a); o.stop(a + lang * d + .05);
  }
}
// Abstand von der Mitte -> Ton: innen hoch, außen tief, wie auf einer Blechplatte
export function tonFuer(abstand) { const n = Math.round((1 - Math.min(1, abstand)) * 14), t = art.t; return art.g + 12 + t[n % t.length] + 12 * Math.floor(n / t.length); }
export const stufe = n => art.g + 24 + art.t[n % art.t.length] + 12 * Math.floor(n / art.t.length);

function flaeche() {
  const jetzt = ac.currentTime;
  if (pad) { const alt = pad; alt.g.gain.setTargetAtTime(0, jetzt, 1.2); setTimeout(() => alt.o.forEach(o => { try { o.stop(); } catch { /* schon aus */ } }), 7000); }
  const g = ac.createGain(), f = ac.createBiquadFilter(), o = []; f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = .6; g.gain.value = 0; g.gain.setTargetAtTime(.05, jetzt, 3);
  const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .05; lg.gain.value = 170; l.connect(lg); lg.connect(f.frequency); l.start(); o.push(l);
  const t = art.t, stimmen = [art.g - 12, art.g, art.g + t[t.length > 5 ? 4 : 3], art.g + 12 + t[1]];
  for (const m of stimmen) for (const d of [-6, 5]) { const q = ac.createOscillator(), e = ac.createGain(); q.type = m < art.g ? 'triangle' : 'sawtooth'; q.frequency.value = hz(m); q.detune.value = d; e.gain.value = m < art.g ? 1.2 : .34; q.connect(e); e.connect(f); q.start(); o.push(q); }
  f.connect(g); g.connect(trocken); g.connect(hall);
  // Nachtwind: gefiltertes Rauschen, das langsam an- und abschwillt
  const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v += (Math.random() * 2 - 1 - v) * .08; d[i] = v; }
  const w = ac.createBufferSource(), wg = ac.createGain(), wf = ac.createBiquadFilter(); w.buffer = b; w.loop = true; wf.type = 'bandpass'; wf.frequency.value = 380; wf.Q.value = .7; wg.gain.value = .5;
  const l2 = ac.createOscillator(), lg2 = ac.createGain(); l2.frequency.value = .083; lg2.gain.value = .35; l2.connect(lg2); lg2.connect(wg.gain); l2.start(); w.connect(wf); wf.connect(wg); wg.connect(g); w.start(); o.push(w, l2);
  pad = { g, o };
}
export function padLaut(v) { if (pad) pad.g.gain.setTargetAtTime(.05 * v, ac.currentTime, .8); }

// ---- Der Mond von gestern spielt leise weiter, während du schneidest ----
let platte = null;
export function plattenspieler(loecher, dauer = 22, v = .13) {
  if (platte) clearInterval(platte.i); platte = null;
  if (!loecher || !loecher.length) return;
  const noten = notenAus(loecher); let runde = 0, pos = 0, beginn = null;
  platte = { i: setInterval(() => {
    if (!ac || ac.state !== 'running' || !laut) { beginn = null; return; }
    if (beginn === null) { beginn = ac.currentTime + .3; runde = pos = 0; }
    for (;;) { const n = noten[pos], t = beginn + (runde + n.w) * dauer - ac.currentTime; if (t > .5) break; if (t > -.1) zunge(n.m, { v: v * n.v, x: n.x, in: t, weich: .7, lang: 3 }); if (++pos >= noten.length) { pos = 0; runde++; } }
  }, 180) };
}
export function notenAus(loecher) {
  const l = loecher.slice().sort((a, b) => b.a - a.a).slice(0, 48).map(o => ({ w: winkel(o.x, o.y), m: tonFuer(Math.hypot(o.x, o.y)), x: o.x, v: Math.min(1, .5 + o.a * 12) }));
  return l.sort((a, b) => a.w - b.w);
}
export const winkel = (x, y) => ((Math.atan2(y, x) / (Math.PI * 2) + 1.25) % 1);

export function schere(tempo) { // Scherenbiss beim Ziehen
  if (!ac || ac.state !== 'running') return;
  geraeusch(eins(['schnitt1', 'schnitt2']), { v: .1 + Math.min(.22, tempo), r: 1.7 + Math.random() * .5, h: .05 });
}
export function wehe() { zunge(art.g + 1, { v: .5, lang: 1.4, weich: 1 }); zunge(art.g + 6, { v: .35, lang: 1.2, weich: 1, in: .05 }); }
export function grosserFalz(n) { geraeusch('falz1', { v: 1, r: .6, h: .6 }); [0, 2, 4, 7].forEach((k, i) => zunge(stufe(k + n % 5), { v: .5, in: .25 + i * .13, lang: 4, weich: .3, x: (i - 1.5) * .3 })); zunge(art.g - 12, { v: 1, in: .2, lang: 5, weich: 1 }); }
export const zeit = () => ac ? ac.currentTime : 0;
