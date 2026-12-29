// Ein Material für alle Dinge auf dem Tablett: zwei Farben, gemischt über echtes 3D-Rauschen,
// dazu feine Unebenheit. Keine Bilddateien, sieht aus der Nähe trotzdem nach Stoff aus.
import * as THREE from 'three';

const RAUSCHEN = /* glsl */`
float jh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float jn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(jh(i),jh(i+vec3(1,0,0)),f.x),mix(jh(i+vec3(0,1,0)),jh(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(jh(i+vec3(0,0,1)),jh(i+vec3(1,0,1)),f.x),mix(jh(i+vec3(0,1,1)),jh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float jf(vec3 p){ return jn(p)*.5+jn(p*2.03)*.25+jn(p*4.1)*.15+jn(p*8.3)*.1; }`;

// farbe, farbe2: Grundfarbe und Fleckenfarbe. korn: Größe der Flecken (höher = feiner).
// menge 0..1: wie viel farbe2. weich 0..1: Übergang. rau, metall wie üblich. relief: Tiefe der Unebenheit.
// maserung: >0 streckt das Rauschen entlang y (Holz, Fasern). leucht/leuchtFarbe: Eigenlicht (nur auf Flecken, wenn leuchtFlecken).
// flaum 0..1: heller Rand wie Filz, Schimmel, Pelz. glas: durchsichtig (0..1 Deckkraft).
export function stoff(o = {}) {
  const m = new (o.physisch ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({
    color: 0xffffff, roughness: o.rau ?? 0.75, metalness: o.metall ?? 0, side: o.doppel ? THREE.DoubleSide : THREE.FrontSide,
    flatShading: !!o.kantig, vertexColors: !!o.eckfarben,
  });
  if (o.glas != null) { m.transparent = true; m.opacity = o.glas; m.depthWrite = o.tiefe ?? false; }
  if (o.leucht) { m.emissive = new THREE.Color(o.leuchtFarbe ?? o.farbe2 ?? o.farbe); m.emissiveIntensity = o.leucht; }
  const u = {
    jA: { value: new THREE.Color(o.farbe ?? 0x999999) }, jB: { value: new THREE.Color(o.farbe2 ?? o.farbe ?? 0x777777) },
    jP: { value: new THREE.Vector4(o.korn ?? 18, o.menge ?? 0.45, Math.max(0.02, o.weich ?? 0.35), o.relief ?? 0.4) },
    jQ: { value: new THREE.Vector4(o.maserung ?? 0, o.flaum ?? 0, o.leuchtFlecken ? 1 : 0, o.saat ?? Math.random() * 50) },
  };
  m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vJ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvJ=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vJ; uniform vec3 jA,jB; uniform vec4 jP,jQ; uniform mat3 normalMatrix; float jW;\n${RAUSCHEN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 jp=(vJ+jQ.w)*jP.x; jp.y*=1./(1.+jQ.x*8.);
        float jr=jf(jp); jW=smoothstep(jr-jP.z*.5, jr+jP.z*.5, jP.y);
        diffuseColor.rgb*=mix(jA,jB,jW)*(.86+.28*jn(jp*3.7));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if(jP.w>0.){ float je=.09; float j0=jn(jp*1.7)+.5*jn(jp*4.1);
          vec3 jg=vec3(jn((jp+vec3(je,0,0))*1.7)+.5*jn((jp+vec3(je,0,0))*4.1), jn((jp+vec3(0,je,0))*1.7)+.5*jn((jp+vec3(0,je,0))*4.1), jn((jp+vec3(0,0,je))*1.7)+.5*jn((jp+vec3(0,0,je))*4.1))-j0;
          jg=normalMatrix*(jg/je)*jP.w*.22; normal=normalize(normal-(jg-dot(jg,normal)*normal)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance*=mix(1.,jW,jQ.z);
        float jrand=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.5);
        diffuseColor.rgb=mix(diffuseColor.rgb, diffuseColor.rgb*1.6+.12, jrand*jQ.y);`);
  };
  m.customProgramCacheKey = () => 'jahrgang-stoff' + (o.physisch ? 'p' : '');
  return m;
}

// Glas für Flaschen und Gläser: billig, ohne Transmission (iPad), mit hellen Kanten.
export function glas(farbe = 0x9fb8a4, deckung = 0.28) {
  const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.08, metalness: 0.0, transparent: true, opacity: deckung, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float gr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.2);
      diffuseColor.a=mix(diffuseColor.a,min(1.,diffuseColor.a+.55),gr); outgoingLight+=diffuseColor.rgb*gr*.10;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'jahrgang-glas';
  return m;
}

// Kleiner fester Zufall, damit Dinge bei jedem Laden gleich aussehen.
export function wuerfel(saat) { let a = saat >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Verbeult eine Geometrie entlang der Normalen (staerke in Metern, korn wie oben).
export function beule(g, staerke = 0.004, korn = 30, saat = 1) {
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), q = new THREE.Vector3();
  const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + saat * 13.7) * 43758.5453; return s - Math.floor(s); };
  const rn = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
    const l = (s, t, w) => s + (t - s) * w; return l(l(l(h(i, j, k), h(i + 1, j, k), a), l(h(i, j + 1, k), h(i + 1, j + 1, k), a), b), l(l(h(i, j, k + 1), h(i + 1, j, k + 1), a), l(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), a), b), c); };
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); q.fromBufferAttribute(n, i); const w = (rn(v.x * korn + 50, v.y * korn + 50, v.z * korn + 50) - 0.5) * 2 * staerke; p.setXYZ(i, v.x + q.x * w, v.y + q.y * w, v.z + q.z * w); }
  g.computeVertexNormals(); return g;
}
