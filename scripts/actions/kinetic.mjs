// Azioni di verifica per KINETIC: configuratore cromatico, cinematica del cavo (pacco = maniglia), rapporto della cyclette.
export default async function (page, shot, ok) {
  const seekMid = (id, f = 0.5) => page.evaluate(async ([id, f]) => {
    const b = window.__exp.timeline.beats.find((x) => x.id === id);
    window.__exp.seek(b.start + (b.end - b.start) * f);
    await new Promise((r) => setTimeout(r, 700));
  }, [id, f]);
  await seekMid('custom');
  await page.click('[data-frame="acid"]');
  await page.click('[data-pad="orange"]');
  await page.click('[data-metal="black"]');
  await page.waitForTimeout(1200);
  await shot('configuratore-acido-arancio-black');
  const st = await page.evaluate(() => [...document.querySelectorAll('.panel [aria-pressed="true"]')].map((b) => b.dataset.frame || b.dataset.pad || b.dataset.metal).join(','));
  ok('configuratore cromatico', st === 'acid,orange,black', st);
  // cavo: lo spostamento della maniglia deve essere uguale a quello del pacco pesi
  const k = await page.evaluate(async () => {
    const b = window.__exp.timeline.beats.find((x) => x.id === 'precision');
    const out = [];
    for (const f of [0.15, 0.3]) {
      window.__exp.seek(b.start + (b.end - b.start) * f);
      await new Promise((r) => setTimeout(r, 300));
      let handle = null, stack = null;
      window.__exp.stage.scene.traverse((o) => { if (o.userData && o.userData.isHandle) handle = o; if (o.userData && o.userData.isStack) stack = o; });
      out.push([handle.position.y, stack.position.y]);
    }
    return out;
  });
  const dh = k[0][0] - k[1][0], ds = k[1][1] - k[0][1];
  ok('rinvio 1:1 (maniglia giù = pacco su)', Math.abs(dh - ds) < 1e-3 && Math.abs(dh) > 0.05, `maniglia ${dh.toFixed(3)} m, pacco ${ds.toFixed(3)} m`);
  await seekMid('precision', 0.3);
  await shot('cavi');
}
