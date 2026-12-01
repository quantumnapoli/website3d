// Screenshot di regia per i siti della collezione immersiva (timeline 0..1 di shared/engine/immersive).
// Porta la timeline a progressi precisi con window.__exp.seek(p) e salva uno screenshot per punto.
//
// Uso: NODE_PATH=$(npm root -g) node scripts/shots-p.mjs --site=<slug> [--out=.test-output/<slug>/shots]
//        [--vp=desktop,mobile] [--points=beats | 0,0.1,0.25] [--wait=900] [--eval="js da eseguire prima"]
// Con --points=beats (default) scatta a metà di ogni battuta. Serve i file da sites/ su una porta locale.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
const site = args.site;
const out = args.out || join(root, '.test-output', site, 'shots');
mkdirSync(out, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  let f = join(root, 'sites', decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = args.url || `http://127.0.0.1:${server.address().port}/${site}/`;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const vps = [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true }]
  .filter((v) => (args.vp || 'desktop,mobile').includes(v.name));
let errors = 0;
for (const vp of vps) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('pageerror', e.message); });
  page.on('console', (m) => { if (m.type() === 'error') { errors++; console.log('console', m.text().slice(0, 300)); } });
  page.on('response', (r) => { if (r.status() >= 400) { errors++; console.log('http', r.status(), r.url()); } });
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__exp && window.__exp.ready, null, { timeout: 120000 });
  await page.evaluate(() => window.__exp.ready);
  console.log(`[${vp.name}] pronto in ${Date.now() - t0} ms`);
  if (args.eval) await page.evaluate(args.eval);
  let points;
  if (!args.points || args.points === 'beats') {
    points = await page.evaluate(() => window.__exp.timeline.beats.map((b) => ({ p: (b.start + b.end) / 2, id: b.id })));
  } else {
    points = String(args.points).split(',').map((v) => ({ p: parseFloat(v), id: 'p' }));
  }
  let i = 0;
  for (const pt of points) {
    await page.evaluate((p) => window.__exp.seek(p), pt.p);
    await page.waitForTimeout(Number(args.wait || 900));
    const name = `${vp.name}-${String(i).padStart(2, '0')}-${pt.id}-${pt.p.toFixed(3)}`;
    await page.screenshot({ path: join(out, `${name}.png`) });
    console.log(name);
    i++;
  }
  await ctx.close();
}
await browser.close();
server.close();
console.log(errors ? `${errors} errori` : 'nessun errore');
