#!/usr/bin/env python3
"""Schneidet die Klangdateien aus frei nutzbaren Aufnahmen (Quellen: README, Abschnitt "Klänge").
Aufruf: python3 werkzeuge/klaenge.py <ordner-mit-rohdateien>   (braucht ffmpeg und numpy)"""
import json, os, subprocess, sys
import numpy as np
ROH = sys.argv[1]; ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'klang'); SR = 44100
N = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B']
midi = lambda s: N.index(s[:-1]) + 12 * (int(s[-1]) + 1)
def lies(f, a=0, d=None):
    c = ['ffmpeg','-v','error','-ss',str(a)] + (['-t',str(d)] if d else []) + ['-i',os.path.join(ROH,f),'-ac','1','-ar',str(SR),'-f','f32le','-']
    return np.frombuffer(subprocess.run(c,capture_output=True,check=True).stdout, np.float32).astype(np.float64)
def filt(x, hp=0, lp=0):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1/SR)
    if hp: X *= 1/np.sqrt(1+(hp/np.maximum(f,1e-3))**6)
    if lp: X *= 1/np.sqrt(1+(f/lp)**4)
    return np.fft.irfft(X, len(x))
def pegel(x, ziel=-18, fenster=.4):
    n = min(len(x), int(fenster*SR)); e = np.sqrt(np.convolve(x*x, np.ones(n)/n, 'valid').max())
    x = x*(10**(ziel/20)/max(e,1e-9)); p = np.abs(x).max()
    return np.tanh(x*1.0)*1.0 if p > .95 else x
def blende(x, ein=.003, aus=.2):
    x = x.copy(); a, b = int(ein*SR), min(int(aus*SR), len(x)); 
    if a: x[:a] *= np.linspace(0,1,a)
    x[-b:] *= np.linspace(1,0,b)**2; return x
def schleife(x, u=1.5):
    k = int(u*SR); t = np.linspace(0,np.pi/2,k); k0 = x[:k]*np.sin(t)+x[-k:]*np.cos(t)
    return np.concatenate([k0, x[k:-k]])
def schreib(name, x, br='64k'):
    p = os.path.join(ZIEL, name+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a',br,'-map_metadata','-1',p], input=x.astype(np.float32).tobytes(), check=True)
def toene(f, von, bis):
    """Findet in einem chromatischen Lauf jeden Ton an seinem Grundton und geht zum Anschlag zurück."""
    x = lies(f); h, w = 1024, 8192; n = (len(x)-w)//h; win = np.hanning(w)
    S = np.array([np.abs(np.fft.rfft(x[i*h:i*h+w]*win, 4*w)) for i in range(n)]); df = SR/(4*w); hz = lambda m: 440*2**((m-69)/12)
    band = lambda f: np.log(S[:, int(f*.988/df):int(f*1.012/df)+2].max(1)+1e-3)
    E = np.exp(np.array([np.mean([band(hz(m)*k) for k in OBER], 0) for m in range(von, bis+1)]))
    e = np.sqrt([np.mean(x[i*h:i*h+h]**2) for i in range(n+7)]); r = {}
    for k in range(len(E)):
        t = int(np.argmax(E[k])); a = t
        while a > 0 and E[k][a-1] > E[k][t]*.02: a -= 1     # bis der Ton noch nicht da war
        seg = e[a:t+8]; o = a+int(np.argmax(seg > seg.max()*.12)); r[von+k] = x[max(0,o-1)*h:]
    return r
def grundton(x, m):
    """Prüft die Tonhöhe: Obertonkamm des erwarteten Tons gegen die Nachbar-Halbtöne."""
    y = x[int(.2*SR):int(.2*SR)+32768]; X = np.abs(np.fft.rfft(y*np.hanning(len(y)), 131072)); f0 = 440*2**((m-69)/12)
    g = lambda f: np.log(X[int(f*.988*131072/SR):int(f*1.012*131072/SR)+2].max()+1e-6)
    return max(range(-3,4), key=lambda k: np.mean([g(f0*2**(k/12)*o) for o in OBER]))
OBER = (1,)
inst = {}
def lauf(kurz, name, dateien, waehle, dauer, ziel, ober=(1,)):
    global OBER; OBER = ober
    for f, von, bis in dateien:
        for m, x in toene(f, midi(von), midi(bis)).items():
            if m not in waehle: continue
            ab = grundton(x, m)
            if ab: print('  Tonhöhe weicht ab', name, m, ab)
            if kurz != 'c': k = int(np.argmax(np.abs(x) > np.abs(x[:SR]).max()*.08)); x = x[max(0,k-90):]
            schreib(f'{kurz}{m}', pegel(blende(x[:int(dauer*SR)], .004, dauer*.45), ziel)); inst.setdefault(name, []).append(m)
if __name__ == '__main__':
    os.makedirs(ZIEL, exist_ok=True)
    lauf('v','vibra',[('vib.C3B3.aif','C3','B3'),('vib.C4B4.aif','C4','B4'),('vib.C5B5.aif','C5','B5')],{50,54,58,62,66,70,74,78,82},3.2,-19)
    lauf('g','glocke',[('bell.C5B5.aif','C5','B5'),('bell.C6B6.aif','C6','B6'),('bell.C7B7.aif','C7','B7')],{74,79,84,89,94,99},2.6,-20)
    for n in 'D2 F2 Ab2 B2 D3 F3 Ab3 B3 D4 F4 Ab4 B4 D5 F5 Ab5 B5 D6'.split():
        x = lies(f'pno.{n}.aif'); a = np.argmax(np.abs(x) > np.abs(x).max()*.06); x = x[max(0,a-200):]
        schreib(f'p{midi(n)}', pegel(blende(x[:int(3.4*SR)], .002, 1.6), -19)); inst.setdefault('klavier',[]).append(midi(n))
    lauf('z','zither',[('git.E2B2.aif','E2','B2'),('git.C3B3.aif','C3','B3'),('git.C4B4.aif','C4','B4'),('git.C5B5.aif','C5','B5')],{45,49,53,57,61,65,69,73,77,81},2.6,-20,(1,2,3))
    lauf('c','cello',[('cel.C2B2.aif','C2','B2'),('cel.G2Gb3.aif','G2','Gb3'),('cel.D3Db4.aif','D3','Db4'),('cel.A3Ab4.aif','A3','Ab4')],{38,42,46,50,54,58,62,66},3.0,-20,(1,2,3,4,5))
    json.dump({k: sorted(set(v)) for k,v in inst.items()}, open(os.path.join(ZIEL,'toene.json'),'w'))
    # Geräusche
    schreib('flamme', pegel(schleife(filt(lies('torch.wav',20.3,11),120,5200)),-21,3), '80k')
    schreib('atem', pegel(schleife(filt(lies('wind2.wav',2,12),260,2600)),-20,3), '64k')
    schreib('wind', pegel(schleife(filt(lies('wind.wav',10,28),110,3000)),-22,3), '56k')
    schreib('kamin', pegel(schleife(filt(lies('kamin.mp3',12,30),110,7500)),-23,3), '72k')
    schreib('schnurren', pegel(schleife(filt(lies('aporee_20028_23325.mp3',6,9),90,4000),1),-22,1), '64k')
    schreib('kirche', pegel(blende(filt(lies('aporee_2164_3109.mp3',58,26),120,6000),2.5,5),-22,3), '64k')
    def ab(f, a, d): x = lies(f,a-.15,d+.15); i = int(np.argmax(np.abs(x) > np.abs(x).max()*.08)); return x[max(0,i-100):]
    for i,a in enumerate((1.5,3.65,9.9)): schreib(f'bruch{i}', pegel(blende(filt(ab('glas1.wav',a,1.3),200,9000),.001,.8),-19), '72k')
    schreib('glasglocke', pegel(blende(filt(ab('glasglocke.wav',8.75,4),200),.001,2.5),-20), '64k')
    schreib('zuend', pegel(blende(filt(lies('gas.wav',2.27,1.4),120,5000),.01,.9),-21), '64k')
    print({k: sorted(set(v)) for k,v in inst.items()})
