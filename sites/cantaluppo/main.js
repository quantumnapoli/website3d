// CANTALUPPO — regia. u = quante schermate si sono scorse nel percorso:
// 0 apertura, 0.2–1.2 si entra nella birra, 1.2–4 gli ingredienti, 4–5.2 la schiuma sale, 4.9–9.2 si versa.
import { gsap, ScrollTrigger, smoothScroll, createPointer, isMobile, reducedMotion, clamp, span, lerp, ease } from './_shared/engine/flat/index.js';
import { BIRRE } from './dati.js';
import { SCHIUMA, SEQ, GETTO } from './schiuma.js';
import { Vetro, sequenza, carica } from './vetro.js';
import { cono } from './cono.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, M = 'media/', params = new URLSearchParams(location.search);
const fermo = reducedMotion || params.has('fermo'), mob = isMobile || innerWidth / innerHeight < 0.95, RAP = 1216 / 1440;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const BECCO = 0.478, storto = (k) => (GETTO[k] - BECCO) * clamp((198 - k) / 14); // quanto spostare il getto per farlo uscire dal beccuccio
const birra = (id) => BIRRE.find((b) => b.id === id);

/* marchio */
const ST = '<path d="M0 -26C3 -14 -4 -8 0 6" stroke="currentColor" stroke-width="7" fill="none" stroke-linecap="round"/>';
$('#logo').innerHTML = ST + cono(104, 178, 5, ['#12a566', '#0f8f56', '#7be3a4']); $('#logo2').innerHTML = ST.replace('currentColor', '#7be3a4') + cono(104, 178, 5, ['#7be3a4', '#0b6e43', '#c8f7d6']);

/* stile della birra: uno solo per tutta la pagina */
const st = { da: BIRRE[0], a: BIRRE[0], giro: 1, pag: rgb(BIRRE[0].pagina) }, avvisi = [];
function scegli(id) {
  const b = birra(id); if (b === st.a) return; st.da = st.giro > 0.5 ? st.a : st.da; st.a = b; st.giro = 0; const p0 = [...st.pag], p1 = rgb(b.pagina);
  gsap.to(st, { giro: 1, duration: fermo ? 0.01 : 1.25, ease: 'power2.inOut', overwrite: true, onUpdate() { st.pag = p0.map((v, i) => lerp(v, p1[i], st.giro)); root.style.setProperty('--pag', `rgb(${st.pag.map((v) => Math.round(v * 255)).join()})`); } });
  avvisi.forEach((f) => f(b));
}
function scelta(el) {
  el.innerHTML = BIRRE.map((b) => `<button type="button" role="radio" data-id="${b.id}" aria-checked="${b === st.a}" tabindex="${b === st.a ? 0 : -1}" style="--p:${b.punto}"><i aria-hidden="true"></i>${b.nome}</button>`).join(''); const bs = $$('button', el);
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) scegli(b.dataset.id); });
  el.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = (bs.indexOf(document.activeElement) + d + 4) % 4; bs[i].focus(); scegli(bs[i].dataset.id); });
  avvisi.push((b) => bs.forEach((x) => { const v = x.dataset.id === b.id; x.setAttribute('aria-checked', v); x.tabIndex = v ? 0 : -1; }));
}
scelta($('#sceltaA')); scelta($('#sceltaB'));

const lenis = fermo ? null : smoothScroll(), P = createPointer();
if (fermo) { root.classList.add('fermo'); root.classList.remove('is-boot'); }
const seq = sequenza(`${M}${mob ? 'p' : 'g'}/`, 120, mob ? 8 : 10);
const base = () => ({ pag: st.pag, K1: st.da.K, K2: st.a.K, giro: st.giro });

/* ---------- percorso ---------- */
async function percorso() {
  const cv = $('#vetro'), palco = $('.palco'), sez = $('#percorso'); let V; try { if (params.has('senza')) throw 0; V = new Vetro(cv, mob ? 1.6 : 1.5); } catch { return senza(); }
  const [ero, vuo] = await Promise.all([carica(M + (mob ? 'eroe-p.webp' : 'pieno.webp')), carica(M + 'vuoto.webp'), document.fonts.ready]); V.tex('P', vuo, 'P');
  const apre = $('#apre'), righe = $$('.r > span', apre), resto = $$('.apre > p, .apre > .azioni'), scA = $('#sceltaA'), dentro = $('#dentro'), ing = $$('.ing'), versa = $('#versa'), frasi = $$('p', versa), rub1 = $('#rub1'), testa = $('.testa');
  ing.forEach((a) => { const h = $('h2', a), t = h.textContent; h.setAttribute('aria-label', t); h.innerHTML = t.split(' ').map((p) => `<span class="p" aria-hidden="true">${[...p].map((c) => `<span>${c}</span>`).join('')}</span>`).join(' '); a.lettere = $$('h2 .p > span', a); a.par = $('p', a); });

  /* oggetti in volo: x, y (centro, frazioni dello schermo), larghezza (in vw), profondità, rotazione */
  const POSA = mob
    ? { ramo: [0.95, 0.36, 36, 1.1, 2], foglia: [0.02, 0.6, 30, 1.6, -24], c2: [0.07, 0.86, 27, 1.9, 16], c3: [1.02, 0.74, 24, 1.5, -14], m0: [0.13, 0.7, 11, 1.2, 0], m1: [0.9, 0.6, 9, 0.9, 20], m2: [0.32, 0.555, 8, 0.7, 60], m3: [0.8, 0.86, 12, 1.7, 0], m4: [0.62, 0.52, 7, 0.6, 0], m5: [0.22, 0.79, 8, 1, 0] }
    : { ramo: [0.905, 0.27, 24, 1, 4], foglia: [0.47, 0.13, 12, 1.5, -18], c2: [0.435, 0.93, 13, 2, 20], c3: [0.79, 1.0, 8, 1.5, -22], m0: [0.375, 0.2, 4.6, 0.8, 10], m1: [0.845, 0.72, 4.4, 1.2, 0], m2: [0.4, 0.71, 4, 0.7, 40], m3: [0.52, 0.045, 4, 0.9, 0], m4: [0.8, 0.52, 3.2, 0.6, 0], m5: [0.3, 0.9, 5, 1.4, 0] };
  const voli = Object.entries(POSA).map(([k, p], i) => ({ el: $('.v.' + k), p, i, e: 0, ramo: k === 'ramo' }));
  /* pioggia di malto e poi di luppolo dentro la birra */
  const pio = $('#pioggia'), rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(77), GO = [];
  for (let i = 0; i < (mob ? 16 : 30); i++) { const im = new Image(); im.src = `${M}malto_${i % 6}.webp`; im.alt = ''; pio.append(im); const z = 0.4 + rnd() * 1.5; GO.push({ el: im, t: 0, x: mob ? rnd() : 0.34 + rnd() * 0.68, z, w: (mob ? 15 : 6.4) * z, f: rnd(), r: rnd() * 360, v: rnd() * 2 - 1 }); }
  [[0.6, 1.5, 1], [0.87, 0.95, 2], [0.74, 0.65, 3], [0.98, 1.2, 2], [0.47, 0.5, 3]].slice(0, mob ? 4 : 5).forEach(([x, z, n], i) => { const im = new Image(); im.src = `${M}cono${n}.webp`; im.alt = ''; pio.append(im); GO.push({ el: im, t: 1, x: mob ? [0.72, 0.2, 0.9, 0.42][i] : x, z, w: (mob ? 38 : 19) * z, f: [0.18, 0.62, 0.0, 0.86, 0.45][i], r: [12, -20, 28, -8, 30][i], v: i % 2 ? 1 : -1 }); });

  let W, H, u = 0, uv = 0, vivo = true, entr = { v: 0 };
  const misura = () => { V.misura(); W = V.W; H = V.H; voli.forEach((v) => { v.w = v.p[2] / 100 * (mob ? W : Math.min(W, H * 1.9)); v.el.style.width = v.w + 'px'; v.h = v.w * v.el.height / v.el.width || v.w; const r = +v.el.getAttribute('height') / +v.el.getAttribute('width'); v.h = v.w * r; }); GO.forEach((g) => { g.px = g.w / 100 * W; g.el.style.width = g.px + 'px'; }); };
  misura(); addEventListener('resize', misura);
  ScrollTrigger.create({ trigger: sez, start: 'top top', end: 'bottom bottom', onUpdate: () => { u = (scrollY - sez.offsetTop) / innerHeight; }, onRefresh: () => { u = (scrollY - sez.offsetTop) / innerHeight; } });
  new IntersectionObserver(([e]) => { vivo = e.isIntersecting; }).observe(sez);
  avvisi.push(() => { su = ''; });

  const vis = (el, o) => { const s = o.toFixed(3); if (el._o === s) return; el._o = s; el.style.opacity = s; el.style.visibility = o < 0.004 ? 'hidden' : 'visible'; };
  let su = '', tito = -1;
  const A = mob ? 0.86 : 1; // il telefono scorre un po' meno
  function quadro(t, dt) {
    const x = clamp(u, 0, 12) / A; uv += (x - uv) * Math.min(1, dt * 9); if (Math.abs(x - uv) < 0.0005) uv = x; const g = uv;
    /* bicchiere */
    const tuffo = span(g, 0.1, 1.15), z = 1 + 11 * tuffo ** 2.6, inv = g > 3.9, q = inv ? span(g, 5.05, 9.1) : 0;
    const h0 = mob ? Math.min(H * 0.64, W * 1.12 / RAP) : H * 0.985, w0 = h0 * RAP; let w, h, qx, qy;
    if (!inv) { w = w0 * z; h = h0 * z; const cx = mob ? W * 0.52 : W * 0.625, x0 = cx - w0 / 2 + P.sx * -7, y0 = (mob ? H - h0 * 0.95 : H * 0.045) + (1 - entr.v) * H * 0.25, ax = x0 + w0 * 0.42, ay = y0 + h0 * 0.8; qx = lerp(ax, W / 2, tuffo ** 1.6) - w * 0.42; qy = lerp(ay, H / 2, tuffo ** 1.6) - h * 0.8; }
    else { const zz = lerp(1.22, 1, ease(span(g, 4.6, 8.4))); h = (mob ? Math.min(H * 0.62, W * 1.1 / RAP) : H * 0.985) * zz; w = h * RAP; qx = (mob ? W * 0.5 : W * 0.62) - w / 2 + P.sx * -7; qy = mob ? H - h * 0.95 : H * 0.045 - (zz - 1) * H * 0.35; }
    const o = { ...base(), t, q: [qx, qy, w, h], alfa: inv ? 1 : entr.v > 0 ? 1 : 0, op: 1.05, cl: -0.05, yS: 1.1, mAB: 0, oro: inv ? (g < 5.6 ? 1 : 0) : span(tuffo, 0.5, 0.86), sch: g > 3.95 ? span(g, 3.95, 5.35) * 1.78 : 0, bol: 0.55 + 0.75 * span(g, 3, 3.5) };
    if (inv) {
      const f = q * 119; seq.punta(f); const a = Math.floor(f), A1 = seq.ha(a), pr = A1 ? [a, A1] : seq.prendi(f);
      if (pr) V.tex('A', pr[1], 's' + pr[0]); const B1 = seq.ha(Math.min(119, a + 1)); if (A1 && B1) { V.tex('B', B1, 's' + Math.min(119, a + 1)); o.mAB = f - a; }
      const k = SEQ[a]; if (mob) { o.xA = storto(SEQ[pr ? pr[0] : a]); o.xB = storto(SEQ[Math.min(119, a + 1)]); } o.op = q > 0.004 ? 1.05 : -0.05; o.op = lerp(-0.05, 1.05, span(g, 5.0, 5.4)); o.yS = o.op > 1.03 ? 0 : Math.max(SCHIUMA[k], 0.98);
      if (!pr) o.alfa = 0;
      if (mob) { const U = h * 0.038, e = ease(span(g, 4.5, 4.95)); rub1.style.cssText = `visibility:${e ? 'visible' : 'hidden'};transform:translate3d(${(qx + w * BECCO + (1 - e) * W).toFixed(1)}px,${(qy + h * 0.022).toFixed(1)}px,0) scale(${(U / 100).toFixed(4)})`; }
    } else { if (mob) rub1.style.visibility = 'hidden'; V.tex('A', ero, 'ero'); if (g > 0.4) seq.punta(0); }
    V.disegna(o);
    /* oggetti in volo: con lo scroll ci passano accanto */
    const via = span(g, 0.05, 0.85); if (via < 1 || !voli.chiuso) { voli.chiuso = via >= 1; voli.forEach((v) => { const [px, py, , d, r] = v.p, e = v.e, on = Math.sin(t * (0.5 + (v.i % 4) * 0.12) + v.i * 1.9), k = 1 + via * d * 1.6, dx = (px - 0.6) * W * via * d * 2.2, dy = (py - 0.55) * H * via * d * 1.8;
      const yy = v.ramo ? -v.h * (mob ? 0.12 : 0.02) + (py - 0.27) * 0 : py * H - v.h / 2; v.el.style.transform = `translate3d(${(px * W - v.w / 2 + P.sx * 20 * d + dx).toFixed(1)}px,${(yy + (v.ramo ? 0 : on * 9 * d) + P.sy * 12 * d + dy - (1 - e) * H * (v.ramo ? 0.8 : 0.5)).toFixed(1)}px,0) rotate(${(r + (v.ramo ? Math.sin(t * 0.7) * 1.6 : on * 5) + via * 40 * (v.i % 2 ? 1 : -1) * (v.ramo ? 0.2 : 1)).toFixed(2)}deg) scale(${k.toFixed(3)})`; v.el.style.opacity = Math.min(1, e * 2) * (1 - span(via, 0.6, 1)); if (v.ramo) v.el.style.transformOrigin = '62% 0'; }); }
    /* testo d'apertura */
    const ua = span(g, 0.06, 0.5); if (g < 0.8 || apre._o !== '0.000') { righe.forEach((s, i) => { s.style.transform = `translateY(${(-118 * ease(span(ua, i * 0.14, 0.7 + i * 0.14)) + 118 * (1 - (s.e ?? 0))).toFixed(1)}%)`; }); resto.forEach((s) => { s.style.opacity = (s.e ?? 0) * (1 - span(ua, 0, 0.4)); }); vis(apre, g < 0.62 ? 1 : 0); vis(scA, (scA.e ?? 0) * (1 - span(g, 0.1, 0.35))); }
    /* dentro la birra */
    const d = g > 0.95 && g < 4.9; dentro.style.visibility = d ? 'visible' : 'hidden';
    if (d) {
      ing.forEach((a, i) => { const s = 1.12 + i * 0.98, en = span(g, s, s + 0.3), es = i < 2 ? span(g, s + 0.8, s + 0.98) : span(g, 3.9, 4.22); vis(a, en > 0 && es < 1 ? 1 : 0); if (en > 0 && es < 1) { a.style.transform = `translateY(calc(-50% + ${((0.5 - span(g, s, s + 1)) * 40).toFixed(1)}px))`; const n = a.lettere.length; a.lettere.forEach((c, j) => { c.style.transform = `translateY(${(120 * (1 - ease(span(en, j / n * 0.5, 0.5 + j / n * 0.5))) - 125 * ease(span(es, j / n * 0.4, 0.6 + j / n * 0.4))).toFixed(1)}%)`; }); a.par.style.opacity = span(en, 0.5, 1) * (1 - span(es, 0, 0.5)); } });
      GO.forEach((o) => { const s = o.t ? 1.95 : 1.0, l = o.t ? 1.5 : 1.45, c = (g - s) / l * (1 + o.z * 0.35) - o.f * 0.55, y = (c * 1.5 - 0.28) * H + Math.sin(t * 0.8 + o.f * 20) * 8, fuo = c < -0.05 || y > H * 1.3; o.el.style.visibility = fuo ? 'hidden' : 'inherit'; if (!fuo) o.el.style.transform = `translate3d(${(o.x * W - o.px / 2 + P.sx * 24 * o.z).toFixed(1)}px,${(y - o.px / 2).toFixed(1)}px,0) rotate(${(o.r + o.v * (c * (o.t ? 40 : 190) + t * 6)).toFixed(1)}deg)`; });
    }
    /* mentre si versa */
    const vv = g > 5.15 && g < 9.9; versa.style.visibility = vv ? 'visible' : 'hidden'; if (vv) frasi.forEach((p, i) => { const a = 5.3 + i * 0.98, e = span(g, a, a + 0.22), es = i < 3 ? span(g, a + 0.78, a + 0.96) : span(g, 9.5, 9.8); const op = e * (1 - es); vis(p, op); p.style.transform = `translateY(calc(-50% + ${((1 - ease(e)) * 60 - ease(es) * 60).toFixed(1)}px))`; if (mob) p.style.transform = `translateY(${((1 - ease(e)) * 30 - ease(es) * 30).toFixed(1)}px)`; });
    const c = g > 0.85 && g < 4.75 ? st.a.oro : '#0c2a21'; if (su !== c) { su = c; root.style.setProperty('--su', c); }
  }
  let t0 = performance.now(); root.classList.remove('is-boot'); root.classList.add('is-ready');
  gsap.ticker.add(() => { const n = performance.now(), dt = Math.min(0.05, (n - t0) / 1000); t0 = n; if (vivo && !document.hidden) quadro(n / 1000, dt); });
  /* entrata */
  const tl = gsap.timeline(); tl.to(entr, { v: 1, duration: 1.5, ease: 'expo.out' }, 0); righe.forEach((s, i) => { s.e = 0; tl.to(s, { e: 1, duration: 1.05, ease: 'power4.out' }, 0.2 + i * 0.12); }); voli.forEach((v, i) => tl.to(v, { e: 1, duration: 1.5, ease: 'expo.out' }, 0.25 + i * 0.06)); resto.forEach((s, i) => { s.e = 0; tl.to(s, { e: 1, duration: 0.8 }, 0.75 + i * 0.12); }); scA.e = 0; tl.to(scA, { e: 1, duration: 0.8 }, 1);
  if (scrollY > 50 || params.has('subito')) tl.progress(1);
  setTimeout(() => seq.carica(), 700);
}
function senza() { $('.fisso').hidden = false; $('#vetro').style.display = 'none'; $('#sceltaA').style.display = 'none'; root.classList.add('fermo'); root.classList.remove('is-boot'); }

/* ---------- le quattro birre ---------- */
function birre() {
  const box = $('#bande'), N = 18; // mezzo giro: l’etichetta si ripete
  box.innerHTML = BIRRE.map((b) => `<article class="banda" style="--b:${b.banda};--t:${b.testo}"><button class="banda__b" type="button" aria-expanded="false" aria-label="${b.nome}, ${b.stile}: mostra la scheda"></button><div class="banda__o" aria-hidden="true"></div><canvas width="600" height="994" role="img" aria-label="Lattina di birra ${b.nome}: trascina per girarla"></canvas><div class="banda__n"><b>${b.nome}</b><span>${b.stile}</span></div><div class="banda__i"><p>${b.che}</p><dl><dt>Malto</dt><dd>${b.malto}</dd><dt>Luppolo</dt><dd>${b.luppolo}</dd><dt>Gradazione tipica</dt><dd>${b.grado}</dd><dt>Sta bene con</dt><dd>${b.con}</dd></dl></div></article>`).join('');
  const L = $$('.banda', box).map((el, i) => ({ el, cv: $('canvas', el), cx: $('canvas', el).getContext('2d'), im: [], a: 0, v: 0, m: 0, ult: -1, i })), sez = $('#birre');
  const prendi = (l, k) => { if (!l.im[k]) { const im = l.im[k] = new Image(); im.src = `${M}lattine/${BIRRE[l.i].id}/${String(k).padStart(2, '0')}.webp`; im.onload = () => { l.ult = -1; }; } return l.im[k]; };
  const dis = (l) => { const k = ((Math.round(-l.a / 180 * N) % N) + N) % N; if (l.ult === k) return; let im = prendi(l, k); if (!im.complete || !im.naturalWidth) { im = l.im.find((x) => x && x.complete && x.naturalWidth); if (!im || l.fatto) return; } else { l.ult = k; } l.fatto = l.ult === k; l.cx.clearRect(0, 0, 600, 994); l.cx.drawImage(im, 0, 0, 600, 994); };
  let att = -1; const apri = (i) => { if (att === i) return; att = i; L.forEach((l, j) => { l.el.classList.toggle('on', j === i); $('.banda__b', l.el).setAttribute('aria-expanded', j === i); }); if (!fermo && L[i]) L[i].v += 420; };
  L.forEach((l, i) => {
    $('.banda__b', l.el).addEventListener('click', () => apri(i)); $('.banda__b', l.el).addEventListener('focus', () => apri(i)); l.el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) apri(i); });
    let giu = null; l.cv.addEventListener('pointerdown', (e) => { giu = e.clientX; l.cv.setPointerCapture(e.pointerId); apri(i); }); l.cv.addEventListener('pointermove', (e) => { if (giu === null) return; const d = e.clientX - giu; giu = e.clientX; l.a += d * 0.7; l.v = d * 22; }); for (const n of ['pointerup', 'pointercancel']) l.cv.addEventListener(n, () => { giu = null; });
    prendi(l, 0);
  });
  if (fermo) { apri(0); L.forEach((l) => { l.im[0].onload = () => { l.ult = -1; dis(l); }; dis(l); }); return; }
  let p = 0, vivo = false, pre = 0;
  ScrollTrigger.create({ trigger: sez, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { p = s.progress; }, onRefresh: (s) => { p = s.progress; } });
  new IntersectionObserver(([e]) => { vivo = e.isIntersecting; if (vivo) L.forEach((l) => { for (let k = 0; k < N; k++) prendi(l, k); }); }, { rootMargin: '120% 0px' }).observe(sez);
  gsap.ticker.add((_, ms) => {
    if (!vivo) return; const dt = Math.min(0.05, ms / 1000), su = p / 0.6; // la prima parte alza le fasce
    L.forEach((l, i) => { const e = ease(span(su, i * 0.13, 0.6 + i * 0.13)); if (l.e !== e) { l.e = e; l.el.style.transform = `translate3d(0,${((1 - e) * 101).toFixed(2)}%,0)`; l.el.style.borderRadius = `${((1 - e) * 60).toFixed(0)}px ${((1 - e) * 60).toFixed(0)}px 0 0`; }
      l.a += (p - pre) * 420 + l.v * dt; l.v *= Math.exp(-dt * 2.6); if (Math.abs(l.v) < 14 && Math.abs(p - pre) < 1e-5) { const m = Math.round((l.a - 0) / 180) * 180; l.a += (m - l.a) * Math.min(1, dt * 3); } dis(l); });
    pre = p; if (att < 0 && su > 0.8) apri(0); sez.style.pointerEvents = 'none';
  });
}

/* ---------- spilla ---------- */
async function spilla() {
  const sez = $('#spilla'), cv = $('#vetro2'), rub = $('#rub'), leva = $('#leva'), premi = $('#premi'), esito = $('#esito'); let V; try { V = new Vetro(cv, 1.5); } catch { cv.replaceWith(Object.assign(new Image(), { src: M + 'fermo.webp', alt: '' })); return; }
  const [vuo, pie, zero] = await Promise.all([carica(M + 'vuoto.webp'), carica(M + 'pieno.webp'), carica(`${M}${mob ? 'p' : 'g'}/000.webp`)]); V.tex('A', zero, 'zero'); V.tex('P', vuo, 'P'); V.tex('F', pie, 'F');
  const vd = document.createElement('video'); Object.assign(vd, { muted: true, playsInline: true, preload: 'auto', src: M + 'spilla.mp4' }); vd.setAttribute('muted', ''); vd.setAttribute('playsinline', ''); let rotto = false; vd.addEventListener('error', () => { rotto = true; });
  const K0 = 20, BUONO = [186, 224], FINE = 360, s = { k: K0, op: -0.05, cl: 1.05, mF: 0, lev: 16, x: 0, k_: -1 }; let giu = false, stato = 'vuoto', W, H, q0, U, vivo = false, sporco = true;
  function misura() {
    V.misura(); W = V.W; H = V.H; const testo = mob ? $('.spilla__t').getBoundingClientRect().height + 78 : 0; U = mob ? Math.min(25, (H - testo) * 0.05) : clamp(H * 0.047, 26, 52); const y = mob ? testo + U * 6.9 : Math.max(H * 0.36, U * 7.6), h = mob ? Math.min(H - y - 40, W * 0.86 / RAP) : (H - y) * 1.09, w = h * RAP, x = (mob ? W * 0.47 : W * 0.5) - w / 2; q0 = [x, y, w, h];
    const nx = x + w * BECCO, ny = y + h * 0.022; rub.style.transform = `translate3d(${nx}px,${ny}px,0)`; const im = $('.rub__c'); im.style.cssText = `position:absolute;width:${18 * U}px;height:${4.8 * U}px;left:${-4 * U}px;top:${-4.78 * U}px`; $('.rub__t').style.cssText = `position:absolute;width:${Math.max(0, W - nx - 13.65 * U + 20)}px;height:${4.8 * U}px;left:${13.65 * U}px;top:${-4.78 * U}px`; const lw = 7.4 * U; leva.style.cssText = `left:${-U * 1.15}px;top:${-U * 7.35}px;width:${U * 2.3}px;height:${U * 3.9}px;transform-origin:50% ${U * 3.4}px`; $('img', leva).style.cssText = `width:${lw}px;height:${lw}px;left:${U * 1.15 - lw / 2}px;top:${U * 3.4 - lw / 2}px`; sporco = true;
  }
  misura(); addEventListener('resize', misura); document.fonts.ready.then(misura);
  const guida = $('.spilla__t p'), di = (a, b = '') => { if (mob) { esito.textContent = a; if (b) guida.textContent = b; } else esito.innerHTML = `${a}${b ? `<small>${b}</small>` : ''}`; }, scritta = $('span', premi);
  avvisi.push((b) => { sporco = true; if (stato === 'vuoto') di(`Il bicchiere è vuoto.`, `Pronto per la ${b.nome.toLowerCase()}.`); });
  function nuovo(poi) { stato = 'cambio'; gsap.timeline({ onUpdate() { sporco = true; } }).to(s, { x: -1, duration: 0.55, ease: 'power3.in' }).add(() => { s.k = K0; s.mF = 0; s.op = -0.05; s.cl = 1.05; s.x = 1; vd.currentTime = 0; }).to(s, { x: 0, duration: 0.7, ease: 'power3.out' }).add(() => { stato = 'vuoto'; di('Bicchiere nuovo.'); scritta.textContent = 'Tieni premuto per versare'; if (giu) { giu = false; apri(); } }); }
  function apri() {
    if (giu) return; giu = true; if (stato === 'fatto') { nuovo(); return; } if (stato === 'cambio' || stato === 'trabocca') return; stato = 'versa'; di('Si versa.', 'Guarda il bordo del bicchiere.'); s.cl = -0.05; gsap.killTweensOf(s, 'op,cl'); gsap.fromTo(s, { op: -0.05 }, { op: 1.05, duration: 0.28, ease: 'power1.in' }); gsap.to(s, { lev: -34, duration: 0.3, ease: 'power3.out' }); if (!rotto) vd.play().catch(() => { rotto = true; });
  }
  function chiudi() {
    if (!giu) return; giu = false; if (stato !== 'versa' && stato !== 'trabocca') return; gsap.to(s, { lev: 16, duration: 0.5, ease: 'back.out(2)' }); gsap.to(s, { cl: 1.05, duration: 0.32, ease: 'power1.in' }); const n = st.a.nome.toLowerCase();
    if (stato === 'trabocca') return; vd.pause();
    if (s.k < BUONO[0]) { stato = 'pausa'; const p = s.k < 100 ? 'Ne manca parecchia.' : 'Ci sei quasi.'; di(p, 'Riprendi la leva e continua.'); } else { stato = 'fatto'; di(`Spillata bene: ecco la tua ${n}.`, 'Schiuma alta e niente sprechi. Dal vero la assaggi in visita.'); gsap.to(s, { mF: 1, duration: fermo ? 0.1 : 2.6, delay: 0.25, ease: 'sine.inOut' }); scritta.textContent = 'Spillane un’altra'; }
  }
  for (const b of [leva, premi]) {
    b.addEventListener('pointerdown', (e) => { if (e.button) return; b.setPointerCapture(e.pointerId); apri(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(n, chiudi);
    b.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) apri(); } }); b.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') chiudi(); }); b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  new IntersectionObserver(([e]) => { vivo = e.isIntersecting; if (vivo) { sporco = true; seq.carica(); } else chiudi(); }).observe(sez);
  let t0 = performance.now();
  gsap.ticker.add(() => {
    const n = performance.now(), dt = Math.min(0.1, (n - t0) / 1000); t0 = n; if (!vivo || document.hidden) return; const corre = giu && stato === 'versa' || stato === 'trabocca';
    if (corre) { const vb = !rotto && vd.readyState >= 2; s.k = vb ? K0 + vd.currentTime * 30 : Math.min(FINE, s.k + dt * 30); if (stato === 'versa' && s.k > BUONO[1]) { stato = 'trabocca'; di('Trabocca!', 'Troppa schiuma. Succede a tutti, la prima volta.'); } if (stato === 'trabocca' && s.k >= FINE - 1) { stato = 'fatto'; gsap.to(s, { cl: 1.05, lev: 16, duration: 0.4 }); di('Buona, ma metà è sul bancone.', 'Riprova: molla la leva appena la schiuma supera il bordo.'); scritta.textContent = 'Riprova'; } }
    const muove = corre || st.giro < 1 || gsap.isTweening(s) || sporco; if (!muove) return; sporco = false;
    const k = Math.round(clamp(s.k, 0, 361)); if (stato === 'vuoto' || stato === 'cambio' && s.x >= 0 && s.k === K0) V.tex('A', zero, 'zero'); else if (!rotto && vd.readyState >= 2) V.tex('A', vd); else { let j = SEQ.findIndex((v) => v >= k); if (j < 0) j = 119; seq.punta(j); const f = seq.prendi(j); if (f) V.tex('A', f[1], 's' + f[0]); }
    leva.style.transform = `rotate(${s.lev.toFixed(2)}deg)`; premi.style.setProperty('--k', stato === 'vuoto' || stato === 'cambio' ? 0 : clamp((s.k - K0) / (BUONO[1] - K0)).toFixed(3));
    const y = Math.min(SCHIUMA[k] + 0.004, 1.1), ve = stato === 'vuoto' || (stato === 'cambio' && s.x >= 0); V.disegna({ ...base(), t: n / 1000, q: [q0[0] + s.x * W * 0.8, q0[1], q0[2], q0[3]], alfa: 1, op: ve ? -0.05 : s.op, cl: ve ? 1.05 : s.cl, yS: ve ? 1.1 : y, xA: storto(k), mF: ve ? 0 : s.mF });
  });
  if (location.hostname === '127.0.0.1') window.__S = { s, stato: () => stato, vd };
}

/* ---------- visite e spaccio ---------- */
function visite() {
  let n = 4; const o = $('#quanti'), r = $('#risp'); $$('[data-q]').forEach((b) => b.addEventListener('click', () => { n = clamp(n + +b.dataset.q, 1, 20); o.textContent = n; if (!fermo) gsap.fromTo(o, { y: +b.dataset.q * -12, opacity: 0.2 }, { y: 0, opacity: 1, duration: 0.3 }); }));
  $('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const ok = $('#mag').checked; r.classList.toggle('err', !ok); r.textContent = ok ? `${$('input[name=g]:checked').value.replace(/^./, (c) => c.toUpperCase())}, ${n === 1 ? 'una persona' : n + ' persone'}. Su un sito vero la richiesta partirebbe adesso: qui è una prova e non è stato inviato niente.` : 'La visita è solo per maggiorenni: conferma la casella qui sopra.'; if (!ok) $('#mag').focus(); });
  if (fermo) return; gsap.fromTo('.visite__f img', { yPercent: -15 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.visite__f', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.visite__f', { clipPath: 'inset(0% 14% 0% 14% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '.visite__f', start: 'top bottom', end: 'top 15%', scrub: true } });
  gsap.from('.visite__t', { y: 120, ease: 'none', scrollTrigger: { trigger: '.visite__t', start: 'top bottom', end: 'top 55%', scrub: true } });
  gsap.from('.tappe li', { x: -40, opacity: 0, duration: 0.7, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.tappe', start: 'top 82%' } });
}
function spaccio() {
  const box = $('#lattine'), conto = $('#conto'), rit = $('#ritiro'), dentro = [], ord = [2, 3, 1, 4, 0, 5];
  $('#agg').innerHTML = BIRRE.map((b, i) => `<button type="button" data-id="${b.id}" class="${i ? '' : 'gialla'}" style="--b:${i ? b.banda : '#fff3c4'};--t:${b.testo}" aria-label="Aggiungi una ${b.nome}">${b.nome}<span>+</span></button>`).join('');
  const agg = () => { const q = BIRRE.map((b) => [b.nome.toLowerCase(), dentro.filter((d) => d.id === b.id).length]).filter((x) => x[1]), n = dentro.length; conto.textContent = !n ? 'Il cartone è vuoto: scegli le prime lattine.' : `${q.map(([a, c]) => `${c} ${a}`).join(', ').replace(/^./, (c) => c.toUpperCase())}. ${n < 12 ? (n === 11 ? 'Ne manca una.' : `Ne mancano ${12 - n}.`) : 'Il cartone è pieno.'}`; rit.disabled = n < 12; $$('#agg button').forEach((b) => { b.setAttribute('aria-disabled', n >= 12); const c = dentro.filter((d) => d.id === b.dataset.id).length; $('span', b).textContent = c || '+'; }); };
  const metti = (id, subito) => { if (dentro.length >= 12) { if (!fermo) gsap.fromTo('#cartone', { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1.6,.3)' }); return; } const i = dentro.length, dietro = i < 6, c = ord[i % 6], im = new Image(); im.src = `${M}lattine/${id}/s.webp`; im.alt = ''; const w = dietro ? 14.6 : 16.2; im.style.cssText = `width:${w}%;left:${(dietro ? 5.6 : 2.6) + c * (dietro ? 14.9 : 15.8)}%;bottom:${dietro ? 31 : 23.5}%;z-index:${dietro ? 1 : 2}`; box.append(im); dentro.push({ id, im }); if (!fermo && !subito) { gsap.from(im, { y: -innerHeight * 0.6, rotate: (c - 2.5) * 9, duration: 0.75, ease: 'bounce.out' }); gsap.fromTo('.cart__f', { y: 0 }, { keyframes: [{ y: 7, duration: 0.08 }, { y: 0, duration: 0.3 }], delay: 0.27 }); } agg(); };
  $('#agg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) metti(b.dataset.id); });
  $('#svuota').addEventListener('click', () => { const v = dentro.splice(0); agg(); v.forEach(({ im }, i) => (fermo ? im.remove() : gsap.to(im, { y: -innerHeight * 0.7, duration: 0.5, delay: i * 0.03, ease: 'power2.in', onComplete: () => im.remove() }))); });
  rit.addEventListener('click', () => { conto.textContent = 'Cartone pronto. Su un sito vero sceglieresti ora il giorno del ritiro: qui è una prova e non è partito nessun ordine.'; if (!fermo) gsap.fromTo('#cartone', { y: 0 }, { keyframes: [{ y: -26, duration: 0.2 }, { y: 0, duration: 0.5, ease: 'bounce.out' }] }); });
  const primi = ['chiara', 'luppolata', 'rossa', 'scura', 'luppolata', 'chiara', 'scura']; if (fermo) primi.forEach((i) => metti(i)); else ScrollTrigger.create({ trigger: '#cartone', start: 'top 62%', once: true, onEnter: () => primi.forEach((id, i) => gsap.delayedCall(i * 0.13, () => metti(id))) });
}
function generale() {
  if (fermo) return; const t = $('.testa'), via = () => scrollY > innerHeight * 0.45; let y0 = scrollY; addEventListener('scroll', () => { const d = scrollY - y0; if (Math.abs(d) > 6) { t.classList.toggle('via', d > 0 && via()); y0 = scrollY; } }, { passive: true });
  for (const h of ['#spillaT', '#visiteT', '#spaccioT', '.piede h2']) { const el = $(h), par = el.textContent.split(' '); el.setAttribute('aria-label', el.textContent); el.innerHTML = par.map((p) => `<span class="w" aria-hidden="true"><span class="c">${p}</span></span>`).join(' '); gsap.from($$('.c', el), { yPercent: 115, duration: 0.95, stagger: 0.06, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 88%' } }); }
}

birre(); visite(); spaccio(); generale();
if (fermo) { $('.fisso').hidden = false; } else percorso();
spilla();
