// Glas malen: ein Drehkörper im Fragment-Shader. Glut, dünne Wände, Spiegel, Relief und Bemalung aus einem Profil.
import { FORM } from './formen.js';
const TB = 128;
// Relief und Bemalung je Form: r = Reliefart (1 Rippen, 2 Schuppen, 3 Rauten, 4 Noppen, 5 Furchen), n = Anzahl, a = Stärke,
// z = [ab, Farbe] zweite Farbe ab Anteil der Länge (oder bis, wenn negativ), au = Augen, s = Schneekappe
export const SCHMUCK = {
  nuss: { r: 5, n: 7, a: .5 }, apfel: { bl: 1 }, eichel: { r: 2, n: 14, a: .35, bis: .38, z: [-.4, [.36, .22, .1]] }, zapfen: { r: 2, n: 9, a: .55 }, pilz: { z: [.47, [.93, .88, .78]], pt: 1 }, gurke: { r: 4, n: 9, a: .5 },
  kuerbis: { r: 1, n: 8, a: .55 }, ananas: { r: 3, n: 8, a: .5, ab: .33, z: [-.33, [.12, .4, .16]] }, traube: { r: 4, n: 6, a: .8 }, tanne: { s: 1 }, schneemann: { z: [0, [.93, .95, .98]], au: 2 }, eule: { r: 2, n: 10, a: .35, ab: .45, au: 1 },
  ballon: { r: 1, n: 10, a: .22, st: 1 }, laterne: { r: 1, n: 6, a: .3 }, zitrone: { r: 4, n: 16, a: .16 }, zwiebel: { r: 1, n: 14, a: .16 }, rakete: { z: [-.17, [.8, .12, .1]], ri: 1 }, zeppelin: { r: 1, n: 12, a: .14, ri: 1 }, glocke: { ri: 1 }, kreisel: { ri: 1 }, kanne: { ri: 1 }, radio: { r: 3, n: 10, a: .4, bis: .4 },
  rolle: { r: 1, n: 1, a: 0, ri: 1 }, schelle: { ri: 1 }, turm: { z: [.5, [.82, .84, .88]] }, disko: { r: 3, n: 16, a: .9 }, eis: { z: [.42, [.72, .45, .18]], r: 3, n: 7, a: .4, ab: .42 }, leuchtturm: { ri: 1, z: [.86, [.2, .22, .26]] }, kaktus: { r: 1, n: 12, a: .5, bis: .66, z: [.66, [.72, .3, .14]] }, avocado: { r: 4, n: 22, a: .12 }, wichtel: { z: [.46, [.93, .84, .74]], au: 1 },
  eiszapfen: { r: 1, n: 5, a: .3, wi: 5 }, spitze: { r: 1, n: 8, a: .25, wi: 4 }, komet: { st: 2 },
};
export const TON = { rot: [.86, .055, .05], gold: [1.0, .60, .13], gruen: [.05, .46, .16], blau: [.06, .19, .78], silber: [.88, .92, .97] };
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform sampler2D P;uniform float L,Rm,H,dreh,spiegel,zeit,px,heiz,kerz;uniform vec3 ton;uniform vec4 re,re2;uniform vec4 zwei;uniform vec4 mu;uniform vec4 extra;uniform vec2 lampe;
vec4 tx(float i){return texture2D(P,vec2((i+.5)/${TB}.,.25));}vec4 ty(float i){return texture2D(P,vec2((i+.5)/${TB}.,.75));}
float rr(float i){vec4 a=tx(clamp(i,0.,${TB - 1}.));return (a.x*255.*256.+a.y*255.)/65535.*.5;}
float R(float x){float f=clamp(x/L,0.,1.)*${TB - 1}.,i=floor(f);return mix(rr(i),rr(i+1.),f-i);}
vec2 tw(float x){float f=clamp(x/L,0.,1.)*${TB - 1}.,i=floor(f);return mix(ty(i).xy,ty(min(i+1.,${TB - 1}.)).xy,f-i)*vec2(2.,4.);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float kasten(vec2 p,vec2 b,float w){vec2 d=smoothstep(b+w,b-w,abs(p));return d.x*d.y;}
vec3 env(vec3 d){ // die Stube, wie sie sich im Glas spiegelt
 float o=d.y*.5+.5;vec3 c=mix(vec3(.060,.034,.022),vec3(.17,.13,.115),smoothstep(.1,.95,o));
 c+=vec3(.62,.54,.48)*smoothstep(.62,.0,length((d.xy-vec2(.12,.62))*vec2(.75,1.5)))+vec3(.16,.19,.27)*smoothstep(.45,.95,-d.x);c+=vec3(.20,.10,.038)*smoothstep(.35,-.7,d.y)*(1.+heiz*1.8);
 vec2 f=vec2(d.x+.52,d.y-.40);float w=kasten(f,vec2(.17,.25),.02)*(1.-smoothstep(.016,.0,abs(f.x))*.9)*(1.-smoothstep(.016,.0,abs(f.y+.03))*.9);
 c+=w*vec3(.75,.98,1.35)*step(0.,d.z+.5);
 c+=vec3(1.5,.85,.34)*smoothstep(.10,.0,length(d.xy-vec2(.55,.52)));c+=vec3(.5,.24,.08)*smoothstep(.55,.0,length(d.xy-vec2(.55,.52)));
 c+=kerz*vec3(1.5,.8,.3)*(smoothstep(.055,.0,length(d.xy-vec2(-.2,-.35)))+smoothstep(.05,.0,length(d.xy-vec2(.33,-.1)))+smoothstep(.045,.0,length(d.xy-vec2(-.7,-.05)))+smoothstep(.04,.0,length(d.xy-vec2(.72,-.42))));
 vec2 l=d.xy-lampe;c+=heiz*vec3(.45,.65,1.25)*smoothstep(.30,.0,length(l*vec2(1.6,.8)));
 return c;}
vec3 glut(float T){float t=clamp((T-.22)/1.0,0.,1.3);return vec3(1.55*smoothstep(.0,.55,t),.95*smoothstep(.22,1.05,t)*t,.55*smoothstep(.72,1.35,t))*(t*t*1.35+t*.35);}
vec3 regenbogen(float x){return .5+.5*cos(6.2831*(x+vec3(0.,.33,.67)));}
void main(){
 float x=(v.x*.5+.5)*(L+2.*H)-H,y=v.y*Rm;float r=R(x);
 float inx=smoothstep(-px,px,min(x,L-x));float kante=smoothstep(r+px*.8,r-px*.8,abs(y));float a=kante*inx;if(a<.004){gl_FragColor=vec4(0.);return;}
 float e=L/90.;float sl=(R(x+e)-R(x-e))/(2.*e);sl=clamp(sl,-6.,6.);float ny=clamp(y/max(r,1e-4),-1.,1.),nz=sqrt(max(0.,1.-ny*ny));
 float ph=asin(ny)+dreh;float u=x/L;vec3 n=normalize(vec3(-sl,ny,nz+.02));
 float art=re.x,cnt=re.y,am=re.z*spiegel;float gb=(u>=re2.x&&u<=re2.y)?1.:0.;am*=gb;vec2 dn=vec2(0.);float hoehe=0.;float ph2=ph+re2.z*u;
 if(art>.5&&art<1.5){float s=sin(ph2*cnt);dn.y=cos(ph2*cnt)*am;hoehe=s;}
 else if(art<2.5&&art>1.5){float q=u*L/.045*(cnt/9.);float row=floor(q);float cph=ph*cnt*.5/3.1416+mod(row,2.)*.5;vec2 c=vec2(fract(q),fract(cph)-.5);float d=length(vec2((c.x-.05)*.9,c.y*1.3));dn.x=-(c.x-.3)*am*1.8;dn.y=c.y*am*2.6;hoehe=1.-d*2.;}
 else if(art<3.5&&art>2.5){float q=u*L/.11*cnt/8.*3.1416,w=ph*cnt*.5;float s1=sin(q*2.+w*2.),s2=sin(q*2.-w*2.);dn=vec2(cos(q*2.+w*2.)*s2+cos(q*2.-w*2.)*s1,cos(q*2.+w*2.)*s2-cos(q*2.-w*2.)*s1)*am;hoehe=s1*s2;}
 else if(art<4.5&&art>3.5){float q=u*L/.05*cnt/9.;float row=floor(q);vec2 c=vec2(fract(q)-.5,fract(ph*cnt/6.2832*1.6+mod(row,2.)*.5)-.5);float d=length(c);float k=smoothstep(.5,.0,d);dn=c*k*am*4.;hoehe=k*2.-1.;}
 else if(art>4.5){float w=no(vec2(ph*2.5,u*9.))*1.6+no(vec2(ph*6.,u*22.))*.8;float s=sin(ph*cnt+w*4.);dn=vec2(cos(u*30.+w*5.)*.5,cos(ph*cnt+w*4.))*am;hoehe=s;float naht=smoothstep(.12,.0,abs(sin(ph)));dn.y+=naht*am*1.2*sign(sin(ph));}
 n=normalize(n+vec3(dn.x,dn.y*nz,0.));
 vec3 N=H<-.5?n:vec3(n.x,-n.y,n.z);if(extra.x>.5)N=vec3(n.y,-n.x,n.z); // hängend: Achse senkrecht
 vec3 V=vec3(0.,0.,1.);float cosn=clamp(N.z,0.,1.);float fr=pow(1.-cosn,3.);vec3 rf=reflect(-V,N);vec3 e1=env(rf);
 vec2 t=tw(x);float T=t.x,w=t.y;
 // klares, heißes Glas
 vec3 klar;float ak;{
  vec3 nb=vec3(-N.xy*.8,N.z);vec3 e2=env(reflect(-V,nb));float rand=1.-cosn;float dick=clamp(w*.35,0.,1.);
  float streif=no(vec2(ph*3.,u*4.))*.5+no(vec2(ph*11.,u*3.+7.))*.5;
  vec3 koerper=vec3(.42,.62,.60)*(.10+.5*pow(rand,2.2))*(.7+.5*dick)*(.75+.5*streif);
  klar=koerper+e1*(.35+1.5*fr)+e2*.32;ak=clamp(.16+.10*dick+.75*pow(rand,1.7)+dot(e1,vec3(.35)),0.,1.);
  float duenn=smoothstep(.62,.16,w);klar+=regenbogen(w*2.6+cosn*.9+u*.6)*duenn*(.10+.55*rand)*.85;ak=clamp(ak+duenn*.25*rand,0.,1.);float warn=smoothstep(.36,.17,w);
  vec3 g=glut(T)*(.42+.58/(.35+cosn))*(.55+.45*clamp(w*.6,0.2,1.3))*(.86+.28*streif);klar+=g;ak=clamp(ak+dot(g,vec3(.5)),0.,1.);vec3 rb=regenbogen(w*4.+cosn*1.1+u*1.4+ph*.15+zeit*.35);klar=mix(klar,mix(vec3(.62,.66,.72),rb,.42)*(.75+.5*cosn),warn*.72);ak=max(ak,warn*.72);
 }
 // verspiegelt und bemalt
 vec3 sp;{
  vec3 f=ton;float matt=0.;if(zwei.w>-90.){bool z=zwei.w>=0.?u>=zwei.w:u<=-zwei.w;if(z){f=zwei.rgb;matt=.55;}}
  float gold=0.,schnee=0.;float m=mu.x;float rx=u+mu.y*.0;
  if(m>.5&&m<1.5){gold=smoothstep(.013,.006,abs(abs(u-mu.y)-.045))+smoothstep(.008,.003,abs(u-mu.y));}
  else if(m<2.5&&m>1.5){vec2 c=vec2((fract((u-.1)*mu.z*.7)-.5)*L/(mu.z*.7)/.03,(fract(ph/6.2832*mu.z*1.4+floor((u-.1)*mu.z*.7)*.5)-.5)*r*6.2832/(mu.z*1.4)/.03);gold=smoothstep(.36,.26,length(c))*step(.12,u)*step(u,.92);}
  else if(m<3.5&&m>2.5){float s=no(vec2(ph*9.,u*26.))*.6+no(vec2(ph*24.,u*60.))*.4;schnee=smoothstep(.30,.0,u-.10-s*.34)*smoothstep(.35,.6,s+.25-u*.2);}
  else if(m<4.5&&m>3.5){float zz=abs(fract(ph/6.2832*mu.z*2.)-.5)*.10;gold=smoothstep(.012,.005,abs(u-mu.y-zz+.025))+smoothstep(.012,.005,abs(u-mu.y+zz-.025));}
  else if(m<5.5&&m>4.5){float q=u*L/r*.0+ph*3.+u*mu.z*4.;gold=smoothstep(.93,.98,sin(q))*step(.08,u)*step(u,.95);}
  else if(m>5.5){vec2 c=vec2((u-mu.y)*L/.085,(fract(ph/6.2832*mu.z)-.5)*r*6.2832/mu.z/.085);float d=length(c),an=atan(c.y,c.x);schnee=smoothstep(.10,.04,abs(sin(an*3.))*d)*smoothstep(1.,.8,d)+smoothstep(.06,.02,abs(d-.55))*step(abs(sin(an*3.)),.35);schnee*=.9;}
  if(extra.y>.5&&extra.y<1.5){float q=fract(ph/6.2832*5.);float s=smoothstep(.02,.0,abs(q-.5)-.25);f=mix(f,vec3(1.,.82,.45),s*.75*step(u,.72));}
  if(extra.y>1.5){float s=sin(ph*8.+no(vec2(ph*3.,u*4.))*4.);gold=max(gold,smoothstep(.8,.95,s)*smoothstep(.42,.6,u)*.8);}
  if(extra.z>.5){gold=max(gold,smoothstep(.010,.005,abs(u-.60))+smoothstep(.010,.005,abs(u-.86))+smoothstep(.010,.005,abs(u-.24)));}
  if(extra.w>2.5){vec2 c=vec2(fract(u*9.)-.5,fract(ph/6.2832*7.+floor(u*9.)*.5)-.5);float d=smoothstep(.30,.24,length(c*vec2(1.,1.)))*step(u,.42);f=mix(f,vec3(.96,.93,.86),d);matt=max(matt,d*.5);}
  vec3 metall=e1*(f*2.0+.10)*(1.+.5*fr)+f*(.055+.10*cosn)*(1.+kerz*.7);metall+=fr*vec3(.10,.09,.08);
  metall*=.82+.22*hoehe*clamp(am*2.,0.,1.);
  vec3 lack=f*(.16+.42*clamp(dot(N,normalize(vec3(.45,.6,.65))),0.,1.)+.16*clamp(dot(N,normalize(vec3(-.6,.4,.5))),0.,1.)*vec3(.7,.85,1.2))+e1*.35;
  sp=mix(metall,lack,matt);
  vec3 go=vec3(1.,.72,.26)*(.18+.9*pow(clamp(dot(N,normalize(vec3(.4,.6,.7))),0.,1.),2.)+.5*e1.g);sp=mix(sp,go,clamp(gold,0.,1.));
  vec3 sn=vec3(.86,.92,1.)*(.24+.62*clamp(dot(N,normalize(vec3(.3,.7,.6))),0.,1.));sp=mix(sp,sn,clamp(schnee,0.,1.)*.92);
  sp*=.55+.45*smoothstep(.0,.35,cosn);
  if(extra.w>.5&&extra.w<2.5){float ey=extra.w<1.5?.28:.23;float ab=extra.w<1.5?.42:.30;float p1=ph-dreh+extra.x*.0;vec2 c1=vec2((u-ey)*L,(p1-ab)*r),c2=vec2((u-ey)*L,(p1+ab)*r);float g1=extra.w<1.5?.042:.012;float d=min(length(c1),length(c2));if(extra.w<1.5){sp=mix(sp,vec3(1.,.78,.3)*.8,smoothstep(g1,g1-.004,d));sp=mix(sp,vec3(.02),smoothstep(g1*.55,g1*.55-.004,d));sp+=smoothstep(.007,.003,min(length(c1-vec2(-.008,.008)),length(c2-vec2(-.008,.008))));float sb=length(vec2((u-ey-.07)*L*.7,p1*r));sp=mix(sp,vec3(.9,.5,.1),smoothstep(.016,.012,sb));}else{sp=mix(sp,vec3(.02),smoothstep(g1,g1-.004,d));for(int i=0;i<3;i++){float b=length(vec2((u-.44-float(i)*.13)*L,p1*r));sp=mix(sp,vec3(.03),smoothstep(.014,.010,b));}float na=length(vec2((u-ey-.035)*L,p1*r*.8));sp=mix(sp,vec3(.95,.38,.06),smoothstep(.013,.009,na));}}
 }
 vec3 c=mix(klar,sp,spiegel);float al=mix(ak,1.,spiegel);c=c/(1.+max(max(c.r,c.g),c.b)*.22);c=pow(max(c,0.),vec3(.80));
 al*=a;gl_FragColor=vec4(c*al,al);
}`;
export function machMaler() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
  let prog, U, tex, verloren = false; const daten = new Uint8Array(TB * 2 * 4);
  function bau() {
    prog = gl.createProgram(); for (const [t, q] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); }
    gl.linkProgram(prog); gl.useProgram(prog); U = {}; for (const k of 'P L Rm H dreh spiegel zeit px heiz kerz ton re re2 zwei mu extra lampe'.split(' ')) U[k] = gl.getUniformLocation(prog, k);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog); gl.useProgram(prog); for (const k in U) U[k] = gl.getUniformLocation(prog, k); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  }
  bau(); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); verloren = true; }); cv.addEventListener('webglcontextrestored', () => { verloren = false; bau(); maler.neu++; });
  /** p: {r,T,w} mit beliebiger Länge n, laenge L. o: {farbe, form, samen, spiegel, dreh, haengend, heiz, kerz, lampe}. s: Pixel je Einheit. */
  const maler = { neu: 0, cv, male(p, L, s, o = {}) {
    const n = p.r.length; let rm = .02; for (let i = 0; i < n; i++) rm = Math.max(rm, p.r[i]); rm += .012;
    for (let i = 0; i < TB; i++) { const f = i / (TB - 1) * (n - 1), a = Math.min(n - 2, f | 0), u = f - a, mix = q => q ? q[a] + (q[a + 1] - q[a]) * u : 0, r = Math.max(0, Math.min(65535, Math.round(mix(p.r) / .5 * 65535))); daten[i * 4] = r >> 8; daten[i * 4 + 1] = r & 255; daten[(TB + i) * 4] = Math.min(255, mix(p.T) / 2 * 255); daten[(TB + i) * 4 + 1] = Math.min(255, (p.w ? mix(p.w) : 1) / 4 * 255); }
    const H = .01, w = Math.ceil((L + 2 * H) * s), h = Math.ceil(2 * rm * s); if (verloren) return { w, h, rm, H };
    if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
    gl.viewport(0, cv.height - h, w, h); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TB, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, daten);
    const d = SCHMUCK[o.form] || {}, t = TON[o.farbe] || TON.silber, sam = o.samen || 0, f = k => ((Math.imul(sam + k * 7919, 2654435761) >>> 0) / 4294967296), art = d.z || d.r ? (f(1) < .3 ? 3 : 0) : 1 + Math.floor(f(1) * 6.6);
    gl.uniform1f(U.L, L); gl.uniform1f(U.Rm, rm); gl.uniform1f(U.H, H); gl.uniform1f(U.dreh, o.dreh || 0); gl.uniform1f(U.spiegel, o.spiegel || 0); gl.uniform1f(U.px, 1 / s); gl.uniform1f(U.zeit, o.zeit || 0); gl.uniform1f(U.heiz, o.heiz || 0); gl.uniform1f(U.kerz, o.kerz || 0);
    gl.uniform3fv(U.ton, t); gl.uniform4f(U.re, d.r || 0, d.n || 1, d.a || 0, 0); gl.uniform4f(U.re2, d.ab || 0, d.bis || 1, d.wi || 0, 0); gl.uniform4f(U.zwei, ...(d.z ? [...d.z[1], d.z[0] === 0 ? 0 : d.z[0]] : [0, 0, 0, -99]));
    gl.uniform4f(U.mu, art > 6 ? 0 : art, .36 + f(2) * .3, 4 + Math.floor(f(3) * 4), 0); gl.uniform4f(U.extra, o.haengend ? 1 : 0, d.st || 0, d.ri || 0, d.au || (d.pt ? 3 : 0)); gl.uniform2f(U.lampe, ...(o.lampe || [0, -.9]));
    gl.drawArrays(gl.TRIANGLES, 0, 3); return { w, h, rm, H };
  } };
  return maler;
}
/** Fertiges, hängendes Stück als eigenes Bild (Hals oben). Ergebnis: Canvas mit Ankerpunkt oben Mitte. */
export function bildVon(maler, prof, o, s, kerz = 0, dreh) {
  const T = new Float32Array(prof.r.length), W = T.map(() => 1), e = maler.male({ r: prof.r, T, w: W }, prof.laenge, s, { form: o.f, farbe: o.c, samen: o.s, spiegel: 1, dreh: dreh ?? ((o.s % 628) / 100), haengend: true, kerz });
  const c = document.createElement('canvas'), k = Math.ceil(s * .085); c.width = e.h; c.height = e.w + k; const x = c.getContext('2d');
  x.save(); x.translate(e.h / 2, k); x.rotate(Math.PI / 2); x.drawImage(maler.cv, 0, 0, e.w, e.h, -e.H * s, -e.h / 2, e.w, e.h); x.restore();
  krone(x, e.h / 2, k, s); c.anker = [e.h / 2, k * .12]; return c;
}
export function krone(x, cx, y, s) { // Messingkappe mit Öse
  const b = s * .062, h = s * .042; const g = x.createLinearGradient(cx - b, 0, cx + b, 0); g.addColorStop(0, '#5a3c12'); g.addColorStop(.3, '#f3d58a'); g.addColorStop(.55, '#b98631'); g.addColorStop(1, '#4a300d');
  x.strokeStyle = '#d9b566'; x.lineWidth = Math.max(1, s * .009); x.beginPath(); x.arc(cx, y - h * 1.15, s * .02, 0, 7); x.stroke();
  x.fillStyle = g; x.beginPath(); x.moveTo(cx - b * .8, y - h * .8); x.lineTo(cx + b * .8, y - h * .8); for (let i = 0; i <= 6; i++) x.lineTo(cx + b - i * b / 3, y + h * (i % 2 ? .55 : .2)); x.closePath(); x.fill();
}
