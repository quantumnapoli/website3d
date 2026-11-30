// Stima di laboratorio dell'INP (Interaction to Next Paint) sui siti pubblicati.
// Mobile 390×844 con touch, CPU rallentata 4× (come Lighthouse mobile).
// Dopo il caricamento esegue interazioni reali (tocchi su controlli in vista, scroll, tasto) e legge le durate
// degli eventi con PerformanceObserver('event'): l'INP stimato è la durata massima tra le interazioni.
// Uso: node coffee/scripts/inp.mjs [--only=<slug>] [--rate=4]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
const reg = JSON.parse(readFileSync(join(root, 'sites.json'), 'utf8'));
const all = [reg.portfolio, ...reg.sites].filter(Boolean);
const list = all.filter((s) => !args.only || s.slug === args.only);
const rate = Number(args.rate || 4);
const out = join(root, '..', '.test-output', 'coffee', 'inp'); mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const rows = [];
for (const s of list) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__ev = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) window.__ev.push({ name: e.name, d: e.duration, id: e.interactionId }); })
      .observe({ type: 'event', durationThreshold: 16, buffered: true });
  });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await page.goto(s.url, { waitUntil: 'load', timeout: 120000 });
  if (await page.evaluate(() => document.documentElement.dataset.intro !== undefined)) {
    await page.waitForFunction(() => document.documentElement.dataset.intro === 'done', null, { timeout: 20000 }).catch(() => {});
  }
  await page.waitForTimeout(2000);
  const done = [];
  // 1) tocchi su fino a 4 controlli visibili che non lasciano la pagina (bottoni, link interni #)
  const targets = await page.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 8 && r.height > 8 && r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(el).visibility !== 'hidden'; };
    return [...document.querySelectorAll('button, a[href^="#"], [role="button"]')].filter(vis).slice(0, 4).map((el) => {
      const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, label: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30) };
    });
  });
  for (const t of targets) {
    await page.touchscreen.tap(t.x, t.y); done.push(`tap «${t.label}»`);
    await page.waitForTimeout(900);
    await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(400);
  }
  // 2) scroll a metà pagina e un tocco sul contenuto, poi un tasto
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight * 0.45)); await page.waitForTimeout(1200);
  await page.touchscreen.tap(195, 420); done.push('tap contenuto'); await page.waitForTimeout(800);
  await page.keyboard.press('Tab'); done.push('Tab'); await page.waitForTimeout(800);
  const ev = await page.evaluate(() => window.__ev);
  const byId = new Map(); for (const e of ev) byId.set(e.id, Math.max(byId.get(e.id) || 0, e.d));
  const durs = [...byId.values()].sort((a, b) => b - a);
  const row = { slug: s.slug, url: s.url, cpu: rate, interactions: byId.size, inpMs: Math.round(durs[0] || 0), p2Ms: Math.round(durs[1] || 0), actions: done };
  rows.push(row);
  console.log(`${s.slug.padEnd(12)} INP stimato ${String(row.inpMs).padStart(4)} ms (2ª peggiore ${row.p2Ms} ms) · ${row.interactions} interazioni misurate · CPU ${rate}×`);
  await ctx.close();
}
await browser.close();
writeFileSync(join(out, `inp${args.only ? '-' + args.only : ''}.json`), JSON.stringify(rows, null, 2));
