import { test } from 'node:test';
import assert from 'node:assert/strict';
import { norm, pruefeLuecke, pruefeDiktat, buchstabenDiff, nachAntwort, zustand, schicht, stand, zufall } from '../js/logik.js';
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

test('Wiederholungsplan: sitzt erst nach drei Treffern, Fehler wirft zurück', () => {
  let e; const t = 0;
  e = nachAntwort(e, true, t); assert.equal(zustand(e), 'wackelig');
  e = nachAntwort(e, true, t); e = nachAntwort(e, true, t); assert.equal(zustand(e), 'sitzt');
  e = nachAntwort(e, false, t); assert.equal(e.kiste, 1); assert.equal(zustand(e), 'wackelig');
  assert.equal(zustand(undefined), 'offen');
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
