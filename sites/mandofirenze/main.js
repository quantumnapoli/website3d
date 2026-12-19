// Mando Burger — HANDS OFF
// Regia: il burger è geloso. Lo scroll è la mano che prova ad avvicinarsi; ogni scena è un claim del brand.
// Un solo attore 3D: il burger (cutout generato dal panino ufficiale) sulla carta a scacchi 3D, un piano suddiviso
// deformato sulla CPU che lo incarta quando ti avvicini (hero) e lo scarta solo alla fine (finale).
// Layering: sfondi delle scene 3D sotto il canvas (z 1), canvas (z 2), testi sopra (z 3).
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, mediaReady, loadTexture,
  webglAvailable, noWebGLFallback, reducedMotion, isMobile,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = {
  io: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  out: (x) => 1 - Math.pow(1 - x, 3),
  in: (x) => x * x * x,
  bounce: (x) => {
    const n = 7.5625, d = 2.75;
    if (x < 1 / d) return n * x * x;
    if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
    if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
    return n * (x -= 2.625 / d) * x + 0.984375;
  },
};

const lenis = smoothScroll();
const hasGL = webglAvailable();
if (!hasGL) noWebGLFallback();

/* =========================================================================
   SEZIONI: progresso delle scene sticky
   ========================================================================= */
const secs = Object.fromEntries($$('main section[id]').map((s) => [s.id, s]));
// posizioni assolute dai trigger di ScrollTrigger (ricalcolati da GSAP a ogni refresh, pin-spacer inclusi):
// a ogni frame si usa solo scrollY, nessun getBoundingClientRect
const secST = {};
for (const id in secs) secST[id] = ScrollTrigger.create({ trigger: secs[id], start: 'top top', end: 'bottom bottom', refreshPriority: -1 });
const geo = new Proxy({}, { get: (o, id) => { const st = secST[id]; return { top: st.start, h: Math.max(innerHeight, st.end - st.start + innerHeight) }; } });
function prog(id) {
  const g = geo[id]; const top = g.top - window.scrollY;
  const h = g.h - innerHeight;
  return h > 0 ? clamp(-top / h) : clamp(-top / Math.max(1, g.h));
}
function visible(id) {
  const g = geo[id]; const top = g.top - window.scrollY;
  return top + g.h > 0 && top < innerHeight;
}

/* =========================================================================
   SLAM: tipografia che sbatte in scena (squash & stretch)
   ========================================================================= */
const SLAM_FROM = { yPercent: -150, scaleY: 1.7, scaleX: 0.7, autoAlpha: 0 };
function slam(tl, el, at, d = 0.05) {
  if (reducedMotion) {
    tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: d }, at);
    return tl;
  }
  tl.fromTo(el, SLAM_FROM, { yPercent: 0, scaleY: 1.45, scaleX: 0.8, autoAlpha: 1, duration: d, ease: 'power2.in' }, at)
    .to(el, { scaleY: 0.62, scaleX: 1.3, duration: d * 0.32, ease: 'power1.out' }, at + d)
    .to(el, { scaleY: 1, scaleX: 1, duration: d * 1.1, ease: 'elastic.out(1, 0.35)' }, at + d * 1.32);
  return tl;
}
// timeline scrubbata su una sezione sticky (durata normalizzata a 1)
function sectionTimeline(id, scrub = 0.6) {
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: secs[id], start: 'top top', end: 'bottom bottom', scrub } });
  tl.to({}, { duration: 0.001 }, 0.999);
  return tl;
}

/* =========================================================================
   WIPE A SCACCHI (la carta del brand come transizione)
   ========================================================================= */
function makeWipe(el, colors) {
  const fill = el.classList.contains('wipe--fill');
  let cells = [], cols = 0, rows = 0, last = -1;
  function build() {
    cols = innerWidth < 760 ? 6 : 12;
    const size = Math.ceil(innerWidth / cols);
    rows = Math.ceil(innerHeight / size) + 1;
    el.style.gridTemplateColumns = `repeat(${cols}, ${size}px)`;
    el.style.gridAutoRows = `${size}px`;
    el.innerHTML = '';
    cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = document.createElement('i');
        i.style.setProperty('--wc', colors[(r + c) % 2]);
        el.appendChild(i);
        cells.push({ i, d: (c + (rows - 1 - r)) / (cols + rows - 2) });
      }
    }
    last = -1;
    el.style.display = '';
  }
  build();
  addEventListener('resize', () => { build(); });
  return {
    set(v) {
      v = Math.round(v * 400) / 400;
      if (v === last) return;
      last = v;
      const idle = fill ? v <= 0 : v >= 1;
      el.style.display = idle ? 'none' : '';
      if (idle) return;
      for (const c of cells) {
        const l = clamp((v * 1.6 - c.d * 0.6));
        const s = fill ? ease.out(l) : 1 - ease.in(l);
        c.i.style.transform = `scale(${(s * 1.02).toFixed(3)}) rotate(${((1 - s) * 45).toFixed(1)}deg)`;
      }
    },
  };
}
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const wipeHeroOut = makeWipe($('#hero .wipe'), [css('--choc'), css('--brown')]);
const wipeStampIn = makeWipe($('#stamp .wipe'), [css('--choc'), css('--brown')]);
const stampEntry = { p: 0 };
ScrollTrigger.create({ trigger: '#stamp', start: 'top 85%', end: 'top 35%', onUpdate: (st) => { stampEntry.p = st.progress; }, onRefresh: (st) => { stampEntry.p = st.progress; } });
const wipeLineOut = makeWipe($('#lineup .wipe'), [css('--orange'), '#ff8a3d']);
const wipeFriesIn = makeWipe($('#fries .wipe'), [css('--orange'), '#ff8a3d']);
wipeStampIn.set(0); wipeFriesIn.set(0);

/* =========================================================================
   VIDEO: scrub del currentTime con smorzamento
   ========================================================================= */
function scrubber(video) {
  const o = { video, ready: false, target: 0, cur: 0 };
  video.pause();
  const on = () => { o.ready = true; };
  if (video.readyState >= 1) on(); else video.addEventListener('loadedmetadata', on, { once: true });
  o.to = (f) => { o.target = clamp(f); };
  o.tick = (on = true) => {
    if (!o.ready || reducedMotion || !on) return;
    o.cur += (o.target - o.cur) * 0.22;
    const d = video.duration || 1;
    const t = o.cur * (d - 0.06);
    if (!video.seeking && Math.abs(video.currentTime - t) > 0.015) video.currentTime = t;
  };
  return o;
}
const vStamp = scrubber($('.stamp__video'));
const vLeo = scrubber($('.leo__video'));
const vFries = scrubber($('.fries__video'));
// i video sotto la piega passano a preload=auto quando si avvicinano
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting && e.target.preload !== 'auto') { e.target.preload = 'auto'; e.target.load(); io.unobserve(e.target); }
}), { rootMargin: '150% 0px' });
$$('video[preload="metadata"]').forEach((v) => io.observe(v));

/* =========================================================================
   CURSORE: un'etichetta che cambia ("HANDS OFF!", "NOPE.", "GO →")
   ========================================================================= */
const fine = !isMobile && matchMedia('(pointer: fine)').matches;
let setCursor = () => {};
let pointerIn = false;
if (fine) {
  const tag = document.createElement('div');
  tag.className = 'ctag';
  tag.innerHTML = '<span class="ctag__dot"></span><span class="ctag__label"></span>';
  document.body.appendChild(tag);
  const label = tag.querySelector('.ctag__label');
  const xTo = gsap.quickTo(tag, 'x', { duration: 0.28, ease: 'power3' });
  const yTo = gsap.quickTo(tag, 'y', { duration: 0.28, ease: 'power3' });
  addEventListener('pointermove', (e) => { pointerIn = true; xTo(e.clientX); yTo(e.clientY); }, { passive: true });
  document.addEventListener('pointerleave', () => { pointerIn = false; });
  let hoverLabel = '', glLabel = '', cur = null;
  setCursor = (l) => { glLabel = l; apply(); };
  function apply() {
    const l = hoverLabel || glLabel;
    if (l === cur) return;
    cur = l;
    if (l) label.textContent = l;
    tag.classList.toggle('is-label', !!l);
  }
  $$('a, button, [data-cursor]').forEach((el) => {
    el.addEventListener('mouseenter', () => { hoverLabel = el.dataset.cursor || 'GO →'; apply(); });
    el.addEventListener('mouseleave', () => { hoverLabel = ''; apply(); });
  });
} else {
  addEventListener('pointermove', () => { pointerIn = true; }, { passive: true });
}

/* =========================================================================
   NAV: danger level
   ========================================================================= */
const navBar = $('.nav__bar i');
const navState = $('.nav__state');
let state = 'SAFE';
function setState(s) {
  if (s === state) return;
  state = s;
  gsap.to(navState, {
    yPercent: -90, autoAlpha: 0, duration: 0.14, ease: 'power2.in', overwrite: true, onComplete: () => {
      navState.textContent = s;
      gsap.fromTo(navState, { yPercent: 90, autoAlpha: 0, scaleY: 1.6 }, { yPercent: 0, autoAlpha: 1, scaleY: 1, duration: 0.45, ease: 'elastic.out(1,.5)' });
    },
  });
}
Object.values(secs).forEach((sec) => {
  if (sec.id === 'hero') return;
  ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: (st) => { if (st.isActive) setState(sec.dataset.state); } });
});

/* =========================================================================
   3D: carta a scacchi + burger + cartocci di patatine
   ========================================================================= */
let three = null;
if (hasGL) three = build3D();

/* Risoluzione adattiva: se il canvas renderizzato non regge (~40 fps medi su 1 s), scende la densità di pixel
   a gradini fino a `min`× quella di partenza; se torna largo, risale. Su hardware buono non cambia nulla. */
function adaptiveResolution(stage, { min = 0.6, isOn = () => true, onChange = null } = {}) {
  const r = stage.renderer, base = r.getPixelRatio();
  let k = 1, acc = 0, n = 0, last = performance.now(), cool = 0;
  stage.onFrame(() => {
    const now = performance.now(), d = now - last; last = now;
    if (!isOn() || d > 5000) { acc = 0; n = 0; return; }
    acc += d; n++;
    if (acc < 1000) return;
    const avg = acc / n; acc = 0; n = 0;
    if (cool > 0) { cool--; return; }
    let nk = k;
    if (avg > 25) nk = Math.max(min, k - (avg > 50 ? 0.2 : 0.1));
    else if (avg < 15 && k < 1) nk = Math.min(1, k + 0.1);
    if (Math.abs(nk - k) < 0.01) return;
    k = nk; r.setPixelRatio(base * k); stage.resize(); if (onChange) onChange(k); cool = 2;
  });
}

function build3D() {
  const stage = createStage({ fov: 32, cameraPosition: [0, 1.25, 7.6], toneMapping: THREE.NoToneMapping, exposure: 1 });
  const { scene, camera } = stage;

  scene.add(new THREE.HemisphereLight(0xfff3e4, 0xf2611d, 1.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(-3, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xf7b8cf, 1.1); rim.position.set(4, 2, -4); scene.add(rim);

  const texPaper = loadTexture('media/paper.webp');
  const texBurger = loadTexture('media/burger-cut.webp');
  const texFries = loadTexture('media/fries-cut.webp');

  /* ---- il "set": carta + ombra + burger ---- */
  const set = new THREE.Group();
  scene.add(set);

  // carta: piano suddiviso, deformato nel vertex shader (piatta → incarto con pieghe e risvolti).
  // Stessa funzione di prima, ma sulla GPU: nessun ricalcolo di posizioni/normali sulla CPU durante lo scroll.
  const L = 4.4, SEG = isMobile ? 56 : 84;
  const pGeo = new THREE.PlaneGeometry(L, L, SEG, SEG);
  pGeo.rotateX(-Math.PI / 2);
  const pMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
  const PU = { uWrap: { value: 0 } };
  pMat.onBeforeCompile = (sh) => {
    sh.uniforms.uWrap = PU.uWrap;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uWrap;
vec3 deformP(vec2 q){
  const float R0 = 1.02, BR = .22, DMAX = 1.22;
  float w = uWrap;
  float phiMax = w * (1.5707963 + .2);
  float fdx = mix(1., .55, w), fdy = mix(0., -.8, w);
  float r = max(length(q), 1e-5);
  vec2 dir = q / r;
  float d = r - R0;
  float rr = r, y = 0.;
  if (d > 0.) {
    float extra = max(0., d - DMAX);
    d = min(d, DMAX);
    float phi = d / BR;
    if (phi <= phiMax) { rr = R0 + BR * sin(phi); y = BR * (1. - cos(phi)); }
    else { float rest = d - phiMax * BR; rr = R0 + BR * sin(phiMax) + rest * cos(phiMax); y = BR * (1. - cos(phiMax)) + rest * sin(phiMax); }
    rr += extra * fdx; y += extra * fdy;
    float n = sin(q.x * 3.1 + 1.7) * sin(q.y * 2.7 + .3) * .5 + sin(q.x * 7.3 - q.y * 5.1) * .22 + sin(atan(q.y, q.x) * 9.) * .28;
    float k = w * min(1., d / .5);
    rr += n * .07 * k; y += n * .05 * k;
  } else { y = sin(q.x * 4.1) * sin(q.y * 3.3) * .006; }
  return vec3(dir.x * rr, max(y, .002), dir.y * rr);
}`)
      .replace('#include <beginnormal_vertex>', `vec3 dP0 = deformP(position.xz);
vec3 dPx = deformP(position.xz + vec2(.02, 0.));
vec3 dPz = deformP(position.xz + vec2(0., .02));
vec3 objectNormal = normalize(cross(dPz - dP0, dPx - dP0));
#ifdef USE_TANGENT
vec3 objectTangent = vec3(tangent.xyz);
#endif`)
      .replace('#include <begin_vertex>', 'vec3 transformed = dP0;');
  };
  const paper = new THREE.Mesh(pGeo, pMat);
  paper.frustumCulled = false;
  const paperGroup = new THREE.Group();
  paperGroup.add(paper);
  set.add(paperGroup);
  function deformPaper(w) { PU.uWrap.value = w; }

  // ombra morbida sotto il panino
  const sh = document.createElement('canvas'); sh.width = sh.height = 128;
  const sctx = sh.getContext('2d');
  const g = sctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(60,20,6,.75)'); g.addColorStop(0.55, 'rgba(60,20,6,.35)'); g.addColorStop(1, 'rgba(60,20,6,0)');
  sctx.fillStyle = g; sctx.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false, opacity: 0.85 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, 0.012, 0.05);
  set.add(shadow);

  // burger: cutout su piano (pivot alla base per squash & stretch)
  const BW = 2.2, BH = BW * 862 / 1024;
  const bMat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.06, toneMapped: false });
  const bMesh = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), bMat);
  bMesh.position.y = BH / 2 - BH * 0.016;
  const pivot = new THREE.Group(); pivot.add(bMesh);
  const burger = new THREE.Group(); burger.add(pivot);
  set.add(burger);

  /* ---- cartocci di patatine ---- */
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#fbf7f1'; cx.fillRect(0, 0, 1024, 512);
  const cs = 1024 / 24;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 24; c++) {
    cx.fillStyle = (r + c) % 2 ? '#f2611d' : '#fbf7f1';
    cx.fillRect(c * cs, 512 - (r + 1) * cs, cs + 1, cs + 1);
  }
  cx.fillStyle = '#f2611d'; cx.fillRect(0, 512 - 3 * cs - 10, 1024, 5);
  cx.fillStyle = 'rgba(90,42,26,.08)'; for (let i = 0; i < 400; i++) cx.fillRect(Math.random() * 1024, Math.random() * 512, 2, 2);
  const cartonTex = new THREE.CanvasTexture(cv); cartonTex.colorSpace = THREE.SRGBColorSpace; cartonTex.anisotropy = 4;
  const cGeo = new THREE.CylinderGeometry(0.42, 0.3, 0.8, 32, 1, true); cGeo.scale(1, 1, 0.62);
  const cMat = new THREE.MeshStandardMaterial({ map: cartonTex, roughness: 0.55, side: THREE.DoubleSide });
  const bGeo = new THREE.CircleGeometry(0.3, 24); bGeo.rotateX(Math.PI / 2); bGeo.scale(1, 1, 0.62); bGeo.translate(0, -0.4, 0);
  const bCMat = new THREE.MeshStandardMaterial({ color: 0xf4ede2, roughness: 0.7, side: THREE.DoubleSide });
  const fGeo = new THREE.PlaneGeometry(0.74, 0.74 * 619 / 560); fGeo.translate(0, 0.2, 0);
  const fMat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false });
  const cartons = new THREE.Group(); scene.add(cartons);
  const N = isMobile ? 9 : 18;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const items = [];
  for (let i = 0; i < N; i++) {
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(cGeo, cMat));
    grp.add(new THREE.Mesh(bGeo, bCMat));
    const f1 = new THREE.Mesh(fGeo, fMat); f1.position.z = 0.02; grp.add(f1);
    const f2 = new THREE.Mesh(fGeo, fMat); f2.rotation.y = Math.PI / 2; grp.add(f2);
    const s = isMobile ? rnd(0.9, 1.25) : rnd(1.15, 1.6);
    grp.scale.setScalar(s);
    cartons.add(grp);
    items.push({
      grp, s, u: (i + 0.5) / N + rnd(-0.03, 0.03), z: rnd(-1.6, 1.4), delay: 0.26 + (i / N) * 0.38 + rnd(0, 0.03),
      spin: rnd(-1, 1) * 7, spinY: rnd(-1, 1) * 4, tilt: rnd(-0.28, 0.28), yaw: rnd(-0.6, 0.6), row: i % 3, push: 0,
    });
  }
  cartons.visible = false;

  Promise.all([texPaper, texBurger, texFries]).then(([tp, tb, tf]) => {
    if (tp) { pMat.map = tp; pMat.needsUpdate = true; }
    if (tb) { bMat.map = tb; bMat.needsUpdate = true; }
    if (tf) { fMat.map = tf; fMat.needsUpdate = true; }
    // shader e texture pronti subito (i cartocci non compilano al primo ingresso nella scena fries)
    [tp, tb, tf, cartonTex].forEach((t) => { if (t) stage.renderer.initTexture(t); });
    const cv = cartons.visible; cartons.visible = true;
    try { stage.renderer.compile(scene, camera); } catch (e) { /* noop */ }
    cartons.visible = cv;
  });
  let rendering = true;
  adaptiveResolution(stage, { min: 0.65, isOn: () => rendering });

  const intro = { paper: 1, drop: 1, sq: 0, ready: false };
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  const look = new THREE.Vector3();
  const dodge = { x: 0, lean: 0, sq: 0 };
  let hop = 0;

  function camDist(base) {
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return Math.max(base, 3.7 / (2 * tanH * camera.aspect));
  }

  function burgerPose(p, t, mode) {
    // mode 'hero': incarta avvicinandosi · 'finale': scarta
    let wrap, twist, d, camY, orbit, lookY, retreat, lift = 0;
    hop = 0;
    const d0 = camDist(7.6);
    if (mode === 'hero') {
      wrap = ease.io(range(p, 0.1, 0.56));
      d = lerp(d0, d0 * 0.7, ease.io(range(p, 0.06, 0.6)));
      camY = lerp(1.3, 1.05, range(p, 0.06, 0.6));
      orbit = lerp(0, 0.5, ease.io(range(p, 0.56, 0.86)));
      lookY = lerp(isMobile ? 1.9 : 1.55, isMobile ? 1.6 : 1.4, range(p, 0.06, 0.6));
      retreat = lerp(0, -0.55, ease.out(range(p, 0.08, 0.5)));
    } else {
      wrap = 1 - ease.io(range(p, 0.1, 0.46));
      const pull = ease.io(range(p, 0.5, 0.8));
      d = lerp(d0 * 0.78, d0 * 1.3, pull);
      camY = lerp(1.0, 2.3, pull);
      orbit = lerp(-0.45, 0, ease.io(range(p, 0.0, 0.5)));
      lookY = lerp(isMobile ? 1.7 : 1.35, isMobile ? 2.0 : 1.75, pull);
      retreat = 0;
      const h = range(p, 0.46, 0.6);
      lift = Math.sin(h * Math.PI) * 0.5;
      hop = h > 0.86 && h < 1 ? (1 - Math.abs(h - 0.93) / 0.07) : 0;
    }
    twist = lerp(0.62, 0.0, wrap);
    return { wrap, twist, d, camY, orbit, lookY, retreat, lift };
  }

  function frame(t, dt, pointer) {
    const hv = visible('hero'), fv = visible('finale'), frv = visible('fries');
    set.visible = hv || fv;
    cartons.visible = frv && prog('fries') > 0.22;
    // fuori dalle scene 3D il canvas non viene renderizzato
    rendering = set.visible || cartons.visible;
    // (visibility hidden: createStage salta il render e il canvas non resta con l'ultimo fotogramma)
    const cvis = rendering ? 'visible' : 'hidden';
    if (stage.renderer.domElement.style.visibility !== cvis) stage.renderer.domElement.style.visibility = cvis;

    if (set.visible) {
      const mode = hv ? 'hero' : 'finale';
      const p = prog(mode);
      const s = burgerPose(p, t, mode);
      const intrP = intro.paper, intrD = intro.drop;
      deformPaper(s.wrap);
      paperGroup.rotation.y = s.twist + intrP * 0.9;
      paperGroup.position.y = intrP * 3.2;
      paperGroup.rotation.x = intrP * 0.7;
      paperGroup.rotation.z = Math.sin(t * 5) * intrP * 0.25;
      set.position.z = s.retreat;

      camera.position.set(Math.sin(s.orbit) * s.d, s.camY, Math.cos(s.orbit) * s.d);
      look.set(0, s.lookY, s.retreat * 0.5);
      camera.lookAt(look);

      // il burger schiva il cursore
      let push = 0, side = 0;
      if (pointerIn && intro.ready) {
        plane.constant = -s.retreat;
        ray.setFromCamera({ x: pointer.x, y: pointer.y }, camera);
        if (ray.ray.intersectPlane(plane, hit)) {
          const dxp = hit.x - dodge.x, dyp = hit.y - 0.9;
          const dist = Math.hypot(dxp, dyp * 0.85);
          const R = 1.75;
          if (dist < R && dyp > -1.4) { push = (R - dist) / R; side = dxp >= 0 ? 1 : -1; }
          setCursor(dist < 1.25 ? 'HANDS OFF!' : '');
        }
      } else setCursor('');
      const tx = -side * push * 1.55, tl = side * push * 0.32;
      dodge.x += (tx - dodge.x) * Math.min(1, dt * 7);
      dodge.lean += (tl - dodge.lean) * Math.min(1, dt * 9);
      dodge.sq += (push - dodge.sq) * Math.min(1, dt * 10);

      const idle = Math.sin(t * 2.1) * 0.025;
      burger.position.set(dodge.x, (intrD * intrD) * 5 + s.lift, 0);
      burger.rotation.y = Math.atan2(camera.position.x - burger.position.x, camera.position.z - set.position.z);
      pivot.rotation.z = dodge.lean + idle * (1 - s.wrap * 0.6);
      const sq = intro.sq + dodge.sq * 0.1 + hop * 0.22;
      pivot.scale.set(1 + sq * 0.2, 1 - sq * 0.26 + intrD * 0.25, 1);
      shadow.scale.setScalar(1 - Math.min(0.6, (intrD * 5 + s.lift) * 0.25));
      shadow.material.opacity = 0.85 * (1 - s.wrap * 0.7) * (1 - intrD);
      shadow.position.x = dodge.x * 0.9;
    } else if (frv) {
      setCursor('');
    }

    if (cartons.visible) {
      const p = prog('fries');
      const d = camDist(9);
      camera.position.set(0, 0, d);
      camera.lookAt(0, 0, 0);
      const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const px = pointer.sx;
      items.forEach((it) => {
        const hh = tanH * (d - it.z), hw = hh * camera.aspect;
        const lt = range(p, it.delay, it.delay + 0.2);
        const x0 = lerp(-hw * 0.92, hw * 0.92, it.u);
        const yTop = hh + 1.2, yEnd = -hh + 0.45 * it.s + it.row * 0.42 * it.s;
        const pxw = px * hw;
        const near = pointerIn ? Math.max(0, 1 - Math.abs(x0 - pxw) / 1.4) : 0;
        it.push += ((x0 >= pxw ? 1 : -1) * near * 1.1 - it.push) * Math.min(1, dt * 6);
        it.grp.position.set(x0 + it.push, lerp(yTop, yEnd, ease.bounce(lt)), it.z);
        it.grp.rotation.set(it.tilt * 0.5, it.yaw + (1 - ease.out(lt)) * it.spinY, it.tilt + (1 - ease.out(lt)) * it.spin + it.push * -0.25);
        it.grp.visible = lt > 0;
      });
    }
  }
  stage.onFrame(frame);

  return {
    stage, intro,
    playIntro() {
      if (reducedMotion) { intro.paper = 0; intro.drop = 0; intro.ready = true; return; }
      const tl = gsap.timeline();
      tl.to(intro, { paper: 0, duration: 1.1, ease: 'power3.out' }, 0)
        .to(intro, { drop: 0, duration: 0.55, ease: 'power3.in' }, 0.35)
        .to(intro, { sq: 1, duration: 0.07, ease: 'power1.out' }, 0.9)
        .to(intro, { sq: 0, duration: 0.9, ease: 'elastic.out(1.2, .32)' }, 0.97)
        .add(() => { intro.ready = true; }, 1.2);
    },
  };
}

/* =========================================================================
   01 HERO
   ========================================================================= */
const heroSlams = $$('#hero [data-slam]');
gsap.set(heroSlams, { autoAlpha: 0 });
gsap.set('.hero__my', { scale: 0, rotate: -3 });
function heroIntro() {
  const order = [...$$('.hero__giant [data-slam]'), ...$$('.hero__keep [data-slam]'), ...$$('.hero__my [data-slam]')];
  if (reducedMotion) { gsap.set('.hero__my', { scale: 1 }); gsap.to(order, { autoAlpha: 1, duration: 0.4 }); return; }
  const tl = gsap.timeline({ delay: three ? 0.82 : 0.2 });
  order.forEach((el, i) => {
    const at = i < 2 ? i * 0.14 : 0.36 + (i - 2) * 0.09;
    tl.fromTo(el, SLAM_FROM, { yPercent: 0, scaleY: 1.45, scaleX: 0.8, autoAlpha: 1, duration: 0.22, ease: 'power3.in' }, at)
      .to(el, { scaleY: 0.6, scaleX: 1.3, duration: 0.07, ease: 'power1.out' }, at + 0.22)
      .to(el, { scaleY: 1, scaleX: 1, duration: 0.8, ease: 'elastic.out(1, .32)' }, at + 0.29);
  });
  tl.fromTo('.hero__my', { scale: 0, rotate: -24 }, { scale: 1, rotate: -3, duration: 0.5, ease: 'back.out(2.2)' }, 0.5);
}
{
  const tl = sectionTimeline('hero', 0.5);
  tl.to('.hero__giant', { scale: 1.07, yPercent: -6, duration: 0.5, ease: 'power1.inOut' }, 0.08)
    .to('.hero__keep', { yPercent: -40, duration: 0.5 }, 0.08)
    .to('.hero__hint', { autoAlpha: 0, duration: 0.06 }, 0.03)
    .fromTo('.hero__seriously', { autoAlpha: 0, scale: 2.6, rotate: -24 }, { autoAlpha: 1, scale: 1, rotate: -8, duration: 0.07, ease: 'power3.in' }, 0.42)
    .to('.hero__seriously', { scale: 1.12, duration: 0.03, yoyo: true, repeat: 1 }, 0.49)
    .to('.hero__giant', { scale: 1.3, autoAlpha: 0.0, duration: 0.14, ease: 'power2.in' }, 0.84);
  ScrollTrigger.create({
    trigger: '#hero', start: 'top top', end: 'bottom bottom',
    onUpdate: (st) => {
      const p = st.progress;
      setState(p < 0.18 ? 'SAFE' : p < 0.5 ? 'TOO CLOSE' : 'HANDS OFF');
    },
  });
}

/* =========================================================================
   02 STAMP — 99 problems, 1 solution
   ========================================================================= */
const stampNum = $('.stamp__num');
{
  const tl = sectionTimeline('stamp');
  tl.fromTo('.stamp__count', { autoAlpha: 0, x: -40 }, { autoAlpha: 1, x: 0, duration: 0.06 }, 0.08)
    .fromTo('.stamp__note', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.06 }, 0.2);
  $$('.stamp__solution [data-slam]').forEach((el, i) => slam(tl, el, 0.58 + i * 0.05));
  tl.to('.stamp__count', { autoAlpha: 0.25, scale: 0.92, duration: 0.08 }, 0.6);
}

/* =========================================================================
   03 LEONARDO
   ========================================================================= */
{
  const tl = sectionTimeline('leonardo');
  tl.to('.leo__title span', { clipPath: 'inset(0 0% 0 0)', duration: 0.12, ease: 'power2.out' }, 0.02);
  const sw = $('.leo__swoosh path');
  const swl = sw.getTotalLength();
  gsap.set(sw, { strokeDasharray: swl, strokeDashoffset: swl });
  tl.to(sw, { strokeDashoffset: 0, duration: 0.08, ease: 'power2.out' }, 0.13);
  $$('.leo__tag').forEach((tag, i) => {
    const at = 0.5 + i * 0.07;
    tag.querySelectorAll('path').forEach((p, k) => {
      const l = p.getTotalLength();
      gsap.set(p, { strokeDasharray: l, strokeDashoffset: l });
      tl.to(p, { strokeDashoffset: 0, duration: 0.05, ease: 'power1.out' }, at + 0.02 + k * 0.045);
    });
    tl.to(tag.querySelector('.brush'), { autoAlpha: 1, y: 0, rotate: -3, duration: 0.05, ease: 'back.out(3)' }, at);
  });
  tl.to('.leo__title', { yPercent: -12, autoAlpha: 0.9, duration: 0.2 }, 0.6);
  const bites = $$('.bite i');
  bites.slice(0, 3).forEach((b, i) => tl.to(b, { scale: 1, duration: 0.04, ease: 'back.out(2.4)' }, 0.84 + i * 0.035));
  tl.to(bites[3], { scale: 1, duration: 0.07, ease: 'power2.in' }, 0.93);
}

/* =========================================================================
   04 ONE BITE
   ========================================================================= */
{
  const tl = sectionTimeline('onebite');
  $$('.ob-line').forEach((el, i) => slam(tl, el, 0.0 + i * 0.07, 0.045));
  tl.fromTo('.onebite__fig', { autoAlpha: 0, scale: 0.55, rotate: 22, yPercent: 20 }, { autoAlpha: 1, scale: 1, rotate: -5, yPercent: 0, duration: 0.14, ease: 'back.out(1.6)' }, 0.0)
    .fromTo('.onebite__note', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, 0.46)
    .to('.onebite__fig', { rotate: 4, duration: 0.3 }, 0.5)
    .fromTo('.drop', { yPercent: -101 }, { yPercent: 0, duration: 0.1, ease: 'bounce.out' }, 0.86);
  // il panino morsicato schiva il cursore (DOM)
  const fig = $('.onebite__fig');
  const img = fig.querySelector('img');
  if (fine) {
    const xTo = gsap.quickTo(img, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(img, 'y', { duration: 0.5, ease: 'power3' });
    const rTo = gsap.quickTo(img, 'rotation', { duration: 0.6, ease: 'power3' });
    addEventListener('pointermove', (e) => {
      const r = fig.getBoundingClientRect();
      const cxp = r.left + r.width / 2, cyp = r.top + r.height / 2;
      const dx = e.clientX - cxp, dy = e.clientY - cyp;
      const dist = Math.hypot(dx, dy), R = r.width * 0.85;
      const k = dist < R ? (R - dist) / R : 0;
      xTo(-Math.sign(dx || 1) * k * r.width * 0.42);
      yTo(-Math.sign(dy || 1) * k * r.height * 0.12);
      rTo(Math.sign(dx || 1) * k * 12);
    }, { passive: true });
  }
}

/* =========================================================================
   05 LINE-UP — pin orizzontale (GSAP), nomi che si allargano con la velocità
   ========================================================================= */
const track = $('.lineup__track');
const names = $$('.panel__name span');
let lineVel = 0;
{
  const panels = $$('.panel');
  const figs = $$('.panel__fig');
  const proxy = { w: 0 };
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '#lineup', start: 'top top', end: () => '+=' + Math.round(innerWidth * 2.4 + innerHeight * 0.8), pin: true, scrub: 0.4,
      refreshPriority: 1, invalidateOnRefresh: true,
      onUpdate: (st) => { lineVel = st.getVelocity(); },
    },
  });
  tl.to(track, { x: () => -(innerWidth * (panels.length - 1)), duration: 2 }, 0)
    .fromTo(figs[0], { xPercent: 0 }, { xPercent: -22, duration: 1 }, 0)
    .fromTo(figs[1], { xPercent: 22 }, { xPercent: -22, duration: 2 }, 0)
    .fromTo(figs[2], { xPercent: 22 }, { xPercent: 0, duration: 1 }, 1)
    .fromTo(names[0], { xPercent: 0 }, { xPercent: 4, duration: 1 }, 0)
    .fromTo(names[1], { xPercent: -4 }, { xPercent: 4, duration: 2 }, 0)
    .fromTo(names[2], { xPercent: -4 }, { xPercent: 0, duration: 1 }, 1)
    .to(proxy, { w: 1, duration: 0.42, onUpdate: () => wipeLineOut.set(proxy.w) }, 2.08);
}
let nameStretch = 1;
let lastSk = '', lastSx = '';
function tickNames() {
  const target = 1 + clamp(Math.abs(lineVel) / 9000, 0, 0.14);
  nameStretch += (target - nameStretch) * 0.12;
  lineVel *= 0.9;
  const sk = clamp(lineVel / 220, -10, 10);
  const a = `${(-sk).toFixed(2)}deg`, b = nameStretch.toFixed(3);
  if (a === lastSk && b === lastSx) return;
  lastSk = a; lastSx = b;
  names.forEach((n) => { const h = n.parentElement; h.style.setProperty('--sk', a); h.style.setProperty('--sx', b); });
}

/* =========================================================================
   06 FRIES
   ========================================================================= */
{
  const tl = sectionTimeline('fries');
  $$('.fries__title [data-slam]').forEach((el, i) => slam(tl, el, 0.1 + i * 0.06, 0.045));
  tl.fromTo('.fries__note', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, 0.36)
    .fromTo('.sweep', { y: () => innerHeight * 1.15, rotate: -6, autoAlpha: 1 }, { y: () => -innerHeight * 0.62, rotate: -6, autoAlpha: 1, duration: 0.16, ease: 'power1.inOut' }, 0.84);
}

/* =========================================================================
   07 FEED
   ========================================================================= */
autoReveal();
if (!isMobile && !reducedMotion) {
  $$('.card').forEach((c) => {
    const sp = parseFloat(c.dataset.speed) || 0;
    gsap.fromTo(c, { '--py': `${-sp * 9}px` }, { '--py': `${sp * 9}px`, ease: 'none', scrollTrigger: { trigger: '.feed__board', start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}
gsap.fromTo('.feed__sticker', { rotate: -90 }, { rotate: 200, ease: 'none', scrollTrigger: { trigger: '.feed', start: 'top bottom', end: 'bottom top', scrub: true } });
gsap.from('.card', { autoAlpha: 0, '--in': '140px', stagger: 0.08, duration: 0.9, ease: 'back.out(1.4)', scrollTrigger: { trigger: '.feed__board', start: 'top 85%' } });

/* =========================================================================
   08 FINALE
   ========================================================================= */
{
  const tl = sectionTimeline('finale');
  tl.set('.finale__fine', { autoAlpha: 1 }, 0);
  $$('.finale__fine [data-slam]').forEach((el, i) => slam(tl, el, 0.04 + i * 0.08, 0.05));
  $$('.finale__giant [data-slam]').forEach((el, i) => slam(tl, el, 0.5 + i * 0.06, 0.05));
  tl.to('.finale__fine', { yPercent: -30, autoAlpha: 0.0, duration: 0.1 }, 0.52)
    .fromTo('.finale__cta', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.08, ease: 'back.out(2)' }, 0.68);
}

/* =========================================================================
   TICKER: wipe, contatori, video
   ========================================================================= */
const irisEl = $('.iris');
let lastIris = '', lastBar = '', docMax = 1;
const measureMax = () => { docMax = document.documentElement.scrollHeight - innerHeight; };
measureMax();
ScrollTrigger.addEventListener('refresh', measureMax);
gsap.ticker.add(() => {
  const ph = prog('hero');
  wipeHeroOut.set(range(ph, 0.93, 1)); // scacchi più rapidi: niente schermate piene di quadri
  const ps = prog('stamp');
  wipeStampIn.set(stampEntry.p); // i quadri si aprono mentre la sezione sale, non dopo
  vStamp.to(range(ps, 0.03, 0.84));
  const n = Math.round(ease.out(range(ps, 0.08, 0.52)) * 99);
  const ns = String(n).padStart(2, '0');
  if (stampNum.textContent !== ns) stampNum.textContent = ns;
  const iris = range(ps, 0.86, 1);
  const irisT = `scale(${(ease.in(iris) * Math.hypot(innerWidth, innerHeight) / 4.6).toFixed(2)})`;
  if (irisT !== lastIris) { irisEl.style.transform = irisT; lastIris = irisT; }
  const pl = prog('leonardo');
  vLeo.to(range(pl, 0, 0.62));
  const pf = prog('fries');
  wipeFriesIn.set(range(pf, 0, 0.12));
  vFries.to(range(pf, 0.0, 0.8));
  vStamp.tick(visible('stamp')); vLeo.tick(visible('leonardo')); vFries.tick(visible('fries'));
  tickNames();
  const max = docMax || 1;
  const barT = `scaleX(${clamp(scrollY / Math.max(1, max)).toFixed(3)})`;
  if (barT !== lastBar) { navBar.style.transform = barT; lastBar = barT; }
});

/* =========================================================================
   BOOT
   ========================================================================= */
const waits = [mediaReady($('.stamp__video'))];
if (three) {
  waits.push(new Promise((r) => { const img = new Image(); img.onload = img.onerror = r; img.src = 'media/burger-cut.webp'; }));
  waits.push(new Promise((r) => { const img = new Image(); img.onload = img.onerror = r; img.src = 'media/paper.webp'; }));
}
boot(waits, {
  onReady: () => {
    if (three) three.playIntro();
    heroIntro();
    ScrollTrigger.refresh();
  },
});
addEventListener('load', () => ScrollTrigger.refresh());
