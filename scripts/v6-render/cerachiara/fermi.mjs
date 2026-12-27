// immagini fisse per chi ha ridotto il movimento + miniatura: fotografa il disegno vero della pagina
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/')('playwright');
const out = '/tmp/claude-0/s/628897985262/scratchpad/v6/cerachiara/fissi/';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const scatta = async (w, h, nome, css, dove, scala = 1) => {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scala }); await p.goto('http://127.0.0.1:8840/sites/cerachiara/?subito'); await p.addStyleTag({ content: css }); await p.waitForTimeout(3500);
  if (dove) { await p.evaluate((s) => { const e = document.querySelector(s); scrollTo(0, e.getBoundingClientRect().top + scrollY + innerHeight * 0.3); }, dove); await p.waitForTimeout(3000); await p.focus('#versa'); await p.keyboard.down(' '); for (let i = 0; i < 30 && await p.evaluate(() => +document.querySelector('#versa').style.getPropertyValue('--k') < 0.93); i++) await p.waitForTimeout(150); }
  await p.screenshot({ path: `${out}${nome}.png` }); await p.close();
};
await scatta(1440, 810, 'fermo', '.testa,.dice{visibility:hidden!important}');
await scatta(390, 760, 'fermo-p', '.testa,.dice,.apre h1 span:first-child{visibility:hidden!important}', null, 2);
await scatta(1440, 810, 'fermo2', '.testa,.cola__t,.cola__b{opacity:0!important}', '#cola');
await scatta(1200, 750, 'thumb', 'i{}');
await b.close();
