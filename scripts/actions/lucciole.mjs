// Prove specifiche di Lucciole: scelta della stanza (pulsantiera e finestra), ingresso, luce in camera, ritorno.
export default async (page, shot, ok) => {
  const at = async (id, u, wait) => { await page.evaluate(([i, v]) => { const [a, b] = window.__exp.timeline.range(i); window.__exp.seek(a + (b - a) * v); }, [id, u]); await page.waitForTimeout(wait); };
  const st = () => page.evaluate(() => ({ chosen: window.__lucciole.chosen, on: [...window.__lucciole.on], door: window.__lucciole.door.rotation.y, beat: document.body.dataset.beat, name: document.querySelector('[data-room-name]').textContent }));

  await at('accendi', .12, 1500);
  await page.click('.keys button[aria-label^="Fucsia"]'); await page.waitForTimeout(2600);
  let s = await st();
  ok('la pulsantiera accende la finestra scelta', s.chosen === 8 && s.on[8] > .8 && s.on[1] < .1, `Fucsia ${s.on[8].toFixed(2)}, Menta ${s.on[1].toFixed(2)}`);
  await shot('scelta-fucsia');

  // clic diretto sulla finestra Corallo (in alto a sinistra), proiettata sullo schermo
  const [x, y] = await page.evaluate(() => { const c = window.__exp.stage.camera, v = c.position.clone().set(-3.1, 6.7, .3).project(c); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
  await page.mouse.move(x, y); await page.waitForTimeout(200); await page.mouse.click(x, y); await page.waitForTimeout(600);
  s = await st(); ok('il clic su una finestra sceglie la stanza', s.chosen === 6 && s.name === 'Corallo', s.name);

  await at('apri', .75, 900); s = await st();
  ok('la facciata si apre', s.door < -1.7, s.door.toFixed(2)); await shot('facciata-aperta');

  await at('stanza', .75, 1200); s = await st();
  ok('in camera la facciata è richiusa', Math.abs(s.door) < .02); await shot('camera-leggo');
  await page.click('[data-mode="dormo"]'); await page.waitForTimeout(2200); s = await st();
  ok('con "Dormo" la lampada si spegne', s.on[6] < .05, s.on[6].toFixed(2)); await shot('camera-dormo');
  await page.click('[data-mode="leggo"]'); await page.waitForTimeout(1600); s = await st();
  ok('con "Leggo" si riaccende', s.on[6] > .9, s.on[6].toFixed(2));

  await at('mattina', .95, 1200); s = await st();
  ok('di mattina le luci sono spente', s.on.every((v) => v < .02));
  ok('il saluto ricorda la stanza', (await page.textContent('[data-room-word]')) === 'Corallo'); await shot('mattina');
  await page.click('[data-back]'); await page.waitForTimeout(6500); s = await st();
  ok('si torna a scegliere', s.beat === 'accendi', s.beat);
};
