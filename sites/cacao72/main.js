// CACAO 72 — The Dark Matter
// Regia: video MAGI-2 in scrub (fava → universo → colata → tavoletta), sipario di cioccolato,
// polvere di cacao 3D, superficie di cioccolato in shader che si solidifica nel rilievo esagonale,
// ruota delle note di degustazione, metodo orizzontale, tavoletta interattiva, finale.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, splitText,
  reducedMotion as RM, isMobile, webglAvailable, noWebGLFallback, mediaReady,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const FINE = matchMedia('(pointer: fine)').matches && !isMobile;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

if (RM) html.classList.add('rm');
html.classList.add(FINE ? 'is-fine' : 'is-touch');

const lenis = smoothScroll();

/* ------------------------------------------------------------------ */
/* Gocciolature SVG: generate in pixel reali, ogni goccia è un <g>     */
/* animabile in scaleY (solo transform).                              */
/* ------------------------------------------------------------------ */
const SVGNS = 'http://www.w3.org/2000/svg';
function rng(seed) { let s = seed % 2147483647; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function dripPath(cx, w, L) {
  const n = w * 0.62, rb = w * 0.5, f = w * 0.4, h0 = Math.min(L * 0.35, w * 1.3);
  return `M${cx - w / 2 - f} 0Q${cx - w / 2} 0 ${cx - w / 2} ${f}C${cx - w / 2} ${h0} ${cx - n / 2} ${L - rb * 2.4} ${cx - n / 2} ${L - rb}`
    + `A${rb} ${rb} 0 1 0 ${cx + n / 2} ${L - rb}C${cx + n / 2} ${L - rb * 2.4} ${cx + w / 2} ${h0} ${cx + w / 2} ${f}Q${cx + w / 2} 0 ${cx + w / 2 + f} 0Z`;
}
function buildDrips(svg, { seed = 7, band = 10, density = 1, minLen = 0.18 } = {}) {
  const W = Math.round(svg.clientWidth || innerWidth);
  const H = Math.round(svg.clientHeight || 200);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.textContent = '';
  const r = rng(seed * 9973 + W);
  const k = clamp(W / 1440, 0.55, 1.2);
  let d = `M0 -2H${W}V${band}`;
  const seg = Math.max(4, Math.round(W / 160));
  for (let i = seg - 1; i >= 0; i--) {
    const x = (W * i) / seg;
    d += `Q${x + W / seg / 2} ${band + 2 + r() * 7} ${x} ${band}`;
  }
  const bandPath = document.createElementNS(SVGNS, 'path');
  bandPath.setAttribute('d', d + 'Z');
  svg.appendChild(bandPath);
  const n = Math.max(5, Math.round((W / 64) * density));
  for (let i = 0; i < n; i++) {
    const cx = ((i + 0.15 + r() * 0.7) * W) / n;
    const w = (9 + r() * 26) * k;
    const L = band + (minLen + Math.pow(r(), 1.7) * (1 - minLen)) * (H - band - w * 0.6);
    const g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('class', 'drip');
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', dripPath(cx, w, L));
    const e = document.createElementNS(SVGNS, 'ellipse');
    e.setAttribute('cx', (cx - w * 0.14).toFixed(1));
    e.setAttribute('cy', (L - w * 0.12).toFixed(1));
    e.setAttribute('rx', (w * 0.09).toFixed(1));
    e.setAttribute('ry', (w * 0.2).toFixed(1));
    g.append(p, e);
    svg.appendChild(g);
  }
}
const dripCfg = {
  loader: { seed: 3, band: 4, density: 0.8 },
  curtain: { seed: 11, band: 6, density: 1.1, minLen: 0.25 },
  menu: { seed: 5, band: 2, density: 0.9 },
  metodo: { seed: 17, band: 8, density: 1 },
  finale: { seed: 23, band: 8, density: 0.9 },
};
$$('[data-drips]').forEach((svg) => buildDrips(svg, dripCfg[svg.dataset.drips]));

/* ------------------------------------------------------------------ */
/* Split in parole (reveal tipografici)                               */
/* ------------------------------------------------------------------ */
function wordsOf(el) {
  const pieces = splitText(el, 'words');
  return pieces;
}
const wordGroups = $$('[data-words]').map((el) => ({ el, pieces: wordsOf(el) }));

/* ------------------------------------------------------------------ */
/* HERO: video in scrub, fasi, sipario di cioccolato                  */
/* ------------------------------------------------------------------ */
const video = $('.hero__video');
const portrait = innerWidth / innerHeight < 1;
if (!RM) {
  video.poster = portrait ? 'media/hero-mobile-poster.jpg' : 'media/hero-poster.jpg';
  video.src = portrait ? 'media/hero-mobile.mp4' : 'media/hero.mp4';
  video.pause();
} else {
  video.removeAttribute('preload');
}

const VID_END = 0.86; // il video occupa l'86 % del pin, il resto è la colata che copre lo schermo
const phases = $$('.phase');
const heroTime = $('.hero__time');
const heroProg = $('.hero__progress');
let heroP = 0, heroVis = true, curPhase = 0, vT = 0, lastVp = -1;

function setPhase(i) {
  if (i === curPhase) return;
  phases[curPhase].classList.remove('is-on');
  phases[i].classList.add('is-on');
  curPhase = i;
}
function heroUI(vp) {
  if (Math.abs(vp - lastVp) < 0.0005) return;
  lastVp = vp;
  setPhase(vp < 0.17 ? 0 : vp < 0.42 ? 1 : vp < 0.75 ? 2 : 3);
  heroProg.style.transform = `scaleX(${vp.toFixed(4)})`;
  const s = Math.floor(vp * 12);
  heroTime.textContent = `00:${String(s).padStart(2, '0')}`;
}

if (!RM) {
  ScrollTrigger.create({
    trigger: '#hero', start: 'top top', end: 'bottom bottom',
    pin: '.hero__pin', pinSpacing: false,
    onUpdate: (s) => { heroP = s.progress; },
  });
  ScrollTrigger.create({ trigger: '#hero', start: 'top bottom', end: 'bottom top', onToggle: (s) => { heroVis = s.isActive; } });

  gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: true } })
    .to({}, { duration: VID_END })
    .fromTo('.curtain', { y: 0, yPercent: -140 }, { y: 0, yPercent: 0, ease: 'power1.in', duration: 1 - VID_END }, VID_END)
    .to('.hero__copy', { yPercent: -30, opacity: 0, ease: 'power1.in', duration: (1 - VID_END) * 0.55 }, VID_END)
    .to('.hero__rail', { opacity: 0, duration: 0.03 }, VID_END);
  gsap.to('.hero__hint', { opacity: 0, scrollTrigger: { trigger: '#hero', start: 'top top', end: '+=180', scrub: true } });

  // scrub: un solo seek per frame, mai mentre il video sta già cercando, mai fuori dalla sezione
  gsap.ticker.add(() => {
    if (!heroVis) return;
    const vp = Math.min(heroP / VID_END, 1);
    heroUI(vp);
    const d = video.duration;
    if (!d || video.readyState < 1 || video.seeking) return;
    const target = vp * (d - 0.05);
    vT += (target - vT) * 0.35;
    if (Math.abs(target - vT) < 0.003) vT = target;
    if (Math.abs(video.currentTime - vT) > 1 / 48) video.currentTime = vT;
  });
}

/* ------------------------------------------------------------------ */
/* ORIGINE: staggered word reveal (005) + parallax a più piani        */
/* ------------------------------------------------------------------ */
const para = $('.origine__para');
{
  const text = para.textContent.trim();
  para.textContent = '';
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = text;
  para.appendChild(sr);
  text.split(/\s+/).forEach((w, i, arr) => {
    const s = document.createElement('span');
    s.className = 'word' + (/^(Settantadue|materia|oscura)/.test(w) ? ' is-copper' : '');
    s.setAttribute('aria-hidden', 'true');
    s.textContent = w;
    para.appendChild(s);
    if (i < arr.length - 1) para.appendChild(document.createTextNode(' '));
  });
}
if (!RM) {
  ScrollTrigger.create({ trigger: '#origine', start: 'top top', end: 'bottom bottom', pin: '.origine__pin', pinSpacing: false });
  gsap.timeline({ scrollTrigger: { trigger: '#origine', start: 'top 45%', end: 'bottom bottom', scrub: true } })
    .to($$('.word', para), { x: 0, stagger: 0.02, ease: 'power4.inOut', duration: 1 })
    .to({}, { duration: 0.3 });
  // piani a velocità diverse: griglia esagonale, "72" gigante, intestazione
  const og = { trigger: '#origine', start: 'top bottom', end: 'bottom top', scrub: true };
  gsap.fromTo('.hexgrid--a', { yPercent: 6 }, { yPercent: -6, ease: 'none', scrollTrigger: og });
  gsap.fromTo('.origine__big', { yPercent: 35, rotate: -4 }, { yPercent: -35, rotate: 3, ease: 'none', scrollTrigger: og });
  gsap.fromTo('.origine__head', { yPercent: 0 }, { yPercent: -60, ease: 'none', scrollTrigger: { trigger: '#origine', start: 'bottom 160%', end: 'bottom top', scrub: true } });
}

/* ------------------------------------------------------------------ */
/* MATERIA: fasi fluido · vortice · tempera, zoom-through esagonale   */
/* ------------------------------------------------------------------ */
const mphases = $$('.mphase');
const msteps = $$('.materia__steps li');
const mbar = $('.materia__bar');
const mhint = $('.materia__hint');
let mP = 0, curM = 0;
function setM(i) {
  if (i === curM) return;
  mphases[curM].classList.remove('is-on'); msteps[curM].classList.remove('is-on');
  mphases[i].classList.add('is-on'); msteps[i].classList.add('is-on');
  curM = i;
}
if (!RM) {
  ScrollTrigger.create({
    trigger: '#materia', start: 'top top', end: 'bottom bottom', pin: '.materia__pin', pinSpacing: false,
    onUpdate: (s) => {
      mP = s.progress;
      setM(mP < 0.3 ? 0 : mP < 0.6 ? 1 : 2);
      mbar.style.transform = `scaleX(${clamp(mP / 0.86, 0, 1).toFixed(4)})`;
      mhint.classList.toggle('is-off', mP > 0.28);
    },
  });
  gsap.timeline({ scrollTrigger: { trigger: '#materia', start: 'top top', end: 'bottom bottom', scrub: true } })
    .to({}, { duration: 0.86 })
    .fromTo('.hexzoom', { scale: 0, rotate: -30 }, { scale: 1, rotate: 0, ease: 'power2.in', duration: 0.14 }, 0.86)
    .to('.materia__phases, .materia__ui, .materia__hint', { opacity: 0, duration: 0.05 }, 0.86);
}

/* ------------------------------------------------------------------ */
/* DEGUSTAZIONE: ruota rotante delle note (007)                       */
/* ------------------------------------------------------------------ */
$$('.note__int').forEach((el) => {
  const n = +el.dataset.int;
  for (let i = 0; i < 6; i++) { const h = document.createElement('i'); if (i < n) h.className = 'on'; el.appendChild(h); }
});
if (!RM) {
  ScrollTrigger.create({ trigger: '#degustazione', start: 'top top', end: 'bottom bottom', pin: '.degustazione__pin', pinSpacing: false });
  const wheelTl = gsap.timeline({ scrollTrigger: { trigger: '#degustazione', start: 'top top', end: 'bottom bottom', scrub: true } });
  // arco visibile ±25°: ogni nota resta a schermo quasi per tutta la sua corsa
  wheelTl.fromTo('.wheel__circle', { rotation: 25 }, { rotation: -25, ease: 'none', duration: 1, stagger: isMobile ? 0.42 : 0.21 }, 0.02);
  wheelTl.to('.deg__ring', { rotation: 300, ease: 'none', duration: wheelTl.duration() }, 0);
  gsap.from('.deg__cta', { opacity: 0, y: 30, scrollTrigger: { trigger: '#degustazione', start: 'top top', end: '+=40%', scrub: true } });
}

/* ------------------------------------------------------------------ */
/* METODO: galleria orizzontale sincronizzata (038, indicatore scaleX)*/
/* ------------------------------------------------------------------ */
const mm = gsap.matchMedia();
if (!RM) {
  mm.add('(min-width: 900px)', () => {
    const track = $('.metodo__track');
    const labels = $$('.metodo__sync li');
    const line = $('.metodo__line i');
    let cur = 0;
    const tween = gsap.to(track, {
      x: () => -(track.scrollWidth - innerWidth), ease: 'none',
      scrollTrigger: {
        trigger: '#metodo', start: 'top top', end: 'bottom bottom', pin: '.metodo__pin', pinSpacing: false,
        scrub: true, invalidateOnRefresh: true,
        onUpdate: (s) => {
          line.style.transform = `scaleX(${s.progress.toFixed(4)})`;
          const i = Math.round(s.progress * (labels.length - 1));
          if (i !== cur) { labels[cur].classList.remove('is-on'); labels[i].classList.add('is-on'); cur = i; }
        },
      },
    });
    $$('.step').forEach((st) => {
      gsap.fromTo(st.querySelector('img'), { xPercent: -8 }, {
        xPercent: 8, ease: 'none',
        scrollTrigger: { trigger: st, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
      });
      gsap.from(st.querySelector('.step__txt'), {
        opacity: 0, x: 60, ease: 'power2.out',
        scrollTrigger: { trigger: st, containerAnimation: tween, start: 'left 85%', end: 'left 45%', scrub: true },
      });
    });
  });
  mm.add('(max-width: 899px)', () => {
    $$('.step').forEach((st) => {
      gsap.from(st, { y: 70, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: st, start: 'top 88%' } });
    });
  });
  gsap.fromTo('.metodo__drips .drip', { scaleY: 0.2 }, {
    scaleY: 1, ease: 'none', stagger: { each: 0.015, from: 'random' },
    scrollTrigger: { trigger: '#metodo', start: 'top bottom', end: 'top 10%', scrub: true },
  });
}

/* ------------------------------------------------------------------ */
/* TAVOLETTA: maschera circolare, tilt a trascinamento, hotspot       */
/* ------------------------------------------------------------------ */
if (!RM) {
  gsap.fromTo('.tavoletta', { clipPath: 'circle(0% at 50% 0%)' }, {
    clipPath: 'circle(145% at 50% 0%)', ease: 'none',
    scrollTrigger: { trigger: '.tavoletta', start: 'top bottom', end: 'top 10%', scrub: true },
  });
}
const prod = $('.product');
const card = $('.product__card');
const glare = $('.product__glare');
const spring = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
let drag = null, prodVis = false;
ScrollTrigger.create({ trigger: '.tavoletta', start: 'top bottom', end: 'bottom top', onToggle: (s) => { prodVis = s.isActive; } });
prod.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.hotspot')) return;
  drag = { x: e.clientX, y: e.clientY, bx: spring.tx, by: spring.ty };
  prod.setPointerCapture(e.pointerId);
  prod.classList.add('is-drag');
});
prod.addEventListener('pointermove', (e) => {
  if (drag) {
    spring.ty = clamp(drag.by + (e.clientX - drag.x) * 0.2, -32, 32);
    spring.tx = clamp(drag.bx - (e.clientY - drag.y) * 0.16, -20, 20);
  } else if (FINE) {
    const r = prod.getBoundingClientRect();
    spring.ty = ((e.clientX - r.left) / r.width - 0.5) * 16;
    spring.tx = -((e.clientY - r.top) / r.height - 0.5) * 12;
  }
});
const endDrag = () => { drag = null; prod.classList.remove('is-drag'); spring.tx = 0; spring.ty = 0; };
prod.addEventListener('pointerup', endDrag);
prod.addEventListener('pointercancel', endDrag);
prod.addEventListener('pointerleave', () => { if (!drag) { spring.tx = 0; spring.ty = 0; } });
prod.addEventListener('keydown', (e) => {
  const k = { ArrowLeft: [0, -12], ArrowRight: [0, 12], ArrowUp: [10, 0], ArrowDown: [-10, 0] }[e.key];
  if (!k) return;
  e.preventDefault();
  spring.tx = clamp(spring.tx + k[0], -20, 20);
  spring.ty = clamp(spring.ty + k[1], -32, 32);
});
gsap.ticker.add((t, dms) => {
  if (!prodVis) return;
  if (!drag && Math.abs(spring.x - spring.tx) + Math.abs(spring.y - spring.ty) + Math.abs(spring.vx) + Math.abs(spring.vy) < 0.01) return;
  const dt = Math.min(dms / 1000, 0.05);
  // molla: la tavoletta torna in posizione con un piccolo rimbalzo, come materia densa
  const k = RM ? 400 : 140, c = RM ? 40 : 13;
  spring.vx += (k * (spring.tx - spring.x) - c * spring.vx) * dt;
  spring.vy += (k * (spring.ty - spring.y) - c * spring.vy) * dt;
  spring.x += spring.vx * dt; spring.y += spring.vy * dt;
  card.style.transform = `rotateX(${spring.x.toFixed(2)}deg) rotateY(${spring.y.toFixed(2)}deg)`;
  glare.style.transform = `translate(${(spring.y * 1.4).toFixed(1)}%, ${(-spring.x * 1.6).toFixed(1)}%)`;
});
const HS = [
  ['Rilievo esagonale', 'Esagoni lucidi a spigolo vivo: si spezzano netti, uno alla volta.'],
  ['Lamina di rame', 'L’interno dell’incarto è una lamina color rame che rimanda una luce calda.'],
  ['Carta testurizzata', 'Carta color cacao, ruvida al tatto come la buccia della cabossa.'],
  ['Nastro di cioccolato', 'L’ultimo filo della colata, rimasto sospeso nell’aria.'],
];
const hsK = $('.hs-card__k'), hsT = $('.hs-card__t');
$$('.hotspot').forEach((b) => {
  b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    $$('.hotspot').forEach((o) => o.setAttribute('aria-expanded', 'false'));
    b.setAttribute('aria-expanded', String(open));
    const [k, t] = open ? HS[+b.dataset.hs] : ['Dettaglio', 'Trascina la tavoletta o apri un punto rame.'];
    gsap.fromTo([hsK, hsT], { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: 'expo.out', onStart: () => { hsK.textContent = k; hsT.textContent = t; } });
  });
});

/* ------------------------------------------------------------------ */
/* FINALE: maschera inset che si apre, gocce crema                     */
/* ------------------------------------------------------------------ */
if (!RM) {
  const fin = { trigger: '.finale', start: 'top bottom', end: 'top top', scrub: true };
  gsap.fromTo('.finale__frame', { clipPath: 'inset(16% 9% 0% 9% round 32px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: fin });
  gsap.fromTo('.finale__img', { scale: 1.22 }, { scale: 1, ease: 'none', scrollTrigger: fin });
  gsap.fromTo('.finale__drips .drip', { scaleY: 0.15 }, {
    scaleY: 1, ease: 'none', stagger: { each: 0.015, from: 'random' },
    scrollTrigger: { trigger: '.finale', start: 'top bottom', end: 'top 25%', scrub: true },
  });
}

/* reveal tipografici (parole che salgono dalla maschera) */
wordGroups.forEach(({ el, pieces }) => {
  if (RM) return;
  gsap.from(pieces, {
    yPercent: 115, rotate: 5, duration: 1.15, ease: 'expo.out', stagger: 0.07,
    scrollTrigger: { trigger: el, start: 'top 86%' },
  });
});

/* ------------------------------------------------------------------ */
/* NAV: indicatore esagonale, tema chiaro sulla sezione crema, menu    */
/* ------------------------------------------------------------------ */
const nav = $('.nav');
const navLinks = $$('.nav__links a');
const mark = $('.nav__mark');
let markOn = -1;
function moveMark(i) {
  markOn = i;
  navLinks.forEach((l, j) => l.classList.toggle('is-active', j === i));
  if (i < 0) { gsap.to(mark, { opacity: 0, duration: 0.3 }); return; }
  const a = navLinks[i];
  gsap.to(mark, { x: a.offsetLeft + a.offsetWidth / 2, opacity: 1, duration: 0.7, ease: 'expo.out' });
}
['#origine', '#materia', '#degustazione', '#tavoletta'].forEach((id, i) => {
  ScrollTrigger.create({
    trigger: id, start: 'top 50%', end: 'bottom 50%',
    onToggle: (s) => { if (s.isActive) moveMark(i); else if (markOn === i) moveMark(-1); },
  });
});
ScrollTrigger.create({
  trigger: '.tavoletta', start: 'top 40px', end: 'bottom 40px',
  onToggle: (s) => { nav.dataset.theme = s.isActive ? 'light' : 'dark'; },
});

const burger = $('.nav__burger');
const menu = $('#menu');
function openMenu() {
  menu.hidden = false;
  html.classList.add('menu-open');
  burger.setAttribute('aria-expanded', 'true');
  burger.querySelector('.sr-only').textContent = 'Chiudi il menu';
  if (lenis) lenis.stop();
  if (!RM) {
    gsap.fromTo(menu, { yPercent: -118 }, { yPercent: 0, duration: 0.9, ease: 'expo.out' });
    gsap.fromTo('.menu__drips .drip', { scaleY: 0.1 }, { scaleY: 1, duration: 1.4, ease: 'elastic.out(1, .5)', stagger: { each: 0.02, from: 'random' }, delay: 0.25 });
    gsap.fromTo('.menu__links a', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.06, delay: 0.2 });
  }
  setTimeout(() => $('.menu__links a').focus({ preventScroll: true }), 60);
}
function closeMenu(focusBurger = true) {
  html.classList.remove('menu-open');
  burger.setAttribute('aria-expanded', 'false');
  burger.querySelector('.sr-only').textContent = 'Apri il menu';
  if (lenis) lenis.start();
  if (RM) menu.hidden = true;
  else gsap.to(menu, { yPercent: -118, duration: 0.6, ease: 'expo.in', onComplete: () => { menu.hidden = true; } });
  if (focusBurger) burger.focus({ preventScroll: true });
}
burger.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
$$('.menu__links a').forEach((a) => a.addEventListener('click', () => {
  closeMenu(false);
  if (lenis) lenis.scrollTo(a.getAttribute('href'), { force: true, duration: 1.6 });
}));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) closeMenu(); });

/* ------------------------------------------------------------------ */
/* CTA → <dialog> concept                                              */
/* ------------------------------------------------------------------ */
const dlg = $('#concept-dialog');
let opener = null;
$$('.js-cta').forEach((b) => b.addEventListener('click', () => {
  opener = b;
  if (!menu.hidden) closeMenu(false);
  dlg.showModal();
  if (lenis) lenis.stop();
}));
$('.dialog__close').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => { if (lenis) lenis.start(); if (opener) opener.focus({ preventScroll: true }); });

/* ------------------------------------------------------------------ */
/* Microinterazioni: cursore liquido, pulsanti magnetici, parallax     */
/* ------------------------------------------------------------------ */
if (FINE && !RM) {
  const dot = document.createElement('div'); dot.className = 'cur';
  const ring = document.createElement('div'); ring.className = 'cur-ring';
  ring.innerHTML = '<i></i><span></span>';
  const label = ring.querySelector('span');
  document.body.append(dot, ring);
  const m = { x: innerWidth / 2, y: innerHeight / 2 }, rp = { x: m.x, y: m.y };
  addEventListener('pointermove', (e) => { m.x = e.clientX; m.y = e.clientY; }, { passive: true });
  gsap.ticker.add(() => {
    const px = rp.x, py = rp.y;
    rp.x += (m.x - rp.x) * 0.2; rp.y += (m.y - rp.y) * 0.2;
    const vx = rp.x - px, vy = rp.y - py, sp = Math.hypot(vx, vy);
    const st = Math.min(sp / 30, 0.7);
    // la goccia si allunga nella direzione del movimento
    ring.style.transform = `translate3d(${rp.x}px,${rp.y}px,0) rotate(${Math.atan2(vy, vx)}rad) scale(${1 + st},${1 - st * 0.45})`;
    dot.style.transform = `translate3d(${m.x}px,${m.y}px,0)`;
  });
  document.addEventListener('pointerover', (e) => {
    const lab = e.target.closest('[data-cursor]');
    const hov = e.target.closest('a, button');
    ring.classList.toggle('is-label', !!lab && !hov);
    ring.classList.toggle('is-hover', !!hov);
    if (lab) label.textContent = lab.dataset.cursor;
  });
  $$('.magnetic').forEach((b) => {
    const xt = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'power3' });
    const yt = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'power3' });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      xt((e.clientX - r.left - r.width / 2) * 0.3);
      yt((e.clientY - r.top - r.height / 2) * 0.38);
    });
    b.addEventListener('pointerleave', () => { xt(0); yt(0); });
  });
  const layers = $$('[data-depth]').map((el) => ({
    d: parseFloat(el.dataset.depth),
    x: gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3' }),
    y: gsap.quickTo(el, 'y', { duration: 1.4, ease: 'power3' }),
  }));
  addEventListener('pointermove', (e) => {
    const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
    layers.forEach((l) => { l.x(-nx * l.d * 36); l.y(-ny * l.d * 22); });
  }, { passive: true });
}

/* ------------------------------------------------------------------ */
/* SCENA THREE.JS: polvere di cacao + superficie di cioccolato         */
/* ------------------------------------------------------------------ */
const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec2 mod289(vec2 x){return x-floor(x*(1./289.))*289.;}
vec3 permute(vec3 x){return mod289(((x*34.)+1.)*x);}
float snoise(vec2 v){
  const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);
  vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod289(i);
  vec3 p=permute(permute(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
  vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.); m=m*m; m=m*m;
  vec3 x=2.*fract(p*C.www)-1.; vec3 h=abs(x)-.5; vec3 ox=floor(x+.5); vec3 a0=x-ox;
  m*=1.79284291400159-.85373472095314*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.*dot(m,g);
}`;

const CHOC_VERT = /* glsl */`
varying vec3 vW;
void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;

const CHOC_FRAG = /* glsl */`
precision highp float;
uniform float uTime, uFlow, uSolid, uSwirl, uOpacity;
uniform vec3 uCam, uLight, uKey, uRim, uBg;
uniform vec2 uSwirlC;
uniform vec4 uRip[8];
varying vec3 vW;
${NOISE}
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<OCT;i++){ s+=a*snoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
vec2 swirlP(vec2 p){
  vec2 d=p-uSwirlC; float r=length(d);
  float ang=uSwirl*(4.2*exp(-r*.3)+uFlow*.8);
  float c=cos(ang), s=sin(ang);
  return uSwirlC+mat2(c,-s,s,c)*d;
}
float hexD(vec2 p){ p=abs(p); return max(dot(p,vec2(.5,.8660254)),p.x); }
float hexH(vec2 p){
  p*=1.3;
  const vec2 s=vec2(1.,1.7320508);
  vec4 hc=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;
  vec4 h=vec4(p-hc.xy*s,p-(hc.zw+.5)*s);
  vec2 l=dot(h.xy,h.xy)<dot(h.zw,h.zw)?h.xy:h.zw;
  float d=hexD(l);
  return clamp((.455-d)/.17,0.,1.)*.2;
}
float liquid(vec2 p){
  vec2 q=swirlP(p);
  return fbm(q*.34+vec2(uFlow*.1,uFlow*.065))*.46;
}
float ripples(vec2 p){
  float h=0.;
  for(int i=0;i<8;i++){
    vec4 r=uRip[i]; float age=uTime-r.z;
    if(age<0.||age>5.) continue;
    float d=length(p-r.xy); float fr=age*1.15;
    float env=exp(-pow((d-fr)*1.5,2.))*exp(-age*.75)*r.w;
    h+=sin((d-fr)*7.5)*env*.11;
  }
  return h;
}
float H(vec2 p, float m){
  float l=liquid(p)+ripples(p)*(1.-m*.92);
  return mix(l, hexH(p)+l*.06, m);
}
void main(){
  vec2 p=vW.xz;
  float n=snoise(p*.17+3.1)*.5+.5;
  float f=uSolid*1.5-.25;
  float m=smoothstep(n-.12,n+.12,f);
  float e=.018;
  float h=H(p,m), hx=H(p+vec2(e,0.),m), hz=H(p+vec2(0.,e),m);
  vec3 N=normalize(vec3(-(hx-h)/e,1.,-(hz-h)/e));
  vec3 V=normalize(uCam-vW);
  vec3 L=normalize(uLight);
  float ndv=max(dot(N,V),0.);
  vec3 albedo=mix(vec3(.2,.096,.052),vec3(.16,.074,.042),m);
  float ao=mix(1.,.45+.55*smoothstep(0.,.17,h),m);
  vec3 col=albedo*(.28+.95*max(dot(N,L),0.))*uKey*ao;
  vec3 Hv=normalize(L+V);
  col+=uKey*pow(max(dot(N,Hv),0.),mix(170.,80.,m))*mix(2.,1.3,m);
  vec3 R=reflect(-V,N);
  float fres=.04+.96*pow(1.-ndv,5.);
  vec3 env=uKey*pow(max(dot(R,normalize(vec3(0.,.4,-1.))),0.),22.)*1.25
          +uRim*pow(max(dot(R,normalize(vec3(-1.,.55,.3))),0.),9.)*1.1
          +uKey*pow(max(dot(R,normalize(vec3(.25,1.,.12))),0.),50.)*.8;
  col+=env*(.22+fres*1.5)*ao;
  col+=uRim*pow(1.-ndv,3.)*.16;
  float dist=length(uCam-vW);
  col=mix(col,uBg,smoothstep(4.5,18.,dist));
  col=mix(uBg,col,uOpacity);
  gl_FragColor=vec4(col,1.);
}`;

const DUST_VERT = /* glsl */`
attribute vec4 aSeed;
uniform float uTime, uPR, uSize;
uniform vec3 uBox;
varying float vA; varying float vS;
void main(){
  vec3 p=position;
  float sp=mix(.06,.3,aSeed.x);
  p.y=uBox.x+mod(p.y-uBox.x-uTime*sp,uBox.y);
  p.x+=sin(uTime*.33+aSeed.y*6.283)*.35;
  p.z+=cos(uTime*.26+aSeed.z*6.283)*.35;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  float dist=-mv.z;
  gl_PointSize=uSize*(.35+aSeed.w*1.3)*uPR*(10./max(dist,.4));
  float yy=(p.y-uBox.x)/uBox.y;
  vA=smoothstep(.25,1.6,dist)*(1.-smoothstep(16.,28.,dist))*smoothstep(0.,.06,yy)*smoothstep(1.,.9,yy);
  vS=aSeed.y;
  gl_Position=projectionMatrix*mv;
}`;
const DUST_FRAG = /* glsl */`
precision mediump float;
uniform float uOpacity;
varying float vA; varying float vS;
void main(){
  float r=length(gl_PointCoord-.5);
  float a=pow(1.-smoothstep(0.,.5,r),1.6)*vA*uOpacity;
  vec3 c=mix(vec3(.78,.47,.28),vec3(.96,.84,.68),vS*.6);
  gl_FragColor=vec4(c*a,a);
}`;
const NIB_FRAG = /* glsl */`
precision mediump float;
uniform float uOpacity;
varying float vA; varying float vS;
void main(){
  vec2 c=gl_PointCoord-.5;
  float an=atan(c.y,c.x);
  float r0=.36+.07*sin(an*3.+vS*20.)+.05*sin(an*5.+vS*9.);
  float l=length(c);
  float mask=smoothstep(r0,r0-.05,l);
  if(mask<.01) discard;
  float lit=clamp(.55-dot(c/max(l,.001),vec2(.55,.75))*.6*(l/r0),0.,1.);
  vec3 col=mix(vec3(.09,.045,.028),vec3(.62,.36,.2),lit*lit);
  gl_FragColor=vec4(col,mask*vA*uOpacity);
}`;

function buildScene() {
  const stage = createStage({ fov: portrait ? 52 : 40, cameraPosition: [0, 3.2, 15], clearColor: 0x120a07, clearAlpha: 0 });
  const { scene, camera, renderer } = stage;
  // shader a schermo intero: risoluzione interna ridotta
  const pr = isMobile ? Math.min(devicePixelRatio || 1, 1) : Math.min(devicePixelRatio || 1, 1.5) * 0.72;
  renderer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight, false);
  const canvas = renderer.domElement;
  canvas.style.visibility = 'hidden';

  // --- superficie di cioccolato ---
  const rip = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -100, 0));
  const U = {
    uTime: { value: 0 }, uFlow: { value: 0 }, uSolid: { value: 0 }, uSwirl: { value: 0 }, uOpacity: { value: 0 },
    uCam: { value: new THREE.Vector3() }, uLight: { value: new THREE.Vector3(0.4, 1, -0.3) },
    uKey: { value: new THREE.Color(1, 0.9, 0.78) }, uRim: { value: new THREE.Color(0.95, 0.56, 0.3) },
    uBg: { value: new THREE.Color(0.0706, 0.039, 0.027) }, uSwirlC: { value: new THREE.Vector2(0, -2) }, uRip: { value: rip },
  };
  const choc = new THREE.Mesh(
    new THREE.PlaneGeometry(64, 64),
    new THREE.ShaderMaterial({ uniforms: U, vertexShader: CHOC_VERT, fragmentShader: CHOC_FRAG, defines: { OCT: isMobile ? 3 : 4 } }),
  );
  choc.rotation.x = -Math.PI / 2;
  choc.position.y = -2;
  choc.visible = false;
  scene.add(choc);

  // --- polvere di cacao e granella che cadono lentamente ---
  function fall(count, size, frag, blending) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3), seed = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 26;
      pos[i * 3 + 1] = -2 + Math.random() * 12;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 30 - 2;
      for (let j = 0; j < 4; j++) seed[i * 4 + j] = Math.random();
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    const u = { uTime: U.uTime, uPR: { value: pr }, uSize: { value: size }, uBox: { value: new THREE.Vector3(-2, 12, 0) }, uOpacity: { value: 1 } };
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: u, vertexShader: DUST_VERT, fragmentShader: frag, transparent: true, depthWrite: false, blending,
    }));
    pts.frustumCulled = false;
    scene.add(pts);
    return pts;
  }
  const dust = fall(isMobile ? 800 : 2400, 3.6, DUST_FRAG, THREE.AdditiveBlending);
  const nibs = fall(isMobile ? 80 : 240, 14, NIB_FRAG, THREE.NormalBlending);
  dust.material.blending = THREE.CustomBlending;
  dust.material.blendSrc = THREE.OneFactor; dust.material.blendDst = THREE.OneFactor;

  // --- regia della camera: keyframe in pixel di scroll ---
  const stO = ScrollTrigger.create({ trigger: '#origine', start: 'top bottom', end: 'bottom bottom' });
  const stM = ScrollTrigger.create({ trigger: '#materia', start: 'top top', end: 'bottom bottom' });
  //            camera x,y,z        target x,y,z        op  sw   so   warm
  const shots = [
    [0, 3.4, 15, 0, 3, 0, 0, 0, 0, 0],
    [0, 3.1, 12.5, 0, 2.8, 0, 0, 0, 0, 0],
    [0, 2.4, 8, 0, 1.2, -1, 0.2, 0, 0, 0.1],
    [0, 1.6, 4.6, 0, -2, -3.4, 1, 0, 0, 0.2],
    [-0.7, 1.05, 3.1, 0.2, -2, -3.4, 1, 0, 0, 0.3],
    [2.4, 2.3, 1.4, 0, -2, -2, 1, 1, 0, 0.85],
    [0.3, 4.3, 1.5, 0, -2, -0.7, 1, 0.3, 1, 0.15],
    [0.1, -0.9, 0.2, 0, -2, -0.6, 1, 0.3, 1, 0.1],
  ];
  if (portrait) shots.forEach((s) => { s[2] += 1.2; });
  let keys = [];
  function computeKeys() {
    const vh = innerHeight, L = stM.end - stM.start;
    keys = [stO.start, stO.start + vh, stO.end, stM.start, stM.start + L * 0.2, stM.start + L * 0.47, stM.start + L * 0.76, stM.end];
  }
  computeKeys();
  ScrollTrigger.addEventListener('refresh', computeKeys);
  const cur = shots[0].slice();
  function target(y) {
    if (RM) return shots[6].map((v, i) => (i === 8 ? 0.6 : v));
    if (y <= keys[0]) return shots[0];
    for (let i = 0; i < keys.length - 1; i++) {
      if (y <= keys[i + 1]) {
        const t = smooth(clamp((y - keys[i]) / Math.max(1, keys[i + 1] - keys[i]), 0, 1));
        return shots[i].map((v, j) => lerp(v, shots[i + 1][j], t));
      }
    }
    return shots[shots.length - 1];
  }
  const look = new THREE.Vector3();
  const warm = new THREE.Color(1, 0.9, 0.78), hot = new THREE.Color(1, 0.66, 0.4), cool = new THREE.Color(0.98, 0.93, 0.86);

  // --- increspature al puntatore ---
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 2);
  const hit = new THREE.Vector3();
  const ndc = new THREE.Vector2();
  let ripI = 0, lastRip = { x: 0, z: 0, t: -10 }, active = false, lastUser = -10;
  function addRipple(x, z, s) {
    rip[ripI].set(x, z, U.uTime.value, s);
    ripI = (ripI + 1) % rip.length;
  }
  function pointerRipple(cx, cy, force) {
    if (!active || U.uOpacity.value < 0.5 || RM) return;
    ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    const t = U.uTime.value;
    const dd = Math.hypot(hit.x - lastRip.x, hit.z - lastRip.z);
    if (!force && (t - lastRip.t < 0.09 || dd < 0.18)) return;
    addRipple(hit.x, hit.z, force ? 1.3 : clamp(0.45 + dd * 0.5, 0.45, 1));
    lastRip = { x: hit.x, z: hit.z, t };
    lastUser = t;
  }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') pointerRipple(e.clientX, e.clientY, false); }, { passive: true });
  addEventListener('pointerdown', (e) => pointerRipple(e.clientX, e.clientY, true), { passive: true });
  addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) pointerRipple(t.clientX, t.clientY, false); }, { passive: true });

  // accesa solo tra Origine e Materia
  ScrollTrigger.create({
    trigger: '#origine', start: 'top bottom', endTrigger: '#materia', end: 'bottom top',
    onToggle: (s) => { active = s.isActive; stage.setActive(active); canvas.style.visibility = active ? 'visible' : 'hidden'; },
  });

  let autoT = 0;
  stage.onFrame((t, dt, p) => {
    if (!active) return;
    if (!RM) { U.uTime.value += dt; }
    const s = target(scrollY);
    const k = RM ? 1 : 0.12;
    for (let i = 0; i < cur.length; i++) cur[i] += (s[i] - cur[i]) * k;
    const [cx, cy, cz, lx, ly, lz, op, sw, so, wm] = cur;
    camera.position.set(cx + p.sx * 0.45, cy + p.sy * 0.25, cz);
    look.set(lx + p.sx * 0.15, ly, lz);
    camera.lookAt(look);
    U.uCam.value.copy(camera.position);
    U.uOpacity.value = op;
    U.uSwirl.value = sw;
    U.uSolid.value = so;
    choc.visible = op > 0.01;
    if (!RM) U.uFlow.value += dt * (1 - so * 0.92) * (1 + sw * 1.4);
    // luce dinamica: ruota con lo scroll e col puntatore, scalda nel vortice, si raffredda in tempera
    const a = -0.6 + sw * 1.6 + so * 0.5 + p.sx * 0.5;
    U.uLight.value.set(Math.sin(a) * 0.8, 0.95 + p.sy * 0.2, Math.cos(a) * 0.5 - 0.4);
    U.uKey.value.copy(warm).lerp(hot, wm).lerp(cool, so * 0.6);
    // polvere: si dirada quando la materia si solidifica
    dust.material.uniforms.uOpacity.value = 1 - so * 0.55;
    nibs.material.uniforms.uOpacity.value = 1 - so * 0.7;
    // gocce automatiche se nessuno tocca la superficie
    if (!RM && op > 0.9 && so < 0.6) {
      autoT -= dt;
      if (autoT <= 0 && U.uTime.value - lastUser > 2.5) {
        autoT = 1.3 + Math.random();
        addRipple(look.x + (Math.random() - 0.5) * 3, look.z + (Math.random() - 0.3) * 2.5, 0.9);
      }
    }
  });
}

if (webglAvailable()) buildScene(); else noWebGLFallback();

/* ------------------------------------------------------------------ */
/* LOADER con progress reale (0 → 72) e ingresso della hero            */
/* ------------------------------------------------------------------ */
function heroIntro() {
  if (RM) return;
  const chars = $$('.hero__line').flatMap((el) => splitText(el, 'chars'));
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.fromTo('.hero__veil', { opacity: 1 }, { opacity: 0, duration: 1.4, ease: 'power2.out' }, 0)
    .from('.hero__video', { scale: 1.22, duration: 2.6 }, 0)
    .from(chars, { yPercent: 118, rotate: 7, duration: 1.3, stagger: 0.035 }, 0.2)
    .from('.phase[data-phase="0"] .kicker, .phase[data-phase="0"] .phase__text', { y: 24, opacity: 0, duration: 1.1, stagger: 0.12 }, 0.5)
    .from('.nav > *', { y: -24, opacity: 0, duration: 1, stagger: 0.08 }, 0.35)
    .from('.hero__rail', { opacity: 0, duration: 1 }, 0.9)
    .from('.hero__hint', { opacity: 0, y: 12, duration: 1 }, 1.1);
}

function bootSite(promises) {
  const loader = $('.loader');
  const num = $('.loader__num');
  const liquid = $('.loader__liquid');
  const bar = $('.loader__bar i');
  const st = { v: 0 };
  const show = () => {
    num.textContent = String(Math.round(st.v)).padStart(2, '0');
    liquid.style.transform = `translateY(${(4 + (1 - st.v / 72) * 96).toFixed(2)}px)`;
  };
  show();
  const all = [document.fonts ? document.fonts.ready : Promise.resolve(), ...promises];
  let done = 0;
  all.forEach((p) => Promise.resolve(p).finally(() => {
    done++;
    bar.style.transform = `scaleX(${done / all.length})`;
    gsap.to(st, { v: (72 * done) / all.length, duration: 0.6, ease: 'power2.out', onUpdate: show, overwrite: true });
  }));
  const timeout = new Promise((r) => setTimeout(r, 7000));
  Promise.race([Promise.allSettled(all), timeout]).then(() => {
    gsap.to(st, { v: 72, duration: 0.3, onUpdate: show, overwrite: true });
    html.classList.add('is-ready');
    ScrollTrigger.refresh();
    if (RM) {
      gsap.to(loader, { autoAlpha: 0, duration: 0.3, delay: 0.2, onComplete: () => loader.remove() });
      return;
    }
    gsap.to(loader, { yPercent: -135, duration: 1.15, delay: 0.4, ease: 'expo.inOut', onComplete: () => loader.remove() });
    gsap.delayedCall(0.85, heroIntro);
  });
}
const firstFrame = RM ? Promise.resolve() : mediaReady(video);
const heroImg = new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = RM ? 'img/hero-end.webp' : (portrait ? 'media/hero-mobile-poster.jpg' : 'media/hero-poster.jpg'); });
bootSite([firstFrame, heroImg]);
addEventListener('load', () => ScrollTrigger.refresh());
