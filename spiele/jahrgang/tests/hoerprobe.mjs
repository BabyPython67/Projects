// Prüft hoerprobe/index.html in Chrome: Konsole, Handy-Breite 390, jeden Klang zweimal, Auswahl und Kopiertext.
// Aufruf im Spielordner: node tests/hoerprobe.mjs [Ordner für Fotos]
import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const wurzel = path.resolve(import.meta.dirname, '..'), fotos = process.argv[2];
const ART = { '.html': 'text/html', '.json': 'application/json', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const server = http.createServer((q, a) => { const p = path.join(wurzel, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!p.startsWith(wurzel) || !fs.existsSync(p)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': ART[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(a); });
await new Promise(j => server.listen(0, '127.0.0.1', j));
const url = `http://127.0.0.1:${server.address().port}/hoerprobe/`, fehler = []; const pruef = (ok, was) => { console.log(ok ? 'ok    ' : 'FEHLER', was); if (!ok) fehler.push(was); };
const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
for (const [name, w, h] of [['handy', 390, 844], ['ipad-hoch', 820, 1180], ['ipad-quer', 1180, 820]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: 1 }); const s = await ctx.newPage(); const konsole = [];
  s.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') konsole.push(m.text()); }); s.on('pageerror', e => konsole.push(String(e))); s.on('response', r => { if (r.status() >= 400) konsole.push(r.status() + ' ' + r.url()); });
  await s.addInitScript(() => { window.__p = []; const o = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.__p.push([+this.buffer.duration.toFixed(2), +this.playbackRate.value.toFixed(2), this.loop]); return o.apply(this, a); }; });
  await s.goto(url, { waitUntil: 'networkidle' });
  pruef(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: kein seitliches Scrollen`);
  const klein = await s.evaluate(() => [...document.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map(b => b.textContent)); pruef(!klein.length, `${name}: Tippflächen mindestens 44 px ${klein}`);
  if (fotos) { await s.screenshot({ path: `${fotos}/${name}.png` }); await s.screenshot({ path: `${fotos}/${name}-ganz.png`, fullPage: true }); }
  if (name === 'handy') {
    const n = await s.locator('.hoeren').count();
    for (let runde = 1; runde <= 2; runde++) { let stumm = []; for (let i = 0; i < n; i++) { const vor = await s.evaluate(() => window.__p.length); const b = s.locator('.hoeren').nth(i); await b.tap(); try { await s.waitForFunction(([v, i]) => window.__p.length > v || document.querySelectorAll('.hoeren')[i].parentElement.matches('[data-raum].spielt'), [vor, i], { timeout: 3000 }); } catch { stumm.push(await b.innerText()); } } pruef(!stumm.length, `Runde ${runde}: ${n} Klänge gestartet ${stumm}`); }
    await s.locator('#still').tap(); await s.waitForTimeout(500); pruef(await s.locator('.spielt').count() === 0, 'Alles still beendet alles');
    await s.locator('section[data-k=glocke] [data-f=dingdong] .nehmen').tap(); await s.locator('li[data-k=glas] .stoert').tap(); await s.fill('#notiz', 'Glocke leiser'); await s.reload({ waitUntil: 'networkidle' });
    const t = await s.inputValue('#text'); pruef(/glocke=dingdong, NEU/.test(t) && /\(glas\)/.test(t) && /Glocke leiser/.test(t), 'Auswahl bleibt nach dem Neuladen'); console.log(t);
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']); await s.locator('#kopieren').tap(); pruef(await s.evaluate(() => navigator.clipboard.readText()).then(x => x.replace(/\r/g, '')) === t, 'Kopieren'); 
    await s.locator('section[data-k=reif] [data-f=marimba] .hoeren').tap(); await s.waitForTimeout(1500); if (fotos) await s.screenshot({ path: `${fotos}/handy-spielt.png` });
  }
  pruef(!konsole.length, `${name}: Konsole ohne Fehler ${konsole.join(' | ')}`); await ctx.close();
}
await browser.close(); server.close(); console.log(fehler.length ? `${fehler.length} Fehler` : 'alles bestanden'); process.exit(fehler.length ? 1 : 0);
