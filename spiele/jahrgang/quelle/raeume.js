// Räume 1 bis 7: jede Kammer ein kleines Bühnenbild mit eigenem Klima. Alles Feste wird je Material zu einem Mesh.
// Formen entstehen in Raumkoordinaten: x = u, y = Höhe, z = −v; dadurch lassen sie sich ohne Drehung einsetzen.
import * as THREE from 'three';
import { Raumbau } from './ausstattung.js';
import { Netz, wandstoff, WELT } from './bau.js';
import { RAUM, HOEHE, GANG } from './geo.js';
import { wuerfel, beule } from './stoff.js';

const WELTZEIT = WELT.uZeit, PI = Math.PI, V = (u, y, v) => new THREE.Vector3(u, y, -v), zw = (w, a, b) => a + (b - a) * w();
const F = (c, k = 1) => { const f = new THREE.Color(c); return [f.r * k, f.g * k, f.b * k]; };

// Netz mit eigener Farbe je Teil: viele bunte Dinge, ein Zeichenaufruf.
class Buntnetz extends Netz {
  constructor() { super(); this.f = []; this.ton = [1, 1, 1]; }
  auf() { const n = this.p.length / 3; while (this.f.length < n * 3) this.f.push(...this.ton); return this; }
  dazu(...a) { super.dazu(...a); return this.auf(); }
  flaeche(...a) { super.flaeche(...a); return this.auf(); }
  fertig(l) { const g = super.fertig(l), c = g.attributes.color.array; for (let i = 0; i < c.length; i++) c[i] *= this.f[i]; return g; }
}
// Eigene Shaderzeilen in wandstoff: flaeche ändert Farbe und Rauheit, leucht das Eigenlicht. vW ist der Weltort.
function mit(m, name, { kopf = '', flaeche = '', leucht = '', durch = false, doppel = false } = {}) {
  const alt = m.onBeforeCompile; m.defines['Z_' + name] = 1; if (durch) { m.transparent = true; m.depthWrite = false; } if (doppel) m.side = THREE.DoubleSide;
  m.onBeforeCompile = s => { alt(s); s.fragmentShader = s.fragmentShader.replace('float ebene(float y)', kopf + '\nfloat ebene(float y)').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + flaeche).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat rd=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),2.6);\n' + leucht); };
  return m;
}
// ---------- Formen ----------
function brett(x, y, z, w = Math.random) { // Unterkante y=0, Maserung längs der langen Seite
  const g = new THREE.BoxGeometry(x, y, z); g.translate(0, y / 2, 0); const p = g.attributes.position, n = g.attributes.normal, q = g.attributes.uv, m = [x, y, z], a = w(), b = Math.floor(w() * 13) / 13;
  for (let i = 0; i < p.count; i++) { const k = Math.abs(n.getX(i)) > .5 ? [1, 2] : Math.abs(n.getY(i)) > .5 ? [0, 2] : [0, 1]; if (m[k[0]] < m[k[1]]) k.reverse(); const c = [p.getX(i), p.getY(i), p.getZ(i)]; q.setXY(i, c[k[0]] / 1.7 + a, c[k[1]] / 1.7 + b + .035); } return g;
}
const dreh = (pkt, seg = 12) => new THREE.LatheGeometry(pkt.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg);
function rohr(pkt, r0, r1 = r0, nl = 12, nr = 6, knorr = 0) { // Schlauch, der sich verjüngt
  const k = new THREE.CatmullRomCurve3(pkt.map(p => p.isVector3 ? p : V(...p))), g = new THREE.TubeGeometry(k, nl, 1, nr, false), p = g.attributes.position, c = new THREE.Vector3(), L = k.getLength();
  for (let i = 0; i <= nl; i++) { k.getPointAt(i / nl, c); const r = (r0 + (r1 - r0) * i / nl) * (1 + knorr * Math.sin(i * 2.4 + r0 * 90)); for (let j = 0; j <= nr; j++) { const q = i * (nr + 1) + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * r, c.y + (p.getY(q) - c.y) * r, c.z + (p.getZ(q) - c.z) * r); g.attributes.uv.setXY(q, i / nl * L * .8, j / nr * .25); } } return g;
}
const glatt = (pkt, n) => new THREE.CatmullRomCurve3(pkt.map(([a, b]) => new THREE.Vector3(a, b, 0)), false, 'centripetal').getPoints(n).map(q => [q.x, q.y]);
const kugel = (r, a = 7, b = 5) => new THREE.SphereGeometry(r, a, b);
function laken(fn, ns, nt, um = false) { if (um) { const f = fn; fn = (s, t) => f(1 - s, t); } // freie Fläche fn(s,t) → [x,y,z]
  const g = new THREE.PlaneGeometry(1, 1, ns, nt), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = fn(p.getX(i) + .5, .5 - p.getY(i)); p.setXYZ(i, ...q); } g.computeVertexNormals(); return g;
}
function halme(n, w, fn) { // viele schmale Blätter: fn(i) → [fuß, spitze, breite, quer]
  const P = [], N = [], U = [], I = []; for (let i = 0; i < n; i++) { const [a, b, br, q] = fn(i); const d = b.clone().sub(a), s = (q || new THREE.Vector3(w() - .5, 0, w() - .5)).clone().cross(d).normalize().multiplyScalar(br), k = d.clone().cross(s).normalize(); if (k.y < 0) k.negate(); const o = P.length / 3, m = a.clone().lerp(b, .45);
    for (const x of [a, m.clone().add(s), b, m.clone().sub(s)]) { P.push(x.x, x.y, x.z); N.push(k.x, k.y, k.z); U.push(0, 0); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
// ---------- Raum mit Kurzbefehlen ----------
class Kammer extends Raumbau {
  constructor(welt, modelle, e) { super(welt, modelle, e); const m = RAUM[e]; this.b = m.b; this.l = m.l; this.k = m.k; this.hb = m.b / 2; this.rise = this.hb * .66; this.w = wuerfel(1000 + e * 77); }
  farbnetz(mat) { let n = this.sammel.get(mat); if (!n) this.sammel.set(mat, n = new Buntnetz()); return n; }
  // Teil in eigener Farbe
  t(geo, mat, farbe, u = 0, v = 0, y = 0, d = 0, g = 1, o = {}) { const n = this.farbnetz(mat); n.ton = Array.isArray(farbe) ? farbe : F(farbe ?? 0xffffff); if (mat.userData.hell) n.ton = n.ton.map(x => x * mat.userData.hell); this.form(geo, mat, u, v, y, d, g, o); geo.dispose?.(); }
  oben(u, inn = 0) { const h = this.hb - inn; return this.k + Math.sqrt(Math.max(0, 1 - (u / h) ** 2)) * (this.rise - inn); }
  prof(t, inn = 0) { const h = this.hb - inn, l1 = this.k, l2 = PI * (h + this.rise) / 2, x = t * (2 * l1 + l2); if (x < l1) return [-h, x]; if (x < l1 + l2) { const p = PI - (x - l1) / l2 * PI; return [Math.cos(p) * h, l1 + Math.sin(p) * (this.rise - inn)]; } return [h, l1 - (x - l1 - l2)]; }
  // Haut auf der Gewölbewand (s 0..1 von links unten über die Decke nach rechts unten) und auf der Rückwand
  haut(mat, farbe, s0, s1, v0, v1, ns, nt, ab = .03, kachel = 2.4) { const n = this.farbnetz(mat); n.ton = F(farbe); n.flaeche((s, t) => { const [u, y] = this.prof(s0 + (s1 - s0) * s, ab), p = this.ort(u, v0 + (v1 - v0) * t, y); return [p.x, p.y, p.z]; }, ns, nt, { nach: 'runter', beule: this.e >= 6 ? .09 : .035, kachel, uvf: (s, t) => [v0 + (v1 - v0) * t, (s0 + (s1 - s0) * s) * 9] }); }
  rueckhaut(mat, farbe, u0, u1, y0, ns = 16, nt = 10, ab = .035, kachel = 2.4) { const n = this.farbnetz(mat), z = this.ort(0, 0).sub(this.ort(0, 1)); n.ton = F(farbe); n.flaeche((s, t) => { const u = u0 + (u1 - u0) * s, p = this.ort(u, this.l - ab, y0 + (this.oben(u, .04) - y0) * t); return [p.x, p.y, p.z]; }, ns, nt, { nach: [z.x, 0, z.z], beule: this.e >= 6 ? .09 : .035, kachel, uvf: (s, t) => [u0 + (u1 - u0) * s, y0 + 2 * t] }); }
  // Türwand innen: links, rechts und über dem Türbogen
  tuerhaut(mat, farbe, ab = .045) { const n = this.farbnetz(mat), z = this.ort(0, 1).sub(this.ort(0, 0)); n.ton = F(farbe); const teil = (ua, ub, unten, ns) => n.flaeche((s, t) => { const u = ua + (ub - ua) * s, y0 = unten(u), p = this.ort(u, GANG + ab, y0 + Math.max(0, this.oben(u, .04) - y0) * t); return [p.x, p.y, p.z]; }, ns, 10, { nach: [z.x, 0, z.z], beule: this.e >= 6 ? .09 : .035, uvf: (s, t) => [ua + (ub - ua) * s, unten(ua) + 2 * t] }); teil(-this.hb + .04, -.735, () => 0, 7); teil(.735, this.hb - .04, () => 0, 7); teil(-.735, .735, u => 1.74 + Math.sqrt(Math.max(0, .5402 - u * u)), 8); }
  glut(u, v, y, farbe, groesse, staerke) { const p = this.ort(u, v, y); return this.welt.schein(p.x, p.y, p.z, farbe, groesse, staerke, this.gr); }
  licht(u, v, y, f, kraft, weit) { const p = this.ort(u, v, y); this.lampen = [...this.lampen, { x: p.x, y: p.y, z: p.z, f, kraft, weit }]; }
  sperr(u, v, r) { this.welt.hindernisse[this.e].push({ u, v, r }); }
  strick(M, a, b, r = .007, farbe = 0x8d7450) { this.t(rohr([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, r, 1, 4), M.tuch, farbe); }
}
function stoffe(welt) {
  const x = welt.tex, M = {};
  M.holz = wandstoff({ f: x.holz_f, n: x.holz_n, rau: .82 }); M.holz.userData.hell = 2.3;
  M.tuch = mit(wandstoff({ n: x.erde_n, nk: .35, rau: 1 }), 'tuch', { doppel: true, flaeche: 'diffuseColor.rgb*=.72+.36*wn(vW*9.)+.2*wn(vW*70.);' });
  M.matt = mit(wandstoff({ n: x.erde_n, nk: .5, rau: .74 }), 'matt', { flaeche: 'diffuseColor.rgb*=.62+.5*wn(vW*24.)+.3*wn(vW*7.);' });
  // Geräuchertes: dunkle Schwarte, Fettadern, Netz aus Garn
  M.rauch = mit(wandstoff({ n: x.erde_n, nk: .8, rau: .55 }), 'rauch', { flaeche: 'float fa=wn(vW*vec3(13.,5.,13.))*.6+wn(vW*41.)*.4; diffuseColor.rgb*=.16+.85*fa*fa*1.6; float ne=min(abs(fract((vW.x+vW.z)*13.+vW.y*13.)-.5),abs(fract((vW.x+vW.z)*13.-vW.y*13.)-.5)); diffuseColor.rgb=mix(vec3(.30,.20,.11),diffuseColor.rgb,smoothstep(.02,.07,ne)*.45+.55); roughnessFactor=.38+.5*fa;' });
  M.glanz = mit(wandstoff({ rau: .16 }), 'glanz', { flaeche: 'diffuseColor.rgb*=.7+.55*wn(vW*34.);', leucht: 'totalEmissiveRadiance+=(diffuseColor.rgb*.12+vec3(.015))*rd;' });
  // Eingemachtes: dunkle Füllung mit Stücken, Glasrand hell
  M.einmach = mit(wandstoff({ rau: .1 }), 'einmach', { flaeche: 'float st=wn(vW*52.); diffuseColor.rgb*=mix(.28,1.15,smoothstep(.3,.75,st)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.03,.02),.25);', leucht: 'totalEmissiveRadiance+=vec3(.16,.13,.08)*rd+diffuseColor.rgb*.10;' });
  M.blatt = mit(wandstoff({ rau: .85 }), 'blatt', { doppel: true, flaeche: 'diffuseColor.rgb*=.7+.6*wn(vW*40.);' });
  for (const k of ['blatt', 'einmach']) M[k].userData.ohneWurf = true; // Kleinkram wirft keinen Schatten: spart sechs Zeichengänge je Netz
  return M;
}
// ---------- Dinge, die öfter vorkommen ----------
function glasform(h, r) { return dreh([[r * .92, 0], [r, h * .08], [r, h * .7], [r * .8, h * .85]], 9); }
function eingemachtes(r, M, u, v, y, h, ra, farbe, deckel) { r.t(glasform(h, ra), M.einmach, farbe, u, v, y); r.t(dreh([[ra * 1.08, h * .78], [ra * .86, h * .9], [ra * .84, h * 1.0], [0, h * 1.04]], 9), M.tuch, deckel, u, v, y); }
function sack(r, M, u, v, h, ra, farbe, d = 0, offen = null) {
  const g = dreh(offen ? [[0, 0], [ra * .8, 0], [ra * 1.04, h * .16], [ra, h * .45], [ra * .92, h * .75], [ra * .9, h * .93], [ra * 1.02, h], [ra * .98, h * 1.04], [ra * .82, h * .98], [ra * .8, h * .86]] : [[0, 0], [ra * .82, 0], [ra * 1.05, h * .16], [ra * 1.03, h * .42], [ra * .82, h * .68], [ra * .3, h * .82], [ra * .16, h * .86], [ra * .3, h * .93], [ra * .46, h * 1.02], [ra * .2, h * .98]], 14);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i) / h, k = 1 + .05 * Math.sin(a * 3 + u * 9) + .07 * Math.sin(a * 7 + v * 5) * y * y; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  r.t(beule(g, .018, 9, u * 7 + v), M.tuch, farbe, u, v, 0, d, 1, { kippz: (r.w() - .5) * .14 });
  if (offen) for (let i = 0; i < 16; i++) { const a = i * 2.4, q = Math.sqrt(i / 16) * ra * .74; r.t(beule(kugel(offen.r, 6, 5), offen.r * .14, 30, i), M.matt, F(offen.f, zw(r.w, .8, 1.25)), u + Math.cos(a) * q, v + Math.sin(a) * q, h * .84 + (1 - q / ra) * .1, i, [1.15, .85, 1]); }
}
function schinken(r, M, u, v, y0, h, farbe = 0x5a2c1c) { const oben = y0 - .2; r.strick(M, [u, y0, v], [u, oben - .02, v], .008);
  const g = dreh(glatt([[0, 0], [h * .16, h * .03], [h * .25, h * .18], [h * .26, h * .36], [h * .19, h * .6], [h * .10, h * .8], [h * .07, h * .93], [h * .085, h], [0, h * 1.02]], 12), 12); g.scale(1, 1, .72); r.t(beule(g, .016, 12, u * 5), M.rauch, farbe, u, v, oben - h, u * 3 + v); r.t(kugel(h * .1, 8, 4), M.matt, 0xc9a77a, u, v, oben - .02, 0, [1, .5, .8]); }
function wuerste(r, M, u, v, y0, n, farbe = 0x5c2a1c) { for (let i = 0; i < n; i++) { const a = u + (i - n / 2) * .055, y = y0 - .06, l = zw(r.w, .22, .34); r.t(rohr([[a, y, v], [a + .025, y - l * .5, v + .02], [a, y - l, v]], .02, .017, 5, 6), M.glanz, F(farbe, zw(r.w, .7, 1.2))); r.strick(M, [a, y0, v], [a, y, v], .004); } }
function zwiebelzopf(r, M, u, v, y0, n, farbe) { for (let i = 0; i < n; i++) { const a = i * 2.35, q = .045 + .02 * r.w(), y = y0 - .12 - i * .042; r.t(dreh([[0, 0], [.036, .012], [.042, .04], [.014, .074], [.004, .1]], 6), M.glanz, F(farbe, zw(r.w, .75, 1.25)), u + Math.cos(a) * q, v + Math.sin(a) * q, y, a, zw(r.w, .85, 1.2), { kipp: Math.sin(a) * .7, kippz: -Math.cos(a) * .7 }); } r.strick(M, [u, y0, v], [u, y0 - .12 - n * .042, v], .012, 0xb79a5c); }
function strauss(r, M, u, v, y0, l, farbe, bluete, n = 46) { const w = r.w, p = V(u, y0 - .06, v); r.t(halme(n, w, i => { const a = w() * 2 * PI, q = Math.sqrt(w()) * l * .34, e = p.clone().add(new THREE.Vector3(Math.cos(a) * q, -l * zw(w, .7, 1), Math.sin(a) * q)); return [p.clone().lerp(e, i % 3 ? .25 * w() + .3 : 0), e, i % 3 ? .013 : .004]; }), M.blatt, farbe);
  if (bluete) r.t(halme(Math.round(n * 1.6), w, () => { const a = w() * 2 * PI, q = Math.sqrt(w()) * l * .36, e = p.clone().add(new THREE.Vector3(Math.cos(a) * q, -l * zw(w, .74, 1.02), Math.sin(a) * q)); return [e, e.clone().add(new THREE.Vector3((w() - .5) * .03, -.026, (w() - .5) * .03)), .007]; }), M.blatt, bluete); r.t(rohr([[u, y0, v], [u, y0 - .05, v], [u, y0 - .09, v]], .016, .02, 2, 6), M.tuch, 0x9b8150); }
function gestell(r, M, u, v, br, tief, hoehen, farbe = 0x9a7a56, seite = 1) { // Wandregal: br entlang v, tief entlang u
  const h = hoehen[hoehen.length - 1]; for (const a of [-1, 1]) for (const b of [-1, 1]) r.t(brett(.05, h + (b * seite > 0 ? .02 : .1), .05, r.w), M.holz, F(farbe, .8), u + b * (tief / 2 - .03), v + a * (br / 2 - .03), 0);
  for (const y of hoehen) r.t(brett(tief, .03, br + .06, r.w), M.holz, F(farbe, zw(r.w, .85, 1.15)), u, v, y - .03, 0, 1, { kippz: (r.w() - .5) * .012 });
}
const stange = (r, M, v, y, farbe = 0x7a5c3e, rd = .035) => { const a = Math.sqrt(Math.max(0, 1 - ((y - r.k) / r.rise) ** 2)) * r.hb + .03; r.t(rohr([[-a, y, v], [0, y - .015, v], [a, y, v]], rd, rd, 4, 8), M.holz, farbe); };

// ---------- 1 Vorratskeller: trocken, luftig, strohwarm ----------
function vorrat(r, M) {
  const w = r.w, bunt = [0x8e3a22, 0xb87a30, 0x6e2430, 0x68743a, 0xb89a4e, 0x4c2a3c, 0x9c5a34], tuch = [0xb8a888, 0x8e4a3c, 0xc4b89c, 0x5c6870, 0xa07c48];
  // Links: Regal mit Eingemachtem
  for (const [s, v, br, hs] of [[-1, 3.5, 1.16, [.42, .84, 1.24, 1.62]], [1, 5.26, 1.2, [.5, .95, 1.38, 1.74]]]) { const u = s * (r.hb - .24); gestell(r, M, u, v, br, .36, hs, 0xb08a5c, s); r.sperr(u, v - .3, .44); r.sperr(u, v + .3, .44);
    hs.forEach((y, i) => { let x = v - br / 2 + .12; while (x < v + br / 2 - .08) { const a = w(), ra = zw(w, .052, .075), h = zw(w, .16, .25); if (a < .84) { eingemachtes(r, M, u - s * zw(w, .02, .07), x, y, h, ra, F(bunt[Math.floor(w() * 7)], .9), tuch[Math.floor(w() * 5)]); if (w() < .6) eingemachtes(r, M, u + s * .1, x + .05, y, h * 1.05, ra, F(bunt[Math.floor(w() * 7)], .7), tuch[Math.floor(w() * 5)]); } x += ra * 2 + zw(w, .015, .05); } }); }
  // Rechts: offene Säcke, dahinter Kisten mit Äpfeln
  sack(r, M, 1.72, 3.1, .62, .27, 0xc9ab7c, 0, { r: .047, f: 0xb98a4c }); sack(r, M, 1.36, 3.62, .5, .23, 0xb99a6a, 1, { r: .038, f: 0x8c3a22 }); sack(r, M, 1.86, 3.76, .74, .28, 0xd6bd90, 2); r.sperr(1.72, 3.1, .34); r.sperr(1.42, 3.64, .24); r.sperr(1.86, 3.76, .34);
  r.stelle('kiste', -1.78, 5.12, { dreh: 1.5, g: 1.05 }); r.stelle('kiste', -1.8, 5.1, { y: .37, dreh: 1.62 }); r.stelle('korb', -1.78, 5.05, { y: .73, dreh: 1.2, g: 1.35 }); r.sperr(-1.8, 5.1, .42);
  for (let i = 0; i < 11; i++) { const a = i * 2.4, q = Math.sqrt(i / 11) * .15; r.t(beule(kugel(.043, 7, 5), .004, 30, i), M.glanz, F([0x8e3020, 0xa87c34, 0x7c7c38][i % 3], zw(w, .8, 1.2)), -1.78 + Math.cos(a) * q, 5.05 + Math.sin(a) * q * 1.3, .8 + (.15 - q) * .3, i); }
  // Vorn, beim Umdrehen: Fass, Leiter, Kisten, Kürbisse
  r.stelle('fass', -1.68, 1.62, { hindernis: .44, dreh: .4 }); r.stelle('topf', -1.62, 1.66, { y: .87, g: .9 }); r.stelle('leiter', 1.92, 2.1, { dreh: -PI / 2, g: 1.25, kipp: -.12 }); r.stelle('kiste', 1.62, 1.5, { dreh: -1.3, hindernis: .4 });
  const kuerbis = (u, v, y, g, f) => { const k = kugel(.17, 16, 8), p = k.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 - .1 * Math.abs(Math.cos(a * 4)); p.setXYZ(i, p.getX(i) * q, p.getY(i) * .72 + .115, p.getZ(i) * q); } k.computeVertexNormals(); r.t(k, M.glanz, f, u, v, y, u, g); r.t(rohr([[0, .2, 0], [.01, .25, 0], [.04, .29, .01]], .022, .014, 3, 5), M.matt, 0x6d6a38, u, v, y, u, g); };
  kuerbis(1.55, 1.46, .35, 1, 0xa85c24); kuerbis(1.4, 4.12, 0, 1.15, 0xa05422); kuerbis(1.74, 4.34, 0, .8, 0x74743e); r.sperr(1.45, 4.14, .26);
  // An Stangen unter der Decke: Schinken, Würste, Zwiebeln, Kräuter. In der Mitte bleibt der Kopf frei.
  const y1 = 2.52, y2 = 2.62, y3 = 2.5; stange(r, M, 3.3, y1); stange(r, M, 4.75, y2); stange(r, M, 5.72, y3);
  zwiebelzopf(r, M, -1.12, 3.3, y1, 13, 0x9a6a34); zwiebelzopf(r, M, .98, 3.3, y1, 14, 0x8a5428); zwiebelzopf(r, M, 1.42, 3.3, y1, 10, 0x5c2a38);
  strauss(r, M, -.72, 3.3, y1, .46, 0x5e6440, 0x7d62a8); strauss(r, M, -.36, 3.3, y1, .34, 0x55603a); strauss(r, M, .34, 3.3, y1, .36, 0x8a7c4c, 0xd8b23c); strauss(r, M, .66, 3.3, y1, .44, 0x4e5a36);
  strauss(r, M, -1.35, 4.75, y2 - .1, .5, 0x6c6844, 0xb05a48); schinken(r, M, 1.2, 4.75, y2, .5); strauss(r, M, .85, 4.75, y2, .4, 0x59633c, 0x7d62a8); wuerste(r, M, -.95, 4.75, y2, 5);
  schinken(r, M, -.95, 5.72, y3, .62, 0x64321e); schinken(r, M, -.42, 5.72, y3 + .02, .68, 0x4e2417); wuerste(r, M, .12, 5.72, y3, 6); schinken(r, M, .62, 5.72, y3 + .02, .64, 0x5a2c1c); zwiebelzopf(r, M, 1.05, 5.72, y3, 12, 0xd8c8a2);
  // Neben der Tür
  for (const [s, y] of [[-1, 1.98], [1, 2.02]]) { r.t(rohr([[s * 1.02, y, 1.12], [s * 1.45, y - .01, 1.12], [s * 1.9, y, 1.12]], .018, .018, 2, 6), M.holz, 0x8a6a48); } strauss(r, M, -1.2, 1.13, 1.98, .42, 0x6c6844, 0xb05a48); zwiebelzopf(r, M, -1.52, 1.13, 1.98, 11, 0x9a6a34); strauss(r, M, -1.78, 1.13, 1.98, .34, 0x55603a); zwiebelzopf(r, M, 1.2, 1.13, 2.02, 10, 0xc4b48c); strauss(r, M, 1.48, 1.13, 2.02, .4, 0x8a7c4c, 0xd8b23c); strauss(r, M, 1.76, 1.13, 2.02, .36, 0x5e6440, 0x7d62a8);
  // Stroh auf dem Boden, dichter an den Rändern, und ein Bündel in der Ecke
  r.t(halme(480, w, () => { const s = w() < .5 ? -1 : 1, u = s * (r.hb - .05 - Math.pow(w(), 1.7) * 1.9), v = zw(w, 1.1, 5.9), a = w() * PI, l = zw(w, .06, .17), y = .015 + .03 * w(); return [V(u, y, v), V(u + Math.cos(a) * l, y + .02 * w(), v + Math.sin(a) * l), .0035, new THREE.Vector3(0, 1, 0)]; }), M.blatt, 0xd9b562);
  r.t(halme(240, w, () => { const a = w() * 2 * PI, q = Math.sqrt(w()) * .13, u = -1.93, v = 4.42; return [V(u + Math.cos(a) * q, .02, v + Math.sin(a) * q), V(u + .12 + Math.cos(a) * q * 2.1, zw(w, .8, 1.15), v + Math.sin(a) * q * 2.1), .006]; }), M.blatt, 0xe0bd6a); r.t(rohr([[-2.06, .5, 4.42], [-1.88, .52, 4.6], [-1.72, .5, 4.42], [-1.88, .5, 4.24], [-2.06, .5, 4.42]], .014, .014, 12, 5), M.tuch, 0x9b7a44);
}
// ---------- 2 Käsekeller: feucht, blaugrüner Edelschimmel ----------
const flaum = /* glsl */`float flau(vec3 p,float m){ float a=wn(p*1.3+4.), b=wn(p*9.), c=wn(p*42.); return smoothstep(1.02-m,1.22-m,a*.75+b*.34+c*.13); }`;
function kaese(r, M) {
  const w = r.w, x = r.welt.tex;
  const laib = mit(wandstoff({ n: x.erde_n, nk: .55, rau: .66 }), 'laib', { kopf: flaum, flaeche: 'float fl=flau(vW,.27); diffuseColor.rgb*=.72+.34*wn(vW*18.)+.16*wn(vW*60.); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.08,.20,.24),vec3(.40,.58,.56),wn(vW*55.)),fl*.92); roughnessFactor=mix(roughnessFactor,1.,fl);', leucht: 'totalEmissiveRadiance+=vec3(.02,.20,.20)*fl*(.4+rd*1.4)*(.8+.2*sin(uZeit*.7+vW.x*2.+vW.z*3.));' });
  const pelz = mit(wandstoff({ n: x.erde_n, nk: .6, rau: 1 }), 'pelz', { durch: true, kopf: flaum, flaeche: 'float fl=flau(vW*vec3(1.,.8,1.)+7.,.27); diffuseColor.rgb=mix(vec3(.02,.08,.09),vec3(.16,.32,.31),wn(vW*48.)*.7+wn(vW*11.)*.3); diffuseColor.a=fl*.92; if(diffuseColor.a<.01) discard;', leucht: 'totalEmissiveRadiance+=vec3(.006,.085,.085)*(.4+rd)*(.8+.2*sin(uZeit*.7+vW.x*2.+vW.z*3.));' });
  const rinde = [0xe0b45a, 0xefe0b8, 0xc9792e, 0xd9a648, 0xb8612c, 0xe8d29a, 0x9a5a34];
  const rad = (ra, h, ganz, seg = 11) => dreh([...(ganz ? [[0, 0]] : []), [ra * .94, 0], [ra * 1.01, h * .28], [ra * 1.01, h * .72], [ra * .93, h], [0, h * 1.01]], seg);
  // Lange Bretter links und rechts
  const tiefe = .46, hs = [.34, .78, 1.2, 1.6];
  for (const s of [-1, 1]) { const u = s * (r.hb - .27);
    for (const v of [1.22, 2.66, 4.62, 6.22]) for (const b of [-1, 1]) r.t(brett(.07, b * s > 0 ? 1.95 : 1.86, .07, w), M.holz, 0x6f6a58, u + b * (tiefe / 2 - .035), v); for (const v of [1.22, 2.66, 4.62, 6.22]) for (const y of hs) r.t(brett(tiefe, .05, .04, w), M.holz, 0x5f5a4a, u, v + .05, y - .09);
    for (const y of hs) for (const [va, vb] of [[1.1, 3.6], [3.6, 6.36]]) for (const q of [-1, 1]) r.t(brett(tiefe / 2 - .01, .035, vb - va - .01, w), M.holz, F(0x9a917c, zw(w, .8, 1.15)), u + q * tiefe / 4, (va + vb) / 2, y - .035);
    for (let v = 1.4; v < 6.3; v += .5) r.sperr(u, v, .48); // weit genug weg, dass man ganze Laibe sieht
    hs.forEach((y, i) => { let v = 1.36 + w() * .1; const platz = [.40, .38, .36, .42][i]; while (v < 6.2) { const ra = zw(w, .15, .195), h = zw(w, .09, .14), f = F(rinde[Math.floor(w() * 7)], zw(w, .8, 1.1)), a = w(); v += ra; if (v > 6.22) break;
      if (a < .72) { r.t(rad(ra, h), laib, f, u - s * .02, v, y, w() * 6, 1, { kippz: (w() - .5) * .03 }); if (i < 3 && w() < .42) r.t(rad(ra * .92, h * .9), laib, F(rinde[Math.floor(w() * 7)], .95), u - s * .01, v + .01, y + h, w() * 6); }
      else if (a < .84) for (let k = 0; k < 3; k++) r.t(rad(ra, h * .62, true), laib, f, u + s * .05, v + (k - 1) * h * .8, y + ra * .98, 0, 1, { kipp: PI / 2 - .1 - k * .03 });
      else for (const [du, dv] of [[-.09, -.08], [.09, -.08], [-.09, .09], [.09, .09]]) r.t(rad(.072, .1, false, 8), laib, F(0xefe6cc, zw(w, .85, 1.05)), u + du, v + dv, y);
      v += ra + zw(w, .02, .09) + (platz - .38); } }); }
  // Käsetücher: über Bretter gehängt, mit Falten
  const tuch = (s, v, y, br, l, farbe) => { const u0 = s * (r.hb - .27 - tiefe / 2 - .012), g = laken((a, b) => { const f = .016 * Math.sin(a * 17 + v * 3) * (.3 + b), z = (a - .5) * br; return b < .22 ? [u0 + s * (.22 - b) * .9, y + .012, -(v + z)] : [u0 - s * (.012 + Math.abs(f) + .012 * b), y + .01 - (b - .22) / .78 * l * (1 - .1 * Math.sin(a * 5 + v)), -(v + z * (1 - .06 * b))]; }, 18, 8, s > 0); r.t(g, M.tuch, farbe); };
  tuch(-1, 3.3, 1.2, .46, .5, 0xcfd6c6); tuch(1, 4.2, 1.6, .52, .56, 0xd8dccd); tuch(-1, 5.3, 1.6, .4, .42, 0xb9c8bf); tuch(1, 2.2, .78, .4, .36, 0xc9cfbe);
  // Rückwand: hohes Bord mit den ältesten Laiben, aufrecht, ganz im Flaum
  r.t(brett(2.3, .05, .3, w), M.holz, 0x7d7460, 0, r.l - .16, 1.72); for (const u of [-.95, .95]) r.t(brett(.06, .2, .24, w), M.holz, 0x5f5a4a, u, r.l - .13, 1.525);
  const alt = mit(wandstoff({ n: x.erde_n, nk: .7, rau: .9 }), 'altlaib', { kopf: flaum, flaeche: 'float fl=flau(vW*1.7+2.,.52); diffuseColor.rgb*=.7+.5*wn(vW*22.); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.03,.10,.14),vec3(.24,.40,.40),wn(vW*46.)*.7+wn(vW*120.)*.3),fl);', leucht: 'totalEmissiveRadiance+=vec3(.01,.13,.135)*fl*(.4+rd*1.4)*(.78+.22*sin(uZeit*.7+vW.x*2.+vW.z*3.));' });
  [[-.82, .25], [-.26, .31], [.36, .28], [.88, .22]].forEach(([u, ra], i) => r.t(beule(dreh([[0, 0], [ra * .9, 0], [ra * .98, .02], [ra, .05], [ra * .985, .095], [ra * .93, .125], [ra * .8, .132], [ra * .77, .124], [ra * .4, .13], [0, .127]], 26), .006, 9, i), alt, F([0xb58a48, 0xa8783c, 0x8a5430, 0xb09050][i], .62), u, r.l - .1, 1.77 + ra * .98, 0, 1, { kipp: PI / 2 + .16 })); r.t(rad(.17, .12), alt, 0x8a6c3c, .06, r.l - .26, 1.77); r.t(rad(.12, .1), alt, 0x948a70, -.55, r.l - .27, 1.77);
  // Stange mit Beuteln, in denen Molke abtropft
  stange(r, M, 3.75, 2.62, 0x6f6a58); const beutel = (u, v, y0, h) => { const g = dreh(glatt([[0, 0], [h * .2, h * .03], [h * .34, h * .18], [h * .34, h * .36], [h * .2, h * .58], [h * .07, h * .7], [h * .06, h * .76], [h * .14, h * .9], [h * .1, h]], 14), 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .07 * Math.sin(a * 9) * Math.min(1, p.getY(i) / h * 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); r.t(g, M.tuch, 0xe4e2d0, u, v, y0 - .1 - h); r.strick(M, [u, y0, v], [u, y0 - .1 - h * .28, v], .008); };
  beutel(-1.05, 3.75, 2.6, .5); beutel(-.62, 3.75, 2.61, .4); beutel(1.0, 3.75, 2.6, .54);
  r.stelle('hocker', 1.18, 1.75, { hindernis: .24, dreh: .5 }); r.stelle('topf', 1.18, 1.75, { y: .44 });
  // Schimmel wandert über Wand und Decke
  r.haut(pelz, 0xffffff, .02, .98, 1.02, r.l - .02, 32, 12, .045); r.rueckhaut(pelz, 0xffffff, -2.1, 2.1, 0, 18, 12, .05); r.tuerhaut(pelz, 0xffffff);
  r.licht(0, r.l - .9, 2.2, [.3, 1.0, .9], .3, 2.4);
  r.glut(0, r.l - .5, 2.05, 0x3fd8c4, 2.6, .13); r.glut(-1.75, 4.9, 1.3, 0x2fc4b8, 2.2, .16); r.glut(1.75, 3.4, 1.0, 0x2fc4b8, 2.2, .16);
}
// ---------- 3 Weinkeller: kühl, dunkelrot ----------
function wein(r, M) {
  const w = r.w, x = r.welt.tex;
  const flasche = () => dreh([[.038, .02], [.038, .17], [.016, .222], [.015, .285], [0, .29]], 7);
  const liege = (u, v, y, g, s, d = 0) => { r.stelle('fass', u + s * .435 * g, v, { y: y + .38 * g, dreh: -s * PI / 2 + d, g, kipp: PI / 2 }); };
  // Fassreihen auf Lagerbalken, links zwei Lagen
  const lage = (s, vs, g, y) => vs.forEach(v => liege(s * (r.hb - .74), v, y, g, s, (w() - .5) * .05));
  for (const [s, a, b] of [[-1, 1.15, 6.6], [1, 4.12, 6.75]]) { for (const u of [1.6, 2.2]) r.t(brett(.12, .13, b - a, w), M.holz, 0x6a4a38, s * u, (a + b) / 2, 0); }
  lage(-1, [1.62, 2.6, 4.3, 5.28, 6.4], 1.2, .13); lage(-1, [2.12, 4.8, 5.84], 1.08, .93); lage(1, [4.52, 5.5, 6.48], 1.2, .13); lage(1, [5.02, 6.0], 1.05, .93);
  for (const v of [1.62, 2.6, 4.3, 5.28, 6.4]) r.sperr(-2.05, v, .55); for (const v of [4.52, 5.5, 6.48]) r.sperr(2.05, v, .55);
  // Zapfhähne und Kreidezeichen
  for (const [s, v] of [[-1, 4.3], [1, 5.5], [-1, 2.6]]) { const u = s * (r.hb - .77 - .435 * 1.2); r.t(rohr([[u + s * .06, .34, v], [u - s * .1, .33, v], [u - s * .13, .27, v]], .02, .016, 5, 6), M.glanz, 0xc58a3a); r.t(brett(.018, .07, .05, w), M.glanz, 0xc58a3a, u - s * .06, v, .35); }
  r.t(dreh([[.10, 0], [.13, .03], [.15, .13], [.135, .13], [.115, .04], [0, .035]], 12), M.matt, 0x8a6a50, -1.22, 4.3, .01); r.sperr(-1.24, 4.3, .12);
  // Flaschenwand rechts vorn: Fächer, in denen Flaschen liegen
  const v0 = 1.2, v1 = 3.95, u0 = 2.36, fach = (v1 - v0) / 5; for (let i = 0; i <= 5; i++) r.t(brett(.44, 1.49, .05, w), M.holz, F(0x7d5a44, zw(w, .8, 1.1)), u0, v0 + i * fach, 0); for (let j = 0; j <= 4; j++) r.t(brett(.46, .045, v1 - v0 + .06, w), M.holz, F(0x86624a, zw(w, .85, 1.1)), u0 - .005, (v0 + v1) / 2, j * .36);
  for (let v = 1.4; v < 4; v += .5) r.sperr(2.34, v, .45);
  const gl = [0x18301c, 0x2c1a10, 0x3a0f14, 0x20361e, 0x4a2412]; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const voll = Math.floor(zw(w, 4, 10)), fa = gl[Math.floor(w() * 5)]; let n = 0; for (let z = 0; z < 3; z++) for (let k = 0; k < 5 - z && n < voll; k++, n++) { const v = v0 + i * fach + .085 + z * .044 + k * .09, y = .045 + j * .36 + .038 + z * .076; r.t(flasche(), M.glanz, F(fa, zw(w, .8, 1.5)), u0 + .16 - w() * .03, v, y, 0, 1, { kippz: PI / 2 }); r.t(dreh([[.0165, 0], [.017, .05], [.0, .052]], 5), M.matt, [0x8c1f22, 0xb89038, 0x7a1a20][Math.floor(w() * 3)], u0 + .16 - .25, v, y, 0, 1, { kippz: PI / 2 }); } }
  // Probierfass neben der Tür
  r.stelle('fass', 1.44, 1.46, { hindernis: .4, dreh: .8 }); for (const [u, v, f] of [[1.34, 1.36, 0x2c1a10], [1.56, 1.52, 0x18301c]]) { r.t(flasche(), M.glanz, F(f, 1.5), u, v, .85); r.t(dreh([[.0165, 0], [.017, .05], [0, .052]], 5), M.matt, 0x8c1f22, u, v, 1.1); } for (const [u, v] of [[1.3, 1.58], [1.5, 1.3]]) r.t(dreh([[.03, 0], [.034, .02], [.036, .085], [.030, .085], [.026, .03], [0, .028]], 9), M.matt, 0x9a8a78, u, v, .87);
  // Oben auf der Flaschenwand
  r.stelle('kiste', 2.2, 1.7, { y: 1.485, dreh: -PI / 2, g: .8 }); r.stelle('korb', 2.22, 3.2, { y: 1.485, dreh: -1.4, g: 1.3 });
  // Rückwand: der große Schaufassboden mit Trauben, Wahrzeichen des Raums
  const zy = 2.36, zv = r.l - .1, R = .66; for (let i = 0; i < 9; i++) { const u = (i - 4) * .143, h = Math.sqrt(R * R - (Math.abs(u) - (i === 4 ? 0 : .06)) ** 2); r.t(brett(.139, h * 2, .06, w), M.holz, F(0x9a5a3a, zw(w, .75, 1.15)), u, zv, zy - h); }
  r.t(new THREE.TorusGeometry(R + .02, .05, 8, 40), M.holz, 0x7a4630, 0, zv - .02, zy); r.t(new THREE.TorusGeometry(R + .055, .022, 6, 40), M.glanz, 0x4a3c34, 0, zv - .075, zy); r.t(brett(R * 1.86, .14, .05, w), M.holz, 0x7a4630, 0, zv - .05, zy - .36);
  const tr = [[0, 0], [-.07, .05], [.07, .05], [0, .09], [-.12, .12], [.12, .12], [-.05, .15], [.06, .16], [-.15, .2], [.15, .2], [0, .21], [-.09, .24], [.09, .24], [0, .28]]; for (const [a, b] of tr) r.t(kugel(.066, 9, 7), M.glanz, F(0x3c1a48, zw(w, .45, 1.0)), a * 1.35, zv - .07, zy - .34 + b * 1.4);
  for (const s of [-1, 1]) r.t(laken((a, b) => { const q = (a - .5) * .42 * Math.pow(Math.sin(PI * Math.pow(b, .7)), .8) * (1 + .3 * Math.cos(b * 19)); return [s * (.02 + b * .40), .12 + b * .2 + q * .9, .1 + .05 * Math.cos((a - .5) * PI) - .05 * b]; }, 6, 14, s < 0), M.blatt, 0x4c5c34, 0, zv, zy); r.t(rohr([[0, zy + .06, zv - .06], [.02, zy + .3, zv - .08], [-.06, zy + .46, zv - .05]], .014, .01, 5, 5), M.matt, 0x7a5a34);
  // Laterne von der Decke, Kerzenreste, Weinlache
  r.stelle('laterne', .98, 4.36, { y: 1.98, g: .95, dreh: .4 }); r.strick(M, [.98, r.oben(.98), 4.36], [.98, 2.46, 4.36], .009, 0x3a3230); r.glut(.98, 4.36, 2.2, 0xffa050, 1.0, .5); r.glut(.98, 4.36, 2.2, 0xd84a28, 3.2, .16);
  r.stelle('laterne', -1.95, 3.42, { g: .9, dreh: 1 }); r.glut(-1.92, 3.42, .34, 0xff8a40, .8, .28); r.sperr(-1.95, 3.42, .2);
  const lache = mit(wandstoff({ rau: .06 }), 'lache', { flaeche: 'diffuseColor.rgb*=.8+.3*wn(vW*6.);', leucht: 'totalEmissiveRadiance+=vec3(.10,.006,.012)*(.4+rd*2.);' }); const lg = new THREE.CircleGeometry(.3, 22); { const p = lg.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + .22 * Math.sin(a * 3 + 1) + .12 * Math.sin(a * 5); p.setXY(i, p.getX(i) * k, p.getY(i) * k * .7); } lg.rotateX(-PI / 2); } r.t(lg, lache, 0x4a0810, -1.2, 4.42, .03);
  r.licht(.85, 4.3, 2.15, [1.5, .85, .42], 1.1, 3.4); r.licht(.1, r.l - 1.1, 2.3, [1.5, .8, .45], .8, 2.6); r.licht(1.5, 2.5, 1.5, [1.4, .7, .4], .6, 2.4);
  r.glut(0, r.l - .6, 2.4, 0xc8402a, 2.6, .14);
}
// ---------- 4 Wurzelkeller: Erde, grüngold, alles wächst ----------
const bodenwelle = (r, mat, farbe, s, hoch, innen, v0 = 1.05, v1 = r.l - .03, saat = 0) => { const n = r.farbnetz(mat); n.ton = F(farbe); n.flaeche((a, b) => { const v = v0 + (v1 - v0) * b, rand = innen + .28 * Math.sin(v * 2.3 + saat) + .12 * Math.sin(v * 5.1 + saat * 2), u = s * (r.hb + .04 - (r.hb + .04 - rand) * a), h = hoch * Math.pow(1 - a, 1.5) * (.62 + .38 * Math.sin(v * 3.1 + saat * 3 + a * 2)) + .035 * (1 - a) - .025 * a; const p = r.ort(u, v, h); return [p.x, p.y, p.z]; }, 9, 26, { nach: 'hoch', beule: .045, kachel: 1.5, uvf: (a, b, q) => [q[0], q[2]], schatten: a => .55 + .45 * Math.min(1, a * 1.6) }); };
const wellenhoehe = (r, u, v, hoch, innen, saat) => { const rand = innen + .28 * Math.sin(v * 2.3 + saat) + .12 * Math.sin(v * 5.1 + saat * 2), a = (r.hb + .04 - Math.abs(u)) / (r.hb + .04 - rand); return a >= 1 ? 0 : hoch * Math.pow(1 - a, 1.5) * (.62 + .38 * Math.sin(v * 3.1 + saat * 3 + a * 2)) + .035 * (1 - a) - .025 * a; };
// Schwebende Lichtpunkte: Sporen, Glitzer, Funken
function funken(r, n, farbe, fn, { hoch = 1.6, weite = .25, tempo = .12, px = 5, staerke = 1 } = {}) {
  const P = [], S = []; for (let i = 0; i < n; i++) { const [u, y, v] = fn(i), p = r.ort(u, v, y); P.push(p.x, p.y, p.z); S.push(r.w()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.computeBoundingSphere(); g.boundingSphere.radius += hoch + weite;
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: WELTZEIT, uG: r.welt.staub?.material.uniforms.uG || { value: 2 }, uF: { value: new THREE.Color(farbe).multiplyScalar(staerke) } },
    vertexShader: `attribute float aS; uniform float uT,uG; varying float vA; void main(){ float z=fract(uT*${(tempo / hoch).toFixed(4)}*(.5+aS)+aS*7.3); vec3 q=position; q.y+=z*${hoch.toFixed(2)}; q.x+=sin(uT*.6*(.6+aS)+aS*40.)*${weite.toFixed(2)}*z; q.z+=cos(uT*.5*(.6+aS)+aS*70.)*${weite.toFixed(2)}*z; vec4 v=viewMatrix*vec4(q,1.); vA=smoothstep(0.,.15,z)*smoothstep(1.,.55,z)*(.45+.55*sin(uT*(1.+aS*2.)+aS*90.)); gl_PointSize=uG*${px.toFixed(1)}*(.5+aS)/max(.4,-v.z); gl_Position=projectionMatrix*v; }`,
    fragmentShader: 'varying float vA; uniform vec3 uF; void main(){ float q=length(gl_PointCoord-.5); gl_FragColor=vec4(uF*max(0.,vA)*(smoothstep(.5,.0,q)*.5+smoothstep(.16,.0,q)),1.); }' })); m.matrixAutoUpdate = false; r.gr.add(m); return m;
}
function wurzel(r, M) {
  const w = r.w, x = r.welt.tex, H = .42, I = 1.35;
  const erde = mit(wandstoff({ f: x.erde_f, n: x.erde_n, rau: 1, nk: 1.2 }), 'erde', { flaeche: 'float gr=smoothstep(.56,.78,wn(vW*2.1)*.7+wn(vW*13.)*.3); diffuseColor.rgb*=1.15; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.13,.03)*(.5+wn(vW*60.)),gr*.75);' }); erde.userData.hell = 1.5;
  const rinde = mit(wandstoff({ f: x.holz_f, n: x.holz_n, nk: 1.6, rau: .95 }), 'rinde', { flaeche: 'float gr=smoothstep(.50,.72,wn(vW*2.7)*.65+wn(vW*17.)*.35); diffuseColor.rgb*=.6+.7*wn(vW*vec3(26.,9.,26.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.17,.035)*(.5+wn(vW*70.)),gr*.8);' }); rinde.userData.hell = 2.7;
  const pilz = mit(wandstoff({ rau: .5 }), 'pilz', { flaeche: 'diffuseColor.rgb*=.7+.5*wn(vW*40.);', leucht: 'totalEmissiveRadiance+=diffuseColor.rgb*(.55+.9*rd)*(.82+.18*sin(uZeit*.8+vW.x*3.+vW.z*2.));' });
  const brocken = mit(wandstoff({ f: x.erde_f, n: x.erde_n, rau: 1, nk: 1.2 }), 'erdhaut', { durch: true, flaeche: 'float ed=wn(vW*1.1+3.)*.62+wn(vW*4.3)*.28+wn(vW*19.)*.12; diffuseColor.a=smoothstep(.54,.68,ed+.10*(wn(vW*31.)-.5)); if(diffuseColor.a<.01) discard; diffuseColor.rgb*=(1.5*smoothstep(.54,.74,ed)+.25)*(.6+.8*wn(vW*24.));' });
  for (const m of [erde, pilz]) m.userData.ohneWurf = true;
  r.haut(brocken, 0xa88a6c, 0, 1, 1.02, r.l - .02, 44, 16, .05, 1.6); r.rueckhaut(brocken, 0xa88a6c, -2.7, 2.7, 0, 18, 12, .05, 1.6); r.tuerhaut(brocken, 0xa88a6c);
  bodenwelle(r, erde, 0xffffff, -1, H, I, 1.05, r.l - .03, 1); bodenwelle(r, erde, 0xffffff, 1, H, I, 1.05, r.l - .03, 2.6);
  const hoehe = (u, v) => wellenhoehe(r, u, v, H, I, u < 0 ? 1 : 2.6);
  // Das Herz: ein mächtiger Wurzelstock bricht über dem Erdtrog durch die Rückwand
  const z = r.l - .16; r.t(rohr([[.25, 3.5, z + .1], [.12, 3.0, z - .02], [-.06, 2.62, z - .08], [.02, 2.3, z - .04]], .34, .2, 10, 11, .08), rinde, 0xb09a7c);
  const arme = [[[.1, 2.75, z], [-.6, 2.55, z - .12], [-1.25, 2.1, z - .05], [-1.72, 1.2, z - .12], [-1.7, .4, z - .3], [-1.9, .05, z - .9]], [[0, 2.6, z], [.62, 2.42, z - .14], [1.25, 2.12, z - .04], [1.66, 1.3, z - .12], [1.8, .5, z - .25], [1.62, .05, z - .8]], [[.05, 2.9, z], [-.8, 2.92, z - .06], [-1.5, 2.6, z - .1], [-2.1, 2.0, z - .3], [-2.55, 1.2, z - .5], [-2.6, .3, z - .8]], [[.1, 2.95, z], [.9, 2.9, z - .08], [1.6, 2.55, z - .12], [2.2, 1.9, z - .4], [2.6, 1.0, z - .7], [2.62, .2, z - 1.1]], [[0, 2.45, z - .02], [-.22, 2.15, z - .1], [-.62, 1.92, z - .06], [-1.0, 1.74, z - .1]], [[.02, 2.4, z - .04], [.24, 2.1, z - .12], [.66, 1.95, z - .05], [.95, 1.72, z - .12]], [[0, 2.4, z], [.03, 2.05, z - .1], [-.08, 1.82, z - .08], [-.02, 1.66, z - .12]]];
  arme.forEach((p, i) => r.t(rohr(p, [.15, .16, .13, .13, .075, .08, .07][i], [.035, .035, .03, .03, .012, .012, .01][i], i < 4 ? 20 : 9, i < 4 ? 8 : 6, .09), rinde, F(0xa8927a, zw(w, .85, 1.1))));
  // Wurzeln, die durchs Gewölbe brechen und die Wände hinabkriechen
  for (const [s, v, r0] of [[-1, 2.1, .1], [-1, 3.75, .13], [-1, 4.6, .07], [1, 2.6, .12], [1, 4.05, .09], [1, 5.0, .12], [-1, 5.8, .08]]) { const p = [], a0 = zw(w, .38, .47); for (let i = 0; i <= 7; i++) { const a = a0 * (1 - i / 7), [u, y] = r.prof(s < 0 ? a : 1 - a, .05 + .05 * Math.sin(i * 2 + v)); p.push([u, Math.max(y, .1), v + .22 * Math.sin(i * 1.7 + v * 3) + i * .04]); } p[0][1] += .15; const e = p[7]; p.push([e[0] - s * .45, hoehe(e[0] - s * .45, e[2] + .3) + .02, e[2] + .3], [e[0] - s * .95, hoehe(e[0] - s * .95, e[2] + .5) + .01, e[2] + .5]);
    r.t(rohr(p, r0, r0 * .22, 24, 7, .1), rinde, F(0xa08a70, zw(w, .8, 1.15))); for (let k = 0; k < 3; k++) { const q = p[2 + k * 2 % 5], l = zw(w, .3, .7); r.t(rohr([q, [q[0] - s * .06, q[1] - l * .5, q[2] + (k - 1) * .25], [q[0] + s * .02, Math.max(.1, q[1] - l), q[2] + (k - 1) * .42]], r0 * .4, .006, 7, 5, .1), rinde, 0x9a8468); } }
  for (let i = 0; i < 26; i++) { const u = zw(w, -2.1, 2.1), v = zw(w, 1.6, 6.2), y = r.oben(u), l = zw(w, .15, Math.abs(u) < .8 ? .8 : 1.0); r.t(rohr([[u, y + .05, v], [u + zw(w, -.08, .08), y - l * .5, v + zw(w, -.08, .08)], [u + zw(w, -.12, .12), y - l, v + zw(w, -.1, .1)]], .016, .003, 5, 4), rinde, 0xa08a68); }
  r.stelle('wurzeln', -1.75, 3.1, { y: 3.05, kippz: PI, g: .52, dreh: .7 });
  // Pilze: kleine Büschel und eine Familie großer Lichtpilze
  const hut = (u, v, y, h, ra, f) => { const kx = zw(w, -.12, .12), kz = zw(w, -.12, .12); r.t(rohr([[0, -.02, 0], [kx * h * .5, h * .5, 0], [0, h * .93, 0]], ra * .2, ra * .13, 3, 6), pilz, F(0xe8e0a8, .5), u, v, y, 0, 1, { kipp: kx, kippz: kz }); r.t(dreh([[ra * .12, h * .86], [ra * .9, h * .84], [ra, h * .88], [ra * .82, h * .88 + ra * .3], [ra * .4, h * .88 + ra * .52], [0, h * .88 + ra * .58]], 11), pilz, f, u, v, y, 0, 1, { kipp: kx, kippz: kz }); };
  const gold = [0xc8d850, 0xe0c050, 0x9fd060]; const bueschel = (u, v, n, g, y = null) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt(i / n) * .17 * g, uu = u + Math.cos(a) * q, vv = v + Math.sin(a) * q; hut(uu, vv, y ?? hoehe(uu, vv), zw(w, .07, .17) * g, zw(w, .03, .055) * g, F(gold[i % 3], zw(w, .55, .95))); } };
  bueschel(-1.9, 4.35, 5, 2.7); bueschel(-1.55, 4.85, 5, 1.2); bueschel(1.75, 3.05, 7, 1.5); bueschel(2.15, 5.45, 5, 2.1); bueschel(-1.95, 2.2, 6, 1.1); bueschel(1.62, 4.7, 5, .9); r.sperr(-1.95, 4.35, .42); r.sperr(2.1, 5.4, .35);
  for (const [u, y] of [[-1.3, 2.17], [-1.45, 1.98], [1.32, 2.15], [.6, 2.52], [-.45, 2.68], [1.98, 2.3]]) hut(u, z - .14, y, .09, .045, F(gold[0], .8));
  // Farne, Sprossen, Rüben
  const farn = (u, v, g) => { const y = hoehe(u, v); r.t(halme(190, w, i => { const f = i % 9, t = Math.floor(i / 18) / 10.5 + .06, s = Math.floor(i / 9) % 2 ? 1 : -1, a = f * .698 + .3, l = .62 * g * (.75 + .25 * Math.sin(f * 5)), c = (q) => new THREE.Vector3(u + Math.cos(a) * l * q, y + l * (1.25 * q - 1.15 * q * q), -v + Math.sin(a) * l * q), p = c(t), d = new THREE.Vector3(-Math.sin(a), -.15, Math.cos(a)).multiplyScalar(s * .15 * g * (1.05 - t)); return [p, p.clone().add(d).add(c(Math.min(1, t + .06)).sub(p)), .013 * g, new THREE.Vector3(0, 1, 0)]; }), M.blatt, 0x9ab85a); };
  farn(1.95, 2.0, 1.1); farn(-2.1, 3.25, 1.2); farn(1.98, 4.25, 1); farn(-2.05, 5.6, 1.15);
  r.t(halme(330, w, i => { const s = i % 2 ? 1 : -1, k = Math.floor(i / 6), q = wuerfel(k * 31 + 5), u = s * zw(q, 1.3, 2.4), v = zw(q, 1.3, 6.6), y = hoehe(u, v), h = zw(q, .07, .19), a = q() * 6 + (i % 6) * 1.2; const t = V(u, y + h * (.55 + .45 * (i % 6) / 6), v); return i % 6 < 1 ? [V(u, y - .01, v), V(u + .01, y + h, v), .004] : [t, t.clone().add(new THREE.Vector3(Math.cos(a) * h * .45, h * .22, Math.sin(a) * h * .45)), .014]; }), M.blatt, 0x86a03c);
  for (let i = 0; i < 9; i++) { const u = 1.5 + (i % 3) * .22 + .05 * w(), v = 1.45 + Math.floor(i / 3) * .3, y = hoehe(u, v); r.t(kugel(.07, 9, 6), M.glanz, F([0x7a2440, 0xb06428][Math.floor(i / 3) % 2], .8), u, v, y + .015); r.t(halme(9, w, k => { const a = k * .7; return [V(u, y + .07, v), V(u + Math.cos(a) * .09, y + zw(w, .2, .32), v + Math.sin(a) * .09), .018]; }), M.blatt, 0x6c8238); } r.sperr(1.75, 1.75, .34);
  // Spaten und Korb: hier arbeitet jemand
  r.t(rohr([[-1.62, .12, 1.75], [-1.86, .7, 1.7], [-2.12, 1.3, 1.65]], .018, .018, 4, 6), M.holz, 0xb08a5c); r.t(brett(.02, .3, .2, w), M.matt, 0x4a4c4a, -1.56, 1.76, -.04, 0, 1, { kippz: .4 }); r.stelle('korb', -1.42, 2.05, { g: 1.3, dreh: .6 });
  r.sperr(-1.95, 1.7, .3); r.sperr(-1.98, 2.9, .3); r.sperr(-2.0, 5.6, .38); r.sperr(1.98, 4.1, .3); r.sperr(1.85, 3.0, .3);
  r.glut(-1.85, 4.35, .85, 0xc8c848, 1.7, .22); r.glut(1.72, 3.05, .62, 0xd8c848, 1.2, .2); r.glut(2.05, 5.45, .72, 0xc8c848, 1.4, .2); r.glut(0, r.l - .5, 2.5, 0xb0b848, 2.6, .10);
  r.licht(-1.7, 4.3, .75, [1.3, 1.15, .32], .9, 2.4); r.licht(1.55, 3.05, .55, [1.3, 1.15, .32], .6, 2.0); r.licht(1.95, 5.3, .7, [1.3, 1.15, .32], .7, 2.2); r.licht(-1.75, 2.2, .5, [1.3, 1.15, .32], .4, 1.6); r.licht(.1, r.l - 1.3, 2.1, [1.25, 1.05, .5], .8, 3.2);
  funken(r, 80, 0xc8e060, () => [zw(w, -2.3, 2.3), zw(w, .1, 1.2), zw(w, 1.3, 7)], { hoch: 1.7, weite: .5, tempo: .1, px: 5, staerke: .8 });
}
// ---------- 5 Tropfkeller: Kalkwasser, türkis ----------
function tropf(r, M) {
  const w = r.w, x = r.welt.tex, y0 = HOEHE[r.e];
  const sinter = mit(wandstoff({ n: x.fels_n, nk: .5, rau: .34 }), 'sinter', { flaeche: 'float ba=.5+.5*sin(vW.y*46.+wn(vW*5.)*9.); float fl=wn(vW*vec3(11.,1.3,11.)); diffuseColor.rgb*=mix(vec3(.30,.27,.19),vec3(1.12,1.14,1.05),clamp(ba*.28+wn(vW*4.)*.4+fl*.45-.05,0.,1.))*(.62+.5*wn(vW*31.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.16,.12),smoothstep(.6,.8,wn(vW*2.6+5.))*.25); roughnessFactor=mix(.6,.18,wn(vW*3.+vec3(0.,uZeit*.03,0.)));', leucht: 'totalEmissiveRadiance+=vec3(.01,.05,.065)*rd+diffuseColor.rgb*vec3(.02,.06,.07);' });
  const stein = mit(wandstoff({ f: x.fels_f, n: x.fels_n, nk: .6, rau: .5 }), 'versteinert', { flaeche: 'float ba=wn(vW*8.)*.6+wn(vW*38.)*.4; diffuseColor.rgb=mix(vec3(.11,.12,.115),vec3(.40,.42,.385),ba); roughnessFactor=mix(.75,.22,wn(vW*4.));', leucht: 'totalEmissiveRadiance+=vec3(.015,.10,.13)*rd;' });
  const hellS = 0xbeb49c;
  const zapfen = (l, ra, seg = 8) => { const p = [], n = 6; for (let i = 0; i <= n; i++) { const t = i / n; p.push([ra * (Math.pow(1 - t, 1.6) * .68 + .22 * (1 - t) + .42 * Math.exp(-t * 11) + (i < n ? .06 * Math.sin(i * 3.1 + l * 20) : -.0)) + (i < n ? .005 : 0), l * t]); } p[n][0] = 0; return beule(dreh(p, seg), ra * .30, 11, l * 9); };
  const haenge = (u, v, l, ra, seg) => r.t(zapfen(l, ra, seg), sinter, F(hellS, zw(w, .8, 1.15)), u, v, r.oben(Math.max(0, Math.abs(u) - ra * 1.35)) + .05, w() * 6, 1, { kipp: PI }), steh = (u, v, l, ra, seg) => r.t(zapfen(l, ra, seg), sinter, F(hellS, zw(w, .75, 1.1)), u, v, -.03, w() * 6);
  // Decke: Gruppen, über dem Gang kurz, zu den Seiten lang
  for (let i = 0; i < 62; i++) { const u = zw(w, -2.45, 2.45), v = zw(w, 1.4, 6.6), frei = r.oben(u) - (Math.abs(u) < .85 ? 2.25 : 1.35), l = Math.min(frei, Math.pow(w(), 1.8) * 1.3 + .12); haenge(u, v, l, .022 + l * .066, l > .5 ? 8 : 6); if (l > .4) for (let k = 0; k < 2; k++) haenge(u + zw(w, -.16, .16), v + zw(w, -.16, .16), l * zw(w, .25, .55), .018 + l * .026, 6); }
  for (const [u, v, l] of [[-1.35, 3.0, 1.15], [-1.75, 5.35, 1.25], [1.25, 5.75, 1.1], [1.7, 2.1, 1.05], [-1.2, 4.35, .8]]) haenge(u, v, l, .13, 10);
  // Säulen, wo sich Boden und Decke gefunden haben
  for (const [u, v, k] of [[-2.05, 6.55, 1], [2.05, 6.5, 1.15], [-2.28, 2.35, .9]]) { const h = r.oben(u) + .05; r.t(beule(dreh(glatt([[.34, 0], [.25, .12], [.17, h * .28], [.11, h * .52], [.13, h * .68], [.2, h * .86], [.36, h]].map(([a, b]) => [a * k, b]), 16), 14), .03, 6, u), sinter, hellS, u, v, -.02); r.sperr(u, v, .3 * k); }
  for (const [u, v, l, ra] of [[-1.72, 5.4, .62, .16], [-1.95, 5.05, .34, .11], [-2.3, 5.6, .9, .19], [-1.42, 2.75, .3, .1], [-2.35, 3.0, .55, .14], [2.3, 5.7, .75, .17], [1.75, 5.95, .42, .13], [2.45, 5.35, .4, .1], [1.72, 1.9, .5, .14], [2.2, 1.7, .85, .18], [2.35, 2.2, .35, .1], [-1.75, 6.2, .3, .09], [-2.2, 1.6, .4, .12], [1.92, 6.3, .24, .08], [-2.5, 4.2, .5, .13]]) { steh(u, v, l, ra, 9); if (l > .35) r.sperr(u, v, ra + .08); }
  // Sinterfahnen über dem Bord: ein steinerner Vorhang
  r.t(laken((a, b) => { const u = -2.35 + 4.7 * a, o = r.oben(u, .02), l = Math.min(o - 1.68, .5 + .28 * Math.sin(a * 9 + 1) + .22 * Math.sin(a * 23) + .1 * Math.sin(a * 61)), f = .10 * Math.sin(a * 58) + .05 * Math.sin(a * 131); return [u, o + .04 - Math.max(.34, l) * b, -(r.l - .16 - (.09 + f * .7) * (1 - .35 * b))]; }, 96, 8), sinter, F(hellS, 1.1));
  // Becken rechts: flaches Wasser hinter einem Sinterrand
  const mu = 1.68, mv = 3.85, ru = .84, rv = 1.42, rand = a => 1 + .09 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 5) + .03 * Math.sin(a * 11), punkte = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 2 * PI; punkte.push([mu + Math.cos(a) * ru * rand(a), .06 + .025 * Math.sin(a * 7), mv + Math.sin(a) * rv * rand(a)]); }
  r.t(rohr(punkte, .085, .085, 64, 7, .12), sinter, F(hellS, 1.05)); const teller = laken((a, b) => { const q = a * 2 * PI, k = b * rand(q); return [mu + Math.cos(q) * ru * k, 0, -(mv + Math.sin(q) * rv * k)]; }, 40, 5);
  const tp = [[1.35, 3.1], [1.95, 3.55], [1.5, 4.2], [2.1, 4.6], [1.3, 4.75]].map(([u, v], i) => ({ u, v, T: 2.6 + i * .83, o: i * 1.37, p: r.ort(u, v, .085) }));
  const wasser = mit(wandstoff({ rau: .05 }), 'becken', { kopf: `const vec4 TR[5]=vec4[5](${tp.map(t => `vec4(${t.p.x.toFixed(3)},${t.p.z.toFixed(3)},${t.T.toFixed(3)},${t.o.toFixed(3)})`).join(',')});
    vec3 welle(vec2 p){ vec2 g=vec2(0.); float h=0.; for(int i=0;i<5;i++){ vec2 d=p-TR[i].xy; float l=length(d)+1e-4, t=mod(uZeit+TR[i].w,TR[i].z), q=l-t*.42, k=exp(-t*1.25)*exp(-q*q*90.); float s=sin(q*62.); g+=d/l*s*k; h+=max(0.,s)*k; } return vec3(g,h); }`,
    flaeche: 'vec3 we=welle(vW.xz); vec3 wd=inverseTransformDirection(normalize(vViewPosition),viewMatrix); vec3 wn3=normalize(vec3(we.x*.34+(wn(vW*5.+uZeit*.15)-.5)*.03,1.,we.y*.34+(wn(vW*5.+9.-uZeit*.12)-.5)*.03)); vec3 sp=reflect(-wd,wn3); vec2 de=vW.xz+sp.xz/max(.12,sp.y)*2.1; float za=smoothstep(.45,.8,wn(vec3(de*5.,1.))*.6+wn(vec3(de*13.,4.))*.4); float fw=.04+.96*pow(1.-max(0.,dot(wd,wn3)),2.6); diffuseColor.rgb=vec3(.006,.03,.035);',
    leucht: 'normal=normalize((viewMatrix*vec4(wn3,0.)).xyz); totalEmissiveRadiance+=mix(vec3(.004,.050,.060)*(.35+1.1*wn(vW*2.2+vec3(0.,uZeit*.05,0.))),mix(vec3(.006,.035,.045),vec3(.17,.33,.33),za*za),fw)+vec3(.05,.24,.26)*we.z;' }); wasser.userData.ohneWurf = true; r.t(teller, wasser, 0xffffff, 0, 0, .085);
  for (const [v, q] of [[2.75, .36], [3.4, .46], [4.2, .46], [4.9, .38]]) r.sperr(1.62, v, q);
  // Tropfen fallen genau in die Ringe
  const tg = new THREE.SphereGeometry(.013, 6, 5); tg.scale(1, 1.7, 1); const tm = new THREE.MeshBasicMaterial({ color: 0xa8e8f0, fog: false }), tropfen = new THREE.InstancedMesh(tg, tm, 5); tropfen.frustumCulled = false; r.gr.add(tropfen); const mx = new THREE.Matrix4(), von = tp.map(t => { const l = zw(w, .55, .8); haenge(t.u, t.v, l, .08, 9); return r.oben(t.u) + .06 - l; });
  r.welt.beweglich.push((zeit, dt, ky) => { if (Math.abs(ky - y0) > 5) return; tp.forEach((t, i) => { const T = t.T, z = T - (zeit + t.o) % T, fall = Math.sqrt(2 * (von[i] - .085) / 9.81), y = z < fall ? von[i] - 4.905 * (fall - z) ** 2 : von[i], g = z < fall ? 1 : Math.max(.01, 1 - (z - fall) * 1.2); mx.makeScale(g, g, g); mx.setPosition(t.p.x, y0 + y, t.p.z); tropfen.setMatrixAt(i, mx); }); tropfen.instanceMatrix.needsUpdate = true; });
  // Lichtnetz vom Wasser an Wand und Gewölbe
  const netz = mit(wandstoff({ rau: 1 }), 'lichtnetz', { durch: true, flaeche: 'diffuseColor=vec4(0.,0.,0.,1.);', leucht: 'float n1=abs(wn(vW*3.4+vec3(uZeit*.22,uZeit*.1,0.))-.5), n2=abs(wn(vW*3.9+vec3(4.,-uZeit*.17,uZeit*.12))-.5); float li=pow(1.-smoothstep(0.,.16,n1),2.)*(.4+.6*smoothstep(.2,0.,n2)); totalEmissiveRadiance+=vec3(.05,.30,.33)*li*.42*vColor.r*vColor.r;' }); netz.blending = THREE.AdditiveBlending; { const n = r.farbnetz(netz); n.ton = [1, 1, 1]; n.flaeche((s, t) => { const [u, y] = r.prof(.995 - .36 * s, .05), p = r.ort(u, 2.1 + 3.5 * t, y); return [p.x, p.y, p.z]; }, 14, 10, { nach: 'runter', schatten: (s, t) => Math.max(0, Math.sin(PI * t) * (1 - s)) }); }
  // Versteinerter Alltag links
  const alltag = (n, u, v, o = {}) => { const m = r.modelle[n]; if (m) r.t(m.g.clone(), stein, 0xffffff, u, v, o.y || 0, o.dreh || 0, o.g || 1, o); };
  alltag('hocker', -1.62, 3.55, { dreh: .5, g: 1.15 }); alltag('topf', -1.66, 3.55, { y: .5, g: 1.05 }); alltag('eimer', -1.42, 4.15, { dreh: 1.1, g: 1.05 }); alltag('kiste', -2.1, 4.2, { dreh: 1.35, g: 1.1 }); alltag('buecher', -2.08, 4.1, { y: .385, dreh: 1.2, g: 1.2 }); alltag('leiter', -2.32, 3.35, { dreh: PI / 2 + .1, g: 1.05, kipp: -.1 });
  for (const [u, v, y, l] of [[-1.5, 3.48, .5, .12], [-2.0, 4.38, .385, .2], [-1.42, 4.15, .3, .3]]) r.t(zapfen(l, .055, 7), sinter, hellS, u, v, y); r.sperr(-1.62, 3.55, .3); r.sperr(-1.42, 4.15, .24); r.sperr(-2.1, 4.2, .42);
  // Kalkschleier auf den Wänden, Pfützen
  const kalk = mit(wandstoff({ n: x.fels_n, nk: .7, rau: .3 }), 'kalkhaut', { durch: true, flaeche: 'float ka=wn(vW*vec3(2.6,.55,2.6)+8.)*.6+wn(vW*vec3(9.,1.6,9.))*.3+wn(vW*30.)*.12; diffuseColor.a=smoothstep(.54,.70,ka)*.9; if(diffuseColor.a<.01) discard; diffuseColor.rgb*=.6+.5*wn(vW*vec3(14.,3.,14.));' }); r.haut(kalk, 0xb4b8a8, 0, 1, 1.02, r.l - .02, 40, 14, .04); r.rueckhaut(kalk, 0xb4b8a8, -2.6, 2.6, 0, 18, 10, .04); r.tuerhaut(kalk, 0xb4b8a8);
  r.licht(1.6, 3.9, .35, [.2, 1.0, 1.15], 1.0, 3); r.licht(-1.2, 3.8, 1.2, [.9, .95, .8], .7, 2.4); r.licht(0, r.l - 1.2, 1.9, [.6, 1.0, 1.05], 1.1, 3);
  r.glut(1.75, 3.9, .95, 0x38c8d8, 2.0, .15); r.glut(0, r.l - .4, 2.2, 0x40b8cc, 2.8, .16); r.glut(-1.75, 3.9, .95, 0x58b8c0, 1.7, .08);
}
// ---------- 6 Salzkammer: rosa-weiß, fast feierlich ----------
function salz(r, M) {
  const w = r.w, x = r.welt.tex;
  const klar = mit(wandstoff({ rau: .09 }), 'salzklar', { flaeche: 'vec3 wd=inverseTransformDirection(normalize(vViewPosition),viewMatrix); float i1=wn((vW-wd*.09)*vec3(7.,11.,7.)), i2=wn((vW-wd*.2)*vec3(19.,31.,19.)); float sl=smoothstep(.25,.85,i1*.62+i2*.38), ka=smoothstep(.10,.0,min(vUv.x,1.-vUv.x)-vUv.y*.5); diffuseColor.rgb*=.34+.62*sl+.5*ka;', leucht: 'totalEmissiveRadiance+=(mix(vec3(.13,.045,.055),vec3(.36,.27,.26),sl*vColor.g)+vec3(.30,.24,.23)*ka)*(.18+.62*vColor.g)+vec3(.5,.40,.40)*rd*.45;' }); klar.defines.USE_UV = 1; klar.userData.ohneWurf = true;
  const kruste = mit(wandstoff({ n: x.erde_n, nk: .9, rau: .7 }), 'kruste', { flaeche: 'diffuseColor.rgb*=.66+.3*wn(vW*7.)+.22*wn(vW*44.); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.72,.70),wn(vW*2.3)*.8); float gz=step(.988,wh(floor(vW*170.)));', leucht: 'totalEmissiveRadiance+=vec3(.9,.8,.78)*gz*step(.72,fract(wh(floor(vW*170.)+3.)+dot(normalize(vViewPosition),vec3(3.1,2.3,1.7))*2.))+diffuseColor.rgb*.05;' });
  const haut = mit(wandstoff({ n: x.erde_n, nk: 1, rau: .6 }), 'salzhaut', { durch: true, flaeche: `vec3 vq=vec3(vW.x*.8+vW.y*.6,vW.y*.8-vW.x*.6,vW.z*.83+vW.y*.4+vW.x*.3); float sh=wn(vq*1.5+2.)*.50+wn(vq*4.7+vW*1.1)*.26+wn(vq*13.+vW*3.)*.13+wn(vq*37.)*.09+.16*(1.-smoothstep(0.,1.3,vW.y-(${HOEHE[r.e].toFixed(1)}))); diffuseColor.a=smoothstep(.27,.40,sh)*.97; if(diffuseColor.a<.01) discard; float bd=smoothstep(.28,.72,wn(vec3(vW.x*.45,vW.y*5.2+wn(vW*.8)*2.4,vW.z*.45))); diffuseColor.rgb*=mix(vec3(.50,.25,.24),vec3(.50,.43,.41),bd)*(.45+.75*smoothstep(.30,.75,sh))*(.82+.36*wn(vq*22.)); float gz=step(.99,wh(floor(vW*150.)));`, leucht: 'totalEmissiveRadiance+=vec3(.8,.7,.68)*gz*step(.75,fract(dot(normalize(vViewPosition),vec3(3.1,2.3,1.7))*2.+wn(vW*9.)*3.))+diffuseColor.rgb*.04;' });
  kruste.userData.ohneWurf = true;
  r.haut(haut, 0xffeeea, 0, 1, 1.02, r.l - .02, 44, 16, .05); r.rueckhaut(haut, 0xffeeea, -2.4, 2.4, 0, 18, 12, .05); r.tuerhaut(haut, 0xffeeea);
  bodenwelle(r, kruste, 0xf0dcd8, -1, .34, 1.4, 1.05, r.l - .03, .7); bodenwelle(r, kruste, 0xf0dcd8, 1, .34, 1.4, 1.05, r.l - .03, 3.9);
  // Kristall: kantiges Prisma mit schräger Spitze, Fuß im Ursprung, wächst entlang +y
  const kristall = (l, ra, n) => { const a = new THREE.CylinderGeometry(ra * .9, ra, l, n, 1, true); a.translate(0, l / 2, 0); const s = new THREE.ConeGeometry(ra * .9, ra * 1.5, n, 1, true), p = s.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, ra * .32); p.setZ(i, ra * .15); } s.translate(0, l + ra * .75, 0); const e = []; for (const g of [a, s]) { const q = g.toNonIndexed(), uv = q.attributes.uv, py = q.attributes.position; for (let i = 0; i < uv.count; i += 3) { const f = Math.floor(Math.min(uv.getX(i), uv.getX(i + 1), uv.getX(i + 2)) * n + .01), sp = i >= 0 && g === s; for (let k = i; k < i + 3; k++) { const oben = sp && py.getY(k) > l + .01; uv.setXY(k, oben ? .5 : uv.getX(k) * n - f, oben ? 1 : 0); } } q.computeVertexNormals(); e.push(q); } return e; };
  const flamme = wandstoff({ rau: 1, leucht: 0xffb050, eigen: 3 }); flamme.userData.ohneWurf = true; const auf = new THREE.Vector3(0, 1, 0), setz = (u, y, v, d, l, ra, n, f) => { const m = new THREE.Matrix4().compose(V(u, y, v), new THREE.Quaternion().setFromUnitVectors(auf, d.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(auf, w() * 6)), new THREE.Vector3(1, 1, 1)); const f0 = r.ort(u, v, y), ganz = l + ra * 1.5; for (const g of kristall(l, ra, n)) { g.applyMatrix4(m); r.t(g, klar, f, 0, 0, 0, 0, 1, { schatten: (X, Y, Z) => .22 + .85 * Math.pow(Math.min(1, Math.hypot(X - f0.x, Y - f0.y, Z - f0.z) / ganz), .8) }); } };
  const toene = [0xffe8e4, 0xffd0cc, 0xfff4f0, 0xf6b8b4]; const druse = (u, y, v, d, n, g, offen = .8) => { d = d.clone().normalize(); for (let i = 0; i < n; i++) { const k = i / n, a = i * 2.4, sp = Math.sqrt(k) * offen, q = new THREE.Vector3(d.x + Math.cos(a) * sp, d.y + Math.sin(a * 1.3) * sp * .8, d.z + Math.sin(a) * sp).normalize(), l = g * (1.05 - .72 * k) * zw(w, .7, 1.15); setz(u + Math.cos(a) * k * .28 * g, y, v + Math.sin(a) * k * .28 * g, q, l, l * zw(w, .09, .14) + .012, w() < .5 ? 6 : 4, F(toene[i % 4], zw(w, .75, 1.05))); } };
  druse(-2.0, .05, 3.6, new THREE.Vector3(.42, 1, .1), 26, 1.5, .75); druse(2.05, .05, 4.75, new THREE.Vector3(-.45, 1, .15), 24, 1.45, .75); druse(2.1, .05, 2.45, new THREE.Vector3(-.4, 1, 0), 16, .85); druse(-2.1, .05, 1.8, new THREE.Vector3(.4, 1, 0), 14, .7); druse(-2.2, .05, 5.35, new THREE.Vector3(.2, 1, .1), 16, .85, .6); r.sperr(-1.95, 3.6, .52); r.sperr(2.0, 4.75, .5); r.sperr(2.05, 2.45, .36); r.sperr(-2.05, 1.8, .32); r.sperr(-2.1, 5.35, .34);
  // Strahlenkranz über dem Bord, Wahrzeichen der Kammer
  for (let i = 0; i < 31; i++) { const t = i / 30, a = PI * (.03 + .94 * t), g = .74 + .58 * Math.sin(PI * t) * (i % 2 ? 1 : .62) + zw(w, -.06, .06); setz(Math.cos(a) * .16, 1.72 + Math.sin(a) * .1, r.l - .06, new THREE.Vector3(Math.cos(a), Math.sin(a) * .95, zw(w, .10, .38)), Math.min(g, 1.3), g * .08, i % 3 ? 6 : 4, F(toene[i % 4], zw(w, .85, 1.1))); } for (let i = 0; i < 14; i++) { const a = i * 2.4, q = Math.sqrt(i / 14) * .26; setz(Math.cos(a) * q, 1.78 + Math.abs(Math.sin(a)) * q, r.l - .08, new THREE.Vector3(Math.cos(a) * .6, .35 + Math.sin(a) * .5, 1), zw(w, .16, .3), zw(w, .035, .06), 4, 0xfff0ec); }
  // Balken quer durch den Raum, Zapfen an der Decke
  setz(-2.68, .68, 4.75, new THREE.Vector3(1.25, 1.5, -.25), 2.1, .13, 6, 0xffe0dc); setz(2.72, .9, 3.4, new THREE.Vector3(-1.2, 1.25, .35), 1.9, .11, 6, 0xffeae6); setz(2.6, .1, 5.7, new THREE.Vector3(-.5, 1.6, .1), 1.6, .1, 4, 0xf8c4c0);
  for (let i = 0; i < 13; i++) { const u = zw(w, -1.65, 1.65), v = zw(w, 1.6, 6.3); druse(u, r.oben(u) + .1, v, new THREE.Vector3(-u * .25, -1, 0), 7, Math.abs(u) < .8 ? .42 : .6, .7); }
  for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1, u = s * zw(w, 1.05, 2.3), v = zw(w, 1.3, 6.6), k = Math.pow(w(), 2) * .13 + .03; r.t(new THREE.BoxGeometry(k, k * zw(w, .7, 1.1), k), klar, F(toene[i % 4], .9), u, v, Math.max(0, wellenhoehe(r, u, v, .34, 1.4, s < 0 ? .7 : 3.9)) + k * .3, w() * 6, 1, { kipp: zw(w, -.5, .5), kippz: zw(w, -.5, .5) }); }
  r.stelle('kerzenhalter', -1.5, 4.7, { g: 1.9, hindernis: .12 }); r.stelle('kerzenhalter', 1.5, 3.65, { g: 1.9, hindernis: .12 });
  r.licht(0, r.l - 1.5, 2.2, [1.35, 1.12, 1.06], 1.05, 4.2); r.licht(0, 2.6, 2.3, [1.3, 1.08, 1.04], .9, 3.6);
  for (const [u, v] of [[-1.5, 4.7], [1.5, 3.65]]) { r.t(dreh([[.021, 0], [.020, .15], [.014, .165], [0, .16]], 9), M.tuch, 0xf6ead8, u, v, .355); r.t(dreh([[0, 0], [.009, .012], [.006, .035], [0, .055]], 7), flamme, 0xffffff, u, v, .53); r.glut(u, v, .56, 0xffb060, .7, .5); r.licht(u, v, .75, [1.5, .95, .55], .35, 2); }
  r.glut(0, r.l - .4, 2.15, 0xffd8d0, 2.6, .10); r.glut(-1.85, 3.6, .8, 0xffc0b8, 2.0, .15); r.glut(1.85, 4.75, 1.0, 0xffc0b8, 2.0, .15);
  funken(r, 70, 0xffe8e0, () => [zw(w, -2.1, 2.1), zw(w, .3, 2.2), zw(w, 1.4, 6.6)], { hoch: .5, weite: .1, tempo: .03, px: 4, staerke: .9 });
}
// ---------- 7 Flöz: Kohle, Druck, Glut ----------
function floez(r, M) {
  const w = r.w, x = r.welt.tex, y0 = HOEHE[r.e];
  const kopf = `float glutriss(vec3 p,float b){ float mk=wn(p*.9+2.); if(mk<.36) return 0.; vec3 q=p+(wn(p*4.1)-.5)*vec3(.36,.30,-.34)+(wn(p*15.)-.5)*vec3(.11,-.10,.10); float a=abs(wn(q*vec3(1.5,1.1,1.5))-.5), c=abs(wn(q*4.3+5.)-.5), m=smoothstep(.44,.66,mk); b*=.25+m; return max(smoothstep(b*.62,0.,a),smoothstep(b*.42,0.,c)*.5*m)*smoothstep(.36,.5,mk); }
    vec3 kohlglanz(vec3 p){ vec3 z=floor(vec3(dot(p,vec3(.80,.52,.30)),dot(p,vec3(-.45,.86,.22)),dot(p,vec3(.18,-.48,.86)))*vec3(12.,9.,12.)+(wn(p*7.)-.5)*1.3); return vec3(wh(z),wh(z+5.),wh(z+9.))-.5; }`;
  const puls = '(.72+.28*sin(uZeit*.9+vW.x*1.7+vW.z*1.3+vW.y))';
  const band = mit(wandstoff({ n: x.fels_n, nk: 1.6, rau: .3 }), 'floezband', { durch: true, kopf, flaeche: `float ho=vW.y-(${y0.toFixed(1)})+dot(vW.xz,vec2(.05,-.035))+.16*wn(vW*1.4)+.05*wn(vW*7.); float ma=smoothstep(.42,.47,ho)*smoothstep(1.02,.97,ho)+smoothstep(1.50,1.54,ho)*smoothstep(1.78,1.74,ho)+smoothstep(2.18,2.22,ho)*smoothstep(2.62,2.58,ho); float gl=glutriss(vW,.055); diffuseColor.a=clamp(max(ma,gl*.9),0.,1.); if(diffuseColor.a<.01) discard; vec3 kg=kohlglanz(vW); diffuseColor.rgb*=.35+1.1*pow(kg.x+.5,4.); roughnessFactor=.16+.5*(kg.y+.5);`, leucht: `normal=normalize(normal+kg*.55); totalEmissiveRadiance+=(vec3(1.3,.11,.008)*gl+vec3(1.5,.62,.10)*pow(gl,5.))*(.3+.7*ma)*${puls};` });
  const kohle = mit(wandstoff({ n: x.fels_n, nk: 1.2, rau: .3 }), 'kohle', { kopf, flaeche: 'vec3 kg=kohlglanz(vW*1.3); float gl=glutriss(vW*1.9+1.4,.10)*smoothstep(1.5,3.,vColor.g/max(.003,vColor.r)); diffuseColor.rgb=vec3(.022,.020,.021)*(.4+1.5*pow(kg.x+.5,4.)); roughnessFactor=.14+.5*(kg.y+.5);', leucht: `normal=normalize(normal+kg*.35); totalEmissiveRadiance+=(vec3(1.2,.10,.008)*min(gl,1.)+vec3(1.4,.55,.09)*pow(min(gl,1.),5.))*${puls};` });
  const eisen = mit(wandstoff({ rau: .5, metall: .45 }), 'eisen', { flaeche: 'float ro=wn(vW*13.)*.6+wn(vW*47.)*.4; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.075,.03),smoothstep(.4,.7,ro)); roughnessFactor=mix(.35,.95,ro);' });
  r.haut(band, 0x2a2826, 0, 1, 1.02, r.l - .02, 48, 16, .05); r.rueckhaut(band, 0x2a2826, -2.2, 2.2, 0, 22, 14, .05); r.tuerhaut(band, 0x2a2826);
  const K = [.028, .026, .026], KG = [.03, .10, .03];
  const klotz = (ra, saat) => { const g = new THREE.IcosahedronGeometry(ra, 1), p = g.attributes.position, h = (a, b, c) => { const q = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + saat * 9.1) * 43758.5; return q - Math.floor(q); }; for (let i = 0; i < p.count; i++) { const a = Math.round(p.getX(i) / ra * 50), b = Math.round(p.getY(i) / ra * 50), c = Math.round(p.getZ(i) / ra * 50), k = .72 + .5 * h(a, b, c); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .85, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
  const haufen = (u, v, n, weit, gr, y = 0, hoch = .3, glut = .4) => { for (let i = 0; i < n; i++) { const k = i / n, a = i * 2.4, q = Math.sqrt(k) * weit, ra = gr * zw(w, .5, 1.15) * (1.15 - .5 * k); r.t(klotz(ra, i + u * 7), kohle, w() < glut ? KG : K, u + Math.cos(a) * q, v + Math.sin(a) * q, y + (1 - k) * hoch + ra * .35, w() * 6); } };
  // Türstöcke: Stempel, Kappe, Verzug aus Brettern
  for (const v of [2.35, 4.35]) { for (const s of [-1, 1]) { r.t(rohr([[s * 1.86, -.05, v], [s * 1.78, 1.0, v + .02], [s * 1.62, 2.02, v]], .1, .088, 6, 9, .04), M.holz, F(0x94826e, zw(w, .8, 1.05))); r.t(rohr([[s * 1.7, 1.45, v], [s * 1.42, 1.8, v], [s * 1.16, 2.06, v]], .05, .05, 2, 7), M.holz, 0x8a6844); r.sperr(s * 1.84, v, .16); } r.t(rohr([[-1.82, 2.09, v], [0, 2.13 + (v > 4 ? -.05 : .02), v], [1.82, 2.1, v]], .11, .105, 8, 9, .05), M.holz, 0x94826e); }
  for (const [u, a, b, k] of [[-1.35, 2.2, 4.5, 0], [-1.02, 2.25, 4.45, .02], [-.2, 2.2, 4.5, -.012], [.62, 2.2, 3.7, .05], [1.0, 2.25, 4.5, 0], [1.38, 2.2, 4.5, .01], [-.6, 4.2, 6.15, 0], [.3, 4.25, 6.15, .015], [1.1, 4.2, 6.15, 0]]) r.t(brett(.26, .035, b - a, w), M.holz, F(0x7e7060, zw(w, .65, 1.1)), u, (a + b) / 2, 2.21, 0, 1, { kipp: k, kippz: zw(w, -.05, .05) });
  // Hunt auf dem Gleis links, voll mit Kohle, unten glimmt es
  const hu = -1.33, hv = 3.35, sp = .2; for (const s of [-1, 1]) { r.t(brett(.04, .055, 3.95, w), eisen, 0x4a4644, hu + s * sp, 3.05, .035); for (const d of [-.27, .27]) { r.t(new THREE.CylinderGeometry(.115, .115, .045, 16), eisen, 0x3c3836, hu + s * sp, hv + d, .2, 0, 1, { kippz: PI / 2 }); r.t(new THREE.CylinderGeometry(.14, .14, .014, 16), eisen, 0x34302e, hu + s * (sp - .03), hv + d, .2, 0, 1, { kippz: PI / 2 }); } } for (let v = 1.25; v < 5; v += .42) r.t(brett(.72, .04, .13, w), M.holz, 0x6a5238, hu, v, 0);
  for (const d of [-.27, .27]) r.t(rohr([[hu - .26, .2, hv + d], [hu, .2, hv + d], [hu + .26, .2, hv + d]], .02, .02, 2, 6), eisen, 0x3c3836);
  { const b0 = .25, b1 = .36, l0 = .42, l1 = .52, h0 = .29, h1 = .82; r.t(brett(.52, .05, .92, w), M.holz, 0x7a5c40, hu, hv, .26); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const t = (i + .5) / 4, y = h0 + (h1 - h0) * i / 4, kn = Math.atan2(b1 - b0, h1 - h0); r.t(brett(.028, (h1 - h0) / 4 - .006, 2 * (l0 + (l1 - l0) * t), w), M.holz, F(0x8a7a68, zw(w, .75, 1.1)), hu + s * (b0 + (b1 - b0) * t), hv, y, 0, 1, { kippz: -s * kn }); r.t(brett(2 * (b0 + (b1 - b0) * t), (h1 - h0) / 4 - .006, .028, w), M.holz, F(0x8a7a68, zw(w, .75, 1.1)), hu, hv + s * (l0 + (l1 - l0) * t), y, 0, 1, { kipp: -s * -kn * .9 }); }
    for (const s of [-1, 1]) for (const d of [-.3, .3]) r.t(brett(.012, h1 - h0 + .02, .05, w), eisen, 0x3a3634, hu + s * (b0 + b1) / 2 + s * .02, hv + d, h0, 0, 1, { kippz: -s * Math.atan2(b1 - b0, h1 - h0) }); for (const s of [-1, 1]) { r.t(brett(.035, .04, 2 * l1 + .06, w), eisen, 0x3a3634, hu + s * b1, hv, h1 - .01); r.t(brett(2 * b1 + .05, .04, .035, w), eisen, 0x3a3634, hu, hv + s * l1, h1 - .01); } haufen(hu, hv, 22, .32, .13, h1 - .14, .14, .5); }
  r.sperr(hu - .05, hv - .28, .42); r.sperr(hu - .05, hv + .28, .42);
  // Brocken rechts und in den Ecken
  haufen(1.72, 3.35, 15, .42, .24, 0, .34, .85); haufen(2.0, 5.35, 14, .32, .24, 0, .44, .85); haufen(-1.98, 5.3, 12, .30, .22, 0, .36, .8); haufen(1.7, 1.55, 7, .3, .18, 0, .15, .3); r.sperr(1.75, 3.35, .5); r.sperr(1.85, 5.3, .42); r.sperr(-1.9, 5.3, .42); r.sperr(1.75, 1.5, .34);
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, ra = zw(w, .015, .045); r.t(klotz(ra, i), kohle, K, s * zw(w, .85, 2.0), zw(w, 1.3, 5.6), ra * .4, w() * 6); }
  // Hacke am Stempel, Grubenlampe an der Kappe
  r.t(rohr([[1.42, .02, 2.62], [1.55, .5, 2.52], [1.66, .95, 2.45]], .02, .018, 3, 6), M.holz, 0xb08a5c); for (const [a, b] of [[2.62, 2.8], [2.3, 2.12]]) r.t(rohr([[1.665, .955, 2.46], [1.668, .92, a], [1.67, .78, b]], .026, .005, 5, 6), eisen, 0x6a6664); r.stelle('laterne', 1.02, 4.35, { y: 1.48, g: .8, dreh: .3 }); r.strick(M, [1.02, 2.06, 4.35], [1.02, 1.89, 4.35], .008, 0x3a3230); r.glut(1.02, 4.35, 1.68, 0xffa050, .9, .5);
  r.licht(1.35, 3.3, .7, [1.6, .42, .10], .9, 2.4); r.licht(1.5, 5.1, .8, [1.6, .42, .10], .9, 2.4); r.licht(-1.6, 5.0, .8, [1.6, .42, .10], .8, 2.2); r.licht(-1.2, 3.35, 1.25, [1.6, .5, .14], .6, 1.8); r.licht(1.0, 4.35, 1.65, [1.5, .85, .4], .5, 2);
  r.glut(0, r.l - .35, 1.9, 0xff5a18, 2.6, .13); r.glut(1.2, 3.3, .5, 0xff5010, .9, .10);
  funken(r, 60, 0xff8a30, () => { const [u, v] = [[1.7, 3.3], [1.85, 5.3], [-1.9, 5.3], [-1.33, 3.35], [0, 6.0]][Math.floor(w() * 5)]; return [u + zw(w, -.3, .3), .3, v + zw(w, -.3, .1)]; }, { hoch: 1.9, weite: .35, tempo: .34, px: 4, staerke: 1.6 });
}
const BAU = [null, vorrat, kaese, wein, wurzel, tropf, salz, floez];
export function richteRaeumeEin(welt, modelle) {
  const M = stoffe(welt), raum = [];
  for (let e = 1; e <= 7; e++) { const r = raum[e] = new Kammer(welt, modelle, e); BAU[e](r, M); r.fertig(); for (const o of r.gr.children) if (o.material?.userData.ohneWurf) o.castShadow = false; }
  // Einrichtung nur zeichnen, wenn man durch die Tür hineinsehen kann; sonst laufen alle sieben Räume mit
  welt.beweglich.push((zeit, dt, ky) => { for (let e = 1; e <= 7; e++) { const h = ky - HOEHE[e]; raum[e].gr.visible = h > -2.6 && h < 5.8; } });
}
