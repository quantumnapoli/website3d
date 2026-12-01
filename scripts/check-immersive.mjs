// Controlli funzionali per i siti della collezione immersiva (shared/engine/immersive):
// 1. DEMO PLAY avanza davvero lungo la timeline e si ferma alla rotella;
// 2. la timeline è reversibile (stesso p → stessa posizione della camera);
// 3. prefers-reduced-motion: la pagina si carica senza errori;
// 4. senza WebGL: niente errori, testi visibili;
// 5. azioni specifiche del sito (--actions=file.mjs che esporta async (page, shot) => {}).
//
// Uso: NODE_PATH=$(npm root -g) node scripts/check-immersive.mjs --site=<slug> [--actions=path] [--out=dir]
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
const site = args.site;
const out = args.out || join(root, '.test-output', site, 'check');
mkdirSync(out, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  let f = join(root, 'sites', decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/${site}/`;
const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const results = [];
const ok = (name, pass, info = '') => { results.push({ name, pass }); console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); };

async function open(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, ...opts });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__exp && window.__exp.ready, null, { timeout: 120000 });
  await page.evaluate(() => window.__exp.ready);
  return { ctx, page, errors };
}

let browser = await chromium.launch({ args: gl });
{
  const { ctx, page, errors } = await open(browser);
  // DEMO PLAY
  await page.click('[data-demo]');
  await page.waitForTimeout(2500);
  const p1 = await page.evaluate(() => window.__exp.timeline.p);
  const playing = await page.evaluate(() => window.__exp.demo.playing);
  ok('demo play avanza', p1 > 0.03 && playing, `p=${p1.toFixed(3)}`);
  await page.mouse.move(700, 450);
  await page.mouse.wheel(0, 100);
  await page.waitForTimeout(300);
  ok('demo si ferma alla rotella', !(await page.evaluate(() => window.__exp.demo.playing)));
  // reversibilità
  const cam = (p) => page.evaluate(async (p) => { window.__exp.seek(p); await new Promise((r) => setTimeout(r, 250)); return window.__exp.stage.camera.position.toArray(); }, p);
  const a = await cam(0.37); await cam(0.8); const b = await cam(0.37);
  const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  ok('timeline reversibile (camera)', d < 0.05, `scarto ${d.toFixed(4)}`);
  // azioni del sito
  if (args.actions) {
    const mod = await import(pathToFileURL(resolve(args.actions)).href);
    let n = 0;
    await mod.default(page, async (name) => page.screenshot({ path: join(out, `${String(n++).padStart(2, '0')}-${name}.png`) }), ok);
  }
  ok('nessun errore (desktop)', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}
{
  const { ctx, page, errors } = await open(browser, { reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.evaluate(() => window.__exp.seek(0.5));
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(out, 'reduced-motion-mobile.png') });
  ok('reduced-motion mobile senza errori', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}
await browser.close();
browser = await chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis'] });
{
  const { ctx, page, errors } = await open(browser);
  await page.waitForTimeout(1500);
  const fb = await page.evaluate(() => ({ cls: document.documentElement.classList.contains('no-webgl'), visible: [...document.querySelectorAll('[data-copy]')].filter((e) => getComputedStyle(e).visibility !== 'hidden').length }));
  await page.screenshot({ path: join(out, 'no-webgl.png'), fullPage: false });
  ok('fallback senza WebGL', fb.cls && fb.visible > 3 && errors.length === 0, `copy visibili ${fb.visible}; ${errors.slice(0, 2).join(' | ')}`);
  await ctx.close();
}
await browser.close();
server.close();
const fails = results.filter((r) => !r.pass).length;
console.log(fails ? `${fails} controlli falliti` : 'tutti i controlli superati');
process.exit(fails ? 1 : 0);
