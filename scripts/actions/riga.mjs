// Prove specifiche di Riga: testo in rilievo, sguardo che segue, tasto finale.
export default async (page, shot, ok) => {
  const at = async (p, wait = 700) => { await page.evaluate((v) => window.__exp.seek(v), p); await page.waitForTimeout(wait); };

  await at(0.14);
  const box = page.viewportSize();
  await page.mouse.move(box.width * .92, box.height * .12, { steps: 4 });
  await page.waitForTimeout(700);
  await shot('sguardo-alto');
  await page.mouse.move(box.width * .5, box.height * .9, { steps: 4 });
  await page.waitForTimeout(700);
  await shot('sguardo-basso');

  await at(0.83);
  const input = page.locator('#riga-testo');
  await input.fill('ciao nonna');
  await page.waitForTimeout(500);
  ok('il campo accetta il testo', (await input.inputValue()) === 'ciao nonna');
  await input.press('Enter');
  ok('invio non ricarica la pagina', await page.evaluate(() => !!window.__exp?.ready && location.search === ''));
  await shot('testo');

  await at(0.99, 900);
  ok('il finale mostra il tasto per ricominciare', await page.locator('.copy--night .btn').isVisible());
  ok('i comandi cambiano colore di notte', await page.evaluate(() => document.body.classList.contains('is-night')));
};
