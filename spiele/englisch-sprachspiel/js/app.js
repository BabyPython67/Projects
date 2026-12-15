import { BEREICHE, STOFF } from './stoff.js';
import { norm, woerter, pruefeAufgabe, pruefeDiktat, buchstabenDiff, nachAntwort, uebernimm, zustand, stand, schicht, zufall } from './logik.js';
import { sprich, tonDa, stimmenName, stopp } from './ton.js';
import { VERSION } from './version.js';
import { neuesteVersion, aktualisiere } from './aktualisieren.js';

// Prüfmodus (?pruef oder __GA__.reset): eigener Speicherplatz, echter Fortschritt bleibt unberührt.
let SPEICHERPLATZ = new URLSearchParams(location.search).has('pruef') ? 'unredacted.pruef' : 'unredacted.v1';
const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
let rnd = params.has('seed') ? zufall(+params.get('seed')) : Math.random;
const jetzt = () => Date.now();

// ---------- Speicher ----------
function laden() {
  try {
    const roh = localStorage.getItem(SPEICHERPLATZ);
    const d = { fortschritt: {}, schichten: [], ...JSON.parse(roh || '{}') };
    // Stand aus dem ersten Wiederholungsplan: Original einmal sichern, dann nur die Termine umrechnen.
    if (Object.values(d.fortschritt).some((e) => !e.plan) && !localStorage.getItem(SPEICHERPLATZ + '.vor-plan2')) {
      try { localStorage.setItem(SPEICHERPLATZ + '.vor-plan2', roh); } catch { /* voll oder privat */ }
    }
    d.fortschritt = uebernimm(d.fortschritt);
    return d;
  }
  catch { return { fortschritt: {}, schichten: [] }; }
}
let daten = laden();
function sichern() {
  try { localStorage.setItem(SPEICHERPLATZ, JSON.stringify(daten)); } catch { /* voll oder privat */ }
}
// Zurücksetzen legt den Stand beiseite; bis zur ersten neuen Antwort lässt er sich zurückholen.
const ABLAGE = () => SPEICHERPLATZ + '.vor-reset';
const hatStand = () => Object.keys(daten.fortschritt).length > 0 || daten.schichten.length > 0;
function abgelegt() { try { return localStorage.getItem(ABLAGE()); } catch { return null; } }
function setzeZurueck() {
  try { localStorage.setItem(ABLAGE(), JSON.stringify(daten)); } catch { /* voll oder privat */ }
  daten = { fortschritt: {}, schichten: [], eigene: daten.eigene };
  sichern();
}
function holeZurueck() {
  const roh = abgelegt();
  if (!roh) return;
  try { localStorage.setItem(SPEICHERPLATZ, roh); localStorage.removeItem(ABLAGE()); } catch { return; }
  daten = laden();
}
navigator.storage?.persist?.().catch(() => {});

// ---------- Spielzustand ----------
let lauf = null; // { liste, pos, ergebnisse: [{id, ok}], bereich, wiederholt:Set }
let schritt = null; // { item, phase: 'frage'|'falsch'|'richtig', versuch, erstOk }

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const bereichVon = (id) => BEREICHE.find((b) => b.id === id);
const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
  slow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5.5v13l7-6.5zM13 5.5v13l7-6.5z" fill="currentColor" opacity=".9"/></svg>',
  rad: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>',
  zu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};

// ---------- Archiv (Start und Stand) ----------
function balkenZeile(b) {
  const marks = b.zustaende.map((z, k) => {
    const item = STOFF.find((s) => s.id === z.id);
    const w = item.t === 'diktat' ? 46 : Math.min(40, 12 + item.a[0].length * 1.6);
    return `<i class="m m-${z.z}" style="--w:${w.toFixed(0)}px"></i>`;
  }).join('');
  return marks;
}

function zeigeArchiv() {
  stopp();
  lauf = null; schritt = null;
  const st = stand(STOFF, daten.fortschritt, BEREICHE);
  const alle = st.reduce((s, b) => s + b.gesamt, 0);
  const sitzt = st.reduce((s, b) => s + b.sitzt, 0);
  const heute = new Date().toDateString();
  const heuteN = daten.schichten.filter((s) => new Date(s.zeit).toDateString() === heute).length;
  const klausur = new Date(2026, 11, 17);
  const tage = Math.ceil((klausur - new Date(new Date().toDateString())) / 86400000);
  app.innerHTML = `
  <section class="blatt archiv" data-screen="archiv">
    <header class="kopf">
      <button class="einst" data-aktion="einstellungen">${ICON.rad}<span>${neueste ? 'Neue Version' : 'Einstellungen'}</span></button>
      <p class="stempel">Unredacted</p>
      <p class="unter">Englisch · Sprache und Hörverstehen${tage > 0 ? ` · Klausur in ${tage} ${tage === 1 ? 'Tag' : 'Tagen'}` : ''}</p>
    </header>
    <p class="praemisse">Die Akten der Republik sind geschwärzt. Du stellst sie wieder her: Wort für Wort, richtig geschrieben. Was einmal sitzt, bleibt lesbar.</p>
    <div class="gesamt"><span class="zahl">${sitzt}</span><span class="von">${sitzt ? `von ${alle} Stellen wiederhergestellt` : `von ${alle} Stellen wiederhergestellt. Die erste Schicht dauert etwa zehn Minuten.`}</span></div>
    <div class="aktionen">
      <button class="haupt" data-aktion="start" data-ga-action="start">Schicht beginnen</button>
      <span class="hinweis">${mischung()}, ohne Zeitdruck${heuteN ? ` · heute ${heuteN} ${heuteN === 1 ? 'Schicht' : 'Schichten'}` : ''}</span>
    </div>
    <ol class="stand" aria-label="Stand je Bereich">
      ${st.map((b) => `
      <li>
        <button class="zeile" data-bereich="${b.id}" aria-label="${b.id} ${esc(b.name)}: ${b.sitzt} von ${b.gesamt} sitzen, ${b.wackelig} wackelig. Nur diesen Bereich üben.">
          <span class="code">${b.id}</span>
          <span class="name">${esc(b.name)}<small>${esc(b.lang)}</small></span>
          <span class="marks" aria-hidden="true">${balkenZeile(b)}</span>
          <span class="zaehl"><b>${b.sitzt}</b>/${b.gesamt}${b.wackelig ? `<small>${b.wackelig} wackelig</small>` : ''}</span>
        </button>
      </li>`).join('')}
    </ol>
    <p class="legende"><i class="m m-offen"></i> geschwärzt <i class="m m-wackelig"></i> wackelig <i class="m m-sitzt"></i> sitzt (mit Abstand wieder gewusst)</p>
    <p class="fuss">Tipp auf einen Bereich, um nur ihn zu üben. Der Stand bleibt auf diesem Gerät gespeichert, auch wenn du den Tab schließt. ${tonDa() ? '' : '<b>Dieser Browser hat keine Sprachausgabe; das Diktat bleibt stumm.</b>'}</p>
  </section>`;
  app.querySelector('[data-aktion=einstellungen]').onclick = () => zeigeEinstellungen();
  app.querySelector('[data-aktion=start]').onclick = () => starte(null);
  app.querySelectorAll('[data-bereich]').forEach((el) => (el.onclick = () => starte(el.dataset.bereich)));
  window.scrollTo(0, 0);
}

// ---------- Einstellungen ----------
let neueste = null; // gesetzt, sobald im Netz eine neuere Version liegt
async function pruefeVersion() {
  const v = await neuesteVersion();
  neueste = v && v.nr > VERSION.nr ? v : null;
  const knopf = app.querySelector('[data-aktion=einstellungen] span');
  if (knopf) knopf.textContent = neueste ? 'Neue Version' : 'Einstellungen';
  return v;
}

function zeigeEinstellungen(meldung = '') {
  stopp();
  app.innerHTML = `
  <section class="blatt einstellungen" data-screen="einstellungen">
    <button class="leise zurueck" data-aktion="archiv">Zurück zum Archiv</button>
    <h1>Einstellungen</h1>
    <h2>Version</h2>
    <p class="version"><b>Version ${VERSION.nr}</b> vom ${VERSION.datum}</p>
    <p class="fuss">Neu darin: ${esc(VERSION.neu)}</p>
    <div class="aktionen"><button class="haupt" data-aktion="aktualisieren">Aktualisieren</button></div>
    <p class="meldung" id="meldung" role="status">${esc(meldung)}</p>
    <p class="fuss">Dein Stand bleibt beim Aktualisieren erhalten.</p>
    ${einsprueche()}
    <h2>Dein Stand</h2>
    <div class="reset" id="reset"></div>
  </section>`;
  app.querySelector('[data-aktion=archiv]').onclick = zeigeArchiv;
  app.querySelector('[data-aktion=aktualisieren]').onclick = fuehreUpdateAus;
  app.querySelectorAll('[data-weg]').forEach((el) => (el.onclick = () => {
    const [id, k] = el.dataset.weg.split('|');
    const rest = eigeneZu(id).filter((_, n) => n !== +k);
    daten.eigene = { ...daten.eigene, [id]: rest };
    if (!rest.length) delete daten.eigene[id];
    sichern();
    zeigeEinstellungen();
  }));
  zeigeReset();
  window.scrollTo(0, 0);
  if (!meldung) pruefeVersion().then((v) => {
    const m = document.getElementById('meldung');
    if (!m || m.textContent) return;
    m.textContent = !v ? 'Ohne Internet lässt sich nicht prüfen, ob es etwas Neues gibt.' : neueste ? `Version ${v.nr} ist da. Tipp auf „Aktualisieren“.` : 'Das ist die neueste Version.';
  });
}

function einsprueche() {
  const l = Object.entries(daten.eigene ?? {}).flatMap(([id, a]) => a.map((x, k) => ({ s: STOFF.find((y) => y.id === id), x, weg: `${id}|${k}` }))).filter((e) => e.s);
  if (!l.length) return '';
  return `<h2>Deine Einsprüche</h2>
    <p class="fuss">Diese Antworten zählen bei dir als richtig. Schick Claude ein Bildschirmfoto, wenn du sie prüfen lassen willst.</p>
    <ul class="einsprueche">${l.map((e) => `<li><span><b>${esc(e.x)}</b><small>${esc(e.s.s.replace('___', '…').replace(/\{(.*?)\}/, '[$1]'))}</small></span><button class="leise" data-weg="${esc(e.weg)}">Entfernen</button></li>`).join('')}</ul>`;
}

const NACH_UPDATE = 'unredacted.nach-update';
async function fuehreUpdateAus() {
  const knopf = app.querySelector('[data-aktion=aktualisieren]');
  const melde = (t) => { const m = document.getElementById('meldung'); if (m) m.textContent = t; };
  knopf.disabled = true;
  const { art, v } = await aktualisiere(melde).catch(() => ({ art: 'abbruch' }));
  if (art === 'bereit') {
    // Inzwischen eine Schicht begonnen? Dann nicht hineinplatzen; die neue Version startet beim nächsten Öffnen.
    if (!knopf.isConnected) return;
    melde(`Version ${v.nr} ist geladen. Das Spiel startet neu …`);
    try { sessionStorage.setItem(NACH_UPDATE, v.nr); } catch { /* privat */ }
    location.reload();
    return;
  }
  knopf.disabled = false;
  melde({
    aktuell: 'Das ist die neueste Version.',
    offline: 'Keine Verbindung. Verbinde dich mit dem Internet und tipp noch einmal.',
    spaeter: 'Die neue Version wird gerade noch bereitgestellt. Versuch es in ein paar Minuten noch einmal.',
    abbruch: 'Das Laden hat nicht geklappt. Deine jetzige Version läuft weiter. Tipp noch einmal.',
  }[art]);
}

// Zurücksetzen (mit Nachfrage) oder den weggelegten Stand zurückholen (mit Nachfrage) oder den weggelegten Stand zurückholen
function zeigeReset(frage = false) {
  const el = document.getElementById('reset');
  const tipp = (a, fn) => { const k = el.querySelector(`[data-aktion=${a}]`); if (k) k.onclick = fn; };
  if (frage) {
    el.innerHTML = `
      <p role="alert">Wirklich alles wieder schwärzen? Dein Stand in allen Bereichen beginnt bei null. Bis zu deiner ersten neuen Antwort kannst du ihn zurückholen.</p>
      <div class="aktionen"><button class="zweit" data-aktion="reset-nein">Stand behalten</button><button class="zweit warn" data-aktion="reset-ja">Alles zurücksetzen</button></div>`;
    tipp('reset-nein', () => { zeigeReset(); el.querySelector('button')?.focus(); });
    tipp('reset-ja', () => { setzeZurueck(); zeigeReset(); });
    el.scrollIntoView({ block: 'nearest' });
    el.querySelector('button').focus({ preventScroll: true });
  } else if (hatStand()) {
    el.innerHTML = '<button class="leise" data-aktion="reset">Stand zurücksetzen</button>';
    tipp('reset', () => zeigeReset(true));
  } else if (abgelegt()) {
    el.innerHTML = '<p>Der Stand ist zurückgesetzt.</p><button class="leise" data-aktion="reset-zurueck">Alten Stand zurückholen</button>';
    tipp('reset-zurueck', () => { holeZurueck(); zeigeReset(); });
  } else el.innerHTML = '<p>Noch nichts gespeichert.</p>';
}

// Was die nächste gemischte Schicht bringt
function mischung() {
  const l = schicht(STOFF, daten.fortschritt, { jetzt: jetzt(), laenge: 12, rnd: () => 0.5 });
  const neu = l.filter((s) => !daten.fortschritt[s.id]?.gesehen).length;
  return neu === l.length ? `${l.length} neue Akten` : neu ? `${l.length} Akten: ${neu} neu, ${l.length - neu} zur Wiederholung` : `${l.length} Akten zur Wiederholung`;
}

// ---------- Schicht ----------
function starte(bereich) {
  const liste = schicht(STOFF, daten.fortschritt, { jetzt: jetzt(), laenge: 12, bereich, rnd });
  const vorher = stand(STOFF, daten.fortschritt, BEREICHE).reduce((x, b) => x + b.sitzt, 0);
  lauf = { liste, pos: 0, ergebnisse: [], bereich, wiederholt: new Set(), sitztVorher: vorher };
  zeigeAkte();
}

function zeigeAkte() {
  if (lauf.pos >= lauf.liste.length) return zeigeEnde();
  const item = lauf.liste[lauf.pos];
  schritt = { item, phase: 'frage', erstOk: null };
  rendereAkte();
  if (item.t === 'diktat') sprich(item.s);
  else if (item.say) sprich(item.say);
}

function satzHtml(item, phase, wert = '') {
  // Gleiche Breite für alle kurzen Antworten, damit der Balken die Wortlänge nicht verrät.
  const breite = Math.max(...item.a.map((x) => x.length)) <= 13 ? 14 : 24;
  const feld = phase === 'richtig'
    ? `<span class="balken loest"><span class="text">${esc(wert)}</span></span>`
    : `<span class="balken${breite > 14 ? ' lang' : ''}${phase === 'richtig' ? ' frei' : ''}${phase === 'falsch' ? ' fehl' : ''}" style="--ch:${breite}"><input id="eingabe" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="Lücke ausfüllen${item.de ? ': ' + esc(item.de) : ''}" value="${esc(wert)}" ${phase === 'richtig' ? 'readonly' : ''}></span>`;
  if (item.t === 'fix') {
    return esc(item.s).replace(/\{([^}]*)\}/, (_, w) => `<s class="alt" aria-label="falsch: ${w}">${w}</s> ${feld}`);
  }
  return esc(item.s).replace('___', feld);
}

function kopfzeile() {
  const dots = lauf.liste.map((_, k) => {
    const e = lauf.ergebnisse[k];
    return `<i class="${k === lauf.pos ? 'jetzt' : e ? (e.ok ? 'ok' : 'nein') : ''}"></i>`;
  }).join('');
  return `<nav class="leiste">
    <button class="rund" data-aktion="archiv" aria-label="Zurück zum Archiv">${ICON.zu}</button>
    <span class="punkte" aria-label="Akte ${lauf.pos + 1} von ${lauf.liste.length}">${dots}</span>
    <span class="nr">${lauf.pos + 1}/${lauf.liste.length}</span>
  </nav>`;
}

function rendereAkte(wert = '') {
  const { item, phase } = schritt;
  const b = bereichVon(item.b);
  let inhalt;
  if (item.t === 'diktat') {
    const nr = item.id.split('-')[1];
    inhalt = `
      <p class="kicker"><span class="code">${item.b}</span> Abgefangene Sendung Nr. ${nr}</p>
      <div class="funk">
        <button class="abhoeren" data-aktion="hoeren" aria-label="Sendung abspielen">${ICON.play}<span>Abhören</span></button>
        <button class="neben" data-aktion="langsam" aria-label="Langsam abspielen">${ICON.slow}<span>langsam</span></button>
      </div>
      <p class="anweisung">Schreib genau auf, was du hörst. Satzzeichen zählen nicht, jedes Wort schon. So oft hören, wie du willst.</p>
      ${phase === 'frage' ? `<span class="balken block"><textarea id="eingabe" rows="3" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="Diktat">${esc(wert)}</textarea></span>` : ''}
      <div id="rueck"></div>`;
  } else {
    inhalt = `
      <p class="kicker"><span class="code">${item.b}</span> ${esc(b.name)}</p>
      ${item.de ? `<p class="de">${esc(item.de)}</p>` : ''}
      ${item.t === 'fix' && phase === 'frage' ? '<p class="anweisung">Das Durchgestrichene ist falsch. Schreib es richtig.</p>' : ''}
      <p class="satz">${satzHtml(item, phase, wert)}</p>
      ${item.say ? `<div class="funk klein"><button class="neben" data-aktion="wort" aria-label="Wort anhören">${ICON.play}<span>Wort</span></button><button class="neben" data-aktion="satzton" aria-label="Satz anhören">${ICON.play}<span>Satz</span></button></div>` : ''}
      <div id="rueck"></div>`;
  }
  const knopf = phase === 'frage' ? ['pruefen', 'Prüfen']
      : phase === 'falsch' ? ['pruefen', 'Abgeschrieben']
        : phase === 'nach' ? ['pruefen', 'Nachgeschrieben']
        : ['weiter', lauf.pos + 1 >= lauf.liste.length ? 'Schicht abschließen' : 'Nächste Akte'];
  app.innerHTML = `${kopfzeile()}
    <section class="blatt akte" data-screen="akte" data-item="${item.id}" data-phase="${phase}">
      ${inhalt}
      <div class="aktionen"><button class="haupt" data-aktion="${knopf[0]}" data-ga-action="${knopf[0]}">${knopf[1]}</button></div>
    </section>`;
  binde();
}

function binde() {
  loese();
  const { item } = schritt;
  app.querySelector('[data-aktion=archiv]').onclick = () => {
    if (lauf.ergebnisse.length) protokolliere();
    zeigeArchiv();
  };
  const an = (a, f) => { const el = app.querySelector(`[data-aktion=${a}]`); if (el) el.onclick = f; };
  an('hoeren', () => sprich(item.s));
  an('langsam', () => sprich(item.s, { langsam: true }));
  an('wort', () => sprich(item.say));
  an('satzton', () => sprich(item.s.replace('___', item.say)));
  an('pruefen', pruefe);
  an('weiter', weiter);
  const ein = document.getElementById('eingabe');
  if (ein) {
    ein.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (schritt.phase === 'richtig') weiter(); else pruefe();
      }
    });
  }
  if (schritt.phase === 'richtig') {
    const w = app.querySelector('[data-aktion=weiter]');
    w?.focus({ preventScroll: true });
  }
}

function fokus() {
  const ein = document.getElementById('eingabe');
  if (ein && !ein.readOnly) { ein.focus({ preventScroll: true }); const l = ein.value.length; ein.setSelectionRange?.(l, l); }
}

function pruefe() {
  const { item } = schritt;
  const ein = document.getElementById('eingabe');
  const wert = ein ? ein.value : '';

  if (item.t === 'diktat' && schritt.phase === 'nach') {
    const felder = [...app.querySelectorAll('.nach input')];
    let alle = true;
    for (const f of felder) {
      const ok = woerter(f.value).join(' ') === woerter(f.dataset.soll).join(' ');
      if (ok) { f.readOnly = true; f.parentElement.classList.add('frei'); }
      else { alle = false; f.classList.remove('wackeln'); void f.offsetWidth; f.classList.add('wackeln'); }
    }
    if (alle) {
      schritt.phase = 'richtig';
      const { r, wert: w } = schritt.diktat;
      rendereAkte();
      zeigeDiktatRueck(r, w, true);
    } else felder.find((f) => !f.readOnly)?.focus();
    return;
  }
  if (!wert.trim()) { ein?.focus(); return; }

  if (item.t === 'diktat') {
    const r = pruefeDiktat(wert, item.s);
    werte(r.ok);
    schritt.phase = r.ok ? 'richtig' : 'nach';
    schritt.diktat = { r, wert };
    rendereAkte();
    zeigeDiktatRueck(r, wert);
    if (!r.ok) app.querySelector('.nach input')?.focus({ preventScroll: true });
    return;
  }

  const r = pruefeAufgabe(wert, item, eigeneZu(item.id));
  if (schritt.phase === 'frage') {
    werte(r.ok);
    if (r.ok) {
      schritt.phase = 'richtig';
      rendereAkte(wert);
      rueck(`<p class="gut">Wiederhergestellt</p>${r.hinweis ? `<p class="regel">${esc(r.hinweis)}</p>` : ''}${r.eigene ? '<p class="varianten">Von dir als richtig gemerkt.</p>' : ''}${andere(item, wert)}${item.n && !r.hinweis ? `<p class="regel">${esc(item.n)}</p>` : ''}`);
    } else {
      schritt.phase = 'falsch';
      schritt.ziel = r.naechste;
      rendereAkte('');
      const diff = buchstabenDiff(wert, r.naechste).map(([art, t]) => art === 'gleich' ? esc(t) : `<mark>${esc(t)}</mark>`).join('');
      rueck(`<p class="korrektur"><span class="du">Du: <s>${esc(wert)}</s></span><span class="richtig">${diff}</span></p>
        ${andere(item, r.naechste)}
        ${item.n ? `<p class="regel">${esc(item.n)}</p>` : ''}
        <p class="anweisung">Schreib es einmal richtig in den Balken. Die Akte kommt in dieser Schicht noch einmal.</p>
        ${EINSPRUCH.has(item.b) ? '<p class="einspruch"><button class="leise" data-aktion="einspruch">War auch richtig</button></p>' : ''}`);
      const k = app.querySelector('[data-aktion=einspruch]');
      if (k) k.onclick = () => einspruch(wert);
      fokus();
    }
  } else if (schritt.phase === 'falsch') {
    // Abschreiben: muss stimmen, zählt aber nicht als gewusst
    if (r.ok) {
      schritt.phase = 'richtig';
      const alt = document.getElementById('rueck').innerHTML;
      rendereAkte(wert);
      rueck(alt.replace(/<p class="einspruch">.*?<\/p>/, '').replace(/<p class="anweisung">.*?<\/p>/, '<p class="anweisung">Abgeschrieben. Später fragt das Archiv noch einmal nach.</p>'));
    } else {
      ein.classList.remove('wackeln'); void ein.offsetWidth; ein.classList.add('wackeln');
    }
  }
}

// Höchstens vier weitere Lösungen zeigen, die wichtigsten stehen vorn
function andere(item, wert) {
  const rest = item.a.filter((x) => norm(x) !== norm(wert)).slice(0, 4);
  return rest.length ? `<p class="varianten">Auch richtig: ${rest.map(esc).join(' · ')}</p>` : '';
}

// ---------- Einspruch: Das Spiel kennt nicht jede richtige Wendung ----------
// Nur wo es mehrere Lösungen geben kann; bei Rechtschreibung und Diktat nicht.
const EINSPRUCH = new Set(['G1', 'W1', 'W2', 'W3']);
const eigeneZu = (id) => daten.eigene?.[id] ?? [];
function einspruch(wert) {
  const { item, vorher, wiederholung } = schritt;
  daten.eigene = { ...daten.eigene, [item.id]: [...new Set([...eigeneZu(item.id), norm(wert)])] };
  // Fehler zurücknehmen: Eintrag von vorher, und beim ersten Versuch als gewusst werten
  if (!wiederholung) {
    daten.fortschritt[item.id] = nachAntwort(vorher, true, jetzt());
    lauf.wiederholt.delete(item.id);
    const k = lauf.liste.indexOf(item, lauf.pos + 1);
    if (k > -1) lauf.liste.splice(k, 1);
  } else daten.fortschritt[item.id] = vorher;
  lauf.ergebnisse[lauf.pos].ok = true;
  sichern();
  schritt.phase = 'richtig';
  rendereAkte(wert);
  rueck('<p class="gut">Wiederhergestellt</p><p class="anweisung">Fehler zurückgenommen, deine Antwort ist gemerkt. In den Einstellungen steht sie unter „Deine Einsprüche“, damit du sie prüfen lassen kannst.</p>');
}

function zeigeDiktatRueck(r, wert, nachFertig = false) {
  if (!r.ok) {
    const zeile = r.woerter.filter((w) => w.art !== 'zuviel').map((w) => {
      if (w.art === 'gleich') return esc(w.wort);
      return nachFertig
        ? `<span class="balken loest"><span class="text">${esc(w.wort)}</span></span>`
        : `<span class="balken" style="--ch:${Math.max(4, w.wort.length + 2)}"><input type="text" data-soll="${esc(w.wort)}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" aria-label="Wort nachschreiben"></span>`;
    }).join(' ');
    var nach = `<p class="anweisung">${nachFertig ? 'Nachgeschrieben. Die Sendung kommt in dieser Schicht noch einmal.' : 'Schreib die geschwärzten Wörter einmal richtig nach.'}</p><p class="satz nach">${zeile}</p>`;
  }
  const ws = r.woerter.map((w) => {
    if (w.art === 'gleich') return `<span class="w ok">${esc(w.wort)}</span>`;
    if (w.art === 'fehlt') return `<span class="w fehlt" title="fehlt">${esc(w.wort)}</span>`;
    if (w.art === 'zuviel') return `<span class="w zuviel"><s>${esc(w.du)}</s></span>`;
    return `<span class="w falsch"><s>${esc(w.du)}</s> ${esc(w.wort)}</span>`;
  }).join(' ');
  rueck(`<p class="${r.ok ? 'gut' : 'mittel'}">${r.ok ? 'Entschlüsselt' : `${r.richtig} von ${r.gesamt} Wörtern genau richtig.`}</p>
    <p class="diktat-ergebnis">${ws}</p>
    ${r.ok ? '' : `<p class="regel">Achte auf: ${esc(schritt.item.n)}</p>${nach}`}
    <p class="leise">Deine Fassung: ${esc(wert)}</p>`);
  app.querySelectorAll('.nach input').forEach((f, k, alle) => f.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const n = [...alle].slice(k + 1).find((x) => !x.readOnly);
    if (n && !f.value.trim()) return;
    n ? n.focus() : pruefe();
  }));
}

function rueck(html) { const el = document.getElementById('rueck'); if (el) el.innerHTML = html; loese(); }
function loese() { requestAnimationFrame(() => requestAnimationFrame(() => app.querySelectorAll('.balken.loest:not(.frei)').forEach((b) => b.classList.add('frei')))); }

function werte(ok) {
  const { item } = schritt;
  if (schritt.erstOk !== null) return;
  schritt.erstOk = ok;
  const wiederholung = lauf.wiederholt.has(item.id);
  schritt.vorher = daten.fortschritt[item.id];
  schritt.wiederholung = wiederholung;
  // Eine Wiederholung in derselben Schicht hebt die Kiste nicht über 1 hinaus.
  if (!wiederholung || !ok) daten.fortschritt[item.id] = nachAntwort(daten.fortschritt[item.id], ok, jetzt());
  lauf.ergebnisse[lauf.pos] = { id: item.id, ok, wiederholung };
  if (!ok && !wiederholung) {
    lauf.wiederholt.add(item.id);
    const ziel = Math.min(lauf.liste.length, lauf.pos + 4);
    lauf.liste.splice(ziel, 0, item);
  }
  sichern();
}

function weiter() {
  stopp();
  lauf.pos += 1;
  zeigeAkte();
  fokus();
}

function protokolliere() {
  const erste = lauf.ergebnisse.filter((e) => e && !e.wiederholung);
  daten.schichten.push({ zeit: jetzt(), bereich: lauf.bereich, richtig: erste.filter((e) => e.ok).length, gesamt: erste.length });
  daten.schichten = daten.schichten.slice(-200);
  sichern();
}

function zeigeEnde() {
  protokolliere();
  const st = stand(STOFF, daten.fortschritt, BEREICHE);
  const alleN = st.reduce((x, b) => x + b.gesamt, 0), sitztN = st.reduce((x, b) => x + b.sitzt, 0);
  const beruehrt = [...new Set(lauf.ergebnisse.filter(Boolean).map((e) => STOFF.find((s) => s.id === e.id).b))];
  const erste = lauf.ergebnisse.filter((e) => e && !e.wiederholung);
  const ok = erste.filter((e) => e.ok).length;
  const neuSitzt = [...new Set(erste.map((e) => e.id))].filter((id) => zustand(daten.fortschritt[id]) === 'sitzt');
  const offen = [...new Set(erste.filter((e) => !e.ok).map((e) => e.id))].map((id) => STOFF.find((s) => s.id === id));
  app.innerHTML = `
  <section class="blatt ende" data-screen="ende">
    <p class="stempel klein">Schicht beendet</p>
    <div class="gesamt"><span class="zahl">${ok}</span><span class="von">von ${erste.length} Akten beim ersten Versuch richtig</span></div>
    <p class="bilanz">Im Archiv: <b>${sitztN}</b> von ${alleN} Stellen sicher lesbar${lauf.sitztVorher !== undefined && sitztN > lauf.sitztVorher ? ` <span class="plus">+${sitztN - lauf.sitztVorher}</span>` : ""}</p>
    <ol class="stand kurz">${st.filter((b) => beruehrt.includes(b.id)).map((b) => `<li><div class="zeile"><span class="code">${b.id}</span><span class="name">${esc(b.name)}</span><span class="marks" aria-hidden="true">${balkenZeile(b)}</span><span class="zaehl"><b>${b.sitzt}</b>/${b.gesamt}</span></div></li>`).join("")}</ol>
    ${neuSitzt.length ? `<p>Jetzt sicher lesbar: ${neuSitzt.map((id) => `<b>${esc(antwortVon(id))}</b>`).join(', ')}</p>` : ''}
    ${offen.length ? `<h2>Noch geschwärzt</h2><ul class="offen">${offen.map((s) => `<li><span class="code">${s.b}</span> ${esc(antwortVon(s.id))}</li>`).join('')}</ul>` : ''}
    <div class="aktionen">
      <button class="haupt" data-aktion="nochmal" data-ga-action="nochmal">Noch eine Schicht</button>
      <button class="zweit" data-aktion="archiv" data-ga-action="archiv">Zum Archiv</button>
    </div>
  </section>`;
  app.querySelector('[data-aktion=nochmal]').onclick = () => starte(lauf.bereich);
  app.querySelector('[data-aktion=archiv]').onclick = zeigeArchiv;
  lauf = { ...lauf, fertig: true };
}

function antwortVon(id) {
  const s = STOFF.find((x) => x.id === id);
  return s.t === 'diktat' ? s.s : s.a[0];
}

// ---------- Prüf-Schnittstelle (für automatische Tests) ----------
window.__GA_READY__ = false;
window.__SPIEL__ = {
  stoff: STOFF,
  daten: () => JSON.parse(JSON.stringify(daten)),
  schritt: () => schritt && { id: schritt.item.id, phase: schritt.phase, antwort: schritt.item.a[0] },
  lauf: () => lauf && { pos: lauf.pos, laenge: lauf.liste.length, ids: lauf.liste.map((s) => s.id) },
  stimme: () => stimmenName(),
  probe: (ids) => { lauf = { liste: ids.map((i) => STOFF.find((s) => s.id === i)), pos: 0, ergebnisse: [], bereich: null, wiederholt: new Set() }; zeigeAkte(); },
  zuruecksetzen: () => { localStorage.removeItem(SPEICHERPLATZ); daten = laden(); zeigeArchiv(); },
};

// ---------- Peiler: das Abhörgerät läuft im Hintergrund mit ----------
// Rein atmosphärisch: zählt den Empfang hoch und zeichnet ein ruhiges Signal. Kein Zeitdruck, keine Wertung.
let puls = 0;
const peiler = document.createElement('div');
peiler.className = 'peiler';
peiler.setAttribute('aria-hidden', 'true');
peiler.innerHTML = '<i class="rec"></i>' + '<b></b>'.repeat(7) + '<span>Empfang</span>';
document.body.append(peiler);
function pegel() {
  peiler.querySelectorAll('b').forEach((el, k) => {
    const x = Math.sin(puls * 1.7 + k * 1.3) + Math.sin(puls * 0.6 + k * 2.1);
    el.style.setProperty('--h', (0.25 + 0.75 * Math.abs(x) / 2).toFixed(2));
  });
}
function ticke() { puls++; pegel(); }
pegel();
// Im Prüfmodus der Agenten (?fast=1) bleibt der Zustand still, sonst tickt der Empfang jede Sekunde.
if (params.get('fast') !== '1') setInterval(ticke, 1000);

// Game-Anything-Schnittstelle (Game API v1) für automatische Prüfungen
const bildschirm = () => document.querySelector('[data-screen]')?.dataset.screen;
const klick = (a) => document.querySelector(`[data-aktion=${a}]`)?.click();
const WARTEN = { id: 'warten', label: 'Empfang abhören', idle: true, input: { kind: 'time', everyMs: 1000 } };
function aktionen() {
  const scr = bildschirm();
  if (scr === 'archiv') return [{ id: 'start', label: 'Schicht beginnen', type: 'start' }, WARTEN];
  if (scr === 'einstellungen') return [{ id: 'archiv' }, WARTEN];
  if (scr === 'ende') return [{ id: 'nochmal', type: 'start' }, { id: 'archiv' }, WARTEN];
  const p = schritt?.phase, l = [];
  if (p === 'frage') l.push({ id: 'antwort-richtig', type: 'antwort', input: { kind: 'text' } }, { id: 'antwort-falsch', type: 'antwort', input: { kind: 'text' } });
  if (p === 'falsch' || p === 'nach') l.push({ id: 'abschreiben' });
  if (p === 'richtig') l.push({ id: 'weiter' });
  l.push(WARTEN);
  return l;
}
function tue(a) {
  const id = typeof a === 'string' ? a : a?.id;
  const it = schritt?.item, ein = document.getElementById('eingabe');
  if (id === 'warten') return ticke();
  if (id === 'start') return klick('start');
  if (id === 'nochmal' || id === 'archiv' || id === 'weiter') return klick(id);
  if (id === 'antwort-richtig' && ein) { ein.value = it.a[0]; return pruefe(); }
  if (id === 'antwort-falsch' && ein) { ein.value = it.t === 'diktat' ? it.s.split(' ').slice(1).join(' ') : it.a[0].slice(0, -1) + 'x'; return pruefe(); }
  if (id === 'abschreiben') { if (ein) ein.value = schritt.ziel || it.a[0]; document.querySelectorAll('.nach input').forEach((f) => (f.value = f.dataset.soll)); return pruefe(); }
}
window.__GA__ = {
  version: 1,
  reset(seed = 1) { puls = 0; pegel(); SPEICHERPLATZ = 'unredacted.pruef'; localStorage.removeItem(SPEICHERPLATZ); daten = laden(); rnd = zufall(seed); zeigeArchiv(); },
  state() { return { puls, bildschirm: bildschirm() || null, item: schritt?.item.id ?? null, bereich: schritt?.item.b ?? null, phase: schritt?.phase ?? null, pos: lauf?.pos ?? null, sitzt: stand(STOFF, daten.fortschritt, BEREICHE).map((b) => [b.id, b.sitzt, b.gesamt]) }; },
  status: () => 'playing',
  legalActions: aktionen,
  step: tue,
  progress() { const st = stand(STOFF, daten.fortschritt, BEREICHE); return st.reduce((x, b) => x + b.sitzt, 0) / STOFF.length; },
  snapshot: () => JSON.parse(JSON.stringify(daten)),
  restore(snap) { daten = { fortschritt: {}, schichten: [], ...snap }; sichern(); zeigeArchiv(); },
  actionTags(a) { const id = typeof a === 'string' ? a : a?.id; const b = schritt?.item.b; if (!b) return []; return id === 'antwort-richtig' ? [b + ':follow'] : id === 'antwort-falsch' ? [b + ':violate'] : []; },
  phase: () => bildschirm() === 'akte' ? schritt?.item.b ?? 'akte' : bildschirm(),
};

let nachUpdate = null;
try { nachUpdate = sessionStorage.getItem(NACH_UPDATE); sessionStorage.removeItem(NACH_UPDATE); } catch { /* privat */ }
if (nachUpdate) zeigeEinstellungen(+nachUpdate <= VERSION.nr ? `Fertig. Du hast jetzt Version ${VERSION.nr}.` : 'Die neue Version ist noch nicht gestartet. Tipp noch einmal auf „Aktualisieren“.');
else zeigeArchiv();
window.__GA_READY__ = true;

if ('serviceWorker' in navigator && location.protocol !== 'file:' && !params.has('nosw')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  pruefeVersion();
  // Die App bleibt auf dem iPad oft im Hintergrund offen: beim Zurückkommen neu nachsehen.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pruefeVersion(); });
}
