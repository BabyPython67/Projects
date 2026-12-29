// Stellt Möbel (modelle/ausstattung.glb) und eigene Formen in die Räume, beleuchtet vom festen Lampenlicht des Raums.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Netz, wandstoff } from './bau.js';
import { ausRaum, WINKEL, HOEHE } from './geo.js';

export function ladeModelle(pfad) {
  return new Promise(f => new GLTFLoader().load(pfad + 'modelle/ausstattung.glb', g => { const m = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; let n = o; while (n && !n.name) n = n.parent; const name = (o.name || n?.name || '').replace(/_\d+$/, ''); const q = o.geometry, neu = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = q.attributes[k]; if (!a) continue; const l = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) l[i * a.itemSize + c] = a.getComponent(i, c); neu.setAttribute(k, new THREE.BufferAttribute(l, a.itemSize)); } neu.setIndex(q.index); neu.applyMatrix4(o.matrixWorld);
    const s = o.material; m[name] = { g: neu, mat: wandstoff({ f: s.map, n: s.normalMap, rau: s.roughness ?? .85, metall: s.metalness > .5 ? .55 : 0, farbe: s.color.getHex() }) }; }); f(m); }, undefined, () => f({})));
}
// Hilfen, an einen Raum gebunden. u quer (−links/+rechts beim Hineingehen… von der Tür aus gesehen), v Abstand von der Schachtwand nach hinten, y Höhe über Boden.
export class Raumbau {
  constructor(welt, modelle, e) { this.welt = welt; this.modelle = modelle; this.e = e; this.gr = new THREE.Group(); this.gr.matrixAutoUpdate = false; welt.ebenen[e].add(this.gr); this.lampen = welt.lampen?.[e] || []; this.sammel = new Map(); (welt.raumdinge ||= [])[e] = this.gr; }
  ort(u, v, y = 0) { const p = ausRaum(this.e, u, v); return new THREE.Vector3(p.x, HOEHE[this.e] + y, p.z); }
  // dreh = 0: Schauseite des Modells (+z) zeigt zur Tür. Winkel in Radiant, positiv nach links gedreht.
  matrix(u, v, y = 0, dreh = 0, g = 1, kipp = 0, kippz = 0) { return new THREE.Matrix4().compose(this.ort(u, v, y), new THREE.Quaternion().setFromEuler(new THREE.Euler(kipp, -WINKEL[this.e] - Math.PI / 2 + dreh, kippz, 'YXZ')), Array.isArray(g) ? new THREE.Vector3(...g) : new THREE.Vector3(g, g, g)); }
  netz(mat) { if (!this.sammel.has(mat)) this.sammel.set(mat, new Netz()); return this.sammel.get(mat); }
  // Fremde Geometrie (lokal gebaut, Unterkante y=0) hinstellen; alles mit demselben Material wird zu einem Mesh.
  form(geo, mat, u, v, y = 0, dreh = 0, g = 1, { schatten = null, kachel = 1, kipp = 0, kippz = 0 } = {}) { const c = geo.clone().applyMatrix4(this.matrix(u, v, y, dreh, g, kipp, kippz)); const b = HOEHE[this.e]; this.netz(mat).dazu(c, schatten ?? ((X, Y) => 0.6 + 0.4 * Math.min(1, (Y - b) * 1.6 + 0.15)), kachel); c.dispose(); }
  stelle(name, u, v, { y = 0, dreh = 0, g = 1, kipp = 0, kippz = 0, hindernis = 0 } = {}) { const m = this.modelle[name]; if (!m) return; this.form(m.g, m.mat, u, v, y, dreh, g, { kipp, kippz }); if (hindernis) this.welt.hindernisse[this.e].push({ u, v, r: hindernis }); }
  frei(obj, u, v, y = 0, dreh = 0, g = 1) { obj.applyMatrix4(this.matrix(u, v, y, dreh, g)); this.gr.add(obj); return obj; }
  fertig() { for (const [mat, n] of this.sammel) { if (n.leer) continue; const m = new THREE.Mesh(n.fertig(this.lampen), mat); m.castShadow = !mat.transparent; m.receiveShadow = true; m.matrixAutoUpdate = false; this.gr.add(m); } this.sammel.clear(); }
}
