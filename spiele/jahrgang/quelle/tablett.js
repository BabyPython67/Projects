// Das Tablett: Kerze links, zwei Plätze, dazu später das Glas. Eigene Szene, damit es nie in Wänden steckt.
import * as THREE from 'three';
import { stoff, glas, beule } from './stoff.js';
import { STUFEN } from './daten.js';
import { KERZEN } from './regeln.js';
import { BAUER as A } from './dinge_a.js'; import { BAUER as B } from './dinge_b.js';
const BAUER = { ...A, ...B };

// Vier Weinflaschen, die man ohne Etikett auseinanderhält: der junge und der alte Wein haben ihr Papieretikett, der große Jahrgang Wachs und Gold, Essig steckt im Korb.
function zeichne(id, g) {
  if (!['grosswein', 'essig'].includes(id)) return; const k = new THREE.Box3().setFromObject(g), H = k.max.y - k.min.y, r = Math.min(k.max.x - k.min.x, k.max.z - k.min.z) / 2, x = (k.max.x + k.min.x) / 2, z = (k.max.z + k.min.z) / 2; const M = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .75, ...o }); const plus = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, k.min.y + y, z); g.add(m); };
  if (id === 'grosswein') { plus(new THREE.SphereGeometry(r * .52, 18, 12).scale(1, 1.5, 1), M(0xa32236, { roughness: .35 }), H * .95); plus(new THREE.CylinderGeometry(r * 1.04, r * 1.04, H * .28, 28, 1, true), M(0x27406b, { side: THREE.DoubleSide }), H * .30); for (const y of [.17, .43]) plus(new THREE.TorusGeometry(r * 1.04, r * .06, 8, 32).rotateX(Math.PI / 2), M(0xe2a93c, { metalness: .6, roughness: .3, emissive: 0x4a2c06 }), H * y); }
  if (id === 'essig') for (let i = 0; i < 8; i++) plus(new THREE.TorusGeometry(r * 1.06, r * .13, 8, 28).rotateX(Math.PI / 2), M(i % 2 ? 0xb98a4a : 0x9a6f38, { roughness: 1 }), H * (.03 + i * .062));
}
// Vorrat: Weggeräumtes wird aufgehoben und wiederverwendet, statt es jedes Mal neu zu bauen.
const LAGER = new Map(); let gelagert = 0;
export const imLager = id => LAGER.get(id)?.length || 0;
export function baueDing(id) { const l = LAGER.get(id); if (!l?.length) return baueNeu(id); const g = l.pop(); gelagert--; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); g.visible = true; for (const k of ['auf', 'gr']) delete g.userData[k]; return g; }
function baueNeu(id) {
  let g; try { g = BAUER[id]?.(); } catch (e) { console.warn('Ding', id, e); }
  if (!g) { g = new THREE.Group(); const m = new THREE.Mesh(beule(new THREE.SphereGeometry(.045, 24, 18), .006, 40, id.length), stoff({ farbe: 0x8a8378, farbe2: 0x5d574c })); m.position.y = .042; g.add(m); }
  zeichne(id, g);
  g.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } }); g.userData.id = id; g.userData.vorrat = true; return g;
}
export function raeumeWeg(o) { o.parent?.remove(o); if (o.userData.vorrat) { const id = o.userData.id, l = LAGER.get(id) || []; if (l.length < 2 && gelagert < 130) { if (!l.includes(o)) { l.push(o); gelagert++; } LAGER.set(id, l); return; } } o.traverse(x => { if (x.isMesh || x.isPoints) { x.geometry?.dispose(); (Array.isArray(x.material) ? x.material : [x.material]).forEach(m => m?.dispose()); } }); }

const sichtbar = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
export class Tablett {
  constructor() {
    this.szene = new THREE.Scene(); this.kamera = new THREE.PerspectiveCamera(50, 1, 0.02, 4); this.halt = new THREE.Group(); this.szene.add(this.halt);
    const holz = stoff({ farbe: 0x7d5330, farbe2: 0x4a2c17, korn: 26, menge: .5, maserung: 0, relief: .35, rau: .62 }); holz.userData.u.jQ.value.x = 0;
    const brett = new THREE.Shape(); const rr = (s, b, t, r) => { s.moveTo(-b + r, -t); s.lineTo(b - r, -t); s.quadraticCurveTo(b, -t, b, -t + r); s.lineTo(b, t - r); s.quadraticCurveTo(b, t, b - r, t); s.lineTo(-b + r, t); s.quadraticCurveTo(-b, t, -b, t - r); s.lineTo(-b, -t + r); s.quadraticCurveTo(-b, -t, -b + r, -t); };
    rr(brett, .315, .115, .05); const bg = new THREE.ExtrudeGeometry(brett, { depth: .012, bevelEnabled: true, bevelSize: .004, bevelThickness: .003, bevelSegments: 2, curveSegments: 8 }); bg.rotateX(-Math.PI / 2); bg.translate(0, -.015, 0); this.halt.add(new THREE.Mesh(bg, holz));
    const rand = new THREE.Shape(); rr(rand, .323, .123, .055); const loch = new THREE.Path(); rr(loch, .307, .107, .044); rand.holes.push(loch); const rg = new THREE.ExtrudeGeometry(rand, { depth: .024, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2, curveSegments: 8 }); rg.rotateX(-Math.PI / 2); rg.translate(0, -.012, 0); this.halt.add(new THREE.Mesh(rg, stoff({ farbe: 0x6b4426, farbe2: 0x3f2512, korn: 30, relief: .3, rau: .55 })));
    // Messinggriffe
    for (const s of [-1, 1]) { const g = new THREE.Mesh(new THREE.TorusGeometry(.036, .006, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0xb58a42, metalness: .9, roughness: .36 })); g.rotation.set(Math.PI / 2, 0, s * -Math.PI / 2); g.position.set(s * .322, .004, 0); this.halt.add(g); }
    // Kerze
    this.kerze = new THREE.Group(); this.kerze.position.set(-.245, 0, .015); this.halt.add(this.kerze); const messing = new THREE.MeshStandardMaterial({ color: 0xc0944a, metalness: .92, roughness: .32 });
    const teller = new THREE.LatheGeometry([[0, .002], [.042, .002], [.05, .006], [.053, .013], [.050, .012], [.043, .007], [.02, .007], [.018, .02], [.0215, .023], [.0215, .03], [.017, .03]].map(p => new THREE.Vector2(...p)), 32); this.kerze.add(new THREE.Mesh(teller, messing));
    this.wachsMat = new THREE.MeshStandardMaterial({ color: 0xf0dfb8, roughness: .5, emissive: 0xff8a30, emissiveIntensity: .32 }); const wg = beule(new THREE.CylinderGeometry(.0155, .0168, 1, 20, 12), .0009, 60, 2); wg.translate(0, .5, 0); this.wachs = new THREE.Mesh(wg, this.wachsMat); this.wachs.position.y = .02; this.kerze.add(this.wachs);
    this.docht = new THREE.Mesh(new THREE.CylinderGeometry(.0012, .0014, .012, 6), new THREE.MeshBasicMaterial({ color: 0x1a0f08 })); this.kerze.add(this.docht);
    this.flamme = new THREE.Mesh(new THREE.PlaneGeometry(.05, .085), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uW: { value: 0 }, uN: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main(){ vU=uv; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy; gl_Position=projectionMatrix*p; }',
      fragmentShader: `varying vec2 vU; uniform float uT,uW,uN; void main(){ vec2 p=vec2((vU.x-.5)*2.,vU.y); float b=p.y; p.x+=sin(uT*9.+b*5.)*.07*b*(1.+uW*2.)+uN*b*b*.9; float w=.30*sqrt(max(0.,b-.06))*pow(max(0.,1.-b/(.90+.06*sin(uT*13.))),.75)*1.9; float f=smoothstep(w,w*.25,abs(p.x)); vec3 c=mix(vec3(1.,.42,.08),vec3(1.,.86,.52),f*smoothstep(.0,.5,b)); c=mix(vec3(.2,.35,1.),c,smoothstep(.04,.22,b)); float h=exp(-dot(p-vec2(0.,.38),p-vec2(0.,.38))*5.5)*.22; gl_FragColor=vec4(c*f*1.5+vec3(1.,.5,.15)*h,1.); }` })); this.kerze.add(this.flamme);
    this.licht = new THREE.PointLight(0xffa552, .3, 0, 2); this.kerze.add(this.licht); this.licht.castShadow = false;
    this.umlicht = new THREE.HemisphereLight(0x8fa6b4, 0x4a3420, 1); this.szene.add(this.umlicht);
    // Glas auf Platz 3
    this.glasding = new THREE.Group(); const gg = new THREE.LatheGeometry([[0, .002], [.052, .002], [.058, .01], [.058, .125], [.05, .14], [.05, .152], [.054, .154], [.054, .162], [.049, .162]].map(p => new THREE.Vector2(...p)), 36); this.glasmat = glas(0xe8b04a, .20); this.glasding.add(new THREE.Mesh(gg, this.glasmat)); const honig = new THREE.Mesh(new THREE.CylinderGeometry(.0545, .054, .026, 32), new THREE.MeshStandardMaterial({ color: 0xe09a24, roughness: .15, transparent: true, opacity: .82, emissive: 0x7a3c00, emissiveIntensity: .5 })); honig.position.y = .017; this.honig = honig; this.glasding.add(honig); this.glasding.visible = false; this.halt.add(this.glasding);
    this.dinge = [null, null, null]; this.staub = []; this.schwung = new THREE.Vector3(); this.vor = { b: 0, n: 0 }; this.hub = 0; this.wahlring = new THREE.Mesh(new THREE.TorusGeometry(.062, .0022, 6, 48), new THREE.MeshBasicMaterial({ color: 0xffd493, transparent: true, opacity: 0 })); this.wahlring.rotation.x = Math.PI / 2; this.wahlring.position.y = .003; this.halt.add(this.wahlring);
    this.staubGeo = new THREE.SphereGeometry(.004, 6, 5); this.pos = [new THREE.Vector3(-.10, 0, .0), new THREE.Vector3(.055, 0, .0), new THREE.Vector3(.215, 0, .0)]; this.basis = new THREE.Vector3(0, -.2, -.62);
  }
  // Echtes Holz und etwas, das sich im Metall spiegeln kann: links die Kerze, oben kühles Licht aus dem Schacht, sonst dunkle Mauer
  kleide(tex, r) {
    const t = n => { const x = tex[n].clone(); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(2.1, 2.1); x.offset.set(.13, .31); x.needsUpdate = true; return x; }; const f = t('holz_f'), n = t('holz_n'); this.halt.children[0].material = new THREE.MeshStandardMaterial({ map: f, normalMap: n, normalScale: new THREE.Vector2(.7, .7), color: 0xc09a78, roughness: .58 }); this.halt.children[1].material = new THREE.MeshStandardMaterial({ map: f, normalMap: n, normalScale: new THREE.Vector2(.5, .5), color: 0x8f6a4a, roughness: .5 });
    const s = new THREE.Scene(), kiste = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vP; void main(){ vec3 d=normalize(vP); float st=.5+.5*sin(d.y*17.)*sin(atan(d.z,d.x)*9.); vec3 c=mix(vec3(.10,.055,.03),vec3(.26,.17,.10),smoothstep(-.4,.6,d.y))*(.7+.5*st); c+=vec3(.42,.62,.78)*1.5*pow(max(0.,dot(d,normalize(vec3(.35,.9,-.35)))),9.); c+=vec3(1.,.62,.28)*5.*pow(max(0.,dot(d,normalize(vec3(-.8,.45,.1)))),14.); gl_FragColor=vec4(c,1.); }' })); s.add(kiste); const p = new THREE.PMREMGenerator(r); this.szene.environment = p.fromScene(s, .03).texture; this.szene.environmentIntensity = .55; p.dispose(); kiste.geometry.dispose(); kiste.material.dispose();
  }
  vergolde() { if (this.golden) return; this.golden = true; const g = new THREE.MeshStandardMaterial({ color: 0xf0b95a, metalness: 1, roughness: .33, normalMap: this.halt.children[1].material.normalMap, normalScale: new THREE.Vector2(.12, .12), envMapIntensity: 2.1 }); this.halt.children[1].material = g; const b = g.clone(); b.color.setHex(0xb98744); b.roughness = .5; this.halt.children[0].material = b; }
  groesse(b, h) { // Tablett füllt unten die Mitte, im Hochformat näher und kleiner
    const a = b / h; this.kamera.aspect = a; const f = a < 1 ? 58 : 46; this.kamera.fov = f; this.kamera.updateProjectionMatrix(); const halb = Math.tan(f * Math.PI / 360); const breite = a < 1 ? 0.90 : Math.min(0.62, 0.40 + 0.20 / a * .8); const d = .335 / (halb * a * breite); this.d = Math.max(a < 1 ? .62 : .66, d); this.basis.set(0, -halb * this.d * (a < 1 ? .66 : h < 480 ? .60 : .80), -this.d); this.neig = a < 1 ? .50 : .34;
  }
  setze(i, id, stumm) { const alt = this.dinge[i]; if (alt?.userData.id === id) return; if (alt) { raeumeWeg(alt); this.dinge[i] = null; } if (id) { const g = baueDing(id); g.position.copy(this.pos[i]); g.userData.auf = stumm ? 1 : 0; this.halt.add(g); this.dinge[i] = g; } }
  verwandle(i) { // kleine Staubwolke an der Stelle
    if (this.staub.length > 60) return; for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(this.staubGeo, new THREE.MeshBasicMaterial({ color: 0xffdca8, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); const a = k / 12 * 6.28 + Math.random(); m.position.copy(this.pos[i]).add(new THREE.Vector3(Math.cos(a) * .045, .02 + Math.random() * .08, Math.sin(a) * .045)); m.userData = { v: new THREE.Vector3(Math.cos(a) * .10, .10 + Math.random() * .12, Math.sin(a) * .10), t: 1 }; this.halt.add(m); this.staub.push(m); } }
  tick(dt, zeit, sp, stand, tempo) {
    const db = Math.atan2(Math.sin(sp.blick - this.vor.b), Math.cos(sp.blick - this.vor.b)), dn = sp.nick - this.vor.n; this.vor.b = sp.blick; this.vor.n = sp.nick; const k = Math.min(1, dt * 9);
    this.schwung.x += (THREE.MathUtils.clamp(-db / Math.max(dt, .001) * .02, -.05, .05) - this.schwung.x) * k; this.schwung.y += (THREE.MathUtils.clamp(-dn / Math.max(dt, .001) * .012, -.03, .03) - this.schwung.y) * k; const w = sp.wippHub || 0;
    this.hub += ((this.versteckt ? -.5 : -.045 * (this.senke || 0)) - this.hub) * Math.min(1, dt * 5); this.halt.position.set(this.basis.x + this.schwung.x * .5 + (sp.wippSeit || 0) * .5, this.basis.y + w * .32 + this.schwung.y + this.hub, this.basis.z); this.halt.rotation.set(this.neig + this.schwung.y * .6, this.schwung.x * .8, this.schwung.x * -.9 + (sp.wippSeit || 0) * .5);
    const l = .018 + .105 * stand.kerze; this.wachs.scale.y = l; this.docht.position.y = .02 + l + .005; this.flamme.position.y = .02 + l + .042; const an = stand.kerze > 0.002 ? 1 : 0; const fl = 1 + .06 * Math.sin(zeit * 11.3) * Math.sin(zeit * 7.7) + tempo * .16 * Math.sin(zeit * 31) * Math.sin(zeit * 23.1); this.flacker = fl * (stand.kerze < .14 ? .72 + .28 * Math.sin(zeit * 17) * Math.sin(zeit * 5.1) : 1);
    this.flamme.visible = !!an; this.flamme.scale.setScalar(fl); const u = this.flamme.material.uniforms; u.uT.value = zeit; u.uW.value = tempo; u.uN.value = this.schwung.x * 9; this.licht.position.set(.02, .02 + l + .055, .05); this.licht.intensity = an * .20 * this.flacker; const kf = KERZEN[stand.kerzenart].farbe; this.licht.color.setHex(kf);
    this.glasding.visible = !!stand.glas; this.glasding.position.copy(this.pos[2]); if (stand.glas === 'salz') { this.glasmat.color.setHex(0xf0d8dc); this.honig.material.color.setHex(0xf6e6e6); this.honig.material.emissive.setHex(0x553a3c); }
    for (let i = 0; i < 3; i++) { const d = this.dinge[i]; if (!d) continue; d.userData.auf = Math.min(1, d.userData.auf + dt * 4.5); const a = d.userData.auf, s = 1 + .22 * Math.sin(a * Math.PI) * (1 - a); const g = i === 2 && stand.glas ? .74 : 1; d.scale.set(s * g * (a < 1 ? .7 + .3 * a : 1), s * g * (a < 1 ? .5 + .5 * a : 1), s * g * (a < 1 ? .7 + .3 * a : 1)); d.position.y = i === 2 && stand.glas ? .012 : 0; d.userData.tick?.(zeit, dt, tempo); }
    for (let i = this.staub.length - 1; i >= 0; i--) { const m = this.staub[i]; m.userData.t -= dt * 1.7; m.position.addScaledVector(m.userData.v, dt); m.userData.v.multiplyScalar(1 - dt * 2.4); m.material.opacity = Math.max(0, m.userData.t) * .8; if (m.userData.t <= 0) { this.halt.remove(m); m.material.dispose(); this.staub.splice(i, 1); } }
    this.wahlring.material.opacity += ((this.ringAn ? .55 + .2 * Math.sin(zeit * 3) : 0) - this.wahlring.material.opacity) * k; if (this.gewaehlt != null) this.wahlring.position.x = this.pos[this.gewaehlt].x;
  }
  bildort(i, b, h, v = new THREE.Vector3()) { v.copy(this.pos[i]); v.z += .085; v.y -= .012; this.halt.updateMatrixWorld(); v.applyMatrix4(this.halt.matrixWorld).project(this.kamera); return { x: (v.x * .5 + .5) * b, y: (.5 - v.y * .5) * b * 0 + (.5 - v.y * .5) * h }; }
  // Was liegt an dieser Bildstelle? Platz 0 bis 2, -1 für Brett oder Kerze, null daneben. So geht kein Tipp durch Tablett und Gefäße hindurch.
  griff(x, y) {
    const s = this.strahl ||= new THREE.Raycaster(); if (this.versteckt) return null; this.halt.updateMatrixWorld(); s.setFromCamera((this.zeiger ||= new THREE.Vector2()).set(x, y), this.kamera); const l = s.intersectObject(this.halt, true).filter(t => t.object.isMesh && t.object !== this.wahlring && t.object !== this.flamme && !this.staub.includes(t.object) && sichtbar(t.object)); if (!l.length) return null;
    for (const t of l) for (let o = t.object; o && o !== this.halt; o = o.parent) { const i = this.dinge.indexOf(o); if (i >= 0) return i; if (o === this.glasding) return 2; if (o === this.kerze) return -1; }
    const p = this.halt.worldToLocal(l[0].point.clone()); let b = -1, d = .075; this.pos.forEach((q, i) => { const a = Math.abs(q.x - p.x); if (a < d && (i < 2 || this.glasding.visible)) { d = a; b = i; } }); return b;
  }
  kerzeWelt(kamera, ziel) { return ziel.set(-.14, -.05, -.24).applyQuaternion(kamera.quaternion).add(kamera.position); }
}
export { STUFEN };
