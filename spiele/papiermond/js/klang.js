// Klang: nur echte Aufnahmen. Einzeltöne eines Instruments für den Mond, Papier für die Hände. Die Nacht dahinter führt js/nachtklang.js.
// Quellen und Lizenzen: klang/QUELLEN.md. Geschnitten mit werkzeug/klang_schneiden.py.
let ac = null, aus, hall, trocken, laut = 1, hinten = 1, art, ort = [1, null], regie = null;
const puffer = {}, holt = {}, bytes = {};
// Nach Gehör gewählt in der Hörprobe vom 26. Dezember 2026. Die anderen Fassungen stehen in werkzeug/klang_schneiden.py
import { gesichtVon } from './gesicht.js';
import { nachtklang } from './nachtklang.js';
const wahl = { ton: 'vibra', falten: 'weich', schneiden: 'schnipp' };

// Grundton und Tonvorrat je Land
export const TONARTEN = [
  { g: 45, t: [0, 3, 5, 7, 10] }, { g: 43, t: [0, 2, 4, 7, 9] }, { g: 47, t: [0, 2, 3, 7, 8] }, { g: 41, t: [0, 2, 4, 6, 7, 11] },
  { g: 44, t: [0, 1, 5, 7, 8] }, { g: 46, t: [0, 2, 5, 7, 10] }, { g: 42, t: [0, 2, 3, 5, 7, 9] }, { g: 45, t: [0, 4, 5, 7, 11] }];
art = TONARTEN[0];

// Je Satz eine Datei mit Fächern gleicher Länge (Sekunden). Instrumente: tiefster Ton, höchster, Abstand in Halbtönen, Ausgleich der Lautstärke
const INSTRUMENT = { vibra: [48, 87, 3, 1.15, 3.7] };
const PAPIER = ['auf', 'auf', 'falz', 'falz', 'hoch', 'leg'], SCHERE = ['ab', 'biss', 'biss', 'biss', 'biss'];
const SAETZE = { weich: [1, PAPIER], schnipp: [.8, SCHERE] };

const lade = async name => { const a = await fetch(`klang/${name}.mp3`); if (!a.ok) throw Error(name); return a.arrayBuffer(); };
const entpacken = (k, a) => new Promise((j, f) => k.decodeAudioData(a, j, f));
// Die langen Nachtaufnahmen reichen nur bis 8 kHz. Mit halber Abtastrate entpackt brauchen sie halb so viel Speicher
async function ladeNacht(name) { const a = await lade(name); let k = ac; try { k = new OfflineAudioContext(2, 1, 24000); } catch { /* dann in voller Größe */ } return entpacken(k, a); }
// Schon auf dem Titelbild holen, damit der erste Griff nicht stumm ist. Entpackt wird erst nach dem ersten Tippen.
export const vorladen = () => [wahl.ton, wahl.falten, wahl.schneiden].forEach(n => { bytes[n] ||= lade(n); bytes[n].catch(() => delete bytes[n]); });
function hole(name) {
  return holt[name] ||= (async () => {
    try {
      const a = await (bytes[name] || lade(name)), b = await entpacken(ac, a), fach = INSTRUMENT[name]?.[4] || SAETZE[name]?.[0];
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
    laden(); regie = nachtklang({ ac, ziel: aus, hall, lade: ladeNacht, vorholen: n => fetch(`klang/${n}.mp3`).then(a => a.arrayBuffer()).catch(() => {}) }); regie.grund(hinten); regie.ort(...ort); regie.takt();
    setInterval(() => { if (wach() && laut) regie.takt(); }, 400); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => regie.beruehrt(), { passive: true });
  }
  if (ac.state !== 'running') { regie.wach(); ac.resume().catch(() => {}); }
}
export const schlafen = () => ac && ac.state === 'running' && ac.suspend().catch(() => {});
export function lautstaerke(v) { laut = v; if (ac) aus.gain.setTargetAtTime(v, ac.currentTime, .05); }
export function hintergrund(v) { hinten = v; regie?.grund(v); }
export function stimmung(nr, fest = null) { ort = [nr, fest]; art = TONARTEN[gesichtVon(nr).ton]; regie?.ort(nr, fest); }
export const phase = p => regie?.phase(p); // tisch, nacht, morgen, umzug
export const nachtstand = () => regie?.stand || {};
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
// Das Licht geht an: zwei tiefe Töne, die mit ihm aufblühen
export function licht() { zunge(art.g + 12, { v: .5, lang: 3.8, weich: .8 }); zunge(art.g + 19, { v: .26, in: .3, lang: 3.6, weich: .85, x: -.2 }); zunge(art.g + 24, { v: .16, in: .62, lang: 3.4, weich: .9, x: .2 }); }
export function gekauft() { zunge(art.g + 12, { v: .85, in: .1, lang: 3.4 }); zunge(art.g + 19, { v: .4, in: .16, lang: 3.2, weich: .3 }); }

// ---- Der Mond von gestern klingt nach, während du schneidest: erst wie gehabt, dann mit langen Pausen, dünner, tiefer oder rückwärts. Manchmal fällt dem Land ein älterer Mond ein ----
let platte = null; const PLATTE = 22;
export function plattenrunde(noten, k, alt, w = Math.random) { // die k-te Runde: welche Töne, wie lang, wie viel Pause davor
  if (!k) return { noten, dauer: PLATTE, pause: .3, v: .13 };
  const wie = ['duenn', 'tief', 'zurueck', 'alt'][(k - 1 + Math.floor(w() * 2)) % 4], q = wie === 'alt' && alt?.() || noten, dauer = PLATTE * (1.1 + w() * .5), pause = Math.min(75, 14 + k * 8) + w() * 26;
  const l = wie === 'duenn' ? q.filter((n, i) => i % 2 === k % 2) : wie === 'zurueck' ? q.map(n => ({ ...n, w: 1 - n.w })).reverse() : wie === 'tief' ? q.filter((n, i) => q.length < 8 || i % 3).map(n => ({ ...n, m: n.m - 12 })) : q;
  return { noten: l.length ? l : q, dauer, pause, v: Math.max(.08, .125 - k * .008), wie };
}
export function plattenspieler(loecher, aeltere) {
  if (platte) clearInterval(platte.i); platte = null;
  if (!loecher || !loecher.length) return;
  const noten = notenAus(loecher), alt = () => { const l = aeltere?.(); return l?.length ? notenAus(l) : null; }; let k = 0, pos = 0, beginn = null, r = plattenrunde(noten, 0);
  platte = { i: setInterval(() => {
    if (!wach() || !laut || !hinten) { beginn = null; return; }
    if (beginn === null) { beginn = ac.currentTime + r.pause; pos = 0; }
    for (;;) {
      if (pos >= r.noten.length) { const ende = beginn + r.dauer; r = plattenrunde(noten, ++k, alt); beginn = ende + r.pause; pos = 0; }
      const n = r.noten[pos], t = beginn + n.w * r.dauer - ac.currentTime; if (t > .5) break; if (t > -.1) zunge(n.m, { v: r.v * n.v * (hinten < 1 ? .5 : 1), x: n.x, in: t, weich: r.wie === 'tief' ? .85 : .7, lang: 3 }); pos++;
    }
  }, 180) };
}
export function notenAus(loecher) {
  const l = loecher.slice().sort((a, b) => b.a - a.a).slice(0, 48).map(o => ({ w: winkel(o.x, o.y), m: tonFuer(Math.hypot(o.x, o.y)), x: o.x, y: o.y, v: Math.min(1, .5 + o.a * 12) }));
  return l.sort((a, b) => a.w - b.w);
}
export const winkel = (x, y) => ((Math.atan2(y, x) / (Math.PI * 2) + 1.25) % 1);
