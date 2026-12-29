// Prüftafel: zeigt jede Stufe einzeln im Kerzenlicht. Aufruf: node werkzeug/dingtafel.mjs <a|b|alle> <zielbild> [id,id,...]
import * as THREE from 'three';
import { STUFEN } from '../quelle/daten.js';
const q = new URLSearchParams(location.search);
const teile = { a: () => import('../quelle/dinge_a.js'), b: () => import('../quelle/dinge_b.js') };
const quellen = q.get('teil') === 'alle' ? ['a', 'b'] : [q.get('teil')];
const bauer = Object.assign({}, ...(await Promise.all(quellen.map(k => teile[k]()))).map(m => m.BAUER));
const ids = (q.get('ids') ? q.get('ids').split(',') : Object.keys(STUFEN)).filter(i => bauer[i]);
const sp = +(q.get('sp') || 8), g = +(q.get('g') || 230), ze = Math.ceil(ids.length / sp);
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
r.setSize(sp * g, ze * g); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.setScissorTest(true); r.shadowMap.enabled = true;
window.dreiecke = {}; window.fehler = [];
ids.forEach((id, i) => {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x1b2023);
  const k = new THREE.PointLight(0xffc48a, 0.42, 0, 2); k.position.set(-0.22, 0.24, 0.16); k.castShadow = true; k.shadow.mapSize.set(512, 512); k.shadow.camera.near = 0.02; k.shadow.camera.far = 2; k.shadow.bias = -0.002; s.add(k);
  s.add(new THREE.HemisphereLight(0x8fa6b4, 0x4a3c30, 1.1));
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.01, 48), new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: .8 })); b.position.y = -0.005; b.receiveShadow = true; s.add(b);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 5); cam.position.set(0, 0.24, 0.42); cam.lookAt(0, 0.062, 0);
  try { const o = bauer[id](); o.traverse(x => { if (x.isMesh) { x.castShadow = !x.material.transparent; x.receiveShadow = true; } }); s.add(o);
    o.userData.tick?.(1.3, 0.016, 0.5); let n = 0; o.traverse(x => { if (x.isMesh) n += (x.geometry.index ? x.geometry.index.count : x.geometry.attributes.position.count) / 3 * (x.count || 1); }); window.dreiecke[id] = Math.round(n);
    const bx = new THREE.Box3().setFromObject(o), sz = bx.getSize(new THREE.Vector3()); if (sz.x > 0.17 || sz.z > 0.17 || sz.y > 0.2 || bx.min.y < -0.004) window.fehler.push(id + ' Größe ' + sz.toArray().map(v => v.toFixed(3)) + ' unten ' + bx.min.y.toFixed(3)); }
  catch (e) { window.fehler.push(id + ': ' + e.message); }
  const x = (i % sp) * g, y = (ze - 1 - Math.floor(i / sp)) * g; r.setViewport(x, y, g, g); r.setScissor(x, y, g, g); r.render(s, cam);
});
const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;font:13px sans-serif;color:#dde'; ids.forEach((id, i) => { const e = document.createElement('span'); e.textContent = id; e.style.cssText = `position:absolute;left:${(i % sp) * g + 5}px;top:${Math.floor(i / sp) * g + 4}px`; d.append(e); }); document.body.append(d);
window.fertig = [sp * g, ze * g];
