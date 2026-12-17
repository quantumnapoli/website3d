// Ciccia e Briciole — BRICIOLE
// Regia: un solo sistema di particelle (migliaia di briciole) fa morphing tra forme lungo tutto lo scroll:
// pioggia → nome → scia → Bacon Burger fotografico → burger esploso → esplosione → "2015" → emblema ufficiale.
// Ogni forma vive in due DataTexture (posizione+taglia, colore+ombreggiatura) lette con texelFetch(gl_VertexID):
// lo shader miscela la forma A e la forma B con stagger per briciola, turbolenza durante il viaggio e
// repulsione dal puntatore. Sotto il canvas un "backdrop" di carta con bordo a morso fa i cambi di fondo.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, mediaReady,
  webglAvailable, noWebGLFallback, customCursor, splitText, reducedMotion, isMobile,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const root = document.documentElement;
if (reducedMotion) root.classList.add('reduced');
const hasGL = webglAvailable();
if (!hasGL) noWebGLFallback();

/* =========================================================================
   SCROLL + PIN (il pin va creato per primo: cambia l'altezza della pagina)
   ========================================================================= */
const lenis = smoothScroll();

const rivLines = $$('.riv__line').map((l) => splitText(l, 'chars'));
const rivTL = gsap.timeline({
  scrollTrigger: { trigger: '#rivoluzione', start: 'top top', end: '+=170%', pin: true, scrub: 0.8, refreshPriority: 1 },
});
rivTL
  .from(rivLines[0], { yPercent: 110, rotate: 8, stagger: 0.015, duration: 0.18, ease: 'power3.out' }, 0)
  .from(rivLines[1], { yPercent: 110, rotate: 8, stagger: 0.015, duration: 0.18, ease: 'power3.out' }, 0.08)
  .from('.riv__kicker', { autoAlpha: 0, x: -30, duration: 0.1 }, 0)
  .fromTo('.riv__stamp', { autoAlpha: 0, scale: 2.6, rotate: -22 }, { autoAlpha: 1, scale: 1, rotate: -6, duration: 0.12, ease: 'back.out(2.2)' }, 0.38)
  .from('.riv__quote', { autoAlpha: 0, y: 40, duration: 0.14 }, 0.55)
  .to('.riv__title', { yPercent: -8, duration: 0.3, ease: 'none' }, 0.7)
  .to({}, { duration: 0.01 }, 0.99);

customCursor();
autoReveal();

/* ---------- geometria delle sezioni ---------- */
const sections = $$('main > section[id], main > .pin-spacer > section[id]');
const triggerOf = (sec) => sec.closest('.pin-spacer') || sec;
const geo = {};
function measure() {
  sections.forEach((s) => {
    const el = triggerOf(s);
    const top = el.getBoundingClientRect().top + scrollY;
    const h = el.offsetHeight;
    geo[s.id] = { top, h, len: Math.max(1, h - innerHeight) };
  });
}
const T = (id, f) => geo[id].top + f * geo[id].len;
const prog = (id) => clamp((scrollY - geo[id].top) / geo[id].len);

/* ---------- nav: capitolo corrente ---------- */
const navNum = $('.nav__num');
const navLabel = $('.nav__label');
let lastSec = null;
function updateNav() {
  // posizioni misurate al refresh: niente layout forzato nel loop
  const mid = scrollY + innerHeight * 0.5;
  let cur = sections[0];
  for (const s of sections) {
    const g = geo[s.id];
    if (g.top <= mid && g.top + g.h > mid) { cur = s; break; }
  }
  if (cur === lastSec) return;
  lastSec = cur;
  gsap.to([navNum, navLabel], { yPercent: -60, autoAlpha: 0, duration: 0.15, ease: 'power2.in', overwrite: true, onComplete: () => {
    navNum.textContent = cur.dataset.num || '';
    navLabel.textContent = cur.dataset.name || '';
    gsap.fromTo([navNum, navLabel], { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.3, stagger: 0.04, ease: 'power3.out' });
  } });
}

/* =========================================================================
   BACKDROP: la carta sale seguendo il bordo superiore della sezione, con un bordo "a morso"
   ========================================================================= */
// Fluidità: il bordo "a morso" è un clip-path statico (calcolato una volta) e la carta sale con un transform
// composito. Prima un poligono di 43 punti a tutto schermo veniva ricalcolato e ridisegnato a ogni frame.
const paper = $('.backdrop__paper');
const navEl = $('.nav');
const EDGE = Array.from({ length: 41 }, (_, i) => {
  const x = i / 40;
  return { x: x * 100, o: Math.sin(x * 37.1) * 0.55 + Math.sin(x * 91.7 + 1.3) * 0.3 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.5 };
});
{
  // la carta è alta 120vh: il bordo sta a 4vh dal suo lato superiore (ampiezza in vh, come prima)
  const amp = isMobile ? 1.6 : 2.4;
  const pts = EDGE.slice().reverse().map((p) => `${p.x}% ${((4 + p.o * amp) / 1.2).toFixed(2)}%`).join(',');
  paper.style.clipPath = `polygon(0 100%, 100% 100%, ${pts})`;
}
const zones = [
  { id: 'rivoluzione', hide: () => T('ciccia', 0.24) },
  { id: 'ingredienti', hide: () => T('chips', 0.2) },
  { id: 'firenze', hide: () => Infinity },
];
let lastEdge = -1, onPaper = null;
function updatePaper() {
  let e = 1.08;
  for (const z of zones) {
    if (scrollY >= z.hide()) continue;
    const top = (geo[z.id].top - scrollY) / innerHeight;
    if (top < 1.05) { e = Math.max(-0.06, top); break; }
  }
  // testi della nav scuri quando passano sulla carta (prima: mix-blend-mode difference sul layer fisso)
  const op = e * innerHeight < 52;
  if (op !== onPaper) { onPaper = op; navEl.classList.toggle('on-paper', op); }
  if (Math.abs(e - lastEdge) < 0.0004) return;
  lastEdge = e;
  if (e >= 1.06) { paper.style.visibility = 'hidden'; return; }
  paper.style.visibility = 'visible';
  paper.style.transform = `translate3d(0,${((e - 0.04) * innerHeight).toFixed(1)}px,0)`;
}

/* =========================================================================
   VIDEO: scrub smorzato del currentTime (keyframe ogni 12 frame)
   ========================================================================= */
function scrubber(video) {
  const o = { video, ready: false, cur: 0, target: 0 };
  video.pause();
  const on = () => { o.ready = true; };
  if (video.readyState >= 1) on(); else video.addEventListener('loadedmetadata', on, { once: true });
  o.set = (f) => { o.target = clamp(f); };
  o.tick = () => {
    if (!o.ready || reducedMotion) return false;
    const d = video.duration || 1;
    const t = o.target * (d - 0.08);
    o.cur += (t - o.cur) * 0.3;
    if (Math.abs(t - o.cur) < 0.005) o.cur = t;
    const fr = Math.round(o.cur * 24) / 24;
    if (video.seeking || Math.abs(video.currentTime - fr) < 0.02) return false;
    video.currentTime = fr;
    return true;
  };
  if (!reducedMotion) {
    // una volta visibile, carica tutto: lo scrub ha bisogno dell'intero file
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { video.preload = 'auto'; video.load(); io.disconnect(); } }, { rootMargin: '150% 0px' });
    io.observe(video);
  }
  return o;
}
const vids = {
  ciccia: scrubber($('#ciccia video')),
  hero: scrubber($('#briciole video')),
  chips: scrubber($('#chips video')),
  ketchup: scrubber($('#counter video')),
};

/* =========================================================================
   SCENE DOM
   ========================================================================= */
const st = (id, extra = {}) => ({ trigger: '#' + id, start: 'top top', end: 'bottom bottom', scrub: 0.7, ...extra });

// 01 · hero
const trailWords = $$('.hero__trail span');
// il nome si sbriciola, un iris si apre sul film: le briciole diventano il Bacon Burger, strato su strato
const heroEnd = $$('.hero__end span');
gsap.timeline({ scrollTrigger: st('briciole') })
  .to('.scrollcue', { autoAlpha: 0, duration: 0.02 }, 0)
  .to('.hero__kicker', { autoAlpha: 0, y: -40, duration: 0.05 }, 0.03)
  .to('.hero__tag', { autoAlpha: 0, y: 30, duration: 0.05 }, 0.03)
  .fromTo('.hero__film', { clipPath: 'circle(0% at 50% 50%)', visibility: 'visible' }, { clipPath: 'circle(75% at 50% 50%)', duration: 0.1, ease: 'power2.in' }, 0.07)
  .fromTo('.hero__film', { '--hz': 1.3 }, { '--hz': 1, duration: 0.72, ease: 'none' }, 0.07)
  .fromTo('.hero__film', { '--hx': '0vw' }, { '--hx': isMobile ? '0vw' : '-22vw', duration: 0.05, ease: 'power2.inOut' }, 0.76)
  .fromTo('.hero__bars i', { scaleY: 0 }, { scaleY: 1, duration: 0.06, ease: 'power2.out' }, 0.15)
  .to('.hero__meter', { autoAlpha: 1, duration: 0.03 }, 0.18)
  .fromTo(heroEnd, { clipPath: 'inset(0 0 100% 0)', yPercent: 40 }, { clipPath: 'inset(0 0 0% 0)', yPercent: 0, stagger: 0.02, duration: 0.05, ease: 'power3.out' }, 0.81)
  .to(['.hero__layers', '.hero__meter'], { autoAlpha: 0, duration: 0.03 }, 0.77)
  .to(heroEnd, { yPercent: -60, autoAlpha: 0, stagger: 0.01, duration: 0.04, ease: 'power2.in' }, 0.89)
  .to('.hero__bars i', { scaleY: 0, duration: 0.04 }, 0.89)
  .to('.hero__film', { clipPath: 'circle(0% at 50% 50%)', duration: 0.07, ease: 'power2.inOut' }, 0.89)
  .fromTo(trailWords, { autoAlpha: 0, y: 60, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, stagger: 0.015, duration: 0.03, ease: 'power3.out' }, 0.93)
  .to(trailWords, { y: -80, autoAlpha: 0, stagger: 0.01, duration: 0.02, ease: 'power2.in' }, 0.98);

// strati: ciascuno si accende quando il suo ingrediente atterra nel film (tempi letti dal contact sheet)
const LAYER_AT = [0.41, 0.46, 0.5, 0.55, 0.63, 0.69, 0.77];
const layerEls = $$('.hero__layers li');
const meterN = $('.hero__mn'), meterBar = $('.hero__meter em');
let layerOn = -2;
function updateLayers(vp) {
  let n = -1;
  LAYER_AT.forEach((t, k) => { if (vp >= t) n = k; });
  meterBar.style.transform = `scaleX(${clamp(vp).toFixed(3)})`;
  if (n === layerOn) return;
  layerOn = n;
  meterN.textContent = String(n + 1).padStart(2, '0');
  layerEls.forEach((el, k) => {
    gsap.to(el, { autoAlpha: k <= n ? 1 : 0, x: k <= n ? 0 : -30, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
    el.classList.toggle('is-on', k === n);
  });
}

// 03 · ciccia
const cNum = $('.ciccia__n');
const cP2 = $('.ciccia__p--2');
gsap.set(['.ciccia__count', '.ciccia__p--1', cP2, '.ciccia__word'], { autoAlpha: 0 });
gsap.timeline({ scrollTrigger: st('ciccia') })
  .fromTo('.ciccia__iris', { clipPath: 'circle(7vmin at 50% 56%)' }, { clipPath: 'circle(150vmax at 50% 56%)', duration: 0.22, ease: 'power2.in' }, 0)
  .to('.ciccia__word', { autoAlpha: 1, duration: 0.06 }, 0.18)
  .fromTo('.ciccia__word', { xPercent: 0 }, { xPercent: -50, duration: 1, ease: 'none' }, 0)
  .to('.ciccia__count', { autoAlpha: 1, duration: 0.05 }, 0.22)
  .fromTo({ n: 0 }, { n: 0 }, { n: 100, duration: 0.3, ease: 'power1.out', onUpdate() { cNum.textContent = Math.round(this.targets()[0].n); } }, 0.22)
  .fromTo('.ciccia__p--1', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.3)
  .to('.ciccia__p--1', { autoAlpha: 0, y: -30, duration: 0.06 }, 0.6)
  .fromTo(cP2, { autoAlpha: 0, y: 40, clipPath: 'inset(0 100% 0 0)' }, { autoAlpha: 1, y: 0, clipPath: 'inset(0 0% 0 0)', duration: 0.14, ease: 'power2.out' }, 0.66)
  .to(['.ciccia__count', cP2, '.ciccia__word'], { autoAlpha: 0, duration: 0.06 }, 0.93);

// 04 · burger: testi (le particelle sono nel render loop)
const bTitle = $$('.burger__title > span').flatMap((s) => splitText(s, 'chars'));
gsap.set(['.burger__head'], { autoAlpha: 0 });
gsap.timeline({ scrollTrigger: st('burger') })
  .fromTo('.burger__kicker', { autoAlpha: 0, x: -40 }, { autoAlpha: 1, x: 0, duration: 0.06 }, 0.08)
  .to('.burger__kicker', { autoAlpha: 0, x: -40, duration: 0.05 }, 0.42)
  .fromTo('.burger__video', { clipPath: 'circle(0% at 38% 50%)' }, { clipPath: 'circle(120% at 38% 50%)', duration: 0.13, ease: 'power2.in' }, 0.6)
  .to('.burger__head', { autoAlpha: 1, duration: 0.01 }, 0.72)
  .from(bTitle, { yPercent: 115, rotate: 7, stagger: 0.006, duration: 0.07, ease: 'power3.out' }, 0.72)
  .from('.burger__order', { autoAlpha: 0, y: 20, duration: 0.05 }, 0.74)
  .from('.burger__quote', { autoAlpha: 0, y: 30, duration: 0.06 }, 0.8)
  .to({}, { duration: 0.01 }, 0.99);

// 05 · ingredienti: finestra che si allarga
gsap.timeline({ scrollTrigger: { trigger: '.ingr__window', start: 'top 95%', end: 'bottom 35%', scrub: 0.8 } })
  .fromTo('.ingr__window', { clipPath: isMobile ? 'inset(15% 15% round 999px)' : 'inset(27% 27% round 999px)' }, { clipPath: 'inset(0% 0% round 6px)', ease: 'power2.inOut' }, 0)
  .fromTo('.ingr__window img', { scale: 1.3 }, { scale: 1, ease: 'none' }, 0);
$$('.ingr__badge').forEach((b, i) => gsap.fromTo(b, { rotate: i ? 30 : -40 }, { rotate: i ? -200 : 220, ease: 'none', scrollTrigger: { trigger: '.ingr', start: 'top bottom', end: 'bottom top', scrub: true } }));

// 06 · menu: righe che entrano + foto che segue il cursore
$$('.dish').forEach((d) => gsap.from(d, { y: 50, autoAlpha: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: d, start: 'top 92%' } }));
const float = $('.menu__float');
const floatImg = float.querySelector('img');
if (matchMedia('(pointer: fine)').matches && !isMobile) {
  const fx = gsap.quickTo(float, 'x', { duration: 0.55, ease: 'power3' });
  const fy = gsap.quickTo(float, 'y', { duration: 0.55, ease: 'power3' });
  let lx = 0;
  addEventListener('pointermove', (e) => {
    fx(e.clientX); fy(e.clientY);
    const v = clamp((e.clientX - lx) * 0.6, -14, 14); lx = e.clientX;
    gsap.to(float, { rotate: v, skewX: v * 0.5, duration: 0.5, overwrite: 'auto' });
  }, { passive: true });
  $$('.dish').forEach((d) => {
    d.addEventListener('mouseenter', () => { floatImg.src = d.dataset.img; gsap.to(float, { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'power3.out' }); });
    d.addEventListener('mouseleave', () => gsap.to(float, { autoAlpha: 0, scale: 0.6, duration: 0.35 }));
  });
}

// 06b · CTA del menu
gsap.from('.menu__cta > *', { y: 40, autoAlpha: 0, stagger: 0.08, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.menu__cta', start: 'top 88%' } });

// 07 · chips: crepa, parola che si sbriciola in sincrono con il video
const chipLetters = $$('.chips__word span');
const crack = $('.chips__crack');
const CRACK = Array.from({ length: 13 }, (_, i) => ({ y: (i / 12) * 100, j: (Math.sin(i * 7.3) * 0.5 + Math.sin(i * 2.1) * 0.5) }));
// due lembi color inchiostro con il bordo frastagliato (clip-path statico) che si aprono con un transform
const halves = ['l', 'r'].map((k) => { const el = document.createElement('i'); el.className = `chips__half chips__half--${k}`; crack.appendChild(el); return el; });
{
  // pannelli larghi 130% dello schermo: il sinistro parte da -70%, il destro da 40%
  const L = CRACK.map((p) => `${((120 + p.j * 6) / 1.3).toFixed(2)}% ${p.y}%`);
  const R = CRACK.slice().reverse().map((p) => `${((10 + p.j * 6) / 1.3).toFixed(2)}% ${p.y}%`);
  halves[0].style.clipPath = `polygon(0 0, ${L.join(',')}, 0 100%)`;
  halves[1].style.clipPath = `polygon(${R.slice().reverse().join(',')}, 100% 100%, 100% 0)`;
}
function setCrack(o) { // o: 0 chiuso → 1 aperto (spostamento in % della larghezza del lembo)
  const d = (o * 62 / 1.3).toFixed(2);
  halves[0].style.transform = `translate3d(-${d}%,0,0)`;
  halves[1].style.transform = `translate3d(${d}%,0,0)`;
}
setCrack(0);
const chipsTL = gsap.timeline({ scrollTrigger: st('chips') });
chipsTL
  .to({ o: 0 }, { o: 1, duration: 0.18, ease: 'power2.in', onUpdate() { setCrack(this.targets()[0].o); } }, 0)
  .to('.chips__kicker', { autoAlpha: 1, duration: 0.05 }, 0.14)
  .from(chipLetters, { yPercent: 60, autoAlpha: 0, rotate: () => gsap.utils.random(-12, 12), stagger: 0.012, duration: 0.1, ease: 'power3.out' }, 0.12)
  .to(chipLetters, {
    x: () => gsap.utils.random(-0.45, 0.45) * innerWidth, y: () => gsap.utils.random(-0.5, 0.5) * innerHeight,
    rotate: () => gsap.utils.random(-160, 160), scale: () => gsap.utils.random(0.2, 0.7), autoAlpha: 0,
    stagger: { each: 0.006, from: 'center' }, duration: 0.16, ease: 'power2.in',
  }, 0.44)
  .to('.chips__kicker', { autoAlpha: 0, duration: 0.05 }, 0.46)
  .fromTo('.chips__copy', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.62)
  .fromTo('.chips__card', { autoAlpha: 0, y: 80, rotate: 18 }, { autoAlpha: 1, y: 0, rotate: 5, duration: 0.1, ease: 'back.out(1.6)' }, 0.72)
  .to(['.chips__copy', '.chips__card'], { autoAlpha: 0, duration: 0.05 }, 0.95);

// 08 · counter: il rosso cola dall'alto
// Stessa colata di prima (coordinate 0..1000 sullo schermo), ma fatta di pezzi DOM spostati con transform:
// prima un path SVG a tutto schermo veniva ritracciato e ridipinto a ogni frame.
const dripBox = $('.counter__drip');
const NDRIP = isMobile ? 9 : 16;
const DRIPS = Array.from({ length: NDRIP }, (_, i) => {
  const x = ((i + 0.5) / NDRIP) * 1000 + Math.sin(i * 5.7) * 22;
  return { x, w: 16 + Math.abs(Math.sin(i * 3.1)) * 26, l: 80 + Math.abs(Math.sin(i * 1.7 + 0.4)) * 260 };
}).sort((a, b) => b.x - a.x);
const FING = 0.6; // altezza di una goccia in frazione dello schermo
const dripBody = document.createElement('i'); dripBody.className = 'drip__body'; dripBox.appendChild(dripBody);
DRIPS.forEach((k) => {
  const el = document.createElement('i'); el.className = 'drip__f';
  el.style.left = ((k.x - k.w / 2) / 10) + '%'; el.style.width = (k.w / 10) + '%';
  dripBox.appendChild(el); k.el = el;
});
function sizeDrips() { const ry = (innerHeight / 1000); DRIPS.forEach((k) => { k.el.style.borderRadius = `0 0 50% 50% / 0 0 ${(k.w / 2 * ry).toFixed(1)}px ${(k.w / 2 * ry).toFixed(1)}px`; }); }
sizeDrips(); addEventListener('resize', sizeDrips);
let lastDrip = -1;
function setDrip(p) {
  if (p === lastDrip) return;
  lastDrip = p;
  const H = lerp(-40, 1060, ease(clamp(p * 1.05)));
  dripBody.style.transform = `translate3d(0,${(H / 10 - 100).toFixed(2)}%,0)`;
  DRIPS.forEach((k) => {
    const L = k.l * Math.sin(clamp(p * 1.3) * Math.PI * 0.9) + k.w * 0.6;
    k.el.style.transform = `translate3d(0,${(((H + L) / 1000 - FING) / FING * 100).toFixed(2)}%,0)`;
  });
}
setDrip(0);
const quoteChars = splitText($('.counter__text'), 'chars');
gsap.timeline({ scrollTrigger: st('counter') })
  .to({ p: 0 }, { p: 1, duration: 0.3, ease: 'none', onUpdate() { setDrip(this.targets()[0].p); } }, 0)
  .to('.counter__media', { clipPath: 'inset(0% 0 0 0)', duration: 0.12, ease: 'power3.out' }, 0.2)
  .to(quoteChars, { opacity: 1, stagger: 0.24 / quoteChars.length, duration: 0.02, ease: 'none' }, 0.22)
  .to('.counter__quote footer', { autoAlpha: 1, duration: 0.05 }, 0.48)
  .to({}, { duration: 0.01 }, 0.99);

// 09 · firenze: foto ufficiali in parallasse dentro la scena fissa
const fTitle = splitText($('.firenze__title span'), 'chars');
gsap.from(fTitle, { yPercent: 110, stagger: 0.03, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '#firenze', start: 'top 60%' } });
gsap.from(['.firenze__since', '.firenze__info'], { autoAlpha: 0, y: 30, stagger: 0.15, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '#firenze', start: 'top 45%' } });
// le foto partono solo dopo che il "2015" di briciole si è formato (≈25% della scena)
const firTL = gsap.timeline({ scrollTrigger: { trigger: '#firenze', start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true } });
$$('.firenze__ph').forEach((ph, i) => {
  firTL.fromTo(ph, { y: 0, rotate: 0 }, { y: () => -(ph.offsetTop + ph.offsetHeight + innerHeight * 0.1), rotate: [-3, 2, -2][i], ease: 'none', duration: 0.7 }, 0.3);
});
firTL.to({}, { duration: 0.01 }, 0.99);

// 10 · finale
gsap.set(['.finale__kicker', '.finale__title', '.finale__cta', '.finale__links li', '.finale__addr', '.finale__social li'], { autoAlpha: 0, y: 40 });
gsap.timeline({ scrollTrigger: st('finale') })
  .to('.finale__logo', { opacity: 1, duration: 0.2, ease: 'power1.inOut' }, hasGL ? 0.5 : 0)
  .to(['.finale__kicker', '.finale__title', '.finale__cta'], { autoAlpha: 1, y: 0, stagger: 0.05, duration: 0.12, ease: 'power3.out' }, 0.28)
  .to(['.finale__links li', '.finale__addr', '.finale__social li'], { autoAlpha: 1, y: 0, stagger: 0.015, duration: 0.08 }, 0.45)
  .to({}, { duration: 0.01 }, 0.99);

// pulsanti magnetici
$$('.finale__cta, .nav__cta, .cb-btn').forEach((b) => {
  if (!matchMedia('(pointer: fine)').matches) return;
  b.addEventListener('pointermove', (e) => {
    const r = b.getBoundingClientRect();
    gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.4 });
  });
  b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, .4)' }));
});

/* =========================================================================
   BRICIOLE (WebGL)
   ========================================================================= */
// Fluidità: 44k briciole su desktop (erano 56k, taglia +12% per la stessa copertura), un terzo su mobile.
const N = isMobile ? 15000 : 44000;
const SIZE_K = isMobile ? 1.18 : 1.12;
const TW = 256, TH = Math.ceil(N / TW);
const S = { RAIN: 0, NAME: 1, TRAIL: 2, BURGER: 3, ESPL: 4, BURST: 5, Y2015: 6, LOGO: 7 };
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const PAL = {
  gold: ['#d9a256', '#c4883e', '#e8bd78', '#a86a2a', '#f0d9a8', '#8a5424', '#b97b34', '#f4e2bc'].map(hex),
  meat: ['#df3131', '#9c2426', '#c23a2e', '#e55c5e', '#7d1d1f', '#b8463a', '#ef4135'].map(hex),
  dark: ['#3a2414', '#5a3418', '#2a1a10', '#6e4220', '#151414', '#4a2c16'].map(hex),
};
const pick = (a) => a[(Math.random() * a.length) | 0];
const rnd = (a, b) => a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

// costruisce una forma: gen(i, out) scrive x,y,z,size,r,g,b,shade,key in out
function buildShape(gen) {
  const n = N;
  const tmp = new Float32Array(n * 9);
  const out = { x: 0, y: 0, z: 0, s: 0, r: 0, g: 0, b: 0, sh: 1, k: 0 };
  for (let i = 0; i < n; i++) {
    gen(i, out);
    const o = i * 9;
    tmp[o] = out.x; tmp[o + 1] = out.y; tmp[o + 2] = out.z; tmp[o + 3] = out.s;
    tmp[o + 4] = out.r; tmp[o + 5] = out.g; tmp[o + 6] = out.b; tmp[o + 7] = out.sh; tmp[o + 8] = out.k;
  }
  const order = new Uint32Array(n).map((_, i) => i).sort((a, b) => tmp[a * 9 + 8] - tmp[b * 9 + 8]);
  const pos = new Float32Array(TW * TH * 4);
  const col = new Uint8Array(TW * TH * 4);
  for (let j = 0; j < n; j++) {
    const o = order[j] * 9;
    pos[j * 4] = tmp[o]; pos[j * 4 + 1] = tmp[o + 1]; pos[j * 4 + 2] = tmp[o + 2]; pos[j * 4 + 3] = tmp[o + 3];
    col[j * 4] = tmp[o + 4]; col[j * 4 + 1] = tmp[o + 5]; col[j * 4 + 2] = tmp[o + 6]; col[j * 4 + 3] = tmp[o + 7] * 255;
  }
  const tp = new THREE.DataTexture(pos, TW, TH, THREE.RGBAFormat, THREE.FloatType);
  const tc = new THREE.DataTexture(col, TW, TH, THREE.RGBAFormat, THREE.UnsignedByteType);
  [tp, tc].forEach((t) => { t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; });
  return { tp, tc };
}
const setCol = (o, c, k = 1) => { o.r = c[0] * k; o.g = c[1] * k; o.b = c[2] * k; };

// testo → elenco di pixel pieni (unità: altezza del blocco = 1)
async function textPixels(lines, { size = 260, lh = 0.92 } = {}) {
  try { await document.fonts.load(`400 ${size}px "Abril Fatface"`); } catch (e) { /* fallback serif */ }
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const font = `400 ${size}px "Abril Fatface", Didot, Georgia, serif`;
  ctx.font = font;
  const widths = lines.map((l) => ctx.measureText(l).width);
  c.width = Math.ceil(Math.max(...widths) + size * 0.2);
  c.height = Math.ceil(size * lh * lines.length + size * 0.35);
  ctx.font = font; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  lines.forEach((l, i) => ctx.fillText(l, c.width / 2, size * 0.86 + i * size * lh));
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  const px = [];
  let minY = 1e9, maxY = 0;
  for (let y = 0; y < c.height; y += 1) for (let x = 0; x < c.width; x += 1) {
    if (d[(y * c.width + x) * 4 + 3] > 140) { px.push(x, y); if (y < minY) minY = y; if (y > maxY) maxY = y; }
  }
  const H = maxY - minY, cy = (minY + maxY) / 2, cx = c.width / 2;
  const amp = (lines[1] && lines[1].startsWith('&')) ? (cx - widths[1] / 2 + ctx.measureText('& ').width) : -1;
  const lineOf = (y) => Math.min(lines.length - 1, Math.max(0, Math.floor((y - size * 0.86 - size * 0.1) / (size * lh)) + 1));
  return { px, H, cx, cy, W: c.width, amp, lineOf, aspect: (c.width - size * 0.2) / H };
}

// immagine con alpha → pixel pieni + silhouette per riga (profondità da solido di rotazione)
function imagePixels(src, { skipWhite = false } = {}) {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      const W = c.width, Hh = c.height;
      const px = [];
      const cnt = new Float32Array(Hh), sum = new Float32Array(Hh);
      for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4;
        if (d[o + 3] < 140) continue;
        if (skipWhite) {
          const mn = Math.min(d[o], d[o + 1], d[o + 2]), mx = Math.max(d[o], d[o + 1], d[o + 2]);
          if (mn > 222 && mx - mn < 26) continue;
        }
        px.push(x, y); cnt[y]++; sum[y] += x;
      }
      // raggio/centro per riga, smussati
      const rad = new Float32Array(Hh), cen = new Float32Array(Hh);
      for (let y = 0; y < Hh; y++) {
        let c2 = 0, s2 = 0, n2 = 0;
        for (let k = -6; k <= 6; k++) { const yy = y + k; if (yy < 0 || yy >= Hh) continue; c2 += cnt[yy]; s2 += sum[yy]; n2++; }
        rad[y] = c2 / n2 / 2; cen[y] = c2 ? s2 / c2 : W / 2;
      }
      res({ px, d, W, H: Hh, rad, cen, aspect: W / Hh });
    };
    img.onerror = () => res(null);
    img.src = src;
  });
}

function photoShape(P, { size = 0.026, shade = 0.35, depth = 0.9 } = {}) {
  const np = P.px.length / 2;
  return buildShape((i, o) => {
    const j = ((Math.random() * np) | 0) * 2;
    const x = P.px[j] + Math.random(), y = P.px[j + 1] + Math.random();
    const yi = Math.min(P.H - 1, y | 0);
    const r = P.rad[yi], dx = x - P.cen[yi];
    const zr = Math.sqrt(Math.max(0, r * r - dx * dx)) / P.H;
    const front = Math.random() < 0.8;
    o.x = (x - P.W / 2) / P.H; o.y = (P.H / 2 - y) / P.H; o.z = (front ? zr : -zr * 0.92) * depth;
    o.s = size * rnd(0.85, 1.25);
    const p = ((P.px[j + 1]) * P.W + P.px[j]) * 4;
    const k = front ? 1 : 0.62;
    o.r = P.d[p] * k; o.g = P.d[p + 1] * k; o.b = P.d[p + 2] * k;
    o.sh = shade; o.k = -o.y + Math.random() * 0.015;
  });
}

async function buildBriciole() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 10], toneMapping: THREE.NoToneMapping, dprMax: 1.5 });
  const canvas = stage.renderer.domElement;
  const { scene, camera, renderer } = stage;
  const fovK = 2 * Math.tan(THREE.MathUtils.degToRad(35) / 2);
  let Hv = 10 * fovK, Wv = Hv * innerWidth / innerHeight;

  // ---- forme ----
  const nameLines = isMobile ? ['Ciccia', '&', 'Briciole'] : ['Ciccia', '& Briciole'];
  const [name, y2015, burgerP, esplP, logoP] = await Promise.all([
    textPixels(nameLines, { size: 260, lh: isMobile ? 0.84 : 0.9 }),
    textPixels(['2015'], { size: 300 }),
    imagePixels('media/img/p-burger.webp'),
    imagePixels('media/img/p-esploso.webp'),
    imagePixels('media/brand/logo.webp', { skipWhite: true }),
  ]);
  const shapes = [];
  shapes[S.RAIN] = buildShape((i, o) => {
    o.x = rnd(-7, 7); o.y = rnd(4.4, 13); o.z = rnd(-2.5, 2.5); o.s = rnd(0.022, 0.07);
    setCol(o, Math.random() < 0.82 ? pick(PAL.gold) : pick(PAL.meat)); o.sh = 1; o.k = o.x;
  });
  const npx = name.px.length / 2;
  shapes[S.NAME] = buildShape((i, o) => {
    const j = ((Math.random() * npx) | 0) * 2;
    const x = name.px[j] + Math.random(), y = name.px[j + 1] + Math.random();
    o.x = (x - name.cx) / name.H; o.y = (name.cy - y) / name.H; o.z = rnd(-0.03, 0.03);
    o.s = rnd(0.02, 0.058) * (isMobile ? 0.62 : 1);
    const ln = nameLines[name.lineOf(y)];
    if (ln === 'Ciccia') setCol(o, Math.random() < 0.9 ? pick(PAL.meat) : pick(PAL.gold));
    else if (ln === '&' || x < name.amp) setCol(o, pick([hex('#df3131'), hex('#ef4135'), hex('#e55c5e')]));
    else setCol(o, Math.random() < 0.94 ? pick(PAL.gold) : pick(PAL.meat));
    o.sh = 1; o.k = o.x + gauss() * 0.05;
  });
  shapes[S.TRAIL] = buildShape((i, o) => {
    const s = Math.random();
    const loose = Math.random() < 0.12;
    const x = 0.27 * Math.sin(s * Math.PI * 2 * 1.15 + 0.9) + 0.07 * Math.sin(s * Math.PI * 2 * 3.4);
    const w = loose ? 0.09 : 0.012 + 0.028 * Math.random() ** 2;
    o.x = x + gauss() * w; o.y = 0.5 - s + gauss() * w * 0.35; o.z = rnd(-0.04, 0.04);
    o.s = rnd(0.022, loose ? 0.05 : 0.075);
    setCol(o, Math.random() < 0.88 ? pick(PAL.gold) : pick(PAL.meat)); o.sh = 1; o.k = s;
  });
  shapes[S.BURGER] = photoShape(burgerP, { size: isMobile ? 0.021 : 0.026 });
  shapes[S.ESPL] = photoShape(esplP, { size: isMobile ? 0.021 : 0.026 });
  shapes[S.BURST] = buildShape((i, o) => {
    const a = Math.random() * Math.PI * 2, r = 2.5 + Math.random() ** 0.6 * 6;
    o.x = Math.cos(a) * r * 1.4; o.y = Math.sin(a) * r * 0.9; o.z = rnd(-7, 8.6);
    o.s = rnd(0.02, 0.075); setCol(o, Math.random() < 0.8 ? pick(PAL.gold) : pick(PAL.meat)); o.sh = 1; o.k = Math.random();
  });
  const ypx = y2015.px.length / 2;
  shapes[S.Y2015] = buildShape((i, o) => {
    const j = ((Math.random() * ypx) | 0) * 2;
    const x = y2015.px[j] + Math.random(), y = y2015.px[j + 1] + Math.random();
    o.x = (x - y2015.cx) / y2015.H; o.y = (y2015.cy - y) / y2015.H; o.z = rnd(-0.03, 0.03);
    o.s = rnd(0.022, 0.06); setCol(o, Math.random() < 0.86 ? pick(PAL.dark) : pick(PAL.meat)); o.sh = 1; o.k = o.x;
  });
  shapes[S.LOGO] = logoP ? photoShape(logoP, { size: isMobile ? 0.017 : 0.021, shade: 0.2, depth: 0.12 }) : shapes[S.Y2015];

  // ---- materiale ----
  const seeds = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) seeds[i] = Math.random();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const uniforms = {
    tPA: { value: shapes[S.RAIN].tp }, tPB: { value: shapes[S.NAME].tp },
    tCA: { value: shapes[S.RAIN].tc }, tCB: { value: shapes[S.NAME].tc },
    uXA: { value: new THREE.Vector4(0, 0, 1, 1) }, uXB: { value: new THREE.Vector4(0, 0, 1, 1) },
    uMix: { value: 0 }, uStag: { value: 0.6 }, uTurb: { value: 0.6 }, uTime: { value: 0 },
    uSizeMul: { value: (isMobile ? 1.1 : 1) * SIZE_K }, uPx: { value: 500 }, uAlpha: { value: 1 },
    uPtr: { value: new THREE.Vector3(99, 99, 0) }, uPush: { value: 0 }, uW: { value: TW },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: true, depthTest: true,
    vertexShader: /* glsl */`
      uniform highp sampler2D tPA, tPB;
      uniform sampler2D tCA, tCB;
      uniform vec4 uXA, uXB;
      uniform float uMix, uStag, uTurb, uTime, uSizeMul, uPx, uAlpha, uPush;
      uniform vec3 uPtr;
      uniform int uW;
      varying vec3 vCol; varying float vShade; varying vec2 vRot; varying vec4 vPh; varying float vAlpha;
      void main() {
        int id = gl_VertexID;
        ivec2 uv = ivec2(id % uW, id / uW);
        vec4 pa = texelFetch(tPA, uv, 0), pb = texelFetch(tPB, uv, 0);
        vec4 ca = texelFetch(tCA, uv, 0), cb = texelFetch(tCB, uv, 0);
        vec3 sd = position;
        vec3 a = vec3(pa.x * uXA.z + uXA.x, pa.y * uXA.w + uXA.y, pa.z * uXA.z);
        vec3 b = vec3(pb.x * uXB.z + uXB.x, pb.y * uXB.w + uXB.y, pb.z * uXB.z);
        float t = clamp(uMix * (1.0 + uStag) - sd.x * uStag, 0.0, 1.0);
        t = t * t * (3.0 - 2.0 * t);
        vec3 p = mix(a, b, t);
        float arc = sin(t * 3.14159265);
        vec3 tw = vec3(sin(p.y * 1.7 + uTime * 0.7 + sd.y * 6.28), cos(p.x * 1.3 - uTime * 0.6 + sd.z * 6.28), sin(p.x * 0.9 + p.y * 1.2 + sd.x * 6.28));
        p += tw * arc * uTurb * (0.5 + sd.y);
        p.y += arc * uTurb * 0.9 * (sd.z - 0.35);
        p.z += arc * uTurb * 1.6 * (sd.y - 0.4);
        p.xy += 0.012 * vec2(sin(uTime * 1.3 + sd.x * 40.0), cos(uTime * 1.1 + sd.y * 40.0));
        vec2 d = p.xy - uPtr.xy;
        float dl = length(d);
        p.xy += d / (dl + 1e-3) * uPush * exp(-dl * dl * 4.0) * (0.6 + sd.z * 0.8);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float sz = mix(pa.w, pb.w, t) * uSizeMul * (1.0 + arc * 0.35);
        gl_PointSize = clamp(sz * uPx / max(0.5, -mv.z), 0.0, 96.0);
        vCol = mix(ca.rgb, cb.rgb, t);
        vShade = mix(ca.a, cb.a, t);
        // trigonometria per briciola calcolata qui una volta, non per ogni pixel del punto
        float rot = sd.y * 6.2831 + uTime * (sd.z - 0.5) * 3.0 * arc;
        vRot = vec2(cos(rot), sin(rot));
        vPh = vec4(cos(sd.z * 20.0), sin(sd.z * 20.0), cos(sd.z * 53.0), sin(sd.z * 53.0));
        vAlpha = uAlpha;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vCol; varying float vShade; varying vec2 vRot; varying vec4 vPh; varying float vAlpha;
      vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
      void main() {
        vec2 c = gl_PointCoord * 2.0 - 1.0; c.y = -c.y;
        float r = length(c);
        if (r > 1.0) discard;
        c = mat2(vRot.x, -vRot.y, vRot.y, vRot.x) * c;
        // sin(3θ+φ) e sin(7θ+φ) con potenze complesse di e^{iθ}: stesso bordo di prima senza atan/sin per pixel
        vec2 u = c / max(r, 1e-4);
        vec2 u2 = cmul(u, u), u3 = cmul(u2, u), u7 = cmul(cmul(u3, u3), u);
        float s3 = u3.y * vPh.x + u3.x * vPh.y;
        float s7 = u7.y * vPh.z + u7.x * vPh.w;
        float edge = 0.8 + 0.11 * s3 + 0.06 * s7;
        edge = mix(1.0, edge, vShade);
        if (r > edge) discard;
        vec3 n = normalize(vec3(c / edge * 0.95, 0.55));
        float dif = max(dot(n, normalize(vec3(-0.45, 0.6, 0.65))), 0.0);
        float rim = smoothstep(0.6, 1.0, r / edge) * max(dot(n.xy, vec2(0.85, -0.25)), 0.0);
        vec3 lit = vCol * (0.5 + 0.7 * dif) + vec3(0.87, 0.19, 0.19) * rim * 0.55;
        vec3 col = mix(vCol * (0.92 + 0.16 * dif), lit, vShade);
        gl_FragColor = vec4(col, vAlpha);
      }`,
  });
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  scene.add(points);

  function px() { uniforms.uPx.value = renderer.domElement.height / fovK; }
  px();

  // ---- layout delle forme (vec4: ox, oy, sx, sy) ----
  const X = {};
  function layout() {
    Hv = 10 * fovK; Wv = Hv * innerWidth / innerHeight;
    const nameS = Math.min(0.5 * Hv, (isMobile ? 0.92 : 0.84) * Wv / name.aspect);
    X.name = [0, isMobile ? 0.01 * Hv : 0, nameS, nameS];
    X.trail = (oy) => [0, oy, Wv * (isMobile ? 1.25 : 1), Hv * 3];
    // nel manifesto la scia scorre lungo il margine destro, fuori dall'area del titolo
    X.trailR = (oy) => (isMobile ? [0.4 * Wv, oy, 0.32 * Wv, Hv * 3] : [0.37 * Wv, oy, 0.28 * Wv, Hv * 3]);
    const bS = isMobile ? Math.min(0.36 * Hv, 0.84 * Wv / burgerP.aspect) : 0.6 * Hv;
    X.burger = [isMobile ? 0 : -0.15 * Wv, isMobile ? 0.04 * Hv : -0.02 * Hv, bS, bS];
    const eS = isMobile ? Math.min(0.46 * Hv, 0.62 * Wv / esplP.aspect) : 0.78 * Hv;
    X.espl = [isMobile ? -0.08 * Wv : -0.15 * Wv, isMobile ? 0.04 * Hv : -0.01 * Hv, eS, eS];
    X.burst = [0, 0, 1, 1];
    X.rain = [0, 0, 1, 1];
    const yS = isMobile ? Math.min(0.42 * Hv, 0.9 * Wv / y2015.aspect) : Math.min(0.36 * Hv, 0.6 * Wv / y2015.aspect);
    X.y2015 = [isMobile ? 0 : 0.17 * Wv, isMobile ? 0.03 * Hv : -0.06 * Hv, yS, yS];
    // il logo di briciole coincide con il logo vero (misurato rispetto alla scena fissa del finale)
    const lg = $('.finale__logo').getBoundingClientRect();
    const stg = $('.finale__stage').getBoundingClientRect();
    const cx = lg.left + lg.width / 2, cy = lg.top - stg.top + lg.height / 2;
    const lS = (lg.height / innerHeight) * Hv;
    X.logo = [(cx / innerWidth - 0.5) * Wv, (0.5 - cy / innerHeight) * Hv, lS, lS];
  }

  // ---- regia: battute (beat) in coordinate di scroll ----
  let beats = [];
  function buildBeats() {
    layout();
    const tr = X.trail;
    beats = [
      { y: T('briciole', 0), s: S.NAME, x: X.name },
      { y: T('briciole', 0.05), s: S.NAME, x: X.name },
      { y: T('briciole', 0.16), s: S.BURST, x: X.burst, a: 0 },
      { y: T('briciole', 0.88), s: S.BURST, x: X.burst, a: 0 },
      { y: T('briciole', 0.95), s: S.TRAIL, x: tr(-Hv) },
      { y: T('briciole', 1), s: S.TRAIL, x: tr(-0.72 * Hv) },
      { y: T('rivoluzione', 0), s: S.TRAIL, x: X.trailR(0.28 * Hv) },
      { y: T('rivoluzione', 1), s: S.TRAIL, x: X.trailR(0.95 * Hv) },
      { y: T('ciccia', 0), s: S.TRAIL, x: X.trailR(1.95 * Hv), a: 0.9 },
      { y: T('ciccia', 0.22), s: S.BURST, x: X.burst, a: 0 },
      { y: T('burger', 0), s: S.BURST, x: X.burst, a: 0 },
      { y: T('burger', 0.15), s: S.BURGER, x: X.burger, r: -0.75 },
      { y: T('burger', 0.35), s: S.BURGER, x: X.burger, r: 0.6 },
      { y: T('burger', 0.46), s: S.ESPL, x: X.espl, r: 0.22 },
      { y: T('burger', 0.6), s: S.ESPL, x: X.espl, r: -0.18 },
      { y: T('burger', 0.74), s: S.BURST, x: X.burst, a: 0 },
      { y: T('firenze', 0), s: S.BURST, x: X.burst, a: 0 },
      { y: T('firenze', 0.24), s: S.Y2015, x: X.y2015 },
      { y: T('firenze', 1), s: S.Y2015, x: X.y2015 },
      { y: T('finale', 0.05), s: S.Y2015, x: X.y2015 },
      { y: T('finale', 0.42), s: S.LOGO, x: X.logo },
      { y: T('finale', 0.58), s: S.LOGO, x: X.logo },
      { y: T('finale', 0.74), s: S.LOGO, x: X.logo, a: 0 },
    ].map((b) => ({ a: 1, r: 0, ...b }));
  }

  // ---- didascalie del burger esploso ----
  const labels = $$('.burger__labels li').map((el) => ({ el, y: parseFloat(el.dataset.y) }));
  const v3 = new THREE.Vector3();

  // ---- intro: pioggia → nome ----
  const intro = { t: reducedMotion ? 1 : 0 };
  stage.intro = () => { if (!reducedMotion) gsap.to(intro, { t: 1, duration: 2.6, ease: 'power2.inOut' }); };

  let rot = 0, canvasOn = true;
  let hasPtr = false;
  addEventListener('pointermove', () => { hasPtr = true; }, { once: true, passive: true });
  stage.onFrame((time, dt, ptr) => {
    uniforms.uTime.value = time;
    const y = scrollY;
    // segmento corrente
    let i = 0;
    while (i < beats.length - 2 && y >= beats[i + 1].y) i++;
    const A = beats[i], B = beats[i + 1];
    let f = clamp((y - A.y) / Math.max(1, B.y - A.y));
    let sA = A.s, sB = B.s, xA = A.x, xB = B.x;
    let alpha = lerp(A.a, B.a, f);
    // intro sovrapposta alla prima battuta
    if (i === 0 && intro.t < 1) { sA = S.RAIN; sB = S.NAME; f = intro.t; xA = X.rain; xB = X.name; }
    const morph = sA !== sB;
    uniforms.tPA.value = shapes[sA].tp; uniforms.tCA.value = shapes[sA].tc;
    uniforms.tPB.value = shapes[sB].tp; uniforms.tCB.value = shapes[sB].tc;
    uniforms.uXA.value.set(xA[0], xA[1], xA[2], xA[3]);
    uniforms.uXB.value.set(xB[0], xB[1], xB[2], xB[3]);
    uniforms.uMix.value = morph ? f : f;
    uniforms.uStag.value = morph ? 0.65 : 0;
    uniforms.uTurb.value = reducedMotion ? 0 : (morph ? (sA === S.BURGER && sB === S.ESPL ? 0.18 : 0.75) : 0);
    uniforms.uAlpha.value = alpha;
    points.visible = alpha > 0.01;
    // 3D spento fuori scena: con le briciole invisibili il canvas sparisce e il render si salta
    if (points.visible !== canvasOn) { canvasOn = points.visible; canvas.style.visibility = canvasOn ? '' : 'hidden'; }
    const targetRot = lerp(A.r, B.r, ease(f));
    rot += (targetRot - rot) * 0.12;
    points.rotation.y = rot + (sB === S.BURGER || sB === S.ESPL ? ptr.sx * 0.18 : 0);
    points.rotation.x = (sB === S.BURGER || sB === S.ESPL) ? -ptr.sy * 0.08 : 0;
    // puntatore → spinge le briciole
    if (hasPtr) uniforms.uPtr.value.set(ptr.x * Wv / 2, ptr.y * Hv / 2, 0);
    const pushT = (sA === S.NAME || sB === S.NAME || sB === S.TRAIL || sB === S.Y2015) ? 0.32 : (sB === S.BURGER ? 0.22 : 0.12);
    uniforms.uPush.value += ((hasPtr ? pushT : 0) - uniforms.uPush.value) * 0.08;
    camera.position.x = ptr.sx * 0.18; camera.position.y = ptr.sy * 0.12; camera.lookAt(0, 0, 0);

    // didascalie (solo nel tratto del burger esploso)
    const bp = geo.burger ? prog('burger') : 0;
    const show = range(bp, 0.45, 0.5) * (1 - range(bp, 0.58, 0.62));
    if (show > 0 || labels[0].el.style.opacity !== '0') {
      const xe = X.espl;
      points.updateMatrixWorld();
      const colX = isMobile ? innerWidth - 16 : null;
      let maxX = 0;
      const pos = labels.map((l) => {
        v3.set(0.33 * xe[2] + xe[0], l.y * xe[3] + xe[1], 0.12 * xe[2]).applyMatrix4(points.matrixWorld).project(camera);
        const sx = (v3.x * 0.5 + 0.5) * innerWidth, sy = (-v3.y * 0.5 + 0.5) * innerHeight;
        maxX = Math.max(maxX, sx);
        return [sx, sy];
      });
      labels.forEach((l, k) => {
        const [sx, sy] = pos[k];
        const o = clamp(show * 1.6 - k * 0.08);
        const len = isMobile ? 18 : Math.max(30, maxX + 70 - sx);
        l.el.style.opacity = o.toFixed(3);
        l.el.style.transform = `translate(${sx.toFixed(1)}px, ${(sy - 8).toFixed(1)}px)`;
        l.el.style.setProperty('--len', len.toFixed(0) + 'px');
        l.el.style.setProperty('--draw', o.toFixed(3));
        if (colX) l.el.style.maxWidth = (colX - sx) + 'px';
      });
    }
  });
  stage.onResize(() => { px(); });
  ScrollTrigger.addEventListener('refresh', buildBeats);
  buildBeats();
  return stage;
}

/* =========================================================================
   LOOP PRINCIPALE (DOM) + BOOT
   ========================================================================= */
const VID_SEC = [['hero', 'briciole'], ['ciccia', 'ciccia'], ['chips', 'chips'], ['ketchup', 'counter']];
function tick() {
  if (!geo.briciole) return;
  updatePaper();
  updateNav();
  vids.ciccia.set(prog('ciccia') * 1.05);
  const hp = range(prog('briciole'), 0.12, 0.84);
  vids.hero.set(hp);
  updateLayers(hp);
  vids.chips.set(range(prog('chips'), 0.08, 0.9));
  vids.ketchup.set(range(prog('counter'), 0.24, 1));
  // un solo seek per frame, solo per i video la cui sezione è a schermo
  for (const [k, id] of VID_SEC) {
    const g = geo[id];
    if (g.top - scrollY < innerHeight && g.top + g.h - scrollY > 0 && vids[k].tick()) break;
  }
}
gsap.ticker.add(tick);
ScrollTrigger.addEventListener('refresh', measure);
measure();

// contatore di briciole nel loader
const lc = $('.loader__count b');
const lcount = { n: 0 };
gsap.to(lcount, { n: hasGL ? N : 0, duration: 2.2, ease: 'power2.out', onUpdate: () => { lc.textContent = String(Math.round(lcount.n)).padStart(5, '0'); } });

let stagePromise = Promise.resolve(null);
if (hasGL) {
  stagePromise = buildBriciole().catch((e) => { console.warn('briciole', e); noWebGLFallback(); return null; });
}
boot([stagePromise, mediaReady(null)], {
  onReady: () => {
    measure();
    ScrollTrigger.refresh();
    stagePromise.then((stg) => { if (stg) stg.intro(); });
    gsap.from('.hero__kicker span', { yPercent: 120, autoAlpha: 0, stagger: 0.12, duration: 1.1, delay: 1.2, ease: 'expo.out' });
    gsap.from('.hero__tag', { autoAlpha: 0, y: 20, duration: 1.2, delay: 1.9, ease: 'power3.out' });
  },
});
addEventListener('load', () => ScrollTrigger.refresh());
