// Azioni di verifica per STRATUM: la sezione interattiva e la navigazione lungo la carota di profondità.
//  1. porta la timeline nella battuta "sezione" e controlla che il pannello dei comandi sia attivo;
//  2. sposta il taglio (evento input reale sul cursore, poi tastiera) e controlla in window.__exp.debug che il piano
//     di taglio sia sceso davvero e che la lettura descriva lo strato che affiora;
//  3. accende le onde sismiche con il tasto e controlla che siano attive e che il tempo dei fronti avanzi;
//  4. sposta l'ipocentro con il tasto e con un clic sulla sezione (raycast), ruota la vista con il tasto freccia;
//  5. spegne tutto e controlla che la scena torni com'era;
//  6. salta a una zona dalla carota e torna in superficie con "Ricomincia".
export default async function (page, shot, ok) {
  const dbg = () => page.evaluate(() => {
    const d = window.__exp.debug;
    return {
      p: window.__exp.timeline.p, cutY: d.cutY, top: d.state.lab.topY, cutT: d.state.lab.cutT, labK: d.state.labK,
      waves: d.waves, uWaveOn: d.uniforms.waves.uWaveOn.value, yaw: d.state.lab.yaw, yawT: d.state.lab.yawT,
      out: document.querySelector('[data-cut-out]').textContent, pressed: document.querySelector('[data-waves]').getAttribute('aria-pressed'),
      live: document.querySelector('#sezione').classList.contains('is-live'),
    };
  });
  const seekBeat = (id, k) => page.evaluate(async ([id, k]) => {
    const b = window.__exp.timeline.beats.find((x) => x.id === id);
    window.__exp.seek(b.start + (b.end - b.start) * k);
    await new Promise((r) => setTimeout(r, 900));
  }, [id, k]);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  // 1. dentro la sezione interattiva
  await page.evaluate(() => window.__exp.debug.whenDeep);
  await seekBeat('sezione', 0.5);
  const start = await dbg();
  ok('sezione: comandi attivi, nessun taglio', start.live && start.labK > 0.99 && start.cutY >= start.top - 0.01 && start.waves.on === false, `labK ${start.labK.toFixed(2)} · piano ${start.cutY.toFixed(2)} · «${start.out}»`);
  await shot('sezione-prima');

  // 2. taglio: evento input reale sul cursore
  await page.evaluate(() => {
    const el = document.querySelector('#cut');
    el.value = '55';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForFunction(() => { const s = window.__exp.debug.state.lab; return Math.abs(s.cutS - s.cutT) < 0.002; }, null, { timeout: 20000 }).catch(() => {});
  const cut = await dbg();
  ok('taglio: il piano scende e la lettura cambia', cut.cutY < start.cutY - 3 && Math.abs(cut.cutT - 0.55) < 0.001 && cut.out !== start.out && /affiora/.test(cut.out), `piano ${start.cutY.toFixed(2)} → ${cut.cutY.toFixed(2)} · «${cut.out}»`);
  await shot('sezione-taglio');

  // …e da tastiera: il cursore è un range nativo, le frecce lo muovono
  await page.focus('#cut');
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => { const s = window.__exp.debug.state.lab; return s.cutT > 0.58 && Math.abs(s.cutS - s.cutT) < 0.002; }, null, { timeout: 20000 }).catch(() => {});
  const key = await dbg();
  ok('taglio: funziona da tastiera', key.cutT > cut.cutT + 0.03 && key.cutY < cut.cutY - 0.2, `taglio ${Math.round(cut.cutT * 100)} → ${Math.round(key.cutT * 100)} · piano ${key.cutY.toFixed(2)}`);

  // 3. onde sismiche
  // (su GPU software i fotogrammi sono pochi e il passo di tempo è limitato: si aspetta la condizione, non un tempo fisso)
  await page.click('[data-waves]');
  await page.waitForFunction(() => window.__exp.debug.waves.k > 0.9, null, { timeout: 20000 }).catch(() => {});
  const w1 = await dbg();
  await page.waitForFunction((t) => window.__exp.debug.waves.t > t + 0.25, w1.waves.t, { timeout: 20000 }).catch(() => {});
  const w2 = await dbg();
  ok('onde: attive e in avanzamento', w2.waves.on === true && w2.pressed === 'true' && w2.waves.k > 0.9 && w2.uWaveOn > 0.9 && w2.waves.t > w1.waves.t + 0.25, `intensità ${w2.waves.k.toFixed(2)} · tempo ${w1.waves.t.toFixed(2)} → ${w2.waves.t.toFixed(2)} s`);
  await shot('sezione-onde');

  // 4. ipocentro: tasto (percorso da tastiera) e clic sulla sezione (raycast sul solido tagliato)
  await page.click('[data-hypo]');
  await page.waitForTimeout(500);
  const h1 = await dbg();
  ok('ipocentro: il tasto lo sposta', dist(h1.waves.hypo, w2.waves.hypo) > 1 && h1.waves.t < w2.waves.t, `${w2.waves.hypo.map((v) => v.toFixed(1))} → ${h1.waves.hypo.map((v) => v.toFixed(1))}`);
  const size = page.viewportSize();
  await page.mouse.click(Math.round(size.width * 0.6), Math.round(size.height * 0.55));
  await page.waitForTimeout(600);
  const h2 = await dbg();
  ok('ipocentro: un clic sulla sezione lo sposta', dist(h2.waves.hypo, h1.waves.hypo) > 0.5, `${h1.waves.hypo.map((v) => v.toFixed(1))} → ${h2.waves.hypo.map((v) => v.toFixed(1))}`);
  await page.click('[data-orbit="1"]');
  await page.waitForFunction(() => { const l = window.__exp.debug.state.lab; return Math.abs(l.yawT) > 0.1 && Math.abs(l.yaw - l.yawT) < 0.03; }, null, { timeout: 20000 }).catch(() => {});
  const o = await dbg();
  ok('vista: il tasto la ruota', Math.abs(o.yawT - h2.yawT) > 0.1 && Math.abs(o.yaw - o.yawT) < 0.03, `rotazione ${h2.yaw.toFixed(2)} → ${o.yaw.toFixed(2)} rad`);
  await shot('sezione-ipocentro-ruotata');

  // 5. tutto spento: la scena torna com'era
  await page.click('[data-orbit="-1"]');
  await page.click('[data-waves]');
  await page.evaluate(() => {
    const el = document.querySelector('#cut');
    el.value = '0';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForFunction(() => { const d = window.__exp.debug; return d.waves.k < 0.05 && d.cutY >= d.state.lab.topY - 0.01; }, null, { timeout: 20000 }).catch(() => {});
  const off = await dbg();
  ok('sezione: onde spente e taglio azzerato', off.waves.on === false && off.waves.k < 0.05 && off.cutY >= off.top - 0.01 && off.pressed === 'false' && /Nessuno/.test(off.out), `intensità ${off.waves.k.toFixed(3)} · piano ${off.cutY.toFixed(2)}`);

  // 6. navigazione: salto dalla carota, poi "Ricomincia" dal finale
  await page.click('a.core__seg[href="#cristalli"]');
  await page.waitForFunction(() => document.body.dataset.beat === 'cristalli' && Math.abs(window.__exp.timeline.velocity) < 0.002, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(600);
  const nav = await page.evaluate(() => ({ beat: document.body.dataset.beat, p: window.__exp.timeline.p, current: (document.querySelector('.core__seg[aria-current]') || {}).hash }));
  ok('carota: il salto porta alla zona scelta', nav.beat === 'cristalli' && nav.current === '#cristalli', `battuta ${nav.beat} · p ${nav.p.toFixed(3)}`);
  await shot('salto-cristalli');

  await page.evaluate(async () => { window.__exp.seek(1); await new Promise((r) => setTimeout(r, 1200)); });
  await shot('finale');
  await page.click('[data-restart]');
  await page.waitForFunction(() => window.__exp.timeline.p < 0.004, null, { timeout: 20000 }).catch(() => {});
  const back = await page.evaluate(() => ({ p: window.__exp.timeline.p, beat: document.body.dataset.beat }));
  ok('finale: "Ricomincia" riporta in superficie', back.p < 0.004 && back.beat === 'superficie', `p ${back.p.toFixed(4)} · battuta ${back.beat}`);
}
