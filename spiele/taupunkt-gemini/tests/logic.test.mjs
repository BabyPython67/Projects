import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcDewPoint,
  createInitialState,
  computeRoomClimates,
  getSlotClimate,
  evaluateFit,
  markPlayerPosition,
  cycleMechanism,
  buyGood,
  placeCarriedOrNewOnShelf,
  moveGoodToInventory,
  careForBatch,
  harvestBatch,
  unlockRoom,
  refillIce,
  repairWallCrack,
  advancePhase,
  migrateSave,
  encodeBackupCode,
  decodeBackupCode,
  getWeatherForDay,
  getAttentionCounts,
  canStandAt,
} from '../src/simulation.js';

test('Taupunkt-Physik (Magnus) unterscheidet schwülen Sommertag und trockene Nacht', () => {
  const summerDew = calcDewPoint(27, 72);
  assert.ok(summerDew > 20 && summerDew < 23, `Erwarteter Sommer-Taupunkt ~21.5 °C, war ${summerDew}`);

  const nightDew = calcDewPoint(10, 52);
  assert.ok(nightDew < 2, `Erwarteter Nacht-Taupunkt < 2 °C, war ${nightDew}`);

  const s = createInitialState();
  // Tag 1 ist schwülwarm (23 °C / 76 % rF), Wetterschacht offen -> Kondensation!
  const cOpen = computeRoomClimates(s);
  assert.equal(cOpen.vorkeller.condensation, true, 'Offene Klappe bei Schwüle muss Taupunkt auslösen');
  assert.equal(cOpen.hauptgewoelbe.condensation, true, 'Offene Tür + Klappe muss Hauptgewölbe beschlagen');

  // Klappe schließen -> Taupunkt-Kondensation sofort beendet!
  cycleMechanism(s, 'wetterschacht', 'closed');
  const cClosed = computeRoomClimates(s);
  assert.equal(cClosed.vorkeller.condensation, false);
  assert.equal(cClosed.hauptgewoelbe.condensation, false);
  assert.ok(cClosed.vorkeller.hum < cOpen.vorkeller.hum, 'Schließen muss Luftfeuchte senken');
});

test('Mehrkammer-Kopplung: Eichentür trennt Klimazonen, Regalhöhen schichten Temperatur & Feuchte', () => {
  const s = createInitialState();
  s.mechanisms.wetterschacht = 'open';
  s.mechanisms.eichentuer = 'closed';
  const c = computeRoomClimates(s);
  assert.ok(
    c.vorkeller.temp - c.hauptgewoelbe.temp >= 4.0,
    `Geschlossene Eichentür muss Vorkeller (${c.vorkeller.temp}) und Hauptgewölbe (${c.hauptgewoelbe.temp}) trennen`
  );
  assert.equal(c.hauptgewoelbe.condensation, false, 'Geschlossene Eichentür schützt Hauptgewölbe vor Vorkeller-Kondensat');

  const low = getSlotClimate(s, 'hg_w1_low', c);
  const high = getSlotClimate(s, 'hg_w1_high', c);
  assert.ok(low.temp < high.temp - 1.5, 'Unteres Regal muss spürbar kühler sein als oberes');
  assert.ok(low.hum > high.hum + 5, 'Unteres Regal muss feuchter sein als oberes');
});

test('Geführter 4-Schritte-Einstieg bis zur ersten Belohnung & Auftragsbonus', () => {
  const s = createInitialState();
  assert.equal(s.tutorial.active, true);
  assert.equal(s.tutorial.step, 0);

  // Schritt 1: Ins Hauptgewölbe gehen
  markPlayerPosition(s, 0, -5.0, 0, 0);
  assert.equal(s.tutorial.step, 1);

  // Schritt 2: Start-Rotbier auf unteren Regalplatz abstellen
  const placed = placeCarriedOrNewOnShelf(s, 'hg_w1_low', 0);
  assert.equal(placed.ok, true);
  assert.equal(s.tutorial.step, 2);

  // Schritt 3: Wetterschacht-Klappe schließen
  const closed = cycleMechanism(s, 'wetterschacht', 'closed');
  assert.equal(closed.ok, true);
  assert.equal(s.tutorial.step, 3);

  // Schritt 4: Phase weiterschalten -> Fass ist reif -> Verkosten
  const adv = advancePhase(s);
  assert.ok(adv.readyNow.length >= 1, 'Tutorial-Fass muss nach 1 Phase reif sein');
  assert.equal(s.shelves.hg_w1_low.ready, true);

  const talerBefore = s.taler;
  const res = harvestBatch(s, 'hg_w1_low');
  assert.equal(res.ok, true);
  assert.ok(['meisterstueck', 'raritaet'].includes(res.grade.id), `Erwartete Top-Wertung, war ${res.grade.id}`);
  assert.ok(res.matchedOrder, 'Erster Auftrag der Wirtin muss automatisch erfüllt werden');
  assert.ok(s.taler > talerBefore + 40, 'Belohnung + Auftragsbonus müssen gutgeschrieben werden');
  assert.equal(s.tutorial.active, false);
  assert.equal(s.chronicle.length, 1);

  // Gegenprobe: Wer am schwülen Tag 1 die Klappe offen lässt, erleidet spürbaren Qualitätsabzug!
  const sBad = createInitialState();
  placeCarriedOrNewOnShelf(sBad, 'hg_w1_low', 0);
  // Wetterschacht bleibt offen -> Taupunkt!
  advancePhase(sBad);
  assert.ok(
    sBad.shelves.hg_w1_low.currentQuality < 80,
    `Offene Klappe bei Schwüle muss Qualität spürbar drücken (war ${sBad.shelves.hg_w1_low.currentQuality})`
  );
});

test('Tiefe & Fairness: Umsetzen erhält Fortschritt, Pflege hebt Qualität, Notverwertung & Leih-Fass verhindern Sackgasse', () => {
  const s = createInitialState();
  s.tutorial.active = false;
  s.taler = 100;
  s.mechanisms.wetterschacht = 'closed';

  // Bergkäse kaufen & einlagern
  assert.equal(buyGood(s, 'bergkaese').ok, true);
  const idx = s.inventory.findIndex((i) => i.goodId === 'bergkaese');
  assert.equal(placeCarriedOrNewOnShelf(s, 'hg_e1_low', idx).ok, true);

  advancePhase(s);
  advancePhase(s);
  assert.equal(s.shelves.hg_e1_low.careNeeded, true, 'Bergkäse verlangt zur Hälfte Zwischenpflege');
  const qBefore = s.shelves.hg_e1_low.currentQuality;
  assert.equal(careForBatch(s, 'hg_e1_low').ok, true);
  assert.ok(s.shelves.hg_e1_low.currentQuality >= qBefore, 'Pflege darf Qualität nicht senken');

  // Umsetzen auf anderen Platz ohne Fortschrittsverlust
  const doneBefore = s.shelves.hg_e1_low.phasesDone;
  assert.equal(moveGoodToInventory(s, 'hg_e1_low').ok, true);
  const carryIdx = s.inventory.findIndex((i) => i.carriedBatch);
  assert.equal(placeCarriedOrNewOnShelf(s, 'hg_w1_low', carryIdx).ok, true);
  assert.equal(s.shelves.hg_w1_low.phasesDone, doneBefore);

  // Nie Sackgasse: leeres Konto + leere Regale -> kostenloses Leih-Fass!
  const sBroke = createInitialState();
  sBroke.taler = 2;
  sBroke.inventory = [];
  sBroke.shelves = {};
  const bailout = buyGood(sBroke, 'rotbier');
  assert.equal(bailout.ok, true);
  assert.equal(bailout.price, 0);
  assert.equal(bailout.isFreeBailout, true);
});

test('Kammern ausbauen (Kühldom, Sickerstollen, Sohle II), Eiskühlung & Jahreszeitenzyklus', () => {
  const s = createInitialState();
  s.tutorial.active = false;
  s.taler = 400;
  s.reputation = 12;

  assert.equal(unlockRoom(s, 'kuehldom').ok, true);
  assert.equal(unlockRoom(s, 'sickerstollen').ok, true);
  assert.equal(unlockRoom(s, 'quellgewoelbe').ok, true);
  // Sohle II schenkt eine 1894er Archiv-Flasche
  assert.ok(s.inventory.some((i) => i.goodId === 'fundjahrgang'));

  // Kühldom-Luke öffnen kühlt Hauptgewölbe spürbar ab
  const cClosed = computeRoomClimates(s);
  cycleMechanism(s, 'kuehldom_luke', 'open');
  const cCold = computeRoomClimates(s);
  assert.ok(cCold.hauptgewoelbe.temp < cClosed.hauptgewoelbe.temp - 1.5, 'Eis-Kühldom muss Hauptgewölbe kühlen');

  // Sickerwasser-Schleuse stauen erhöht Feuchte für Blauschimmel an der Felskluft
  cycleMechanism(s, 'sicker_schleuse', 'closed');
  cycleMechanism(s, 'wetterschacht', 'half');
  const cWet = computeRoomClimates(s);
  const fissure = getSlotClimate(s, 'ss_high', cWet);
  const blueFit = evaluateFit('blauschimmel', fissure);
  assert.ok(blueFit.score >= 80, `Felskluft muss für Blauschimmel gut passen, war ${blueFit.score}`);

  // Voller Jahreszeiten-Durchlauf (24 Tage = 4 Jahreszeiten -> Jahr 2)
  const wDay25 = getWeatherForDay(s.worldSeed, 25);
  assert.equal(wDay25.year, 2);
  assert.equal(wDay25.seasonId, 'fruehling');

  // Wandriss reparieren
  s.wallCrackActive = true;
  assert.equal(repairWallCrack(s).ok, true);
  assert.equal(s.wallCrackActive, false);

  // Eis nachfüllen
  s.iceBlocks = 2;
  assert.equal(refillIce(s).ok, true);
  assert.equal(s.iceBlocks, 6);
});

test('Speichern, Sicherungscode (Prüfsumme!) und Migration alter v1-Spielstände', () => {
  const s = createInitialState(777);
  s.taler = 142;
  s.reputation = 5;
  s.absoluteDay = 9;
  s.unlockedRooms.kuehldom = true;

  const code = encodeBackupCode(s);
  assert.ok(code.startsWith('TP2-'), 'Code muss mit TP2- beginnen');

  const decoded = decodeBackupCode(code);
  assert.equal(decoded.ok, true);
  assert.equal(decoded.state.taler, 142);
  assert.equal(decoded.state.reputation, 5);
  assert.equal(decoded.state.absoluteDay, 9);
  assert.equal(decoded.state.unlockedRooms.kuehldom, true);

  // Beschädigter Code wird über Prüfsumme abgewiesen
  const broken = code.slice(0, -2) + 'XX';
  const badRes = decodeBackupCode(broken);
  assert.equal(badRes.ok, false);

  // Echter alter v1-Spielstand (ohne schemaVersion 2 Felder: kein lanternDimmed, kein log auf Batch, kein wallCrackActive)
  const legacyV1Save = {
    schemaVersion: 1,
    worldSeed: 189407,
    absoluteDay: 4,
    phase: 'night',
    totalPhasesElapsed: 7,
    taler: 88,
    reputation: 3,
    iceBlocks: 2,
    unlockedRooms: { vorkeller: true, hauptgewoelbe: true },
    mechanisms: { wetterschacht: 'closed', eichentuer: 'closed' },
    inventory: [{ uid: 'old_1', goodId: 'rotbier' }],
    shelves: {
      hg_w1_low: {
        uid: 'old_2',
        goodId: 'bergkaese',
        phasesDone: 2,
        phasesNeeded: 4,
        qualitySum: 170,
        qualityCount: 2,
        currentQuality: 85,
        careDone: false,
        careNeeded: true,
        ready: false,
      },
    },
    tutorial: { active: false, step: 4, visitedMainVault: true },
    player: { x: -1.0, z: -6.0, yaw: 0.4, pitch: 0 },
  };

  const migrated = migrateSave(legacyV1Save);
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.taler, 88);
  assert.equal(migrated.lanternDimmed, false);
  assert.equal(migrated.wallCrackActive, false);
  assert.ok(Array.isArray(migrated.shelves.hg_w1_low.log), 'Migrierte alte Batches erhalten gültiges Log');
  assert.equal(typeof migrated.shelves.hg_w1_low.lastTemp, 'number');
  // Und lässt sich problemlos weiter simulieren!
  const adv = advancePhase(migrated);
  assert.ok(adv.outside);
});

test('Verkostungsnotizen, Aufmerksamkeits-Zähler, Jahres-Kellerprobe & Siegel im Sicherungscode', () => {
  const s = createInitialState(189407);
  s.tutorial.active = false;
  s.mechanisms.wetterschacht = 'closed';
  placeCarriedOrNewOnShelf(s, 'hg_w1_low', 0);

  // Vor Reife: nichts fällig
  assert.equal(getAttentionCounts(s).total, 0);

  // Nach 1 Phase: Tutorial-Rotbier ist reif -> readyCount = 1
  advancePhase(s);
  const attn1 = getAttentionCounts(s);
  assert.equal(attn1.readyCount, 1);
  assert.equal(attn1.total, 1);

  // Wandriss erhöht Zähler ebenfalls
  s.wallCrackActive = true;
  assert.equal(getAttentionCounts(s).total, 2);
  s.wallCrackActive = false;

  // Verkostung liefert individuelle Verkostungsnotiz in Ergebnis & Chronik
  const res = harvestBatch(s, 'hg_w1_low');
  assert.equal(res.ok, true);
  assert.ok(typeof res.tastingNote === 'string' && res.tastingNote.length > 20, 'Verkostungsnotiz muss erzeugt werden');
  assert.equal(res.chronicleEntry.tastingNote, res.tastingNote);

  // Jahreswechsel (Tag 24 Nacht -> Tag 25 Tag = Jahr 2) verleiht Jahres-Siegel!
  s.absoluteDay = 24;
  s.phase = 'night';
  const yearTurn = advancePhase(s);
  assert.ok(yearTurn.yearReport, 'Jahreswechsel muss yearReport auslösen');
  assert.equal(yearTurn.yearReport.year, 1);
  assert.equal(s.yearlySeals.length, 1);

  // Sicherungscode bewahrt yearlySeals vollständig
  const code = encodeBackupCode(s);
  const dec = decodeBackupCode(code);
  assert.equal(dec.ok, true);
  assert.equal(dec.state.yearlySeals.length, 1);
  assert.equal(dec.state.yearlySeals[0].sealTitle, yearTurn.yearReport.sealTitle);
});

test('3D-Begehbarkeit: Alle 4 Durchgänge sind lückenlos begehbar (0,05m-Schritte) und sperren im verschlossenen Zustand', () => {
  const s = createInitialState();

  // 1. Vorkeller -> Hauptgewölbe bei offener Eichentür: lückenlos von z=1.65 bis z=-8.0!
  for (let z = 1.65; z >= -8.0; z -= 0.05) {
    assert.equal(canStandAt(0, z, s), true, `Unsichtbare Wandkante im Hauptdurchgang bei z=${z.toFixed(2)}`);
  }

  // Bei geschlossener Eichentür muss Durchgang bei z=-3.3 blockieren
  s.mechanisms.eichentuer = 'closed';
  assert.equal(canStandAt(0, -3.3, s), false, 'Geschlossene Eichentür muss Durchgang sperren');
  s.mechanisms.eichentuer = 'open';

  // Verschlossene Kammern müssen sperren
  assert.equal(canStandAt(-4.3, -8.0, s), false, 'Verschlossener Kühldom muss sperren');
  assert.equal(canStandAt(4.3, -8.0, s), false, 'Verschlossener Sickerstollen muss sperren');
  assert.equal(canStandAt(0, -12.7, s), false, 'Verschlossene Sohle II muss sperren');

  // Alle Kammern freischalten -> lückenlos begehbar!
  s.unlockedRooms.kuehldom = true;
  s.unlockedRooms.sickerstollen = true;
  s.unlockedRooms.quellgewoelbe = true;

  for (let x = 0; x >= -7.0; x -= 0.05) {
    assert.equal(canStandAt(x, -8.0, s), true, `Lücke im Kühldom-Durchgang bei x=${x.toFixed(2)}`);
  }
  for (let x = 0; x <= 7.0; x += 0.05) {
    assert.equal(canStandAt(x, -8.0, s), true, `Lücke im Sickerstollen-Durchgang bei x=${x.toFixed(2)}`);
  }
  for (let z = -8.0; z >= -16.5; z -= 0.05) {
    assert.equal(canStandAt(0, z, s), true, `Lücke im Sohle-II-Durchgang bei z=${z.toFixed(2)}`);
  }
});


