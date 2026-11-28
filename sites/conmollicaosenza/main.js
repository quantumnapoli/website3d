// Con Mollica o Senza — MOLLICA / SENZA
// Una linea gialla divide due mondi (CON arancio / SENZA azzurro). Nella hero la linea è un piano di taglio
// Three.js che apre il panino in due metà: con mollica e senza. Poi: video scrubbati, banco a due colori,
// feed verticale 3D "dalla gastronomia a TikTok", tabellone delle sedi, scelta finale.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, boot, mediaReady, scrubVideo, webglAvailable,
  noWebGLFallback, customCursor, isMobile, reducedMotion, splitText, autoReveal, loadTexture, dotTexture,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eout = (t) => 1 - Math.pow(1 - t, 3);
const win = (p, a, b, c, d) => seg(p, a, b) * (1 - seg(p, c, d));

ScrollTrigger.config({ ignoreMobileResize: true });
const lenis = smoothScroll();
customCursor();
addEventListener('pointermove', () => document.documentElement.classList.add('has-pointer'), { once: true });
const hasGL = webglAvailable();
if (!hasGL) noWebGLFallback();

const flash = document.createElement('div');
flash.className = 'flash';
document.body.appendChild(flash);
const gl = $('#gl');

/* ------------------------------------------------------------------ NAV */
const swTrack = $('.switch__track');
gsap.set(swTrack, { '--k': 0.5 });
const knobTo = gsap.quickTo(swTrack, '--k', { duration: 0.45, ease: 'power3' });
let navLast = -1;
function navSplit(v) {
  const k = 1 - clamp(v, 0, 100) / 100;
  if (Math.abs(k - navLast) < 0.004) return;
  navLast = k;
  knobTo(k);
  $('.switch__l').style.opacity = 0.45 + 0.55 * (1 - k);
  $('.switch__r').style.opacity = 0.45 + 0.55 * k;
}
gsap.to('.nav__progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

function scrub(video, trigger, opts) {
  if (reducedMotion) return;
  scrubVideo(video, trigger, opts);
}

/* ------------------------------------------------------------------ 3D: profilo reale del panino */
// silhouette estratte dai keyframe Higgsfield k4 (profilo laterale) e k5 (vista dall'alto), normalizzate sulla larghezza
const SIDE_T = [0.247,0.151,0.111,0.092,0.081,0.064,0.052,0.042,0.037,0.035,0.034,0.027,0.022,0.019,0.017,0.014,0.014,0.014,0.014,0.013,0.011,0.009,0.008,0.007,0.005,0.004,0.004,0.003,0.002,0.001,0.001,0.000,0.001,0.003,0.005,0.007,0.009,0.012,0.017,0.022,0.030,0.039,0.051,0.066,0.084,0.103,0.122,0.178,0.214];
const SIDE_B = [0.265,0.294,0.301,0.303,0.331,0.330,0.329,0.325,0.317,0.303,0.303,0.304,0.305,0.305,0.305,0.305,0.305,0.305,0.305,0.304,0.303,0.303,0.303,0.303,0.304,0.304,0.304,0.304,0.303,0.303,0.303,0.303,0.303,0.302,0.302,0.302,0.302,0.302,0.303,0.302,0.301,0.300,0.299,0.296,0.290,0.289,0.281,0.270,0.256];
const TOP_T = [0.177,0.121,0.099,0.075,0.060,0.050,0.042,0.036,0.034,0.029,0.026,0.022,0.020,0.018,0.016,0.014,0.012,0.011,0.008,0.006,0.005,0.004,0.003,0.002,0.000,0.002,0.003,0.001,0.003,0.006,0.008,0.009,0.012,0.014,0.011,0.013,0.015,0.018,0.024,0.026,0.029,0.035,0.041,0.045,0.057,0.077,0.092,0.122,0.169];
const TOP_B = [0.194,0.285,0.313,0.327,0.337,0.346,0.351,0.354,0.356,0.360,0.362,0.363,0.366,0.369,0.368,0.369,0.369,0.370,0.372,0.374,0.375,0.376,0.376,0.378,0.375,0.375,0.377,0.378,0.379,0.377,0.377,0.376,0.375,0.373,0.372,0.371,0.369,0.367,0.365,0.365,0.362,0.358,0.356,0.351,0.342,0.329,0.312,0.288,0.192];
const SA = 0.332, TA = 0.3794, ZS = 1.2;
const samp = (arr, u) => {
  const f = clamp(u) * (arr.length - 1);
  const i = Math.min(arr.length - 2, Math.floor(f));
  const t = f - i;
  return arr[i] * (1 - t) + arr[i + 1] * t;
};
function ring(u) {
  const inner = u > 0.03 && u < 0.97;
  let yT = SA / 2 - samp(SIDE_T, u);
  const yB = SA / 2 - (inner ? Math.min(samp(SIDE_B, u), 0.306) : samp(SIDE_B, u));
  if (yT < yB + 0.004) yT = yB + 0.004;
  const zH = Math.max(0.002, ((samp(TOP_B, u) - samp(TOP_T, u)) / 2) * ZS);
  return { yT, yB, zH, yc: yB + (yT - yB) * 0.42 };
}
function ringPoint(r, th) {
  const c = Math.cos(th), s = Math.sin(th);
  const z = r.zH * Math.sign(c) * Math.pow(Math.abs(c), 2 / 2.6);
  const y = s >= 0 ? r.yc + (r.yT - r.yc) * Math.pow(Math.abs(s), 2 / 2.2) : r.yc - (r.yc - r.yB) * Math.pow(Math.abs(s), 2 / 3.2);
  return [z, y];
}
function breadGeometry(U, V) {
  const pos = [], idx = [];
  for (let i = 0; i <= U; i++) {
    const u = i / U, r = ring(u), x = u - 0.5;
    for (let j = 0; j <= V; j++) {
      const [z, y] = ringPoint(r, -Math.PI / 2 + (j / V) * Math.PI * 2);
      pos.push(x, y, z);
    }
  }
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
    const a = i * (V + 1) + j, b = a + V + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function capGeometry(flip) {
  const r = ring(0.5), N = 120;
  const pos = [0, r.yc, 0], uv = [0.5, (r.yc - r.yB) / (r.yT - r.yB)], idx = [];
  for (let j = 0; j <= N; j++) {
    const [z, y] = ringPoint(r, -Math.PI / 2 + (j / N) * Math.PI * 2);
    pos.push(0, y, z);
    uv.push(0.5 + ((flip ? -1 : 1) * z) / (2 * r.zH), (y - r.yB) / (r.yT - r.yB));
  }
  for (let j = 1; j <= N; j++) idx.push(0, j, j + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const BREAD_VS = /* glsl */`
#include <common>
#include <clipping_planes_pars_vertex>
varying vec3 vPos; varying vec3 vN; varying vec3 vWN; varying vec3 vView;
void main() {
  vPos = position; vN = normal;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWN = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;
const BREAD_FS = /* glsl */`
#include <common>
#include <clipping_planes_pars_fragment>
uniform sampler2D tSide; uniform sampler2D tTop; uniform vec3 uRim; uniform vec3 uKey; uniform float uGlow;
varying vec3 vPos; varying vec3 vN; varying vec3 vWN; varying vec3 vView;
void main() {
  #include <clipping_planes_fragment>
  vec3 n = normalize(vN);
  float u = vPos.x + 0.5;
  vec4 side = texture2D(tSide, vec2(u, 0.5 + vPos.y / ${SA.toFixed(4)}));
  vec4 top = texture2D(tTop, vec2(u, 1.0 - (${(TA / 2).toFixed(4)} + vPos.z / ${ZS.toFixed(2)}) / ${TA.toFixed(4)}));
  float ws = pow(abs(n.z), 1.6) * smoothstep(0.2, 0.9, side.a);
  float wt = pow(max(n.y, 0.0), 1.4) * 1.3;
  float wb = pow(max(-n.y, 0.0), 1.4);
  vec3 col = (side.rgb * ws + top.rgb * wt + top.rgb * 0.72 * wb + top.rgb * 0.04) / (ws + wt + wb + 0.04);
  vec3 wn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0);
  float diff = max(dot(wn, normalize(uKey)), 0.0);
  col *= 0.8 + 0.32 * diff;
  float fr = pow(1.0 - max(dot(wn, normalize(vView)), 0.0), 3.0);
  col += uRim * fr * 0.55;
  col += vec3(0.99, 0.8, 0.1) * uGlow * smoothstep(0.012, 0.0, abs(vPos.x)) * 2.0;
  if (!gl_FrontFacing) col = vec3(0.86, 0.78, 0.62);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

/* ------------------------------------------------------------------ STAGE */
let stage = null;
const H = { p: 0, sp: 0, cut: 0, drop: 0, glow: 0, active: true };
const F = { p: 0, sp: 0, active: false, pre: false, done: false };
let panino = null, halves = [], crumbs = null, crumbVel = null, feedGroup = null, feedFrames = [];
const texPromises = [];

if (hasGL) {
  stage = createStage({ fov: 30, cameraPosition: [0, 0, 7], exposure: 1, dprMax: 2 });
  const { scene, camera, renderer } = stage;
  renderer.localClippingEnabled = true;

  const L = (url) => { const p = loadTexture(url); texPromises.push(p); return p; };
  Promise.all([L('media/tex/side.webp'), L('media/tex/top.webp'), L('media/tex/section.webp'), L('media/tex/hollow.webp')])
    .then(([tSide, tTop, tSec, tHol]) => buildPanino(scene, renderer, tSide, tTop, tSec, tHol));

  feedGroup = new THREE.Group();
  feedGroup.visible = false;
  scene.add(feedGroup);

  stage.onFrame((t, dt, ptr) => frame(t, dt, ptr));
}

function buildPanino(scene, renderer, tSide, tTop, tSec, tHol) {
  const aniso = renderer.capabilities.getMaxAnisotropy();
  [tSide, tTop, tSec, tHol].forEach((t) => { if (t) { t.anisotropy = Math.min(8, aniso); t.needsUpdate = true; } });
  panino = new THREE.Group();
  scene.add(panino);
  const geo = breadGeometry(isMobile ? 90 : 150, isMobile ? 48 : 80);
  halves = [-1, 1].map((side) => {
    const h = new THREE.Group();
    const plane = new THREE.Plane();
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        tSide: { value: tSide }, tTop: { value: tTop },
        uRim: { value: new THREE.Color(side < 0 ? 0xff4f19 : 0x1899f0) },
        uKey: { value: new THREE.Vector3(-0.35, 0.85, 0.6) },
        uGlow: { value: 0 },
      },
      vertexShader: BREAD_VS, fragmentShader: BREAD_FS, side: THREE.DoubleSide, clipping: true,
    });
    mat.clippingPlanes = [plane];
    h.add(new THREE.Mesh(geo, mat));
    const cap = new THREE.Mesh(capGeometry(side < 0), new THREE.MeshBasicMaterial({
      map: side < 0 ? tSec : tHol, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, toneMapped: false,
    }));
    h.add(cap);
    panino.add(h);
    return { h, plane, side, mat };
  });

  // briciole: esplodono dal taglio
  const N = isMobile ? 120 : 260;
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3);
  crumbVel = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 0.02;
    pos[i * 3 + 1] = (Math.random() - 0.3) * 0.25;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  crumbs = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.012, map: dotTexture(), color: 0xf2d39a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  panino.add(crumbs);
  layout();
}

function burstCrumbs() {
  if (!crumbs) return;
  const p = crumbs.geometry.attributes.position.array;
  for (let i = 0; i < p.length / 3; i++) {
    p[i * 3] = (Math.random() - 0.5) * 0.02;
    p[i * 3 + 1] = 0.02 + (Math.random() - 0.3) * 0.22;
    p[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    crumbVel[i * 3] = (Math.random() < 0.5 ? -1 : 1) * (0.08 + Math.random() * 0.35);
    crumbVel[i * 3 + 1] = 0.15 + Math.random() * 0.55;
    crumbVel[i * 3 + 2] = (Math.random() - 0.2) * 0.5;
  }
  crumbs.geometry.attributes.position.needsUpdate = true;
  crumbs.material.opacity = 1;
}

/* camera fit */
const fit = { S: 3.3, z: 7, feedZ0: 4.25, vh: 1, feedFov: 30 };
const FH = isMobile ? 0.6 : 0.78; // altezza del frame-telefono rispetto al viewport
function layout() {
  if (!stage) return;
  const { camera } = stage;
  const aspect = innerWidth / innerHeight;
  const tan = Math.tan(THREE.MathUtils.degToRad(15));
  const frac = aspect < 0.8 ? 0.9 : 0.6;
  fit.S = 3.3;
  fit.z = Math.max(fit.S / (frac * 2 * tan * aspect), 5.2);
  fit.vh = 2 * fit.z * tan;
  fit.feedFov = aspect < 0.8 ? 52 : 30;
  fit.feedZ0 = (1.7778 / FH) / 2 / Math.tan(THREE.MathUtils.degToRad(fit.feedFov / 2));
  if (panino) panino.scale.setScalar(fit.S);
}
addEventListener('resize', layout);

/* ------------------------------------------------------------------ RENDER LOOP */
function setFov(v) { const c = stage.camera; if (c.fov !== v) { c.fov = v; c.updateProjectionMatrix(); } }
const v3a = new THREE.Vector3(), v3b = new THREE.Vector3();
function frame(t, dt, ptr) {
  const { camera } = stage;
  H.sp += (H.p - H.sp) * Math.min(1, dt * 7);
  F.sp += (F.p - F.sp) * Math.min(1, dt * 6);
  heroDom(t, ptr);

  const showHero = H.active && panino;
  const showFeed = (F.active || (F.pre && !F.done)) && feedFrames.length;
  if (panino) panino.visible = !!showHero;
  feedGroup.visible = !!showFeed && !showHero;
  gl.style.opacity = showHero ? String(1 - seg(H.sp, 0.93, 0.995)) : showFeed ? '1' : '0';

  if (showHero) {
    const sp = H.sp;
    const openT = eio(seg(sp, 0.04, 0.3));
    const closeT = eio(seg(sp, 0.74, 0.9));
    const cut = H.cut;
    const angle = (0.38 * cut + 0.8 * openT) * (1 - closeT);
    const gap = (0.03 * cut + 0.19 * openT) * (1 - closeT);
    halves.forEach((hv) => {
      hv.h.position.x = hv.side * gap;
      hv.h.rotation.y = hv.side * angle;
      hv.mat.uniforms.uGlow.value = H.glow || 0;
    });
    const mob = innerWidth / innerHeight < 0.8;
    const drop = H.drop;
    panino.position.set(mix(0, mob ? 0 : 0.55, closeT), -fit.vh * (mob ? 0.04 : 0.09) + (1 - drop) * 3, 0);
    panino.rotation.set(
      mix(0.34, 0.16, openT) * (1 - closeT) + 0.04 + ptr.sy * -0.06,
      Math.sin(t * 0.45) * 0.07 * (1 - openT * 0.6) + ptr.sx * 0.22 * (1 - closeT) + (1 - drop) * -0.6,
      (1 - drop) * 0.25,
    );
    panino.scale.setScalar(fit.S * (mob ? mix(1, 0.78, openT) * (1 - closeT) + closeT * 0.8 : mix(1, 1.18, closeT)));
    setFov(30);
    camera.position.set(ptr.sx * 0.25, ptr.sy * 0.15 + 0.1, fit.z * (1 - 0.16 * openT * (1 - closeT)));
    camera.lookAt(0, -fit.vh * 0.04, 0);
    // piani di taglio allineati a ciascuna metà
    panino.updateMatrixWorld(true);
    halves.forEach((hv) => {
      v3a.setFromMatrixColumn(hv.h.matrixWorld, 0).normalize();
      v3b.setFromMatrixPosition(hv.h.matrixWorld);
      if (hv.side < 0) v3a.negate();
      hv.plane.setFromNormalAndCoplanarPoint(v3a, v3b);
    });
    // briciole
    if (crumbs && crumbs.material.opacity > 0) {
      const p = crumbs.geometry.attributes.position.array;
      for (let i = 0; i < p.length / 3; i++) {
        crumbVel[i * 3 + 1] -= 1.4 * dt;
        p[i * 3] += crumbVel[i * 3] * dt * 0.5;
        p[i * 3 + 1] += crumbVel[i * 3 + 1] * dt * 0.5;
        p[i * 3 + 2] += crumbVel[i * 3 + 2] * dt * 0.5;
      }
      crumbs.geometry.attributes.position.needsUpdate = true;
      crumbs.material.opacity = Math.max(0, crumbs.material.opacity - dt * 0.45);
    }
  } else if (showFeed) {
    setFov(fit.feedFov);
    const f = F.active ? F.sp : 0;
    const last = feedFrames[feedFrames.length - 1].mesh.position.z;
    const camZ = mix(fit.feedZ0, last + 1.6, eio(f) * 0.15 + f * 0.85);
    const sway = Math.sin(f * Math.PI * 4) * 0.18;
    const off = isMobile ? 0 : 0.25 * seg(f, 0.02, 0.12);
    camera.position.set(sway + off + ptr.sx * 0.12, ptr.sy * 0.1, camZ);
    camera.lookAt(sway * 0.4 + off, 0, camZ - 5);
    feedFrames.forEach((fr, i) => {
      const dz = camZ - fr.mesh.position.z;
      const near = isMobile ? 1.7 : 0.35, span = isMobile ? 1.0 : 0.9;
      fr.mesh.material.opacity = i === 0 && f < 0.02 ? 1 : clamp((dz - near) / span) * clamp((14 - dz) / 4);
      fr.mesh.rotation.y = fr.ry + Math.sin(t * 0.6 + i) * 0.03 + clamp(1.6 - dz) * fr.ry * 0.8;
      fr.mesh.position.y = fr.y + Math.sin(t * 0.8 + i * 1.7) * 0.03;
    });
  }
}

/* ------------------------------------------------------------------ 1 · HERO DOM */
const hero = $('#domanda');
const heroEls = {
  copy: $('.hero__copy'), labels: $$('.hl'), l1: $('.hero__line--1'), l2: $('.hero__line--2'), l3: $('.hero__line--3'),
  cue: $('.scrollcue'), words: $$('.world__word'), glow: $('.knife__glow'),
};
const drag = { on: false, off: 0 };
let heroLastSplit = -1;
function heroDom(t, ptr) {
  if (!H.active) return;
  const sp = H.sp;
  let s = 50;
  s += 14 * eio(seg(sp, 0.48, 0.58));
  s -= 28 * eio(seg(sp, 0.6, 0.72));
  s -= 36 * eio(seg(sp, 0.8, 0.96));
  const live = 1 - seg(sp, 0.76, 0.82);
  s += (ptr ? ptr.sx * 2.5 : 0) * live + drag.off * live;
  s = clamp(s, 0, 100);
  if (Math.abs(s - heroLastSplit) > 0.02) { hero.style.setProperty('--split', s.toFixed(2)); heroLastSplit = s; }
  navSplit(s);
  const c = seg(sp, 0.18, 0.28);
  heroEls.copy.style.opacity = 1 - c;
  heroEls.copy.style.transform = `translateY(${-60 * c}px)`;
  const lab = win(sp, 0.14, 0.22, 0.72, 0.78);
  heroEls.labels.forEach((el, i) => {
    el.style.opacity = lab;
    el.style.transform = `translateX(${(i ? 1 : -1) * 50 * (1 - lab)}px)`;
  });
  heroEls.l1.style.opacity = win(sp, 0.27, 0.31, 0.42, 0.46);
  heroEls.l2.style.opacity = win(sp, 0.47, 0.51, 0.6, 0.64);
  heroEls.l3.style.opacity = win(sp, 0.65, 0.69, 0.78, 0.82);
  [heroEls.l1, heroEls.l2, heroEls.l3].forEach((el) => { el.style.transform = `translate(-50%, ${(1 - Number(el.style.opacity)) * 18}px)`; });
  heroEls.cue.style.opacity = 1 - seg(sp, 0, 0.05);
  heroEls.words.forEach((w) => { w.style.scale = String(1 + sp * 0.12); });
}
if (!hasGL) gsap.ticker.add(() => { H.sp += (H.p - H.sp) * 0.12; heroDom(0, null); });

ScrollTrigger.create({
  trigger: hero, start: 'top top', end: 'bottom bottom',
  onUpdate: (self) => { H.p = self.progress; },
  onToggle: (self) => { H.active = self.isActive || self.progress < 0.5; },
  onLeave: () => { H.active = false; },
  onEnterBack: () => { H.active = true; },
});

// la linea si trascina: microinterazione sul manico del coltello
const grip = $('.knife__grip');
grip.addEventListener('pointerdown', (e) => {
  drag.on = true; drag.x0 = e.clientX; drag.base = drag.off;
  grip.setPointerCapture(e.pointerId);
  gsap.killTweensOf(drag);
});
grip.addEventListener('pointermove', (e) => {
  if (!drag.on) return;
  drag.off = clamp(drag.base + ((e.clientX - drag.x0) / innerWidth) * 100, -40, 40);
});
const release = () => { if (!drag.on) return; drag.on = false; gsap.to(drag, { off: 0, duration: 1.2, ease: 'elastic.out(1, 0.45)' }); };
grip.addEventListener('pointerup', release);
grip.addEventListener('pointercancel', release);

/* intro (wow entro 2 s) */
function intro() {
  if (reducedMotion) {
    H.cut = 1; H.drop = 1;
    return;
  }
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from('.world__word', { yPercent: 70, opacity: 0, duration: 1.1, stagger: 0.08 }, 0)
    .from('.hero__logo', { scale: 0.55, rotate: -7, opacity: 0, duration: 0.9, ease: 'back.out(2.2)' }, 0.05)
    .from(['.hero__kicker', '.hero__sub'], { y: 24, opacity: 0, duration: 0.8, stagger: 0.1 }, 0.25)
    .to(H, { drop: 1, duration: 0.85, ease: 'back.out(1.25)' }, 0.1)
    .fromTo('.knife', { scaleY: 0 }, { scaleY: 1, duration: 0.42, ease: 'power4.in' }, 0.55)
    .add(() => {
      burstCrumbs();
      gsap.fromTo(flash, { opacity: 0.55 }, { opacity: 0, duration: 0.6, ease: 'power2.out' });
      gsap.fromTo(heroEls.glow, { opacity: 1 }, { opacity: 0, duration: 1, ease: 'power2.out' });
      gsap.fromTo(H, { glow: 1 }, { glow: 0, duration: 0.9, ease: 'power2.out' });
    }, 0.97)
    .to(H, { cut: 1, duration: 1.1, ease: 'elastic.out(1, 0.55)' }, 0.97)
    .fromTo('.knife__grip', { scale: 0 }, { scale: 1, duration: 0.6, ease: 'back.out(3)' }, 1.1)
    .from('.scrollcue', { opacity: 0, y: 10, duration: 0.6 }, 1.3);
}

/* ------------------------------------------------------------------ 2 · TAGLIO */
const taglio = $('#taglio');
const taglioVideo = $('.taglio__video');
scrub(taglioVideo, taglio, { start: 'top top', end: () => '+=' + (taglio.offsetHeight - innerHeight) * 0.8 });
const ttChars = splitText($('.taglio__title .tt'), 'chars');
const callouts = $$('.callouts li');
const tlT = gsap.timeline({ scrollTrigger: { trigger: taglio, start: 'top top', end: 'bottom bottom', scrub: 0.6, onUpdate: (s) => navSplit(s.progress > 0.9 ? 50 : 0) } });
tlT.from(ttChars, { yPercent: 120, rotate: 10, duration: 0.1, stagger: 0.015, ease: 'back.out(2)' }, 0)
  .from('.taglio__meta', { y: 40, opacity: 0, duration: 0.08 }, 0.06)
  .to({}, { duration: 0.3 }, 0.1);
callouts.forEach((li, i) => {
  tlT.to(li, { opacity: 1, duration: 0.04 }, 0.42 + i * 0.05)
    .fromTo(li, { '--d': 0 }, { '--d': 1, duration: 0.05 }, 0.43 + i * 0.05);
});
tlT.to(['.taglio__copy', '.taglio__meta', '.callouts'], { opacity: 0, duration: 0.06 }, 0.82)
  .fromTo('.taglio__wipe', { clipPath: 'inset(0% 50% 0% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.12, ease: 'power3.inOut' }, 0.86)
  .to({}, { duration: 0.02 }, 0.98);

/* ------------------------------------------------------------------ 3 · MENÙ (pin) */
const menu = $('#menu');
const track = $('.menu__track');
const dishes = $$('.dish');
const mInfo = { name: $('.menu__name'), ing: $('.menu__ing'), all: $('.menu__all'), ghost: $('.menu__ghost'), idx: $('.menu__idx') };
$('.menu__tot').textContent = String(dishes.length).padStart(2, '0');
let mActive = -1;
const mp = { p: 0 };
function menuRender() {
  const p = mp.p;
  const w = dishes[0].offsetWidth;
  const first = dishes[0], lastD = dishes[dishes.length - 1];
  const x0 = innerWidth / 2 - (first.offsetLeft + first.offsetWidth / 2);
  const xN = innerWidth / 2 - (lastD.offsetLeft + lastD.offsetWidth / 2);
  const tp = eio(seg(p, 0.02, 0.88));
  const x = mix(x0, xN, tp);
  track.style.transform = `translate3d(${x}px, -50%, 0)`;
  const step = w + parseFloat(getComputedStyle(track).columnGap || 0);
  dishes.forEach((d) => {
    const cx = x + d.offsetLeft + d.offsetWidth / 2 - innerWidth / 2;
    const dd = cx / step;
    const a = Math.min(Math.abs(dd), 1.4);
    d.style.transform = `scale(${1.12 - 0.4 * Math.min(a, 1)}) rotate(${clamp(dd, -1, 1) * -5}deg)`;
    d.style.opacity = String(1 - 0.5 * Math.min(a, 1.2));
  });
  const idx = Math.round(tp * (dishes.length - 1));
  if (idx !== mActive) setDish(idx);
  const s = 50 + 50 * eio(seg(p, 0.92, 1));
  menu.style.setProperty('--split', s.toFixed(2));
  navSplit(s);
  const out = 1 - seg(p, 0.9, 0.96);
  mInfo.name.parentElement.style.opacity = out;
  track.style.opacity = out;
  mInfo.ghost.style.opacity = out;
  $('.menu__head').style.opacity = out;
}
function setDish(i) {
  const dir = i > mActive ? 1 : -1;
  mActive = i;
  const d = dishes[i];
  dishes.forEach((el, k) => el.classList.toggle('is-on', k === i));
  mInfo.name.textContent = d.dataset.name;
  mInfo.ing.textContent = d.dataset.ing;
  mInfo.all.textContent = d.dataset.all;
  mInfo.ghost.textContent = d.dataset.name;
  mInfo.idx.textContent = String(i + 1).padStart(2, '0');
  if (!reducedMotion) {
    gsap.fromTo(mInfo.name, { yPercent: 50 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'expo.out', overwrite: true });
    gsap.fromTo([mInfo.ing, mInfo.all], { y: 14 * dir, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, delay: 0.05, ease: 'expo.out', overwrite: true });
    gsap.fromTo(mInfo.ghost, { xPercent: -50 + 6 * dir }, { xPercent: -50, duration: 0.8, ease: 'expo.out', overwrite: true });
  }
}
gsap.set(mInfo.ghost, { xPercent: -50, yPercent: -50 });
gsap.timeline({ scrollTrigger: { trigger: menu, pin: true, start: 'top top', end: () => '+=' + innerHeight * 4.6, scrub: 0.7, invalidateOnRefresh: true } })
  .to(mp, { p: 1, ease: 'none', duration: 1, onUpdate: menuRender });
addEventListener('resize', () => requestAnimationFrame(menuRender));
// tilt 3D al puntatore sul panino attivo
if (!isMobile) {
  menu.addEventListener('pointermove', (e) => {
    const d = dishes[mActive];
    if (!d) return;
    const img = d.querySelector('img');
    if (!img) return;
    const rx = (e.clientY / innerHeight - 0.5) * -14, ry = (e.clientX / innerWidth - 0.5) * 18;
    gsap.to(img, { rotateX: rx, rotateY: ry, y: -10, duration: 0.6, ease: 'power3', transformPerspective: 900 });
  });
  menu.addEventListener('pointerleave', () => dishes.forEach((d) => { const i = d.querySelector('img'); if (i) gsap.to(i, { rotateX: 0, rotateY: 0, y: 0, duration: 0.8 }); }));
}

/* ------------------------------------------------------------------ 4 · CULETTO */
const cul = $('#culetto');
scrub($('.culetto__video'), cul, { start: 'top top', end: () => '+=' + (cul.offsetHeight - innerHeight) * 0.86 });
const mRow = $('.marquee__row');
let skew = 0;
const tlC = gsap.timeline({ scrollTrigger: { trigger: cul, start: 'top top', end: 'bottom bottom', scrub: 0.6, onUpdate: (s) => {
  navSplit(100);
  const v = clamp(s.getVelocity() / 3000, -1, 1);
  skew += (v * 12 - skew) * 0.2;
  mRow.style.transform = `translateX(${-s.progress * 38}%) skewX(${-skew}deg)`;
} } });
tlC.from('.culetto__ing', { y: 30, opacity: 0, duration: 0.08 }, 0.08)
  .from('.culetti li', { x: -40, opacity: 0, duration: 0.08, stagger: 0.06 }, 0.32)
  .to('.culetto__copy', { opacity: 0, y: -30, duration: 0.06 }, 0.84)
  .fromTo('.culetto__iris', { clipPath: 'circle(0% at 62% 50%)' }, { clipPath: 'circle(80% at 62% 50%)', duration: 0.12, ease: 'power3.in' }, 0.86)
  .to({}, { duration: 0.02 }, 0.98);

/* ------------------------------------------------------------------ 5 · GASTRONOMIA */
const gas = $('#gastronomia');
scrub($('.gastro__video'), gas, { start: 'top top', end: () => '+=' + (gas.offsetHeight - innerHeight) * 0.8 });
const gq = $$('.gq').map((el) => ({ el, words: splitText(el, 'words') }));
const gWin = [[0.02, 0.15, 0.2], [0.2, 0.36, 0.41], [0.41, 0.56, 0.61], [0.61, 0.74, 0.84]];
const gFrame = $('.gastro__frame'), gCopy = $('.gastro__copy');
let gP = 0;
function gastroRender(p) {
  gq.forEach((q, i) => {
    const [a, b, out] = gWin[i];
    const n = q.words.length;
    q.words.forEach((w, j) => {
      const k = seg(p, a + ((b - a) * j) / n * 0.8, a + ((b - a) * j) / n * 0.8 + (b - a) * 0.2);
      w.style.opacity = 0.08 + 0.92 * k;
      w.style.transform = `translateY(${(1 - k) * 0.5}em)`;
    });
    q.el.style.opacity = (1 - seg(p, out, out + 0.03)) * (p >= a - 0.01 ? 1 : 0);
  });
  gCopy.style.opacity = 1 - seg(p, 0.8, 0.85);
  const m = eio(seg(p, 0.82, 0.97));
  const hv = ((1 - FH) / 2) * 100 * m, sv = `calc(${50 * m}vw - ${(FH * 50 * 9) / 16 * m}vh)`;
  gFrame.style.clipPath = `inset(${hv}vh ${sv} ${hv}vh ${sv} round ${28 * m}px)`;
  gFrame.style.opacity = p > 0.985 && hasGL && feedFrames.length ? '0' : '1';
  F.pre = p > 0.975;
  navSplit(50);
}
ScrollTrigger.create({ trigger: gas, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { gP = s.progress; }, onLeaveBack: () => { F.pre = false; } });
gsap.ticker.add(() => { const t = gP; if (Math.abs(t - (gastroRender.last ?? -1)) > 0.0005) { gastroRender(t); gastroRender.last = t; } });

/* ------------------------------------------------------------------ 6 · FEED (Three.js) */
const feed = $('#feed');
const fcs = $$('.fc');
const countEl = $('.count');
const fmt = new Intl.NumberFormat('it-IT');
ScrollTrigger.create({
  trigger: feed, start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => { F.p = s.progress; },
  onToggle: (s) => { F.active = s.isActive; },
  onLeave: () => { F.done = true; },
  onEnterBack: () => { F.done = false; },
  onLeaveBack: () => { F.done = false; },
});
gsap.ticker.add(() => {
  const f = F.sp || F.p;
  fcs[0].style.opacity = win(f, 0.08, 0.13, 0.28, 0.32);
  fcs[1].style.opacity = win(f, 0.34, 0.39, 0.5, 0.54);
  fcs[2].style.opacity = win(f, 0.56, 0.61, 0.7, 0.74);
  fcs[3].style.opacity = seg(f, 0.78, 0.83);
  fcs.forEach((el) => { el.style.translate = `0 ${(1 - Number(el.style.opacity)) * 24}px`; });
  countEl.textContent = fmt.format(Math.round(4000000 * eout(seg(f, 0.8, 0.94))));
  if (F.active) navSplit(50);
});
if (!hasGL) gsap.ticker.add(() => { F.sp += (F.p - F.sp) * 0.15; });

// cuori che salgono mentre si scorre il feed
const hearts = $('.feed__hearts');
let lastHeart = 0;
if (!reducedMotion) {
  ScrollTrigger.create({ trigger: feed, start: 'top bottom', end: 'bottom top', onUpdate: (s) => {
    const now = performance.now();
    if (!F.active || now - lastHeart < 140 || Math.abs(s.getVelocity()) < 60) return;
    lastHeart = now;
    const h = document.createElement('i');
    h.className = 'heart';
    h.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path fill="currentColor" stroke="#000" stroke-width="1.5" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.6 4.5c2.1 0 3.5 1.2 4.4 2.6.9-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21z"/></svg>';
    h.style.setProperty('--dx', `${(Math.random() - 0.5) * 120}px`);
    h.style.setProperty('--r', `${(Math.random() - 0.5) * 60}deg`);
    hearts.appendChild(h);
    setTimeout(() => h.remove(), 2700);
  } });
}

const FEED = [
  { src: 'media/gastronomia-end.jpg', t: "L'Inizio di Tutto", s: 'Una piccola gastronomia locale' },
  { src: 'media/official/story-panino.jpg', t: 'Durante le pause', s: 'Video su TikTok, per gioco' },
  { src: 'media/feed-1.webp', t: 'Ogni giorno', s: 'Panini preparati con passione' },
  { card: 'media/official/p-donato.webp', bg: '#ff4f19', t: 'Donato', s: 'Crudo, burrata e crema di pistacchio' },
  { src: 'media/official/story-banco.jpg', t: 'Il Boom di TikTok', s: 'Una community di follower affezionati' },
  { src: 'media/official/story-duo.jpg', t: 'Una nuova avventura', s: "L'incontro con Steven" },
  { card: 'media/official/p-steven.webp', bg: '#1899f0', t: 'Steven', s: 'Mortadella, stracciatella e crema di basilico' },
  { src: 'media/official/s-napoli.jpg', t: 'Napoli', s: 'Via Pignasecca 29' },
  { src: 'media/feed-2.webp', t: 'Crea il tuo panino', s: 'Massimo 3 ingredienti' },
  { src: 'media/official/s-padova.jpg', t: 'Padova', s: 'Via del santo 64' },
  { card: 'media/brand/mascotte.webp', bg: '#fccb19', t: 'Con Mollica o Senza?', s: 'Dove la semplicità incontra il sorriso', mascot: true },
  { card: 'media/official/c-ammor.webp', bg: '#ff4f19', t: 'Culetto e ammor', s: 'Friarielli, provola, salsicce' },
  { src: 'media/official/s-milano.jpg', t: 'Milano', s: 'Piazza Armando Diaz 1' },
];
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function heartPath(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24);
  ctx.fill(new Path2D('M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.6 4.5c2.1 0 3.5 1.2 4.4 2.6.9-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21z'));
  ctx.restore();
}
async function frameCanvas(d, idx) {
  const W = 540, Hh = 960, R = 36;
  const c = document.createElement('canvas');
  c.width = W; c.height = Hh;
  const ctx = c.getContext('2d');
  rr(ctx, 0, 0, W, Hh, R);
  ctx.save(); ctx.clip();
  const img = await loadImg(d.src || d.card);
  if (d.card) {
    ctx.fillStyle = d.bg; ctx.fillRect(0, 0, W, Hh);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.font = '400 220px "Bebas Neue"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.22; ctx.fillText(d.mascot ? '?' : d.t.split(' ')[0].toUpperCase(), W / 2, Hh * 0.36); ctx.globalAlpha = 1;
    if (img) {
      const mw = d.mascot ? W * 0.86 : W * 1.05;
      const mh = (img.height / img.width) * mw;
      ctx.save(); ctx.translate(W / 2, Hh * (d.mascot ? 0.4 : 0.42)); ctx.rotate(d.mascot ? 0 : -0.14);
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 18;
      ctx.drawImage(img, -mw / 2, -mh / 2, mw, mh); ctx.restore();
    }
  } else if (img) {
    const s = Math.max(W / img.width, Hh / img.height);
    const iw = img.width * s, ih = img.height * s;
    ctx.drawImage(img, (W - iw) / 2, (Hh - ih) / 2, iw, ih);
  } else { ctx.fillStyle = '#222'; ctx.fillRect(0, 0, W, Hh); }
  if (idx > 0) {
    const g = ctx.createLinearGradient(0, Hh * 0.55, 0, Hh);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.78)');
    ctx.fillStyle = g; ctx.fillRect(0, Hh * 0.55, W, Hh * 0.45);
    // barre "storie" in alto
    for (let k = 0; k < 4; k++) { ctx.fillStyle = k <= idx % 4 ? '#fff' : 'rgba(255,255,255,.4)'; rr(ctx, 24 + k * 125, 22, 117, 5, 3); ctx.fill(); }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fccb19'; ctx.font = '400 64px "Bebas Neue"';
    ctx.fillText(d.t.toUpperCase(), 32, Hh - 120, W - 120);
    ctx.fillStyle = '#fff'; ctx.font = '600 25px Montserrat';
    wrap(ctx, d.s, 32, Hh - 78, W - 130, 31);
    // icone generiche
    ctx.fillStyle = '#fff';
    heartPath(ctx, W - 74, Hh - 300, 46);
    ctx.beginPath(); ctx.arc(W - 51, Hh - 208, 21, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - 72, Hh - 128); ctx.lineTo(W - 30, Hh - 146); ctx.lineTo(W - 46, Hh - 106); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  rr(ctx, 2.5, 2.5, W - 5, Hh - 5, R - 2); ctx.lineWidth = 5; ctx.strokeStyle = idx === 0 ? 'rgba(255,255,255,0)' : 'rgba(255,255,255,.9)'; ctx.stroke();
  return c;
}
function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  const lines = [];
  words.forEach((w) => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
  lines.push(line);
  const start = yy - (lines.length - 1) * lh * 0;
  lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, x, start + i * lh));
}
async function buildFeed() {
  if (!stage) return;
  try { await Promise.all([document.fonts.load('400 64px "Bebas Neue"'), document.fonts.load('600 25px Montserrat')]); } catch (e) { /* font di sistema */ }
  const geo = new THREE.PlaneGeometry(1, 1.7778);
  const list = isMobile ? FEED.filter((_, i) => i !== 9 && i !== 12) : FEED;
  const canvases = await Promise.all(list.map((d, i) => frameCanvas(d, i)));
  canvases.forEach((c, i) => {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }));
    const sgn = i % 2 ? 1 : -1;
    const x = i === 0 ? 0 : isMobile ? sgn * 0.34 : 0.85 + sgn * 0.62;
    const y = i === 0 ? 0 : (((i * 37) % 5) - 2) * 0.07;
    const ry = i === 0 ? 0 : -sgn * 0.3;
    m.position.set(x, y, -i * 2.3);
    m.rotation.set(0, ry, i === 0 ? 0 : sgn * 0.035);
    m.renderOrder = 100 - i;
    feedGroup.add(m);
    feedFrames.push({ mesh: m, ry, y });
  });
}

/* ------------------------------------------------------------------ 7 · SEDI (pin) */
const sedi = $('#sedi');
const sLis = $$('.sedi__list li');
const sImgs = $$('.sedi__photos img');
const yr = $('.yr');
let sActive = 0, zc = 10;
const sp7 = { p: 0 };
sLis[0].classList.add('is-on');
function setSede(i) {
  if (i === sActive) return;
  const dir = i > sActive ? 1 : -1;
  const prev = sActive;
  sActive = i;
  sLis.forEach((li, k) => li.classList.toggle('is-on', k === i));
  const li = sLis[i];
  if (!reducedMotion) {
    gsap.fromTo(li.querySelector('h3'), { yPercent: 60 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'expo.out', overwrite: true });
    gsap.fromTo(li.querySelectorAll('p, small'), { y: 16 * dir, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: 0.06, stagger: 0.05, ease: 'expo.out', overwrite: true });
  }
  const img = sImgs[i];
  img.style.zIndex = ++zc;
  gsap.fromTo(img, { clipPath: dir > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: reducedMotion ? 0 : 0.75, ease: 'expo.out', overwrite: true });
  const y = li.dataset.y;
  if (y !== sLis[prev].dataset.y) {
    if (reducedMotion) yr.textContent = y;
    else gsap.timeline().to(yr, { yPercent: -110 * dir, duration: 0.22, ease: 'power3.in' }).add(() => { yr.textContent = y; }).fromTo(yr, { yPercent: 110 * dir }, { yPercent: 0, duration: 0.5, ease: 'back.out(1.8)' });
  }
}
gsap.timeline({ scrollTrigger: { trigger: sedi, pin: true, start: 'top top', end: () => '+=' + innerHeight * 5.6, scrub: 0.5, onUpdate: () => navSplit(50) } })
  .to(sp7, { p: 1, ease: 'none', duration: 1, onUpdate: () => {
    const i = Math.min(sLis.length - 1, Math.floor(sp7.p * sLis.length * 0.999));
    setSede(i);
    $('.sedi__bar i').style.transform = `scaleX(${sp7.p})`;
    $('.sedi__photos').style.rotate = `${Math.sin(sp7.p * Math.PI * 4) * 2.5}deg`;
  } });
gsap.from('.sedi__title', { yPercent: 80, opacity: 0, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: sedi, start: 'top 70%' } });

/* ------------------------------------------------------------------ 8 · FINALE + SCELTA */
const fin = $('#finale');
scrub($('.finale__video'), fin, { start: 'top top', end: 'bottom bottom' });
gsap.timeline({ scrollTrigger: { trigger: fin, start: 'top 60%', end: 'top top', scrub: 0.6, onUpdate: () => navSplit(0) } })
  .from('.finale__logo', { scale: 0.6, rotate: -8, opacity: 0, ease: 'back.out(2)' });
const choice = $('#scegli');
const setChoice = (l, r, cx, nv) => { choice.style.setProperty('--cl', l); choice.style.setProperty('--cr', r); choice.style.setProperty('--cx', cx); navSplit(nv); };
$('.choice--con').addEventListener('mouseenter', () => setChoice('1.3fr', '.7fr', '65%', 65));
$('.choice--senza').addEventListener('mouseenter', () => setChoice('.7fr', '1.3fr', '35%', 35));
choice.addEventListener('mouseleave', () => setChoice('1fr', '1fr', '50%', 50));
ScrollTrigger.create({ trigger: choice, start: 'top 60%', end: 'bottom top', onEnter: () => navSplit(50), onEnterBack: () => navSplit(50) });
gsap.fromTo('.choice__row', { clipPath: 'inset(0% 50% 0% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: choice, start: 'top 95%', end: 'top 35%', scrub: 0.6 } });
gsap.from(['.choice__mascot', '.choice__q', '.choice__end .btn'], { y: 50, opacity: 0, duration: 1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.choice__end', start: 'top 85%' } });

autoReveal();

/* ------------------------------------------------------------------ BOOT */
boot([...texPromises, mediaReady(taglioVideo)], {
  onReady: () => {
    intro();
    buildFeed().then(() => ScrollTrigger.refresh());
    menuRender();
  },
});
