// Fotografa i nove manifesti. uso: node componi.cjs <cartella con g/ e caratteri/> <cartella di uscita>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const [, , da, a] = process.argv, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2300, height: 2800 } });
  const f = path.join(da, 'manifesti.html'); fs.copyFileSync(path.join(__dirname, 'manifesti.html'), f);
  await p.goto('file://' + path.resolve(f), { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
  for (const e of await p.$$('article')) await e.screenshot({ path: path.join(a, (await e.getAttribute('id')) + '.png') });
  await b.close();
})();
