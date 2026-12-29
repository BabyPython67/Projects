"""klang-schnitt.py: schneidet die Klänge von „Jahrgang“ aus echten, frei nutzbaren Aufnahmen.

Quellen und Lizenzen: klang/QUELLEN.md. Die Rohdateien liegen nicht im Repo (zu groß), sondern lokal in
<werkstatt>/kellerspiel/roh-klang/roh/ mit den Unterordnern ia/, iowa/, kenney/, wm/.

Aufruf (im Ordner roh-klang, dort liegt die uv-Umgebung):
  uv run python -I <spiel>/werkzeug/klang-schnitt.py roh <spiel> [Schlüssel ...]
schreibt die gewählte Fassung nach klang/<schlüssel>.mp3, klang/klaenge.json und alle Fassungen der Hörprobe
nach hoerprobe/klang/<schlüssel>.<fassung>.mp3.

Nichts ist rechnerisch erzeugt: nur Ausschnitt, Filter, Pegel, Blende, Überblendung und Mischung echter Aufnahmen.
Pegel: Schleifen nach Lautheit (LUFS), kurze Klänge nach der lautesten 0,4 s. Die Mischung im Spiel macht `pegel`.
"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf, pyloudnorm as pyln, imageio_ffmpeg
from scipy.signal import butter, sosfiltfilt, resample_poly, stft, istft
from scipy.ndimage import minimum_filter1d, uniform_filter

SR = 44100
RAND = .25  # Rand vor und hinter jeder Schleife: schleife = [RAND, RAND + Länge]
ROH = 'roh'
_lager = {}


def lade(datei):
    if datei not in _lager:
        p = os.path.join(ROH, datei)
        try:
            x, sr = sf.read(p, always_2d=True, dtype='float64')
        except Exception:
            r = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True)
            x, sr = np.frombuffer(r.stdout, 'f4').astype('float64')[:, None], SR
        x = x.mean(1)
        if sr != SR:
            g = np.gcd(sr, SR); x = resample_poly(x, SR // g, sr // g)
        _lager[datei] = x
    return _lager[datei]


def stueck(datei, ab=0., bis=None):
    x = lade(datei)
    return x[int(ab * SR): None if bis is None else int(bis * SR)].copy()


def filter_(x, tief=None, hoch=None, ordnung=2):
    """tief: Hochpass ab dieser Frequenz (Rumpeln weg), hoch: Tiefpass bis hierhin (weicher)."""
    if tief: x = sosfiltfilt(butter(ordnung, tief, 'highpass', fs=SR, output='sos'), x)
    if hoch: x = sosfiltfilt(butter(ordnung, hoch, 'lowpass', fs=SR, output='sos'), x)
    return x


def blende(x, ein=.004, aus=.05):
    x = x.copy(); n = len(x); a = min(n // 2, int(ein * SR)); b = min(n, int(aus * SR))
    if a: x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if b: x[n - b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x


def entrausche(x, probe, tiefe=12.):
    """Bandrauschen alter Aufnahmen absenken (höchstens `tiefe` dB), Rauschbild aus `probe` derselben Aufnahme."""
    N = 1024
    _, _, P = stft(probe, SR, nperseg=N); rausch = np.sqrt((np.abs(P) ** 2).mean(1))[:, None]
    _, _, X = stft(x, SR, nperseg=N)
    v = uniform_filter(np.abs(X), (3, 3)) / (rausch + 1e-12)
    g = np.clip((v - 1.2) / 2.2, 10 ** (-tiefe / 20), 1); g = uniform_filter(g, (3, 3))
    _, y = istft(X * g, SR, nperseg=N)
    return y[:len(x)] if len(y) >= len(x) else np.pad(y, (0, len(x) - len(y)))


def lufs(x):
    return pyln.Meter(SR).integrated_loudness(x)


def spitzen_lufs(x):
    n = int(.4 * SR); z = np.pad(x, (n, n))[:, None]
    for f in pyln.Meter(SR)._filters.values(): z = f.apply_filter(z)
    c = np.concatenate([[0], np.cumsum(z[:, 0] ** 2)]); e = (c[n:] - c[:-n]) / n
    return -0.691 + 10 * np.log10(e.max() + 1e-12)


def begrenze(x, decke=.9, max_db=6.):
    a = np.abs(x); bedarf = np.minimum(1., decke / (a + 1e-12))
    unten = 10 ** (-max_db / 20); m = bedarf.min()
    if m < unten: x = x * (m / unten); bedarf = np.minimum(1., bedarf * unten / m)
    w = int(.02 * SR); g = minimum_filter1d(bedarf, 2 * w + 1, mode='nearest')
    g = np.convolve(np.pad(g, w // 2, mode='edge'), np.ones(w) / w, 'valid')[:len(x)]
    return x * g


def pegel(x, ziel, kurz=True, max_db=6.):
    ist = spitzen_lufs(x) if kurz else lufs(x)
    y = x * 10 ** ((ziel - ist) / 20)
    return begrenze(y, .9, max_db) if np.abs(y).max() > .9 else y


def schleife(x, laenge, ueber=1.5):
    """Nahtlose Schleife: das Ende fließt in den Anfang (gleiche Leistung), dazu RAND davor und dahinter."""
    L, X, R = int(laenge * SR), int(ueber * SR), int(RAND * SR)
    assert len(x) >= L + X, f'zu kurz: {len(x) / SR:.2f} s für {laenge}+{ueber}'
    y = x[:L + X]; k = y[:L].copy(); w = np.linspace(0, np.pi / 2, X)
    k[:X] = y[L:L + X] * np.cos(w) + y[:X] * np.sin(w)
    return np.concatenate([k[-R:], k, k[:R]])


def mische(*teile):
    """teile: (klang, ab Sekunde, Faktor)"""
    n = max(int(a * SR) + len(k) for k, a, _ in teile); y = np.zeros(n)
    for k, a, f in teile: i = int(a * SR); y[i:i + len(k)] += k * f
    return y


def ab_einsatz(x, laenge, schwelle=.05, vor=.004, ein=.002, aus=None):
    """Ab dem Einsatz des Klangs (erste Stelle über schwelle * Spitze), auf laenge Sekunden, sanft ausgeblendet."""
    a = np.abs(x); i = max(0, int(np.argmax(a > a.max() * schwelle)) - int(vor * SR))
    return blende(x[i:i + int(laenge * SR)], ein, min(.6, laenge * .45) if aus is None else aus)


def schreibe(pfad, x, kbit):
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    r = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
                        '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kbit}k', pfad], input=np.clip(x, -1, 1).astype('<f4').tobytes(), capture_output=True)
    if r.returncode: raise RuntimeError(r.stderr.decode())


# ---------------------------------------------------------------- Schnitte
# Je Schlüssel: pegel (Empfehlung fürs Spiel), kbit, schleife (Länge in s oder None), wahl, fassungen {kürzel: Funktion}

VIBRA = 'iowa/vibra_{}.aif'


def dauer(x, laenge, ziel=-23., ueber=1.5):
    return pegel(schleife(x, laenge, ueber), ziel, kurz=False)


KLAENGE = {}


def klang(name, pegel_, wahl, fassungen, schleife_=None, kbit=80):
    KLAENGE[name] = dict(pegel=pegel_, wahl=wahl, fassungen=fassungen, schleife=schleife_, kbit=kbit)


# --- schacht: Luft in einem großen steinernen Raum
ABTEI, HOEHLE = 'ia/abtei_buckfast.mp3', 'ia/hoehle_brecon.mp3'
halle = lambda: filter_(stueck(ABTEI, 269.0, 286.6), 90, 1600)
hoehle = lambda ab, bis, hoch: filter_(stueck(HOEHLE, ab, bis), 140, hoch)
klang('schacht', .5, 'halle', {
    'halle': lambda: dauer(mische((halle(), 0, 1.), (hoehle(115.2, 132.8, 1200), 0, .09)), 16),
    'hoehle': lambda: dauer(hoehle(115.2, 132.8, 2600), 16),
    'weit': lambda: dauer(filter_(stueck(ABTEI, 180.6, 198.2), 90, 2600), 16),
}, 16, 64)

# --- Schritte: fünf einzelne, damit sie nicht wie ein Automat klingen
STEIN = 'ia/usc_R10_50_Footsteps_On_Hard_Stone.wav'
STEINSCHRITTE = [(17.38, .42), (18.62, .42), (19.22, .42), (20.02, .5), (24.62, .42)]


def steinschritt(i):
    ab, d = STEINSCHRITTE[i]
    x = entrausche(stueck(STEIN, ab - .3, ab + d + .3), stueck(STEIN, 33.2, 34.6))
    return pegel(ab_einsatz(filter_(x[int(.3 * SR):int((.3 + d) * SR)], 90, 3200), .34, .2, .012, .006, .16), -21, max_db=3)


for i in range(5):
    klang(f'schritt{i + 1}', .5, 'keller', {
        'weich': lambda i=i: pegel(blende(filter_(stueck(f'kenney/footstep_concrete_00{i}.ogg'), 80, 2600), .001, .04), -27),
        'keller': lambda i=i: steinschritt(i),
    })

# --- reif: ein Ton As4 (415 Hz), im Spiel über das Abspieltempo auf Stufen der As-Dur-Pentatonik gelegt
klang('reif', .5, 'vibraphon', {
    'vibraphon': lambda: pegel(filter_(ab_einsatz(stueck(VIBRA.format('Ab4')), 2.8, aus=1.6), 120, 5000), -18),
})

# --- Tropfen, Kerze, Uhr
TUNNEL = 'ia/tropfen_corniglia.mp3'
DRIP = 'ia/usc_G53_16_Water_Drip.wav'


def tropfen(ab, d):
    x = filter_(stueck(TUNNEL, ab - .02, ab + d), 350, 6500)
    return pegel(blende(x, .008, d * .55), -23, max_db=3)


for n, (ab, d, ab2) in enumerate([(10.96, .95, 6.36), (2.33, 1.0, 13.96), (95.74, .85, 22.6)], 1):
    klang(f'tropfen{n}', .4, 'tunnel', {
        'tunnel': lambda ab=ab, d=d: tropfen(ab, d),
        'hell': lambda ab2=ab2: pegel(blende(filter_(entrausche(stueck(DRIP, ab2 - .04, ab2 + .9), stueck(DRIP, 2.9, 3.9)), 500, 6000), .01, .5), -23, max_db=3),
    }, kbit=64)

F_SANFT, F_KAMIN = 'ia/feuer_inchadney.mp3', 'ia/feuer_hoerma.wav'


def knistern(datei, ab, tief, hoch, ziel):
    """Feuer mit gezähmten Knackern: sie bleiben hörbar, springen aber nicht heraus."""
    x = filter_(stueck(datei, ab, ab + 13.7), tief, hoch)
    x = begrenze(x / np.percentile(np.abs(x), 99) * .1, .4, 24)
    return dauer(x, 12, ziel)


klang('kerze', .5, 'docht', {
    'docht': lambda: knistern(F_SANFT, 1.5, 900, 6000, -30),
    'kamin': lambda: knistern(F_KAMIN, 84.5, 300, 4500, -28),
}, 12, 64)

klang('ticken', .4, 'wanduhr', {
    'wanduhr': lambda: pegel(ab_einsatz(filter_(stueck('ia/usc_R20_16_Mechanical_Clock_Tick_Tocks.wav', 5.93, 6.19), 180, 2600), .2, .06, .006, .003, .12), -24, max_db=3),
    'wecker': lambda: pegel(ab_einsatz(filter_(stueck('ia/usc_R28_23_Clock_Ticking.wav', 5.12, 5.32), 400, 4000), .15, .06, .006, .003, .08), -24, max_db=3),
    'standuhr': lambda: pegel(blende(filter_(entrausche(stueck('ia/uhr_hackney.mp3', 5.45, 5.95), stueck('ia/uhr_hackney.mp3', 5.9, 6.4)), 180, 2500), .03, .2), -24, max_db=3),
}, kbit=64)

# --- Hände, Papier, Buch
TASSE, FLASCHEN = 'ia/usc_R19_11_Set_Cup_Down_on_Table.wav', 'ia/usc_R28_32_Bottles_Moving_on_Wood_Surface.wav'
BUCHPAPIER = 'wm/papier_buch.wav'
klang('nehmen', .4, 'leise', {'leise': lambda: pegel(ab_einsatz(filter_(stueck(FLASCHEN, 16.9, 17.4), 120, 3500), .3, .06, .01, .004, .18), -23, max_db=3)}, kbit=64)
klang('stellen', .45, 'becher', {
    'becher': lambda: pegel(ab_einsatz(filter_(stueck(TASSE, 5.5, 6.2), 100, 3200), .45, .05, .008, .003, .28), -21, max_db=4),
    'holz': lambda: pegel(filter_(stueck('kenney/impactWood_light_001.ogg'), 100, 3000), -22, max_db=4),
    'flasche': lambda: pegel(ab_einsatz(filter_(stueck(FLASCHEN, 19.4, 20.1), 120, 5000), .45, .05, .008, .003, .28), -21, max_db=4),
})
klang('glas', .35, 'klirren', {
    'klirren': lambda: pegel(blende(filter_(stueck(FLASCHEN, 18.08, 18.75), 1300, 7500), .01, .35), -23, max_db=4),
})
klang('papier', .4, 'zettel', {
    'zettel': lambda: pegel(blende(filter_(stueck('ia/papier_schreibmaschine.mp3', 52.9, 54.1), 200, 7000), .02, .4), -21),
    'blatt': lambda: pegel(blende(filter_(stueck(BUCHPAPIER, 17.7, 18.65), 200, 7000), .02, .3), -21),
})
klang('buch', .45, 'blaettern', {
    'blaettern': lambda: pegel(mische((pegel(blende(filter_(stueck(BUCHPAPIER, 13.15, 13.78), 200, 7000), .02, .15), -25), 0, 1.),
                                      (pegel(blende(filter_(stueck('ia/buch_weglegen.wav', .12, .75), 80, 3000), .005, .3), -21), .42, 1.)), -20, max_db=4),
})
SCHARREN = 'ia/usc_R10_38_Shoes_Scraping.wav'
klang('kratzen', .4, 'kreide', {
    'kreide': lambda: pegel(blende(filter_(resample_poly(entrausche(stueck(SCHARREN, 6.6, 7.55), stueck(SCHARREN, 10.0, 10.35)), 3, 4), 900, 6500), .01, .2), -23, max_db=4),
    'stift': lambda: pegel(blende(filter_(stueck('wm/bleistift_gypsygirl.wav', 58.9, 60.0), 700, 5000), .02, .25), -23, max_db=4),
})

# --- Aufzug, Gitter, Stein
ROLLE, GEFAENGNIS, BUNDKLIMPERN = 'ia/usc_G27_04_Wood_Pulley_Creak.wav', 'ia/usc_DOORPrisn_Jail_door_squeak_could_be_other_large_door_CS_USC.wav', 'ia/usc_R09_42_Unlocking_a_Door_with_Key_Jingle.wav'
LADE = 'ia/usc_R22_37_Wooden_Drawer_Slide_and_Close.wav'
STEINE = 'ia/usc_Heavy_stone.wav'
rolle = lambda ab, bis, hoch: pegel(blende(filter_(entrausche(stueck(ROLLE, ab, bis), stueck(ROLLE, 14.5, 16)), 150, hoch), .12, .3), -22)
kasten = lambda: pegel(blende(filter_(stueck(LADE, 12.72, 13.2), 100, 2000), .01, .25), -21)
klang('aufzug', .45, 'seilrolle', {
    'seilrolle': lambda: pegel(mische((rolle(3.3, 5.75, 2600), 0, 1.), (kasten(), 2.3, 1.)), -21, max_db=4),
    'holzkasten': lambda: pegel(mische((blende(filter_(stueck(LADE, 11.3, 12.6), 120, 2200), .1, .3), 0, .8), (blende(filter_(stueck(LADE, 9.0, 10.15), 120, 2200), .2, .3), 1.0, 1.), (kasten(), 2.0, .5)), -21, max_db=4),
    'kurbel': lambda: pegel(blende(filter_(stueck('ia/usc_G27_07_Back_and_Forth_Crank.wav', 18.2, 20.9), 150, 2400), .2, .5), -22, max_db=4),
})


def zahm(x, spitze=5., max_db=10.):
    """Einzelne harte Schläge auf höchstens `spitze`-mal den mittleren Pegel bringen, Lautheit danach -21."""
    return pegel(begrenze(x / np.sqrt((x ** 2).mean()) / spitze * .5, .5, max_db), -21)


angel = lambda ab, bis: pegel(blende(filter_(stueck(GEFAENGNIS, ab, bis), 200, 2600), .15, .35), -25)
schluessel = lambda: zahm(blende(filter_(entrausche(stueck(BUNDKLIMPERN, 5.8, 7.55), stueck(BUNDKLIMPERN, 4.6, 5.6)), 200, 4500), .01, .25))
klang('gitter', .4, 'schluessel', {
    'schluessel': lambda: pegel(mische((schluessel(), 0, 1.), (angel(9.7, 10.9), .85, .8)), -21, max_db=4),
    'angel': lambda: pegel(blende(filter_(stueck(GEFAENGNIS, 5.0, 6.4), 200, 2600), .1, .4), -22),
})
klang('stein', .5, 'dumpf', {
    'dumpf': lambda: pegel(blende(filter_(stueck(STEINE, 8.25, 9.35), 90, 1300), .12, .45), -19),
})

# --- Verwandlung: As-Dur-Pentatonik aus echten Einzeltönen (Iowa)
def ton(datei, laenge, stark=1., tief=120, hoch=6000):
    return filter_(ab_einsatz(stueck(datei), laenge), tief, hoch) * stark


MARIMBA = 'iowa/marimba_yarn_mf_C4B4.aif'  # Halbtonleiter C4..B4, As4 ist der neunte Ton
KLAENGE['reif']['fassungen'].update({
    'marimba': lambda: pegel(ab_einsatz(filter_(stueck(MARIMBA, 29.9, 33), 150, 5000), 1.6, aus=.9), -18),
    'glockenspiel': lambda: pegel(ton('iowa/glocke_Ab5.aif', 2.4, hoch=4500), -19),
})
vib = lambda n, l, s=1.: ton(VIBRA.format(n), l, s, hoch=5000)
klang('wunsch', .55, 'akkord', {
    'akkord': lambda: pegel(mische((vib('Ab4', 3.4), 0, .9), (vib('C5', 3.3), .1, .8), (vib('Eb5', 3.2), .2, .8), (vib('Ab5', 3.1), .32, .7), (vib('C6', 3.0), .5, .5)), -17),
    'lauf': lambda: pegel(mische((vib('Eb5', 2.6), 0, .8), (vib('F5', 2.5), .16, .7), (vib('Ab5', 2.5), .32, .8), (vib('C6', 2.4), .5, .7), (vib('Eb6', 2.6), .7, .6)), -17),
    'gloeckchen': lambda: pegel(mische((vib('Ab4', 3.2), 0, .9), (vib('Eb5', 3.1), .12, .8), (ton('iowa/glocke_Ab6.aif', 2.6, hoch=5000), .3, .25), (ton('iowa/glocke_C7.aif', 2.4, hoch=5000), .46, .18)), -17),
})
klang('entdeckt', .4, 'vibraphon', {
    'vibraphon': lambda: pegel(mische((vib('C6', 1.5), 0, .8), (vib('Eb6', 1.8), .13, .8)), -20),
    'glockenspiel': lambda: pegel(mische((ton('iowa/glocke_Eb6.aif', 1.2, hoch=5000), 0, .8), (ton('iowa/glocke_Ab6.aif', 1.6, hoch=5000), .13, .8)), -21),
})

# --- Glocke: kleine Bronzescheibe (Crotale) mit weichem Unterton, dazu zwei echte Glocken
GLAS, HAUSTUER = 'ia/usc_BELLHand_Glass_bell_medium_size_CS_USC.wav', 'ia/usc_G19_09_Ding_dong.wav'
klang('glocke', .55, 'bronze', {
    'bronze': lambda: pegel(mische((ton('iowa/crotale_Ab6.aif', 3.4, hoch=4200), 0, .8), (ton('iowa/glocke_Ab5.aif', 2.6, hoch=3000), 0, .35)), -18),
    'rund': lambda: pegel(filter_(ab_einsatz(stueck(GLAS, 8.5, 14), 3.8, aus=1.6), 200, 6000), -18),
    'dingdong': lambda: pegel(ab_einsatz(filter_(entrausche(stueck(HAUSTUER, 13.0, 17.2), stueck(HAUSTUER, 3.8, 5.4)), 180, 4000), 3.4, aus=1.6), -18),
})

# --- Vergehen und Wachsen
GERIESEL, ATEM, LAUB, KNARZ = 'ia/usc_G43_05_Small_Rockslide.wav', 'ia/usc_R15_52_Man_Breathing_In_and_Out.wav', 'ia/usc_R22_38_Crush_Leaves_and_Twigs.wav', 'ia/usc_R22_34_Light_Wood_Creaks.wav'
klang('staub', .4, 'rieseln', {'rieseln': lambda: pegel(blende(begrenze(filter_(stueck(GERIESEL, 13.3, 15.6), 700, 5500) * 4, .35, 14), .12, 1.6), -23)})
klang('kerzeaus', .45, 'pusten', {'pusten': lambda: pegel(blende(filter_(stueck(ATEM, 6.08, 6.85), 250, 4500), .05, .4), -22)})
klang('wachsen', .4, 'laub', {
    'laub': lambda: pegel(mische((pegel(blende(filter_(stueck(LAUB, 5.55, 7.45), 300, 6000), .25, .7), -23), 0, 1.),
                                 (pegel(blende(filter_(entrausche(stueck(KNARZ, 8.1, 9.35), stueck(KNARZ, 9.6, 10.8)), 200, 2500), .01, .2), -27, max_db=6), .5, .8)), -22, max_db=6),
})

# --- volk: ein Marktplatz, 1,5-mal schneller und ohne Tiefen, damit er winzig klingt
MARKT, MENGE = 'ia/usc_AMBMrkt_Street_market_in_Marrakesh_CS_USC.wav', 'ia/usc_R08_10_Large_Crowd_Murmur.wav'
winzig = lambda x, p, q: resample_poly(x, q, p)  # p/q-mal schneller
klang('volk', .35, 'markt', {
    'markt': lambda: dauer(filter_(winzig(stueck(MARKT, 55.5, 79.5), 3, 2), 450, 2800, 4), 14, -27),
    'menge': lambda: dauer(filter_(winzig(stueck(MENGE, 6, 34), 3, 2), 450, 3500), 14, -27),
}, 14, 64)


# --- tiefton: gestrichene Einzeltöne, einander überlappend zu einem liegenden Ton (Rundlauf ohne Naht)
def liegeton(teile, laenge):
    """teile: (datei, von, bis, Beginn in s, Faktor); jeder Strich blendet weich ein und aus, Überstand läuft vorn weiter."""
    N = int(laenge * SR); y = np.zeros(N)
    for d, a, b, t, f in teile:
        x = stueck(d, a, b); x = x / (np.sqrt((x ** 2).mean()) + 1e-9) * np.sin(np.linspace(0, np.pi, len(x))) * f
        np.add.at(y, (np.arange(len(x)) + int(t * SR)) % N, x)
    w = int(.6 * SR); q = np.concatenate([y[-w:], y, y[:w]]) ** 2  # Schwebungen glätten, damit der Ton liegt statt zu pumpen
    h = np.sqrt(np.convolve(q, np.hanning(w) / np.hanning(w).sum(), 'same')[w:w + N]); y *= (np.median(h) / h) ** .85
    r = int(RAND * SR); return np.concatenate([y[-r:], y, y[:r]])

CELLO_C, CELLO_G, BASS_D, BASS_A = 'iowa/cello_pp_sulC_C2B2.aif', 'iowa/cello_pp_sulG_G2Gb3.aif', 'iowa/bass_pp_sulD_D2B2.aif', 'iowa/bass_pp_sulA_C2B2.aif'
AS2 = [(CELLO_C, 61.65, 65.6), (CELLO_G, 7.95, 12.2)]
klang('tiefton', .4, 'cello', {
    'cello': lambda: pegel(filter_(liegeton([(*AS2[i % 2], 2. * i, 1.) for i in range(6)] + [(CELLO_G, 50.9, 54.65, 4. * i + 1, .35) for i in range(3)], 12), 80, 1100), -26, kurz=False),
    'kontrabass': lambda: pegel(filter_(liegeton([(*((BASS_D, 34.4, 38.3) if i % 2 else (BASS_A, 46.15, 49.1)), 1.5 * i, 1.) for i in range(8)], 12), 80, 1100), -26, kurz=False),
}, 12, 64)


PROBE = {'schacht', 'tiefton', 'schritt', 'tropfen', 'ticken', 'glocke', 'aufzug', 'reif', 'wunsch', 'volk'}  # Klänge mit Fassungen in der Hörprobe

if __name__ == '__main__':
    ROH, spiel = sys.argv[1], sys.argv[2]; nur = set(sys.argv[3:])
    pj = os.path.join(spiel, 'klang', 'klaenge.json')
    alt = json.load(open(pj, encoding='utf-8')) if os.path.exists(pj) else {}
    for name, k in KLAENGE.items():
        if nur and name not in nur: continue
        for v, f in k['fassungen'].items():
            x = f(); gewaehlt = v == k['wahl']
            print(f"{name}.{v}{'*' if gewaehlt else ' '} {len(x) / SR:5.2f} s  Spitze {np.abs(x).max():.2f}  Lautheit {lufs(x) if k['schleife'] else spitzen_lufs(x):6.1f}")
            if gewaehlt: schreibe(os.path.join(spiel, 'klang', f'{name}.mp3'), x, k['kbit'])
            if name.rstrip('12345') in PROBE: schreibe(os.path.join(spiel, 'hoerprobe', 'klang', f'{name}.{v}.mp3'), x, k['kbit'])
        L = k['schleife']
        alt[name] = dict(datei=f'{name}.mp3', schleife=[RAND, round(RAND + L, 3)] if L else None, pegel=k['pegel'])
    json.dump({n: alt[n] for n in KLAENGE if n in alt}, open(pj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
