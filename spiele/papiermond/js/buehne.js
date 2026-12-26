// Die Bühne: zeichnet mit der Grafikkarte (WebGL 2, ohne Bibliothek).
// Alle Maße kommen in CSS-Pixeln herein. Farben sind vormultipliziert.
import { faserBild } from './malen.js';
import * as E from './einfach.js';

let gl = null, ohne = false, W = 1, H = 1, P = 1;
const programme = {}, texturen = new Map();
let viereck = null, netz = null, netzPuffer = null, punkte = null;

const KOPF = `#version 300 es
precision highp float; precision highp int;
`;
const RAUSCH = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float rausch(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float wolke(vec2 p){ return rausch(p)*.55+rausch(p*2.1+7.)*.28+rausch(p*4.3+3.)*.17; }
`;
const NACH = `vec4 nach(vec2 p,float w){ vec2 n=p/uWH*2.-1.; return vec4(n.x*w,-n.y*w,0.,w); }`;

const QUELLEN = {
  // Ein Bild an beliebiger Stelle, geneigt, gewiegt, beleuchtet
  bild: [`uniform vec2 uWH,uO; uniform vec4 uM,uT; uniform float uWieg; in vec2 a; out vec2 v; ${NACH}
    void main(){ v=uT.xy+a*uT.zw; vec2 p=uO+a.x*uM.xy+a.y*uM.zw; float h=1.-a.y; p.x+=uWieg*h*h; p.y+=abs(uWieg)*h*h*.12; gl_Position=nach(p,1.); }`,
  `uniform sampler2D uB; uniform vec4 uFarbe; uniform vec3 uDazu; uniform float uPlus; in vec2 v; out vec4 o;
    void main(){ vec4 t=texture(uB,v); t.rgb=t.rgb*uFarbe.rgb+uDazu*t.a; t*=uFarbe.a; t.a*=1.-uPlus; o=t; }`],
  // Boden aus gestapelten Papierlagen. uStufe: welche Lage gerade gezeichnet wird
  boden: [`uniform vec2 uWH; uniform float uOben; in vec2 a; out vec2 p; void main(){ p=vec2(a.x*uWH.x,mix(uOben,uWH.y,a.y)); vec2 n=p/uWH*2.-1.; gl_Position=vec4(n.x,-n.y,0.,1.); }`,
  `uniform sampler2D uHoehe,uDekor,uUmland,uLicht,uFaser,uWasser; uniform vec3 uTief,uGrund,uHell,uDunst,uMond,uNass; uniform vec2 uO; uniform float uVon,uBis,uLagen,uDicke,uLeucht,uRund,uKipp,uZeit,uZeiger,uDunkel,uR,uQ,uPer,uP,uSee,uLampe; in vec2 p; out vec4 o; ${RAUSCH}
    float hoehe(vec2 g){ return min(texture(uHoehe,g/6.8+.5).r*uLagen,uLagen+.4); }
    // Welcher Punkt des Landes liegt unter diesem Bildpunkt, wenn die Lage auf Höhe z liegt?
    vec2 grund(float z){ float Y=(p.y-uO.y)/uR,k=uPer*uKipp,y=(Y+z*uKipp)/max(.02,mix(1.,uQ,uKipp)+Y*k); return vec2((p.x-uO.x)/uR*(1.-y*k),y); }
    float deckung(vec2 g,float roh,float l){ float d=roh-l; if(d>.5) return 1.; if(d<-.12) return 0.; float s=1./(1.-g.y*uPer*uKipp),fx=1./(uR*s*uP),fy=fx/(mix(1.,uQ,uKipp)*s); const float e=.02;
      vec2 st=vec2(texture(uHoehe,(g+vec2(e,0.))/6.8+.5).r-texture(uHoehe,(g-vec2(e,0.))/6.8+.5).r,texture(uHoehe,(g+vec2(0.,e))/6.8+.5).r-texture(uHoehe,(g-vec2(0.,e))/6.8+.5).r)*uLagen/(2.*e); float w=max(abs(st.x)*fx+abs(st.y)*fy,.004); return clamp(d/w+.5,0.,1.); }
    vec3 licht(vec3 f,vec2 g,float r,bool rand){
      vec3 dunkel=f*mix(vec3(1.),vec3(.34,.42,.56),uDunkel); float hof=exp(-dot(g*vec2(.62,.8),g*vec2(.62,.8)))*uRund; vec3 c=dunkel*(1.+hof*1.1*uMond)+uMond*hof*.035;
      if(uLampe>0.) c+=(f*1.5+vec3(.02,.016,.008))*mix(uMond,vec3(1.),.35)*uLampe*(exp(-max(0.,r-.9)*1.5)*.9+.1);
      float fern=smoothstep(.8,3.2,-g.y)*uKipp; c=mix(c,uDunst,fern*.86); c*=1.-smoothstep(1.1,3.2,g.y)*.55*uKipp; return c*(1.-smoothstep(1.02,3.3,r)*.5*(1.-uKipp)); }
    vec3 flaeche(vec2 g,float roh,float l){
      // Schatten der höheren Lagen, Licht kommt von oben links
      float sch=0.; if(l<uLagen) for(int i=1;i<=6;i++) sch+=step(l+1.,hoehe(g+vec2(-.5,-.86)*float(i)*.0085)); sch/=6.;
      float k=l/uLagen,r=length(g),kante=1.-smoothstep(0.,.05,roh-l);
      vec3 f=mix(uTief,uGrund,k); f*=.9+.2*mod(l,2.); f=mix(f,uHell,smoothstep(.86,1.,k)*.34);
      bool land=r<1.07&&l>uLagen-.5;
      if(land){ // flache Lagen aus hellerem Papier, darauf die Spuren früherer Nächte
        float i=texture(uHoehe,g/6.8+.5).g,a=smoothstep(-.004,.004,i-.52),b=smoothstep(-.004,.004,i-.62),s1=smoothstep(.03,.0,.52-i)*(1.-a)+smoothstep(.03,0.,.62-i)*(1.-b)*a; f=mix(f,uHell,a*.17+b*.16); f*=1.-s1*.2;
        vec4 d=texture(uDekor,g/2.12+.5); f=f*(1.-d.a)+d.rgb; }
      else if(uKipp<.98&&max(abs(g.x),abs(g.y))<3.34){ vec4 d=texture(uUmland,g/6.7+.5)*(1.-uKipp); f=f*(1.-d.a)+d.rgb; }
      vec4 fa=texture(uFaser,g*1.7); f=mix(f,f*(.7+fa.rgb*.6),min(1.,fa.a*2.2)); f*=1.-sch*.55; f+=kante*uHell*.13*(1.-uKipp*.4);
      // Licht: ein Rest Mondschein überall, dazu die Flecken durch die Löcher
      vec2 lt=r<1.?texture(uLicht,g*.5+.5).rg*smoothstep(1.,.965,r):vec2(0.); float s=lt.r,dz=fract(uZeiger-fract(atan(g.y,g.x)/6.28318+1.25)),blitz=uZeiger<0.?0.:exp(-dz*22.)*step(dz,.5);
      if(uSee>.5&&land){ float nass=texture(uWasser,g/2.08+.5).a,well=rausch(vec2(g.x*9.+uZeit*.2,g.y*34.-uZeit*.35)),gl2=smoothstep(.66,.8,well); f=mix(f,uNass*(.75+.5*well),nass*.9); f+=nass*gl2*uMond*(.06+uRund*.16+s*uLeucht*.8); }
      vec3 c=licht(f,g,r,false)+(f*.8+vec3(.05,.038,.018))*uMond*lt.g*uLeucht*.7;
      vec3 an=(mix(f,vec3(dot(f,vec3(.35))),.25)*2.5+vec3(.2,.155,.075))*uMond; an*=1.+blitz*.7; an/=1.+an*.42; return mix(c,max(an,c),s*uLeucht); }
    void main(){
      vec4 ganz=vec4(0.); // von der obersten Lage nach unten, bis nichts mehr durchscheint
      for(float l=uBis;l>=uVon;l-=1.){ float z=(l-uLagen)*uDicke;
        for(int e=0;e<3;e++){ if(e>0&&(l<.5||uKipp<.02)) break; vec2 g=grund(z-uDicke*.36*float(e)); if(uKipp>.5&&g.y<-3.38) continue; float roh=hoehe(g),d=deckung(g,roh,l); if(d<.01) continue;
          d*=mix(1.,smoothstep(3.3,2.35,-g.y),uKipp); vec3 c=e==0?flaeche(g,roh,l):licht(mix(uTief,uGrund,l/uLagen)*.4,g,length(g),true); ganz+=(1.-ganz.a)*d*vec4(c,1.); if(ganz.a>.985) break; }
        if(ganz.a>.985) break; }
      if(ganz.a<.01) discard; ganz.rgb+=(hash(gl_FragCoord.xy)-.5)/200.*ganz.a; o=ganz; }`],
  // Gewölbtes Papier: Punkte kommen fertig berechnet aus papier.js (p.w: Höhe über dem Tisch)
  papier: [`uniform vec2 uWH,uVers,uHub; in vec4 p; in vec4 q; out vec2 v; out vec2 l; out float h; ${NACH} void main(){ v=q.xy; l=q.zw; h=p.w; gl_Position=nach(p.xy+uVers+uHub*p.w,p.z); }`,
  `uniform sampler2D uB,uFaser,uUnten; uniform vec4 uFarbe; uniform float uSchatten,uBias,uZwei; in vec2 v; in vec2 l; in float h; out vec4 o;
    void main(){ vec2 e=min(v,1.-v); if(min(e.x,e.y)<0.) discard; if(uSchatten>0.){ float t=textureLod(uB,v,uBias+h*3.).a*smoothstep(0.,.05,min(e.x,e.y)); o=vec4(0.,0.,0.,t*uSchatten/(1.+h*1.6)); return; }
      vec4 t=mix(texture(uB,v),texture(uUnten,v),step(.5,l.y)*uZwei); vec3 c=t.rgb;
      if(l.y>.5&&uZwei<.5){ vec3 g=mix(c,vec3(dot(c,vec3(.36,.5,.14))),.35)*vec3(.95,.87,.76); vec4 f=texture(uFaser,v*3.1); c=mix(g,g*(.8+.4*f.rgb),f.a*3.); }
      c*=min(l.x,1.04); c+=t.a*max(0.,l.x-1.04)*.12; o=vec4(c*uFarbe.rgb,t.a)*uFarbe.a; }`],
  // Der Mond im Gegenlicht
  mond: [`uniform vec2 uWH,uO; uniform float uG,uDreh; in vec2 a; out vec2 v; out vec2 m; ${NACH} void main(){ v=a; m=(a*2.-1.)*1.04; float c=cos(uDreh),s=sin(uDreh); vec2 d=(a-.5)*uG; gl_Position=nach(uO+vec2(d.x*c-d.y*s,d.x*s+d.y*c),1.); }`,
  `uniform sampler2D uB,uLicht; uniform vec3 uMond; uniform float uHell,uZeiger,uKraft,uNacht; in vec2 v,m; out vec4 o;
    void main(){ vec4 t=texture(uB,v); float r=length(m); vec2 lt=r<1.?texture(uLicht,m*.5+.5).rg:vec2(0.);
      float wink=fract(atan(m.y,m.x)/6.28318+1.25), dz=fract(uZeiger-wink), an=uZeiger<0.?0.:step(dz,.5), fahne=exp(-dz*20.)*an, linie=smoothstep(.0035/max(r,.08),0.,dz)*an*step(r,.985);
      vec3 pap=t.rgb/max(t.a,.001);
      vec3 satt=pap*pap*mix(pap,vec3(.8,.74,.62),.4); vec3 gegen=satt*mix(vec3(.62,.37,.2),uMond*.5,.22)*(.6+.75*exp(-r*r*1.9)); gegen+=pap*mix(vec3(1.,.66,.34),uMond,.4)*(lt.g*.62+pow(lt.r,1.4)*.4)*uKraft; gegen*=1.-.35*smoothstep(.9,1.,r);
      vec3 c=mix(pap*mix(vec3(1.),vec3(.2,.24,.33)*(1.15-.5*m.y),uNacht),gegen,uHell); c+=uMond*pap*(fahne*.3+linie*.75)*uHell;
      vec3 kern=mix(uMond,vec3(1.,.99,.95),.72)*(1.02-.1*r*r)+uMond*fahne*.35;
      float loch=(1.-t.a)*smoothstep(1.,.992,r); vec3 raus=mix(vec3(.02,.05,.1),kern,uHell);
      o=vec4(c*t.a+raus*loch*step(.001,uHell)*uHell,max(t.a,loch*uHell)); }`],
  // Lichtbündel: jeder Punkt schaut, durch welche Löcher das Licht zu ihm kommt
  strahl: [`uniform vec2 uWH; in vec2 a; out vec2 p; void main(){ p=a*uWH; gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.); }`,
  `uniform sampler2D uLicht; uniform vec2 uVon,uNach; uniform float uK,uR,uQ,uPer; uniform vec3 uMond; in vec2 p; out vec4 o; ${RAUSCH}
    void main(){ float sum=0.; float j=hash(gl_FragCoord.xy); const float N=40.;
      for(float i=0.;i<N;i++){ float t=(i+j)/N; float A=mix(uVon.y,uNach.y,t),B=(1.-t)*uK,C=t*uR*uQ; float a=-B*uPer,b=B+C-(A-p.y)*uPer,c=A-p.y; float d=b*b-4.*a*c; if(d<0.) continue; float v=abs(a)<1e-4?-c/b:(-b+sqrt(d))/(2.*a); float s=1./(1.-v*uPer); float X=mix(uK,uR*s,t); float u=(p.x-mix(uVon.x,uNach.x,t))/X; if(u*u+v*v<1.) sum+=texture(uLicht,vec2(u,v)*.5+.5).r*(1.25-t)*(.35+.65*smoothstep(0.,.12,t)); }
      float k=sum/N; k=1.-exp(-k*4.2); o=vec4(mix(uMond*vec3(1.,.95,.84),vec3(1.,.9,.72),.4)*k,0.); }`],
  // Schwebestaub in den Lichtbündeln und Sterne
  staub: [`uniform sampler2D uLicht; uniform vec2 uWH,uVon,uNach; uniform float uK,uR,uQ,uPer,uZeit,uP,uStark; in vec4 a; out float h; ${NACH}
    void main(){ float t=fract(a.z+uZeit*(.012+a.w*.02)); vec2 m=a.xy+vec2(sin(uZeit*.3+a.z*40.),cos(uZeit*.23+a.w*50.))*.02; float s=1./(1.-m.y*uPer); vec2 p=mix(uVon+m*uK,uNach+vec2(m.x*uR*s,m.y*uR*uQ*s),t); h=texture(uLicht,m*.5+.5).r*uStark*sin(t*3.1416)*(.5+.5*sin(uZeit*1.7+a.w*60.)); gl_Position=nach(p,1.); gl_PointSize=(1.4+a.w*2.6)*uP; }`,
  `uniform vec3 uMond; in float h; out vec4 o; void main(){ float d=length(gl_PointCoord-.5); o=vec4(mix(uMond,vec3(1.),.5)*h*smoothstep(.5,.0,d),0.); }`],
  sterne: [`uniform vec2 uWH,uO; uniform float uZeit,uP,uStark; in vec4 a; out float h; ${NACH} void main(){ h=(.35+.65*a.z)*(.72+.28*sin(uZeit*(.6+a.w*1.8)+a.z*70.))*uStark; gl_Position=nach(a.xy*uWH+uO,1.); gl_PointSize=(1.+a.z*a.z*2.6)*uP; }`,
  `uniform vec3 uMond; in float h; out vec4 o; void main(){ float d=length(gl_PointCoord-.5); o=vec4(mix(vec3(.85,.9,1.),uMond,.4)*h*smoothstep(.5,.1,d),0.); }`],
  // Grasbüschel: viele kleine Bilder auf einmal
  halme: [`uniform vec2 uWH,uO; uniform float uR,uQ,uPer,uKipp,uZ,uZeit,uGr; in vec2 a; in vec4 i; in vec4 k; out vec2 v; out vec2 g; ${NACH}
    void main(){ g=i.xy; float s=1./(1.-i.y*uPer*uKipp); vec2 f=uO+vec2(i.x*uR*s,i.y*uR*mix(1.,uQ,uKipp)*s-(uZ+k.z)*uR*uKipp*s); float gr=i.z*uGr*s, h=1.-a.y; float w=sin(uZeit*1.1+i.x*3.+i.y*2.+k.w*6.)*.07+sin(uZeit*2.3+k.w*20.)*.025; vec2 p=f+vec2((a.x-.5)*gr*(k.x>.5?-1.:1.)+w*gr*h*h,-h*gr*uKipp); v=vec2((i.w+a.x)/8.,a.y); gl_Position=nach(p,1.); }`,
  `uniform sampler2D uB,uLicht; uniform vec3 uMond; uniform float uLeucht,uDunkel,uStark,uRund; in vec2 v,g; out vec4 o; void main(){ vec4 t=texture(uB,v); float r=length(g); vec2 l=r<1.?texture(uLicht,g*.5+.5).rg:vec2(0.); vec3 c=t.rgb*mix(vec3(1.),vec3(.34,.42,.56),uDunkel)*(1.+uRund*exp(-r*r*.5)); c+=(t.rgb*1.1+vec3(.3,.25,.12)*t.a)*uMond*(l.r*1.+l.g*.3)*uLeucht; c*=1.-smoothstep(1.1,3.,r)*.5; o=vec4(c,t.a)*uStark; }`],
  flach: [`uniform vec2 uWH; in vec2 a; void main(){ gl_Position=vec4(a*2.-1.,0.,1.); }`, `uniform vec4 uFarbe; out vec4 o; void main(){ o=vec4(uFarbe.rgb*uFarbe.a,uFarbe.a); }`]
};

function bauen(name) {
  const p = gl.createProgram(), [vs, fs] = QUELLEN[name];
  for (const [art, q] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(art); gl.shaderSource(s, KOPF + q); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${gl.getShaderInfoLog(s)}`);
    gl.attachShader(p, s);
  }
  ['a', 'i', 'k'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'q');
  if (!vs.includes('in vec4 p;')) { gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'i'); gl.bindAttribLocation(p, 2, 'k'); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${gl.getProgramInfoLog(p)}`);
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const x = gl.getActiveUniform(p, i); u[x.name] = { ort: gl.getUniformLocation(p, x.name), art: x.type }; }
  return { p, u };
}
function setzen(name, werte) {
  const pr = programme[name] ||= bauen(name); gl.useProgram(pr.p); let einheit = 0;
  for (const n in pr.u) {
    const { ort, art } = pr.u[n], w = n === 'uWH' ? [W, H] : n === 'uP' ? P : werte[n];
    if (art === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + einheit); gl.bindTexture(gl.TEXTURE_2D, w || leer()); gl.uniform1i(ort, einheit++); }
    else if (art === gl.FLOAT) gl.uniform1f(ort, w ?? 0);
    else if (art === gl.FLOAT_VEC2) gl.uniform2fv(ort, w || [0, 0]);
    else if (art === gl.FLOAT_VEC3) gl.uniform3fv(ort, w || [0, 0, 0]);
    else if (art === gl.FLOAT_VEC4) gl.uniform4fv(ort, w || [1, 1, 1, 1]);
  }
}
let leerT = null;
const leer = () => leerT ||= daten(1, 1, new Uint8Array([0, 0, 0, 0]));

// ---------- Aufbau ----------
export function starten(canvas, mitGl = true) {
  gl = mitGl ? canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'default', preserveDrawingBuffer: false }) : null;
  if (!gl) { ohne = true; return E.starten(canvas); } // keine Grafikkarte: einfacher zeichnen, aber spielen
  aufbauen(); return true;
}
export function aufbauen() { if (ohne) return E.aufbauen(...arguments); // auch nach verlorenem Zusammenhang
  for (const k in programme) delete programme[k]; texturen.clear(); leerT = null;
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  viereck = gl.createVertexArray(); gl.bindVertexArray(viereck); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  viereck.puffer = b;
  netz = gl.createVertexArray(); gl.bindVertexArray(netz); netzPuffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, netzPuffer); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); }
  gl.bindVertexArray(null);
}
export const sparsam = () => ohne; // ohne Grafikkarte kostet jeder Zug viel
export const verloren = () => !ohne && gl.isContextLost();
export const schaerfe = () => ohne ? E.schaerfe() : P;
export function groesse(w, h, p) { if (ohne) return E.groesse(...arguments); W = w; H = h; P = p; gl.canvas.width = Math.round(w * p); gl.canvas.height = Math.round(h * p); gl.viewport(0, 0, gl.canvas.width, gl.canvas.height); }

// ---------- Texturen ----------
function daten(b, h, d, halb) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  if (halb) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, b, h, 0, gl.RG, gl.FLOAT, d); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, b, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t;
}
export function feld(n, f) { if (ohne) return E.feld(n, f); const t = daten(n, n, f, true); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.MIRRORED_REPEAT); return t; } // zwei Gleitkommawerte je Punkt; am Rand gespiegelt, damit die Welt nicht aufhört
export function tex(c, { kachel = false, klein = true } = {}) { if (ohne) return E.tex(...arguments); // Leinwand -> Textur, gemerkt
  let t = texturen.get(c); if (t) return t;
  t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, klein ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  const w = kachel ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); if (klein) gl.generateMipmap(gl.TEXTURE_2D);
  texturen.set(c, t); return t;
}
export function weg(...l) { if (ohne) return E.weg(...arguments); for (const c of l) { if (!c) continue; const t = texturen.get(c); if (t) { gl.deleteTexture(t); texturen.delete(c); } } }
export const wegT = t => t && !ohne && gl.deleteTexture(t);
export const faser = () => ohne ? E.faser() : tex(faserBild(), { kachel: true });

// ---------- Zeichnen ----------
export function leeren(r, g, b) { if (ohne) return E.leeren(...arguments); gl.clearColor(r, g, b, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
const quad = () => { gl.bindVertexArray(viereck); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
const GANZ = [0, 0, 1, 1], WEISS = [1, 1, 1, 1], NULL3 = [0, 0, 0];
// x, y: linke obere Ecke bei dreh = 0; mitte: Drehpunkt relativ (0..1)
export function bild(c, x, y, b, h, { a = 1, farbe = null, dazu = NULL3, plus = 0, wieg = 0, dreh = 0, mx = .5, my = .5, teil = GANZ, spiegel = false } = {}) { if (ohne) return E.bild(...arguments);
  const co = Math.cos(dreh), s = Math.sin(dreh), sb = spiegel ? -b : b, px = x + b * mx, py = y + h * my;
  const M = [sb * co, sb * s, -h * s, h * co], ux = spiegel ? 1 - mx : mx;
  setzen('bild', { uB: c instanceof WebGLTexture ? c : tex(c), uO: [px - ux * M[0] - my * M[2], py - ux * M[1] - my * M[3]], uM: M, uT: teil, uFarbe: farbe ? [farbe[0], farbe[1], farbe[2], a] : [1, 1, 1, a], uDazu: dazu, uPlus: plus, uWieg: wieg }); quad();
}
export function fuellen(r, g, b, a) { if (ohne) return E.fuellen(...arguments); setzen('flach', { uFarbe: [r, g, b, a] }); quad(); }
export function boden(u) { if (ohne) return E.boden(...arguments); setzen('boden', { uFaser: faser(), uP: P, ...u }); quad(); }
export function mond(u) { if (ohne) return E.mond(...arguments); setzen('mond', u); quad(); }
export function strahl(u) { if (ohne) return E.strahl(...arguments); gl.disable(gl.BLEND); setzen('strahl', u); quad(); gl.enable(gl.BLEND); }
export function streifen(punkteListe, n, u) { if (ohne) return E.streifen(...arguments); gl.bindVertexArray(netz); gl.bindBuffer(gl.ARRAY_BUFFER, netzPuffer); gl.bufferData(gl.ARRAY_BUFFER, punkteListe, gl.DYNAMIC_DRAW); setzen('papier', u); gl.bindVertexArray(netz); gl.drawArrays(gl.TRIANGLE_STRIP, 0, n); }
export function streifenNochmal(n, u) { if (ohne) return E.streifenNochmal(...arguments); setzen('papier', u); gl.bindVertexArray(netz); gl.drawArrays(gl.TRIANGLE_STRIP, 0, n); }

// Punktwolke (Sterne, Staub) und Büschel: einmal hochladen, oft zeichnen
export function wolke(werte) { if (ohne) return E.wolke(...arguments); const v = gl.createVertexArray(); gl.bindVertexArray(v); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, werte, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return { v, b, n: werte.length / 4 }; }
export function wolkeZeichnen(name, w, u) { if (ohne) return E.wolkeZeichnen(...arguments); setzen(name, u); gl.bindVertexArray(w.v); gl.drawArrays(gl.POINTS, 0, w.n); }
export function bueschel(werte) { if (ohne) return E.bueschel(...arguments); const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, viereck.puffer); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, werte, gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i + 1, 1); } gl.bindVertexArray(null); return { v, b, n: werte.length / 8 }; }
export function bueschelZeichnen(w, u, von = 0, bis = w.n) { if (ohne) return E.bueschelZeichnen(...arguments); if (bis <= von) return; setzen('halme', u); gl.bindVertexArray(w.v); if (von) { gl.bindBuffer(gl.ARRAY_BUFFER, w.b); for (const i of [0, 1]) gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 32, von * 32 + i * 16); } gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bis - von); if (von) for (const i of [0, 1]) gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 32, i * 16); }
export const wolkeWeg = w => { if (w && !ohne) { gl.deleteBuffer(w.b); gl.deleteVertexArray(w.v); } };

// Zwischenbild: einmal rechnen, dann nur noch einblenden
export function zwischenbild(b, h) { if (ohne) return E.zwischenbild(...arguments); const t = daten(b, h, null), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, b, h }; }
export function hinein(z, malen) { if (ohne) return E.hinein(...arguments); gl.bindFramebuffer(gl.FRAMEBUFFER, z.f); gl.viewport(0, 0, z.b, z.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); malen(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gl.canvas.width, gl.canvas.height); }
export const zwischenbildWeg = z => { if (ohne) return E.zwischenbildWeg(z); if (z) { gl.deleteTexture(z.t); gl.deleteFramebuffer(z.f); } };
// Der Inhalt eines Zwischenbilds steht auf dem Kopf
export const KOPFUEBER = [0, 1, 1, -1];
void punkte; void WEISS;
