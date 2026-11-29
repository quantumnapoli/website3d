// Test automatico dei siti Coffee Lab (export statico Next.js) con Playwright.
//
// Uso:  node coffee/scripts/test.mjs --only=<slug>             → serve apps/<slug>/out in locale
//       node coffee/scripts/test.mjs --only=<slug> --remote    → URL Netlify da coffee/sites.json
//       node coffee/scripts/test.mjs --remote                  → tutti (portfolio incluso)
//       --url=https://...  sovrascrive l'URL remoto  · --shots  screenshot di ogni <section> a 10/50/90%
//
// Verifica (desktop 1440×900 e mobile 390×844 touch):
//   HTTP 200 · nessun errore JS/console · nessuna risorsa ≥ 400 · <html lang> · meta robots noindex ·
//   meta description · un solo <h1> · ScrollTrigger attivo (window.__lab) con ≥ 3 trigger ·
//   almeno una sequenza (canvas data-sequence ready) il cui fotogramma CAMBIA con lo scroll ·
//   ≥ 6 sezioni (main > section o [data-section]) · footer .concept-note · CTA esterne verso il sito ufficiale ·
//   nessuno scroll orizzontale · immagini non rotte · tutto lo scroll percorribile.
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
const reg = JSON.parse(readFileSync(join(root, 'sites.json'), 'utf8'));
const outDir = join(root, '..', '.test-output', 'coffee', String(args.only || 'all') + (args.remote ? '-remote' : ''));
mkdirSync(outDir, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon', '.txt': 'text/plain', '.xml': 'application/xml' };

function serve(dir) {
  const s = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let f = join(dir, p);
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    else if (!existsSync(f) && existsSync(f + '.html')) f += '.html';
    if (!existsSync(f)) { res.writeHead(404); return res.end('404'); }
    const data = readFileSync(f); const type = MIME[extname(f)] || 'application/octet-stream';
    const range = req.headers.range;
    if (range) {
      const [a, b] = range.replace('bytes=', '').split('-'); const st = +a, en = b ? +b : data.length - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${st}-${en}/${data.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': en - st + 1 });
      return res.end(data.subarray(st, en + 1));
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length, 'Accept-Ranges': 'bytes' }); res.end(data);
  });
  return new Promise((r) => s.listen(0, '127.0.0.1', () => r(s)));
}

const all = [{ ...reg.portfolio, portfolio: true }, ...reg.sites];
let list = all.filter((s) => !args.only || s.slug === args.only);
if (!list.length && args.only) list = [{ slug: args.only, official: args.official || 'https://example.com', url: args.url }];

const browser = await chromium.launch();
const results = [];
for (const s of list) {
  let server = null, url;
  if (args.remote) url = (args.only && args.url) || s.url;
  else {
    const dir = join(root, 'apps', s.slug, 'out');
    if (!existsSync(join(dir, 'index.html'))) { console.log(`SKIP  ${s.slug} (manca apps/${s.slug}/out: esegui il build)`); continue; }
    server = await serve(dir); url = `http://127.0.0.1:${server.address().port}/`;
  }
  const r = { slug: s.slug, url, ok: true, errors: [], warn: [], checks: {} };
  for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const failed = [];
    page.on('pageerror', (e) => r.errors.push(`[${vp.name}] pageerror: ${e.message}`));
    const cons = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon/i.test(m.text())) cons.push(m.text().slice(0, 200)); });
    page.on('response', (res) => { if (res.status() >= 400 && !/favicon/.test(res.url())) failed.push(`${res.status()} ${res.url()}`); });
    // CLS misurato dall'inizio della navigazione fino alla fine di loading e ingresso (Layout Instability API)
    await page.addInitScript(() => {
      window.__cls = 0;
      try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch { /* browser senza supporto */ }
    });
    let resp;
    const navT0 = Date.now();
    try { resp = await page.goto(url, { waitUntil: 'load', timeout: 90000 }); }
    catch (e) { r.errors.push(`[${vp.name}] goto: ${e.message}`); r.ok = false; await ctx.close(); continue; }
    // loading: il kit imposta <html data-intro="loading|reveal|done">. Si attende la fine (max 15 s), poi 1,5 s di assestamento.
    const introAttr = await page.evaluate(() => document.documentElement.dataset.intro ?? null);
    let introDone = true;
    if (introAttr !== null) {
      try { await page.waitForFunction(() => document.documentElement.dataset.intro === 'done', null, { timeout: 15000 }); } catch { introDone = false; }
    }
    const loaderMs = Date.now() - navT0;
    await page.waitForTimeout(introAttr !== null ? 1500 : 3000);
    const cls = await page.evaluate(() => +(window.__cls || 0).toFixed(4));
    const pre = await page.evaluate(() => {
      const seqs = [...document.querySelectorAll('canvas[data-sequence]')];
      const sections = document.querySelectorAll('main > section, main > .pin-spacer > section, [data-section]');
      const links = [...document.querySelectorAll('a[href^="http"]')].map((a) => a.href);
      return {
        lang: document.documentElement.lang,
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.content || '',
        robots: document.querySelector('meta[name="robots"]')?.content || '',
        h1: document.querySelectorAll('h1').length,
        st: !!window.__lab?.ScrollTrigger,
        triggers: window.__lab?.ScrollTrigger?.getAll().length || 0,
        seq: seqs.map((c) => ({ state: c.dataset.sequence, frame: +c.dataset.frame, variant: c.dataset.variant })),
        sections: sections.length,
        concept: !!document.querySelector('.concept-note'),
        links,
        overflowX: document.documentElement.scrollWidth - innerWidth,
        innerW: innerWidth,
        docH: document.documentElement.scrollHeight,
      };
    });
    r.checks[vp.name] = { status: resp?.status(), ...pre, links: pre.links.length, loaderMs: introAttr !== null ? loaderMs : null, cls };
    await page.screenshot({ path: join(outDir, `${s.slug}-${vp.name}-0.png`) });
    // scroll progressivo: registra i fotogrammi delle sequenze
    const frames = new Set();
    const badgeHits = new Set();
    // zona del badge «Powered by Netlify» (#nl-badge-frame 201×64, right/bottom 0): nessun controllo fisso interattivo deve finirci sotto
    const badgeProbe = () => page.evaluate(() => {
      const hits = [];
      for (let x = innerWidth - 205; x < innerWidth - 2; x += 20) for (let y = innerHeight - 68; y < innerHeight - 2; y += 12) {
        for (const el of document.elementsFromPoint(x, y)) {
          if (el.id === 'nl-badge-frame') continue;
          const ia = el.closest('a,button,[role=button],input,select,summary');
          if (!ia) continue;
          let n = ia, fixed = false, pin = false;
          while (n && n !== document.body) {
            const cs = getComputedStyle(n), p = cs.position;
            if (p === 'fixed') { fixed = true; pin = !!n.parentElement?.classList.contains('pin-spacer'); break; }
            // sticky conta solo se agganciato in questo momento (altrimenti è contenuto che scorre)
            if (p === 'sticky' && Math.abs(n.getBoundingClientRect().top - (parseFloat(cs.top) || 0)) < 1.5) { fixed = true; break; }
            n = n.parentElement;
          }
          if (fixed) hits.push(`${pin ? '(pin) ' : ''}${ia.tagName.toLowerCase()}${ia.className ? '.' + String(ia.className).trim().split(/\s+/)[0] : ''} «${(ia.textContent || ia.getAttribute('aria-label') || '').trim().slice(0, 30)}»`);
        }
      }
      return [...new Set(hits)];
    });
    (await badgeProbe()).forEach((h) => badgeHits.add(h));
    const steps = 14;
    for (let i = 1; i <= steps; i++) {
      await page.evaluate((f) => { const y = (document.documentElement.scrollHeight - innerHeight) * f; window.__lab?.lenis ? window.__lab.lenis.scrollTo(y, { immediate: true }) : window.scrollTo(0, y); }, i / steps);
      await page.waitForTimeout(450);
      const fr = await page.evaluate(() => [...document.querySelectorAll('canvas[data-sequence]')].map((c) => c.dataset.frame).join(','));
      frames.add(fr);
      (await badgeProbe()).forEach((h) => badgeHits.add(h));
      if (i % 4 === 0) await page.screenshot({ path: join(outDir, `${s.slug}-${vp.name}-${i}.png`) });
    }
    const post = await page.evaluate(() => ({
      broken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').map((i) => i.src),
      overflowX: document.documentElement.scrollWidth - innerWidth,
      atEnd: Math.abs(scrollY + innerHeight - document.documentElement.scrollHeight) < 40,
    }));
    await page.screenshot({ path: join(outDir, `${s.slug}-${vp.name}-end.png`) });
    r.checks[vp.name].frameStates = frames.size;
    const E = (m) => r.errors.push(`[${vp.name}] ${m}`);
    if (resp?.status() !== 200) E(`status ${resp?.status()}`);
    if (!pre.lang) E('manca <html lang>');
    if (!/noindex/.test(pre.robots)) E('manca meta robots noindex');
    // loading: presente nell'HTML iniziale (si vede al primo paint), non vuoto, chiuso entro 15 s, senza blocchi residui
    if (introAttr === null) E('manca il loading: <html data-intro> assente');
    else {
      if (!introDone) E('il loading non termina: data-intro non arriva a «done» entro 15 s');
      if (vp.name === 'desktop') {
        // HTML grezzo come lo serve il server (prima di qualsiasi JavaScript), letto dal browser: ctx.request non passa dal proxy di uscita
        const raw = await page.evaluate(async () => (await fetch(location.href, { cache: 'reload' })).text());
        if (!/data-preloader/.test(raw)) E('il loading non è nell\'HTML iniziale ([data-preloader] assente dalla risposta del server)');
        if (!/<noscript>[^]*data-preloader/.test(raw)) E('manca il fallback <noscript> che nasconde il loading senza JavaScript');
      }
      const leftover = await page.evaluate(() => ({ overlay: !!document.querySelector('[data-preloader]:not([data-state="done"])') && getComputedStyle(document.querySelector('[data-preloader]')).visibility !== 'hidden', inert: document.querySelectorAll('[inert]').length, locked: getComputedStyle(document.documentElement).overflow === 'hidden' }));
      if (introDone && (leftover.overlay || leftover.inert)) E(`dopo il loading restano overlay visibile o elementi inert (${JSON.stringify(leftover)})`);
      // CLS: il loading e l'ingresso devono usare solo transform/opacity/clip-path. Animare width/height/top/left/gap, anche
      // dentro un overlay fisso, produce layout shift (Chrome li conta) e fa fallire il limite 0,1 del brief.
      if (cls > 0.1) E(`CLS ${cls} durante loading e ingresso (limite 0,1): animi proprietà di layout (width/height/top/left/margin/gap/font-size)? usa transform/opacity/clip-path`);
      else if (cls > 0.02) r.warn.push(`[${vp.name}] CLS ${cls} durante loading e ingresso (sopra 0,02)`);
      if (loaderMs > 7500) r.warn.push(`[${vp.name}] loading lungo: ${(loaderMs / 1000).toFixed(1)} s fino alla fine`);
    }
    if (!pre.description) E('manca meta description');
    if (pre.h1 !== 1) E(`h1 = ${pre.h1} (atteso 1)`);
    if (!s.portfolio) {
      if (!pre.st || pre.triggers < 3) E(`ScrollTrigger: ${pre.triggers} trigger`);
      if (!pre.seq.length || !pre.seq.some((q) => q.state === 'ready' || q.state === 'complete')) E(`sequenza non pronta: ${JSON.stringify(pre.seq)}`);
      if (frames.size < 3) E(`i fotogrammi della sequenza non cambiano con lo scroll (${frames.size} stati)`);
      if (pre.sections < 6) E(`solo ${pre.sections} sezioni`);
      if (!pre.concept) E('manca footer .concept-note');
      const host = new URL(s.official).hostname.replace(/^www\./, '');
      const official = pre.links.filter((l) => l.includes(host)).length;
      if (official < 2) E(`solo ${official} link verso ${host}`);
    } else if (pre.links.filter((l) => /coffee-concept\.netlify\.app/.test(l)).length < 10) E('il portfolio non collega 10 siti');
    // il viewport di layout non deve gonfiarsi (un pannello più largo dello schermo lo allarga: barra e overlay escono dalla vista)
    if (vp.isMobile && pre.innerW !== vp.width) E(`il viewport di layout su mobile è ${pre.innerW}px invece di ${vp.width}px: un elemento più largo dello schermo lo gonfia (usa overflow-x: clip)`);
    if (Math.max(pre.overflowX, post.overflowX) > 1) E(`scroll orizzontale di ${Math.max(pre.overflowX, post.overflowX)} px`);
    const bh = [...badgeHits], bhFixed = bh.filter((h) => !h.startsWith('(pin)')), bhPin = bh.filter((h) => h.startsWith('(pin)'));
    if (bhFixed.length) E(`overlap badge Netlify (zona 205×68 in basso a destra): ${bhFixed.slice(0, 4).join(', ')}`);
    if (bhPin.length) r.warn.push(`[${vp.name}] contenuto pinnato sotto il badge Netlify durante il pin: ${bhPin.slice(0, 3).join(', ')}`);
    // 5xx: riscarica una volta. Se ora risponde 200 il guasto era di trasporto (proxy di uscita sotto carico), non del sito → avviso.
    const transient = new Set(), hard = [];
    if (failed.some((f) => Number(f.split(' ')[0]) >= 500)) { await page.evaluate(() => window.stop()).catch(() => {}); await page.waitForTimeout(2000); }
    for (const f of failed) {
      const [code, u] = [Number(f.split(' ')[0]), f.slice(f.indexOf(' ') + 1)];
      if (code >= 500) {
        let ok = false;
        for (let k = 0; k < 3 && !ok; k++) {
          try { ok = (await page.evaluate(async (x) => (await fetch(x, { cache: 'reload' })).status, u)) === 200; } catch { /* riprova */ }
          if (!ok) await new Promise((res) => setTimeout(res, 1500));
        }
        if (ok) { transient.add(u); continue; }
      }
      hard.push(f);
    }
    if (transient.size) r.warn.push(`[${vp.name}] ${transient.size} risposte 5xx transitorie (200 al secondo tentativo): ${[...transient].slice(0, 2).join(', ')}`);
    const consTransient = (t) => transient.size && (/status of 5\d\d/.test(t) || /MIME type \('text\/plain'\)/.test(t));
    cons.forEach((t) => (consTransient(t) ? r.warn.push(`[${vp.name}] console (transitorio): ${t.slice(0, 120)}`) : E(`console: ${t}`)));
    post.broken = post.broken.filter((u) => !transient.has(u));
    if (post.broken.length) E(`immagini rotte: ${post.broken.slice(0, 4).join(', ')}`);
    if (!post.atEnd) r.warn.push(`[${vp.name}] fondo pagina non raggiunto`);
    if (hard.length) hard.slice(0, 6).forEach((f) => E(`http ${f}`));

    if (args.shots) {
      if (page.url() === 'about:blank') { await page.goto(url, { waitUntil: 'load', timeout: 90000 }); await page.waitForTimeout(3000); }
      const ids = await page.evaluate(() => [...new Set([...document.querySelectorAll('main > section[id], main > .pin-spacer > section[id], [data-section][id]')].map((e) => e.id))]);
      for (const id of ids) for (const f of [0.1, 0.5, 0.9]) {
        await page.evaluate(([id, f]) => {
          const el = document.getElementById(id); const sp = el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
          const top = sp.getBoundingClientRect().top + scrollY; const h = Math.max(sp.offsetHeight - innerHeight, 1);
          const y = top + h * f; window.__lab?.lenis ? window.__lab.lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y);
        }, [id, f]);
        await page.waitForTimeout(600);
        await page.screenshot({ path: join(outDir, `shot-${s.slug}-${vp.name}-${id}-${Math.round(f * 100)}.png`) });
      }
    }
    await ctx.close();
  }
  if (r.errors.length) r.ok = false;
  results.push(r);
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${s.slug}  ${url}`);
  for (const vp of ['desktop', 'mobile']) { const c = r.checks[vp]; if (c) console.log(`   ${vp}: sezioni ${c.sections} · trigger ${c.triggers} · seq ${JSON.stringify(c.seq)} · stati frame ${c.frameStates} · link ${c.links}${c.loaderMs != null ? ` · loading ${(c.loaderMs / 1000).toFixed(1)}s · CLS ${c.cls}` : ''}`); }
  r.errors.slice(0, 12).forEach((e) => console.log('   ✗', e));
  r.warn.forEach((e) => console.log('   !', e));
  server?.close();
}
await browser.close();
writeFileSync(join(outDir, 'report.json'), JSON.stringify(results, null, 2));
const fails = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - fails}/${results.length} PASS — screenshot e report in ${outDir}`);
process.exit(fails ? 1 : 0);
