// NEROBOSCO — la discesa. u = schermate scorse:
// 0–1 bosco · 0.7–3.2 sotto terra con la torcia · 3.1–4.4 la buca e il tartufo · 4.35–4.9 la luce si allarga
// 4.9–6.4 si affetta sul piatto · 6.3–7 le lamelle riempiono lo schermo · 7.05–7.7 si alzano come un sipario
import { gsap, clamp, span, lerp, ease } from './_shared/engine/flat/index.js';
import { carica, tela, fig, Buio, buca, caso } from './luce.js';
export const FINE = 7.7, SCURO = '#0f2d24', LIME = '#cbe56a';
/* figura, x (frazione), y (frazione), larghezza in vh, giro, profondità */
const LARGO = [['foglia2', .245, .15, 17, -20, .7], ['meta-bianco', .315, .905, 35, -8, .95], ['foglia1', .815, .17, 19, 24, .75], ['l5', .685, .93, 31, 14, 1.0], ['intero2', .095, .20, 47, -14, 1.1], ['l1', .035, .625, 37, -22, 1.35], ['meta-uncinato', .945, .49, 49, 10, 1.25], ['intero', .125, .985, 74, 8, 1.7], ['l2', .915, .965, 58, -16, 1.8], ['foglia3', .47, .98, 17, 10, 1.5]];
const RITTO = [['foglia2', .74, .155, 11, -20, .7], ['l3', .97, .27, 17, 24, .9], ['meta-bianco', .34, .81, 21, -8, .95], ['foglia1', .33, .235, 8, 24, .75], ['intero2', .10, .165, 24, -14, 1.1], ['l1', .035, .69, 18, -22, 1.3], ['meta-uncinato', .93, .735, 23, 10, 1.25], ['intero', .20, .955, 36, 8, 1.7], ['l2', .87, .945, 25, -16, 1.8]];
const FETTE = ['l1', 'l2', 'l3', 'l1', 'l5', 'l2'];
export async function percorso({ cv, punta, mob, fermo, piedi }) {
  const nomi = ['intero', 'intero2', 'meta-uncinato', 'meta-bianco', 'l1', 'l2', 'l3', 'l5', 'foglia1', 'foglia2', 'foglia3', 'zolla1', 'zolla2', 'zolla3'], S = {}, buio = new Buio(), g = cv.getContext('2d');
  const p = mob ? '-p' : '', [bosco, t1, t2, taglia, ciotola] = await Promise.all([carica('media/bosco.webp'), carica(`media/terra${p}1.webp`), carica(`media/terra${p}2.webp`), carica('media/taglia.webp'), carica('media/ciotola.webp'), document.fonts.ready, ...nomi.map((n) => carica(`media/t/${n}.webp`).then((i) => { S[n] = i; }))]);
  const R = caso(11), volo = [...Array(34)].map(() => ({ a: R() * 6.28, v: .5 + R() * .9, k: 1 + Math.floor(R() * 3), s: .025 + R() * .075, g: (R() - .5) * 7 })), NT = 15, cade = [...Array(NT)].map((_, i) => { const r = Math.sqrt((i + .6) / NT) * .82, a = i * 2.4; return { x: Math.cos(a) * r, y: Math.sin(a) * r, g: R() * 6, k: FETTE[i % 6], s: .9 + R() * .25 }; });
  let W = 1, H = 1, V = false, muro = [], entra = { v: fermo ? 1 : 0 };
  const misura = () => {
    [W, H] = tela(cv, mob ? 2 : 1.5); V = piedi(); const q = V ? H * .235 : H * .34, nx = Math.ceil(W / q) + 1, ny = Math.ceil(H / (q * .72)) + 1, r = caso(5); muro = [];
    for (let strato = 0; strato < 2; strato++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) muro.push({ x: (i + (j % 2) * .5 + (strato ? .3 : 0) + (r() - .5) * .3) * q - q * .3, y: (j + (strato ? .4 : 0) + (r() - .5) * .3) * q * .72, w: q * (1.5 + r() * .3), g: r() * 6.28, d: strato * .22 + r() * .30, k: strato ? FETTE[Math.floor(r() * 6)] : ['l3', 'l1'][Math.floor(r() * 2)], v: (r() - .5) * 5 });
    muro.sort((a, b) => a.d - b.d);
  };
  misura();
  const cop = (im, z = 1, dy = 0) => { const s = Math.max(W / im.naturalWidth, H / im.naturalHeight) * z, w = im.naturalWidth * s, h = im.naturalHeight * s; g.drawImage(im, (W - w) / 2, (H - h) * .5 + dy, w, h); };
  /* geometria dell'affettatartufi: misure in frazioni della sua larghezza */
  const posto = () => V ? { lt: W * 1.28, x: W * .02, y: H * .395, cx: W * .47, cy: H * .81, cw: W * 1.04 } : { lt: H * 1.14, x: W * .60 - H * .33, y: H * .27, cx: W * .60, cy: H * .90, cw: H * .92 };
  function disegna(u, t) {
    g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.globalAlpha = 1;
    const e = entra.v, px = punta.sx, py = punta.sy, cx = V ? W * .5 : W * .62, cy = V ? H * .60 : H * .52, D = V ? W * .82 : H * .70;
    const tx = (px * .5 + .5) * W, ty = (py * .5 + .5) * H, apre = span(u, 4.35, 4.92);
    if (u < 4.95) {
      /* bosco e terra */
      if (u < 1.6) { const am = Math.min(u, 1.2); cop(bosco, 1.18 + am * .32, -am * H * .16 - py * 8); g.fillStyle = 'rgb(9 48 34 / .67)'; g.fillRect(0, 0, W, H); buio.stendi(g, W, H, [[tx, ty, (V ? .30 : .44) * H * lerp(.3, 1, e), .8]], .5 * (1 - span(u, .3, .9))); }
      const kT = Math.max(W / 2048, H * 2.35 / 2200), hT = 2200 * kT, dis = Math.min(u, 2.95) / 2.95, y0 = lerp(V ? H * .86 : H * .80, H - hT + 2, dis < .12 ? dis * .8 : lerp(.096, 1, ease((dis - .12) / .88) * .5 + (dis - .12) / .88 * .5));
      const wT = (mob ? 900 : 2048) * kT, xT = (W - wT) / 2 - px * 10; g.drawImage(t1, xT, y0, wT, 1102 * kT); g.drawImage(t2, xT, y0 + 1098 * kT, wT, 1102 * kT);
      /* apertura */
      if (u < 1.5) for (const [n, x, y, l, a, z] of V ? RITTO : LARGO) { const s = ease(clamp(e * 1.6 - (z - .7) * .35)), va = u * H * (.62 + z * .55), i = x * 9 + y * 5, da = Math.atan2(y - .5, x - .5), f = (1 - s) * Math.max(W, H) * .5; const sc = l * H / 100; fig(g, S[n], x * W + Math.cos(da) * f - px * 15 * z + Math.sin(t * .5 + i) * 5 * z, y * H + Math.sin(da) * f - va - py * 12 * z + Math.cos(t * .62 + i) * 7 * z, sc * lerp(.7, 1, s), a * Math.PI / 180 + (1 - s) * .9 + u * (x < .5 ? -.5 : .5) * z * .6 + Math.sin(t * .4 + i) * .025, n[0] === 'l' || n[0] === 'f' ? Math.sin(t * .55 + i) * .16 + u * z * .9 : 0); }
      /* la buca */
      const ap = ease(span(u, 2.75, 3.5));
      if (ap > 0) { buca(g, cx, cy + D * .04, D * .60 * ap, 2, .92); const s = ease(span(u, 2.9, 3.75)); g.save(); g.shadowColor = 'rgb(0 0 0 / .55)'; g.shadowBlur = 40; g.shadowOffsetY = 20; fig(g, S.intero, cx, cy + (1 - s) * D * .16 + Math.sin(t * .9) * 3 * s, D * lerp(.40, .94, s), lerp(-1.2, -.05, s) + Math.sin(t * .5) * .012); g.restore();
        for (const o of volo) { const k = span(u, 2.78, 4.1), r = D * (.34 + o.v * k * 1.2); if (k <= 0 || k >= 1) continue; fig(g, S['zolla' + o.k], cx + Math.cos(o.a) * r, cy + Math.sin(o.a) * r * .8 - Math.sin(k * 3.14) * H * .16 + k * k * H * .5, o.s * H * (1 + k), o.g * k); } }
      /* torcia */
      const rg = lerp(V ? .30 : .40, V ? .27 : .36, span(u, .4, 1.2)) * (V ? H : H), chiusa = span(u, 2.75, 3.35), lx = lerp(tx, cx, ease(chiusa)), ly = lerp(ty, cy, ease(chiusa)), r = lerp(rg, D * .95, chiusa);
      buio.stendi(g, W, H, [[lx, ly, r * lerp(.3, 1, e)]], lerp(.12, .80, span(u, .3, 1.05)));
      if (apre > 0) { g.save(); g.beginPath(); g.arc(cx, cy, Math.hypot(W, H) * ease(apre) ** 1.2 * .95 + 1, 0, 7); g.clip(); g.fillStyle = LIME; g.fillRect(0, 0, W, H); fig(g, S.intero, cx, cy, D * .94, -.05 + Math.sin(t * .5) * .012); g.restore(); }
      return;
    }
    /* affettare */
    const P = posto(), via = ease(span(u, 6.42, 6.95)), en = ease(span(u, 4.95, 5.3)), sale = span(u, 7.05, FINE - .05), pieno = span(u, 6.15, 7.0);
    g.fillStyle = u < 7.02 ? LIME : SCURO; g.fillRect(0, 0, W, H);
    if (u < 7.03) {
      const hc = P.cw * ciotola.naturalHeight / ciotola.naturalWidth, yc = P.cy + (1 - en) * H * .75, ph = span(u, 5.3, 6.5) * NT, z = 1 + via * .35;
      g.save(); g.translate(P.cx, yc); g.scale(z, z); g.translate(-P.cx, -yc);
      const om = g.createRadialGradient(0, 0, P.cw * .3, 0, 0, P.cw * .62); om.addColorStop(0, 'rgb(30 60 20 / .42)'); om.addColorStop(1, 'rgb(30 60 20 / 0)'); g.save(); g.translate(P.cx + P.cw * .04, yc + hc * .1); g.scale(1, .82); g.fillStyle = om; g.fillRect(-P.cw, -P.cw, 2 * P.cw, 2 * P.cw); g.restore();
      g.drawImage(ciotola, P.cx - P.cw / 2, yc - hc / 2, P.cw, hc);
      const fx = P.x + P.lt * .285, fy = P.y + P.lt * .17, ws = P.lt * .30, cadute = cade.map((o, i) => ({ o, i, k: clamp((ph - i - .5) / 2.6) })).filter((o) => o.k > 0).sort((a, b) => b.k - a.k);
      for (const { o, i, k } of cadute) { const q = k * k, ax = P.cx + o.x * P.cw * .27, ay = yc - hc * .02 + o.y * hc * .26, gi = lerp(1.2 + i * .3, Math.acos(.74), k) + (1 - k) * Math.sin(k * 5 + i) * 1.6; if (k >= 1) { g.save(); g.shadowColor = 'rgb(70 40 10 / .45)'; g.shadowBlur = 10; g.shadowOffsetY = 5; } fig(g, S[o.k], lerp(fx, ax, k) + Math.sin(k * 6 + i) * P.lt * .035 * (1 - k), lerp(fy, ay, q), ws * lerp(.72, .82, k) * o.s, o.g + k * 2.2, gi); if (k >= 1) g.restore(); }
      g.restore();
      /* attrezzo e tartufo che si consuma */
      const ox = (1 - en) * (W + P.lt - P.x) * .9 + via * W * 1.1, oy = -via * H * .35, corsa = ph > 0 && ph < NT ? -Math.cos(ph * Math.PI * 2) * .5 : -.5 * (1 - span(ph, NT, NT + .5)), c = ph / NT, ht = P.lt * taglia.naturalHeight / taglia.naturalWidth, dT = P.lt * .42;
      const kx = P.x + P.lt * (.285 + corsa * .10), ky = P.y + ht * (.50 + corsa * .035), pos = ease(span(u, 4.95, 5.28)), X = lerp(cx, kx, pos) + via * W * 1.1, Y0 = lerp(cy, ky - dT * lerp(.36, .02, c), pos) + oy, dim = lerp(D * .94, dT, pos), taglio = pos > .999 || ph > 0;
      g.save(); g.shadowColor = 'rgb(25 50 20 / .35)'; g.shadowBlur = 34; g.shadowOffsetY = 44; g.drawImage(taglia, P.x + ox, P.y + oy, P.lt, ht); g.restore();
      if (pos > .9) { g.save(); g.globalAlpha = (pos - .9) * 10 * .5; g.translate(X + dT * .03, ky + oy + dT * .03); g.scale(1, .34); const q = g.createRadialGradient(0, 0, dT * .1, 0, 0, dT * .54); q.addColorStop(0, 'rgb(12 14 12 / .95)'); q.addColorStop(.62, 'rgb(12 14 12 / .7)'); q.addColorStop(1, 'rgb(12 14 12 / 0)'); g.fillStyle = q; g.fillRect(-dT, -dT, 2 * dT, 2 * dT); g.restore(); }
      g.save(); if (taglio) { const r = dT * lerp(.40, .485, clamp(c * 1.5)), ry = r * .30, yy = ky + oy; g.beginPath(); g.moveTo(X - dT, yy - dT * 2); g.lineTo(X + dT, yy - dT * 2); g.lineTo(X + dT, yy); g.lineTo(X + r, yy); g.bezierCurveTo(X + r, yy + ry * 1.33, X - r, yy + ry * 1.33, X - r, yy); g.lineTo(X - dT, yy); g.closePath(); g.clip(); }
      fig(g, S.intero, X, Y0, dim, lerp(-.05, -.12, pos)); g.restore();
    }
    /* le lamelle riempiono lo schermo, poi si alzano */
    if (pieno > 0 && sale < 1) for (const o of muro) { const k = clamp((pieno - o.d) / .48); if (k <= 0) continue; const q = 1 - (1 - k) ** 2.4, s = clamp(sale * 1.6 - (1 - o.y / H) * .32 - o.d * .2), y = lerp(-H * .45, o.y, q) - s * s * H * 1.7; if (y < -o.w) continue; if (k > .5) { g.save(); g.shadowColor = 'rgb(20 12 4 / .5)'; g.shadowBlur = mob ? 0 : 14; g.shadowOffsetY = 8; } fig(g, S[o.k], o.x, y, o.w * lerp(1.5, 1, q), o.g + (1 - q) * o.v + s * o.v * .4, (1 - q) * 4 + s * 1.2); if (k > .5) g.restore(); }
  }
  return { disegna, misura, entra: () => gsap.to(entra, { v: 1, duration: 2.1, ease: 'power3.out' }), S };
}
