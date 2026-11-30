// Lighthouse (build di produzione) su mobile e desktop: LCP, CLS, TBT (proxy di INP in laboratorio),
// punteggi Performance / Accessibility / Best Practices / SEO.
// Uso: node coffee/scripts/lh.mjs --only=<slug> [--remote] [--url=...] [--form=mobile|desktop]
// Nota: il punteggio SEO è penalizzato di proposito dal meta robots "noindex" dei concept (audit is-crawlable).
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
const reg = JSON.parse(readFileSync(join(root, 'sites.json'), 'utf8'));
const all = [reg.portfolio, ...reg.sites];
let list = all.filter((s) => !args.only || s.slug === args.only);
if (!list.length && args.only) list = [{ slug: args.only, url: args.url }];
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const out = join(root, '..', '.test-output', 'coffee', 'lighthouse'); mkdirSync(out, { recursive: true });

const serve = (dir) => new Promise((r) => {
  const s = createServer((req, res) => {
    let f = join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { res.writeHead(404); return res.end(); }
    const d = readFileSync(f);
    // simula la cache/compressione di base di una CDN: niente gzip qui, quindi i valori sono prudenti
    res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream', 'Content-Length': d.length, 'Cache-Control': 'public, max-age=3600' }); res.end(d);
  });
  s.listen(0, '127.0.0.1', () => r(s));
});

const chrome = await chromeLauncher.launch({ chromePath: '/opt/pw-browsers/chromium', chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'] });
const rows = [];
for (const s of list) {
  let server = null, url;
  if (args.remote) url = (args.only && args.url) || s.url;
  else {
    const dir = join(root, 'apps', s.slug, 'out');
    if (!existsSync(dir)) { console.log('SKIP', s.slug); continue; }
    server = await serve(dir); url = `http://127.0.0.1:${server.address().port}/`;
  }
  for (const form of (args.form ? [args.form] : ['mobile', 'desktop'])) {
    const config = form === 'desktop'
      ? { extends: 'lighthouse:default', settings: { formFactor: 'desktop', screenEmulation: { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false }, throttling: { rttMs: 40, throughputKbps: 10240, cpuSlowdownMultiplier: 1 } } }
      : { extends: 'lighthouse:default' };
    // --block=<pattern> (separati da virgola): blocca URL durante la misura, es. --block='*/.netlify/scripts/hud*' per isolare il badge della piattaforma
    const blockedUrlPatterns = args.block ? String(args.block).split(',') : undefined;
    const res = await lighthouse(url, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'], blockedUrlPatterns }, config);
    const lhr = res.lhr; const a = lhr.audits; const c = lhr.categories;
    const row = {
      slug: s.slug, form, url,
      perf: Math.round(c.performance.score * 100), a11y: Math.round(c.accessibility.score * 100),
      bp: Math.round(c['best-practices'].score * 100), seo: Math.round(c.seo.score * 100),
      lcp: +(a['largest-contentful-paint'].numericValue / 1000).toFixed(2), cls: +a['cumulative-layout-shift'].numericValue.toFixed(3),
      tbt: Math.round(a['total-blocking-time'].numericValue), fcp: +(a['first-contentful-paint'].numericValue / 1000).toFixed(2),
      bytes: Math.round(a['total-byte-weight'].numericValue / 1024),
      a11yFails: Object.values(a).filter((x) => lhr.categories.accessibility.auditRefs.some((r) => r.id === x.id) && x.score === 0).map((x) => x.id),
    };
    if (args.block) row.blocked = args.block;
    rows.push(row);
    if (args.full) writeFileSync(join(out, `${s.slug}-${form}${args.remote ? '-remote' : ''}${args.block ? '-blocked' : ''}.lhr.json`), JSON.stringify(lhr));
    writeFileSync(join(out, `${s.slug}-${form}${args.remote ? '-remote' : ''}${args.block ? '-blocked' : ''}.json`), JSON.stringify(row, null, 2));
    console.log(`${s.slug.padEnd(12)} ${form.padEnd(7)} perf ${row.perf} a11y ${row.a11y} bp ${row.bp} seo ${row.seo} | LCP ${row.lcp}s CLS ${row.cls} TBT ${row.tbt}ms FCP ${row.fcp}s | ${row.bytes} KB iniziali${row.a11yFails.length ? ' | a11y ✗ ' + row.a11yFails.join(',') : ''}`);
  }
  server?.close();
}
await chrome.kill();
writeFileSync(join(out, `summary${args.only ? '-' + args.only : ''}${args.remote ? '-remote' : ''}${args.block ? '-blocked' : ''}.json`), JSON.stringify(rows, null, 2));
