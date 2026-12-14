// Sprachausgabe des Geräts (kostenlos, offline auf dem iPad). Bevorzugt britische Stimmen.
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

export function tonDa() { return !!synth; }
export function stimmenName() { return (stimme || waehle())?.name || null; }

export function sprich(text, { langsam = false } = {}) {
  if (!synth) return Promise.resolve(false);
  return new Promise((fertig) => {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = stimme || waehle();
    if (v) u.voice = v;
    u.lang = v?.lang || 'en-GB';
    u.rate = langsam ? 0.62 : 0.9;
    u.onend = () => fertig(true);
    u.onerror = () => fertig(false);
    synth.speak(u);
    window.__TON_LETZTER__ = { text, langsam, zeit: Date.now() };
  });
}

export function stopp() { synth?.cancel(); }
