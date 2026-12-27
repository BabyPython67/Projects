"""Schneidet die Nachtklänge (Böden, Rufe, Morgenvögel) aus den Rohaufnahmen. Quellen: klang/QUELLEN.md
Aufruf: python nacht_schneiden.py <wavordner1,wavordner2> <ziel> [muster]
Böden: nahtlose Schleifen von genau ganzen Sekunden (diese Länge steht in js/nachtklang.js), stereo, 24 kHz. Rufe: je Art eine Datei mit Fächern gleicher Länge, mono.
"""
import sys,os,re,json,numpy as np,soundfile as sf
from concurrent.futures import ProcessPoolExecutor as P
from scipy.signal import resample_poly
from klang_schneiden import R,lies,hoch,tief,rand,laut,lufs,schleife,grenze
Z=24000
# Name, Aufnahme, von, bis, Hochpass, Tiefpass, Lautheit (LUFS), dazu: weg = Knackser herausgeschnitten, eben = Wellen und Böen geglättet. Zirpen und Rufe liegen leiser als Wind und Wasser, weil sie eher auffallen.
BODEN=[
 ('wiese','grillen2',56,122,180,6500,-25,dict(weg=(106.05,106.5))),('zirpen','grillen-82256',88,150,220,7500,-29),
 ('wald','nacht1',20,86,160,9000,-25),('waldtief','grillen-57983',19,69,260,8000,-28),
 ('blaetter','wind2',185,238,220,8000,-24),('kiefern','sturm-59066',208,282,250,7000,-24,dict(eben=.4)),
 ('schilf','schilf-57776',72,123,220,6000,-25,dict(eben=.5)),('froesche','schilf-51796',2,65,260,4200,-30),
 ('brandung','meer-40838',368,420,200,6500,-25,dict(eben=.7)),('stillesmeer','meer-35329',100,160,300,5500,-27,dict(eben=.5)),('nachtstrand','meer-39897',4,65,220,6500,-25),
 ('bach','bach-47444',96,160,200,7000,-26),('rinnsal','bach-16689',12,74,260,5000,-28),
 ('sternnacht','grillen-57982',6,60,300,8000,-29,dict(weg=(32.25,32.75))),
 ('grotte','meer-50540',10,75,300,5500,-27,dict(eben=.5)),('tropfstein','hoehle-32385',30,92,350,4500,-31),
 ('regen','regen-57968',100,172,200,7000,-24),('regenlaub','regen-62155',62,130,200,6500,-25),
 ('sturm','sturm-59066',146,208,220,7500,-23,dict(eben=.3))]
MORGEN=[('amsel','morgen-56872',0,62,500,6000,-29),('rotkehlchen','morgen-51135',4,69,500,7500,-30),('kuestenmorgen','morgen-51120',6,76,180,7000,-29),('fruehchor','morgen-51521',44,100,1100,6500,-32),('waldrand','kranich-32096',44,132,350,6500,-30)]
# Rufe: Art, Fachlänge, Aufnahme, Hochpass, Tiefpass, Pegel, Blende vorn und hinten, Stellen
RUFE=[
 ('kauz',3.7,'eule1',350,4500,-24,.15,.5,[(8.6,11.4),(44.6,48),(15,18.2),(39.2,42),(107.3,110.2),(113.2,116.4),(144.4,147.8),(174.4,177.2)]),
 ('ohreule',1.5,'eule-62636',800,3000,-24,.05,.35,[(11.45,12.5),(16.85,17.9),(38.35,39.4),(41.05,42.1),(43.75,44.8),(49.15,50.2)]),
 ('frosch',1,'schilf-39911',700,4500,-25,.04,.12,[(5.95,6.55),(8.0,8.6),(12.7,13.35),(14.25,14.85),(17.25,17.85),(19.3,19.9),(28.45,29.05),(31.6,32.2)]),
 ('nachtigall',8.6,'nachtigall-78390',800,4200,-26,.2,.9,[(30.2,37),(38.6,44.7),(8.2,14.8),(104,108.6)]),
 ('kraniche',17.5,'kranich-39015',600,3600,-25,3,5,[(88.3,105),(14,30.5)]),
 ('boe',16.5,'wind2',320,5000,-25,5.5,8,[(88,104),(133,149),(172,188)]),
 ('tropfen',1.6,'hoehle-32385',650,5000,-25,.004,.5,[(26.68,27.6),(28.56,29.5),(30.4,31.6),(35.36,36.4),(37.93,39.1),(24.98,26.0)])]
def finde(o,n): return next(f'{p}/{n}.wav' for p in o.split(',') if os.path.exists(f'{p}/{n}.wav'))
def schreib(z,x,kbps):
    x=np.clip(resample_poly(x,80,147,axis=0),-1,1)
    lvl={32:.86,40:.80,48:.74,56:.70,64:.60}[kbps]; sf.write(z,x,Z,format='MP3',subtype='MPEG_LAYER_III',bitrate_mode='CONSTANT',compression_level=lvl)
def ebne(x,k):                            # leise Stellen etwas hoch, laute herunter, über 1,5 s gemittelt
    from scipy.ndimage import gaussian_filter1d as g; n=441; m=len(x)//n; e=np.sqrt(g((x[:m*n]**2).mean(1).reshape(m,n).mean(1),45)+1e-12); v=np.clip((e/np.median(e))**-k,.4,2); return x*np.interp(np.arange(len(x)),(np.arange(m)+.5)*n,v)[:,None]
def sanft(x,db=14):                       # einzelne Spritzer und Knackser auf 14 dB über dem Mittel begrenzen
    from scipy.ndimage import minimum_filter1d,uniform_filter1d; w=int(.006*R); s=np.abs(x).max(1); t=np.sqrt((x**2).mean())*10**(db/20); return x*uniform_filter1d(minimum_filter1d(np.minimum(1,t/np.maximum(s,1e-9)),w),w)[:,None]
def ohne(x,p,q,k=.12):                    # Stelle p–q herausnehmen, 0,12 s überblendet
    i,j,m=int(p*R),int(q*R),int(k*R); a=np.linspace(0,np.pi/2,m)[:,None]; return np.vstack([x[:i-m],x[i-m:i]*np.cos(a)+x[j:j+m]*np.sin(a),x[j+m:]])
def boden(a):
    o,ziel,(n,d,v,b,hp,tp,l,*z),kb=a; z=z[0] if z else {}; x=lies(finde(o,d),v,b); x=ohne(x,*(t-v for t in z['weg'])) if 'weg' in z else x; x=x if x.shape[1]>1 else np.repeat(x,2,1); x=x[:,:2]; x-=x.mean(0)
    y=np.sqrt((x**2).mean(0)); x=x*(y.mean()/np.maximum(y,y.max()*.25))                     # beide Seiten gleich laut
    x=tief(hoch(x,hp,4),tp); x=x[:(int(len(x)/R)-3)*R+3*R]; x=ebne(x,z['eben']) if 'eben' in z else x; x=schleife(lufs(sanft(x) if n in dict((b[0],1) for b in BODEN) else x,l),3); schreib(f'{ziel}/{n}.mp3',x,kb); return n,round(len(x)/R-.5,3),round(20*np.log10(np.abs(x).max()),1),os.path.getsize(f'{ziel}/{n}.mp3')//1024
def ruf(a):
    o,ziel,(n,fach,d,hp,tp,db,v,h,st)=a; y=np.zeros((int(len(st)*fach*R)+R//4,1))
    for i,(p,q) in enumerate(st):
        x=tief(hoch(lies(finde(o,d),p,q).mean(1)[:,None],hp,4),tp,4); x=laut(rand(x,v,h),db); k=int((i*fach+.1)*R); y[k:k+len(x)]=x
    schreib(f'{ziel}/{n}.mp3',y,40); return n,fach,len(st),os.path.getsize(f'{ziel}/{n}.mp3')//1024
if __name__=='__main__':
    o,ziel=sys.argv[1:3]; m=re.compile(sys.argv[3] if len(sys.argv)>3 else '.'); os.makedirs(ziel,exist_ok=True)
    with P(4) as p:
        for e in [p.submit(boden,(o,ziel,b,48)) for b in BODEN+MORGEN if m.search(b[0])]+[p.submit(ruf,(o,ziel,r)) for r in RUFE if m.search(r[0])]: print(*e.result(),flush=True)
