// Fotogrammi fermi (movimento ridotto) e miniatura, presi dalla pagina stessa. Uso: node fermi.mjs <cartella png>
import { createRequire } from 'module'; const { chromium } = createRequire('/opt/')('playwright'); const out = process.argv[2];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), url = 'http://127.0.0.1:8840/sites/biancacava/';
let p = await b.newPage({ viewport: { width: 1200, height: 750 }, reducedMotion: 'reduce' }); p.setDefaultTimeout(120000);
await p.goto(url); await p.waitForTimeout(12000); await p.screenshot({ path: `${out}/thumb.png` }); await p.close();
if (process.argv[3]) { await b.close(); process.exit(); }
p = await b.newPage({ viewport: { width: 1100, height: 720 } }); p.setDefaultTimeout(120000); await p.goto(url); await p.waitForTimeout(7000); await p.addStyleTag({ content: '.voci,.fessura{display:none!important}' });
for (const [k, T] of [['blocco', 5.2], ['libro', 6.7], ['tavolo', 8.7], ['lavabo', 10.2], ['scala', 11.85]]) {
  await p.evaluate((T) => { const v = document.querySelector('#viaggio'); scrollTo(0, (v.offsetHeight - innerHeight) * T / 11.9); }, T); await p.waitForTimeout(14000); await p.screenshot({ path: `${out}/${k}.png` });
}
await b.close();
