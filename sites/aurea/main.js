// AUREA — Beyond the Ordinary
// Regia: un viaggio lento dentro un sogno architettonico. L'isola (video in piano sequenza guidato dallo scroll),
// il manifesto, la roccia che fluisce nella villa (shader), le residenze, gli interni, il mare al tramonto, la visita.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, mediaReady,
  webglAvailable, noWebGLFallback, isMobile, reducedMotion, loadTexture,
} from './_shared/engine/core.js';
import { preload, soundtrack, soundButton, enterGate, upgradeVideo, env } from './_shared/engine/experience.js';
import { createWorld } from './gl.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const RM = reducedMotion;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !isMobile;
const portrait = window.innerWidth / window.innerHeight < 1;
const hasGL = webglAvailable();

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
if (RM) root.classList.add('rm');
if (!hasGL) noWebGLFallback();

/* ---------------------------------------------------------------- split che conserva i tag in linea (em) */
function split(el, mode = 'words') {
  const label = el.textContent.replace(/\s+/g, ' ').trim();
  const pieces = [];
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span');
          w.className = 'w';
          w.setAttribute('aria-hidden', 'true');
          if (mode === 'chars') {
            [...part].forEach((chr) => { const c = document.createElement('span'); c.className = 'ch'; c.textContent = chr; w.appendChild(c); pieces.push(c); });
          } else {
            const c = document.createElement('span'); c.className = 'ch'; c.textContent = part; w.appendChild(c); pieces.push(c);
          }
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(el);
  el.setAttribute('aria-label', label);
  return pieces;
}

/* ---------------------------------------------------------------- video dell'hero (16:9 o 3:4 all'avvio) */
// la sorgente arriva dal loader come URL blob: tutto il video è in memoria e lo scrub non attende la rete
const video = $('.film__video');
const HERO_SRC = portrait ? 'media/hero-mobile.mp4' : 'media/hero.mp4';
const HERO_HD = portrait ? 'media/hd/hero-mobile.mp4' : 'media/hd/hero.mp4';
const POSTER_HD = portrait ? 'media/hd/hero-mobile-poster.jpg' : 'media/hd/hero-poster.jpg';
const TEX = ['media/key-start.webp', 'media/key-end.webp'];

/* ---------------------------------------------------------------- loader: il sole sale lungo l'arco con i byte reali */
const loaderEl = $('.a-loader');
const sunEl = $('.a-loader__sun');
const sunFill = $('.a-loader__sun i');
const pctEl = $('.a-loader__pct span');
const arcFg = $('.a-loader__arc-fg');
const horizon = $('.a-loader__horizon');
const ripples = $$('.a-loader__ripple');
const music = soundtrack('media/music.mp3', { volume: 0.42, key: 'aurea-sound' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const shown = { v: 0 };
let lastPct = -1;
function renderLoad() {
  const v = shown.v;
  const pct = Math.round(v * 100);
  if (pct !== lastPct) { lastPct = pct; pctEl.textContent = String(pct); }
  // dall'orizzonte a sinistra fino allo zenit: a caricamento completo il sole è alto, al centro
  const th = Math.PI * (1 - v * 0.5);
  sunEl.style.left = `${((200 + 176 * Math.cos(th)) / 400 * 100).toFixed(3)}%`;
  sunEl.style.top = `${((200 - 176 * Math.sin(th)) / 214 * 100).toFixed(3)}%`;
  sunFill.style.transform = `translateY(${((1 - v) * 100).toFixed(2)}%)`;
  arcFg.style.strokeDashoffset = (1 - v * 0.5).toFixed(4);
  horizon.style.strokeDashoffset = (1 - clamp01(v / 0.18)).toFixed(4);
  ripples.forEach((r, i) => { r.style.strokeDashoffset = (1 - clamp01((v - 0.55 - i * 0.12) / 0.3)).toFixed(4); });
}
function setLoad(p) {
  gsap.to(shown, { v: p, duration: RM ? 0.01 : 0.7, ease: 'power2.out', overwrite: true, onUpdate: renderLoad });
}
renderLoad();
// micro-animazione di marca: le lettere di AUREA si avvicinano dal centro, come la luce che si raccoglie
const narrow = window.matchMedia('(max-width: 640px)').matches;
if (!RM) {
  gsap.fromTo('.a-loader__word', { letterSpacing: '1.1em', paddingLeft: '1.1em' }, { letterSpacing: narrow ? '.36em' : '.5em', paddingLeft: narrow ? '.36em' : '.5em', duration: 2.4, ease: 'expo.out', clearProps: 'letterSpacing,paddingLeft' });
  gsap.from('.a-loader__word span', { yPercent: 60, autoAlpha: 0, duration: 1.6, stagger: { each: 0.09, from: 'center' }, ease: 'expo.out' });
  gsap.from('.a-loader__line, .a-loader__pct', { autoAlpha: 0, y: 14, duration: 1.2, stagger: 0.15, delay: 0.5, ease: 'expo.out' });
  gsap.from('.a-loader__sun', { scale: 0.4, autoAlpha: 0, duration: 1.2, ease: 'expo.out' });
}
let resolveAssets;
const assetsReady = new Promise((r) => { resolveAssets = r; });
const texReady = hasGL && !RM
  ? assetsReady.then((urls) => Promise.all(TEX.map((u) => loadTexture(urls.get(u) || u, { srgb: false }))))
  : Promise.resolve([]);
const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
let texA = null, texB = null;

/* ---------------------------------------------------------------- smooth scroll e stato iniziale */
const lenis = smoothScroll();
if (lenis) lenis.stop(); else root.style.overflow = 'hidden';
gsap.set('.nav', { autoAlpha: 0 });

/* ---------------------------------------------------------------- cursore e magnetismo */
let cursor = null;
if (finePointer && !RM) {
  cursor = document.createElement('div');
  cursor.className = 'a-cursor';
  cursor.innerHTML = '<div class="a-cursor__ring"></div><div class="a-cursor__dot"></div><span class="a-cursor__label"></span>';
  document.body.appendChild(cursor);
  const label = $('.a-cursor__label', cursor);
  const ring = $('.a-cursor__ring', cursor);
  const dot = $('.a-cursor__dot', cursor);
  const rx = gsap.quickTo(ring, 'x', { duration: 0.6, ease: 'power3' });
  const ry = gsap.quickTo(ring, 'y', { duration: 0.6, ease: 'power3' });
  const dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power2' });
  const dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power2' });
  const lx = gsap.quickTo(label, 'x', { duration: 0.6, ease: 'power3' });
  const ly = gsap.quickTo(label, 'y', { duration: 0.6, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { cursor.classList.add('is-live'); rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY); lx(e.clientX); ly(e.clientY); }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('a, button, [data-cursor]');
    cursor.classList.toggle('is-hover', !!(t && t.matches('a, button')));
    const txt = t && t.dataset.cursor;
    cursor.classList.toggle('has-label', !!txt);
    if (txt) label.textContent = txt;
  });
}
if (finePointer && !RM) {
  $$('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1, 0.5)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1, 0.5)' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.28);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* ---------------------------------------------------------------- dialog concept (tutte le CTA) */
const dialog = $('.concept');
let lastFocus = null;
function openConcept() {
  lastFocus = document.activeElement;
  if (lenis) lenis.stop();
  music.duck(0.35);
  dialog.showModal();
}
dialog.addEventListener('close', () => {
  music.unduck();
  if (lenis && !menuOpen) lenis.start();
  if (lastFocus && lastFocus.focus) lastFocus.focus();
});
$('.concept__close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
});
$$('[data-cta]').forEach((b) => b.addEventListener('click', openConcept));

/* ---------------------------------------------------------------- menu: un cerchio che nasce dal sole */
const menu = $('#menu');
const menuBtn = $('.nav__menu');
const sunDisc = $('.nav__sun-disc');
let menuOpen = false;
let menuTl = null;
function sunOrigin() {
  const r = sunDisc.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const R = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) + 40;
  return { cx, cy, R };
}
function openMenu() {
  if (menuOpen) return;
  menuOpen = true;
  const { cx, cy, R } = sunOrigin();
  menu.style.setProperty('--cx', `${cx}px`);
  menu.style.setProperty('--cy', `${cy}px`);
  menu.hidden = false;
  menuBtn.setAttribute('aria-expanded', 'true');
  if (lenis) lenis.stop();
  if (menuTl) menuTl.kill();
  const links = $$('.menu__list a');
  menuTl = gsap.timeline()
    .fromTo(menu, { clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(${R}px at ${cx}px ${cy}px)`, duration: RM ? 0.01 : 1.25, ease: 'expo.inOut' })
    .fromTo(links, { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: RM ? 0.01 : 1, stagger: 0.06, ease: 'expo.out' }, RM ? 0 : 0.45)
    .fromTo('.menu__pebble', { scale: 0.7, rotate: -8, autoAlpha: 0 }, { scale: 1, rotate: 0, autoAlpha: 1, duration: RM ? 0.01 : 1.4, ease: 'expo.out' }, RM ? 0 : 0.55);
  setTimeout(() => links[0].focus({ preventScroll: true }), RM ? 0 : 500);
}
function closeMenu({ restoreFocus = true } = {}) {
  if (!menuOpen) return;
  menuOpen = false;
  menuBtn.setAttribute('aria-expanded', 'false');
  const { cx, cy } = sunOrigin();
  if (menuTl) menuTl.kill();
  menuTl = gsap.timeline({ onComplete: () => { menu.hidden = true; } })
    .to(menu, { clipPath: `circle(0px at ${cx}px ${cy}px)`, duration: RM ? 0.01 : 0.95, ease: 'expo.inOut' });
  if (lenis) lenis.start();
  if (restoreFocus) menuBtn.focus({ preventScroll: true });
}
menuBtn.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
$('.menu__close').addEventListener('click', () => closeMenu());
document.addEventListener('keydown', (e) => {
  if (!menuOpen) return;
  if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
  if (e.key === 'Tab') {
    const f = $$('button, a', menu);
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
// i link del menu: salto immediato sotto il cerchio, poi il cerchio si richiude sul sole
menu.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  e.stopPropagation();
  const target = $(a.getAttribute('href'));
  if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
  else target.scrollIntoView();
  closeMenu({ restoreFocus: false });
}, true);

/* ---------------------------------------------------------------- colore della nav sopra fondi chiari o scuri */
const nav = $('.nav');
$$('main section[data-nav]').forEach((sec) => {
  ScrollTrigger.create({
    trigger: sec, start: 'top 48px', end: 'bottom 48px',
    onToggle: (self) => { if (self.isActive) nav.dataset.theme = sec.dataset.nav === 'dark' ? 'dark' : 'light'; },
  });
});
// il piccolo sole della nav tramonta con la pagina
gsap.fromTo(sunDisc, { attr: { cy: 11 } }, { attr: { cy: 22 }, ease: 'none', scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: true } });

/* ================================================================ 1. HERO */
const heroTitlePieces = $$('.hero__line').flatMap((l) => split(l, 'chars'));
const chapters = $$('.chapter');
const chapterParts = chapters.map((ch) => ({ el: ch, chars: split($('.chapter__title', ch), 'chars'), text: $('.chapter__text', ch), num: $('.chapter__num', ch) }));
const dialSun = $('.dial__sun');
const dialSteps = $$('.dial__steps li');
let heroTarget = 0, heroP = 0, heroOn = true;

if (!RM) {
  ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: 'bottom bottom', pin: '.hero__pin', pinSpacing: false, onUpdate: (s) => { heroTarget = s.progress; } });
  // la pellicola resta fissa finché il sogno non l'ha coperta
  ScrollTrigger.create({
    trigger: '#hero', start: 'top bottom', end: 'bottom top',
    onToggle: (s) => { heroOn = s.isActive; $('.film').style.visibility = s.isActive ? 'visible' : 'hidden'; },
  });

  const W = [[0.058, 0.145], [0.19, 0.385], [0.44, 0.71], [0.77, 2]];
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: 0.9 } });
  tl.set({}, {}, 1);
  tl.to('.hero__intro .eyebrow, .hero__hint', { autoAlpha: 0, y: -30, duration: 0.03, ease: 'power1.in' }, 0.02);
  tl.to($$('.hero__line')[0], { yPercent: -40, autoAlpha: 0, duration: 0.04, ease: 'power1.in' }, 0.028);
  tl.to($$('.hero__line')[1], { yPercent: -25, autoAlpha: 0, duration: 0.04, ease: 'power1.in' }, 0.034);
  chapterParts.forEach((c, i) => {
    const [a, b] = W[i];
    tl.set(c.el, { visibility: 'visible' }, a);
    tl.fromTo(c.num, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.025, ease: 'power2.out' }, a);
    tl.fromTo(c.chars, { yPercent: 115, rotate: 5 }, { yPercent: 0, rotate: 0, duration: 0.03, stagger: 0.0016, ease: 'power3.out' }, a);
    tl.fromTo(c.text, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.03, ease: 'power2.out' }, a + 0.012);
    if (b < 1) {
      tl.to(c.chars, { yPercent: -115, rotate: -4, duration: 0.028, stagger: 0.0012, ease: 'power2.in' }, b);
      tl.to([c.text, c.num], { autoAlpha: 0, y: -20, duration: 0.022, ease: 'power2.in' }, b);
      tl.set(c.el, { visibility: 'hidden' }, b + 0.035);
    }
  });

  // scrub del video: un solo seek per frame, mai durante un seek, mai fuori dall'hero
  gsap.ticker.add(() => {
    const d = heroTarget - heroP;
    heroP = Math.abs(d) < 0.0002 ? heroTarget : heroP + d * 0.14;
    const th = Math.PI * (1 - heroP);
    dialSun.setAttribute('cx', (60 + 52 * Math.cos(th)).toFixed(2));
    dialSun.setAttribute('cy', (58 - 52 * Math.sin(th)).toFixed(2));
    const step = heroP < 0.17 ? 0 : heroP < 0.42 ? 1 : heroP < 0.75 ? 2 : 3;
    dialSteps.forEach((li, i) => li.classList.toggle('is-on', i === step));
    if (!heroOn || !video.duration || video.seeking || video.readyState < 1) return;
    const t = Math.min(video.duration - 0.05, heroP * video.duration);
    if (Math.abs(video.currentTime - t) > 1 / 48) video.currentTime = t;
  });

  // parallasse col puntatore: pellicola, pulviscolo (WebGL) e testi su piani diversi
  if (finePointer) {
    const fx = gsap.quickTo('.film__inner', 'x', { duration: 1.6, ease: 'power3' });
    const fy = gsap.quickTo('.film__inner', 'y', { duration: 1.6, ease: 'power3' });
    const tx = gsap.quickTo('.hero__intro, .chapter', 'x', { duration: 1.4, ease: 'power3' });
    window.addEventListener('pointermove', (e) => {
      if (!heroOn) return;
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      fx(-nx * 22); fy(-ny * 14); tx(nx * 10);
    }, { passive: true });
  }
} else {
  dialSteps.forEach((li) => li.classList.add('is-on'));
}

/* ================================================================ 2. IL SOGNO — word reveal (004) */
const sognoText = $('.sogno__text');
function buildSogno() {
  const raw = sognoText.textContent.trim();
  sognoText.setAttribute('aria-label', raw);
  sognoText.innerHTML = raw.split(' ').map((w) => `<span class="word${/AUREA/.test(w) ? ' word--gold' : ''}" aria-hidden="true">${w}</span>`).join(' ');
  if (RM) return;
  // Un solo ScrollTrigger calcola la posizione di ogni parola (niente stagger di GSAP): con lo stagger,
  // a ogni refresh le parole non ancora partite tornavano a x 0 e quelle in volo le scavalcavano.
  // Le righe si rimisurano a ogni refresh (font caricato dopo, resize, rotazione).
  const words = $$('.word', sognoText);
  let lines = sognoLines(words);
  const ease = gsap.parseEase('power1.inOut');
  const STAG = 0.2, DUR = 0.5;
  const render = (p) => {
    const W = innerWidth;
    lines.forEach((lw) => {
      const t = p * (DUR + STAG * (lw.length - 1));
      // ogni parola parte dopo quella alla sua sinistra con la stessa corsa: le resta sempre a destra
      lw.forEach((w, j) => gsap.set(w, { x: W * (1 - ease(gsap.utils.clamp(0, 1, (t - STAG * j) / DUR))) }));
    });
  };
  const st = ScrollTrigger.create({
    trigger: '#sogno', start: 'top 65%', end: 'bottom 170%',
    onUpdate: (st) => render(st.progress),
    onRefresh: (st) => { lines = sognoLines(words); render(st.progress); },
  });
  render(st.progress);
}
// Raggruppa le parole per riga reale. Tolleranza di mezza interlinea: "AUREA" è più piccola e, allineata
// alla linea di base, ha un offsetTop diverso dalle compagne di riga; un confronto stretto la isolerebbe
// in un gruppo a sé. offsetTop ignora le trasformazioni, quindi la misura vale anche a metà animazione.
function sognoLines(words) {
  const tol = parseFloat(getComputedStyle(sognoText).fontSize) * 0.5;
  const lines = [];
  let top = -Infinity;
  words.forEach((w) => {
    if (w.offsetTop - top > tol) { lines.push([]); top = w.offsetTop; }
    lines[lines.length - 1].push(w);
  });
  return lines;
}
if (!RM) {
  ScrollTrigger.create({ trigger: '#sogno', start: 'top top', end: 'bottom bottom', pin: '.sogno__pin', pinSpacing: false });
  gsap.fromTo('.sogno__pebble', { yPercent: 30, rotate: -6 }, { yPercent: -40, rotate: 4, ease: 'none', scrollTrigger: { trigger: '#sogno', start: 'top bottom', end: 'bottom top', scrub: true } });
  // la pellicola si allontana mentre il calcare sale
  gsap.to('.film__shade', { opacity: 0.4, ease: 'none', scrollTrigger: { trigger: '#sogno', start: 'top bottom', end: 'top top', scrub: true } });
}

/* ================================================================ 3. DALLA ROCCIA ALLA CASA */
const morph = { p: 0, enter: 0 };
if (!RM) {
  ScrollTrigger.create({ trigger: '#metamorfosi', start: 'top top', end: 'bottom bottom', pin: '.meta__pin', pinSpacing: false });
  gsap.fromTo(morph, { enter: 0 }, { enter: 1, ease: 'none', scrollTrigger: { trigger: '#metamorfosi', start: 'top bottom', end: 'top top', scrub: 0.8 } });
  const mt = gsap.timeline({ scrollTrigger: { trigger: '#metamorfosi', start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
  mt.set({}, {}, 1);
  mt.to(morph, { p: 1, duration: 1, ease: 'none' }, 0);
  mt.fromTo('.meta__progress i', { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'none' }, 0);
  const caps = $$('.cap');
  [[0.02, 0.27], [0.33, 0.56], [0.6, 0.8]].forEach(([a, b], i) => {
    mt.set(caps[i], { visibility: 'visible' }, a);
    mt.fromTo(caps[i].children, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.05, stagger: 0.012, ease: 'power2.out' }, a);
    mt.to(caps[i].children, { autoAlpha: 0, y: -18, duration: 0.04, stagger: 0.008, ease: 'power2.in' }, b);
  });
  mt.to('.meta__head, .meta__progress', { autoAlpha: 0, y: -30, duration: 0.05, ease: 'power2.in' }, 0.8);
  const titleChars = split($('.meta__title'), 'chars');
  gsap.from(titleChars, { yPercent: 110, duration: 1.4, stagger: 0.025, ease: 'expo.out', scrollTrigger: { trigger: '#metamorfosi', start: 'top 55%' } });
}

/* ================================================================ 4. RESIDENZE — card 3D (039) */
if (!RM) autoReveal($('.res'));
if (!RM) {
  // parallasse multilivello: parola fantasma, card e testi a velocità diverse
  $$('.res [data-depth]').forEach((el) => {
    const d = parseFloat(el.dataset.depth);
    gsap.fromTo(el, { y: () => -d * innerHeight * 0.012 }, { y: () => d * innerHeight * 0.012, ease: 'none', scrollTrigger: { trigger: '.res', start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
  });
  if (finePointer) {
    const gx = gsap.quickTo('.res__ghost', 'x', { duration: 2, ease: 'power3' });
    $('.res').addEventListener('pointermove', (e) => gx((e.clientX / innerWidth - 0.5) * -60));
  }
}
$$('[data-tilt]').forEach((card) => {
  const media = $('.card__media', card);
  if (RM) { gsap.set(media, { scale: 1.06 }); return; }
  const rY = gsap.quickTo(card, 'rotationY', { duration: 1, ease: 'power4' });
  const rX = gsap.quickTo(card, 'rotationX', { duration: 1, ease: 'power4' });
  const mX = gsap.quickTo(card, 'x', { duration: 1, ease: 'power4' });
  const mY = gsap.quickTo(card, 'y', { duration: 1, ease: 'power4' });
  const sX = gsap.quickTo(media, 'scaleX', { duration: 2, ease: 'power1' });
  const sY = gsap.quickTo(media, 'scaleY', { duration: 2, ease: 'power1' });
  let oldX = null, oldY = null, idle;
  const move = (x, y) => {
    const r = card.getBoundingClientRect();
    const nx = (x - r.left) / r.width - 0.5, ny = (y - r.top) / r.height - 0.5;
    const vx = oldX === null ? 0 : x - oldX, vy = oldY === null ? 0 : y - oldY;
    rY(gsap.utils.clamp(-18, 18, nx * 14 + vx * 0.5));
    rX(gsap.utils.clamp(-16, 16, -ny * 12 - vy * 0.5));
    mX(nx * 18); mY(ny * 18);
    sX(1); sY(1);
    oldX = x; oldY = y;
    clearTimeout(idle);
    idle = setTimeout(() => { rY(nx * 8); rX(-ny * 6); sX(1.2); sY(1.2); }, 90);
  };
  const reset = () => { clearTimeout(idle); oldX = oldY = null; rY(0); rX(0); mX(0); mY(0); sX(1.2); sY(1.2); };
  if (finePointer) {
    card.dataset.cursor = 'Inclina';
    card.addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
    card.addEventListener('pointerleave', reset);
  } else {
    // variante touch: il dito inclina la card, lo scroll la fa ondeggiare
    card.addEventListener('touchmove', (e) => { const t = e.touches[0]; move(t.clientX, t.clientY); }, { passive: true });
    card.addEventListener('touchend', reset, { passive: true });
    gsap.fromTo(card, { rotationX: 9 }, { rotationX: -7, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo(media, { scale: 1.22 }, { scale: 1.04, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'center center', scrub: true } });
  }
});
// hotspot: hover sul desktop, tocco su mobile
$$('.hot').forEach((h) => {
  h.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !h.classList.contains('is-open');
    $$('.hot.is-open').forEach((o) => o.classList.remove('is-open'));
    h.classList.toggle('is-open', open);
    h.setAttribute('aria-expanded', String(open));
  });
});
document.addEventListener('click', () => $$('.hot.is-open').forEach((o) => o.classList.remove('is-open')));

/* ================================================================ 5. INTERNI — galleria in profondità (042) */
if (!RM) {
  ScrollTrigger.create({ trigger: '#interni', start: 'top top', end: 'bottom bottom', pin: '.int__pin', pinSpacing: false });
  gsap.fromTo('.int__bg', { clipPath: 'inset(12% 9% 12% 9% round 48px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '#interni', start: 'top 85%', end: 'top top', scrub: true } });
  const medias = $$('.int__media');
  const n = medias.length;
  const gap = isMobile ? 18 : 30;
  const rot = medias.map(() => (Math.random() - 0.5) * 40);
  medias.forEach((m, i) => { m.style.zIndex = String(n - i); });
  const ease = gsap.parseEase('back.inOut(2.2)');
  const st = { v: 0 };
  const draw = () => {
    medias.forEach((m, i) => {
      const rel = i - st.v;
      if (rel >= 0) {
        const k = Math.floor(rel), f = rel - k;
        const pos = k + ease(f);
        gsap.set(m, { y: pos * gap, z: -pos * gap, yPercent: 0, scale: 1, rotation: 0, autoAlpha: pos > 4.2 ? 0 : 1 });
      } else {
        const f = gsap.parseEase('power4.in')(Math.min(1, -rel));
        gsap.set(m, { y: -f * innerHeight * 0.5, yPercent: -80 * f, z: 0, scale: 1 + 0.2 * f, rotation: rot[i] * f, autoAlpha: 1 });
      }
    });
  };
  draw();
  gsap.to(st, { v: n - 1, ease: 'none', onUpdate: draw, scrollTrigger: { trigger: '#interni', start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
  gsap.from('.int__l, .int__r', { autoAlpha: 0, y: 30, duration: 1.4, stagger: 0.15, ease: 'expo.out', scrollTrigger: { trigger: '#interni', start: 'top 30%' } });
  if (finePointer) {
    const lx = gsap.quickTo('.int__text', 'x', { duration: 1.6, ease: 'power3' });
    const sx = gsap.quickTo('.int__stack', 'rotationY', { duration: 1.6, ease: 'power3' });
    $('#interni').addEventListener('pointermove', (e) => { const nx = e.clientX / innerWidth - 0.5; lx(nx * -24); sx(nx * 10); });
  }
}

/* ================================================================ 6. L'ORIZZONTE */
const sea = { reveal: 0, hour: 0 };
if (!RM) {
  ScrollTrigger.create({ trigger: '#orizzonte', start: 'top top', end: 'bottom bottom', pin: '.ori__pin', pinSpacing: false });
  gsap.fromTo(sea, { reveal: 0 }, { reveal: 1, ease: 'none', scrollTrigger: { trigger: '#orizzonte', start: 'top bottom', end: 'top top', scrub: 0.6 } });
  const ot = gsap.timeline({ scrollTrigger: { trigger: '#orizzonte', start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
  ot.set({}, {}, 1);
  ot.to(sea, { hour: 1, duration: 0.92, ease: 'none' }, 0.04);
  ot.to('.ori__h1', { autoAlpha: 0, y: -10, duration: 0.08 }, 0.46);
  ot.fromTo('.ori__h2', { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.5);
  const a = split($('.ori__a'), 'chars');
  const b = split($('.ori__b'), 'chars');
  gsap.from(a, { yPercent: 115, rotate: 6, duration: 1.6, stagger: 0.02, ease: 'expo.out', scrollTrigger: { trigger: '#orizzonte', start: 'top 20%' } });
  ot.fromTo(b, { yPercent: 115, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 0.12, stagger: 0.005, ease: 'power3.out' }, 0.5);
  gsap.from('.ori__eyebrow, .ori__hour, .ori__hint', { autoAlpha: 0, duration: 1.2, stagger: 0.12, scrollTrigger: { trigger: '#orizzonte', start: 'top 20%' } });
  $('.ori__pin').dataset.cursor = 'Sole';
  $('.ori__pin').style.touchAction = 'pan-y';
}

/* ================================================================ 7. FINALE */
const finWords = split($('.fin__title'), 'words');
if (!RM) {
  gsap.from(finWords, { yPercent: 115, duration: 1.5, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: '.fin', start: 'top 55%' } });
  gsap.fromTo('.fin__pebble', { scale: 0.62, rotate: -7, yPercent: 18 }, { scale: 1, rotate: 0, yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.fin', start: 'top bottom', end: 'center center', scrub: true } });
  gsap.fromTo('.fin__pebble img', { scale: 1.35 }, { scale: 1.08, ease: 'none', scrollTrigger: { trigger: '.fin', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.fin .eyebrow, .fin__actions', { autoAlpha: 0, y: 30, duration: 1.2, stagger: 0.2, ease: 'expo.out', scrollTrigger: { trigger: '.fin', start: 'top 45%' } });
}
// in movimento ridotto: solo dissolvenze brevi
if (RM) {
  $$('.chapter, .cap, .sogno__text, .int__media, .card, .fin__copy').forEach((el) => {
    gsap.from(el, { autoAlpha: 0, duration: 0.4, scrollTrigger: { trigger: el, start: 'top 95%', once: true } });
  });
}

/* ================================================================ animazioni v2: ingressi più ricchi */
if (!RM) {
  // le righe dorate degli occhielli si tracciano quando la sezione entra
  $$('main .eyebrow .rule').forEach((r) => {
    const sec = r.closest('section');
    if (!sec || sec.id === 'hero') return;
    gsap.fromTo(r, { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: sec, start: 'top 75%', toggleActions: 'play none none reverse' } });
  });
  // il bordo del calcare ondeggia mentre sale sull'hero
  gsap.fromTo('.sogno__edge', { scaleY: 0.35 }, { scaleY: 1.25, transformOrigin: '50% 100%', ease: 'none', scrollTrigger: { trigger: '#sogno', start: 'top bottom', end: 'top 20%', scrub: true } });
  // residenze: testi delle card in cascata, la maschera organica si apre dal basso
  $$('.card').forEach((card) => {
    gsap.from($$('.card__copy > *', card), { y: 28, autoAlpha: 0, duration: 1.2, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: card, start: 'top 78%', toggleActions: 'play none none reverse' } });
    gsap.fromTo($('.card__mask', card), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: card, start: 'top 88%', toggleActions: 'play none none reverse' } });
    gsap.from($$('.hot', card), { scale: 0, autoAlpha: 0, duration: 0.8, stagger: 0.15, delay: 0.8, ease: 'back.out(2.4)', scrollTrigger: { trigger: card, start: 'top 70%', toggleActions: 'play none none reverse' } });
  });
  gsap.from('.res__cta > *', { y: 24, autoAlpha: 0, duration: 1.2, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.res__cta', start: 'top 88%' } });
  // nota finale
  gsap.from('.concept-note', { autoAlpha: 0, y: 14, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.concept-note', start: 'top 98%' } });
}

/* ================================================================ WebGL */
let world = null;
let stage = null;
const sectionOn = { hero: false, meta: false, sea: false };
if (hasGL && !RM) {
  stage = createStage({ fov: 40, cameraPosition: [0, 0, 6], clearAlpha: 0, toneMapping: THREE.NoToneMapping });
  stage.setActive(false); // render manuale: solo la scena della sezione attiva
  const canvas = stage.renderer.domElement;
  [['hero', '#hero'], ['meta', '#metamorfosi'], ['sea', '#orizzonte']].forEach(([k, sel]) => {
    ScrollTrigger.create({ trigger: sel, start: 'top bottom', end: 'bottom top', onToggle: (s) => { sectionOn[k] = s.isActive; } });
  });
  texReady.then(([a, b]) => {
    texA = a; texB = b;
    if (!texA || !texB) { noWebGLFallback(); return; }
    // texture a piena risoluzione (2688 px): anisotropia massima, mipmap, campionamento nitido anche in prospettiva
    const maxAniso = stage.renderer.capabilities.getMaxAnisotropy();
    [texA, texB].forEach((t) => { t.anisotropy = maxAniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; });
    world = createWorld(stage, { mobile: isMobile || portrait, texA, texB, imgAspect: 1920 / 1086 });
    const seaU = world.seaMat.uniforms, metaU = world.metaMat.uniforms, dustU = world.dustMat.uniforms;
    let sunX = -0.12, lastMode = '';
    let dragX = null;
    window.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') dragX = e.clientX / innerWidth; }, { passive: true });
    stage.onFrame((t, dt, p) => {
      const mode = sectionOn.sea ? 'sea' : sectionOn.meta ? 'meta' : sectionOn.hero ? 'hero' : '';
      if (mode !== lastMode) { canvas.style.visibility = mode ? 'visible' : 'hidden'; lastMode = mode; }
      if (!mode) return;
      const cam = stage.camera;
      if (mode === 'hero') {
        cam.position.set(p.sx * 0.6, p.sy * 0.35, 6 - heroP * 6.5);
        dustU.uOpacity.value = 0.85;
        dustU.uColor.value.set(1.0, 0.8, 0.46);
      } else if (mode === 'meta') {
        metaU.uP.value = morph.p;
        metaU.uEnter.value = morph.enter;
        metaU.uPointer.value.set(p.sx * 0.5 + 0.5, p.sy * 0.5 + 0.5);
        cam.position.set(p.sx * 0.4, p.sy * 0.25, 4 - morph.p * 5);
        dustU.uOpacity.value = 0.55 * (1 - morph.p * 0.6);
        dustU.uColor.value.set(1.0, 0.78, 0.42);
      } else {
        const aspect = innerWidth / innerHeight;
        const px = dragX !== null ? dragX * 2 - 1 : p.sx;
        const target = px * Math.min(aspect, 1.8) * 0.5;
        sunX += (target - sunX) * 0.05;
        seaU.uSunX.value = sunX;
        seaU.uHour.value = sea.hour;
        seaU.uReveal.value = sea.reveal;
        seaU.uCam.value = 2.4 - sea.hour * 1.3;
        cam.position.set(p.sx * 0.5, 0.6 - sea.hour * 1.2, 5 - sea.hour * 3);
        dustU.uOpacity.value = 0.6 * sea.reveal * (1 - sea.hour * 0.5);
        dustU.uColor.value.set(1.0 - sea.hour * 0.25, 0.78 - sea.hour * 0.1, 0.45 + sea.hour * 0.3);
      }
      cam.lookAt(cam.position.x * 0.4, cam.position.y * 0.4, cam.position.z - 6);
      world.render(mode, t);
    });
  });
}

/* ================================================================ avvio */
fontsReady.then(() => { buildSogno(); ScrollTrigger.refresh(); });

async function start() {
  const assets = RM
    ? [{ url: 'media/hd/hero-end.jpg' }]
    : [{ url: HERO_SRC, weight: 6 }, { url: POSTER_HD, weight: 1 }, ...(hasGL ? TEX.map((url) => ({ url, weight: 1 })) : [])];
  const minShow = RM || env.automated ? 0 : 1800;
  const res = await Promise.race([
    Promise.all([preload(assets, { onProgress: setLoad }), wait(minShow)]).then(([r]) => r),
    wait(12000).then(() => null), // timeout di sicurezza: oltre ~12 s si entra comunque
  ]);
  const urls = res ? res.urls : new Map();
  resolveAssets(urls);
  if (!RM) {
    video.src = urls.get(HERO_SRC) || HERO_SRC;
    video.load();
    await Promise.race([mediaReady(video), wait(3000)]);
    video.pause();
  }
  await Promise.race([texReady, wait(3000)]);
  await new Promise((r) => gsap.to(shown, { v: 1, duration: RM ? 0.01 : 0.6, ease: 'power2.out', overwrite: true, onUpdate: renderLoad, onComplete: r }));
  if (!RM && !env.automated) await new Promise((r) => gsap.to('.a-loader__pct', { autoAlpha: 0, y: -8, duration: 0.35, ease: 'power2.in', onComplete: r }));
  await enterGate({ loader: loaderEl, track: music });
  soundButton(music, { mount: $('.nav__right'), label: 'Musica' });
  $('.nav__right').prepend($('.nav__right .sound-toggle'));
  root.classList.add('is-ready');
  intro();
  // l'HD (1920 o 1080×1440 all-intra) arriva a intro finita e sostituisce il video senza salti
  if (!RM) upgradeVideo(video, HERO_HD, { delay: 2600 });
}
start();

function finishIntro() {
  root.classList.remove('is-intro');
  $('.curtain').remove();
  if (lenis) lenis.start(); else root.style.overflow = '';
  ScrollTrigger.refresh();
}

function intro() {
  const titleBits = heroTitlePieces;
  if (RM) {
    gsap.to(loaderEl, { autoAlpha: 0, duration: 0.4, onComplete: () => loaderEl.remove() });
    gsap.to('.nav', { autoAlpha: 1, duration: 0.4 });
    finishIntro();
    return;
  }
  // il sole del loader diventa un ciottolo che si apre sull'isola
  const sunR = $('.a-loader__sun').getBoundingClientRect();
  const W = innerWidth, H = innerHeight;
  const scale = Math.max(W, H) / 1000;
  const cx = 500 + (sunR.left + sunR.width / 2 - W / 2) / scale;
  const cy = 500 + (sunR.top + sunR.height / 2 - H / 2) / scale;
  const far = Math.hypot(Math.max(sunR.left, W - sunR.left), Math.max(sunR.top, H - sunR.top)) / scale;
  const shape = $('.curtain__shape');
  const blob = { r: sunR.width / 2 / scale, amp: 0.0, ph: 0 };
  const drawBlob = () => {
    const N = 10, pts = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const k = 1 + blob.amp * (0.55 * Math.sin(3 * a + blob.ph) + 0.35 * Math.sin(5 * a - blob.ph * 1.3 + 1) + 0.25 * Math.sin(2 * a + blob.ph * 0.7));
      pts.push([cx + Math.cos(a) * blob.r * k, cy + Math.sin(a) * blob.r * k]);
    }
    let d = `M-3000 -3000H4000V4000H-3000Z M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < N; i++) {
      const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    shape.setAttribute('d', `${d}Z`);
  };
  drawBlob();
  root.classList.add('is-intro');
  const tl = gsap.timeline({ onComplete: finishIntro });
  tl.to('.loader__enter > *', { autoAlpha: 0, y: -10, duration: 0.3, stagger: 0.04, ease: 'power2.in' }, 0)
    .to('.a-loader__word span', { yPercent: -60, autoAlpha: 0, duration: 0.35, stagger: { each: 0.04, from: 'edges' }, ease: 'power2.in' }, 0)
    .to('.a-loader__line, .a-loader__arc', { autoAlpha: 0, duration: 0.3 }, 0)
    .set(loaderEl, { autoAlpha: 0 }, 0.3)
    .add(() => loaderEl.remove(), 0.32)
    .to(blob, { r: far * 1.45, duration: 1.7, ease: 'expo.inOut', onUpdate: drawBlob }, 0.3)
    .to(blob, { amp: 0.22, duration: 0.8, ease: 'sine.out' }, 0.3)
    .to(blob, { amp: 0.05, duration: 0.9, ease: 'sine.in' }, 1.1)
    .to(blob, { ph: 3.2, duration: 1.7, ease: 'none' }, 0.3)
    .fromTo('.film__inner', { scale: 1.18 }, { scale: 1, duration: 2.4, ease: 'expo.out' }, 0.3)
    .fromTo(titleBits, { yPercent: 115, rotate: 7 }, { yPercent: 0, rotate: 0, duration: 1.5, stagger: 0.035, ease: 'expo.out' }, 0.75)
    .fromTo('.hero__intro .eyebrow, .hero__hint, .dial', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.12, ease: 'expo.out' }, 1.3)
    .to('.nav', { autoAlpha: 1, duration: 1, ease: 'power2.out' }, 1.4);
}
