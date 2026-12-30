// Jahrgang: verbindet Regeln, Welt, Steuerung, Oberfläche und Klang.
import * as THREE from 'three';
import { Bild } from './bild.js'; import { Welt, ladeTexturen, NEBEL } from './welt.js'; import { Spieler } from './spieler.js'; import { Tablett, baueDing, raeumeWeg } from './tablett.js';
import { ladeModelle } from './ausstattung.js'; import { richteRaeumeEin } from './raeume.js'; import { Vorkeller, UNSICHTBAR } from './vorkeller.js'; import { UI, $ } from './ui.js'; import { Ton } from './ton.js'; import { Foto } from './foto.js';
import * as R from './regeln.js'; import { lade, sichere, SCHLUESSEL } from './stand.js'; import { EBENEN, STUFEN, KLIMA, rohStufe } from './daten.js'; import { gesucht, passt, alterText } from './wuensche.js';
import { rateBei, ebeneBei, ebenePodest, setzeWelt, WINKEL, HOEHE, TIEFSTE, ausRaum } from './geo.js';

import { Vorrat, nachfolger } from './vorrat.js'; import { Unten } from './unten.js'; import { warteten, bitteNach } from './chronik.js';

/* global __FASSUNG__ */
const q = new URLSearchParams(location.search), PI = Math.PI, NUR = new Set(['touch', 'pen']); const V3 = THREE.Vector3;
const speicher = (() => { try { const s = localStorage; s.setItem('jahrgang.probe', '1'); s.removeItem('jahrgang.probe'); return s; } catch { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; }, removeItem: k => { delete m[k]; } }; } })();

// Kerze: Aus nächster Nähe wird Licht nicht mehr heller, sonst überstrahlt die Wand das ganze Bild. Gilt nur für das weit reichende Kerzenlicht.
THREE.ShaderChunk.lights_pars_begin = THREE.ShaderChunk.lights_pars_begin.replace('pow( lightDistance, decayExponent )', 'pow( max( lightDistance, cutoffDistance > 10.0 ? 1.15 : 0.0 ), decayExponent )');
class Spiel {
  constructor() {
    this.fassung = __FASSUNG__; this.wahl = { ton: false, ruhig: matchMedia('(prefers-reduced-motion:reduce)').matches, empfindlich: 1, ...this.leseWahl() }; this.touch = matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 1 && !matchMedia('(pointer:fine)').matches);
    this.stand = lade(speicher); this.neuling = !this.stand; this.stand ||= R.neuerStand(); this.offen = R.offeneWuensche(this.stand); this.gewaehlt = null; this.pausiert = true; this.zeit = 0; this.abgestellt = {}; this.tempo = 0; this.unten = 0; this.meldeBis = 0; this.warKlima = 'still'; this.warEbene = 0; this.schlange = [];
    this.bild = new Bild($('bild'), this.wahl.einfach ? 0 : this.touch ? 2 : 2); this.szene = new THREE.Scene(); this.kamera = new THREE.PerspectiveCamera(66, 1, .06, 60); this.ton = new Ton(); this.foto = new Foto(this.bild.r); this.strahl = new THREE.Raycaster(); this.strahl.far = 30;
    this.kerze = new THREE.PointLight(0xffa552, 3.3, 14, 1.35); this.kerze.castShadow = true; const s = this.kerze.shadow; s.mapSize.set(512, 512); s.camera.near = .12; s.camera.far = 9; s.bias = -.004; s.radius = 3; this.szene.add(this.kerze); this.him = new THREE.HemisphereLight(0x90a8b8, 0x4a3a2c, .5); this.szene.add(this.him); this.himZiel = new THREE.Color();
    this.spieler = new Spieler($('bild'), this.kamera, this.wahl); this.spieler.beiTipp = z => this.tippe(z); this.spieler.beiSchritt = () => this.schrittKlang(); this.tab = new Tablett(); this.ui = new UI(this); this.ui.unten = 0;
    addEventListener('resize', () => this.groesse()); addEventListener('orientationchange', () => setTimeout(() => this.groesse(), 250)); this.groesse();
    addEventListener('keydown', e => this.taste(e)); addEventListener('pointerdown', e => { if (NUR.has(e.pointerType)) this.touch = true; }, true); $('bild').addEventListener('pointermove', e => { this.maus = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null; });
    const weg = () => { this.sichere(); this.ton.ruhe(true); }; addEventListener('pagehide', weg); document.addEventListener('visibilitychange', () => { if (document.hidden) weg(); else { this.ton.ruhe(false); this.alt = performance.now(); } });
    $('los-ton').onclick = () => this.los(true); $('los-stumm').onclick = () => this.los(false); $('k-seil').onclick = () => this.seilfahrt();
    this.lade();
  }
  set offen(l) { this.alle = l; this.nurOben = l.filter(w => !w.unten); } get offen() { return this.nurOben; } // Bitten von unten gehen nie in den Aufzug
  leseWahl() { try { return JSON.parse(speicher.getItem('jahrgang.wahl')) || {}; } catch { return {}; } }
  sichereWahl() { try { speicher.setItem('jahrgang.wahl', JSON.stringify(this.wahl)); } catch { /* nur diese Sitzung */ } }
  sichere() { if (!this.bereit || this.verworfen) return; const o = this.spieler.ort; this.stand.wo = { art: o.art, e: o.e, u: o.u, v: o.v, w: o.w, r: o.r, x: o.x, z: o.z, b: this.spieler.blick }; if (!this.gestartet && this.neuling) return; this.stand.zuletzt = Date.now(); sichere(speicher, this.stand); }
  groesse() { const b = innerWidth, h = innerHeight; this.bild.groesse(b, h); this.kamera.aspect = b / h; this.kamera.fov = b < h ? 76 : 62; this.kamera.updateProjectionMatrix(); this.tab.groesse(b, h); }
  grafik() { this.bild.setzeGuete(this.wahl.einfach ? 0 : 2); }

  async lade() {
    const tex = new Promise(f => { this.tex = ladeTexturen('', f); }); const [m] = await Promise.all([ladeModelle(''), tex, Promise.all(['600 20px "Grenze Gotisch"', '400 20px Grenze', '600 20px Grenze', '20px "La Belle Aurore"', '20px Kalam', '20px Mansalva', '20px "Courier Prime"'].map(f => document.fonts.load(f).catch(() => 0)))]);
    this.welt = new Welt(this.szene, this.tex); await new Promise(f => setTimeout(f)); this.vk = new Vorkeller(this.welt, m); richteRaeumeEin(this.welt, m); this.trefferPlaetze(); this.baueUnten(); this.spieler.hindernis = e => this.welt.hindernisse[e]; this.anwenden(); this.bereit = true;
    this.spieler.gesperrt = true; this.versteckt = this.tab.versteckt = true; this.alt = performance.now(); await this.waerme(); this.alt = performance.now(); this.schleife(this.alt);
    const n = this.stand.erledigt.length; if (!this.neuling) { $('titelsatz').textContent = n ? `Willkommen zurück. ${n} ${n === 1 ? 'Wunsch' : 'Wünsche'} erfüllt.` : 'Willkommen zurück im Keller.'; $('los-ton').textContent = 'Weiter mit Ton'; $('los-stumm').textContent = 'Weiter ohne Ton'; } if (!this.wahl.ton && 'ton' in this.leseWahl()) { $('los-ton').classList.remove('haupt'); $('los-stumm').classList.add('haupt'); }
    $('laden').hidden = true; $('titelknoepfe').hidden = false; window.bereit = true; window.spiel = this; if (q.has('sofort')) this.los(false, true);
  }
  // Alles einmal zeichnen, solange noch der Titel steht: Programme übersetzen, Räume und Bilder hochladen. Danach baut der Vorrat die Dinge nach und nach.
  async waerme() {
    const r = this.bild.r; r.setRenderTarget(this.bild.rt); const s = r.compileAsync(this.szene, this.kamera).catch(() => 0), t = r.compileAsync(this.tab.szene, this.tab.kamera).catch(() => 0); r.setRenderTarget(null); await Promise.race([Promise.all([s, t]), new Promise(f => setTimeout(f, 9000))]);
    const k = this.kamera, alles = []; this.szene.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite) { alles.push([o, o.frustumCulled]); o.frustumCulled = false; } }); for (const e of this.welt.ebenen) e.visible = false; this.versteckt = true; r.shadowMap.autoUpdate = false;
    for (let e = 0; e < this.welt.ebenen.length; e++) { this.welt.ebenen[e].visible = true; k.position.set(0, HOEHE[e] + 1.6, 0); k.updateMatrixWorld(); this.kerze.position.copy(k.position); r.shadowMap.needsUpdate = true; this.bild.zeichne([[this.szene, k], [this.tab.szene, this.tab.kamera]], 0); this.welt.ebenen[e].visible = false; await new Promise(f => setTimeout(f)); }
    for (const [o, f] of alles) o.frustumCulled = f; this.vorrat = new Vorrat(this.bild, { tab: [this.tab.szene, this.tab.kamera], welt: [this.szene, this.kamera] }); this.plane();
  }
  // Reihenfolge des Vorrats: erst was gleich passieren kann, dann alles, was die eigenen Rohdinge werden können
  plane() { const v = this.vorrat; if (!v) return; const s = this.stand; v.bald(s.tablett); let l = s.roh.map(rohStufe); const da = new Set(l); for (const id of l) v.bitte(id); while (l.length) { const n = []; for (const id of l) for (const z of nachfolger(id)) if (!da.has(z)) { da.add(z); n.push(z); v.bitte(z); } l = n; } for (const id of da) v.bitte(id, 'welt'); }
  // Überträgt den gespeicherten Stand auf die 3D-Welt
  anwenden() {
    const s = this.stand; this.offen = R.offeneWuensche(s); this.spieler.sperre = s.offen; this.welt.gitterStand = null; this.welt.setzeGitter(s.offen); this.vk.zeigeRoh(s.roh); this.vk.zeigeZettel(this.alle); this.wirkung(); this.stadtNeu(true); for (let i = 0; i < 3; i++) this.tab.setze(i, s.tablett[i]?.s, true); for (const k in this.abgestellt) if (!s.plaetze[k]) { raeumeWeg(this.abgestellt[k]); delete this.abgestellt[k]; } for (const k in s.plaetze) this.zeigePlatz(k); this.ui.zahl(); this.gewaehlt = null;
  }
  trefferPlaetze() { const g = new THREE.BoxGeometry(.5, .56, .56); for (const k in this.welt.plaetze) { const m = new THREE.Mesh(g, UNSICHTBAR); const e = +k[0]; m.position.copy(this.welt.plaetze[k]); m.position.y += .22; m.rotation.y = -WINKEL[e] - PI / 2; m.userData.tipp = { art: 'platz', k }; this.szene.add(m); this.welt.tippbar.push(m); } }
  zeigePlatz(k) { const d = this.stand.plaetze[k]; let g = this.abgestellt[k]; if (g && (!d || g.userData.id !== d.s)) { raeumeWeg(g); delete this.abgestellt[k]; g = null; } if (d && !g) { g = baueDing(d.s); g.position.copy(this.welt.plaetze[k]); g.rotation.y = -WINKEL[+k[0]] - PI / 2 + .3 * Math.sin(+k[2] * 7); g.userData.gr = 1.5; g.scale.setScalar(1.5); g.userData.auf = 0; this.szene.add(g); this.abgestellt[k] = g; } }

  los(ton, sofort) {
    if (this.gestartet) return; this.gestartet = true; this.wahl.ton = ton; if (!sofort) this.sichereWahl(); this.ton.schalte(ton); $('titel').classList.add('weg'); document.body.classList.remove('start'); const s = this.stand; $('dunkel').classList.add('an');
    setTimeout(() => { $('titel').hidden = true; $('hud').hidden = false; const w = s.wo; if (w && w.art && !this.neuling) { try { this.spieler.setze({ art: w.art, e: w.e, u: w.u, v: w.v, w: w.w, r: w.r, x: w.x, z: w.z }, w.b); } catch { this.heim(); } if (!Number.isFinite(this.spieler.ort.y)) this.heim(); } else this.heim(); this.spieler.nick = -.08; this.versteckt = this.tab.versteckt = false; this.spieler.gesperrt = false; this.pausiert = false; $('dunkel').classList.remove('an'); R.pruefeTag(s, R.tagHeute()); const pause = !this.neuling && s.zuletzt ? warteten(s, Date.now() - s.zuletzt) : null; s.zuletzt = Date.now(); this.offen = R.offeneWuensche(s); this.ui.zahl(); this.vk.zeigeZettel(this.alle); if (pause) { this.zeigePlatz(pause.platz); this.stadtNeu(true); this.ui.nachPause(pause); }
      if (s.neu.length) setTimeout(() => this.klingeln(), sofort ? 50 : 900); }, sofort ? 0 : 650);
  }
  heim(blick = PI) { this.spieler.setze({ art: 'raum', e: 0, u: 0, v: 5.3, w: 0, r: 4 }, blick); }
  klingeln() { this.vk.klingle(); this.ton.spiele('glocke', { hall: .5, streu: 0, seite: .3 }); this.ui.zahl(); }
  pause(ja) { this.pausiert = ja; this.spieler.gesperrt = ja; if (ja) this.spieler.frei(); }
  oeffne(was) { if (!this.gestartet || this.unterwegs) return; if (this.ui.offen === was) return this.ui.zu(); this.ui[was](); }
  zettelGelesen() { this.ui.zahl(); this.vk.zeigeZettel(this.alle); this.sichere(); }

  taste(e) {
    if (!this.gestartet || e.repeat || e.target.closest?.('textarea,input')) return; const c = e.code; if (this.wurf && (c === 'Space' || c === 'Enter')) return this.eile(); if (c === 'KeyZ' || c === 'KeyY') return this.oeffne('zettel'); if (c === 'KeyB') return this.oeffne('buch'); if (this.pausiert) return;
    if (c === 'Digit1' || c === 'Digit2' || c === 'Digit3') this.waehle(+c.slice(-1) - 1); else if (c === 'KeyE' || c === 'Enter' || c === 'Space') this.tippe(null); else if (c === 'KeyR') this.seilfahrt(); else if (c === 'KeyF') this.wirf();
  }
  waehle(i) {
    if (this.unterwegs) return; const t = this.stand.tablett; if (this.gewaehlt == null) { if (!t[i]) return; this.gewaehlt = i; this.ton.spiele('nehmen', { pegel: .5 }); } else if (this.gewaehlt === i) this.gewaehlt = null; else { if (R.tausche(this.stand, this.gewaehlt, i)) { for (const j of [this.gewaehlt, i]) this.tab.setze(j, t[j]?.s, true); this.ton.spiele(i === 2 || this.gewaehlt === 2 ? 'glas' : 'stellen', { pegel: .8 }); } this.gewaehlt = null; }
    this.tab.ringAn = this.gewaehlt != null; if (this.gewaehlt != null) this.tab.gewaehlt = this.gewaehlt; this.ui.hz = 0;
  }
  sage(t, dauer = 3.6) { this.meldung = t; this.meldeBis = this.zeit + dauer; this.ui.hinweis(t); }

  // ---- Tippen ----
  suche(zeiger) { this.strahl.setFromCamera(zeiger || new THREE.Vector2(0, 0), this.kamera); const y = this.kamera.position.y; let best = null; for (const t of this.strahl.intersectObjects(this.welt.tippbar.filter(m => Math.abs(m.getWorldPosition(this.v1 ||= new V3()).y - y) < 5), false)) { const p = t.object.userData.tipp; if (!p) continue; if (p.art === 'roh' && !this.stand.roh.includes(p.roh)) continue; best = { ...p, ab: t.distance, ort: t.point }; break; } return best; }
  tippe(zeiger) {
    if (this.pausiert || this.unterwegs) return; const fang = !!document.pointerLockElement; const z = fang ? null : zeiger; if (z) for (let i = 0; i < 3; i++) { const p = this.tab.bildort(i, innerWidth, innerHeight), x = (z.x + 1) / 2 * innerWidth, y = (1 - z.y) / 2 * innerHeight; if ((this.stand.tablett[i] || this.gewaehlt != null) && Math.abs(x - p.x) < 46 && y < p.y + 10 && y > p.y - innerHeight * .17) return this.waehle(i); }
    const t = this.suche(z); const o = this.spieler.ort; if (this.gewaehlt != null && o.art !== 'raum' && (!t || t.ab > 3.3)) { const r = this.strahl.ray.direction, p = this.kamera.position, l = Math.hypot(p.x, p.z) * Math.hypot(r.x, r.z) || 1; if (-(p.x * r.x + p.z * r.z) / l > .45) return this.wirf(); } if (!t) { if (this.gewaehlt != null) this.waehle(this.gewaehlt); return; }
    if (t.ab > 3.3) { if (o.art === 'raum' && t.ab < 9 && t.art !== 'gitter') { this.spieler.ziel = { x: t.ort.x, z: t.ort.z, t: 4, dann: () => this.tue(t) }; } return; } this.tue(t);
  }
  tue(t) {
    const s = this.stand; if (t.art === 'aufzug') return this.liefere(); if (t.art === 'brett') return this.oeffne('zettel'); if (t.art === 'buch') return this.oeffne('buch');
    if (t.art === 'gitter') { this.ton.spiele('gitter', { pegel: .5 }); return this.sage(`Verschlossen. Dahinter liegt: ${EBENEN[Math.min(TIEFSTE, s.offen + 1)].name}. Wer oben wohnt, hat vielleicht den Schlüssel.`); }
    if (t.art === 'roh') { const n = STUFEN[rohStufe(t.roh)].n; const zur = s.tablett.findIndex((d, i) => d && d.roh === t.roh && d.a === 0 && (this.gewaehlt == null || this.gewaehlt === i)); const frei = R.freierPlatz(s); if (this.gewaehlt != null && zur >= 0 || (frei < 0 && zur >= 0)) { R.entsorge(s, zur); this.tab.setze(zur, null); this.entwaehle(); this.ton.spiele('stellen'); return; } if (frei < 0) return this.sage('Das Tablett ist voll. Stell etwas unter dem Fenster ab oder wirf es in den Eimer.'); const i = R.nimmRoh(s, t.roh); this.tab.setze(i, s.tablett[i].s); this.ton.spiele('nehmen'); this.erstesMal('nahm'); void n; return this.sichere(); }
    if (t.art === 'eimer' && !s.tablett.some(Boolean) && !s.erledigt.length) return; if (t.art === 'eimer') { const i = this.gewaehlt ?? s.tablett.findIndex(d => d && (d.s === 'staub' || !this.offen.some(w => passt(w, d)))); if (i < 0 || !s.tablett[i]) return this.sage('Der Eimer nimmt, was danebenging. Oben im Regal steht immer Neues.'); const d = R.entsorge(s, i); this.tab.setze(i, null); this.entwaehle(); this.ton.spiele(d.s === 'staub' ? 'staub' : 'stellen'); this.sage(`${STUFEN[d.s].n}: weg damit.`, 2); return this.sichere(); }
    if (t.art === 'platz') { const d = s.plaetze[t.k]; let i = this.gewaehlt; if (d) { if (R.freierPlatz(s) < 0 || (i != null && s.tablett[i])) { i ??= 0; const alt = s.tablett[i]; s.tablett[i] = d; s.plaetze[t.k] = alt; R.merke(s, d); if (!alt) delete s.plaetze[t.k]; } else i = R.nimm(s, t.k); this.tab.setze(i, s.tablett[i].s); this.ton.spiele('nehmen'); } else { i ??= s.tablett.findIndex((x, j) => x && j < 2); if (i < 0) i = s.tablett[2] ? 2 : -1; if (i < 0 || !s.tablett[i]) return this.sage('Hier kannst du etwas abstellen. Es altert dann in diesem Raum weiter.'); R.stelle(s, i, t.k); this.tab.setze(i, null); this.ton.spiele('stellen'); } this.zeigePlatz(t.k); this.entwaehle(); return this.sichere(); }
    this.tueUnten?.(t);
  }
  entwaehle() { this.gewaehlt = null; this.tab.ringAn = false; }
  erstesMal(was) { if (this.stand.lehre[was]) return false; this.stand.lehre[was] = 1; return true; }

  liefere() {
    const s = this.stand; if (this.vk.fahrt) return; if (s.neu.length && !s.tablett.some(d => d && this.offen.some(w => passt(w, d)))) return this.oeffne('zettel'); let i = this.gewaehlt; if (i == null || !s.tablett[i]) i = s.tablett.findIndex(d => d && this.offen.some(w => passt(w, d))); if (i < 0) { i = s.tablett.findIndex(Boolean); if (i < 0) return this.alle.length ? this.oeffne('zettel') : this.sage('Der Speiseaufzug fährt nach oben zu den Hausbewohnern.'); }
    const d = s.tablett[i]; const erg = R.schickeHoch(s, i); if (!erg) { const w = this.naechster(d); this.ton.spiele('kratzen', { pegel: .35 }); return this.sage(w ? `${STUFEN[d.s].n}, ${alterText(d.a)}: passt noch nicht. ${w.von === 'kinder' ? 'Pia und Jon wollen' : this.name(w) + ' will'}: ${gesucht(w)}.` : 'Das hat gerade niemand bestellt.', 5); }
    this.entwaehle(); this.tab.setze(i, null); const g = baueDing(d.s); this.ton.spiele('aufzug', { hall: .3 }); this.ton.spiele('wunsch', { spaeter: 2.0 }); this.vk.fahre(g, () => { this.offen = R.offeneWuensche(s); this.ui.dank(erg, () => { this.vk.zeigeRoh(s.roh); this.spieler.sperre = s.offen; this.vk.zeigeZettel(this.alle); this.wirkung(); if (erg.er.some(e => e.art === 'lohn' && e.was === 'schluessel')) this.ton.spiele('gitter', { pegel: .7, hall: .6 }); R.pruefeTag(s, R.tagHeute()); bitteNach(s); this.offen = R.offeneWuensche(s); this.vk.zeigeZettel(this.alle); this.ui.zahl(); this.sichere(); if (s.neu.length) setTimeout(() => this.klingeln(), 700); }); }); this.spieler.gesperrt = true; const a = this.vk.aufOrt; this.spieler.schaueAuf(a.x, a.y, a.z, 1.4); this.sichere();
  }
  name(w) { return { olm: 'Frau Olm', zwirn: 'Herr Zwirn', kinder: 'Pia und Jon', kalk: 'Dr. Kalk', unten: 'Jemand unten' }[w.von]; }
  naechster(d) { let b = null, p = -1; for (const w of this.offen) { const s = STUFEN[d.s], x = (w.p.m || []).filter(m => s.m.includes(m)).length + (w.p.s?.includes(d.s) ? 3 : 0); if (x > p) { p = x; b = w; } } return b; }

  // ---- Dunkel, Seilzug, Neuanfang ----
  async dunkel() { if (this.unterwegs) return; this.unterwegs = true; this.pausiert = true; this.spieler.gesperrt = true; this.spieler.frei(); this.ton.spiele('kerzeaus', { hall: .4 }); $('dunkel').classList.add('an'); this.sage('Die Kerze ist aus. Du tastest dich an der Wand nach oben.', 4.5); await new Promise(f => setTimeout(f, 3400)); R.heimtasten(this.stand, this.spieler.ort); for (let i = 0; i < 3; i++) this.tab.setze(i, this.stand.tablett[i]?.s, true); this.heim(); this.unterwegs = false; this.pausiert = this.spieler.gesperrt = false; $('dunkel').classList.remove('an'); this.sage('Oben brennt Licht, und deine Kerze ist wieder ganz. Was du getragen hast, ist unterwegs weiter gealtert.', 6); this.sichere(); }
  seilfahrt() { const o = this.spieler.ort; if (!this.stand.seilzug || this.unterwegs || this.pausiert || o.art === 'raum' || -o.y < 3) return; this.unterwegs = true; this.fahrt = { y: o.y, v: 0, x: o.x, z: o.z }; this.spieler.gesperrt = true; this.spieler.frei(); this.ton.spiele('aufzug', { hall: .5 }); $('k-seil').hidden = true; }
  uebernimm(st) { this.stand = st; this.neuling = false; if (this.vk) { for (const r in this.vk.dinge) { raeumeWeg(this.vk.dinge[r]); raeumeWeg(this.vk.schilder[r]); } this.vk.dinge = {}; this.vk.schilder = {}; } for (const k in this.abgestellt) { raeumeWeg(this.abgestellt[k]); delete this.abgestellt[k]; } this.anwenden(); this.heim(); this.sichere(); }
  neuAnfang() { this.verworfen = true; try { speicher.removeItem(SCHLUESSEL); speicher.removeItem(SCHLUESSEL + '.vorher'); } catch { /* egal */ } location.reload(); }

  schrittKlang() { const o = this.spieler.ort, tief = ebeneBei(-o.y); this.ton.spiele('schritt' + (1 + Math.floor(Math.random() * 5)), { pegel: .75, tempo: .96 + Math.random() * .08, hall: o.art === 'schacht' ? .30 : .12 }); void tief; }

  // ---- Hinweise: aus dem Stand abgeleitet, nie eine starre Reihenfolge ----
  lehre() {
    if (this.wurf) { this.ui.hinweis(this.zeit < this.meldeBis ? this.meldung : null); this.weiser(null); return; }
    const s = this.stand, o = this.spieler.ort, oben = o.art === 'raum' && o.e === 0, t = s.tablett.filter(Boolean); let h = null, ziel = null; const gut = t.find(d => this.offen.some(w => passt(w, d)));
    if (s.neu.length && oben && !gut) { h = this.offen.length === 1 && !s.erledigt.length ? (this.spieler.gegangen < 1 ? (this.touch ? 'Linker Daumen: gehen. Rechter Daumen: umsehen. ' : 'W, A, S, D: gehen. Maus: umsehen. ') : 'Es klingelt. ') + 'Am Brett neben dem Aufzug hängt ein Zettel für dich.' : null; ziel = this.vk.brettOrt; }
    else if (!s.erledigt.length) {
      if (gut && oben) { h = `${STUFEN[gut.s].n}. Stell ihn in den Speiseaufzug.`; ziel = this.vk.aufOrt; }
      else if (gut) h = 'Genau richtig! Jetzt zurück nach oben, denn er reift unterwegs weiter.';
      else if (!t.length && oben) { h = 'Nimm die Milch aus dem Regal.'; ziel = this.milch ||= this.vk.rohOrt('milch').add(new V3(0, .12, 0)); }
      else if (t.length && oben && t.some(d => d.a > 1)) h = 'Zu alt für Frau Olm. Macht nichts: Wirf es in den Eimer und nimm neue Milch.';
      else if (t.length && oben) { h = this.spieler.gegangen < 2.5 ? (this.touch ? 'Linker Daumen: gehen. Rechter Daumen: umsehen. Durch die Tür und hinunter!' : 'W, A, S, D: gehen. Maus: umsehen. Durch die Tür und die Treppe hinunter!') : 'Durch die Tür und die Treppe hinunter.'; ziel = this.tuer ||= new V3().copy(ausRaum(0, 0, .5)).setY(1.35); }
      else if (t.length && t.some(d => d.a > 14)) h = 'Zu lange gewartet. Oben im Regal steht neue Milch.';
      else if (t.length && -o.y < 2.4) h = 'Je tiefer du kommst, desto schneller vergeht die Zeit. Achte auf das Etikett.';
      else if (t.length) h = 'Weiter hinunter, bis aus der Milch Käse geworden ist.'; else h = 'Oben im Vorkeller steht Milch im Regal.';
    } else if (gut && oben) ziel = this.vk.aufOrt;
    else if (this.offen.some(w => w.id === 'blau') && !s.lehre.abstellen && o.art === 'raum' && o.e === 2 && t.some(d => d.s === 'frischkaese')) h = 'Hier zählt die Luft im Raum. Bleib, bis er sich verwandelt, oder stell ihn hinten auf das Bord.';
    else if (s.aktiv.includes('regen') && o.art === 'schacht' && t.length) h = this.gewaehlt == null ? 'Tippe ein Ding auf dem Tablett an. Dann kannst du es in den Schacht werfen.' : 'Und jetzt hinunter damit.';
    if (this.zeit < this.meldeBis) h = this.meldung; this.ui.hinweis(h); this.weiser(this.pausiert ? null : ziel);
  }
  weiser(p) { const w = $('weiser'); if (!p) { w.hidden = true; return; } const v = (this.v2 ||= new V3()).copy(p).project(this.kamera), b = innerWidth, h = innerHeight; const vorn = v.z < 1; let x = (v.x * .5 + .5) * b, y = (.5 - v.y * .5) * h; const rand = 34; const drin = vorn && x > rand && x < b - rand && y > 90 && y < h - 40; w.hidden = false; w.classList.toggle('rand', !drin); if (!drin) { let dx = v.x, dy = -v.y; if (!vorn) { dx = -dx; dy = 0; } if (!vorn && Math.abs(dx) < .2) dx = dx < 0 ? -1 : 1; const l = Math.max(Math.abs(dx), Math.abs(dy) * 1, .001); x = b / 2 + dx / l * (b / 2 - rand); y = Math.max(120, Math.min(h * .62, h * .42 + dy / l * h * .3)); if (!vorn) y = h * .42; w.style.setProperty('--w', Math.atan2(vorn ? dy * .3 : 0, dx) + 'rad'); } w.style.transform = `translate(${x}px,${y}px)`; }

  schleife(t) {
    requestAnimationFrame(x => this.schleife(x)); let dt = (t - this.alt) / 1000; this.alt = t; if (!(dt > 0)) return; this.messe(dt); dt = Math.min(.05, dt); this.schritt(dt); this.zeichne(dt);
  }
  schritt(dt) {
    this.zeit += dt; if (this.wurf) return this.tickWurf(dt); const sp = this.spieler, s = this.stand; if (this.fahrt) this.fahre(dt); else if (sp.ziel) this.laufe(dt); if (!this.gestartet || $('hud').hidden) { const k = this.kamera, w = this.zeit * .035 + 1.0; k.position.set(Math.cos(w) * .95, 2.5, Math.sin(w) * .95); k.up.set(0, 1, 0); k.lookAt(Math.cos(w) * -.55, -9, Math.sin(w) * -.55); } else if (!this.fahrt) sp.tick(dt); const o = sp.ort; const tiefe = this.fahrt ? -this.fahrt.y : -o.y; this.rate = rateBei(tiefe);
    if (this.gestartet && !this.pausiert) {
      const wo = this.fahrt ? { art: 'schacht', y: this.fahrt.y } : o; for (const e of R.schritt(s, wo, dt)) this.ereignis(e);
      const kl = o.art === 'raum' && o.v > 1 ? o.e : -1; if (kl !== this.warRaum) { this.warRaum = kl; if (kl > 0) { this.ui.titel(EBENEN[kl].name, EBENEN[kl].satz); this.ton.spiele('entdeckt', { pegel: s.einst['raum' + kl] ? .3 : .8 }); s.einst['raum' + kl] = 1; } }
      if (s.kerze < .3 && !this.gewarnt && tiefe > 1) { this.gewarnt = 1; this.sage('Die Kerze ist weit heruntergebrannt. Kehr bald um.'); } if (s.kerze < .12 && this.gewarnt === 1) { this.gewarnt = 2; this.sage('Gleich geht die Kerze aus. Nach oben!'); } if (s.kerze > .9) this.gewarnt = 0;
      if ((this.sichZeit = (this.sichZeit || 0) + dt) > 4) { this.sichZeit = 0; this.sichere(); }
    }
    const zt = this.rate > 0 ? Math.min(1, Math.max(0, (Math.log10(this.rate) + 2) / 8)) : 0; this.tempo += (zt - this.tempo) * Math.min(1, dt * 2);
  }
  laufe(dt) { const sp = this.spieler, z = sp.ziel, o = sp.ort; z.t -= dt; const dx = z.x - o.x, dz = z.z - o.z, l = Math.hypot(dx, dz); const b = Math.atan2(dz, dx); sp.blick += Math.atan2(Math.sin(b - sp.blick), Math.cos(b - sp.blick)) * Math.min(1, dt * 6); if (sp.stab || sp.tasten.size || z.t < 0 || l < 1.35) { sp.ziel = null; sp.vx = sp.vz = 0; if (l < 3.0 && !sp.stab && !sp.tasten.size) z.dann(); return; } const n = dt * 3.0 / l; const x0 = o.x, z0 = o.z; sp.vx = 2.6; sp.vz = 0; void n; void x0; void z0; }
  fahre(dt) { const f = this.fahrt, k = this.kamera; f.v = Math.min(9, f.v + dt * 7); if (f.y > -4) f.v = Math.max(1.6, Math.min(f.v, -f.y * 2.2 + 1.2)); f.y += f.v * dt; const z = Math.min(1, dt * 3); f.x += (0 - f.x) * z; f.z += (0 - f.z) * z; this.spieler.blick += dt * .35; this.spieler.nick += (.25 - this.spieler.nick) * z; k.position.set(f.x, f.y + 1.6, f.z); k.rotation.set(this.spieler.nick, -this.spieler.blick - PI / 2, 0, 'YXZ'); if (f.y >= -.05) { this.fahrt = null; this.unterwegs = false; this.spieler.gesperrt = false; this.spieler.setze({ art: 'schacht', w: 0, r: 2.9 }, 0); this.spieler.nick = -.05; this.sichere(); } }
  ereignis(e) {
    if (e.art === 'wandel') { if (e.wo === 'tablett') { this.tab.setze(e.i, e.zu); this.tab.verwandle(e.i); this.ton.spiele(e.zu === 'staub' ? 'staub' : STUFEN[e.zu].m.includes('stein') ? 'stein' : STUFEN[e.zu].m.includes('pflanze') ? 'wachsen' : 'reif', { pegel: .9, hall: .25 }); if (e.zu === 'staub') this.sage('Zu Staub zerfallen. Fast alles endet so. Oben gibt es Neues.', 4); } else { this.zeigePlatz(e.wo); this.laeute(this.stand.plaetze[e.wo], e.wo); if (Math.abs(this.spieler.ort.y - HOEHE[+e.wo[0]]) < 1 && this.spieler.ort.art === 'raum') this.ton.spiele('reif', { pegel: .5 }); } }
    else if (e.art === 'dunkel') this.dunkel(); else if (e.art === 'glas') this.sage('Das Glas ist trüb geworden. Sein Inhalt altert jetzt mit. Oben wird es wieder klar.', 5); else if (e.art === 'entdeckt') { this.stand.buchneu = true; this.ui.zahl(); }
  }
  zeichne(dt) {
    const sp = this.spieler, k = this.kamera, b = innerWidth, h = innerHeight, z = this.zeit; this.welt.setzeGitter(this.stand.offen, dt); this.welt.tick(dt, z, k, this.rate, this.tempo); this.vk.tick(dt, z); this.tab.tick(dt, z, sp, this.stand, this.tempo * .8);
    const e = Math.max(0, Math.min(8, Math.round(ebeneBei(-(k.position.y - 1.6))))); const hz = this.himZiel.setHex(NEBEL[e]).multiplyScalar(5); const kk = Math.min(1, dt * 1.5); this.him.color.lerp(hz.addScalar(.28), kk); this.him.intensity += ((this.spieler.ort.art === 'raum' ? 1.12 : 1.3) - this.him.intensity) * kk; this.tab.umlicht.color.copy(this.him.color).multiplyScalar(1.2);
    this.tab.kerzeWelt(k, this.kerze.position); const an = this.versteckt ? 1.5 : this.stand.kerze > .002 ? 1 : 0; this.kerze.intensity = 4.3 * this.tab.flacker * an * (this.hell || 1) * (this.wurf?.an ? .5 : 1); for (const p in this.abgestellt) { const g = this.abgestellt[p]; if (g.userData.auf < 1) { g.userData.auf = Math.min(1, g.userData.auf + dt * 4); const a = g.userData.auf; g.scale.setScalar(1.5 * (.6 + .4 * a + .18 * Math.sin(a * PI))); } if (Math.abs(g.position.y - k.position.y) < 4) g.userData.tick?.(z, dt, this.tempo); }
    this.tickUnten?.(dt); this.nr = (this.nr || 0) + 1; const sh = this.bild.r.shadowMap; sh.autoUpdate = false; sh.needsUpdate = (this.bild.guete > 1 && dt > .012) || this.nr % 2 === 0; if (!this.wurf && this.vorrat) { const frei = !this.gestartet || this.pausiert; if ((this.baldZeit = (this.baldZeit || 0) - dt) < 0) { this.baldZeit = .5; this.vorrat.bald(this.stand.tablett); } for (let i = 0; i < (frei ? 3 : 1); i++) this.vorrat.tick(frei || this.spieler.tempo < .05); } this.bild.zeichne(this.versteckt ? [[this.szene, k]] : [[this.szene, k], [this.tab.szene, this.tab.kamera]], z); if (this.ui.offen) this.foto.tick();
    if (!this.gestartet || $('hud').hidden) return; this.ui.hz -= dt; const voll = this.ui.hz <= 0; this.ui.etiketten(this.tab, this.stand, b, h, voll);
    if (voll) { this.ui.hz = .1; this.anzeige(b, h); this.lehre(); this.klangRaum(); }
  }
  anzeige(b, h) {
    if (this.wurf) return this.anzeigeWurf();
    const o = this.spieler.ort, e = this.fahrt ? ebeneBei(-this.fahrt.y) : ebeneBei(-o.y), p = o.art === 'raum' ? o.e : -1; const n = p >= 0 ? EBENEN[p].name : o.art === 'grund' ? 'Grund' : Math.abs(e - Math.round(e)) < .02 ? 'Podest: ' + EBENEN[Math.round(e)].name : e < 0.03 ? 'Podest' : 'Treppe'; if ($('ortname').textContent !== n) $('ortname').textContent = n; const r = this.rate > 0 ? '1 Sekunde = ' + alterText(this.rate) : 'Die Zeit steht still'; if ($('tempo').textContent !== r) $('tempo').textContent = r;
    const l = []; for (const k in this.stand.plaetze) { const w = this.welt.plaetze[k], ee = +k[0]; if (o.art !== 'raum' || o.e !== ee) continue; const v = (this.v3 ||= new V3()).copy(w); const ab = v.distanceTo(this.kamera.position); if (ab > 5) continue; v.y -= .07; v.project(this.kamera); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > .98) continue; l.push({ k, d: this.stand.plaetze[k], x: (v.x * .5 + .5) * b, y: (.5 - v.y * .5) * h }); } this.ui.fernEtiketten(this.pausiert ? [] : l);
    const zi = $('ziel'); let t = null; if (!this.pausiert && !this.unterwegs) { const mz = !document.pointerLockElement && this.maus && !this.touch ? new THREE.Vector2(this.maus.x / b * 2 - 1, 1 - this.maus.y / h * 2) : null; t = this.suche(mz); if (t && t.ab > 3.3) t = null; } const text = t && this.benenne(t); if (text) { if (zi.children[1].textContent !== text) zi.children[1].textContent = text; const v = this.v3 ||= new V3(); v.copy(t.ort).project(this.kamera); zi.style.left = Math.max(90, Math.min(b - 90, (v.x * .5 + .5) * b)) + 'px'; zi.style.top = Math.min(h * .74, (.5 - v.y * .5) * h + 26) + 'px'; } zi.hidden = !text; document.body.classList.toggle('zielt', !!text);
    const se = $('k-seil'), zeig = this.stand.seilzug && !this.unterwegs && !this.pausiert && o.art !== 'raum' && -o.y > 3 && (o.art === 'grund' || ebenePodest(o.w) > 0); if (se.hidden === zeig) se.hidden = !zeig;
    const wu = $('k-wurf'), kann = this.kannWerfen() && this.stand.erledigt.length > 0; if (wu.hidden === kann) wu.hidden = !kann; if (kann) { const x = o.art === 'grund' ? 'Der Stadt schenken' : 'In den Schacht werfen'; if (wu.textContent !== x) wu.textContent = x; }
  }
  benenne(t) { const s = this.stand; if (t.art === 'roh') return 'Nehmen'; if (t.art === 'aufzug') return 'Speiseaufzug'; if (t.art === 'buch') return 'Kellerbuch'; if (t.art === 'andenken') return s.volk.andenken.length ? 'Andenken von unten' : ''; if (t.art === 'regal') return 'Jahrgangsregal'; if (t.art === 'brett') return this.alle.length ? 'Wunschzettel' : ''; if (t.art === 'eimer') return 'Eimer für Misslungenes'; if (t.art === 'gitter') return 'Gitter zum ' + EBENEN[Math.min(8, s.offen + 1)].name; if (t.art === 'platz') return s.plaetze[t.k] ? '' : s.tablett.some(Boolean) ? 'Hier abstellen' : ''; return t.text || ''; }
  klangRaum() { const o = this.spieler.ort, t = Math.min(1, -(this.fahrt ? this.fahrt.y : o.y) / 40); this.ton.schleife('schacht', o.art === 'raum' ? .35 : .6 + t * .4, 1 - t * .18, o.art === 'raum' ? 900 : 9000 - t * 5000); this.ton.schleife('tiefton', Math.max(0, t - .3) * 1.1); this.ton.schleife('ticken', this.rate > 0 ? Math.min(.5, .16 + this.tempo * .5) : 0, .7 + this.tempo * 2.2); if (this.wurf) this.ton.schleife('ticken', .6, 1.4 + this.tempo * 2.4); const naht = this.stand.kerze > .01 ? .3 : 0; this.ton.schleife('kerze', naht); if (o.art === 'raum' && o.e === 5 && Math.random() < .08) this.ton.spiele('tropfen' + (1 + Math.floor(Math.random() * 3)), { pegel: .4 + Math.random() * .5, hall: .6, seite: Math.random() * 1.6 - .8 }); }
  // Hält das Bild flüssig: verkleinert die Auflösung stufenlos, wenn ein Bild zu lange braucht, und holt sie vorsichtig zurück. Nichts davon hält das Bild an.
  messe(dt) {
    if (dt > .2 || document.hidden || !this.gestartet) return; const m = this.mess ||= { n: 0, s: 0, takt: 1 / 60, gut: 0, deckel: 1, hoch: 0, zu: 0 }, b = this.bild; m.n++; m.s += Math.min(dt, .05); if (m.n < 36) return; const d = this.bildzeit = m.s / m.n; m.n = m.s = 0;
    if (m.takt > .02 && d < .021) { m.takt = 1 / 60; m.deckel = 1; }
    if (d > m.takt * 1.17) { m.gut = 0; if (m.hoch > 0) m.deckel = b.sk - .05; m.hoch = 0; if (b.sk > .56) { b.setzeSk(b.sk - (d > m.takt * 1.5 ? .15 : .07)); m.zu = 0; } else if (++m.zu > 3) { m.zu = 0; if (Math.abs(d - 1 / 30) < .0016) { m.takt = 1 / 30; b.setzeSk(1); } else if (b.guete > 0) { b.setzeGuete(b.guete - 1); b.setzeSk(.8); } } } // genau 30 Bilder: Stromsparmodus des Geräts, da hilft kleineres Bild nicht
    else { m.hoch--; if (++m.gut > 7 && b.sk < m.deckel - .01) { m.gut = 0; m.hoch = 3; b.setzeSk(b.sk + .05); } }
  }
}
for (const n of Object.keys(Unten)) Spiel.prototype[n] = Unten[n];
new Spiel();
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !q.has('ohnesw')) { // Neue Fassung: übernimmt sofort, solange noch der Titel steht; mitten im Spiel erst beim nächsten Start
  const hatte = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (hatte && !window.spiel?.gestartet && !sessionStorage.getItem('jahrgang.neu')) { try { sessionStorage.setItem('jahrgang.neu', '1'); } catch { return; } location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(r => { r.update?.().catch(() => {}); }).catch(() => {}); }
