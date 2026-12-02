// Verifica dell'audio: preme il pulsante, controlla che il contesto audio sia attivo e misura il livello reale
// (RMS e picco di ciò che arriva all'uscita) per 4 secondi; poi spegne e controlla che torni il silenzio.
// Uso: servire apps/<slug>/out su una porta (es. python3 -m http.server 4260), poi: node scripts/sound-check.cjs <porta> <prefisso-foto>
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [port, out] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const [name, o] of [['d', { viewport: { width: 1440, height: 900 } }], ['m', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const ctx = await b.newContext(o); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await ctx.addInitScript(() => {
      const A = window.AudioContext; window.__ac = []; window.__an = [];
      window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ac.push(this); const an = this.createAnalyser(); an.fftSize = 2048; window.__an.push(an); } };
      const conn = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (dest, ...r) { if (dest === this.context.destination) { const i = window.__ac.indexOf(this.context); if (i >= 0) conn.call(this, window.__an[i]); } return conn.call(this, dest, ...r); };
      window.__level = () => { const an = window.__an[0]; if (!an) return null; const d = new Float32Array(an.fftSize); an.getFloatTimeDomainData(d); let s = 0; let pk = 0; for (const v of d) { s += v * v; pk = Math.max(pk, Math.abs(v)); } return [Math.sqrt(s / d.length), pk]; };
    });
    await p.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await p.waitForFunction(() => document.documentElement.dataset.intro === 'done', null, { timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(2000);
    const box = await p.locator('.snd').boundingBox();
    await p.locator('.snd').click();
    let rms = 0; let peak = 0; const state = [];
    for (let i = 0; i < 20; i++) { await p.waitForTimeout(200); const l = await p.evaluate(() => window.__level()); if (l) { rms = Math.max(rms, l[0]); peak = Math.max(peak, l[1]); } }
    state.push(await p.evaluate(() => window.__ac.map((c) => c.state).join(',')));
    const pressed = await p.locator('.snd').getAttribute('aria-pressed');
    await p.screenshot({ path: `${out}-${name}.jpg`, type: 'jpeg', quality: 70 });
    // sovrapposizioni: quali elementi interattivi stanno sotto il pulsante (a scroll 0 e a metà pagina)
    const under = async () => p.evaluate(() => { const b = document.querySelector('.snd'); const r = b.getBoundingClientRect(); b.style.visibility = 'hidden'; const hits = new Set(); for (const [x, y] of [[r.left + 4, r.top + 4], [r.right - 4, r.top + 4], [r.left + 4, r.bottom - 4], [r.right - 4, r.bottom - 4], [r.left + r.width / 2, r.top + r.height / 2]]) { const e = document.elementFromPoint(x, y); const a = e && e.closest('a, button, input, select, [role="button"]'); if (a) hits.add(a.tagName + ':' + (a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 24)); } b.style.visibility = ''; return [...hits]; });
    const over = new Set(await under());
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (const f of [0.2, 0.4, 0.6, 0.8, 0.97]) { await p.evaluate((y) => window.scrollTo(0, y), Math.round(H * f)); await p.waitForTimeout(500); (await under()).forEach((x) => over.add(x)); }
    await p.locator('.snd').click(); await p.waitForTimeout(1500);
    const off = await p.evaluate(() => window.__level());
    console.log(`${name} pulsante ${Math.round(box.x)},${Math.round(box.y)} · acceso=${pressed} · contesto=${state} · RMS max ${rms.toFixed(3)} · picco ${peak.toFixed(3)} · dopo lo spegnimento RMS ${off ? off[0].toFixed(4) : '-'} · comandi coperti: ${over.size ? [...over].join(' | ') : 'nessuno'} · errori: ${errs.length ? errs : 'nessuno'}`);
    await ctx.close();
  }
  await b.close();
})();
