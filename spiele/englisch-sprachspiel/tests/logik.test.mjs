import { test } from 'node:test';
import assert from 'node:assert/strict';
import { norm, pruefeAufgabe, pruefeLuecke, pruefeDiktat, buchstabenDiff, nachAntwort, uebernimm, zustand, schicht, stand, zufall, verraet, woerter } from '../js/logik.js';
import { STOFF, BEREICHE } from '../js/stoff.js';

test('Stoff: jede Aufgabe ist vollständig und eindeutig', () => {
  const ids = new Set();
  for (const s of STOFF) {
    assert.ok(!ids.has(s.id), `doppelt: ${s.id}`); ids.add(s.id);
    assert.ok(BEREICHE.some((b) => b.id === s.b), s.id);
    assert.ok(s.a.length > 0, s.id);
    if (s.t === 'luecke') assert.equal(s.s.split('___').length, 2, `eine Lücke: ${s.id}`);
    if (s.t === 'fix') assert.match(s.s, /\{[^}]+\}/, s.id);
    if (s.b === 'R1') assert.ok(s.say, `Hörwort braucht say: ${s.id}`);
  }
  for (const b of ['R1', 'R2', 'G1', 'W1', 'W2', 'W3', 'H1']) assert.ok(STOFF.filter((s) => s.b === b).length >= 12, b);
  assert.equal(STOFF.filter((s) => s.b === 'W4').length, 0);
});

test('Lücke: Varianten, Groß/Klein, Apostroph-Formen, Satzzeichen am Rand', () => {
  assert.ok(pruefeLuecke('Courage.', ['courage']).ok);
  assert.ok(pruefeLuecke('  takes   the view ', ['takes the view', 'holds the view']).ok);
  assert.ok(pruefeLuecke('It’s', ["it's", 'it is']).ok);
  assert.ok(!pruefeLuecke('currage', ['courage']).ok);
  assert.ok(!pruefeLuecke("it's", ['its']).ok, 'its/it’s wird unterschieden');
  assert.ok(!pruefeLuecke('can not', ['cannot', "can't"]).ok);
  assert.equal(pruefeLuecke('holds the position', ['takes the view', 'holds the view']).naechste, 'holds the view');
});

test('Buchstabenvergleich markiert die falschen Stellen', () => {
  const d = buchstabenDiff('hight', 'height');
  assert.equal(d.map((x) => x[1]).join(''), 'height');
  assert.ok(d.some(([art, t]) => art === 'anders' && t.includes('e')));
});

test('Diktat: Wort für Wort, Satzzeichen egal, fehlende und falsche Wörter erkannt', () => {
  const satz = 'Its rules cannot be questioned, and its leaders are never seen.';
  assert.ok(pruefeDiktat('its rules cannot be questioned and its leaders are never seen', satz).ok);
  const r = pruefeDiktat("It's rules can not be questioned and its leaders are seen", satz);
  assert.ok(!r.ok);
  assert.ok(r.woerter.some((w) => w.art === 'fehlt' && w.wort === 'never'));
  assert.ok(r.woerter.some((w) => w.art === 'falsch' && w.du === "it's"));
  assert.equal(norm('It’s  socio‐economic.'), "it's socio-economic");
});

const H = 3600000;
test('Wiederholungsplan: sitzt erst mit Abstand, Fehler wirft zurück', () => {
  const T = 1e12;
  let e = nachAntwort(undefined, true, T);
  assert.equal(zustand(e), 'wackelig');
  assert.ok(e.faellig >= T + 12 * H, 'auf Anhieb gekonnt: nicht am selben Nachmittag wieder');
  assert.equal(zustand(nachAntwort(e, true, T + 60000)), 'wackelig', 'zu früh geübt zählt nicht');
  e = nachAntwort(e, true, e.faellig); assert.equal(zustand(e), 'sitzt');
  e = nachAntwort(e, false, e.faellig); assert.equal(e.kiste, 1); assert.equal(zustand(e), 'wackelig');
  assert.equal(zustand(undefined), 'offen');
});

test('Alter Spielstand: nichts geht verloren, Zustände bleiben', () => {
  const T = 1e12;
  const alt = {
    'r1-courage': { kiste: 3, gesehen: 3, richtig: 3, zuletzt: T, faellig: T + 3 * H },
    'g1-who': { kiste: 1, gesehen: 1, richtig: 1, zuletzt: T, faellig: T },
    'r2-x': { kiste: 1, gesehen: 4, richtig: 2, zuletzt: T, faellig: T },
    'r2-y': { kiste: 2, gesehen: 3, richtig: 2, zuletzt: T, faellig: T + 600000 },
  };
  const neu = uebernimm(alt);
  for (const id in alt) {
    assert.equal(zustand(neu[id]), zustand(alt[id]), id);
    for (const k of ['gesehen', 'richtig', 'zuletzt']) assert.equal(neu[id][k], alt[id][k]);
    assert.ok(neu[id].faellig > T);
  }
  assert.deepEqual(uebernimm(neu), neu, 'zweites Laden ändert nichts');
});

test('Schichten nacheinander: viel Neues, kaum dieselben Akten, am Ende alles gesehen', () => {
  for (const quote of [1, 0.7, 0.5]) for (let seed = 1; seed <= 20; seed++) {
    const rnd = zufall(seed); const f = {}; let t = 1e12, vor = new Set();
    for (let i = 1; i <= 30; i++) {
      const l = schicht(STOFF, f, { jetzt: t, rnd });
      assert.equal(new Set(l.map((s) => s.id)).size, 12);
      const neu = l.filter((s) => !f[s.id]).length;
      if (i <= 12) {
        assert.ok(neu >= 6, `Schicht ${i}: nur ${neu} neu`);
        assert.ok(l.filter((s) => vor.has(s.id)).length <= 6);
      }
      for (const s of l) { t += 50000; f[s.id] = nachAntwort(f[s.id], rnd() < quote, t); }
      vor = new Set(l.map((s) => s.id)); t += 60000;
    }
    assert.equal(Object.keys(f).length, STOFF.length);
  }
});

test('Schicht: 12 Akten, etwa ein Viertel Diktat, Bereichs-Schicht nur aus dem Bereich', () => {
  const s = schicht(STOFF, {}, { jetzt: 0, rnd: zufall(7) });
  assert.equal(s.length, 12);
  assert.equal(s.filter((x) => x.t === 'diktat').length, 3);
  assert.ok(new Set(s.map((x) => x.b)).size >= 6, 'gemischt');
  const r = schicht(STOFF, {}, { jetzt: 0, bereich: 'W2', rnd: zufall(1) });
  assert.ok(r.every((x) => x.b === 'W2'));
  // Fälliges kommt vor Neuem
  const f = { 'g1-who': { kiste: 1, gesehen: 1, faellig: 0 } };
  assert.ok(schicht(STOFF, f, { jetzt: 10, rnd: zufall(2) }).some((x) => x.id === 'g1-who'));
});

test('Stand zählt je Bereich', () => {
  const st = stand(STOFF, { 'r1-courage': { kiste: 3, gesehen: 3 } }, BEREICHE);
  const r1 = st.find((b) => b.id === 'R1');
  assert.equal(r1.sitzt, 1);
  assert.equal(r1.offen, r1.gesamt - 1);
});

test('Ton: jeder vorgelesene Text hat eine Aufnahme (normal und langsam)', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const { sprechtexte, tonDatei } = await import('../js/sprechtexte.js');
  const url = new URL('../ton/liste.json', import.meta.url);
  const liste = JSON.parse(readFileSync(url, 'utf8'));
  for (const text of sprechtexte(STOFF)) {
    for (const langsam of [false, true]) {
      const d = tonDatei(text, langsam);
      assert.ok(liste.dateien[d]?.text === text, `keine Aufnahme für: ${text}${langsam ? ' (langsam)' : ''}`);
      assert.ok(existsSync(new URL('../' + d, import.meta.url)), d);
    }
  }
});

test('Nichts wird vorgesagt: Hinweis und Satz enthalten die Lösung nicht', () => {
  for (const s of STOFF.filter((x) => x.t !== 'diktat')) {
    assert.doesNotMatch(s.de, /\+|(^|\s|\()-\w|Adverb|Zeitform|Gerund|Relativ|→/, `Regel oder Baustein im Hinweis: ${s.id}`);
    const hinweis = woerter(s.de);
    for (const a of s.a) for (const w of woerter(a)) {
      assert.ok(!hinweis.includes(w), `${s.id}: „${w}“ steht im Hinweis`);
      if (w.length >= 6) assert.ok(!woerter(s.s.replace(/\{.*?\}/, '')).includes(w), `${s.id}: „${w}“ steht im Satz`);
    }
  }
  for (let seed = 1; seed <= 200; seed++) {
    const l = schicht(STOFF, {}, { jetzt: 0, rnd: zufall(seed) });
    l.forEach((x, i) => l.slice(i + 1).forEach((y) => assert.ok(!verraet(x, y) || verraet(y, x), `${x.id} verrät ${y.id}`)));
  }
});

test('Version: überall dieselbe Nummer, und jede Änderung hat eine neue', async () => {
  const { readFileSync } = await import('node:fs');
  const { fingerabdruck, version } = await import('../werkzeuge/version.mjs');
  const { VERSION } = await import('../js/version.js');
  const v = version();
  assert.equal(VERSION.nr, v.nr);
  assert.ok(readFileSync(new URL('../sw.js', import.meta.url), 'utf8').includes(`'unredacted-v${v.nr}'`));
  assert.equal(v.stand, fingerabdruck(), 'Dateien geändert: node werkzeuge/version.mjs "Was ist neu"');
});

test('Richtiges Englisch zählt als richtig, auch wenn es in der Klausur heikel ist', async () => {
  const { MEHR, HEIKEL } = await import('../js/varianten.js');
  const s = (id) => STOFF.find((x) => x.id === id);
  for (const id of [...Object.keys(MEHR), ...Object.keys(HEIKEL)]) assert.ok(s(id), `unbekannte Aufgabe: ${id}`);
  const h = pruefeAufgabe('holds the position', s('w1-view'));
  assert.ok(h.ok && /takes the view/.test(h.hinweis));
  assert.ok(pruefeAufgabe('holds the opinion', s('w1-view')).ok);
  assert.ok(!pruefeAufgabe('has the opinion', s('w1-view')).ok);
  assert.ok(pruefeAufgabe('has the opinion', s('w1-view'), ['has the opinion']).eigene);
  assert.ok(pruefeAufgabe('that', s('g1-who')).ok && pruefeAufgabe('which', s('g1-that')).ok);
  for (const x of STOFF) {
    assert.equal(new Set(x.a.map(norm)).size, x.a.length, `doppelte Lösung: ${x.id}`);
    // Kein Hinweis darf eine Antwort verbieten, die als richtig gilt
    for (const [, v] of (x.n ?? '').matchAll(/(?:[Nn]icht|[Nn]ie) „([^“]+)“/g)) assert.ok(!pruefeAufgabe(v, x).ok, `${x.id}: „${v}“ ist verboten und erlaubt zugleich`);
    if (x.t === 'fix') assert.ok(!pruefeAufgabe(x.s.match(/\{(.*?)\}/)[1], x).ok || x.id === 'g1-that', `${x.id}: Durchgestrichenes gilt als richtig`);
  }
});
