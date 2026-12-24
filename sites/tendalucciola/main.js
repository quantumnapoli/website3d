// TENDALUCCIOLA: regia. Un solo posto, una giornata: mattino, giorno, sera, lucciole, dentro la tenda, di nuovo mattino.
import { gsap, ScrollTrigger, smoothScroll, createPointer, reducedMotion, clamp, lerp, span, ease } from './_shared/engine/flat/index.js';
import { creaScena } from './scena.js';
import { NOTE, COSE, TENDE, TAPPE, TENDE_MAPPA, MESI, PRIMO } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const fermo = reducedMotion || new URLSearchParams(location.search).has('fermo'), stretto = () => innerWidth <= 900;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const caso = (() => { let s = 21; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; })();
let ospiti = 2, imposta = () => {};

if (fermo) { root.classList.add('fermo'); }
root.classList.remove('is-boot');
const lenis = fermo ? null : smoothScroll();
testata(); giornata(); colazione(); tende(); intorno(); quando();
addEventListener('load', () => ScrollTrigger.refresh());

/* ── testata ── */
function testata() {
  const t = $('#testa'), b = $('#apri'), chiudi = () => { t.classList.remove('menu'); b.setAttribute('aria-expanded', 'false'); b.textContent = 'Menu'; lenis?.start(); };
  b.addEventListener('click', () => { const a = t.classList.toggle('menu'); b.setAttribute('aria-expanded', a); b.textContent = a ? 'Chiudi' : 'Menu'; a ? lenis?.stop() : lenis?.start(); });
  $$('#menu a, .marchio, .testa .telo').forEach((a) => a.addEventListener('click', chiudi, { capture: true })); addEventListener('keydown', (e) => e.key === 'Escape' && (chiudi(), b.focus({ preventScroll: true })));
  let y0 = 0; const toni = [['.tende', 'scuro']];
  const agg = () => { const y = scrollY; t.classList.toggle('oltre', y > innerHeight * 0.75); if (!t.classList.contains('menu')) t.classList.toggle('via', y > y0 + 2 && y > innerHeight * 1.5 && !t.contains(document.activeElement)); if (Math.abs(y - y0) > 2) y0 = y; t.dataset.tono = toni.some(([s]) => { const r = $(s).getBoundingClientRect(); return r.top < 50 && r.bottom > 50; }) ? 'scuro' : 'chiaro'; };
  addEventListener('scroll', agg, { passive: true }); agg();
}

/* ── la giornata ── */
function pellicola(dir, NF) {
  const R = 7, blob = [], bmp = new Map(), corso = new Set(); let qui = 0, avviata;
  const dec = (k) => { if (!blob[k] || bmp.has(k) || corso.has(k)) return; corso.add(k); createImageBitmap(blob[k]).then((b) => { corso.delete(k); if (Math.abs(k - qui) > R + 3) b.close(); else bmp.set(k, b); }, () => corso.delete(k)); };
  return {
    carica() { return avviata ||= (async () => { const ord = []; for (const [a, p] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let k = a; k < NF; k += p) ord.push(k); let j = 0; await Promise.all(Array.from({ length: 5 }, async () => { while (j < ord.length) { const k = ord[j++]; try { const r = await fetch(`${dir}${String(k).padStart(2, '0')}.webp`); if (r.ok) { blob[k] = await r.blob(); if (Math.abs(k - qui) <= R) dec(k); } } catch { /* usa il vicino */ } } })); })(); },
    prendi(f) { qui = Math.round(f); for (let e = 0; e <= R; e++) { dec(qui + e); if (e) dec(qui - e); } for (const [k, b] of bmp) if (Math.abs(k - qui) > R + 3) { b.close(); bmp.delete(k); } const a = Math.floor(f), A = bmp.get(a); if (A) return [A, bmp.get(a + 1), f - a]; let d = 99, m = null; for (const [k, b] of bmp) if (Math.abs(k - f) < d) { d = Math.abs(k - f); m = b; } return [m, null, 0]; },
  };
}

async function giornata() {
  const scena = $('#scena'), sez = $('#giornata'), alto = () => innerWidth / scena.clientHeight < 0.8; let V = alto();
  const cv = $('#luce'), G = fermo ? null : (() => { try { return creaScena(cv, V); } catch (e) { console.warn(e); return null; } })();
  $$('.falda').forEach((f) => { f.innerHTML = [...f.textContent].map((l) => `<i>${l}</i>`).join(''); });
  const lettere = $$('.falda i'), nome = $('#nome'), volo = $('#volo'), vx = volo.getContext('2d'), dt = $('#dentroTela'), dx = dt.getContext('2d');
  // coordinate della tenda nella foto (0..1), per il formato largo e per quello alto
  const K = V ? { A: 0.5, ax: 0.5, ay: 0.4128, sx: 0.0688, dx: 0.9289, gy: 0.622, u: 1.275 / 1100, ox: (550 - 812 * 1.275) / 1100, oy: (1584 - 715 * 1.275) / 2200, riq: [0, 0.39227, 1, 0.29864], fy: 0.45, fondo: 0.7 }
    : { A: 16 / 9, ax: 0.5075, ay: 0.2056, sx: 0.275, dx: 0.7388, gy: 0.607, u: 1 / 1600, ox: 0, oy: 0, riq: [0.20625, 1 / 6, 0.5875, 0.63333], fy: 0.12, fondo: 0.72 };
  if (V) K.riq = [0, 0.39227, 1, 657 / 2200];
  let W = 1, H = 1, dpr = 1, q = 1; const vista = [0, 0, 1, 1];
  const misura = () => { W = innerWidth; H = scena.clientHeight; dpr = Math.min(devicePixelRatio || 1, 1.6); G?.misura(Math.round(W * dpr * q), Math.round(H * dpr * q)); for (const c of [volo, dt]) { c.width = W * Math.min(dpr, 1.5); c.height = H * Math.min(dpr, 1.5); } };
  const inquadra = (z, out, dz = 1) => { const v = W / H; let w = 1, h = K.A / v; if (h > 1) { h = 1; w = v / K.A; } w /= 1.0; const x0 = clamp(K.ax - w / 2, 0, 1 - w), y0 = (1 - h) * K.fy, zz = 1 + (z - 1) * dz, py = K.fondo - 0.1; out[0] = K.ax - (K.ax - x0) / zz; out[1] = py - (py - y0) / zz; out[2] = w / zz; out[3] = h / zz; return out; };
  const suSchermo = (u, v) => [(u - vista[0]) / vista[2] * W, (v - vista[1]) / vista[3] * H];
  const posaNome = () => { const s = K.u / vista[2] * W, [x, y] = suSchermo(K.ox, K.oy); nome.style.transform = `translate(${x}px,${y}px) scale(${s})`; };
  misura(); inquadra(1, vista); posaNome(); addEventListener('resize', () => { const n = alto(); if (n !== V && !fermo) { location.reload(); return; } misura(); inquadra(1, vista); posaNome(); });

  if (fermo) {
    const f = el('div', 'giorno-fermo', `<img src="media/notte.webp" alt="La tenda accesa di notte con le lucciole nel prato" width="2000" height="1125"><div><h2>La sera si accende la tenda</h2><p>Griglia, legna e stoviglie sono già sulla pedana. Le lucciole vere si vedono nelle sere calde tra maggio e luglio.</p></div><img src="media/g/55.webp" alt="Interno della tenda con letto matrimoniale, lampade e tappeto" width="1440" height="810">${NOTE.map((n) => `<div><h3>${n.t}</h3><p>${n.d}</p></div>`).join('')}`);
    f.id = 'dentro'; $('.ancora', sez).remove(); sez.append(f); return;
  }

  /* lucciole: posizioni nella foto, più fitte nel prato */
  const NL = V ? 40 : 54, L = [];
  const zone = V ? [[0.02, 0.98, 0.73, 0.96, 0.72], [0.02, 0.98, 0.16, 0.4, 0.28]] : [[0.02, 0.98, 0.8, 0.965, 0.6], [0.01, 0.24, 0.3, 0.68, 0.2], [0.78, 0.99, 0.3, 0.68, 0.2]];
  while (L.length < NL) { let r = caso(), z = zone[0]; for (const k of zone) { if (r < k[4]) { z = k; break; } r -= k[4]; } const p = { u: lerp(z[0], z[1], caso()), v: lerp(z[2], z[3], caso()), f: caso() * 6.3, k: 0.6 + caso() * 0.8, a: 0, on: false, t: 0, r: (V ? 0.075 : 0.034) * (0.75 + caso() * 0.7) }; if (L.every((o) => Math.hypot((o.u - p.u) * K.A, o.v - p.v) > (V ? 0.028 : 0.05))) L.push(p); }
  const mappa = document.createElement('canvas'); mappa.width = V ? 160 : 320; mappa.height = V ? 320 : 180; const mx = mappa.getContext('2d', { alpha: false });
  const macchia = (r, stop) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stop.forEach(([o, k]) => g.addColorStop(o, k)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; };
  const alone = macchia(64, [[0, 'rgba(255,0,0,1)'], [0.3, 'rgba(255,0,0,.62)'], [0.65, 'rgba(255,0,0,.16)'], [1, 'rgba(255,0,0,0)']]);
  const lume = macchia(64, [[0, 'rgba(255,255,235,1)'], [0.07, 'rgba(240,255,150,1)'], [0.16, 'rgba(205,255,70,.5)'], [0.45, 'rgba(170,240,40,.12)'], [1, 'rgba(150,230,30,0)']]);
  const punt = { x: -1e3, y: -1e3, f: 0 }, P = createPointer(), st = { p: 0, notte: 0, tenda: 0, entra: 0, apri: 0 };
  let accese = 0, visto = -1; const stato = $('#stato'), soglia = Math.round(NL * 0.5), corda = K.A;
  const accendi = (l, dopo = 0) => { if (l.on) return; l.on = true; accese++; gsap.to(l, { a: 1, duration: 1.1, delay: dopo, ease: 'elastic.out(1,.55)' }); };
  const tocca = (e) => { const r = scena.getBoundingClientRect(); punt.x = e.clientX - r.left; punt.y = e.clientY - r.top; punt.f = 1; if (st.notte < 0.5 || st.entra > 0.1) return; const R = Math.max(70, W * 0.052); for (const l of L) { const [x, y] = suSchermo(l.u, l.v); if (Math.hypot(x - punt.x, y - punt.y) < R) accendi(l); } };
  scena.addEventListener('pointermove', tocca, { passive: true }); scena.addEventListener('pointerdown', tocca, { passive: true });
  scena.addEventListener('touchmove', (e) => tocca(e.touches[0]), { passive: true }); scena.addEventListener('pointerleave', () => { punt.f = 0; });
  const bott = $('#accendi'); let giro = 0;
  bott.addEventListener('click', () => { const sp = L.filter((l) => !l.on); if (!sp.length) return; const c = sp[Math.floor(caso() * sp.length)]; sp.sort((a, b) => Math.hypot((a.u - c.u) * corda, a.v - c.v) - Math.hypot((b.u - c.u) * corda, b.v - c.v)).slice(0, V ? 5 : 7).forEach((l, i) => accendi(l, i * 0.07)); giro++; });
  if (!matchMedia('(hover: hover)').matches) $('#come').textContent = 'Passate il dito sul prato.';

  /* le note dentro la tenda */
  const box = $('#note'); box.innerHTML = `<svg aria-hidden="true">${NOTE.map(() => '<g><path/><circle r="6"/></g>').join('')}</svg>` + NOTE.map((n) => `<div class="nota" style="left:${n.lx * 100}%;top:${n.ly * 100}%"><b>${n.t}</b><p>${n.d}</p></div>`).join('');
  const note = $$('.nota', box), segni = $$('g', box);

  /* le ore: esposizione, tinta, foschia, raggi, sole, saturazione */
  const ORE = [
    [0, 1.12, 1.1, 1.0, 0.8, 0.5, 1.15, -1.05, -1.25, 1.0, 1.04], [0.07, 1.12, 1.1, 1.0, 0.8, 0.45, 1.05, -1.0, -1.25, 1.0, 1.04], [0.16, 1.28, 1.02, 1.0, 0.96, 0, 0.45, -0.3, -1.6, 1.0, 1.08],
    [0.24, 1.15, 1.08, 0.98, 0.82, 0.05, 0.5, 0.6, -1.4, 0.9, 1.06], [0.31, 0.8, 1.5, 0.92, 0.42, 0.45, 1.5, 1.2, -0.7, 0.8, 1.08], [0.365, 0.34, 1.35, 0.85, 0.8, 0.5, 0.7, 1.2, -0.4, 0.9, 0.96],
    [0.41, 0.1, 0.62, 0.86, 1.6, 0.4, 0, 1.2, -0.4, 1, 0.8], [0.46, 0.034, 0.45, 0.8, 1.8, 0.2, 0, 1.2, -0.4, 1, 0.85], [1, 0.03, 0.45, 0.8, 1.8, 0.1, 0, 1.2, -0.4, 1, 0.85]];
  const ora = (p) => { let i = 0; while (i < ORE.length - 2 && p > ORE[i + 1][0]) i++; const a = ORE[i], b = ORE[i + 1], t = ease(span(p, a[0], b[0])); return a.map((v, k) => lerp(v, b[k], t)); };

  const NF = 56, film = pellicola(`media/${V ? 'p' : 'g'}/`, NF), FASI = $$('.fase').map((f) => ({ f, a: +f.dataset.a, b: +f.dataset.b }));
  const intro = { z: 0, luce: 0 };
  gsap.set(lettere, { yPercent: 40, opacity: 0 }); gsap.set('.apre', { y: 24 });
  if (G) { await G.carica(); if (G.ok) root.classList.add('gl'); }
  // senza WebGL la notte arriva con una velatura e la foto della tenda accesa
  let buia = null, viva = null; if (!G?.ok) { buia = el('div', 'riserva'); buia.style.background = '#07120c'; viva = el('div', 'riserva', '<img src="media/notte.webp" alt="">'); $('#luce').before(buia, viva); $('#luce').style.display = 'none'; }
  gsap.timeline().to(intro, { luce: 1, duration: 1.5, ease: 'power2.out' }, 0).to(intro, { z: 1, duration: 2.4, ease: 'power3.out' }, 0).to(lettere, { yPercent: 0, opacity: 1, duration: 1, ease: 'back.out(1.7)', stagger: { each: 0.055, from: 'start' } }, 0.3).to('.apre', { y: 0, duration: 0.9, ease: 'power3.out' }, 0.7);
  setTimeout(() => film.carica(), 1800);

  const vB = [0, 0, 1, 1]; let lento = 0, buoni = 0, prima = performance.now(), passo = 0;
  gsap.ticker.add((T) => {
    const y = scrollY, tot = H * 8.8; if (y > sez.offsetTop + sez.offsetHeight) return;
    const p = clamp(y / tot, 0, 1.2); st.p = p; const o = ora(p);
    st.notte = span(p, 0.385, 0.455); const minime = Math.round(span(p, 0.6, 0.71) * NL); if (accese < minime) { const s = L.find((l) => !l.on); if (s) accendi(s); }
    const fr = accese / NL; st.tenda += (ease(span(fr, 0.44, 0.62)) * st.notte - st.tenda) * 0.05; st.tenda = Math.max(st.tenda, ease(span(p, 0.715, 0.745))); st.entra = span(p, 0.735, 0.79);
    const tr = st.tenda * (st.tenda < 0.9 && st.tenda > 0.03 ? 0.86 + 0.14 * Math.sin(T * 31) : 1);
    // inquadratura: si avanza sempre, piano
    const z = lerp(1.16, 1, intro.z) * (1 + 0.05 * span(p, 0, 0.4) + 0.05 * ease(span(p, 0.4, 0.73)) + 0.09 * ease(st.entra)); inquadra(z, vista); posaNome();
    const aperta = span(p, 0.75, 0.8);
    if (buia) { buia.style.opacity = st.notte * 0.86; viva.style.opacity = st.tenda; }
    if (G?.ok && aperta < 1) {
      if (st.notte > 0) { mx.globalCompositeOperation = 'source-over'; mx.fillStyle = '#000'; mx.fillRect(0, 0, mappa.width, mappa.height); mx.globalCompositeOperation = 'lighter'; for (const l of L) { if (l.a <= 0.01) continue; const b = l.a * (0.78 + 0.22 * Math.sin(T * l.k * 1.7 + l.f)), r = l.r * 2.6 * mappa.width * (0.4 + 0.6 * l.a); mx.globalAlpha = clamp(b * 0.8); mx.drawImage(alone, (l.u + l.du) * mappa.width - r, (l.v + l.dv) * mappa.height - r * 0.86, r * 2, r * 1.72); } if (punt.f && st.entra < 0.1) { const u = vista[0] + punt.x / W * vista[2], v = vista[1] + punt.y / H * vista[3], r = mappa.width * (V ? 0.2 : 0.075); mx.globalAlpha = 0.5; mx.drawImage(alone, u * mappa.width - r, v * mappa.height - r, r * 2, r * 2); } mx.globalAlpha = 1; G.luce(mappa); }
      inquadra(z * 1.03, vB, 0.5); const px = P.sx, py = P.sy;
      const eh = V ? 0.17 : 0.2 * (W / H) / 1.78;
      G.disegna({ uVista: [vista[0] - px * 0.0022, vista[1] - py * 0.0012, vista[2], vista[3]], uFondo: [vB[0] + px * 0.0035, vB[1] + py * 0.002, vB[2], vB[3]], uRiq: K.riq, uTinta: [o[2], o[3], o[4]], uSole: [o[7], o[8], o[9]], uPunt: [px, py], uAsp: [W / H, 1], uTendaC: [K.ax, V ? 0.6 : 0.55], uEsp: o[1], uNebbia: o[5], uRaggi: o[6], uNotte: st.notte, uTenda: tr, uT: T, uErbaH: eh, uErbaY: 1 - eh * 0.7 + 0.09 * span(p, 0.02, 0.4) + py * 0.004, uFrondaW: V ? 0.75 : 0.36, uSat: o[10], uLato: V ? 1 : 1, uAlba: intro.luce });
      // se il telefono fatica si abbassa la risoluzione, mai il movimento
      const ora_ = performance.now(), d = ora_ - prima; prima = ora_; if (d < 200) { if (d > 27) lento++; else buoni++; } if (++passo > 70) { if (lento > 40 && q > 0.45) { q = Math.max(0.45, q * 0.8); misura(); } passo = lento = buoni = 0; }
    }
    // lucciole in volo
    vx.setTransform(1, 0, 0, 1, 0, 0); vx.clearRect(0, 0, volo.width, volo.height); const kd = volo.width / W;
    if (p < 0.4) { vx.setTransform(kd, 0, 0, kd, 0, 0); vx.globalCompositeOperation = 'lighter'; const f = (1 - span(p, 0.3, 0.38)) * intro.luce; for (let i = 0; i < 26; i++) { const g = i * 1.618, pr = 0.4 + (g % 1) * 1.4, x = ((g * 0.37 + T * 0.006 * pr + P.sx * -0.012 * pr) % 1.1) * W * 1.05 - W * 0.05, yy = (0.25 + 0.6 * ((g * 0.71) % 1) + Math.sin(T * 0.35 + i) * 0.03 - P.sy * 0.012 * pr) * H, r = (V ? 5 : 7) * pr; vx.globalAlpha = f * (0.35 + 0.35 * Math.sin(T * 0.8 + i * 2)); vx.drawImage(lume, x - r, yy - r, r * 2, r * 2); } }
    if (st.notte > 0 && aperta < 1) { vx.setTransform(kd, 0, 0, kd, 0, 0); vx.globalCompositeOperation = 'lighter'; const fz = (V ? 30 : 38) * (W > 1600 ? 1.25 : 1); for (const l of L) { l.du = Math.sin(T * 0.31 * l.k + l.f) * 0.006 * (0.4 + l.a); l.dv = Math.cos(T * 0.43 * l.k + l.f * 2) * 0.007 * (0.4 + l.a); const [x, yy] = suSchermo(l.u + l.du, l.v + l.dv), b = 0.72 + 0.28 * Math.sin(T * l.k * 1.7 + l.f), sp = Math.max(0, Math.sin(T * 1.3 * l.k + l.f)) ** 6 * 0.55, a = lerp(0.2 + sp, b, clamp(l.a)) * st.notte * (1 - aperta), r = fz * lerp(0.42, 1, l.a); vx.globalAlpha = clamp(a); vx.drawImage(lume, x - r, yy - r, r * 2, r * 2); } }
    lettere.forEach((l, i) => l.classList.toggle('acceso', st.notte > 0.6 && fr > (i + 1) / (lettere.length + 1) * 0.6));
    nome.style.opacity = 1 - span(p, 0.735, 0.765);
    if (accese !== visto) { visto = accese; stato.textContent = !accese ? '' : accese < soglia ? `Accese ${accese}. Con ${soglia} si illumina anche la tenda.` : accese < NL ? 'La tenda è accesa. Il campo si vede tutto.' : 'Tutto acceso. Continuate a scorrere ed entrate.'; bott.style.visibility = accese >= NL ? 'hidden' : ''; }
    for (const { f, a, b } of FASI) { const v = a < 0 ? Math.min(intro.luce, 1 - span(p, b - 0.025, b)) : span(p, a, a + 0.022) * (1 - span(p, b - 0.018, b)); f.style.opacity = v; f.style.visibility = v > 0.01 ? 'visible' : 'hidden'; if (a > 0) f.style.transform = `translateY(${(1 - span(p, a, a + 0.03)) * 40 - span(p, b - 0.02, b) * 30}px)`; }
    dentro(p, aperta);
  });

  function dentro(p, aperta) {
    dt.style.visibility = aperta > 0 ? 'visible' : 'hidden'; if (!aperta) { box.style.visibility = 'hidden'; return; } box.style.visibility = '';
    const kd = dt.width / W, corsa = 1 - (1 - span(p, 0.79, 0.93)) ** 1.55, f = corsa * (NF - 1), k = ease(span(f, 0, V ? 26 : 15));
    // il primo fotogramma sta esattamente sopra la tenda della foto, poi si allarga fino a riempire lo schermo
    const [xs] = suSchermo(K.sx, 0), [xd] = suSchermo(K.dx, 0), [, ya] = suSchermo(0, K.ay), fw = (xd - xs) / 0.45, fh = fw * 9 / 16, r0 = [xs - 0.275 * fw, ya - 0.064 * fh, fw];
    const cov = V ? H * 0.64 * 16 / 9 : Math.max(W, H * 16 / 9) * 1.01, r1 = [W / 2 - cov * (V ? 0.507 : 0.5), V ? H * 0.06 : (H - cov * 9 / 16) * 0.6, cov], x = lerp(r0[0], r1[0], k), y = lerp(r0[1], r1[1], k), w = Math.exp(lerp(Math.log(r0[2]), Math.log(r1[2]), k)), h = w * 9 / 16;
    const [A, B, t] = film.prendi(f); dx.setTransform(kd, 0, 0, kd, 0, 0); dx.globalCompositeOperation = 'source-over'; dx.clearRect(0, 0, W, H);
    // la porta: una fessura al centro che si apre a triangolo, poi tutta l'immagine
    const apre = ease(span(aperta, 0, 0.55)), tutta = span(aperta, 0.5, 1), C = [W * 0, W], fondo = `rgb(${lerp(5, 34, corsa)},${lerp(5, 18, corsa)},${lerp(9, 6, corsa)})`;
    const quadro = (im, al) => { if (!im) return; dx.globalAlpha = al; if (V) dx.drawImage(im, x + w * (380 / 1920), y, w * (1160 / 1920), h); else dx.drawImage(im, x, y, w, h); };
    if (tutta > 0) { dx.globalAlpha = tutta; dx.fillStyle = fondo; dx.fillRect(0, 0, W, H); quadro(A, tutta); if (B && t > 0.02) quadro(B, tutta * t); dx.globalAlpha = tutta;
      const sf = (x0, y0, x1, y1, a, b, c, d) => { const g = dx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, fondo); g.addColorStop(1, fondo.replace('rgb', 'rgba').replace(')', ',0)')); dx.fillStyle = g; dx.fillRect(a, b, c, d); }, m = h * 0.16;
      if (y > 0) sf(0, y, 0, y + m, 0, 0, W, y + m); if (y + h < H) sf(0, y + h, 0, y + h - m * 1.5, 0, y + h - m * 1.5, W, H); const xa = V ? x + w * 0.198 : x, xb = V ? x + w * 0.802 : x + w; if (xa > 0) sf(xa, 0, xa + m, 0, 0, 0, xa + m, H); if (xb < W) sf(xb, 0, xb - m, 0, xb - m, 0, W, H); }
    if (tutta < 1 && apre > 0) { const a = [0.5, 0.215], b = 0.09 * apre; dx.save(); dx.beginPath(); dx.moveTo(x + a[0] * w, y + a[1] * h); dx.quadraticCurveTo(x + (0.5 - b * 0.35) * w, y + 0.42 * h, x + (0.5 - b) * w, y + 0.555 * h); dx.lineTo(x + (0.5 + b) * w, y + 0.555 * h); dx.quadraticCurveTo(x + (0.5 + b * 0.35) * w, y + 0.42 * h, x + a[0] * w, y + a[1] * h); dx.clip(); quadro(A, 1); dx.restore(); }
    dx.globalAlpha = 1;
    // note
    const m = stretto(), a0 = 0.885, a1 = 1.0;
    note.forEach((n, i) => { const c = NOTE[i], q0 = a0 + (a1 - a0) * i / NOTE.length * (m ? 1.16 : 0.75), v = m ? span(p, q0, q0 + 0.007) * (i === NOTE.length - 1 ? 1 : 1 - span(p, q0 + 0.021, q0 + 0.0265)) : span(p, q0, q0 + 0.018); n.style.opacity = v; n.style.visibility = v > 0.01 ? 'visible' : 'hidden'; n.style.transform = `translateY(${(1 - v) * 18}px)`;
      const X = clamp(x + c.x * w, 14, W - 14), Y = y + c.y * h, g = segni[i], [pt, ce] = g.children; g.style.opacity = m && (c.x < 0.2 || c.x > 0.8) ? 0 : v; ce.setAttribute('cx', X); ce.setAttribute('cy', Y); if (m) { pt.setAttribute('d', ''); return; } const nx = c.lx * W, ny = c.ly * H, nw = n.offsetWidth, nh = n.offsetHeight, da = X > nx + nw ? [nx + nw + 6, ny + nh * 0.62] : X < nx ? [nx - 12, ny + 16] : Y > ny ? [clamp(X, nx, nx + nw), ny + nh + 8] : [clamp(X, nx, nx + nw), ny - 8]; const cx = (da[0] + X) / 2, cy = Math.max(da[1], Y) + (Y > da[1] + 60 ? -20 : 22); pt.setAttribute('d', `M${da[0]} ${da[1]}Q${cx} ${cy} ${X} ${Y}`); const len = 900; pt.style.strokeDasharray = len; pt.style.strokeDashoffset = len * (1 - v); });
  }
}

/* ── colazione ── */
function colazione() {
  const T = $('#tavolo'), S = $('#scelte'), testo = $('#cosa'), palco = $('#palco'), sez = $('.colazione'), velo = el('i', 'velo'); T.append(velo); let att = -1, mano = 0;
  const pezzi = COSE.map(([id, n, d, r], i) => { const b = el('button', 'cosa', `<img src="media/tavola/${id}.webp" alt="" loading="lazy">`); b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); b.style.cssText = `left:${r[0]}%;top:${r[1]}%;width:${r[2]}%`; b.addEventListener('click', () => scegli(i, 1)); b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && scegli(i, 1)); T.append(b); const s = el('button', '', n); s.type = 'button'; s.setAttribute('aria-pressed', 'false'); s.addEventListener('click', () => scegli(i, 1)); S.append(s); return { b, s, d }; });
  function scegli(i, a) { if (a) mano = performance.now(); if (i === att) return; att = i; pezzi.forEach((p, k) => { const su = k === i; p.s.setAttribute('aria-pressed', su); p.b.style.zIndex = su ? 5 : 1; gsap.to(p.b, { scale: su ? (stretto() ? 1.5 : 1.42) : 1, rotation: su ? (k % 2 ? 7 : -7) : 0, y: su ? -14 - COSE[k][3][1] / 100 * innerHeight * 0.12 : 0, duration: fermo ? 0 : 0.8, ease: 'back.out(1.5)', overwrite: true }); p.b.style.filter = su ? 'drop-shadow(0 26px 20px rgb(20 10 0/.75)) drop-shadow(0 0 44px rgb(30 18 8/.85))' : 'none'; }); gsap.to(velo, { opacity: i < 0 ? 0 : 1, duration: 0.5 }); velo.style.zIndex = 4; testo.textContent = i < 0 ? 'La sera scegliete l’ora, la mattina trovate la cesta sul tavolo.' : pezzi[i].d; }
  const posa = (p) => { const m = stretto(), z = lerp(1.42, 1.22, ease(p)); gsap.set(T, { xPercent: -50, yPercent: -50, x: m ? innerWidth * 0.12 : -innerWidth * 0.075, scale: m ? 1.02 + (z - 1.22) : z, rotation: lerp(-7, 0, ease(p)) }); };
  if (fermo) { posa(1); return; }
  posa(0);
  gsap.ticker.add(() => {
    const H = innerHeight, y = scrollY - sez.offsetTop; if (y < -H * 1.4 || y > sez.offsetHeight + H * 0.3) return; const a = ease(clamp(y / (H * 0.95)));
    // i due lembi della porta si scostano
    palco.classList.toggle('aperto', a > 0.6); if (a >= 1) palco.style.clipPath = 'none'; else { const c = 50, l = a * 175, t = 100 - a * 260; const pt = []; for (let i = 0; i <= 8; i++) { const k = i / 8; pt.push(`${c - l * k ** 1.5 * 1.0}% ${t + (101 - t) * k}%`); } for (let i = 8; i >= 0; i--) { const k = i / 8; pt.push(`${c + l * k ** 1.5}% ${t + (101 - t) * k}%`); } palco.style.clipPath = a <= 0 ? 'polygon(50% 100%,50% 100%,50% 100%)' : `polygon(${pt.join(',')})`; }
    posa(clamp(y / (H * 3.6))); const q = (y - H * 1.15) / (H * 2.35); if (performance.now() - mano > 5000) scegli(q < 0 ? -1 : Math.min(COSE.length - 1, Math.floor(q * COSE.length)));
  });
}

/* ── tende e letti ── */
function tende() {
  const Q = $('#quanti'), svg = $('#pianta'), NS = 'http://www.w3.org/2000/svg', img = $('#telo'), asta = $('#asta');
  svg.innerHTML = `<defs><radialGradient id="pav"><stop offset="0" stop-color="#fffdf4"/><stop offset=".82" stop-color="#f6eed6"/><stop offset="1" stop-color="#e0d5b4"/></radialGradient><filter id="om" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="5" dy="8" stdDeviation="6" flood-color="#5a5030" flood-opacity=".35"/></filter><linearGradient id="len" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#ece7dc"/></linearGradient></defs><g id="giro"><ellipse class="omb" cx="10" cy="16" fill="#6f9440" opacity=".4"/><polygon id="orlo" fill="url(#pav)" stroke="#16351f" stroke-width="2.5"/><circle id="tapp" fill="#e9b45a" opacity=".5"/></g><g id="letti" filter="url(#om)"></g><circle r="6" fill="#16351f"/><g id="quota" font-family="Livvic" font-size="34" font-weight="500" fill="#16351f" text-anchor="middle"><path stroke="#16351f" stroke-width="2" fill="none"/><text y="326"></text></g>`;
  const letto = (w, h, col) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="7" fill="url(#len)"/><rect x="${-w / 2}" y="${-h / 2 + h * 0.32}" width="${w}" height="${h * 0.68}" rx="7" fill="${col}"/><rect x="${-w / 2}" y="${-h / 2 + h * 0.32}" width="${w}" height="13" fill="#fffaf0"/>${(w > 100 ? [-1, 1] : [0]).map((s) => `<rect x="${s * w * 0.25 - (w > 100 ? w * 0.2 : w * 0.36)}" y="${-h / 2 + 9}" width="${w > 100 ? w * 0.4 : w * 0.72}" height="${h * 0.17}" rx="8" fill="#fff" stroke="#ddd6c6" stroke-width="1.5"/>`).join('')}`;
  // posizioni in centimetri dal palo: matrimoniale 160×200, singoli 80×190
  const posti = (n, d) => d === 4 ? [[0, -92, 0, 1]] : d === 5 ? [[0, -128, 0, 1], [-158, 50, 0, 0], [158, 50, 0, 0]].slice(0, n - 1) : [[0, -178, 0, 1], [-205, -10, 0, 0], [205, -10, 0, 0], [-118, 158, 0, 0], [118, 158, 0, 0]].slice(0, n - 1);
  const giri = { t: null }; let vecchia = null; const stt = { r: 200, h: 0.7 };
  const poli = (r) => Array.from({ length: 12 }, (_, i) => { const a = (i + 0.5) / 12 * Math.PI * 2; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(' ');
  const disegna = () => { $('#orlo').setAttribute('points', poli(stt.r)); const e = $('.omb', svg); e.setAttribute('rx', stt.r); e.setAttribute('ry', stt.r); $('#tapp').setAttribute('r', stt.r * 0.36); $('#quota path').setAttribute('d', `M${-stt.r} ${288}H${stt.r}M${-stt.r} 280v16M${stt.r} 280v16`); img.style.transform = `scale(${stt.h})`; asta.style.height = `${img.offsetHeight * stt.h * 0.985}px`; asta.style.marginLeft = `${-img.offsetWidth * stt.h * 0.5 - 14}px`; };
  imposta = (n, da) => {
    ospiti = n; const t = TENDE.find((x) => n <= x.max); $$('button', Q).forEach((b, i) => { const s = i + 1 === n; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1; }); if (da !== 'modulo') $('#fQuanti').value = n;
    $('#tNome').textContent = t.nome; $('#tTesto').textContent = t.testo; const sing = Math.max(0, n - 2); $('#tDati').innerHTML = `<dt>Letti</dt><dd>1 matrimoniale${sing ? ` e ${sing === 1 ? '1 singolo' : `${sing} singoli`}` : ''}</dd><dt>Diametro</dt><dd>${t.d} metri</dd><dt>Al centro</dt><dd>alta ${String(t.h).replace('.', ',')} metri</dd>`; $('#alta').textContent = `${String(t.h).replace('.', ',')} m`; $('#quota text').textContent = `${t.d} metri`; $('#tPianta').textContent = 'La pianta, con i letti in scala';
    const r = t.d === 6 ? 275 : t.d * 46.5, k = r / (t.d * 50), dur = fermo ? 0 : 0.9; gsap.to(stt, { r, h: { 4: 0.71, 5: 0.86, 6: 1 }[t.d], duration: dur, ease: 'back.out(1.6)', onUpdate: disegna, overwrite: true }); if (fermo) { stt.r = r; stt.h = { 4: 0.71, 5: 0.86, 6: 1 }[t.d]; disegna(); }
    const G = $('#letti'), P = posti(Math.max(2, n), t.d), nuovi = vecchia !== t.d; if (nuovi) G.innerHTML = ''; while (G.children.length > P.length) G.lastChild.remove();
    P.forEach(([x, y, a, m], i) => { if (G.children[i]) return; const g = document.createElementNS(NS, 'g'); g.innerHTML = m ? letto(160, 190, '#7fae4a') : letto(80, 190, i % 2 ? '#f2b24a' : '#d98d4e'); G.append(g); const X = x * k, Y = y * k; if (fermo) g.setAttribute('transform', `translate(${X} ${Y}) scale(${k})`); else gsap.fromTo(g, { x: X * 1.9, y: Y * 1.9 - 90, scale: k * 1.3, opacity: 0, rotation: x > 0 ? 18 : -18 }, { x: X, y: Y, scale: k, opacity: 1, rotation: a, duration: 0.85, delay: i * 0.08, ease: 'back.out(1.4)' }); }); vecchia = t.d;
  };
  for (let n = 1; n <= 6; n++) { const b = el('button', '', `<span>${n}</span>`); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', n === 1 ? '1 persona' : `${n} persone`); b.addEventListener('click', () => imposta(n)); Q.append(b); $('#fQuanti').append(new Option(n === 1 ? '1 persona' : `${n} persone`, n)); }
  Q.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); imposta(clamp(ospiti + d, 1, 6)); Q.children[ospiti - 1].focus({ preventScroll: true }); });
  imposta(2); img.decode?.().then(disegna, () => {}); addEventListener('resize', disegna);
  if (fermo) return;
  // le creste: punte di tende che si montano sul bordo
  const C = $('#creste'), N = stretto() ? 5 : 9, alt = Array.from({ length: N }, (_, i) => 0.45 + 0.55 * Math.abs(Math.sin(i * 2.1 + 0.8)));
  gsap.ticker.add(() => { const r = $('#tende').getBoundingClientRect().top / innerHeight; if (r > 1.3 || r < -0.4) return; const k = span(r, 1.05, 0.35), pt = ['0% 100%']; alt.forEach((a, i) => { const x0 = i / N * 100, x1 = (i + 1) / N * 100, m = (x0 + x1) / 2, h = 100 - 100 * a * ease(span(k, i / N * 0.45, i / N * 0.45 + 0.55)), v = 100; for (let j = 0; j <= 12; j++) { const u = j / 12, w = 1 - Math.abs(u * 2 - 1); pt.push(`${lerp(x0, x1, u)}% ${lerp(v, h, w ** 1.55)}%`); } }); pt.push('100% 100%'); C.style.clipPath = `polygon(${pt.join(',')})`; });
  let primo = false; ScrollTrigger.create({ trigger: '.misura', start: 'top 75%', once: true, onEnter: () => { if (primo) return; primo = true; gsap.fromTo(stt, { h: 0.05 }, { h: { 4: 0.71, 5: 0.86, 6: 1 }[TENDE.find((x) => ospiti <= x.max).d], duration: 1.2, ease: 'elastic.out(1,.7)', onUpdate: disegna }); } });
}

/* ── il campo dall'alto ── */
function intorno() {
  const box = $('#tappe'), terra = $('#terra'), scia = $('#scia'), passo = $('#passo'), sez = $('#intorno'), buio = $('#buio'), lumi = $('#lumi');
  const carte = TAPPE.map((t) => { const d = el('div', `tappa${t.dx ? ' destra' : ''}`, `<h2>${t.t}</h2><p>${t.d}</p>`); box.append(d); return d; });
  for (const [x, y, r] of TENDE_MAPPA) { const i = el('i'); i.style.cssText = `left:${x}px;top:${y}px;width:${r * 2}px;height:${r * 2}px;background:radial-gradient(closest-side,rgb(255 190 70/.95),rgb(255 150 30/.34) 42%,transparent)`; lumi.append(i); }
  const fu = el('i'); fu.style.cssText = 'left:540px;top:262px;width:330px;height:330px;background:radial-gradient(closest-side,rgb(255 220 130),rgb(255 120 20/.6) 22%,rgb(255 90 0/.2) 55%,transparent)'; lumi.append(fu);
  for (let i = 0; i < 46; i++) { const p = el('i'), r = 7 + caso() * 9; p.style.cssText = `left:${60 + caso() * 820}px;top:${40 + caso() * 660}px;width:${r * 2}px;height:${r * 2}px;background:radial-gradient(closest-side,#f4ffb0,rgb(200 255 70/.5) 30%,transparent)`; lumi.append(p); }
  // il cammino: una curva morbida che passa per i punti di ogni tappa
  const punti = TAPPE.flatMap((t) => t.p), tratto = (n) => punti.slice(0, n).reduce((s, p, i, a) => { if (!i) return `M${p}`; const z = (k) => a[clamp(k, 0, a.length - 1)], q = (k, u) => k.map((v, j) => v + u[j]), m = (k) => { const A = punti[Math.max(0, k - 1)], B = punti[Math.min(punti.length - 1, k + 1)]; return [(B[0] - A[0]) / 7, (B[1] - A[1]) / 7]; }, c1 = q(z(i - 1), m(i - 1)), c2 = q(p, m(i).map((v) => -v)); return `${s}C${c1} ${c2} ${p}`; }, ''); let quanti = 0; const passi = TAPPE.map((t) => { quanti += t.p.length; scia.setAttribute('d', tratto(quanti)); return scia.getTotalLength(); }); passi.forEach((l, i) => { TAPPE[i].s = l / passi.at(-1); });
  if (fermo) return;
  const L = scia.getTotalLength(); scia.style.strokeDasharray = 'none';
  // la linea tratteggiata si scopre con una maschera dello stesso tracciato
  const s = scia.ownerSVGElement, NS = s.namespaceURI, mk = document.createElementNS(NS, 'mask'), mp = scia.cloneNode(); mk.id = 'svela'; mk.setAttribute('maskUnits', 'userSpaceOnUse'); mk.setAttribute('width', 2000); mk.setAttribute('height', 1500); mp.removeAttribute('id'); mp.style.cssText = `fill:none;stroke:#fff;stroke-width:20;stroke-dasharray:${L};stroke-dashoffset:${L}`; mk.append(mp); s.prepend(mk); scia.style.strokeDasharray = '1 17'; scia.setAttribute('mask', 'url(#svela)');
  const n = TAPPE.length, cam = { x: 0, y: 0, z: 0 }; let prima = true;
  gsap.ticker.add(() => {
    const H = innerHeight, W = innerWidth, r = sez.getBoundingClientRect(); if (r.top > H * 1.1 || r.bottom < -H * 0.1) return;
    const q = clamp(-r.top / (r.height - H)) * n, m = stretto(), i = Math.min(n - 1, Math.floor(q)), t = q - i, da = TAPPE[Math.max(0, i - 1)], a = TAPPE[i], k = i === 0 ? 1 : ease(span(t, 0, 0.4)), len = L * (i === 0 ? lerp(0, a.s, span(t, 0, 0.5)) : lerp(da.s, a.s, k)), P = scia.getPointAtLength(len); mp.style.strokeDashoffset = L - len; passo.style.transform = `translate(${P.x}px,${P.y}px)`;
    const zb = Math.max(W / 2000, H / 1500), fin = i === n - 1 ? k : 0, z = zb * (m ? 1.25 : lerp(1.5, 1.4, fin)) * (i === 0 ? lerp(0.8, 1, ease(span(t, 0, 0.4))) : 1) * (1 - 0.13 * Math.sin(Math.PI * (i === 0 ? 0 : k)));
    const cx = m ? W / 2 : W * 0.62, cy = m ? H * 0.4 : H * 0.5, X = clamp(cx - P.x * z, W - 2000 * z, 0), Y = clamp(cy - P.y * z, H - 1500 * z, 0), am = prima ? 1 : 0.14; prima = false; cam.x += (X - cam.x) * am; cam.y += (Y - cam.y) * am; cam.z += (z - cam.z) * am; terra.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.z})`;
    carte.forEach((c, j) => { const v = j === i ? span(t, i === 0 ? 0.02 : 0.24, i === 0 ? 0.14 : 0.37) * (j === n - 1 ? 1 : 1 - span(t, 0.94, 1)) : 0; c.style.opacity = v; c.style.visibility = v > 0.01 ? 'visible' : 'hidden'; c.style.transform = `translateY(${(1 - v) * 40}px) rotate(${(1 - v) * -2}deg)`; });
    const sera = fin; buio.style.opacity = sera * 0.76; lumi.style.opacity = sera; fu.style.transform = `scale(${1 + 0.07 * Math.sin(performance.now() / 130)})`;
  });
}

/* ── quando venite ── */
function quando() {
  const F = $('#fili'), oggi = new Date(), dopoS = oggi.getMonth() + 1 > PRIMO + MESI.length - 1 ? 1 : 0, anno = oggi.getFullYear() + dopoS; let m = 2, da = null, a = null;
  const g = (mm, d) => new Date(anno, PRIMO + mm, d), sel = $('#fQuanti'), risp = $('#risposta');
  const nomeG = (d) => `${d.getDate()} ${MESI[d.getMonth() - PRIMO].toLowerCase()}`;
  const con = (pre, d) => `${[8, 11].includes(d.getDate()) ? `${pre}l’` : `${pre} `}${nomeG(d)}`; // dall’11, al 14
  function monta() {
    $('#mese').textContent = `${MESI[m]} ${anno}`; $('#prima').disabled = m === 0; $('#dopo').disabled = m === MESI.length - 1; F.innerHTML = '<div class="settimana" aria-hidden="true"><span>lun</span><span>mar</span><span>mer</span><span>gio</span><span>ven</span><span>sab</span><span>dom</span></div>';
    const sfas = (g(m, 1).getDay() + 6) % 7, tot = new Date(anno, PRIMO + m + 1, 0).getDate(), righe = Math.ceil((sfas + tot) / 7);
    for (let r = 0; r < righe; r++) { const f = el('div', 'filo', '<svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path/></svg>'); f.firstChild.firstChild.setAttribute('d', 'M0 2Q100 44 200 2'); const larg = Math.min(1060, innerWidth) - (stretto() ? 28 : innerWidth * 0.06), VW = innerWidth, Wt = larg + VW; for (let c = 0; c < 7; c++) { const d = r * 7 + c - sfas + 1; if (d < 1 || d > tot) { f.append(el('span')); continue; } const D = g(m, d), b = el('button', '', `<span>${d}</span>`); b.type = 'button'; b.dataset.t = +D; b.setAttribute('aria-label', nomeG(D)); const u = (VW / 2 + larg * (c + 0.5) / 7) / Wt; b.style.top = `${2 * (1 - u) ** 2 + 88 * u * (1 - u) + 2 * u * u - 3}px`; b.addEventListener('click', () => tocca(D)); f.append(b); } F.append(f); }
    luci(); if (!fermo) gsap.from($$('.filo button', F), { y: -16, rotation: (i) => (i % 2 ? 8 : -8), transformOrigin: '50% 0%', duration: 0.9, ease: 'elastic.out(1,.5)', stagger: 0.008 });
  }
  function luci() { let k = 0; $$('.filo button', F).forEach((b) => { const t = +b.dataset.t, s = da && (t === +da || (a && t >= +da && t <= +a)), era = b.classList.contains('acceso'); b.setAttribute('aria-pressed', !!s); if (s && !era && !fermo) gsap.delayedCall(k++ * 0.05, () => b.classList.add('acceso')); else b.classList.toggle('acceso', !!s); }); }
  const notti = () => Math.round((a - da) / 864e5);
  function lucciole() { const x = +da, i = +new Date(anno, 4, 20), f = +new Date(anno, 6, 10); return x >= i && x <= f ? ' In questo periodo di solito ci sono anche le lucciole.' : ''; }
  function tocca(D) { if (!da || a || D <= da) { da = D; a = null; $$('.filo .acceso', F).forEach((b) => b.classList.remove('acceso')); } else a = D; luci(); risp.textContent = ''; $('#aiuto').textContent = a ? `${con('Dal', da)} ${con('al', a)}: ${notti() === 1 ? 'una notte' : `${notti()} notti`}.${lucciole()}` : `Arrivo: ${nomeG(da)}. Ora toccate il giorno di partenza.`; }
  $('#prima').addEventListener('click', () => { m--; monta(); }); $('#dopo').addEventListener('click', () => { m++; monta(); });
  F.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key], b = $$('.filo button', F), i = b.indexOf(document.activeElement); if (k && i >= 0) { e.preventDefault(); b[clamp(i + k, 0, b.length - 1)].focus(); } });
  sel.value = 2; sel.addEventListener('change', () => imposta(+sel.value, 'modulo'));
  $('#richiesta').addEventListener('submit', (e) => { e.preventDefault(); if (!a) { risp.textContent = da ? 'Manca il giorno di partenza: toccate una lampadina più avanti.' : 'Prima scegliete le date: toccate arrivo e partenza sul calendario.'; return; } const t = TENDE.find((x) => ospiti <= x.max).nome.toLowerCase(), n = $('#fNome').value.trim(), o = $('#fOra').value; risp.textContent = `${n ? `${n}, la` : 'La'} richiesta sarebbe questa: ${t}, ${con('dal', da)} ${con('al', a)}, ${ospiti === 1 ? '1 persona' : `${ospiti} persone`}, ${o === 'non serve' ? 'senza colazione' : `colazione ${o}`}. È un modulo dimostrativo: non è stato inviato nulla.`; });
  monta(); let lw = innerWidth; addEventListener('resize', () => { if (innerWidth !== lw) { lw = innerWidth; monta(); } });
}
