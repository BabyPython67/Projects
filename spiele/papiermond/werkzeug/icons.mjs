// Malt die App-Icons mit dem Spiel selbst
import { createRequire } from 'node:module'; import { writeFile } from 'node:fs/promises'; import { starten } from './server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), s = await starten(8131), b = await chromium.launch(), p = await b.newPage({ serviceWorkers: 'block' }); await p.goto('http://localhost:8131/?pruefen');
for (const [n, g, r] of [['icon-180', 180, .8], ['icon-192', 192, .84], ['icon-512', 512, .84], ['icon-maske', 512, .64]]) {
  const d = await p.evaluate(async ([g, r]) => { const B = await import('./js/bild.js'), G = await import('./js/geo.js'); const p = (r, w) => [Math.cos(w * Math.PI / 4) * r, Math.sin(w * Math.PI / 4) * r], t = (a, b, w, d) => { const l = []; for (let i = 0; i <= 12; i++) l.push(p(a + (b - a) * i / 12, w + d * Math.sin(Math.PI * (i / 12) ** 1.5))); for (let i = 11; i > 0; i--) l.push(p(a + (b - a) * i / 12, w - d * Math.sin(Math.PI * (i / 12) ** 1.5))); return l; };
    const m = { papier: 'schreib', land: 1, falze: [[[0, -1], [0, 1]], [[-1, 0], [1, 0]], [[0, 1], [1, 0]]].map(f => G.falzVon(...f)), schnitte: [t(.22, .82, 0, .34), t(.4, .86, 1, .22), G.kreis(...p(.8, .52), .07)].map(poly => ({ poly, tiefe: 3 })) };
    const c = B.leinwand(g, g), x = c.getContext('2d'), v = x.createLinearGradient(0, 0, 0, g); v.addColorStop(0, '#0a1424'); v.addColorStop(1, '#1d4350'); x.fillStyle = v; x.fillRect(0, 0, g, g); const l = x.createRadialGradient(g / 2, g / 2, g * .2, g / 2, g / 2, g * .62); l.addColorStop(0, '#ffe2a6cc'); l.addColorStop(1, '#ffe2a600'); x.fillStyle = l; x.fillRect(0, 0, g, g); const q = g * r; x.imageSmoothingQuality = 'high'; x.drawImage(B.miniMond(m, 1024), (g - q) / 2, (g - q) / 2, q, q); return c.toDataURL('image/png'); }, [g, r]);
  await writeFile(new URL(`../icons/${n}.png`, import.meta.url), Buffer.from(d.split(',')[1], 'base64'));
}
await b.close(); s.close();
