// Dinge auf dem Tablett, Teil B: Eichel, Eisen, Hut, Harz, Farn, Muschel, Geige, Raupe, Zwiebel und alles, was aus ihnen wird.
// Gebaut wird in Zentimetern; netz() rechnet am Ende in Meter um. Schauseite +z, Unterkante y=0.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { stoff, glas, wuerfel } from './stoff.js';

export const BAUER = {};
const B = BAUER, PI = Math.PI, Z = 0.01, { sin, cos, abs, min, max, pow, sqrt, exp, floor } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = f => new THREE.Color(f);
const klemm = (t, a = 0, b = 1) => min(b, max(a, t));
const stufe = (a, b, t) => { t = klemm((t - a) / (b - a)); return t * t * (3 - 2 * t); };
const mi = (a, b, t) => C(a).lerp(C(b), klemm(t));

// ---------- Werkzeugkasten ----------
const hs = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - floor(s); };
function rau(x, y = 0, z = 0) { // weiches Rauschen, -1..1
  const i = floor(x), j = floor(y), k = floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  const l = (s, t, w) => s + (t - s) * w;
  return 2 * l(l(l(hs(i, j, k), hs(i + 1, j, k), a), l(hs(i, j + 1, k), hs(i + 1, j + 1, k), a), b), l(l(hs(i, j, k + 1), hs(i + 1, j, k + 1), a), l(hs(i, j + 1, k + 1), hs(i + 1, j + 1, k + 1), a), b), c) - 1;
}
function faerbe(g, f) {
  const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3), fest = typeof f === 'function' ? null : C(f);
  for (let i = 0; i < p.count; i++) { const c = fest || f(p.getX(i), p.getY(i), p.getZ(i), n?.getX(i), n?.getY(i), n?.getZ(i)); const q = c.isColor ? c : C(c); a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
// Raster aus (u,v). zu: in u geschlossen. loch: [{c:Vector3,r}] schneidet echte Löcher mit glattem Rand.
function flaeche(nu, nv, fn, o = {}) {
  const U = o.zu ? nu : nu + 1, n = U * (nv + 1), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [], drin = new Array(n), w = V();
  for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i < U; i++, k++) {
    const u = i / nu, v = j / nv, p = fn(u, v); w.set(p[0], p[1], p[2]);
    let c = o.f ? o.f(u, v, p) : 0xffffff; if (!c.isColor) c = C(c);
    if (o.loch) for (const h of o.loch) { const d = w.distanceTo(h.c); if (d < h.r) { drin[k] = h; } if (d < h.r * 1.45) c = C(c).multiplyScalar(0.45 + 0.55 * stufe(h.r, h.r * 1.45, d)); }
    pos.set([w.x, w.y, w.z], k * 3); col.set([c.r, c.g, c.b], k * 3);
  }
  const rand = new Set();
  const drei = (a, b, c) => { if (drin[a] && drin[b] && drin[c]) return; for (const q of [a, b, c]) if (drin[q]) rand.add(q); idx.push(a, b, c); };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const i1 = o.zu ? (i + 1) % nu : i + 1, a = j * U + i, b = j * U + i1, c = (j + 1) * U + i1, d = (j + 1) * U + i; drei(a, b, d); drei(b, c, d); }
  for (const q of rand) { const h = drin[q]; w.set(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]).sub(h.c); const s = h.r / max(1e-3, w.length()); w.multiplyScalar(s).add(h.c); pos.set([w.x, w.y, w.z], q * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Drehkörper, prof [[r,y],…] von unten nach oben
function dreh(prof, seg, o = {}) {
  const k = new THREE.SplineCurve(prof.map(p => new THREE.Vector2(p[0], p[1])));
  return flaeche(seg, o.nv ?? prof.length * 2, (u, v) => { const q = k.getPoint(v), a = u * 2 * PI, r = max(0, q.x), p = [r * sin(a), q.y, r * cos(a)]; return o.ver ? o.ver(p, a, v, r) : p; }, { zu: true, f: o.f, loch: o.loch });
}
// Schlauch entlang von Punkten, Radius fest oder r(t)
function rohr(pk, r, seg = 20, rad = 7, f, flach = 1) {
  const k = pk.getPointAt ? pk : new THREE.CatmullRomCurve3(pk.map(p => p.isVector3 ? p : V(...p))), R = typeof r === 'function' ? r : () => r, fr = k.computeFrenetFrames(seg, false);
  const pos = [], nor = [], col = [], idx = [], n = V();
  const setz = (p, q, t, c) => { pos.push(p.x, p.y, p.z); nor.push(q.x, q.y, q.z); let e = f ? (typeof f === 'function' ? f(t, c) : f) : 0xffffff; if (!e.isColor) e = C(e); col.push(e.r, e.g, e.b); };
  for (let i = 0; i <= seg; i++) { const t = i / seg, p = k.getPointAt(t), rr = R(t); for (let j = 0; j <= rad; j++) { const a = j / rad * 2 * PI; n.set(0, 0, 0).addScaledVector(fr.normals[i], -cos(a)).addScaledVector(fr.binormals[i], sin(a) * flach).normalize(); setz(V().copy(p).addScaledVector(fr.normals[i], -cos(a) * rr).addScaledVector(fr.binormals[i], sin(a) * rr * flach), n, t, j / rad); } }
  for (let i = 1; i <= seg; i++) for (let j = 1; j <= rad; j++) { const a = (rad + 1) * (i - 1) + j - 1, b = (rad + 1) * i + j - 1, c = (rad + 1) * i + j, d = (rad + 1) * (i - 1) + j; idx.push(a, b, d, b, c, d); }
  for (const e of [0, seg]) { if (R(e / seg) < 0.02) continue; const m = pos.length / 3; setz(k.getPointAt(e / seg), n.copy(fr.tangents[e]).multiplyScalar(e ? 1 : -1), e / seg, 0); for (let j = 0; j <= rad; j++) { const q = (e * (rad + 1) + j) * 3; setz(V(pos[q], pos[q + 1], pos[q + 2]), n, e / seg, 0); if (j) e ? idx.push(m, m + j + 1, m + j) : idx.push(m, m + j, m + j + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
const ICO = {};
function ico(det) { if (!ICO[det]) { const g = new THREE.IcosahedronGeometry(1, det); g.deleteAttribute('uv'); g.deleteAttribute('normal'); ICO[det] = mergeVertices(g, 1e-4); } return ICO[det].clone(); }
// Ball mit Radius je Richtung: fn(d) -> r oder [x,y,z]
function ball(det, fn, f) {
  const g = ico(det), p = g.attributes.position, d = V();
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const r = fn(d); Array.isArray(r) ? p.setXYZ(i, ...r) : p.setXYZ(i, d.x * r, d.y * r, d.z * r); }
  g.computeVertexNormals(); return faerbe(g, f ?? 0xffffff);
}
// Gebrochener Stein aus Ebenen [nx,ny,nz,h]; p: Kantenschärfe; un: Unruhe
function felsen(det, eb, p = 26, f, un = 0, uk = 1) {
  const g = ico(det), q = g.attributes.position, nn = new Float32Array(q.count * 3), d = V(), n = V();
  for (let i = 0; i < q.count; i++) {
    d.fromBufferAttribute(q, i).normalize(); let s = 0; n.set(0, 0, 0); let mx = 0; const as = eb.map(e => { const a = max(0, (d.x * e[0] + d.y * e[1] + d.z * e[2]) / e[3]); mx = max(mx, a); return a; });
    eb.forEach((e, k) => { const a = as[k] / mx; s += pow(a, p); const w = pow(a, p - 1) / e[3]; n.x += e[0] * w; n.y += e[1] * w; n.z += e[2] * w; });
    const r = 1 / (mx * pow(s, 1 / p)) * (1 + un * rau(d.x * 3 * uk + 9, d.y * 3 * uk + 9, d.z * 3 * uk + 9)); n.normalize(); q.setXYZ(i, d.x * r, d.y * r, d.z * r); nn.set([n.x, n.y, n.z], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); return faerbe(g, f ?? 0xffffff);
}
function bruch(n, saat, [a, b, c], streu = 0.25) { const w = wuerfel(saat), l = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, r = sqrt(1 - y * y), t = i * 2.39996 + w() * 0.7, d = V(cos(t) * r + (w() - .5) * .4, y + (w() - .5) * .4, sin(t) * r + (w() - .5) * .4).normalize(); l.push([d.x, d.y, d.z, Math.hypot(a * d.x, b * d.y, c * d.z) * (1 - w() * streu)]); } return l; }
const quader = (a, b, c) => [[1, 0, 0, a], [-1, 0, 0, a], [0, 1, 0, b], [0, -1, 0, b], [0, 0, 1, c], [0, 0, -1, c]];
// Kugelhaufen: äußerste Oberfläche vieler Kugeln [x,y,z,r] vom Mittelpunkt aus
function haufen(det, ku, f) {
  const g = ico(det), q = g.attributes.position, nn = new Float32Array(q.count * 3), d = V(), n = V();
  for (let i = 0; i < q.count; i++) { d.fromBufferAttribute(q, i).normalize(); let b = 0.01, bk = null; for (const k of ku) { const e = d.x * k[0] + d.y * k[1] + d.z * k[2], w = e * e - (k[0] ** 2 + k[1] ** 2 + k[2] ** 2) + k[3] ** 2; if (w < 0) continue; const t = e + sqrt(w); if (t > b) { b = t; bk = k; } } q.setXYZ(i, d.x * b, d.y * b, d.z * b); if (bk) n.set(d.x * b - bk[0], d.y * b - bk[1], d.z * b - bk[2]).normalize(); else n.copy(d); nn.set([n.x, n.y, n.z], i * 3); }
  g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); return faerbe(g, f ?? 0xffffff);
}
function zus(...l) { // verschmelzen
  l = l.flat(9).filter(Boolean); let nv = 0, ni = 0; for (const g of l) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Float32Array(nv * 3).fill(1), ix = new Uint32Array(ni); let a = 0, b = 0;
  for (const g of l) { if (!g.attributes.normal) g.computeVertexNormals(); const k = g.attributes.position.count; p.set(g.attributes.position.array, a * 3); n.set(g.attributes.normal.array, a * 3); if (g.attributes.color) c.set(g.attributes.color.array, a * 3); if (g.index) { for (let i = 0; i < g.index.count; i++) ix[b++] = g.index.array[i] + a; } else for (let i = 0; i < k; i++) ix[b++] = i + a; a += k; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
}
function verform(g, fn) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...fn(p.getX(i), p.getY(i), p.getZ(i))); g.computeVertexNormals(); return g; }
const biege = (g, k) => verform(g, (x, y, z) => { const a = y * k, r = 1 / k + z; return [x, sin(a) * r, cos(a) * r - 1 / k]; });
const netz = (g, m, x = 0, y = 0, z = 0) => { g.scale(Z, Z, Z); const n = new THREE.Mesh(g, m); n.position.set(x * Z, y * Z, z * Z); return n; };
const grp = (...k) => { const g = new THREE.Group(); k.flat(9).filter(Boolean).forEach(c => g.add(c)); return g; };
const ort = (g, x, y, z) => { g.position.set(x * Z, y * Z, z * Z); return g; };
function boden(g) { const a = grp(g); a.updateMatrixWorld(true); g.position.y -= new THREE.Box3().setFromObject(a, true).min.y; return a; }
function mittig(g) { const a = grp(g); a.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(a, true); g.position.x -= (b.min.x + b.max.x) / 2; g.position.y -= b.min.y; g.position.z -= (b.min.z + b.max.z) / 2; return grp(a); }
const bunt = (o = {}) => stoff({ farbe: 0xffffff, farbe2: 0xcfc3b4, eckfarben: true, saat: 3, ...o });

// Zusatzmuster auf stoff(): 1 Jahresringe, 2 Adern, 3 Bernsteinkern, 4 Brillant, 5 Eigenlicht mal Eckfarbe
function muster(m, art, a = [0, 0, 0, 0], fa = 0xffffff, fb = fa) {
  const u = { jM: { value: art }, jE: { value: new THREE.Vector4(...a) }, jC: { value: C(fa) }, jD: { value: C(fb) } }, alt = m.onBeforeCompile; m.userData.muster = u;
  m.onBeforeCompile = (s, r) => {
    alt.call(m, s, r); Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float jM; uniform vec4 jE; uniform vec3 jC,jD;')
      .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
        if(jM<1.5){ float rr=length(vJ.xz)*jE.x+jn(vJ*55.)*jE.y+jn(vJ*160.)*jE.y*.3; float q=fract(rr); float j=smoothstep(0.,.7,q)*(1.-smoothstep(.86,1.,q)); float wa=jn(vec3(floor(rr)*3.7,1.,2.));
          diffuseColor.rgb=mix(diffuseColor.rgb, mix(jC,jD,wa*jE.w), j*jE.z*(.6+.4*wa)); }
        else if(jM<2.5){ vec3 q=vJ*jE.x; float a=jf(q+jn(q*.8+7.)*1.7); float v=1.-smoothstep(0.,jE.y,abs(a-.5)); float b=1.-smoothstep(0.,jE.y*.5,abs(jf(q*2.1+11.)-.47)); diffuseColor.rgb=mix(diffuseColor.rgb,jC,clamp(v*jE.z+b*jE.w,0.,1.)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #ifdef USE_COLOR
        if(jM>4.5) totalEmissiveRadiance*=vColor.rgb;
        #endif`)
      .replace('#include <opaque_fragment>', `
        if(jM>2.5&&jM<3.5){ float mt=abs(dot(normalize(vViewPosition),normal)); float wo=jf(vJ*jE.y); float un=smoothstep(.035,-.035,vJ.y); vec3 gl=mix(jC,jD,clamp(pow(mt,jE.x)*(.35+.95*wo)+un*.28*mt,0.,1.)); gl*=.62+.62*un; gl+=jD*pow(wo,5.)*mt*1.3; outgoingLight=outgoingLight*.2+gl*jE.z; }
        else if(jM>3.5&&jM<4.5){ vec3 nn=normal; vec3 q1=normalize(vec3(sin(nn.x*7.+1.),cos(nn.y*9.+vJ.y*4.),sin(nn.z*8.+2.))); vec3 q2=normalize(q1.yzx-q1*dot(q1,q1.yzx)); float z0=.5+.5*sin(dot(nn,vec3(17.,23.,13.))+jE.x);
          float t1=smoothstep(-.03,.03,dot(vJ,q1)*55.+1.4*sin(nn.x*11.+nn.y*5.)); float t2=smoothstep(-.03,.03,dot(vJ,q2)*70.+1.6*cos(nn.y*13.)); float h=mix(z0*.45,1.-.75*z0,t1); h=mix(h,h*.35+.05,t2*step(.45,z0)); h+=.45*t1*t2*step(z0,.4); h=clamp(h,0.,1.);
          vec3 reg=.5+.5*cos(6.283*(z0*1.7+t1*.3+vec3(0.,.33,.67))); float bl=smoothstep(.93,.99,.5+.5*sin(dot(nn,vec3(31.,19.,27.)))); outgoingLight=outgoingLight*.25+mix(jC,jD,h*h*(3.-2.*h))*jE.z+reg*jE.w*(t1*(1.-t2))*.8+vec3(bl)*.5; }
        else if(jM>5.5){ float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),jE.x); float h=max(0.,dot(normal,normalize(vec3(-.5,.62,.6)))); float gl=smoothstep(.972,.99,h)*.6+pow(h,18.)*.16; h=max(0.,dot(normal,normalize(vec3(.75,-.1,.5)))); gl+=pow(h,22.)*.10;
          diffuseColor.a=min(1.,diffuseColor.a+fr*jE.y+gl*jE.z); outgoingLight=outgoingLight*jE.w+jC*fr*.22+jD*gl*jE.z; }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'jahrgang-muster'; return m;
}

// ---------- Kleinteile ----------
const blattraster = (l, w, z, nt = 24, ns = 4, f) => flaeche(ns, nt, (u, v) => { const s = u * 2 - 1, b = w(v); return [s * b, v * l, z ? z(s, v, b) : -abs(s) * b * 0.25]; }, { f: f && ((u, v) => f(u * 2 - 1, v)) });
function eichenblatt(l = 6, b = 1.9, fa = 0x5c8a34, fb = 0x3c6a26, kr = 0.08, n = 4, tief = .5) {
  const w = v => 0.05 + b * pow(max(0, sin(PI * pow(v, 1.25))), 0.72) * (1 - tief * pow(abs(sin(PI * (v * n + 0.12))), 3.2));
  const g = blattraster(l, w, (s, v, bb) => -abs(s) * bb * 0.22 + 0.16 * sin(v * 17 + s) * s * s, 30, 4, (s, v) => abs(s) < 0.1 ? mi(fa, 0xe9e2a0, 0.55) : mi(fa, fb, abs(s) * 0.7 + 0.3 * rau(v * 9, s * 4)));
  return biege(g, kr);
}
function kiesel(s) { const g = ico(0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.85 + 0.35 * rau(p.getX(i) * 2.3 + s * 3.7, p.getY(i) * 2.3, p.getZ(i) * 2.3); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } const h = g.toNonIndexed(); h.computeVertexNormals(); return h; }
const brocken = (n, saat, wo, gr, f, det = 0) => { const w = wuerfel(saat), l = []; for (let i = 0; i < n; i++) { const s = gr * (0.5 + w()), p = wo(w, i), g = kiesel(saat + i); g.scale(s, s * 0.8, s).rotateY(w() * 6).translate(p[0], p[1] ?? s * 0.5, p[2]); if ((p[1] ?? 0) >= 0) { const q = g.attributes.position; for (let k = 0; k < q.count; k++) q.setY(k, max(0, q.getY(k))); } l.push(faerbe(g, f(w))); } return l; };
function erde(r, h, saat = 1, o = {}) {
  const g = dreh([[0, 0], [r * 0.93, 0], [r, h * 0.12], [r * 0.93, h * 0.45], [r * 0.62, h * 0.85], [r * 0.25, h * 1.0], [0, h]], 36, { nv: 14, ver: (p, a, v, q) => { const k = stufe(0.05, 0.2, v), n = rau(p[0] * 1.3 + saat * 7, p[1] * 1.3, p[2] * 1.3) * 0.32 + rau(p[0] * 3 + saat, p[1] * 3, p[2] * 3) * 0.16; return [p[0] * (1 + n * 0.25), max(0, p[1] + n * k * 0.9), p[2] * (1 + n * 0.25)]; }, f: (u, v) => mi(o.fa ?? 0x4a3422, o.fb ?? 0x2f2117, 0.5 + 0.5 * rau(u * 14, v * 7, saat)) });
  return zus(g, brocken(o.n ?? 14, saat + 20, w => { const a = w() * 6.28, q = r * (0.45 + w() * 0.6); return [cos(a) * q, h * max(0.05, 0.95 - pow(q / r, 2) * 0.9), sin(a) * q]; }, 0.3, w => mi(0x5a4430, 0x857564, w() * (w() > 0.7 ? 1 : 0.3))));
}
const erdstoff = () => bunt({ farbe2: 0xa8917c, korn: 130, rau: 0.95, relief: 1.6, menge: 0.5 });
// Funkelsterne: kleine Vierzacke, die an- und ausgehen
function funken(orte, gr = 0.7, farbe = 0xfff4d8) {
  const e = new THREE.OctahedronGeometry(1, 0), g = zus(e.clone().scale(0.09, 1, 0.09), e.clone().scale(1, 0.09, 0.09), e.clone().scale(0.2, 0.2, 0.2)), m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: farbe, emissiveIntensity: 2.2, transparent: true });
  g.scale(Z, Z, Z); const n = new THREE.InstancedMesh(g, m, orte.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), p = V(), s = V(); n.frustumCulled = false;
  const tick = z => { orte.forEach((o, i) => { const k = max(0.001, gr * (o[3] ?? 1) * pow(max(0, sin(z * 1.7 + i * 2.4)), 6)); M.compose(p.set(o[0] * Z, o[1] * Z, o[2] * Z), q.setFromEuler(eu.set(0, 0, z * 0.4 + i)), s.set(k, k, k)); n.setMatrixAt(i, M); }); n.instanceMatrix.needsUpdate = true; };
  tick(0.9); return { l: [n], tick };
}

// ---------- Eichel ----------
function eichelform(o = {}) {
  const tot = o.tot;
  const nuss = dreh([[0, -0.75], [0.1, -0.6], [0.2, -0.2], [0.85, 0.3], [1.75, 1.3], [2.25, 2.7], [2.3, 3.8], [2.05, 4.8], [1.4, 5.3], [0, 5.5]], o.grob ? 24 : 36, {
    nv: o.grob ? 14 : 24, ver: tot ? (p, a, v) => { const f = 0.93 - 0.05 * pow(abs(sin(a * 4.5 + p[1] * 0.3)), 0.5) - 0.05 * rau(p[0], p[1], p[2]); return [p[0] * f, p[1], p[2] * f]; } : null,
    loch: tot ? [{ c: V(...(o.loch ?? [0.4, 2.3, 2.1])), r: 0.62 }] : null,
    f: (u, v) => tot ? mi(0x8a6e4e, 0x55402c, 0.5 + 0.6 * rau(u * 16, v * 3)) : mi(mi(0xd89a4e, 0x9a5520, stufe(0.75, 0.25, v)), 0x6a3512, stufe(0.18, 0.02, v) + 0.35 * max(0, rau(u * 22, v * 1.5))) });
  const schuppe = flaeche(2, 3, (u, v) => { const s = u * 2 - 1; return [s * 0.5 * sin(PI * (0.2 + 0.75 * v)), v * 1.05 - 0.5, 0.26 * (1 - s * s * 0.8) * sin(PI * min(1, 0.15 + (1 - v) * 0.8))]; }, { f: (u, v) => mi(tot ? 0x9a8468 : 0xb89a66, tot ? 0x5e4a36 : 0x6d4f2c, v * 1.1) });
  const becher = [dreh([[1.6, 4.4], [2.3, 4.0], [2.62, 3.95], [2.8, 4.35], [2.78, 5.0], [2.4, 5.9], [1.5, 6.6], [0.5, 6.95], [0, 7]], 30, { nv: 14, f: () => tot ? 0x5e4a36 : 0x74552f })];
  const kurve = new THREE.SplineCurve([[2.66, 4.1], [2.84, 4.6], [2.72, 5.3], [2.2, 6.1], [1.4, 6.65], [0.6, 6.95]].map(p => new THREE.Vector2(...p)));
  for (let r = 0; r < 8; r++) { const q = kurve.getPoint(r / 7.3), t = kurve.getTangent(r / 7.3), n = Math.round(q.x * (o.grob ? 4.6 : 7.2)) + 2, nei = Math.atan2(-t.x, t.y); for (let i = 0; i < n; i++) { const a = (i + (r % 2) * 0.5) / n * 2 * PI + 0.05 * rau(i, r), s = (0.72 + q.x * 0.12) * (o.grob ? 1.45 : 1); becher.push(schuppe.clone().scale(s, s, s).rotateX(-nei - 0.12).translate(0, q.y, q.x).rotateY(a)); } }
  const stiel = rohr([[0, 6.8, 0], [0.1, 7.7, 0.1], [0.5, 8.6, 0.2], [0.75, 9.4, 0.1]], t => 0.3 - 0.08 * t + (t > 0.9 ? 0.08 : 0), 10, 7, tot ? 0x5a4632 : 0x7d6236);
  return { nuss, becher: zus(becher, stiel) };
}
B.eichel = () => {
  const e = eichelform(), blatt = zus(eichenblatt(11.5, 3.3, 0x7fae40, 0x4c7a2c, -0.03, 4, .66), rohr([[0, 0.2, 0], [0.05, -0.6, 0.06], [0.4, -1.3, 0.1]], 0.13, 6, 5, 0xb5a45a)).rotateX(-1.6).rotateY(4.4).translate(-5.6, 0.75, 1.5);
  const e1 = grp(netz(e.nuss, muster(bunt({ korn: 90, maserung: 1, menge: 0.35, rau: 0.28, relief: 0.15, farbe2: 0xb89070 }), 6, [3, 0, .5, 1], 0x000000, 0xffe8c8)), netz(e.becher, bunt({ korn: 140, rau: 0.85, relief: 0.8 }))); e1.rotation.set(0.12, -0.35, 1.05, 'YZX');
  const g = mittig(e1); g.position.set(.004, .002, -.02); return grp(g, netz(blatt, bunt({ doppel: true, korn: 60, rau: 0.6, relief: 0.4 })));
};
B.taubeichel = () => {
  const e = eichelform({ tot: true, loch: [-0.5, 2.3, 2.15] }), dunkel = stoff({ farbe: 0x120c08, rau: 1, relief: 0 });
  const made = ort(grp(netz(zus(rohr([[0, 0, -.6], [0, 0, .3], [0.05, .35, .85], [-.1, 1.0, .95], [.15, 1.55, 1.15]], t => .34 - .04 * abs(sin(t * 20)) - .06 * t, 20, 8, 0xf4e2b6), ball(2, d => [d.x * .36 + .18, d.y * .33 + 1.7, d.z * .36 + 1.2], 0x9a5226), [-1, 1].map(s => ball(1, d => [.18 + s * .19 + d.x * .08, 1.8 + d.y * .08, 1.5 + d.z * .07], 0x120c08))), bunt({ rau: .5, korn: 90, relief: .1 }))), -.5, 2.3, 2.0); made.rotation.z = -1.1;
  const innen = grp(netz(e.nuss, bunt({ doppel: true, korn: 80, maserung: 1, menge: 0.5, rau: 0.8, relief: 0.8, farbe2: 0xc0b098 })), netz(ball(3, d => [d.x * 1.6, d.y * 2.1 + 2.6, d.z * 1.6]), dunkel), netz(rohr([[-1.55, 0.7, .75], [-1.8, 1.5, 1.05], [-1.7, 2.2, 1.35], [-1.95, 3.0, 1.1], [-1.75, 3.8, 1.3], [-1.7, 4.7, 1.05]], t => 0.17 * sin(PI * t) + 0.01, 16, 4), dunkel), made); innen.rotation.y = .75;
  const nuss = grp(innen); nuss.rotation.set(0, -0.3, 1.3, 'YZX');
  const kappe = grp(netz(e.becher, bunt({ doppel: true, korn: 140, rau: 0.95, relief: 0.8 }), 0, -5.2, 0), netz(dreh([[0, 6.0], [1.5, 5.7], [2.3, 4.8], [2.62, 3.98]], 26, { nv: 7, f: (u, v) => mi(0x3a281a, 0xb89e78, v * v) }), bunt({ doppel: true, korn: 110, rau: 1, relief: .6 }), 0, -5.2, 0)); kappe.rotation.set(3.95, .35, 0, 'YXZ');
  const a = mittig(nuss), b = mittig(kappe); a.position.set(0.027, 0, 0.012); b.position.set(-0.034, 0, -0.008);
  const g = grp(a, b, netz(zus(brocken(9, 4, w => [1 + w() * 5, 0.1, 4 + w() * 1.6], 0.2, () => 0xb89c74)), bunt({ rau: 1 }))); g.userData.tick = (z, dt, t) => { made.rotation.x = .16 * sin(z * 2.1); made.position.z = (2.0 + .25 * sin(z * 1.1)) * Z; nuss.rotation.x = .02 * sin(z * 19) * max(0, sin(z * 1.7)) * (.4 + t); }; return g;
};
B.eichling = () => {
  const e = eichelform({ grob: true }), gruen = bunt({ doppel: true, korn: 60, rau: 0.55, relief: 0.35 });
  const eg = grp(netz(e.nuss, bunt({ korn: 90, maserung: 1, menge: 0.35, rau: 0.35, relief: 0.2, farbe2: 0xb89070 })), netz(e.becher, bunt({ korn: 140, rau: 0.85, relief: 0.8 }))); eg.scale.setScalar(0.6); eg.rotation.set(0.1, -0.5, 1.45, 'YZX'); ort(eg, -1.6, 3.3, 1.7);
  const keim = netz(rohr([[-1.1, 3.25, 1.95], [-0.2, 3.2, 1.95], [0.55, 3.5, 1.3], [0.35, 4.9, 0.4], [0.1, 7, 0.1], [0.25, 10.4, 0]], t => 0.34 - 0.14 * t, 26, 8, t => mi(0xa8583a, 0x86a046, t * 1.1)), bunt({ korn: 90, rau: 0.5, relief: 0.2 }));
  const kopf = ort(grp(), 0.25, 10.2, 0), setz = (l, b, ry, rz, rx, kr) => { const g = netz(zus(eichenblatt(l, b, 0x86b944, 0x4f8a2c, kr), rohr([[0, 0.2, 0], [0, -0.3, -0.05]], 0.12, 2, 5, 0xb5c46a)).rotateX(rx).rotateZ(rz).rotateY(ry), gruen); kopf.add(g); };
  setz(8, 2.4, 0.15, -0.95, 0.35, 0.13); setz(7.4, 2.25, -0.2, 0.9, 0.35, 0.13); setz(3, 0.8, 0, 0.1, -0.15, 0.05);
  const g = grp(netz(erde(5, 2.9, 3), erdstoff()), netz(zus(rohr([[-1.0, 3.2, 1.95], [-0.1, 3.0, 2.7], [0.7, 2.3, 4.1], [0.9, 1.3, 5.0], [0.5, 0.4, 5.5]], t => 0.24 * (1 - t) + 0.03, 12, 6, 0xd9c49a)), bunt({ rau: 0.7 })), eg, keim, kopf);
  g.userData.tick = (z, dt, q) => { kopf.rotation.z = sin(z * 1.3) * (0.03 + q * 0.06); kopf.rotation.x = sin(z * 0.9 + 1) * 0.03; }; return g;
};
B.eiche = () => {
  const rinde = (t, c) => mi(0x7d644c, 0x453427, 0.5 + 0.5 * rau(c * 9, t * 6)), w = wuerfel(11);
  const st = [rohr([[0.1, 1.8, 0], [-0.15, 4.4, 0.1], [0.35, 6.6, 0], [0.15, 9.2, -0.1], [0.5, 13, 0]], t => 1.25 * pow(1 - t, 0.8) * (1 + 0.55 * exp(-t * 14)) + 0.12, 16, 10, rinde)];
  const as = [[[0.2, 6.4, 0], [2, 7.9, 0.9], [4.0, 8.5, 1.5], [5.6, 9.6, 1.2]], [[0.1, 7.2, 0], [-1.8, 8.6, 0.6], [-3.7, 9.0, 1.2], [-4.9, 10.2, 0.8]], [[0.2, 8.2, 0], [1.4, 10.2, -1], [2.8, 12, -1.6]], [[0.1, 8.4, 0], [-1.1, 10.6, -0.9], [-2.4, 12.4, -1.4]], [[0, 7.5, 0.3], [0.2, 9, 2], [0.4, 10.2, 3.4]]];
  as.forEach(a => st.push(rohr(a, t => 0.55 * (1 - t) + 0.12, 7, 6, rinde)));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.3, r = 3.6 + w() * 0.8; st.push(rohr([[cos(a) * 0.7, 3.5, sin(a) * 0.7], [cos(a + .1) * 1.9, 3.35, sin(a + .1) * 1.9], [cos(a + .3) * r, 2.1, sin(a + .3) * r], [cos(a + .2) * (r + .35), 0.8, sin(a + .2) * (r + .35)]], t => 0.42 * (1 - t) + 0.07, 7, 5, rinde)); }
  const kr = [[0.3, 15.0, 0, 2.7], [3.1, 13.2, -0.6, 2.4], [-2.9, 13.5, -0.4, 2.5], [5, 10.9, 0.4, 1.8], [-5, 10.8, 0.5, 1.95], [0.4, 11.9, 2.8, 2.35], [0.2, 12, -2.9, 2.5], [2.9, 11.2, 2.2, 1.6], [-2.7, 10.9, 2.6, 1.8]];
  const kern = kr.map(k => ball(1, d => [k[0] + d.x * k[3] * 0.84, k[1] + d.y * k[3] * 0.72, k[2] + d.z * k[3] * 0.84], (x, y) => mi(0x22401a, 0x3c6426, (y - 9) / 8)));
  const pos = [], nor = [], col = [], idx = [], reihe = [[0, 0.04], [0.4, 0.3], [0.62, 0.2], [0.98, 0.4], [1.4, 0.06]], p = V(), n = V(), m = V(0.2, 11, 0);
  for (const k of kr) for (let i = 0, an = Math.round(k[3] * k[3] * 9.6); i < an; i++) {
    const y = 1 - 1.72 * (i + 0.5) / an, r = sqrt(max(0, 1 - y * y)), a = i * 2.39996 + w() * .6; n.set(cos(a) * r, y, sin(a) * r); const o = V(k[0] + n.x * k[3], k[1] + n.y * k[3] * 0.85, k[2] + n.z * k[3]);
    const auf = V(w() - 0.5, -.75, w() - 0.5).addScaledVector(n, .5).normalize(), bl = n.clone().addScaledVector(V(w() - .5, w() * .6, w() - .5), 0.6).normalize(); auf.addScaledVector(bl, -auf.dot(bl)).normalize(); const se = V().crossVectors(auf, bl), s = 0.78 + w() * 0.32, b0 = pos.length / 3;
    const fn = V().copy(o).sub(m).multiply(V(1, 0.9, 1)).normalize().addScaledVector(n, 1.1).normalize(), tief = klemm((o.y - 8.5) / 9 + .18 * n.y), gelb = w(), c = gelb > 0.965 ? C(0xcf9a38) : mi(mi(0x3a6a22, 0x7fa83c, tief), 0xa8bf4a, w() * 0.4).multiplyScalar(0.72 + 0.4 * w());
    for (const [yy, b] of reihe) for (const sx of [-1, 1]) { p.copy(o).addScaledVector(auf, (yy - 0.6) * s).addScaledVector(se, sx * b * s).addScaledVector(bl, (.22 - .5 * pow(yy - .6, 2) - b * 0.25) * s); pos.push(p.x, p.y, p.z); nor.push(fn.x, fn.y, fn.z); const h = 1.1 - 0.28 * yy; col.push(c.r * h, c.g * h, c.b * h); }
    for (let j = 0; j < 4; j++) { const a0 = b0 + j * 2; idx.push(a0, a0 + 1, a0 + 3, a0, a0 + 3, a0 + 2); }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); lg.setIndex(idx);
  const krone = grp(netz(zus(kern, lg), bunt({ doppel: true, korn: 60, rau: 0.65, relief: 0.2, farbe2: 0xdfe0c0 }))), holz = bunt({ korn: 110, maserung: 0.6, rau: 0.9, relief: 1.2 });
  const schaukel = ort(grp(netz(zus([-1, 1].map(s => rohr([[s * .62, .2, 0], [s * .62, -3.5, 0]], .05, 1, 4, 0xe8d4a4)), quaderlein([0, -3.65, 0], [0, -3.47, 0], 1.75, 1.75, .75, .75, 0xc88a4a)), bunt({ rau: .8, korn: 90 }))), 4.35, 8.55, 1.5); schaukel.rotation.y = -.35;
  const g = grp(netz(erde(4.6, 3.7, 5, { n: 10 }), erdstoff()), netz(zus(st), holz), krone, schaukel); krone.position.set(0.002, 0.06, 0); krone.children[0].position.set(-0.002, -0.06, 0);
  g.userData.tick = (z, dt, t) => { krone.rotation.z = sin(z * 1.1) * (0.006 + 0.03 * t); krone.rotation.x = sin(z * 0.8 + 2) * 0.008; schaukel.rotation.x = sin(z * 2.6) * (.12 + .4 * t); }; return g;
};

// ---------- Holzscheit und was daraus wird (Achse y, wird hingelegt) ----------
function scheit(o = {}) {
  const L = 4.9, R = 3.2, sa = 4;
  const rad = (a, y) => R * (1 + 0.05 * sin(a * 2 + 1) + 0.03 * sin(a * 3)) + (o.glattrinde ? 0.5 : 1) * (0.2 * pow(abs(rau(a * 3.9 + sa, y * 0.32, 2)), 0.6) * Math.sign(rau(a * 3.9 + sa, y * 0.32, 2)) + 0.1 * rau(a * 9, y * 0.8, 5));
  const naht = (a, f) => a > 5.9 ? f(a) * (1 - (a - 5.9) / 0.383) + f(a - 2 * PI) * ((a - 5.9) / 0.383) : f(a);
  const rf = (a, y) => naht(a, q => rad(q, y)), ende = a => o.zackig ? L - 0.5 + naht(a, q => 1.5 * rau(q * 2.6 + 3, 1) + 0.6 * rau(q * 7, 4)) : L;
  const rinde = flaeche(52, 11, (u, v) => { const a = u * 2 * PI, y = -L + v * (ende(a) + L), r = rf(a, y) * (o.zackig && v > 0.99 ? 0.93 : 1); return [r * sin(a), y, r * cos(a)]; }, { zu: true, loch: o.loch, f: (u, v, p) => { const h = Math.hypot(p[0], p[2]); return mi(o.r2 ?? 0x2e2219, o.r1 ?? 0x7a624a, (h - R * 0.95) / (R * 0.16) + 0.25 * rau(p[0] * 2, p[1], p[2] * 2)); } });
  const ri = o.hohl ?? 0;
  const schnitt = flaeche(52, 6, (u, v) => { const a = u * 2 * PI, e = ende(a), r0 = rf(a, e) - 0.02, rk = r0 - 0.42; let r, y; if (v < 0.17) { r = r0; y = e; } else if (v < 0.34) { r = rk + 0.06; y = e + 0.02; } else if (v < 0.51) { r = rk; y = e + (o.zackig ? 0.25 : 0.14); } else { const t = (v - 0.5) / 0.5; const inn = ri ? ri * (1 + 0.25 * rau(sin(a) * 2, cos(a) * 2, 3)) : 0; r = rk + (inn - rk) * t; y = e + 0.14 + (o.zackig ? 0.9 * rau(sin(a) * r * 1.3, cos(a) * r * 1.3, 9) - t * 0.9 : 0); } return [r * sin(a), y, r * cos(a)]; }, { zu: true, f: (u, v) => v < 0.4 ? C(o.r2 ?? 0x2e2219) : v < 0.55 ? C(o.s1 ?? 0xb98e58).multiplyScalar(0.8) : mi(o.s1 ?? 0xb98e58, o.s2 ?? 0x9a6a3a, (v - 0.55) * 1.6) });
  const hinten = flaeche(26, 2, (u, v) => { const a = u * 2 * PI, r = rf(a, -L) * (1 - v); return [-r * sin(a), -L, r * cos(a)]; }, { zu: true, f: () => o.s2 ?? 0x9a6a3a });
  return { rinde, schnitt, hinten, rf, L, R };
}
const legen = (kinder, dreh = -0.62) => { const i = grp(kinder); i.rotation.set(PI / 2, 0, 0); const a = grp(i); a.rotation.y = dreh; const b = boden(a); return b; };
const aststumpf = (s1, r1, r2) => { const p = [[2.1, -0.6, -1.9], [3.0, -0.1, -2.9], [3.7, 0.5, -3.9]]; return rohr(p, t => 1.05 - 0.25 * t, 6, 12, (t, c) => mi(r1, r2, 0.5 + 0.5 * rau(c * 9, t * 3))); };
B.holz = () => {
  const s = scheit(), ax = V(3.7 - 3.0, 0.6, -1).normalize(), sch = new THREE.CircleGeometry(0.74, 16); sch.deleteAttribute('uv'); sch.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), ax)).translate(3.7 + ax.x * .03, 0.5 + ax.y * .03, -3.9 + ax.z * .03);
  const rinde = netz(zus(s.rinde, s.hinten, aststumpf(0, 0x7a624a, 0x2e2219)), bunt({ korn: 95, maserung: 0.8, rau: 0.95, relief: 1.5, farbe2: 0xa8988a }));
  const holz = netz(zus(s.schnitt, faerbe(sch, 0xc89b62)), muster(bunt({ korn: 120, rau: 0.7, relief: 0.3, menge: 0.3, farbe2: 0xe6d3b4 }), 1, [330, 0.9, 0.75, 0.6], 0x7d4f26, 0x9a6a38));
  const ri = []; for (const [a, l, b] of [[0.5, 2.5, 0.16], [2.4, 1.5, 0.1], [4.3, 1.9, 0.09]]) ri.push(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-b, 0, l, b, 0, l, 0.02, 0, 0.1], 3)).rotateY(a).translate(0, s.L + 0.165, 0));
  return legen([rinde, holz, netz(zus(ri), stoff({ farbe: 0x2a1809, rau: 1, relief: 0, doppel: true }))]);
};
const splitter = (o, n, saat) => { const w = wuerfel(saat), l = []; for (let i = 0; i < n; i++) { const g = felsen(1, quader(0.22 + w() * 0.5, 0.18 + w() * 0.25, 0.2 + w() * 0.35), 16), a = -0.4 + w() * 2.2, r = 3.2 + w() * 2.9; g.rotateY(w() * 6).rotateZ((w() - .5) * .6).translate(sin(a) * r * 1.05 + 0.3, 0.22, cos(a) * r * 0.9 + 0.8); l.push(faerbe(g, mi(o[0], o[1], w()))); } return zus(l); };
B.morschholz = () => {
  const o = { zackig: true, hohl: 1.7, r1: 0xb8a48c, r2: 0x5a4a3c, s1: 0xc8a880, s2: 0x7a5a40, loch: [{ c: V(-1.4, 1.6, -2.8), r: 1.35 }, { c: V(1.9, -2.2, -2.7), r: 0.85 }, { c: V(3.0, 2.6, 0.7), r: 0.7 }] }, s = scheit(o);
  const innen = dreh([[1.6, -4.8], [1.9, -2], [1.8, 1], [2.1, 3.2], [1.9, 4.4]], 22, { nv: 8, ver: p => { const f = 1 + 0.18 * rau(p[0] * 1.4, p[1] * 0.8, p[2] * 1.4); return [p[0] * f, p[1], p[2] * f]; }, f: (u, v) => mi(0x22160e, 0x5a3f2a, v * v) });
  const m = bunt({ doppel: true, korn: 85, maserung: 0.7, rau: 1, relief: 1.9, menge: 0.5, farbe2: 0x9a8a78 });
  const g = legen([netz(zus(s.rinde, s.hinten, s.schnitt, innen), m)]); g.add(netz(splitter([0xa98a66, 0x5e4430], 18, 8), bunt({ korn: 120, rau: 1, relief: 1.2 }))); 
  const assel = [dreh([[0, -0.75], [0.36, -0.55], [0.48, 0], [0.36, 0.5], [0, 0.7]], 10, { nv: 9, ver: (p, a, v) => [p[0] * (1 - 0.1 * (sin(v * 40) > 0)), p[1], max(-0.02, p[2]) * 0.8], f: (u, v) => sin(v * 40) > 0 ? 0x4a4b50 : 0x7c7d82 })]; for (const x of [-1, 1]) assel.push(rohr([[x * 0.1, 0.6, 0.1], [x * 0.35, 0.95, 0.2], [x * 0.6, 1.1, 0.05]], 0.035, 5, 3, 0x55565a));
  g.add(netz(zus(assel).rotateX(-PI / 2).rotateY(0.7), bunt({ rau: 0.45, korn: 100 }), 4.6, 0.02, 4.4)); return g;
};
const pilzchen = (h, r, o = {}) => { const b = o.bieg ?? 0.3, k = [[0, 0, 0], [b * 0.2, h * 0.4, 0.1], [b, h * 0.95, 0]]; return [rohr(k, t => r * 0.2 * (1.25 - 0.4 * t), 7, 7, t => mi(o.st1 ?? 0xcfe8b0, o.st2 ?? 0xf0ffd8, t)), dreh([[r * 0.18, h * 0.93], [r * 0.7, h * 0.9 - r * 0.02], [r, h * 0.88], [r * 0.97, h * 0.92 + r * 0.1], [r * 0.6, h * 0.92 + r * 0.55], [0, h * 0.92 + r * 0.72]], 16, { nv: 9, f: (u, v) => v < 0.35 ? mi(o.la ?? 0xd8ffc0, o.lb ?? 0x9fdc80, 0.5 + 0.5 * cos(u * PI * 32)) : mi(o.k1 ?? 0x8fe070, o.k2 ?? 0x4fae50, (v - 0.35) * 1.4) }).translate(b, 0, 0)]; };
B.leuchtholz = () => {
  const s = scheit({ zackig: true, hohl: 1.75, r1: 0x5c4a38, r2: 0x1c1510, s1: 0x5d4a30, s2: 0x38402a, loch: [{ c: V(-1.4, 1.6, -2.8), r: 1.1 }] });
  const rinde = netz(zus(s.rinde, s.hinten), bunt({ doppel: true, korn: 150, maserung: 1.4, rau: 0.95, relief: 1.6, menge: 0.36, weich: 0.07, farbe2: 0x86a070, leucht: 0.55, leuchtFarbe: 0x59ff62, leuchtFlecken: true }));
  const innen = dreh([[1.6, -4.8], [1.9, -2], [1.8, 1], [2.0, 3.2], [1.95, 4.4]], 22, { nv: 7, ver: p => { const f = 1 + 0.16 * rau(p[0] * 1.4, p[1] * 0.8, p[2] * 1.4); return [p[0] * f, p[1], p[2] * f]; }, f: () => 0x3a5a30 });
  const glut = netz(zus(innen, s.schnitt), bunt({ doppel: true, korn: 210, maserung: 1.6, rau: 0.9, relief: 1.4, menge: 0.45, weich: 0.3, farbe2: 0x9ad080, leucht: 0.7, leuchtFarbe: 0x4dff58, leuchtFlecken: true }));
  const w = wuerfel(5), faeden = []; for (let i = 0; i < 9; i++) { let a = 2.2 + w() * 3.4, y = 4.2 - w() * 1.5; const p = []; for (let k = 0; k < 6; k++) { p.push([sin(a) * (s.rf((a + 6.283) % 6.283, y) + 0.06), y, cos(a) * (s.rf((a + 6.283) % 6.283, y) + 0.06)]); a += (w() - .5) * 0.6; y -= 0.6 + w() * 0.9; } faeden.push(rohr(p, t => 0.085 * (1 - t * 0.7), 16, 4, 0xffffff)); }
  const licht = stoff({ farbe: 0x9fe88a, farbe2: 0xd6ffc0, eckfarben: true, korn: 90, rau: 0.5, relief: 0.1, leucht: 1.15, leuchtFarbe: 0x58ff66 });
  const g = legen([rinde, glut, netz(zus(faeden), licht)]);
  const pm = muster(bunt({ korn: 80, rau: 0.45, relief: 0.1, leucht: 0.42, leuchtFarbe: 0x9cff9a }), 5);
  const pi = netz(zus([[0.9, 6.35, -0.2, 2.7, 1.15, 0.3], [-0.9, 6.2, 0.7, 1.9, 0.8, -0.35], [2.4, 5.75, -1.9, 2.1, 0.85, 0.45], [-4.3, 0, 2.6, 2.0, 0.85, -0.3], [-5.1, 0, 1.5, 1.3, 0.55, -0.2]].map(([x, y, z, h, r, b]) => zus(pilzchen(h, r, { bieg: b })).translate(x, y, z))), pm);
  g.add(pi); g.userData.tick = z => { const p = 0.85 + 0.25 * sin(z * 1.1); licht.emissiveIntensity = 1.15 * p; glut.material.emissiveIntensity = 0.7 * p; pm.emissiveIntensity = 0.42 * (0.85 + 0.2 * sin(z * 1.1 + 1)); }; return g;
};
B.steinholz = () => {
  const s = scheit({ glattrinde: true, r1: 0x9a958c, r2: 0x4d4a48, s1: 0xd8a070, s2: 0xa03a28 });
  const rinde = netz(zus(s.rinde, s.hinten, aststumpf(0, 0x9a958c, 0x55504c)), bunt({ korn: 80, maserung: 0.5, rau: 0.8, relief: 1.2, farbe2: 0xb0a494 }));
  const face = netz(s.schnitt, muster(stoff({ farbe: 0xffe2c0, farbe2: 0xa8b4c0, eckfarben: true, korn: 55, menge: 0.42, weich: 0.25, rau: 0.12, relief: 0.05, saat: 7 }), 1, [235, 1.3, 0.95, 1.2], 0x5a1a14, 0xf3dfb8));
  const w = wuerfel(3), kr = []; for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.95 * sqrt((i + .5) / 17), h = 0.16 + w() * 0.3, d = .13 + w() * .08; kr.push(new THREE.CylinderGeometry(0.001, d, 0.2, 6, 1).translate(0, h + .1, 0), new THREE.CylinderGeometry(d, d, h, 6, 1).translate(0, h / 2, 0)); kr.slice(-2).forEach(g => { g.deleteAttribute('uv'); g.rotateX((w() - .5) * 0.9).rotateZ((w() - .5) * .9).translate(cos(a) * r, s.L + 0.05, sin(a) * r); }); }
  const k = netz(zus(kr), stoff({ farbe: 0xd8c4f4, farbe2: 0x8a68c0, kantig: true, korn: 100, rau: 0.1, relief: 0, leucht: 0.1, leuchtFarbe: 0xa080ff })); // Amethystdruse im Mark
  const f = funken([[2.6, 5.6, 5.2], [4.4, 3, 4.6, 0.8]], 0.8, 0xffffff), g = legen([rinde, face, k]); g.add(...f.l); g.userData.tick = f.tick; return g;
};

// ---------- Hufeisen ----------
function hufeisen(o = {}) {
  const sch = [[-1, .3], [-.86, .48], [0, .5], [.12, .5], [.2, .24], [.52, .24], [.6, .5], [.72, .5], [.88, .48], [1, .3], [1, -.32], [.86, -.48], [-.86, -.48], [-1, -.32]], ns = sch.length;
  const mitte = t => { const f = t * 2.62; return [4.5 * sin(f) * (1 - 0.1 * pow(abs(t), 4)), 5.6 - 5.3 * cos(f) - 0.4 * abs(t)]; };
  const huelle = flaeche(ns, 60, (u, v) => {
    const t = v * 2 - 1, i = Math.round(u * ns) % ns, [x, y] = mitte(t), [x2, y2] = mitte(t + 0.01), dx = x2 - x, dy = y2 - y, l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l;
    const rost = o.rost ? 1 - 0.3 * stufe(0.35, 1, t) - 0.1 * max(0, rau(t * 9, i * .7)) : 1, b = (1.25 - 0.42 * pow(abs(t), 1.6)) * rost, d = v < .001 || v > .999 ? .03 : v < .02 || v > .98 ? .86 : 1, a = sch[i][0] * b * d + (o.rost ? 0.12 * rau(t * 11, i) : 0), rille = abs(t) > 0.78 && i > 2 && i < 7 ? 0.48 : sch[i][1];
    return [x + nx * a, y + ny * a, rille * (o.rost ? 1.05 - 0.3 * stufe(.4, 1, t) : 1.05) * d + (o.rost ? 0.06 * rau(t * 14, i * 1.3, 3) : 0)];
  }, { zu: true, f: (u, v) => { const i = Math.round(u * ns) % ns; return o.rost ? mi(0xb4582a, 0x5e2a16, 0.5 + 0.6 * rau(v * 24, i * .8)) : i > 3 && i < 6 ? C(0x8d9094) : i > 8 || i < 1 ? C(0xb9bdc2) : C(0xe6e9ee); } });
  const kappen = [0, 1].map(v => { const [x, y] = mitte(v * 2 - 1), g = new THREE.CircleGeometry(0.62, 10); g.deleteAttribute('uv'); return faerbe(g.scale(1, .55, 1).rotateX(PI / 2 * -1).translate(x, y + 0.02, 0), o.rost ? 0x7a3a1c : 0xb9bdc2); });
  const loecher = [], naegel = [];
  [-0.62, -0.46, -0.3, 0.3, 0.46, 0.62].forEach((t, k) => { const [x, y] = mitte(t), [x2, y2] = mitte(t + 0.01), w = Math.atan2(y2 - y, x2 - x), nx = sin(w), ny = -cos(w), b = 1.25 - 0.42 * pow(abs(t), 1.6), g = new THREE.BoxGeometry(0.56, 0.34, 0.1); g.deleteAttribute('uv'); loecher.push(faerbe(g.rotateZ(w).translate(x + nx * b * .36, y + ny * b * .36, 0.24), 0x08080a)); });
  const zehe = flaeche(8, 4, (u, v) => { const s = u * 2 - 1; return [s * 0.85 * (1 - v * v * .7), -0.93 - 0.12 * v + 0.05, 0.3 + v * 1.0 - s * s * .25 * v]; }, { f: () => o.rost ? 0x8a4422 : 0xd4d8dd });
  return { eisen: huelle, loecher: zus(loecher), zehe };
}
const klee = (n, fa, fb, h = 7, o = {}) => { const l = [rohr([[0, 0, 0], [0.3, h * .5, 0.2], [0, h, 0]], t => 0.13 - .03 * t, 12, 5, mi(fa, 0xd8e0a0, .35))]; for (let i = 0; i < n; i++) { const b = flaeche(6, 6, (u, v) => { const s = u * 2 - 1, w = 1.0 * pow(sin(PI * min(1, .08 + v * .66)), .8) * 1.15; return [s * w, v * (1.75 - .5 * exp(-s * s * 9) * v), .22 * abs(s) - .1 * v + (o.welk ? -v * v * 1.1 : 0)]; }, { f: (u, v) => { const r = abs(v - .55 - .12 * cos((u - .5) * 5)); return r < .1 ? mi(fa, 0xdcf0b8, .6) : mi(fa, fb, v * .6 + .3 * abs(u - .5)); } }); l.push(b.rotateX(o.welk ? .3 : -.35).rotateZ(i * PI / 2 + .75).translate(0, h, 0)); } return zus(l); };
B.eisen = () => {
  const h = hufeisen(), m = muster(bunt({ korn: 60, metall: 0.5, rau: 0.24, relief: 0.06, farbe2: 0xd8dee8, menge: .3 }), 6, [2.4, 0, .75, 1], 0x9098a8, 0xffffff);
  const g0 = grp(netz(zus(h.eisen, h.zehe), m), netz(h.loecher, stoff({ farbe: 0x0c0c0e, rau: 1, relief: 0 }))); g0.rotation.set(-0.2, -0.18, 0.05); const g = boden(g0); g.children[0].position.z = 0.002;
  const k = netz(klee(4, 0x6fae3c, 0x3d7c28, 7.6), bunt({ doppel: true, korn: 60, rau: .55, relief: .2 }), -0.6, 0.2, 1.9); k.rotation.set(.16, .2, .16);
  const n = zus([[2.4, 5.2, .3], [4.9, 3.9, -.55]].map(([x, z, a]) => zus(rohr([[0, 0, 0], [1.4, 0, 0], [2.6, 0.05, 0.1]], t => .17 * (1 - t * .85), 6, 4), new THREE.BoxGeometry(.34, .34, .5).translate(-.1, 0, 0)).rotateY(a).translate(x - 1, .18, z)));
  const f = funken([[-3.6, 8.8, 1.6], [4, 5, 1.8, .7], [2.6, 1.8, 2, .8]], .9); g.add(k, netz(n, m), ...f.l); g.userData.tick = (z, dt, q) => { f.tick(z); k.rotation.z = .16 + sin(z * 1.4) * .04 * (1 + q); }; return g;
};
B.rosteisen = () => {
  const h = hufeisen({ rost: true }), m = bunt({ korn: 150, rau: .97, relief: 2, menge: .5, farbe2: 0x8a5a44 });
  const g0 = grp(netz(zus(h.eisen, h.zehe), m), netz(h.loecher, stoff({ farbe: 0x140805, rau: 1, relief: 0 }))); g0.rotation.set(-0.2, -0.18, 0.05); const g = boden(g0); g.children[0].position.z = 0.002;
  const w = wuerfel(8), fl = []; for (let i = 0; i < 26; i++) { const s = flaeche(3, 2, (u, v) => [(u - .5) * (.5 + w() * .15), .1 * sin(u * 3) + .04, (v - .5) * (.4 + w() * .2)], { f: () => mi(0xb0562a, 0x6a2c16, w()) }), a = w() * 6.28, r = 1 + w() * 4.6; fl.push(s.scale(1 + w(), 1, 1 + w()).rotateY(a * 3).translate(cos(a) * r, .02, 1.6 + sin(a) * r * .75)); }
  const k = netz(klee(1, 0xa08a4a, 0x6e5a2c, 5.6, { welk: true }), bunt({ doppel: true, korn: 60, rau: .9, relief: .5 }), -0.6, 0, 2.1); k.rotation.set(.35, .4, .3);
  const lose = netz(zus([[-3, 4.6, .4], [.6, 5.2, 2], [2.8, 4.6, 4]].map(([x, z, a]) => klee(1, 0x9a8444, 0x6e5a2c, .01).rotateX(-1.45).rotateY(a).translate(x, .14, z))), bunt({ doppel: true, korn: 60, rau: .9 }));
  g.add(netz(zus(fl), bunt({ doppel: true, korn: 150, rau: 1, relief: 1.2 })), k, lose); return g;
};
B.ocker = () => {
  const pulver = bunt({ korn: 170, rau: 1, relief: 1.1, menge: .4, farbe2: 0xd8a888, flaum: .25 });
  const h = dreh([[0, 0], [5.4, 0], [5.3, .25], [4.2, 1.1], [2.8, 2.5], [1.4, 3.9], [.5, 4.6], [0, 4.7]], 44, { nv: 18, ver: (p, a, v) => { const k = stufe(.1, .3, v), n = rau(p[0] * .9 + 3, p[1], p[2] * .9) * .45 + rau(p[0] * 2.6, p[1] * 2.6, p[2] * 2.6) * .14; let y = p[1] + n * k; for (const [x, z] of [[-1.6, 3.2], [-.3, 3.6], [1, 3.4]]) y -= .55 * exp(-pow((p[0] - x) / .42, 2)) * stufe(1.2, 2.4, p[2]) * stufe(5.6, 4.4, p[2]); return [p[0] * (1 + n * .2), max(0, y), p[2] * (1 + n * .2) * .82]; }, f: (u, v, p) => mi(0xb44a22, 0x86301a, .45 + .5 * rau(p[0] * 1.1, p[1] * 1.6, p[2] * 1.1)) });
  const kl = brocken(26, 6, w => { const a = w() * 6.28, r = 3.6 + w() * 2.6; return [cos(a) * r, .12, sin(a) * r * .9]; }, .3, w => mi(0xc4451c, 0x7e2410, w()));
  const platte = grp(netz(felsen(9, [[0, 0, 1, .55], [0, 0, -1, .55], ...bruch(9, 5, [4.3, 3.8, 4], .22).map(e => { const l = Math.hypot(e[0], e[1]) || 1; return [e[0] / l, e[1] / l, 0, e[3] / l * .95]; })], 20, () => 0xb9a68c, .03, 2), bunt({ korn: 60, rau: .9, relief: 1.3, farbe2: 0x968470 })));
  const stier = new THREE.Shape(); [[-2.5, .9], [-2.75, .3], [-2.2, .15], [-1.7, .35], [-1.45, -.2], [-1.6, -1.5], [-1.3, -1.5], [-1, -.45], [.9, -.35], [1.05, -1.5], [1.35, -1.5], [1.5, -.3], [1.95, .3], [2.35, -.7], [2.45, -.6], [2.1, .75], [1.5, 1.05], [.4, 1.0], [-.6, 1.65], [-1.5, 1.45], [-1.75, 1.2], [-1.55, 2.05], [-1.75, 2.1], [-2.05, 1.25], [-2.5, 1.85], [-2.65, 1.75], [-2.35, 1.15]].forEach(([x, y], i) => i ? stier.lineTo(x, y) : stier.moveTo(x, y));
  const sg = new THREE.ShapeGeometry(stier); sg.deleteAttribute('uv'); platte.add(netz(sg.scale(1.1, 1.1, 1).translate(.1, .35, .6), stoff({ farbe: 0x9a2c10, farbe2: 0xb8502c, korn: 200, rau: 1, relief: .6 })));
  const tupf = zus([[2.4, 2.4], [2.9, 1.9], [-2.6, -1.7], [1.7, 2.7]].map(([x, y]) => ball(1, d => [x + d.x * .2, y + d.y * .22, .56 + d.z * .05], 0x9a2c10))); platte.add(netz(tupf, bunt({ rau: 1 }))); platte.rotation.set(-.3, .1, .04); const pl = boden(platte); pl.position.set(.004, 0, -.034);
  const rest = hufeisen({ rost: true }), r0 = grp(netz(zus(rest.eisen), bunt({ korn: 150, rau: 1, relief: 2, menge: .5, farbe2: 0x8a5a44 }))); r0.scale.setScalar(.5); r0.rotation.set(-.5, .5, 2.3); r0.position.set(-.034, .034, .006); 
  return grp(netz(zus(h, kl), pulver, 0, 0, 1.2), pl);
};
B.blutstein = () => {
  const goldm = muster(bunt({ metall: .5, rau: .22, relief: .25, korn: 90, farbe2: 0xd8a868 }), 6, [2.6, 0, .9, 1], 0x805010, 0xfff0c0), h = hufeisen(), fassung = faerbe(h.eisen, (x, y, z) => z > .4 ? 0xf0c266 : 0xc08a38); // das Hufeisen von einst, jetzt als Fassung
  const kugeln = zus([...Array(15)].map((_, i) => { const f = (i / 14 * 2 - 1) * 2.35; return ball(1, d => [4.35 * sin(f) * (1 - .1 * pow(abs(f / 2.62), 4)) + d.x * .27, 5.6 - 5.15 * cos(f) - .4 * abs(f / 2.62) + d.y * .27, .45 + d.z * .27], 0xffd884); }));
  const stein = netz(ball(9, d => { const p = 2.5, k = pow(pow(abs(d.x) / 3.5, p) + pow(abs(d.y) / 3.75, p) + pow(abs(d.z) / 2.1, p), -1 / p); return [d.x * k, d.y * k + 5.75, d.z * k + .1]; }, (x, y, z) => mi(mi(0x4a3038, 0x241c24, .5 + .5 * rau(x * .5, y * 1.1, 2)), 0x8e1f16, stufe(.25, .75, rau(x * .55 + y * .25, y * .9, 7)))), muster(stoff({ farbe: 0xffffff, farbe2: 0xc89a9a, eckfarben: true, korn: 45, metall: .4, rau: .12, relief: 0, menge: .3 }), 6, [2.2, 0, 1.25, 1], 0xff4a30, 0xffeee6));
  const krallen = [[-2.9, 8.2], [2.9, 8.2]].map(([x, y]) => rohr([[x * 1.28, y + .45, .1], [x * 1.08, y + .15, 1.0], [x * .86, y - .3, 1.5]], t => .26 - .08 * t, 6, 6, 0xffd884));
  const i = grp(netz(zus(fassung, kugeln, krallen), goldm), stein), oesen = [-1, 1].map(s => { const g = new THREE.TorusGeometry(.42, .13, 6, 14); g.deleteAttribute('uv'); return faerbe(g.translate(s * 2.0, 10.2, 0), 0xf0c266); }); i.add(netz(zus(oesen), goldm)); i.scale.setScalar(.88); i.rotation.set(-.24, -.16, .03); const g = boden(i); g.position.z = -.012;
  const band = netz(rohr([[-1.75, 8.75, -3.2], [-3.4, 8.9, -3.7], [-5.4, 5, -2.9], [-6.5, .5, -.4], [-6.0, .15, 2.2], [-3.4, .15, 3.7], [-.4, .15, 3.1], [2.6, .15, 4.0], [5.6, .15, 2.6], [6.5, .4, .2], [5.5, 4.6, -2.9], [3.4, 8.9, -3.7], [1.75, 8.75, -3.2]], .15, 90, 5, (t, c) => mi(0x7a4a2c, 0x3a2214, .5 + .5 * sin(t * 300 + c * 6.28))), bunt({ korn: 200, rau: .8, relief: .6 }));
  const f = funken([[-1.4, 6.6, 1.4], [2.9, 8.8, -.4, .8], [-3.4, 2.4, .8, .6]], .9, 0xffe8e0); const r = grp(g, band, f.l); r.userData.tick = f.tick; return r;
};

// ---------- Hut ----------
function hutform(o = {}) {
  const prof = new THREE.SplineCurve([[0, 6.3], [1.8, 6.4], [3.1, 6.35], [3.75, 5.7], [4.0, 4.2], [4.2, 2.4], [4.35, 1.1], [4.75, .62], [5.6, .55], [6.5, .75], [7.15, 1.15]].map(p => new THREE.Vector2(...p)));
  const punkt = (u, v, dick = 0) => {
    const q = prof.getPoint(v), a = u * 2 * PI; let x = sin(a) * (q.x + dick), z = cos(a) * (q.x + dick) * 1.06, y = q.y; const oben = stufe(.55, .2, v), kr = stufe(.66, .74, v);
    y -= oben * 1.55 * exp(-pow(x / 1.15, 2)) * stufe(-4.4, -1, z) * 1; const kn = stufe(.62, .3, v) * exp(-pow((z - 2.6) / 1.5, 2)); x *= 1 - .3 * kn; y += oben * .35 * stufe(3, -3, z);
    y += kr * stufe(.72, 1, v) * (.95 * pow(abs(sin(a)), 2.5) - .75 * pow(max(0, cos(a)), 2)) * 1.1 + (o.schlapp ?? 0) * kr * rau(sin(a) * 1.7 + 4, cos(a) * 1.7) * 1.1;
    x *= 1 - .07 * kr; if (o.beul) { const n = rau(x * .5 + 3, y * .5, z * .5) * o.beul; x += n * (x / (q.x + .5)); y += n * .6 * (1 - kr); z += n * (z / (q.x + .5)); } return [x, y, z]; };
  const nu = o.nu ?? 60, nv = o.nv ?? 30, fa = o.fa ?? 0x86603c, fb = o.fb ?? 0x5e4026;
  const filz = flaeche(nu, nv, (u, v) => punkt(u, 1 - v), { zu: true, loch: o.loch, f: (u, v, p) => mi(fa, fb, .5 + .5 * rau(p[0] * .7, p[1] * .7, p[2] * .7) + (v > .3 && v < .42 ? .3 : 0)) });
  const kante = []; for (let i = 0; i < 48; i++) kante.push(V(...punkt(i / 48, 1))); const rand = o.ohnerand ? null : rohr(new THREE.CatmullRomCurve3(kante, true), o.rand ?? .15, 60, 5, o.fr ?? 0x4a301c);
  const bandv = [.565, .575, .60, .635, .655, .66], band = o.ohneband ? null : flaeche(nu, 5, (u, v) => punkt(u, bandv[5 - Math.round(v * 5)], v < .01 || v > .99 ? -.04 : .13), { zu: true, loch: o.loch, f: (u, v) => mi(o.ba ?? 0x6e2226, 0x33100f, .3 * abs(sin(u * 200)) + (v < .2 || v > .8 ? .4 : 0)) });
  return { filz, rand, band, punkt };
}
const filzstoff = (o = {}) => bunt({ doppel: true, korn: 230, rau: 1, relief: .9, flaum: .55, menge: .45, farbe2: 0xc8b49c, ...o });
const feder = (l, b, fa, fb, fc) => zus(blattraster(l, v => .05 + b * pow(sin(PI * pow(min(1, v * .98 + .01), .8)), .6) * (1 - .12 * (sin(v * 60) > .6)), (s, v, w) => -abs(s) * w * .25, 26, 4, (s, v) => abs(s) < .1 ? C(0xe8dcc0) : v > .72 ? mi(fb, fc, (v - .72) * 4) : mi(fa, fb, v)), rohr([[0, -1, 0], [0, l * .5, .03], [0, l * .96, 0]], t => .07 * (1 - t * .8), 5, 4, 0xe8dcc0));
const huete = (g, ry = .42) => { g.rotation.y = ry; return boden(g); };
B.hut = () => {
  const h = hutform(), p = h.punkt(.23, .6, .3), g = grp(netz(zus(h.filz, h.rand), filzstoff()), netz(h.band, bunt({ doppel: true, korn: 200, rau: .55, relief: .3 })));
  const schl = [1, -1].map(s => flaeche(8, 5, (u, v) => { const w = (v - .5) * (.35 + u * .8) * 1.5; return [s * u * 1.5, w, .3 * sin(u * PI) + .1 * cos(w * 4)]; }, { f: () => 0x7a282c })); schl.push(ball(3, d => [d.x * .38, d.y * .5, d.z * .32 + .1], 0x5a1a1e)); const sg = zus(schl).rotateY(.23 * 2 * PI).translate(p[0], p[1], p[2]);
  const f = feder(7.2, .85, 0x3a5a78, 0x5f93a8, 0xe0c060); g.add(netz(sg, bunt({ doppel: true, korn: 200, rau: .55, relief: .3 }))); const fm = netz(f, bunt({ doppel: true, korn: 90, rau: .6, relief: .3 }), p[0] - .1, p[1] - .4, p[2] + .35); fm.rotation.set(.1, .5, .28); g.add(fm); return huete(g, -.5);
};
const HUTLOCH = [[-.6, 4.4, 4.1, 1.25], [2.7, 5.0, 2.6, .85], [-3.4, 3.6, 2.2, .8], [1.9, 2.7, 3.9, .6], [-2.2, 6.4, .6, .95], [2.2, 6.3, -.9, .8], [3.6, .7, 4.9, .95], [-4.9, 1.0, 3.4, 1.0], [6.4, 1.6, 1.2, .95], [-6.2, 1.5, -1.0, .8], [-.8, .1, 6.6, .75], [3.9, 3.2, -1.2, .8], [-1, 4, -4, 1], [2, 1, -6, 1]].map(([x, y, z, r]) => ({ c: V(x, y, z), r }));
function motte(s = 1, fa = 0xb8a07a, fb = 0x6e5a40) {
  const fl = [1, -1].map(q => flaeche(6, 8, (u, v) => { const w = (.15 + 1.0 * pow(v, .8)) * (v > .9 ? .94 : 1); return [q * (u * w + .02), .62 - u * u * .4 * (1 - v * .3) - v * .15, -v * 2.4 + .5]; }, { f: (u, v) => mi(mi(fa, fb, .5 + .5 * sin(v * 17 + u * 3)), 0xe6d8b4, abs(u - .55) < .13 && abs(v - .6) < .1 ? .9 : 0) })); if (fl[1]) fl[1].index.array.reverse?.(); fl[1].computeVertexNormals();
  const k = ball(3, d => [d.x * .34, d.y * .32 + .38, d.z * .8 + .35], (x, y, z) => mi(0xc8b088, 0x7a6448, .5 + .5 * sin(z * 9))), au = [1, -1].map(q => ball(1, d => [q * .22 + d.x * .12, .5 + d.y * .12, 1.02 + d.z * .12], 0x120d0a)), f = [1, -1].map(q => rohr([[q * .1, .6, 1.05], [q * .5, 1.0, 1.6], [q * 1.0, .95, 1.8]], t => .05 * (1 - t * .5), 6, 3, 0x7a6448));
  return zus(fl, k, au, f).scale(s, s, s);
}
B.mottenhut = () => {
  const h = hutform({ loch: HUTLOCH, schlapp: .6, beul: .28, fa: 0x8a7358, fb: 0x5a4632, ba: 0x5a3432, nu: 60, nv: 30, ohnerand: true });
  const g = grp(netz(h.filz, filzstoff({ farbe2: 0xb8a890, flaum: .7 })), netz(h.band, bunt({ doppel: true, korn: 200, rau: .9, relief: .5 })));
  const w = wuerfel(4), fr = []; for (const l of HUTLOCH.slice(0, 11)) for (let i = 0; i < 3; i++) { const a = w() * 6.28, u = V(cos(a), sin(a) * .8, .2).multiplyScalar(l.r).add(l.c); fr.push(rohr([[u.x, u.y, u.z], [u.x + (w() - .5) * .6, u.y - .4, u.z + .3], [u.x + (w() - .5) * 1.1, u.y - .9 * w() - .3, u.z + .45 * w()]], .045, 5, 3, 0x8a7358)); }
  const p = h.punkt(.03, .82), mo = netz(zus(motte(1.0)), bunt({ doppel: true, korn: 120, rau: .9, flaum: .6, relief: .4 }), 2.1, 6.0, 2.6); mo.rotation.set(.5, .5, -.1); const mo2 = netz(motte(.75, 0xc8b48c, 0x84694a), mo.material, p[0] - 2.4, p[1] + .1, p[2] - .2); mo2.rotation.set(.1, -.8, 0);
  g.add(netz(zus(fr), filzstoff()), mo, mo2); const r = huete(g, -.35); r.userData.tick = (z, dt, q) => { mo.rotation.z = -.1 + .05 * sin(z * 23) * max(0, sin(z * .9)); mo2.rotation.y = -.8 + .25 * sin(z * .5); }; return r;
};
B.pilzhut = () => {
  const lo = HUTLOCH.filter((l, i) => [1, 2, 6, 7, 11].includes(i)), h = hutform({ loch: lo, schlapp: .7, beul: .4, fa: 0x7a6a4c, fb: 0x4e4a2c, ba: 0x4a2e2a, nu: 48, nv: 24, rand: .13, fr: 0x4a4028 });
  const g = grp(netz(zus(h.filz, h.rand), filzstoff({ farbe2: 0x9aa870, menge: .5 })), netz(h.band, bunt({ doppel: true, korn: 200, rau: .9, relief: .5 })));
  const w = wuerfel(12), mo = []; for (let i = 0; i < 8; i++) { const q = h.punkt(w(), .75 + w() * .2), s = .6 + w() * .7; mo.push(ball(2, d => [q[0] * .95 + d.x * s * 1.3, q[1] + d.y * s * .4 + .05 + .06 * rau(d.x * 9, d.y * 9, d.z * 9), q[2] * .95 + d.z * s * 1.3], (x, y) => mi(0x4a6a28, 0x8aa84a, (y - q[1]) * 2))); } g.add(netz(zus(mo), stoff({ farbe: 0xffffff, farbe2: 0xa0b080, eckfarben: true, korn: 300, rau: 1, relief: 2.4, flaum: .8 })));
  const huetchen = (hh, r, b, k1, k2, ba) => [pilzchen(hh, r, { bieg: b, st1: 0xe8dcc4, st2: 0xf8f0dc, k1, k2, la: 0xf6ecd0, lb: 0xc8e8d8 })[0], dreh([[r * .15, 0], [r * .8, -.03], [r * 1.12, .05], [r * 1.1, .14], [r * .72, .16], [r * .66, .3], [r * .62, .62], [r * .42, .92], [0, .98]].map(([x, y]) => [x, y * r * 1.0]), 12, { nv: 11, f: (u, v) => v < .16 ? mi(0xbff0e0, 0x7fd8c8, .5 + .5 * cos(u * PI * 36)) : v > .5 && v < .67 ? C(ba) : mi(k1, k2, (v - .3) * 1.2) }).rotateZ(-b * .25).translate(b, hh * .95, 0)];
  const pm = muster(bunt({ korn: 90, rau: .5, relief: .15, leucht: .32, leuchtFarbe: 0xa8ffe8 }), 5), L = [];
  [[-.3, 4.6, 0, 4.2, 1.55, .3, 0xd8804a, 0x9a4a28, 0x5a1f1c], [1.7, 4.9, .9, 2.7, 1.1, .5, 0xd8a050, 0xa86a30, 0x34506a], [-1.9, 5.2, .8, 2.3, .95, -.4, 0xc86a48, 0x8a3a28, 0xe0c060], [-3.6, .5, 4.0, 2.4, 1.0, -.3, 0xd8a050, 0xa86a30, 0x5a1f1c], [-4.6, .6, 2.6, 1.5, .7, -.3, 0xd8804a, 0x9a4a28, 0x34506a], [4.4, .7, 3.4, 1.9, .8, .3, 0xc86a48, 0x8a3a28, 0xe0c060]].forEach(([x, y, z, ...r]) => { const m = netz(zus(huetchen(...r)), pm, x, y, z); L.push(m); g.add(m); });
  const r = huete(g, -.35); r.userData.tick = (z, dt, q) => { L.forEach((m, i) => { m.rotation.z = sin(z * 1.1 + i * 1.7) * (.03 + .05 * q); }); pm.emissiveIntensity = .32 * (1 + .3 * sin(z * 1.2)); }; return r;
};
B.steinhut = () => {
  const lo = HUTLOCH.filter((l, i) => [0, 6, 7].includes(i)).map(l => ({ c: l.c, r: l.r * .8 })), h = hutform({ loch: lo, schlapp: .5, beul: .3, fa: 0xd2c8b6, fb: 0x9c9284, ba: 0xa89a88, nu: 58, nv: 29, rand: .3, fr: 0xc2b8a6 }), zapf = [], w = wuerfel(9);
  for (let i = 0; i < 17; i++) { const a = (i + w() * .5) / 17, q = h.punkt(a, .985), l = q[1] + .9; const lang = w() > .35 ? l : l * .6; zapf.push(rohr([[q[0], q[1] + .1, q[2]], [q[0], q[1] - lang * .5, q[2]], [q[0], q[1] - lang, q[2]]], t => lang === l ? .2 + .16 * pow(abs(t - .5) * 2, 2) : .28 * (1 - t) + .03, 5, 6, 0xd8cebc)); }
  const nase = [.02, .12, .9].map((u, i) => rohr([.32, .4, .5, .6, .68, .74].map(v => h.punkt(u + .01 * rau(v * 9, i), v, .1)), t => .26 + .16 * sin(t * 9 + i) * t, 14, 6, 0xded4c4));
  const g = grp(netz(zus(h.filz, h.rand, h.band, zapf, nase), muster(bunt({ doppel: true, korn: 75, rau: .72, relief: 1.1, menge: .45, farbe2: 0xb8ad9a }), 2, [32, .05, .55, .3], 0x6a6258)));
  return huete(g, -.4);
};

// ---------- Harz, Kopal, Bernstein ----------
function klumpen(a, b, c, un, saat, det = 8, fuss = 0) {
  const fn = d => { const n = 1 + un * rau(d.x * 1.6 + saat, d.y * 1.6 + saat * 2, d.z * 1.6) + un * .4 * rau(d.x * 4, d.y * 4 + saat, d.z * 4); let x = d.x * a * n, y = d.y * b * n, z = d.z * c * n; const t = -b * .72; if (y < t) y = t + (y - t) * .12; if (fuss) { const k = stufe(b * .1, -b * .72, y); x *= 1 + fuss * k * (1 + .5 * rau(d.x * 3, d.z * 3, 4)); z *= 1 + fuss * k * (1 + .5 * rau(d.x * 3, d.z * 3, 7)); } return [x, y, z]; };
  return ball(det, fn);
}
function goldklumpen(form, o) { // Kern leuchtet von innen, Haut glänzt
  const kern = muster(stoff({ farbe: o.dunkel, farbe2: o.dunkel, korn: 40, rau: .6, relief: 0 }), 3, [o.pot ?? 1.5, o.wolken ?? 45, o.glut ?? .8, 0], o.dunkel, o.hell); kern.side = THREE.BackSide;
  const haut = muster(stoff({ farbe: o.haut, farbe2: o.haut, glas: o.deck ?? .25, rau: o.rau ?? .07, relief: 0, korn: 40 }), 6, [2.4, .5, o.glanz ?? 1, .8], o.haut, 0xfff2d8); const g2 = form.clone(); const a = netz(form.scale(.985, .985, .985), kern), b = netz(g2, haut); b.renderOrder = 2; return [a, b];
}
const blasen = (n, saat, a, b, c, f) => { const w = wuerfel(saat), l = []; for (let i = 0; i < n; i++) { const t = w() * 6.28, r = sqrt(w()) * .75, s = .07 + w() * .13; l.push(ball(1, d => [cos(t) * r * a + d.x * s, (w() * 0 + (i / n - .45) * 1.3) * b + d.y * s, sin(t) * r * c + d.z * s], f)); } return zus(l); };
B.harz = () => {
  const y = 3.2, k = goldklumpen(klumpen(4.5, 4.1, 3.6, .2, 2, 8, .38), { dunkel: 0x7a2c04, hell: 0xffb02a, haut: 0xffb840, deck: .3, glut: .85, pot: 1.3, wolken: 60 }); k.forEach(m => ort(m, 0, y + .92, 0));
  const rinde = flaeche(26, 14, (u, v) => { const x = (u - .5) * 13.6, z = (v - .5) * 10.4, r = 1 - .12 * rau(u * 5, v * 5); const n = (.5 * abs(rau(x * 1.1, z * .28, 3)) + .2 * rau(x * 2.5, z * .8)) * (1 - .9 * exp(-(x * x / 16 + z * z / 9))); return [x * r * (1 - .18 * pow(abs(v - .5) * 2, 3)), max(0, .95 - x * x * .018 + n - (u < .01 || u > .99 || v < .01 || v > .99 ? .75 + n : 0)), z * r]; }, { f: (u, v, p) => mi(0x3a281a, 0x8a6a4a, p[1] * .9 - .3 + .3 * rau(p[0], p[2])) });
  const tr = [rohr([[3.6, 3.4, 2.0], [4.4, 2.2, 2.7], [4.9, 1.2, 3.2]], t => .5 - .12 * sin(t * PI) + (t > .8 ? .15 : 0), 10, 9), ball(3, d => [4.95 + d.x * .7, 1.0 + d.y * .45, 3.3 + d.z * .7])];
  const w = wuerfel(3), na = []; for (let i = 0; i < 4; i++) na.push(rohr([[0, 0, 0], [1.6, .15, .1], [3.4, -.1, 0]], t => .07 * (1 - t * .5), 6, 4, i % 2 ? 0x4e6e34 : 0x7a6a34).rotateZ(.3 + w()).rotateY(w() * 6).translate(-1 + w() * 2, 5.6 - i * .5, 2.2 + w()));
  const am = zus([[0, 0, .3], [.5, .08, .24], [1.0, .1, .32]].map(([x, yy, r]) => ball(2, d => [x + d.x * r * 1.15, yy + d.y * r, d.z * r], 0x1c0f0a)), [-1, 1].flatMap(s => [-.1, .45, .9].map((x, i) => rohr([[x + .1, 0, s * .1], [x + (i - 1) * .3, .28, s * .5], [x + (i - 1) * .5, -.25, s * .85]], .045, 5, 3, 0x1c0f0a))), [-1, 1].map(s => rohr([[1.25, .15, s * .1], [1.6, .4, s * .3], [1.95, .2, s * .45]], .04, 5, 3, 0x1c0f0a)));
  const ameise = netz(am, bunt({ rau: .35, korn: 90 }), 4.3, 1.75, 4.1); ameise.rotation.set(.2, 2.6, .1);
  const tm = glas(0xffb040, .8); tm.side = THREE.FrontSide; const g = grp(netz(rinde, bunt({ doppel: true, korn: 90, rau: 1, relief: 1.6, farbe2: 0xa08a74 })), k, netz(zus(tr), tm), netz(zus(na), bunt({ rau: .7 })), ameise);
  g.userData.tick = z => { ameise.rotation.z = .1 + .06 * sin(z * 14) * max(0, sin(z * 1.3)); }; return g;
};
B.kopal = () => {
  const k = goldklumpen(klumpen(5.3, 4.5, 3.9, .17, 2, 8), { dunkel: 0xa05a12, hell: 0xffd05c, haut: 0xffdc90, deck: .26, glut: .8, pot: .9, wolken: 90, rau: .3, glanz: .45 }); k.forEach(m => ort(m, 0, 3.6, 0));
  const kr = klumpen(5.36, 4.56, 3.96, .17, 2, 11), kp = kr.attributes.position, ix = [], fl = i => { const x = kp.getX(i) / 5.3, y = kp.getY(i) / 4.5, z = kp.getZ(i) / 3.9; return .75 * rau(x * 2.1 + 5, y * 2.1, z * 2.1) + .35 * rau(x * 5, y * 5 + 3, z * 5) - y * .55 - z * .35 + x * .25; }; for (let i = 0; i < kr.index.count; i += 3) { const a = kr.index.getX(i), b = kr.index.getX(i + 1), c = kr.index.getX(i + 2); if (fl(a) + fl(b) + fl(c) > .66) ix.push(a, b, c); } kr.setIndex(ix); // Verwitterungskruste nur in Flecken
  return grp(k, netz(faerbe(kr, (x, y, z) => mi(0xc09a68, 0x7e5c3c, .5 + .5 * rau(x, y, z))), bunt({ korn: 120, rau: 1, relief: 1.8, farbe2: 0xa88a68 }), 0, 3.6, 0), netz(blasen(16, 4, 4.4, 3.6, 3.2, 0xfff2c8), bunt({ rau: .3, leucht: .45, leuchtFarbe: 0xe8b860 }), 0, 3.7, 0));
};
B.bernstein = () => { // dieselbe Knolle, poliert
  const f = klumpen(5.5, 4.6, 3.8, .09, 2, 8), k = goldklumpen(f, { dunkel: 0x5a1402, hell: 0xffa010, haut: 0xff9a28, deck: .1, glut: 1.0, pot: 1.5, wolken: 42, rau: .05, glanz: 1.3 }); k.forEach(m => ort(m, 0, 3.62, 0));
  const fl = zus([[-1.8, .8, .6, 1.3, .5], [1.9, -.6, .4, 1.0, -.6], [.6, 1.8, -.4, .8, .2]].map(([x, y, z, r, n]) => { const g = flaeche(14, 3, (u, v) => { const a = u * 2 * PI; return [cos(a) * v * r, .12 * sin(v * 9) * r, sin(a) * v * r]; }, { zu: true, f: (u, v) => mi(0xffc860, 0xfff0b8, v) }); return g.rotateX(.7).rotateZ(n).translate(x, y, z); }));
  const sf = netz(fl, stoff({ farbe: 0xffd070, farbe2: 0xffe8a0, eckfarben: true, doppel: true, korn: 80, rau: .2, relief: 0, leucht: .6, leuchtFarbe: 0xffa030, glas: .55 }), 0, 3.4, 0); sf.renderOrder = 1; const fu = funken([[-2.6, 6.2, 2.9], [2.7, 4.4, 3.9, .7]], .8, 0xffe2a0);
  const g = grp(k, netz(blasen(12, 6, 4.4, 3.4, 3, 0xffe8a8), bunt({ rau: .2, leucht: .35, leuchtFarbe: 0xffb040 }), 0, 3.4, 0), sf, fu.l); g.userData.tick = fu.tick; return g;
};

// ---------- Falter (liegt in der xy-Ebene, Kopf nach +y) ----------
const FARBE_BLAU = { i: 0x9fd8ff, m: 0x2f74e0, r: 0x15182c, p: 0xfff0c0 }, FARBE_ALT = { i: 0xb8c0cc, m: 0x6880a8, r: 0x4a4038, p: 0xe8dcc0 };
function fluegel(seite, fb, nt = 8, na = 18, riss = 0) {
  const teil = (pk, z, y0, hinten) => { const k = new THREE.SplineCurve(pk.map(p => new THREE.Vector2(p[0], p[1]))); return flaeche(na, nt, (u, v) => { const q = k.getPoint(seite > 0 ? 1 - u : u), a = q.x * PI / 180, r = q.y * v * (1 - (riss && !hinten && v > .8 ? riss * max(0, rau(u * 11, 3)) : 0)); return [seite * (.12 + cos(a) * r), y0 + sin(a) * r, z + .1 * sin(v * PI) + .05 * sin(u * 25) * v]; }, { f: (u, v) => { const w = seite > 0 ? 1 - u : u, ader = pow(abs(sin(w * PI * 5.5)), 14) * stufe(.1, .4, v); let c = mi(fb.i, fb.m, stufe(.05, .62, v)); c = mi(c, fb.r, max(ader * .55, stufe(.72, .86, v + .05 * sin(w * 34)))); if (v > .84 && v < .95 && sin(w * PI * 11) > .55) c = C(fb.p); if (hinten && Math.hypot((w - .45) * 5, (v - .62) * 4) < .42) c = C(fb.p); if (hinten && Math.hypot((w - .45) * 5, (v - .62) * 4) < .2) c = C(0xd8582a); return c; } }); };
  return zus(teil([[-6, 2.6], [8, 3.7], [22, 4.6], [36, 5.5], [48, 6.0], [57, 5.6], [64, 3.9], [72, 1.4]], .1, .35), teil([[-84, 1.3], [-70, 3.4], [-58, 4.3], [-44, 4.2], [-28, 4.0], [-12, 3.6], [6, 2.9]], .02, -.1, true));
}
const falterleib = (f1 = 0x2a2c40, f2 = 0x6a708c, knick = 0) => zus(
  rohr([[0, 1.0, 0], [0, .2, .08], [0, -1, .02], [0, -2.1, -.12]], t => .06 + .34 * pow(sin(PI * pow(min(1, t * .94 + .05), .55)), .8) * (1 - .1 * (sin(t * 46) > .3)), 20, 8, t => t < .42 ? mi(f2, f1, t) : sin(t * 46) > .3 ? f1 : f2),
  ball(2, d => [d.x * .3, d.y * .27 + 1.15, d.z * .28 + .05], f1), [-1, 1].map(s => ball(1, d => [s * .2 + d.x * .14, 1.24 + d.y * .14, .15 + d.z * .14], 0x100c14)),
  [-1, 1].map(s => rohr([[s * .1, 1.35, .1], [s * .55, 2.1, .3], [s * (s > 0 ? 1.15 - knick : 1.15), 2.85 - (s > 0 ? knick * 1.6 : 0), .2]], t => .045 + (t > .88 ? .06 : 0), 9, 4, f1)));
function falterbau(fb, o = {}) { const m = bunt({ doppel: true, korn: 90, rau: .55, relief: .15, farbe2: 0xe0dce8, menge: .3, leucht: o.leucht, leuchtFarbe: 0xffffff }); if (o.leucht) muster(m, 5); const l = netz(fluegel(-1, fb, 8, 18, o.riss), m), r = netz(fluegel(1, fb, 8, 18), m), k = netz(falterleib(o.f1, o.f2, o.knick), bunt({ korn: 160, rau: .9, flaum: .7, relief: .8 })); return { g: grp(l, r, k), l, r }; }
function falterimgold(o) {
  const k = goldklumpen(klumpen(5.7, 4.9, 3.9, o.un, 2, 8), o); k.forEach(m => ort(m, 0, 3.75, 0)); const f = falterbau(o.fb, { leucht: .3 }); f.l.rotation.y = -.42; f.r.rotation.y = .42; f.g.rotation.set(-.25, -.12, .22); f.g.scale.setScalar(.66); ort(f.g, 0, 3.7, .5); return { k, f };
}
B.falterkopal = () => { const { k, f } = falterimgold({ un: .16, dunkel: 0xa05a12, hell: 0xffd05c, haut: 0xffdc90, deck: .2, glut: .8, pot: .8, wolken: 90, rau: .3, fb: FARBE_BLAU }); return grp(k, f.g, netz(blasen(14, 4, 4.6, 3.8, 3, 0xfff2c8), bunt({ rau: .3, leucht: .45, leuchtFarbe: 0xe8b860 }), 0, 3.8, 0)); };
B.falterstein = () => { const { k, f } = falterimgold({ un: .08, dunkel: 0x5a1402, hell: 0xffa010, haut: 0xff9a28, deck: .08, glut: 1, pot: 1.3, wolken: 38, rau: .05, glanz: 1.3, fb: FARBE_BLAU }); const fu = funken([[-2.8, 6.8, 2.9], [2.9, 4.8, 3.9, .7]], .8, 0xffe2a0), g = grp(k, f.g, netz(blasen(9, 6, 4.6, 3.8, 3, 0xffe8a8), bunt({ rau: .2, leucht: .35, leuchtFarbe: 0xffb040 }), 0, 3.8, 0), fu.l); g.userData.tick = fu.tick; return g; };

// Zweiggabel auf einem Steinfuß: Bühne für Puppe, Falter und Schwarm
const zweig = (blattda = true) => { const ri = (t, c) => mi(0x7a5e42, 0x4a3626, .5 + .5 * rau(c * 7, t * 14)); const l = [rohr([[-2.6, 0, .4], [-2.2, 3, .2], [-2.6, 6.5, 0], [-1.6, 10, -.2], [.4, 12.6, 0], [3.2, 13.6, .2]], t => .5 - .32 * t + .05 * sin(t * 40), 34, 8, ri), rohr([[-2.5, 6.6, 0], [-4, 8.2, .3], [-5.2, 9.0, .2]], t => .3 - .16 * t, 9, 6, ri)]; for (const [a, r] of [[.3, 2.2], [2.4, 1.9], [4.4, 2.3]]) l.push(rohr([[-2.6, .9, .4], [-2.6 + cos(a) * r * .5, .35, .4 + sin(a) * r * .5], [-2.6 + cos(a) * r, .1, .4 + sin(a) * r]], t => .38 - .28 * t, 7, 6, ri)); return netz(zus(l), bunt({ korn: 120, rau: .95, relief: 1.4 })); };
const zweigblatt = (l, b, x, y, z, rx, ry, rz) => netz(zus(blattraster(l, v => .04 + b * pow(sin(PI * pow(v, .8)), .9), (s, v, w) => -abs(s) * w * .3, 14, 4, (s, v) => abs(s) < .1 ? C(0xc8d890) : mi(0x7aa83c, 0x4a7a2a, abs(s) * .5 + v * .4))).rotateX(rx).rotateZ(rz).rotateY(ry), bunt({ doppel: true, korn: 60, rau: .55, relief: .4 }), x, y, z);
B.raupe = () => {
  const n = 9, blatt = flaeche(8, 64, (u, v) => { const s = u * 2 - 1; let w = 4.9 * pow(max(0, sin(PI * pow(v, 1.1))), .8) + .05; for (const [q, r, d] of [[.27, .045, 1.5], [.36, .055, 2.2], [.46, .05, 1.7], [.74, .05, 1.6]]) if (s > 0) w -= d * sqrt(max(0, 1 - pow((v - q) / r, 2))); const x = s * w, y = (v - .5) * 14; return [y, .55 + .35 * abs(s) * w * .3 + .25 * sin(v * 9) * s * s - pow(abs(v - .5) * 2, 3) * .5, x]; }, { f: (u, v) => { const s = abs(u * 2 - 1), a = pow(abs(sin((v * 9 - s * 1.6) * PI)), 26); return s < .06 ? C(0xcfe09a) : mi(mi(0x7db03e, 0x4c7e2a, s), 0xc4d88a, a * .5); } });
  const seg = zus(ball(3, d => { const w = 1 - .12 * pow(abs(d.y), 6); return [d.x * 1.08 * (1 + .06 * cos(d.x * 5)), d.y * 1.28 * w + 1.3, d.z * 1.32]; }, (x, y, z) => { let c = mi(0xb8dc5a, 0x6cae34, (y - .4) / 1.9); if (abs(x) > .62) c = mi(c, 0x3f7424, .55); if (Math.hypot(x * 1.1, y - 1.65, (abs(z) - 1.05) * 1.3) < .42) c = C(0xf2a83a); if (y > 2.3 && abs(x) < .4) c = mi(c, 0xf6f0a0, .75); return c; }), [-1, 1].flatMap(s => [rohr([[0, .6, s * .75], [0, .2, s * .95], [.05, 0, s * 1.05]], t => .27 - .06 * t, 2, 5, 0xd8b45a), ...[[.5, 2.6, .35], [0, 2.4, 1.0], [-.4, 2.65, .3]].map(([x, y, z]) => rohr([[x * .6, y - .3, s * z], [x * 1.2, y + .55, s * z * 1.55]], t => .04 * (1 - t * .7), 1, 3, 0x5a4a3a))]));
  seg.scale(Z, Z, Z); const leib = new THREE.InstancedMesh(seg, bunt({ korn: 110, rau: .5, relief: .25, farbe2: 0xd8e0b8, menge: .35 }), n); leib.frustumCulled = false;
  const kopf = netz(zus(ball(4, d => [d.x * 1.25, d.y * 1.3, d.z * 1.35], (x, y) => mi(0xe0a044, 0xa8602a, y * .3 + .3)), [-1, 1].flatMap(s => [ball(3, d => [.72 + d.x * .42, .32 + d.y * .5, s * .72 + d.z * .42], 0x14100e), ball(1, d => [1.04 + d.x * .12, .55 + d.y * .12, s * .78 + d.z * .12], 0xffffff), ball(2, d => [1.05 + d.x * .28, -.62 + d.y * .24, s * .28 + d.z * .3], 0x7a3e1c), rohr([[.2, 1.1, s * .5], [.55, 1.9, s * .8], [.95, 2.2, s * .9]], t => .1 * (1 - t * .3) + (t > .85 ? .07 : 0), 6, 5, 0x3a2418)])), bunt({ korn: 90, rau: .38, relief: .1 }));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(), s1 = V(1, 1, 1), g = grp(netz(zus(blatt, rohr([[-6.9, .4, 0], [-7.3, .35, .3]], .16, 2, 5, 0xb4c878)), bunt({ doppel: true, korn: 60, rau: .5, relief: .5 })), leib, kopf);
  const wa = [0, 0, 0], wb = [0, 0, 0], wc = [0, 0, 0], weg = (t, z, r) => { const b = pow(max(0, sin(t * .62 - z)), 2) * 1.25 + .15; r[0] = -5.0 + t * 1.1 + .1 * sin(t * .62 - z); r[1] = .75 + b * sin(PI * klemm(t / 8.2)) + (t > 7 ? (t - 7) * .5 : 0); r[2] = .9 * sin(t * .55 + .6) - .3; return r; };
  g.userData.tick = (z, dt, tp) => { const f = z * (1.6 + tp * 2.2); for (let i = 0; i <= n; i++) { const a = weg(i - .4, f, wa), b = weg(i + .4, f, wb), c = weg(i, f, wc), ry = -Math.atan2(b[2] - a[2], b[0] - a[0]), rz = Math.atan2(b[1] - a[1], b[0] - a[0]); if (i < n) { const k = i === 0 ? .72 : i === 1 ? .9 : 1; s1.set(k, k, k); m.compose(p.set(c[0] * Z, c[1] * Z, c[2] * Z), q.setFromEuler(e.set(0, ry, rz, 'YZX')), s1); leib.setMatrixAt(i, m); } else { kopf.position.set((c[0] + .15) * Z, (c[1] + 1.55) * Z, c[2] * Z); kopf.rotation.set(0, ry - .55, rz * .4 + .05 * sin(z * 7), 'YZX'); } } leib.instanceMatrix.needsUpdate = true; };
  g.userData.tick(0, 0, 0); g.rotation.y = -.35; return grp2(g);
};
function grp2(g) { const a = grp(g); a.userData.tick = g.userData.tick; return a; }
B.puppe = () => {
  const g = grp(zweig(), zweigblatt(4.2, 1.3, -5, 8.9, .2, -.6, .3, .9), zweigblatt(3.4, 1.1, 3.1, 13.5, .2, -.5, -.2, -1.2)), h = ort(grp(), .6, 12.4, .1);
  const koerper = dreh([[0, -8.4], [.35, -8.25], [1.0, -7.6], [1.75, -6.4], [1.95, -5.2], [1.75, -4.0], [1.45, -3.1], [1.0, -2.2], [.5, -1.4], [.2, -.8], [.16, -.4]], 28, { nv: 32, ver: (p, a, v) => { const ring = v > .5 ? .09 * abs(sin((v - .5) * 34)) : 0, kiel = v < .55 ? .22 * pow(max(0, cos(a - PI)), 6) + .16 * exp(-pow((abs(a > PI ? a - 2 * PI : a) - .95 - v * .4) / .13, 2)) * stufe(.05, .15, v) : 0; const f = 1 - ring + kiel * .7; return [p[0] * f, p[1], p[2] * f]; }, f: (u, v) => { const a = u * 2 * PI, aa = abs(a > PI ? a - 2 * PI : a); let c = mi(0xc89a5a, 0x7a4e28, .5 + .5 * rau(u * 12, v * 7)); if (v < .55 && aa < 1.05 + v * .4) c = mi(c, 0x4a6e8c, .42); if (v < .5 && abs(sin(u * 40)) < .12) c = mi(c, 0x3a2414, .6); if (v > .5 && abs(sin((v - .5) * 34)) > .93) c = mi(c, 0x3a2414, .7); return c; } });
  const gold = [[.55, -5.9, 1.78], [-.55, -5.9, 1.78], [.95, -4.3, 1.45], [-.95, -4.3, 1.45], [0, -3.5, 1.55]].map(([x, y, z]) => ball(1, d => [x + d.x * .16, y + d.y * .16, z + d.z * .1], 0xffd060));
  h.add(netz(koerper, bunt({ korn: 90, rau: .38, relief: .5, maserung: .3 })), netz(zus(gold), stoff({ farbe: 0xffcf5a, farbe2: 0xffe9a0, rau: .15, metall: .5, relief: 0, leucht: .25 })), netz(zus(rohr([[0, -.6, 0], [.05, 0, 0], [0, .35, 0]], t => .12 + .2 * t, 5, 6, 0xf0e8d8), [0, 1, 2, 3].map(i => rohr([[0, -.2, 0], [(i - 1.5) * .25, .2, .15 * (i % 2 ? 1 : -1)], [(i - 1.5) * .5, .45, 0]], .05, 3, 3, 0xf0e8d8))), bunt({ rau: .8 })));
  const sch = ort(grp(), -4.7, 8.5, .55), tafel = flaeche(12, 4, (u, v) => [(u - .5) * 3.3, -1.9 - v * -1.25 - 1.0, .06 * sin(u * PI)], { f: () => 0xf2ead8 }), streif = []; for (let i = 0; i < 4; i++) { const x = -1.35 + i * .8; streif.push(faerbe(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([x, -2.82, .1, x + .42, -2.82, .1, x + .74, -1.73, .1, x, -2.82, .1, x + .74, -1.73, .1, x + .32, -1.73, .1], 3)), 0xc8322a)); }
  sch.add(netz(zus(tafel, streif, rohr([[-1.3, -1.7, .03], [0, .1, -.1], [1.3, -1.7, .03]], .045, 12, 3, 0xd8ccb0)), bunt({ doppel: true, korn: 100, rau: .9, relief: .3 }))); g.add(h, sch);
  g.userData.tick = (z, dt, t) => { const r = max(0, sin(z * .8)); h.rotation.z = sin(z * 9) * .06 * r * r * (1 + t) + .02 * sin(z); h.rotation.x = .03 * sin(z * 1.3); sch.rotation.z = .06 * sin(z * 1.1 + 1); }; g.position.x = .008; return grp2(g);
};
B.falter = () => {
  const f = falterbau(FARBE_BLAU, { leucht: .12 }), halt = ort(grp(f.g), .1, 11.6, 1.0); halt.rotation.set(-.42, .12, -.12); const beine = netz(zus([-1, 1].flatMap(s => [.6, .1, -.4].map(y => rohr([[s * .1, y, -.1], [s * .5, y + .1, -.5], [s * .3, y - .2, -1.0]], .04, 4, 3, 0x2a2c40)))), bunt({ rau: .8 })); f.g.add(beine);
  const g = grp(zweig(), zweigblatt(4.2, 1.3, -5, 8.9, .2, -.6, .3, .9), halt);
  g.userData.tick = (z, dt, t) => { const a = .28 + .5 * (.5 + .5 * sin(z * (2.2 + 9 * t))) + .1 * sin(z * .7); f.l.rotation.y = a; f.r.rotation.y = -a; halt.position.y = .116 + .0015 * sin(z * 2.1); }; g.userData.tick(0, 0, 0); g.position.x = .008; return grp2(g);
};
B.totfalter = () => {
  const f = falterbau(FARBE_ALT, { riss: .5, f1: 0x4a4038, f2: 0x8a7c6a, knick: .6 }); f.l.rotation.y = -.16; f.r.rotation.y = .34; f.g.rotation.set(-1.0, 0, .24, 'XYZ'); f.g.scale.setScalar(1.05); const a = mittig(f.g); a.position.set(-.002, .006, 0);
  const blatt = netz(eichenblatt(13, 3.5, 0xc08a44, 0x8a5828, -.02, 4, .62).rotateX(-1.6).rotateY(-1.05).translate(-5.6, .4, 3.4), bunt({ doppel: true, korn: 70, rau: .85, relief: .6 })), w = wuerfel(6), st = [];
  for (let i = 0; i < 24; i++) st.push(ball(0, d => [d.x * .07, d.y * .03 + .03, d.z * .07], mi(0x8ea4c8, 0xd8dce8, w())).translate((w() - .5) * 9, 0, 3.4 + w() * 2.2)); return grp(a, blatt, netz(zus(st), bunt({ rau: .6 })));
};
B.schwarm = () => {
  const n = 15, w = wuerfel(31), fb = { i: 0xa8f4ff, m: 0x2fa0ff, r: 0x1a48c8, p: 0xe0ffff }, m = muster(bunt({ doppel: true, korn: 90, rau: .5, relief: 0, leucht: 1.25, leuchtFarbe: 0xffffff }), 5);
  const mach = g => { const i = new THREE.InstancedMesh(g.scale(Z, Z, Z), m, n); i.frustumCulled = false; return i; }, L = mach(fluegel(-1, fb, 4, 7)), R = mach(fluegel(1, fb, 4, 7)), K = mach(rohr([[0, 1.2, 0], [0, 0, .05], [0, -1.8, 0]], t => .3 * sin(PI * (t * .9 + .06)), 5, 5, 0xbfe8ff));
  const huelle = dreh([[0, -4.6], [.7, -4.1], [1.0, -3.0], [.8, -1.8], [.3, -.8], [.1, 0]], 14, { nv: 12, loch: [{ c: V(.2, -3.6, .9), r: .8 }], f: (u, v) => mi(0xb09468, 0x7a5c3c, v) }), g = grp(zweig(), netz(huelle, bunt({ doppel: true, korn: 90, rau: .7, relief: .6 }), .6, 12.4, .1), L, R, K);
  const bahn = [...Array(n)].map((_, i) => ({ r: 2.6 + w() * 2.9, h: 2 + (i / n) * 13.6, v: (.45 + w() * .4) * (i % 4 ? 1 : -1), p: i * 2.4, s: .2 + w() * .15, f: 9 + w() * 6 })), M = new THREE.Matrix4(), F = new THREE.Matrix4(), T = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(), s = V();
  g.userData.tick = (z, dt, t) => { bahn.forEach((b, i) => { const a = b.p + z * b.v * (.8 + .9 * t), y = b.h + .6 * sin(z * 1.1 + b.p), ri = Math.sign(b.v); p.set(sin(a) * b.r * Z, y * Z, cos(a) * b.r * Z); M.compose(p, q.setFromEuler(e.set(-1.0 + .2 * sin(z + i), a + ri * PI / 2 * -1 + PI, 0, 'YXZ')), s.set(b.s, b.s, b.s)); const fl = .75 * sin(z * b.f + i) + .2; L.setMatrixAt(i, T.multiplyMatrices(M, F.makeRotationY(fl))); R.setMatrixAt(i, T.multiplyMatrices(M, F.makeRotationY(-fl))); K.setMatrixAt(i, M); }); L.instanceMatrix.needsUpdate = R.instanceMatrix.needsUpdate = K.instanceMatrix.needsUpdate = true; m.emissiveIntensity = 1.25 + .15 * sin(z * 2); };
  g.userData.tick(0, 0, 0); g.children[0].position.x = g.children[1].position.x = .008; g.children[1].position.x = .014; return g;
};

// ---------- Farn, Torf, Kohle, Graphit, Diamant ----------
function wedel(pk, n, breit, fa, fb, o = {}) { // ein gefiederter Wedel entlang der Kurve
  const k = new THREE.CatmullRomCurve3(pk.map(p => V(...p))), l = [rohr(k, t => (o.stiel ?? .15) * (1 - t * .8), 18, 5, o.st ?? mi(fa, 0x6a5a30, .5))], auf = V(...(o.auf ?? [0, 0, 1])), q = new THREE.Quaternion(), M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const t = .2 + .79 * pow(i / n, .92), p = k.getPointAt(t), T = k.getTangentAt(t), S = V().crossVectors(T, auf).normalize(), U = V().crossVectors(S, T).normalize(), h = (t - .2) / .8, len = breit * pow(sin(PI * (.2 + .8 * h)), .85) + .12;
    for (const s of [-1, 1]) { const f = flaeche(2, 6, (u, v) => { const w = (u * 2 - 1) * len * .175 * (o.schmal ?? 1) * (1 - v * .6) * (o.glatt ? 1 : 1 + .26 * cos(v * 6 * PI)) * pow(sin(PI * (.14 + .8 * v)), .5) + .02; return [w * s, v * len, -(o.haeng ?? .25) * v * v * len + (o.kraus ? .25 * sin(v * 5 + i) * v * len : 0) - abs(u - .5) * .1]; }, { f: (u, v) => mi(fa, fb, v * .7 + .3 * rau(i, s, v * 3)) });
      const D = V().copy(S).multiplyScalar(s).addScaledVector(T, .42).normalize(), X = V().crossVectors(D, U).normalize(); M.makeBasis(X, D, U); l.push(f.applyMatrix4(M).translate(p.x, p.y, p.z)); } }
  return zus(l);
}
const schnecke = (x0, h, r0, win = 2.3, neig = 0) => { const p = [[x0, 0, 0], [x0 + neig * .4, h * .35, .1], [x0 + neig, h * .75, .1]], cx = x0 + neig + r0, cy = h; for (let i = 0; i <= 26; i++) { const a = PI - i / 26 * win * 2 * PI, r = r0 * pow(1 - i / 26 * .86, 1.15); p.push([cx + cos(a) * r - (r0 - r) * .15, cy + sin(a) * r, .1 + i * .012]); } return p; };
function farnspirale(x0, h, r0, dicke, neig, fa, fb, kn = [0x9ac850, 0x5f8f30], sg = 60, nk = 24) { const pk = schnecke(x0, h, r0, 2.2, neig), k = new THREE.CatmullRomCurve3(pk.map(p => V(...p))), l = [rohr(k, t => dicke * (1 - .62 * t), sg, 7, (t, c) => mi(fa, fb, .5 + .5 * sin(c * 6.28) - t * .3))], c = V(x0 + neig + r0, h, .2); for (let i = 0; i < nk; i++) { const t = .42 + .55 * i / nk, p = k.getPointAt(t), a = V().copy(p).sub(c).setZ(0).normalize(), s = dicke * (1.05 - .75 * (t - .3)); for (const z of [-1, 1]) l.push(ball(0, d => [p.x + a.x * s * .75 + d.x * s * .62, p.y + a.y * s * .75 + d.y * s * .62, p.z + z * s * .62 + d.z * s * .6], mi(kn[0], kn[1], i % 2 ? .3 : .8))); } return zus(l); }
const farnstock = (fa = 0x5a3e28, fb = 0x3a2618) => { const w = wuerfel(2), l = [ball(5, d => [d.x * 2.9 * (1 + .15 * rau(d.x * 3, d.y * 3, d.z * 3)), max(-.9, d.y * 1.7), d.z * 2.5 * (1 + .15 * rau(d.x * 3, d.z * 3, 2))], (x, y) => mi(fb, fa, y * .5 + .4)).translate(0, .9, 0)]; for (let i = 0; i < 34; i++) { const a = w() * 6.28, r = 1 + w() * 1.7; l.push(flaeche(1, 3, (u, v) => [(u - .5) * .42 * (1 - v), v * 1.5, .3 * v * v]).rotateX(.7 + w() * .7).rotateY(a).translate(sin(a) * r, 1.9 - r * .5, cos(a) * r * .85)); faerbe(l[l.length - 1], mi(0x9a6a3a, 0x5a3a20, w())); } for (let i = 0; i < 7; i++) { const a = i * .9 + .2; l.push(rohr([[sin(a) * 2, .7, cos(a) * 1.8], [sin(a) * 3.4, .35, cos(a) * 3], [sin(a + .2) * 4.4, .08, cos(a + .2) * 3.9]], t => .16 * (1 - t) + .03, 6, 4, fb)); } return zus(l); };
B.farn = () => {
  const m = bunt({ doppel: true, korn: 70, rau: .6, relief: .3, farbe2: 0xd0d8b0 }), kopf = netz(farnspirale(.2, 9.3, 2.35, .52, .3, 0xa8c860, 0x5c8c34, undefined, 54, 22), m, 0, 1.2, 1.2), klein = netz(farnspirale(-1.4, 4.9, 1.35, .36, -.3, 0xb0c468, 0x64903a, undefined, 44, 15), m, 0, 1.2, 1.7), ws = [[[[-.6, 1.5, -.5], [-1.8, 7, -1.2], [-3.4, 12, -1.2], [-6.2, 15, -.2]], 3.0], [[[.5, 1.5, -.8], [1.8, 7, -2], [3.6, 11.4, -2.4], [6.4, 12.6, -1.8]], 2.7], [[[0, 1.5, -1], [0, 8, -2.6], [.4, 13.4, -3.2], [1.4, 17.2, -2.4]], 2.8]].map(([p, b]) => netz(wedel(p, 14, b, 0x7fb043, 0x3f7a2a), m));
  const g = grp(netz(farnstock(), bunt({ doppel: true, korn: 120, rau: 1, relief: 1.6 })), ws, kopf, klein); g.userData.tick = (z, dt, t) => { kopf.rotation.z = .035 * sin(z * 1.1) * (1 + t); klein.rotation.z = .05 * sin(z * 1.4 + 1) * (1 + t); ws.forEach((x, i) => { x.rotation.z = .02 * sin(z * .9 + i * 2) * (1 + 2 * t); }); }; return g;
};
B.trockenfarn = () => {
  const m = bunt({ doppel: true, korn: 90, rau: .9, relief: .8, farbe2: 0xc8a888 }), ws = [[[[-.6, 1.5, -.5], [-2.2, 7, -.9], [-4.6, 10, -.4], [-6.6, 8.2, .6]], 2.5], [[[.5, 1.5, -.8], [2.2, 7.5, -1.6], [4.6, 9.6, -1.4], [6.7, 7.0, -.6]], 2.3], [[[0, 1.5, -.6], [.4, 8, -1.8], [1.4, 12.6, -1.6], [3.2, 13.2, .4]], 2.5], [[[.2, 1.4, .8], [1.2, 3.8, 2.4], [2.6, 3.2, 4.4], [3.4, .7, 5.4]], 1.7]].map(([p, b], i) => netz(wedel(p, 14, b, 0xb8823e, 0x6e4522, { kraus: true, haeng: .6, st: 0x6a4526 }), m));
  const kopf = netz(farnspirale(-.8, 6.6, 1.5, .36, -.6, 0x9a6e3c, 0x5a3a20, [0x8a6030, 0x4e3018], 48, 18), m, 0, 1.2, 1.4), w = wuerfel(8), kr = brocken(18, 4, q => [(q() - .5) * 11, .06, 2 + q() * 3], .16, q => mi(0xb8823e, 0x6e4522, q()));
  const g = grp(netz(farnstock(0x5a4632, 0x382a1e), bunt({ doppel: true, korn: 120, rau: 1, relief: 1.6 })), ws, kopf, netz(zus(kr), bunt({ rau: 1 }))); g.userData.tick = (z, dt, t) => ws.forEach((x, i) => { x.rotation.z = (.006 + .012 * t) * sin(z * 11 + i * 2) * max(0, sin(z * .7 + i)); }); return g;
};
const plattenrand = (n, saat, a, b, streu, h) => bruch(n, saat, [a, b, 4], streu).map(e => { const l = Math.hypot(e[0], e[1]) || 1; return [e[0] / l, e[1] / l, 0, e[3] / l * .96]; }).concat([[0, 0, 1, h], [0, 0, -1, h]]);
B.farnstein = () => {
  const lage = (z, s, sk, d) => felsen(d, plattenrand(11, s, 6.0 * sk, 7.4 * sk, .2, .55), 22, (x, y, q) => mi(0xb8aa94, 0x857a6a, .5 + .5 * rau(x * .3, y * .3, q * 3 + s)), .03, 2).translate(0, 0, z), stein = zus(lage(0, 5, 1, 9), lage(-.95, 8, 1.03, 5), lage(-1.75, 3, .96, 4));
  const abdruck = wedel([[-1.7, -6.0, 0], [-1.1, -2, 0], [.1, 2.2, 0], [2.0, 5.6, 0]], 15, 3.2, 0x4a3a2c, 0x2e241c, { haeng: 0, schmal: .8, stiel: .2, st: 0x33281e }); verform(abdruck, (x, y, z) => [x, y, .56 + z * .12]);
  const hell = wedel([[-1.62, -6.05, 0], [-1.02, -2.05, 0], [.18, 2.15, 0], [2.08, 5.55, 0]], 15, 3.4, 0xe4d8bc, 0xe4d8bc, { haeng: 0, schmal: .95, stiel: .26, st: 0xd8cab0, glatt: true }); verform(hell, (x, y, z) => [x + .06, y - .07, .545 + z * .02]);
  const i = grp(netz(stein, bunt({ korn: 55, rau: .92, relief: 1.1, farbe2: 0xb8ac9c })), netz(zus(hell, abdruck), bunt({ doppel: true, korn: 120, rau: .8, relief: .8 }))); i.rotation.set(-.34, -.12, .05); const g = boden(i); g.add(netz(zus(brocken(6, 7, w => [-4 + w() * 9, .15, 3.4 + w() * 2], .42, () => 0xa89a84)), bunt({ korn: 90, rau: .95, relief: 1.2 }))); return g;
};
B.torf = () => {
  const h = (x, y, z) => { const s = .5 + .5 * sin(y * 3.9 + rau(x * .4, z * .4) * 1.8), c = mi(mi(0x74502f, 0x35221a, s * s * 1.1), 0x9a7040, max(0, rau(x * 1.2, y * 5, z * 1.2)) * .7); return c; };
  const block = felsen(12, [[0, 1, 0, 3.0], [0, -1, 0, 3.0], [.06, .1, 1, 3.7], [0, 0, -1, 3.6], [1, .08, .1, 5.6], [-1, .1, 0, 5.7], [.7, .55, .5, 5.2]], 24, h, .07, 2.2), w = wuerfel(17), fa = [];
  for (let i = 0; i < 54; i++) { const s = i % 3, x = (w() - .5) * 10.4, y = (w() - .5) * 5.2, z = (w() - .5) * 6.6, p = s === 0 ? [x, 2.95, z] : s === 1 ? [x, y, 3.65] : [w() > .5 ? 5.4 : -5.5, y, z], n = s === 0 ? [0, 1, 0] : s === 1 ? [0, .1, 1] : [Math.sign(p[0]), .1, 0], L = .7 + w() * 1.3, qx = (w() - .5) * 1.6, qy = (w() - .5) * 1.0; fa.push(rohr([[p[0] - n[0] * .3, p[1] - n[1] * .3, p[2] - n[2] * .3], [p[0] + n[0] * L * .5 + qx * .4, p[1] + n[1] * L * .5 + qy * .2, p[2] + n[2] * L * .5], [p[0] + n[0] * L * .6 + qx, p[1] + n[1] * L * .6 - .5 * w(), p[2] + n[2] * L * .7 + qy * .3]], t => .06 * (1 - t * .6), 3, 3, mi(0xa88450, 0x5a3c20, w()))); }
  const rest = wedel([[-3.6, 3.1, 1.4], [-1.6, 3.5, .9], [.6, 3.5, .7], [2.6, 3.15, 1.3]], 10, 1.5, 0x9a7038, 0x5e3e1e, { auf: [0, 1, 0], haeng: .15, st: 0x6a4526 });
  const i = grp(netz(zus(block, fa), bunt({ korn: 105, maserung: 0, rau: 1, relief: 2.2, menge: .5, farbe2: 0x9a8268 })), netz(rest, bunt({ doppel: true, korn: 90, rau: .95, relief: .7 }))); i.position.y = .03; i.rotation.y = -.38; return grp(i, netz(zus(brocken(16, 5, q => [(q() - .5) * 13, .15, 3.6 + q() * 2.4], .34, q => mi(0x4e3320, 0x2a1a10, q()))), bunt({ korn: 120, rau: 1, relief: 2 })));
};
const kohlenstueck = (det, a, b, c, saat, n = 17) => felsen(det, [...bruch(n, saat, [a, b, c], .3), [0, -1, 0, b * .72]], 34, (x, y, z, nx, ny, nz) => mi(0x2c2d34, 0x101014, .5 + .5 * rau(nx * 3 + saat, ny * 3, nz * 3)));
B.kohle = () => {
  const m = bunt({ korn: 45, metall: .25, rau: .24, relief: .5, menge: .45, weich: .2, farbe2: 0x8a8a98 }), ab = verform(wedel([[-2.2, -2.2, 0], [-.8, -.6, 0], [.9, .7, 0], [2.6, 1.4, 0]], 11, 1.35, 0x8c8c98, 0x5a5a66, { haeng: 0, stiel: .13, st: 0x8c8c98 }), (x, y, z) => [x, y, z * .15]);
  const haupt = zus(felsen(11, [...bruch(18, 12, [5.6, 4.6, 4.6], .3), [0, -1, 0, 3.1], [-.12, .42, .9, 3.5]], 34, (x, y, z, nx, ny, nz) => mi(0x34353e, 0x101014, .5 + .5 * rau(nx * 3 + 2, ny * 3, nz * 3))));
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(-.12, .42, .9).normalize()), n = V(-.12, .42, .9).normalize().multiplyScalar(3.5 / 1.0 + .03); ab.applyQuaternion(q).translate(n.x, n.y, n.z);
  const w = wuerfel(6), kl = [[-5.0, 3.6, 1.1], [4.4, 4.4, 1.3], [5.6, 2.2, .8], [-2.6, 5.0, .6], [1.2, 5.4, .45]].map(([x, z, s], i) => kohlenstueck(3, s * 1.2, s, s, 30 + i, 10).rotateY(w() * 6).translate(x, s * .7, z));
  const f = funken([[-2.4, 6.2, 2.4, .6]], .7, 0xe0e8ff), g = grp(netz(haupt, m, 0, 3.1, 0), netz(ab, bunt({ doppel: true, korn: 100, metall: .3, rau: .35, relief: .4 }), 0, 3.1, 0), netz(zus(kl), m), f.l); g.userData.tick = f.tick; return g;
};
B.graphit = () => {
  const m = muster(bunt({ korn: 60, metall: .4, rau: .3, relief: .3, menge: .4, farbe2: 0xa8b4c8 }), 6, [2.6, 0, .55, 1], 0x606874, 0xe8eeff), w = wuerfel(14), l = []; let y = 0;
  for (let i = 0; i < 10; i++) { const h = .24 + w() * .42, r = 4.2 - i * .2 - w() * .8, ry = .2 + (w() - .5) * .28, s = new THREE.Shape(); for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI + ry, q = r * (.84 + w() * .24); k ? s.lineTo(cos(a) * q, sin(a) * q) : s.moveTo(cos(a) * q, sin(a) * q); } const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: .07, bevelSize: .09, bevelSegments: 2, steps: 1 }); g.deleteAttribute('uv'); l.push(faerbe(g.rotateX(-PI / 2), mi(0xb0bcd0, 0x5a6478, w())).rotateZ((w() - .5) * .07).rotateX((w() - .5) * .05).translate((w() - .5) * 1.1, y, (w() - .5) * .9)); y += h + .1; }
  const stein = netz(zus(l), m, -1.5, .15, -1.7), papier = netz(flaeche(12, 10, (u, v) => { const x = (u - .5) * 8.6, z = (v - .5) * -6.8, e = pow(max(0, u + 1 - v - 1.45), 2) * 3; return [x + .12 * rau(v * 9, 1), .05 + e + .05 * sin(x), z + .12 * rau(u * 9, 4)]; }, { f: () => 0xf4ecd8 }).rotateY(-.18), bunt({ doppel: true, korn: 50, rau: .95, relief: .3, farbe2: 0xe6d8bc }), 2.2, 0, 2.7);
  const gerade = (a, b) => rohr([a, [(a[0] + b[0]) / 2 + .04, (a[1] + b[1]) / 2 - .04], b].map(([x, z]) => [x, .15, z]), .085, 4, 4), D = p => rohr(p.map(([x, z]) => [x, .15, z]), .07, 10, 4);
  const o = [[-1.7, -.9], [1.7, -.9], [2.5, .1], [0, 2.6], [-2.5, .1]], zei = o.map((p, i) => gerade(p, o[(i + 1) % 5])).concat([gerade([-2.5, .1], [2.5, .1]), gerade([-1.0, .1], [0, 2.5]), gerade([1.0, .1], [0, 2.5]), gerade([-1.7, -.9], [-1.0, .1]), gerade([1.7, -.9], [1.0, .1]), D([[-.4, 1.12], [-.2, .98], [0, .94], [.2, .98], [.4, 1.12]])], [-.33, .33].map(x => ball(1, d => [x + d.x * .13, .15 + d.y * .04, .55 + d.z * .13], 0xffffff)));
  const zg = zus(zei).scale(.8, 1, .8).rotateY(-.18), staub = netz(zus(brocken(12, 3, q => [-5 + q() * 6, .06, 2.4 + q() * 2.2], .2, () => 0x9a9ea6)), m); return grp(papier, netz(zg, stoff({ farbe: 0x3a3c42, farbe2: 0x24262a, rau: .6, korn: 300, relief: 0 }), 2.9, .02, 2.55), stein, staub);
};
B.diamant = () => {
  const N = 8, R = 5.2, rt = R * .57, ht = 1.75, hs = 1.0, rs = R * .78, hp = 4.5, gi = .16, P = (r, a, y) => V(cos(a) * r, y, sin(a) * r), tr = [], hell = [], w = wuerfel(3), dr = (a, b, c) => { tr.push(a, b, c); };
  for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, s = PI / N, T0 = P(rt, a, ht + gi), T1 = P(rt, a + 2 * s, ht + gi), S = P(rs, a + s, hs + gi), S_ = P(rs, a - s, hs + gi), G = P(R, a, gi), G1 = P(R, a + 2 * s, gi), H = P(R * .995, a + s, gi), H0 = P(R * .995, a - s, gi), O = V(0, ht + gi, 0);
    dr(O, T1, T0); dr(T0, T1, S); dr(T0, S, G); dr(T0, G, S_); dr(S, H, G); dr(S, G1, H); const g0 = P(R, a, -gi), h0 = P(R * .995, a + s, -gi), g1 = P(R, a + 2 * s, -gi); dr(G, H, h0); dr(G, h0, g0); dr(H, G1, g1); dr(H, g1, h0); const K = V(0, -hp, 0), Q = P(R * .24, a + s, -hp * .78), Q_ = P(R * .24, a - s, -hp * .78); dr(g0, h0, Q); dr(h0, g1, Q); dr(g0, Q, K); dr(g0, K, Q_); }
  const g = new THREE.BufferGeometry(), pos = []; for (let i = 0; i < tr.length; i += 3) { let [a, b, c] = tr.slice(i, i + 3); const n = V().crossVectors(V().subVectors(b, a), V().subVectors(c, a)), m = V().add(a).add(b).add(c); if (n.dot(m) < 0) [b, c] = [c, b]; pos.push(...a.toArray(), ...b.toArray(), ...c.toArray()); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); faerbe(g, 0xffffff);
  const innen = muster(stoff({ farbe: 0x3a4a60, farbe2: 0x56708a, eckfarben: true, kantig: true, rau: .05, relief: 0 }), 4, [.6, 0, 1.0, .3], 0x0c2036, 0xeef8ff), haut = muster(stoff({ farbe: 0x203040, farbe2: 0x203040, kantig: true, glas: .04, rau: .03, relief: 0 }), 6, [3, .25, 1.1, 1], 0xbfe0ff, 0xffffff);
  const k = new THREE.LineSegments(new THREE.EdgesGeometry(g, 4).scale(Z * 1.003, Z * 1.003, Z * 1.003), new THREE.LineBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: .35 })), st = grp(netz(g.clone(), innen), netz(g.scale(1.004, 1.004, 1.004), haut), k); st.rotation.set(.42, .2, -.16); ort(st, 0, 7.0, 0);
  const nest = netz(zus([[-2.6, 1.0, 1.5], [2.5, 1.3, 1.6], [.2, 2.6, 1.2], [-.9, -2.2, 1.9], [2.2, -1.8, 1.5], [-3.9, 3.0, .7], [4.0, 3.1, .8], [.9, 4.4, .55]].map(([x, z, s], i) => kohlenstueck(5, s * 1.25, s, s * 1.1, 50 + i, 11).rotateY(i * 1.7).translate(x, s * .7, z))), bunt({ korn: 45, metall: .25, rau: .3, relief: .6, menge: .45, weich: .2, farbe2: 0x8a8a98 }));
  const f = funken([[-3.2, 9.6, 3.2, 1.2], [3.4, 8.2, 3.6, .9], [.6, 5.4, 4.4, .7], [1.6, 10.4, 1.6, .8]], 1.2, 0xffffff), r = grp(nest, st, f.l); r.userData.tick = (z, dt, t) => { f.tick(z); st.rotation.y = .2 + z * .12; }; return r;
};

// ---------- Muschel, Kalkstein, Marmor ----------
const SW = 5.4, SQ = .138;
const schneckenpunkt = (u, v) => { const th = (v - 1) * SW * 2 * PI, s = exp(SQ * th), a = u * 2 * PI, end = stufe(.9, 1, v), ca = cos(a), sa = sin(a), knoten = pow(max(0, cos(a - 1.05)), 5) * (.1 + .42 * pow(max(0, sin(th * 3.5 + .4)), 2.5)) * stufe(.35, .65, v), r = 2.5 * s * (1 + knoten + .16 * end * max(0, ca)); let x = 2.15 * s + r * ca * (ca < 0 ? .9 : 1), y = r * 1.2 * sa * (sa < 0 ? 1 + 1.25 * stufe(.82, 1, v) : 1); if (sa < 0) x *= 1 + .35 * sa * stufe(.82, 1, v); y -= 5.9 * s; const ph = th - 1.3; return [x * sin(ph), y, x * cos(ph)]; };
function schneckenhaus(nv = 124, nu = 18) { // Achse y, Spitze oben, Mündung nach vorn
  return flaeche(nu, nv, schneckenpunkt, { zu: true, f: (u, v) => { const a = u * 2 * PI, th = (v - 1) * SW * 2 * PI; if (v > .982) return mi(0xf0a08c, 0xffe0d0, (v - .982) * 56); const st = .5 + .5 * sin(a * 9 + rau(th * 2, 1) * 2), fl = max(0, rau(th * 2.6, a * 1.1, 3)); return mi(mi(0xfaeedc, 0xe4c49c, st * .45), 0xa8683e, fl * 1.15); } });
}
const faecher = (r = 2.4, fa = 0xf2d8c0, fb = 0xc87858, ns = 30, nr = 9) => zus(flaeche(ns, nr, (u, v) => { const a = (u - .5) * 2.35, rr = r * v * (.86 + .14 * cos(a * 1.1)) * (1 + .03 * cos(a * 24)), ri = .07 * r * cos(a * 24) * v * .55; return [sin(a) * rr, cos(a) * rr, r * .36 * sin(PI * pow(v, .6) * .92) * (1 - .35 * a * a * .5) + ri * .6]; }, { f: (u, v) => mi(mi(fa, fb, .5 - .5 * cos((u - .5) * 2.35 * 24)), fb, abs(sin(v * 11)) > .93 ? .7 : 0) }), flaeche(4, 2, (u, v) => { const s = u * 2 - 1; return [s * r * .42, (v - .15) * r * .3 * (1 - .1 * abs(s)), r * .08]; }, { f: () => fb }));
B.muschel = () => {
  const glanz = muster(bunt({ doppel: true, korn: 75, rau: .34, relief: .2, farbe2: 0xe8d8c8, menge: .35 }), 6, [2.6, 0, .4, 1], 0x503020, 0xfff4e8);
  const mund = flaeche(22, 7, (u, v) => { const p = schneckenpunkt(u, .992 - .05 * v), m = [0, 0, 0]; for (let i = 0; i < 6; i++) { const q = schneckenpunkt(i / 6, .992 - .05 * v); m[0] += q[0] / 6; m[1] += q[1] / 6; m[2] += q[2] / 6; } const s = .97 - .97 * v * v; return [m[0] + (p[0] - m[0]) * s, m[1] + (p[1] - m[1]) * s, m[2] + (p[2] - m[2]) * s]; }, { zu: true, f: (u, v) => mi(0xffb8a0, 0x8a2c28, v * 1.25) });
  const i = grp(netz(zus(schneckenhaus(), mund), glanz)); i.rotation.set(.18, .3, 1.02, 'YZX'); const g = mittig(i); g.position.set(.004, 0, -.014);
  const f = netz(zus(faecher(2.2).rotateX(-1.0).rotateY(-.5).translate(-4.2, .5, 4.6), brocken(16, 2, w => [-5 + w() * 10, .06, 3.6 + w() * 2], .15, w => mi(0xf2e2c4, 0xc8a878, w()))), bunt({ doppel: true, korn: 90, rau: .5, relief: .3 })); return grp(g, f);
};
B.kalkstein = () => {
  const fb = (x, y, z) => mi(0xbfae8c, 0x857354, .5 + .5 * rau(x * .5, y * 1.8, z * .5)), eb = [...bruch(12, 31, [5.8, 4.4, 4.4], .16), [0, -1, 0, 3.3], [-.1, .3, 1, 3.6]], l = [felsen(10, eb, 14, fb, .03, 2.4)], F = 0xfff6e2, D = 0xa88c64;
  const drauf = (g, dx, dy, dz, sp, tief = 0) => { const d = V(dx, dy, dz).normalize(); let mx = 0; const as = eb.map(e => { const a = max(0, d.x * e[0] + d.y * e[1] + d.z * e[2]) / e[3]; mx = max(mx, a); return a; }), n = V(); let s = 0; eb.forEach((e, k) => { const a = as[k] / mx; s += pow(a, 14); const q = pow(a, 13) / e[3]; n.add(V(e[0] * q, e[1] * q, e[2] * q)); }); const r = 1 / (mx * pow(s, 1 / 14)); n.normalize(); l.push(g.rotateZ(sp).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n)).translate(d.x * r - n.x * tief, d.y * r - n.y * tief, d.z * r - n.z * tief)); };
  const amm = (r, n) => rohr([...Array(26)].map((_, i) => { const a = i / 25 * n * 2 * PI, q = r * pow(i / 25 * .92 + .08, 1.1); return [cos(a) * q, sin(a) * q, 0]; }), t => (.08 + .24 * t) * r * .8 * (1 + .12 * sin(t * 96)), 52, 6, (t, c) => mi(F, D, .5 + .5 * sin(t * 96 + 3))), ring = r => { const g = new THREE.TorusGeometry(r, r * .36, 5, 10); g.deleteAttribute('uv'); return faerbe(g, F); };
  drauf(faecher(2.2, F, D, 24, 6), -.55, -.3, 1, .35, .1); drauf(amm(1.55, 2.5), .55, -.1, 1, .4, .05); drauf(faecher(1.5, F, D, 20, 5), .1, .75, .8, -.5, .05); drauf(faecher(1.4, F, D, 20, 5), 1, .2, .45, 2.0, .05); drauf(amm(.85, 2.1), -1, .45, .7, 0, .03); drauf(faecher(1.2, F, D, 16, 4), .1, -.7, 1, -1.3, .05); drauf(faecher(1.2, F, D, 16, 4), -1, -.35, .5, 1, .05);
  [[.05, .2, 1, .32], [-.15, .45, 1, .24], [.95, -.45, .8, .3], [-.75, .1, 1, .22], [.4, .5, 1, .26]].forEach(([x, y, z, r]) => drauf(ring(r), x, y, z, 0)); l.push(faecher(2.7, F, D, 24, 7).rotateX(-.3).rotateZ(.3).rotateY(-.25).translate(-1.7, 3.0, 1.1), amm(1.2, 2.4).rotateX(-.75).rotateY(.35).translate(2.0, 3.2, 1.3)); // ragen oben heraus
  return grp(netz(zus(l), bunt({ doppel: true, korn: 85, rau: .95, relief: .9, farbe2: 0xd8caae }), 0, 3.3, 0));
};
B.marmor = () => {
  const m = muster(bunt({ korn: 26, rau: .1, relief: 0, menge: .3, weich: .8, farbe2: 0xe0e4e8 }), 2, [13, .028, .8, .14], 0x767e8c), eb = quader(3.9, 4.0, 3.4).concat([[.7, .7, .1, 4.95], [-.75, .62, .2, 4.8], [.72, .1, .7, 4.75], [-.7, .1, .72, 4.7], [.1, .75, .65, 4.8]]);
  const roh = felsen(8, [...bruch(12, 41, [5.4, 2.4, 4.6], .2), [0, -1, 0, 1.6]], 20, (x, y, z) => mi(0xeae8e4, 0xa8a6a0, .5 + .5 * rau(x, y, z)), .06, 2.2), i = netz(felsen(12, eb, 40, 0xfaf8f4), m, 0, 5.6, 0); i.rotation.y = -.5;
  const f = funken([[-2.6, 8.8, 2.6], [2.9, 6.6, 3.2, .7]], .9, 0xffffff), g = grp(netz(zus(roh, brocken(9, 5, w => [-6 + w() * 12, -1.4, 3.8 + w() * 1.8], .4, () => 0xdad8d2)), bunt({ korn: 110, rau: .95, relief: 1.5, farbe2: 0xb8b8b4 }), 0, 1.6, 0), i, f.l); g.userData.tick = f.tick; return g;
};

// ---------- Geige (steht, Länge entlang y, Decke nach +z) ----------
const GK = new THREE.SplineCurve([[0, .5], [.12, 1.5], [.55, 2.45], [1.3, 3.05], [2.2, 3.28], [3.1, 3.15], [3.75, 2.92], [4.0, 3.02]].map(p => new THREE.Vector2(...p))), GM = new THREE.SplineCurve([[4.02, 2.98], [4.2, 2.45], [4.7, 1.95], [5.4, 1.78], [6.1, 1.9], [6.55, 2.25], [6.75, 2.66]].map(p => new THREE.Vector2(...p))), GO = new THREE.SplineCurve([[6.77, 2.7], [7.0, 2.5], [7.6, 2.55], [8.4, 2.68], [9.2, 2.5], [9.9, 1.9], [10.35, 1.1], [10.5, .4]].map(p => new THREE.Vector2(...p)));
const gumriss = v => v < .4 ? GK.getPoint(v / .4) : v < .62 ? GM.getPoint((v - .4) / .22) : GO.getPoint((v - .62) / .38); // -> x: Höhe, y: halbe Breite
const gbreite = (() => { const t = []; for (let i = 0; i <= 200; i++) { const p = gumriss(i / 200); t.push([p.x, p.y]); } return y => { for (let i = 1; i < t.length; i++) if (t[i][0] >= y) { const [a, b] = [t[i - 1], t[i]]; return a[1] + (b[1] - a[1]) * klemm((y - a[0]) / (b[0] - a[0] || 1)); } return .4; }; })();
const gwoelb = (x, y) => { const w = gbreite(y), u = klemm(abs(x) / w); return .78 + .62 * pow(max(0, 1 - pow(u / .93, 2)), 1.25) * pow(max(0, sin(PI * klemm(y / 10.5, .02, .98))), .45) - (u > .8 && u < .95 ? .03 : 0); };
function quaderlein(p0, p1, w0, w1, d0, d1, f) { const g = new THREE.BoxGeometry(1, 1, 1); g.deleteAttribute('uv'); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + .5; p.setXYZ(i, p0[0] + (p1[0] - p0[0]) * t + p.getX(i) * (w0 + (w1 - w0) * t), p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t + p.getZ(i) * (d0 + (d1 - d0) * t)); } g.computeVertexNormals(); return faerbe(g, f); }
function geigenbau(o) {
  const us = [-1, -.95, -.91, -.87, -.7, -.45, -.2, 0, .2, .45, .7, .87, .91, .95, 1], nu = us.length - 1, vs = 36, rauch = (x, y) => .5 + .5 * rau(x * .9, y * .5, o.saat ?? 1);
  const decke = flaeche(nu, vs, (u, v) => { const p = gumriss(v), x = us[Math.round(u * nu)] * p.y; return [x, p.x, gwoelb(x, p.x)]; }, { f: (u, v) => { const s = abs(us[Math.round(u * nu)]); return abs(s - .91) < .01 ? C(o.ader) : mi(mi(o.hell, o.dunkel, pow(max(s, abs(v - .48) * 1.7), 3) * .8), o.dunkel, .3 * rauch(us[Math.round(u * nu)] * 3, v * 10)); } });
  const boden_ = flaeche(6, vs, (u, v) => { const p = gumriss(v), x = -(u * 2 - 1) * p.y; return [x, p.x, -gwoelb(x, p.x)]; }, { f: () => o.dunkel });
  const zarge = [-1, 1].map(s => flaeche(vs, 1, (u, v) => { const p = gumriss(s > 0 ? 1 - u : u); return [s * p.y * .965, p.x, (v * 2 - 1) * .8]; }, { f: u => mi(o.dunkel, o.hell, .25 + .3 * (sin(u * 90) > 0)) }));
  const floch = s => { const k = new THREE.CatmullRomCurve3([[1.12, 6.15], [.98, 6.32], [.86, 6.1], [1.02, 5.7], [1.28, 5.1], [1.5, 4.5], [1.64, 4.1], [1.5, 3.88], [1.36, 4.05]].map(([x, y]) => V(x, y, 0))), z = (x, y) => gwoelb(x, y) + .035, l = [flaeche(1, 26, (u, v) => { const p = k.getPoint(v), t = k.getTangent(v), b = .055 + .075 * pow(sin(PI * v), 2), d = (u - .5) * 2 * b, x = s * (p.x - t.y * d * s * -1), y = p.y + t.x * d * s * -1; return [x, y, z(x, y)]; }, {})]; for (const [x, y, r] of [[1.1, 6.12, .15], [1.42, 4.06, .19]]) { const c = new THREE.CircleGeometry(r, 10); c.deleteAttribute('uv'); l.push(c.translate(s * x, y, z(s * x, y) + .005)); } l.push(quaderlein([s * 1.0, 5.08, z(s * 1.2, 5.1)], [s * 1.5, 5.12, z(s * 1.3, 5.1)], .05, .05, .02, .02, 0)); return l; };
  const schwarz = [floch(-1), floch(1)].flat().map(g => faerbe(g, 0x0c0806)); // F-Löcher
  const ziel = 1.95, griff = [quaderlein([0, 6.6, 2.02], [0, 14.9, 1.36], 1.28, .78, .22, .22, o.griff ?? 0x17120f), quaderlein([0, .9, 1.85], [0, 3.5, 2.05], .5, 1.15, .16, .2, o.griff ?? 0x17120f), rohr([[0, .1, .6], [0, .5, 1.3], [0, 1.0, 1.85]], .09, 6, 5, 0x17120f), ball(2, d => [d.x * .28, d.y * .28 - .1, d.z * .28], 0x17120f), ball(4, d => { const x = d.x * 1.25, y = d.y * .95; return [x - 1.7, y + 1.35, d.z * .24 + 1.35 + .22 * (x * x + y * y) * .5]; }, o.griff ?? 0x1c1512)];
  const hals = [rohr([[0, 9.9, .15], [0, 10.6, .62], [0, 12.6, .85], [0, 14.6, .85], [0, 15.1, .7]], t => .62 - .16 * stufe(0, .3, t) - .06 * t, 14, 10, (t, c) => mi(o.hell, o.dunkel, .4 + .3 * sin(c * 6.28))), quaderlein([0, 14.8, .82], [0, 17.0, .2], .92, .66, .95, .6, o.dunkel), rohr([...Array(17)].map((_, i) => { const a = -1.2 + i / 16 * 3.6 * PI, r = .86 * pow(1 - i / 16 * .82, 1.0); return [0, 17.45 + sin(a) * r, .1 + -cos(a) * r]; }), t => .33 - .16 * t, 44, 7, mi(o.dunkel, o.hell, .35))]; hals[2].scale(1.75, 1, 1);
  const wirb = [[1, 15.3, .62], [-1, 15.75, .5], [1, 16.2, .38], [-1, 16.65, .26]].filter((_, i) => !(o.alt && i === 1)).flatMap(([s, y, z]) => [rohr([[-s * .55, y, z], [s * 1.05, y, z]], t => .1 + .03 * t, 2, 6, 0x1a130f), ball(2, d => [s * 1.35 + d.x * .34, y + d.y * .3, z + d.z * .13], 0x1a130f)]);
  const steg = flaeche(12, 5, (u, v) => { const x = (u - .5) * (1.9 - .35 * v), b = 1 - pow(abs(u - .5) * 2, 2) * .35, h = v * .92 * b; return [x, 4.95, gwoelb(x, 4.95) * (1 - v) + (1.42 + h) * v]; }, { loch: [{ c: V(0, 4.95, 1.85), r: .13 }, { c: V(-.45, 4.95, 1.75), r: .12 }, { c: V(.45, 4.95, 1.75), r: .12 }], f: () => 0xe0bb80 }), steg2 = verform(steg.clone(), (x, y, z) => [x, 5.08, z]); if (o.alt) for (const g of [steg, steg2]) g.translate(0, -4.95, -1.4).rotateX(-1.35).rotateZ(.5).translate(.5, 4.6, 1.52);
  const sf = o.saite ?? 0xd8d8d4, sait = [-.42, -.14, .14, .42].map((x, i) => o.alt && i !== 2 ? (i === 0 ? rohr([[x * .5, 15.4, .75], [-.5, 13.6, 2.0], [-1.3, 12.6, 2.6], [-1.9, 13.4, 2.4], [-1.5, 14.1, 2.0], [-1.0, 13.5, 2.4], [-1.7, 12.6, 3.0]], .04, 34, 3, sf) : i === 3 ? rohr([[x, 3.3, 2.15], [1.2, 5.2, 2.9], [2.4, 6.0, 2.7], [2.9, 5.1, 2.5], [2.2, 4.8, 2.7], [2.6, 5.8, 3.0]], .04, 30, 3, sf) : null) : zus(rohr([[x * .55, 15.0, 1.44], [x * .8, 9, 1.98], [x, 5.02, o.alt ? 2.05 : 2.42 - x * x * .6]], .036, 6, 3, sf), rohr([[x, 5.02, o.alt ? 2.05 : 2.42 - x * x * .6], [x * .85, 3.3, 2.16]], .036, 1, 3, sf)));
  const riss = o.alt ? [rohr([[-.95, .75], [-.85, 1.8], [-1.0, 2.6], [-.8, 3.6], [-.95, 4.4], [-.75, 5.2]].map(([x, y]) => [x, y, gwoelb(x, y) + .0]), t => .085 * sin(PI * t) + .015, 20, 4, 0x120a06), rohr([[1.9, 7.3], [1.7, 7.9], [1.8, 8.6], [1.6, 9.3]].map(([x, y]) => [x, y, gwoelb(x, y)]), t => .06 * sin(PI * t) + .01, 12, 4, 0x120a06)] : [];
  let holz = zus(decke, boden_, zarge, hals), dunkel = zus(schwarz, griff, wirb, riss), metall = zus(sait), st = zus(steg, steg2);
  if (o.alt) for (const g of [holz, dunkel, metall, st]) verform(g, (x, y, z) => { const t = y / 18, b = 2.3 * pow(stufe(.35, 1, t), 1.2), dr_ = .5 * (t - .3) * stufe(.2, .9, t), c = cos(dr_), s = sin(dr_); return [x * c + z * s + b * 1.0 - .3 * sin(PI * t), y - b * .22 * 1, z * c - x * s - .4 * b + (y < 10.6 ? .22 * sin(y * 1.1) * (x / 3) : 0)]; });
  const g = grp(netz(holz, bunt({ doppel: false, korn: o.korn ?? 130, maserung: 1.2, menge: .42, weich: .35, farbe2: o.f2 ?? 0xd8b890, rau: o.rau ?? .4, relief: o.alt ? .7 : .08, physisch: false })), netz(dunkel, bunt({ doppel: true, korn: 90, rau: o.alt ? .8 : .3, relief: .1 })), netz(metall, bunt({ korn: 50, metall: .5, rau: .25, relief: 0, leucht: o.alt ? 0 : .12, leuchtFarbe: sf })), netz(st, bunt({ doppel: true, korn: 120, rau: .7, relief: .2 }))); return g;
}
function bogen(o = {}) { const st = rohr([[0, 0, 0], [0, 4, -.28], [0, 10, -.42], [0, 16, -.1], [0, 17.2, .15]], t => .15 - .05 * t, 22, 6, o.fa ?? 0x7a3418), l = [st, quaderlein([0, .7, .38], [0, 1.9, .35], .34, .3, .75, .7, 0x17110e), rohr([[0, -.3, 0], [0, .35, 0]], .19, 2, 8, o.me ?? 0xd8d4c8), quaderlein([0, 16.6, .35], [0, 17.5, .35], .2, .16, .6, .75, 0xeee2c8)]; const h = o.lose ? [rohr([[0, 1.8, .7], [.3, 5, 1.6], [-.4, 8, 2.1], [.5, 11, 1.5], [0, 13.5, .9]], .05, 24, 3, 0xd8ccae), rohr([[.05, 1.8, .7], [.8, 4, 1.2], [1.4, 5.6, .6], [1.0, 7, .2]], .05, 16, 3, 0xd8ccae)] : [flaeche(1, 1, (u, v) => [(u - .5) * .3, 1.8 + v * 15.2, .72], { f: () => 0xf4ead0 })]; return netz(zus(l, h), bunt({ doppel: true, korn: 110, maserung: 1, rau: .4, relief: .1 })); }
const aufstellen = (v, b, bx, by, bz, rz, rx, dy = .3) => { v.scale.setScalar(.93); b.scale.setScalar(.9); v.rotation.set(-.2, dy, .06); const g = boden(v); g.position.set(-.012, 0, .004); b.rotation.set(rx, .4, rz); const h = boden(b); h.position.x = bx * Z; h.position.z = bz * Z; const a = grp(g, h); return a; };
B.geige = () => { const v = geigenbau({ hell: 0xe8ac5c, dunkel: 0xb8642a, ader: 0x3a1c0c, rau: .33 }), a = aufstellen(v, bogen(), 5.8, 0, 2.2, .33, -.2); a.userData.tick = (z, dt, t) => { const s = max(0, sin(z * 1.1)); v.position.x = .0006 * sin(z * 46) * s * s * (1 + t); }; return a; };
B.altgeige = () => aufstellen(geigenbau({ alt: true, hell: 0xb08c60, dunkel: 0x6a4a32, ader: 0x20120a, rau: .85, griff: 0x1c1613, saite: 0xb8b0a0, f2: 0x9a8a74, saat: 6 }), bogen({ fa: 0x4e3424, me: 0x7a766c, lose: true }), 5.6, 0, 2.4, .34, -.2);
B.meistergeige = () => { const v = geigenbau({ hell: 0xd2701c, dunkel: 0x6a1c0a, ader: 0x1c0804, rau: .1, f2: 0xf0b060, saite: 0xffdc8a, korn: 110, saat: 3 }), a = aufstellen(v, bogen({ fa: 0x4a1408, me: 0xffd070 }), 5.8, 0, 2.2, .33, -.2), f = funken([[-2.6, 5, 3.2, .8], [.6, 15.6, -1.2, 1], [1.2, 8.2, 1.6, .6]], .9, 0xffe6b0); a.add(...f.l); a.userData.tick = f.tick; return a; };

// ---------- Schneeglöckchen ----------
const zwiebelform = (r, h, o = {}) => dreh([[0, 0], [r * .5, .05], [r * .92, h * .18], [r, h * .34], [r * .82, h * .56], [r * .42, h * .78], [r * .2, h * .93], [r * .1, h]], 36, { nv: 24, ver: (p, a, v) => { const f = 1 + .025 * sin(a * 12) * sin(PI * v) - (o.tot ? .16 * pow(abs(sin(a * 3.5 + p[1] * .25)), .6) * sin(PI * v) + .08 * rau(p[0], p[1], p[2]) : 0); return [p[0] * f + (o.tot ? .5 * v * v * v * 1.6 : 0), p[1], p[2] * f]; }, f: (u, v) => { const st = pow(abs(sin(u * PI * 13 + .5 * rau(v * 6, u * 9))), 9); return mi(mi(o.a ?? 0xd8a868, o.b ?? 0x8a5228, .35 + .5 * rau(u * 9, v * 3) + .25 * (1 - v)), o.c ?? 0x5e3218, st * .75); } });
const wurzelbart = (n, r, l, f, saat) => { const w = wuerfel(saat), x = []; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + w() * .4, q = l * (.6 + w() * .6); x.push(rohr([[cos(a) * r * .4, .35, sin(a) * r * .4], [cos(a) * (r * .7 + q * .4), .22, sin(a) * (r * .7 + q * .4)], [cos(a + .3 * w()) * (r * .7 + q), .06, sin(a + .3 * w()) * (r * .7 + q)]], t => .1 * (1 - t * .8), 7, 4, f)); } return x; };
B.zwiebel = () => {
  const haut = bunt({ doppel: true, korn: 80, maserung: 1, rau: .42, relief: .3, farbe2: 0xd8b48c }), fetzen = [[.6, .3], [2.6, .45], [4.4, .25]].map(([a, k]) => blattraster(5.2, v => 1.15 * sin(PI * (.12 + .8 * v)), (s, v, b) => -1.0 * s * s * .5, 12, 4, (s, v) => mi(0xc08a50, 0x7a4420, abs(s) * .6 + .3 * v)).rotateX(-.12 - k * .3).translate(0, .4, 3.35).rotateY(a)); fetzen.forEach(g => verform(g, (x, y, z) => { const q = zwprofil(y) + .12 + (y > 4 ? (y - 4) * .35 : 0), l = Math.hypot(x, z) || 1; return [x / l * q, y, z / l * q]; }));
  const trieb = ort(grp(netz(zus(blattraster(4.2, v => .62 * pow(1 - v, .45) + .02, (s, v, b) => .42 * (1 - s * s) * (1 - v * .7), 12, 6, (s, v) => mi(0xf0f0d0, 0x86b24a, v * 1.4)), blattraster(3.6, v => .6 * pow(1 - v, .45) + .02, (s, v, b) => .42 * (1 - s * s) * (1 - v * .7), 12, 6, (s, v) => mi(0xf0f0d0, 0x6e9e3c, v * 1.4)).rotateY(PI), ball(3, d => [d.x * .34, d.y * 1.0 + 3.6, d.z * .34], 0xf6f6ec)), bunt({ doppel: true, korn: 60, rau: .5, relief: .2 }))), 0, 7.9, 0);
  const i = grp(netz(zus(zwiebelform(3.6, 8.8), fetzen), haut), trieb, netz(zus(wurzelbart(17, 1.8, 2.8, 0xe8dcb8, 3)), bunt({ rau: .7 }))); i.rotation.z = -.07; const g = boden(i); g.userData.tick = z => { const s = 1 + .012 * sin(z * 1.2); i.children[0].scale.set(s, 1, s); }; return g;
};
const zwprofil = y => { const k = [[0, .2], [.3, 1.9], [1.58, 3.31], [3, 3.6], [4.9, 2.95], [6.9, 1.5], [8.2, .72], [8.8, .36]]; for (let i = 1; i < k.length; i++) if (y <= k[i][0]) { const t = (y - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * t; } return .3; };
B.taubzwiebel = () => {
  const i = grp(netz(zus(zwiebelform(3.0, 7.6, { tot: true, a: 0xa88c68, b: 0x6a4e34, c: 0x38261a })), bunt({ doppel: true, korn: 90, maserung: 1, rau: .95, relief: 1, farbe2: 0xa89680 })), netz(zus(wurzelbart(11, 1.5, 1.6, 0x8a7454, 5), rohr([[.75, 7.4, 0], [1.1, 8.6, .1], [2.0, 9.4, .3], [2.7, 8.9, .5]], t => .22 - .14 * t, 12, 6, 0x8a7a4a)), bunt({ rau: 1 }))); i.rotation.set(.35, .3, -1.05); const g = boden(i); g.position.x = -.022;
  const sch = [[-3.2, 4.2, .4, 1], [3.8, 4.4, 2.2, .8], [.6, 5.6, 1.2, .7], [4.6, -1.8, 3, .9]].map(([x, z, a, s]) => blattraster(4.2, v => 1.4 * sin(PI * (.1 + .82 * v)), (q, v, b) => .75 * q * q + .5 * sin(v * 3) - .1, 10, 4, (q, v) => mi(0xc09a68, 0x7a5434, abs(q) * .6 + .4 * rau(q * 3, v * 5))).scale(s, s, s).rotateX(-PI / 2).rotateY(a).translate(x, .25, z)); return grp(g, netz(zus(sch), bunt({ doppel: true, korn: 90, maserung: .6, rau: .7, relief: .6 })));
};
function bluetenkopf(s = 1, nt = 9, ns = 4) { // hängt vom Ursprung nach unten
  const l = [ball(2, d => [d.x * .42, d.y * .62 - .5, d.z * .42], 0x6e9e3c)]; for (let i = 0; i < 3; i++) l.push(blattraster(3.5, v => .1 + 1.12 * pow(sin(PI * pow(v * .97 + .015, .72)), .85), (q, v, b) => -.5 * q * q * b, nt, ns, (q, v) => mi(0xffffff, 0xe6eee0, .6 * abs(sin(q * 9)) * (1 - v) + (v < .1 ? .8 : 0))).rotateX(PI - .56).translate(0, -.85, .22).rotateY(i * 2.094 + 1.35)); for (let i = 0; i < 3; i++) l.push(blattraster(2.1, v => .12 + .72 * pow(sin(PI * pow(v * .9 + .04, .8)), .7), (q, v, b) => -.4 * q * q * b, max(4, nt - 3), ns, (q, v) => v > .6 && v < .92 && abs(abs(q) - (v - .5) * 1.5) < .34 ? C(0x3f8a24) : C(0xf4f8ec)).rotateX(PI - .16).translate(0, -.85, .2).rotateY(i * 2.094 + 2.4)); l.push(rohr([[0, -.9, 0], [0, -2.2, 0]], t => .16 * (1 - t * .6), 2, 5, 0xe8a83a)); return zus(l).scale(s, s, s); }
const weiss = () => bunt({ doppel: true, korn: 60, rau: .5, relief: .1, menge: .3, farbe2: 0xeef2ee, leucht: .1, leuchtFarbe: 0xf0fff0 });
B.schneeglocke = () => {
  const gr = bunt({ doppel: true, korn: 60, maserung: .6, rau: .5, relief: .25, farbe2: 0xc8d8c0 }), koepfe = [], pf = grp(), blume = (x, z, h, ry, s, ne) => { const b = ort(grp(), x, 2.1, z); b.rotation.set(0, ry, 0); b.add(netz(zus(rohr([[0, 0, 0], [ne * .3, h * .5, 0], [ne, h, 0]], t => .27 - .07 * t, 14, 7, mi(0x7fae58, 0x9ac070, .4)), rohr([[ne, h - .1, 0], [ne + .5, h + 1.2, 0], [ne + 1.5, h + 1.5, 0], [ne + 2.15, h + .75, 0]], t => .13 - .03 * t, 12, 5, 0x7fae58), blattraster(2.7, v => .06 + .3 * sin(PI * (v * .9 + .08)), (q, v, w) => .2 * q * q - v * v * .5, 7, 2, (q, v) => mi(0x8aba60, 0xe8f0d0, abs(q) * .8)).rotateY(PI / 2).rotateZ(-.12).translate(ne, h - .1, 0)), gr)); const k = ort(grp(netz(bluetenkopf(s), weiss())), ne + 2.15, h + .75, 0); b.add(k); koepfe.push(k); pf.add(b); return b; };
  blume(-.1, .2, 11.2, -.25, 1.18, .7); blume(-.6, -.2, 8.2, PI + .45, .92, .5);
  const bl = [[.9, .5, 9.4, .5, .02], [-1.0, .5, 8.6, -.6, .05], [.3, -.8, 10, 2.6, .03], [-.2, 1.1, 6.6, -.1, .07]].map(([x, z, l, a, k]) => biege(blattraster(l, v => .5 * pow(max(0, 1 - pow(v, 5)), .6) * (.7 + .5 * v) + .03, (q, v, b) => .3 * q * q, 14, 4, (q, v) => mi(abs(q) < .1 ? 0xb8d8a8 : 0x6f9f6a, 0x3f7440, .8 - v * .7)), k).rotateX(.2).rotateY(a).translate(x, 2.1, z));
  const zw = zwiebelform(1.7, 4.0), g = grp(netz(erde(5, 2.7, 9), erdstoff()), netz(zw, bunt({ korn: 80, maserung: 1, rau: .5, relief: .3 }), .1, .9, 1.3), netz(zus(bl), gr), pf); 
  g.userData.tick = (z, dt, t) => { koepfe.forEach((k, i) => { k.rotation.z = (.1 + .16 * t) * sin(z * 1.7 + i * 2); k.rotation.x = .07 * sin(z * 1.2 + i); }); pf.rotation.z = .015 * sin(z * .9) * (1 + 2 * t); }; return g;
};
B.blumenmeer = () => {
  const huegel = (x, z) => 2.5 * exp(-(x * x + z * z) / 22) + .35 * rau(x * .6, z * .6, 3) * stufe(6.4, 3.6, Math.hypot(x, z)) + .25, g = grp();
  const moos = flaeche(36, 11, (u, v) => { const a = u * 2 * PI, r = 6.6 * (1 - v) * (1 + .05 * rau(sin(a) * 2, cos(a) * 2)), x = sin(a) * r, z = cos(a) * r; return [x, v < .01 ? 0 : huegel(x, z) + .14 * rau(x * 3, z * 3), z]; }, { zu: true, f: (u, v, p) => mi(0x3e6228, 0x7ea044, .5 + .6 * rau(p[0] * 1.2, p[2] * 1.2)) }); g.add(netz(moos, stoff({ farbe: 0xffffff, farbe2: 0x8ca068, eckfarben: true, korn: 260, rau: 1, relief: 2.4, flaum: .7 })));
  const blatt = (l, b, kipp, y0, rz, f) => blattraster(l, v => .05 + b * pow(sin(PI * pow(v * .96 + .02, .75)), .8), (q, v, bb) => -.55 * q * q * bb + .12 * sin(v * PI), 5, 2, f).rotateX(PI - kipp).translate(0, y0, .1).rotateY(rz);
  const kopf = zus(ball(0, d => [d.x * .26, d.y * .36 - .28, d.z * .26], 0x6e9e3c), [0, 1, 2].map(i => blatt(2.0, .56, .5, -.5, i * 2.094 + .5, (q, v) => mi(0xffffff, 0xdfe8dc, v < .15 ? .8 : .25 * abs(q)))), [0, 1, 2].map(i => blatt(1.2, .4, .16, -.5, i * 2.094 + 1.55, (q, v) => v > .55 && v < .95 ? C(0x7fae4a) : C(0xeef4e6))));
  const bl = zus(kopf.translate(1.15, 5.35, 0), rohr([[0, 0, 0], [.08, 3, 0], [.2, 5.0, 0], [.5, 5.85, 0], [.95, 5.85, 0], [1.15, 5.3, 0]], t => .12 - .05 * t, 9, 4, 0x86b45c), blattraster(1.3, v => .05 + .13 * sin(PI * v), null, 3, 1, () => 0xa8cc80).rotateZ(.1).translate(.22, 5.05, 0)), halm = biege(blattraster(4.6, v => .27 * pow(1 - pow(v, 4), .6) + .02, (q, v, b) => .3 * q * q * b, 5, 2, (q, v) => mi(0x35683a, 0x86b46a, v)), .09); bl.scale(Z, Z, Z); halm.scale(Z, Z, Z);
  const w = wuerfel(19), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), N = 24, H = 42, wm = weiss(), hm = bunt({ doppel: true, korn: 60, rau: .55, relief: .2 }), G = [];
  for (let k = 0; k < 3; k++) { const b = new THREE.InstancedMesh(bl, wm, N / 3), h = new THREE.InstancedMesh(halm, hm, H / 3), s = grp(b, h); for (let i = 0; i < N / 3; i++) { const j = i * 3 + k, a = j * 2.39996, r = 5.5 * sqrt((j + .4) / N), x = cos(a) * r, z = sin(a) * r, gr = .8 + w() * .3 + (r < 2.6 ? .32 : 0); M.compose(V(x * Z * .95, (huegel(x, z) - .1) * Z, z * Z * .9), q.setFromEuler(e.set((w() - .5) * .22 + z * .03, w() * 6.28, (w() - .5) * .22 - x * .02, 'XYZ')), V(gr, gr, gr)); b.setMatrixAt(i, M); } for (let i = 0; i < H / 3; i++) { const j = i * 3 + k, a = j * 2.39996 + 1, r = 5.8 * sqrt((j + .3) / H), x = cos(a) * r, z = sin(a) * r, gr = .7 + w() * .6; M.compose(V(x * Z, (huegel(x, z) - .1) * Z, z * Z * .95), q.setFromEuler(e.set(.12 + w() * .25, w() * 6.28, 0, 'YXZ')), V(gr, gr, gr)); h.setMatrixAt(i, M); } G.push(s); g.add(s); }
  g.userData.tick = (z, dt, t) => G.forEach((s, i) => { s.rotation.z = .022 * sin(z * 1.2 + i * 2.1) * (1 + 2 * t); s.rotation.x = .014 * sin(z * .9 + i * 1.4); }); return g;
};
