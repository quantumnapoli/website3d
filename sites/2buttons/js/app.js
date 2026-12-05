// 2Buttons — regia dell'esperienza.
// Il DOM contiene tutti i contenuti e funziona da solo; il motore WebGL (engine.js, caricato dinamicamente)
// aggiunge materia e pulsanti fisici. Se WebGL manca o si perde, il sito resta completo e navigabile.
import { track, onTrack, events } from './track.js';
import { D, E, registerEases, grammar } from './motion.js';
import * as sound from './sound.js';
import * as S from './shapes.js';

const gsap = window.gsap, ST = window.ScrollTrigger;
gsap.registerPlugin(ST);
registerEases();

const html = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const sstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const reduced = html.classList.contains('rm');
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const isMobile = () => window.innerWidth < 760;
const W = () => window.innerWidth, H = () => window.innerHeight;
let mode = html.dataset.mode === 'red' ? 'red' : 'blue';
let eng = null;
let lenis = null;

const hasGL = (() => {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
})();
html.classList.add(hasGL ? 'gl' : 'no-gl');

/* ------------------------------------------------------------------ */
/* Dati del portfolio (dal sito originale + registro della repo)       */
/* ------------------------------------------------------------------ */
const FANTASY = 'Brand di fantasia';
const REAL = 'Concept per brand reale';
const PROJECTS = [
  { id: 'fold', name: 'FOLD', sector: 'Packaging e cartotecnica', type: 'Product concept', kind: FANTASY, url: 'https://fold-3d-concept.netlify.app', concept: 'From flat to extraordinary: un foglio che si piega in un universo.', color: '#ff5b14', ink: '#ff8a52', fx: 'fold' },
  { id: 'chroma', name: 'CHROMA', sector: 'Vernici e finiture', type: 'Product concept', kind: FANTASY, url: 'https://chroma-3d-concept.netlify.app', concept: 'Color changes everything: sale attraversate da fronti di colore.', color: '#c8553d', ink: '#e98a74', fx: 'chroma' },
  { id: 'kinetic', name: 'KINETIC', sector: 'Attrezzature fitness', type: 'Product concept', kind: FANTASY, url: 'https://kinetic-3d-concept.netlify.app', concept: 'Forti sul serio: una landing tipografica con lettere animate, pillole e tratti disegnati.', color: '#ff5a1f', ink: '#ff8c5e', fx: 'kinetic' },
  { id: 'modular', name: 'MODULAR', sector: 'Cucine componibili', type: 'Product concept', kind: FANTASY, url: 'https://modular-3d-concept.netlify.app', concept: 'Space that adapts to you: una cucina che nasce in uno spazio vuoto.', color: '#5b6142', ink: '#b9c08f', fx: 'modular' },
  { id: 'artigian', name: 'Artigian', sector: 'Gastronomia artigianale', type: 'Food / beverage concept', kind: REAL, url: 'https://artigian-art-of-taste.netlify.app', concept: 'The Art of Taste: from frozen to extraordinary.', color: '#e2131b', ink: '#ff6168', fx: 'frost', video: 'artigian' },
  { id: 'puok', name: 'PUOK', sector: 'Paninoteca · Napoli', type: 'Food / beverage concept', kind: REAL, url: 'https://puok-landing-202606.netlify.app', concept: 'Big Bang arancione: la Trilogia Cosmica.', color: '#ff6b00', ink: '#ff9a4d', fx: 'bang', video: 'puok' },
  { id: 'rockburger', name: 'Rock Burger', sector: 'Burger · Torino, Milano, Biella', type: 'Food / beverage concept', kind: REAL, url: 'https://rockburger-3d-concept.netlify.app', concept: 'Live on Stage: il burger è la rockstar.', color: '#e10916', ink: '#ff5a62', fx: 'stage', video: 'rockburger' },
  { id: 'allanticovinaio', name: "All'Antico Vinaio", sector: 'Schiacciateria · Firenze', type: 'Food / beverage concept', kind: REAL, url: 'https://allanticovinaio-3d-concept.netlify.app', concept: 'La Schiacciata: volo radente sulla crosta, poi il taglio rivela gli strati.', color: '#cc9955', ink: '#e0b57d', fx: 'cut', video: 'allanticovinaio' },
  { id: 'tortorachiaia', name: 'Tortora Chiaia', sector: 'Burger & Co. · Napoli', type: 'Food / beverage concept', kind: REAL, url: 'https://tortorachiaia-3d-concept.netlify.app', concept: 'Burgy Timez: un mixtape, lato A Chiaia e lato B Nazionale.', color: '#BF2D3E', ink: '#62BDAA', fx: 'vinyl', video: 'tortorachiaia' },
  { id: 'smashtag', name: 'Smash Tag', sector: 'Smash burger · Roma, Napoli, Cagliari', type: 'Food / beverage concept', kind: REAL, url: 'https://smashtag-3d-concept.netlify.app', concept: 'Since 1920s: lo smash burger su pellicola, dal seppia al neon.', color: '#fbce2a', ink: '#fbce2a', fx: 'film', video: 'smashtag' },
];
const host = (u) => u.replace(/^https?:\/\//, '');

/* ------------------------------------------------------------------ */
/* Utilità                                                             */
/* ------------------------------------------------------------------ */
// rettangolo in coordinate di pagina, senza trasformazioni (offset)
function pageRect(el) {
  let x = 0, y = 0, e = el;
  while (e) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}
// rettangolo relativo a un contenitore pinnato (= coordinate di schermo mentre è pinnato)
function rectIn(el, root) {
  let x = 0, y = 0, e = el;
  while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}
function loadImg(src) {
  return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
// testo diviso in caratteri (accessibile: il genitore conserva il testo in aria-label)
function splitChars(el) {
  if (el.dataset.split) return $$('.ch', el);
  const text = el.textContent;
  el.setAttribute('aria-label', text.trim());
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const ch of n.textContent) {
          if (ch === ' ') { frag.appendChild(document.createTextNode(' ')); continue; }
          const s = document.createElement('span'); s.className = 'ch'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch; frag.appendChild(s);
        }
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(el);
  el.dataset.split = '1';
  return $$('.ch', el);
}
const scrollToEl = (target, opts = {}) => {
  const el = typeof target === 'string' ? $(target) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: reduced ? 0 : 1.3, offset: opts.offset ?? 0, immediate: reduced || opts.immediate, onComplete: opts.onComplete });
  else { el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); opts.onComplete && setTimeout(opts.onComplete, 600); }
};

/* ------------------------------------------------------------------ */
/* Scroll                                                              */
/* ------------------------------------------------------------------ */
function setupScroll() {
  if (!reduced && fine && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false });
    lenis.on('scroll', ST.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    if (html.classList.contains('is-gate')) lenis.stop();
  }
  // link interni: scorrimento morbido + cronologia (il tasto indietro riporta alla sezione)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented) return;
    const id = a.getAttribute('href');
    if (id.length < 2 || html.classList.contains('is-gate')) return;
    const t = $(id);
    if (!t) return;
    e.preventDefault();
    $('.nav')?.classList.remove('is-open');
    $('.js-burger')?.setAttribute('aria-expanded', 'false');
    if (location.hash !== id) history.pushState({ id }, '', id);
    scrollToEl(t);
    if (!t.matches('form')) t.setAttribute('tabindex', '-1');
    setTimeout(() => t.focus({ preventScroll: true }), reduced ? 0 : 900);
  });
  window.addEventListener('popstate', () => {
    const t = location.hash ? $(location.hash) : $('#top');
    if (t) scrollToEl(t, { immediate: false });
  });
}

/* ------------------------------------------------------------------ */
/* Nav, modalità, audio, cursore                                       */
/* ------------------------------------------------------------------ */
function setupNav() {
  const nav = $('.nav'), burger = $('.js-burger');
  burger.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.textContent = open ? 'Chiudi' : 'Menu';
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) burger.click(); });
  // voce attiva
  const links = $$('.nav__menu a');
  links.forEach((a) => {
    const sec = $(a.getAttribute('href'));
    if (!sec) return;
    ST.create({ trigger: sec, start: 'top 55%', end: 'bottom 45%', onToggle: (s) => { a.classList.toggle('is-current', s.isActive); if (s.isActive) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); } });
  });
}

function setMode(m, { from = null, silent = false } = {}) {
  if (m === mode && !from) { html.dataset.mode = m; return; }
  const prev = mode;
  mode = m;
  html.dataset.mode = m;
  $('.js-mode-label').textContent = m === 'red' ? 'Instinct' : 'Precision';
  $('.js-mode').setAttribute('aria-label', `Modalità ${m === 'red' ? 'Instinct' : 'Precision'}: passa a ${m === 'red' ? 'Precision' : 'Instinct'}`);
  try { localStorage.setItem('2b-mode', m); } catch { /* */ }
  if (eng) {
    eng.setMode(m);
    if (from) eng.wave(from.x, from.y, 0.9);
  }
  if (!silent && prev !== m) { track('mode_changed', { from: prev, to: m }); sound.whoosh(m === 'red' ? -0.5 : 0.5, m === 'red' ? 0.5 : -0.5, 0.08, 0.8); }
}
function setupMode() {
  const b = $('.js-mode');
  setMode(mode, { silent: true });
  b.addEventListener('click', () => {
    const r = b.getBoundingClientRect();
    setMode(mode === 'red' ? 'blue' : 'red', { from: { x: r.left + r.width / 2, y: r.top + r.height / 2 } });
    // la grammatica dei testi cambia subito: una breve ricomposizione del titolo visibile
    const vis = $$('.hero__l > span, .work__title, .terr__title, .method__title, .path__title, .collab__title, .end__title').find((el) => { const r2 = el.getBoundingClientRect(); return r2.top < H() * 0.8 && r2.bottom > H() * 0.2; });
    if (vis && !reduced) gsap.fromTo(vis, { opacity: 0.25, x: mode === 'red' ? -10 : 10 }, { opacity: 1, x: 0, duration: D.mode, ease: E.inOut });
  });
}

function setupSound() {
  sound.setupToggle($('.js-sound'));
  // micro suoni: solo se l'utente ha acceso l'audio (sound.js controlla da sé)
  document.addEventListener('pointerover', (e) => { if (e.target.closest('a, button')) sound.hover(); });
  document.addEventListener('click', (e) => { if (e.target.closest('a, .view-btn, .arrow, .terr__tab')) sound.click(); });
}

function setupCursor() {
  if (!fine) return;
  const c = $('.cursor'), t = $('.cursor__t');
  let x = -200, y = -200, tx = -200, ty = -200;
  window.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  gsap.ticker.add(() => { x += (tx - x) * 0.35; y += (ty - y) * 0.35; c.style.transform = `translate3d(${x}px, ${y}px, 0)`; });
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest('[data-cursor]');
    if (el) { t.textContent = el.dataset.cursor; c.classList.add('is-on'); } else c.classList.remove('is-on');
  });
  // magnetismo moderato sui pulsanti principali
  $$('.cta, .arrow, .terr__tab').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.12, y: (e.clientY - r.top - r.height / 2) * 0.18, duration: D.micro * 2, ease: E.out });
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: D.reveal, ease: E.expo }));
  });
}

/* ------------------------------------------------------------------ */
/* Motore: stati del Particle Engine                                   */
/* ------------------------------------------------------------------ */
const IMG = {};
const samples = {};
const btn = {};
const presence = { gate: html.classList.contains('is-gate') ? 1 : 0, hero: 0, terr: 0, method: 0, path: 0, end: 0 };
let owner = null;
const claims = {};
function present(name, v) {
  presence[name] = v;
  if (v > 0.001 && owner !== name && claims[name]) { owner = name; claims[name](); }
}

function registerStates() {
  const N = eng.N;
  const r = S.rng;

  // STATE 02 — Identity: un volto solo, fatto di due metà (mezzo Guglielmo a sinistra, mezzo Massimo a destra)
  const identityLayout = () => {
    const h = isMobile() ? Math.min(H() * 0.62, W() * 1.6) : Math.min(H() * 0.84, W() * 0.9);
    const w = Math.min(h * 0.5, W() * 0.49);
    const cx = W() / 2, cy = H() * (isMobile() ? 0.44 : 0.47);
    return { h: w * 2, w, cx, cy, top: cy - w };
  };
  const identity = () => {
    const L = identityLayout();
    const half = Math.floor(N / 2);
    const c = new S.Cloud(N * 2);
    S.placeImage(samples.halfG, { x: L.cx - L.w, y: L.top, w: L.w, h: L.w * 2 }, { side: -1, into: c });
    S.placeImage(samples.halfM, { x: L.cx, y: L.top, w: L.w, h: L.w * 2 }, { side: 1, into: c });
    return S.fit(c, N, 21);
  };
  let idCache = null;
  const getIdentity = () => (idCache ??= identity());
  eng.register('identity', () => { idCache = null; return getIdentity(); });
  // occhi per primi: il ritardo cresce con la distanza dagli occhi
  eng.eyesDelay = () => {
    const L = identityLayout();
    const e1 = [L.cx - L.w + 0.78 * L.w, L.top + 0.335 * L.w * 2], e2 = [L.cx + 0.2 * L.w, L.top + 0.33 * L.w * 2];
    const R = L.w * 0.95;
    return (x, y) => Math.pow(Math.min(Math.hypot(x - e1[0], y - e1[1]), Math.hypot(x - e2[0], y - e2[1])) / R, 0.8);
  };
  // STATE 01 — Origin: due nuclei. Stesso ordine dell'identità: ogni punto nasce dal punto del suo lato
  eng.register('origin', () => {
    const id = getIdentity();
    const pos = new Float32Array(N * 3), th = new Float32Array(N * 3);
    const dots = $$('.intro__dots .dot').map((d) => { const b = d.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    const rr = r(5);
    for (let i = 0; i < N; i++) {
      const left = id.pos[i * 3] < W() / 2;
      const [x, y] = left ? dots[0] : dots[1];
      const u = Math.max(1e-6, rr()), a = rr() * Math.PI * 2, rad = Math.sqrt(-2 * Math.log(u)) * 1.6;
      pos[i * 3] = x + Math.cos(a) * rad; pos[i * 3 + 1] = y + Math.sin(a) * rad; pos[i * 3 + 2] = 0;
      th[i * 3] = 1; th[i * 3 + 1] = left ? -1 : 1; th[i * 3 + 2] = 0;
    }
    return { pos, th, N };
  });

  // STATE 03 — Choice: la materia si raccoglie nei due pulsanti, poi resta come orbita sul piano
  const btnGeo = (el) => { const b = el.getBoundingClientRect(); return { cx: b.left + b.width / 2, cy: b.top + b.height / 2, r: b.width / 2 }; };
  eng.register('discs', () => {
    const c = new S.Cloud(N); const rr = r(8);
    $$('.js-pick').forEach((el, k) => { const g = btnGeo(el); S.disc(c, g.cx, g.cy + g.r * 0.05, g.r * 0.82, g.r * 0.48, Math.floor(N / 2), { hue: k ? 1 : -1, tone: 0.9, r: rr }); });
    return S.fit(c, N, 8);
  });
  eng.register('choice', () => {
    const c = new S.Cloud(N); const rr = r(9);
    $$('.js-pick').forEach((el, k) => {
      const g = btnGeo(el), n = Math.floor(N / 2), hue = k ? 1 : -1;
      S.ring(c, g.cx, g.cy + g.r * 0.1, g.r * 1.2, g.r * 0.68, 2.2, Math.floor(n * 0.5), { hue, tone: 0.85, r: rr });
      S.ring(c, g.cx, g.cy + g.r * 0.1, g.r * 1.36, g.r * 0.77, 1.2, Math.floor(n * 0.15), { hue, tone: 0.5, r: rr });
      // campo rado: la materia intorno che si orienterà verso l'oggetto
      for (let i = 0; i < n * 0.35; i++) {
        const a = rr() * Math.PI * 2, u = 1.5 + Math.pow(rr(), 0.7) * 1.6;
        c.push(g.cx + Math.cos(a) * g.r * u, g.cy + g.r * 0.1 + Math.sin(a) * g.r * u * 0.58, 0, 0.25 + rr() * 0.3, hue * 0.6, 0);
      }
    });
    return S.fit(c, N, 9);
  });
  ['blue', 'red'].forEach((m, k) => eng.register('enter-' + m, () => {
    const c = new S.Cloud(N); const g = btnGeo($$('.js-pick')[k]);
    S.disc(c, g.cx, g.cy, g.r * 0.7, g.r * 0.4, N, { hue: k ? 1 : -1, tone: 1, r: r(3), core: 0.6 });
    return S.fit(c, N, 4);
  }));

  // STATE 04 — Transformation: i due ritratti della hero, allineati alle fotografie (coordinate di pagina)
  eng.register('hero', () => {
    const c = new S.Cloud(N * 2);
    const half = Math.floor(N / 2);
    [['m', samples.massimo, -1], ['g', samples.guglielmo, 1]].forEach(([who, s, side]) => {
      const img = $(`.js-portrait[data-who="${who}"] img`);
      const R = pageRect(img);
      S.placeImage(s, R, { side, into: c, depth: 0.6 });
    });
    return S.fit(c, N, 31);
  }, { fixed: false });

  // STATE 05 — Creation: quattro territori (coordinate di schermo del pin)
  const terrPin = $('.terr__pin'), terrStage = $('.js-terr-stage');
  const tGeo = () => { const R = rectIn(terrStage, terrPin); return { cx: R.x + R.w / 2, cy: R.y + R.h / 2, S: Math.min(R.w, R.h) }; };
  const glyph = S.sampleText('2B', 9000, { font: '800 420px Geist, sans-serif', w: 1200, h: 520 });
  const t = () => eng.time;
  const terr = [
    ['p0', (c, g) => S.productObject(c, g.cx, g.cy, g.S * 0.9, N, r(41)), { rotNow: () => t() * 0.32, tilt: 0.28 }],
    ['p1', (c, g) => S.brandObject(c, g.cx, g.cy, g.S * 0.8, N, r(42), glyph), { rotNow: () => Math.sin(t() * 0.45) * 0.55, tilt: 0.12 }],
    ['p2', (c, g) => S.culturalObject(c, g.cx, g.cy, g.S, N, r(43)), { rotNow: () => -0.7 + Math.sin(t() * 0.18) * 0.4, tilt: 0.2 }],
    ['p3', (c, g) => S.digitalObject(c, g.cx, g.cy, g.S * 0.54, N, r(44)), { rotNow: () => 0.55 + t() * 0.06, tilt: 1.02, fx: 1 }],
  ];
  terr.forEach(([name, build, meta]) => eng.register(name, () => { const c = new S.Cloud(N); build(c, tGeo()); return S.fit(c, N, 50); }, { ...meta, pivot: () => { const g = tGeo(); return [g.cx, g.cy]; } }));

  // STATE 06 — Connection: Strategy (struttura), Execution (materia), insieme (composizione completa)
  const mStage = $('.js-method-stage');
  const mGeo = () => {
    const R = pageRect(mStage);
    const ix = R.w * 0.08, iy = R.h * 0.1;
    return { x: R.x + ix, y: R.y + iy, w: R.w - ix * 2, h: R.h - iy * 2 };
  };
  // la composizione: una pagina costruita (testata, immagine, colonne di testo, pulsante)
  const blocks = (G) => [
    { k: 'bar', x: 0, y: 0, w: 1, h: 0.05 },
    { k: 'img', x: 0, y: 0.12, w: 0.58, h: 0.56 },
    { k: 'h', x: 0.64, y: 0.12, w: 0.36, h: 0.12 },
    { k: 'txt', x: 0.64, y: 0.3, w: 0.36, h: 0.26 },
    { k: 'btn', x: 0.64, y: 0.6, w: 0.22, h: 0.08 },
    { k: 'txt', x: 0, y: 0.76, w: 0.28, h: 0.24 },
    { k: 'txt', x: 0.36, y: 0.76, w: 0.28, h: 0.24 },
    { k: 'txt', x: 0.72, y: 0.76, w: 0.28, h: 0.24 },
  ].map((b) => ({ ...b, X: G.x + b.x * G.w, Y: G.y + b.y * G.h, Wd: b.w * G.w, Ht: b.h * G.h }));
  const lattice = (G, c, m, rr, tone = 0.9) => {
    const cols = 12, rows = 8;
    for (let i = 0; i < m; i++) {
      const gx = Math.floor(rr() * (cols + 1)), gy = Math.floor(rr() * (rows + 1));
      const u = Math.pow(rr(), 3) * 3, a = rr() * Math.PI * 2;
      c.push(G.x + (gx / cols) * G.w + Math.cos(a) * u, G.y + (gy / rows) * G.h + Math.sin(a) * u, 0, tone, -1, 0);
    }
  };
  eng.register('m0', () => {
    const G = mGeo(), c = new S.Cloud(N), rr = r(61);
    for (let i = 0; i < N; i++) c.push(G.x + rr() * G.w, G.y + rr() * G.h, 0, 0.12 + rr() * 0.22, 0, 0);
    return S.fit(c, N, 61);
  }, { fixed: false });
  eng.register('ms', () => {
    const G = mGeo(), c = new S.Cloud(N), rr = r(62);
    lattice(G, c, Math.floor(N * 0.45), rr);
    for (const b of blocks(G)) S.rect(c, b.X, b.Y, b.Wd, b.Ht, Math.floor(N * 0.55 / 8), { hue: -1, tone: 0.85, r: rr, outline: true });
    return S.fit(c, N, 62);
  }, { fixed: false });
  eng.register('me', () => {
    const G = mGeo(), c = new S.Cloud(N), rr = r(63);
    [[0.3, 0.42, 0.2], [0.62, 0.55, 0.16], [0.48, 0.3, 0.12]].forEach(([fx, fy, s], k) => S.nucleus(c, G.x + fx * G.w, G.y + fy * G.h, s * G.w, Math.floor(N / 3) + (k === 0 ? N % 3 : 0), { hue: 1, tone: 0.75, r: rr }));
    return S.fit(c, N, 63);
  }, { fixed: false, flow: 55 });
  eng.register('mb', () => {
    const G = mGeo(), c = new S.Cloud(N), rr = r(64);
    lattice(G, c, Math.floor(N * 0.1), rr, 0.55);
    const B = blocks(G);
    const share = { bar: 0.04, img: 0.46, h: 0.08, txt: 0.07, btn: 0.05 };
    for (const b of B) {
      const m = Math.floor(N * share[b.k]);
      if (b.k === 'img' && samples.work) {
        // l'immagine: un progetto reale dello studio, tradotto in materia
        const s = samples.work;
        const sc = Math.max(b.Wd / s.aspect, b.Ht);
        const ww = sc * s.aspect, hh = sc;
        for (let i = 0; i < s.m && c.i < c.m; i++) {
          const x = b.X + (b.Wd - ww) / 2 + s.x[i] * ww, y = b.Y + (b.Ht - hh) / 2 + s.y[i] * hh;
          if (x >= b.X && x <= b.X + b.Wd && y >= b.Y && y <= b.Y + b.Ht) c.push(x, y, 0, 0.3 + 0.7 * s.tone[i], 0, 0);
        }
      } else if (b.k === 'txt') {
        // righe di testo: la materia diventa contenuto
        const lines = 5;
        for (let l = 0; l < lines; l++) S.line(c, b.X, b.Y + (l / lines) * b.Ht, b.X + b.Wd * (l === lines - 1 ? 0.6 : 1), b.Y + (l / lines) * b.Ht, Math.floor(m / lines), { tone: 0.7, r: rr, jitter: 2.2 });
      } else if (b.k === 'btn') S.pill(c, b.X, b.Y, b.Wd, b.Ht, m, { hue: 1, tone: 1, r: rr });
      else if (b.k === 'h') { S.rect(c, b.X, b.Y, b.Wd, b.Ht * 0.45, Math.floor(m * 0.6), { tone: 1, r: rr }); S.rect(c, b.X, b.Y + b.Ht * 0.62, b.Wd * 0.7, b.Ht * 0.3, Math.floor(m * 0.4), { tone: 0.8, r: rr }); }
      else S.rect(c, b.X, b.Y, b.Wd, b.Ht, m, { tone: 0.6, r: rr });
    }
    return S.fit(c, N, 64);
  }, { fixed: false });
  eng.methodLines = () => {
    const G = mGeo(), segs = [];
    for (let i = 0; i <= 12; i++) segs.push(G.x + (i / 12) * G.w, G.y, G.x + (i / 12) * G.w, G.y + G.h);
    for (let j = 0; j <= 8; j++) segs.push(G.x, G.y + (j / 8) * G.h, G.x + G.w, G.y + (j / 8) * G.h);
    for (const b of blocks(G)) segs.push(b.X, b.Y, b.X + b.Wd, b.Y + b.Ht); // diagonali dei blocchi: la costruzione
    return new Float32Array(segs);
  };

  // percorso (pinnato): attract → engage → remember → act
  const pathPin = $('.path__pin'), pathStage = $('.js-path-stage'), act = $('.js-path-act');
  const pGeo = () => { const R = rectIn(pathStage, pathPin); return { cx: R.x + R.w / 2, cy: R.y + R.h / 2, S: Math.min(R.w, R.h) }; };
  eng.register('a0', () => { const g = pGeo(), c = new S.Cloud(N); S.disc(c, g.cx, g.cy, g.S * 0.035, g.S * 0.035, N, { tone: 1, r: r(71), core: 0.8 }); return S.fit(c, N, 71); });
  eng.register('a1', () => {
    const g = pGeo(), c = new S.Cloud(N), rr = r(72);
    S.ring(c, g.cx, g.cy, g.S * 0.26, g.S * 0.26, 3, Math.floor(N * 0.7), { tone: 1, r: rr });
    S.ring(c, g.cx, g.cy, g.S * 0.4, g.S * 0.4, 30, Math.floor(N * 0.3), { tone: 0.35, r: rr });
    return S.fit(c, N, 72);
  });
  eng.register('a2', () => {
    const g = pGeo(), c = new S.Cloud(N), rr = r(73), R = g.S * 0.17;
    S.disc(c, g.cx - R * 1.18, g.cy, R, R, Math.floor(N / 2), { hue: -1, tone: 1, r: rr });
    S.disc(c, g.cx + R * 1.18, g.cy, R, R, N - Math.floor(N / 2), { hue: 1, tone: 1, r: rr });
    return S.fit(c, N, 73);
  });
  eng.register('a3', () => {
    const R = rectIn(act, pathPin), c = new S.Cloud(N), rr = r(74);
    // il simbolo diventa un pulsante: contorno preciso + due punti che restano come firma
    const x = R.x - R.w / 2, y = R.y - R.h / 2; // .path__act è centrato con translate(-50%,-50%)
    S.pill(c, x - 10, y - 10, R.w + 20, R.h + 20, Math.floor(N * 0.62), { tone: 1, r: rr });
    S.pill(c, x - 24, y - 24, R.w + 48, R.h + 48, Math.floor(N * 0.2), { tone: 0.35, r: rr });
    S.disc(c, x - 52, y + R.h / 2, 9, 9, Math.floor(N * 0.09), { hue: -1, tone: 1, r: rr });
    S.disc(c, x + R.w + 52, y + R.h / 2, 9, 9, N - Math.floor(N * 0.62) - Math.floor(N * 0.2) - Math.floor(N * 0.09), { hue: 1, tone: 1, r: rr });
    return S.fit(c, N, 74);
  });

  // STATE 07 — Final action: le due identità si avvicinano e diventano un solo pulsante (coordinate di pagina)
  const key = $('.key--one');
  const kGeo = () => { const R = pageRect(key); return { cx: R.x + R.w / 2, cy: R.y + R.h / 2, r: R.w / 2 }; };
  eng.register('f0', () => {
    const g = kGeo(), c = new S.Cloud(N), rr = r(81), d = Math.min(W() * 0.34, 520);
    S.nucleus(c, g.cx - d, g.cy, g.r * 0.55, Math.floor(N / 2), { hue: -1, tone: 0.9, r: rr });
    S.nucleus(c, g.cx + d, g.cy, g.r * 0.55, N - Math.floor(N / 2), { hue: 1, tone: 0.9, r: rr });
    return S.fit(c, N, 81);
  }, { fixed: false, flow: 18 });
  eng.register('f1', () => {
    const g = kGeo(), c = new S.Cloud(N), rr = r(82);
    // anello metà blu e metà rosso intorno al pulsante unico: le due metà dell'orbita
    for (let i = 0; i < N; i++) {
      const a = rr() * Math.PI * 2, w = (rr() - 0.5) * (i % 4 ? 2 : 10);
      const rx = g.r * 1.22 + w, ry = g.r * 0.7 + w * 0.6;
      const x = Math.cos(a) * rx;
      c.push(g.cx + x, g.cy + g.r * 0.1 + Math.sin(a) * ry, 0, i % 4 ? 0.9 : 0.35, x < 0 ? -1 : 1, 0);
    }
    return S.fit(c, N, 82);
  }, { fixed: false });
}

// durante il cancello il resto della pagina è inerte: né Tab né screen reader ci arrivano
function setGateInert(on) { ['#main', '.nav', '.foot', '.skip'].forEach((sel) => { const el = $(sel); if (el) el.inert = on; }); }

/* ------------------------------------------------------------------ */
/* 00 + 01 — Ingresso                                                  */
/* ------------------------------------------------------------------ */
const loadState = { done: 0, total: 0, pct: { v: 0 } };
function tracked(p) {
  loadState.total++;
  return p.then((v) => { loadState.done++; updatePct(); return v; }, (e) => { loadState.done++; updatePct(); throw e; });
}
function updatePct() {
  const target = Math.round((loadState.done / Math.max(1, loadState.total)) * 100);
  gsap.to(loadState.pct, { v: target, duration: reduced ? 0 : 0.35, ease: 'none', onUpdate: () => { const el = $('.js-pct'); if (el) el.textContent = String(Math.round(loadState.pct.v)).padStart(3, '0'); } });
}
const status = (t) => { const el = $('.js-status'); if (el) el.textContent = t; };

let introTl = null, choosing = false, gateDone = false;
function showChoose({ instant = false } = {}) {
  html.classList.remove('is-intro');
  html.classList.add('is-choose');
  const lines = $$('.choose__line > span');
  const m = $('.choose__micro'), picks = $$('.pick__label'), corners = $$('.choose__corner, .choose__direct');
  if (instant || reduced) { gsap.set([lines, m, picks, corners], { clearProps: 'all' }); }
  else {
    gsap.fromTo(lines, { yPercent: 105 }, { yPercent: 0, duration: D.section, ease: E.expo, stagger: 0.12 });
    gsap.fromTo([m, ...picks, ...corners], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: D.reveal, ease: E.expo, stagger: 0.06, delay: 0.25 });
  }
  if (eng) ['blue', 'red'].forEach((k) => { btn[k].wanted = true; gsap.to(btn[k], { show: 1, duration: instant || reduced ? 0 : 0.9, ease: E.out }); });
  // il fuoco va sul titolo, non su un pulsante: la scelta parte neutra (Tab porta a Precision)
  const ttl = $('#choose-title'); ttl.setAttribute('tabindex', '-1'); ttl.focus({ preventScroll: true });
}

function setupGateButtons() {
  $$('.js-pick').forEach((el) => {
    const m = el.dataset.pick, pick = el.closest('.pick');
    const on = () => {
      pick.classList.add('is-hover');
      if (!eng) return;
      btn[m].setHover(true);
      const r = el.getBoundingClientRect();
      gsap.to(eng.U.uAttract.value, { x: r.left + r.width / 2, y: r.top + r.height / 2, z: 1, duration: 0.6, ease: E.out });
      eng.camShift.set(m === 'blue' ? -0.22 : 0.22, -0.08);
      sound.humStart(m);
    };
    const off = () => {
      pick.classList.remove('is-hover');
      if (!eng) return;
      btn[m].setHover(false);
      gsap.to(eng.U.uAttract.value, { z: 0, duration: 0.8, ease: E.out });
      eng.camShift.set(0, 0);
      sound.humStop(m);
    };
    el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off);
    el.addEventListener('focus', on); el.addEventListener('blur', off);
    el.addEventListener('pointerdown', () => { if (eng) btn[m].press(); });
    el.addEventListener('click', () => choose(m, el));
  });
  $('.js-enter-direct').addEventListener('click', (e) => { e.preventDefault(); track('intro_skipped', { step: 'choose' }); closeGate({ quick: true }); });
  $('.js-skip-intro').addEventListener('click', () => skipIntro());
}

function skipIntro() {
  if (!html.classList.contains('is-intro')) return;
  track('intro_skipped', { step: 'intro', pct: Math.round(loadState.pct.v) });
  if (introTl) introTl.kill();
  gsap.set('.intro__word', { yPercent: 0, y: 0, opacity: 0 });
  $('.intro__dots').style.opacity = 0;
  if (eng) { eng.go('choice', { dur: 0.6 }); eng.alpha.v = 1; }
  showChoose({ instant: true });
}

async function runIntro(ready) {
  html.classList.add('is-intro');
  track('intro_started');
  status('Experience initializing');
  const returning = (() => { try { return localStorage.getItem('2b-visited') === '1'; } catch { return false; } })();
  try { localStorage.setItem('2b-visited', '1'); } catch { /* */ }

  const ok = await ready.engine;
  if (!html.classList.contains('is-intro')) return; // saltata nel frattempo
  if (!ok || reduced) {
    // fallback immediato: nessuna sequenza, la scelta è subito disponibile
    await ready.fonts;
    status('System ready');
    $('.intro__dots').style.opacity = 0;
    showChoose({ instant: true });
    return;
  }
  await ready.halves;
  if (!html.classList.contains('is-intro')) return;
  // i due punti diventano materia: le particelle nascono esattamente dove sono i punti
  eng.jump('origin');
  eng.alpha.v = 1;
  $('.intro__dots').style.opacity = 0;
  const g = grammar(mode);
  introTl = gsap.timeline();
  if (!returning) {
    introTl.call(() => eng.go('identity', { dur: 3.0, delay: eng.eyesDelay(), span: 0.75 }), null, 0.25)
      .call(() => status('Two minds connected'), null, 2.0)
      .fromTo('.intro__word', { yPercent: 105, y: 0 }, { yPercent: 0, duration: 1.1, ease: E.expo }, 2.2)
      .fromTo('.intro__word', { fontVariationSettings: "'wght' 120" }, { fontVariationSettings: "'wght' 560", duration: 1.4, ease: E.inOut }, 2.2);
  } else {
    introTl.fromTo('.intro__word', { yPercent: 105, y: 0, fontVariationSettings: "'wght' 560" }, { yPercent: 0, duration: 0.8, ease: E.expo }, 0.1);
  }
  await new Promise((res) => introTl.call(res, null, returning ? 0.6 : 3.6));
  await ready.all.catch(() => {});
  if (!html.classList.contains('is-intro')) return;
  status('System ready');
  sound.dissolve();
  // la materia si riorganizza nei due pulsanti
  const t2 = gsap.timeline();
  introTl = t2;
  t2.to('.intro__word', { yPercent: -105, duration: D.section, ease: E.inOut }, 0.5)
    .call(() => eng.go('discs', { dur: returning ? 1.1 : 1.5, delay: g.from === 'start' ? 'x' : 'radial' }), null, 0.4)
    .call(() => { eng.go('choice', { dur: 1.4, delay: 'radial', span: 0.5 }); showChoose(); track('intro_completed', { short: returning }); }, null, returning ? 1.3 : 1.8);
}

function choose(m, el) {
  if (choosing) return;
  choosing = true;
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  track('button_selected', { choice: m });
  setMode(m, { silent: true });
  sound.press(m); sound.humStop('blue'); sound.humStop('red');
  if (!eng) { closeGate({ from: { x: cx, y: cy }, color: m }); return; }
  btn[m].press();
  setTimeout(() => btn[m].release(), 150);
  eng.wave(cx, cy, 1.4);
  const other = m === 'blue' ? 'red' : 'blue';
  gsap.to(btn[other], { show: 0, duration: 0.5, ease: E.in });
  gsap.to(eng.U.uAttract.value, { z: 0, duration: 0.3 });
  // la camera entra nel pulsante scelto
  const wx = (cx - W() / 2) * eng.wpp, wy = -(cy - H() / 2) * eng.wpp;
  gsap.to(eng.cam, { z: 4.2, lx: wx, ly: wy, duration: D.camera, ease: E.inOut, delay: 0.12 });
  gsap.to(eng.camShift, { x: wx, y: wy, duration: D.camera, ease: E.inOut, delay: 0.12 });
  eng.go('enter-' + m, { dur: 0.9, delay: 'in', span: 0.4 });
  sound.open();
  setTimeout(() => closeGate({ from: { x: cx, y: cy }, color: m }), 520);
}

// chiusura del cancello: maschera lineare (Precision) o circolare (Instinct) dal punto premuto, poi la hero
function closeGate({ from = null, color = null, quick = false } = {}) {
  if (gateDone) return;
  gateDone = true;
  const wipe = $('.gate__wipe');
  const x = from ? from.x : W() / 2, y = from ? from.y : H() / 2;
  const enter = () => {
    html.classList.remove('is-gate', 'is-choose', 'is-intro');
    presence.gate = 0;
    try { sessionStorage.setItem('2b-entered', '1'); } catch { /* */ }
    window.scrollTo(0, 0);
    if (lenis) { lenis.start(); lenis.scrollTo(0, { immediate: true }); }
    if (eng) {
      ['blue', 'red'].forEach((k) => { btn[k].wanted = false; btn[k].show = 0; });
      eng.cam.z = 10; eng.cam.lx = 0; eng.cam.ly = 0; eng.camShift.set(0, 0);
    }
    ST.refresh();
    // il contenuto torna raggiungibile e il fuoco va al titolo della hero (non resta sul body)
    setGateInert(false);
    const h1 = $('.hero__title'); h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true });
    heroEntrance({ fromGate: !!from });
  };
  if (quick || reduced || !from) {
    gsap.to('.gate__curtain, .choose, .intro', { opacity: 0, duration: reduced ? 0 : D.exit, ease: E.out, onComplete: enter });
    if (eng) ['blue', 'red'].forEach((k) => gsap.to(btn[k], { show: 0, duration: D.exit }));
    return;
  }
  wipe.style.visibility = 'visible';
  const tl = gsap.timeline();
  if (color === 'blue') {
    // Precision: un rettangolo che si apre dal pulsante sugli assi, poi si ritira verso l'alto
    const r0 = `inset(${y - 30}px ${W() - x - 30}px ${H() - y - 30}px ${x - 30}px)`;
    tl.fromTo(wipe, { clipPath: r0 }, { clipPath: `inset(${y - 30}px 0px ${H() - y - 30}px 0px)`, duration: 0.42, ease: E.inOut })
      .to(wipe, { clipPath: 'inset(0px 0px 0px 0px)', duration: 0.42, ease: E.inOut })
      .call(enter)
      .to(wipe, { clipPath: 'inset(0px 0px 100% 0px)', duration: D.section, ease: E.inOut, delay: 0.1 });
  } else {
    // Instinct: un'iride che si espande dal punto premuto, poi si apre dal centro
    const R = Math.hypot(Math.max(x, W() - x), Math.max(y, H() - y));
    tl.fromTo(wipe, { clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)`, duration: 0.85, ease: E.inOut })
      .call(enter)
      .set(wipe, { WebkitMaskImage: 'none' })
      .fromTo(wipe, { clipPath: `circle(${Math.hypot(W(), H())}px at 50% 50%)` }, { clipPath: 'circle(0px at 50% 50%)', duration: D.section + 0.1, ease: E.inOut, delay: 0.08 });
  }
  tl.set(wipe, { visibility: 'hidden', clearProps: 'clipPath' });
}

/* ------------------------------------------------------------------ */
/* 02 — Hero                                                           */
/* ------------------------------------------------------------------ */
let heroIn = false, heroP = 0;
function heroEntrance({ fromGate = false } = {}) {
  heroIn = true;
  const g = grammar(mode);
  const imgs = $$('.js-portrait img');
  const l1 = $('.hero__l--1 > span'), l2 = $('.hero__l--2 > span');
  if (reduced) { gsap.set(imgs, { opacity: 1 }); if (eng) eng.U.uReveal.value = 1; return; }
  const tl = gsap.timeline({ delay: fromGate ? 0.35 : 0.1 });
  if (eng && samples.massimo) {
    gsap.set(imgs, { opacity: 0 });
    eng.U.uReveal.value = 0;
    if (fromGate) eng.go('hero', { dur: g.morph, delay: mode === 'red' ? 'radial' : 'y', span: 0.6 });
    else { eng.jump('hero'); }
    owner = 'hero';
    presence.hero = 1;
    tl.to(imgs, { opacity: 1, duration: 1.0, ease: E.out, stagger: 0.12 }, fromGate ? g.morph * 0.75 : 0.2)
      .to(eng.U.uReveal, { value: 1, duration: 0.9, ease: E.inOut }, fromGate ? g.morph * 0.95 : 0.5);
  } else {
    tl.fromTo(imgs, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: D.section, ease: E.expo, stagger: 0.1 }, 0);
  }
  // titolo: Precision a righe, Instinct a caratteri
  if (g.reveal === 'chars') {
    const chars = [...splitChars(l1), ...splitChars(l2)];
    tl.fromTo(chars, { yPercent: 110, rotate: 8 }, { yPercent: 0, rotate: 0, duration: D.section, ease: E.expo, stagger: { each: 0.022, from: 'random' } }, 0.1);
  } else {
    tl.fromTo([l1, l2], { yPercent: 110 }, { yPercent: 0, duration: D.section, ease: E.expo, stagger: 0.14 }, 0.1);
  }
  tl.fromTo('.hero__meta, .hero__foot, .hero__hint, .hero__p figcaption', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: D.reveal, ease: E.expo, stagger: 0.07 }, 0.5);
}

function setupHero() {
  const m = $('.hero__p--m'), gg = $('.hero__p--g'), l1 = $('.hero__l--1'), l2 = $('.hero__l--2');
  const imgs = $$('.js-portrait img');
  const sep = () => (isMobile() ? W() * 0.18 : W() * 0.24);
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true,
    onUpdate: (s) => {
      heroP = s.progress;
      if (!eng) return;
      // dalla fotografia alla materia: la foto si ritira, l'incisione di particelle resta
      if (heroIn && owner === 'hero') eng.U.uReveal.value = 1 - sstep(0.06, 0.36, heroP);
      present('hero', heroIn ? 1 - sstep(0.72, 0.98, heroP) : 0);
    } } });
  tl.to(m, { x: () => -sep(), ease: 'none' }, 0)
    .to(gg, { x: () => sep(), ease: 'none' }, 0)
    .to(imgs, { opacity: 0, ease: 'none', duration: 0.3 }, 0.08)
    .to(l1, { scale: 1.08, yPercent: 40, ease: 'none' }, 0)
    .to(l2, { x: () => (isMobile() ? 0 : (W() - l2.offsetWidth) / 2 - l2.offsetLeft), yPercent: -60, ease: 'none' }, 0)
    .to('.hero__foot, .hero__meta, .hero__hint', { opacity: 0, ease: 'none', duration: 0.25 }, 0);
  claims.hero = () => { if (eng && samples.massimo) { eng.jump('hero'); eng.U.uRepel.value = 1; } };
  // le particelle seguono la separazione dei ritratti; la foto si apre dove passa il cursore
  if (eng) {
    eng.onTick = (dt) => {
      // separazione, dispersione e rivelazione appartengono alla hero: altrove valgono zero
      const isH = owner === 'hero';
      eng.U.uShiftL.value.set(isH ? gsap.getProperty(m, 'x') : 0, 0);
      eng.U.uShiftR.value.set(isH ? gsap.getProperty(gg, 'x') : 0, 0);
      eng.U.uDisperse.value = isH ? sstep(0.5, 1, heroP) : 0;
      if (!isH && heroIn) eng.U.uReveal.value = 0;
      tickPresence(dt);
      tickHeroMask();
      tickPath();
    };
  }
}
function tickHeroMask() {
  if (!eng || !heroIn) return;
  const p = eng.ptr;
  const R = (isMobile() ? 90 : 130) * p.act;
  eng.U.uMouse.value.z = isMobile() ? 90 : 130;
  if (presence.hero < 0.01) return;
  $$('.js-portrait img').forEach((img) => {
    const b = img.getBoundingClientRect();
    img.style.setProperty('--hx', `${p.sx - b.left}px`);
    img.style.setProperty('--hy', `${p.sy - b.top}px`);
    img.style.setProperty('--hr', `${R}px`);
  });
}
// trasparenza della materia: la somma delle presenze, con un inseguimento morbido
function tickPresence(dt) {
  const target = Math.min(1, Math.max(...Object.values(presence)));
  eng.alpha.v += (target - eng.alpha.v) * (1 - Math.exp(-dt * 7));
  if (target < 0.002 && eng.alpha.v < 0.004) eng.alpha.v = 0;
}

/* ------------------------------------------------------------------ */
/* 03 — Manifesto                                                      */
/* ------------------------------------------------------------------ */
function setupManifesto() {
  const l = $$('.mf-line > span');
  if (reduced) return;
  const mob = isMobile();
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.manifesto', start: 'top top', end: mob ? '+=120%' : '+=170%', scrub: 0.6, pin: '.manifesto__pin' } });
  tl.fromTo(l[0], { yPercent: 110 }, { yPercent: 0, ease: E.expo, duration: 0.2 }, 0)
    .fromTo(l[1], { yPercent: 110 }, { yPercent: 0, ease: E.expo, duration: 0.2 }, 0.16)
    .fromTo(l[2], { yPercent: 110 }, { yPercent: 0, ease: E.expo, duration: 0.24 }, 0.36)
    .fromTo('.mf-line--3', { scale: 0.72 }, { scale: 1, ease: E.inOut, duration: 0.34 }, 0.5)
    .to([l[0], l[1]], { color: '#767676', ease: 'none', duration: 0.3 }, 0.55)
    .to({}, { duration: 0.12 });
  gsap.fromTo('.manifesto__p', { opacity: 0, y: 30 }, { opacity: 1, y: 0, ease: E.expo, duration: D.section, scrollTrigger: { trigger: '.manifesto__after', start: 'top 85%', toggleActions: 'play none none reverse' } });
}

/* ------------------------------------------------------------------ */
/* 04 — Esperienze                                                     */
/* ------------------------------------------------------------------ */
function setupWork() {
  const list = $('.js-index');
  const media = $('.js-feat-media'), img = $('.js-feat-img'), vid = $('.js-feat-vid'), fxBox = $('.feat__fx');
  const feat = $('.feat'), idx = $('.index');
  let cur = 0, busy = false, inView = false;
  $('.js-feat-total').textContent = String(PROJECTS.length).padStart(2, '0');
  const bar = document.createElement('i'); bar.className = 'feat__bar'; media.appendChild(bar);

  // indice editoriale
  if (!list.children.length) {
    list.innerHTML = PROJECTS.map((p, i) => `
      <li class="index__row" style="--pc:${p.ink}" data-i="${i}">
        <button class="index__a" type="button" aria-label="${p.name}: ${p.sector}. Mostra in primo piano">
          <span class="index__n mono">${String(i + 1).padStart(2, '0')}</span>
          <span class="index__name">${p.name}</span>
          <span class="index__sec">${p.sector}</span>
          <span class="index__kind mono">${p.kind}</span>
          <img class="index__thumb" src="media/work/${p.id}.webp" alt="" width="64" height="40" loading="lazy" decoding="async">
          <span class="index__go" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M2 8h12M9 3l5 5-5 5"/></svg></span>
        </button>
        <a class="index__open mono" href="${p.url}" target="_blank" rel="noopener" data-demo="${p.id}">Demo ↗<span class="sr-only"> di ${p.name}, si apre in una nuova scheda</span></a>
      </li>`).join('');
  }

  const fill = (p, i) => {
    $('.js-feat-n').textContent = String(i + 1).padStart(2, '0');
    const nm = $('.js-feat-name'); nm.textContent = p.name; delete nm.dataset.split;
    $('.js-feat-sector').textContent = p.sector;
    $('.js-feat-type').textContent = p.type;
    $('.js-feat-kind').textContent = p.kind;
    $('.js-feat-concept').textContent = p.concept;
    const demo = $('.js-demo'); demo.href = p.url; demo.dataset.demo = p.id;
    demo.querySelector('.cta__t').textContent = 'Apri la demo';
    demo.setAttribute('aria-label', `Apri la demo di ${p.name} in una nuova scheda`);
    $('.js-feat-url').textContent = host(p.url);
    img.alt = `Anteprima del sito ${p.name}`;
    media.style.setProperty('--pc', p.color);
  };
  const playVideo = () => {
    const p = PROJECTS[cur];
    vid.classList.remove('is-on');
    if (!p.video || !inView || reduced) { vid.pause(); return; }
    const src = `media/video/${p.video}.mp4`;
    if (!vid.src.endsWith(src)) { vid.src = src; vid.preload = 'auto'; }
    vid.play().then(() => vid.classList.add('is-on')).catch(() => {});
  };
  new IntersectionObserver((es) => { inView = es[0].isIntersecting; if (inView) { playVideo(); } else vid.pause(); }, { threshold: 0.35 }).observe(media);

  // transizioni dedicate, derivate dal concept di ogni progetto
  const FX = {
    fold: (L) => gsap.timeline().fromTo(L, { rotateX: -92, transformOrigin: '50% 0%', filter: 'brightness(.4)' }, { rotateX: 0, filter: 'brightness(1)', duration: D.project + 0.2, ease: E.expo }),
    chroma: (L, p) => {
      const band = document.createElement('div'); band.style.cssText = `position:absolute;inset:0;background:${p.color};transform-origin:left;z-index:3`;
      L.parentNode.appendChild(band);
      return gsap.timeline({ onComplete: () => band.remove() })
        .fromTo(band, { scaleX: 0 }, { scaleX: 1, duration: 0.42, ease: E.inOut })
        .set(L, { opacity: 1 })
        .to(band, { scaleX: 0, transformOrigin: 'right', duration: 0.5, ease: E.inOut });
    },
    kinetic: (L) => gsap.timeline().fromTo(L, { xPercent: 22, skewX: -10, opacity: 0 }, { xPercent: -2, skewX: 2, opacity: 1, duration: 0.32, ease: 'power4.in' }).to(L, { xPercent: 0, skewX: 0, duration: 0.5, ease: E.expo }),
    modular: (L, p) => {
      L.style.opacity = 0;
      const tiles = [];
      for (let k = 0; k < 9; k++) {
        const t = document.createElement('div'); t.className = 'feat__tile';
        const cx = k % 3, cy = Math.floor(k / 3);
        t.style.cssText = `left:${cx * 33.333}%;top:${cy * 33.333}%;width:33.4%;height:33.4%;background-image:url(media/work/${p.id}.webp);background-position:${cx * 50}% ${cy * 50}%;z-index:3`;
        L.parentNode.appendChild(t); tiles.push(t);
      }
      return gsap.timeline({ onComplete: () => { L.style.opacity = 1; tiles.forEach((t) => t.remove()); } })
        .fromTo(tiles, { scale: 0.4, opacity: 0, rotate: (i) => [90, 0, -90][i % 3] }, { scale: 1, opacity: 1, rotate: 0, duration: 0.6, ease: E.expo, stagger: { each: 0.05, grid: [3, 3], from: 'center' } });
    },
    frost: (L) => gsap.timeline().fromTo(L, { scale: 1.12, opacity: 0, filter: 'brightness(2.2) saturate(0)' }, { scale: 1, opacity: 1, filter: 'brightness(1) saturate(1)', duration: D.project + 0.3, ease: E.expo }),
    bang: (L) => gsap.timeline().fromTo(L, { clipPath: 'circle(0% at 50% 50%)', scale: 1.3 }, { clipPath: 'circle(75% at 50% 50%)', scale: 1, duration: D.project + 0.1, ease: E.expo }),
    stage: (L) => gsap.timeline().fromTo(L, { clipPath: 'ellipse(10% 0% at 50% 0%)', filter: 'brightness(.3)' }, { clipPath: 'ellipse(120% 140% at 50% 0%)', filter: 'brightness(1)', duration: D.project + 0.2, ease: E.inOut }),
    cut: (L) => gsap.timeline().fromTo(L, { clipPath: 'inset(50% 0% 50% 0%)', scale: 1.15 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: D.project, ease: E.expo }),
    vinyl: (L) => gsap.timeline().fromTo(L, { clipPath: 'circle(0% at 50% 50%)', rotate: -24, scale: 1.2 }, { clipPath: 'circle(80% at 50% 50%)', rotate: 0, scale: 1, duration: D.project + 0.2, ease: E.expo }),
    film: (L) => gsap.timeline().fromTo(L, { yPercent: 100, filter: 'sepia(1) contrast(1.2)' }, { yPercent: 0, duration: 0.6, ease: E.inOut }).to(L, { filter: 'sepia(0) contrast(1)', duration: 0.6, ease: E.out }, '>-0.1'),
  };

  const show = (i, { dir = 1, instant = false, silent = false } = {}) => {
    if (busy && !instant) return;
    i = (i + PROJECTS.length) % PROJECTS.length;
    const p = PROJECTS[i];
    cur = i;
    fill(p, i);
    if (!silent) { track('experience_viewed', { project: p.id }); sound.stretch(i); }
    if (instant || reduced) { img.src = `media/work/${p.id}.webp`; playVideo(); return; }
    busy = true;
    vid.classList.remove('is-on'); vid.pause();
    const L = new Image(); L.className = 'feat__layer'; L.alt = ''; L.decoding = 'async'; L.src = `media/work/${p.id}.webp`;
    L.style.zIndex = 2;
    fxBox.appendChild(L);
    const go = () => {
      const tl = FX[p.fx](L, p);
      gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: D.project, ease: E.expo });
      const nm = $('.js-feat-name');
      const ch = splitChars(nm);
      gsap.fromTo(ch, { yPercent: dir > 0 ? 100 : -100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: D.reveal, ease: E.expo, stagger: 0.025 });
      gsap.fromTo('.feat__meta dd, .feat__concept', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: D.reveal, ease: E.expo, stagger: 0.05 });
      tl.eventCallback('onComplete', () => { img.src = L.src; L.remove(); busy = false; playVideo(); });
    };
    if (L.complete) go(); else { L.onload = go; L.onerror = () => { busy = false; L.remove(); }; }
  };
  show(0, { instant: true, silent: true });
  $('.js-next').addEventListener('click', () => show(cur + 1, { dir: 1 }));
  $('.js-prev').addEventListener('click', () => show(cur - 1, { dir: -1 }));
  feat.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1, { dir: -1 }); });
  // trascinamento orizzontale (touch): facoltativo, lo scroll verticale resta libero
  let sx = 0, sy = 0, dragging = false;
  media.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; dragging = true; });
  media.addEventListener('pointerup', (e) => {
    if (!dragging) return; dragging = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) show(cur + (dx < 0 ? 1 : -1), { dir: dx < 0 ? 1 : -1 });
    else if (Math.abs(dx) < 6 && Math.abs(dy) < 6) { const p = PROJECTS[cur]; track('demo_opened', { project: p.id, via: 'media' }); window.open(p.url, '_blank', 'noopener'); }
  });
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-demo]'); if (a) { track('demo_opened', { project: a.dataset.demo }); sound.open(); } });

  // viste: Featured / Index
  const setView = (v) => {
    $$('.js-view').forEach((b) => { const on = b.dataset.view === v; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
    feat.hidden = v !== 'featured'; idx.hidden = v !== 'index';
    if (v === 'index' && !reduced) gsap.fromTo('.index__row', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: D.reveal, ease: E.expo, stagger: 0.035 });
    if (v === 'featured') playVideo(); else vid.pause();
    ST.refresh();
  };
  idx.hidden = true;
  $$('.js-view').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

  // anteprima che segue il cursore (desktop) e shared element verso il riquadro grande
  const peek = $('.index__peek');
  const peekImg = new Image(); peekImg.alt = ''; peekImg.decoding = 'async'; // entra nel DOM solo con una sorgente
  let px = 0, py = 0, tx = 0, ty = 0, peekOn = false;
  if (fine) {
    list.addEventListener('pointermove', (e) => { tx = e.clientX + 24; ty = e.clientY - 110; });
    list.addEventListener('pointerover', (e) => {
      const row = e.target.closest('.index__row'); if (!row) return;
      const p = PROJECTS[+row.dataset.i];
      if (!peekImg.src.endsWith(`${p.id}.webp`)) peekImg.src = `media/work/${p.id}.webp`;
      if (!peekImg.isConnected) peek.appendChild(peekImg);
      if (!peekOn) { px = tx; py = ty; }
      peekOn = true; gsap.to(peek, { opacity: 1, duration: D.micro });
    });
    list.addEventListener('pointerleave', () => { peekOn = false; gsap.to(peek, { opacity: 0, duration: D.micro }); });
    gsap.ticker.add(() => { if (!peekOn) return; px += (tx - px) * 0.18; py += (ty - py) * 0.18; peek.style.transform = `translate3d(${px}px, ${py}px, 0) rotate(${(tx - px) * 0.02}deg)`; });
  }
  list.addEventListener('click', (e) => {
    const b = e.target.closest('.index__a'); if (!b) return;
    const i = +b.closest('.index__row').dataset.i, p = PROJECTS[i];
    const src = peekOn ? peek : b.querySelector('.index__thumb').offsetParent ? b.querySelector('.index__thumb') : b.querySelector('.index__name');
    const r0 = src.getBoundingClientRect();
    peekOn = false; gsap.set(peek, { opacity: 0 });
    setView('featured');
    show(i, { instant: true });
    if (reduced) { media.scrollIntoView(); return; }
    scrollToEl(media, { offset: -110, immediate: true });
    requestAnimationFrame(() => {
      const r1 = media.getBoundingClientRect();
      const clone = new Image(); clone.src = `media/work/${p.id}.webp`; clone.alt = '';
      clone.style.cssText = `position:fixed;z-index:60;left:${r0.left}px;top:${r0.top}px;width:${r0.width}px;height:${r0.height}px;object-fit:cover;pointer-events:none`;
      document.body.appendChild(clone);
      img.style.opacity = 0;
      gsap.to(clone, { left: r1.left, top: r1.top, width: r1.width, height: r1.height, duration: D.project, ease: E.expo, onComplete: () => { img.style.opacity = 1; clone.remove(); } });
      const ch = splitChars($('.js-feat-name'));
      gsap.fromTo(ch, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: D.reveal, ease: E.expo, stagger: 0.025, delay: 0.2 });
    });
  });

  // titolo: "Entra." emerge da una maschera centrale
  if (!reduced) gsap.fromTo('.work__title .serif', { clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0% 0 0%)', duration: D.section, ease: E.expo, scrollTrigger: { trigger: '.work__title', start: 'top 80%', toggleActions: 'play none none reverse' } });
}

/* ------------------------------------------------------------------ */
/* 05 — Territori                                                      */
/* ------------------------------------------------------------------ */
function setupTerritories() {
  const items = $$('.terr__item'), tabs = $$('.js-terr-tab');
  const holds = [0.08, 0.36, 0.62, 0.91];
  // finestre di morph: tra una tappa e la successiva
  const win = [[0.16, 0.3], [0.42, 0.56], [0.68, 0.82]];
  let active = -1;
  const setActive = (i) => {
    if (i === active) return;
    const prev = active; active = i;
    tabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    items.forEach((it, k) => it.classList.toggle('is-on', k === i));
    if (prev >= 0) gsap.to(items[prev], { opacity: 0, duration: D.exit, ease: E.in });
    const it = items[i];
    if (reduced) { gsap.set(it, { opacity: 1 }); return; }
    // ogni territorio entra con una firma propria
    const h = it.querySelector('h3');
    gsap.set(it, { opacity: 1 });
    if (i === 0) gsap.fromTo(it.children, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: D.reveal, ease: E.expo, stagger: 0.06 });
    if (i === 1) gsap.fromTo(splitChars(h), { opacity: 0, scaleY: 0.2, transformOrigin: '50% 100%' }, { opacity: 1, scaleY: 1, duration: D.reveal, ease: E.expo, stagger: 0.02 });
    if (i === 2) gsap.fromTo(it, { clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0% 0 0%)', duration: D.section, ease: E.inOut });
    if (i === 3) gsap.fromTo(splitChars(h), { opacity: 0, y: () => (Math.random() - 0.5) * 60 }, { opacity: 1, y: 0, duration: D.reveal, ease: E.expo, stagger: { each: 0.015, from: 'random' } });
    if (i !== 2) gsap.fromTo(it.querySelectorAll('p'), { opacity: 0 }, { opacity: 1, duration: D.reveal, delay: 0.15 });
  };
  const names = ['p0', 'p1', 'p2', 'p3'];
  const st = ST.create({
    trigger: '.terr', start: 'top top', end: () => `+=${isMobile() ? 240 : 320}%`, pin: '.terr__pin', scrub: true, invalidateOnRefresh: true,
    onUpdate: (s) => {
      const p = s.progress;
      setActive(p < 0.23 ? 0 : p < 0.49 ? 1 : p < 0.75 ? 2 : 3);
      if (!eng) return;
      present('terr', s.isActive ? Math.min(sstep(0, 0.04, p), 1 - sstep(0.96, 1, p)) : 0);
      if (owner !== 'terr') return;
      let k = 0, t = 0;
      if (p < win[0][0]) { k = 0; t = 0; }
      else if (p >= win[2][1]) { k = 2; t = 1; }
      else {
        for (let j = 0; j < 3; j++) {
          if (p < win[j][0]) { k = j - 1; t = 1; break; }
          if (p <= win[j][1]) { k = j; t = (p - win[j][0]) / (win[j][1] - win[j][0]); break; }
          k = j; t = 1;
        }
      }
      eng.scrub(names[k], names[k + 1], t);
    },
    onToggle: (s) => { if (!s.isActive && eng) present('terr', 0); },
  });
  claims.terr = () => { eng.scrub('p0', 'p1', 0); };
  setActive(0);
  tabs.forEach((t, i) => t.addEventListener('click', () => {
    track('territory_selected', { territory: ['product', 'brand', 'cultural', 'digital'][i] });
    const y = st.start + (st.end - st.start) * holds[i];
    if (lenis) lenis.scrollTo(y, { duration: reduced ? 0 : 1.2 }); else window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  }));
}

/* ------------------------------------------------------------------ */
/* 06 — Metodo                                                         */
/* ------------------------------------------------------------------ */
const methodState = { strategy: false, execution: false };
function setupMethod() {
  const keys = $$('.js-method'), out = $('.js-method-state');
  const msg = () => {
    const { strategy: s, execution: e } = methodState;
    if (s && e) return 'Strategy + Execution: la struttura diventa una composizione completa.';
    if (s) return 'Strategy: punti, connessioni e coordinate. Manca la materia.';
    if (e) return 'Execution: materia e movimento. Manca una direzione.';
    return 'Premi i due pulsanti, uno alla volta o insieme.';
  };
  const stateName = () => (methodState.strategy && methodState.execution ? 'mb' : methodState.strategy ? 'ms' : methodState.execution ? 'me' : 'm0');
  const apply = () => {
    out.textContent = msg();
    if (!eng) return;
    const g = grammar(mode);
    eng.go(stateName(), { dur: g.morph * 0.9, delay: methodState.strategy && !methodState.execution ? 'x' : 'radial' });
    const showLines = methodState.strategy;
    if (showLines) { eng.setLines(eng.methodLines()); gsap.fromTo(eng.lineDraw, { v: 0 }, { v: 1, duration: 1.2, ease: E.inOut }); }
    gsap.to(eng.lineAlpha, { v: showLines ? (methodState.execution ? 0.12 : 0.32) : 0, duration: D.section, ease: E.inOut });
  };
  keys.forEach((k) => {
    const name = k.dataset.k;
    const press = () => {
      const on = !methodState[name];
      methodState[name] = on;
      k.setAttribute('aria-pressed', String(on));
      if (on) track(name === 'strategy' ? 'strategy_activated' : 'execution_activated');
      sound.chime(name === 'strategy' ? 'blue' : 'red', on);
      if (methodState.strategy && methodState.execution) sound.merge();
      const b = btn[name === 'strategy' ? 'mBlue' : 'mRed'];
      if (b) { b.press(); setTimeout(() => { b.latch(on); b.release(); }, 130); }
      k.classList.add('is-pressed'); setTimeout(() => k.classList.remove('is-pressed'), 160);
      const r = k.getBoundingClientRect();
      if (eng) eng.wave(r.left + r.width / 2, r.top + r.height / 2, 0.6);
      apply();
    };
    k.addEventListener('click', press);
    k.addEventListener('pointerenter', () => { const b = btn[name === 'strategy' ? 'mBlue' : 'mRed']; b && b.setHover(true); });
    k.addEventListener('pointerleave', () => { const b = btn[name === 'strategy' ? 'mBlue' : 'mRed']; b && b.setHover(false); });
  });
  // coordinate del puntatore sul piano di lavoro
  const stage = $('.js-method-stage'), coords = $('.js-coords');
  stage.parentElement.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    const x = Math.round(clamp01((e.clientX - r.left) / r.width) * 1200), y = Math.round(clamp01((e.clientY - r.top) / r.height) * 800);
    coords.textContent = `x ${String(x).padStart(4, '0')} · y ${String(y).padStart(3, '0')}`;
  });
  ST.create({ trigger: '.method__board', start: 'top 85%', end: 'bottom 15%',
    onToggle: (s) => {
      if (eng) { present('method', s.isActive ? 1 : 0); ['mBlue', 'mRed'].forEach((k) => { if (btn[k]) { btn[k].wanted = s.isActive; gsap.to(btn[k], { show: s.isActive ? 1 : 0, duration: D.section, ease: E.out }); } }); }
    } });
  claims.method = () => {
    eng.jump(stateName());
    if (methodState.strategy) { eng.setLines(eng.methodLines()); eng.lineDraw.v = 1; }
  };
  // titolo: la seconda riga arriva dal lato opposto (due direzioni che diventano una)
  if (!reduced) gsap.fromTo('.method__title span', { xPercent: 30, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.method__title', start: 'top 90%', end: 'top 45%', scrub: true } });
}

/* ------------------------------------------------------------------ */
/* 07 — Percorso                                                       */
/* ------------------------------------------------------------------ */
let pathProg = 0;
function setupPath() {
  const steps = $$('.path__step'), act = $('.js-path-act'), rail = $('.js-path-rail');
  const names = ['a0', 'a1', 'a2', 'a3'];
  const win = [[0.14, 0.28], [0.4, 0.54], [0.66, 0.8]];
  let active = -1;
  ST.create({
    trigger: '.path', start: 'top top', end: () => `+=${isMobile() ? 220 : 280}%`, pin: '.path__pin', scrub: true, invalidateOnRefresh: true,
    onUpdate: (s) => {
      const p = s.progress; pathProg = p;
      const i = p < 0.21 ? 0 : p < 0.47 ? 1 : p < 0.73 ? 2 : 3;
      if (i !== active) {
        active = i;
        steps.forEach((st, k) => st.classList.toggle('is-on', k <= i));
        sound.note(i, 0.035, 0, mode);
      }
      // ACT: il simbolo diventa un'interazione concreta (il pulsante appare quando la materia lo disegna)
      const a = sstep(0.8, 0.88, p);
      act.style.opacity = a; act.style.visibility = a > 0.05 ? 'visible' : 'hidden';
      gsap.set(rail, { scaleY: p });
      if (!eng) { act.style.opacity = i === 3 ? 1 : 0; act.style.visibility = i === 3 ? 'visible' : 'hidden'; return; }
      present('path', s.isActive ? Math.min(sstep(0, 0.04, p), 1 - sstep(0.97, 1, p)) : 0);
      if (owner !== 'path') return;
      let k = 0, t = 0;
      if (p >= win[2][1]) { k = 2; t = 1; }
      else for (let j = 0; j < 3; j++) { if (p < win[j][0]) { k = Math.max(0, j - 1); t = j === 0 ? 0 : 1; break; } if (p <= win[j][1]) { k = j; t = (p - win[j][0]) / (win[j][1] - win[j][0]); break; } }
      eng.scrub(names[k], names[k + 1], t);
    },
    onToggle: (s) => { if (!s.isActive && eng) present('path', 0); },
  });
  claims.path = () => { eng.scrub('a0', 'a1', 0); };
  act.addEventListener('focus', () => { act.style.opacity = 1; act.style.visibility = 'visible'; });
  // esiti: si accendono uno dopo l'altro
  const outs = $$('.path__outcomes span');
  ST.create({ trigger: '.path__outcomes', start: 'top 80%', end: 'bottom 40%', scrub: true, onUpdate: (s) => outs.forEach((o, k) => o.classList.toggle('is-on', s.progress * outs.length > k)) });
}
// ENGAGE: l'anello segue il puntatore (sul touch orbita da solo)
function tickPath() {
  if (!eng || owner !== 'path' || presence.path < 0.01) { if (eng) eng.U.uFollow.value.set(0, 0); return; }
  const w = sstep(0.24, 0.32, pathProg) * (1 - sstep(0.4, 0.48, pathProg));
  const st = $('.js-path-stage').getBoundingClientRect();
  const cx = st.left + st.width / 2, cy = st.top + st.height / 2;
  let dx, dy;
  if (fine && eng.ptr.has) { dx = (eng.ptr.sx - cx) * 0.28; dy = (eng.ptr.sy - cy) * 0.28; }
  else { dx = Math.sin(eng.time * 0.9) * 26; dy = Math.cos(eng.time * 0.7) * 18; }
  eng.U.uFollow.value.set(dx * w, dy * w);
}

/* ------------------------------------------------------------------ */
/* 08 — Fondamenta: prove misurate su questa pagina                    */
/* ------------------------------------------------------------------ */
function setupBase() {
  const set = (sel, v) => { const el = $(sel); if (el) el.textContent = v; };
  try {
    new PerformanceObserver((l) => { const e = l.getEntries().at(-1); if (e) set('.js-m-lcp', `${(e.startTime / 1000).toFixed(2)} s`); }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch { set('.js-m-lcp', 'non misurabile in questo browser'); }
  let cls = 0;
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) cls += e.value; set('.js-m-cls', cls.toFixed(3)); }).observe({ type: 'layout-shift', buffered: true });
    set('.js-m-cls', '0.000');
  } catch { set('.js-m-cls', 'n/d'); }
  set('.js-m-rm', reduced ? 'attivo, animazioni ridotte' : 'non richiesto dal sistema');
  const vp = () => set('.js-m-vp', `${W()} × ${H()} px · ${W() < 760 ? 'mobile' : W() < 1100 ? 'tablet' : 'desktop'}${eng ? ` · WebGL livello ${eng.tier}, ${eng.N.toLocaleString('it-IT')} particelle` : ' · senza WebGL'}`);
  vp(); window.addEventListener('resize', vp);
  window.__2bVp = vp;
  const ld = $$('script[type="application/ld+json"]').flatMap((s) => { try { const j = JSON.parse(s.textContent); return (j['@graph'] || [j]).map((x) => x['@type']); } catch { return []; } });
  set('.js-m-ld', ld.join(', ') || 'nessuno');
  const ev = $('.js-m-ev');
  onTrack((e, n) => { ev.textContent = String(n); });
  ev.textContent = String(events().length);
  // le righe si tracciano come su un foglio tecnico
  if (!reduced) $$('.base__list li').forEach((li) => gsap.fromTo(li, { '--rule': 0 }, { '--rule': 1, ease: 'none', scrollTrigger: { trigger: li, start: 'top 92%', end: 'top 62%', scrub: true } }));
}

/* ------------------------------------------------------------------ */
/* 09 — Collaborazioni                                                 */
/* ------------------------------------------------------------------ */
function setupCollab() {
  $$('.js-door').forEach((d) => d.addEventListener('click', (e) => {
    e.preventDefault();
    const prof = d.dataset.profile;
    track('collaboration_selected', { profile: prof });
    d.classList.add('is-pressed'); setTimeout(() => d.classList.remove('is-pressed'), 220);
    sound.press(prof === 'brand' ? 'blue' : 'red');
    const radio = $(`.contact input[name="profilo"][value="${prof}"]`);
    if (radio) radio.checked = true;
    $('.contact__title').textContent = prof === 'brand' ? 'Raccontaci il tuo progetto' : 'Raccontaci di che partner hai bisogno';
    goContact(prof === 'brand' ? 'door-brand' : 'door-agency');
  }));
  if (!reduced) {
    gsap.fromTo('.door--brand .door__face', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: D.section, ease: E.expo, scrollTrigger: { trigger: '.doors', start: 'top 80%', toggleActions: 'play none none reverse' } });
    gsap.fromTo('.door--agency .door__face', { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: D.section, ease: E.expo, delay: 0.12, scrollTrigger: { trigger: '.doors', start: 'top 80%', toggleActions: 'play none none reverse' } });
  }
}

/* ------------------------------------------------------------------ */
/* 10 — Finale e contatto                                              */
/* ------------------------------------------------------------------ */
let contactStarted = false;
function goContact(via) {
  if (!contactStarted) { contactStarted = true; track('contact_started', { via }); }
  const form = $('#contact-form');
  scrollToEl(form, { offset: -90, onComplete: () => form.querySelector('#f-nome').focus({ preventScroll: true }) });
  if (!lenis) setTimeout(() => form.querySelector('#f-nome').focus({ preventScroll: true }), reduced ? 0 : 700);
}
function setupEnd() {
  $$('.js-start').forEach((el) => el.addEventListener('click', (e) => {
    e.preventDefault();
    sound.press('blue'); sound.merge();
    if (btn.final) { btn.final.press(); setTimeout(() => btn.final.release(), 160); }
    $('.key--one').classList.add('is-pressed'); setTimeout(() => $('.key--one').classList.remove('is-pressed'), 180);
    if (eng) { const r = $('.key--one').getBoundingClientRect(); eng.wave(r.left + r.width / 2, r.top + r.height / 2, 1); }
    goContact('final');
  }));
  $('.key--one').addEventListener('pointerenter', () => btn.final && btn.final.setHover(true));
  $('.key--one').addEventListener('pointerleave', () => btn.final && btn.final.setHover(false));
  // testi che si ricompongono mentre le due identità si avvicinano
  const chars = $$('.end__title > span').flatMap((s) => splitChars(s));
  const scatter = chars.map(() => [(Math.random() - 0.5) * 220, (Math.random() - 0.5) * 120, (Math.random() - 0.5) * 40]);
  ST.create({
    trigger: '.end__stage', start: 'top 85%', end: 'center 50%', scrub: true,
    onUpdate: (s) => {
      const p = s.progress, k = 1 - sstep(0, 0.7, p);
      if (!reduced) chars.forEach((c, i) => { const v = scatter[i]; c.style.transform = mode === 'red' ? `translate(${v[0] * k}px, ${v[1] * k}px) rotate(${v[2] * k}deg)` : `translateY(${(i % 2 ? 1 : -1) * 60 * k}px)`; c.style.opacity = 1 - k * 0.85; });
      if (!eng) return;
      present('end', s.isActive || p >= 1 ? 1 : 0);
      if (owner === 'end') eng.scrub('f0', 'f1', sstep(0.05, 0.75, p));
      if (btn.final) { btn.final.wanted = true; btn.final.show = sstep(0.62, 0.95, p); }
    },
  });
  ST.create({ trigger: '.end__stage', start: 'top 85%', end: 'bottom 10%', onToggle: (s) => { if (!eng) return; if (!s.isActive) { present('end', 0); if (btn.final) btn.final.wanted = false; } else present('end', 1); } });
  claims.end = () => { eng.scrub('f0', 'f1', 0); };
}

function setupContact() {
  const form = $('#contact-form'), msg = $('.contact__msg');
  form.addEventListener('focusin', () => { if (!contactStarted) { contactStarted = true; track('contact_started', { via: 'form' }); } }, { once: false });
  const fieldMsg = (input, text) => {
    const wrap = input.closest('.field, .consent');
    wrap.classList.toggle('is-bad', !!text);
    let err = wrap.querySelector('.field__err');
    if (text) {
      if (!err) { err = document.createElement('p'); err.className = 'field__err'; err.id = input.id ? `${input.id}-err` : `err-${input.name}`; wrap.appendChild(err); }
      err.textContent = text; input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', err.id);
    } else if (err) { err.remove(); input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
  };
  const check = () => {
    let first = null;
    const n = form.nome, e = form.email, m = form.messaggio, c = form.consenso;
    const rules = [
      [n, !n.value.trim() ? 'Scrivi il tuo nome.' : ''],
      [e, !e.value.trim() ? 'Serve un indirizzo email per risponderti.' : !e.validity.valid ? 'Questo indirizzo email non sembra corretto.' : ''],
      [m, m.value.trim().length < 10 ? "Raccontaci l'idea in almeno una riga." : ''],
      [c, !c.checked ? 'Serve il tuo consenso per poterti ricontattare.' : ''],
    ];
    rules.forEach(([el, t]) => { fieldMsg(el, t); if (t && !first) first = el; });
    return first;
  };
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const bad = check();
    if (bad) { bad.focus(); msg.className = 'contact__msg mono is-err'; msg.textContent = 'Controlla i campi evidenziati.'; return; }
    form.modalita.value = mode;
    const body = new URLSearchParams(new FormData(form)).toString();
    msg.className = 'contact__msg mono'; msg.textContent = 'Invio in corso…';
    const sendBtn = form.querySelector('[type="submit"]'); sendBtn.disabled = true;
    try {
      // Netlify Forms: invio reale, le richieste arrivano nel pannello del progetto Netlify
      const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
      if (!res.ok) throw new Error(String(res.status));
      track('contact_submitted', { profile: form.profilo.value });
      form.classList.add('is-sent');
      msg.className = 'contact__msg mono is-ok';
      msg.textContent = 'Richiesta inviata. Ti rispondiamo all\'indirizzo che ci hai lasciato.';
      sound.merge();
    } catch {
      msg.className = 'contact__msg mono is-err';
      msg.textContent = 'Invio non riuscito: la richiesta non è partita. Riprova tra qualche istante.';
      sendBtn.disabled = false;
    }
  });
  ['input', 'change'].forEach((t) => form.addEventListener(t, (e) => { if (e.target.closest('.is-bad')) fieldMsg(e.target, ''); }));
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
async function start() {
  setupScroll();
  setupMode();
  setupSound();
  setupCursor();
  setupGateButtons();
  setupWork();
  setupManifesto();
  setupContact();
  setupCollab();
  setupBase();

  const gate = html.classList.contains('is-gate');
  if (gate) setGateInert(true);
  const fonts = tracked(document.fonts ? document.fonts.ready : Promise.resolve());
  const halves = tracked(Promise.all([loadImg('media/half-guglielmo.webp'), loadImg('media/half-massimo.webp')]));
  const portraits = tracked(Promise.all([loadImg('media/massimo.webp'), loadImg('media/guglielmo.webp')]));
  const engineP = hasGL ? tracked(import('./engine.js').then(async (m) => {
    await fonts.catch(() => {});
    return m.createEngine($('#gl'), { reduced });
  }).catch((e) => { console.warn('WebGL non disponibile, versione statica', e); html.classList.replace('gl', 'no-gl'); return null; })) : Promise.resolve(null);
  updatePct();

  const ready = { fonts, halves: halves.catch(() => null), engine: engineP, all: Promise.all([fonts, halves, portraits, engineP]) };
  if (gate) runIntro(ready);

  eng = await engineP;
  if (eng) {
    eng.setMode(mode, false);
    btn.blue = eng.addButton('blue', $('.js-pick[data-pick="blue"]'));
    btn.red = eng.addButton('red', $('.js-pick[data-pick="red"]'));
    btn.mBlue = eng.addButton('blue', $('.js-method[data-k="strategy"]'));
    btn.mRed = eng.addButton('red', $('.js-method[data-k="execution"]'));
    btn.final = eng.addButton('white', $('.key--one'), { split: true });
    eng.onLost = (lost) => { html.classList.toggle('no-gl', lost); html.classList.toggle('gl', !lost); };
    eng.onDegrade = () => window.__2bVp && window.__2bVp();
    const [hg, hm] = (await halves.catch(() => [null, null])) || [];
    if (hg) { samples.halfG = S.sampleImage(hg, eng.N, { lumMask: true, up: 1.5, faceV: 0.62, detail: 1.8, gamma: 1.3 }); samples.halfM = S.sampleImage(hm, eng.N, { lumMask: true, up: 1.5, faceV: 0.62, detail: 1.8, gamma: 1.3 }); }
    const [pm, pg] = (await portraits.catch(() => [null, null])) || [];
    if (pm) {
      samples.massimo = S.sampleImage(pm, eng.N, { up: 2, faceV: 0.4, outline: 0.7, gamma: 1.35 });
      samples.guglielmo = S.sampleImage(pg, eng.N, { up: 2, faceV: 0.4, outline: 0.7, gamma: 1.35 });
    }
    // immagine di progetto per la composizione del Metodo: caricata solo quando serve
    ST.create({ trigger: '.method', start: 'top 250%', once: true, onEnter: () => loadImg('media/work/chroma.webp').then((i) => { samples.work = S.sampleImage(i, Math.floor(eng.N * 0.5), { up: 1, faceV: 1, gamma: 1.2, floor: 0.03 }); eng.cache.delete('mb'); }).catch(() => {}) });
    registerStates();
    window.__2b = Object.assign(window.__2b || {}, { eng, presence });
  }
  setupHero();
  setupTerritories();
  setupMethod();
  setupPath();
  setupEnd();
  // la voce attiva della nav si calcola dopo i pin: le posizioni includono lo spazio delle sezioni pinnate
  setupNav();
  if (!gate) {
    heroEntrance({ fromGate: false });
    if (location.hash && $(location.hash)) requestAnimationFrame(() => { ST.refresh(); scrollToEl(location.hash, { immediate: true }); });
  }
  // ricalcolo delle forme quando cambia la dimensione della finestra
  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (!eng) return;
      eng.resize(); eng.invalidate();
      const cur = eng.pair.b;
      if (cur) { if (eng.pair.scrub) { const a = eng.pair.a, b = eng.pair.b, t = eng.U.uMorph.value; eng.pair.a = null; eng.scrub(a, b, t); } else eng.jump(cur); }
    }, 220);
  });
  ST.refresh();
}
start();
