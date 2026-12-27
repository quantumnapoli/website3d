// SALIDRITTO: regia. La corsa (scroll, pulsantiera, cabina tirata), poi le sezioni.
import { gsap, ScrollTrigger, smoothScroll, createPointer, reducedMotion, clamp, lerp, span, ease } from './_shared/engine/flat/index.js';
import { PIANI, CARICHI, SCALE, RINNOVI, FASI } from './dati.js';
import { creaTorre, corsa } from './torre.js';
import { disegnaVecchia, disegnaNuova } from './pulsantiere.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const fermo = reducedMotion || new URLSearchParams(location.search).has('fermo');
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const arrivo = (s) => { const r = s.getBoundingClientRect(), h = r.height - innerHeight; return h > 0 ? clamp(-r.top / h) : 0; };
const vicino = (s, m = 0.5) => { const r = s.getBoundingClientRect(); return r.bottom > -innerHeight * m && r.top < innerHeight * (1 + m); };

if (fermo) root.classList.add('fermo');
root.classList.remove('is-boot');
const lenis = fermo ? null : smoothScroll(), P = createPointer();
let vai = () => {};
torre(); testata(); montascale(); misure(); rinnovo(); manutenzione(); lavoro(); preventivo(); piede();
addEventListener('load', () => ScrollTrigger.refresh());

/* ── testata ── */
function testata() {
  const t = $('#testa'), b = $('#apri'), apri = (a) => { t.classList.toggle('aperta', a); b.setAttribute('aria-expanded', a); $('span', b).textContent = a ? 'Chiudi' : 'Menu'; a ? lenis?.stop() : lenis?.start(); };
  b.addEventListener('click', () => apri(!t.classList.contains('aperta')));
  $$('a', t).forEach((a) => a.addEventListener('click', () => apri(false), { capture: true }));
  $$('[data-vai]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); vai(+a.dataset.vai); }, { capture: true }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && t.classList.contains('aperta')) { apri(false); b.focus({ preventScroll: true }); } });
  let y0 = 0; addEventListener('scroll', () => { const y = scrollY; t.classList.toggle('solida', y > innerHeight * 0.12); if (!t.classList.contains('aperta')) t.classList.toggle('via', y > y0 + 1 && y > innerHeight * 0.12 && !t.contains(document.activeElement)); if (Math.abs(y - y0) > 1) y0 = y; }, { passive: true });
}

/* ── la torre ── */
async function torre() {
  const sez = $('#torre'), cv = $('#corsa'), scena = $('#scena'), cartelli = $('#cartelli'), col = $('#colonna'), cab = $('#cabina'), pul = $('#pulsantiera'), dP = $('#dPiano'), dF = $('#dFreccia'), ann = $('#annuncio');
  PIANI.forEach((p, i) => { const s = el('article', 'cartello', `<h2>${p.titolo}</h2><p>${p.testo}</p><ul>${p.voci.map((v) => `<li>${v}</li>`).join('')}</ul>`); s.id = `piano-${i}`; s.style.setProperty('--m', p.muro); s.style.setProperty('--k', p.inchiostro); if (fermo) { const nome = { casa: 'casa.webp', ospedale: 'ospedale.webp', condominio: 'cond/g/12.webp', hotel: 'hotel/g/14.webp', terrazza: 'tetto/g/40.webp' }[p.id]; s.prepend(Object.assign(new Image(), { src: 'media/' + nome, alt: '', loading: 'lazy' })); } cartelli.append(s); });
  const bott = PIANI.map((p, i) => { const b = el('button', 'tondo', `<span>${p.t}</span>`); b.type = 'button'; b.setAttribute('aria-label', `${p.t === 'T' ? 'Piano terra' : 'Piano ' + p.t}: ${p.nome}`); b.dataset.nome = p.nome; b.dataset.i = i; return b; });
  [...bott].reverse().forEach((b) => col.append(b)); const cart = $$('.cartello', cartelli), H = () => cv.clientHeight;
  const alto = innerWidth / innerHeight < 0.85, dpr = Math.min(devicePixelRatio || 1, alto ? 2 : 1.5);
  await document.fonts.load('700 40px "Atkinson Hyperlegible Next"'); await document.fonts.load('500 40px "Atkinson Hyperlegible Next"');
  const T = await creaTorre(cv, { alto, dpr }), st = { f: 0, k: 0, ap: [0, 0, 0], push: 0, q: 0, nasc: 0, sole: 0 }, intro = { a: 0, n: 0 };
  const posa = () => { T.misura(scena.clientWidth, H()); const v = T.vista, pav = $('.insegna'); root.style.setProperty('--terra', v.terra + 'px'); root.style.setProperty('--porta', v.pw + 'px'); root.style.setProperty('--alta', v.ph + 'px'); root.style.setProperty('--passo', v.passo + 'px'); pav.style.top = v.terra + 'px'; };
  posa(); let lw = innerWidth, lh = innerHeight; addEventListener('resize', () => { if (innerWidth === lw && Math.abs(innerHeight - lh) < 120) return; lw = innerWidth; lh = innerHeight; posa(); if (fermo) T.disegna(st, P, 0); });

  let daRiga = 0;
  const righe = () => { const r = col.getBoundingClientRect(), a = bott[4].getBoundingClientRect(), b = bott[0].getBoundingClientRect(); return { y4: a.top + a.height / 2, y0: b.top + b.height / 2, r }; };
  const riga = () => { const G = righe(); daRiga = (G.y0 - G.y4) / 4; cab.style.bottom = `${G.r.bottom - G.y0 - cab.offsetHeight / 2}px`; }; riga(); addEventListener('resize', riga);
  if (fermo) { Object.assign(st, { ap: [0.62, 0.72, 0.62], nasc: 1 }); T.disegna(st, P, 0); setTimeout(() => T.disegna(st, P, 0), 800); document.body.dataset.pronto = '1'; vai = (i) => $(`#piano-${i}`).scrollIntoView(); bott.forEach((b, i) => b.addEventListener('click', () => vai(i))); $('#sali').addEventListener('click', () => vai(0)); $$('a[href="#cima"]').forEach((a) => a.dataset.vai || a.addEventListener('click', () => scrollTo(0, 0))); return; }

  gsap.timeline({ delay: 0.25 }).to(intro, { a: 1, duration: 1.7, ease: 'power3.inOut' }).to(intro, { n: 1, duration: 2.6, ease: 'none' }, 0.9);
  gsap.from('.insegna .pav', { yPercent: 60, opacity: 0, duration: 1.1, ease: 'power3.out', delay: 0.1 });

  /* scroll (in altezze di finestra) → stato */
  const E0 = 1.05, STO = 0.75, RIDE = 0.85, AP = 0.3, PU = 0.6, PASSO = RIDE + AP * 0.75 + PU + STO, FINE = E0 + STO + 4 * PASSO; sez.style.height = `${(FINE + 1.05) * 100}svh`;
  const sosta = (k) => (k === 0 ? E0 + STO * 0.35 : E0 + STO + (k - 1) * PASSO + RIDE + AP * 0.75 + PU + STO * 0.35);
  const daScroll = (p) => {
    if (p < E0 + STO) { const a = ease(span(p, 0, 0.45)); return { f: 0, k: 0, ap: [lerp(0.58, 0.72, a), lerp(0.66, 1, a), lerp(0.58, 0.72, a)], push: dolly(span(p, 0.12, E0)), q: span(p, E0 * 0.4, E0 + STO) }; }
    const r = p - E0 - STO, n = Math.min(3, Math.floor(r / PASSO)), u = r - n * PASSO, k = n + 1;
    if (r >= 4 * PASSO) return { f: 4, k: 4, ap: [0, 1, 0], push: 1, q: 1 };
    if (u < RIDE) return { f: n + corsa(u / RIDE, 0.38), k: n, ap: [0, 1, 0], push: 1, q: 0.86 + 0.14 * (u / RIDE) };
    const w = u - RIDE; return { f: k, k, ap: [0, ease(span(w, 0, AP)), 0], push: dolly(span(w, AP * 0.75, AP * 0.75 + PU)), q: span(w, AP * 0.4, AP * 0.75 + PU + STO) * 0.86 };
  };
  const dolly = (u) => (u >= 1 ? 1 : u * u * (3 - 2 * u));

  let modo = 'scroll', p = 0, viaggio = null, freccia = 0, uf = 0, sel = -1, tir = null;
  const Y = () => sez.getBoundingClientRect().top + scrollY, pScroll = () => clamp((scrollY - Y()) / innerHeight, 0, FINE);
  const porta = (k) => { const y = Y() + sosta(k) * innerHeight; lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); p = sosta(k); };

  /* corsa espressa: i piani di mezzo passano a porte chiuse, la fermata è esatta */
  vai = (k) => {
    k = clamp(Math.round(k), 0, 4); const lont = scrollY > Y() + (FINE + 0.9) * innerHeight;
    if (lont) { p = sosta(k); porta(k); modo = 'scroll'; Object.assign(st, daScroll(p)); return; }
    const da = st.f, d = k - da; if (Math.abs(d) < 1e-3 && st.push > 0.98) { porta(k); return; }
    const n = Math.abs(d); viaggio = { da, a: k, k0: st.k, st0: { push: st.push, ap: [...st.ap], q: st.q }, t: 0, T: n < 1e-3 ? 0 : 1.25 + n * 0.62, r: clamp(0.62 / (1 + n * 0.42), 0.16, 0.45), veloce: 1 }; modo = 'viaggio'; porta(k);
    ann.textContent = n > 1e-3 ? `${d > 0 ? 'Si sale' : 'Si scende'}: ${PIANI[k].nome}` : '';
  };
  const apriQui = (k, u) => { const a = ease(span(u, 0, 0.55)), pu = dolly(span(u, 0.38, 1.35)); st.f = k; st.k = k; st.ap = k === 0 ? [0.3 * a, a, 0.3 * a] : [0, a, 0]; st.push = pu; st.q = span(u, 0.3, 2) * daScroll(sosta(k)).q; return u >= 1.4; };

  /* pulsantiera: tocco = si va, trascinamento = si tira la cabina */
  let mosso = false;
  col.addEventListener('pointerdown', (e) => { if (e.button) return; mosso = false; const y0 = e.clientY; const G = righe(), giu = { y: y0, f: st.f, id: e.pointerId };
    const mv = (q) => { if (q.pointerId !== giu.id) return; if (!mosso && Math.abs(q.clientY - y0) > 7) { mosso = true; modo = 'tira'; tir = { f: st.f, v: 0, m: st.f }; pul.classList.add('tirata'); viaggio = null; } if (mosso) tir.m = clamp((G.y0 - q.clientY) / ((G.y0 - G.y4) / 4), -0.12, 4.12); };
    const up = (q) => { if (q.pointerId !== giu.id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (mosso) { pul.classList.remove('tirata'); const k = clamp(Math.round(tir.f + tir.v * 0.16), 0, 4); tir.meta = k; modo = 'frena'; setTimeout(() => { mosso = false; }, 50); } };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); });
  bott.forEach((b, i) => b.addEventListener('click', () => { if (!mosso) vai(i); }));
  cab.addEventListener('keydown', (e) => { const k = { ArrowUp: 1, ArrowRight: 1, PageUp: 1, ArrowDown: -1, ArrowLeft: -1, PageDown: -1 }[e.key]; const at = viaggio ? viaggio.a : Math.round(st.f); if (k) { e.preventDefault(); vai(at + k); } else if (e.key === 'Home') { e.preventDefault(); vai(0); } else if (e.key === 'End') { e.preventDefault(); vai(4); } });
  pul.addEventListener('keydown', (e) => { if (/^[0-4tT]$/.test(e.key)) { e.preventDefault(); vai(/t/i.test(e.key) ? 0 : +e.key); } });
  $('#sali').addEventListener('click', () => vai(0));
  // dalla prima schermata si entra anche toccando una porta
  const su = (e) => { if (st.push > 0.05 || Math.abs(st.f) > 0.01) return -9; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const d = T.porte().find((q) => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h); return d ? d.j : -9; }; let sopra = -9; const ecc = [0, 0, 0];
  cv.addEventListener('pointermove', (e) => { sopra = e.pointerType === 'mouse' ? su(e) : -9; cv.style.cursor = sopra > -9 ? 'pointer' : ''; }); cv.addEventListener('pointerleave', () => { sopra = -9; });
  cv.addEventListener('click', (e) => { const j = su(e); if (j > -9) vai([2, 0, 3][j + 1]); });

  const ins = $('.insegna'), frase = $('#frase'), chi = $('#chiamata'), giroUI = () => {
    const h = H() * 1.13, f = st.f, v = f - uf; uf = f; const n = Math.round(f);
    const push0 = st.k === 0 ? st.push : 1, off = f * h, z = 1 / (1 - Math.min(push0, 0.93) * 0.9), vis = f < 0.98 && push0 < 0.6; for (const q of [ins, frase, chi]) q.style.visibility = vis ? 'visible' : 'hidden';
    if (vis) { ins.style.transform = `translate3d(0,${off + (z - 1) * (T.vista.terra - T.vista.eye)}px,0) scale(${z})`; const fa = 1 - span(push0, 0.02, 0.22), dx = (z - 1) * innerWidth * 0.33; frase.style.opacity = chi.style.opacity = fa; frase.style.transform = `translate3d(${alto ? 0 : -dx}px,${off - (alto ? dx : 0)}px,0)`; chi.style.transform = `translate3d(${alto ? 0 : dx}px,${off + (alto ? dx : 0)}px,0)`; chi.style.pointerEvents = fa > 0.5 ? '' : 'none'; }
    cart.forEach((c, i) => { const a = i === st.k ? ease(span(st.push, 0.72, 1)) : 0, y = (f - i) * h, ok = a > 0 && Math.abs(y) < H(); c.style.visibility = ok ? 'visible' : 'hidden'; if (ok) { c.style.transform = `translate3d(${(1 - a) * -60}px,${y}px,0)`; c.style.clipPath = `inset(${(1 - a) * 100}% 0 0 0)`; } });
    const vv = Math.abs(v) > 4e-4 ? Math.sign(v) : 0; if (vv !== freccia) { freccia = vv; dF.className = vv > 0 ? 'su' : vv < 0 ? 'giu' : ''; }
    if (n !== sel) { sel = n; dP.textContent = PIANI[n].t; cab.setAttribute('aria-valuenow', n); cab.setAttribute('aria-valuetext', `${n ? 'Piano ' + n : 'Piano terra'}, ${PIANI[n].nome}`); }
    const acc = viaggio ? viaggio.a : modo === 'frena' ? tir.meta : st.push > 0.02 || f > 0.01 ? n : -1; bott.forEach((b, i) => b.classList.toggle('acceso', i === acc));
    cab.style.transform = `translate3d(0,${-f * daRiga}px,0)`; const fuori = sez.getBoundingClientRect().bottom < innerHeight * 0.55; pul.classList.toggle('fuori', fuori);
  };

  document.body.dataset.pronto = '1'; let ult = 0;
  gsap.ticker.add((t, dtms) => {
    if (!vicino(sez, 0.05)) return; const dt = Math.min(0.05, dtms / 1000), q = pScroll();
    if (modo === 'viaggio') { const V = viaggio; if (Math.abs(q - sosta(V.a)) > 0.12) V.veloce = 3.2; V.t += dt * V.veloce;
      if (V.t < V.T) { const f = V.da + (V.a - V.da) * corsa(V.t / V.T, V.r); st.f = f; st.k = V.k0; st.push = V.st0.push; st.ap = V.st0.push < 0.98 ? V.st0.ap.map((a) => a * (1 - span(V.t, 0, 0.35))) : V.st0.ap; st.q = V.st0.q; if (Math.round(f) !== V.k0 && Math.abs(f - V.k0) >= 0.999) st.k = V.a, st.push = 0, st.ap = [0, 0, 0]; }
      else if (V.T === 0 ? (() => { const u = V.t, a = ease(span(u, 0, 0.4)), s = V.st0; st.ap = [lerp(s.ap[0], 0.72, a), lerp(s.ap[1], 1, a), lerp(s.ap[2], 0.72, a)]; st.push = Math.max(s.push, dolly(span(u, 0.1, 1.15))); st.q = daScroll(sosta(V.a)).q * span(u, 0, 1.2); return u > 1.2; })() : apriQui(V.a, V.t - V.T)) { ann.textContent = `${PIANI[V.a].nome}: ${PIANI[V.a].titolo}`; viaggio = null; modo = 'scroll'; p = sosta(V.a); } }
    else if (modo === 'tira' || modo === 'frena') { const m = modo === 'tira' ? tir.m : tir.meta, K = modo === 'tira' ? 90 : 34, D = modo === 'tira' ? 17 : 11.6; tir.v += ((m - tir.f) * K - tir.v * D) * dt; tir.f += tir.v * dt; if (modo === 'frena') tir.f = clamp(tir.f, 0, 4); st.f = clamp(tir.f, -0.1, 4.1); if (st.push < 0.98) st.ap = st.ap.map((a) => a * 0.86); if (Math.abs(st.f - st.k) >= 0.999) { st.k = Math.round(st.f); st.push = 0; st.ap = [0, 0, 0]; }
      if (modo === 'frena' && Math.abs(tir.f - tir.meta) < 0.0015 && Math.abs(tir.v) < 0.01) { const k = tir.meta, stesso = st.k === k && st.push > 0.98; st.f = k; porta(k); if (stesso) modo = 'scroll'; else { viaggio = { da: k, a: k, k0: k, st0: { push: 0, ap: [0, 0, 0], q: 0 }, t: 0.001, T: 0.001, r: 0.3, veloce: 1 }; st.k = k; st.push = 0; modo = 'viaggio'; } } }
    else { p += (q - p) * (1 - Math.exp(-dt * 9)); if (Math.abs(q - p) < 1e-4) p = q; Object.assign(st, daScroll(p)); if (st.k === 0 && st.f === 0) { st.ap = st.ap.map((a, i) => { ecc[i] += ((sopra + 1 === i ? 0.2 : 0) - ecc[i]) * 0.1; return clamp((a + ecc[i] * (1 - st.push)) * intro.a); }); } }
    st.nasc = intro.n; st.sole = st.k === 4 && modo === 'scroll' ? span(p, sosta(4) - STO * 0.5, FINE + 0.6) + span(scrollY - Y(), FINE * innerHeight, (FINE + 1) * innerHeight) * 0.25 : st.k === 4 ? st.push * 0.18 : 0;
    const vib = Math.abs(st.f - ult) > 5e-4 ? Math.sin(t * 61) * 0.0006 : 0; ult = st.f; const f0 = st.f; st.f += vib; T.disegna(st, P, t); st.f = f0; giroUI();
  });
  setTimeout(() => T.tutti(), 3500);
}

/* ── montascale: scala piena, impianto che sale con lo scroll o tirato ── */
function montascale() {
  const box = $('#disegnoScale'), sc = $('#sceltaScale'), tx = $('#testoScale'), N = 9, gw = 70, gh = 40, x0 = 120, yb = 560; let tipo = 0, mano = null, u = 0;
  let d = `M${x0} ${yb}`; for (let i = 0; i < N; i++) d += `v${-gh}h${gw}`; d += `H900V${yb}Z`; const cima = yb - N * gh, xf = x0 + N * gw;
  box.innerHTML = `<svg viewBox="0 0 900 640" role="img" aria-label="Schema: impianto che sale di un piano lungo la scala"><path class="scala" d="${d}"/><path class="alza" d="M${x0} ${yb}${Array.from({ length: N }, () => `v${-gh}h${gw}`).join('')}"/><line class="terra" x1="0" x2="900" y1="${yb}" y2="${yb}"/><path class="rotaia" id="rotaia"/><g class="torretta" id="torretta"><path d="M36 ${yb}V${cima - 130}M114 ${yb}V${cima - 130}"/></g><g id="mezzo" class="mezzo"><g data-t="0"><path class="corpo" d="M-30 -8h60v8h-60zM-4 -46h8v40h-8zM-32 -58h58a6 6 0 0 1 6 6v8h-64zM-34 -118a7 7 0 0 1 14 0v62h-14zM-20 -88h40v8h-40z"/><circle class="chi" cx="-2" cy="-142" r="15"/><path class="chi" d="M-18 -120h30a8 8 0 0 1 8 8v32h14v14h-52zM14 -58h20v44h16v10h-28v-40h-12z"/></g><g data-t="1"><path class="corpo" d="M-62 -8h124v8h-124zM-62 -46h6v40h-6zM56 -46h6v40h-6z"/><g transform="translate(-4 0)"><circle class="chi" cx="-8" cy="-116" r="14"/><path class="chi" d="M-22 -96h22v32h26l12 34h16v9h-23l-12 -33h-41z"/><circle class="ruota" cx="-6" cy="-38" r="27"/></g></g><g data-t="2"><path class="corpo" d="M-37 -8h74v8h-74zM-37 -128h5v122h-5zM32 -128h5v122h-5z"/><circle class="chi" cx="0" cy="-108" r="13"/><path class="chi" d="M-14 -90h28v44h-6v38h-16v-38h-6z"/></g></g></svg><input type="range" class="tira" id="tiraScale" min="0" max="100" value="0" aria-label="Fai salire l’impianto">`;
  const mez = $('#mezzo'), rot = $('#rotaia'), tor = $('#torretta'), inp = $('#tiraScale'), ang = Math.atan2(-gh, gw);
  const tasti = SCALE.map((s, i) => { const b = el('button', 'tasto', s.n); b.type = 'button'; b.addEventListener('click', () => scegli(i)); sc.append(b); return b; });
  const posa = () => { let x, y; if (tipo === 2) { x = 75; y = yb - u * N * gh; } else { const a = x0 - 50, b = xf + 60, X = lerp(a, b, u), s = clamp((X - x0 + 10) / (xf - x0)); x = X; y = yb - s * N * gh - (s > 0 ? 6 : 0); } mez.setAttribute('transform', `translate(${x} ${y})`); if (document.activeElement !== inp) inp.value = Math.round(u * 100); };
  const scegli = (i) => { tipo = i; tasti.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); tx.textContent = SCALE[i].t; $$('g[data-t]', mez).forEach((g) => { g.style.display = +g.dataset.t === i ? '' : 'none'; }); tor.style.display = i === 2 ? '' : 'none'; rot.style.display = i === 2 ? 'none' : ''; const dy = i === 0 ? -10 : -26; rot.setAttribute('d', `M${x0 - 66} ${yb + dy}h58L${xf - 6} ${cima + dy}h90`); if (!fermo) { gsap.fromTo(rot, { strokeDasharray: 1100, strokeDashoffset: 1100 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.out' }); mano = { v: 0 }; gsap.to(mano, { v: 0.62, duration: 2, ease: 'power2.inOut', onUpdate() { u = mano?.v ?? u; posa(); } }); } posa(); };
  scegli(0); mano = null; u = 0.55; posa(); inp.addEventListener('input', () => { gsap.killTweensOf(mano || {}); mano = { v: inp.value / 100 }; u = mano.v; posa(); });
  /* la sezione arriva come una scala che si alza gradino dopo gradino sul panorama */
  const gr = $('#gradini'), G = innerWidth < 700 ? 6 : 10; for (let i = 0; i < G; i++) gr.append(el('i')); if (fermo) return; const gi = $$('i', gr);
  const s = $('#montascale'); let ur = 0; gsap.ticker.add(() => { if (!vicino(s, 1)) return; const r = s.getBoundingClientRect(), q = clamp((innerHeight * 1.25 - r.top) / (innerHeight * 1.0)); gi.forEach((e, i) => { e.style.transform = `scaleY(${ease(clamp(q * 1.9 - (G - 1 - i) / G * 0.9))})`; }); if (!mano) { const v = clamp((innerHeight * 0.75 - r.top) / (r.height * 0.95)); if (Math.abs(v - ur) > 1e-4) { ur += (v - ur) * 0.12; u = ur; posa(); } } });
}

/* ── misure: cabina dall'alto, in scala ── */
function misure() {
  const box = $('#carichi'), cab = $('#cab'), vano = $('#vano'), sv = $('#sagoma'), qL = $('#qL'), qP = $('#qP'); let ora = 0;
  const SAG = {
    persona: (w, h) => [0, 1].map((i) => `<g transform="translate(${w / 2} ${h * (0.24 + i * 0.52)})"><ellipse rx="22" ry="13"/><circle class="c" r="10.5"/></g>`).join(''),
    carrozzina: (w, h) => `<rect x="2" y="26" width="11" height="58" rx="5"/><rect x="${w - 13}" y="26" width="11" height="58" rx="5"/><rect x="16" y="22" width="${w - 32}" height="50" rx="8"/><path d="M20 8h11v16H20zM${w - 31} 8h11v16h-11z"/><circle class="c" cx="${w / 2}" cy="50" r="10.5"/><g transform="translate(${w / 2} ${h - 22})"><ellipse rx="22" ry="13"/><circle class="c" r="10.5"/></g>`,
    bici: (w, h) => `<rect x="${w / 2 - 3}" y="2" width="6" height="66" rx="3"/><rect x="${w / 2 - 3}" y="${h - 68}" width="6" height="66" rx="3"/><rect x="${w / 2 - 2}" y="40" width="4" height="${h - 80}"/><path d="M2 46q${w / 2} -16 ${w - 4} 0v7q-${w / 2} -14 -${w - 4} 0z"/><path d="M${w / 2 - 7} ${h - 66}h14l-4 26h-6z"/>`,
    letto: (w, h) => `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="9"/><rect class="c" x="14" y="${h - 48}" width="${w - 28}" height="34" rx="8"/><path class="l" d="M8 ${h - 62}h${w - 16}M8 ${h - 74}h${w - 16}"/>`,
    pallet: (w, h) => `${[0, 1, 2, 3, 4].map((i) => `<rect x="${i * w * 0.205 + 1}" y="0" width="${w * 0.165}" height="120"/>`).join('')}<rect class="c" x="8" y="8" width="${w - 16}" height="104" rx="3"/><path d="M${w / 2 - 16} 122h32v18h-10v38h-12v-38h-10zM${w / 2 - 20} 176h40v7h-40z"/>`,
    auto: (w, h) => `<path d="M34 6h${w - 68}q24 4 26 40v${h - 104}q-2 46 -26 52h-${w - 68}q-24 -6 -26 -52V46q2 -36 26 -40z"/><path class="c" d="M26 122q${w / 2 - 26} -26 ${w - 52} 0l-10 48h-${w - 72}zM34 ${h - 96}h${w - 68}l8 40q-${w / 2 - 26} 18 -${w - 52} 0zM22 142l10 34v${h - 300}l-10 26zM${w - 22} 142l-10 34v${h - 300}l10 26z"/><path d="M0 128h16v14H4zM${w} 128h-16v14h12z"/>`,
  };
  const tasti = CARICHI.map((c, i) => { const b = el('button', 'tasto', c.n); b.type = 'button'; b.addEventListener('click', () => scegli(i, true)); box.append(b); return b; });
  const scegli = (i, anima) => { ora = i; const c = CARICHI[i], pw = $('#pianta').clientWidth, ph = $('#pianta').clientHeight, max = [260, 540], s0 = Math.min((pw - 130) / max[0], (ph - 70) / max[1]), k = Math.min((pw - 190) / c.cab[0], (ph - 90) / c.cab[1], s0 * (i === 5 ? 1 : 2.5)), W = c.cab[0] * k, Hh = c.cab[1] * k;
    tasti.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); $('#tipo').textContent = c.tipo; $('#perche').textContent = c.t; qL.textContent = `${c.cab[0]} cm`; qP.textContent = `${c.cab[1]} cm`;
    sv.setAttribute('viewBox', `0 0 ${c.w} ${c.h}`); sv.innerHTML = SAG[c.id](c.w, c.h); sv.setAttribute('width', c.w * k); sv.setAttribute('height', c.h * k);
    const m = !fermo && anima; gsap.to(vano, { width: W, height: Hh, duration: m ? 0.85 : 0, ease: 'power3.inOut' }); if (m) gsap.fromTo(sv, { y: Hh * 0.9, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, delay: 0.45, ease: 'power3.out' }); };
  scegli(1); addEventListener('resize', () => scegli(ora)); if (!fermo) ScrollTrigger.create({ trigger: '#pianta', start: 'top 70%', once: true, onEnter: () => scegli(ora, true) });
}

/* ── rinnovo: la nuova sale sulla vecchia ── */
function rinnovo() {
  const s = $('#rinnovo'), v = $('#vecchia'), n = $('#nuova'), cur = $('#cursore'), man = $('#maniglia'), box = $('#parti'); let mano = false, u = 0;
  const pronto = document.fonts.load('700 40px "Atkinson Hyperlegible Next"').then(async () => { disegnaVecchia(v); await disegnaNuova(n); });
  const posa = (x) => { u = x; n.style.clipPath = `inset(${(1 - x) * 100}% 0 0 0)`; man.style.setProperty('--u', x); if (document.activeElement !== cur) cur.value = Math.round(x * 100); };
  RINNOVI.forEach((r, i) => { const d = el('details', '', `<summary>${r.n}</summary><p>${r.t}</p>`); d.name = 'rinnovo'; if (i === 2) d.open = true; box.append(d); });
  posa(fermo ? 0.5 : 0); cur.addEventListener('input', () => { mano = true; posa(cur.value / 100); });
  man.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' || e.target === cur || true) { const r = n.getBoundingClientRect(), mv = (q) => { mano = true; posa(clamp((r.bottom - q.clientY) / r.height)); }, up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); } });
  if (!fermo) gsap.ticker.add(() => { if (mano || !vicino(s, 0)) return; const c = v.getBoundingClientRect(), x = clamp((innerHeight * 0.32 - c.top) / (innerHeight * 0.7)); if (Math.abs(x - u) > 1e-4) posa(u + (x - u) * 0.14); }); return pronto;
}

/* ── manutenzione: la cabina ferma fra due piani ── */
function manutenzione() {
  const g = $('#guasto'), b = $('#allarme'), li = $$('#soccorso li'), tit = $('#titGuasto'), mesi = $('#mesi'); let att = false;
  for (let i = 0; i < 24; i++) { const m = el('i'); if ([5, 11, 17, 23].includes(i)) m.className = 'v'; if (i === 20) m.className = 'e'; mesi.append(m); } mesi.after(el('p', 'chiave', '<span><i class="v"></i>manutenzione</span><span><i class="e"></i>verifica periodica</span>'));
  const st = { y: 1, o: 0.34 }, posa = () => { g.style.setProperty('--y', st.y); g.style.setProperty('--o', st.o); }; posa();
  if (fermo) { Object.assign(st, { y: 0, o: 0.9 }); posa(); li.forEach((l) => l.classList.add('ok')); return; }
  const via = () => { if (att) return; att = true; g.classList.add('chiama'); li.forEach((l) => l.classList.remove('ok')); tit.textContent = 'Arriviamo';
    gsap.timeline({ onComplete: () => { att = false; g.classList.remove('chiama'); b.setAttribute('aria-label', 'Rivedi il soccorso'); } }).to(st, { o: 0.08, duration: 0.5, onUpdate: posa }).add(() => li[0].classList.add('ok'), 0.7).add(() => li[1].classList.add('ok'), 2).to(st, { y: 0, duration: 2.1, ease: 'power2.inOut', onUpdate: posa }, 2.6).add(() => { li[2].classList.add('ok'); tit.textContent = 'Eccovi al piano'; g.classList.add('salvo'); }, 4.7).to(st, { o: 0.96, duration: 1.1, ease: 'power2.inOut', onUpdate: posa }, 4.8); };
  b.addEventListener('click', () => { if (st.y < 0.1 && !att) { g.classList.remove('salvo'); Object.assign(st, { y: 1, o: 0.34 }); posa(); } via(); });
}

/* ── lavoro: sei porte che si aprono una dopo l'altra ── */
function lavoro() {
  const s = $('#lavoro'), f = $('#fila'), porte = FASI.map((p, i) => { const d = el('article', 'fase', `<div class="int"><h3>${p.n}</h3><p>${p.t}</p></div><i class="anta s"></i><i class="anta d"></i>`); d.style.setProperty('--c', p.c); d.style.setProperty('--k', p.k); d.style.setProperty('--o', fermo ? 1 : 0); f.append(d); return d; }); if (fermo) return;
  const o = FASI.map(() => 0); gsap.ticker.add(() => { if (!vicino(s, 0.1)) return; const st = innerWidth <= 900, q = arrivo(s); porte.forEach((d, i) => { let m; if (st) { const r = d.getBoundingClientRect(); m = clamp((innerHeight * 0.86 - r.top) / (innerHeight * 0.26)); } else m = clamp(q * 7.4 - i * 1.05 + 0.05); o[i] += (m - o[i]) * 0.16; d.style.setProperty('--o', ease(o[i]).toFixed(4)); }); });
}

/* ── preventivo: tasti e scheda ── */
function preventivo() {
  const Q = { luogo: ['Condominio', 'Casa', 'Hotel o ufficio', 'Ospedale o clinica', 'Magazzino o garage'], fermate: ['2', '3', '4', '5', '6', '7', '8', '9+'], lavoro: ['Impianto nuovo', 'Rinnovo di uno vecchio', 'Montascale o piattaforma', 'Manutenzione'] }, R = { luogo: 0, fermate: 3, lavoro: 0 };
  const agg = () => { const L = Q.luogo[R.luogo], F = Q.fermate[R.fermate], J = Q.lavoro[R.lavoro]; $('#scheda').innerHTML = `<b>${L}</b>, <b>${F === '9+' ? 'nove fermate o più' : F + ' fermate'}</b>, <b>${J.toLowerCase()}</b>.`;
    const G = { 'Impianto nuovo': ['Dove può stare il vano: scala, cortile o facciata', 'Quanto spazio c’è sotto il primo piano e sopra l’ultimo', 'La corrente disponibile al contatore'], 'Rinnovo di uno vecchio': ['Il libretto dell’impianto e l’ultimo verbale di verifica', 'Lo stato di funi, guide, porte e quadro', 'Che cosa si può tenere'], 'Montascale o piattaforma': ['Larghezza della scala, curve e pianerottoli', 'Chi lo userà e con quale seduta o carrozzina', 'Dove si ferma quando non serve'], Manutenzione: ['Il libretto e il contratto in corso', 'I guasti dell’ultimo anno', 'Come funziona l’allarme in cabina'] }[J];
    const X = ['Le regole dell’assemblea e chi firma', 'Le porte e i passaggi di casa', 'Gli orari in cui si può lavorare senza disturbare', 'I percorsi dei letti e delle urgenze', 'Pesi e ingombri di quello che sale'][R.luogo]; $('#guardiamo').innerHTML = [...G, X].map((g) => `<li>${g}</li>`).join(''); };
  for (const k in Q) { const box = $(`[data-nome="${k}"]`); Q[k].forEach((t, i) => { const l = el('label', '', `<input type="radio" name="${k}" ${i === R[k] ? 'checked' : ''}><span>${t}</span>`); $('input', l).addEventListener('change', () => { R[k] = i; agg(); }); box.append(l); }); } agg();
  $('#modulo').addEventListener('submit', (e) => { e.preventDefault(); $('#demo').textContent = 'Fatto, per finta: questo è un sito dimostrativo e non abbiamo inviato né salvato nulla.'; $('#demo').classList.add('detto'); });
}

/* ── piede: le porte si chiudono ── */
function piede() {
  const p = $('#piede'); $('#risali').addEventListener('click', () => { lenis ? lenis.scrollTo(0, { duration: 2.4, easing: (t) => corsa(t, 0.35) }) : scrollTo(0, 0); }); if (fermo) return;
  gsap.fromTo(p, { '--c': 0 }, { '--c': 1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 85%', end: 'top 15%', scrub: 0.4 } });
}
