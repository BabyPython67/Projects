// Reine, deterministische Spiel- und Klimasimulation für TAUPUNKT (ohne DOM/Three.js)
import {
  SEASONS,
  WEATHER_TYPES,
  ROOMS,
  SHELF_SLOTS,
  GOODS,
  QUALITY_GRADES,
  ORDER_TEMPLATES,
  CHALLENGES,
  MECHANISMS,
} from './data.js';
import { SAVE_SCHEMA_VERSION, GAME_VERSION } from './version.js';

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function round1(v) {
  return Math.round(v * 10) / 10;
}

// Reale Magnus-Formel für die Taupunkttemperatur (°C)
export function calcDewPoint(tempC, relHumPct) {
  const rh = clamp(relHumPct, 5, 100);
  const a = 17.27;
  const b = 237.7;
  const gamma = (a * tempC) / (b + tempC) + Math.log(rh / 100);
  return round1((b * gamma) / (a - gamma));
}

// Deterministischer Pseudo-Zufallszahlengenerator (Mulberry32) für reproduzierbare Wetter- & Auftragsfolgen
export function mulberry32(seed) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function getSeason(seasonIndex) {
  return SEASONS[((seasonIndex % SEASONS.length) + SEASONS.length) % SEASONS.length];
}

// Erzeugt eine stabile Wettervorhersage für einen absoluten Tag (ab Tag 1)
export function getWeatherForDay(worldSeed, absoluteDay) {
  const totalDaysPerYear = SEASONS.reduce((acc, s) => acc + s.days, 0);
  const dayInYear = (absoluteDay - 1) % totalDaysPerYear;
  let seasonIdx = 0;
  let dayInSeason = dayInYear;
  for (let i = 0; i < SEASONS.length; i++) {
    if (dayInSeason < SEASONS[i].days) {
      seasonIdx = i;
      break;
    }
    dayInSeason -= SEASONS[i].days;
  }
  const season = SEASONS[seasonIdx];

  // Tag 1 im Spiel ist fest ein schwüler Frühlingsnachmittag für den perfekten Taupunkt-Einstieg!
  if (absoluteDay === 1) {
    return {
      absoluteDay: 1,
      year: 1,
      seasonIndex: 0,
      seasonId: 'fruehling',
      seasonName: 'Frühling',
      dayInSeason: 1,
      weatherId: 'schwuel',
      weatherName: WEATHER_TYPES.schwuel.name,
      weatherTip: WEATHER_TYPES.schwuel.tip,
      dayTemp: 23,
      dayHum: 76,
      nightTemp: 9,
      nightHum: 56,
      wind: 0.35,
      rain: 0,
    };
  }
  // Tag 2 bringt klares, trockenes Wetter für ein schnelles Erfolgserlebnis mit Nachtlüftung
  if (absoluteDay === 2) {
    return {
      absoluteDay: 2,
      year: 1,
      seasonIndex: 0,
      seasonId: 'fruehling',
      seasonName: 'Frühling',
      dayInSeason: 2,
      weatherId: 'klar',
      weatherName: WEATHER_TYPES.klar.name,
      weatherTip: WEATHER_TYPES.klar.tip,
      dayTemp: 18,
      dayHum: 55,
      nightTemp: 7,
      nightHum: 52,
      wind: 0.45,
      rain: 0,
    };
  }

  const rng = mulberry32((worldSeed ^ (absoluteDay * 2654435761)) >>> 0);
  const roll = rng();
  let weatherId = 'mild';
  if (season.id === 'fruehling') {
    if (roll < 0.28) weatherId = 'klar';
    else if (roll < 0.56) weatherId = 'mild';
    else if (roll < 0.76) weatherId = 'regen';
    else if (roll < 0.90) weatherId = 'windig';
    else weatherId = 'schwuel';
  } else if (season.id === 'sommer') {
    if (roll < 0.42) weatherId = 'schwuel';
    else if (roll < 0.68) weatherId = 'klar';
    else if (roll < 0.86) weatherId = 'regen';
    else weatherId = 'windig';
  } else if (season.id === 'herbst') {
    if (roll < 0.34) weatherId = 'regen';
    else if (roll < 0.62) weatherId = 'mild';
    else if (roll < 0.84) weatherId = 'windig';
    else weatherId = 'klar';
  } else {
    // Winter
    if (roll < 0.48) weatherId = 'frost';
    else if (roll < 0.76) weatherId = 'klar';
    else if (roll < 0.90) weatherId = 'windig';
    else weatherId = 'mild';
  }

  const w = WEATHER_TYPES[weatherId];
  const jitterT = Math.round((rng() - 0.5) * 3);
  const jitterH = Math.round((rng() - 0.5) * 8);

  const dayTemp = round1(season.baseDayTemp + w.tempMod + jitterT);
  const nightTemp = round1(season.baseNightTemp + Math.round(w.tempMod * 0.6) + Math.round(jitterT * 0.5));
  const dayHum = clamp(Math.round(season.baseHum + w.humMod + jitterH), 34, 96);
  const nightHum = clamp(Math.round(dayHum - (weatherId === 'regen' ? 4 : 12)), 38, 95);
  const year = Math.floor((absoluteDay - 1) / totalDaysPerYear) + 1;

  return {
    absoluteDay,
    year,
    seasonIndex: seasonIdx,
    seasonId: season.id,
    seasonName: season.name,
    dayInSeason: dayInSeason + 1,
    weatherId,
    weatherName: w.name,
    weatherTip: w.tip,
    dayTemp,
    dayHum,
    nightTemp,
    nightHum,
    wind: w.wind,
    rain: w.rain,
  };
}

export function getOutsideConditions(state) {
  const forecast = getWeatherForDay(state.worldSeed, state.absoluteDay);
  const isDay = state.phase === 'day';
  const temp = isDay ? forecast.dayTemp : forecast.nightTemp;
  const hum = isDay ? forecast.dayHum : forecast.nightHum;
  const dewPoint = calcDewPoint(temp, hum);
  return {
    ...forecast,
    phase: state.phase,
    phaseLabel: isDay ? 'Tag' : 'Nacht',
    temp,
    hum,
    dewPoint,
  };
}

// Berechnet das reale gekoppelte Mikroklima aller 5 Kammern aus den aktuellen Hebeln & Außenluft
export function computeRoomClimates(state) {
  const outside = getOutsideConditions(state);
  const season = getSeason(outside.seasonIndex);
  const wallBase = season.earthTemp;

  const ventFactor =
    state.mechanisms.wetterschacht === 'open'
      ? 1.0
      : state.mechanisms.wetterschacht === 'half'
        ? 0.48
        : 0.06;
  const doorOpen = state.mechanisms.eichentuer === 'open';
  const doorFactor = doorOpen ? 0.72 : 0.10;

  const hasKuehldom = !!state.unlockedRooms.kuehldom;
  const hasSicker = !!state.unlockedRooms.sickerstollen;
  const iceActive = hasKuehldom && state.iceBlocks > 0;
  const iceFactor = !iceActive
    ? 0
    : state.mechanisms.kuehldom_luke === 'open'
      ? 1.0
      : state.mechanisms.kuehldom_luke === 'half'
        ? 0.52
        : 0.12;

  const sluiceState = state.mechanisms.sicker_schleuse;
  const rainBoost = outside.rain ? 7 : 0;
  const sluiceWetness = !hasSicker
    ? 0.25
    : sluiceState === 'closed'
      ? 1.0
      : sluiceState === 'half'
        ? 0.58
        : 0.18;

  // 1) Vorkeller: nah an Außenluft und Treppenschacht
  const vkWallTemp = round1(wallBase + 2.4);
  const vkOutsideWeight = 0.16 + ventFactor * 0.56;
  let vkTemp = vkWallTemp * (1 - vkOutsideWeight) + outside.temp * vkOutsideWeight;
  let vkHum = 64 * (1 - vkOutsideWeight) + outside.hum * vkOutsideWeight;
  // Kondensation (Taupunkt-Falle!), wenn warme feuchte Außenluft durch offenen Schacht auf kühlen Stein trifft
  let vkCondensation = false;
  if (ventFactor >= 0.45 && outside.dewPoint > vkWallTemp + 0.6) {
    vkCondensation = true;
    const excess = clamp((outside.dewPoint - vkWallTemp) * 3.1 * ventFactor, 6, 30);
    vkHum = clamp(vkHum + excess, 45, 99);
  }
  // Trockene Nachtlüftung senkt Feuchte spürbar
  if (ventFactor >= 0.45 && outside.dewPoint <= vkWallTemp - 1.0 && outside.hum < 70) {
    vkHum = clamp(vkHum - 7 * ventFactor, 38, 98);
  }
  const vkAirflow = clamp(0.08 + ventFactor * (0.45 + outside.wind * 0.45), 0.04, 1.0);

  // 2) Kühldom: Kälteschacht mit Eisblöcken
  const kdBaseTemp = iceActive ? 2.6 + (1 - iceFactor) * 1.4 : wallBase - 0.8;
  let kdTemp = kdBaseTemp + (doorOpen ? (vkTemp - kdBaseTemp) * 0.06 : 0);
  let kdHum = iceActive ? 83 + (outside.rain ? 3 : 0) : 78;
  let kdCondensation = false;
  if (vkCondensation && doorOpen && iceFactor > 0.3) {
    kdCondensation = true;
    kdHum = clamp(kdHum + 11, 50, 98);
  }
  const kdAirflow = clamp(0.08 + iceFactor * 0.32 + (doorOpen ? vkAirflow * 0.18 : 0), 0.05, 0.85);

  // 3) Sickerstollen: Quellrinne & natürliche Felsklüfte (Fleurines)
  const ssWallTemp = round1(wallBase - 0.3);
  let ssTemp = ssWallTemp - sluiceWetness * 0.9 + (outside.temp - ssWallTemp) * (0.06 + ventFactor * 0.08);
  let ssHum = 71 + sluiceWetness * 23 + rainBoost * 0.55;
  const ssAirflow = clamp(0.18 + ventFactor * 0.42 + outside.wind * 0.22 + (doorOpen ? 0.12 : 0.02), 0.10, 1.0);
  const ssCondensation = ssHum >= 97 || (vkCondensation && doorOpen && ventFactor > 0.8);

  // 4) Hauptgewölbe: Herzstück, gekoppelt an Vorkeller (Eichentür), Kühldom (Luke) und Sickerstollen
  const hgWallTemp = wallBase;
  let hgTemp =
    hgWallTemp * 0.55 +
    vkTemp * (0.28 * doorFactor) +
    hgWallTemp * (0.28 * (1 - doorFactor)) +
    (hasKuehldom ? (kdTemp - hgWallTemp) * (0.48 * iceFactor) : 0) +
    (hasSicker ? (ssTemp - hgWallTemp) * 0.12 : 0) +
    (outside.temp - hgWallTemp) * (ventFactor * doorFactor * 0.18);

  let hgHum =
    73 +
    (vkHum - 73) * (0.46 * doorFactor) +
    (hasSicker ? (ssHum - 76) * 0.26 : 0) +
    rainBoost * 0.35 +
    (state.stoneDampness || 0) * 1.4;

  let hgCondensation = false;
  if (ventFactor >= 0.45 && doorOpen && outside.dewPoint > hgWallTemp + 1.2) {
    hgCondensation = true;
    const excess = clamp((outside.dewPoint - hgWallTemp) * 2.5 * ventFactor, 6, 24);
    hgHum = clamp(hgHum + excess, 45, 99);
  }
  // Trockene Nachtlüftung bei offener Tür + offener Klappe trocknet auch das Hauptgewölbe sauber ab
  if (ventFactor >= 0.45 && doorOpen && outside.dewPoint < hgWallTemp - 1.0 && outside.hum < 68) {
    hgHum = clamp(hgHum - 9 * ventFactor, 45, 98);
  }
  const hgAirflow = clamp(
    0.06 + (doorOpen ? vkAirflow * 0.58 : 0.04) + iceFactor * 0.16 + (hasSicker ? 0.08 : 0),
    0.04,
    0.95
  );

  // 5) Sohle II: Quellgewölbe — tief erdgepuffert, sehr ruhig, leicht feucht
  const qgTemp = round1(9.6 + (wallBase - 9.0) * 0.35 + (hgTemp - 9.5) * 0.08);
  const qgHum = clamp(round1(88 + (hasSicker ? (sluiceWetness - 0.5) * 6 : 0) + (outside.rain ? 2 : 0)), 76, 96);
  const qgAirflow = clamp(round1(0.08 + hgAirflow * 0.14), 0.05, 0.32);

  return {
    vorkeller: {
      temp: round1(vkTemp),
      hum: clamp(Math.round(vkHum), 35, 99),
      airflow: round1(vkAirflow),
      condensation: vkCondensation,
      wallTemp: vkWallTemp,
      dewPoint: calcDewPoint(vkTemp, vkHum),
    },
    hauptgewoelbe: {
      temp: round1(hgTemp),
      hum: clamp(Math.round(hgHum), 40, 99),
      airflow: round1(hgAirflow),
      condensation: hgCondensation,
      wallTemp: hgWallTemp,
      dewPoint: calcDewPoint(hgTemp, hgHum),
    },
    kuehldom: {
      temp: round1(kdTemp),
      hum: clamp(Math.round(kdHum), 45, 98),
      airflow: round1(kdAirflow),
      condensation: kdCondensation,
      wallTemp: round1(kdBaseTemp),
      dewPoint: calcDewPoint(kdTemp, kdHum),
    },
    sickerstollen: {
      temp: round1(ssTemp),
      hum: clamp(Math.round(ssHum), 50, 99),
      airflow: round1(ssAirflow),
      condensation: ssCondensation,
      wallTemp: ssWallTemp,
      dewPoint: calcDewPoint(ssTemp, ssHum),
    },
    quellgewoelbe: {
      temp: round1(qgTemp),
      hum: clamp(Math.round(qgHum), 70, 98),
      airflow: round1(qgAirflow),
      condensation: false,
      wallTemp: 9.5,
      dewPoint: calcDewPoint(qgTemp, qgHum),
    },
  };
}

// Exaktes Mikroklima für einen einzelnen Regalplatz (inkl. Höhenschichtung unten/oben!)
export function getSlotClimate(state, slotId, cachedClimates = null) {
  const slot = SHELF_SLOTS.find((s) => s.id === slotId);
  if (!slot) return null;
  const climates = cachedClimates || computeRoomClimates(state);
  const rc = climates[slot.room];
  if (!rc) return null;

  const isLower = slot.tier === 'unten';
  let temp = rc.temp + (isLower ? -1.1 : 1.5);
  let hum = rc.hum + (isLower ? 4 : -6);
  let airflow = rc.airflow;

  // Sonderzonen mit echtem Raumcharakter:
  if (slot.id === 'ss_high') {
    // Felskluft im Sickerstollen: spürbarer Bergwind (Fleurine) für Blauschimmel
    airflow = clamp(airflow + 0.26, 0.25, 1.0);
    hum = clamp(hum + 5, 55, 98);
    temp -= 0.8;
  } else if (slot.id === 'kd_low') {
    // Eissockel im Kühldom: direkt in der kalten Fallluft
    temp -= 0.6;
  } else if (slot.id === 'qg_low' || slot.id === 'qg_high') {
    // Quellgewölbe Sohle II ist gleichmäßig gedämpft
    temp = rc.temp + (isLower ? -0.3 : 0.4);
    hum = rc.hum + (isLower ? 2 : -3);
  }

  return {
    temp: round1(temp),
    hum: clamp(Math.round(hum), 32, 99),
    airflow: round1(clamp(airflow, 0.04, 1.0)),
    condensation: rc.condensation,
    tier: slot.tier,
    room: slot.room,
  };
}

// Bewertet, wie gut ein bestimmtes Gut gerade an diesem Regalplatz reift
export function evaluateFit(goodId, slotClimate, lanternDimmed = false) {
  const good = GOODS[goodId];
  if (!good || !slotClimate) {
    return { status: 'ok', score: 70, issues: [] };
  }
  const issues = [];
  let penalty = 0;

  // Temperatur
  const [tMin, tMax] = good.idealTemp;
  if (slotClimate.temp < tMin) {
    const diff = tMin - slotClimate.temp;
    penalty += Math.min(42, diff * 7.5);
    issues.push(`Zu kalt (${slotClimate.temp.toFixed(1)} °C, ideal ${tMin}–${tMax} °C)`);
  } else if (slotClimate.temp > tMax) {
    const diff = slotClimate.temp - tMax;
    penalty += Math.min(45, diff * 8.0);
    issues.push(`Zu warm (${slotClimate.temp.toFixed(1)} °C, ideal ${tMin}–${tMax} °C)`);
  }

  // Luftfeuchte
  const [hMin, hMax] = good.idealHum;
  if (slotClimate.hum < hMin) {
    const diff = hMin - slotClimate.hum;
    penalty += Math.min(34, diff * 1.4);
    issues.push(`Zu trocken (${slotClimate.hum} %, ideal ${hMin}–${hMax} %)`);
  } else if (slotClimate.hum > hMax) {
    const diff = slotClimate.hum - hMax;
    penalty += Math.min(36, diff * 1.6);
    issues.push(`Zu feucht (${slotClimate.hum} %, ideal ${hMin}–${hMax} %)`);
  }

  // Zugluft
  const [aMin, aMax] = good.idealAirflow;
  if (slotClimate.airflow < aMin) {
    const diff = aMin - slotClimate.airflow;
    penalty += Math.min(26, diff * 48);
    issues.push('Zu wenig Zugluft');
  } else if (slotClimate.airflow > aMax) {
    const diff = slotClimate.airflow - aMax;
    penalty += Math.min(26, diff * 44);
    issues.push('Zu starker Luftzug');
  }

  // Taupunkt-Kondensation
  if (good.hatesCondensation && slotClimate.condensation) {
    penalty += 24;
    issues.push('Taupunkt unterschritten (Kondenswasser)');
  }

  // Gedimmtes Licht Bonus für Schimmer-Myzel
  let bonus = 0;
  if (good.prefersDimLantern && lanternDimmed) {
    bonus += 6;
  }

  const score = clamp(Math.round(100 - penalty + bonus), 10, 100);
  const status = score >= 85 ? 'ideal' : score >= 62 ? 'ok' : 'warn';
  return { status, score, issues };
}

export function getGradeForScore(score) {
  let picked = QUALITY_GRADES[0];
  for (const g of QUALITY_GRADES) {
    if (score >= g.minScore) picked = g;
  }
  return picked;
}

export function gradeRank(gradeId) {
  return QUALITY_GRADES.findIndex((g) => g.id === gradeId);
}

// Erzeugt frische Stadt-Aufträge passend zu freigeschalteten Kammern
export function generateOrders(state, count = 3) {
  const existingTemplates = new Set(state.orders.map((o) => o.templateId));
  const eligible = ORDER_TEMPLATES.filter(
    (tpl) => state.unlockedRooms[tpl.requiresRoom] && !existingTemplates.has(tpl.id)
  );
  const rng = mulberry32((state.worldSeed + state.absoluteDay * 977 + state.stats.harvested * 131) >>> 0);
  const pool = [...eligible];
  const added = [];

  // Erster Auftrag im neuen Spiel ist immer die Wirtin mit Rotbier!
  if (state.absoluteDay === 1 && state.orders.length === 0) {
    const first = ORDER_TEMPLATES.find((t) => t.id === 'ord_wirtin_rotbier');
    if (first) {
      added.push(makeOrderInstance(first, state.totalPhasesElapsed, 1));
    }
    const second = ORDER_TEMPLATES.find((t) => t.id === 'ord_baecker_sauerteig');
    if (second) {
      added.push(makeOrderInstance(second, state.totalPhasesElapsed, 2));
    }
    return added;
  }

  while (state.orders.length + added.length < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    const tpl = pool.splice(idx, 1)[0];
    added.push(makeOrderInstance(tpl, state.totalPhasesElapsed, state.nextOrderUid + added.length));
  }
  return added;
}

function makeOrderInstance(tpl, currentPhases, uid) {
  return {
    uid: `ord_${uid}`,
    templateId: tpl.id,
    client: tpl.client,
    goodId: tpl.goodId,
    minGrade: tpl.minGrade,
    bonusTaler: tpl.bonusTaler,
    repReward: tpl.repReward,
    expiresAtPhase: currentPhases + tpl.deadlinePhases,
    note: tpl.note,
  };
}

export function createInitialState(seed = 189407) {
  const state = {
    schemaVersion: SAVE_SCHEMA_VERSION,
    gameVersion: GAME_VERSION,
    worldSeed: seed,
    absoluteDay: 1,
    phase: 'day', // 'day' | 'night'
    totalPhasesElapsed: 0,
    taler: 32,
    reputation: 0,
    iceBlocks: 3,
    lanternDimmed: false,
    stoneDampness: 0,
    wallCrackActive: false,
    unlockedRooms: {
      vorkeller: true,
      hauptgewoelbe: true,
      kuehldom: false,
      sickerstollen: false,
      quellgewoelbe: false,
    },
    mechanisms: {
      wetterschacht: 'open', // Absichtlich offen am schwülen Tag 1 -> sofortige Taupunkt-Demonstration!
      eichentuer: 'open',
      kuehldom_luke: 'closed',
      sicker_schleuse: 'half',
    },
    // Inventar an noch nicht eingelagerten Gütern (Start: 1 Tutorial-Rotbier-Fass!)
    inventory: [
      {
        uid: 'batch_tut_1',
        goodId: 'rotbier',
        isTutorialBatch: true,
      },
    ],
    // Belegte Regalplätze: slotId -> batch object
    shelves: {},
    orders: [],
    nextOrderUid: 10,
    nextBatchUid: 10,
    chronicle: [],
    yearlySeals: [],
    recentNotices: [
      'Willkommen im Felsenkeller. Draußen ist es schwülwarm — der offene Wetterschacht lässt feuchte Luft herein.',
    ],
    tutorial: {
      active: true,
      step: 0, // 0: walk_to_vault, 1: place_barrel, 2: close_vent, 3: advance_and_harvest, 4: done
      visitedMainVault: false,
    },
    player: {
      x: 0.0,
      z: 1.65,
      yaw: 0, // Blickt direkt nach Norden (-Z) durch den Sandsteinbogen ins Hauptgewölbe!
      pitch: -0.04,
    },
    stats: {
      harvested: 0,
      ordersFulfilled: 0,
      maxTempSplit: 0,
      cleanNightVents: 0,
      heatwavesMastered: 0,
      dewWarningsTriggered: 0,
      cracksRepaired: 0,
      iceHarvestedFree: 0,
      salvaged: 0,
    },
  };

  state.orders = generateOrders(state, 2);
  return state;
}

// Prüft und aktualisiert die 4 geführten Einstiegsschritte
export function updateTutorialProgress(state) {
  if (!state.tutorial || !state.tutorial.active) return;

  const hasRotbierInMain = Object.entries(state.shelves).some(([slotId, b]) => {
    const slot = SHELF_SLOTS.find((s) => s.id === slotId);
    return slot && slot.room === 'hauptgewoelbe' && b && b.goodId === 'rotbier';
  });

  if (state.tutorial.step === 0) {
    if (state.tutorial.visitedMainVault || hasRotbierInMain) {
      state.tutorial.step = 1;
    }
  }
  if (state.tutorial.step === 1) {
    if (hasRotbierInMain) {
      state.tutorial.step = 2;
    }
  }
  if (state.tutorial.step === 2) {
    if (state.mechanisms.wetterschacht === 'closed') {
      state.tutorial.step = 3;
    }
  }
  if (state.tutorial.step === 3) {
    if (state.stats.harvested >= 1) {
      state.tutorial.step = 4;
      state.tutorial.active = false;
    }
  }
}

export function getTutorialHint(state) {
  if (!state.tutorial || !state.tutorial.active) return null;
  switch (state.tutorial.step) {
    case 0:
      return {
        step: 1,
        total: 4,
        title: 'Den Keller betreten',
        text: 'Sieh dich um und geh durch den Bogen geradeaus ins Hauptgewölbe.',
        target: { x: 0, z: -5.4 },
      };
    case 1:
      return {
        step: 2,
        total: 4,
        title: 'Erstes Fass einlagern',
        text: 'Tippe auf einen unteren Regalplatz im Hauptgewölbe und stelle dein Rotbier-Fass ab.',
        target: { x: -3.1, z: -5.4 },
      };
    case 2:
      return {
        step: 3,
        total: 4,
        title: 'Taupunkt stoppen',
        text: 'Draußen ist es schwül — die Wände beschlagen! Geh zurück in den Vorkeller und schließe die Wetterschacht-Klappe rechts.',
        target: { x: 2.85, z: -0.4 },
      };
    case 3: {
      const readyEntry = Object.entries(state.shelves).find(([, b]) => b && b.ready);
      if (readyEntry) {
        const slot = SHELF_SLOTS.find((s) => s.id === readyEntry[0]);
        return {
          step: 4,
          total: 4,
          title: 'Erste Ernte prüfen',
          text: 'Dein Rotbier ist gereift! Geh ins Hauptgewölbe und verkoste das Fass.',
          target: slot ? { x: slot.pos.x, z: slot.pos.z } : { x: -3.1, z: -5.4 },
        };
      }
      return {
        step: 4,
        total: 4,
        title: 'Reifen lassen',
        text: 'Die Luft klärt sich. Tippe unten rechts auf „Nacht einläuten“ (oder an der Kellerglocke), um eine Phase weiterzuschalten.',
        target: { x: -1.1, z: 2.3 },
      };
    }
    default:
      return null;
  }
}

export function markPlayerPosition(state, x, z, yaw, pitch) {
  state.player.x = round1(x);
  state.player.z = round1(z);
  state.player.yaw = Math.round(yaw * 1000) / 1000;
  state.player.pitch = Math.round(pitch * 1000) / 1000;
  if (z < -3.6 && state.tutorial && !state.tutorial.visitedMainVault) {
    state.tutorial.visitedMainVault = true;
    updateTutorialProgress(state);
  }
}

export function detectRoomAt(x, z) {
  for (const r of Object.values(ROOMS)) {
    const b = r.bounds;
    if (x >= b.minX - 0.3 && x <= b.maxX + 0.3 && z >= b.minZ - 0.3 && z <= b.maxZ + 0.3) {
      return r.id;
    }
  }
  return z < -3.3 ? 'hauptgewoelbe' : 'vorkeller';
}

// Kollisionsprüfung gegen Wände, verschlossene Türen/Kammern und Regale (überlappende Durchgänge ohne unsichtbare Kanten!)
export function canStandAt(x, z, state) {
  const r = 0.42;
  const insideRect = (b) => x >= b.minX + r && x <= b.maxX - r && z >= b.minZ + r && z <= b.maxZ - r;

  // 1. Vorkeller (x: -2.98..2.98, z: -2.73..1.93)
  const inVK = insideRect({ minX: -3.4, maxX: 3.4, minZ: -3.15, maxZ: 2.35 });
  // 2. Hauptgewölbe (x: -3.73..3.73, z: -12.13..-3.87)
  const inHG = insideRect({ minX: -4.15, maxX: 4.15, minZ: -12.55, maxZ: -3.45 });
  // Durchgang Vorkeller <-> Hauptgewölbe (überlappt beide Räume sauber über z = -4.05..-2.55!)
  const inPortalMain =
    state.mechanisms.eichentuer === 'open' &&
    Math.abs(x) <= 0.86 &&
    z >= -4.05 &&
    z <= -2.55;

  // 3. Kühldom (x: -9.33..-4.87) & Durchgang (überlappt x = -5.05..-3.55!)
  const inKD =
    state.unlockedRooms.kuehldom &&
    insideRect({ minX: -9.75, maxX: -4.45, minZ: -10.75, maxZ: -5.25 });
  const inPortalKD =
    state.unlockedRooms.kuehldom &&
    x >= -5.05 &&
    x <= -3.55 &&
    Math.abs(z - -8.0) <= 0.86;

  // 4. Sickerstollen (x: 4.87..9.73) & Durchgang (überlappt x = 3.55..5.05!)
  const inSS =
    state.unlockedRooms.sickerstollen &&
    insideRect({ minX: 4.45, maxX: 10.15, minZ: -10.75, maxZ: -5.25 });
  const inPortalSS =
    state.unlockedRooms.sickerstollen &&
    x >= 3.55 &&
    x <= 5.05 &&
    Math.abs(z - -8.0) <= 0.86;

  // 5. Sohle II · Quellgewölbe (z: -19.73..-13.27) & Durchgang (überlappt z = -13.45..-11.95!)
  const inQG =
    state.unlockedRooms.quellgewoelbe &&
    insideRect({ minX: -3.55, maxX: 3.55, minZ: -20.15, maxZ: -12.85 });
  const inPortalQG =
    state.unlockedRooms.quellgewoelbe &&
    Math.abs(x) <= 0.86 &&
    z >= -13.45 &&
    z <= -11.95;

  if (!(inVK || inHG || inPortalMain || inKD || inPortalKD || inSS || inPortalSS || inQG || inPortalQG)) {
    return false;
  }

  // Regale nicht durchlaufen (kompakte Kollisionskästen)
  const rackObstacles = [
    { x: -2.65, z: -0.6, hw: 0.55, hd: 0.75 },
    { x: -3.35, z: -5.4, hw: 0.55, hd: 0.75 },
    { x: 3.35, z: -5.4, hw: 0.55, hd: 0.75 },
    { x: -2.4, z: -11.4, hw: 0.75, hd: 0.55 },
    { x: 2.4, z: -11.4, hw: 0.75, hd: 0.55 },
    { x: -8.6, z: -6.5, hw: 0.55, hd: 0.75 },
    { x: -8.6, z: -9.3, hw: 0.55, hd: 0.75 },
    { x: 9.0, z: -6.5, hw: 0.55, hd: 0.75 },
    { x: 9.0, z: -9.3, hw: 0.55, hd: 0.75 },
    { x: -2.4, z: -17.6, hw: 0.55, hd: 0.75 },
    { x: 2.4, z: -17.6, hw: 0.55, hd: 0.75 },
  ];
  for (const o of rackObstacles) {
    if (Math.abs(x - o.x) < o.hw + 0.34 && Math.abs(z - o.z) < o.hd + 0.34) {
      return false;
    }
  }
  return true;
}

// Hebel / Mechanismen umschalten
export function cycleMechanism(state, mechId, explicitState = null) {
  const def = MECHANISMS[mechId];
  if (!def || !def.states) return { ok: false, reason: 'Unbekannter Mechanismus' };
  if (mechId === 'kuehldom_luke' && !state.unlockedRooms.kuehldom) {
    return { ok: false, reason: 'Kühldom noch nicht freigeschaltet' };
  }
  if (mechId === 'sicker_schleuse' && !state.unlockedRooms.sickerstollen) {
    return { ok: false, reason: 'Sickerstollen noch nicht freigeschaltet' };
  }

  const current = state.mechanisms[mechId];
  let next;
  if (explicitState && def.states.includes(explicitState)) {
    next = explicitState;
  } else {
    const idx = def.states.indexOf(current);
    next = def.states[(idx + 1) % def.states.length];
  }
  state.mechanisms[mechId] = next;
  updateTutorialProgress(state);

  const climates = computeRoomClimates(state);
  const label = def.stateLabels[next];
  return {
    ok: true,
    mechId,
    newState: next,
    label,
    climates,
    message: `${def.name}: ${label}`,
  };
}

// Gut aus Markt einkaufen (oder bei leerem Konto kostenloses Leih-Fass erhalten -> nie Sackgasse!)
export function buyGood(state, goodId) {
  const good = GOODS[goodId];
  if (!good) return { ok: false, reason: 'Unbekanntes Gut' };
  if (!state.unlockedRooms[good.unlockRoom]) {
    return { ok: false, reason: `Benötigt erst: ${ROOMS[good.unlockRoom].name}` };
  }
  if (state.inventory.length >= 6) {
    return { ok: false, reason: 'Tragekorb ist voll (max. 6 Güter) — erst einlagern.' };
  }

  const isFreeBailout =
    goodId === 'rotbier' &&
    state.taler < good.cost &&
    state.inventory.length === 0 &&
    Object.keys(state.shelves).length === 0;

  const price = isFreeBailout ? 0 : good.cost;
  if (state.taler < price) {
    return { ok: false, reason: `Nicht genug Taler (${good.cost} nötig).` };
  }

  state.taler -= price;
  const uid = `batch_${state.nextBatchUid++}`;
  state.inventory.push({ uid, goodId, isTutorialBatch: false });

  return {
    ok: true,
    uid,
    price,
    isFreeBailout,
    message: isFreeBailout
      ? `Leih-Fass ${good.shortName} vom Altstadthof erhalten (0 Taler).`
      : `${good.shortName} eingekauft (-${price} Taler).`,
  };
}

// Gut aus dem Inventar auf einen freien 3D-Regalplatz stellen
export function placeGoodOnShelf(state, slotId, inventoryIndex = 0) {
  const slot = SHELF_SLOTS.find((s) => s.id === slotId);
  if (!slot) return { ok: false, reason: 'Unbekannter Regalplatz' };
  if (!state.unlockedRooms[slot.unlockedRoom]) {
    return { ok: false, reason: 'Kammer noch nicht freigeschaltet' };
  }
  if (state.shelves[slotId]) {
    return { ok: false, reason: 'Dieser Platz ist bereits belegt.' };
  }
  if (inventoryIndex < 0 || inventoryIndex >= state.inventory.length) {
    return { ok: false, reason: 'Kein passendes Gut im Tragekorb.' };
  }

  const item = state.inventory.splice(inventoryIndex, 1)[0];
  const good = GOODS[item.goodId];
  const sc = getSlotClimate(state, slotId);

  const phasesNeeded = item.isTutorialBatch ? 1 : good.phasesNeeded;
  state.shelves[slotId] = {
    uid: item.uid,
    goodId: item.goodId,
    isTutorialBatch: !!item.isTutorialBatch,
    phasesDone: 0,
    phasesNeeded,
    qualitySum: 0,
    qualityCount: 0,
    currentQuality: 92,
    careDone: !!item.isTutorialBatch, // Tutorial-Fass braucht keine Zwischenpflege
    careNeeded: false,
    lastTemp: sc.temp,
    ready: false,
    placedDay: state.absoluteDay,
    log: [`Tag ${state.absoluteDay}: Eingelagert (${sc.temp.toFixed(1)} °C, ${sc.hum} % rF).`],
  };

  updateTutorialProgress(state);
  return {
    ok: true,
    slotId,
    batch: state.shelves[slotId],
    message: `${good.shortName} auf „${slot.label}“ abgestellt.`,
  };
}

// Gut zwischen Regalplätzen versetzen (so kann man auf Wetterumschwünge reagieren!)
export function moveGoodToInventory(state, slotId) {
  const batch = state.shelves[slotId];
  if (!batch) return { ok: false, reason: 'Kein Gut auf diesem Platz.' };
  if (batch.ready) return { ok: false, reason: 'Bereits gereift — direkt prüfen & entnehmen!' };
  if (state.inventory.length >= 6) return { ok: false, reason: 'Tragekorb ist voll.' };
  delete state.shelves[slotId];
  // Fortschritt bleibt beim Umsetzen erhalten!
  state.inventory.push({
    uid: batch.uid,
    goodId: batch.goodId,
    isTutorialBatch: batch.isTutorialBatch,
    carriedBatch: batch,
  });
  return {
    ok: true,
    message: `${GOODS[batch.goodId].shortName} aufgenommen — du kannst es jetzt in eine bessere Klimazone umsetzen.`,
  };
}

// Verbesserte Platzierung, die auch umgesetzte Batches mit bestehendem Reifefortschritt wieder abstellt
export function placeCarriedOrNewOnShelf(state, slotId, inventoryIndex = 0) {
  const item = state.inventory[inventoryIndex];
  if (item && item.carriedBatch) {
    const slot = SHELF_SLOTS.find((s) => s.id === slotId);
    if (!slot || !state.unlockedRooms[slot.unlockedRoom] || state.shelves[slotId]) {
      return { ok: false, reason: 'Platz nicht verfügbar.' };
    }
    state.inventory.splice(inventoryIndex, 1);
    const sc = getSlotClimate(state, slotId);
    const batch = item.carriedBatch;
    batch.lastTemp = sc.temp;
    batch.log.push(`Tag ${state.absoluteDay}: Umgesetzt nach ${slot.label} (${sc.temp.toFixed(1)} °C).`);
    state.shelves[slotId] = batch;
    updateTutorialProgress(state);
    return { ok: true, slotId, batch, message: `${GOODS[batch.goodId].shortName} umgesetzt.` };
  }
  return placeGoodOnShelf(state, slotId, inventoryIndex);
}

// Zwischenpflege direkt am 3D-Objekt (Wenden, Pikieren, Spund prüfen, etc.)
export function careForBatch(state, slotId) {
  const batch = state.shelves[slotId];
  if (!batch) return { ok: false, reason: 'Kein Gut vorhanden.' };
  const good = GOODS[batch.goodId];
  if (batch.careDone) return { ok: false, reason: 'Pflege bereits erledigt.' };

  batch.careDone = true;
  batch.careNeeded = false;
  batch.qualitySum += 100;
  batch.qualityCount += 1;
  batch.currentQuality = clamp(Math.round(batch.qualitySum / batch.qualityCount) + 6, 15, 100);
  batch.log.push(`Tag ${state.absoluteDay}: ${good.careAction.verb} (+Qualitätsbonus).`);

  return {
    ok: true,
    message: `${good.shortName}: ${good.careAction.verb}! Qualität spürbar verbessert.`,
  };
}

// Sinnliche, aus der realen Reifegeschichte abgeleitete Verkostungsnotiz
export function buildTastingNote(goodId, score, log) {
  const joined = (log || []).join(' ');
  const hadDew = joined.includes('Taupunkt');
  const hadWarm = joined.includes('Zu warm');
  const hadDry = joined.includes('Zu trocken');
  const hadShock = joined.includes('Temperaturschock');

  if (score >= 92) {
    const notes = {
      rotbier: 'Tiefes Rubinrot, feinporiger Schaum, röstmalzig und glasklar — kein Hauch von Wärmestich.',
      bergkaese: 'Geschmeidige, bernsteingoldene Naturrinde, nussig-würziger Teig mit feinen Reifekristallen.',
      essigmutter: 'Kräftige, samtige Säure und lebendiger Hefeduft — perfekt in milder Vorkellerluft gereift.',
      winteraepfel: 'Prall, knackig und frisch wie am ersten Frostmorgen aus dem kalten Eisschacht.',
      blauschimmel: 'Saftiger Teig mit fein verzweigten blauen Adern aus dem steten Bergwind der Felskluft.',
      schimmermyzel: 'Zartes smaragdgrünes Glimmen auf feuchtem Eichenholz — nur in tiefer Stille gewachsen.',
      fundjahrgang: 'Ungetrübter 1894er-Schatz mit festem Wachssiegel und vollkommen ruhigem Bodensatz.',
    };
    return notes[goodId] || 'Makellos gereift — ein echtes Zeugnis kluger Kellerführung.';
  }
  if (score >= 78) {
    return 'Ausgewogen und sauber gereift mit deutlich erkennbarer Handschrift des Gewölbes.';
  }
  if (hadDew) {
    return 'Kondensfeuchte am Stein hat die Oberfläche belastet — beim nächsten Mal bei Schwüle die Klappe rechtzeitig schließen.';
  }
  if (hadShock) {
    return 'Ein plötzlicher Temperatursprung hat den alten Jahrgang getrübt — tiefe, ruhige Kammern schützen ihn besser.';
  }
  if (hadWarm) {
    return 'Zu hohe Wärme hat die Reifung übereilt — ein tieferer Platz oder der Kühldom hält den Takt ruhig.';
  }
  if (hadDry) {
    return 'Trockene Luft hat Rinde und Aroma ausgedörrt — ein unteres Regal oder gestautes Sickerwasser bewahrt die Feuchte.';
  }
  return 'Solide Hausware mit Luft nach oben — prüfe das Kellerprotokoll für die nächste Charge.';
}

// Gereiftes Gut verkosten, bewerten, Aufträge prüfen & Chronik fortschreiben
export function harvestBatch(state, slotId) {
  const batch = state.shelves[slotId];
  if (!batch) return { ok: false, reason: 'Kein Gut vorhanden.' };
  if (!batch.ready) return { ok: false, reason: 'Noch nicht vollständig gereift.' };

  const good = GOODS[batch.goodId];
  let finalScore = batch.currentQuality;
  if (!batch.careDone) {
    finalScore = clamp(finalScore - 14, 15, 100);
    batch.log.push('Zwischenpflege ausgelassen (-14 Punkte).');
  }
  if (batch.isTutorialBatch) {
    finalScore = Math.max(finalScore, state.mechanisms.wetterschacht === 'closed' ? 86 : 68);
  }

  const grade = getGradeForScore(finalScore);
  let payout = grade.useSalvage
    ? good.salvageValue
    : Math.round(good.baseValue * grade.multiplier);
  if (grade.id === 'meisterstueck') payout = Math.max(payout, good.masterValue);
  if (grade.id === 'raritaet') payout = Math.max(payout, Math.round(good.masterValue * 1.3));

  let repGain = grade.id === 'raritaet' ? 2 : grade.id === 'meisterstueck' ? 1 : 0;

  let matchedOrder = null;
  if (!grade.useSalvage) {
    const idx = state.orders.findIndex(
      (o) => o.goodId === batch.goodId && gradeRank(grade.id) >= gradeRank(o.minGrade)
    );
    if (idx !== -1) {
      matchedOrder = state.orders.splice(idx, 1)[0];
      payout += matchedOrder.bonusTaler;
      repGain += matchedOrder.repReward;
      state.stats.ordersFulfilled += 1;
    }
  } else {
    state.stats.salvaged += 1;
  }

  state.taler += payout;
  state.reputation += repGain;
  state.stats.harvested += 1;

  const outside = getOutsideConditions(state);
  const tastingNote = buildTastingNote(batch.goodId, finalScore, batch.log);
  const chronicleEntry = {
    id: `chr_${state.chronicle.length + 1}`,
    year: outside.year,
    seasonName: outside.seasonName,
    day: state.absoluteDay,
    goodId: batch.goodId,
    goodName: grade.useSalvage ? `${good.salvageName} (aus ${good.shortName})` : good.name,
    gradeId: grade.id,
    gradeLabel: grade.label,
    score: finalScore,
    payout,
    client: matchedOrder ? matchedOrder.client : 'Direktverkauf',
    tastingNote,
    summary: batch.log.slice(-3),
  };
  state.chronicle.unshift(chronicleEntry);
  if (state.chronicle.length > 60) state.chronicle.length = 60;

  delete state.shelves[slotId];

  const addedOrders = generateOrders(state, 3);
  state.orders.push(...addedOrders);

  updateTutorialProgress(state);

  return {
    ok: true,
    chronicleEntry,
    tastingNote,
    grade,
    payout,
    repGain,
    matchedOrder,
    log: batch.log,
  };
}

// Raum ausbauen / freischalten
export function unlockRoom(state, roomId) {
  const room = ROOMS[roomId];
  if (!room) return { ok: false, reason: 'Unbekannte Kammer' };
  if (state.unlockedRooms[roomId]) return { ok: false, reason: 'Bereits zugänglich.' };
  if (state.taler < room.unlockCost) {
    return { ok: false, reason: `Benötigt ${room.unlockCost} Taler (du hast ${state.taler}).` };
  }
  if (state.reputation < (room.unlockReputation || 0)) {
    return { ok: false, reason: `Benötigt Ansehen ${room.unlockReputation} (du hast ${state.reputation}).` };
  }

  state.taler -= room.unlockCost;
  state.unlockedRooms[roomId] = true;

  // Bonus-Inhalt bei Freischaltung
  let extraMsg = '';
  if (roomId === 'kuehldom') {
    state.iceBlocks = Math.min(12, state.iceBlocks + 4);
    extraMsg = ' 4 Natureis-Blöcke liegen bereits im Schacht.';
  } else if (roomId === 'quellgewoelbe') {
    if (state.inventory.length < 6) {
      state.inventory.push({ uid: `batch_${state.nextBatchUid++}`, goodId: 'fundjahrgang', isTutorialBatch: false });
      extraMsg = ' Zwischen dem Schutt hast du eine unversehrte Archiv-Flasche von 1894 geborgen!';
    }
  }

  const addedOrders = generateOrders(state, 3);
  state.orders.push(...addedOrders);

  return {
    ok: true,
    roomId,
    message: `${room.name} freigelegt!${extraMsg}`,
  };
}

// Eis nachlegen (im Frost-Winter kostenlos, sonst vom Eisfuhrmann kaufen)
export function refillIce(state) {
  if (!state.unlockedRooms.kuehldom) {
    return { ok: false, reason: 'Schalte zuerst den Eis-Kühldom frei.' };
  }
  if (state.iceBlocks >= 12) {
    return { ok: false, reason: 'Der Kühldom ist bereits bis oben voll (12 Blöcke).' };
  }
  const outside = getOutsideConditions(state);
  const isFreeFrost = outside.weatherId === 'frost' || outside.temp <= 0;
  const cost = isFreeFrost ? 0 : 14;
  if (state.taler < cost) {
    return { ok: false, reason: `Eislieferung kostet ${cost} Taler.` };
  }
  state.taler -= cost;
  const added = Math.min(4, 12 - state.iceBlocks);
  state.iceBlocks += added;
  if (isFreeFrost) state.stats.iceHarvestedFree += added;
  return {
    ok: true,
    added,
    cost,
    isFreeFrost,
    message: isFreeFrost
      ? `+${added} Natureis-Blöcke bei Frost kostenlos eingelagert!`
      : `+${added} Eisblöcke vom Eisfuhrmann geliefert (-${cost} Taler).`,
  };
}

// Sandstein-Riss mit Eichenkeilen abstützen
export function repairWallCrack(state) {
  if (!state.wallCrackActive) {
    return { ok: false, reason: 'Das Sandsteingewölbe ist stabil.' };
  }
  const cost = state.taler >= 8 ? 8 : 0;
  state.taler -= cost;
  state.wallCrackActive = false;
  state.stoneDampness = Math.max(0, state.stoneDampness - 3);
  state.stats.cracksRepaired += 1;
  return {
    ok: true,
    cost,
    message: `Gewölbebogen mit Eichenkeilen abgestützt${cost ? ` (-${cost} Taler)` : ' (aus Lagerholz)'}.`,
  };
}

// Kern-Zeitschritt: Eine halbe Tagesphase vorrücken (Tag -> Nacht -> nächster Tag)
export function advancePhase(state) {
  const beforeOutside = getOutsideConditions(state);
  const climates = computeRoomClimates(state);
  const notices = [];

  // Statistik: Zwei Zonen hinter geschlossener Eichentür
  if (state.mechanisms.eichentuer === 'closed') {
    const split = Math.abs(climates.vorkeller.temp - climates.hauptgewoelbe.temp);
    if (split > state.stats.maxTempSplit) state.stats.maxTempSplit = round1(split);
  }

  // Statistik: Saubere Nachtlüftung
  if (
    beforeOutside.phase === 'night' &&
    state.mechanisms.wetterschacht !== 'closed' &&
    !climates.vorkeller.condensation &&
    !climates.hauptgewoelbe.condensation &&
    beforeOutside.hum < 68
  ) {
    state.stats.cleanNightVents += 1;
    notices.push('Klare Nachtlüftung hat das Gewölbe sauber aufgefrischt.');
  }

  // Statistik: Hitzewelle gemeistert
  if (beforeOutside.temp >= 28 && climates.hauptgewoelbe.temp <= 10.5) {
    state.stats.heatwavesMastered += 1;
    notices.push(`Hitzewelle draußen (${beforeOutside.temp} °C), doch das Hauptgewölbe blieb bei ${climates.hauptgewoelbe.temp.toFixed(1)} °C!`);
  }

  // Taupunkt- & Sandsteinfeuchte verfolgen
  if (climates.hauptgewoelbe.condensation || climates.vorkeller.condensation) {
    state.stoneDampness = clamp((state.stoneDampness || 0) + 1.5, 0, 8);
    state.stats.dewWarningsTriggered += 1;
    notices.push('Achtung: Warme feuchte Außenluft hat den Taupunkt unterschritten — Wände schwitzen!');
    if (state.stoneDampness >= 4.5 && !state.wallCrackActive && !state.tutorial.active) {
      state.wallCrackActive = true;
      notices.push('Durch dauerhafte Nässe hat sich ein Sandstein-Riss im Hauptgewölbe gelöst — mit Eichenkeilen abstützen!');
    }
  } else {
    state.stoneDampness = Math.max(0, (state.stoneDampness || 0) - 0.8);
  }

  // Eisverbrauch im Kühldom
  if (state.unlockedRooms.kuehldom && state.iceBlocks > 0) {
    const melt =
      state.mechanisms.kuehldom_luke === 'open'
        ? 1
        : state.mechanisms.kuehldom_luke === 'half'
          ? 0.5
          : 0.15;
    state.iceBlocks = Math.max(0, round1(state.iceBlocks - melt));
    if (state.iceBlocks === 0) {
      notices.push('Das Natureis im Kühldom ist geschmolzen — rechtzeitig nachfüllen!');
    }
  }

  // Alle eingelagerten Güter altern um 1 Phase gemäß ihrem exakten Regal-Mikroklima
  const readyNow = [];
  for (const [slotId, batch] of Object.entries(state.shelves)) {
    if (!batch || batch.ready) continue;
    const good = GOODS[batch.goodId];
    if (!good) continue;
    const sc = getSlotClimate(state, slotId, climates);
    const fit = evaluateFit(batch.goodId, sc, state.lanternDimmed);

    let phaseScore = fit.score;
    // Temperaturschock-Prüfung für Fund-Jahrgänge
    if (good.maxTempSwing && Math.abs(sc.temp - batch.lastTemp) > good.maxTempSwing) {
      phaseScore = Math.max(15, phaseScore - 22);
      batch.log.push(`Tag ${state.absoluteDay} ${beforeOutside.phaseLabel}: Temperaturschock (${batch.lastTemp.toFixed(1)} → ${sc.temp.toFixed(1)} °C)!`);
    } else if (fit.issues.length > 0) {
      batch.log.push(`Tag ${state.absoluteDay} ${beforeOutside.phaseLabel}: ${fit.issues[0]}.`);
    } else {
      batch.log.push(`Tag ${state.absoluteDay} ${beforeOutside.phaseLabel}: Ideales Klima (${sc.temp.toFixed(1)} °C, ${sc.hum} %).`);
    }

    // Wandriss drückt leicht die Qualität im Hauptgewölbe
    if (state.wallCrackActive && sc.room === 'hauptgewoelbe') {
      phaseScore = Math.max(15, phaseScore - 8);
    }

    batch.lastTemp = sc.temp;
    batch.phasesDone += 1;
    batch.qualitySum += phaseScore;
    batch.qualityCount += 1;
    batch.currentQuality = clamp(Math.round(batch.qualitySum / batch.qualityCount), 12, 100);

    const progress = batch.phasesDone / batch.phasesNeeded;
    if (!batch.careDone && progress >= good.careAction.atProgress && batch.phasesDone < batch.phasesNeeded) {
      batch.careNeeded = true;
      notices.push(`${good.shortName} verlangt Pflege: ${good.careAction.label}.`);
    }

    if (batch.phasesDone >= batch.phasesNeeded) {
      batch.ready = true;
      batch.careNeeded = false;
      readyNow.push(good.shortName);
    }
  }

  if (readyNow.length > 0) {
    notices.push(`Reif zur Verkostung: ${readyNow.join(', ')}!`);
  }

  // Phase weiterschalten
  state.totalPhasesElapsed += 1;
  if (state.phase === 'day') {
    state.phase = 'night';
  } else {
    state.phase = 'day';
    state.absoluteDay += 1;
  }

  // Abgelaufene Aufträge ersetzen (keine Strafe — nur frische Kundschaft)
  const beforeLen = state.orders.length;
  state.orders = state.orders.filter((o) => o.expiresAtPhase > state.totalPhasesElapsed);
  if (state.orders.length < beforeLen) {
    notices.push('Ein alter Stadt-Auftrag ist abgelaufen — neue Anfragen hängen an der Tafel.');
  }
  const desiredOrders = state.tutorial.active ? 2 : 3;
  if (state.orders.length < desiredOrders) {
    state.orders.push(...generateOrders(state, desiredOrders));
  }

  const afterOutside = getOutsideConditions(state);
  let yearReport = null;
  if (afterOutside.year > beforeOutside.year) {
    const finishedYear = beforeOutside.year;
    const entries = state.chronicle.filter((c) => c.year === finishedYear);
    const masters = entries.filter((c) => c.gradeId === 'meisterstueck' || c.gradeId === 'raritaet').length;
    const rarities = entries.filter((c) => c.gradeId === 'raritaet').length;
    const sealTitle =
      rarities >= 3 || masters >= 8
        ? 'Goldene Kellermeister-Krone'
        : masters >= 4
          ? 'Silberner Taupunkt'
          : entries.length >= 2
            ? 'Büttner-Siegel'
            : 'Keller-Chronist';
    yearReport = {
      year: finishedYear,
      harvested: entries.length,
      masters,
      rarities,
      sealTitle,
      taler: state.taler,
      reputation: state.reputation,
    };
    if (!Array.isArray(state.yearlySeals)) state.yearlySeals = [];
    state.yearlySeals.unshift(yearReport);
    notices.unshift(`Jahres-Kellerprobe (Jahr ${finishedYear}): Auszeichnung „${sealTitle}“!`);
  } else if (afterOutside.seasonIndex !== beforeOutside.seasonIndex) {
    notices.unshift(`Jahreszeitenwechsel: Der ${afterOutside.seasonName} zieht ins Land!`);
  }
  if (afterOutside.weatherId === 'frost' && state.unlockedRooms.kuehldom) {
    notices.push('Frostnacht! Du kannst im Kühldom kostenlos Natureis einlagern.');
  }

  if (notices.length === 0) {
    notices.push(`Ruhige Phase — ${afterOutside.seasonName}, Tag ${afterOutside.dayInSeason} (${afterOutside.phaseLabel}).`);
  }
  state.recentNotices = notices.slice(0, 4);
  updateTutorialProgress(state);

  return {
    outside: afterOutside,
    climates: computeRoomClimates(state),
    notices: state.recentNotices,
    readyNow,
    yearReport,
  };
}

export function getAttentionCounts(state) {
  let readyCount = 0;
  let careCount = 0;
  for (const b of Object.values(state.shelves || {})) {
    if (!b) continue;
    if (b.ready) readyCount += 1;
    else if (b.careNeeded && !b.careDone) careCount += 1;
  }
  return {
    readyCount,
    careCount,
    crackActive: !!state.wallCrackActive,
    total: readyCount + careCount + (state.wallCrackActive ? 1 : 0),
  };
}

export function getCompletedChallenges(state) {
  return CHALLENGES.map((c) => ({
    id: c.id,
    title: c.title,
    desc: c.desc,
    done: !!c.check(state),
  }));
}

// ============================================================
// Speichern, Laden, Migration (v1 -> v2+) & Sicherungscode
// ============================================================

export function migrateSave(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const fresh = createInitialState(typeof raw.worldSeed === 'number' ? raw.worldSeed : 189407);

  // Schema v1 (erste veröffentlichte Fassung) -> Schema v2
  const version = Number(raw.schemaVersion || 1);
  const merged = {
    ...fresh,
    ...raw,
    schemaVersion: SAVE_SCHEMA_VERSION,
    gameVersion: GAME_VERSION,
    unlockedRooms: { ...fresh.unlockedRooms, ...(raw.unlockedRooms || {}) },
    mechanisms: { ...fresh.mechanisms, ...(raw.mechanisms || {}) },
    tutorial: { ...fresh.tutorial, ...(raw.tutorial || {}) },
    player: { ...fresh.player, ...(raw.player || {}) },
    stats: { ...fresh.stats, ...(raw.stats || {}) },
  };

  if (version < 2) {
    merged.lanternDimmed = !!raw.lanternDimmed;
    merged.wallCrackActive = !!raw.wallCrackActive;
    merged.stoneDampness = Number(raw.stoneDampness || 0);
    if (merged.shelves && typeof merged.shelves === 'object') {
      for (const b of Object.values(merged.shelves)) {
        if (b && !Array.isArray(b.log)) b.log = ['Aus älterem Spielstand übernommen.'];
        if (b && typeof b.lastTemp !== 'number') b.lastTemp = 9.5;
      }
    }
  }

  if (!Array.isArray(merged.inventory)) merged.inventory = [];
  if (!Array.isArray(merged.orders)) merged.orders = generateOrders(merged, 2);
  if (!Array.isArray(merged.chronicle)) merged.chronicle = [];
  if (!Array.isArray(merged.yearlySeals)) merged.yearlySeals = [];
  if (!Array.isArray(merged.recentNotices)) merged.recentNotices = [];
  if (!merged.shelves || typeof merged.shelves !== 'object') merged.shelves = {};

  return merged;
}

// Einfache FNV-1a Prüfsumme für Sicherungscodes (erkennt Tippfehler sofort)
function fnv1aHex(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0').toUpperCase();
}

function utf8ToBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(b64url) {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  if (typeof atob === 'function') {
    const bin = atob(b64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(b64 + pad, 'base64').toString('utf8');
}

export function encodeBackupCode(state) {
  const compact = {
    v: state.schemaVersion || SAVE_SCHEMA_VERSION,
    s: state.worldSeed,
    d: state.absoluteDay,
    p: state.phase,
    tp: state.totalPhasesElapsed,
    t: state.taler,
    r: state.reputation,
    i: state.iceBlocks,
    ld: state.lanternDimmed ? 1 : 0,
    sd: state.stoneDampness || 0,
    wc: state.wallCrackActive ? 1 : 0,
    ur: state.unlockedRooms,
    m: state.mechanisms,
    inv: state.inventory,
    sh: state.shelves,
    o: state.orders,
    no: state.nextOrderUid,
    nb: state.nextBatchUid,
    ch: state.chronicle.slice(0, 20),
    ys: (state.yearlySeals || []).slice(0, 10),
    tut: state.tutorial,
    pl: state.player,
    st: state.stats,
  };
  const json = JSON.stringify(compact);
  const payload = utf8ToBase64Url(json);
  const sum = fnv1aHex(payload);
  return `TP2-${sum}-${payload}`;
}

export function decodeBackupCode(codeStr) {
  if (typeof codeStr !== 'string') return { ok: false, reason: 'Leerer Code.' };
  const cleaned = codeStr.trim().replace(/\s+/g, '');
  const parts = cleaned.split('-');
  if (parts.length < 3 || (parts[0] !== 'TP2' && parts[0] !== 'TP1')) {
    return { ok: false, reason: 'Ungültiges Format (muss mit TP2- oder TP1- beginnen).' };
  }
  const sum = parts[1].toUpperCase();
  const payload = parts.slice(2).join('-');
  if (fnv1aHex(payload) !== sum) {
    return { ok: false, reason: 'Prüfsumme stimmt nicht — bitte den vollständigen Code kopieren.' };
  }
  try {
    const json = base64UrlToUtf8(payload);
    const c = JSON.parse(json);
    const expanded = {
      schemaVersion: c.v || 1,
      worldSeed: c.s,
      absoluteDay: c.d,
      phase: c.p,
      totalPhasesElapsed: c.tp,
      taler: c.t,
      reputation: c.r,
      iceBlocks: c.i,
      lanternDimmed: !!c.ld,
      stoneDampness: c.sd || 0,
      wallCrackActive: !!c.wc,
      unlockedRooms: c.ur,
      mechanisms: c.m,
      inventory: c.inv,
      shelves: c.sh,
      orders: c.o,
      nextOrderUid: c.no,
      nextBatchUid: c.nb,
      chronicle: c.ch,
      yearlySeals: c.ys || [],
      tutorial: c.tut,
      player: c.pl,
      stats: c.st,
    };
    const migrated = migrateSave(expanded);
    if (!migrated) return { ok: false, reason: 'Spielstand unlesbar.' };
    return { ok: true, state: migrated };
  } catch (err) {
    return { ok: false, reason: `Code konnte nicht entschlüsselt werden (${err.message}).` };
  }
}
