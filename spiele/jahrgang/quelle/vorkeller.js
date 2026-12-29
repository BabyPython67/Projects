// Der Vorkeller: Regal mit Rohdingen, Speiseaufzug mit Glocke, Zettelbrett, Kellerbuch, Abstellbord unter dem Fenster.
import * as THREE from 'three';
import { Raumbau } from './ausstattung.js';
import { ausRaum, HOEHE } from './geo.js';
import { ROHDINGE, rohStufe, STUFEN } from './daten.js';
import { LEUTE } from './wuensche.js';
import { baueDing, raeumeWeg } from './tablett.js';

const PI = Math.PI;
// Brett mit Maserung der Länge nach, UV in Metern
export function brett(bu, h, tv) {
  const g = new THREE.BoxGeometry(bu, h, tv), uv = g.attributes.uv; const m = [[tv, h], [tv, h], [bu, tv], [bu, tv], [bu, h], [bu, h]];
  for (let f = 0; f < 6; f++) { const [a, b] = m[f], dreh = b > a; for (let k = 0; k < 4; k++) { const i = f * 4 + k, x = uv.getX(i) * a, y = uv.getY(i) * b; uv.setXY(i, (dreh ? y : x) * .6 + f * .13, (dreh ? x : y) * .6 + f * .21); } } return g;
}
const SCHRIFTEN = { olm: ['La Belle Aurore', 1.12], zwirn: ['Grenze', 1.0], kinder: ['Mansalva', 1.0], kalk: ['Kalam', .95], unten: ['Grenze Gotisch', .8] };
export function schriftart(von) { return SCHRIFTEN[von] || SCHRIFTEN.olm; }

export class Vorkeller {
  constructor(welt, modelle) {
    this.welt = welt; const r = this.r = new Raumbau(welt, modelle, 0), holz = welt.mats.holz, tex = welt.tex; this.dinge = {}; this.zeit = 0; this.fahrt = null;
    const k = (bu, h, tv, u, v, y, mat = holz, o = {}) => r.form(brett(bu, h, tv), mat, u, v, y + h / 2, o.dreh || 0, 1, { schatten: o.s ?? .9, kipp: o.kipp || 0, kippz: o.kippz || 0 });
    const eisen = this.eisen = new THREE.MeshStandardMaterial({ color: 0x2a2d2e, roughness: .6, metalness: .7 }), messing = this.messing = new THREE.MeshStandardMaterial({ color: 0xb98d42, roughness: .34, metalness: .92, emissive: 0x3a2408, emissiveIntensity: .5 });
    // ---- Regal der Rohdinge (von der Tür aus rechts, beim Blick zur Tür links) ----
    const ru = 2.44, v0 = 1.95, L = 3.7; for (const y of [.40, .92, 1.44]) k(.40, .045, L, ru, v0 + L / 2, y); for (let i = 0; i <= 3; i++) { const v = v0 + .04 + (L - .08) * i / 3; k(.06, 1.93, .07, ru - .17, v, 0, holz, { s: .8 }); k(.06, 1.93, .07, ru + .17, v, 0, holz, { s: .5 }); }
    k(.42, .05, L + .08, ru, v0 + L / 2, 1.90); k(.03, 1.5, L, ru + .2, v0 + L / 2, .40, holz, { s: .28 });
    this.slots = []; const spalten = 7, mitte = [3, 4, 2, 5, 1, 6, 0]; for (const y of [.965, 1.485, .445]) for (const s of mitte) this.slots.push({ v: v0 + .30 + (L - .6) * s / (spalten - 1), y });
    for (let v = v0 + .2; v < v0 + L; v += .4) welt.hindernisse[0].push({ u: ru, v, r: .22 });
    // ---- Speiseaufzug gegenüber ----
    const au = -2.52, av = 3.35; this.auf = { u: au, v: av }; const B = .92, T = .56; for (const s of [-1, 1]) k(T, 2.28, .07, au, av + s * B / 2, 0, holz, { s: .85 }); k(T + .06, .09, B + .16, au, av, 2.28); k(T, .09, B, au, av, .74); k(T - .04, .70, B - .05, au - .01, av, .02, holz, { s: .6 }); k(.03, 1.5, B, au - .24, av, .8, holz, { s: .14 }); k(T, .50, B, au, av, 1.78, holz, { s: .8 });
    k(.05, .07, B + .02, au + T / 2 + .01, av, 1.74); k(.09, .05, B + .1, au + T / 2 + .02, av, .80);
    for (const dv of [-.35, 0, .35]) welt.hindernisse[0].push({ u: au, v: av + dv, r: .3 });
    this.kabine = new THREE.Group(); const kp = this.kabine.position.copy(r.ort(au + .02, av, .84)); this.kabineY = kp.y; const kb = new THREE.Mesh(brett(.44, .03, .74), new THREE.MeshStandardMaterial({ map: tex.holz_f, roughness: .8 })); kb.position.y = -.005; kb.receiveShadow = true; this.kabine.add(kb); r.gr.add(this.kabine); this.platzAuf = kp.clone().add(new THREE.Vector3(0, .012, 0));
    const kg = brett(.03, .90, .82); kg.translate(0, -.45, 0); this.klappe = new THREE.Mesh(kg, new THREE.MeshStandardMaterial({ map: tex.holz_f, roughness: .8, color: 0xd8c4b0 })); this.klappe.position.copy(r.ort(au + T / 2 - .05, av, 1.76)); this.klappe.scale.y = .03; r.gr.add(this.klappe);
    const seil = new THREE.CylinderGeometry(.008, .008, 1.1, 6); for (const s of [-.3, .3]) { const m = new THREE.Mesh(seil, new THREE.MeshStandardMaterial({ color: 0x8a7350, roughness: 1 })); m.position.copy(r.ort(au + .02, av + s, 1.4)); r.gr.add(m); }
    this.glocke = new THREE.Group(); const gl = new THREE.LatheGeometry([[0, 0], [.022, -.004], [.04, -.03], [.046, -.07], [.056, -.105], [.078, -.13], [.076, -.135], [.05, -.108], [.04, -.07], [.03, -.03], [0, -.012]].map(p => new THREE.Vector2(...p)), 28); this.glocke.add(new THREE.Mesh(gl, messing)); const kl = new THREE.Mesh(new THREE.SphereGeometry(.014, 12, 8), messing); kl.position.y = -.128; this.glocke.add(kl); this.glocke.position.copy(r.ort(au + .38, av, 2.16)); r.gr.add(this.glocke); const arm = new THREE.Mesh(new THREE.TorusGeometry(.09, .009, 6, 18, PI), eisen); arm.position.copy(r.ort(au + .29, av, 2.165)); r.gr.add(arm);
    this.schwing = 0;
    // ---- Zettelbrett ----
    const zv = 4.95; this.zv = zv; k(.03, .86, 1.36, -2.72, zv, .98, holz, { s: .8 }); for (const y of [.95, 1.84]) k(.05, .05, 1.44, -2.70, zv, y); this.zettel = new THREE.Group(); r.gr.add(this.zettel);
    // ---- Pult mit Kellerbuch ----
    r.stelle('tisch', 1.72, 6.42, { g: [.72, 1.08, .82], hindernis: .5 }); r.stelle('kerzenhalter', 2.12, 6.5, { y: .8 }); r.stelle('buecher', 1.28, 6.55, { y: .8, dreh: .3, g: .9 }); r.stelle('hocker', 1.05, 5.95, { dreh: .6, hindernis: .2 });
    const leder = new THREE.MeshStandardMaterial({ color: 0x27406b, roughness: .62 }), seite = new THREE.MeshStandardMaterial({ color: 0xe9ecdf, roughness: .9 }); this.buch = new THREE.Group(); const decke = new THREE.Mesh(new THREE.BoxGeometry(.52, .018, .36), leder); decke.position.y = .009; this.buch.add(decke);
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(.245, .03, .33, 12, 1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const x = (p.getX(i) * s + .1225) / .245; p.setY(i, .012 + .022 * Math.max(0, Math.sin(Math.max(0, Math.min(1, x * 1.15)) * PI)) ** .7 * (1 - x * .4)); } g.computeVertexNormals(); const m = new THREE.Mesh(g, seite); m.position.set(s * .125, .033, 0); this.buch.add(m); }
    const lz = document.createElement('canvas'); lz.width = 512; lz.height = 340; const c = lz.getContext('2d'); c.fillStyle = '#e9ecdf'; c.fillRect(0, 0, 512, 340); c.strokeStyle = 'rgba(39,64,107,.75)'; c.lineWidth = 2.4; for (const s of [0, 1]) for (let i = 0; i < 10; i++) { c.beginPath(); let x = 30 + s * 256; const y = 44 + i * 28; c.moveTo(x, y); while (x < 210 + s * 256 - (i % 4) * 22) { x += 5; c.lineTo(x, y + Math.sin(x * 1.7 + i * 9) * 4 * Math.sin(x * .31)); } c.stroke(); } const lt = new THREE.CanvasTexture(lz); lt.colorSpace = THREE.SRGBColorSpace; const bl = new THREE.Mesh(new THREE.PlaneGeometry(.47, .31), new THREE.MeshStandardMaterial({ map: lt, transparent: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 })); bl.rotation.x = -PI / 2; bl.position.y = .062; this.buch.add(bl); this.buch.traverse(o => { o.castShadow = o.receiveShadow = true; });
    r.frei(this.buch, 1.7, 6.30, .805, .12); this.buchOrt = r.ort(1.7, 6.3, .85);
    // ---- Fenster mit Abstellbord ----
    const fu = -.35, fy = 2.02; const rahmen = (bu, h, u, y) => k(bu, h, .12, u, 6.93, y, holz, { s: .7 }); rahmen(1.30, .09, fu, fy - .06); rahmen(1.30, .09, fu, fy + .78); for (const s of [-.62, 0, .62]) rahmen(s ? .09 : .05, .84, fu + s, fy);
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .8), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vU; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec2 p=vU; vec3 c=mix(vec3(.62,.80,.86),vec3(1.05,1.10,1.02),p.y); float b=0.; for(int i=0;i<9;i++){ float x=float(i)/8.+.05*sin(float(i)*7.); float w=.012+.01*h(vec2(float(i),3.)); float H=.30+.35*h(vec2(float(i),1.)); float q=p.x-x-.10*sin(p.y*4.+float(i))*p.y; b=max(b,smoothstep(w,w*.3,abs(q)*(.35+p.y/H))*step(p.y,H)); } c=mix(c,vec3(.10,.17,.10),b*.92); c*=.78+.22*n(p*vec2(9.,6.)); float r=smoothstep(.0,.10,min(min(p.x,1.-p.x),min(p.y,1.-p.y))+.05*n(p*14.)); c*=mix(.45,1.,r); gl_FragColor=vec4(c*.95,1.); }` })); r.frei(fm, fu, 6.965, fy + .40, 0);
    const st = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform float uT; void main(){ float s=.6+.4*sin(vU.x*23.+uT*.21)*sin(vU.x*9.-uT*.13); float a=smoothstep(0.,.18,vU.x)*smoothstep(1.,.82,vU.x)*pow(vU.y,1.5)*smoothstep(1.,.96,vU.y); gl_FragColor=vec4(vec3(.62,.82,.92)*a*s*.11,1.); }' }); this.strahl = st;
    for (let i = 0; i < 4; i++) { const g = new THREE.BufferGeometry(); const o = i * .19; const a = r.ort(fu - .55, 6.9, fy + .1 + o), b = r.ort(fu + .55, 6.9, fy + .1 + o), d = r.ort(fu + 1.05, 3.6 + o, 0), e = r.ort(fu - .35, 3.6 + o, 0); g.setAttribute('position', new THREE.Float32BufferAttribute([...e.toArray(), ...d.toArray(), ...b.toArray(), ...a.toArray()], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const m = new THREE.Mesh(g, st); m.frustumCulled = false; r.gr.add(m); }
    k(2.62, .055, .40, -.72, 6.74, .90); for (const s of [-1.1, 0, 1.1]) k(.05, .22, .3, -.72 + s, 6.8, .69, holz, { s: .5 }); for (let i = 0; i < 5; i++) welt.plaetze['0.' + i] = r.ort(-.72 + (i - 2) * .5, 6.72, .957); for (const u of [-1.7, -.9, -.1]) welt.hindernisse[0].push({ u, v: 6.75, r: .25 });
    // ---- Eimer für Misslungenes, Deko ----
    r.stelle('eimer', -2.22, 6.2, { g: 1.1, hindernis: .22 }); this.eimerOrt = r.ort(-2.22, 6.2, .3); r.stelle('faesser', -2.02, 1.72, { dreh: PI / 2 + .1, g: .82, hindernis: .55 }); r.stelle('kiste', 1.95, 1.42, { dreh: .1, g: .9, hindernis: .3 }); r.stelle('korb', 1.9, 1.4, { y: .32, dreh: .8 }); r.stelle('topf', -1.35, 1.28, { g: 1.2, hindernis: .15 }); r.stelle('leiter', -1.05, 1.2, { dreh: .1, g: 1.35, kipp: .12 }); r.stelle('kiste', -2.35, 2.55, { dreh: PI / 2, g: .8 });
    // Laterne am Gewölbe
    const la = r.ort(0, 3.2, 0); r.stelle('laterne', 0, 3.2, { y: 2.12, g: .9 }); const kette = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1.2, 5), eisen); kette.position.set(la.x, HOEHE[0] + 3.16, la.z); r.gr.add(kette); this.laternenschein = [welt.schein(la.x, 2.32, la.z, 0xffb35e, 1.5, .55, r.gr), welt.schein(la.x, 2.32, la.z, 0xffe0ae, .28, .95, r.gr)];
    r.fertig();
    // Trefferkörper (unsichtbar)
    const t = (bu, h, tv, u, v, y, tipp) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bu, h, tv), UNSICHTBAR); r.frei(m, u, v, y); m.userData.tipp = tipp; welt.tippbar.push(m); return m; };
    t(.7, 1.6, 1.0, au, av, 1.5, { art: 'aufzug' }); t(.7, .4, .5, 1.7, 6.3, .95, { art: 'buch' }); t(.55, .7, .55, -2.22, 6.2, .35, { art: 'eimer' }); t(.12, 1.0, 1.4, -2.68, zv, 1.42, { art: 'brett' });
    for (let i = 0; i < ROHDINGE.length; i++) { const s = this.slots[i]; this.slots[i].tipp = t(.46, .46, .48, ru - .02, s.v, s.y + .2, { art: 'roh', roh: ROHDINGE[i], i }); }
    this.schilder = {}; this.ru = ru; this.aufOrt = r.ort(au + .3, av, 1.15); this.brettOrt = r.ort(-2.65, zv, 1.42);
  }
  rohOrt(roh) { const s = this.slots[ROHDINGE.indexOf(roh)]; return this.r.ort(this.ru - .04, s.v, s.y); }
  schild(text) { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#e4e8da'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#27406b'; x.lineWidth = 5; x.strokeRect(9, 9, 238, 78); x.lineWidth = 1.6; x.strokeRect(17, 17, 222, 62); x.fillStyle = '#22314e'; x.textAlign = 'center'; x.textBaseline = 'middle'; let g = 44; do { x.font = `600 ${g}px Grenze, serif`; g -= 2; } while (x.measureText(text).width > 206 && g > 14); x.fillText(text, 128, 51); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  zeigeRoh(liste) { for (const roh of liste) { if (this.dinge[roh]) continue; const s = this.slots[ROHDINGE.indexOf(roh)]; const g = baueDing(rohStufe(roh)); this.r.frei(g, this.ru - .04, s.v, s.y, -PI / 2 + .25 * Math.sin(s.v * 9), 1.7); this.dinge[roh] = g; const n = STUFEN[rohStufe(roh)].n; const m = new THREE.Mesh(new THREE.PlaneGeometry(.26, .0975), new THREE.MeshStandardMaterial({ map: this.schild(n), roughness: .9 })); this.r.frei(m, this.ru - .206, s.v, s.y - .045, -PI / 2); this.schilder[roh] = m; } }
  // Zettel am Brett: echte kleine Blätter mit der Handschrift der Leute
  zeigeZettel(wuensche) {
    for (const z of [...this.zettel.children]) { z.material.map.dispose(); z.material.dispose(); z.geometry.dispose(); this.zettel.remove(z); }
    wuensche.slice(0, 6).forEach((w, i) => { const c = document.createElement('canvas'); c.width = 320; c.height = 260; const x = c.getContext('2d'); const f = { olm: '#e9ecdf', zwirn: '#dfe3e8', kinder: '#f0e3a8', kalk: '#dbe6dc', unten: '#d9b36a' }[w.von]; x.fillStyle = f; x.fillRect(0, 0, 320, 260); const [fam, sk] = schriftart(w.von); x.fillStyle = '#22314e'; const gr = 25 * sk; x.font = `${gr}px "${fam}"`; let zeile = '', y = 44; for (const wort of w.text.split(' ')) { if (x.measureText(zeile + wort).width > 270) { x.fillText(zeile, 24, y); y += gr * 1.22; zeile = ''; if (y > 212) break; } zeile += wort + ' '; } if (y <= 212) x.fillText(zeile, 24, y); x.fillText(LEUTE[w.von].name, 150, 244);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(.38, .31), new THREE.MeshStandardMaterial({ map: t, roughness: .92, side: THREE.DoubleSide })); const sp = i % 3, ze = Math.floor(i / 3); this.zettel.add(m); m.applyMatrix4(this.r.matrix(-2.692 + i * .001, this.zv + [0, .43, -.43][sp], 1.62 - ze * .38, PI / 2, 1)); m.rotateZ(.09 * Math.sin(i * 5 + w.text.length)); m.castShadow = m.receiveShadow = true; });
  }
  klingle() { this.schwing = 1; }
  fahre(ding, fertig) { this.fahrt = { t: 0, ding, fertig }; if (ding) { ding.position.set(0, .012, 0); ding.scale.setScalar(1.7); this.kabine.add(ding); } }
  tick(dt, zeit) {
    this.zeit = zeit; this.strahl.uniforms.uT.value = zeit; const fl = .9 + .1 * Math.sin(zeit * 8.1) * Math.sin(zeit * 5.7); this.laternenschein[0].material.opacity = .5 * fl; this.laternenschein[1].material.opacity = .9 * fl;
    this.schwing = Math.max(0, this.schwing - dt * .42); this.glocke.rotation.x = Math.sin(zeit * 17) * .5 * this.schwing * this.schwing; for (const r in this.dinge) this.dinge[r].userData.tick?.(zeit, dt, 0);
    const f = this.fahrt; if (!f) return; f.t += dt; const g = (a, b) => { const x = Math.max(0, Math.min(1, (f.t - a) / (b - a))); return x * x * (3 - 2 * x); };
    this.klappe.scale.y = .03 + .97 * (g(.45, .95) - g(2.7, 3.2)); this.kabine.position.y = this.kabineY + (f.t < 2 ? g(.95, 2.0) * 1.1 : 0) + (f.t >= 2 ? (1 - g(2.0, 2.7)) * 1.1 : 0);
    if (f.t > 2 && f.ding) { raeumeWeg(f.ding); f.ding = null; } if (f.t > 2.1 && f.fertig) { f.fertig(); f.fertig = null; } if (f.t > 3.3) this.fahrt = null;
  }
}
export const UNSICHTBAR = new THREE.MeshBasicMaterial({ visible: false });
