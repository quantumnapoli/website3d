// immagini ferme dell'apertura, prese dallo shader: alto-* (solo acqua) e ferma-* (con i galleggianti)
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/')('playwright'); const D='/tmp/claude-0/s/628897985262/scratchpad/v6/lunazzurra/out/';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [v, w, h, s] of [['g', 1672, 940, 1], ['p', 430, 900, 2]]) { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: s });
  await p.goto('http://127.0.0.1:8840/sites/lunazzurra/?subito', { waitUntil: 'load' }); await p.waitForFunction(() => document.documentElement.classList.contains('is-ready')); await p.waitForTimeout(4000);
  await p.addStyleTag({ content: '#testa,#apre{display:none!important}' }); await p.screenshot({ path: D + `ferma-${v}.png` }); await p.addStyleTag({ content: '#galle{display:none!important}' });
  await p.evaluate(() => { const A = window.__L.A; A.ombra = () => {}; const g = A.disegna; A.disegna = (t) => { g(t); }; }); await p.evaluate(() => { const o = window.__L.A; o.zero?.(); }); await p.waitForTimeout(1200); await p.screenshot({ path: D + `alto-${v}.png` }); await p.close(); }
await b.close();
