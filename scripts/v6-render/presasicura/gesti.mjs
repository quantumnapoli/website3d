// prova dei gesti: mouse, tastiera, tocco, sezioni, modulo, menu, movimento ridotto
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/')('playwright');
const W = '/tmp/claude-0/s/628897985262/scratchpad/v6/presasicura/occhio/', U = 'http://127.0.0.1:8840/sites/presasicura/';
const b = await chromium.launch(), err = [];
const pag = async (o, h = '') => { const c = await b.newContext(o), p = await c.newPage(); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => m.type() === 'error' && err.push(m.text())); p.on('response', (r) => r.status() >= 400 && err.push(r.status() + ' ' + r.url())); await p.goto(U + h); await p.waitForTimeout(3500); return p; };
const voce = (p) => p.textContent('#voce'), foto = (p, n) => p.screenshot({ path: `${W}G-${n}.jpg`, type: 'jpeg', quality: 86 });
const via = async (p, c, tocco) => { const n = await p.locator(`.presa[data-c=${c}]`).count(); for (let i = 0; i < n; i++) { const l = p.locator(`.presa[data-c=${c}]`).nth(i); const r = await l.boundingBox(); const x = r.x + r.width / 2, y = r.y + r.height / 2; tocco ? await p.touchscreen.tap(x, y) : await p.mouse.click(x, y); await p.waitForTimeout(160); } await p.waitForTimeout(700); };
{ const p = await pag({ viewport: { width: 1440, height: 810 } });
  await p.click('#voci a[href="#via"]'); await p.waitForTimeout(3500); console.log('menu mouse -> cam via', await p.getAttribute('#voci a[href="#via"]', 'aria-current'));
  const e = await p.locator('.presa[data-c=rossa]').nth(3).boundingBox(); await p.mouse.click(e.x + 20, e.y + 20); console.log('colore sbagliato:', await voce(p));
  await via(p, 'gialla'); console.log('gialla:', await voce(p)); await foto(p, 'gialla');
  await p.click('.scelta [data-via=verde]'); await via(p, 'verde'); console.log('verde:', await voce(p));
  await p.click('.scelta [data-via=rossa]'); await via(p, 'rossa'); console.log('rossa:', await voce(p)); await foto(p, 'rossa');
  await p.click('#rifai'); await p.locator('.presa[data-c=rossa]').nth(0).click({ force: true }); await p.waitForTimeout(500); await foto(p, 'braccia'); await p.waitForTimeout(12800); console.log('caduta:', await voce(p));
  await p.click('#voci a[href="#corsi"]'); await p.waitForTimeout(2600); await p.click('[data-chi=adulti]:not(section)'); await p.waitForTimeout(1300); await foto(p, 'adulti');
  await p.click('#voci a[href="#noleggio"]'); await p.waitForTimeout(3200); await p.click('.noleggio button[data-per=boulder]'); await p.waitForTimeout(1300); await foto(p, 'boulder');
  await p.click('#voci a[href="#orari"]'); await p.waitForTimeout(2600); await p.click('#modulo .cart'); console.log('modulo vuoto:', await p.textContent('#esito')); await p.fill('#modulo [name=nome]', 'Ada'); await p.fill('#modulo [name=email]', 'ada@example.com'); await p.click('#modulo .cart'); console.log('modulo:', await p.textContent('#esito')); await foto(p, 'modulo');
  await p.click('#giu'); await p.waitForTimeout(3500); console.log('calati: y', await p.evaluate(() => scrollY)); await foto(p, 'hero');
  const perso = []; for (let i = 0; i < 60; i++) { await p.keyboard.press('Tab'); if (i % 4 === 0) { await p.waitForTimeout(1700); const v = await p.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(); return a === document.body || (r.top > -20 && r.bottom < innerHeight + 20) ? '' : (a.className || a.name || a.textContent).slice(0, 24) + Math.round(r.top); }); if (v) perso.push(v); } } console.log('fuoco fuori vista:', perso); }
{ const p = await pag({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await p.tap('.apri'); await p.waitForTimeout(700); await foto(p, 'menu'); await p.tap('#voci a[href="#via"]'); await p.waitForTimeout(3500); await via(p, 'gialla', true); console.log('tocco gialla:', await voce(p)); await foto(p, 'm-gialla'); await p.tap('.scelta [data-via=rossa]'); await via(p, 'rossa', true); console.log('tocco rossa:', await voce(p)); await foto(p, 'm-rossa');
  console.log('bersagli <44:', await p.evaluate(() => [...document.querySelectorAll('button,a,input,select')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5) && !e.matches('.salta'); }).map((e) => e.className || e.textContent))); }
for (const [n, w, h] of [['d', 1440, 810], ['m', 390, 844]]) { const p = await pag({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); }); console.log('ridotto', n, 'sale', await p.evaluate(() => document.documentElement.classList.contains('sale')), 'orizz', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await p.screenshot({ path: `${W}R-${n}.jpg`, type: 'jpeg', quality: 80, fullPage: true }); }
console.log('errori', err); await b.close();
