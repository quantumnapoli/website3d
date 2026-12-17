// VERTEX — Building the Impossible. Regia: lo scroll è il cantiere.
// Hero video scrubbato (terreno → torre accesa) · manifesto con polvere 3D · torre Three.js che si costruisce
// · capacità in orizzontale · metodo · modello interattivo · coronamento. Altimetro laterale come navigazione.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, reducedMotion, isMobile,
  webglAvailable, noWebGLFallback, mediaReady, autoReveal,
} from './_shared/engine/core.js';
import { preload, soundtrack, soundButton, enterGate, exitLoader, upgradeVideo, env } from './_shared/engine/experience.js';
import { createWorld, createDustField, H, radiusAt } from './tower.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const sm = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const pad = (n, l = 2) => String(n).padStart(l, '0');
const finePointer = window.matchMedia('(pointer: fine)').matches && !isMobile;
const spacerOf = (el) => (el.parentElement && el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el);

if (reducedMotion) html.classList.add('rm');
ScrollTrigger.config({ ignoreMobileResize: true });
const lenis = smoothScroll();

/* ============================== split helpers ============================== */
function srText(el, text) {
  const sr = document.createElement('span');
  sr.className = 'sr-only'; sr.textContent = text;
  const vis = document.createElement('span');
  vis.setAttribute('aria-hidden', 'true');
  el.textContent = '';
  el.append(sr, vis);
  return vis;
}
// lettere per parola (titolo hero)
function splitChars(el) {
  const vis = srText(el, el.textContent);
  const text = el.querySelector('.sr-only').textContent;
  const chars = [];
  text.split(/(\s+)/).forEach((w) => {
    if (!w) return;
    if (/^\s+$/.test(w)) { vis.appendChild(document.createTextNode(' ')); return; }
    const ww = document.createElement('span'); ww.className = 'ch-w';
    [...w].forEach((c) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; ww.appendChild(s); chars.push(s); });
    vis.appendChild(ww);
  });
  return chars;
}
// parole con maschera, conserva gli <em> come parole evidenziate (006 paragraph highlight)
function splitWords(p) {
  const nodes = [...p.childNodes];
  const text = p.textContent;
  const vis = srText(p, text);
  const words = [];
  nodes.forEach((n) => {
    const hl = n.nodeType === 1;
    n.textContent.split(/(\s+)/).forEach((w) => {
      if (!w) return;
      if (/^\s+$/.test(w)) { vis.appendChild(document.createTextNode(' ')); return; }
      const o = document.createElement('span'); o.className = 'mw' + (hl ? ' hl' : '');
      const i = document.createElement('span'); i.textContent = w;
      o.appendChild(i); vis.appendChild(o); words.push(i);
    });
  });
  return words;
}
// 046 letter shuffle: lettere mascherate che compaiono in ordine casuale
function prepShuffle(el) {
  const vis = srText(el, el.textContent.trim());
  const text = el.querySelector('.sr-only').textContent;
  const letters = [];
  text.split(' ').forEach((w, wi, arr) => {
    const ww = document.createElement('span'); ww.className = 'ch-w';
    [...w].forEach((c) => { const o = document.createElement('span'); o.className = 'sl'; const i = document.createElement('span'); i.textContent = c; o.appendChild(i); ww.appendChild(o); letters.push(i); });
    vis.appendChild(ww);
    if (wi < arr.length - 1) vis.appendChild(document.createTextNode(' '));
  });
  el._letters = letters;
  return letters;
}
function shuffled(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function shuffleIn(el, { delay = 0, stagger = 0.04 } = {}) {
  const L = el._letters || prepShuffle(el);
  if (reducedMotion) { gsap.set(L, { yPercent: 0 }); return; }
  gsap.fromTo(shuffled(L), { yPercent: 110 }, { yPercent: 0, duration: 0.55, ease: 'power4.out', stagger, delay, overwrite: true });
}

/* ============================== loader: rilievo del lotto ============================== */
// Il disegno tecnico della torre si traccia dal basso con l'avanzamento REALE dei byte (video hero + poster HD),
// il contatore dei piani sale 00 → 64, poi la porta d'ingresso (musica / silenzio) e la terra che si apre.
const loader = $('.loader');
const pctEl = $('.loader__pct');
const floorEl = $('.loader__floor');
const quotaEl = $('.loader__quota');
const barEl = $('.loader__bar i');
const scanEl = $('.loader__scan');
const drawEl = $('.loader__draw');
const bp = $('.loader__bp');
const video = $('.hero__video');
const portrait = innerWidth / innerHeight < 1;
const HERO_SRC = portrait ? 'media/hero-mobile.mp4' : 'media/hero.mp4';
const HERO_HD = portrait ? 'media/hd/hero-mobile.mp4' : 'media/hd/hero.mp4';
const POSTER_HD = portrait ? 'media/hd/hero-mobile-poster.jpg' : 'media/hd/hero-poster.jpg';
const music = soundtrack('media/music.mp3', { volume: 0.45, key: 'vertex-sound' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const metersL = (v) => (v >= 0 ? '+' : '') + v.toFixed(1).replace('.', ',') + ' m';

// blueprint SVG: profilo della torre (base svasata), solai, diagrid, quota laterale, coronamento
const bpParts = [];
{
  const NS = 'http://www.w3.org/2000/svg';
  const GY = 240, TOP = 0;
  const rAt = (h) => 21 + 13 * Math.exp(-h / 34) - 0.012 * h; // semilarghezza in prospetto, più larga alla base
  const add = (tag, attrs, a, b) => {
    const el = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    if (tag !== 'text') { el.setAttribute('pathLength', '1'); el.style.strokeDasharray = '1'; el.style.strokeDashoffset = '1'; }
    else el.style.opacity = '0';
    bp.appendChild(el);
    bpParts.push({ el, a, b, text: tag === 'text' });
    return el;
  };
  const span = 0.86, off = 0.06; // finestra di avanzamento in cui sale la torre
  const at = (h) => off + span * (h / (GY - TOP));
  add('path', { d: `M-68 ${GY} H68`, class: 'bp-ground' }, 0, 0.07);
  add('path', { d: `M-64 ${GY + 6} V${GY + 12} M64 ${GY + 6} V${GY + 12}`, class: 'bp-dim' }, 0.03, 0.08);
  const side = (sg) => { let d = ''; for (let h = 0; h <= 240; h += 6) d += (h ? ' L' : 'M') + (sg * rAt(h)).toFixed(2) + ' ' + (GY - h); return d; };
  add('path', { d: side(-1), class: 'bp-out' }, off, off + span);
  add('path', { d: side(1), class: 'bp-out' }, off, off + span);
  for (let i = 1; i <= 16; i++) {
    const h = i * 15, r = rAt(h);
    add('path', { d: `M${(-r).toFixed(2)} ${GY - h} H${r.toFixed(2)}`, class: 'bp-fl' }, at(h) - 0.02, at(h) + 0.015);
  }
  for (let k = 0; k < 8; k++) {
    const hb = k * 30, ht = hb + 30;
    const rb = rAt(hb), rt = rAt(ht);
    const sh = (k % 2) * 0.25;
    let d = '';
    for (let u = -1; u <= 1.001; u += 0.5) {
      const ub = Math.max(-1, Math.min(1, u - sh));
      [0.5, -0.5].forEach((du) => {
        const ut = ub + du;
        if (ut < -1.001 || ut > 1.001) return;
        d += `M${(ub * rb).toFixed(2)} ${GY - hb} L${(ut * rt).toFixed(2)} ${GY - ht} `;
      });
    }
    add('path', { d, class: 'bp-dg' }, at(hb) + 0.01, at(ht) + 0.02);
  }
  add('path', { d: `M-9 ${TOP - 2} H9 M0 ${TOP - 2} V${TOP - 12}`, class: 'bp-ground' }, 0.92, 0.99);
  add('path', { d: `M52 ${GY} H60`, class: 'bp-dim' }, 0.02, 0.05);
  add('path', { d: `M56 ${GY} V${TOP}`, class: 'bp-dim' }, off, off + span);
  add('path', { d: `M52 ${TOP} H60`, class: 'bp-dim' }, 0.92, 0.96);
  add('text', { x: 50, y: TOP - 6, 'text-anchor': 'end' }, 0.9, 1).textContent = '+268,80';
  add('text', { x: -66, y: GY + 12 }, 0.02, 0.1).textContent = '±0,00';
}
const shown = { v: 0 };
let lastPct = -1;
function renderLoad() {
  const v = shown.v;
  const pct = Math.round(v * 100);
  if (pct !== lastPct) { lastPct = pct; pctEl.textContent = pad(pct, 3); floorEl.textContent = pad(Math.round(v * 64)); }
  quotaEl.textContent = metersL(v * 268.8);
  barEl.style.transform = `scaleX(${v.toFixed(4)})`;
  const hf = clamp01((v - 0.06) / 0.86); // la scansione segue il piano in costruzione (suolo a 14/268 dal fondo)
  scanEl.style.transform = `translateY(${(-((14 + hf * 240) / 268) * drawEl.clientHeight).toFixed(1)}px)`;
  bpParts.forEach((p) => {
    const f = clamp01((v - p.a) / (p.b - p.a));
    if (p.text) p.el.style.opacity = f.toFixed(3);
    else p.el.style.strokeDashoffset = (1 - f).toFixed(4);
  });
}
function setLoad(p) {
  gsap.to(shown, { v: p, duration: reducedMotion ? 0.01 : 0.6, ease: 'power2.out', overwrite: true, onUpdate: renderLoad });
}
renderLoad();
// micro-animazione di marca: le lettere di VERTEX salgono dalla linea di suolo in ordine sparso
if (!reducedMotion) {
  gsap.from(shuffled($$('.loader__brand span')), { yPercent: 112, duration: 0.9, ease: 'expo.out', stagger: 0.07, delay: 0.1 });
  gsap.from('.loader__kick, .loader__read > div, .loader__bar, .loader__corner', { autoAlpha: 0, y: 10, duration: 0.6, stagger: 0.06, ease: 'power3.out', delay: 0.3 });
  gsap.from('.loader__reg', { scale: 0, rotation: 90, duration: 0.8, stagger: 0.05, ease: 'back.out(2)', delay: 0.15 });
}
// chi scorre durante il caricamento non sposta la pagina sotto il loader (i test automatici scorrono liberi)
if (lenis && !env.automated) lenis.stop();

/* ============================== HERO ============================== */
const heroChars = $$('.hero__title [data-chars]').flatMap(splitChars);
let heroST = null;
let heroP = 0;
const hudTime = $('.hud-time'), hudQuota = $('.hud-quota'), hudProg = $('.hud-prog');
const clock = (p) => { const m = Math.round(348 + clamp01(p) * (1181 - 348)); return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
const meters = (v) => (v >= 0 ? '+' : '') + v.toFixed(1).replace('.', ',') + ' m';

// Il video occupa la parte VP della sezione pinnata; il resto è una pausa sull'ultimo fotogramma e il passaggio
// al manifesto. Le fasi del video (0-0.17 / 0.17-0.42 / 0.42-0.75 / 0.75-1) sono in "tempo video" e si scalano con VP.
const VP = 0.86;
const HERO_LEN = isMobile ? 800 : 900; // vh di scroll per la hero (prima 500: il video scorreva troppo in fretta)
const vt = (x) => x * VP; // da tempo video (0..1) a progresso della sezione
const laser = $('.hero__laser'), laserRead = $('.hero__laser-read');
const heroNum = $('.hero__num');
let heroPhase = 0;
if (!reducedMotion) prepShuffle(heroNum);
function setHeroPhase(i) {
  if (i === heroPhase || !heroNum._letters) return;
  heroPhase = i;
  heroNum._letters.forEach((l, k) => { l.textContent = pad(i)[k]; });
  shuffleIn(heroNum, { stagger: 0.07 });
}

if (!reducedMotion) {
  const caps = $$('.cap');
  const segs = $$('.ph i');
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '#hero', start: 'top top', end: '+=' + HERO_LEN + '%', pin: true, scrub: true,
      onUpdate: (s) => {
        heroP = s.progress;
        const v = clamp01(heroP / VP);
        hudTime.textContent = clock(v / 0.95);
        const q = sm(0.42, 0.75, v);
        hudQuota.textContent = meters(q * 268.8);
        hudProg.textContent = pad(Math.round(v * 100), 3) + ' %';
        laser.style.setProperty('--lz', q.toFixed(4));
        laserRead.textContent = meters(q * 268.8).replace(' m', '') + ' m';
        setHeroPhase(v < 0.17 ? 0 : v < 0.42 ? 1 : v < 0.75 ? 2 : 3);
      },
    },
  });
  heroST = tl.scrollTrigger;
  tl.to('.hero__hint', { autoAlpha: 0, duration: 0.02 }, 0.01)
    .to('.hero__kicker', { autoAlpha: 0, y: -12, duration: 0.025 }, 0.03)
    .to('.hero__title .ln', { yPercent: 115, ease: 'power2.in', duration: 0.035, stagger: 0.008 }, 0.03)
    .to('.hero__title-mask', { autoAlpha: 0, duration: 0.01 }, 0.075)
    // push-in lento della "camera" sul video, poi un leggero respiro sul finale
    .fromTo('.hero__video', { scale: 1 }, { scale: 1.1, duration: VP, ease: 'power1.inOut' }, 0)
    .to('.hero__video', { scale: 1.04, duration: 0.04, ease: 'power2.out' }, VP);
  const win = [[0.095, 0.15], [0.175, 0.395], [0.425, 0.72], [0.755, 0.985]];
  caps.forEach((c, i) => {
    const [a, b] = win[i];
    const kids = [$('.cap__n', c), $('h2', c), $('p', c)];
    tl.set(c, { autoAlpha: 1 }, vt(a))
      .fromTo(kids, { clipPath: 'inset(0% 0% 100% 0%)', y: 40 }, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 0.022, stagger: 0.006, ease: 'power3.out' }, vt(a));
    tl.to(kids, { clipPath: 'inset(0% 0% 0% 100%)', x: 24, duration: 0.016, stagger: 0.004, ease: 'power2.in' }, i === 3 ? 0.885 : vt(b))
      .set(c, { autoAlpha: 0 }, (i === 3 ? 0.885 : vt(b)) + 0.03);
  });
  [[0, 0.17], [0.17, 0.42], [0.42, 0.75], [0.75, 1]].forEach(([a, b], i) => tl.fromTo(segs[i], { scaleX: 0 }, { scaleX: 1, duration: vt(b - a) }, vt(a)));
  // livella laser: compare con l'elevazione, sale con la torre, si spegne al crepuscolo
  tl.to(laser, { opacity: 1, duration: 0.015 }, vt(0.4))
    .to(laser, { opacity: 0, duration: 0.03 }, vt(0.8))
    .fromTo('.hero__num', { autoAlpha: 0, x: 30 }, { autoAlpha: 1, x: 0, duration: 0.02 }, 0.06)
    .to('.hero__num', { autoAlpha: 0, duration: 0.02 }, 0.875);
  // uscita: il wipe arancio copre, dietro compare il fondo del manifesto, il wipe si ritira a destra (niente blocco che sale)
  tl.to('.hero__ground i', { scaleX: 0, transformOrigin: 'right', duration: 0.03 }, 0.88)
    .to('.hero__hud, .hero__phases', { autoAlpha: 0, duration: 0.02 }, 0.89)
    .fromTo('.hero__wipe', { scaleX: 0, transformOrigin: 'left center' }, { scaleX: 1, duration: 0.035, ease: 'power3.inOut', immediateRender: false }, 0.91)
    .set('.hero__end', { visibility: 'visible' }, 0.947)
    .set('.hero__wipe', { transformOrigin: 'right center' }, 0.948)
    .fromTo('.hero__wipe span', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.012, immediateRender: false }, 0.95)
    .to('.hero__wipe', { scaleX: 0, duration: 0.04, ease: 'power3.inOut' }, 0.952)
    .set({}, {}, 1);

  // scrub video: un solo seek per frame, mai mentre il decoder sta già cercando, mai fuori sezione
  video.pause();
  gsap.ticker.add(() => {
    if (!heroST || video.seeking || video.readyState < 2 || !video.duration) return;
    if (window.scrollY > heroST.end + innerHeight) return;
    const t = Math.min(video.duration - 0.04, clamp01(heroP / VP) * video.duration);
    if (Math.abs(video.currentTime - t) > 1 / 48) video.currentTime = t;
  });

  initSparks();
}

/* scintille di saldatura (fondazioni → elevazione) e pulviscolo dell'alba, su canvas 2D sopra il video */
function initSparks() {
  const cv = $('.hero__sparks');
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const N = isMobile ? 70 : 170;
  const P = [];
  let W = 0, Hh = 0, dpr = 1;
  const size = () => {
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    W = cv.clientWidth; Hh = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
  };
  size();
  window.addEventListener('resize', size);
  const spawn = (o, kind) => {
    o.kind = kind;
    if (kind === 0) { // scintilla: nasce alla base della torre e schizza verso l'alto
      o.x = W * (0.47 + (Math.random() - 0.5) * 0.22); o.y = Hh * (0.74 + Math.random() * 0.06);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.3, sp = 140 + Math.random() * 320;
      o.vx = Math.cos(a) * sp; o.vy = Math.sin(a) * sp; o.life = 0; o.max = 0.6 + Math.random() * 1.1; o.r = 0.6 + Math.random() * 1.4;
    } else { // pulviscolo: deriva lenta in tutta la scena
      o.x = Math.random() * W; o.y = Hh * (0.35 + Math.random() * 0.65);
      o.vx = 6 + Math.random() * 16; o.vy = -4 - Math.random() * 10; o.life = 0; o.max = 3 + Math.random() * 4; o.r = 0.5 + Math.random() * 1.6;
    }
  };
  for (let i = 0; i < N; i++) { const o = {}; spawn(o, i % 3 ? 0 : 1); o.life = Math.random() * o.max; P.push(o); }
  let last = performance.now();
  gsap.ticker.add(() => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!heroST || window.scrollY > heroST.end) { if (cv.style.visibility !== 'hidden') { cv.style.visibility = 'hidden'; ctx.clearRect(0, 0, cv.width, cv.height); } return; }
    if (cv.style.visibility === 'hidden') cv.style.visibility = 'visible';
    const v = clamp01(heroP / VP);
    const sparkK = sm(0.14, 0.24, v) * (1 - sm(0.66, 0.8, v)); // saldature durante fondazioni ed elevazione
    const dustK = 0.35 + 0.65 * (1 - sm(0.2, 0.45, v));          // polvere più fitta all'alba, poi resta un velo
    const out = 1 - sm(0.88, 0.93, heroP);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, Hh);
    ctx.globalCompositeOperation = 'lighter';
    for (const o of P) {
      o.life += dt;
      if (o.life > o.max || o.y < -20 || o.x > W + 20) spawn(o, o.kind);
      const k = o.life / o.max;
      if (o.kind === 0) {
        o.vy += 380 * dt; o.vx *= 1 - 0.6 * dt;
        o.x += o.vx * dt; o.y += o.vy * dt;
        const a = sparkK * out * (1 - k);
        if (a < 0.02) continue;
        ctx.strokeStyle = `rgba(255,${(150 + 80 * (1 - k)) | 0},${(60 + 90 * (1 - k)) | 0},${a.toFixed(3)})`;
        ctx.lineWidth = o.r;
        ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x - o.vx * 0.03, o.y - o.vy * 0.03); ctx.stroke();
      } else {
        o.x += o.vx * dt; o.y += o.vy * dt;
        const a = dustK * out * Math.sin(Math.PI * k) * 0.55;
        if (a < 0.02) continue;
        ctx.fillStyle = `rgba(233,226,210,${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  });
}

/* ============================== MANIFESTO (006) ============================== */
const paras = $$('.mpara');
const paraWords = paras.map(splitWords);
const mCount = $('.manifesto__count b');
if (!reducedMotion) {
  // Ogni paragrafo esce del tutto (verso l'alto) PRIMA che entri il successivo: prima le due animazioni si
  // sovrapponevano e le righe del paragrafo uscente restavano sopra quello entrante (il "glitch" del secondo blocco).
  paraWords.forEach((w) => gsap.set(w, { yPercent: 110, opacity: 0.22 }));
  // ingresso del primo paragrafo legato allo scroll (non più a tempo: un tween a tempo poteva finire DOPO l'uscita
  // scrubbata e riportare il testo in vista sopra il paragrafo successivo)
  gsap.fromTo(paraWords[0], { yPercent: 110 }, {
    yPercent: 0, ease: 'power3.out', stagger: 0.03,
    scrollTrigger: { trigger: spacerOf($('#manifesto')), start: 'top 75%', end: 'top 5%', scrub: 0.6 },
  });
  const mtl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '#manifesto', start: 'top top', end: '+=210%', pin: true, scrub: 0.4,
      onUpdate: (s) => { mCount.textContent = pad(Math.min(3, 1 + Math.floor(s.progress * 2.999 + 0.0001))); },
    },
  });
  const last = paraWords.length - 1;
  paraWords.forEach((w, i) => {
    if (i > 0) mtl.fromTo(w, { yPercent: 110 }, { yPercent: 0, duration: 0.5, stagger: 0.02, ease: 'power4.out', immediateRender: false });
    mtl.to(w, { opacity: 1, duration: 1, stagger: 0.04 }, i > 0 ? '<0.2' : '>');
    if (i < last) {
      mtl.to(w, { yPercent: -110, duration: 0.45, stagger: 0.012, ease: 'power4.in' }, '+=0.25')
        .set(w, { opacity: 0.22 }); // pronto per lo scroll all'indietro
    }
  });
  mtl.to({}, { duration: 0.35 });
}

/* ============================== QUOTA: linee che si disegnano ============================== */
$$('.qd').forEach((p) => { p.setAttribute('pathLength', '1'); p.style.strokeDasharray = '1'; p.style.strokeDashoffset = '1'; });
const quotaBig = $('.quota__big');
prepShuffle(quotaBig);
if (!reducedMotion) {
  gsap.timeline({ scrollTrigger: { trigger: '.quota', start: 'top 85%', end: 'bottom 30%', scrub: true } })
    .to('.qd--h', { strokeDashoffset: 0, duration: 1 }, 0)
    .to('.qd--t, .qd--a', { strokeDashoffset: 0, duration: 0.4 }, 0.6)
    .to('.qd--v', { strokeDashoffset: 0, duration: 1 }, 0.5)
    .to('.qd--t2', { strokeDashoffset: 0, duration: 0.4 }, 1.2)
    .from('.quota__lbl', { autoAlpha: 0, y: 10, duration: 0.3, stagger: 0.2 }, 0.4);
  gsap.set(quotaBig._letters, { yPercent: 110 });
  ScrollTrigger.create({ trigger: '.quota', start: 'top 40%', onEnter: () => shuffleIn(quotaBig), onLeaveBack: () => gsap.to(quotaBig._letters, { yPercent: 110, duration: 0.3 }) });
} else {
  $$('.qd').forEach((p) => { p.style.strokeDashoffset = '0'; });
}

/* ============================== IL SISTEMA ============================== */
const phaseEls = $$('.phase');
phaseEls.forEach((p) => prepShuffle($('.phase__name', p)));
const sysFloor = $('.sys-floor'), sysTime = $('.sys-time'), sysAz = $('.sys-az');
const sysBars = $$('.sistema__bar i');
let sysP = 0;
let curPhase = -1;
const buildState = (p) => ({
  exc: sm(0.01, 0.16, p), found: sm(0.15, 0.34, p), blue: sm(0.3, 0.6, p), blueAlpha: 1 - sm(0.8, 0.9, p) * 0.9,
  steel: sm(0.36, 0.7, p), glass: sm(0.62, 0.88, p), city: sm(0.66, 0.9, p), lights: sm(0.8, 0.95, p),
  crown: sm(0.86, 0.92, p), tod: Math.min(1, p / 0.9),
});
const PH = [0, 0.17, 0.35, 0.62, 1];
function showPhase(i) {
  if (i === curPhase) return;
  const old = phaseEls[curPhase];
  const nw = phaseEls[i];
  if (old) gsap.to(old, { autoAlpha: 0, y: -24, duration: 0.3, ease: 'power2.in', overwrite: true });
  gsap.fromTo(nw, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.6, delay: old ? 0.18 : 0, ease: 'power3.out', overwrite: true });
  shuffleIn($('.phase__name', nw), { delay: old ? 0.2 : 0.05, stagger: 0.035 });
  curPhase = i;
}
let lastFloor = -1;
function updateSysUI(p) {
  let i = 0;
  while (i < 3 && p >= PH[i + 1]) i++;
  showPhase(i);
  sysBars.forEach((b, k) => b.style.setProperty('--f', clamp01((p - PH[k]) / (PH[k + 1] - PH[k])).toFixed(3)));
  const f = Math.round(sm(0.36, 0.7, p) * 64);
  if (f !== lastFloor) { sysFloor.textContent = pad(f); lastFloor = f; }
  sysTime.textContent = clock(p / 0.9);
}
if (!reducedMotion) {
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '#sistema', start: 'top top', end: '+=400%', pin: true, scrub: true,
      onUpdate: (s) => { sysP = s.progress; updateSysUI(sysP); },
    },
  })
    .to('.sistema__phases, .sistema__hud, .sistema__legend, .sistema .sec-tag, .sistema__bar', { autoAlpha: 0, duration: 0.03 }, 0.91)
    .to('.sistema__veil', { opacity: 1, duration: 0.04, ease: 'power2.in' }, 0.955)
    .set({}, {}, 1);
  updateSysUI(0);
} else {
  sysP = 0.9;
  phaseEls.forEach((p) => gsap.set(p, { autoAlpha: 1 }));
  sysFloor.textContent = '64';
  sysTime.textContent = clock(1);
}

/* ============================== CAPACITÀ (011) ============================== */
const capTitle = $('.cap__title');
{
  const t = capTitle.textContent;
  capTitle.innerHTML = '';
  [...t].forEach((c) => { const s = document.createElement('span'); s.className = 'lt'; s.setAttribute('aria-hidden', 'true'); s.textContent = c; capTitle.appendChild(s); });
}
$$('.ccard__dim path').forEach((p) => { p.setAttribute('pathLength', '1'); p.style.strokeDasharray = '1'; p.style.strokeDashoffset = reducedMotion ? '0' : '1'; });
if (!reducedMotion) {
  const track = $('.cap__track');
  const dist = () => Math.max(0, track.scrollWidth - innerWidth);
  // le immagini si inclinano con la velocità dello scorrimento orizzontale e si raddrizzano a scroll fermo
  const capBar = $('.cap__progress i');
  const skewTo = gsap.quickTo('.ccard__img', 'skewX', { duration: 0.6, ease: 'power3' });
  ScrollTrigger.addEventListener('scrollEnd', () => skewTo(0));
  const htl = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: {
      trigger: '#capacita', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: true, invalidateOnRefresh: true,
      onUpdate: (s) => { capBar.style.transform = `scaleX(${s.progress})`; skewTo(gsap.utils.clamp(-5, 5, s.getVelocity() / -450)); },
    },
  });
  // zoom-through: si atterra nella sezione dopo aver attraversato la facciata
  gsap.from('.cap__intro', { scale: 1.25, autoAlpha: 0, transformOrigin: '30% 50%', ease: 'power2.out', scrollTrigger: { trigger: '#capacita', start: 'top 90%', end: 'top top', scrub: true } });
  $$('.lt', capTitle).forEach((l) => {
    gsap.from(l, { yPercent: (Math.random() - 0.5) * 400, rotation: (Math.random() - 0.5) * 60, ease: 'elastic.out(1.2, 1)', scrollTrigger: { trigger: '#capacita', start: 'top 80%', end: 'top 10%', scrub: 0.5 } });
  });
  $$('.ccard').forEach((card) => {
    const img = $('img', card);
    gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: htl, start: 'left right', end: 'right left', scrub: true } });
    gsap.from($$('.ccard__body > *', card), { y: 40, autoAlpha: 0, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: card, containerAnimation: htl, start: 'left 85%', end: 'left 45%', scrub: true } });
    gsap.to($('.ccard__dim path', card), { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: htl, start: 'left 70%', end: 'left 25%', scrub: true } });
    gsap.from($('.ccard__img', card), { clipPath: 'inset(0% 0% 100% 0%)', ease: 'power2.out', scrollTrigger: { trigger: card, containerAnimation: htl, start: 'left 95%', end: 'left 55%', scrub: true } });
  });
  gsap.from('.cap__end > *', { y: 40, autoAlpha: 0, stagger: 0.1, scrollTrigger: { trigger: '.cap__end', containerAnimation: htl, start: 'left 85%', end: 'left 50%', scrub: true } });
}

/* ============================== METODO ============================== */
if (!reducedMotion) {
  gsap.to('.metodo__blinds i', { scaleY: 0, stagger: 0.08, ease: 'power2.inOut', scrollTrigger: { trigger: '#metodo', start: 'top 92%', end: 'top 8%', scrub: true } });
  gsap.to('.steps__axis i', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 65%', end: 'bottom 65%', scrub: true } });
  $$('.step').forEach((s) => {
    ScrollTrigger.create({ trigger: s, start: 'top 65%', onToggle: (st) => s.classList.toggle('is-on', st.isActive || st.progress > 0), end: 'max' });
    gsap.from($$('.step__n, h3, p', s), { y: 40, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: s, start: 'top 80%', toggleActions: 'play none none reverse' } });
  });
  autoReveal(document);
} else {
  $$('.step').forEach((s) => s.classList.add('is-on'));
  gsap.set('.steps__axis i', { scaleY: 1 });
}

/* ============================== FINALE ============================== */
const finFloor = $('.finale__floor .ff');
prepShuffle(finFloor);
if (!reducedMotion) {
  gsap.timeline({ scrollTrigger: { trigger: '#finale', start: 'top bottom', end: 'top top', scrub: true } })
    .fromTo('.finale__media', { clipPath: 'inset(16% 12% 16% 12%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none' }, 0)
    .fromTo('.finale__media img', { scale: 1.3 }, { scale: 1, ease: 'none' }, 0);
  const fl = $$('.finale__title .fl');
  gsap.from(fl, { yPercent: 100, autoAlpha: 0, duration: 1.1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '#finale', start: 'top 35%', toggleActions: 'play none none reverse' } });
  gsap.from('.finale__ctas > *, .finale .sec-tag', { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '#finale', start: 'top 30%', toggleActions: 'play none none reverse' } });
  gsap.set(finFloor._letters, { yPercent: 110 });
  ScrollTrigger.create({ trigger: '#finale', start: 'top 30%', onEnter: () => shuffleIn(finFloor, { stagger: 0.12 }), onLeaveBack: () => gsap.to(finFloor._letters, { yPercent: 110, duration: 0.3 }) });
}

/* ============================== ANIMAZIONI v2: ingressi sezione per sezione ============================== */
if (!reducedMotion) {
  // etichette di sezione: il numero di tavola scatta, la riga si traccia come una quota
  $$('.sec-tag').forEach((tag) => {
    if (tag.closest('.finale')) return; // il finale ha già il suo ingresso
    const sec = tag.closest('section');
    gsap.timeline({ scrollTrigger: { trigger: tag.closest('.cap__intro') ? '#capacita' : sec, start: 'top 70%', toggleActions: 'play none none reverse' } })
      .fromTo(tag, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.inOut' })
      .from($('span', tag), { yPercent: 100, autoAlpha: 0, duration: 0.5, ease: 'power3.out' }, 0.25);
  });
  // manifesto: crocini e griglia si montano all'ingresso
  gsap.timeline({ scrollTrigger: { trigger: '#manifesto', start: 'top 80%', toggleActions: 'play none none reverse' } })
    .from('.manifesto .mm-grid', { autoAlpha: 0, duration: 1.2, ease: 'power2.out' }, 0)
    .from('.manifesto > .reg', { scale: 0, rotation: 90, duration: 0.8, stagger: 0.07, ease: 'back.out(2)' }, 0.1)
    .from('.manifesto__count', { autoAlpha: 0, y: 16, duration: 0.6, ease: 'power3.out' }, 0.3);
  // la torre (modello): titolo a righe, testo e comandi in cascata
  const mTitle = $('.modello__title');
  gsap.timeline({ scrollTrigger: { trigger: '#modello', start: isMobile ? 'top 10%' : 'top 45%', toggleActions: 'play none none reverse' } })
    .from(mTitle, { yPercent: 40, autoAlpha: 0, duration: 1, ease: 'expo.out' }, 0)
    .from('.modello__lead', { y: 24, autoAlpha: 0, duration: 0.8, ease: 'power3.out' }, 0.15)
    .from('.cfg', { x: -24, autoAlpha: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out' }, 0.25)
    .from('.cfg .chip', { y: 12, autoAlpha: 0, duration: 0.5, stagger: 0.03, ease: 'power2.out' }, 0.35)
    .from('.modello__hint', { autoAlpha: 0, x: 20, duration: 0.6 }, 0.5);
  // metodo: le cifre dei passaggi scorrono come un contatore meccanico
  $$('.step__n').forEach((n) => {
    const target = Number(n.textContent);
    const o = { v: 0 };
    gsap.to(o, { v: target, duration: 0.9, ease: 'power2.out', onUpdate: () => { n.textContent = pad(Math.round(o.v)); }, scrollTrigger: { trigger: n, start: 'top 80%', toggleActions: 'play none none none' } });
  });
  // nota finale
  gsap.from('.concept-note', { autoAlpha: 0, y: 16, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.concept-note', start: 'top 98%' } });
}

/* ============================== SCENA 3D ============================== */
const canvas = $('#gl');
let stage = null, world = null, dustField = null;
let mode = 'off';
const flags = { dust: false, build: false, model: false };
const modelState = { exc: 1, found: 1, blue: 1, blueAlpha: 0, steel: 1, glass: 1, city: 1, lights: 1, crown: 1, tod: 1 };
const reveal = { r: reducedMotion ? 150 : 0 };
let mAng = 0.6, mVel = 0, dragging = false;
let sp = 0;
const shift = { x: 0, y: 0, tx: 0, ty: 0, w: 0, h: 0 };
const camLook = new THREE.Vector3();
const tmpV = new THREE.Vector3();

function setMode(m) {
  if (m === mode || !stage) return;
  mode = m;
  canvas.style.visibility = m === 'off' ? 'hidden' : 'visible';
  stage.setActive(m !== 'off');
  world.root.visible = m === 'build' || m === 'model';
  dustField.points.visible = m === 'dust';
  if (m !== 'model') canvas.style.clipPath = '';
  $('.hotspots').style.visibility = m === 'model' ? 'visible' : 'hidden';
}
function resolveMode() { setMode(flags.build ? 'build' : flags.model ? 'model' : flags.dust ? 'dust' : 'off'); }

function applyShift(dt) {
  const { camera } = stage;
  const w = innerWidth, h = innerHeight;
  const k = Math.min(1, dt * 4);
  shift.x += (shift.tx - shift.x) * k; shift.y += (shift.ty - shift.y) * k;
  if (Math.abs(shift.x - shift.lx) > 0.3 || Math.abs(shift.y - shift.ly) > 0.3 || w !== shift.w || h !== shift.h) {
    camera.setViewOffset(w, h, -shift.x * w, shift.y * h, w, h);
    shift.lx = shift.x; shift.ly = shift.y; shift.w = w; shift.h = h;
  }
}

function buildFrame(t, dt, ptr) {
  const { camera } = stage;
  sp += (sysP - sp) * Math.min(1, dt * 7);
  const p = sp;
  const s = buildState(reducedMotion ? 0.9 : p);
  world.set(s);
  const curH = Math.max(s.found * 0.2, s.steel * H, s.blue * H * 0.92);
  const early = 1 - sm(0, 0.35, p);
  const ang = (reducedMotion ? 0.9 : -0.75 + p * 2.1) + ptr.sx * 0.05;
  const R = (isMobile ? 10.5 : 8.4) + curH * (isMobile ? 1.0 : 0.62);
  const camY = 1.4 + curH * 0.66 + early * 0.7 + ptr.sy * 0.15;
  camLook.set(0, 0.42 * curH + 1.45 * early, 0);
  camera.position.set(Math.cos(ang) * R, camY, Math.sin(ang) * R);
  // zoom-through nella facciata
  const z = reducedMotion ? 0 : sm(0.9, 1, p);
  if (z > 0) {
    const yz = H * 0.42;
    const ez = z * z;
    tmpV.set(Math.cos(ang) * 0.25, yz, Math.sin(ang) * 0.25);
    camera.position.lerp(tmpV, ez);
    camLook.lerp(tmpV.set(-Math.cos(ang) * 2, yz, -Math.sin(ang) * 2), Math.min(1, z * 1.6));
  }
  camera.lookAt(camLook);
  shift.tx = isMobile ? 0 : 0.16 * (1 - z);
  shift.ty = isMobile ? 0.19 * (1 - z) : 0;
  const az = ((ang * 180) / Math.PI + 360 * 4) % 360;
  sysAz.textContent = pad(Math.round(az), 3) + '°';
}

const hsEls = $$('.hs');
const hsBox = $('.hotspots');
const azEl = $('.cfg__az');
function modelFrame(t, dt, ptr) {
  const { camera } = stage;
  if (!dragging) { mAng += mVel * dt; mVel *= Math.pow(0.04, dt); if (!reducedMotion) mAng += dt * 0.1; }
  world.set(modelState);
  const R = isMobile ? 11.5 : 13;
  camera.position.set(Math.cos(mAng) * R, (isMobile ? 3.4 : 4.3) + ptr.sy * 0.3, Math.sin(mAng) * R);
  camLook.set(0, isMobile ? 4.1 : 3.5, 0);
  camera.lookAt(camLook);
  shift.tx = isMobile ? 0 : 0.17;
  shift.ty = isMobile ? 0.2 : 0;
  canvas.style.clipPath = reveal.r >= 149 ? '' : `circle(${reveal.r.toFixed(2)}% at 50% 100%)`;
  // hotspot proiettati sul modello
  camera.updateMatrixWorld();
  const w = innerWidth, h = innerHeight;
  const box = hsBox.getBoundingClientRect(); // gli hotspot vivono nella sezione, la camera nel canvas fisso
  // gli hotspot restano sul lato della torre rivolto alla camera (la camera orbita, il modello no)
  const HSY = [H + 0.12, H * 0.52, 0.45], HSA = [0, 0.32, -0.38];
  world.hotspots.forEach((hs, i) => {
    if (i === 0) tmpV.set(0, HSY[0], 0);
    else { const a = mAng + HSA[i], r = radiusAt(HSY[i]) + 0.04; tmpV.set(Math.cos(a) * r, HSY[i], Math.sin(a) * r); }
    tmpV.project(camera);
    const x = (tmpV.x * 0.5 + 0.5) * w, y = (-tmpV.y * 0.5 + 0.5) * h;
    const vis = reveal.r > 60 && tmpV.z < 1;
    const el = hsEls[i];
    el.style.transform = `translate3d(${(x - box.left).toFixed(1)}px, ${(y - box.top).toFixed(1)}px, 0)`;
    el.style.opacity = vis ? '1' : '0';
    el.style.pointerEvents = vis ? 'auto' : 'none';
  });
  const az = ((mAng * 180) / Math.PI % 360 + 360) % 360;
  azEl.textContent = pad(Math.round(az), 3) + '°';
}

function initScene() {
  stage = createStage({ fov: isMobile ? 50 : 38, near: 0.05, far: 260, cameraPosition: [0, 3, 12], exposure: 1.05 });
  canvas.style.visibility = 'hidden';
  world = createWorld(stage);
  dustField = createDustField();
  stage.scene.add(dustField.points);
  // precompila shader e ambienti con la torre completa, poi riparte dal terreno vuoto
  world.set(buildState(0.85));
  world.sync();
  world.warm();
  stage.renderer.compile(stage.scene, stage.camera);
  world.set(buildState(0));
  world.sync();
  world.root.visible = false;
  dustField.points.visible = false;
  stage.setActive(false);

  // risoluzione dinamica: se la GPU fatica, si riduce la densità di pixel (e la si rialza quando torna fluida)
  const maxDpr = stage.renderer.getPixelRatio();
  let dpr = maxDpr, acc = 0, nfr = 0, lastNow = 0;
  function adapt() {
    const now = performance.now();
    if (lastNow && now - lastNow < 1000) { acc += now - lastNow; nfr++; }
    lastNow = now;
    if (nfr < 12) return;
    const avg = acc / nfr; acc = 0; nfr = 0;
    let next = dpr;
    if (avg > 30 && dpr > 0.55) next = Math.max(0.55, dpr * 0.8);
    else if (avg < 18 && dpr < maxDpr) next = Math.min(maxDpr, dpr * 1.15);
    if (next !== dpr) { dpr = next; stage.renderer.setPixelRatio(dpr); stage.renderer.setSize(innerWidth, innerHeight, false); }
  }

  stage.onFrame((t, dt, ptr) => {
    if (mode === 'off') { lastNow = 0; return; }
    adapt();
    if (mode === 'dust') {
      if (shift.w) { stage.camera.clearViewOffset(); shift.w = 0; shift.x = shift.y = 0; shift.lx = shift.ly = 0; }
      dustField.tick(t, dt, reducedMotion ? 0.2 : 1);
      stage.camera.position.set(ptr.sx * 0.8, ptr.sy * 0.5, 8);
      stage.camera.lookAt(0, 0, 0);
      return;
    }
    if (mode === 'build') buildFrame(t, dt, ptr); else modelFrame(t, dt, ptr);
    applyShift(dt);
    world.tick(t, dt);
  });

  const watch = (sel, key) => ScrollTrigger.create({
    trigger: spacerOf($(sel)), start: 'top bottom', end: 'bottom top',
    onToggle: (s) => { flags[key] = s.isActive; resolveMode(); },
  });
  watch('#manifesto', 'dust');
  watch('#sistema', 'build');
  watch('#modello', 'model');
  if (!reducedMotion) gsap.to(reveal, { r: 150, ease: 'none', scrollTrigger: { trigger: '#modello', start: 'top bottom', end: 'top 15%', scrub: true } });
  initModelUI();
}

function initModelUI() {
  const drag = $('.modello__drag');
  let lastX = 0, lastT = 0;
  drag.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastT = performance.now(); mVel = 0;
    drag.setPointerCapture(e.pointerId); drag.classList.add('is-drag');
  });
  drag.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now();
    const dx = e.clientX - lastX;
    mAng += dx * 0.007;
    mVel = (dx * 0.007) / Math.max(0.008, (now - lastT) / 1000);
    lastX = e.clientX; lastT = now;
  });
  const end = () => { dragging = false; drag.classList.remove('is-drag'); mVel = Math.max(-4, Math.min(4, mVel)); };
  drag.addEventListener('pointerup', end);
  drag.addEventListener('pointercancel', end);
  $$('[data-rot]').forEach((b) => b.addEventListener('click', () => { mVel += Number(b.dataset.rot) * 2.6; }));

  let tod = 1, view = 'full';
  const lightsFor = () => (view === 'full' ? sm(0.55, 0.95, tod) : 0);
  const press = (sel, btn) => $$(sel).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  $$('[data-view]').forEach((b) => b.addEventListener('click', () => {
    view = b.dataset.view; press('[data-view]', b);
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut', overwrite: 'auto' } });
    if (view === 'blue') {
      tl.to(modelState, { glass: 0, lights: 0, crown: 0, duration: 1.2 }, 0).to(modelState, { steel: 0, duration: 1.4 }, 0.6).to(modelState, { blue: 1, blueAlpha: 1, duration: 0.8 }, 0);
    } else if (view === 'steel') {
      tl.to(modelState, { glass: 0, lights: 0, crown: 0, duration: 1.2 }, 0).to(modelState, { blue: 1, blueAlpha: 0.35, duration: 0.6 }, 0).to(modelState, { steel: 1, duration: 1.6 }, 0.2);
    } else {
      tl.to(modelState, { blue: 1, blueAlpha: 0.6, duration: 0.4 }, 0).to(modelState, { steel: 1, duration: 1.2 }, 0)
        .to(modelState, { glass: 1, duration: 1.8 }, 0.5).to(modelState, { blueAlpha: 0, crown: 1, lights: lightsFor(), duration: 0.8 }, 1.6);
    }
  }));
  $$('[data-tod]').forEach((b) => b.addEventListener('click', () => {
    tod = Number(b.dataset.tod); press('[data-tod]', b);
    gsap.to(modelState, { tod, lights: lightsFor(), duration: 1.6, ease: 'power2.inOut', overwrite: 'auto' });
  }));
  // hotspot
  const cards = $$('.hs-card');
  const show = (id) => {
    hsEls.forEach((h) => h.classList.toggle('is-on', h.dataset.hs === id));
    cards.forEach((c) => c.classList.toggle('is-on', c.dataset.hs === id));
  };
  hsEls.forEach((h) => {
    h.addEventListener('click', (e) => { e.stopPropagation(); show(h.classList.contains('is-on') ? null : h.dataset.hs); });
    if (finePointer) { h.addEventListener('mouseenter', () => show(h.dataset.hs)); }
  });
  drag.addEventListener('click', () => show(null));
}

/* ============================== ALTIMETRO + BARRA MOBILE ============================== */
const ticks = $('.alti__ticks');
for (let i = 0; i <= 64; i++) {
  const t = document.createElement('i');
  if (i % 8 === 0) t.className = 'maj';
  t.style.bottom = (i / 64) * 100 + '%';
  ticks.appendChild(t);
}
const altiFloor = $('.alti__floor'), altiM = $('.alti__m'), needle = $('.alti__needle');
const scaleEl = $('.alti__scale');
const mFloor = $('.mbar__floor b'), mSec = $('.mbar__sec'), mProg = $('.mbar__prog i');
let lastAlt = -1;
function setAlt(p) {
  const hgt = scaleEl.clientHeight;
  needle.style.transform = `translateY(${(-p * hgt).toFixed(1)}px)`;
  mProg.style.transform = `scaleX(${p.toFixed(4)})`;
  const f = Math.round(p * 64);
  if (f !== lastAlt) {
    lastAlt = f;
    altiFloor.textContent = pad(f);
    mFloor.textContent = pad(f);
    altiM.textContent = meters(f * 4.2);
  }
}
const secLinks = $$('.alti__secs a');
const secNames = { hero: 'Terreno', manifesto: 'Manifesto', sistema: 'Il sistema', capacita: 'Capacità', metodo: 'Metodo', modello: 'La torre', finale: 'Coronamento' };
function placeMarkers() {
  const max = ScrollTrigger.maxScroll(window) || 1;
  secLinks.forEach((a) => {
    const el = spacerOf($('#' + a.dataset.sec));
    const top = el.getBoundingClientRect().top + window.scrollY;
    a.parentElement.style.bottom = (clamp01(top / max) * 100).toFixed(2) + '%';
  });
}
function setActive(id) {
  secLinks.forEach((a) => {
    a.classList.toggle('is-on', a.dataset.sec === id);
  });
  if (mSec.textContent !== secNames[id]) mSec.textContent = secNames[id];
}
function initNav() {
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => setAlt(s.progress) });
  Object.keys(secNames).forEach((id) => {
    ScrollTrigger.create({ trigger: spacerOf($('#' + id)), start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) setActive(id); } });
  });
  ScrollTrigger.addEventListener('refresh', placeMarkers);
  // link interni: si calcola la quota dal pin-spacer (le sezioni pinnate sono fixed mentre sono attive)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault(); e.stopPropagation();
    closeMenu();
    const y = a.getAttribute('href') === '#hero' ? 0 : spacerOf(target).getBoundingClientRect().top + window.scrollY;
    if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
  }, true);
}

// menu a tendina mobile
const mBtn = $('.mbar__btn'), mMenu = $('#mmenu');
function closeMenu() {
  if (mMenu.hidden) return;
  mBtn.setAttribute('aria-expanded', 'false');
  gsap.to(mMenu, { yPercent: 100, autoAlpha: 0, duration: 0.3, ease: 'power2.in', onComplete: () => { mMenu.hidden = true; } });
}
mBtn.addEventListener('click', () => {
  if (!mMenu.hidden) { closeMenu(); return; }
  mMenu.hidden = false;
  mBtn.setAttribute('aria-expanded', 'true');
  gsap.fromTo(mMenu, { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: reducedMotion ? 0.01 : 0.45, ease: 'expo.out' });
  gsap.from($$('li', mMenu), { y: 16, autoAlpha: 0, stagger: 0.04, duration: 0.4, delay: 0.1 });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

/* ============================== DIALOG (CTA) ============================== */
const dlg = $('#dlg');
let lastFocus = null;
$$('[data-cta]').forEach((b) => b.addEventListener('click', () => {
  lastFocus = b;
  $('#dlg-title').textContent = b.dataset.cta;
  closeMenu();
  if (lenis) lenis.stop();
  music.duck(0.35);
  dlg.showModal();
  $('.dlg__close').focus();
}));
dlg.addEventListener('close', () => { music.unduck(); if (lenis) lenis.start(); if (lastFocus) lastFocus.focus({ preventScroll: true }); });
$('.dlg__close').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

/* ============================== MICROINTERAZIONI ============================== */
if (finePointer) {
  const xh = $('.xh');
  window.addEventListener('pointermove', () => html.classList.add('has-xh'), { once: true });
  const hTo = gsap.quickTo('.xh__h', 'y', { duration: 0.25, ease: 'power3' });
  const vTo = gsap.quickTo('.xh__v', 'x', { duration: 0.25, ease: 'power3' });
  const bx = gsap.quickTo('.xh__box', 'x', { duration: 0.18, ease: 'power3' });
  const by = gsap.quickTo('.xh__box', 'y', { duration: 0.18, ease: 'power3' });
  const rx = gsap.quickTo('.xh__read', 'x', { duration: 0.3, ease: 'power3' });
  const ry = gsap.quickTo('.xh__read', 'y', { duration: 0.3, ease: 'power3' });
  const read = $('.xh__read');
  window.addEventListener('pointermove', (e) => {
    hTo(e.clientY); vTo(e.clientX); bx(e.clientX); by(e.clientY); rx(e.clientX); ry(e.clientY);
    read.textContent = `x ${pad(Math.round(e.clientX), 4)} · y ${pad(Math.round(e.clientY + window.scrollY), 5)}`;
  }, { passive: true });
  document.addEventListener('pointerover', (e) => { xh.classList.toggle('is-hover', !!e.target.closest('a, button, .modello__drag')); });

  // pulsanti magnetici
  $$('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });

  // parallax del puntatore su più piani (hero)
  if (!reducedMotion) {
    const layers = $$('[data-depth]').map((el) => ({ d: Number(el.dataset.depth), x: gsap.quickTo(el, 'x', { duration: 1, ease: 'power3' }), y: gsap.quickTo(el, 'y', { duration: 1, ease: 'power3' }) }));
    window.addEventListener('pointermove', (e) => {
      if (heroST && window.scrollY > heroST.end) return;
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      layers.forEach((l) => { l.x(nx * l.d * 36); l.y(ny * l.d * 24); });
    }, { passive: true });

    // tilt delle card capacità
    $$('.ccard__img').forEach((el) => {
      const rX = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
      const rY = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
      gsap.set(el, { transformPerspective: 900 });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        rY(((e.clientX - r.left) / r.width - 0.5) * 8);
        rX(-((e.clientY - r.top) / r.height - 0.5) * 6);
      });
      el.addEventListener('pointerleave', () => { rX(0); rY(0); });
    });
  }
}

/* ============================== AVVIO ============================== */
if (webglAvailable()) {
  try { initScene(); } catch (err) { console.warn('VERTEX: scena 3D non disponibile', err); noWebGLFallback(); }
} else {
  noWebGLFallback();
}
initNav();

// intro della hero: parte solo DOPO l'ingresso, dentro la timeline d'uscita del loader
function heroIntro() {
  const tl = gsap.timeline();
  if (reducedMotion) return tl;
  tl.from('.hero__media', { scale: 1.16, duration: 2.2, ease: 'expo.out' }, 0)
    .from('.hero__mm', { autoAlpha: 0, duration: 1.2 }, 0.2)
    .from('.hero__regs .reg', { scale: 0, rotation: -90, duration: 0.9, stagger: 0.06, ease: 'back.out(2)' }, 0.25)
    .from('.hero__ground i', { scaleX: 0, duration: 1.1, ease: 'expo.inOut' }, 0.2)
    .fromTo('.hero__video', { filter: 'brightness(1.9) saturate(0.2) contrast(1.15)' }, { filter: 'brightness(1) saturate(1) contrast(1)', duration: 2.4, ease: 'power2.out', clearProps: 'filter' }, 0)
    .fromTo(heroChars, { yPercent: 115, rotationX: -100, transformPerspective: 700, transformOrigin: '50% 100%', filter: 'blur(10px)' },
      { yPercent: 0, rotationX: 0, filter: 'blur(0px)', duration: 1.4, ease: 'expo.out', stagger: { each: 0.03, from: 'start' }, clearProps: 'filter' }, 0.4)
    .from('.hero__kicker, .hero__hud > div, .ph, .hero__hint, .hero__ground span', { autoAlpha: 0, y: 14, duration: 0.7, stagger: 0.04, ease: 'power3.out' }, 0.6)
    .from('.hero__hud > div', { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.9, stagger: 0.06, ease: 'expo.inOut' }, 0.6)
    .from('.top__logo, .top__act > *', { autoAlpha: 0, y: -16, duration: 0.7, stagger: 0.06, ease: 'power3.out' }, 0.55)
    .from('.alti', { xPercent: -100, duration: 0.9, ease: 'expo.out' }, 0.45)
    .from('.alti__ticks i', { scaleX: 0, transformOrigin: 'left center', duration: 0.4, stagger: 0.008, ease: 'power2.out' }, 0.7)
    .from('.mbar', { yPercent: 100, duration: 0.8, ease: 'expo.out' }, 0.6);
  return tl;
}

// uscita coreografata: il disegno si accende d'arancio, la linea di suolo si traccia e la terra si apre sulla hero
function exitTimeline() {
  const tl = gsap.timeline({ paused: true });
  tl.add(() => { loader.style.pointerEvents = 'none'; }, 0)
    .to('.loader__info > *', { autoAlpha: 0, y: -16, duration: 0.35, stagger: 0.04, ease: 'power2.in' }, 0)
    .to('.loader__corner, .loader__reg', { autoAlpha: 0, duration: 0.3 }, 0)
    .to('.loader__bp .bp-out, .loader__bp .bp-fl', { stroke: '#ff5a1f', duration: 0.25, stagger: 0.008 }, 0.05)
    .to('.loader__scan', { autoAlpha: 0, duration: 0.2 }, 0.05)
    .to('.loader__draw', { scale: 1.06, autoAlpha: 0, transformOrigin: '50% 100%', duration: 0.55, ease: 'power3.in' }, 0.3)
    .to('.loader__seam', { scaleX: 1, duration: 0.5, ease: 'power3.inOut' }, 0.4)
    .to('.loader__half--top', { yPercent: -100, duration: 1.1, ease: 'expo.inOut' }, 0.85)
    .to('.loader__half--bot', { yPercent: 100, duration: 1.1, ease: 'expo.inOut' }, 0.85)
    .to('.loader__seam', { autoAlpha: 0, duration: 0.3 }, 1.15)
    .add(heroIntro(), 1.0);
  return tl;
}

async function boot() {
  const assets = reducedMotion
    ? [{ url: 'media/hd/hero-end.jpg' }]
    : [{ url: HERO_SRC, weight: 6 }, { url: POSTER_HD, weight: 1 }];
  const minShow = reducedMotion || env.automated ? 0 : 1500;
  const res = await Promise.race([
    Promise.all([preload(assets, { onProgress: setLoad }), wait(minShow)]).then(([r]) => r),
    wait(12000).then(() => null), // timeout di sicurezza: oltre ~12 s si entra comunque
  ]);
  if (!reducedMotion) {
    // tutto il video in memoria (blob): lo scrub avanti e indietro non aspetta la rete
    video.src = (res && res.urls.get(HERO_SRC)) || HERO_SRC;
    video.load();
    await Promise.race([mediaReady(video), wait(3000)]);
    video.pause();
  }
  await new Promise((r) => gsap.to(shown, { v: 1, duration: reducedMotion ? 0.01 : 0.5, ease: 'power2.out', overwrite: true, onUpdate: renderLoad, onComplete: r }));
  $('.loader__kick').textContent = 'Rilievo completato';
  html.classList.add('is-ready');
  ScrollTrigger.refresh();
  placeMarkers();
  setAlt(0);
  if (!reducedMotion) gsap.set(heroChars, { yPercent: 115 });

  await enterGate({ loader, track: music });
  soundButton(music, { mount: $('.top__act'), label: 'Audio' });
  $('.top__act').prepend($('.top__act .sound-toggle'));
  if (lenis) lenis.start();
  window.scrollTo(0, 0);
  await exitLoader(loader, { timeline: reducedMotion ? null : exitTimeline() });
  placeMarkers();
  // dopo l'ingresso: la versione HD del video (1920 / 1080×1440, all-intra) sostituisce quella leggera senza salti
  if (!reducedMotion) upgradeVideo(video, HERO_HD);
}
boot();
window.addEventListener('load', () => ScrollTrigger.refresh());
