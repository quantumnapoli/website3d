// Screenshot di regia: scorre fino a punti precisi di ogni sezione (gestendo i .pin-spacer di ScrollTrigger),
// attende che le transizioni scrubbate si assestino e salva uno screenshot per punto.
//
// Uso: NODE_PATH=$(npm root -g) node scripts/shots.mjs <url> <cartella-output> [desktop,mobile] ['[["id",0.5],...]']
// Senza elenco di punti usa tutte le <section id> della pagina a 0.1 / 0.5 / 0.9.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const url = process.argv[2];
const out = process.argv[3];
const only = process.argv[4] || 'desktop,mobile';
const custom = JSON.parse(process.argv[5] || 'null');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true }]) {
  if (!only.includes(vp.name)) continue;
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.type(), m.text().slice(0, 200)); });
  await page.goto(url, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(+process.env.WAIT || 3500);
  const stops = custom || (await page.evaluate(() => [...document.querySelectorAll('main section[id], section[id]')]
    .map((s) => s.id).filter((v, i, a) => a.indexOf(v) === i)))
    .flatMap((id) => (Array.isArray(id) ? [id] : [[id, 0.1], [id, 0.5], [id, 0.9]]));
  let i = 0;
  for (const [id, f] of stops) {
    const y = await page.evaluate(([id, f]) => {
      const el = document.getElementById(id);
      if (!el) return null;
      const sp = el.closest('.pin-spacer') || el;
      const top = sp.getBoundingClientRect().top + scrollY;
      const h = sp.offsetHeight - innerHeight;
      return Math.max(0, top + Math.max(0, h) * f);
    }, [id, f]);
    if (y === null) { console.log('sezione mancante', id); continue; }
    const cur = await page.evaluate(() => scrollY);
    const n = 6;
    for (let k = 1; k <= n; k++) { await page.evaluate((v) => window.scrollTo(0, v), cur + (y - cur) * k / n); await page.waitForTimeout(60); }
    await page.waitForTimeout(1300);
    const name = `${vp.name}-${String(i).padStart(2, '0')}-${id}-${f}`;
    await page.screenshot({ path: `${out}/${name}.png` });
    console.log(name);
    i++;
  }
  await ctx.close();
}
await browser.close();
