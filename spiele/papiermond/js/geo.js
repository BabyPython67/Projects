// Papiergeometrie. Alles in Einheiten der Mondscheibe: Radius 1, Mitte (0,0).
// Ein Falz ist {nx,ny,d}: Was auf der Seite n·p > d liegt, wird an der Linie n·p = d umgeklappt.

export const SCHEIBE = (() => {
  const p = [];
  for (let i = 0; i < 96; i++) p.push([Math.cos(i / 96 * Math.PI * 2), Math.sin(i / 96 * Math.PI * 2)]);
  return p;
})();

export function falzVon(a, b) {
  const dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy);
  if (l < 1e-6) return null;
  const nx = dx / l, ny = dy / l;
  return { nx, ny, d: nx * (a[0] + b[0]) / 2 + ny * (a[1] + b[1]) / 2 };
}
export const seite = (f, p) => f.nx * p[0] + f.ny * p[1] - f.d;
export function spiegeln(f, p) {
  const s = 2 * seite(f, p);
  return [p[0] - s * f.nx, p[1] - s * f.ny];
}
export const klappen = (f, p) => seite(f, p) > 0 ? spiegeln(f, p) : p;
export function abbilden(falze, p, von = 0, bis = falze.length) {
  for (let i = von; i < bis; i++) p = klappen(falze[i], p);
  return p;
}
// Alle Stellen der offenen Scheibe, die nach den Falzen auf q liegen
export function urbilder(falze, q, bis = falze.length, von = 0) {
  let l = [q];
  for (let i = bis - 1; i >= von; i--) {
    const n = [];
    for (const p of l) if (seite(falze[i], p) <= 1e-9) { n.push(p); n.push(spiegeln(falze[i], p)); }
    l = n;
  }
  return von === 0 ? l.filter(p => p[0] * p[0] + p[1] * p[1] <= 1) : l;
}
// Halbebene abschneiden: vz=1 behält n·p<=d, vz=-1 behält n·p>=d
export function kappen(poly, f, vz) {
  const aus = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const sa = vz * seite(f, a), sb = vz * seite(f, b);
    if (sa <= 0) aus.push(a);
    if ((sa < 0 && sb > 0) || (sa > 0 && sb < 0)) {
      const t = sa / (sa - sb);
      aus.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return aus.length > 2 ? aus : null;
}
export const flaeche = p => Math.abs(flaecheMitSinn(p));
export function flaecheMitSinn(p) { // im Uhrzeigersinn des Bildschirms gezogen: größer als null
  let s = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return s / 2;
}
// Papierlagen nach den Falzen, unterste zuerst. h: diese Lage zeigt ihre Rückseite
export const lagen = (falze, bis) => lagenMitSeite(falze, bis).map(l => l.p);
export function lagenMitSeite(falze, bis = falze.length) {
  let l = [{ p: SCHEIBE, h: false }];
  for (let i = 0; i < bis; i++) {
    const unten = [], oben = [];
    for (const { p, h } of l) {
      const a = kappen(p, falze[i], 1), b = kappen(p, falze[i], -1);
      if (a && flaeche(a) > 1e-6) unten.push({ p: a, h });
      if (b && flaeche(b) > 1e-6) oben.unshift({ p: b.map(q => spiegeln(falze[i], q)).reverse(), h: !h });
    }
    l = unten.concat(oben);
  }
  return l;
}
export function falzGueltig(falze, f) {
  if (!f || !isFinite(f.d)) return false;
  let a = 0, b = 0;
  for (const p of lagen(falze)) {
    const u = kappen(p, f, 1), o = kappen(p, f, -1);
    if (u) a += flaeche(u); if (o) b += flaeche(o);
  }
  return a > .04 * (a + b) && b > .04 * (a + b);
}
export function inPoly(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
export const aufPapier = (lg, p) => lg.some(l => inPoly(l, p[0], p[1]));
// Schnittfläche aus der gefalteten Ebene (Tiefe m) in Ebene k zurückklappen (für die Anzeige)
export function schnittBilder(falze, poly, m, k = 0) {
  let l = [poly];
  for (let i = m - 1; i >= k; i--) {
    const n = [];
    for (const p of l) {
      const a = kappen(p, falze[i], 1);
      if (!a) continue;
      n.push(a); n.push(a.map(q => spiegeln(falze[i], q)).reverse());
    }
    l = n;
  }
  return l;
}
export function kreis(x, y, r, n = 16) {
  const p = [];
  for (let i = 0; i < n; i++) p.push([x + r * Math.cos(i / n * Math.PI * 2), y + r * Math.sin(i / n * Math.PI * 2)]);
  return p;
}
// Aus einem Fingerstrich eine Schnittfläche machen.
// Geschlossen umfahren: das Innere fällt. Quer durchs Papier: der kleinere Teil fällt.
export function strichZuSchnitt(falze, strich) {
  if (strich.length < 3) return null;
  const lg = lagen(falze), a = strich[0], b = strich[strich.length - 1];
  if (!aufPapier(lg, a) && !aufPapier(lg, b)) {
    let trifft = false;
    for (const p of strich) if (aufPapier(lg, p)) { trifft = true; break; }
    if (!trifft) return null;
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .02) {
      const w = p => Math.atan2(p[1], p[0]);
      const bogen = dir => {
        let wa = w(b), we = w(a), n = [];
        while (dir * (we - wa) < 0) we += dir * Math.PI * 2;
        for (let i = 0; i <= 24; i++) { const t = wa + (we - wa) * i / 24; n.push([Math.cos(t) * 3, Math.sin(t) * 3]); }
        return n;
      };
      // Mitte des Papierstücks als Bezug, damit der Bogen außen herum läuft
      const A = strich.concat(bogen(1)), B = strich.concat(bogen(-1));
      const mass = P => {
        let s = 0;
        for (let i = 0; i < 1600; i++) {
          const x = -1 + (i % 40 + .5) / 20, y = -1 + (Math.floor(i / 40) + .5) / 20;
          if (x * x + y * y > 1) continue;
          const q = abbilden(falze, [x, y]);
          if (inPoly(P, q[0], q[1])) s++;
        }
        return s;
      };
      const ma = mass(A), mb = mass(B);
      return ma <= mb ? A : B;
    }
  }
  return strich;
}
export function glaetten(p, eps) {
  // Douglas-Peucker: weniger Punkte im Spielstand, gleiche Linie
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
  let mi = 0, md = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = l < 1e-9 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((p[i][0] - a[0]) * dy - (p[i][1] - a[1]) * dx) / l;
    if (d > md) { md = d; mi = i; }
  }
  if (md <= eps) return [a, b];
  return glaetten(p.slice(0, mi + 1), eps).slice(0, -1).concat(glaetten(p.slice(mi), eps));
}

// Nur fürs Auge: Aus den wenigen gespeicherten Punkten wird wieder der weiche Strich der Schere. Echte Ecken bleiben Ecken.
const weiche = new WeakMap();
export function runden(poly) {
  let o = weiche.get(poly); if (o) return o;
  const p = poly.filter((q, i) => { const v = poly[(i + poly.length - 1) % poly.length]; return Math.hypot(q[0] - v[0], q[1] - v[1]) > 1e-6; }), n = p.length; if (n < 4) { weiche.set(poly, poly); return poly; }
  const t = p.map((b, i) => { // Richtung und Weite des Bogens an jedem Punkt
    const a = p[(i + n - 1) % n], c = p[(i + 1) % n], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), dreh = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]));
    if (dreh > 1.1) return [0, 0, 0]; const x = u[0] / lu + v[0] / lv, y = u[1] / lu + v[1] / lv, l = Math.hypot(x, y), w = Math.min(lu, lv) * .345 / l; return [x * w, y * w, dreh];
  });
  o = []; p.forEach((a, i) => {
    const k = (i + 1) % n, b = p[k], s = t[i], e = t[k], teile = Math.min(5, Math.ceil((s[2] + e[2]) / .36)); o.push(a);
    for (let j = 1; j < teile; j++) { const q = j / teile, r = 1 - q, A = r * r * r, B = 3 * r * r * q, C = 3 * r * q * q, D = q * q * q; o.push([0, 1].map(z => A * a[z] + B * (a[z] + s[z]) + C * (b[z] - e[z]) + D * b[z])); }
  });
  weiche.set(poly, o); return o;
}

// Den fertigen Mond ausrechnen. wem[i]: -2 außerhalb, -1 Papier, sonst Nummer des Schnitts.
// Wo der Faden den Mond hält: oben in der Mitte. Fehlt dort das Papier, an der höchsten Stelle links und rechts davon
export function haken(raster) {
  const { wem, N } = raster, hoch = [null, null]; for (let j = 0; j < N * .07; j++) if (wem[j * N + (N >> 1)] === -1) return [[0, -.99]];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (wem[j * N + i] === -1) { const x = -1 + (i + .5) * 2 / N, y = -1 + (j + .5) * 2 / N, k = x < 0 ? 0 : 1; if (Math.abs(x) > .06 && (!hoch[k] || y < hoch[k][1] - .001)) hoch[k] = [x, y]; }
  return hoch.filter(Boolean).map(([x, y]) => [x, y + .012]);
}
export function mondRaster(mond, N = 160) {
  const { falze, schnitte } = mond, wem = new Int16Array(N * N).fill(-2);
  const kaesten = schnitte.map(s => {
    let a = 9, b = 9, c = -9, d = -9;
    for (const p of s.poly) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); }
    return [a, b, c, d];
  });
  const maxT = falze.length, jeTiefe = Array.from({ length: maxT + 1 }, () => []);
  schnitte.forEach((s, i) => jeTiefe[s.tiefe].push(i));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let x = -1 + (i + .5) * 2 / N, y = -1 + (j + .5) * 2 / N;
    if (x * x + y * y > 1) continue;
    let w = 999;
    for (let t = 0; t <= maxT; t++) {
      if (t) { const f = falze[t - 1], s = f.nx * x + f.ny * y - f.d; if (s > 0) { x -= 2 * s * f.nx; y -= 2 * s * f.ny; } }
      for (const k of jeTiefe[t]) {
        if (k >= w) continue;
        const b = kaesten[k];
        if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && inPoly(schnitte[k].poly, x, y)) w = k;
      }
    }
    wem[j * N + i] = w === 999 ? -1 : w;
  }
  // Was nicht mehr am größten Papierstück hängt, fällt heraus
  const teile = gebiete(wem, N, v => v === -1);
  let gefallen = 0; const inseln = [];
  if (teile.liste.length > 1) {
    let gross = 0;
    teile.liste.forEach((t, i) => { if (t.n > teile.liste[gross].n) gross = i; });
    teile.liste.forEach((t, i) => {
      if (i === gross) return;
      const z = {};
      for (const q of t.zellen) for (const o of [q - 1, q + 1, q - N, q + N]) if (wem[o] >= 0) z[wem[o]] = (z[wem[o]] || 0) + 1;
      let best = -1, bn = 0;
      for (const k in z) if (z[k] > bn) { bn = z[k]; best = +k; }
      if (best >= 0) { for (const q of t.zellen) wem[q] = best; gefallen += t.n; inseln.push(t); }
    });
  }
  return { N, wem, gefallen, inseln };
}
export function gebiete(wem, N, test) {
  const nr = new Int32Array(N * N).fill(-1), liste = [];
  for (let s = 0; s < N * N; s++) {
    if (nr[s] >= 0 || !test(wem[s])) continue;
    const id = liste.length, z = [s]; nr[s] = id;
    let sx = 0, sy = 0;
    for (let h = 0; h < z.length; h++) {
      const q = z[h], x = q % N, y = (q / N) | 0; sx += x; sy += y;
      if (x > 0 && nr[q - 1] < 0 && test(wem[q - 1])) { nr[q - 1] = id; z.push(q - 1); }
      if (x < N - 1 && nr[q + 1] < 0 && test(wem[q + 1])) { nr[q + 1] = id; z.push(q + 1); }
      if (y > 0 && nr[q - N] < 0 && test(wem[q - N])) { nr[q - N] = id; z.push(q - N); }
      if (y < N - 1 && nr[q + N] < 0 && test(wem[q + N])) { nr[q + N] = id; z.push(q + N); }
    }
    liste.push({ n: z.length, zellen: z, x: -1 + (sx / z.length + .5) * 2 / N, y: -1 + (sy / z.length + .5) * 2 / N });
  }
  return { nr, liste };
}
export function loecher(r) {
  const min = Math.max(2, r.N * r.N / 9000);
  return gebiete(r.wem, r.N, v => v >= 0).liste.filter(t => t.n >= min).map(t => ({ x: t.x, y: t.y, a: t.n * 4 / (r.N * r.N) }));
}
export const wemBei = (r, x, y) => {
  if (x * x + y * y >= 1) return -2;
  return r.wem[Math.floor((y + 1) / 2 * r.N) * r.N + Math.floor((x + 1) / 2 * r.N)];
};
