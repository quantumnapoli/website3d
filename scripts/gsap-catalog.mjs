// Catalogo degli effetti di docs/gsap: genera docs/gsap/_catalogo/effetti.js (dati del sito catalogo)
// e, con --posters, le anteprime JPEG in docs/gsap/_catalogo/posters/.
//
// Fonti dei dati:
//   - 000–050: tabella "Catalogo" di docs/gsap/README.md (serie MWG);
//   - 051+:    docs/gsap/<NNN_slug>/meta.json (092–112: effetti gratuiti MIT di GSAP Vault, codice originale);
//   - R001+:   docs/gsap/_catalogo/vault-riferimenti.json, schede di riferimento agli effetti a pagamento di
//              GSAP Vault (solo nome, descrizione in italiano, anteprima e link: nessun codice in repo).
//
// Uso:
//   node scripts/gsap-catalog.mjs                       # solo dati
//   NODE_PATH=$(npm root -g) node scripts/gsap-catalog.mjs --posters [051,052]   # dati + anteprime (tutte o solo quelle indicate)
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import http from 'node:http';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'docs/gsap');
const outDir = join(dir, '_catalogo');
mkdirSync(join(outDir, 'posters'), { recursive: true });

// --- nomi leggibili dagli slug ---
const SIGLE = { '3d': '3D', svg: 'SVG', '360': '360°', z: 'Z', ui: 'UI', ascii: 'ASCII' };
const nomeDaSlug = (s) => s.split('_').map((w) => SIGLE[w] || w[0].toUpperCase() + w.slice(1)).join(' ');

// --- serie MWG dalla tabella del README ---
const ATT = { scroll: 'scroll', pin: 'pin', scrub: 'scrub', mouse: 'mouse', hover: 'hover', drag: 'drag', wheel: 'wheel', observer: 'drag', loop: 'loop' };
const readme = readFileSync(join(dir, 'README.md'), 'utf8');
const effetti = [];
for (const riga of readme.split('\n')) {
  const m = riga.match(/^\|\s*(\d{3})\s*\|\s*([a-z0-9_]+)\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|/);
  if (!m) continue;
  const [, id, slug, cosa, att, plugin, mob] = m;
  if (+id > 50) continue; // dalla 051 i dati vengono dai meta.json
  const cartella = `${id}_${slug}`;
  if (!existsSync(join(dir, cartella))) continue;
  const attivazione = [...new Set(att.split(',').map((a) => ATT[a.trim()]).filter(Boolean))];
  const tecnica = ['gsap'];
  if (/scroll|pin|scrub/.test(att)) tecnica.push('scrolltrigger');
  if (plugin.trim() !== '—') tecnica.push(...plugin.split(',').map((p) => p.trim().toLowerCase().replace('plugin', '')));
  const ok = mob.includes('✅');
  effetti.push({
    id, slug, cartella,
    nome: nomeDaSlug(slug),
    titolo: cosa.trim(),
    descrizione: '',
    fonte: 'MWG',
    ref: '',
    attivazione,
    tecnica: [...new Set(tecnica)],
    mobile: ok ? 'ok' : 'adattato',
    note_mobile: mob.replace(/✅|⚠️/g, '').replace(/[()]/g, '').trim(),
  });
}

// --- demo nuove con meta.json ---
for (const cartella of readdirSync(dir).sort()) {
  const p = join(dir, cartella, 'meta.json');
  if (!/^\d{3}_/.test(cartella) || !existsSync(p)) continue;
  const m = JSON.parse(readFileSync(p, 'utf8'));
  const i = effetti.findIndex((e) => e.cartella === cartella);
  const voce = { cartella, descrizione: '', ref: '', note_mobile: '', ...m, id: cartella.slice(0, 3), slug: cartella.slice(4) };
  if (i >= 0) effetti[i] = { ...effetti[i], ...voce }; else effetti.push(voce);
}
effetti.sort((a, b) => a.id.localeCompare(b.id));
const pRif = join(outDir, 'vault-riferimenti.json');
const riferimenti = existsSync(pRif) ? JSON.parse(readFileSync(pRif, 'utf8')) : [];
for (const e of effetti) e.poster = existsSync(join(outDir, 'posters', `${e.cartella}.jpg`)) ? `_catalogo/posters/${e.cartella}.jpg` : '';

const scrivi = () => writeFileSync(join(outDir, 'effetti.js'),
  '// Generato da scripts/gsap-catalog.mjs: non modificare a mano.\nwindow.EFFETTI = ' + JSON.stringify([...effetti, ...riferimenti], null, 1) + ';\n');
scrivi();
console.log(`effetti.js: ${effetti.length} effetti con demo + ${riferimenti.length} riferimenti esterni`);

// --- anteprime ---
if (process.argv.includes('--posters')) {
  const solo = (process.argv[process.argv.indexOf('--posters') + 1] || '').split(',').filter((s) => /^\d{3}$/.test(s));
  const require = createRequire(import.meta.url);
  const { chromium } = require('playwright');
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
  const server = http.createServer((req, res) => {
    let f = join(dir, decodeURIComponent(req.url.split('?')[0]));
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' });
    res.end(readFileSync(f));
  }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}/`;
  // le demo MWG caricano le librerie da CDN: le serviamo dalle copie locali
  const VENDOR = { 'gsap.min.js': 1, 'ScrollTrigger.min.js': 1, 'Observer.min.js': 1, 'CustomEase.min.js': 1, 'InertiaPlugin.min.js': 1, 'lenis.min.js': 1 };
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  // le demo GSAP Vault (092–112) chiedono versioni precise (gsap 3.15, lenis 1.3): restano sul CDN
  let usaVendor = true;
  await ctx.route(/cdn\.jsdelivr\.net|unpkg\.com/, (route) => {
    const nome = route.request().url().split('/').pop();
    if (usaVendor && VENDOR[nome]) return route.fulfill({ path: join(dir, '_vendor', nome), contentType: 'text/javascript' });
    return route.continue();
  });
  for (const e of effetti) {
    if (solo.length && !solo.includes(e.id)) continue;
    usaVendor = e.fonte !== 'GSAP Vault';
    const page = await ctx.newPage();
    const errori = [];
    page.on('pageerror', (err) => errori.push(err.message));
    try {
      await page.goto(base + e.cartella + '/', { waitUntil: 'load', timeout: 60000 });
      const p = e.poster_shot || {};
      await page.waitForTimeout(p.wait ?? 1500);
      // un po' di vita: il puntatore attraversa lo schermo (molti effetti reagiscono al mouse)
      for (let k = 0; k <= 12; k++) await page.mouse.move(380 + k * 45, 330 + Math.sin(k / 2) * 90);
      // morphing al passaggio: il puntatore si ferma al centro della prima foto della pagina
      if (e.fonte === 'Morphing') {
        const r = await page.evaluate(() => {
          // la foto più grande visibile nello schermo
          let best = null, area = 0;
          for (const i of document.querySelectorAll('img')) {
            const b = i.getBoundingClientRect();
            const w = Math.min(b.right, innerWidth) - Math.max(b.left, 0), h = Math.min(b.bottom, innerHeight) - Math.max(b.top, 0);
            if (w > 0 && h > 0 && w * h > area) { area = w * h; best = { x: Math.max(b.left, 0) + w / 2, y: Math.max(b.top, 0) + h / 2 }; }
          }
          return best;
        });
        if (r) { await page.mouse.move(r.x - 120, r.y - 80); await page.mouse.move(r.x, r.y, { steps: 8 }); }
      }
      // effetti legati allo scroll: si scende fino a una frazione della pagina (default 45%), a colpi di rotellina
      // così anche Lenis e i pin di ScrollTrigger seguono come con un utente vero
      const aScroll = e.attivazione.some((a) => ['scroll', 'pin', 'scrub'].includes(a));
      const frazione = p.scrollFrac ?? (aScroll ? 0.45 : 0);
      if (frazione > 0) {
        const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
        const target = max * frazione;
        for (let y = 0, n = 0; y < target && n < 80; n++) {
          await page.mouse.wheel(0, 300);
          await page.waitForTimeout(40);
          y = await page.evaluate(() => scrollY);
        }
        await page.waitForTimeout(1600);
      } else if (e.attivazione.includes('wheel')) {
        for (let n = 0; n < 12; n++) { await page.mouse.wheel(0, 160); await page.mouse.move(500 + n * 25, 380 + n * 8); await page.waitForTimeout(50); }
        await page.waitForTimeout(250);
      }
      if (p.scroll) { await page.mouse.wheel(0, p.scroll); await page.waitForTimeout(1200); }
      const hold = p.hold ?? (e.attivazione.includes('hold') ? 1100 : 0);
      if (hold) { await page.mouse.move(640, 400); await page.mouse.down(); await page.waitForTimeout(hold); }
      await page.waitForTimeout(p.after ?? 600);
      await page.screenshot({ path: join(outDir, 'posters', `${e.cartella}.jpg`), type: 'jpeg', quality: 72 });
      if (hold) await page.mouse.up();
      console.log('poster', e.cartella, errori.length ? 'ERRORI: ' + errori.join(' | ').slice(0, 200) : 'ok');
    } catch (err) {
      console.log('poster', e.cartella, 'FALLITO', err.message.slice(0, 160));
    }
    await page.close();
  }
  await browser.close();
  server.close();
  // riscrive i dati con i percorsi delle anteprime appena create
  for (const e of effetti) e.poster = existsSync(join(outDir, 'posters', `${e.cartella}.jpg`)) ? `_catalogo/posters/${e.cartella}.jpg` : '';
  scrivi();
}
