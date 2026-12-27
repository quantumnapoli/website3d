// Ciciolìo — CALDO DI FORNO
// Regia: farina → impasto → forno → cinque pani → panino → menu → chiosco → finale.
// Un solo canvas WebGL fisso sopra la pagina (pointer-events: none): farina in particelle che si
// condensano in un impasto procedurale, l'impasto lievita, cuoce e si trasforma nei cinque lievitati
// del menu. Gli oggetti 3D seguono la sezione sticky a cui appartengono (offset in unità mondo).
import {
  THREE, gsap, ScrollTrigger, smoothScroll, webglAvailable, reducedMotion, isMobile,
  createStage, boot, splitText, autoReveal, customCursor, noWebGLFallback, loadTexture, dotTexture,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

if (reducedMotion) document.documentElement.classList.add('reduce');
const hasGL = webglAvailable();
if (!hasGL) noWebGLFallback();

const lenis = smoothScroll();
customCursor();

/* ------------------------------------------------------------------ */
/* 1. MENU: pin orizzontale, creato per primo (cambia l'altezza pagina) */
/* ------------------------------------------------------------------ */
const rail = $('.menu__rail');
const railDist = () => Math.max(0, rail.scrollWidth - window.innerWidth);
const menuBar = $('.menu__progress i');
gsap.to(rail, {
  x: () => -railDist(), ease: 'none',
  scrollTrigger: {
    trigger: '#menu', start: 'top top', end: () => '+=' + Math.max(window.innerHeight, railDist()),
    pin: true, scrub: 0.8, invalidateOnRefresh: true, refreshPriority: 1,
    onUpdate: (s) => { menuBar.style.transform = `scaleX(${s.progress})`; },
  },
});

/* ------------------------------------------------------------------ */
/* 2. Progressi di sezione (sticky: start top top → end bottom bottom) */
/* ------------------------------------------------------------------ */
const IDS = ['farina', 'impasto', 'forno', 'pani', 'panino', 'finale'];
const P = Object.fromEntries(IDS.map((id) => [id, 0]));
const S = Object.fromEntries(IDS.map((id) => [id, 0])); // progressi smussati per il 3D
IDS.forEach((id) => ScrollTrigger.create({
  trigger: '#' + id, start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => { P[id] = s.progress; },
  onRefresh: (s) => { P[id] = s.progress; },
}));
const stageOf = (id) => $('#' + id + ' .stage');
// fluidità: posizioni delle sezioni misurate solo al refresh di ScrollTrigger (pin-spacer compresi),
// poi ricavate da scrollY: niente getBoundingClientRect a ogni frame dopo le scritture di stile.
const GEO = {};
function measureGeo() {
  const y = window.scrollY;
  $$('main > section, main > .pin-spacer > section').forEach((sec) => {
    const box = sec.parentElement.classList.contains('pin-spacer') ? sec.parentElement : sec;
    const r = box.getBoundingClientRect();
    GEO[sec.id] = { top: r.top + y, h: r.height };
  });
  GEO.max = document.documentElement.scrollHeight - innerHeight;
}
const secRect = (id) => { const g = GEO[id]; const top = g.top - window.scrollY; return { top, bottom: top + g.h, h: g.h }; };
// top dello stage sticky (100vh) dentro la sua sezione
const stickyTop = (id) => { const r = secRect(id); return r.top > 0 ? r.top : Math.min(0, r.top + r.h - innerHeight); };
measureGeo();
ScrollTrigger.addEventListener('refresh', measureGeo);

/* fase corrente nella nav + fondo chiaro/scuro */
const navNum = $('.nav__num');
const navName = $('.nav__name');
let curPhase = null;
function setPhase(sec) {
  if (!sec || sec === curPhase) return;
  curPhase = sec;
  gsap.to([navNum, navName], {
    yPercent: -100, opacity: 0, duration: 0.2, ease: 'power2.in', onComplete: () => {
      navNum.textContent = sec.dataset.num; navName.textContent = sec.dataset.phase;
      gsap.fromTo([navNum, navName], { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.35, ease: 'power3.out' });
    },
  });
}
$$('main section[data-phase]').forEach((sec) => ScrollTrigger.create({
  trigger: sec.parentElement.classList.contains('pin-spacer') ? sec.parentElement : sec, start: 'top 55%', end: 'bottom 55%',
  onToggle: (s) => { if (s.isActive) setPhase(sec); },
}));

/* termometro + stato nav */
const thermoFill = $('.thermo__fill');
const thermo = $('.thermo');
const lightSecs = ['#menu', '#chiosco'];
let lastHeat = '', lastFill = '';
function updateChrome() {
  if (!GEO.forno) measureGeo();
  const max = GEO.max;
  const y = window.scrollY;
  const fornoEnd = GEO.forno.top + GEO.forno.h - innerHeight;
  const heat = clamp(y / Math.max(1, fornoEnd));
  const fill = `scaleY(${clamp(y / Math.max(1, max)).toFixed(4)})`;
  if (fill !== lastFill) { lastFill = fill; thermoFill.style.transform = fill; }
  const hs = heat.toFixed(3);
  if (hs !== lastHeat) {
    lastHeat = hs;
    thermo.style.setProperty('--heat', hs);
    const c1 = [211, 188, 141], c2 = [232, 130, 46];
    thermo.style.setProperty('--th', `rgb(${c1.map((v, i) => Math.round(lerp(v, c2[i], heat))).join(',')})`);
  }
  document.body.classList.toggle('is-scrolled', y > innerHeight * 0.6);
  const mid = innerHeight * 0.5;
  let light = lightSecs.some((s) => { const r = secRect(s.slice(1)); return r.top < 60 && r.bottom > 60; });
  const fr = secRect('finale');
  const pf = -fr.top / Math.max(1, fr.height - innerHeight);
  if (fr.top < 60 && fr.bottom > mid && pf < 0.16) light = true;
  document.body.classList.toggle('on-light', light);
}
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: updateChrome, onRefresh: updateChrome });

/* ------------------------------------------------------------------ */
/* 3. Video scrubbati                                                  */
/* ------------------------------------------------------------------ */
function scrubber(video) {
  // from: secondo da cui parte lo scrub (l'hero riparte da dove si è fermata l'intro)
  // hold: lo scrub non tocca il video (durante l'intro il video va in riproduzione)
  const st = { target: 0, ready: false, active: false, from: 0, hold: false };
  video.pause();
  const on = () => { st.ready = true; };
  if (video.readyState >= 1) on();
  video.addEventListener('loadedmetadata', on);
  return {
    video,
    st,
    set(p) { st.active = true; if (!st.ready) return; const end = Math.max(0, (video.duration || 1) - 0.06); st.target = lerp(Math.min(st.from, end), end, clamp(p)); },
    tick() {
      if (!st.ready || reducedMotion || !st.active || st.hold) return;
      if (!video.seeking && video.readyState >= 1 && Math.abs(video.currentTime - st.target) > 1 / 30) video.currentTime = st.target;
    },
  };
}
const vHero = scrubber($('.farina__video'));
vHero.st.hold = true;
const vRise = scrubber($('.impasto__video'));
const vBake = scrubber($('.forno__video'));
const vClose = scrubber($('.panino__video'));
const vFinale = scrubber($('.finale__video'));
const scrubbers = [vHero, vRise, vBake, vClose, vFinale];
gsap.ticker.add(() => scrubbers.forEach((s) => s.tick()));
// i video sotto la piega iniziano a caricarsi poco prima della loro sezione
[['#impasto', vRise], ['#forno', vBake], ['#panino', vClose], ['#finale', vFinale]].forEach(([sel, s]) => {
  ScrollTrigger.create({ trigger: sel, start: 'top 250%', once: true, onEnter: () => { s.video.preload = 'auto'; s.video.load(); } });
});
if (reducedMotion) {
  // movimento ridotto: niente scrub, ogni video resta su un fotogramma eloquente
  const still = (v, t) => v.addEventListener('loadeddata', () => { v.currentTime = Math.min(t, (v.duration || t) - 0.1); }, { once: true });
  still(vRise.video, 5); still(vBake.video, 5.5); still(vClose.video, 5.5);
}

/* ------------------------------------------------------------------ */
/* 4. Timeline DOM per sezione                                         */
/* ------------------------------------------------------------------ */
const scrubTL = (id, scrub = 0.6) => gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#' + id, start: 'top top', end: 'bottom bottom', scrub } });

// 01 FARINA
const heroTitleChars = splitText($('.farina__title'), 'chars');
gsap.set(heroTitleChars, { yPercent: 110, opacity: 0 });
gsap.set('.farina__title', { opacity: 1 }); // nascosto via CSS finché non è diviso in lettere
const farinaMedia = $('.farina__video');
const farTL = scrubTL('farina');
farTL
  .to('.farina__hint', { opacity: 0, duration: 0.05 }, 0)
  .to('.farina__logo', { yPercent: -40, scale: 0.82, opacity: 0, duration: 0.26 }, 0.04)
  .to('.farina__title', { y: -60, opacity: 0, duration: 0.22 }, 0.06)
  .to('.farina__eyebrow', { opacity: 0, duration: 0.1 }, 0.04)
  .fromTo('.kw--1', { opacity: 0, x: -80 }, { opacity: 0.95, x: 0, duration: 0.12 }, 0.26)
  .to('.kw--1', { opacity: 0, x: 60, duration: 0.1 }, 0.44)
  .fromTo('.kw--2', { opacity: 0, x: 80 }, { opacity: 0.95, x: 0, duration: 0.12 }, 0.44)
  .to('.kw--2', { opacity: 0, x: -60, duration: 0.1 }, 0.62)
  .fromTo('.kw--3', { opacity: 0, y: 60 }, { opacity: 0.95, y: 0, duration: 0.12 }, 0.62)
  .to('.kw--3', { opacity: 0, y: -40, duration: 0.1 }, 0.8)
  .fromTo(farinaMedia, { '--zs': 1.08 }, { '--zs': 1, duration: 0.5 }, 0)
  .fromTo('.dim--hero', { opacity: 0.12 }, { opacity: 0.04, duration: 0.5 }, 0)
  .to('.dim--hero', { opacity: 0.88, duration: 0.2 }, 0.78);
// durante l'intro il video recita da solo: se si scorre, l'intro salta alla fine e lo scrub riprende da lì
const INTRO = { done: false, started: false };
ScrollTrigger.create({
  trigger: '#farina', start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => { if (!INTRO.done && INTRO.started && s.progress > 0.002) skipIntro(); vHero.set(range(s.progress, 0, 0.92)); },
});
if (document.documentElement.classList.contains('js-intro')) gsap.set(farinaMedia, { '--zs': 1.3 });

// 02 IMPASTO
const quote = $('.impasto__quote .big-quote');
const qWords = quote.textContent.trim().split(/\s+/);
quote.setAttribute('aria-label', quote.textContent.trim());
quote.innerHTML = qWords.map((w) => `<span class="bw" aria-hidden="true">${w}</span>`).join(' ');
const bw = $$('.bw', quote);
const ringFg = $('.proof-ring__fg');
const ringP = $('.proof-ring__p');
const impTL = scrubTL('impasto');
impTL
  .fromTo('.impasto__intro .eyebrow', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.05 }, 0.04)
  .fromTo('.impasto__h', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.07 }, 0.07)
  .to('.impasto__intro', { opacity: 0, y: -40, duration: 0.06 }, 0.3)
  .fromTo('.impasto__media', { opacity: 0, scale: 1.35 }, { opacity: 1, scale: 1, duration: 0.1, ease: 'power2.out' }, 0.39)
  .fromTo('.impasto__quote', { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.5)
  .fromTo('.proof-ring', { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.05 }, 0.47)
  .to('.impasto__quote, .proof-ring', { opacity: 0, duration: 0.05 }, 0.95);
ScrollTrigger.create({
  trigger: '#impasto', start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => {
    const p = s.progress;
    vRise.set(range(p, 0.44, 0.96));
    const k = range(p, 0.52, 0.86);
    bw.forEach((w, i) => { w.style.opacity = (0.14 + 0.86 * clamp(k * bw.length - i)).toFixed(3); });
    const r = range(p, 0.46, 0.96);
    ringFg.style.strokeDashoffset = (326.7 * (1 - r)).toFixed(1);
    const pct = Math.round(r * 100) + '%';
    if (ringP.textContent !== pct) ringP.textContent = pct;
  },
});

// 03 FORNO
const archPath = $('.arch-line path');
archPath.setAttribute('pathLength', '1');
const fornoMedia = $('.forno__media');
const fornoVideo = $('.forno__video');
const fornoTL = scrubTL('forno');
fornoTL
  .fromTo('.arch-line', { opacity: 1 }, { opacity: 0, duration: 0.1 }, 0.12)
  .fromTo('.forno__line:not(.forno__line--2)', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.06 }, 0.08)
  .fromTo('.forno__line--2', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.06 }, 0.16)
  .fromTo('.forno__copy cite', { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.22)
  .to('.forno__copy', { opacity: 0, y: -30, duration: 0.06 }, 0.86)
  .fromTo(fornoVideo, { '--fs': 1.15 }, { '--fs': 1, duration: 0.8 }, 0.1)
  .to(fornoVideo, { '--fs': 1.5, duration: 0.08 }, 0.92)
  .fromTo('.dim--oven', { opacity: 0 }, { opacity: 0.65, duration: 0.08 }, 0.92);
// la bocca del forno è già accesa all'ingresso (arco aperto ~40%), poi si spalanca sul video
const FORNO0 = { top: 38, side: isMobile ? 9 : 29 };
function fornoClip(p) {
  const e = easeIO(range(p, 0.0, 0.26));
  const top = lerp(FORNO0.top, 0, e), side = lerp(FORNO0.side, 0, e), rad = lerp(50, 0, range(p, 0.14, 0.28));
  fornoMedia.style.clipPath = `inset(${top.toFixed(2)}% ${side.toFixed(2)}% 0% ${side.toFixed(2)}% round ${rad.toFixed(2)}vw ${rad.toFixed(2)}vw 0 0)`;
}
fornoClip(0);
function fitArchLine() {
  const svg = $('.arch-line');
  const r = svg.getBoundingClientRect();
  if (!r.width) return;
  const ry = Math.min(100, (r.width / 2) / r.height * 100);
  archPath.setAttribute('d', `M0 100 V${ry.toFixed(2)} A50 ${ry.toFixed(2)} 0 0 1 100 ${ry.toFixed(2)} V100`);
}
fitArchLine();
window.addEventListener('resize', fitArchLine);
ScrollTrigger.create({
  trigger: '#forno', start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => {
    const p = s.progress;
    fornoClip(p);
    vBake.set(range(p, 0.1, 0.9));
  },
});

// 04 PANI
const breadItems = $$('.bread-list li');
const bigName = $('.pani__bigname');
const BREAD_AT = [0.13, 0.285, 0.43, 0.575, 0.72];
let breadIdx = -1;
function breadFromP(p) { return p < 0.205 ? 0 : p < 0.355 ? 1 : p < 0.5 ? 2 : p < 0.645 ? 3 : p < 0.8 ? 4 : 0; }
function setBread(i) {
  if (i === breadIdx) return;
  breadIdx = i;
  breadItems.forEach((li, k) => li.classList.toggle('is-on', k === i));
  const name = $('.bread-name', breadItems[i]).textContent;
  bigName.textContent = name;
  gsap.fromTo(bigName, { opacity: 0, y: 24, scale: 0.98 }, { opacity: 0.92, y: 0, scale: 1, duration: 0.55, ease: 'power3.out', overwrite: true });
}
setBread(0);
const paniTL = scrubTL('pani');
paniTL
  .fromTo('.pani__head', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.05 }, 0.02)
  .fromTo('.bread-list', { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.05)
  .fromTo('.pani__big, .pani__src', { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.06)
  .to('.pani__head, .bread-list, .pani__big, .pani__src', { opacity: 0, duration: 0.05 }, 0.9);
ScrollTrigger.create({ trigger: '#pani', start: 'top top', end: 'bottom bottom', onUpdate: (s) => setBread(breadFromP(s.progress)) });
breadItems.forEach((li, i) => $('button', li).addEventListener('click', () => {
  const sec = $('#pani');
  const y = sec.offsetTop + (sec.offsetHeight - innerHeight) * BREAD_AT[i];
  if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
}));

// 05 PANINO
const panTL = scrubTL('panino');
panTL
  .fromTo('.panino__copy > *', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.06, stagger: 0.03 }, 0.06)
  .fromTo('.callouts li', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.05, stagger: 0.025, ease: 'back.out(2)' }, 0.56)
  .to('.callouts li', { opacity: 0, duration: 0.04 }, 0.84)
  .fromTo('.flood', { yPercent: 100 }, { yPercent: 0, duration: 0.12, ease: 'power2.inOut' }, 0.86);
ScrollTrigger.create({ trigger: '#panino', start: 'top top', end: 'bottom bottom', onUpdate: (s) => vClose.set(range(s.progress, 0.02, 0.8)) });

// 07 CHIOSCO: reveal standard + marquee che accelera con la velocità dello scroll
autoReveal($('#chiosco'));
const mTrack = $('.marquee__track');
let mX = 0, mBoost = 0;
ScrollTrigger.create({ trigger: '#chiosco', start: 'top bottom', end: 'bottom top', onUpdate: (s) => { mBoost = clamp(Math.abs(s.getVelocity()) / 1200, 0, 6); } });
let mW = 0, mOn = false;
addEventListener('resize', () => { mW = 0; });
new IntersectionObserver((es) => { mOn = es[0].isIntersecting; }).observe(mTrack);
gsap.ticker.add((t, dt) => {
  if (reducedMotion || !mOn) return;
  mX -= (0.04 + mBoost * 0.12) * (dt || 16);
  mBoost *= 0.94;
  if (!mW) mW = mTrack.scrollWidth / 2;
  const w = mW;
  if (w > 0 && -mX > w) mX += w;
  mTrack.style.transform = `translate3d(${mX.toFixed(1)}px,0,0)`;
});

// 08 FINALE
const finMedia = $('.finale__media');
const finTL = scrubTL('finale');
finTL
  .to('.finale__pre', { opacity: 0, y: -60, duration: 0.08 }, 0.16)
  .fromTo('.finale__logo', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.06 }, 0.36)
  .fromTo('.finale__h', { opacity: 0, y: 40, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.08 }, 0.42)
  .fromTo('.finale__p, .finale__p2', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.06, stagger: 0.03 }, 0.5)
  .fromTo('.finale__addr', { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.58)
  .fromTo('.finale__ctas', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.06 }, 0.6)
  .fromTo('.finale__social', { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.64)
  // la timeline arriva fino in fondo alla sezione: le CTA restano a schermo nell'ultimo terzo dello scroll
  .to({}, { duration: 0.01 }, 0.99);
ScrollTrigger.create({
  trigger: '#finale', start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => {
    const p = s.progress;
    const e = easeIO(range(p, 0.0, 0.3));
    const top = lerp(80, 0, e), side = lerp(isMobile ? 22 : 36, 0, e), rad = lerp(50, 0, range(p, 0.2, 0.34));
    finMedia.style.clipPath = `inset(${top.toFixed(2)}% ${side.toFixed(2)}% 0% ${side.toFixed(2)}% round ${rad.toFixed(2)}vw ${rad.toFixed(2)}vw 0 0)`;
    vFinale.set(range(p, 0.08, 1));
  },
});

/* ------------------------------------------------------------------ */
/* 5. Microinterazioni                                                 */
/* ------------------------------------------------------------------ */
if (!isMobile && window.matchMedia('(pointer: fine)').matches) {
  $$('.card:not(.card--end)').forEach((card) => {
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3' });
    gsap.set(card, { transformPerspective: 900 });
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 12);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
    });
    card.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
  $$('[data-magnetic]').forEach((b) => {
    const mx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' });
    const my = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * 0.3); my((e.clientY - r.top - r.height / 2) * 0.4); });
    b.addEventListener('pointerleave', () => { mx(0); my(0); });
  });
}

/* ------------------------------------------------------------------ */
/* 6. Scena WebGL                                                      */
/* ------------------------------------------------------------------ */
const GLSL_NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
vec2 hash2(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
float cellF1(vec2 x){ vec2 n=floor(x); vec2 f=fract(x); float md=8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)); vec2 o=hash2(n+g); vec2 r=g+o-f; md=min(md,dot(r,r)); }
  return sqrt(md); }
`;

// forma del pane: dalla sfera unitaria s → impasto (uRise 0) → panino (uRise 1) → focaccia (uFlat 1)
const GLSL_SHAPE = /* glsl */`
uniform float uRise, uFlat, uTime, uBreath, uDimple;
vec3 breadShape(vec3 s){
  float y = clamp(s.y, -1.0, 1.0);
  float r = length(s.xz);
  vec2 dir = r > 1e-5 ? s.xz / r : vec2(1.0, 0.0);
  float R  = mix(mix(0.80, 1.30, uRise), 1.72, uFlat);
  float Ht = mix(mix(0.66, 0.90, uRise), 0.30, uFlat);
  float Hb = mix(mix(0.32, 0.30, uRise), 0.15, uFlat);
  float n  = mix(2.0, 4.6, uFlat);
  float se = pow(pow(abs(dir.x), n) + pow(abs(dir.y), n), -1.0 / n);
  vec2 ax  = mix(vec2(1.0), vec2(1.16, 0.84), uFlat);
  float Y, hr;
  if (y >= 0.0) {
    float k = mix(mix(1.05, 1.18, uRise), 4.2, uFlat);
    Y = Ht * (1.0 - pow(1.0 - y, k));
    hr = pow(max(r, 0.0), mix(mix(0.92, 0.78, uRise), 0.30, uFlat));
  } else {
    Y = -Hb * (1.0 - pow(1.0 + y, 3.0));
    hr = pow(max(r, 0.0), 0.42);
  }
  vec3 p = vec3(dir.x * R * hr * se * ax.x, Y, dir.y * R * hr * se * ax.y);
  // superficie organica
  float nz = snoise(s * 2.2 + 3.1) * mix(0.035, 0.02, uRise) + snoise(s * 6.0) * 0.007;
  p += normalize(p + vec3(0.0, 0.001, 0.0)) * nz * (1.0 - 0.4 * uFlat);
  // fossette della focaccia (solo sopra)
  float top = smoothstep(0.35, 0.7, y);
  float d = cellF1(p.xz * 3.1 + 7.0);
  p.y -= (1.0 - smoothstep(0.0, 0.2, d)) * 0.075 * uDimple * top;
  // respiro dell'impasto
  p *= 1.0 + 0.018 * sin(uTime * 1.6) * uBreath;
  return p;
}
vec3 breadNormal(vec3 s, vec3 p){
  vec3 a = abs(s.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 t1 = normalize(cross(s, a));
  vec3 t2 = normalize(cross(s, t1));
  float e = 0.012;
  vec3 p1 = breadShape(normalize(s + t1 * e));
  vec3 p2 = breadShape(normalize(s + t2 * e));
  vec3 n = normalize(cross(p1 - p, p2 - p));
  if (dot(n, p) < 0.0) n = -n;
  return n;
}
`;

const BREAD_VERT = /* glsl */`
${GLSL_NOISE}
${GLSL_SHAPE}
uniform float uHalf, uCut;
varying vec3 vN; varying vec3 vW; varying vec3 vS; varying vec3 vP; varying float vDim;
void main(){
  vec3 s = normalize(position);
  vec3 p = breadShape(s);
  vec3 n = breadNormal(s, p);
  vS = s; vP = p;
  vDim = (1.0 - smoothstep(0.0, 0.2, cellF1(p.xz * 3.1 + 7.0))) * smoothstep(0.35, 0.7, s.y) * uDimple;
  p.y += uHalf > 0.0 ? uCut * 0.95 : -uCut * 0.12;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const BREAD_FRAG = /* glsl */`
precision highp float;
${GLSL_NOISE}
uniform sampler2D tDough, tCrust, tStamp;
uniform float uBake, uChar, uGlow, uAlpha, uStamp, uFlat, uTime;
varying vec3 vN; varying vec3 vW; varying vec3 vS; varying vec3 vP; varying float vDim;
vec3 tri(sampler2D t, vec3 p, vec3 n, float sc){
  vec3 b = pow(abs(n), vec3(4.0)); b /= (b.x + b.y + b.z);
  return texture2D(t, p.yz * sc).rgb * b.x + texture2D(t, p.xz * sc).rgb * b.y + texture2D(t, p.xy * sc).rgb * b.z;
}
void main(){
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  vec3 dough = tri(tDough, vP, N, 0.55) * vec3(1.02, 0.99, 0.94);
  // fluidità: a impasto crudo (uBake 0) la crosta non serve: 6 letture di texture in meno per pixel
  vec3 crust = dough;
  if (uBake > 0.001) {
    crust = mix(tri(tCrust, vP + 3.7, N, 0.62), tri(tCrust, vP.zyx * 1.3 + 9.1, N, 1.05), 0.5);
    crust = mix(crust, vec3(dot(crust, vec3(0.299, 0.587, 0.114))), 0.22) * vec3(1.0, 0.92, 0.84);
  }
  // la crosta si colora prima in alto, i fianchi restano più chiari (come i panini veri)
  float nz = uBake > 0.001 ? snoise(vP * 3.0) * 0.12 : 0.0;
  float band = 1.0 - smoothstep(0.02, 0.32, abs(vS.y + 0.02));
  float b = clamp(uBake * (0.72 + 0.4 * max(vS.y, -0.2)) + nz, 0.0, 1.0);
  b = clamp(b - 0.5 * band * (1.0 - uFlat) * uBake, 0.0, 1.0);
  b = smoothstep(0.0, 1.0, b);
  vec3 col = mix(dough, crust, b);
  // timbro "Ciciolio" impresso sul cappello: le lettere restano più chiare
  vec2 suv = vec2(vS.x * 0.62, -vS.z * 0.62) + 0.5;
  float st = texture2D(tStamp, suv).r * smoothstep(0.45, 0.75, vS.y) * uStamp;
  col = mix(col, mix(dough, crust, 0.28) * 1.08, st * 0.85);
  N = normalize(N + vec3(dFdx(st), 0.0, dFdy(st)) * 2.5);
  // focaccia: più chiara, spolverata di farina
  float fl = uFlat > 0.001 ? smoothstep(0.55, 0.85, snoise(vP * 9.0) * 0.5 + 0.5) * smoothstep(0.3, 0.8, vS.y) : 0.0;
  vec3 golden = vec3(dot(crust, vec3(0.299, 0.587, 0.114))) * vec3(1.32, 1.04, 0.6) + vec3(0.04, 0.03, 0.0);
  col = mix(col, golden, 0.55 * uFlat);
  col *= 1.0 - vDim * 0.32;
  col = mix(col, vec3(0.93, 0.9, 0.84), fl * uFlat * 0.35 * (1.0 - uChar));
  // carbone vegetale
  vec3 charc = vec3(0.075, 0.072, 0.07) + crust * 0.06 + dough * 0.02;
  col = mix(col, charc, uChar);
  // luci: key calda, rim teal, bagliore del forno dal basso/dietro
  vec3 L1 = normalize(vec3(-0.55, 0.75, 0.65));
  vec3 L2 = normalize(vec3(0.75, 0.25, -0.7));
  vec3 L3 = normalize(vec3(0.0, -0.35, -1.0));
  float d1 = max(0.0, (dot(N, L1) + 0.35) / 1.35);
  float d2 = max(0.0, dot(N, L2));
  float d3 = max(0.0, (dot(N, L3) + 0.4) / 1.4);
  vec3 amb = mix(vec3(0.12, 0.15, 0.14), vec3(0.22, 0.13, 0.07), uGlow);
  vec3 lit = col * (amb + vec3(1.04, 0.95, 0.84) * d1 * 1.0 + vec3(0.30, 0.52, 0.52) * d2 * 0.55 + vec3(1.0, 0.5, 0.2) * d3 * uGlow * 0.7);
  vec3 H = normalize(L1 + V);
  float gloss = mix(0.06, 0.42, b) * (1.0 - uChar * 0.55);
  lit += vec3(1.0, 0.9, 0.75) * pow(max(dot(N, H), 0.0), mix(18.0, 46.0, b)) * gloss;
  float fr = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  lit += mix(vec3(0.35, 0.55, 0.55), vec3(1.0, 0.55, 0.2), uGlow) * fr * 0.35;
  lit += col * (1.0 - b) * 0.08; // morbidezza dell'impasto
  gl_FragColor = vec4(lit, uAlpha);
}`;

const SEED_VERT = /* glsl */`
${GLSL_NOISE}
${GLSL_SHAPE}
uniform float uSeeds, uCut;
attribute vec3 aDir; attribute vec4 aRnd;
varying vec3 vN; varying vec3 vCol; varying float vA;
void main(){
  vec3 s = normalize(aDir);
  vec3 base = breadShape(s);
  vec3 n = breadNormal(s, base);
  vec3 t = normalize(cross(n, vec3(aRnd.x - 0.5, 0.3, aRnd.y - 0.5)));
  vec3 bt = cross(n, t);
  float show = smoothstep(aRnd.z * 0.6, aRnd.z * 0.6 + 0.4, uSeeds);
  vec3 lp = position * vec3(0.038, 0.016, 0.022) * show * (0.8 + aRnd.w * 0.5);
  vec3 p = base + n * 0.006 + t * lp.x + n * lp.y + bt * lp.z;
  p.y += uCut * 0.95;
  vN = normalize(mat3(modelMatrix) * (t * normal.x + n * normal.y + bt * normal.z));
  float k = aRnd.w;
  vCol = k < 0.45 ? vec3(0.86, 0.74, 0.52) : (k < 0.75 ? vec3(0.62, 0.45, 0.25) : vec3(0.28, 0.2, 0.14));
  vA = show;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
}`;
const SEED_FRAG = /* glsl */`
precision highp float;
uniform float uAlpha;
varying vec3 vN; varying vec3 vCol; varying float vA;
void main(){
  if (vA < 0.02) discard;
  vec3 N = normalize(vN);
  float d = max(0.0, (dot(N, normalize(vec3(-0.55, 0.75, 0.65))) + 0.3) / 1.3);
  gl_FragColor = vec4(vCol * (0.25 + d * 0.95), uAlpha);
}`;

const FLOUR_VERT = /* glsl */`
uniform float uTime, uBurst, uCondense, uPix, uSize, uOpacity, uAspect, uMotion;
uniform vec2 uPointer; uniform vec3 uTargetOff; uniform float uTargetScale; uniform vec4 uClear; uniform float uClearAmt;
attribute vec3 aCloud; attribute vec3 aTarget; attribute vec4 aRnd;
varying float vA; varying float vWarm;
void main(){
  float t = uTime * (0.12 + aRnd.x * 0.22) * uMotion;
  vec3 c = aCloud;
  c.x += (sin(t + aRnd.y * 6.283) * 0.28 + sin(c.y * 1.3 + uTime * 0.17 * uMotion) * 0.16);
  c.y += cos(t * 0.8 + aRnd.z * 6.283) * 0.22 + sin(uTime * 0.05 * uMotion + aRnd.w * 9.0) * 0.15;
  c.z += sin(t * 0.6 + aRnd.x * 12.0) * 0.3;
  // esplosione iniziale dal mucchio di farina
  vec3 origin = vec3(0.15, -1.55, 0.4);
  float bk = smoothstep(0.0, 1.0, clamp(uBurst * 1.35 - aRnd.w * 0.35, 0.0, 1.0));
  c = mix(origin + (aCloud - origin) * 0.04, c, bk);
  // il puntatore soffia sulla farina
  vec2 pw = uPointer * vec2(uAspect * 2.52, 2.52);
  vec2 dd = c.xy - pw; float dl = length(dd);
  c.xy += (dd / max(dl, 1e-3)) * smoothstep(1.3, 0.0, dl) * 0.7 * (1.0 - uCondense);
  // condensazione a spirale nella palla d'impasto
  float k = smoothstep(0.0, 1.0, clamp(uCondense * 1.45 - aRnd.y * 0.45, 0.0, 1.0));
  vec3 tg = aTarget * uTargetScale + uTargetOff;
  vec3 p = mix(c, tg, k);
  float ang = (1.0 - k) * k * 6.0 * (aRnd.z - 0.5);
  float sa = sin(ang), ca = cos(ang);
  p.xz = mat2(ca, -sa, sa, ca) * (p.xz - tg.xz) + tg.xz;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float sz = uSize * (0.35 + aRnd.x * aRnd.x * 1.6) * mix(1.0, 0.55, k);
  gl_PointSize = sz * uPix / -mv.z;
  // più luminose dentro il fascio di luce diagonale
  float shaft = 1.0 - smoothstep(0.0, 1.1, abs((c.x + 0.62 * c.y) - (-1.4 * uAspect * 0.5 + 0.4)) );
  vWarm = shaft;
  vA = uOpacity * (0.25 + aRnd.y * 0.75) * (0.55 + 0.45 * shaft + 0.4 * k);
  // il logo ufficiale resta sempre leggibile: la farina si dirada nella sua area
  vec2 ndc = gl_Position.xy / gl_Position.w;
  float ld = length((ndc - uClear.xy) / uClear.zw);
  vA *= mix(1.0, smoothstep(0.75, 1.25, ld), uClearAmt);
}`;
const FLOUR_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tDot;
varying float vA; varying float vWarm;
void main(){
  float a = texture2D(tDot, gl_PointCoord).a;
  vec3 col = mix(vec3(0.93, 0.9, 0.84), vec3(1.0, 0.86, 0.62), vWarm);
  gl_FragColor = vec4(col, a * vA);
}`;

const RISE_VERT = /* glsl */`
uniform float uTime, uPix, uSize, uSpeed, uH, uW, uMotion;
attribute vec4 aRnd;
varying float vA; varying float vR;
void main(){
  float life = fract(aRnd.x + uTime * uSpeed * (0.5 + aRnd.y) * uMotion);
  vec3 p = position;
  p.y += life * uH;
  p.x += sin(life * 6.0 + aRnd.z * 6.283) * 0.25 * uW;
  p.z += cos(life * 5.0 + aRnd.w * 6.283) * 0.2;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.5 + aRnd.w) * (1.0 + life * 0.8) * uPix / -mv.z;
  vA = sin(life * 3.14159) * (0.4 + aRnd.z * 0.6);
  vR = aRnd.y;
}`;
const STEAM_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tDot; uniform float uAmt;
varying float vA; varying float vR;
void main(){ float a = texture2D(tDot, gl_PointCoord).a; gl_FragColor = vec4(vec3(0.95, 0.92, 0.88), a * a * vA * uAmt * 0.07); }`;
const EMBER_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tDot; uniform float uAmt;
varying float vA; varying float vR;
void main(){ vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(c)); a = a * a;
  vec3 col = mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.8, 0.45), vR);
  gl_FragColor = vec4(col * (1.0 + a), a * vA * uAmt); }`;

function stampTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
  g.translate(512, 512); g.rotate(-0.12);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 190px Kalam, cursive';
  g.shadowColor = '#fff'; g.shadowBlur = 10;
  g.fillText('Ciciolio', 0, 10);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

let gl = null;
async function buildScene() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 8], toneMapping: THREE.NoToneMapping, dprMax: 1.75 });
  const { scene, camera, renderer } = stage;
  const visH = () => 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const visW = () => visH() * camera.aspect;
  const pix = () => renderer.getPixelRatio() * window.innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));

  const [tDough, tCrust] = await Promise.all([
    loadTexture('media/tex/dough.jpg', { srgb: false }),
    loadTexture('media/tex/crust.jpg', { srgb: false }),
  ]);
  [tDough, tCrust].forEach((t) => { if (t) { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; } });
  if (document.fonts) { try { await document.fonts.load('700 100px Kalam'); } catch (e) { /* fallback font */ } }
  const tStamp = stampTexture();
  const tDot = dotTexture();

  /* --- pane: due emisferi che combaciano all'equatore + tappi per il taglio --- */
  const U = {
    uRise: { value: 0 }, uFlat: { value: 0 }, uTime: { value: 0 }, uBreath: { value: 0 }, uDimple: { value: 0 },
    uBake: { value: 0 }, uChar: { value: 0 }, uGlow: { value: 0 }, uAlpha: { value: 0 }, uStamp: { value: 0 },
    uCut: { value: 0 }, uSeeds: { value: 0 },
    tDough: { value: tDough }, tCrust: { value: tCrust }, tStamp: { value: tStamp },
  };
  const segW = isMobile ? 96 : 150, segH = isMobile ? 36 : 56;
  const mkMat = (half) => new THREE.ShaderMaterial({
    uniforms: { ...U, uHalf: { value: half } }, vertexShader: BREAD_VERT, fragmentShader: BREAD_FRAG,
    transparent: true,
  });
  const bread = new THREE.Group();
  const topMesh = new THREE.Mesh(new THREE.SphereGeometry(1, segW, segH, 0, Math.PI * 2, 0, Math.PI / 2), mkMat(1));
  const botMesh = new THREE.Mesh(new THREE.SphereGeometry(1, segW, segH, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mkMat(-1));
  topMesh.frustumCulled = botMesh.frustumCulled = false;
  bread.add(topMesh, botMesh);
  // mollica nel taglio
  const crumbMat = new THREE.MeshBasicMaterial({ map: tDough, color: 0xfff1d6, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false });
  const capGeo = new THREE.CircleGeometry(1.3 * 0.985, 96);
  const capTop = new THREE.Mesh(capGeo, crumbMat); capTop.rotation.x = Math.PI / 2;
  const capBot = new THREE.Mesh(capGeo, crumbMat); capBot.rotation.x = -Math.PI / 2;
  bread.add(capTop, capBot);
  // semi dei 5 cereali
  const seedCount = isMobile ? 260 : 620;
  const seedGeo = new THREE.InstancedBufferGeometry().copy(new THREE.SphereGeometry(1, 8, 6));
  seedGeo.instanceCount = seedCount;
  const aDir = new Float32Array(seedCount * 3), aRnd = new Float32Array(seedCount * 4);
  for (let i = 0; i < seedCount; i++) {
    const y = 0.32 + Math.random() * 0.66; const a = Math.random() * Math.PI * 2; const r = Math.sqrt(1 - y * y);
    aDir.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
    aRnd.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  seedGeo.setAttribute('aDir', new THREE.InstancedBufferAttribute(aDir, 3));
  seedGeo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(aRnd, 4));
  const seedMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: SEED_VERT, fragmentShader: SEED_FRAG, transparent: true });
  const seeds = new THREE.Mesh(seedGeo, seedMat);
  seeds.frustumCulled = false;
  bread.add(seeds);
  scene.add(bread);

  /* --- farina --- */
  const NF = isMobile ? 2300 : 7000; // mobile: un terzo
  const fg = new THREE.BufferGeometry();
  const aCloud = new Float32Array(NF * 3), aTarget = new Float32Array(NF * 3), fRnd = new Float32Array(NF * 4);
  const W0 = Math.max(visW(), 4) * 0.62;
  for (let i = 0; i < NF; i++) {
    let x, y, z;
    if (Math.random() < 0.45) { // nel fascio di luce diagonale (alto-sinistra → mucchio)
      const t = Math.random();
      x = lerp(-W0 * 1.05, 0.1, t) + (Math.random() - 0.5) * 1.1;
      y = lerp(2.9, -1.4, t) + (Math.random() - 0.5) * 0.8;
      z = (Math.random() - 0.5) * 3;
    } else {
      x = (Math.random() - 0.5) * W0 * 2.2; y = (Math.random() - 0.5) * 5.6; z = (Math.random() - 0.5) * 4;
    }
    aCloud.set([x, y, z], i * 3);
    // bersaglio: palla d'impasto (superficie + volume)
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, rr = Math.pow(Math.random(), 0.18);
    const sr = Math.sqrt(1 - u * u);
    aTarget.set([Math.cos(th) * sr * 0.8 * rr, u > 0 ? u * 0.66 * rr : u * 0.32 * rr, Math.sin(th) * sr * 0.8 * rr], i * 3);
    fRnd.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NF * 3), 3));
  fg.setAttribute('aCloud', new THREE.BufferAttribute(aCloud, 3));
  fg.setAttribute('aTarget', new THREE.BufferAttribute(aTarget, 3));
  fg.setAttribute('aRnd', new THREE.BufferAttribute(fRnd, 4));
  const FU = {
    uTime: { value: 0 }, uBurst: { value: 0 }, uCondense: { value: 0 }, uPix: { value: pix() }, uSize: { value: isMobile ? 0.034 : 0.036 },
    uOpacity: { value: 0 }, uAspect: { value: camera.aspect }, uPointer: { value: new THREE.Vector2(9, 9) },
    uTargetOff: { value: new THREE.Vector3() }, uTargetScale: { value: 1 }, uMotion: { value: reducedMotion ? 0.15 : 1 }, tDot: { value: tDot },
    uClear: { value: new THREE.Vector4(0, 0.02, 0.5, 0.42) }, uClearAmt: { value: 1 },
  };
  const flour = new THREE.Points(fg, new THREE.ShaderMaterial({ uniforms: FU, vertexShader: FLOUR_VERT, fragmentShader: FLOUR_FRAG, transparent: true, depthWrite: false }));
  flour.frustumCulled = false;
  scene.add(flour);

  /* --- vapore e braci --- */
  function riser(n, spread, frag, opts) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), rnd = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      pos.set([(Math.random() - 0.5) * spread[0], (Math.random() - 0.5) * spread[1], (Math.random() - 0.5) * spread[2]], i * 3);
      rnd.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));
    const u = { uTime: { value: 0 }, uPix: { value: pix() }, uSize: { value: opts.size }, uSpeed: { value: opts.speed }, uH: { value: opts.h }, uW: { value: opts.w }, uAmt: { value: 0 }, uMotion: { value: reducedMotion ? 0.2 : 1 }, tDot: { value: tDot } };
    const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: RISE_VERT, fragmentShader: frag, transparent: true, depthWrite: false, blending: opts.add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; return pts;
  }
  const steam = riser(isMobile ? 40 : 70, [1.8, 0.2, 1.2], STEAM_FRAG, { size: 0.75, speed: 0.06, h: 2.4, w: 1.4 });
  bread.add(steam);
  const embers = riser(isMobile ? 90 : 220, [10, 3, 4], EMBER_FRAG, { size: 0.05, speed: 0.05, h: 7, w: 1.6, add: true });
  embers.position.y = -3.4;
  scene.add(embers);

  stage.onResize(() => {
    const px = pix();
    FU.uPix.value = px; FU.uAspect.value = camera.aspect;
    steam.material.uniforms.uPix.value = px; embers.material.uniforms.uPix.value = px;
  });

  /* --- stato per fotogramma --- */
  const intro = { burst: 0 };
  const canvas = renderer.domElement;
  const stageTopW = (id) => (-stickyTop(id) / window.innerHeight) * visH();
  const visibleSec = (id) => { const r = secRect(id); return r.bottom > 0 && r.top < window.innerHeight; };
  // risoluzione ridotta quando l'impasto riempie lo schermo (zoom di passaggio verso il video)
  const PR = renderer.getPixelRatio();
  let prLow = false, glOn = true;
  const setLow = (low) => {
    if (low === prLow) return;
    prLow = low;
    renderer.setPixelRatio(low ? Math.max(0.6, PR * 0.55) : PR);
    renderer.setSize(innerWidth, innerHeight, false);
    const px = pix(); FU.uPix.value = px; steam.material.uniforms.uPix.value = px; embers.material.uniforms.uPix.value = px;
  };
  const setOn = (on) => { if (on === glOn) return; glOn = on; stage.setActive(on); canvas.style.visibility = on ? 'visible' : 'hidden'; };

  let lastNow = 0;
  stage.onFrame((t, dt, ptr) => {
    const now = performance.now(); const rdt = Math.min(0.5, (now - (lastNow || now)) / 1000); lastNow = now;
    const k = reducedMotion ? 1 : 1 - Math.exp(-rdt * 6.5);
    IDS.forEach((id) => { S[id] += (P[id] - S[id]) * k; });
    U.uTime.value = t; FU.uTime.value = t;
    steam.material.uniforms.uTime.value = t; embers.material.uniforms.uTime.value = t;
    FU.uPointer.value.set(ptr.sx, ptr.sy);

    const vF = visibleSec('farina'), vI = visibleSec('impasto'), vFo = visibleSec('forno'), vPa = visibleSec('pani'), vFi = visibleSec('finale'), vPn = visibleSec('panino');
    const anything = vF || vI || vFo || vPa || vFi || vPn;
    if (!anything) { setOn(false); return; }

    const mob = window.innerWidth < 760;
    /* farina → condensazione */
    const pF = S.farina, pI = S.impasto;
    let condense = 0, flourOp = 0;
    if (vF || vI) {
      // sull'hero il protagonista è il video: farina 3D più rada, cresce quando si scorre
      flourOp = intro.burst * lerp(0.45, 0.85, range(pF, 0.08, 0.35)) * (1 - range(pI, 0.1, 0.19));
      condense = lerp(range(pF, 0.72, 1) * 0.3, 1, range(pI, 0.0, 0.13));
      if (!vI) condense = range(pF, 0.72, 1) * 0.3;
    }
    if (mob) flourOp *= 0.45;
    FU.uBurst.value = intro.burst;
    FU.uClearAmt.value = 1 - range(pF, 0.12, 0.3);
    if (mob) FU.uClear.value.set(0, -0.62, 1.2, 0.42); else FU.uClear.value.set(-0.6, -0.5, 0.52, 0.5);
    FU.uCondense.value = condense;
    FU.uOpacity.value = flourOp;
    // la palla segue lo stage dell'impasto quando entra dal basso
    const impOff = vI ? stageTopW('impasto') : -visH();
    const breadScaleBase = mob ? 0.72 : 1;
    FU.uTargetOff.value.set(0, -0.15, 0);
    FU.uTargetScale.value = breadScaleBase;
    flour.visible = flourOp > 0.003;

    /* pane: impasto (sezione 02) oppure cinque pani (sezione 04) */
    let alpha = 0, lowRes = false;
    bread.visible = false;
    if (vI && pI < 0.5) {
      bread.visible = true;
      const zoom = easeIO(range(pI, 0.3, 0.45));
      lowRes = zoom > 0.12;
      alpha = range(pI, 0.08, 0.16) * (1 - range(pI, 0.4, 0.47));
      U.uRise.value = lerp(0, 0.55, easeOut(range(pI, 0.14, 0.32)));
      U.uFlat.value = 0; U.uDimple.value = 0; U.uBake.value = 0; U.uChar.value = 0; U.uStamp.value = 0; U.uSeeds.value = 0; U.uCut.value = 0;
      U.uBreath.value = reducedMotion ? 0 : 1; U.uGlow.value = 0;
      const sc = breadScaleBase * (1 + zoom * 9);
      bread.scale.setScalar(sc);
      bread.position.set(0, -0.15 + Math.min(0, impOff) - zoom * 1.2, zoom * 2.0);
      bread.rotation.set(0.32 + zoom * 0.5 + ptr.sy * 0.08, t * 0.12 * (reducedMotion ? 0 : 1) + ptr.sx * 0.25, 0);
      steam.material.uniforms.uAmt.value = 0;
    } else if (vPa) {
      bread.visible = true;
      const p = S.pani;
      const off = stageTopW('pani');
      const seedsA = sstep(0.205, 0.245, p) * (1 - sstep(0.335, 0.36, p)) + sstep(0.5, 0.54, p) * (1 - sstep(0.8, 0.83, p));
      const flat = sstep(0.345, 0.4, p) * (1 - sstep(0.8, 0.86, p));
      const charc = sstep(0.645, 0.7, p) * (1 - sstep(0.8, 0.85, p));
      const cut = easeIO(range(p, 0.885, 0.975));
      U.uRise.value = 1; U.uBake.value = lerp(0.82, 1, range(p, 0, 0.1)); U.uFlat.value = flat; U.uDimple.value = flat;
      U.uChar.value = charc; U.uSeeds.value = seedsA; U.uCut.value = cut; U.uBreath.value = 0;
      U.uStamp.value = (1 - flat) * (1 - charc) * (1 - seedsA * 0.6);
      U.uGlow.value = lerp(0.9, 0.25, range(p, 0, 0.2)) + 0.25 * charc;
      alpha = 1;
      const width = lerp(2.7, 4.1, flat);
      const sc = Math.min(mob ? 1 : 0.86, (visW() * (mob ? 0.86 : 0.42)) / width);
      bread.scale.setScalar(sc);
      const spin = p * Math.PI * 3.2;
      bread.position.set(mob ? 0 : -0.55, (mob ? -0.2 : -0.3) + off - cut * 0.3, 0);
      bread.rotation.set(lerp(0.42, 0.72, flat) - cut * 0.12 + ptr.sy * 0.1, spin * (1 - cut) + ptr.sx * 0.3, 0);
      steam.material.uniforms.uAmt.value = (1 - flat * 0.5) * (1 - charc * 0.4) * (1 - cut * 0.5);
      steam.position.set(0, 0.6 + cut * 0.95, 0);
      crumbMat.opacity = range(cut, 0.02, 0.15);
      capTop.position.y = cut * 0.95; capBot.position.y = -cut * 0.12;
    }
    U.uAlpha.value = alpha;
    capTop.visible = capBot.visible = U.uCut.value > 0.01 && bread.visible;
    seeds.visible = U.uSeeds.value > 0.01 && bread.visible;
    steam.visible = steam.material.uniforms.uAmt.value > 0.01;

    /* braci: forno, uscita dal forno, finale */
    let em = 0;
    if (vFo) em = Math.max(em, range(S.forno, 0.12, 0.35) * (1 - range(S.forno, 0.95, 1) * 0.5));
    if (vPa) em = Math.max(em, (1 - range(S.pani, 0.02, 0.2)) * 0.7);
    if (vFi) em = Math.max(em, range(S.finale, 0.15, 0.4));
    embers.material.uniforms.uAmt.value = em * (mob ? 0.8 : 1);
    embers.visible = em > 0.01;
    embers.position.x = ptr.sx * 0.3;
    // fluidità: niente render di una scena vuota (es. sezione panino, inizio forno)
    setOn(flour.visible || (bread.visible && alpha > 0.003) || embers.visible || steam.visible);
    setLow(lowRes);
  });

  gl = { stage, U, FU, intro, bread };
  return gl;
}

/* ------------------------------------------------------------------ */
/* 7. Avvio                                                            */
/* ------------------------------------------------------------------ */
const heroVideo = $('.farina__video');
const heroStage = $('#farina .stage');
const introFrame = $('.intro-frame');
const scenePromise = hasGL ? buildScene().catch((e) => { console.warn('webgl', e); noWebGLFallback(); return null; }) : Promise.resolve(null);

// INTRO — il video è il protagonista:
// 1) una finestra in basso si accende col caricamento reale del video (script inline in index.html,
//    poster = primo fotogramma);
// 2) il video parte e la finestra si apre a tutto schermo (angoli che si raddrizzano, zoom che arretra);
// 3) sul soffio di farina del video esplode anche la farina 3D, poi entrano logo, titolo, nav e CTA ai margini;
// 4) il video rallenta fino a fermarsi: da quel fotogramma riprende lo scrub allo scroll.
const INTRO_STOP = 3.8; // secondo su cui si ferma l'intro quando il video non può andare in riproduzione

const rate = { v: 1 };
function setRate() { try { heroVideo.playbackRate = rate.v; } catch { /* fuori dal range supportato */ } }
let seekTween = null;
function startVideo() {
  if (INTRO.done) return;
  heroVideo.currentTime = 0;
  rate.v = 1; setRate();
  const p = heroVideo.play();
  // autoplay negato (es. risparmio energetico su iOS): la stessa corsa a colpi di seek (video all-intra)
  if (p && p.catch) p.catch(() => {
    if (INTRO.done) return;
    const t = { v: heroVideo.currentTime };
    seekTween = gsap.to(t, { v: INTRO_STOP, duration: 4.2, ease: 'power2.out', onUpdate: () => { if (!heroVideo.seeking) heroVideo.currentTime = t.v; } });
  });
}
function endIntro() {
  if (INTRO.done) return;
  INTRO.done = true;
  if (seekTween) seekTween.kill();
  heroVideo.pause();
  if (reducedMotion || heroVideo.currentTime < 0.2) heroVideo.currentTime = INTRO_STOP;
  vHero.st.from = heroVideo.currentTime;
  vHero.st.hold = false;
  document.documentElement.classList.add('intro-done');
  vHero.set(range(P.farina, 0, 0.92));
}

const introTL = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' }, onComplete: endIntro });
function buildIntro() {
  const navItems = $$('.nav__phase, .nav__link, .nav__cta');
  if (reducedMotion) {
    // movimento ridotto: niente apertura né riproduzione, il video resta su un fotogramma eloquente
    introTL.set(heroStage, { '--o': 1, '--load': 1 }, 0)
      .set(farinaMedia, { '--zs': 1.08 }, 0)
      .to(introFrame, { opacity: 0, duration: 0.3, ease: 'none' }, 0)
      .to(['.shade--hero', '.farina__eyebrow', '.farina__logo', '.farina__hint', '.thermo', ...navItems], { opacity: 1, duration: 0.5, ease: 'none' }, 0.1)
      .to(heroTitleChars, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'none' }, 0.1);
    if (gl) introTL.set(gl.intro, { burst: 1 }, 0);
    return;
  }
  introTL
    .call(startVideo, null, 0.25)
    .to(introFrame, { opacity: 0, duration: 0.45, ease: 'power2.out' }, 0.1)
    .to(heroStage, { '--o': 1, duration: 2.1, ease: 'expo.inOut' }, 0.2)
    .to(farinaMedia, { '--zs': 1.08, duration: 2.5, ease: 'power3.inOut' }, 0.2)
    .fromTo('.dim--hero', { opacity: 0.3 }, { opacity: 0.12, duration: 2.2, ease: 'power2.out' }, 0.2)
    .to('.shade--hero', { opacity: 1, duration: 1.6, ease: 'power2.out' }, 2.1)
    .fromTo('.farina__eyebrow', { opacity: 0, letterSpacing: '0.6em' }, { opacity: 1, letterSpacing: '0.32em', duration: 1.4 }, 2.35)
    .fromTo('.farina__logo', { opacity: 1, clipPath: 'inset(0% 100% 0% 0%)', x: -18 }, { clipPath: 'inset(0% 0% 0% 0%)', x: 0, duration: 1.3, ease: 'expo.inOut' }, 2.45)
    .to(heroTitleChars, { yPercent: 0, opacity: 1, duration: 1.1, stagger: 0.022 }, 3.0)
    .fromTo(navItems, { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 1, stagger: 0.08 }, 3.25)
    .to('.thermo', { opacity: 1, duration: 1, ease: 'power2.out' }, 3.4)
    .fromTo('.farina__hint', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 1 }, 3.75)
    // il video rallenta fino a fermarsi sul soffio di farina
    .to(rate, { v: 0.07, duration: 1.4, ease: 'sine.inOut', onUpdate: setRate }, 3.3);
  if (gl) introTL.to(gl.intro, { burst: 1, duration: 2.6, ease: 'power3.out' }, 2.3);
}
function skipIntro() { if (!INTRO.done) introTL.progress(1); }

boot([window.__heroReady, scenePromise], {
  onReady: () => {
    buildIntro();
    INTRO.started = true;
    ScrollTrigger.refresh();
    updateChrome();
    if (window.scrollY > 20) skipIntro(); else introTL.play();
  },
});

// stato leggibile dai test automatici
window.__ciciolio = { P, S, get gl() { return gl; } };
