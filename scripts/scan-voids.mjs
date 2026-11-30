// Scansione dei "vuoti": scorre tutta la pagina a passi fissi, salva una miniatura per ogni passo e un JSON con
// la sezione sotto il centro dello schermo. Il calcolo della percentuale di pixel "vuoti" lo fa scan-voids.py.
// Uso: NODE_PATH=$(npm root -g) node scripts/scan-voids.mjs <url> <cartella-output> [desktop|mobile] [passo-in-viewport=0.3] [rete=veloce|lenta]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [url, out, which = 'desktop', stepArg = '0.3', net = 'veloce'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const vp = which === 'mobile'
  ? { width: 390, height: 844, isMobile: true, hasTouch: true }
  : { width: 1440, height: 900 };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1 });
const page = await ctx.newPage();
if (net === 'lenta') { // ~6 Mbit/s, 60 ms: una connessione domestica mediocre
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: 750000, uploadThroughput: 250000 });
}
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(url, { waitUntil: 'load', timeout: 120000 });
await page.waitForTimeout(net === 'lenta' ? 2500 : 3500);
const info = await page.evaluate(() => ({ H: document.documentElement.scrollHeight, vh: innerHeight }));
const step = Math.round(info.vh * parseFloat(stepArg));
const meta = [];
let i = 0;
for (let y = 0; y <= info.H - info.vh; y += step) {
  await page.evaluate((v) => { const l = window.__lenis; if (l) l.scrollTo(v, { immediate: true, force: true }); else window.scrollTo(0, v); }, y);
  await page.waitForTimeout(net === 'lenta' ? 350 : 500);
  const sec = await page.evaluate(() => {
    const cy = innerHeight / 2;
    const els = [...document.querySelectorAll('main section[id]')];
    const hit = els.find((s) => { const r = (s.closest('.pin-spacer') || s).getBoundingClientRect(); return r.top <= cy && r.bottom > cy; });
    return hit ? hit.id : '-';
  });
  const name = `${String(i).padStart(3, '0')}.jpg`;
  await page.screenshot({ path: `${out}/${name}`, type: 'jpeg', quality: 55 });
  meta.push({ i, y, vh: +(y / info.vh).toFixed(2), sec, file: name });
  i++;
}
writeFileSync(`${out}/meta.json`, JSON.stringify({ H: info.H, vh: info.vh, step, meta }, null, 1));
console.log('frame', meta.length, 'altezza', info.H);
await browser.close();
