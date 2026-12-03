// GRAVITY — Zero-G Showroom · regia
// Lo scroll è la macchina da presa: hero (costellazione) → 5 capitoli con 5 movimenti di camera diversi →
// intermezzo video dei materiali → line-up a carosello. In ogni momento si può prendere una scarpa e girarla.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, webglAvailable, noWebGLFallback,
  isMobile, reducedMotion, splitText, scrubVideo,
} from './_shared/engine/core.js';
import { MODELS, loadModels, createWorld } from './world.js';
import { COLORWAYS, createPost, createAudio, createFloor, createHole, createTrails, createPhysics } from './fx.js';
import { fetchBlob, soundtrack, soundButton, enterGate, exitLoader } from './_shared/engine/experience.js';

// colonna sonora originale: parte solo dal gesto "Entra con musica" (gli effetti sintetici restano a parte, tasto M)
const track = soundtrack('media/music.mp3', { volume: 0.42, key: 'gravity3d-sound' });

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const sineInOut = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const cubicInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const damp = (dt, k) => 1 - Math.exp(-dt * k);
const TAU = Math.PI * 2;
const V3 = THREE.Vector3;
const Y_AXIS = new V3(0, 1, 0);
const html = document.documentElement;
const finePointer = window.matchMedia('(pointer: fine)').matches;

/* ------------------------------------------------------------------ dati dei modelli (dal DOM, nessuna duplicazione) */
const INFO = $$('.chapter').map((ch) => ({
  name: $('.chapter__name', ch).textContent.trim(),
  type: $('.chapter__type', ch).textContent.trim(),
  specs: $$('.specs li', ch).map((li) => li.textContent.trim()),
  accent: getComputedStyle(ch).getPropertyValue('--c').trim() || MODELS[0].accent,
}));

/* ------------------------------------------------------------------ scroll */
const lenis = smoothScroll();
let scrollLocks = 0;
function lockScroll() {
  scrollLocks++;
  if (lenis) lenis.stop();
  html.style.overflow = 'hidden';
}
function unlockScroll() {
  scrollLocks = Math.max(0, scrollLocks - 1);
  if (scrollLocks) return;
  if (lenis) lenis.start();
  html.style.overflow = '';
}

/* ------------------------------------------------------------------ dialog concept (CTA) */
function setupDialog() {
  const dlg = $('#concept-dialog');
  let opener = null;
  $$('[data-dialog]').forEach((b) => b.addEventListener('click', () => {
    opener = b;
    dlg.showModal();
    lockScroll();
    $('[data-close]', dlg).focus();
  }));
  $('[data-close]', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { unlockScroll(); if (opener) opener.focus({ preventScroll: true }); });
}

/* ------------------------------------------------------------------ CTA magnetiche */
function setupMagnets() {
  if (!finePointer || reducedMotion) return;
  $$('.btn--primary, .round').forEach((b) => {
    const xTo = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.22);
      yTo((e.clientY - r.top - r.height / 2) * 0.3);
    });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* ------------------------------------------------------------------ cursore con etichetta */
const cursor = (() => {
  const el = $('.cursor');
  const label = $('.cursor__label', el);
  if (!finePointer || isMobile) { el.remove(); return { set() {} }; }
  html.classList.add('has-cursor');
  const xTo = gsap.quickTo(el, 'x', { duration: 0.28, ease: 'power3' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.28, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
  let ui = false;
  document.addEventListener('pointerover', (e) => {
    ui = !!e.target.closest('a, button, [tabindex="0"]:not([data-surface])');
    el.classList.toggle('is-hover', ui && !el.classList.contains('is-label'));
  });
  let cur = '';
  return {
    set(text) {
      if (text === cur) return;
      cur = text;
      label.textContent = text;
      el.classList.toggle('is-label', !!text);
      el.classList.toggle('is-hover', !text && ui);
    },
  };
})();

/* ------------------------------------------------------------------ intermezzo video */
// v2: il video leggero arriva dal preload (URL blob, tutto in memoria); dopo l'ingresso si scarica la versione HD
// all-intra (1920×1080 / 1440×812) e la si sostituisce senza salti appena serve.
const lab = { blob: null, hd: null, started: false };
function labSwap(url) {
  const video = $('.materials__video');
  const t = video.currentTime;
  video.addEventListener('loadeddata', () => {
    if (t) video.currentTime = t;
    video.dataset.hd = '1';
    video.dispatchEvent(new CustomEvent('hd-ready'));
  }, { once: true });
  video.src = url;
  video.load();
}
function labHd(url) {
  if (!url || url.indexOf('blob:') !== 0) return;
  lab.hd = url;
  if (lab.started) labSwap(url);
}
function setupVideo() {
  const sec = $('#materiali');
  const video = $('.materials__video', sec);
  const media = $('.materials__media', sec);
  video.poster = isMobile ? video.dataset.posterMobile : video.dataset.poster;
  // il video si carica solo quando la sezione si avvicina (un solo video decodificato alla volta)
  ScrollTrigger.create({
    trigger: sec, start: 'top bottom+=120%', once: true,
    onEnter: () => {
      if (reducedMotion) return; // movimento ridotto: resta il poster
      video.preload = 'auto';
      lab.started = true;
      if (lab.hd) labSwap(lab.hd);
      else video.src = lab.blob || (isMobile ? video.dataset.srcMobile : video.dataset.src);
      scrubVideo(video, sec, { start: 'top top', end: 'bottom bottom' });
    },
  });
  const callouts = $$('.callout', sec);
  const head = [$('.kicker', sec), $('.materials__title', sec)];
  if (reducedMotion) return;
  const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true } });
  const titleChars = splitText($('.materials__title', sec), 'chars');
  tl.fromTo(media, { '--iris': '14%' }, { '--iris': '78%', ease: 'power2.inOut', duration: 0.16 }, 0)
    .fromTo(head, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, stagger: 0.03, duration: 0.06 }, 0.04)
    .fromTo(titleChars, { yPercent: 110, rotate: 6 }, { yPercent: 0, rotate: 0, stagger: 0.003, duration: 0.05, ease: 'power3.out' }, 0.05);
  // tempi allineati alla clip (12,2 s): 0-2,5 s maglia · 2,5-6 s gabbia · 6-8,5 s lattice · poi la scarpa intera
  const AT = [0.08, 0.22, 0.5];
  callouts.forEach((c, i) => {
    tl.fromTo(c, { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 0, duration: 0.05 }, AT[i]);
    if (i < callouts.length - 1) tl.to(c, { autoAlpha: 0.38, duration: 0.04 }, AT[i + 1]);
  });
  tl.to($('.materials__copy', sec), { autoAlpha: 0, y: -30, duration: 0.06 }, 0.93).set({}, {}, 1);
}

/* ------------------------------------------------------------------ fallback senza WebGL */
async function fallbackMode(ld) {
  noWebGLFallback();
  document.body.setAttribute('data-no-webgl', '');
  const loader = $('.loader');
  if (loader && ld) {
    await ld.finish({ timeout: true });
    await enterGate({ loader, track });
    await exitLoader(loader);
    ld.stop();
  } else if (loader) {
    loader.remove();
  }
  unlockScroll();
  ScrollTrigger.refresh();
}

/* ------------------------------------------------------------------ loader v2: orbite che si chiudono coi byte veri */
// Cinque orbite, una per modello: l'arco si chiude con il download reale del GLB (fetch + stream → URL blob al
// GLTFLoader). Il wordmark fluttua a gravità zero e si allinea quando tutto è carico. Poi la porta d'ingresso.
const mb = (n) => (n / 1048576).toFixed(1).replace('.', ',');
function createLoader() {
  const loader = $('.loader');
  const pctEl = $('.loader__pct b');
  const arcs = $$('.loader__arc');
  const sats = $$('.loader__sat');
  const rows = $$('.loader__log li');
  const letters = $$('.loader__brand span');
  const useLab = !reducedMotion;
  const labUrl = isMobile ? $('.materials__video').dataset.srcMobile : $('.materials__video').dataset.src;
  // pesi in byte attesi (aggiornati dal content-length vero appena arriva)
  const want = [...MODELS.map((m) => m.bytes), useLab ? (isMobile ? 2153888 : 5164569) : 0];
  const got = want.map(() => 0);
  const parts = { fonts: 0, world: 0 };
  const shown = { v: 0 };
  const total = () => {
    const bytes = got.reduce((a, b) => a + b, 0) / Math.max(1, want.reduce((a, b) => a + b, 0));
    return bytes * 0.86 + parts.fonts * 0.04 + parts.world * 0.1;
  };
  const setRow = (i, txt, done) => {
    const r = rows[i];
    if (!r) return;
    $('b', r).textContent = txt;
    if (done) r.classList.add('is-done');
  };
  if (!useLab) setRow(5, 'poster', true);

  // gravità zero: le lettere fluttuano finché il caricamento non finisce
  const drift = [];
  if (!reducedMotion) {
    gsap.from('.loader__system', { scale: 0.6, autoAlpha: 0, rotate: -40, duration: 1.4, ease: 'expo.out' });
    gsap.from(letters, { yPercent: 120, autoAlpha: 0, duration: 1, stagger: 0.06, ease: 'expo.out', delay: 0.15 });
    gsap.from(rows, { x: -14, autoAlpha: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out', delay: 0.35 });
    letters.forEach((l, i) => {
      drift.push(gsap.to(l, {
        y: gsap.utils.random(-12, 12), rotation: gsap.utils.random(-9, 9), x: gsap.utils.random(-4, 4),
        duration: gsap.utils.random(1.6, 2.6), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1 + i * 0.05,
      }));
    });
  }

  let raf = 0;
  const render = () => {
    const target = total();
    // mostrato = reale ammorbidito: non va mai oltre i byte scaricati
    shown.v = Math.min(target, shown.v + Math.max((target - shown.v) * 0.12, 0.002));
    pctEl.textContent = String(Math.round(shown.v * 100));
    arcs.forEach((a, i) => {
      const p = want[i] ? got[i] / want[i] : 1;
      a.style.strokeDashoffset = String(100 - p * 100);
      if (sats[i]) sats[i].setAttribute('transform', `rotate(${(p * 360).toFixed(1)} 200 200)`);
    });
    raf = requestAnimationFrame(render);
  };
  render();

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { parts.fonts = 1; });
  let labJob = Promise.resolve(null);
  if (useLab) {
    labJob = fetchBlob(labUrl, (g, t) => {
      if (t) want[5] = t;
      got[5] = g;
      setRow(5, t ? `${mb(g)} / ${mb(t)} MB` : `${mb(g)} MB`);
    }).then((u) => { got[5] = want[5]; setRow(5, `${mb(want[5])} MB · OK`, true); return u; });
  }

  return {
    onModel(i, g, t, done) {
      want[i] = t;
      got[i] = g;
      setRow(i, done ? `${mb(t)} MB · 2K · OK` : `${mb(g)} / ${mb(t)} MB`, done);
    },
    worldReady() { parts.world = 1; },
    labJob,
    /** tutto carico (o timeout di sicurezza): le lettere si allineano, il log lascia il posto alla porta */
    async finish({ timeout = false } = {}) {
      if (timeout) { want.forEach((w, i) => { got[i] = w; }); parts.fonts = 1; }
      parts.world = 1;
      await new Promise((r) => { const w = () => (shown.v >= 0.999 ? r() : requestAnimationFrame(w)); w(); });
      loader.classList.add('is-loaded-all');
      drift.forEach((t) => t.kill());
      if (!reducedMotion) {
        gsap.to(letters, { x: 0, y: 0, rotation: 0, duration: 0.9, stagger: 0.04, ease: 'back.out(2.2)' });
        await gsap.to(rows, { autoAlpha: 0, y: -10, duration: 0.3, stagger: 0.03, ease: 'power2.in' });
      } else {
        gsap.set(rows, { autoAlpha: 0 });
      }
    },
    stop() { cancelAnimationFrame(raf); },
  };
}

/** Uscita: le orbite schizzano verso lo spettatore, le lettere si disperdono, il fondo si apre come un portale. */
function loaderExit(ld, intro) {
  const loader = $('.loader');
  const tl = gsap.timeline({ paused: true, onComplete: () => ld.stop() });
  if (reducedMotion) {
    tl.to(loader, { autoAlpha: 0, duration: 0.3 }).add(() => intro && intro(), 0);
    return tl;
  }
  tl.to('.loader__enter > *', { autoAlpha: 0, y: -12, duration: 0.3, stagger: 0.04, ease: 'power2.in' }, 0)
    .to('.loader__pct', { autoAlpha: 0, scale: 0.6, duration: 0.3, ease: 'power2.in' }, 0)
    .to('.loader__brand span', {
      x: (i) => (i - 3) * gsap.utils.random(40, 90), y: () => gsap.utils.random(-120, 120), rotation: () => gsap.utils.random(-70, 70),
      autoAlpha: 0, duration: 0.9, stagger: { each: 0.03, from: 'center' }, ease: 'power3.in',
    }, 0.1)
    .to('.loader__system', { scale: 7, autoAlpha: 0, duration: 1.1, ease: 'expo.in' }, 0.15)
    .fromTo(loader, { '--hole': '-1%' }, { '--hole': '120%', duration: 1.3, ease: 'expo.inOut' }, 0.45)
    .add(() => intro && intro(), 0.5);
  return tl;
}

/* ================================================================== 3D */
async function start(ld) {
  const stage = createStage({ fov: 35, near: 0.02, far: 90, cameraPosition: [0, 0, 8], exposure: 1.02 });
  let roots;
  // timeout di sicurezza: oltre 12 s si entra comunque (i modelli continuano ad arrivare)
  const all = Promise.all([loadModels(null, ld.onModel), ld.labJob]);
  const late = new Promise((r) => setTimeout(() => r('late'), 12000));
  try {
    const first = await Promise.race([all, late]);
    if (first === 'late') { ld.finish({ timeout: true }); [roots] = await all; } else [roots, lab.blob] = first;
  } catch (err) {
    fallbackMode(ld);
    return;
  }
  if (!lab.blob) ld.labJob.then((u) => { lab.blob = u; });
  await Promise.race([document.fonts ? document.fonts.ready : null, new Promise((r) => setTimeout(r, 2500))]);
  const world = createWorld(stage, roots, { mobile: isMobile });
  const show = runShowroom(stage, world);
  ld.worldReady();
  await ld.finish();
  // porta d'ingresso: con musica o in silenzio (mai audio senza gesto)
  await enterGate({ loader: $('.loader'), track });
  await exitLoader($('.loader'), { timeline: loaderExit(ld, show.intro) });
  // dopo l'ingresso: il video dei materiali in HD, scaricato in background
  if (!reducedMotion) {
    const v = $('.materials__video');
    gsap.delayedCall(1.2, () => fetchBlob(isMobile ? v.dataset.hdSrcMobile : v.dataset.hdSrc).then(labHd));
  }
}

function runShowroom(stage, world) {
  const { camera, renderer } = stage;
  const pods = world.pods;
  const canvas = renderer.domElement;

  /* -------------------------------------------- layout */
  const aspect = () => innerWidth / innerHeight;
  const isTall = () => aspect() < 0.85;
  // costellazione della hero: posizione, heading (yaw), inclinazioni x/z (gravità zero)
  const HERO_WIDE = [
    { p: [0.1, -0.12, 1.05], h: -0.52, rx: 0.06, rz: 0.1 },
    { p: [-1.95, 0.6, -0.75], h: 0.62, rx: -0.14, rz: -0.16 },
    { p: [2.0, 0.68, -1.15], h: 2.6, rx: 0.12, rz: 0.15 },
    { p: [-1.25, -0.62, -0.35], h: -0.18, rx: 0.22, rz: -0.2 },
    { p: [1.5, -0.6, -0.1], h: 2.75, rx: -0.12, rz: 0.16 },
  ];
  const HERO_TALL = [
    { p: [0.0, -0.08, 0.75], h: -0.45, rx: 0.06, rz: 0.1 },
    { p: [-0.36, 1.32, -0.95], h: 0.6, rx: -0.12, rz: -0.14 },
    { p: [0.42, 0.7, -1.45], h: 2.6, rx: 0.12, rz: 0.15 },
    { p: [-0.38, -0.86, -0.5], h: -0.22, rx: 0.2, rz: -0.18 },
    { p: [0.4, -1.5, -1.15], h: 3.5, rx: -0.14, rz: 0.18 },
  ];
  const heroCfg = () => {
    if (isTall()) return { L: HERO_TALL, dist: 5.35, fov: 42, pitch: 0.06, ty: 0.02, sy: 0.07 };
    const a = aspect();
    return { L: HERO_WIDE, dist: 5.3 * Math.pow(Math.max(1, 1.62 / a), 0.95), fov: 35, pitch: 0.1, ty: -0.04, sy: a < 1.3 ? 0.1 : 0.08 };
  };
  // distanza extra delle inquadrature sugli schermi stretti (scarpa grande ma intera)
  const distFactor = () => (isTall() ? 1.62 : aspect() < 1.35 ? 1.22 : 1);
  const LINEUP_CENTER = new V3(0, 0, 0);

  /* -------------------------------------------- stato */
  const state = {
    sY: scrollY, T: 0, mixL: 0, tStart: 0,
    orbit: { yaw: 0, pitch: 0, yawV: 0, pitchV: 0, dragging: false },
    hover: -1, introP: reducedMotion ? 1 : 0,
    carousel: { cur: 0 }, selected: 0, spinDrag: false,
  };
  pods.forEach((p, i) => {
    p.introK = reducedMotion ? 1 : 0;
    p.introFrom = new V3((i - 2) * 2.6 + (Math.random() - 0.5), (Math.random() - 0.5) * 3, -26 - i * 7);
    p.dir = i % 2 ? -1 : 1;
    p.bobPhase = i * 1.7;
    p.look = new THREE.Vector2();
    p.hitGlow = 0;
  });

  /* -------------------------------------------- effetti speciali: sistemi */
  const audio = createAudio();
  const post = createPost(renderer);
  const floor = createFloor(world.scene);
  const holeFx = createHole(world.scene);
  const trails = createTrails(world.scene, MODELS.map((m) => m.accent));
  const phys = createPhysics(pods.length);
  // il render lo fa questo modulo: diretto, oppure con il pass di post-processing quando serve
  stage.setActive(false);
  const fx = {
    gravity: false, floorK: 0, torch: false, torchK: 0, disco: false, discoK: 0, warp: 0, sv: 0, prevY: scrollY, now: 0,
    hole: { held: false, s: 0, pos: new V3(), target: new V3(), timer: 0 },
    shock: { t0: -99, k: 0, x: 0.5, y: 0.5 },
    burst: { t0: -99, k: 0, pos: new V3() },
  };

  /* -------------------------------------------- mappa scroll → tempo di racconto T */
  // T: 0 hero · 2k+1..2k+2 movimento del capitolo k · in mezzo i voli · 10..11 verso la line-up
  const chapters = $$('.chapter');
  const videoSec = $('#materiali');
  const lineupSec = $('#lineup');
  const M = { knots: [[0, 0]], vTop: 1e9, vEnd: 1e9, lTop: 1e9, lLen: 1 };
  function measure() {
    const vh = innerHeight;
    const sy = scrollY;
    const top = (el) => el.getBoundingClientRect().top + sy;
    const knots = [[0, 0]];
    chapters.forEach((el, k) => {
      const t = top(el), len = el.offsetHeight - vh;
      knots.push([t + 0.18 * len, 2 * k + 1], [t + 0.92 * len, 2 * k + 2]);
    });
    M.vTop = top(videoSec);
    M.vEnd = M.vTop + videoSec.offsetHeight - vh;
    M.lTop = top(lineupSec);
    M.lLen = lineupSec.offsetHeight - vh;
    knots.push([M.vTop, 10.55], [M.lTop - vh * 0.6, 11]);
    M.knots = knots;
  }
  function TfromY(y) {
    const k = M.knots;
    if (y <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) {
      if (y <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (y - k[i - 1][0]) / Math.max(1, k[i][0] - k[i - 1][0]));
    }
    return k[k.length - 1][1];
  }
  ScrollTrigger.addEventListener('refresh', measure);
  measure();

  /* -------------------------------------------- pose di camera */
  const mkPose = () => ({ pos: new V3(), target: new V3(), up: new V3(0, 1, 0), fov: 35, roll: 0, near: 0.02, sx: 0, sy: 0 });
  const copyPose = (o, a) => { o.pos.copy(a.pos); o.target.copy(a.target); o.up.copy(a.up); o.fov = a.fov; o.roll = a.roll; o.near = a.near; o.sx = a.sx; o.sy = a.sy; return o; };
  const lerpPose = (o, a, b, t) => {
    o.pos.lerpVectors(a.pos, b.pos, t); o.target.lerpVectors(a.target, b.target, t);
    o.up.lerpVectors(a.up, b.up, t).normalize();
    o.fov = lerp(a.fov, b.fov, t); o.roll = lerp(a.roll, b.roll, t); o.near = lerp(a.near, b.near, t);
    o.sx = lerp(a.sx, b.sx, t); o.sy = lerp(a.sy, b.sy, t); return o;
  };
  const PA = mkPose(), PB = mkPose(), PC = mkPose(), PI = mkPose(), POSE = mkPose();
  const tv = new V3(), tv2 = new V3(), tv3 = new V3();
  const frameM = new THREE.Matrix4();

  function heroPose(o) {
    const c = heroCfg();
    const e = state.introP;
    const yaw = state.orbit.yaw + lerp(-0.85, 0, e) + (reducedMotion ? 0 : stage.pointer.sx * 0.12);
    const pitch = clamp(c.pitch + state.orbit.pitch + lerp(0.32, 0, e) + (reducedMotion ? 0 : stage.pointer.sy * -0.06), -0.45, 0.7);
    const dist = c.dist * lerp(2.4, 1, e);
    o.target.set(0, c.ty, 0);
    o.pos.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(o.target);
    o.up.set(0, 1, 0);
    o.fov = c.fov; o.roll = lerp(0.3, 0, e); o.near = 0.05; o.sx = 0; o.sy = c.sy;
    return o;
  }

  // pose dei capitoli nel sistema locale della scarpa (lunghezza 1, punta +X, fianco esterno +Z, alto +Y)
  // dal davanti (punta forata) al tallone, lungo il fianco esterno: la scarpa resta nella metà destra dell'inquadratura
  const HALO_P = [[1.4, 0.5, 1.1], [0.88, 0.25, 0.44], [0.46, 0.21, 0.36], [0.0, 0.3, 0.38], [-0.52, 0.37, 0.4], [-1.3, 0.46, 1.2]].map((a) => new V3(...a));
  const HALO_T = [[0, 0, 0], [0.25, 0, 0.05], [-0.05, 0.02, 0.06], [-0.4, 0.06, 0.04], [-0.3, 0.05, 0], [0, 0, 0]].map((a) => new V3(...a));
  const haloPos = new THREE.CatmullRomCurve3(HALO_P, false, 'centripetal');
  const haloTgt = new THREE.CatmullRomCurve3(HALO_T, false, 'centripetal');
  const DEG = Math.PI / 180;
  const SHOTS = [
    // 0 · G-0 ORBIT — dolly zoom: la camera avanza e il campo si allarga, la scarpa resta della stessa misura
    (u, o) => {
      const e = sineInOut(u);
      const az = lerp(0.4, 0.62, e), el = 0.14;
      const dist = lerp(7.5, 1.5, e);
      const K = 1.5 * Math.tan(31 * DEG);
      o.fov = (2 * Math.atan(K / dist)) / DEG;
      o.pos.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist);
      o.target.set(0, 0, 0); o.roll = 0; o.near = 0.03; o.w = 1;
    },
    // 1 · G-1 PULSE — orbita di 180° passando dal tallone infrarosso
    (u, o) => {
      const e = sineInOut(u);
      const phi = lerp(0.95, 0.95 - Math.PI, e);
      const r = 2.3 + 0.2 * Math.sin(Math.PI * e);
      o.pos.set(Math.sin(phi) * r, lerp(0.12, 0.6, e), Math.cos(phi) * r);
      o.target.set(0, 0.05, 0); o.fov = 31; o.roll = 0; o.near = 0.03; o.w = 1;
    },
    // 2 · G-2 DRIFT — crane dall'alto fino alla suola
    (u, o) => {
      const e = sineInOut(u);
      const a = lerp(1.3, -0.52, e), phi = lerp(0.22, 0.62, e), r = 2.15;
      o.pos.set(Math.sin(phi) * Math.cos(a) * r, Math.sin(a) * r, Math.cos(phi) * Math.cos(a) * r);
      o.target.set(0, lerp(0.05, -0.1, e), 0); o.fov = 32; o.roll = 0; o.near = 0.03; o.w = 1;
    },
    // 3 · G-3 TERRA — carrellata laterale con rollio controllato
    (u, o) => {
      const e = sineInOut(u);
      o.pos.set(lerp(1.8, -1.6, e), lerp(0.02, 0.42, e), 2.05 - 0.22 * Math.sin(Math.PI * e));
      o.target.set(lerp(0.42, -0.38, e), 0, 0);
      o.roll = lerp(-0.45, 0.34, smooth(e)); o.fov = 33; o.near = 0.03; o.w = 1;
    },
    // 4 · G-4 HALO — passaggio radente a pochi centimetri dalla tomaia
    (u, o) => {
      const e = sineInOut(u);
      haloPos.getPointAt(e, o.pos);
      haloTgt.getPointAt(e, o.target);
      o.fov = lerp(44, 34, e) * (isTall() ? 1.3 : 1); o.roll = Math.sin(e * Math.PI) * -0.08; o.near = 0.01;
      o.w = Math.max(0.3, Math.pow(2 * e - 1, 2)); // da vicino poca distanza extra su mobile
    },
  ];
  const local = { pos: new V3(), target: new V3(), fov: 35, roll: 0, near: 0.02, w: 1 };
  function chapterPose(k, u, o) {
    const p = pods[k];
    SHOTS[k](clamp(u), local);
    const df = lerp(1, distFactor(), local.w);
    tv.copy(local.pos).sub(local.target).multiplyScalar(df).add(local.target);
    frameM.compose(p.base, p.restQuat, tv3.set(1, 1, 1));
    o.pos.copy(tv).applyMatrix4(frameM);
    o.target.copy(local.target).applyMatrix4(frameM);
    o.up.set(0, 1, 0).applyQuaternion(p.restQuat);
    o.fov = local.fov; o.roll = local.roll; o.near = local.near;
    const tall = isTall();
    const side = k % 2 === 0 ? 1 : -1;
    o.sx = tall ? 0 : side * (aspect() < 1.35 ? 0.13 : 0.17);
    o.sy = tall ? 0.17 : 0;
    return o;
  }

  function lineupPose(o) {
    const tall = isTall();
    o.target.copy(LINEUP_CENTER).add(tv.set(0, tall ? 0.0 : 0.02, -0.35));
    o.pos.copy(o.target).add(tv.set(0, tall ? 0.55 : 0.5, tall ? 4.3 : 3.7 * (aspect() < 1.35 ? 1.2 : 1)));
    o.up.set(0, 1, 0);
    o.fov = tall ? 40 : 32; o.roll = 0; o.near = 0.05; o.sx = 0; o.sy = tall ? 0.1 : -0.02;
    return o;
  }

  // volo fra due pose: curva sollevata, mira che gira in anticipo, leggera inclinazione in virata
  function flight(a, b, t, o) {
    const e = cubicInOut(clamp(t));
    const d = a.pos.distanceTo(b.pos);
    tv.lerpVectors(a.pos, b.pos, 0.5).add(tv2.set(0, 0.5 + d * 0.16, 0));
    const ie = 1 - e;
    o.pos.copy(a.pos).multiplyScalar(ie * ie).addScaledVector(tv, 2 * ie * e).addScaledVector(b.pos, e * e);
    const et = cubicInOut(clamp(t * 1.25));
    o.target.lerpVectors(a.target, b.target, et);
    o.up.lerpVectors(a.up, b.up, e).normalize();
    o.fov = lerp(a.fov, b.fov, e);
    // virata: segno dello spostamento laterale rispetto alla camera di partenza
    tv2.subVectors(a.target, a.pos).cross(a.up).normalize();
    const lateral = tv3.subVectors(b.pos, a.pos).dot(tv2);
    o.roll = lerp(a.roll, b.roll, e) + Math.sin(Math.PI * e) * clamp(-lateral * 0.05, -0.32, 0.32);
    o.near = Math.min(a.near, b.near);
    o.sx = lerp(a.sx, b.sx, e); o.sy = lerp(a.sy, b.sy, e);
    return o;
  }

  function poseAt(T, o) {
    if (reducedMotion) {
      // movimento ridotto: camera statica per capitolo, tagli netti
      if (T < 0.5) return heroPose(o);
      if (T >= 10.3) return lineupPose(o);
      const k = clamp(Math.floor((T - 0.5) / 2), 0, 4);
      return chapterPose(k, [0.6, 0.45, 0.5, 0.5, 1][k], o);
    }
    if (T <= 0) return heroPose(o);
    if (T < 1) return flight(heroPose(PA), chapterPose(0, 0, PB), T, o);
    if (T >= 11) return lineupPose(o);
    if (T >= 10) return flight(chapterPose(4, 1, PA), lineupPose(PB), T - 10, o);
    const k = Math.floor((T - 1) / 2);
    const r = T - 1 - 2 * k;
    if (r <= 1) return chapterPose(k, r, o);
    return flight(chapterPose(k, 1, PA), chapterPose(k + 1, 0, PB), r - 1, o);
  }

  /* -------------------------------------------- ispezione */
  const panel = $('.inspect');
  const insp = { active: false, closing: false, i: -1, mix: 0, dist: 1.9, distT: 1.9, dir: new V3(), yawV: 0, pitchV: 0, opener: null };
  const inspLimits = () => (isTall() ? [2.1, 4.6] : [1.15, 3.0]);
  function openInspect(i, opener) {
    if (insp.active || i < 0) return;
    const p = pods[i];
    insp.active = true; insp.closing = false; insp.i = i;
    insp.opener = opener || null;
    tv.set(0.35, 0.22, 1).normalize().applyQuaternion(p.restQuat);
    tv2.copy(camera.position).sub(p.pod.position).normalize();
    insp.dir.copy(tv).lerp(tv2, 0.35).normalize();
    insp.dist = insp.distT = isTall() ? 3.4 : 2.2;
    insp.yawV = 0; insp.pitchV = 0;
    const info = INFO[i];
    $('.inspect__idx', panel).textContent = `Modello ${String(i + 1).padStart(2, '0')} / 05`;
    $('.inspect__name', panel).textContent = info.name;
    $('.inspect__type', panel).textContent = info.type;
    $('.inspect__specs', panel).innerHTML = info.specs.map((s) => `<li>${s}</li>`).join('');
    $('.inspect__panel', panel).style.setProperty('--c', info.accent);
    labOpen(i);
    panel.hidden = false;
    html.classList.add('is-inspecting');
    lockScroll();
    cursor.set('');
    state.hover = -1;
    gsap.killTweensOf(insp, 'mix');
    gsap.to(insp, { mix: 1, duration: reducedMotion ? 0 : 1.25, ease: 'power3.inOut' });
    gsap.fromTo('.inspect__panel', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: reducedMotion ? 0 : 0.6, delay: reducedMotion ? 0 : 0.45, ease: 'power3.out' });
    $('.inspect__name', panel).focus({ preventScroll: true });
  }
  function closeInspect() {
    if (!insp.active || insp.closing) return;
    insp.closing = true;
    labClose(insp.i);
    gsap.killTweensOf(insp, 'mix');
    gsap.to(insp, {
      mix: 0, duration: reducedMotion ? 0 : 1.05, ease: 'power3.inOut',
      onComplete: () => { insp.active = false; insp.closing = false; insp.i = -1; },
    });
    gsap.to('.inspect__panel', {
      opacity: 0, y: 16, duration: reducedMotion ? 0 : 0.3, ease: 'power2.in',
      onComplete: () => { if (insp.closing || !insp.active) panel.hidden = true; },
    });
    html.classList.remove('is-inspecting');
    unlockScroll();
    if (insp.opener && insp.opener.isConnected) insp.opener.focus({ preventScroll: true });
  }
  function inspectPose(o) {
    const p = pods[insp.i];
    const tall = isTall();
    o.target.copy(p.pod.position);
    o.pos.copy(insp.dir).multiplyScalar(insp.dist).add(o.target);
    o.up.set(0, 1, 0);
    o.fov = tall ? 38 : 32; o.roll = 0; o.near = 0.02;
    o.sx = tall ? 0 : -0.13; o.sy = tall ? 0.2 : 0;
    return o;
  }
  // rotazione libera della scarpa attorno agli assi della camera
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qParent = new THREE.Quaternion(), qInv = new THREE.Quaternion();
  const camRight = new V3(), camUp = new V3();
  function rotateUser(p, yaw, pitch) {
    camRight.setFromMatrixColumn(camera.matrixWorld, 0);
    camUp.setFromMatrixColumn(camera.matrixWorld, 1);
    qa.setFromAxisAngle(camUp, yaw);
    qb.setFromAxisAngle(camRight, pitch);
    qa.multiply(qb);
    qParent.copy(p.pod.quaternion).multiply(p.spinner.quaternion);
    qInv.copy(qParent).invert();
    // U' = P⁻¹ · R · P · U
    qb.copy(qInv).multiply(qa).multiply(qParent);
    p.userQuat.premultiply(qb).normalize();
  }
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-close-inspect')) closeInspect();
    if (b.dataset.rot) insp.yawV += Number(b.dataset.rot) * 3.2;
    if (b.dataset.zoom) zoomInspect(Number(b.dataset.zoom) > 0 ? 0.8 : 1.25);
  });
  function zoomInspect(f) {
    const [a, b] = inspLimits();
    insp.distT = clamp(insp.distT * f, a, b);
  }

  /* -------------------------------------------- laboratorio: ologramma e colorway concept */
  const holoBtn = $('.lab__holo', panel);
  const swatches = $('.lab__swatches', panel);
  const lab = { holo: false, cw: pods.map(() => 0) };
  const swatchColor = (i, v) => {
    if (v.tint[3] > 0.4) return `rgb(${v.tint.slice(0, 3).map((c) => Math.round(clamp(c / 1.4) * 255)).join(',')})`;
    const c = new THREE.Color(MODELS[i].accent).offsetHSL(v.hue / TAU, 0, 0);
    return `#${c.getHexString()}`;
  };
  function renderSwatches(i) {
    swatches.innerHTML = COLORWAYS[i].map((v, k) => `<button class="chip" type="button" role="radio" aria-checked="${k === lab.cw[i]}" data-cw="${k}" style="--sw:${swatchColor(i, v)}"><i aria-hidden="true"></i>${v.name}</button>`).join('');
  }
  function setColorway(i, k) {
    const p = pods[i], u = p.fx, v = COLORWAYS[i][k];
    if (k === lab.cw[i] && u.uSweep.value < -0.9) return;
    gsap.killTweensOf(u.uSweep);
    // la pennellata parte dalla punta e corre verso il tallone
    // nello shader la parte con x > uSweep usa la variante A, il resto la B:
    // A = nuova, B = attuale, uSweep da +0,62 (punta) a −0,62 (tallone)
    const cur = COLORWAYS[i][lab.cw[i]];
    u.uHueA.value = v.hue; u.uTintA.value.fromArray(v.tint);
    u.uHueB.value = cur.hue; u.uTintB.value.fromArray(cur.tint);
    lab.cw[i] = k;
    const done = () => { u.uSweep.value = -1; };
    if (reducedMotion) done();
    else gsap.fromTo(u.uSweep, { value: 0.62 }, { value: -0.62, duration: 1.15, ease: 'power2.inOut', onComplete: done });
    $$('[data-cw]', swatches).forEach((b) => b.setAttribute('aria-checked', String(Number(b.dataset.cw) === k)));
    audio.whoosh(0.4);
  }
  function setHolo(i, on) {
    const u = pods[i].fx;
    lab.holo = on;
    holoBtn.setAttribute('aria-pressed', String(on));
    gsap.killTweensOf(u.uScanY);
    if (on) {
      pods[i].showWire(true);
      u.uHolo.value = 1;
      gsap.fromTo(u.uScanY, { value: -0.36 }, { value: 0.36, duration: reducedMotion ? 0 : 1.3, ease: 'power1.inOut' });
      audio.ping();
    } else {
      gsap.to(u.uScanY, {
        value: -0.36, duration: reducedMotion ? 0 : 0.8, ease: 'power1.inOut',
        onComplete: () => { u.uHolo.value = 0; pods[i].showWire(false); },
      });
    }
  }
  holoBtn.addEventListener('click', () => { if (insp.i >= 0) setHolo(insp.i, !lab.holo); });
  swatches.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cw]');
    if (b && insp.i >= 0) setColorway(insp.i, Number(b.dataset.cw));
  });
  swatches.addEventListener('keydown', (e) => {
    if (insp.i < 0 || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const k = (lab.cw[insp.i] + (e.key === 'ArrowRight' ? 1 : -1) + 4) % 4;
    setColorway(insp.i, k);
    $(`[data-cw="${k}"]`, swatches).focus();
  });
  const labOpen = (i) => { renderSwatches(i); holoBtn.setAttribute('aria-pressed', 'false'); lab.holo = false; };
  // all'uscita la scarpa torna com'è (i testi dei capitoli descrivono i materiali originali)
  const labClose = (i) => { if (lab.holo) setHolo(i, false); if (lab.cw[i]) setColorway(i, 0); };

  /* -------------------------------------------- line-up */
  const nowName = $('.lineup__name');
  const nowType = $('.lineup__type');
  const nowIdx = $('.lineup__idx');
  const lineupPin = $('.lineup__pin');
  const mod5 = (n) => ((Math.round(n) % 5) + 5) % 5;
  function updateLineupUI() {
    const i = mod5(state.carousel.cur);
    if (i === state.selected && nowName.textContent === INFO[i].name) return;
    state.selected = i;
    nowName.textContent = INFO[i].name;
    nowType.textContent = INFO[i].type;
    nowIdx.textContent = `${String(i + 1).padStart(2, '0')} / 05`;
    lineupPin.style.setProperty('--c', INFO[i].accent);
  }
  function stepCarousel(d, abs) {
    const target = abs !== undefined ? abs : Math.round(state.carousel.cur) + d;
    gsap.to(state.carousel, { cur: target, duration: reducedMotion ? 0 : 0.95, ease: 'power3.out', overwrite: true, onUpdate: updateLineupUI, onComplete: updateLineupUI });
  }
  function selectInCarousel(i) {
    // gira il carosello per la via più breve fino al modello i
    const cur = state.carousel.cur;
    let d = i - mod5(cur);
    if (d > 2) d -= 5;
    if (d < -2) d += 5;
    stepCarousel(0, Math.round(cur) + d);
  }
  lineupPin.style.setProperty('--c', INFO[0].accent);
  $$('[data-step]').forEach((b) => b.addEventListener('click', () => stepCarousel(Number(b.dataset.step))));
  $('[data-inspect-current]').addEventListener('click', (e) => openInspect(state.selected, e.currentTarget));
  const lineupSurface = $('.lineup__surface');
  lineupSurface.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); stepCarousel(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); stepCarousel(-1); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openInspect(state.selected, lineupSurface); }
  });

  /* -------------------------------------------- pulsanti "Ispeziona" e hover dall'elenco */
  $$('[data-inspect]').forEach((b) => {
    const i = Number(b.dataset.inspect);
    b.addEventListener('click', () => openInspect(i, b));
    if (b.classList.contains('roster__btn')) {
      b.addEventListener('pointerenter', () => { state.hover = i; });
      b.addEventListener('pointerleave', () => { state.hover = -1; });
      b.addEventListener('focus', () => { state.hover = i; });
      b.addEventListener('blur', () => { state.hover = -1; });
    }
  });

  /* -------------------------------------------- puntatore, trascinamento, click */
  const ndc = new THREE.Vector2();
  const toNdc = (e) => ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  const pickAt = (e) => { camera.updateMatrixWorld(); return world.pick(toNdc(e)); };
  const zone = () => {
    if (insp.active) return 'inspect';
    if (state.T < 0.35) return 'hero';
    if (state.T > 10.9 && state.mixL > 0.85) return 'lineup';
    if (state.T >= 0.9 && state.T <= 10.1) return 'chapter';
    return '';
  };

  // hover con il mouse (scarpa che si solleva e si illumina)
  let lastMove = null;
  let mouseIn = false;
  window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { lastMove = e; mouseIn = true; } }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { mouseIn = false; });
  function updateHover() {
    if (!lastMove || drag.active) return;
    const e = lastMove;
    lastMove = null;
    const z = zone();
    const onUi = e.target.closest && e.target.closest('a, button, dialog, .inspect__panel, .chapter__copy, .nav');
    if (z === 'inspect') { cursor.set(onUi ? '' : 'Ruota'); return; }
    if (!z || onUi || (z === 'chapter' && !e.target.closest('.chapter'))) {
      if (!$('.roster__btn:hover')) state.hover = -1;
      cursor.set('');
      return;
    }
    const i = pickAt(e);
    state.hover = i;
    if (i < 0) cursor.set(z === 'hero' || z === 'lineup' ? 'Trascina' : '');
    else if (z === 'lineup') cursor.set(i === state.selected ? 'Ruota' : 'Scegli');
    else cursor.set(z === 'hero' && state.T < 0.08 ? 'Afferra' : 'Ispeziona');
  }

  /* -------------------------------------------- avvisi brevi (testo che si ricompone: catalogo 046) */
  const toastEl = $('.toast');
  const srStatus = $('#sr-status');
  const GLYPHS = '01<>/[]{}#*+=GRAVITY';
  function toast(msg) {
    srStatus.textContent = msg;
    gsap.killTweensOf(toastEl);
    toastEl.textContent = msg;
    if (!reducedMotion) {
      const o = { p: 0 };
      gsap.to(o, {
        p: 1, duration: 0.55, ease: 'none',
        onUpdate() {
          const n = Math.floor(o.p * msg.length);
          toastEl.textContent = msg.slice(0, n) + [...msg.slice(n)].map((c) => (c === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
        },
        onComplete() { toastEl.textContent = msg; },
      });
    }
    gsap.fromTo(toastEl, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.3 });
    gsap.to(toastEl, { opacity: 0, y: -10, duration: 0.4, delay: 2.6 });
  }

  /* -------------------------------------------- hero: afferra e lancia, buco nero, onda sonar */
  const ray = new THREE.Raycaster();
  const grabPlane = new THREE.Plane();
  const grab = { i: -1, off: new V3(), prev: new V3(), vel: new V3(), t: 0, hit: new V3() };
  const camDir = new V3();
  const bases = pods.map((p) => p.base);
  function voidPoint(e, out) {
    // punto sul piano della costellazione (passa per il centro ed è rivolto alla camera)
    camera.updateMatrixWorld();
    camera.getWorldDirection(camDir);
    grabPlane.setFromNormalAndCoplanarPoint(camDir, tv3.set(0, 0, 0));
    ray.setFromCamera(toNdc(e), camera);
    return ray.ray.intersectPlane(grabPlane, out) || out.set(0, 0, 0);
  }
  function grabStart(i, e) {
    const p = pods[i], s = phys.P[i];
    camera.updateMatrixWorld();
    camera.getWorldDirection(camDir);
    grabPlane.setFromNormalAndCoplanarPoint(camDir, p.pod.position);
    ray.setFromCamera(toNdc(e), camera);
    if (!ray.ray.intersectPlane(grabPlane, grab.hit)) return;
    grab.i = i;
    grab.off.subVectors(p.pod.position, grab.hit);
    grab.prev.copy(p.pod.position);
    grab.vel.set(0, 0, 0);
    grab.t = performance.now();
    s.grabbed = true;
    s.kicks.length = 0;
  }
  function grabMove(e) {
    if (grab.i < 0) return;
    const p = pods[grab.i], s = phys.P[grab.i];
    ray.setFromCamera(toNdc(e), camera);
    if (!ray.ray.intersectPlane(grabPlane, grab.hit)) return;
    grab.hit.add(grab.off);
    const now = performance.now(), dt = Math.max(8, now - grab.t) / 1000;
    tv.subVectors(grab.hit, grab.prev).divideScalar(dt);
    grab.vel.lerp(tv, 0.5);
    grab.prev.copy(grab.hit);
    grab.t = now;
    s.off.subVectors(grab.hit, p.base);
    s.vel.copy(grab.vel).multiplyScalar(0.2);
    s.speed = grab.vel.length();
  }
  function grabEnd(throwIt) {
    if (grab.i < 0) return;
    const s = phys.P[grab.i];
    s.grabbed = false;
    if (throwIt) {
      const fresh = performance.now() - grab.t < 120;
      s.vel.copy(fresh ? grab.vel : tv.set(0, 0, 0)).clampLength(0, 14);
      camera.getWorldDirection(camDir);
      s.ang.crossVectors(camDir, s.vel).multiplyScalar(-1.3);
      if (s.vel.length() > 2) audio.whoosh(Math.min(1, s.vel.length() / 10));
    }
    grab.i = -1;
  }
  function burst(pos, k) { fx.burst.pos.copy(pos); fx.burst.k = k; fx.burst.t0 = fx.now; }
  function shock(pos, k) {
    if (reducedMotion) return;
    tv.copy(pos).project(camera);
    fx.shock.x = tv.x * 0.5 + 0.5; fx.shock.y = tv.y * 0.5 + 0.5; fx.shock.k = k; fx.shock.t0 = fx.now;
  }
  function holeStart(e) {
    fx.hole.held = true;
    track.duck(0.45, 0.6);
    voidPoint(e, fx.hole.pos);
    fx.hole.target.copy(fx.hole.pos);
    cursor.set('');
    toast('Buco nero: rilascia per farlo esplodere');
  }
  function holeRelease() {
    if (!fx.hole.held) return;
    fx.hole.held = false;
    track.unduck(1.4);
    const k = Math.max(0.25, fx.hole.s);
    audio.hum(false);
    phys.blast(fx.hole.pos, bases, k);
    burst(fx.hole.pos, (reducedMotion ? 0.6 : 1.8) * k);
    shock(fx.hole.pos, k);
    if (fx.gravity) floor.ripple(fx.hole.pos.x, fx.hole.pos.z, fx.now, k);
    audio.boom(k);
    gsap.to(fx.hole, { s: 0, duration: 0.35, ease: 'power2.in' });
  }
  function ping(e) {
    const pnt = voidPoint(e, new V3());
    phys.ping(pnt, bases, fx.now, 1);
    burst(pnt, reducedMotion ? 0.3 : 0.75);
    shock(pnt, 0.3);
    if (fx.gravity) floor.ripple(pnt.x, pnt.z, fx.now, 0.6);
    audio.ping();
  }

  const drag = { active: false, moved: false, id: null, x: 0, y: 0, x0: 0, y0: 0, t: 0, vx: 0, vy: 0, mode: '', sub: '', pointers: new Map(), pinch: 0 };
  function bindSurface(el, mode) {
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      drag.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (drag.pointers.size === 2 && mode === 'inspect') {
        const [a, b] = [...drag.pointers.values()];
        drag.pinch = Math.hypot(a.x - b.x, a.y - b.y);
        return;
      }
      if (drag.active) return;
      drag.active = true; drag.moved = false; drag.id = e.pointerId; drag.mode = mode;
      drag.x = drag.x0 = e.clientX; drag.y = drag.y0 = e.clientY; drag.t = performance.now(); drag.vx = drag.vy = 0;
      if (mode === 'lineup') {
        const i = pickAt(e);
        state.spinDrag = i >= 0 && i === state.selected;
        gsap.killTweensOf(state.carousel);
      }
      if (mode === 'hero') {
        state.orbit.yawV = 0; state.orbit.pitchV = 0;
        // su una scarpa: si afferra (click breve = ispezione); sul vuoto: orbita, tenendo premuto nasce un buco nero
        const i = state.T < 0.08 ? pickAt(e) : -1;
        drag.sub = i >= 0 ? 'grab' : 'orbit';
        if (i >= 0) grabStart(i, e);
        else if (state.T < 0.08) {
          clearTimeout(fx.hole.timer);
          const ev = { clientX: e.clientX, clientY: e.clientY };
          fx.hole.timer = setTimeout(() => {
            if (drag.active && !drag.moved && drag.sub === 'orbit') { drag.sub = 'hole'; holeStart(ev); }
          }, 380);
        }
      }
      if (mode === 'inspect') { insp.yawV = 0; insp.pitchV = 0; }
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* puntatore già rilasciato */ }
    });
    el.addEventListener('pointermove', (e) => {
      if (drag.pointers.has(e.pointerId)) drag.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (mode === 'inspect' && drag.pointers.size === 2) {
        const [a, b] = [...drag.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (drag.pinch > 0) zoomInspect(drag.pinch / d);
        drag.pinch = d;
        return;
      }
      if (!drag.active || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      const now = performance.now();
      const dt = Math.max(1, now - drag.t) / 1000;
      drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
      if (mode === 'hero' && drag.sub === 'hole') { voidPoint(e, fx.hole.target); return; }
      if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) { drag.moved = true; el.classList.add('is-dragging'); clearTimeout(fx.hole.timer); }
      if (!drag.moved) return;
      if (mode === 'hero' && drag.sub === 'grab') { grabMove(e); return; }
      drag.vx = lerp(drag.vx, dx / dt, 0.5);
      drag.vy = lerp(drag.vy, dy / dt, 0.5);
      const k = 1 / Math.min(innerWidth, 900);
      if (mode === 'hero') {
        state.orbit.yaw -= dx * k * 3.4;
        if (e.pointerType === 'mouse') state.orbit.pitch = clamp(state.orbit.pitch + dy * k * 1.6, -0.4, 0.5);
      } else if (mode === 'inspect') {
        rotateUser(pods[insp.i], dx * k * 4.2, dy * k * 4.2);
      } else if (mode === 'lineup') {
        if (state.spinDrag) rotateUser(pods[state.selected], dx * k * 4.2, 0);
        else { state.carousel.cur -= dx * k * 2.2; updateLineupUI(); }
      }
    });
    const end = (e) => {
      drag.pointers.delete(e.pointerId);
      if (drag.pointers.size < 2) drag.pinch = 0;
      if (!drag.active || e.pointerId !== drag.id) return;
      drag.active = false;
      el.classList.remove('is-dragging');
      const k = 1 / Math.min(innerWidth, 900);
      const fresh = performance.now() - drag.t < 90;
      const vx = fresh ? drag.vx : 0, vy = fresh ? drag.vy : 0;
      if (mode === 'hero') {
        clearTimeout(fx.hole.timer);
        if (drag.sub === 'hole') { holeRelease(); return; }
        if (drag.sub === 'grab') {
          grabEnd(drag.moved);
          if (drag.moved) return;
        }
      }
      if (e.type === 'pointerup' && !drag.moved) {
        // click / tap
        const i = pickAt(e);
        if (mode === 'hero' && i >= 0) openInspect(i, $(`.roster__btn[data-inspect="${i}"]`));
        if (mode === 'hero' && i < 0 && state.T < 0.08) ping(e);
        if (mode === 'lineup' && i >= 0) {
          if (i === state.selected) openInspect(i, lineupSurface);
          else selectInCarousel(i);
        }
        return;
      }
      if (mode === 'hero') {
        state.orbit.yawV = -vx * k * 3.4;
        if (e.pointerType === 'mouse') state.orbit.pitchV = vy * k * 1.6;
      } else if (mode === 'inspect') {
        insp.yawV = vx * k * 4.2; insp.pitchV = vy * k * 4.2;
      } else if (mode === 'lineup') {
        if (state.spinDrag) pods[state.selected].spinV = vx * k * 4.2;
        else stepCarousel(0, Math.round(state.carousel.cur - clamp(vx * k * 0.5, -2, 2)));
        state.spinDrag = false;
      }
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', (e) => { if (drag.active && e.pointerId === drag.id) end(e); });
  }
  bindSurface($('.hero__surface'), 'hero');
  bindSurface(lineupSurface, 'lineup');
  const inspectSurface = $('.inspect__surface');
  bindSurface(inspectSurface, 'inspect');
  inspectSurface.addEventListener('wheel', (e) => { e.preventDefault(); zoomInspect(Math.exp(e.deltaY * 0.0012)); }, { passive: false });

  // click sulle scarpe nei capitoli
  document.addEventListener('click', (e) => {
    if (zone() !== 'chapter' || e.target.closest('a, button, .chapter__copy, dialog, .nav')) return;
    const i = pickAt(e);
    if (i >= 0) openInspect(i, $(`.chapter[data-chapter="${i}"] [data-inspect]`));
  });

  // tastiera: Esc, rotazione e zoom in ispezione, trappola del focus nel pannello
  document.addEventListener('keydown', (e) => {
    if (!insp.active || insp.closing) return;
    if (e.key === 'Escape') { e.preventDefault(); closeInspect(); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); insp.yawV -= 2.4; }
    if (e.key === 'ArrowRight') { e.preventDefault(); insp.yawV += 2.4; }
    if (e.key === 'ArrowUp') { e.preventDefault(); insp.pitchV -= 2; }
    if (e.key === 'ArrowDown') { e.preventDefault(); insp.pitchV += 2; }
    if (e.key === '+' || e.key === '=') zoomInspect(0.85);
    if (e.key === '-' || e.key === '_') zoomInspect(1.18);
    if (e.key === 'Tab') {
      const f = $$('.inspect__name, .inspect__panel button', panel);
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });

  /* -------------------------------------------- plancia comandi: gravità, torcia, warp, audio, aiuto */
  const hud = Object.fromEntries($$('.hud__btn').map((b) => [b.dataset.fx, b]));
  const helpEl = $('#hud-help');
  function setGravity(on) {
    if (on && state.T > 0.35) {
      // la gravità vive nella hero: ci si torna in volo e poi si accende
      if (lenis) lenis.scrollTo(0, { duration: 1.4, easing: cubicInOut });
      else window.scrollTo(0, 0);
    }
    fx.gravity = on;
    hud.gravity.setAttribute('aria-pressed', String(on));
    toast(on ? 'Gravità attivata: le scarpe cadono' : 'Gravità zero: tornano in orbita');
    if (!on) phys.P.forEach((s) => { s.vel.y += 1.6; s.ang.x += (Math.random() - 0.5) * 2; });
    audio.blip();
  }
  function setTorch(on) {
    fx.torch = on;
    hud.torch.setAttribute('aria-pressed', String(on));
    toast(on ? 'Torcia accesa: la luce segue il puntatore' : 'Torcia spenta');
    audio.blip();
  }
  function setAudio(on) {
    audio.toggle(on);
    hud.audio.setAttribute('aria-pressed', String(audio.on));
    if (audio.on && fx.disco) audio.beat(true);
    toast(audio.on ? 'Audio attivo' : 'Audio spento');
  }
  function setHelp(open) {
    helpEl.hidden = !open;
    hud.help.setAttribute('aria-expanded', String(open));
  }
  function setDisco(on) {
    fx.disco = on;
    audio.beat(on);
    toast(on ? 'Modalità disco: a gravità zero si balla' : 'Fine della festa');
  }
  // warp: salto in iperspazio al modello successivo (o precedente)
  function warp(dir) {
    const y = scrollY;
    const stops = [0, ...M.knots.filter(([, T]) => T % 2 === 1 && T < 10).map(([yy]) => yy), M.lTop + M.lLen * 0.55];
    const target = dir > 0 ? stops.find((v) => v > y + 40) : [...stops].reverse().find((v) => v < y - 40);
    if (target === undefined) return;
    if (reducedMotion || !lenis) { window.scrollTo(0, target); return; }
    gsap.killTweensOf(fx, 'warp');
    gsap.timeline().to(fx, { warp: 1, duration: 0.25, ease: 'power2.in' }).to(fx, { warp: 0, duration: 1.4, ease: 'power2.out' });
    audio.whoosh(1);
    lenis.scrollTo(target, { duration: 1.35, easing: cubicInOut, force: true });
  }
  $('.hud__bar').addEventListener('click', (e) => {
    const b = e.target.closest('.hud__btn');
    if (!b) return;
    const k = b.dataset.fx;
    if (k === 'gravity') setGravity(!fx.gravity);
    if (k === 'torch') setTorch(!fx.torch);
    if (k === 'audio') setAudio(!audio.on);
    if (k === 'warp') warp(1);
    if (k === 'help') setHelp(helpEl.hidden);
  });
  document.addEventListener('pointerdown', (e) => { if (!helpEl.hidden && !e.target.closest('.hud')) setHelp(false); });
  // doppio click sul vuoto: warp
  document.addEventListener('dblclick', (e) => {
    const z = zone();
    if ((z !== 'hero' && z !== 'chapter') || e.target.closest('a, button, .chapter__copy, .hud, .nav, dialog')) return;
    if (pickAt(e) >= 0) return;
    warp(1);
  });
  $('.hero__surface').addEventListener('contextmenu', (e) => e.preventDefault());

  // easter egg: codice Konami o 5 click veloci sul logo → modalità disco
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let kPos = 0;
  const logoClicks = [];
  $('.nav__logo').addEventListener('click', () => {
    const now = performance.now();
    logoClicks.push(now);
    while (logoClicks.length && now - logoClicks[0] > 3000) logoClicks.shift();
    if (logoClicks.length >= 5) { logoClicks.length = 0; setDisco(!fx.disco); }
  });

  // scorciatoie da tastiera (fuori dai campi e dai pulsanti per lo Spazio)
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || $('#concept-dialog').open) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kPos = key === KONAMI[kPos] ? kPos + 1 : key === KONAMI[0] ? 1 : 0;
    if (kPos === KONAMI.length) { kPos = 0; setDisco(!fx.disco); return; }
    if (insp.active) {
      if (insp.closing || insp.i < 0) return;
      if (key === 'h') setHolo(insp.i, !lab.holo);
      if (key === 'c') setColorway(insp.i, (lab.cw[insp.i] + 1) % 4);
      if (['1', '2', '3', '4'].includes(key)) setColorway(insp.i, Number(key) - 1);
      return;
    }
    if (key === 'Escape' && !helpEl.hidden) { setHelp(false); hud.help.focus(); return; }
    if (key === 'g') setGravity(!fx.gravity);
    if (key === 'l') setTorch(!fx.torch);
    if (key === 'm') setAudio(!audio.on);
    if (key === '?') setHelp(helpEl.hidden);
    if (key === ' ' && !e.target.closest('button, a, input, textarea, select, [role="group"], [role="radiogroup"]')) {
      e.preventDefault();
      warp(e.shiftKey ? -1 : 1);
    }
  });

  // giroscopio (facoltativo, dove il browser lo concede senza permessi): parallax della camera
  if (isMobile && !reducedMotion) {
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma == null) return;
      stage.pointer.x = clamp(e.gamma / 30, -1, 1);
      stage.pointer.y = clamp((e.beta - 50) / 30, -1, 1) * -1;
    }, { passive: true });
  }

  /* -------------------------------------------- testi dei capitoli: timeline guidate da T */
  const textTl = chapters.map((ch) => {
    const name = $('.chapter__name', ch);
    const chars = splitText(name, 'chars');
    const copy = $('.chapter__copy', ch);
    const pin = $('.chapter__pin', ch);
    const rest = [$('.chapter__type', ch), $('.chapter__lede', ch), ...$$('.specs li', ch), $('.btn', ch)];
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(copy, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02 }, 0)
      .fromTo(pin, { '--scrim': 0 }, { '--scrim': 1, duration: 0.12 }, 0)
      .fromTo($('.shot', ch), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.1 }, 0.01)
      .fromTo(chars, { yPercent: 115, rotate: 8 }, { yPercent: 0, rotate: 0, stagger: 0.01, duration: 0.14, ease: 'power3.out' }, 0.02)
      .fromTo(rest, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, stagger: 0.025, duration: 0.12, ease: 'power2.out' }, 0.08)
      .to(copy, { autoAlpha: 0, y: -46, duration: 0.11, ease: 'power2.in' }, 0.89);
    return { tl, last: -1 };
  });

  // testi della line-up: entrano quando il carosello si è composto
  const lineupWords = splitText($('.lineup__title'), 'words');
  const lineupTl = gsap.timeline({ paused: true })
    .fromTo('.lineup__head > *', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.1, duration: 0.5, ease: 'power3.out' }, 0)
    .fromTo(lineupWords, { yPercent: 115, rotate: 5 }, { yPercent: 0, rotate: 0, stagger: 0.07, duration: 0.7, ease: 'expo.out' }, 0.05)
    .fromTo('.lineup__bar > *', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.5, ease: 'power3.out' }, 0.2);
  let lineupLast = -1;
  let lineupOver = -1;
  const lineupHead = $('.lineup__head');

  // wordmark della hero
  const word = $('.hero__word span');
  const wordChars = splitText(word, 'chars');
  const heroUi = $('.hero__ui');
  const wordEl = $('.hero__word');
  const glows = $$('.backdrop__glow');
  const glowW = glows.map(() => -1);

  /* -------------------------------------------- qualità adattiva */
  const Q = { levels: isMobile ? [1.25, 1, 0.8, 0.65] : [1.5, 1.25, 1, 0.8, 0.65], dust: [1, 0.8, 0.6, 0.45, 0.35], level: 0, acc: 0, n: 0, good: 0 };
  const applyQuality = () => {
    const pr = Math.min(window.devicePixelRatio || 1, Q.levels[Q.level]);
    renderer.setPixelRatio(pr);
    renderer.setSize(innerWidth, innerHeight, false);
    world.setQuality(pr, Q.dust[Q.level]);
    post.resize();
  };
  applyQuality();
  function adapt(dt, rendering) {
    if (!rendering || state.introP < 1) return;
    Q.acc += dt; Q.n++;
    if (Q.acc < 1.5) return;
    const ms = (Q.acc / Q.n) * 1000;
    Q.acc = 0; Q.n = 0;
    if (ms > 24 && Q.level < Q.levels.length - 1) { Q.level++; Q.good = 0; applyQuality(); }
    else if (ms < 15) { if (++Q.good > 3 && Q.level > 0) { Q.level--; Q.good = 0; applyQuality(); } }
    else Q.good = 0;
  }
  stage.onResize(() => applyQuality());

  /* -------------------------------------------- render loop */
  const heroQ = new THREE.Quaternion(), carQ = new THREE.Quaternion(), tumbleQ = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const showPos = new V3(), carPos = new V3();
  const IDQ = new THREE.Quaternion();
  const accent = new THREE.Color(), cTmp = new THREE.Color();
  const accents = MODELS.map((m) => new THREE.Color(m.accent));
  const dustBase = new THREE.Color('#c9d6ff');
  const white = new THREE.Color('#ffffff');
  const qTmp = new THREE.Quaternion();
  const podPositions = pods.map((p) => p.pod.position);
  let lastCanvasHidden = null;

  function carouselSlot(i, cur, out, q) {
    const n = 5, R = isTall() ? 1.3 : 1.8;
    let d = i - cur;
    d = ((((d % n) + n) % n) + n / 2) % n - n / 2;
    const th = d * (TAU / n);
    out.set(Math.sin(th) * R, 0, Math.cos(th) * R - R).add(LINEUP_CENTER);
    q.setFromAxisAngle(Y_AXIS, th);
    return Math.abs(d);
  }

  stage.onFrame((t, dt) => {
    // scroll smorzato → T
    state.sY += (scrollY - state.sY) * damp(dt, 14);
    if (Math.abs(scrollY - state.sY) < 0.5) state.sY = scrollY;
    const y = state.sY;
    const T = (state.T = TfromY(y));
    const vh = innerHeight;
    const mixRaw = clamp((y - (M.lTop - vh * 0.85)) / (vh * 0.85 + M.lLen * 0.3));
    state.mixL = reducedMotion ? (mixRaw > 0.4 ? 1 : 0) : mixRaw;
    const mixE = cubicInOut(state.mixL);

    // orbita della hero (inerzia) e ritorno quando si scorre
    const o = state.orbit;
    if (!drag.active || drag.mode !== 'hero') {
      o.yaw += o.yawV * dt; o.pitch = clamp(o.pitch + o.pitchV * dt, -0.4, 0.5);
      o.yawV *= Math.exp(-dt * 2.6); o.pitchV *= Math.exp(-dt * 2.6);
      if (T > 0.02) {
        o.yaw = Math.atan2(Math.sin(o.yaw), Math.cos(o.yaw));
        o.yaw *= 1 - damp(dt, 3 * clamp(T * 4)); o.pitch *= 1 - damp(dt, 3 * clamp(T * 4));
      }
    }

    // effetti: velocità di scroll, buco nero, interruttori, fisica della hero
    fx.now = t;
    const vel = (y - fx.prevY) / Math.max(dt, 1e-3);
    fx.prevY = y;
    fx.sv += (clamp(vel / 2600, -1, 1) - fx.sv) * damp(dt, 6);
    const heroW = 1 - smooth(clamp(T / 0.5));
    const H = fx.hole;
    if (H.held) { H.s = Math.min(1, H.s + dt * 0.75); H.pos.lerp(H.target, damp(dt, 10)); audio.hum(true, H.s); }
    fx.floorK += ((fx.gravity ? 1 : 0) - fx.floorK) * damp(dt, 3);
    fx.torchK += ((fx.torch ? 1 : 0) - fx.torchK) * damp(dt, 5);
    fx.discoK += ((fx.disco ? 1 : 0) - fx.discoK) * damp(dt, 3);
    const floorY = isTall() ? -1.9 : -1.05;
    camera.getWorldDirection(camDir);
    phys.step(Math.min(dt, 1 / 30), {
      t, gravity: fx.gravity, floorY, hole: { pos: H.pos, s: H.s * heroW }, camDir, bases,
      onBounce: (i, pos, v) => { floor.ripple(pos.x, pos.z, t, Math.min(1, v * 0.22)); if (v > 1.2) audio.thud(Math.min(1, v * 0.25)); },
      onHit: (v, i, j) => { pods[i].hitGlow = pods[j].hitGlow = Math.min(1, v * 0.4); audio.tick(v); },
    });
    // modalità disco: 120 battiti al minuto (niente lampi con movimento ridotto)
    const beat = t * 2;
    const pulse = reducedMotion ? 0 : Math.exp(-(beat % 1) * 5) * fx.discoK;
    const cyc = Math.floor(beat) % 5;

    // pod: posizione di riposo (costellazione → showroom allargato → carosello)
    const cfg = heroCfg();
    const spread = reducedMotion ? (T < 0.5 ? 1 : 2.3) : 1 + 1.3 * smooth(clamp(T));
    const focusK = T >= 0.6 && T <= 10.4 ? clamp(Math.round((T - 1.5) / 2), 0, 4) : -1;
    const selected = state.selected;
    pods.forEach((p, i) => {
      const L = cfg.L[i];
      showPos.set(L.p[0] * spread, L.p[1] * (1 + (spread - 1) * 0.55), L.p[2] * spread);
      heroQ.setFromEuler(euler.set(L.rx, L.h, L.rz, 'YXZ'));
      const back = carouselSlot(i, state.carousel.cur, carPos, carQ);
      p.base.lerpVectors(showPos, carPos, mixE);
      p.restQuat.slerpQuaternions(heroQ, carQ, mixE);
      p.carouselBack = back;
      // ingresso dalla profondità
      const ik = p.introK;
      if (ik < 1) {
        const e = 1 - Math.pow(1 - ik, 3);
        p.pod.position.lerpVectors(p.introFrom, p.base, e);
        tumbleQ.setFromEuler(euler.set((1 - e) * 2.4 * p.dir, (1 - e) * 3.1, (1 - e) * 1.2));
        p.pod.quaternion.copy(p.restQuat).multiply(tumbleQ);
      } else {
        p.pod.position.copy(p.base);
        p.pod.quaternion.copy(p.restQuat);
      }
      // in ispezione le altre scarpe si allontanano piano dalla scarpa scelta
      if (insp.i >= 0 && insp.i !== i && insp.mix > 0) {
        tv.subVectors(p.base, pods[insp.i].base);
        const len = tv.length() || 1;
        p.pod.position.addScaledVector(tv, (insp.mix * 2.4) / len);
      }
      // fisica della hero (lanci, gravità, buco nero): pesa solo nella hero, così lo scroll resta reversibile
      const ph = phys.P[i];
      if (heroW > 0.001) {
        p.pod.position.addScaledVector(ph.off, heroW);
        if (ph.rot.w < 0.99999) p.pod.quaternion.premultiply(qTmp.copy(IDQ).slerp(ph.rot, heroW));
      }
      if (pulse > 0.001) p.pod.position.y += pulse * 0.09 * (i % 2 ? 1 : 0.7);
      // fluttuazione
      const inspected = insp.i === i ? insp.mix : 0;
      const floatAmt = reducedMotion ? 0 : (1 - inspected) * (focusK === i ? 0.45 : 1);
      p.pod.position.y += Math.sin(t * 0.8 + p.bobPhase) * 0.05 * floatAmt;
      const swayX = Math.sin(t * 0.5 + p.bobPhase) * 0.06 * floatAmt;
      const swayZ = Math.cos(t * 0.43 + p.bobPhase) * 0.05 * floatAmt;

      // rotazione idle: gira nella hero, si assesta in capitolo, la selezionata gira nella line-up
      let want = 0;
      if (!reducedMotion) {
        if (state.mixL > 0.5) want = i === selected ? 1.5 : 0;
        else if (T < 0.6) want = 1;
        else want = focusK === i ? 0 : 0.6;
        if (insp.i === i) want = 0;
      }
      if (p.spinV) { p.spin += p.spinV * dt; p.spinV *= Math.exp(-dt * 2.2); if (Math.abs(p.spinV) < 0.01) p.spinV = 0; }
      if (want > 0) p.spin += dt * 0.24 * want * p.dir;
      else if (!p.spinV) p.spin += (Math.round(p.spin / TAU) * TAU - p.spin) * damp(dt, 2.2);
      // la scarpa "guarda" il cursore quando ci passa vicino
      tv.copy(p.pod.position).project(camera);
      const lx = stage.pointer.x - tv.x, ly = stage.pointer.y - tv.y;
      const near = finePointer && !insp.active && grab.i !== i ? clamp(1 - Math.hypot(lx * aspect(), ly) / 0.7) : 0;
      p.look.x += (clamp(lx * 1.4, -0.55, 0.55) * near - p.look.x) * damp(dt, 5);
      p.look.y += (clamp(-ly * 1.0, -0.4, 0.4) * near - p.look.y) * damp(dt, 5);
      // velocità di scroll: inclinazione e allungamento; squash al rimbalzo; disco: dondolio
      const sv = reducedMotion ? 0 : fx.sv;
      const wig = reducedMotion ? 0 : Math.sin(t * Math.PI * 2 + i) * 0.22 * fx.discoK;
      p.spinner.rotation.set(swayX + p.look.y + sv * 0.35, p.spin + p.look.x, swayZ + wig);
      const sq = ph.squash * heroW, st = Math.abs(sv);
      p.spinner.scale.set(1 + sq * 0.1 - st * 0.04, 1 - sq * 0.2 + st * 0.14, 1 + sq * 0.1 - st * 0.04);

      // hover: si solleva e si illumina
      const hv = (state.hover === i || grab.i === i) && !insp.active ? 1 : 0;
      p.hover += (hv - p.hover) * damp(dt, 9);
      p.spinner.position.y = p.hover * 0.12;
      p.hitGlow *= Math.exp(-dt * 4);
      p.rim.glow.value = p.hover * 0.55 + inspected * 0.15 + p.hitGlow + pulse * 0.9;
      p.fx.uTime.value = t;
      p.rim.strength.value = 0.28 + (focusK === i ? 0.3 : 0) + (state.mixL > 0.5 && i === selected ? 0.3 : 0);
      p.pad.scale.setScalar(1 - p.hover * 0.22);
      p.pad.material.opacity = 0.9 - p.hover * 0.35;

      // rotazione dell'utente: torna a zero quando non serve più
      const holding = (insp.active && !insp.closing && insp.i === i) || (state.mixL > 0.5 && i === selected && (state.spinDrag || p.spinV));
      if (!holding) p.userQuat.slerp(IDQ, damp(dt, 3));
      p.pivot.quaternion.copy(p.userQuat);
      // scia solo per lanci, urti ed esplosioni (non per la semplice caduta con la gravità)
      const trailV = grab.i === i ? grab.vel.length() : fx.gravity ? Math.hypot(ph.vel.x, ph.vel.z) * 1.4 : ph.speed;
      trails.update(camera, i, p.pod.position, trailV * heroW, dt);
    });

    // inerzia della rotazione in ispezione
    if (insp.active && insp.i >= 0 && !(drag.active && drag.mode === 'inspect')) {
      if (Math.abs(insp.yawV) + Math.abs(insp.pitchV) > 0.001) {
        camera.updateMatrixWorld();
        rotateUser(pods[insp.i], insp.yawV * dt, insp.pitchV * dt);
      }
      insp.yawV *= Math.exp(-dt * 2.4); insp.pitchV *= Math.exp(-dt * 2.4);
    }
    insp.dist += (insp.distT - insp.dist) * damp(dt, 8);

    // camera
    poseAt(T, POSE);
    if (insp.mix > 0 && insp.i >= 0) lerpPose(POSE, copyPose(PC, POSE), inspectPose(PI), cubicInOut(insp.mix));
    camera.position.copy(POSE.pos);
    // parallax del puntatore (non nella hero, che ha già l'orbita)
    if (!reducedMotion && T > 0.3) {
      const dist = POSE.pos.distanceTo(POSE.target);
      tv.subVectors(POSE.target, POSE.pos).normalize();
      tv2.crossVectors(tv, POSE.up).normalize();
      tv3.crossVectors(tv2, tv).normalize();
      const amp = dist * 0.035 * (1 - insp.mix);
      camera.position.addScaledVector(tv2, stage.pointer.sx * amp).addScaledVector(tv3, stage.pointer.sy * amp * 0.6);
    }
    camera.up.copy(POSE.up);
    camera.lookAt(POSE.target);
    if (POSE.roll) camera.rotateZ(POSE.roll);
    camera.fov = POSE.fov + (reducedMotion ? 0 : fx.warp * 26);
    camera.near = POSE.near;
    const w = innerWidth, h = innerHeight;
    camera.setViewOffset(w, h, -POSE.sx * w, POSE.sy * h, w, h);
    camera.updateMatrixWorld();

    // accento: luce, scie, fondale
    const glowTarget = [0, 0, 0, 0, 0];
    if (state.mixL > 0.5) glowTarget[selected] = 1;
    else if (T < 0.6) glowTarget[0] = 1;
    else {
      const f = clamp((T - 1.5) / 2, 0, 4);
      glowTarget.forEach((_, j) => { glowTarget[j] = Math.max(0, 1 - Math.abs(f - j)); });
    }
    if (insp.active) { glowTarget.fill(0); glowTarget[insp.i] = 1; }
    if (fx.discoK > 0.01) glowTarget.forEach((g, j) => { glowTarget[j] = lerp(g, j === cyc ? 1 : 0, fx.discoK); });
    accent.setRGB(0, 0, 0);
    glowTarget.forEach((g, j) => { if (g > 0) accent.add(cTmp.copy(accents[j]).multiplyScalar(g)); });
    world.setAccent(accent, 0.16 + fx.discoK * 0.45 + pulse * 0.3);
    glows.forEach((el, j) => {
      const v = Math.round(glowTarget[j] * 100) / 100;
      if (v !== glowW[j]) { glowW[j] = v; el.style.opacity = v; }
    });

    // pulviscolo: tempo, puntatore, morph nell'anello orbitale della line-up
    const du = world.dust.material.uniforms;
    du.uTime.value = t;
    du.uMorph.value = reducedMotion ? 0 : smooth(state.mixL);
    du.uRingCenter.value.copy(LINEUP_CENTER).add(tv.set(0, 0, -(isTall() ? 1.3 : 1.8)));
    const subjectDist = POSE.pos.distanceTo(POSE.target);
    world.setPointer(stage.pointer.sx, stage.pointer.sy, subjectDist);
    // anello magnetico solo con un mouse presente sulla pagina
    du.uMagnet.value += ((finePointer && mouseIn && !insp.active ? 1 : 0) - du.uMagnet.value) * damp(dt, 6);
    du.uRingScale.value = subjectDist / 5.3;
    du.uHole.value.set(H.pos.x, H.pos.y, H.pos.z, H.s * heroW);
    du.uCamDir.value.copy(camDir);
    du.uCamRight.value.setFromMatrixColumn(camera.matrixWorld, 0);
    du.uCamUp.value.setFromMatrixColumn(camera.matrixWorld, 1);
    const bAge = t - fx.burst.t0;
    du.uBurstT.value = bAge;
    du.uBurst.value.set(fx.burst.pos.x, fx.burst.pos.y, fx.burst.pos.z, bAge < 4 ? fx.burst.k * Math.exp(-bAge * 1.1) : 0);
    du.uColA.value.copy(dustBase).lerp(accents[cyc], fx.discoK * 0.7);
    world.updateStreaks(dt, reducedMotion ? 0 : fx.warp);
    // torcia d'accento che segue il puntatore
    world.torch.intensity = fx.torchK * (2 + subjectDist * 0.9);
    if (fx.torchK > 0.001) {
      world.pointerWorld(stage.pointer.sx, stage.pointer.sy, subjectDist * 0.78, world.torch.position);
      world.torch.color.copy(accent).lerp(white, 0.35);
    }
    // pavimento di luce e buco nero
    floor.update(t, floorY, fx.floorK * heroW, podPositions, accent);
    holeFx.update(camera, H.pos, H.s * heroW, t);

    // testi: wordmark e UI della hero, capitoli
    // disco: il wordmark cambia colore a tempo (più lento con movimento ridotto)
    const wcyc = reducedMotion ? Math.floor(t / 2) % 5 : cyc;
    const wcol = fx.discoK > 0.5 ? MODELS[wcyc].accent : '';
    if (wcol !== wordEl.dataset.col) { wordEl.dataset.col = wcol; wordEl.style.color = wcol; }
    const heroOut = clamp(T / 0.45);
    wordEl.style.opacity = state.introP < 1 ? '' : String(1 - smooth(heroOut));
    if (!reducedMotion) {
      textTl.forEach((c, k) => {
        const q = T - (2 * k + 1);
        const pr = clamp(q * 0.95 + 0.05);
        if (Math.abs(pr - c.last) > 0.0005) { c.last = pr; c.tl.progress(pr); }
      });
    }
    // testi della line-up: non più legati allo scroll (a metà corsa le parole restavano tagliate dalle loro
    // maschere mentre le scarpe in volo attraversavano il titolo). Partono a tempo quando il carosello si è
    // composto e si ritirano se si torna indietro (isteresi per non sfarfallare sul confine)
    const lp = lineupLast === 1 ? (state.mixL > 0.8 ? 1 : 0) : (state.mixL > 0.92 ? 1 : 0);
    if (lp !== lineupLast) {
      lineupLast = lp;
      if (reducedMotion) lineupTl.progress(lp);
      else gsap.to(lineupTl, { progress: lp, duration: lp ? lineupTl.duration() : 0.45, ease: 'none', overwrite: true });
    }
    // a fine pagina la nota concept spinge su la line-up: il titolo resta fermo dov'è (come le scarpe nel
    // canvas fisso), così non sale sotto la nav
    const over = Math.max(0, Math.round(window.scrollY - (M.lTop + M.lLen)));
    if (over !== lineupOver) { lineupOver = over; lineupHead.style.transform = over ? `translate3d(0,${over}px,0)` : ''; }

    // il canvas si spegne quando il video copre tutto lo schermo, o quando non serve
    const hidden = y > M.vTop + 2 && y < M.vEnd - 2;
    if (hidden !== lastCanvasHidden) { lastCanvasHidden = hidden; canvas.style.visibility = hidden ? 'hidden' : ''; }

    updateHover();
    adapt(dt, !hidden);

    // render: post-processing (aberrazione, lente gravitazionale, onda d'urto) solo quando serve
    // e solo se la qualità adattiva lo consente; altrimenti render diretto
    if (hidden) return;
    const pu = post.uniforms;
    const aberr = reducedMotion || Q.level > 1 ? 0 : Math.abs(fx.sv) * 0.007 + fx.warp * 0.016;
    pu.uAberr.value = aberr;
    let holeOn = false;
    if (H.s * heroW > 0.01 && Q.level <= 3) {
      tv.copy(H.pos).project(camera);
      camRight.setFromMatrixColumn(camera.matrixWorld, 0);
      tv2.copy(H.pos).addScaledVector(camRight, 0.55 * H.s + 0.1).project(camera);
      pu.uHole.value.set(tv.x * 0.5 + 0.5, tv.y * 0.5 + 0.5, Math.abs(tv2.x - tv.x) * 0.5 * aspect(), H.s * heroW * 0.9);
      holeOn = true;
    } else pu.uHole.value.w = 0;
    const sAge = t - fx.shock.t0;
    const sk = sAge < 1.6 ? fx.shock.k * Math.exp(-sAge * 2) : 0;
    pu.uShock.value.set(fx.shock.x, fx.shock.y, sAge * 0.75, sk);
    const usePost = post.ok && Q.level <= 3 && (aberr > 0.0004 || holeOn || sk > 0.01);
    post.render(world.scene, camera, usePost);
  });

  /* -------------------------------------------- reveal: loader → intro */
  if (reducedMotion) {
    textTl.forEach((c) => c.tl.progress(0.5));
  }
  renderer.compile(world.scene, camera);
  const reveal = () => {
    if (reducedMotion) {
      unlockScroll();
      ScrollTrigger.refresh();
      return;
    }
    gsap.fromTo(wordChars, { yPercent: 105 }, { yPercent: 0, duration: 1.4, stagger: 0.06, ease: 'expo.out', delay: 0.75 });
    gsap.fromTo(heroUi.children, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1, ease: 'power3.out', delay: 1.9 });
    gsap.fromTo('.nav > *, .nav__links a', { autoAlpha: 0, y: -18 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.07, ease: 'expo.out', delay: 1.2 });
    gsap.fromTo('.hud__btn', { autoAlpha: 0, x: 20 }, { autoAlpha: 1, x: 0, duration: 0.8, stagger: 0.06, ease: 'expo.out', delay: 2 });
    gsap.to(state, { introP: 1, duration: 3.4, ease: 'power3.out', delay: 0.15 });
    pods.forEach((p, i) => gsap.to(p, { introK: 1, duration: 2.6, ease: 'power2.out', delay: 0.15 + i * 0.13 }));
    gsap.delayedCall(2.4, () => { unlockScroll(); ScrollTrigger.refresh(); });
  };
  if (!reducedMotion) gsap.set([...heroUi.children, ...$$('.nav > *'), ...$$('.hud__btn')], { autoAlpha: 0 });
  ScrollTrigger.refresh();
  // l'intro della hero la lancia l'uscita del loader, dopo la porta d'ingresso
  return { intro: reveal };
}

/* ------------------------------------------------------------------ guardia della nav (movimento ridotto) */
// con la riduzione del movimento le sezioni scorrono libere: ogni blocco di testo si spegne (solo opacità,
// con filter così non tocca le opacità animate) mentre il suo bordo alto si avvicina alla nav o alla barra hud
// che su mobile sta subito sotto. Senza riduzione i testi entrano ed escono già dentro i loro pin
function setupNavGuardRM() {
  if (!reducedMotion) return;
  const sel = 'main :is(h1, h2, h3, p, li, strong, figcaption, .btn)';
  const items = $$(sel).filter((el) => !el.parentElement.closest(sel) && !el.closest('.inspect, .sr-only'));
  const leads = new Map();
  const state = new Map();
  let navB = 0;
  const measureNav = () => {
    const rs = [...$$('.nav > *'), ...$$('.hud__bar')].map((e) => e.getBoundingClientRect()).filter((r) => r.height && r.top < 160);
    navB = Math.max(0, ...rs.map((r) => r.bottom));
  };
  const measure = () => {
    measureNav();
    leads.clear();
    items.forEach((el) => {
      const l = Math.min(84, el.getBoundingClientRect().top + scrollY - navB - 10);
      if (l >= 12) leads.set(el, l);
      else { el.style.filter = ''; el.style.visibility = ''; state.delete(el); }
    });
  };
  measure();
  ScrollTrigger.addEventListener('refresh', measure);
  window.addEventListener('resize', measureNav);
  // prima tutte le letture, poi tutte le scritture (niente layout thrash)
  const todo = [];
  gsap.ticker.add(() => {
    const vh = innerHeight;
    todo.length = 0;
    for (const [el, lead] of leads) {
      const r = el.getBoundingClientRect();
      if (r.top > vh || r.bottom < -vh) continue;
      const a = Math.round(clamp((r.top - navB - 8) / lead) * 100) / 100;
      if (state.get(el) !== a) todo.push(el, a);
    }
    for (let i = 0; i < todo.length; i += 2) {
      const el = todo[i], a = todo[i + 1];
      state.set(el, a);
      el.style.filter = a < 1 ? `opacity(${a})` : '';
      el.style.visibility = a <= 0 ? 'hidden' : '';
    }
  });
}

/* ------------------------------------------------------------------ avvio */
setupNavGuardRM();
setupDialog();
setupMagnets();
setupVideo();
lockScroll();
const ld = createLoader();
// pulsante musica nella nav, accanto alla CTA
const navActions = $('.nav__actions');
navActions.prepend(soundButton(track, { mount: navActions, label: 'Musica' }));
if (webglAvailable()) start(ld);
else fallbackMode(ld);
