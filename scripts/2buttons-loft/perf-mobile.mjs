// Misure di prestazione del loft su un profilo da telefono (390×844, tocco, livello "mid" come sui telefoni veri).
// Chromium headless con GPU software: i tempi di disegno NON sono quelli di un telefono. Si misurano quindi
//  - il lavoro JavaScript per frame (profilo CPU, senza la GPU),
//  - il carico dato alla GPU (draw call, triangoli, passate di render per frame),
//  - il caricamento con rete 4G e CPU rallentata 4× (byte, richieste, tempo al cancello, LCP, CLS, long task),
//  - memoria e risorse GPU dopo un uso prolungato (leak).
// Servono per confrontare il prima e il dopo di una correzione.
//
// Uso: node scripts/2buttons-loft/perf-mobile.mjs [--base=http://host:porta | --dir=cartella] [--out=file.json] [--only=load,frame,gpu,soak,tap]
import { createRequire } from 'node:module';
import { writeFileSync, readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve, extname } from 'node:path';
import { gzipSync } from 'node:zlib';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
// senza --base si serve da soli la cartella del sito (o --dir), con gzip sui testi come fa l'hosting
let base = args.base, server;
if (!base) {
  const dir = resolve(args.dir || join(import.meta.dirname, '../../sites/2buttons-loft'));
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
  const zipped = new Map();
  server = createServer((req, res) => {
    let f = join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { res.writeHead(404); return res.end(); }
    const type = MIME[extname(f)] || 'application/octet-stream';
    let data = readFileSync(f);
    const range = req.headers.range;
    if (range) {
      const [s, e] = range.replace('bytes=', '').split('-'); const a = +s, b = e ? +e : data.length - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${data.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 });
      return res.end(data.subarray(a, b + 1));
    }
    const head = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
    if (/text|javascript|json|svg/.test(type)) { if (!zipped.has(f)) zipped.set(f, gzipSync(data)); data = zipped.get(f); head['Content-Encoding'] = 'gzip'; }
    head['Content-Length'] = data.length;
    res.writeHead(200, head); res.end(data);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
}
const only = args.only ? String(args.only).split(',') : ['load', 'frame', 'gpu', 'soak', 'tap'];
const Q = args.q || 'mid';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = { when: new Date().toISOString(), q: Q };

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const mkCtx = () => browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.625, userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 6a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36' });
const ready = (page, t = 240000) => page.waitForFunction(() => window.__loft && document.documentElement.classList.contains('is-ready'), null, { timeout: t });

/* ---------- 1. caricamento: rete 4G, CPU 4× ---------- */
if (only.includes('load')) {
  const ctx = await mkCtx(); const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (3 * 1024 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const res = new Map();
  cdp.on('Network.responseReceived', (e) => res.set(e.requestId, { url: e.response.url.replace(base, ''), type: e.type, bytes: 0 }));
  cdp.on('Network.loadingFinished', (e) => { const r = res.get(e.requestId); if (r) { r.bytes = e.encodedDataLength; r.t = e.timestamp; } });
  await page.addInitScript(() => {
    window.__vit = { lcp: 0, cls: 0, long: [], fcp: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__vit.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__vit.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__vit.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__vit.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
  });
  const t0 = Date.now();
  await page.goto(`${base}/?q=${Q}&nointro`, { waitUntil: 'commit' });
  await ready(page);
  const tReady = Date.now() - t0;
  const atReady = [...res.values()];
  const sum = (l) => l.reduce((a, r) => a + (r.bytes || 0), 0);
  const byType = {};
  for (const r of atReady) { const k = /\.(mp3|ogg|wav)/.test(r.url) ? 'audio' : /\.(mp4|webm)/.test(r.url) ? 'video' : /\.(webp|png|jpg|svg)/.test(r.url) ? 'img' : /\.woff2/.test(r.url) ? 'font' : /\.css/.test(r.url) ? 'css' : /\.m?js/.test(r.url) ? 'js' : 'altro'; (byType[k] ||= { n: 0, kb: 0 }); byType[k].n++; byType[k].kb += (r.bytes || 0) / 1024; }
  for (const k in byType) byType[k].kb = Math.round(byType[k].kb);
  const vit = await page.evaluate(() => window.__vit);
  out.load = {
    msToGate: tReady, fcp: Math.round(vit.fcp), lcp: Math.round(vit.lcp), cls: +vit.cls.toFixed(4),
    longTasks: vit.long.length, longTotalMs: vit.long.reduce((a, l) => a + l[1], 0), longMaxMs: Math.max(0, ...vit.long.map((l) => l[1])),
    requests: atReady.length, kb: Math.round(sum(atReady) / 1024), byType,
    top: atReady.sort((a, b) => b.bytes - a.bytes).slice(0, 12).map((r) => `${Math.round(r.bytes / 1024)} kB ${r.url}`),
  };
  console.log('LOAD', JSON.stringify(out.load, null, 1));
  await ctx.close();
}

/* ---------- pagina di lavoro per frame, soak e tocchi (niente rallentamenti artificiali) ---------- */
let ctx, page, cdp;
async function open() {
  ctx = await mkCtx(); page = await ctx.newPage(); cdp = await ctx.newCDPSession(page);
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(`${base}/?q=${Q}&nointro`);
  await ready(page);
  await page.evaluate(() => {
    window.gsap.ticker.lagSmoothing(0);
    // contatore dei frame e del lavoro dato alla GPU: le statistiche si azzerano una volta per frame
    const L = window.__loft, R = L.renderer;
    R.info.autoReset = false;
    window.__f = { n: 0, calls: 0, tris: 0, pts: 0, renders: 0 };
    const r0 = R.render.bind(R);
    R.render = (...a) => { window.__f.renders++; return r0(...a); };
    const tick = () => { const f = window.__f; f.n++; f.calls += R.info.render.calls; f.tris += R.info.render.triangles; f.pts += R.info.render.points; R.info.reset(); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await wait(1500);
}

async function profile(label, ms, before) {
  if (before) await before();
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
  await page.evaluate(() => { const f = window.__f; f.n = f.calls = f.tris = f.pts = f.renders = 0; });
  await cdp.send('Profiler.start');
  await wait(ms);
  const { profile: p } = await cdp.send('Profiler.stop');
  const f = await page.evaluate(() => ({ ...window.__f }));
  const self = new Map(); let js = 0, gc = 0, prog = 0, idle = 0;
  const dt = p.timeDeltas; const byId = new Map(p.nodes.map((n) => [n.id, n]));
  p.samples.forEach((id, i) => {
    const n = byId.get(id), d = (dt[i] || 0) / 1000, fn = n.callFrame.functionName;
    if (fn === '(idle)') idle += d; else if (fn === '(program)') prog += d; else if (fn === '(garbage collector)') gc += d;
    else { js += d; const k = `${fn || '(anon)'} ${n.callFrame.url.split('/').slice(-1)[0]}:${n.callFrame.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + d); }
  });
  const n = Math.max(1, f.n);
  const r = {
    frames: f.n, jsMsPerFrame: +(js / n).toFixed(2), gcMsPerFrame: +(gc / n).toFixed(2),
    calls: Math.round(f.calls / n), tris: Math.round(f.tris / n), renders: +(f.renders / n).toFixed(1),
    top: [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${(v / n).toFixed(2)} ms  ${k}`),
  };
  (out.frame ||= {})[label] = r;
  console.log('FRAME', label, JSON.stringify(r, null, 1));
  return r;
}
const go = (i, ms = 9000) => async () => { await page.evaluate((i) => window.__loft.go(i), i); await wait(ms); };

if (only.includes('frame')) {
  await open(); await wait(4000);
  await profile('insieme', 12000);
  await profile('volo→mente', 7000, async () => { await page.evaluate(() => window.__loft.go(1)); });
  await profile('mente', 10000, async () => { await wait(3000); });
  await profile('cosa-facciamo', 10000, go(2));
  await profile('strategia', 10000, go(3));
  await profile('metodo', 10000, go(4));
  await profile('portfolio', 10000, go(5));
  await profile('esperimenti', 10000, go(6));
  await profile('bar', 10000, go(7));
  await profile('cammina', 10000, async () => { await page.evaluate(() => { window.__loft.go(0); }); await wait(8000); await page.evaluate(() => window.__loft.setWalk(true)); await wait(3000); });
  await ctx.close();
}

/* ---------- 2b. indice del lavoro di disegno (GPU software, densità e qualità bloccate) ---------- */
// ms per frame col rasterizzatore software: NON è il tempo su un telefono, ma cresce con pixel, luci, passate e triangoli.
// "pieno" è ciò che riceve un telefono veloce; "regime lento" è dove arriva la scala di qualità su un telefono lento.
if (only.includes('gpu')) {
  for (const [label, zone] of [['insieme', 0], ['bar', 7], ['mente', 1]]) {
    await open();
    const st = await page.evaluate(async (zone) => {
      const L = window.__loft, R = L.renderer, fx = window.__exp.fx, out = {};
      const pin = (d) => { (R.__spr || (R.__spr = R.setPixelRatio.bind(R)))(d); R.setPixelRatio = () => {}; R.setSize(innerWidth, innerHeight, false); };
      const measure = async (n = 8, warm = 3) => {
        const gl = R.getContext(), px = new Uint8Array(4);
        for (let i = 0; i < warm; i++) await new Promise((r) => requestAnimationFrame(r));
        const f = window.__f; f.n = f.calls = f.tris = 0; const t0 = performance.now();
        for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r));
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return { ms: Math.round((performance.now() - t0) / n), calls: Math.round(f.calls / f.n), tris: Math.round(f.tris / f.n) };
      };
      fx.since = 1e15; out.start = { fx: fx.level, dpr: R.getPixelRatio(), lights: 0 };
      L.loft.root.parent.traverse((o) => { if (o.isLight && o.visible) out.start.lights++; });
      if (zone) { L.go(zone); await new Promise((r) => setTimeout(r, 9000)); }
      // pieno: tutto ciò che il sito accende su un telefono (qualunque sia il livello scelto all'avvio)
      window.__perfFull?.();
      pin(Math.min(1.6, out.start.dpr > 1.59 ? 1.6 : 1.6));
      out.pieno = await measure();
      // regime lento: la scala di qualità tutta scesa e densità minima
      window.__perfLean ? window.__perfLean() : (() => { if (L.lens.gtao) L.lens.gtao.enabled = false; L.lens.bloom.enabled = false; fx.frozenShadows = true; fx.level = 4; })();
      pin(1);
      out.lento = await measure();
      return out;
    }, zone);
    (out.gpu ||= {})[label] = st; console.log('GPU', label, JSON.stringify(st));
    await ctx.close();
  }
}

/* ---------- 3. uso prolungato: memoria e risorse ---------- */
if (only.includes('soak')) {
  await open(); await wait(3000);
  const snap = async (label) => {
    await cdp.send('HeapProfiler.collectGarbage');
    const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const g = await page.evaluate(() => { const R = window.__loft.renderer; return { geo: R.info.memory.geometries, tex: R.info.memory.textures, prog: R.info.programs.length, tweens: window.gsap.globalTimeline.getChildren(true, true, true).length }; });
    const r = { label, heapMB: +(m.JSHeapUsedSize / 1048576).toFixed(1), nodes: m.Nodes, listeners: m.JSEventListeners, ...g };
    (out.soak ||= []).push(r); console.log('SOAK', JSON.stringify(r));
  };
  await cdp.send('Performance.enable');
  await snap('inizio');
  for (let c = 1; c <= 4; c++) {
    for (let i = 1; i <= 7; i++) {
      await page.evaluate((i) => window.__loft.go(i), i); await wait(4500);
      if (i === 2) await page.evaluate(() => { const L = window.__loft; L.selectCat(L.state.cat + 1); });
      if (i === 5) await page.evaluate(() => window.__loft.showWork(window.__loft.state.work + 1));
      if (i === 6) await page.evaluate(() => window.__loft.showLab(window.__loft.state.lab + 1));
      if (i === 7) await page.evaluate(() => window.__loft.pickDrink((window.__loft.state.drink + 1) % 9));
      await wait(1500);
    }
    await page.evaluate(() => { document.querySelector('.js-menu')?.click(); }); await wait(700);
    await page.evaluate(() => { document.querySelector('.js-menu')?.click(); window.__loft.go(0); }); await wait(4000);
    await snap(`giro ${c}`);
  }
  await ctx.close();
}

/* ---------- 4. tocchi sull'interfaccia: tempo dei gestori (la parte JavaScript dell'INP), CPU 4× ---------- */
if (only.includes('tap')) {
  await open(); await wait(3000);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.evaluate(() => {
    window.__ev = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'pointerup' || e.name === 'click' || e.name === 'pointerdown') window.__ev.push({ n: e.name, proc: +(e.processingEnd - e.processingStart).toFixed(1), delay: +(e.processingStart - e.startTime).toFixed(1), dur: e.duration, tgt: e.target?.className?.toString().slice(0, 30) || '' }); }).observe({ type: 'event', durationThreshold: 16, buffered: false });
  });
  const tap = async (label, sel) => {
    const el = page.locator(sel).first();
    if (!(await el.count()) || !(await el.isVisible())) { console.log('TAP', label, 'non visibile'); return; }
    await page.evaluate(() => { window.__ev.length = 0; });
    // tocco alle coordinate dell'elemento: con il disegno software la pagina fa 1–2 frame al secondo e i controlli
    // di Playwright ("elemento fermo per due frame") andrebbero in timeout
    const box = await el.boundingBox();
    if (!box) { console.log('TAP', label, 'senza riquadro'); return; }
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await wait(2500);
    const ev = await page.evaluate(() => window.__ev.slice());
    const proc = ev.reduce((a, e) => a + e.proc, 0), delay = Math.max(0, ...ev.map((e) => e.delay));
    (out.tap ||= {})[label] = { gestoriMs: +proc.toFixed(1), attesaMs: delay, eventi: ev.length };
    console.log('TAP', label, JSON.stringify(out.tap[label]));
  };
  await tap('menu apri', '.js-menu');
  await tap('menu voce', '.menu [data-go="make"]');
  await wait(7000);
  await tap('scheda categoria', '.stop.is-on .js-cat >> nth=2');
  await tap('leggi', '.stop.is-on .js-more, .stop.is-on .cap__more');
  await tap('avanti', '.stop.is-on .js-next');
  await wait(7000);
  await tap('avanti 2', '.stop.is-on .js-next');
  await wait(7000);
  await tap('torna al loft', '.stop.is-on [data-go="intro"]');
  await ctx.close();
}

await browser.close();
server?.close();
if (args.out) writeFileSync(args.out, JSON.stringify(out, null, 1));
