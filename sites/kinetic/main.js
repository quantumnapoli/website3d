// KINETIC — landing solo tipografica. Nessun WebGL: la profondità nasce da copie piatte della scritta,
// scale che si allargano, parallasse a più livelli, scorrimenti in orizzontale e parole che attraversano lo schermo.
const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = window.matchMedia('(max-width: 760px)').matches;
const fine = window.matchMedia('(pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* modulo dimostrativo: non invia nulla */
const form = $('[data-demo-form]');
form.addEventListener('submit', (e) => { e.preventDefault(); $('.form__ok', form).hidden = false; });

/* scroll fluido sincronizzato con ScrollTrigger */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const t = $(a.getAttribute('href'));
  if (!t) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(t, { offset: 0 }); else t.scrollIntoView();
}));

/* cursore */
if (fine && !mobile) {
  const dot = document.createElement('div');
  dot.className = 'cursor';
  document.body.appendChild(dot);
  const xs = gsap.quickTo(dot, 'x', { duration: 0.3, ease: 'power3' });
  const ys = gsap.quickTo(dot, 'y', { duration: 0.3, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xs(e.clientX); ys(e.clientY); });
  $$('a, button').forEach((el) => {
    el.addEventListener('mouseenter', () => dot.classList.add('is-hover'));
    el.addEventListener('mouseleave', () => dot.classList.remove('is-hover'));
  });
}

/* loader */
function boot(onReady) {
  const loader = $('.loader');
  const pct = $('[data-loader-pct]');
  const bar = loader && $('.loader__bar i', loader);
  const p = { v: 0 };
  gsap.to(p, { v: 1, duration: 0.9, ease: 'power1.out', onUpdate: () => { if (bar) bar.style.transform = `scaleX(${p.v})`; if (pct) pct.textContent = String(Math.round(p.v * 100)).padStart(2, '0'); } });
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 4000))]).then(() => {
    setTimeout(() => {
      document.documentElement.classList.add('is-ready');
      if (loader) gsap.to(loader, { autoAlpha: 0, duration: 0.6, ease: 'power2.inOut', onComplete: () => loader.remove() });
      ScrollTrigger.refresh();
      onReady();
    }, 600);
  });
}

/* ---------- HERO ---------- */
function hero() {
  const wrap = $('.hero__word');
  const main = $('.main', wrap);
  const echoes = $$('.echo', wrap);
  const N = echoes.length;

  // lettere separate per l'ingresso
  const chars = [...main.textContent].map((ch) => { const s = document.createElement('span'); s.className = 'c'; s.textContent = ch; return s; });
  main.textContent = '';
  chars.forEach((c) => main.appendChild(c));

  // le copie sono più grandi e sempre più sfumate: sembrano scie che si allargano verso di te
  echoes.forEach((e, i) => gsap.set(e, { scale: 1 + (i + 1) * 0.16, opacity: 0.55 - i * 0.09 }));

  if (reduced) return;

  gsap.set(chars, { yPercent: 115, skewY: 14, opacity: 0 });
  gsap.set(echoes, { scale: 1, opacity: 0 });
  gsap.set('.hero__copy > *', { y: 40, opacity: 0 });

  // parallasse col puntatore (su touch: deriva lenta automatica)
  const layers = [...echoes.slice().reverse(), main];
  const xSet = layers.map((l) => gsap.quickSetter(l, 'x', 'px'));
  const ySet = layers.map((l) => gsap.quickSetter(l, 'y', 'px'));
  const pt = { x: 0, y: 0, cx: 0, cy: 0 };
  if (fine) window.addEventListener('pointermove', (e) => { pt.x = (e.clientX / innerWidth - 0.5) * 2; pt.y = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  let live = false;
  gsap.ticker.add((t) => {
    if (!live) return;
    const tx = fine ? pt.x : Math.sin(t * 0.5);
    const ty = fine ? pt.y : Math.cos(t * 0.4) * 0.6;
    pt.cx += (tx - pt.cx) * 0.07; pt.cy += (ty - pt.cy) * 0.07;
    layers.forEach((_, i) => {
      const k = (i - (N - 1) / 2 - 0.5) * 9; // le copie lontane si muovono al contrario della principale
      xSet[i](-pt.cx * k * (mobile ? 0.5 : 1)); ySet[i](-pt.cy * k * 0.6);
    });
  });

  // con lo scroll la scritta ti viene addosso
  gsap.to(wrap, { scale: 2.8, yPercent: -6, opacity: 0, ease: 'power1.in', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom 20%', scrub: true } });
  gsap.to('.hero__copy', { y: -90, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: '55% top', scrub: true } });

  return () => {
    const tl = gsap.timeline({ onComplete: () => { live = true; } });
    tl.to(chars, { yPercent: 0, skewY: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.07 }, 0)
      .to(echoes.slice().reverse(), { scale: (i) => 1 + (N - i) * 0.16, opacity: (i) => 0.55 - (N - 1 - i) * 0.09, duration: 1.6, ease: 'expo.out', stagger: 0.09 }, 0.35)
      .to('.hero__copy > *', { y: 0, opacity: 1, duration: 1, ease: 'power3.out', stagger: 0.12 }, 0.7)
      .from('.hero__hint', { opacity: 0, duration: 1 }, 1.2);
  };
}

/* ---------- STRISCE: scorrono sempre, accelerano e si inclinano con lo scroll ---------- */
function strips() {
  const a = gsap.fromTo('.strip__row--a', { xPercent: 0 }, { xPercent: -50, duration: 26, ease: 'none', repeat: -1 });
  const b = gsap.fromTo('.strip__row--b', { xPercent: -50 }, { xPercent: 0, duration: 32, ease: 'none', repeat: -1 });
  const skew = gsap.quickTo('.strip__row', 'skewX', { duration: 0.5, ease: 'power3' });
  ScrollTrigger.create({
    onUpdate: (self) => {
      const v = self.getVelocity();
      const boost = 1 + Math.min(6, Math.abs(v) / 350);
      a.timeScale(boost * (v < 0 ? -1 : 1)); b.timeScale(boost * (v < 0 ? -1 : 1));
      skew(gsap.utils.clamp(-14, 14, v / -120));
    },
  });
  gsap.ticker.add(() => { // ritorno alla velocità normale
    [a, b].forEach((t) => { const s = t.timeScale(); if (Math.abs(Math.abs(s) - 1) > 0.02) t.timeScale(s + (Math.sign(s || 1) - s) * 0.04); });
  });
}

/* ---------- TUNNEL: parole da lontano a addosso, bloccate al centro ---------- */
function tunnel() {
  const words = $$('.tw');
  const caps = $$('.cap');
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '#tunnel', start: 'top top', end: '+=420%', pin: true, scrub: 0.8 },
  });
  gsap.set(words, { transformOrigin: '50% 55%' });
  words.forEach((w, i) => {
    const at = i * 1.15;
    tl.fromTo(w, { scale: 0.12, opacity: 0, rotate: i % 2 ? 4 : -4 }, { scale: 1, opacity: 1, rotate: 0, duration: 0.7, ease: 'power3.out' }, at)
      .to(w, { scale: 9, opacity: 0, rotate: i % 2 ? -3 : 3, duration: 0.55, ease: 'power3.in' }, at + 0.75)
      .fromTo(caps[i], { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.25 }, at + 0.5)
      .to(caps[i], { opacity: 0, y: -26, duration: 0.2 }, at + 0.95);
  });
  tl.to('.tunnel__bar i', { scaleX: 1, duration: tl.duration() }, 0);
  tl.to('.tunnel__rays', { rotate: 40, scale: 1.4, duration: tl.duration() }, 0);
}

/* ---------- MANIFESTO: le parole si accendono con lo scroll ---------- */
function manifesto() {
  const el = $('[data-scrub-words]');
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  const spans = words.map((w) => { const s = document.createElement('span'); s.className = 'mw'; s.textContent = w; el.appendChild(s); el.appendChild(document.createTextNode(' ')); return s; });
  gsap.to(spans, { opacity: 1, ease: 'none', stagger: 0.12, scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 45%', scrub: 0.6 } });
  $$('.points li').forEach((li) => gsap.from(li, { y: 50, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 90%' } }));
}

/* ---------- ZONE: orizzontale con numeri in parallasse ---------- */
function zones() {
  if (mobile) return;
  const track = $('.zones__track');
  const pin = $('.zones__pin');
  const dist = () => track.scrollWidth - innerWidth;
  const x = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true } });
  $$('.zp').forEach((p) => {
    gsap.fromTo($('.zp__n', p), { xPercent: -14 }, { xPercent: 22, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: x, start: 'left right', end: 'right left', scrub: true } });
    gsap.fromTo($('.zp__body', p), { xPercent: 8 }, { xPercent: -8, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: x, start: 'left right', end: 'right left', scrub: true } });
  });
  gsap.from('.zones__head .h2', { yPercent: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: pin, start: 'top 70%' } });
}

/* ---------- METODO: schede che si impilano e si allontanano ---------- */
function method() {
  const steps = $$('.step');
  steps.forEach((s, i) => {
    const next = steps[i + 1];
    gsap.from($('.step__n', s), { xPercent: -30, opacity: 0, ease: 'none', scrollTrigger: { trigger: s, start: 'top 95%', end: 'top 35%', scrub: true } });
    if (!next) return;
    gsap.to(s, { scale: 0.92, filter: 'brightness(.55)', ease: 'none', scrollTrigger: { trigger: next, start: 'top 85%', end: 'top 25%', scrub: true } });
  });
}

/* ---------- ENTRA: la scritta enorme arriva da lontano ---------- */
function join() {
  gsap.fromTo('.join__big', { scale: 0.4, yPercent: 20, opacity: 0 }, { scale: 1, yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.join', start: 'top 90%', end: 'top 20%', scrub: true } });
  gsap.from('.join__inner > *', { y: 50, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: '.join__inner', start: 'top 85%' } });
}

const playIntro = hero();
if (!reduced) { strips(); tunnel(); manifesto(); zones(); method(); join(); }
boot(() => { if (playIntro) playIntro(); });
