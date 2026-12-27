// SONDA — centro di diagnostica per immagini (brand di fantasia). Flat Depth Vol. 03 n. 13.
// Tre organi fatti di sabbia (nuvole di punti con shader proprio) in una scena fissa: il cuore batte, i polmoni
// respirano, il cervello si accende. Lo scroll disfa un organo e compone il successivo; il puntatore solleva i granelli;
// un monitor mostra in tempo reale la sezione all'altezza del cursore.
import * as THREE from 'three';
import { gsap, ScrollTrigger, reducedMotion, isMobile, finePointer, clamp, lerp, span, smoothScroll } from './_shared/engine/flat/index.js';
import { loadCloud, makeMaterial, TRAIL } from './js/punti.js';
import { framePath } from './js/cornice.js';
import { createTrace, ecg, breath, BPM } from './js/traccia.js';
import { createMonitor } from './js/monitor.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const params = new URLSearchParams(location.search);
const CAPTURE = params.has('capture') ? Number(params.get('capture')) : -1;

// ---------- organi ----------
// y: estremi verticali in coordinate locali (fissi: servono allo shader anche mentre i punti arrivano)
// band: fascia dello schermo occupata dall'organo [alto, basso] in frazioni dell'altezza; cx: centro orizzontale
const ORG = [
  {
    key: 'cuore', url: 'media/cuore.bin', y: [-1.4, 1.98],
    bg: '#f1dcd2', accent: '#a3343b', accentInk: '#fff7f2', mon: '#2a1015', line: '#ff9c80', lift: '#fff0e4',
    colors: ['#d65a43', '#b5394f', '#e8783a', '#4b43c4', '#f3c48a'],
    desk: { band: [0.06, 0.99], cx: 0.56, rx: 0.06, ry: -0.12 }, side: 'left',
  },
  {
    key: 'polmoni', url: 'media/polmoni.bin', y: [-1.3, 1.92],
    bg: '#d4e2e3', accent: '#2a6a63', accentInk: '#effffb', mon: '#0b2220', line: '#8ef0d6', lift: '#f0fffa',
    colors: ['#3f8c83', '#3f8c83', '#82bdb2'], origin: [0, 0.75, 0], oscale: [0.62, 0.42, 0.7],
    desk: { band: [0.0, 1.04], cx: 0.42, rx: 0.05, ry: 0.0 }, side: 'right',
  },
  {
    key: 'cervello', url: 'media/cervello.bin', y: [-1.52, 1.08],
    bg: '#eae1cd', accent: '#4a3fc2', accentInk: '#f6f3ff', mon: '#141137', line: '#bcaaff', lift: '#f5f0ff',
    colors: ['#6c60ec', '#c24c9e', '#4a3cb4'], origin: [0.42, -1.4, 0], oscale: [0.42, 0.4, 0.5],
    desk: { band: [0.1, 0.92], cx: 0.57, rx: 0.1, ry: -0.3 }, side: 'left',
  },
];
const MOB = { band: [0.21, 0.69], cx: 0.5 };
const MOB_BAND = [[0.262, 0.712], null, [0.27, 0.67]];
const PART_NAMES = [
  (x, y) => y > 1.5 ? (x < -0.4 ? 'Vena cava superiore' : 'Tronchi sovraortici') : y > 1.08 ? (x < -0.4 ? 'Vena cava superiore' : 'Arco aortico')
    : y > 0.72 ? (x < -0.35 ? 'Vena cava superiore' : x < 0.08 ? 'Aorta ascendente' : 'Tronco polmonare')
    : y > 0.15 ? (x < -0.15 ? 'Atrio destro' : x > 0.42 ? 'Auricola sinistra' : 'Atrio sinistro')
    : y > -0.95 ? (x < 0.1 + (0.2 - y) * 0.3 ? 'Ventricolo destro' : 'Ventricolo sinistro') : 'Apice del cuore',
  (x, y) => y > 1.0 ? 'Trachea' : y > 0.5 ? 'Bronchi principali' : Math.abs(x) < 0.14 ? 'Mediastino'
    : x < 0 ? (y > 0.2 ? 'Lobo superiore destro' : y > -0.35 ? 'Lobo medio' : 'Lobo inferiore destro') : (y > -0.1 ? 'Lobo superiore sinistro' : 'Lobo inferiore sinistro'),
  (x, y) => y < -0.75 ? 'Midollo allungato' : y < -0.32 ? (x > 0.5 ? 'Cervelletto' : 'Ponte') : y < 0.02 ? (x > 0.55 ? 'Cervelletto' : 'Lobo temporale')
    : y > 0.62 ? (x < -0.25 ? 'Lobo frontale' : 'Lobo parietale') : x < -0.45 ? 'Lobo frontale' : x > 0.6 ? 'Lobo occipitale' : 'Scissura laterale',
];

// ---------- stato ----------
const stage = $('#stage');
const nav = $('#nav');
const scenes = $$('.scene');
const monitorEl = $('#monitor');
const S = { s: 0, sRaw: 0, k: -1, live: 0, paused: reducedMotion, loaded: false, intro: false, build0: 0, sweep: -1, lastMove: -1e9, px: 0, py: 0, overOrgan: false };
const frameState = { fN: 0, fS: 0, side: 'left' };
let W = innerWidth, H = innerHeight;

// ---------- WebGL ----------
function hasWebGL() {
  if (params.has('nowebgl')) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
const GL = hasWebGL();
if (!GL) { document.body.setAttribute('data-no-webgl', ''); html.classList.add('no-webgl'); }

let renderer, scene3, camera, clouds = [], groups = [], mats = [], points = [];
let maxPts = isMobile ? 45000 : 110000, quality = 1, dprMax = isMobile ? 1.5 : 2;
if (GL) {
  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: CAPTURE >= 0 });
  renderer.setClearColor(0x000000, 0);
  scene3 = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 40);
  camera.position.set(0, 0, 8);
  ORG.forEach((o, k) => {
    const mat = makeMaterial(o.colors, o.lift);
    mat.uniforms.uOrgan.value = k; mat.uniforms.uYmin.value = o.y[0]; mat.uniforms.uYmax.value = o.y[1];
    if (o.origin) { mat.uniforms.uOrigin.value.set(...o.origin); mat.uniforms.uOScale.value.set(...o.oscale); }
    mats.push(mat);
    const g = new THREE.Group(); g.visible = false; scene3.add(g); groups.push(g);
  });
}
const VIS_H = 2 * 8 * Math.tan((15 * Math.PI) / 180); // altezza visibile a z = 0

function attach(k, cloud) {
  clouds[k] = cloud;
  const p = new THREE.Points(cloud.geo, mats[k]);
  p.frustumCulled = false;
  groups[k].add(p); points[k] = p;
}
function placeOrgan(k) {
  const o = ORG[k], g = groups[k];
  const pl = (isMobile || W < 760) ? MOB : o.desk;
  const band = CAPTURE >= 0 ? [0.04, 0.96] : (pl === MOB && MOB_BAND[k]) || pl.band, cx = CAPTURE >= 0 ? 0.5 : pl.cx;
  const upx = VIS_H / H;
  const sc = ((band[1] - band[0]) * H * upx) / (o.y[1] - o.y[0]);
  const yMidPx = ((band[0] + band[1]) / 2) * H;
  g.scale.setScalar(sc);
  g.position.set((cx * W - W / 2) * upx, (H / 2 - yMidPx) * upx - sc * (o.y[0] + o.y[1]) / 2, 0);
  g.userData.scale = sc;
  g.userData.base = { rx: o.desk.rx || 0, ry: o.desk.ry || 0 };
}

// ---------- monitor, traccia, cornice ----------
const monitor = createMonitor($('#monitorCanvas'));
const trace = createTrace($('#trace'));
const pathEl = $('#framePath');
let lastD = '';
function measureFrame() {
  const m = W < 760 ? 8 : 12;
  const cta = $('#navCta').getBoundingClientRect();
  const o = { m, r: W < 760 ? 16 : 24, bw: W - m - cta.left + 10, bh: cta.bottom - m + 10, side: frameState.side, w1: 0, h1: 0, w2: 0, h2: 0 };
  const k = S.k >= 0 ? S.k : (frameState.k ?? 0);
  const sc = scenes[k];
  if (sc) {
    const n = sc.querySelector('.notch').getBoundingClientRect(), st = sc.querySelector('.step').getBoundingClientRect();
    const gapX = W < 760 ? 14 : 30, gapY = W < 760 ? 16 : 26;
    if (frameState.side === 'right') { o.w1 = W - m - n.left + gapX; o.w2 = W - m - st.left + gapX - 6; }
    else { o.w1 = n.right - m + gapX; o.w2 = st.right - m + gapX - 6; }
    o.h1 = (H - m - n.top + gapY) * frameState.fN;
    o.h2 = (H - m - st.top + gapY - 8) * frameState.fS;
    if (W < 760) { o.w1 = Math.max(o.w1, o.w2); o.w2 = o.w1; o.h1 = Math.max(o.h1, o.h2); }
  }
  const d = framePath(W, H, o);
  if (d !== lastD) {
    lastD = d; pathEl.setAttribute('d', d); stage.classList.add('has-frame');
    const cp = `path('${d}')`;
    $('#gl').style.clipPath = cp; $('.still').style.clipPath = cp;
  }
}

// ---------- ridimensionamento ----------
function resize() {
  W = innerWidth; H = innerHeight;
  $('#frame').setAttribute('viewBox', `0 0 ${W} ${H}`);
  if (GL) {
    renderer.setPixelRatio(Math.min(dprMax * quality, window.devicePixelRatio || 1));
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    const px = (renderer.domElement.height) / (2 * Math.tan((15 * Math.PI) / 180));
    mats.forEach((m) => { m.uniforms.uPx.value = px; m.uniforms.uAspect.value = W / H; });
    ORG.forEach((_, k) => placeOrgan(k));
  }
  monitor.resize(); trace.resize();
  lastD = ''; measureFrame();
}

// ---------- colori della scena ----------
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
let lastBg = '';
function applyColors(s) {
  let bg;
  if (s < 1) bg = mixHex(ORG[0].bg, ORG[1].bg, span(s, 0.86, 1.14));
  else bg = mixHex(ORG[1].bg, ORG[2].bg, span(s, 1.86, 2.14));
  if (bg !== lastBg) { lastBg = bg; stage.style.setProperty('--bg', bg); html.style.setProperty('--bg', bg); }
}
function sceneVars(k) {
  const o = ORG[k];
  for (const [v, c] of [['--accent', o.accent], ['--accent-ink', o.accentInk], ['--mon', o.mon], ['--mon-line', o.line]]) html.style.setProperty(v, c);
}

// ---------- stati degli organi in funzione dello scroll ----------
function organState(k, s) {
  if (reducedMotion) { const cur = s < 0.98 ? 0 : s < 1.98 ? 1 : 2; return { build: k === cur ? (k === 0 ? Math.max(S.build0, 0) : 1) : 0, melt: 0 }; }
  // il cervello germoglia mentre i polmoni stanno ancora colando: niente schermo vuoto nel passaggio
  const B = [null, [0.9, 1.22], [1.8, 2.14]], M = [[0.78, 1.1], [1.78, 2.1], null];
  const build = k === 0 ? S.build0 : span(s, B[k][0], B[k][1]);
  const melt = M[k] ? span(s, M[k][0], M[k][1]) : 0;
  return { build, melt };
}
function uiIndex(s) {
  if (s < 0.84) return 0;
  if (s >= 1.22 && s < 1.84) return 1;
  if (s >= 2.16) return 2;
  return -1;
}

// ---------- testi delle scene ----------
let sceneTl = null;
function showScene(k, fromLoader = false) {
  if (k === S.k) return;
  const prev = S.k;
  S.k = k;
  sceneTl?.progress(1).kill();
  // qualsiasi altra scena rimasta a metà va spenta subito (scroll veloce)
  scenes.forEach((el, j) => { if (j !== k && j !== prev) { el.classList.remove('is-on'); gsap.set(el.querySelectorAll('.tags, .step, .stat'), { autoAlpha: 0 }); } });
  const tl = gsap.timeline();
  sceneTl = tl;
  const d = reducedMotion ? 0.01 : 1;
  if (prev >= 0) {
    const el = scenes[prev];
    tl.to(el.querySelectorAll('.ln > span'), { yPercent: -110, duration: 0.45 * d, ease: 'power3.in', stagger: 0.04 }, 0)
      .to(el.querySelectorAll('.tags, .step, .stat'), { autoAlpha: 0, y: -14, duration: 0.35 * d, ease: 'power2.in' }, 0)
      .to(frameState, { fN: 0, fS: 0, duration: 0.5 * d, ease: 'power3.inOut' }, 0.05)
      .to(monitorEl, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.4 * d, ease: 'power3.in' }, 0)
      .add(() => el.classList.remove('is-on'));
  }
  if (k < 0) return;
  const el = scenes[k];
  const o = ORG[k];
  tl.add(() => {
    frameState.side = o.side; frameState.k = k;
    el.classList.add('is-on');
    stage.dataset.k = k;
    stage.classList.toggle('scene-right-mon', o.side === 'right' && W >= 760);
    sceneVars(k);
    monitor.resize();
  });
  tl.fromTo(frameState, { fN: 0 }, { fN: 1, duration: 0.95 * d, ease: 'expo.out', immediateRender: false })
    .fromTo(frameState, { fS: 0 }, { fS: 1, duration: 0.9 * d, ease: 'expo.out', immediateRender: false }, '<0.18')
    .fromTo(el.querySelectorAll('.ln > span'), { yPercent: 110 }, { yPercent: 0, duration: 1.05 * d, ease: 'expo.out', stagger: 0.08 }, '<-0.1')
    .fromTo(el.querySelector('.tags'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.7 * d, ease: 'power3.out' }, '<0.05')
    .fromTo(el.querySelector('.step'), { autoAlpha: 0, scale: 0.7, transformOrigin: o.side === 'right' ? '100% 100%' : '0% 100%' }, { autoAlpha: 1, scale: 1, duration: 0.8 * d, ease: 'back.out(1.7)' }, '<0.12')
  if (!fromLoader) {
    tl.fromTo(el.querySelector('.stat'), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.8 * d, ease: 'power3.out' }, '<')
      .fromTo(monitorEl, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7 * d, ease: 'expo.out' }, '<');
  }
  const num = el.querySelector('.num[data-to]');
  if (num) { const c = { v: 0 }; tl.to(c, { v: +num.dataset.to, duration: 1.1 * d, ease: 'power3.out', onUpdate: () => { num.textContent = Math.round(c.v); } }, '<'); }
  $$('.nav__links a').forEach((a, i) => a.classList.toggle('is-on', i === k));
}

// ---------- puntatore e pennello ----------
const trail = [];
let lastAdd = 0;
function addTrail(x, y, age0 = 0) {
  const t = performance.now();
  const l = trail[trail.length - 1];
  if (l && t - lastAdd < 45 && Math.hypot((x - l.x) * (W / H), y - l.y) < 0.03) return;
  trail.push({ x, y, age: age0 }); lastAdd = t;
  if (trail.length > TRAIL) trail.shift();
}
const ring = $('#ring');
function onPointer(e) {
  if (!S.intro) return;
  const r = stage.getBoundingClientRect();
  if (e.clientY < r.top || e.clientY > r.bottom) return;
  const x = (e.clientX / W) * 2 - 1, y = -((e.clientY - r.top) / H) * 2 + 1;
  S.px = x; S.py = y;
  if (e.target.closest && e.target.closest('a, button, .monitor')) { S.overUi = true; return; }
  S.overUi = false;
  S.lastMove = performance.now();
  if (e.pointerType === 'mouse' || e.type === 'pointerdown' || e.buttons) addTrail(x, y);
}
addEventListener('pointermove', onPointer, { passive: true });
addEventListener('pointerdown', onPointer, { passive: true });
if (finePointer) {
  addEventListener('pointermove', (e) => { S.moved = true; ring.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; }, { passive: true });
}

// proiezione del puntatore sull'organo (piano verticale che passa dal suo centro)
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), v2 = new THREE.Vector2();
function pointerLocal(k) {
  if (!GL) return null;
  v2.set(S.px, S.py); ray.setFromCamera(v2, camera);
  if (!ray.ray.intersectPlane(plane, hit)) return null;
  const g = groups[k];
  return g.worldToLocal(hit.clone());
}

// ---------- pulsanti ----------
const pauseBtn = $('#pause');
function setPaused(p) { S.paused = p; pauseBtn.setAttribute('aria-pressed', String(p)); pauseBtn.setAttribute('aria-label', p ? 'Riprendi battito, respiro e scansione' : 'Metti in pausa battito, respiro e scansione'); }
setPaused(S.paused);
pauseBtn.addEventListener('click', () => setPaused(!S.paused));
$$('[data-sweep]').forEach((b) => b.addEventListener('click', () => {
  const o = { v: 0 };
  S.sweep = 0;
  gsap.to(o, { v: 1, duration: reducedMotion ? 0.01 : 2.6, ease: 'power1.inOut', onUpdate: () => { S.sweep = o.v; }, onComplete: () => { S.sweep = -1; } });
}));

// ---------- scroll ----------
let lenis = null, organiTop = 0, trackH = 1;
function scrollToOrgan(k) {
  const y = organiTop + trackH * (k === 0 ? 0 : k + 0.42);
  if (lenis) lenis.scrollTo(y, { duration: reducedMotion ? 0 : 1.8 }); else window.scrollTo(0, y);
}
$$('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); scrollToOrgan(+a.dataset.go); }));
$('#restart').addEventListener('click', (e) => { e.preventDefault(); scrollToOrgan(0); });

function setupScroll() {
  lenis = smoothScroll();
  if (lenis) lenis.stop();
  ScrollTrigger.config({ ignoreMobileResize: true });
  const measure = () => { organiTop = $('#organi').getBoundingClientRect().top + scrollY; trackH = $('#cuore').offsetHeight; };
  measure();
  ScrollTrigger.create({
    trigger: '#organi', start: 'top top', end: 'bottom bottom', pin: '#stage', pinSpacing: false,
    onRefresh: measure,
    onUpdate: (self) => { S.sRaw = (self.scroll() - self.start) / trackH; },
  });
  // un trigger con scrub per ogni organo: fa girare l'organo mentre la scena resta ferma
  ['#cuore', '#polmoni', '#cervello'].forEach((id, k) => {
    ScrollTrigger.create({ trigger: id, start: 'top top', end: 'bottom top', scrub: true, onUpdate: (self) => { S[`t${k}`] = self.progress; } });
  });
  $$('.tech li').forEach((li, i) => gsap.from(li, { y: 50, autoAlpha: 0, duration: 0.9, delay: i * 0.08, ease: 'expo.out', scrollTrigger: { trigger: '.tech', start: 'top 85%' } }));
  gsap.from('.centro__title .ln > span', { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: '.centro', start: 'top 70%' } });
}

// ---------- caricamento: il contatore è il numero del cuore, le particelle sono il cuore ----------
const numEl = $('#ldNum'), tailEl = $('#numTail'), lbl0 = $('#statLbl0'), partEl = $('#monitorPart'), subEl = $('#monitorSub');
const ld = { heart: 0, fonts: 0, shown: 0, t0: performance.now(), min: reducedMotion ? 600 : 1700, done: false };
lbl0.textContent = 'caricamento del modello';
gsap.set(tailEl, { autoAlpha: 0, xPercent: -30 });
gsap.set('.nav__links a span', { yPercent: 240 });
document.fonts?.ready.then(() => { ld.fonts = 1; });
setTimeout(() => { ld.fonts = 1; }, 2500);

function startLoading() {
  if (!GL) { ld.heart = 1; return; }
  loadCloud(ORG[0].url, (cloud, count, got, total) => {
    if (!clouds[0]) attach(0, cloud);
    cloud.geo.setDrawRange(0, Math.min(count, Math.round(maxPts * quality)));
    ld.heart = got / total;
  }).then(() => {
    ld.heart = 1;
    // poi gli altri due, uno dopo l'altro
    return loadCloud(ORG[1].url, (c, n) => { if (!clouds[1]) attach(1, c); c.geo.setDrawRange(0, Math.min(n, Math.round(maxPts * quality))); })
      .then(() => loadCloud(ORG[2].url, (c, n) => { if (!clouds[2]) attach(2, c); c.geo.setDrawRange(0, Math.min(n, Math.round(maxPts * quality))); }));
  }).catch((err) => { console.warn('SONDA: modello non caricato', err); ld.heart = 1; });
}
$('#skipLoad').addEventListener('click', () => { ld.min = 0; ld.t0 -= 10000; });
addEventListener('keydown', (e) => { if (!S.intro && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { ld.min = 0; } });

function loaderTick(dt) {
  const real = 0.1 * ld.fonts + 0.9 * ld.heart;
  const cap = clamp((performance.now() - ld.t0) / Math.max(1, ld.min));
  const target = Math.min(real, cap);
  ld.shown += (target - ld.shown) * Math.min(1, dt * 7);
  if (target >= 0.999 && ld.shown > 0.995) ld.shown = 1;
  const pc = Math.round(ld.shown * 100);
  numEl.textContent = pc;
  subEl.textContent = `calibrazione ${pc}%`;
  S.build0 = ld.shown;
  if (ld.shown >= 1 && !ld.done && (performance.now() - ld.t0 > ld.min)) { ld.done = true; intro(); }
  if (!ld.done && performance.now() - ld.t0 > 6500) { ld.done = true; ld.shown = 1; S.build0 = 1; numEl.textContent = '100'; intro(); }
}

function intro() {
  const d = reducedMotion ? 0.25 : 1;
  $('#ldStatus').textContent = 'Modello del cuore caricato';
  const tl = gsap.timeline({ onComplete: () => { html.classList.add('is-ready'); } });
  // il contatore 100 diventa «100.000»: è il dato della scena del cuore
  tl.to(tailEl, { autoAlpha: 1, xPercent: 0, duration: 0.7 * d, ease: 'expo.out' }, 0)
    .to(lbl0, { yPercent: -110, duration: 0.3 * d, ease: 'power2.in' }, 0)
    .add(() => { lbl0.textContent = 'battiti al giorno, circa'; partEl.textContent = 'Ventricolo sinistro'; subEl.textContent = 'sezione dal vivo'; }, 0.3 * d)
    .fromTo(lbl0, { yPercent: 110 }, { yPercent: 0, duration: 0.6 * d, ease: 'expo.out' }, 0.3 * d)
    .add(() => {
      html.classList.remove('is-loading');
      S.intro = true;
      showScene(0, true);
      if (lenis) lenis.start();
    }, 0.15 * d)
    .fromTo('.nav__links a span', { yPercent: 240 }, { yPercent: 0, duration: 0.9 * d, ease: 'expo.out', stagger: 0.07 }, 0.35 * d)
    .fromTo('.scene[data-k="0"] .stat__txt', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.8 * d, ease: 'power3.out' }, 0.6 * d)
    .add(showHint, 1.4 * d)
    .to({}, { duration: 0.6 * d });
  // la scena 0 è già in vista durante il caricamento: niente uscita, solo apertura
  scenes[0].classList.add('is-on');
}

const hint = $('#hint');
function showHint() {
  if (reducedMotion || !GL) return;
  hint.querySelector('.hint__txt').textContent = finePointer ? "Passa sopra l'organo" : 'Tocca e trascina';
  const g = groups[0]; const v = new THREE.Vector3(0.2, 0.1, 0).applyMatrix4(g.matrixWorld).project(camera);
  hint.style.transform = `translate(${Math.min(((v.x + 1) / 2) * W, W - (finePointer ? 230 : 170))}px, ${((1 - v.y) / 2) * H}px)`;
  gsap.fromTo(hint, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 });
  gsap.fromTo(hint.querySelector('.hint__ring'), { scale: 0.6 }, { scale: 1.25, duration: 1.1, repeat: 3, yoyo: true, ease: 'sine.inOut' });
  gsap.to(hint, { autoAlpha: 0, duration: 0.5, delay: 4.2 });
}

// ---------- ciclo unico ----------
let prevT = performance.now(), monAcc = 0, frames = 0, slow = 0, idleT = 0;
const tmpCol = (k) => ORG[k].line;
function tick() {
  const now = performance.now();
  const dt = Math.min(0.05, (now - prevT) / 1000); prevT = now;
  if (!S.intro && !ld.done) loaderTick(dt);
  if (!S.paused) S.live += dt;
  const live = S.live;

  // scroll smorzato
  const sTarget = S.intro ? S.sRaw : 0;
  S.s += (sTarget - S.s) * (reducedMotion ? 1 : Math.min(1, dt * 9));
  if (Math.abs(sTarget - S.s) < 1e-4) S.s = sTarget;
  const s = S.s;
  if (S.intro) { const k = uiIndex(s); if (k !== S.k) showScene(k); }
  applyColors(s);
  measureFrame();

  // stage fuori schermo (sezione finale): niente rendering
  const sb = stage.getBoundingClientRect().bottom;
  const stageVisible = sb > 0;
  nav.classList.toggle('is-solid', sb < 90);

  // vita
  const ph = ((live * BPM) / 60) % 1;
  const beat = gsap.utils.clamp(0, 1, span(ph, 0.24, 0.3) * (1 - span(ph, 0.42, 0.62)));
  const beatA = Math.exp(-Math.pow((ph - 0.13) / 0.045, 2));
  const br = breath(live);

  // pennello automatico a riposo (e su touch quando non si tocca)
  const kNow = s < 1 ? 0 : s < 2 ? 1 : 2;
  idleT += dt;
  if (S.intro && !reducedMotion && !S.paused && now - S.lastMove > 3800 && idleT > 0.11 && GL && groups[kNow]) {
    idleT = 0;
    const c = new THREE.Vector3(0, (ORG[kNow].y[0] + ORG[kNow].y[1]) / 2, 0).applyMatrix4(groups[kNow].matrixWorld).project(camera);
    const a = live * 0.55;
    addTrail(c.x + Math.sin(a) * 0.2 * (H / W) * 1.6, c.y + Math.sin(a * 0.73 + 1) * 0.42, 0.8);
  }
  for (const t of trail) t.age += dt;
  while (trail.length && trail[0].age > 3.2) trail.shift();

  // scansione: segue il cursore sopra l'organo, altrimenti va su e giù da sola
  let scanY = null, scanOn = 1;
  const o = ORG[kNow];
  const hRange = o.y[1] - o.y[0];
  let local = null;
  if (GL && S.intro) {
    local = pointerLocal(kNow);
    const fresh = now - S.lastMove < 2200 && !S.overUi;
    S.overOrgan = !!(local && fresh && local.y > o.y[0] && local.y < o.y[1] && Math.abs(local.x) < 1.25);
  }
  if (!S.intro) scanY = o.y[0] + hRange * clamp(S.build0 * 1.5 - 0.3, 0, 1);
  else if (S.sweep >= 0) scanY = o.y[0] + hRange * S.sweep;
  else if (S.overOrgan) scanY = local.y;
  else scanY = o.y[0] + hRange * (0.5 + 0.42 * Math.sin(live * 0.32));
  S.scanY = S.scanY == null ? scanY : S.scanY + (scanY - S.scanY) * Math.min(1, dt * 10);
  if (finePointer) ring.classList.toggle('is-on', S.intro && S.moved && stageVisible && !S.overUi), ring.classList.toggle('is-brush', S.overOrgan);

  if (GL && stageVisible) {
    for (let k = 0; k < 3; k++) {
      const g = groups[k], m = mats[k].uniforms;
      if (!clouds[k]) { g.visible = false; continue; }
      const st = CAPTURE >= 0 ? { build: k === CAPTURE ? 1 : 0, melt: 0 } : organState(k, s);
      g.visible = st.build > 0.001 && st.melt < 0.999;
      if (!g.visible) continue;
      m.uTime.value = live; m.uBuild.value = st.build; m.uMelt.value = st.melt;
      m.uDust.value = k === 0 && !S.intro ? 1 : 0.75 * span(st.build, 0, 0.12);
      m.uBeat.value = beat; m.uBeatA.value = beatA; m.uBreath.value = br; m.uAct.value = S.paused ? 0.35 : 1;
      m.uScanY.value = k === kNow ? S.scanY : -9; m.uScanOn.value = CAPTURE >= 0 ? 0 : scanOn;
      const sc = g.userData.scale;
      const nCount = clouds[k].geo.drawRange.count || 1;
      m.uSize.value = 0.0118 * sc * Math.sqrt(110000 / Math.max(25000, Math.min(110000, nCount)));
      m.uR.value = isMobile ? 0.16 : 0.12; m.uPush.value = 0.34 * sc;
      for (let i = 0; i < TRAIL; i++) {
        const t = trail[i];
        if (t && k === kNow && CAPTURE < 0) m.uTrail.value[i].set(t.x, t.y, t.age); else m.uTrail.value[i].set(0, 0, -1);
      }
      const b = g.userData.base, tk = S[`t${k}`] || 0;
      const sway = reducedMotion ? 0 : Math.sin(live * 0.22 + k) * 0.16;
      g.rotation.y = b.ry + sway + (tk - 0.3) * 0.7 + S.px * 0.12;
      g.rotation.x = b.rx - S.py * 0.05;
    }
    renderer.render(scene3, camera);
    // qualità adattiva: se i fotogrammi sono lenti, meno punti e meno pixel
    frames++; if (dt > 0.034) slow++;
    if (frames >= 90) {
      if (slow > 45 && quality > 0.5 && CAPTURE < 0) {
        quality = Math.max(0.5, quality - 0.15);
        clouds.forEach((c) => c && c.geo.setDrawRange(0, Math.min(c.count, Math.round(maxPts * quality))));
        renderer.setPixelRatio(Math.min(dprMax * Math.max(0.6, quality), window.devicePixelRatio || 1));
        renderer.setSize(W, H, false);
        const px = renderer.domElement.height / (2 * Math.tan((15 * Math.PI) / 180));
        mats.forEach((mm) => { mm.uniforms.uPx.value = px; });
      }
      frames = 0; slow = 0;
    }
  }

  // traccia sullo sfondo
  if (stageVisible) {
    const w0 = 1 - span(s, 0.86, 1.14), w2 = span(s, 1.86, 2.14);
    trace.draw([w0, Math.max(0, 1 - w0 - w2), w2], live);
  }

  // monitor (circa 30 al secondo)
  monAcc += dt;
  if (GL && stageVisible && monAcc > 0.033) {
    monAcc = 0;
    const c = clouds[kNow];
    if (c && c.ys) {
      const g = groups[kNow];
      monitor.draw(c, S.scanY, -g.rotation.y, tmpCol(kNow), isMobile ? 0.03 : 0.018);
      const h = clamp((S.scanY - o.y[0]) / hRange);
      $('#monitorMark').style.transform = `translateY(${(0.5 - h) * (monitorEl.offsetHeight * 0.55)}px)`;
      if (S.intro) partEl.textContent = PART_NAMES[kNow](S.overOrgan && local ? local.x : (kNow === 1 ? -0.5 : 0.3), S.scanY);
    } else if (!S.intro && clouds[0]) {
      // durante il caricamento il monitor si calibra sui punti già arrivati
      monitor.draw({ ...clouds[0], ...sortedPartial(clouds[0]) }, S.scanY, 0, tmpCol(0), 0.03);
    }
  }
}
// indice parziale per il monitor durante lo streaming (rifatto di rado)
let partialCache = { n: -1, v: null };
function sortedPartial(c) {
  const n = c.count;
  if (Math.abs(n - partialCache.n) < 4000 && partialCache.v) return partialCache.v;
  const idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i;
  const yv = new Float32Array(n); for (let i = 0; i < n; i++) yv[i] = c.pos[i * 3 + 1];
  idx.sort((a, b) => yv[a] - yv[b]);
  const ys = new Float32Array(n); for (let i = 0; i < n; i++) ys[i] = yv[idx[i]];
  partialCache = { n, v: { order: idx, ys } };
  return partialCache.v;
}

// ---------- fallback senza WebGL: immagini statiche ----------
function stillTick() {
  const k = S.k < 0 ? (S.s < 1 ? 0 : S.s < 2 ? 1 : 2) : S.k;
  $$('.still img').forEach((im) => im.classList.toggle('is-on', +im.dataset.k === k && S.k >= 0));
}

// ---------- avvio ----------
if (CAPTURE >= 0) document.body.classList.add('capture');
resize();
addEventListener('resize', () => { resize(); ScrollTrigger.refresh(); });
setupScroll();
startLoading();
gsap.ticker.add(() => { tick(); if (!GL) stillTick(); });
setTimeout(() => { if (!S.intro && !ld.done) { ld.done = true; S.build0 = 1; intro(); } }, 7500);
