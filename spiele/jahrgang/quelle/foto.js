// Kleine Porträts der Dinge fürs Kellerbuch, mit demselben Renderer aufgenommen und als Leinwand gemerkt.
import * as THREE from 'three';
import { baueDing, raeumeWeg } from './tablett.js';
export class Foto {
  constructor(renderer) {
    this.r = renderer; this.g = 224; this.rt = new THREE.WebGLRenderTarget(this.g, this.g, { type: THREE.HalfFloatType, samples: 4 }); this.sz = new THREE.Scene(); this.k = new THREE.PerspectiveCamera(24, 1, .05, 5); this.bilder = {}; this.reihe = [];
    const l = new THREE.PointLight(0xffb066, .62, 0, 2); l.position.set(-.34, .42, .42); this.sz.add(l); const l2 = new THREE.PointLight(0x8fb4c8, .20, 0, 2); l2.position.set(.4, .3, -.3); this.sz.add(l2); this.sz.add(new THREE.HemisphereLight(0xa8bcc6, 0x4a3520, 1.1));
    this.puffer = new Uint16Array(this.g * this.g * 4);
  }
  bild(id) { const c = document.createElement('canvas'); c.width = c.height = this.g; const f = this.bilder[id]; if (f) c.getContext('2d').drawImage(f, 0, 0); else this.reihe.push({ id, c }); return c; }
  mache(id) {
    if (this.bilder[id]) return this.bilder[id]; const d = baueDing(id); this.sz.add(d); d.userData.tick?.(1.3, .016, 0); const box = new THREE.Box3().setFromObject(d, true), m = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()); const gr = Math.max(s.y, Math.hypot(s.x, s.z) * .84, .05); const ab = gr * .5 / Math.tan(12 * Math.PI / 180) * 1.18 + gr * .2; this.k.position.set(m.x + ab * .22, m.y + ab * .34, m.z + ab * .92); this.k.lookAt(m);
    const alt = this.r.getRenderTarget(); this.r.setRenderTarget(this.rt); this.r.setClearColor(0x000000, 0); this.r.clear(); this.r.render(this.sz, this.k); this.r.readRenderTargetPixels(this.rt, 0, 0, this.g, this.g, this.puffer); this.r.setRenderTarget(alt); raeumeWeg(d);
    const c = document.createElement('canvas'); c.width = c.height = this.g; const x = c.getContext('2d'), p = x.createImageData(this.g, this.g), n = this.g; const film = v => { v *= 1.15; return Math.pow(Math.min(1, Math.max(0, (v * (2.51 * v + .03)) / (v * (2.43 * v + .59) + .14))), 1 / 2.2) * 255; };
    for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { const a = ((n - 1 - y) * n + i) * 4, b = (y * n + i) * 4; for (let q = 0; q < 3; q++) p.data[b + q] = film(THREE.DataUtils.fromHalfFloat(this.puffer[a + q])); p.data[b + 3] = Math.min(1, THREE.DataUtils.fromHalfFloat(this.puffer[a + 3])) * 255; } x.putImageData(p, 0, 0); return this.bilder[id] = c;
  }
  tick() { for (let i = 0; i < 2 && this.reihe.length; i++) { const { id, c } = this.reihe.shift(); if (!c.isConnected && i === 0 && this.reihe.length > 60) continue; try { c.getContext('2d').drawImage(this.mache(id), 0, 0); } catch (e) { console.warn('Foto', id, e.message); } } }
}
