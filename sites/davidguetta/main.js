// David Guetta — v2
// Si apre sulla sua foto: le particelle la compongono, la foto si accende, poi con lo scroll si sgretola
// di nuovo in particelle che diventano il logo. Da lì si sciolgono in polvere mentre si legge e
// si ricompongono nei numeri della carriera (7, 14, 2, 1B, 55, 22, 6), nel Monolito e di nuovo nel logo.
// Tutta la tipografia gioca sugli assi variabili di Archivo (larghezza 62–125, peso 100–900).
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';

const lenis = smoothScroll();
customCursor();
autoReveal();

const root = document.documentElement;
const vh = () => window.innerHeight;

/* ------------------------------------------------------------------ */
/* NAV: anno corrente e avanzamento                                    */
/* ------------------------------------------------------------------ */
const navYear = document.querySelector('.nav__year');
gsap.to('.nav__progress b', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });
document.querySelectorAll('[data-year]').forEach((el) => {
  ScrollTrigger.create({
    trigger: el, start: 'top 55%', end: 'bottom 55%',
    onToggle: (self) => {
      if (!self.isActive || navYear.dataset.final === el.dataset.year) return;
      shuffle(navYear, 0.45, el.dataset.year);
    },
  });
});

/* ------------------------------------------------------------------ */
/* LETTER SHUFFLE (catalogo 046): le lettere si mescolano e si fermano */
/* ------------------------------------------------------------------ */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·/';
function shuffle(el, dur = 0.9, text = null) {
  const final = text || el.dataset.final || el.textContent;
  el.dataset.final = final;
  if (reducedMotion) { el.textContent = final; return; }
  const o = { p: 0 };
  gsap.to(o, {
    p: 1, duration: dur, ease: 'power2.out',
    onUpdate: () => {
      const n = Math.floor(o.p * final.length);
      let s = final.slice(0, n);
      for (let i = n; i < final.length; i++) s += final[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = s;
    },
    onComplete: () => { el.textContent = final; },
  });
}
document.querySelectorAll('[data-shuffle]').forEach((el) => {
  ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => shuffle(el) });
});

/* ------------------------------------------------------------------ */
/* MANIFESTO (catalogo 006): le parole si accendono con lo scroll      */
/* ------------------------------------------------------------------ */
document.querySelectorAll('[data-highlight]').forEach((el) => {
  const words = el.innerHTML.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="hw">${w}</span>`)).join('');
  el.innerHTML = words;
  if (reducedMotion) return;
  gsap.to(el.querySelectorAll('.hw'), {
    color: '#f4f4f1', stagger: 0.12, ease: 'none',
    scrollTrigger: { trigger: '#intro', start: 'top top', end: 'bottom bottom', scrub: 0.4 },
  });
});

/* ------------------------------------------------------------------ */
/* PAROLE CHE SI ALLARGANO: larghezza e peso seguono lo scroll          */
/* ------------------------------------------------------------------ */
document.querySelectorAll('[data-stretch]').forEach((el) => {
  const inSix = el.closest('#six');
  gsap.fromTo(el, { '--w': 62, '--g': 150 }, {
    '--w': 125, '--g': 900, ease: 'none',
    scrollTrigger: inSix
      ? { trigger: '#six', start: 'top 70%', end: 'top -40%', scrub: 0.5 }
      : { trigger: el, start: 'top 95%', end: 'top 30%', scrub: 0.5 },
  });
});

/* ------------------------------------------------------------------ */
/* ALBUM: la riga al centro dello schermo si allarga (anche su touch)  */
/* ------------------------------------------------------------------ */
const albums = gsap.utils.toArray('.album');
ScrollTrigger.create({
  trigger: '.albums__list', start: 'top bottom', end: 'bottom top',
  onUpdate: () => {
    const c = vh() * 0.5;
    let best = null, bd = Infinity;
    albums.forEach((a) => {
      const r = a.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - c);
      if (d < bd) { bd = d; best = a; }
    });
    albums.forEach((a) => a.classList.toggle('is-on', a === best && bd < vh() * 0.3));
  },
});

/* ------------------------------------------------------------------ */
/* SINGOLI (catalogo 024): due righe in direzioni opposte              */
/* ------------------------------------------------------------------ */
document.querySelectorAll('.hits__row').forEach((row) => {
  const dir = parseFloat(row.dataset.dir) || -1;
  gsap.fromTo(row, { xPercent: dir < 0 ? 0 : -30 }, {
    xPercent: dir < 0 ? -30 : 0, ease: 'none',
    scrollTrigger: { trigger: '.hits', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
  });
});

/* ------------------------------------------------------------------ */
/* FUTURE RAVE (catalogo 010): testo gigante in orizzontale            */
/* ------------------------------------------------------------------ */
const giant = document.querySelector('.rave__giant span');
if (giant) {
  gsap.to(giant, {
    x: () => -(giant.offsetWidth + 40), ease: 'none',
    scrollTrigger: { trigger: '.rave__scroll', start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
  });
}

/* ------------------------------------------------------------------ */
/* SEI: gli anni si accendono uno a uno                                */
/* ------------------------------------------------------------------ */
const years = gsap.utils.toArray('.six__years li');
ScrollTrigger.create({
  trigger: '#six', start: 'top top', end: 'bottom bottom',
  onUpdate: (self) => {
    const on = Math.min(years.length, Math.floor(self.progress * (years.length + 1.5)));
    years.forEach((li, i) => li.classList.toggle('is-on', i < on));
  },
});

/* ------------------------------------------------------------------ */
/* IL MOMENTO BLU: "I'm Good (Blue)"                                   */
/* ------------------------------------------------------------------ */
const wash = document.querySelector('.blue-wash');
ScrollTrigger.create({
  trigger: '#n55', endTrigger: '#n22', start: 'top 55%', end: 'bottom 45%',
  onToggle: (self) => gsap.to(wash, { opacity: self.isActive ? 1 : 0, duration: 0.9, ease: 'power2.inOut' }),
});

/* ------------------------------------------------------------------ */
/* BOTTONE MAGNETICO                                                   */
/* ------------------------------------------------------------------ */
document.querySelectorAll('[data-magnetic]').forEach((el) => {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    xTo((e.clientX - r.left - r.width / 2) * 0.35);
    yTo((e.clientY - r.top - r.height / 2) * 0.45);
  });
  el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
});

/* ------------------------------------------------------------------ */
/* PARTICELLE                                                          */
/* ------------------------------------------------------------------ */
const N = isMobile ? 14000 : 30000;

// la foto: versione da mostrare e mappa di luminanza (R) con la sagoma scontornata (A), stesse proporzioni
// (su mobile un ritaglio più verticale della stessa foto)
const PHOTO = isMobile
  ? { src: 'media/photo/guetta-m.jpg', lum: 'media/photo/guetta-m-lum.png', focus: [0.5, 0.45] }
  : { src: 'media/photo/guetta.jpg', lum: 'media/photo/guetta-lum.png', focus: [0.5, 0.42] };

// numeri casuali ripetibili: ricampionando la foto al resize le particelle restano dove erano
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// campiona i pixel pieni di un disegno su canvas e li porta nello spazio 3D (altezza o larghezza massima)
function sampleCanvas(draw, cw, ch, { maxW, maxH, depth = 0.12 }) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  draw(ctx, cw, ch);
  const data = ctx.getImageData(0, 0, cw, ch).data;
  const pts = [];
  let x0 = cw, x1 = 0, y0 = ch, y1 = 0;
  for (let y = 0; y < ch; y += 2) {
    for (let x = 0; x < cw; x += 2) {
      if (data[(y * cw + x) * 4 + 3] > 128) {
        pts.push(x, y);
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  const out = new Float32Array(N * 3);
  const count = pts.length / 2;
  if (!count) return out;
  const bw = x1 - x0 || 1, bh = y1 - y0 || 1;
  const k = Math.min(maxW / bw, maxH / bh);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  for (let i = 0; i < N; i++) {
    const j = ((Math.random() * count) | 0) * 2;
    out[i * 3] = (pts[j] - cx + Math.random() * 2) * k;
    out[i * 3 + 1] = -(pts[j + 1] - cy + Math.random() * 2) * k;
    out[i * 3 + 2] = (Math.random() - 0.5) * depth;
  }
  return out;
}

function textShape(str, size) {
  return sampleCanvas((ctx, w, h) => {
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if ('fontStretch' in ctx) ctx.fontStretch = 'expanded';
    ctx.font = '900 320px Archivo, "Arial Black", sans-serif';
    ctx.fillText(str, w / 2, h / 2 + 16);
  }, 900, 400, { maxW: size * 1.3, maxH: size });
}

function logoShape(img, width) {
  const cw = 1200, ch = Math.round(1200 * 1222 / 2191);
  return sampleCanvas((ctx) => ctx.drawImage(img, 0, 0, cw, ch), cw, ch, { maxW: width, maxH: width, depth: 0.2 });
}

// la foto in punti: la densità segue la luce, solo dentro la sagoma; le zone chiare stanno un po' più avanti
function photoShape(lumData, lw, lh, fit) {
  const out = new Float32Array(N * 3);
  const { w, h, ox, oy, u0, u1, v0, v1 } = fit;
  const xa = Math.max(0, Math.floor(u0 * lw)), xb = Math.min(lw, Math.ceil(u1 * lw));
  const ya = Math.max(0, Math.floor(v0 * lh)), yb = Math.min(lh, Math.ceil(v1 * lh));
  const idx = [], cum = [];
  let tot = 0;
  for (let y = ya; y < yb; y++) {
    for (let x = xa; x < xb; x++) {
      const o = (y * lw + x) * 4;
      const m = lumData[o + 3] / 255;
      if (m < 0.2) continue;
      const l = lumData[o] / 255;
      tot += m * (0.1 + Math.pow(l, 1.35));
      idx.push(y * lw + x); cum.push(tot);
    }
  }
  if (!tot) return out;
  const r = rng(1967);
  for (let i = 0; i < N; i++) {
    const t = r() * tot;
    let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < t) lo = mid + 1; else hi = mid; }
    const k = idx[lo], px = k % lw, py = (k / lw) | 0;
    const l = lumData[k * 4] / 255;
    out[i * 3] = ((px + r()) / lw - 0.5) * w + ox;
    out[i * 3 + 1] = (0.5 - (py + r()) / lh) * h + oy;
    out[i * 3 + 2] = (r() - 0.5) * 0.12 + l * 0.3;
  }
  return out;
}

// polvere: campo ampio e profondo, letto come fondo mentre si legge
function fieldShape() {
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    out[i * 3] = (Math.random() - 0.5) * 20;
    out[i * 3 + 1] = (Math.random() - 0.5) * 12;
    out[i * 3 + 2] = -Math.random() * 9 + 2;
  }
  return out;
}

// Monolito: lastra alta, spigoli più densi della superficie
function monolithShape() {
  const out = new Float32Array(N * 3);
  const W = 0.62, H = 2.3, D = 0.16;
  for (let i = 0; i < N; i++) {
    let x, y, z = (Math.random() - 0.5) * D * 2;
    if (Math.random() < 0.55) {
      // spigoli
      const e = Math.random();
      if (e < 0.5) { x = Math.random() < 0.5 ? -W : W; y = (Math.random() * 2 - 1) * H; }
      else { y = Math.random() < 0.5 ? -H : H; x = (Math.random() * 2 - 1) * W; }
      x += (Math.random() - 0.5) * 0.03; y += (Math.random() - 0.5) * 0.03;
    } else {
      x = (Math.random() * 2 - 1) * W; y = (Math.random() * 2 - 1) * H;
    }
    out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
  }
  return out;
}

// rumore condiviso da foto e particelle: lo stesso punto si spegne nella foto e si accende nei punti
const NOISE = /* glsl */`
  uniform vec2 uPlane;
  uniform vec2 uPlaneOff;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  // soglia per un punto del piano della foto (coordinate locali al gruppo): rumore + discesa dall'alto
  float crumble(vec2 p) {
    vec2 q = (p - uPlaneOff) / uPlane;
    float n = 0.62 * vnoise(p * 1.6) + 0.38 * vnoise(p * 5.3);
    return clamp(mix(n, 0.5 - q.y, 0.42), 0.0, 1.0);
  }
`;

const VERT = NOISE + /* glsl */`
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec4 aRnd;
  uniform float uMix, uTime, uScatter, uSize, uPR, uAlpha, uAlphaFrom, uAlphaTo, uReveal;
  uniform vec3 uMouse;
  varying float vAlpha;
  void main() {
    float d = aRnd.x * 0.35;
    float m = clamp((uMix - d) / 0.65, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 p = mix(aFrom, aTo, m);
    // a metà passaggio le particelle si aprono e si richiudono
    float burst = sin(3.14159 * m) + uScatter;
    vec3 dir = normalize(vec3(aRnd.y - 0.5, aRnd.z - 0.5, aRnd.w - 0.5) + 1e-4);
    p += dir * burst * (0.8 + aRnd.w * 2.2);
    // respiro
    p += vec3(sin(uTime * 0.6 + aRnd.y * 40.0), cos(uTime * 0.5 + aRnd.z * 40.0), sin(uTime * 0.4 + aRnd.x * 30.0)) * (0.006 + 0.04 * burst);
    // il puntatore (o il dito) le scosta
    vec2 dm = p.xy - uMouse.xy;
    float dl = length(dm);
    float push = (1.0 - smoothstep(0.0, 0.9, dl)) * uMouse.z;
    p.xy += normalize(dm + 1e-4) * push * 0.42;
    p.z += push * 0.6;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPR * (0.8 + aRnd.x * 0.45) * (10.0 / -mv.z);
    float a = mix(uAlphaFrom, uAlphaTo, m);
    vAlpha = uAlpha * a * (0.72 + 0.28 * aRnd.w) * (1.0 - 0.35 * clamp(burst, 0.0, 1.0));
    // sulla foto i punti si accendono dove la foto si sgretola (uReveal = 1 fuori dalla foto)
    float th = uReveal * 1.24 - 0.12;
    vAlpha *= smoothstep(crumble(aFrom.xy) - 0.02, crumble(aFrom.xy) + 0.06, th);
  }
`;
const FRAG = /* glsl */`
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float a = smoothstep(0.5, 0.05, r);
    gl_FragColor = vec4(uColor, a * vAlpha);
  }
`;

const PLANE_VERT = /* glsl */`
  varying vec2 vUv;
  varying vec2 vPos;
  void main() {
    vUv = uv;
    vec4 wp = vec4(position, 1.0);
    vPos = (modelMatrix * wp).xy;
    gl_Position = projectionMatrix * modelViewMatrix * wp;
  }
`;
const PLANE_FRAG = NOISE + /* glsl */`
  uniform sampler2D uMap;
  uniform float uReveal, uLight;
  varying vec2 vUv;
  varying vec2 vPos;
  void main() {
    vec3 c = texture2D(uMap, vUv).rgb * uLight;
    float th = uReveal * 1.24 - 0.12;
    float n = crumble(vPos);
    float keep = 1.0 - smoothstep(n - 0.04, n + 0.02, th);
    // sul bordo che si sgretola, una linea di luce
    float edge = (1.0 - smoothstep(0.0, 0.05, abs(th - n))) * step(0.001, uReveal) * step(uReveal, 0.999);
    c += vec3(edge * 0.55) * keep;
    // bordi sfumati (su mobile la foto è più bassa dello schermo)
    float fe = smoothstep(0.0, 0.07, vUv.y) * smoothstep(1.0, 0.93, vUv.y) * smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x);
    gl_FragColor = vec4(c, keep * fe);
  }
`;

function buildScene(logoImg, photoImg, lumImg) {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 10], toneMapping: THREE.NoToneMapping });
  const { scene, camera, renderer } = stage;
  const M = isMobile;

  // forme (indice → significato)
  const logoW = M ? 2.7 : 6.4;
  const numH = M ? 1.6 : 3.0;
  // la foto copre lo schermo (su mobile, in verticale, si adatta alla larghezza e sfuma sopra e sotto)
  const lcv = document.createElement('canvas'); lcv.width = lumImg.naturalWidth; lcv.height = lumImg.naturalHeight;
  const lctx = lcv.getContext('2d', { willReadFrequently: true });
  lctx.drawImage(lumImg, 0, 0);
  const lumData = lctx.getImageData(0, 0, lcv.width, lcv.height).data;
  const PA = photoImg.naturalWidth / photoImg.naturalHeight;
  function photoFit() {
    const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visW = visH * camera.aspect;
    let w, h;
    if (camera.aspect < 1.2 && PA > camera.aspect * 1.25) { w = visW * 1.12; h = w / PA; }
    else if (visW / visH > PA) { w = visW * 1.06; h = w / PA; }
    else { h = visH * 1.06; w = h * PA; }
    const [fx, fy] = PHOTO.focus;
    const mx = Math.max(0, (w - visW) / 2), my = Math.max(0, (h - visH) / 2);
    const ox = THREE.MathUtils.clamp((0.5 - fx) * w, -mx, mx);
    const oy = THREE.MathUtils.clamp((fy - 0.5) * h, -my, my);
    // porzione visibile della foto (in uv, v verso il basso)
    const u0 = (-visW / 2 - ox) / w + 0.5, u1 = (visW / 2 - ox) / w + 0.5;
    const v0 = 0.5 - (visH / 2 - oy) / h, v1 = 0.5 - (-visH / 2 - oy) / h;
    return { w, h, ox, oy, u0, u1, v0, v1 };
  }
  let fit = photoFit();

  const shapes = [
    photoShape(lumData, lcv.width, lcv.height, fit), // 0 foto
    logoShape(logoImg, logoW),     // 1 logo
    fieldShape(),                  // 2 polvere
    textShape('7', numH),          // 3 album
    textShape('14', numH),         // 4 settimane al n. 1
    textShape('2', numH),          // 5 Grammy
    textShape('1B', numH),         // 6 stream di Titanium
    textShape('55', numH),         // 7 settimane al n. 1 (Blue)
    textShape('22', numH),         // 8 paesi
    textShape('6', numH * 1.2),    // 9 sei titoli
    monolithShape(),               // 10 Monolito
  ];
  // posizione, scala, opacità per forma (desktop / mobile)
  const NX = M ? 0 : 2.5, NY = M ? 1.25 : 0.1;
  const layout = [
    { x: 0, y: 0, s: 1, a: M ? 0.85 : 0.75 },
    { x: 0, y: M ? 0.35 : 0.1, s: 1, a: 1 },
    { x: 0, y: 0, s: 1, a: 0.32 },
    { x: M ? 0.7 : 3.1, y: M ? 1.5 : 0, s: M ? 0.8 : 1.15, a: M ? 0.55 : 0.9 },
    { x: NX, y: NY, s: 1, a: 1 },
    { x: NX, y: NY, s: 1, a: 1 },
    { x: NX, y: NY, s: 1, a: 1 },
    { x: NX, y: NY, s: 1, a: 1 },
    { x: NX, y: NY, s: 1, a: 1 },
    { x: M ? 0.5 : 2.9, y: M ? 1.1 : 0.2, s: 1, a: 1 },
    { x: M ? 0.9 : 2.9, y: M ? 1.0 : 0, s: M ? 0.55 : 1, a: 0.95 },
  ];

  const geo = new THREE.BufferGeometry();
  const from = new Float32Array(shapes[0]);
  const to = new Float32Array(shapes[0]);
  const rnd = new Float32Array(N * 4);
  for (let i = 0; i < N * 4; i++) rnd[i] = Math.random();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(shapes[0]), 3));
  const aFrom = new THREE.BufferAttribute(from, 3); aFrom.setUsage(THREE.DynamicDrawUsage);
  const aTo = new THREE.BufferAttribute(to, 3); aTo.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aFrom', aFrom);
  geo.setAttribute('aTo', aTo);
  geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));

  const uniforms = {
    uMix: { value: 0 }, uTime: { value: 0 }, uScatter: { value: reducedMotion ? 0 : 2.6 },
    uSize: { value: M ? 2.2 : 2.6 }, uPR: { value: renderer.getPixelRatio() },
    uAlpha: { value: 1 }, uAlphaFrom: { value: 1 }, uAlphaTo: { value: 1 },
    uMouse: { value: new THREE.Vector3(99, 99, 0) }, uColor: { value: new THREE.Color(0xf4f4f1) },
    uReveal: { value: 1 }, uPlane: { value: new THREE.Vector2(fit.w, fit.h) }, uPlaneOff: { value: new THREE.Vector2(fit.ox, fit.oy) },
  };
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  const group = new THREE.Group();

  // la foto vera, sotto le particelle, nello stesso spazio
  const tex = new THREE.Texture(photoImg);
  tex.colorSpace = THREE.NoColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const planeU = { uMap: { value: tex }, uReveal: { value: 1 }, uLight: { value: 1 }, uPlane: uniforms.uPlane, uPlaneOff: uniforms.uPlaneOff };
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    vertexShader: PLANE_VERT, fragmentShader: PLANE_FRAG, uniforms: planeU, transparent: true, depthWrite: false, depthTest: false,
  }));
  plane.renderOrder = -1;
  const placePlane = () => { plane.scale.set(fit.w, fit.h, 1); plane.position.set(fit.ox, fit.oy, 0); uniforms.uPlane.value.set(fit.w, fit.h); uniforms.uPlaneOff.value.set(fit.ox, fit.oy); };
  placePlane();
  group.add(plane);
  group.add(points);
  scene.add(group);

  // sezione → forma: la forma resta ferma per quasi tutta la sezione e cambia nel passaggio
  const plan = [
    // su mobile il 7 e il Monolito coprirebbero il testo: lì resta la polvere
    ['#hero', 0], ['#mark', 1], ['#intro', 2], ['#paris', 2], ['#albums', M ? 2 : 3], ['#hits', 2],
    ['#n14', 4], ['#n2', 5], ['#n1b', 6], ['#n55', 7], ['#n22', 8],
    ['#rave', 2], ['#six', 9], ['#now', M ? 2 : 10], ['#outro', 1],
  ].map(([sel, k]) => ({ el: document.querySelector(sel), k }));
  let marks = [];
  function measure() {
    const y0 = window.scrollY;
    marks = plan.map(({ el, k }) => {
      const r = el.getBoundingClientRect();
      const top = r.top + y0, bottom = r.bottom + y0;
      let a = top - vh() * 0.35, b = bottom - vh() * 0.75;
      if (b < a) { a = b = (top + bottom) / 2 - vh() * 0.55; }
      return { a, b, k };
    });
    marks[0].a = -1e9;
  }
  measure();
  ScrollTrigger.addEventListener('refresh', measure);

  function stateAt(y) {
    for (let i = 0; i < marks.length - 1; i++) {
      const m = marks[i], n = marks[i + 1];
      if (y <= m.b) return [m.k, m.k, 0];
      if (y < n.a) {
        const f = (y - m.b) / Math.max(1, n.a - m.b);
        return [m.k, n.k, f];
      }
    }
    const l = marks[marks.length - 1];
    return [l.k, l.k, 0];
  }

  // il puntatore: punto sul piano z = 0, portato nello spazio del gruppo
  const ndc = new THREE.Vector2(), ray = new THREE.Raycaster(), zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3(), mouseLocal = new THREE.Vector3(99, 99, 0);
  let lastMove = -10, strength = 0, clock = 0;
  const onPoint = (x, y) => {
    ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    lastMove = clock;
  };
  window.addEventListener('pointermove', (e) => onPoint(e.clientX, e.clientY), { passive: true });
  window.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) onPoint(t.clientX, t.clientY); }, { passive: true });

  let pair = '';
  const introD = { v: 1 };
  const gPos = new THREE.Vector3();
  stage.onFrame((t, dt, ptr) => {
    clock = t;
    const y = lenis ? lenis.scroll : window.scrollY;
    const [ka, kb, f] = stateAt(y);

    // cambio di coppia: si ricaricano solo i due buffer (nessun salto: avviene a miscela 0 o 1)
    const key = `${ka}-${kb}`;
    if (key !== pair) {
      pair = key;
      from.set(shapes[ka]); to.set(shapes[kb]);
      aFrom.needsUpdate = true; aTo.needsUpdate = true;
    }
    uniforms.uMix.value = f;
    uniforms.uTime.value = t;

    // la foto: si accende all'avvio, poi lo scroll la sgretola nella prima metà dell'hero
    const onPhoto = ka === 0;
    const scrollD = THREE.MathUtils.clamp(y / (vh() * 0.85), 0, 1);
    const d = onPhoto ? Math.max(scrollD, introD.v) : 1;
    uniforms.uReveal.value = onPhoto ? d : 1;
    planeU.uReveal.value = d;
    plane.visible = onPhoto && d < 1;
    const photoOn = plane.visible ? 1 - d : 0;
    uniforms.uAlphaFrom.value = layout[ka].a;
    uniforms.uAlphaTo.value = layout[kb].a;

    // gruppo: posizione interpolata + leggera parallasse del puntatore
    const la = layout[ka], lb = layout[kb];
    const e = f * f * (3 - 2 * f);
    gPos.set(la.x + (lb.x - la.x) * e, la.y + (lb.y - la.y) * e, 0);
    group.position.lerp(gPos, 0.1);
    const s = la.s + (lb.s - la.s) * e;
    group.scale.setScalar(group.scale.x + (s - group.scale.x) * 0.1);
    // finché si vede la foto la parallasse resta minima, per non scoprirne i bordi
    const par = 1 - photoOn * 0.88;
    group.rotation.y += (ptr.sx * 0.22 * par - group.rotation.y) * 0.06;
    group.rotation.x += (-ptr.sy * 0.12 * par - group.rotation.x) * 0.06;

    // il puntatore si spegne da solo dopo un secondo e mezzo fermo
    const target = t - lastMove < 1.5 ? 1 : 0;
    strength += (target - strength) * 0.08;
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(zPlane, hit)) {
      mouseLocal.copy(hit); group.worldToLocal(mouseLocal);
      uniforms.uMouse.value.set(mouseLocal.x, mouseLocal.y, reducedMotion ? 0 : strength);
    }
  });

  // al resize si ricalcola l'inquadratura della foto (solo se cambia davvero, non per la barra del browser)
  let lastW = window.innerWidth, lastH = window.innerHeight;
  stage.onResize(() => {
    uniforms.uPR.value = renderer.getPixelRatio();
    const W = window.innerWidth, H = window.innerHeight;
    if (W === lastW && Math.abs(H - lastH) < H * 0.18) return;
    lastW = W; lastH = H;
    fit = photoFit(); placePlane();
    shapes[0] = photoShape(lumData, lcv.width, lcv.height, fit);
    pair = '';
  });

  return {
    // avvio: le particelle arrivano e compongono la foto, poi la foto si accende sotto di loro
    intro() {
      if (reducedMotion) { introD.v = 0; uniforms.uScatter.value = 0; return; }
      gsap.to(uniforms.uScatter, { value: 0, duration: 2.6, ease: 'expo.out', delay: 0.1 });
      gsap.fromTo(planeU.uLight, { value: 0.6 }, { value: 1, duration: 3, ease: 'power2.out', delay: 1.2 });
      gsap.to(introD, { v: 0, duration: 2.2, ease: 'power2.inOut', delay: 1.3 });
    },
  };
}

/* ------------------------------------------------------------------ */
/* AVVIO                                                               */
/* ------------------------------------------------------------------ */
const heroIns = document.querySelectorAll('[data-hero-in]');
gsap.to('.hero__scroll', { autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: '+=180', scrub: true } });
// la riga in basso dell'hero se ne va prima che la foto diventi logo
gsap.fromTo('.hero__foot > span:first-child, .hero__credit', { opacity: 1 }, { opacity: 0, ease: 'none', immediateRender: false,
  scrollTrigger: { trigger: '#hero', start: () => `top+=${vh() * 0.75} top`, end: () => `top+=${vh() * 1.05} top`, scrub: true, invalidateOnRefresh: true } });
if (!reducedMotion) gsap.set(heroIns, { opacity: 0, y: 16 });

const logoImg = new Image();
logoImg.src = 'media/brand/logo.svg';
const logoReady = logoImg.decode().catch(() => {});
const fontReady = document.fonts ? document.fonts.load('900 320px Archivo').catch(() => {}) : Promise.resolve();

const photoImg = new Image();
photoImg.src = PHOTO.src;
const lumImg = new Image();
lumImg.src = PHOTO.lum;
const photoReady = Promise.all([photoImg.decode(), lumImg.decode()]).catch(() => {});

let scene3d = null;
const sceneReady = Promise.all([logoReady, fontReady, photoReady]).then(() => {
  if (!webglAvailable() || !photoImg.naturalWidth || !lumImg.naturalWidth) { noWebGLFallback(); return; }
  try { scene3d = buildScene(logoImg, photoImg, lumImg); } catch (err) { console.warn('WebGL non disponibile', err); noWebGLFallback(); }
});

boot([sceneReady], {
  onReady: () => {
    if (scene3d) scene3d.intro();
    if (!reducedMotion) gsap.to(heroIns, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12, delay: 0.9 });
  },
});
