// Eine Hand für Playwright: faltet und schneidet mit echten Fingergesten. Für Tests und Bildschirmfotos.
export function hand(page, touch) {
  let cdp = null;
  const warte = ms => page.waitForTimeout(ms);
  async function zug(punkte) {
    if (touch) {
      cdp ||= await page.context().newCDPSession(page); const t = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
      await t('touchStart', punkte[0]); for (const p of punkte.slice(1)) await t('touchMove', p); await t('touchEnd');
    } else { await page.mouse.move(...punkte[0]); await page.mouse.down(); for (const p of punkte.slice(1)) await page.mouse.move(...p); await page.mouse.up(); }
  }
  const tippen = async s => { if (touch) await warte(350); const l = typeof s === 'string' ? page.locator(s) : s; if (!touch) return l.click();
    await l.scrollIntoViewIfNeeded(); await l.click({ trial: true }); const b = await l.boundingBox(); await zug([[b.x + b.width / 2, b.y + b.height / 2]]); await warte(50); };
  const bereit = () => page.waitForFunction(() => window.papiermond?.bereit, null, { timeout: 20000 });
  const auf = p => page.evaluate(p => { const b = papiermond.blick; return [b.x + p[0] * b.s, b.y + p[1] * b.s]; }, p);
  const linie = (a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  async function falten(a, b) { await bereit(); await zug(linie(await auf(a), await auf(b))); await warte(60); await bereit(); }
  async function kreis(m, r) { await bereit(); await zug(await Promise.all(Array.from({ length: 25 }, (_, i) => auf([m[0] + Math.cos(i / 24 * 6.283) * r, m[1] + Math.sin(i / 24 * 6.283) * r])))); await warte(60); await bereit(); }
  const boegenZu = async () => { for (let i = 0; i < 6; i++) { const z = page.locator('#decke:not([hidden]) [data-zu], #decke:not([hidden]) .pap').last(); if (!await z.count() || !await z.isVisible()) return; await tippen(z); await warte(80); } };
  // Spielt eine Nacht nach dem Plan des Bots, aber mit dem Finger
  async function nacht(bis = 'morgen') {
    await boegenZu(); await bereit();
    const plan = await page.evaluate(async () => { const { planen } = await import('./js/bot.js'); const { rng } = papiermond.stand; const p = planen(papiermond.stand, papiermond.R.zufall({ rng: rng + 1 }), { kandidaten: 24, saeen: papiermond.stand.pflanzen.length < 9 }); return { falze: p.falze.slice(p.start), schnitte: p.schnitte }; });
    for (const f of plan.falze) { // Falz als Geste: ein Punkt der wandernden Seite auf sein Spiegelbild
      const g = await page.evaluate(f => { const { G, R, stand: s } = papiermond, l = G.lagen(s.tisch.falze); let b = null; for (const q of papiermond.marken.map(m => [m.x, m.y]).concat(l.flatMap(p => p.map(o => [o[0] * .97, o[1] * .97])))) { const d = G.seite(f, q); if (d > .08 && (!b || Math.abs(d - .4) < Math.abs(b.d - .4))) b = { d, q }; } return b && [b.q, G.spiegeln(f, b.q)]; }, f);
      if (g) await falten(...g);
    }
    for (const c of plan.schnitte) { await bereit(); await zug(await Promise.all([...c, c[0]].map(auf))); await warte(60); await bereit(); }
    if (!await page.evaluate(() => papiermond.stand.tisch.schnitte.length)) { const m = await page.evaluate(() => { const m = papiermond.marken.find(m => m.art === 'b' && !m.zu); return [m.x, m.y]; }); await tippen('#w-schneiden').catch(() => {}); await kreis(m, .13); }
    if (bis === 'tisch') return;
    await tippen('#k-hoch'); await page.waitForSelector('#morgen:not([hidden])', { timeout: 60000 });
  }
  async function weiter() {
    const p = page.locator('#morgen .pap').first(); await tippen(await p.count() ? p : page.locator('#morgen .haupt')); await warte(80);
    for (let i = 0; i < 8; i++) { const f = page.locator('#feier:not([hidden]) .haupt'); if (!await f.count()) break; await tippen(f); await warte(80); }
    await boegenZu(); await bereit();
  }
  return { zug, tippen, bereit, auf, falten, kreis, nacht, weiter, boegenZu, warte };
}
