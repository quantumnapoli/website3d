import { createRequire } from 'module'; const { chromium } = createRequire('/opt/')('playwright');
const [,, vp, outp, elenco, ...opt] = process.argv; const [w, h] = vp.split('x').map(Number); const mob = w < 900;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: mob, isMobile: mob, reducedMotion: opt.includes('rm') ? 'reduce' : 'no-preference' }); const p = await c.newPage();
await p.addInitScript(() => { window.__dprFisso = 1; }); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|ReadPixels/.test(m.text()) && console.log(m.type(), m.text().slice(0, 300))); p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 400))); p.on('requestfailed', (r) => console.log('FALLITA', r.url()));
await p.goto('http://127.0.0.1:8840/sites/lucemorbida/', { waitUntil: 'networkidle' }); await p.waitForTimeout(4500);
console.log('overflow', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'alt', await p.evaluate(() => document.documentElement.scrollHeight));
for (const [n, e] of elenco.split(',').entries()) { const [s, f] = e.split('@'); // sezione@frazione (0..1 del tratto in cui e' ferma, oppure px con p)
  await p.evaluate(([s, f]) => { const r = document.querySelector('#' + s), t = r.getBoundingClientRect().top + scrollY; const y = f.endsWith('v') ? t + parseFloat(f) * innerHeight : t + parseFloat(f) * (r.offsetHeight - innerHeight); scrollTo(0, y); }, [s, f || '0']); await p.waitForTimeout(+(opt.find((o) => /^\d+$/.test(o)) || 1800)); await p.screenshot({ path: `${outp}-${String(n).padStart(2, '0')}.png` }); }
await b.close();
