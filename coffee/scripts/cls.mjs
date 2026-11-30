// Sonda di CLS: ripete il caricamento N volte e, se ci sono layout shift, stampa quali elementi si sono mossi.
// I layout shift intermittenti (dipendono dal tempismo tra primo paint, font e idratazione) si vedono solo con più giri.
// Uso: node coffee/scripts/cls.mjs --only=<slug> [--runs=6] [--mobile] [--local]   (default: sito pubblicato)
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium, devices;
try { ({ chromium, devices } = require('playwright')); } catch { ({ chromium, devices } = require('/opt/node22/lib/node_modules/playwright')); }
const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
if (!args.only) { console.error('uso: --only=<slug> [--runs=6] [--mobile] [--local]'); process.exit(2); }
const reg = JSON.parse(readFileSync(join(root, 'sites.json'), 'utf8'));
const site = args.only === 'portfolio' ? reg.portfolio : reg.sites.find((s) => s.slug === args.only);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
let server = null, url = site.url;
if (args.local) {
  const dir = join(root, 'apps', site.slug, 'out');
  server = await new Promise((r) => { const s = createServer((req, res) => { let f = join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { res.writeHead(404); return res.end(); } const d = readFileSync(f); res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' }); res.end(d); }); s.listen(0, '127.0.0.1', () => r(s)); });
  url = `http://127.0.0.1:${server.address().port}/`;
}
const runs = Number(args.runs || 6);
const browser = await chromium.launch();
let worst = 0;
for (let i = 0; i < runs; i++) {
  const ctx = await browser.newContext(args.mobile ? { ...devices['iPhone 13'] } : { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__ls = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__ls.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), s: (e.sources || []).map((s) => { const n = s.node; const r = (x) => x ? `${Math.round(x.x)},${Math.round(x.y)} ${Math.round(x.width)}×${Math.round(x.height)}` : '?'; return `${n ? n.nodeName + (n.id ? '#' + n.id : '') + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '') : '?'}  ${r(s.previousRect)} → ${r(s.currentRect)}`; }) }); }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => document.documentElement.dataset.intro === 'done', null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const ls = await page.evaluate(() => window.__ls);
  const total = ls.reduce((a, e) => a + e.v, 0); worst = Math.max(worst, total);
  console.log(`giro ${i + 1}/${runs}: CLS ${total.toFixed(4)}${total > 0.02 ? '  ←' : ''}`);
  for (const e of ls.filter((x) => x.v > 0.005)) { console.log(`   @${e.t} ms  +${e.v}`); e.s.slice(0, 6).forEach((x) => console.log(`      ${x}`)); }
  await ctx.close();
}
await browser.close(); server?.close();
console.log(`peggiore: ${worst.toFixed(4)} (limite del brief 0,1; obiettivo di questo progetto ≤ 0,02)`);
process.exit(worst > 0.1 ? 1 : 0);
