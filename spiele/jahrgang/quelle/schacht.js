// Alles, was im Schacht schwebt: der Flug mit dem Schirm, Post von unten, dazu die Seiten des Vorgängers. Wird in die Klasse Spiel gemischt.
import * as THREE from 'three';
import { baueSchirm, faerbeSchirm, Laternen } from './schirm.js'; import { UNSICHTBAR } from './vorkeller.js'; import { SEITEN } from './seiten.js';
import * as R from './regeln.js'; import { EBENEN } from './daten.js'; import { HOEHE, WINKEL, TIEFSTE, ausRaum, GANG, RAUM, punkt } from './geo.js'; import { $ } from './ui.js';
const PI = Math.PI, JOCH = PI / 5, klemme = (x, a, b) => Math.max(a, Math.min(b, x)), glatt = x => { x = klemme(x, 0, 1); return x * x * (3 - 2 * x); }, winkel = a => Math.atan2(Math.sin(a), Math.cos(a));
const LUFT = 2.4; // so viel Höhe braucht es, um noch sauber auf ein Podest einzuschwenken
const FREI = 2.45; // am Grund: die Seite ohne Treppe
const bogen = e => e === TIEFSTE ? FREI : Math.round(WINKEL[e] / JOCH) * JOCH; // Mitte des Bogens, der dem Podest am nächsten liegt: nur dort ist keine Säule

// Wo die Seiten hängen: quer zur Raummitte und Höhe, immer an der Stirnwand über dem Bord
const SEITENORT = [null, [.62, 1.42], [-.80, 1.40], [.72, 1.42], [-.78, 1.40], [.66, 1.42], [-.70, 1.34], [.62, 1.44]];
export const Schacht = {
  baueSchacht() {
    this.schirm = baueSchirm(this.stand.muster, .98); this.schirm.visible = false; this.schirm.traverse(o => { o.frustumCulled = false; }); this.szene.add(this.schirm); this.schirmAuf = 0; this.laternen = new Laternen(this.szene, this.welt.scheinTex); $('k-schirm').onclick = () => this.fahrt?.flug ? this.lande() : this.springe();
    const p = this.postKugel = new THREE.Mesh(new THREE.SphereGeometry(.42, 8, 6), UNSICHTBAR); p.userData.tipp = { art: 'post' }; p.position.y = 99; this.szene.add(p); this.welt.tippbar.push(p);
    this.blaetter = []; for (let nr = 1; nr < SEITEN.length; nr++) { const { e } = SEITEN[nr], m = new THREE.Mesh(new THREE.PlaneGeometry(.25, .334), new THREE.MeshStandardMaterial({ map: this.seitenBild(SEITEN[nr].t), roughness: .92, emissive: 0xffe2b0, emissiveIntensity: .30, side: THREE.DoubleSide })); m.material.emissiveMap = m.material.map;
      if (e === TIEFSTE) { const q = punkt(FREI + .55, 5.3); m.position.set(q.x, HOEHE[e] + .06, q.z); m.rotation.set(-PI / 2, 0, .7); } else { const [u, y] = SEITENORT[nr], q = ausRaum(e, u, RAUM[e].l - .085); m.position.set(q.x, HOEHE[e] + y, q.z); m.rotation.y = -WINKEL[e] - PI / 2; m.rotateZ(.06 * Math.sin(nr * 5)); } m.userData.z = m.rotation.z; m.userData.x = m.rotation.x;
      m.receiveShadow = true; this.szene.add(m); const t = new THREE.Mesh(new THREE.SphereGeometry(.30, 8, 6), UNSICHTBAR); t.position.copy(m.position); t.userData.tipp = { art: 'seite', nr }; this.szene.add(t); this.welt.tippbar.push(t); this.blaetter[nr] = m; }
  },
  seitenBild(text) { const c = document.createElement('canvas'); c.width = 256; c.height = 342; const x = c.getContext('2d'); x.fillStyle = '#e3dcc0'; x.fillRect(0, 0, 256, 342); x.fillStyle = 'rgba(120,90,40,.10)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc((i * 97) % 256, (i * 61) % 342, 18 + (i * 13) % 34, 0, 7); x.fill(); } x.fillStyle = '#2b2a2e'; x.font = '17px "Courier Prime", monospace'; let z = '', y = 40; const w = text.split(' '); for (const wort of w) { if (x.measureText(z + wort).width > 204) { x.fillText(z, 26, y); y += 25; z = ''; } z += wort + ' '; } x.fillText(z, 26, y); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; },
  siehtSeite(nr) { const o = this.spieler.ort, e = SEITEN[nr].e; return !this.stand.seiten.includes(nr) && (e === TIEFSTE ? o.art === 'grund' : o.art === 'raum' && o.e === e && o.v > GANG); },
  zeigeSeiten() { const s = this.stand; for (let nr = 1; nr < SEITEN.length; nr++) this.blaetter[nr].visible = !s.seiten.includes(nr); },
  nimmSeite(nr) { const e = R.findeSeite(this.stand, nr); if (!e) return; this.zeigeSeiten(); this.stand.buchneu = true; this.ton.spiele('entdeckt', { pegel: .8, streu: 0 }); this.ui.seite(nr, e); this.sichere(); },

  // ---- Flug ----
  flugziel(y) { for (let e = 1; e <= this.stand.offen; e++) if (HOEHE[e] <= y - LUFT) return e; return -1; },
  kannFliegen() { const o = this.spieler.ort; return this.stand.schirm && !this.unterwegs && !this.pausiert && this.gewaehlt == null && o.art === 'schacht' && this.flugziel(o.y) > 0; },
  springe() {
    if (!this.kannFliegen()) return; const o = this.spieler.ort, sp = this.spieler, w = Math.round(o.w / JOCH) * JOCH; this.unterwegs = true; sp.ziel = null; sp.vx = sp.vz = 0; sp.vb = 0; this.stand.fluege++; this.meldeBis = 0;
    this.fahrt = { flug: 1, t: 0, y: sp.yGlatt, v: -1.15, a: [o.x, o.z], b: punkt(w, 2.15), c: punkt(w, .62), x: o.x, z: o.z, ziel: this.flugziel(o.y), an: null }; this.schirm.visible = true; this.schirmAuf = 0; this.ton.spiele('papier', { pegel: 1, tempo: .72, hall: .5 }); this.ton.spiele('stellen', { pegel: .5, spaeter: .16, hall: .5 });
  },
  lande(e) { const f = this.fahrt; if (!f?.flug || f.an || f.t < .9) return; e ??= f.ziel; if (e < 1) return; const w = bogen(e), p = punkt(w, e === TIEFSTE ? 5.0 : 3.15); f.an = { e, w, h: f.y - HOEHE[e], x: 0, z: 0, p, s: 0 }; this.ton.spiele('papier', { pegel: .5, tempo: .85, hall: .4 }); },
  fliege(dt) {
    const f = this.fahrt, sp = this.spieler, k = this.kamera, ruhig = this.wahl.ruhig; f.t += dt; const tief = this.stand.offen; if (!f.an) { const z = this.flugziel(f.y); if (z > 0) f.ziel = z; if (f.y - HOEHE[tief] < LUFT + .5) this.lande(tief); }
    const e = f.an ? f.an.e : f.ziel; const tuer = f.an && e < TIEFSTE ? this.zurTuer(f.an) : 0; const { vor } = sp.schwebe(dt, f.an ? e === TIEFSTE ? FREI + PI : tuer : bogen(e), f.an ? -.12 : -.60, f.an ? 1.5 : 1); let soll = ruhig ? 2.6 : 3.4; if (vor > .15) soll += vor * 2.4; else if (vor < -.15) soll = Math.max(1.5, soll + vor * 2);
    if (!f.an) { const s = glatt(f.t / 1.0); if (f.t < 1.0) { const i = 1 - s; f.x = i * i * f.a[0] + 2 * i * s * f.b.x + s * s * f.c.x; f.z = i * i * f.a[1] + 2 * i * s * f.b.z + s * s * f.c.z; } else { const z = 1 - Math.exp(-dt * 1.3); f.x += (-Math.cos(sp.blick) * .55 - f.x) * z; f.z += (-Math.sin(sp.blick) * .55 - f.z) * z; } }
    else { const a = f.an, rest = f.y - HOEHE[a.e], grund = a.e === TIEFSTE, von = Math.min(a.h, grund ? 1.9 : 2.9), bis = grund ? .35 : .75; if (rest > von) { a.x = f.x; a.z = f.z; } const q = glatt((von - rest) / (von - bis)); f.x = a.x + (a.p.x - a.x) * q; f.z = a.z + (a.p.z - a.z) * q; soll = Math.min(soll, .45 + Math.max(0, rest) * 1.15); }
    f.v += klemme(soll - f.v, -dt * 6.5, dt * 3.3); f.y -= f.v * dt; const wiege = ruhig ? 0 : 1; k.position.set(f.x, f.y + 1.6 + .02 * Math.sin(f.t * 1.9) * wiege, f.z); k.rotation.set(sp.nick, -sp.blick - PI / 2, -sp.vb * .05 * wiege, 'YXZ');
    if (f.an && f.y <= HOEHE[f.an.e] + .015) { const a = f.an; this.fahrt = null; this.unterwegs = false; sp.setze(a.e === TIEFSTE ? { art: 'grund', x: a.p.x, z: a.p.z, w: WINKEL[TIEFSTE], r: 4 } : { art: 'schacht', w: this.nahe(a.w, WINKEL[a.e]), r: 3.15 }); this.schirmZu = 1; if (a.e < TIEFSTE) { const q = punkt(WINKEL[a.e], 5.6); this.spieler.schaueAuf(q.x, HOEHE[a.e] + 1.45, q.z, .8); } this.schrittKlang(); this.ton.spiele('papier', { pegel: .45, tempo: 1.1, spaeter: .12 }); this.sichere(); if (f.brief) setTimeout(() => !this.ui.offen && !this.unterwegs && this.oeffne('zettel'), 650); }
  },
  zurTuer(a) { const q = punkt(WINKEL[a.e], 5.4); return Math.atan2(q.z - a.p.z, q.x - a.p.x); },
  nahe(w, zu) { return zu + winkel(w - zu); },
  haltSchirm(dt) { // Der Schirm hängt an der Kamera, sein Rand rahmt das Bild oben
    const g = this.schirm; if (!g.visible) return; const f = this.fahrt?.flug ? this.fahrt : null; if (!f && !(this.schirmZu > 0)) { g.visible = false; return; } if (f) this.schirmAuf = Math.min(1, this.schirmAuf + dt * 3.2); else { this.schirmZu -= dt * 3.4; this.schirmAuf = Math.max(0, this.schirmZu); if (this.schirmZu <= 0) { g.visible = false; return; } }
    const k = this.kamera, b = this.spieler.blick, a = this.schirmAuf, auf = f ? 1 - (1 - a) ** 3 * Math.cos(a * 7) : a, c = Math.cos(b), s = Math.sin(b), v = .42, r = .36, z = this.zeit; g.position.set(k.position.x + c * v - s * r, k.position.y + .74 - (1 - a) * .25, k.position.z + s * v + c * r); g.rotation.set(0, -b, 0, 'YXZ'); g.rotateZ(-.24 - .05 * klemme((f?.v ?? 2) - 3.4, -1, 2.5) + .012 * Math.sin(z * 2.3)); g.rotateX(.05 * Math.sin(z * 1.3) + this.spieler.vb * .12); g.scale.set(.12 + .88 * auf, 1, .12 + .88 * auf);
  },
  schirmMuster() { if (this.schirmNr !== this.stand.muster) { if (this.schirmNr != null || this.stand.muster) faerbeSchirm(this.schirm, this.stand.muster); this.schirmNr = this.stand.muster; } },
  naechstesMuster() { const s = this.stand, l = R.musterFrei(s); if (l.length < 2) return this.sage('Der Schirm deines Vorgängers. Goldene Siegel bringen neue Stoffe.', 4.5); s.muster = l[(l.indexOf(s.muster) + 1) % l.length]; this.schirmMuster(); this.leben.faerbe(s.muster); this.ton.spiele('papier', { pegel: .6 }); this.sage(`Schirm: ${R.MUSTER[s.muster].n}`, 2.4); this.sichere(); },

  // ---- Post, die den Schacht heraufschwebt ----
  tickSchacht(dt) {
    if (!this.laternen) return; for (let nr = 1; nr < SEITEN.length; nr++) { const b = this.blaetter[nr]; if (b.visible && SEITEN[nr].e < TIEFSTE) b.rotation.x = b.userData.x + .05 * Math.max(0, Math.sin(this.zeit * 1.1 + nr)) * Math.sin(this.zeit * 13); } this.haltSchirm(dt); const s = this.stand, L = this.laternen, o = this.spieler.ort, k = this.kamera.position, flug = this.fahrt?.flug, imSchacht = o.art === 'schacht' || flug; L.tick(dt, this.zeit, s.volk.zahl ? Math.min(4, 1 + Math.floor(s.volk.stufe / 2)) : 0, k.y); const p = this.post, G = L.post;
    if (!s.post.length || this.wurf || !this.gestartet) { if (G.visible) { G.visible = false; this.postKugel.position.y = 99; } this.post = null; return; }
    if (!p) { if (imSchacht && !this.pausiert && (!this.unterwegs || flug) && k.y < 2) this.post = { y: k.y - (flug ? 13 : 8), w: o.w + .5, r: flug ? .75 : 1.45, t: 0 }; return; }
    p.t += dt; G.visible = true; if (imSchacht && !this.pausiert) { const zy = k.y - .2; p.y += klemme((zy - p.y) * 1.3, -2.4, flug ? 1.2 : 1.9) * dt; const zw = flug ? this.spieler.blick : o.w + (this.spieler.runter || 1) * .22; p.w += klemme(winkel(zw - p.w), -1, 1) * Math.min(1, dt * 1.6); }
    const wo = punkt(p.w, p.r + .05 * Math.sin(this.zeit * .9)); G.position.set(wo.x, p.y + .05 * Math.sin(this.zeit * 1.7), wo.z); G.rotation.y = -Math.atan2(k.z - wo.z, k.x - wo.x) + PI / 2; G.rotation.z = .06 * Math.sin(this.zeit * 1.3); G.scale.setScalar(1.15 * Math.min(1, p.t)); this.postKugel.position.copy(G.position); if (!p.gemeldet && Math.abs(p.y - k.y) < 3.5) { p.gemeldet = 1; this.ton.spiele('volk', { pegel: .5, hall: .7 }); }
    if (flug && Math.hypot(wo.x - k.x, p.y - k.y, wo.z - k.z) < 1.45) this.fangePost();
  },
  fangePost() { const id = R.fange(this.stand); if (!id) return; this.post = null; this.laternen.post.visible = false; this.postKugel.position.y = 99; this.ton.spiele('entdeckt', { hall: .5, streu: 0 }); this.offen = R.offeneWuensche(this.stand); this.vk.zeigeZettel(this.alle); this.ui.zahl(); this.sichere(); if (this.fahrt?.flug) { this.fahrt.brief = true; this.sage('Gefangen! Am Papier hängt ein Zettel.', 3); } else setTimeout(() => !this.ui.offen && !this.unterwegs && this.oeffne('zettel'), 420); },
};
export { EBENEN };
