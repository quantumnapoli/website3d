// Azioni di verifica per 2Buttons — The Loft: navigazione con pin, click 3D, tastiera, menu, Esc,
// e le interazioni di ogni area (bottoni del mood, carte del metodo, schermo del portfolio, cabinato, ologramma).
export default async function (page, shot, ok) {
  const active = () => page.evaluate(() => window.__loft.STOPS[window.__loft.nav.active]?.id || null);
  const wait = (ms) => page.waitForTimeout(ms);
  const click3D = async (path, dy = 0) => {
    const xy = await page.evaluate(([path, dy]) => {
      let o = window.__loft.zones;
      for (const k of path) o = o[k];
      return window.__loft.screenOf(o, dy);
    }, [path, dy]);
    await page.mouse.click(xy[0], xy[1]);
    return xy;
  };

  // vista d'insieme → click sul pin 03
  await page.evaluate(() => window.__exp.seek(0));
  await wait(1200);
  await page.click('.pin[data-go="strategy"]');
  await wait(3600);
  ok('il pin porta la camera nell’area', (await active()) === 'strategy', await active());
  await shot('pin-strategy');

  // bottone blu sul muro (click 3D)
  await click3D(['strategy', 'buttons', 1]);
  await wait(1500);
  const mood = await page.evaluate(() => document.documentElement.dataset.mood);
  ok('il bottone blu del logo cambia il mood della stanza', mood === 'blue', mood);
  await shot('mood-blu');

  // tastiera: freccia giù → il metodo; click 3D su una carta
  await page.keyboard.press('ArrowDown');
  await wait(3200);
  ok('freccia giù porta all’area successiva', (await active()) === 'method', await active());
  await click3D(['method', 'cards', 0]);
  await wait(1400);
  ok('click 3D gira la carta', await page.evaluate(() => window.__loft.state.flipped[0]));
  await page.click('.js-flip-all');
  await wait(1800);
  await shot('carte');

  // portfolio: schermo e avanti
  await page.keyboard.press('ArrowDown');
  await wait(3400);
  await page.click('.js-work-next');
  await wait(1800);
  const wn = await page.evaluate(() => document.querySelector('.js-work-num').textContent);
  ok('portfolio: lavoro successivo', (await active()) === 'work' && wn === '02 / 05', wn);
  await shot('portfolio');

  // esperimenti: pulsante blu del cabinato (click 3D)
  await page.keyboard.press('ArrowDown');
  await wait(3600);
  await click3D(['lab', 'buttons', 1]);
  await wait(2200);
  const ln = await page.evaluate(() => document.querySelector('.js-lab-num').textContent);
  ok('cabinato: il pulsante blu passa all’esperimento successivo', (await active()) === 'lab' && ln === '02 / 07', ln);
  await shot('cabinato');

  // menu → What we make, poi click 3D sull'anello
  await page.click('.js-menu');
  await wait(500);
  await page.click('.menu [data-go="make"]');
  await wait(3800);
  ok('il menu porta all’area scelta', (await active()) === 'make', await active());
  await click3D(['make', 'items', 1], 0.1);
  await wait(2200);
  ok('click 3D sull’oggetto cambia categoria e ologramma', await page.evaluate(() => window.__loft.state.cat === 1 && document.querySelector('.js-cat-name').textContent === 'Brand experiences'));
  await shot('ologramma-anello');

  // Esc torna alla vista d'insieme; click 3D sull'area della scrivania
  await page.keyboard.press('Escape');
  await wait(3600);
  ok('Esc torna alla vista d’insieme', (await active()) === 'intro', await active());
  await click3D(['mind', 'proxy']);
  await wait(3600);
  ok('click 3D su un’area nella vista d’insieme', (await active()) === 'mind', await active());
  await page.click('.js-run');
  await wait(800);
  await shot('mind-run');
  const hash = await page.evaluate(() => location.hash);
  ok('ogni area ha il suo indirizzo', hash === '#mind', hash);
}
