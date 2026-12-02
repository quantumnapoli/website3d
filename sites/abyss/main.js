// ABYSS — Born from the Ocean
// Regia: la pagina è una risalita. Hero in video (MAGI-2) dal fondale alla superficie, poi l'immersione in shader
// riporta a −3000 m; da lì si risale nella scena Three.js: abisso, cantiere (scafo a piastre), scheda sonar,
// attraversamento della superficie, mare aperto in orizzontale, orizzonte.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal,
  webglAvailable, noWebGLFallback, reducedMotion, isMobile, splitText,
} from './_shared/engine/core.js';
import { preload, soundtrack, soundButton, enterGate, exitLoader, upgradeVideo } from './_shared/engine/experience.js';
import { createOcean, HULL_Y } from './ocean.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (v, a, b) => clamp((v - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = {
  in: (x) => x * x * x,
  out: (x) => 1 - Math.pow(1 - x, 3),
  io: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  sine: (x) => 0.5 - Math.cos(Math.PI * x) / 2,
};

const html = document.documentElement;
const RM = reducedMotion;
const portrait = window.innerWidth / window.innerHeight < 1;
const finePointer = window.matchMedia('(pointer: fine)').matches && !isMobile;
const hasGL = webglAvailable();
if (RM) html.classList.add('reduced');
if (!hasGL) noWebGLFallback();

const VIDEO_END = 0.86; // quota del pin hero in cui il video finisce; dopo c'è l'immersione

/* =========================================================================
   VIDEO HERO: sorgente scelta all'avvio (verticale → ritaglio 3:4). Il file leggero arriva dal preload
   come URL blob (tutto in memoria: scrub fluido da subito); dopo l'ingresso si passa alla versione HD.
   ========================================================================= */
const video = $('.hero-video');
const heroMedia = $('.hero-media');
const VIDEO_SRC = portrait ? 'media/hero-mobile.mp4' : 'media/hero.mp4';
const VIDEO_HD = portrait ? 'media/hd/hero-mobile.mp4' : 'media/hd/hero.mp4';
const POSTER = portrait ? 'media/hd/hero-mobile-poster.jpg' : 'media/hd/hero-poster.jpg';
if (!RM) video.poster = POSTER;

/* musica: parte solo dopo il gesto sulla porta d'ingresso */
const music = soundtrack('media/music.mp3', { volume: 0.45, key: 'abyss-sound' });

/* =========================================================================
   LOADER v2: la discesa. Avanzamento reale in byte (preload), quota da 0 a −3000 m, wordmark che si compone.
   ========================================================================= */
const loader = $('.loader');
const LD = {
  num: $('.loader__depth-num'), pct: $('.loader__pct'), phase: $('.loader__phase'),
  letters: $$('.loader__brand span'), log: $('.loader__log'),
  rows: Object.fromEntries($$('.loader__log li').map((li) => [li.dataset.log, li])),
};
if (!RM) {
  // neve marina che sale nel loader (solo transform/opacity, animazione CSS)
  let h = '';
  for (let i = 0; i < 28; i++) {
    h += `<i style="left:${(Math.random() * 100).toFixed(1)}%;--s:${(1.4 + Math.random() * 2.8).toFixed(1)}px;--d:${(7 + Math.random() * 9).toFixed(1)}s;--dl:${(-Math.random() * 14).toFixed(1)}s;--dx:${Math.round((Math.random() - 0.5) * 70)}px"></i>`;
  }
  $('.loader__snow').innerHTML = h;
}
const PHASES = [[0, 'Immersione'], [0.3, 'Pressurizzazione'], [0.65, 'Fondale in vista'], [1, 'Fondale raggiunto']];
const shown = { v: 0 };
let lettersOn = 0;
function renderLoader() {
  const v = shown.v;
  loader.style.setProperty('--p', v.toFixed(4));
  loader.dataset.progress = String(Math.round(v * 100));
  const d = Math.round(3000 * ease.sine(v));
  LD.num.textContent = d === 0 ? '0' : '−' + d;
  LD.pct.textContent = String(Math.round(v * 100)).padStart(3, '0');
  let ph = PHASES[0][1];
  PHASES.forEach(([t, txt]) => { if (v >= t) ph = txt; });
  if (LD.phase.textContent !== ph) LD.phase.textContent = ph;
  // il wordmark si compone: una lettera ogni quinto di discesa
  const want = Math.min(LD.letters.length, Math.floor(v * (LD.letters.length + 0.6)));
  while (lettersOn < want) {
    const l = LD.letters[lettersOn++];
    if (RM) gsap.set(l, { opacity: 1, y: 0 });
    else gsap.to(l, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out' });
  }
}
function setProgress(p) {
  if (RM) { shown.v = p; renderLoader(); return; }
  gsap.to(shown, { v: p, duration: p >= 1 ? 0.5 : 0.8, ease: 'power2.out', overwrite: true, onUpdate: renderLoader });
}
function logRow(key, p) {
  const li = LD.rows[key];
  if (!li) return;
  const b = li.querySelector('b');
  if (p >= 1) { li.classList.add('is-done'); b.textContent = 'OK'; } else b.textContent = String(Math.round(p * 100)).padStart(3, '0') + '%';
}

async function loadAll() {
  // pesi: il video è quasi tutto il carico; poster e font sono rapidi ma servono alla prima immagine
  const parts = RM
    ? [['poster', 'media/hd/hero-end.jpg', 0.85], ['fonts', null, 0.15]]
    : [['video', VIDEO_SRC, 0.82], ['poster', POSTER, 0.1], ['fonts', null, 0.08]];
  if (RM) LD.rows.video.style.display = 'none';
  const prog = Object.fromEntries(parts.map(([k]) => [k, 0]));
  const total = () => parts.reduce((acc, [k, , w]) => acc + prog[k] * w, 0);
  const urls = new Map();
  const jobs = parts.map(([key, url]) => preload(url ? [{ url }] : [], {
    fonts: !url,
    onProgress: (p) => { prog[key] = p; logRow(key, p); setProgress(total()); },
  }).then((r) => { r.urls.forEach((v, k) => urls.set(k, v)); prog[key] = 1; logRow(key, 1); setProgress(total()); }));
  // timeout di sicurezza: oltre 12 s si entra comunque (il video continua dalla rete)
  await Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, 12000))]);
  return urls;
}

/* =========================================================================
   SCROLL
   ========================================================================= */
const lenis = smoothScroll();
if (lenis) lenis.stop();

// posizione di scroll di una sezione (le pinnate vivono dentro il loro .pin-spacer)
function sectionY(id) {
  if (id === 'top' || id === 'hero') return 0;
  const el = document.getElementById(id);
  if (!el) return null;
  const box = el.parentElement && el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
  return box.getBoundingClientRect().top + window.scrollY;
}
function goTo(id) {
  const y = sectionY(id);
  if (y == null) return;
  if (lenis) { lenis.start(); lenis.scrollTo(y, { duration: 1.8, force: true }); }
  else window.scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
}
// intercetto i link interni prima del motore: le sezioni pinnate vanno raggiunte tramite lo spacer
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  e.stopPropagation();
  const dlg = a.closest('dialog');
  if (dlg) dlg.close();
  goTo(a.getAttribute('href').slice(1));
}, true);

/* ---------- 1 · HERO pinnato: video in scrub + quattro fasi di testo + immersione ---------- */
let stHero;
const heroWord = $$('.hero__word span');
gsap.set('.hero__rings', { xPercent: -50, yPercent: -50 });
if (!RM) {
  gsap.set('.phase--5', { xPercent: -50, yPercent: -50 });
  if (!isMobile) gsap.set('.phase--4', { xPercent: -50 });
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '#hero', start: 'top top', end: '+=420%', pin: true, scrub: true },
  });
  // fase 1 → 2 (video 0.17): il wordmark si scioglie verso l'alto come bolle
  tl.to(heroWord, { y: (i) => -90 - ((i * 37) % 5) * 30, opacity: 0, duration: 0.07, ease: 'power2.in', stagger: { each: 0.007, from: 'random' } }, 0.085);
  tl.to(['.hero__kicker', '.hero__payoff', '.hero__hint'], { y: -30, opacity: 0, duration: 0.05 }, 0.08);
  tl.to('.hero__rings', { scale: 1.35, opacity: 0, duration: 0.1 }, 0.06);
  const ph = (sel, a, b, dy = 40) => {
    tl.fromTo(sel, { opacity: 0, y: dy }, { opacity: 1, y: 0, duration: 0.045, ease: 'power2.out' }, a);
    const h = $(`${sel} h2`);
    if (h) {
      const words = splitText(h, 'words');
      tl.fromTo(words, { yPercent: 115, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 0.03, ease: 'power3.out', stagger: 0.003 }, a + 0.004);
      tl.to(words, { yPercent: -115, duration: 0.035, ease: 'power2.in', stagger: 0.003 }, b);
    }
    tl.to(sel, { opacity: 0, y: -dy, duration: 0.04, ease: 'power2.in' }, b + 0.01);
  };
  // fasi del video (0-0.17 / 0.17-0.42 / 0.42-0.75 / 0.75-1) riportate sul pin (× VIDEO_END)
  ph('.phase--2', 0.155, 0.32);
  ph('.phase--3', 0.37, 0.6);
  ph('.phase--4', 0.655, 0.805);
  ph('.phase--5', 0.875, 0.965, 0);
  if (!hasGL) tl.to('.hero-media', { opacity: 0, duration: 0.12 }, 0.86);
  tl.set({}, {}, 1);
  stHero = tl.scrollTrigger;
} else {
  stHero = ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: 'bottom top' });
}

/* ---------- 2 · PROFONDITÀ: sentence reveal (009) ---------- */
function wrapLetters(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words.map((w) => `<span class="sw" aria-hidden="true">${[...w].map((c) => `<span class="sl">${c}</span>`).join('')}</span>`).join(' ');
  return $$('.sl', el);
}
const sentences = $$('.sentence');
const sentenceLetters = sentences.map(wrapLetters);
let stDeep;
if (!RM) {
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#profondita', start: 'top top', end: '+=240%', pin: true, scrub: true } });
  tl.to({}, { duration: 0.35 });
  sentences.forEach((s, i) => {
    if (!sentences[i + 1]) return;
    tl.to(s, { yPercent: -50, y: '-50vh', ease: 'power4.in' });
    tl.to(sentenceLetters[i], { yPercent: -50, y: '-50vh', stagger: -0.02, ease: 'power2.in' }, '<');
    tl.from(sentences[i + 1], { yPercent: 50, y: '50vh', ease: 'power4.out' }, '<');
    tl.from(sentenceLetters[i + 1], { yPercent: 50, y: '50vh', stagger: -0.02, ease: 'power2.out' }, '<');
  });
  tl.to({}, { duration: 1 });
  tl.fromTo('.deep__note', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4 }, 0.2);
  stDeep = tl.scrollTrigger;
} else {
  stDeep = ScrollTrigger.create({ trigger: '#profondita', start: 'top top', end: 'bottom top' });
}

/* ---------- 3 · ASSEMBLAGGIO pinnato ---------- */
const steps = $$('.step');
let stBuild;
if (!RM) {
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#assemblaggio', start: 'top top', end: '+=330%', pin: true, scrub: true } });
  // un passo alla volta: il precedente esce, poi entra il successivo (niente testi sovrapposti)
  const at = [[0, 0.235], [0.235, 0.515], [0.515, 0.815], [0.815, 1.2]];
  steps.forEach((st, i) => {
    const words = splitText($('h2', st), 'words');
    if (i === 0) gsap.set(st, { opacity: 1 });
    else {
      tl.fromTo(st, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.035, ease: 'power2.out' }, at[i][0]);
      tl.fromTo(words, { yPercent: 115 }, { yPercent: 0, duration: 0.04, ease: 'power3.out', stagger: 0.005 }, at[i][0]);
    }
    if (at[i][1] <= 1) tl.to(st, { opacity: 0, y: -40, duration: 0.035, ease: 'power2.in' }, at[i][1] - 0.035);
  });
  tl.set({}, {}, 1);
  stBuild = tl.scrollTrigger;
} else {
  stBuild = ScrollTrigger.create({ trigger: '#assemblaggio', start: 'top top', end: 'bottom top' });
}

/* ---------- 4 · SCHEDA e 5 · SUPERFICIE: progress per la regia 3D ---------- */
const stSpec = ScrollTrigger.create({ trigger: '#scheda', start: 'top bottom', end: 'bottom bottom' });
const stSpecView = ScrollTrigger.create({ trigger: '#scheda', start: 'top bottom', end: 'bottom top' });
const stSurf = ScrollTrigger.create({ trigger: '#superficie', start: 'top top', end: 'bottom bottom' });

/* ---------- 6 · MARE APERTO: scroll orizzontale (011) ---------- */
const track = $('.open__track');
const openLetters = $$('.open__w').flatMap((w) => {
  w.innerHTML = [...w.textContent].map((c) => `<span class="sl">${c}</span>`).join('');
  return $$('.sl', w);
});
let stOpen;
if (!RM) {
  const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
  const hTween = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: {
      trigger: '#mare-aperto', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: true, invalidateOnRefresh: true,
      onUpdate: (st) => gsap.set('.open__progress i', { scaleX: st.progress }),
    },
  });
  stOpen = hTween.scrollTrigger;
  openLetters.forEach((l) => {
    gsap.from(l, {
      yPercent: (Math.random() - 0.5) * 380, rotation: (Math.random() - 0.5) * 60, ease: 'elastic.out(1.2, 1)',
      scrollTrigger: { trigger: l, containerAnimation: hTween, start: 'left 95%', end: 'left 35%', scrub: 0.5 },
    });
  });
  $$('.open__card').forEach((card) => {
    gsap.fromTo($('img', card), { xPercent: -14 }, {
      xPercent: 0, ease: 'none',
      scrollTrigger: { trigger: card, containerAnimation: hTween, start: 'left right', end: 'right left', scrub: true },
    });
    gsap.fromTo($('figcaption', card), { x: 80 }, {
      x: -40, ease: 'none',
      scrollTrigger: { trigger: card, containerAnimation: hTween, start: 'left right', end: 'right left', scrub: true },
    });
  });
} else {
  stOpen = ScrollTrigger.create({ trigger: '#mare-aperto', start: 'top top', end: 'bottom top' });
}

/* ---------- 7 · FINALE: l'onda ---------- */
if (!RM) {
  const D2_BACK = 'M0 80 C 180 130 360 140 540 90 C 720 40 900 50 1080 110 C 1260 160 1350 120 1440 70 L1440 220 L0 220 Z';
  const D2_FRONT = 'M0 120 C 200 160 380 170 560 120 C 740 80 920 70 1100 120 C 1260 160 1360 150 1440 110 L1440 220 L0 220 Z';
  const wt = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#finale', start: 'top bottom', end: 'top top', scrub: true } });
  // l'onda cresce sul bordo del finale e cambia forma (morph dei path SVG)
  wt.fromTo('.finale__wave', { scaleY: 0.25 }, { scaleY: 1 }, 0)
    .to('.wave-back', { attr: { d: D2_BACK } }, 0)
    .to('.wave-front', { attr: { d: D2_FRONT } }, 0)
    .to('.wave-crest', { attr: { d: D2_FRONT.replace(' L1440 220 L0 220 Z', '') } }, 0)
    .fromTo('.finale__img', { yPercent: -12 }, { yPercent: 0 }, 0);
}

/* =========================================================================
   SCENA 3D
   ========================================================================= */
let stage = null, ocean = null;
const canvas = $('#gl');
let glOn = false;
function setGL(on) {
  if (!stage || on === glOn) return;
  glOn = on;
  canvas.style.visibility = on ? 'visible' : 'hidden';
  stage.setActive(on);
}
if (hasGL) {
  stage = createStage({ fov: 35, cameraPosition: [0, -2, 10], toneMapping: THREE.NoToneMapping, dprMax: 1.25 });
  ocean = createOcean(stage, { mobile: isMobile, reduced: RM });
}

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const C = V3(0, HULL_Y + 0.35, 0);
const tmpB = V3(0, 0, 0);
const camK = portrait ? 1.75 : 1;
// posa della camera nel cantiere: orbita intorno allo scafo (φ = 0 vista di fianco, bow verso +x)
function buildPose(p, out) {
  const k = ease.io(range(p, 0, 0.8));
  const phi = lerp(-1.15, 0.95, k) * (portrait ? 1.25 : 1);
  const r = (11 - Math.sin(k * Math.PI) * 1.1) * camK;
  const h = lerp(-0.25, 0.5, k) + Math.sin(k * Math.PI) * 2.1;
  const rise = ease.io(range(p, 0.8, 1));
  out.cam.set(C.x + Math.sin(phi) * r, C.y + h + rise * 3.2, C.z + Math.cos(phi) * r);
  out.target.set(C.x + 0.4, C.y + rise * 4.6, C.z);
  return out;
}
const poseA = { cam: V3(0, 0, 0), target: V3(0, 0, 0) };
const poseB = { cam: V3(0, 0, 0), target: V3(0, 0, 0) };
const keyA = V3(-0.5, 1, 0.25), keyB = V3(0.7, 0.75, 0.6);
const colDeep = new THREE.Color(0.22, 0.42, 0.78), colHigh = new THREE.Color(0.85, 0.97, 1.0);

function direct(t, pointer) {
  const s = ocean.state;
  const hp = stHero.progress, pd = stDeep.progress, pb = stBuild.progress, ps = stSpec.progress, pu = stSurf.progress;
  s.dive = 1; s.surf = 0; s.drops = 0; s.shift = 0; s.rise = 0; s.hullY = 0; s.hullPitch = 0;
  s.keyCol.copy(colDeep);
  if (RM) {
    // 3D statico: scafo assemblato, inquadratura di tre quarti di prua
    buildPose(0.7, poseA);
    s.cam.copy(poseA.cam); s.target.copy(poseA.target);
    Object.assign(s, { assemble: 1, lineProg: 1.1, light: 0.32, look: 0, hullVisible: true, floorAlpha: 1, shadow: 1, bubbles: 0.8, snow: 0.8, sweep: -20, caustic: 0.5 });
    s.keyDir.copy(keyB); s.keyCol.lerpColors(colDeep, colHigh, 0.4);
    if (!portrait) s.shift = -0.12;
    return;
  }
  if (pd <= 0) {
    // fine hero: la camera affonda appena sotto la superficie, l'acqua sale e copre il video
    s.dive = range(hp, VIDEO_END, 0.98);
    s.light = 0.95; s.look = 0.25; s.assemble = 0; s.hullVisible = false; s.floorAlpha = 0;
    s.bubbles = s.dive; s.snow = s.dive; s.caustic = 0;
    s.cam.set(0, -1.2, 9); s.target.set(0, -1.9, 0);
  } else if (pb <= 0) {
    // abisso: discesa verticale, la luce muore; nel finale la camera si allinea al cantiere
    const p = pd;
    const y = lerp(-1.2, C.y + 3.5, ease.io(range(p, 0, 0.82)));
    s.light = lerp(0.95, 0.16, ease.sine(range(p, 0, 0.9)));
    s.look = lerp(0.25, -0.15, p);
    poseA.cam.set(Math.sin(t * 0.1) * 0.4, y, 9 * camK);
    poseA.target.set(0, y - 2.2 - p * 1.5, 0);
    buildPose(0, poseB);
    const k = ease.io(range(p, 0.62, 1));
    s.cam.lerpVectors(poseA.cam, poseB.cam, k);
    s.target.lerpVectors(poseA.target, poseB.target, k);
    s.hullVisible = p > 0.45; s.assemble = 0; s.floorAlpha = range(p, 0.55, 1); s.shadow = 0;
    s.bubbles = 1; s.snow = 1; s.caustic = 0.25;
    s.shift = portrait ? 0 : -0.14 * k;
    s.keyDir.copy(keyA);
  } else if (ps <= 0) {
    // cantiere: le piastre arrivano dal buio, la camera orbita, la luce gira; poi lo scafo si stacca
    const p = pb;
    buildPose(p, poseA);
    s.cam.copy(poseA.cam); s.target.copy(poseA.target);
    s.assemble = range(p, 0.03, 0.72);
    s.lineProg = range(p, 0.6, 0.8) * 1.08;
    const rise = ease.io(range(p, 0.8, 1));
    s.rise = rise * 2;
    s.hullY = rise * 4.2;
    s.hullPitch = rise * 0.1;
    s.light = lerp(0.16, 0.3, p);
    s.look = rise * 0.35;
    s.sweep = lerp(-5.5, 5.5, range(p, 0.04, 0.7));
    s.caustic = lerp(0.25, 0.55, p);
    s.shadow = s.assemble * (1 - rise);
    s.floorAlpha = 1 - rise * 0.5;
    s.hullVisible = true; s.bubbles = 1; s.snow = 1;
    s.keyDir.lerpVectors(keyA, keyB, ease.io(range(p, 0, 0.8)));
    s.keyCol.lerpColors(colDeep, colHigh, ease.io(p) * 0.6);
    s.shift = portrait ? 0 : -0.14;
  } else if (pu <= 0) {
    // scheda: si continua a salire, lo scafo sparisce verso la luce, la camera guarda in alto
    const p = ps;
    buildPose(1, poseA);
    const k = ease.io(p);
    s.cam.copy(poseA.cam); s.cam.y += k * 22;
    tmpB.copy(s.cam).add(V3(0, 6, -3));
    s.target.lerpVectors(poseA.target, tmpB, range(p, 0, 0.5));
    s.assemble = 1; s.lineProg = 1.1;
    s.hullY = 4.2 + k * 30; s.hullPitch = 0.1 + k * 0.08; s.rise = 2 + p * 3;
    s.light = lerp(0.3, 0.72, ease.sine(p));
    s.look = lerp(0.35, 0.85, p);
    s.caustic = 0.6; s.shadow = 0; s.floorAlpha = 0.5 * (1 - range(p, 0, 0.35));
    s.hullVisible = p < 0.7; s.bubbles = 1; s.snow = 1;
    s.keyDir.copy(keyB); s.keyCol.lerpColors(colDeep, colHigh, 0.6 + p * 0.4);
    s.shift = portrait ? 0 : -0.14 * (1 - range(p, 0, 0.3));
  } else {
    // superficie: la linea d'acqua attraversa l'obiettivo, poi gocce sul vetro
    const p = pu;
    buildPose(1, poseA);
    s.cam.copy(poseA.cam); s.cam.y += 22 + ease.out(range(p, 0, 0.6)) * 10;
    s.target.copy(s.cam).add(V3(0, 6 - range(p, 0.1, 0.6) * 6, -3 - range(p, 0.1, 0.6) * 6));
    s.surf = range(p, 0.08, 0.5);
    s.drops = range(p, 0.42, 1);
    s.light = lerp(0.72, 1, range(p, 0, 0.3));
    s.look = lerp(0.85, 0.1, range(p, 0, 0.5));
    s.hullVisible = false; s.floorAlpha = 0;
    s.bubbles = 1 - range(p, 0.05, 0.26); s.snow = 1 - range(p, 0.1, 0.32);
    s.rise = 5;
  }
  if (finePointer) {
    s.cam.x += pointer.sx * 0.6;
    s.cam.y += pointer.sy * 0.35;
  }
}

if (stage) {
  let staticFrames = 0;
  stage.onFrame((t, dt, pointer) => {
    if (!glOn) return;
    direct(t, pointer);
    ocean.render(RM ? 4 : t);
    if (RM && ++staticFrames > 4) stage.setActive(false);
  });
  stage.onResize(() => { if (RM) { staticFrames = 0; stage.setActive(true); } });
}

/* =========================================================================
   PROFONDIMETRO, contatore piastre, superficie, tema
   ========================================================================= */
const gauge = $('.gauge');
const rail = $('.gauge__rail');
const posEl = $('.gauge__pos');
const numEl = $('.gauge__num');
const zoneEl = $('.gauge__zone');
const barPEl = $('.gauge__bar');
const navNum = $('.nav__depth-num');
const ticks = $$('.tick');
const surfNum = $('.surface__num');
const surfSticky = $('.surface__sticky');
const buildNum = $('.build__num');
const buildOf = $('.build__of');
const buildMeter = $('.build__meter i');
let tickY = [];

const fmt = (d) => {
  const v = Math.round(Math.abs(d));
  const s = String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return v === 0 ? '0' : '−' + s;
};
const zone = (d) => {
  const a = Math.abs(d);
  if (a < 1) return 'Superficie';
  if (a < 200) return 'Epipelagica';
  if (a < 1000) return 'Mesopelagica';
  return 'Batipelagica';
};
function depthNow() {
  const hp = stHero.progress, pd = stDeep.progress, pb = stBuild.progress, ps = stSpec.progress, pu = stSurf.progress;
  let d;
  if (RM) {
    // senza scrub la quota segue solo la posizione nella pagina
    const y = window.scrollY, max = ScrollTrigger.maxScroll(window) || 1;
    return -3000 * (1 - ease.out(clamp(y / (max * 0.72))));
  }
  const v = clamp(hp / VIDEO_END);
  d = v < 0.42 ? lerp(-3000, -2780, v / 0.42) : v < 0.742 ? lerp(-2780, 0, ease.io((v - 0.42) / 0.322)) : 0;
  if (hp > VIDEO_END) d = lerp(0, -30, range(hp, VIDEO_END, 1));
  if (pd > 0) d = lerp(-30, -3000, ease.io(range(pd, 0, 0.85)));
  if (pb > 0) d = pb < 0.8 ? -3000 : lerp(-3000, -1600, ease.in(range(pb, 0.8, 1)));
  if (ps > 0) d = lerp(-1600, -60, ease.io(ps));
  if (pu > 0) d = lerp(-60, 0, range(pu, 0, 0.3));
  return d;
}

function layoutTicks() {
  const max = ScrollTrigger.maxScroll(window) || 1;
  tickY = ticks.map((tk) => sectionY(tk.getAttribute('href').slice(1)) || 0);
  ticks.forEach((tk, i) => { tk.style.setProperty('--t', `${(100 - (tickY[i] / max) * 100).toFixed(2)}%`); });
}
ScrollTrigger.addEventListener('refresh', layoutTicks);

let lastDepth = null, lastPos = -1, lastCur = -1, lastCount = -1, lastSurf = -1, lastLight = null, lastSurfNum = null;
const orders = ocean ? ocean.plateOrders : [];
const plateTotal = ocean ? ocean.plateCount : 312;
buildOf.textContent = ` / ${plateTotal} piastre`;

gsap.ticker.add(() => {
  const y = window.scrollY;
  const max = ScrollTrigger.maxScroll(window) || 1;
  // quota
  const d = depthNow();
  const dr = Math.round(d);
  if (dr !== lastDepth) {
    lastDepth = dr;
    const txt = fmt(dr);
    numEl.textContent = txt;
    navNum.textContent = txt;
    zoneEl.textContent = zone(dr);
    barPEl.textContent = `${Math.round(1 + Math.abs(dr) / 10)} bar`;
  }
  // indicatore: la pagina è una risalita, quindi sale dal basso verso l'alto
  const pr = clamp(y / max);
  if (Math.abs(pr - lastPos) > 0.0005) {
    lastPos = pr;
    posEl.style.transform = `translate3d(0, ${((1 - pr) * rail.clientHeight).toFixed(1)}px, 0)`;
  }
  let cur = 0;
  for (let i = 0; i < tickY.length; i++) if (y + window.innerHeight * 0.4 >= tickY[i]) cur = i;
  if (cur !== lastCur) {
    lastCur = cur;
    ticks.forEach((tk, i) => { tk.classList.toggle('is-current', i === cur); if (i === cur) tk.setAttribute('aria-current', 'true'); else tk.removeAttribute('aria-current'); });
  }
  // contatore piastre del cantiere
  if (!RM) {
    const pb = stBuild.progress;
    const a = range(pb, 0.03, 0.72);
    let n = 0;
    if (orders.length) { for (let i = 0; i < orders.length; i++) { if (a >= orders[i] * 0.72 + 0.28 - 1e-4) n++; else break; } } else n = Math.round(a * plateTotal);
    if (n !== lastCount) {
      lastCount = n;
      buildNum.textContent = String(n).padStart(3, '0');
      buildMeter.style.transform = `scaleX(${(n / plateTotal).toFixed(3)})`;
    }
    // superficie: la quota compare dopo che la linea d'acqua ha passato l'obiettivo
    const so = range(stSurf.progress, 0.3, 0.45);
    if (Math.abs(so - lastSurf) > 0.004) { lastSurf = so; surfSticky.style.opacity = so.toFixed(3); }
    const sn = fmt(d);
    if (sn !== lastSurfNum) { lastSurfNum = sn; surfNum.textContent = sn; }
  } else if (lastCount < 0) {
    lastCount = plateTotal;
    buildNum.textContent = String(plateTotal);
    buildMeter.style.transform = 'scaleX(1)';
  }
  // tema chiaro sopra la superficie
  const light = stSurf.progress > 0.3;
  if (light !== lastLight) { lastLight = light; html.classList.toggle('is-light', light); }

  // regia dei layer: video solo nell'hero, canvas dall'immersione fino al mare aperto
  if (!RM) {
    const hp = stHero.progress;
    const heroLive = hp < 0.995;
    heroMedia.style.visibility = heroLive ? 'visible' : 'hidden';
    heroOn = heroLive;
    setGL(hasGL && hp > VIDEO_END - 0.01 && y < stOpen.start + 2);
  } else {
    setGL(hasGL && y < stOpen.start + 2);
  }
});

/* ---------- scrub del video: un solo seek per frame, mai durante un seek, mai fuori dall'hero ---------- */
let heroOn = !RM;
let vNow = 0;
gsap.ticker.add(() => {
  if (RM || !heroOn) return;
  const dur = video.duration;
  if (!dur || video.seeking || video.readyState < 2) return;
  const want = clamp(stHero.progress / VIDEO_END) * (dur - 0.05);
  vNow += (want - vNow) * 0.4;
  if (Math.abs(want - vNow) < 0.002) vNow = want;
  if (Math.abs(video.currentTime - vNow) > 0.5 / 24) video.currentTime = vNow;
});

/* =========================================================================
   SCHEDA SONAR: sweep, hotspot, pannello
   ========================================================================= */
const SPOTS = [
  { title: 'Prua a lama', text: "Una prua verticale, affilata come una chiglia rovesciata: taglia l'onda invece di salirci sopra." },
  { title: 'Vetro scuro', text: 'Due fasce di vetro fumé avvolgono la sovrastruttura. Da fuori si legge una linea sola, da dentro si vede il mare tutto intorno.' },
  { title: 'Linee di luce', text: "Strisce ciano corrono lungo le murate. Di notte disegnano la sagoma dello scafo sull'acqua." },
  { title: 'Poppa aperta', text: "Una terrazza a pelo d'acqua: dal ponte al mare con un passo." },
];
const hotspots = $$('.hotspot');
const panel = $('.sonar__panel');
const pTitle = $('.sonar__title'), pText = $('.sonar__text'), pId = $('.sonar__id'), pDeg = $('.sonar__deg');
const spotDeg = hotspots.map((h) => {
  const x = parseFloat(h.style.getPropertyValue('--x')) / 100 - 0.5;
  const yv = parseFloat(h.style.getPropertyValue('--y')) / 100 - 0.5;
  return ((Math.atan2(x, -yv) * 180) / Math.PI + 360) % 360;
});
let activeSpot = -1;
function activate(i) {
  if (i === activeSpot) return;
  activeSpot = i;
  hotspots.forEach((h, k) => h.setAttribute('aria-pressed', String(k === i)));
  pTitle.textContent = SPOTS[i].title;
  pText.textContent = SPOTS[i].text;
  pId.textContent = String(i + 1).padStart(2, '0');
  pDeg.textContent = `${String(Math.round(spotDeg[i])).padStart(3, '0')}°`;
  if (!RM) gsap.fromTo([pTitle, pText], { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out', stagger: 0.06, overwrite: true });
}
hotspots.forEach((h, i) => {
  h.addEventListener('click', () => activate(i));
  h.addEventListener('focus', () => activate(i));
  h.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') activate(i); });
});
activate(0);
// ghiera dei rilevamenti
{
  const g = $('.sonar__bearing');
  let out = '';
  for (let a = 0; a < 360; a += 10) {
    const r1 = 294, r2 = a % 30 === 0 ? 278 : 286;
    const rad = (a * Math.PI) / 180;
    out += `<line x1="${(300 + Math.sin(rad) * r1).toFixed(1)}" y1="${(300 - Math.cos(rad) * r1).toFixed(1)}" x2="${(300 + Math.sin(rad) * r2).toFixed(1)}" y2="${(300 - Math.cos(rad) * r2).toFixed(1)}"/>`;
  }
  g.innerHTML = out;
}
const sweep = $('.sonar__sweep');
const sweepNum = $('.sonar__n span');
let sweepA = 0, lastSweepTxt = '';
if (!RM) {
  gsap.ticker.add((time, deltaTime) => {
    if (!stSpecView.isActive) return;
    const prev = sweepA;
    sweepA = (sweepA + deltaTime * 0.075) % 360; // 75° al secondo: un giro ogni ~4.8 s
    sweep.style.transform = `rotate(${sweepA.toFixed(2)}deg)`;
    spotDeg.forEach((deg, i) => {
      const crossed = prev <= sweepA ? deg > prev && deg <= sweepA : deg > prev || deg <= sweepA;
      if (crossed) {
        const h = hotspots[i];
        h.classList.remove('is-ping');
        void h.offsetWidth;
        h.classList.add('is-ping');
      }
    });
    const txt = String(Math.floor(sweepA)).padStart(3, '0');
    if (txt !== lastSweepTxt) { lastSweepTxt = txt; sweepNum.textContent = txt; }
  });
}

/* =========================================================================
   PARALLAX multilivello (scroll + puntatore) e microinterazioni
   ========================================================================= */
if (!RM) {
  // scheda: tre piani a velocità diverse, più il fondale 3D dietro
  [['.sonar', 50], ['.spec__photo', 150], ['.spec__side', 20]].forEach(([sel, amt]) => {
    gsap.fromTo(sel, { y: amt }, { y: -amt, ease: 'none', scrollTrigger: { trigger: '#scheda', start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.fromTo('.spec__frame img', { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.spec__frame', start: 'top bottom', end: 'bottom top', scrub: true } });

  if (finePointer) {
    // hero: video, anelli sonar e wordmark su tre piani; scheda: tre colonne (la y lì è del parallax di scroll)
    const layers = [
      ['.hero-video', -14, true], ['.hero__rings', 22, true], ['.phase--1', 9, true],
      ['.sonar', 8, false], ['.spec__photo', -16, false], ['.spec__side', 22, false],
    ].map(([sel, amt, withY]) => ({
      amt,
      x: gsap.quickTo(sel, 'x', { duration: 0.9, ease: 'power3' }),
      y: withY ? gsap.quickTo(sel, 'y', { duration: 0.9, ease: 'power3' }) : null,
    }));
    window.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      layers.forEach((l) => {
        l.x(nx * l.amt * 2);
        if (l.y) l.y(ny * l.amt * 1.4);
      });
    }, { passive: true });

    // tilt sulla foto della prua
    const frame = $('.tilt');
    const rx = gsap.quickTo(frame, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(frame, 'rotationY', { duration: 0.6, ease: 'power3' });
    gsap.set(frame, { transformPerspective: 900 });
    frame.addEventListener('pointermove', (e) => {
      const b = frame.getBoundingClientRect();
      ry(((e.clientX - b.left) / b.width - 0.5) * 12);
      rx(-((e.clientY - b.top) / b.height - 0.5) * 12);
    });
    frame.addEventListener('pointerleave', () => { rx(0); ry(0); });

    // pulsanti magnetici
    $$('.magnetic').forEach((b) => {
      const mx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' });
      const my = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * 0.3);
        my((e.clientY - (r.top + r.height / 2)) * 0.4);
      });
      b.addEventListener('pointerleave', () => { mx(0); my(0); });
    });

    // cursore sonar: reticolo e ping al click
    const ret = document.createElement('div');
    ret.className = 'reticle';
    document.body.appendChild(ret);
    html.classList.add('has-reticle');
    const cx = gsap.quickTo(ret, 'x', { duration: 0.25, ease: 'power3' });
    const cy = gsap.quickTo(ret, 'y', { duration: 0.25, ease: 'power3' });
    window.addEventListener('pointermove', (e) => { cx(e.clientX); cy(e.clientY); }, { passive: true });
    document.addEventListener('pointerover', (e) => { ret.classList.toggle('is-hover', !!e.target.closest('a, button, .hotspot')); });
    window.addEventListener('pointerdown', (e) => {
      const p = document.createElement('div');
      p.className = 'reticle-ping';
      document.body.appendChild(p);
      gsap.set(p, { x: e.clientX, y: e.clientY, scale: 0.1, opacity: 0.9 });
      gsap.to(p, { scale: 1.4, opacity: 0, duration: 0.9, ease: 'power2.out', onComplete: () => p.remove() });
    });
  } else {
    // touch: il sonar risponde al dito con un ping dove si tocca il disco
    $('.sonar__disc').addEventListener('pointerdown', (e) => {
      const p = document.createElement('div');
      p.className = 'reticle-ping';
      document.body.appendChild(p);
      gsap.set(p, { x: e.clientX, y: e.clientY, scale: 0.1, opacity: 0.9 });
      gsap.to(p, { scale: 1.2, opacity: 0, duration: 0.8, ease: 'power2.out', onComplete: () => p.remove() });
    });
  }
}

/* =========================================================================
   INGRESSI DELLE SEZIONI: etichette che si decodificano come strumenti, testi a maschera, righe dei dati
   ========================================================================= */
const GLYPHS = '0123456789−°·/ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function decode(el, delay = 0) {
  if (!el || RM || el.children.length) return;
  const text = el.dataset.text || (el.dataset.text = el.textContent);
  const st = { p: 0 };
  gsap.to(st, {
    p: 1, duration: 0.9, delay, ease: 'none',
    onUpdate: () => {
      const n = Math.floor(st.p * text.length);
      let out = text.slice(0, n);
      for (let i = n; i < text.length; i++) out += text[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = out;
    },
    onComplete: () => { el.textContent = text; },
  });
}
if (!RM) {
  $$('.spec .label, .open__head .label, .finale .label, .spec__photo figcaption').forEach((el) => {
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => decode(el) });
  });
  // scheda: il disco sonar si accende, la foto si apre dal basso, le righe dei dati entrano una per una
  gsap.from('.sonar__disc', { scale: 0.82, rotate: -24, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.sonar', start: 'top 80%' } });
  gsap.from('.sonar__panel', { y: 26, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: '.sonar__panel', start: 'top 90%' } });
  gsap.fromTo('.spec__frame', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', scrollTrigger: { trigger: '.spec__photo', start: 'top 82%' } });
  gsap.from('.spec__frame img', { scale: 1.3, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: '.spec__photo', start: 'top 82%' } });
  gsap.from('.spec__lead', { y: 30, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.spec__lead', start: 'top 90%' } });
  gsap.from('.spec__data > div', { x: -28, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07, scrollTrigger: { trigger: '.spec__data', start: 'top 85%' } });
  gsap.from(['.spec__note', '.spec__side .btn'], { y: 24, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: '.spec__note', start: 'top 92%' } });
  // mare aperto: l'introduzione sale parola per parola
  const intro = splitText($('.open__intro'), 'words');
  gsap.from(intro, { yPercent: 110, duration: 1, ease: 'power3.out', stagger: 0.03, scrollTrigger: { trigger: '#mare-aperto', start: 'top 60%' } });
  // finale: CTA e etichetta dopo il titolo
  gsap.from('.finale__copy .btn', { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.finale__copy', start: 'top 80%' }, delay: 0.35 });
  // superficie: la frase arriva carattere per carattere quando la quota tocca lo zero
  const line = splitText($('.surface__line'), 'chars');
  gsap.from(line, { yPercent: 110, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.02, scrollTrigger: { trigger: '#superficie', start: () => 'top+=' + (window.innerHeight * 0.75) + ' top' } });
}

/* =========================================================================
   DIALOG: CTA concept e indice delle quote
   ========================================================================= */
const concept = $('#concept');
const menu = $('#quote-menu');
const conceptLabel = $('.concept__label');
function openDialog(d) {
  if (lenis) lenis.stop();
  music.duck(0.35);
  d.showModal();
  const first = d.querySelector('[data-close]');
  // il focus va al pulsante Chiudi (anche dopo il click che ha aperto il dialog)
  if (first) { first.focus({ preventScroll: true }); requestAnimationFrame(() => { if (d.open && !d.contains(document.activeElement)) first.focus({ preventScroll: true }); }); }
  // si animano i figli: una trasformazione GSAP sul <dialog> fisso lo stacca dal top layer (perde lo stato modale)
  if (!RM) gsap.fromTo(d.children, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: 'expo.out', stagger: 0.05 });
}
$$('[data-dialog]').forEach((b) => b.addEventListener('click', () => {
  if (menu.open) menu.close();
  conceptLabel.textContent = b.dataset.dialog || 'Prova in mare';
  openDialog(concept);
}));
$('.nav__depth').addEventListener('click', () => openDialog(menu));
[concept, menu].forEach((d) => {
  d.addEventListener('close', () => {
    if (!concept.open && !menu.open) { music.unduck(); if (lenis) lenis.start(); }
  });
  d.addEventListener('click', (e) => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  });
});
$$('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
// Esc chiude sempre il dialog aperto (anche quando il browser non lo fa da solo)
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  [concept, menu].forEach((d) => { if (d.open) { e.preventDefault(); d.close(); } });
});

/* =========================================================================
   AVVIO
   ========================================================================= */
if (!RM) autoReveal();
ScrollTrigger.refresh();
layoutTicks();

/* pulsante musica nella nav, prima della CTA */
const nav = $('.nav');
const soundBtn = soundButton(music, { mount: nav, label: 'Suono' });
nav.insertBefore(soundBtn, $('.btn--nav', nav));

/* intro della hero: parte solo dopo l'ingresso, mentre la linea d'acqua passa sull'obiettivo */
function heroIntro() {
  if (RM) return;
  gsap.fromTo(heroWord, { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.6, ease: 'expo.out', stagger: 0.08, delay: 0.1 });
  gsap.from(['.hero__kicker', '.hero__payoff', '.hero__hint'], { y: 22, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: 0.12, delay: 0.45 });
  decode($('.hero__kicker'), 0.5);
  gsap.fromTo('.hero-media', { scale: 1.16 }, { scale: 1, duration: 2.8, ease: 'expo.out' });
  gsap.fromTo('.hero__rings', { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 2.2, ease: 'expo.out', delay: 0.2 });
  gsap.fromTo('.nav > *', { y: -24, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'power3.out', stagger: 0.08, delay: 0.5 });
  gsap.fromTo('.gauge', { opacity: 0, x: 24 }, { opacity: 1, x: 0, duration: 1.2, ease: 'power3.out', delay: 0.7 });
  gsap.fromTo('.tick', { x: 16, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.06, delay: 0.8 });
}
if (!RM) gsap.set(['.nav > *', '.gauge', '.phase--1 > *'], { opacity: 0 });

/* uscita coreografata: il wordmark si scioglie in bolle, il sonar esplode, la linea d'acqua sale e scopre la hero */
function exitTimeline() {
  const tl = gsap.timeline({ paused: true });
  if (RM) { tl.to(loader, { autoAlpha: 0, duration: 0.3 }).call(heroIntro, null, 0); return tl; }
  tl.to(['.loader__enter > *', '.loader__label', '.loader__depth'], { y: -26, autoAlpha: 0, duration: 0.45, ease: 'power2.in', stagger: 0.04 }, 0)
    .to(LD.letters, { yPercent: -180, autoAlpha: 0, duration: 0.8, ease: 'power3.in', stagger: { each: 0.05, from: 'random' } }, 0.05)
    .to('.loader__sonar', { scale: 10, autoAlpha: 0, duration: 1.2, ease: 'power2.in' }, 0.1)
    .to('.loader__contours', { autoAlpha: 0, duration: 0.6 }, 0.2)
    .to(loader, { yPercent: -100, duration: 1.35, ease: 'power3.inOut' }, 0.6)
    .fromTo('.loader__edge-fill, .loader__edge-crest', { scaleY: 0.5 }, { scaleY: 1.6, transformOrigin: '50% 0%', duration: 1.35, ease: 'sine.inOut' }, 0.6)
    .call(() => { gsap.set(['.phase--1 > *'], { clearProps: 'opacity' }); heroIntro(); }, null, 1.0);
  return tl;
}

/* AVVIO: preload → porta d'ingresso → uscita → HD in background */
(async () => {
  const urls = await loadAll();
  if (!RM) {
    video.src = urls.get(VIDEO_SRC) || VIDEO_SRC;
    video.load();
    await new Promise((r) => { if (video.readyState >= 1) r(); else { video.addEventListener('loadedmetadata', r, { once: true }); setTimeout(r, 3000); } });
  }
  setProgress(1);
  gsap.to(LD.log, { autoAlpha: 0, duration: RM ? 0 : 0.35 });
  await new Promise((r) => setTimeout(r, RM ? 0 : 450));
  await enterGate({ loader, track: music });
  if (lenis) lenis.start();
  html.classList.add('is-ready');
  ScrollTrigger.refresh();
  layoutTicks();
  await exitLoader(loader, { timeline: exitTimeline() });
  if (!RM) upgradeVideo(video, VIDEO_HD);
})();
window.addEventListener('load', () => ScrollTrigger.refresh());
// le immagini lazy della galleria orizzontale arrivano dopo: ricalcolo le misure
$$('.open__img img').forEach((img) => { if (!img.complete) img.addEventListener('load', () => ScrollTrigger.refresh(), { once: true }); });
