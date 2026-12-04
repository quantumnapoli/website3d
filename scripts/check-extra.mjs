// Verifica dei 15 miglioramenti della rosa in sites/stadio-maradona: busti caricati su richiesta, ricerca, filtro
// per reparto, posizione in rosa, confronto, figurina condivisibile, link alla scheda, posizioni nel link,
// collisioni, piroetta, swipe, rigore dalla scheda, guida al primo accesso, fuoco della scheda. Desktop e mobile.
//
// Uso: NODE_PATH=$(npm root -g) node scripts/check-extra.mjs [--only=desktop|mobile] [--out=dir]
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const site = 'stadio-maradona';
const out = args.out || join(root, '.test-output', site, 'extra');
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
const base = `http://127.0.0.1:${server.address().port}/${site}/?lite&ouv=0`;
const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
let fails = 0;
const ok = (name, pass, info = '') => { if (!pass) fails++; console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); };
const VPS = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
].filter((v) => !args.only || v.name === args.only);
const browser = await chromium.launch({ args: gl });
const click = (page, sel) => page.evaluate((s) => document.querySelector(s).click(), sel);
const tapHit = (page, p, id = 5) => page.evaluate(({ p, id }) => { const el = document.querySelector('#hit'); for (const t of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', isPrimary: true, clientX: p.x, clientY: p.y, button: 0, bubbles: true })); }, { p, id });
async function open(vp, hash = '') {
  const ctx = await browser.newContext({ viewport: vp.viewport, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [], glb = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { if (r.url().endsWith('.glb')) glb.push(r.url()); });
  await page.goto(base + hash, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__exp && window.__exp.lineup, null, { timeout: 180000 });
  await page.waitForSelector('#pre', { state: 'detached', timeout: 180000 }).catch(() => {});
  return { ctx, page, errors, glb };
}
const seat = (page) => page.waitForFunction(() => window.__exp.mode === 'seat', null, { timeout: 120000 });

for (const vp of VPS) {
  const tag = `[${vp.name}]`;
  const { ctx, page, errors, glb } = await open(vp);
  // 1. busti su richiesta: nessun GLB prima di entrare nello stadio
  ok(`${tag} busti non scaricati all'apertura`, glb.length === 0, `${glb.length} GLB`);
  await click(page, '.nav__cta');
  await page.waitForFunction(() => window.__exp.mode === 'seat' || window.__exp.mode === 'orbit', null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  ok(`${tag} busti scaricati entrando nello stadio`, glb.length === 2, `${glb.length} GLB`);
  // 15. guida al primo accesso
  await page.waitForTimeout(3200);
  const coach = await page.evaluate(() => ({ on: !document.querySelector('#coach').hidden, t: document.querySelector('#coach-t').textContent }));
  ok(`${tag} guida al primo accesso`, coach.on && /figurina/.test(coach.t), coach.t.slice(0, 60));
  await page.screenshot({ path: join(out, `${vp.name}-coach.png`) });
  await click(page, '#coach-ok');
  await click(page, '#b-field');
  await page.waitForFunction(() => window.__exp.mode === 'seat' && window.__exp.camera.position.z > 10 && window.__exp.camera.position.y < 4, null, { timeout: 120000 });
  await page.waitForTimeout(1200);
  // 5-6. ricerca e filtro di reparto
  if (vp.isMobile) await click(page, '#b-find'); else { await page.keyboard.press('/'); }
  await page.waitForTimeout(300);
  const findOpen = await page.evaluate(() => !document.querySelector('#findpop').hidden && document.activeElement.id === 'f-q');
  ok(`${tag} ricerca aperta${vp.isMobile ? '' : ' col tasto /'}`, findOpen);
  await page.evaluate(() => document.querySelector('#f-dep [data-dep="CEN"]').click());
  await page.waitForTimeout(1200);
  const filt = await page.evaluate(() => ({ cen: window.__exp.cardU(68).f, dif: window.__exp.cardU(22).f, items: document.querySelectorAll('#f-list button').length }));
  ok(`${tag} filtro per reparto`, filt.cen > 0.95 && filt.dif < 0.05 && filt.items === 6, JSON.stringify(filt));
  await page.screenshot({ path: join(out, `${vp.name}-filter.png`) });
  await page.fill('#f-q', 'lobot');
  await page.waitForTimeout(200);
  const one = await page.evaluate(() => [...document.querySelectorAll('#f-list button')].map((b) => b.dataset.n));
  ok(`${tag} ricerca per nome`, one.length === 1 && one[0] === '68', JSON.stringify(one));
  if (vp.isMobile) await click(page, '#f-list button'); else await page.keyboard.press('Enter');
  await page.waitForFunction(() => !document.querySelector('#sheet').hidden, null, { timeout: 20000 }).catch(() => {});
  await seat(page);
  await page.waitForTimeout(1500);
  // 7. posizione in rosa e 14. fuoco nella scheda, 4. link
  const sh = await page.evaluate(() => ({ last: document.querySelector('#sh-last').textContent, rank: [...document.querySelectorAll('#sh-kpi i, #sh-more em')].map((e) => e.textContent), bars: document.querySelectorAll('#sh-more > div').length, focus: document.activeElement.id, hash: location.hash, live: document.querySelector('#sh-live').textContent }));
  ok(`${tag} scheda dalla ricerca`, sh.last === 'Lobotka', sh.last);
  ok(`${tag} posizione in rosa`, sh.rank.length > 0 && sh.bars > 3, JSON.stringify(sh.rank.slice(0, 4)));
  ok(`${tag} fuoco e annuncio nella scheda`, sh.focus === 'sh-close' && /Lobotka/.test(sh.live), `${sh.focus} · ${sh.live}`);
  ok(`${tag} link della scheda nell'indirizzo`, /g=68/.test(sh.hash), sh.hash);
  // filtro tolto prima del confronto
  await page.evaluate(() => { document.querySelector('#b-find').click(); document.querySelector('#f-dep [data-dep=""]').click(); document.querySelector('#b-find').click(); });
  // 8. confronto
  await page.selectOption('#sh-cmp', '8');
  await page.waitForTimeout(200);
  const vs = await page.evaluate(() => ({ on: !document.querySelector('#sh-vs').hidden, rows: document.querySelectorAll('#sh-vs tbody tr').length, head: [...document.querySelectorAll('#sh-vs th')].map((t) => t.textContent).join('|'), kpiHidden: document.querySelector('#sh-kpi').hidden }));
  ok(`${tag} confronto tra compagni di reparto`, vs.on && vs.rows >= 8 && vs.kpiHidden && /Lobotka\|McTominay/.test(vs.head), JSON.stringify(vs));
  await page.screenshot({ path: join(out, `${vp.name}-compare.png`) });
  await page.selectOption('#sh-cmp', '');
  // 9. figurina da condividere (su desktop scarica il PNG)
  if (!vp.isMobile) {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }).catch(() => null), click(page, '#sh-card')]);
    let size = 0;
    if (dl) { const f = join(out, `figurina-${vp.name}.png`); await dl.saveAs(f); size = statSync(f).size; }
    ok(`${tag} figurina da condividere`, size > 200000, `${Math.round(size / 1024)} kB`);
  }
  // 11. piroetta della carta aprendo un altro giocatore
  await click(page, '#sh-next');
  await page.waitForFunction(() => window.__exp.cardU(99).spin > 0.2, null, { timeout: 8000 }).catch(() => {});
  const spin = await page.evaluate(() => window.__exp.cardU(99).spin);
  ok(`${tag} la carta gira all'apertura`, spin > 0.2, spin.toFixed(2));
  await seat(page);
  // 12. swipe sulla scheda (mobile)
  if (vp.isMobile) {
    const before = await page.evaluate(() => document.querySelector('#sh-last').textContent);
    await page.evaluate(() => { const el = document.querySelector('#sheet .sheet__art'); const r = el.getBoundingClientRect(); const ev = (t, x) => el.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'touch', isPrimary: true, clientX: x, clientY: r.top + 40, bubbles: true })); ev('pointerdown', r.right - 40); ev('pointerup', r.left + 40); });
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => document.querySelector('#sh-last').textContent);
    ok(`${tag} swipe per il giocatore successivo`, after !== before, `${before} → ${after}`);
    await seat(page);
    await page.evaluate(() => { const el = document.querySelector('#sheet .sheet__art'); const r = el.getBoundingClientRect(); const ev = (t, y) => el.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'touch', isPrimary: true, clientX: r.left + 100, clientY: y, bubbles: true })); ev('pointerdown', r.top + 10); ev('pointerup', r.top + 120); });
    await page.waitForTimeout(300);
    ok(`${tag} swipe giù chiude la scheda`, await page.evaluate(() => document.querySelector('#sheet').hidden));
    await page.evaluate(() => document.querySelector('#f-list button') ? null : null);
    await click(page, '#b-find'); await page.fill('#f-q', '19'); await page.waitForTimeout(200); await click(page, '#f-list button');
    await seat(page); await page.waitForTimeout(800);
  }
  // 10. rigore dalla scheda: il giocatore scelto calcia per primo
  const who = await page.evaluate(() => document.querySelector('#sh-last').textContent);
  await click(page, '#sh-kick');
  await page.waitForFunction(() => window.__exp.mode === 'game', null, { timeout: 30000 });
  await page.waitForTimeout(2500);
  const pk = await page.evaluate(() => document.querySelector('#pk-who').textContent + ' ' + document.querySelector('#pk-hint').textContent);
  ok(`${tag} rigore con il giocatore della scheda`, pk.includes(who), `${who} · ${pk.slice(0, 70)}`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  ok(`${tag} nessun errore`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // 4. link diretto alla scheda e 2. posizioni nel link (in una pagina nuova)
  const b = await open(vp, '#g=22&pos=31:4.0:6.0');
  const restored = await b.page.evaluate(() => window.__exp.cardXY(31));
  ok(`${tag} posizioni ripristinate dal link`, Math.abs(restored.wx - 4) < 0.01 && Math.abs(restored.wz - 6) < 0.01, `${restored.wx},${restored.wz}`);
  await b.page.waitForFunction(() => !document.querySelector('#sheet').hidden, null, { timeout: 120000 }).catch(() => {});
  const g = await b.page.evaluate(() => ({ open: !document.querySelector('#sheet').hidden, last: document.querySelector('#sh-last').textContent }));
  ok(`${tag} scheda aperta dal link #g=22`, g.open && g.last === 'Di Lorenzo', JSON.stringify(g));
  await seat(b.page); await b.page.waitForTimeout(1500);
  await b.page.screenshot({ path: join(out, `${vp.name}-link.png`) });
  // 3. collisioni: si trascina la 37 sopra la 35 vicina, la 35 si sposta
  await b.page.keyboard.press('Escape').catch(() => {});
  await click(b.page, '#sh-close');
  await click(b.page, '#b-move');
  const p35 = await b.page.evaluate(() => window.__exp.cardXY(35));
  const p37 = await b.page.evaluate(() => window.__exp.cardXY(37));
  await b.page.evaluate(({ a, c }) => { const el = document.querySelector('#hit'); const ev = (t, x, y) => el.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, button: 0, buttons: t === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true })); ev('pointerdown', a.x, a.y); for (let i = 1; i <= 10; i++) ev('pointermove', a.x + (c.x - a.x) * i / 10, a.y + (c.y - a.y) * i / 10); ev('pointerup', c.x, c.y); }, { a: p37, c: p35 });
  await b.page.waitForTimeout(400);
  const q35 = await b.page.evaluate(() => window.__exp.cardXY(35)), q37 = await b.page.evaluate(() => window.__exp.cardXY(37));
  const dist = Math.hypot(q35.wx - q37.wx, q35.wz - q37.wz);
  ok(`${tag} figurine senza compenetrazione`, dist > 0.85 && Math.hypot(q35.wx - p35.wx, q35.wz - p35.wz) > 0.2, `distanza ${dist.toFixed(2)}`);
  const h = await b.page.evaluate(() => location.hash);
  ok(`${tag} posizioni salvate nel link`, /pos=[^&]*37:/.test(h), h);
  // pass del tifoso con lo schieramento: immagine con il prato e link con le posizioni
  await click(b.page, '#b-move');
  await b.page.evaluate(() => { window.__copied = ''; try { navigator.clipboard.writeText = async (t) => { window.__copied = t; }; } catch { /* sola lettura */ } });
  await click(b.page, '#x-pass');
  await b.page.fill('#p-name', 'Test');
  await b.page.evaluate(() => document.querySelector('#passpop').requestSubmit());
  await b.page.waitForFunction(() => !document.querySelector('#p-actions').hidden, null, { timeout: 30000 });
  if (!vp.isMobile) {
    const [dl] = await Promise.all([b.page.waitForEvent('download', { timeout: 30000 }).catch(() => null), click(b.page, '#p-down')]);
    if (dl) await dl.saveAs(join(out, `pass-${vp.name}.png`));
    ok(`${tag} pass con lo schieramento scaricato`, !!dl);
    await click(b.page, '#p-share');
    await b.page.waitForTimeout(400);
    const link = await b.page.evaluate(() => window.__copied);
    ok(`${tag} link del pass con le posizioni`, /xi=.*&pos=.*31:4\.0:6\.0/.test(link) && /37:/.test(link), link.replace(/^.*#/, '#'));
  }
  ok(`${tag} nessun errore (link)`, b.errors.length === 0, b.errors.slice(0, 3).join(' | '));
  await b.ctx.close();
}
await browser.close();
server.close();
console.log(fails ? `\n${fails} controlli falliti` : '\nTutto ok');
process.exit(fails ? 1 : 0);
