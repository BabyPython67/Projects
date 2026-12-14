// Vorlesen. Zuerst die mitgelieferten Aufnahmen (KI-Stimme Kokoro, vorab am PC erzeugt, offline im Speicher),
// nur wenn es zu einem Text keine gibt, die Sprachausgabe des Geräts (bevorzugt britische Stimmen).
import { tonDatei } from './sprechtexte.js';

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let stimme = null;

function waehle() {
  if (!synth) return null;
  const alle = synth.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
  const rang = (v) =>
    (/^en[-_]gb/i.test(v.lang) ? 0 : /^en[-_](ie|au|nz)/i.test(v.lang) ? 1 : 2) * 10 +
    (v.localService ? 0 : 5) +
    (/premium|enhanced|natural|daniel|serena|kate|arthur|martha|sonia|libby/i.test(v.name) ? -3 : 0);
  alle.sort((a, b) => rang(a) - rang(b));
  stimme = alle[0] || null;
  return stimme;
}
if (synth) { waehle(); synth.addEventListener?.('voiceschanged', waehle); }

// Liste der vorhandenen Aufnahmen (Dateiname → Text). Fehlt sie, bleibt es bei der Gerätestimme.
const hatAudio = !!(typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext));
let vorhanden = new Set();
const geladen = hatAudio
  ? fetch('ton/liste.json').then((r) => (r.ok ? r.json() : {})).then((l) => { vorhanden = new Set(Object.keys(l.dateien || {})); }).catch(() => {})
  : Promise.resolve();

// Abspielen über Web Audio. Safari auf dem iPad gibt den Ton frei, sobald er einmal bei einem Tippen geweckt wurde;
// danach darf das Spiel auch ohne neues Tippen vorlesen (z. B. beim Aufdecken einer neuen Akte).
const AC = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
const ctx = AC ? new AC() : null;
const puffer = new Map();
if (ctx) {
  const wecken = () => { if (ctx.state !== 'running') ctx.resume().catch(() => {}); };
  for (const art of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(art, wecken, { capture: true, passive: true });
}
function lade(datei) {
  if (!puffer.has(datei)) {
    puffer.set(datei, fetch(datei).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((b) => new Promise((ok, nein) => ctx.decodeAudioData(b, ok, nein)))
      .catch((e) => { puffer.delete(datei); throw e; }));
  }
  return puffer.get(datei);
}

export function tonDa() { return !!synth || !!ctx; }
export function stimmenName() { return vorhanden.size ? 'Kokoro (KI-Stimme)' : (stimme || waehle())?.name || null; }

function geraetSprich(text, langsam, fertig) {
  if (!synth) return fertig(false);
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = stimme || waehle();
  if (v) u.voice = v;
  u.lang = v?.lang || 'en-GB';
  u.rate = langsam ? 0.62 : 0.9;
  u.onend = () => fertig(true);
  u.onerror = () => fertig(false);
  synth.speak(u);
}

let quelle = null;

export async function sprich(text, { langsam = false } = {}) {
  stopp();
  const mein = {};
  quelle = mein;
  window.__TON_LETZTER__ = { text, langsam, zeit: Date.now(), quelle: 'geraet' };
  await Promise.race([geladen, new Promise((r) => setTimeout(r, 400))]);
  const datei = tonDatei(text, langsam);
  if (quelle !== mein) return false;
  if (!ctx || !vorhanden.has(datei)) return new Promise((fertig) => geraetSprich(text, langsam, fertig));
  window.__TON_LETZTER__.quelle = datei;
  try {
    if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 300))]);
    if (ctx.state !== 'running') throw new Error('Ton noch nicht freigegeben');
    const buf = await lade(datei);
    if (quelle !== mein) return false;
    return await new Promise((fertig) => {
      const q = ctx.createBufferSource();
      q.buffer = buf;
      q.connect(ctx.destination);
      q.onended = () => fertig(true);
      mein.knoten = q;
      q.start();
    });
  } catch {
    if (quelle !== mein) return false;
    window.__TON_LETZTER__.quelle = 'geraet';
    return new Promise((fertig) => geraetSprich(text, langsam, fertig));
  }
}

export function stopp() {
  synth?.cancel();
  try { quelle?.knoten?.stop(); } catch {}
  quelle = null;
}
