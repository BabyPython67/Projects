// Baut Mauerwerk aus Parameterflächen: verbeult nach Weltort (keine Risse an Nähten),
// mit eingerechnetem Umgebungsschatten (color) und festem Lampenlicht (aLicht) je Ecke.
import * as THREE from 'three';

const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function rausch(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  const l = (s, t, w) => s + (t - s) * w;
  return l(l(l(h3(i, j, k), h3(i + 1, j, k), a), l(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b), l(l(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), l(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b), c);
}
export class Netz {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  // fn(s,t) → [x,y,z]; ns×nt Zellen; uv in Metern über Bogenlänge oder uvf(s,t,ort); schatten(s,t) 0..1; beule in Metern
  flaeche(fn, ns, nt, { schatten = () => 1, beule = 0.035, uvf = null, um = null, kachel = 2.4, nach = null } = {}) {
    if (nach) { const e = 0.02, m = fn(0.5, 0.5), x = fn(0.5 + e, 0.5), y = fn(0.5, 0.5 + e), a = x.map((v, k) => v - m[k]), c = y.map((v, k) => v - m[k]); const n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]]; const z = typeof nach === 'function' ? nach(m) : nach === 'achse' ? [-m[0], 0, -m[2]] : nach === 'weg' ? [m[0], 0, m[2]] : nach === 'hoch' ? [0, 1, 0] : nach === 'runter' ? [0, -1, 0] : nach; um = n[0] * z[0] + n[1] * z[1] + n[2] * z[2] < 0; }
    const b = this.p.length / 3, P = []; let L = 0; const us = [];
    for (let a = 0; a <= ns; a++) { const m = fn(a / ns, 0.5); if (a) { const v = fn((a - 1) / ns, 0.5); L += Math.hypot(m[0] - v[0], m[1] - v[1], m[2] - v[2]); } us.push(L); }
    for (let a = 0; a <= ns; a++) { let M = 0, v = null; for (let c = 0; c <= nt; c++) {
      const q = fn(a / ns, c / nt); if (v) M += Math.hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]); v = q;
      const w = beule ? [0, 1, 2].map(k => (rausch(q[0] * 1.9 + k * 17, q[1] * 1.9 + k * 31, q[2] * 1.9) - 0.5) * 2 * beule) : [0, 0, 0];
      P.push(q[0] + w[0], q[1] + w[1], q[2] + w[2]); const uv = uvf ? uvf(a / ns, c / nt, q) : [us[a], M]; this.u.push(uv[0] / kachel, uv[1] / kachel); const s = Math.max(0.06, schatten(a / ns, c / nt)); this.c.push(s, s, s); } }
    const N = new Float32Array(P.length), id = (a, c) => a * (nt + 1) + c;
    for (let a = 0; a < ns; a++) for (let c = 0; c < nt; c++) { const q = [id(a, c), id(a + 1, c), id(a + 1, c + 1), id(a, c + 1)]; const t = um ? [[0, 2, 1], [0, 3, 2]] : [[0, 1, 2], [0, 2, 3]];
      for (const [x, y, z] of t) { const A = q[x] * 3, B = q[y] * 3, C = q[z] * 3; const e = [0, 1, 2].map(k => P[B + k] - P[A + k]), f = [0, 1, 2].map(k => P[C + k] - P[A + k]); const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const o of [A, B, C]) for (let k = 0; k < 3; k++) N[o + k] += n[k]; this.i.push(b + q[x], b + q[y], b + q[z]); } }
    for (let k = 0; k < N.length; k += 3) { const l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1; this.n.push(N[k] / l, N[k + 1] / l, N[k + 2] / l); }
    for (const x of P) this.p.push(x); return this;
  }
  // Fremde Geometrie (schon in Weltlage) anhängen
  dazu(g, schatten = 1, kachel = 1) { const b = this.p.length / 3, a = g.attributes; for (let k = 0; k < a.position.count; k++) { this.p.push(a.position.getX(k), a.position.getY(k), a.position.getZ(k)); this.n.push(a.normal.getX(k), a.normal.getY(k), a.normal.getZ(k)); this.u.push(a.uv ? a.uv.getX(k) * kachel : 0, a.uv ? a.uv.getY(k) * kachel : 0); const s = typeof schatten === 'function' ? schatten(a.position.getX(k), a.position.getY(k), a.position.getZ(k)) : schatten; this.c.push(s, s, s); }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(b + g.index.getX(k)); else for (let k = 0; k < a.position.count; k++) this.i.push(b + k); return this; }
  fertig(lampen = []) {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3, li = new Float32Array(n * 3), p = this.p, q = this.n;
    for (let k = 0; k < n; k++) { const x = p[k * 3], y = p[k * 3 + 1], z = p[k * 3 + 2]; let r = 0, gr = 0, b = 0;
      for (const l of lampen) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.weit * l.weit) continue; const d = Math.sqrt(d2), c = (dx * q[k * 3] + dy * q[k * 3 + 1] + dz * q[k * 3 + 2]) / d; const f = Math.max(0, c * 0.82 + 0.18) * l.kraft / (0.35 + d2) * (1 - d / l.weit); r += l.f[0] * f; gr += l.f[1] * f; b += l.f[2] * f; }
      const s = 0.35 + 0.65 * this.c[k * 3]; li[k * 3] = r * s; li[k * 3 + 1] = gr * s; li[k * 3 + 2] = b * s; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aLicht', new THREE.BufferAttribute(li, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
  get leer() { return !this.i.length; }
}

export const WELT = { // gemeinsame Shaderwerte
  uNebel: { value: Array.from({ length: 9 }, () => new THREE.Color()) }, uDichte: { value: 0.045 }, uPhase: { value: new Float32Array(9) }, uZeit: { value: 0 }, uFlacker: { value: 1 }, uGrund: { value: 1 },
};
// Material für Mauern, Böden, Holz und Möbel. moos: Bewuchs, der durch die Jahreszeiten geht.
export function wandstoff({ f = null, n = null, farbe = 0xffffff, rau = 0.92, moos = 0, nass = 0, metall = 0, leucht = null, tiefenlicht = true, nk = 1, eigen = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: f, normalMap: n, color: farbe, roughness: rau, metalness: metall, vertexColors: tiefenlicht });
  if (n) m.normalScale.set(nk, nk); if (leucht) { m.emissive = new THREE.Color(leucht); m.emissiveIntensity = eigen || 1; }
  m.defines = { ...(moos ? { MOOS: moos.toFixed(2) } : {}), ...(nass ? { NASS: nass.toFixed(2) } : {}), ...(tiefenlicht ? { BACKLICHT: 1 } : {}) };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, WELT);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vL;
      #ifdef BACKLICHT
      attribute vec3 aLicht;
      #endif`).replace('#include <fog_vertex>', `
      vec4 jw=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      jw=instanceMatrix*jw;
      #endif
      vW=(modelMatrix*jw).xyz; vL=vec3(0.);
      #ifdef BACKLICHT
      vL=aLicht;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vL; uniform vec3 uNebel[9]; uniform float uDichte,uZeit,uFlacker; uniform float uPhase[9];
      float wh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float wn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float ebene(float y){ return y>-35. ? clamp(-y/5.,0.,7.) : clamp(7.+(-35.-y)/9.,7.,8.); }
      vec3 jahrfarbe(float p){ p=fract(p); vec3 fr=vec3(.17,.27,.06), so=vec3(.06,.15,.035), he=vec3(.23,.11,.03), wi=vec3(.17,.20,.21);
        return p<.25?mix(wi,fr,smoothstep(0.,.2,p)):p<.5?mix(fr,so,smoothstep(.25,.45,p)):p<.75?mix(so,he,smoothstep(.5,.68,p)):mix(he,wi,smoothstep(.78,.96,p)); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float wEb=ebene(vW.y);
      #ifdef MOOS
        vec3 mv=vec3(vW.x*.8+vW.z*.6,vW.y,vW.z*.8-vW.x*.6)+.10*vec3(wn(vW*6.1),wn(vW*6.7+3.),wn(vW*5.3+7.)); float mr=wn(mv*1.3)*.60+wn(mv*4.3+1.7)*.22+wn(mv*13.7)*.13+wn(mv*41.)*.10; float md=smoothstep(.0,1.,1.-abs(fract(wEb+.001)-.5)*1.1);
        float mm=smoothstep(.70-.17*MOOS,.84,mr)*min(1.,MOOS*1.6);
        int mi=int(floor(wEb)); vec3 mf=mix(jahrfarbe(uPhase[mi]+mr*.25),jahrfarbe(uPhase[min(8,mi+1)]+mr*.25),fract(wEb));
        mm*=.72+.5*wn(mv*90.); mm=min(mm,.86); mf=mix(vec3(dot(mf,vec3(.3,.55,.15))),mf,.78)*.62; diffuseColor.rgb=mix(diffuseColor.rgb,mf*(.45+.6*wn(mv*70.)+.5*wn(mv*160.)),mm); roughnessFactor=mix(roughnessFactor,1.,mm);
      #endif
      #ifdef NASS
        float nn=smoothstep(.45,.7,wn(vW*vec3(1.6,.5,1.6)+vec3(0.,uZeit*.02,0.))); roughnessFactor=mix(roughnessFactor,.16,nn*NASS); diffuseColor.rgb*=1.-.35*nn*NASS;
      #endif`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse+=vL*uFlacker*diffuseColor.rgb;`)
      .replace('#include <fog_fragment>', `float nd=length(vViewPosition); float nf=1.-exp(-nd*nd*uDichte*uDichte); int ni=int(floor(wEb));
        vec3 nc=mix(uNebel[ni],uNebel[min(8,ni+1)],fract(wEb)); gl_FragColor.rgb=mix(gl_FragColor.rgb,nc,nf);`);
  };
  m.customProgramCacheKey = () => 'welt' + JSON.stringify(m.defines); return m;
}
