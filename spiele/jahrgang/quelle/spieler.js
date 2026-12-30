// Gehen und Umsehen. Touch: linker Daumen geht, der andere Finger schaut (Blick folgt dem Finger direkt), kurz tippen nimmt oder stellt.
// Auf der Treppe dreht sich der Blick mit der Wendel, damit ein Daumen für den ganzen Weg reicht.
import * as THREE from 'three';
import { bewege, setzeWelt, bodenHoehe, WINKEL, TIEFSTE, WAND } from './geo.js';

const EIN = .72; // so weit schaut man auf der Treppe in den Schacht hinein
const sanft = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const PI = Math.PI, klemme = (x, a, b) => Math.max(a, Math.min(b, x)), winkel = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Spieler {
  constructor(flaeche, kamera, wahl) {
    this.flaeche = flaeche; this.kamera = kamera; this.wahl = wahl; this.ort = setzeWelt({ art: 'raum', e: 0, u: 0, v: 5.35, w: 0, r: 4 });
    this.blick = PI; this.nick = -0.10; this.zielNick = null; this.tempo = 0; this.vx = 0; this.vz = 0; this.wipp = 0; this.schrittweg = 0; this.ruheBlick = 9; this.gesperrt = false; this.sperre = 2; this.hindernis = () => [];
    this.tasten = new Set(); this.stab = null; this.schau = null; this.maus = false; this.yGlatt = 0; this.beiTipp = null; this.beiSchritt = null; this.zeiger = new THREE.Vector2(0, 0); this.ziel = null; this.gegangen = 0; this.geschaut = 0; this.trag = 0; this.vb = 0; this.grund = -.07; this.runter = 0;
    this.stabBild = document.getElementById('stab'); this.verkabeln();
  }
  get empf() { return this.wahl.empfindlich ?? 1; }
  verkabeln() {
    const f = this.flaeche; f.style.touchAction = 'none';
    f.addEventListener('pointerdown', e => { if (this.gesperrt) return; this.zeigerSetzen(e);
      if (e.pointerType === 'mouse') { if (document.pointerLockElement === f) { if (e.button === 0) this.beiTipp?.(null); return; } this.schau = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), weg: 0, maus: true }; try { f.setPointerCapture(e.pointerId); } catch {} return; }
      try { f.setPointerCapture(e.pointerId); } catch {}
      const links = e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.32; const d = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), weg: 0 };
      if (links && !this.stab) { this.stab = d; } else if (!this.schau) this.schau = d; e.preventDefault(); });
    f.addEventListener('pointermove', e => { this.zeigerSetzen(e); if (document.pointerLockElement === f) { this.drehe(e.movementX, e.movementY, 0.0022); return; }
      for (const d of [this.stab, this.schau]) if (d && d.id === e.pointerId) { const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.weg += Math.abs(dx) + Math.abs(dy); if (d === this.schau && !this.gesperrt) { if (d.weg > 6) this.drehe(dx, dy, d.maus ? 0.0034 : 3.1 / Math.max(620, Math.min(innerWidth, innerHeight) * 1.25)); } else if (d === this.stab) { const w = Math.hypot(d.x - d.x0, d.y - d.y0), R = 52; if (w > R + 22) { const k = (w - R - 22) / w; d.x0 += (d.x - d.x0) * k; d.y0 += (d.y - d.y0) * k; } } } });
    const los = e => { for (const n of ['stab', 'schau']) { const d = this[n]; if (d && d.id === e.pointerId) { this[n] = null; if (e.type === 'pointerup' && d.weg < 12 && performance.now() - d.t < 380 && !this.gesperrt) { this.zeigerSetzen(e); this.beiTipp?.(this.zeiger); if (d.maus && this.wahl.mausfang !== false && !this.keinFang) this.fange(); } } } };
    f.addEventListener('pointerup', los); f.addEventListener('pointercancel', los); f.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => { if (e.target.closest?.('input,textarea')) return; this.tasten.add(e.code); if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', e => this.tasten.delete(e.code)); addEventListener('blur', () => { this.tasten.clear(); this.stab = this.schau = null; });
    document.addEventListener('pointerlockchange', () => document.body.classList.toggle('gefangen', document.pointerLockElement === f));
  }
  fange() { try { const p = this.flaeche.requestPointerLock?.(); p?.catch?.(() => { this.keinFang = true; }); } catch { this.keinFang = true; } }
  frei() { if (document.pointerLockElement) document.exitPointerLock(); this.stab = this.schau = null; this.tasten.clear(); }
  zeigerSetzen(e) { this.zeiger.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); }
  drehe(dx, dy, k) { if (this.gesperrt) return; k *= this.empf; this.blick += dx * k; this.nick = klemme(this.nick - dy * k, -1.25, 1.1); this.ruheBlick = 0; this.zielNick = null; this.geschaut += Math.abs(dx) * k; this.ziel = null; }
  schaueAuf(x, y, z, dauer = 0.9) { const p = this.kamera.position; this.fuehr = { b: Math.atan2(z - p.z, x - p.x), n: Math.atan2(y - p.y, Math.hypot(x - p.x, z - p.z)), t: dauer }; }
  setze(ort, blick) { this.ort = setzeWelt(ort); if (blick != null) this.blick = blick; this.yGlatt = this.ort.y; this.vx = this.vz = 0; this.trag = this.vb = 0; this.runter = 0; }

  // Daumen oder Tasten: vorwärts und seitwärts von -1.4 bis 1.4
  eingabe(dt) {
    let vor = 0, seit = 0; const T = this.tasten;
    if (!this.gesperrt) {
      if (T.has('KeyW') || T.has('ArrowUp')) vor += 1; if (T.has('KeyS') || T.has('ArrowDown')) vor -= 1; if (T.has('KeyA')) seit -= 1; if (T.has('KeyD')) seit += 1;
      if (T.has('ArrowLeft')) this.drehe(-dt * 700, 0, 0.0034); if (T.has('ArrowRight')) this.drehe(dt * 700, 0, 0.0034);
      if (vor || seit) { const l = Math.hypot(vor, seit); vor /= l; seit /= l; const lauf = T.has('ShiftLeft') || T.has('ShiftRight') ? 1.42 : 1; vor *= lauf; seit *= lauf; }
      if (this.stab) { const d = this.stab, x = (d.x - d.x0) / 52, y = -(d.y - d.y0) / 52, l = Math.hypot(x, y); if (l > 0.16) { const m = Math.min(1.3, l) / l * Math.min(1, (l - 0.1) / 0.7); vor = y * m; seit = x * m; } }
    }
    const s = this.stabBild; if (s) { const d = this.stab && Math.hypot(this.stab.x - this.stab.x0, this.stab.y - this.stab.y0) > 5 ? this.stab : null; s.classList.toggle('an', !!d); if (d) { s.style.transform = `translate(${d.x0}px,${d.y0}px)`; const l = Math.hypot(d.x - d.x0, d.y - d.y0), k = Math.min(1, 52 / (l || 1)); s.firstElementChild.style.transform = `translate(${(d.x - d.x0) * k}px,${(d.y - d.y0) * k}px)`; } }
    return { vor, seit };
  }
  // Wer auf dem Podest zur Tür schaut, will hinein: 0, dann dreht nichts den Blick weg. Sonst 1.
  zurTuer() { const o = this.ort; for (let e = 0; e < TIEFSTE; e++) if (Math.abs(o.w - WINKEL[e]) < .8) { const x = Math.cos(WINKEL[e]) * (WAND + .3) - o.x, z = Math.sin(WINKEL[e]) * (WAND + .3) - o.z; return sanft(.3, .62, Math.abs(winkel(Math.atan2(z, x) - this.blick))); } return 1; }
  // Im Flug: Der Daumen lenkt nach links und rechts, nach vorn sinkt man schneller, zurück bremst. Ohne Zutun dreht sich der Blick ruhig zur nächsten Tür.
  schwebe(dt, zuW, neig, eile = 1) {
    const { vor, seit } = this.eingabe(dt); this.ruheBlick += dt; if (this.schau && !this.schau.maus) this.ruheBlick = Math.min(this.ruheBlick, .3);
    const diff = winkel(zuW - this.blick), dreh = Math.abs(seit) > .15 ? seit * 1.35 : klemme(diff * 1.3 * eile, -.75 * eile, .75 * eile) * klemme((this.ruheBlick - .6) / .8, 0, 1); if (Math.abs(seit) > .15) this.ruheBlick = Math.min(this.ruheBlick, .3);
    this.vb += (dreh - this.vb) * (1 - Math.exp(-dt * 3.2)); this.blick += this.vb * dt; const g0 = this.grund; this.grund += (neig - g0) * (1 - Math.exp(-dt * 1.7 * eile)); let eigen = this.nick - g0; if (this.ruheBlick > 1.5) eigen *= Math.exp(-dt * .5); this.nick = klemme(this.grund + eigen, -1.35, 1.1); this.tempo = this.wippHub = this.wippSeit = 0; return { vor, seit };
  }

  tick(dt) {
    const { vor, seit } = this.eingabe(dt);
    const auf = 1 - Math.exp(-dt * 11), v = 3.15 * (this.schuhe || 1); this.vx += (vor * v - this.vx) * auf; this.vz += (seit * v * 0.85 - this.vz) * auf; if (!vor && !seit && Math.hypot(this.vx, this.vz) < 0.03) this.vx = this.vz = 0;
    const o = this.ort, c = Math.cos(this.blick), si = Math.sin(this.blick); const dx = (c * this.vx - si * this.vz) * dt, dz = (si * this.vx + c * this.vz) * dt; const x0 = o.x, z0 = o.z; this.ruheBlick += dt; const haelt = this.schau && !this.schau.maus; if (haelt) this.ruheBlick = Math.min(this.ruheBlick, .3); // Finger liegt noch auf dem Bild: Der Blick gehört dem Menschen
    const treppe = o.art === 'schacht', geht = Math.hypot(this.vx, this.vz) > .5; let dreh = 0, zielN = -.07;
    // Hinauf oder hinunter? Kippt erst um, wenn man sich wirklich umgedreht hat, nicht schon beim Blick quer über den Schacht.
    if (treppe) { const q = Math.cos(this.blick - o.w - PI / 2); if (q > .3) this.runter = 1; else if (q < -.3 || !this.runter) this.runter = q < 0 ? -1 : 1; }
    if (dx || dz) {
      let gx = dx, gz = dz;
      if (treppe) { // Wer ungefähr der Treppe nach schaut, folgt ihr: der Blick zeigt etwas in den Schacht, der Fuß geht den Bogen.
        const R = this.runter, diff = winkel(o.w + R * (PI / 2 + EIN) - this.blick), seit2 = sanft(1.15, .45, Math.abs(this.vz) / Math.max(.01, Math.abs(this.vx))), tuer = this.zurTuer(), aussen = R * diff > 0, g = (aussen ? sanft(2.2, 1.6, Math.abs(diff)) : sanft(1.4, .8, Math.abs(diff))) * seit2 * tuer;
        if (g > 0) { const vz = this.vx < 0 ? -1 : 1, mitte = klemme((3.38 - o.r) * .35, -.3, .3) * vz, richt = Math.atan2(dz, dx), zielr = o.w + R * vz * PI / 2 - R * vz * mitte * vz, w2 = richt + winkel(zielr - richt) * g, l = Math.hypot(dx, dz); gx = Math.cos(w2) * l; gz = Math.sin(w2) * l; }
        // Der Blick dreht sich beim Gehen immer in Laufrichtung, auch wer mit der Nase zur Wand losläuft. Früher blieb er dann den ganzen Aufstieg lang schräg stehen.
        const weit = sanft(.9, 1.7, Math.abs(diff)), eile = .85 + .85 * weit; if (this.vx > .5) dreh = klemme(Math.sign(diff) * Math.max(0, Math.abs(diff) - .08) * 1.5, -eile, eile) * seit2 * tuer * klemme((this.ruheBlick - .7 + .35 * weit) / (.9 - .4 * weit), 0, 1); }
      const n = Math.max(1, Math.ceil(Math.hypot(gx, gz) / 0.08)); let d = 0; for (let i = 0; i < n; i++) d += bewege(o, gx / n, gz / n, this.sperre, this.hindernis); this.trag += d; // Die Wendel trägt den Blick mit
    }
    const tr = this.trag * (1 - Math.exp(-dt * 13)); this.trag -= tr; this.vb += (dreh - this.vb) * (1 - Math.exp(-dt * 4)); this.blick += tr + this.vb * dt;
    // Neigung: eine ruhige Grundneigung folgt der Treppe voraus, der eigene Blick bleibt darauf stehen und kehrt nur langsam zurück
    if (treppe && this.runter) { const st = (bodenHoehe(o.w + this.runter * .42) - bodenHoehe(o.w - this.runter * .08)) / 1.65, laengs = sanft(.3, .8, Math.abs(Math.cos(this.blick - o.w - PI / 2))); zielN = -.07 + laengs * (st < 0 ? klemme(st * 1.45, -.42, 0) : klemme(st * .5, 0, .15)); }
    if (this.nah && !treppe) zielN += (this.nah.n - zielN) * this.nah.g;
    if ((geht || this.nah?.g > .35 && this.ruheBlick > .9) && !this.fuehr) { const g0 = this.grund; this.grund += (zielN - g0) * (1 - Math.exp(-dt * 1.9)); let eigen = this.nick - g0; if (this.ruheBlick > 2) eigen *= Math.exp(-dt * .6 * Math.min(1, this.ruheBlick - 2)); this.nick = klemme(this.grund + eigen, -1.25, 1.1); }
    const weg = Math.hypot(o.x - x0, o.z - z0); this.tempo = weg / Math.max(dt, 1e-4); this.gegangen += weg; this.schrittweg += weg; if (this.schrittweg > 0.78) { this.schrittweg = 0; this.beiSchritt?.(); }
    if (this.fuehr) { const f = this.fuehr, k = Math.min(1, dt * 5); this.blick += winkel(f.b - this.blick) * k; this.nick += (f.n - this.nick) * k; f.t -= dt; if (f.t <= 0) this.fuehr = null; }
    this.wipp += weg * 4.03; const w = this.wahl.ruhig ? 0 : Math.min(1, this.tempo / 3); this.wippHub = Math.sin(this.wipp) * 0.022 * w; this.wippSeit = Math.cos(this.wipp / 2) * 0.014 * w;
    this.yGlatt += (o.y - this.yGlatt) * Math.min(1, dt * 14); const k = this.kamera; k.position.set(o.x - Math.sin(this.blick) * this.wippSeit, this.yGlatt + 1.6 + this.wippHub, o.z + Math.cos(this.blick) * this.wippSeit); k.rotation.set(this.nick, -this.blick - PI / 2, 0, 'YXZ');
  }
}
