// Die Stadt am Grund: ein winziges Volk, für das die Zeit rast. Alles aus Code, alle Bewegung im Shader.
// Ein Hügel mit einer Spiralstraße, darauf Bauten als Instanzen; jeder Bau hat Zufallszahlen und lebt danach sein eigenes Leben.
import * as THREE from 'three';
import { HOEHE, TIEFSTE } from './geo.js';
import { WELT } from './bau.js';
import { wuerfel } from './stoff.js';
import { baueDing, raeumeWeg } from './tablett.js';

export const STILE = ['huette', 'kaese', 'turm', 'kristall', 'garten', 'flasche', 'zelt', 'kuppel', 'laterne'];
const Y0 = HOEHE[TIEFSTE], RA = 2.2, NT = 7, KANTE = 0.45, MITTE = 0.45, STEIL = 0.74, PI = Math.PI, V = THREE.Vector3;
const sanft = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gz = x => `(${x.toFixed(3)})`; // Zahl für den Shader, immer in Klammern (sonst wird aus a-(-1) ein a--1)

// Hügelform 0..1: eine Rampe, die sich in sieben Windungen hochschraubt. Dieselbe Formel steht im Shader.
export function hang(x, z) {
  const r = Math.hypot(x, z); if (r < MITTE) return 1; let w = Math.atan2(z, x) / (2 * PI); if (w < 0) w += 1;
  const t = (1 - r / RA) * NT + w, f = t - Math.floor(t); return Math.max(0, (Math.floor(t) + Math.max(0, (f - STEIL) / (1 - STEIL)) - w) / NT);
}
const HANG = /* glsl */`
float hang(vec2 p){ float r=length(p); if(r<${gz(MITTE)}) return 1.; float w=atan(p.y,p.x)*.15915494; if(w<0.) w+=1.;
  float t=(1.-r/${gz(RA)})*${gz(NT)}+w; float f=fract(t); return max(0.,(floor(t)+max(0.,(f-${gz(STEIL)})/${gz(1 - STEIL)})-w)/${gz(NT)}); }`;

// ───────── Lichtstimmung, für alle Shader gleich ─────────
const LICHT = /* glsl */`
uniform vec3 uL1,uL2,uDunst,uHimmel,uNeb,uOrt; uniform float uDichte,uT,uHelle,uStoss,uFern;
float hs(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
// n: Normale, p: Weltort, h: Höhe über dem Boden in Metern
vec3 beleuchte(vec3 n, vec3 p, float h){
  vec3 l=uL1*exp(-h*15.)*(.75-.35*n.y)*uHelle;                      // Straßenlicht von unten
  vec3 m=vec3(0.,${gz(Y0 + 1.75)},0.)-p; float d=dot(m,m); l+=uL1*uHelle*.55*max(0.,dot(n,m)/sqrt(d+.001)*.8+.2)/(.55+d);  // Schein aus der Mitte
  l+=uHimmel*max(0.,n.y*.7+.3);                                     // kaltes Licht aus dem Schacht
  vec3 k=cameraPosition-p; float e=dot(k,k); l+=vec3(1.,.60,.30)*.85*max(0.,dot(n,k)/sqrt(e+.001))/(.7+e);  // die Kerze des Spielers
  return l; }
float stossring(vec3 p){ if(uStoss>4.) return 0.; float d=length(p-uOrt); float a=(d-uStoss*2.1)/.16; return exp(-a*a)*exp(-uStoss*.55); }
vec3 dunst(vec3 c, vec3 p){ float d=length(p-cameraPosition); float t=max(0.,d-uFern); float h=clamp((p.y-${gz(Y0 + 0.3)})/2.2,0.,1.);
  c=mix(c,uDunst,(1.-exp(-t*.55))*(1.-.72*h)); float f=1.-exp(-d*d*uDichte*uDichte); return mix(c,uNeb,f*.8); }`;

// ───────── Baukasten: Drehkörper aus wenigen Flächen ─────────
// Ein Punkt hat y = yb·Breite + yh·Höhe, so bleiben Dächer in Form, wenn der Bau wächst.
class Form {
  constructor() { this.p = []; this.n = []; this.f = []; }
  tri(a, b, c, teil, ua, ub, uc, br) { // a,b,c: [x,yb,z,yh]
    const y = q => q[1] + q[3] * 2.2; const e = [b[0] - a[0], y(b) - y(a), b[2] - a[2]], g = [c[0] - a[0], y(c) - y(a), c[2] - a[2]]; let n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; const l = Math.hypot(...n); if (l < 1e-9) return; n = n.map(x => x / l);
    for (const [q, u] of [[a, ua], [b, ub], [c, uc]]) { this.p.push(q[0], q[1], q[2]); this.n.push(...n); this.f.push(u, br, q[3], teil); } }
  vier(a, b, c, d, teil, br = 0, u0 = 0, u1 = 1) { this.tri(a, b, c, teil, u0, u1, u1, br); this.tri(a, c, d, teil, u0, u1, u0, br); }
  // ringe: [r, yb, yh]; teil: Zahl oder je Band
  dreh(n, ringe, teil, { x = 0, z = 0, ph = 0, sx = 1, sz = 1, rund = false, kx = 0, kz = 0, bis = n, k = 1, y = 0 } = {}) {
    const q = (i, a) => { const [r, yb, yh] = ringe[i], h = (yb + yh * 2.2) * k; return [x + Math.cos(a) * r * k * sx + kx * h, y + yb * k, z + Math.sin(a) * r * k * sz + kz * h, yh * k]; };
    for (let i = 0; i < ringe.length - 1; i++) for (let j = 0; j < bis; j++) { const a0 = ph + j / n * 2 * PI, a1 = ph + (j + 1) / n * 2 * PI, t = Array.isArray(teil) ? teil[i] : teil; const r = Math.max(ringe[i][0], ringe[i + 1][0]) * k; const br = rund ? 2 * PI * r : 2 * r * Math.sin(PI / n) * (n === 4 ? Math.max(sx, sz) : 1);
      this.vier(q(i, a1), q(i, a0), q(i + 1, a0), q(i + 1, a1), t, br, rund ? (j + 1) / n : 1, rund ? j / n : 0); }
    return this; }
  kasten(x, z, bx, bz, u, o, teil, deckel = teil) { this.dreh(4, [[.7071, ...u], [.7071, ...o]], teil, { x, z, ph: PI / 4, sx: bx, sz: bz }); return this.dreh(4, [[.7071, ...o], [0, ...o]], deckel, { x, z, ph: PI / 4, sx: bx, sz: bz }); }
  fahne(x, z, yb, yh, l = .5, h = .26) { const a = [x, yb, z, yh], b = [x, yb + h, z, yh], c = [x + l, yb + h * .5, z, yh]; this.tri(a, c, b, 5, 0, 1, 0, .01); this.tri(a, b, c, 5, 0, 0, 1, .01); return this; }
  geo() { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aForm', new THREE.Float32BufferAttribute(this.f, 4)); return g; }
}
// Teile: 0 Wand mit Fenstern, 1 Dach, 2 Holz/Stein dunkel, 3 leuchtet, 4 Laub, 5 Fahne (flattert), 5.2 Zeltstoff mit Streifen, 5.4 bunt, 6 Papier (leuchtet durch), 7 Metall
const kreis = (n, ph = 0) => Array.from({ length: n }, (_, k) => { const a = ph + k / n * 2 * PI; return [Math.cos(a), Math.sin(a)]; });
const F = {
  huette: {
    haus: () => new Form().dreh(7, [[.46, 0, 0], [.42, 0, 1]], 0, { rund: true }).dreh(7, [[.74, -.16, 1], [.34, .28, 1], [0, .72, 1]], 1),
    turm: () => { const f = new Form().dreh(7, [[.44, 0, 0], [.36, 0, .55]], 0, { rund: true }).dreh(7, [[.68, -.1, .55], [.34, .2, .55]], 1).dreh(7, [[.34, .1, .55], [.30, 0, .95]], 0, { rund: true }).dreh(7, [[.62, -.12, .95], [.26, .4, .95], [0, .95, .95]], 1).fahne(0, 0, .92, .95, .42, .2); kreis(4).forEach(([c, s], k) => f.kasten(c * .62, s * .62, .06, .06, [0, 0], [.5 + k * .1, 0], 2)); return f; },
    zier: () => { const f = new Form().dreh(6, [[.30, 0, 0], [.22, .55, 0], [.12, .95, 0], [0, 1.5, 0]], 3); for (const [c, s] of kreis(7)) f.kasten(c * .52, s * .52, .16, .16, [0, 0], [.2, 0], 2); return f; },
  },
  kaese: {
    haus: () => { const f = new Form().dreh(9, [[.5, 0, 0], [.53, 0, .88], [.44, .05, 1], [0, .06, 1]], [0, 1, 1], { rund: true, bis: 7 }); for (const [a, s] of [[0, 1], [7 / 9 * 2 * PI, -1]]) { const c = Math.cos(a) * .5, d = Math.sin(a) * .5, p = [0, 0, 0, 0], q = [c, 0, d, 0], r = [c, .02, d, .92], t = [0, .05, 0, 1]; if (s > 0) f.vier(q, p, t, r, 0, .5); else f.vier(p, q, r, t, 0, .5); } return f; },
    turm: () => { const f = new Form(); let u = 0; const r = [.62, .5, .42, .3], o = [0, .10, -.07, .05]; for (let k = 0; k < 4; k++) { const h = [.34, .27, .22, .17][k]; f.dreh(9, [[r[k], .03, u], [r[k], -.03, u + h * .9], [r[k] * .86, 0, u + h], [0, .02, u + h]], [0, 1, 1], { rund: true, x: o[k], z: -o[(k + 1) % 4], ph: k }); u += h; } return f.dreh(4, [[.14, 0, 1], [0, .5, 1]], 5.4, { x: .05 }); },
    zier: () => { const f = new Form(), a = [-.6, 0, 0, 0], b = [.5, 0, -.34, 0], c = [.5, 0, .34, 0], h = q => [q[0], .52, q[2], 0]; f.vier(c, b, h(b), h(c), 1, .5); f.vier(b, a, h(a), h(b), 0, 1.1); f.vier(a, c, h(c), h(a), 0, 1.1); f.tri(h(a), h(c), h(b), 1, 0, 1, 1, .5); return f.kasten(.1, 0, .035, .035, [.5, 0], [1.2, 0], 2).fahne(.1, 0, .92, 0, .4, .26); },
  },
  turm: {
    haus: () => new Form().dreh(4, [[.62, 0, 0], [.60, 0, 1]], 0, { ph: PI / 4 }).dreh(4, [[.78, -.05, 1], [.30, .62, 1], [0, .86, 1]], 1, { ph: PI / 4, sz: .9 }).kasten(.24, .1, .12, .12, [.2, 1], [.78, 1], 2),
    turm: () => { const f = new Form().dreh(8, [[.46, 0, 0], [.36, 0, .88], [.50, .10, .90], [.50, 0, .985], [.2, 0, .985]], [0, 2, 0, 2]); for (const [c, s] of kreis(6)) f.kasten(c * .44, s * .44, .15, .15, [0, .985], [.15, .985], 2); return f.dreh(8, [[.30, 0, .985], [.28, .30, .985]], 0).dreh(8, [[.37, .28, .985], [.12, .95, .985], [0, 1.6, .985]], 1).fahne(0, 0, 1.5, .985, .45, .22); },
    zier: () => { const f = new Form().kasten(0, 0, 1.5, .2, [0, 0], [.55, 0], 0, 2); for (let k = 0; k < 5; k++) f.kasten(-.66 + k * .33, 0, .15, .22, [.55, 0], [.72, 0], 2); return f; },
  },
  kristall: {
    haus: () => new Form().dreh(5, [[.26, 0, 0], [.40, 0, .62], [0, .1, 1.15]], 0, { kx: .05 }).dreh(5, [[.2, 0, 0], [.26, 0, .6], [0, .1, 1.1]], 0, { x: .3, z: .12, k: .62, kx: .22, kz: .08 }).dreh(4, [[.2, 0, 0], [.24, 0, .6], [0, .1, 1.1]], 0, { x: -.2, z: .26, k: .5, kx: -.2, kz: .2 }),
    turm: () => { const f = new Form().dreh(6, [[.30, 0, 0], [.40, 0, .70], [.27, 0, .82], [0, .1, 1.08]], 0); kreis(5, .4).forEach(([c, s], k) => f.dreh(5, [[.30, 0, 0], [.42, 0, .68], [0, .1, 1.05]], 0, { x: c * .32, z: s * .32, k: .36 + .11 * ((k * 7) % 4), kx: c * .16, kz: s * .16 })); return f; },
    zier: () => new Form().dreh(4, [[0, -.85, 0], [.42, 0, 0], [0, .85, 0]], 0).dreh(3, [[0, -.4, 0], [.18, 0, 0], [0, .4, 0]], 3, { x: .62, y: .35 }),
  },
  garten: {
    haus: () => new Form().dreh(5, [[.42, 0, 0], [.26, 0, 1]], 0, { rund: true }).dreh(6, [[.34, -.14, 1], [.74, .16, 1], [.52, .56, 1], [0, .80, 1]], 4),
    turm: () => { const f = new Form().dreh(7, [[.44, 0, 0], [.24, 0, .35], [.20, 0, .95]], 0, { rund: true }); for (const [h, r, x, z] of [[.34, .74, .12, .05], [.60, .60, -.12, .08], [.80, .46, .06, -.1]]) f.dreh(7, [[.1, -.10, h], [r, 0, h], [r * .82, .20, h], [.1, .24, h]], [2, 4, 4], { x, z }); f.dreh(7, [[.2, -.1, .95], [.60, .16, .95], [.42, .56, .95], [0, .76, .95]], 4); for (const [x, z, h] of [[.6, .2, .34], [-.5, .3, .6], [.35, -.35, .8]]) f.dreh(4, [[0, -.24, h], [.07, -.14, h], [0, -.04, h]], 3, { x, z }); return f; },
    zier: () => new Form().dreh(4, [[.09, 0, 0], [.05, .7, 0]], 2).dreh(6, [[.2, .5, 0], [.52, .85, 0], [.36, 1.2, 0], [0, 1.4, 0]], 5.4).dreh(5, [[.3, 0, 0], [.34, .18, 0], [0, .34, 0]], 4, { x: .5, z: .2 }),
  },
  flasche: {
    haus: () => new Form().dreh(6, [[.40, 0, 0], [.42, 0, .58], [.15, .12, .74], [.13, 0, .97]], [0, 1, 1], { rund: true }).dreh(5, [[.19, 0, .95], [0, .16, 1]], 2),
    turm: () => new Form().dreh(9, [[.44, .02, 0], [.44, 0, .20]], 0, { rund: true }).dreh(9, [[.455, 0, .20], [.455, 0, .40]], 5.4, { rund: true }).dreh(9, [[.44, 0, .40], [.43, 0, .60], [.30, .16, .68], [.15, .24, .74], [.13, 0, .97]], [0, 1, 1, 0], { rund: true }).dreh(9, [[.19, 0, .955], [.19, .08, .97], [.13, .1, .97]], 7).dreh(7, [[.12, .1, .97], [.15, .34, .97], [0, .36, .97]], 2).fahne(0, 0, .36, .97, .4, .2),
    zier: () => { const f = new Form(); for (const s of [-1, 1]) f.kasten(s, 0, .05, .05, [0, 0], [1.25, 0], 2); for (let k = 0; k < 9; k++) { const x = -1 + (k + .5) / 9 * 2, y = 1.2 - .5 * (1 - x * x); f.dreh(4, [[0, y - .1, 0], [.075, y, 0], [0, y + .1, 0]], 3, { x }); } return f; },
  },
  zelt: {
    haus: () => new Form().dreh(8, [[.50, 0, 0], [.52, 0, .5]], 5.2).dreh(8, [[.62, -.05, .5], [.22, .26, .75], [0, .55, 1]], 5.2).fahne(0, 0, .5, 1, .36, .2),
    turm: () => { const f = new Form().dreh(10, [[.60, 0, 0], [.60, 0, .24]], 5.2).dreh(10, [[.74, -.06, .24], [.36, .1, .42]], 5.2).dreh(10, [[.34, 0, .40], [.34, 0, .56]], 5.2).dreh(10, [[.46, -.05, .56], [.16, .2, .74], [.03, .2, .95]], 5.2).kasten(0, 0, .04, .04, [.2, .9], [.75, 1], 2).fahne(0, 0, .45, 1, .62, .3); for (const [c, s] of kreis(4, .4)) f.kasten(c * .66, s * .66, .035, .035, [0, 0], [.1, .42], 2).fahne(c * .66, s * .66, -.1, .42, .34, .2); return f; },
    zier: () => { const f = new Form(), o = [0, .7, 0, 0], u = [0, -.8, 0, 0], l = [-.5, .15, .04, 0], r = [.5, .15, .04, 0]; f.tri(o, l, u, 5, 0, 1, 0, .02); f.tri(o, u, l, 5, 0, 0, 1, .02); f.tri(o, u, r, 5, 0, 0, 1, .02); f.tri(o, r, u, 5, 0, 1, 0, .02); for (let k = 0; k < 4; k++) f.fahne(-.1, 0, -1.15 - k * .32, 0, .26, .16); return f.dreh(3, [[.012, -9, 0], [.012, -.8, 0]], 2); },
  },
  kuppel: {
    haus: () => new Form().dreh(8, [[.48, 0, 0], [.46, 0, .72]], 0, { rund: true }).dreh(8, [[.54, 0, .72], [.42, .30, .72], [0, .52, .72]], 7).dreh(3, [[.08, 0, .72], [.07, .5, 1]], 2, { x: .36, z: .2 }),
    turm: () => { const f = new Form().dreh(9, [[.62, 0, 0], [.60, 0, .16]], 0, { rund: true }).dreh(9, [[.66, 0, .16], [.48, .30, .16], [.24, .44, .16]], 7).dreh(8, [[.24, .4, .14], [.17, 0, .93]], 0, { rund: true }).dreh(8, [[.25, 0, .92], [.25, .1, .98], [.17, .1, .98]], [7, 3]); for (const h of [.42, .66]) f.dreh(8, [[.24, -.03, h], [.24, .05, h], [.15, .06, h]], 7); return f.dreh(7, [[.16, 0, .1], [.11, 0, .56], [.15, .06, .56]], [2, 3], { x: .5, z: .25 }); },
    zier: () => { const f = new Form(), n = 10; for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + .5) / n * 2 * PI, c = (k + 1) / n * 2 * PI, p = (r, w) => [Math.cos(w) * r, Math.sin(w) * r, s * .07, 0]; const A = p(.16, a), D = p(.5, a), B = p(.5, b), E = p(.5, c), G = p(.64, (a + b) / 2 - .05), H = p(.64, (a + b) / 2 + .1), I = p(.16, c); const t = (x, y, z) => s > 0 ? f.tri(x, y, z, 7, 0, 0, 0, .1) : f.tri(x, z, y, 7, 0, 0, 0, .1); t(A, D, B); t(A, B, I); t(I, B, E); t(D, G, H); t(D, H, B); } return f.dreh(6, [[.12, -.06, 0], [0, .1, 0]], 3); },
  },
  laterne: {
    haus: () => new Form().dreh(6, [[.26, 0, 0], [.48, 0, .38], [.46, 0, .66], [.28, 0, .92]], 6, { rund: true }).dreh(6, [[.46, -.03, .9], [0, .28, 1]], 2),
    turm: () => { const f = new Form(); let u = 0; for (let k = 0; k < 4; k++) { const r = .46 - k * .085, h = .25 - k * .012; f.dreh(6, [[r * .74, 0, u], [r, 0, u + h * .45], [r * .72, 0, u + h * .82]], 6, { rund: true }); f.dreh(6, [[r * 1.5, .02, u + h * .84], [r * .95, 0, u + h * .86], [r * .5, .1, u + h]], 2); u += h; } return f.dreh(4, [[.05, 0, .9], [.07, .3, .92], [0, .8, .95]], 3); },
    zier: () => new Form().dreh(6, [[.16, -.42, 0], [.40, -.12, 0], [.38, .2, 0], [.18, .45, 0]], 6, { rund: true }).dreh(6, [[.24, .43, 0], [0, .58, 0]], 2).dreh(3, [[.03, -.85, 0], [.03, -.42, 0]], 3),
  },
};
function bogenForm() { // Aquädukt: drei Bögen, oben eine Lampenkette
  const f = new Form(), n = 3, m = 5, d = .045, pf = .055, s = 1 / n;
  for (let b = 0; b < n; b++) { const x0 = -.5 + b / n; const kurve = k => { const t = k / m, q = Math.max(0, Math.sin(t * PI)); return [x0 + pf + (s - 2 * pf) * t, -(1 - Math.pow(q, .6)) * .12 - .03]; };
    for (const z of [-d, d]) { const q = (x, yb, yh) => [x, yb, z, yh], vi = (a, b2, c, e) => z > 0 ? f.vier(a, b2, c, e, 2, .1) : f.vier(b2, a, e, c, 2, .1);
      for (const x of [x0, x0 + s - pf]) vi(q(x, -.2, 0), q(x + pf, -.2, 0), q(x + pf, .02, 1), q(x, .02, 1));
      for (let k = 0; k < m; k++) { const a = kurve(k), c = kurve(k + 1); vi(q(a[0], a[1], .97), q(c[0], c[1], .97), q(c[0], .02, 1), q(a[0], .02, 1)); } }
    for (let k = 0; k < m; k++) { const a = kurve(k), c = kurve(k + 1); f.vier([a[0], a[1], -d, .97], [c[0], c[1], -d, .97], [c[0], c[1], d, .97], [a[0], a[1], d, .97], 2, .1); } }
  f.vier([-.5, .02, d, 1], [.5, .02, d, 1], [.5, .02, -d, 1], [-.5, .02, -d, 1], 2, .1);
  for (const z of [-d, d]) for (let k = 0; k < 7; k++) f.dreh(3, [[.012, .02, 1], [0, .065, 1]], 3, { x: -.45 + k * .15, z });
  return f;
}

// ───────── Stile: Farben, Lichter, Fensterform, Bewegung ─────────
const C = h => new THREE.Color(h), L = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
// wand/dach je zwei Farben; l1 Hauptlicht, l2 Zweitlicht; fen: [Raster x, y, halbe Breite, halbe Höhe]; rund 0 eckig 1 rund 2 Spitzbogen; an: Anteil heller Fenster; zier: [Zahl, Größe, 0 steht 1 schwebt 2 dreht sich]
const S = {
  huette:   { wand: [0x8a5a3a, 0x5c3c28], dach: [0x7a5c30, 0x4a3820], holz: 0x2c1c12, bunt: 0xa84a24, laub: 0x4c5a24, metall: 0x8a6a3a, l1: L(1.5, .56, .13), l2: L(1.6, .30, .06), dunst: L(.050, .021, .008), fen: [.019, .024, .24, .30], rund: 1, an: .42, breit: 1.18, hoch: .62, turm: .42, schief: .10, wank: 0, rauch: .8, zier: [46, .046, 0], tuerme: .55 },
  kaese:    { wand: [0xe8b83a, 0xf2d06a], dach: [0xd07a1c, 0xb8481a], holz: 0x6a3c18, bunt: 0xc8321e, laub: 0x7a8a3c, metall: 0xd8a040, l1: L(1.5, .98, .22), l2: L(1.6, .62, .10), dunst: L(.075, .046, .009), fen: [.020, .019, .34, .34], rund: 1, an: .62, breit: 1.12, hoch: .72, turm: .74, schief: .05, wank: 0, rauch: .15, zier: [120, .085, 0], tuerme: .9 },
  turm:     { wand: [0x6c7480, 0x4c545e], dach: [0x2c3c52, 0x43303a], holz: 0x3a4048, bunt: 0xa82430, laub: 0x3a4a34, metall: 0x7a8088, l1: L(1.35, .95, .50), l2: L(1.4, .55, .20), dunst: L(.022, .032, .050), fen: [.013, .019, .20, .30], rund: 2, an: .55, breit: .92, hoch: 1.05, turm: 1.18, schief: .015, wank: 0, rauch: .45, zier: [100, .075, 0], tuerme: 1.2 },
  kristall: { wand: [0x6a58c8, 0x3a86c8], dach: [0x8a6ae0, 0x5ac0e0], holz: 0x2a2450, bunt: 0xd070e0, laub: 0x5080c0, metall: 0xa0a0e0, l1: L(.72, .62, 1.55), l2: L(1.35, .45, 1.35), dunst: L(.028, .022, .072), fen: [.022, .05, .1, .4], rund: 1, an: .5, breit: .95, hoch: 1.25, turm: 1.12, schief: .12, wank: 0, rauch: 0, zier: [90, .035, 1], tuerme: 1.1, glas: 1 },
  garten:   { wand: [0x5a3c22, 0x7a5a34], dach: [0x3c6a24, 0x5a8a2c], holz: 0x3a2616, bunt: 0xf08ab0, laub: 0x3f7f2a, metall: 0x8a8a4a, l1: L(1.25, 1.05, .34), l2: L(1.5, .55, .75), dunst: L(.020, .046, .016), fen: [.019, .024, .27, .27], rund: 1, an: .6, breit: 1.18, hoch: .78, turm: .82, schief: .10, wank: .05, rauch: 0, zier: [220, .062, 0], tuerme: 1 },
  flasche:  { wand: [0x3f6a3c, 0x6a1c2c], dach: [0x2c5636, 0x7a2030], holz: 0xb08a5a, bunt: 0xe0c490, laub: 0x4a5a2a, metall: 0xc89a40, l1: L(1.55, .24, .22), l2: L(1.5, .70, .22), dunst: L(.062, .009, .018), fen: [.017, .021, .27, .27], rund: 1, an: .62, breit: .92, hoch: 1.3, turm: .98, schief: .30, wank: .11, rauch: .1, zier: [90, .085, 0], tuerme: 1.1, glas: .35 },
  zelt:     { wand: [0xe0a040, 0xd85a30], dach: [0xd84a30, 0x2a7aa8], holz: 0x5a4028, bunt: 0xe0502c, laub: 0x5a7a3a, metall: 0xc8a050, l1: L(1.5, .72, .30), l2: L(.35, .95, 1.3), dunst: L(.058, .026, .024), fen: [.02, .02, .2, .2], rund: 1, an: .4, breit: 1.25, hoch: .95, turm: .72, schief: .06, wank: .025, rauch: .1, zier: [60, .055, 1], tuerme: .95, regenbogen: 1 },
  kuppel:   { wand: [0x5a4a44, 0x3e4448], dach: [0x9a6a3a, 0x4a7a72], holz: 0x3a2a24, bunt: 0xc87830, laub: 0x4a5a4a, metall: 0xb8783c, l1: L(1.5, .66, .16), l2: L(.42, 1.05, 1.1), dunst: L(.034, .028, .024), fen: [.018, .024, .30, .24], rund: 1, an: .66, breit: 1.2, hoch: .82, turm: 1.05, schief: .015, wank: 0, rauch: 1.6, zier: [70, .10, 2], tuerme: 1.05 },
  laterne:  { wand: [0x2c5a5a, 0x244a5c], dach: [0x142830, 0x1c2438], holz: 0x122228, bunt: 0x60e0c0, laub: 0x2a6a5a, metall: 0x4a8a8a, l1: L(.24, 1.30, .92), l2: L(.30, .80, 1.55), dunst: L(.006, .040, .044), fen: [.02, .02, .3, .3], rund: 1, an: .7, breit: 1.0, hoch: .92, turm: .95, schief: .05, wank: .03, rauch: 0, zier: [150, .042, 1], tuerme: 1 },
};
for (const s of Object.values(S)) { for (const k of ['wand', 'dach']) s[k] = s[k].map(C); for (const k of ['holz', 'bunt', 'laub', 'metall']) s[k] = C(s[k]); }

// ───────── Shader der Bauten ─────────
const BAU_VS = /* glsl */`
attribute vec4 aForm, aOrt, aMass, aZu; uniform float uT,uWelle,uAlt,uHuegel,uSchief,uWank,uBeweg; uniform vec2 uTakt; uniform vec4 uRaster;
varying vec3 vN,vP; varying vec4 vF,vZ; varying float vTeil;
void main(){
  float takt=uTakt.x+uTakt.y*aZu.x, L=uT*takt+aZu.y, ep=floor(L), p=L-ep; vec2 z=fract(aZu.zw+vec2(ep*.618,ep*.381));
  float auf=smoothstep(0.,.13,p), ab=smoothstep(.87,1.,p); float ges=.62+.38*smoothstep(.12,.55,p+.08*sin(p*40.)); // wächst in Schüben
  float w=aMass.x*(.82+.36*z.y), h=aMass.y*(.55+.9*z.x*z.x)*auf*(1.+.22*sin(auf*3.1416))*ges; float sink=ab*ab, kipp=ab*(z.y-.5)*.9; w*=smoothstep(0.,.05,p);
  float k=clamp((uWelle-aMass.w)/.75,0.,1.);
  if(uAlt>.5){ sink=max(sink,k*k); kipp+=k*(z.x-.5)*1.4; w*=1.-.35*k; } else { float q1=1.-(1.-k)*(1.-k)*(1.-k); h*=q1*(1.+.45*sin(q1*3.1416)); w*=smoothstep(0.,.25,k); }
  vec3 q=vec3(position.x*w, position.y*w+aForm.z*h, position.z*w*aMass.z); vec3 n=normal; float teil=floor(aForm.w+.01);
  float yb=max(0.,q.y);
  if(teil>4.5&&aForm.w<5.1) q.z+=sin(uT*9.+aZu.x*20.+aForm.x*2.)*.16*w*aForm.x; // Fahnen flattern
  if(uBeweg>1.5){ float a=uT*(aZu.x>.5?1.1:-1.1)*(.5+aZu.z); mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a)); q.xy=m*q.xy; n.xy=m*n.xy; q.y+=w*.38; }
  else if(uBeweg>.5){ float a=uT*(aZu.x-.5)*1.6; mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a)); q.xz=m*q.xz; n.xz=m*n.xz; q.y+=.16+aMass.y*(.4+z.x)+.03*sin(uT*1.7+aZu.z*30.); }
  float c=cos(aOrt.w), s=sin(aOrt.w); q=vec3(c*q.x-s*q.z,q.y,s*q.x+c*q.z); n=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);
  vec2 nei=(vec2(z.x,aZu.x)-.5)*uSchief*2.+vec2(cos(aZu.w*6.28),sin(aZu.w*6.28))*kipp+uWank*vec2(sin(uT*1.9+aZu.w*6.28),cos(uT*1.4+aZu.x*6.28)); q.xz+=nei*yb*(uSchief>.2?yb/(h+w*.3+.001):1.);
  q.y-=sink*(h+w*1.2+.03);
  vec3 P=vec3(aOrt.x,${gz(Y0 + KANTE - 0.004)}+aOrt.y*uHuegel,aOrt.z)+q;
  vP=P; vN=n; vTeil=aForm.w; vZ=vec4(z,aZu.x,1.-max(ab,uAlt*k)); vF=vec4(aForm.x*max(1.,floor(aForm.y*w/uRaster.x+.35)),yb,h,aForm.x);
  if(w<.0005||sink>.999) P=vec3(aOrt.x,${gz(Y0 - 1)},aOrt.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
const BAU_FS = /* glsl */`
varying vec3 vN,vP; varying vec4 vF,vZ; varying float vTeil; uniform vec4 uRaster; uniform vec3 uW1,uW2,uD1,uD2,uHolz,uBunt,uLaub,uMetall; uniform float uRund,uAn,uGlas,uRegen;
${LICHT}
vec3 regen(float x){ return .5+.5*cos(6.2832*(x+vec3(0.,.33,.67))); }
void main(){
  vec3 n=normalize(vN), k=normalize(cameraPosition-vP); float teil=floor(vTeil+.01), lebt=vZ.w; vec3 alb=vec3(.1), em=vec3(0.); float fr=1.-max(0.,dot(n,k)); fr*=fr;
  vec3 bunt=mix(uBunt,regen(vZ.x)*.75+.05,uRegen);
  if(teil<.5){ alb=mix(uW1,uW2,vZ.x)*(.72+.5*fract(vZ.y*7.3));
    vec2 q=vec2(vF.x,vF.y/uRaster.y), zi=floor(q), f=fract(q)-.5; vec2 gw=fwidth(q); float gr=max(gw.x,gw.y); vec2 d=abs(f)/uRaster.zw; float zf=hs(zi+floor(vZ.xy*97.)*3.1);
    float form=uRund<.5?max(d.x,d.y):uRund<1.5?length(d)/(.62+.7*zf):max(d.x,f.y>0.?length(d):d.y);
    float zeitf=hs(zi+floor(vZ.yx*89.)+floor(uT*.45+zf*9.)); float an=step(1.-uAn*(.35+.65*lebt),zeitf)*step(.55,q.y)*step(vF.y,vF.z*1.1+.004);
    float kante=max(.10,gr*1.6/min(uRaster.z,uRaster.w)); float fen=1.-smoothstep(1.-kante*.4,1.+kante,form); float mit=min(.45,uRaster.z*uRaster.w*2.6);
    float nah=1.-smoothstep(.42,.95,gr); fen=mix(mit,fen,nah); an=mix(uAn*.8,an,nah);
    vec3 fl=mix(uL1,uL2,step(.8,zf))*(1.1+1.5*zf); float stern=.85+.15*sin(uT*(5.+9.*zf)+zf*60.); em=fl*fen*an*stern*1.25*uHelle; alb*=1.-.75*fen*nah;
    alb*=.86+.14*step(.12,fract(vF.y*42.));
    if(uGlas>0.){ float inn=smoothstep(0.,1.,vF.y/(vF.z+.02)); vec3 g=mix(uL1,uL2,vZ.x); float puls=.7+.3*sin(uT*2.1+vZ.z*30.-vF.y*14.); em=mix(em, em*.5+g*(.10+.65*inn*inn*puls+.55*fr)*mix(alb*2.2,vec3(1.),.35)*uHelle, uGlas);
      float gl=max(0.,dot(reflect(-k,n),normalize(vec3(.3,1.,.2)))); gl*=gl; gl*=gl; gl*=gl; em+=uGlas*(vec3(1.)*gl*1.4+uL2*step(.985,hs(floor(vP.xz*190.)+floor(uT*5.)))*2.5); }
  } else if(teil<1.5){ alb=mix(uD1,uD2,vZ.y)*(.62+.38*step(.25,fract(vF.y*95.)))*(.75+.5*vZ.x); if(uGlas>0.) em=uL1*fr*.35*uHelle;
  } else if(teil<2.5) alb=uHolz*(.8+.4*vZ.x);
  else if(teil<3.5) em=mix(uL1,uL2,.35)*(2.6+.9*sin(uT*11.+vZ.z*40.)*sin(uT*7.3+vZ.x*20.))*lebt*uHelle;
  else if(teil<4.5){ float b=hs(floor(vP.xz*105.)+floor(vP.y*105.)*7.); alb=uLaub*(.35+.95*b)*mix(.8,1.35,vZ.x); if(b>.86) alb=mix(alb,uBunt,.85*step(.35,vZ.z)); em=uL1*.9*step(.985,b)*uHelle*step(.5,sin(uT*2.+b*900.)+.9); }
  else if(teil<5.5){ alb=bunt; if(vTeil>5.3) alb*=.45+.8*hs(floor(vP.xz*120.)+floor(vP.y*120.)*7.); else if(vTeil>5.1){ float st=step(.5,fract(vF.w*2.+.25)); alb=mix(vec3(.72,.62,.45),bunt,st); em=alb*uL1*(.16+.30*exp(-vF.y*9.))*uHelle*lebt*(.8+.2*sin(uT*4.+vZ.z*30.)); } else em=bunt*.05; }
  else if(teil<6.5){ float rp=.72+.28*smoothstep(.08,.22,abs(fract(vF.y*85.)-.5)); float mi=1.-abs(vF.y/(vF.z+.03)-.42)*1.25; vec3 g=mix(uL1,uL2,smoothstep(.45,.75,vZ.x)); alb=g*.3; em=g*rp*(.22+.95*max(0.,mi))*(1.-.45*fr)*lebt*uHelle*(.9+.18*sin(uT*3.+vZ.z*40.)); }
  else { alb=mix(uMetall,uD2,step(.6,vZ.x)); vec3 r=reflect(-k,n); float o=smoothstep(-.1,.9,r.y), sp=max(0.,dot(r,k)); sp*=sp*sp; em=alb*(uL1*.55*(1.-smoothstep(-.5,.25,r.y))*uHelle+vec3(.10,.13,.17)*o*o+vec3(1.,.7,.4)*.35*sp*sp); alb*=.6; }
  vec3 c=alb*beleuchte(n,vP,vF.y)+em; c+=(uL1*.6+alb)*fr*.05*uHelle; c+=uL1*stossring(vP)*(1.2+alb*3.);
  gl_FragColor=vec4(dunst(c,vP),1.); }`;

// ───────── Boden: Hügel, Straßen, Felssockel ─────────
const LAND_VS = /* glsl */`attribute float aHang; uniform float uHuegel; varying vec3 vP,vN;
void main(){ vec3 p=position; p.y+=aHang*uHuegel; vP=p; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const LAND_FS = /* glsl */`varying vec3 vP,vN; uniform sampler2D tF; uniform vec3 uW1,uLaub; uniform float uR,uGruen,uMenge;
${LICHT}
void main(){ vec3 n=normalize(vN); float r=length(vP.xz), a=atan(vP.z,vP.x), w=a*.15915494; if(w<0.) w+=1.;
  vec2 uv=n.y>.6?vP.xz*.9:vec2(a*2.2,vP.y*1.1); vec3 fe=texture2D(tF,uv).rgb; vec3 fk=texture2D(tF,uv*3.7+.3).rgb; vec3 alb=fe*(.45+1.1*fk.g); float h=vP.y-${gz(Y0 + KANTE)};
  float t=(1.-r/${gz(RA)})*${gz(NT)}+w, f=fract(t); float stadt=1.-smoothstep(uR-.12,uR+.06,r); vec3 em=vec3(0.); float lum=dot(fk,vec3(.33));
  n=normalize(n+(fk-.4)*.9*vec3(1.,.4,1.));
  if(r<2.195&&r>${gz(MITTE + 0.01)}){ float eb=step(.55,vN.y); alb=mix(alb,uW1*(.3+.5*lum),.45*stadt); alb=mix(alb,uLaub*(.3+1.2*lum),uGruen*eb*.8);
    float st=smoothstep(.012,.03,f)*(1.-smoothstep(.14,.17,f))*eb; float ax=a*r*26.; float zug=.55+.45*sin(ax*.35+uT*2.2)*sin(ax*.13-uT*1.3); // Straße: warmes Pflaster, auf dem Licht wandert
    float lq=fract(a*r*9.)-.5; float lam=exp(-22.*lq*lq); em+=uL1*st*stadt*(.20+.34*zug+.55*lam)*uHelle; alb*=1.+.6*st;
    float gasse=abs(fract(w*18.+floor(t)*.37)-.5); em+=uL1*(1.-smoothstep(.01,.035,gasse*r*.35))*eb*stadt*.28*uHelle; // Gassen
    em+=uL1*eb*(1.-st)*stadt*.075*(.4+1.2*fe.g)*uHelle;
    if(eb<.5){ vec2 q=vec2(a*r/.026,h/.026), c=floor(q), g=fract(q)-.5; float z=hs(c+3.); float gw=max(fwidth(q.x),fwidth(q.y)); float an=step(.80-.12*uMenge,z)*step(.3,hs(c+floor(uT*.4+z*7.))); em+=mix(uL1,uL2,step(.93,z))*an*stadt*mix(.25,1.-smoothstep(.18,.26,length(g*vec2(1.2,.9))),1.-smoothstep(.4,.9,gw))*1.6*uHelle; }
  } else if(vN.y<.7&&h<.02){ // Fels: einzelne Höhlenfenster am Sockel, Glut in den Ritzen
    vec2 q=vec2(a*2.45/.05,h/.042), c=floor(q), g=fract(q)-.5; float z=hs(c+11.); float an=step(.90-.10*uMenge,z)*step(-.36,h)*step(h,-.06); float gw=min(.5,fwidth(q.x)); float d=length((g-vec2(fract(z*7.)-.5,0.)*.3)*vec2(1.,.8)); float fen=1.-smoothstep(.13,.17+gw,d); em+=uL1*an*fen*1.9*uHelle*(.8+.2*sin(uT*6.+z*90.)); em+=uL1*an*exp(-d*7.)*.12; alb*=1.-an*fen*.8; alb*=.55+.6*smoothstep(-.45,0.,h); }
  else if(r<${gz(MITTE + 0.02)}){ em+=uL1*.10*uHelle*(.5+fk.g); }
  else { float x=a*r*10.; em+=uL1*(1.-smoothstep(.004,.016,abs(r-2.27)))*(.5+.5*step(.4,fract(x-uT*.8)))*uMenge*.9*uHelle; alb*=.8; }
  float bh=r<2.2?.03:max(0.,-h*.5+.05); vec3 c=alb*beleuchte(n,vP,bh)+em+uL1*stossring(vP)*2.; gl_FragColor=vec4(dunst(c,vP),1.); }`;

// ───────── Lichtpunkte, Flieger, Rauch, Funken: ein einziger Aufruf ─────────
// aA.x: 0 Straßenlicht, 1 Flieger, 2 Rauch, 3 Staubring und Funken der Ankunft, 4 Baufunken am Denkmal
const FUNK_VS = /* glsl */`attribute vec4 aA; attribute vec3 aB; uniform float uPx,uHuegel,uR,uMenge,uRauch,uBau; varying vec4 vC;
${LICHT}
${HANG}
vec3 land(vec2 p){ return vec3(p.x,${gz(Y0 + KANTE)}+hang(p)*uHuegel,p.y); }
void main(){ float art=aA.x; vec3 p=vec3(0.,${gz(Y0 - 3)},0.); float g=0.; vec3 c=uL1; float al=0.; float r0=${gz(MITTE + 0.05)};
  float strom=uStoss>4.?0.:smoothstep(.1+aB.x*.9,1.1+aB.x*.9,uStoss)*(1.-smoothstep(2.4,3.6,uStoss)); vec2 zo=normalize(uOrt.xz+vec2(1e-4))*min(uR,2.05);
  if(art<.5){ float ri=aA.y>.5?1.:-1.; float s=fract(aA.z+ri*uT*(.0035+.005*aA.w)); vec2 q;
    if(aB.y<.78){ float r=sqrt(mix(r0*r0,uR*uR,s)), v=(1.-r/${gz(RA)})*${gz(NT)}; float w=fract(.09+ri*.03-v)*6.2831853; q=vec2(cos(w),sin(w))*r; }
    else { float w=(floor(aB.z*7.)+.5+.03*ri)/7.*6.2831853; float r=mix(r0,uR,fract(aA.z+ri*uT*.05)); q=vec2(cos(w),sin(w))*r; }
    vec2 zi=mix(q,zo+(aB.xz-.5)*.25,fract(min(uStoss,9.)*.45+aB.z)); q=mix(q,zi,strom*.85); p=land(q); float hu=sin(aB.z*30.+uT*5.); p.y+=.010+strom*.10*hu*hu; g=.0085+.006*aB.x; c=ri>0.?mix(uL1,vec3(1.,.9,.7),.45):uL2; c*=2.0*uHelle*(1.+2.*strom); g*=step(aB.x,uMenge+strom); }
  else if(art<1.5){ float w=aA.y*6.283+uT*(aA.w-.5)*1.5, r=mix(.45,uR+.15,aA.z)+.12*sin(uT*.9+aB.x*40.); p=vec3(cos(w)*r,0.,sin(w)*r); p.y=${gz(Y0 + KANTE)}+hang(p.xz)*uHuegel+.16+(1.25-.3*r)*aB.y*(.7+.3*uMenge)+.09*sin(uT*1.3+aB.z*30.); p=mix(p,uOrt+(aB-.5)*.5,strom*.8); g=.009+.008*aB.x; c=mix(uL2,vec3(1.,.85,.6),step(.6,aB.z))*2.4*uHelle*(.55+.45*sin(uT*4.+aB.x*50.)); g*=step(aB.z,.25+.75*uMenge); }
  else if(art<2.5){ float s=fract(uT*(.07+.06*aA.w)+aA.y); float w=aA.z*6.283, r=mix(.55,uR*.95,aB.x); p=land(vec2(cos(w),sin(w))*r); p.y+=.12+.22*aB.y+s*(.55+.5*aB.z); p.xz+=vec2(sin(s*3.+aA.z*9.),cos(s*2.6+aA.z*5.))*.10*s; g=(.04+.20*s)*step(aB.y,uRauch); al=.34*smoothstep(0.,.12,s)*(1.-s)*(1.-s); c=(uL1*.16*exp(-s*3.)+uDunst*1.2+.012)*uHelle; }
  else if(art<3.5){ float t=uStoss; if(t<3.6){ float w=aA.y*6.283; float s=1.-exp(-t*(1.1+1.6*aA.z)); p=uOrt+vec3(cos(w),0.,sin(w))*s*(1.1+1.1*aA.w); p.y+=.05+aB.y*.55*s-.10*t*t*aB.z; bool fu=aB.x>.45; g=fu?.010:.07+.16*s; al=fu?0.:.30*exp(-t*1.3); c=fu?uL1*3.*exp(-t*.9):uDunst*2.*exp(-t)+vec3(.02*exp(-t)); } }
  else if(uBau<1.){ float s=fract(uT*(.6+aA.w)+aA.y), w=aA.z*6.283+uT*2.; p=vec3(cos(w)*(.30+.35*s),${gz(Y0 + KANTE)}+uHuegel+uBau*1.4+.10*aB.x-.55*s*s,sin(w)*(.30+.35*s)); g=.008+.008*aB.z; c=vec3(1.7,.95,.35)*2.2*(1.-s); }
  vec4 m=viewMatrix*vec4(p,1.); float d=max(.05,-m.z), px=g*uPx/d; float mi=al>0.?0.:1.5; float kl=px<mi?px*px/(mi*mi):1.; px=max(px,mi); gl_PointSize=min(px*(al>0.?1.:1.9),420.);
  float f=exp(-d*d*uDichte*uDichte); vC=vec4(c*max(kl,.12)*f,al*f); gl_Position=g<=0.?vec4(2.,2.,2.,1.):projectionMatrix*m; }`;
const FUNK_FS = /* glsl */`varying vec4 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float w=1.-r;
  if(vC.a>0.){ float a=vC.a*w*w*(3.-2.*w); gl_FragColor=vec4(vC.rgb*a*2.,a); } else gl_FragColor=vec4(vC.rgb*(smoothstep(.35,.75,w)+.30*w*w),0.); }`;

// ───────── Gold: Denkmal und Statuen ─────────
// aGold.x: 0 Gold, 1 Stein, 2 Gerüst; aGold.y: Helligkeit des Teils, beim Stein die Höhe
const GOLD_VS = /* glsl */`attribute vec2 aGold; uniform float uGeruest,uHub; varying vec3 vN,vP,vO; varying vec2 vG;
void main(){ vec3 p=position; vO=position; if(aGold.x>1.5) p.y=p.y*uGeruest-(1.-uGeruest)*.1; p.y+=uHub; vP=p; vN=normal; vG=aGold; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const GOLD_FS = /* glsl */`varying vec3 vN,vP,vO; varying vec2 vG; uniform float uBauH,uPatina; uniform vec3 uStein;
${LICHT}
vec3 umgebung(vec3 r){ // erfundene Umgebung: Stadtlicht von unten, dunkler Horizont, kühles Loch oben, ein paar warme Lichter
  vec3 c=mix(vec3(.05,.035,.03),uL1*.95+.04,1.-smoothstep(-.75,.05,r.y))*uHelle; c+=vec3(.62,.74,.95)*smoothstep(.80,.98,r.y)*1.2; c+=vec3(1.1,.7,.35)*.30*smoothstep(.0,.35,r.y)*(1.-smoothstep(.35,.75,r.y));
  float a=atan(r.z,r.x+1e-5); float s=.5+.5*sin(a*3.+uT*.25); c+=uL2*.55*s*s*s*smoothstep(-.25,.0,r.y)*(1.-smoothstep(.05,.35,r.y)); c+=uL1*.35*smoothstep(.80,1.,sin(a*7.-uT*.4))*(1.-smoothstep(.05,.5,abs(r.y))); return c; }
void main(){ vec3 n=normalize(vN+vec3(0.,1e-5,0.)), zk=cameraPosition-vP, k=normalize(zk); if(dot(n,k)<0.) n=-n; vec3 c;
  if(vG.x<1.5&&vP.y>uBauH) discard;
  if(vG.x<.5){ vec3 r=reflect(-k,n); float nk=max(0.,dot(n,k)), fr=1.-nk; vec3 gold=mix(vec3(1.,.63,.20),vec3(1.,.86,.55),fr*fr)*vG.y; c=gold*(umgebung(r)*1.15+vec3(1.,.72,.42)*nk*nk*nk*.42/(.5+.25*dot(zk,zk))+beleuchte(n,vP,.12)*.34+.02);
    if(uPatina>0.){ float f=hs(floor(vO.xz*160.)+floor(vO.y*160.)*3.); float s=1.-smoothstep(-.35,.35,n.y+(f-.5)*.5); c=mix(c*.72,vec3(.09,.13,.10)*(beleuchte(n,vP,.12)+.12),uPatina*(.25+.55*s)); } }
  else if(vG.x<1.5){ vec3 a=uStein*(.75+.35*hs(floor(vO.xz*70.)+floor(vO.y*70.)))*(.55+.45*step(.10,fract(vO.y*16.))); c=a*beleuchte(n,vP,max(0.,vG.y)); }
  else c=vec3(.22,.12,.06)*beleuchte(n,vP,.05)+uL1*.02;
  if(vG.x<1.5&&uBauH<${gz(Y0 + 6)}){ float g=max(0.,uBauH-vP.y)/.05; c+=vec3(3.8,1.8,.56)*exp(-g*g); } c+=uL1*stossring(vP)*1.6; gl_FragColor=vec4(mix(dunst(c,vP),c,.55),1.); }`;

// Gießt ein Ding in Gold: alle Teile in eine Geometrie, bei Bedarf auf ein Gitter vergröbert. Das Ding selbst wird gleich wieder freigegeben.
function giesse(id, hoehe, maxDreiecke) {
  const d = baueDing(id); d.updateMatrixWorld(true); const P = [], N = [], H = [], v = new V(), n = new V(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), im = new THREE.Matrix4();
  d.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry?.attributes.position) return; const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (mat.isShaderMaterial || mat.blending === THREE.AdditiveBlending) return;
    const f = mat.userData?.u?.jA?.value || mat.color || { r: .5, g: .5, b: .5 }, hell = .62 + .5 * Math.sqrt(Math.max(0, Math.min(1, f.r * .3 + f.g * .59 + f.b * .11))); const g = o.geometry, a = g.attributes.position, b = g.attributes.normal, ix = g.index, anz = ix ? ix.count : a.count;
    const st = Math.max(0, g.drawRange.start), en = Math.min(anz, st + (Number.isFinite(g.drawRange.count) ? g.drawRange.count : anz));
    for (let q = 0; q < (o.isInstancedMesh ? o.count : 1); q++) { m.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(q, im); m.multiply(im); } nm.getNormalMatrix(m);
      for (let k = st; k + 2 < en; k += 3) for (let e = 0; e < 3; e++) { const i = ix ? ix.getX(k + e) : k + e; v.fromBufferAttribute(a, i).applyMatrix4(m); P.push(v.x || 0, v.y || 0, v.z || 0); if (b) n.fromBufferAttribute(b, i).applyMatrix3(nm).normalize(); else n.set(0, 1, 0); N.push(n.x || 0, n.y || 0, n.z || 0); H.push(hell); } } });
  raeumeWeg(d); if (!P.length) return { p: [], n: [], h: [], i: [], hoehe: 0, halb: 0 };
  const mi = [1e9, 1e9, 1e9], ma = [-1e9, -1e9, -1e9]; for (let k = 0; k < P.length; k++) { const a = k % 3; if (P[k] < mi[a]) mi[a] = P[k]; if (P[k] > ma[a]) ma[a] = P[k]; }
  const gr = ma.map((x, k) => x - mi[k]), br = Math.max(gr[0], gr[2]), s = Math.min(hoehe / Math.max(.01, gr[1]), hoehe * 1.12 / Math.max(.01, br)), mx = (mi[0] + ma[0]) / 2, mz = (mi[2] + ma[2]) / 2;
  const probe = n0 => { // Eckpunkte je Gitterzelle zusammenlegen; Normalen je Zelle und Hauptrichtung
    const z = Math.max(...gr) / n0, zel = new Map(), ecken = new Map(), pos = [], nor = [], hel = [], idx = [], tri = [0, 0, 0], zi = [0, 0, 0];
    for (let k = 0; k < P.length; k += 9) {
      for (let e = 0; e < 3; e++) { const o = k + e * 3; zi[e] = Math.floor((P[o] - mi[0]) / z) + Math.floor((P[o + 1] - mi[1]) / z) * 512 + Math.floor((P[o + 2] - mi[2]) / z) * 262144; let q = zel.get(zi[e]); if (!q) zel.set(zi[e], q = [0, 0, 0, 0]); q[0] += P[o]; q[1] += P[o + 1]; q[2] += P[o + 2]; q[3]++; }
      if (zi[0] === zi[1] || zi[1] === zi[2] || zi[0] === zi[2]) continue;
      for (let e = 0; e < 3; e++) { const o = k + e * 3, ax = Math.abs(N[o]), ay = Math.abs(N[o + 1]), az = Math.abs(N[o + 2]); const ri = ax > ay && ax > az ? (N[o] > 0 ? 0 : 1) : ay > az ? (N[o + 1] > 0 ? 2 : 3) : (N[o + 2] > 0 ? 4 : 5); const sch = zi[e] * 6 + ri; let i = ecken.get(sch); if (i == null) { i = pos.length; ecken.set(sch, i); nor.push(0, 0, 0); hel.push(H[o / 3]); pos.push(zi[e]); } nor[i * 3] += N[o]; nor[i * 3 + 1] += N[o + 1]; nor[i * 3 + 2] += N[o + 2]; tri[e] = i; }
      idx.push(tri[0], tri[1], tri[2]); }
    const p2 = []; for (const c of pos) { const q = zel.get(c); p2.push(q[0] / q[3], q[1] / q[3], q[2] / q[3]); } for (let k = 0; k < nor.length; k += 3) { const l = Math.hypot(nor[k], nor[k + 1], nor[k + 2]) || 1; nor[k] /= l; nor[k + 1] /= l; nor[k + 2] /= l; } return { p: p2, n: nor, h: hel, i: idx }; };
  let t = null; for (const n0 of [500, 130, 96, 72, 56, 44, 34, 27, 21, 16, 12, 9]) { if (n0 === 500 && P.length / 9 > maxDreiecke * 1.6) continue; t = probe(n0); if (t.i.length / 3 <= maxDreiecke) break; }
  for (let k = 0; k < t.p.length; k += 3) { t.p[k] = (t.p[k] - mx) * s; t.p[k + 1] = (t.p[k + 1] - mi[1]) * s; t.p[k + 2] = (t.p[k + 2] - mz) * s; }
  t.hoehe = gr[1] * s; t.halb = br * s / 2; return t;
}
class Guss { // sammelt Gold, Stein und Gerüst in einem Netz
  constructor() { this.p = []; this.n = []; this.g = []; this.i = []; }
  gold(t, x, y, z, dreh) { const b = this.p.length / 3, c = Math.cos(dreh), s = Math.sin(dreh); for (let k = 0; k < t.p.length; k += 3) { this.p.push(x + c * t.p[k] - s * t.p[k + 2], y + t.p[k + 1], z + s * t.p[k] + c * t.p[k + 2]); this.n.push(c * t.n[k] - s * t.n[k + 2], t.n[k + 1], s * t.n[k] + c * t.n[k + 2]); this.g.push(0, t.h[k / 3]); } for (const i of t.i) this.i.push(b + i); }
  saeule(n, ringe, x, y, z, ph = 0) { for (let i = 0; i < ringe.length - 1; i++) for (let j = 0; j < n; j++) { const q = (r, a) => [x + Math.cos(a) * r[0], y + r[1], z + Math.sin(a) * r[0]], a0 = ph + j / n * 2 * PI, a1 = ph + (j + 1) / n * 2 * PI, am = (a0 + a1) / 2; const dr = ringe[i][0] - ringe[i + 1][0], dy = ringe[i + 1][1] - ringe[i][1], l = Math.hypot(dr, dy) || 1, b = this.p.length / 3; for (const e of [q(ringe[i], a1), q(ringe[i], a0), q(ringe[i + 1], a0), q(ringe[i + 1], a1)]) { this.p.push(...e); this.n.push(Math.cos(am) * dy / l, dr / l, Math.sin(am) * dy / l); this.g.push(1, e[1] - y); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); } }
  stab(a, b, d) { const r = new V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = r.length(), g = new THREE.BoxGeometry(d, l, d), o = this.p.length / 3; g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), r.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); this.p.push(...g.attributes.position.array); this.n.push(...g.attributes.normal.array); for (let k = 0; k < g.attributes.position.count; k++) this.g.push(2, 0); for (const i of g.index.array) this.i.push(o + i); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aGold', new THREE.Float32BufferAttribute(this.g, 2)); g.setIndex(this.i); return g; }
}

export class Stadt {
  constructor(welt) {
    this.welt = welt; this.gr = new THREE.Group(); this.gr.name = 'stadt'; welt.ebenen[8].add(this.gr);
    this.u = { uL1: { value: new THREE.Color() }, uL2: { value: new THREE.Color() }, uDunst: { value: new THREE.Color() }, uHimmel: { value: L(.045, .062, .085) }, uNeb: { value: WELT.uNebel.value[8] }, uOrt: { value: new V(2.4, Y0 + 1, 0) }, uDichte: WELT.uDichte, uT: { value: 0 }, uHelle: { value: 1 }, uStoss: { value: 99 }, uFern: { value: 0 }, uHuegel: { value: .6 }, uR: { value: 1 }, uMenge: { value: 0 }, uRauch: { value: 0 }, uBau: { value: 1 } };
    this.viertel = []; this.ziel = { r: 1, menge: 0, huegel: .6, rauch: 0, l1: C(0), l2: C(0), dunst: C(0) }; this.bauZeit = 99; this.gewechselt = true; this._licht = new THREE.Color(); this.guesse = {};
    this.lampe = new THREE.PointLight(0xffffff, 0, 15, 1.3); this.lampe.position.set(0, Y0 + 2.7, 0); welt.szene.add(this.lampe); // immer in der Szene, sonst müssten alle Shader neu übersetzt werden
    this.goldstoff = this.goldMaterial(0); this.altgold = this.goldMaterial(1); this.baueLand(); this.baueFunken(); this.setze('huette', 0, null, true);
  }
  goldMaterial(patina) { return new THREE.ShaderMaterial({ vertexShader: GOLD_VS, fragmentShader: GOLD_FS, side: THREE.DoubleSide, uniforms: { ...this.u, uGeruest: { value: 0 }, uHub: { value: 0 }, uBauH: { value: Y0 + 9 }, uPatina: { value: patina }, uStein: { value: C(0x8a8072) } } }); }
  netz(geo, mat) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; this.gr.add(m); return m; }

  baueLand() {
    const p = [], h = [], ix = [], reihe = [], n = 84; const rein = (x, y, z, hh) => { p.push(x, y, z); h.push(hh); return h.length - 1; };
    const streifen = (a, b) => { for (let k = 0; k < a.length - 1; k++) ix.push(a[k], a[k + 1], b[k], a[k + 1], b[k + 1], b[k]); };
    for (let m = -1; m <= NT; m++) for (const f of [0, STEIL]) { const z = []; for (let k = 0; k <= n; k++) { const w = k / n, a = w * 2 * PI, r = Math.min(RA, Math.max(MITTE, RA * (1 - (m + f - w) / NT))); z.push(rein(Math.cos(a) * r, Y0 + KANTE, Math.sin(a) * r, r >= RA ? 0 : Math.max(0, Math.min(1, (m - w) / NT)))); } reihe.push(z); }
    for (let k = 0; k < reihe.length - 1; k++) streifen(reihe[k], reihe[k + 1]);
    const ring = (r, y, hh, beul = 0) => { const z = []; for (let k = 0; k <= n; k++) { const a = k / n * 2 * PI, b = beul * (Math.sin(a * 7 + y * 9) + .7 * Math.sin(a * 17 + y * 23) + .5 * Math.sin(a * 31 - y * 11)); z.push(rein(Math.cos(a) * (r + b), y + (y > Y0 + .42 ? 0 : b * .4), Math.sin(a) * (r + b), hh)); } return z; };
    const o0 = ring(MITTE, Y0 + KANTE, .5), o1 = ring(MITTE - .015, Y0 + KANTE, 1); streifen(o0, o1); streifen(o1, ring(.01, Y0 + KANTE, 1));
    const s = [ring(2.54, Y0 - .06, 0, .02), ring(2.50, Y0 + .10, 0, .025), ring(2.47, Y0 + .22, 0, .024), ring(2.49, Y0 + .30, 0, .02), ring(2.45, Y0 + .41, 0, .012), ring(2.42, Y0 + KANTE, 0, .007), ring(RA, Y0 + KANTE, 0)]; for (let k = 0; k < s.length - 1; k++) streifen(s[k], s[k + 1]);
    const P = [], N = [], H = [], e = new V(), am = new V(); // eine Normale je Dreieck, damit Terrassen Kanten behalten
    for (let k = 0; k < ix.length; k += 3) { const q = ix.slice(k, k + 3), [a, b, c] = q.map(i => new V(p[i * 3], p[i * 3 + 1] + h[i] * .8, p[i * 3 + 2])); e.crossVectors(b.clone().sub(a), c.clone().sub(a)); if (e.length() < 1e-8) continue; e.normalize(); am.copy(a).add(b).add(c); if (e.y < -.02 || (Math.abs(e.y) <= .02 && e.x * am.x + e.z * am.z < 0)) e.negate(); for (const i of q) { P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); N.push(e.x, e.y, e.z); H.push(h[i]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aHang', new THREE.Float32BufferAttribute(H, 1));
    this.uLand = { ...this.u, tF: { value: this.welt.tex.fels_f }, uW1: { value: new THREE.Color() }, uLaub: { value: new THREE.Color() }, uGruen: { value: 0 } };
    this.land = this.netz(g, new THREE.ShaderMaterial({ vertexShader: LAND_VS, fragmentShader: LAND_FS, uniforms: this.uLand, side: THREE.DoubleSide }));
  }
  baueFunken() {
    const z = wuerfel(77), a = [], b = []; for (const [art, n] of [[2, 150], [0, 1500], [1, 170], [3, 260], [4, 70]]) for (let k = 0; k < n; k++) { a.push(art, z(), z(), z()); b.push(z(), z(), z()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(b.length), 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(a, 4)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 3));
    this.uFunk = { ...this.u, uPx: { value: 900 } }; const m = new THREE.ShaderMaterial({ vertexShader: FUNK_VS, fragmentShader: FUNK_FS, uniforms: this.uFunk, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.funken = new THREE.Points(g, m); this.funken.frustumCulled = false; this.funken.matrixAutoUpdate = false; this.funken.renderOrder = 5; this.gr.add(this.funken); const gr = new THREE.Vector2();
    this.funken.onBeforeRender = (r, s, k) => { const t = r.getRenderTarget(); this.kamera = k; this.uFunk.uPx.value = (t ? t.height : r.getDrawingBufferSize(gr).y) * .5 * k.projectionMatrix.elements[5]; };
  }

  // Ein Viertel ist die ganze Bebauung eines Stils: vier Bauarten mit je einem Aufruf
  baueViertel(stil, stufe, gabe) {
    const s = S[stil], z = wuerfel(STILE.indexOf(stil) * 977 + 31), q = stufe / 7, R = .92 + 1.26 * Math.pow(q, .7), dichte = .50 + .44 * q, v = { stil, arten: [], welle: 99, alt: false }, teile = { haus: [], turm: [], zier: [], bogen: [] };
    const frei = gabe ? .60 : .50, mitte = r => Math.max(0, 1 - r / (R + .1));
    // Häuser in zwei Reihen je Windung
    for (let m = 0; m <= NT; m++) for (const [f, gro] of [[.29, 1], [.55, .92]]) { let w = z() * .02; while (w < 1) { const r = RA * (1 - (m + f - w) / NT), br = .064 * s.breit * gro * (.8 + .45 * z()); if (r > frei && r < R && z() < dichte * (.45 + .55 * (1 - sanft(R - .35, R, r)))) { const a = w * 2 * PI, r2 = r + (z() - .5) * .03, x = Math.cos(a) * r2, y = Math.sin(a) * r2; teile.haus.push([x, hang(x, y), y, a + (z() < .5 ? 0 : PI / 2) + (z() - .5) * .3, br, (.055 + .10 * z() * z() + .20 * mitte(r) * (.4 + z())) * s.hoch * (.62 + .62 * q), .82 + z() * .36]); } w += (br * 1.16 + .006) / (2 * PI * Math.max(.3, r)); } }
    // Türme: dichter und höher zur Mitte, neben dem Denkmal niedriger, damit es frei steht
    const nt = Math.round((5 + 62 * Math.pow(q, 1.15)) * s.tuerme); for (let k = 0; k < nt; k++) { const a = (k * .618034 + z() * .05) * 2 * PI, r = frei + .06 + (R - frei - .10) * Math.pow(k / nt, .8), x = Math.cos(a) * r, y = Math.sin(a) * r, spitz = gabe ? .34 + .53 * mitte(r) : .62 + .85 * mitte(r); teile.turm.push([x, hang(x, y), y, z() * 6.28, (.070 + .045 * z() + .03 * mitte(r)) * (.8 + .3 * q) * Math.min(1.3, s.breit), spitz * (.42 + .75 * z()) * s.turm * (.30 + .80 * q) * (k % 7 === 3 ? 1.45 : 1), 1]); }
    if (!gabe) { teile.turm.push([0, 1, 0, .3, .20 + .10 * q, (.42 + .72 * q) * s.turm, 1]); for (let k = 0; k < 5; k++) teile.turm.push([Math.cos(k * 1.257) * .29, 1, Math.sin(k * 1.257) * .29, k, .10, (.22 + .40 * q) * s.turm, 1]); }
    const [zn, zg, zb] = s.zier, nz = Math.round(zn * (.22 + .78 * q)); for (let k = 0; k < nz; k++) { const r = Math.sqrt(frei * frei + (R * R - frei * frei) * ((k + .5) / nz)), a = (k * .618034 % 1) * 2 * PI + z() * .3, x = Math.cos(a) * r, y = Math.sin(a) * r; teile.zier.push([x, hang(x, y), y, a + PI / 2 + (zb === 2 ? z() : 0), zg * (.7 + .7 * z()) * (zb === 2 && k % 6 === 0 ? 1.8 : 1), zb === 1 ? .35 + .5 * z() + .3 * mitte(r) : .05, 1]); }
    // Aquädukt: ein langer Bogen mit fast gleicher Oberkante, dazu einzelne Brücken
    if (stufe >= 2) { const rb = R * .74, ns = Math.round(6 + 16 * q), a0 = z() * 6.28, dw = 2 * Math.asin(.21 / rb); let top = 0; for (let k = 0; k < ns; k++) top = Math.max(top, hang(Math.cos(a0 + k * dw) * rb, Math.sin(a0 + k * dw) * rb)); for (let k = 0; k < ns && k * dw < 5.6; k++) { const a = a0 + k * dw, x = Math.cos(a) * rb * Math.cos(dw / 2), y = Math.sin(a) * rb * Math.cos(dw / 2), h0 = hang(x, y); teile.bogen.push([x, h0, y, a + PI / 2, .425, (top - h0) * (.46 + .39 * q) + .13, 1]); }
      for (let k = 0; k < 3 + 9 * q; k++) { const r = .65 + (R * .9 - .65) * z(), a = z() * 6.28, x = Math.cos(a) * r, y = Math.sin(a) * r; teile.bogen.push([x, hang(x, y), y, a + (z() < .6 ? PI / 2 : 0), .22 + .16 * z(), .10 + .14 * z(), 1]); } }
    // Dreiecke deckeln: zu viele Häuser gleichmäßig ausdünnen
    const formen = {}, dr = {}; for (const art in teile) if (teile[art].length) { formen[art] = (art === 'bogen' ? bogenForm() : F[stil][art]()).geo(); dr[art] = formen[art].attributes.position.count / 3; } let rest = 60000; for (const art of ['turm', 'zier', 'bogen']) rest -= (dr[art] || 0) * teile[art].length; const max = Math.floor(rest / (dr.haus || 1)), hn = teile.haus.length; if (hn > max) teile.haus = teile.haus.filter((_, i) => (i * .618034) % 1 < max / hn);
    const takte = { haus: [.045, .085], turm: [.03, .06], zier: [0, 0], bogen: [0, 0] };
    for (const art of ['haus', 'turm', 'zier', 'bogen']) { const l = teile[art]; if (!l.length) continue; const form = formen[art], n = l.length; for (const b of l) b.zu = art === 'bogen' ? [z(), .5, .7071, .5] : [z(), art === 'zier' ? .5 : z(), z(), z()];
      for (const k of ['aOrt', 'aMass', 'aZu']) form.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); form.instanceCount = n;
      const fest = art === 'bogen', u = { ...this.u, uWelle: { value: 99 }, uAlt: { value: 0 }, uSchief: { value: fest ? 0 : s.schief }, uWank: { value: fest ? 0 : s.wank }, uBeweg: { value: art === 'zier' ? zb : 0 }, uTakt: { value: new THREE.Vector2(...takte[art]) }, uRaster: { value: new THREE.Vector4(...s.fen) }, uRund: { value: s.rund }, uAn: { value: s.an * (.55 + .45 * q) }, uGlas: { value: s.glas || 0 }, uRegen: { value: s.regenbogen || 0 },
        uW1: { value: s.wand[0] }, uW2: { value: s.wand[1] }, uD1: { value: s.dach[0] }, uD2: { value: s.dach[1] }, uHolz: { value: fest && stil !== 'huette' ? s.wand[1].clone().lerp(s.holz, .4) : s.holz }, uBunt: { value: s.bunt }, uLaub: { value: s.laub }, uMetall: { value: s.metall } };
      v.arten.push({ art, liste: l, u, mesh: this.netz(form, new THREE.ShaderMaterial({ vertexShader: BAU_VS, fragmentShader: BAU_FS, uniforms: u })) }); }
    return v;
  }
  // Startzeiten der Welle eintragen und danach ordnen, damit nur gezeichnet wird, was schon oder noch steht
  ordne(v, alt, ort, versatz) { v.alt = alt; v.welle = 0; for (const t of v.arten) { for (const b of t.liste) b.start = versatz + Math.hypot(b[0] - ort.x, b[2] - ort.z) * .40 + b.zu[2] * .22; t.liste.sort((a, b) => alt ? b.start - a.start : a.start - b.start); this.schreibe(t); t.u.uAlt.value = alt ? 1 : 0; } }
  schreibe(t) { const a = t.mesh.geometry.attributes; t.liste.forEach((b, i) => { a.aOrt.array.set([b[0], b[1], b[2], b[3]], i * 4); a.aMass.array.set([b[4], b[5], b[6], b.start || 0], i * 4); a.aZu.array.set(b.zu, i * 4); }); a.aOrt.needsUpdate = a.aMass.needsUpdate = a.aZu.needsUpdate = true; }
  wegViertel(v) { for (const t of v.arten) { this.gr.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh.material.dispose(); } }

  setze(stil, stufe, gabe = null, sofort = false) {
    if (!S[stil]) stil = 'huette'; stufe = Math.max(0, Math.min(7, stufe | 0)); const q = stufe / 7, s = S[stil], g = this.goldstoff.uniforms; while (this.viertel.length > 1) this.wegViertel(this.viertel.shift());
    const neu = this.baueViertel(stil, stufe, gabe), alt = this.viertel[0], o = this.u.uOrt.value, quelle = { x: o.x * .9, z: o.z * .9 };
    Object.assign(this.ziel, { r: .92 + 1.26 * Math.pow(q, .7), menge: .12 + .88 * q, huegel: .46 + .39 * q, rauch: Math.min(1, s.rauch * (.35 + .65 * q)) }); this.ziel.l1.copy(s.l1); this.ziel.l2.copy(s.l2); this.ziel.dunst.copy(s.dunst); this.stil = stil; this.stufe = stufe; this.gabe = gabe;
    this.uLand.uW1.value.copy(s.wand[1]); this.uLand.uLaub.value.copy(s.laub);
    if (sofort) { if (alt) this.wegViertel(alt); this.viertel.length = 0; for (const t of neu.arten) this.schreibe(t); this.viertel.push(neu); this.angleichen(1); this.setzeDenkmal(gabe); this.fertigGebaut(); }
    else { if (alt) this.ordne(alt, true, quelle, 0); this.ordne(neu, false, quelle, .75); this.viertel.push(neu); this.bauZeit = 0; this.gewechselt = false; }
  }
  fertigGebaut() { const g = this.goldstoff.uniforms; g.uHub.value = Y0 + KANTE + this.u.uHuegel.value; g.uGeruest.value = 0; g.uBauH.value = Y0 + 9; this.u.uBau.value = 1; this.bauZeit = 99; this.gewechselt = true; }
  angleichen(k) { const u = this.u, z = this.ziel; u.uL1.value.lerp(z.l1, k); u.uL2.value.lerp(z.l2, k); u.uDunst.value.lerp(z.dunst, k); for (const [a, b] of [['uR', 'r'], ['uMenge', 'menge'], ['uHuegel', 'huegel'], ['uRauch', 'rauch']]) u[a].value += (z[b] - u[a].value) * k; const g = this.uLand.uGruen; g.value += ((this.stil === 'garten' ? 1 : 0) - g.value) * k; }

  setzeDenkmal(id) {
    if (this.denkmal) { this.gr.remove(this.denkmal); this.denkmal.geometry.dispose(); this.denkmal = null; } if (!id) return;
    const t = giesse(id, 1.0, 10000), g = new Guss(), so = .34; // Stufenpyramide, darauf das Ding
    g.saeule(4, [[.60, -.25], [.60, .07], [.50, .07], [.50, .14], [.41, .14], [.41, .21], [.33, .21], [.33, .30], [.36, .31], [.36, so], [0, so]], 0, 0, 0, PI / 4); g.gold(t, 0, so, 0, .5);
    const hG = so + t.hoehe + .08, rG = Math.max(.34, Math.min(.60, t.halb + .07)), ek = kreis(8); ek.forEach(([c, s], k) => { const [c2, s2] = ek[(k + 1) % 8], x = c * rG, z = s * rG, x2 = c2 * rG, z2 = s2 * rG; g.stab([x, 0, z], [x, hG, z], .011); for (let e = 1; e <= 6; e++) { const y = hG * e / 6; g.stab([x, y, z], [x2, y, z2], .008); if ((k + e) % 2) g.stab([x, y - hG / 6, z], [x2, y, z2], .006); } });
    this.denkHoehe = so + t.hoehe; this.denkmal = this.netz(g.geo(), this.goldstoff);
  }
  denkmaeler(ids = []) {
    ids = ids.filter(Boolean).slice(0, 8); const schl = ids.join(); if (schl === this.altSchl) return; this.altSchl = schl; if (this.statuen) { this.gr.remove(this.statuen); this.statuen.geometry.dispose(); this.statuen = null; } if (!ids.length) return;
    const g = new Guss(); ids.forEach((id, k) => { const a = 1.75 + k * PI / 4, x = Math.cos(a) * 2.34, z = Math.sin(a) * 2.34, y = Y0 + KANTE; const t = this.guesse[id] ||= giesse(id, .22, 800); g.saeule(6, [[.105, -.03], [.105, .035], [.078, .045], [.070, .15], [.092, .165], [.092, .19], [0, .19]], x, y, z, a); g.gold(t, x, y + .19, z, a + 1.57); });
    this.statuen = this.netz(g.geo(), this.altgold);
  }

  // Acht rote Fahnen am Rand, zwischen den alten Denkmälern: seit sie etwas Rotes bekommen haben
  fahnen(an, sofort) {
    if (!an || this.rot) { if (sofort && this.rot) this.rot.auf = 1; return; } const p = [], f = [], m = 8; const tri = (a, b, c, art) => { for (const q of [a, b, c]) { p.push(q[0], q[1], q[2]); f.push(art, q[3] || 0, q[4] || 0); } };
    for (let k = 0; k < 8; k++) { const a = 1.75 + (k + .5) * PI / 4, x = Math.cos(a) * 2.35, z = Math.sin(a) * 2.35, y = Y0 + KANTE - .02, h = .52, r = .008, tx = -Math.sin(a), tz = Math.cos(a);
      for (let i = 0; i < 5; i++) { const w = i / 5 * 6.2832, v = (i + 1) / 5 * 6.2832, q = (w, yy) => [x + Math.cos(w) * r, y + yy, z + Math.sin(w) * r]; tri(q(w, 0), q(v, h), q(v, 0), 0); tri(q(w, 0), q(w, h), q(v, h), 0); }
      for (let i = 0; i < m; i++) for (const s of [0, 1]) { const q = (i, o) => { const u = i / m, b = .085 * (1 - .28 * u); return [x + tx * u * .30, y + h - .10 + (o ? b : -b), z + tz * u * .30, u, a]; }; s ? tri(q(i, 0), q(i + 1, 1), q(i, 1), 1) : tri(q(i, 0), q(i + 1, 0), q(i + 1, 1), 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(f, 3)); const u = { ...this.u, uAuf: { value: sofort ? 1 : 0 } };
    this.rot = this.netz(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec3 aF; uniform float uT,uAuf; varying vec3 vP,vF; varying float vW; void main(){ vec3 p=position; float w=sin(uT*5.5-aF.y*7.+aF.z*3.); vec2 aus=vec2(cos(aF.z),sin(aF.z)); if(aF.x>.5){ p.xz+=aus*w*.045*aF.y; p.y-=.05*aF.y*aF.y+.012*w*aF.y; } p.y=mix(${gz(Y0 + KANTE - .05)},p.y,uAuf); vP=p; vF=aF; vW=cos(uT*5.5-aF.y*7.+aF.z*3.)*aF.y; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec3 vP,vF; varying float vW; ${LICHT} void main(){ vec3 c=vF.x>.5?vec3(.78,.035,.03)*(.75+.35*vW)*(.55+.45*uHelle)+uL1*.05:vec3(.16,.10,.05)+uL1*.06; gl_FragColor=vec4(dunst(c,vP),1.); }` })); this.rot.auf = sofort ? 1 : 0;
  }
  ankunft(ort) { this.u.uOrt.value.copy(ort); this.u.uStoss.value = 0; }
  get licht() { return this._licht; }

  // Nach welt.tick aufrufen: aus der Nähe nimmt die Stadt den großen Schein der Welt zurück, sonst überstrahlt er alles.
  tick(dt, zeit, kameraY = Y0 + 1.6) {
    const u = this.u, fl = .90 + .10 * Math.sin(zeit * 6.1) * Math.sin(zeit * 3.7 + 1.3) + .05 * Math.sin(zeit * 13.7); if (u.uStoss.value < 5) u.uStoss.value += dt; const st = u.uStoss.value, blitz = st < 4 ? Math.exp(-st * 1.6) * Math.min(1, st * 12) : 0;
    if (this.rot && this.rot.material.uniforms.uAuf.value < 1) this.rot.material.uniforms.uAuf.value = this.rot.auf = Math.min(1, this.rot.auf + dt * .45); this.uebergang(dt); this._licht.copy(u.uL1.value).multiplyScalar((.62 + .30 * u.uMenge.value) * fl * (1 + 1.2 * blitz));
    const fern = kameraY > -20; this.gr.visible = !fern; if (fern) { this.lampe.intensity = 0; return; }
    u.uT.value = zeit % 4096; u.uHelle.value = (.94 + .06 * fl) * (1 + .7 * blitz); this.lampe.color.copy(u.uL1.value); this.lampe.intensity = (1.6 + 3.4 * u.uMenge.value) * fl * (1 + 1.5 * blitz);
    const k = this.kamera?.position, d = k ? Math.hypot(k.x, k.z, k.y - Y0 - 1) : Math.max(3, kameraY - Y0 - 1); u.uFern.value = Math.max(0, d - 2.1);
    const w = this.welt, nah = sanft(4, 16, d); if (w.grundschein) { w.grundschein.material.opacity *= .16 + .84 * nah; w.grundkern.material.opacity *= .10 + .90 * nah; }
  }
  uebergang(dt) {
    if (this.viertel.length < 2 && this.bauZeit > 6) return; this.bauZeit += dt; this.angleichen(Math.min(1, dt * 1.7));
    for (const v of this.viertel) { if (v.welle > 50) continue; v.welle += dt; for (const t of v.arten) { const l = t.liste; let n = 0; if (v.alt) while (n < l.length && l[n].start + .75 > v.welle) n++; else while (n < l.length && l[n].start < v.welle) n++; t.mesh.geometry.instanceCount = n; t.mesh.visible = n > 0; t.u.uWelle.value = v.welle; } if (!v.alt && v.welle > 4.5) { v.welle = 99; for (const t of v.arten) t.u.uWelle.value = 99; } }
    if (this.viertel[0].alt && this.viertel[0].welle > 3.2) this.wegViertel(this.viertel.shift());
    const g = this.goldstoff.uniforms, bz = this.bauZeit, boden = Y0 + KANTE + this.u.uHuegel.value; g.uHub.value = boden;
    if (!this.gewechselt) { const s = Math.min(1, bz / .95); g.uHub.value = boden - 1.7 * s * s; if (bz >= .95) { this.gewechselt = true; this.setzeDenkmal(this.gabe); g.uHub.value = boden; } }
    if (this.gewechselt) { const b = Math.min(1, Math.max(0, (bz - 1.15) / 2.2)); this.u.uBau.value = this.denkmal ? b : 1; g.uGeruest.value = sanft(.95, 1.5, bz) * (1 - sanft(3.5, 4.4, bz)); g.uBauH.value = b < 1 ? boden + this.denkHoehe * b + .001 : Y0 + 9; }
    if (bz >= 6) { this.angleichen(1); this.fertigGebaut(); }
  }
}
