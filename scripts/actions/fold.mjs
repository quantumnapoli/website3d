// Azioni di verifica per FOLD: configuratore, piega manuale, apertura delle confezioni al tocco.
export default async function (page, shot, ok) {
  const seekMid = (id) => page.evaluate(async (id) => {
    const b = window.__exp.timeline.beats.find((x) => x.id === id);
    window.__exp.seek((b.start + b.end) / 2);
    await new Promise((r) => setTimeout(r, 700));
  }, id);
  await seekMid('custom');
  await page.click('[data-set="color"][data-value="fluo"]');
  await page.click('[data-set="pattern"][data-value="dots"]');
  await page.click('[data-set="graphic"][data-value="mark"]');
  await page.waitForTimeout(1200);
  await shot('custom-fluo-dots-mark');
  const pressed = await page.evaluate(() => [...document.querySelectorAll('[data-set][aria-pressed="true"]')].map((b) => b.dataset.value).join(','));
  ok('configuratore aggiorna lo stato', pressed === 'fluo,dots,mark', pressed);
  await page.fill('[data-fold]', '35');
  await page.dispatchEvent('[data-fold]', 'input');
  await page.waitForTimeout(1500);
  await shot('custom-piega-35');
  const lidRot = await page.evaluate(() => document.querySelector('[data-fold-out]').textContent);
  ok('slider della piega', lidRot === '35%', lidRot);
  // tocco su una confezione in "beyond": proietta il centro del tubo sullo schermo e clicca
  await page.evaluate(async () => { window.__exp.seek(0.475); await new Promise((r) => setTimeout(r, 600)); });
  const xy = await page.evaluate(() => {
    const { camera, scene } = window.__exp.stage;
    let target = null;
    scene.traverse((o) => { if (o.userData && o.userData.pack && o.userData.pack.index === 3) target = o; });
    const v = target.getWorldPosition(target.position.clone());
    v.y += 0.5; v.project(camera);
    return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, target.userData.pack.user.v];
  });
  await page.mouse.click(xy[0], xy[1]);
  await page.waitForTimeout(1400);
  const after = await page.evaluate(() => { let u = 0; window.__exp.stage.scene.traverse((o) => { if (o.userData?.pack?.index === 3) u = o.userData.pack.user.v; }); return u; });
  await shot('beyond-tubo-aperto');
  ok('tocco apre la confezione', after > 0.9, `user.v ${xy[2]} → ${after.toFixed(2)}`);
}
