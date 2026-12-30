// Alles, was mit dem Grund zu tun hat: werfen, hinterherfallen, die Stadt, Andenken. Wird in die Klasse Spiel gemischt.
import * as THREE from 'three';
import { Stadt } from './stadt.js'; import { baueDing, raeumeWeg } from './tablett.js'; import { STUFEN, EBENEN, rohStufe } from './daten.js';
import * as C from './chronik.js'; import * as R from './regeln.js'; import { HOEHE, TIEFSTE, rateBei, ebeneBei } from './geo.js'; import { $ } from './ui.js'; import { alterText, passt } from './wuensche.js';
const V3 = THREE.Vector3, Y = HOEHE[TIEFSTE], glatt = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, TONLEITER = [0, 2, 4, 7, 9, 12];

export const Unten = {
  baueUnten() { this.stadt = new Stadt(this.welt); this.stadtNeu(true); $('k-wurf').onclick = () => this.wirf(); $('bild').addEventListener('pointerdown', () => this.eile()); },
  stadtNeu(sofort) { const v = this.stand.volk, l = v.zeitalter.filter(z => z.s).map(z => z.s === 'zwiebel' ? 'schneeglocke' : z.s === 'staub' && z.r ? rohStufe(z.r) : z.s), g = l[l.length - 1] || null; this.stadt.setze(v.stil || 'huette', v.stufe, g, sofort); const statuen = () => this.stadt.denkmaeler([...new Set(l)].filter(s => s !== g).slice(-8)); if (sofort) statuen(); else setTimeout(statuen, 5200); },
  // Was die Andenken bewirken
  wirkung() { const s = this.stand, hat = id => C.hatAndenken(s, id); this.spieler.schuhe = hat('sohlen') ? 1.25 : 1; this.hell = hat('spiegel') ? 1.4 : 1; this.kerze.distance = hat('spiegel') ? 19 : 14; if (hat('krone')) this.tab.vergolde(); this.vk.zeigeAndenken(s.volk.andenken); this.vk.zeigeFlaschen(s.siegel.length); this.leben.zeige(s); },
  eile() { const w = this.wurf; if (w && w.t > .5 && !w.karte) w.t = Math.max(w.t, w.t < w.dauer ? w.dauer : w.dauer + 3.4); },
  kannWerfen() { const o = this.spieler.ort; return !this.unterwegs && !this.pausiert && this.gewaehlt != null && !!this.stand.tablett[this.gewaehlt] && o.art !== 'raum'; },
  wirf() {
    if (!this.kannWerfen()) return; const s = this.stand, i = this.gewaehlt, d = s.tablett[i], o = this.spieler.ort, grund = o.art === 'grund', y0 = Math.min(0, o.y) + 1; s.tablett[i] = null; this.tab.setze(i, null); this.entwaehle();
    const st = grund ? { ding: { ...d }, er: [], t: 0 } : C.sturz(d, y0); const erg = C.gib(s, st.ding); this.offen = R.offeneWuensche(s); this.ui.zahl(); this.sichere();
    const k = this.kamera, g = baueDing(d.s); this.szene.add(g); this.unterwegs = true; document.body.classList.add('fall'); this.spieler.gesperrt = true; this.spieler.ziel = null; this.spieler.frei(); $('k-wurf').hidden = $('k-schirm').hidden = true; this.versteckt = this.tab.versteckt = true;
    this.wurf = { t: this.wahl.ruhig ? st.t : -.55, dauer: st.t, er: [...st.er], y0, g, von: k.position.clone(), dreh: k.quaternion.clone(), seite: Math.atan2(k.position.z, k.position.x), erg, vorrat: {}, y: o.y, n: 0, puls: 0 }; this.ton.spiele('nehmen', { pegel: .7 });
  },
  tauscheFall(w, id) { const p = w.g.position.clone(), r = w.g.rotation.clone(); this.szene.remove(w.g); raeumeWeg(w.g); w.g = w.vorrat[id] || baueDing(id); delete w.vorrat[id]; w.g.position.copy(p); w.g.rotation.copy(r); this.szene.add(w.g); w.puls = 1; },
  tickWurf(dt) {
    const w = this.wurf, k = this.kamera; w.t += dt; const unten = w.t >= w.dauer, fall = Math.max(0, Math.min(w.dauer, w.t)), a = glatt((w.t + .55) / .55); const n = w.er.find(e => !w.vorrat[e.zu]); if (n && w.t < w.dauer) w.vorrat[n.zu] = baueDing(n.zu);
    const y = w.y = unten ? Y : C.sturzHoehe(w.y0, fall); if (w.g) { const g = w.g; g.position.set(w.von.x * .62 * (1 - a), y + (1 - a) * (w.von.y - .5 - w.y0) + Math.sin(a * Math.PI) * .25, w.von.z * .62 * (1 - a)); g.rotation.x += dt * 1.7; g.rotation.z += dt * 1.1; w.puls = Math.max(0, w.puls - dt * 5); g.scale.setScalar(2.3 * (1 + .35 * w.puls)); }
    while (w.er.length && w.er[0].t <= fall) { const e = w.er.shift(); if (e.zu !== w.g?.userData.id) this.tauscheFall(w, e.zu); this.sage(STUFEN[e.zu].n, 1.4); this.ton.spiele('reif', { pegel: .8, tempo: 2 ** (TONLEITER[Math.min(5, w.n++)] / 12), streu: 0, hall: .7 }); }
    if (unten && !w.an) { w.an = 1; if (w.g) { raeumeWeg(w.g); w.g = null; } for (const id in w.vorrat) raeumeWeg(w.vorrat[id]); this.meldeBis = 0; this.stadt.ankunft(new V3(0, Y + .25, 0)); this.ton.spiele('volk', { hall: .6, streu: 0 }); this.ton.spiele('entdeckt', { spaeter: 1.1, hall: .6, streu: 0 }); }
    if (w.an === 1 && w.t > w.dauer + .8) { w.an = 2; this.stadtNeu(false); } if (w.an && !w.karte && w.t > w.dauer + 3.2) { w.karte = true; this.ui.zeitalter(w.erg, () => this.zurueck()); }
    // Kamera: beugt sich über den Schacht, fällt mit, schwenkt unten auf die Stadt
    // Am Ende immer von der freien Seite: Dort steigt die Treppe hinter der Stadt auf, statt davor
    const frei = 2.45, win = w.seite + Math.atan2(Math.sin(frei - w.seite), Math.cos(frei - w.seite)) * glatt(Math.max(0, w.t) / (w.dauer + 1.2)) + Math.sin(Math.max(0, w.t - w.dauer) * .1) * .32, hoch = innerWidth < innerHeight, b = glatt((w.t - w.dauer + .5) / 1.8), r = 1.0 + ((hoch ? 6.6 : 4.9) - 1.0) * b; const ky = Math.max(y + 1.5, Y + 3.4) * (1 - b) + (Y + (hoch ? 3.0 : 2.2)) * b; const ziel = this.v4 ||= new V3(), p = this.v5 ||= new V3(); p.set(Math.cos(win) * r, ky, Math.sin(win) * r); ziel.set(0, (y - .2) * (1 - b) + (Y + (hoch ? -.55 : .1)) * b, 0); k.position.lerpVectors(w.von, p, a); k.up.set(0, 1, 0); k.lookAt(ziel); if (innerWidth > innerHeight * 1.2) k.rotateY(.3 * b); // quer: Karte links, Stadt rechts
    if (a < 1) { (this.q1 ||= new THREE.Quaternion()).copy(k.quaternion); k.quaternion.slerpQuaternions(w.dreh, this.q1, a); }
    this.rate = rateBei(Math.max(0, -y)); const zt = this.rate > 0 ? Math.min(1, Math.max(0, (Math.log10(this.rate) + 2) / 8)) : 0; this.tempo += (zt - this.tempo) * Math.min(1, dt * 5);
  },
  zurueck() {
    const w = this.wurf, erg = w.erg; this.spieler.gesperrt = true; $('dunkel').classList.add('an'); setTimeout(() => { this.wurf = null; document.body.classList.remove('fall'); this.unterwegs = false; this.versteckt = this.tab.versteckt = false; this.spieler.gesperrt = this.pausiert; this.spieler.yGlatt = this.spieler.ort.y; $('dunkel').classList.remove('an'); this.wirkung(); this.vk.zeigeZettel(this.alle); this.ui.zahl(); if (erg.fest?.lohn?.ende) this.sage('Die Geschichte ist erzählt. Der Keller bleibt offen: Oben haben sie immer neue Wünsche, unten auch.', 9); else if (this.stand.volk.wunsch && this.stand.neu.includes(this.stand.volk.wunsch.id)) this.sage('Von unten kam ein neuer Zettel herauf.', 4); this.sichere(); }, this.wahl.ruhig ? 60 : 520);
  },
  anzeigeWurf() { const e = Math.round(Math.max(0, Math.min(8, ebeneBei(Math.max(0, -this.wurf.y))))), n = this.wurf.an ? 'Grund' : EBENEN[e].name, r = this.rate > 0 ? '1 Sekunde = ' + alterText(this.rate) : 'Die Zeit steht still'; if ($('ortname').textContent !== n) $('ortname').textContent = n; $('tempo').textContent = r; $('ziel').hidden = $('k-seil').hidden = $('k-wurf').hidden = $('k-schirm').hidden = true; this.ui.fernEtiketten([]); },
  tueUnten(t) { if (t.art === 'andenken') this.ui.andenken(); else if (t.art === 'regal') { const n = this.stand.siegel.length; this.sage(n ? `${n === 1 ? 'Eine Flasche' : n + ' Flaschen'}. Für jeden erfüllten Wunsch des Tages kommt eine dazu.` : 'Noch leer. Für jeden erfüllten Wunsch des Tages kommt hier eine Flasche hinein.', 5); } },
  tickUnten(dt) { if (!this.stadt) return; this.stadt.tick(dt, this.zeit, this.kamera.position.y); const l = this.stadt.licht; if (l) { const x = Math.min(1, dt * 1.5); this.welt.grundschein.material.color.lerp(l, x); this.welt.grundkern.material.color.lerp(l, x); } },
  laeute(d, k) { if (C.hatAndenken(this.stand, 'gloeckchen') && this.offen.some(w => passt(w, d))) { this.ton.spiele('glocke', { pegel: .5, tempo: 1.5 }); this.sage(`Das Glöckchen klingelt: ${STUFEN[d.s].n} im ${EBENEN[+k[0]].name} passt jetzt.`, 5); } },
};
