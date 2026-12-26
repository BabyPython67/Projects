// Die zwei großen Momente: Ein Wunsch ist erfüllt und das große Blatt wird gefaltet, und die Ankunft am Mond.
import * as G from './geo.js';
import * as R from './regeln.js';
import * as B from './bild.js';
import * as K from './klang.js';
import { leinwand, faserMuster } from './malen.js';
import { stapelSzene } from './stapel.js';
import { dingMalen } from './vergleich.js';
import { A, $, esc, klemme } from './kern.js';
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
const lage = () => A.quer ? { x0: A.W * .02, x1: A.W * .56, y0: A.H * .84 } : { x0: 0, x1: A.W, y0: A.H * .58 };

export function feiern(liste, danach) {
  $('morgen').hidden = true; if (!liste?.length) return danach(); const { S } = A, l = liste.slice(), f = $('feier'); let n = S.falze - l.length;
  const eins = () => {
    uhren.forEach(clearTimeout); uhren = []; if (!l.length) { f.hidden = true; return danach(); } const w = l.shift(); n++; if (n === R.MOND_FALZE && !S.ende) return finale(eins);
    const nr = n, F = B.farben(S); let steht = false;
    f.hidden = false; f.innerHTML = `<canvas></canvas><div class="feiertext"><p class="wunsch">${esc(R.WUNSCHTEXT[w.art](w.ziel))}</p><div class="dick">${R.dickeText(nr)}</div><p>Falz ${nr}: ${R.vergleich(nr)}</p><button class="haupt">Weiter</button></div>`;
    buehne(f, (g, t) => { if (steht === A.W) return; if (stapelSzene(g, A.W, A.H, F, nr, t, { ...lage(), ruhe: A.ruhe }).fertig) steht = A.W; });
    K.geraeusch('hoch', { v: .8, in: .3 }); spaeter(() => K.grosserFalz(nr), A.ruhe ? 200 : 1120); f.querySelector('button').onclick = eins;
  };
  eins();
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
  const wort = f.querySelector('.nacht'), start = A.ruhe ? 0 : DAUER + 500, los = start + 1700; let gelegt = 0, klang = 0, vorn = 0, fertig = 0, da = false, muster = null, kugel = null, masse = 0;
  if (!A.ruhe) { K.geraeusch('hoch', { v: .8, in: .3 }); spaeter(() => K.grosserFalz(42), 1120); }
  f.onpointerdown = () => { if (!da) vorn = 1; }; // ein Tipp legt den Rest auf einmal
  const bild = o => o.bild ||= B.miniMond(o.m, Math.round(Math.max(72, Math.min(230, groesse * masse * 2.1))));
  // Eine Schuppe an ihrem Platz, x und y von -1 bis 1, schräg gestellt wie die Kugel dort
  const legen = (g, o, x, y, r, kipp, a = 1) => { const q = groesse * r; g.save(); g.translate(x, y); g.rotate(o.w); g.scale(kipp, 1); g.rotate(-o.w); g.globalAlpha = a; g.shadowColor = '#1a0a04b0'; g.shadowBlur = q * .22; g.shadowOffsetY = q * .05; g.drawImage(bild(o), -q, -q, q * 2, q * 2); g.restore(); };
  buehne(f, (g, t) => {
    const { W, H, P } = A, L = lage(), u = A.ruhe ? 1 : klemme((t - start) / 1700), flug = sanft(u); if (da && A.ruhe && t - da > 1500) return;
    // Erst groß in der Mitte, zum Schluss rückt er zur Seite und macht Platz für die Worte
    const seite = fertig ? sanft(A.ruhe ? 1 : klemme((t - fertig - 1100) / 1500)) : 0, mitte = { x: W / 2, y: H * (A.quer ? .455 : .4), r: Math.min(W, H) * (A.quer ? .395 : .43) }, ziel = A.quer ? { x: W * .27, y: H * .48, r: Math.min(W * .235, H * .42) } : { x: W / 2, y: H * .31, r: Math.min(W * .42, H * .26) };
    const mond = { x: lerp(mitte.x, ziel.x, seite), y: lerp(mitte.y, ziel.y, seite), r: lerp(mitte.r, ziel.r, seite) }, neu = Math.ceil(Math.max(mitte.r, ziel.r) * Math.min(1.6, P)); if (neu !== masse) { masse = neu; kugel = null; gelegt = 0; for (const o of l) o.bild = null; }
    // Während der Turm noch wächst, werden die Bilder vorbereitet
    const offen = l.find(o => !o.bild); if (offen) bild(offen);
    // Vom gefalteten Blatt aus geht es auf den Mond zu, der daneben hängt
    const platz = L.x1 - L.x0, klein = { x: L.x0 + platz * .74, y: L.y0 * (1 - .56 * 3.844e8 / R.dicke(42)), r: Math.min(platz, H) * .083 };
    if (flug < 1) { const r = klein.r * (mond.r / klein.r) ** flug, x = lerp(klein.x, mond.x, flug), y = lerp(klein.y, mond.y, flug), z = r / klein.r; g.save(); g.translate(x, y); g.scale(z, z); g.translate(-klein.x, -klein.y); stapelSzene(g, W, H, F, 42, Math.min(t, DAUER), { ...L, ruhe: A.ruhe }); g.restore(); if (!flug) return; Object.assign(mond, { x, y, r }); }
    g.globalAlpha = klemme(flug * 1.6 - .6); const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#02040b'); v.addColorStop(1, '#0a1226'); g.fillStyle = v; g.fillRect(0, 0, W, H); const klar = g.globalAlpha;
    for (const [x, y, k, q] of sterne) { g.globalAlpha = klar * (.35 + .5 * Math.abs(Math.sin(t / 1400 + q * 9))); g.fillStyle = '#fff'; g.beginPath(); g.arc(x * W, y * H, k, 0, 7); g.fill(); }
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
      da = t || 1; f.querySelector('h2').textContent = 'Dein Papier reicht bis zum Mond.'; f.querySelector('.satz').innerHTML = '42 Falze, 439.805 Kilometer. Und der Mond, bei dem du ankommst, ist aus den Monden gemacht, die du unterwegs geschnitten hast.<br>Dahinter geht es weiter.';
      f.classList.add('da'); const b = f.querySelector('button'); b.hidden = false; S.ende = 1; sichern(); b.onclick = () => { f.onpointerdown = null; f.classList.remove('ende', 'da'); danach(); };
    }
  });
}
// Das gefaltete Blatt, von unten gesehen: ein Papierturm, der bis an den Mond reicht
function turm(g, W, H, m, a) {
  const oben = m.y + m.r * .97, unten = H + 20, bu = Math.min(W * .3, 230), bo = 5, seite = (y, v) => m.x + v * lerp(bo, bu, (y - oben) / (unten - oben)) / 2; g.save(); g.globalAlpha = a;
  const flaeche = (l, r, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(seite(oben, l), oben); g.lineTo(seite(oben, r), oben); g.lineTo(seite(unten, r), unten); g.lineTo(seite(unten, l), unten); g.fill(); };
  flaeche(-1, 1, '#c9b285'); flaeche(.45, 1, '#f3e4bf'); g.beginPath(); g.moveTo(seite(oben, -1), oben); g.lineTo(seite(oben, 1), oben); g.lineTo(seite(unten, 1), unten); g.lineTo(seite(unten, -1), unten); g.clip();
  g.strokeStyle = '#5d4522'; for (let k = 1; k < 60; k++) { const q = (k / 60) ** 2.3, y = oben + (unten - oben) * q; g.globalAlpha = a * (.12 + (k * 7 % 5) * .06); g.lineWidth = .6 + q * 2; g.beginPath(); g.moveTo(seite(y, -1), y); g.lineTo(seite(y, .45), y); g.lineTo(seite(y, 1), y - (unten - y + 60) * .03 * q); g.stroke(); }
  g.globalAlpha = a * .5; g.fillStyle = faserMuster(g); g.fillRect(0, oben, W, H); g.globalAlpha = a; const d = g.createLinearGradient(0, oben, 0, H); d.addColorStop(0, 'rgba(5,9,22,0)'); d.addColorStop(.45, 'rgba(5,9,22,.72)'); d.addColorStop(1, 'rgba(5,9,22,.96)'); g.fillStyle = d; g.fillRect(0, oben, W, H); g.restore();
}
