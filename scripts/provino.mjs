// Provino di un sito: schermate a più altezze su desktop e telefono, errori di console, 404, scroll orizzontale, immagini sgranate.
// uso: NODE_PATH=$(npm root -g) node scripts/provino.mjs <cartella-uscita> <slug>[ slug…]
//   PASSI=0,0.1,…  quote 0..1 della pagina · oppure PASSI=#sezione,#altra+0.5 (id, più una frazione dell'altezza della sezione)
//   MODI=d,m,t,r   desktop 1440×900, telefono 390×844, tablet 820×1180, r = desktop con movimento ridotto
//   ATTESA=4000 (dopo il caricamento) · PAUSA=1000 (a ogni passo) · PAR=2 (pagine insieme) · GESTO=file.mjs (export default async (pagina, scatta, modo) => {…})
// Il webgl qui gira in software: gli scatti dicono come appare, non quanto è fluido. Più PAR = più lento: 2 è il giusto su 4 core.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const require = createRequire(process.env.NODE_PATH + '/'); const { chromium } = require('playwright');
const [out, ...slugs] = process.argv.slice(2); const E = process.env;
const passi = (E.PASSI || '0,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1').split(','), modi = (E.MODI || 'd,m').split(',');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.wasm': 'application/wasm' };
const V = { d: { viewport: { width: 1440, height: 900 } }, r: { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, m: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, t: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true } };
fs.mkdirSync(out, { recursive: true }); const gesto = E.GESTO && (await import(pathToFileURL(path.resolve(E.GESTO)))).default;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
async function uno(slug, modo) {
  const dir = fs.existsSync(slug) ? slug : path.join('sites', slug), nome = path.basename(slug);
  const srv = http.createServer((q, r) => { let p = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    const n = fs.statSync(p).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), h = { 'content-type': T[path.extname(p)] || 'application/octet-stream', 'accept-ranges': 'bytes' };
    if (m) { const a = +m[1], z = m[2] ? +m[2] : n - 1; r.writeHead(206, { ...h, 'content-range': `bytes ${a}-${z}/${n}`, 'content-length': z - a + 1 }); return fs.createReadStream(p, { start: a, end: z }).pipe(r); } r.writeHead(200, h); fs.createReadStream(p).pipe(r); });
  await new Promise((s) => srv.listen(0, s)); const ctx = await b.newContext(V[modo]), pg = await ctx.newPage(), err = []; let peso = 0;
  pg.on('pageerror', (e) => err.push('ERRORE ' + e.message)); pg.on('console', (m) => m.type() === 'error' && err.push('CONSOLE ' + m.text().slice(0, 400)));
  pg.on('response', async (r) => { if (r.status() >= 400) err.push(r.status() + ' ' + r.url()); });
  const scatta = (k) => pg.screenshot({ path: `${out}/${nome}-${modo}-${k}.jpg`, type: 'jpeg', quality: 74, timeout: 60000, scale: 'css' });
  try {
    await pg.goto(`http://localhost:${srv.address().port}/${E.CODA || ''}`, { waitUntil: 'load', timeout: 45000 }); await pg.waitForFunction(() => !document.documentElement.classList.contains('attesa'), null, { timeout: 20000 }).catch(() => err.push('ATTESA mai finita')); await pg.waitForTimeout(+(E.ATTESA || 2500));
    if (gesto) await gesto(pg, scatta, modo);
    else for (const [i, s] of passi.entries()) {
      const y = await pg.evaluate((s) => { const M = document.documentElement.scrollHeight - innerHeight; if (s[0] !== '#') return M * +s; const [q, f] = s.split('+'), e = document.querySelector(q); const r = e.getBoundingClientRect(); return Math.min(M, r.top + scrollY + (+f || 0) * Math.max(0, r.height - innerHeight)); }, s);
      const da = await pg.evaluate(() => scrollY); for (let k = 1; k <= 4; k++) { await pg.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), da + ((y - da) * k) / 4); await pg.waitForTimeout(60); } await pg.waitForTimeout(+(E.PAUSA || 1000)); await scatta(String(i).padStart(2, '0'));
    }
    const x = await pg.evaluate(() => ({ alt: document.documentElement.scrollHeight, largo: document.documentElement.scrollWidth - innerWidth, sgranate: [...document.images].filter((i) => i.naturalWidth && i.clientWidth > i.naturalWidth * 1.15).map((i) => i.getAttribute('src')), piccoli: [...document.querySelectorAll('body *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 12).length }));
    console.log(nome, modo, `alta ${x.alt}px`, x.largo > 1 ? `SCROLL ORIZZONTALE +${x.largo}` : '', x.sgranate.length ? 'SGRANATE ' + x.sgranate : '', x.piccoli ? `testi sotto 12px: ${x.piccoli}` : '', err.length ? [...new Set(err)].slice(0, 6) : 'nessun errore');
  } catch (e) { console.log(nome, modo, 'FALLITO', e.message.slice(0, 300), err.slice(0, 5)); }
  await ctx.close().catch(() => {}); srv.close();
}
const coda = slugs.flatMap((s) => modi.map((m) => [s, m])); await Promise.all(Array.from({ length: +(E.PAR || 2) }, async () => { while (coda.length) await uno(...coda.shift()); })); await b.close();
