// Verifica dell'etichetta che segue il giocatore e della modalità Sposta (trascinamento delle figurine)
// in sites/stadio-maradona. Desktop (mouse) e mobile (eventi touch).
//
// Uso: NODE_PATH=$(npm root -g) node scripts/check-move.mjs [--only=desktop|mobile] [--out=dir]
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const site = 'stadio-maradona';
const out = args.out || join(root, '.test-output', site, 'move');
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
// trascinamento con eventi pointer sintetici sull'area 3D (touch su mobile, mouse su desktop)
const dragOn = (page, from, to, type) => page.evaluate(({ from, to, type }) => {
  const el = document.querySelector('#hit');
  const ev = (t, x, y) => el.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: type, isPrimary: true, clientX: x, clientY: y, button: 0, buttons: t === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true }));
  ev('pointerdown', from.x, from.y);
  for (let i = 1; i <= 8; i++) ev('pointermove', from.x + (to.x - from.x) * i / 8, from.y + (to.y - from.y) * i / 8);
  ev('pointerup', to.x, to.y);
  return document.querySelector('#plabel').classList.contains('is-on');
}, { from, to, type });

for (const vp of VPS) {
  const ctx = await browser.newContext({ viewport: vp.viewport, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__exp && window.__exp.lineup, null, { timeout: 180000 });
  await page.waitForSelector('#pre', { state: 'detached', timeout: 180000 }).catch(() => {});
  const tag = `[${vp.name}]`;
  await click(page, '.nav__cta');
  await page.waitForFunction(() => window.__exp.mode === 'seat' || window.__exp.mode === 'orbit', null, { timeout: 120000 });
  await click(page, '#b-field');
  await page.waitForFunction(() => window.__exp.mode === 'seat' && window.__exp.camera.position.z > 10 && window.__exp.camera.position.y < 4, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  // la figurina più vicina a un quarto della larghezza, lontana dai due busti al centro
  const n = await page.evaluate(() => { const e = window.__exp; let best = null, bd = Infinity; for (const p of e.squad) { const c = e.cardXY(p.numero); const d = Math.abs(c.x - innerWidth * 0.25) + (Math.abs(c.wx) < 5 ? 9999 : 0); if (d < bd) { bd = d; best = p.numero; } } return best; });
  const p0 = await page.evaluate((n) => window.__exp.cardXY(n), n);
  // etichetta: al passaggio del mouse (desktop) o al tocco (mobile) compare sopra la figurina
  // su touch il tocco apre la scheda: l'etichetta si verifica col trascinamento più sotto
  if (!vp.isMobile) {
  await page.mouse.move(p0.x, p0.y);
  await page.waitForTimeout(900);
  const lab = await page.evaluate(() => { const el = document.querySelector('#plabel'); const r = el.querySelector('.plabel__in').getBoundingClientRect(); return { on: el.classList.contains('is-on'), last: el.querySelector('.plabel__last').textContent, num: el.querySelector('.plabel__num').textContent, font: getComputedStyle(el.querySelector('.plabel__last')).fontFamily, cx: r.left + r.width / 2, bottom: r.bottom, w: r.width }; });
  const top = await page.evaluate((n) => window.__exp.cardXY(n, 1.1), n);
  ok(`${tag} etichetta del giocatore`, lab.on && lab.num === String(n) && /beNapoli/.test(lab.font), JSON.stringify({ last: lab.last, num: lab.num, font: lab.font.split(',')[0] }));
  ok(`${tag} etichetta agganciata alla carta`, Math.abs(lab.cx - top.x) < Math.max(40, lab.w / 2) && Math.abs(lab.bottom - top.y) < 60, JSON.stringify({ lab: [Math.round(lab.cx), Math.round(lab.bottom)], card: [Math.round(top.x), Math.round(top.y)] }));
  await page.screenshot({ path: join(out, `${vp.name}-label.png`) });
  }
  // modalità Sposta: si trascina la figurina, la camera resta ferma
  await click(page, '#b-move');
  const moving = await page.evaluate(() => window.__exp.moving && !document.querySelector('#b-line').hidden);
  ok(`${tag} modalità Sposta attiva`, moving);
  const cam0 = await page.evaluate(() => window.__exp.camera.rotation.y);
  const from = await page.evaluate((n) => window.__exp.cardXY(n), n);
  const onAfter = await dragOn(page, from, { x: from.x + (vp.isMobile ? 90 : 220), y: from.y - 40 }, vp.isMobile ? 'touch' : 'mouse');
  await page.waitForTimeout(300);
  const p1 = await page.evaluate((n) => window.__exp.cardXY(n), n);
  const cam1 = await page.evaluate(() => window.__exp.camera.rotation.y);
  ok(`${tag} figurina spostata`, Math.hypot(p1.wx - p0.wx, p1.wz - p0.wz) > 0.8, JSON.stringify({ da: [p0.wx.toFixed(2), p0.wz.toFixed(2)], a: [p1.wx.toFixed(2), p1.wz.toFixed(2)] }));
  ok(`${tag} camera ferma durante il trascinamento`, Math.abs(cam1 - cam0) < 0.01);
  const lab2 = await page.evaluate(() => { const r = document.querySelector('#plabel .plabel__in').getBoundingClientRect(); return { cx: r.left + r.width / 2 }; });
  const top2 = await page.evaluate((n) => window.__exp.cardXY(n, 1.1), n);
  ok(`${tag} etichetta segue la figurina`, onAfter && Math.abs(lab2.cx - top2.x) < 60, JSON.stringify({ lab: Math.round(lab2.cx), card: Math.round(top2.x) }));
  await page.screenshot({ path: join(out, `${vp.name}-moved.png`) });
  await click(page, '#b-line');
  await page.waitForTimeout(2500);
  const p2 = await page.evaluate((n) => window.__exp.cardXY(n), n);
  ok(`${tag} "In fila" rimette a posto`, Math.hypot(p2.wx - p0.wx, p2.wz - p0.wz) < 0.05);
  await click(page, '#b-move');
  ok(`${tag} modalità Sposta chiusa`, !(await page.evaluate(() => window.__exp.moving)));
  // scheda del giocatore: si apre toccando la figurina, la camera vola davanti
  await page.waitForTimeout(600);
  const pc = await page.evaluate((n) => window.__exp.cardXY(n), n);
  await page.evaluate((p) => { const el = document.querySelector('#hit'); for (const t of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(t, { pointerId: 5, pointerType: 'touch', isPrimary: true, clientX: p.x, clientY: p.y, button: 0, bubbles: true })); }, pc);
  await page.waitForFunction(() => !document.querySelector('#sheet').hidden, null, { timeout: 20000 }).catch(() => {});
  await page.waitForFunction(() => window.__exp.mode === 'seat', null, { timeout: 120000 });
  await page.waitForTimeout(1800);
  const sh = await page.evaluate((n) => { const q = (s) => document.querySelector(s); const c = window.__exp.cardXY(n); return { open: !q('#sheet').hidden, last: q('#sh-last').textContent, born: q('#sh-born').textContent, naz: q('#sh-naz').textContent, kpi: q('#sh-kpi').children.length, kpiTxt: [...q('#sh-kpi').querySelectorAll('b')].map((b) => b.textContent).join(','), img: q('#sh-photo img').complete && q('#sh-photo img').naturalWidth > 0, cardX: Math.round(c.x), w: innerWidth, sheetLeft: Math.round(q('#sheet').getBoundingClientRect().left), sheetTop: Math.round(q('#sheet').getBoundingClientRect().top), cardY: Math.round(c.y) }; }, n);
  ok(`${tag} scheda aperta con dati ufficiali`, sh.open && sh.born.includes('anni') && sh.naz && sh.kpi === 4 && sh.img, JSON.stringify(sh));
  ok(`${tag} figurina visibile accanto alla scheda`, vp.isMobile ? sh.cardY < sh.sheetTop : sh.cardX > 0 && sh.cardX < sh.sheetLeft, JSON.stringify({ x: sh.cardX, y: sh.cardY, sheetLeft: sh.sheetLeft, sheetTop: sh.sheetTop }));
  await page.screenshot({ path: join(out, `${vp.name}-sheet.png`) });
  const before = sh.last;
  await click(page, '#sh-next');
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => document.querySelector('#sh-last').textContent);
  ok(`${tag} scheda: giocatore successivo`, after && after !== before, `${before} → ${after}`);
  await page.waitForFunction(() => window.__exp.mode === 'seat', null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(out, `${vp.name}-sheet-next.png`) });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  ok(`${tag} scheda chiusa con Esc`, await page.evaluate(() => document.querySelector('#sheet').hidden && window.__exp.mode === 'seat'));
  ok(`${tag} nessun errore`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}
await browser.close();
server.close();
console.log(fails ? `\n${fails} controlli falliti` : '\nTutto ok');
process.exit(fails ? 1 : 0);
