// Kleine Malhilfen, die alle brauchen.
export const leinwand = (b, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(b)); c.height = Math.max(1, Math.round(h));
  return c;
};
// Zufall mit festem Startwert: dasselbe Land sieht immer gleich aus
export function rauschen(seed) {
  let z = seed | 0;
  return () => { z = (z + 0x6D2B79F5) | 0; let t = Math.imul(z ^ z >>> 15, z | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const zerlegt = new Map();
export const rgb = h => { let p = zerlegt.get(h); if (!p) { p = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); zerlegt.set(h, p); } return p; };
export const rgb1 = h => rgb(h).map(v => v / 255);
export function misch(a, b, t) {
  const x = rgb(a), y = rgb(b);
  return '#' + x.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (y[i] - v) * t))).toString(16).padStart(2, '0')).join('');
}
export const weich = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

let faser = null; // Papierfasern, kachelbar
export function faserBild() {
  if (faser) return faser;
  faser = leinwand(512, 512); const g = faser.getContext('2d'), r = rauschen(5), d = g.createImageData(512, 512);
  for (let i = 0; i < d.data.length; i += 4) { const v = r(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 50; d.data[i + 3] = r() * 15; }
  g.putImageData(d, 0, 0); g.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    g.strokeStyle = r() > .5 ? 'rgba(255,255,255,.17)' : 'rgba(80,50,25,.13)'; g.lineWidth = .5 + r() * .5;
    const x = r() * 512, y = r() * 512, a = r() * 6.283, l = 8 + r() * 14;
    for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * .5, y + oy + Math.sin(a) * l * .5, x + ox + Math.cos(a + .7) * l, y + oy + Math.sin(a + .7) * l); g.stroke(); }
  }
  return faser;
}
export const faserMuster = c => c.createPattern(faserBild(), 'repeat');
