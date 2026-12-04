// Verifica dell'esploratore "vista dal posto" (sites/stadio-maradona): serve il sito da Node, scorre fino
// all'esploratore, sceglie alcuni posti tramite window.__exp, fotografa la vista in prima persona e la vista
// d'insieme, prova il tocco sulle tribune e il fallback senza WebGL. Desktop e mobile.
//
// Uso: NODE_PATH=$(npm root -g) node scripts/check-seats.mjs [--site=stadio-maradona] [--out=dir] [--only=desktop|mobile]
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const site = args.site || 'stadio-maradona';
const out = args.out || join(root, '.test-output', site, 'seats');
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
const url = `http://127.0.0.1:${server.address().port}/${site}/?ouv=0`;
const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
let fails = 0;
const ok = (name, pass, info = '') => { if (!pass) fails++; console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); };

// posti di prova: [settore, anello, fila, posto]
const SEATS = [['tp', 'sup', 14, 60], ['cb', 'inf', 3, 120], ['di', 'sup', 27, 200], ['ca', 'sup', 1, 300], ['ta', 'inf', 4, 20]];
const VPS = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
].filter((v) => !args.only || v.name === args.only);

let browser = await chromium.launch({ args: gl });
for (const vp of VPS) {
  const ctx = await browser.newContext({ viewport: vp.viewport, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__exp, null, { timeout: 120000 });
  const total = await page.evaluate(() => window.__exp.model.total);
  ok(`[${vp.name}] modello pronto`, total > 50000, `${total} posti in ${Date.now() - t0} ms`);
  // scorre fino all'esploratore
  // come un utente: link "Vista dal posto" nella barra (lo scroll passa da Lenis)
  await page.click('.nav__cta');
  await page.waitForTimeout(4500);
  ok(`[${vp.name}] esploratore attivo`, (await page.evaluate(() => window.__exp.mode)) === 'orbit');
  await page.screenshot({ path: join(out, `${vp.name}-00-insieme.png`) });
  // tocco sulle tribune: deve selezionare un posto
  const before = await page.evaluate(() => document.querySelector('#sel-hint').textContent);
  const W = vp.viewport.width, H = vp.viewport.height;
  if (vp.hasTouch) await page.touchscreen.tap(W * 0.5, H * 0.3); else await page.mouse.click(W * 0.62, H * 0.33);
  await page.waitForTimeout(800);
  const after = await page.evaluate(() => document.querySelector('#sel-hint').textContent);
  ok(`[${vp.name}] tocco sulle tribune seleziona un posto`, after !== before && /fila \d+ · posto \d+/.test(after), after);
  await page.screenshot({ path: join(out, `${vp.name}-01-tocco.png`) });
  let n = 2;
  for (const s of SEATS) {
    await page.evaluate(([se, t, r, p]) => window.__exp.flyToSeat(window.__exp.selectSeat(se, t, r, p)), s);
    await page.waitForTimeout(4200);
    const mode = await page.evaluate(() => window.__exp.mode);
    ok(`[${vp.name}] vista dal posto ${s.join('/')}`, mode === 'seat');
    await page.screenshot({ path: join(out, `${vp.name}-${String(n++).padStart(2, '0')}-${s.join('-')}.png`) });
  }
  // sguardo laterale col trascinamento
  if (!vp.hasTouch) {
    await page.mouse.move(W * 0.5, H * 0.5); await page.mouse.down(); await page.mouse.move(W * 0.2, H * 0.55, { steps: 12 }); await page.mouse.up();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: join(out, `${vp.name}-${String(n++).padStart(2, '0')}-sguardo.png`) });
  }
  // rosa a bordo campo
  const squadN = await page.evaluate(() => window.__exp.squad.length);
  ok(`[${vp.name}] rosa caricata`, squadN > 0, `${squadN} giocatori`);
  await page.evaluate(() => window.__exp.toField());
  await page.waitForTimeout(4200);
  await page.screenshot({ path: join(out, `${vp.name}-${String(n++).padStart(2, '0')}-in-campo.png`) });
  // primo piano dei giocatori 3D (se presenti)
  const heroes = await page.evaluate(() => typeof window.__exp.focusHero === 'function');
  if (heroes) {
    await page.waitForFunction(() => window.__exp.heroesReady, null, { timeout: 60000 }).catch(() => {});
    for (const k of [0, 1]) {
      await page.evaluate((i) => window.__exp.focusHero(i), k);
      await page.waitForTimeout(3600);
      ok(`[${vp.name}] primo piano giocatore ${k + 1}`, (await page.evaluate(() => window.__exp.mode)) === 'seat');
      await page.screenshot({ path: join(out, `${vp.name}-${String(n++).padStart(2, '0')}-primo-piano-${k + 1}.png`) });
    }
    await page.evaluate(() => window.__exp.toField());
    await page.waitForTimeout(3600);
  }
  await page.evaluate(() => window.__exp.toOverview());
  await page.waitForTimeout(3500);
  ok(`[${vp.name}] ritorno alla vista d'insieme`, (await page.evaluate(() => window.__exp.mode)) === 'orbit');
  await page.screenshot({ path: join(out, `${vp.name}-${String(n++).padStart(2, '0')}-ritorno.png`) });
  ok(`[${vp.name}] nessun errore`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}
await browser.close();

// senza WebGL: la pagina resta leggibile e senza errori
browser = await chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis'] });
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(2500);
  const cls = await page.evaluate(() => document.documentElement.classList.contains('no-webgl'));
  await page.screenshot({ path: join(out, 'no-webgl.png') });
  ok('fallback senza WebGL', cls && errors.length === 0, errors.slice(0, 2).join(' | '));
  await ctx.close();
}
await browser.close();
server.close();
console.log(fails ? `${fails} controlli falliti — screenshot in ${out}` : `tutti i controlli superati — screenshot in ${out}`);
process.exit(fails ? 1 : 0);
