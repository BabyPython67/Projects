// Reine Spiellogik ohne DOM: Antworten prüfen, Wiederholungsplan, Schicht zusammenstellen.

export function norm(s) {
  return String(s ?? '')
    .normalize('NFC')
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐-—]/g, '-')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/^[\s.,;:!?"]+|[\s.,;:!?"]+$/g, '')
    .trim();
}

// Wörter eines Satzes fürs Diktat: Satzzeichen weg, Apostroph und Bindestrich bleiben.
export function woerter(s) {
  return norm(s).replace(/[^a-z0-9'\- ]+/g, ' ').split(' ').filter(Boolean);
}

export function abstand(a, b) {
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

// Lücke oder Verbesserung: richtig, wenn die Eingabe einer Variante entspricht.
export function pruefeLuecke(eingabe, varianten) {
  const e = norm(eingabe);
  if (!e) return { ok: false, leer: true, naechste: varianten[0], abstand: Infinity };
  let best = varianten[0], bestD = Infinity;
  for (const v of varianten) {
    const d = abstand(e, norm(v));
    if (d === 0) return { ok: true, naechste: v, abstand: 0 };
    if (d < bestD) { bestD = d; best = v; }
  }
  return { ok: false, naechste: best, abstand: bestD };
}

// Prüft gegen alle richtigen Antworten, auch heikle und vom Spieler gemerkte.
// naechste (für die Korrektur) kommt immer aus den sicheren Antworten.
export function pruefeAufgabe(eingabe, item, eigene = []) {
  const r = pruefeLuecke(eingabe, item.a);
  if (r.ok || r.leer) return r;
  const h = item.heikel && pruefeLuecke(eingabe, item.heikel.a);
  if (h?.ok) return { ...h, hinweis: item.heikel.n };
  if (eigene.length && pruefeLuecke(eingabe, eigene).ok) return { ok: true, naechste: eingabe, abstand: 0, eigene: true };
  return r;
}

// Buchstabenvergleich für die Anzeige: Teile mit Art gleich | fehlt | falsch.
export function buchstabenDiff(eingabe, richtig) {
  const a = [...norm(eingabe)], b = [...richtig];
  const bl = b.map((c) => c.toLowerCase());
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === bl[j - 1] ? 0 : 1));
  // Rückweg: Teile des richtigen Worts markieren (gleich oder neu/anders)
  const teile = [];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === bl[j - 1] && d[i][j] === d[i - 1][j - 1]) { teile.push(['gleich', b[j - 1]]); i--; j--; }
    else if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + 1) { teile.push(['anders', b[j - 1]]); i--; j--; }
    else if (j > 0 && d[i][j] === d[i][j - 1] + 1) { teile.push(['anders', b[j - 1]]); j--; }
    else { i--; }
  }
  teile.reverse();
  const zus = [];
  for (const [art, c] of teile) {
    if (zus.length && zus[zus.length - 1][0] === art) zus[zus.length - 1][1] += c;
    else zus.push([art, c]);
  }
  return zus;
}

// Diktat: Wort für Wort ausrichten. Ergebnis: Liste {wort, art: gleich|falsch|fehlt|zuviel, du}.
export function pruefeDiktat(eingabe, satz) {
  const a = woerter(eingabe), b = woerter(satz);
  const orig = String(satz).split(/\s+/).map((w) => w.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '')).filter((w) => w && /[A-Za-z0-9]/.test(w));
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  const out = [];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) {
      out.push({ wort: orig[j - 1] ?? b[j - 1], art: a[i - 1] === b[j - 1] ? 'gleich' : 'falsch', du: a[i - 1] });
      i--; j--;
    } else if (j > 0 && d[i][j] === d[i][j - 1] + 1) { out.push({ wort: orig[j - 1] ?? b[j - 1], art: 'fehlt' }); j--; }
    else { out.push({ wort: '', art: 'zuviel', du: a[i - 1] }); i--; }
  }
  out.reverse();
  const richtig = out.filter((w) => w.art === 'gleich').length;
  return { ok: m === n && richtig === n, woerter: out, richtig, gesamt: n };
}

// Wiederholungsplan (Leitner): Kiste 0 = neu, ab Kiste 3 „sitzt“.
export const SITZT_AB = 3;
const MIN = 60000;
const PLAN = 2; // Fassung des Plans; ältere Einträge rechnet uebernimm() um
const PAUSE_MIN = [0, 15, 240, 1200, 2880, 7200]; // Minuten bis zur nächsten Fälligkeit je Kiste
const PAUSE_GEKONNT = 840; // auf Anhieb gekonnt: erst nach einer Nacht wieder

export function nachAntwort(eintrag, ok, jetzt) {
  const e = { kiste: 0, gesehen: 0, richtig: 0, faellig: 0, ...eintrag };
  const erstes = e.gesehen === 0;
  const zuFrueh = !erstes && jetzt < e.faellig;
  e.gesehen += 1;
  e.plan = PLAN;
  e.zuletzt = jetzt;
  if (ok) e.richtig += 1;
  if (!ok) e.kiste = 1;
  else if (erstes) e.kiste = 2;
  else if (zuFrueh) return e; // vor dem Termin geübt: zählt nicht als Treffer mit Abstand
  else e.kiste = Math.min(5, e.kiste + 1);
  e.faellig = jetzt + (ok && erstes ? PAUSE_GEKONNT : PAUSE_MIN[e.kiste]) * MIN;
  return e;
}

// Spielstand aus dem ersten Plan übernehmen: Kisten und Zähler bleiben, nur die Termine werden neu gerechnet.
export function uebernimm(fortschritt) {
  const neu = {};
  for (const [id, e] of Object.entries(fortschritt)) {
    if (e.plan === PLAN || !e.gesehen || !e.zuletzt) { neu[id] = e; continue; }
    const gekonnt = e.kiste < SITZT_AB && e.richtig === e.gesehen;
    const kiste = gekonnt ? 2 : e.kiste;
    neu[id] = { ...e, kiste, plan: PLAN, faellig: e.zuletzt + (gekonnt ? PAUSE_GEKONNT : PAUSE_MIN[kiste]) * MIN };
  }
  return neu;
}

export function zustand(eintrag) {
  if (!eintrag || !eintrag.gesehen) return 'offen';
  return eintrag.kiste >= SITZT_AB ? 'sitzt' : 'wackelig';
}

export function stand(stoff, fortschritt, bereiche) {
  return bereiche.map((b) => {
    const items = stoff.filter((s) => s.b === b.id);
    const z = items.map((s) => zustand(fortschritt[s.id]));
    return {
      ...b,
      gesamt: items.length,
      sitzt: z.filter((x) => x === 'sitzt').length,
      wackelig: z.filter((x) => x === 'wackelig').length,
      offen: z.filter((x) => x === 'offen').length,
      zustaende: items.map((s, k) => ({ id: s.id, z: z[k] })),
    };
  });
}

// Einfacher Zufall mit Startwert (für Tests und ?seed=).
export function zufall(seed) {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}

// Schicht: höchstens die Hälfte Wiederholungen, solange es Neues gibt; Fehler zuerst.
// Neu: eigene Klausurfehler vor Übung und Ergänzung. Nicht Fälliges nur, wenn sonst nichts übrig ist.
const HERKUNFT = { k12: 0, q1: 0, ueb: 1, kurs: 1 };
export function schicht(stoff, fortschritt, { jetzt, laenge = 12, bereich = null, rnd = Math.random } = {}) {
  const pool = stoff.filter((s) => !bereich || s.b === bereich);
  const misch = (arr) => arr.map((x) => [rnd(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const f = (s) => fortschritt[s.id];
  const rang = (s) => HERKUNFT[s.q] ?? 2;
  const faellig = misch(pool.filter((s) => f(s)?.gesehen && f(s).faellig <= jetzt)).sort((p, q) => f(p).kiste - f(q).kiste || f(p).faellig - f(q).faellig);
  const neu = misch(pool.filter((s) => !f(s)?.gesehen)).sort((p, q) => rang(p) - rang(q));
  // Zuletzt Geübtes ganz nach hinten, damit sich zwei Schichten nacheinander möglichst wenig gleichen.
  const spaeter = misch(pool.filter((s) => f(s)?.gesehen && f(s).faellig > jetzt)).sort((p, q) => (f(p).zuletzt ?? 0) - (f(q).zuletzt ?? 0));

  const wahl = [];
  const fuelle = (passt, ziel, maxAlt) => {
    const alt = faellig.filter(passt), frisch = ausgewogen(neu.filter(passt));
    const erst = alt.splice(0, maxAlt);
    wahl.push(...[...erst, ...frisch, ...alt, ...spaeter.filter(passt)].slice(0, ziel));
  };
  if (bereich) fuelle(() => true, laenge, Math.floor(laenge / 2));
  else {
    const diktate = Math.round(laenge / 4); // etwa ein Viertel der Schicht
    fuelle((s) => s.t === 'diktat', diktate, Math.floor(diktate / 2));
    const alte = wahl.filter((s) => f(s)?.gesehen).length;
    fuelle((s) => s.t !== 'diktat', laenge - wahl.length, Math.floor(laenge / 2) - alte);
  }
  return ohneVorsagen(streue(misch(wahl)));
}

// neue Aufgaben reihum über die Bereiche verteilen
function ausgewogen(liste) {
  const nach = new Map();
  for (const s of liste) { if (!nach.has(s.b)) nach.set(s.b, []); nach.get(s.b).push(s); }
  const out = []; let weiter = true;
  while (weiter) { weiter = false; for (const l of nach.values()) if (l.length) { out.push(l.shift()); weiter = true; } }
  return out;
}

// Zeigt ein Satz die Lösung einer anderen Aufgabe, kommt die andere Aufgabe zuerst dran.
export function verraet(satz, aufgabe) {
  return satz !== aufgabe && aufgabe.t !== 'diktat' && aufgabe.b !== 'G1'
    && aufgabe.a.some((x) => x.length >= 6 && ` ${woerter(satz.s).join(' ')} `.includes(` ${woerter(x).join(' ')} `));
}
function ohneVorsagen(liste) {
  const out = [...liste];
  for (let i = 0; i < out.length; i++) {
    for (let k = i + 1, n = 0; k < out.length && n < out.length; k++) {
      if (verraet(out[i], out[k])) { out.splice(i, 0, out.splice(k, 1)[0]); k = i; n++; }
    }
  }
  return out;
}

// gleiche Bereiche auseinanderziehen
function streue(liste) {
  const out = [];
  const rest = [...liste];
  while (rest.length) {
    const k = rest.findIndex((s) => !out.length || s.b !== out[out.length - 1].b);
    out.push(rest.splice(k === -1 ? 0 : k, 1)[0]);
  }
  return out;
}
