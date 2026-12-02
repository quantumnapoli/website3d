// GRAVITY — Defy Physics
// Regia: volo in video (scrub bidirezionale) → zero g (fibre e componenti sospesi in Three.js)
// → volo dentro il lattice della suola (InstancedMesh esagonale che si deforma e si accende)
// → anatomia con hotspot → drop (slide 3D) → finale con registro di volo.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll,
  createStage, splitText, autoReveal, loadTexture, noWebGLFallback,
} from './_shared/engine/core.js';
import { preload, soundtrack, soundButton, enterGate, exitLoader, upgradeVideo } from './_shared/engine/experience.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const portrait = root.classList.contains('portrait');
const finePointer = window.matchMedia('(pointer: fine)').matches;
const hasGL = webglAvailable();
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const sstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const pad = (n, len) => String(n).padStart(len, '0');

/* =========================================================
   0. Video hero: 16:9 o 3:4 scelto all'avvio, mai in movimento ridotto.
   Esperienza v2: il video leggero si scarica per intero nel loader (blob), l'HD arriva dopo l'ingresso.
   ========================================================= */
const video = $('.hero__video');
const HERO_SRC = portrait ? 'media/hero-mobile.mp4' : 'media/hero.mp4';
const HERO_HD = portrait ? 'media/hd/hero-mobile.mp4' : 'media/hd/hero.mp4';
const HERO_POSTER = portrait ? 'media/hd/hero-mobile-poster.jpg' : 'media/hd/hero-poster.jpg';
const music = soundtrack('media/music.mp3', { volume: 0.45 });
if (reducedMotion) {
  // le fasi diventano testo statico sotto l'ultima inquadratura
  $('.hero').appendChild($('.hero__phases'));
}

/* =========================================================
   2. Scroll morbido + navigazione (prima del motore, così le ancore usano gli spacer dei pin)
   ========================================================= */
let lenis = null;
const capsule = $('.capsule');
const toggle = $('.capsule__toggle');
function closeMenu() { capsule.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); }
function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const sp = el.parentElement && el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
  const y = Math.max(0, sp.getBoundingClientRect().top + window.scrollY);
  if (lenis) lenis.scrollTo(y, { duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo(0, y);
}
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopImmediatePropagation();
  closeMenu();
  scrollToId(a.getAttribute('href').slice(1));
}));
toggle.addEventListener('click', () => {
  const open = !capsule.classList.contains('is-open');
  capsule.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
lenis = smoothScroll();

/* =========================================================
   3. Dialog concept (CTA)
   ========================================================= */
const dlg = $('#concept-dialog');
let lastFocus = null;
$$('[data-dialog]').forEach((b) => b.addEventListener('click', () => {
  lastFocus = b;
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  if (lenis) lenis.stop();
  music.duck(0.35); // la musica si abbassa mentre parla l'avviso
  $('.modal__close').focus();
}));
$('.modal__close').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => { if (lenis) lenis.start(); music.unduck(); if (lastFocus) lastFocus.focus(); });

/* =========================================================
   4. Cursore a reticolo con coordinate + pulsanti magnetici
   ========================================================= */
if (finePointer && !isMobile) {
  const ret = document.createElement('div');
  ret.className = 'reticle';
  ret.setAttribute('aria-hidden', 'true');
  ret.innerHTML = '<span class="reticle__ring"></span><span class="reticle__dot"></span><span class="reticle__label">X 0000 · Y 0000</span>';
  document.body.appendChild(ret);
  document.body.classList.add('has-reticle');
  const label = $('.reticle__label', ret);
  const xTo = gsap.quickTo(ret, 'x', { duration: 0.28, ease: 'power3' });
  const yTo = gsap.quickTo(ret, 'y', { duration: 0.28, ease: 'power3' });
  let lx = -1, ly = -1;
  window.addEventListener('pointermove', (e) => {
    if (!ret.classList.contains('is-on')) { gsap.set(ret, { x: e.clientX, y: e.clientY }); ret.classList.add('is-on'); }
    xTo(e.clientX); yTo(e.clientY);
    const x = Math.round(e.clientX), y = Math.round(e.clientY);
    if (x !== lx || y !== ly) { label.textContent = `X ${pad(x, 4)} · Y ${pad(y, 4)}`; lx = x; ly = y; }
  }, { passive: true });
  $$('a, button, .spot').forEach((el) => {
    el.addEventListener('mouseenter', () => ret.classList.add('is-hover'));
    el.addEventListener('mouseleave', () => ret.classList.remove('is-hover'));
  });
  if (!reducedMotion) {
    $$('[data-magnet]').forEach((el) => {
      const mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
      const my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * 0.28);
        my((e.clientY - (r.top + r.height / 2)) * 0.36);
      });
      el.addEventListener('pointerleave', () => { mx(0); my(0); });
    });
  }
}

/* =========================================================
   5. Parallax col puntatore su più piani ([data-depth])
   ========================================================= */
if (finePointer && !reducedMotion) {
  const layers = $$('[data-depth]').map((el) => ({
    d: parseFloat(el.dataset.depth) || 0,
    x: gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3' }),
    y: gsap.quickTo(el, 'y', { duration: 1.2, ease: 'power3' }),
  }));
  window.addEventListener('pointermove', (e) => {
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    layers.forEach((l) => { l.x(nx * l.d * 2); l.y(ny * l.d * 2); });
  }, { passive: true });
}

/* =========================================================
   6. Wordmark: lettere separate (esterno = scroll, interno = ingresso e deriva)
   ========================================================= */
const wmLetters = $$('.wm');
wmLetters.forEach((el) => { const i = document.createElement('i'); i.textContent = el.textContent; el.textContent = ''; el.appendChild(i); });

/* =========================================================
   7. Stato condiviso tra scroll, HUD e 3D
   ========================================================= */
const S = { zp: 0, lp: 0, heroTail: false, inGL: false, vp: 0, g: 0, gShown: 0, light: { lat: false, anat: false, ir: false } };
let stage = null;
let gl = null;
const canvas = $('#gl');
function syncStage() {
  if (!stage) return;
  const on = S.inGL || S.heroTail;
  stage.setActive(on);
  canvas.style.visibility = on ? 'visible' : 'hidden';
}
function syncLight() {
  const l = S.light;
  document.body.classList.toggle('is-light', l.lat || l.anat || l.ir);
  document.body.classList.toggle('is-ir', l.ir);
}

/* =========================================================
   8. HERO: pin 450vh, scrub del video e testi sincronizzati alle 4 fasi
   ========================================================= */
const vstate = { p: 0 };
let heroActive = true;
const PHASES = ['Sospensione', 'Disassemblaggio', 'Attraversamento', 'Lancio'];
const rIdx = $('.r-idx'), rName = $('.r-name'), rTime = $('.r-time');
const ticks = $$('.readout__ticks i');

if (!reducedMotion) {
  const heroTl = gsap.timeline({ defaults: { ease: 'none' } });
  // il video occupa 0 → 0.9 della sezione; l'ultimo 10% è il taglio della scia
  heroTl.to(vstate, { p: 1, duration: 0.9 }, 0);
  heroTl.to('.hero__hint', { autoAlpha: 0, duration: 0.03 }, 0.01);
  heroTl.to(['.hero__intro .kicker', '.payoff', '.hero__lead'], { autoAlpha: 0, y: -36, duration: 0.05, stagger: 0.012 }, 0.09);
  // le lettere del marchio si smontano insieme alla scarpa (video 2-5 s)
  wmLetters.forEach((el, i) => {
    heroTl.to(el, {
      x: rnd(-180, 180) + (i - 3) * 40, y: rnd(-420, -140), rotation: rnd(-60, 60), autoAlpha: 0,
      duration: 0.2, ease: 'power1.in',
    }, 0.1 + Math.random() * 0.07);
  });
  // fasi 2-4: ingresso a caratteri, uscita verso l'alto
  const windows = [[0.155, 0.36], [0.385, 0.655], [0.68, 0.86]];
  $$('.phase').forEach((ph, i) => {
    const [a, b] = windows[i];
    const chars = splitText($('.phase__title', ph), 'chars');
    heroTl.fromTo(ph, { autoAlpha: 0, y: 0 }, { autoAlpha: 1, duration: 0.005 }, a);
    heroTl.from(chars, { yPercent: 115, rotate: 10, duration: 0.05, stagger: 0.0025, ease: 'power3.out' }, a);
    heroTl.from([$('.phase__idx', ph), $('.phase__text', ph)], { y: 26, autoAlpha: 0, duration: 0.035, stagger: 0.012, ease: 'power2.out' }, a + 0.012);
    heroTl.to(ph, { autoAlpha: 0, y: -50, duration: 0.025, ease: 'power2.in' }, b - 0.025);
  });
  // registro dei componenti che si staccano (fase 2)
  heroTl.to('.parts-log li', { opacity: 1, duration: 0.02, stagger: 0.016 }, 0.19);
  heroTl.from('.parts-log li', { x: 40, duration: 0.03, stagger: 0.016, ease: 'power2.out' }, 0.19);
  heroTl.to('.parts-log', { autoAlpha: 0, duration: 0.03 }, 0.35);
  heroTl.to('.readout', { autoAlpha: 0, y: 20, duration: 0.03 }, 0.86);
  // la scia taglia lo schermo: il video si chiude in una fessura e la luce schizza a destra
  heroTl.to('.hero__streak', { scaleX: 1, duration: 0.05, ease: 'power2.in' }, 0.875);
  heroTl.fromTo('.hero__media', { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(49.7% 0% 49.7% 0%)', duration: 0.07, ease: 'power2.inOut' }, 0.9);
  heroTl.to(['.hero__shade', '.hero__horizon'], { autoAlpha: 0, duration: 0.05 }, 0.9);
  heroTl.to('.hero__streak', { xPercent: 102, duration: 0.035, ease: 'power3.in' }, 0.962);

  ScrollTrigger.create({
    trigger: '.hero', pin: true, start: 'top top', end: () => '+=' + window.innerHeight * 3.5,
    scrub: 0.35, animation: heroTl, anticipatePin: 1,
    onToggle: (s) => { heroActive = s.isActive; },
    onUpdate: (s) => { const tail = s.progress > 0.86; if (tail !== S.heroTail) { S.heroTail = tail; syncStage(); } },
  });

  // scrub: un solo seek per frame, mai durante un seek, mai fuori sezione
  gsap.ticker.add(() => {
    if (!heroActive || video.seeking || video.readyState < 2 || !video.duration) return;
    const t = vstate.p * (video.duration - 0.05);
    if (Math.abs(video.currentTime - t) > 0.5 / 24) video.currentTime = t;
  });
}

/* =========================================================
   9. ZERO G: word float up (015), parole che salgono e si riempiono
   ========================================================= */
if (!reducedMotion) {
  $$('.fw').forEach((w) => {
    const [a, b] = w.children;
    gsap.set(b, { yPercent: 105, y: 0 });
    gsap.to([a, b], {
      yPercent: '-=105', ease: 'expo.inOut',
      scrollTrigger: { trigger: w, start: 'bottom bottom-=5%', end: 'top 45%', scrub: 0.4 },
    });
  });
  gsap.from('.zerog__copy', { y: 60, autoAlpha: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.zerog__copy', start: 'top 88%' } });
}

/* =========================================================
   10. LATTICE: pin 350vh, 4 passaggi di testo, telemetria, iride verso l'anatomia
   ========================================================= */
const steps = $$('.step');
let latGone = false;
if (!reducedMotion) {
  const latTl = gsap.timeline({ defaults: { ease: 'none' } });
  const win = [[-1, 0.15], [0.17, 0.38], [0.41, 0.62], [0.65, 0.9]];
  steps.forEach((st, i) => {
    const [a, b] = win[i];
    if (a < 0) gsap.set(st, { autoAlpha: 1 });
    else {
      latTl.fromTo(st, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.04, ease: 'power2.out' }, a);
      latTl.from($('.step__title', st), { yPercent: 40, duration: 0.05, ease: 'power3.out' }, a);
    }
    if (i < steps.length - 1) latTl.to(st, { autoAlpha: 0, y: -40, duration: 0.03, ease: 'power2.in' }, b - 0.03);
  });
  latTl.to('.lattice__head', { autoAlpha: 0, y: -30, duration: 0.04 }, 0.12);
  latTl.fromTo('.lattice__iris', { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: 0.09, ease: 'power2.in' }, 0.91);
  latTl.to(['.steps', '.lattice__tele'], { autoAlpha: 0, duration: 0.03 }, 0.9);
  latTl.set({}, {}, 1);

  ScrollTrigger.create({
    trigger: '.lattice', pin: true, start: 'top top', end: () => '+=' + window.innerHeight * 2.5,
    scrub: true, animation: latTl, anticipatePin: 1,
    onUpdate: (s) => {
      S.lp = s.progress;
      const light = s.progress > 0.965 && !latGone;
      if (light !== S.light.lat) { S.light.lat = light; syncLight(); }
    },
    onLeaveBack: () => { S.lp = 0; },
  });
}

/* =========================================================
   11. DROP: slide con rotazione 3D (031) + ingresso diagonale del cobalto
   ========================================================= */
const slides = $$('.slide');
slides.forEach((sl, i) => { sl.style.zIndex = String(i + 1); });
if (!reducedMotion) {
  gsap.fromTo('.slide--cobalt .slide__content', { clipPath: 'polygon(0% 22%, 100% 0%, 100% 100%, 0% 100%)' }, {
    clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', ease: 'none',
    scrollTrigger: { trigger: '.slide--cobalt', start: 'top bottom', end: 'top top', scrub: true },
  });
  slides.forEach((sl, i) => {
    if (i === slides.length - 1) return;
    const wrap = $('.slide__wrap', sl);
    const content = $('.slide__content', sl);
    gsap.to(content, {
      rotationZ: i % 2 ? 4 : -4, scale: 0.7, rotationX: 40, ease: 'power1.in',
      scrollTrigger: { trigger: sl, pin: wrap, pinSpacing: false, start: 'top top', end: () => '+=' + window.innerHeight, scrub: true },
    });
    gsap.to(content, {
      autoAlpha: 0, ease: 'power1.in',
      scrollTrigger: { trigger: sl, start: 'top -80%', end: () => '+=' + window.innerHeight * 0.2, scrub: true },
    });
  });
}

/* =========================================================
   12. FINALE: registro di volo (048) e parallax dello sfondo
   ========================================================= */
if (!reducedMotion) {
  $$('.log').forEach((m, i) => {
    // sfasamento di 50° tra una riga e l'altra: l'elica si legge anche da ferma
    gsap.fromTo(m, { rotationY: -i * 50 }, {
      rotationY: 360 - i * 50, ease: 'none',
      scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
  gsap.fromTo('.finale__bg', { yPercent: -3, scale: 1.08 }, {
    yPercent: 3, scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.finale', start: 'top bottom', end: 'bottom bottom', scrub: true },
  });
  gsap.fromTo('.finale__copy .kicker', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.finale', start: 'top 55%' } });
  gsap.fromTo('.finale__copy .btn', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.9, delay: 0.3, ease: 'power3.out', scrollTrigger: { trigger: '.finale', start: 'top 55%' } });
  autoReveal();
}

/* =========================================================
   13. ANATOMIA: hotspot, elenco, tilt
   ========================================================= */
const PARTS = [
  ['Tomaia', "Maglia ingegnerizzata ice-white: aperta dove il piede scalda, fitta dove spinge."],
  ['Esoscheletro', "Gabbia cromata cobalto. Tiene il piede senza stringere la maglia."],
  ['Lacci', "Piatti, a basso attrito. Si regolano una volta e restano lì."],
  ['Soletta', "Strato morbido sagomato: l'unico punto di contatto diretto col piede."],
  ['Piastra', "Lamina in carbonio (concept): rigida in avanti, morbida sul tallone."],
  ['Lattice', "Intersuola a celle esagonali. Sotto carico si accende di arancio infrarosso."],
];
const info = $('.viewer__info');
const infoIdx = $('.viewer__idx'), infoName = $('.viewer__name'), infoDesc = $('.viewer__desc');
let currentPart = -1;
function setPart(i, animate = true) {
  if (i === currentPart) return;
  currentPart = i;
  $$('.part').forEach((b) => { const on = +b.dataset.part === i; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
  $$('.spot').forEach((b) => { const on = +b.dataset.part === i; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
  infoIdx.textContent = `${pad(i + 1, 2)} / 06`;
  infoName.textContent = PARTS[i][0];
  infoDesc.textContent = PARTS[i][1];
  if (animate && !reducedMotion) gsap.fromTo([infoName, infoDesc], { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.06, ease: 'power3.out', overwrite: true });
}
$$('.part, .spot').forEach((b) => {
  b.addEventListener('click', () => setPart(+b.dataset.part));
  if (finePointer) b.addEventListener('mouseenter', () => setPart(+b.dataset.part));
  b.addEventListener('focus', () => setPart(+b.dataset.part));
});
setPart(0, false);

const card = $('.viewer__card');
if (!reducedMotion) {
  if (finePointer) {
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.8, ease: 'power3' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.8, ease: 'power3' });
    const viewer = $('.viewer');
    viewer.addEventListener('pointermove', (e) => {
      const r = viewer.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 14);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
    });
    viewer.addEventListener('pointerleave', () => { rx(0); ry(0); });
  } else {
    // touch: il pannello ondeggia piano, come in assenza di peso
    gsap.fromTo(card, { rotationY: -5, rotationX: 3 }, { rotationY: 5, rotationX: -3, duration: 5, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }
  gsap.from('.viewer', { y: 90, autoAlpha: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.viewer', start: 'top 85%' } });
  gsap.from('.part', { x: -30, autoAlpha: 0, duration: 0.7, stagger: 0.06, ease: 'power3.out', scrollTrigger: { trigger: '.parts', start: 'top 85%' } });
}

/* =========================================================
   14. Navigazione: sezione attiva, pillola che scorre, indicatore g, telemetria
   ========================================================= */
const SECTIONS = [
  ['volo', 'Volo'], ['zerog', 'Zero g'], ['lattice', 'Lattice'], ['anatomia', 'Anatomia'], ['drop', 'Drop'], ['finale', 'Finale'],
];
const hudSection = $('.hud__section');
const capCurrent = $('.capsule__current');
const pill = $('.capsule__pill');
let activeSection = -1;
function placePill(link) {
  if (!link || isMobile) { gsap.to(pill, { opacity: 0, duration: 0.3 }); return; }
  const cr = capsule.getBoundingClientRect();
  const lr = link.getBoundingClientRect();
  gsap.to(pill, { x: lr.left - cr.left, scaleX: lr.width / 100, opacity: 1, duration: 0.6, ease: 'expo.out' });
}
function setSection(i) {
  if (i === activeSection) return;
  activeSection = i;
  const [id, name] = SECTIONS[i];
  hudSection.innerHTML = `<b>${pad(i + 1, 2)}</b> / 06 — ${name}`;
  capCurrent.textContent = name;
  let link = null;
  $$('.capsule__links a').forEach((a) => {
    const on = a.dataset.nav === id;
    a.classList.toggle('is-active', on);
    if (on) { a.setAttribute('aria-current', 'true'); link = a; } else a.removeAttribute('aria-current');
  });
  placePill(link);
}

const gaugeFill = $('.gauge__fill'), gaugeVal = $('.gauge__val');
const tAlt = $('.t-alt'), tVel = $('.t-vel'), tTime = $('.t-time');
const ladder = $('.hud__ladder-track');
const lDepth = $('.l-depth'), lMorph = $('.l-morph'), lLit = $('.l-lit');
const textCache = new Map();
const setText = (el, v) => { if (el && textCache.get(el) !== v) { textCache.set(el, v); el.textContent = v; } };
let velS = 0;
let lastDash = '', lastLad = '';
const tickK = [-1, -1, -1, -1];
let globalST = null;
let cellCount = 0;

function hudTick() {
  // indicatore g: cresce con lo scroll
  S.gShown += (S.g - S.gShown) * 0.12;
  const g = S.gShown;
  const dash = (94.25 * (1 - g)).toFixed(1);
  if (dash !== lastDash) { gaugeFill.style.strokeDashoffset = dash; lastDash = dash; }
  setText(gaugeVal, g.toFixed(2));
  const alt = Math.round(g * 12000);
  setText(tAlt, `${pad(Math.floor(alt / 1000), 2)} ${pad(alt % 1000, 3)} m`);
  const v = lenis ? Math.abs(lenis.velocity || 0) : Math.abs(globalST ? globalST.getVelocity() / 60 : 0);
  velS += (v - velS) * 0.1;
  setText(tVel, `${pad(Math.min(99.9, velS * 0.8).toFixed(1), 4)} m/s`);
  const secs = vstate.p * 12.24;
  setText(tTime, `${pad(secs.toFixed(2), 5)} s`);
  const lad = (g * 33.333).toFixed(2);
  if (lad !== lastLad) { ladder.style.transform = `translate3d(0, ${lad}%, 0)`; lastLad = lad; }

  // lettura della fase del video
  if (!reducedMotion) {
    const p = vstate.p;
    const ph = p < 0.17 ? 0 : p < 0.42 ? 1 : p < 0.75 ? 2 : 3;
    setText(rIdx, pad(ph + 1, 2));
    setText(rName, PHASES[ph]);
    setText(rTime, pad(secs.toFixed(2), 5));
    const bounds = [0, 0.17, 0.42, 0.75, 1];
    ticks.forEach((t, i) => {
      const k = clamp01((p - bounds[i]) / (bounds[i + 1] - bounds[i]));
      const kk = Math.round(k * 200) / 200;
      if (kk !== tickK[i]) { t.style.setProperty('--k', String(kk)); tickK[i] = kk; }
    });
  }
  // telemetria del lattice
  if (gl && S.inGL) {
    setText(lDepth, `${pad(gl.depthMM().toFixed(1), 4)} mm`);
    setText(lMorph, `${pad(Math.round(gl.morph() * 100), 3)} %`);
    setText(lLit, `${pad(Math.round(gl.lit() * cellCount), 4)}`);
  }
}

/* =========================================================
   15. Three.js: fibre, pulviscolo, componenti esplosi, tunnel lattice instanced
   ========================================================= */
const FOG_RGB = 'vec3(0.0196, 0.0392, 0.1216)';
// additivo sul colore, alpha del canvas invariata (canvas trasparente, alpha premoltiplicata)
const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

function buildGL(partTex) {
  stage = createStage({ fov: 42, near: 0.1, far: 320, cameraPosition: [0, 0, 52], toneMapping: THREE.NoToneMapping });
  const { scene, camera, renderer } = stage;
  const dpr = renderer.getPixelRatio();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  Object.values(partTex).forEach((tx) => { if (tx) { tx.anisotropy = maxAniso; tx.needsUpdate = true; } });

  // ---------- tunnel lattice: celle esagonali su un cilindro (nido d'ape) ----------
  const RINGS = isMobile ? 40 : 64;
  const PER = isMobile ? 16 : 20;
  const R = 6.2;
  const cellR = (2 * Math.PI * R / PER) / Math.sqrt(3);
  const DZ = cellR * 1.5;
  const LEN = (RINGS - 1) * DZ;
  const COUNT = RINGS * PER;
  cellCount = COUNT;
  $$('.n-cells').forEach((el) => { el.textContent = COUNT.toLocaleString('it-IT'); });

  const hexGeo = new THREE.TorusGeometry(1, 0.075, 4, 6);
  hexGeo.rotateZ(Math.PI / 6); // un vertice lungo l'asse del tunnel
  const aInfo = new Float32Array(COUNT * 4);
  const latMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uMorph: { value: 0 }, uIgnite: { value: 0 }, uFlash: { value: 0 },
      uFogDen: { value: 0.042 }, uLightPos: { value: new THREE.Vector3() }, uLightCol: { value: new THREE.Vector3(0.35, 0.5, 1) },
    },
    vertexShader: /* glsl */`
      attribute vec4 aInfo;
      uniform float uTime, uMorph, uIgnite;
      varying vec3 vN; varying vec3 vW; varying float vLit; varying float vDepth; varying float vRand;
      mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
      void main() {
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 nrm = mat3(modelMatrix) * mat3(instanceMatrix) * normal;
        float th = aInfo.y; float z = aInfo.w;
        // morph: griglia regolare → onda che corre lungo il tunnel, con torsione
        float wave = sin(th * 3.0 + z * 0.30 - uTime * 1.7) * 0.6 + sin(z * 0.17 + uTime * 1.1) * 0.4;
        float k = 1.0 + uMorph * 0.32 * wave;
        float tw = uMorph * (z * 0.03 + sin(uTime * 0.35) * 0.25);
        wp.xy *= k;
        wp.xy = rot(tw) * wp.xy;
        nrm.xy = rot(tw) * nrm.xy;
        // accensione cella per cella: ordine misto fra profondità e caso
        float thr = mix(aInfo.z, aInfo.x, 0.45);
        vLit = smoothstep(thr, thr + 0.05, uIgnite);
        vRand = aInfo.z;
        vN = normalize(nrm); vW = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uLightPos, uLightCol; uniform float uFogDen, uFlash, uTime;
      varying vec3 vN; varying vec3 vW; varying float vLit; varying float vDepth; varying float vRand;
      void main() {
        vec3 V = normalize(cameraPosition - vW);
        vec3 n = normalize(vN); n = faceforward(n, -V, n);
        vec3 L = uLightPos - vW; float d = length(L); L /= d;
        float diff = max(dot(n, L), 0.0);
        float att = 1.0 / (1.0 + 0.010 * d * d);
        float spec = pow(max(dot(reflect(-L, n), V), 0.0), 28.0);
        float rim = pow(1.0 - abs(dot(n, V)), 3.0);
        vec3 col = vec3(0.06, 0.09, 0.26) + uLightCol * (diff * 0.95 + spec * 1.6) * att * 2.4 + vec3(0.55, 0.65, 1.0) * rim * 0.28;
        float pulse = 0.72 + 0.28 * sin(uTime * 5.0 + vRand * 40.0);
        vec3 hot = vec3(1.0, 0.30, 0.10) * 1.55 * pulse + vec3(1.0, 0.82, 0.62) * spec;
        col = mix(col, hot, vLit * 0.88);
        float fog = 1.0 - exp(-uFogDen * uFogDen * vDepth * vDepth);
        fog *= 1.0 - 0.45 * vLit;
        col = mix(col, ${FOG_RGB}, fog);
        col += uFlash * vec3(1.0, 0.62, 0.42) * (1.0 - fog * 0.4);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const lattice = new THREE.InstancedMesh(hexGeo, latMat, COUNT);
  const basis = new THREE.Matrix4();
  const n = new THREE.Vector3(), t = new THREE.Vector3(), ax = new THREE.Vector3(0, 0, 1);
  const sc = new THREE.Vector3(cellR * 0.9, cellR * 0.9, cellR * 0.9);
  let k = 0;
  for (let r = 0; r < RINGS; r++) {
    for (let c = 0; c < PER; c++) {
      const th = ((c + (r % 2) * 0.5) / PER) * Math.PI * 2;
      const z = -r * DZ;
      n.set(Math.cos(th), Math.sin(th), 0);
      t.set(-Math.sin(th), Math.cos(th), 0);
      basis.makeBasis(t, ax, n).scale(sc).setPosition(n.x * R, n.y * R, z);
      lattice.setMatrixAt(k, basis);
      aInfo[k * 4] = r / (RINGS - 1); aInfo[k * 4 + 1] = th; aInfo[k * 4 + 2] = Math.random(); aInfo[k * 4 + 3] = z;
      k++;
    }
  }
  hexGeo.setAttribute('aInfo', new THREE.InstancedBufferAttribute(aInfo, 4));
  lattice.frustumCulled = false;
  scene.add(lattice);

  // nucleo di luce in fondo al tunnel (meta dello zoom-through)
  const coreMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD,
    uniforms: { uHeat: { value: 0 }, uVis: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      varying vec2 vUv; uniform float uHeat, uVis;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float g = exp(-d * d * 5.0) * 0.7 + exp(-d * d * 70.0);
        vec3 c = mix(vec3(0.35, 0.45, 1.0), vec3(1.0, 0.42, 0.16), uHeat);
        gl_FragColor = vec4(c * g * uVis, 1.0);
      }`,
  });
  const core = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), coreMat);
  core.position.z = -LEN - 10;
  scene.add(core);

  // ---------- pulviscolo e fibre in deriva, respinti dal puntatore ----------
  const Z0 = -LEN - 12, Z1 = 62;
  const dustN = isMobile ? 700 : 2100;
  const dGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(dustN * 3), dSeed = new Float32Array(dustN);
  for (let i = 0; i < dustN; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 44;
    dPos[i * 3 + 1] = (Math.random() - 0.5) * 28;
    dPos[i * 3 + 2] = Z0 + Math.random() * (Z1 - Z0);
    dSeed[i] = Math.random();
  }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  dGeo.setAttribute('aSeed', new THREE.BufferAttribute(dSeed, 1));
  const driftGLSL = /* glsl */`
    vec3 drift(vec3 p, float sd, float t) {
      float s = sd * 6.2831;
      return p + vec3(sin(t * 0.11 + s * 3.0), cos(t * 0.09 + s * 5.0), sin(t * 0.07 + s * 7.0)) * (0.6 + sd);
    }
    vec3 repel(vec3 p, vec3 ptr) {
      vec3 d = p - ptr; float l = length(d);
      return p + d / max(l, 0.001) * smoothstep(3.4, 0.0, l) * 1.9;
    }`;
  const dMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD,
    uniforms: { uTime: { value: 0 }, uScale: { value: 30 * dpr }, uHeat: { value: 0 }, uPtr: { value: new THREE.Vector3(0, 0, 999) } },
    vertexShader: /* glsl */`
      attribute float aSeed; uniform float uTime, uScale, uHeat; uniform vec3 uPtr;
      varying float vA; varying float vHot;
      ${driftGLSL}
      void main() {
        vec3 p = repel(drift(position, aSeed, uTime), uPtr);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float depth = -mv.z;
        gl_PointSize = uScale * (0.55 + aSeed * 1.5) / max(depth, 0.6);
        vA = (1.0 - smoothstep(26.0, 64.0, depth)) * smoothstep(0.4, 2.5, depth);
        vHot = step(0.72, aSeed) * uHeat;
      }`,
    fragmentShader: /* glsl */`
      varying float vA; varying float vHot;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        vec3 c = mix(vec3(0.82, 0.88, 1.0), vec3(1.0, 0.45, 0.18), vHot);
        gl_FragColor = vec4(c * a * vA * 0.85, 1.0);
      }`,
  });
  const dust = new THREE.Points(dGeo, dMat);
  dust.frustumCulled = false;
  scene.add(dust);

  const fibN = isMobile ? 110 : 320, SEG = 7;
  const fPos = new Float32Array(fibN * SEG * 2 * 3), fSeed = new Float32Array(fibN * SEG * 2), fT = new Float32Array(fibN * SEG * 2);
  const dir = new THREE.Vector3(), perp = new THREE.Vector3(), p0 = new THREE.Vector3(), pa = new THREE.Vector3(), pb = new THREE.Vector3();
  let fi = 0;
  for (let f = 0; f < fibN; f++) {
    p0.set((Math.random() - 0.5) * 36, (Math.random() - 0.5) * 22, -14 + Math.random() * 60);
    if (Math.random() < 0.3) p0.z = -LEN * Math.random();
    dir.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    perp.set(-dir.y, dir.x, 0.3).normalize();
    const len = 0.16 + Math.random() * 0.22, ph = Math.random() * 6, sd = Math.random();
    const at = (j, out) => out.copy(p0).addScaledVector(dir, j * len).addScaledVector(perp, Math.sin(j * 0.9 + ph) * 0.14);
    for (let j = 0; j < SEG; j++) {
      at(j, pa); at(j + 1, pb);
      fPos.set([pa.x, pa.y, pa.z, pb.x, pb.y, pb.z], fi * 3);
      fSeed[fi] = sd; fSeed[fi + 1] = sd; fT[fi] = j / SEG; fT[fi + 1] = (j + 1) / SEG;
      fi += 2;
    }
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  fGeo.setAttribute('aSeed', new THREE.BufferAttribute(fSeed, 1));
  fGeo.setAttribute('aT', new THREE.BufferAttribute(fT, 1));
  const fMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD,
    uniforms: { uTime: { value: 0 }, uPtr: dMat.uniforms.uPtr, uHeat: dMat.uniforms.uHeat },
    vertexShader: /* glsl */`
      attribute float aSeed; attribute float aT; uniform float uTime; uniform vec3 uPtr;
      varying float vA;
      ${driftGLSL}
      void main() {
        vec3 p = drift(position, aSeed, uTime);
        p += vec3(sin(uTime * 0.8 + aT * 5.0 + aSeed * 9.0), cos(uTime * 0.7 + aT * 4.0), 0.0) * 0.07 * aT;
        p = repel(p, uPtr);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float depth = -mv.z;
        vA = (1.0 - smoothstep(18.0, 46.0, depth)) * smoothstep(0.5, 3.0, depth) * (0.55 + 0.45 * sin(aT * 3.14));
      }`,
    fragmentShader: /* glsl */`
      varying float vA; uniform float uHeat;
      void main() { gl_FragColor = vec4(mix(vec3(0.78, 0.84, 1.0), vec3(1.0, 0.5, 0.25), uHeat * 0.6) * vA * 0.55, 1.0); }`,
  });
  const fibers = new THREE.LineSegments(fGeo, fMat);
  fibers.frustumCulled = false;
  scene.add(fibers);

  // ---------- componenti esplosi: ritagli dell'esploso con alpha dalla luminanza ----------
  const PART_DEF = [ // nome, x, y, z, larghezza (unità; l'esploso intero è largo 10)
    ['upper', 0.06, 3.9, 0.5, 9.7], ['cage', 0.32, 1.6, 0.2, 9.36], ['laces', 0.98, 0.55, 0.9, 7.7],
    ['insole', 0.85, -0.43, 0.05, 8.3], ['plate', 0.0, -1.5, -0.4, 9.86], ['midsole', 0.09, -3.9, -0.8, 9.83],
  ];
  const group = new THREE.Group();
  const GS = isMobile ? 0.66 : 1.2;
  group.scale.setScalar(GS);
  group.position.z = 14;
  const partMeshes = [];
  const partUniforms = { uSweep: { value: 0 }, uTint: { value: new THREE.Vector3(0.35, 0.5, 1) } };
  PART_DEF.forEach(([name, x, y, z, w], i) => {
    const tex = partTex[name];
    if (!tex) return;
    const h = w * (tex.image.height / tex.image.width);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { map: { value: tex }, uOpacity: { value: 1 }, uSweep: partUniforms.uSweep, uTint: partUniforms.uTint },
      vertexShader: 'varying vec2 vUv; varying float vDepth; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: /* glsl */`
        uniform sampler2D map; uniform float uOpacity, uSweep; uniform vec3 uTint;
        varying vec2 vUv; varying float vDepth;
        void main() {
          vec4 c = texture2D(map, vUv);
          float band = exp(-pow((vUv.x + vUv.y * 0.35 - uSweep) * 3.2, 2.0));
          vec3 col = c.rgb * (0.8 + 0.6 * band) + uTint * band * 0.22 * c.a;
          float nearFade = smoothstep(3.5, 12.0, vDepth);
          float fog = exp(-pow(0.017 * vDepth, 2.0));
          gl_FragColor = vec4(col, c.a * uOpacity * nearFade * fog);
        }`,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.userData = { x, y, z, ph: i * 1.7 };
    m.renderOrder = 10 - i;
    group.add(m);
    partMeshes.push(m);
  });
  scene.add(group);
  const gapLocal = (-0.43 - 1.5) / 2; // tra soletta e piastra: lì passa la camera

  // ---------- stato e animazione ----------
  const tmp = new THREE.Vector3();
  const cam = { z: 52, x: 0, y: 0 };
  const heat = { v: 0 };
  let morphV = 0, igniteV = 0;
  const camEnd = -(LEN - 14);
  const camLast = -(LEN - 1);
  const timeStatic = reducedMotion;

  stage.onFrame((time, dt, ptr) => {
    const tt = timeStatic ? 4 : time;
    const zp = S.zp, lp = S.lp;
    // camera lungo z: avvicinamento (zero g) → tuffo nell'esploso → volo nel lattice → dentro la luce
    let cz;
    if (lp <= 0) cz = 52 - 12 * sstep(0, 1, zp);
    else if (lp < 0.16) cz = 40 + (4 - 40) * sstep(0, 0.16, lp);
    else if (lp < 0.88) cz = 4 + (camEnd - 4) * ((lp - 0.16) / 0.72);
    else cz = camEnd + (camLast - camEnd) * Math.pow((lp - 0.88) / 0.12, 1.6);
    const damp = timeStatic ? 1 : Math.min(1, dt * 5);
    cam.z += (cz - cam.z) * damp;
    const sway = timeStatic ? 0 : 1;
    cam.x += ((ptr.sx * 1.6 + Math.sin(tt * 0.21) * 0.5) * sway - cam.x) * damp;
    cam.y += ((ptr.sy * 1.0 + Math.cos(tt * 0.17) * 0.35) * sway - cam.y) * damp;
    camera.position.set(cam.x, cam.y, cam.z);
    camera.lookAt(cam.x * 0.25, cam.y * 0.25, cam.z - 30);
    camera.rotateZ(lp * 1.25 + (timeStatic ? 0 : Math.sin(tt * 0.2) * 0.04));

    // morph, accensione, luce
    morphV = sstep(0.34, 0.6, lp);
    igniteV = sstep(0.56, 0.9, lp) * 1.08;
    heat.v = sstep(0.45, 0.8, lp);
    latMat.uniforms.uTime.value = tt;
    latMat.uniforms.uMorph.value = morphV;
    latMat.uniforms.uIgnite.value = igniteV;
    latMat.uniforms.uFlash.value = sstep(0.9, 1.0, lp) * 0.8;
    latMat.uniforms.uLightPos.value.set(Math.sin(tt * 0.7) * 2.2, Math.cos(tt * 0.5) * 2.2, cam.z - 9);
    latMat.uniforms.uLightCol.value.set(0.35 + 0.65 * heat.v, 0.5 - 0.12 * heat.v, 1.0 - 0.86 * heat.v);
    coreMat.uniforms.uHeat.value = heat.v;
    coreMat.uniforms.uVis.value = sstep(0.08, 0.3, lp) * (1 + sstep(0.85, 1, lp) * 1.4);

    // pulviscolo: puntatore proiettato a 14 unità davanti alla camera
    tmp.set(ptr.sx, ptr.sy, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(14).add(camera.position);
    dMat.uniforms.uPtr.value.copy(tmp);
    dMat.uniforms.uTime.value = tt;
    dMat.uniforms.uHeat.value = heat.v;
    fMat.uniforms.uTime.value = tt;

    // componenti: si allontanano con lo scroll e la camera ci passa in mezzo
    const dive = sstep(0, 0.16, lp);
    const e = 0.15 + 0.35 * sstep(0, 1, zp) + 1.45 * dive;
    group.visible = lp < 0.22;
    if (group.visible) {
      const baseX = isMobile ? 0 : 8.5 - 4.5 * sstep(0, 1, zp);
      const baseY = isMobile ? -3.8 + 1.2 * sstep(0, 1, zp) : 0;
      const alignY = -gapLocal * (1 + 0.6 * e) * GS;
      group.position.x = baseX * (1 - sstep(0, 0.1, lp));
      group.position.y = baseY + (alignY - baseY) * dive;
      group.rotation.y = (isMobile ? -0.15 : -0.42) * (1 - sstep(0, 1, zp) * 0.6) * (1 - dive);
      group.rotation.x = 0.06 * Math.sin(tt * 0.2);
      partMeshes.forEach((m) => {
        const u = m.userData;
        m.position.set(u.x, u.y * (1 + 0.6 * e) + Math.sin(tt * 0.5 + u.ph) * 0.14 * (0.5 + e), u.z * (1 + 3.2 * e));
        m.rotation.z = Math.sin(tt * 0.3 + u.ph) * 0.035;
        m.rotation.y = Math.sin(tt * 0.23 + u.ph * 1.3) * 0.1 * (0.6 + e * 0.4);
      });
      partUniforms.uSweep.value = ((tt * 0.16) % 1.6) - 0.3;
    }
  });

  return {
    depthMM: () => clamp01((4 - cam.z) / (4 - camLast)) * 42,
    morph: () => morphV,
    lit: () => clamp01(igniteV),
  };
}

/* =========================================================
   16. Zone del 3D: render acceso solo tra zero g e lattice (+ coda dell'hero)
   ========================================================= */
function setupGLZones() {
  const latEl = $('#lattice');
  const latSpacer = latEl.parentElement.classList.contains('pin-spacer') ? latEl.parentElement : latEl;
  ScrollTrigger.create({
    trigger: '#zerog', start: 'top bottom', endTrigger: latSpacer, end: 'bottom top',
    onToggle: (s) => { S.inGL = s.isActive; syncStage(); },
  });
  if (!reducedMotion) {
    ScrollTrigger.create({ trigger: '#zerog', start: 'top bottom', endTrigger: latSpacer, end: 'top top', onUpdate: (s) => { S.zp = s.progress; } });
  } else {
    // movimento ridotto: due pose fisse, nessuna animazione
    ScrollTrigger.create({ trigger: '#zerog', start: 'top bottom', end: 'bottom center', onToggle: (s) => { if (s.isActive) { S.zp = 0.5; S.lp = 0; } } });
    ScrollTrigger.create({ trigger: latEl, start: 'top center', end: 'bottom top', onToggle: (s) => { if (s.isActive) { S.zp = 1; S.lp = 0.64; } else if (s.direction < 0) { S.lp = 0; } } });
  }
  syncStage();
}

/* =========================================================
   17. Avvio: texture dei componenti (caricate dal loader)
   ========================================================= */
const partNames = ['upper', 'cage', 'laces', 'insole', 'plate', 'midsole'];
const partTex = {};
let partsLoaded = 0;
const partJobs = hasGL
  ? partNames.map((nm) => loadTexture(`media/part-${nm}.webp`, { srgb: false }).then((tx) => { partTex[nm] = tx; partsLoaded++; }))
  : [];
if (!hasGL) noWebGLFallback();

// sezioni attive e colore dell'HUD (creati dopo i pin, che sono già registrati sopra)
SECTIONS.forEach(([id], i) => {
  const el = document.getElementById(id);
  const tr = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
  ScrollTrigger.create({ trigger: tr, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) setSection(i); } });
});
{
  const latEl = $('#lattice');
  const sp = latEl.parentElement.classList.contains('pin-spacer') ? latEl.parentElement : latEl;
  // l'iride resta a schermo finché lo stage del lattice non è uscito: poi decide l'anatomia
  ScrollTrigger.create({ trigger: sp, start: 'bottom top+=70', onEnter: () => { latGone = true; S.light.lat = false; syncLight(); }, onLeaveBack: () => { latGone = false; S.light.lat = true; syncLight(); } });
}
ScrollTrigger.create({ trigger: '#anatomia', start: 'top top+=70', end: 'bottom top+=70', onToggle: (s) => { S.light.anat = s.isActive; syncLight(); } });
ScrollTrigger.create({ trigger: '.slide--ir', start: 'top top+=70', end: 'bottom top+=70', onToggle: (s) => { S.light.ir = s.isActive; syncLight(); } });
globalST = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { S.g = s.progress; } });
gsap.ticker.add(hudTick);
setSection(0);

function intro() {
  const tl = gsap.timeline({ delay: 0.1 });
  if (reducedMotion) {
    tl.fromTo(['.hero__intro', '.hud', '.dock'], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.05 });
    return;
  }
  const flare = $('.hero__streak').cloneNode();
  flare.classList.add('hero__streak--intro');
  $('.hero__stage').appendChild(flare);
  gsap.set(flare, { top: '62%', scaleX: 0 });
  tl.from('.wm i', {
    yPercent: () => rnd(-170, 170), xPercent: () => rnd(-90, 90), rotation: () => rnd(-60, 60), scale: 0.35, autoAlpha: 0,
    duration: 1.5, ease: 'expo.out', stagger: { each: 0.05, from: 'random' },
  }, 0)
    .to(flare, { scaleX: 1, duration: 0.55, ease: 'power3.in' }, 0.05)
    .to(flare, { xPercent: 102, duration: 0.45, ease: 'power3.in', onComplete: () => flare.remove() }, 0.6)
    .from('.hud__corner', { scale: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06 }, 0.15)
    .from(['.hero__intro .kicker', '.payoff', '.hero__lead'], { y: 22, autoAlpha: 0, duration: 0.9, stagger: 0.09, ease: 'power3.out' }, 0.45)
    .from(['.hud__brand', '.hud__tele', '.readout', '.hero__hint'], { autoAlpha: 0, y: -12, duration: 0.8, stagger: 0.07, ease: 'power3.out' }, 0.6)
    .from(['.capsule', '.dock .sound-toggle', '.dock__cta'], { y: 90, autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'expo.out' }, 0.7)
    .add(() => {
      // deriva a gravità zero delle lettere
      $$('.wm i').forEach((el) => {
        gsap.to(el, { y: rnd(-9, 9), x: rnd(-4, 4), duration: rnd(2.6, 4.2), ease: 'sine.inOut', yoyo: true, repeat: -1 });
      });
    }, 1.6);
}

/* =========================================================
   19. Rifiniture v2: ingressi sezione per sezione (solo transform, opacity, clip-path inset)
   ========================================================= */
const GLYPH = '0123456789.:/+-';
function telemetry(el, dur = 0.7) {
  // il testo arriva come una lettura di telemetria: cifre che si assestano da sinistra a destra
  const txt = el.dataset.txt || (el.dataset.txt = el.textContent);
  const nodes = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
  if (!nodes.length) return;
  const node = nodes[nodes.length - 1];
  const full = node.textContent;
  const o = { p: 0 };
  gsap.to(o, {
    p: 1, duration: dur, ease: 'none',
    onUpdate() {
      const n = Math.floor(o.p * full.length);
      let out = full.slice(0, n);
      for (let i = n; i < full.length; i++) out += full[i] === ' ' ? ' ' : GLYPH[(Math.random() * GLYPH.length) | 0];
      node.textContent = out;
    },
    onComplete() { node.textContent = full; },
  });
  return txt;
}
function buildReveals() {
  if (reducedMotion) return;
  // etichette di sezione: lettura di telemetria + esagono che ruota in posizione
  $$('.kicker--sec, .kicker--dark, .finale__copy .kicker').forEach((k) => {
    ScrollTrigger.create({ trigger: k, start: 'top 88%', once: true, onEnter: () => {
      telemetry(k);
      const d = $('.dot', k);
      if (d) gsap.fromTo(d, { rotation: -180, scale: 0 }, { rotation: 0, scale: 1, duration: 0.8, ease: 'back.out(2)' });
    } });
  });
  // drop: il titolo enorme sale lettera per lettera, le immagini si aprono dal basso
  $$('.slide__big').forEach((el) => {
    const chars = splitText(el, 'chars');
    gsap.from(chars, { yPercent: 105, rotate: 8, duration: 0.9, stagger: 0.03, ease: 'expo.out', scrollTrigger: { trigger: el.closest('.slide'), start: 'top 70%' } });
  });
  $$('.slide__media img').forEach((img) => {
    gsap.from(img, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: img, start: 'top 92%', once: true } });
  });
  gsap.from('.spec div', { x: -24, autoAlpha: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out', scrollTrigger: { trigger: '.spec', start: 'top 85%' } });
  // anatomia: gli hotspot si accendono uno dopo l'altro
  gsap.from('.viewer__spots .spot', { scale: 0, autoAlpha: 0, duration: 0.6, stagger: 0.09, ease: 'back.out(2.4)', scrollTrigger: { trigger: '.viewer', start: 'top 60%' } });
  gsap.from('.viewer__info', { y: 30, autoAlpha: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.viewer', start: 'top 55%' } });
  // registro di volo: titolo in telemetria
  ScrollTrigger.create({ trigger: '.flightlog__title', start: 'top 90%', once: true, onEnter: () => telemetry($('.flightlog__title'), 0.9) });
  gsap.from('.concept-note', { y: 20, autoAlpha: 0, duration: 0.6, scrollTrigger: { trigger: '.concept-note', start: 'top 98%' } });
}
buildReveals();

/* =========================================================
   18. LOADER v2 — sequenza di decollo: progresso reale, gravità che scende a 0.00 g,
   nido d'ape che si accende, porta d'ingresso, uscita a fessura con la scia infrarossa
   ========================================================= */
const loaderEl = $('.loader');
const waitFrame = (v, ms) => new Promise((r) => {
  if (v.readyState >= 2) return r();
  const t = setTimeout(r, ms);
  v.addEventListener('loadeddata', () => { clearTimeout(t); r(); }, { once: true });
});

function buildComb() {
  // 19 celle esagonali (raggio 2, coordinate assiali): si accendono dal centro verso l'esterno
  const svg = $('.loader__comb');
  const r = 13, cells = [];
  for (let q = -2; q <= 2; q++) {
    for (let k = Math.max(-2, -q - 2); k <= Math.min(2, -q + 2); k++) {
      const x = r * Math.sqrt(3) * (q + k / 2), y = r * 1.5 * k;
      const pts = [];
      for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 30); pts.push(`${(x + (r - 1.4) * Math.cos(a)).toFixed(2)},${(y + (r - 1.4) * Math.sin(a)).toFixed(2)}`); }
      cells.push({ ring: Math.max(Math.abs(q), Math.abs(k), Math.abs(q + k)), rnd: Math.random(), pts: pts.join(' ') });
    }
  }
  cells.sort((A, B) => A.ring - B.ring || A.rnd - B.rnd);
  svg.innerHTML = cells.map((c) => `<polygon class="cell" points="${c.pts}"/>`).join('');
  return $$('.cell', svg);
}

async function runLoader() {
  root.classList.add('is-loading');
  if (lenis) lenis.stop();
  const cells = buildComb();
  const pctEl = $('.loader__pct'), gEl = $('.loader__gval'), bar = $('.loader__bar i'), tEl = $('.loader__t');
  const sys = Object.fromEntries($$('.loader__sys li').map((li) => [li.dataset.sys, li]));
  const st = { video: reducedMotion ? 1 : 0, poster: 0, fonts: 0 };
  let finished = false, shown = 0, lit = 0;
  const t0 = performance.now();
  const setSys = (k, txt, ok) => { const li = sys[k]; const b = $('b', li); if (b.textContent !== txt) b.textContent = txt; li.classList.toggle('is-ok', !!ok); };

  if (!reducedMotion) gsap.to('.loader__glow', { opacity: 1, duration: 2.4, ease: 'sine.out' });
  const render = () => {
    const parts = hasGL ? partsLoaded / partNames.length : 1;
    const real = st.video * 0.72 + st.poster * 0.06 + parts * 0.14 + st.fonts * 0.08;
    const goal = finished ? 1 : Math.min(real, 0.99);
    shown += (goal - shown) * (finished ? 0.22 : 0.1);
    if (Math.abs(goal - shown) < 0.001) shown = goal;
    pctEl.textContent = pad(Math.round(shown * 100), 3);
    gEl.textContent = (1 - shown).toFixed(2);
    bar.style.transform = `scaleX(${shown.toFixed(4)})`;
    const want = Math.min(cells.length, Math.floor(shown * cells.length + 0.0001));
    while (lit < want) {
      const c = cells[lit++];
      c.classList.add('is-lit');
      if (!reducedMotion) gsap.fromTo(c, { scale: 0.4 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)' });
    }
    // T−: stima del tempo che manca, dal ritmo reale del download
    const el = (performance.now() - t0) / 1000;
    const eta = finished ? 0 : (shown > 0.04 ? Math.min(99.99, el * (1 - shown) / shown) : 99.99);
    tEl.textContent = pad(eta.toFixed(2), 5);
    setSys('video', st.video >= 1 ? 'OK' : `${pad(Math.round(st.video * 100), 3)} %`, st.video >= 1);
    setSys('poster', st.poster >= 1 ? 'OK' : '—', st.poster >= 1);
    setSys('parts', `${hasGL ? partsLoaded : 6}/6`, parts >= 1);
    setSys('fonts', st.fonts ? 'OK' : '—', st.fonts);
  };
  gsap.ticker.add(render);

  const fonts = (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { st.fonts = 1; });
  const jobs = [fonts, ...partJobs];
  let vJob = Promise.resolve(null), pJob = Promise.resolve(null);
  if (!reducedMotion) {
    vJob = preload([{ url: HERO_SRC }], { fonts: false, onProgress: (v) => { st.video = v; } });
    pJob = preload([{ url: HERO_POSTER }], { fonts: false, onProgress: (v) => { st.poster = v; } });
  } else {
    pJob = preload([{ url: 'media/hd/hero-end.jpg' }], { fonts: false, onProgress: (v) => { st.poster = v; } });
  }
  jobs.push(vJob, pJob);
  // rete lenta: dopo 12 s si entra comunque (il video arriva in streaming)
  await Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, 12000))]);
  if (!reducedMotion) {
    const [v, pst] = await Promise.all([Promise.race([vJob, Promise.resolve(null)]), Promise.race([pJob, Promise.resolve(null)])]);
    video.poster = (pst && pst.urls.get(HERO_POSTER)) || HERO_POSTER;
    video.src = (v && v.urls.get(HERO_SRC)) || HERO_SRC;
    video.load();
    await waitFrame(video, 3000);
  }

  // la scena 3D si costruisce ancora sotto il loader: l'uscita resta fluida
  if (hasGL) {
    try { gl = buildGL(partTex); } catch (err) { noWebGLFallback(); gl = null; }
  }
  setupGLZones();
  ScrollTrigger.refresh();
  if (activeSection >= 0) placePill($('.capsule__links a.is-active'));

  finished = true;
  await new Promise((r) => { const chk = () => (shown >= 1 && lit >= cells.length ? r() : setTimeout(chk, 50)); chk(); });
  gsap.ticker.remove(render);
  render();
  $('.loader__label').innerHTML = 'Gravità azzerata · <span class="loader__pct">100</span>%';
  loaderEl.setAttribute('aria-label', 'Decollo pronto: scegli come entrare');
  if (!reducedMotion) gsap.fromTo('.loader__comb', { scale: 1.08 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1, 0.4)' });

  await enterGate({ loader: loaderEl, track: music });
  root.classList.remove('is-loading');
  soundButton(music, { mount: $('.dock__sound'), label: 'Audio' });
}

/* uscita: tutto fluttua a gravità zero, il loader si chiude in una fessura e la scia infrarossa apre la hero */
function exitTimeline() {
  if (reducedMotion) return null;
  const tl = gsap.timeline({ paused: true });
  tl.to('.loader__enter > *', { y: -30, autoAlpha: 0, duration: 0.5, stagger: 0.05, ease: 'power2.in' }, 0);
  tl.to('.loader__label, .loader__bar', { y: -50, autoAlpha: 0, duration: 0.6, stagger: 0.05, ease: 'power2.in' }, 0.05);
  tl.to('.loader__g', { y: -120, rotation: -4, autoAlpha: 0, duration: 0.9, ease: 'power2.in' }, 0.1);
  $$('.loader__comb .cell').forEach((c) => {
    tl.to(c, { x: rnd(-60, 60), y: rnd(-90, 10), rotation: rnd(-120, 120), scale: rnd(0.3, 0.9), autoAlpha: 0, duration: rnd(0.8, 1.2), ease: 'power2.out' }, rnd(0.05, 0.35));
  });
  tl.to('.loader__sys li', { x: 40, autoAlpha: 0, duration: 0.5, stagger: 0.05, ease: 'power2.in' }, 0.1);
  tl.to('.loader__top, .loader__c', { autoAlpha: 0, duration: 0.5 }, 0.2);
  tl.to('.loader__slit', { scaleX: 1, duration: 0.45, ease: 'power3.in' }, 0.55);
  tl.add(intro, 0.95);
  tl.fromTo(loaderEl, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(49.8% 0% 49.8% 0%)', duration: 0.55, ease: 'power3.inOut' }, 0.95);
  tl.to('.loader__sky', { autoAlpha: 0, duration: 0.3 }, 1.1);
  tl.to('.loader__slit', { xPercent: 102, duration: 0.45, ease: 'power3.in' }, 1.45);
  return tl;
}

(async () => {
  await runLoader();
  await exitLoader(loaderEl, { timeline: exitTimeline() });
  if (reducedMotion) intro();
  if (lenis) lenis.start();
  ScrollTrigger.refresh();
  // HD: dopo l'ingresso il master 1080p sostituisce il video leggero allo stesso fotogramma
  if (!reducedMotion) upgradeVideo(video, HERO_HD, { delay: 900 });
})();

window.addEventListener('resize', () => {
  const a = $('.capsule__links a.is-active');
  placePill(a);
});
