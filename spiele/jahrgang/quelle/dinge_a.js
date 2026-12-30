// Die Dinge auf dem Tablett, Teil A: Milch, Trauben, Kartoffel, Ei, Rhabarber, Kohl, Salz, Honig, Kupfer, Brief.
// Alles entsteht aus Formen im Code. Einheit Meter, Unterkante auf y = 0, Schauseite nach +z.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { stoff as stoffRoh, glas, beule, wuerfel } from './stoff.js';

// Fleckenmuster fest aus der Farbe abgeleitet, damit jedes Ding bei jedem Laden gleich aussieht.
const stoff = (o = {}) => stoffRoh({ saat: ((o.farbe ?? 0) % 89 + (o.korn ?? 0) % 7) / 13, ...o });
const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min, pow, exp, sqrt, floor } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const klemm = (x, a = 0, b = 1) => min(b, max(a, x));
const stufe = (a, b, x) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const M = (g, m) => new THREE.Mesh(g, m);
const G = (...k) => { const g = new THREE.Group(); k = k.flat().filter(Boolean); if (k.length) g.add(...k); return g; };

// ---------- Formhelfer ----------
const hz = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - floor(s); };
function rn(x, y, z) { // Rauschen -1..1
  const i = floor(x), j = floor(y), k = floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); const l = (s, t, w) => s + (t - s) * w;
  return 2 * l(l(l(hz(i, j, k), hz(i + 1, j, k), a), l(hz(i, j + 1, k), hz(i + 1, j + 1, k), a), b), l(l(hz(i, j, k + 1), hz(i + 1, j, k + 1), a), l(hz(i, j + 1, k + 1), hz(i + 1, j + 1, k + 1), a), b), c) - 1;
}
function roh(g) { // nur Position, Normale, Farbe; immer mit Index
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  return g;
}
function faerb(g, a, b, fn) { // Eckfarbe: a, oder a→b nach fn(p, n) in 0..1
  const p = g.attributes.position, n = g.attributes.normal, f = new Float32Array(p.count * 3), ca = new THREE.Color(a), cb = new THREE.Color(b ?? a), c = new THREE.Color(), v = V(), w = V();
  for (let i = 0; i < p.count; i++) { let t = 0; if (fn) { v.fromBufferAttribute(p, i); w.fromBufferAttribute(n, i); t = klemm(fn(v, w, i)); } c.copy(ca).lerp(cb, t); c.toArray(f, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(f, 3)); return g;
}
function eins(...l) { l = l.flat().filter(Boolean).map(roh); if (l.some(g => g.attributes.color)) l.forEach(g => g.attributes.color || faerb(g, 0xffffff)); return mergeGeometries(l); }
function glatt(g) { const c = g.attributes.color; roh(g); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-5); g.computeVertexNormals(); return g; }
function verform(g, fn) { // fn(p, n) verändert p, danach glatte Normalen ohne Naht
  const p = g.attributes.position, n = g.attributes.normal, v = V(), w = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); w.fromBufferAttribute(n, i); fn(v, w); p.setXYZ(i, v.x, v.y, v.z); }
  return glatt(g);
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = V(), _p = V();
function T(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { _s.set(...(Array.isArray(s) ? s : [s, s, s])); return g.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s)); }
function wende(g) { roh(g); const i = g.index.array, n = g.attributes.normal; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } for (let k = 0; k < n.array.length; k++) n.array[k] *= -1; return g; }
const rund = (p, n = 24) => new THREE.SplineCurve(p.map(q => new THREE.Vector2(...q))).getPoints(n).map(v => [max(0, v.x), v.y]);
const dreh = (p, seg = 40, a = 0, l = TAU) => roh(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), seg, a, l));
const kugel = (r, a = 24, b = 16) => roh(new THREE.SphereGeometry(r, a, b));
function schlauch(pts, r, seg = 16, rad = 8, platt = 1) { // Rohr mit wechselnder Dicke, Enden geschlossen
  const k = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p))), f = k.computeFrenetFrames(seg, false), P = [], I = [], R = typeof r === 'function' ? r : () => r;
  for (let i = 0; i <= seg; i++) { const t = i / seg, c = k.getPointAt(t), q = R(t), N = f.normals[i], B = f.binormals[i];
    for (let j = 0; j < rad; j++) { const a = j / rad * TAU, x = -cos(a) * q, y = sin(a) * q * platt; P.push(c.x + N.x * x + B.x * y, c.y + N.y * x + B.y * y, c.z + N.z * x + B.z * y); } }
  for (let i = 1; i <= seg; i++) for (let j = 0; j < rad; j++) { const a = (i - 1) * rad + j, b = i * rad + j, c = i * rad + (j + 1) % rad, d = (i - 1) * rad + (j + 1) % rad; I.push(a, b, d, b, c, d); }
  const n = P.length / 3, A = k.getPointAt(0), E = k.getPointAt(1); P.push(A.x, A.y, A.z, E.x, E.y, E.z);
  for (let j = 0; j < rad; j++) I.push(n, j, (j + 1) % rad, n + 1, seg * rad + (j + 1) % rad, seg * rad + j);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// Blatt: wächst ab 0 nach +y und neigt sich mit bieg nach +z. ader: Mittelrippe hell.
function blatt(l, b, { n = 6, m = 4, bieg = 0.8, rinne = 0.25, welle = 0, wz = 9, form = t => pow(sin(PI * pow(t, 0.75)), 0.8), a = 0x5d8a3a, h = 0xa8c070, saat = 1, start = 0 } = {}) {
  const P = [], C = [], I = [], ca = new THREE.Color(a), ch = new THREE.Color(h), c = new THREE.Color(); let y = 0, z = 0;
  for (let i = 0; i <= n; i++) { const t = i / n, w = start + bieg * t; if (i) { y += cos(w) * l / n; z += sin(w) * l / n; }
    for (let j = 0; j <= m; j++) { const u = j / m * 2 - 1, br = form(t) * b / 2, o = rinne * br * u * u + welle * u * u * sin(t * wz + saat + (u > 0 ? 1.7 : 0));
      P.push(u * br, y + sin(w) * o, z - cos(w) * o); c.copy(ca).lerp(ch, exp(-u * u * 14) * (1 - t * 0.5)); C.push(c.r, c.g, c.b); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function kopien(g, m, l) { // l: [Position, Euler|Quaternion, Größe, Farbe]
  const k = new THREE.InstancedMesh(g, m, l.length), c = new THREE.Color();
  l.forEach(([p, r, s, f], i) => { const q = r?.isQuaternion ? r : _q.setFromEuler(r?.isEuler ? r : _e.set(...(r || [0, 0, 0]))); k.setMatrixAt(i, _m.compose(p, q, typeof s === 'number' ? _s.setScalar(s) : s)); if (f != null) k.setColorAt(i, c.set(f)); });
  k.computeBoundingSphere(); return k;
}
function streu(g, n, w) { // zufällige Punkte mit Normale auf einer Oberfläche
  const p = g.attributes.position, nn = g.attributes.normal, ix = g.index.array, A = [], a = V(), b = V(), c = V(), l = []; let s = 0;
  for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]).sub(a); c.fromBufferAttribute(p, ix[i + 2]).sub(a); s += b.cross(c).length(); A.push(s); }
  for (let k = 0; k < n; k++) { const z = w() * s; let lo = 0, hi = A.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; A[m] < z ? lo = m + 1 : hi = m; } let u = w(), v = w(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const o = lo * 3;
    a.fromBufferAttribute(p, ix[o]); b.fromBufferAttribute(p, ix[o + 1]); c.fromBufferAttribute(p, ix[o + 2]); const P = V().addScaledVector(a, 1 - u - v).addScaledVector(b, u).addScaledVector(c, v);
    a.fromBufferAttribute(nn, ix[o]); b.fromBufferAttribute(nn, ix[o + 1]); c.fromBufferAttribute(nn, ix[o + 2]); l.push([P, V().addScaledVector(a, 1 - u - v).addScaledVector(b, u).addScaledVector(c, v).normalize()]); }
  return l;
}
const OBEN = V(0, 1, 0), nach = (n) => new THREE.Quaternion().setFromUnitVectors(OBEN, n.clone().normalize());
const haarform = (l, d) => T(roh(new THREE.ConeGeometry(d, l, 3, 1, true)), 0, l / 2, 0);
function leinwand(b, h, mal) { const c = document.createElement('canvas'); c.width = b; c.height = h; mal(c.getContext('2d'), b, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function schrift(x, X, Y, b, h, w, farbe = '#3a2c22', dick = 1.6) { // Handschrift als Schwünge
  x.strokeStyle = farbe; x.lineWidth = dick; x.lineCap = 'round'; let p = X; while (p < X + b) { const wl = (14 + w() * 34) * h / 10; x.beginPath(); x.moveTo(p, Y); const e = min(p + wl, X + b); while (p < e) { const o = w(); const hh = o > .82 ? h * 1.1 : o < .1 ? -h * .7 : h * .5; x.bezierCurveTo(p + h * .1, Y - hh, p + h * .45, Y - hh, p + h * .3, Y); p += h * (.4 + w() * .15); x.lineTo(p, Y - h * .06); } x.stroke(); p += h * .55; }
}

// ---------- Stoffe ----------
const bunt = (o = {}) => stoff({ farbe: 0xffffff, farbe2: 0xcfc4b8, korn: 90, menge: .4, eckfarben: true, saat: 3, ...o });
const holz = (o = {}) => stoff({ farbe: 0xa9743f, farbe2: 0x6d431f, korn: 260, menge: .46, weich: .5, maserung: 1.6, rau: .72, relief: .5, saat: 5, ...o });
function haken(m, name, suche, code) { const alt = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { alt.call(m, s, r); s.fragmentShader = s.fragmentShader.replace(suche, code + '\n' + suche); }; m.customProgramCacheKey = () => key + name; return m; }
// Gespielte Spiegelung: warmer Kerzenschein, heller Horizont, dunkler Boden. Ohne Umgebungsbild.
const spiegel = (m, st = 1) => haken(m, 'sp' + st, '#include <opaque_fragment>', `{ vec3 sr=reflect(-normalize(vViewPosition),normal);
  float so=sr.y+.12*sin(sr.x*4.); float sk=pow(max(dot(sr,normalize(vec3(-.62,.42,.55))),0.),22.); float sf=pow(max(dot(sr,normalize(vec3(.75,.25,.3))),0.),7.);
  vec3 su=mix(vec3(.05,.03,.02),vec3(.52,.46,.42),smoothstep(-.45,.22,so))*(1.-.80*smoothstep(.30,.95,so)); su+=vec3(.30,.17,.09)*smoothstep(-.35,-.75,so); su+=vec3(2.4,1.65,.95)*sk+vec3(.22,.30,.38)*sf;
  outgoingLight+=diffuseColor.rgb*su*${st.toFixed(2)}+vec3(1.,.8,.55)*sk*${(st * .12).toFixed(3)}; }`);
// Flüssigkeit: dunkler Rand, und auf der Seite gegenüber der Kerze glüht das Licht hindurch.
const saftig = (m, st = .5) => haken(m, 'fl' + st, '#include <opaque_fragment>', `{ float sn=clamp(dot(normalize(vViewPosition),normal),0.,1.); float sg=smoothstep(-.1,1.,dot(normal,normalize(vec3(.70,-.30,.50)))); outgoingLight*=mix(.42,1.08,smoothstep(0.,.75,sn)); outgoingLight+=diffuseColor.rgb*sg*${st.toFixed(2)}; }`);
// Glas mit hellen Streifen vom Kerzenschein
const scheibe = (f, d, st = 1) => haken(glas(f, d), 'gs' + st, '#include <opaque_fragment>', `if(gl_FrontFacing){ vec3 gs=reflect(-normalize(vViewPosition),normal); float g1=exp(-pow((gs.x+.74)/.060,2.))*smoothstep(-.75,-.25,gs.y); float g2=exp(-pow((gs.x-.84)/.035,2.))*.45*smoothstep(-.6,-.1,gs.y); float ga=(g1*.62+g2*.55)*${st.toFixed(2)}; outgoingLight+=vec3(1.25,1.0,.72)*ga; diffuseColor.a=min(1.,diffuseColor.a+ga*.75); }`);
function strang(pts, b, n = 6, dreh = 1) { // flacher Streifen, sehr billig
  const k = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), P = [], I = [], t = V(), s = V(); for (let i = 0; i <= n; i++) { const c = k.getPointAt(i / n); k.getTangentAt(i / n, t); (dreh.isVector3 ? s.copy(dreh) : s.set(sin(i * .5 * dreh), cos(i * .5 * dreh), .35)).cross(t).normalize().multiplyScalar(b); P.push(c.x - s.x, c.y - s.y, c.z - s.z, c.x + s.x, c.y + s.y, c.z + s.z); if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q - 1, q + 1, q); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const HOLZ2 = { farbe: 0x8a5a30, farbe2: 0x4e2f18 };

// ---------- Milch und Käse ----------
const FLA = [[0, .003], [.03, .001], [.0375, 0], [.0415, .004], [.0425, .011], [.0425, .088], [.0412, .098], [.0355, .111], [.030, .121], [.0278, .131], [.0278, .143], [.0312, .1455], [.0322, .150], [.0308, .1545], [.0282, .1545], [.0262, .151], [.0262, .130], [.0285, .119], [.034, .109], [.0395, .097]];
const flasche = () => { const f = M(dreh(FLA, 40), scheibe(0xcfe0dc, .16)); f.renderOrder = 3; return f; };
function milch() {
  const m = stoff({ farbe: 0xfffaf0, farbe2: 0xf3e8d4, korn: 30, menge: .4, rau: .32, relief: 0, leucht: .10, leuchtFarbe: 0xfff0dc });
  const bauch = M(dreh([[0, .005], [.036, .005], [.0405, .010], [.0409, .02], [.0409, .092]], 44), m), oben = M(dreh([[.0403, -.0075], [.0409, 0], [.0402, .0016], [.037, .0008], [0, .0006]], 44), m); oben.position.y = .091;
  const blasen = kopien(kugel(1, 10, 6), m, [[V(.037, .0012, .008), 0, .0022], [V(.0365, .001, .013), 0, .0014], [V(.034, .001, .016), 0, .0018], [V(-.02, .001, .03), 0, .0016]]); oben.add(blasen);
  // Stoffband mit Schleife um den Hals
  const band = M(eins(faerb(dreh([[.0285, .126], [.0296, .127], [.0298, .131], [.0296, .135], [.0285, .136]], 40), 0x86b0cf), ...[-1, 1].map(s => faerb(schlauch([[0, .131, .030], [s * .010, .137, .034], [s * .016, .133, .034], [s * .009, .127, .034], [0, .131, .031]], t => .0028 * sin(PI * min(1, t + .15)) + .0008, 14, 6, .5), 0x86b0cf)), ...[-1, 1].map(s => faerb(schlauch([[0, .130, .031], [s * .004, .121, .036], [s * .009, .108, .041]], t => .0014 + .0012 * t, 8, 6, .35), 0x9cc2dc)), faerb(T(kugel(.0034, 10, 8), 0, .131, .032), 0x6f9cbf)), bunt({ korn: 500, relief: .8, rau: .9 }));
  const g = G(bauch, oben, band, flasche());
  g.userData.tick = (z, dt, t) => { const a = .022 + .085 * t; oben.rotation.set(sin(z * 5.1) * a, 0, cos(z * 4.3) * a); }; return g;
}
function loeffel(l = .13) { return eins(schlauch([[0, .02, 0], [.001, l * .6, 0], [0, l, 0]], t => .0032 + .0012 * pow(abs(t - .4), 2) * 6, 10, 8), T(kugel(.011, 16, 10), 0, .012, 0, 0, 0, 0, [1, 1.35, .45])); }
function dickmilch() {
  const m = stoff({ farbe: 0xfff4dc, farbe2: 0xf0dfb6, korn: 70, menge: .42, rau: .5, relief: 1.1, leucht: .06, leuchtFarbe: 0xfff0d0 });
  const unten = M(verform(dreh([[0, .005], [.036, .005], [.0402, .010], [.0409, .02], [.0409, .066], [.038, .070], [0, .070]], 40), (p, n) => { if (p.y > .06) p.y += .003 * rn(p.x * 90, 3, p.z * 90); }), m);
  const wackel = verform(dreh(rund([[0, 0], [.030, -.001], [.0395, .004], [.0392, .018], [.031, .028], [.014, .033], [0, .033]], 22), 40), (p, n) => { const w = .0045 * rn(p.x * 85 + 4, p.y * 85, p.z * 85); p.addScaledVector(n, w); const r = Math.hypot(p.x, p.z); if (r > .0405) { p.x *= .0405 / r; p.z *= .0405 / r; } });
  const oben = M(wackel, m); oben.position.y = .068;
  const molke = M(dreh([[.0408, .062], [.0411, .064], [.0411, .084], [.0400, .0855], [0, .0855]], 40), stoff({ farbe: 0xe8d98a, farbe2: 0xd6c56a, glas: .5, rau: .15, relief: 0 })); molke.renderOrder = 2;
  const lo = M(loeffel(.118), holz()); lo.position.set(.003, .064, 0); lo.rotation.set(-.05, .4, -.13);
  const g = G(unten, oben, molke, lo, flasche());
  g.userData.tick = (z, dt, t) => { const a = .02 + .07 * t, w = sin(z * 9) * a; oben.scale.set(1 - abs(w) * .1, 1 + w * .6, 1 - abs(w) * .1); lo.rotation.z = -.13 + w * .5; lo.rotation.x = -.05 + cos(z * 7) * a * .4; }; return g;
}
function brett(o = {}) { // rundes Brettchen mit Griff nach rechts
  const s = new THREE.Shape(), r = .0605; s.absarc(0, 0, r, PI / 2 + .2, PI / 2 - .2 + TAU, false); s.lineTo(.0105, r + .013); s.quadraticCurveTo(.0105, r + .021, .004, r + .021); s.lineTo(-.004, r + .021); s.quadraticCurveTo(-.0105, r + .021, -.0105, r + .013);
  const l = new THREE.Path(); l.absarc(0, r + .0115, .0042, 0, TAU, true); s.holes.push(l);
  const g = new THREE.ExtrudeGeometry(s, { depth: .0055, bevelEnabled: true, bevelThickness: .0018, bevelSize: .0018, bevelSegments: 2, curveSegments: 15 }); g.translate(0, 0, .0018);
  const b = M(roh(g), holz(o)); b.rotation.set(-PI / 2, 0, -PI / 2); b.position.x = -.0105; return b;
}
const BY = .0091, BX = -.0105; // Oberseite und Mitte des Brettchens
function laib({ r = .05, h = .045, offen = 1.7, schief = 0, bauch = .03, loch = [], innen = 0xf2cf6a, tief = 0xb98a30, rand = 0x9c6a2a, dick = .07, uneben = 0, saat = 1 }) {
  const pr = []; const e = .16; for (let i = 0; i <= 5; i++) { const a = -PI / 2 + i / 5 * PI / 2; pr.push([r * (1 - e) + cos(a) * r * e, h * .16 + sin(a) * h * .16]); } for (let i = 1; i < 6; i++) pr.push([r * (1 + bauch * sin(i / 6 * PI)), h * (.16 + .68 * i / 6)]); for (let i = 0; i <= 5; i++) { const a = i / 5 * PI / 2; pr.push([r * (1 - e) + cos(a) * r * e, h * .84 + sin(a) * h * .16]); }
  const stoer = p => { if (!uneben) return p; const q = Math.hypot(p.x, p.z) / r, w = uneben * rn(p.x * 60 + saat, p.y * 60, p.z * 60) * q; p.x *= 1 + w / r; p.z *= 1 + w / r; p.y += p.y > h * .5 ? uneben * .8 * rn(p.x * 50, 9 + saat, p.z * 50) : 0; return p; };
  let rinde = dreh([[0, 0], [r * .5, 0], ...pr, [r * .75, h], [r * .5, h], [r * .25, h], [0, h]], 40, offen / 2 + schief, TAU - offen); if (uneben) { const p = rinde.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { stoer(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } rinde.computeVertexNormals(); }
  const fl = [1, -1].map((s, k) => { const teile = [], um = pr.map(([x, y]) => new THREE.Vector2(s * x, y)), inn = pr.map(([x, y]) => new THREE.Vector2(s * (x - r * dick), h / 2 + (y - h / 2) * (1 - 2 * dick * r / h)));
    const F = new THREE.Shape([new THREE.Vector2(0, inn[0].y), ...inn, new THREE.Vector2(0, inn[inn.length - 1].y)]);
    for (const [lx, ly, lr] of loch[k] || []) { const c = new THREE.Path(); c.absarc(s * lx * r, ly * h, lr, 0, TAU, true); F.holes.push(c); const b = wende(T(roh(new THREE.SphereGeometry(lr * 1.04, 16, 5, 0, TAU, 0, PI / 2)), 0, 0, 0, -PI / 2, 0, 0, [1, 1, 1])); T(b, s * lx * r, ly * h, 0); teile.push(faerb(b, innen, tief, p => .25 + -p.z / lr)); }
    teile.push(faerb(roh(new THREE.ShapeGeometry(F, 16)), innen, tief, p => .25 * stufe(.6, 1, abs(p.x) / r)));
    teile.push(faerb(roh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), ...um, new THREE.Vector2(0, h), new THREE.Vector2(0, inn[inn.length - 1].y), ...inn.slice().reverse(), new THREE.Vector2(0, inn[0].y)]))), rand));
    const g = eins(teile), phi = schief + s * offen / 2, d = V(s * sin(phi), 0, s * cos(phi)); g.applyMatrix4(new THREE.Matrix4().makeBasis(d, OBEN, d.clone().cross(OBEN))); if (uneben) { const p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { stoer(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } } return g; });
  return { rinde, schnitt: eins(fl), fl, pr };
}
const back = g => { g.updateMatrix(); g.children.forEach(c => c.geometry.applyMatrix4(g.matrix)); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); return g; }; // Lage fest einrechnen
const setz = (m, x = BX, y = BY, z = 0) => { m.position.set(x, y, z); return m; };
function frischkaese() {
  const g0 = dreh(rund([[0, 0], [.030, 0], [.046, .001], [.0500, .006], [.0480, .024], [.0450, .040], [.040, .0465], [.030, .046], [.012, .0445], [0, .044]], 24), 88);
  const k = verform(g0, (p, n) => { const a = Math.atan2(p.x, p.z), s = stufe(.003, .009, p.y) * (1 - stufe(.038, .046, p.y)); p.addScaledVector(n, s * .0021 * cos(a * 22) + s * .0007 * cos(p.y * 820) + .0008 * rn(p.x * 40, p.y * 40, p.z * 40)); });
  const kaese = setz(M(k, stoff({ farbe: 0xfffaf0, farbe2: 0xf3e8d2, korn: 160, menge: .36, rau: .42, relief: .22, leucht: .06, leuchtFarbe: 0xfff2e0 })));
  const pf = M(verform(dreh([[0, 0], [.0535, 0], [.0550, .0008], [.0535, .0013], [0, .0013]], 40), p => { const a = Math.atan2(p.x, p.z), w = 1 + .05 * sin(a * 3 + 1) + .03 * sin(a * 5); p.x *= w; p.z *= w; }), stoff({ farbe: 0xf4ecd0, farbe2: 0xe9dcb4, glas: .55, rau: .08, relief: 0 })); setz(pf);
  const kr = M(eins(T(blatt(.030, .019, { n: 8, m: 6, bieg: .9, welle: .0012, a: 0x4f9a36, h: 0xa8d070 }), .003, .0455, .004, 1.15, 2.4, 0), T(blatt(.028, .018, { n: 8, m: 6, bieg: .8, welle: .0012, a: 0x5aa83e, h: 0xb4d87c, saat: 4 }), -.002, .0455, .003, 1.2, -1.2, 0), T(blatt(.016, .012, { n: 6, m: 4, bieg: .5, a: 0x72b84c, h: 0xc4e08c }), 0, .046, 0, .6, .5, 0)), bunt({ doppel: true, rau: .45, relief: .3 })); setz(kr);
  return G(brett(), kaese, pf, kr);
}
function lakenkaese() {
  const w = wuerfel(4), qu = (a, b, c, s) => { const g = verform(roh(new THREE.BoxGeometry(a, b, c, floor(a * 260), floor(b * 260) + 1, floor(c * 260))), (p) => { const q = V(max(abs(p.x) - a / 2 + .005, 0), max(abs(p.y) - b / 2 + .005, 0), max(abs(p.z) - c / 2 + .005, 0)); const l = q.length(); if (l > .005) { const f = .005 / l; p.x = Math.sign(p.x) * (abs(p.x) - q.x * (1 - f)); p.y = Math.sign(p.y) * (abs(p.y) - q.y * (1 - f)); p.z = Math.sign(p.z) * (abs(p.z) - q.z * (1 - f)); }
    let d = .0010 * rn(p.x * 260 + s, p.y * 260, p.z * 260) + .0015 * rn(p.x * 70, p.y * 70 + s, p.z * 70); d -= .0022 * stufe(.52, .8, rn(p.x * 190 + s, p.y * 190, p.z * 190 + 7)); p.addScaledVector(p.clone().normalize(), d); }); return g; };
  const m = stoff({ farbe: 0xfdf8ec, farbe2: 0xe2d8c0, korn: 170, menge: .34, rau: .8, relief: .6 });
  const k = setz(M(eins(T(qu(.068, .040, .046, 1), -.004, .021, -.012, 0, .12, 0), T(qu(.060, .012, .040, 5), .004, .0068, .034, .05, -.12, .02)), m));
  const salz = [], add = (x, y, z, s) => salz.push([V(x, y, z), [w() * 3, w() * 3, w() * 3], s]); for (let i = 0; i < 55; i++) { const a = w() * TAU, r = .038 + w() * .018; add(cos(a) * r, .0012, sin(a) * r, .0011 + w() * .0016); } for (let i = 0; i < 40; i++) add(-.004 + (w() - .5) * .06, .0418, -.012 + (w() - .5) * .036, .001 + w() * .0018);
  const s = setz(kopien(roh(new THREE.BoxGeometry(1, 1, 1)), stoff({ farbe: 0xffffff, farbe2: 0xdfeaf0, korn: 2, rau: .25, relief: 0, leucht: .12, leuchtFarbe: 0xffffff }), salz));
  const pf = setz(M(verform(dreh([[0, 0], [.054, 0], [.0555, .0009], [.054, .0015], [0, .0015]], 48), p => { const a = Math.atan2(p.x, p.z), q = 1 + .05 * sin(a * 3 + 2) + .04 * sin(a * 4); p.x *= q; p.z *= q; }), stoff({ farbe: 0xd8e4dc, farbe2: 0xc4d6cc, glas: .5, rau: .05, relief: 0 })));
  return G(brett(HOLZ2), k, s, pf);
}
const LOCH = [[[.32, .62, .0062], [.60, .34, .0076], [.24, .24, .0042], [.74, .72, .0044], [.52, .80, .0030]], [[.36, .36, .0074], [.66, .64, .0066], [.30, .76, .0040], [.74, .26, .0036], [.52, .16, .0026]]];
function hartkaese() {
  const k = laib({ loch: LOCH, innen: 0xf6d06a, tief: 0xb07a20, rand: 0xa86a24, schief: .12 });
  const rinde = setz(M(k.rinde, stoff({ farbe: 0xd29a3e, farbe2: 0xa9691f, korn: 60, menge: .42, rau: .55, relief: .7 }))), innen = setz(M(k.schnitt, bunt({ farbe2: 0xeadcb8, korn: 120, relief: .35, rau: .5 })));
  // Das Eckchen, das schon jemand abgeschnitten hat
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(.036, .007); s.quadraticCurveTo(.0385, 0, .036, -.007); s.lineTo(0, 0); const ec = roh(new THREE.ExtrudeGeometry(s, { depth: .017, bevelEnabled: true, bevelThickness: .0008, bevelSize: .0008, bevelSegments: 2, curveSegments: 8 }));
  faerb(ec, 0xf6d06a, 0xb87828, p => stufe(.0335, .0355, p.x)); T(ec, 0, 0, 0, -PI / 2, 0, 0); const eck = setz(M(ec, innen.material), .004, BY + .0008, .040); eck.rotation.y = .12;
  return G(brett(), rinde, innen, eck);
}
function zahn() { // Krone mit Kuhle, zwei Wurzeln
  const k = verform(kugel(1, 20, 14), p => { const o = p.y; p.x *= .0078 * (1 + .10 * o); p.z *= .0062 * (1 + .08 * o); p.y = p.y * .0068 + .0125 - (o > 0 ? .0026 * exp(-pow(p.x / .0030, 2)) : 0); });
  return eins(k, ...[-1, 1].map(s => schlauch([[s * .0030, .0120, 0], [s * .0046, .0060, 0], [s * .0040, -.0010, 0], [s * .0030, -.0055, 0]], t => .0038 * (1 - .72 * t), 9, 9)));
}
function uraltkaese() {
  const k = laib({ r: .048, h: .038, bauch: -.03, uneben: .0032, loch: LOCH.map(l => l.map(([x, y, r]) => [x, y, r * .85])), innen: 0xeba844, tief: 0x7d4414, rand: 0x4c2c12, dick: .12, schief: .12 });
  const w = wuerfel(8), innen = setz(M(k.schnitt, bunt({ farbe2: 0xb89058, korn: 170, menge: .5, relief: 1.3, rau: .75 }))), rinde = setz(M(k.rinde, stoff({ farbe: 0x7a4c24, farbe2: 0x3a2412, korn: 85, menge: .5, weich: .2, rau: .85, relief: 2 })));
  // Risse im Laib, weiße Reifekristalle, Rindenbrösel
  const risse = []; for (let i = 0; i < 7; i++) { const a = .5 + i * .72 + w() * .4, q = []; let r = .012 + w() * .01, b = a; for (let j = 0; j < 5; j++) { q.push([sin(b) * r, .0381 + .0026 * rn(sin(b) * r * 50, 9 + 1, cos(b) * r * 50), cos(b) * r]); r += .0062; b += (w() - .5) * .35; } risse.push(schlauch(q, t => .0010 * sin(PI * t) + .0002, 8, 4, .6)); }
  const ri = setz(M(eins(risse), stoff({ farbe: 0x1c1008, relief: 0, rau: 1 })));
  const kr = kopien(kugel(1, 5, 3), stoff({ farbe: 0xfff2d0, rau: .3, relief: 0 }), [...streu(k.schnitt, 30, w).map(([p, n]) => [p.addScaledVector(n, .0002), 0, .0005 + w() * .0008])]); setz(kr);
  const br = setz(kopien(verform(roh(new THREE.IcosahedronGeometry(1, 0)), p => p.multiplyScalar(1 + .3 * rn(p.x * 2, p.y * 2, p.z * 2))), rinde.material, Array.from({ length: 12 }, () => [V(.002 + (w() - .5) * .06, .0012, .036 + w() * .018), [w() * 6, w() * 6, 0], .001 + w() * .0018])));
  const z = setz(M(zahn(), stoff({ farbe: 0xfffcf0, farbe2: 0xeadfc0, korn: 200, menge: .3, rau: .2, relief: 0, leucht: .08, leuchtFarbe: 0xffffff }))); z.position.set(.004, BY + .0052, .038); z.rotation.set(-.15, -.25, .20);
  return G(brett({ farbe: 0x7d5a38, farbe2: 0x3e2a18 }), rinde, innen, ri, kr, br, z);
}
function maus() { // sitzt aufrecht und knabbert, Blick nach -x
  const k = verform(kugel(1, 16, 11), p => { p.x *= .0085; p.z *= .0085; p.y = p.y * .0115 + .0115; p.x -= stufe(.012, .022, p.y) * .003; }), h = verform(kugel(.0068, 16, 10), p => { if (p.x < 0) { const t = -p.x / .0068; p.x *= 1.55; p.y = p.y * (1 - .55 * t) - .0012 * t; p.z *= 1 - .6 * t; } });
  return eins(k, T(h, -.0055, .0235, 0), ...[-1, 1].map(s => T(dreh(rund([[0, 0], [.0035, .0005], [.0048, .0022], [.0042, .0026], [.003, .0014], [0, .001]], 7), 12), -.0025, .0285, s * .0052, s * .35, 0, .9 + PI / 2 * .3)), T(kugel(.0015, 8, 6), -.0165, .0224, 0), ...[-1, 1].map(s => schlauch([[-.004, .0145, s * .006], [-.0095, .0135, s * .005], [-.013, .0155, s * .002]], .0016, 6, 5)), ...[-1, 1].map(s => T(kugel(.0045, 10, 6), -.004, .0022, s * .006, 0, 0, 0, [1.5, .5, .8])), schlauch([[.006, .003, 0], [.014, .0015, .004], [.018, .0015, .012], [.013, .0015, .019], [.005, .0015, .021]], t => .0016 * (1 - t * .75), 16, 5));
}
const KALK = { farbe: 0xd3ccbc, farbe2: 0x8f8a80, korn: 75, menge: .42, rau: .82, relief: 1.6 };
function steinkaese() {
  const k = laib({ r: .049, h: .042, uneben: .0022, loch: LOCH, innen: 0xffffff, tief: 0x5e5a55, rand: 0xb0aaa0, dick: .09, schief: .12 }), m = stoff(KALK), w = wuerfel(6);
  const tropf = []; for (let i = 0; i < 11; i++) { const a = 1.08 + (i + w() * .6) / 11 * (TAU - 2.0), l = i % 3 ? .006 + w() * .012 : .026 + w() * .008, r = .0495, dk = .6 + w() * .75; tropf.push(schlauch([[sin(a) * r * .72, .0428, cos(a) * r * .72], [sin(a) * r * .94, .0424, cos(a) * r * .94], [sin(a) * r * 1.035, .036, cos(a) * r * 1.035], [sin(a) * r * 1.04, .037 - l, cos(a) * r * 1.04]], t => dk * (.0040 * (1 - .55 * t) + .0014 * stufe(.8, .95, t)) * (.35 + .65 * stufe(0, .3, t)), 7, 6)); }
  const steif = M(eins(tropf), stoff({ farbe: 0xeee7d8, farbe2: 0xbab2a2, korn: 90, menge: .4, rau: .45, relief: .8 }));
  const ma = M(maus(), stoff({ farbe: 0xe6e0d2, farbe2: 0xb8b1a4, korn: 90, menge: .35, rau: .7, relief: .35 })); ma.rotation.y = .18; ma.scale.setScalar(1.45);
  const br = brett(); br.material = stoff({ ...KALK, farbe: 0xb9b2a4, farbe2: 0x77736c, maserung: 1 });
  return G(br, setz(M(k.rinde, m)), setz(M(k.schnitt, bunt({ farbe: 0xd8d1c2, farbe2: 0xa09a8e, relief: 1.4, rau: .85 }))), setz(steif), setz(ma, .012, BY, .040));
}
function blauschnitt(k, schief, offen, r, h, w, n) {
  const teile = [], seite = v => { const phi = schief + v * offen / 2; return [V(sin(phi), 0, cos(phi)), V(-cos(phi) * v, 0, sin(phi) * v)]; };
  const flach = (v, um, x0, y0) => { const [D, N] = seite(v), P = [x0 * D.x + N.x * .0003, y0, x0 * D.z + N.z * .0003], I = [], nn = [N.x, 0, N.z]; um.forEach(([x, y], i) => { P.push(x * D.x + N.x * .0003, y, x * D.z + N.z * .0003); nn.push(N.x, 0, N.z); const a = i + 1, b = (i + 1) % um.length + 1; v > 0 ? I.push(0, a, b) : I.push(0, b, a); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(I); return g; };
  const inn = (x, y) => [klemm(x, .05 * r, .90 * r), klemm(y, .08 * h, .92 * h)];
  for (const v of [1, -1]) for (let i = 0; i < n; i++) { let x = (.12 + .76 * ((i * .618 + .1 * v + w() * .1) % 1 + 1) % 1) * r, y = (.12 + .74 * ((i * .381 + w() * .15) % 1)) * h, a = w() * TAU; const kn = 4 + floor(w() * 4);
    for (let j = 0; j < kn; j++) { const R = (.0009 + .0019 * pow(w(), 1.6)) * (1 - j / kn * .5), s = 1 + w() * 1.3, um = [], c = cos(a), q = sin(a), o = w() * 9; for (let e = 0; e < 9; e++) { const b = e / 9 * TAU, l = R * (.75 + .45 * hz(e, o, j)), X = cos(b) * l * s, Y = sin(b) * l * .72; um.push(inn(x + X * c - Y * q, y + X * q + Y * c)); } teile.push(flach(v, um, ...inn(x, y))); a += (w() - .5) * 1.3; const st = R * s * 1.25 + .0006; x += cos(a) * st; y += sin(a) * st; } }
  return M(eins(teile), stoff({ farbe: 0x6a9cbe, farbe2: 0x3a6a86, korn: 330, menge: .5, rau: .9, relief: .6 }));
}
const BLOCH = [[[.55, .5, .0036], [.28, .72, .0026]], [[.42, .42, .0034], [.72, .66, .0028]]];
function blaukaese() {
  const o = { r: .049, h: .046, offen: 1.7, uneben: .0022, loch: BLOCH, innen: 0xfbf1d4, tief: 0x3d6374, rand: 0xc9c4a8, dick: .05, schief: .12, saat: 5 }, k = laib(o), w = wuerfel(21);
  const rinde = setz(M(k.rinde, stoff({ farbe: 0xe9e2cc, farbe2: 0x5f88a0, korn: 70, menge: .50, weich: .25, rau: .95, relief: 1.6, flaum: .6 }))), innen = setz(M(k.schnitt, bunt({ farbe2: 0xe4dcc0, korn: 90, relief: .6, rau: .5 })));
  const fl = setz(kopien(haarform(.0026, .0003), stoff({ farbe: 0xcfe0e6, rau: 1, relief: 0 }), streu(k.rinde, 560, w).filter(([p]) => p.y > .004).map(([p, n]) => [p, nach(n.add(V((w() - .5) * .9, (w() - .5) * .9, (w() - .5) * .9))), .4 + w() * .9, [0xe8efe8, 0xaec8d2, 0x7fa4b4][floor(w() * 3)]])));
  return G(brett(HOLZ2), rinde, innen, setz(blauschnitt(k, .12, 1.7, .049, .046, w, 22)), fl);
}
function wanderkaese() {
  const o = { r: .046, h: .044, offen: 1.5, uneben: .0034, loch: [[[.50, .60, .0050], [.26, .28, .0022]], [[.50, .60, .0050], [.74, .30, .0026]]], innen: 0xf0e4b8, tief: 0x1c3440, rand: 0x8fa09a, dick: .05, schief: .1, saat: 5 }, k = laib(o), w = wuerfel(33), leib = new THREE.Group(); leib.position.y = .034;
  const pelz = stoff({ farbe: 0xffffff, rau: 1, relief: 0 });
  leib.add(M(k.rinde, stoff({ farbe: 0xb9c4b4, farbe2: 0x4e7486, korn: 70, menge: .52, weich: .25, rau: .95, relief: 1.8, flaum: .7 })), M(k.schnitt, bunt({ farbe2: 0xc8c69c, korn: 80, relief: .8, rau: .55 })), blauschnitt(k, .1, 1.5, .046, .044, w, 14),
    kopien(haarform(.0072, .00042), pelz, streu(k.rinde, 520, w).filter(([p]) => p.y > .003).map(([p, n]) => [p, nach(n.add(V((w() - .5) * .8, .15 + (w() - .5) * .6, (w() - .5) * .8))), .45 + w() * .9, [0xdfe8dc, 0x9dbcc6, 0x5f8a9c, 0x7d9a8a][floor(w() * 4)]])));
  // sechs haarige Beine mit Knie und Fuß
  const bg = [[0, .004, 0], [.010, .009, 0], [.019, .003, 0], [.0215, -.016, 0], [.024, -.031, 0], [.030, -.033, 0]], bein = schlauch(bg.map(([x, y, z]) => [x, y + .0045, z]), t => .0036 - .0015 * t + .0012 * stufe(.85, 1, t), 13, 6);
  const haare = streu(bein, 30, w).map(([p, n]) => { const h = haarform(.0062, .0004); h.applyMatrix4(_m.compose(p, nach(n.add(V(0, -.5, 0))), _s.setScalar(.5 + w() * .8))); return h; }), wi = [.95, 1.62, 2.4, -.95, -1.62, -2.4].map(a => PI / 2 - a);
  const beine = new THREE.InstancedMesh(eins(faerb(bein, 0x8c9a80, 0x4a5d58, p => abs(p.x) / .03), ...haare.map(h => faerb(h, 0x3d5560))), bunt({ relief: 1, rau: .9 }), 6), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(), eins1 = V(1, 1, 1), m4 = new THREE.Matrix4(); beine.frustumCulled = false;
  const lauf = (z, s) => { for (let i = 0; i < 6; i++) { const ph = z + (i % 2 ? PI : 0) + (i > 2 ? PI : 0), a = -wi[i] + PI / 2 - PI / 2; q.setFromEuler(e.set(0, a + sin(ph) * .22 * s, max(0, cos(ph)) * .28 * s, 'YXZ')); p.set(cos(-a) * .036, .034, sin(-a) * .036); beine.setMatrixAt(i, m4.compose(p, q, eins1)); } beine.instanceMatrix.needsUpdate = true; };
  lauf(0, 1); const g = G(leib, beine);
  g.userData.tick = (z, dt, t) => { const s = .35 + .65 * t; lauf(z * (3 + 6 * t), s); leib.position.y = .034 + abs(sin(z * (3 + 6 * t))) * .002 * s; leib.rotation.z = sin(z * (3 + 6 * t)) * .035 * s; }; return g;
}

// ---------- Trauben ----------
const KRUG = rund([[.028, 0], [.036, .002], [.045, .018], [.0475, .042], [.043, .068], [.0345, .090], [.0315, .106], [.0345, .124], [.0385, .132]], 20);
function krug() {
  const aus = p => { const t = stufe(.095, .132, p.y) * exp(-pow(Math.atan2(p.z, -p.x) / .42, 2)); p.x -= .014 * t; p.y += .004 * t; };
  const wand = verform(dreh([[0, .001], ...KRUG], 40), aus), lippe = verform(dreh([[.0375, .1305], [.0392, .1312], [.0395, .1330], [.0382, .1342], [.0366, .1330]], 40), p => { const t = exp(-pow(Math.atan2(p.z, -p.x) / .42, 2)); p.x -= .014 * t; p.y += .004 * t; });
  const griff = schlauch([[.034, .116, 0], [.050, .122, 0], [.066, .108, 0], [.068, .080, 0], [.058, .056, 0], [.046, .045, 0]], t => .0046 - .001 * sin(PI * t), 26, 10, 1.25);
  const a = M(wand, scheibe(0xc8dcd6, .14)), b = M(eins(lippe, griff), scheibe(0xd4e6e0, .34, .8)); a.renderOrder = 3; b.renderOrder = 4; return [a, b];
}
const saftstoff = (a, b, o = {}, st = .55) => saftig(stoff({ farbe: a, farbe2: b, korn: 24, menge: .45, rau: .16, relief: 0, leucht: .10, leuchtFarbe: a, ...o }), st);
const fuell = y0 => { const l = KRUG.filter(p => p[1] < y0).map(([r, y]) => [max(0, r - .0016), y + .0012]); return dreh([[0, .003], ...l, [radius(y0), y0]], 36); };
function radius(y) { for (let i = 1; i < KRUG.length; i++) if (KRUG[i][1] >= y) { const [a, b] = KRUG[i - 1], [c, d] = KRUG[i]; return a + (c - a) * (y - b) / (d - b) - .0017; } return .03; }

function saft() {
  const m = saftstoff(0x7a1238, 0x560c34), y = .088, r = radius(y), b = M(fuell(y - .002), m), o = M(dreh([[r - .0006, -.0080], [r, 0], [r - .0008, .0012], [r * .9, .0004], [0, 0]], 44), saftstoff(0x9a2450, 0x701844)); o.position.y = y;
  // drei Beeren mit Stiel daneben, damit klar ist, woher der Saft kommt
  const w = wuerfel(2), be = kopien(kugel(1, 16, 12), stoff({ farbe: 0x5a2a62, farbe2: 0x35163f, korn: 3, menge: .4, rau: .35, relief: 0, flaum: .7 }), [[V(-.044, .0085, .040), 0, .0085], [V(-.028, .008, .049), 0, .008], [V(-.0355, .0205, .044), 0, .0078]]);
  const st = M(eins(faerb(schlauch([[-.036, .026, .044], [-.034, .033, .042], [-.028, .037, .040]], .0011, 8, 5), 0x7a8a3c), T(blatt(.022, .024, { n: 6, m: 6, bieg: .8, welle: .002, a: 0x5c8a34, h: 0xa8c46c, form: t => pow(sin(PI * pow(t, .55)), .7) }), -.031, .034, .041, .9, -.9, 0)), bunt({ doppel: true }));
  const g = G(b, o, be, st, ...krug()); g.userData.tick = (z, dt, t) => { const a = .02 + .10 * t; o.rotation.set(sin(z * 5.3) * a, 0, cos(z * 4.4) * a); }; return g;
}
function most() {
  const m = saftstoff(0x942a4c, 0xb0586a, { korn: 60, menge: .5, weich: .8, rau: .4 }), y = .098, r = radius(y), b = M(fuell(y), m), w = wuerfel(14), S = stoff({ farbe: 0xfbe2da, farbe2: 0xeebfc0, korn: 90, menge: .4, rau: .3, relief: 0, leucht: .06, leuchtFarbe: 0xffc8c0 });
  const sch = []; for (let i = 0; i < 52; i++) { const a = i * 2.4, q = sqrt((i + .5) / 52) * .031, h = .1235 + .017 * (1 - pow(q / .034, 2)), k = pow(w(), 2.2); sch.push([V(cos(a) * q - .002, h - k * .002, sin(a) * q), 0, .0016 + k * .0062]); }
  for (let i = 0; i < 9; i++) sch.push([V(-.0475 + (w() - .5) * .006, .1335 - w() * .040, .004 + (w() - .5) * .008), 0, .0012 + w() * .0022]);
  const schaum = kopien(kugel(1, 7, 4), S, sch);
  const nase = schlauch([[-.026, .128, 0], [-.043, .1355, .001], [-.0510, .1335, .002], [-.0500, .122, .003], [-.0480, .108, .003], [-.0485, .094, .004]], t => .0062 - .0030 * t + .0022 * stufe(.86, .97, t), 22, 8);
  const kr = M(eins(verform(dreh([[0, .0965], [radius(.0972), .0970], [radius(.1), .099], [radius(.108), .108], [radius(.118), .118], [.029, .126], [.018, .136], [0, .140]], 30), (p, n) => { if (p.y > .12) p.addScaledVector(n, .0016 * rn(p.x * 160, p.y * 160, p.z * 160)); }), nase), S);
  const n = 22, bl = Array.from({ length: n }, (_, i) => [w() * TAU, .72 + w() * .25, w(), .0010 + w() * .0016]), perl = kopien(kugel(1, 6, 4), stoff({ farbe: 0xffd8d0, rau: .1, relief: 0, leucht: .25, leuchtFarbe: 0xff9a9a }), bl.map(() => [V(), 0, .001])); perl.frustumCulled = false;
  const v = V(), s = V(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), steig = (z) => { bl.forEach(([a, , t0, gr], i) => { const t = (t0 + z * (.12 + (i % 5) * .03)) % 1, y1 = .008 + t * .088, rr = radius(y1) + .0009; v.set(cos(a + sin(t * 9 + i) * .05) * rr, y1, sin(a + sin(t * 9 + i) * .05) * rr); perl.setMatrixAt(i, m4.compose(v, q, s.setScalar(gr * (.6 + .6 * t)))); }); perl.instanceMatrix.needsUpdate = true; };
  steig(0); const g = G(b, kr, schaum, perl, ...krug()); let zz = 0; g.userData.tick = (z, dt, t) => { zz += dt * (1 + 3 * t); steig(zz); schaum.scale.y = 1 + .012 * sin(z * 3.3); }; return g;
}
const WF = [[0, .005], [.018, .003], [.0275, 0], [.0318, .003], [.0328, .009], [.0328, .098], [.0318, .108], [.0272, .121], [.0195, .133], [.0145, .143], [.0125, .153], [.0121, .166], [.0143, .1668], [.0147, .1705], [.0143, .1745], [.0122, .1755], [.0104, .1745]];
function weinfl(far = 0x3f5a35, d = .42) { const f = M(dreh([...WF.slice(0, 5), [.0328, .05], ...rund(WF.slice(5, 12), 14), ...WF.slice(12)], 36), scheibe(far, d, 1.2)); f.renderOrder = 3; return f; }
const wfuell = (y) => { const p = rund(WF.slice(5, 12), 20).filter(q => q[1] < y - .001), last = p.length ? p[p.length - 1][0] : .0328; return dreh([[0, .006], [.026, .004], [.0305, .008], ...p.map(([r, h]) => [r - .0016, h]), [last - .0024, y], [0, y]], 36); };
const kork = (y = .164, h = .023, o = {}) => M(dreh([[0, y], [.0100, y], [.0103, y + .010], [.0114, y + h - .002], [.0106, y + h], [0, y + h]], 20), stoff({ farbe: 0xc79a62, farbe2: 0x7d5530, korn: 260, menge: .36, weich: .15, rau: .9, relief: 1.2, ...o }));
function etikett(y, h, wi, tex, r = .0333, o = {}) { const g = new THREE.CylinderGeometry(r, r, h, 24, 1, true, -wi / 2, wi); g.translate(0, y, 0); return M(g, new THREE.MeshStandardMaterial({ map: tex, roughness: .85, side: THREE.DoubleSide, ...o })); }
function rahmen(x, b, h, f, d = 3, e = 8) { x.strokeStyle = f; x.lineWidth = d; x.strokeRect(e, e, b - 2 * e, h - 2 * e); }
function flecken(x, b, h, w, n, f) { for (let i = 0; i < n; i++) { const X = w() * b, Y = w() * h, r = 4 + w() * b * .16, g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, f); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); } }
const knapp = g => { const h = G(g); g.scale.setScalar(.955); h.userData = g.userData; return h; };
function jungwein() {
  const t = leinwand(256, 200, (x, b, h) => { x.fillStyle = '#efe6cd'; x.fillRect(0, 0, b, h); rahmen(x, b, h, '#5d7a3a', 5, 10); x.strokeStyle = '#5d7a3a'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(b / 2, 92); x.quadraticCurveTo(b / 2 - 6, 60, b / 2 + 14, 34); x.stroke(); x.fillStyle = '#7d9c4a'; for (const [X, Y, d] of [[104, 58, -.5], [154, 50, .5]]) { x.save(); x.translate(X, Y); x.rotate(d); x.beginPath(); x.ellipse(0, 0, 26, 13, 0, 0, TAU); x.fill(); x.restore(); } x.fillStyle = '#7a1c34'; x.textAlign = 'center'; x.font = 'italic 700 46px Georgia,serif'; x.fillText('Junger', b / 2, 134); x.font = 'italic 24px Georgia,serif'; x.fillText('vom ersten Podest', b / 2, 168); });
  const w = wuerfel(3), wein = M(wfuell(.128), saftstoff(0xa01838, 0x6e0f2c, { leucht: .22 })), kapsel = M(dreh([[.0128, .142], [.0140, .143], [.0134, .153], [.0130, .164], [.0152, .1655], [.0156, .172], [.0148, .1768], [0, .1775]], 28), spiegel(stoff({ farbe: 0x55702f, farbe2: 0x3f5622, korn: 90, rau: .4, relief: .5 }), .5));
  const g = G(wein, kapsel, etikett(.055, .052, 2.1, t), weinfl(0x6f9458, .34)); return knapp(g);
}
function wein() {
  const w = wuerfel(5), t = leinwand(256, 200, (x, b, h) => { x.fillStyle = '#d9c191'; x.fillRect(0, 0, b, h); rahmen(x, b, h, '#6b3a26', 3, 10); rahmen(x, b, h, '#6b3a26', 1, 16); x.fillStyle = '#4a261c'; x.textAlign = 'center'; x.font = 'italic 700 42px Georgia,serif'; x.fillText('Rotwein', b / 2, 76); x.fillRect(60, 92, b - 120, 2); x.font = '22px Georgia,serif'; x.fillText('von der Treppe', b / 2, 122); schrift(x, 70, 158, 116, 14, w, '#5a3424', 2); flecken(x, b, h, w, 16, 'rgba(110,66,24,.30)'); x.fillStyle = 'rgba(120,20,40,.35)'; x.beginPath(); x.arc(196, 150, 34, 0, TAU); x.arc(196, 150, 28, 0, TAU, true); x.fill(); });
  const wn = M(wfuell(.117), saftstoff(0x6e1626, 0x4a1420, { leucht: .14 })), et = etikett(.055, .052, 2.1, t); et.rotation.z = .035;
  return knapp(G(wn, kork(), et, weinfl(0x52663a, .40)));
}
function grosswein() {
  const w = wuerfel(9), t = leinwand(320, 280, (x, b, h) => { x.fillStyle = '#e6d2a2'; x.fillRect(0, 0, b, h); flecken(x, b, h, w, 18, 'rgba(120,80,30,.28)'); rahmen(x, b, h, '#a07a2c', 6, 9); rahmen(x, b, h, '#5c3416', 1.5, 18); x.textAlign = 'center'; x.fillStyle = '#5a1420'; x.font = '700 24px Georgia,serif'; x.fillText('GROSSER', b / 2, 52); x.font = 'italic 700 48px Georgia,serif'; x.fillText('Jahrgang', b / 2, 98);
    x.strokeStyle = '#5c3416'; x.lineWidth = 3; x.beginPath(); x.moveTo(b / 2 - 62, 186); x.lineTo(b / 2 - 62, 160); x.arc(b / 2, 176, 62, PI + .25, TAU - .25); x.lineTo(b / 2 + 62, 186); x.stroke(); for (let i = 0; i < 6; i++) { x.fillStyle = '#7a5226'; x.fillRect(b / 2 - 52 + i * 5, 148 + i * 9 - 10, 104 - i * 10, 4); } x.fillStyle = '#5a1420'; x.font = '20px Georgia,serif'; x.fillText('kühl gelagert', b / 2, 232); schrift(x, 90, 256, 140, 12, w, '#5c3416', 1.8); });
  const wn = M(wfuell(.126), saftstoff(0x5e0e1e, 0x3a0a16, { leucht: .12 }));
  const wachs = [dreh([[.0123, .150], [.0138, .150], [.0140, .160], [.0160, .165], [.0164, .172], [.0155, .180], [.012, .1845], [0, .186]], 30)]; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + w() * .4, l = .008 + w() * .022, q = y => { const r0 = y > .143 ? .0142 : .0145 + (.143 - y) * .55; return [sin(a) * r0, y, cos(a) * r0]; }; wachs.push(schlauch([q(.160), q(.152), q(.152 - l * .5), q(.152 - l)], t => .0024 + .0009 * stufe(.7, .95, t), 7, 6)); }
  const siegel = T(dreh(rund([[0, 0], [.009, .0002], [.0112, .0012], [.0108, .0032], [.0088, .0034], [.0080, .0024], [.004, .0026], [0, .0036]], 14), 22), 0, .0925, .0325, PI / 2 - .05, 0, 0);
  const wa = M(eins(verform(eins(wachs), (p, n) => p.addScaledVector(n, .0005 * rn(p.x * 180, p.y * 180, p.z * 180))), siegel), stoff({ farbe: 0xa3161c, farbe2: 0x6d0c14, korn: 60, menge: .4, rau: .34, relief: .5 }));
  // Staub auf den Schultern: dünne Haut knapp über dem Glas
  const staub = M(dreh(rund([[.0331, .078], [.0332, .098], [.0322, .108], [.0277, .121], [.0200, .133], [.0151, .143]], 14), 30), haken(stoff({ farbe: 0xb8a88e, farbe2: 0x94866e, korn: 120, menge: .5, rau: 1, relief: 1, glas: .8 }), 'st', '#include <opaque_fragment>', 'diffuseColor.a*=smoothstep(.078,.112,vJ.y)*smoothstep(.30,.62,jf(vJ*90.))*.9;')); staub.renderOrder = 5;
  // Spinnwebe vom Hals zur Schulter
  const f = [], an = V(.013, .156, .004), en = [V(.0322, .102, -.008), V(.0332, .094, .004), V(.0310, .090, .013), V(.0262, .092, .0215), V(.0165, .100, .0290)], an2 = [V(.013, .158, -.004), V(.0135, .156, 0), V(.0135, .153, .003), V(.0125, .150, .006), V(.0125, .147, .007)], faden = (a, b, s = .0016) => { const m = a.clone().lerp(b, .5); m.y -= s; m.x += .0004; f.push(schlauch([a, m, b], .00024, 5, 3)); };
  const sp = en.map((e, i) => [an2[i], V(...an2[i].toArray().map((v, k) => v * .5 + e.toArray()[k] * .5)).add(V(-.0010, -.002, .0004)), e]); sp.forEach(([a, m, e]) => { faden(a, m, 0); faden(m, e, 0); }); for (const t of [.3, .6, .9]) for (let i = 1; i < sp.length; i++) { const P = ([a, m, e]) => t < .5 ? a.clone().lerp(m, t * 2) : m.clone().lerp(e, t * 2 - 1); faden(P(sp[i - 1]), P(sp[i]), .0014); }
  const netz = stoff({ farbe: 0xf0ece0, rau: 1, relief: 0, leucht: .25, leuchtFarbe: 0xfff4e0 }), web = M(eins(f), netz);
  const be = []; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -.9 + i * .6; be.push(faerb(schlauch([[s * .0012, .0004, 0], [s * .0046, .0030 + a * .0012, a * .0035], [s * .0066, -.0026 + a * .0008, a * .0060]], .00034, 5, 3), 0x2a1a14)); }
  const spinne = M(eins(faerb(T(kugel(.0031, 12, 9), 0, .0030, -.0002, 0, 0, 0, [1, 1.15, 1]), 0x4a2c1e, 0x8a5a38, p => .5 + p.y * 160), faerb(T(kugel(.0019, 10, 7), 0, -.0010, .0004), 0x35201a), ...[-1, 1].map(s => faerb(T(kugel(.0006, 6, 4), s * .0009, -.0014, .0019), 0xfff4d8)), be), bunt({ rau: .6, relief: .3 })), faden2 = M(T(roh(new THREE.CylinderGeometry(.00020, .00020, 1, 4)), 0, .5, 0), netz);
  const haengt = l => { spinne.position.set(.0228, .1735 - l, .010); faden2.position.set(.0228, .1735 - l + .005, .010); faden2.scale.y = l - .005; }; haengt(.030);
  const arm = M(schlauch([[.0150, .1700, .0066], [.0195, .1722, .0085], [.0228, .1735, .010]], .00030, 5, 3), netz);
  const g = G(wn, etikett(.052, .060, 2.2, t), wa, web, arm, spinne, faden2, weinfl(0x2e4a2c, .52), staub); g.userData.tick = (z, dt, t) => { haengt(.029 + .010 * sin(z * .7) + .002 * sin(z * 3.1) * t); spinne.rotation.y = .6 * sin(z * .9); }; return knapp(g);
}
function fliege() { const k = M(eins(faerb(T(kugel(.0021, 10, 8), 0, 0, 0, 0, 0, 0, [1, .9, 1.6]), 0x20242a), faerb(T(kugel(.0015, 8, 6), 0, .0002, .0038), 0x5a1c18), ...[-1, 1].map(s => faerb(T(kugel(.0024, 8, 4), s * .0026, .0016, -.0008, .1, s * .5, s * .25, [1, .08, .55]), 0xc8d4dc))), bunt({ rau: .4, relief: 0 })); return k; }
function kreist(f, x, y, z, r) { return (t) => { const a = t * 2.6, b = r * (1 + .3 * sin(t * 3.7)); f.position.set(x + cos(a) * b, y + .006 * sin(t * 5.3) + .003 * sin(t * 13), z + sin(a) * b); f.rotation.y = -a; }; }
function essig() {
  const w = wuerfel(6), t = leinwand(256, 200, (x, b, h) => { x.fillStyle = '#b99a62'; x.fillRect(0, 0, b, h); rahmen(x, b, h, '#5a3a20', 2, 10); x.fillStyle = 'rgba(66,34,20,.8)'; x.textAlign = 'center'; x.font = 'italic 700 42px Georgia,serif'; x.fillText('Rotwein', b / 2, 76); x.strokeStyle = '#7a1c14'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(46, 72); x.lineTo(212, 56); x.stroke(); x.fillStyle = '#7a1c14'; x.font = 'italic 700 52px "Segoe Script","Bradley Hand",Georgia,serif'; x.fillText('Essig', b / 2, 140); flecken(x, b, h, w, 20, 'rgba(70,40,14,.4)'); });
  const f = M(wfuell(.092), stoff({ farbe: 0x8a5a26, farbe2: 0x4e3418, korn: 60, menge: .5, weich: .5, rau: .3, relief: 0, leucht: .10, leuchtFarbe: 0xa05a1c })); saftig(f.material, .5);
  const mutter = M(verform(dreh(rund([[0, .088], [.024, .088], [.0308, .0905], [.0306, .095], [.022, .099], [0, .0975]], 16), 30), (p, n) => p.addScaledVector(n, .0014 * rn(p.x * 110, p.y * 110, p.z * 110)).setLength(p.length())), stoff({ farbe: 0xdcc48a, farbe2: 0xa98a50, korn: 110, rau: .3, relief: 1.2 }));
  const g0 = etikett(.054, .050, 2.0, t); { const p = g0.geometry.attributes.position, v = V(); g0.geometry.dispose(); g0.geometry = new THREE.CylinderGeometry(.0333, .0333, .05, 24, 10, true, -1, 2); g0.geometry.translate(0, .054, 0); const q = g0.geometry.attributes.position; for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); const e = stufe(.2, 1.3, (v.x / .0333) + (v.y - .054) / .035); v.z += .013 * e * e; v.x += .004 * e; v.y -= .006 * e * e; q.setXYZ(i, v.x, v.y, v.z); } g0.geometry.computeVertexNormals(); }
  const fl = fliege(), k = kork(-.0115, .023, { farbe: 0xa57a48 }); k.rotation.z = PI / 2; k.rotation.y = .5; k.position.set(-.030, .0112, .040); const kr = kreist(fl, 0, .176, 0, .021); kr(.4); const g = G(f, mutter, g0, k, fl, weinfl(0x8a9a4a, .30)); fl.scale.setScalar(1.25);
  g.userData.tick = (z, dt, t) => { kr(z * (1 + t * .5)); mutter.position.y = .0006 * sin(z * 2); }; return g;
}
function kristall(l, r, w) { const g = new THREE.CylinderGeometry(r * .92, r, l * .72, 6, 1).toNonIndexed(), s = new THREE.ConeGeometry(r * .92, l * .28, 6, 1).toNonIndexed(); g.translate(0, l * .36, 0); s.translate(0, l * .86, 0); const e = eins(g, s); return e; }
function weinstein() {
  const w = wuerfel(12), k = [], add = (x, y, z, n, l, r) => { const g = kristall(l, r); g.applyMatrix4(_m.compose(V(x, y, z), nach(n), _s.set(1, 1, .7 + w() * .4))); k.push(faerb(g, w() > .4 ? 0xe07a98 : 0xf6c4cc, w() > .5 ? 0x5e1034 : 0x8a2248, p => klemm(1.1 - (p.y - y) / l * .9))); };
  for (let i = 0; i < 40; i++) { const a = w() * TAU, r = sqrt(w()) * .022, n = V(cos(a) * r * 22, 1, sin(a) * r * 22); add(cos(a) * r, .005, sin(a) * r, n, .018 + w() * .045 * (1 - r * 25), .0028 + w() * .0036); }
  for (let i = 0; i < 24; i++) { const a = w() * TAU, y = .012 + pow(w(), 2.2) * .085, r = .0312; add(cos(a) * r, y, sin(a) * r, V(-cos(a), .6 + w(), -sin(a)), .006 + w() * .010, .0016 + w() * .0018); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, n = V(cos(a) * .55, 1, sin(a) * .55); add(cos(a) * .005, .160, sin(a) * .005, i ? n : OBEN, i ? .014 + w() * .010 : .029, .0024 + w() * .0014); }
  const kr = M(eins(k), spiegel(stoff({ farbe: 0xffffff, farbe2: 0xe8c0cc, korn: 60, menge: .4, eckfarben: true, kantig: true, rau: .12, relief: 0, leucht: .05, leuchtFarbe: 0xd04070 }), 1.3));
  const gl = kopien(roh(new THREE.OctahedronGeometry(1, 0)), stoff({ farbe: 0xfff0f0, rau: .1, relief: 0, leucht: 1.2, leuchtFarbe: 0xffe0d8 }), Array.from({ length: 12 }, () => { const a = w() * TAU, r = w() * .024; return [V(cos(a) * r, .02 + w() * .05, sin(a) * r), [0, w() * 3, 0], .001]; })), pos = Array.from({ length: 12 }, (_, i) => { gl.getMatrixAt(i, _m); return V().setFromMatrixPosition(_m); }), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V();
  const g = G(kr, gl, weinfl(0x8fae86, .16)); g.userData.tick = z => { for (let i = 0; i < 12; i++) gl.setMatrixAt(i, m4.compose(pos[i], q, s.setScalar(.0013 * pow(max(0, sin(z * 1.7 + i * 2.1)), 6) + 1e-6))); gl.instanceMatrix.needsUpdate = true; }; return knapp(g);
}
// ---------- Gemeinsames: Gestank, Stroh ----------
function dunst(n, farbe, y0, h, r = .018) { // sich windende Schwaden
  const m = haken(stoff({ farbe, rau: 1, relief: 0, glas: .42, leucht: .25, leuchtFarbe: farbe, doppel: true }), 'du' + h.toFixed(3), '#include <opaque_fragment>', `diffuseColor.a*=smoothstep(0.,.25,vJ.y/${h.toFixed(3)})*(1.-smoothstep(.45,1.,vJ.y/${h.toFixed(3)}));`), g = new THREE.Group();
  for (let i = 0; i < n; i++) { const q = []; for (let j = 0; j <= 7; j++) { const t = j / 7; q.push([sin(t * 7 + i * 2) * .006 * (.4 + t), t * h, cos(t * 5 + i) * .004]); } const s = M(schlauch(q, t => .0009 + .0026 * sin(PI * t), 18, 6, .35), m); s.position.set(cos(i * 2.4 + 2.6) * r, y0 - (i % 2) * .006, sin(i * 2.4 + 2.6) * r * .7); g.add(s); }
  const tick = z => g.children.forEach((s, i) => { s.rotation.y = z * .7 + i * 2; s.scale.y = .9 + .14 * sin(z * 1.3 + i * 1.9); s.position.y = y0 + .004 * sin(z * .9 + i); }); tick(0); return { g, tick };
}
function nest(n = 60, r = .034, saat = 3, farbe = [0xd9b25a, 0xb98a3a, 0xe6c878]) {
  const w = wuerfel(saat), h = faerb(schlauch([[-.026, 0, .004], [-.010, .0015, 0], [.010, .0012, 0], [.026, -.0004, .005]], .0010, 5, 4), 0xffffff);
  return kopien(h, bunt({ korn: 400, rau: .85, relief: .3 }), Array.from({ length: n }, () => { const a = w() * TAU, q = r * (.72 + w() * .42); return [V(cos(a) * q, .0040 + w() * .010 * (1 - abs(q / r - .95)), sin(a) * q), new THREE.Euler((w() - .5) * .3, -a + PI / 2 + (w() - .5) * .9, (w() - .5) * .30, 'YXZ'), .65 + w() * .55, farbe[floor(w() * farbe.length)]]; }));
}

// ---------- Kartoffel ----------
const AUGEN = [[-.42, .30, .86], [.30, .34, .89], [.86, .30, .15], [-.86, .10, -.2], [.02, .93, .2], [-.35, .82, -.4], [.62, -.25, .7], [-.55, -.35, .75], [.1, .3, -.95], [.5, .75, -.4]].map(a => V(...a).normalize());
function knolle(S = 1, a = 56, b = 38, mehr) {
  return verform(kugel(1, a, b), p => { const d = p.clone(); let r = 1 + .10 * rn(d.x * 1.6 + 3, d.y * 1.6, d.z * 1.6) + .035 * rn(d.x * 4, d.y * 4 + 5, d.z * 4);
    for (const e of AUGEN) { const c = d.dot(e), w = Math.acos(klemm(c, -1, 1)); r -= .11 * exp(-pow(w / .12, 2)); const o = d.clone().sub(e); r += .05 * exp(-pow((w - .24) / .09, 2)) * stufe(-.02, .14, o.y); }
    p.set(d.x * .050 * r, d.y * .034 * r, d.z * .037 * r).multiplyScalar(S); if (d.x > 0) p.y *= 1 - .10 * d.x; mehr?.(p, d); p.y = max(p.y, -.031 * S); });
}
const augenfleck = g => faerb(g, 0xffffff, 0x5a3820, p => { const d = V(p.x / .050, p.y / .034, p.z / .037).normalize(); let f = 0; for (const e of AUGEN) f = max(f, exp(-pow(Math.acos(klemm(d.dot(e), -1, 1)) / .115, 2))); return f; });
const erdkrumen = (n, r, w, y = .0015) => kopien(verform(roh(new THREE.IcosahedronGeometry(1, 0)), p => p.multiplyScalar(1 + .3 * rn(p.x * 2, p.y * 2 + 3, p.z * 2))), stoff({ farbe: 0x4a3222, farbe2: 0x2c1c12, korn: 3, rau: 1, relief: 1 }), Array.from({ length: n }, () => { const a = w() * TAU, q = r * sqrt(w()); const s = .0014 + w() * .0032; return [V(cos(a) * q, s * .75, sin(a) * q), [w() * 6, w() * 6, 0], s]; }));
const SCHALE = { farbe: 0xdcb06c, farbe2: 0x94683a, korn: 330, menge: .33, weich: .14, rau: .7, relief: .22 };
function kartoffel() { const w = wuerfel(4), k = M(augenfleck(knolle()), stoff({ ...SCHALE, eckfarben: true })); k.position.y = .031; return G(k, erdkrumen(16, .060, w)); }
function keimkartoffel() {
  const w = wuerfel(7), k = M(knolle(.96, 46, 30, (p, d) => p.multiplyScalar(1 + .010 * sin(d.y * 26 + 5 * rn(d.x * 3, d.y * 3, d.z * 3)))), stoff({ ...SCHALE, farbe: 0xb58c55, farbe2: 0x75653a, menge: .42 })); k.position.y = .030;
  const triebe = []; const tr = (e, l, sx, sz, d = .0034) => { const n = AUGEN[e], a = V(n.x * .044, .030 + n.y * .029, n.z * .032), P = [a, a.clone().addScaledVector(n, l * .28), a.clone().addScaledVector(n, l * .45).add(V(sx * l * .25, l * .35, sz * l * .25)), a.clone().addScaledVector(n, l * .42).add(V(sx * l * .5, l * .8, sz * l * .45))];
    const g = [faerb(schlauch(P, t => d * (1.15 - .45 * t) * (1 + .12 * sin(t * 26)), 16, 7), 0xc78fb4, 0xf6efdc, p => stufe(.0, .5, (p.y - a.y) / l))]; const sp = P[3], kn = faerb(verform(kugel(d * 1.25, 12, 9), p => { p.y *= 1.5; }), 0x9a4f8a, 0xc9d08a, p => p.y / d * .5 + .4); T(kn, sp.x, sp.y, sp.z); g.push(kn); for (const s of [-1, 1]) g.push(T(blatt(.011, .007, { n: 4, m: 2, bieg: .9, a: 0x9aa84e, h: 0xd8dc9a }), sp.x, sp.y, sp.z, 0, s * 1.4 + e, 0)); for (let i = 0; i < 6; i++) { const q = new THREE.CatmullRomCurve3(P).getPointAt(.25 + i * .1), r = w() * TAU; g.push(faerb(schlauch([q, q.clone().add(V(cos(r) * .006, -.002, sin(r) * .006)), q.clone().add(V(cos(r) * .010, -.006, sin(r) * .010))], .00035, 4, 3), 0xeadfcc)); }
    const m = M(eins(g).translate(-a.x, -a.y, -a.z), bunt({ rau: .5, relief: .3, doppel: true })); m.position.copy(a); triebe.push(m); };
  tr(4, .092, .2, .3, .0040); tr(1, .070, .5, .5, .0036); tr(0, .078, -.6, .3, .0036); tr(5, .066, -.7, -.4); tr(9, .072, .7, -.3);
  const g = G(k, triebe, erdkrumen(9, .058, w)); g.userData.tick = (z, dt, t) => triebe.forEach((m, i) => { const a = .05 + .07 * t; m.rotation.set(sin(z * (1.1 + i * .13) + i) * a, 0, cos(z * (.9 + i * .17) + i * 2) * a); }); return g;
}
function schrumpel() {
  const w = wuerfel(5), g0 = verform(kugel(1, 62, 44), p => { const d = p.clone(), v = stufe(.1, .7, d.z); let r = 1 + .07 * rn(d.x * 1.7 + 3, d.y * 1.7, d.z * 1.7);
      const f = d.y * 17 + 3.2 * rn(d.x * 2.2, d.y * 2.2, d.z * 2.2), fa = pow(abs(sin(f)), .6); r -= (.105 * (1 - fa)) * (1 - .62 * v); r -= .05 * v * stufe(.42, .60, d.y) * (.5 + .5 * cos(d.y * 44 + 2.5 * d.x * d.x * 6)); // Falten ringsum
      const g = (x, y, a, b) => exp(-pow((d.x - x) / a, 2) - pow((d.y - y) / b, 2)) * v;
      r += .32 * g(.0, .03, .10, .17) + .24 * g(0, -.09, .16, .085); // Nase
      for (const s of [-1, 1]) { r -= .20 * g(s * .31, .22, .15, .11); r += .13 * g(s * .33, .42, .24, .085); r += .10 * g(s * .33, .05, .16, .07); r += .07 * g(s * .45, -.12, .16, .16); r -= .07 * g(s * .24, -.13, .05, .16); }
      const my = -.36 - .5 * d.x * d.x; r -= .15 * g(0, my, .33, .045); r += .10 * g(0, my + .11, .30, .06) + .12 * g(0, my - .12, .24, .08); // Mund und Lippen
      p.set(d.x * .045 * r, d.y * .036 * r, d.z * .036 * r); p.y = max(p.y, -.031); });
  const k = M(g0, stoff({ farbe: 0xbb8f58, farbe2: 0x6a4c2e, korn: 120, menge: .40, weich: .5, rau: .85, relief: .5 })); k.position.y = .031;
  const au = M(eins(...[-1, 1].map(s => faerb(T(kugel(.0042, 14, 10), s * .0126, .0385, .0282), 0x120c08)), ...[-1, 1].map(s => faerb(T(kugel(.0010, 8, 6), s * .0126 - .0014, .0400, .0319), 0xffe8c0))), stoff({ farbe: 0xffffff, eckfarben: true, rau: .12, relief: 0 }));
  // vertrocknete Triebe als wirres Haar und zwei Barthaare
  const h = []; for (let i = 0; i < 15; i++) { const a = i * 2.4, r = .004 + sqrt(i / 15) * .018, x = cos(a) * r, z = sin(a) * r * .8 - .004, l = .013 + w() * .016, b = a + (w() - .5); h.push(faerb(schlauch([[x, .062 - r * .35, z], [x + cos(b) * l * .25, .064 + l * .55, z + sin(b) * l * .25], [x + cos(b + .7) * l * .75, .063 + l * .75, z + sin(b + .7) * l * .6], [x + cos(b + 1.4) * l * .95, .063 + l * .4, z + sin(b + 1.4) * l * .8]], t => .0015 * (1 - t * .7), 7, 4), 0x8a6a48, 0x4a3220, p => w())); }
  const ha = M(eins(h), bunt({ rau: .95 })), g = G(k, au, ha, erdkrumen(8, .05, w)); g.userData.tick = z => { const b = pow(max(0, sin(z * .8)), 60); au.scale.y = 1; au.position.y = -.0015 * b; }; return g;
}
function bluete(n, r, a, m) { const g = []; for (let i = 0; i < n; i++) g.push(T(blatt(r, r * .98, { n: 5, m: 2, bieg: .10, rinne: .12, form: t => pow(sin(PI * pow(min(1, t * .95 + .03), .95)), .8), a, h: m, start: 1.42 }), 0, 0, 0, 0, i / n * TAU, 0)); g.push(faerb(T(new THREE.ConeGeometry(r * .20, r * .62, 7), 0, r * .26, 0), 0xffc638)); return eins(g); }
function kraut() {
  const w = wuerfel(11), k = M(knolle(.86, 32, 20), stoff({ ...SCHALE, farbe: 0xa67c4a })); k.position.set(0, .024, .006);
  const erde = M(verform(dreh(rund([[0, 0], [.058, 0], [.062, .004], [.050, .013], [.030, .017], [0, .018]], 16), 32), (p, n) => { p.addScaledVector(n, .003 * rn(p.x * 90, p.y * 90, p.z * 90)); p.y = max(0, p.y); }), stoff({ farbe: 0x4a3222, farbe2: 0x2a1b12, korn: 150, rau: 1, relief: 2 }));
  const kl = []; for (const [x, z, s] of [[.044, .030, .0105], [-.040, .036, .0125], [-.052, .010, .008], [.054, .004, .008]]) kl.push(T(beule(kugel(s, 14, 10), .001, 120, 2), x, .010, z, 0, 0, 0, [1.25, .95, 1])); const klein = M(eins(kl), stoff({ ...SCHALE, farbe: 0xd8b070 }));
  const st = [], bl = [], bt = []; for (let i = 0; i < 9; i++) { const a = i * 2.4 + .3, u = i / 9, au = .010 + u * .052, h = .150 - u * .062, x0 = cos(a) * .012, z0 = sin(a) * .010, P = [V(x0, .040, z0), V(x0 + cos(a) * au * .25, .04 + (h - .04) * .5, z0 + sin(a) * au * .25), V(x0 + cos(a) * au * .75, h, z0 + sin(a) * au * .75)], c = new THREE.CatmullRomCurve3(P); st.push(schlauch(P, t => .0024 - .0012 * t, 6, 5));
    for (let j = 0; j < 12; j++) { const t = .30 + j * .064, p = c.getPointAt(min(1, t)), b = j * 2.2 + a, s = (.75 + w() * .5) * (j === 11 ? 1.2 : 1); bl.push([p, new THREE.Euler(.65 + w() * .7 - (j > 9 ? .5 : 0), PI / 2 - b, 0, 'YXZ'), s, [0x6fa046, 0x8cbc56, 0x5a8c3e, 0xa2ca68][floor(w() * 4)]]); }
    if (i % 2 === 0 && i < 8) bt.push([P[2].clone().add(V(0, .008, .006)), new THREE.Euler(.75 + w() * .25, (w() - .5) * .8, 0, 'YXZ'), 1.12]); }
  const blaetter = kopien(blatt(.030, .0215, { n: 6, m: 2, bieg: 1.1, rinne: .35, a: 0xffffff, h: 0xf4ffb8, form: t => pow(sin(PI * pow(min(1, t + .02), .68)), .75) }), bunt({ doppel: true, rau: .6, farbe2: 0xd0d8b8, korn: 200 }), bl), stiele = M(eins(st), stoff({ farbe: 0x86a04e, farbe2: 0x6a5a6a, korn: 60, rau: .6 })), blu = kopien(bluete(5, .0115, 0xf6f0ff, 0xc9a8e0), bunt({ doppel: true, rau: .6, farbe2: 0xf0e8f0 }), bt), busch = G(stiele, blaetter, blu);
  const g = G(erde, k, klein, busch); g.userData.tick = (z, dt, t) => { busch.rotation.set(sin(z * 1.2) * (.012 + .03 * t), sin(z * .6) * .03, cos(z * 1.0) * (.012 + .03 * t)); busch.scale.y = 1 + .012 * sin(z * 1.7); }; return g;
}

// ---------- Ei ----------
const EH = .078, EP = (h = EH, n = 28, dick = .378) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n * PI; return [sin(u) * h * dick * (1 + .13 * cos(u) - .03 * sin(u) * cos(u)), h / 2 * (1 - cos(u))]; });
const eiform = (h = EH, a = 36, b = 24) => dreh(EP(h, b), a);
const EI = { farbe: 0xf2dcc0, farbe2: 0xe2bd96, korn: 130, menge: .34, weich: .3, rau: .48, relief: .16 };
const liegt = (m, x = 0, y = .0045, z = 0, rz = -.16, rx = .10) => { m.position.set(x, y, z); m.rotation.set(rx, 0, rz); return m; };
function feder(l = .034, a = 0xf4ead8, h = 0xc9a878) {
  const P = [], C = [], I = [], n = 24, ca = new THREE.Color(a), ch = new THREE.Color(h), c = new THREE.Color(), hoch = t => .10 * l * t * t; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const u = i / (n - 1), t = .16 + .84 * u, L = l * .25 * pow(sin(PI * pow(klemm(u * .93 + .05), .62)), .75) * (.88 + .2 * hz(i, s, 1)), b = l / n * .62, y = t * l, z = hoch(t), fl = u < .22 ? 1.6 : 1; const q = P.length / 3;
    P.push(0, y - b, z, 0, y + b, z, s * L * .6, y + L * .34 * fl - b, z + L * .16, s * L * .6, y + L * .34 * fl + b * .8, z + L * .16, s * L, y + L * .85, z + L * .10); I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3, q + 2, q + 4, q + 3); c.copy(ca).lerp(ch, u < .22 ? 0 : .15 + .7 * stufe(.5, 1, u)); for (let e = 0; e < 5; e++) C.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return eins(g, faerb(schlauch([[0, -.10 * l, .0002], [0, .4 * l, hoch(.4) + .0003], [0, .97 * l, hoch(.97)]], t => .0008 * (1.15 - t), 8, 4), 0xf4e8d0));
}
function ei() {
  const e = liegt(M(eiform(), stoff(EI))), f = M(feder(.050, 0xfff6e6, 0xb98a58), bunt({ doppel: true, rau: .9, relief: .1 })); f.position.set(.052, .004, .038); f.rotation.set(-1.45, 1.15, 0, 'YXZ');
  const g = G(e, nest(), f); g.userData.tick = (z, dt, t) => { const s = pow(max(0, sin(z * .55)), 24); e.rotation.z = -.16 + sin(z * 26) * .03 * s; }; return g;
}

const eiPunkt = (u, a, auf = 0, h = EH) => { const p = EP(h, 1000); const q = p[floor(klemm(u) * 1000)]; return V(sin(a) * (q[0] + auf), q[1], cos(a) * (q[0] + auf)); };
function riss(u, a, n, w, r = .0006, h = EH, lauf = .05) { const l = [], P = []; let U = u, A = a, d = w() * TAU; for (let i = 0; i < n; i++) { P.push(eiPunkt(U, A, .00005, h)); d += (w() - .5) * 1.7; U = klemm(U + sin(d) * lauf, .08, .92); A += cos(d) * lauf * 2.6; if (i && w() > .55) { const b = d + 1.2 * (w() > .5 ? 1 : -1); l.push(schlauch([P[i], eiPunkt(klemm(U + sin(b) * lauf * .5), A + cos(b) * lauf, .00005, h), eiPunkt(klemm(U + sin(b) * lauf), A + cos(b) * lauf * 1.7, .00005, h)], t => r * .8 * (1 - t), 5, 4)); } } l.push(schlauch(P, t => r * (1 - .6 * t), n * 3, 4)); return l; }
function einglas() { const p = [[0, .002], [.036, 0], [.0435, .004], [.0455, .012], [.0455, .092], [.043, .101], [.0385, .106], [.0385, .114], [.0415, .1155], [.0415, .1195], [.0385, .1205], [.0365, .119]]; const m = M(dreh(p, 38), scheibe(0xc4dcd2, .15)); m.renderOrder = 3; return m; }
function solei() {
  const w = wuerfel(9), e = M(eiform(.070), stoff({ ...EI, farbe: 0xeed3ac, farbe2: 0xc99b62, rau: .35 })), r = []; for (let i = 0; i < 6; i++) r.push(...riss(.25 + w() * .5, (w() - .5) * 2.4, 6, w, .00055, .070, .06)); const ri = M(eins(r), stoff({ farbe: 0x6d4320, relief: 0 })), sch = G(e, ri); sch.position.set(0, .014, 0); sch.rotation.z = .25;
  const lake = M(dreh([[0, .004], [.036, .004], [.0432, .008], [.0438, .014], [.0438, .088], [.043, .0895], [0, .0895]], 40), stoff({ farbe: 0xd9b45a, farbe2: 0xc79a40, glas: .36, rau: .08, relief: 0, leucht: .10, leuchtFarbe: 0xd8a040 })); lake.renderOrder = 2;
  const zw = M(eins(...[[-.022, .030, .026, .4], [.024, .055, .022, -.7], [.020, .020, .029, 1.2]].map(([x, y, z, a]) => faerb(T(new THREE.TorusGeometry(.0095, .0013, 6, 20, 4.4), x, y, z, .3, a, a), 0xe2c0d0)), ...[0, 1, 2, 3, 4, 5].map(i => faerb(T(kugel(.0026, 8, 6), cos(i * 2.1) * .026, .0075, sin(i * 2.1) * .026), 0x3a2618))), bunt({ relief: .2, rau: .4 }));
  const salz = kopien(roh(new THREE.BoxGeometry(1, 1, 1)), stoff({ farbe: 0xffffff, rau: .3, relief: 0, leucht: .1, leuchtFarbe: 0xffffff }), Array.from({ length: 70 }, () => { const a = w() * TAU, o = w() > .45; return [o ? V(cos(a) * .0398, .1205 + w() * .0012, sin(a) * .0398) : V(cos(a) * .0465, .006 + pow(w(), 2) * .03, sin(a) * .0465), [w() * 3, w() * 3, w() * 3], .0011 + w() * .0022]; }));
  const g = G(sch, zw, lake, salz, einglas()); g.userData.tick = (z, dt, t) => { sch.position.y = .0145 + .002 * sin(z * 1.4); sch.rotation.set(.05 * sin(z * .9), z * .12, .25 + .06 * sin(z * 1.1)); }; return g;
}
function faulei() {
  const w = wuerfel(13), e = M(eiform(), stoff({ farbe: 0xcfcaa0, farbe2: 0x6b7340, korn: 75, menge: .44, weich: .16, rau: .55, relief: .35 })), r = [...riss(.60, .15, 8, w, .0011), ...riss(.60, .15, 7, w, .0010), ...riss(.6, .2, 6, w, .0009)], ri = M(eins(r), stoff({ farbe: 0x1c2010, relief: 0 }));
  const tr = (a, u0, l, d) => { const P = [], n = 6; for (let i = 0; i < n; i++) P.push(eiPunkt(u0 - l * i / n, a + .05 * sin(i * 2), .0008)); return schlauch(P, t => d * (.55 + .2 * sin(t * 9)) + d * .7 * exp(-pow((t - .9) / .12, 2)), 14, 8, .75); };
  const sl = M(eins(tr(.15, .61, .34, .0034), tr(.42, .58, .20, .0026), tr(-.12, .59, .15, .0024), T(kugel(.0065, 14, 10), eiPunkt(.6, .16).x, eiPunkt(.6, .16).y, eiPunkt(.6, .16).z - .002, 0, 0, 0, [1.4, .8, .6])), stoff({ farbe: 0xa9c234, farbe2: 0x6d8a1c, korn: 90, rau: .10, relief: .1, leucht: .22, leuchtFarbe: 0x98b820 }));
  const ei = liegt(G(e, ri, sl)), d = dunst(4, 0xb6cc5a, .070, .085, .020), fl = fliege(), kr = kreist(fl, .012, .098, .01, .030); fl.scale.setScalar(1.3); kr(.7);
  const g = G(ei, nest(44, .034, 8, [0x8f7a44, 0x6f5c30, 0xa08c50]), d.g, fl); g.userData.tick = (z, dt, t) => { d.tick(z); kr(z); ei.scale.setScalar(1 + .008 * sin(z * 2.2)); }; return g;
}
function windei() {
  const w = wuerfel(17), haut = haken(stoff({ farbe: 0xf3ede2, farbe2: 0xd9cfc0, korn: 60, menge: .4, rau: .7, relief: .15, glas: .62, doppel: true, tiefe: true, leucht: .10, leuchtFarbe: 0xffe8cc }), 'wi', '#include <opaque_fragment>', 'float wr=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.6); diffuseColor.a=mix(.46,.98,wr);');
  // Schale mit ausgebrochenem Loch oben
  const p = EP(EH, 34).filter(q => q[1] < EH * .955), s = verform(dreh(p, 48), (p) => { const a = Math.atan2(p.x, p.z), z = EH * (.80 + .05 * sin(a * 5) + .045 * sin(a * 9 + 1) + .06 * cos(a)); if (p.y > z) { const u = Math.acos(klemm(1 - 2 * z / EH, -1, 1)), r = sin(u) * EH * .378 * (1 + .13 * cos(u)); p.set(sin(a) * r * (1 - .0), z, cos(a) * r); } });
  const e = M(s, haut); e.renderOrder = 2; const r = M(eins(riss(.52, .3, 7, w, .0004), riss(.4, -.5, 6, w, .0004)), stoff({ farbe: 0x7d6a54, relief: 0 })), ei = G(e, r); ei.position.y = .024;
  const st = []; for (let i = 0; i < 4; i++) { const a = i * 2 + .5, q = T(verform(roh(new THREE.CircleGeometry(.0045, 5)), p => { p.z -= (p.x * p.x + p.y * p.y) * 40; }), cos(a) * .030, .0022, .018 + sin(a) * .018, -PI / 2 + .3, 0, a); st.push(q); }
  const sch = M(eins(st), stoff({ farbe: 0xf3ede2, doppel: true, rau: .7, relief: 0 })), f = M(feder(.074, 0xffffff, 0xb9c4c8), bunt({ doppel: true, rau: .95, relief: .1 })); f.rotation.set(-1.42, 1.25, 0, 'YXZ'); f.position.set(.036, .0035, .030);
  const g = G(ei, f, sch); g.userData.tick = (z, dt, t) => { ei.position.y = .024 + .006 * sin(z * 1.3); ei.rotation.set(.12 * sin(z * .9), z * .25, -.18 + .10 * sin(z * 1.1)); f.position.y = .006 + .002 * sin(z * 1.3 - .6); f.rotation.z = .06 * sin(z * 1.7); }; ei.rotation.z = -.18; return g;
}
function jahrei() {
  // zwei Hälften: eine zeigt den Schnitt mit grünem Dotter, die andere die bernsteinbraune Außenseite mit Eisblumen
  const H = .074, P = EP(H, 26, .39), halb = () => T(dreh(P, 20, -PI / 2 + PI, PI), 0, -H / 2, 0); // Rücken nach -z
  const sul = stoff({ farbe: 0x6a3410, farbe2: 0x341a0a, korn: 40, menge: .45, weich: .8, rau: .10, relief: 0, leucht: .06, leuchtFarbe: 0x8a4c10 }); saftig(sul, .9);
  const um = P.map(([x, y]) => new THREE.Vector2(x, y - H / 2)), F = new THREE.Shape([...um, ...P.slice(1, -1).reverse().map(([x, y]) => new THREE.Vector2(-x, y - H / 2))]), fl = roh(new THREE.ShapeGeometry(F)); faerb(fl, 0x9a5420);
  const kreis = (n, r, z, a, b, d) => { const g = roh(new THREE.RingGeometry(0.0001, 1, 40, n)); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), R = Math.hypot(x, y), k = 1 + .06 * sin(Math.atan2(y, x) * 3 + 1); q.setXYZ(i, x * r * k, y * r * 1.08 * k - .005, z + d * (1 - R * R)); } g.computeVertexNormals(); return faerb(g, a, b, p => pow(Math.hypot(p.x, p.y + .005) / r, 1.5)); };
  const schnitt = M(eins(T(fl, 0, 0, .0002), kreis(4, .0235, .0004, 0x3c4a34, 0x6f7a4a, .0008), kreis(5, .0195, .0010, 0x20302a, 0x55684a, .0022), kreis(4, .0105, .0030, 0x7d8a3c, 0x33463a, .0010)), stoff({ farbe: 0xffffff, farbe2: 0xc8ccc0, eckfarben: true, korn: 120, menge: .4, rau: .16, relief: .25, leucht: .05, leuchtFarbe: 0x6a5a20 }));
  const A = G(M(halb(), sul), schnitt); A.position.set(-.029, .0405, .006); A.rotation.set(-.42, .22, .10);
  const w = wuerfel(3), eis = []; const stern = (u, a, r) => { const c = eiPunkt(u, a, 0, H), n = c.clone().setY((c.y - H / 2) * .7).normalize(), X = V(cos(a), 0, -sin(a)), Y = n.clone().cross(X); for (let i = 0; i < 6; i++) { const b = i * PI / 3 + r, d = X.clone().multiplyScalar(cos(b)).addScaledVector(Y, sin(b)), q = (l, s = 0) => { const p = c.clone().addScaledVector(d, l).addScaledVector(d.clone().cross(n), s), uu = klemm(p.y / H, .02, .98); return eiPunkt(uu === .02 ? .02 : Math.acos(1 - 2 * uu) / PI, Math.atan2(p.x, p.z), .0011, H); }; const L = .0100; eis.push(strang([q(0).toArray(), q(L * .5).toArray(), q(L).toArray()], .0005, 3, n)); for (const s of [-1, 1]) for (const l of [.36, .66]) eis.push(strang([q(L * l), q(L * (l + .12), s * L * .13), q(L * (l + .24), s * L * .26)].map(v => v.toArray()), .00036, 2, n)); } };
  stern(.50, .15, .2); stern(.68, -.55, .5); stern(.62, .95, 0); stern(.36, -.60, .8); stern(.34, .72, .3); stern(.78, .35, .1); const B = G(M(dreh(P, 30), sul), M(eins(eis), stoff({ farbe: 0xf0cf90, doppel: true, relief: 0, rau: .4, leucht: .25, leuchtFarbe: 0xf0b860 }))); B.position.set(.029, .0345, -.008); B.children.forEach(c => c.geometry.translate(0, -H / 2, 0)); B.rotation.set(1.25, .0, -.5, 'YXZ'); B.rotation.set(.35, .15, -1.15);
  const teller = M(dreh(rund([[0, .001], [.028, .001], [.030, 0], [.046, .004], [.066, .0085], [.067, .010], [.060, .0088], [.040, .0055], [0, .0045]], 22), 44), haken(stoff({ farbe: 0xe6e8e0, farbe2: 0xc9d0cc, korn: 30, rau: .22, relief: 0 }), 'te', '#include <normal_fragment_maps>', 'float tr0=length(vJ.xz); float tb=step(.0610,tr0)*step(tr0,.0638)+step(.0575,tr0)*step(tr0,.0585); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.10,.28),tb*.85*step(.004,vJ.y));'));
  back(A); back(B); return G(teller, A, B);
}
function steinei() {
  const w = wuerfel(19), e = liegt(M(verform(eiform(EH, 48, 34), (p, n) => p.addScaledVector(n, .0011 * rn(p.x * 80, p.y * 80, p.z * 80) - .0018 * stufe(.35, .7, rn(p.x * 130 + 9, p.y * 130, p.z * 130)))), stoff({ farbe: 0xc9c5ba, farbe2: 0x77756f, korn: 85, menge: .42, weich: .3, rau: .8, relief: .5 })), 0, -.002, 0, -.12, .05);
  // die Bodenfliese darunter hat verloren: strahlenförmig zersprungen
  const teile = [], n = 9, R = .068; let a = .2; for (let i = 0; i < n; i++) { const b = a + TAU / n * (.75 + w() * .5) * (i === n - 1 ? 0 : 1), a2 = i === n - 1 ? TAU + .2 : b, eck = t => { const m = max(abs(cos(t)), abs(sin(t))); return R / m * .84; }, s = new THREE.Shape(); s.moveTo(cos(a) * .008, sin(a) * .008); for (let j = 0; j <= 6; j++) { const t = a + (a2 - a) * j / 6; s.lineTo(cos(t) * eck(t), sin(t) * eck(t)); } s.lineTo(cos(a2) * .008, sin(a2) * .008);
    const g = roh(new THREE.ExtrudeGeometry(s, { depth: .0055, bevelEnabled: true, bevelThickness: .0008, bevelSize: -.0008, bevelSegments: 1 })), m = (a + a2) / 2; T(g, 0, .0012, 0, -PI / 2, 0, 0); T(g, cos(m) * .0030, 0, -sin(m) * .0030); const k = V(cos(m), 0, -sin(m)), q = new THREE.Quaternion().setFromAxisAngle(V(-k.z, 0, k.x).negate(), .05 + w() * .07); g.applyMatrix4(_m.compose(V(0, 0, 0), q, _s.set(1, 1, 1))); g.computeBoundingBox(); g.translate(0, max(0, -g.boundingBox.min.y), 0); teile.push(faerb(g, [0xa06a50, 0x905c46, 0xae7a5c][floor(w() * 3)])); a = a2; }
  const fl = M(eins(teile), bunt({ korn: 110, relief: .8, rau: .85, farbe2: 0xb8a898 })), sp = kopien(verform(roh(new THREE.TetrahedronGeometry(1, 1)), p => p.multiplyScalar(1 + .3 * rn(p.x * 3, p.y * 3, p.z))), bunt({ korn: 2, relief: 0 }), Array.from({ length: 16 }, () => { const a = w() * TAU, r = .026 + w() * .030; return [V(cos(a) * r, .010, sin(a) * r), [w() * 6, w() * 6, 0], .0012 + w() * .0026, 0xa8563a]; })); sp.material.vertexColors = false; e.position.y = .003;
  return G(fl, e, sp);
}
function fossilei() {
  const w = wuerfel(23), z = [], N = 30; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = sqrt(1 - y * y), a = i * 2.39996 + w() * .4; z.push(V(cos(a) * r, y, sin(a) * r).add(V(w() - .5, w() - .5, w() - .5).multiplyScalar(.24)).normalize()); }
  const H = .100, lo = V(.36, .44, .82).normalize(), rand = d => Math.acos(klemm(d.dot(lo), -1, 1)) + .07 * rn(d.x * 5, d.y * 5, d.z * 5), zelle = d => { let a = 9, b = 9; for (const c of z) { const q = c.distanceToSquared(d); if (q < a) { b = a; a = q; } else if (q < b) b = q; } return sqrt(b) - sqrt(a); };
  const g0 = verform(eiform(H, 56, 40), (p, n) => { const d = V(p.x / .37, (p.y - H / 2) / .5, p.z / .37).normalize(); p.addScaledVector(n, .0026 * stufe(0, .16, zelle(d)) + .0005 * rn(p.x * 150, p.y * 150, p.z * 150)); p.addScaledVector(n, -.016 * (1 - stufe(.37, .43, rand(d)))); });
  faerb(g0, 0xffffff, 0x2c1c12, p => 1 - stufe(.33, .43, rand(V(p.x / .37, (p.y - H / 2) / .5, p.z / .37).normalize())));
  const code = `{ vec3 fz[${N}]; ${z.map((c, i) => `fz[${i}]=vec3(${c.toArray().map(v => v.toFixed(3))});`).join('')} vec3 fd=normalize(vec3(vJ.x/.37,(vJ.y-.05)/.5,vJ.z/.37)); fd+=.05*(vec3(jn(vJ*110.),jn(vJ*110.+9.),jn(vJ*110.+21.))-.5); float fa=9.,fb=9.,fi=0.; for(int i=0;i<${N};i++){ float q=distance(fz[i],fd); if(q<fa){ fb=fa; fa=q; fi=float(i); } else if(q<fb) fb=q; }
    float fr=smoothstep(.012,.050,fb-fa); diffuseColor.rgb*=mix(vec3(.10,.07,.05),vec3(1.)*(.72+.5*fract(sin(fi*12.9)*43.7))*(.82+.28*smoothstep(.05,.30,fb-fa)),fr); }`;
  const e = M(g0, haken(bunt({ farbe: 0xd8a868, farbe2: 0xa87440, korn: 110, menge: .42, relief: .5, rau: .6 }), 'fo', '#include <normal_fragment_maps>', code));
  // im Loch: ein versteinertes Pfötchen, das sich gerade am Rand festhält
  const kn = [], c = V(.0135, H * .640, .0290); for (let i = 0; i < 3; i++) { const o = (i - 1) * .0078, b = [c.clone().add(V(o * .3, .002, -.012)), c.clone().add(V(o * .85, .0065, -.002)), c.clone().add(V(o * 1.1, .0040, .0065)), c.clone().add(V(o * 1.2, -.0055, .0090))]; kn.push(faerb(schlauch(b, t => .0028 + .0007 * cos(t * 13) - .0026 * stufe(.62, 1, t), 14, 8), 0xf4e6c4, 0x4a3422, p => stufe(c.y + .003, c.y - .002, p.y))); }
  const ei = G(e, M(eins(kn), bunt({ rau: .45, relief: .4 }))); ei.position.y = .010; ei.rotation.set(.04, -.12, -.13);
  const fels = M(verform(dreh(rund([[0, 0], [.050, 0], [.066, .005], [.063, .018], [.050, .026], [.034, .024], [0, .016]], 16), 32), (p, n) => { const s = rn(p.x * 38, p.y * 38, p.z * 38); p.x *= 1 + .10 * s; p.z *= 1 + .10 * s; if (p.y > .004) p.y *= 1 + .4 * rn(p.x * 45 + 9, 1, p.z * 45); p.y = max(0, p.y); }), stoff({ farbe: 0x8a8274, farbe2: 0x544d46, korn: 75, relief: 1.4, rau: .92 }));
  // Ammonit als Beifang im Stein
  const am = M(faerb(schlauch(Array.from({ length: 30 }, (_, i) => { const t = i / 29, r = .002 + .0105 * t, a = t * 14; return [cos(a) * r, sin(a) * r, 0]; }), t => (.0008 + .0030 * t) * (1 + .15 * sin(t * 110)), 64, 6), 0xf0dcb0, 0x7a5c38, (p, n) => .8 - n.z), bunt({ relief: .3, rau: .5 })); am.position.set(-.034, .0165, .0555); am.rotation.set(-.50, -.42, .3);
  return G(fels, ei, am);
}
function kueken() {
  const w = wuerfel(29), leib = G(), kopf = G(), gelb = stoff({ farbe: 0xf8cc48, farbe2: 0xeaa62a, korn: 60, rau: 1, relief: .8, flaum: .8 }), fm = stoff({ farbe: 0xffffff, rau: 1, relief: 0, flaum: .5 }), fa = [0xffe27a, 0xfbcc48, 0xffeeae, 0xf4b638];
  const rumpf = verform(kugel(1, 24, 16), p => { const d = p.clone(); p.set(d.x * .030, d.y * .027, d.z * .032); if (d.z < 0) p.y += .010 * d.z * d.z; });
  const fl = (g, n, l, aus) => kopien(haarform(l, .0011), fm, streu(g, n, w).filter(([p]) => !aus || aus(p)).map(([p, n]) => [p.addScaledVector(n, -.0006), nach(n.multiplyScalar(.62).add(V((w() - .5) * .5, -.62 + (w() - .5) * .35, -.30 + (w() - .5) * .4))), .55 + w() * .7, fa[floor(w() * 4)]]));
  leib.add(M(rumpf, gelb), fl(rumpf, 760, .0070)); leib.position.y = .040;
  const kg = kugel(.0225, 22, 16); kopf.add(M(kg, gelb), fl(kg, 420, .0052, p => !(p.z > .013 && abs(p.x) < .0150 && p.y > -.008 && p.y < .010))); kopf.position.set(0, .034, .010);
  const auge = s => [faerb(T(kugel(.0047, 12, 9), s * .0112, .0040, .0176), 0x140c08), faerb(T(kugel(.0014, 7, 5), s * .0112 - .0013, .0064, .0214), 0xfff4e0)], au = M(eins(auge(-1), auge(1)), stoff({ farbe: 0xffffff, eckfarben: true, rau: .08, relief: 0 }));
  const schn = faerb(verform(roh(new THREE.ConeGeometry(.0060, .0125, 12, 4)), p => { p.x *= 1.05; p.z *= .75; }), 0xf59a34, 0xcf6216, p => .5 - p.y * 50); T(schn, 0, -.0018, .0262, PI / 2 + .12, 0, 0); kopf.add(M(schn, bunt({ rau: .45, relief: .2 })), au);
  // Schalenkappe auf dem Kopf
  const kap = dreh(EP(.066, 22).filter(q => q[1] > .040), 36), kp = kap.attributes.position; for (let i = 0; i < kp.count; i++) if (kp.getY(i) < .0425) { const a = Math.atan2(kp.getX(i), kp.getZ(i)); kp.setY(i, kp.getY(i) + .0046 * abs(((a * 9 / TAU + 18) % 1) * 2 - 1) - .002); } kap.translate(0, -.040, 0); kap.computeVertexNormals(); const kappe = M(kap, stoff({ ...EI, doppel: true })); kappe.position.set(.0015, .0105, -.003); kappe.rotation.set(-.14, 0, -.10); kopf.add(kappe);
  const flg = s => { const g = faerb(verform(kugel(1, 12, 8), p => { const z = p.z; p.set(p.x * .0055, p.y * .0125 * (1 - .3 * max(0, -z)), z * .019); }), 0xf4bc3a), hh = streu(g, 60, w).map(([p, n]) => { const h = haarform(.0085, .0011); h.applyMatrix4(_m.compose(p, nach(n.multiplyScalar(.4).add(V(0, -.3, -.9))), _s.setScalar(.6 + w() * .6))); return faerb(h, fa[floor(w() * 4)]); }); const m = M(eins(g, hh), bunt({ rau: 1, relief: .4, farbe2: 0xf0dcc0 })); m.position.set(s * .0285, .005, -.002); m.rotation.set(.35, 0, s * .28); return m; }, f1 = flg(-1), f2 = flg(1); leib.add(kopf, f1, f2);
  const fuss = s => [schlauch([[s * .011, .020, .002], [s * .011, .008, .003], [s * .012, .003, .003]], .0020, 4, 6), ...[-.55, 0, .55, PI].map(a => schlauch([[s * .012, .0028, .003], [s * .012 + sin(a) * .006, .0024, .003 + cos(a) * .006], [s * .012 + sin(a) * (a === PI ? .008 : .013), .0010, .003 + cos(a) * (a === PI ? .008 : .013)]], t => .0018 - .0009 * t, 3, 5))];
  const fu = M(eins(fuss(-1), fuss(1)), stoff({ farbe: 0xf09a3c, farbe2: 0xc86a20, korn: 300, relief: .5, rau: .6 })), g = G(leib, fu); leib.rotation.y = fu.rotation.y = -.25;
  g.userData.tick = (z, dt, t) => { const h = abs(sin(z * (4 + 4 * t))); leib.position.y = .040 + h * (.0015 + .004 * t); kopf.rotation.z = .24 * stufe(-.3, .3, sin(z * 1.1)) - .12; kopf.rotation.y = .25 * sin(z * .7); au.scale.y = sin(z * 2.3) > .985 ? .15 : 1; f1.rotation.z = -.28 - h * .5 * t; f2.rotation.z = .28 + h * .5 * t; }; return g;
}
function huhnvolk() {
  const w = wuerfel(31), le = { leucht: .20, leuchtFarbe: 0x58d8c6 }, leib = G(), kopf = G();
  const rumpf = schlauch([[-.050, .098, 0], [-.036, .078, 0], [-.012, .062, 0], [.014, .064, 0], [.030, .082, 0], [.034, .104, 0], [.034, .120, 0]], t => .006 + .026 * pow(sin(PI * klemm(t * 1.02)), .75) * (1 - .42 * stufe(.55, 1, t)) + .003 * t, 20, 14, 1.0);
  const fed = kopien(((g) => faerb(g, 0x6fa8a6, 0xffffff, p => stufe(.004, .016, p.y)))(blatt(.0195, .0135, { n: 5, m: 2, bieg: .55, rinne: .30, a: 0xffffff, h: 0xf4fffa, form: t => t < .7 ? .55 + .45 * sin(t / .7 * PI / 2) : sqrt(max(0, 1 - pow((t - .7) / .3, 2))) })), bunt({ doppel: true, rau: .85, farbe2: 0xd8e8e4, relief: .3, ...le }), streu(rumpf, 165, w).filter(([p]) => p.y < .121).map(([p, n]) => { const hin = V(-1, -.25 - (p.x > .02 ? 1.3 : 0), 0).normalize(), z = n.clone(), y = hin.addScaledVector(z, -hin.dot(z)).addScaledVector(z, .17).normalize(), x = y.clone().cross(z).normalize(); z.copy(x).cross(y); return [p, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)), .6 + w() * .45 - (p.y > .1 && p.x > 0 ? .22 : 0), [0xeee8d8, 0xc8dcd4, 0xdce6dc][floor(w() * 3)]]; }));
  const schw = kopien(faerb(blatt(.050, .017, { n: 7, m: 2, bieg: -.7, rinne: .3 }), 0x86b8b4, 0xffffff, p => stufe(.004, .034, p.y)), fed.material, Array.from({ length: 11 }, (_, i) => { const u = i / 10 * 2 - 1; return [V(-.046, .094, u * .007), new THREE.Euler(-.55 - (1 - abs(u)) * .35, PI / 2 + u * .5, u * .35, 'YXZ'), .8 + .28 * (1 - abs(u)), i % 2 ? 0xb4d2cc : 0xe4ece4]; }));
  const fl = s => { const l = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) l.push([V(.012 - j * .007 - i * .003, .006 - i * .007, s * (.004 + .0012 * (2 - i))), new THREE.Euler(-1.75 - i * .06 - j * .02, PI / 2 * 1, 0, 'YXZ'), 1.0 + .12 * i, i % 2 ? 0xdce6de : 0xa8c8c2]); const m = kopien(faerb(blatt(.026, .013, { n: 5, m: 2, bieg: .25 * s, rinne: .3 }), 0x86b8b4, 0xffffff, p => stufe(.004, .020, p.y)), fed.material, l); m.position.set(-.004, .072, s * .029); m.rotation.x = s * .12; return m; }, f1 = fl(1), f2 = fl(-1);
  const kr = stoff({ farbe: 0xffffff, eckfarben: true, rau: .4, relief: .4, ...le, leucht: .10 }), ka = []; { const k = new THREE.Shape(); k.moveTo(.0125, .008); for (let i = 0; i < 5; i++) { const x = .0125 - i * .0054, h = .0225 + .0055 * sin((i + .7) * .6); k.bezierCurveTo(x + .0022, h + .003, x - .0050, h + .003, x - .0054, .0160 - (i === 4 ? .006 : 0)); } k.lineTo(-.012, .006); const kg = roh(new THREE.ExtrudeGeometry(k, { depth: .0022, bevelEnabled: true, bevelThickness: .0010, bevelSize: .0010, bevelSegments: 1, curveSegments: 5 })); kg.translate(0, 0, -.0011); ka.push(faerb(kg, 0xf0607c, 0xc83058, p => 1 - (p.y - .010) / .012)); } for (const s of [-1, 1]) ka.push(faerb(T(kugel(.0042, 10, 8), .0135, -.0135, s * .0035, 0, 0, 0, [.7, 1.5, .5]), 0xe8506a)); ka.push(faerb(T(new THREE.ConeGeometry(.0048, .014, 12, 1), .0215, -.001, 0, 0, 0, -PI / 2 - .15), 0xf0b050));
  for (const s of [-1, 1]) ka.push(faerb(T(kugel(.0066, 12, 9), .0045, .0035, s * .0092), 0xd9fff4), faerb(T(kugel(.0046, 12, 8), .0062, .0038, s * .0121), 0x0a1a1c), faerb(T(kugel(.0014, 8, 6), .0076, .0056, s * .0160), 0xffffff));
  const kg = verform(kugel(.0142, 20, 14), p => { p.x *= 1.06; }); kopf.add(M(kg, stoff({ farbe: 0xe6ece2, farbe2: 0xbcd4cc, korn: 200, rau: .9, relief: 1, flaum: .5, ...le })), M(eins(ka), kr)); kopf.position.set(.035, .126, 0);
  leib.add(M(rumpf, stoff({ farbe: 0xb8d4cc, farbe2: 0x8fb8b2, korn: 120, rau: .9, relief: 1, ...le })), fed, schw, f1, f2, kopf);
  const be = []; for (const s of [-1, 1]) { be.push(schlauch([[.000, .046, s * .011], [-.003, .024, s * .012], [.002, .004, s * .013]], t => .0028 - .0008 * t, 7, 6)); for (const a of [-.5, 0, .5, PI]) be.push(schlauch([[.002, .004, s * .013], [.002 + cos(a) * .008, .003, s * .013 + sin(a) * .008], [.002 + cos(a) * (a === PI ? .011 : .018), .0012, s * .013 + sin(a) * (a === PI ? .011 : .018)]], t => .0021 - .0012 * t, 5, 5)); }
  const g = G(leib, M(eins(be), stoff({ farbe: 0xe8a860, farbe2: 0xb87838, korn: 300, rau: .6, relief: .8 }))); g.children.forEach(c => { c.rotation.y = -.62; c.scale.setScalar(.95); });
  const mat = fed.material; g.userData.tick = (z, dt, t) => { const s = z * (1.6 + 2 * t), r = stufe(-.2, .2, sin(s)) * 2 - 1; kopf.position.x = .035 + .004 * r; kopf.rotation.y = .5 * stufe(-.15, .15, sin(z * .83)) - .25; kopf.rotation.z = -.08 + .07 * r; leib.rotation.z = .025 * sin(s); mat.emissiveIntensity = .20 + .09 * sin(z * 1.1); f1.rotation.x = .12 + .05 * abs(sin(s)); f2.rotation.x = -.12 - .05 * abs(sin(s)); }; return g;
}

// ---------- Rhabarber ----------
function stock(o = {}) {
  const w = wuerfel(37), l = [verform(kugel(1, 32, 20), p => { const d = p.clone(), r = 1 + .16 * rn(d.x * 2 + 2, d.y * 2, d.z * 2) + .05 * rn(d.x * 6, d.y * 6, d.z * 6) + .022 * sin(d.y * 24 + 3 * rn(d.x * 3, d.y * 3, d.z * 3)); p.set(d.x * .040 * r, .030 + d.y * .026 * r, d.z * .031 * r); p.y = max(.001, p.y); })];
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + w() * .4, r = .030, L = .026 + w() * .014, k = .0095 - (i % 3) * .0022, m = 1 - .18 * abs(sin(a)); l.push(schlauch([[cos(a) * r * .6, .030, sin(a) * r * .55], [cos(a) * (r + L * .35) * m, .022, sin(a) * (r + L * .35) * m], [cos(a + .2) * (r + L * .75) * m, .009, sin(a + .2) * (r + L * .75) * m], [cos(a + .45) * (r + L) * m, .0035, sin(a + .45) * (r + L) * m]], t => k * pow(1 - t, .8) + .0012, 9, 7)); }
  for (let i = 0; i < 12; i++) { const a = w() * TAU, r = .036; l.push(schlauch([[cos(a) * r, .020 + w() * .012, sin(a) * r * .8], [cos(a + .2) * (r + .012), .013, sin(a + .2) * (r + .010)], [cos(a + .6) * (r + .021), .002, sin(a + .6) * (r + .016)]], t => .0010 * (1 - .7 * t), 5, 3)); }
  return M(eins(l), stoff({ farbe: 0x9a6840, farbe2: 0x54321f, korn: 110, menge: .42, rau: .9, relief: .9, ...o }));
}
function knospe(x, y, z, r, h, rx, rz) { return T(eins(faerb(verform(kugel(r, 16, 14), p => { p.y = p.y * h / r * .5 + h * .4; const t = klemm(p.y / h); p.x *= 1 - .45 * t * t; p.z *= 1 - .45 * t * t; const a = Math.atan2(p.x, p.z); p.multiplyScalar(1 + .05 * sin(a * 3 + t * 5)); }), 0xc23a5c, 0xf4a8a8, p => p.y / h * 1.1 - .1), faerb(T(blatt(h * .8, r * 2.1, { n: 5, m: 4, bieg: -.5, rinne: -.75, a: 0x9a5a44, h: 0xc8806a }), 0, 0, r * .85), 0xa86650, 0xd8907a, p => p.y / h)), x, y, z, rx, 0, rz); }
function wurzelstock() { const w = wuerfel(3), kn = M(eins(knospe(-.004, .050, .004, .0115, .036, .12, .08), knospe(.019, .046, .004, .0085, .024, .1, -.4), knospe(-.023, .045, .002, .0080, .021, .05, .5), knospe(.006, .048, -.016, .008, .021, -.4, -.1)), bunt({ rau: .42, relief: .3, doppel: true })); return G(stock(), kn, erdkrumen(18, .062, w)); }
function rhabarberstange(P, d, f1, f2, rillen = .10, seg = 12) { const k = new THREE.CatmullRomCurve3(P), rad = 14, g = schlauch(P, t => d * (1.25 - .45 * t), seg, rad), p = g.attributes.position; const v = V(), c = V(); for (let i = 0; i <= seg; i++) { c.copy(k.getPointAt(i / seg)); for (let j = 0; j < rad; j++) { const n = i * rad + j; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(j % 2 ? 1 + rillen : 1 - rillen).add(c); p.setXYZ(n, v.x, v.y, v.z); } } g.computeVertexNormals(); return faerb(g, f1, f2, q => (q.y - P[0].y) / (P[P.length - 1].y - P[0].y)); }
const geadert = (g, n, m) => { const f = new Float32Array((n + 1) * (m + 1) * 3); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const q = (i * (m + 1) + j) * 3; f[q] = j / m; f[q + 1] = i / n; f[q + 2] = 1; } g.setAttribute('color', new THREE.BufferAttribute(f, 3)); return g; };
function rhabarber() {
  const laub = kohlstoff('treib', 0xd8d048, 0xd2cc42, 0xa8b838, 0xf4587c, { rau: .42 });
  const st = [], w = wuerfel(5); const D = [[-.006, .004, -.05, .10, .150, .0066], [.014, .006, .34, .12, .128, .0060], [-.021, .000, -.50, .05, .118, .0058], [.005, -.012, .16, -.30, .138, .0054], [.027, -.004, .74, -.05, .094, .0050]];
  const teile = D.map(([x, z, lx, lz, h, d], i) => { const a = V(0, 0, 0), H = h - .046, P = [a, V(lx * .010, H * .35, lz * .010), V(lx * .026, H * .7, lz * .024), V(lx * .048, H, lz * .045)], e = P[3], g = [rhabarberstange(P, d, 0xf8c4c8, 0xe0305c, .07)], L = []; const s = d / .0056;
    for (const [r, st, k] of [[0, .25, 1], [2.3, .45, .86], [-2.0, .55, .80]]) L.push(T(geadert(blatt(.041 * s * k, .038 * s * k, { n: 10, m: 6, bieg: 1.05, start: st - .15, rinne: .50, welle: .0030, wz: 8, a: 0xdcd850, h: 0xf0788a, saat: i + r, form: t => pow(sin(PI * pow(min(1, t * .97 + .02), .62)), .6) }), 10, 6), e.x, e.y - .002, e.z, 0, r + i * .9, 0)); const m = M(eins(g), bunt({ rau: .34, relief: .2, doppel: true, korn: 160, farbe2: 0xe8d4d0 })); m.add(M(eins(L), laub)); m.position.set(x, .044, z); return m; });
  const g = G(stock({ farbe: 0x7d5234 }), teile, erdkrumen(12, .060, w)); g.userData.tick = (z, dt, t) => teile.forEach((m, i) => { const q = pow(max(0, sin(z * 1.9 + i * 1.3)), 8); m.scale.y = 1 + .035 * q; m.rotation.z = sin(z * 1.1 + i) * .015 + sin(z * 40) * .008 * q; }); return g;
}
function altrhabarber() {
  const w = wuerfel(6), D = [[-.004, .004, -.12, .30, .128, .0092], [.017, .002, .30, .15, .106, .0082], [-.022, -.002, -.34, .05, .100, .0078], [.004, -.014, .15, -.4, .122, .0072]], l = [], b = [];
  D.forEach(([x, z, lx, lz, h, d], i) => { const P = [V(x, .040, z), V(x + lx * .010, .04 + (h - .04) * .4, z + lz * .01), V(x + lx * .022 + .003, .04 + (h - .04) * .75, z + lz * .02), V(x + lx * .036, h, z + lz * .035)], e = P[3]; l.push(rhabarberstange(P, d, 0x8e4634, 0xa89a58, .15, 10));
    for (let j = 0; j < 5; j++) { const c = new THREE.CatmullRomCurve3(P), a = c.getPointAt(.2 + j * .14), r = w() * TAU; l.push(faerb(schlauch([a.clone().add(V(cos(r) * d * .9, 0, sin(r) * d * .9)), a.clone().add(V(cos(r) * d * 1.25, .008, sin(r) * d * 1.25)), a.clone().add(V(cos(r) * d * 2, .013, sin(r) * d * 2))], t => .0009 * (1 - t), 5, 4), 0xb89a68)); }
    const la = Math.atan2(lx, lz + .001); b.push(T(geadert(blatt(.066, .068, { n: 12, m: 8, bieg: 2.95, start: .25, rinne: .32, welle: .0065, wz: 11, saat: i * 2, a: 0x8a8a3c, h: 0xd89a60, form: t => pow(sin(PI * pow(min(1, t * .96 + .03), .62)), .65) }), 12, 8), e.x, e.y - .003, e.z, 0, la + (i === 0 ? .1 : 0), 0, i === 3 ? .8 : .92 - i * .06)); });
  const bg = eins(b), p = bg.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < .003) p.setY(i, .003 + .001 * hz(i, 1, 2)); bg.computeVertexNormals();
  return G(stock({ farbe: 0x7d5a40, farbe2: 0x3e2a20 }), M(eins(l), bunt({ rau: .85, relief: 1.4, korn: 130, farbe2: 0xa89880 })), M(bg, kohlstoff('alt', 0x8c8a3c, 0x86843a, 0x6a3c1c, 0xd88a5c, { rau: .7, relief: .5, zusatz: '*mix(vec3(1.),vec3(.62,.34,.18),smoothstep(.47,.60,jf(vJ*60.+4.)))' })));
}

// ---------- Kohl ----------
function kohlblatt(R, { b = .06, offen = .3, ende = 2.35, n = 17, m = 14, rausch = .004, saat = 1, sorte = 0, sack = 0 }) {
  const P = [], C = [], I = [];
  for (let i = 0; i <= n; i++) { const t = 1 - pow(1 - i / n, 1.45), th = .12 + t * (ende - .12), w = b * pow(sin(PI * pow(min(.992, t * .957 + .035), .72)), .55); for (let j = 0; j <= m; j++) { const u = j / m * 2 - 1, al = u * w / R, D = V(0, -cos(th), sin(th)), o = V(sin(al), 0, 0).addScaledVector(D, cos(al)), au = abs(u);
      const mr = exp(-pow(u * 7 * (.6 + t), 2)) * (1 - t * .7), kr = au * au * au, ed = max(kr, pow(t, 7));
      const auf = offen * (t * t * .030 + kr * .014 * (.35 + t)) + mr * .0026 + .0012 * rn(o.x * 9 + saat, o.y * 9, o.z * 9) + rausch * ed * sin(t * 13 + saat * 3 + u * 3.5); o.multiplyScalar(R + auf); if (sack) o.y -= sack * (t * t * .5 + kr * .5) * .05; P.push(o.x, o.y, o.z); C.push(u * .5 + .5, t, sorte); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j; I.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const kern = (g, t = .5) => { const n = g.attributes.position.count, f = new Float32Array(n * 3); for (let i = 0; i < n; i++) { f[i * 3] = .8; f[i * 3 + 1] = t; } g.setAttribute('color', new THREE.BufferAttribute(f, 3)); return g; };
function kohlstoff(name, innen, aussen, rand, ader, o = {}) {
  const f = h => 'vec3(' + new THREE.Color(h).toArray().map(v => v.toFixed(4)).join(',') + ')';
  const m = stoff({ farbe: 0xffffff, farbe2: 0xffffff, eckfarben: true, doppel: true, rau: .5, relief: .22, korn: 150, ...o });
  haken(m, 'kf' + name, 'void main() {', 'float kv(vec2 p){ float a=abs(p.x), k=1.15-p.y; float mr=smoothstep(.085*k,.020*k,a); float s=p.y*6.2-a*2.7+.35*a*a; float d=abs(fract(s)-.5)*2.; float sd=smoothstep(.20*(1.1-a),.02,d)*(1.-a*.75)*smoothstep(1.,.86,p.y); float s2=p.y*17.+a*9.; float d2=abs(fract(s2+.35*sin(a*22.+p.y*9.))-.5)*2.; float s3=smoothstep(.22,.02,d2)*.30*(1.-a*.5); return max(mr,max(sd*.85,s3)); }');
  return haken(m, 'kn' + name, '#include <normal_fragment_maps>', `{ vec2 kp=vec2(vColor.r*2.-1.,vColor.g); float so=step(.5,vColor.b); float v0=kv(kp), v1=kv(kp+vec2(.022,-.012)); float ra=max(pow(abs(kp.x),4.),pow(kp.y,9.)); float fl=jf(vJ*70.);
    vec3 kc=mix(${f(innen)},${f(aussen)},so); kc=mix(kc,${f(rand)},ra*.65); kc*=.74+.52*fl; kc=mix(kc,${f(ader)},v0*mix(.75,.88,so)); kc*=1.+.55*(v0-v1); kc=mix(kc,${f(ader)},.55*pow(1.-kp.y,5.)); diffuseColor.rgb=kc${o.zusatz || ''}; }`);
}
function kohl() {
  const l = [kern(T(kugel(.0428, 18, 12), 0, 0, 0))]; for (let i = 0; i < 4; i++) l.push(T(kohlblatt(.0425 + i * .0007, { b: .062, offen: .03, ende: 3.08, n: 15, m: 12, rausch: .0006, saat: i }), 0, 0, 0, 0, i * TAU / 4 + .75, 0));
  for (let i = 0; i < 5; i++) l.push(T(kohlblatt(.0455 + (i % 2) * .0012, { b: .062, offen: .68, ende: 2.05, n: 18, m: 16, rausch: .0034, saat: i + 5, sorte: 1 }), 0, 0, 0, 0, i * TAU / 5 + .22, 0));
  const g = eins(l); g.translate(0, .0485, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0); g.computeVertexNormals(); return G(M(g, kohlstoff('frisch', 0xb2cf70, 0x5f9440, 0x9cc866, 0xf2f8d2)));
}
function sauerkraut() {
  const w = wuerfel(41), topf = M(dreh([[0, 0], [.040, 0], [.0435, .003], ...rund([[.0445, .008], [.0525, .030], [.0535, .050], [.049, .068], [.0465, .076]], 16), [.0500, .078], [.0512, .082], [.0500, .0865], [.0470, .087], [.0450, .084], [.0440, .070], [0, .066]], 40), haken(stoff({ farbe: 0xb9b4a6, farbe2: 0x9a958a, korn: 130, menge: .36, weich: .4, rau: .28, relief: .15 }), 'to', '#include <normal_fragment_maps>', `float ta=atan(vJ.x,vJ.z), th0=vJ.y; float tw=.0065*sin(ta*9.); float tz=smoothstep(.0012,.0006,abs(th0-.041-tw))+smoothstep(.0012,.0006,abs(th0-.041+tw))+smoothstep(.0012,.0007,abs(th0-.056))+smoothstep(.0012,.0007,abs(th0-.026))+smoothstep(.0030,.0022,length(vec2(fract(ta*9./6.2831853+.25)*2.-1.,(th0-.041)/.0215*1.)*.0215*.55)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.085,.26),clamp(tz,0.,1.)*.88*step(.045,length(vJ.xz)));`));
  const oh = M(eins(...[-1, 1].map(s => schlauch([[s * .046, .066, 0], [s * .058, .068, 0], [s * .061, .059, 0], [s * .056, .050, 0], [s * .049, .051, 0]].map(([x, y]) => [x, y, 0]), .0044, 12, 8, 1.5))), stoff({ farbe: 0xb9b4a6, farbe2: 0x8f8a7e, korn: 130, rau: .32, relief: .5 }));
  const f = strang([[-.018, 0, .004], [-.007, .003, -.003], [.004, .001, .004], [.012, .004, 0], [.019, 0, -.003]], .00125, 8, 1.2), L = []; for (let i = 0; i < 185; i++) { const a = w() * TAU, r = sqrt(w()) * .040, h = .080 + .020 * (1 - pow(r / .044, 2)) * (.7 + w() * .45); L.push([V(cos(a) * r, h, sin(a) * r), [(w() - .5) * .9, w() * TAU, (w() - .5) * .9], .75 + w() * .5, [0xf0e2a4, 0xe0cc80, 0xf8f0c8, 0xd4bc6c][floor(w() * 4)]]); }
  for (let i = 0; i < 12; i++) { const a = [.35, -.6, 2.6][i % 3] + w() * .22; L.push([V(sin(a) * .052, .076 + w() * .012, cos(a) * .052), new THREE.Euler(0, a, 1.35 + w() * .4, 'YXZ'), .8 + w() * .3, 0xf0e2a4]); }
  const kr = kopien(f, stoff({ farbe: 0xffffff, farbe2: 0xe0d8b0, korn: 90, doppel: true, rau: .28, relief: 0, leucht: .05, leuchtFarbe: 0xe8d890 }), L), hg = M(faerb(dreh([[.0445, .076], [.030, .090], [0, .094]], 20), 0xc8b468), bunt({ relief: 1.5 })), bee = kopien(kugel(.0026, 10, 8), stoff({ farbe: 0x3c3450, rau: .4, relief: 0, flaum: .5 }), [[V(.010, .103, .018), 0, 1], [V(-.016, .100, .016), 0, 1.1], [V(.004, .104, -.006), 0, 1], [V(.026, .094, .012), 0, .9]]);
  const ga = eins(T(verform(roh(new THREE.BoxGeometry(.020, .026, .003, 1, 1, 1)), p => { }), 0, .012, 0), ...[-1, 0, 1].map(i => schlauch([[i * .0075, 0, 0], [i * .0075, -.014, .001], [i * .0070, -.026, .004]], t => .0023 - .0012 * t, 7, 6)), schlauch([[0, .022, 0], [0, .044, -.001], [0, .066, 0]], t => .0040 + .0012 * t, 8, 8)), gm = M(ga, holz()); gm.position.set(.018, .108, -.008); gm.rotation.set(-.32, -.3, -.42);
  return G(topf, oh, hg, kr, bee, gm);
}
function faulkohl() {
  const w = wuerfel(43), l = [kern(T(verform(kugel(.034, 18, 12), p => p.multiplyScalar(1 + .16 * rn(p.x * 60, p.y * 60, p.z * 60))), 0, -.006, 0, 0, 0, 0, [1.08, .8, 1.02]))];
  for (let i = 0; i < 4; i++) l.push(T(kohlblatt(.0365 + i * .0008, { b: .056, offen: .5, ende: 2.7, n: 13, m: 10, rausch: .0036, saat: i, sack: .22 }), 0, 0, 0, 0, i * TAU / 4 + .5, 0, [1, .84, 1]));
  for (let i = 0; i < 5; i++) l.push(T(kohlblatt(.041, { b: .046, offen: .85, ende: 1.60, n: 16, m: 12, rausch: .0042, saat: i + 5, sorte: 1, sack: .75 }), 0, 0, 0, 0, i * TAU / 5 + .12, 0, [1, .84, 1]));
  const g = eins(l); g.translate(0, .037, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = Math.hypot(x, z); if (q > .052) { const k = (.052 + .019 * (1 - exp(-(q - .052) / .030))) / q; p.setX(i, x * k); p.setZ(i, z * k); } } for (let i = 0; i < p.count; i++) if (p.getY(i) < .0014) p.setY(i, .0014 + .0008 * hz(i, 3, 1)); g.computeVertexNormals();
  const k = M(g, kohlstoff('faul', 0x9a9446, 0x74662e, 0x4a3018, 0xd8c88c, { rau: .24, relief: .45, zusatz: '*mix(vec3(1.),vec3(.42,.24,.12),smoothstep(.50,.62,jf(vJ*52.+4.)))' })), pf = M(verform(dreh([[0, 0], [.063, 0], [.0655, .0010], [.063, .0018], [0, .0018]], 40), p => { const a = Math.atan2(p.x, p.z), q = 1 + .07 * sin(a * 3 + 1) + .05 * sin(a * 7); p.x *= q; p.z *= q; }), stoff({ farbe: 0x5a5a20, farbe2: 0x3a3414, korn: 60, rau: .08, relief: .1 }));
  const sch = M(beule(T(kugel(1, 18, 10), 0, 0, 0, 0, 0, 0, [.013, .005, .011]), .0015, 200, 3), stoff({ farbe: 0xdfe4dc, farbe2: 0x8fa8a0, korn: 260, rau: 1, relief: 2, flaum: .8 })); sch.position.set(-.014, .0655, .016); sch.rotation.set(.5, 0, .35);
  const d = dunst(4, 0xa8a858, .062, .095, .026), f1 = fliege(), f2 = fliege(), a = kreist(f1, .01, .095, .01, .036), b = kreist(f2, -.02, .080, .02, .026); f1.scale.setScalar(1.35); f2.scale.setScalar(1.15); a(.5); b(2);
  const gr = G(pf, k, sch, d.g, f1, f2); gr.userData.tick = (z, dt, t) => { d.tick(z); a(z); b(-z * 1.1 + 2); k.scale.y = 1 + .012 * sin(z * 1.6); }; return gr;
}

// ---------- Salz, Honig, Staub ----------
function wuerfelkristall(s, w) { const g = new THREE.BoxGeometry(s, s, s, 1, 1, 1), t = [roh(new THREE.ExtrudeGeometry(new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(q => new THREE.Vector2(q[0] * s * .46, q[1] * s * .46))), { depth: s * .92, bevelEnabled: true, bevelThickness: s * .04, bevelSize: s * .04, bevelSegments: 1 })).translate(0, 0, -s * .46)]; t.forEach(x => faerb(x, 0xffffff)); for (const k of [.30, .18]) t.push(faerb(T(new THREE.BoxGeometry(s * k * 2, s * k * 2, .0004), 0, 0, s * .5 + .0002), k > .2 ? 0xd8e4ea : 0xf6fbff)); return eins(t); }
function salz() {
  const w = wuerfel(47), sch = M(dreh([[0, 0], [.028, 0], [.032, .003], ...rund([[.034, .005], [.050, .018], [.0565, .036]], 12), [.0580, .0395], [.0570, .0415], [.0545, .041], [.050, .030], [0, .026]], 48), holz({ farbe: 0x9a6636, farbe2: 0x5a3619, maserung: .3, korn: 150, relief: .15 })), hm = stoff({ farbe: 0xffffff, farbe2: 0xe3ebee, korn: 420, menge: .4, rau: .6, relief: 1.6, leucht: .08, leuchtFarbe: 0xf4faff });
  const h = M(verform(dreh(rund([[.0535, .036], [.040, .046], [.022, .058], [.008, .065], [0, .066]], 20), 48), (p, n) => p.addScaledVector(n, .0016 * rn(p.x * 120, p.y * 120, p.z * 120))), hm);
  const kr = M(eins(T(wuerfelkristall(.024), .016, .058, .010, .25, .5, .2), T(wuerfelkristall(.016), -.014, .062, .012, -.3, -.4, .5), T(wuerfelkristall(.013), .001, .054, .029, .2, .1, -.3), T(wuerfelkristall(.018), .000, .069, -.008, .5, .9, .1), T(wuerfelkristall(.010), -.029, .051, .015, .5, .2, .8), T(wuerfelkristall(.009), .034, .049, .022, .1, .9, .4)), spiegel(stoff({ farbe: 0xfafdff, farbe2: 0xd4e2ea, eckfarben: true, korn: 45, menge: .4, rau: .12, relief: 0, leucht: .10, leuchtFarbe: 0xeaf4ff }), .55));
  const ko = kopien(roh(new THREE.BoxGeometry(1, 1, 1)), hm, [...Array(120)].map((_, i) => { const a = w() * TAU; if (i < 80) { const r = sqrt(w()) * .050; return [V(cos(a) * r, .066 - r * .56 + .0008, sin(a) * r), [w() * 3, w() * 3, w() * 3], .0011 + w() * .0019]; } const r = .046 + w() * .022; return [V(cos(a) * r, .0008, sin(a) * r), [0, w() * 3, 0], .0010 + w() * .0016]; }));
  const gl = funkeln(kr.geometry, 12, w, 0xffffff), g = G(sch, h, kr, ko, gl.m); g.userData.tick = gl.tick; return g;
}
function funkeln(geo, n, w, farbe, gr = .0016) { const P = streu(geo, n, w).map(([p, q]) => p.addScaledVector(q, .0006)), m = kopien(roh(new THREE.OctahedronGeometry(1, 0)), stoff({ farbe, rau: .2, relief: 0, leucht: 1.4, leuchtFarbe: farbe }), P.map(p => [p, 0, .001])), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(); const tick = z => { for (let i = 0; i < n; i++) { const k = pow(max(0, sin(z * 1.6 + i * 2.3)), 8) * gr + 1e-6; m.setMatrixAt(i, m4.compose(P[i], q, s.set(k * .5, k * 1.6, k * .5))); } m.instanceMatrix.needsUpdate = true; }; tick(0); return { m, tick }; }
const HG = [[0, .003], [.034, .0], [.0425, .004], [.0455, .012], [.0465, .040], [.0455, .072], [.0420, .082], [.0385, .087], [.0385, .093], [.0415, .0945], [.0418, .0985], [.0392, .1000], [.0365, .0985]];
const honigglas = () => { const m = M(dreh([...HG.slice(0, 3), ...rund(HG.slice(3, 8), 11), ...HG.slice(8)], 38), scheibe(0xe8dcb8, .13)); m.renderOrder = 3; return m; };
function honigloeffel(l = .075) { const p = [[0, 0], [.006, .001]]; for (let i = 0; i < 6; i++) { const r = .0088 + .0042 * sin((i + .7) / 6.4 * PI); p.push([r, .0035 + i * .0052], [r, .0062 + i * .0052], [.0062, .0066 + i * .0052], [.0062, .0082 + i * .0052]); } p.push([.0045, .037], [.0036, .042], [.0038, .042 + l * .6], [.0048, .040 + l], [.0040, .044 + l], [0, .045 + l]); return dreh(p, 18); }
function anhaenger() { const t = leinwand(160, 160, (x, b, h) => { x.fillStyle = '#ecd9ae'; x.fillRect(0, 0, b, h); x.translate(80, 84); for (const [X, Y] of [[0, 0], [0, -43], [37, 21.5], [-37, 21.5], [37, -21.5], [-37, -21.5], [0, 43]]) { x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(X + 22 * cos(i * PI / 3), Y + 22 * sin(i * PI / 3)); x.closePath(); x.fillStyle = X || Y ? '#e2a63a' : '#c8761c'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#8a5418'; x.stroke(); } }); const s = etikett(.044, .034, .78, t, .0470); return s; }
function honig() {
  const m = saftig(stoff({ farbe: 0xd07c10, farbe2: 0xa85406, korn: 24, menge: .42, weich: .8, rau: .10, relief: 0, leucht: .16, leuchtFarbe: 0xd87008 }), 1.15), f = M(dreh([[0, .005], [.034, .003], ...rund(HG.slice(3, 8), 14).filter(q => q[1] < .077).map(([r, y]) => [r - .0014, y]), [.0425, .0775], [0, .0765]], 38), m);
  const lo = M(honigloeffel(.062), holz()); lo.position.set(-.004, .073, 0); lo.rotation.set(-.10, 0, -.42);
  const tr = M(eins(schlauch([[.0350, .100, .020], [.0385, .1008, .0225], [.0415, .096, .0243], [.0412, .086, .0240], [.0428, .074, .0250], [.0430, .062, .0252]], t => .0030 - .0010 * sin(PI * t) + .0018 * stufe(.8, .97, t), 22, 8), schlauch([[.004, .086, .008], [.002, .080, .010], [.001, .0755, .010]], t => .0045 - .002 * t, 6, 8), verform(T(kugel(1, 18, 14), .0040, .0930, .001, 0, 0, -.42, [.0136, .0235, .0136]), (p, n) => p.addScaledVector(n, .0010 * sin(p.y * 900)))), m); tr.position.y = 0;
  const g = G(f, lo, tr, anhaenger(), honigglas()); g.userData.tick = (z, dt, t) => { m.emissiveIntensity = .16 + .04 * sin(z * 1.3); lo.rotation.x = -.10 + .02 * sin(z * .8) * (1 + t); }; return g;
}
function zuckerhonig() {
  const w = wuerfel(53), m = stoff({ farbe: 0xf0d08a, farbe2: 0xd8a044, korn: 210, menge: .42, weich: .3, rau: .5, relief: .9, leucht: .08, leuchtFarbe: 0xe0a040 }), f = M(verform(dreh([[0, .005], [.034, .003], ...rund(HG.slice(3, 8), 14).filter(q => q[1] < .077).map(([r, y]) => [r - .0014, y]), [.040, .082], ...rund([[.034, .087], [.018, .095], [0, .097]], 8)], 38), (p, n) => { if (p.y > .076) p.addScaledVector(n, .0022 * rn(p.x * 120, p.y * 120, p.z * 120)); }), m);
  const k = [], add = (x, y, z, n, s) => { const g = faerb(wuerfelkristall(s), 0xfff0c4, 0xe8b860, p => .5 - p.y / s); T(g, 0, 0, 0, w() * .5, w() * 3, w() * .5); g.applyMatrix4(_m.compose(V(x, y, z), nach(n), _s.set(1, 1, 1))); k.push(g); };
  for (let i = 0; i < 18; i++) { const a = i * 2.4, r = sqrt(i / 18) * .032; add(cos(a) * r, .096 - r * r * 9, sin(a) * r, V(cos(a) * r * 14, 1, sin(a) * r * 14), .0055 + w() * .0070); } for (const [a, y, s] of [[.8, .100, .011], [1.1, .092, .008], [-.9, .101, .010], [2.6, .1, .009], [.55, .082, .0065], [-2, .1, .010]]) add(sin(a) * .041, y, cos(a) * .041, V(sin(a), .5, cos(a)), s);
  const kr = M(eins(k), spiegel(stoff({ farbe: 0xffffff, farbe2: 0xf0dcb0, eckfarben: true, korn: 60, menge: .4, rau: .15, relief: 0, leucht: .14, leuchtFarbe: 0xf0b040 }), .5)), lo = M(honigloeffel(.056), holz({ farbe: 0x9a6c3c })); lo.position.set(-.004, .075, 0); lo.rotation.set(-.10, 0, -.42);
  const sp = []; let P = [[.3, .058]]; for (const [a, y] of [[.42, .066], [.40, .074], [.52, .080]]) P.push([a, y]); const an = (a, y, r = .0467) => V(sin(a) * r, y, cos(a) * r); sp.push(schlauch(P.map(q => an(...q)), .0004, 10, 4), schlauch([[.42, .066], [.56, .062], [.66, .066]].map(q => an(...q)), .00035, 6, 4), schlauch([[.3, .058], [.36, .048], [.30, .038]].map(q => an(...q)), .00035, 6, 4), schlauch([[.3, .058], [.16, .062]].map(q => an(...q)), .0003, 4, 4)); const ri = M(eins(sp), stoff({ farbe: 0xffffff, relief: 0, rau: .1, leucht: .3, leuchtFarbe: 0xffffff }));
  const gl = funkeln(kr.geometry, 10, w, 0xfff0c0), g = G(f, kr, lo, ri, gl.m, anhaenger(), honigglas()); g.userData.tick = gl.tick; return g;
}
function staub() {
  const w = wuerfel(59), m = stoff({ farbe: 0x8c9098, farbe2: 0x5e626c, korn: 210, menge: .5, weich: .7, rau: 1, relief: .9, flaum: 1 }), h = verform(dreh(rund([[.062, 0], [.054, .004], [.036, .020], [.018, .036], [.006, .042], [0, .0425]], 18), 48), (p, n) => { const r = Math.hypot(p.x, p.z), a = Math.atan2(p.x, p.z); p.y *= 1 + .16 * sin(a * 2 + 1) * (r / .06); const s = 1 + .10 * rn(p.x * 40, 1, p.z * 40) + .05 * sin(a * 3); p.x *= s; p.z *= s * .92; p.y += .0016 * rn(p.x * 130, p.y * 130, p.z * 130); p.y = max(0, p.y); });
  // Fusseln und eine Wollmaus obenauf
  const fu = []; for (let i = 0; i < 12; i++) { const a = w() * TAU, r = .014 + w() * .040, y = .042 - r * .72 + .003, b = w() * TAU, l = .008 + w() * .010; fu.push(schlauch([[cos(a) * r, max(.002, y), sin(a) * r], [cos(a) * r + cos(b) * l * .5, max(.003, y + .004), sin(a) * r + sin(b) * l * .5], [cos(a) * r + cos(b + .8) * l, max(.002, y), sin(a) * r + sin(b + .8) * l]], .00035, 7, 3)); }
  const mg = kugel(.0125, 14, 10), maus = G(M(mg, stoff({ farbe: 0x7c8088, farbe2: 0x54585f, korn: 200, rau: 1, relief: 2, flaum: 1 })), kopien(strang([[0, 0, 0], [.001, .0035, 0], [.003, .006, .001], [.002, .0085, .003]], .00022, 4), stoff({ farbe: 0xc6c6ca, rau: 1, relief: 0, doppel: true }), streu(mg, 90, w).map(([p, n]) => [p, nach(n.add(V(w() - .5, w() - .5, w() - .5))), .6 + w() * .8]))); maus.position.set(.028, .0265, .024); maus.scale.set(1.15, .85, 1);
  const zotten = kopien(strang([[0, 0, 0], [.0012, .0030, 0], [.0034, .0044, .001], [.0058, .0030, .003]], .00022, 3), stoff({ farbe: 0xffffff, rau: 1, relief: 0, doppel: true }), streu(h, 400, w).filter(([p]) => p.y > .005).map(([p, n]) => [p, nach(n.add(V(w() - .5, w() - .5, w() - .5))), .6 + w() * .9, [0xb8bcc4, 0x8c9098, 0x70747c, 0xa49c98][floor(w() * 4)]]));
  const m2 = maus.clone(); m2.position.set(-.034, .0150, .026); m2.scale.set(.75, .58, .7); m2.rotation.y = 2;
  const n = 26, F = Array.from({ length: n }, () => [w() * TAU, .008 + w() * .045, w(), .0004 + w() * .0006]), fl = kopien(roh(new THREE.OctahedronGeometry(1, 0)), stoff({ farbe: 0xd8ccb8, rau: 1, relief: 0, leucht: .25, leuchtFarbe: 0xe8d0a8 }), F.map(() => [V(), 0, .0005])); fl.frustumCulled = false; const v = V(), q = new THREE.Quaternion(), s = V(), m4 = new THREE.Matrix4();
  const g = G(M(h, m), M(eins(fu), stoff({ farbe: 0xc6c4c4, rau: 1, relief: 0 })), maus, m2, zotten, fl); g.userData.tick = (z, dt, t) => { F.forEach(([a, r, t0, d], i) => { const k = (t0 + z * .05) % 1; v.set(cos(a + z * .15) * r, .025 + k * .075, sin(a + z * .15) * r); fl.setMatrixAt(i, m4.compose(v, q, s.setScalar(d * sin(PI * k) * 1.5 + 1e-6))); }); fl.instanceMatrix.needsUpdate = true; maus.rotation.y = .1 * sin(z * .8); }; g.userData.tick(0, 0, 0); return g;
}

// ---------- Kupfer ----------
function kessel(m, { griffholz = true, beul = 0, saat = 1, ohneDeckel } = {}) {
  const be = (p, n) => { if (!beul) return; const d = p.distanceTo(V(-.030, .036, .046)); p.addScaledVector(n, -beul * exp(-pow(d / .020, 2)) + beul * .12 * rn(p.x * 60, p.y * 60, p.z * 60)); };
  const topf = dreh([[0, .001], [.034, 0], [.038, .001], ...rund([[.041, .003], [.054, .016], [.0585, .034], [.053, .054], [.039, .070], [.030, .0755]], 18), [.0305, .078], [.0320, .0790], [.0318, .0812], [.0295, .0815]], 48);
  const deckel = dreh([[.0300, .0805], [.0312, .0820], [.0305, .0838], ...rund([[.028, .085], [.018, .091], [.007, .0935]], 8), [.0045, .0950], [.0042, .0975], ...rund([[.0055, .0990], [.0086, .1025], [.0060, .1065], [0, .1075]], 7)], 28);
  const tuelle = schlauch([[.046, .026, 0], [.061, .034, 0], [.067, .052, 0], [.070, .068, 0], [.080, .079, 0]], t => .0125 - .0068 * pow(t, .7) + .0010 * stufe(.93, 1, t), 16, 13), niet = [];
  for (const s of [-1, 1]) { niet.push(schlauch([[s * .040, .064, 0], [s * .042, .072, 0], [s * .0425, .082, 0]], .0042, 6, 8, 1.6), T(kugel(.0026, 10, 6), s * .0452, .0715, .0035), T(kugel(.0026, 10, 6), s * .0452, .0715, -.0035)); }
  const buegel = schlauch([[-.0425, .078, 0], [-.044, .108, 0], [-.030, .134, 0], [0, .143, 0], [.030, .134, 0], [.044, .108, 0], [.0425, .078, 0]], .0028, 24, 7, 1.7);
  const g = verform(topf, be), k = M(eins(g, deckel, glatt(tuelle), ...niet, buegel), m), loch = M(T(new THREE.CircleGeometry(.0052, 16), .0803, .0793, 0, -PI / 2 + .0, 0, 0), stoff({ farbe: 0x100806, relief: 0 })); loch.rotation.z = 0; const l = [k, loch];
  if (griffholz) l.push(M(dreh(rund([[0, -.020], [.0050, -.0195], [.0062, -.012], [.0058, 0], [.0062, .012], [.0050, .0195], [0, .020]], 24), 16), holz({ farbe: 0x5a3418, farbe2: 0x2e180a, rau: .4 })).translateY(.1425).rotateZ(PI / 2));
  const gr = G(...l); gr.children.forEach(c => { c.position.x -= .009; }); return gr;
}
function kupfer() { const g = kessel(spiegel(stoff({ farbe: 0xc87048, farbe2: 0xa85232, korn: 55, menge: .4, weich: .8, rau: .22, metall: .72, relief: .20 }), 3.0)); g.rotation.y = -.25; return G(g); }
function braunkessel() { const g = kessel(spiegel(stoff({ farbe: 0x8a5030, farbe2: 0x3c2216, korn: 48, menge: .52, weich: .45, rau: .45, metall: .25, relief: .5 }), .55), { beul: .004 }); g.rotation.y = -.25; return G(g); }
function gruenkessel() { const m = haken(stoff({ farbe: 0x6fb89c, farbe2: 0x3d8a78, korn: 70, menge: .45, weich: .3, rau: .9, relief: 1.4 }), 'gk', '#include <normal_fragment_maps>', 'float gl=jf(vec3(vJ.x*130.,vJ.y*22.,vJ.z*130.)+7.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.86,.76),smoothstep(.55,.70,gl)*.75); float gb=jf(vJ*95.+20.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.075,.04),smoothstep(.56,.64,gb));'), g = kessel(m, { beul: .010 }); g.children[2].material = holz({ farbe: 0x6a5a48, farbe2: 0x352a20 }); g.rotation.y = -.25; return G(g); }
function malachit() {
  // dieselbe Kesselform, nur dass sie jetzt aus lauter gebänderten Malachitknollen besteht
  const w = wuerfel(61), pr = rund([[0, .001], [.032, 0], [.050, .012], [.0535, .032], [.048, .052], [.034, .068], [.018, .078], [0, .081]], 26), Z = [], bei = y => { for (let i = 1; i < pr.length; i++) if (pr[i][1] >= y && pr[i][0] > 0) { const [a, b] = pr[i - 1], [c, d] = pr[i]; return a + (c - a) * klemm((y - b) / (d - b || 1)); } return .01; };
  for (let i = 0; i < 25; i++) { const y = .008 + .062 * ((i * .618 + .1) % 1), a = i * 2.39996 + .5, r = bei(y); Z.push([sin(a) * r, y, cos(a) * r, .0125 + w() * .0085]); } Z.push([0, .083, 0, .013]);
  const k = verform(dreh(pr, 60), (p, n) => { let h = 0; for (const [x, y, z, R] of Z) { const d2 = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; h = max(h, sqrt(max(0, R * R - d2))); } p.addScaledVector(n, h * .66 - .004); p.y = max(0, p.y); });
  const wul = (P, d, s) => verform(schlauch(P, t => d * (1 + .28 * abs(sin(t * s))) , 26, 10), (p, n) => p.addScaledVector(n, .0008 * rn(p.x * 200, p.y * 200, p.z * 200)));
  const tu = wul([[.042, .028, 0], [.062, .038, 0], [.068, .056, 0], [.071, .068, 0]], .0086, 8), h1 = wul([[-.038, .066, 0], [-.044, .100, 0], [-.031, .127, 0], [-.006, .138, 0]], .0046, 11), h2 = wul([[.038, .066, 0], [.0435, .086, 0], [.0420, .101, 0]], .0046, 7);
  const Q = [...Z.map(([x, y, z, R]) => { const l = Math.hypot(x, z) || 1; return [x + x / l * R * .5, y + (y > .08 ? R * .5 : 0), z + z / l * R * .5]; }), [.071, .070, 0], [-.044, .100, .004], [-.006, .138, .003], [.042, .101, .003]];
  const code = `{ vec3 jz[${Q.length}]; ${Q.map((q, i) => `jz[${i}]=vec3(${q.map(v => v.toFixed(4))});`).join('')} float jd=1.; for(int i=0;i<${Q.length};i++) jd=min(jd,distance(vJ,jz[i])); jd+=.0020*jn(vJ*170.)+.0030*jn(vJ*60.); float jb=.5+.5*sin(jd*1050.), jc=.5+.5*sin(jd*390.+1.);
    diffuseColor.rgb=mix(vec3(.008,.095,.058),vec3(.12,.50,.31),smoothstep(.25,.85,jb*.6+jc*.4))*(.9+.2*jn(vJ*300.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.80,.60),smoothstep(.84,.97,jb*.5+jc*.5)); }`;
  const m = spiegel(haken(stoff({ farbe: 0xffffff, korn: 60, rau: .20, relief: .12 }), 'ma', '#include <normal_fragment_maps>', code), .7), g = M(eins(k, tu, h1, h2), m); g.position.x = -.009;
  const gr = G(g); gr.rotation.y = -.25; return G(gr);
}

// ---------- Brief ----------
const BB = .132, BH = .088;
const steht = (g, y = .003) => { const k = G(g); g.rotation.x = -.42; g.position.set(0, y, -.004); return k; };
function umschlag(m1, m2, klappe) { // Rückseite mit vier Laschen
  const sh = (l) => new THREE.Shape(l.map(q => new THREE.Vector2(...q))), ex = (s, d) => roh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .0004, bevelSize: .0004, bevelSegments: 2 })), b = BB / 2, h = BH;
  const kissen = verform(roh(new THREE.BoxGeometry(BB, BH, .003, 20, 14, 1)), p => { const k = (1 - pow(abs(p.x) / b, 4)) * (1 - pow(abs(p.y) / (h / 2), 4)); p.z *= .35 + .95 * k; p.y += h / 2; });
  const dr = (pts, z0, z1) => { const g = ex(sh(pts), .0004); return faerb(verformZ(g, p => z0 + z1 * (1 - abs(p.x) / b)), 0xffffff); };
  const schatten = (pts, z0, z1, v) => faerb(dr(pts.map(([x, y]) => [x * 1.0, y - v]), z0, z1), 0x8a7455);
  const l = [kissen, dr([[-b, .001], [-.004, h * .5], [-b, h - .001]], .0010, .0014), dr([[b, .001], [b, h - .001], [.004, h * .5]], .0010, .0014), dr([[-b + .001, 0], [b - .001, 0], [.004, h * .56], [-.004, h * .56]], .0016, .0018)]; l.splice(3, 0, schatten([[-b + .003, .002], [b - .003, .002], [.004, h * .56], [-.004, h * .56]], .0013, .0017, -.0016)); if (klappe === 'zu') l.push(schatten([[-b + .003, h], [-.006, h * .40], [.006, h * .40], [b - .003, h]], .0021, .0021, .0018), dr([[-b + .001, h], [-.006, h * .40], [.006, h * .40], [b - .001, h]], .0027, .0024)); return eins(l);
}
function verformZ(g, fz) { const p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); p.setZ(i, v.z + fz(v)); } g.computeVertexNormals(); return g; }
function siegel(motiv, r = .0125) { const s = verform(dreh(rund([[0, 0], [r * .95, .0002], [r * 1.12, .0014], [r * 1.05, .0032], [r * .86, .0034], [r * .80, .0022], [r * .4, .0022], [0, .0022]], 26), 36), p => { const a = Math.atan2(p.x, p.z), q = 1 + (.05 * sin(a * 3 + 1) + .04 * sin(a * 5)) * stufe(r * .85, r * 1.1, Math.hypot(p.x, p.z)); p.x *= q; p.z *= q; }); T(s, 0, 0, 0, PI / 2, 0, 0); const l = [s];
  if (motiv === 'herz') { const h = new THREE.Shape(), k = r * .046; h.moveTo(0, -9 * k); h.bezierCurveTo(-14 * k, 1 * k, -8 * k, 11 * k, 0, 4 * k); h.bezierCurveTo(8 * k, 11 * k, 14 * k, 1 * k, 0, -9 * k); l.push(roh(new THREE.ExtrudeGeometry(h, { depth: .0012, bevelEnabled: true, bevelThickness: .0006, bevelSize: .0005, bevelSegments: 2, curveSegments: 8 })).translate(0, 0, .0022)); }
  else { l.push(T(new THREE.CylinderGeometry(r * .24, r * .27, .0020, 16), 0, r * .16, .0031, PI / 2), roh(new THREE.ExtrudeGeometry(new THREE.Shape([[-.13, 0], [.13, 0], [.24, -.5], [-.24, -.5]].map(q => new THREE.Vector2(q[0] * r, q[1] * r))), { depth: .0020, bevelEnabled: false })).translate(0, 0, .0021)); } return eins(l); }
const WACHS = { farbe: 0xb01c20, farbe2: 0x780e14, korn: 60, menge: .4, rau: .30, relief: .3 };
function brief() {
  const p = stoff({ farbe: 0xfbf4e6, farbe2: 0xeee2cb, korn: 260, menge: .42, rau: .88, relief: .15, eckfarben: true }), u = M(umschlag(0, 0, 'zu'), p), s = M(siegel('schloss', .0145), stoff(WACHS)); s.position.set(0, BH * .43, .0054); return steht(G(u, s));
}
function altbrief() {
  const w = wuerfel(67), p = stoff({ farbe: 0xe2c68e, farbe2: 0xb88c50, korn: 85, menge: .32, weich: .6, rau: .92, relief: .3, doppel: true, eckfarben: true }), u = M(umschlag(0, 0, 'offen'), p), b = BB / 2;
  // offene Klappe, nach oben gebogen
  const kl = new THREE.BufferGeometry(), P = [], I = [], n = 8, m = 10; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n, x = (j / m * 2 - 1) * ((b - .001) * (1 - t) + .006 * t); P.push(x, BH + t * .047, -.0008 - t * t * .016 + .0012 * sin(x * 60 + t * 4)); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j; I.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } kl.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); kl.setIndex(I); kl.computeVertexNormals(); faerb(kl, 0xffffff);
  const t = leinwand(384, 256, (x, B, H) => { x.fillStyle = '#ecd6a4'; x.fillRect(0, 0, B, H); flecken(x, B, H, w, 14, 'rgba(150,96,36,.28)'); x.fillStyle = '#6b1f28'; x.font = 'italic 700 34px "Snell Roundhand","Segoe Script",Georgia,serif'; x.fillText('Liebste,', 34, 52); for (let i = 0; i < 5; i++) schrift(x, 34, 88 + i * 30, 300 - (i % 2) * 40, 17, w, '#5a3428', 2.4); x.fillStyle = '#a8283a'; x.save(); x.translate(330, 44); x.scale(1.5, 1.5); x.beginPath(); x.moveTo(0, 12); x.bezierCurveTo(-18, -2, -10, -15, 0, -5); x.bezierCurveTo(10, -15, 18, -2, 0, 12); x.fill(); x.restore(); });
  const bg = new THREE.PlaneGeometry(.112, .075, 16, 10); const q = bg.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setZ(i, .0010 * sin(x * 70 + 1) + .010 * pow(max(0, y / .0375), 3)); } bg.computeVertexNormals(); const bl = M(bg, new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: THREE.DoubleSide })); bl.position.set(.003, .085, .0006); bl.rotation.z = -.07;
  const s = M(siegel('herz'), stoff({ ...WACHS, farbe: 0x8e2420, farbe2: 0x5a1210 })); s.position.set(0, BH + .040, -.0110); s.rotation.x = -.45; const g = steht(G(u, M(kl, p), bl, s));
  // gepresste Rose vor dem Umschlag
  const r = [faerb(schlauch([[.030, .0018, .052], [.006, .0022, .056], [-.016, .0025, .052]], .0011, 12, 5), 0x6a6034)]; for (let i = 0; i < 9; i++) { const a = i * 2.4, k = .0035 + i * .0007; r.push(T(blatt(.0085 + i * .0004, .0105, { n: 4, m: 4, bieg: 1.0 - i * .02, start: .15 + i * .09, rinne: .7, a: 0x7a2430, h: 0xa84850, form: t => pow(sin(PI * pow(min(1, t * .9 + .08), .6)), .5) }), -.021 + cos(a) * k * .3, .0030, .051 + sin(a) * k * .3, 0, a, 0)); } r.push(T(blatt(.016, .009, { n: 5, m: 2, bieg: .3, start: 1.2, a: 0x6e6a38, h: 0x9a8a50 }), .008, .002, .0555, 0, 2.6, 0), T(blatt(.014, .008, { n: 5, m: 2, bieg: .3, start: 1.2, a: 0x6e6a38, h: 0x9a8a50 }), .014, .002, .055, 0, .6, 0)); return G(g, M(eins(r), bunt({ doppel: true, rau: .9 })));
}
function urkunde() {
  const w = wuerfel(71), B = .104, H = .118, t = leinwand(416, 472, (x, b, h) => { x.fillStyle = '#e3c88e'; x.fillRect(0, 0, b, h); flecken(x, b, h, w, 26, 'rgba(128,80,28,.26)'); x.strokeStyle = '#8a5a1c'; x.lineWidth = 3; x.strokeRect(26, 40, b - 52, h - 80); x.lineWidth = 1; x.strokeRect(33, 47, b - 66, h - 94); x.fillStyle = '#7a1c22'; x.fillRect(48, 66, 78, 86); x.strokeStyle = '#d8a83c'; x.lineWidth = 4; x.strokeRect(53, 71, 68, 76); x.fillStyle = '#f0c65a'; x.font = '700 72px Georgia,serif'; x.textAlign = 'center'; x.fillText('L', 87, 134); for (let i = 0; i < 3; i++) schrift(x, 142, 92 + i * 27, 226, 16, w, '#4a2a1c', 2.6); for (let i = 0; i < 6; i++) schrift(x, 50, 184 + i * 30, 316 - (i === 5 ? 120 : (i % 2) * 24), 16, w, '#4a2a1c', 2.6); x.fillStyle = '#8a2630'; x.save(); x.translate(286, 360); x.scale(1.7, 1.7); x.beginPath(); x.moveTo(0, 12); x.bezierCurveTo(-18, -2, -10, -15, 0, -5); x.bezierCurveTo(10, -15, 18, -2, 0, 12); x.fill(); x.restore(); });
  // Pergament: unten und oben eingerollt, Ränder ausgefranst
  const g = new THREE.PlaneGeometry(B, H, 20, 44), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i); const v = y / (H / 2), rand = abs(x) > B / 2 - 1e-4; if (rand) x -= Math.sign(x) * (.0012 + .0016 * abs(rn(y * 160, x * 50, 2))); const L = H / 2 * .78, s = Math.sign(y), o = abs(y) - L; let Y = y, Z = .0016 * sin(x * 60) + .0010 * rn(x * 60, y * 60, 1); if (o > 0) { const R = .0062, a = o / R * 1.35; Y = s * (L + sin(a) * R); Z += R * (1 - cos(a)); } p.setXYZ(i, x, Y, Z); } g.computeVertexNormals();
  const bl = M(g, new THREE.MeshStandardMaterial({ map: t, roughness: .92, side: THREE.DoubleSide })); bl.position.set(0, .0615, .007);
  // Pult aus dunklem Holz mit Messingschild
  const eb = (b, h, d, x, y, z) => T(roh(new THREE.ExtrudeGeometry(new THREE.Shape([[-b / 2, -h / 2], [b / 2, -h / 2], [b / 2, h / 2], [-b / 2, h / 2]].map(q => new THREE.Vector2(...q))), { depth: d, bevelEnabled: true, bevelThickness: .0010, bevelSize: .0010, bevelSegments: 2 })), x, y, z), pult = M(eins(eb(.112, .106, .003, 0, .0615, -.001), eb(.116, .005, .014, 0, .008, 0)), holz({ farbe: 0x5a2e18, farbe2: 0x2c140a, rau: .4 })), hal = G(pult, bl); hal.rotation.x = -.30; hal.position.set(0, .012, -.020);
  const mess = spiegel(stoff({ farbe: 0xe0b04a, farbe2: 0xb8842c, korn: 90, rau: .3, metall: .3, relief: .2 }), 1.2), so = M(eb(.128, .062, .009, 0, 0, 0), pult.material); so.rotation.x = -PI / 2; so.position.set(0, .001, .008);
  const po = []; for (const s of [-1, 1]) po.push(dreh([[0, .010], [.0072, .010], [.0072, .0118], [.003, .0132], [.0017, .016], [.0017, .036], [.0030, .037], [.0030, .0385], ...rund([[.0022, .039], [.0040, .0425], [.0022, .0460], [0, .0465]], 8)], 18).translate(s * .054, 0, .032)); po.push(eb(.040, .0072, .0008, 0, .0060, .0405)); const posten = M(eins(po), mess), kord = M(schlauch([[-.054, .0372, .032], [-.036, .0255, .0335], [0, .0195, .034], [.036, .0255, .0335], [.054, .0372, .032]], t => .0021 * (1 + .10 * sin(t * 150)), 90, 7), stoff({ farbe: 0xa8182a, farbe2: 0x6c0c1a, korn: 300, rau: .8, relief: .6, flaum: .5 }));
  return G(so, hal, posten, kord);
}

export const BAUER = {
  milch, dickmilch, frischkaese, lakenkaese, hartkaese, uraltkaese, steinkaese, blaukaese, wanderkaese, saft, most, jungwein, wein, grosswein, essig, weinstein,
  kartoffel, keimkartoffel, schrumpel, kraut, ei, solei, faulei, windei, jahrei, steinei, fossilei, kueken, huhnvolk, wurzelstock, rhabarber, altrhabarber, kohl, sauerkraut, faulkohl,
  salz, honig, zuckerhonig, staub, kupfer, braunkessel, gruenkessel, malachit, brief, altbrief, urkunde,
};
