// Der Morgen: was die Nacht gebracht hat, Schritt für Schritt erzählt, dann das nächste Papier.
import * as G from './geo.js';
import * as R from './regeln.js';
import * as B from './bild.js';
import * as K from './klang.js';
import { besterZug } from './bot.js';
import { leinwand } from './malen.js';
import { schnittForm } from './schmuck.js';
import { bogenAuf, papiere } from './boegen.js';
import { sage, leiste } from './leiste.js';
import { A, $, zahl, esc, komma } from './kern.js';
import { sichern, tischAuf, begruessen, teilen, szenenWechsel } from './spiel.js';
import { platzMachen } from './nacht.js';
import { zugFalten, zugSchneiden, klappenZeigen, einpassen, neuMalen, geistSetzen, leeren } from './tisch.js';
import * as K2 from './kern.js';

export function rat(e) { // woran es lag, das Teuerste zuerst
  const l = [], st = Object.values(e.status), n = x => st.filter(y => y === x).length;
  e.schnitte.forEach((k, i) => { if (k.geweckt.length && k.treffer.length > 1) l.push([k.summe * (k.treffer.length - 1) * e.mal, `Schnitt ${i + 1} hat einen Schläfer geweckt. Seine Kette riss, sonst hätte sie ×${k.treffer.length} gezählt.`]); });
  if (e.hell < .75) l.push([e.tau * (1 / e.hell - 1) * .6, `Der Mond war weit offen, Leuchtkraft nur ×${komma(e.hell)}. ${e.neu?.length ? 'Gut zum Säen. Für viel Tau' : 'Für mehr Tau'} schneide enger um die Blüten.`]);
  if (n('knapp')) l.push([n('knapp') * e.tau / Math.max(2, e.blueten), n('knapp') === 1 ? 'Eine Blüte wurde nur gestreift. Mindestens die Hälfte von ihr muss im Licht stehen.' : `${n('knapp')} Blüten wurden nur gestreift. Mindestens die Hälfte muss im Licht stehen.`]);
  const dunkel = e.vorher.filter(p => p.art === 'b' && !p.ruht && e.status[p.id] === 'dunkel').length;
  if (dunkel > 1) l.push([dunkel * e.tau / Math.max(2, e.blueten) * .7, `${dunkel} offene Blüten blieben im Dunkeln. Such Falze, die mehr davon aufeinanderlegen.`]);
  if (n('zu') > 1) l.push([n('zu') * e.tau / Math.max(2, e.blueten) * .4, `${n('zu')} getroffene Knospen ruhten noch.`]);
  if (n('allein')) l.push([e.tau * .3, 'Ein Zwilling stand allein im Licht. Leg die beiden aufeinander, dann trifft sie derselbe Schnitt.']);
  if (n('wenig')) l.push([e.tau, 'Die Königin stand im Licht, aber der Schnitt traf zu wenige andere Blüten.']);
  if (n('falsch')) l.push([e.tau * .25, 'Eine Zählblume wurde vom falschen Schnitt getroffen. Ihre Zahl sagt, der wievielte es sein muss.']);
  if (n('verbrannt')) l.push([e.tau * .1, 'Ein Glimmerpilz stand im Licht und verging. Er will dicht daneben stehen.']);
  l.sort((a, b) => b[0] - a[0]); return l.slice(0, 2).map(x => x[1]);
}
const faktor = x => x < 10 ? komma(x, 2) : zahl(x);
const malText = (e, S) => { const l = ['Papier', S.falze ? 'Blatt' : '', e.ausbauVorher.licht ? 'Mondlicht' : '', ['wind', 'wald'].some(x => R.eig(S, x)) ? 'Land' : ''].filter(Boolean); return l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] : l[0]; };

let letzter = null, uhren = [], fertigMachen = null;
export const letzterMorgen = () => letzter;
const spaeter = (f, ms) => uhren.push(setTimeout(f, ms));

export function morgen() {
  const { S, N } = A, e = N.e, tag = e.tag, h = $('morgen'), tipps = rat(e); letzter = e; uhren.forEach(clearTimeout); uhren = [];
  const rekord = !tag && S.nacht > 4 && e.tau >= S.best.tau && e.tau, viele = e.schnitte.length > 3, rest = e.mal / e.hell;
  const bluete = k => k.treffer.length ? `${k.treffer.length} ${k.treffer.length === 1 ? 'Blüte' : 'Blüten'}` : 'nur Boden';
  h.innerHTML = `<div class="lauf">
    <p class="ertrag"><b id="m-zahl">0</b><span>${tag ? 'im Mond des Tages' : 'Tau'}</span></p>${rekord ? '<p class="rekord">So viel wie noch nie</p>' : ''}
    <div class="rechnung${viele ? ' viele' : ''}">${e.schnitte.map((k, i) => `<div class="zeile${k.treffer.length ? '' : ' leer'}">${schnittForm(e.mond.schnitte[i].poly)}<span>${bluete(k)}${k.geweckt.length ? '<em class="schlecht">${viele ? 'gerissen' : 'Kette gerissen'}</em>' : ''}</span><b>${k.treffer.length ? `${zahl(k.summe)} × ${String(k.kette).replace('.', ',')}` : ''}</b></div>`).join('')}
      <div class="zeile mal"><i class="mondlein" style="--hell:${Math.min(1, e.hell / 3).toFixed(2)}"></i><span>Leuchtkraft${e.neu?.length ? `<em>${e.neu.length} ${e.neu.length === 1 ? 'neuer Keim' : 'neue Keime'}</em>` : ''}</span><b>× ${faktor(e.hell)}</b></div>
      ${tag || Math.abs(rest - 1) < .005 ? '' : `<div class="zeile mal"><i class="blaettlein"></i><span>${malText(e, S)}</span><b>× ${faktor(rest)}</b></div>`}</div>
    <div class="rat">${tipps.length ? tipps.map(t => `<p>${t}</p>`).join('') : '<p class="gut">Sauber geschnitten.</p>'}${tag ? '<p id="meister" class="klein">Ich rechne nach, was möglich war …</p>' : ''}${tag && e.gab ? `<p class="gut">Dafür kommen ${zahl(e.gab)} Tau in dein Land.</p>` : ''}</div></div>
    <div id="papierwahl"></div><div class="reihe" id="m-knoepfe"></div>`;
  const r = $('m-knoepfe'), knopf = (t, f, k = 'neben') => { const b = document.createElement('button'); b.className = k; b.textContent = t; b.onclick = f; r.append(b); return b; };
  if (!tag && S.nacht > 3) knopf('Was wäre gegangen?', b => zeigenStart(e, b.target));
  if (tag) {
    knopf('Bild teilen', () => teilen({ ...e.mond, land: S.land.nr }, `Mein Papiermond vom ${S.tag.name.split('-').reverse().join('.')}: ${zahl(S.tag.best)}`)); setTimeout(() => meisterwert(), 60);
    if (S.tag.versuche < 3) knopf('Noch ein Versuch', () => { R.tagOeffnen(S, S.tag.name); tischAuf(); }); knopf('Zurück in mein Land', tischAuf, 'haupt');
  } else if (S.wahl) knopf('Weiter', () => feiern(e.erfuellt, () => bogenAuf('weiter')), 'haupt');
  else if (S.angebot.length) {
    $('papierwahl').innerHTML = `<h3>Papier für Nacht ${S.nacht}</h3>${papiere(S)}`;
    for (const b of h.querySelectorAll('.pap')) b.onclick = () => { papierNehmen(b.dataset.p); feiern(e.erfuellt, tischAuf); };
    if (kaufbar()) knopf('Tau ausgeben', () => bogenAuf('ausbau'));
  } else knopf('Nächster Mond', () => feiern(e.erfuellt, tischAuf), 'haupt');
  h.hidden = false; passend(h.firstChild); begruessen(); platzSuchen(); erzaehlen(h, e);
}
// Passt nicht alles hinein: erst ein Rat weniger, dann dichter gesetzt, dann eine höhere Karte. Nur was dann noch übersteht, läuft weich aus
function passend(l) {
  const h = l.parentElement, zuviel = () => l.scrollHeight - l.clientHeight - l.scrollTop > 3, p = [...l.querySelectorAll('.rat p')]; l.scrollTop = 0; h.classList.remove('eng', 'hoch');
  if (p.length > 1 && zuviel() && !p[1].id) p[1].remove(); for (const k of ['eng', 'hoch']) if (zuviel()) h.classList.add(k);
  const rand = () => l.classList.toggle('mehr', zuviel()); l.onscroll = rand; rand();
}
// Die Szene macht der Karte Platz: hochkant nach oben, quer zur Seite
export function platzSuchen() {
  const h = $('morgen'), N = A.N; if (!N || h.hidden) return; const k = h.getBoundingClientRect(), m = N.m;
  if (m.quer) platzMachen(-(A.W - k.left) / 2, 0); else platzMachen(0, Math.min(0, k.top - 26 - (m.gy + m.R * .5)));
}
// Zeile um Zeile: Der Schnitt leuchtet auf, die Zahl wächst. Tippen zeigt sofort alles.
function erzaehlen(h, e) {
  const z = $('m-zahl'), zeilen = [...h.querySelectorAll('.rechnung .zeile')], n = e.schnitte.length, summe = e.schnitte.map(k => k.summe * k.kette), stand = []; let s = 0;
  for (const x of summe) stand.push(s += x); stand.push(s * e.hell); if (zeilen.length > n + 1) stand.push(e.tau); stand[stand.length - 1] = e.tau;
  const alles = () => { uhren.forEach(clearTimeout); uhren = []; h.classList.add('fertig'); zeilen.forEach(q => q.classList.add('da')); z.textContent = zahl(e.tau); h.removeEventListener('pointerdown', alles); };
  fertigMachen = alles; h.classList.remove('fertig'); if (A.ruhe || K2.PRUEF && K2.arg.has('tempo')) return alles();
  h.addEventListener('pointerdown', alles); const schritt = Math.max(150, 430 - n * 34); let alt = 0;
  zeilen.forEach((q, i) => spaeter(() => { q.classList.add('da'); hoch(z, alt, stand[i], schritt * .8); alt = stand[i]; if (i < n) K.zunge(K.stufe(Math.min(11, i * 2)), { v: summe[i] ? .28 : .1, weich: .4 }); else K.zunge(K.stufe(7 + (i - n) * 3), { v: .3, lang: 1.3 }); }, 380 + i * schritt));
  spaeter(alles, 380 + zeilen.length * schritt + 120);
}
function hoch(z, von, nach, d) { const t0 = performance.now(), lauf = t => { if (z.closest('.fertig') || !z.isConnected) return; const q = Math.min(1, (t - t0) / d), e = 1 - (1 - q) ** 3; z.textContent = zahl(von + (nach - von) * e); if (q < 1) requestAnimationFrame(lauf); }; requestAnimationFrame(lauf); }

export function papierNehmen(p) { R.papierWaehlen(A.S, p); A.S.angebot = []; sichern(); K.geraeusch('auf', { v: .5 }); }
const kaufbar = () => A.S.nacht >= 4 && Object.keys(R.AUSBAU).some(a => A.S.ausbau[a] < R.AUSBAU[a].max && R.kosten(A.S, a) <= A.S.tau);
function meisterwert() { const m = $('meister'), { S } = A; if (!m) return; const w = tagesMeister(S.tag.name); m.textContent = `Mein bester Mond für heute bringt ${zahl(w)}. Du hast ${Math.round(S.tag.best / w * 100)} % davon.`; }
const meister = {};
export function tagesMeister(name) { // für alle gleich, weil Zufall und Land aus dem Datum kommen
  if (meister[name]) return meister[name]; const s = R.neuesSpiel(1); R.tagOeffnen(s, name);
  return meister[name] = besterZug(s, R.zufall({ rng: R.streu('meister' + name) }), { kandidaten: 30, breite: 3, anlaeufe: 4 }).e.tau;
}

// ---------- Ein Wunsch ist erfüllt: das große Blatt wird gefaltet ----------
export function feiern(liste, danach) {
  $('morgen').hidden = true; if (!liste?.length) return danach(); const { S } = A, l = liste.slice(), f = $('feier'); let n = S.falze - l.length;
  const eins = () => {
    if (!l.length) { f.hidden = true; return danach(); } const w = l.shift(); n++; if (n === R.MOND_FALZE && !S.ende) return finale(eins);
    f.hidden = false; f.innerHTML = `<div class="falzblatt" style="--dick:${Math.min(12, 1 + n * .28).toFixed(1)}px"><i></i><i></i></div><p>${esc(R.WUNSCHTEXT[w.art](w.ziel))}</p><div class="dick">${R.dickeText(n)}</div><p>Falz ${n}: ${R.vergleich(n)}</p><button class="haupt">Weiter</button>`; K.geraeusch('falz', { v: .8, in: .7 }); K.grosserFalz(n); f.querySelector('button').onclick = eins;
  };
  eins();
}
export function finale(danach) {
  const { S } = A, f = $('feier'), gr = 900, a = leinwand(gr, gr), g = a.getContext('2d'), alle = S.album.slice().sort((x, y) => x.nacht - y.nacht); f.classList.add('ende');
  f.hidden = false; f.innerHTML = '<canvas width="900" height="900"></canvas><h2></h2><p></p><button class="haupt" hidden>Weiter</button>';
  const z = f.querySelector('canvas').getContext('2d'); let i = 0; g.globalCompositeOperation = 'lighter';
  const schritt = () => {
    if (f.hidden || !f.contains(z.canvas)) return; const m = alle[i];
    if (m) { const F = B.FARBEN[(m.land - 1) % B.FARBEN.length]; g.globalAlpha = Math.min(.5, 3 / alle.length); g.drawImage(B.lichtBild(m, G.mondRaster(m, 128), gr, m.nacht % 2 ? F.f[0] : F.l), 0, 0); K.notenAus(G.loecher(G.mondRaster(m, 96))).slice(0, 6).forEach((n, k) => K.zunge(n.m, { v: .2, x: n.x, in: k * .05, weich: .4 })); }
    z.globalAlpha = 1; z.fillStyle = '#0c1626'; z.clearRect(0, 0, gr, gr); z.beginPath(); z.arc(gr / 2, gr / 2, gr * .48, 0, 7); z.fill(); z.drawImage(a, 0, 0); f.querySelector('p').textContent = m ? `Nacht ${m.nacht}` : ''; if (++i <= alle.length) return setTimeout(schritt, 260);
    K.grosserFalz(42); f.querySelector('h2').textContent = 'Dein Papier reicht bis zum Mond.'; f.querySelector('p').innerHTML = '42 Falze, 439.805 Kilometer. Und der Mond, bei dem du ankommst, ist aus den Monden gemacht, die du unterwegs geschnitten hast.<br>Dahinter geht es weiter.';
    const b = f.querySelector('button'); b.hidden = false; S.ende = 1; sichern(); b.onclick = () => { f.classList.remove('ende'); danach(); };
  };
  setTimeout(schritt, 600);
}

// ---------- „Was wäre gegangen?“ ----------
function zeigenStart(e, knopf) {
  fertigMachen?.(); knopf.textContent = 'Ich überlege …'; knopf.disabled = true;
  setTimeout(() => {
    const echt = A.S, t = JSON.parse(JSON.stringify({ ...echt, album: [], tag: null, wahl: null, land: { ...echt.land, wasser: null } })); t.land.wasser = echt.land.wasser; t.pflanzen = e.vorher.map(p => ({ ...p })); t.nebel = e.nebelVorher; t.papier = e.mond.papier; t.nacht = echt.nacht - 1; t.ausbau = e.ausbauVorher || echt.ausbau; t.falze = echt.falze - (e.erfuellt?.length || 0); t.angebot = [];
    if (t.papier === 'alt') t.letzte = { tau: 0, falze: e.mond.falze.slice(0, -1) };
    let b = null; const ende = performance.now() + 700; do { const z = besterZug(t, Math.random, { kandidaten: 34, breite: 2, anlaeufe: 1 }); if (!b || z.e.tau > b.e.tau) b = z; } while (performance.now() < ende);
    const wert = R.scheinen(t, { falze: b.plan.falze, schnitte: b.plan.schnitte.map(poly => ({ poly, tiefe: b.plan.falze.length })), papier: t.papier }).tau;
    if (wert <= e.tau * 1.03) { knopf.textContent = 'Besser hätte ich es auch nicht gekonnt'; return; }
    A.zeig = { echt, wert }; A.S = t; R.tischLeeren(t); zeigen(b.plan, wert, e.tau);
  }, 40);
}
function zeigen(plan, wert, war) {
  const { zeig } = A; zeig.N = A.N; A.N = null; A.modus = 'tisch'; $('morgen').hidden = true; $('ui').classList.remove('weg'); K.plattenspieler(null); geistSetzen(null); leeren(); A.werk = 'falten'; szenenWechsel(); einpassen(true); neuMalen(); leiste();
  sage(`So hätte derselbe Garten ${zahl(wert)} statt ${zahl(war)} Tau gebracht.`, 1);
  const f = plan.falze.slice(plan.start), k = plan.schnitte.slice();
  const naechster = () => { if (!A.zeig) return; if (f.length) { const x = f.shift(); klappenZeigen(x, () => { zugFalten(x, .01); if (A.zeig) zeig.u = setTimeout(naechster, 620); }); } else if (k.length) { zugSchneiden(k.shift()); zeig.u = setTimeout(naechster, 1100); } };
  zeig.u = setTimeout(naechster, 700);
}
export function zeigenEnde() { const { zeig } = A; clearTimeout(zeig.u); A.S = zeig.echt; A.N = zeig.N; A.zeig = null; leeren(); A.verlauf = []; szenenWechsel(); A.modus = 'morgen'; $('ui').classList.add('weg'); $('morgen').hidden = false; A.dreck = true; }
