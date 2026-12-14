// Welche Texte das Spiel vorliest und unter welchem Dateinamen ihre Aufnahme liegt.
// Gemeinsam genutzt vom Spiel (ton.js) und vom Erzeuger (werkzeuge/stimme-erzeugen.mjs).

// Kurzer, fester Fingerabdruck eines Textes (FNV-1a, 32 Bit) als Dateiname.
export function tonSchluessel(text) {
  let h = 0x811c9dc5;
  for (const z of text.normalize('NFC')) {
    h ^= z.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function tonDatei(text, langsam = false) {
  return `ton/${tonSchluessel(text)}${langsam ? '-l' : ''}.mp3`;
}

// Alle Texte, die app.js an sprich() gibt: Diktatsätze, Hörwörter allein und im Satz.
export function sprechtexte(stoff) {
  const texte = new Set();
  for (const item of stoff) {
    if (item.t === 'diktat') texte.add(item.s);
    else if (item.say) {
      texte.add(item.say);
      texte.add(item.s.replace('___', item.say));
    }
  }
  return [...texte];
}
