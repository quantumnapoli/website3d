// Strumento di verifica della collezione Vol. 03 (shared/engine/vol3): screenshot di regia, controlli
// funzionali e misure di prestazione. Serve i file da sites/ su una porta locale libera.
//
//   NODE_PATH=$(npm root -g) node scripts/vol3.mjs shots --site=<slug> [--vp=desktop,mobile] [--points=beats|0,0.1,0.5]
//        [--wait=1200] [--query="scale=0.6&q=high"] [--eval="js prima degli scatti"] [--out=dir] [--landscape] [--hw]
//   NODE_PATH=$(npm root -g) node scripts/vol3.mjs check --site=<slug> [--actions=scripts/actions/<slug>.mjs]
//   NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf  --site=<slug> [--mobile] [--seconds=14] [--query=...] [--hw]
//
// shots: porta la timeline a progressi precisi (window.__exp.seek) e salva un PNG per punto.
//        --hw nasconde il nome del renderer: un sito che riconosce la GPU software e alleggerisce la scena
//        viene fotografato con il profilo pieno, quello che vedrà chi ha una GPU vera (serve per la regia, non per le misure).
// check: errori console/HTTP su desktop e mobile, reversibilità dello scroll, reduced-motion, fallback senza WebGL,
//        perdita e ripristino del contesto WebGL, azioni del sito (file che esporta async (page, shot, ok) => {}).
// perf:  scroll reale con la rotella; fps, percentili del tempo di frame, long task, LCP, CLS, INP di un click.
//        Chromium headless usa una GPU software (SwiftShader): i valori assoluti sono molto pessimistici.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(import.meta.dirname, '..');
const [cmd, ...rest] = process.argv.slice(2);
const args = Object.fromEntries(rest.map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
const site = args.site;
if (!cmd || !site) { console.log('uso: vol3.mjs <shots|check|perf> --site=<slug>'); process.exit(2); }

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.glsl': 'text/plain', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const server = createServer((req, res) => {
  let f = join(root, 'sites', decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/${site}/`;
const urlFor = (q) => base + (q ? `?${q}` : '');
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
// maschera WEBGL_debug_renderer_info: il sito non può sapere che il renderer è software
const HIDE_RENDERER = () => {
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue;
    const get = C.prototype.getExtension;
    C.prototype.getExtension = function (name) { return name === 'WEBGL_debug_renderer_info' ? null : get.call(this, name); };
  }
};
const VP = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  landscape: { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
};

async function open(browser, { vp = 'desktop', query = '', extra = {}, init = null } = {}) {
  const ctx = await browser.newContext({ deviceScaleFactor: 1, ...VP[vp], ...extra });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 400)}`); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`http ${r.status()} ${r.url()}`); });
  for (const f of [].concat(init || [])) await page.addInitScript(f);
  const t0 = Date.now();
  await page.goto(urlFor(query), { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => window.__exp && window.__exp.ready, null, { timeout: 180000 });
  await page.evaluate(() => window.__exp.ready);
  return { ctx, page, errors, loadMs: Date.now() - t0 };
}

let exit = 0;

if (cmd === 'shots') {
  const out = args.out || join(root, '.test-output', site, 'shots');
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: GL });
  const vps = String(args.vp || 'desktop,mobile').split(',');
  let nErr = 0;
  for (const vp of vps) {
    const { ctx, page, errors, loadMs } = await open(browser, { vp, query: args.query ?? 'scale=1', init: args.hw ? HIDE_RENDERER : null });
    console.log(`[${vp}] pronto in ${loadMs} ms`);
    if (args.eval) await page.evaluate(args.eval);
    let points;
    if (!args.points || args.points === 'beats') {
      points = await page.evaluate(() => window.__exp.timeline.beats.map((b) => ({ p: (b.start + b.end) / 2, id: b.id })));
    } else {
      points = String(args.points).split(',').map((v) => ({ p: parseFloat(v), id: 'p' }));
    }
    let i = 0;
    for (const pt of points) {
      await page.evaluate((p) => window.__exp.seek(p), pt.p);
      await page.waitForTimeout(Number(args.wait || 1200));
      // con la GPU software un frame può durare secondi: si aspettano tre frame completi dopo il seek
      await page.evaluate(() => new Promise((r) => { let n = 0; const f = () => (++n >= 3 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }));
      const name = `${vp}-${String(i).padStart(2, '0')}-${pt.id}-${pt.p.toFixed(3)}`;
      await page.screenshot({ path: join(out, `${name}.png`) });
      console.log(name);
      i++;
    }
    errors.forEach((e) => console.log('  ', e));
    nErr += errors.length;
    await ctx.close();
  }
  await browser.close();
  console.log(nErr ? `${nErr} errori` : 'nessun errore');
  exit = nErr ? 1 : 0;
}

if (cmd === 'check') {
  const out = args.out || join(root, '.test-output', site, 'check');
  mkdirSync(out, { recursive: true });
  const results = [];
  const ok = (name, pass, info = '') => { results.push({ name, pass }); console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); };
  let browser = await chromium.launch({ args: GL });
  {
    const { ctx, page, errors, loadMs } = await open(browser, { vp: 'desktop', query: 'scale=0.5' });
    ok('desktop: carica', true, `${loadMs} ms`);
    const meta = await page.evaluate(() => ({
      title: document.title, desc: !!document.querySelector('meta[name=description]'), og: !!document.querySelector('meta[property="og:image"]'),
      icon: !!document.querySelector('link[rel~=icon]'), lang: document.documentElement.lang, h1: document.querySelectorAll('h1').length,
      beats: window.__exp.timeline.beats.length, note: !!document.querySelector('.concept-note'),
      triggers: window.ScrollTrigger ? window.ScrollTrigger.getAll().length : 0,
    }));
    ok('metadati (title, description, og:image, icona, lang, un solo h1, nota concept)', !!meta.title && meta.desc && meta.og && meta.icon && !!meta.lang && meta.h1 === 1 && meta.note, JSON.stringify(meta));
    // reversibilità: stesso p → stessa camera, anche dopo essere andati avanti e tornati indietro
    const cam = (p) => page.evaluate(async (p) => { window.__exp.seek(p); await new Promise((r) => setTimeout(r, 400)); const c = window.__exp.stage.camera; return [...c.position.toArray(), ...c.quaternion.toArray()]; }, p);
    const a = await cam(0.37); await cam(0.85); await cam(0.1); const b = await cam(0.37);
    const d = Math.hypot(...a.map((v, i) => v - b[i]));
    ok('scroll reversibile (camera)', d < 0.08, `scarto ${d.toFixed(4)}`);
    // scroll reale con la rotella in avanti e indietro
    await page.evaluate(() => window.__exp.seek(0));
    await page.mouse.move(700, 450);
    for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 500); await page.waitForTimeout(60); }
    await page.waitForTimeout(700);
    const pf = await page.evaluate(() => window.__exp.timeline.p);
    for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, -500); await page.waitForTimeout(60); }
    await page.waitForTimeout(1200);
    const pb = await page.evaluate(() => window.__exp.timeline.p);
    ok('rotella avanti e indietro', pf > 0.01 && pb < pf * 0.5, `p ${pf.toFixed(3)} → ${pb.toFixed(3)}`);
    // perdita e ripristino del contesto
    await page.evaluate(() => window.__exp.seek(0.3));
    const lost = await page.evaluate(async () => {
      const st = window.__exp.stage; const gl = st.renderer.getContext(); const ext = gl.getExtension('WEBGL_lose_context');
      if (!ext) return { skip: true };
      ext.loseContext(); await new Promise((r) => setTimeout(r, 400));
      const during = st.lost;
      ext.restoreContext(); await new Promise((r) => setTimeout(r, 1500));
      return { during, after: st.lost };
    });
    await page.screenshot({ path: join(out, 'context-restored.png') });
    const glErr = errors.filter((e) => !/CONTEXT_LOST|context lost|WebGL: INVALID_OPERATION.*lost/i.test(e));
    ok('contesto WebGL perso e ripristinato', lost.skip || (lost.during === true && lost.after === false), JSON.stringify(lost));
    if (args.actions) {
      const mod = await import(pathToFileURL(resolve(args.actions)).href);
      let n = 0;
      await mod.default(page, async (name) => page.screenshot({ path: join(out, `${String(n++).padStart(2, '0')}-${name}.png`) }), ok);
    }
    const errs = errors.filter((e) => !/CONTEXT_LOST|context lost|lost context/i.test(e));
    ok('desktop: nessun errore', errs.length === 0 && glErr.length === errs.length, errs.slice(0, 4).join(' | '));
    await ctx.close();
  }
  for (const vp of ['mobile', 'landscape']) {
    const { ctx, page, errors } = await open(browser, { vp, query: 'scale=0.5' });
    for (const p of [0, 0.5, 1]) { await page.evaluate((p) => window.__exp.seek(p), p); await page.waitForTimeout(900); }
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await page.screenshot({ path: join(out, `${vp}-end.png`) });
    ok(`${vp}: nessun errore, nessuno scroll orizzontale`, errors.length === 0 && over <= 1, `overflow ${over}px ${errors.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await open(browser, { vp: 'mobile', query: 'scale=0.5', extra: { reducedMotion: 'reduce' } });
    await page.evaluate(() => window.__exp.seek(0.5));
    await page.waitForTimeout(900);
    await page.screenshot({ path: join(out, 'reduced-motion-mobile.png') });
    const rm = await page.evaluate(() => window.__exp.stage.motion);
    ok('prefers-reduced-motion', errors.length === 0 && rm < 1, `motion ${rm} ${errors.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  await browser.close();
  browser = await chromium.launch({ args: ['--disable-webgl', '--disable-webgl2', '--disable-3d-apis'] });
  {
    const { ctx, page, errors } = await open(browser, { vp: 'desktop' });
    await page.waitForTimeout(800);
    const fb = await page.evaluate(() => {
      const vis = (e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && parseFloat(s.opacity) > 0.5 && r.width > 0; };
      return {
        cls: document.documentElement.classList.contains('no-webgl'),
        texts: [...document.querySelectorAll('main h1, main h2, main p')].filter(vis).length,
        scrollable: document.documentElement.scrollHeight > innerHeight * 1.5,
      };
    });
    await page.screenshot({ path: join(out, 'no-webgl.png'), fullPage: false });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight * 0.5));
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(out, 'no-webgl-mid.png'), fullPage: false });
    ok('fallback senza WebGL leggibile', fb.cls && fb.texts > 6 && errors.length === 0, `${JSON.stringify(fb)} ${errors.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await browser.close();
  const fails = results.filter((r) => !r.pass).length;
  console.log(fails ? `${fails} controlli falliti` : 'tutti i controlli superati');
  exit = fails ? 1 : 0;
}

if (cmd === 'perf') {
  const browser = await chromium.launch({ args: GL });
  const vp = args.mobile ? 'mobile' : 'desktop';
  const seconds = Number(args.seconds || 14);
  const init = () => {
    window.__perf = { frames: [], long: [], lcp: 0, cls: 0, inp: 0 };
    const tick = (t) => { window.__perf.frames.push(t); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const obs = (type, fn, extra = {}) => { try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true, ...extra }); } catch (e) { /* non supportato */ } };
    obs('longtask', (e) => window.__perf.long.push({ t: e.startTime, d: e.duration }));
    obs('largest-contentful-paint', (e) => { window.__perf.lcp = e.startTime; });
    obs('layout-shift', (e) => { if (!e.hadRecentInput) window.__perf.cls += e.value; });
    obs('event', (e) => { if (e.interactionId) window.__perf.inp = Math.max(window.__perf.inp, e.duration); }, { durationThreshold: 16 });
  };
  const { ctx, page, errors, loadMs } = await open(browser, { vp, query: args.query ?? '', init: args.hw ? [init, HIDE_RENDERER] : init });
  await page.waitForTimeout(2500);
  const ready = await page.evaluate(() => ({ t: performance.now(), long: window.__perf.long.slice(), scale: window.__exp.stage.size.scale }));
  const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  await page.evaluate(() => { window.__perf.frames = []; window.__perf.long = []; });
  const size = VP[vp].viewport;
  await page.mouse.move(size.width / 2, size.height / 2);
  const steps = seconds * 20; const dy = Math.max(30, Math.round(H / steps));
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy); await page.waitForTimeout(50); }
  await page.waitForTimeout(600);
  // un'interazione reale per misurare l'INP (click sul primo controllo visibile, altrimenti al centro)
  const target = await page.evaluate(() => {
    const el = [...document.querySelectorAll('button, [role=button], a[href^="#"]')].find((e) => { const r = e.getBoundingClientRect(); return r.width > 8 && r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).pointerEvents !== 'none'; });
    if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, label: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30) };
  });
  await page.mouse.click(target ? target.x : size.width / 2, target ? target.y : size.height / 2);
  await page.waitForTimeout(900);
  const r = await page.evaluate(() => {
    const f = window.__perf.frames; const d = []; for (let i = 1; i < f.length; i++) d.push(f[i] - f[i - 1]);
    const tot = f.length > 1 ? f[f.length - 1] - f[0] : 1;
    const s = [...d].sort((x, y) => x - y); const q = (v) => (s.length ? s[Math.floor(s.length * v)] : 0);
    const st = window.__exp.stage;
    return {
      fps: +(d.length / (tot / 1000)).toFixed(1), p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), p99: +q(0.99).toFixed(1),
      over33: +(100 * d.filter((x) => x > 33.4).length / Math.max(1, d.length)).toFixed(1),
      longTasksScroll: window.__perf.long.length, longMsScroll: Math.round(window.__perf.long.reduce((a, b) => a + b.d, 0)),
      longMax: Math.round(Math.max(0, ...window.__perf.long.map((l) => l.d))),
      lcpMs: Math.round(window.__perf.lcp), cls: +window.__perf.cls.toFixed(4), inpMs: Math.round(window.__perf.inp),
      scaleEnd: st.size.scale, pixels: `${st.size.pw}x${st.size.ph}`, tier: window.__exp.quality.tier,
      calls: st.renderer.info.render.calls, triangles: st.renderer.info.render.triangles,
      programs: st.renderer.info.programs ? st.renderer.info.programs.length : 0,
      geometries: st.renderer.info.memory.geometries, textures: st.renderer.info.memory.textures,
      heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
    };
  });
  r.site = site; r.viewport = vp; r.loadMs = loadMs; r.scaleStart = ready.scale;
  r.longTasksLoad = ready.long.length; r.longMaxLoad = Math.round(Math.max(0, ...ready.long.map((l) => l.d)));
  r.inpTarget = target ? target.label : 'centro pagina'; r.errors = errors.length;
  const transfer = await page.evaluate(() => performance.getEntriesByType('resource').reduce((s, e) => s + (e.encodedBodySize || 0), 0));
  r.resourcesKB = Math.round(transfer / 1024);
  console.log(JSON.stringify(r, null, 2));
  errors.slice(0, 5).forEach((e) => console.log('  ', e));
  const dir = join(root, '.test-output', site); mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `perf-${vp}${args.hw ? '-hw' : ''}.json`), JSON.stringify(r, null, 2));
  await ctx.close();
  await browser.close();
}

server.close();
process.exit(exit);
