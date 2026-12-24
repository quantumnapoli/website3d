import { createRequire } from 'module'; import { writeFileSync } from 'fs'; const { chromium } = createRequire('/opt/')('playwright');
const D = '/tmp/claude-0/s/628897985262/scratchpad/v6/voltastella/cat/'; const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1200, height: 750 } });
await p.goto('http://127.0.0.1:8840/sites/voltastella/'); await p.waitForFunction(() => window.__V, null, { timeout: 40000 });
const r = await p.evaluate(async () => {
  const A = await import('./astro.js'), { FIGURE } = await import('./dati/figure.js'), V = window.__V, C = V.cielo, cv = document.querySelector('#gl'), out = {};
  const mom = (m) => A.giorni(Date.parse('2027-08-31T00:00:00+02:00') + m * 6e4);
  function scatto(nome, w, h, cam, min, figs, o = {}, buio) { C.misura(w, h, 1); C.camera(cam); const Q = A.orizzonte(mom(min)), s = A.per(Q, A.corpo('sole', mom(min))); C.pianeti(o.pian ? [[A.corpo('saturno', mom(min)), 0.35, 0.95]] : []); C.disegna({ Q, sole: s, altSole: A.altaz(s).alt, tempo: 1, ...o }); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(cv, 0, 0); x.lineCap = 'round';
    for (const f of figs) { const P = FIGURE[f].s.map((e) => C.proietta(A.per(Q, A.daRaDec(e[0], e[1])))); x.strokeStyle = o.tenue ? 'rgba(255,213,138,.75)' : 'rgba(255,213,138,.95)'; x.lineWidth = o.tenue ? 1.5 : 2; for (const [i, j] of FIGURE[f].l) { const a = P[i], q = P[j], d = Math.hypot(q[0] - a[0], q[1] - a[1]), m = Math.min(7, d * 0.2) / d; x.beginPath(); x.moveTo(a[0] + (q[0] - a[0]) * m, a[1] + (q[1] - a[1]) * m); x.lineTo(q[0] - (q[0] - a[0]) * m, q[1] - (q[1] - a[1]) * m); x.stroke(); } }
    out[nome] = c.toDataURL('image/png'); }
  const K = V.TAPPE; for (const t of K) if (t.f !== 'saturno') scatto('n-' + t.f, 1200, 750, { ...t.cam, ox: 0.25, oy: 0.12 }, (t.t[0] + t.t[1]) / 2, [t.f], { piu: 1.25 });
  const f0 = 104, sc = 2 * Math.tan(f0 * Math.PI / 720), a0 = 2 * Math.atan(0.31 * sc / 2) * 180 / Math.PI;
  scatto('cupola', 1600, 900, { az: 238, alt: a0, fov: f0 }, 20 * 60 + 2, [], { apri: 0, luci: 1, azCupola: 238, lim: 5.2, stelle: 0.8 });
  scatto('disco-notte', 900, 900, { az: 180, alt: 89.9, fov: 184 }, 22 * 60 + 30, ['cigno', 'lira', 'aquila', 'orsa', 'cassiopea', 'pegaso', 'sagittario', 'scorpione'], { tenue: 1, piu: 0.8 });
  scatto('fondo', 1200, 900, { az: 129, alt: 49, fov: 70 }, 26 * 60, [], { piu: 0.8, terra: 0 });
  return out;
});
for (const k in r) writeFileSync(`${D}${k}.png`, Buffer.from(r[k].split(',')[1], 'base64')); console.log(Object.keys(r)); await b.close();
