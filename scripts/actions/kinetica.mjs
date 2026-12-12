// Azioni di verifica per KINETICA: generatore CREATE (parametri veri, esportazione PNG vera) e campo inverso di GRAVITY.
// Usate da: node scripts/vol3.mjs check --site=kinetica --actions=scripts/actions/kinetica.mjs
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXPORT_COPY = fileURLToPath(new URL('../../.test-output/kinetica/check/export.png', import.meta.url));

export default async function (page, shot, ok) {
  /** Porta la timeline dentro una battuta e aspetta che l'installazione della sala esista. */
  const enter = async (beat, local, room) => {
    await page.evaluate(({ beat, local }) => {
      const b = window.__exp.timeline.beats.find((x) => x.id === beat);
      window.__exp.seek(b.start + (b.end - b.start) * local);
    }, { beat, local });
    await page.waitForFunction((room) => window.__exp.debug.room === room && !!window.__exp.debug[room] && window.__exp.debug[room].count > 0, room, { timeout: 120000 });
    await page.waitForTimeout(1200);
  };
  const state = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__exp.debug.create)));

  // ——— CREATE: numero di elementi (campo range), simmetria (tastiera), distribuzione (chip) ———
  await enter('create', 0.5, 'atelier');
  const before = await state();
  await shot('create-iniziale');

  await page.fill('#f-count', '180');
  await page.focus('#f-sym');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await page.click('label:has(input[name="dist"][value="helix"])');
  await page.waitForTimeout(2600);
  const after = await state();
  await shot('create-elica-180');
  const shown = await page.evaluate(() => ({
    count: document.querySelector('[data-out="count"]').textContent,
    sym: document.querySelector('[data-out="sym"]').textContent,
    seed: document.querySelector('[data-seed]').textContent,
  }));
  ok('CREATE: il numero di elementi cambia la scultura', after.count === 180 && after.uCount === 180 && before.uCount !== 180 && shown.count === '180',
    `uCount ${before.uCount} → ${after.uCount}, etichetta ${shown.count}`);
  ok('CREATE: la simmetria si regola da tastiera', after.sym === before.sym + 3 && shown.sym === String(after.sym), `simmetria ${before.sym} → ${after.sym}`);
  ok('CREATE: la distribuzione cambia la forma', after.dist === 'helix' && after.formB !== before.formB && after.mix > 0.98,
    `${before.dist} (forma ${before.formB}) → ${after.dist} (forma ${after.formB}), fusione ${after.mix.toFixed(2)}`);
  ok('CREATE: il numero dell\'opera segue i parametri', after.number !== before.number && shown.seed === after.number, `${before.number} → ${after.number}`);

  // ——— CREATE: esportazione PNG (download vero, firma e dimensioni lette dal file) ———
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 180000 }),
    page.click('[data-export]'),
  ]);
  const file = await download.path();
  const buf = readFileSync(file);
  const sig = buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  mkdirSync(dirname(EXPORT_COPY), { recursive: true });
  await download.saveAs(EXPORT_COPY);
  const exp = await state();
  const statusText = await page.evaluate(() => document.querySelector('[data-status]').textContent);
  ok('CREATE: "Esporta PNG" scarica un PNG valido', sig && download.suggestedFilename() === `kinetica-${after.number.toLowerCase()}.png` && exp.exports === 1,
    `${download.suggestedFilename()}, ${(buf.length / 1024).toFixed(0)} kB, firma PNG ${sig}`);
  ok('CREATE: PNG ad alta risoluzione (lato lungo ≥ 2000 px)', w === 1600 && h === 2000 && Math.max(w, h) >= 2000, `${w} × ${h} px`);
  // il file non è una tela vuota: si ricarica nella pagina e si misura il contenuto della scena e della didascalia
  const content = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 160; c.height = 200;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, 160, 200);
    const stats = (x, y, ww, hh) => {
      const d = g.getImageData(x, y, ww, hh).data;
      let mn = 255, mx = 0;
      for (let i = 0; i < d.length; i += 4) { const l = (d[i] * 2 + d[i + 1] * 5 + d[i + 2]) / 8; if (l < mn) mn = l; if (l > mx) mx = l; }
      return Math.round(mx - mn);
    };
    return { scene: stats(40, 40, 80, 90), caption: stats(4, 176, 152, 22), natural: [img.naturalWidth, img.naturalHeight] };
  }, buf.toString('base64'));
  ok('CREATE: il PNG contiene la scultura e la didascalia', content.scene > 60 && content.caption > 120, `contrasto scena ${content.scene}, didascalia ${content.caption}`);
  ok('CREATE: lo stato dell\'esportazione è annunciato', /PNG scaricato/.test(statusText), statusText);
  await shot('create-dopo-esportazione');

  // ——— GRAVITY: campo inverso dal pulsante, poi ripristino con un click sulla scena ———
  await enter('gravity', 0.5, 'gravity');
  await page.waitForTimeout(1500);
  const g0 = await page.evaluate(() => ({ ...window.__exp.debug.gravity }));
  await page.click('[data-invert]');
  // la simulazione avanza a passo fisso (al massimo quattro passi per fotogramma): con una GPU lenta serve più
  // tempo reale per la stessa quantità di tempo simulato, quindi si aspetta l'effetto e non un intervallo fisso
  await page.waitForFunction((r0) => { const g = window.__exp.debug.gravity; return g.field < -0.95 && g.radius > r0 * 1.12; }, g0.radius, { timeout: 30000 }).catch(() => {});
  const g1 = await page.evaluate(() => ({ ...window.__exp.debug.gravity }));
  const label = await page.evaluate(() => ({ state: document.querySelector('[data-field-state]').textContent, pressed: document.querySelector('[data-invert]').getAttribute('aria-pressed') }));
  await shot('gravity-campo-inverso');
  ok('GRAVITY: il pulsante inverte il campo', g0.field > 0.9 && g1.field < -0.9 && g1.inversions === g0.inversions + 1 && label.pressed === 'true',
    `campo ${g0.field.toFixed(2)} → ${g1.field.toFixed(2)}, stato "${label.state}"`);
  ok('GRAVITY: col campo inverso i corpi si allontanano', g1.radius > g0.radius * 1.1, `raggio medio ${g0.radius.toFixed(2)} → ${g1.radius.toFixed(2)}`);
  await page.mouse.click(760, 330);
  await page.waitForFunction(() => window.__exp.debug.gravity.field > 0.95, null, { timeout: 30000 }).catch(() => {});
  const g2 = await page.evaluate(() => ({ ...window.__exp.debug.gravity }));
  ok('GRAVITY: un click sulla scena ripristina il campo', g2.field > 0.9 && g2.inversions === g1.inversions + 1, `campo ${g1.field.toFixed(2)} → ${g2.field.toFixed(2)}`);

  // ——— Fondo della scena: vol3 check perde e ripristina il contesto prima di queste azioni, e al ripristino three
  // riporta il colore di fondo a nero. Il sito lo rimette avorio: si legge il valore dal renderer (lineare). ———
  const clear = await page.evaluate(() => {
    const c = window.__exp.stage.renderer.getClearColor({ copy(o) { this.r = o.r; this.g = o.g; this.b = o.b; return this; } });
    return [c.r, c.g, c.b];
  });
  ok('il fondo della scena è avorio (anche dopo il ripristino del contesto)', clear[0] > 0.85 && clear[1] > 0.8 && clear[2] > 0.75,
    `lineare ${clear.map((v) => v.toFixed(3)).join(' ')}`);
}
