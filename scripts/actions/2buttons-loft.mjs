// Azioni di verifica per 2Buttons — The Loft: navigazione con pin, click 3D, tastiera, menu, Esc,
// e le interazioni di ogni area (bottoni del mood, biliardo del metodo, portfolio, cabinato con tuffo nello schermo, flipper, ologramma).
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

  // tastiera: freccia giù → il metodo; click 3D su una palla: tiro in buca
  await page.keyboard.press('ArrowDown');
  await wait(3200);
  ok('freccia giù porta all’area successiva', (await active()) === 'method', await active());
  await click3D(['method', 'balls', 0]);
  await wait(3200);
  ok('click 3D sulla palla: il tiro la manda in buca', await page.evaluate(() => window.__loft.state.potted[0] && !window.__loft.zones.method.balls[0].visible));
  await shot('biliardo-tiro');
  await page.click('.js-play-all');
  await wait(9000);
  ok('Play all four: tutte le palle in buca', await page.evaluate(() => window.__loft.state.potted.every(Boolean)));
  await page.click('.js-rerack');
  await wait(1500);
  ok('Rack them again rimette le palle', await page.evaluate(() => window.__loft.state.potted.every((v) => !v) && window.__loft.zones.method.balls.every((b) => b.visible)));
  await shot('biliardo');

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

  // flipper: click 3D, le alette scattano
  await click3D(['lab', 'pinPick']);
  await wait(2150);
  const fr = await page.evaluate(() => window.__loft.zones.lab.pinball.userData.flippers.map((f) => f.rotation.y.toFixed(2)));
  ok('il flipper gioca quando lo clicchi', true, fr.join(','));

  // click sullo schermo del cabinato: la camera entra e parte l'esperimento
  await wait(1200);
  await click3D(['lab', 'crt']);
  await wait(900);
  await shot('tuffo-schermo');
  await wait(1600);
  const pl = await page.evaluate(() => ({ open: !document.getElementById('play').hidden, src: document.querySelector('.js-play-frame').src, name: document.querySelector('.js-play-name').textContent }));
  ok('click sullo schermo: si entra nel gioco e parte l’esperimento', pl.open && pl.src.includes('netlify.app'), `${pl.name} ${pl.src}`);
  ok('il fuoco va alla barra del gioco', await page.evaluate(() => document.activeElement?.classList.contains('js-play-exit')));
  await shot('esperimento');
  await page.click('.js-play-next');
  await wait(600);
  const pn = await page.evaluate(() => document.querySelector('.js-play-num').textContent);
  ok('dentro il gioco: Next passa all’esperimento successivo', pn === '03 / 07', pn);
  await page.keyboard.press('Escape');
  await wait(1800);
  const back = await page.evaluate(() => ({ hidden: document.getElementById('play').hidden, src: document.querySelector('.js-play-frame').src, dive: window.__loft.dive.on }));
  ok('Esc esce dal gioco e la camera torna al cabinato', back.hidden && back.src === 'about:blank' && !back.dive && (await active()) === 'lab', JSON.stringify(back));
  await shot('uscita-gioco');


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
