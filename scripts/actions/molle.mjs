// Prove specifiche di Molle: trascinamento, tocco, scatola (aggiungi, limite, zucchero, svuota), stabilità della fisica.
export default async (page, shot, ok) => {
  const at = async (id, u, wait) => { await page.evaluate(([i, v]) => { const [a, b] = window.__exp.timeline.range(i); window.__exp.seek(a + (b - a) * v); }, [id, u]); await page.waitForTimeout(wait); };
  const centre = (name) => page.evaluate((n) => {
    const m = window.__molle, b = n === 'M' ? m.letters[0] : m.big[n], v = window.__exp.stage.camera.position.clone().set(...b.c).project(window.__exp.stage.camera);
    return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, ...b.c];
  }, name);

  await at('cade', .1, 2600);
  const a = await centre('M');
  await page.mouse.move(a[0], a[1]); await page.mouse.down(); await page.mouse.move(a[0] + 120, a[1] - 160, { steps: 5 }); await page.waitForTimeout(900);
  const b = await centre('M');
  ok('la lettera segue il trascinamento', b[3] > a[3] + .5, `${a[3].toFixed(2)} -> ${b[3].toFixed(2)}`);
  await shot('trascinata'); await page.mouse.up();

  await at('scatola', .5, 1800);
  const n = () => page.evaluate(() => window.__molle.boxed.length);
  const start = await n();
  for (const f of ['arancia', 'arancia', 'kiwi', 'lampone', 'limone', 'anguria', 'arancia', 'kiwi', 'limone', 'lampone']) { const btn = page.locator(`[data-drop="${f}"]`); if (await btn.isEnabled()) await btn.click(); }
  await page.waitForTimeout(1500);
  ok('la scatola si riempie e si ferma a 12', start === 4 && (await n()) === 12, `${start} -> ${await n()}`);
  ok('con la scatola piena i gusti si disattivano', await page.locator('[data-drop="limone"]').isDisabled());
  await page.click('[data-sugar]'); await page.click('[data-shake]'); await page.waitForTimeout(2600);
  await shot('scatola-zucchero');
  const sane = await page.evaluate(() => window.__molle.boxed.every((x) => x.c.every(Number.isFinite) && Math.abs(x.c[0]) < 4 && Math.abs(x.c[2]) < 4));
  ok('dopo lo scossone sono ancora tutte dentro', sane);
  await page.click('[data-empty]'); await page.waitForTimeout(400);
  ok('svuota riporta il conto a zero', (await n()) === 0 && (await page.textContent('[data-count]')).startsWith('0'));

  await at('finale', .6, 1800);
  await page.click('[data-again]'); await page.waitForTimeout(1500);
  ok('le lettere ricadono', await page.evaluate(() => window.__molle.letters.every((x) => x.active && x.c.every(Number.isFinite))));
  await shot('finale');
};
