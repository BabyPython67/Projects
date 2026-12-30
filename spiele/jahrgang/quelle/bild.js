// Bildausgabe: Schein um helle Stellen, Farbstimmung, Vignette. Drei Güteklassen; wird es zu langsam, schaltet das Spiel selbst zurück.
import * as THREE from 'three';
const VS = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Bild {
  constructor(leinwand, guete = 2) {
    this.r = new THREE.WebGLRenderer({ canvas: leinwand, antialias: false, powerPreference: 'high-performance', stencil: false }); this.r.outputColorSpace = THREE.SRGBColorSpace; this.r.toneMapping = THREE.NoToneMapping; this.r.autoClear = false; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.info.autoReset = false;
    this.kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sz = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sz.add(this.quad); this.guete = guete; this.sk = 1; // sk: Anteil der vollen Auflösung, stufenlos und ohne neue Bildpuffer
    const mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.hell = mat(`varying vec2 vU; uniform sampler2D t; uniform vec2 px,uSk; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px; vec3 q=texture2D(t,min(vU*uSk+o,uSk-px*.5)).rgb; if(!(q.r>=0.&&q.g>=0.&&q.b>=0.)) q=vec3(0.); c+=min(q,vec3(6.)); } // ungültige Zahlen nie verteilen
 c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.55,1.5,l),1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, uSk: { value: new THREE.Vector2(1, 1) } });
    this.weich = mat(`varying vec2 vU; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vU).rgb*.227; c+=(texture2D(t,vU+d*1.385).rgb+texture2D(t,vU-d*1.385).rgb)*.316; c+=(texture2D(t,vU+d*3.231).rgb+texture2D(t,vU-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.ende = mat(`varying vec2 vU; uniform sampler2D t,s1,s2; uniform float uS,uZ,uDunkel,uBel; uniform vec2 uSk; uniform vec3 uTon;
      vec3 film(vec3 x){ x*=.92; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec3 c=texture2D(t,vU*uSk).rgb; c+=(texture2D(s1,vU).rgb*.55+texture2D(s2,vU).rgb*.75)*uS; vec2 p=vU-.5; float v=1.-dot(p,p)*1.05; c*=uBel*mix(1.,v,.85); c*=uTon; c=film(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.05); c=mix(c,l*vec3(.80,1.0,1.26),.34*pow(1.-smoothstep(0.,.34,l),1.5)); c+=vec3(-.003,.002,.010)*(1.-l)*(1.-l); // Schatten kühl, Licht warm
        c*=1.-uDunkel; c=pow(c,vec3(1./2.2)); float g=fract(sin(dot(gl_FragCoord.xy+uZ*61.,vec2(12.9898,78.233)))*43758.5453); c+=(g-.5)*.022; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, s1: { value: null }, s2: { value: null }, uS: { value: 1 }, uZ: { value: 0 }, uDunkel: { value: 0 }, uBel: { value: 1.5 }, uSk: { value: new THREE.Vector2(1, 1) }, uTon: { value: new THREE.Color(1, 1, 1) } });
  }
  groesse(b, h) {
    this.b = b; this.h = h; const dpr = Math.min(devicePixelRatio || 1, [1, 1.25, 1.6, 2][this.guete] ?? 1.6); let f = dpr; const grenze = [0.9e6, 1.5e6, 2.6e6, 4e6][this.guete]; if (b * h * f * f > grenze) f = Math.sqrt(grenze / (b * h)); this.f = f;
    this.r.setPixelRatio(1); this.r.setSize(Math.round(b * f), Math.round(h * f), false); const B = this.r.domElement.width, H = this.r.domElement.height; for (const k of ['rt', 'a1', 'b1', 'a2', 'b2']) this[k]?.dispose();
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }; this.rt = new THREE.WebGLRenderTarget(B, H, { ...o, depthBuffer: true, samples: this.guete >= 1 ? 4 : 0 }); const t = (n) => new THREE.WebGLRenderTarget(Math.max(1, B >> n), Math.max(1, H >> n), o); this.setzeSk(this.sk); this.a1 = t(2); this.b1 = t(2); this.a2 = t(4); this.b2 = t(4);
  }
  setzeGuete(g) { if (g === this.guete) return; this.guete = g; this.groesse(this.b, this.h); }
  setzeSk(x) { this.sk = Math.max(.55, Math.min(1, x)); const w = Math.round(this.rt.width * this.sk), h = Math.round(this.rt.height * this.sk); this.rt.viewport.set(0, 0, w, h); this.rt.scissor.set(0, 0, w, h); this.rt.scissorTest = this.sk < 1; for (const m of [this.hell, this.ende]) m.uniforms.uSk.value.set(w / this.rt.width, h / this.rt.height); }
  pass(m, ziel) { this.quad.material = m; this.r.setRenderTarget(ziel); this.r.render(this.sz, this.kam); }
  zeichne(paare, zeit) {
    const r = this.r; r.info.reset(); r.setRenderTarget(this.rt); r.setClearColor(0x05080a, 1); r.clear(); for (const [s, k] of paare) { r.clearDepth(); r.render(s, k); }
    const h = this.hell.uniforms, w = this.weich.uniforms, e = this.ende.uniforms; h.t.value = this.rt.texture; h.px.value.set(1 / this.rt.width, 1 / this.rt.height); this.pass(this.hell, this.a1);
    const zwei = (a, b, k) => { w.t.value = a.texture; w.d.value.set(k / a.width, 0); this.pass(this.weich, b); w.t.value = b.texture; w.d.value.set(0, k / a.height); this.pass(this.weich, a); }; zwei(this.a1, this.b1, 1); w.t.value = this.a1.texture; w.d.value.set(0, 0); this.pass(this.weich, this.a2); zwei(this.a2, this.b2, 1); if (this.guete > 0) zwei(this.a2, this.b2, 2);
    e.t.value = this.rt.texture; e.s1.value = this.a1.texture; e.s2.value = this.a2.texture; e.uZ.value = zeit % 7; this.pass(this.ende, null);
  }
}
