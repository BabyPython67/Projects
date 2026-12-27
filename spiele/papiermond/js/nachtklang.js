// Die Nacht im Hintergrund. Nichts läuft hier im Kreis: Jeder Ort hat mehrere lange Aufnahmen, die sich weich ablösen,
// näher kommen, sich entfernen und dazwischen fast verstummen. Darüber ruft ab und zu ein Tier, nie zweimal dasselbe hintereinander.
// Woher die Aufnahmen sind: klang/QUELLEN.md. Geschnitten mit werkzeug/nacht_schneiden.py.
import { gesichtVon } from './gesicht.js';

// Länge der Schleifen in Sekunden
export const BODEN = {
  wiese: 62, zirpen: 59, wald: 63, waldtief: 47, blaetter: 50, kiefern: 71, schilf: 48, froesche: 60, brandung: 49, stillesmeer: 57, nachtstrand: 58, bach: 61, rinnsal: 59, sternnacht: 50, grotte: 62, tropfstein: 59,
  regen: 69, regenlaub: 65, sturm: 59, amsel: 59, rotkehlchen: 62, kuestenmorgen: 67, fruehchor: 53, waldrand: 85 };
// Diese leben von hohen Tönen: Sie dürfen in der Ferne leiser werden, aber nicht dumpf, sonst verschwinden sie
const HOCH = new Set(['wiese', 'zirpen', 'wald', 'waldtief', 'sternnacht', 'froesche', 'amsel', 'rotkehlchen', 'kuestenmorgen', 'fruehchor', 'waldrand']);
// Rufe: Fachlänge, Zahl der Aufnahmen, Lautstärke
export const RUFE = { kauz: [3.7, 8, .8], ohreule: [1.5, 6, .42], frosch: [1, 8, .5], nachtigall: [8.6, 4, .5], kraniche: [17.5, 2, .9], boe: [16.5, 3, .6], tropfen: [1.6, 6, .42] };

// Je Ort: was den Boden trägt und was leise dazukommt, wer ruft (die Zahl sagt, wie oft), wer morgens singt
export const ORTE = [
  { boden: { wiese: 3, zirpen: 3, blaetter: 2 }, dazu: ['blaetter', 'waldtief'], rufe: { kauz: 2, ohreule: 2, boe: 2, nachtigall: 1 }, morgen: ['amsel', 'fruehchor', 'rotkehlchen'] },
  { boden: { schilf: 3, froesche: 1.5, zirpen: 1.5 }, dazu: ['zirpen', 'stillesmeer', 'blaetter'], rufe: { frosch: 3, kauz: 1, boe: 1, nachtigall: 1 }, morgen: ['waldrand', 'rotkehlchen'] },
  { boden: { wald: 3, waldtief: 3, kiefern: 2 }, dazu: ['kiefern', 'rinnsal'], rufe: { kauz: 4, boe: 1, nachtigall: 1 }, morgen: ['amsel', 'waldrand', 'rotkehlchen'] },
  { boden: { blaetter: 3, kiefern: 3, waldtief: 1 }, dazu: ['zirpen', 'nachtstrand'], rufe: { boe: 3, ohreule: 2, kauz: 1 }, morgen: ['rotkehlchen', 'kuestenmorgen'] },
  { boden: { brandung: 2, stillesmeer: 3, nachtstrand: 2 }, dazu: ['zirpen', 'blaetter'], rufe: { boe: 2, ohreule: 2 }, morgen: ['kuestenmorgen', 'rotkehlchen'] },
  { boden: { bach: 3, rinnsal: 3, kiefern: 2 }, dazu: ['blaetter', 'waldtief'], rufe: { boe: 2, kauz: 1, ohreule: 1, tropfen: 1 }, morgen: ['rotkehlchen', 'waldrand'] },
  { boden: { sternnacht: 2, zirpen: 3, blaetter: 1 }, dazu: ['kiefern', 'stillesmeer'], rufe: { ohreule: 3, nachtigall: 2, kauz: 1 }, morgen: ['fruehchor', 'amsel'] },
  { boden: { grotte: 3, stillesmeer: 2, tropfstein: 2 }, dazu: ['tropfstein', 'nachtstrand'], rufe: { tropfen: 4, boe: 1 }, morgen: ['kuestenmorgen', 'waldrand'] }];
// Besondere Nächte. Bei Regen und Sturm schweigen die Tiere
const FESTE = {
  regen: { boden: { regen: 3, regenlaub: 2 }, dazu: [], rufe: {}, morgen: [], still: 0 },
  sturm: { boden: { sturm: 3, kiefern: 1 }, dazu: ['blaetter'], rufe: { boe: 1 }, morgen: [], still: 0, abstand: [14, 30] },
  nord: { stark: .55, rufe: { kauz: 1, boe: 1 }, still: .8, abstand: [45, 90] },
  voll: { rufe: { kauz: 3, nachtigall: 3 }, abstand: [14, 38] },
  kranich: { rufe: { kraniche: 1 }, abstand: [38, 75], erster: [3, 6] },
  stern: { boden: { sternnacht: 2, zirpen: 2, waldtief: 1 } } };

// Nach dem achten Land mischen sich auch die Klänge: der Boden vom einen Ort, die Rufe vom anderen
export function ortFuer(nr, fest) {
  const g = gesichtVon(nr), a = ORTE[g.busch], b = ORTE[g.grat]; return { boden: a.boden, dazu: a === b ? a.dazu : Object.keys(b.boden).filter(k => !a.boden[k]).slice(0, 2), rufe: b.rufe, morgen: a.morgen, still: .5, stark: 1, abstand: [20, 58], erster: [7, 20], ...FESTE[fest] };
}
const zwischen = (w, a, b) => a + (b - a) * w();
export function waehle(gewichte, nicht, w) {
  let l = Object.entries(gewichte).filter(([k]) => k !== nicht); if (!l.length) l = Object.entries(gewichte); let x = w() * l.reduce((n, [, g]) => n + g, 0); for (const [k, g] of l) if ((x -= g) < 0) return k; return l.at(-1)?.[0];
}
// Der nächste Abschnitt: ein anderer Boden als eben, nah und hell oder fern und dumpf. Danach wird es manchmal für eine Weile fast still, aber nie zweimal nacheinander
export function naechsterAbschnitt(ort, vor, w, da = () => true) {
  const gibt = Object.fromEntries(Object.entries(ort.boden).filter(([k]) => da(k))), boden = waehle(Object.keys(gibt).length ? gibt : ort.boden, vor?.boden, w), nah = vor ? zwischen(w, .3, 1) : .8, dazu = ort.dazu.filter(k => k !== boden && da(k));
  return { boden, nah, dauer: zwischen(w, 38, 72), still: vor && !vor.still && w() < ort.still ? zwischen(w, 14, 32) : 0, dazu: dazu.length && w() < .4 ? dazu[Math.floor(w() * dazu.length)] : null, tempo: zwischen(w, .96, 1.04), x: zwischen(w, -.25, .25) };
}

const STUFE = .3; // gewählt in der Hörprobe: „leise“
const kurve = x => Math.sin(Math.max(0, Math.min(1, x)) * Math.PI / 2) ** 1.6;
function rampe(p, von, nach, t, dauer) { p.cancelScheduledValues(t); p.setValueAtTime(von, t); for (let i = 1; i <= 10; i++) p.linearRampToValueAtTime(nach > von ? von + (nach - von) * kurve(i / 10) : nach + (von - nach) * kurve(1 - i / 10), t + dauer * i / 10); }
export function nachtklang({ ac, ziel, hall, lade, vorholen, w = Math.random }) {
  const puffer = {}, holt = {}, fehlt = {}, geholt = new Set(), bus = ac.createGain(), stimmen = new Set(); bus.gain.value = 0; bus.connect(ziel);
  let ort = null, land = 1, wo = '', abschnitt = null, kommend = null, bis = 0, stillBis = 0, neu = true, grund = 1, phase = 'tisch', phaseAb = 0, seit = 0, beruehrt = 0, ruf = 0, letzterRuf = null, letzteNr = {}, vogel = null, letzterVogel = null, ohneVogel = 9, soll = -1, geplant = [], vorrat = 0;
  const jetzt = () => ac.currentTime;
  function hole(name) { // gibt die Aufnahme, wenn sie da ist, sonst wird sie geholt
    if (puffer[name]) { puffer[name].zuletzt = jetzt(); return puffer[name].b; }
    if (!holt[name] && !(fehlt[name] > jetzt() - 60)) { holt[name] = 1; lade('nacht/' + name).then(b => { puffer[name] = { b, zuletzt: jetzt() }; delete holt[name]; platz(); }, () => { delete holt[name]; fehlt[name] = jetzt(); }); }
    return null;
  }
  function platz() { // höchstens fünf lange Aufnahmen im Speicher
    const l = Object.keys(puffer).filter(k => BODEN[k] && ![...stimmen].some(s => s.name === k)).sort((a, b) => puffer[a].zuletzt - puffer[b].zuletzt); let n = Object.keys(puffer).filter(k => BODEN[k]).length; while (n > 5 && l.length > 1) { delete puffer[l.shift()]; n--; }
  }
  const da = k => !(fehlt[k] > jetzt() - 60);

  // ---- Boden ----
  function stimme(name, { laut, hell, x = 0, tempo = 1, rein = 11 }) {
    const b = hole(name); if (!b) return null; const t = jetzt(), q = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), e = ac.createGain(), p = ac.createStereoPanner?.();
    q.buffer = b; q.loop = true; q.loopStart = .25; q.loopEnd = .25 + BODEN[name]; q.playbackRate.value = tempo; f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = hell; g.gain.value = laut; e.gain.value = 0;
    q.connect(f); f.connect(g); g.connect(e); if (p) { p.pan.value = x; e.connect(p); p.connect(bus); } else e.connect(bus);
    rampe(e.gain, 0, 1, t, rein); q.start(t, .25 + w() * (BODEN[name] - 1));
    const s = { name, q, f, g, e, p, laut, hell, x, ab: t, rein, wende: t + rein }; stimmen.add(s); q.onended = () => stimmen.delete(s); return s;
  }
  function weg(s, raus = 13) { if (!s || s.weg) return; s.weg = 1; const t = jetzt(); rampe(s.e.gain, kurve((t - s.ab) / s.rein), 0, t, raus); s.q.stop(t + raus + .1); }
  const stark = nah => .6 + .4 * nah, helle = (name, nah) => HOCH.has(name) ? 5200 + 2800 * nah : 2700 + 5300 * nah * nah;
  function wechseln(sofort) {
    const plan = kommend && da(kommend.boden) ? kommend : naechsterAbschnitt(ort, abschnitt, w, da); if (!hole(plan.boden)) { kommend = plan; return; } // kommt gleich, beim nächsten Takt
    abschnitt = plan; kommend = null; for (const s of stimmen) if (s !== vogel) weg(s, sofort ? 5 : 13);
    abschnitt.s = stimme(plan.boden, { laut: stark(plan.nah), hell: helle(plan.boden, plan.nah), x: plan.x, tempo: plan.tempo, rein: sofort ? 4 : 11 });
    bis = jetzt() + plan.dauer; stillBis = 0; neu = false;
  }
  function atmen(s, t) { // alle paar Sekunden ein wenig näher oder ferner
    if (s.weg || s === vogel || t < s.wende) return; s.wende = t + zwischen(w, 5, 11); const k = zwischen(w, .68, 1.12), fern = stillBis ? .3 : 1, sacht = zwischen(w, 2.5, 5);
    s.g.gain.setTargetAtTime(s.laut * k * fern, t, sacht); s.f.frequency.setTargetAtTime(HOCH.has(s.name) ? s.hell * (stillBis ? .8 : 1) : stillBis ? 2500 : s.hell * k, t, sacht); s.p?.pan.setTargetAtTime(Math.max(-.4, Math.min(.4, s.x + zwischen(w, -.18, .18))), t, sacht * 1.5);
  }

  // ---- Rufe ----
  function nummer(art) { const n = RUFE[art][1]; let i; do i = Math.floor(w() * n); while (n > 1 && i === letzteNr[art]); return letzteNr[art] = i; }
  function rufen(art, t, { x, fern, r = 1, nach = x }) { geplant.push({ t, art, x, fern, r: r * zwischen(w, .97, 1.03), nach }); }
  function planen(art, t) { // jedes Tier hat seine Art zu rufen
    const x = (w() < .5 ? -1 : 1) * zwischen(w, .15, .85), fern = zwischen(w, .15, 1), r = zwischen(w, .95, 1.05); let e = t;
    if (art === 'kauz') { rufen(art, t, { x, fern, r }); if (w() < .45) rufen(art, e = t + zwischen(w, 5, 7.5), { x, fern, r }); if (w() < .3) rufen(art, e += zwischen(w, 3.5, 6), { x: -x, fern: Math.min(1, fern + .35), r: r * 1.06 }); }
    else if (art === 'ohreule') for (let i = 2 + Math.floor(w() * 3); i--; e += zwischen(w, 2.6, 3.5)) rufen(art, e, { x, fern, r });
    else if (art === 'frosch') { for (let i = 2 + Math.floor(w() * 4); i--; e += zwischen(w, .8, 2.3)) rufen(art, e, { x, fern, r }); if (w() < .5) for (let i = 1 + Math.floor(w() * 3), k = t + zwischen(w, 1.2, 3); i--; k += zwischen(w, 1, 2.6)) rufen(art, k, { x: -x, fern: Math.min(1, fern + .25), r: r * .9 }); }
    else if (art === 'nachtigall') { rufen(art, t, { x, fern: Math.max(.55, fern) }); if (w() < .5) rufen(art, e = t + zwischen(w, 9.5, 14), { x, fern: Math.max(.55, fern) }); }
    else if (art === 'kraniche') rufen(art, t, { x: -Math.sign(x) * .9, nach: Math.sign(x) * .9, fern: zwischen(w, .2, .7) }); // sie ziehen vorüber
    else if (art === 'boe') rufen(art, t, { x: x * .6, nach: -x * .4, fern: fern * .7 });
    else if (art === 'tropfen') for (let i = 1 + Math.floor(w() * 4); i--; e += zwischen(w, .5, 2.8)) rufen(art, e, { x: zwischen(w, -.8, .8), fern: zwischen(w, .2, .8), r: zwischen(w, .82, 1.25) });
    return e + RUFE[art][0];
  }
  function spielen(o) {
    const b = hole(o.art), [fach, , v] = RUFE[o.art]; if (!b) return; const nr = nummer(o.art), t = Math.max(jetzt(), o.t), l = (fach - .02) / o.r, q = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), h = ac.createGain(), p = ac.createStereoPanner?.(), boe = o.art === 'boe';
    q.buffer = b; q.playbackRate.value = o.r; f.type = 'lowpass'; f.Q.value = .3; f.frequency.value = 6200 - 4400 * o.fern; g.gain.value = STUFE * grund * v * (1 - .62 * o.fern); h.gain.value = boe ? 0 : .3 + .6 * o.fern; q.connect(f); f.connect(g); let z = g;
    if (p) { p.pan.setValueAtTime(o.x * .8, t); if (o.nach !== o.x) p.pan.linearRampToValueAtTime(o.nach * .8, t + l); g.connect(p); z = p; } z.connect(ziel); z.connect(h); h.connect(hall); q.start(t, nr * fach + .02, fach - .04); protokoll?.push({ t, art: o.art, nr });
  }

  // ---- Morgen: an manchen Tagen singt schon jemand ----
  function daemmern() {
    const l = ort.morgen.filter(k => da(k)); ohneVogel++; if (!l.length || !(ohneVogel > 9 || ohneVogel > 1 && w() < .42)) return; const k = waehle(Object.fromEntries(l.map(n => [n, 1])), letzterVogel, w); if (!hole(k)) { vogel = { wartet: k, bis: jetzt() + 6 }; return; } singen(k);
  }
  function singen(k) { ohneVogel = 0; letzterVogel = k; vogel = stimme(k, { laut: 1.7, hell: 5200, x: zwischen(w, -.3, .3), rein: 6 }); if (vogel) vogel.ende = jetzt() + zwischen(w, 20, 34); }

  // ---- Wie laut alles zusammen ist ----
  function pegeln(t) {
    const p = phase === 'nacht' ? (t < phaseAb + 4.5 ? 1.15 : .5) : phase === 'morgen' ? .6 : phase === 'umzug' ? 1.1 : 1; // im Mondlicht gehört die Bühne der Melodie
    const gewohnt = 1 - .2 * Math.max(0, Math.min(1, (t - seit - 90) / 240)), ruht = t - beruehrt > 100 ? .4 : 1; // mit der Zeit tritt es zurück, und wenn niemand spielt, erst recht
    const v = STUFE * grund * p * gewohnt * ruht * ort.stark; if (Math.abs(v - soll) < .004 && (v || !soll)) return; const auf = v > soll; soll = v; bus.gain.setTargetAtTime(v, t, v === 0 ? .15 : auf ? 1.4 : ruht < 1 ? 7 : 2.2);
  }

  let protokoll = null;
  return {
    puffer, stimmen, get stand() { return { wo, phase, grund, boden: abschnitt?.boden, still: !!stillBis, bis, ruf, soll }; }, set protokoll(l) { protokoll = l; },
    ort(nr, fest) { const k = nr + (fest || ''); if (k === wo) return; wo = k; land = nr; ort = ortFuer(nr, fest); neu = true; kommend = null; seit = beruehrt = jetzt(); abschnitt = null; geplant = []; ruf = jetzt() + zwischen(w, ...ort.erster); },
    phase(p) { if (p === phase) return; const t = jetzt(); phase = p; phaseAb = t; if (!ort) return; if (p === 'morgen') { daemmern(); } else if (vogel) { weg(vogel.q ? vogel : null, 6); vogel = null; } if (p === 'tisch') ruf = Math.max(ruf, t + zwischen(w, 4, 12)); },
    grund(v) { grund = v; if (!v) { for (const s of stimmen) weg(s, .3); vogel = null; geplant = []; neu = true; abschnitt = kommend = null; } },
    beruehrt() { beruehrt = jetzt(); }, wach() { seit = beruehrt = jetzt(); },
    takt() {
      if (!ort) return; const t = jetzt(); pegeln(t); if (!grund) return;
      if (neu) wechseln(true);
      else if (stillBis ? t > stillBis : t > bis) {
        if (!stillBis && abschnitt.still) { stillBis = t + abschnitt.still; for (const s of stimmen) if (s !== vogel) s.wende = 0; } else wechseln(false);
      } else if (abschnitt.dazu && !abschnitt.mit && t > bis - abschnitt.dauer + 12 && hole(abschnitt.dazu)) { abschnitt.mit = stimme(abschnitt.dazu, { laut: .34, hell: HOCH.has(abschnitt.dazu) ? 5200 : 3200, x: -abschnitt.x * 1.4, rein: 14 }); }
      if (abschnitt && !kommend && t > bis - 15) hole((kommend = naechsterAbschnitt(ort, abschnitt, w, da)).boden);
      for (const s of stimmen) atmen(s, t);
      if (vogel?.wartet) { if (t > vogel.bis) vogel = null; else if (hole(vogel.wartet)) singen(vogel.wartet); } else if (vogel && t > vogel.ende) { weg(vogel, 8); vogel = null; }
      if (phase === 'tisch' && t > ruf && Object.keys(ort.rufe).length) { const l = Object.fromEntries(Object.entries(ort.rufe).filter(([k]) => da(k))), art = Object.keys(l).length ? waehle(l, letzterRuf, w) : null; if (!art) ruf = t + 30; else if (hole(art)) { letzterRuf = art; ruf = planen(art, t + .3) + zwischen(w, ...ort.abstand); } }
      if (geplant.length) { geplant.sort((a, b) => a.t - b.t); while (geplant.length && geplant[0].t < t + 1.3) spielen(geplant.shift()); }
      if (vorholen && t > vorrat) { vorrat = t + 8; const l = [ort, ortFuer(land), ortFuer(land + 1)].flatMap(o => [...Object.keys(o.boden), ...Object.keys(o.rufe), ...o.morgen, ...o.dazu]), k = l.find(k => !geholt.has(k)); if (k) { geholt.add(k); vorholen('nacht/' + k); } } // in Ruhe vorausladen: dieses Land, dann das nächste
    }
  };
}
