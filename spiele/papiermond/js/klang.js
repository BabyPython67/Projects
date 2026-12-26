// Klang: nur echte Aufnahmen. Einzeltöne eines Instruments für den Mond, Papier für die Hände, eine Nacht im Hintergrund.
// Quellen und Lizenzen: klang/QUELLEN.md. Geschnitten mit werkzeug/klang_schneiden.py.
let ac = null, aus, hall, trocken, laut = 1, art, ort = 0;
const puffer = {}, holt = {}, bytes = {};
export const wahl = { ton: 'vibra', falten: 'weich', schneiden: 'schnipp', kauf: 'akkord', nacht: ['wiese', 'wald', 'wind'], stufe: 'leise' };

// Grundton und Tonvorrat je Land
export const TONARTEN = [
  { g: 45, t: [0, 3, 5, 7, 10] }, { g: 43, t: [0, 2, 4, 7, 9] }, { g: 47, t: [0, 2, 3, 7, 8] }, { g: 41, t: [0, 2, 4, 6, 7, 11] },
  { g: 44, t: [0, 1, 5, 7, 8] }, { g: 46, t: [0, 2, 5, 7, 10] }, { g: 42, t: [0, 2, 3, 5, 7, 9] }];
art = TONARTEN[0];

// Je Satz eine Datei mit Fächern gleicher Länge (Sekunden). Instrumente: tiefster Ton, höchster, Abstand in Halbtönen, Ausgleich der Lautstärke
const INSTRUMENT = { vibra: [48, 87, 3, 1.15, 3.7], glocke: [72, 105, 3, 1.2, 3.3], marimba: [48, 93, 3, 1.5, 1.9], klavier: [48, 92, 4, 1.5, 3.3] };
const PAPIER = ['auf', 'auf', 'falz', 'falz', 'hoch', 'leg'], SCHERE = ['ab', 'biss', 'biss', 'biss', 'biss'];
const SAETZE = { weich: [1, PAPIER], karton: [1.1, PAPIER], spiel: [1.5, PAPIER], schnipp: [.8, SCHERE], riss: [1.4, SCHERE], messer: [.9, SCHERE.slice(0, 3)], kauz: [3.7, ['ruf', 'ruf']] };
const NACHTLAENGE = 26.5, STUFEN = { leise: .3, mittel: .55, deutlich: 1 };

const lade = async name => (await fetch(`klang/${name}.mp3`)).arrayBuffer();
// Schon auf dem Titelbild holen, damit der erste Griff nicht stumm ist. Entpackt wird erst nach dem ersten Tippen.
export const vorladen = () => [wahl.ton, wahl.falten, wahl.schneiden].forEach(n => { bytes[n] ||= lade(n); bytes[n].catch(() => delete bytes[n]); });
function hole(name) {
  return holt[name] ||= (async () => {
    try {
      const a = await (bytes[name] || lade(name)), b = await new Promise((j, f) => ac.decodeAudioData(a, j, f)), fach = INSTRUMENT[name]?.[4] || SAETZE[name]?.[0];
      // Manche Browser lassen die Stille stehen, die MP3 vorn anfügt. Darum sucht jedes Fach seinen Anfang selbst, sonst käme jeder Ton zu spät.
      b.ab = []; if (fach) { const d = b.getChannelData(0), r = b.sampleRate; for (let k = 0; (k + 1) * fach < b.duration + .01; k++) { let i = Math.floor((k * fach + .06) * r); const e = Math.min(d.length, i + r * .5); while (i < e && Math.abs(d[i]) < .008) i++; b.ab.push(Math.max(0, i / r - .004)); } }
      puffer[name] = b; delete bytes[name];
    } catch { delete holt[name]; delete bytes[name]; /* ohne diese Datei geht es weiter */ }
  })();
}
export const laden = () => ac ? Promise.all([wahl.ton, wahl.falten, wahl.schneiden].map(hole)) : Promise.resolve();

export function wecken() {
  if (!ac) {
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
    ac = new K({ latencyHint: 'interactive' });
    const dyn = ac.createDynamicsCompressor(); dyn.threshold.value = -14; dyn.ratio.value = 3; dyn.connect(ac.destination);
    aus = ac.createGain(); aus.gain.value = laut; aus.connect(dyn); trocken = ac.createGain(); trocken.connect(aus);
    // Raum: ein kurzer, dunkler Nachhall
    const k = ac.createConvolver(), n = Math.floor(ac.sampleRate * 2.4), b = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let v = 0; for (let i = 0; i < n; i++) { const t = i / n; v += (Math.random() * 2 - 1 - v) * (.55 - .45 * t); d[i] = v * (1 - t) ** 3.4 * Math.min(1, i / 400); } }
    k.buffer = b; hall = ac.createGain(); hall.gain.value = .5; hall.connect(k); k.connect(aus);
    laden(); nachtlicht();
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export const schlafen = () => ac && ac.state === 'running' && ac.suspend().catch(() => {});
export function lautstaerke(v) { laut = v; if (ac) aus.gain.setTargetAtTime(v, ac.currentTime, .05); }
export function stimmung(nr) { ort = nr - 1; art = TONARTEN[ort % TONARTEN.length]; if (ac) nachtlicht(); }
export const zeit = () => ac ? ac.currentTime : 0;
export const eins = l => l[Math.floor(Math.random() * l.length)];
const wach = () => ac && ac.state === 'running';
function richtung(q, x) { if (!ac.createStereoPanner) return q; const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x * .7)); q.connect(p); return p; }

// ---- Papier: hoch (greifen), leg (trifft), falz (streichen), auf (aufklappen), biss (Schere), ab (Stück löst sich) ----
export function geraeusch(rolle, { v = 1, r = 1, x = 0, h = .1, in: t = 0 } = {}) {
  if (!wach()) return; const satz = [wahl.falten, wahl.schneiden].find(k => SAETZE[k][1].includes(rolle)); if (satz) fach(satz, eins(SAETZE[satz][1].flatMap((k, i) => k === rolle ? i : [])), { v, r, x, h, t });
}
function fach(satz, nr, { v, r = 1, x = 0, h, t = 0 }) {
  const b = puffer[satz]; if (!b) return; const q = ac.createBufferSource(), g = ac.createGain(), s = ac.createGain(), l = SAETZE[satz][0]; q.buffer = b; q.playbackRate.value = r * (.94 + Math.random() * .12);
  g.gain.value = v; q.connect(g); const p = richtung(g, x); p.connect(trocken); s.gain.value = h; p.connect(s); s.connect(hall); q.start(ac.currentTime + t, b.ab[nr], l - .15);
}
export const schere = tempo => geraeusch('biss', { v: .35 + Math.min(.4, tempo), h: .04 });

// ---- Ein Ton des Mondes: die nächste Aufnahme, auf die genaue Höhe gestimmt ----
export function zunge(m, { v = .5, x = 0, in: t = 0, lang = 2.6, weich = 0 } = {}) {
  if (!wach()) return;
  const [a, b, s, l] = INSTRUMENT[wahl.ton]; while (m < a - s) m += 12; while (m > b + s) m -= 12;
  const n = Math.max(a, Math.min(b, a + Math.round((m - a) / s) * s)), p = puffer[wahl.ton]; if (!p) return;
  const q = ac.createBufferSource(), g = ac.createGain(), w = ac.currentTime + Math.max(0, t); q.buffer = p; q.playbackRate.value = 2 ** ((m - n) / 12);
  g.gain.setValueAtTime(v * l, w); g.gain.setValueAtTime(v * l, w + lang * .45); g.gain.exponentialRampToValueAtTime(.0005, w + lang);
  let z = q; if (weich) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 5200 - 4300 * weich; q.connect(f); z = f; } z.connect(g);
  const o = richtung(g, x), e = ac.createGain(); e.gain.value = .22 + weich * .3; o.connect(trocken); o.connect(e); e.connect(hall); q.start(w, p.ab[(n - a) / s], Math.min(INSTRUMENT[wahl.ton][4] - .15, (lang + .05) * q.playbackRate.value));
}
// Abstand von der Mitte -> Ton: innen hoch, außen tief, wie auf einer Blechplatte
export function tonFuer(abstand) { const n = Math.round((1 - Math.min(1, abstand)) * 14), t = art.t; return art.g + 12 + t[n % t.length] + 12 * Math.floor(n / t.length); }
export const stufe = n => art.g + 24 + art.t[n % art.t.length] + 12 * Math.floor(n / art.t.length);
export function wehe() { zunge(art.g + 13, { v: .7, lang: 1.3, weich: .9 }); zunge(art.g + 18, { v: .55, lang: 1.1, weich: .9, in: .05 }); }
export function grosserFalz(n) { geraeusch('falz', { v: 1.1, r: .7, h: .4 }); [0, 2, 4, 7].forEach((k, i) => zunge(stufe(k + n % 5), { v: .5, in: .25 + i * .13, lang: 3.2, x: (i - 1.5) * .3 })); zunge(art.g + 12, { v: .8, in: .2, lang: 3.4, weich: .5 }); }
export function gekauft(n = 0) {
  if (wahl.kauf === 'lauf') [0, 1, 2, 3, 5].forEach((k, i) => zunge(stufe(k + n % 4), { v: .42, in: .1 + i * .085, x: (i - 2) * .15 }));
  else if (wahl.kauf === 'tief') { zunge(art.g + 12, { v: .85, in: .1, lang: 3.4 }); zunge(art.g + 19, { v: .4, in: .16, lang: 3.2, weich: .3 }); }
  else [0, 2, 4].forEach((k, i) => zunge(stufe(k + n % 4), { v: .42, in: .1 + i * .03, lang: 3.2, x: (i - 1) * .3 }));
}

// ---- Die Nacht im Hintergrund: eine lange Aufnahme als nahtlose Schleife, ab und zu ruft ein Kauz ----
let nacht = null, pegel = 1, kauz = 0;
const nachtLaut = () => STUFEN[wahl.stufe] * pegel;
export async function nachtlicht() {
  if (!ac) return; const name = wahl.nacht.length ? wahl.nacht[ort % wahl.nacht.length] : null; if (nacht?.name === name) return;
  if (nacht) { const alt = nacht; alt.g.gain.setTargetAtTime(0, ac.currentTime, .7); setTimeout(() => { try { alt.q?.stop(); } catch { /* schon aus */ } }, 5000); }
  nacht = null; if (!name) return; const g = ac.createGain(); g.gain.value = 0; g.connect(aus); const n = nacht = { name, g, q: null };
  await hole(`nacht-${name}`); const b = puffer[`nacht-${name}`]; if (nacht !== n || !b) return;
  n.q = ac.createBufferSource(); n.q.buffer = b; n.q.loop = true; n.q.loopStart = .2; n.q.loopEnd = .2 + NACHTLAENGE; n.q.connect(g); n.q.start(0, .2 + Math.random() * 20); g.gain.setTargetAtTime(nachtLaut(), ac.currentTime, 1.6);
  if (name === 'wald') { hole('kauz'); clearInterval(kauz); kauz = setInterval(() => { if (nacht?.name !== 'wald') return clearInterval(kauz); if (wach() && laut && Math.random() < .3) rufe(); }, 9000); }
}
export function rufe() { if (wach()) fach('kauz', eins([0, 1]), { v: nachtLaut() * .8, x: Math.random() * 2 - 1, h: .5 }); }
export function padLaut(v) { pegel = v; if (nacht) nacht.g.gain.setTargetAtTime(nachtLaut(), ac.currentTime, .8); }
export async function waehlen(teil) { Object.assign(wahl, teil); await laden(); nachtlicht(); padLaut(pegel); }

// ---- Der Mond von gestern spielt leise weiter, während du schneidest ----
let platte = null;
export function plattenspieler(loecher, dauer = 22, v = .13) {
  if (platte) clearInterval(platte.i); platte = null;
  if (!loecher || !loecher.length) return;
  const noten = notenAus(loecher); let runde = 0, pos = 0, beginn = null;
  platte = { i: setInterval(() => {
    if (!wach() || !laut) { beginn = null; return; }
    if (beginn === null) { beginn = ac.currentTime + .3; runde = pos = 0; }
    for (;;) { const n = noten[pos], t = beginn + (runde + n.w) * dauer - ac.currentTime; if (t > .5) break; if (t > -.1) zunge(n.m, { v: v * n.v, x: n.x, in: t, weich: .7, lang: 3 }); if (++pos >= noten.length) { pos = 0; runde++; } }
  }, 180) };
}
export function notenAus(loecher) {
  const l = loecher.slice().sort((a, b) => b.a - a.a).slice(0, 48).map(o => ({ w: winkel(o.x, o.y), m: tonFuer(Math.hypot(o.x, o.y)), x: o.x, y: o.y, v: Math.min(1, .5 + o.a * 12) }));
  return l.sort((a, b) => a.w - b.w);
}
export const winkel = (x, y) => ((Math.atan2(y, x) / (Math.PI * 2) + 1.25) % 1);
