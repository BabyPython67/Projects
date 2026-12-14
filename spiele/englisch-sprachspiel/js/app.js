import { BEREICHE, STOFF } from './stoff.js';
import { pruefeLuecke, pruefeDiktat, buchstabenDiff, nachAntwort, zustand, stand, schicht, zufall } from './logik.js';
import { sprich, tonDa, stimmenName, stopp } from './ton.js';

const SCHLUESSEL = 'unredacted.v1';
const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const rnd = params.has('seed') ? zufall(+params.get('seed')) : Math.random;
const jetzt = () => Date.now();

// ---------- Speicher ----------
function laden() {
  try { return { fortschritt: {}, schichten: [], ...JSON.parse(localStorage.getItem(SCHLUESSEL) || '{}') }; }
  catch { return { fortschritt: {}, schichten: [] }; }
}
let daten = laden();
function sichern() {
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(daten)); } catch { /* voll oder privat */ }
}
navigator.storage?.persist?.().catch(() => {});

// ---------- Spielzustand ----------
let lauf = null; // { liste, pos, ergebnisse: [{id, ok}], bereich, wiederholt:Set }
let schritt = null; // { item, phase: 'anker'|'frage'|'falsch'|'richtig', versuch, erstOk }

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const bereichVon = (id) => BEREICHE.find((b) => b.id === id);
const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
  slow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5.5v13l7-6.5zM13 5.5v13l7-6.5z" fill="currentColor" opacity=".9"/></svg>',
  zu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};

// ---------- Archiv (Start und Stand) ----------
function balkenZeile(b) {
  const marks = b.zustaende.map((z, k) => {
    const item = STOFF.find((s) => s.id === z.id);
    const w = item.t === 'diktat' ? 46 : Math.min(40, 12 + Math.max(...item.a.map((x) => x.length)) * 1.6);
    return `<i class="m m-${z.z}" style="--w:${w.toFixed(0)}px" title="${esc(z.id)}"></i>`;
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
      <p class="stempel">Unredacted</p>
      <p class="unter">Englisch · Sprache und Hörverstehen${tage > 0 ? ` · Klausur in ${tage} ${tage === 1 ? 'Tag' : 'Tagen'}` : ''}</p>
    </header>
    <p class="praemisse">Die Akten der Republik sind geschwärzt. Du stellst sie wieder her: Wort für Wort, richtig geschrieben. Was einmal sitzt, bleibt lesbar.</p>
    <div class="gesamt"><span class="zahl">${sitzt}</span><span class="von">von ${alle} Stellen wiederhergestellt</span></div>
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
    <p class="legende"><i class="m m-offen"></i> geschwärzt <i class="m m-wackelig"></i> wackelig <i class="m m-sitzt"></i> sitzt (dreimal mit Abstand richtig)</p>
    <div class="aktionen">
      <button class="haupt" data-aktion="start" data-ga-action="start">Schicht beginnen</button>
      <span class="hinweis">12 Akten, gemischt, ohne Zeitdruck${heuteN ? ` · heute ${heuteN} ${heuteN === 1 ? 'Schicht' : 'Schichten'}` : ''}</span>
    </div>
    <p class="fuss">Tipp auf einen Bereich, um nur ihn zu üben. Der Stand bleibt auf diesem Gerät gespeichert, auch wenn du den Tab schließt. ${tonDa() ? '' : '<b>Dieser Browser hat keine Sprachausgabe; das Diktat bleibt stumm.</b>'}</p>
  </section>`;
  app.querySelector('[data-aktion=start]').onclick = () => starte(null);
  app.querySelectorAll('[data-bereich]').forEach((el) => (el.onclick = () => starte(el.dataset.bereich)));
  window.scrollTo(0, 0);
}

// ---------- Schicht ----------
function starte(bereich) {
  const liste = schicht(STOFF, daten.fortschritt, { jetzt: jetzt(), laenge: 12, bereich, rnd });
  lauf = { liste, pos: 0, ergebnisse: [], bereich, wiederholt: new Set() };
  zeigeAkte();
}

function zeigeAkte() {
  if (lauf.pos >= lauf.liste.length) return zeigeEnde();
  const item = lauf.liste[lauf.pos];
  const neuR1 = item.b === 'R1' && !daten.fortschritt[item.id]?.gesehen && !lauf.wiederholt.has(item.id);
  schritt = { item, phase: neuR1 ? 'anker' : 'frage', erstOk: null };
  rendereAkte();
  if (item.t === 'diktat') sprich(item.s);
  else if (item.say) sprich(neuR1 ? item.s.replace('___', item.say) : item.say);
}

function satzHtml(item, phase, wert = '') {
  const breite = Math.max(7, Math.ceil((Math.max(...item.a.map((x) => x.length)) + 3) / 3) * 3);
  const feld = phase === 'anker'
    ? `<span class="balken frei anker"><span class="text">${esc(item.a[0])}</span></span>`
    : `<span class="balken${phase === 'richtig' ? ' frei' : ''}${phase === 'falsch' ? ' fehl' : ''}" style="--ch:${breite}"><input id="eingabe" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="Lücke ausfüllen: ${esc(item.de)}" value="${esc(wert)}" ${phase === 'richtig' ? 'readonly' : ''}></span>`;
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
      <p class="de">${esc(item.de)}</p>
      <p class="satz">${satzHtml(item, phase, wert)}</p>
      ${item.say ? `<div class="funk klein"><button class="neben" data-aktion="wort" aria-label="Wort anhören">${ICON.play}<span>Wort</span></button><button class="neben" data-aktion="satzton" aria-label="Satz anhören">${ICON.play}<span>Satz</span></button></div>` : ''}
      ${phase === 'anker' ? '<p class="anweisung">Neues Hörwort. Sieh es dir einmal genau an und hör es dir an. Dann wird es geschwärzt, und du schreibst es selbst.</p>' : ''}
      <div id="rueck"></div>`;
  }
  const knopf = phase === 'anker' ? ['schwaerzen', 'Schwärzen und selbst schreiben']
    : phase === 'frage' ? ['pruefen', 'Prüfen']
      : phase === 'falsch' ? ['pruefen', 'Abgeschrieben']
        : ['weiter', lauf.pos + 1 >= lauf.liste.length ? 'Schicht abschließen' : 'Nächste Akte'];
  app.innerHTML = `${kopfzeile()}
    <section class="blatt akte" data-screen="akte" data-item="${item.id}" data-phase="${phase}">
      ${inhalt}
      <div class="aktionen"><button class="haupt" data-aktion="${knopf[0]}" data-ga-action="${knopf[0]}">${knopf[1]}</button></div>
    </section>`;
  binde();
}

function binde() {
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
  an('schwaerzen', () => { schritt.phase = 'frage'; rendereAkte(); fokus(); });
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
  if (!wert.trim()) { ein?.focus(); return; }

  if (item.t === 'diktat') {
    const r = pruefeDiktat(wert, item.s);
    werte(r.ok);
    schritt.phase = 'richtig';
    rendereAkte();
    zeigeDiktatRueck(r, wert);
    return;
  }

  const r = pruefeLuecke(wert, item.a);
  if (schritt.phase === 'frage') {
    werte(r.ok);
    if (r.ok) {
      schritt.phase = 'richtig';
      rendereAkte(wert);
      rueck(`<p class="gut">Wiederhergestellt.</p>${andere(item, wert)}${item.n ? `<p class="regel">${esc(item.n)}</p>` : ''}`);
    } else {
      schritt.phase = 'falsch';
      schritt.ziel = r.naechste;
      rendereAkte('');
      const diff = buchstabenDiff(wert, r.naechste).map(([art, t]) => art === 'gleich' ? esc(t) : `<mark>${esc(t)}</mark>`).join('');
      rueck(`<p class="korrektur"><span class="du">Du: <s>${esc(wert)}</s></span><span class="richtig">${diff}</span></p>
        ${item.a.length > 1 ? `<p class="varianten">Auch richtig: ${item.a.filter((x) => x !== r.naechste).map(esc).join(' · ')}</p>` : ''}
        ${item.n ? `<p class="regel">${esc(item.n)}</p>` : ''}
        <p class="anweisung">Schreib es einmal richtig in den Balken. Die Akte kommt in dieser Schicht noch einmal.</p>`);
      fokus();
    }
  } else if (schritt.phase === 'falsch') {
    // Abschreiben: muss stimmen, zählt aber nicht als gewusst
    if (pruefeLuecke(wert, item.a).ok) {
      schritt.phase = 'richtig';
      const alt = document.getElementById('rueck').innerHTML;
      rendereAkte(wert);
      rueck(alt.replace(/<p class="anweisung">.*?<\/p>/, '<p class="anweisung">Abgeschrieben. Später fragt das Archiv noch einmal nach.</p>'));
    } else {
      ein.classList.remove('wackeln'); void ein.offsetWidth; ein.classList.add('wackeln');
    }
  }
}

function andere(item, wert) {
  const rest = item.a.filter((x) => x.toLowerCase() !== wert.trim().toLowerCase());
  return item.a.length > 1 && rest.length ? `<p class="varianten">Auch richtig: ${rest.map(esc).join(' · ')}</p>` : '';
}

function zeigeDiktatRueck(r, wert) {
  const ws = r.woerter.map((w) => {
    if (w.art === 'gleich') return `<span class="w ok">${esc(w.wort)}</span>`;
    if (w.art === 'fehlt') return `<span class="w fehlt" title="fehlt">${esc(w.wort)}</span>`;
    if (w.art === 'zuviel') return `<span class="w zuviel"><s>${esc(w.du)}</s></span>`;
    return `<span class="w falsch"><s>${esc(w.du)}</s> ${esc(w.wort)}</span>`;
  }).join(' ');
  rueck(`<p class="${r.ok ? 'gut' : 'mittel'}">${r.ok ? 'Sendung vollständig entschlüsselt.' : `${r.richtig} von ${r.gesamt} Wörtern genau richtig.`}</p>
    <p class="diktat-ergebnis">${ws}</p>
    ${r.ok ? '' : `<p class="regel">Achte auf: ${esc(schritt.item.n)}</p><p class="anweisung">Die Sendung kommt in dieser Schicht noch einmal.</p>`}
    <p class="leise">Deine Fassung: ${esc(wert)}</p>`);
}

function rueck(html) { const el = document.getElementById('rueck'); if (el) el.innerHTML = html; }

function werte(ok) {
  const { item } = schritt;
  if (schritt.erstOk !== null) return;
  schritt.erstOk = ok;
  const wiederholung = lauf.wiederholt.has(item.id);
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
  const erste = lauf.ergebnisse.filter((e) => e && !e.wiederholung);
  const ok = erste.filter((e) => e.ok).length;
  const neuSitzt = [...new Set(erste.map((e) => e.id))].filter((id) => zustand(daten.fortschritt[id]) === 'sitzt');
  const offen = [...new Set(erste.filter((e) => !e.ok).map((e) => e.id))].map((id) => STOFF.find((s) => s.id === id));
  app.innerHTML = `
  <section class="blatt ende" data-screen="ende">
    <p class="stempel klein">Schicht beendet</p>
    <div class="gesamt"><span class="zahl">${ok}</span><span class="von">von ${erste.length} Akten beim ersten Versuch richtig</span></div>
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
  zuruecksetzen: () => { localStorage.removeItem(SCHLUESSEL); daten = laden(); zeigeArchiv(); },
};

zeigeArchiv();
window.__GA_READY__ = true;

if ('serviceWorker' in navigator && location.protocol !== 'file:' && !params.has('nosw')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
