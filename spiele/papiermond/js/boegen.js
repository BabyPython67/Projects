// Alles, was als Bogen Papier über dem Spiel liegt: Ausbau, großes Blatt, Himmel, Menü.
import * as R from './regeln.js';
import * as B from './bild.js';
import * as K from './klang.js';
import * as G from './geo.js';
import * as D from './stand.js';
let sp = null, offen = null, takt = 0; const $ = i => document.getElementById(i), zahl = R.zahl;
const X = '<button class="zu" aria-label="Schließen"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" class="l"/></svg></button>';
const kopf = (t, zu = true) => `<div class="kopf"><h2>${t}</h2>${zu ? X : ''}</div>`;
export const bogenOffen = () => !!offen;
export function einrichten(s) {
  sp = s; $('decke').addEventListener('click', e => { if (e.target === $('decke') && !['weiter', 'papier', 'tabs'].includes(offen)) bogenZu(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && offen && !['weiter', 'papier', 'tabs'].includes(offen)) bogenZu(); });
}
export function bogenZu() { const war = offen; cancelAnimationFrame(takt); offen = null; $('decke').hidden = true; $('bogen').innerHTML = ''; if (['wieder', 'neu', 'app'].includes(war)) setTimeout(() => sp.danach(), 0); }
export function bogenAuf(art, x) {
  cancelAnimationFrame(takt); const neu = offen !== art; offen = art; const b = $('bogen'), oben = b.scrollTop; $('decke').hidden = false; ARTEN[art](b, x);
  for (const z of b.querySelectorAll('.zu,[data-zu]')) z.onclick = () => bogenZu(); if (neu) { b.scrollTop = 0; b.focus({ preventScroll: true }); K.geraeusch('schieb1', { v: .35 }); } else b.scrollTop = oben;
}
const S = () => sp.S;
export const papiere = s => `<div class="papiere">${s.angebot.map(p => `<button class="pap" data-p="${p}" style="background:${B.PAPIER[p][0]}"><b>${R.PAPIERE[p].name}</b><span>${R.PAPIERE[p].plus}</span>${R.PAPIERE[p].minus ? `<span class="minus">${R.PAPIERE[p].minus}</span>` : ''}</button>`).join('')}</div>`;
const ARTEN = {
  papier(b) { // nach einem Neustart am Morgen und in der ersten Nacht eines Landes
    b.innerHTML = kopf(`Papier für Nacht ${S().nacht}`, false) + papiere(S());
    for (const q of b.querySelectorAll('.pap')) q.onclick = () => { bogenZu(); sp.papier(q.dataset.p); };
  },
  ausbau(b) {
    const s = S();
    b.innerHTML = kopf(`${zahl(s.tau)} Tau`) + '<div class="ausbau">' + Object.entries(R.AUSBAU).map(([k, a]) => { const n = s.ausbau[k], voll = n >= a.max, p = R.kosten(s, k); return `<button class="kauf" data-k="${k}" ${voll || p > s.tau || s.tag?.offen ? 'disabled' : ''}><b>${a.name}${n ? ' ' + (n + 1) : ''}</b><small>${a.text}</small><span class="preis">${voll ? 'fertig' : zahl(p)}</span></button>`; }).join('') + '</div><p class="klein" style="margin-top:12px">Ausbau gilt für dieses Land. Was bleibt, ist das große Blatt.</p>';
    for (const q of b.querySelectorAll('.kauf')) q.onclick = () => { if (!R.kaufen(S(), q.dataset.k)) return; K.geraeusch('klick', { v: .5 }); [0, 2, 4].forEach((n, i) => K.zunge(K.stufe(n + S().ausbau[q.dataset.k]), { v: .35, in: i * .07 })); if (q.dataset.k === 'land') bogenZu(); sp.gekauft(); if (offen) bogenAuf('ausbau'); };
  },
  blatt(b) {
    const s = S(), f = s.falze, fertig = s.wunsch.filter(w => w.ok), off = R.offeneWuensche(s);
    b.innerHTML = kopf(`${R.dickeText(f)} dick`) + `<p>Nach ${f} ${f === 1 ? 'Falz' : 'Falzen'}: ${R.vergleich(f)}. Jeder Falz verdoppelt das Blatt und bringt 20 % mehr Tau, für immer.</p><canvas id="turm" width="1100" height="420"></canvas>${s.land.eig.map(e => `<p class="klein"><b>${R.EIGENHEITEN[e].name}:</b> ${R.EIGENHEITEN[e].text}</p>`).join('')}<h3>Wünsche von Land ${s.land.nr}</h3>` + off.map(w => `<div class="wunsch"><p><span>${R.WUNSCHTEXT[w.art](w.ziel)}</span><b>${zahl(Math.min(w.ist, w.ziel))} / ${zahl(w.ziel)}</b></p><div class="balken"><i style="width:${Math.min(100, w.ist / w.ziel * 100)}%"></i></div></div>`).join('') + fertig.map(w => `<div class="wunsch fertig"><p><span>${R.WUNSCHTEXT[w.art](w.ziel)}</span><b>erfüllt</b></p></div>`).join('') + `<p class="klein" style="margin-top:10px">${off[0]?.art === 'land' ? 'Nach dieser Nacht ziehst du weiter. Ab der vierten Nacht des Wartens sinkt das Ziel jede Nacht ein wenig.' : `Nach ${R.WUENSCHE_JE_LAND} erfüllten Wünschen kommt die Große Nacht. Es stehen mehr zur Wahl, als du brauchst. Geht lange keiner auf, werden sie kleiner.`}</p>`;
    turm($('turm'), f);
  },
  himmel(b, x) {
    const s = S(), l = s.album.slice().reverse(), heute = R.tagName(sp.jetzt()), t = s.tag?.name === heute ? s.tag : null, rest = 3 - (t?.versuche || 0);
    b.innerHTML = kopf('Dein Himmel') + (s.falze >= 2 ? `<div class="kauf" style="cursor:default"><b>Mond des Tages</b><small>${t?.best ? `Bestwert ${zahl(t.best)}. ` : ''}${rest > 0 ? `Heute für alle dasselbe Land. Noch ${rest} ${rest === 1 ? 'Versuch' : 'Versuche'}.` : 'Morgen gibt es ein neues Land.'}</small>${rest > 0 && !s.tag?.offen && !sp.N ? '<button class="preis" id="tag">Schneiden</button>' : ''}</div>` : '') + (l.length ? '<div class="monde"></div><p class="klein" style="margin-top:10px">Tipp einen Mond an, dann spielt er sein Lied.</p>' : '<p>Hier hängen bald deine Monde.</p>');
    const m = b.querySelector('.monde'); if (m) l.forEach(o => m.append(mondKnopf(o, () => bogenAuf('mond', o)))); const k = $('tag'); if (k) k.onclick = () => sp.tag();
  },
  mond(b, o) {
    const r = G.mondRaster(o, 160), l = G.loecher(r), n = K.notenAus(l);
    b.innerHTML = kopf(`Nacht ${o.nacht}`) + `<div class="dunkel"><canvas class="gross" width="900" height="900"></canvas></div><p>Land ${o.land}, ${zahl(o.tau)} Tau, längste Kette ${o.kette}, ${l.length} Löcher.</p><div class="reihe"><button class="neben" id="lieb"></button><button class="neben" id="bildchen">Bild teilen</button><button class="haupt" id="alle">Alle Monde</button></div>`;
    const c = b.querySelector('.gross').getContext('2d'), bild = B.miniMond(o, 860), lieb = $('lieb'), zeig = () => { lieb.textContent = o.lieb ? 'Bleibt für immer' : 'Aufheben'; }; zeig();
    lieb.onclick = () => { o.lieb = o.lieb ? 0 : 1; zeig(); sp.sichern(); }; $('bildchen').onclick = () => sp.teilen(o, `Mein Papiermond aus Nacht ${o.nacht}`); $('alle').onclick = () => bogenAuf('himmel');
    K.wecken(); K.plattenspieler(null); const F = B.FARBEN[(o.land - 1) % 7]; let t0 = 0, pos = 0;
    const lauf = t => { if (offen !== 'mond') return; t0 ||= t + 500; const w = Math.max(0, (t - t0) / 9000); while (pos < n.length && n[pos].w <= w) { K.zunge(n[pos].m, { v: .45 * n[pos].v, x: n[pos].x }); pos++; } c.clearRect(0, 0, 900, 900); c.drawImage(bild, 20, 20); if (w < 1) { const a = (w - .25) * Math.PI * 2; c.strokeStyle = F.f[0]; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(450, 450); c.lineTo(450 + Math.cos(a) * 412, 450 + Math.sin(a) * 412); c.stroke(); } if (w < 1.05) takt = requestAnimationFrame(lauf); }; takt = requestAnimationFrame(lauf);
  },
  weiter(b, w = { schritt: 1, nr: -1 }) {
    const s = S();
    if (w.schritt === 1) {
      b.innerHTML = kopf('Dieses Land blüht. Zieh weiter.', false) + '<p>Such einen deiner Monde aus. Er wird zur Landkarte: Wo du geschnitten hast, steht im nächsten Land Wasser. Dort wächst nichts, aber Licht auf Wasser schwächt den Mond nicht.</p><div class="monde"></div>'; const m = b.querySelector('.monde');
      s.album.map((o, i) => [o, i]).filter(([o]) => o.land === s.land.nr || o.lieb).reverse().slice(0, 24).forEach(([o, i]) => m.append(mondKnopf(o, () => { bogenAuf('weiter', { schritt: 2, nr: i }); })));
    } else {
      const probe = { ...s, tag: null, land: { ...s.land, nr: s.land.nr + 1, wasser: s.album[w.nr] } };
      b.innerHTML = kopf('Dein nächstes Land', false) + '<div class="dunkel"><canvas class="gross" width="700" height="700"></canvas></div><p>Welche Eigenheit soll es haben?</p><div class="ausbau">' + s.wahl.eig.map(e => `<button class="kauf" data-e="${e}" style="grid-template-columns:1fr"><b>${R.EIGENHEITEN[e].name}</b><small>${R.EIGENHEITEN[e].text}</small></button>`).join('') + '</div><div class="reihe"><button class="neben" id="anders">Anderen Mond wählen</button></div>';
      b.scrollTop = 0; b.querySelector('.gross').getContext('2d').drawImage(B.landBild(probe, 700), 0, 0); $('anders').onclick = () => bogenAuf('weiter'); for (const q of b.querySelectorAll('.kauf')) q.onclick = () => sp.weiterziehen(w.nr, q.dataset.e);
    }
  },
  neu(b, a) { const t = R.ARTEN[a]; b.innerHTML = kopf(t.name, false) + `<div class="art" style="border:0"></div><div class="reihe"><button class="haupt" data-zu>Verstanden</button></div>`; b.querySelector('.art').append(artBild(a), Object.assign(document.createElement('p'), { textContent: t.text })); },
  app(b) { b.innerHTML = kopf('Leg den Mond auf deinen Home-Bildschirm') + `<p>Safari löscht Spielstände von Seiten, die du länger nicht öffnest. Als App auf dem Home-Bildschirm bleibt er liegen.</p><p>Tipp in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“. Die App fängt mit leerem Speicher an: Kopier vorher deinen Sicherungscode und spiel ihn dort im Menü ein.</p><div class="reihe"><button class="neben" data-zu>Später</button><button class="haupt" id="code">Zum Sicherungscode</button></div>`; $('code').onclick = () => bogenAuf('sicherung'); },
  wieder(b, w) { b.innerHTML = kopf('Dein Mond hing noch', false) + `<p>${w.stunden < 1.5 ? 'Eine Stunde' : Math.round(w.stunden) + ' Stunden'} hat dein letzter Mond weiter geschienen${w.stunden > R.WEG_STUNDEN ? `, ${R.WEG_STUNDEN} davon zählen` : ''}. ${w.tau ? `<b>${zahl(w.tau)} Tau</b> liegen im Gras.` : ''}${w.wach ? ' Alle Blüten sind ausgeruht.' : ''}</p><div class="reihe"><button class="haupt" data-zu>Weiter</button></div>`; },
  tabs(b) { b.innerHTML = kopf('Dein Mond hängt in einem anderen Fenster', false) + '<p>Dort wird gerade gespielt. Hier geht es mit dem Stand von dort weiter.</p><div class="reihe"><button class="haupt" id="hier">Hier weiterspielen</button></div>'; $('hier').onclick = () => location.reload(); },
  menue(b) {
    const s = S(), t = s.opt.ton;
    b.innerHTML = kopf('Papiermond') + `<button class="schalter" id="ton"><span>Ton</span><i>${t === 0 ? 'aus' : t < 1 ? 'leise' : 'an'}</i></button><button class="schalter" id="fibel"><span>Was hier wächst</span><i>nachlesen</i></button><button class="schalter" id="sich"><span>Sicherungscode</span><i>kopieren oder einspielen</i></button><button class="schalter" id="app"><span>Auf den Home-Bildschirm</span><i>so geht es</i></button><button class="schalter" id="weg"><span>Von vorn anfangen</span><i></i></button><p class="klein" style="margin-top:12px">Nacht ${s.nacht}, Land ${s.land.nr}. Längste Kette ${s.best.kette}, bester Mond ${zahl(s.best.tau)} Tau.</p><p class="klein">Papiergeräusche: Kenney (CC0). Schrift: Averia Serif Libre von Dan Sayers (OFL).</p>`;
    $('ton').onclick = () => { K.wecken(); sp.ton(t === 1 ? .4 : t > 0 ? 0 : 1); bogenAuf('menue'); }; $('fibel').onclick = () => bogenAuf('fibel'); $('sich').onclick = () => bogenAuf('sicherung'); $('app').onclick = () => bogenAuf('app');
    let sicher = false; $('weg').onclick = e => { const i = e.currentTarget.querySelector('i'); if (!sicher) { sicher = true; i.innerHTML = '<span class="schlecht">Alles löschen? Noch einmal tippen</span>'; return; } bogenZu(); sp.uebernehmen(R.neuesSpiel((Math.random() * 2 ** 31) | 0, sp.jetzt())); };
  },
  fibel(b) {
    const s = S(); b.innerHTML = kopf('Was hier wächst'); const d = (a, n, t) => { const z = document.createElement('div'); z.className = 'art'; const p = document.createElement('p'); p.innerHTML = `<b>${n}</b><br>${t}`; z.append(a ? artBild(a) : document.createElement('span'), p); b.append(z); };
    for (const [k, a] of Object.entries(R.ARTEN)) if (k === 'b' || s.gesehen[k]) d(k, a.name, a.text);
    d(null, 'Kette', 'Tau eines Schnitts = Wert aller getroffenen Blüten × Zahl der Blüten. Acht Blüten auf einen Schnitt sind viel mehr als acht einzelne.'); d(null, 'Leuchtkraft', 'Das Licht verteilt sich auf alle Löcher. Halb so viel Loch, doppelt so hell, bis ×3.'); d(null, 'Genau schneiden', 'Mit zwei Fingern (oder dem Mausrad) holst du das Papier näher heran. Während der Nacht spult ein Tipp vor.'); d(null, 'Herausfallen', 'Hängt ein Stück nicht mehr am größten Teil des Papiers, fällt es ganz heraus.'); d(null, 'Säen', 'Unter jedem Abbild eines Schnitts keimt es. So wächst dein Land im Muster deiner Falze.');
  },
  sicherung(b) {
    b.innerHTML = kopf('Sicherungscode') + '<p>In diesem Code steckt dein ganzes Spiel. Kopier ihn in eine Notiz oder schick ihn an dein anderes Gerät.</p><textarea id="aus" readonly aria-label="Dein Sicherungscode">…</textarea><div class="reihe"><button class="haupt" id="kopier">Code kopieren</button></div><h3>Einspielen</h3><textarea id="ein" aria-label="Sicherungscode einfügen" placeholder="Code hier einfügen" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><p id="meldung" class="klein"></p><div class="reihe"><button class="neben" id="los">Diesen Stand laden</button></div>';
    const aus = $('aus'); D.codeAus(S()).then(c => { aus.value = c; }); aus.onfocus = () => aus.select();
    $('kopier').onclick = async e => { const k = e.currentTarget; try { await navigator.clipboard.writeText(aus.value); } catch { aus.focus(); aus.select(); aus.setSelectionRange(0, 1e6); document.execCommand('copy'); } k.textContent = 'Kopiert'; };
    let neu = null; $('los').onclick = async e => { const k = e.currentTarget, m = $('meldung'); if (neu) { bogenZu(); sp.uebernehmen(neu); sp.sage('Willkommen zurück.'); return; } try { neu = await D.codeEin($('ein').value); m.className = 'klein'; m.textContent = `Gefunden: Nacht ${neu.nacht}, Land ${neu.land.nr}, ${neu.falze} Falze. Er ersetzt den Stand auf diesem Gerät.`; k.textContent = 'Ja, ersetzen'; } catch (f) { m.className = 'klein schlecht'; m.textContent = f.message; } }; $('ein').oninput = () => { neu = null; $('los').textContent = 'Diesen Stand laden'; $('meldung').textContent = ''; };
  }
};
function mondKnopf(o, f) { const k = document.createElement('button'), c = B.miniMond(o, 200); k.append(c, `Nacht ${o.nacht}`); k.onclick = f; return k; }
function artBild(a) { const c = document.createElement('canvas'); c.width = c.height = 104; const g = c.getContext('2d'); if (a === 'n') { const v = g.createRadialGradient(52, 52, 0, 52, 52, 50); v.addColorStop(0, '#5f6473'); v.addColorStop(1, '#5f647300'); g.fillStyle = v; g.fillRect(0, 0, 104, 104); } else g.drawImage(B.bildchen(a, a === 'b' ? 4 : 0, B.farben(S()), 104, 'oben'), 0, 0, 104, 104); return c; }
function turm(c, f) { // Das große Blatt neben Dingen, die man kennt (jeder Schritt verdoppelt)
  const g = c.getContext('2d'), b = c.width, h = c.height, max = f < R.MOND_FALZE ? 42 : 103, v = g.createLinearGradient(0, 0, b, 0); v.addColorStop(0, '#1d3a4a'); v.addColorStop(1, '#0a1020'); g.fillStyle = v; g.fillRect(0, 0, b, h);
  const x0 = 50, x1 = b - 90, y = h - 120, X1 = n => x0 + (x1 - x0) * n / max; let z = 17; for (let i = 0; i < 60; i++) { z = z * 16807 % 2147483647; const a = z % b; z = z * 16807 % 2147483647; g.fillStyle = `rgba(255,255,255,${a / b * .6})`; g.fillRect(a, z % (h - 150), 2.5, 2.5); }
  g.fillStyle = '#f4ecdc'; g.beginPath(); g.arc(x1 + 32, y - 60, 40, 0, 7); g.fill(); g.lineCap = 'butt';
  for (let i = 0; i < max; i++) { const hh = 14 + 150 * (i / max) ** 1.4; g.fillStyle = i < f ? (i % 2 ? '#efe5cf' : '#d8c8a6') : 'rgba(255,255,255,.1)'; g.fillRect(X1(i) + 1.5, y - hh, (x1 - x0) / max - 3, hh); }
  g.fillStyle = '#ffd98f'; g.font = '700 42px Averia,Georgia,serif'; g.textAlign = f > max * .7 ? 'right' : f < max * .25 ? 'left' : 'center'; g.fillText(R.dickeText(f), f < max * .25 ? x0 : X1(f), 70);
  g.fillStyle = '#b9c3cf'; g.font = '34px Averia,Georgia,serif'; g.textAlign = 'left'; const n = R.VERGLEICHE.find(e => e[0] > f); if (n) g.fillText(`Als Nächstes, Falz ${n[0]}: ${n[0] === 42 || n[0] === 103 ? 'das Ziel' : n[1]}`, x0, h - 45, b - 100);
}
