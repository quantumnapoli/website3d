// Azioni di verifica per MODULAR: configuratore (ante, piano, pianta, luce) e apertura al tocco di un cassetto.
export default async function (page, shot, ok) {
  await page.evaluate(async () => { const b = window.__exp.timeline.beats.find((x) => x.id === 'yours'); window.__exp.seek((b.start + b.end) / 2); await new Promise((r) => setTimeout(r, 800)); });
  await page.click('[data-fin="oak"]');
  await page.click('[data-top="trav"]');
  await page.click('[data-cfg="1"]');
  await page.click('[data-light="day"]');
  await page.waitForTimeout(3000);
  await shot('rovere-travertino-L-giorno');
  const st = await page.evaluate(() => [...document.querySelectorAll('.panel [aria-pressed="true"]')].map((b) => b.textContent).join(','));
  ok('configuratore della cucina', st === 'Rovere,Travertino,A L,Giorno', st);
  const res = await page.evaluate(() => {
    const { camera, scene } = window.__exp.stage;
    let t = null; scene.traverse((o) => { if (o.userData && o.userData.mod && o.userData.mod.index === 2) t = o; });
    const v = t.getWorldPosition(t.position.clone()); v.y += 0.5; v.z += 0.3; v.project(camera);
    return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
  });
  await page.mouse.click(res[0], res[1]);
  await page.waitForTimeout(1300);
  await shot('cassetto-aperto');
  const opened = await page.evaluate(() => { let z = 0; window.__exp.stage.scene.traverse((o) => { if (o.userData && o.userData.mod && o.userData.mod.index === 2) z = o.userData.mod.drawers[0].group.position.z; }); return z; });
  ok('tocco apre il modulo', opened > 0.5, `z cassetto ${opened.toFixed(2)}`);
}
