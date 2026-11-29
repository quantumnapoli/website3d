// Artigian — controlli di regressione sul sito servito (locale o pubblico).
// Uso: NODE_PATH=$(npm root -g) node sites/artigian/tools/check.mjs <url-base>
//   1. ogni modulo JS viene caricato una volta sola e con ?v= (un'istanza doppia di common.js duplica le
//      animazioni e lascia i titoli nascosti), e per ogni titolo [data-lines] c'è un solo ScrollTrigger;
//   2. scorrendo tutta la homepage, a velocità diverse e su desktop/mobile, nessun titolo o blocco a rivelazione
//      resta nascosto.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const U = (process.argv[2] || 'http://127.0.0.1:8770').replace(/\/$/, '');
const b = await chromium.launch();
let bad = 0;
const fail = (m) => { bad++; console.log('  KO ', m); };

console.log('1. moduli e trigger');
for (const path of ['/', '/catalogo/', '/prodotti/parmigiana/', '/azienda/', '/professionisti/', '/contatti/']) {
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
for (const [name, vp, step, delay] of modes) {
  const ctx = await b.newContext({ viewport: vp.mobile ? { width: 390, height: 844 } : { width: vp.w, height: vp.h }, isMobile: !!vp.mobile, hasTouch: !!vp.mobile });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(U + '/', { waitUntil: 'load' }); await p.waitForTimeout(6500);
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
  if (hidden.length) fail(`${name}: nascosti ${JSON.stringify(hidden)}`);
  if (errs.length) fail(`${name}: errori JS ${errs}`);
  console.log(`  ${name.padEnd(18)} ${hidden.length ? 'KO' : 'ok'}`);
  await ctx.close();
}
await b.close();
console.log(bad ? `\n${bad} problemi` : '\ntutto ok');
process.exit(bad ? 1 : 0);
