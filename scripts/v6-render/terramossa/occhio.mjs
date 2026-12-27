// occhio.mjs LxA nome "id:s,id:s" [rid]
import { createRequire } from 'module'; const { chromium } = createRequire('/opt/')('playwright');
const [,, v, nome, elenco, rid] = process.argv, [w, h] = v.split('x').map(Number), err = [];
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: w < 900, isMobile: w < 900, reducedMotion: rid ? 'reduce' : 'no-preference' });
p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => m.type() === 'error' && err.push(m.text())); p.on('response', (r) => r.status() >= 400 && err.push(r.status() + ' ' + r.url()));
await p.goto('http://127.0.0.1:8840/sites/terramossa/'); await p.waitForTimeout(3500); let i = 0;
for (const q of elenco.split(',')) { const [id, s] = q.split(':'); const y = await p.evaluate(([id, s]) => { const e = document.getElementById(id); return e.getBoundingClientRect().top + scrollY + s * innerHeight; }, [id, +s]); const y0 = await p.evaluate(() => scrollY); for (let k = 1; k <= 5; k++) { await p.evaluate((y) => scrollTo(0, y), y0 + (y - y0) * k / 5); await p.waitForTimeout(110); } await p.waitForTimeout(1500); await p.screenshot({ path: `${process.env.D}/occhio/${nome}-${String(i++).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 82 }); }
console.log(v, 'n', i, 'orizz', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'err', err.slice(0, 5)); await b.close();
