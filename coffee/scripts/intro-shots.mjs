// Fotografa il loading e l'ingresso di un sito a istanti fissi dall'inizio della navigazione e misura le fasi.
// Uso: node coffee/scripts/intro-shots.mjs --only=<slug> [--remote] [--mobile] [--throttle] [--times=0.4,0.9,...]
//   - locale: serve apps/<slug>/out; --remote usa l'URL pubblicato in sites.json
//   - --throttle rallenta la rete (≈ 1,6 Mbit/s, 150 ms) così il progresso reale si vede avanzare
//   - --mobile usa 390×844 con touch
// Output: .test-output/coffee/intro/<slug>[-mobile][-throttle]/shot-<secondi>.png + intro.json (fasi) e, se esiste,
// un foglio di contatto (scripts/contact_sheet.py).
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
if (!args.only) { console.error('uso: --only=<slug> [--remote] [--mobile] [--throttle]'); process.exit(2); }
const reg = JSON.parse(readFileSync(join(root, 'sites.json'), 'utf8'));
const site = args.only === 'portfolio' ? reg.portfolio : reg.sites.find((s) => s.slug === args.only);
if (!site) { console.error('slug sconosciuto'); process.exit(2); }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const serve = (dir) => new Promise((r) => {
  const s = createServer((req, res) => {
    let f = join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { res.writeHead(404); return res.end(); }
    const d = readFileSync(f); res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream', 'Content-Length': d.length }); res.end(d);
  });
  s.listen(0, '127.0.0.1', () => r(s));
});

let server = null, url = site.url;
if (!args.remote) {
  const dir = join(root, 'apps', site.slug, 'out');
  if (!existsSync(join(dir, 'index.html'))) { console.error(`manca apps/${site.slug}/out: esegui il build`); process.exit(2); }
  server = await serve(dir); url = `http://127.0.0.1:${server.address().port}/`;
}
const times = String(args.times || '0.35,0.8,1.3,1.8,2.3,2.8,3.3,3.9,4.6,5.6').split(',').map(Number);
const tag = `${site.slug}${args.mobile ? '-mobile' : ''}${args.throttle ? '-throttle' : ''}${args.remote ? '-remote' : ''}`;
const out = join(root, '..', '.test-output', 'coffee', 'intro', tag); mkdirSync(out, { recursive: true });
// via le foto dei giri precedenti: i nomi dipendono dall'istante e il foglio di contatto mischierebbe esecuzioni diverse
for (const f of readdirSync(out)) if (/^shot-.*\.png$/.test(f)) unlinkSync(join(out, f));

const browser = await chromium.launch();
const ctx = await browser.newContext(args.mobile
  ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }
  : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error' && !/favicon/i.test(m.text())) errors.push(`console: ${m.text().slice(0, 160)}`); });
if (args.throttle) {
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
}
await page.addInitScript(() => {
  window.__introLog = [];
  const log = (k) => window.__introLog.push({ k, t: Math.round(performance.now()) });
  const read = () => document.documentElement.dataset.intro;
  const start = () => {
    log('intro=' + read());
    new MutationObserver(() => log('intro=' + read())).observe(document.documentElement, { attributes: true, attributeFilter: ['data-intro'] });
    let removed = false;
    new MutationObserver(() => { if (!removed && !document.querySelector('[data-preloader]')) { removed = true; log('overlay rimosso'); } }).observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.documentElement) start(); else document.addEventListener('readystatechange', start, { once: true });
});

const t0 = Date.now();
page.goto(url, { waitUntil: 'commit', timeout: 120000 }).catch(() => {});
const shots = [];
for (const t of times) {
  const wait = t * 1000 - (Date.now() - t0);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  const real = ((Date.now() - t0) / 1000).toFixed(1);
  let info = {};
  try { info = await page.evaluate(() => ({ intro: document.documentElement.dataset.intro, pct: document.querySelector('[data-preloader]')?.dataset.pct ?? null, overlay: !!document.querySelector('[data-preloader]') })); } catch { /* pagina in navigazione */ }
  const file = join(out, `shot-${String(real).padStart(4, '0')}.png`);
  try { await page.screenshot({ path: file }); shots.push({ t: real, ...info }); } catch { /* ignora */ }
}
// attende la fine del loading (max 20 s) e fotografa la hero a riposo
let done = false;
try { await page.waitForFunction(() => document.documentElement.dataset.intro === 'done', null, { timeout: 20000 }); done = true; } catch { /* resta false */ }
await page.waitForTimeout(1500);
await page.screenshot({ path: join(out, 'shot-zz-riposo.png') });
const log = await page.evaluate(() => window.__introLog).catch(() => []);
const phases = Object.fromEntries((log || []).map((e) => [e.k, e.t]));
const summary = { site: site.slug, url, mobile: !!args.mobile, throttle: !!args.throttle, done, phasesMs: phases, shots, errors };
writeFileSync(join(out, 'intro.json'), JSON.stringify(summary, null, 2));
await browser.close();
server?.close();
console.log(`${done ? 'OK ' : 'FAIL'} ${tag}: ${(log || []).map((e) => `${e.k}@${(e.t / 1000).toFixed(2)}s`).join('  ')}${errors.length ? '\n  errori: ' + errors.join(' | ') : ''}`);
try { execFileSync('python3', ['-I', join(root, '..', 'scripts', 'contact_sheet.py'), out, join(out, 'foglio.jpg'), '6', '300', 'shot-'], { stdio: 'ignore' }); console.log(`foglio di contatto: ${join(out, 'foglio.jpg')}`); } catch { /* opzionale */ }
process.exit(done && !errors.length ? 0 : 1);
