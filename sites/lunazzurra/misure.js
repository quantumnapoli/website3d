// Calcolo della vasca: pianta in scala, angolo trascinabile, conti geometrici veri.
import { gsap, ScrollTrigger, clamp } from './_shared/engine/flat/index.js';
const FORME = [['rett', 'Rettangolare'], ['elle', 'A elle'], ['fagiolo', 'A fagiolo']];
export function misure(sez, fermo, avvisa) {
  const $ = (s) => sez.querySelector(s), V = { L: 8, W: 4, D: 1.45, forma: 'rett' }, vis = { ...V, acqua: 0 }, K = 62, X0 = 100, Y0 = 72, it = (n, d = 0) => n.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d });
  FORME.forEach(([id, n], i) => { const l = document.createElement('label'); l.innerHTML = `<input type="radio" name="forma" value="${id}"${i ? '' : ' checked'}>${n}`; $('#forme').append(l); });
  const sv = $('#pianta'); sv.innerHTML = `<defs><pattern id="tess" width="15.5" height="15.5" patternUnits="userSpaceOnUse"><path d="M15.5 0H0V15.5" fill="none" stroke="#fff" stroke-opacity=".2"/></pattern><clipPath id="cv"><path/></clipPath></defs>
  <g stroke="#fff" stroke-opacity=".16">${Array.from({ length: 13 }, (_, i) => `<path d="M${X0 + i * K} 24V545"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M60 ${Y0 + i * K}H872"/>`).join('')}</g>
  <path class="b" fill="none" stroke="#fff" stroke-width="13" stroke-opacity=".35" stroke-linejoin="round"/><path class="v" fill="#0b88a6" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><g clip-path="url(#cv)"><path class="a" fill="#6fd0dd" fill-opacity=".75"/><rect width="900" height="560" fill="url(#tess)"/></g>
  <g class="q" fill="#fff" stroke="none"><path class="q1" stroke="#fff" stroke-width="1.5" fill="none"/><path class="q2" stroke="#fff" stroke-width="1.5" fill="none"/><text class="t1" text-anchor="middle"/><text class="t2" text-anchor="middle"/></g>
  <g class="maniglia"><circle r="34" fill="transparent"/><circle r="20" fill="#fff"/><circle r="10" fill="#f4583a"/></g>`;
  const p = Object.fromEntries(['b', 'v', 'a', 'q1', 'q2', 't1', 't2', 'maniglia'].map((c) => [c, sv.querySelector('.' + c)])), cp = sv.querySelector('#cv path');
  const elle = (L, W) => [L * 0.42, W * 0.6]; // braccio corto: quanto è largo e quanto sporge
  function contorno(L, W, f) {
    const x = X0, y = Y0, l = L * K, w = W * K; if (f === 'rett') return `M${x} ${y}h${l}v${w}h${-l}z`;
    if (f === 'elle') { const [a] = elle(L, W), h = w * 0.62; return `M${x} ${y}h${l}v${h}h${-(l - a * K)}v${w - h}h${-a * K}z`; }
    return `M${x + l * 0.2} ${y + w * 0.06}C${x + l * 0.38} ${y - w * 0.06} ${x + l * 0.42} ${y + w * 0.2} ${x + l * 0.58} ${y + w * 0.16}C${x + l * 0.74} ${y + w * 0.12} ${x + l * 0.8} ${y - w * 0.04} ${x + l * 0.92} ${y + w * 0.14}C${x + l * 1.04} ${y + w * 0.34} ${x + l * 1.02} ${y + w * 0.8} ${x + l * 0.84} ${y + w * 0.94}C${x + l * 0.64} ${y + w * 1.06} ${x + l * 0.36} ${y + w * 0.98} ${x + l * 0.2} ${y + w}C${x + l * 0.02} ${y + w * 1.02} ${x - l * 0.03} ${y + w * 0.72} ${x} ${y + w * 0.48}C${x + l * 0.02} ${y + w * 0.26} ${x + l * 0.08} ${y + w * 0.14} ${x + l * 0.2} ${y + w * 0.06}z`;
  }
  function geo(L, W, f) { // area e perimetro in metri, misurati sulla forma vera
    if (f === 'rett') return [L * W, 2 * (L + W)]; if (f === 'elle') { const [a] = elle(L, W); return [L * W * 0.62 + a * W * 0.38, 2 * (L + W)]; }
    p.v.setAttribute('d', contorno(L, W, f)); const n = 160, t = p.v.getTotalLength(), q = Array.from({ length: n }, (_, i) => p.v.getPointAtLength((t * i) / n)); let s = 0; q.forEach((a, i) => { const b = q[(i + 1) % n]; s += a.x * b.y - b.x * a.y; }); return [Math.abs(s) / 2 / K / K, t / K];
  }
  function disegna(t = 0) {
    const { L, W, D, acqua } = vis, d = contorno(L, W, V.forma), l = L * K, w = W * K; for (const e of [p.b, p.v, cp]) e.setAttribute('d', d);
    let o = `M${X0 - 40} ${Y0 + w + 40}V${Y0 + w * (1 - acqua) - 14}`; for (let i = 0; i <= 24; i++) o += `L${X0 - 40 + (i * (l + 80)) / 24} ${Y0 + w * (1 - acqua) - 14 + Math.sin(i * 0.9 + t * 2.2) * 6 * (acqua < 0.999 ? 1 : 0)}`; p.a.setAttribute('d', o + `V${Y0 + w + 40}z`);
    p.q1.setAttribute('d', `M${X0} ${Y0 - 30}h${l}m0 -6v12M${X0} ${Y0 - 36}v12`); p.t1.textContent = `${it(L, 1)} m`; p.t1.setAttribute('x', X0 + l / 2); p.t1.setAttribute('y', Y0 - 40);
    p.q2.setAttribute('d', `M${X0 - 30} ${Y0}v${w}m-6 0h12M${X0 - 36} ${Y0}h12`); p.t2.textContent = `${it(W, 1)} m`; p.t2.setAttribute('transform', `translate(${X0 - 42} ${Y0 + w / 2}) rotate(-90)`);
    p.maniglia.setAttribute('transform', `translate(${X0 + l} ${Y0 + w})`);
    const [A, P] = geo(L, W, V.forma), vol = A * D; $('#cA').textContent = it(Math.round((vol * 1000) / 100) * 100); $('#cR').textContent = it(A + P * D); $('#cB').textContent = it(P, 1); $('#cT').textContent = it((vol * 1000) / 20 / 60);
    $('#oL').textContent = `${it(V.L, 1)} m`; $('#oW').textContent = `${it(V.W, 1)} m`; $('#oD').textContent = `${it(V.D, 2)} m`;
  }
  const agg = (ani = true) => { for (const k of 'LWD') $('#' + k).value = V[k]; if (fermo || !ani) { Object.assign(vis, V); disegna(); } else gsap.to(vis, { L: V.L, W: V.W, D: V.D, duration: 0.45, ease: 'power3.out', overwrite: 'auto', onUpdate: () => disegna(performance.now() / 1000) }); avvisa(); };
  for (const k of 'LWD') $('#' + k).addEventListener('input', (e) => { V[k] = +e.target.value; agg(); });
  $('#forme').addEventListener('change', (e) => { V.forma = e.target.value; disegna(); if (!fermo) gsap.fromTo(vis, { acqua: 0 }, { acqua: 1, duration: 1.6, ease: 'power1.inOut', onUpdate: () => disegna(performance.now() / 1000) }); avvisa(); });
  let presa = false; const punto = (e) => { const m = sv.getScreenCTM().inverse(); return new DOMPoint(e.clientX, e.clientY).matrixTransform(m); };
  p.maniglia.addEventListener('pointerdown', (e) => { presa = true; p.maniglia.setPointerCapture(e.pointerId); e.preventDefault(); });
  p.maniglia.addEventListener('pointermove', (e) => { if (!presa) return; const q = punto(e); V.L = clamp(Math.round(((q.x - X0) / K) * 2) / 2, 5, 12); V.W = clamp(Math.round(((q.y - Y0) / K) * 2) / 2, 2.5, 7); agg(); });
  for (const n of ['pointerup', 'pointercancel']) p.maniglia.addEventListener(n, () => { presa = false; });
  if (fermo) vis.acqua = 1; disegna();
  if (!fermo) {
    ScrollTrigger.create({ trigger: sv, start: 'top 78%', once: true, onEnter: () => gsap.to(vis, { acqua: 1, duration: 2.4, ease: 'power1.inOut', onUpdate: () => disegna(performance.now() / 1000) }) });
    // il bordo della sezione è una superficie d'acqua che si muove con lo scroll
    const on = sez.querySelector('#onda'); let att = false; new IntersectionObserver(([x]) => { att = x.isIntersecting; }).observe(sez.querySelector('.onda')); gsap.ticker.add(() => { if (!att) return; const t = performance.now() / 1000; let d = 'M0 120'; for (let i = 0; i <= 36; i++) d += `L${i * 40} ${(58 + Math.sin(i * 0.42 + t * 0.9) * 20 + Math.sin(i * 0.17 - t * 0.6 + scrollY * 0.004) * 22).toFixed(1)}`; on.setAttribute('d', d + 'L1440 120z'); });
  }
  return { testo: () => `vasca ${FORME.find((f) => f[0] === V.forma)[1].toLowerCase()} da ${it(V.L, V.L % 1 ? 1 : 0)} per ${it(V.W, V.W % 1 ? 1 : 0)} metri` };
}
