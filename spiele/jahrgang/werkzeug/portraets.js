// Nimmt jedes Ding einmal auf und legt alle Porträts auf einen Bogen. Läuft nur im Werkzeug (portraets.mjs), nicht im Spiel.
import * as THREE from 'three';
import { baueDing } from '../quelle/tablett.js';
import { STUFEN } from '../quelle/daten.js';
const G = 224, SP = 10, ids = Object.keys(STUFEN), r = new THREE.WebGLRenderer({ antialias: false }); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.autoClear = false;
const rt = new THREE.WebGLRenderTarget(G, G, { type: THREE.HalfFloatType, samples: 4 }), sz = new THREE.Scene(), k = new THREE.PerspectiveCamera(24, 1, .05, 5), puffer = new Uint16Array(G * G * 4);
const l = new THREE.PointLight(0xffb673, .62, 0, 2); l.position.set(-.34, .42, .42); sz.add(l); const l2 = new THREE.PointLight(0x8fb4c8, .20, 0, 2); l2.position.set(.4, .3, -.3); sz.add(l2); sz.add(new THREE.HemisphereLight(0xa8bcc6, 0x4a3520, 1.1));
const bogen = document.createElement('canvas'); bogen.width = SP * G; bogen.height = Math.ceil(ids.length / SP) * G; const x = bogen.getContext('2d'); const film = v => { v *= 1.15; return Math.pow(Math.min(1, Math.max(0, (v * (2.51 * v + .03)) / (v * (2.43 * v + .59) + .14))), 1 / 2.2) * 255; }; const h = THREE.DataUtils.fromHalfFloat;
for (const [nr, id] of ids.entries()) { await new Promise(f => setTimeout(f)); window.stand = nr + ' ' + id; try {
  const d = baueDing(id); sz.add(d); d.userData.tick?.(1.3, .016, 0); const box = new THREE.Box3().setFromObject(d, true), m = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()); const gr = Math.max(s.y, Math.hypot(s.x, s.z) * .84, .05), ab = gr * .5 / Math.tan(12 * Math.PI / 180) * 1.18 + gr * .2; k.position.set(m.x + ab * .22, m.y + ab * .34, m.z + ab * .92); k.lookAt(m);
  r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(sz, k); r.readRenderTargetPixels(rt, 0, 0, G, G, puffer); sz.remove(d); const p = x.createImageData(G, G);
  for (let y = 0; y < G; y++) for (let i = 0; i < G; i++) { const a = ((G - 1 - y) * G + i) * 4, b = (y * G + i) * 4; for (let q = 0; q < 3; q++) p.data[b + q] = film(h(puffer[a + q])); p.data[b + 3] = Math.min(1, h(puffer[a + 3])) * 255; } x.putImageData(p, nr % SP * G, Math.floor(nr / SP) * G);
} catch (e) { console.error(id, e.message); } }
window.fertig = { G, SP, ids, bild: bogen.toDataURL('image/webp', .9) };
