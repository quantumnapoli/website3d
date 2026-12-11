// Verifica del tasto d'ingresso, dell'ouverture (Napoli, cosa succede, il tempio), del salto, dell'invito a scorrere e del percorso
//
// Uso: NODE_PATH=$(npm root -g) node scripts/check-ouverture.mjs [--only=desktop|mobile] [--out=dir]
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const site = 'stadio-maradona';
const out = args.out || join(root, '.test-output', site, 'ouverture');
mkdirSync(out, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.woff': 'font/woff', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  let f = join(root, 'sites', decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/${site}/?lite`;
const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
let fails = 0;
const ok = (name, pass, info = '') => { if (!pass) fails++; console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); };
const VPS = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
].filter((v) => !args.only || v.name === args.only);
const browser = await chromium.launch({ args: gl });

for (const vp of VPS) {
  const ctx = await browser.newContext({ viewport: vp.viewport, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const tag = `[${vp.name}]`;
  // la timeline si ferma appena nasce: in headless il primo controllo arriverebbe ad animazione finita
  await page.addInitScript(() => { let o; Object.defineProperty(window, '__ouv', { configurable: true, get: () => o, set: (v) => { o = v; if (!location.hash) v.pause(); } }); });
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 120000 });
  // fine caricamento: il tasto d'ingresso (serve al browser per l'audio)
  await page.waitForFunction(() => !!window.__gate, null, { timeout: 240000, polling: 500 });
  ok(`${tag} tasto d'ingresso visibile`, await page.evaluate(() => { const b = document.getElementById('gate-in').getBoundingClientRect(); return !document.getElementById('gate').hidden && b.width > 150 && b.bottom <= innerHeight; }));
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(out, `${vp.name}-0-ingresso.png`) });
  await page.click('#gate-in');
  await page.waitForFunction(() => !!window.__ouv, null, { timeout: 240000, polling: 500 }) /* la timeline GSAP è "thenable": mai restituirla */;
  ok(`${tag} l'ouverture parte dopo il caricamento`, await page.evaluate(() => !document.getElementById('ouv').hidden && document.documentElement.classList.contains('is-ouv')));
  // i tre quadri, fermati a metà: si guarda ogni fotogramma
  for (const [name, t] of [['1-napoli', 2.8], ['1b-passaggio', 3.9], ['2-cosa-succede', 7.6], ['2b-notte', 9.0], ['3-tempio', 12.2], ['4-iride', 13.6]]) {
    await page.evaluate((tt) => { window.__ouv.pause(); window.__ouv.seek(tt, true); }, t);
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(out, `${vp.name}-${name}.png`) });
  }
  // nessun testo esce dallo schermo
  for (const [k, t] of [['a', 2.8], ['b', 7.6], ['c', 12.2]]) {
    const r = await page.evaluate(({ k, t }) => {
      window.__ouv.seek(t, true);
      const bad = [...document.querySelectorAll(`.ouv__s--${k} .ouv__k, .ouv__s--${k} .ouv__big, .ouv__s--${k} .ouv__line, .ouv__s--${k} .ouv__h, .ouv__s--${k} li, .ouv__s--${k} .ouv__meta`)]
        .map((e) => { const b = e.getBoundingClientRect(); return { c: e.className, l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom) }; })
        .filter((b) => b.l < 0 || b.r > innerWidth + 1 || b.t < 0 || b.b > innerHeight + 1);
      return bad;
    }, { k, t });
    ok(`${tag} quadro ${k}: testi dentro lo schermo`, r.length === 0, JSON.stringify(r));
  }
  // salto: si torna al quadro 1 e si preme "Salta l'intro"
  await page.evaluate(() => { window.__ouv.seek(2, false); window.__ouv.play(); document.getElementById('ouv-skip').click(); });
  await page.waitForSelector('#pre', { state: 'detached', timeout: 120000 });
  ok(`${tag} "Salta l'intro" porta allo stadio`, await page.evaluate(() => !document.documentElement.classList.contains('is-ouv')));
  await page.waitForFunction(() => parseFloat(getComputedStyle(document.querySelector('#scroll-hint')).opacity) > 0.95, null, { timeout: 120000, polling: 500 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(out, `${vp.name}-5-stadio.png`) });
  const hint = await page.evaluate(() => { const b = document.querySelector('#scroll-hint').getBoundingClientRect(); return { w: Math.round(b.width), bottom: Math.round(b.bottom), ih: innerHeight, txt: document.querySelector('#scroll-hint').textContent.trim() }; });
  ok(`${tag} invito a scorrere visibile`, hint.w > 100 && hint.bottom <= hint.ih, JSON.stringify(hint));
  // il percorso segna "In breve" e l'invito porta dritto all'esploratore
  await page.evaluate(() => document.querySelector('#trail a:nth-child(2)').click());
  await page.waitForFunction(() => document.querySelector('#trail a:nth-child(2)').classList.contains('is-on'), null, { timeout: 60000, polling: 500 }).catch(() => {});
  ok(`${tag} percorso: tappa "In breve" attiva`, await page.evaluate(() => document.querySelector('#trail a:nth-child(2)').classList.contains('is-on')), `scrollY ${await page.evaluate(() => Math.round(scrollY))}`);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(out, `${vp.name}-6-in-breve.png`) });
  const brief = await page.evaluate(() => [...document.querySelectorAll('.brief li')].map((e) => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), o: getComputedStyle(e).opacity }; }));
  ok(`${tag} i tre dati stanno nello schermo`, brief.length === 3 && brief.every((b) => b.l >= 0 && b.r <= vp.viewport.width + 1), JSON.stringify(brief));
  await page.evaluate(() => { window.scrollTo(0, 0); });
  await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelector('#scroll-hint').click());
  await page.waitForFunction(() => document.body.classList.contains('is-exploring'), null, { timeout: 60000, polling: 500 }).catch(() => {});
  ok(`${tag} "Continua a scrollare" porta all'esploratore`, await page.evaluate(() => document.body.classList.contains('is-exploring')));
  ok(`${tag} nessun errore`, errors.length === 0, errors.slice(0, 3).join(' | '));
  // un link diretto salta l'ouverture
  const p2 = await ctx.newPage();
  await p2.goto(base + '#g=22', { waitUntil: 'load', timeout: 120000 });
  await p2.waitForSelector('#pre', { state: 'detached', timeout: 180000 });
  ok(`${tag} il link diretto salta l'ouverture`, await p2.evaluate(() => !window.__ouv));
  await ctx.close();
}
await browser.close(); server.close();
console.log(fails ? `\n${fails} verifiche fallite` : '\nTutto ok');
process.exit(fails ? 1 : 0);
