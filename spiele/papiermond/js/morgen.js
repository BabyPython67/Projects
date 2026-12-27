// Der Morgen: was die Nacht gebracht hat, Schritt für Schritt erzählt, dann das nächste Papier.
import * as G from './geo.js';
import * as R from './regeln.js';
import * as B from './bild.js';
import * as K from './klang.js';
import { besterZug } from './bot.js';
import { leinwand } from './malen.js';
import { schnittForm } from './schmuck.js';
import { bogenAuf, papiere, papierKopf } from './boegen.js';
import { sage, leiste } from './leiste.js';
import { A, $, zahl, esc, komma } from './kern.js';
import { sichern, tischAuf, begruessen, teilen, szenenWechsel } from './spiel.js';
import { platzMachen } from './nacht.js';
import { feiern, finale } from './feier.js';
export { feiern, finale };
import { zugFalten, zugSchneiden, klappenZeigen, einpassen, neuMalen, geistSetzen, leeren } from './tisch.js';
import * as K2 from './kern.js';

export function rat(e) { // woran es lag, das Teuerste zuerst
  const l = [], st = Object.values(e.status), n = x => st.filter(y => y === x).length;
  e.schnitte.forEach((k, i) => { if (k.geweckt.length && k.treffer.length > 1) l.push([k.summe * (k.treffer.length - 1) * e.mal, `Schnitt ${i + 1} hat einen Schläfer geweckt. Seine Kette riss, sonst hätte sie ×${k.treffer.length} gezählt.`, `Schnitt ${i + 1} hat einen Schläfer geweckt.`]); });
  if (e.hell < .75) l.push([e.tau * (1 / e.hell - 1) * .6, `Der Mond war weit offen, Leuchtkraft nur ×${faktor(e.hell)}. ${e.neu?.length ? 'Gut zum Säen. Für viel Tau' : 'Für mehr Tau'} schneide enger um die Blüten.`, 'Enge Schnitte leuchten heller.']);
  if (n('knapp')) l.push([n('knapp') * e.tau / Math.max(2, e.blueten), n('knapp') === 1 ? 'Eine Blüte wurde nur gestreift. Sie zählt erst, wenn sie fast ganz im Loch liegt.' : `${n('knapp')} Blüten wurden nur gestreift. Sie zählen erst, wenn sie fast ganz im Loch liegen.`, n('knapp') === 1 ? 'Eine Blüte wurde nur gestreift.' : `${n('knapp')} Blüten wurden nur gestreift.`]);
  const dunkel = e.vorher.filter(p => p.art === 'b' && !p.ruht && e.status[p.id] === 'dunkel').length;
  if (dunkel > 1) l.push([dunkel * e.tau / Math.max(2, e.blueten) * .7, `${dunkel} offene Blüten blieben im Dunkeln. Such Falze, die mehr davon aufeinanderlegen.`, `${dunkel} offene Blüten blieben im Dunkeln.`]);
  if (n('zu') > 1) l.push([n('zu') * e.tau / Math.max(2, e.blueten) * .4, `${n('zu')} getroffene Knospen ruhten noch.`]);
  const st0 = e.vorher.filter(p => p.art === 'x' && e.status[p.id] !== 'auf').length, kr = e.vorher.filter(p => p.art === 'v' && e.status[p.id] === 'geweckt').length;
  if (st0) l.push([e.tau * st0 * .5, `${st0 === 1 ? 'Ein Stern blieb' : `${['', '', 'Zwei', 'Drei'][st0]} Sterne blieben`} im Dunkeln. Jeder hätte seinen Schnitt verdoppelt, am meisten den mit der längsten Kette.`, `${st0 === 1 ? 'Ein Stern blieb' : `${['', '', 'Zwei', 'Drei'][st0]} Sterne blieben`} im Dunkeln.`]);
  if (kr) l.push([e.tau * .4, `${kr === 1 ? 'Ein Kranich ist aufgeflogen' : `${['', '', 'Zwei', 'Drei'][kr]} Kraniche sind aufgeflogen`}, ohne etwas dazulassen.`, `${kr === 1 ? 'Ein Kranich ist aufgeflogen' : `${['', '', 'Zwei', 'Drei'][kr]} Kraniche sind aufgeflogen`}.`]);
  if (n('allein')) l.push([e.tau * .3, 'Ein Zwilling stand allein im Licht. Leg die beiden aufeinander, dann trifft sie derselbe Schnitt.', 'Ein Zwilling stand allein im Licht.']);
  if (n('wenig')) l.push([e.tau, 'Die Königin stand im Licht, aber der Schnitt traf zu wenige andere Blüten.', 'Die Königin will mehr Blüten um sich.']);
  if (n('falsch')) l.push([e.tau * .25, 'Eine Zählblume wurde vom falschen Schnitt getroffen. Ihre Zahl sagt, der wievielte es sein muss.', 'Eine Zählblume traf der falsche Schnitt.']);
  if (n('verbrannt')) l.push([e.tau * .1, 'Ein Glimmerpilz stand im Licht und verging. Er will dicht daneben stehen.', 'Ein Glimmerpilz verging im Licht.']);
  l.sort((a, b) => b[0] - a[0]); return l.slice(0, 2).map(x => [x[1], x[2] || x[1]]);
}
const faktor = x => Math.abs(x - Math.round(x)) < .0005 || x >= 100 ? zahl(x) : komma(x, x < 10 ? 2 : 1); // zwei Stellen lesen sich schnell und reichen zum Nachrechnen
const malText = (e, S) => { const l = ['Papier', S.falze ? 'Blatt' : '', e.ausbauVorher.licht ? 'Mondlicht' : '', ['wind', 'wald'].some(x => R.eig(S, x)) ? 'Land' : ''].filter(Boolean); return l.join(', '); };

let letzter = null, reihen = [], uhren = [], fertigMachen = null;
export const letzterMorgen = () => letzter;
const spaeter = (f, ms) => uhren.push(setTimeout(f, ms));

export function morgen() {
  const { S, N } = A, e = N.e, tag = e.tag, h = $('morgen'), tipps = rat(e); letzter = e; uhren.forEach(clearTimeout); uhren = [];
  const rekord = !tag && S.nacht > 4 && e.tau >= S.best.tau && e.tau, eng = Math.min(A.W, A.H) < 500, viele = e.schnitte.length > (eng && S.nacht > 7 ? 1 : 3), rest = e.mal / e.hell;
  const fruh = !tag && S.nacht <= 4; // in den ersten Nächten steht dabei, was gemeint ist
  const bluete = k => k.treffer.length ? `${k.treffer.length}<span class="wort"> ${k.treffer.length === 1 ? 'Blüte' : 'Blüten'}</span><i class="bl"></i>` : viele && leer.length > 1 ? `${leer.length}× Boden` : 'nur Boden';
  const keime = (e.neu?.length || 0) - (e.gaben || 0), dazu = [rekord ? '<span class="rekord">So viel wie noch nie</span>' : '', e.gaben ? `<span class="rekord">${e.gaben === 1 ? 'Ein Kranich lässt eine Blüte da' : `${['', '', 'Zwei', 'Drei'][e.gaben]} Kraniche lassen Blüten da`}</span>` : '', keime ? `<span>${keime} ${keime === 1 ? 'neuer Keim' : 'neue Keime'}${fruh ? ', wo Licht auf Boden fiel' : ''}</span>` : ''].filter(Boolean), erster = e.schnitte.findIndex(k => k.treffer.length);
  const leer = e.schnitte.flatMap((k, i) => k.treffer.length ? [] : [i]); reihen = e.schnitte.map((k, i) => i).filter(i => !viele || !leer.slice(1).includes(i)); // Schnitte ins Leere stehen in einer Zeile zusammen, sobald es viele sind
  h.innerHTML = `<div class="lauf">
    <p class="ertrag"><b id="m-zahl">0</b><span>${tag ? 'im Mond des Tages' : 'Tau'}</span></p>${dazu.length ? `<p class="dazu">${dazu.join('')}</p>` : ''}
    <div class="rechnung${viele ? ' viele' : ''}">${reihen.map(i => [e.schnitte[i], i]).map(([k, i]) => `<div class="zeile${k.treffer.length ? '' : ' leer'}">${schnittForm(e.mond.schnitte[i], e.mond.falze)}<span>${bluete(k)}${k.geweckt.length && !viele ? '<em class="schlecht">Kette gerissen</em>' : ''}</span><b>${k.treffer.length ? `${k.summe < 1000 && k.summe % 1 ? komma(k.summe) : zahl(k.summe)} × ${String(k.kette).replace('.', ',')}${k.sterne?.length ? `<i class="stern" aria-label="Sterne"></i>× ${2 ** k.sterne.length}` : ''}${viele && k.geweckt.length ? '<small class="schlecht">gerissen</small>' : i === erster ? `<small class="hinweis">${e.mond.papier === 'gold' ? 'Kette doppelt' : 'Wert × Kette'}</small>` : ''}` : ''}</b></div>`).join('')}
      <div class="zeile mal${viele && reihen.length % 2 ? ' mit' : ''}"><i class="mondlein" style="--hell:${Math.min(1, e.hell / 3).toFixed(2)}"></i><span>Leuchtkraft${fruh ? '<em>Kleine Löcher leuchten heller</em>' : ''}</span><b>× ${faktor(e.hell)}</b></div>
      ${tag || Math.abs(rest - 1) < .005 ? '' : `<div class="zeile mal"><i class="blaettlein"></i><span>${malText(e, S)}${fruh ? `<em>${R.PAPIERE[e.mond.papier].name}: ${R.PAPIERE[e.mond.papier].plus}</em>` : ''}</span><b>× ${faktor(rest)}</b></div>`}</div>
    <div class="rat">${tipps.length ? tipps.map(([t, kurz]) => `<p data-kurz="${kurz}">${t}</p>`).join('') : '<p class="gut">Sauber geschnitten.</p>'}${tag ? '<p id="meister" class="klein">Ich rechne nach, was möglich war …</p>' : ''}${tag && e.gab ? `<p class="gut">Dafür kommen ${zahl(e.gab)} Tau in dein Land.</p>` : ''}</div></div>
    <div id="papierwahl"></div><div class="reihe" id="m-knoepfe"></div>`;
  const r = $('m-knoepfe'), knopf = (t, f, k = 'neben') => { const b = document.createElement('button'); b.className = k; b.textContent = t; b.onclick = f; r.append(b); return b; };
  if (!tag && S.nacht > 3) knopf('Was wäre gegangen?', b => zeigenStart(e, b.currentTarget));
  if (tag) {
    knopf('Bild teilen', () => teilen({ ...e.mond, land: S.land.nr }, `Mein Papiermond vom ${S.tag.name.split('-').reverse().join('.')}: ${zahl(S.tag.best)}`)); setTimeout(() => meisterwert(), 60);
    if (S.tag.versuche < 3) knopf('Noch ein Versuch', () => { R.tagOeffnen(S, S.tag.name); tischAuf(); }); knopf('Zurück in mein Land', tischAuf, 'haupt');
  } else if (S.wahl) knopf('Weiter', () => feiern(e.erfuellt, () => { delete S.bericht; sichern(); bogenAuf('weiter'); }), 'haupt');
  else if (S.angebot.length) {
    $('papierwahl').innerHTML = `${papierKopf(S)}${papiere(S)}`;
    for (const b of h.querySelectorAll('.pap')) b.onclick = () => { papierNehmen(b.dataset.p); feiern(e.erfuellt, tischAuf); };
    if (kaufbar()) knopf('Tau ausgeben', () => bogenAuf('ausbau'));
  } else knopf('Nächster Mond', () => feiern(e.erfuellt, tischAuf), 'haupt');
  h.hidden = false; passend(h.firstChild); begruessen(); platzSuchen(); erzaehlen(h, e);
}
// Passt nicht alles hinein: erst ein Rat weniger, dann dichter gesetzt, dann eine höhere Karte. Nur was dann noch übersteht, läuft weich aus
function passend(l) {
  const h = l.parentElement, zuviel = () => l.scrollHeight - l.clientHeight - l.scrollTop > 3, p = [...l.querySelectorAll('.rat p')]; l.scrollTop = 0; h.classList.remove('eng', 'hoch');
  // Auf dem Handy bleibt so viel wie möglich vom Garten frei: ein Rat, und den kurz, wenn man das Spiel schon kennt
  const klein = Math.min(A.W, A.H) < 500, kuerzen = () => { for (const q of p) if (q.dataset.kurz) q.textContent = q.dataset.kurz; };
  if (p.length > 1 && (zuviel() || klein) && !p[1].id) p[1].remove(); if (klein && A.S.nacht > 12) kuerzen(); h.classList.toggle('eng', klein && A.S.nacht > 7); h.classList.toggle('knapp', klein && A.S.nacht > 7 && A.H < 700 && A.H > A.W);
  if (zuviel()) h.classList.add('eng'); if (zuviel()) kuerzen(); if (zuviel()) h.classList.add('hoch');
  const rand = () => l.classList.toggle('mehr', zuviel()); l.onscroll = rand; rand();
}
// Die Szene macht der Karte Platz: hochkant nach oben, quer zur Seite
export function platzSuchen(sofort) { const h = $('morgen'), { N } = A; if (N && !h.hidden) platzMachen(N.quer ? { x: h.offsetLeft } : { y: h.offsetTop }, sofort); } // offset…: ohne die Drehung beim Aufklappen
// Zeile um Zeile: Der Schnitt leuchtet auf, die Zahl wächst. Tippen zeigt sofort alles.
function erzaehlen(h, e) {
  const z = $('m-zahl'), zeilen = [...h.querySelectorAll('.rechnung .zeile')], n = reihen.length, summe = reihen.map(i => e.schnitte[i]).map(k => k.summe * k.kette * 2 ** (k.sterne?.length || 0)), stand = [], rest = e.mal / e.hell, dampf = Math.min(1, e.hell) * Math.min(1, rest); let s = 0;
  // Was dämpft, ist von Anfang an eingerechnet: So wächst die Zahl nur und läuft nie rückwärts
  for (const x of summe) stand.push(s += x * dampf); stand.push(s *= Math.max(1, e.hell)); if (zeilen.length > n + 1) stand.push(e.tau); stand[stand.length - 1] = e.tau;
  const alles = () => { uhren.forEach(clearTimeout); uhren = []; h.classList.add('fertig'); zeilen.forEach(q => q.classList.add('da')); z.textContent = zahl(e.tau); h.removeEventListener('pointerdown', alles); const b = A.S.bericht; if (b && !b.da) { if (b.erf.length) b.da = 1; else delete A.S.bericht; sichern(); } }; // erzählt ist erzählt, nur eine Feier steht vielleicht noch aus
  fertigMachen = alles; h.classList.remove('fertig'); if (A.ruhe || K2.PRUEF && K2.arg.has('tempo')) return alles();
  h.addEventListener('pointerdown', alles); const schritt = Math.max(150, 430 - n * 34); let alt = 0;
  zeilen.forEach((q, i) => spaeter(() => { q.classList.add('da'); hoch(z, alt, stand[i], schritt * .8); alt = stand[i]; if (i < n) K.zunge(K.stufe(Math.min(11, i * 2)), { v: summe[i] ? .28 : .1, weich: .4 }); else K.zunge(K.stufe(7 + (i - n) * 3), { v: .3, lang: 1.3 }); }, 640 + i * schritt));
  spaeter(alles, 640 + zeilen.length * schritt + 120);
}
function hoch(z, von, nach, d) { const t0 = performance.now(), lauf = t => { if (z.closest('.fertig') || !z.isConnected) return; const q = Math.max(0, Math.min(1, (t - t0) / d)), e = 1 - (1 - q) ** 3; z.textContent = zahl(von + (nach - von) * e); if (q < 1) requestAnimationFrame(lauf); }; requestAnimationFrame(lauf); }

export function papierNehmen(p) { R.papierWaehlen(A.S, p); A.S.angebot = []; sichern(); K.geraeusch('auf', { v: .5 }); }
const kaufbar = () => A.S.nacht >= 4 && Object.keys(R.AUSBAU).some(a => A.S.ausbau[a] < R.AUSBAU[a].max && R.kosten(A.S, a) <= A.S.tau);
function meisterwert() { const m = $('meister'), { S } = A; if (!m) return; const w = tagesMeister(S.tag.name); m.textContent = `Mein bester Mond für heute bringt ${zahl(w)}. Du hast ${Math.round(S.tag.best / w * 100)} % davon.`; }
const meister = {};
export function tagesMeister(name) { // für alle gleich, weil Zufall und Land aus dem Datum kommen
  if (meister[name]) return meister[name]; const s = R.neuesSpiel(1); R.tagOeffnen(s, name);
  return meister[name] = besterZug(s, R.zufall({ rng: R.streu('meister' + name) }), { kandidaten: 30, breite: 3, anlaeufe: 4 }).e.tau;
}

// ---------- „Was wäre gegangen?“ ----------
function zeigenStart(e, knopf) {
  fertigMachen?.(); if (!e.besser) { knopf.textContent = 'Ich überlege …'; knopf.disabled = true; }
  setTimeout(() => {
    const echt = A.S, t = JSON.parse(JSON.stringify({ ...echt, album: [], tag: null, wahl: null, land: { ...echt.land, wasser: null } })); t.land.wasser = echt.land.wasser; t.pflanzen = e.vorher.map(p => ({ ...p })); t.nebel = e.nebelVorher; t.papier = e.mond.papier; t.nacht = echt.nacht - 1; t.ausbau = e.ausbauVorher || echt.ausbau; t.falze = echt.falze - (e.erfuellt?.length || 0); t.angebot = []; t.fest = e.davor.fest; t.letzte = e.davor.letzte;
    const vor = (plan, wert) => { knopf.textContent = 'Noch einmal zeigen'; knopf.disabled = false; A.zeig = { echt, wert }; A.S = t; R.tischLeeren(t); zeigen(plan, wert, e.tau); };
    if (e.besser) return vor(e.besser.plan, e.besser.wert);
    let b = null; const ende = performance.now() + 700; do { const z = besterZug(t, Math.random, { kandidaten: 34, breite: 2, anlaeufe: 1 }); if (!b || z.e.tau > b.e.tau) b = z; } while (performance.now() < ende);
    const wert = R.scheinen(t, { falze: b.plan.falze, schnitte: b.plan.schnitte.map(poly => ({ poly, tiefe: b.plan.falze.length })), papier: t.papier }).tau;
    if (wert <= e.tau * 1.03) { knopf.textContent = 'Besser ging es kaum'; const r = document.querySelector('#morgen .rat'); if (r) r.innerHTML = '<p class="gut">Mehr war in dieser Nacht nicht drin.</p>'; return; }
    vor((e.besser = { plan: b.plan, wert }).plan, wert);
  }, e.besser ? 0 : 40);
}
function zeigen(plan, wert, war) {
  const { zeig } = A; zeig.N = A.N; A.N = null; A.modus = 'tisch'; $('morgen').hidden = true; $('ui').classList.remove('weg'); K.plattenspieler(null); geistSetzen(null); leeren(); A.werk = 'falten'; szenenWechsel(); einpassen(true); neuMalen(); leiste();
  sage(`So hätte derselbe Garten ${zahl(wert)} statt ${zahl(war)} Tau gebracht.`, 1);
  const f = plan.falze.slice(plan.start), k = plan.schnitte.slice();
  const naechster = () => { if (!A.zeig) return; if (f.length) { const x = f.shift(); klappenZeigen(x, () => { zugFalten(x, .01); if (A.zeig) zeig.u = setTimeout(naechster, 620); }); } else if (k.length) { zugSchneiden(k.shift()); zeig.u = setTimeout(naechster, 1100); } };
  zeig.u = setTimeout(naechster, 700);
}
export function zeigenEnde() { const { zeig } = A; clearTimeout(zeig.u); A.S = zeig.echt; A.N = zeig.N; A.zeig = null; leeren(); A.verlauf = []; szenenWechsel(); A.modus = 'morgen'; $('ui').classList.add('weg'); $('morgen').hidden = false; A.dreck = true; }
