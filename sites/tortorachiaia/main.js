// Tortora Chiaia — BURGY TIMEZ
// Regia: il sito è un mixtape. Un solo attore 3D attraversa la sequenza: il vinile con il burger come
// etichetta. Lo scroll è la mano del DJ: avanti fa girare il disco, indietro lo "scratcha".
// Il canvas WebGL sta sopra gli sfondi delle sezioni (z 2) e sotto i testi (z 3): ogni scena 3D
// compare solo quando la sua sezione è in campo.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, mediaReady,
  webglAvailable, noWebGLFallback, splitText, reducedMotion, isMobile,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = {
  io: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  out: (x) => 1 - Math.pow(1 - x, 3),
  in: (x) => x * x * x,
  back: (x) => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
};
const TAU = Math.PI * 2;
const RPM33 = (33.333 / 60) * TAU;

/* =========================================================================
   SCROLL + VELOCITÀ (la "mano sul disco")
   ========================================================================= */
const lenis = smoothScroll();
let vel = 0;     // velocità istantanea (px per frame circa)
let vs = 0;      // velocità smorzata
if (lenis) lenis.on('scroll', (e) => { vel = e.velocity || 0; });
else {
  let last = scrollY;
  window.addEventListener('scroll', () => { vel = scrollY - last; last = scrollY; }, { passive: true });
}

// progresso 0..1 di una sezione "sticky" (dal suo top in cima al suo bottom in fondo)
// Fluidità: le posizioni delle sezioni si misurano solo al refresh (resize, font, immagini); nel loop si
// ricavano da scrollY. Prima ogni frame leggeva decine di getBoundingClientRect tra una scrittura di stile e
// l'altra (layout forzato a ripetizione).
const secs = Object.fromEntries($$('main section[id]').map((s) => [s.id, s]));
const geo = {};
let docMax = 1;
const measureFns = [];
function measure() {
  const y = scrollY;
  Object.values(secs).forEach((s) => { const r = s.getBoundingClientRect(); geo[s.id] = { top: r.top + y, h: r.height }; });
  docMax = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  measureFns.forEach((fn) => fn());
}
ScrollTrigger.addEventListener('refresh', measure);
if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
function rectOf(id) {
  const g = geo[id];
  if (!g) return secs[id].getBoundingClientRect();
  const top = g.top - scrollY;
  return { top, bottom: top + g.h, height: g.h };
}
function prog(id) {
  const r = rectOf(id);
  const h = r.height - innerHeight;
  return h > 0 ? clamp(-r.top / h) : clamp(1 - r.bottom / (innerHeight + r.height));
}
const inView = (id) => { const r = rectOf(id); return r.top < innerHeight && r.bottom > 0; };

/* =========================================================================
   NAV: piastra a cassette (lato, contatore, traccia)
   ========================================================================= */
const navSide = $('.nav__side');
const navTrack = $('.nav__track');
const navDigits = $$('.nav__counter b');
let side = 'A';
let trackName = 'Intro';
function setTrack(name) {
  if (name === trackName) return;
  trackName = name;
  gsap.to(navTrack, {
    yPercent: -80, autoAlpha: 0, duration: 0.16, ease: 'power2.in', onComplete: () => {
      navTrack.textContent = name;
      gsap.fromTo(navTrack, { yPercent: 80, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.3, ease: 'power3.out' });
    },
  });
}
function setSide(s) {
  if (s === side) return;
  side = s;
  gsap.fromTo(navSide, { rotateX: 0 }, { rotateX: 360, duration: 0.6, ease: 'power3.inOut' });
  navSide.textContent = 'LATO ' + s;
}
Object.values(secs).forEach((sec) => {
  if (sec.id === 'crate') return; // il crate imposta la traccia da solo
  ScrollTrigger.create({
    trigger: sec, start: 'top 50%', end: 'bottom 50%',
    onToggle: (st) => { if (st.isActive) setTrack(sec.dataset.track); },
  });
});
function updateCounter() {
  const n = Math.floor(clamp(scrollY / docMax) * 450);
  const str = String(n).padStart(3, '0');
  navDigits.forEach((d, i) => { if (d.textContent !== str[i]) d.textContent = str[i]; });
}

/* =========================================================================
   SFONDO: colore pieno della pagina per sezione (il canvas lo lascia vedere)
   ========================================================================= */
const root = document.documentElement;
function setBg(c) { gsap.to(document.body, { backgroundColor: c, duration: 0.6, ease: 'power2.out', overwrite: true }); }
ScrollTrigger.create({ trigger: '#drop', start: 'top 50%', end: 'bottom 50%', onToggle: (st) => st.isActive && setBg('#BF2D3E') });
ScrollTrigger.create({ trigger: '#outro', start: 'top 60%', end: 'bottom 50%', onToggle: (st) => st.isActive && setBg('#BF2D3E') });

/* =========================================================================
   CURSORE: un 45 giri che gira con lo scroll
   ========================================================================= */
let cursor = null;
if (!isMobile && matchMedia('(pointer: fine)').matches) {
  cursor = document.createElement('div');
  cursor.className = 'vcur';
  document.body.appendChild(cursor);
  const xTo = gsap.quickTo(cursor, 'x', { duration: 0.3, ease: 'power3' });
  const yTo = gsap.quickTo(cursor, 'y', { duration: 0.3, ease: 'power3' });
  addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); });
  $$('a, button, [data-tilt]').forEach((el) => {
    el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
  });
}
let curRot = 0;

/* =========================================================================
   MARQUEE: scorrono sempre, accelerano con lo scroll, invertono con lo scratch
   ========================================================================= */
// solo i nastri a schermo si muovono; la larghezza si misura al refresh, non a ogni frame
const io = 'IntersectionObserver' in window ? (fn) => new IntersectionObserver((es) => es.forEach(fn), { rootMargin: '10% 0px' }) : null;
const rows = $$('.marquee__row').map((row) => {
  const span = row.querySelector('span');
  for (let i = 0; i < 2; i++) { const c = span.cloneNode(true); c.setAttribute('aria-hidden', 'true'); row.appendChild(c); }
  return { row, span, x: 0, w: 1, vis: !io, speed: parseFloat(row.dataset.speed) || 1 };
});
measureFns.push(() => rows.forEach((m) => { m.w = m.span.offsetWidth || 1; }));
if (io) { const ob = io((e) => { const m = rows.find((r) => r.row === e.target); if (m) m.vis = e.isIntersecting; }); rows.forEach((m) => ob.observe(m.row)); }
function tickMarquees(dt) {
  rows.forEach((m) => {
    if (!m.vis) return;
    const w = m.w;
    const boost = 1 + Math.min(14, Math.abs(vs) * 0.16);
    const dir = vs < -1.5 ? -1 : 1; // scroll all'indietro: il nastro torna indietro
    m.x -= m.speed * dir * boost * 60 * dt;
    m.x = ((m.x % w) - w) % w;
    m.row.style.transform = `translate3d(${m.x.toFixed(1)}px,0,0)`;
  });
}

/* =========================================================================
   VIDEO: scrub del currentTime con smorzamento (keyframe ogni 12 frame)
   ========================================================================= */
// al massimo un seek per frame su tutta la pagina, mai mentre il video cerca, agganciato ai fotogrammi (24 fps)
let seekBudget = 1;
function scrubber(video) {
  const o = { video, ready: false, cur: 0 };
  video.pause();
  const on = () => { o.ready = true; };
  if (video.readyState >= 1) on(); else video.addEventListener('loadedmetadata', on, { once: true });
  o.to = (f) => {
    if (!o.ready || reducedMotion) return;
    const d = video.duration || 1;
    const target = clamp(f) * (d - 0.08);
    o.cur += (target - o.cur) * 0.35;
    if (Math.abs(target - o.cur) < 0.005) o.cur = target;
    const fr = Math.round(o.cur * 24) / 24;
    if (seekBudget < 1 || video.seeking || Math.abs(video.currentTime - fr) < 0.02) return;
    seekBudget = 0;
    video.currentTime = fr;
  };
  return o;
}
const heroVideo = $('.spin__video');
const vSpin = scrubber(heroVideo);
const vSmash = scrubber($('.smash__video'));
const vBuild = scrubber($('.build__video'));
const vNight = scrubber($('.timez__video'));
// video sotto la piega: si caricano quando la sezione si avvicina
['.smash__video', '.build__video', '.timez__video'].forEach((s) => {
  ScrollTrigger.create({ trigger: $(s).closest('section'), start: 'top 250%', once: true, onEnter: () => { $(s).preload = 'auto'; $(s).load(); } });
});

/* =========================================================================
   01 · DROP — testo
   ========================================================================= */
const dropTL = gsap.timeline({ scrollTrigger: { trigger: '#drop', start: 'top top', end: 'bottom bottom', scrub: 0.7 } });
dropTL
  .to('.drop__hint', { autoAlpha: 0, duration: 0.05 }, 0)
  .to('.drop__copy', { yPercent: -18, autoAlpha: 0, ease: 'power2.in', duration: 0.14 }, 0.03)
  .to('.drop__side--a', { x: 60, autoAlpha: 0, duration: 0.2 }, 0.12)
  .to('.drop__side--b', { x: 60, autoAlpha: 0, duration: 0.2 }, 0.14)
  .to('.marquee--hero', { yPercent: 160, rotate: 4, ease: 'power2.in', duration: 0.25 }, 0.45)
  .to('.drop .flood', { opacity: 1, ease: 'power1.in', duration: 0.12 }, 0.86)
  .to({}, { duration: 0.02 }, 0.98);

/* =========================================================================
   02 · SPIN — sweep conico (il braccio che passa), video, "Burger & Co."
   ========================================================================= */
const spinPin = $('.spin__pin');
const spinArm = $('.spin__arm');
const coWords = $$('.spin__co span');
const pickChars = splitText($('.spin__pick'), 'chars');
const spinTL = gsap.timeline({ scrollTrigger: { trigger: '#spin', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
spinTL
  .fromTo(pickChars, { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.004, duration: 0.08, ease: 'power3.out' }, 0.16)
  .fromTo(coWords, { yPercent: 70, scale: 1.6, opacity: 0, rotate: (i) => [-8, 12, 6][i] }, { yPercent: 0, scale: 1, opacity: 1, rotate: 0, stagger: 0.05, duration: 0.14, ease: 'back.out(1.6)' }, 0.28)
  .fromTo('.spin__rpm', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, 0.2)
  .to('.spin__copy', { yPercent: -30, autoAlpha: 0, duration: 0.12, ease: 'power2.in' }, 0.84)
  .to({}, { duration: 0.02 }, 0.98);

/* =========================================================================
   03 · CRATE — schede traccia (il 3D è più sotto)
   ========================================================================= */
const tracks = $$('.track');
const listItems = $$('.crate__list li');
const trackChars = tracks.map((t) => splitText(t.querySelector('.track__name'), 'chars'));
let curTrack = -1;
function showTrack(i) {
  if (i === curTrack) return;
  const prev = curTrack;
  curTrack = i;
  const t = tracks[i];
  if (prev >= 0) gsap.to(tracks[prev], { autoAlpha: 0, y: -30, duration: 0.25, ease: 'power2.in', overwrite: true });
  gsap.fromTo(t, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.5, delay: 0.12, ease: 'power3.out', overwrite: true });
  gsap.fromTo(trackChars[i], { yPercent: 110, rotate: 8 }, { yPercent: 0, rotate: 0, stagger: 0.018, duration: 0.6, delay: 0.14, ease: 'expo.out' });
  listItems.forEach((li, k) => li.classList.toggle('is-on', k === i));
  const ink = t.dataset.ink;
  setBg(t.dataset.color);
  gsap.to('.crate__pin', { color: ink, duration: 0.4 });
  setTrack(listItems[i].textContent.trim());
}
if (webglAvailable()) gsap.set(tracks, { autoAlpha: 0 });
gsap.fromTo('.crate__head', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, scrollTrigger: { trigger: '#crate', start: 'top 60%', end: 'top 10%', scrub: true } });

/* =========================================================================
   04 · SMASH — la finestra della cassetta si apre sulla piastra
   ========================================================================= */
const smashLetters = $$('.smash__word span');
const smashTL = gsap.timeline({ scrollTrigger: { trigger: '#smash', start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
smashTL
  .fromTo('.cassette', { scale: 1 }, { scale: 2.4, autoAlpha: 0, ease: 'power2.in', duration: 0.22 }, 0.06)
  .fromTo(smashLetters, { yPercent: -120, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.02, duration: 0.1, ease: 'back.out(2)' }, 0.26)
  .to(smashLetters, { scaleY: 0.32, scaleX: 1.35, stagger: 0.012, duration: 0.07, ease: 'power4.in' }, 0.46)
  .to('.smash__word', { color: '#fff', duration: 0.04 }, 0.5)
  .to(smashLetters, { scaleY: 1, scaleX: 1, stagger: 0.012, duration: 0.12, ease: 'elastic.out(1, 0.35)' }, 0.56)
  .to('.smash__word', { color: 'rgba(255,255,255,0)', duration: 0.06 }, 0.68)
  .fromTo('.smash__line', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.7)
  .to(['.smash__word', '.smash__line'], { autoAlpha: 0, duration: 0.06 }, 0.93)
  .to({}, { duration: 0.01 }, 0.99);
const smashMedia = $('.smash__media');
const cassette = $('.cassette');
const cassWin = $('.cassette__window');
const smashPinEl = $('.smash__pin');
const reels = $$('.cassette__reel');
// geometria della finestra in coordinate della cassetta (senza transform): misurata al refresh
const cg = { W: 1, H: 1, l: 0, t: 0, w: 0, h: 0, pinH: 1 };
measureFns.push(() => Object.assign(cg, { W: cassette.offsetWidth, H: cassette.offsetHeight, l: cassWin.offsetLeft, t: cassWin.offsetTop, w: cassWin.offsetWidth, h: cassWin.offsetHeight, pinH: smashPinEl.offsetHeight }));
const smashVars = {};
function setVar(el, cache, k, v) { if (cache[k] !== v) { cache[k] = v; el.style.setProperty(k, v); } }

/* =========================================================================
   05 · BUILD — il mixer
   ========================================================================= */
const channels = $$('.ch').map((el) => ({ el, items: el.dataset.items.split('|'), lcd: el.querySelector('.ch__lcd'), idx: 0 }));
gsap.fromTo('.build__head', { autoAlpha: 0, x: -40 }, { autoAlpha: 1, x: 0, scrollTrigger: { trigger: '#build', start: 'top 40%', end: 'top top', scrub: true } });
gsap.fromTo('.mixer', { autoAlpha: 0, y: 80 }, { autoAlpha: 1, y: 0, scrollTrigger: { trigger: '#build', start: 'top 20%', end: 'top -20%', scrub: true } });
const buildMedia = $('.build__media');

/* =========================================================================
   06 · B-SIDES — singoli che escono dalla busta, tilt col puntatore
   ========================================================================= */
autoReveal($('.bsides'));
$$('.single').forEach((s, i) => {
  gsap.from(s, { y: 120, rotate: [-4, 3, -2][i], opacity: 0, duration: 1.1, ease: 'power3.out', delay: i * 0.08, scrollTrigger: { trigger: '.bsides__grid', start: 'top 85%' } });
  ScrollTrigger.create({ trigger: s, start: 'top 60%', end: 'bottom 20%', toggleClass: 'is-out' });
  const sl = s.querySelector('.single__sleeve');
  s.addEventListener('pointermove', (e) => {
    const r = s.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    sl.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 12}deg) translateZ(10px)`;
  });
  s.addEventListener('pointerleave', () => { sl.style.transform = ''; });
});

/* =========================================================================
   07 · TIMEZ — testi dei due lati
   ========================================================================= */
gsap.set('.timez__side--b', { autoAlpha: 0 });
const timezTL = gsap.timeline({ scrollTrigger: { trigger: '#timez', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
timezTL
  .fromTo('.timez__title', { autoAlpha: 0, y: -30 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.02)
  .fromTo('.timez__side--a', { autoAlpha: 0, x: -50 }, { autoAlpha: 1, x: 0, duration: 0.1 }, 0.1)
  .to('.timez__side--a', { autoAlpha: 0, x: -50, duration: 0.08 }, 0.4)
  .to('.timez .flood--mint', { opacity: 0.75, duration: 0.16 }, 0.44)
  .fromTo('.timez__side--b', { autoAlpha: 0, x: 50 }, { autoAlpha: 1, x: 0, duration: 0.1 }, 0.6)
  .to({}, { duration: 0.02 }, 0.98);
ScrollTrigger.create({ trigger: '#timez', start: 'top top', end: 'bottom bottom', onUpdate: (st) => setSide(st.progress > 0.52 ? 'B' : 'A'), onLeave: () => setSide('B'), onLeaveBack: () => setSide('A') });

/* =========================================================================
   08 · GLOVO
   ========================================================================= */
gsap.from('.glovo__title > *', { yPercent: 100, opacity: 0, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.glovo__title', start: 'top 85%' } });
gsap.from('.glovo__text, .glovo .btn', { y: 40, opacity: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.glovo__text', start: 'top 90%' } });
gsap.fromTo('.glovo__scooter', { rotate: -14, y: 120 }, { rotate: 6, y: -40, ease: 'none', scrollTrigger: { trigger: '#glovo', start: 'top bottom', end: 'bottom top', scrub: true } });

/* =========================================================================
   09 · OUTRO
   ========================================================================= */
const outroTL = gsap.timeline({ scrollTrigger: { trigger: '#outro', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
outroTL
  .fromTo('.outro__pick', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.1 }, 0)
  .fromTo('.outro__co', { autoAlpha: 0, scale: 1.3, rotate: -6 }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.14, ease: 'back.out(1.6)' }, 0.06)
  .fromTo('.outro__logo', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.1 }, 0.16)
  .fromTo('.outro__cta, .outro__addr', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.1, stagger: 0.04 }, 0.22)
  .fromTo('.outro__end', { autoAlpha: 0 }, { autoAlpha: 0.8, duration: 0.1 }, 0.75)
  .to({}, { duration: 0.02 }, 0.98);

/* ---------- CTA: pulsanti magnetici (solo puntatore fine) ---------- */
if (!isMobile && matchMedia('(pointer: fine)').matches) {
  $$('.btn, .nav__order').forEach((b) => {
    const k = b.classList.contains('nav__order') ? 0.18 : 0.28;
    const bx = gsap.quickTo(b, 'x', { duration: 0.4, ease: 'power3' });
    const by = gsap.quickTo(b, 'y', { duration: 0.4, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); bx((e.clientX - r.left - r.width / 2) * k); by((e.clientY - r.top - r.height / 2) * k * 1.4); });
    b.addEventListener('pointerleave', () => { bx(0); by(0); });
  });
}
gsap.from('.order__inner > *', { y: 50, opacity: 0, stagger: 0.08, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.order', start: 'top 80%' } });

/* =========================================================================
   LOOP DOM (sempre attivo, anche senza WebGL)
   ========================================================================= */
const grain = $('.grain');
// RGB-split dello scratch: prima --rgb stava su :root e ogni frame invalidava lo stile dell'intero documento.
// Ora va solo sui titoli [data-scratch] a schermo, e solo quando cambia (passi di 0.5 px).
const scratchEls = $$('[data-scratch]').map((el) => ({ el, vis: !io, v: null }));
if (io) { const ob = io((e) => { const m = scratchEls.find((x) => x.el === e.target); if (m) m.vis = e.isIntersecting; }); scratchEls.forEach((m) => ob.observe(m.el)); }
let grainOp = '';
const spinMedia = $('.spin__media');
let lastA = -1;
function domFrame(dt) {
  seekBudget = 1;
  vs += (vel - vs) * 0.18;
  vel *= 0.9;
  const rgb = reducedMotion ? 0 : Math.round(clamp(vs * 0.35, -10, 10) * 2) / 2;
  const rgbS = rgb + 'px';
  scratchEls.forEach((m) => { if (m.vis && m.v !== rgbS) { m.v = rgbS; m.el.style.setProperty('--rgb', rgbS); } });
  tickMarquees(dt);
  updateCounter();
  if (cursor) { curRot += (RPM33 * 0.3 + vs * 0.06) * dt * 57.3; cursor.style.rotate = (curRot % 360).toFixed(1) + 'deg'; }

  // 02 spin
  if (inView('spin')) {
    const pS = prog('spin');
    const a = reducedMotion ? 360 : Math.round(ease.io(range(pS, 0, 0.16)) * 3600) / 10;
    if (a !== lastA) {
      lastA = a;
      spinPin.style.setProperty('--a', a + 'deg');
      spinArm.style.opacity = a > 0.5 && a < 359.5 ? 1 : 0;
      // a giro completo la maschera conica si toglie: il video non va più ricomposto con la maschera
      spinMedia.classList.toggle('is-full', a >= 359.9);
    }
    vSpin.to(range(pS, 0.04, 0.96));
  }
  // 04 smash: finestra della cassetta → schermo intero
  const rSm = rectOf('smash');
  if (rSm.top < innerHeight && rSm.bottom > 0) {
    const p = prog('smash');
    const o = ease.io(range(p, 0.03, 0.24));
    const vw = innerWidth, vh = innerHeight;
    // la finestra segue la cassetta (anche mentre questa scala), poi si apre a tutto schermo.
    // Rettangolo calcolato dalla scala GSAP e dalla geometria misurata al refresh (niente layout nel loop).
    const sc = gsap.getProperty(cassette, 'scale') || 1;
    const pinTop = Math.min(Math.max(rSm.top, 0), rSm.bottom - cg.pinH);
    const cx = vw / 2, cy = pinTop + cg.pinH / 2;
    const wl = cx + (cg.l - cg.W / 2) * sc, wt = cy + (cg.t - cg.H / 2) * sc;
    const wr = wl + cg.w * sc, wb = wt + cg.h * sc;
    setVar(smashMedia, smashVars, '--t', lerp(wt - pinTop, 0, o).toFixed(1) + 'px');
    setVar(smashMedia, smashVars, '--b', lerp(pinTop + cg.pinH - wb, 0, o).toFixed(1) + 'px');
    setVar(smashMedia, smashVars, '--l', lerp(wl, 0, o).toFixed(1) + 'px');
    setVar(smashMedia, smashVars, '--r', lerp(vw - wr, 0, o).toFixed(1) + 'px');
    setVar(smashMedia, smashVars, '--rad', lerp(14, 0, o).toFixed(1) + 'px');
    if (o < 1) reels.forEach((r, i) => { r.style.rotate = ((scrollY * 0.6 + i * 40) % 360).toFixed(1) + 'deg'; });
    vSmash.to(range(p, 0.08, 0.92));
  }
  // 05 build: strappo diagonale + mixer
  if (inView('build')) {
    const p = prog('build');
    const tear = reducedMotion ? -10 : lerp(108, -10, ease.out(range(p, 0, 0.14)));
    setVar(buildMedia, smashVars, '--tear', tear.toFixed(1) + '%');
    vBuild.to(range(p, 0.1, 0.86));
    channels.forEach((c, i) => {
      const f = range(p, 0.16 + i * 0.17, 0.16 + (i + 1) * 0.17);
      const fs = f.toFixed(3);
      if (c.f !== fs) { c.f = fs; c.el.style.setProperty('--f', fs); c.el.classList.toggle('is-live', f > 0 && f < 1); }
      const idx = Math.min(c.items.length - 1, Math.floor(f * c.items.length));
      if (idx !== c.idx) { c.idx = idx; c.lcd.textContent = c.items[idx]; }
    });
  }
  // 07 timez
  if (inView('timez')) vNight.to(prog('timez'));

  // grana carta: piena sui colori pieni, leggera sopra i video
  const onVideo = ['spin', 'smash', 'build', 'timez'].some((id) => { const r = rectOf(id); return r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5; });
  const go = onVideo ? '0.16' : '0.55';
  if (go !== grainOp) { grainOp = go; grain.style.opacity = go; }
}

/* =========================================================================
   3D
   ========================================================================= */
const loaded = [];
let three = null;

function loadImg(src) {
  return new Promise((res) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
}

function buildScene() {
  const stage = createStage({ fov: 30, cameraPosition: [0, 6, 8], exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  // filtro anisotropo 4× (prima il massimo, 16×): a schermo identico, molto meno costoso sulle GPU deboli
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  // risoluzione adattiva: se i frame restano lenti a lungo, la densità di pixel scende a gradini (mai sotto 1×)
  {
    let slow = 0, dpr = renderer.getPixelRatio();
    stage.onFrame((t, dt) => {
      if (renderer.domElement.style.visibility === 'hidden') return;
      slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 60 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); slow = 0; }
    });
  }

  /* --- ambiente riflesso procedurale (softbox rosso / menta / bianco) --- */
  {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#2a2124'); g.addColorStop(0.5, '#0c0a0b'); g.addColorStop(1, '#050405');
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#ffffff'; x.fillRect(200, 22, 120, 34);
    x.fillStyle = '#ff4a5c'; x.fillRect(40, 70, 70, 80);
    x.fillStyle = '#7fffe4'; x.fillRect(380, 64, 60, 90);
    x.fillStyle = '#ffd27a'; x.fillRect(250, 150, 40, 20);
    const env = new THREE.CanvasTexture(c); env.mapping = THREE.EquirectangularReflectionMapping; env.colorSpace = THREE.SRGBColorSpace;
    scene.environment = env;
  }
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-3, 6, 4); scene.add(key);

  /* --- materiale vinile: solchi + riflesso anisotropo che resta fermo mentre il disco gira --- */
  function vinylMat(rIn, rOut) {
    return new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true,
      uniforms: {
        uSpin: { value: 0 }, uLight: { value: 0.6 }, uOpacity: { value: 1 },
        uA: { value: new THREE.Color('#ff5a6a') }, uB: { value: new THREE.Color('#7ff0d8') },
        uIn: { value: rIn }, uOut: { value: rOut },
      },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        varying vec2 vP; uniform float uSpin, uLight, uOpacity, uIn, uOut; uniform vec3 uA, uB;
        float band(float r, float c){ return 1.0 - smoothstep(0.0, 0.010 * uOut, abs(r - c)); }
        void main(){
          float r = length(vP);
          float rn = (r - uIn) / (uOut - uIn);
          float th = atan(vP.y, vP.x) + uSpin;
          float g = sin(r / uOut * 900.0) * 0.5 + 0.5;
          float g2 = sin(r / uOut * 173.0 + 1.7) * 0.5 + 0.5;
          float gap = band(rn, 0.2) + band(rn, 0.38) + band(rn, 0.55) + band(rn, 0.72) + band(rn, 0.88);
          float lead = smoothstep(0.965, 0.99, rn);
          float s = pow(abs(cos(th - uLight)), 70.0);
          float s2 = pow(abs(cos(th - uLight - 0.12)), 420.0);
          float s3 = pow(abs(cos(th - uLight + 1.2)), 30.0);
          vec3 tint = mix(uA, uB, step(0.0, sin(th - uLight)));
          vec3 col = vec3(0.028, 0.026, 0.03) + 0.03 * g * g2 + 0.025 * s3 * g;
          col += tint * s * (0.12 + 0.4 * g) * (1.0 - gap * 0.8) * 0.75;
          col += vec3(1.0) * s2 * 0.55 * g;
          col += vec3(0.05) * gap + vec3(0.04) * lead;
          gl_FragColor = vec4(col, uOpacity);
        }`,
    });
  }

  /* --- etichetta: carta rossa/menta, burger al centro, testo in cerchio --- */
  const LABEL = 1024;
  function makeLabel() {
    const c = document.createElement('canvas'); c.width = c.height = LABEL;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
    return { c, tex };
  }
  function drawLabel(lab, { bg, ink, img, crop = [0.5, 0.5, 0.86], ring, paper }) {
    const S = LABEL, c = S / 2, x = lab.c.getContext('2d');
    x.clearRect(0, 0, S, S);
    x.save(); x.beginPath(); x.arc(c, c, c, 0, TAU); x.clip();
    x.fillStyle = bg; x.fillRect(0, 0, S, S);
    if (paper) { x.globalCompositeOperation = 'overlay'; x.globalAlpha = 0.55; x.drawImage(paper, 0, 0, S, S); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    const rB = c * 0.6;
    if (img) {
      x.save(); x.beginPath(); x.arc(c, c, rB, 0, TAU); x.clip();
      const sw = Math.min(img.width, img.height) * crop[2];
      x.drawImage(img, img.width * crop[0] - sw / 2, img.height * crop[1] - sw / 2, sw, sw, c - rB, c - rB, rB * 2, rB * 2);
      x.restore();
    }
    x.lineWidth = S * 0.007; x.strokeStyle = ink;
    x.beginPath(); x.arc(c, c, rB + S * 0.014, 0, TAU); x.stroke();
    x.beginPath(); x.arc(c, c, c * 0.965, 0, TAU); x.stroke();
    // testo in cerchio (riempie l'intero giro)
    x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `800 ${Math.round(S * 0.06)}px "Barlow Condensed", sans-serif`;
    const chars = [...ring];
    const rT = c * 0.815;
    const widths = chars.map((ch) => x.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0);
    const k = (TAU * rT) / total;
    let a = -Math.PI / 2;
    chars.forEach((ch, i) => {
      const adv = (widths[i] * k) / rT;
      a += adv / 2;
      x.save(); x.translate(c + Math.cos(a) * rT, c + Math.sin(a) * rT); x.rotate(a + Math.PI / 2); x.fillText(ch, 0, 0); x.restore();
      a += adv / 2;
    });
    x.fillStyle = '#0c0b0c'; x.beginPath(); x.arc(c, c, S * 0.02, 0, TAU); x.fill();
    x.restore();
    lab.tex.needsUpdate = true;
  }

  /* --- un disco completo (vinile + etichette fronte/retro + bordo) --- */
  function makeRecord({ R = 2, label = 0.34, seg = isMobile ? 128 : 220, edge = true } = {}) {
    const g = new THREE.Group();
    const rIn = R * label;
    const mat = vinylMat(rIn, R);
    const vinyl = new THREE.Mesh(new THREE.RingGeometry(rIn, R, seg, 6), mat);
    g.add(vinyl);
    const labA = makeLabel(), labB = makeLabel();
    const front = new THREE.Mesh(new THREE.CircleGeometry(rIn, 96), new THREE.MeshBasicMaterial({ map: labA.tex, toneMapped: false, transparent: true }));
    front.position.z = 0.004;
    const back = new THREE.Mesh(new THREE.CircleGeometry(rIn, 96), new THREE.MeshBasicMaterial({ map: labB.tex, toneMapped: false, transparent: true }));
    back.position.z = -0.004; back.rotation.y = Math.PI;
    g.add(front, back);
    if (edge) {
      const e = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.02, seg, 1, true), new THREE.MeshStandardMaterial({ color: 0x0d0c0d, roughness: 0.35, metalness: 0.2 }));
      e.rotation.x = Math.PI / 2; g.add(e);
    }
    return { g, mat, vinyl, front, back, labA, labB, R };
  }

  /* ---------------- SCENA A/D: il giradischi ---------------- */
  const deck = new THREE.Group();
  deck.rotation.y = 0.9; // il braccio finisce dietro il disco: sempre in campo
  scene.add(deck);
  // piatto con i puntini stroboscopici sul bordo
  const strobe = document.createElement('canvas'); strobe.width = 1024; strobe.height = 64;
  {
    const x = strobe.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#d9d9db'); gr.addColorStop(0.5, '#8d8e92'); gr.addColorStop(1, '#4a4b4e');
    x.fillStyle = gr; x.fillRect(0, 0, 1024, 64);
    x.fillStyle = '#1a1a1c';
    for (let row = 0; row < 3; row++) for (let i = 0; i < 180; i++) { x.beginPath(); x.arc(i * (1024 / 180) + (row % 2) * 2.8, 14 + row * 18, 2.1, 0, TAU); x.fill(); }
  }
  const strobeTex = new THREE.CanvasTexture(strobe); strobeTex.colorSpace = THREE.SRGBColorSpace;
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(2.16, 2.16, 0.18, 128), [
    new THREE.MeshStandardMaterial({ map: strobeTex, metalness: 0.85, roughness: 0.32 }),
    new THREE.MeshStandardMaterial({ color: 0x161415, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0x0b0b0b }),
  ]);
  platter.position.y = -0.1;
  deck.add(platter);
  // ombra morbida
  const shadowC = document.createElement('canvas'); shadowC.width = shadowC.height = 128;
  { const x = shadowC.getContext('2d'); const gr = x.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }
  const shadowTex = new THREE.CanvasTexture(shadowC);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 7.4), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.6 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.3;
  deck.add(shadow);
  // disco principale, steso sul piatto
  const main = makeRecord({ R: 2 });
  main.g.rotation.x = -Math.PI / 2;
  main.g.position.y = 0.012;
  deck.add(main.g);
  // braccio (pivot fuori dal piatto, in alto a destra)
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe8e8ea, metalness: 1, roughness: 0.22 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1a1c, metalness: 0.5, roughness: 0.45 });
  const PIV = new THREE.Vector3(2.75, 0, -1.75);
  const ARM_L = 3.05;
  const armBase = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.34, 48), dark);
  armBase.position.set(PIV.x, 0.02, PIV.z); deck.add(armBase);
  const armYaw = new THREE.Group(); armYaw.position.set(PIV.x, 0.24, PIV.z); deck.add(armYaw);
  const armLift = new THREE.Group(); armYaw.add(armLift);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 32), chrome); armLift.add(ring);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, ARM_L, 16), chrome);
  tube.rotation.x = Math.PI / 2; tube.position.z = ARM_L / 2; armLift.add(tube);
  const weight = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 32), dark);
  weight.rotation.x = Math.PI / 2; weight.position.z = -0.42; armLift.add(weight);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.42), dark);
  head.position.set(0, -0.06, ARM_L + 0.1); armLift.add(head);
  const cart = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.16), new THREE.MeshStandardMaterial({ color: 0xBF2D3E, roughness: 0.5 }));
  cart.position.set(0, -0.13, ARM_L + 0.12); armLift.add(cart);
  const fingerLift = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.03), chrome); fingerLift.position.set(0.15, -0.04, ARM_L + 0.22); armLift.add(fingerLift);
  // angolo del braccio per un raggio dato della puntina (bisezione)
  const tipR = (yaw) => Math.hypot(PIV.x + Math.sin(yaw) * (ARM_L + 0.12), PIV.z + Math.cos(yaw) * (ARM_L + 0.12));
  function yawFor(r) {
    let lo = -1.2, hi = 0; // tipR decresce andando verso yaw negativi
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (tipR(m) > r) hi = m; else lo = m; }
    return (lo + hi) / 2;
  }
  const YAW_REST = 0.02; // braccio a riposo: parallelo, fuori dal disco
  const YAW_OUT = yawFor(1.9), YAW_IN = yawFor(0.95);

  /* ---------------- SCENA B: crate digging ---------------- */
  const crate = new THREE.Group(); scene.add(crate);
  const SL = 2.6;
  const sleeveCols = ['#BF2D3E', '#62BDAA', '#FFC144', '#141112', '#F4A591'];
  const sleeves = sleeveCols.map((col, i) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, -i * 0.46);
    crate.add(pivot);
    const edgeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(0.55), toneMapped: false });
    const frontMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const backMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(0.8), toneMapped: false });
    const box = new THREE.Mesh(new THREE.BoxGeometry(SL, SL, 0.05), [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat]);
    box.position.y = SL / 2;
    pivot.add(box);
    const rec = makeRecord({ R: SL * 0.46, seg: 128, edge: false });
    rec.g.position.set(0, SL / 2, -0.07);
    pivot.add(rec.g);
    return { pivot, box, frontMat, edgeMat, backMat, rec };
  });
  const crateShadow = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.35 }));
  crateShadow.rotation.x = -Math.PI / 2; crateShadow.position.set(0, -0.01, -0.9); crate.add(crateShadow);

  /* ---------------- SCENA C: il disco si gira (Burgy Timez) ---------------- */
  const big = makeRecord({ R: 2 });
  scene.add(big.g);

  /* ---------------- texture (immagini) ---------------- */
  const imgs = Promise.all([
    loadImg('media/tex/label.webp'), loadImg('media/official/paper.webp'),
    ...[1, 2, 3, 4, 5].map((i) => loadImg(`media/sleeve-${i}.webp`)),
    document.fonts.load('800 60px "Barlow Condensed"').catch(() => null),
  ]).then(([label, paper, ...rest]) => {
    const sl = rest.slice(0, 5);
    const ringA = 'TORTORA · BURGERS & CO. · LATO A · CHIAIA · 33⅓ · ';
    const ringB = 'TORTORA · BURGERS & CO. · LATO B · NAZIONALE · 33⅓ · ';
    drawLabel(main.labA, { bg: '#BF2D3E', ink: '#fff', img: label, ring: ringA, paper });
    drawLabel(main.labB, { bg: '#62BDAA', ink: '#10201c', img: label, ring: ringB, paper });
    drawLabel(big.labA, { bg: '#BF2D3E', ink: '#fff', img: label, ring: ringA, paper });
    drawLabel(big.labB, { bg: '#62BDAA', ink: '#10201c', img: sl[2], crop: [0.5, 0.52, 0.6], ring: ringB, paper });
    const names = ['A1 · SMASHBACONTORTORA · ', 'A2 · IL TORTORA · ', 'A3 · PORCOSMASH · ', 'A4 · APOCALYPSE NOW · ', 'A5 · AMERICANO · '];
    const inks = ['#fff', '#10201c', '#2a1606', '#fff', '#3a0d14'];
    sleeves.forEach((s, i) => {
      if (sl[i]) {
        const t = new THREE.Texture(sl[i]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.needsUpdate = true;
        s.frontMat.map = t; s.frontMat.needsUpdate = true;
      }
      drawLabel(s.rec.labA, { bg: sleeveCols[i], ink: inks[i], img: sl[i], crop: [0.5, 0.52, 0.62], ring: names[i] + 'TORTORA · ', paper });
      drawLabel(s.rec.labB, { bg: sleeveCols[i], ink: inks[i], img: null, ring: names[i] + 'LATO A · ', paper });
    });
  });
  loaded.push(imgs);

  /* ---------------- regia ---------------- */
  const tmpV = new THREE.Vector3();
  const camPos = new THREE.Vector3(0, 6, 8), camTgt = new THREE.Vector3();
  const vlerp = (out, a, b, t) => out.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
  let spinA = 0, spinBig = 0, spinCrate = 0;
  let intro = reducedMotion ? 1 : 0;       // 0→1: il disco cade sul piatto e il braccio entra
  let started = false;
  let glOpacity = 0;
  const canvas = renderer.domElement;
  let lastOp = '', lastVis = '';

  stage.onFrame((t, dt, ptr) => {
    const aspect = innerWidth / innerHeight;
    const fitK = Math.max(1, 1.25 / aspect);   // su schermi verticali la camera arretra
    const mob = aspect < 0.9;
    const scratch = reducedMotion ? 0 : clamp(vs * 0.09, -9, 9);

    if (started && intro < 1) intro = Math.min(1, intro + dt / 2.1);
    const rDrop = rectOf('drop'), rCrate = rectOf('crate'), rTimez = rectOf('timez'), rOutro = rectOf('outro');
    const H = innerHeight;
    let sceneId = null, op = 0;
    if (rDrop.bottom > H * 0.02) { sceneId = 'drop'; op = 1; }
    else if (rCrate.top < H * 0.55 && rCrate.bottom > H * 0.4) { sceneId = 'crate'; op = clamp((H * 0.55 - rCrate.top) / (H * 0.45)) * clamp((rCrate.bottom - H * 0.4) / (H * 0.4)); }
    else if (rTimez.top < H * 0.1 && rTimez.bottom > H * 0.5) { sceneId = 'timez'; op = clamp((H * 0.1 - rTimez.top) / (H * 0.4)) * clamp((rTimez.bottom - H * 0.5) / (H * 0.4)); }
    else if (rOutro.top < H * 0.7) { sceneId = 'outro'; op = clamp((H * 0.7 - rOutro.top) / (H * 0.5)); }
    glOpacity += (op - glOpacity) * 0.25;
    if (Math.abs(glOpacity - op) < 0.002) glOpacity = op;
    // 3D spento fuori scena: canvas nascosto (render saltato) quando nessuna scena è in campo
    const os = glOpacity.toFixed(3), vis = glOpacity < 0.01 ? 'hidden' : 'visible';
    if (os !== lastOp) { lastOp = os; canvas.style.opacity = os; }
    if (vis !== lastVis) { lastVis = vis; canvas.style.visibility = vis; }
    deck.visible = sceneId === 'drop' || sceneId === 'outro';
    crate.visible = sceneId === 'crate';
    big.g.visible = sceneId === 'timez';
    if (!sceneId) return;

    if (sceneId === 'drop' || sceneId === 'outro') {
      const isOut = sceneId === 'outro';
      deck.rotation.y = mob ? 0.3 : 0.9;
      const p = isOut ? prog('outro') : prog('drop');
      // velocità del piatto: 33⅓ + scratch; nel finale rallenta fino a fermarsi
      const slow = isOut ? 1 - ease.io(range(p, 0.35, 0.85)) : 1;
      const omega = RPM33 * 0.55 * slow * (isOut ? 1 : ease.out(intro)) + scratch * (isOut ? slow : 1);
      spinA += omega * dt;
      main.g.rotation.z = -spinA;
      main.mat.uniforms.uSpin.value = -spinA;
      main.mat.uniforms.uLight.value = 0.7 + ptr.sx * 0.5;
      // braccio: entra con l'intro, avanza verso il centro con lo scroll, nel finale si alza e torna
      let yaw, lift;
      if (!isOut) {
        const e = ease.io(range(intro, 0.35, 0.85));
        yaw = lerp(YAW_REST, YAW_OUT, e);
        yaw = lerp(yaw, YAW_IN, range(p, 0.05, 0.6) * e);
        lift = 0.14 * (1 - ease.out(range(intro, 0.75, 1)));
      } else {
        const back = ease.io(range(p, 0.18, 0.5));
        yaw = lerp(lerp(YAW_OUT, YAW_IN, 0.85), YAW_REST, back);
        lift = 0.14 * Math.sin(Math.PI * range(p, 0.12, 0.56));
      }
      armYaw.rotation.y = yaw;
      armLift.rotation.x = -lift;
      // il disco cade sul piatto all'avvio
      const xi = range(intro, 0, 0.55);
      const drop = isOut ? 1 : ease.in(Math.min(1, xi / 0.72));
      const bounce = isOut ? 0 : Math.max(0, Math.sin(((xi - 0.72) / 0.28) * Math.PI)) * 0.22 * (xi > 0.72 ? 1 : 0);
      main.g.position.y = 0.012 + (1 - drop) * 2.6 + bounce;
      main.g.rotation.y = (1 - drop) * 0.5;

      // camera
      if (!isOut) {
        const k1 = ease.io(range(p, 0.08, 0.5));
        const k2 = ease.in(range(p, 0.5, 0.92));
        const c0 = mob ? [0.6, 7.2 * fitK * 0.62, 7.0 * fitK * 0.62] : [-1.2, 5.8, 7.4];
        const t0 = mob ? [0.15, 0, -1.4 * fitK * 0.5] : [-1.95, -0.2, 0.6];
        const c1 = [0, 9.5 * (mob ? fitK * 0.6 : 1), 0.6];
        const t1 = [0, 0, 0];
        const c2 = [0, 0.75, 0.05];
        vlerp(camPos, c0, c1, k1); vlerp(tmpV, camPos.toArray(), c2, k2); camPos.copy(tmpV);
        vlerp(camTgt, t0, t1, k1);
        // micro-movimento col puntatore + intro dolly
        camPos.x += ptr.sx * 0.35 * (1 - k2); camPos.y += ptr.sy * 0.2 * (1 - k2);
        camPos.z += (1 - ease.out(intro)) * 2.2;
      } else {
        const c0 = mob ? [1.4, 7.6 * fitK * 0.6, 6.2 * fitK * 0.6] : [2.0, 5.6, 7.8];
        const t0 = mob ? [0, 0, -2.3 * fitK * 0.5] : [-2.5, -1.0, 0.0];
        const drift = p * 0.8;
        camPos.set(c0[0] - drift, c0[1] + drift * 0.6, c0[2]);
        camTgt.set(...t0);
        camPos.x += ptr.sx * 0.35; camPos.y += ptr.sy * 0.2;
      }
      camera.position.copy(camPos);
      camera.up.set(0, 1, 0);
      camera.lookAt(camTgt);
    }

    if (sceneId === 'crate') {
      const p = prog('crate');
      const tt = range(p, 0.04, 0.97) * 5;
      const cur = Math.min(4, Math.floor(tt));
      showTrack(cur);
      const enter = ease.out(range(p, 0, 0.06));
      crate.position.set(mob ? 0 : 0.55, -0.15 - (1 - enter) * 2.5, 0);
      sleeves.forEach((s, i) => {
        const f = tt - i;                                   // tempo locale della traccia i
        const flip = i < 4 ? ease.io(range(f, 0.74, 1.0)) : 0;
        s.pivot.rotation.x = lerp(-0.13, 1.62, flip);
        const out = i === cur ? ease.out(range(f, 0.08, 0.42)) * (1 - ease.in(range(f, 0.6, 0.78))) : 0;
        s.rec.g.position.y = SL / 2 + out * SL * 0.55;
        s.rec.g.position.x = out * 0.15;
        spinCrate += i === cur ? (RPM33 * 0.25 * out + scratch * 0.6) * dt : 0;
        s.rec.g.rotation.z = -spinCrate * (i === cur ? 1 : 0);
        s.rec.mat.uniforms.uSpin.value = s.rec.g.rotation.z;
        s.rec.mat.uniforms.uLight.value = 1.2 + ptr.sx * 0.6;
        // le buste dietro sono più scure (profondità)
        const depth = clamp((i - tt) * 0.35, 0, 0.7);
        s.frontMat.color.setScalar(1 - depth * 0.6);
        s.box.visible = flip < 0.999;
        s.rec.g.visible = flip < 0.6;
      });
      const d = Math.max(8.4, (SL * (mob ? 1.5 : 1.25)) / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.min(aspect, 1.2)));
      camPos.set(ptr.sx * 0.4, 3.1 + ptr.sy * 0.2, d);
      camTgt.set(mob ? 0 : 0.2, mob ? 1.75 : 1.85, -0.4);
      camera.position.copy(camPos); camera.lookAt(camTgt);
    }

    if (sceneId === 'timez') {
      const p = prog('timez');
      const inE = ease.out(range(p, 0, 0.14));
      const outE = ease.in(range(p, 0.9, 1));
      const flip = ease.io(range(p, 0.42, 0.6));
      spinBig += (RPM33 * 0.35 + scratch) * dt;
      big.g.rotation.set(Math.sin(flip * Math.PI) * 0.25, flip * Math.PI + ptr.sx * 0.12, 0);
      big.g.rotateZ(-spinBig);
      big.mat.uniforms.uSpin.value = -spinBig;
      big.mat.uniforms.uLight.value = 0.9 + ptr.sx * 0.6 + flip * 2.0;
      const s = lerp(0.35, 1, inE) * (1 - outE * 0.7);
      big.g.scale.setScalar(s * (mob ? 0.8 : 0.8));
      big.g.position.set(0, (mob ? 1.2 : -0.65) + (1 - inE) * -4 + outE * 4, 0);
      camera.position.set(ptr.sx * 0.3, ptr.sy * 0.2, mob ? 18 : 10.5);
      camera.lookAt(0, mob ? 0 : -0.1, 0);
    }
  });

  three = { start: () => { started = true; } };
}

/* =========================================================================
   AVVIO
   ========================================================================= */
measure();
const gl = webglAvailable();
if (gl) buildScene(); else noWebGLFallback();
gsap.ticker.add((time, deltaMs) => domFrame(Math.min(0.05, (deltaMs || 16) / 1000)));

// intro: il logo entra prima del disco (wow < 2 s)
gsap.set('.drop__copy > *', { autoAlpha: 0, y: 40 });
boot([mediaReady(heroVideo), ...loaded], {
  onReady: () => {
    if (three) three.start();
    gsap.to('.drop__copy > *', { autoAlpha: 1, y: 0, stagger: 0.12, duration: 1, ease: 'expo.out', delay: 0.25 });
    gsap.from('.drop__logo img', { scale: 0.8, rotate: -4, duration: 1.4, ease: 'elastic.out(1, 0.55)', delay: 0.3 });
    gsap.from('.marquee--hero', { yPercent: 200, duration: 1, ease: 'power3.out', delay: 0.6 });
  },
});
