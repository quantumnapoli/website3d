// rete lenta: per ogni voce di menu apre il sito da capo, salta lì e misura la parte di schermo nera pura dopo 0,5, 1,2 e 3 s
// uso: NODE_PATH=/opt/node22/lib/node_modules node scripts/salti.cjs <cartella uscita> <d|m> <slug…>   (VOCI=#mare,#dentro ne prova solo alcune)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [uscita, modo, ...slugs] = process.argv.slice(2), radice = path.join(__dirname, '../sites');
const tipi = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', json: 'application/json' };
const srv = http.createServer((q, r) => { let p = path.join(radice, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipi[p.split('.').pop()] || 'application/octet-stream', 'cache-control': 'public, max-age=600' }); r.end(d); }); });
(async () => {
  fs.mkdirSync(uscita, { recursive: true }); await new Promise((k) => srv.listen(0, k)); const b = await chromium.launch(), m = modo === 'm'; const giudice = await (await b.newContext()).newPage();
  const nero = (buf) => giudice.evaluate(async (s) => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(120, 80), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(i, 0, 0, 120, 80); const d = x.getImageData(0, 0, 120, 80).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (!d[k] && !d[k + 1] && !d[k + 2]) n++; return Math.round(n / 96); }, buf.toString('base64'));
  for (const s of slugs) { let voci = null, k = 0; do {
    const w = await chromium.launch(), c = await w.newContext({ viewport: m ? { width: 390, height: 844 } : { width: 1440, height: 900 }, isMobile: m, hasTouch: m }), g = await c.newPage(); const d = await c.newCDPSession(g); await d.send('Network.enable'); await d.send('Network.emulateNetworkConditions', { offline: false, latency: 120, downloadThroughput: 350000, uploadThroughput: 90000 });
    try { await g.goto(`http://localhost:${srv.address().port}/${s}/`, { waitUntil: 'domcontentloaded', timeout: 30000 }); await g.waitForFunction(() => !document.documentElement.classList.contains('attesa'), null, { timeout: 12000 }).catch(() => {}); await g.waitForTimeout(300);
      voci ??= await g.evaluate(() => [...new Set([...document.querySelectorAll('header a[href^="#"], nav a[href^="#"]')].map((a) => a.getAttribute('href')))].filter((h) => h.length > 1 && document.querySelector(h)));
      if (process.env.VOCI && k === 0) voci = voci.filter((v) => process.env.VOCI.split(',').includes(v));
      if (!voci.length) { console.log(s, 'senza voci'); await w.close(); break; } const h = voci[k]; await g.evaluate((h) => document.querySelector(`nav a[href="${h}"], header a[href="${h}"]`).click(), h); const r = []; let peggio = null, mx = -1;
      for (const a of [500, 700, 1800]) { await g.waitForTimeout(a); const f = await g.screenshot({ type: "png" }), n = await nero(f); r.push(n); if (process.env.TUTTE) fs.writeFileSync(`${uscita}/${s}-${modo}-${h.slice(1)}-${r.length}.png`, f); if (n > mx) { mx = n; peggio = f; } } if (mx >= 12) fs.writeFileSync(`${uscita}/${s}-${modo}-${h.slice(1)}.png`, peggio); console.log(s, modo, h, r.join(' '), mx >= 12 ? '<<<' : ''); } catch (e) { console.log(s, voci?.[k], 'ERRORE', e.message.slice(0, 100)); }
    await w.close(); k++; } while (voci && k < voci.length); }
  await b.close(); srv.close(); console.log('FINE', modo);
})();
