// Azioni di verifica per TEMPESTA: la console meteorologica agisce sugli stessi parametri che lo scroll interpola.
//  1. apre la console dalla sua battuta, porta i sei cursori verso la tempesta e controlla (window.__exp.debug)
//     che i parametri della scena siano cambiati davvero;
//  2. preme "Calma" e controlla che la scena torni calma con una transizione morbida;
//  3. preme "Restituisci allo scroll" e controlla che i parametri tornino quelli di p;
//  4. controlla la tastiera (Esc chiude e riporta il fuoco) e il tasto sempre presente nella fascia in alto;
//  5. controlla la striscia sinottica: un glifo porta alla sua battuta e resta acceso un glifo solo per volta,
//     anche con il puntatore lasciato fermo sul glifo appena premuto.
export default async function (page, shot, ok) {
  const dbg = () => page.evaluate(() => ({ params: window.__exp.debug.params, scroll: window.__exp.debug.scroll, console: window.__exp.debug.console, strikes: window.__exp.debug.lightning.count }));
  const near = (a, b, tol) => Object.keys(a).every((k) => Math.abs(a[k] - b[k]) <= tol);
  const fmt = (o) => Object.entries(o).map(([k, v]) => `${k} ${(+v).toFixed(2)}`).join(' · ');

  // battuta della console: mare calmo all'alba
  await page.evaluate(async () => {
    const [a, b] = window.__exp.timeline.range('console');
    window.__exp.seek(a + (b - a) * 0.5);
    await new Promise((r) => setTimeout(r, 900));
  });
  const start = await dbg();
  ok('console: a riposo la scena segue lo scroll', !start.console.active && near(start.params, start.scroll, 0.002), fmt(start.params));

  await page.click('[data-console-open]');
  await page.waitForTimeout(700);
  const opened = await page.evaluate(() => ({ open: document.querySelector('#console-panel').classList.contains('is-open'), inert: document.querySelector('#console-panel').inert, expanded: document.querySelector('[data-console-toggle]').getAttribute('aria-expanded') }));
  ok('console: il pannello si apre dalla battuta', opened.open && !opened.inert && opened.expanded === 'true', JSON.stringify(opened));

  // i sei cursori verso la tempesta (eventi input reali sui range)
  const storm = { wind: 0.9, cloud: 0.92, precip: 0.85, turb: 0.8, light: 0.42, elec: 0.9 };
  for (const [k, v] of Object.entries(storm)) {
    await page.evaluate(([k, v]) => {
      const el = document.querySelector(`input[data-param="${k}"]`);
      el.value = String(Math.round(v * 100));
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, [k, v]);
  }
  await page.waitForTimeout(3200);
  const s1 = await dbg();
  ok('console: i cursori cambiano i parametri della scena', s1.console.active && s1.console.mix > 0.95 && near(s1.params, storm, 0.03), `${fmt(s1.params)} · mix ${s1.console.mix}`);
  ok('console: lo scroll sotto non è cambiato', near(s1.scroll, start.scroll, 0.002), fmt(s1.scroll));
  const outputs = await page.evaluate(() => [...document.querySelectorAll('output[data-val]')].map((o) => o.textContent.trim()).join(' '));
  ok('console: i valori accanto ai cursori sono aggiornati', /90/.test(outputs) && /92/.test(outputs), outputs);
  await shot('console-tempesta');

  // "Calma": transizione morbida verso il preset
  await page.click('[data-preset="calma"]');
  await page.waitForTimeout(450);
  const mid = await dbg();
  await page.waitForTimeout(3200);
  const s2 = await dbg();
  const calma = { wind: 0.08, cloud: 0.2, precip: 0, turb: 0.12, light: 0.62, elec: 0 };
  ok('console: "Calma" riporta la scena alla calma', near(s2.params, calma, 0.03), fmt(s2.params));
  ok('console: la transizione del preset è morbida (valori intermedi)', mid.params.wind < storm.wind - 0.02 && mid.params.wind > calma.wind + 0.02, `vento a 450 ms ${mid.params.wind}`);
  await shot('console-calma');

  // "Tempesta" poi Esc: il pannello si chiude, il fuoco torna al tasto, i parametri restano dell'utente
  await page.click('[data-preset="tempesta"]');
  await page.waitForTimeout(3000);
  const s3 = await dbg();
  ok('console: "Tempesta" porta la scena alla tempesta', s3.params.wind > 0.85 && s3.params.elec > 0.8 && s3.params.cloud > 0.85, fmt(s3.params));
  await page.waitForTimeout(2600);
  const s3b = await dbg();
  ok('console: con l\'attività elettrica alta cadono fulmini', s3b.strikes > s2.strikes, `${s2.strikes} → ${s3b.strikes}`);
  await shot('console-preset-tempesta');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  const closed = await page.evaluate(() => ({ open: document.querySelector('#console-panel').classList.contains('is-open'), inert: document.querySelector('#console-panel').inert, focus: document.activeElement ? (document.activeElement.getAttribute('data-console-open') !== null || document.activeElement.getAttribute('data-console-toggle') !== null) : false }));
  ok('console: Esc chiude il pannello e riporta il fuoco', !closed.open && closed.inert && closed.focus, JSON.stringify(closed));

  // il tasto sempre presente riapre; "Restituisci allo scroll" rende i comandi al racconto
  await page.click('[data-console-toggle]');
  await page.waitForTimeout(600);
  await page.click('[data-release]');
  // il ritorno è smorzato sul tempo della scena: con la GPU software i frame sono lunghi, quindi si aspetta l'arrivo
  await page.waitForFunction(() => window.__exp.debug.console.mix === 0, null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(400);
  const s4 = await dbg();
  ok('console: "Restituisci allo scroll" riporta i parametri a quelli di p', !s4.console.active && s4.console.mix === 0 && near(s4.params, s4.scroll, 0.002) && near(s4.scroll, start.scroll, 0.002), `${fmt(s4.params)} · mix ${s4.console.mix}`);
  await shot('console-restituita');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);

  // navigazione sinottica: un glifo porta alla sua battuta
  await page.click('[data-goto="aurora"]');
  await page.waitForTimeout(2600);
  const beat = await page.evaluate(() => ({ id: window.__exp.timeline.active && window.__exp.timeline.active.id, current: document.querySelector('[data-goto][aria-current]') && document.querySelector('[data-goto][aria-current]').dataset.goto }));
  ok('striscia sinottica: il glifo porta alla battuta', beat.id === 'aurora' && beat.current === 'aurora', JSON.stringify(beat));
  await shot('sinottica-aurora');

  // finale: "Ricomincia" riporta all'inizio
  await page.evaluate(async () => { window.__exp.seek(1); await new Promise((r) => setTimeout(r, 1100)); });
  await shot('finale');
  // il puntatore è rimasto fermo sul glifo dell'aurora dopo il click: nel finale deve essere acceso un glifo solo
  // (acceso = più chiaro dello stato di riposo, quindi conta anche l'evidenza al passaggio)
  const lit = await page.evaluate(() => [...document.querySelectorAll('[data-goto]')].filter((b) => {
    const c = getComputedStyle(b).color.match(/[\d.]+/g).map(Number);
    return (c.length < 4 ? 1 : c[3]) > 0.7;
  }).map((b) => `${b.dataset.goto}${b.getAttribute('aria-current') ? ' (corrente)' : ''}`));
  ok('striscia sinottica: nel finale è acceso un glifo solo', lit.length === 1 && /corrente/.test(lit[0]), lit.join(', '));
  const fin = await page.evaluate(() => ({ end: document.documentElement.classList.contains('is-end'), note: getComputedStyle(document.querySelector('.concept-note')).opacity }));
  ok('finale: nota di concept visibile', fin.end && +fin.note > 0.9, JSON.stringify(fin));
  await page.click('[data-restart]');
  await page.waitForTimeout(2600);
  const top = await page.evaluate(() => ({ p: window.__exp.timeline.p, y: window.scrollY }));
  ok('finale: "Ricomincia" riporta all\'hero', top.p < 0.02, JSON.stringify(top));
}
