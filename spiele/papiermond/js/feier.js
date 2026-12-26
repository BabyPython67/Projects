// Die zwei großen Momente: Ein Wunsch ist erfüllt und das große Blatt wird gefaltet, und die Ankunft am Mond.
import * as G from './geo.js';
import * as R from './regeln.js';
import * as B from './bild.js';
import * as K from './klang.js';
import { leinwand, rauschen, rgb, faserMuster } from './malen.js';
import { stapelSzene } from './stapel.js';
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
const lage = () => A.quer ? { cx: A.W * .27, y0: A.H * .84 } : { cx: A.W / 2, y0: A.H * .58 };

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

// ---------- Die Ankunft: ein Mond, geformt aus allen Monden, die du geschnitten hast ----------
// Wo oft Löcher waren, liegt helles Hochland, wo selten, dunkle Ebenen
const Q = 150; // so fein wird gezählt, gezeichnet wird weich vergrößert
const VERLAUF = [[0, 26, 20, 38], [.28, 92, 66, 62], [.55, 196, 154, 102], [.8, 250, 222, 166], [1, 255, 250, 232]];
const farbe = (() => { const l = new Uint8Array(1024 * 3); let e = 1; for (let i = 0; i < 1024; i++) { const v = i / 1023; while (VERLAUF[e][0] < v) e++; const p = VERLAUF[e - 1], q = VERLAUF[e], m = (v - p[0]) / (q[0] - p[0]); for (let k = 0; k < 3; k++) l[i * 3 + k] = p[k + 1] + (q[k + 1] - p[k + 1]) * m; } return l; })();
function mondFormer(N) {
  const D = new Float32Array(Q * Q), T = new Float32Array(Q * Q * 3), hoch = new Float32Array(N * N), c = leinwand(N, N), g = c.getContext('2d'), bild = g.createImageData(N, N), d = bild.data, h = N / 2, korn = rauschen(11), sonne = new Float32Array(N * N), fein = new Float32Array(N * N); let n = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, a = (x - h) / (h - 3), b = (y - h) / (h - 3), r2 = a * a + b * b; if (r2 >= 1) continue; sonne[i] = .2 + .84 * Math.max(0, a * .3 - b * .24 + Math.sqrt(1 - r2) * .92) ** .75; fein[i] = .56 + (korn() - .5) * .035; d[i * 4 + 3] = Math.min(255, (1 - Math.sqrt(r2)) * h * 200); }
  const glaetten = q => { const z = new Float32Array(q.length); for (let y = 1; y < Q - 1; y++) for (let x = 1; x < Q - 1; x++) { const i = y * Q + x; z[i] = (q[i] * 4 + (q[i - 1] + q[i + 1] + q[i - Q] + q[i + Q]) * 2 + q[i - Q - 1] + q[i - Q + 1] + q[i + Q - 1] + q[i + Q + 1]) / 16; } return z; };
  return {
    c, dazu(m) { const r = G.mondRaster(m, Q).wem, f = rgb(B.FARBEN[(m.land - 1) % B.FARBEN.length].f[1]); n++; for (let i = 0; i < Q * Q; i++) if (r[i] >= 0) { D[i]++; T[i * 3] += f[0]; T[i * 3 + 1] += f[1]; T[i * 3 + 2] += f[2]; } },
    malen() {
      let w = glaetten(D); for (let k = 0; k < Math.min(2, n / 60 | 0); k++) w = glaetten(w);
      let s = 0, q = 0, z = 0; for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) if ((x - Q / 2) ** 2 + (y - Q / 2) ** 2 < Q * Q * .22) { const v = w[y * Q + x]; s += v; q += v * v; z++; }
      const mitte = s / z, mal = .25 / Math.sqrt(Math.max(1e-3, q / z - mitte * mitte)), k = Q / N;
      for (let y = 0; y < N; y++) { const v = Math.min(Q - 1.01, y * k), j = (v | 0) * Q, b = v - (v | 0); for (let x = 0; x < N; x++) { const u = Math.min(Q - 1.01, x * k), o = j + (u | 0), a = u - (u | 0), e = .5 + ((w[o] * (1 - a) + w[o + 1] * a) * (1 - b) + (w[o + Q] * (1 - a) + w[o + Q + 1] * a) * b - mitte) * mal; hoch[y * N + x] = e < 0 ? 0 : e > 1 ? 1 : e; } }
      for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
        const i = y * N + x; if (!sonne[i]) continue; const o = i * 4, l = (fein[i] + .44 * hoch[i] + 1.15 * ((hoch[i + 2] - hoch[i - 2]) * .55 + (hoch[i + N * 2] - hoch[i - N * 2]) * .6)) * sonne[i], e = l < 0 ? 0 : l > 1 ? 1 : l, f = (e * 1023 | 0) * 3, g0 = ((y * k) | 0) * Q + ((x * k) | 0), m = D[g0], t = m ? .2 * e : 0, r = 1 - t, u = m ? t / m : 0;
        d[o] = farbe[f] * r + T[g0 * 3] * u; d[o + 1] = farbe[f + 1] * r + T[g0 * 3 + 1] * u; d[o + 2] = farbe[f + 2] * r + T[g0 * 3 + 2] * u;
      }
      g.putImageData(bild, 0, 0);
    }
  };
}
export function finale(danach) {
  const { S } = A, f = $('feier'), alle = S.album.slice().sort((x, y) => x.nacht - y.nacht), F = B.farben(S), former = mondFormer(340), bauen = Math.max(2500, Math.min(9500, alle.length * 190)), sterne = Array.from({ length: 260 }, () => [Math.random(), Math.random(), .4 + Math.random() ** 4 * 1.6, Math.random()]);
  uhren.forEach(clearTimeout); uhren = []; f.classList.add('ende'); f.hidden = false; f.innerHTML = '<canvas></canvas><div class="feiertext"><p class="nacht"></p><h2></h2><p class="satz"></p><button class="haupt" hidden>Weiter</button></div>';
  const wort = f.querySelector('.nacht'), start = A.ruhe ? 0 : DAUER + 500; let i = 0, klang = 0, gemalt = -1e3, neu = false, da = false, muster = null;
  if (!A.ruhe) { K.geraeusch('hoch', { v: .8, in: .3 }); spaeter(() => K.grosserFalz(42), 1120); }
  buehne(f, (g, t) => {
    const { W, H } = A, o = lage(), u = A.ruhe ? 1 : klemme((t - start) / 1500), flug = u * u * (3 - 2 * u); if (da && t - da > 1500 && A.ruhe) return;
    if (flug < 1) { const z = 1 + flug * flug * 5; g.save(); if (flug > 0) { const x = o.cx + Math.min(W * .3, 170) * .8, y = o.y0 * .5; g.translate(x, y); g.scale(z, z); g.translate(-x, -y); } stapelSzene(g, W, H, F, 42, Math.min(t, DAUER), { ...o, ruhe: A.ruhe }); g.restore(); if (!flug) return; }
    // Oben der Mond, von unten läuft der Papierturm auf ihn zu
    const R0 = Math.min(W, H) * (A.quer ? .36 : .37), R1 = R0 * (.12 + .88 * flug) * (1 + .012 * Math.sin(t / 2600)), mx = A.quer ? W * .27 : W / 2, my = A.quer ? H * .46 : H * .31; g.globalAlpha = flug;
    const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#02040b'); v.addColorStop(1, '#0a1226'); g.fillStyle = v; g.fillRect(0, 0, W, H); for (const [x, y, k, q] of sterne) { g.globalAlpha = flug * (.35 + .5 * Math.abs(Math.sin(t / 1400 + q * 9))); g.fillStyle = '#fff'; g.beginPath(); g.arc(x * W, y * H, k, 0, 7); g.fill(); }
    g.globalAlpha = flug; const boden = H + 20, bu = Math.min(W * .34, 250), bo = 5; g.save(); g.beginPath(); g.moveTo(mx - bu / 2, boden); g.lineTo(mx - bo / 2, my + R1 * .97); g.lineTo(mx + bo / 2, my + R1 * .97); g.lineTo(mx + bu / 2, boden); g.closePath(); g.clip(); const p = g.createLinearGradient(mx - bu / 2, 0, mx + bu / 2, 0); p.addColorStop(0, '#6d5a3c'); p.addColorStop(.55, '#cdb888'); p.addColorStop(1, '#8f7a52'); g.fillStyle = p; g.fillRect(0, my, W, H); g.fillStyle = '#3b2a12'; for (let k = 1; k < 90; k++) { const y = my + R1 * .97 + (boden - my - R1) * (k / 90) ** 2.4; g.globalAlpha = flug * .4; g.fillRect(0, y, W, .6 + (k / 90) ** 3 * 2.2); } g.globalAlpha = flug; const sch = g.createLinearGradient(0, my + R1, 0, H); sch.addColorStop(0, '#fff3d855'); sch.addColorStop(.3, '#0000'); sch.addColorStop(1, '#02040bdd'); g.fillStyle = sch; g.fillRect(0, my, W, H); g.restore();
    const fertig = A.ruhe ? 1 : klemme((t - start - 1300) / bauen), bis = Math.round(fertig * alle.length); for (let k = 0; i < bis && k < 5; k++, i++) { former.dazu(alle[i]); neu = true; if (t - klang > 230) { klang = t; K.notenAus(G.loecher(G.mondRaster(alle[i], 96))).slice(0, 5).forEach((n, j) => K.zunge(n.m, { v: .2, x: n.x, in: j * .05, weich: .4 })); } }
    if (neu && (t - gemalt > 110 || i >= alle.length)) { neu = false; gemalt = t; former.malen(); wort.textContent = `Nacht ${alle[i - 1].nacht}`; }
    const hof = g.createRadialGradient(mx, my, R1 * .8, mx, my, R1 * 2.3), kraft = .25 + .75 * i / Math.max(1, alle.length); hof.addColorStop(0, `rgba(255,226,170,${.5 * kraft})`); hof.addColorStop(1, 'rgba(255,232,186,0)'); g.fillStyle = hof; g.fillRect(mx - R1 * 2.4, my - R1 * 2.4, R1 * 4.8, R1 * 4.8);
    g.fillStyle = '#2a2130'; g.beginPath(); g.arc(mx, my, R1 * .992, 0, 7); g.fill(); g.imageSmoothingQuality = 'high'; g.drawImage(former.c, mx - R1, my - R1, R1 * 2, R1 * 2);
    g.save(); g.beginPath(); g.arc(mx, my, R1, 0, 7); g.clip(); g.globalAlpha = flug * .4; g.fillStyle = muster ||= faserMuster(g); g.fillRect(mx - R1, my - R1, R1 * 2, R1 * 2); g.restore(); g.globalAlpha = 1;
    if (i >= alle.length && !da) { da = t; K.grosserFalz(42); wort.textContent = ''; f.querySelector('h2').textContent = 'Dein Papier reicht bis zum Mond.'; f.querySelector('.satz').innerHTML = '42 Falze, 439.805 Kilometer. Und der Mond, bei dem du ankommst, ist aus den Monden gemacht, die du unterwegs geschnitten hast.<br>Dahinter geht es weiter.'; f.classList.add('da'); const b = f.querySelector('button'); b.hidden = false; S.ende = 1; sichern(); b.onclick = () => { f.classList.remove('ende', 'da'); danach(); }; }
  });
}
