// Azioni di verifica per VISCERA: editor del DNA (tre cursori, mutazione, ripristino), membrana che si
// ferisce e si richiude, reazione dell'organismo al puntatore, scala degli ingrandimenti, finale, fondo pagina
// (la nota di concept non copre i pulsanti) e "Ricomincia".
// Ogni controllo legge lo stato vero della scena da window.__exp.debug: numero di cellule, uniform, sequenza.
export default async function (page, shot, ok) {
  const local = (id, t) => page.evaluate(([id, t]) => {
    const [a, b] = window.__exp.timeline.range(id);
    return a + (b - a) * t;
  }, [id, t]);
  const seek = async (p, wait = 900) => {
    await page.evaluate((p) => window.__exp.seek(p), p);
    await page.waitForTimeout(wait);
  };
  const state = () => page.evaluate(() => {
    const d = window.__exp.debug;
    return { ...d.organism, genome: { ...d.genome }, sequence: d.sequence, scene: d.scene, loaded: [...d.loaded] };
  });

  // tutti i moduli tardivi pronti: da qui in poi nessuna scena è sostituita dal mezzo
  await page.evaluate(() => window.__exp.whenLoaded());
  const loaded = await page.evaluate(() => window.__exp.debug.loaded.length);
  ok('moduli tardivi caricati (6 scene)', loaded === 6, `${loaded}`);

  // ── editor del DNA ───────────────────────────────────────────────────────────────────────────
  await seek(await local('dna', 0.5), 1600);
  const before = await state();
  await shot('editor-prima');

  // Struttura: clic vero sulla traccia del cursore, al 92%
  const box = await page.locator('#gene-structure').boundingBox();
  await page.mouse.click(box.x + box.width * 0.92, box.y + box.height / 2);
  // Crescita: tastiera, fino al minimo. Luminosità: tastiera, fino al massimo.
  await page.focus('#gene-growth');
  await page.keyboard.press('Home');
  await page.focus('#gene-luminosity');
  await page.keyboard.press('End');
  await page.waitForTimeout(2200);
  const after = await state();
  await shot('editor-dopo');

  ok('cursore Struttura (clic sulla traccia): il gene cambia', after.genome.structure > 0.8, `${before.genome.structure} → ${after.genome.structure}`);
  ok('Struttura cambia la topologia e i vasi (uniform uTube, uK)', after.tube > before.tube + 0.3 && after.topology !== before.topology && Math.abs(after.k - before.k) > 0.01,
    `topologia ${before.topology} → ${after.topology}, uTube ${before.tube} → ${after.tube}, uK ${before.k} → ${after.k}`);
  ok('cursore Crescita (tastiera): cambia il numero di cellule', after.cells < before.cells && after.cells >= 1, `${before.cells} → ${after.cells} cellule`);
  ok('cursore Luminosità (tastiera): cambia uGlow', after.glow > before.glow * 1.3, `uGlow ${before.glow} → ${after.glow}`);
  ok('la sequenza di basi segue il genoma', after.sequence !== before.sequence && /^ATG[ACGT]{12}TAA$/.test(after.sequence), `${before.sequence} → ${after.sequence}`);
  const readout = await page.evaluate(() => [...document.querySelectorAll('[data-genome] output')].map((o) => o.textContent).join(' | '));
  ok('le letture accanto ai cursori sono aggiornate', readout.includes(`${after.cells} cellul`) && readout.includes('100%') && /ramificazione/.test(readout), readout);

  // mutazione casuale: tre valori nuovi, lontani dai precedenti
  await page.click('[data-mutate]');
  await page.waitForTimeout(2600);
  const mutated = await state();
  await shot('editor-mutazione');
  const moved = ['structure', 'growth', 'luminosity'].map((g) => Math.abs(mutated.genome[g] - after.genome[g]));
  ok('mutazione casuale: i tre geni cambiano', moved.every((d) => d >= 0.2), moved.map((d) => d.toFixed(2)).join(', '));
  ok('mutazione casuale: organismo e sequenza cambiano', mutated.sequence !== after.sequence && (mutated.cells !== after.cells || Math.abs(mutated.glow - after.glow) > 0.05 || Math.abs(mutated.k - after.k) > 0.005),
    `${mutated.sequence}, ${mutated.cells} cellule, uGlow ${mutated.glow}`);

  // ripristino
  await page.click('[data-reset]');
  await page.waitForTimeout(2600);
  const reset = await state();
  ok('ripristina riporta il genoma iniziale', Math.abs(reset.genome.structure - 0.1) < 0.005 && Math.abs(reset.genome.growth - 0.78) < 0.005 && Math.abs(reset.genome.luminosity - 0.55) < 0.005 && reset.sequence === before.sequence,
    JSON.stringify(reset.genome));

  // ── membrana: il puntatore la ferisce, lei si richiude ───────────────────────────────────────
  await seek(await local('rigenera', 0.5), 1200);
  const m0 = await page.evaluate(() => ({ ...window.__exp.debug.membrane }));
  for (let i = 0; i <= 24; i++) {
    await page.mouse.move(380 + i * 28, 300 + Math.sin(i * 0.5) * 90);
    await page.waitForTimeout(45);
  }
  await page.waitForTimeout(500);
  const m1 = await page.evaluate(() => ({ ...window.__exp.debug.membrane }));
  await shot('membrana-ferita');
  ok('il puntatore ferisce la membrana', m1.total >= m0.total + 3 && m1.open >= 3, `ferite ${m0.total} → ${m1.total}, aperte ${m1.open}`);
  await page.waitForTimeout(6200);
  const m2 = await page.evaluate(() => ({ ...window.__exp.debug.membrane, text: document.querySelector('[data-healed]').textContent }));
  await shot('membrana-richiusa');
  ok('le ferite si richiudono da sole', m2.healed > m1.healed && Number(m2.text) === m2.healed, `richiuse ${m1.healed} → ${m2.healed}, lettura "${m2.text}"`);

  // ── hero: la membrana reagisce alla vicinanza del puntatore ──────────────────────────────────
  await seek(0.06, 1200);
  await page.mouse.move(60, 820);
  await page.waitForTimeout(700);
  const xy = await page.evaluate(() => {
    const st = window.__exp.stage;
    const v = st.camera.position.clone().set(0, 0, 0).project(st.camera);
    return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
  });
  for (let i = 0; i < 8; i++) { await page.mouse.move(xy[0] - 40 + i * 6, xy[1] + 20 - i * 3); await page.waitForTimeout(60); }
  await page.waitForTimeout(900);
  const touch = await page.evaluate(() => window.__exp.debug.organism.touch);
  await shot('hero-contatto');
  ok('la membrana reagisce al puntatore', touch > 0.5, `forza del contatto ${touch}`);

  // ── scala degli ingrandimenti: un clic porta alla battuta ────────────────────────────────────
  await page.click('[data-goto="tessuti"]');
  await page.waitForTimeout(3600);
  const nav = await page.evaluate(() => ({ p: window.__exp.timeline.p, r: window.__exp.timeline.range('tessuti'), cur: document.querySelector('[data-goto][aria-current]')?.dataset.goto, scene: window.__exp.debug.scene }));
  await shot('navigazione-tessuti');
  ok('la scala degli ingrandimenti porta alla battuta', nav.p > nav.r[0] && nav.p < nav.r[1] && nav.cur === 'tessuti' && nav.scene === 'tunnel', `p ${nav.p.toFixed(3)} in [${nav.r.map((v) => v.toFixed(3))}], scena ${nav.scene}`);

  // ── finale: il logo si compone, "Ricomincia" riporta all'inizio ──────────────────────────────
  await seek(1, 2200);
  const fin = await page.evaluate(() => ({ ...window.__exp.debug.finale, vis: getComputedStyle(document.querySelector('[data-restart]')).visibility, v: parseFloat(document.querySelector('.copy--end').style.getPropertyValue('--v')) }));
  await shot('finale-logo');
  ok('finale: particelle ricomposte nel logo, chiusura visibile', fin.progress === 1 && fin.particles > 5000 && fin.vis === 'visible' && fin.v > 0.95, JSON.stringify(fin));

  // ── fondo pagina: la nota di concept entra dopo p = 1 e non deve coprire i pulsanti della chiusura.
  // Si prova a finestra larga e a larghezza da telefono, dove la nota è più alta dello spazio sotto i pulsanti.
  const vp = page.viewportSize();
  const atBottom = () => page.evaluate(async () => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((r) => setTimeout(r, 900));
    const b = document.querySelector('[data-restart]'), r = b.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const note = document.querySelector('.concept-note').getBoundingClientRect();
    return { free: el === b, gap: Math.round(note.top - r.bottom), rest: Math.round(document.documentElement.scrollHeight - innerHeight - scrollY) };
  });
  const wide = await atBottom();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(700);
  const narrow = await atBottom();
  await shot('fondo-pagina-stretto');
  await page.setViewportSize(vp);
  await page.waitForTimeout(700);
  ok('a fondo pagina la nota di concept non copre "Ricomincia" (finestra larga e stretta)',
    wide.free && narrow.free && wide.gap >= 8 && narrow.gap >= 8 && wide.rest === 0 && narrow.rest === 0,
    `libero ${wide.free}/${narrow.free}, distanza dalla nota ${wide.gap}px / ${narrow.gap}px`);

  await seek(1, 1200);
  await page.click('[data-restart]');
  await page.waitForTimeout(4200);
  const back = await page.evaluate(() => ({ p: window.__exp.timeline.p, cells: window.__exp.debug.organism.cells }));
  await shot('ricomincia');
  ok('"Ricomincia" riporta all\'inizio con la coltura da capo', back.p < 0.01 && back.cells <= 4, `p ${back.p.toFixed(3)}, ${back.cells} cellule`);
}
