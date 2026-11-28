import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const directory = join(import.meta.dirname, 'dist');
const reports = join(import.meta.dirname, '.test-output');
const slugs = process.argv.slice(2);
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
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = 'http://127.0.0.1:' + server.address().port;

let browser;
const results = [];
try {
  const executablePath = process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  browser = await chromium.launch({ executablePath });
  for (const slug of slugs) {
    for (const view of [
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'mobile', width: 390, height: 844, mobile: true },
      { name: 'reduced', width: 390, height: 844, mobile: true, reduced: true }
    ]) {
      const context = await browser.newContext({
        viewport: { width: view.width, height: view.height },
        isMobile: Boolean(view.mobile), hasTouch: Boolean(view.mobile),
        reducedMotion: view.reduced ? 'reduce' : 'no-preference'
      });
      const page = await context.newPage();
      const issues = [];
      page.on('pageerror', error => issues.push(error.message));
      page.on('response', response => {
        if (response.url().startsWith(origin) && response.status() >= 400) {
          issues.push(response.status() + ' ' + response.url());
        }
      });
      await page.addInitScript(() => {
        window.measurements = { lcp: 0, cls: 0 };
        new PerformanceObserver(list => {
          window.measurements.lcp = list.getEntries().at(-1)?.startTime ?? 0;
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) window.measurements.cls += entry.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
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
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        }
        await page.screenshot({ path: join(reports, slug + '-' + view.name + '.png') });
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
await writeFile(join(reports, 'report.json'), JSON.stringify(results, null, 2));
if (results.some(result => result.issues.length)) process.exitCode = 1;
