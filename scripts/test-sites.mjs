// Test automatico dei siti con Playwright (Chromium headless).
// Verifica: HTTP 200, nessun errore JS, WebGL attivo sul canvas #gl, GSAP + ScrollTrigger caricati,
// ScrollTrigger con trigger registrati, media che si caricano, scroll fino in fondo senza errori,
// screenshot desktop + mobile.
//
// Uso locale:   node scripts/test-sites.mjs            (serve sites/ su http://127.0.0.1:4173)
// Uso remoto:   node scripts/test-sites.mjs --remote   (usa gli URL di sites.json)
// Un solo sito: node scripts/test-sites.mjs --only=slug
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }

const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const registry = JSON.parse(readFileSync(join(root, 'sites.json'), 'utf8'));
const outDir = args.out || join(root, '.test-output', args.only || 'all');
mkdirSync(outDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

let server, base;
if (!args.remote) {
  server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let f = join(root, 'sites', p);
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { res.writeHead(404); return res.end('404'); }
    const data = readFileSync(f);
    const range = req.headers.range;
    const type = MIME[extname(f)] || 'application/octet-stream';
    if (range) {
      const [s, e] = range.replace('bytes=', '').split('-');
      const start = +s, end = e ? +e : data.length - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${data.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
      return res.end(data.subarray(start, end + 1));
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length, 'Accept-Ranges': 'bytes' });
    res.end(data);
  });
  await new Promise((r) => server.listen(Number(args.port) || 0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
}

const known = [{ slug: 'portfolio', url: registry.portfolio?.url, name: 'Portfolio' }, ...registry.sites];
if (args.only && !known.some((s) => s.slug === args.only)) known.push({ slug: args.only });
if (args.only && args.url) known.forEach((s) => { if (s.slug === args.only) s.url = args.url; });
const entries = known
  .filter((s) => !args.only || s.slug === args.only)
  .filter((s) => args.remote ? !!s.url : existsSync(join(root, 'sites', s.slug, 'index.html')));

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const results = [];

for (const s of entries) {
  const url = args.remote ? s.url : `${base}/${s.slug}/`;
  const r = { slug: s.slug, url, ok: true, errors: [], checks: {} };
  for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const failed = [];
    page.on('pageerror', (e) => r.errors.push(`[${vp.name}] pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon/i.test(m.text())) r.errors.push(`[${vp.name}] console: ${m.text()}`); });
    page.on('response', (res) => { if (res.status() >= 400 && !/favicon/.test(res.url())) failed.push(`${res.status()} ${res.url()}`); });
    let resp;
    try {
      resp = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    } catch (e) { r.errors.push(`[${vp.name}] goto: ${e.message}`); r.ok = false; await ctx.close(); continue; }
    r.checks[`${vp.name}_status`] = resp?.status();
    await page.waitForTimeout(2500);
    const info = await page.evaluate(() => {
      const c = document.querySelector('#gl');
      let webgl = false;
      if (c) { try { webgl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { webgl = false; } }
      return {
        hasCanvas: !!c,
        webgl,
        gsap: !!window.gsap,
        scrollTrigger: !!window.ScrollTrigger,
        triggers: window.ScrollTrigger ? window.ScrollTrigger.getAll().length : 0,
        videos: [...document.querySelectorAll('video')].map((v) => ({ src: v.currentSrc || v.querySelector('source')?.src, ready: v.readyState })),
        images: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').map((i) => i.src),
        docH: document.documentElement.scrollHeight,
        title: document.title,
        concept: !!document.querySelector('.concept-note') || location.pathname.includes('portfolio') || document.body.dataset.portfolio === 'true',
        noWebgl: document.body.hasAttribute('data-no-webgl'),
        noGsap: document.body.hasAttribute('data-no-gsap'),
      };
    });
    Object.assign(r.checks, Object.fromEntries(Object.entries(info).map(([k, v]) => [`${vp.name}_${k}`, v])));
    await page.screenshot({ path: join(outDir, `${s.slug}-${vp.name}-0.png`) });
    // scroll progressivo
    const steps = 8;
    for (let i = 1; i <= steps; i++) {
      await page.evaluate((f) => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * f), i / steps);
      await page.waitForTimeout(700);
      if (i === 3 || i === 6) await page.screenshot({ path: join(outDir, `${s.slug}-${vp.name}-${i}.png`) });
    }
    await page.screenshot({ path: join(outDir, `${s.slug}-${vp.name}-end.png`) });
    if (failed.length) r.errors.push(...failed.map((f) => `[${vp.name}] http ${f}`));
    if (resp?.status() !== 200) r.ok = false;
    // i siti senza WebGL lo dichiarano con <body data-no-webgl> (es. 3D solo da video CGI);
    // quelli senza scorrimento (una sola ripresa a durata fissa) con <body data-no-gsap>
    if (s.slug !== 'portfolio' && ((!info.noWebgl && (!info.hasCanvas || !info.webgl)) || (!info.noGsap && (!info.gsap || !info.scrollTrigger || info.triggers < 1)))) r.ok = false;
    if (info.images.length) r.errors.push(`[${vp.name}] immagini rotte: ${info.images.join(', ')}`);
    await ctx.close();
  }
  if (r.errors.length) r.ok = false;
  results.push(r);
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${s.slug}  ${url}`);
  r.errors.slice(0, 8).forEach((e) => console.log('   ', e));
}

await browser.close();
if (server) server.close();
writeFileSync(join(outDir, 'report.json'), JSON.stringify(results, null, 2));
const fails = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - fails}/${results.length} PASS — report: ${join(outDir, 'report.json')}`);
process.exit(fails ? 1 : 0);
