// Rock Burger — LIVE ON STAGE
// Regia: sei tracce. Il canvas WebGL sta sopra la pagina in "screen" (le luci si sommano a video e
// sfondi neri), il burger procedurale vive solo sul nero (setlist e finale).
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, mediaReady,
  webglAvailable, noWebGLFallback, customCursor, splitText, reducedMotion, isMobile, dotTexture,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = { in: (x) => x * x * x, out: (x) => 1 - Math.pow(1 - x, 3), io: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2) };
const BPM = 112;

/* =========================================================================
   SCROLL: progress per sezione + traccia corrente in nav
   ========================================================================= */
const lenis = smoothScroll();
let scrollVel = 0;
if (lenis) lenis.on('scroll', (e) => { scrollVel = e.velocity || 0; });
else { let last = scrollY; window.addEventListener('scroll', () => { scrollVel = scrollY - last; last = scrollY; }, { passive: true }); }

// Hall of Fame: pin orizzontale (creato per primo: cambia l'altezza della pagina)
const rail = $('.fame__rail');
const railDist = () => Math.max(0, rail.scrollWidth - window.innerWidth);
gsap.to(rail, {
  x: () => -railDist(), ease: 'none',
  scrollTrigger: {
    trigger: '#fame', start: 'top top', end: () => '+=' + railDist(), pin: true, scrub: 0.8,
    invalidateOnRefresh: true, refreshPriority: 1,
    onUpdate: (st) => gsap.set('.fame__progress i', { scaleX: st.progress }),
  },
});

customCursor();
autoReveal();

const sections = $$('main section[data-track]');
const prog = Object.fromEntries(sections.map((s) => [s.id, 0]));
// una sezione pinnata da ScrollTrigger vive dentro il suo .pin-spacer: è lui a dare la durata reale
const triggerOf = (sec) => sec.closest('.pin-spacer') || sec;
sections.forEach((sec) => {
  ScrollTrigger.create({
    trigger: triggerOf(sec), start: 'top top', end: 'bottom bottom',
    onUpdate: (st) => { prog[sec.id] = st.progress; },
    onRefresh: (st) => { prog[sec.id] = st.progress; },
  });
});

let current = 'intro';
document.body.classList.add('is-intro');
const navNum = $('.nav__num');
const navName = $('.nav__name');
const ticks = $$('.nav__setlist i');
function setCurrent(sec) {
  if (current === sec.id) return;
  current = sec.id;
  document.body.classList.toggle('is-intro', current === 'intro');
  const track = +sec.dataset.track;
  const name = sec.dataset.name;
  if (navName.textContent !== name) {
    gsap.to([navNum, navName], {
      yPercent: -60, autoAlpha: 0, duration: 0.18, ease: 'power2.in', onComplete: () => {
        navNum.textContent = String(track + 1).padStart(2, '0');
        navName.textContent = name;
        gsap.fromTo([navNum, navName], { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.35, ease: 'power3.out', stagger: 0.04 });
      },
    });
  }
  ticks.forEach((t, i) => t.classList.toggle('is-on', i === track));
}
sections.forEach((sec) => ScrollTrigger.create({
  trigger: triggerOf(sec), start: 'top 55%', end: 'bottom 55%',
  onToggle: (st) => { if (st.isActive) setCurrent(sec); },
}));
function updateTicks() {
  const cur = $('#' + current);
  const track = cur ? +cur.dataset.track : 0;
  ticks.forEach((t, i) => {
    let p = i < track ? 1 : 0;
    if (i === track) {
      const secs = sections.filter((s) => +s.dataset.track === i);
      p = secs.reduce((a, s) => a + prog[s.id], 0) / secs.length;
    }
    const v = p.toFixed(3);
    if (t.__p !== v) { t.__p = v; t.style.setProperty('--p', v); }
  });
}

/* =========================================================================
   VIDEO: scrub del currentTime con smorzamento (keyframe ogni 12 frame)
   ========================================================================= */
function scrubber(video) {
  const o = { video, ready: false, cur: 0 };
  video.pause();
  const on = () => { o.ready = true; };
  if (video.readyState >= 1) on(); else video.addEventListener('loadedmetadata', on, { once: true });
  o.to = (f) => {
    if (!o.ready || reducedMotion) return;
    const d = video.duration || 1;
    const target = clamp(f) * (d - 0.06);
    o.cur += (target - o.cur) * 0.35;
    if (Math.abs(video.currentTime - o.cur) > 0.035 && !video.seeking) video.currentTime = o.cur;
  };
  return o;
}
const heroVideo = $('.intro__video');
const vHero = scrubber(heroVideo);
const vExplode = scrubber($('.head__video'));
// movimento ridotto: niente scrub, il video resta fermo sul fotogramma "esploso" (allineato ai callout)
if (reducedMotion) $('.head__video').setAttribute('poster', 'media/explode-end.jpg');
const vFire = scrubber($('.back__video'));
const vEncore = scrubber($('.encore__video'));

/* =========================================================================
   01 · LIGHTS DOWN
   ========================================================================= */
const introTL = gsap.timeline({ scrollTrigger: { trigger: '#intro', start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
introTL
  .to('.scrollcue', { autoAlpha: 0, duration: 0.04 }, 0)
  .to('.intro__copy', { yPercent: -26, scale: 0.82, autoAlpha: 0, ease: 'power2.in', duration: 0.05 }, 0);
// fluidità: un velo nero in opacity al posto di filter: brightness() scrubbato sul video a tutto schermo
// niente velo né ombre sul video mentre esplode; l'ombra torna solo per le scritte finali
introTL.fromTo('.intro__dim', { opacity: 0.4 }, { opacity: 0, duration: 0.04, immediateRender: false }, 0).fromTo('.intro__shade', { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.76);
introTL
  .fromTo('.intro__video', { scale: 1.08 }, { scale: 1, ease: 'none', duration: 0.9 }, 0)
  // effetti testuali dopo l'esplosione
  .fromTo('.live--l', { xPercent: -70, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, ease: 'power3.out', duration: 0.07 }, 0.77)
  .fromTo('.live--r', { xPercent: 70, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, ease: 'power3.out', duration: 0.07 }, 0.79)
  .to('.intro__live', { autoAlpha: 0, duration: 0.05 }, 0.93)
  .fromTo('.intro__line', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: 'back.out(2)' }, 0.83)
  .to('.intro__line', { autoAlpha: 0, duration: 0.04 }, 0.94)
  // niente sipario nero: l'esplosione passa dritta al blocco successivo
  .to({}, { duration: 0.01 }, 0.99);

/* =========================================================================
   02 · THE HEADLINER
   ========================================================================= */
const headChars = splitText($('.head__title .ht'), 'chars');
const headTL = gsap.timeline({ scrollTrigger: { trigger: '#headliner', start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
headTL
  .fromTo('.head__vid', { autoAlpha: 0.6 }, { autoAlpha: 1, duration: 0.03 }, 0)
  .from('.head__copy .kicker', { autoAlpha: 0, y: 24, duration: 0.05 }, 0.01)
  .from(headChars, { yPercent: 115, rotate: 9, stagger: 0.014, duration: 0.07, ease: 'back.out(2.2)' }, 0.02)
  .from('.head__award', { autoAlpha: 0, x: -40, duration: 0.06 }, 0.08)
  .from('.q1', { autoAlpha: 0, y: 24, duration: 0.06 }, 0.11)
  .to('.q1', { autoAlpha: 0, y: -24, duration: 0.05 }, 0.3)
  .fromTo('.q2', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.06 }, 0.34)
  .from('.head__ticker', { yPercent: 160, duration: 0.08, ease: 'power3.out' }, 0.14);
if (!isMobile) {
  headTL.to('.head__copy', { autoAlpha: 0, x: -70, duration: 0.07, ease: 'power2.in' }, 0.66);
  $$('.callouts li').forEach((li, i) => {
    headTL.fromTo(li, { autoAlpha: 0, x: 24, '--draw': 0 }, { autoAlpha: 1, x: 0, '--draw': 1, duration: 0.06, ease: 'power3.out' }, 0.72 + i * 0.03);
  });
}
headTL.to({}, { duration: 0.01 }, 0.99);

/* =========================================================================
   03 · SETLIST
   ========================================================================= */
const setTL = gsap.timeline({ scrollTrigger: { trigger: '#setlist', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
setTL
  .to('.tear', { yPercent: -112, ease: 'power2.in', duration: 0.065 }, 0.012)
  .from('.setlist__paper', { autoAlpha: 0, x: isMobile ? 0 : -80, y: isMobile ? 60 : 0, rotate: -8, duration: 0.05, ease: 'power3.out' }, 0.06)
  .from('.setlist__ghost', { autoAlpha: 0, duration: 0.05 }, 0.08)
  .to('.setlist__paper', { autoAlpha: 0, x: isMobile ? 0 : -60, y: isMobile ? 80 : 0, duration: 0.04, ease: 'power2.in' }, 0.86)
  .to('.setlist__ghost', { autoAlpha: 0, duration: 0.04 }, 0.86)
  .fromTo('.setlist__quote', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: 'power3.out' }, 0.9)
  .to({}, { duration: 0.01 }, 0.99);

const setItems = $$('.paper__list li');
const ghostN = $('.ghost__n');
const eqBars = $$('.eq i');
let activeTrack = -2;
const TRACK0 = 0.1, TRACKW = 0.125;
function trackFromProgress(p) { return p < TRACK0 ? -1 : Math.min(5, Math.floor((p - TRACK0) / TRACKW)); }
function setTrack(i) {
  if (i === activeTrack) return;
  const prev = activeTrack;
  activeTrack = i;
  setItems.forEach((li, k) => { li.classList.toggle('is-active', k === i); li.classList.toggle('is-done', k < i); });
  const n = String(Math.max(0, i) + 1).padStart(2, '0');
  if (ghostN.textContent !== n) {
    ghostN.textContent = n;
    gsap.fromTo(ghostN, { yPercent: 25, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.7, ease: 'expo.out' });
  }
  if (i >= 0 && prev >= -1 && stageApi) stageApi.onTrack(i);
}

/* =========================================================================
   04 · BACKSTAGE
   ========================================================================= */
const backTitle = $('.back__title');
const words = backTitle.textContent.trim().split(/\s+/);
backTitle.setAttribute('aria-label', backTitle.textContent.trim());
backTitle.innerHTML = words.map((w) => `<span class="kw" aria-hidden="true">${w}</span>`).join(' ');
const kws = $$('.kw', backTitle);
const backTL = gsap.timeline({ scrollTrigger: { trigger: '#backstage', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
backTL
  .fromTo('.iris--fire', { clipPath: 'circle(0% at 50% 55%)' }, { clipPath: 'circle(78% at 50% 55%)', ease: 'power2.inOut', duration: 0.24 }, 0)
  .from('.back__copy .kicker', { autoAlpha: 0, y: 20, duration: 0.05 }, 0.16)
  .fromTo('.back__text', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.07 }, 0.66)
  .to('.back__copy', { autoAlpha: 0, y: -40, duration: 0.06 }, 0.93)
  .to({}, { duration: 0.01 }, 0.99);

/* =========================================================================
   05 · THE BAND
   ========================================================================= */
gsap.fromTo('.band__flood', { yPercent: 100 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#band', start: 'top bottom', end: 'top 10%', scrub: true } });
const bandChars = splitText($('.bt--big'), 'chars');
gsap.from(bandChars, { yPercent: 120, rotate: 12, stagger: 0.035, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.band__title', start: 'top 78%' } });
gsap.from('.bt:not(.bt--big)', { autoAlpha: 0, x: -40, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.band__title', start: 'top 80%' } });

const mTrack = $('.marquee__track');
let mx = 0, mThird = 0;
window.addEventListener('resize', () => { mThird = 0; });
function marquee(dt) {
  if (reducedMotion) return;
  const r = mTrack.getBoundingClientRect();
  if (r.bottom < -50 || r.top > innerHeight + 50) return;
  if (!mThird) mThird = mTrack.scrollWidth / 3;
  const third = mThird;
  mx -= (60 + Math.min(Math.abs(scrollVel) * 26, 900)) * dt;
  if (-mx > third) mx += third;
  mTrack.style.transform = `translate3d(${mx}px,0,0)`;
}

// tilt delle card "pass"
if (!isMobile && matchMedia('(pointer: fine)').matches) {
  $$('.pass').forEach((card) => {
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3' });
    gsap.set(card, { transformPerspective: 900 });
    card.addEventListener('pointermove', (e) => {
      const b = card.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
      rx(-y * 12); ry(x * 14);
      card.style.setProperty('--shine', `${(1 - (x + 0.5)) * 100}%`);
    });
    card.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
  // CTA magnetica
  const cta = $('.cta');
  const cx = gsap.quickTo(cta, 'x', { duration: 0.4, ease: 'power3' });
  const cy = gsap.quickTo(cta, 'y', { duration: 0.4, ease: 'power3' });
  cta.addEventListener('pointermove', (e) => { const b = cta.getBoundingClientRect(); cx((e.clientX - b.left - b.width / 2) * 0.3); cy((e.clientY - b.top - b.height / 2) * 0.4); });
  cta.addEventListener('pointerleave', () => { cx(0); cy(0); });
  // pulsanti secondari: magnetismo leggero (solo transform)
  $$('.btn, .nav__cta').forEach((el) => {
    const bx = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' });
    const by = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); bx((e.clientX - r.left - r.width / 2) * 0.18); by((e.clientY - r.top - r.height / 2) * 0.25); });
    el.addEventListener('pointerleave', () => { bx(0); by(0); });
  });
}

/* =========================================================================
   06 · ENCORE
   ========================================================================= */
const WORD_AT = [0.15, 0.25, 0.35, 0.45];
const encTL = gsap.timeline({ scrollTrigger: { trigger: '#encore', start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
$$('.ew').forEach((w, i) => {
  encTL.fromTo(w, { scale: 2.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.035, ease: 'power4.in' }, WORD_AT[i] - 0.035);
});
encTL
  .to('.encore__words', { autoAlpha: 0, scale: 1.15, duration: 0.05 }, 0.53)
  .fromTo('.iris--encore', { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(80% at 50% 50%)', ease: 'power2.inOut', duration: 0.14 }, 0.5)
  .fromTo('.encore__end > *', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, stagger: 0.035, duration: 0.07, ease: 'power3.out' }, 0.66)
  .to({}, { duration: 0.01 }, 0.99);

const flashEl = $('.flash');
function flash(power = 0.7) {
  if (reducedMotion) return;
  gsap.fromTo(flashEl, { autoAlpha: power * 0.45 }, { autoAlpha: 0, duration: 0.45, ease: 'power2.out', overwrite: true });
}

/* =========================================================================
   SCENA THREE.JS
   ========================================================================= */
let stageApi = null;

// value noise 3D (per deformare le geometrie)
function hash3(x, y, z) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const c = (a, b, d) => hash3(xi + a, yi + b, zi + d);
  const x00 = lerp(c(0, 0, 0), c(1, 0, 0), u), x10 = lerp(c(0, 1, 0), c(1, 1, 0), u);
  const x01 = lerp(c(0, 0, 1), c(1, 0, 1), u), x11 = lerp(c(0, 1, 1), c(1, 1, 1), u);
  return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w);
}
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

function canvasTex(w, h, draw, { srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
function speckle(g, w, h, n, colors, rmin, rmax) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[(rnd() * colors.length) | 0];
    g.beginPath(); g.arc(rnd() * w, rnd() * h, rmin + rnd() * (rmax - rmin), 0, Math.PI * 2); g.fill();
  }
}
function displace(geo, amt, freq, off = 0) {
  geo.computeVertexNormals();
  const p = geo.attributes.position, n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const d = (vnoise(x * freq + off, y * freq, z * freq) - 0.5) * amt;
    p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
  }
  geo.computeVertexNormals();
  return geo;
}

const GLSL_NOISE = /* glsl */`
float h3(vec3 p){ p = fract(p*0.3183099 + .1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y), f.z); }
float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<OCT;i++){ s+=a*n3(p); p*=2.03; a*=.5; } return s*FBMK; }`;
// fluidità: i fasci sono morbidi, bastano 2 ottave (3 per la foschia, 2 su mobile); FBMK compensa l'ampiezza
const noise = (oct) => `\n#define OCT ${oct}\n#define FBMK ${(0.9375 / (1 - Math.pow(0.5, oct))).toFixed(4)}\n` + GLSL_NOISE;

function buildStage() {
  const stage = createStage({ fov: 32, cameraPosition: [0, 0, 10], exposure: 1.0, dprMax: 1.75 });
  const { scene, camera, renderer } = stage;
  scene.add(camera);
  const PR = renderer.getPixelRatio();
  const LOW = isMobile;

  /* ---------- materiali e texture procedurali ---------- */
  const bunMap = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#121111'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 5200, ['rgba(0,0,0,.6)', 'rgba(4,3,3,.8)'], 0.6, 2.2);
    speckle(g, w, h, 1800, ['rgba(200,195,190,.10)', 'rgba(150,140,135,.14)', 'rgba(255,255,255,.05)'], 0.4, 1.4);
  });
  const bunBump = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 7000, ['#3a3a3a', '#555', '#b0b0b0', '#cfcfcf'], 0.6, 2.4);
  }, { srgb: false });
  const bunMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: bunMap, bumpMap: bunBump, bumpScale: 1.6, roughness: 0.72, sheen: 0.6, sheenColor: new THREE.Color(0x4a3a38), sheenRoughness: 0.5, clearcoat: 0.15, clearcoatRoughness: 0.6 });
  bunMap.repeat.set(3, 2); bunBump.repeat.set(3, 2);

  const pattyMap = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#2a170d'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 9000, ['#24120a', '#4e2b1a', '#5f3522', '#170a05', '#6e4229'], 0.5, 1.8);
    speckle(g, w, h, 220, ['rgba(14,6,3,.75)'], 1.5, 4);
  });
  const pattyBump = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, ['#333', '#555', '#aaa', '#ddd'], 0.5, 1.8); }, { srgb: false });
  pattyMap.repeat.set(3, 1); pattyBump.repeat.set(3, 1);
  const pattyMat = new THREE.MeshPhysicalMaterial({ map: pattyMap, bumpMap: pattyBump, bumpScale: 2, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4 });

  const baconMap = canvasTex(1024, 128, (g, w, h) => {
    for (let x = 0; x < w; x += 2) {
      const t = x / w;
      const f1 = 0.36 + Math.sin(t * 19) * 0.06 + Math.sin(t * 47) * 0.02;
      const f2 = 0.68 + Math.sin(t * 13 + 1) * 0.05;
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#3e1208');
      grad.addColorStop(0.08, '#8e2a1a');
      grad.addColorStop(f1 - 0.07, '#b43a28');
      grad.addColorStop(f1, '#f0c49c');
      grad.addColorStop(f1 + 0.06, '#c0563c');
      grad.addColorStop(f2 - 0.05, '#a83322');
      grad.addColorStop(f2, '#ecbb92');
      grad.addColorStop(f2 + 0.05, '#9c2d1d');
      grad.addColorStop(0.92, '#6a1c0e');
      grad.addColorStop(1, '#2e0c05');
      g.fillStyle = grad; g.fillRect(x, 0, 2, h);
    }
    speckle(g, w, h, 900, ['rgba(40,10,4,.55)', 'rgba(255,220,180,.18)'], 0.6, 2.6);
  });
  const baconMat = new THREE.MeshStandardMaterial({ map: baconMap, roughness: 0.42, side: THREE.DoubleSide, emissive: 0x1a0300, emissiveIntensity: 0.2 });

  const leafMap = canvasTex(256, 64, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0, '#f6e7b8'); grd.addColorStop(0.45, '#e9c06a'); grd.addColorStop(0.8, '#c47a26'); grd.addColorStop(1, '#7a3a10');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,245,210,.45)'; g.lineWidth = 1;
    for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(0, h / 2); g.quadraticCurveTo(w * 0.5, h * (0.15 + i * 0.12), w, h * (0.3 + i * 0.07)); g.stroke(); }
    const e = g.createLinearGradient(0, 0, 0, h); e.addColorStop(0, 'rgba(120,50,10,.6)'); e.addColorStop(0.2, 'rgba(0,0,0,0)'); e.addColorStop(0.8, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(120,50,10,.6)');
    g.fillStyle = e; g.fillRect(0, 0, w, h);
  });
  const leafMat = new THREE.MeshPhysicalMaterial({ map: leafMap, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, side: THREE.DoubleSide, emissive: 0x3a1800, emissiveIntensity: 0.5 });
  const creamMat = new THREE.MeshPhysicalMaterial({ color: 0xd9ccb2, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.4, sheenColor: new THREE.Color(0xfff4e0) });
  const nutMat = new THREE.MeshStandardMaterial({ color: 0xc58542, roughness: 0.55, emissive: 0x2a1200, emissiveIntensity: 0.4 });

  /* ---------- geometrie ---------- */
  function lathe(pts, seg = 96) { return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0001), y)), seg); }
  function bunTopGeo() {
    const R = 1.62, H = 0.98, pts = [[0, 0], [R * 0.93, 0], [R * 0.995, 0.05]];
    for (let i = 26; i >= 0; i--) { const a = (i / 26) * Math.PI / 2; pts.push([R * Math.sin(a), 0.1 + H * Math.pow(Math.cos(a), 0.8)]); }
    return displace(lathe(pts), 0.05, 2.1);
  }
  function bunBottomGeo() {
    return displace(lathe([[0, 0], [1.46, 0], [1.57, 0.06], [1.63, 0.2], [1.61, 0.36], [1.53, 0.47], [1.4, 0.5], [0, 0.5]]), 0.04, 2.4, 3);
  }
  function creamGeo(r = 1.62, drip = 0.55, s = 0) {
    const g = new THREE.CylinderGeometry(r, r, 0.08, 160, 3, false);
    g.translate(0, 0.04, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const rr = Math.hypot(x, z);
      if (rr < 0.001) continue;
      const a = Math.atan2(z, x);
      const bulge = 1 + (vnoise(Math.cos(a) * 2 + s, Math.sin(a) * 2, 1) - 0.5) * 0.12;
      const k = rr / r;
      x *= lerp(1, bulge, k); z *= lerp(1, bulge, k);
      if (rr > r * 0.98) {
        const n = vnoise(Math.cos(a) * 3.2 + s, Math.sin(a) * 3.2, 4.2);
        const d = Math.pow(Math.max(0, n * 1.7 - 0.62), 1.6) * drip;
        const f = 1 - y / 0.08;
        y -= d * f * f;
        const taper = 1 - Math.min(1, d * f * 1.2) * 0.08;
        x *= taper; z *= taper;
      } else if (y > 0.07) {
        y += (1 - k * k) * 0.035;
      }
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  }
  function pattyGeo() {
    const g = new THREE.CylinderGeometry(1.56, 1.52, 0.46, 120, 8, false);
    g.translate(0, 0.23, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const rr = Math.hypot(x, z), a = Math.atan2(z, x);
      if (rr > 1.4) {
        const k = 1 + (vnoise(Math.cos(a) * 3, Math.sin(a) * 3, y * 6) - 0.5) * 0.08;
        const round = 1 - Math.pow(Math.abs(y - 0.23) / 0.23, 4) * 0.05;
        x *= k * round; z *= k * round;
      }
      if (y > 0.45 || y < 0.01) y += (vnoise(x * 2.5, z * 2.5, y * 9) - 0.5) * 0.06;
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  }
  function baconGeo(s) {
    const g = new THREE.PlaneGeometry(3.55, 0.62, 100, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const z = Math.sin(x * 2.3 + s) * 0.1 + Math.sin(x * 5.3 + s * 2) * 0.035 + (vnoise(x * 2, y * 4, s) - 0.5) * 0.06;
      p.setXYZ(i, x, y + Math.sin(x * 2.8 + s) * 0.07, z);
    }
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }
  function leafGeo(s) {
    const g = new THREE.PlaneGeometry(1.35, 0.44, 28, 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i); let y = p.getY(i);
      const t = clamp((x + 0.675) / 1.35);
      y *= 1 - Math.pow(t, 2.2) * 0.72;
      const z = Math.pow(y / 0.22, 2) * 0.08 + Math.sin(t * Math.PI) * 0.07 + (vnoise(x * 5, y * 8, s) - 0.5) * 0.03;
      p.setXYZ(i, x, y, z);
    }
    g.translate(0.675, 0, 0);
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }

  /* ---------- il burger: 6 strati ---------- */
  const burger = new THREE.Group();
  scene.add(burger);
  // texture fotografiche ritagliate dal keyframe Higgsfield "esploso" (media/tex): ogni strato ha
  // il lato fotografico avvolto (specchiato) sulla geometria procedurale, così resta fedele al prodotto.
  const texLoader = new THREE.TextureLoader();
  const photoMats = [];
  function photoMat(file, { alpha = false, rx = 2, ry = 1, oy = 0, rough = 0.55, glow = 0.62 } = {}) {
    // la luce è già "cotta" nella foto: materiale unlit, fuori dal tone mapping, intensità = visibilità
    const m = new THREE.MeshBasicMaterial({ color: 0x000000, side: alpha ? THREE.DoubleSide : THREE.FrontSide, alphaTest: alpha ? 0.42 : 0, toneMapped: false });
    m.userData.glow = glow + rough * 0;
    texLoader.load(`media/tex/${file}.webp`, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
      t.repeat.set(rx, ry); t.offset.set(rx === 2 ? 0.5 : 0, oy);
      if (rx === 4) t.wrapT = THREE.MirroredRepeatWrapping;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      m.map = t; m.needsUpdate = true;
    });
    photoMats.push(m);
    return m;
  }
  function band(mat, r, h, y0) {
    const g = new THREE.CylinderGeometry(r, r * 0.985, h, 128, 1, true);
    g.translate(0, y0 + h / 2, 0);
    return new THREE.Mesh(g, mat);
  }
  // crema: lathe ad anelli (niente ventagli sul tappo)
  function creamDisk(r, y = 0.1) {
    const pts = [[0, 0], [r * 0.5, 0], [r * 0.85, 0.005], [r * 0.98, 0.03], [r, 0.06], [r * 0.96, y * 0.9], [r * 0.7, y], [0, y + 0.02]];
    return lathe(pts, 128);
  }
  const L = {};
  function layer(key, yA, yE, track, build) {
    const g = new THREE.Group();
    build(g);
    burger.add(g);
    L[key] = { g, yA, yE, track, e: 1, prevE: 1, rot: (rnd() - 0.5) * 0.5, spin: (rnd() - 0.5) * 0.25, bounce: 0 };
    return L[key];
  }
  const bunTopPhoto = photoMat('buntop', { rx: 4, ry: 1, rough: 0.7, glow: 1.12 });
  const bunBotPhoto = photoMat('bunbot', { ry: 1.4, oy: -0.2, rough: 0.7, glow: 1.08 });
  const pattyPhoto = photoMat('patty', { rough: 0.5, glow: 1 });
  const baconPhoto = photoMat('bacon', { alpha: true, rx: 1, rough: 0.4, glow: 1 });
  const endivePhoto = photoMat('endive', { alpha: true, rough: 0.35, glow: 1 });
  const creamPhoto = photoMat('creamdrip', { alpha: true, rough: 0.3, glow: 1 });

  // tappi piatti con UV planari (niente ventagli radiali): crosta, crumb, insalata caramellata
  function capMat(file, glow) {
    const m = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
    m.userData.glow = glow;
    if (file instanceof THREE.Texture) m.map = file;
    else texLoader.load(`media/tex/${file}.webp`, (t) => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.needsUpdate = true; });
    photoMats.push(m);
    return m;
  }
  const cap = (r, mat, y, down = false) => { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 96).rotateX(down ? Math.PI / 2 : -Math.PI / 2), mat); d.position.y = y; return d; };
  const crumbMat = capMat(bunMap, 1.15);
  const crustMat = capMat(pattyMap, 0.9);
  layer('bunB', 0, -3.65, 0, (g) => {
    g.add(new THREE.Mesh(bunBottomGeo(), bunBotPhoto));
    g.add(cap(1.45, crumbMat, 0.515));
  });
  layer('endive', 0.47, -2.35, 5, (g) => {
    g.add(band(endivePhoto, 1.64, 0.62, 0));
    g.add(cap(1.56, capMat('endivetop', 0.95), 0.5));
  });
  layer('patty', 1.02, -1.1, 4, (g) => {
    g.add(new THREE.Mesh(pattyGeo(), [pattyPhoto, crustMat, crustMat]));
    g.add(cap(1.5, capMat('pattytop', 0.9), 0.49));
  });
  layer('bacon', 1.5, 0.22, 3, (g) => {
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(baconGeo(i * 2.1), baconPhoto);
      m.rotation.y = i * 1.05 + 0.15;
      m.position.y = 0.02 + i * 0.05;
      g.add(m);
    }
  });
  const cream = layer('cream', 1.66, 1.3, 1, (g) => {
    g.add(new THREE.Mesh(creamDisk(1.58, 0.1), creamMat));
    g.add(band(creamPhoto, 1.645, 0.36, -0.22));
  });
  layer('bunT', 1.76, 2.3, 0, (g) => {
    g.add(new THREE.Mesh(bunTopGeo(), bunTopPhoto));
    g.add(cap(1.55, crumbMat, -0.012, true));
  });
  const ORDER = ['bunB', 'endive', 'patty', 'bacon', 'cream', 'bunT'];

  // granella di nocciole (instanced) sulla crema: traccia 02
  const NUTS = LOW ? 70 : 140;
  const nutGeo = new THREE.DodecahedronGeometry(0.055, 0);
  const nuts = new THREE.InstancedMesh(nutGeo, nutMat, NUTS);
  const nutData = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < NUTS; i++) {
    const r = Math.sqrt(rnd()) * 1.5, a = rnd() * Math.PI * 2;
    const base = new THREE.Vector3(Math.cos(a) * r, 0.1 + rnd() * 0.03, Math.sin(a) * r);
    const dir = new THREE.Vector3(Math.cos(a) * (0.6 + rnd()), 0.4 + rnd() * 1.4, Math.sin(a) * (0.6 + rnd())).multiplyScalar(0.9);
    nutData.push({ base, dir, rot: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6), s: 0.6 + rnd() * 0.9 });
  }
  cream.g.add(nuts);
  function updateNuts(spread, t) {
    for (let i = 0; i < NUTS; i++) {
      const d = nutData[i];
      v3.copy(d.base).addScaledVector(d.dir, spread);
      v3.y += Math.sin(t * 1.3 + i) * 0.05 * spread;
      e3.set(d.rot.x + t * spread, d.rot.y + t * 0.7 * spread, d.rot.z);
      q.setFromEuler(e3); sc.setScalar(d.s);
      m4.compose(v3, q, sc);
      nuts.setMatrixAt(i, m4);
    }
    nuts.instanceMatrix.needsUpdate = true;
  }
  updateNuts(0, 0);

  /* ---------- luci da palco ---------- */
  const amb = new THREE.AmbientLight(0x2a1410, 1);
  const hemi = new THREE.HemisphereLight(0xffe6cc, 0x260404, 0.8);
  const key = new THREE.SpotLight(0xffe6cc, 170, 40, Math.PI / 5, 0.6, 1.3);
  key.position.set(3, 8, 7);
  key.target = burger;
  const rimL = new THREE.PointLight(0xff1424, 120, 24, 1.3); rimL.position.set(-4.5, 1.5, -3);
  const rimR = new THREE.PointLight(0xff1424, 120, 24, 1.3); rimR.position.set(4.5, 2.5, -3);
  const fill = new THREE.PointLight(0xffdb01, 40, 18, 1.4); fill.position.set(-4, -1, 5);
  const followTarget = new THREE.Object3D(); scene.add(followTarget);
  const follow = new THREE.SpotLight(0xffe7a0, 0, 22, Math.PI / 11, 0.6, 1.2);
  follow.position.set(-2, 7, 6); follow.target = followTarget;
  scene.add(amb, hemi, key, rimL, rimR, fill, follow);
  const LIGHT_BASE = [[amb, 0.3], [hemi, 0.3], [key, 55], [rimL, 110], [rimR, 110], [fill, 14]];

  /* ---------- fasci volumetrici (figli della camera) ---------- */
  const rig = new THREE.Group();
  camera.add(rig);
  const beamGeo = new THREE.ConeGeometry(2.4, 16, 48, 1, true);
  beamGeo.translate(0, -8, 0);
  const beams = [];
  const BEAM_N = LOW ? 5 : 7;
  for (let i = 0; i < BEAM_N; i++) {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(i % 3 === 1 ? 0xffc21a : 0xff1a22) }, uI: { value: 0 }, uT: { value: 0 } },
      vertexShader: /* glsl */`
        varying float vH; varying vec3 vN; varying vec3 vV; varying vec3 vW;
        void main(){ vH = uv.y; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz;
          vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz);
          gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`
        uniform vec3 uColor; uniform float uI; uniform float uT;
        varying float vH; varying vec3 vN; varying vec3 vV; varying vec3 vW;
        ${noise(2)}
        void main(){
          float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
          float haze = .45 + .75*fbm(vW*.35 + vec3(0., -uT*.25, uT*.12));
          float a = pow(vH, 1.9) * edge * haze * uI * .3;
          gl_FragColor = vec4(uColor, a);
        }`,
    });
    const m = new THREE.Mesh(beamGeo, mat);
    const x = (i - (BEAM_N - 1) / 2) * (LOW ? 1.5 : 2.0);
    m.position.set(x, 4.1, -12 - (i % 2) * 2);
    m.userData = { x, phase: i * 1.3, base: (i - (BEAM_N - 1) / 2) * -0.07 };
    rig.add(m);
    beams.push(m);
    // sorgente luminosa
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: mat.uniforms.uColor.value, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    s.scale.setScalar(LOW ? 0.45 : 0.8); m.add(s); m.userData.sprite = s;
  }
  // foschia di fondo
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uI: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uT; uniform float uI; varying vec2 vUv; ${noise(LOW ? 2 : 3)}
      void main(){ float n = fbm(vec3(vUv*vec2(3.,2.), uT*.06)); float v = smoothstep(.0,.9,vUv.y)*(1.-smoothstep(.7,1.,vUv.y));
        vec3 c = mix(vec3(.55,.02,.04), vec3(.6,.25,.02), n); gl_FragColor = vec4(c, n*n*v*uI*.35); }`,
  }));
  haze.position.set(0, 0, -16);
  rig.add(haze);

  /* ---------- scintille e braci ---------- */
  function emberSystem(count, spread) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3), sd = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rnd() - 0.5) * spread[0]; pos[i * 3 + 1] = -spread[1] / 2 + rnd() * 1.5; pos[i * 3 + 2] = -4 - rnd() * spread[2];
      sd.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 4));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uI: { value: 0 }, uSize: { value: LOW ? 34 : 26 }, uPR: { value: PR }, uRise: { value: 1 } },
      vertexShader: /* glsl */`
        uniform float uT, uSize, uPR, uRise; attribute vec4 aSeed; varying float vA; varying float vS;
        void main(){
          float life = 3. + aSeed.x*3.;
          float age = mod(uT*(.55 + aSeed.y*.7) + aSeed.z*life, life);
          vec3 p = position;
          p.y += age*(.7 + aSeed.w*1.4)*uRise;
          p.x += sin(age*1.7 + aSeed.x*20.)*.45;
          p.z += cos(age*1.3 + aSeed.y*20.)*.25;
          vA = age/life; vS = aSeed.w;
          vec4 mv = modelViewMatrix*vec4(p,1.);
          gl_PointSize = uSize*uPR*(1. - vA*.5)*(.35 + aSeed.w)*(1./-mv.z);
          gl_Position = projectionMatrix*mv;
        }`,
      fragmentShader: /* glsl */`
        uniform float uI; varying float vA; varying float vS;
        void main(){ float r = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., r); a *= a;
          vec3 c = mix(vec3(1.,.93,.65), vec3(1.,.45,.08), smoothstep(0.,.35,vA)); c = mix(c, vec3(.9,.04,.06), smoothstep(.35,1.,vA));
          float f = smoothstep(0.,.06,vA)*(1. - smoothstep(.65,1.,vA))*(.65 + .35*sin(vS*90. + vA*50.));
          gl_FragColor = vec4(c, a*f*uI); }`,
    });
    const pts = new THREE.Points(g, mat);
    pts.frustumCulled = false;
    return pts;
  }
  const embers = emberSystem(LOW ? 260 : 650, [16, 9, 6]);
  rig.add(embers);

  // raffica di scintille (mondo) per ogni "colpo"
  const BURST = LOW ? 260 : 520;
  const bg = new THREE.BufferGeometry();
  const bpos = new Float32Array(BURST * 3), bdir = new Float32Array(BURST * 4);
  for (let i = 0; i < BURST; i++) {
    const a = rnd() * Math.PI * 2, el = (rnd() - 0.25) * Math.PI * 0.7;
    bdir.set([Math.cos(a) * Math.cos(el), Math.sin(el) + 0.25, Math.sin(a) * Math.cos(el), 2.5 + rnd() * 5.5], i * 4);
  }
  bg.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
  bg.setAttribute('aDir', new THREE.BufferAttribute(bdir, 4));
  const burstMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 9 }, uO: { value: new THREE.Vector3() }, uPR: { value: PR }, uI: { value: 1 } },
    vertexShader: /* glsl */`
      uniform float uT, uPR; uniform vec3 uO; attribute vec4 aDir; varying float vA;
      void main(){ float t = uT; vec3 p = uO + aDir.xyz*aDir.w*t*(1. - t*.35) + vec3(0., -3.2*t*t, 0.);
        vA = clamp(t/1.4, 0., 1.);
        vec4 mv = modelViewMatrix*vec4(p,1.);
        gl_PointSize = 30.*uPR*(1. - vA)*(1./-mv.z);
        gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`
      uniform float uI; varying float vA;
      void main(){ float r = length(gl_PointCoord - .5); float a = smoothstep(.5,0.,r);
        vec3 c = mix(vec3(1.,.95,.7), vec3(1.,.35,.05), vA);
        gl_FragColor = vec4(c, a*(1. - vA)*uI); }`,
  });
  const burst = new THREE.Points(bg, burstMat);
  burst.frustumCulled = false;
  scene.add(burst);
  let burstT = 9;
  function fireBurst(worldPos, power = 1) {
    burstMat.uniforms.uO.value.copy(worldPos);
    burstMat.uniforms.uI.value = power;
    burstT = 0;
  }

  // coriandoli (figli della camera)
  const CONF = LOW ? 120 : 280;
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1, 0.055), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false }), CONF);
  const confData = [];
  const palette = [0xe10916, 0xffdb01, 0xffffff, 0xffdb01, 0xe10916, 0xff8a00].map((c) => new THREE.Color(c));
  for (let i = 0; i < CONF; i++) {
    confData.push({ x: (rnd() - 0.5) * 9, y: rnd() * 8 - 4, z: -4 - rnd() * 5, vy: 0.5 + rnd() * 0.9, sw: rnd() * 6, r: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6), rs: 1 + rnd() * 4 });
    conf.setColorAt(i, palette[i % palette.length]);
  }
  conf.frustumCulled = false;
  rig.add(conf);
  function updateConfetti(dt, t) {
    for (let i = 0; i < CONF; i++) {
      const d = confData[i];
      d.y -= d.vy * dt;
      if (d.y < -4.5) d.y += 9;
      d.r.x += d.rs * dt; d.r.y += d.rs * 0.7 * dt;
      v3.set(d.x + Math.sin(t * 1.2 + d.sw) * 0.35, d.y, d.z);
      q.setFromEuler(d.r); sc.setScalar(1);
      m4.compose(v3, q, sc); conf.setMatrixAt(i, m4);
    }
    conf.instanceMatrix.needsUpdate = true;
  }

  /* ---------- stato guidato dallo scroll ---------- */
  const S = { boot: 0, beams: 0, embers: 0, haze: 0, burger: 0, confetti: 0, focus: 0, camZ: 10, camY: 0, gx: 0, warm: 0, nutSpread: 0, light: 1 };
  const T = { ...S };
  let shake = 0;
  const focusY = [2.8, 1.4, 1.4, 0.3, -0.85, -2.05];

  const camTarget = new THREE.Vector3();
  const wp = new THREE.Vector3();

  function targets() {
    const p = prog;
    Object.assign(T, { beams: 0, embers: 0, haze: 0, burger: 0, confetti: 0, warm: 0, nutSpread: 0, light: 1 });
    const narrow = innerWidth / innerHeight < 0.8;
    T.gx = narrow ? 0 : 1.9;
    switch (current) {
      case 'intro': {
        // il video dell'esplosione resta pulito al 100%: luci, fumo e braci entrano solo dopo, a video finito
        const fx = range(p.intro, 0.76, 0.84) * (1 - range(p.intro, 0.9, 0.98));
        T.beams = S.boot * fx; T.haze = 0.7 * fx; T.embers = 0.5 * fx;
        T.camZ = 10; T.camY = 0;
        break;
      }
      case 'headliner':
        T.beams = 0.32 * range(p.headliner, 0.02, 0.12); T.haze = 0.3; T.embers = 0.16;
        break;
      case 'setlist': {
        const ps = p.setlist;
        const on = range(ps, 0.04, 0.08) * (1 - range(ps, 0.97, 1));
        T.burger = on; T.beams = 0.5 * on; T.haze = 0.35 * on; T.embers = 0.35 * on;
        const tr = trackFromProgress(ps);
        T.focus = Math.max(0, tr);
        const pull = range(ps, 0.86, 0.95);
        const close = narrow ? 13.5 : 7.6;
        T.camZ = lerp(close, narrow ? 21 : 14.5, pull);
        T.camY = lerp(focusY[T.focus], 0.1, pull);
        T.nutSpread = tr === 2 ? 1 : 0;
        T.warm = tr === 5 || tr === 4 ? 1 : 0;
        if (narrow) T.camY -= lerp(2.4, 3.0, pull);
        break;
      }
      case 'backstage':
        T.embers = 1.2 * range(p.backstage, 0.05, 0.25); T.warm = 1;
        break;
      case 'filiera':
        T.embers = 0.35 * (1 - range(p.filiera, 0, 0.35));
        break;
      case 'encore': {
        const pe = p.encore;
        const on = range(pe, 0.02, 0.08) * (1 - range(pe, 0.5, 0.6));
        T.burger = on; T.gx = 0;
        T.beams = 0.95 * range(pe, 0.02, 0.1) * (1 - 0.55 * range(pe, 0.6, 0.72)); T.haze = 0.6; T.embers = 0.6;
        T.confetti = range(pe, 0.44, 0.52) * (1 - 0.5 * range(pe, 0.66, 0.8));
        T.camZ = lerp(narrow ? 20 : 15, narrow ? 12.5 : 9.6, ease.io(range(pe, 0.06, 0.46)));
        T.camY = narrow ? -0.2 : 0.05;
        break;
      }
      default: break;
    }
  }

  // ricomposizione nel finale: ogni strato atterra in sequenza
  const LAND = { bunB: 0.1, endive: 0.15, patty: 0.22, bacon: 0.29, cream: 0.36, bunT: 0.45 };

  function onTrack(i) {
    const k = { 0: 'bunT', 1: 'cream', 2: 'cream', 3: 'bacon', 4: 'patty', 5: 'endive' }[i];
    L[k].bounce = 1;
    L[k].g.getWorldPosition(wp);
    if (S.burger > 0.3) fireBurst(wp, 0.55);
  }

  // le luci (fasci, foschia, braci) sono morbide: senza burger in scena bastano ~0.6× pixel
  const canvas = renderer.domElement;
  let stageOn = true, resFull = null;
  const PR_LIGHTS = Math.max(0.75, PR * 0.6);
  function setRes(full) {
    if (full === resFull) return;
    resFull = full;
    const pr = full ? PR : PR_LIGHTS;
    renderer.setPixelRatio(pr);
    renderer.setSize(innerWidth, innerHeight, false);
    embers.material.uniforms.uPR.value = pr;
    burstMat.uniforms.uPR.value = pr;
  }

  const burgerMats = new Set();
  burger.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.transparent = true; burgerMats.add(m); }); });
  let lastOp = -1;

  let lastT = 0;
  stage.onFrame((t, dt, ptr) => {
    lastT = t;
    targets();
    const k = 1 - Math.exp(-dt * 5);
    for (const key2 in T) {
      if (key2 === 'focus' || key2 === 'boot') continue;
      const kk = key2 === 'camZ' || key2 === 'camY' ? 1 - Math.exp(-dt * 3) : (T[key2] < S[key2] && key2 !== 'beams' ? 1 - Math.exp(-dt * 11) : k);
      S[key2] += (T[key2] - S[key2]) * kk;
    }
    S.focus += (T.focus - S.focus) * (1 - Math.exp(-dt * 4));

    const beat = (t * BPM) / 60;
    const pulse = reducedMotion ? 0 : Math.exp(-(beat % 1) * 5);

    /* burger */
    burger.visible = S.burger > 0.004;
    if (burger.visible) {
      const enc = current === 'encore';
      let eSum = 0;
      ORDER.forEach((name, idx) => {
        const l = L[name];
        let e = 1;
        if (enc) {
          const land = LAND[name];
          e = 1 - ease.in(range(prog.encore, land - 0.07, land));
          if (l.prevE > 0.02 && e <= 0.02 && !reducedMotion) {
            l.bounce = 1; shake = Math.max(shake, idx === 5 ? 0.22 : 0.1);
            l.g.getWorldPosition(wp); fireBurst(wp, idx === 5 ? 1.4 : 0.8);
            flash(idx === 5 ? 0.8 : 0.35);
          }
        }
        l.prevE = e; l.e = e; eSum += e;
      });
      const eAvg = eSum / ORDER.length;
      burger.position.x = S.gx;
      burger.position.y = lerp(-1.35, 0, Math.min(1, eAvg * 1.4));
      ORDER.forEach((name, idx) => {
        const l = L[name];
        const w = current === 'setlist' ? Math.max(0, 1 - Math.abs(S.focus - l.track)) * (name === 'bunB' ? 0.6 : 1) : 0;
        l.bounce *= Math.exp(-dt * 4);
        l.g.position.y = lerp(l.yA, l.yE, l.e) + l.bounce * 0.12 * (current === 'encore' ? -1 : 1);
        const s = 1 + w * (0.05 + 0.05 * pulse) + l.bounce * 0.06;
        l.g.scale.set(s, s * (1 - l.bounce * 0.12 * (current === 'encore' ? 1 : 0)), s);
        l.g.rotation.y = l.rot * l.e + t * l.spin * l.e + w * Math.sin(t * 1.4) * 0.25;
        l.g.rotation.x = l.e * 0.1 * Math.sin(t * 0.5 + idx * 1.7) + w * 0.18;
        l.g.rotation.z = l.e * 0.06 * Math.cos(t * 0.4 + idx);
      });
      updateNuts(S.nutSpread * (1 + pulse * 0.15), t);
      // luce che segue la traccia attiva
      const fl = L[{ 0: 'bunT', 1: 'cream', 2: 'cream', 3: 'bacon', 4: 'patty', 5: 'endive' }[Math.round(S.focus)]];
      fl.g.getWorldPosition(followTarget.position);
      follow.position.set(followTarget.position.x - 2.5, followTarget.position.y + 6, 5);
      follow.intensity = (current === 'setlist' ? 80 : 0) * S.burger * (0.75 + 0.25 * pulse);
    } else follow.intensity = 0;
    const lb = S.burger;
    LIGHT_BASE.forEach(([lgt, base]) => { lgt.intensity = base * lb; });
    rimL.intensity = 110 * lb * (0.8 + 0.4 * pulse);
    rimL.color.setRGB(1, 0.08 + S.warm * 0.3, 0.14 - S.warm * 0.1);
    leafMat.emissiveIntensity = 0.5 * lb;
    photoMats.forEach((m) => { m.color.setScalar(m.userData.glow * lb); });
    // senza blend "screen" sul canvas il burger che si spegne deve anche sparire (non diventare una sagoma nera)
    const op = Math.min(1, lb * 1.15);
    if (Math.abs(op - lastOp) > 0.002) { lastOp = op; burgerMats.forEach((m) => { m.opacity = op; }); } baconMat.emissiveIntensity = 0.2 * lb; nutMat.emissiveIntensity = 0.4 * lb;
    fill.position.x = Math.sin(t * 0.6) * 5; fill.position.y = Math.cos(t * 0.45) * 2;

    /* fasci */
    const bootFan = ease.out(S.boot);
    beams.forEach((b, i) => {
      const u = b.material.uniforms;
      u.uI.value = S.beams * (0.75 + 0.25 * Math.sin(t * 2.1 + b.userData.phase)) * (0.85 + 0.3 * pulse);
      u.uT.value = t;
      const sweep = reducedMotion ? 0 : Math.sin(t * 0.55 + b.userData.phase) * 0.32;
      b.rotation.z = (b.userData.base * 6 * bootFan) + sweep * bootFan;
      b.rotation.x = 0.18 + Math.cos(t * 0.4 + i) * 0.06;
      b.visible = S.beams > 0.003;
      b.userData.sprite.material.opacity = Math.min(0.7, S.beams * 0.8);
    });
    haze.material.uniforms.uT.value = t;
    haze.material.uniforms.uI.value = S.haze;
    haze.visible = S.haze > 0.003;

    /* braci e scintille */
    embers.material.uniforms.uT.value = t;
    embers.material.uniforms.uI.value = S.embers;
    embers.visible = S.embers > 0.003;
    burstT += dt;
    burstMat.uniforms.uT.value = burstT;
    burst.visible = burstT < 1.4;

    /* coriandoli */
    conf.visible = S.confetti > 0.003;
    if (conf.visible) { conf.material.opacity = S.confetti; updateConfetti(dt, t); }

    /* fluidità: scena vuota → canvas nascosto e render spento; solo luci → risoluzione ridotta */
    const anyOn = burger.visible || S.beams > 0.003 || haze.visible || embers.visible || burst.visible || conf.visible;
    if (anyOn !== stageOn) { stageOn = anyOn; stage.setActive(anyOn); canvas.style.visibility = anyOn ? '' : 'hidden'; }
    if (anyOn) setRes(burger.visible || conf.visible);

    /* camera */
    shake *= Math.exp(-dt * 7);
    const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
    camera.position.set(ptr.sx * 0.45 + sx, S.camY + ptr.sy * 0.3 + sy, S.camZ);
    camTarget.set(S.gx * 0.35 + ptr.sx * 0.1, S.camY + (current === 'setlist' && innerWidth / innerHeight < 0.8 ? 0 : 0), 0);
    camera.lookAt(camTarget);
  });

  function fitCamera(w, h) {
    camera.fov = w / h < 0.8 ? 44 : 32;
    camera.updateProjectionMatrix();
  }
  fitCamera(innerWidth, innerHeight);
  stage.onResize(fitCamera);

  return {
    S,
    onTrack,
    intro() { gsap.to(S, { boot: 1, duration: 2.2, ease: 'power3.out' }); S.beams = 0; },
    burstAt(x, y, z, p) { fireBurst(new THREE.Vector3(x, y, z), p); },
  };
}

/* =========================================================================
   LOOP DOM (equalizzatore, karaoke, video, setlist, nav)
   ========================================================================= */
gsap.ticker.add((time, deltaMS) => {
  const dt = Math.min(deltaMS / 1000, 0.05);
  const beat = (time * BPM) / 60;
  const pulse = reducedMotion ? 0.3 : Math.exp(-(beat % 1) * 4);

  // fluidità: seek solo sul video della sezione attiva (gli altri restano fermi e non decodificano)
  if (current === 'intro') vHero.to(range(prog.intro, 0.04, 0.76));
  else if (current === 'headliner') vExplode.to(range(prog.headliner, 0, 0.6));
  else if (current === 'backstage') vFire.to(prog.backstage);
  else if (current === 'encore') vEncore.to(range(prog.encore, 0.5, 1));

  if (current === 'setlist') {
    setTrack(trackFromProgress(prog.setlist));
    eqBars.forEach((b, i) => {
      const h = 0.15 + 0.85 * pulse * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.9 + time * 2.3)));
      b.style.transform = `scaleY(${h.toFixed(3)})`;
    });
  }
  if (current === 'backstage') {
    const lit = Math.round(range(prog.backstage, 0.2, 0.62) * kws.length);
    kws.forEach((w, i) => w.classList.toggle('is-lit', i < lit));
  }
  marquee(dt);
  updateTicks();
});

// stato leggibile dai test automatici
window.__rb = { prog, get current() { return current; }, get S() { return stageApi && stageApi.S; } };

/* =========================================================================
   AVVIO
   ========================================================================= */
if (webglAvailable()) {
  try { stageApi = buildStage(); } catch (err) { console.warn('WebGL non disponibile', err); noWebGLFallback(); }
} else noWebGLFallback();

// i video sotto la piega iniziano a caricarsi dopo l'hero
const warm = (v) => { v.preload = 'auto'; v.load(); };
ScrollTrigger.create({ trigger: '#setlist', start: 'top bottom', once: true, onEnter: () => warm($('.back__video')) });
ScrollTrigger.create({ trigger: '#tour', start: 'top bottom', once: true, onEnter: () => warm($('.encore__video')) });

boot([mediaReady(heroVideo)], {
  onReady: () => {
    if (stageApi) stageApi.intro();
    if (reducedMotion) return;
    flash(0.9);
    gsap.from('.intro__logo', { scale: 1.35, autoAlpha: 0, duration: 1.4, ease: 'expo.out', delay: 0.15 });
    gsap.from('.intro__kicker', { y: 24, autoAlpha: 0, duration: 1, ease: 'power3.out', delay: 0.45 });
    gsap.from('.intro__tag', { y: 24, autoAlpha: 0, rotate: -6, duration: 1, ease: 'back.out(2)', delay: 0.6 });
    gsap.from('.nav', { yPercent: -100, autoAlpha: 0, duration: 1, ease: 'power3.out', delay: 0.5 });
    // strobo d'apertura sul video (le luci "provano")
    gsap.timeline({ delay: 0.25 })
      .to('.intro__dim', { opacity: 0.5, duration: 0.06 })
      .to('.intro__dim', { opacity: 0.95, duration: 0.18 })
      .to('.intro__dim', { opacity: 0.68, duration: 0.05 }, '+=0.1')
      .to('.intro__dim', { opacity: 0.4, duration: 0.5 }); // velo leggero solo sul fotogramma fermo, sotto al logo
  },
});
