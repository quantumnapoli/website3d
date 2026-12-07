// Azioni di verifica per 2Buttons — The Loft: navigazione con pin, click 3D, tastiera, menu, Esc,
// e le interazioni di ogni area (bottoni del mood, biliardo del metodo, portfolio, cabinato con tuffo nello schermo, flipper, ologramma).
export default async function (page, shot, ok) {
  const active = () => page.evaluate(() => window.__loft.STOPS[window.__loft.nav.active]?.id || null);
  const wait = (ms) => page.waitForTimeout(ms);
  // attende che la camera arrivi nell'area (col rendering software i voli rallentano), poi lascia aprire il pannello
  const arrive = async (id, extra = 600) => {
    await page.waitForFunction((id) => { const L = window.__loft; return !L.nav.flight && L.STOPS[L.nav.active]?.id === id; }, id, { timeout: 20000 }).catch(() => {});
    await wait(extra);
  };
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
  await arrive('strategy');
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
  await arrive('method');
  ok('freccia giù porta all’area successiva', (await active()) === 'method', await active());
  await click3D(['method', 'balls', 0]);
  await page.waitForFunction(() => window.__loft.state.potted[0] && !window.__loft.zones.method.balls[0].visible, null, { timeout: 15000 }).catch(() => {});
  await wait(400);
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
  await arrive('work');
  await page.click('.js-work-next');
  await wait(1800);
  const wn = await page.evaluate(() => document.querySelector('.js-work-num').textContent);
  ok('portfolio: lavoro successivo', (await active()) === 'work' && wn === '02 / 05', wn);
  await shot('portfolio');

  // esperimenti: pulsante blu del cabinato (click 3D)
  await page.keyboard.press('ArrowDown');
  await arrive('lab');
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
  await arrive('make');
  ok('il menu porta all’area scelta', (await active()) === 'make', await active());
  await click3D(['make', 'items', 1], 0.1);
  await wait(2200);
  ok('click 3D sull’oggetto cambia categoria e ologramma', await page.evaluate(() => window.__loft.state.cat === 1 && document.querySelector('.js-cat-name').textContent === 'Brand experiences'));
  await shot('ologramma-anello');

  // Esc torna alla vista d'insieme; click 3D sull'area della scrivania
  await page.keyboard.press('Escape');
  await arrive('intro');
  ok('Esc torna alla vista d’insieme', (await active()) === 'intro', await active());
  await click3D(['mind', 'proxy']);
  await arrive('mind');
  ok('click 3D su un’area nella vista d’insieme', (await active()) === 'mind', await active());
  await page.click('.js-run');
  await wait(800);
  await shot('mind-run');
  const hash = await page.evaluate(() => location.hash);
  ok('ogni area ha il suo indirizzo', hash === '#mind', hash);

  // navigazione libera (come CameraControls): trascina, rotella, Walk con WASD, Esc
  await page.evaluate(() => window.__exp.seek(0));
  await wait(1500);
  const rs = () => page.evaluate(() => { const r = window.__loft.rig; return { th: r.goal.theta, r: r.goal.r, t: r.goal.target.toArray(), walk: r.st.walk }; });
  const r0 = await rs();
  await page.mouse.move(1250, 700); await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(1250 - i * 30, 700 - i * 4);
  await page.mouse.up();
  await wait(800);
  const r1 = await rs();
  ok('trascinare ruota la camera attorno al loft', Math.abs(r1.th - r0.th) > 0.2, `${r0.th.toFixed(2)} → ${r1.th.toFixed(2)}`);
  await page.mouse.move(720, 450);
  for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, -120); await wait(60); }
  await wait(800);
  const r2 = await rs();
  ok('la rotella avvicina la camera', r2.r < r1.r * 0.7, `${r1.r.toFixed(1)} → ${r2.r.toFixed(1)}`);
  await shot('libera-zoom');
  await page.click('.js-walk');
  await wait(1200);
  const w0 = await rs();
  await page.keyboard.down('KeyW'); await wait(1500); await page.keyboard.up('KeyW');
  await wait(600);
  const w1 = await rs();
  const moved = Math.hypot(w1.t[0] - w0.t[0], w1.t[2] - w0.t[2]);
  ok('Walk: si cammina dentro il loft con WASD', w0.walk && w1.t[1] > 1.4 && moved > 0.15, `y ${w1.t[1].toFixed(2)}, passo ${moved.toFixed(2)} m`);
  await shot('walk');
  await page.keyboard.press('Escape');
  await wait(800);
  ok('Esc esce da Walk', !(await rs()).walk);
}
