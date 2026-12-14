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
const PAUSE_MIN = [0, 0, 10, 180, 1200, 2880]; // Minuten bis zur nächsten Fälligkeit je Kiste

export function nachAntwort(eintrag, ok, jetzt) {
  const e = { kiste: 0, gesehen: 0, richtig: 0, faellig: 0, ...eintrag };
  e.gesehen += 1;
  if (ok) { e.richtig += 1; e.kiste = Math.min(5, e.kiste + 1); }
  else e.kiste = 1;
  e.faellig = jetzt + PAUSE_MIN[e.kiste] * 60000;
  e.zuletzt = jetzt;
  return e;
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

// Schicht: fällige und wackelige zuerst, dann neue; Diktate eingestreut; nie zweimal hintereinander derselbe Bereich, wenn vermeidbar.
export function schicht(stoff, fortschritt, { jetzt, laenge = 12, bereich = null, rnd = Math.random } = {}) {
  const pool = stoff.filter((s) => !bereich || s.b === bereich);
  const misch = (arr) => arr.map((x) => [rnd(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const f = (s) => fortschritt[s.id];
  const faellig = misch(pool.filter((s) => f(s)?.gesehen && f(s).faellig <= jetzt)).sort((p, q) => f(p).kiste - f(q).kiste);
  const neu = misch(pool.filter((s) => !f(s)?.gesehen));
  const spaeter = misch(pool.filter((s) => f(s)?.gesehen && f(s).faellig > jetzt)).sort((p, q) => f(p).faellig - f(q).faellig);

  const wahl = [];
  const nimm = (liste, max) => { while (wahl.length < laenge && liste.length && max-- > 0) wahl.push(liste.shift()); };
  if (!bereich) {
    // Diktate: etwa ein Viertel der Schicht
    const dk = (s) => s.t === 'diktat';
    const dFaellig = faellig.filter(dk), dNeu = neu.filter(dk);
    const dZiel = Math.round(laenge / 4);
    const d = [...dFaellig, ...dNeu].slice(0, dZiel);
    const rest = (l) => l.filter((s) => !dk(s));
    const r = [...rest(faellig), ...ausgewogen(rest(neu))];
    nimm(r, laenge - d.length);
    wahl.push(...d);
    nimm(rest(spaeter), laenge);
  } else {
    nimm(faellig, laenge); nimm(neu, laenge); nimm(spaeter, laenge);
  }
  return streue(misch(wahl));
}

// neue Aufgaben reihum über die Bereiche verteilen
function ausgewogen(liste) {
  const nach = new Map();
  for (const s of liste) { if (!nach.has(s.b)) nach.set(s.b, []); nach.get(s.b).push(s); }
  const out = []; let weiter = true;
  while (weiter) { weiter = false; for (const l of nach.values()) if (l.length) { out.push(l.shift()); weiter = true; } }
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
