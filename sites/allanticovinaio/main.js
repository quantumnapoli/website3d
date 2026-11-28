// All'Antico Vinaio — LA SCHIACCIATA
// La crosta è un terreno 3D (displacement dalla texture generata), la camera ci vola sopra,
// poi un taglio di luce apre la schiacciata e la camera scende fra gli strati.
import {
  THREE, gsap, ScrollTrigger, smoothScroll, boot, webglAvailable, noWebGLFallback,
  customCursor, isMobile, reducedMotion, mediaReady,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const lenis = smoothScroll();
customCursor();
const hasGL = webglAvailable();
if (!hasGL) noWebGLFallback();

/* ------------------------------------------------------------------ testo */
function splitChars(el) {
  const text = el.textContent;
  el.textContent = '';
  const out = [];
  text.split(/(\s+)/).forEach((w) => {
    if (/^\s+$/.test(w)) { el.appendChild(document.createTextNode(' ')); return; }
    const wd = document.createElement('span');
    wd.className = 'wd';
    wd.setAttribute('aria-hidden', 'true');
    [...w].forEach((ch) => {
      const c = document.createElement('span');
      c.className = 'ch';
      c.textContent = ch;
      wd.appendChild(c);
      out.push(c);
    });
    el.appendChild(wd);
  });
  return out;
}
const heroTitle = $('.terra__title');
heroTitle.setAttribute('aria-label', "All'Antico Vinaio — Bada come la fuma");
const heroChars = $$('[data-chars]').flatMap(splitChars);
const fumaTitle = $('[data-chars-fuma]');
fumaTitle.setAttribute('aria-label', fumaTitle.textContent);
const fumaChars = splitChars(fumaTitle);

/**
 * "schiaccia" un elemento tipografico: scaleY e larghezza legati a t (0 alto/stretto, 1 schiacciato/largo).
 * Prima animava l'asse wdth di Archivo (font-stretch), che ricalcola layout e shaping a ogni frame su testi enormi:
 * ora il font resta fisso alla larghezza finale (`to`) e la "strettezza" iniziale è un scaleX equivalente,
 * misurato una volta sola sul font vero (solo transform, nessun layout durante lo scroll).
 */
const wdthRatio = (() => {
  const cache = new Map();
  let probe = null;
  return (from, to) => {
    const key = `${from}|${to}`;
    if (cache.has(key)) return cache.get(key);
    if (!probe) {
      probe = document.createElement('span');
      probe.textContent = 'SCHIACCIATA OLIO SALE 1989';
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;font:900 100px/1 Archivo,system-ui,sans-serif;';
      document.body.appendChild(probe);
    }
    probe.style.fontStretch = `${from}%`; const a = probe.getBoundingClientRect().width;
    probe.style.fontStretch = `${to}%`; const b = probe.getBoundingClientRect().width;
    const r = a > 0 && b > 0 ? clamp(a / b, 0.3, 1) : from / to;
    if (document.fonts && document.fonts.status === 'loaded') cache.set(key, r);
    return r;
  };
})();
function squashTo(el, t, { from = 62, to = 125, sy0 = 1.55, sy1 = 1 } = {}) {
  if (el.__sqTo !== to) { el.__sqTo = to; el.style.fontStretch = `${to}%`; }
  const sx = lerp(wdthRatio(from, to), 1, t).toFixed(3);
  const sy = lerp(sy0, sy1, t).toFixed(3);
  const tr = `scale(${sx}, ${sy})`;
  if (el.__sq !== tr) { el.__sq = tr; el.style.transform = tr; }
}
/** opacity scritta solo quando cambia (evita invalidazioni di stile inutili a ogni frame) */
function setOp(el, v) {
  const s = v.toFixed(3);
  if (el.__op !== s) { el.__op = s; el.style.opacity = s; }
}
function setTr(el, tr) { if (el.__tr !== tr) { el.__tr = tr; el.style.transform = tr; } }

/* ------------------------------------------------------------------ loader */
const loaderWord = $('.loader__word span');
loaderWord.style.fontStretch = '125%';
gsap.fromTo(loaderWord, { scaleY: 1.5, scaleX: 0.55 }, { scaleY: 0.62, scaleX: 1, duration: 2.2, ease: 'power2.inOut' });

/* ------------------------------------------------------------------ nav & progresso */
gsap.to('.progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true } });
const navLinks = $$('.nav__links a');
['terra', 'taglio', 'forno', 'storia', 'menu', 'mondo'].forEach((id, i) => {
  ScrollTrigger.create({
    trigger: `#${id}`, start: 'top 50%', end: 'bottom 50%',
    onToggle: (s) => { if (s.isActive) navLinks.forEach((a, k) => a.classList.toggle('is-active', k === i)); },
  });
});

/* =================================================================== 3D */
const W = 16, D = 24, T = 1.35, RX = 2, RZ = 3, AMP = 0.3, BIG = 0.14, RZS = 6.5, CORNER = 1.4;
const P = { terra: 0, taglio: 0, forno: 0, intro: reducedMotion ? 1 : 0 };
const S = { terra: 0, taglio: 0 };
let gl = null;

const GLSL_COMMON = /* glsl */`
  uniform sampler2D uNrm; // RG = normale (x,z) del rilievo della texture, B = altezza: un solo fetch per frammento
  uniform float uTime, uMood, uShift, uCutZ, uSeam, uFog;
  uniform vec3 uSunDir;
  const float W = ${W.toFixed(1)}, D = ${D.toFixed(1)}, T = ${T.toFixed(2)}, RX = ${RX.toFixed(1)}, RZ = ${RZ.toFixed(1)};
  const float AMP = ${AMP.toFixed(2)}, BIG = ${BIG.toFixed(2)}, CORNER = ${CORNER.toFixed(2)};
  vec2 hUV(vec2 p) { return vec2((p.x + W * 0.5) / W * RX, (p.y + D * 0.5) / D * RZ); }
  float bigH(vec2 p) { return sin(p.x * 0.42 + 0.6) * cos(p.y * 0.31 - 0.4) * 0.6 + sin(p.x * 0.17 - p.y * 0.23 + 1.3) * 0.4; }
  float edgeK(vec2 p) {
    vec2 b = vec2(W, D) * 0.5;
    vec2 q = abs(p) - b + CORNER;
    float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - CORNER;
    return clamp(-sd / 1.1, 0.0, 1.0);
  }
  float topH(vec2 p) { return texture2D(uNrm, hUV(p)).b * AMP + bigH(p) * BIG; }
  float H(vec2 p) {
    float e = edgeK(p);
    float prof = 1.0 - (1.0 - e) * (1.0 - e);
    return mix(-T, topH(p), prof);
  }
  vec3 skyCol(vec3 dir) {
    vec3 hor = mix(vec3(1.0, 0.62, 0.32), vec3(0.16, 0.035, 0.06), uMood);
    vec3 mid = mix(vec3(0.62, 0.16, 0.2), vec3(0.06, 0.015, 0.03), uMood);
    vec3 zen = mix(vec3(0.12, 0.03, 0.06), vec3(0.03, 0.008, 0.016), uMood);
    float t = dir.y;
    vec3 c = mix(hor, mid, smoothstep(-0.02, 0.16, t));
    c = mix(c, zen, smoothstep(0.16, 0.6, t));
    float s = max(dot(dir, normalize(vec3(0.0, 0.06, -1.0))), 0.0);
    c += vec3(1.0, 0.7, 0.4) * (pow(s, 600.0) * 10.0 + pow(s, 14.0) * 0.5) * (1.0 - uMood);
    c = mix(c, c * 0.35, smoothstep(0.0, -0.25, t));
    return c;
  }
`;

const TERRAIN_VERT = /* glsl */`
  ${GLSL_COMMON}
  uniform float uSide;
  varying vec2 vP;
  varying vec3 vW;
  void main() {
    vec2 p = vec2(position.x * uSide, position.z);
    float h = H(p);
    vec3 wp = vec3(p.x + uSide * uShift, h, p.y);
    vP = p; vW = wp;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  }
`;
const TERRAIN_FRAG = /* glsl */`
  ${GLSL_COMMON}
  uniform sampler2D uColor;
  varying vec2 vP;
  varying vec3 vW;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec2 p = vP;
    vec2 uv = hUV(p);
    vec4 nh = texture2D(uNrm, uv);
    float ht = nh.b;
    // normal map precalcolata (MirroredRepeat: nelle piastrelle specchiate il gradiente cambia segno)
    vec2 sg = 1.0 - 2.0 * mod(floor(uv), 2.0);
    vec2 nxz = (nh.rg * 2.0 - 1.0) * sg;
    vec2 gTex = -nxz / sqrt(max(1.0 - dot(nxz, nxz), 0.02));
    // gradiente analitico del rilievo largo e del bordo arrotondato
    float a1 = p.x * 0.42 + 0.6, b1 = p.y * 0.31 - 0.4, c1 = p.x * 0.17 - p.y * 0.23 + 1.3;
    float cc = cos(c1);
    vec2 gBig = vec2(0.252 * cos(a1) * cos(b1) + 0.068 * cc, -0.186 * sin(a1) * sin(b1) - 0.092 * cc);
    float top = ht * AMP + (sin(a1) * cos(b1) * 0.6 + sin(c1) * 0.4) * BIG;
    float e = edgeK(p);
    vec2 gE = vec2(0.0);
    if (e > 0.0 && e < 1.0) {
      vec2 q = abs(p) - vec2(W, D) * 0.5 + CORNER;
      vec2 m = max(q, 0.0);
      float lm = length(m);
      vec2 gs = lm > 0.0 ? m / lm : (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
      gE = -gs * sign(p) / 1.1;
    }
    float om = 1.0 - e;
    vec2 gH = (1.0 - om * om) * (gTex + gBig * BIG) + (top + T) * 2.0 * om * gE;
    vec3 n = normalize(vec3(-gH.x, 1.0, -gH.y));
    vec3 V = normalize(cameraPosition - vW);
    vec3 alb = texture2D(uColor, uv).rgb;
    // dettaglio ravvicinato: stessa crosta a frequenza più alta (micro-struttura e bolle)
    vec3 det = texture2D(uColor, uv * 5.3 + 0.37).rgb;
    float dl = dot(det, vec3(0.3, 0.59, 0.11));
    float near = 1.0 - smoothstep(1.5, 7.0, length(vW - cameraPosition));
    alb *= mix(1.0, clamp(dl / 0.62, 0.55, 1.35), 0.55 * near + 0.15);
    alb = mix(alb * vec3(0.78, 0.55, 0.36), alb, smoothstep(0.0, 0.5, e));
    vec3 L = normalize(uSunDir);
    vec3 sunC = mix(vec3(1.0, 0.74, 0.46) * 2.1, vec3(1.0, 0.86, 0.66) * 2.0, uMood);
    vec3 amb = mix(vec3(0.42, 0.2, 0.2), vec3(0.32, 0.17, 0.15), uMood);
    float ao = mix(0.55, 1.0, smoothstep(0.05, 0.7, ht));
    float dif = max(dot(n, L), 0.0);
    vec3 col = alb * (amb * ao + sunC * dif * mix(0.7, 1.0, ao));
    vec3 Hh = normalize(L + V);
    float oil = pow(1.0 - ht, 2.0) * 0.9 + 0.08;
    col += sunC * (pow(max(dot(n, Hh), 0.0), 140.0) * 2.6 * oil + pow(max(dot(n, Hh), 0.0), 18.0) * 0.08);
    // sale grosso: scintille view-dependent
    vec2 g = p * 34.0;
    vec2 id = floor(g);
    float r = hash(id);
    float d = length(fract(g) - 0.5 - (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.5);
    float tw = 0.55 + 0.45 * sin(uTime * 2.5 + r * 60.0 + dot(V, vec3(23.0, 17.0, 11.0)));
    col += vec3(1.0, 0.95, 0.88) * step(0.986, r) * smoothstep(0.16, 0.0, d) * tw * 2.4;
    // rim bordeaux
    col += vec3(0.61, 0.14, 0.24) * pow(1.0 - max(dot(n, V), 0.0), 4.0) * 0.55;
    // cucitura del taglio
    float seam = (1.0 - smoothstep(0.0, 0.06, abs(p.x))) * smoothstep(uCutZ - 0.02, uCutZ + 0.6, p.y) * uSeam;
    col += vec3(1.0, 0.78, 0.45) * seam * 3.0;
    float dist = length(vW - cameraPosition);
    float f = 1.0 - exp(-dist * uFog);
    col = mix(col, skyCol(-V), clamp(f, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const CUT_VERT = /* glsl */`
  ${GLSL_COMMON}
  uniform float uSide;
  varying vec2 vUv2;
  varying vec3 vW;
  void main() {
    float z = position.x;
    float k = position.y + 0.5;
    float h = H(vec2(0.0, z));
    float y = mix(-T, h, k);
    vec3 wp = vec3(uSide * uShift, y, z);
    vUv2 = vec2((z + D * 0.5) / D * ${RZS.toFixed(2)}, k);
    vW = wp;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  }
`;
const CUT_FRAG = /* glsl */`
  ${GLSL_COMMON}
  uniform sampler2D uStrata;
  uniform float uSide;
  varying vec2 vUv2;
  varying vec3 vW;
  void main() {
    vec3 alb = texture2D(uStrata, vUv2).rgb;
    vec3 n = vec3(-uSide, 0.0, 0.0);
    vec3 V = normalize(cameraPosition - vW);
    vec3 L = normalize(vec3(-uSide * 0.8, 0.9, 0.4));
    float dif = max(dot(n, L), 0.0);
    vec3 col = alb * (0.52 + 0.75 * dif) * mix(0.55, 1.0, smoothstep(0.0, 0.18, vUv2.y));
    col += vec3(1.0, 0.82, 0.6) * pow(max(dot(reflect(-L, n), V), 0.0), 30.0) * 0.12;
    col *= smoothstep(0.0, 0.02, uShift);
    float dist = length(vW - cameraPosition);
    col = mix(col, skyCol(-V), clamp(1.0 - exp(-dist * uFog), 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const SKY_VERT = /* glsl */`
  varying vec3 vDir;
  void main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }
`;
const SKY_FRAG = /* glsl */`
  ${GLSL_COMMON}
  varying vec3 vDir;
  void main() {
    gl_FragColor = vec4(skyCol(normalize(vDir)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const BOARD_FRAG = /* glsl */`
  ${GLSL_COMMON}
  varying vec3 vW;
  void main() {
    vec2 p = vW.xz;
    float grain = sin(p.x * 3.0 + sin(p.y * 0.35) * 2.5) * 0.5 + 0.5;
    vec3 c = mix(vec3(0.07, 0.025, 0.02), vec3(0.12, 0.05, 0.035), grain);
    float shadow = smoothstep(0.0, 2.2, -min(min(W * 0.5 + uShift + 0.6 - abs(p.x), D * 0.5 + 0.6 - abs(p.y)), 0.0) + 0.0);
    c *= mix(0.35, 1.0, shadow);
    c *= 0.6 + 0.4 * smoothstep(-0.2, 0.5, dot(normalize(vec3(p.x, 3.0, p.y)), normalize(vec3(-0.6, 1.0, 0.4))));
    vec3 V = normalize(cameraPosition - vW);
    c = mix(c, skyCol(-V), clamp(1.0 - exp(-length(vW - cameraPosition) * (uFog * 0.8 + 0.018)), 0.0, 1.0));
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const BOARD_VERT = /* glsl */`
  varying vec3 vW;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;

/** Altezza lato CPU (stessa formula dello shader) per la quota della camera e i cristalli di sale. */
function makeHeightSampler(img) {
  const N = 512;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, N, N);
  const data = ctx.getImageData(0, 0, N, N).data;
  const mir = (t) => { const m = ((t % 2) + 2) % 2; return m > 1 ? 2 - m : m; };
  const px = (x, y) => data[(y * N + x) * 4] / 255;
  const tex = (u, v) => {
    u = mir(u) * (N - 1); v = (1 - mir(v)) * (N - 1); // flipY della texture
    const x0 = Math.floor(u), y0 = Math.floor(v), x1 = Math.min(x0 + 1, N - 1), y1 = Math.min(y0 + 1, N - 1);
    const fx = u - x0, fy = v - y0;
    return lerp(lerp(px(x0, y0), px(x1, y0), fx), lerp(px(x0, y1), px(x1, y1), fx), fy);
  };
  const bigH = (x, z) => Math.sin(x * 0.42 + 0.6) * Math.cos(z * 0.31 - 0.4) * 0.6 + Math.sin(x * 0.17 - z * 0.23 + 1.3) * 0.4;
  const edgeK = (x, z) => {
    const qx = Math.abs(x) - W / 2 + CORNER, qz = Math.abs(z) - D / 2 + CORNER;
    const sd = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - CORNER;
    return clamp(-sd / 1.1);
  };
  return (x, z) => {
    const e = edgeK(x, z);
    const prof = 1 - (1 - e) * (1 - e);
    const top = tex((x + W / 2) / W * RX, (z + D / 2) / D * RZ) * AMP + bigH(x, z) * BIG;
    return lerp(-T, top, prof);
  };
}

/**
 * Normal map del rilievo (una volta sola, all'avvio): RG = normale x/z della superficie AMP·altezza in unità mondo,
 * B = altezza originale. Sostituisce le tre valutazioni di H() per frammento (3 fetch + bordo + seni) con un fetch.
 * Differenza centrale su ±2 texel ≈ la differenza finita da 0.025 unità che usava lo shader.
 */
function makeNormalMap(img) {
  const N = Math.min(1024, img.naturalWidth || img.width);
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, N, N);
  const src = ctx.getImageData(0, 0, N, N).data;
  const h = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) h[i] = src[i * 4] / 255;
  const out = new Uint8Array(N * N * 4);
  const kx = AMP * (RX / W) * N / 4, kz = AMP * (RZ / D) * N / 4;
  for (let r = 0; r < N; r++) {
    const r0 = Math.max(0, r - 2) * N, r1 = Math.min(N - 1, r + 2) * N, row = r * N;
    const o = (N - 1 - r) * N; // flipY: la riga v=0 è il fondo dell'immagine
    for (let i = 0; i < N; i++) {
      const gx = (h[row + Math.min(N - 1, i + 2)] - h[row + Math.max(0, i - 2)]) * kx;
      const gz = (h[r0 + i] - h[r1 + i]) * kz;
      const il = 1 / Math.sqrt(gx * gx + 1 + gz * gz);
      const k = (o + i) * 4;
      out[k] = Math.round((-gx * il * 0.5 + 0.5) * 255);
      out[k + 1] = Math.round((-gz * il * 0.5 + 0.5) * 255);
      out[k + 2] = src[(row + i) * 4];
      out[k + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

function loadImage(src) {
  return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
}

async function buildScene() {
  const canvas = $('#gl');
  // densità di pixel max 1.5× (1.25× mobile); niente MSAA: costava quanto tutto lo shader (misurato), la
  // qualità adattiva gestisce la risoluzione e i bordi del rilievo sono già morbidi per la nebbia
  const DPR = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(DPR);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x16060b, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(isMobile ? 62 : 46, window.innerWidth / window.innerHeight, 0.03, 200);

  const [heightImg, colorImg, strataImg] = await Promise.all([
    loadImage('media/tex/height.jpg'), loadImage('media/tex/crust.jpg'), loadImage('media/tex/strata.jpg'),
  ]);
  const mkTex = (img, srgb) => {
    const t = new THREE.Texture(img);
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  const nrmTex = makeNormalMap(heightImg);
  const colorTex = mkTex(colorImg, true);
  const strataTex = mkTex(strataImg, true);
  const Hcpu = makeHeightSampler(heightImg);

  const uniforms = {
    uNrm: { value: nrmTex }, uColor: { value: colorTex }, uStrata: { value: strataTex },
    uTime: { value: 0 }, uMood: { value: 0 }, uShift: { value: 0 }, uCutZ: { value: 99 }, uSeam: { value: 0 },
    uFog: { value: 0.11 }, uSunDir: { value: new THREE.Vector3(0.15, 0.32, -1) },
  };

  // terreno: due metà (sinistra/destra) che il taglio separa
  // Displacement nel vertex shader (geometria statica, mai ricalcolata) e luce per pixel dalla normal map:
  // la griglia è più fitta lungo la rotta di volo (x vicino a 0) e più rada verso il bordo, visto solo da lontano.
  const segX = isMobile ? 60 : 112, segZ = isMobile ? 190 : 380;
  const halfGeo = new THREE.PlaneGeometry(W / 2, D, segX, segZ);
  halfGeo.rotateX(-Math.PI / 2);
  {
    const pa = halfGeo.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const u = (pa.getX(i) + W / 4) / (W / 2); // 0 = asse del taglio, 1 = bordo esterno
      pa.setX(i, Math.pow(u, 1.35) * (W / 2));
    }
    pa.needsUpdate = true;
  }
  const cutGeo = new THREE.PlaneGeometry(D, 1, isMobile ? 140 : 300, 1);
  const halves = [];
  [-1, 1].forEach((side) => {
    const u = { ...uniforms, uSide: { value: side } };
    const top = new THREE.Mesh(halfGeo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: TERRAIN_VERT, fragmentShader: TERRAIN_FRAG, side: THREE.DoubleSide }));
    const cut = new THREE.Mesh(cutGeo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: CUT_VERT, fragmentShader: CUT_FRAG, side: THREE.DoubleSide }));
    top.frustumCulled = false; cut.frustumCulled = false;
    top.renderOrder = 0; cut.renderOrder = 0;
    scene.add(top, cut);
    halves.push({ side, top, cut });
  });

  // tagliere
  const board = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.ShaderMaterial({ uniforms, vertexShader: BOARD_VERT, fragmentShader: BOARD_FRAG }));
  board.rotation.x = -Math.PI / 2;
  board.position.y = -T - 0.01;
  board.renderOrder = 1; // dopo il terreno: l'early-z scarta i pixel coperti
  scene.add(board);

  // cielo
  const sky = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), new THREE.ShaderMaterial({ uniforms, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false }));
  sky.renderOrder = 2; // per ultimo, sul piano lontano (xyww): ombreggia solo i pixel di cielo davvero visibili
  scene.add(sky);

  // cristalli di sale grosso
  scene.add(new THREE.HemisphereLight(0xffe2c0, 0x5a1424, 1.4));
  const sun = new THREE.DirectionalLight(0xffd2a0, 3.2);
  sun.position.set(0.15, 0.32, -1);
  scene.add(sun);
  const salt = [];
  const crystalGeo = new THREE.OctahedronGeometry(1, 0);
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.12, metalness: 0.05, emissive: 0x6a5a48, transparent: true, opacity: 0.85, flatShading: true });
  const COUNT = isMobile ? 230 : 700;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  [-1, 1].forEach((side) => {
    const inst = new THREE.InstancedMesh(crystalGeo, crystalMat, COUNT);
    for (let i = 0; i < COUNT; i++) {
      const x = side * (0.12 + Math.random() * (W / 2 - 1.6));
      const z = (Math.random() - 0.5) * (D - 3);
      const s = 0.005 + Math.pow(Math.random(), 4) * 0.024;
      v3.set(x, Hcpu(x, z) + s * 0.4, z);
      e3.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      q.setFromEuler(e3);
      s3.set(s, s * (0.7 + Math.random() * 0.6), s);
      m4.compose(v3, q, s3);
      inst.setMatrixAt(i, m4);
    }
    inst.userData.side = side;
    scene.add(inst);
    salt.push(inst);
  });

  // lama di luce
  const bladeMat = new THREE.MeshBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const blade = new THREE.Group();
  const bladeCore = new THREE.Mesh(new THREE.BoxGeometry(0.025, 3.2, 0.025), bladeMat);
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,236,200,1)'); gr.addColorStop(0.25, 'rgba(255,190,120,.45)'); gr.addColorStop(1, 'rgba(255,160,90,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const bladeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  bladeGlow.scale.set(2.2, 4.2, 1);
  bladeCore.position.y = 0.2;
  blade.add(bladeCore, bladeGlow);
  scene.add(blade);

  // pulviscolo di farina nell'aria
  const dustN = isMobile ? 230 : 700;
  const dg = new THREE.BufferGeometry();
  const dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dp[i * 3] = (Math.random() - 0.5) * 18; dp[i * 3 + 1] = Math.random() * 3.5 - 0.2; dp[i * 3 + 2] = (Math.random() - 0.5) * 26; }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.022, map: glowTex, color: 0xffe4c2, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  scene.add(dust);

  /* -------- regia della camera -------- */
  const pos = new THREE.Vector3(), tgt = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), Dv = new THREE.Vector3();
  const mob = isMobile ? 1 : 0;
  const reveal = { pos: new THREE.Vector3(0, mob ? 26 : 15.5, mob ? 19 : 13.5), tgt: new THREE.Vector3(0, -0.6, mob ? 0.5 : 0.8) };
  const keys = [
    [0.0, reveal.pos.toArray(), reveal.tgt.toArray()],
    [0.2, [mob ? -15 : -12.5, mob ? 9 : 6.6, mob ? 15 : 12], [0, -0.5, 0]],
    [0.5, [mob ? -8 : -7, mob ? 5 : 3.8, mob ? 12 : 9], [0, -0.4, 2]],
    [0.62, [-0.7, 0.55, 7.6], [1.6, 0.0, 4.4]],
    [0.86, [-0.85, -0.55, -1.2], [1.6, -0.62, -3.6]],
    [1.0, [mob ? -12 : -9, mob ? 11 : 8.5, mob ? -19 : -16], [0, -0.6, 0]],
  ];
  function keyAt(p, outP, outT) {
    for (let i = 0; i < keys.length - 1; i++) {
      const [a, pa, ta] = keys[i], [b, pb, tb] = keys[i + 1];
      if (p <= b || i === keys.length - 2) {
        const t = easeIO(clamp((p - a) / (b - a)));
        outP.set(lerp(pa[0], pb[0], t), lerp(pa[1], pb[1], t), lerp(pa[2], pb[2], t));
        outT.set(lerp(ta[0], tb[0], t), lerp(ta[1], tb[1], t), lerp(ta[2], tb[2], t));
        return;
      }
    }
  }
  let ground = Hcpu(0, 9);
  let alt = 0.3;
  function flight(f, t, pointer, outP, outT) {
    const drift = reducedMotion ? 0 : Math.min(t, 14) * 0.06;
    const z = 9.2 - f * 13.5 - drift;
    const x = Math.sin(f * 3.1 + 0.4) * 1.7 + pointer.x * 0.35;
    let gmax = -9;
    for (let k = 0; k <= 4; k++) gmax = Math.max(gmax, Hcpu(x, z - k * 0.25));
    ground = lerp(ground, gmax, 0.12);
    const intro = easeIO(P.intro);
    alt = 0.27 + 0.08 * Math.sin(f * 7 + t * 0.6) + (1 - intro) * 1.6;
    outP.set(x, ground + alt, z);
    const zt = z - 4;
    const xt = Math.sin((f + 0.07) * 3.1 + 0.4) * 1.7 + pointer.x * 0.9;
    outT.set(xt, Hcpu(xt, zt) + 0.18 + pointer.y * 0.35 - (1 - intro) * 0.9, zt);
  }

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (ev) => {
    pointer.x = (ev.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(ev.clientY / window.innerHeight) * 2 + 1;
  }, { passive: true });

  const labels = $$('.lbl').map((el) => ({ el, v: parseFloat(el.dataset.v) }));
  const hudAlt = $('.hud__alt');
  const kws = $$('.kw');
  const stepA = $('.step--a'), stepB = $('.step--b'), card = $('.card-paradiso');
  const proj = new THREE.Vector3();
  let active = true;

  /* Qualità adattiva sul tempo di frame REALE (delta fra due rAF, non il tempo CPU di render(), che con la GPU
     asincrona non misura nulla): se la media supera ~22 ms la risoluzione interna del canvas scende a gradini
     (pixel ratio × scala), se resta sotto ~15 ms a lungo risale di un gradino. Isteresi per non oscillare. */
  const SCALES = [1, 0.85, 0.72, 0.6, 0.5, 0.42];
  // Contatori a TEMPO (non a frame): su una GPU lenta 20 frame possono durare 10 s, troppo per reagire.
  let qLevel = 0, ftAvg = 16.7, slowT = 0, fastT = 0, warm = 0, lastNow = 0, ups = 0;
  function applyScale(step) {
    qLevel = clamp(qLevel + step, 0, SCALES.length - 1);
    renderer.setPixelRatio(DPR * SCALES[qLevel]);
    slowT = fastT = 0; warm = 3;
  }
  function adapt(now) {
    const d = lastNow ? now - lastNow : 16.7;
    lastNow = now;
    if (warm > 0) { warm--; return; } // primi frame dopo una ripresa/cambio risoluzione: non significativi
    ftAvg = ftAvg * 0.8 + Math.min(d, 150) * 0.2;
    if (ftAvg > 22) {
      fastT = 0; slowT += d;
      if (slowT > 350 && qLevel < SCALES.length - 1) applyScale(ftAvg > 50 ? 2 : 1);
    } else if (ftAvg < 15) {
      slowT = 0; fastT += d;
      if (fastT > 4000 && qLevel > 0 && ups < 3) { ups++; applyScale(-1); }
    } else { slowT = Math.max(0, slowT - d); fastT = 0; }
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  let hidden = false;
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; if (!hidden) { lastNow = 0; warm = 6; } });

  /* Il 3D serve solo in terra + taglio e finché l'iride d'olio del forno non copre lo schermo (P.forno ≈ 0.3):
     dopo (forno, storia, menu, mondo, fuma, finale: tutte sezioni opache) renderer fermo e canvas nascosto. */
  const setActive = (on) => {
    if (on === active) return;
    active = on;
    canvas.style.visibility = on ? 'visible' : 'hidden';
    if (on) { lastNow = 0; warm = 6; clock.getDelta(); }
  };

  gsap.ticker.add(() => {
    setActive(P.forno < 0.32);
    if (!active || hidden) return;
    clock.getDelta();
    const t = clock.elapsedTime;

    S.terra = lerp(S.terra, P.terra, 0.14);
    S.taglio = lerp(S.taglio, P.taglio, 0.14);
    pointer.sx = lerp(pointer.sx, pointer.x, 0.05);
    pointer.sy = lerp(pointer.sy, pointer.y, 0.05);
    const pT = S.terra, pC = S.taglio;
    uniforms.uTime.value = t;

    // ---- 01 terra: volo radente → rivelazione
    const r = smooth(0.68, 1.0, pT);
    flight(clamp(pT / 0.74), t, { x: pointer.sx, y: pointer.sy }, A, B);
    pos.lerpVectors(A, reveal.pos, easeIO(r));
    tgt.lerpVectors(B, reveal.tgt, easeIO(r));
    let mood = r * 0.55;
    let fog = lerp(0.085, 0.012, r);
    // ---- 02 taglio
    if (pC > 0.0005) {
      keyAt(pC, C, Dv);
      pos.copy(C); tgt.copy(Dv);
      mood = lerp(0.55, 1.0, smooth(0.0, 0.35, pC));
      fog = 0.012 + smooth(0.55, 0.65, pC) * 0.03 - smooth(0.88, 1.0, pC) * 0.03;
    }
    // pointer parallax gentile (fuori dal volo, che lo gestisce già)
    if (pT > 0.68 || pC > 0) { pos.x += pointer.sx * 0.35; pos.y += pointer.sy * 0.2; }
    camera.position.copy(pos);
    camera.up.copy(up);
    camera.lookAt(tgt);
    if (pT < 0.8 && pC < 0.0005) camera.rotateZ(-pointer.sx * 0.06 - Math.cos(clamp(pT / 0.74) * 3.1 + 0.4) * 0.05 * (1 - r));

    uniforms.uMood.value = mood;
    uniforms.uFog.value = fog;
    const sunDir = uniforms.uSunDir.value.set(lerp(0.15, -0.7, mood), lerp(0.32, 0.85, mood), lerp(-1, -0.25, mood)).normalize();
    sun.position.copy(sunDir);

    // taglio: lama, cucitura, separazione
    const bladeP = smooth(0.2, 0.36, pC);
    uniforms.uCutZ.value = lerp(D / 2 + 0.8, -D / 2 - 0.8, bladeP);
    uniforms.uSeam.value = smooth(0.19, 0.24, pC) * (1 - smooth(0.46, 0.55, pC));
    const shift = easeIO(smooth(0.38, 0.54, pC)) * 1.6 - smooth(0.9, 1.0, pC) * 0.5;
    uniforms.uShift.value = shift;
    salt.forEach((m) => { m.position.x = m.userData.side * shift; });
    const bladeOn = smooth(0.19, 0.22, pC) * (1 - smooth(0.35, 0.39, pC));
    blade.position.set(0, Hcpu(0.05, uniforms.uCutZ.value) + 0.6, uniforms.uCutZ.value);
    bladeMat.opacity = bladeOn;
    bladeGlow.material.opacity = bladeOn * 0.9;
    dust.rotation.y = t * 0.01;
    dust.position.y = Math.sin(t * 0.3) * 0.05;

    // HUD quota (1 unità ≈ 19 mm)
    if (hudAlt && r < 0.02) {
      const hv = String(Math.max(1, Math.round((camera.position.y - ground) * 19))).padStart(2, '0');
      if (hudAlt.textContent !== hv) hudAlt.textContent = hv;
    }

    // parole cinetiche sul paesaggio
    kws.forEach((el, i) => {
      const a = 0.1 + i * 0.17;
      const k = smooth(a, a + 0.08, pT) * (1 - smooth(a + 0.16, a + 0.24, pT));
      setOp(el, k);
      if (k > 0.001) squashTo(el, smooth(a, a + 0.2, pT), { from: 62, to: 125, sy0: 1.5, sy1: 0.92 });
    });

    // testi del taglio
    setOp(stepA, smooth(0.18, 0.23, pC) * (1 - smooth(0.34, 0.39, pC)));
    setTr(stepA, `translateY(${(-smooth(0.18, 0.39, pC) * 80).toFixed(1)}px)`);
    setOp(stepB, smooth(0.44, 0.48, pC) * (1 - smooth(0.56, 0.6, pC)));
    setTr(stepB, `translateY(${(-smooth(0.44, 0.6, pC) * 60).toFixed(1)}px)`);
    setOp(card, smooth(0.89, 0.95, pC));
    setTr(card, `translateY(${((1 - smooth(0.89, 0.97, pC)) * 40).toFixed(1)}px)`);
    // etichette agganciate agli strati della parete destra
    camera.updateMatrixWorld();
    const zL = camera.position.z - (isMobile ? 1.6 : 2.4);
    const hTop = Hcpu(0, zL);
    labels.forEach((L, i) => {
      const on = smooth(0.63 + i * 0.04, 0.66 + i * 0.04, pC) * (1 - smooth(0.85, 0.89, pC));
      if (on <= 0.001) { setOp(L.el, 0); return; }
      proj.set(shift + 0.01, -T + L.v * (hTop + T), zL).project(camera);
      const x = (proj.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-proj.y * 0.5 + 0.5) * window.innerHeight;
      setOp(L.el, on);
      setTr(L.el, `translate(${x.toFixed(1)}px, ${(y - 10).toFixed(1)}px)`);
    });

    renderer.render(scene, camera);
    adapt(performance.now());
  });

  gl = { renderer, uniforms };
  return gl;
}

/* =================================================================== scroll: 01 + 02 */
ScrollTrigger.create({ trigger: '#terra', start: 'top top', end: 'bottom bottom', onUpdate: (s) => { P.terra = s.progress; } });
ScrollTrigger.create({ trigger: '#taglio', start: 'top bottom', end: 'bottom bottom', onUpdate: (s) => { P.taglio = s.progress; } });
// il titolo esce schiacciandosi mentre si parte in volo
gsap.timeline({ scrollTrigger: { trigger: '#terra', start: 'top top', end: '18% top', scrub: true } })
  .to('.terra__title', { yPercent: -30, scaleY: 0.35, autoAlpha: 0, transformOrigin: '0 0', ease: 'power1.in' }, 0)
  .to('.kicker, .terra__lede, .scroll-cue', { autoAlpha: 0, y: -30, ease: 'none' }, 0);
gsap.to('.hud', { autoAlpha: 0, scrollTrigger: { trigger: '#terra', start: '70% top', end: '85% top', scrub: true } });

/* =================================================================== 03 forno */
const fornoVideo = $('#forno video');
const fornoMask = $('.forno__mask');
const fornoWords = $$('.fw');
const fornoCap = $('.forno__caption');
const fornoSticky = $('.forno__sticky');
/* Scrub video: lo scroll imposta solo il bersaglio; il seek parte al massimo una volta per frame, mai mentre
   il video sta già cercando, e solo per il video della sezione attiva (un solo decoder al lavoro). */
const scrubs = new Map();
function scrubTo(video, p) {
  if (reducedMotion) return;
  scrubs.set(video, clamp(p));
}
gsap.ticker.add(() => {
  scrubs.forEach((p, video) => {
    if (!video.duration || video.seeking || video.readyState < 1) return;
    const tt = p * (video.duration - 0.08);
    if (Math.abs(video.currentTime - tt) > 1 / 48) video.currentTime = tt;
    else scrubs.delete(video);
  });
});
ScrollTrigger.create({
  trigger: '#forno', start: 'top bottom', end: 'bottom bottom',
  onUpdate: (s) => {
    const p = s.progress;
    P.forno = p;
    const iris = easeIO(smooth(0.03, 0.3, p));
    fornoMask.style.setProperty('--iris', `${(iris * 120).toFixed(2)}%`);
    // uscita: il video viene pressato fino a una linea d'oro e la storia entra subito dopo
    const press = Math.pow(smooth(0.955, 1.0, p), 1.4);
    setTr(fornoMask, `scaleY(${Math.max(0.004, 1 - press).toFixed(4)})`);
    const line = press > 0.9;
    if (fornoMask.__line !== line) { fornoMask.__line = line; fornoMask.style.boxShadow = line ? '0 0 0 1px #cc9955' : 'none'; }
    const bg = press > 0;
    if (fornoSticky.__bg !== bg) { fornoSticky.__bg = bg; fornoSticky.style.background = bg ? 'rgb(254,248,238)' : 'transparent'; }
    scrubTo(fornoVideo, smooth(0.2, 0.95, p));
    fornoWords.forEach((el, i) => {
      const a = 0.3 + i * 0.2;
      const k = smooth(a, a + 0.04, p) * (1 - smooth(a + 0.13, a + 0.16, p));
      setOp(el, k);
      if (k > 0.001) squashTo(el, smooth(a, a + 0.16, p), { from: 62, to: 125, sy0: 1.6, sy1: 0.78 });
    });
    setOp(fornoCap, smooth(0.26, 0.32, p) * (1 - smooth(0.9, 0.95, p)));
  },
});
ScrollTrigger.create({ trigger: '#taglio', start: 'top bottom', once: true, onEnter: () => { fornoVideo.preload = 'auto'; fornoVideo.load(); } });

/* =================================================================== 04 storia: timeline orizzontale */
const track = $('.storia__track');
const storiaDist = () => Math.max(0, track.scrollWidth - window.innerWidth + 40);
const storiaTween = gsap.to(track, {
  x: () => -storiaDist(), ease: 'none',
  scrollTrigger: { trigger: '.storia', start: 'top top', end: () => `+=${storiaDist() + window.innerHeight * 0.4}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
});
$$('.era').forEach((era) => {
  const year = $('.era__year', era);
  const fig = $('.era__fig', era);
  ScrollTrigger.create({
    trigger: era, containerAnimation: storiaTween, start: 'left 95%', end: 'left 35%',
    // Archivo Black non ha l'asse wdth: resta solo lo schiacciamento verticale (prima: font-stretch inutile e costoso)
    onUpdate: (s) => squashTo(year, s.progress, { from: 100, to: 100, sy0: 1.3, sy1: 1 }),
  });
  if (fig) gsap.fromTo(fig, { yPercent: 18, rotate: 8 }, { yPercent: -8, rotate: -2, ease: 'none', scrollTrigger: { trigger: era, containerAnimation: storiaTween, start: 'left right', end: 'right left', scrub: true } });
  gsap.from($('blockquote', era), { y: 40, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: era, containerAnimation: storiaTween, start: 'left 75%' } });
});
const counter = $('[data-count]');
ScrollTrigger.create({
  trigger: counter.closest('.era'), containerAnimation: storiaTween, start: 'left 80%', once: true,
  onEnter: () => {
    const o = { v: 0 };
    gsap.to(o, { v: 28378, duration: 2.2, ease: 'power3.out', onUpdate: () => { counter.textContent = Math.round(o.v).toLocaleString('it-IT'); } });
  },
});
ScrollTrigger.create({ trigger: '.storia', start: 'top 40px', end: 'bottom 40px', toggleClass: { targets: '.nav', className: 'is-light' } });

/* titoli che si schiacciano entrando */
// su mobile la larghezza finale è 75%: a 100% "Le schiacciate" usciva dallo schermo (e allargava il viewport)
const SQ_IN = { from: 62, to: isMobile ? 75 : 100, sy0: 1.8, sy1: 1 };
const squashIns = $$('.squash-in').map((el) => {
  const st = ScrollTrigger.create({
    trigger: el, start: 'top 95%', end: 'top 45%', scrub: true,
    onUpdate: (s) => squashTo(el, s.progress, SQ_IN),
  });
  squashTo(el, 0, SQ_IN);
  el.style.transformOrigin = '0 100%';
  return { el, st };
});
// il rapporto di larghezza si misura sul font vero: riapplica lo stato quando Archivo è caricato
if (document.fonts) document.fonts.ready.then(() => squashIns.forEach(({ el, st }) => { el.__sq = null; squashTo(el, st.progress, SQ_IN); }));

/* =================================================================== 05 menu */
gsap.fromTo('.menu__edge', { scaleY: 1 }, { scaleY: 0, ease: 'none', scrollTrigger: { trigger: '.menu', start: 'top bottom', end: 'top 30%', scrub: true } });
$$('.dish').forEach((row) => {
  const h3 = $('h3', row);
  gsap.from(h3, { scaleY: 0.15, transformOrigin: '0 100%', duration: 1, ease: 'expo.out', scrollTrigger: { trigger: row, start: 'top 92%' } });
  gsap.from([$('p', row), $('.dish__tag', row)], { autoAlpha: 0, y: 16, duration: 0.8, stagger: 0.08, ease: 'power2.out', scrollTrigger: { trigger: row, start: 'top 90%' } });
  if (isMobile) ScrollTrigger.create({ trigger: row, start: 'top 60%', end: 'bottom 40%', toggleClass: 'is-on' });
});
if (!isMobile && window.matchMedia('(pointer: fine)').matches) {
  const flo = $('.menu__float');
  const floImg = $('img', flo);
  const xTo = gsap.quickTo(flo, 'x', { duration: 0.55, ease: 'power3' });
  const yTo = gsap.quickTo(flo, 'y', { duration: 0.55, ease: 'power3' });
  const rTo = gsap.quickTo(flo, 'rotation', { duration: 0.8, ease: 'power3' });
  let lastX = 0;
  window.addEventListener('pointermove', (e) => { xTo(e.clientX + 40); yTo(e.clientY); rTo(clamp((e.clientX - lastX) * 0.6, -14, 14)); lastX = e.clientX; }, { passive: true });
  $$('.dish').forEach((row) => {
    row.addEventListener('mouseenter', () => {
      floImg.src = row.dataset.img;
      gsap.to(flo, { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'back.out(1.6)' });
    });
    row.addEventListener('mouseleave', () => gsap.to(flo, { autoAlpha: 0, scale: 0.6, duration: 0.3 }));
  });
  gsap.set(flo, { scale: 0.6, xPercent: -50, yPercent: -50 });
}

/* =================================================================== 06 mondo: tunnel */
const tunnelItems = $$('.tunnel > *');
const SP = isMobile ? 900 : 760;
const mq = $('.mq');
const mondoHead = $('.mondo__head');
function layoutTunnel(p) {
  const travel = (tunnelItems.length + 0.6) * SP;
  const off = p * travel;
  const vw = window.innerWidth;
  tunnelItems.forEach((el, i) => {
    const z = -i * SP - 400 + off;
    const dx = parseFloat(el.dataset.x || 0) * (isMobile ? vw * 0.07 : vw * 0.2);
    const dy = el.classList.contains('pq') ? 0 : (i % 2 ? -1 : 1) * window.innerHeight * 0.04;
    const op = smooth(-SP * 4.2, -SP * 2.6, z) * (1 - smooth(260, 640, z));
    setOp(el, op);
    const vis = op < 0.002 ? 'hidden' : 'visible';
    if (el.__vis !== vis) { el.__vis = vis; el.style.visibility = vis; }
    if (vis === 'hidden') return;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${(-parseFloat(el.dataset.x || 0) * 8).toFixed(1)}deg)`;
  });
  setTr(mq, `translate3d(${(-p * 50).toFixed(2)}%, 0, 0)`);
  setOp(mondoHead, 1 - smooth(0.04, 0.12, p));
}
ScrollTrigger.create({ trigger: '#mondo', start: 'top top', end: 'bottom bottom', onUpdate: (s) => layoutTunnel(s.progress), onRefresh: (s) => layoutTunnel(s.progress) });
layoutTunnel(0);

/* =================================================================== 07 fuma + finale */
const fumaVideo = $('#fuma video');
const fumaIng = $$('.fuma__ing li');
ScrollTrigger.create({ trigger: '#menu', start: 'top bottom', once: true, onEnter: () => { fumaVideo.preload = 'auto'; fumaVideo.load(); } });
ScrollTrigger.create({
  trigger: '#fuma', start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => {
    const p = s.progress;
    scrubTo(fumaVideo, smooth(0, 0.95, p));
    fumaChars.forEach((c, i) => {
      const a = 0.04 + i * 0.012;
      const k = smooth(a, a + 0.08, p);
      setOp(c, k);
      setTr(c, `translateY(${((1 - k) * 40).toFixed(1)}%) scaleY(${lerp(0.1, 1, k).toFixed(3)})`);
    });
    fumaIng.forEach((li, i) => {
      const k = smooth(0.4 + i * 0.05, 0.47 + i * 0.05, p);
      setOp(li, k);
      setTr(li, `translateX(${((1 - k) * -20).toFixed(1)}px)`);
    });
  },
});
fumaChars.forEach((c) => { c.style.opacity = 0; });
// "SCHIACCIATA" a tutta larghezza: la dimensione si adatta esattamente al contenitore, lo scroll la schiaccia
const megaP = $('.finale__mega');
const mega = $('.finale__mega span');
function fitMega() {
  mega.style.transform = 'none';
  megaP.style.fontSize = '100px';
  const w = mega.getBoundingClientRect().width;
  megaP.style.fontSize = `${((megaP.clientWidth * 0.985) / w * 100).toFixed(2)}px`;
}
fitMega();
document.fonts && document.fonts.ready.then(fitMega);
window.addEventListener('resize', fitMega);
ScrollTrigger.create({
  trigger: '.finale__mega', start: 'top bottom', end: 'bottom 85%', scrub: true,
  onUpdate: (s) => { mega.style.transform = `scaleY(${lerp(2.2, 1, s.progress).toFixed(3)})`; },
});
gsap.from('.finale__copy > *', { y: 40, autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.finale', start: 'top 85%' } });
gsap.fromTo('.finale__fig img', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.finale', start: 'top 85%' } });

/* =================================================================== CTA: hover magnetico (solo transform) */
if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
  $$('[data-magnetic]').forEach((btn) => {
    const xTo = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3' });
    let r = null;
    btn.addEventListener('pointerenter', () => { r = btn.getBoundingClientRect(); });
    btn.addEventListener('pointermove', (e) => {
      if (!r) r = btn.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.32);
    });
    btn.addEventListener('pointerleave', () => { r = null; xTo(0); yTo(0); });
  });
}

/* =================================================================== boot */
const ready = [];
if (hasGL) {
  ready.push(buildScene().catch((err) => { console.warn('WebGL', err); noWebGLFallback(); }));
} else {
  const fb = $('.terra__fallback');
  fb.preload = 'auto';
  if (!reducedMotion) { fb.autoplay = true; fb.play().catch(() => {}); }
  ready.push(mediaReady(fb));
}

function intro() {
  if (reducedMotion) { gsap.set(heroChars, { opacity: 1 }); return; }
  gsap.to(P, { intro: 1, duration: 2.6, ease: 'power2.out' });
  gsap.fromTo(heroChars, { yPercent: 105, scaleY: 0.2, opacity: 0 }, { yPercent: 0, scaleY: 1, opacity: 1, duration: 1.3, ease: 'expo.out', stagger: 0.035, delay: 0.2 });
  gsap.from('.kicker span, .terra__lede, .hud, .scroll-cue', { y: 20, autoAlpha: 0, duration: 1, stagger: 0.08, delay: 0.7, ease: 'power3.out' });
  gsap.from('.nav > *', { y: -20, autoAlpha: 0, duration: 0.9, stagger: 0.08, delay: 0.4, ease: 'power3.out' });
}
gsap.set(heroChars, { opacity: 0 });
boot(ready, { onReady: () => { intro(); ScrollTrigger.refresh(); } });
if (lenis) lenis.scrollTo(0, { immediate: true });
