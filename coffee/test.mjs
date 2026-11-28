import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const directory = join(import.meta.dirname, 'dist');
const reports = join(import.meta.dirname, '.test-output');
const slugs = process.argv.slice(2);
const mobileProfile = process.env.COFFEE_MOBILE_THROTTLE === '1';
const axePath = process.env.COFFEE_AXE_PATH;
const views = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844, mobile: true },
  { name: 'reduced', width: 390, height: 844, mobile: true, reduced: true }
].filter(view => !mobileProfile || view.name === 'mobile');
if (!slugs.length) slugs.push(...await readdir(directory));
await mkdir(reports, { recursive: true });

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webp': 'image/webp',
  '.woff': 'font/woff', '.woff2': 'font/woff2'
};

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const path = resolve(directory, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
    if (!path.startsWith(directory + sep)) return response.writeHead(404).end();
    const size = (await stat(path)).size;
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');
    const headers = { 'Content-Type': types[extname(path)] ?? 'application/octet-stream', 'Accept-Ranges': 'bytes' };
    if (range) {
      const start = Number(range[1]);
      const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start > end) return response.writeHead(416, { 'Content-Range': 'bytes */' + size }).end();
      response.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
      createReadStream(path, { start, end }).pipe(response);
    } else {
      response.writeHead(200, { ...headers, 'Content-Length': size });
      createReadStream(path).pipe(response);
    }
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((done, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', done);
});
const origin = 'http://127.0.0.1:' + server.address().port;

let browser;
const results = [];
try {
  const executablePath = process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  browser = await chromium.launch({ executablePath });
  for (const slug of slugs) {
    for (const view of views) {
      const context = await browser.newContext({
        viewport: { width: view.width, height: view.height },
        isMobile: Boolean(view.mobile), hasTouch: Boolean(view.mobile),
        reducedMotion: view.reduced ? 'reduce' : 'no-preference'
      });
      const page = await context.newPage();
      if (mobileProfile) {
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions', {
          offline: false, latency: 150, downloadThroughput: 200 * 1024, uploadThroughput: 95 * 1024
        });
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      }
      const issues = [];
      page.on('pageerror', error => issues.push(error.message));
      page.on('response', response => {
        if (response.url().startsWith(origin) && response.status() >= 400) {
          issues.push(response.status() + ' ' + response.url());
        }
      });
      await page.addInitScript(() => {
        window.measurements = { lcp: 0, cls: 0, maxInteraction: 0, observedInteractions: 0 };
        const durations = new Map();
        new PerformanceObserver(list => {
          window.measurements.lcp = list.getEntries().at(-1)?.startTime ?? 0;
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) window.measurements.cls += entry.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            if (!entry.interactionId) continue;
            durations.set(entry.interactionId, Math.max(durations.get(entry.interactionId) ?? 0, entry.duration));
          }
          window.measurements.observedInteractions = durations.size;
          window.measurements.maxInteraction = durations.size ? Math.max(...durations.values()) : 0;
        }).observe({ type: 'event', durationThreshold: 16, buffered: true });
      });

      try {
        const response = await page.goto(origin + '/' + slug + '/', { waitUntil: 'load' });
        if (response?.status() !== 200) issues.push('Homepage non disponibile');
        const film = page.locator('.hero-video');
        const fullFilm = await film.count() && await film.getAttribute('data-film');
        const filters = page.locator('.filters');
        const catalog = page.locator('.product');
        const metrics = await page.evaluate(() => ({
          title: document.title,
          sections: document.querySelectorAll('main section').length,
          overflow: document.documentElement.scrollWidth - innerWidth,
          localAnchors: [...document.querySelectorAll('a[href^="#"]')]
            .map(link => link.hash.slice(1)).filter(id => !document.getElementById(id)),
          ...window.measurements
        }));
        if (!metrics.title) issues.push('Titolo assente');
        if (metrics.overflow > 1) issues.push('Overflow orizzontale: ' + metrics.overflow);
        if (metrics.localAnchors.length) issues.push('Ancore mancanti: ' + metrics.localAnchors.join(', '));
        if (await page.locator('img:not([alt])').count()) issues.push('Immagine senza attributo alt');
        if (axePath) {
          await page.addScriptTag({ path: axePath });
          const audit = await page.evaluate(async () => {
            const report = await window.axe.run({
              runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
            });
            return {
              violations: report.violations.map(item => ({ rule: item.id, nodes: item.nodes.flatMap(node => node.target) })),
              manual: report.incomplete.map(item => item.id)
            };
          });
          metrics.accessibility = audit;
          if (audit.violations.length) issues.push('Violazioni axe: ' + audit.violations.map(item => item.rule).join(', '));
        }
        if (slug !== 'portfolio' && (metrics.sections < 6 || !fullFilm)) {
          issues.push('L’esperienza richiede almeno sei sezioni e un film integrato');
        }
        const imageName = slug + '-' + view.name + (mobileProfile ? '-throttled' : '') + '.png';
        await page.screenshot({ path: join(reports, imageName) });

        if (slug === 'portfolio') {
          const cards = page.locator('.card');
          const urls = await cards.locator('.card-meta a').evaluateAll(links => links.map(link => link.href));
          if (urls.length !== 10 || new Set(urls).size !== 10) issues.push('La galleria deve collegare dieci siti distinti');
          const statuses = await Promise.all(urls.map(url => page.request.get(url).then(result => result.status())));
          if (statuses.some(status => status !== 200)) issues.push('Uno o più siti della galleria non sono raggiungibili');
          const previews = page.locator('[data-preview]');
          metrics.previews = await previews.count();
          if (metrics.previews !== 10) issues.push('La galleria deve offrire dieci anteprime video');
          if (metrics.previews > 0) {
            const play = previews.first();
            await play.click();
            await page.waitForFunction(() => [...document.querySelectorAll('video')].some(video => !video.paused));
            await play.click();
            await page.waitForFunction(() => [...document.querySelectorAll('video')].every(video => video.paused));
          }
        }
        metrics.filmIntegrated = Boolean(fullFilm);
        if (fullFilm && view.reduced && await film.getAttribute('src')) issues.push('Video caricato con movimento ridotto');
        if (fullFilm && !view.reduced) {
          await page.waitForFunction(() => document.querySelector('.hero-video').readyState >= 2);
          const filmInfo = await film.evaluate(video => ({ duration: video.duration, src: video.currentSrc }));
          metrics.duration = filmInfo.duration;
          if (filmInfo.duration < 10 || filmInfo.duration > 15.2) issues.push('Durata video fuori intervallo');
          if (view.mobile && !filmInfo.src.endsWith('/film-mobile.mp4')) issues.push('Variante mobile non selezionata');
          await page.locator('[data-chapter]').nth(1).click();
          await page.waitForFunction(() => document.querySelector('.hero-video').currentTime > 1);
          await page.locator('.motion').click();
          if (await page.locator('.motion').getAttribute('aria-pressed') !== 'true') issues.push('Pausa non attivata');
        }
        if (await filters.count() && await catalog.count()) {
          const before = await catalog.count();
          const category = filters.locator('[data-filter]').nth(1);
          const value = await category.getAttribute('data-filter');
          await category.click();
          const visible = await catalog.filter({ visible: true }).count();
          const expected = await page.locator('.product[data-category=' + JSON.stringify(value) + ']').count();
          if (visible !== expected || visible === before) issues.push('Filtro catalogo non funzionante');
        }
        Object.assign(metrics, await page.evaluate(() => window.measurements));
        results.push({ slug, view: view.name, metrics, issues });
      } catch (error) {
        issues.push(error.message);
        results.push({ slug, view: view.name, issues });
      } finally {
        await context.close();
      }
      console.log((issues.length ? 'FAIL' : 'PASS') + ' ' + slug + ' ' + view.name, ...issues);
    }
  }
} finally {
  await browser?.close();
  server.close();
}
const reportName = mobileProfile ? 'report-mobile-throttled.json' : axePath ? 'report-accessibility.json' : 'report.json';
await writeFile(join(reports, reportName), JSON.stringify(results, null, 2));
if (results.some(result => result.issues.length)) process.exitCode = 1;
