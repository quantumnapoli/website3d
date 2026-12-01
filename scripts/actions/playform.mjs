// Azioni di verifica per PLAYFORM: disposizione e colori dei moduli, tocco su un modulo, giostra del parco.
export default async function (page, shot, ok) {
  const seekMid = (id, f = 0.5) => page.evaluate(async ([id, f]) => {
    const b = window.__exp.timeline.beats.find((x) => x.id === id);
    window.__exp.seek(b.start + (b.end - b.start) * f);
    await new Promise((r) => setTimeout(r, 800));
  }, [id, f]);
  await seekMid('build');
  await page.click('[data-layout="line"]');
  await page.click('[data-theme="sunset"]');
  await page.waitForTimeout(2200);
  await shot('costruttore-fila-tramonto');
  const st = await page.evaluate(() => [...document.querySelectorAll('[data-layout][aria-pressed="true"],[data-theme][aria-pressed="true"]')].map((b) => b.textContent).join(','));
  ok('disposizione e colori dei moduli', st === 'Fila,Tramonto', st);
  const res = await page.evaluate(async () => {
    const { camera, scene } = window.__exp.stage;
    let t = null; scene.traverse((o) => { if (o.userData && o.userData.mat && o.userData.i === 2) t = o; });
    const before = t.userData.spin;
    const v = t.getWorldPosition(t.position.clone()); v.y += 0.6; v.project(camera);
    return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, before };
  });
  await page.mouse.click(res.x, res.y);
  await page.waitForTimeout(1000);
  const after = await page.evaluate(() => { let s = 0; window.__exp.stage.scene.traverse((o) => { if (o.userData && o.userData.mat && o.userData.i === 2) s = o.userData.spin; }); return s; });
  ok('tocco ruota il modulo', after > res.before + 1.4, `${res.before} → ${after.toFixed(2)}`);
  await seekMid('tunnel', 0.5);
  await shot('tunnel');
}
