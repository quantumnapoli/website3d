// MONTAMONDO — regia: lo scroll monta i monumenti uno dopo l'altro.
// g va da 0 a 6: la parte intera è il monumento, la parte decimale il suo montaggio; da 5 a 6 stanno tutti insieme in scala vera.
import { gsap, ScrollTrigger, smoothScroll, createPointer, isMobile, reducedMotion, clamp, span } from './_shared/engine/flat/index.js';
import { MONUMENTI } from './dati.js';

const $ = (s) => document.querySelector(s), root = document.documentElement, N = MONUMENTI.length, liscia = (t) => t * t * (3 - 2 * t);
const FINITO = 0.77, PESI = [1, 1, 1, 1, 1, 0.75], TOT = PESI.reduce((a, b) => a + b, 0);
const params = new URLSearchParams(location.search);
const okGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

/* elenco finale (è anche la versione senza 3D) */
const fermo = reducedMotion || params.has('nowebgl') || !okGL();
MONUMENTI.forEach((m, i) => {
  const b = document.createElement(fermo ? 'div' : 'button'); b.className = 'opera'; b.style.setProperty('--mc', m.testo); if (!fermo) b.type = 'button';
  b.innerHTML = `<span class="opera__f"><img src="media/${m.id}.webp" alt="${m.nome}, modello 3D" width="800" height="800" loading="lazy" decoding="async"></span><b>${m.nome}</b><span>${m.luogo}, ${m.metri} m</span>`;
  if (!fermo) b.addEventListener('click', () => vai(i, true)); $('#griglia').append(b);
});

let S, lenis, vai = () => {};
if (fermo) { root.classList.remove('is-boot'); root.classList.add('fermo'); document.body.setAttribute('data-no-webgl', ''); } else avvia();

async function avvia() {
  const { creaScena } = await import('./scena.js'), nEl = $('#caricaN'), cont = { n: 0 };
  S = await creaScena($('#gl'), { mobile: isMobile, passo: async (_, n) => { gsap.to(cont, { n, duration: 0.3, onUpdate: () => { nEl.textContent = Math.round(cont.n).toLocaleString('it'); } }); await new Promise((r) => setTimeout(r, 30)); } });
  lenis = smoothScroll();
  const st = { g: 0, gv: 0, drag: 0, vd: 0, smonta: 0, giu: false, punti: 0, pezzi: 0, nome: 0, i: -1 }, P = createPointer(), viaggio = $('#viaggio');

  /* navigazione */
  const taccheOl = $('#tacche');
  MONUMENTI.forEach((m, i) => { const li = document.createElement('li'); li.innerHTML = `<button type="button" aria-label="${m.nome}">${m.nome}</button>`; li.firstChild.style.setProperty('--mc', m.c); li.firstChild.addEventListener('click', () => vai(i)); taccheOl.append(li); });
  const tacche = [...taccheOl.children];
  const daG = (g) => { const i = Math.min(5, Math.floor(g)); let s = 0; for (let k = 0; k < i; k++) s += PESI[k]; return (s + (g - i) * PESI[i]) / TOT; }, aG = (p) => { let s = p * TOT; for (let k = 0; k < 6; k++) { if (s <= PESI[k] || k === 5) return k + clamp(s / PESI[k]); s -= PESI[k]; } return 6; };
  const yDi = (g) => viaggio.offsetTop + daG(g) * (viaggio.offsetHeight - innerHeight);
  vai = (i, daZero) => {
    i = clamp(i, 0, N); const g = i === N ? 5.95 : i + FINITO, d = Math.abs(g - st.g);
    // per i salti lunghi si parte dal cambio di monumento, così si vede sempre il montaggio intero
    if (daZero || d > 1.4) { const y0 = yDi(Math.max(0, i - 0.1)); if (lenis) lenis.scrollTo(y0, { immediate: true, force: true }); else scrollTo(0, y0); st.gv = st.g = Math.max(0, i - 0.1); }
    if (lenis) lenis.scrollTo(yDi(g), { duration: clamp(Math.abs(g - st.g) * 5.2, 1.2, 5.6), easing: (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2), force: true }); else scrollTo({ top: yDi(g), behavior: 'smooth' });
  };
  const corrente = () => (st.g >= 5 ? 5 : Math.floor(st.g + 0.08));
  $('#prima').addEventListener('click', () => { const i = corrente(), q = st.g - i; if (q > 0.4 && i < 5 && q < FINITO - 0.05) vai(i); else vai(Math.max(0, i - 1)); });
  $('#dopo').addEventListener('click', () => { const i = corrente(), q = st.g - i; vai(q < FINITO - 0.06 ? i : i + 1); });
  $('#su').addEventListener('click', () => { if (lenis) lenis.scrollTo(0, { duration: 1.6 }); else scrollTo(0, 0); });

  /* smonta: tieni premuto (mouse, dito o tastiera) */
  const bt = $('#smonta'), giu = (v) => { if (st.giu === v) return; st.giu = v; bt.classList.toggle('giu', v); gsap.to(st, { smonta: v ? 1 : 0, duration: v ? 1.1 : 1.3, ease: v ? 'power2.out' : 'power3.inOut', overwrite: 'auto' }); };
  bt.addEventListener('pointerdown', (e) => { bt.setPointerCapture(e.pointerId); giu(true); }); for (const e of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) bt.addEventListener(e, () => giu(false));
  bt.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); giu(true); } }); bt.addEventListener('keyup', () => giu(false)); bt.addEventListener('contextmenu', (e) => e.preventDefault());

  /* trascina per girare */
  const cv = $('#gl'); let ux = null;
  cv.addEventListener('pointerdown', (e) => { ux = e.clientX; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', (e) => { if (ux === null) return; st.vd = ((e.clientX - ux) / innerWidth) * (isMobile ? 5 : 4); st.drag += st.vd; ux = e.clientX; });
  for (const e of ['pointerup', 'pointercancel']) cv.addEventListener(e, () => { ux = null; });

  /* testi */
  const T = { titolo: $('#titolo'), dove: $('#dove'), frase: $('#frase'), metri: $('#metri'), fasi: $('#fasi'), fatti: $('#fatti') }; let righe = [];
  function testi(i) {
    if (st.i === i) return; st.i = i; const m = MONUMENTI[i];
    for (const [k, v] of [['--c', m.c], ['--testo', m.testo], ['--chiaro', m.chiaro]]) root.style.setProperty(k, v);
    T.titolo.textContent = m.nome; T.dove.textContent = `${m.luogo}, ${m.anni}`; T.frase.textContent = m.frase; $('#stato').textContent = `${m.nome}, ${m.luogo}, ${m.metri} metri`;
    T.fasi.innerHTML = S.opere[i].d.fasi.map((f) => `<li>${f}</li>`).join(''); righe = [...T.fasi.children]; T.fatti.innerHTML = m.fatti.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
    S.colori(m);
  }

  /* inquadrature */
  let W, H, mob; const Q = [];
  function misura() {
    S.misura(); W = S.W; H = S.H; mob = W < 761 || W / H < 0.8;
    // il nome sta sopra i testi, qualunque sia l'altezza dello schermo
    const base = Math.min(H * 0.475, $('#scheda').offsetTop - 12, $('#lavori').offsetTop - 12);
    MONUMENTI.forEach((m, i) => {
      const alto = m.alto + (m.largo * Math.sin(m.el)) * 0.42;
      if (mob) { const alta = H * 0.42, u = Math.min((W * (m.id === 'towerbridge' ? 1.16 : 0.98)) / m.largo, alta / alto); Q[i] = { u, cx: W / 2, cy: H * 0.585 - (alto * u) / 2 + (i === 0 ? 14 : -8), nomeW: W * 0.88, nomeH: H * 0.18, z: -2.4, base: H * 0.29 }; } else { const u = Math.min((W * 0.5) / m.largo, (H * 0.735) / alto); Q[i] = { u, cx: W / 2, cy: Math.min(H * 0.82, H - 100 - u * m.largo * 0.6 * Math.sin(m.el)) - (m.alto * u) / 2, nomeW: W * 0.88, nomeH: Math.min(H * 0.345, base - 84), z: -3, base }; }
    });
  }
  misura(); addEventListener('resize', () => { misura(); ScrollTrigger.refresh(); });

  /* la fila finale, in scala vera */
  const KS = 0.0078, larg = [1.05, 1.62, 2.25, 0.98, 1.5], spazio = 0.42, totL = larg.reduce((a, b) => a + b, 0) + spazio * 4, XS = []; { let x = -totL / 2; larg.forEach((l) => { XS.push(x + l / 2); x += l + spazio; }); }
  const targhe = MONUMENTI.map((m) => { const d = document.createElement('p'); d.className = 'targa'; d.style.cssText = `margin:0;--mc:${m.testo}`; d.innerHTML = `<b>${m.nome}</b><span>${m.metri} m</span>`; $('#targhe').append(d); return d; });
  const bCurva = (q) => { const t = span(q, 0.09, 0.67); return t * 0.6 + liscia(t) * 0.4; };
  let ultimo = '';

  function quadro(t, dt) {
    st.gv += (st.g - st.gv) * Math.min(1, dt * (isMobile ? 14 : 9)); if (Math.abs(st.g - st.gv) < 0.0004) st.gv = st.g;
    if (ux === null) { st.drag += st.vd * 0.92; st.vd *= 0.92; st.drag *= 1 - Math.min(1, dt * 0.55); }
    const g = clamp(st.gv, 0, 6), insieme = g >= 5, i = insieme ? 4 : Math.min(4, Math.floor(g)), q = g - i, px = P.sx * 0.12;
    if (insieme) return fila(g - 5, t, px);
    const m = MONUMENTI[i], O = S.opere[i], b = bCurva(q), esce = span(q, 0.86, 0.965), entra = i ? span(q, 0, 0.1) : st.pezzi, nx = Math.min(4, i + 1);
    testi(i); S.opere.forEach((o, k) => { o.g.visible = k === i; });
    const rot = (k, qq) => MONUMENTI[k].az + (mob && k === 2 ? 0.42 : 0) + (qq - 0.5) * MONUMENTI[k].giro + st.drag + px, ra = rot(i, q), U = O.U;
    O.g.position.set(0, 0, 0); O.g.scale.setScalar(m.scala); O.g.rotation.y = ra; O.lm.opacity = 0.55;
    U.uB.value = b; U.uEntra.value = entra; U.uEsce.value = esce; U.uApre.value = st.smonta; U.uTempo.value = t; U.uLargo.value = mob ? 0.75 : 1; U.uLeva.value = m.id === 'towerbridge' ? liscia(span(q, 0.7, 0.8)) * (1 - liscia(span(q, 0.84, 0.88))) : 0;
    // la camera passa da un'inquadratura all'altra mentre i puntini si trasformano
    const mx = span(q, 0.88, 1), a = Q[i], z = Q[nx], k = i < 4 ? liscia(mx) : 0, L = (x, y) => x + (y - x) * k, mz = MONUMENTI[nx];
    S.guarda({ u: L(a.u, z.u), cx: L(a.cx, z.cx), cy: L(a.cy, z.cy), ty: L(m.alto, mz.alto) / 2, el: L(m.el, mz.el) + P.sy * 0.02 });
    S.ombra(Math.max(m.largo, m.alto) * 0.95); S.raggioPav(mob ? 4 : 5.2);
    S.nomi.forEach((n, j) => { if (j !== i) n.gr.visible = false; }); S.nome(i, a.nomeW, a.nomeH, a.z, i ? span(q, 0, 0.13) : st.nome, span(q, 0.84, 0.93), a.base);
    S.gru(m, liscia(i ? span(q, 0.03, 0.12) : st.pezzi) * (1 - liscia(span(q, 0.66, 0.74))), b, t);
    S.punti({ a: m.id, b: mz.id, mix: i < 4 ? mx : 0, build: b * (1 - st.smonta * 0.95), tutti: Math.max(span(q, 0.86, 0.9), i ? 1 - span(q, 0, 0.09) : 0), alfa: (i === 4 ? 1 - span(q, 0.92, 0.99) : 1) * (0.9 - 0.25 * (1 - Math.max(esce, 1 - entra))), raggruppa: i ? 1 : st.punti, ra, rb: rot(nx, 0), t });
    /* interfaccia */
    const v = (1 - span(q, 0.84, 0.91)) * (i ? span(q, 0.02, 0.09) : 1), fin = span(q, 0.69, 0.76);
    if (st.pronto) { gsap.set('#scheda', { autoAlpha: v, y: (1 - v) * 18 }); gsap.set('#lavori', { autoAlpha: v, y: (1 - v) * 18 }); }
    gsap.set('#insieme', { autoAlpha: 0 }); $('#invito').style.opacity = g > 0.03 ? 0 : 1;
    T.metri.textContent = Math.round(O.d.quota(b) * (1 - st.smonta)); T.fasi.style.opacity = 1 - fin; T.fatti.style.opacity = fin; bt.style.setProperty('--k', st.smonta);
    const fz = b * righe.length; righe.forEach((r, j) => { r.style.setProperty('--p', clamp(fz - j)); r.classList.toggle('on', fz > j && fz <= j + 1); });
    tacche.forEach((l, j) => { l.firstChild.style.setProperty('--p', j < i ? 1 : j === i ? span(q, 0, FINITO) : 0); l.classList.toggle('on', j === i); });
    // si ridisegna solo se serve: i pezzi sospesi si muovono da soli, il monumento finito no
    const fermoOra = b > 0.999 && st.smonta < 0.001 ? '' : t.toFixed(2), firma = [g.toFixed(4), ra.toFixed(4), P.sy.toFixed(3), st.smonta.toFixed(3), entra, st.nome, st.punti, W, H, fermoOra].join();
    if (firma !== ultimo) { ultimo = firma; S.disegna(true); }
  }

  const v3 = S.camera.position.clone();
  function fila(q, t, px) {
    testi(4); const u0 = mob ? (W * 1.0) / (totL * 0.42) : Math.min((W * 0.9) / totL, (H * 0.6) / 2.6), el = 0.12, pan = mob ? (span(q, 0.3, 0.98) - 0.5) * totL * 0.6 : 0;
    S.guarda({ u: u0, cx: W / 2, cy: mob ? H * 0.55 : H * 0.52, ty: 1.15, el: el + P.sy * 0.02, x: pan });
    S.nomi.forEach((n) => { n.gr.visible = false; }); S.gru(MONUMENTI[4], 0, 0, 0); S.punti({ alfa: 0 }); S.ombra(totL * 0.56); S.raggioPav(6);
    S.opere.forEach((o, k) => { const r = k * 0.07, U = o.U; o.g.visible = true; o.g.position.set(XS[k], 0, 0); o.g.scale.setScalar(KS); o.g.rotation.y = [0.5, -0.35, 0.16, 0.3, -0.3][k] + st.drag * 0.6 + px * 0.6; o.lm.opacity = 0.25; U.uEsce.value = 0; U.uApre.value = 0; U.uLeva.value = 0; U.uTempo.value = t; U.uLargo.value = 0.6; U.uEntra.value = span(q, r, r + 0.1); U.uB.value = liscia(span(q, 0.02 + r, 0.4 + r)); });
    const v = span(q, 0.12, 0.28); gsap.set('#insieme', { autoAlpha: v }); gsap.set(['#scheda', '#lavori'], { autoAlpha: 0 }); $('#invito').style.opacity = 0;
    targhe.forEach((d, k) => { v3.set(XS[k], 0, 0.45).project(S.camera); d.style.transform = `translate(${((v3.x + 1) / 2) * W}px, ${((1 - v3.y) / 2) * H + 14}px) translateX(-50%)`; });
    tacche.forEach((l) => { l.firstChild.style.setProperty('--p', 1); l.classList.remove('on'); });
    const firma = 'f' + [q.toFixed(4), st.drag.toFixed(4), px.toFixed(4), P.sy.toFixed(3), W, H, q < 0.72 ? t.toFixed(2) : ''].join(); if (firma !== ultimo) { ultimo = firma; S.disegna(true); }
  }

  ScrollTrigger.create({ trigger: viaggio, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { st.g = aG(s.progress); }, onRefresh: (s) => { st.g = aG(s.progress); } });
  ScrollTrigger.create({ trigger: '#elenco', start: 'top 94%', onEnter: () => $('.testa').classList.add('via'), onLeaveBack: () => $('.testa').classList.remove('via') });
  let vista = true; new IntersectionObserver(([e]) => { vista = e.isIntersecting; }).observe(viaggio);
  st.gv = st.g; let t0 = performance.now();
  gsap.ticker.add(() => { const n = performance.now(), dt = Math.min(0.05, (n - t0) / 1000); t0 = n; if (vista && !document.hidden) quadro(n / 1000, dt); });

  /* entrata: i puntini sparsi a terra si alzano e disegnano il monumento, poi arrivano i pezzi e il nome */
  document.fonts.ready.then(() => {
    root.classList.remove('is-boot'); root.classList.add('is-ready'); st.pronto = false; gsap.set(['#scheda', '#lavori', '#tappe', '#invito'], { opacity: 0 });
    const veloce = st.g > 0.15 || params.has('subito');
    const tl = gsap.timeline({ onComplete: () => { st.pronto = true; } });
    tl.to(st, { punti: 1, duration: 1.5, ease: 'power3.inOut' }, 0).to(st, { nome: 1, duration: 1.3, ease: 'power2.out' }, 0.7).to(st, { pezzi: 1, duration: 1.5, ease: 'power2.out' }, 1.0).to(['#scheda', '#lavori'], { opacity: 1, duration: 0.7, stagger: 0.1 }, 1.2).to(['#tappe', '#invito'], { opacity: 1, duration: 0.7, clearProps: 'opacity' }, 1.5);
    if (veloce) tl.progress(1);
  });
  if (location.hostname === '127.0.0.1') window.__M = { S, st, foto: (i) => { vista = false; const m = MONUMENTI[i], O = S.opere[i], U = O.U; S.misura(); S.nomi.forEach((n) => { n.gr.visible = false; }); S.gru(m, 0, 0, 0); S.punti({ alfa: 0 }); S.colori(m); S.opere.forEach((o, k) => { o.g.visible = k === i; }); O.g.position.set(0, 0, 0); O.g.scale.setScalar(m.scala); O.g.rotation.y = m.az + m.giro * 0.3; U.uB.value = 1; U.uEntra.value = 1; U.uEsce.value = 0; U.uApre.value = 0; U.uLeva.value = i === 2 ? 0.6 : 0; const u = Math.min((S.W * 0.96) / m.largo, (S.H * 0.84) / m.alto); S.guarda({ u, cx: S.W / 2, cy: S.H * 0.52, ty: m.alto / 2, el: m.el }); S.ombra(Math.max(m.largo, m.alto) * 0.95); S.raggioPav(4.5); S.disegna(); }, vaiG: (g) => { const y = yDi(g); lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); st.g = st.gv = g; } };
}
