// Misura di fluidità durante uno scroll reale (rotella), sito per sito.
// Registra: intervalli rAF (fps medio, % frame > 33 ms e > 50 ms), long task (>50 ms) e tempo dei seek video.
// Gira con Chromium headless + SwiftShader (GPU software): i valori assoluti sono pessimistici,
// servono per confrontare i siti tra loro e il prima/dopo di una correzione.
//
// Uso: NODE_PATH=$(npm root -g) node scripts/perf.mjs [--only=slug] [--remote] [--mobile] [--seconds=20]
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const reg = JSON.parse(readFileSync(join(root, 'sites.json'), 'utf8'));
const seconds = Number(args.seconds || 20);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };

let server, base;
if (!args.remote) {
  server = createServer((req, res) => {
    let f = join(root, 'sites', decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { res.writeHead(404); return res.end(); }
    const data = readFileSync(f); const type = MIME[extname(f)] || 'application/octet-stream';
    const range = req.headers.range;
    if (range) {
      const [s, e] = range.replace('bytes=', '').split('-'); const a = +s, b = e ? +e : data.length - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${data.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 });
      return res.end(data.subarray(a, b + 1));
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length, 'Accept-Ranges': 'bytes' }); res.end(data);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
}

const list = reg.sites.filter((s) => !args.only || s.slug === args.only);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const out = [];
for (const s of list) {
  const url = args.remote ? s.url : `${base}/${s.slug}/`;
  const vp = args.mobile ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1440, height: 900 };
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__perf = { frames: [], long: [], seeks: [] };
    const tick = (t) => { window.__perf.frames.push(t); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__perf.long.push(e.duration))).observe({ type: 'longtask', buffered: true }); } catch {}
    document.addEventListener('seeking', (e) => { e.target.__s = performance.now(); }, true);
    document.addEventListener('seeked', (e) => { if (e.target.__s) window.__perf.seeks.push(performance.now() - e.target.__s); }, true);
  });
  await page.goto(url, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(4000);
  const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  await page.evaluate(() => { window.__perf.frames = []; window.__perf.long = []; window.__perf.seeks = []; });
  await page.mouse.move(vp.width / 2, vp.height / 2);
  // rotella a ritmo costante: copre tutta la pagina in `seconds` secondi
  const steps = seconds * 20; const dy = Math.max(40, Math.round(H / steps));
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy); await page.waitForTimeout(50); }
  await page.waitForTimeout(800);
  const r = await page.evaluate(() => {
    const f = window.__perf.frames; const d = []; for (let i = 1; i < f.length; i++) d.push(f[i] - f[i - 1]);
    const tot = f.length > 1 ? f[f.length - 1] - f[0] : 1;
    const p = (q) => { const a = [...d].sort((x, y) => x - y); return a.length ? a[Math.floor(a.length * q)] : 0; };
    const seeks = window.__perf.seeks;
    return {
      fps: +(d.length / (tot / 1000)).toFixed(1),
      p50: +p(0.5).toFixed(1), p95: +p(0.95).toFixed(1),
      over33: +(100 * d.filter((x) => x > 33.4).length / Math.max(1, d.length)).toFixed(1),
      over50: +(100 * d.filter((x) => x > 50).length / Math.max(1, d.length)).toFixed(1),
      longTasks: window.__perf.long.length, longMs: Math.round(window.__perf.long.reduce((a, b) => a + b, 0)),
      seeks: seeks.length, seekAvg: seeks.length ? +(seeks.reduce((a, b) => a + b, 0) / seeks.length).toFixed(1) : 0,
      dpr: devicePixelRatio,
    };
  });
  r.slug = s.slug;
  out.push(r);
  console.log(`${s.slug.padEnd(18)} fps ${String(r.fps).padStart(5)}  p95 ${String(r.p95).padStart(6)}ms  >33ms ${String(r.over33).padStart(5)}%  >50ms ${String(r.over50).padStart(5)}%  longTask ${String(r.longTasks).padStart(3)} (${r.longMs}ms)  seek ${r.seeks}x ${r.seekAvg}ms`);
  await ctx.close();
}
await browser.close();
if (server) server.close();
const dir = join(root, '.test-output'); mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, `perf-${args.mobile ? 'mobile' : 'desktop'}${args.tag ? '-' + args.tag : ''}.json`), JSON.stringify(out, null, 2));
