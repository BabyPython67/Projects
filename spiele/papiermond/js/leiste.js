// Kopfleiste, Werkzeuge und Hinweise am Tisch.
import * as R from './regeln.js';
import { A, $, T, GROB, zahl, esc, klemme } from './kern.js';
import { darfZurueck, geistSetzen, markenJetzt, getroffen } from './tisch.js';
import { nochNicht } from './spiel.js';

let fest = '', uhr = 0;
export function sage(t, bleibt, dauer = 3600) {
  const h = $('hinweis'); if (bleibt) fest = t;
  h.classList.toggle('kurz', !bleibt); streifen(h, t); clearTimeout(uhr);
  if (!bleibt) uhr = setTimeout(() => { h.classList.remove('kurz'); if (fest.includes('"eig"')) $('ui').classList.remove('lang'); streifen(h, fest); }, dauer);
}
// Jeder Satz am Tisch steht auf einem Streifen Tonpapier, der genau so breit ist wie seine längste Zeile
function streifen(h, html, auch) {
  const s = h.firstElementChild; if (s.dataset.t === html && !auch) return; s.dataset.t = html; s.innerHTML = html; s.style.width = ''; if (!html) return;
  const r = document.createRange(); r.selectNodeContents(s); const l = [...r.getClientRects()].filter(q => q.width), c = getComputedStyle(s); if (l.length) s.style.width = Math.ceil(Math.max(...l.map(q => q.right)) - Math.min(...l.map(q => q.left)) + 1 + parseFloat(c.paddingLeft) + parseFloat(c.paddingRight)) + 'px';
}
document.fonts?.addEventListener?.('loadingdone', () => { if (A.S) { streifenNeu(); kopfPassen(); } }); // Erst mit der richtigen Schrift stimmt das Maß
export function streifenNeu() { for (const h of [$('hinweis'), $('papierzeile')]) streifen(h, h.firstElementChild.dataset.t || '', true); }

// Übrige Züge als Kerben: leuchtend heißt frei
const kerben = (da, alle) => `<span class="sr">${alle - da} von ${alle} frei</span>${Array.from({ length: alle }, (_, i) => `<i${i < alle - da ? ' class="an"' : ''}></i>`).join('')}`;

// Neuer Tau läuft sichtbar in den Tropfen
let tauDa = null, tauLauf = 0;
function tauZeigen(ziel) {
  const b = $('tau'), von = tauDa; tauDa = ziel; cancelAnimationFrame(tauLauf); if (von === null || ziel <= von || A.ruhe || A.modus !== 'tisch' || A.S.nacht < 2) { b.textContent = zahl(ziel); return; }
  const t0 = performance.now() + 260, d = 900; b.textContent = zahl(von); b.previousElementSibling.animate?.([{ transform: 'none' }, { transform: 'scale(1.35)', offset: .4 }, { transform: 'none' }], { duration: 620, delay: 200, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  const lauf = t => { const q = klemme((t - t0) / d), e = 1 - (1 - q) ** 3; b.textContent = zahl(von + (ziel - von) * e); if (q < 1 && tauDa === ziel) tauLauf = requestAnimationFrame(lauf); else kopfPassen(); }; tauLauf = requestAnimationFrame(lauf);
}

// Zu breit für den Schirm: Schrift und Abstände rücken Stufe um Stufe zusammen. Läuft die Zahl gerade hoch, zählt die breitere von beiden
function kopfPassen() {
  const kopf = document.querySelector('header'), b = $('tau'), steht = b.textContent, eng = () => [zahl(tauDa ?? 0), steht].some(t => { b.textContent = t; return kopf.scrollWidth > kopf.clientWidth + 1; });
  kopf.className = ''; for (const k of ['eng', 'enger', 'engst', 'winzig']) if (eng()) kopf.className += ' ' + k; b.textContent = steht;
}
export function leiste() {
  const { S, zeig, werk } = A; if (!S) return;
  const t = T(), F = R.falzeFrei(S), C = R.schnitteFrei(S), da = !!t.schnitte.length;
  tauZeigen(S.tau - nochNicht()); // was der Mond in deiner Abwesenheit gebracht hat, läuft erst hinein, wenn die Karte dazu weg ist
  $('dicke').textContent = R.dickeText(S.falze);
  $('k-tau').hidden = S.nacht < 2; $('k-blatt').hidden = !S.falze; $('k-himmel').hidden = !S.album.length;
  // Der Tropfen füllt sich bis zum nächsten Ausbau
  const preise = Object.keys(R.AUSBAU).filter(a => S.ausbau[a] < R.AUSBAU[a].max).map(a => R.kosten(S, a)), billig = Math.min(...preise);
  $('k-tau').style.setProperty('--voll', preise.length ? Math.min(1, S.tau / billig) : 1);
  $('tau-punkt').hidden = !(preise.length && billig <= S.tau) || S.nacht < 4 || !!S.tag?.offen || !!zeig;
  $('n-falten').innerHTML = kerben(da ? F : t.falze.length, F); $('n-schneiden').innerHTML = kerben(t.schnitte.length, C);
  $('w-falten').setAttribute('aria-disabled', da || t.falze.length >= F); $('w-schneiden').setAttribute('aria-disabled', t.schnitte.length >= C);
  $('w-falten').classList.toggle('an', werk === 'falten'); $('w-schneiden').classList.toggle('an', werk === 'schneiden');
  $('k-zurueck').disabled = !darfZurueck(); $('k-hoch').setAttribute('aria-disabled', !da && !zeig);
  $('k-lage').classList.toggle('frei', S.nacht > 4); $('k-lage').hidden = !(da && t.tiefe && t.schnitte.length < C) || S.nacht < 5;
  const daneben = S.nacht === 1 && da && !getroffen(); $('k-hoch').classList.toggle('ruf', da && S.nacht < 3 && !daneben); $('k-zurueck').classList.toggle('ruf', daneben);
  $('k-hoch').textContent = zeig ? 'Zurück zum Morgen' : 'Mond aufhängen';
  const offen = S.nacht >= 4 && !S.tag?.offen && !zeig ? R.offeneWuensche(S).slice(0, 3) : [], tafel = $('wuensche'), kurz = A.H < (A.quer ? 500 : 720);
  tafel.innerHTML = offen.map(w => laterne(w, kurz)).join(''); tafel.classList.toggle('letzter', offen[0]?.art === 'land');
  if (!kurz) [...tafel.children].forEach((q, i) => { const s = q.querySelector('span'); if (offen[i].art !== 'land' && s.offsetHeight > parseFloat(getComputedStyle(s).lineHeight) * 1.5) { q.outerHTML = laterne(offen[i], true); const k = tafel.children[i], t = k.querySelector('span'); if (t.scrollWidth > t.clientWidth) k.classList.add('blank'); } }); // lieber ein kurzer Satz als einer, der mit einem einzelnen Wort umbricht
  kopfPassen();
  const p = R.PAPIERE[S.papier];
  streifen($('papierzeile'), S.tag?.offen ? `<b>Mond des Tages</b>, Versuch ${S.tag.versuche + 1} von 3` : S.nacht >= 6 ? `<b>${p.name}</b>: ${p.plus}${p.minus ? (p.minus.startsWith('und') ? ' ' : ', ') + p.minus : ''}` : '');
}
function bisher(ist, ziel) { const [a, m] = zahl(ist).split(/\s/), z = zahl(ziel), n = z.split(/\s/)[1]; return `${a}${m && m !== n ? ' ' + m : ''} von ${z}`; } // „99,3 von 120 Tsd.“: Die gemeinsame Einheit steht nur einmal da
// kurz: eine Zeile je Wunsch. Lange Zahlen nennen dann nur den Stand, das Ziel steht ja im Satz
export const laterne = (w, kurz) => `<div class="laterne${kurz ? ' kurz' : ''}" style="--voll:${Math.min(1, w.ist / w.ziel).toFixed(3)}"><i></i><span>${w.art === 'land' && !kurz ? `<strong>Die Große Nacht</strong>${zahl(w.ziel)} Tau auf einmal` : esc((kurz ? R.WUNSCHKURZ : R.WUNSCHTEXT)[w.art](w.ziel))}</span><b>${kurz && w.ziel >= 1000 ? `<i class="bis">bisher </i>${zahl(Math.min(w.ist, w.ziel))}` : bisher(Math.min(w.ist, w.ziel), w.ziel)}</b></div>`;

// Der Einstieg: eine Sache je Nacht
export function lehre(daneben) {
  const { S, zeig } = A; if (zeig || !S) return; geistSetzen(null);
  const t = T(), marken = markenJetzt(), rest = R.schnitteFrei(S) - t.schnitte.length, offen = S.pflanzen.filter(p => p.art === 'b' && !p.ruht);
  if (S.tag?.offen) return sage('Überall auf der Welt heute dasselbe Land. Vier Falze, drei Schnitte.', 1);
  const fest = R.festHeute(S); if (fest) { $('ui').classList.remove('lang'); return sage(`${R.FESTE[fest].name}: ${R.FESTE[fest].kurz}`, 1); }
  if (S.nacht === 1) {
    const knapp = 'Knapp daneben. Zieh die eine Blüte genau auf die andere.';
    if (!t.falze.length) { geistSetzen({ art: 'falz', a: [offen[0].x, offen[0].y], b: [offen[1].x, offen[1].y] }); return sage(daneben ? knapp : 'Der Mond ist ein Blatt Papier. Zieh die eine Blüte auf die andere.', 1); }
    if (!t.schnitte.length) {
      if (daneben) return sage(knapp, 1); const m = marken.find(m => !m.zu);
      geistSetzen({ art: 'kreis', a: [m.x, m.y] }); return sage('Jetzt liegen sie aufeinander. Schneide im Kreis um sie herum.', 1);
    }
    return sage(getroffen() ? 'Ein Schnitt, zwei Löcher. Häng deinen Mond auf.' : 'Da liegt keine Blüte. Nimm den Schnitt mit dem Pfeil zurück und kreis die beiden ein.', 1);
  }
  if (S.nacht === 2) return sage(t.falze.length < 2 && !t.schnitte.length ? 'Heute zwei Falze. Leg möglichst viele offene Blüten aufeinander. Knospen ruhen.' : !rest ? 'Häng deinen Mond auf.' : t.schnitte.length ? 'Du hast noch einen Schnitt, wenn du magst.' : 'Umkreise die Stelle, an der die meisten Blüten liegen.', 1);
  if (S.nacht === 3) return sage('Licht auf leerem Boden lässt Neues keimen. Je größer die Löcher, desto schwächer leuchtet der Mond.', 1);
  if (S.nacht === 4) return sage(!$('tau-punkt').hidden && !Object.keys(R.AUSBAU).some(a => S.ausbau[a]) ? 'Dein Tau reicht für etwas Neues. Tipp oben auf den Tropfen.' : 'Unten stehen deine Wünsche. Jeder erfüllte bringt 20 % mehr Tau, für immer.', 1);
  if (S.nacht === 5) return sage(!t.schnitte.length ? 'Nach einem Schnitt darfst du ein Stück aufklappen und dann weiterschneiden.' : t.tiefe && t.tiefe < t.falze.length && rest ? 'Jetzt liegt weniger Papier unter der Schere. Schneide weiter oder häng deinen Mond auf.' : t.tiefe && rest ? 'Tipp auf „Eine Lage auf“. Dein nächster Schnitt geht dann durch weniger Papier.' : rest ? 'Schneide weiter oder häng deinen Mond auf.' : 'Häng deinen Mond auf.', 1);
  if (S.nacht === 6) return sage(`Jedes Mal, wenn eine Blüte aufgeht, verdoppelt sich ihr Wert. ${GROB ? 'Tipp eine an' : 'Zeig auf eine'}, dann siehst du ihn.`, 1);
  if (S.nacht === 8) return sage(GROB ? 'Zieh das Papier mit zwei Fingern größer, wenn du genau schneiden willst.' : 'Mit dem Mausrad holst du das Papier näher heran, wenn du genau schneiden willst.', 1);
  const bald = R.festBald(S), neu = S.land.nacht < 3; $('ui').classList.toggle('lang', neu);
  sage(neu ? eigenheiten() : (S.land.eig.length ? `<button class="eig">${S.land.eig.map(e => R.EIGENHEITEN[e].name).join(', ')}</button>` : '') + (bald ? `${S.land.eig.length ? '. ' : ''}${bald === 1 ? 'Morgen' : 'In zwei Nächten'}: ${R.FESTE[S.fest.art].name}` : ''), 1);
}
// Die Eigenheit steht später nur noch mit Namen da. Ein Tipp darauf sagt wieder, was sie bedeutet
const eigenheiten = () => A.S.land.eig.map(e => R.EIGENHEITEN[e].name + ': ' + R.EIGENHEITEN[e].text).join(' ');
$('hinweis').onclick = () => { if (!$('hinweis').querySelector('.eig')) return; $('ui').classList.add('lang'); sage(eigenheiten(), 0, 3000 + 2500 * A.S.land.eig.length); };
