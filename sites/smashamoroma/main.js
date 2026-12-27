// Smashamo — IMPACT. Lo scroll carica la pressa: tensione → impatto → crosta → fuoco.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, splitText,
  mediaReady, webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion, loadTexture,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const range = (v, a, b) => clamp((v - a) / (b - a));
const sstep = (v, a, b) => { const t = range(v, a, b); return t * t * (3 - 2 * t); };
const easeIn = (t) => t * t * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

const lenis = smoothScroll();
customCursor();
const finePointer = window.matchMedia('(pointer: fine)').matches;
if (finePointer && !isMobile) document.documentElement.classList.add('has-pointer');

const hasGL = webglAvailable();
if (!hasGL) noWebGLFallback();

/* =========================================================================
   VIDEO: sorgenti scrubbate (smorzate) — texture WebGL o <video> visibile
   ========================================================================= */
// effetti sonori (motore audio condiviso): silenziosi finché l'audio non è acceso
const sfx = (name, ...a) => window.w3dAudio?.sfx(name, ...a);

function scrubber(video, { still = 0 } = {}) {
  const o = { video, ready: false, cur: 0, target: 0, dur: 1 };
  video.pause();
  const on = () => {
    o.ready = true; o.dur = video.duration || 6;
    if (reducedMotion) { try { video.currentTime = Math.min(still, o.dur - 0.1); } catch (e) { /* noop */ } }
  };
  if (video.readyState >= 1) on(); else video.addEventListener('loadedmetadata', on, { once: true });
  o.set = (t) => { o.target = t; };
  o.setP = (p) => { o.target = clamp(p) * (o.dur - 0.06); };
  o.tick = (k = 0.3) => {
    if (!o.ready || reducedMotion) return;
    o.cur += (o.target - o.cur) * k;
    if (Math.abs(video.currentTime - o.cur) > 0.03 && !video.seeking) video.currentTime = o.cur;
  };
  return o;
}
const vHero = scrubber($('#v-hero'), { still: 0.2 });
const vSmash = scrubber($('#v-smash'), { still: 2.6 });
const vFinale = scrubber($('#v-finale'), { still: 4.6 });
const vCheese = scrubber($('.fus__video'), { still: 5.6 });
// iOS: un play/pause muto sblocca il seek dei video
[vHero, vSmash, vFinale, vCheese].forEach((s) => {
  const v = s.video; const p = v.play(); if (p && p.then) p.then(() => v.pause()).catch(() => {});
});

/* =========================================================================
   HUD + nav attiva
   ========================================================================= */
const sections = $$('main > section');
const hudN = $('.hud__n'), hudT = $('.hud__t'), hudBar = $('.hud__bar b');
const navLinks = $$('.nav__links a');
function setCurrent(sec) {
  const i = sections.indexOf(sec);
  hudN.textContent = String(i + 1).padStart(2, '0');
  hudT.textContent = sec.dataset.label || '';
  navLinks.forEach((a) => a.classList.toggle('is-on', a.getAttribute('href') === '#' + sec.id));
}

/* =========================================================================
   STATO CONDIVISO
   ========================================================================= */
const S = {
  hero: 0, smash: 0, anat: 0, fus: 0, fin: 0,
  shake: { x: 0, y: 0 },
  flash: 0,
};
let GL = null; // API della scena WebGL (se disponibile)

function shake(power = 1) {
  if (reducedMotion) return;
  const o = S.shake;
  gsap.killTweensOf(o);
  const tl = gsap.timeline();
  for (let i = 0; i < 7; i++) {
    const k = power * (1 - i / 7);
    tl.to(o, { x: (Math.random() - 0.5) * 0.03 * k, y: (Math.random() - 0.5) * 0.03 * k, duration: 0.045, ease: 'none' });
  }
  tl.to(o, { x: 0, y: 0, duration: 0.12 });
}
function flash(power = 0.7) {
  if (reducedMotion) return;
  gsap.fromTo('.fx-flash', { autoAlpha: power * 0.85 }, { autoAlpha: 0, duration: 0.55, ease: 'power2.out', overwrite: true });
}

/* =========================================================================
   1 · HERO — slam del wordmark
   ========================================================================= */
const word = $('.hero__word');
const chars = [...word.textContent].map((c) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; return s; });
word.textContent = ''; chars.forEach((c) => word.appendChild(c));
gsap.set(chars, { yPercent: -160, scaleY: 1.5, opacity: 0 });
gsap.set(['.hero__kicker', '.hero__sub', '.hero__cue'], { opacity: 0, y: 20 });
gsap.set('.hero__daje', { scale: 0, rotate: -30 });

function heroIntro() {
  if (reducedMotion) {
    gsap.set(chars, { yPercent: 0, scaleY: 1, opacity: 1 });
    gsap.set(['.hero__kicker', '.hero__sub', '.hero__cue'], { opacity: 1, y: 0 });
    gsap.set('.hero__daje', { scale: 1, rotate: -4 });
    return;
  }
  const tl = gsap.timeline({ delay: 0.25 });
  tl.to(chars, { yPercent: 0, opacity: 1, duration: 0.42, ease: 'power4.in', stagger: { each: 0.035, from: 'center' } })
    .add(() => {
      shake(1.4); flash(0.55); sfx('boom', 0.4);
      if (GL) {
        const r = word.getBoundingClientRect();
        GL.shock(0.5, 1 - (r.top + r.height * 0.7) / innerHeight, 1.2);
        GL.screenBurst(innerWidth * 0.5, r.top + r.height * 0.75, 1.3, true);
      }
    }, 0.42 + 0.035 * 4)
    .to(chars, { scaleY: 0.55, scaleX: 1.18, duration: 0.09, ease: 'power2.out', stagger: { each: 0.035, from: 'center' } }, 0.42)
    .to(chars, { scaleY: 1, scaleX: 1, duration: 0.9, ease: 'elastic.out(1, 0.32)', stagger: { each: 0.035, from: 'center' } }, 0.55)
    .to('.hero__daje', { scale: 1, rotate: -4, duration: 0.7, ease: 'back.out(2.4)' }, 0.75)
    .to(['.hero__kicker', '.hero__sub', '.hero__cue'], { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08 }, 0.8);
}

/* =========================================================================
   SEZIONI PINNATE (in ordine di pagina)
   ========================================================================= */
// HERO
const heroTL = gsap.timeline();
heroTL
  .to('.hero__word', { scaleY: 0.2, scaleX: 1.12, ease: 'power2.in', duration: 0.8 }, 0.15)
  .to(['.hero__kicker', '.hero__daje', '.hero__cue'], { autoAlpha: 0, y: -30, duration: 0.3, stagger: 0.04 }, 0.05)
  .to('.hero__sub', { autoAlpha: 0, y: 20, duration: 0.3 }, 0.1)
  .to('.hero__word', { autoAlpha: 0, duration: 0.15 }, 0.85);
ScrollTrigger.create({
  trigger: '#hero', start: 'top top', end: '+=120%', pin: true, scrub: 0.6, animation: heroTL,
  onUpdate: (st) => { S.hero = st.progress; },
});

// SMASH: impatto al 42% dello scroll
const IMPACT = 0.42;
const boomL = $$('.smash__boom span');
const countN = $$('.smash__count b');
const quotePieces = splitText($('.smash__quote'), 'words');
gsap.set(quotePieces, { yPercent: 110, opacity: 0 });
const smashTL = gsap.timeline({ defaults: { ease: 'none' } });
[[0.03, 0.15], [0.15, 0.27], [0.27, 0.41]].forEach(([a, b], i) => {
  smashTL.fromTo(countN[i], { opacity: 0, scale: 1.7 }, { opacity: 0.95, scale: 1, duration: (b - a) * 0.35, ease: 'power3.out' }, a)
    .to(countN[i], { opacity: 0, scale: 0.6, duration: (b - a) * 0.3, ease: 'power2.in' }, b - (b - a) * 0.3);
});
smashTL.fromTo(boomL, { opacity: 0, scale: 0.2, yPercent: 30, rotate: (i) => (i % 2 ? 14 : -14) },
  { opacity: 1, scale: 1, yPercent: 0, rotate: (i) => (i % 2 ? 3 : -3), duration: 0.05, ease: 'back.out(3)', stagger: 0.006 }, IMPACT)
  .to(boomL, { opacity: 0, scale: 1.5, yPercent: -20, duration: 0.08, stagger: 0.004, ease: 'power2.in' }, 0.58)
  .to(quotePieces, { yPercent: 0, opacity: 1, duration: 0.08, stagger: 0.012, ease: 'power3.out' }, 0.64)
  .to('.smash__quote', { autoAlpha: 0, y: -40, duration: 0.06 }, 0.93)
  .fromTo('.smash__gauge b', { scaleY: 0 }, { scaleY: 0.82, duration: IMPACT }, 0)
  .to('.smash__gauge b', { scaleY: 1, duration: 0.02 }, IMPACT)
  .to('.smash__gauge', { autoAlpha: 0, duration: 0.05 }, 0.9)
  .set({}, {}, 1);
let impactArmed = true;
// 3, 2, 1: un colpo sordo per numero, sempre più alto, solo scendendo
const countBeats = [0.03, 0.15, 0.27].map((p, i) => ({ p, armed: true, f: 80 + i * 22 }));
ScrollTrigger.create({
  id: 'smash', trigger: '#smash', start: 'top top', end: '+=300%', pin: true, scrub: 0.4, animation: smashTL,
  onUpdate: (st) => {
    S.smash = st.progress;
    countBeats.forEach((b) => {
      if (b.armed && st.progress >= b.p && st.direction > 0) { b.armed = false; sfx('knock', 0.32, b.f); }
      if (st.progress < b.p - 0.02) b.armed = true;
    });
    if (impactArmed && st.progress >= IMPACT && st.direction > 0) {
      impactArmed = false;
      shake(2); flash(0.8);
      sfx('boom', 0.6); gsap.delayedCall(0.12, () => sfx('sizzle', 2.6, 0.11));
      if (GL) { GL.shock(0.5, 0.42, 1.6); GL.screenBurst(innerWidth * 0.5, innerHeight * 0.62, 2, true); }
    }
    if (st.progress < IMPACT - 0.04) impactArmed = true;
  },
});
function smashTime(p) {
  // rallenta l'avvicinamento, poi il colpo e le conseguenze in tempo reale
  if (p < IMPACT) return easeIn(p / IMPACT) * 0.58 + (p / IMPACT) * 0.02;
  if (p < IMPACT + 0.03) return lerp(0.6, 1.0, (p - IMPACT) / 0.03);
  return lerp(1.0, 7.05, (p - IMPACT - 0.03) / (1 - IMPACT - 0.03));
}

// ANATOMIA (Three.js): comincia a polpetta già schiacciata (come finisce il video), senza un secondo colpo di pressa
const ANAT_P0 = 0.46;
const anatCh = $$('.anat__ch');
const anatTL = gsap.timeline({ defaults: { ease: 'none' } });
[[0.04, 0.4], [0.5, 0.76]].forEach(([a, b], i) => {
  anatTL.fromTo(anatCh[i], { autoAlpha: 0, x: -40 }, { autoAlpha: 1, x: 0, duration: 0.03, ease: 'power3.out' }, a)
    .to(anatCh[i], { autoAlpha: 0, x: 40, duration: 0.025, ease: 'power2.in' }, b - 0.025);
});
anatTL.fromTo('.anat__head', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, 0.02)
  .to('.anat__head', { autoAlpha: 0, duration: 0.04 }, 0.8)
  .set({}, {}, 1);
let anatImpact = true, anatLand = true;
ScrollTrigger.create({
  id: 'anat', trigger: '#anatomia', start: 'top top', end: '+=340%', pin: true, scrub: 0.5, animation: anatTL,
  onUpdate: (st) => {
    S.anat = st.progress;
    if (GL) GL.anatEvents(st);
  },
});

// FUSIONE (video HTML con maschera + crepa)
const fusA = splitText($('.fus__line--a'), 'words');
const fusB = splitText($('.fus__line--b'), 'words');
// alone dei fulmini: tratti larghi semitrasparenti invece di drop-shadow (filtro ridisegnato a ogni frame)
const boltSvg = $('.fus__bolts');
const boltCore = $$('path', boltSvg);
['glow', 'glow2'].forEach((cls) => {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  boltCore.forEach((p) => { const q = p.cloneNode(); q.setAttribute('class', cls); g.appendChild(q); });
  boltSvg.insertBefore(g, boltSvg.firstChild);
});
const bolts = $$('.fus__bolts path');
bolts.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
const boltGroups = boltCore.map((p, i) => bolts.filter((q, k) => k % boltCore.length === i));
const fusTL = gsap.timeline({ defaults: { ease: 'none' } });
fusTL.fromTo('.fus__mask', { clipPath: 'circle(0% at 50% 55%)' }, { clipPath: 'circle(80% at 50% 55%)', duration: 0.3, ease: 'power2.in' }, 0)
  .fromTo('.fus__video', { scale: 1.35 }, { scale: 1.02, duration: 0.7 }, 0)
  .fromTo(fusA, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.08, stagger: 0.02, ease: 'power3.out' }, 0.16)
  .fromTo(fusB, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.08, stagger: 0.02, ease: 'power3.out' }, 0.3)
  .to('.fus__note', { opacity: 1, duration: 0.06 }, 0.44)
  .to(boltGroups, { strokeDashoffset: 0, duration: 0.09, stagger: 0.015, ease: 'power2.in' }, 0.66)
  .to([fusA, fusB, '.fus__note'].flat(), { opacity: 0, duration: 0.05 }, 0.8)
  // la crepa si apre: due lastre con bordo frastagliato statico, animate solo in scaleY (niente clip-path animato)
  .fromTo('.fus__red', { scaleY: 0, autoAlpha: 1 }, { scaleY: 1, autoAlpha: 1, duration: 0.16, ease: 'power2.inOut', immediateRender: false }, 0.82)
  .to('.fus__bolts', { opacity: 0, duration: 0.05 }, 0.9)
  .set({}, {}, 1);
let fusBolt = true;
ScrollTrigger.create({
  id: 'fus', trigger: '#fusione', start: 'top top', end: '+=240%', pin: true, scrub: 0.5, animation: fusTL,
  onUpdate: (st) => {
    S.fus = st.progress;
    if (fusBolt && st.progress > 0.74 && st.direction > 0) { fusBolt = false; flash(0.6); }
    if (st.progress < 0.7) fusBolt = true;
  },
});

// MENU: binario orizzontale pinnato
const rail = $('.menu__rail');
const railDist = () => Math.max(0, rail.scrollWidth - innerWidth);
gsap.to(rail, {
  x: () => -railDist(), ease: 'none',
  scrollTrigger: { trigger: '#menu', start: 'top top', end: () => '+=' + railDist(), pin: true, scrub: 0.7, invalidateOnRefresh: true },
});
const cards = $$('.card');
const cardBase = cards.map((c, i) => (i % 2 ? 1.6 : -2));
let cardX = [], cardW = [], menuOn = false;
const measureCards = () => { cardX = cards.map((c) => c.offsetLeft); cardW = cards.map((c) => c.offsetWidth); };
measureCards();
ScrollTrigger.addEventListener('refresh', measureCards);
ScrollTrigger.create({ trigger: '#menu', start: 'top bottom', end: 'bottom top', onToggle: (st) => { menuOn = st.isActive; } });

// GIRO: mazzo di poster che si schiantano
const posters = $$('.poster');
const gis = $$('.gi');
const dots = $$('.giro__dots li');
const STEPS = posters.length;
posters.forEach((p, i) => gsap.set(p, { rotate: (i % 2 ? 1 : -1) * (2 + (i * 1.7) % 3), zIndex: i }));
gsap.set(posters.slice(1), { yPercent: -150, scale: 1.25, opacity: 0 });
const giroTL = gsap.timeline({ defaults: { ease: 'none' } });
posters.slice(1).forEach((p, j) => {
  const at = (j + 1) / STEPS - 0.06;
  giroTL.to(p, { yPercent: 0, scale: 1, opacity: 1, duration: 0.05, ease: 'power4.in' }, at)
    .to(posters[j].querySelector('.poster__shade'), { opacity: 0.55, duration: 0.04 }, at + 0.02);
});
giroTL.set({}, {}, 1);
let giroStep = 0;
function setGiro(i) {
  if (i === giroStep) return;
  const prev = gis[giroStep];
  giroStep = i;
  gis.forEach((g, k) => g.classList.toggle('is-on', k === i));
  dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
  sfx('knock', 0.22, 130);
  if (!reducedMotion) {
    gsap.fromTo(gis[i].children, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: 'power3.out', overwrite: true });
    if (prev) gsap.set(prev.children, { clearProps: 'all' });
    gsap.fromTo('.giro__deck', { scale: 0.95, x: -6 }, { scale: 1, x: 0, duration: 0.8, ease: 'elastic.out(1, 0.35)', overwrite: true });
  }
}
dots[0].classList.add('is-on');
ScrollTrigger.create({
  trigger: '#giro', start: 'top top', end: () => '+=' + innerHeight * 0.7 * STEPS, pin: true, scrub: 0.5, animation: giroTL,
  onUpdate: (st) => setGiro(Math.min(STEPS - 1, Math.floor(st.progress * STEPS + 0.1))),
});

// FINALE
const finA = splitText($('.fin__l1'), 'words');
const finB = splitText($('.fin__l2'), 'words');
const finTL = gsap.timeline({ defaults: { ease: 'none' } });
finTL.fromTo(finA, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.08, stagger: 0.025, ease: 'power3.out' }, 0.04)
  .fromTo(finB, { yPercent: 110, opacity: 0, scale: 1.3 }, { yPercent: 0, opacity: 1, scale: 1, duration: 0.08, stagger: 0.025, ease: 'back.out(2)' }, 0.2)
  .to('.fin__claim', { autoAlpha: 0, yPercent: -40, scale: 0.85, duration: 0.1, ease: 'power2.in' }, 0.48)
  .fromTo('.fin__card', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.12, ease: 'power3.out' }, 0.58)
  .set({}, {}, 1);
let finBolts = [0.22, 0.5].map((p) => ({ p, armed: true }));
ScrollTrigger.create({
  id: 'fin', trigger: '#finale', start: 'top top', end: '+=220%', pin: true, scrub: 0.5, animation: finTL,
  onUpdate: (st) => {
    S.fin = st.progress;
    finBolts.forEach((b) => {
      if (b.armed && st.progress > b.p && st.direction > 0) { b.armed = false; flash(0.45); sfx('zap'); if (GL) GL.bolt(); }
      if (st.progress < b.p - 0.05) b.armed = true;
    });
  },
});

// HUD per sezione (dopo i pin, così le posizioni tengono conto degli spacer)
sections.forEach((sec) => ScrollTrigger.create({
  trigger: sec, start: 'top 50%', end: 'bottom 50%',
  onToggle: (st) => { if (st.isActive) setCurrent(sec); },
}));
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (st) => { hudBar.style.transform = `scaleX(${st.progress.toFixed(3)})`; } });

autoReveal($('#locale'));

// video lontani: preload=metadata finché la sezione non si avvicina
function warm(v) { if (v.preload !== 'auto') { v.preload = 'auto'; v.load(); } }
ScrollTrigger.create({ trigger: '#anatomia', start: 'top bottom', once: true, onEnter: () => warm(vCheese.video) });
ScrollTrigger.create({ trigger: '#giro', start: 'top bottom', once: true, onEnter: () => warm(vFinale.video) });

/* =========================================================================
   MARQUEE reattivi alla velocità + carte del menu + tilt
   ========================================================================= */
const marqs = $$('.marq__track').map((t, i) => {
  t.innerHTML += t.innerHTML;
  return { t, x: 0, dir: i === 1 ? 1 : -1, base: i === 2 ? 60 : 45, half: 0, on: false };
});
// i marquee si muovono solo quando sono a schermo
const marqIO = new IntersectionObserver((es) => es.forEach((e) => { const m = marqs.find((q) => q.t.parentElement === e.target); if (m) m.on = e.isIntersecting; }));
marqs.forEach((m) => marqIO.observe(m.t.parentElement));
const measureMarq = () => marqs.forEach((m) => { m.half = m.t.scrollWidth / 2; });
window.addEventListener('resize', measureMarq);
document.fonts && document.fonts.ready.then(measureMarq);
measureMarq();
let vel = 0;
if (lenis) lenis.on('scroll', (e) => { vel = e.velocity || 0; });
else window.addEventListener('scroll', () => { /* velocità stimata */ }, { passive: true });
let lastY = scrollY;
gsap.ticker.add((time, dtMs) => {
  const dt = Math.min(dtMs / 1000, 0.05);
  if (!lenis) { vel = (scrollY - lastY) / Math.max(dt, 0.001) / 60; lastY = scrollY; }
  if (!reducedMotion) {
    marqs.forEach((m) => {
      if (!m.on) return;
      const half = m.half || 1;
      m.x += m.dir * (m.base + Math.abs(vel) * 28) * dt;
      if (m.x < -half) m.x += half; if (m.x > 0) m.x -= half;
      m.t.style.transform = `translate3d(${m.x.toFixed(1)}px,0,0) skewX(${clamp(-vel * 0.6, -12, 12).toFixed(2)}deg)`;
    });
  }
  // carte: atterrano entrando nel binario (posizioni dal binario, senza leggere il layout a ogni frame)
  if (!menuOn) return;
  const W = innerWidth;
  const rx = gsap.getProperty(rail, 'x');
  cards.forEach((c, i) => {
    const left = cardX[i] + rx, right = left + cardW[i];
    if (right < -50 || left > W + 200) return;
    const r = { left };
    const f = reducedMotion ? 1 : easeOut(clamp((W - r.left) / (W * 0.38)));
    c.style.transform = `translateY(${((1 - f) * -90 + (i % 2 ? 16 : 0)).toFixed(1)}px) rotate(${(cardBase[i] + (1 - f) * (i % 2 ? 14 : -14)).toFixed(2)}deg) scale(${(1 + (1 - f) * 0.12).toFixed(3)}, ${(1 - (1 - f) * 0.12).toFixed(3)})`;
  });
});

if (finePointer && !reducedMotion) {
  $$('[data-tilt]').forEach((el) => {
    const base = getComputedStyle(el).transform;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `${base === 'none' ? '' : base} perspective(800px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) scale(1.02)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

/* =========================================================================
   WEBGL
   ========================================================================= */
function hash3(x, y, z) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
function vnoise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz);
  let v = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) {
    v += hash3(ix + a, iy + b, iz + c) * (a ? ux : 1 - ux) * (b ? uy : 1 - uy) * (c ? uz : 1 - uz);
  }
  return v;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const NOISE_GLSL = /* glsl */`
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y); }
  float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * noise(p); p *= 2.03; a *= .5; } return v; }
  float fbm3(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 3; i++){ v += a * noise(p); p *= 2.03; a *= .5; } return v + .047; }
`;

/* Risoluzione adattiva: se il canvas renderizzato non regge (~40 fps medi su 1 s), scende la densità di pixel
   a gradini fino a `min`× quella di partenza; se torna largo, risale. Su hardware buono non cambia nulla. */
function adaptiveResolution(stage, { min = 0.6, isOn = () => true, onChange = null } = {}) {
  const r = stage.renderer, base = r.getPixelRatio();
  let k = 1, acc = 0, n = 0, last = performance.now(), cool = 0;
  stage.onFrame(() => {
    const now = performance.now(), d = now - last; last = now;
    if (!isOn() || d > 5000) { acc = 0; n = 0; return; }
    acc += d; n++;
    if (acc < 1000) return;
    const avg = acc / n; acc = 0; n = 0;
    if (cool > 0) { cool--; return; }
    let nk = k;
    if (avg > 25) nk = Math.max(min, k - (avg > 50 ? 0.2 : 0.1));
    else if (avg < 15 && k < 1) nk = Math.min(1, k + 0.1);
    if (Math.abs(nk - k) < 0.01) return;
    k = nk; r.setPixelRatio(base * k); stage.resize(); if (onChange) onChange(k); cool = 2;
  });
}

function buildGL() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 2.6, 7.5], clearColor: 0x0b0706, clearAlpha: 1, exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  const canvas = renderer.domElement;
  scene.add(camera);
  const PR = renderer.getPixelRatio();
  const BG_DARK = new THREE.Color(0x0b0706), BG_FIRE = new THREE.Color(0x9c0010);
  scene.fog = new THREE.Fog(0x0b0706, 9, 24);
  const BGU = { uFire: { value: 0 }, uTop: { value: 0 } };
  const bgQuad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: BGU, depthWrite: false, depthTest: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */`uniform float uFire, uTop; varying vec2 vUv;
      void main(){ float r = length((vUv - vec2(.5, .42)) * vec2(1.6, 1.)); float k = smoothstep(.95, .0, r);
        vec3 dark = mix(vec3(.02, .012, .01), vec3(.16, .05, .025), k);
        vec3 fire = mix(vec3(.2, .0, .01), vec3(.95, .04, .06), k);
        gl_FragColor = vec4(mix(dark, fire, uFire), 1.); }`,
  }));
  bgQuad.position.z = -90; bgQuad.renderOrder = -100; bgQuad.frustumCulled = false;
  camera.add(bgQuad);

  /* ---------- schermo video (figlio della camera) ---------- */
  const SZ = 10;
  const mkVT = (v) => {
    const t = new THREE.VideoTexture(v);
    t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
    v.addEventListener('seeked', () => { t.needsUpdate = true; });
    v.addEventListener('loadeddata', () => { t.needsUpdate = true; });
    return t;
  };
  const tex = { hero: mkVT(vHero.video), smash: mkVT(vSmash.video), finale: mkVT(vFinale.video) };
  const U = {
    uTex: { value: tex.hero }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) }, uVidAspect: { value: 16 / 9 },
    uTime: { value: 0 }, uShockT: { value: 9 }, uShockAmp: { value: 0 }, uShockC: { value: new THREE.Vector2(0.5, 0.5) },
    uBurn: { value: 0 }, uFlash: { value: 0 }, uRGB: { value: 0.0015 }, uHeat: { value: 1 }, uZoom: { value: 1 },
    uDark: { value: 0 }, uOff: { value: new THREE.Vector2() }, uOpacity: { value: 1 }, uBolt: { value: 0 },
  };
  // Lo shader del video (onda d'urto, haze, burn) gira in un render target a risoluzione ridotta
  // (0.6× desktop, 0.75× mobile) e viene poi steso sullo schermo con un solo campionamento.
  const screenMat = new THREE.ShaderMaterial({
    uniforms: U, blending: THREE.NoBlending, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy * 2., 0., 1.); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uTex; uniform vec2 uRes, uShockC, uOff; uniform float uVidAspect, uTime, uShockT, uShockAmp, uBurn, uFlash, uRGB, uHeat, uZoom, uDark, uOpacity, uBolt;
      varying vec2 vUv;
      ${NOISE_GLSL}
      void main(){
        float sa = uRes.x / uRes.y;
        vec2 uv = vUv;
        vec2 s = sa > uVidAspect ? vec2(1., uVidAspect / sa) : vec2(sa / uVidAspect, 1.);
        vec2 p = (uv - .5) * s / uZoom + .5 + uOff;
        vec2 d = uv - uShockC; d.x *= sa;
        float dist = length(d);
        float r = uShockT * 1.25;
        float ring = exp(-pow((dist - r) * 8., 2.)) * uShockAmp * exp(-uShockT * 1.3);
        vec2 dir = dist > 1e-4 ? d / dist : vec2(0.);
        dir.x /= sa;
        p -= dir * ring * .055;
        float hz = (fbm3(vec2(uv.x * 5., uv.y * 3. - uTime * 1.2)) - .5) * uHeat * .01 * smoothstep(.9, .2, uv.y);
        p += vec2(hz, hz * .5);
        p = clamp(p, .001, .999);
        float ca = uRGB + ring * .02;
        vec3 col;
        col.r = texture2D(uTex, p + dir * ca).r;
        col.g = texture2D(uTex, p).g;
        col.b = texture2D(uTex, p - dir * ca).b;
        col += vec3(1., .55, .12) * ring * .45;
        if (uBolt > .001) col += vec3(1., .78, .2) * uBolt * (.35 + .65 * smoothstep(.2, .9, fbm3(uv * 3. + uTime)));
        col = mix(col, vec3(1., .86, .55), uFlash * .45);
        float vig = smoothstep(1.3, .3, length((uv - .5) * vec2(sa, 1.) * .9));
        col *= mix(1., vig, .5 + uDark * .4) * (1. - uDark * .5);
        float a = 1., edge = 0.;
        if (uBurn > .001) {
          float n = fbm(uv * vec2(sa, 1.) * 3.2 + 7.);
          float th = uBurn * 1.3 - .12;
          a = smoothstep(th - .015, th + .015, n);
          edge = (1. - smoothstep(0., .05, abs(n - th))) * (1. - step(.999, uBurn));
          col = mix(col, vec3(1., .55, .1) * 1.6, edge);
        }
        gl_FragColor = vec4(col, max(a, edge) * uOpacity);
      }`,
  });
  const RT_SCALE = isMobile ? 0.75 : 0.6;
  const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const rtScene = new THREE.Scene(), rtCam = new THREE.Camera();
  const rtQuad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), screenMat); rtQuad.frustumCulled = false; rtScene.add(rtQuad);
  const compMat = new THREE.ShaderMaterial({
    uniforms: { tRT: { value: rt.texture } }, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */`uniform sampler2D tRT; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tRT, vUv); }`,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), compMat);
  screen.position.z = -SZ; screen.renderOrder = 10; screen.frustumCulled = false;
  camera.add(screen);
  function fitScreen() {
    const h = 2 * SZ * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    screen.scale.set(h * camera.aspect, h, 1);
    const hb = 2 * 90 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    bgQuad.scale.set(hb * camera.aspect * 1.1, hb * 1.1, 1);
    U.uRes.value.set(innerWidth, innerHeight);
    const pr = renderer.getPixelRatio();
    rt.setSize(Math.max(2, Math.round(innerWidth * pr * RT_SCALE)), Math.max(2, Math.round(innerHeight * pr * RT_SCALE)));
  }
  fitScreen(); stage.onResize(fitScreen);

  /* ---------- scintille GPU (esplosioni) ---------- */
  function makeBurst(count, { size = 14, life = 1.2, grav = 4, colA = 0xfff1a8, colB = 0xff5a10 } = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('aVel', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(count).map(() => Math.random()), 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 99 }, uOrigin: { value: new THREE.Vector3() }, uSize: { value: size }, uLife: { value: life }, uGrav: { value: grav }, uPR: { value: PR }, uA: { value: new THREE.Color(colA) }, uB: { value: new THREE.Color(colB) }, uPow: { value: 1 } },
      vertexShader: /* glsl */`
        uniform float uT, uSize, uLife, uGrav, uPR, uPow; uniform vec3 uOrigin;
        attribute vec3 aVel; attribute float aSeed; varying float vA; varying float vS;
        void main(){
          float t = uT;
          float L = uLife * (.45 + aSeed * .8);
          float k = clamp(t / L, 0., 1.);
          float drag = (1. - exp(-t * 2.2)) / 2.2;
          vec3 p = uOrigin + aVel * uPow * drag * 1.6 + vec3(0., -uGrav * t * t * .5, 0.);
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          vA = (1. - k) * step(k, .999);
          vS = aSeed;
          gl_PointSize = uSize * (.35 + aSeed) * (1. - k * .5) * uPR * (8. / max(.5, -mv.z));
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uA, uB; varying float vA; varying float vS;
        void main(){ vec2 c = gl_PointCoord - .5; float d = length(c); float m = smoothstep(.5, 0., d); m *= m;
          vec3 col = mix(uA, uB, vS); gl_FragColor = vec4(col * m * vA * 1.6, m * vA); }`,
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false; pts.renderOrder = 12;
    pts.userData.t = 99;
    pts.fire = (origin, power, velFn) => {
      const v = g.attributes.aVel.array;
      for (let i = 0; i < count; i++) { const o = velFn(i); v[i * 3] = o[0]; v[i * 3 + 1] = o[1]; v[i * 3 + 2] = o[2]; }
      g.attributes.aVel.needsUpdate = true;
      m.uniforms.uOrigin.value.copy(origin); m.uniforms.uPow.value = power; pts.userData.t = 0;
    };
    pts.tick = (dt) => { pts.userData.t += dt; m.uniforms.uT.value = pts.userData.t; pts.visible = pts.userData.t < m.uniforms.uLife.value * 1.4; };
    return pts;
  }
  const NB = isMobile ? 160 : 420;
  const screenBursts = [0, 1, 2].map(() => { const b = makeBurst(NB, { size: isMobile ? 10 : 13, life: 1.3, grav: 2.2 }); b.material.depthTest = false; camera.add(b); return b; });
  let sbI = 0;
  const worldBursts = [makeBurst(isMobile ? 260 : 700, { size: 12, life: 1.5, grav: 5.5 }), makeBurst(isMobile ? 120 : 300, { size: 9, life: 1.1, grav: 7, colA: 0xffe0b0, colB: 0xffa040 })];
  worldBursts.forEach((b) => scene.add(b));

  /* ---------- braci che salgono (camera) ---------- */
  const EC = isMobile ? 70 : 170;
  const eg = new THREE.BufferGeometry();
  eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(EC * 3), 3));
  eg.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(EC * 3).map(() => Math.random()), 3));
  const emberMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uA: { value: 0.8 }, uPR: { value: PR }, uAsp: { value: innerWidth / innerHeight } },
    vertexShader: /* glsl */`
      uniform float uTime, uPR, uAsp; attribute vec3 aSeed; varying float vF;
      void main(){
        float H = 6.;
        float y = mod(aSeed.y * H + uTime * (.25 + aSeed.z * .45), H) - H * .5;
        float x = (aSeed.x - .5) * H * uAsp + sin(uTime * (.6 + aSeed.z) + aSeed.y * 20.) * .25;
        vec4 mv = modelViewMatrix * vec4(x, y, -8. + aSeed.z * 2., 1.);
        gl_Position = projectionMatrix * mv;
        vF = smoothstep(-H * .5, -H * .2, y) * (1. - smoothstep(H * .2, H * .5, y)) * (.4 + .6 * sin(uTime * 3. + aSeed.x * 40.) * .5 + .3);
        gl_PointSize = (2. + aSeed.z * 5.) * uPR;
      }`,
    fragmentShader: /* glsl */`
      uniform float uA; varying float vF;
      void main(){ float d = length(gl_PointCoord - .5); float m = smoothstep(.5, 0., d);
        gl_FragColor = vec4(vec3(1., .55, .15) * m * vF * uA * 1.5, m * vF * uA); }`,
  });
  const embers = new THREE.Points(eg, emberMat);
  embers.frustumCulled = false; embers.renderOrder = 11;
  camera.add(embers);

  /* ---------- mondo 3D: piastra, polpetta, pressa ---------- */
  const world = new THREE.Group();
  scene.add(world);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#050202'); gr.addColorStop(0.42, '#2a1810'); gr.addColorStop(0.5, '#f0c8a0'); gr.addColorStop(0.56, '#4a2014'); gr.addColorStop(1, '#0a0302');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sp = g.createRadialGradient(w * 0.3, h * 0.3, 0, w * 0.3, h * 0.3, 70); sp.addColorStop(0, 'rgba(255,220,160,1)'); sp.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = sp; g.fillRect(0, 0, w, h);
    const sp2 = g.createRadialGradient(w * 0.78, h * 0.36, 0, w * 0.78, h * 0.36, 90); sp2.addColorStop(0, 'rgba(255,40,10,1)'); sp2.addColorStop(1, 'rgba(255,0,0,0)');
    g.fillStyle = sp2; g.fillRect(0, 0, w, h);
  });
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  const env = pmrem.fromEquirectangular(envTex).texture;
  scene.environment = env;

  scene.add(new THREE.HemisphereLight(0xffe6d0, 0x2a120a, 0.9));
  const key = new THREE.DirectionalLight(0xffe0c0, 2.6); key.position.set(-4, 6, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff6a3a, 1.8); rim.position.set(3, 3, -6); scene.add(rim);
  const topL = new THREE.DirectionalLight(0xfff0dc, 0); topL.position.set(0.5, 10, 1.5); scene.add(topL);

  const loadT = (url, srgb = true, rep = 1) => loadTexture(url, { srgb }).then((t) => {
    if (t && rep !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); }
    return t;
  });

  const griddleMat = new THREE.MeshStandardMaterial({ color: 0x8a8580, roughness: 0.5, metalness: 0.75, envMapIntensity: 0.6 });
  const griddle = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), griddleMat);
  griddle.rotation.x = -Math.PI / 2;
  world.add(griddle);

  // polpetta → disco a pizzo (morph target)
  const R = 2.3;
  const sg = new THREE.SphereGeometry(1, isMobile ? 110 : 170, isMobile ? 70 : 110);
  sg.rotateZ(Math.PI / 2); // poli della sfera sul bordo del disco, non al centro
  const pos = sg.attributes.position;
  const flat = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const { x, y, z } = v;
    const th = Math.atan2(z, x);
    const lace = 1 + 0.06 * Math.sin(3 * th + 1.3) + 0.045 * Math.sin(7 * th + 0.4) + 0.03 * Math.sin(13 * th + 2.1) + 0.022 * Math.sin(29 * th + 0.7) + 0.05 * (vnoise(Math.cos(th) * 4 + 9, Math.sin(th) * 4, 1) - 0.5);
    const Rt = R * lace;
    const phi = Math.acos(clamp(Math.abs(y), 0, 1));
    const rr = Rt * Math.pow(phi / (Math.PI / 2), 0.85);
    const fx = Math.cos(th) * rr, fz = Math.sin(th) * rr;
    const top = 0.19 + 0.05 * (vnoise(fx * 2.2, fz * 2.2, 3) - 0.5);
    const hTop = top * (1 - 0.8 * Math.pow(rr / Rt, 5));
    const fy = lerp(0.004, hTop, sstep(y, -0.2, 0.2));
    flat[i * 3] = fx; flat[i * 3 + 1] = fy; flat[i * 3 + 2] = fz;
    // palla irregolare, appoggiata sulla piastra
    const n = 1 + 0.07 * (vnoise(x * 3 + 5, y * 3, z * 3) - 0.5) + 0.04 * (vnoise(x * 9, y * 9 + 2, z * 9) - 0.5);
    let by = y * n * 0.8 + 0.76;
    if (by < 0.02) by = 0.02 + (by - 0.02) * 0.1;
    pos.setXYZ(i, x * n * 1.05, by, z * n * 1.05);
  }
  sg.computeVertexNormals();
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.BufferAttribute(flat, 3));
  fg.setIndex(sg.index);
  fg.computeVertexNormals();
  {
    const fn = fg.attributes.normal, sp0 = new THREE.SphereGeometry(1, isMobile ? 110 : 170, isMobile ? 70 : 110).rotateZ(Math.PI / 2).attributes.position;
    for (let i = 0; i < fn.count; i++) {
      const y = sp0.getY(i); const k = sstep(Math.abs(y), 0.25, 0.55);
      const nx = lerp(fn.getX(i), 0, k), ny = lerp(fn.getY(i), Math.sign(y), k), nz = lerp(fn.getZ(i), 0, k);
      const l = Math.hypot(nx, ny, nz) || 1; fn.setXYZ(i, nx / l, ny / l, nz / l);
    }
  }
  sg.morphAttributes.position = [fg.attributes.position];
  sg.morphAttributes.normal = [fg.attributes.normal];

  const MU = { uCrust: { value: 0 }, uCrustMap: { value: null }, uR: { value: R } };
  const meatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.0, envMapIntensity: 0.3 });
  meatMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, MU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPl; varying vec2 vRaw;')
      .replace('#include <morphtarget_vertex>', '#include <morphtarget_vertex>\nvPl = transformed.xz;\nvRaw = vec2(.5 + position.x / 2.3, .04 + clamp(position.y / 1.56, 0., 1.) * .8);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vPl; varying vec2 vRaw; uniform float uCrust, uR; uniform sampler2D uCrustMap;\n${NOISE_GLSL}`)
      .replace('#include <map_fragment>', `
        vec4 rawC = texture2D(map, vRaw);
        vec4 crC = texture2D(uCrustMap, vPl * (0.4 / uR) + .5);
        float rr = clamp(length(vPl) / uR, 0., 1.);
        float nz = fbm(vPl * 2.3 + 3.);
        float brown = smoothstep(0., .22, uCrust * 1.7 - (1. - rr) * .9 - nz * .3);
        vec3 crust = mix(vec3(.14, .065, .03), crC.rgb, crC.a);
        diffuseColor.rgb *= mix(rawC.rgb, crust, brown);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .74, brown);')
      ;
  };
  const meat = new THREE.Mesh(sg, meatMat);
  meat.morphTargetInfluences = [0];
  const pivot = new THREE.Group(); // per il flip
  pivot.position.y = 0.1; meat.position.y = -0.1;
  pivot.add(meat); world.add(pivot);
  const shadowTex = canvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(0.55, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = 0.006; world.add(contact);

  const steel = new THREE.MeshStandardMaterial({ color: 0xcfcac4, metalness: 0.92, roughness: 0.28, envMapIntensity: 1.1 });
  const press = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.75, 0.4, 96), steel);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 0.3, 48), steel); collar.position.y = 0.35;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 9, 32), steel); rod.position.y = 4.9;
  press.add(plate, collar, rod); world.add(press);

  // anello d'urto sulla piastra
  const ringTex = canvasTex(256, 256, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, w * 0.3, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,200,80,0)'); gr.addColorStop(0.75, 'rgba(255,190,60,.9)'); gr.addColorStop(0.86, 'rgba(255,90,20,.6)'); gr.addColorStop(1, 'rgba(255,40,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.userData.t = 9;
  world.add(ring);

  // goccioline che sfrigolano sul bordo
  const SC = isMobile ? 110 : 260;
  const szg = new THREE.BufferGeometry();
  szg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SC * 3), 3));
  szg.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(SC * 3).map(() => Math.random()), 3));
  const sizzleMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOn: { value: 0 }, uR: { value: R }, uPR: { value: PR } },
    vertexShader: /* glsl */`
      uniform float uTime, uOn, uR, uPR; attribute vec3 aSeed; varying float vA;
      void main(){
        float ph = fract(uTime * (1.4 + aSeed.z * 1.8) + aSeed.y);
        float a = aSeed.x * 6.2831;
        float rad = uR * (.82 + aSeed.y * .4) + ph * .25 * aSeed.z;
        float hop = sin(ph * 3.1416) * (.15 + aSeed.z * .5);
        vec4 mv = modelViewMatrix * vec4(cos(a) * rad, .12 + hop, sin(a) * rad, 1.);
        gl_Position = projectionMatrix * mv;
        vA = sin(ph * 3.1416) * uOn;
        gl_PointSize = (3. + aSeed.z * 6.) * uPR * (6. / -mv.z);
      }`,
    fragmentShader: /* glsl */`varying float vA; void main(){ float d = length(gl_PointCoord - .5); float m = smoothstep(.5, 0., d);
      gl_FragColor = vec4(vec3(1., .78, .45) * m * vA * 1.4, m * vA); }`,
  });
  const sizzle = new THREE.Points(szg, sizzleMat); sizzle.frustumCulled = false; world.add(sizzle);

  // fumo
  const smokeTex = canvasTex(128, 128, (g, w) => {
    for (let i = 0; i < 26; i++) {
      const x = w / 2 + (Math.random() - 0.5) * w * 0.4, y = w / 2 + (Math.random() - 0.5) * w * 0.4, r = w * (0.12 + Math.random() * 0.2);
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,235,220,.16)'); gr.addColorStop(1, 'rgba(255,235,220,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    }
  });
  const smokes = Array.from({ length: isMobile ? 6 : 12 }, (_, i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0, color: 0xffc8a0 }));
    sp.userData = { seed: Math.random(), a: (i / 12) * Math.PI * 2, r: 0.6 + Math.random() * 1.6 };
    world.add(sp); return sp;
  });

  Promise.all([loadT('media/tex/griddle.jpg', true, 6), loadT('media/tex/raw.jpg'), loadT('media/tex/patty.webp')]).then(([g, r, p]) => {
    if (g) { griddleMat.map = g; griddleMat.needsUpdate = true; }
    if (r) { meatMat.map = r; meatMat.needsUpdate = true; }
    if (p) MU.uCrustMap.value = p;
    // shader e texture del mondo 3D preparati subito (non al primo ingresso nell'anatomia: niente scatto)
    [g, r, p].forEach((t) => { if (t) renderer.initTexture(t); });
    const wv = world.visible; world.visible = true;
    try { renderer.compile(scene, camera); renderer.compile(rtScene, rtCam); } catch (e) { /* noop */ }
    world.visible = wv;
  });
  // densità di pixel adattiva (solo mentre il canvas renderizza davvero)
  adaptiveResolution(stage, { min: 0.6, isOn: () => canvas.style.visibility !== 'hidden', onChange: () => {
    const pr = renderer.getPixelRatio();
    scene.traverse((o) => { const u = o.material && o.material.uniforms; if (u && u.uPR) u.uPR.value = pr; });
  } });

  /* ---------- eventi ---------- */
  const tmp = new THREE.Vector3();
  function shock(x, y, amp = 1) { if (reducedMotion) return; U.uShockC.value.set(x, y); U.uShockT.value = 0; U.uShockAmp.value = amp; }
  function screenBurst(px, py, power = 1, big = false) {
    if (reducedMotion) return;
    const z = 7.5;
    const hh = z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    tmp.set(((px / innerWidth) * 2 - 1) * hh * camera.aspect, (1 - (py / innerHeight) * 2) * hh, -z);
    const b = screenBursts[sbI++ % screenBursts.length];
    b.fire(tmp, power, () => {
      const a = Math.random() * Math.PI * 2, s = (big ? 1.2 : 0.6) + Math.random() * (big ? 3.6 : 1.8);
      return [Math.cos(a) * s * 1.2, Math.abs(Math.sin(a)) * s * 0.9 + (big ? 0.6 : 0.3), (Math.random() - 0.5) * 2];
    });
  }
  function worldImpact(power = 1) {
    if (reducedMotion) return;
    worldBursts[0].fire(tmp.set(0, 0.2, 0), power, () => {
      const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 5;
      return [Math.cos(a) * s, 1 + Math.random() * 4.5, Math.sin(a) * s];
    });
    worldBursts[1].fire(tmp.set(0, 0.2, 0), power, () => {
      const a = Math.random() * Math.PI * 2, s = 2.6 + Math.random() * 2;
      return [Math.cos(a) * s, 0.5 + Math.random() * 2.5, Math.sin(a) * s];
    });
    ring.userData.t = 0;
  }
  let lastAnat = 0;
  function anatEvents(st) {
    const p = ANAT_P0 + st.progress * (1 - ANAT_P0);
    if (lastAnat < 0.835 && p >= 0.835) { worldImpact(0.45); shake(0.8); sfx('knock', 0.35, 70); }
    lastAnat = p;
  }
  function bolt() { if (!reducedMotion) gsap.fromTo(U.uBolt, { value: 0.9 }, { value: 0, duration: 0.7, ease: 'power2.out' }); }

  // click = mini smash dove clicchi
  window.addEventListener('pointerdown', (e) => {
    if (canvas.style.visibility === 'hidden' || e.target.closest('a, button')) return;
    if (U.uOpacity.value > 0.5 && !worldOnly) shock(e.clientX / innerWidth, 1 - e.clientY / innerHeight, 0.7);
    screenBurst(e.clientX, e.clientY, 0.8, false);
    sfx('knock', 0.18, 120);
  });

  /* ---------- per frame ---------- */
  const sm = { anat: 0, hero: 0, smash: 0, fin: 0 };
  let lastNow = performance.now();
  const bg = new THREE.Color();
  let worldOnly = false;
  const camT = new THREE.Vector3(), lookT = new THREE.Vector3(), look = new THREE.Vector3(0, 0.6, 0);
  const ST = { smash: ScrollTrigger.getById('smash'), anat: ScrollTrigger.getById('anat'), fus: ScrollTrigger.getById('fus'), fin: ScrollTrigger.getById('fin') };
  stage.onFrame((t, dt, ptr) => {
    U.uTime.value = t; emberMat.uniforms.uTime.value = t; sizzleMat.uniforms.uTime.value = t;
    U.uShockT.value += dt;
    U.uOff.value.set(S.shake.x, S.shake.y);
    const now = performance.now(); const rdt = Math.min(0.5, (now - lastNow) / 1000); lastNow = now;
    screenBursts.forEach((b) => b.tick(Math.min(rdt, 0.1))); worldBursts.forEach((b) => b.tick(Math.min(rdt, 0.1)));
    const kk = 1 - Math.exp(-rdt * 9);
    ['hero', 'smash', 'fin', 'anat'].forEach((k) => { sm[k] += (S[k] - sm[k]) * kk; });

    // visibilità globale del canvas (posizioni dai trigger: nessuna lettura del layout a ogni frame)
    const sy = window.scrollY, vh = innerHeight;
    const finOn = sy > ST.fin.start - vh;
    const glOn = finOn || S.fus < 0.36;
    const vis = glOn ? 'visible' : 'hidden';
    if (canvas.style.visibility !== vis) canvas.style.visibility = vis;
    embers.visible = glOn;

    // quale video
    const inFinale = finOn;
    const inSmash = !inFinale && (sy >= ST.smash.start - 1 || S.smash > 0);
    U.uTex.value = inFinale ? tex.finale : inSmash ? tex.smash : tex.hero;

    // scrub: solo il video della scena attiva riceve seek
    if (glOn && !inFinale && !inSmash) { vHero.setP(sm.hero); vHero.tick(kk * 2.5); }
    if (glOn && inSmash) { vSmash.set(smashTime(clamp(S.smash))); vSmash.tick(Math.min(1, kk * 3)); }
    if (inFinale) { vFinale.setP(S.fin * 0.95 + 0.02); vFinale.tick(Math.min(1, kk * 2.5)); }
    if (sy > ST.fus.start - vh && sy < ST.fus.end + vh) { vCheese.setP(S.fus); vCheese.tick(Math.min(1, kk * 2.5)); }

    // look del video
    if (!inFinale) {
      const ps = S.smash;
      U.uDark.value = inSmash ? sstep(ps, 0, IMPACT) * 0.45 * (1 - sstep(ps, IMPACT, IMPACT + 0.02)) + sstep(ps, 0.6, 0.9) * 0.35 : sm.hero * 0.15;
      U.uZoom.value = inSmash ? 1 + sstep(ps, 0, IMPACT) * 0.1 * (1 - sstep(ps, IMPACT, IMPACT + 0.05)) : 1 + sm.hero * 0.03;
      U.uHeat.value = 1;
      U.uRGB.value = 0.0015 + (inSmash ? sstep(ps, 0.3, IMPACT) * 0.004 * (1 - sstep(ps, IMPACT, IMPACT + 0.05)) : 0);
    } else {
      U.uDark.value = sstep(S.fin, 0.5, 0.65) * (isMobile ? 0.5 : 0.3);
      U.uZoom.value = 1 + S.fin * 0.06;
      U.uRGB.value = 0.0012;
    }
    // burn: video → 3D all'ingresso dell'anatomia
    const burn = inFinale ? 0 : sstep(S.anat, 0.0, 0.07);
    U.uBurn.value = burn;
    worldOnly = burn >= 0.999;
    screen.visible = !worldOnly && glOn;
    emberMat.uniforms.uA.value = inFinale ? 0.9 : worldOnly ? 0.45 * (1 - sm.anat) : 0.8;

    // ----- mondo 3D -----
    const anatActive = !inFinale && (S.anat > 0 || sy > ST.anat.start - vh);
    world.visible = anatActive && glOn;
    if (anatActive) {
      const p = ANAT_P0 + sm.anat * (1 - ANAT_P0); // parte da polpetta già schiacciata: lo smash è quello del video
      // pressa
      const down = easeIn(range(p, 0.2, 0.3));
      const up = sstep(p, 0.33, 0.42);
      const impactY = 0.38;
      press.position.y = lerp(lerp(3.6, impactY, down), 7.5, up);
      press.visible = p < 0.45;
      // morph
      const sq = range(p, 0.296, 0.312);
      const over = Math.sin(range(p, 0.305, 0.34) * Math.PI) * 0.05;
      meat.morphTargetInfluences[0] = clamp(sq + over, 0, 1.06);
      MU.uCrust.value = sstep(p, 0.4, 0.7);
      sizzleMat.uniforms.uOn.value = reducedMotion ? 0 : sstep(p, 0.32, 0.38) * (1 - sstep(p, 0.7, 0.74)) + sstep(p, 0.84, 0.88) * 0.6;
      topL.intensity = sstep(p, 0.38, 0.6) * 0.8 + sstep(p, 0.86, 0.95) * 0.6;
      rim.intensity = 1.8 * (1 - sstep(p, 0.88, 0.95) * 0.6);
      // flip
      const fl = range(p, 0.72, 0.835);
      pivot.position.y = 0.1 + Math.sin(fl * Math.PI) * 1.5;
      contact.scale.setScalar(lerp(1, 2.3, clamp(meat.morphTargetInfluences[0])) * (1 + Math.sin(fl * Math.PI) * 0.4));
      contact.material.opacity = 1 - Math.sin(fl * Math.PI) * 0.6;
      pivot.rotation.x = easeOut(fl) * Math.PI * (fl > 0 ? 1 : 0);
      pivot.rotation.z = Math.sin(fl * Math.PI) * 0.25;
      // sfondo: dal nero al rosso fuoco
      const fire = sstep(p, 0.3, 0.38);
      BGU.uFire.value = fire;
      bg.copy(BG_DARK).lerp(BG_FIRE, fire);
      scene.fog.color.copy(bg);
      scene.fog.near = lerp(9, 7, fire); scene.fog.far = lerp(24, 18, fire);
      // anello
      ring.userData.t += Math.min(rdt, 0.1);
      const rt = ring.userData.t;
      ring.scale.setScalar(2 + rt * 14);
      ring.material.opacity = Math.max(0, 1 - rt * 1.4);
      // fumo
      const smokeOn = sstep(p, 0.33, 0.45) * (1 - sstep(p, 0.88, 0.95));
      smokes.forEach((s) => {
        const ph = (t * 0.12 + s.userData.seed) % 1;
        s.position.set(Math.cos(s.userData.a + t * 0.05) * s.userData.r, 0.4 + ph * 3.2, Math.sin(s.userData.a + t * 0.05) * s.userData.r);
        s.scale.setScalar(1.2 + ph * 2.8);
        s.material.opacity = smokeOn * Math.sin(ph * Math.PI) * 0.3;
      });
      // camera
      const ang = lerp(-0.55, 0.25, sstep(p, 0, 0.22)) + lerp(0, 0.5, sstep(p, 0.38, 0.7)) + lerp(0, -0.4, sstep(p, 0.7, 0.86));
      let rad = lerp(7.6, 6.2, sstep(p, 0.14, 0.26));
      let hgt = lerp(2.7, 1.6, sstep(p, 0.14, 0.26));
      rad = lerp(rad, 5.6, sstep(p, 0.4, 0.7)); hgt = lerp(hgt, 2.8, sstep(p, 0.4, 0.7));
      rad = lerp(rad, 7.2, sstep(p, 0.7, 0.8)); hgt = lerp(hgt, 3.2, sstep(p, 0.7, 0.8));
      camT.set(Math.sin(ang) * rad, hgt, Math.cos(ang) * rad);
      lookT.set(0, lerp(0.6, 0.2, sstep(p, 0.3, 0.4)) + Math.sin(fl * Math.PI) * 1.2, 0);
      // finale: dall'alto e dentro la crosta
      const top = sstep(p, 0.88, 0.95), dive = sstep(p, 0.94, 1);
      camT.lerp(tmp.set(0, lerp(9, isMobile ? 9.5 : 6.4, dive), 0.02), top);
      lookT.lerp(tmp.set(0, 0, 0), top);
      if (isMobile) { camT.multiplyScalar(lerp(1.75, 1, top)); }
      camT.x += ptr.sx * 0.35 * (1 - top); camT.y += ptr.sy * 0.2 * (1 - top);
      camT.x += S.shake.x * 18; camT.y += S.shake.y * 18;
      camera.position.copy(camT);
      look.lerp(lookT, Math.min(1, kk * 1.6));
      camera.lookAt(look);
    } else {
      camera.position.set(0, 2.6, 7.5); camera.lookAt(0, 0.6, 0);
    }
    // passata del video nel render target ridotto (solo se lo schermo si vede)
    if (screen.visible) { renderer.setRenderTarget(rt); renderer.render(rtScene, rtCam); renderer.setRenderTarget(null); }
  });

  return { shock, screenBurst, anatEvents, bolt };
}

/* =========================================================================
   AVVIO
   ========================================================================= */
if (hasGL) {
  try { GL = buildGL(); } catch (e) { console.warn('WebGL non disponibile', e); noWebGLFallback(); GL = null; }
}
if (!GL && !document.documentElement.classList.contains('no-webgl')) noWebGLFallback();

window.addEventListener('load', () => ScrollTrigger.refresh());
boot([mediaReady(vHero.video), mediaReady(vSmash.video)], { onReady: heroIntro });
