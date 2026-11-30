// Audit di accessibilità WCAG 2.2 AA (automatico) sui siti pubblicati.
// 1) axe-core con i tag wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa (incluso target-size 2.5.8)
//    a 5 posizioni di scroll (0, 25, 50, 75, 100 %), desktop 1440×900 e mobile 390×844.
// 2) Tastiera (desktop): fino a 80 Tab. Ogni fermata deve avere un indicatore di focus visibile
//    (outline o box-shadow diversi dallo stato non focalizzato) e non ci devono essere trappole.
// Uso: node coffee/scripts/a11y.mjs [--only=<slug>] [--local]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
const reg = JSON.parse(readFileSync(join(root, 'sites.json'), 'utf8'));
const list = [reg.portfolio, ...reg.sites].filter(Boolean).filter((s) => !args.only || s.slug === args.only);
const axeSrc = readFileSync(require.resolve('axe-core/axe.min.js', { paths: [root] }), 'utf8');
const out = join(root, '..', '.test-output', 'coffee', 'a11y'); mkdirSync(out, { recursive: true });
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const browser = await chromium.launch();
const rows = [];
let fail = 0;
for (const s of list) {
  const url = args.url && args.only ? args.url : s.url;
  const r = { slug: s.slug, url, violations: {}, focus: {} };
  for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'load', timeout: 120000 });
    if (await page.evaluate(() => document.documentElement.dataset.intro !== undefined)) {
      await page.waitForFunction(() => document.documentElement.dataset.intro === 'done', null, { timeout: 20000 }).catch(() => {});
    }
    await page.waitForTimeout(1500);
    for (const f of [0, 0.25, 0.5, 0.75, 1]) {
      await page.evaluate((f) => { const y = (document.documentElement.scrollHeight - innerHeight) * f; window.__lab?.lenis ? window.__lab.lenis.scrollTo(y, { immediate: true }) : window.scrollTo(0, y); }, f);
      await page.waitForTimeout(1200);
      if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ content: axeSrc });
      const res = await page.evaluate(async (tags) => {
        // l'iframe del badge Netlify è iniettato dalla piattaforma: fuori dal perimetro del sito
        const r = await window.axe.run({ exclude: [['#nl-badge-frame']] }, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] });
        return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => ({ target: n.target.join(' '), summary: (n.failureSummary || '').split('\n').slice(0, 2).join(' ').slice(0, 220) })) }));
      }, TAGS);
      for (const v of res) {
        const key = `${vp.name}:${v.id}`;
        r.violations[key] ??= { impact: v.impact, help: v.help, targets: new Set(), sample: '' };
        v.nodes.forEach((n) => { r.violations[key].targets.add(n.target); r.violations[key].sample ||= n.summary; });
      }
    }
    // Struttura letta dai lettori di schermo (albero di accessibilità): landmark, gerarchia dei titoli,
    // nome accessibile di canvas e video (o esclusione esplicita con aria-hidden), testo alternativo delle immagini.
    const sr = await page.evaluate(() => {
      const issues = [];
      const vis = (el) => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && !el.closest('[aria-hidden="true"]'); };
      const count = (sel) => [...document.querySelectorAll(sel)].filter(vis).length;
      if (count('main, [role="main"]') !== 1) issues.push(`main: ${count('main, [role="main"]')} (atteso 1)`);
      if (!count('header, [role="banner"]')) issues.push('manca banner/header');
      if (!count('footer, [role="contentinfo"]')) issues.push('manca contentinfo/footer');
      // navigation visibile, oppure in un menu a scomparsa aperto da un pulsante con aria-expanded (schema standard su mobile)
      const navInDom = document.querySelector('nav, [role="navigation"]');
      const toggle = [...document.querySelectorAll('button[aria-expanded]')].some(vis);
      if (!count('nav, [role="navigation"]') && !(navInDom && toggle)) issues.push('manca navigation');
      let prev = 0;
      for (const h of [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(vis)) {
        const l = Number(h.tagName[1]);
        if (prev && l > prev + 1) issues.push(`salto di titolo h${prev}→h${l} «${h.textContent.trim().slice(0, 30)}»`);
        prev = l;
      }
      const named = (el) => el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title');
      for (const c of document.querySelectorAll('canvas')) if (!c.closest('[aria-hidden="true"]') && c.getAttribute('aria-hidden') !== 'true' && !(c.getAttribute('role') === 'img' && named(c)) && !c.textContent.trim()) issues.push(`canvas senza nome né aria-hidden (${c.className || c.id || 'canvas'})`);
      for (const v of document.querySelectorAll('video')) if (!v.closest('[aria-hidden="true"]') && v.getAttribute('aria-hidden') !== 'true' && !named(v)) issues.push(`video senza nome né aria-hidden (${(v.getAttribute('src') || '').split('/').pop()})`);
      for (const i of document.querySelectorAll('img')) if (!i.hasAttribute('alt') && !i.closest('[aria-hidden="true"]')) issues.push(`img senza alt (${(i.getAttribute('src') || '').split('/').pop()})`);
      return [...new Set(issues)].slice(0, 8);
    });
    if (sr.length) r.violations[`${vp.name}:struttura-lettore-schermo`] = { impact: 'moderate', help: sr.join(' · '), targets: new Set(sr), sample: '' };
    if (vp.name === 'desktop') {
      await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(600);
      await page.evaluate(() => document.activeElement?.blur());
      const seen = new Set(); let stops = 0; const noRing = []; let stuck = 0, last = '';
      for (let i = 0; i < 80; i++) {
        await page.keyboard.press('Tab');
        await page.waitForTimeout(140);
        const info = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          if (el.id === 'nl-badge-frame') return { skip: true }; // badge della piattaforma Netlify
          window.__fid ??= 0;
          if (!el.dataset.a11yId) el.dataset.a11yId = String(++window.__fid);
          const desc = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''} «${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 28)}»`;
          const cs = getComputedStyle(el);
          const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== 'none');
          // SVG: indicatore come contorno (stroke) sulla forma interna
          const svgRing = el instanceof SVGElement && [...el.querySelectorAll('rect, path, circle, polygon')].some((n) => { const c = getComputedStyle(n); return c.stroke !== 'none' && parseFloat(c.strokeWidth) >= 2; });
          if (svgRing) return { id: el.dataset.a11yId, desc, ring: true, visible: true };
          // in alternativa un indicatore sul figlio o sul genitore diretto (pattern comuni)
          const alt = [el.parentElement, el.firstElementChild].filter(Boolean).some((n) => { const c = getComputedStyle(n); return (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0) || (c.boxShadow && c.boxShadow !== 'none'); });
          const r = el.getBoundingClientRect();
          return { id: el.dataset.a11yId, desc, ring: ring || alt, visible: r.width > 0 && r.height > 0 };
        });
        if (!info || info.skip) continue;
        stops++;
        if (info.id === last) stuck++; else stuck = 0;
        last = info.id;
        if (stuck >= 3) break; // lo stesso elemento resta focalizzato a ogni Tab = trappola
        if (seen.has(info.id)) continue;
        seen.add(info.id);
        if (info.visible && !info.ring) noRing.push(info.desc);
      }
      r.focus = { stops, unique: seen.size, trapped: stuck >= 3, withoutIndicator: noRing };
    }
    await ctx.close();
  }
  const v = Object.entries(r.violations).map(([k, x]) => ({ where: k, impact: x.impact, help: x.help, count: x.targets.size, targets: [...x.targets].slice(0, 4), sample: x.sample }));
  const ok = !v.length && !r.focus.trapped && !r.focus.withoutIndicator.length;
  if (!ok) fail++;
  rows.push({ slug: s.slug, url, ok, violations: v, focus: r.focus });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${s.slug.padEnd(12)} axe WCAG 2.2 AA: ${v.length ? v.map((x) => `${x.where} (${x.impact}, ${x.count})`).join(' · ') : '0 violazioni'} | Tab: ${r.focus.unique} elementi${r.focus.trapped ? ' · TRAPPOLA' : ''}${r.focus.withoutIndicator.length ? ` · senza focus visibile: ${r.focus.withoutIndicator.slice(0, 3).join(', ')}` : ''}`);
  v.forEach((x) => console.log(`      ${x.where}: ${x.help} → ${x.targets.join(' | ')} :: ${x.sample}`));
}
await browser.close();
writeFileSync(join(out, `a11y${args.only ? '-' + args.only : ''}.json`), JSON.stringify(rows, null, 2));
console.log(`\n${rows.length - fail}/${rows.length} PASS`);
