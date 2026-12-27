// Alles, was als Bogen Tonpapier über dem Spiel liegt: Ausbau, großes Blatt, Himmel, Menü.
import * as R from './regeln.js';
import * as B from './bild.js';
import * as K from './klang.js';
import * as G from './geo.js';
import * as D from './stand.js';
import * as M from './schmuck.js';
import { hofBild } from './szene.js';
import { pflanzenBild } from './pflanzen.js';
import { festBild } from './feste.js';
import { laternenBild } from './feier.js';
import { ortsname } from './gesicht.js';
import { laterne } from './leiste.js';
import { $, GROB, zahl, komma, esc } from './kern.js';

let sp = null, offen = null, takt = 0;
const IOS = 'standalone' in navigator; // nur dort räumt der Browser Spielstände von selbst weg
const X = '<button class="zu" aria-label="Schließen"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" class="l"/></svg></button>';
const kopf = (t, zu = true) => `<div class="kopf"><h2>${t}</h2>${zu ? X : ''}</div>`;
const FEST = ['weiter', 'papier', 'tabs']; // lassen sich nicht wegtippen
export const bogenOffen = () => !!offen;
export function einrichten(s) {
  sp = s; $('decke').addEventListener('click', e => { if (e.target === $('decke') && !FEST.includes(offen)) bogenZu(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && offen && !FEST.includes(offen)) bogenZu(); });
}
export function bogenZu(still) { const war = still ? null : offen; // still: gleich kommt etwas Größeres, da drängelt sich nichts dazwischen
  cancelAnimationFrame(takt); offen = null; $('decke').hidden = true; $('bogen').innerHTML = ''; if (['wieder', 'nachtrag', 'neu', 'fest', 'app'].includes(war)) setTimeout(() => sp.danach(), 0); if (war === 'gross') setTimeout(() => sp.neues(), 0); if (war === 'ausbau') setTimeout(() => sp.zu(), 0); }
export function bogenAuf(art, x) {
  cancelAnimationFrame(takt); const neu = offen !== art, warZu = !offen; offen = art; const b = $('bogen'), oben = b.scrollTop; b.className = 'b-' + art; $('decke').hidden = false; ARTEN[art](b, x);
  for (const z of b.querySelectorAll('.zu,[data-zu]')) z.onclick = () => bogenZu();
  rand(b); if (neu) { b.scrollTop = 0; b.focus({ preventScroll: true }); K.geraeusch('hoch', { v: .4 }); if (warZu) { b.classList.remove('auf'); void b.offsetWidth; b.classList.add('auf'); } } else b.scrollTop = oben;
}
const S = () => sp.S;
// Geht unten noch etwas weiter, läuft der Bogen dort weich aus
let waechter = null;
function rand(b) { const f = () => { b.classList.toggle('mehr', b.scrollHeight - b.clientHeight - b.scrollTop > 6); b.classList.toggle('rollt', b.scrollTop > 8); }; b.onscroll = b.onanimationend = f; f(); waechter?.disconnect(); waechter = new ResizeObserver(f); for (const e of [b, ...b.children]) waechter.observe(e); }

// ---------- Drei Bögen Papier zur Wahl ----------
const NEIGT = [-1.6, .7, 1.5];
export const papiere = s => `<div class="papiere">${s.angebot.map((p, i) => { const [a, b] = B.PAPIER[p], q = R.PAPIERE[p]; return `<button class="pap" data-p="${p}" style="--p1:${a};--p2:${b};--w:${NEIGT[i % 3]}deg;--n:${i}"><b>${q.name}</b><span>${q.plus}</span>${q.minus ? `<span class="minus">${q.minus}</span>` : ''}</button>`; }).join('')}</div>`;

const gross = t => t[0].toUpperCase() + t.slice(1);
// Vor einer besonderen Nacht steht über den Bögen, worauf es ankommt
export const papierKopf = s => { const f = R.festHeute(s); return f ? `<h3 class="fest">Nacht ${s.nacht}: ${R.FESTE[f].name}</h3><p class="festsatz">${gross(R.FESTE[f].kurz)}.</p>` : `<h3>Papier für Nacht ${s.nacht}</h3>`; };

// ---------- Ausbau ----------
const halb = v => komma(v, v % 1 ? 1 : 0);
const EINHEIT = {
  licht: (s, v) => `Tau ×${komma(v, v < 10 ? 2 : 1)}`, falz: (s, v) => `${v} Falze`, schnitt: (s, v) => `${v} Schnitte`,
  land: (s, v) => `Platz für ${v}`, boden: (s, v) => `${halb(v)} Keime`, wurzel: (s, v) => `${v}-mal blühen`
};
const kurz = (k, v) => k === 'boden' ? halb(v) : k === 'licht' ? '×' + (v < 100 ? komma(v, v < 10 ? 2 : 1) : zahl(v)) : zahl(v);
const PFEIL = '<svg class="dann" viewBox="0 0 12 12" aria-label="danach"><path d="M2 1l8 5-8 5z"/></svg>';
const GABE = { falz: 'von Anfang an ein Falz mehr', schnitt: 'von Anfang an ein Schnitt mehr', land: 'von Anfang an mehr Platz', boden: 'von Anfang an ein Keim mehr je Nacht', wurzel: 'von Anfang an einmal öfter blühen' };
let wachsen = null; // läuft, während ein Kauf ins Bild wächst
function ausbau(b) {
  const s = S(), zeile = k => {
    const a = R.AUSBAU[k], n = s.ausbau[k], voll = n >= a.max, p = R.kosten(s, k), jetzt = R.ausbauWert(s, k), dann = voll ? jetzt : R.ausbauWert(s, k, n + 1), leer = k === 'wurzel' && R.eig(s, 'eile'), kann = !voll && !leer && p <= s.tau && !s.tag?.offen;
    const wort = EINHEIT[k](s, voll ? jetzt : dann), z = kurz(k, voll ? jetzt : dann), i = wort.indexOf(z), satz = leer ? 'Wirkt in diesem Land nicht' : voll ? wort : `${wort.slice(0, i)}<span class="nb"><s>${kurz(k, jetzt)}</s>${PFEIL}<strong>${z}</strong></span>${wort.slice(i + z.length)}`;
    const mit = s.erbe?.[k]; return `<button class="kauf${kann ? ' kann' : ''}" data-k="${k}"${kann ? '' : ' aria-disabled="true"'}${voll || leer ? '' : ` data-fehlt="${Math.max(0, p - s.tau)}"`}><b>${a.name}${mit ? `<em class="erbe">+${mit}<span class="sr"> mitgebracht</span></em>` : ''}</b><small>${satz}</small><span class="preis" style="--voll:${voll ? 1 : Math.min(1, s.tau / p).toFixed(3)}">${voll ? 'fertig' : leer ? '–' : zahl(p)}</span></button>`;
  };
  b.innerHTML = kopf(`<span class="tropfen voll"></span><span id="a-tau">${zahl(s.tau)}</span> Tau`) + `<div class="ausbau quer"><canvas></canvas>${M.REIHE.map(zeile).join('')}</div><p class="klein">${Object.values(s.erbe || {}).some(n => n) ? '<em class="erbe">+1</em> hast du mitgebracht, das bleibt dir in jedem Land. Was du hier kaufst, bleibt hier.' : 'Ausbau bleibt in diesem Land. Das große Blatt nimmst du mit.'}</p>`;
  const c = b.querySelector('canvas'), l = [...b.querySelectorAll('.kauf')], p = Math.min(2, devicePixelRatio || 1), malen = stufe => {
    const k = c.parentNode; if (!k.offsetWidth) return; const w = Math.round(k.offsetWidth * p), h = Math.round(k.offsetHeight * p); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    M.querschnitt(c, s, l.map(q => ({ y: q.offsetTop + q.offsetHeight / 2, h: q.offsetHeight })), stufe, Object.fromEntries(l.map(q => [q.dataset.k, q.matches('.kann')])), p);
  };
  if (wachsen && !matchMedia('(prefers-reduced-motion:reduce)').matches) { const w = wachsen; wachsen = null; const t0 = performance.now(), lauf = t => { if (offen !== 'ausbau') return; const e = Math.min(1, (t - t0) / 620), f = 1 - (1 - e) ** 3; malen({ ...s.ausbau, [w]: s.ausbau[w] - 1 + f }); if (e < 1) takt = requestAnimationFrame(lauf); }; takt = requestAnimationFrame(lauf); malen({ ...s.ausbau, [w]: s.ausbau[w] - 1 }); } else { wachsen = null; malen(s.ausbau); requestAnimationFrame(() => offen === 'ausbau' && c.isConnected && malen(s.ausbau)); }
  for (const q of l) q.onclick = () => kaufen(q);
}
function kaufen(q) {
  const k = q.dataset.k; if (!q.matches('.kann')) return nichtDrin(q); const wuensche = R.kaufen(S(), k); if (!wuensche) return;
  K.geraeusch('ab', { v: .7 }); K.gekauft(); navigator.vibrate?.(12);
  // Das Preisschild wird abgeschnitten und fällt
  const r = q.querySelector('.preis').getBoundingClientRect(), z = q.querySelector('.preis').cloneNode(true); z.classList.add('faellt'); Object.assign(z.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); $('decke').append(z); setTimeout(() => z.remove(), 750);
  wachsen = k; sp.gekauft(k); if (offen === 'ausbau') bogenAuf('ausbau');
  if (wuensche.length) setTimeout(() => { bogenZu(true); sp.feiern(wuensche, () => bogenAuf(S().wahl ? 'weiter' : 'ausbau')); }, 800);
}
function nichtDrin(q) { // zu teuer oder fertig: sagt es, statt stumm zu bleiben
  const s = q.querySelector('small'), p = q.querySelector('.preis'), alt = s.innerHTML; K.geraeusch('leg', { v: .3 }); p.getAnimations().forEach(a => a.cancel()); p.animate([0, -5, 5, -3, 0].map(x => ({ transform: `translateX(${x}px) rotate(${x * .5}deg)` })), { duration: 320 });
  if (q.dataset.sagt) return; q.dataset.sagt = 1; s.textContent = S().tag?.offen ? 'Erst den Mond des Tages aufhängen' : +q.dataset.fehlt ? `Es ${+q.dataset.fehlt === 1 ? 'fehlt' : 'fehlen'} noch ${zahl(+q.dataset.fehlt)} Tau` : 'Mehr geht hier nicht'; setTimeout(() => { delete q.dataset.sagt; if (s.isConnected) s.innerHTML = alt; }, 1700);
}

const naechstes = f => { const n = R.VERGLEICHE.find(e => e[0] > f); return n ? `Falz ${n[0]}: ${n[0] === 42 || n[0] === 103 ? 'das Ziel' : n[1]}.` : ''; };
const ARTEN = {
  papier(b) { // nach einem Neustart am Morgen und in der ersten Nacht eines Landes
    const f = R.festHeute(S()); b.innerHTML = kopf(f ? `Nacht ${S().nacht}: ${R.FESTE[f].name}` : `Papier für Nacht ${S().nacht}`, false) + (f ? `<p class="festsatz">${gross(R.FESTE[f].kurz)}.</p>` : '') + papiere(S());
    for (const q of b.querySelectorAll('.pap')) q.onclick = () => { bogenZu(); sp.papier(q.dataset.p); };
  },
  ausbau,
  blatt(b) {
    const s = S(), f = s.falze, fertig = s.wunsch.filter(w => w.ok), off = R.offeneWuensche(s);
    b.innerHTML = kopf('Das große Blatt') + `<canvas id="turm" width="1100" height="${innerHeight < 500 ? 300 : 460}"></canvas><p>${f === 1 ? 'Ein Falz' : `${f} Falze`}, ${R.dickeText(f)} dick: ${R.vergleich(f)}. Jeder weitere verdoppelt das Blatt und bringt 20 % mehr Tau, für immer. ${naechstes(f)}</p>${s.land.eig.map(e => `<p class="eigen"><b>${R.EIGENHEITEN[e].name}</b> ${R.EIGENHEITEN[e].text}</p>`).join('')}<h3>Wünsche dieses Landes</h3><div class="laternen">${off.map(w => laterne(w)).join('')}${fertig.map(w => `<div class="laterne fertig" style="--voll:1"><i></i><span>${R.WUNSCHTEXT[w.art](w.ziel)}</span><b>erfüllt</b></div>`).join('')}</div><p class="klein">${off[0]?.art === 'land' ? 'Nach dieser Nacht ziehst du weiter. Ab der vierten Nacht des Wartens sinkt das Ziel ein wenig.' : `Nach ${R.WUENSCHE_JE_LAND} erfüllten Wünschen kommt die Große Nacht. Geht lange keiner auf, werden sie kleiner.`}</p>`;
    M.turm($('turm'), s);
  },
  himmel(b) {
    const s = S(), l = s.album.slice().reverse(), heute = R.tagName(sp.jetzt()), t = s.tag?.name === heute ? s.tag : null, rest = 3 - (t?.versuche || 0);
    b.innerHTML = kopf('Dein Himmel') + (s.falze >= 2 ? `<div class="tagesmond"><div><b>Mond des Tages</b><small>${t?.best ? `Bestwert ${zahl(t.best)}. ` : ''}${rest > 0 ? `Heute für alle dasselbe Land. Noch ${rest} ${rest === 1 ? 'Versuch' : 'Versuche'}.` : 'Morgen gibt es ein neues Land.'}</small></div>${rest > 0 && !s.tag?.offen && !sp.N ? '<button class="haupt" id="tag">Schneiden</button>' : ''}</div>` : '') + (l.length ? '<div class="monde"></div><p class="klein">Tipp einen Mond an, dann spielt er sein Lied.</p>' : '<p>Hier hängen bald deine Monde.</p>');
    const m = b.querySelector('.monde'); if (m) l.forEach((o, i) => m.append(mondKnopf(o, () => bogenAuf('mond', o), i))); const k = $('tag'); if (k) k.onclick = () => sp.tag();
  },
  mond(b, o) { // hängt über dem Land von damals und spielt sein Lied
    const l = G.loecher(G.mondRaster(o, 160)), n = K.notenAus(l), BR = 700, HO = 875, r = BR * .27, my = BR * .31;
    b.innerHTML = kopf(`Nacht ${o.nacht}`) + `<div class="neuland"><canvas class="gross" width="${BR}" height="${HO}"></canvas><div class="seite"><h3>${ortsname(o.land)}${o.fest ? `, ${R.FESTE[o.fest].name}` : ''}</h3><dl class="daten">${[['Tau', zahl(o.tau)], ['Längste Kette', o.kette], [l.length === 1 ? 'Loch' : 'Löcher', l.length]].map(([n, v]) => `<div><dt>${n}</dt><dd>${v}</dd></div>`).join('')}</dl><div class="reihe"><button class="neben" id="lieb"></button><button class="neben" id="bildchen">Bild teilen</button><button class="haupt" id="alle">Alle Monde</button></div></div></div>`;
    const c = b.querySelector('.gross').getContext('2d'), F = B.landFarben(o.land), bild = sp.mondUeberLand(o, BR, HO), lieb = $('lieb'), zeig = () => { lieb.textContent = o.lieb ? 'Bleibt für immer' : 'Für immer behalten'; }; zeig();
    lieb.onclick = () => { o.lieb = o.lieb ? 0 : 1; zeig(); sp.sichern(); }; $('bildchen').onclick = () => sp.teilen(o, `Mein Papiermond aus Nacht ${o.nacht}`); $('alle').onclick = () => bogenAuf('himmel');
    K.wecken(); K.plattenspieler(null); let t0 = 0, pos = 0; const klingt = [], hof = hofBild(); c.drawImage(bild, 0, 0);
    const lauf = t => {
      if (offen !== 'mond') return; t0 ||= t + 700; const w = Math.max(0, (t - t0) / 9000); while (pos < n.length && n[pos].w <= w) { K.zunge(n[pos].m, { v: .45 * n[pos].v, x: n[pos].x }); klingt.push({ ...n[pos], t }); pos++; }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.drawImage(bild, 0, 0);
      if (w > 0 && w < 1) { const a = (w - .25) * Math.PI * 2, g = c.createLinearGradient(BR / 2, my, BR / 2 + Math.cos(a) * r, my + Math.sin(a) * r); g.addColorStop(0, F.l + '00'); g.addColorStop(1, F.l); c.strokeStyle = g; c.lineWidth = 3; c.beginPath(); c.moveTo(BR / 2, my); c.lineTo(BR / 2 + Math.cos(a) * r, my + Math.sin(a) * r); c.stroke(); }
      c.globalCompositeOperation = 'lighter'; for (const k of klingt) { const z = (t - k.t) / 900; if (z > 1) continue; const g = 60 + 90 * z; c.globalAlpha = (1 - z) ** 2; c.drawImage(hof, BR / 2 + k.x * r - g / 2, my + k.y * r - g / 2, g, g); }
      if (w < 1.15) takt = requestAnimationFrame(lauf);
    }; takt = requestAnimationFrame(lauf);
  },
  weiter(b, w = { schritt: 1, nr: -1 }) {
    const s = S();
    if (w.schritt === 1) {
      b.innerHTML = kopf('Dieses Land blüht. Zieh weiter.', false) + '<p>Such einen deiner Monde aus. Er wird zur Landkarte: Wo du geschnitten hast, steht im nächsten Land Wasser. Dort wächst nichts, aber Licht auf Wasser schwächt den Mond nicht.</p><div class="monde"></div>'; const m = b.querySelector('.monde');
      s.album.map((o, i) => [o, i]).filter(([o]) => o.land === s.land.nr || o.lieb).reverse().slice(0, 24).forEach(([o, i], n) => m.append(mondKnopf(o, () => { bogenAuf('weiter', { schritt: 2, nr: i }); }, n)));
    } else {
      const probe = { ...s, tag: null, nebel: [], pflanzen: [], land: { ...s.land, nr: s.land.nr + 1, wasser: s.album[w.nr] } };
      b.innerHTML = kopf('Dein nächstes Land', false) + '<div class="neuland"><div><div class="ausblick"></div>' + (R.wasser(probe).um ? '<p class="mitte">In diesem Mond ist mehr Loch als Papier. Darum wird hier das Papier zu Wasser.</p>' : '') + '<p class="mitte">Welche Eigenheit soll es haben? Zu jeder gehört ein Werkzeug, das dir für immer bleibt.</p></div><div><div class="ausbau">' + s.wahl.eig.map((e, i) => { const g = s.wahl.gabe?.[i]; return `<button class="kauf wahl" data-e="${e}"><b>${R.EIGENHEITEN[e].name}</b><small>${R.EIGENHEITEN[e].text}</small>${g ? `<span class="gabe" data-g="${g}"><span><strong>${R.AUSBAU[g].name}</strong> ${GABE[g]}</span></span>` : ''}</button>`; }).join('') + '</div><div class="reihe"><button class="neben" id="anders">Anderen Mond wählen</button></div></div></div>';
      b.scrollTop = 0; b.querySelector('.ausblick').append(sp.neuesLand(probe, s.album[w.nr], 700, 620)); $('anders').onclick = () => bogenAuf('weiter'); for (const q of b.querySelectorAll('.gabe')) q.prepend(M.werkzeugBild(s, q.dataset.g, 96)); for (const q of b.querySelectorAll('.kauf')) q.onclick = () => sp.weiterziehen(w.nr, q.dataset.e);
    }
  },
  neu(b, a) { const t = R.ARTEN[a]; b.innerHTML = kopf(t.name, false) + `<div class="vorstellung"></div><p class="mitte">${t.text}</p><div class="reihe"><button class="haupt" data-zu>Verstanden</button></div>`; b.querySelector('.vorstellung').append(M.artBild(S(), a, 320)); },
  fest(b, f) { const t = R.FESTE[f]; b.innerHTML = kopf(t.name, false) + `<div class="vorstellung"></div><p class="mitte">${t.text}</p><div class="reihe"><button class="haupt" data-zu>Verstanden</button></div>`; b.querySelector('.vorstellung').append(festBild(S(), f, 560)); },
  gross(b) { // Der Abschluss eines Landes kündigt sich an
    const s = S(), w = R.offeneWuensche(s)[0], bisher = Math.max(0, ...s.album.filter(m => m.land === s.land.nr).map(m => m.tau));
    b.innerHTML = kopf('Die Große Nacht', false) + `<div class="vorstellung"></div><p class="mitte">Fünf Wünsche sind erfüllt, einer bleibt: <b class="nb">${zahl(w.ziel)} Tau</b> mit einem einzigen Mond. Dann blüht das ganze Land, und du ziehst weiter.</p><p class="mitte klein">Dein bester Mond hier: ${zahl(bisher)} Tau. ${bisher >= w.ziel ? 'Du kannst es also schon.' : 'Nimm dir die Nächte, die du brauchst.'}</p><div class="reihe"><button class="haupt" data-zu>Ans Papier</button></div>`;
    b.querySelector('.vorstellung').append(laternenBild(s, 620, () => offen === 'gross')); for (let i = 0; i < 7; i++) K.zunge(K.stufe(i * 2 % 12), { v: .2, in: .35 + i * .24, weich: .45, lang: 2.6 });
  },
  app(b) {
    if (!IOS) { b.innerHTML = kopf('Als App ablegen') + `<p>Im Menü deines Browsers steht „App installieren“ oder „Zum Startbildschirm hinzufügen“. Dann hat das Spiel ein eigenes Symbol, füllt den Bildschirm und läuft auch ohne Netz.</p><p>Dein Spielstand liegt in diesem Browser. Leer dessen Daten nicht, oder heb dir vorher einen Sicherungscode auf.</p><div class="reihe"><button class="neben" id="code">Zum Sicherungscode</button><button class="haupt" data-zu>Gut</button></div>`; $('code').onclick = () => bogenAuf('sicherung'); return; }
    b.innerHTML = kopf('Leg den Mond auf deinen Home-Bildschirm') + `<p>Safari löscht Spielstände von Seiten, die du länger nicht öffnest. Als App auf dem Home-Bildschirm bleibt er liegen.</p><p>Tipp in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“. Die App fängt mit leerem Speicher an: Kopier vorher deinen Sicherungscode und spiel ihn dort im Menü ein.</p><div class="reihe"><button class="neben" data-zu>Später</button><button class="haupt" id="code">Zum Sicherungscode</button></div>`; $('code').onclick = () => bogenAuf('sicherung'); },
  nachtrag(b, n) { b.innerHTML = kopf(`Was Nacht ${S().nacht - 1} gebracht hat`, false) + `<p class="riesig"><span class="tropfen voll"></span>${zahl(n.tau)}</p><p class="mitte">${n.n ? `${n.n === 1 ? 'Eine Blüte ging' : `${n.n} Blüten gingen`} auf${n.kette > 1 ? `, die längste Kette hatte ${n.kette}` : ''}.` : 'Das Licht fiel nur auf Boden.'}${n.neu ? ` ${n.neu === 1 ? 'Ein neuer Keim steht' : `${n.neu} neue Keime stehen`} im Land.` : ''}</p><div class="reihe"><button class="haupt" data-zu>Weiter</button></div>`; },
  wieder(b, w) { b.innerHTML = kopf('Dein Mond hing noch', false) + `${w.tau ? `<p class="riesig"><span class="tropfen voll"></span>${zahl(w.tau)}</p>` : ''}<p class="mitte">${w.stunden < 1.5 ? 'Eine Stunde' : Math.round(w.stunden) + ' Stunden'} hat dein letzter Mond weiter geschienen${w.stunden > R.WEG_STUNDEN ? `, ${R.WEG_STUNDEN} davon zählen` : ''}. ${w.tau ? 'So viel Tau liegt im Gras.' : ''}${w.wach ? ' Alle Blüten sind ausgeruht.' : ''}</p><div class="reihe"><button class="haupt" data-zu>Weiter</button></div>`; },
  tabs(b) { b.innerHTML = kopf('Dein Mond hängt in einem anderen Fenster', false) + '<p>Dort wird gerade gespielt. Hier geht es mit dem Stand von dort weiter.</p><div class="reihe"><button class="haupt" id="hier">Hier weiterspielen</button></div>'; $('hier').onclick = () => location.reload(); },
  menue(b) {
    const s = S(), t = s.opt.ton, h = s.opt.hinten, wort = v => v === 0 ? 'aus' : v < 1 ? 'leise' : 'an', weiter = v => v === 1 ? .4 : v > 0 ? 0 : 1;
    b.innerHTML = kopf('Papiermond') + `<button class="schalter" id="ton"><span>Ton</span><i>${wort(t)}</i></button><button class="schalter" id="hinten"${t ? '' : ' disabled'}><span>Klänge der Nacht</span><i>${t ? wort(h) : 'aus'}</i></button><button class="schalter" id="fibel"><span>Was hier wächst</span><i>nachlesen</i></button><button class="schalter" id="sich"><span>Sicherungscode</span><i>kopieren oder einspielen</i></button><button class="schalter" id="app"><span>${IOS ? 'Auf den Home-Bildschirm' : 'Als App ablegen'}</span><i>so geht es</i></button><button class="schalter" id="weg"><span>Von vorn anfangen</span><i></i></button><p class="klein">Nacht ${s.nacht}, Land ${s.land.nr}. Längste Kette ${s.best.kette}, bester Mond ${zahl(s.best.tau)} Tau.</p><p class="klein">Klänge: Aufnahmen der University of Iowa, von Alfredo Costa Monteiro und aus der Sammlung radio aporee. Schriften: Averia Serif Libre von Dan Sayers und Londrina Solid von Marcelo Magalhães (beide OFL).</p>`;
    $('ton').onclick = () => { K.wecken(); sp.ton(weiter(t)); bogenAuf('menue'); }; $('hinten').onclick = () => { K.wecken(); sp.hinten(weiter(h)); bogenAuf('menue'); }; $('fibel').onclick = () => bogenAuf('fibel'); $('sich').onclick = () => bogenAuf('sicherung'); $('app').onclick = () => bogenAuf('app');
    let sicher = false; $('weg').onclick = e => { const i = e.currentTarget.querySelector('i'); if (!sicher) { sicher = true; i.innerHTML = '<span class="schlecht">Alles löschen? Noch einmal tippen</span>'; return; } bogenZu(); sp.uebernehmen(R.neuesSpiel((Math.random() * 2 ** 31) | 0, sp.jetzt())); };
  },
  fibel(b) {
    const s = S(); b.innerHTML = kopf('Was hier wächst'); const d = (a, n, t, bild = a && a !== 'b' && M.artBild(s, a)) => { const z = document.createElement('div'); z.className = bild ? 'art' : 'art regel'; const p = document.createElement('p'); p.innerHTML = `<b>${n}</b>${t}`; if (bild) z.append(bild); z.append(p); b.append(z); };
    for (const [k, a] of Object.entries(R.ARTEN)) if (k === 'b' || s.gesehen[k]) { d(k, a.name, a.text); if (k === 'b') b.append(leiter(s)); }
    const feste = Object.keys(R.FESTE).filter(f => s.gesehen['fest-' + f]); if (feste.length) b.append(Object.assign(document.createElement('h3'), { textContent: 'Besondere Nächte' })); for (const f of feste) d(null, R.FESTE[f].name, R.FESTE[f].text, festBild(s, f, 176));
    b.append(Object.assign(document.createElement('h3'), { textContent: 'So zählt der Mond' }));
    d(null, 'Kette', 'Tau eines Schnitts ist der Wert aller getroffenen Blüten mal ihre Anzahl. Acht Blüten auf einen Schnitt sind viel mehr als acht einzelne.'); d(null, 'Leuchtkraft', 'Das Licht verteilt sich auf alle Löcher. Halb so viel Loch, doppelt so hell, bis ×3.'); d(null, 'Genau schneiden', `${GROB ? 'Mit zwei Fingern' : 'Mit dem Mausrad'} holst du das Papier näher heran. Eine Blüte zählt, wenn sie fast ganz im Loch liegt.`); d(null, 'Vorspulen', 'Während der Nacht spult ein Tipp vor.'); d(null, 'Herausfallen', 'Hängt ein Stück nicht mehr am größten Teil des Papiers, fällt es ganz heraus.'); d(null, 'Säen', 'Unter jedem Abbild eines Schnitts keimt es. So wächst dein Land im Muster deiner Falze.');
  },
  sicherung(b) {
    b.innerHTML = kopf('Sicherungscode') + '<p>In diesem Code steckt dein ganzes Spiel. Kopier ihn in eine Notiz oder schick ihn an dein anderes Gerät.</p><textarea id="aus" readonly aria-label="Dein Sicherungscode">…</textarea><div class="reihe"><button class="haupt" id="kopier">Code kopieren</button></div><h3>Einspielen</h3><textarea id="ein" aria-label="Sicherungscode einfügen" placeholder="Code hier einfügen" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><p id="meldung" class="klein"></p><div class="reihe"><button class="neben" id="los">Diesen Stand laden</button></div>';
    const aus = $('aus'); D.codeAus(S()).then(c => { aus.value = c; }); aus.onfocus = () => aus.select();
    $('kopier').onclick = async e => { const k = e.currentTarget; try { await navigator.clipboard.writeText(aus.value); } catch { aus.focus(); aus.select(); aus.setSelectionRange(0, 1e6); document.execCommand('copy'); } k.textContent = 'Kopiert'; };
    let neu = null; $('los').onclick = async e => { const k = e.currentTarget, m = $('meldung'); if (neu) { bogenZu(); sp.uebernehmen(neu); sp.sage('Willkommen zurück.'); return; } try { neu = await D.codeEin($('ein').value); m.className = 'klein'; m.textContent = `Gefunden: Nacht ${neu.nacht}, Land ${neu.land.nr}, ${neu.falze} Falze. Er ersetzt den Stand auf diesem Gerät.`; k.textContent = 'Ja, ersetzen'; } catch (f) { m.className = 'klein schlecht'; m.textContent = f.message; } }; $('ein').oninput = () => { neu = null; $('los').textContent = 'Diesen Stand laden'; $('meldung').textContent = ''; };
  }
};
// Die Nachtkerze von jung bis alt, unter jeder steht ihr Wert
function leiter(s) {
  const l = document.createElement('div'), F = B.farben(s); l.className = 'leiter'; l.style.setProperty('--grund', B.PAPIER.schreib[0]); for (let lv = 0; lv < R.maxStufe(s); lv++) { const z = document.createElement('figure'), c = document.createElement('canvas'), q = pflanzenBild({ art: 'b', lv, id: 1, ruht: 0 }, F, s.land.nr, 150, 'oben', 1); c.width = c.height = 150; c.getContext('2d').drawImage(q, 0, 0, 150, 150); z.append(c, Object.assign(document.createElement('figcaption'), { textContent: R.wert(s, { art: 'b', lv }) })); l.append(z); } return l;
}
function mondKnopf(o, f, i = 0) { const k = document.createElement('button'), c = B.miniMond(o, 200); k.style.setProperty('--n', Math.min(i, 20)); k.style.setProperty('--tief', [10, 26, 16, 30, 12, 22, 8][i % 7] + 'px'); k.append(c, `Nacht ${o.nacht}`); if (o.fest) k.append(Object.assign(document.createElement('small'), { textContent: R.FESTE[o.fest].name.replace('schnuppen', '\u00adschnuppen') })); k.onclick = f; return k; }
