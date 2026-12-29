// Alles aus Papier: Wunschzettel, Dank, Kellerbuch, Einstellungen, Etiketten.
import { STUFEN, ROHDINGE, rohStufe, MERKMALE, EBENEN, KLIMA } from './daten.js';
import { LEUTE, alterText, gesucht, passt } from './wuensche.js';
import { KERZEN, GLAESER, offeneWuensche, reifgrad, wunschVon } from './regeln.js';
import { code, ausCode } from './stand.js';
export const $ = id => document.getElementById(id);
export function el(art, klasse, text, ...kinder) { const e = document.createElement(art); if (klasse) e.className = klasse; if (text != null) e.textContent = text; e.append(...kinder); return e; }
// Trennstellen für lange Namen auf schmalen Etiketten
const weich = n => n.replace(/(schimmel|schrumpel|kartoffel|leucht|eichen|glöckchen|grünspan|treib|rhabarber|kupfer|meister|versteiner|tausend|tauben|trauben|sauer)(?=[a-zäöü]{4,})/gi, '$1\u00AD');
const taste = (klasse, text, f) => { const b = el('button', klasse, text); b.type = 'button'; b.addEventListener('click', f); return b; };

export class UI {
  constructor(spiel) {
    this.sp = spiel; this.offen = null; this.et = []; this.fern = new Map(); this.hz = 0;
    $('k-zettel').onclick = () => spiel.oeffne('zettel'); $('k-buch').onclick = () => spiel.oeffne('buch'); $('k-menue').onclick = () => spiel.oeffne('menue'); $('schleier').onclick = () => this.zu(); $('kiste').addEventListener('pointerdown', e => e.stopPropagation());
    for (let i = 0; i < 3; i++) { const e = el('button', 'et'); e.type = 'button'; e.innerHTML = '<b></b><span></span><i></i>'; e.hidden = true; e.addEventListener('pointerdown', x => x.stopPropagation()); e.onclick = () => spiel.waehle(i); $('etiketten').append(e); this.et.push(e); }
    addEventListener('keydown', e => { if (e.key === 'Escape' && this.offen) { this.zu(); e.preventDefault(); } });
  }
  // ---- Blätter ----
  zeige(inhalt, art, beimSchliessen) { this.zu(true); this.offen = art; this.danach = beimSchliessen; $('kiste').replaceChildren(inhalt); $('kiste').hidden = $('schleier').hidden = false; this.sp.pause(true); inhalt.querySelector('.dunkeltaste,.zu')?.focus({ preventScroll: true }); }
  zu(still) { if (!this.offen) return; const f = this.danach, art = this.offen; this.offen = this.danach = null; $('kiste').hidden = $('schleier').hidden = true; $('kiste').replaceChildren(); this.sp.pause(false); if (!still) this.sp.ton.spiele('papier', { pegel: .7 }); f?.(art); }
  rahmen(titel) { const t = el('section', 'tafel'); t.setAttribute('role', 'dialog'); t.setAttribute('aria-label', titel); const z = taste('zu', '', () => this.zu()); z.setAttribute('aria-label', 'Schließen'); const i = el('div', 'inhalt'); t.append(el('header', '', null, el('h2', '', titel), z), i); return [t, i]; }
  brief(von, kinder) { const t = el('section', 'tafel brief p-' + von); t.setAttribute('role', 'dialog'); const l = LEUTE[von]; t.append(el('div', 'wer', null, el('b', '', l.name), el('span', '', l.wo)), ...kinder); return t; }

  zettel(ab = 0) {
    const s = this.sp.stand, alle = offeneWuensche(s); const neu = s.neu[0]; let i = Math.max(0, alle.findIndex(w => w.id === neu)); if (!s.neu.length) i = Math.min(ab, alle.length - 1);
    if (!alle.length) { const [t, k] = this.rahmen('Wunschzettel'); k.append(el('p', '', 'Gerade wünscht sich niemand etwas. Genieß die Ruhe.')); return this.zeige(t, 'zettel'); }
    const blatt = () => {
      const w = alle[i]; s.neu = s.neu.filter(x => x !== w.id); const rat = el('p', 'rat', w.tipp || 'Schau im Kellerbuch nach, woraus so etwas werden könnte.'); const erst = w.id === 'kaese'; rat.hidden = !erst;
      const k = [el('p', 'hand h-' + w.von, w.text), el('p', 'gesucht', null, el('b', '', 'Gesucht: '), document.createTextNode(gesucht(w)))]; const r = el('div', 'reihe'); r.append(taste('dunkeltaste', alle.length > 1 && s.neu.length ? 'Nächster Zettel' : 'Mach ich', () => { if (alle.length > 1 && s.neu.length) { i = alle.findIndex(x => x.id === s.neu[0]); if (i < 0) return this.zu(); neuBlatt(); } else this.zu(); })); if (!erst) r.append(taste('leichttaste', 'Rat geben lassen', e => { rat.hidden = !rat.hidden; e.currentTarget.textContent = rat.hidden ? 'Rat geben lassen' : 'Rat ausblenden'; })); k.push(rat, r);
      if (alle.length > 1) { const b = el('div', 'blaettern'); b.append(taste('leichttaste', 'Zurück', () => { i = (i + alle.length - 1) % alle.length; neuBlatt(); }), el('span', '', `Zettel ${i + 1} von ${alle.length}`), taste('leichttaste', 'Weiter', () => { i = (i + 1) % alle.length; neuBlatt(); })); k.push(b); } return this.brief(w.von, k);
    };
    const neuBlatt = () => { this.sp.ton.spiele('papier', { pegel: .6 }); $('kiste').replaceChildren(blatt()); }; this.sp.ton.spiele('papier'); this.zeige(blatt(), 'zettel', () => this.sp.zettelGelesen());
  }
  dank(erg, danach) {
    const w = erg.wunsch, kinder = [el('p', 'hand h-' + w.von, w.danke)]; const l = el('ul', 'lohn');
    for (const e of erg.er) { if (e.art !== 'lohn') continue; const li = el('li'); const bild = id => { const b = this.sp.foto.bild(id); b.className = 'bildchen'; return b; };
      if (e.was === 'roh') li.append(bild(rohStufe(e.id)), el('span', '', STUFEN[rohStufe(e.id)].n + ' steht jetzt in deinem Regal.')); else if (e.was === 'schluessel') li.append(this.zeichen('schluessel'), el('span', '', 'Ein Schlüssel. Das Gitter gibt den Weg frei: ' + EBENEN[e.id].name + '.')); else if (e.was === 'kerze') li.append(this.zeichen('kerze'), el('span', '', KERZEN[e.id].n + '. ' + KERZEN[e.id].t)); else if (e.was === 'glas') li.append(this.zeichen('glas'), el('span', '', GLAESER[e.id].n + ' für das Tablett. ' + GLAESER[e.id].t)); else if (e.was === 'seilzug') li.append(this.zeichen('seil'), el('span', '', 'Der Seilzug läuft wieder. Er bringt dich von jedem Podest schnell nach oben.')); else if (e.was === 'buch') li.append(this.zeichen('buch'), el('span', '', 'Das Kellerbuch. Darin steht, was aus deinen Dingen geworden ist.')); else continue; l.append(li); }
    if (l.children.length) kinder.push(l); kinder.push(el('div', 'reihe', null, taste('dunkeltaste', 'Gern geschehen', () => this.zu()))); this.zeige(this.brief(w.von, kinder), 'dank', danach);
  }
  zeichen(n) { const d = el('div', 'bildchen'); const p = { schluessel: '<circle cx="26" cy="26" r="11"/><path d="M34 34l24 24M49 49l7-7M56 56l6-6"/>', kerze: '<path d="M28 34h20v30H28zM38 34v-7"/><path d="M38 10c7 8 5 15 0 16-5-1-7-8 0-16z" fill="#ffb765" stroke="none"/>', glas: '<path d="M24 20h28v6l4 6v32H20V32l4-6zM22 14h32v6H22z"/><path d="M20 50h36v14H20z" fill="#e0962a" stroke="none"/>', seil: '<circle cx="38" cy="20" r="11"/><path d="M27 20v44M49 20v30M42 50h14v12H42z"/>', buch: '<path d="M14 16c10-3 18-2 24 3 6-5 14-6 24-3v42c-10-3-18-2-24 3-6-5-14-6-24-3zM38 19v42"/>' }[n]; d.innerHTML = `<svg viewBox="0 0 76 76" width="76" height="76" fill="none" stroke="#e8c98a" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">${p}</svg>`; return d; }

  // ---- Kellerbuch: Stammbäume der Rohdinge ----
  buch() {
    const s = this.sp.stand, [t, k] = this.rahmen('Kellerbuch'); const alle = Object.keys(STUFEN).length, n = Object.keys(s.buch).length; s.buchneu = false;
    k.append(el('p', '', n ? `${n} von ${alle} Zuständen hast du schon auf dem Tablett gehabt. Tippe ein Bild an.` : 'Noch leer. Was du auf dem Tablett hattest, trägt sich hier von selbst ein.')); this.chronik?.(k);
    const gezeigt = new Set(); for (const roh of ROHDINGE) { if (!s.roh.includes(roh)) continue; const start = rohStufe(roh); const f = el('div', 'fam'); f.append(el('h3', '', STUFEN[start].n)); const reihe = [[start, null]]; let erste = true; while (reihe.length) { const [von, text] = reihe.shift(); if (gezeigt.has(von) && !erste) continue; if (text) f.append(el('p', '', text)); const g = el('div', 'stufen'); let x = von; while (x && !gezeigt.has(x)) { gezeigt.add(x); g.append(this.karte(x)); const st = STUFEN[x]; if (s.buch[x]) for (const [b, z] of [...Object.entries(st.w || {}).filter(([q]) => q !== '_').map(([q, z]) => [KLIMA[q].kurz, z]), ...Object.entries(st.neben || {}).map(([q, z]) => ['neben ' + STUFEN[q].n, z])]) if (!gezeigt.has(z)) reihe.push([z, `${st.n} ${b}:`]); if (!s.buch[x]) break; x = st.w?._; } if (g.children.length) f.append(g); erste = false; } if (f.children.length > 1) k.append(f); }
    this.sp.ton.spiele('buch'); this.zeige(t, 'buch');
  }
  karte(id) { const s = this.sp.stand, da = !!s.buch[id]; const b = taste('st' + (da ? '' : ' unbekannt'), '', () => da ? this.einzeln(id) : 0); b.append(this.sp.foto.bild(id), document.createTextNode(da ? STUFEN[id].n : 'noch nicht gesehen')); if (!da) b.tabIndex = -1; return b; }
  einzeln(id) { const s = STUFEN[id], [t, k] = this.rahmen('Kellerbuch'); const d = el('div', '', null, el('h3', '', s.n), el('p', '', s.t), el('p', '', s.m.map(m => MERKMALE[m]).join(', ') + '.')); if (s.d) d.append(el('p', '', `Bleibt so für ${alterText(s.d)}.`)); else d.append(el('p', '', 'Verändert sich nicht mehr.')); k.append(el('div', 'einzeln', null, this.sp.foto.bild(id), d), el('div', 'reihe', null, taste('leichttaste', 'Zurück zum Buch', () => this.buch()))); this.sp.ton.spiele('papier', { pegel: .6 }); this.zeige(t, 'buch'); }

  // ---- Einstellungen ----
  menue() {
    const sp = this.sp, w = sp.wahl, [t, k] = this.rahmen('Einstellungen'); const schalter = (text, klein, wert, f) => { const b = taste('schalter', '', () => { wert = !wert; b.setAttribute('aria-checked', wert); f(wert); sp.sichereWahl(); }); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', !!wert); b.setAttribute('aria-label', text); const l = el('div', '', text); if (klein) l.append(el('small', '', klein)); k.append(el('div', 'zeile', null, l, b)); };
    schalter('Ton', 'Am iPad muss auch der Lautlos-Schalter aus sein.', w.ton, x => { w.ton = x; sp.ton.schalte(x); }); schalter('Weniger Bewegung', 'Die Kamera wippt beim Gehen nicht mit.', w.ruhig, x => { w.ruhig = x; }); schalter('Einfachere Grafik', 'Falls das Bild ruckelt.', w.einfach, x => { w.einfach = x; sp.grafik(); });
    const r = el('input'); r.type = 'range'; r.min = .5; r.max = 1.8; r.step = .05; r.value = w.empfindlich ?? 1; r.setAttribute('aria-label', 'Umsehen, Tempo'); r.oninput = () => { w.empfindlich = +r.value; sp.sichereWahl(); }; k.append(el('div', 'zeile', null, el('div', '', 'Tempo beim Umsehen'), r));
    k.append(el('h3', 'ab', 'So steuerst du'), el('p', 'klein', sp.touch ? 'Linker Daumen: gehen. Rechter Daumen: umsehen. Kurz tippen: nehmen, abstellen, öffnen. Tippe zwei Dinge auf dem Tablett nacheinander an, um sie zu tauschen.' : 'W, A, S, D oder Pfeiltasten: gehen, mit Umschalt schneller. Maus: umsehen. Klick: nehmen, abstellen, öffnen. 1, 2, 3: Ding auf dem Tablett wählen. Z: Zettel, B: Kellerbuch, Escape: Maus frei.'));
    const app = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone; if (!app) k.append(el('h3', 'ab', 'Auf den Home-Bildschirm'), el('p', 'klein', 'Als App spielst du ohne Browserleisten, und Safari löscht den Spielstand nicht nach ein paar Wochen Pause. In Safari auf das Teilen-Zeichen tippen, dann „Zum Home-Bildschirm“. Die App beginnt mit einem eigenen Spielstand: Nimm deinen Sicherungscode mit.'));
    k.append(el('h3', 'ab', 'Sicherungscode'), el('p', 'klein', 'Damit kommt dein Keller auf ein anderes Gerät oder nach einem Verlust zurück.')); const f = el('textarea'); f.placeholder = 'Code hier einfügen, um einen Keller zurückzuholen'; f.setAttribute('aria-label', 'Sicherungscode'); f.spellcheck = false; const m = el('p', 'meldung');
    k.append(f, m, el('div', 'reihe', null, taste('dunkeltaste', 'Code kopieren', async () => { const c = code(sp.stand); f.value = c; try { await navigator.clipboard.writeText(c); m.textContent = 'Kopiert. Leg ihn zum Beispiel in deine Notizen.'; } catch { f.focus(); f.select(); m.textContent = 'Der Code ist markiert. Bitte von Hand kopieren.'; } }), taste('leichttaste', 'Keller zurückholen', () => { const r = ausCode(f.value); if (r.fehler) { m.textContent = r.fehler; return; } sp.uebernimm(r.stand); this.zu(); sp.sage('Dein Keller ist wieder da.'); })));
    let sicher = false; k.append(el('h3', 'ab', 'Von vorn')); const v = taste('leichttaste', 'Neuen Keller beginnen', () => { if (!sicher) { sicher = true; v.textContent = 'Wirklich? Noch einmal tippen löscht diesen Keller.'; return; } sp.neuAnfang(); }); k.append(v, el('p', 'klein', `Fassung ${sp.fassung}. Klänge, Modelle und Schriften sind frei nutzbar, die Quellen stehen im Projekt.`)); this.zeige(t, 'menue');
  }

  // ---- Etiketten am Tablett ----
  etiketten(tab, stand, b, h, voll) {
    for (let i = 0; i < 3; i++) { const e = this.et[i], d = stand.tablett[i]; const da = !!d && !this.sp.versteckt; if (e.hidden === da) e.hidden = !da; if (!da) { e._s = null; continue; } const p = tab.bildort(i, b, h); const br = e.offsetWidth || 110, ho = e.offsetHeight || 52; const y = Math.min(h - ho - 8 - this.unten, p.y + 6); const x = Math.max(br / 2 + 6, Math.min(b - br / 2 - 6, p.x)); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; e.style.setProperty('--g', reifgrad(d).toFixed(3)); if (voll || e._s !== d.s) this.fuelle(e, d, i); }
  }
  fuelle(e, d, i) { const s = STUFEN[d.s], st = this.sp.stand; if (e._s !== d.s) { if (e._s && e._d === d) { e.classList.remove('wandel'); void e.offsetWidth; e.classList.add('wandel'); } e._s = d.s; e._d = d; e.children[0].textContent = weich(s.n); } const a = alterText(d.a); if (e._a !== a) { e._a = a; e.children[1].textContent = d.a > 0 ? a : 'frisch'; } const gut = this.sp.offen.some(w => passt(w, d)); if (gut !== !!e._g) { e._g = gut; if (gut) { e.append(el('em')); this.sp.ton.spiele('stempel', { pegel: .8 }); } else e.querySelector('em')?.remove(); } e.classList.toggle('eilt', gut && reifgrad(d) > .72 && !!s.d); if (i != null) { e.classList.toggle('gewaehlt', this.sp.gewaehlt === i); e.classList.toggle('glas', i === 2 && !!st.glas); } e.setAttribute('aria-label', `${s.n}, ${a}${gut ? ', passt zu einem Wunsch' : ''}`); }
  // Etiketten an abgestellten Dingen: liste [{k, d, x, y}]
  fernEtiketten(liste) { const da = new Set(); for (const { k, d, x, y } of liste) { da.add(k); let e = this.fern.get(k); if (!e) { e = el('div', 'et fern'); e.innerHTML = '<b></b><span></span><i></i>'; $('etiketten').prepend(e); this.fern.set(k, e); } this.fuelle(e, d, null); e.style.setProperty('--g', reifgrad(d).toFixed(3)); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } for (const [k, e] of this.fern) if (!da.has(k)) { e.remove(); this.fern.delete(k); } }

  hinweis(text) { if (text === this.ht) return; this.ht = text; const h = $('hinweis'); if (text) { h.style.width = ''; h.textContent = text; const r = document.createRange(); r.selectNodeContents(h); const w = r.getBoundingClientRect().width; if (w) h.style.width = Math.ceil(w) + 42 + 'px'; h.classList.add('an'); } else h.classList.remove('an'); }
  titel(name, satz) { const t = $('raumtitel'); t.children[0].textContent = name; t.children[1].textContent = satz; t.classList.add('an'); clearTimeout(this.tt); this.tt = setTimeout(() => t.classList.remove('an'), 2800); }
  zahl() { const s = this.sp.stand, n = s.aktiv.length, z = $('zettelzahl'); z.hidden = !n; z.textContent = n; z.classList.toggle('neu', s.neu.length > 0); $('buchneu').hidden = !s.buchneu; }
}
export { wunschVon };
