"""Schneidet die Klänge für Papiermond aus den Rohaufnahmen (Quellen: klang/QUELLEN.md).
Aufruf: python klang_schneiden.py <rohordner> <ziel> [nur=muster]
"""
import sys,os,json,re,numpy as np,soundfile as sf
from concurrent.futures import ProcessPoolExecutor as P
from scipy.signal import butter,sosfiltfilt,resample_poly
R=44100
def lies(d,von=0,bis=None):
    i=sf.info(d); x,r=sf.read(d,start=int(von*i.samplerate),stop=None if bis is None else int(bis*i.samplerate),always_2d=True)
    if r==96000: x=resample_poly(x,147,320,axis=0)
    elif r==48000: x=resample_poly(x,147,160,axis=0)
    elif r!=R: raise SystemExit(f'{d}: {r} Hz')
    return x.astype(float)
def hoch(x,f,n=2): return sosfiltfilt(butter(n,f,'high',fs=R,output='sos'),x,axis=0)
def tief(x,f,n=2): return sosfiltfilt(butter(n,f,'low',fs=R,output='sos'),x,axis=0)
def rand(x,a,b):
    n,m=max(1,int(a*R)),max(1,int(b*R)); x=x.copy(); x[:n]*=(np.sin(np.linspace(0,np.pi/2,n))**2)[:,None]; x[-m:]*=(np.cos(np.linspace(0,np.pi/2,m))**2)[:,None]; return x
def grenze(x,ziel):                       # weicher Begrenzer, höchstens 6 dB
    s=np.abs(x).max(1); w=int(.004*R); from_=np.minimum(1,np.maximum(.5,ziel/np.maximum(s,1e-9))); from scipy.ndimage import minimum_filter1d,uniform_filter1d
    g=uniform_filter1d(minimum_filter1d(from_,w),w); y=x*g[:,None]; return y*min(1,ziel/np.abs(y).max())
def laut(x,db,fenster=.4):                # lauteste Stelle (0,4 s) auf db bringen
    n=min(len(x),int(fenster*R)); c=np.cumsum(np.r_[0,(x**2).mean(1)]); e=((c[n:]-c[:-n])/n).max(); return grenze(x*10**(db/20)/np.sqrt(e+1e-15),.89)
def lufs(x,db):
    import pyloudnorm as pl; return grenze(x*10**((db-pl.Meter(R).integrated_loudness(x))/20),.8)
def schleife(x,n=1.5,rd=.25):             # nahtlos: Ende gleich laut in den Anfang geblendet, 0,25 s Rand für MP3
    k=int(n*R); a=np.linspace(0,np.pi/2,k)[:,None]; y=x[:-k].copy(); y[:k]=y[:k]*np.sin(a)+x[-k:]*np.cos(a); q=int(rd*R); return np.vstack([y[-q:],y,y[:q]])
def schreib(z,x,kbps=64):
    x=np.clip(x,-1,1); lvl={48:.86,64:.80,80:.74,96:.70,128:.60}[kbps]
    sf.write(z,x,R,format='MP3',subtype='MPEG_LAYER_III',bitrate_mode='CONSTANT',compression_level=lvl)

# ---- Einzeltöne ----
N={'C':0,'Db':1,'D':2,'Eb':3,'E':4,'F':5,'Gb':6,'G':7,'Ab':8,'A':9,'Bb':10,'B':11}
def anfang(x,ab=.12):                     # Anschlag: erster steiler Sprung auf 12 % der Spitze
    y=np.abs(hoch(x,150)).max(1); q=y[:len(y)//44*44].reshape(-1,44).max(1); i=np.where(q>q.max()*ab)[0][0]; return max(0,i*44-int(.004*R))
def hoehe(x,m):                           # gemessene Tonhöhe in Halbtönen
    y=x[int(.08*R):int(1.3*R)].mean(1); n=1<<19; X=np.abs(np.fft.rfft(y*np.hanning(len(y)),n)); f=np.arange(len(X))*R/n; z=440*2**((m-69)/12); k=(f>z*.95)&(f<z*1.053); return 69+12*np.log2(f[np.argmax(X*k)]/440)
LANG={'vibra':3.4,'glocke':3.0,'marimba':1.6,'klavier':3.0}
def ton(a):
    roh,ziel,art,m,datei,t=a; x=lies(f'{roh}/{datei}',max(0,t-.25),t+LANG[art]+1.2).mean(1)[:,None]; s=anfang(x[:int(1.1*R)]); x=x[s:s+int(LANG[art]*R)]
    x=hoch(x,max(35,440*2**((m-69)/12)*.55)); 
    if art=='klavier': x=tief(x,7500)
    if art=='marimba': x=tief(x,9000)
    h=hoehe(x,m); x=laut(rand(x,.002,LANG[art]*.55),-19-max(0,m-70)*.3,.3); return art,m,x[:,0],round(h-m,2),round(20*np.log10(np.abs(x).max()),1)
def toene(roh,ziel):
    al=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'klang_toene.json'))); W={'Vibraphone':('vibra',range(48,90,3)),'bells':('glocke',range(72,109,3)),'Marimba':('marimba',range(48,96,3))}; l=[]
    for d,z in al.items():
        art,wahl=W[d.split('.')[0]]
        l+=[(roh,ziel,art,m,d,t) for m,t,_ in z if m in wahl]
    for f in sorted(os.listdir(roh)):
        g=re.match(r'Piano\.pp\.([A-G]b?)(\d)\.aiff',f)
        if g: m=N[g[1]]+12*(int(g[2])+1); x=lies(f'{roh}/{f}',0,6); s=anfang(x); l.append((roh,ziel,'klavier',m,f,s/R))
    return l

# ---- Papier: Fassung, Name, Rohdatei, von, bis, Hochpass, Tiefpass, Pegel (lauteste 0,15 s) ----
B='buch-'; KURZ=[
 ('weich','hoch',B+'pg1.wav',.19,.56,180,9000,-24),('weich','leg',B+'last-page.wav',.262,.44,180,8000,-20),('weich','falz1',B+'pg10.wav',.62,1.25,170,9000,-17),('weich','falz2',B+'pg14.wav',.19,.82,170,9000,-17),('weich','auf1',B+'pg10.wav',.335,.64,170,9000,-18),('weich','auf2',B+'book-open.wav',.33,.72,170,9000,-18),
 ('karton','hoch','papier08.wav',2.13,2.48,220,7500,-24),('karton','leg','papier10.wav',135.925,136.06,250,7500,-21),('karton','falz1','papier08.wav',2.62,3.36,200,7500,-17),('karton','falz2','papier08.wav',5.72,6.42,200,7500,-17),('karton','auf1','papier08.wav',.09,.5,200,7500,-18),('karton','auf2','papier08.wav',1.17,1.75,200,7500,-18),
 ('spiel','hoch','schieb1.mp3',0,None,120,None,-24),('spiel','leg','leg1.mp3',0,None,120,None,-21),('spiel','falz1','falz1.mp3',0,None,120,None,-17),('spiel','falz2','falz2.mp3',0,None,120,None,-17),('spiel','auf1','auf1.mp3',0,None,120,None,-18),('spiel','auf2','auf2.mp3',0,None,120,None,-18),
 ('schnipp','biss1','papier06.wav',49.185,49.29,450,9500,-22),('schnipp','biss2','papier06.wav',49.42,49.52,450,9500,-22),('schnipp','biss3','papier06.wav',50.05,50.15,450,9500,-22),('schnipp','biss4','papier06.wav',50.895,51.0,450,9500,-22),('schnipp','ab','papier01.wav',2.67,3.12,350,9000,-19),
 ('riss','biss1','papier01.wav',.66,.86,350,8500,-23),('riss','biss2','papier01.wav',4.69,4.89,350,8500,-23),('riss','biss3','papier01.wav',6.85,7.05,350,8500,-23),('riss','biss4','papier01.wav',7.17,7.36,350,8500,-23),('riss','ab','papier01.wav',4.69,5.75,300,8500,-18),
 ('messer','biss1','schnitt1.mp3',0,.30,300,None,-23),('messer','biss2','schnitt2.mp3',0,.34,300,None,-23),('messer','ab','schnitt1.mp3',0,None,200,None,-19)]
def kurz(a):
    roh,ziel,(f,n,d,v,b,hp,tp,db)=a; x=lies(f'{roh}/{d}' if os.path.exists(f'{roh}/{d}') else f'{roh}/../wav/{d}',v,b).mean(1)[:,None]; x=hoch(x,hp,4)
    if tp: x=tief(x,tp)
    if d.endswith('.mp3'): s=anfang(x,.05); x=x[s:]
    x=laut(rand(x,.004,min(.09,len(x)/R*.35)),db,.15); return f,n,x[:,0],round(len(x)/R,2),round(20*np.log10(np.abs(x).max()),1)
NACHT=[('wiese','grillen2.wav',64,92,180,6500),('wald','nacht1.wav',22,50,160,9000),('wind','wind2.wav',191,219,140,8000)]
def nacht(a):
    roh,ziel,(n,d,v,b,hp,tp)=a; x=schleife(lufs(tief(hoch(lies(f'{roh}/../wav/{d}',v,b),hp),tp),-24)); schreib(f'{ziel}/nacht-{n}.mp3',x,80); return n,len(x)/R
def kauz(a):
    roh,ziel,n,v,b=a; x=tief(hoch(lies(f'{roh}/../wav/eule1.wav',v,b).mean(1)[:,None],350,4),4500); return 'kauz',n,laut(rand(x,.15,.5),-24)[:,0]
if __name__=='__main__':
    roh,ziel=sys.argv[1:3]; os.makedirs(ziel,exist_ok=True)
    with P(4) as p:
        n=[p.submit(nacht,(roh,ziel,k)) for k in NACHT]
        l=[p.submit(ton,t) for t in toene(roh,ziel)]+[p.submit(kurz,(roh,ziel,k)) for k in KURZ]+[p.submit(kauz,(roh,ziel,*k)) for k in ((1,8.6,11.4),(2,44.6,48))]
        saetze={}
        for i in l: r=i.result(); saetze.setdefault(r[0],[]).append((r[1],r[2]))
        [i.result() for i in n]
    # Je Satz eine Datei: jedes Stück in einem Fach gleicher Länge, 0,1 s Stille davor
    verz={}
    for f,st in saetze.items():
        st.sort(key=lambda q:(isinstance(q[0],str),q[0])); fach=round(np.ceil((max(len(x) for _,x in st)/R+.3)*10)/10,1); y=np.zeros((int(len(st)*fach*R)+R//4,1))
        for i,(_,x) in enumerate(st): o=int((i*fach+.1)*R); y[o:o+len(x),0]=x
        schreib(f'{ziel}/{f}.mp3',y,64); verz[f]=[fach]+[k for k,_ in st]
    print(json.dumps(verz))
