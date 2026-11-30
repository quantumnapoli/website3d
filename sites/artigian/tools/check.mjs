// Artigian — controlli di regressione sul sito servito (locale o pubblico).
// Uso: NODE_PATH=$(npm root -g) node sites/artigian/tools/check.mjs <url-base> [sezioni, es. 1,3: 1 moduli, 2 scroll, 3 vetrina desktop, 4 vetrina mobile]
//   1. ogni modulo JS viene caricato una volta sola e con ?v= (un'istanza doppia di common.js duplica le
//      animazioni e lascia i titoli nascosti), e per ogni titolo [data-lines] c'è un solo ScrollTrigger;
//   2. scorrendo tutta la homepage, a velocità diverse e su desktop/mobile, nessun titolo o blocco a rivelazione
//      resta nascosto.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const U = (process.argv[2] || 'http://127.0.0.1:8770').replace(/\/$/, '');
const want = new Set((process.argv[3] || '1,2,3,4').split(','));
const b = await chromium.launch();
let bad = 0;
const fail = (m) => { bad++; console.log('  KO ', m); };

console.log('1. moduli e trigger');
if (want.has('1')) for (const path of ['/', '/vetrina/', '/catalogo/', '/prodotti/parmigiana/', '/azienda/', '/professionisti/', '/contatti/']) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); const reqs = []; const warns = [];
  p.on('request', (r) => { if (r.url().includes('/assets/js/')) reqs.push(r.url().replace(U, '')); });
  p.on('console', (m) => { if (m.text().includes('caricato due volte')) warns.push(m.text()); });
  await p.goto(U + path, { waitUntil: 'load' }); await p.waitForTimeout(2500);
  const files = reqs.map((r) => r.split('?')[0]);
  const dup = files.filter((f, i) => files.indexOf(f) !== i);
  const noV = reqs.filter((r) => !r.includes('?v='));
  const trig = await p.evaluate(() => [...document.querySelectorAll('[data-lines]')].map((h) => ScrollTrigger.getAll().filter((s) => s.trigger === h).length));
  if (dup.length) fail(`${path}: moduli doppi ${dup}`);
  if (noV.length) fail(`${path}: moduli senza ?v ${noV}`);
  if (warns.length) fail(`${path}: common.js eseguito due volte`);
  if (trig.some((n) => n !== 1)) fail(`${path}: trigger per titolo ${JSON.stringify(trig)}`);
  console.log(`  ${path.padEnd(24)} moduli ${files.length}, trigger per titolo ${JSON.stringify(trig)}`);
  await ctx.close();
}

console.log('2. scroll completo della homepage');
const modes = [['desktop normale', { w: 1440, h: 900 }, 300, 80], ['desktop veloce', { w: 1440, h: 900 }, 900, 30], ['desktop piccolo', { w: 1000, h: 577 }, 400, 70], ['mobile', { mobile: true }, 300, 80]];
for (const [page, [name, vp, step, delay]] of (want.has('2') ? ['/', '/vetrina/'] : []).flatMap((pg) => modes.map((m) => [pg, m]))) {
  if (page === '/vetrina/' && !['desktop normale', 'mobile'].includes(name)) continue;
  const ctx = await b.newContext({ viewport: vp.mobile ? { width: 390, height: 844 } : { width: vp.w, height: vp.h }, isMobile: !!vp.mobile, hasTouch: !!vp.mobile });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(U + page, { waitUntil: 'load' }); await p.waitForTimeout(6500);
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += step) { await p.mouse.move(300, 300); await p.mouse.wheel(0, step); await p.waitForTimeout(delay); }
  await p.waitForTimeout(3500);
  const hidden = await p.evaluate(() => {
    const out = [];
    document.querySelectorAll('[data-lines]').forEach((h) => {
      const ok = [...h.querySelectorAll('.ln > span')].every((s) => { const t = getComputedStyle(s).transform; return t === 'none' || /matrix\(1, 0, 0, 1, 0, 0\)/.test(t); });
      if (!ok) out.push('titolo: ' + h.textContent.trim().slice(0, 40));
    });
    document.querySelectorAll('[data-reveal]').forEach((e) => { if (Number(getComputedStyle(e).opacity) < 0.99) out.push('blocco: ' + e.textContent.trim().slice(0, 40)); });
    return out;
  });
  if (hidden.length) fail(`${page} ${name}: nascosti ${JSON.stringify(hidden)}`);
  if (errs.length) fail(`${page} ${name}: errori JS ${errs}`);
  console.log(`  ${page.padEnd(10)} ${name.padEnd(18)} ${hidden.length ? 'KO' : 'ok'}`);
  await ctx.close();
}
console.log('3. vetrina: nessun link e nessun elemento cliccabile');
for (const [name, vp] of [['desktop', { width: 1440, height: 900 }, '3'], ['mobile', { width: 390, height: 844, isMobile: true, hasTouch: true }, '4']].filter((m) => want.has(m[2]))) {
  const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch });
  const p = await ctx.newPage(); const start = U + '/vetrina/';
  const opened = []; ctx.on('page', (np) => opened.push(np.url()));
  const requested = []; p.on('request', (r) => { if (r.isNavigationRequest() && r.url() !== start) requested.push(r.url()); });
  await p.goto(start, { waitUntil: 'load' }); await p.waitForTimeout(6500);
  const st = await p.evaluate(() => ({
    hrefs: [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => !h.startsWith('#')),
    forms: document.querySelectorAll('form').length,
    drawer: document.querySelectorAll('[data-drawer], [data-menu]').length,
    activeButtons: [...document.querySelectorAll('button:not(:disabled)')].map((x) => x.className || x.textContent.trim().slice(0, 20)),
    selects: document.querySelectorAll('select').length,
  }));
  if (st.hrefs.length) fail(`${name}: link rimasti ${JSON.stringify(st.hrefs.slice(0, 5))}`);
  if (st.forms || st.drawer) fail(`${name}: moduli o pannelli presenti (${st.forms}/${st.drawer})`);
  // clic reale su ogni elemento che di solito è cliccabile: nessuna navigazione, nessuna nuova scheda
  const targets = await p.evaluate(() => [...document.querySelectorAll('a, .btn, .nav__quote, .nav__burger, .add, .channel, .sig-m, .panel__list li, .foot a, .nav__links a, .nav__brand')].map((e, i) => { e.setAttribute('data-ck', i); return i; }));
  for (const i of targets) {
    const el = p.locator(`[data-ck="${i}"]`);
    await el.scrollIntoViewIfNeeded().catch(() => {});
    const box = await el.boundingBox().catch(() => null);
    if (!box || box.width < 4 || box.height < 4) continue;
    await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2).catch(() => {});
    if (name === 'mobile') await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2).catch(() => {});
  }
  await p.waitForTimeout(800);
  // tastiera: Tab non deve mai fermarsi su un link; Invio non cambia pagina
  let focusLink = 0;
  await p.evaluate(() => scrollTo(0, 0)); await p.keyboard.press('Tab');
  for (let k = 0; k < 40; k++) { const tag = await p.evaluate(() => { const e = document.activeElement; return e && e.tagName === 'A' && e.getAttribute('href') !== '#main' ? 'A' : ''; }); if (tag) focusLink++; await p.keyboard.press('Enter').catch(() => {}); await p.keyboard.press('Tab'); }
  await p.waitForTimeout(500);
  const now = p.url().split('#')[0];
  if (now !== start) fail(`${name}: la pagina è cambiata in ${now}`);
  if (opened.length) fail(`${name}: nuove schede ${opened}`);
  if (requested.length) fail(`${name}: navigazioni ${requested.slice(0, 3)}`);
  if (focusLink) fail(`${name}: Tab si ferma su ${focusLink} link`);
  console.log(`  ${name.padEnd(8)} elementi provati ${targets.length}, link residui ${st.hrefs.length}, pulsanti attivi ${JSON.stringify([...new Set(st.activeButtons)])}, menu a tendina ${st.selects}`);
  await ctx.close();
}
await b.close();
console.log(bad ? `\n${bad} problemi` : '\ntutto ok');
process.exit(bad ? 1 : 0);
