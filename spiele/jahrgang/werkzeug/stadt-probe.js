// Prüfstand für die Stadt am Grund: echte Welt, echtes Bild, Kamera wie im Spiel. Gesteuert von stadt-probe.mjs über window.probe.
import * as THREE from 'three';
import { Welt, ladeTexturen, NEBEL } from '../quelle/welt.js';
import { Bild } from '../quelle/bild.js';
import { WINKEL, PODEST, HOEHE, bodenHoehe, punkt } from '../quelle/geo.js';
import { Stadt, STILE } from '../quelle/stadt.js';
const Y = HOEHE[8], szene = new THREE.Scene(), kam = new THREE.PerspectiveCamera(62, 1, .06, 60), bild = new Bild(document.getElementById('c'), 2);
const kerze = new THREE.PointLight(0xffa552, 3.3, 14, 1.35); kerze.castShadow = true; kerze.shadow.mapSize.set(512, 512); kerze.shadow.camera.near = .12; kerze.shadow.camera.far = 9; kerze.shadow.bias = -.004; szene.add(kerze); const him = new THREE.HemisphereLight(0x90a8b8, 0x4a3a2c, .75); szene.add(him);
const blick = (x, y, z, a, b, c) => { kam.position.set(x, y, z); kam.up.set(0, 1, 0); if (Math.hypot(x - a, z - c) < .6) kam.up.set(1, 0, 0); kam.lookAt(a, b, c); kam.updateMatrixWorld(); };
const wt = WINKEL[8] - PODEST - .55, pt = punkt(wt, 3.4), w3 = .9, c3 = Math.cos(w3), s3 = Math.sin(w3);
const ORTE = { 1: () => blick(pt.x, bodenHoehe(wt) + 1.6, pt.z, 0, Y + 1, 0), 2: () => blick(c3 * 3, Y + 1.6, s3 * 3, 0, Y + 1.35, 0), 3: () => blick(c3 * 2.6, Y + 1.5, s3 * 2.6, Math.cos(w3 + .2) * 1.3, Y + .75, Math.sin(w3 + .2) * 1.3), 4: () => blick(.3, -20.5, .2, 0, Y, 0), 5: () => blick(.6, 2.5, .3, 0, Y, 0) };
let welt, stadt, zeit = 40; const tex = ladeTexturen('/', () => { welt = new Welt(szene, tex); stadt = new Stadt(welt); him.color.setHex(NEBEL[8]).multiplyScalar(5).addScalar(.12); window.fertig = true; });
const schritt = dt => { zeit += dt; welt.tick(dt, zeit, kam, 0, .2); welt.gitter.visible = false; stadt.tick(dt, zeit, kam.position.y); welt.grundschein.material.color.copy(stadt.licht); welt.grundkern.material.color.copy(stadt.licht); kerze.position.set(-.14, -.05, -.24).applyQuaternion(kam.quaternion).add(kam.position); };
window.probe = { STILE, stadt: () => stadt,
  groesse(b, h) { bild.groesse(b, h); kam.aspect = b / h; kam.fov = b < h ? 76 : 62; kam.updateProjectionMatrix(); },
  stelle(o) { if (o.stil) stadt.setze(o.stil, o.stufe, o.gabe || null, o.sofort !== false); if (o.alte) stadt.denkmaeler(o.alte); if (o.ort) ORTE[o.ort](); if (o.zeit) zeit = o.zeit; },
  ankunft() { stadt.ankunft(new THREE.Vector3(kam.position.x * .85, Y + 1.2, kam.position.z * .85)); },
  lauf(s) { const n = Math.max(2, Math.round(s * 30)); for (let k = 0; k < n; k++) schritt(s / n); stadt.kamera = kam; schritt(.001); bild.zeichne([[szene, kam]], zeit); },
  zahl() { const r = bild.r, weg = []; szene.traverse(o => { if (!(o.isMesh || o.isPoints || o.isSprite)) return; let p = o; while (p && p !== stadt.gr) p = p.parent; if (!p) { weg.push([o, o.visible]); o.visible = false; } }); r.shadowMap.autoUpdate = false; r.info.reset(); r.setRenderTarget(bild.rt); r.render(szene, kam); const z = { aufrufe: r.info.render.calls, dreiecke: r.info.render.triangles }; for (const [o, v] of weg) o.visible = v; r.shadowMap.autoUpdate = true; r.setRenderTarget(null); return z; },
};
