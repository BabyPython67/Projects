// Holt freie Texturen und Modelle von Poly Haven (CC0) und bereitet sie fuer das Spiel auf.
//   node werkzeug/ausstattung.mjs texturen   -> bilder/<name>_f.webp, bilder/<name>_n.webp
//   node werkzeug/ausstattung.mjs modelle    -> modelle/ausstattung.glb
//   node werkzeug/ausstattung.mjs quellen    -> modelle/QUELLEN.md
//   ohne Wort: alles nacheinander
// Rohdateien landen in kellerspiel/roh-modelle/ (gehoert nicht ins Repo), Pakete liegen in kellerspiel/werkzeug/.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const SPIEL = path.resolve(HIER, '..');
const WURZEL = path.resolve(SPIEL, '../../..');
const ROH = path.join(WURZEL, 'roh-modelle');
const BILDER = path.join(SPIEL, 'bilder');
const MODELLE = path.join(SPIEL, 'modelle');
const holPaket = createRequire(path.join(WURZEL, 'werkzeug', 'package.json'));
const sharp = holPaket('sharp');
const KOPF = { 'User-Agent': 'asset-fetch/1.0' };

async function dateien(id) {
  const ziel = path.join(ROH, id, 'files.json');
  if (!fs.existsSync(ziel)) {
    const a = await fetch(`https://api.polyhaven.com/files/${id}`, { headers: KOPF });
    if (!a.ok) throw new Error(`${id}: ${a.status}`);
    fs.mkdirSync(path.dirname(ziel), { recursive: true });
    fs.writeFileSync(ziel, await a.text());
  }
  return JSON.parse(fs.readFileSync(ziel, 'utf8'));
}
async function laden(url, ziel) {
  if (fs.existsSync(ziel) && fs.statSync(ziel).size > 0) return ziel;
  if (new URL(url).host !== 'dl.polyhaven.org') throw new Error('fremde Quelle: ' + url);
  const a = await fetch(url, { headers: KOPF });
  if (!a.ok) throw new Error(`${url}: ${a.status}`);
  fs.mkdirSync(path.dirname(ziel), { recursive: true });
  fs.writeFileSync(ziel, Buffer.from(await a.arrayBuffer()));
  return ziel;
}

// hell = angestrebte mittlere Helligkeit (0-255, sRGB), satt = Saettigungsfaktor
const TEXTUREN = {
  mauer: { id: 'medieval_blocks_05', hell: 118, satt: 0.62 },
  ziegel: { id: 'castle_brick_07', hell: 110, satt: 0.7 },
  bruch: { id: 'old_stone_wall', hell: 115, satt: 0.9 },
  fels: { id: 'dark_rock', hell: 92, satt: 0.9 },
  boden: { id: 'monastery_stone_floor', hell: 115, satt: 0.9 },
  holz: { id: 'weathered_brown_planks', hell: 102, satt: 0.75 },
  erde: { id: 'excavated_soil_wall', hell: 102, satt: 0.72 },
};
const GRENZE = 170 * 1024;

async function webpBis(bild, ziel, start, min = 45) {
  // erst Qualitaet senken, dann auf 768 verkleinern
  for (const kante of [1024, 768]) {
    for (let q = start; q >= (kante === 1024 ? min : 40); q -= 5) {
      const b = await bild.clone().resize(kante, kante).webp({ quality: q, effort: 6, smartSubsample: true }).toBuffer();
      if (b.length <= GRENZE) { fs.writeFileSync(ziel, b); return `${kante}² q${q} ${(b.length / 1024).toFixed(0)} KB`; }
    }
  }
  throw new Error('zu gross: ' + ziel);
}
async function mittel(puffer) {
  const { channels } = await sharp(puffer).stats();
  return 0.2126 * channels[0].mean + 0.7152 * channels[1].mean + 0.0722 * channels[2].mean;
}
async function texturen(nur) {
  fs.mkdirSync(BILDER, { recursive: true });
  await Promise.all(Object.entries(TEXTUREN).filter(([n]) => !nur || n === nur).map(async ([name, t]) => {
    const j = await dateien(t.id);
    const f = await laden(j.Diffuse['1k'].jpg.url, path.join(ROH, t.id, 'farbe.jpg'));
    const n = await laden(j.nor_gl['1k'].jpg.url, path.join(ROH, t.id, 'normal.jpg'));
    const vorher = await mittel(f);
    // Gamma hebt die Schatten, ohne Lichter ausbrennen zu lassen; in zwei Schritten auf das Ziel
    let puffer = await sharp(f).modulate({ saturation: t.satt }).png().toBuffer();
    let g = Math.log(t.hell / 255) / Math.log((await mittel(puffer)) / 255);
    const kurve = async (g) => {
      const { data, info } = await sharp(puffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const lut = Uint8Array.from({ length: 256 }, (_, i) => Math.round(255 * Math.pow(i / 255, g)));
      for (let i = 0; i < data.length; i++) data[i] = lut[data[i]];
      return sharp(data, { raw: info }).png().toBuffer();
    };
    let aus = await kurve(g);
    g *= Math.log(t.hell / 255) / Math.log((await mittel(aus)) / 255);
    g = Math.max(0.5, Math.min(1.35, g));
    aus = await kurve(g);
    const a = await webpBis(sharp(aus), path.join(BILDER, name + '_f.webp'), 70);
    const b = await webpBis(sharp(n), path.join(BILDER, name + '_n.webp'), 75);
    console.log(`${name.padEnd(7)} ${t.id.padEnd(24)} hell ${vorher.toFixed(0)}->${(await mittel(aus)).toFixed(0)} (g ${g.toFixed(2)})  f ${a}  n ${b}`);
  }));
}

// ---------- Modelle ----------
// Jedes Modell wird ein Netz mit einem Material: Teile einsammeln, Texturen in einen Atlas legen,
// vereinfachen, Ursprung mittig unten. Positionen bleiben echte Meter (keine Skalierung am Knoten).
// ziel = Dreiecke, rau/metall = Materialwerte, gamma < 1 hellt auf, satt = Saettigung, farbe = Einfaerbung
const M = (n) => new RegExp('^' + n + '$');
const SPEZ = {
  fass: { id: 'wine_barrel_01', rau: 0.8, gamma: 0.85, satt: 0.85, bauen: fassBauen },
  faesser: { id: 'wooden_barrels_01', nur: M('wooden_barrels_01_barrel01'), rau: 0.85, gamma: 0.75, satt: 0.8, bauen: fassBauen, nachher: fassstapel },
  kiste: { id: 'wooden_crate_01', ziel: 900, rau: 0.8, gamma: 0.85, satt: 0.8 },
  regal: { id: 'Shelf_01', ziel: 1500, rau: 0.9, farbe: [0.62, 0.45, 0.3], satt: 0.6 },
  flaschen: { id: 'wine_bottles_01', ziel: 2000, rau: 0.3, vorher: flaschen, atlas: flaschenAtlas },
  tisch: { id: 'WoodenTable_01', ziel: 1000, rau: 0.75, gamma: 0.9, satt: 0.65, strecke: [1, 1.34, 1] },
  hocker: { id: 'wooden_stool_01', ziel: 1000, rau: 0.8, farbe: [0.78, 0.68, 0.56], satt: 0.9, gewicht: [0.3, 0.3, 0.3, 0.15, 0.15] },
  eimer: { id: 'wooden_bucket_01', ziel: 900, rau: 0.8, gamma: 0.85, satt: 0.8 },
  korb: { id: 'wicker_basket_01', rau: 0.85, gamma: 0.8, satt: 0.8, bauen: korbBauen },
  kerzenhalter: { id: 'brass_candleholders', nur: M('brass_candleholder_01'), ziel: 900, rau: 0.38, metall: 0.85, vorher: ohneKerze },
  laterne: { id: 'wooden_lantern_01', ziel: 1350, rau: 0.75, gamma: 0.85, satt: 0.8, ohneMat: /glass/, extra: [/handle/, 200] },
  topf: { id: 'ceramic_vase_02', ziel: 700, rau: 0.7, farbe: [0.55, 0.37, 0.27] },
  buecher: { id: 'book_encyclopedia_set_01', nur: /book(0[1-9]|10)$/, ziel: 900, rau: 0.7, einzeln: true, satt: 0.7, kante: 1024, zellen: { cover: [0, 0, 1024, 928], paper: [0, 928, 1024, 96] } },
  wurzeln: { id: 'root_cluster_01', ziel: 2500, rau: 0.95, gamma: 0.85, satt: 0.65 },
  felsen: { id: 'rock_moss_set_01', nur: M('rock_moss_set_01_rock04'), ziel: 700, rau: 0.95, gamma: 0.8, satt: 0.35, zuschnitt: true, massstab: 0.45 },
  leiter: { id: 'wooden_ladder', ziel: 600, rau: 0.85, gamma: 0.85, satt: 0.8 },
  truhe: { id: 'treasure_chest', rau: 0.7, farbe: [0.82, 0.72, 0.6], satt: 0.75, bauen: truheBauen },
};

async function modellRoh(id) {
  const g = (await dateien(id)).gltf['1k'].gltf;
  const ordner = path.join(ROH, id);
  const haupt = await laden(g.url, path.join(ordner, id + '.gltf'));
  for (const [rel, v] of Object.entries(g.include)) {
    const ziel = path.resolve(ordner, rel);
    if (!ziel.startsWith(ordner + path.sep)) throw new Error('Pfad ausserhalb: ' + rel);
    await laden(v.url, ziel);
  }
  return haupt;
}

function sammeln(doc, s) {
  const teile = [];
  const { mat4 } = GL;
  for (const kn of doc.getRoot().listNodes()) {
    const netz = kn.getMesh();
    if (!netz || (s.nur && !s.nur.test(kn.getName()))) continue;
    const m = kn.getWorldMatrix();
    for (const p of netz.listPrimitives()) {
      const mat = p.getMaterial();
      if (/flame/.test(mat.getName()) || s.ohneMat?.test(mat.getName())) continue;
      const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0');
      const n = P.getCount(), pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2), a = [];
      for (let i = 0; i < n; i++) {
        P.getElement(i, a); pos.set(mat4.punkt(m, a), i * 3);
        N.getElement(i, a); nrm.set(mat4.richtung(m, a), i * 3);
        if (U) { U.getElement(i, a); uv.set([a[0], a[1]], i * 2); }
      }
      teile.push({ knoten: kn.getName(), mat: mat.getName(), pos, nrm, uv, idx: Uint32Array.from(p.getIndices().getArray()),
        bildF: mat.getBaseColorTexture()?.getImage(), bildN: mat.getNormalTexture()?.getImage(), bildM: /_arm_/.test(mat.getMetallicRoughnessTexture()?.getURI() ?? '') ? mat.getMetallicRoughnessTexture().getImage() : null });
    }
  }
  return teile;
}
// kleine Matrixhilfen (spaltenweise 4x4 wie in glTF)
const GL = { mat4: {
  punkt: (m, v) => [0, 1, 2].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]),
  richtung: (m, v) => { const o = [0, 1, 2].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2]); const l = Math.hypot(...o) || 1; return o.map((x) => x / l); },
} };
const dreh = (achse, w) => { const c = Math.cos(w), s = Math.sin(w); return { x: ([x, y, z]) => [x, c * y - s * z, s * y + c * z], y: ([x, y, z]) => [c * x + s * z, y, -s * x + c * z], z: ([x, y, z]) => [c * x - s * y, s * x + c * y, z] }[achse]; };
function wandle(t, fp, fn = (v) => v) {
  const o = { ...t, pos: new Float32Array(t.pos), nrm: new Float32Array(t.nrm), uv: new Float32Array(t.uv), idx: new Uint32Array(t.idx) };
  for (let i = 0; i < o.pos.length; i += 3) { o.pos.set(fp([o.pos[i], o.pos[i + 1], o.pos[i + 2]]), i); o.nrm.set(fn([o.nrm[i], o.nrm[i + 1], o.nrm[i + 2]]), i); }
  return o;
}
function vereine(teile) {
  const nv = teile.reduce((a, t) => a + t.pos.length / 3, 0), ni = teile.reduce((a, t) => a + t.idx.length, 0);
  const o = { ...teile[0], pos: new Float32Array(nv * 3), nrm: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), idx: new Uint32Array(ni) };
  let v = 0, i = 0;
  for (const t of teile) { o.pos.set(t.pos, v * 3); o.nrm.set(t.nrm, v * 3); o.uv.set(t.uv, v * 2); for (const k of t.idx) o.idx[i++] = k + v; v += t.pos.length / 3; }
  return o;
}
function verschweisse(t) {
  const karte = new Map(), neu = new Uint32Array(t.pos.length / 3), P = [], N = [], U = [];
  const r = (x, f) => Math.round(x * f);
  for (let i = 0; i < neu.length; i++) {
    const s = [r(t.pos[i * 3], 2e4), r(t.pos[i * 3 + 1], 2e4), r(t.pos[i * 3 + 2], 2e4), r(t.nrm[i * 3], 30), r(t.nrm[i * 3 + 1], 30), r(t.nrm[i * 3 + 2], 30), r(t.uv[i * 2], 4096), r(t.uv[i * 2 + 1], 4096)].join();
    let k = karte.get(s);
    if (k === undefined) { k = P.length / 3; karte.set(s, k); P.push(...t.pos.subarray(i * 3, i * 3 + 3)); N.push(...t.nrm.subarray(i * 3, i * 3 + 3)); U.push(...t.uv.subarray(i * 2, i * 2 + 2)); }
    neu[i] = k;
  }
  const idx = [];
  for (let i = 0; i < t.idx.length; i += 3) { const [a, b, c] = [neu[t.idx[i]], neu[t.idx[i + 1]], neu[t.idx[i + 2]]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  return { ...t, pos: Float32Array.from(P), nrm: Float32Array.from(N), uv: Float32Array.from(U), idx: Uint32Array.from(idx) };
}
function packe(t) { // unbenutzte Punkte entfernen
  const neu = new Map(), P = [], N = [], U = [];
  const idx = t.idx.map((k) => { let q = neu.get(k); if (q === undefined) { q = neu.size; neu.set(k, q); P.push(...t.pos.subarray(k * 3, k * 3 + 3)); N.push(...t.nrm.subarray(k * 3, k * 3 + 3)); U.push(...t.uv.subarray(k * 2, k * 2 + 2)); } return q; });
  return { ...t, pos: Float32Array.from(P), nrm: Float32Array.from(N), uv: Float32Array.from(U), idx };
}
function vereinfache(t, dreiecke, s = {}) {
  t = verschweisse(t);
  if (t.idx.length / 3 <= dreiecke) return packe(t);
  const S = MESH.MeshoptSimplifier, n = t.pos.length / 3, attr = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) attr.set([t.nrm[i * 3], t.nrm[i * 3 + 1], t.nrm[i * 3 + 2], t.uv[i * 2], t.uv[i * 2 + 1]], i * 5);
  const g = s.gewicht ?? [0.3, 0.3, 0.3, 0.6, 0.6];
  let bestes, art;
  for (const [name, flaggen] of [['streng', []], ['frei', ['Permissive']]]) {
    const [idx, f] = S.simplifyWithAttributes(t.idx, t.pos, 3, attr, 5, g, null, dreiecke * 3, 1, flaggen);
    bestes = idx; art = name + ' Fehler ' + f.toFixed(3);
    if (idx.length / 3 <= dreiecke * 1.1) break;
  }
  t.art = art;
  return packe({ ...t, idx: bestes });
}

// ---------- Umbauten einzelner Modelle ----------
function bestandteile(t) { // zusammenhaengende Stuecke nach Lage
  const eltern = new Map(), key = (i) => [0, 1, 2].map((a) => Math.round(t.pos[i * 3 + a] * 1e5)).join();
  const wurzel = (k) => { while (eltern.get(k) !== k) { eltern.set(k, eltern.get(eltern.get(k))); k = eltern.get(k); } return k; };
  for (let i = 0; i < t.pos.length / 3; i++) if (!eltern.has(key(i))) eltern.set(key(i), key(i));
  for (let i = 0; i < t.idx.length; i += 3) { const a = wurzel(key(t.idx[i])); for (const j of [1, 2]) eltern.set(wurzel(key(t.idx[i + j])), a); }
  const gruppen = new Map();
  for (let i = 0; i < t.idx.length; i += 3) { const w = wurzel(key(t.idx[i])); if (!gruppen.has(w)) gruppen.set(w, []); gruppen.get(w).push(t.idx[i], t.idx[i + 1], t.idx[i + 2]); }
  return [...gruppen.values()].map((idx) => { let lo = Infinity, hi = -Infinity; for (const k of idx) { lo = Math.min(lo, t.pos[k * 3 + 1]); hi = Math.max(hi, t.pos[k * 3 + 1]); } return { idx, lo, hi }; });
}
function ohneKerze(teile) {
  return teile.map((t) => {
    const st = bestandteile(t);
    console.log('   Stuecke:', st.map((x) => x.idx.length / 3 + ' [' + x.lo.toFixed(3) + '..' + x.hi.toFixed(3) + ']').join('  '));
    return { ...t, idx: Uint32Array.from(st.filter((x) => x.hi < 0.25).flatMap((x) => x.idx)) };
  });
}
function kasten([x0, y0, z0], [x1, y1, z1], [u0, v0, u1, v1]) {
  const pos = [], nrm = [], uv = [], idx = [];
  const seite = (n, a, b, c, d) => { const k = pos.length / 3; pos.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) nrm.push(...n); uv.push(u0, v0, u0, v1, u1, v1, u1, v0); /* Maserung laengs */ idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  seite([0, 0, 1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  seite([0, 0, -1], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
  seite([0, 1, 0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
  seite([1, 0, 0], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
  seite([-1, 0, 0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
  return { pos: Float32Array.from(pos), nrm: Float32Array.from(nrm), uv: Float32Array.from(uv), idx: Uint32Array.from(idx) };
}
function fassstapel(t) { // zwei liegende Faesser auf Balken, eins obenauf
  let r = 0, h = 0, mx = 0, mz = 0, n = t.pos.length / 3;
  for (let i = 0; i < n; i++) h = Math.max(h, t.pos[i * 3 + 1]);
  let lo = [1e9, 1e9], hi = [-1e9, -1e9];
  for (let i = 0; i < n; i++) [0, 2].forEach((a, k) => { lo[k] = Math.min(lo[k], t.pos[i * 3 + a]); hi[k] = Math.max(hi[k], t.pos[i * 3 + a]); });
  mx = (lo[0] + hi[0]) / 2; mz = (lo[1] + hi[1]) / 2; r = (hi[0] - lo[0]) / 2;
  const liegend = (x, y, w, wende) => {
    const um = (v) => { let q = dreh('y', w)(v); q = dreh('x', Math.PI / 2)(q); if (wende) q = dreh('y', Math.PI)(q); return q; };
    return wandle(t, (p) => { const q = um([p[0] - mx, p[1] - h / 2, p[2] - mz]); return [q[0] + x, q[1] + y, q[2]]; }, um);
  };
  const ab = 0.045, y1 = r + ab;
  const b = (z) => kasten([-r * 1.9, 0, z - 0.05], [r * 1.9, 0.085, z + 0.05], [0.05, 0.12, 0.1, 0.45]);
  return vereine([{ ...t, ...b(0.27) }, b(-0.27), liegend(-r * 1.01, y1, 0.4, false), liegend(r * 1.01, y1, 2.3, true), liegend(0, y1 + r * 1.725, 4.1, false)]);
}
const GLAS = { orange: '#4a2a12', yellow: '#46502a', clear: '#1d2a1c', green: '#23401f' };
const FZ = { haupt: [0, 0, 256, 256], ftero_vinea_02: [256, 0, 256, 256], clearwater: [0, 256, 256, 256], ftero_vinea_01: [256, 256, 128, 128], intertwine: [384, 256, 128, 128] };
const GZ = { orange: [256, 384], yellow: [320, 384], clear: [384, 384], green: [448, 384] };
function flaschen(teile) {
  const lage = { bordeaux: [-0.085, 0.03, 0.3], alsace: [0.01, -0.045, -0.4], burgundy: [0.1, 0.035, 0.7], champagne: [0.005, 0.075, -0.1] };
  const aus = [], mitte = {}, kapsel = {};
  for (const t of teile) if (/glass/.test(t.mat)) { let a = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < t.pos.length; i += 3) a = [Math.min(a[0], t.pos[i]), Math.max(a[1], t.pos[i]), Math.min(a[2], t.pos[i + 2]), Math.max(a[3], t.pos[i + 2])]; mitte[t.knoten] = [(a[0] + a[1]) / 2, (a[2] + a[3]) / 2]; }
  // Hoehenstufen, in denen die Kapsel das Glas verdeckt: dort Glas weglassen, sonst sticht es nach dem Vereinfachen durch
  for (const t of teile) if (/seal_cork/.test(t.mat)) { const [cx, cz] = mitte[t.knoten], k = kapsel[t.knoten] = new Map(); for (let i = 0; i < t.pos.length; i += 3) { const h = Math.round(t.pos[i + 1] / 0.004), r = Math.hypot(t.pos[i] - cx, t.pos[i + 2] - cz); for (const d of [0, 1]) k.set(h + d, Math.max(k.get(h + d) ?? 0, r)); } }
  for (const t of teile) {
    if (/_wine_(red|clear|light)/.test(t.mat)) continue; // Fluessigkeit sieht man durch dunkles Glas nicht
    const sorte = t.knoten.split('_').pop(), [cx, cz] = mitte[t.knoten], [x, z, w] = lage[sorte];
    const glas = t.mat.match(/glass_(\w+)/)?.[1], etikett = !glas && !/seal_cork/.test(t.mat);
    let idx = t.idx;
    if (glas) idx = idx.filter((_, i) => { // Innenwand der Flasche weglassen
      const k = i - (i % 3); let d = 0;
      for (let j = 0; j < 3; j++) { const q = t.idx[k + j]; d += (t.pos[q * 3] - cx) * t.nrm[q * 3] + (t.pos[q * 3 + 2] - cz) * t.nrm[q * 3 + 2]; }
      const m = [0, 1, 2].map((a) => (t.pos[t.idx[k] * 3 + a] + t.pos[t.idx[k + 1] * 3 + a] + t.pos[t.idx[k + 2] * 3 + a]) / 3);
      const r = Math.hypot(m[0] - cx, m[2] - cz) - 0.0002, unten = Math.min(...[0, 1, 2].map((a) => t.pos[t.idx[k + a] * 3 + 1]));
      if ([0, 2, 3].every((d) => (kapsel[t.knoten].get(Math.round(unten / 0.004) - d) ?? 0) > r - d * 0.0012)) return false; // 12 mm Ueberlappung am unteren Rand lassen
      return d > -1e-4;
    });
    const uv = new Float32Array(t.uv), z0 = glas ? null : FZ[etikett ? t.mat.replace('wine_bottles_01_', '') : 'haupt'];
    for (let i = 0; i < uv.length; i += 2) {
      if (glas) uv.set([(GZ[glas][0] + 32) / 512, (GZ[glas][1] + 32) / 512], i);
      else uv.set([0, 1].map((a) => (z0[a] + 1.5 + Math.max(0, Math.min(1, uv[i + a])) * (z0[2 + a] - 3)) / 512), i);
    }
    const dr = dreh('y', w), vor = etikett ? 0.0016 : glas ? 0 : 0.0009;
    const o = wandle({ ...t, idx, uv }, (p) => p, (v) => v);
    for (let i = 0; i < o.pos.length; i += 3) {
      const nn = [o.nrm[i], o.nrm[i + 1], o.nrm[i + 2]], p = dr([o.pos[i] - cx + nn[0] * vor, o.pos[i + 1], o.pos[i + 2] - cz + nn[2] * vor]);
      o.pos.set([p[0] + x, p[1], p[2] + z], i); o.nrm.set(dr(nn), i);
    }
    aus.push({ ...o, etikett });
  }
  return aus;
}
async function flaschenAtlas(teile) {
  const lagen = [], roh = (n) => path.join(ROH, 'wine_bottles_01', 'textures', 'wine_bottles_01_' + n + '_1k.jpg');
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  lagen.push({ input: await sharp(roh('diff')).resize(256, 256).png().toBuffer(), left: 0, top: 0 });
  // Etiketten: Schwarz ist dort "kein Papier" -> Glasfarbe; Papier vergilbt und dunkler, damit es alt wirkt
  for (const [mat, datei, glas] of [['ftero_vinea_02', 'label_ftero_vinea_01', 'orange'], ['clearwater', 'label_clearwater_crystals_01', 'yellow'], ['ftero_vinea_01', 'label_ftero_vinea_02', 'green'], ['intertwine', 'label_intertwine_01', 'clear']]) {
    const [x, y, b, h] = FZ[mat], g = hex(GLAS[glas]), papier = [196, 172, 126];
    const { data, info } = await sharp(roh(datei + '_diff')).resize(b, h).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += 3) { const v = (data[i] + data[i + 1] + data[i + 2]) / 765; for (let k = 0; k < 3; k++) data[i + k] = g[k] + (papier[k] - g[k]) * v; }
    lagen.push({ input: await sharp(data, { raw: info }).png().toBuffer(), left: x, top: y });
  }
  for (const [n, [x, y]] of Object.entries(GZ)) lagen.push({ input: { create: { width: 64, height: 128, channels: 3, background: GLAS[n] } }, left: x, top: y });
  return { f: await sharp({ create: { width: 512, height: 512, channels: 3, background: '#111' } }).composite(lagen).png().toBuffer(), n: null };
}

// ---------- Backen: feines Modell von aussen fotografieren, auf einfache Flaechen legen ----------
// Fuer Geflecht und Beschlaege, die beim Vereinfachen reissen. Jede Ansicht: Richtung n, oben, Mitte, Groesse b x h, Tiefe, Zelle im Atlas.
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const eins = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
async function backen(id, ansichten, nur) {
  const http = await import('node:http'), { chromium } = holPaket('playwright');
  const seite = `<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module">
import * as T from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
window.backe = async (url, A, nur) => { const g = await new GLTFLoader().loadAsync(url), R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), aus = [];
 const alt = new Map(); g.scene.traverse((o) => { if (o.isMesh) { alt.set(o, o.material); if (nur && o.name !== nur) o.visible = false; } });
 for (const a of A) { R.setSize(a.z[2] * 2, a.z[3] * 2); const S = new T.Scene(); S.add(g.scene); const K = new T.OrthographicCamera(-a.b / 2, a.b / 2, a.h / 2, -a.h / 2, 0, a.t);
  const n = new T.Vector3(...a.n), m = new T.Vector3(...a.m); K.up.set(...a.o); K.position.copy(m).addScaledVector(n, a.t / 2); K.lookAt(m); const o = {};
  for (const [k, hg, mk] of [['f', '#1a120b', (x) => new T.MeshBasicMaterial({ map: x.map, side: 2 })], ['n', '#8080ff', (x) => new T.MeshNormalMaterial({ normalMap: x.normalMap, normalScale: x.normalScale, side: 2 })], ['m', '#400000', (x) => new T.MeshBasicMaterial({ map: x.metalnessMap, side: 2 })]]) {
   R.outputColorSpace = k === 'f' ? T.SRGBColorSpace : T.LinearSRGBColorSpace; R.setClearColor(new T.Color().setStyle(hg, k === 'f' ? T.SRGBColorSpace : T.LinearSRGBColorSpace)); for (const [x, y] of alt) x.material = mk(y); R.render(S, K); o[k] = R.domElement.toDataURL('image/png'); }
  aus.push(o); } return aus; }; window.bereit = 1;</script>`;
  const orte = { '/three/': path.join(WURZEL, 'werkzeug/node_modules/three'), '/roh/': ROH };
  const srv = http.createServer((q, a) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (u === '/') { a.setHeader('content-type', 'text/html'); return a.end(seite); }
    for (const [p, o] of Object.entries(orte)) if (u.startsWith(p)) { const f = path.join(o, u.slice(p.length)); if (f.startsWith(o) && fs.existsSync(f)) { a.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream'); return a.end(fs.readFileSync(f)); } } a.statusCode = 404; a.end(); });
  await new Promise((f) => srv.listen(0, '127.0.0.1', f));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu'] });
  try { const p = await b.newPage(); p.on('pageerror', (e) => console.log('Backen:', e.message)); await p.goto('http://127.0.0.1:' + srv.address().port); await p.waitForFunction('window.bereit');
    return (await p.evaluate(([u, a, n]) => window.backe(u, a, n), [`/roh/${id}/${id}.gltf`, ansichten, nur])).map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Buffer.from(v.split(',')[1], 'base64')])));
  } finally { await b.close(); srv.close(); }
}
function flaeche(netz, a, K, punkte, gegen) { // Vieleck (gegen den Uhrzeigersinn von aussen) mit Projektions-UV der Ansicht a
  const rechts = kreuz(a.o, a.n), hoch = kreuz(a.n, rechts), k0 = netz.pos.length / 3, [x, y, b, h] = a.z;
  for (const p of punkte) { const d = (gegen?.(p) ?? p).map((v, i) => v - a.m[i]);
    const u = Math.max(0.004, Math.min(0.996, punkt(d, rechts) / a.b + 0.5)), v = Math.max(0.004, Math.min(0.996, 0.5 - punkt(d, hoch) / a.h));
    netz.pos.push(...p); netz.nrm.push(...(netz.n ?? a.n)); netz.uv.push((x + u * b) / K[0], (y + v * h) / K[1]); }
  for (let i = 1; i < punkte.length - 1; i++) netz.idx.push(k0, k0 + i, k0 + i + 1);
}
async function backAtlas(id, A, K, nur) {
  const B = await backen(id, A, nur), F = [], N = [];
  for (let i = 0; i < A.length; i++) { const [x, y, b, h] = A[i].z, roh = async (p) => (await sharp(p).resize(b, h).removeAlpha().raw().toBuffer());
    const f = await roh(B[i].f), m = await roh(B[i].m);
    for (let q = 0; q < f.length; q += 3) { const ao = 0.35 + 0.65 * m[q] / 255, w = m[q + 2] / 255; [0.36, 0.31, 0.27].forEach((e, c) => { f[q + c] *= ao * (1 - w + w * e); }); }
    F.push({ input: await sharp(f, { raw: { width: b, height: h, channels: 3 } }).png().toBuffer(), left: x, top: y });
    N.push({ input: await sharp(B[i].n).resize(b / 2, h / 2).removeAlpha().png().toBuffer(), left: x / 2, top: y / 2 }); }
  const leer = (b, h, c) => sharp({ create: { width: b, height: h, channels: 3, background: c } });
  return { f: await leer(K[0], K[1], '#2a1c10').composite(F).png().toBuffer(), n: await leer(K[0] / 2, K[1] / 2, '#8080ff').composite(N).png().toBuffer() };
}
const fertigNetz = (n) => ({ pos: Float32Array.from(n.pos), nrm: Float32Array.from(n.nrm), uv: Float32Array.from(n.uv), idx: Uint32Array.from(n.idx) });
const grenzen = (teile, ok = () => true) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of teile) for (let i = 0; i < t.pos.length; i += 3) { const p = t.pos.subarray(i, i + 3); if (ok(p)) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } } return { lo, hi }; };

async function korbBauen(teile) {
  const o = grenzen(teile, (p) => p[1] > 0.095), u = grenzen(teile, (p) => p[1] < 0.02), ges = grenzen(teile);
  const X1 = o.hi[0] - 0.008, Z1 = o.hi[2] - 0.008, X0 = u.hi[0] - 0.006, Z0 = u.hi[2] - 0.006, H = ges.hi[1], h1 = H - 0.012;
  const K = [512, 512], nl = eins([0, -(Z1 - Z0) / h1, 1]), nk = eins([1, -(X1 - X0) / h1, 0]);
  const lang = { n: nl, o: [0, 1, 0], m: [0, H / 2, (Z0 + Z1) / 2], b: X1 * 2 + 0.02, h: H * 1.04, t: 0.05, z: [0, 0, 512, 160] };
  const kurz = { n: nk, o: [0, 1, 0], m: [(X0 + X1) / 2, H / 2, 0], b: Z1 * 2 + 0.02, h: H * 1.04, t: 0.05, z: [0, 160, 400, 160] };
  const bod = { n: [0, 1, 0], o: [0, 0, -1], m: [0, 0.012, 0], b: X0 * 2, h: Z0 * 2, t: 0.04, z: [0, 320, 240, 192] };
  const N = { pos: [], nrm: [], uv: [], idx: [] };
  const ring = (x, z, r, y) => { const e = []; for (const [sx, sz, w0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (const f of [0, 0.5, 1]) { const w = (w0 + f) * Math.PI / 2; e.push([sx * (x - r) + Math.cos(w) * r, y, sz * (z - r) + Math.sin(w) * r]); } return e; };
  const aussen = [ring(X0, Z0, 0.035, 0), ring(X1, Z1, 0.04, h1)], innen = [ring(X0 - 0.007, Z0 - 0.007, 0.03, 0.008), ring(X1 - 0.007, Z1 - 0.007, 0.035, h1)];
  const seite = (p, q) => { const mx = (p[0] + q[0]) / 2, mz = (p[2] + q[2]) / 2; return Math.abs(mx) / X1 > Math.abs(mz) / Z1 ? [kurz, Math.sign(mx)] : [lang, Math.sign(mz)]; };
  for (let i = 0; i < 12; i++) { const j = (i + 1) % 12;
    for (const [r, wende] of [[aussen, false], [innen, true]]) { const [a, vz] = seite(r[1][i], r[1][j]); const mitte = a === lang ? (p) => [p[0] * vz, p[1], p[2] * vz] : (p) => [p[0] * vz, p[1], p[2] * vz];
      const w = eins([(r[1][i][0] + r[1][j][0]) / 2 - (r[0][i][0] + r[0][j][0]) / 2 * 0, 0, (r[1][i][2] + r[1][j][2]) / 2]); const d = eins([r[1][j][2] - r[1][i][2], 0, -(r[1][j][0] - r[1][i][0])]);
      const nn = punkt(d, w) > 0 ? d : d.map((x) => -x); N.n = wende ? nn.map((x) => -x) : nn;
      const v = [r[0][j], r[0][i], r[1][i], r[1][j]]; flaeche(N, a, K, wende ? [...v].reverse() : v, mitte); } }
  N.n = [0, 1, 0]; flaeche(N, bod, K, [...innen[0]].reverse());
  N.n = [0, -1, 0]; flaeche(N, bod, K, aussen[0]); N.n = null;
  // gedrehter Rand als Schlauch, Farbe aus dem Randstreifen der Seitenansicht
  const weg = ring(X1 - 0.003, Z1 - 0.003, 0.038, h1), S = 6, quer = weg.map((p, i) => { const q = weg[(i + 1) % 12], v = weg[(i + 11) % 12], t = eins([q[0] - v[0], 0, q[2] - v[2]]); return [t[2], 0, -t[0]]; });
  for (let i = 0; i < 12; i++) { const j = (i + 1) % 12, len = Math.hypot(weg[j][0] - weg[i][0], weg[j][2] - weg[i][2]) / (2 * X1), k0 = N.pos.length / 3;
    for (const [e, u] of [[i, 0.12], [j, 0.12 + Math.min(0.76, len)]]) for (let s = 0; s <= S; s++) { const w = s / S * Math.PI * 2, a = quer[e], n = [a[0] * Math.cos(w), Math.sin(w), a[2] * Math.cos(w)];
      N.pos.push(weg[e][0] + n[0] * 0.0095, weg[e][1] + n[1] * 0.0105, weg[e][2] + n[2] * 0.0095); N.nrm.push(...n); N.uv.push(u, (5 + Math.abs(((s / S * 2 + 0.5) % 2) - 1) * 20) / 512); }
    for (let s = 0; s < S; s++) { const q = k0 + s, r = q + S + 1; N.idx.push(q, q + 1, r, q + 1, r + 1, r); } }
  return { t: fertigNetz(N), bild: await backAtlas('wicker_basket_01', [lang, kurz, bod], K) };
}
async function fassBauen(teile, s) { // Drehkoerper mit 24 Ecken; vier Achtel ringsum fotografiert, zweimal verwendet
  const g = grenzen(teile), cx = (g.lo[0] + g.hi[0]) / 2, cz = (g.lo[2] + g.hi[2]) / 2, y0 = g.lo[1], K = [512, 768], RI = 9, SEG = 24;
  const H = grenzen(teile, (p) => Math.hypot(p[0] - cx, p[2] - cz) > 0.27).hi[1] - y0; // Fassrand; ein Deckelgriff darf darueber stehen
  const radius = (h) => { const l = []; for (const t of teile) for (let i = 0; i < t.pos.length; i += 3) if (Math.abs(t.pos[i + 1] - y0 - h) < 0.035) l.push(Math.hypot(t.pos[i] - cx, t.pos[i + 2] - cz)); l.sort((a, b) => b - a); return l[Math.floor(l.length * 0.02)]; };
  const hs = Array.from({ length: RI }, (_, i) => H * i / (RI - 1)), R = hs.map(radius), RM = Math.max(...R), rand = R[RI - 1];
  // Deckelhoehe: oberste waagrechte Flaeche nahe der Achse
  const fl = new Map(); for (const t of teile) for (let i = 0; i < t.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => t.pos.subarray(t.idx[i + k] * 3, t.idx[i + k] * 3 + 3)); const F = ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2, y = (a[1] + b[1] + c[1]) / 3 - y0;
    if (F > 0 && y > H * 0.7 && Math.hypot((a[0] + b[0] + c[0]) / 3 - cx, (a[2] + b[2] + c[2]) / 3 - cz) < 0.28) { const k = Math.round(y * 200); fl.set(k, (fl.get(k) ?? 0) + F); } }
  const yd = Math.min(H - 0.012, [...fl].sort((a, b) => b[1] - a[1])[0][0] / 200); console.log('   Deckel', yd.toFixed(3), 'von', H.toFixed(3), 'Radien', R.map((r) => r.toFixed(3)).join(' '));
  const A = []; const wi = (i) => Math.PI / 2 + i * Math.PI / 4;
  for (let i = 0; i < 4; i++) { const n = [Math.cos(wi(i)), 0, Math.sin(wi(i))]; A.push({ n, o: [0, 1, 0], m: [cx + n[0] * (RM - 0.05), y0 + H / 2, cz + n[2] * (RM - 0.05)], b: 2 * RM * Math.sin(Math.PI / 8) + 0.012, h: H, t: 0.3, z: [i * 128, 0, 128, 448] }); }
  const deckel = { n: [0, 1, 0], o: [0, 0, -1], m: [cx, y0 + H - 0.03, cz], b: rand * 2 + 0.01, h: rand * 2 + 0.01, t: 0.2, z: [0, 448, 320, 320] }; A.push(deckel);
  const N = { pos: [], nrm: [], uv: [], idx: [] }, pt = (r, h, w) => [cx + Math.cos(w) * r, y0 + h, cz + Math.sin(w) * r];
  for (let i = 0; i < SEG; i++) { const sek = Math.floor(i / 3), w0 = wi(sek) - Math.PI / 8 + (i % 3) * Math.PI / 12, w1 = w0 + Math.PI / 12, a = A[sek % 4], um = sek > 3;
    N.n = um ? a.n.map((x) => -x) : a.n; const zu = um ? (p) => [2 * cx - p[0], p[1], 2 * cz - p[2]] : null;
    for (let k = 0; k < RI - 1; k++) flaeche(N, a, K, [pt(R[k], hs[k], w1), pt(R[k], hs[k], w0), pt(R[k + 1], hs[k + 1], w0), pt(R[k + 1], hs[k + 1], w1)], zu);
    const ri = rand - 0.024; // Rand, Innenwand, Deckel - oben und (gespiegelt) unten
    for (const u of [false, true]) { const y = (h) => (u ? H - h : h), kehr = (v) => (u ? v.reverse() : v), nach = u ? (p) => [p[0], y0 + H, p[2]] : null, r0 = u ? R[0] : rand, r1 = u ? R[0] - 0.024 : ri;
      N.n = [0, u ? -1 : 1, 0]; flaeche(N, deckel, K, kehr([pt(r0, y(H), w1), pt(r0, y(H), w0), pt(r1, y(H), w0), pt(r1, y(H), w1)]), nach);
      const wm = (w0 + w1) / 2; N.n = [-Math.cos(wm), 0, -Math.sin(wm)]; flaeche(N, deckel, K, kehr([pt(r1, y(H), w1), pt(r1, y(H), w0), pt(r1, y(yd), w0), pt(r1, y(yd), w1)]), (p) => { const f = p[1] === y0 + y(yd) ? 0.93 : 1; return [cx + (p[0] - cx) * f, y0 + H, cz + (p[2] - cz) * f]; });
      N.n = [0, u ? -1 : 1, 0]; flaeche(N, deckel, K, kehr([pt(r1, y(yd), w1), pt(r1, y(yd), w0), pt(0, y(yd), 0)]), nach); } }
  return { t: fertigNetz(N), bild: await backAtlas(s.id, A, K, s.nur?.source.slice(1, -1)) };
}
async function truheBauen(teile) {
  const D = teile.filter((t) => /lid/.test(t.knoten)), Bo = teile.filter((t) => /bottom/.test(t.knoten)), d = grenzen(D), b = grenzen(Bo);
  const X = b.hi[0] - 0.012, Z = b.hi[2] - 0.006, yD = d.lo[1], H = d.hi[1], K = [512, 1024], zc = (d.lo[2] + d.hi[2]) / 2;
  // Deckelbogen: je Winkel der weiteste Punkt
  const bogen = []; for (let i = 0; i <= 9; i++) { const w = i / 9 * Math.PI, r = [Math.cos(w), Math.sin(w)]; let m = 0; for (const t of D) for (let k = 0; k < t.pos.length; k += 3) { const z = t.pos[k + 2] - zc, y = t.pos[k + 1] - yD, l = Math.hypot(z, y); if (l > m && (z * r[0] + y * r[1]) / l > 0.996) m = l; } bogen.push([zc + r[0] * (m - 0.004), yD + r[1] * (m - 0.004)]); }
  const mpx = 512 / (2 * X), hoch = (m) => Math.round(m * mpx / 2) * 2;
  const vorn = { n: [0, 0, 1], o: [0, 1, 0], m: [0, yD / 2, Z], b: 2 * X, h: yD, t: 0.12, z: [0, 0, 512, hoch(yD)] };
  const A = [vorn]; let y = vorn.z[3];
  for (let g = 0; g < 3; g++) { const p = bogen[g * 3], q = bogen[g * 3 + 3], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = eins([0, -(q[0] - p[0]), q[1] - p[1]]);
    const a = { n, o: eins([0, q[1] - p[1], q[0] - p[0]]), m: [0, (p[1] + q[1]) / 2, (p[0] + q[0]) / 2], b: 2 * X, h: l, t: 0.3, z: [0, y, 512, hoch(l)] }; y += a.z[3]; A.push(a); }
  const sh = Math.min(1024 - y, hoch(H)), sb = Math.round(2 * Z / H * sh / 2) * 2;
  const seit = { n: [1, 0, 0], o: [0, 1, 0], m: [X, H / 2, zc], b: 2 * Z, h: H, t: 0.16, z: [0, y, sb, sh] }; A.push(seit);
  const N = { pos: [], nrm: [], uv: [], idx: [] };
  flaeche(N, vorn, K, [[-X, 0, Z], [X, 0, Z], [X, yD, Z], [-X, yD, Z]]);
  N.n = [0, 0, -1]; flaeche(N, vorn, K, [[X, 0, -Z], [-X, 0, -Z], [-X, yD, -Z], [X, yD, -Z]], (p) => [p[0], p[1], Z]); N.n = null;
  for (let i = 0; i < 9; i++) { const [p, q] = [bogen[i], bogen[i + 1]]; flaeche(N, A[1 + Math.floor(i / 3)], K, [[-X, p[1], p[0]], [X, p[1], p[0]], [X, q[1], q[0]], [-X, q[1], q[0]]]); }
  const prof = [[Z, 0], [Z, yD], ...bogen, [-Z, yD], [-Z, 0]].map(([z, yy]) => [X, yy, z]);
  flaeche(N, seit, K, prof.map((p) => p).reverse().map((p) => p));
  N.n = [-1, 0, 0]; flaeche(N, seit, K, prof.map(([x, yy, z]) => [-x, yy, z]), (p) => [X, p[1], p[2]]); N.n = null;
  return { t: fertigNetz(N), bild: await backAtlas('treasure_chest', A, K) };
}

// ---------- Texturen eines Modells ----------
async function atlas(teile, s) {
  const bilder = [...new Set(teile.map((t) => t.bildF))];
  const K = s.kante ?? 512, KN = K / 2;
  let schnitt = null;
  if (s.zuschnitt) { // nur den benutzten Ausschnitt der Textur nehmen, in doppelter Aufloesung geholt
    let a = [1, 1, 0, 0];
    for (const t of teile) for (const k of t.idx) { const u = t.uv[k * 2], v = t.uv[k * 2 + 1]; a = [Math.min(a[0], u), Math.min(a[1], v), Math.max(a[2], u), Math.max(a[3], v)]; }
    a = [Math.max(0, a[0] - 0.004), Math.max(0, a[1] - 0.004), Math.min(1, a[2] + 0.004), Math.min(1, a[3] + 0.004)];
    schnitt = a;
    const j = await dateien(s.id), nk = Object.keys(j).find((k) => /nor_gl/.test(k)), dk = Object.keys(j).find((k) => /diff/i.test(k));
    const f = await laden(j[dk]['2k'].jpg.url, path.join(ROH, s.id, 'farbe_2k.jpg')), n = await laden(j[nk]['2k'].jpg.url, path.join(ROH, s.id, 'normal_2k.jpg'));
    for (const t of teile) { t.bildF = f; t.bildN = n; for (let i = 0; i < t.uv.length; i += 2) { t.uv[i] = (t.uv[i] - a[0]) / (a[2] - a[0]); t.uv[i + 1] = (t.uv[i + 1] - a[1]) / (a[3] - a[1]); } }
    const holen = async (d, k) => { const m = await sharp(d).metadata(); return sharp(d).extract({ left: Math.floor(a[0] * m.width), top: Math.floor(a[1] * m.height), width: Math.floor((a[2] - a[0]) * m.width), height: Math.floor((a[3] - a[1]) * m.height) }).resize(k, k, { fit: 'fill' }).png().toBuffer(); };
    return { f: await holen(f, K), n: await holen(n, KN) };
  }
  if (bilder.length === 1) return { f: await eisen(await sharp(Buffer.from(bilder[0])).resize(K, K).removeAlpha().png().toBuffer(), teile[0].bildM, s, K), n: teile[0].bildN && await sharp(Buffer.from(teile[0].bildN)).resize(KN, KN).png().toBuffer() };
  // mehrere Texturen: feste Zellen
  const F = [], N = [], fertig = new Set();
  for (const t of teile) {
    const [name, z] = Object.entries(s.zellen).find(([n]) => t.mat.includes(n));
    for (let i = 0; i < t.uv.length; i += 2) { t.uv[i] = (z[0] + 1.5 + Math.max(0, Math.min(1, t.uv[i])) * (z[2] - 3)) / K; t.uv[i + 1] = (z[1] + 1.5 + Math.max(0, Math.min(1, t.uv[i + 1])) * (z[3] - 3)) / K; }
    if (fertig.has(name)) continue; fertig.add(name);
    F.push({ input: await sharp(Buffer.from(t.bildF)).resize(z[2], z[3], { fit: 'fill' }).png().toBuffer(), left: z[0], top: z[1] });
    if (t.bildN) N.push({ input: await sharp(Buffer.from(t.bildN)).resize(z[2] / 2, z[3] / 2, { fit: 'fill' }).png().toBuffer(), left: z[0] / 2, top: z[1] / 2 });
  }
  return { f: await sharp({ create: { width: K, height: K, channels: 3, background: '#000' } }).composite(F).png().toBuffer(), n: await sharp({ create: { width: KN, height: KN, channels: 3, background: '#8080ff' } }).composite(N).png().toBuffer() };
}
// Ohne ARM-Karte waere Eisen hellgrau wie Papier: dort, wo der Metallkanal es sagt, dunkler und rostbraun
async function eisen(png, arm, s, K) {
  if (!arm || s.metall) return png;
  const m = await sharp(Buffer.from(arm)).resize(K, K).removeAlpha().raw().toBuffer();
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  const ziel = [0.36, 0.31, 0.27];
  for (let i = 0; i < data.length; i++) { const w = m[i - (i % 3) + 2] / 255; data[i] *= 1 - w + w * ziel[i % 3]; }
  return sharp(data, { raw: info }).png().toBuffer();
}
async function toene(png, s) {
  const { data, info } = await sharp(png).modulate({ saturation: s.satt ?? 1 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const f = s.farbe ?? [1, 1, 1], g = s.gamma ?? 1;
  for (let i = 0; i < data.length; i++) data[i] = Math.min(255, 255 * Math.pow(data[i] / 255, g) * f[i % 3]);
  return sharp(data, { raw: info }).webp({ quality: s.qf ?? 80, effort: 6, smartSubsample: true }).toBuffer();
}

let MESH;
async function modelle() {
  MESH = holPaket('meshoptimizer');
  await MESH.MeshoptSimplifier.ready; await MESH.MeshoptEncoder.ready;
  const { NodeIO, Document } = holPaket('@gltf-transform/core');
  const { ALL_EXTENSIONS, EXTTextureWebP, KHRMeshQuantization } = holPaket('@gltf-transform/extensions');
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const aus = new Document(), puffer = aus.createBuffer(), szene = aus.createScene('ausstattung');
  aus.createExtension(EXTTextureWebP).setRequired(true); aus.createExtension(KHRMeshQuantization).setRequired(true);
  for (const [name, s] of Object.entries(SPEZ)) {
    let teile = sammeln(await io.read(await modellRoh(s.id)), s);
    if (s.vorher) teile = s.vorher(teile);
    const gebaut = s.bauen && await s.bauen(teile, s);
    const bild = gebaut ? gebaut.bild : s.atlas ? await s.atlas(teile) : await atlas(teile, s);
    let t;
    if (gebaut) t = gebaut.t;
    else if (s.einzeln) { // jedes Teil fuer sich, Dreiecke nach Bedarf verteilt
      const buecher = [...new Set(teile.map((x) => x.knoten))], je = s.ziel / buecher.length;
      t = vereine(teile.map((x) => vereinfache(x, Math.floor(/paper/.test(x.mat) ? je * 0.2 : je * 0.8), s)));
    } else if (s.extra) { // duenne Teile (Drahtbuegel) bekommen eigene Dreiecke, sonst reissen sie
      const [reg, n] = s.extra, a = teile.filter((x) => reg.test(x.knoten)), b = teile.filter((x) => !reg.test(x.knoten));
      t = vereine([vereinfache(vereine(b), s.ziel - n, s), vereinfache(vereine(a), n, { gewicht: [0.02, 0.02, 0.02, 0.01, 0.01] })]);
    } else t = vereinfache(vereine(teile), s.ziel, s);
    const art = t.art;
    if (s.nachher) t = s.nachher(t);
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < t.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], t.pos[i]); hi[i % 3] = Math.max(hi[i % 3], t.pos[i]); }
    const m = (s.strecke ?? [1, 1, 1]).map((x) => x * (s.massstab ?? 1));
    t = wandle(t, (p) => [(p[0] - (lo[0] + hi[0]) / 2) * m[0], (p[1] - lo[1]) * m[1], (p[2] - (lo[2] + hi[2]) / 2) * m[2]], (v) => { const q = v.map((x, i) => x / m[i]), l = Math.hypot(...q) || 1; return q.map((x) => x / l); });
    const [umsort, anz] = MESH.MeshoptEncoder.reorderMesh(new Uint32Array(t.idx), true, true);
    const P = new Float32Array(anz * 3), N = new Int8Array(anz * 3), U = new Uint16Array(anz * 2), I = new Uint16Array(t.idx.length);
    for (let i = 0; i < umsort.length; i++) { const z = umsort[i]; if (z === 0xffffffff) continue;
      P.set(t.pos.subarray(i * 3, i * 3 + 3), z * 3); for (let k = 0; k < 3; k++) N[z * 3 + k] = Math.round(t.nrm[i * 3 + k] * 127); for (let k = 0; k < 2; k++) U[z * 2 + k] = Math.round(Math.max(0, Math.min(1, t.uv[i * 2 + k])) * 65535); }
    for (let i = 0; i < I.length; i++) I[i] = umsort[t.idx[i]];
    const acc = (typ, a, norm) => aus.createAccessor().setType(typ).setArray(a).setNormalized(!!norm).setBuffer(puffer);
    const F = await toene(bild.f, s), NB = bild.n && await sharp(bild.n).webp({ quality: s.qn ?? 80, effort: 6 }).toBuffer();
    const mat = aus.createMaterial(name).setRoughnessFactor(s.rau).setMetallicFactor(s.metall ?? 0).setDoubleSided(!!s.doppel)
      .setBaseColorTexture(aus.createTexture(name + '_f').setImage(F).setMimeType('image/webp'));
    if (NB) mat.setNormalTexture(aus.createTexture(name + '_n').setImage(NB).setMimeType('image/webp'));
    const prim = aus.createPrimitive().setAttribute('POSITION', acc('VEC3', P)).setAttribute('NORMAL', acc('VEC3', N, true)).setAttribute('TEXCOORD_0', acc('VEC2', U, true)).setIndices(acc('SCALAR', I)).setMaterial(mat);
    szene.addChild(aus.createNode(name).setMesh(aus.createMesh(name).addPrimitive(prim)));
    console.log(name.padEnd(13) + (I.length / 3 + ' Dreiecke').padEnd(15) + [0, 1, 2].map((i) => ((hi[i] - lo[i]) * m[i]).toFixed(2)).join(' x ') + ' m  Punkte ' + anz + '  Bild ' + (F.length / 1024).toFixed(0) + '+' + ((NB?.length ?? 0) / 1024).toFixed(0) + ' KB  ' + (art ?? ''));
  }
  fs.mkdirSync(MODELLE, { recursive: true });
  const glb = await io.writeBinary(aus);
  fs.writeFileSync(path.join(MODELLE, 'ausstattung.glb'), glb);
  console.log('ausstattung.glb', (glb.byteLength / 1024 / 1024).toFixed(2), 'MB');
}

// ---------- Quellen ----------
async function quellen() {
  const zeile = async (name, id, dazu = '') => {
    const ziel = path.join(ROH, id, 'info.json');
    if (!fs.existsSync(ziel)) { const a = await fetch(`https://api.polyhaven.com/info/${id}`, { headers: KOPF }); if (!a.ok) throw new Error(id + ': ' + a.status); fs.writeFileSync(ziel, await a.text()); }
    const j = JSON.parse(fs.readFileSync(ziel, 'utf8'));
    return `| ${name} | ${id} | https://polyhaven.com/a/${id} | ${Object.entries(j.authors).map(([n, r]) => (r && r !== 'All' ? `${n} (${r})` : n)).join(', ')} | CC0 |${dazu}`;
  };
  const T = [], O = [];
  for (const [n, t] of Object.entries(TEXTUREN)) T.push(await zeile(`${n}_f, ${n}_n`, t.id));
  for (const [n, t] of Object.entries(SPEZ)) O.push(await zeile(n, t.id));
  const kopf = '| Name im Spiel | Poly-Haven-ID | Link | Autor | Lizenz |\n|---|---|---|---|---|\n';
  fs.writeFileSync(path.join(MODELLE, 'QUELLEN.md'), `# Quellen der Modelle und Texturen

Alles von Poly Haven, Lizenz CC0 (https://polyhaven.com/license): frei nutzbar, Namensnennung nicht noetig, hier trotzdem.
Aufbereitet mit \`werkzeug/ausstattung.mjs\` (vereinfacht, verkleinert, Farben fuer Kerzenlicht angepasst).

## Modelle (modelle/ausstattung.glb)

${kopf}${O.join('\n')}

## Texturen (bilder/)

${kopf}${T.join('\n')}
`);
  console.log('QUELLEN.md geschrieben');
}

const was = process.argv[2];
if (was === 'texturen') await texturen(process.argv[3]);
else if (was === 'modelle') await modelle();
else if (was === 'quellen') await quellen();
else { await texturen(); await modelle(); await quellen(); }
