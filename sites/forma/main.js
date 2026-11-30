// FORMA — Space Becomes Art. Regia del sito.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll, createStage, mediaReady, noWebGLFallback,
} from './_shared/engine/core.js';
import * as TX from './textures.js';
import { buildScene } from './scene.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const finePointer = window.matchMedia('(pointer: fine)').matches;
const portrait = () => window.innerWidth / window.innerHeight < 1;
html.classList.toggle('is-touch', !finePointer);
if (reducedMotion) html.classList.add('rm');
ScrollTrigger.config({ ignoreMobileResize: true });

// ---------------------------------------------------------------- materiali procedurali → campioni CSS
const { canvases, urls } = TX.materialCanvases();
$$('[data-mat]').forEach((el) => el.style.setProperty('--sw', `url(${urls[el.dataset.mat]})`));

// ---------------------------------------------------------------- scena 3D
const canvasEl = $('#gl');
let stage = null, S3 = null;
if (webglAvailable()) {
  try {
    stage = createStage({ fov: 35, cameraPosition: [0, 1.55, 9.6], clearColor: 0xf2ede5, clearAlpha: 1, far: 80 });
    S3 = buildScene(stage, {
      mobile: isMobile,
      canvases,
      makeCanvas: {
        parquet: () => TX.parquet(isMobile ? 512 : 1024),
        rug: () => TX.rug(256),
        garden: () => TX.garden(256),
        sunpatch: () => TX.sunpatch(256, 256),
      },
    });
  } catch (e) {
    console.warn('FORMA: WebGL non disponibile, uso le immagini statiche.', e);
    stage = null; S3 = null;
  }
}
if (!S3) noWebGLFallback();
canvasEl.style.visibility = 'hidden';
const gl = { materia: false, cfg: false };
function updateCanvas() {
  if (!stage) return;
  const on = gl.materia || gl.cfg;
  S3.setVisible(on);
  canvasEl.style.visibility = on ? 'visible' : 'hidden';
}

const lenis = smoothScroll();

// ---------------------------------------------------------------- utilità
/** Divide in parole mantenendo <em> e <br>. clip=true: parola dentro una maschera (.w > .c). */
function splitWords(el, { clip = true } = {}) {
  const out = [];
  const walk = (node) => {
    [...node.childNodes].forEach((ch) => {
      if (ch.nodeType === 3) {
        const frag = document.createDocumentFragment();
        ch.textContent.split(/(\s+)/).forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
          const c = document.createElement('span');
          c.className = clip ? 'c' : 'vw';
          c.textContent = p;
          if (clip) {
            const w = document.createElement('span');
            w.className = 'w';
            w.appendChild(c);
            frag.appendChild(w);
          } else frag.appendChild(c);
          out.push(c);
        });
        ch.replaceWith(frag);
      } else if (ch.nodeType === 1 && ch.tagName !== 'BR') walk(ch);
    });
  };
  walk(el);
  return out;
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// ---------------------------------------------------------------- loader con progresso reale
const video = $('#heroVideo');
function bootForma(promises) {
  const fill = $('.loader__arch i'), num = $('.loader__num');
  const all = [document.fonts ? document.fonts.ready : Promise.resolve(), ...promises];
  const shown = { v: 0 };
  let done = 0;
  const paint = () => { num.textContent = Math.round(shown.v); fill.style.transform = `scaleY(${shown.v / 100})`; };
  all.forEach((p) => Promise.resolve(p).finally(() => {
    done++;
    gsap.to(shown, { v: (done / all.length) * 100, duration: 0.45, ease: 'power2.out', onUpdate: paint, overwrite: true });
  }));
  const timeout = new Promise((r) => setTimeout(r, 7000));
  return Promise.race([Promise.allSettled(all), timeout])
    .then(() => new Promise((r) => gsap.to(shown, { v: 100, duration: 0.3, onUpdate: paint, onComplete: r, overwrite: true })));
}
const waitVideo = (ev, ms) => new Promise((r) => {
  if (!video.src) return r();
  if (ev === 'canplaythrough' && video.readyState >= 4) return r();
  video.addEventListener(ev, r, { once: true });
  video.addEventListener('error', r, { once: true });
  setTimeout(r, ms);
});
const imgReady = (src) => new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = src; });
const compileScene = new Promise((r) => {
  if (!stage) return r();
  requestAnimationFrame(() => { try { stage.renderer.compile(stage.scene, stage.camera); } catch (e) { /* niente */ } r(); });
});

// ---------------------------------------------------------------- HERO: video in scrub dentro l'arco
const hero = {
  media: $('.hero__media'), plate: $('.hero__plate'),
  scrollK: { v: 1 }, introK: { v: 0 }, vt: { p: 0 }, inView: true, lastClip: '',
};
function archState(i, W, H) {
  const m = portrait();
  switch (i) {
    case 0: return { t: H * 0.34, r: W * (m ? 0.36 : 0.43), b: H * 0.1, l: W * (m ? 0.36 : 0.43) };
    case 1: return { t: H * (m ? 0.24 : 0.17), r: W * (m ? 0.05 : 0.17), b: 0, l: W * (m ? 0.05 : 0.17) };
    case 2: return { t: 0, r: 0, b: 0, l: 0, R: 0 };
    default: return { t: H * (m ? 0.2 : 0.17), r: W * (m ? 0.17 : 0.37), b: H * (m ? 0.24 : 0.17), l: W * (m ? 0.17 : 0.37) };
  }
}
function applyArch() {
  const k = Math.max(0, Math.min(3, hero.introK.v + (hero.scrollK.v - 1)));
  const W = window.innerWidth, H = window.innerHeight;
  const i = Math.min(2, Math.floor(k)), f = k - i;
  const a = archState(i, W, H), b = archState(i + 1, W, H);
  const rad = (s) => (s.R !== undefined ? s.R : (W - s.l - s.r) / 2);
  const t = lerp(a.t, b.t, f), r = lerp(a.r, b.r, f), bo = lerp(a.b, b.b, f), l = lerp(a.l, b.l, f), R = lerp(rad(a), rad(b), f);
  const clip = `inset(${t.toFixed(1)}px ${r.toFixed(1)}px ${bo.toFixed(1)}px ${l.toFixed(1)}px round ${R.toFixed(1)}px ${R.toFixed(1)}px 0px 0px)`;
  if (clip !== hero.lastClip) { hero.media.style.clipPath = clip; hero.lastClip = clip; }
}

// etichette dei materiali che compaiono sul video (coordinate normalizzate del master 16:9)
const LABELS = {
  travertino: { win: [2.6, 6.0], pts: [[2.6, 0.59, 0.47], [4.2, 0.61, 0.46], [5.4, 0.66, 0.76], [6.0, 0.65, 0.74]] },
  rovere: { win: [3.3, 5.2], pts: [[3.3, 0.36, 0.72], [4.2, 0.4, 0.63], [5.2, 0.42, 0.62]] },
  bronzo: { win: [4.0, 7.8], pts: [[4.0, 0.07, 0.64], [5.4, 0.07, 0.64], [6.6, 0.1, 0.62], [7.8, 0.08, 0.64]] },
  boucle: { win: [5.0, 8.6], pts: [[5.0, 0.3, 0.6], [6.6, 0.3, 0.55], [7.8, 0.27, 0.58], [8.6, 0.29, 0.57]] },
  vetro: { win: [5.7, 9.2], pts: [[5.7, 0.6, 0.56], [6.6, 0.6, 0.57], [7.8, 0.6, 0.57], [9.2, 0.6, 0.53]] },
  terracotta: { win: [7.4, 10.8], pts: [[7.4, 0.88, 0.58], [9.0, 0.92, 0.42], [10.8, 0.92, 0.42]] },
};
const labelEls = $$('.vlabel').map((el) => ({ el, d: LABELS[el.dataset.k], last: '' }));
function trackAt(pts, t) {
  if (t <= pts[0][0]) return pts[0];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const f = (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
      return [t, lerp(pts[i - 1][1], pts[i][1], f), lerp(pts[i - 1][2], pts[i][2], f)];
    }
  }
  return pts[pts.length - 1];
}
function updateLabels(t) {
  const W = window.innerWidth, H = window.innerHeight;
  const mob = video.dataset.mobile === '1';
  const A = mob ? 0.75 : 16 / 9;
  const vw = Math.max(W, H * A), vh = vw / A, ox = (W - vw) / 2, oy = (H - vh) / 2;
  labelEls.forEach((L) => {
    const [t0, t1] = L.d.win;
    let a = t < t0 || t > t1 ? 0 : Math.min(1, (t - t0) / 0.35, (t1 - t) / 0.35);
    let x = 0, y = 0;
    if (a > 0) {
      const [, nx, ny] = trackAt(L.d.pts, t);
      const xn = mob ? (nx * 1280 - 370) / 540 : nx;
      x = ox + xn * vw; y = oy + ny * vh;
      if (x < 12 || x > W - 12) a = 0;
    }
    const left = x > W * 0.62;
    if (left !== L.left) { L.left = left; L.el.classList.toggle('is-left', left); }
    const s = `${a.toFixed(2)}|${x | 0}|${y | 0}`;
    if (s !== L.last) {
      L.last = s;
      L.el.style.opacity = a;
      L.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  });
}

const tcEl = $('.hero__tc'), barEl = $('.hero__bar i');
let lastTc = '';
function heroTick() {
  if (!hero.inView || reducedMotion) return;
  applyArch();
  const d = video.duration || 12.24;
  const target = hero.vt.p * (d - 0.05);
  if (video.src && video.readyState >= 2 && !video.seeking && Math.abs(video.currentTime - target) > 0.5 / 24) {
    video.currentTime = target;
  }
  const tc = (hero.vt.p * 12.2).toFixed(1).padStart(4, '0');
  if (tc !== lastTc) { lastTc = tc; tcEl.textContent = tc; barEl.style.transform = `scaleX(${hero.vt.p})`; }
  updateLabels(hero.vt.p * d);
}

function setupHero() {
  video.pause();
  const phases = $$('.phase');
  const titleWords = phases.slice(1).map((p) => splitWords($('.phase__title', p)));
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '#hero', start: 'top top', end: () => '+=' + window.innerHeight * 4.5,
      pin: true, scrub: 0.5, anticipatePin: 1,
    },
  });
  tl.to(hero.vt, { p: 1, duration: 1 }, 0);
  tl.to(hero.scrollK, { v: 2, duration: 0.11, ease: 'power2.inOut' }, 0);
  tl.to('.hero__bottom', { autoAlpha: 0, y: 30, duration: 0.04 }, 0.015);
  tl.to(phases[0], { yPercent: -35, autoAlpha: 0, duration: 0.07, ease: 'power2.in' }, 0.085);
  const winIn = [0.17, 0.43, 0.76], winOut = [0.385, 0.715, 0.9];
  phases.slice(1).forEach((ph, i) => {
    tl.set(ph, { autoAlpha: 1 }, winIn[i] - 0.001);
    tl.fromTo(titleWords[i], { yPercent: 115 }, { yPercent: 0, stagger: 0.006, duration: 0.03, ease: 'power3.out' }, winIn[i]);
    tl.fromTo([$('.eyebrow', ph), $('.phase__text', ph)], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.03, stagger: 0.01, ease: 'power2.out' }, winIn[i] + 0.01);
    tl.to(ph, { autoAlpha: 0, yPercent: -12, duration: 0.03, ease: 'power2.in' }, winOut[i]);
  });
  tl.to('.hero__veil', { opacity: 0.35, duration: 0.2 }, 0.75);
  tl.to(hero.scrollK, { v: 3, duration: 0.085, ease: 'power2.inOut' }, 0.9);
  tl.to('.hero__time', { autoAlpha: 0, duration: 0.03 }, 0.9);
  tl.fromTo('.hero__plaque', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.04, ease: 'power2.out' }, 0.95);
  tl.to({}, { duration: 0.001 }, 0.999);

  // il video riceve seek solo quando la sezione è a schermo
  const spacer = $('#hero').parentElement;
  ScrollTrigger.create({
    trigger: spacer.classList.contains('pin-spacer') ? spacer : '#hero', start: 'top bottom', end: 'bottom top',
    onToggle: (s) => { hero.inView = s.isActive; },
  });
  gsap.ticker.add(heroTick);

  // parallax col puntatore: video, testi, etichette su piani diversi
  if (finePointer) {
    const px = gsap.quickTo(hero.plate, 'x', { duration: 1.2, ease: 'power3' });
    const py = gsap.quickTo(hero.plate, 'y', { duration: 1.2, ease: 'power3' });
    const cx = gsap.quickTo('.hero__copy', 'x', { duration: 1.4, ease: 'power3' });
    const cy = gsap.quickTo('.hero__copy', 'y', { duration: 1.4, ease: 'power3' });
    const lx = gsap.quickTo('.hero__labels', 'x', { duration: 1, ease: 'power3' });
    const ly = gsap.quickTo('.hero__labels', 'y', { duration: 1, ease: 'power3' });
    window.addEventListener('pointermove', (e) => {
      if (!hero.inView) return;
      const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      px(nx * -18); py(ny * -12); cx(nx * 14); cy(ny * 8); lx(nx * -30); ly(ny * -18);
    }, { passive: true });
  }
}

function heroIntro() {
  const chars = splitWords($('.wordmark__txt'));
  // il wordmark entra lettera per lettera
  const letters = [];
  chars.forEach((c) => {
    const word = c.textContent; c.textContent = '';
    [...word].forEach((ch) => { const s = document.createElement('span'); s.className = 'l'; s.textContent = ch; c.appendChild(s); letters.push(s); });
  });
  const tl = gsap.timeline();
  if (reducedMotion) {
    hero.introK.v = 1; hero.scrollK.v = 2; applyArch();
    tl.from('.hero__copy, .hero__bottom, .nav', { opacity: 0, duration: 0.5 });
    return;
  }
  tl.to(hero.introK, { v: 1, duration: 1.7, ease: 'expo.inOut', onUpdate: applyArch }, 0)
    .from(letters, { yPercent: 105, duration: 1.3, stagger: 0.07, ease: 'expo.out' }, 0.45)
    .from('.kicker', { autoAlpha: 0, y: 14, duration: 0.8, ease: 'power2.out' }, 0.9)
    .from('.payoff', { autoAlpha: 0, y: 18, duration: 1, ease: 'power2.out' }, 1.0)
    .from('.hero__bottom > *', { autoAlpha: 0, y: 16, stagger: 0.1, duration: 0.8, ease: 'power2.out' }, 1.2)
    .from('.hero__time > *', { autoAlpha: 0, duration: 0.8 }, 1.3)
    .from('.nav', { yPercent: -100, duration: 1, ease: 'expo.out' }, 0.7);
}

// ---------------------------------------------------------------- VUOTO: reveal sfalsato (005)
function setupVuoto() {
  const words = splitWords($('#vuotoText'), { clip: false });
  if (reducedMotion) return;
  gsap.set(words, { x: () => window.innerWidth * 0.9, opacity: 0 });
  gsap.to(words, {
    x: 0, opacity: 1, stagger: 0.02, ease: 'power4.inOut',
    scrollTrigger: { trigger: '#vuoto', start: 'top top', end: 'bottom bottom', scrub: true, pin: '.vuoto__pin', pinSpacing: false },
  });
  gsap.fromTo('.vuoto__eyebrow', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, scrollTrigger: { trigger: '#vuoto', start: 'top 60%', end: 'top 20%', scrub: true } });
  // parallax su piani: arco (lento), immagine nell'arco, campioni fluttuanti (veloci)
  gsap.fromTo('.vuoto__fig', { yPercent: 18 }, { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '#vuoto', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.vuoto__arch img', { yPercent: -8, scale: 1.18 }, { yPercent: 8, scale: 1.08, ease: 'none', scrollTrigger: { trigger: '#vuoto', start: 'top bottom', end: 'bottom top', scrub: true } });
  $$('.float-sw').forEach((el) => {
    const d = parseFloat(el.dataset.depth);
    gsap.fromTo(el, { y: 160 * d }, { y: -160 * d, ease: 'none', scrollTrigger: { trigger: '#vuoto', start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  if (finePointer) {
    const movers = $$('.float-sw, .vuoto__arch').map((el) => ({
      d: parseFloat(el.dataset.depth || 0.6),
      x: gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3' }),
      r: gsap.quickTo(el, 'rotation', { duration: 1.6, ease: 'power3' }),
    }));
    window.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      movers.forEach((m) => { m.x(nx * 40 * m.d); m.r(nx * 6 * m.d); });
    }, { passive: true });
  }
}

// ---------------------------------------------------------------- MATERIA: la stanza Three.js (pin 350vh)
const MATERIA_S = [0.08, 0.25, 0.42, 0.59, 0.76];
function materiaVO() {
  if (!S3) return;
  if (portrait()) { S3.vo.x = 0; S3.vo.y = -0.13; } else { S3.vo.x = window.innerWidth > 1100 ? 0.15 : 0.1; S3.vo.y = 0; }
}
function setupMateria() {
  const chaps = $$('.mchap'), cards = $$('.mcard'), ticks = $$('.materia__ticks i');
  if (reducedMotion) {
    if (S3) {
      const tl = gsap.timeline({ paused: true });
      S3.buildTimeline(tl, MATERIA_S);
      tl.progress(1);
      S3.markDirty();
      Object.assign(S3.camM, S3.shots.final);
      S3.vo.x = 0; S3.vo.y = 0;
    }
    ScrollTrigger.create({ trigger: '#materia', start: 'top bottom', end: 'bottom top', onToggle: (s) => { gl.materia = s.isActive; updateCanvas(); } });
    return;
  }
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '#materia', start: 'top top', end: () => '+=' + window.innerHeight * 3.5,
      pin: true, scrub: 0.6, anticipatePin: 1,
    },
  });
  if (S3) { S3.buildTimeline(tl, MATERIA_S); tl.eventCallback('onUpdate', S3.markDirty); }
  tl.fromTo('.materia__head', { autoAlpha: 1 }, { autoAlpha: 0, y: -40, duration: 0.03, ease: 'power2.in' }, 0.055);
  chaps.forEach((ch, i) => {
    const s = MATERIA_S[i];
    const c = cards[i], inner = $('.mcard__in', c);
    // colore pieno del materiale: la tavola sale, si ferma, esce dall'alto
    tl.fromTo(c, { yPercent: 101 }, { yPercent: 0, duration: 0.02, ease: 'power2.inOut' }, s - 0.012);
    tl.fromTo(inner, { yPercent: -70 }, { yPercent: 0, duration: 0.02, ease: 'power2.inOut' }, s - 0.012);
    tl.to(c, { yPercent: -101, duration: 0.022, ease: 'power2.inOut' }, s + 0.02);
    tl.to(inner, { yPercent: 70, duration: 0.022, ease: 'power2.inOut' }, s + 0.02);
    tl.fromTo(ch, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.025, ease: 'power2.out' }, s + 0.04);
    tl.fromTo($('h3', ch), { yPercent: 100 }, { yPercent: 0, duration: 0.03, ease: 'power3.out' }, s + 0.04);
    if (i < chaps.length - 1) tl.to(ch, { autoAlpha: 0, y: -30, duration: 0.02, ease: 'power2.in' }, s + 0.15);
    else tl.to(ch, { autoAlpha: 0, y: -30, duration: 0.02, ease: 'power2.in' }, 0.925);
    tl.fromTo(ticks[i], { scaleX: 0 }, { scaleX: 1, duration: 0.17 }, s);
  });
  tl.fromTo('.materia__end', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.035, ease: 'power2.out' }, 0.945);
  tl.to({}, { duration: 0.001 }, 0.999);

  const spacer = $('#materia').parentElement;
  ScrollTrigger.create({
    trigger: spacer, start: 'top bottom', end: 'bottom top',
    onToggle: (s) => {
      gl.materia = s.isActive;
      if (s.isActive && S3) { S3.restoreOriginals(); S3.setMode('materia'); materiaVO(); }
      updateCanvas();
    },
  });
}

// ---------------------------------------------------------------- CAMPIONARIO: ventaglio (043)
function setupFan() {
  const fan = $('.fan'), cards = $$('.fan__card'), desc = $('.fan__desc');
  const angle = portrait() ? 6.2 : 7;
  const mid = (cards.length - 1) / 2;
  cards.forEach((c, i) => gsap.set(c, { rotation: angle * (i - mid) }));
  const show = (c) => { desc.textContent = c ? c.dataset.desc : 'Passa sopra un campione, o toccalo.'; };
  cards.forEach((c) => {
    c.addEventListener('mouseenter', () => show(c));
    c.addEventListener('focus', () => show(c));
    c.addEventListener('click', () => {
      const on = !c.classList.contains('is-focus');
      cards.forEach((o) => o.classList.remove('is-focus'));
      c.classList.toggle('is-focus', on);
      fan.classList.toggle('has-focus', on);
      show(on ? c : null);
    });
  });
  fan.addEventListener('mouseleave', () => { if (!fan.classList.contains('has-focus')) show(null); });
  if (reducedMotion) { fan.classList.add('on'); return; }
  gsap.from(cards, {
    rotation: 40, stagger: 0.07, ease: 'elastic.out(1, 0.75)', duration: 1.5,
    scrollTrigger: { trigger: '.fan', start: 'top 75%' },
    onComplete: () => fan.classList.add('on'),
  });
  gsap.fromTo('.camp__fig', { yPercent: 20 }, { yPercent: -15, ease: 'none', scrollTrigger: { trigger: '#campionario', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.camp__title .c', { yPercent: 110, stagger: 0.05, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.camp__title', start: 'top 85%' } });
}

// ---------------------------------------------------------------- COLLEZIONE: card stack (001)
function setupCollezione() {
  const track = $('.coll__track');
  const cards = $$('.ccard', track);
  if (reducedMotion) { track.classList.add('is-native'); return; }
  const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
  const scrollTween = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: { trigger: '.coll__pin', pin: true, scrub: true, start: 'top top', end: () => '+=' + dist(), invalidateOnRefresh: true, anticipatePin: 1 },
  });
  cards.forEach((card, i) => {
    const sgn = i % 2 ? 1 : -1;
    const v = { x: 8 + (i % 3) * 3, y: 3 + (i % 2) * 2, r: 3 + ((i * 7) % 4) };
    gsap.fromTo(card, { rotation: v.r * sgn, xPercent: v.x * sgn, yPercent: v.y * -sgn }, {
      rotation: -v.r * sgn, xPercent: -v.x * sgn, yPercent: -v.y * -sgn, ease: 'none',
      scrollTrigger: { trigger: card, containerAnimation: scrollTween, start: 'left 120%', end: 'right -20%', scrub: true },
    });
  });
  // l'immagine nell'arco si muove più lenta della card (secondo piano)
  $$('.ccard__arch img').forEach((img) => {
    gsap.fromTo(img, { xPercent: -8 }, {
      xPercent: 8, ease: 'none',
      scrollTrigger: { trigger: img.closest('.ccard'), containerAnimation: scrollTween, start: 'left right', end: 'right left', scrub: true },
    });
  });
  // tilt col puntatore
  if (finePointer) {
    $$('.ccard__arch').forEach((a) => {
      const rx = gsap.quickTo(a, 'rotationX', { duration: 0.6, ease: 'power3' });
      const ry = gsap.quickTo(a, 'rotationY', { duration: 0.6, ease: 'power3' });
      a.addEventListener('pointermove', (e) => {
        const b = a.getBoundingClientRect();
        ry(((e.clientX - b.left) / b.width - 0.5) * 12);
        rx(-((e.clientY - b.top) / b.height - 0.5) * 10);
      });
      a.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
  }
  gsap.from('.coll__intro .c', { yPercent: 110, stagger: 0.05, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '#collezione', start: 'top 70%' } });
}

// ---------------------------------------------------------------- CONFIGURATORE
const CFG_TEXT = {
  poltrona: { name: 'Nido', marmo: 'scolpita in travertino', legno: 'tutta in rovere massello', tessuto: 'in bouclé caramello', metallo: 'in bronzo spazzolato', vetro: 'in vetro fumé' },
  tavolo: { name: 'Soglia', marmo: 'in travertino a poro aperto', legno: 'in rovere massello', tessuto: 'rivestito in bouclé', metallo: 'in bronzo spazzolato', vetro: 'in vetro fumé' },
};
const cfgState = { target: 'poltrona', poltrona: 'tessuto', tavolo: 'marmo' };
function cfgVO() {
  if (!S3) return;
  if (portrait()) { S3.vo.x = 0; S3.vo.y = -0.2; } else { S3.vo.x = window.innerWidth > 1100 ? 0.16 : 0.12; S3.vo.y = 0; }
}
function setupConfiguratore() {
  const tabs = $$('.cfg__tab'), sws = $$('.sw'), readout = $('.cfg__readout');
  const paint = () => {
    const t = cfgState.target, m = cfgState[t];
    tabs.forEach((b) => { const on = b.dataset.target === t; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); });
    sws.forEach((b) => b.setAttribute('aria-checked', b.dataset.mat === m));
    readout.innerHTML = `<b>${CFG_TEXT[t].name}</b> <em>${CFG_TEXT[t][m]}</em>`;
  };
  const shot = (t, dur = 1.4) => {
    if (!S3) return;
    const s = S3.shots[t === 'poltrona' ? 'cfgPoltrona' : 'cfgTavolo'];
    gsap.to(S3.camC, { ...s, yaw: 0, duration: reducedMotion ? 0 : dur, ease: 'power3.inOut', overwrite: true });
  };
  tabs.forEach((b) => b.addEventListener('click', () => {
    cfgState.target = b.dataset.target; paint(); shot(cfgState.target);
  }));
  tabs.forEach((b, i) => b.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const n = tabs[(i + 1) % 2]; n.focus(); n.click();
  }));
  sws.forEach((b, i) => {
    b.addEventListener('click', () => {
      const t = cfgState.target;
      if (cfgState[t] === b.dataset.mat) return;
      cfgState[t] = b.dataset.mat; paint();
      if (S3) S3.setMaterial(t, b.dataset.mat, !reducedMotion);
      gsap.fromTo($('.sw__c', b), { scale: 0.82 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.5)' });
    });
    b.addEventListener('keydown', (e) => {
      const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      const n = sws[(i + dir + sws.length) % sws.length]; n.focus(); n.click();
    });
  });
  paint();

  // trascinamento: la camera gira intorno al pezzo (mouse e touch orizzontale)
  const drag = $('.cfg__drag');
  let sx = 0, sy0 = 0, startYaw = 0, dragging = false;
  drag.addEventListener('pointerdown', (e) => {
    if (!S3) return;
    dragging = true; sx = e.clientX; sy0 = e.clientY; startYaw = S3.camC.yaw;
    drag.setPointerCapture(e.pointerId); drag.classList.add('is-drag');
  });
  drag.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const yaw = Math.max(-0.9, Math.min(0.9, startYaw - (e.clientX - sx) * 0.004));
    gsap.to(S3.camC, { yaw, duration: 0.5, ease: 'power3', overwrite: 'auto' });
  });
  const end = () => { dragging = false; drag.classList.remove('is-drag'); };
  drag.addEventListener('pointerup', end); drag.addEventListener('pointercancel', end);

  ScrollTrigger.create({
    trigger: '#configuratore', start: 'top bottom', end: 'bottom top',
    onToggle: (s) => {
      gl.cfg = s.isActive;
      if (s.isActive && S3) {
        S3.setMode('config'); cfgVO();
        ['poltrona', 'tavolo'].forEach((t) => { if (cfgState[t] !== (t === 'poltrona' ? 'tessuto' : 'marmo')) S3.setMaterial(t, cfgState[t], false); });
      }
      updateCanvas();
    },
  });
  if (!reducedMotion) {
    gsap.from('.cfg__panel > *', { autoAlpha: 0, y: 30, stagger: 0.08, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '#configuratore', start: 'top 60%' } });
  }
}

// ---------------------------------------------------------------- FINALE: l'arco si apre sull'interno
function setupFinale() {
  const arch = $('.finale__arch');
  const k = { v: 0 };
  const apply = () => {
    const W = window.innerWidth, H = arch.offsetHeight || window.innerHeight;
    const side = (portrait() ? 0.12 : 0.3) * W * (1 - k.v), top = H * 0.16 * (1 - k.v);
    const R = (W - side * 2) / 2 * (1 - k.v);
    arch.style.clipPath = `inset(${top.toFixed(1)}px ${side.toFixed(1)}px 0px ${side.toFixed(1)}px round ${R.toFixed(1)}px ${R.toFixed(1)}px 0px 0px)`;
  };
  if (reducedMotion) { k.v = 1; apply(); return; }
  apply();
  gsap.to(k, { v: 1, ease: 'none', onUpdate: apply, scrollTrigger: { trigger: '#finale', start: 'top 85%', end: 'top 5%', scrub: 0.5 } });
  gsap.fromTo('.finale__arch img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#finale', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  gsap.from('.finale__title .c', { yPercent: 110, stagger: 0.05, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.finale__title', start: 'top 80%' } });
  gsap.from('.finale__ctas > *', { autoAlpha: 0, y: 24, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.finale__ctas', start: 'top 92%' } });
  window.addEventListener('resize', apply);
}

// ---------------------------------------------------------------- NAV: pallini-materiale
function setupNav() {
  const dots = $$('.ndot');
  const groups = [['#hero', '#vuoto'], ['#materia', '#campionario'], ['#collezione'], ['#configuratore'], ['#finale']];
  const setDot = (i) => dots.forEach((d, k) => {
    d.classList.toggle('is-active', k === i);
    if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
  });
  groups.forEach((g, i) => g.forEach((sel) => {
    const el = $(sel);
    const trig = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
    ScrollTrigger.create({ trigger: trig, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => { if (s.isActive) setDot(i); } });
  }));
  gsap.to('.nav__progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });
  if (!lenis) return;
  // i link interni passano da Lenis (gestiti dal motore); "Riguarda la stanza" torna in cima
}

// ---------------------------------------------------------------- CTA → dialog
function setupDialog() {
  const dlg = $('#ctaDialog'), title = $('#modalTitle');
  let opener = null;
  $$('[data-cta]').forEach((b) => b.addEventListener('click', () => {
    opener = b;
    title.textContent = b.dataset.cta;
    if (lenis) lenis.stop();
    dlg.showModal();
    $('.btn[data-close]', dlg).focus({ preventScroll: true });
  }));
  $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dlg.open) { e.preventDefault(); dlg.close(); } });
  dlg.addEventListener('close', () => { if (lenis) lenis.start(); if (opener) opener.focus({ preventScroll: true }); });
}

// ---------------------------------------------------------------- microinterazioni
function setupMicro() {
  if (!finePointer || reducedMotion) return;
  const cur = document.createElement('div');
  cur.className = 'cur';
  cur.innerHTML = '<span class="cur__ring"></span><span class="cur__label"></span>';
  document.body.appendChild(cur);
  const label = $('.cur__label', cur);
  const xTo = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
  const yTo = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); cur.classList.add('is-on'); }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
  const bind = (el, text) => {
    el.addEventListener('mouseenter', () => { cur.classList.add(text ? 'is-label' : 'is-hover'); label.textContent = text || ''; });
    el.addEventListener('mouseleave', () => { cur.classList.remove('is-label', 'is-hover'); });
  };
  $$('a, button').forEach((el) => bind(el, el.classList.contains('sw') ? 'Scegli' : el.classList.contains('fan__card') ? 'Guarda' : ''));
  $$('[data-cursor]').forEach((el) => bind(el, el.dataset.cursor));
  $$('.ccard__arch').forEach((el) => bind(el, 'Osserva'));
  // pulsanti magnetici
  $$('.magnetic').forEach((b) => {
    const x = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' });
    const y = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.28); y((e.clientY - r.top - r.height / 2) * 0.35);
    });
    b.addEventListener('pointerleave', () => { x(0); y(0); });
  });
}

// ---------------------------------------------------------------- reveal tipografici generici
function setupReveals() {
  ['.materia__title', '.camp__title', '.cfg__title', '.finale__title', '.coll__intro h2'].forEach((s) => { const el = $(s); if (el) splitWords(el); });
  if (reducedMotion) return;
  gsap.from('.cfg__title .c', { yPercent: 110, stagger: 0.06, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.cfg__title', start: 'top 85%' } });
}

// ---------------------------------------------------------------- avvio
const bootList = [
  mediaReady(video.src ? video : null),
  waitVideo('canplaythrough', 4500),
  imgReady(video.poster || 'media/hero-end.jpg'),
  compileScene,
];
setupDialog();
bootForma(bootList).then(() => {
  setupReveals();
  if (!reducedMotion) setupHero(); else { hero.inView = false; }
  setupVuoto();
  setupMateria();
  setupFan();
  setupCollezione();
  setupConfiguratore();
  setupFinale();
  setupNav();
  setupMicro();
  ScrollTrigger.refresh();
  html.classList.add('is-ready');
  const loader = $('.loader');
  gsap.timeline({ onComplete: () => loader.remove() })
    .to('.loader__inner', { autoAlpha: 0, y: -20, duration: 0.45, ease: 'power2.in' })
    .to(loader, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, 0.3);
  gsap.delayedCall(0.45, heroIntro);
  window.addEventListener('resize', () => { applyArch(); if (S3) { if (gl.cfg) cfgVO(); else materiaVO(); } });
});
