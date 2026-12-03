// NOIR 27 — The Birth of a Scent
// Regia: hero video in scrub (goccia → flacone) · nel buio (paragraph highlight) · la goccia in Three.js
// (morph target → flacone) · le note (spotlight, colore per nota) · il flacone ruotabile · finale a riflesso.
import {
  gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll, createStage,
  noWebGLFallback, autoReveal,
} from './_shared/engine/core.js';
import { preload, soundtrack, soundButton, enterGate, exitLoader, upgradeVideo, env } from './_shared/engine/experience.js';

const html = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const RM = reducedMotion;
if (RM) html.classList.add('rm');
ScrollTrigger.config({ ignoreMobileResize: true });

/* ------------------------------------------------------------------ */
/* split: lettere dentro parole mascherate (009 sentence reveal)       */
/* ------------------------------------------------------------------ */
function splitLetters(el) {
  const text = el.textContent.trim();
  el.setAttribute('aria-label', text);
  el.textContent = '';
  const letters = [];
  text.split(/\s+/).forEach((word, wi, arr) => {
    const w = document.createElement('span');
    w.className = 'lw';
    w.setAttribute('aria-hidden', 'true');
    [...word].forEach((ch) => {
      const l = document.createElement('span');
      l.className = 'l';
      l.textContent = ch;
      w.appendChild(l);
      letters.push(l);
    });
    el.appendChild(w);
    if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return letters;
}
const L = new Map();
$$('[data-letters]').forEach((el) => L.set(el, splitLetters(el)));
const letters = (sel, root = document) => $$(sel, root).flatMap((el) => L.get(el) || []);

// 006 paragraph highlight: parole avvolte
$$('.para').forEach((p) => {
  const words = p.textContent.trim().split(/\s+/);
  p.setAttribute('aria-label', p.textContent.trim());
  p.innerHTML = words.map((w) => `<span class="word" aria-hidden="true"><span>${w}</span></span>`).join(' ');
});

/* ------------------------------------------------------------------ */
/* loader: la goccia si riempie d'ambra con i byte reali del video      */
/* ------------------------------------------------------------------ */
const video = $('.hero__video');
const portrait = window.innerWidth / window.innerHeight < 1;
const VSRC = portrait ? 'media/hero-mobile.mp4' : 'media/hero.mp4';
const VHD = portrait ? 'media/hd/hero-mobile.mp4' : 'media/hd/hero.mp4';
const POSTER_HD = portrait ? 'media/hd/hero-mobile-poster.jpg' : 'media/hd/hero-poster.jpg';
video.poster = POSTER_HD;
const loader = $('.loader');
const loaderNum = $('.loader__num');
const level = $('.loader__level');
const lineFill = $$('.loader__line i');
const ldInner = $('.loader__inner');
function measureLoader() {
  if (!loader.isConnected) return;
  // misure senza trasformazioni: la punta della goccia sta 26 px sotto l'occhiello
  const k = $('.loader__kicker').getBoundingClientRect(), r = ldInner.getBoundingClientRect();
  loader.style.setProperty('--la', `${Math.max(0, k.bottom + 28).toFixed(0)}px`);
  loader.style.setProperty('--lb', `${(r.bottom + 26).toFixed(0)}px`);
}
measureLoader();
window.addEventListener('resize', measureLoader);
if (document.fonts) document.fonts.ready.then(measureLoader);
const noteLis = $$('.loader__notes li');
const music = soundtrack('media/music.mp3', { volume: 0.45, key: 'noir27-sound' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shown = { v: 0 };
let lastPct = -1, lastNoteL = -1;
function paintProgress() {
  const v = shown.v;
  const pct = Math.round(v * 100);
  if (pct !== lastPct) { lastPct = pct; loaderNum.textContent = pct; }
  level.setAttribute('transform', `translate(0 ${(128 - v * 122).toFixed(2)})`); // livello d'ambra nella goccia
  lineFill.forEach((l) => { l.style.transform = `scaleY(${v.toFixed(4)})`; });
  const n = v < 0.34 ? 0 : v < 0.67 ? 1 : 2; // le tre famiglie di note si accendono in sequenza
  if (n !== lastNoteL) { lastNoteL = n; noteLis.forEach((li, i) => li.classList.toggle('is-on', i === n)); }
}
function setLoad(p) {
  gsap.to(shown, { v: p, duration: RM ? 0.01 : 0.6, ease: 'power2.out', overwrite: true, onUpdate: paintProgress });
}
paintProgress();
if (!RM) {
  // micro-animazione di marca: N°27 sale lettera per lettera, la goccia si condensa dal buio
  gsap.from('.loader__mark span', { yPercent: 115, duration: 1.2, ease: 'expo.out', stagger: 0.08, delay: 0.15 });
  gsap.from('.loader__drop', { scale: 0.5, autoAlpha: 0, transformOrigin: '50% 70%', duration: 1.4, ease: 'expo.out' });
  gsap.from('.loader__kicker', { letterSpacing: '.9em', autoAlpha: 0, duration: 1.6, ease: 'expo.out', delay: 0.2 });
  gsap.from('.loader__pct, .loader__notes', { autoAlpha: 0, y: 12, duration: 1, stagger: 0.12, delay: 0.5, ease: 'power3.out' });
}
// video come blob in memoria: seek istantanei avanti e indietro, anche senza richieste Range
const ready = (async () => {
  const assets = RM ? [{ url: 'media/hd/hero-end.jpg' }] : [{ url: VSRC, weight: 6 }, { url: POSTER_HD, weight: 1 }];
  const minShow = RM || env.automated ? 0 : 1600;
  const res = await Promise.race([
    Promise.all([preload(assets, { onProgress: setLoad }), wait(minShow)]).then(([r]) => r),
    wait(12000).then(() => null), // timeout di sicurezza: oltre ~12 s si entra comunque
  ]);
  if (RM) return;
  video.src = (res && res.urls.get(VSRC)) || VSRC;
  video.load();
  await new Promise((r) => {
    if (video.readyState >= 2) return r();
    video.addEventListener('loadeddata', r, { once: true });
    video.addEventListener('error', r, { once: true });
    setTimeout(r, 4000);
  });
  video.pause();
})();

/* ------------------------------------------------------------------ */
/* smooth scroll, stage 3D                                             */
/* ------------------------------------------------------------------ */
const lenis = smoothScroll();
const hasGL = webglAvailable();
let stage = null;
let world = null;
const canvas = $('#gl');
canvas.style.visibility = 'hidden';
if (hasGL) {
  try {
    stage = createStage({ fov: 35, cameraPosition: [0, 0, 10], exposure: 1.1, clearColor: 0x050505, clearAlpha: 1 });
  } catch (e) {
    stage = null;
  }
}
if (!stage) noWebGLFallback();

const sceneReady = stage ? import('./scene.js').then((m) => { world = m.buildScene(stage); }) : Promise.resolve();

/* ------------------------------------------------------------------ */
/* misure cache (aggiornate a ogni refresh di ScrollTrigger)           */
/* ------------------------------------------------------------------ */
const S = {
  hero: $('#hero'), buio: $('#buio'), goccia: $('#goccia'), note: $('#note'), flacone: $('#flacone'), finale: $('#finale'),
};
const T = {};
const slotGoccia = $('.goccia__slot');
const slotFlacone = $('.viewer__slot');
const viewerStage = $('.viewer__stage');
const docRect = (el) => { const r = el.getBoundingClientRect(); return { top: r.top + window.scrollY, left: r.left, w: r.width, h: r.height }; };
function measure() {
  Object.entries(S).forEach(([k, el]) => { T[k] = docRect(el).top; });
  T.slotF = docRect(slotFlacone);
  T.slotG = RM ? docRect(slotGoccia) : null;
  T.stageV = docRect(viewerStage);
  const d = 2 * 0.75 * Math.hypot(window.innerWidth, window.innerHeight) / Math.SQRT2;
  html.style.setProperty('--iris-d', `${d}px`);
}
ScrollTrigger.addEventListener('refresh', measure);
measure();

/* ------------------------------------------------------------------ */
/* pin (in ordine di pagina) e timeline in scrub                        */
/* ------------------------------------------------------------------ */
let heroST = null;
const HERO_VIDEO_SPAN = 0.86; // la parte finale del pin è la chiusura a iride
const state = { heroP: 0, vTarget: 0, noteN: 0, spotAuto: { x: 0.62, y: 0.26 } };

function pin(section, pinEl) {
  return ScrollTrigger.create({ trigger: section, start: 'top top', end: 'bottom bottom', pin: pinEl, pinSpacing: false, anticipatePin: 1 });
}

if (!RM) {
  heroST = pin(S.hero, $('.hero__pin'));
  pin(S.buio, $('.buio__pin'));
  pin(S.goccia, $('.goccia__pin'));
  pin(S.note, $('.note__pin'));
}

// stati iniziali (prima che il loader sparisca)
const wmLetters = letters('.wordmark [data-letters]');
if (!RM) {
  gsap.set(wmLetters, { yPercent: 135 });
  gsap.set(['.hero__payoff', '.hero__sub'], { autoAlpha: 0, y: 14 });
  gsap.set('.hero__cue', { autoAlpha: 0 });
}

/* --- HERO: video scrub + testi per fase + iride --- */
const meterPhase = $('.hero__phase');
const meterTime = $('.hero__time');
const meterTrack = $('.hero__track i');
const ROMAN = ['I', 'II', 'III', 'IV'];
let lastPhase = -1, lastTime = -1;
function heroTimeline() {
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: S.hero, start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate(self) {
        state.heroP = self.progress;
        const vp = clamp(self.progress / HERO_VIDEO_SPAN);
        const dur = video.duration || 12.25;
        state.vTarget = vp * (dur - 0.05);
        const ph = vp < 0.17 ? 0 : vp < 0.42 ? 1 : vp < 0.75 ? 2 : 3;
        if (ph !== lastPhase) { meterPhase.textContent = `${ROMAN[ph]} / IV`; lastPhase = ph; }
        const tt = Math.round(state.vTarget * 10);
        if (tt !== lastTime) { meterTime.textContent = `${String((tt / 10).toFixed(1)).padStart(4, '0').replace('.', ',')} s`; lastTime = tt; }
        meterTrack.style.transform = `scaleX(${vp})`;
      },
    },
  });
  const V = (p) => p * HERO_VIDEO_SPAN; // progresso video → progresso del pin
  // camera: lieve spinta del video e polvere d'oro che sale (parallax a scroll)
  tl.fromTo('.hero__media', { scale: 1 }, { scale: 1.07, duration: 1 }, 0);
  tl.fromTo('.hero__specks', { yPercent: 0 }, { yPercent: -22, duration: 1 }, 0);
  tl.to('.hero__cue', { autoAlpha: 0, duration: 0.02 }, 0.004);
  tl.fromTo('.hero__meter', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.03 }, 0.015);
  // fase 0 → il wordmark si apre attorno alla goccia
  tl.to('.wordmark__a', { xPercent: -30, autoAlpha: 0, ease: 'power2.in', duration: V(0.1) }, V(0.015));
  tl.to('.wordmark__b', { xPercent: 30, autoAlpha: 0, ease: 'power2.in', duration: V(0.1) }, V(0.015));
  tl.to(['.hero__payoff', '.hero__sub'], { autoAlpha: 0, y: -16, ease: 'power2.in', duration: V(0.07) }, V(0.02));
  // fasi 1-3: frasi che salgono lettera per lettera (009)
  const phaseIn = (sel, at, len = 0.07) => {
    const ls = letters(`${sel} [data-letters]`);
    tl.fromTo(ls, { yPercent: 135 }, { yPercent: 0, ease: 'power3.out', duration: V(len) * 0.7, stagger: { amount: V(len) * 0.3 } }, V(at));
    tl.fromTo(`${sel} .phase__text, ${sel} .phase__num`, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, ease: 'power2.out', duration: V(len) }, V(at + 0.02));
  };
  const phaseOut = (sel, at, len = 0.05) => {
    const ls = letters(`${sel} [data-letters]`);
    tl.fromTo(ls, { yPercent: 0 }, { yPercent: -135, ease: 'power2.in', duration: V(len) * 0.7, stagger: { amount: V(len) * 0.3 }, immediateRender: false }, V(at));
    tl.fromTo(`${sel} .phase__text, ${sel} .phase__num`, { autoAlpha: 1 }, { autoAlpha: 0, ease: 'power2.in', duration: V(len), immediateRender: false }, V(at));
  };
  gsap.set(letters('.phase--1 [data-letters], .phase--2 [data-letters], .phase--3 [data-letters]'), { yPercent: 135 });
  gsap.set('.phase--1 .phase__text, .phase--1 .phase__num, .phase--2 .phase__text, .phase--2 .phase__num, .phase--3 .phase__text', { autoAlpha: 0 });
  $$('.phase').forEach((p) => p.classList.add('is-on'));
  phaseIn('.phase--1', 0.17);
  phaseOut('.phase--1', 0.36);
  phaseIn('.phase--2', 0.43);
  phaseOut('.phase--2', 0.68);
  phaseIn('.phase--3', 0.76, 0.08);
  // chiusura a iride verso il buio
  const irisAt = HERO_VIDEO_SPAN;
  tl.to(letters('.phase--3 [data-letters]'), { yPercent: -135, ease: 'power2.in', duration: 0.04, stagger: { amount: 0.02 } }, irisAt - 0.02);
  tl.to('.phase--3 .phase__text, .hero__meter', { autoAlpha: 0, duration: 0.04 }, irisAt - 0.02);
  tl.fromTo('.hero__iris', { clipPath: 'circle(75% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)', ease: 'power2.in', duration: 1 - irisAt }, irisAt);
  tl.fromTo('.iris-ring', { scale: 1, autoAlpha: 0 }, { scale: 0, ease: 'power2.in', duration: 1 - irisAt }, irisAt);
  tl.to('.iris-ring', { autoAlpha: 1, duration: 0.015 }, irisAt);
  tl.to('.iris-ring', { autoAlpha: 0, duration: 0.02 }, 0.98);
  tl.to('.axis', { scaleY: 0.25, autoAlpha: 0, duration: 1 - irisAt }, irisAt);
}

/* --- NEL BUIO: paragraph highlight (006) --- */
function buioTimeline() {
  const paras = $$('.para');
  paras.slice(1).forEach((p) => gsap.set($$('.word > span', p), { yPercent: 105 }));
  const tl = gsap.timeline({ scrollTrigger: { trigger: S.buio, start: 'top top', end: 'bottom bottom', scrub: true } });
  // le frasi occupano lo stesso spazio: la successiva entra solo quando l'ultima parola della precedente
  // è uscita dalla maschera, altrimenti le parole delle due frasi si sovrappongono a metà scroll
  tl.to({}, { duration: 0.15 });
  paras.forEach((p, i) => {
    if (!paras[i + 1]) return;
    const out = $$('.word > span', p), inn = $$('.word > span', paras[i + 1]);
    tl.to(out, { yPercent: -105, stagger: { amount: 0.2 }, duration: 0.3, ease: 'power3.in' });
    tl.fromTo(inn, { yPercent: 105 }, { yPercent: 0, stagger: { amount: 0.3 }, duration: 0.4, ease: 'power3.out' }, '>');
    tl.to({}, { duration: 0.25 });
  });
}

/* --- LA GOCCIA: nomi delle fasi + indicatore goccia → flacone --- */
function gocciaTimeline() {
  // il trigger copre anche l'ingresso (primo quarto): la goccia nasce mentre la sezione sale
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: S.goccia, start: 'top bottom', end: 'bottom bottom', scrub: true } });
  const G = (g) => 0.25 + 0.75 * g;
  const stages = $$('.stage');
  stages.forEach((s) => s.classList.add('is-on'));
  const win = [[-0.12, 0.22], [0.27, 0.47], [0.52, 0.69], [0.74, 0.88]];
  stages.forEach((s, i) => {
    const ls = L.get($('.stage__name', s));
    const small = $$('.stage__num, .stage__text', s);
    gsap.set(ls, { yPercent: 135 });
    gsap.set(small, { autoAlpha: 0 });
    const [a, b] = win[i];
    tl.fromTo(ls, { yPercent: 135 }, { yPercent: 0, ease: 'power3.out', duration: 0.04, stagger: { amount: 0.025 } }, G(a));
    tl.fromTo(small, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.05 }, G(a) + 0.015);
    tl.fromTo(ls, { yPercent: 0 }, { yPercent: -135, ease: 'power2.in', duration: 0.035, stagger: { amount: 0.02 }, immediateRender: false }, G(b));
    tl.fromTo(small, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.035, immediateRender: false }, G(b));
  });
  tl.fromTo('.goccia__gauge b', { scaleX: 0 }, { scaleX: 1, duration: 0.75 * (0.84 - 0.12) }, G(0.12));
  tl.to('.goccia .kicker, .goccia__gauge, .goccia__hint', { autoAlpha: 0, duration: 0.04 }, G(0.88));
  tl.set({}, {}, 1);
}

/* --- LE NOTE: nomi, colore per nota, spotlight guidato dallo scroll --- */
const NOTE_SPOTS = [{ x: 0.64, y: 0.24 }, { x: 0.3, y: 0.3 }, { x: 0.6, y: 0.7 }];
const steps = $$('.note__steps li');
let lastNote = -1;
function noteTimeline() {
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: S.note, start: 'top bottom', end: 'bottom bottom', scrub: true,
      onUpdate(self) {
        const n = clamp((self.progress - 0.25) / 0.75);
        state.noteN = n;
        const idx = n < 0.34 ? 0 : n < 0.67 ? 1 : 2;
        // spotlight che viaggia tra le materie della nota (variante touch di 044)
        const f = n * 3 - 0.5;
        const i0 = clamp(Math.floor(f), 0, 2), i1 = clamp(i0 + 1, 0, 2), k = sstep(0, 1, f - i0);
        state.spotAuto.x = NOTE_SPOTS[i0].x + (NOTE_SPOTS[i1].x - NOTE_SPOTS[i0].x) * k;
        state.spotAuto.y = NOTE_SPOTS[i0].y + (NOTE_SPOTS[i1].y - NOTE_SPOTS[i0].y) * k;
        if (idx !== lastNote) { steps.forEach((s, i) => s.classList.toggle('is-on', i === idx)); lastNote = idx; }
      },
    },
  });
  const N = (n) => 0.25 + 0.75 * n;
  const names = $$('.note__name');
  const details = $$('.note__detail');
  names.forEach((n) => n.classList.add('is-on'));
  details.forEach((d) => d.classList.add('is-on'));
  names.forEach((n) => { L.set(n, splitLetters(n)); });
  names.forEach((n) => gsap.set(L.get(n), { yPercent: 135 }));
  gsap.set(details, { autoAlpha: 0 });
  tl.fromTo('.spot', { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out', duration: 0.1 }, 0.16);
  tl.fromTo('.spot img', { scale: 1.18 }, { scale: 1, ease: 'power2.out', duration: 0.14 }, 0.16);
  const win = [[-0.1, 0.3], [0.35, 0.63], [0.68, 1.2]];
  names.forEach((n, i) => {
    const [a, b] = win[i];
    tl.fromTo(L.get(n), { yPercent: 135 }, { yPercent: 0, ease: 'power3.out', duration: 0.045, stagger: { amount: 0.025 } }, N(a));
    tl.fromTo(details[i], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.05 }, N(a) + 0.02);
    if (b < 1) {
      tl.fromTo(L.get(n), { yPercent: 0 }, { yPercent: -135, ease: 'power2.in', duration: 0.035, stagger: { amount: 0.02 }, immediateRender: false }, N(b));
      tl.fromTo(details[i], { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.035, immediateRender: false }, N(b));
    }
  });
  // colore pieno per nota
  tl.to('.w-testa', { opacity: 0, duration: 0.08 }, N(0.3));
  tl.fromTo('.w-cuore', { opacity: 0 }, { opacity: 1, duration: 0.08 }, N(0.3));
  tl.to('.w-cuore', { opacity: 0, duration: 0.08 }, N(0.63));
  tl.fromTo('.w-fondo', { opacity: 0 }, { opacity: 1, duration: 0.08 }, N(0.63));
  tl.set({}, {}, 1);
}

/* --- FINALE: riflesso che si apre dalla linea d'orizzonte --- */
function finaleTimeline() {
  const tl = gsap.timeline({ scrollTrigger: { trigger: S.finale, start: 'top 92%', end: 'top 8%', scrub: true } });
  tl.fromTo('.finale__horizon', { scaleX: 0, autoAlpha: 1 }, { scaleX: 1, ease: 'power2.out', duration: 0.35 }, 0);
  tl.fromTo('.finale__media', { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut', duration: 0.65 }, 0.3);
  tl.fromTo('.finale__media img', { scale: 1.16 }, { scale: 1, ease: 'power2.out', duration: 0.7 }, 0.3);
  tl.to('.finale__horizon', { autoAlpha: 0, duration: 0.2 }, 0.8);
}

if (!RM) {
  heroTimeline();
  buioTimeline();
  gocciaTimeline();
  noteTimeline();
  finaleTimeline();
  // 048: la figura del tappo ruota leggermente con lo scroll
  gsap.fromTo('.mirror__fig', { rotationY: -8 }, { rotationY: 8, ease: 'none', transformPerspective: 1000, scrollTrigger: { trigger: '.mirror', start: 'top bottom', end: 'bottom top', scrub: true } });
  $('.mirror__fig img').setAttribute('data-parallax', '5');
  autoReveal();
} else {
  // movimento ridotto: tutto visibile, nessuno scrub
  ScrollTrigger.create({ trigger: S.note, start: 'top center', end: 'bottom center' });
  $$('.stage, .phase, .note__name, .note__detail').forEach((e) => e.classList.add('is-on'));
}

/* ------------------------------------------------------------------ */
/* animazioni v2: ingressi sezione per sezione                          */
/* ------------------------------------------------------------------ */
if (!RM) {
  // occhielli: le lettere spaziate si stringono e si accendono come una nota che arriva
  $$('main section:not(#hero) .kicker').forEach((k) => {
    gsap.fromTo(k, { letterSpacing: '.8em', autoAlpha: 0 }, { letterSpacing: '.32em', autoAlpha: 1, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: k.closest('section'), start: 'top 70%', toggleActions: 'play none none reverse' } });
  });
  // il flacone: le schede tecniche entrano dai lati verso l'asse centrale
  gsap.from('.specs--l > div', { x: -40, autoAlpha: 0, duration: 1.2, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.viewer', start: 'top 72%', toggleActions: 'play none none reverse' } });
  gsap.from('.specs--r > div', { x: 40, autoAlpha: 0, duration: 1.2, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.viewer', start: 'top 72%', toggleActions: 'play none none reverse' } });
  // i punti d'oro sbocciano con una classe: posizione e opacità dei .hot le scrive il render 3D a ogni frame
  ScrollTrigger.create({ trigger: '.viewer', start: 'top 55%', end: 'bottom top', toggleClass: { targets: '.hotspots', className: 'is-in' } });
  gsap.from('.flacone__note, .viewer__hint', { autoAlpha: 0, y: 10, duration: 1, scrollTrigger: { trigger: '.flacone__note', start: 'top 92%' } });
  // il riflesso: filetto d'oro che si traccia sopra il testo
  gsap.from('.mirror__copy .micro', { autoAlpha: 0, x: -20, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.mirror', start: 'top 70%', toggleActions: 'play none none reverse' } });
  // finale: CTA in cascata dopo il titolo
  gsap.from('.finale__ctas > *', { y: 24, autoAlpha: 0, duration: 1.1, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.finale__copy', start: 'top 75%', toggleActions: 'play none none reverse' } });
  gsap.from('.concept-note', { autoAlpha: 0, duration: 1.2, scrollTrigger: { trigger: '.concept-note', start: 'top 98%' } });
}

/* ------------------------------------------------------------------ */
/* video hero: un solo seek per frame, mai durante un seek, solo in hero */
/* ------------------------------------------------------------------ */
if (!RM) {
  let vSmooth = 0;
  gsap.ticker.add(() => {
    const inHero = window.scrollY <= T.buio + 10;
    if (!inHero) return;
    vSmooth += (state.vTarget - vSmooth) * 0.35;
    if (video.seeking || video.readyState < 2 || !video.duration) return;
    if (Math.abs(video.currentTime - vSmooth) > 1 / 48) video.currentTime = vSmooth;
  });
}

/* ------------------------------------------------------------------ */
/* parallax multilivello col puntatore (video · polvere d'oro · testo) */
/* ------------------------------------------------------------------ */
if (finePointer && !RM) {
  const layers = $$('[data-depth]').map((el) => ({
    d: parseFloat(el.dataset.depth),
    x: gsap.quickTo(el, 'x', { duration: 1.1, ease: 'power3' }),
    y: gsap.quickTo(el, 'y', { duration: 1.1, ease: 'power3' }),
  }));
  window.addEventListener('pointermove', (e) => {
    const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
    layers.forEach((l) => { l.x(-nx * l.d * 2); l.y(-ny * l.d * 2); });
  }, { passive: true });
}

/* ------------------------------------------------------------------ */
/* spotlight 044 (puntatore) + variante a scroll                       */
/* ------------------------------------------------------------------ */
const spot = $('.spot');
const ring = $('.spot__ring');
const spotPos = { x: 0.62, y: 0.26, px: null, py: null, over: false };
if (finePointer) {
  spot.addEventListener('pointerenter', () => { spotPos.over = true; });
  spot.addEventListener('pointerleave', () => { spotPos.over = false; });
  spot.addEventListener('pointermove', (e) => {
    const r = spot.getBoundingClientRect();
    spotPos.px = (e.clientX - r.left) / r.width;
    spotPos.py = (e.clientY - r.top) / r.height;
  }, { passive: true });
}
let spotSize = { w: 1, h: 1 };
const measureSpot = () => { const r = spot.getBoundingClientRect(); spotSize = { w: r.width, h: r.height }; spot.style.setProperty('--r', `${Math.round(r.width * 0.46)}px`); };
ScrollTrigger.addEventListener('refresh', measureSpot);
measureSpot();
function tickSpot() {
  const tx = spotPos.over && spotPos.px !== null ? spotPos.px : state.spotAuto.x;
  const ty = spotPos.over && spotPos.py !== null ? spotPos.py : state.spotAuto.y;
  const dx = tx - spotPos.x, dy = ty - spotPos.y;
  if (Math.abs(dx) < 0.0008 && Math.abs(dy) < 0.0008) return; // fermo: niente repaint della maschera
  spotPos.x += dx * 0.12;
  spotPos.y += dy * 0.12;
  spot.style.setProperty('--x', `${(spotPos.x * 100).toFixed(2)}%`);
  spot.style.setProperty('--y', `${(spotPos.y * 100).toFixed(2)}%`);
  ring.style.transform = `translate(${spotPos.x * spotSize.w}px, ${spotPos.y * spotSize.h}px)`;
}

/* ------------------------------------------------------------------ */
/* flacone: drag/touch con inerzia, 048 a scroll, hotspot              */
/* ------------------------------------------------------------------ */
const rot = { drag: 0, vel: 0, dragging: false, lastX: 0, target: null };
const HOT_TEXT = [
  'Il tappo: due frammenti d’ottone spazzolato, posati come pietre spaccate.',
  'Il vetro: nero fumé a facce irregolari. La luce non cade mai due volte uguale.',
  'L’essenza: ambra profonda. Si rivela soltanto controluce.',
];
const HOT_ANGLE = [0, 0.7, -0.5];
const hots = $$('.hot');
const cap = $('.viewer__cap');
if (stage) {
  viewerStage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.hot')) return;
    rot.dragging = true; rot.lastX = e.clientX; rot.vel = 0; rot.target = null;
    viewerStage.classList.add('is-drag');
    try { viewerStage.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
  });
  viewerStage.addEventListener('pointermove', (e) => {
    if (!rot.dragging) return;
    const dx = e.clientX - rot.lastX;
    rot.lastX = e.clientX;
    rot.drag += dx * 0.011;
    rot.vel = dx * 0.011;
  });
  const end = () => { rot.dragging = false; viewerStage.classList.remove('is-drag'); };
  viewerStage.addEventListener('pointerup', end);
  viewerStage.addEventListener('pointercancel', end);
  viewerStage.addEventListener('lostpointercapture', end);
  // tastiera: frecce per ruotare
  viewerStage.tabIndex = 0;
  viewerStage.setAttribute('role', 'img');
  viewerStage.setAttribute('aria-label', 'Flacone N°27 in 3D: trascina o usa le frecce per ruotarlo');
  viewerStage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { rot.vel = -0.06; e.preventDefault(); }
    if (e.key === 'ArrowRight') { rot.vel = 0.06; e.preventDefault(); }
  });
  hots.forEach((h, i) => h.addEventListener('click', () => {
    hots.forEach((o) => o.classList.toggle('is-on', o === h));
    cap.textContent = HOT_TEXT[i];
    rot.target = HOT_ANGLE[i];
    rot.vel = 0;
  }));
}
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* ------------------------------------------------------------------ */
/* render loop: stato della scena dallo scroll                         */
/* ------------------------------------------------------------------ */
const wash = $('.wash');
let glVisible = false;
const anchors = [];
function setGL(v) {
  if (v === glVisible) return;
  glVisible = v;
  canvas.style.visibility = v ? 'visible' : 'hidden';
  if (stage) stage.setActive(v);
}
let lastWash = -1;
function frame(t, dt, pointer) {
  const vh = window.innerHeight;
  const y = window.scrollY;
  const lb = (y - T.buio) / vh, lg = (y - T.goccia) / vh, ln = (y - T.note) / vh, lf = (y - T.flacone) / vh;
  const g = clamp(lg / 3);

  // wash ambra: lo zoom dentro la goccia porta dentro le note
  if (!RM) {
    const w = sstep(0.9, 0.99, g) * (1 - sstep(-0.45, 0.05, ln));
    const wr = Math.round(w * 100) / 100;
    if (wr !== lastWash) { wash.style.opacity = wr; lastWash = wr; }
  }

  // spotlight solo quando la sezione note è vicina
  if (ln > -1.2 && ln < 4.2) tickSpot();

  if (!world) return;
  const finaleCovers = T.finale - y <= 0;
  const visible = RM ? (y > T.buio - vh * 0.6 && !finaleCovers) : ((state.heroP > 0.84 || y > T.buio - vh) && !finaleCovers);
  setGL(visible);
  if (!visible) return;

  let mode = 'goccia', k = 0, noteMix = 0, slot = null;
  if (RM) {
    mode = 'slot'; k = 1;
    const gr = T.slotG, fr = T.slotF;
    const dg = Math.abs(gr.top + gr.h / 2 - y - vh / 2), df = Math.abs(fr.top + fr.h / 2 - y - vh / 2);
    const r = dg < df ? gr : fr;
    slot = { x: r.left, y: r.top - y, w: r.w, h: r.h };
  } else if (lg < 3.05) {
    mode = 'goccia';
  } else if (ln < 2.95) {
    mode = 'note';
    noteMix = ln < 0 ? 1 * sstep(-0.5, 0.05, ln) : 1 + sstep(0.28, 0.4, state.noteN) + sstep(0.61, 0.73, state.noteN);
  } else {
    mode = 'slot';
    k = sstep(2.95, 3.4, ln);
    noteMix = 3;
    const r = T.slotF;
    slot = { x: r.left, y: r.top - y, w: r.w, h: r.h };
  }

  // rotazione del flacone: 048 (scroll) + drag con inerzia + hotspot
  if (!rot.dragging) {
    rot.drag += rot.vel;
    rot.vel *= 0.93;
    if (rot.target !== null) {
      const cur = lf * Math.PI * 0.5 + rot.drag;
      const diff = wrapAngle(rot.target - cur);
      rot.drag += diff * 0.09;
      if (Math.abs(diff) < 0.002) rot.target = null;
    }
  }
  const rotY = (RM ? 0 : lf * Math.PI * 0.5) + rot.drag;

  world.update({
    mode, t: RM ? 2 : t, pointer, g, lb, lg, ln, k, noteMix, slot, rotY,
    reduced: RM, mobile: isMobile,
  });

  // hotspot sopra il flacone 3D
  if (mode === 'slot' && T.stageV) {
    const sTop = T.stageV.top - y;
    if (sTop < vh && sTop + T.stageV.h > 0) {
      world.projectAnchors(anchors);
      const sLeft = viewerStage.getBoundingClientRect().left;
      hots.forEach((h, i) => {
        const a = anchors[i];
        const vis = clamp((a.front + 0.2) * 2.5);
        h.style.transform = `translate(${(a.x - sLeft).toFixed(1)}px, ${(a.y - sTop).toFixed(1)}px)`;
        h.style.opacity = (vis * k).toFixed(2);
        h.style.pointerEvents = vis > 0.4 ? 'auto' : 'none';
      });
    }
  }
}

/* ------------------------------------------------------------------ */
/* navigazione: compare al passaggio                                   */
/* ------------------------------------------------------------------ */
const nav = $('#nav');
let nearTop = false, scrollUp = false;
const syncNav = () => nav.classList.toggle('nav--show', nearTop || scrollUp);
if (finePointer) {
  window.addEventListener('pointermove', (e) => {
    const n = e.clientY < 110;
    if (n !== nearTop) { nearTop = n; syncNav(); }
  }, { passive: true });
}
let lastY = window.scrollY;
window.addEventListener('scroll', () => {
  const yy = window.scrollY;
  if (Math.abs(yy - lastY) > 6) { scrollUp = yy < lastY && yy > 40; lastY = yy; syncNav(); }
}, { passive: true });
$$('.nav__menu a').forEach((a) => {
  const target = $(a.getAttribute('href'));
  if (!target) return;
  ScrollTrigger.create({ trigger: target, start: 'top 55%', end: 'bottom 45%', onToggle: (self) => a.classList.toggle('is-current', self.isActive) });
});

// progresso: sottile linea d'oro
gsap.to('.progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.documentElement, start: 0, end: 'max', scrub: true } });

// menu mobile a iride
const sheet = $('#sheet');
const idxBtn = $('.nav__index');
function openSheet(open) {
  idxBtn.setAttribute('aria-expanded', String(open));
  const r = idxBtn.getBoundingClientRect();
  const at = `at ${Math.round(r.left + r.width / 2)}px ${Math.round(r.top + r.height / 2)}px`;
  if (open) {
    sheet.hidden = false;
    if (lenis) lenis.stop();
    gsap.fromTo(sheet, { clipPath: `circle(0% ${at})` }, { clipPath: `circle(150% ${at})`, duration: RM ? 0.01 : 0.9, ease: 'expo.inOut' });
    gsap.fromTo($$('.sheet__links a'), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.07, delay: RM ? 0 : 0.35, duration: 0.7, ease: 'power3.out' });
    idxBtn.textContent = 'Chiudi';
    setTimeout(() => $('.sheet__links a').focus(), RM ? 0 : 400);
  } else {
    if (lenis) lenis.start();
    gsap.to(sheet, { clipPath: `circle(0% ${at})`, duration: RM ? 0.01 : 0.7, ease: 'expo.inOut', onComplete: () => { sheet.hidden = true; } });
    idxBtn.textContent = 'Indice';
  }
}
idxBtn.addEventListener('click', () => openSheet(idxBtn.getAttribute('aria-expanded') !== 'true'));
$$('.sheet__links a').forEach((a) => a.addEventListener('click', () => openSheet(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { openSheet(false); idxBtn.focus(); } });

/* ------------------------------------------------------------------ */
/* CTA → dialog concept                                                */
/* ------------------------------------------------------------------ */
const dialog = $('#concept');
let opener = null;
$$('[data-cta]').forEach((b) => b.addEventListener('click', () => {
  opener = b;
  if (!sheet.hidden) openSheet(false);
  if (lenis) lenis.stop();
  music.duck(0.35);
  dialog.showModal();
}));
dialog.addEventListener('close', () => { music.unduck(); if (lenis) lenis.start(); if (opener) opener.focus(); });
$('[data-close]', dialog).addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

/* ------------------------------------------------------------------ */
/* microinterazioni: cursore, magnetismo, tilt                         */
/* ------------------------------------------------------------------ */
if (finePointer && !isMobile) {
  html.classList.add('has-cursor');
  const cur = document.createElement('div');
  cur.className = 'cur';
  cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<span class="cur__ring"></span><span class="cur__dot"></span><span class="cur__label">Trascina</span>';
  document.body.appendChild(cur);
  const xTo = gsap.quickTo(cur, 'x', { duration: 0.28, ease: 'power3' });
  const yTo = gsap.quickTo(cur, 'y', { duration: 0.28, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
  $$('a, button, [data-hover]').forEach((el) => {
    const drag = el.dataset.hover === 'drag';
    el.addEventListener('mouseenter', () => cur.classList.add(drag ? 'is-drag' : 'is-hover'));
    el.addEventListener('mouseleave', () => cur.classList.remove('is-drag', 'is-hover'));
  });
  $$('[data-magnetic]').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, .5)' });
    const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, .5)' });
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      mx((e.clientX - r.left - r.width / 2) * 0.28);
      my((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener('mouseleave', () => { mx(0); my(0); });
  });
  const fig = $('.mirror__fig img');
  const tx = gsap.quickTo(fig, 'rotationX', { duration: 0.8, ease: 'power3' });
  const ty = gsap.quickTo(fig, 'x', { duration: 0.8, ease: 'power3' });
  $('.mirror__fig').addEventListener('mousemove', (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    tx(((e.clientY - r.top) / r.height - 0.5) * -8);
    ty(((e.clientX - r.left) / r.width - 0.5) * -18);
  });
  $('.mirror__fig').addEventListener('mouseleave', () => { tx(0); ty(0); });
}

/* ------------------------------------------------------------------ */
/* avvio: caricamento → porta d'ingresso → la goccia cade e apre il buio */
/* ------------------------------------------------------------------ */
if (lenis && !env.automated) lenis.stop();

function heroIntro() {
  // ingresso: l'asse d'oro si traccia, il wordmark sale ai lati della goccia
  const intro = gsap.timeline();
  intro.to('.axis', { scaleY: 1, duration: 1.6, ease: 'expo.inOut' }, 0);
  intro.fromTo('.hero__media', { scale: 1.12 }, { scale: 1, duration: 2.2, ease: 'expo.out' }, 0);
  intro.to(letters('.wordmark__a[data-letters]'), { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: { each: 0.06, from: 'end' } }, 0.25);
  intro.to(letters('.wordmark__b[data-letters]'), { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08 }, 0.4);
  intro.to(['.hero__payoff', '.hero__sub'], { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12 }, 0.8);
  intro.to('.hero__cue', { autoAlpha: 1, duration: 0.8 }, 1.3);
  intro.from('.nav__mark, .nav__right > *', { autoAlpha: 0, y: -12, duration: 0.8, stagger: 0.07, ease: 'power3.out' }, 0.5);
  intro.from('.progress', { autoAlpha: 0, duration: 0.8 }, 0.9);
  return intro;
}

function exitTimeline() {
  const drop = $('.loader__drop').getBoundingClientRect();
  const fall = window.innerHeight / 2 - (drop.top + drop.height * 0.68);
  const tl = gsap.timeline({ paused: true });
  tl.add(() => { loader.style.pointerEvents = 'none'; }, 0)
    .to('.loader__enter > *, .loader__kicker', { autoAlpha: 0, y: -12, duration: 0.35, stagger: 0.04, ease: 'power2.in' }, 0)
    .to('.loader__mark span', { yPercent: -115, duration: 0.45, stagger: 0.05, ease: 'power3.in' }, 0.05)
    // la goccia piena cade lungo l'asse fino al centro del buio
    .to('.loader__drop', { y: fall, scaleX: 0.82, scaleY: 1.22, transformOrigin: '50% 70%', duration: 0.6, ease: 'power3.in' }, 0.2)
    .to('.loader__drop', { scale: 0, autoAlpha: 0, duration: 0.18, ease: 'power2.in' }, 0.8)
    .to('.loader__line--a', { height: '100%', duration: 0.6, ease: 'power3.in' }, 0.2)
    .to('.loader__line i', { boxShadow: '0 0 30px rgba(217,178,111,1)', duration: 0.3 }, 0.75)
    // tocca lo specchio: un'onda d'oro e il buio si apre in due lungo l'asse
    .fromTo('.loader__ring', { scale: 0.2, autoAlpha: 1 }, { scale: 9, autoAlpha: 0, duration: 1.3, ease: 'expo.out' }, 0.8)
    .to('.loader__motes', { autoAlpha: 0, duration: 0.6 }, 0.8)
    .to('.loader__door--l', { xPercent: -100, duration: 1.3, ease: 'expo.inOut' }, 0.9)
    .to('.loader__door--r', { xPercent: 100, duration: 1.3, ease: 'expo.inOut' }, 0.9)
    .to('.loader__line', { autoAlpha: 0, duration: 0.5 }, 1.5)
    .add(heroIntro(), 1.15);
  return tl;
}

async function start() {
  await Promise.all([ready, sceneReady]);
  await new Promise((r) => gsap.to(shown, { v: 1, duration: RM ? 0.01 : 0.5, ease: 'power2.out', overwrite: true, onUpdate: paintProgress, onComplete: r }));
  html.classList.add('is-ready');
  if (stage) stage.onFrame(frame); else gsap.ticker.add(() => frame(0, 0, { sx: 0, sy: 0 }));
  ScrollTrigger.refresh();
  const gate = enterGate({ loader, track: music });
  measureLoader(); // con la porta aperta il blocco di testo cambia altezza
  await gate;
  soundButton(music, { mount: $('.nav__right'), label: 'Musica' });
  $('.nav__right').prepend($('.nav__right .sound-toggle'));
  if (lenis) lenis.start();
  window.scrollTo(0, 0);
  await exitLoader(loader, { timeline: RM ? null : exitTimeline() });
  // HD dopo l'ingresso: 1920 / 1080×1440 all-intra, stessa durata, sostituita senza salti
  if (!RM) upgradeVideo(video, VHD);
}
start();
