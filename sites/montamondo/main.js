// MONTAMONDO — regia. Lo scroll scorre i fotogrammi dei cinque cantieri.
// g: 0–1 apertura, da i+1 a i+2 il monumento i, da 6 a 7 tutti insieme nella stessa scala.
import { gsap, ScrollTrigger, smoothScroll, createPointer, isMobile, reducedMotion, clamp, span } from './_shared/engine/flat/index.js';
import { MONUMENTI } from './dati.js';
import { QUOTE } from './quote.js';

const $ = (s) => document.querySelector(s), root = document.documentElement, N = MONUMENTI.length, NF = 64, PASSO = 1, RAP = 1.25;
const FINITO = 0.8, PESI = [0.55, 1, 1, 1, 1, 1, 0.8], TOT = PESI.reduce((a, b) => a + b, 0), liscia = (t) => t * t * (3 - 2 * t);
const params = new URLSearchParams(location.search), fermo = reducedMotion || params.has('fermo');
const foto = (m) => `media/${m.id}.webp`;

/* elenco finale: è anche la versione con movimento ridotto */
let vai = () => {};
MONUMENTI.forEach((m, i) => {
  const b = document.createElement(fermo ? 'div' : 'button'); b.className = 'opera'; b.style.setProperty('--mc', m.testo); if (!fermo) b.type = 'button';
  b.innerHTML = `<span class="opera__f"><img src="${foto(m)}" alt="${m.nome}, modello in miniatura" width="1500" height="1200" loading="lazy" decoding="async"></span><b>${m.nome}</b><span>${m.luogo}, ${m.metri} m</span>`;
  if (!fermo) b.addEventListener('click', () => vai(i, true)); $('#griglia').append(b);
});
if (fermo) { root.classList.remove('is-boot'); root.classList.add('fermo'); } else avvia();

/* pellicola: i fotogrammi restano compressi in memoria, se ne decodifica solo una finestra intorno a quello in mostra */
function pellicola(i) {
  const dir = `media/${isMobile ? 'p' : 'g'}/${MONUMENTI[i].id}/`, blob = new Array(NF), bmp = new Map(), corso = new Set(); let avviata = null, qui = 0;
  const raggio = isMobile ? 9 : 11;
  const decodifica = (k) => { if (!blob[k] || bmp.has(k) || corso.has(k)) return; corso.add(k); createImageBitmap(blob[k]).then((b) => { corso.delete(k); if (Math.abs(k - qui) > raggio + 4) { b.close(); return; } bmp.set(k, b); F.nuovo = true; }, () => corso.delete(k)); };
  const F = {
    nuovo: false,
    carica() {
      if (avviata) return avviata;
      const ord = []; for (const [a, p] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let k = a; k < NF; k += p) if (k % PASSO === 0) ord.push(k); ord.splice(1, 0, NF - 1);
      let j = 0; const uno = async () => { while (j < ord.length) { const k = ord[j++]; if (blob[k]) continue; try { const r = await fetch(`${dir}${String(k).padStart(3, '0')}.webp`); if (r.ok) { blob[k] = await r.blob(); if (Math.abs(k - qui) <= raggio) decodifica(k); } } catch { /* il fotogramma vicino lo sostituisce */ } } };
      return (avviata = Promise.all(Array.from({ length: 6 }, uno)));
    },
    vicino(f) { let best = null, d = 99; for (const [k, b] of bmp) { const e = Math.abs(k - f); if (e < d) { d = e; best = b; } } return best; },
    punta(f) { qui = Math.round(f); for (let e = 0; e <= raggio; e++) { decodifica(qui + e); if (e) decodifica(qui - e); } for (const [k, b] of bmp) if (Math.abs(k - qui) > raggio + 4) { b.close(); bmp.delete(k); } },
    ha: (k) => bmp.get(k), libera() { for (const b of bmp.values()) b.close(); bmp.clear(); },
  };
  return F;
}

async function avvia() {
  const lenis = smoothScroll(), P = createPointer(), viaggio = $('#viaggio'), cv = $('#film'), cx = cv.getContext('2d'), FILM = MONUMENTI.map((_, i) => pellicola(i));
  const st = { g: 0, gv: 0, smonta: 0, i: -1, apre: 0 };

  /* navigazione */
  const taccheOl = $('#tacche');
  MONUMENTI.forEach((m, i) => { const li = document.createElement('li'); li.innerHTML = `<button type="button" aria-label="${m.nome}">${m.nome}</button>`; li.firstChild.style.setProperty('--mc', m.c); li.firstChild.addEventListener('click', () => vai(i)); taccheOl.append(li); });
  const tacche = [...taccheOl.children].map((l) => [l, l.firstChild]);
  const daG = (g) => { const i = Math.min(6, Math.floor(g)); let s = 0; for (let k = 0; k < i; k++) s += PESI[k]; return (s + (g - i) * PESI[i]) / TOT; }, aG = (p) => { let s = p * TOT; for (let k = 0; k < 7; k++) { if (s <= PESI[k] || k === 6) return k + clamp(s / PESI[k]); s -= PESI[k]; } return 7; };
  const yDi = (g) => viaggio.offsetTop + daG(g) * (viaggio.offsetHeight - innerHeight);
  const salta = (g) => { if (lenis) lenis.scrollTo(yDi(g), { immediate: true, force: true }); else scrollTo(0, yDi(g)); st.g = st.gv = g; };
  vai = (i, daZero) => {
    i = clamp(i, -1, N); const g = i < 0 ? 0 : i === N ? 6.9 : i + 1 + FINITO, d = Math.abs(g - st.g);
    if (i >= 0 && (daZero || d > 1.5)) salta(Math.max(0, i + 0.9)); // nei salti lunghi si vede sempre il cantiere intero
    const t = clamp(Math.abs(g - st.g) * 4.6, 1.1, 5);
    if (lenis) lenis.scrollTo(yDi(g), { duration: t, easing: (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2), force: true }); else scrollTo({ top: yDi(g), behavior: 'smooth' });
  };
  const ora = () => Math.floor(st.g + 0.06) - 1;
  $('#prima').addEventListener('click', () => vai(ora() - 1));
  $('#dopo').addEventListener('click', () => { const i = ora(); vai(i >= 0 && st.g - i - 1 < FINITO - 0.05 ? i : i + 1); });
  $('#su').addEventListener('click', () => { if (lenis) lenis.scrollTo(0, { duration: 1.6 }); else scrollTo(0, 0); });

  /* tieni premuto: il cantiere torna indietro */
  const bt = $('#smonta'), giu = (v) => { if (bt.classList.contains('giu') === v) return; bt.classList.toggle('giu', v); gsap.to(st, { smonta: v ? 1 : 0, duration: v ? 1.9 : 1.7, ease: 'power1.inOut', overwrite: 'auto' }); };
  bt.addEventListener('pointerdown', (e) => { bt.setPointerCapture(e.pointerId); giu(true); }); for (const e of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) bt.addEventListener(e, () => giu(false));
  bt.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); giu(true); } }); bt.addEventListener('keyup', () => giu(false)); bt.addEventListener('contextmenu', (e) => e.preventDefault());

  /* testi: il nome entra lettera per lettera */
  const T = { titolo: $('#titolo'), dove: $('#dove'), frase: $('#frase'), metri: $('#metri'), fase: $('#fase'), faseT: $('#faseT'), fatti: $('#fatti'), dati: $('#dati') };
  function testi(i) {
    if (st.i === i) return; st.i = i; const m = MONUMENTI[i];
    root.style.setProperty('--c', m.c); root.style.setProperty('--testo', m.testo);
    T.titolo.setAttribute('aria-label', m.nome); T.titolo.innerHTML = m.nome.split(' ').map((p) => `<span class="p" aria-hidden="true">${[...p].map((l) => `<span class="l">${l}</span>`).join('')}</span>`).join('');
    gsap.fromTo(T.titolo.querySelectorAll('.l'), { yPercent: 112, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 0.85, ease: 'power4.out', stagger: 0.028 });
    T.dove.textContent = `${m.luogo}, ${m.anni}`; T.frase.textContent = m.frase; T.dati.innerHTML = m.fatti.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); $('#stato').textContent = `${m.nome}, ${m.luogo}, ${m.metri} metri`;
  }

  /* apertura: i cinque modelli finiti, ognuno sospeso al suo ritmo */
  const img = (m) => { const e = new Image(1500, 1200); e.src = foto(m); e.alt = ''; e.decoding = 'async'; return e; };
  // centro x, terra y (frazioni dello schermo), larghezza (in vw, o in vh se lo schermo è basso), profondità
  const POSA = { d: [[0.775, 0.885, 0.765, 0.4], [0.17, 0.83, 0.43, 0.9], [0.455, 0.9, 0.42, 1.2], [0.6, 0.66, 0.31, 0.6], [0.35, 0.665, 0.25, 0.5]], m: [[0.67, 0.605, 1.36, 0.4], [0.3, 0.685, 0.68, 1], [0.76, 0.715, 0.6, 1.2], [0.2, 0.505, 0.52, 0.6], [0.24, 0.345, 0.42, 0.5]] };
  const modelli = MONUMENTI.map((m, i) => { const d = document.createElement('div'); d.className = 'modello'; d.append(img(m)); d.style.zIndex = [1, 4, 5, 2, 2][i]; $('#modelli').append(d); return d; });
  const fila = MONUMENTI.map((m) => { const d = document.createElement('div'), p = document.createElement('p'); d.className = 'pezzo'; d.append(img(m)); p.className = 'targa'; p.style.setProperty('--mc', m.testo); p.innerHTML = `<b>${m.nome}</b><span>${m.metri} m</span>`; $('#fila').append(d, p); return [d, p]; });

  /* misure */
  let W, H, mob, dpr, posa = []; const Q = [];
  function misura() {
    const r = cv.getBoundingClientRect(); W = r.width; H = r.height; mob = W < 761; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); st.firma = '';
    MONUMENTI.forEach((m, i) => { if (mob) { const l = W * m.mob; Q[i] = { l, x: W / 2, y: i ? H * 0.34 : H * 0.565 - (m.terra - 0.5) * l / RAP - 26 }; } else { const l = Math.min(W * 0.69, (H - 88) * 1.03 * RAP); Q[i] = { l, x: Math.max(W * 0.66, W - W * 0.02 - l / 2), y: (H - 66) / 2 + (i ? 8 : 4) }; } });
    posa = POSA[mob ? 'm' : 'd'].map(([x, y, l, z], i) => { const w = mob ? l * W : l * Math.min(W, H * 1.75); return { x: x * W - w / 2, y: y * H - (MONUMENTI[i].terra * w) / RAP, l: w, z }; });
    modelli.forEach((d, i) => { d.style.width = `${posa[i].l}px`; });
    // fila finale: stessi pixel per metro per tutti
    const corpi = MONUMENTI.map((m) => m.largo * m.corpo), tot = corpi.reduce((a, b) => a + b, 0), righe = mob ? [[1, 0], [3, 2], [4]] : [[1, 0, 2, 3, 4]];
    const k = mob ? Math.min((W * 1.0) / 480, H * 0.72 / 700) : Math.min((W * 1.02) / tot, (H * 0.62) / 330);
    righe.forEach((r, n) => { const larg = r.map((i) => corpi[i] * k * 0.96), s = larg.reduce((a, b) => a + b, 0), terra = mob ? H * [0.5, 0.675, 0.835][n] : Math.min(H * 0.725, H - 190); let x = (W - s) / 2; r.forEach((i, j) => { const [d, p] = fila[i], w = MONUMENTI[i].largo * k, c = x + larg[j] / 2; x += larg[j]; d.style.width = `${w}px`; d.style.left = `${c - w / 2}px`; d.style.top = `${terra - (MONUMENTI[i].terra * w) / RAP}px`; p.style.left = `${c}px`; p.style.top = `${terra + (mob ? 36 : 0.03 * H + (H < 700 ? 34 : 48))}px`; }); });
  }
  misura(); addEventListener('resize', () => { misura(); ScrollTrigger.refresh(); });

  /* un fotogramma sulla tela: due fotogrammi vicini si fondono, così il movimento resta continuo */
  const HD = MONUMENTI.map(() => null);
  function posaFilm(i, f, dx, dy, sc, op) {
    const F = FILM[i], q = Q[i], l = q.l * sc, h = l / RAP, x = (q.x + dx - l / 2) * dpr, y = (q.y + dy - h / 2) * dpr, w = l * dpr, a = f >= NF - 1 ? NF - 1 : Math.floor(f / PASSO) * PASSO, b = Math.min(NF - 1, a + PASSO), t = b > a ? (f - a) / (b - a) : 0;
    F.punta(f); const A = F.ha(a) || F.vicino(f), B = t > 0.02 ? F.ha(b) : null; if (!A) return;
    cx.globalAlpha = op; cx.drawImage(f > NF - 1.02 && HD[i] ? HD[i] : A, x, y, w, h * dpr); if (B && F.ha(a)) { cx.globalAlpha = op * t; cx.drawImage(B, x, y, w, h * dpr); } cx.globalAlpha = 1;
  }

  const opa = (el, v) => { const o = v.toFixed(3); if (el._o !== o) { el._o = o; el.style.opacity = o; el.style.visibility = v < 0.004 ? 'hidden' : 'visible'; } };
  const apre = $('#apre'), scheda = $('#scheda'), insieme = $('#insieme'), h1 = apre.querySelectorAll('.r > span'), par = $('.apre__p');
  function quadro(t, dt) {
    st.gv += (st.g - st.gv) * Math.min(1, dt * (isMobile ? 14 : 10)); if (Math.abs(st.g - st.gv) < 0.0003) st.gv = st.g;
    const g = clamp(st.gv, 0, 7), i = clamp(Math.floor(g) - 1, 0, N - 1), q = g < 1 ? 0 : g >= 6 ? 1 : g - 1 - i;
    /* apertura */
    const u = span(g, 0.12, 0.92), via = liscia(u); opa(apre, g < 1 ? 1 : 0);
    if (g < 1) {
      modelli.forEach((d, k) => { const p = posa[k], e = st['e' + k] ?? 0, f = 1 - e, on = Math.sin(t * (0.55 + k * 0.09) + k * 1.7), lato = p.x + p.l / 2 < W / 2 ? -1 : 1; d.style.transform = `translate3d(${(p.x + P.sx * 16 * p.z + via * lato * W * (0.55 + p.z * 0.35)).toFixed(1)}px, ${(p.y + on * 7 * p.z + P.sy * 8 * p.z + f * H * 0.5 + via * H * 0.12).toFixed(1)}px, 0) scale(${(1 - via * 0.12).toFixed(4)})`; d.style.opacity = Math.min(1, e * 1.6) * (1 - span(u, 0.55, 0.95)); });
      h1.forEach((s, k) => { s.style.transform = `translateY(${(-115 * liscia(span(u, k * 0.12, 0.6 + k * 0.12)) + (st.tit ? 0 : 115)).toFixed(2)}%)`; }); par.style.opacity = st.par ? 1 - span(u, 0, 0.35) : 0;
    }
    /* cantieri */
    const m = MONUMENTI[i], c = span(q, 0.05, FINITO - 0.03), f = c * (NF - 1) * (1 - st.smonta), k = i < N - 1 ? liscia(span(q, 0.88, 1)) : 0, entra = i ? 1 : liscia(span(g, 0.28, 0.74)), esce = i === N - 1 ? liscia(span(q, 0.9, 1)) : 0;
    const op = entra * (1 - esce), firma = [i, f.toFixed(2), k.toFixed(4), entra.toFixed(3), esce.toFixed(3), W, H].join();
    if (firma !== st.firma || FILM[i].nuovo || FILM[Math.min(N - 1, i + 1)].nuovo) {
      st.firma = firma; FILM[i].nuovo = FILM[Math.min(N - 1, i + 1)].nuovo = false; cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, cv.width, cv.height);
      if (op > 0) { const pas = W * (mob ? 1.15 : 0.95); posaFilm(i, f, -pas * k, (1 - entra) * H * 0.35, 1 - 0.1 * k + (1 - entra) * 0.08 - esce * 0.25, op); if (k > 0) { cx.globalCompositeOperation = 'multiply'; posaFilm(i + 1, 0, pas * (1 - k), 0, 0.9 + 0.1 * k, 1); } }
    }
    if (st.carico !== i) { st.carico = i; FILM.forEach((F, j) => { if (Math.abs(j - i) > 1) F.libera(); }); FILM[i].carica().then(() => FILM[i + 1]?.carica()); }
    /* interfaccia */
    const ii = q > 0.945 && i < N - 1 ? i + 1 : i, v = g < 1 ? span(g, 0.72, 0.9) : g >= 6 ? 0 : 1 - span(q, 0.86, 0.92) + (i < N - 1 ? span(q, 0.945, 0.975) : 0);
    if (g > 0.72) testi(ii); else st.i = -1; opa(scheda, v);
    const fatto = ii === i ? c * (1 - st.smonta) : 0, bb = clamp(fatto / 0.7), fin = span(fatto, 0.72, 0.84) , mm = MONUMENTI[ii]; let fs = 0; mm.fasi.forEach(([, a], j) => { if (bb >= a) fs = j; });
    const metri = QUOTE[mm.id][Math.round(fatto * (NF - 1))]; if (T.metri.textContent !== String(metri)) T.metri.textContent = metri;
    if (T.faseT.textContent !== mm.fasi[fs][0]) T.faseT.textContent = mm.fasi[fs][0]; T.fase.style.setProperty('--p', bb.toFixed(4)); opa(T.fase, 1 - span(fatto, 0.7, 0.77)); opa(T.fatti, fin); bt.style.setProperty('--k', st.smonta.toFixed(3)); opa(bt, Math.max(span(fatto, 0.72, 0.84), st.smonta > 0 || bt.classList.contains('giu') ? 1 : 0));
    tacche.forEach(([l, b], j) => { b.style.setProperty('--p', g >= 6 || j < i ? 1 : j === i && g > 1 ? span(q, 0, FINITO).toFixed(4) : 0); l.classList.toggle('on', g > 0.72 && g < 6 && j === ii); });
    if (st.cop !== g < 0.72) { st.cop = g < 0.72; $('#tappe').classList.toggle('inizio', st.cop); }
    /* tutti insieme */
    const z = g - 6; opa(insieme, z > 0 ? 1 : 0); if (z > 0) fila.forEach(([d, p], j) => { const e = liscia(span(z, 0.02 + j * 0.05, 0.4 + j * 0.05)); d.style.transform = `translate3d(0, ${((1 - e) * H * 0.12).toFixed(1)}px, 0)`; d.style.opacity = e; p.style.opacity = span(z, 0.3 + j * 0.05, 0.45 + j * 0.05); });
  }

  ScrollTrigger.create({ trigger: viaggio, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { st.g = aG(s.progress); }, onRefresh: (s) => { st.g = aG(s.progress); } });
  ScrollTrigger.create({ trigger: '#elenco', start: 'top 94%', onEnter: () => $('.testa').classList.add('via'), onLeaveBack: () => $('.testa').classList.remove('via') });
  let vista = true; new IntersectionObserver(([e]) => { vista = e.isIntersecting; }).observe(viaggio);

  await Promise.all([document.fonts.ready, ...modelli.map((d) => d.firstChild.decode().catch(() => {}))]);
  MONUMENTI.forEach((_, i) => { HD[i] = modelli[i].firstChild; });
  st.gv = st.g; let t0 = performance.now(); quadro(0, 0.016); root.classList.remove('is-boot'); root.classList.add('is-ready');
  gsap.ticker.add(() => { const n = performance.now(), dt = Math.min(0.05, (n - t0) / 1000); t0 = n; if (vista && !document.hidden) quadro(n / 1000, dt); });
  /* entrata: i modelli salgono dal basso, il titolo esce dalla riga */
  const tl = gsap.timeline(); st.tit = true; gsap.set('#tappe', { opacity: 0 });
  [0, 2, 1, 3, 4].forEach((k, n) => tl.to(st, { ['e' + k]: 1, duration: 1.5, ease: 'expo.out' }, 0.1 + n * 0.12));
  tl.from('.apre h1', { yPercent: 18, opacity: 0, duration: 1, ease: 'power3.out' }, 0.15).add(() => { st.par = 1; }, 0.7).from(par, { y: 18, duration: 0.8, ease: 'power3.out' }, 0.7).to('#tappe', { opacity: 1, duration: 0.7, clearProps: 'opacity' }, 0.9);
  if (st.g > 0.15 || params.has('subito')) tl.progress(1);
  if (location.hostname === '127.0.0.1') window.__M = { st, salta, FILM };
}
