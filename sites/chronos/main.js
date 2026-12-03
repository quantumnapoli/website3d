// CHRONOS — Inside Time
// Regia: video MAGI-2 in scrub (hero) → polvere d'oro → treno di ingranaggi procedurali Three.js →
// complicazioni su cerchio rotante → anatomia a riflettore → boutique.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, webglAvailable, noWebGLFallback, reducedMotion, isMobile, splitText,
} from './_shared/engine/core.js';
import { preload, soundtrack, soundButton, enterGate, exitLoader, upgradeVideo } from './_shared/engine/experience.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const TAU = Math.PI * 2;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const RM = reducedMotion;
const finePointer = window.matchMedia('(pointer: fine)').matches;
const portrait = window.innerWidth / window.innerHeight < 1;
const root = document.documentElement;
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
if (RM) root.classList.add('rm');

ScrollTrigger.config({ ignoreMobileResize: true });

/* ------------------------------------------------------------------ */
/* Tacche dei minuti in SVG: lo stesso linguaggio ovunque              */
/* ------------------------------------------------------------------ */
const SVGNS = 'http://www.w3.org/2000/svg';
function ticks(g, { n = 60, r1, r2, r1Major = r1, majorEvery = 5, offset = 0 } = {}) {
  const out = [];
  if (!g) return out;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU - Math.PI / 2 + offset;
    const major = majorEvery && i % majorEvery === 0;
    const ri = major ? r1Major : r1;
    const l = document.createElementNS(SVGNS, 'line');
    l.setAttribute('x1', (Math.cos(a) * ri).toFixed(2));
    l.setAttribute('y1', (Math.sin(a) * ri).toFixed(2));
    l.setAttribute('x2', (Math.cos(a) * r2).toFixed(2));
    l.setAttribute('y2', (Math.sin(a) * r2).toFixed(2));
    if (major) l.classList.add('is-major');
    g.appendChild(l);
    out.push(l);
  }
  return out;
}
function circle(g, r, cls) {
  const c = document.createElementNS(SVGNS, 'circle');
  c.setAttribute('r', r);
  if (cls) c.setAttribute('class', cls);
  g.appendChild(c);
  return c;
}

const loaderTicks = ticks($('.js-loader-ticks'), { n: 60, r1: 92, r2: 104, r1Major: 84 });
// corona dentata intorno al quadrante del loader e piccoli secondi a ore 6
{
  const g = $('.js-loader-gear');
  const n = 72, rIn = 109, rOut = 115;
  let d = '';
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU, a1 = ((i + 0.3) / n) * TAU, a2 = ((i + 0.5) / n) * TAU, a3 = ((i + 0.8) / n) * TAU;
    const P = (r, a) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
    d += `${i ? 'L' : 'M'}${P(rIn, a0)} L${P(rOut, a1)} L${P(rOut, a2)} L${P(rIn, a3)} `;
  }
  const path = document.createElementNS(SVGNS, 'path');
  path.setAttribute('d', d + 'Z');
  g.appendChild(path);
  ticks($('.js-loader-subticks'), { n: 12, r1: 13, r2: 16, majorEvery: 3, r1Major: 11 });
}
const dialG = $('.js-dial-ticks');
dialG.setAttribute('transform', 'translate(50 50)');
ticks(dialG, { n: 60, r1: 41, r2: 45, r1Major: 37 });
const heroTicks = ticks($('.js-hero-ticks'), { n: 120, r1: 474, r2: 490, r1Major: 452, majorEvery: 10 });
const secondTicks = ticks($('.js-second-ticks'), { n: 60, r1: 186, r2: 204, r1Major: 170 });
ticks($('.js-modal-ticks'), { n: 60, r1: 93, r2: 98, r1Major: 89 });
const finaleG = $('.js-finale-rings');
[180, 290, 410, 497].forEach((r) => circle(finaleG, r));
ticks(finaleG, { n: 60, r1: 418, r2: 432, r1Major: 404 });
const knurl = $('.js-knurl');
circle(knurl, 21);
ticks(knurl, { n: 24, r1: 22, r2: 28, majorEvery: 0 });

/* ------------------------------------------------------------------ */
/* Video hero: sorgente in base all'orientamento                       */
/* ------------------------------------------------------------------ */
// il file leggero arriva dal preload come URL blob (scrub tutto in memoria), dopo l'ingresso si passa all'HD
const video = $('.hero__video');
const VIDEO_SRC = portrait ? 'media/hero-mobile.mp4' : 'media/hero.mp4';
const VIDEO_HD = portrait ? 'media/hd/hero-mobile.mp4' : 'media/hd/hero.mp4';
const POSTER = portrait ? 'media/hd/hero-mobile-poster.jpg' : 'media/hd/hero-poster.jpg';
if (!RM) video.poster = POSTER;

/* musica: parte solo dopo il gesto sulla porta d'ingresso */
const music = soundtrack('media/music.mp3', { volume: 0.45, key: 'chronos-sound' });

/* ------------------------------------------------------------------ */
/* Lenis + loader con progresso reale (font + buffer del video)        */
/* ------------------------------------------------------------------ */
const lenis = smoothScroll();
const loader = $('.loader');
const loaderNum = $('.js-loader-num');
const loaderPhase = $('.js-loader-phase');
const loaderWord = $$('.loader__word span');
const logRows = Object.fromEntries($$('.loader__log li').map((li) => [li.dataset.log, li]));
const gearEl = $('.js-loader-gear');
const LPHASES = [[0, 'Carica del movimento'], [0.35, 'Regolazione · 4 Hz'], [0.7, "Messa all'ora"], [1, 'Pronto']];
const shown = { v: 0 };
let wordOn = 0;
function renderLoad() {
  const v = shown.v;
  loader.style.setProperty('--p', v.toFixed(4));
  loader.dataset.progress = String(Math.round(v * 100));
  const k = Math.round(v * 60);
  loaderTicks.forEach((l, i) => l.classList.toggle('is-on', i < k));
  loaderNum.textContent = String(Math.round(v * 100)).padStart(2, '0');
  let ph = LPHASES[0][1];
  LPHASES.forEach(([t, txt]) => { if (v >= t) ph = txt; });
  if (loaderPhase.textContent !== ph) loaderPhase.textContent = ph;
  // la corona dentata avanza con la carica
  gsap.set(gearEl, { rotation: v * 150, svgOrigin: '0 0' });
  // il nome cade lettera per lettera, in ordine, come le ore sul quadrante
  const want = Math.min(loaderWord.length, Math.floor(v * (loaderWord.length + 0.5)));
  while (wordOn < want) {
    const l = loaderWord[wordOn++];
    if (RM) gsap.set(l, { opacity: 1, yPercent: 0, y: 0 });
    else gsap.to(l, { opacity: 1, y: 0, yPercent: 0, duration: 0.9, ease: 'expo.out' });
  }
}
function setLoad(p) {
  if (RM) { shown.v = p; renderLoad(); return; }
  gsap.to(shown, { v: Math.max(shown.v, p), duration: p >= 1 ? 0.45 : 0.7, ease: 'power2.out', overwrite: true, onUpdate: renderLoad });
}
function logRow(key, p) {
  const li = logRows[key];
  if (!li) return;
  const b = li.querySelector('b');
  if (p >= 1) { li.classList.add('is-done'); b.textContent = 'OK'; } else b.textContent = String(Math.round(p * 100)).padStart(2, '0') + '%';
}
gsap.set(loader, { clipPath: 'circle(75% at 50% 50%)' });

/** Preload reale in byte: video hero leggero, poster HD, font. Timeout di sicurezza a 12 s. */
async function loadAll() {
  const parts = RM
    ? [['poster', 'media/hd/hero-end.jpg', 0.85], ['fonts', null, 0.15]]
    : [['video', VIDEO_SRC, 0.82], ['poster', POSTER, 0.1], ['fonts', null, 0.08]];
  if (RM) logRows.video.style.display = 'none';
  const prog = Object.fromEntries(parts.map(([k]) => [k, 0]));
  const total = () => parts.reduce((acc, [k, , w]) => acc + prog[k] * w, 0);
  const urls = new Map();
  const jobs = parts.map(([key, url]) => preload(url ? [{ url }] : [], {
    fonts: !url,
    onProgress: (p) => { prog[key] = p; logRow(key, p); setLoad(total()); },
  }).then((r) => { r.urls.forEach((v, k) => urls.set(k, v)); prog[key] = 1; logRow(key, 1); setLoad(total()); }));
  await Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, 12000))]);
  return urls;
}

/* ------------------------------------------------------------------ */
/* Titoli a lettere che cadono in ordine casuale (effetto 027)         */
/* ------------------------------------------------------------------ */
function dropSplit(el) {
  const text = el.textContent.trim().replace(/\s+/g, ' ');
  el.setAttribute('aria-label', text);
  el.textContent = '';
  const letters = [];
  text.split(' ').forEach((word, wi, arr) => {
    const wd = document.createElement('span');
    wd.className = 'wd';
    wd.setAttribute('aria-hidden', 'true');
    [...word].forEach((ch) => {
      const lt = document.createElement('span');
      lt.className = 'lt';
      const a = document.createElement('i'); a.textContent = ch;
      const b = document.createElement('i'); b.textContent = ch;
      lt.append(a, b);
      wd.appendChild(lt);
      letters.push(lt);
    });
    el.appendChild(wd);
    if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return letters;
}
function dropTimeline(letters) {
  const tl = gsap.timeline({ paused: true });
  const order = gsap.utils.shuffle(letters.map((_, i) => i));
  letters.forEach((lt, i) => tl.to(lt.children, { yPercent: 100, ease: 'power1.inOut', duration: 1 }, order[i] * 0.05));
  return tl;
}
const drops = new Map();
$$('[data-drop], [data-drop-pin]').forEach((el) => {
  const letters = dropSplit(el);
  const tl = dropTimeline(letters);
  drops.set(el, tl);
  if (RM) tl.progress(1);
});

// wordmark della hero: lettere che entrano dall'alto in ordine casuale
const wordmark = $('.js-wordmark');
const wmLetters = [...wordmark.textContent].map((ch) => {
  const lt = document.createElement('span');
  lt.className = 'lt';
  lt.setAttribute('aria-hidden', 'true');
  const i = document.createElement('i');
  i.textContent = ch;
  lt.appendChild(i);
  return lt;
});
wordmark.textContent = '';
wordmark.append(...wmLetters);

/* ------------------------------------------------------------------ */
/* Cursore, hover magnetici, parallax del puntatore                    */
/* ------------------------------------------------------------------ */
if (finePointer) {
  root.classList.add('has-cursor');
  const cur = $('.cursor-ring');
  const label = $('.cursor-ring__label');
  ticks($('.js-cursor-ticks'), { n: 12, r1: 13, r2: 17, r1Major: 10, majorEvery: 3 });
  const xTo = gsap.quickTo(cur, 'x', { duration: 0.28, ease: 'power3' });
  const yTo = gsap.quickTo(cur, 'y', { duration: 0.28, ease: 'power3' });
  const rTo = gsap.quickTo(cur, 'rotation', { duration: 0.8, ease: 'power3' });
  let shown = false;
  let lastX = 0;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (!shown) { shown = true; gsap.to(cur, { opacity: 1, duration: 0.4 }); }
    xTo(e.clientX); yTo(e.clientY);
    rTo((e.clientX - lastX) * 2 + e.clientX * 0.25);
    lastX = e.clientX;
  }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('a, button, [data-cursor]');
    cur.classList.toggle('is-hover', !!t);
    const txt = t && t.dataset.cursor;
    cur.classList.toggle('has-label', !!txt);
    if (txt) label.textContent = txt;
  });
  document.addEventListener('pointerleave', () => gsap.to(cur, { opacity: 0, duration: 0.3 }));

  $$('.magnetic').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
    const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      mx((e.clientX - r.left - r.width / 2) * 0.25);
      my((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener('pointerleave', () => { mx(0); my(0); });
  });

  if (!RM) {
    const layers = $$('[data-depth]').map((el) => ({
      d: parseFloat(el.dataset.depth) || 0,
      x: gsap.quickTo(el, 'x', { duration: 1.3, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 1.3, ease: 'power3' }),
    }));
    window.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      layers.forEach((l) => { l.x(nx * l.d * 36); l.y(ny * l.d * 24); });
    }, { passive: true });
  }
}

/* ------------------------------------------------------------------ */
/* Orologio in testata + lancetta dei secondi del quadrante di nav     */
/* ------------------------------------------------------------------ */
const clockEl = $('.js-clock');
const dialS = $('.js-dial-s');
const dialH = $('.js-dial-h');
const dialM = $('.js-dial-m');
gsap.set([dialS, dialH, dialM], { svgOrigin: '50 50' });
let secCount = null;
function tickClock() {
  const d = new Date();
  clockEl.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map((v) => String(v).padStart(2, '0')).join(':');
  const s = d.getMinutes() * 60 + d.getSeconds();
  if (secCount === null) { secCount = s; gsap.set(dialS, { rotation: s * 6 }); return; }
  secCount += 1;
  if (RM) gsap.set(dialS, { rotation: secCount * 6 });
  else gsap.to(dialS, { rotation: secCount * 6, duration: 0.32, ease: 'back.out(3)' });
}
tickClock();
setInterval(tickClock, 1000);

/* ------------------------------------------------------------------ */
/* 1. HERO — pin + scrub bidirezionale del video, testi nelle 4 fasi   */
/* ------------------------------------------------------------------ */
const HERO_VIDEO_END = 0.88; // l'ultimo 12% del pin è la chiusura a iride
const T0 = 0.45;              // l'intro porta il video da 0 a T0: l'ingranaggio ruota da solo
let heroP = 0;
let introK = RM ? 1 : 0;
let vSmooth = 0;
let heroST = null;
const hudTc = $('.js-tc');
const ruler = $('.js-ruler');
const hudPhases = $$('.hud__phases li');
const cue = $('.js-cue');
let lastTc = '';
let lastPhase = 0;

function heroTime() {
  const d = video.duration || 12.25;
  const vp = clamp01(heroP / HERO_VIDEO_END);
  return T0 * introK + vp * (d - 0.06 - T0);
}

if (!RM) {
  const B = [0, 0.17, 0.42, 0.75, 1].map((b) => b * HERO_VIDEO_END);
  const tlIn = { autoAlpha: 1, y: 0, duration: 0.045, ease: 'power2.out' };
  const heroTL = gsap.timeline({ defaults: { ease: 'none' } });
  // titoli delle fasi: le parole salgono dentro una maschera, come le cifre di un datario
  [1, 2, 3].forEach((n) => {
    const words = splitText($(`.phase--${n} .phase__title`), 'words');
    heroTL.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 0.03, ease: 'power3.out', stagger: 0.003 }, B[n] + (n === 3 ? 0.004 : -0.005));
  });
  heroTL
    .to('.phase--0', { autoAlpha: 0, y: -50, duration: 0.05 }, B[1] - 0.06)
    .fromTo('.phase--1', { autoAlpha: 0, y: 50 }, tlIn, B[1] - 0.01)
    .to('.phase--1', { autoAlpha: 0, y: -50, duration: 0.045 }, B[2] - 0.05)
    .fromTo('.phase--2', { autoAlpha: 0, y: 50 }, tlIn, B[2] - 0.005)
    .to('.phase--2', { autoAlpha: 0, y: -50, duration: 0.045 }, B[3] - 0.05)
    .fromTo('.phase--3', { autoAlpha: 0, y: 50 }, tlIn, B[3])
    .to('.phase--3', { autoAlpha: 0, y: -30, duration: 0.04 }, 0.9)
    .to('.hero__ring', { rotation: 90, duration: HERO_VIDEO_END }, 0)
    .to('.hud', { autoAlpha: 0, duration: 0.04 }, 0.88)
    .fromTo('.hero__stage', { clipPath: 'circle(75% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)', duration: 0.12, ease: 'power1.inOut' }, HERO_VIDEO_END)
    .fromTo('.hero__lens', { scale: 1, autoAlpha: 0 }, { scale: 0, autoAlpha: 1, duration: 0.12, ease: 'power1.inOut' }, HERO_VIDEO_END)
    .to('.hero__lens', { autoAlpha: 0, duration: 0.02 }, 0.98)
    .set({}, {}, 1);

  heroST = ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: '+=450%',
    pin: true,
    scrub: true,
    animation: heroTL,
    onUpdate: (self) => {
      heroP = self.progress;
      const vp = heroP / HERO_VIDEO_END;
      const ph = vp < 0.17 ? 0 : vp < 0.42 ? 1 : vp < 0.75 ? 2 : 3;
      if (ph !== lastPhase) { hudPhases.forEach((li, i) => li.classList.toggle('is-on', i <= ph)); lastPhase = ph; }
      if (cue) cue.style.opacity = heroP > 0.015 ? 0 : 1;
    },
  });

  // un solo seek per frame, mai durante video.seeking, nessun seek a hero superata
  gsap.ticker.add((time, deltaMs) => {
    if (!video.duration) return;
    if (heroST && window.scrollY > heroST.end + 4) return;
    const target = heroTime();
    const k = 1 - Math.exp(-(deltaMs / 1000) * 9);
    vSmooth += (target - vSmooth) * k;
    if (Math.abs(target - vSmooth) < 0.002) vSmooth = target;
    const tc = `T+ ${vSmooth.toFixed(2).padStart(5, '0')} s`;
    if (tc !== lastTc) {
      hudTc.textContent = tc;
      lastTc = tc;
      gsap.set(ruler, { xPercent: -(vSmooth / (video.duration || 12.25)) * 70 });
    }
    if (video.seeking || video.readyState < 2) return;
    if (Math.abs(video.currentTime - vSmooth) > 1 / 60) video.currentTime = vSmooth;
  });
}

/* ------------------------------------------------------------------ */
/* 3. MOVIMENTO — pin con fasi (creato subito dopo la hero: ordine dei pin) */
/* ------------------------------------------------------------------ */
let mp = RM ? 1 : 0;
let mvST = null;
const mmeter = $('.js-mmeter');
const mmeterT = $('.js-mmeter-t');
if (!RM) {
  const phases = $$('.mphase');
  const mvTL = gsap.timeline({ defaults: { ease: 'none' } });
  // il titolo entra come una lancetta che scende sulle 9 (rotazione oraria attorno al piede): non sale mai
  // sopra la sua posizione finale, quindi non incrocia il marchio in testata
  mvTL.fromTo('.movement__head', { rotation: 60, autoAlpha: 0 }, { rotation: 0, autoAlpha: 1, duration: 0.12, ease: 'power2.out' }, 0)
    .fromTo(phases[0], { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.06 }, 0.04);
  phases.forEach((ph, i) => {
    const words = splitText($('h3', ph), 'words');
    if (i > 0) {
      mvTL.fromTo(ph, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.05 }, i * 0.25);
      mvTL.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 0.05, ease: 'power3.out', stagger: 0.008 }, i * 0.25);
    } else mvTL.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 0.06, ease: 'power3.out', stagger: 0.008 }, 0.04);
    if (i < phases.length - 1) mvTL.to(ph, { autoAlpha: 0, y: -40, duration: 0.045 }, (i + 1) * 0.25 - 0.05);
  });
  // titolo e contatore stanno in alto: si spengono prima che il pin si sblocchi, così non passano sotto la testata
  mvTL.to('.movement__head, .mmeter', { autoAlpha: 0, y: -24, duration: 0.035, ease: 'power1.in' }, 0.962);
  mvTL.set({}, {}, 1);
  let lastN = '';
  mvST = ScrollTrigger.create({
    trigger: '#movimento',
    start: 'top top',
    end: '+=300%',
    pin: true,
    scrub: true,
    animation: mvTL,
    onUpdate: (self) => {
      mp = self.progress;
      mmeter.style.strokeDashoffset = (276.5 * (1 - mp)).toFixed(1);
      const n = `0${Math.min(4, Math.floor(mp * 4) + 1)}`;
      if (n !== lastN) { mmeterT.textContent = n; lastN = n; }
    },
  });
  // a fine pin i testi in basso si spengono mentre la sezione sale, molto prima di arrivare alla testata
  gsap.to('.mphases, .crown-ctl', {
    autoAlpha: 0, y: -30, ease: 'none',
    scrollTrigger: { start: () => mvST.end, end: () => mvST.end + window.innerHeight * 0.3, scrub: true },
  });
}

/* ------------------------------------------------------------------ */
/* 4. COMPLICAZIONI — iride che si apre + cerchio rotante (effetto 007) */
/* ------------------------------------------------------------------ */
const wheel = $('.js-wheel');
const loupes = $$('.loupe');
const loupeImgs = loupes.map((l) => l.querySelector('img'));
const infos = $$('.compl__info li');
const ccount = $('.js-ccount');
let stepDeg = 14;
let complST = null;
let lastActive = 0;
function measureWheel() {
  const R = wheel.offsetWidth / 2;
  const L = loupes[0].offsetWidth;
  if (!R || !L) return;
  stepDeg = ((L * 1.45) / R) * (180 / Math.PI);
  wheel.style.setProperty('--step', `${stepDeg}deg`);
}
// pause sulle lenti: tre tratti di rotazione con soste su ogni complicazione
function placeLens(el, [ix, iy], r = 0.75) {
  if (!el) return;
  const w = window.innerWidth; const h = window.innerHeight;
  const d = (2 * r * Math.hypot(w, h)) / Math.SQRT2;
  Object.assign(el.style, { width: `${d}px`, height: `${d}px`, left: `${(ix / 100) * w - d / 2}px`, top: `${(iy / 100) * h - d / 2}px` });
}
function steppy(t) {
  const n = 3;
  const x = clamp01(t) * n;
  const i = Math.min(n - 1, Math.floor(x));
  return (i + smooth(0.22, 0.78, x - i)) / n;
}
function setWheel(p) {
  // la rotazione finisce a p ≈ 0.85: resta una sosta sulla IV prima dell'uscita dei testi (0.935)
  const local = clamp01((p - 0.16) / 0.74);
  const rot = lerp(stepDeg * 0.5, -stepDeg * 3, steppy(local));
  gsap.set(wheel, { rotation: rot });
  loupes.forEach((l, i) => {
    const d = (i * stepDeg + rot) / stepDeg;
    const a = Math.min(1, Math.abs(d));
    gsap.set(l, { scale: 1 - a * 0.22, opacity: 1 - a * 0.6 });
    gsap.set(loupeImgs[i], { xPercent: -d * 5, rotation: -rot * 0.4 });
  });
  const active = Math.max(0, Math.min(3, Math.round(-rot / stepDeg)));
  if (active !== lastActive) {
    infos.forEach((li, i) => li.classList.toggle('is-active', i === active));
    ccount.textContent = ROMAN[active];
    lastActive = active;
  }
}
if (!RM) {
  measureWheel();
  ScrollTrigger.addEventListener('refreshInit', () => { gsap.set(wheel, { rotation: 0 }); });
  ScrollTrigger.addEventListener('refresh', () => { measureWheel(); if (complST) setWheel(complST.progress); });
  // l'iride si apre dal centro dell'orologio 3D (a destra su desktop, in alto su mobile)
  const lens = $('.compl__lens');
  const irisAt = () => (window.innerWidth / window.innerHeight < 1 ? [50, 35] : [64, 50]);
  // raggio finale dell'iride: deve coprire anche l'angolo più lontano dal centro (in alto a sinistra),
  // altrimenti il bordo del cerchio taglia l'inizio del titolo
  const IRIS_R = 1;
  ScrollTrigger.addEventListener('refreshInit', () => { placeLens(lens, irisAt(), IRIS_R); placeLens($('.hero__lens'), [50, 50]); });
  placeLens(lens, irisAt(), IRIS_R);
  placeLens($('.hero__lens'), [50, 50]);
  const titleTL = drops.get($('[data-drop-pin]'));
  const cTL = gsap.timeline({ defaults: { ease: 'none' } });
  cTL.fromTo('.compl__inner', { clipPath: () => `circle(0% at ${irisAt()[0]}% ${irisAt()[1]}%)` }, { clipPath: () => `circle(${IRIS_R * 100}% at ${irisAt()[0]}% ${irisAt()[1]}%)`, duration: 0.14, ease: 'power2.inOut' }, 0)
    .fromTo(lens, { scale: 0, autoAlpha: 1 }, { scale: 1, duration: 0.14, ease: 'power2.inOut' }, 0)
    .to(lens, { autoAlpha: 0, duration: 0.03 }, 0.115)
    .fromTo(titleTL, { progress: 0 }, { progress: 1, duration: 0.16 }, 0.08)
    .fromTo('.compl__ticks', { rotation: 0 }, { rotation: -6, duration: 1 }, 0)
    // didascalie: entrano quando l'iride è aperta (prima erano invisibili, dietro la maschera)
    .fromTo('.compl__info', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.06, ease: 'power3.out' }, 0.1)
    // uscita: tutti i testi si spengono prima che il pin si sblocchi; quando la sezione sale verso la testata
    // restano solo le lenti, nessun titolo passa sotto il marchio
    .to('.compl__head, .compl__count, .compl__info, .compl__note', { autoAlpha: 0, y: -24, duration: 0.04, ease: 'power1.in', stagger: 0.008 }, 0.935)
    .set({}, {}, 1);
  complST = ScrollTrigger.create({
    trigger: '#complicazioni',
    start: 'top top',
    end: '+=220%',
    pin: true,
    scrub: true,
    animation: cTL,
    invalidateOnRefresh: true,
    onUpdate: (self) => setWheel(self.progress),
  });
  setWheel(0);
}

/* ------------------------------------------------------------------ */
/* Guardia della testata: nessun testo passa sotto il marchio          */
/* ------------------------------------------------------------------ */
// base della testata (marchio, orologio, pulsanti): i testi che scorrono si spengono prima di raggiungerla
function headBottom() {
  return Math.max(0, ...$$('.top .brand, .top__time, .top__right > *').map((el) => el.getBoundingClientRect().bottom));
}
function headGuard(els) {
  // il tratto di dissolvenza parte 96 px sotto la testata; per i testi che al caricamento sono già più in alto
  // (la hero con riduzione del movimento) parte dalla loro posizione iniziale, così all'apertura sono accesi
  const hb = headBottom();
  els.forEach((el) => {
    const top0 = el.getBoundingClientRect().top + window.scrollY;
    if (top0 < hb + 28) return;
    const lead = Math.min(96, top0 - hb - 2);
    gsap.fromTo(el, { autoAlpha: 1 }, {
      autoAlpha: 0, ease: 'power1.in', immediateRender: false,
      scrollTrigger: { trigger: el, start: () => `top ${headBottom() + lead}px`, end: () => `top ${headBottom() + 12}px`, scrub: true, invalidateOnRefresh: true },
    });
  });
}

/* ------------------------------------------------------------------ */
/* 2. UN SECONDO — lancetta a scatti e testo a tacche                  */
/* ------------------------------------------------------------------ */
const tickText = $('.js-ticktext');
const words = tickText.textContent.trim().split(/\s+/);
tickText.setAttribute('aria-label', tickText.textContent.trim());
tickText.textContent = '';
const wordEls = words.map((w, i) => {
  const s = document.createElement('span');
  s.className = 'tw';
  s.setAttribute('aria-hidden', 'true');
  s.textContent = w;
  tickText.appendChild(s);
  if (i < words.length - 1) tickText.appendChild(document.createTextNode(' '));
  return s;
});
const secondHand = $('.js-second-hand');
gsap.set(secondHand, { svgOrigin: '0 0' });
let lastStep = -1;
let s2p = 0;
if (!RM) {
  ScrollTrigger.create({
    trigger: '#secondo',
    start: 'top 65%',
    end: 'bottom bottom',
    onUpdate: (self) => {
      const step = Math.min(60, Math.floor(self.progress * 60));
      if (step === lastStep) return;
      lastStep = step;
      secondTicks.forEach((l, i) => l.classList.toggle('is-on', i < step));
      gsap.to(secondHand, { rotation: step * 6, duration: 0.22, ease: 'back.out(4)', overwrite: true });
      const shown = Math.min(wordEls.length, Math.floor((step / 52) * wordEls.length));
      wordEls.forEach((w, i) => { w.classList.toggle('is-on', i < shown); w.classList.toggle('is-now', i === shown - 1); });
    },
  });
  gsap.to(drops.get($('#second-title')), {
    progress: 1, ease: 'none',
    scrollTrigger: { trigger: '#secondo', start: 'top 75%', end: 'top 10%', scrub: 1 },
  });
  // uscita: il quadrante ruota di 90° mentre il movimento entra ruotando
  gsap.timeline({ scrollTrigger: { trigger: '#secondo', start: 'bottom bottom', end: 'bottom top', scrub: true } })
    .to('.second__dial', { rotation: 90, scale: 1.3, autoAlpha: 0, ease: 'power1.in' }, 0);
  // testo e numero fantasma si spengono nel tratto che li separa dalla testata: quando arrivano lassù sono già spenti
  const secondGap = () => Math.max(80, $('.second__copy').offsetTop - headBottom() - 24);
  gsap.timeline({ scrollTrigger: { trigger: '#secondo', start: 'bottom bottom', end: () => `bottom ${window.innerHeight - secondGap()}px`, scrub: true, invalidateOnRefresh: true } })
    .to('.second__copy', { y: -16, autoAlpha: 0, ease: 'power1.in' }, 0)
    .to('.second__ghost', { rotation: 90, autoAlpha: 0, ease: 'power1.in' }, 0);
  ScrollTrigger.create({
    trigger: '#secondo', start: 'top bottom', end: 'bottom top',
    onUpdate: (self) => { s2p = self.progress; },
  });
} else {
  secondTicks.forEach((l) => l.classList.add('is-on'));
  wordEls.forEach((w) => w.classList.add('is-on'));
}

/* ------------------------------------------------------------------ */
/* 5. ANATOMIA — riflettore (effetto 044) con hotspot e variante touch  */
/* ------------------------------------------------------------------ */
const spot = $('.js-spot');
const hotspots = $$('.hotspot');
const spotN = $('.js-spot-n');
const spotT = $('.js-spot-t');
const spotD = $('.js-spot-d');
gsap.set(spot, { '--x': '48%', '--y': '46%', '--r': portrait ? '30%' : '24%' });
const sx = gsap.quickTo(spot, '--x', { duration: 0.5, ease: 'back.out(1.4)' });
const sy = gsap.quickTo(spot, '--y', { duration: 0.5, ease: 'back.out(1.4)' });
const hsPos = hotspots.map((h) => [parseFloat(h.style.getPropertyValue('--x')), parseFloat(h.style.getPropertyValue('--y'))]);
let spotHover = false;
let lastManual = -1e9;
let activeHs = -1;
function showHotspot(i) {
  if (i === activeHs) return;
  activeHs = i;
  hotspots.forEach((h, j) => h.classList.toggle('is-active', j === i));
  const h = hotspots[i];
  spotN.textContent = ROMAN[i];
  spotT.textContent = h.dataset.title;
  spotD.textContent = h.dataset.text;
}
function nearestHotspot(x, y) {
  let best = 0; let bd = Infinity;
  hsPos.forEach(([hx, hy], i) => { const d = (hx - x) ** 2 + (hy - y) ** 2; if (d < bd) { bd = d; best = i; } });
  return bd < 160 ? best : -1;
}
spot.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  spotHover = true;
  const r = spot.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 100;
  const y = ((e.clientY - r.top) / r.height) * 100;
  sx(x); sy(y);
  const n = nearestHotspot(x, y);
  if (n >= 0) showHotspot(n);
});
spot.addEventListener('pointerleave', () => { spotHover = false; });
spot.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' || e.target.closest('.hotspot')) return;
  const r = spot.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 100;
  const y = ((e.clientY - r.top) / r.height) * 100;
  lastManual = performance.now();
  sx(x); sy(y);
  const n = nearestHotspot(x, y);
  if (n >= 0) showHotspot(n);
});
hotspots.forEach((h, i) => {
  const go = () => {
    lastManual = performance.now();
    sx(hsPos[i][0]); sy(hsPos[i][1]);
    showHotspot(i);
    if (!RM) gsap.fromTo(spot, { '--r': portrait ? '40%' : '32%' }, { '--r': portrait ? '30%' : '24%', duration: 0.9, ease: 'expo.out' });
  };
  h.addEventListener('click', go);
  h.addEventListener('focus', go);
});
// senza puntatore sopra (touch, o mouse altrove) il riflettore percorre i punti seguendo lo scroll
ScrollTrigger.create({
  trigger: spot,
  start: 'top 75%',
  end: 'bottom 25%',
  onUpdate: (self) => {
    if (spotHover || performance.now() - lastManual < 3500) return;
    const f = self.progress * (hsPos.length - 1);
    const i = Math.min(hsPos.length - 2, Math.floor(f));
    const k = smooth(0.15, 0.85, f - i);
    sx(lerp(hsPos[i][0], hsPos[i + 1][0], k));
    sy(lerp(hsPos[i][1], hsPos[i + 1][1], k));
    showHotspot(Math.round(f));
  },
});
if (!RM) {
  gsap.to(drops.get($('#anat-title')), {
    progress: 1, ease: 'none',
    scrollTrigger: { trigger: '#anat-title', start: 'top 95%', end: isMobile ? 'top 72%' : 'top 55%', scrub: 1 },
  });
  gsap.from('.spec div', {
    y: 24, autoAlpha: 0, stagger: 0.07, duration: 0.8, ease: 'power3.out',
    scrollTrigger: { trigger: '.spec', start: 'top 85%' },
  });
}

/* ------------------------------------------------------------------ */
/* 6. FINALE — tendina a inset che si apre sull'orologio               */
/* ------------------------------------------------------------------ */
if (!RM) {
  const insetFrom = isMobile ? 'inset(14% 26% 14% 26% round 40vmin)' : 'inset(14% 20% 14% 20% round 40vmin)';
  gsap.fromTo('.js-finale-media', { clipPath: insetFrom }, {
    clipPath: 'inset(0% 0% 0% 0% round 0vmin)', ease: 'none',
    scrollTrigger: { trigger: '#boutique', start: 'top bottom', end: 'top 10%', scrub: true },
  });
  gsap.fromTo('.finale__rings', { rotation: -30 }, {
    rotation: 20, ease: 'none',
    scrollTrigger: { trigger: '#boutique', start: 'top bottom', end: 'bottom top', scrub: true },
  });
  gsap.to(drops.get($('#finale-title')), {
    progress: 1, ease: 'none',
    scrollTrigger: { trigger: '#boutique', start: 'top 70%', end: 'top 5%', scrub: 1 },
  });
  gsap.from('.finale__text, .finale__ctas', {
    y: 30, autoAlpha: 0, stagger: 0.12, duration: 1, ease: 'power3.out',
    scrollTrigger: { trigger: '.finale__copy', start: 'top 80%' },
  });
}
$('.js-rewind').addEventListener('click', () => {
  if (lenis) lenis.scrollTo(0, { duration: 4.2, easing: (t) => 1 - Math.pow(1 - t, 3) });
  else window.scrollTo(0, 0);
});

/* ------------------------------------------------------------------ */
/* Dialog delle CTA (concept, nessun dato raccolto)                    */
/* ------------------------------------------------------------------ */
const dlg = $('#concept-dialog');
const modalK = $('.js-modal-k');
const modalT = $('.js-modal-t');
const CTA_COPY = {
  boutique: ['Boutique CHRONOS', 'Un appuntamento con il tempo'],
  calibro: ['Calibro C-01', 'Il calibro, da vicino'],
};
$$('.js-cta').forEach((b) => b.addEventListener('click', () => {
  const [k, t] = CTA_COPY[b.dataset.cta] || CTA_COPY.boutique;
  modalK.textContent = k;
  modalT.textContent = t;
  if (menuOpen) closeMenu(false);
  dlg.showModal();
  music.duck(0.35);
  if (lenis) lenis.stop();
  if (!RM) {
    gsap.fromTo('.modal__inner', { scale: 0.9, autoAlpha: 0, rotation: -6 }, { scale: 1, autoAlpha: 1, rotation: 0, duration: 0.8, ease: 'expo.out' });
    gsap.fromTo('.modal__ring', { rotation: -90 }, { rotation: 0, duration: 1.2, ease: 'expo.out' });
  }
}));
$$('.js-modal-close').forEach((b) => b.addEventListener('click', () => dlg.close()));
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => { music.unduck(); if (lenis) lenis.start(); });

/* ------------------------------------------------------------------ */
/* Navigazione a quadrante + menu radiale                              */
/* ------------------------------------------------------------------ */
const dialBtn = $('.dial__btn');
const radial = $('#radial');
const radialSvg = $('.radial__rings');
const ringsG = $('.js-radial-rings');
const rHand = $('.js-radial-hand');
const items = $$('.radial__list li');
const links = $$('.radial__list a');
const dialNum = $('.js-dial-num');
const sections = ['hero', 'secondo', 'movimento', 'complicazioni', 'anatomia', 'boutique'].map((id) => document.getElementById(id));
let secTops = [];
let currentSec = 0;
let menuOpen = false;
let center = { x: 0, y: 0, R: 300 };
let itemPts = [];

function computeTops() {
  secTops = sections.map((s) => (s.closest('.pin-spacer') || s).getBoundingClientRect().top + window.scrollY);
}
const hTo = gsap.quickTo(dialH, 'rotation', { duration: 0.6, ease: 'power3' });
const mTo = gsap.quickTo(dialM, 'rotation', { duration: 0.6, ease: 'power3' });
function updateNav() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const p = max > 0 ? clamp01(y / max) : 0;
  let i = 0;
  for (let k = 0; k < secTops.length; k++) if (y + window.innerHeight * 0.4 >= secTops[k]) i = k;
  const next = i < secTops.length - 1 ? secTops[i + 1] : max + window.innerHeight * 0.4;
  const local = clamp01((y + window.innerHeight * 0.4 - secTops[i]) / Math.max(1, next - secTops[i]));
  hTo(p * 360);
  mTo((i + local) * 360);
  if (i !== currentSec) {
    currentSec = i;
    dialNum.textContent = ROMAN[i];
    items.forEach((li, k) => { li.classList.toggle('is-current', k === i); links[k].classList.toggle('is-current', k === i); });
  }
}

function layoutRadial() {
  const w = window.innerWidth; const h = window.innerHeight;
  const narrow = w < 761;
  const R = Math.min(narrow ? w * 0.5 : 400, (h - 210) / 1.75, w * 0.55);
  center = { x: w + (narrow ? 0 : 30), y: h / 2, R };
  radialSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  ringsG.textContent = '';
  const g = document.createElementNS(SVGNS, 'g');
  g.setAttribute('transform', `translate(${center.x} ${center.y})`);
  ringsG.appendChild(g);
  [0.32, 0.62, 1, 1.32, 1.7, 2.2].forEach((k) => circle(g, (R * k).toFixed(1), k === 1 ? 'is-arc' : ''));
  ticks(g, { n: 120, r1: R * 0.86, r2: R * 0.92, r1Major: R * 0.8, majorEvery: 10 });
  const a0 = -60 * (Math.PI / 180); const a1 = 60 * (Math.PI / 180);
  itemPts = items.map((li, i) => {
    const t = a0 + ((a1 - a0) * i) / (items.length - 1);
    const x = center.x - R * Math.cos(t);
    const y = center.y + R * Math.sin(t);
    li.style.transform = `translate(${x}px, ${y}px)`;
    return { x, y };
  });
  pointHand(currentSec, true);
}
function pointHand(i, instant) {
  const p = itemPts[i];
  if (!p) return;
  const k = 0.84;
  const attr = { x1: center.x, y1: center.y, x2: center.x + (p.x - center.x) * k, y2: center.y + (p.y - center.y) * k };
  if (instant || RM) gsap.set(rHand, { attr });
  else gsap.to(rHand, { attr, duration: 0.7, ease: 'back.out(1.6)', overwrite: true });
}
function openMenu() {
  if (menuOpen) return;
  menuOpen = true;
  radial.hidden = false;
  layoutRadial();
  dialBtn.setAttribute('aria-expanded', 'true');
  dialBtn.setAttribute('aria-label', 'Chiudi il menu a quadrante');
  if (lenis) lenis.stop();
  const r = dialBtn.getBoundingClientRect();
  const bx = r.left + r.width / 2; const by = r.top + r.height / 2;
  const diag = Math.hypot(Math.max(bx, window.innerWidth - bx), Math.max(by, window.innerHeight - by));
  if (!RM) {
    gsap.fromTo(radial, { clipPath: `circle(0px at ${bx}px ${by}px)` }, { clipPath: `circle(${diag}px at ${bx}px ${by}px)`, duration: 0.9, ease: 'expo.inOut' });
    gsap.fromTo(ringsG, { rotation: -25, transformOrigin: `${center.x}px ${center.y}px` }, { rotation: 0, duration: 1.4, ease: 'expo.out' });
    gsap.fromTo(links.map((a) => [...a.children]).flat(), { autoAlpha: 0, x: 60 }, { autoAlpha: 1, x: 0, duration: 0.9, stagger: 0.04, delay: 0.25, ease: 'expo.out' });
  }
  setTimeout(() => links[currentSec].focus({ preventScroll: true }), RM ? 0 : 350);
}
function closeMenu(focusBtn = true) {
  if (!menuOpen) return;
  menuOpen = false;
  dialBtn.setAttribute('aria-expanded', 'false');
  dialBtn.setAttribute('aria-label', 'Apri il menu a quadrante');
  if (lenis) lenis.start();
  const r = dialBtn.getBoundingClientRect();
  const bx = r.left + r.width / 2; const by = r.top + r.height / 2;
  const done = () => { radial.hidden = true; };
  if (RM) done();
  else gsap.to(radial, { clipPath: `circle(0px at ${bx}px ${by}px)`, duration: 0.7, ease: 'expo.inOut', onComplete: done });
  if (focusBtn) dialBtn.focus({ preventScroll: true });
}
dialBtn.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
radial.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (a) { closeMenu(false); return; }
  if (e.target === radial || e.target.closest('.radial__rings')) closeMenu();
}, true);
links.forEach((a, i) => {
  a.addEventListener('pointerenter', () => pointHand(i));
  a.addEventListener('focus', () => pointHand(i));
});
document.addEventListener('keydown', (e) => {
  if (!menuOpen) return;
  if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
  if (e.key === 'Tab') {
    const f = [...links, dialBtn];
    const idx = f.indexOf(document.activeElement);
    e.preventDefault();
    const n = (idx + (e.shiftKey ? -1 : 1) + f.length) % f.length;
    f[n].focus();
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const idx = Math.max(0, links.indexOf(document.activeElement));
    links[(idx + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus();
  }
});
window.addEventListener('resize', () => { if (menuOpen) layoutRadial(); });

/* ------------------------------------------------------------------ */
/* Corona: trascina per caricare il movimento (pointer + touch + tastiera) */
/* ------------------------------------------------------------------ */
const crown = $('.js-crown');
const reserve = $('.js-reserve');
let energy = 0;
let knurlRot = 0;
let dragA = null;
gsap.set(knurl, { svgOrigin: '0 0' });
function addEnergy(v, spin) {
  energy = Math.min(4, energy + v);
  knurlRot += spin;
  gsap.to(knurl, { rotation: knurlRot, duration: 0.4, ease: 'power3', overwrite: true });
}
crown.addEventListener('pointerdown', (e) => {
  crown.setPointerCapture(e.pointerId);
  const r = crown.getBoundingClientRect();
  dragA = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, a: null, x: e.clientX, y: e.clientY };
});
crown.addEventListener('pointermove', (e) => {
  if (!dragA) return;
  const a = Math.atan2(e.clientY - dragA.cy, e.clientX - dragA.cx);
  const dist = Math.hypot(e.clientX - dragA.x, e.clientY - dragA.y);
  if (dragA.a !== null) {
    let d = a - dragA.a;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    addEnergy(Math.abs(d) * 0.5 + dist * 0.004, (d * 180) / Math.PI + dist * 0.6);
  }
  dragA.a = a; dragA.x = e.clientX; dragA.y = e.clientY;
});
const endDrag = () => { dragA = null; };
crown.addEventListener('pointerup', endDrag);
crown.addEventListener('pointercancel', endDrag);
crown.addEventListener('click', () => addEnergy(0.7, 50));

/* ------------------------------------------------------------------ */
/* Scena Three.js: treno di ingranaggi procedurali, rubini, polvere d'oro */
/* ------------------------------------------------------------------ */
let stage = null;
let stageOn = false;
let sceneS = RM ? 2 : 0;
const hasGL = webglAvailable();
if (hasGL) {
  try { stage = buildMovement(); } catch (err) { console.warn('3D non disponibile', err); stage = null; noWebGLFallback(); }
} else {
  noWebGLFallback();
}

function buildMovement() {
  const st = createStage({ fov: 35, cameraPosition: [0, 0, 46], exposure: 1.05, far: 260, dprMax: 1.25 });
  const { scene, camera, renderer } = st;
  const canvas = renderer.domElement;
  canvas.style.visibility = 'hidden';
  st.setActive(false);

  // ambiente riflesso: softbox caldi nel nero, così l'oro ha qualcosa da specchiare
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12), new THREE.MeshBasicMaterial({ color: 0x040302, side: THREE.BackSide })));
  const panel = (w, h, color, k, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); envScene.add(m);
  };
  panel(40, 7, 0xfff0d8, 5.5, [0, 26, 16]);
  panel(5, 40, 0xffd39a, 3.4, [-28, 2, 12]);
  panel(5, 40, 0xffe6c4, 2.4, [28, 6, -4]);
  panel(34, 2.5, 0xffffff, 3.2, [0, -10, 30]);
  panel(18, 18, 0x9b111e, 1.2, [0, -30, 4]);
  scene.environment = pm.fromScene(envScene, 0.035).texture;
  pm.dispose();

  const gold = new THREE.MeshStandardMaterial({ color: 0xe3bf82, metalness: 1, roughness: 0.24 });
  const goldSat = new THREE.MeshStandardMaterial({ color: 0xcfa76c, metalness: 1, roughness: 0.36 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xd8d3cb, metalness: 1, roughness: 0.2 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x2d241d, metalness: 0.85, roughness: 0.48 });
  const rubyMat = new THREE.MeshStandardMaterial({ color: 0xb3101f, metalness: 0.15, roughness: 0.06, emissive: 0x5a0009, emissiveIntensity: 0.7, envMapIntensity: 1.6 });

  /* --- geometrie --- */
  const M = 0.05; // modulo: dimensione del dente
  function gearShape(N, { spokes = 0, saw = false, hub = 0.16, rim = 0.13, spokeW = 0.08, hole = 0.045 } = {}) {
    const rp = (M * N) / 2;
    const ra = rp + M * 0.95;
    const rf = rp - M * 1.2;
    const p = TAU / N;
    const s = new THREE.Shape();
    let first = true;
    const P = (r, a) => { const x = r * Math.cos(a); const y = r * Math.sin(a); if (first) { s.moveTo(x, y); first = false; } else s.lineTo(x, y); };
    for (let i = 0; i < N; i++) {
      const a = i * p;
      if (saw) {
        P(rf, a - 0.5 * p); P(rf * 1.01, a - 0.1 * p); P(ra + M * 0.5, a + 0.18 * p); P(ra, a + 0.3 * p); P(rf, a + 0.36 * p);
      } else {
        P(rf, a - 0.5 * p); P(rf, a - 0.27 * p); P(rp, a - 0.2 * p); P(ra, a - 0.12 * p); P(ra, a + 0.12 * p); P(rp, a + 0.2 * p); P(rf, a + 0.27 * p);
      }
    }
    s.closePath();
    const axle = new THREE.Path(); axle.absarc(0, 0, hole, 0, TAU, true); s.holes.push(axle);
    const r1 = hub; const r2 = rf - rim;
    if (spokes && r2 - r1 > 0.1) {
      for (let k = 0; k < spokes; k++) {
        const b0 = (k / spokes) * TAU + 0.3; const b1 = ((k + 1) / spokes) * TAU + 0.3;
        const po = spokeW / 2 / r2; const pi = spokeW / 2 / r1;
        if (b1 - b0 - 2 * pi < 0.15) continue;
        const h = new THREE.Path();
        h.absarc(0, 0, r2, b0 + po, b1 - po, false);
        h.absarc(0, 0, r1, b1 - pi, b0 + pi, true);
        h.closePath();
        s.holes.push(h);
      }
    }
    return s;
  }
  const extrude = (shape, depth, bevel = 0.008) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelSegments: 1, curveSegments: 10 });
    g.translate(0, 0, -depth / 2);
    return g;
  };
  function capsule(a, b, w) {
    const dx = b[0] - a[0]; const dy = b[1] - a[1];
    const ang = Math.atan2(dy, dx);
    const s = new THREE.Shape();
    s.absarc(a[0], a[1], w / 2, ang + Math.PI / 2, ang + Math.PI * 1.5, false);
    s.absarc(b[0], b[1], w / 2, ang - Math.PI / 2, ang + Math.PI / 2, false);
    s.closePath();
    return s;
  }
  const jewelGeo = new THREE.CylinderGeometry(0.07, 0.085, 0.06, 20).rotateX(Math.PI / 2);
  const chatonGeo = new THREE.TorusGeometry(0.11, 0.024, 8, 28);
  function jewel(parent, x, y, z, big = 1) {
    const j = new THREE.Mesh(jewelGeo, rubyMat); j.position.set(x, y, z); j.scale.setScalar(big); parent.add(j);
    const c = new THREE.Mesh(chatonGeo, gold); c.position.set(x, y, z - 0.01); c.scale.setScalar(big); parent.add(c);
    return j;
  }

  /* --- treno: ogni ruota ingrana la precedente (rapporto = denti) --- */
  const specs = [
    { id: 'A', N: 72, pos: [0, 0], spokes: 6, mat: gold, z: 0 },
    { id: 'B', N: 36, parent: 'A', ang: 0, spokes: 5, mat: gold, pinion: 10 },
    { id: 'C', N: 48, parent: 'B', ang: 70, spokes: 5, mat: steel, pinion: 12 },
    { id: 'D', N: 24, parent: 'C', ang: 160, spokes: 4, mat: gold },
    { id: 'E', N: 20, parent: 'D', ang: 180, spokes: 4, mat: steel, saw: true },
    { id: 'F', N: 30, parent: 'A', ang: 200, spokes: 4, mat: goldSat },
    { id: 'G', N: 60, parent: 'B', ang: -80, spokes: 6, mat: goldSat, pinion: 12 },
  ];
  const byId = {};
  specs.forEach((s) => {
    if (s.parent) {
      const p = byId[s.parent];
      const a = (s.ang * Math.PI) / 180;
      const d = (M * (p.N + s.N)) / 2;
      s.alpha = a;
      s.pos = [p.pos[0] + d * Math.cos(a), p.pos[1] + d * Math.sin(a)];
    }
    byId[s.id] = s;
  });
  const balPos = [-1.7, 2.95];
  // baricentro della composizione → il gruppo viene centrato
  const cx = (Math.min(...specs.map((s) => s.pos[0] - (M * s.N) / 2)) + Math.max(...specs.map((s) => s.pos[0] + (M * s.N) / 2))) / 2;
  const cy = (Math.min(...specs.map((s) => s.pos[1] - (M * s.N) / 2), balPos[1] - 1.1) + Math.max(...specs.map((s) => s.pos[1] + (M * s.N) / 2), balPos[1] + 1.1)) / 2;

  const movement = new THREE.Group();
  movement.position.set(-cx, -cy, 0);
  scene.add(movement);
  const W = (x, y, z = 0) => new THREE.Vector3(x - cx, y - cy, z);

  const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
  const parts = []; // { obj, home, off, tilt, a0, a1 }
  function addPart(obj, home, a0, a1, spread = 1) {
    const ang = rnd() * TAU;
    const dist = (6 + rnd() * 6) * spread;
    const off = new THREE.Vector3(Math.cos(ang) * dist, Math.sin(ang) * dist * 0.7, -3 + rnd() * 12);
    const tilt = new THREE.Vector3((rnd() - 0.5) * 2.4, (rnd() - 0.5) * 2.4, (rnd() - 0.5) * 2);
    obj.position.copy(home);
    movement.add(obj);
    parts.push({ obj, home: home.clone(), off, tilt, a0, a1 });
  }

  specs.forEach((s, i) => {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    g.add(spin);
    const wheelMesh = new THREE.Mesh(extrude(gearShape(s.N, { spokes: s.spokes, saw: s.saw }), 0.1), s.mat);
    spin.add(wheelMesh);
    if (s.pinion) {
      const pm2 = new THREE.Mesh(extrude(gearShape(s.pinion, { hole: 0.04 }), 0.2), steel);
      pm2.position.z = 0.15;
      spin.add(pm2);
    }
    // mozzo + rubino (la ruota A è quella del video: rubino grande al centro)
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 32).rotateX(Math.PI / 2), s.id === 'A' ? gold : steel);
    hub.position.z = 0.05;
    spin.add(hub);
    jewel(g, 0, 0, s.pinion ? 0.28 : 0.15, s.id === 'A' ? 1.5 : 1);
    s.group = g; s.spin = spin;
    const home = new THREE.Vector3(s.pos[0], s.pos[1], i % 2 ? 0.02 : 0);
    if (s.id === 'A') { g.position.copy(home); movement.add(g); } else addPart(g, home, 1.2 + i * 0.028, 1.36 + i * 0.028);
  });

  // bilanciere con spirale
  const balance = new THREE.Group();
  const balSpin = new THREE.Group();
  balance.add(balSpin);
  balSpin.add(new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 14, 72), gold));
  for (let k = 0; k < 3; k++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.95, 0.05), gold);
    arm.position.set(Math.cos((k / 3) * TAU) * 0.47, Math.sin((k / 3) * TAU) * 0.47, 0);
    arm.rotation.z = (k / 3) * TAU - Math.PI / 2;
    balSpin.add(arm);
  }
  for (let k = 0; k < 8; k++) {
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 10).rotateX(Math.PI / 2), steel);
    const a = (k / 8) * TAU;
    sc.position.set(Math.cos(a) * 1.03, Math.sin(a) * 1.03, 0);
    balSpin.add(sc);
  }
  class Spiral extends THREE.Curve {
    getPoint(t, target = new THREE.Vector3()) {
      const a = t * 11 * TAU; const r = 0.12 + 0.46 * t;
      return target.set(Math.cos(a) * r, Math.sin(a) * r, 0.09);
    }
  }
  const hair = new THREE.Mesh(new THREE.TubeGeometry(new Spiral(), 700, 0.0075, 4, false), steel);
  balance.add(hair);
  jewel(balance, 0, 0, 0.2, 1.2);
  addPart(balance, W(balPos[0], balPos[1], 0.38).add(new THREE.Vector3(cx, cy, 0)), 1.3, 1.5);

  // platina scheletrata con finestre sotto le ruote
  const plateR = 5.15;
  const plateShape = new THREE.Shape();
  plateShape.absarc(cx, cy, plateR, 0, TAU, false);
  specs.forEach((s) => { const h = new THREE.Path(); h.absarc(s.pos[0], s.pos[1], ((M * s.N) / 2) * 0.78, 0, TAU, true); plateShape.holes.push(h); });
  { const h = new THREE.Path(); h.absarc(balPos[0], balPos[1], 0.82, 0, TAU, true); plateShape.holes.push(h); }
  const plate = new THREE.Mesh(extrude(plateShape, 0.14, 0.02), plateMat);
  addPart(plate, new THREE.Vector3(0, 0, -0.32), 1.28, 1.52, 0.4);
  parts[parts.length - 1].off.set(0, 0, -9);

  // ponti satinati con rubini e viti
  const screwGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.05, 16).rotateX(Math.PI / 2);
  // ponti ad arco concentrici (geometria circolare) + ponte del bilanciere
  const arcShape = (r, w, a0, a1) => {
    const sh = new THREE.Shape();
    sh.absarc(cx, cy, r + w / 2, a0, a1, false);
    sh.absarc(Math.cos(a1) * r + cx, Math.sin(a1) * r + cy, w / 2, a1, a1 + Math.PI, false);
    sh.absarc(cx, cy, r - w / 2, a1, a0, true);
    sh.absarc(Math.cos(a0) * r + cx, Math.sin(a0) * r + cy, w / 2, a0 + Math.PI, a0 + TAU, false);
    sh.closePath();
    return sh;
  };
  const D2R = Math.PI / 180;
  const bridges = [
    { shape: arcShape(4.5, 0.42, 205 * D2R, 300 * D2R), ends: [205, 252, 300].map((d) => [cx + Math.cos(d * D2R) * 4.5, cy + Math.sin(d * D2R) * 4.5]) },
    { shape: arcShape(4.5, 0.42, -18 * D2R, 72 * D2R), ends: [-18, 27, 72].map((d) => [cx + Math.cos(d * D2R) * 4.5, cy + Math.sin(d * D2R) * 4.5]) },
    { shape: capsule(balPos, [balPos[0] - 1.45, balPos[1] - 1.35], 0.36), ends: [balPos, [balPos[0] - 1.45, balPos[1] - 1.35]] },
  ];
  bridges.forEach(({ shape, ends }, k) => {
    const bg = new THREE.Group();
    bg.add(new THREE.Mesh(extrude(shape, 0.09, 0.012), goldSat));
    ends.forEach(([ex, ey], j) => {
      if (j % 2 === 1 && ends.length === 3) { jewel(bg, ex, ey, 0.07, 1.1); return; }
      const scw = new THREE.Mesh(screwGeo, steel); scw.position.set(ex, ey, 0.06); bg.add(scw);
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.02), plateMat); slot.position.set(ex, ey, 0.09); slot.rotation.z = k + j; bg.add(slot);
    });
    addPart(bg, new THREE.Vector3(0, 0, 0.62), 1.42 + k * 0.03, 1.6 + k * 0.03, 0.5);
    { const a = rnd() * TAU; const d = 12 + rnd() * 5; parts[parts.length - 1].off.set(Math.cos(a) * d, Math.sin(a) * d * 0.8, -2 + rnd() * 4); }
  });

  /* --- cassa, quadrante, lancette, vetro: l'orologio si chiude intorno --- */
  const Rc = 5.6;
  const caseG = new THREE.Group();
  scene.add(caseG);
  const halfGeo = new THREE.TorusGeometry(Rc, 0.36, 28, 140, Math.PI);
  const caseTop = new THREE.Mesh(halfGeo, gold);
  const caseBot = new THREE.Mesh(halfGeo, gold);
  caseBot.rotation.z = Math.PI;
  const crownM = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.6, 36, 1), goldSat);
  crownM.rotation.z = Math.PI / 2;
  crownM.position.set(Rc + 0.55, 0, 0);
  caseTop.add(crownM);
  caseG.add(caseTop, caseBot);
  const tickGeo = new THREE.BoxGeometry(0.06, 0.34, 0.04);
  const tickMat = new THREE.MeshStandardMaterial({ color: 0xefe3c8, metalness: 1, roughness: 0.2, transparent: true, opacity: 0 });
  const dialTicks = new THREE.InstancedMesh(tickGeo, tickMat, 60);
  const tmp = new THREE.Object3D();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU;
    const major = i % 5 === 0;
    tmp.position.set(Math.cos(a) * (Rc - 0.62), Math.sin(a) * (Rc - 0.62), 0.9);
    tmp.rotation.set(0, 0, a - Math.PI / 2);
    tmp.scale.set(major ? 1.5 : 1, major ? 1.7 : 1, 1);
    tmp.updateMatrix();
    dialTicks.setMatrixAt(i, tmp.matrix);
  }
  caseG.add(dialTicks);
  const handMat = new THREE.MeshStandardMaterial({ color: 0xf2dcb0, metalness: 1, roughness: 0.18, transparent: true, opacity: 0 });
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.7, 0.05).translate(0, 1.15, 0), handMat);
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.2, 0.05).translate(0, 1.9, 0), handMat);
  hourHand.position.z = 1.0; minHand.position.z = 1.06;
  const capJ = new THREE.Mesh(jewelGeo, rubyMat); capJ.position.z = 1.12; capJ.scale.setScalar(1.6);
  const hands = new THREE.Group();
  hands.add(hourHand, minHand, capJ);
  caseG.add(hands);
  const thetaM = 0.5;
  const Rs = (Rc + 0.15) / Math.sin(thetaM);
  const crystalGeo = new THREE.SphereGeometry(Rs, 72, 10, 0, TAU, 0, thetaM).rotateX(Math.PI / 2).translate(0, 0, -Rs * Math.cos(thetaM));
  const crystalMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0, depthWrite: false, envMapIntensity: 2.2 });
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.z = 0.55;
  crystal.scale.z = 0.55;
  caseG.add(crystal);

  /* --- particelle: polvere d'oro (shader) + viti microscopiche --- */
  const dustN = isMobile ? 520 : 1600;
  const dg = new THREE.BufferGeometry();
  const dpos = new Float32Array(dustN * 3);
  const dseed = new Float32Array(dustN);
  for (let i = 0; i < dustN; i++) {
    dpos[i * 3] = (rnd() - 0.5) * 30;
    dpos[i * 3 + 1] = (rnd() - 0.5) * 22;
    dpos[i * 3 + 2] = -12 + rnd() * 60;
    dseed[i] = rnd();
  }
  dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  dg.setAttribute('aSeed', new THREE.BufferAttribute(dseed, 1));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uOpacity: { value: 1 }, uColor: { value: new THREE.Color(0xf0cf92) } },
    vertexShader: `
      attribute float aSeed; uniform float uTime; uniform float uPR; varying float vTw;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.25 + aSeed * 31.0) * 0.35;
        p.y += cos(uTime * 0.21 + aSeed * 17.0) * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        vTw = 0.25 + 0.75 * pow(0.5 + 0.5 * sin(uTime * (0.8 + aSeed * 2.6) + aSeed * 60.0), 4.0);
        gl_PointSize = min(42.0, (1.5 + aSeed * aSeed * 7.0) * uPR * (16.0 / max(0.5, -mv.z)));
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity; varying float vTw;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d); a *= a;
        gl_FragColor = vec4(uColor * (0.8 + vTw), a * vTw * uOpacity);
      }`,
  });
  const dust = new THREE.Points(dg, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);

  const screwN = isMobile ? 22 : 66;
  const screwProfile = [[0, 0.08], [0.07, 0.08], [0.078, 0.065], [0.075, 0.045], [0.026, 0.045], [0.026, -0.14], [0.012, -0.16], [0, -0.16]].map(([x, y]) => new THREE.Vector2(x, y));
  const floating = new THREE.InstancedMesh(new THREE.LatheGeometry(screwProfile, 14), steel, screwN);
  const fl = [];
  for (let i = 0; i < screwN; i++) {
    fl.push({
      p: new THREE.Vector3((rnd() - 0.5) * 24, (rnd() - 0.5) * 16, -6 + rnd() * 40),
      ax: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(),
      sp: 0.3 + rnd() * 1.2, ph: rnd() * TAU, s: 0.9 + rnd() * 1.6,
    });
  }
  floating.frustumCulled = false;
  scene.add(floating);
  const q = new THREE.Quaternion();
  const sc3 = new THREE.Vector3();
  const mat4 = new THREE.Matrix4();

  /* --- luci dinamiche --- */
  scene.add(new THREE.HemisphereLight(0x3a2a1c, 0x000000, 0.5));
  const key = new THREE.DirectionalLight(0xffe1b4, 2.6);
  scene.add(key);
  const rim = new THREE.PointLight(0xffc58a, 3, 0, 0);
  rim.position.set(-7, 5, -3);
  scene.add(rim);
  const rubyL = new THREE.PointLight(0xff1c30, 0, 9, 1.2);
  scene.add(rubyL);

  /* --- camera: chiavi sullo scroll S (0-1 polvere, 1-2 movimento) --- */
  const A = W(...byId.A.pos);
  const E = W(...byId.E.pos);
  const Bw = W(...balPos);
  const keys = [
    { s: 0, p: [0, 0, 46], t: [0, 0, 0] },
    { s: 0.6, p: [0.6, -0.5, 30], t: [0, 0, 0] },
    { s: 1.0, p: [A.x + 1.5, A.y - 2.1, 4.9], t: [A.x, A.y, 0] },
    { s: 1.25, p: [-3.8, -4.6, 2.2], t: [0.6, 0.6, 0] },
    { s: 1.5, p: [E.x + 1.6, E.y - 5.2, 6.2], t: [(E.x + Bw.x) / 2 + 0.3, (E.y + Bw.y) / 2 - 0.5, 0] },
    { s: 1.75, p: [0.5, -4.8, 12], t: [0, 0, 0] },
    { s: 2.0, p: [0, -0.3, 24.5], t: [0, 0, 0.4] },
  ];
  const pCurve = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.p)), false, 'centripetal');
  const tCurve = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.t)), false, 'centripetal');
  const camP = new THREE.Vector3();
  const camT = new THREE.Vector3();
  const shift = new THREE.Vector3();
  function camAt(S) {
    let i = 0;
    while (i < keys.length - 2 && S > keys[i + 1].s) i++;
    const f = clamp01((S - keys[i].s) / (keys[i + 1].s - keys[i].s));
    const u = (i + f) / (keys.length - 1);
    pCurve.getPoint(u, camP);
    tCurve.getPoint(u, camT);
  }
  let fac = 1;
  let shiftBase = new THREE.Vector3();
  function onResize(w, h) {
    const asp = w / h;
    fac = asp < 1 ? Math.min(2.4, 1.08 / asp) : asp < 1.35 ? 1.18 : 1;
    // l'orologio finale lascia spazio al testo: a destra su desktop, in alto su mobile
    shiftBase = asp < 1 ? new THREE.Vector3(0, -4.4, 0) : new THREE.Vector3(-3.4, 0, 0);
    dustMat.uniforms.uPR.value = renderer.getPixelRatio();
  }
  onResize(window.innerWidth, window.innerHeight);
  st.onResize(onResize);

  /* --- motore degli ingranaggi --- */
  const ratioE = byId.A.N / byId.E.N;           // la scappamento gira 3,6 volte più veloce di A
  const step0 = (TAU / byId.E.N / 2) / ratioE;  // uno scatto dello scappamento, riportato su A
  const backOut = (x) => { const c1 = 1.70158; const c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
  let drive = 0;
  let Ss = sceneS;
  let Sprev = Ss;

  st.onFrame((t, dt, pointer) => {
    if (!stageOn) return; // scena spenta: nessun calcolo
    // S segue lo scroll con un filo d'inerzia; la differenza fa girare il treno avanti o indietro
    Ss += (sceneS - Ss) * (1 - Math.exp(-dt * 5));
    const dS = Ss - Sprev;
    Sprev = Ss;
    if (!RM) {
      drive += dt * (0.12 + energy * 1.6) + dS * 7;
      energy *= Math.exp(-dt * 0.32);
    }
    reserve.style.strokeDashoffset = (213.6 * (1 - Math.min(1, energy / 4))).toFixed(1);
    const x = drive / step0;
    const fl0 = Math.floor(x);
    const fr = x - fl0;
    const qa = (fl0 + (fr < 0.3 ? backOut(fr / 0.3) : 1)) * step0;
    const beat = 1 - Math.min(1, fr / 0.3);

    // rotazioni ingranate: θc = α + π − π/Nc − (θp − α)·Np/Nc
    specs.forEach((s) => {
      if (!s.parent) s.theta = qa;
      else { const p = byId[s.parent]; s.theta = s.alpha + Math.PI - Math.PI / s.N - (p.theta - s.alpha) * (p.N / s.N); }
      s.spin.rotation.z = s.theta;
    });
    balSpin.rotation.z = Math.cos(Math.PI * x) * 2.1;
    hair.rotation.z = balSpin.rotation.z * 0.35;
    hair.scale.setScalar(1 + Math.sin(Math.PI * x) * 0.04);

    // assemblaggio (morphing esploso → montato)
    parts.forEach((pt) => {
      const a = RM ? 1 : smooth(pt.a0, pt.a1, Ss);
      const k = 1 - a;
      pt.obj.position.set(pt.home.x + pt.off.x * k, pt.home.y + pt.off.y * k, pt.home.z + pt.off.z * k);
      pt.obj.rotation.set(pt.tilt.x * k, pt.tilt.y * k, pt.tilt.z * k);
    });

    // cassa che si chiude, quadrante che emerge, vetro che si solidifica
    const c = smooth(1.74, 1.92, Ss);
    caseTop.position.set(0, 9 * (1 - c), 0.25);
    caseBot.position.set(0, -9 * (1 - c), 0.25);
    caseTop.rotation.x = (1 - c) * 1.3;
    caseBot.rotation.x = -(1 - c) * 1.3;
    caseG.visible = c > 0.001;
    const dq = smooth(1.82, 1.96, Ss);
    tickMat.opacity = dq; handMat.opacity = dq;
    dialTicks.scale.setScalar(0.7 + 0.3 * dq);
    hands.visible = dq > 0.01;
    const now = new Date();
    const mins = now.getMinutes() + now.getSeconds() / 60;
    minHand.rotation.z = -(mins / 60) * TAU;
    hourHand.rotation.z = -(((now.getHours() % 12) + mins / 60) / 12) * TAU;
    crystalMat.opacity = smooth(1.86, 2.0, Ss) * 0.2;
    crystal.visible = crystalMat.opacity > 0.001;

    // polvere e viti
    dustMat.uniforms.uTime.value = t;
    dustMat.uniforms.uOpacity.value = 1 - smooth(1.55, 1.95, Ss) * 0.55;
    fl.forEach((f, i) => {
      q.setFromAxisAngle(f.ax, t * f.sp + f.ph + drive * 0.5);
      sc3.setScalar(f.s);
      const y = f.p.y + Math.sin(t * 0.4 + f.ph) * 0.4;
      mat4.compose(camP.set(f.p.x, y, f.p.z), q, sc3);
      floating.setMatrixAt(i, mat4);
    });
    floating.instanceMatrix.needsUpdate = true;

    // camera lungo il percorso + parallax del puntatore + rollio di 90° all'ingresso del movimento
    camAt(Ss);
    const sh = smooth(1.55, 1.92, Ss);
    shift.copy(shiftBase).multiplyScalar(sh);
    camP.sub(camT).multiplyScalar(lerp(1, fac, smooth(0.55, 1.0, Ss))).add(camT);
    camP.add(shift); camT.add(shift);
    if (!RM) { camP.x += pointer.sx * 0.45; camP.y += pointer.sy * 0.3; }
    camera.position.copy(camP);
    camera.lookAt(camT);
    camera.rotateZ((Math.PI / 2) * (1 - smooth(0.8, 1.1, Ss)));

    // luci: la key ruota intorno al meccanismo, il rubino pulsa a ogni scatto
    const la = Ss * 1.4 + pointer.sx * 0.4;
    key.position.set(Math.cos(la) * 8, 5 + Math.sin(la) * 3, 8);
    key.intensity = 0.5 + 2.3 * smooth(0.6, 1.0, Ss);
    rim.intensity = 1 + 2.5 * smooth(1.2, 1.6, Ss);
    rubyL.position.set(E.x, E.y, 1.2);
    rubyL.intensity = (0.4 + beat * 2.2) * smooth(1.3, 1.5, Ss);
  });

  return st;
}

/* ------------------------------------------------------------------ */
/* Accensione/spegnimento della scena e progress S                      */
/* ------------------------------------------------------------------ */
function setStage(on) {
  if (!stage) return;
  stageOn = on;
  stage.renderer.domElement.style.visibility = on ? 'visible' : 'hidden';
  stage.setActive(on);
}
if (stage) {
  if (!RM) {
    gsap.ticker.add(() => { sceneS = s2p + mp; });
    ScrollTrigger.create({
      start: () => heroST.start + 0.86 * (heroST.end - heroST.start),
      end: () => complST.start + 0.16 * (complST.end - complST.start),
      onToggle: (self) => setStage(self.isActive),
    });
  } else {
    ScrollTrigger.create({ trigger: '#movimento', start: 'top bottom', end: 'bottom top', onToggle: (self) => setStage(self.isActive) });
  }
}

/* ------------------------------------------------------------------ */
/* Avvio: loader → intro (entro 2 s: iride, wordmark, tacche, video)   */
/* ------------------------------------------------------------------ */
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: updateNav });
ScrollTrigger.addEventListener('refresh', () => { computeTops(); updateNav(); });

/* ------------------------------------------------------------------ */
/* Ingressi delle sezioni: etichette che scattano lettera per lettera  */
/* come la lancetta dei secondi, iride sull'anatomia, testi a maschera */
/* ------------------------------------------------------------------ */
function tickType(el, delay = 0) {
  if (!el || RM || el.querySelector('*')) return;
  const text = el.dataset.text || (el.dataset.text = el.textContent);
  const st = { n: 0 };
  el.textContent = '';
  gsap.to(st, {
    n: text.length, delay, duration: Math.min(1.4, text.length / 16), ease: `steps(${text.length})`,
    onUpdate: () => { el.textContent = text.slice(0, Math.round(st.n)); },
    onComplete: () => { el.textContent = text; },
  });
}
if (!RM) {
  $$('.second__copy .eyebrow, .compl__head .eyebrow, .anat__sheet .eyebrow, .finale__copy .eyebrow, .compl__note, .anat__sheet .note').forEach((el) => {
    const text = el.textContent;
    el.dataset.text = text;
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => tickType(el) });
  });
  gsap.fromTo('.anat__stage', { clipPath: 'circle(0% at 50% 50%)' }, {
    clipPath: 'circle(75% at 50% 50%)', duration: 1.8, ease: 'expo.inOut',
    scrollTrigger: { trigger: '.anat__stage', start: 'top 80%' },
  });
  gsap.from('.anat__stage .anat__base, .anat__stage .anat__lit', { scale: 1.18, duration: 2.4, ease: 'expo.out', scrollTrigger: { trigger: '.anat__stage', start: 'top 80%' } });
  const lead = splitText($('.anat__lead'), 'words');
  gsap.from(lead, { yPercent: 110, duration: 0.9, ease: 'power3.out', stagger: 0.035, scrollTrigger: { trigger: '.anat__lead', start: 'top 88%' } });
}
// sezioni a scorrimento libero: ogni riga di testo si spegne prima di arrivare sotto la testata
// con riduzione del movimento tutta la pagina scorre libera: la guardia vale per ogni blocco di testo (solo opacità)
headGuard(RM
  ? $$('main :is(h1, h2, h3, p, .roman, .btn)').filter((el) => !el.closest('.anat__card')).concat($$('.spec > div, .anat__card'))
  : $$('.anat__sheet .eyebrow, #anat-title, .anat__lead, .spec > div, .anat__sheet .note, .anat__card, .finale__copy .eyebrow, #finale-title'));

/* pulsante musica: nella testata su desktop, piccolo quadrante fisso su mobile */
const soundBtn = soundButton(music, { mount: isMobile ? null : $('.top__right'), label: 'Musica' });
if (!isMobile) $('.top__right').prepend(soundBtn);

gsap.set(['.top', '.dial', soundBtn], { autoAlpha: 0 });
gsap.set(['.hero__kicker', '.hero__sub', '.hud', cue], { autoAlpha: 0 });
gsap.set(wmLetters.map((l) => l.firstChild), { yPercent: -110 });
gsap.set(heroTicks, { opacity: 0 });
if (lenis) lenis.stop();

/** Uscita: le lancette corrono, le tacche si spargono, l'iride si chiude sull'ingranaggio; poi l'intro della hero. */
function exitTimeline() {
  const tl = gsap.timeline({ paused: true });
  if (RM) {
    tl.to(loader, { autoAlpha: 0, duration: 0.4 })
      .set([...wmLetters.map((l) => l.firstChild), '.hero__kicker', '.hero__sub', '.top', '.dial', soundBtn], { autoAlpha: 1, yPercent: 0 })
      .set(heroTicks, { opacity: 1 });
    return tl;
  }
  tl.to(['.loader__enter > *', '.loader__label'], { y: 20, autoAlpha: 0, duration: 0.4, ease: 'power2.in', stagger: 0.05 }, 0)
    .to(loaderWord, { yPercent: 120, autoAlpha: 0, duration: 0.6, ease: 'power3.in', stagger: { each: 0.04, from: 'random' } }, 0)
    .to('.loader__num', { scale: 0.6, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 0.05)
    .to(gearEl, { rotation: '+=220', duration: 1.3, ease: 'expo.inOut', svgOrigin: '0 0' }, 0)
    .to(loaderTicks, { opacity: 0, duration: 0.3, stagger: { each: 0.008, from: 'start' } }, 0.2)
    .to('.loader__dial', { rotation: 90, scale: 1.4, duration: 1, ease: 'expo.inOut' }, 0.35)
    .to(loader, { clipPath: 'circle(0% at 50% 50%)', duration: 1.05, ease: 'expo.inOut' }, 0.35)
    .to(wmLetters.map((l) => l.firstChild), { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: { each: 0.07, from: 'random' } }, 0.8)
    .to(heroTicks, { opacity: 1, duration: 0.25, stagger: 0.008 }, 0.7)
    .fromTo('.hero__ring', { scale: 1.15 }, { scale: 1, duration: 1.8, ease: 'expo.out' }, 0.65)
    .to({}, { duration: 1.6, ease: 'power2.out', onUpdate() { introK = this.ratio; } }, 0.65)
    .to(['.hero__sub', '.hero__kicker'], { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.15, ease: 'power3.out' }, 1.25)
    .fromTo('.hud', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 1.45)
    .fromTo(['.top', '.dial', soundBtn], { autoAlpha: 0, y: (i) => (i === 0 ? -16 : 16) }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1 }, 1.35)
    .to(cue, { autoAlpha: 1, duration: 0.8 }, 1.85);
  return tl;
}

/* AVVIO: preload → porta d'ingresso → uscita → HD in background */
(async () => {
  const urls = await loadAll();
  if (!RM) {
    video.src = urls.get(VIDEO_SRC) || VIDEO_SRC;
    video.load();
    await new Promise((r) => { if (video.readyState >= 2) r(); else { video.addEventListener('loadeddata', r, { once: true }); setTimeout(r, 3000); } });
  }
  setLoad(1);
  gsap.to('.loader__log', { autoAlpha: 0, duration: RM ? 0 : 0.35 });
  await new Promise((r) => setTimeout(r, RM ? 0 : 450));
  await enterGate({ loader, track: music });
  root.classList.add('is-ready');
  if (lenis) lenis.start();
  await exitLoader(loader, { timeline: exitTimeline() });
  if (!RM) upgradeVideo(video, VIDEO_HD);
})();
