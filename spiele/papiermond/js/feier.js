// Die zwei großen Momente: Ein Wunsch ist erfüllt und das große Blatt wird gefaltet, und die Ankunft am Mond.
import * as G from './geo.js';
import * as R from './regeln.js';
import * as B from './bild.js';
import * as K from './klang.js';
import { leinwand, faserMuster } from './malen.js';
import { stapelSzene, stand } from './stapel.js';
import { dingMalen } from './vergleich.js';
import { festBild } from './feste.js';
import { A, $, esc, klemme, zahl } from './kern.js';
import { sichern } from './spiel.js';

const DAUER = 3300;
let uhren = [];
const spaeter = (f, ms) => uhren.push(setTimeout(f, ms));
// Eine Leinwand über die ganze Fläche und ihr Bildtakt; hört auf, sobald sie nicht mehr zu sehen ist
function buehne(f, malen) {
  const c = f.querySelector('canvas'), g = c.getContext('2d'); let t0 = 0, breite = 0;
  const bild = t => {
    if (f.hidden || !f.contains(c)) return; t0 ||= t; const P = Math.min(1.6, A.P);
    if (breite !== A.W + A.H * 1e4) { breite = A.W + A.H * 1e4; c.width = Math.round(A.W * P); c.height = Math.round(A.H * P); }
    g.setTransform(P, 0, 0, P, 0, 0); malen(g, t - t0); requestAnimationFrame(bild);
  }; requestAnimationFrame(bild);
}
// Hochkant steht der Stapel über den Worten: Brauchen sie mehr Platz, rückt der Boden höher
const lage = (allein = false, f = null) => A.quer ? { x0: A.W * (allein ? .2 : .02), x1: A.W * (allein ? .84 : .56), y0: A.H * .84, y1: A.H * .97 } : (y => ({ x0: 0, x1: A.W, y0: y, y1: y + A.H * .015 }))(Math.min(A.H * .58, f ? f.querySelector('.feiertext').getBoundingClientRect().top - A.H * .03 : 1e9));

export function feiern(liste, danach) {
  $('morgen').hidden = true; if (!liste?.length) return danach(); const { S } = A, l = liste.slice(), f = $('feier'); let n = S.falze - l.length;
  const eins = () => {
    uhren.forEach(clearTimeout); uhren = []; if (!l.length) { f.hidden = true; return danach(); } const w = l.shift(); n++; if (n === R.MOND_FALZE && !S.ende) return finale(eins);
    const nr = n, F = B.farben(S), gross = w.art === 'land', monde = gross ? laternenzug(S) : null; let steht = false;
    f.hidden = false; f.classList.toggle('landfest', gross); f.innerHTML = `<canvas></canvas><div class="feiertext"><h2>${gross ? 'Die Große Nacht' : w.schon ? 'Und noch ein Wunsch erfüllt' : 'Wunsch erfüllt'}</h2><p class="wunsch">${gross ? `${zahl(w.ziel)} Tau auf einmal. Dieses Land blüht.` : (w.sanft ? '<span class="vor">Er kam dir entgegen: </span>' : '') + esc(R.WUNSCHTEXT[w.art](w.ziel))}</p><div class="dick">${R.dickeText(nr).replace(/^(.*) Lichtjahre$/, '<span class="nb">$1</span> <small>Lichtjahre</small>').replace(/\^(\d+)/, '<sup>$1</sup>')}</div><p>Falz ${nr}: ${R.vergleich(nr)}</p><p class="lohn"><span class="tropfen voll"></span>20 % mehr Tau, für immer</p><button class="haupt">Weiter</button></div>`;
    buehne(f, (g, t) => {
      if (steht === A.W + A.H * 1e4 && (!gross || A.ruhe)) return; const L = lage(false, f); if (stapelSzene(g, A.W, A.H, F, nr, t, { ...L, ruhe: A.ruhe }).fertig) steht = A.W + A.H * 1e4;
      if (gross) laternen(g, monde, F, stand(nr, 1, A.W, A.H, L), t);
    });
    if (gross) for (let i = 0; i < 12; i++) K.zunge(K.stufe(i), { v: .26, in: .5 + i * .19, x: Math.sin(i * 1.7) * .6, weich: .35, lang: 2.8 });
    K.geraeusch('hoch', { v: .8, in: .3 }); spaeter(() => K.grosserFalz(nr), A.ruhe ? 200 : 1120); f.querySelector('button').onclick = eins;
  };
  eins();
}

// ---------- Die Große Nacht: Alle Monde, die du in diesem Land geschnitten hast, steigen als Laternen in den Himmel ----------
function laternenzug(S) { const l = S.album.filter(m => m.land === S.land.nr), n = Math.min(22, l.length); return Array.from({ length: n }, (_, i) => ({ m: l[l.length - 1 - Math.floor(i * l.length / n)], bild: null })); }
function laternen(g, l, F, s, t) {
  const { W, H } = A, wo = `${W}|${H}`;
  if (l.wo !== wo) { // jede bekommt einen Platz am Himmel, keine verdeckt eine andere, den Mond, den Stapel oder das Ding daneben
    l.wo = wo; const da = [], breit = A.quer ? W * .56 : W, boden = s.y0, stapel = s.y0 - s.voll; let k = 0;
    for (const o of l) { o.r = 0; for (; k < 900 && !o.r; k++) {
      const r = Math.min(W, H) * (.086 - .05 * k / 900), x = r + 6 + (breit - 2 * r - 12) * ((k * .618034 + .13) % 1), y = r + 8 + (boden * .82 - r) * ((k * .7548777 + .31) % 1);
      if (Math.hypot(x - s.mx, y - s.my) < r + s.mr * 1.5 || x > s.cx - s.B * .5 - r - 8 && y > stapel - r - 14 || da.some(q => Math.hypot(q.x - x, q.y - y) < q.r + r + 7)) continue;
      Object.assign(o, { x, y, r }); da.push(o); } }
  }
  l.forEach((o, i) => {
    if (!o.r) return; const q = A.ruhe ? 1 : klemme((t - 450 - i * 130) / 2600); if (!q) return; const bild = o.bild ||= B.miniMond(o.m, Math.round(Math.min(230, o.r * 2 * Math.min(1.6, A.P)))), e = 1 - (1 - q) ** 2.4, w = A.ruhe ? 0 : t / 1000;
    const x = o.x + Math.sin(w * .7 + i * 2.1) * 5 + Math.sin(q * 5 + i) * (1 - q) * 46, y = lerp(A.quer ? H + o.r * 3 : s.y0 - o.r, o.y, e) + Math.sin(w * .9 + i) * 3.5, h = g.createRadialGradient(x, y, o.r * .7, x, y, o.r * 2.3);
    h.addColorStop(0, F.l + '66'); h.addColorStop(1, F.l + '00'); g.globalAlpha = Math.min(1, q * 5); g.fillStyle = h; g.fillRect(x - o.r * 2.4, y - o.r * 2.4, o.r * 4.8, o.r * 4.8); g.save(); g.translate(x, y); g.rotate(Math.sin(w * .8 + i * 1.3) * .09); g.drawImage(bild, -o.r, -o.r, o.r * 2, o.r * 2); g.restore(); g.globalAlpha = 1;
  });
}

// Auf der Karte, die sie ankündigt: dieselben Laternen vor dem Land von heute
const HIMMEL = [[160, 88, 33], [82, 110, 22], [240, 106, 23], [118, 42, 15], [208, 38, 16], [48, 168, 14], [274, 164, 15], [122, 148, 13], [202, 154, 14]];
export function laternenBild(S, gr, da) {
  const F = B.farben(S), grund = festBild(S, 'gross', gr), alle = S.album.filter(m => m.land === S.land.nr).slice(-HIMMEL.length).reverse().map((m, i) => ({ q: HIMMEL[i], bild: B.miniMond(m, Math.round(HIMMEL[i][2] * gr / 150)) })), c = leinwand(gr, gr), g = c.getContext('2d'); let t0 = 0;
  const malen = t => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, gr, gr); g.drawImage(grund, 0, 0); g.scale(gr / 320, gr / 320);
    alle.forEach(({ q: [zx, zy, r], bild }, i) => {
      const q = klemme((t - 350 - i * 240) / 1900), e = 1 - (1 - q) ** 2.6; if (!q) return; const w = A.ruhe ? 0 : t / 1000, x = zx + Math.sin(w * .7 + i * 2.1) * 2.4 + Math.sin(q * 5 + i) * (1 - q) * 18, y = 262 + (zy - 262) * e + Math.sin(w * .9 + i) * 1.8, h = g.createRadialGradient(x, y, r * .6, x, y, r * 2.4);
      h.addColorStop(0, F.l + '70'); h.addColorStop(1, F.l + '00'); g.globalAlpha = Math.min(1, q * 4); g.fillStyle = h; g.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8); g.save(); g.translate(x, y); g.rotate(Math.sin(w * .8 + i * 1.3) * .08); g.drawImage(bild, -r, -r, r * 2, r * 2); g.restore(); g.globalAlpha = 1;
    });
  };
  if (A.ruhe) malen(1e6); else { const bild = t => { if (!da() || (t0 && !c.isConnected)) return; t0 ||= t; malen(t - t0); requestAnimationFrame(bild); }; malen(0); requestAnimationFrame(bild); }
  return c;
}

// ---------- Die Ankunft: ein Mond, zusammengesetzt aus allen Monden, die du geschnitten hast ----------
// Jede Nacht fliegt als beleuchteter Papiermond heran und legt sich wie eine Schuppe auf die Kugel, von der Mitte
// in einer Spirale nach außen. Alle bleiben zu erkennen, auch am Rand, wo die Kugel sie schräg stellt.
const lerp = (a, b, t) => a + (b - a) * t, sanft = t => t * t * (3 - 2 * t), raus = t => 1 - (1 - t) ** 3, WINKEL = Math.PI * (3 - Math.sqrt(5)), FLUG = 1100;
function schuppen(alle) {
  const n = alle.length, groesse = Math.min(.46, Math.sqrt(2 / n) * 1.16);
  return { groesse, l: alle.map((m, i) => { const z = 1 - (i + .5) / n * .94, r = Math.sqrt(1 - z * z) * (1 - groesse * .1), w = i * WINKEL; return { m, w, x: r * Math.cos(w), y: r * Math.sin(w), z: Math.max(.24, z), ab: Math.pow(i / n, .72), bild: null }; }) };
}
export function finale(danach) {
  const { S } = A, f = $('feier'), alle = S.album.slice().sort((x, y) => x.nacht - y.nacht), F = B.farben(S), { l, groesse } = schuppen(alle), bauen = Math.max(2600, Math.min(11000, alle.length * 150)), sterne = Array.from({ length: 260 }, () => [Math.random(), Math.random(), .4 + Math.random() ** 4 * 1.6, Math.random()]);
  uhren.forEach(clearTimeout); uhren = []; f.classList.add('ende'); f.classList.remove('da'); f.hidden = false; f.innerHTML = '<canvas></canvas><p class="nacht"></p><div class="feiertext"><h2></h2><p class="satz"></p><button class="haupt" hidden>Weiter</button></div>';
  const wort = f.querySelector('.nacht'), start = A.ruhe ? 0 : DAUER + 500, los = start + 1700; let neu2 = false, gelegt = 0, klang = 0, vorn = 0, fertig = 0, da = false, muster = null, kugel = null, masse = 0, worte = [], kante = 0;
  if (!A.ruhe) { K.geraeusch('hoch', { v: .8, in: .3 }); spaeter(() => K.grosserFalz(42), 1120); }
  f.onpointerdown = () => { if (!da) vorn = 1; }; // ein Tipp legt den Rest auf einmal
  const bild = o => o.bild ||= B.miniMond(o.m, Math.round(Math.max(72, Math.min(230, groesse * masse * 2.1))));
  // Eine Schuppe an ihrem Platz, x und y von -1 bis 1, schräg gestellt wie die Kugel dort
  const legen = (g, o, x, y, r, kipp, a = 1) => { const q = groesse * r; g.save(); g.translate(x, y); g.rotate(o.w); g.scale(kipp, 1); g.rotate(-o.w); g.globalAlpha = a; g.shadowColor = '#1a0a04b0'; g.shadowBlur = q * .22; g.shadowOffsetY = q * .05; g.drawImage(bild(o), -q, -q, q * 2, q * 2); g.restore(); };
  buehne(f, (g, t) => {
    const { W, H, P } = A, L = lage(true), u = A.ruhe ? 1 : klemme((t - start) / 1700), flug = sanft(u); if (da && A.ruhe && t - da > 1500 && !neu2) return; neu2 = false;
    // Erst groß in der Mitte, zum Schluss rückt er zur Seite und macht Platz für die Worte
    const seite = fertig ? sanft(A.ruhe ? 1 : klemme((t - fertig - 1100) / 1500)) : 0, mitte = { x: W / 2, y: H * (A.quer ? .455 : .4), r: Math.min(W, H) * (A.quer ? .395 : .43) }, text = A.quer || !da ? H * .61 : f.querySelector('.feiertext').getBoundingClientRect().top;
    kante = !kante || A.ruhe ? text : kante + (text - kante) * .07; // hochkant bekommt der Mond, was die Worte übrig lassen
    const ziel = A.quer ? { x: W * .27, y: H * .48, r: Math.min(W * .235, H * .42) } : { x: W / 2, y: kante * .508, r: Math.min(W * .42, kante * .426) };
    const mond = { x: lerp(mitte.x, ziel.x, seite), y: lerp(mitte.y, ziel.y, seite), r: lerp(mitte.r, ziel.r, seite) }, neu = Math.ceil(Math.max(mitte.r, ziel.r) * Math.min(1.6, P)); if (neu !== masse) { masse = neu; kugel = null; gelegt = 0; for (const o of l) o.bild = null; }
    // Während der Turm noch wächst, werden die Bilder vorbereitet
    const offen = l.find(o => !o.bild); if (offen) bild(offen);
    // Vom gefalteten Blatt aus geht es auf den Mond zu, der daneben hängt
    const { mx, my, mr } = stand(42, 1, W, H, L), klein = { x: mx, y: my, r: mr };
    if (flug < 1) { const r = klein.r * (mond.r / klein.r) ** flug, x = lerp(klein.x, mond.x, flug), y = lerp(klein.y, mond.y, flug), z = r / klein.r; g.save(); g.translate(x, y); g.scale(z, z); g.translate(-klein.x, -klein.y); stapelSzene(g, W, H, F, 42, Math.min(t, DAUER), { ...L, ruhe: A.ruhe }); g.restore(); if (!flug) return; Object.assign(mond, { x, y, r }); }
    g.globalAlpha = klemme(flug * 1.6 - .6); const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#02040b'); v.addColorStop(1, '#0a1226'); g.fillStyle = v; g.fillRect(0, 0, W, H); const klar = g.globalAlpha;
    const ruhig = da ? klemme((t - da) / 700) : 0, stoert = (x, y) => ruhig && worte.some(r => x > r.left - 12 && x < r.right + 12 && y > r.top - 8 && y < r.bottom + 8); // hinter den Worten stehen keine Sterne
    for (const [x, y, k, q] of sterne) { g.globalAlpha = klar * (stoert(x * W, y * H) ? 1 - ruhig : 1) * (.35 + .5 * Math.abs(Math.sin(t / 1400 + q * 9))); g.fillStyle = '#fff'; g.beginPath(); g.arc(x * W, y * H, k, 0, 7); g.fill(); }
    turm(g, W, H, mond, klar);
    // Der Mond selbst und sein Schein: Er wird mit jeder Nacht heller
    const voll = gelegt / Math.max(1, l.length), auf = fertig ? raus(klemme((t - fertig) / 1300)) : 0, atem = 1 + .012 * Math.sin(t / 2600), kraft = (.22 + .4 * voll + .38 * auf) * atem, hof = g.createRadialGradient(mond.x, mond.y, mond.r * .8, mond.x, mond.y, mond.r * 2.4);
    hof.addColorStop(0, `rgba(255,222,160,${.6 * kraft})`); hof.addColorStop(.4, `rgba(255,206,140,${.2 * kraft})`); hof.addColorStop(1, 'rgba(255,206,140,0)'); g.globalAlpha = klar; g.fillStyle = hof; g.fillRect(mond.x - mond.r * 2.4, mond.y - mond.r * 2.4, mond.r * 4.8, mond.r * 4.8);
    dingMalen(g, 'mond', F, mond.x, mond.y + mond.r, mond.r * 2, 1, '', klar);
    const zeit = vorn ? 1e9 : t - los, jetzt = A.ruhe ? l.length : l.findIndex(o => o.ab * bauen + FLUG > zeit), bis = jetzt < 0 ? l.length : jetzt, k = masse;
    if (!kugel) { kugel = leinwand(k * 2.12, k * 2.12); }
    if (gelegt < bis) { const q = kugel.getContext('2d'), m = k * 1.06; for (let n = 0; gelegt < bis && n < (A.ruhe || vorn ? 12 : 4); n++, gelegt++) { const o = l[gelegt]; legen(q, o, m + o.x * k, m + o.y * k, k, o.z); } wort.textContent = `Nacht ${l[gelegt - 1].m.nacht}`; if (t - klang > 230) { klang = t; K.notenAus(G.loecher(G.mondRaster(l[gelegt - 1].m, 96))).slice(0, 5).forEach((n, j) => K.zunge(n.m, { v: .2, x: n.x, in: j * .05, weich: .4 })); } }
    if (klar === 1) { const r = mond.r * 1.06; g.globalAlpha = 1; g.drawImage(kugel, mond.x - r, mond.y - r, r * 2, r * 2); }
    // Zum Rand hin wird die Kugel dunkler, links oben trifft sie das Licht
    g.save(); g.beginPath(); g.arc(mond.x, mond.y, mond.r * 1.004, 0, 7); g.clip(); const s = g.createRadialGradient(mond.x - mond.r * .28, mond.y - mond.r * .3, mond.r * .1, mond.x, mond.y, mond.r * 1.02); s.addColorStop(0, `rgba(255,240,205,${.1 + .22 * auf})`); s.addColorStop(.45, 'rgba(120,60,20,0)'); s.addColorStop(.82, `rgba(40,16,10,${.3 - .1 * auf})`); s.addColorStop(1, `rgba(20,8,12,${.72 - .22 * auf})`); g.globalAlpha = klar; g.fillStyle = s; g.fillRect(mond.x - mond.r * 1.1, mond.y - mond.r * 1.1, mond.r * 2.2, mond.r * 2.2);
    if (auf) { const w = g.createRadialGradient(mond.x, mond.y, 0, mond.x, mond.y, mond.r); w.addColorStop(0, '#fff3d0'); w.addColorStop(.6, '#ffd994'); w.addColorStop(1, '#d88a4a'); g.globalCompositeOperation = 'overlay'; g.globalAlpha = auf * .62; g.fillStyle = w; g.fillRect(mond.x - mond.r * 1.1, mond.y - mond.r * 1.1, mond.r * 2.2, mond.r * 2.2); g.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = klar * .3; g.fillStyle = muster ||= faserMuster(g); g.fillRect(mond.x - mond.r, mond.y - mond.r, mond.r * 2, mond.r * 2); g.restore(); g.globalAlpha = 1;
    // Was gerade heranfliegt
    if (!A.ruhe && !vorn && zeit > 0) for (let i = gelegt; i < l.length; i++) { const o = l[i], q = (zeit - o.ab * bauen) / FLUG; if (q < 0) break; const e = sanft(klemme(q)), w = o.w * .37 + 1, fern = 1.55 + (i % 5) * .12, x = lerp(Math.cos(w) * fern, o.x, e), y = lerp(Math.sin(w) * fern * .9, o.y, e) - Math.sin(e * Math.PI) * .16, gross = 1 + (1 - e) * 1.1 + Math.sin(e * Math.PI) * .5; legen(g, o, mond.x + x * mond.r, mond.y + y * mond.r, mond.r * gross, lerp(1, o.z, e * e), klemme(q * 4)); }
    if (gelegt >= l.length && !fertig && klar === 1) { fertig = t; K.grosserFalz(42); wort.classList.add('weg'); }
    if (fertig && !da && (A.ruhe || t - fertig > 2300)) {
      da = t || 1; f.querySelector('h2').textContent = 'Dein Papier reicht bis zum Mond.'; f.querySelector('.satz').innerHTML = '42 Falze, 439.805 Kilometer. Und der Mond, bei dem du ankommst, ist aus den Monden gemacht, die du unterwegs geschnitten hast.';
      f.classList.add('da'); const b = f.querySelector('button'); b.hidden = false; const merken = () => { worte = [...f.querySelectorAll('h2,.satz,.reise')].map(q => q.getBoundingClientRect()); neu2 = true; }; merken(); S.ende = 1; sichern(); b.onclick = () => { rueckblick(f, S, alle); merken(); f.querySelector('button').onclick = () => { f.onpointerdown = null; f.classList.remove('ende', 'da'); danach(); }; };
    }
  });
}
// Der Ausklang: drei Monde von unterwegs, während der große daneben stehen bleibt
function rueckblick(f, S, alle) {
  const erster = alle[0], letzter = alle[alle.length - 1], bester = alle.slice(1, -1).reduce((a, m) => m.tau > a.tau ? m : a, alle[1] || erster), l = [[erster, erster.nacht === 1 ? 'Der erste' : `Nacht ${erster.nacht}`], [bester, 'Der reichste'], [letzter, 'Der letzte']].filter(([m], i, a) => a.findIndex(q => q[0] === m) === i);
  f.querySelector('.feiertext').innerHTML = `<h2>${letzter.nacht} Nächte unterwegs</h2><div class="reise">${l.map(([m, t]) => `<figure><figcaption><b>${t}</b>${zahl(m.tau)} Tau</figcaption></figure>`).join('')}</div><p class="satz">${S.land.nr} ${S.land.nr === 1 ? 'Land' : 'Länder'} ${S.land.nr === 1 ? 'hat' : 'haben'} unter deinem Licht geblüht. Der Himmel geht weiter.</p><button class="haupt">Weiterfalten</button>`;
  f.querySelectorAll('figure').forEach((q, i) => q.prepend(B.miniMond(l[i][0], 220))); K.zunge(K.stufe(0), { v: .3, lang: 3.4, weich: .5 }); K.zunge(K.stufe(3), { v: .24, in: .25, lang: 3.4, weich: .5 });
}
// Das gefaltete Blatt, von unten gesehen: ein Papierturm, der bis an den Mond reicht
function turm(g, W, H, m, a) {
  const oben = m.y + m.r * .97, unten = H + 20, bu = Math.min(W * .3, 230), bo = 5, seite = (y, v) => m.x + v * lerp(bo, bu, (y - oben) / (unten - oben)) / 2; g.save(); g.globalAlpha = a;
  const flaeche = (l, r, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(seite(oben, l), oben); g.lineTo(seite(oben, r), oben); g.lineTo(seite(unten, r), unten); g.lineTo(seite(unten, l), unten); g.fill(); };
  flaeche(-1, 1, '#c9b285'); flaeche(.45, 1, '#f3e4bf'); g.beginPath(); g.moveTo(seite(oben, -1), oben); g.lineTo(seite(oben, 1), oben); g.lineTo(seite(unten, 1), unten); g.lineTo(seite(unten, -1), unten); g.clip();
  g.strokeStyle = '#5d4522'; for (let k = 1; k < 60; k++) { const q = (k / 60) ** 2.3, y = oben + (unten - oben) * q; g.globalAlpha = a * (.12 + (k * 7 % 5) * .06); g.lineWidth = .6 + q * 2; g.beginPath(); g.moveTo(seite(y, -1), y); g.lineTo(seite(y, .45), y); g.lineTo(seite(y, 1), y - (unten - y + 60) * .03 * q); g.stroke(); }
  g.globalAlpha = a * .5; g.fillStyle = faserMuster(g); g.fillRect(0, oben, W, H); g.globalAlpha = a; const d = g.createLinearGradient(0, oben, 0, H); d.addColorStop(0, 'rgba(5,9,22,0)'); d.addColorStop(.45, 'rgba(5,9,22,.72)'); d.addColorStop(1, 'rgba(5,9,22,.96)'); g.fillStyle = d; g.fillRect(0, oben, W, H); g.restore();
}
