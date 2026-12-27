// Aufhängen und Nacht: Lage um Lage auf, ein Halt, dann das Licht.
import * as G from './geo.js';
import * as R from './regeln.js';
import * as B from './bild.js';
import * as K from './klang.js';
import * as Z from './buehne.js';
import * as Y from './szene.js';
import * as Pa from './papier.js';
import * as O from './ueber.js';
import * as Fe from './feste.js';
import { nebelBild } from './ort.js';
import { leinwand, rgb1, weich, misch } from './malen.js';

import { A, $, T, zahl, jetzt, klemme } from './kern.js';
import { worteWeg, lageAuf, laeuft, bogenJetzt, geistSetzen, leeren as tischLeeren } from './tisch.js';
import { sage } from './leiste.js';
import { sichern, zurueck } from './spiel.js';
import { morgen, zeigenEnde } from './morgen.js';

const lerp = (a, b, t) => a + (b - a) * t;

export function hochMitIhm() {
  if (A.zeig) return zeigenEnde();
  if (A.modus !== 'tisch' || laeuft()) return; if (!T().schnitte.length) { K.geraeusch('leg', { v: .15 }); return sage(T().falze.length ? 'Schneide erst etwas aus, dann hängst du den Mond auf.' : 'Falte und schneide erst, dann hängst du den Mond auf.'); }
  worteWeg(); zurueck(); A.tiefeVorher = T().tiefe; A.modus = 'auf'; geistSetzen(null); $('ui').classList.add('weg'); K.plattenspieler(null);
  // Die erste Lage braucht am längsten, dann wird es immer schneller
  const alle = T().tiefe; let nr = 0;
  const naechste = () => T().tiefe > 0 ? lageAuf(A.ruhe ? 60 : Math.max(120, 780 * .6 ** nr++), naechste) : setTimeout(nachtBeginn, A.ruhe ? 30 : alle ? 340 : 200);
  naechste();
}

function nachtBeginn() {
  const { S } = A, vonBlick = { ...A.blick }, papier = S.papier, warTag = !!S.tag?.offen, rp = R.radius(S), F = B.farben(S), wasser = R.wasser(S);
  Y.vorbereiten(S, A.W, A.H, A.P);
  const e = R.aufhaengen(S, jetzt()); if (!warTag) S.bericht = { tau: e.tau, n: e.blueten, kette: e.kette, neu: e.neu.length, erf: e.erfuellt }; sichern(); // erst sichern, dann zeigen. Der Bericht ist für den Fall, dass jemand mitten in der Nacht geht
  A.verlauf = []; e.ausbauVorher = { ...S.ausbau };
  const gr = Math.min(1300, Math.round(Math.max(vonBlick.s, 200) * A.P * 2.08)), mond = B.mondBild({ ...e.mond, papier }, gr, e.raster), insel = B.inselBild(e.raster, gr);
  const zu = i => e.schnitte.findIndex(k => k.treffer.includes(i)), nr = e.schnitte.map(() => 0);
  const N = A.N = { e, F, mal: F.l, rp, wasser, t: 0, eile: 1, vonBlick, mond, licht: Y.lichtTextur(e.raster), haken: G.haken(e.raster), warTag, naechster: 0, tau: 0, pops: [], tropfen: [], funken: [], kette: 0, von: null, nach: null, weg: 1, flaeche: e.raster.wem.reduce((a, x) => a + (x >= 0), 0) / (e.raster.wem.length * .785) };
  if (e.fest) N.fest = { art: e.fest, F, W: A.W, H: A.H }; N.sterne = e.vorher.filter(p => p.art === 'x' && e.status[p.id] === 'auf').map(p => ({ p, w: K.winkel(p.x, p.y) }));
  N.auf = e.vorher.filter(p => p.art !== 'x' && ['auf', 'mit'].includes(e.status[p.id])).map(p => ({ p, w: K.winkel(p.x, p.y), k: zu(p.id) })).sort((a, b) => a.w - b.w);
  for (const a of N.auf) a.n = ++nr[a.k];
  N.offen = new Map(N.auf.map(a => [a.p.id, a]));
  N.wach = e.vorher.filter(p => e.status[p.id] === 'geweckt').map(p => ({ p, w: K.winkel(p.x, p.y) }));
  N.stumm = K.notenAus(G.loecher(e.raster)); N.stummNr = 0; N.alle = e.vorher.slice().sort((a, b) => a.y - b.y);
  if (insel) { // Herausgefallene Inseln: das Blatt, auf die Inseln zugeschnitten
    const l = leinwand(gr, gr), h = l.getContext('2d'); h.drawImage(B.papierBild({ falze: e.mond.falze, schnitte: e.mond.schnitte }, papier, 0, gr), 0, 0); h.globalCompositeOperation = 'destination-in'; h.drawImage(insel, 0, 0); N.insel = l;
  }
  N.dauer = N.auf.length > 30 ? 8200 : N.auf.length > 8 ? 6600 : 4600;
  N.t1 = insel ? 1000 : 60; N.t2 = N.t1 + 1700; N.t25 = N.t2 + 320; N.t3 = N.t25 + 1500; N.t4 = N.t3 + N.dauer; N.t5 = N.t4 + 900;
  N.neu = S.pflanzen.filter(p => e.neu?.includes(p.id)); N.stern = Z.wolke(new Float32Array(Array.from({ length: 220 }, () => { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()); return [Math.cos(a) * d, Math.sin(a) * d, Math.random(), Math.random()]; }).flat()));
  N.rueckt = auseinander(e.vorher, rp); nachtMasse(); A.modus = 'nacht'; K.phase('nacht'); if (insel) K.geraeusch('auf', { v: .5 });
}
// Nachts schaut man schräg aufs Land. Tiere, die dabei ineinander stünden, rücken für das Bild ein Stück zur Seite
export function auseinander(l, rp) {
  const tiere = l.filter(p => 'skfv'.includes(p.art)).map(p => ({ p, x: p.x, y: p.y, fest: !'sv'.includes(p.art) })), weit = 5 * rp;
  for (let n = 0; n < 12; n++) for (const a of tiere) for (const b of tiere) {
    if (a === b || a.fest) continue; const dx = a.x - b.x || .001, dy = (a.y - b.y) * .62, d = Math.hypot(dx, dy); if (d >= weit) continue;
    const s = (Math.sqrt(weit * weit - dy * dy) - Math.abs(dx)) * (b.fest ? 1 : .5) * Math.sign(dx), x = a.x + s; a.x = Math.hypot(x, a.y) < .96 ? x : a.x - s * .5;
  }
  return new Map(tiere.filter(t => t.x !== t.p.x).map(t => [t.p.id, { ...t.p, x: t.x }]));
}
export function nachtEnde() { const N = A.N; if (!N) return; Z.weg(N.mond, N.insel); Z.wegT(N.licht); Z.wolkeWeg(N.stern); Z.zwischenbildWeg(N.strahl); Z.zwischenbildWeg(N.unten); A.N = null; O.leeren(); tischLeeren(); }

// Wo Mond und Land hängen: hochkant übereinander, quer mit mehr Land
export function platzImBild(W, H) {
  const quer = W > H * 1.05; return { R: quer ? Math.min(W * .33, H * .6) : Math.min(W * .47, H * .33), gx: W / 2, gy: quer ? H * .755 : H * .7, r: quer ? H * .192 : Math.min(W * .34, H * .175), mx: W / 2, my: quer ? H * .24 : H * .29 };
}
export function nachtMasse() {
  const N = A.N, { W, H } = A; if (!N) return;
  N.m = platzImBild(W, H); N.quer = W > H * 1.05; N.von = N.nach = null; N.weg = 1; festWeg(N);
}
const festWeg = N => { Z.zwischenbildWeg(N.strahl); Z.zwischenbildWeg(N.unten); N.strahl = N.unten = null; };
// Kommt die Morgenkarte, fährt die Kamera so weit zurück, dass Mond und Land im freien Teil ganz zu sehen sind
export function platzMachen({ x = A.W, y = A.H }, sofort) {
  const { N } = A; if (!N) return; const { m, quer } = N, oben = 8, neu = { ...m };
  if (quer) { neu.R = Math.min(m.R, x * .48); neu.r = Math.min(m.r, x * .27); neu.gx = neu.mx = x / 2; }
  else { // der Garten so tief wie möglich, damit der Mond nicht in den Blüten hängt
    neu.r = Math.min(m.r, Math.max((y - oben) * .25, Math.min(36, (y - oben - 6) / 2))); neu.R = Math.min(m.R, Math.max(y * .5, m.R * .55));
    neu.gy = Math.min(m.gy, Math.max(y - 10 - neu.R * .37, oben + neu.r * 2.16 + neu.R * .37)); neu.my = Math.max(oben + neu.r, Math.min(m.my, neu.gy - neu.R * .37 - neu.r * 1.16));
  }
  if (N.nach && Object.keys(neu).every(k => Math.abs(N.nach[k] - neu[k]) < 1)) return;
  N.von = lageJetzt(N); N.nach = neu; N.weg = sofort || A.ruhe ? 1 : 0; A.dreck = true;
}
const lageJetzt = N => { if (!N.nach) return N.m; if (N.weg >= 1) return N.nach; const q = weich(0, 1, N.weg), l = {}; for (const k in N.nach) l[k] = lerp(N.von[k], N.nach[k], q); return l; };

export function nachtZeichnen(dt, echt = dt) {
  const { N, S, W, H, ruhe } = A, { e, F } = N; if (N.weg < 1) N.weg = Math.min(1, N.weg + echt / 720); const m = lageJetzt(N), steht = N.weg >= 1; N.t += dt * N.eile * (ruhe ? 2 : 1); const t = N.t, uhr = performance.now();
  const a = weich(N.t1, N.t2, t), hell = weich(N.t25, N.t25 + 900, t), st = klemme((t - N.t3) / N.dauer), leucht = Math.min(1.12, .62 + e.hell * .2), an = hell * leucht, ox = m.gx - N.m.gx, oy = m.gy - N.m.gy, b = N.vonBlick;
  // Kamera: vom Blick senkrecht auf den Tisch zum Blick ins Land
  const steigt = a - Math.sin(a * Math.PI) * .08, pendel = ruhe ? 0 : Math.sin((t - N.t2) / 520) * Math.exp(-Math.max(0, t - N.t2) / 900) * (t > N.t2 ? .013 : 0);
  if (N.fest) { N.fest.W = W; N.fest.H = H; } const wiegt = N.fest?.art === 'sturm' && !ruhe ? Math.sin(uhr / 760) * .024 * a : 0;
  const mx = lerp(b.x, m.mx, a) + (pendel + wiegt) * m.my, my = lerp(b.y, m.my, a) - Math.sin(a * Math.PI) * m.r * .35, r = lerp(b.s, m.r, a);
  const v = { gx: lerp(b.x, m.gx, steigt), gy: lerp(b.y, m.gy, steigt), R: lerp(b.s, m.R, steigt), kipp: a, leucht: an, rund: hell, zeiger: st > 0 && st < 1 ? st : -1, dunkel: lerp(.5, N.fest?.art === 'voll' ? .7 : 1, a), lampe: .5 * (1 - weich(0, .7, a)), zeit: ruhe ? 5200 : uhr, himmel: N.fest && ((v, a) => Fe.hinten(N.fest, v, a)), licht: N.licht, mx, my, r, ox, oy, schein: .42 / Math.sqrt(1 + N.auf.length / 6) };
  Z.leeren(0, 0, 0); Y.hintergrund(v);
  // Das Umland ändert sich nicht mehr, sobald alles steht: einmal malen, dann nur noch zeigen
  const wo = `${m.gx}|${m.gy}|${m.R}|${m.r}|${Z.schaerfe()}`; if (N.wo !== wo) { N.wo = wo; festWeg(N); }
  if (a === 1 && hell === 1 && steht) { const s = Z.schaerfe(); if (!N.unten) { N.unten = Z.zwischenbild(Math.round(W * s), Math.round(H * s)); Z.hinein(N.unten, () => Y.boden(v, 'unten')); } Z.bild(N.unten.t, 0, 0, W, H, { teil: Z.KOPFUEBER }); Y.boden(v, 'oben'); } else Y.boden(v);
  Y.bueschel(v);

  // Pflanzen
  const liste = [];
  for (const p of N.alle) {
    const o = N.offen.get(p.id), da = o && st > o.w, seit = da ? (st - o.w) * N.dauer : 0, q = { p, hell: 0, offen: 0 };
    if (o) { q.offen = da ? klemme(seit / 620) : 0; q.hell = an * (da ? .5 + .5 * Math.exp(-seit / 380) : .3); q.schein = da ? an * (klemme(seit / 300) + .8 * Math.exp(-seit / 500)) : 0; if (da && seit < 700) q.gr = 1 + Math.sin(klemme(seit / 700) * Math.PI) * .16; }
    else if (!'bzku'.includes(p.art)) { q.offen = 1; q.hell = hell * .16; } else q.hell = hell * .08;
    if (p.art === 'f') q.offen = da ? .55 + .45 * Math.abs(Math.sin(uhr / 160)) : .12 + .1 * Math.sin(uhr / 900 + p.id);
    if (p.art === 'g') q.a = .65 + .35 * Math.sin(uhr / 300 + p.id);
    if (p.art === 's' && e.status[p.id] === 'geweckt') { const w = N.wach.find(x => x.p === p); if (st > w.w) { const z = (st - w.w) * N.dauer / 1100; q.wach = true; q.sprung = Math.abs(Math.sin(z * 8)) * m.R * .1 * Math.max(0, 1 - z); q.a = klemme(1.5 - z); q.hell = .3; } }
    if (p.art === 'p' && e.status[p.id] === 'verbrannt') q.a = 1 - st;
    if (p.art === 'x') { const s = N.sterne.find(x => x.p === p), z = s ? (st - s.w) * N.dauer / 900 : 0; q.offen = 1; q.hell = .35 + hell * .3; q.schein = .55 * a; if (z > 0) { q.sprung = m.R * .5 * z * z; q.a = klemme(2.2 - z * 2.2); q.hell = 1; q.schein = 1.4 * (1 - klemme(z)); q.gr = 1 + z * .5; } else if (t > N.t4 && !s) q.a = 1 - klemme((t - N.t4) / 700); }
    if (p.art === 'v') { const g = N.wach.find(x => x.p === p), z = g ? Math.max(0, st - g.w) * N.dauer / 1500 : Math.max(0, t - N.t4 - 120 * (p.id % 3)) / 1500; q.hell = .3 + hell * .2; q.offen = z > 0 ? .5 + .5 * Math.sin(uhr / 75) : .2 + .05 * Math.sin(uhr / 1100 + p.id); if (z > 0) { q.sprung = m.R * .9 * z * z; q.a = klemme(2 - z * 2); } }
    q.p = N.rueckt.get(p.id) || p; liste.push(q);
  }
  if (t > N.t4) { // neue Keime schieben sich aus dem Boden
    N.neu.forEach((p, i) => { const z = klemme((t - N.t4 - i * 60) / 700); if (z > 0) liste.push({ p: { ...p, ruht: 0 }, offen: 0, hell: .3, gr: .55 + .45 * z, stauch: Math.max(.05, z + Math.sin(z * Math.PI) * .22) }); });
    if (!N.keimton) { N.keimton = 1; N.neu.slice(0, 8).forEach((p, i) => K.zunge(K.stufe(7 + i), { v: .16, in: i * .06, x: p.x, weich: .5, lang: 1 })); }
    liste.sort((x, y) => x.p.y - y.p.y);
  }
  if (a > .02) Y.pflanzen(liste, S.land && { ...S, falze: S.falze }, { ...v, rp: N.rp });
  nebel(e.nebelVorher, v, a);

  // Lichtbündel: einmal gerechnet, dann eingeblendet
  const M = rgb1(F.l), bahn = { uLicht: N.licht, uVon: [m.mx, m.my], uNach: [m.gx, m.gy], uK: m.r, uR: m.R, uQ: Y.FLACH, uPer: Y.PER, uMond: M };
  if (hell > 0) {
    if (!N.lichtton) { N.lichtton = 1; K.licht(); }
    if (!N.strahl) { N.strahl = Z.zwischenbild(Math.ceil(W * A.P / (steht ? 3 : 6)), Math.ceil(H * A.P / (steht ? 3 : 6))); Z.hinein(N.strahl, () => Z.strahl(bahn)); }
    const stark = 1.35 / (1 + N.flaeche * 3.4) * an * (1 + .5 * Math.exp(-Math.max(0, t - N.t25 - 700) / 600)); Z.bild(N.strahl.t, 0, 0, W, H, { a: stark, plus: 1, teil: Z.KOPFUEBER });
    if (!ruhe) Z.wolkeZeichnen('staub', N.stern, { ...bahn, uZeit: uhr / 1000, uStark: an });
  }
  // Der Mond am Faden
  if (a < .5) { if (a < .3) Pa.unterlage(bogenJetzt(), { x: mx, y: my, s: r }, { a: 1 - a / .3, hoch: a * 4, loch: 0 }); }
  const dreh = (pendel + wiegt) * 1.6; Z.mond({ uB: Z.tex(N.mond), uLicht: N.licht, uMond: M, uHell: hell, uZeiger: v.zeiger, uKraft: 1, uO: [mx, my], uG: r * 2.08, uDreh: dreh, uNacht: a });
  if (a < .35) Pa.liegend(bogenJetzt(), { x: mx, y: my, s: r }, 1, 1 - a / .35);
  if (N.insel && t < N.t1 + 700) { const z = Math.max(0, (t - 180) / (N.t1 + 350)); if (z < 1) { if (!N.fallton) { N.fallton = 1; K.geraeusch('auf', { v: .6, h: .3 }); } const g = r * 2.08; Z.bild(N.insel, mx - g / 2 + Math.sin(z * 8) * 24 * z, my - g / 2 + z * z * H * .6, g, g, { a: 1 - weich(.74, 1, z), dreh: z * .7 }); } }
  Y.vorn(v);

  // Tautropfen steigen aus den Blüten zum Zähler
  const zx = W / 2, zy = zielHoehe();
  N.tropfen = N.tropfen.filter(d => { d.t += dt * N.eile; const z = klemme(d.t / 900), q = z * z * (3 - 2 * z), x = lerp(d.x, zx, q) + Math.sin(z * Math.PI) * d.s, y = lerp(d.y, zy, q ** 1.3), g = 34 * (1 - .4 * z) * Math.min(1, d.t / 120); Z.bild(Y.hofBild(), x - g / 2, y - g / 2, g, g, { farbe: M, plus: 1 }); Z.bild(Y.hofBild(), x - g * .15, y - g * .15, g * .3, g * .3, { plus: .2 }); if (z >= 1) { N.tau += d.wert; stupsen(); return false; } return true; });

  // Wo eine Blüte aufgeht, stieben Lichtpunkte heraus
  N.funken = N.funken.filter(f => { f.t += dt * N.eile / 1000; const z = f.t / f.d; if (z >= 1) return false; const x = f.x + f.vx * f.t, y = f.y + f.vy * f.t + 46 * f.t * f.t, g = f.g * (1 - z * z); Z.bild(Y.hofBild(), x - g / 2, y - g / 2, g, g, { farbe: f.f, plus: 1 }); return true; });

  // ---------- Überlage ----------
  O.leeren(); if (N.fest && a > .02) Fe.vorne(N.fest, v, a); if (a > .5) O.haengen(m.mx, mx, my, r, dreh, N.haken, .45 * weich(.5, 1, a));
  if (t > N.t3 && t < N.t4 && S.nacht < 5 && N.eile === 1) O.text('Tippen spult vor', W / 2, H - 42, 19, '#cfd8e2', .9);
  // Töne und Blüten, wenn der Zeiger sie trifft
  const oben = p => { const [x, y, k] = Y.punkt(v, p.x, p.y); return [x, y - Y.pflanzenGroesse(S, { ...v, rp: N.rp }, p) * k * .72]; };
  while (N.naechster < N.auf.length && N.auf[N.naechster].w <= st) {
    const o = N.auf[N.naechster++], sch = e.schnitte[o.k], riss = sch.geweckt.length, ton = K.tonFuer(Math.hypot(o.p.x, o.p.y)), [x, y] = oben(o.p); N.kette = Math.max(N.kette, riss ? 0 : o.n);
    K.zunge(ton, { v: .5, x: o.p.x }); if (!riss && o.n > 3) K.zunge(ton + 12, { v: Math.min(.3, o.n * .03), x: o.p.x, lang: 1.2 });
    { const text = '×' + (riss ? 1 : o.n), g = riss ? 22 : Math.min(46, 24 + o.n * 1.6), nah = N.pops.find(q => q.t < 850 && Math.hypot(q.x - x, q.y - y + 16) < 54); if (nah) Object.assign(nah, { t: 100, text, g }); else N.pops.push({ x, y: y - 16, t: 0, text, g }); } // dicht beieinander: eine Zahl statt zweier übereinander
    funkeln(N, x, y, riss ? 3 : Math.min(12, 6 + o.n)); N.tropfen.push({ x, y, t: -60, s: (Math.random() - .5) * 120, wert: sch.tau / sch.treffer.length });
  }
  for (const s of N.sterne) if (!s.ok && st > s.w) { s.ok = 1; const [x, y] = oben(s.p); K.zunge(K.stufe(9), { v: .4, x: s.p.x, lang: 3 }); K.zunge(K.stufe(11), { v: .3, x: s.p.x, in: .09, lang: 3 }); N.pops.push({ x, y: y - 18, t: 0, text: '×2', g: 40, f: '#ffd766' }); funkeln(N, x, y, 16); }
  for (const w of N.wach) if (!w.ok && st > w.w) { w.ok = 1; K.wehe(); const [x, y] = oben(w.p); N.pops.push({ x, y: y - 20, t: 0, text: w.p.art === 'v' ? 'fliegt auf' : 'geweckt', g: 22, f: '#ff9b80' }); }
  while (N.stummNr < N.stumm.length && N.stumm[N.stummNr].w <= st) { const n = N.stumm[N.stummNr++]; K.zunge(n.m, { v: .13 * n.v, x: n.x, weich: .6, lang: 2.8 }); }
  N.pops = N.pops.filter(p => { p.t += dt * N.eile; const z = p.t / 1100; if (z > 1) return false; O.text(p.text, p.x, p.y - z * 34, p.g * (z < .15 ? .6 + z * 3.4 : 1.1 - .1 * Math.min(1, z * 3)), p.f || misch(F.l, '#ffffff', .3), 2.4 - z * 2.4); return true; });
  const zae = $('zaehler'); zae.hidden = t < N.t3 || !!N.zu; zae.style.visibility = N.tau > 0 || t > N.t4 ? '' : 'hidden'; const wert = zahl(st >= 1 && !N.tropfen.length ? e.tau : Math.min(N.tau, e.tau)); if (zae.firstElementChild.textContent !== wert) zae.firstElementChild.textContent = wert; zae.lastElementChild.textContent = N.kette > 1 ? `Kette ${N.kette}` : '';
  if (t > N.t5 + 350 && !N.zu) { N.zu = 1; A.modus = 'morgen'; zae.hidden = true; K.phase('morgen'); morgen(); }
}
function funkeln(N, x, y, n) { if (A.ruhe) return; const warm = rgb1(N.F.f[0]), hell = rgb1(misch(N.F.l, '#ffffff', .4)); for (let i = 0; i < n; i++) { const w = -Math.PI / 2 + (Math.random() - .5) * 2.7, k = 26 + Math.random() * 62; N.funken.push({ x, y, vx: Math.cos(w) * k, vy: Math.sin(w) * k, t: 0, d: .55 + Math.random() * .65, g: 7 + Math.random() * 9, f: i % 3 ? hell : warm }); } }
const zielHoehe = () => { const r = $('zaehler').getBoundingClientRect(); return r.height ? r.top + r.height / 2 : 60; };
function stupsen() { const b = $('zaehler').firstElementChild; if (A.ruhe) return; b.getAnimations?.().forEach(x => x.cancel()); b.animate?.([{ transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' }); }
let schwaden = null;
function nebel(l, v, a) { // drei Bänder je Nebelbank, die langsam aneinander vorbeiziehen
  if (!l.length || a < .02) return; schwaden ||= [0, 1, 2].map(i => nebelBild(i));
  for (const n of l) { const [x, y, k] = Y.punkt(v, n.x, n.y, .05), g = n.r * v.R * 2.5 * k; [[.92, -.3], [1.12, -.16], [.8, -.02]].forEach(([b, h], i) => Z.bild(schwaden[i], x - g * b / 2 + Math.sin(v.zeit / 2600 + i * 2.1 + n.x * 5) * g * .09, y + g * h - g * b * .25, g * b, g * b * .5, { a: a * (.62 + i * .1), farbe: [.62 + v.leucht * .25, .7 + v.leucht * .22, .82 + v.leucht * .12] })); }
}

