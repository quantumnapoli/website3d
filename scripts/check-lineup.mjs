// Verifica della formazione del giorno, della presentazione dello speaker, del pass del tifoso e dei link
// in arrivo (formazione condivisa, sfida ai rigori) in sites/stadio-maradona. Desktop e mobile.
//
// Uso: NODE_PATH=$(npm root -g) node scripts/check-lineup.mjs [--only=desktop|mobile] [--out=dir]
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const site = 'stadio-maradona';
const out = args.out || join(root, '.test-output', site, 'lineup');
mkdirSync(out, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  let f = join(root, 'sites', decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/${site}/?lite&ouv=0`;
const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
let fails = 0;
const ok = (name, pass, info = '') => { if (!pass) fails++; console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); };
const VPS = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
].filter((v) => !args.only || v.name === args.only);

const browser = await chromium.launch({ args: gl });
async function open(vp, hash = '') {
  const ctx = await browser.newContext({ viewport: vp.viewport, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(base + hash, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__exp && window.__exp.lineup, null, { timeout: 180000 });
  await page.waitForSelector('#pre', { state: 'detached', timeout: 180000 }).catch(() => {});
  return { ctx, page, errors };
}
const click = (page, sel) => page.evaluate((s) => document.querySelector(s).click(), sel);

for (const vp of VPS) {
  const { ctx, page, errors } = await open(vp);
  await click(page, '.nav__cta');
  await page.waitForTimeout(4000);
  // editor
  await click(page, '#x-xi');
  await page.waitForTimeout(400);
  ok(`[${vp.name}] editor aperto`, await page.evaluate(() => !document.querySelector('#xipop').hidden && document.querySelectorAll('.xi__slot').length === 11));
  await page.screenshot({ path: join(out, `${vp.name}-01-editor.png`) });
  await click(page, '[data-mod="352"]');
  const swap = await page.evaluate(() => {
    const L = window.__exp.lineup;
    document.querySelector('[data-slot="9"]').click();
    const before = L.state.xi[9];
    const n = L.state.bench.find((x) => x !== before);
    document.querySelector(`[data-num="${n}"]`).click();
    return { mod: L.state.mod, now: L.state.xi[9], n, inBench: L.state.bench.includes(before), hash: L.toHash() };
  });
  ok(`[${vp.name}] modulo e cambio giocatore`, swap.mod === '352' && swap.now === swap.n && swap.inBench, JSON.stringify(swap));
  await page.screenshot({ path: join(out, `${vp.name}-02-editor-352.png`) });
  // schieramento
  await click(page, '#xi-deploy');
  await page.waitForTimeout(4500);
  await page.screenshot({ path: join(out, `${vp.name}-03-schierati.png`) });
  ok(`[${vp.name}] figurine schierate`, await page.evaluate(() => window.__exp.lineup.arranged));
  // presentazione
  await click(page, '#x-xi'); await page.waitForTimeout(300);
  await click(page, '#xi-present');
  await page.waitForTimeout(9000);
  const mid = await page.evaluate(() => ({ mode: window.__exp.mode, active: window.__exp.lineup.active, call: document.querySelector('#call').textContent, cine: document.body.classList.contains('is-cinema'), sound: window.__exp.sound.on }));
  ok(`[${vp.name}] presentazione in corso`, mid.mode === 'show' && mid.active && mid.cine && mid.call.length > 2, JSON.stringify(mid));
  await page.screenshot({ path: join(out, `${vp.name}-04-presentazione.png`) });
  await page.waitForTimeout(5000);
  await page.screenshot({ path: join(out, `${vp.name}-05-presentazione.png`) });
  await click(page, '#cine-skip');
  await page.waitForTimeout(600);
  const after = await page.evaluate(() => ({ mode: window.__exp.mode, active: window.__exp.lineup.active, cine: document.body.classList.contains('is-cinema') }));
  ok(`[${vp.name}] presentazione saltata`, after.mode === 'seat' && !after.active && !after.cine, JSON.stringify(after));
  // pass del tifoso
  await click(page, '#x-pass'); await page.waitForTimeout(300);
  await page.fill('#p-name', 'Prova Azzurra');
  await page.evaluate(() => document.querySelector('#passpop').requestSubmit());
  await page.waitForFunction(() => !document.querySelector('#p-img').hidden && document.querySelector('#p-img').naturalWidth === 1080, null, { timeout: 20000 }).catch(() => {});
  ok(`[${vp.name}] pass creato`, await page.evaluate(() => document.querySelector('#p-img').naturalHeight === 1350));
  await page.screenshot({ path: join(out, `${vp.name}-06-pass.png`) });
  if (vp.name === 'desktop') {
    const src = await page.evaluate(() => document.querySelector('#p-img').src);
    const b64 = await page.evaluate(async (s) => { const b = await (await fetch(s)).blob(); return new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(',')[1]); fr.readAsDataURL(b); }); }, src);
    (await import('node:fs')).writeFileSync(join(out, 'pass.png'), Buffer.from(b64, 'base64'));
  }
  ok(`[${vp.name}] nessun errore`, errors.length === 0, errors.slice(0, 5).join(' | '));
  await ctx.close();

  // link in arrivo: sfida ai rigori
  const s = await open(vp, '#sfida=4-3&da=Marco');
  ok(`[${vp.name}] invito alla sfida`, await s.page.evaluate(() => !document.querySelector('#invite').hidden && /Marco/.test(document.querySelector('#invite p').textContent)));
  await s.page.screenshot({ path: join(out, `${vp.name}-07-invito-sfida.png`) });
  await click(s.page, '#invite [data-act="go"]');
  ok(`[${vp.name}] sfida avviata`, await s.page.waitForFunction(() => window.__exp.mode === 'game', null, { timeout: 20000 }).then(() => true, () => false));
  await s.page.waitForTimeout(1500);
  await s.page.screenshot({ path: join(out, `${vp.name}-08-sfida.png`) });
  ok(`[${vp.name}] sfida senza errori`, s.errors.length === 0, s.errors.slice(0, 5).join(' | '));
  await s.ctx.close();

  // link in arrivo: formazione condivisa
  const f = await open(vp, '#xi=4231:32,22,13,31,17,99,68,8,11,7,20;p=1,12,4');
  const st = await f.page.evaluate(() => ({ inv: !document.querySelector('#invite').hidden, mod: window.__exp.lineup.state.mod, b: window.__exp.lineup.state.bench.length }));
  ok(`[${vp.name}] formazione dal link`, st.inv && st.mod === '4231' && st.b === 3, JSON.stringify(st));
  ok(`[${vp.name}] link senza errori`, f.errors.length === 0, f.errors.slice(0, 5).join(' | '));
  await f.ctx.close();
}
await browser.close();
server.close();
console.log(fails ? `\n${fails} controlli falliti` : '\nTutto ok');
process.exit(fails ? 1 : 0);
