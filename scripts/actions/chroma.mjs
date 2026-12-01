// Azioni di verifica per CHROMA: campioni 3D, palette della terrazza, finiture, luce, pannelli del laboratorio.
export default async function (page, shot, ok) {
  const seekMid = (id, f = 0.5) => page.evaluate(async ([id, f]) => {
    const b = window.__exp.timeline.beats.find((x) => x.id === id);
    window.__exp.seek(b.start + (b.end - b.start) * f);
    await new Promise((r) => setTimeout(r, 700));
  }, [id, f]);
  // campione 3D: clic sul cilindro salvia proiettato sullo schermo
  await seekMid('palette', 0.4);
  const xy = await page.evaluate(() => {
    const { camera, scene } = window.__exp.stage;
    let t = null; scene.traverse((o) => { if (o.userData && o.userData.key === 'salvia') t = o; });
    const v = t.getWorldPosition(t.position.clone()); v.y += 0.6; v.project(camera);
    return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
  });
  await page.mouse.click(xy[0], xy[1]);
  await page.waitForTimeout(2600);
  await shot('campione-salvia');
  const pressed = await page.evaluate(() => document.querySelector('[data-chip="salvia"]').getAttribute('aria-pressed'));
  ok('clic 3D sul campione ridipinge la sala', pressed === 'true');
  await seekMid('yours', 0.5);
  await page.click('[data-pal="cobalto"]');
  await page.click('[data-finish="lucida"]');
  await page.fill('[data-light]', '90');
  await page.dispatchEvent('[data-light]', 'input');
  await page.waitForTimeout(3000);
  await shot('terrazza-cobalto-lucida-sera');
  const st = await page.evaluate(() => [document.querySelector('[data-pal="cobalto"]').getAttribute('aria-pressed'), document.querySelector('[data-light-out]').textContent]);
  ok('palette, finitura e luce della terrazza', st[0] === 'true' && st[1] === 'Sera', st.join(','));
  await seekMid('lab', 0.6);
  await shot('laboratorio');
}
