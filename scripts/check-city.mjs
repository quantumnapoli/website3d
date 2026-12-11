// Verifica di Fuorigrotta e dello "spettacolo" (sites/stadio-maradona): esterno di giorno e di notte, volo del drone,
// coreografia, torce, tiro in porta, bussola. Fotografa e controlla errori. Desktop e mobile.
//
// Uso: NODE_PATH=$(npm root -g) node scripts/check-city.mjs [--only=desktop|mobile] [--out=dir]
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const site = 'stadio-maradona';
const out = args.out || join(root, '.test-output', site, 'city');
mkdirSync(out, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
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
const VPS = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
].filter((v) => !args.only || v.name === args.only);

const browser = await chromium.launch({ args: gl });
for (const vp of VPS) {
  const ctx = await browser.newContext({ viewport: vp.viewport, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__exp && window.__city, null, { timeout: 120000 });
  const st = await page.evaluate(() => window.__city);
  ok(`[${vp.name}] esterno costruito`, st.buildings > 500 && st.cars > 20, JSON.stringify(st));
  await page.waitForTimeout(5000);
  await page.screenshot({ path: join(out, `${vp.name}-00-arrivo.png`) });
  // con il rendering software il caricamento può durare più del previsto: si aspetta che il velo sparisca
  await page.waitForSelector('#pre', { state: 'detached', timeout: 180000 }).catch(() => {});
  // testi: "Casa Azzurra" entra a fine caricamento, poi ogni battuta allo scroll
  await page.waitForTimeout(2600);
  await page.screenshot({ path: join(out, `${vp.name}-00-titolo.png`) });
  const heroIn = await page.evaluate(() => {
    const c = [...document.querySelectorAll('.hero__title .c')], w = [...document.querySelectorAll('.hero__sub .c')];
    return c.length > 5 && c.every((e) => { const m = new DOMMatrix(getComputedStyle(e).transform); return Math.abs(m.m42) < 1; }) && w.every((e) => Number(getComputedStyle(e).opacity) > 0.99);
  });
  ok(`[${vp.name}] titolo e presentazione entrati`, heroIn);
  // "Lo stadio in breve": un solo schermo con i tre dati
  await page.evaluate(() => { const b = document.querySelector('#in-breve'); window.scrollTo(0, b.getBoundingClientRect().top + scrollY - innerHeight * 0.15); });
  await page.waitForTimeout(2200);
  await page.screenshot({ path: join(out, `${vp.name}-00-in-breve.png`) });
  const nums = await page.evaluate(() => [1, 2, 3].map((i) => document.querySelector(`#fact${i}-num`).textContent));
  ok(`[${vp.name}] i tre dati dello stadio (${nums.join(' · ')})`, nums.join('|') === '1959|1990|54.726');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
  await page.click('.nav__cta', { timeout: 120000 });
  await page.waitForTimeout(4500);
  // vista d'insieme molto larga, di sera
  const zoomOut = async (r, phi = 0.95, theta = 0.6) => page.evaluate(([r, phi, theta]) => { /* via controlli */ const c = window.__ctl; if (c) { c.state.goal.radius = c.state.radius = r; c.state.goal.phi = c.state.phi = phi; c.state.goal.theta = c.state.theta = theta; } }, [r, phi, theta]);
  for (const [h, tag] of [[21, 'sera'], [13, 'giorno'], [7.2, 'alba']]) {
    await page.evaluate((h) => window.__exp.setHour(h), h);
    await zoomOut(820, 0.9, 0.5);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: join(out, `${vp.name}-01-quartiere-${tag}.png`) });
  }
  await page.evaluate(() => window.__exp.setHour(21.5));
  await zoomOut(380, 1.25, 2.2);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: join(out, `${vp.name}-02-radente-notte.png`) });
  // suoni: il primo gesto accende l'atmosfera, poi si provano tutti gli effetti (nessun errore atteso)
  await page.mouse.click(5, vp.viewport.height / 2);
  await page.waitForTimeout(800);
  const snd = await page.evaluate(async () => {
    const s = window.__exp.sound;
    const on1 = s.on;
    s.roar(1, 1); s.whistle(); s.kick(); s.net(); s.cards(1); s.flares(1); s.drone(true); s.shutter();
    await new Promise((r) => setTimeout(r, 600)); s.drone(false);
    return on1;
  });
  ok(`[${vp.name}] suono acceso al primo gesto`, snd === true);
  // annuncio dello speaker sul busto: file audio decodificabile e primo piano
  const voice = await page.evaluate(async () => {
    const ac = new AudioContext();
    const out = [];
    for (const f of ['speaker-de-bruyne', 'speaker-mctominay']) {
      const b = await fetch(`media/audio/${f}.mp3`).then((r) => r.arrayBuffer()).then((ab) => ac.decodeAudioData(ab)).catch(() => null);
      out.push(b ? b.duration : 0);
    }
    return out;
  });
  ok(`[${vp.name}] annunci speaker decodificati (${voice.map((d) => d.toFixed(1)).join(' s, ')} s)`, voice.every((d) => d > 3));
  await page.evaluate(() => window.__exp.toField());
  await page.waitForTimeout(3500);
  await page.evaluate(() => window.__exp.focusHero(0));
  await page.waitForTimeout(3500);
  await page.screenshot({ path: join(out, `${vp.name}-02b-busto.png`) });
  await page.evaluate(() => window.__exp.toOverview && window.__exp.toOverview());
  await page.waitForTimeout(2500);
  // volo
  await page.evaluate(() => window.__exp.startDrone());
  for (const t of [0.12, 0.4, 0.62, 0.85]) {
    await page.evaluate((t) => window.__exp.droneTo(t), t);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: join(out, `${vp.name}-03-volo-${Math.round(t * 100)}.png`) });
  }
  await page.evaluate(() => window.__exp.droneTo(1));
  await page.waitForTimeout(1500);
  ok(`[${vp.name}] fine del volo`, (await page.evaluate(() => window.__exp.mode)) === 'seat');
  // coreografia
  await page.evaluate(() => window.__exp.choreo('Forza Napoli'));
  await page.waitForTimeout(8000);
  await page.screenshot({ path: join(out, `${vp.name}-04-coreografia.png`) });
  // torce
  await page.evaluate(() => window.__exp.torches());
  await page.waitForTimeout(3500);
  await page.screenshot({ path: join(out, `${vp.name}-05-torce.png`) });
  // rigori: un tiro (tu) e una parata (tu in porta)
  await page.evaluate(() => window.__exp.startKick());
  await page.waitForTimeout(3200);
  await page.screenshot({ path: join(out, `${vp.name}-06-rigore-mira.png`) });
  ok(`[${vp.name}] rigori: pronto al tiro`, (await page.evaluate(() => window.__exp.kick.phase)) === 'aim');
  await page.evaluate(() => window.__exp.kick.shoot({ z: 2.9, y: 1.8, p: 0.85, c: 0.4 }));
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(out, `${vp.name}-07-rigore-volo.png`) });
  await page.waitForFunction(() => window.__exp.kick.state.home.length > 0, null, { timeout: 30000 }).catch(() => {});
  const sc = await page.evaluate(() => { const s = window.__exp.kick.state; return { goals: s.goals, saves: s.saves, misses: s.misses }; });
  ok(`[${vp.name}] tiro concluso`, sc.goals + sc.saves + sc.misses === 1, JSON.stringify(sc));
  await page.waitForFunction(() => window.__exp.kick.phase === 'gk-wait', null, { timeout: 30000 }).catch(() => {});
  ok(`[${vp.name}] rigori: in porta`, (await page.evaluate(() => window.__exp.kick.phase)) === 'gk-wait');
  await page.waitForTimeout(700);
  await page.evaluate(() => window.__exp.kick.dive(2.4, 1.5));
  await page.waitForFunction(() => window.__exp.kick.state.away.length > 0, null, { timeout: 90000 }).catch(() => {});
  ok(`[${vp.name}] rigore degli ospiti concluso`, (await page.evaluate(() => window.__exp.kick.state.away.length)) === 1);
  await page.screenshot({ path: join(out, `${vp.name}-08-rigore-parata.png`) });
  ok(`[${vp.name}] zero errori`, errors.length === 0, errors.slice(0, 5).join(' | '));
  await ctx.close();
}
await browser.close();
server.close();
console.log(fails ? `${fails} controlli falliti` : 'tutti i controlli superati');
process.exit(fails ? 1 : 0);
