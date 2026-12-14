// Erzeugt die Vorlese-Aufnahmen des Spiels mit der KI-Stimme Kokoro-82M (Apache 2.0, läuft lokal, kein Konto)
// und prüft jede Aufnahme mit einem Spracherkenner (Whisper): Kommt jedes Wort samt Endung wieder heraus?
//
//   npm install                                   (einmal; lädt kokoro-js und den MP3-Kodierer)
//   node werkzeuge/stimme-erzeugen.mjs             alle fehlenden Aufnahmen erzeugen und prüfen
//   node werkzeuge/stimme-erzeugen.mjs --neu       alle neu erzeugen
//   node werkzeuge/stimme-erzeugen.mjs --probe <ordner>   Hörprobe: 3 Sätze in mehreren Stimmen
//
// Ergebnis: ton/<fingerabdruck>.mp3 (normal) und ton/<fingerabdruck>-l.mp3 (langsam), Übersicht ton/liste.json.
import { mkdirSync, existsSync, readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KokoroTTS } from 'kokoro-js';
import { Mp3Encoder } from '@breezystack/lamejs';
import { pipeline } from '@huggingface/transformers';
import { STOFF } from '../js/stoff.js';
import { sprechtexte, tonDatei } from '../js/sprechtexte.js';

const STIMME = 'bf_emma';
const TEMPO = { normal: 0.92, langsam: 0.72 };
const MODELL = 'onnx-community/Kokoro-82M-v1.0-ONNX';

const wurzel = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const stimme = args.includes('--stimme') ? args[args.indexOf('--stimme') + 1] : STIMME;

const tts = await KokoroTTS.from_pretrained(MODELL, { dtype: 'fp32', device: 'cpu' });
const hoerer = await pipeline('automatic-speech-recognition', 'Xenova/whisper-small.en');

function mp3(audio, rate) {
  const enc = new Mp3Encoder(1, rate, 56);
  const pcm = new Int16Array(audio.length);
  for (let i = 0; i < audio.length; i++) pcm[i] = Math.max(-1, Math.min(1, audio[i])) * 0x7fff;
  const teile = [];
  for (let i = 0; i < pcm.length; i += 1152) teile.push(enc.encodeBuffer(pcm.subarray(i, i + 1152)));
  teile.push(enc.flush());
  return Buffer.concat(teile.map((t) => Buffer.from(t.buffer, t.byteOffset, t.length)));
}

// Am Anfang und Ende etwas Stille, damit das erste und letzte Wort auf dem iPad nicht abgeschnitten wird.
function polster(audio, rate) {
  const s = Math.round(rate * 0.12), e = Math.round(rate * 0.25);
  const out = new Float32Array(s + audio.length + e);
  out.set(audio, s);
  return out;
}

function auf16k(audio, rate) {
  const n = Math.floor((audio.length * 16000) / rate);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * rate) / 16000, k = Math.floor(x), f = x - k;
    out[i] = (audio[k] || 0) * (1 - f) + (audio[k + 1] || 0) * f;
  }
  return out;
}

const woerter = (s) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);

// Welche Wörter des Textes fehlen im Gehörten (Reihenfolge egal, Mehrfaches zählt)?
function fehlend(text, gehoert) {
  const rest = woerter(gehoert);
  const fehlt = [];
  for (const w of woerter(text)) {
    const i = rest.indexOf(w);
    if (i < 0) fehlt.push(w); else rest.splice(i, 1);
  }
  return fehlt;
}

async function sprechen(text, tempo, v = stimme) {
  const a = await tts.generate(text, { voice: v, speed: tempo });
  return { audio: polster(a.audio, a.sampling_rate), rate: a.sampling_rate };
}

async function hoeren(audio, rate) {
  const r = await hoerer(auf16k(audio, rate));
  return r.text.trim();
}

// Erzeugen, anhören, bei verschluckten Wörtern etwas langsamer neu versuchen (höchstens 3 Versuche).
async function aufnahme(text, langsam) {
  let best = null;
  for (const faktor of [1, 0.9, 0.82]) {
    const tempo = +(TEMPO[langsam ? 'langsam' : 'normal'] * faktor).toFixed(3);
    const { audio, rate } = await sprechen(text, tempo);
    const gehoert = await hoeren(audio, rate);
    const fehlt = fehlend(text, gehoert);
    if (!best || fehlt.length < best.fehlt.length) best = { audio, rate, gehoert, fehlt, tempo };
    if (!fehlt.length) break;
  }
  return best;
}

if (args.includes('--probe')) {
  const ziel = args[args.indexOf('--probe') + 1];
  mkdirSync(ziel, { recursive: true });
  const saetze = [
    'Most citizens seriously believed that the danger came from outside.',
    'He climbed the stairs slowly, afraid of what was waiting at the top.',
    'Surveillance cameras recorded every conversation in the market.',
  ];
  for (const v of ['bf_emma', 'bf_isabella', 'bm_george', 'bm_fable']) {
    const teile = [];
    for (const s of saetze) {
      const { audio, rate } = await sprechen(s, TEMPO.normal, v);
      console.log(v, '|', await hoeren(audio, rate));
      teile.push(audio, new Float32Array(Math.round(rate * 0.6)));
    }
    const ganz = new Float32Array(teile.reduce((n, t) => n + t.length, 0));
    let o = 0; for (const t of teile) { ganz.set(t, o); o += t.length; }
    writeFileSync(join(ziel, `stimme-${v}.mp3`), mp3(ganz, 24000));
  }
  process.exit(0);
}

const listePfad = join(wurzel, 'ton', 'liste.json');
mkdirSync(join(wurzel, 'ton'), { recursive: true });
const alt = existsSync(listePfad) && !args.includes('--neu') ? JSON.parse(readFileSync(listePfad, 'utf8')) : { dateien: {} };
const liste = { modell: 'Kokoro-82M v1.0 (Apache 2.0)', stimme, dateien: {} };
const probleme = [];

for (const text of sprechtexte(STOFF)) {
  for (const langsam of [false, true]) {
    const datei = tonDatei(text, langsam);
    const vorher = alt.stimme === stimme && alt.dateien[datei];
    if (vorher && vorher.text === text && existsSync(join(wurzel, datei))) { liste.dateien[datei] = vorher; continue; }
    const a = await aufnahme(text, langsam);
    writeFileSync(join(wurzel, datei), mp3(a.audio, a.rate));
    liste.dateien[datei] = { text, langsam, tempo: a.tempo, gehoert: a.gehoert, fehlt: a.fehlt };
    console.log(a.fehlt.length ? '!!' : 'ok', datei, a.fehlt.length ? `fehlt: ${a.fehlt.join(', ')} | gehört: ${a.gehoert}` : '');
    if (a.fehlt.length) probleme.push(datei);
  }
}

// Aufnahmen, deren Text es nicht mehr gibt, entfernen.
for (const f of readdirSync(join(wurzel, 'ton'))) if (f.endsWith('.mp3') && !liste.dateien[`ton/${f}`]) unlinkSync(join(wurzel, 'ton', f));
writeFileSync(listePfad, JSON.stringify(liste, null, 1) + '\n');
const alle = Object.values(liste.dateien);
console.log(`\n${alle.length} Aufnahmen, ${alle.filter((d) => d.fehlt?.length).length} mit Wörtern, die der Erkenner nicht wiederfand.`);
