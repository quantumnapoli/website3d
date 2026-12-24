// Dalla barra alla lama: una sola fotografia (il coltello da cuoco) smontata nelle sue fasi.
import { LAMA_SU, LAMA_GIU } from './dati.js';
const c01 = v => Math.max(0, Math.min(1, v)), liscia = v => { v = c01(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
const forma = [[.12, .2], [.40, .2], ...LAMA_SU, ...[...LAMA_GIU].reverse(), [.385, .62], [.12, .62]];
const barra = forma.map(([x, y], i) => [mix(.2, .93, (x - .12) / .88), i < 2 + LAMA_SU.length ? .27 : .73]);
export function creaFucina(cv, { cuoco, acciaio, pomodoro }) {
  const g = cv.getContext('2d'); let W, H, dpr, p = 0;
  function misura() { const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; disegna(p); }
  function traccia(m, w, h) { g.beginPath(); forma.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](mix(barra[i][0], q[0], m) * w, mix(barra[i][1], q[1], m) * h)); g.closePath(); }
  function disegna(v) {
    p = v; const f = p * 6, stretto = W < H; // f: 0..6, una unità per fase
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const w = stretto ? W * 1.5 : Math.min(W * .9, H * 1.75), h = w * cuoco.height / cuoco.width;
    const forme = liscia((f - .75) / 1.0), entra = liscia(f / .45), mola = liscia((f - 3.05) / .85), man = liscia((f - 4.02) / .7), filo = c01((f - 5.02) / .5), prova = liscia((f - 5.3) / .55);
    // su schermi stretti si guarda prima la lama e poi il coltello intero arretra
    const z = stretto ? mix(1, .62, liscia((f - 4) / .9)) : 1;
    const X = stretto ? mix(W * .5 - w * .66, W * .5 - w * z * .5, liscia((f - 4) / .9)) : (W - w) / 2, Y = H * (stretto ? .42 : .47) - h * z / 2;
    g.save(); g.translate(X + (1 - entra) * W, Y); g.rotate(-.012); g.scale(z, z);
    // ombra
    g.save(); g.shadowColor = 'rgba(110,20,50,.42)'; g.shadowBlur = 26 * dpr; g.shadowOffsetX = 0; g.shadowOffsetY = 22 * dpr; if (man > .97) g.drawImage(cuoco, 0, 0, w, h); else { traccia(forme, w, h); g.fillStyle = '#8f9596'; g.fill(); } g.restore();
    // acciaio grezzo
    g.save(); traccia(forme, w, h); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(acciaio, 0, 0, acciaio.width, acciaio.height, 0, -h * .1, w, h * 1.2);
    const scuro = mix(.2, .42, liscia((f - 2.55) / .4)) * (1 - mola * .5); g.fillStyle = `rgba(38,44,52,${scuro})`; g.fillRect(0, -h, w, h * 3);
    // calore: prima in forgia, poi in tempra; il raffreddamento parte dalla punta
    const c1 = liscia((f - .55) / .35) * (1 - liscia((f - 1.6) / .45)), c2 = liscia((f - 2.05) / .3), fr = c01((f - 2.45) / .4);
    const cal = Math.max(c1, c2 * (fr < 1 ? 1 : 0));
    if (cal > .01) { const gr = g.createLinearGradient(w, 0, w * .1, 0); const fr2 = c1 > 0 ? 0 : fr; const st = c01(fr2 * 1.1); const cold = 'rgba(255,110,20,0)', hot = `rgba(255,${mix(120, 150, c2)},36,${.74 * cal})`; if (st > 0) { gr.addColorStop(0, cold); gr.addColorStop(Math.max(0, Math.min(.98, st - .08)), cold); } gr.addColorStop(Math.min(.99, st), hot); gr.addColorStop(1, st >= 1 ? cold : `rgba(236,84,24,${.72 * cal})`); g.fillStyle = gr; g.fillRect(0, -h, w, h * 3); g.globalCompositeOperation = 'screen'; g.globalAlpha = .5 * cal; const lu = g.createLinearGradient(0, 0, 0, h); lu.addColorStop(0, 'rgba(255,230,120,0)'); lu.addColorStop(.5, 'rgba(255,230,120,1)'); lu.addColorStop(1, 'rgba(255,230,120,0)'); g.fillStyle = lu; if (fr2 === 0) g.fillRect(0, 0, w, h); }
    g.restore();
    // molatura: la foto della lama vera sale dal filo verso il dorso
    if (mola > 0) { g.save(); g.beginPath(); g.moveTo(.4102 * w, -2); g.lineTo(w + 4, -2); g.lineTo(w + 4, h + 2); g.lineTo(.30 * w, h + 2); g.lineTo(.3839 * w, h * .57); g.closePath(); g.clip(); g.beginPath(); const yy = h * (1.05 - mola * 1.12); g.rect(0, yy, w, h * 2); g.clip(); g.drawImage(cuoco, 0, 0, w, h); g.restore(); if (mola < 1) { g.save(); traccia(1, w, h); g.clip(); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(w * .4, yy - 2, w, 3); g.restore(); } }
    // manico
    if (man > 0) { g.save(); g.translate(-(1 - man) * w * .75, 0); g.beginPath(); g.moveTo(-2, -4); g.lineTo(.4110 * w, -4); g.lineTo(.4110 * w, h * .03); g.lineTo(.3845 * w, h * .575); g.lineTo(.3845 * w, h + 4); g.lineTo(-2, h + 4); g.closePath(); if (man > .98) { g.shadowColor = 'rgba(110,20,50,.0)'; } g.clip(); g.drawImage(cuoco, 0, 0, w, h); g.restore(); }
    // filo: un lampo corre sul bordo
    if (filo > 0 && filo < 1) { g.save(); traccia(1, w, h); g.clip(); const x = mix(.4, 1.02, filo) * w, gr = g.createLinearGradient(x - w * .1, 0, x + w * .03, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.8, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(w * .39, 0, w, h); g.restore(); }
    g.restore();
    // prova del pomodoro: cade, incontra il filo, si divide
    if (f > 5) { const d = stretto ? W * .34 : Math.min(W * .15, H * .27), x = X + w * z * .74, yf = Y + h * z * .9, y = mix(H + d, yf + d * .62, liscia((f - 5) / .32)), a = prova * d * .34; for (const s of [-1, 1]) { g.save(); g.translate(x + s * a, y + prova * d * .16); g.rotate(s * prova * .5); g.beginPath(); g.rect(s < 0 ? -d : 0, -d, d, d * 2); g.clip(); g.shadowColor = 'rgba(110,20,50,.3)'; g.drawImage(pomodoro, -d / 2, -d / 2, d, d); g.restore(); } }
  }
  addEventListener('resize', misura); misura(); return { disegna, misura };
}
