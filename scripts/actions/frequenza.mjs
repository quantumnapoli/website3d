// Azioni di verifica per FREQUENZA: attivazione del suono, sintetizzatore (tasto fisico, pad, forma d'onda,
// cursori, superficie XY), registratore a ciclo, modalità silenziosa, navigazione dallo spettro.
// Lo stato si legge da window.__exp.debug (definito in sites/frequenza/main.js).
export default async function (page, shot, ok) {
  const dbg = (expr) => page.evaluate(`(() => { const d = window.__exp.debug; return ${expr}; })()`);
  const wait = (ms) => page.waitForTimeout(ms);
  const seek = (p, ms = 700) => page.evaluate(async ([p, ms]) => { window.__exp.seek(p); await new Promise((r) => setTimeout(r, ms)); }, [p, ms]);
  const synthP = await page.evaluate(() => { const b = window.__exp.timeline.beats.find((x) => x.id === 'synth'); return b.start + (b.end - b.start) * 0.4; });

  // 1 — il suono parte solo con un gesto: prima del clic non esiste alcun contesto audio
  await seek(0.01, 900);
  const before = await dbg('d.audio.state');
  await page.click('[data-sound-on]');
  await page.waitForFunction(() => window.__exp.debug.audio.on === true, null, { timeout: 15000 }).catch(() => {});
  await wait(1500);
  const a1 = await dbg('({ state: d.audio.state, on: d.audio.on, source: d.signal.source, level: d.signal.level, pressed: document.querySelector("[data-sound]").getAttribute("aria-pressed") })');
  ok('suono: nessun contesto prima del gesto, attivo dopo il clic', before === 'none' && a1.state === 'running' && a1.on === true && a1.pressed === 'true', `prima ${before} → ${JSON.stringify(a1)}`);
  await shot('hero-suono-attivo');

  // 2 — il sintetizzatore si carica con import() e si apre alla sua battuta
  await seek(synthP, 600);
  await page.waitForFunction(() => window.__exp.debug.synth.ready && window.__exp.debug.synth.open, null, { timeout: 20000 }).catch(() => {});
  await wait(1200);
  const s0 = await dbg('d.synth');
  ok('sintetizzatore caricato e aperto', s0.ready === true && s0.open === true && s0.keys >= 13, JSON.stringify(s0));
  await shot('synth-aperto');

  // 3 — tasto fisico A: una voce suona e sulla materia parte un'onda
  const m0 = await dbg('({ imp: d.matter.impulses, notes: d.audio.notes })');
  await page.keyboard.down('KeyA');
  await wait(350);
  const k1 = await dbg('({ voices: d.audio.voices, held: d.audio.held, imp: d.matter.impulses, energy: d.matter.energy, notes: d.audio.notes, lit: !!document.querySelector(".syn-key.is-down") })');
  await shot('synth-tasto-a');
  await page.keyboard.up('KeyA');
  ok('tasto fisico A: voce attiva', k1.voices >= 1 && k1.held === 1 && k1.notes === m0.notes + 1 && k1.lit, JSON.stringify(k1));
  ok('tasto fisico A: risposta visiva (onda sulla materia)', k1.imp > m0.imp && k1.energy > 0.001, `impulsi ${m0.imp} → ${k1.imp}, energia ${k1.energy.toFixed(4)}`);
  await wait(500);
  const k2 = await dbg('d.audio.held');
  ok('rilascio del tasto: nessuna nota tenuta', k2 === 0, `tenute ${k2}`);

  // 4 — pad 1 (Cassa): voce, onda d'urto e frammentazione
  const p0 = await dbg('({ imp: d.matter.impulses, notes: d.audio.notes })');
  await page.click('[data-pad="0"]');
  await wait(120);
  const p1 = await dbg('({ imp: d.matter.impulses, notes: d.audio.notes, voices: d.audio.voices, frag: d.scene.fx.frag })');
  ok('pad Cassa: voce attiva e onda d\'urto', p1.notes === p0.notes + 1 && p1.voices >= 1 && p1.imp > p0.imp && p1.frag > 0.15, JSON.stringify(p1));
  // pad da tastiera (tasto 7: Rumore → particelle)
  await page.keyboard.press('Digit7');
  await wait(120);
  const p2 = await dbg('d.scene.fx.burst');
  ok('pad da tastiera (7): particelle', p2 > 0.3, `burst ${p2.toFixed(2)}`);
  await shot('synth-pad');

  // 5 — forma d'onda, cursori (da tastiera, come un utente), superficie XY
  await page.check('input[name="frq-wave"][value="square"]', { force: true });
  const w = await dbg('d.audio.wave');
  ok('forma d\'onda: quadra', w === 'square', w);
  const c0 = await dbg('({ c: d.audio.cutoff, i: d.audio.intensity })');
  await page.focus('[data-cutoff]');
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowLeft');
  await page.focus('[data-intensity]');
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowRight');
  const c1 = await dbg('({ c: d.audio.cutoff, i: d.audio.intensity })');
  ok('cursori frequenza e intensità', c1.c < c0.c - 0.05 && c1.i > c0.i + 0.05, `${JSON.stringify(c0)} → ${JSON.stringify(c1)}`);
  const box = await page.locator('[data-xy]').boundingBox();
  await page.mouse.click(box.x + box.width * 0.85, box.y + box.height * 0.2);
  await wait(900);
  const xy = await dbg('({ xy: d.scene.xy, facet: d.matter.facet })');
  ok('superficie XY deforma la materia', xy.xy.x > 0.75 && xy.xy.y > 0.7 && xy.facet > 0.5, JSON.stringify(xy));
  await shot('synth-xy-quadra');

  // 6 — registratore a ciclo: due note, poi il giro successivo le ripete
  await page.click('[data-rec]');
  await page.keyboard.down('KeyD'); await wait(180); await page.keyboard.up('KeyD');
  await wait(420);
  await page.keyboard.down('KeyG'); await wait(180); await page.keyboard.up('KeyG');
  await wait(200);
  const l1 = await dbg('d.loop');
  const midis = l1.list.map((e) => e.midi).sort().join(',');
  ok('ciclo: due note registrate e quantizzate', l1.rec === true && l1.events === 2 && midis === '52,55' && l1.list.every((e) => e.kind === 'note' && e.step >= 0 && e.step < 64 && e.len >= 1), JSON.stringify(l1));
  await page.click('[data-rec]');
  const n0 = await dbg('d.audio.notes');
  // quattro battute a 120 BPM durano otto secondi: entro un giro le due note devono tornare
  await page.waitForFunction((n) => window.__exp.debug.audio.notes >= n + 2, n0, { timeout: 12000 }).catch(() => {});
  const l2 = await dbg('({ notes: d.audio.notes, rec: d.loop.rec, playing: d.loop.playing, count: document.querySelector("[data-count]").textContent })');
  ok('ciclo: le note registrate tornano al giro successivo', l2.notes >= n0 + 2 && l2.rec === false && l2.playing === true, `note ${n0} → ${l2.notes}, ${l2.count}`);
  await shot('synth-ciclo');
  await page.click('[data-clear]');
  const l3 = await dbg('d.loop.events');
  ok('ciclo: cancella', l3 === 0, `eventi ${l3}`);

  // 7 — suono spento dall'interruttore: il sintetizzatore resta muto ma la materia risponde
  await page.click('[data-sound]');
  await wait(900);
  const q0 = await dbg('({ on: d.audio.on, imp: d.matter.impulses })');
  await page.keyboard.down('KeyF'); await wait(250); await page.keyboard.up('KeyF');
  await wait(200);
  const q1 = await dbg('({ on: d.audio.on, imp: d.matter.impulses, source: d.signal.source, state: d.audio.state })');
  ok('in silenzio: nessun suono, la materia risponde lo stesso', q0.on === false && q1.on === false && q1.imp > q0.imp && q1.source === 'sim', JSON.stringify(q1));

  // 8 — navigazione dallo spettro e ritorno
  await page.click('.spectrum [data-goto="resonance"]');
  await page.waitForFunction(() => document.body.dataset.beat === 'resonance' && !window.__exp.debug.synth.open, null, { timeout: 15000 }).catch(() => {});
  await wait(1500);
  const nav = await dbg('({ beat: document.body.dataset.beat, plate: d.matter.plate, open: d.synth.open, current: document.querySelector(".spectrum [aria-current]")?.dataset.goto })');
  ok('spettro: la banda porta alla sezione', nav.beat === 'resonance' && nav.plate > 0.9 && nav.open === false && nav.current === 'resonance', JSON.stringify(nav));
  await shot('resonance-dallo-spettro');
}
