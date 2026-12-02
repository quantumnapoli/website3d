// BRUTAL — Controlled Chaos
// Regia: 1) hero pinnata, il video segue lo scroll (esplosione → piastra → impatto) con scosse sui due eventi;
// 2) Anatomia: burger 3D esploso (Three.js) che lo scroll separa e ricompone con violenza, cheddar in shader;
// 3) menu con marquee opposti, titolo a lettere mescolate e lista con immagine che segue il puntatore;
// 4) piastra con parallax a tre piani e nastri di avvertimento; 5) finale con maschera circolare e CTA.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable,
  smoothScroll, createStage, noWebGLFallback,
} from './_shared/engine/core.js';
import { preload, soundtrack, soundButton, enterGate, exitLoader, upgradeVideo } from './_shared/engine/experience.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const finePointer = window.matchMedia('(pointer: fine)').matches && !isMobile;
const RM = reducedMotion;
if (RM) document.documentElement.classList.add('rm');

ScrollTrigger.config({ ignoreMobileResize: true });

/* ======================================================================
   0. grana, cursore, smooth scroll
   ====================================================================== */
(function grain() {
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const g = c.getContext('2d'); const img = g.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = Math.random() < 0.5 ? 255 : 0;
  }
  g.putImageData(img, 0, 0);
  $('.grain').style.backgroundImage = `url(${c.toDataURL('image/png')})`;
})();

function cursor() {
  if (!finePointer) return;
  document.body.classList.add('has-cur');
  const cur = document.createElement('div');
  cur.className = 'cur';
  cur.innerHTML = '<span class="cur__sq"></span><span class="cur__lbl"></span>';
  document.body.appendChild(cur);
  const lbl = $('.cur__lbl', cur);
  const xTo = gsap.quickTo(cur, 'x', { duration: 0.25, ease: 'power3' });
  const yTo = gsap.quickTo(cur, 'y', { duration: 0.25, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
  $$('a, button').forEach((el) => {
    el.addEventListener('mouseenter', () => cur.classList.add('is-hover'));
    el.addEventListener('mouseleave', () => cur.classList.remove('is-hover'));
  });
  $$('[data-cursor]').forEach((el) => {
    el.addEventListener('mouseenter', () => { lbl.textContent = el.dataset.cursor; cur.classList.add('has-label'); });
    el.addEventListener('mouseleave', () => cur.classList.remove('has-label'));
  });
}
cursor();

const lenis = smoothScroll();

/* lettere mescolate (046) per nomi e voci di nav */
const GLYPHS = 'BRUTAL#%&*!?/+X0123456789';
function scramble(el, dur = 0.55) {
  const txt = el.dataset.txt || (el.dataset.txt = el.textContent);
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', txt);
  if (RM) return;
  if (el._sc) el._sc.kill();
  const o = { p: 0 };
  el._sc = gsap.to(o, {
    p: 1, duration: dur, ease: 'none',
    onUpdate() {
      const n = Math.floor(o.p * txt.length);
      let s = '';
      for (let i = 0; i < txt.length; i++) {
        const ch = txt[i];
        s += (i < n || ' []'.includes(ch)) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = s;
    },
    onComplete() { el.textContent = txt; },
  });
}

/* scossa: piccoli salti secchi, poi torna a zero */
function shake(targets, amt = 14, n = 7) {
  if (RM) return;
  const tl = gsap.timeline();
  for (let i = 0; i < n; i++) {
    const k = amt * (1 - i / n);
    tl.to(targets, { x: gsap.utils.random(-k, k), y: gsap.utils.random(-k, k), rotation: gsap.utils.random(-k, k) * 0.04, duration: 0.04, ease: 'none' });
  }
  tl.to(targets, { x: 0, y: 0, rotation: 0, duration: 0.12, ease: 'power2.out' });
  return tl;
}
const flashEl = $('.flash');
function flash(color = '#E4FF1A', peak = 0.85) {
  if (RM) return;
  flashEl.style.background = color;
  gsap.fromTo(flashEl, { opacity: peak }, { opacity: 0, duration: 0.45, ease: 'power2.out', overwrite: true });
}

/* ======================================================================
   1. HERO — video scroll-driven
   ====================================================================== */
const video = $('.hero__video');
const portrait = window.innerWidth / window.innerHeight < 1;
let videoDur = 12.24;
// Esperienza v2: il video leggero (all-intra) si precarica per intero nel loader e si monta come blob,
// dopo l'ingresso arriva la versione HD (1080p / 1080×1440) che lo sostituisce senza salti.
const HERO_SRC = portrait ? 'media/hero-mobile.mp4' : 'media/hero.mp4';
const HERO_HD = portrait ? 'media/hd/hero-mobile.mp4' : 'media/hd/hero.mp4';
const HERO_POSTER = portrait ? 'media/hd/hero-mobile-poster.jpg' : 'media/hd/hero-poster.jpg';
const track = soundtrack('media/music.mp3', { volume: 0.45 });
if (!RM) {
  video.addEventListener('loadedmetadata', () => {
    videoDur = video.duration || videoDur;
    // iOS: un play/pause "sblocca" la decodifica dei fotogrammi per lo scrub
    const p = video.play(); if (p && p.then) p.then(() => video.pause()).catch(() => {});
  }, { once: true });
  video.addEventListener('hd-ready', () => { videoDur = video.duration || videoDur; });
}

// lettere dei titoli giganti
$$('.giant').forEach((el) => {
  const t = el.textContent;
  el.textContent = '';
  [...t].forEach((ch) => {
    const s = document.createElement('span');
    s.className = 'gch';
    s.textContent = ch === ' ' ? ' ' : ch;
    el.appendChild(s);
  });
});
const giants = (ph) => $$(`.giant[data-phase="${ph}"] .gch`);
const phases = $$('.phase');
const hudTime = $('.hud__time'), hudBar = $('.hud__bar i'), hudLbl = $('.hud__lbl');
const HUD = ['SOSPESO', 'ESPLOSIONE', 'PIASTRA', 'IMPATTO'];

const EXPLODE_P = 1.85 / 12.24 * 0.92; // il video occupa il 92% del pin: esplosione a ~1,85 s
const SNAP_P = 9.05 / 12.24 * 0.92;    // ricomposizione violenta a ~9,05 s
let heroActive = false, heroP = 0, vRaw = 0, vSm = 0, lastHeroP = 0;

function buildHero() {
  if (RM) return;
  gsap.set(phases, { autoAlpha: 0 });
  [1, 2, 3].forEach((ph) => gsap.set(giants(ph), { yPercent: 110, opacity: 0 }));

  const tl = gsap.timeline({
    defaults: { ease: 'power3.inOut' },
    scrollTrigger: {
      trigger: '#hero', start: 'top top', end: '+=450%', pin: true, scrub: 0.5,
      onToggle: (self) => { heroActive = self.isActive; },
      onUpdate: (self) => { heroP = self.progress; },
    },
  });
  tl.set({}, {}, 1); // la timeline dura 1: posizioni = progresso del pin

  // fase 0 → le lettere esplodono insieme al burger
  tl.to('.hero__hint', { autoAlpha: 0, duration: 0.03 }, 0.01);
  tl.to(phases[0], { autoAlpha: 0, x: -40, duration: 0.03 }, 0.1);
  giants(0).forEach((c) => {
    tl.to(c, {
      x: gsap.utils.random(-0.45, 0.45) * window.innerWidth, y: gsap.utils.random(-0.5, 0.4) * window.innerHeight,
      rotation: gsap.utils.random(-120, 120), scale: gsap.utils.random(0.4, 1.8), opacity: 0,
      duration: 0.06, ease: 'power2.out',
    }, EXPLODE_P - 0.005 + Math.random() * 0.012);
  });
  // fase 1
  tl.to(giants(1), { yPercent: 0, opacity: 1, duration: 0.05, stagger: 0.006, ease: 'expo.out' }, 0.19);
  tl.fromTo(phases[1], { autoAlpha: 0, x: -40 }, { autoAlpha: 1, x: 0, duration: 0.04 }, 0.2);
  tl.to(giants(1), { yPercent: -110, opacity: 0, duration: 0.04, stagger: 0.004 }, 0.38);
  tl.to(phases[1], { autoAlpha: 0, x: -40, duration: 0.03 }, 0.39);
  // fase 2
  tl.to(giants(2), { yPercent: 0, opacity: 1, duration: 0.05, stagger: 0.006, ease: 'expo.out' }, 0.44);
  tl.fromTo(phases[2], { autoAlpha: 0, x: -40 }, { autoAlpha: 1, x: 0, duration: 0.04 }, 0.45);
  tl.to(giants(2), { yPercent: 60, scaleY: 0.2, opacity: 0, duration: 0.03, stagger: 0.003, ease: 'power4.in' }, SNAP_P - 0.035);
  tl.to(phases[2], { autoAlpha: 0, x: -40, duration: 0.02 }, SNAP_P - 0.03);
  // fase 3: BRUTAL. sbatte contro lo schermo
  tl.fromTo(giants(3), { yPercent: 0, scale: 3.2, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.035, stagger: 0.004, ease: 'power4.in' }, SNAP_P + 0.002);
  tl.fromTo(phases[3], { autoAlpha: 0, x: -40 }, { autoAlpha: 1, x: 0, duration: 0.04 }, 0.79);
  // uscita: tre tagli diagonali chiudono l'inquadratura
  const sl = $$('.slashes i');
  gsap.set(sl, { rotation: -11, xPercent: (i) => (i === 1 ? 110 : -110), visibility: 'visible' });
  tl.to(sl, { xPercent: 0, duration: 0.06, stagger: 0.012, ease: 'power4.out' }, 0.925);
}

// scrub: un seek per frame al massimo, mai durante un seek, solo con la hero attiva
gsap.ticker.add(() => {
  if (RM) return;
  vRaw = clamp(heroP / 0.92) * (videoDur - 0.06);
  vSm += (vRaw - vSm) * 0.3;
  if (Math.abs(vRaw - vSm) < 0.002) vSm = vRaw;
  if (heroActive && !video.seeking && video.readyState >= 2 && Math.abs(video.currentTime - vSm) > 1 / 48) {
    video.currentTime = vSm;
  }
  // HUD
  const sec = Math.floor(vSm);
  hudTime.textContent = `00:${String(sec).padStart(2, '0')}`;
  hudBar.style.transform = `scaleX(${clamp(heroP / 0.92).toFixed(3)})`;
  const ph = heroP < 0.17 ? 0 : heroP < 0.42 ? 1 : heroP < 0.75 ? 2 : 3;
  if (hudLbl.textContent !== HUD[ph]) hudLbl.textContent = HUD[ph];
  // scosse sugli eventi del video, in entrambe le direzioni
  if (heroActive) {
    const crossed = (x) => (lastHeroP < x && heroP >= x) || (lastHeroP > x && heroP <= x);
    if (crossed(EXPLODE_P)) { shake(['.hero__media', '.hero__type'], 22, 9); flash('#FF2A00', 0.55); }
    if (crossed(SNAP_P)) { shake(['.hero__media', '.hero__type'], 30, 10); flash('#E4FF1A', 0.7); }
  }
  lastHeroP = heroP;
});

/* skew legato alla velocità dello scroll */
(function velocitySkew() {
  if (RM) return;
  const els = $$('.skew');
  const setters = els.map((el) => gsap.quickSetter(el, 'skewY', 'deg'));
  let target = 0, cur = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => { target = clamp(self.getVelocity() / -260, -9, 9); },
  });
  gsap.ticker.add(() => {
    cur += (target - cur) * 0.14;
    target *= 0.9;
    if (Math.abs(cur) < 0.01 && Math.abs(target) < 0.01) { if (cur !== 0) { cur = 0; setters.forEach((s) => s(0)); } return; }
    setters.forEach((s) => s(cur));
  });
})();

/* ======================================================================
   2. ANATOMIA — burger 3D esploso
   ====================================================================== */
let anatOn = false;
let anatToggle = () => {};
const anat = { p: 0, ps: 0, hot: -1, hold: 0, holding: false, kick: 0, burst: 0, shakeAmt: 0, rotY: 0, rotV: 0 };
let texturesReady = Promise.resolve();
const hasGL = webglAvailable();

let maxAniso = 4; // aggiornato con il massimo della GPU appena esiste il renderer
function canvasTex(w, h, draw, { srgb = true, repeat = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = maxAniso;
  return t;
}
let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function blobs(g, w, h, n, cols, r0, r1, a = 1) {
  g.globalAlpha = a;
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[(rnd() * cols.length) | 0];
    g.beginPath(); g.ellipse(rnd() * w, rnd() * h, r0 + rnd() * (r1 - r0), (r0 + rnd() * (r1 - r0)) * 0.7, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
}

const CHEESE_VS = /* glsl */`
uniform float uTime, uWave, uMelt, uSeed;
varying vec3 vW; varying float vEdge; varying float vR;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec3 p = position;
  float r = length(p.xz);
  float ang = atan(p.z, p.x);
  // onda radiale che corre sulla fetta
  float wave = sin(r * 5.2 - uTime * 4.2 + uSeed) * 0.11 * uWave * smoothstep(0.0, 0.7, r)
             + (n2(p.xz * 1.6 + uTime * 0.35 + uSeed) - 0.5) * 0.16 * uWave;
  // oltre il bordo della polpetta il cheddar cede e cola, con gocce più lunghe in alcuni punti
  float edge = max(r - 1.4, 0.0);
  float drip = pow(0.5 + 0.5 * sin(ang * 7.0 + uSeed * 3.1), 5.0) * (0.6 + n2(vec2(ang * 3.0, uSeed)) );
  float droop = edge * edge * (0.9 + uMelt * 1.5) + edge * (0.12 + uMelt * 0.75) * drip;
  p.y += wave - droop;
  p.xz *= 1.0 - min(edge * 0.3 * (0.5 + uMelt), 0.12);
  vEdge = edge; vR = r;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const CHEESE_FS = /* glsl */`
uniform float uTime, uAcid, uRed, uHot;
uniform vec3 uCam;
varying vec3 vW; varying float vEdge; varying float vR;
void main(){
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
  vec3 V = normalize(uCam - vW);
  if (dot(N, V) < 0.0) N = -N;
  vec3 base = mix(vec3(1.0, 0.72, 0.12), vec3(0.93, 0.42, 0.02), clamp(vEdge * 1.6 + (1.0 - abs(N.y)) * 0.6, 0.0, 1.0));
  vec3 L = normalize(vec3(0.3, 1.0, 0.45));
  float dif = 0.3 + 0.7 * max(dot(N, L), 0.0);
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 70.0) * 1.1 + pow(max(dot(N, H), 0.0), 12.0) * 0.18;
  float rimA = pow(max(dot(N, normalize(vec3(-1.0, 0.25, 0.2))), 0.0), 3.0) * uAcid;
  float rimR = pow(max(dot(N, normalize(vec3(1.0, 0.1, 0.2))), 0.0), 3.0) * uRed;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 col = base * dif + vec3(1.0, 0.96, 0.8) * spec + vec3(0.89, 1.0, 0.1) * rimA * 0.5 + vec3(1.0, 0.16, 0.0) * rimR * 0.55;
  col += base * fres * 0.35;
  col = mix(col, vec3(0.89, 1.0, 0.1), uHot * 0.25);
  gl_FragColor = vec4(col, 1.0);
}`;

const SPARK_VS = /* glsl */`
uniform float uTime, uSize, uPR;
attribute float aSeed;
varying float vA; varying float vS;
void main(){
  vec3 p = position;
  float life = fract(aSeed * 7.13 + uTime * (0.12 + aSeed * 0.16));
  p.y = mix(-3.0, 4.5, life);
  p.x += sin(uTime * 1.3 + aSeed * 40.0) * 0.35 * life;
  p.z += cos(uTime * 1.1 + aSeed * 30.0) * 0.35 * life;
  vA = sin(life * 3.14159) ; vS = aSeed;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uSize * uPR * (0.5 + aSeed) * (8.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const SPARK_FS = /* glsl */`
uniform float uAmt;
varying float vA; varying float vS;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float a = smoothstep(0.5, 0.0, d) * vA * uAmt;
  vec3 col = mix(vec3(1.0, 0.35, 0.05), vec3(0.89, 1.0, 0.1), step(0.82, vS));
  gl_FragColor = vec4(col * a * 1.6, a);
}`;

function buildAnatomy() {
  const canvas = $('#gl');
  if (!hasGL) { noWebGLFallback(); return; }
  canvas.style.visibility = 'hidden';

  const stage = createStage({ canvas, fov: 30, cameraPosition: [0, 0.8, 10.5], toneMapping: THREE.NoToneMapping, exposure: 1 });
  const { scene, camera, renderer } = stage;
  maxAniso = renderer.capabilities.getMaxAnisotropy();
  const PR = renderer.getPixelRatio();
  const LOW = isMobile;
  stage.setActive(false);

  /* ---------- texture ---------- */
  const loader = new THREE.TextureLoader();
  const pending = [];
  function photo(file) {
    pending.push(new Promise((res) => {
      loader.load(`media/tex/${file}.webp`, (img) => {
        img.colorSpace = THREE.SRGBColorSpace;
        img.wrapS = THREE.MirroredRepeatWrapping; img.wrapT = THREE.ClampToEdgeWrapping;
        img.repeat.set(2, 1);
        img.anisotropy = renderer.capabilities.getMaxAnisotropy();
        mats[file].map = img; mats[file].emissiveMap = img; mats[file].needsUpdate = true;
        res();
      }, undefined, () => res());
    }));
  }
  const mats = {};
  const photoMat = (file, { rough = 0.55, glow = 0.55 } = {}) => {
    mats[file] = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, metalness: 0, emissive: 0xffffff, emissiveIntensity: glow });
    photo(file);
    return mats[file];
  };
  const crustTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#3b1c0d'; g.fillRect(0, 0, w, h);
    blobs(g, w, h, 900, ['#5c2d14', '#24100a', '#7a4120', '#160a05', '#8e5326'], 4, 22, 0.55);
    blobs(g, w, h, 2500, ['#a0632e', '#1a0b04'], 1, 3, 0.7);
  });
  const crumbTex = canvasTex(512, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#f2d39b'); gr.addColorStop(0.8, '#e4b878'); gr.addColorStop(0.95, '#b0662a'); gr.addColorStop(1, '#7a3c14');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    blobs(g, w, h, 1400, ['#cf9e5e', '#f7e2b8', '#b98446'], 1, 5, 0.55);
  });
  const domeTex = canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0, '#f2c27e'); gr.addColorStop(0.1, '#d98a3c'); gr.addColorStop(0.3, '#b5591d'); gr.addColorStop(0.7, '#8e3a10'); gr.addColorStop(1, '#6e2a0a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    blobs(g, w, h, 700, ['#a24a17', '#7a2e0c', '#c8732c', '#5e220a'], 4, 26, 0.3);
    blobs(g, w, h, 2200, ['#d7944c', '#4a1a06'], 1, 3, 0.35);
  }, { repeat: true });
  const sauceTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e0571f'; g.fillRect(0, 0, w, h);
    blobs(g, w, h, 300, ['#f07a33', '#c4400f', '#f59a55'], 8, 40, 0.5);
    blobs(g, w, h, 900, ['#5a1c08'], 1, 2, 0.6);
  });
  const pickleTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5f7a1e'; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
    g.fillStyle = '#9fb84a'; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.fill();
    g.fillStyle = '#c7d27a';
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.beginPath(); g.ellipse(128 + Math.cos(a) * 50, 128 + Math.sin(a) * 50, 12, 7, a, 0, 7); g.fill(); }
  });

  /* ---------- geometrie ---------- */
  const R = 1.5;
  const lathe = (pts, seg = 96) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0001), y)), seg);
  const disc = (r, mat, y, down = false) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 72).rotateX(down ? Math.PI / 2 : -Math.PI / 2), mat);
    m.position.y = y; return m;
  };
  function pattyGeo(h, off) {
    const g = new THREE.CylinderGeometry(R * 1.02, R * 1.04, h, LOW ? 72 : 120, 3, false);
    g.translate(0, h / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
      if (r < 1.0) continue;
      const a = Math.atan2(z, x);
      // bordo a pizzo: irregolare, con frastagliature ad alta frequenza
      const k = 1 + 0.05 * Math.sin(a * 5 + off) + 0.035 * Math.sin(a * 13 + off * 2) + 0.025 * Math.sin(a * 31 + off * 3);
      p.setX(i, x * k); p.setZ(i, z * k);
      p.setY(i, p.getY(i) + 0.03 * Math.sin(a * 9 + off));
    }
    g.computeVertexNormals();
    return g;
  }

  const burger = new THREE.Group();
  scene.add(burger);
  const crust = new THREE.MeshStandardMaterial({ map: crustTex, roughness: 0.65, emissive: 0xffffff, emissiveMap: crustTex, emissiveIntensity: 0.35 });
  const crumb = new THREE.MeshStandardMaterial({ map: crumbTex, roughness: 0.85, emissive: 0xffffff, emissiveMap: crumbTex, emissiveIntensity: 0.3 });

  const L = [];
  // yA = base composta, yE = base esplosa (coordinate del gruppo burger)
  function layer(idx, yA, yE, build) {
    const g = new THREE.Group();
    build(g);
    burger.add(g);
    L[idx] = { g, yA: yA - 1.375, yE, h: 0 };
    return L[idx];
  }
  const cheeseMats = [];
  function cheese(seedV) {
    const seg = LOW ? 56 : 96;
    const geo = new THREE.PlaneGeometry(2.55, 2.55, seg, seg).rotateX(-Math.PI / 2).rotateY(Math.PI / 4 + seedV);
    const m = new THREE.ShaderMaterial({
      vertexShader: CHEESE_VS, fragmentShader: CHEESE_FS, side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uWave: { value: 0.3 }, uMelt: { value: 0.4 }, uSeed: { value: seedV * 10 }, uAcid: { value: 1 }, uRed: { value: 1 }, uHot: { value: 0 }, uCam: { value: new THREE.Vector3() } },
    });
    cheeseMats.push(m);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.y = 0.02;
    return mesh;
  }

  // 0 brioche sopra
  const domePts = [[1.5, 0], [1.6, 0.09], [1.63, 0.26], [1.55, 0.56], [1.33, 0.86], [0.98, 1.06], [0.55, 1.17], [0.0, 1.2]];
  const domeMat = new THREE.MeshStandardMaterial({ map: domeTex, roughness: 0.32, metalness: 0.05, emissive: 0x4a1a06, emissiveIntensity: 0.55 });
  layer(0, 1.56, 2.0, (g) => {
    g.add(new THREE.Mesh(lathe(domePts), domeMat));
    g.add(disc(1.5, crumb, 0.001, true));
  });
  // 1 salsa, cetrioli, cipolla
  const props = [];
  layer(1, 1.3, 1.15, (g) => {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.56, 0.27, LOW ? 72 : 120, 1, true).translate(0, 0.135, 0), photoMat('fill', { glow: 0.6 }));
    g.add(band);
    const sauce = disc(1.56, new THREE.MeshStandardMaterial({ map: sauceTex, roughness: 0.35, emissive: 0xffffff, emissiveMap: sauceTex, emissiveIntensity: 0.4 }), 0.27);
    g.add(sauce);
    const pickleMat = new THREE.MeshStandardMaterial({ map: pickleTex, roughness: 0.3, emissive: 0xffffff, emissiveMap: pickleTex, emissiveIntensity: 0.35 });
    const pickleSide = new THREE.MeshStandardMaterial({ color: 0x4f6a17, roughness: 0.4 });
    const onionMat = new THREE.MeshStandardMaterial({ color: 0xf3efe2, roughness: 0.25, emissive: 0x6b665c, transparent: true, opacity: 0.92 });
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.4;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 32), [pickleSide, pickleMat, pickleMat]);
      const r = 0.75 + (i % 2) * 0.25;
      m.position.set(Math.cos(a) * r, 0.31, Math.sin(a) * r);
      m.rotation.set(rnd() * 0.2, 0, rnd() * 0.2);
      g.add(m); props.push({ m, base: m.position.clone(), a, lift: 0.6 + rnd() * 1.4, spin: (rnd() - 0.5) * 6 });
    }
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2;
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.32 + rnd() * 0.1, 0.05, 10, 40).rotateX(Math.PI / 2), onionMat);
      const r = 0.55 + rnd() * 0.5;
      m.position.set(Math.cos(a) * r, 0.36, Math.sin(a) * r);
      g.add(m); props.push({ m, base: m.position.clone(), a: a + 0.3, lift: 1 + rnd() * 1.6, spin: (rnd() - 0.5) * 8 });
    }
  });
  // 2 cheddar
  layer(2, 1.27, 0.45, (g) => g.add(cheese(0.0)));
  // 3 smash 01
  layer(3, 0.92, -0.35, (g) => g.add(new THREE.Mesh(pattyGeo(0.34, 1.3), [photoMat('patty-a', { glow: 0.62, rough: 0.5 }), crust, crust])));
  // 4 cheddar
  layer(4, 0.9, -1.05, (g) => g.add(cheese(0.35)));
  // 5 smash 02
  layer(5, 0.55, -1.85, (g) => g.add(new THREE.Mesh(pattyGeo(0.34, 4.1), [photoMat('patty-b', { glow: 0.62, rough: 0.5 }), crust, crust])));
  // 6 brioche base
  layer(6, 0.0, -3.1, (g) => {
    g.add(new THREE.Mesh(lathe([[1.42, 0], [1.56, 0.07], [1.6, 0.26], [1.56, 0.47], [1.49, 0.55]]), photoMat('bun-bot', { glow: 0.6 })));
    g.add(disc(1.5, crumb, 0.55));
    g.add(disc(1.43, new THREE.MeshStandardMaterial({ color: 0x8a4a1c, roughness: 0.8 }), 0.0, true));
  });
  texturesReady = Promise.all(pending);
  const LAYER_H = [1.2, 0.3, 0.02, 0.34, 0.02, 0.34, 0.55];
  const DX = [0.12, -0.3, 0.22, -0.12, 0.28, -0.18, 0.1];
  const TX = [0.32, -0.22, 0.18, -0.28, 0.24, -0.2, 0.26];
  const TZ = [-0.18, 0.26, -0.2, 0.14, -0.25, 0.2, -0.12];
  const SY = [0.7, -0.5, 0.4, -0.8, 0.5, -0.6, 0.45];

  /* sesamo (sulla cupola, poi in volo) e gocce di cheddar: istanze */
  const NS = LOW ? 80 : 240, ND = LOW ? 10 : 30;
  const seedMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf6e6c2, roughness: 0.45, emissive: 0x6d5f45 }), NS);
  const dropMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffc21a, roughness: 0.12, emissive: 0xb87400, emissiveIntensity: 0.5 }), ND);
  burger.add(seedMesh, dropMesh);
  const domeAt = (v) => { // punto sul profilo della cupola a v ∈ [0,1]
    const f = v * (domePts.length - 1), i = Math.min(Math.floor(f), domePts.length - 2), t = f - i;
    return [lerp(domePts[i][0], domePts[i + 1][0], t), lerp(domePts[i][1], domePts[i + 1][1], t)];
  };
  const seeds = [];
  for (let i = 0; i < NS; i++) {
    const v = 0.22 + rnd() * 0.74, a = rnd() * Math.PI * 2;
    const [r, y] = domeAt(v);
    const local = new THREE.Vector3(Math.cos(a) * (r + 0.015), y + 0.012, Math.sin(a) * (r + 0.015));
    const nrm = new THREE.Vector3(Math.cos(a) * r, (y + 0.3) * 1.4, Math.sin(a) * r).normalize();
    const dir = new THREE.Vector3(rnd() - 0.5, rnd() * 0.9 - 0.25, rnd() - 0.5).normalize();
    seeds.push({ local, nrm, spin: rnd() * 6.28, dir, dist: 2.6 + rnd() * 3.4, sp: 0.2 + rnd() * 0.5, ph: rnd() * 6.28 });
  }
  const drops = [];
  for (let i = 0; i < ND; i++) {
    const a = rnd() * Math.PI * 2;
    drops.push({ a, r: 1.6 + rnd() * 2.8, y: (rnd() - 0.5) * 3.6, s: 0.025 + rnd() * 0.04, ph: rnd() * 6.28, from: 2 + (i % 2) * 2 });
  }
  const dummy = new THREE.Object3D();
  const tmpV = new THREE.Vector3(), tmpN = new THREE.Vector3();

  /* traiettorie di salsa: tubi che si disegnano con lo scroll */
  const sauceMat = new THREE.MeshStandardMaterial({ color: 0xe2531b, roughness: 0.25, emissive: 0x8a1f00, emissiveIntensity: 0.7 });
  const tubes = [0, 1, 2].map((k) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const a = t * Math.PI * (2.4 + k * 0.5) + k * 2.1;
      const r = 2.2 + Math.sin(t * 5 + k) * 0.5 + t * 0.6;
      pts.push(new THREE.Vector3(Math.cos(a) * r, lerp(-2.4 + k * 0.6, 2.4 - k * 0.4, t) + Math.sin(t * 9 + k) * 0.25, Math.sin(a) * r));
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), LOW ? 120 : 220, 0.03 + k * 0.009, 8, false);
    const mesh = new THREE.Mesh(geo, sauceMat);
    mesh.userData.total = geo.index.count;
    geo.setDrawRange(0, 0);
    burger.add(mesh);
    return mesh;
  });

  /* scintille di piastra (GPU) */
  const NSP = LOW ? 110 : 340;
  const spGeo = new THREE.BufferGeometry();
  const spPos = new Float32Array(NSP * 3), spSeed = new Float32Array(NSP);
  for (let i = 0; i < NSP; i++) {
    const a = rnd() * Math.PI * 2, r = 1.2 + rnd() * 3.6;
    spPos[i * 3] = Math.cos(a) * r; spPos[i * 3 + 1] = 0; spPos[i * 3 + 2] = Math.sin(a) * r; spSeed[i] = rnd();
  }
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute('aSeed', new THREE.BufferAttribute(spSeed, 1));
  const spMat = new THREE.ShaderMaterial({
    vertexShader: SPARK_VS, fragmentShader: SPARK_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uSize: { value: LOW ? 9 : 7 }, uPR: { value: PR }, uAmt: { value: 0 } },
  });
  scene.add(new THREE.Points(spGeo, spMat));

  /* anello tipografico sullo sfondo: rende leggibile il movimento di camera */
  const ringTex = canvasTex(4096, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.font = '400 360px Anton, Impact, sans-serif';
    g.textBaseline = 'middle';
    g.fillStyle = '#9A9A94';
    const s = 'CONTROLLED CHAOS ✶ BRUTAL ✶ ';
    let x = 0; while (x < w) { g.fillText(s, x, h / 2 + 10); x += g.measureText(s).width; }
  }, { repeat: true });
  ringTex.repeat.set(-2, 1); // vista dall'interno: si specchia per leggerla dritta
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(19, 19, 7, 96, 1, true),
    new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0.13, side: THREE.BackSide, depthWrite: false })
  );
  ring.position.y = 0.6;
  scene.add(ring);
  document.fonts && document.fonts.ready.then(() => {
    const g = ringTex.image.getContext('2d');
    g.clearRect(0, 0, 4096, 512);
    g.font = '400 360px Anton, Impact, sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#9A9A94';
    const s = 'CONTROLLED CHAOS ✶ BRUTAL ✶ ';
    let x = 0; while (x < 4096) { g.fillText(s, x, 266); x += g.measureText(s).width; }
    ringTex.needsUpdate = true;
  });

  /* luci dinamiche */
  scene.add(new THREE.HemisphereLight(0xfff2e0, 0x140806, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(1.5, 6, 4); scene.add(key);
  const acidL = new THREE.PointLight(0xe4ff1a, 2, 0, 0); acidL.position.set(-4.5, 1.5, 2.5); scene.add(acidL);
  const redL = new THREE.PointLight(0xff2a00, 3, 0, 0); redL.position.set(4.5, -0.5, 2); scene.add(redL);

  /* camera: keyframe in funzione del progresso del pin */
  const TAU = Math.PI * 2;
  const K = [
    { p: 0.00, a: -0.38, h: 0.5, d: 10.2, ty: 0.0 },
    { p: 0.10, a: -0.22, h: 0.7, d: 10.4, ty: 0.0 },
    { p: 0.42, a: 0.75, h: 2.4, d: 13.4, ty: 0.15 },
    { p: 0.62, a: 1.55, h: 1.15, d: 5.6, ty: 0.55 },
    { p: 0.74, a: 1.95, h: 1.5, d: 6.4, ty: 0.4 },
    { p: 0.84, a: 2.75, h: 2.2, d: 12.6, ty: 0.15 },
    { p: 0.92, a: TAU - 0.12, h: 0.75, d: 9.6, ty: 0.0 },
    { p: 1.00, a: TAU + 0.12, h: 0.55, d: 9.2, ty: 0.0 },
  ];
  function camAt(p) {
    let i = 0; while (i < K.length - 2 && p > K[i + 1].p) i++;
    const A = K[i], B = K[i + 1];
    const t = sm(A.p, B.p, p);
    return { a: lerp(A.a, B.a, t), h: lerp(A.h, B.h, t), d: lerp(A.d, B.d, t), ty: lerp(A.ty, B.ty, t) };
  }
  const expoIn = (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10));

  /* etichette HTML agganciate agli strati */
  const labels = $$('.anat__labels li');
  const meterBar = $('.anat__meter-bar i'), meterNum = $('.anat__meter-num');
  const camRight = new THREE.Vector3(), proj = new THREE.Vector3();
  let W = window.innerWidth, Hh = window.innerHeight;
  function setOffset() {
    W = window.innerWidth; Hh = window.innerHeight;
    // il burger sta un po' a sinistra: a destra c'è la colonna delle etichette
    camera.setViewOffset(W, Hh, W * (LOW ? 0.07 : 0.06), -Hh * (LOW ? 0.03 : 0.07), W, Hh);
  }
  const labW = [];
  let headBottom = 70;
  const measure = () => {
    labels.forEach((li, i) => { labW[i] = li.offsetWidth; });
    headBottom = LOW ? $('.anat__meter').offsetTop + 20 : 70;
  };
  setOffset(); measure();
  if (document.fonts) document.fonts.ready.then(measure);
  stage.onResize(() => { setOffset(); measure(); });

  let prevE = 0, impactArmed = true;
  const still = { x: 0, y: 0, sx: 0, sy: 0 };
  stage.onFrame((t, dt, ptr) => {
    if (!anatOn) return;
    const pointer = RM ? still : ptr;
    if (RM) t = 2.0;
    anat.ps += (anat.p - anat.ps) * 0.14;
    const p = anat.ps;
    // stato della narrazione
    const ex = sm(0.08, 0.42, p);
    const back = expoIn(clamp((p - 0.82) / 0.08));
    const melt = sm(0.42, 0.62, p) * (1 - sm(0.74, 0.84, p));
    const sauceDraw = sm(0.36, 0.7, p) * (1 - back);
    const fire = sm(0.28, 0.5, p) * (1 - sm(0.8, 0.9, p));

    // interazione: smash (tieni premuto) e rilascio esplosivo
    anat.hold = clamp(anat.hold + (anat.holding ? dt * 1.8 : -dt * 4));
    anat.kick *= Math.pow(0.04, dt);
    anat.burst *= Math.pow(0.12, dt);
    const hold = anat.hold;
    const e = clamp(ex * (1 - back) * (1 - hold * 0.9) + anat.kick);

    // impatto della ricomposizione: scossa, sesamo che schizza, flash
    if (impactArmed && prevE > 0.25 && e < 0.03 && p > 0.85) {
      impactArmed = false; anat.burst = 1; anat.shakeAmt = 0.35;
      shake('.anat__stage', 18, 8); flash('#E4FF1A', 0.6);
    }
    if (p < 0.8) impactArmed = true;
    prevE = e;

    // trascinamento con inerzia
    anat.rotY += anat.rotV; anat.rotV *= 0.93;
    burger.rotation.y = anat.rotY + Math.sin(t * 0.3) * 0.08;
    burger.scale.set(1 + hold * 0.18, 1 - hold * 0.42, 1 + hold * 0.18);

    L.forEach((l, i) => {
      const g = l.g;
      const y = lerp(l.yA, l.yE, e);
      const wob = Math.sin(t * 1.4 + i * 1.7) * 0.035 * e;
      const hotK = anat.hot === i ? 1 : 0;
      l.h += (hotK - l.h) * 0.15;
      g.position.set(DX[i] * e + pointer.sx * 0.12 * (i - 3) / 3 * e, y + wob, 0);
      g.rotation.set(TX[i] * e + pointer.sy * 0.18 * e * (i % 2 ? 1 : -1) + Math.sin(t * 2.6 + i) * 0.05 * l.h,
        SY[i] * e, TZ[i] * e + pointer.sx * 0.14 * e * (i % 2 ? -1 : 1));
      const s = 1 + l.h * 0.07;
      g.scale.set(s, s, s);
    });
    props.forEach((pr) => {
      const k = e;
      pr.m.position.set(pr.base.x + Math.cos(pr.a) * 1.5 * k, pr.base.y + pr.lift * k, pr.base.z + Math.sin(pr.a) * 1.5 * k);
      pr.m.rotation.x = pr.spin * k * 0.3; pr.m.rotation.z = pr.spin * k * 0.2;
    });

    // cheddar: onda e colata
    cheeseMats.forEach((m, j) => {
      const u = m.uniforms;
      u.uTime.value = t;
      u.uWave.value = 0.25 + melt * 1.25 + e * 0.35 + anat.kick * 1.5 + hold * 0.6;
      u.uMelt.value = 0.35 + melt * 0.75 + hold * 0.9;
      u.uAcid.value = acidL.intensity / 3;
      u.uRed.value = redL.intensity / 3;
      u.uHot.value = L[j === 0 ? 2 : 4].h;
      u.uCam.value.copy(camera.position);
    });

    // salse
    tubes.forEach((m, k) => {
      const f = clamp(sauceDraw * 1.25 - k * 0.12);
      const n = Math.floor(m.userData.total * f / 48) * 48;
      m.geometry.setDrawRange(0, n);
      m.visible = n > 0;
    });

    // sesamo e gocce
    const bunG = L[0].g; bunG.updateMatrix();
    const sOut = clamp(e * 1.6 + anat.burst);
    for (let i = 0; i < NS; i++) {
      const s = seeds[i];
      tmpV.copy(s.local).applyMatrix4(bunG.matrix);
      const orb = t * s.sp + s.ph;
      const far = s.dist * (1 + anat.burst * 0.5);
      const fx = s.dir.x * far * Math.cos(orb * 0.2) - s.dir.z * far * Math.sin(orb * 0.2);
      const fz = s.dir.x * far * Math.sin(orb * 0.2) + s.dir.z * far * Math.cos(orb * 0.2);
      dummy.position.set(lerp(tmpV.x, fx, sOut), lerp(tmpV.y, s.dir.y * far + 0.6 + Math.sin(orb) * 0.2, sOut), lerp(tmpV.z, fz, sOut));
      tmpN.copy(s.nrm).add(dummy.position);
      dummy.lookAt(tmpN);
      dummy.rotateZ(s.spin + orb * sOut * 2);
      dummy.scale.set(0.072, 0.04, 0.022);
      dummy.updateMatrix();
      seedMesh.setMatrixAt(i, dummy.matrix);
    }
    seedMesh.instanceMatrix.needsUpdate = true;
    const dOut = clamp(e * 1.3 + melt * 0.5 + anat.burst);
    for (let i = 0; i < ND; i++) {
      const d = drops[i];
      const src = L[d.from].g.position;
      const a = d.a + t * 0.15;
      dummy.position.set(lerp(src.x + Math.cos(d.a) * 1.4, Math.cos(a) * d.r, dOut), lerp(src.y - 0.1, d.y + Math.sin(t + d.ph) * 0.15, dOut), lerp(Math.sin(d.a) * 1.4, Math.sin(a) * d.r, dOut));
      const s = d.s * dOut;
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s, s * 1.35, s);
      dummy.updateMatrix();
      dropMesh.setMatrixAt(i, dummy.matrix);
    }
    dropMesh.instanceMatrix.needsUpdate = true;

    spMat.uniforms.uTime.value = t;
    spMat.uniforms.uAmt.value = fire + anat.burst * 0.8 + anat.kick * 0.6;

    // luci: acido → rosso durante la cottura, picco all'impatto
    acidL.intensity = 1.5 - melt * 0.7 + anat.burst * 5;
    redL.intensity = 1.4 + fire * 2.6 + hold * 3;
    acidL.position.set(-4.5 + Math.sin(t * 0.7) * 0.8, 1.5 + pointer.sy * 1.5, 2.5);
    redL.position.set(4.5, -0.5 + Math.sin(t * 0.9) * 0.8 - pointer.sy, 2 + pointer.sx * 1.5);
    key.intensity = 1.5 + anat.burst * 1.5;

    // camera
    const c = camAt(p);
    const dMul = LOW ? 1.62 : 1;
    anat.shakeAmt *= Math.pow(0.02, dt);
    const sh = anat.shakeAmt;
    camera.position.set(
      Math.sin(c.a) * c.d * dMul + pointer.sx * 0.35 + (Math.random() - 0.5) * sh,
      c.h + c.ty + pointer.sy * 0.25 + (Math.random() - 0.5) * sh,
      Math.cos(c.a) * c.d * dMul
    );
    camera.lookAt(0, c.ty, 0);
    ring.rotation.y = -p * 1.2;

    // etichette: visibili a burger aperto, si fanno da parte durante il primo piano sul cheddar
    camera.updateMatrixWorld();
    camRight.setFromMatrixColumn(camera.matrixWorld, 0);
    const labVis = sm(0.55, 0.85, e) * (1 - sm(0.47, 0.56, p) * (1 - sm(0.7, 0.76, p))) ;
    const labelX = W * 0.62;
    labels.forEach((li, i) => {
      const g = L[i].g;
      proj.set(0, LAYER_H[i] * 0.5, 0).applyMatrix4(g.matrixWorld);
      proj.addScaledVector(camRight, R * 1.08);
      proj.project(camera);
      const sx = (proj.x * 0.5 + 0.5) * W, sy = (-proj.y * 0.5 + 0.5) * Hh;
      const lw = labW[i] || 200;
      const x = LOW ? W - lw - 10 : Math.min(Math.max(labelX, sx + 40), W - lw - 16);
      const vis = (proj.z < 1 && sy > headBottom + 14 && sy < Hh - (LOW ? 110 : 40)) ? labVis : 0;
      li.style.transform = `translate3d(${x.toFixed(1)}px, ${(sy - 22).toFixed(1)}px, 0)`;
      li.style.opacity = vis.toFixed(3);
      li.style.setProperty('--lead', `${Math.max(16, x - sx).toFixed(0)}px`);
      li.classList.toggle('is-hot', anat.hot === i);
    });
    meterBar.style.transform = `scaleX(${e.toFixed(3)})`;
    meterNum.textContent = String(Math.round(e * 100)).padStart(3, '0');
  });

  /* interazioni: trascina per ruotare (touch: solo orizzontale), tieni premuto per lo smash */
  const drag = $('.anat__drag');
  let dragging = false, lx = 0;
  drag.addEventListener('pointerdown', (ev) => { dragging = true; lx = ev.clientX; drag.setPointerCapture(ev.pointerId); });
  drag.addEventListener('pointermove', (ev) => {
    if (!dragging) return;
    const dx = ev.clientX - lx; lx = ev.clientX;
    anat.rotV = dx * 0.006; anat.rotY += dx * 0.008;
  });
  const endDrag = () => { dragging = false; };
  drag.addEventListener('pointerup', endDrag); drag.addEventListener('pointercancel', endDrag);

  const btn = $('.smash-btn'), fill = $('.smash-btn__fill'), btxt = $('.smash-btn__txt');
  const press = (ev) => { ev.preventDefault(); anat.holding = true; btxt.textContent = 'SCHIACCIA…'; };
  const release = () => {
    if (!anat.holding) return;
    anat.holding = false;
    btxt.textContent = 'TIENI PREMUTO: SCHIACCIA';
    if (anat.hold > 0.25) {
      anat.kick = 0.9 * anat.hold + 0.25; anat.burst = 0.8; anat.shakeAmt = 0.3;
      shake('.anat__stage', 16, 7); flash('#FF2A00', 0.45);
    }
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointerleave', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('keydown', (ev) => { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) press(ev); });
  btn.addEventListener('keyup', (ev) => { if (ev.key === ' ' || ev.key === 'Enter') release(); });
  btn.addEventListener('contextmenu', (ev) => ev.preventDefault());
  gsap.ticker.add(() => { fill.style.transform = `scaleX(${anat.hold.toFixed(3)})`; });

  labels.forEach((li) => {
    const i = +li.dataset.layer, b = $('button', li);
    const on = () => { anat.hot = i; };
    const off = () => { if (anat.hot === i) anat.hot = -1; };
    b.addEventListener('mouseenter', on); b.addEventListener('mouseleave', off);
    b.addEventListener('focus', on); b.addEventListener('blur', off);
    b.addEventListener('click', () => { anat.hot = anat.hot === i ? -1 : i; anat.kick = Math.max(anat.kick, 0.12); });
  });

  /* il 3D gira solo quando la sezione è a schermo */
  anatToggle = (on) => { anatOn = on; stage.setActive(on); canvas.style.visibility = on ? 'visible' : 'hidden'; };

  if (RM) {
    // movimento ridotto: burger esploso, fermo, etichette visibili
    anat.p = anat.ps = 0.4;
  }
}

function anatomyScroll() {
  const rm = RM;
  ScrollTrigger.create({
    trigger: '#anatomia', start: 'top top', end: rm ? '+=1' : '+=300%', pin: !rm,
    onUpdate: (self) => { if (!rm) anat.p = self.progress; },
    onEnter: () => flash('#E4FF1A', 0.9),
    onLeave: () => flash('#E4FF1A', 0.9),
    onEnterBack: () => flash('#E4FF1A', 0.5),
  });
  // visibilità del canvas: dopo il pin, sullo spacer (altrimenti le misure non contano lo spazio del pin)
  const sec = $('#anatomia');
  const host = sec.parentElement.classList.contains('pin-spacer') ? sec.parentElement : sec;
  ScrollTrigger.create({ trigger: host, start: 'top bottom', end: 'bottom top', onToggle: (self) => anatToggle(self.isActive) });
  if (!RM) {
    gsap.from('.anat__title span', {
      yPercent: 100, opacity: 0, stagger: 0.08, duration: 0.8, ease: 'expo.out',
      scrollTrigger: { trigger: '#anatomia', start: 'top 60%' },
    });
  }
}

/* ======================================================================
   3. MENU
   ====================================================================== */
function buildMenu() {
  // 024 marquee opposti: loop infinito + spinta e verso dati dallo scroll
  const [m1, m2] = $$('.mq p');
  let loops = [];
  if (!RM) {
    document.fonts.ready.then(() => {
      loops = [
        gsap.to(m1, { xPercent: -50, ease: 'none', duration: 16, repeat: -1 }),
        gsap.fromTo(m2, { xPercent: -50 }, { xPercent: 0, ease: 'none', duration: 18, repeat: -1 }),
      ];
      loops.forEach((l) => l.totalTime(l.duration() * 200)); // margine per girare anche all'indietro
    });
    ScrollTrigger.create({
      trigger: '.marquees', start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => {
        const v = self.getVelocity() / 400;
        const dir = self.direction;
        loops.forEach((l) => {
          gsap.to(l, { timeScale: dir * clamp(1 + Math.abs(v), 1, 5), duration: 0.15, overwrite: true,
            onComplete: () => gsap.to(l, { timeScale: dir, duration: 0.9, ease: 'power2.out' }) });
        });
      },
    });
    gsap.fromTo('.mq--acid', { x: '6vw' }, { x: '-8vw', ease: 'none', scrollTrigger: { trigger: '.marquees', start: 'top bottom', end: 'bottom top', scrub: 0.4 } });
    gsap.fromTo('.mq--red', { x: '-6vw' }, { x: '8vw', ease: 'none', scrollTrigger: { trigger: '.marquees', start: 'top bottom', end: 'bottom top', scrub: 0.4 } });
  }

  // 046 letter shuffle reveal: le lettere del titolo entrano in ordine casuale mentre la sezione è pinnata
  const title = $('.shuffle__title');
  const text = title.textContent;
  title.setAttribute('aria-label', text);
  title.innerHTML = text.split(' ').map((w) => `<span class="sw" aria-hidden="true">${[...w].map((c) => `<span class="sl"><span>${c}</span></span>`).join('')}</span>`).join(' ');
  if (!RM) {
    const letters = $$('.sl > span', title);
    const order = gsap.utils.shuffle(letters.slice());
    gsap.set(letters, { yPercent: 110 });
    const shown = new Array(order.length).fill(false);
    ScrollTrigger.create({ trigger: '.shuffle-pin', start: 'top top', end: 'bottom bottom', pin: '.shuffle' });
    // le lettere partono già mentre il titolo entra: il pin finisce di comporre la frase
    ScrollTrigger.create({
      trigger: '.shuffle-pin', start: 'top 65%', end: 'bottom bottom',
      onUpdate: (self) => {
        const n = Math.floor(clamp(self.progress / 0.8) * order.length);
        order.forEach((el, i) => {
          const want = i < n;
          if (want !== shown[i]) { shown[i] = want; gsap.to(el, { yPercent: want ? 0 : 110, duration: 0.8, ease: 'power4.inOut', overwrite: true }); }
        });
      },
    });
    gsap.from('.shuffle__sub, .shuffle .tag', { opacity: 0, y: 20, duration: 0.6, scrollTrigger: { trigger: '.shuffle-pin', start: 'top 40%' } });
  }

  // nomi dei burger: shuffle all'ingresso e al passaggio
  $$('[data-scramble]').forEach((el) => {
    el.dataset.txt = el.textContent; el.setAttribute('aria-label', el.textContent);
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => scramble(el, 0.8) });
  });
  const rows = $$('.row');
  rows.forEach((row) => row.addEventListener('mouseenter', () => scramble($('.row__name', row), 0.45)));

  // 030 list item media reveal (desktop) / immagine in linea con wipe (touch)
  const list = $('.list'), box = $('.list-media');
  if (finePointer) {
    const srcs = rows.map((r) => $('.row__img', r).getAttribute('src'));
    srcs.forEach((s) => { const i = new Image(); i.decoding = 'async'; i.src = s; });
    const xTo = gsap.quickTo(box, 'x', { duration: 0.6, ease: 'power4' });
    const yTo = gsap.quickTo(box, 'y', { duration: 0.6, ease: 'power4' });
    const rTo = gsap.quickTo(box, 'rotation', { duration: 0.6, ease: 'power3' });
    let lastX = 0;
    list.addEventListener('mouseenter', (e) => { box.classList.add('on'); gsap.set(box, { x: e.clientX + 40, y: e.clientY - box.offsetHeight / 2 }); });
    list.addEventListener('mouseleave', () => { box.classList.remove('on'); box.replaceChildren(); });
    list.addEventListener('mousemove', (e) => {
      const bw = box.offsetWidth;
      const x = e.clientX + 40 + bw > window.innerWidth - 16 ? e.clientX - bw - 40 : e.clientX + 40;
      xTo(x); yTo(clamp(e.clientY - box.offsetHeight / 2, 70, window.innerHeight - box.offsetHeight - 16));
      rTo(clamp((e.clientX - lastX) * 0.4, -8, 8)); lastX = e.clientX;
    });
    rows.forEach((row, i) => row.addEventListener('mouseenter', () => {
      const d = document.createElement('div'); const im = document.createElement('img');
      im.src = srcs[i]; im.alt = ''; d.appendChild(im); box.appendChild(d);
      gsap.to([d, im], { y: 0, yPercent: 0, duration: 0.6, ease: 'expo.inOut' });
      if (box.children.length > 8) box.children[0].remove();
    }));
  } else {
    rows.forEach((row) => {
      const img = $('.row__img', row);
      if (RM) { img.style.clipPath = 'none'; return; }
      gsap.to(img, { clipPath: 'inset(0% 0 0% 0)', duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: row, start: 'top 70%', toggleActions: 'play none none reverse' } });
      ScrollTrigger.create({ trigger: row, start: 'top 55%', end: 'bottom 45%', toggleClass: { targets: row, className: 'is-on' } });
    });
  }
}

/* ======================================================================
   4. PIASTRA — parallax a tre piani + nastri
   ====================================================================== */
function buildPlate() {
  if (RM) return;
  gsap.fromTo('.tape--a p', { xPercent: 0 }, { xPercent: -30, ease: 'none', scrollTrigger: { trigger: '#piastra', start: 'top bottom', end: 'bottom top', scrub: 0.3 } });
  gsap.fromTo('.tape--b p', { xPercent: -30 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '#piastra', start: 'top bottom', end: 'bottom top', scrub: 0.3 } });
  // il nastro entra come un'insegna sbattuta
  gsap.from('.tape', { scaleX: 0.2, opacity: 0, stagger: 0.12, duration: 0.7, ease: 'expo.out', scrollTrigger: { trigger: '.tapes', start: 'top 85%' } });

  const layers = $$('.plate__layer');
  layers.forEach((el) => {
    const d = parseFloat(el.dataset.depth);
    gsap.fromTo(el, { y: d * 260 }, { y: -d * 260, ease: 'none', scrollTrigger: { trigger: '.plate__scene', start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  if (finePointer) {
    const tos = layers.map((el) => ({ d: parseFloat(el.dataset.depth), x: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3' }), r: gsap.quickTo(el, 'rotation', { duration: 0.9, ease: 'power3' }) }));
    $('#piastra').addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      tos.forEach((o) => { o.x(nx * -70 * o.d); o.r(ny * 2 * o.d); });
    });
    // tilt sulle due foto
    $$('.plate__img').forEach((f) => {
      const base = f.classList.contains('plate__img--a') ? -4 : 3;
      f.addEventListener('pointermove', (e) => {
        const b = f.getBoundingClientRect();
        gsap.to(f, { rotationY: ((e.clientX - b.left) / b.width - 0.5) * 14, rotationX: -((e.clientY - b.top) / b.height - 0.5) * 14, rotation: base, transformPerspective: 800, duration: 0.4 });
      });
      f.addEventListener('pointerleave', () => gsap.to(f, { rotationY: 0, rotationX: 0, duration: 0.6, ease: 'elastic.out(1, 0.5)' }));
    });
  }
  gsap.from('.sticker', { scale: 2.4, opacity: 0, rotation: '+=25', stagger: 0.15, duration: 0.5, ease: 'back.out(2)', scrollTrigger: { trigger: '.plate__scene', start: 'top 55%' } });

  gsap.from('.plate__title', { yPercent: 40, opacity: 0, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.plate__copy', start: 'top 80%' } });
  $$('.steps li').forEach((li) => {
    gsap.from($('h3', li), { xPercent: -30, opacity: 0, duration: 0.7, ease: 'expo.out', scrollTrigger: { trigger: li, start: 'top 88%' } });
    gsap.from($('p', li), { y: 24, opacity: 0, duration: 0.7, delay: 0.1, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 88%' } });
  });
}

/* ======================================================================
   5. FINALE + CTA
   ====================================================================== */
function buildFinal() {
  if (!RM) {
    gsap.fromTo('.final__media', { clipPath: 'circle(10% at 50% 50%)' }, { clipPath: 'circle(76% at 50% 50%)', ease: 'none', scrollTrigger: { trigger: '#finale', start: 'top bottom', end: 'top top', scrub: true } });
    gsap.fromTo('.final__media img', { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#finale', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    gsap.from('.final__title span', { yPercent: 110, scaleY: 1.6, opacity: 0, stagger: 0.1, duration: 0.7, ease: 'power4.out', scrollTrigger: { trigger: '#finale', start: 'top 35%' } });
    gsap.from('.final__txt, .final__ctas', { y: 30, opacity: 0, stagger: 0.1, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: '#finale', start: 'top 30%' } });
  }
  if (finePointer && !RM) {
    $$('.magnetic, .nav__cta').forEach((b) => {
      const xTo = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'elastic.out(1, 0.4)' });
      const yTo = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'elastic.out(1, 0.4)' });
      b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.3); yTo((e.clientY - r.top - r.height / 2) * 0.4); });
      b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }
}

/* ======================================================================
   6. RIFINITURE v2: ingressi sezione per sezione (solo transform, opacity, clip-path inset)
   ====================================================================== */
function buildReveals() {
  if (RM) return;
  // anatomia: etichetta che si mescola, comandi e misuratore che salgono
  ScrollTrigger.create({ trigger: '#anatomia', start: 'top 55%', once: true, onEnter: () => scramble($('.anat__head .tag'), 0.6) });
  gsap.from('.anat__ctrl > *, .anat__meter', { y: 40, autoAlpha: 0, stagger: 0.08, duration: 0.7, ease: 'expo.out', scrollTrigger: { trigger: '#anatomia', start: 'top 40%' } });

  // menu: ogni riga si apre come una saracinesca da sinistra, il numero arriva per ultimo
  $$('.row').forEach((row) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 90%', once: true } });
    tl.from(row, { clipPath: 'inset(0 100% 0 0)', duration: 0.75, ease: 'expo.inOut', clearProps: 'clipPath' })
      .from($('.row__n', row), { xPercent: -120, autoAlpha: 0, duration: 0.4, ease: 'back.out(2)' }, 0.45)
      .from($('.row__desc', row), { y: 18, autoAlpha: 0, duration: 0.5, ease: 'power3.out' }, 0.4)
      .from($('.row__tag', row), { x: 30, autoAlpha: 0, duration: 0.5, ease: 'power3.out' }, 0.5);
  });

  // piastra: le due foto si aprono con un taglio verticale, poi l'immagine respira con lo scroll
  $$('.plate__img').forEach((f, i) => {
    gsap.from(f, { clipPath: i ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)', duration: 0.9, ease: 'expo.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: f, start: 'top 85%', once: true } });
    gsap.fromTo($('img', f), { scale: 1.28 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  ScrollTrigger.create({ trigger: '.plate__copy', start: 'top 85%', once: true, onEnter: () => scramble($('.plate__copy .tag'), 0.6) });

  // finale: etichetta mescolata, pulsanti che sbattono dentro
  ScrollTrigger.create({ trigger: '#finale', start: 'top 40%', once: true, onEnter: () => scramble($('.final__copy .tag'), 0.7) });
  gsap.from('.final__ctas .btn', { scale: 0.6, rotation: (i) => (i ? 6 : -6), autoAlpha: 0, stagger: 0.12, duration: 0.6, ease: 'back.out(2.4)', scrollTrigger: { trigger: '#finale', start: 'top 20%' } });
  gsap.from('.concept-note', { y: 20, autoAlpha: 0, duration: 0.6, scrollTrigger: { trigger: '.concept-note', start: 'top 98%' } });
}

/* dialog concept */
function buildDialog() {
  const dlg = $('#concept-dialog');
  let opener = null;
  $$('[data-concept]').forEach((b) => b.addEventListener('click', () => {
    opener = b; closeMenu(false);
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    lenis && lenis.stop();
    track.duck(0.35); // la musica si abbassa mentre il dialogo parla
  }));
  $('.concept__close', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { lenis && lenis.start(); track.unduck(); opener && opener.focus(); });
}

/* nav: voce attiva, shuffle al passaggio, menu mobile rosso */
const burgerBtn = $('.burger-btn'), mmenu = $('#mobile-menu');
function closeMenu(focusBtn = true) {
  if (mmenu.hidden) return;
  burgerBtn.setAttribute('aria-expanded', 'false');
  burgerBtn.setAttribute('aria-label', 'Apri il menu');
  mmenu.hidden = true;
  lenis && lenis.start();
  if (focusBtn) burgerBtn.focus();
}
function buildNav() {
  $$('[data-shuffle]').forEach((a) => a.addEventListener('mouseenter', () => scramble(a, 0.35)));
  const map = { anatomia: '#anatomia', menu: '#menu', piastra: '#piastra', finale: '#finale' };
  Object.entries(map).forEach(([id, sel]) => {
    const link = $(`.nav__links a[href="${sel}"]`);
    ScrollTrigger.create({ trigger: sel, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => link.classList.toggle('is-on', s.isActive) });
  });
  burgerBtn.addEventListener('click', () => {
    const open = mmenu.hidden;
    if (!open) return closeMenu();
    mmenu.hidden = false;
    burgerBtn.setAttribute('aria-expanded', 'true');
    burgerBtn.setAttribute('aria-label', 'Chiudi il menu');
    lenis && lenis.stop();
    if (!RM) {
      gsap.fromTo(mmenu, { clipPath: 'circle(0% at 92% 0%)' }, { clipPath: 'circle(150% at 92% 0%)', duration: 0.6, ease: 'expo.inOut' });
      gsap.fromTo('.mmenu nav a', { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.06, duration: 0.6, delay: 0.15, ease: 'expo.out' });
    }
    $('.mmenu nav a').focus();
  });
  $$('.mmenu nav a').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const target = $(a.getAttribute('href'));
    closeMenu(false);
    if (lenis) lenis.scrollTo(target, { offset: 0 }); else target.scrollIntoView();
  }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
}

/* ======================================================================
   LOADER v2 — progresso reale in byte, il burger si impila strato per strato,
   porta d'ingresso (musica / silenzio), uscita a lastre diagonali dentro la hero
   ====================================================================== */
const STEPS = [[0, 'SCALDO LA PIASTRA'], [0.18, 'SCHIACCIO LA CARNE'], [0.42, 'FONDO IL CHEDDAR'], [0.66, 'TOSTO IL PANE'], [0.88, 'IMPILO IL CAOS']];
const waitFrame = (v, ms) => new Promise((r) => {
  if (v.readyState >= 2) return r();
  const t = setTimeout(r, ms);
  v.addEventListener('loadeddata', () => { clearTimeout(t); r(); }, { once: true });
});

async function runLoader() {
  const loaderEl = $('.loader');
  const html = document.documentElement;
  html.classList.add('is-loading');
  lenis && lenis.stop();
  const pcts = $$('.loader__pct'), fillEl = $('.loader__digits--fill'), bar = $('.loader__bar i');
  const stepEl = $('.loader__step'), layersEl = $('.loader__layers');
  const stack = $$('.ls').reverse(); // dal basso: base, polpetta, cheddar, …, cupola
  let preP = 0, texP = 0, finished = false, shown = 0, built = 0, step = -1;
  texturesReady.then(() => { texP = 1; });

  // uno strato cade e sbatte sulla piastra
  const drop = (el, i) => {
    if (RM) { gsap.set(el, { visibility: 'visible' }); return; }
    gsap.timeline()
      .fromTo(el, { visibility: 'visible', y: -window.innerHeight * 0.7, rotation: gsap.utils.random(-14, 14) }, { y: 0, rotation: 0, duration: 0.42, ease: 'power4.in' })
      .fromTo(el, { scaleY: 0.55, scaleX: 1.12 }, { scaleY: 1, scaleX: 1, duration: 0.5, ease: 'elastic.out(1, 0.45)' })
      .add(() => { if (i === stack.length - 1) shake('.loader__stack', 10, 5); }, 0.42);
  };
  const render = () => {
    const goal = finished ? 1 : Math.min(preP * 0.88 + texP * 0.12, 0.99);
    shown += (goal - shown) * (finished ? 0.25 : 0.12);
    if (Math.abs(goal - shown) < 0.002) shown = goal;
    const n = String(Math.round(shown * 100)).padStart(3, '0');
    pcts.forEach((el) => { if (el.textContent !== n) el.textContent = n; });
    fillEl.style.clipPath = `inset(${((1 - shown) * 100).toFixed(2)}% 0 0 0)`;
    bar.style.transform = `scaleX(${shown.toFixed(4)})`;
    const want = Math.min(stack.length, Math.floor(shown * stack.length + 0.0001));
    while (built < want) { drop(stack[built], built); built++; }
    layersEl.textContent = `STRATI ${built}/7`;
    let st = 0; STEPS.forEach(([t], i) => { if (shown >= t) st = i; });
    if (st !== step) { step = st; stepEl.textContent = stepEl.dataset.txt = STEPS[st][1]; scramble(stepEl, 0.4); }
  };
  gsap.ticker.add(render);

  const assets = RM ? [{ url: 'media/hd/hero-end.jpg' }] : [{ url: HERO_SRC, weight: 8 }, { url: HERO_POSTER, weight: 1 }];
  const job = preload(assets, { onProgress: (v) => { preP = v; } });
  // rete lenta: dopo 12 s si entra comunque e il video arriva in streaming
  const res = await Promise.race([job, new Promise((r) => setTimeout(() => r(null), 12000))]);
  const urls = res ? res.urls : new Map();
  if (!RM) {
    video.poster = urls.get(HERO_POSTER) || HERO_POSTER;
    video.src = urls.get(HERO_SRC) || HERO_SRC;
    video.load();
    await waitFrame(video, 3000);
  }
  await Promise.race([texturesReady, new Promise((r) => setTimeout(r, 1500))]);
  finished = true;
  await new Promise((r) => { const chk = () => (shown >= 1 && built >= stack.length ? r() : setTimeout(chk, 50)); chk(); });
  gsap.ticker.remove(render);
  stepEl.textContent = stepEl.dataset.txt = 'PRONTO. SI ENTRA.'; scramble(stepEl, 0.4);
  if (!RM) {
    gsap.fromTo('.loader__num', { scale: 1.06 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)', transformOrigin: '0% 100%' });
    flash('#E4FF1A', 0.25);
  }
  loaderEl.setAttribute('aria-label', 'Caricamento completato: scegli come entrare');

  const { sound } = await enterGate({ loader: loaderEl, track });
  html.classList.remove('is-loading');
  soundButton(track, { mount: $('.nav__sound'), label: 'AUDIO' });
  return sound;
}

/* uscita coreografata: gli strati esplodono, i nastri scappano, le lastre si aprono sulla hero */
function exitTimeline() {
  if (RM) return null;
  const R = gsap.utils.random;
  const tl = gsap.timeline({ paused: true });
  tl.to('.loader__enter > *', { y: 24, autoAlpha: 0, duration: 0.25, stagger: 0.04, ease: 'power2.in' }, 0);
  tl.to('.loader__label, .loader__num, .loader__bar, .loader__meta', { x: -80, autoAlpha: 0, duration: 0.35, stagger: 0.04, ease: 'power3.in' }, 0.05);
  tl.add(() => { flash('#FF2A00', 0.55); shake('.loader__grid', 22, 9); }, 0.32);
  $$('.ls').forEach((el) => {
    tl.to(el, {
      x: R(-0.55, 0.55) * window.innerWidth, y: R(-0.7, 0.5) * window.innerHeight, rotation: R(-200, 200),
      scale: R(0.5, 1.8), autoAlpha: 0, duration: 0.8, ease: 'power3.out',
    }, 0.32 + R(0, 0.06));
  });
  tl.to('.loader__plate', { scaleX: 0, autoAlpha: 0, duration: 0.3, ease: 'power3.in' }, 0.32);
  tl.to('.loader__tape--a', { xPercent: -120, duration: 0.6, ease: 'power3.in' }, 0.3);
  tl.to('.loader__tape--b', { xPercent: 120, duration: 0.6, ease: 'power3.in' }, 0.3);
  tl.add(() => $('.loader').classList.add('is-leaving'), 0.62);
  tl.to('.loader__slabs i', { xPercent: (i) => (i === 1 ? 125 : -125), duration: 0.8, stagger: 0.07, ease: 'expo.inOut' }, 0.62);
  tl.add(intro, 0.95);
  return tl;
}

/* la hero entra solo dopo la porta d'ingresso: nav, CONTROLLED/CHAOS, prima scossa, testo, HUD */
function prepIntro() {
  if (RM) return;
  gsap.set(giants(0), { yPercent: 130 });
  gsap.set('.hero__hud, .hero__hint', { autoAlpha: 0 });
  gsap.set('.nav', { yPercent: -110 });
  gsap.set('.nav__logo, .nav__links a, .nav__cta, .burger-btn', { autoAlpha: 0 });
}
function intro() {
  ScrollTrigger.refresh();
  lenis && lenis.start();
  if (RM) return;
  const tl = gsap.timeline();
  tl.to('.nav', { yPercent: 0, duration: 0.6, ease: 'expo.out' }, 0);
  tl.fromTo('.nav__logo', { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 0, duration: 0.5, ease: 'expo.out' }, 0.15);
  tl.fromTo('.nav__links a', { autoAlpha: 0, y: -16 }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.06, ease: 'power3.out', onStart: () => $$('.nav__links a').forEach((a) => scramble(a, 0.5)) }, 0.25);
  tl.fromTo('.nav .sound-toggle, .burger-btn', { autoAlpha: 0, y: -16 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' }, 0.45);
  tl.fromTo('.nav__cta', { autoAlpha: 0, scale: 1.6 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'back.out(2.2)' }, 0.55);
  tl.fromTo(giants(0), { rotation: () => gsap.utils.random(-14, 14) }, { yPercent: 0, rotation: 0, duration: 0.7, stagger: 0.035, ease: 'expo.out' }, 0.05);
  tl.add(() => { shake(['.hero__type', '.hero__media'], 12, 6); }, 0.55);
  tl.fromTo(phases[0], { autoAlpha: 0, x: -40 }, { autoAlpha: 1, x: 0, duration: 0.5, ease: 'expo.out' }, 0.6);
  tl.to('.hero__hud, .hero__hint', { autoAlpha: 1, duration: 0.4, stagger: 0.08 }, 0.7);
  tl.fromTo('.hero__hud', { y: 12 }, { y: 0, duration: 0.4 }, 0.7);
}

/* ======================================================================
   avvio: pin nell'ordine della pagina, poi il resto
   ====================================================================== */
buildHero();
buildAnatomy();
anatomyScroll();
buildMenu();
buildPlate();
buildFinal();
buildReveals();
buildDialog();
buildNav();
ScrollTrigger.refresh();
prepIntro();
runLoader().then(async () => {
  await exitLoader($('.loader'), { timeline: exitTimeline() });
  if (RM) intro();
  // HD: dopo l'ingresso la versione 1080p sostituisce quella leggera, allo stesso fotogramma
  if (!RM) upgradeVideo(video, HERO_HD, { delay: 900 });
});
