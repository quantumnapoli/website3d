// Two Buttons — intro a due bottoni + hero particellare.
// Flusso: caricamento reale → la linea si spezza nei due bottoni → il bottone premuto apre il sito
// con un'onda di gradiente del suo colore → una persona fatta di particelle entra camminando
// e si ricompone nel ritratto. Il bottone dell'altro colore resta in hero e fa entrare l'altra persona.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, createStage, smoothScroll, customCursor, noWebGLFallback,
} from './_shared/engine/core.js';

const THEMES = {
  blue: { name: 'Blu', index: '01', persona: 'a', side: -1, c1: '#3461ff', c2: '#0a1f6e', glow: '#8fa8ff', other: 'red' },
  red: { name: 'Rosso', index: '02', persona: 'b', side: 1, c1: '#ff3b47', c2: '#5c0a12', glow: '#ff9aa1', other: 'blue' },
};
const LEADS = {
  blue: "Due persone, un'unica agenzia. Hai premuto il blu: si parte da qui.",
  red: "Due persone, un'unica agenzia. Hai premuto il rosso: si parte da qui.",
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

const html = document.documentElement;
const useGL = webglAvailable() && !new URLSearchParams(location.search).has('nogl');
const N = isMobile ? 16000 : 42000;

/* ------------------------------------------------------------------ */
/* Caricamento con progresso reale                                     */
/* ------------------------------------------------------------------ */
function loadImage(src) {
  return new Promise((res) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

const count = $('.js-count');
const load = { shown: 0, target: 0 };
function track(promises) {
  let done = 0;
  promises.forEach((p) => p.finally(() => { done++; load.target = done / promises.length; }));
}

/* ------------------------------------------------------------------ */
/* Scheletro procedurale per la camminata (spazio corpo, metri, y su)  */
/* ------------------------------------------------------------------ */
// 0 bacino, 1 petto, 2 collo, 3 testa, 4-6 braccio sx, 7-9 braccio dx, 10-12 gamba sx, 13-15 gamba dx
const NJ = 16;
function pose(phase, amp, out) {
  const bob = 0.028 * amp * Math.cos(2 * phase);
  const sway = 0.018 * amp * Math.sin(phase);
  const set = (i, x, y, z) => { out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z; };
  const py = 0.95 + bob - 0.015 * amp;
  set(0, sway, py, 0);
  set(1, sway * 0.6, 1.3 + bob, 0.02 * amp);
  set(2, sway * 0.4, 1.5 + bob, 0.025 * amp);
  set(3, sway * 0.3, 1.66 + bob, 0.03 * amp);
  for (const s of [-1, 1]) {
    const legPh = phase + (s > 0 ? Math.PI : 0);
    // gamba: coscia avanti/indietro, ginocchio piegato nella fase di oscillazione
    const thigh = 0.42 * amp * Math.sin(legPh);
    const knee = amp * (0.06 + 0.7 * Math.pow(Math.max(0, Math.cos(legPh)), 1.5));
    const hx = s * 0.1 + sway, hy = py - 0.02;
    const kx = hx, ky = hy - 0.44 * Math.cos(thigh), kz = 0.44 * Math.sin(thigh);
    const shin = thigh - knee;
    const base = s > 0 ? 13 : 10;
    set(base, hx, hy, 0);
    set(base + 1, kx, ky, kz);
    set(base + 2, kx, ky - 0.44 * Math.cos(shin), kz + 0.44 * Math.sin(shin));
    // braccio: in controfase rispetto alla gamba dello stesso lato
    const arm = -0.38 * amp * Math.sin(legPh);
    const abd = 0.09;
    const sx = s * 0.19 + sway * 0.5, sy = 1.45 + bob;
    const ex = sx + s * 0.28 * Math.sin(abd), ey = sy - 0.28 * Math.cos(arm), ez = 0.28 * Math.sin(arm);
    const fore = arm + 0.12 + 0.35 * amp * Math.max(0, Math.sin(-legPh) * 0.5 + 0.5);
    const ab = s > 0 ? 7 : 4;
    set(ab, sx, sy, 0);
    set(ab + 1, ex, ey, ez);
    set(ab + 2, ex + s * 0.02, ey - 0.27 * Math.cos(fore), ez + 0.27 * Math.sin(fore));
  }
  return out;
}
const REST = pose(0, 0, new Float32Array(NJ * 3));
const restJ = (i) => [REST[i * 3], REST[i * 3 + 1], REST[i * 3 + 2]];

/* ------------------------------------------------------------------ */
/* Campionamento del ritratto in particelle                            */
/* ------------------------------------------------------------------ */
// Ogni foto ha un'inquadratura diversa: bodyH = quanti metri di corpo copre il ritaglio (dalla testa al bordo basso),
// headV = dove finisce la testa (mento) in frazione dell'altezza, frame = altezza del ritratto rispetto allo schermo.
const PERSONAS = {
  // stessa inquadratura per tutti: dalla testa al petto, testa alla stessa grandezza
  a: { bodyH: 0.42, headV: 0.6, frame: 0.94 },
  b: { bodyH: 0.42, headV: 0.6, frame: 0.94 },
};

function samplePersona(img, n, cfg) {
  const W = img.naturalWidth, H = img.naturalHeight;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, W, H).data;
  const A = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : d[(y * W + x) * 4 + 3];

  const minX = new Int32Array(H).fill(W), maxX = new Int32Array(H).fill(-1);
  const cand = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (A(x, y) > 140) { cand.push(y * W + x); if (x < minX[y]) minX[y] = x; if (x > maxX[y]) maxX[y] = x; }
  }

  // livelli automatici sulla luminosità: foto al sole e foto in interni finiscono con lo stesso contrasto
  const L = (k) => (0.2126 * d[k * 4] + 0.7152 * d[k * 4 + 1] + 0.0722 * d[k * 4 + 2]) / 255;
  const smp = Array.from({ length: 4000 }, () => L(cand[(Math.random() * cand.length) | 0])).sort((p, q) => p - q);
  const lo = smp[Math.floor(smp.length * 0.04)], hi = smp[Math.floor(smp.length * 0.985)];
  const rest = new Float32Array(n * 3), seg = new Float32Array(n * 3), off = new Float32Array(n * 3);
  const le = new Float32Array(n * 2), rnd = new Float32Array(n * 4), dir = new Float32Array(n * 3);
  const s = cfg.bodyH / H, cx0 = W / 2;
  const headY = 1.8 - cfg.headV * cfg.bodyH;
  const J = (i) => restJ(i);
  const mixJ = (a, b, t) => { const A0 = J(a), B0 = J(b); return [lerp(A0[0], B0[0], t), lerp(A0[1], B0[1], t), lerp(A0[2], B0[2], t)]; };

  // più densità sul volto (testa e collo) per leggere i lineamenti
  const faceY = H * Math.min(0.75, cfg.headV + 0.04);
  const pick = () => { for (;;) { const k = cand[(Math.random() * cand.length) | 0]; if (k / W < faceY || Math.random() < 0.42) return k; } };
  for (let i = 0; i < n; i++) {
    const k = pick();
    const px = k % W, py = (k / W) | 0;
    const o = k * 4;
    const lum = Math.pow(clamp01((L(k) - lo) / Math.max(0.05, hi - lo)), 1.35);
    let edge = 0;
    for (const [ex, ey] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if (A(px + ex, py + ey) < 140) edge = 1;
    // volume: sezione ellittica della riga, così il ritratto ha profondità quando ruota
    const hw = Math.max(1, (maxX[py] - minX[py]) / 2), rc = (maxX[py] + minX[py]) / 2;
    const dx = (px - rc) / hw;
    const zr = Math.sqrt(Math.max(0, 1 - dx * dx)) * hw * s * 0.5;
    const x = (px + Math.random() - cx0) * s, y = 1.8 - (py + Math.random()) * s;
    const z = zr * (0.75 + Math.random() * 0.25) + lum * 0.012;
    rest.set([x, y, z], i * 3);
    le.set([lum, edge], i * 2);
    rnd.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    dir.set([r * Math.cos(th), u, r * Math.sin(th)], i * 3);

    // assegnazione all'osso: la testa resta quella della foto (riconoscibile anche mentre cammina),
    // il resto del corpo si distribuisce su busto, braccia e gambe, qualunque sia l'inquadratura della foto
    let a, b, t, ox, oy, oz;
    const ang = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random());
    const part = Math.random();
    if (y > headY) { a = b = 3; t = 0; const j = J(3); ox = x - j[0]; oy = y - j[1] + (1.68 - j[1]); oz = z - j[2]; }
    else if (part < 0.4) {
      a = 0; b = 2; t = Math.random();
      ox = Math.cos(ang) * rr * (0.15 + t * 0.04); oy = 0; oz = Math.sin(ang) * rr * 0.1;
    } else if (part < 0.62) {
      const sd = Math.random() < 0.5 ? 4 : 7;
      a = Math.random() < 0.5 ? sd : sd + 1; b = a + 1; t = Math.random();
      ox = Math.cos(ang) * rr * 0.045; oy = 0; oz = Math.sin(ang) * rr * 0.045;
    } else {
      const sd = Math.random() < 0.5 ? 10 : 13;
      const thighSeg = Math.random() < 0.52;
      a = thighSeg ? sd : sd + 1; b = a + 1; t = Math.random();
      const rad = (thighSeg ? 0.075 - t * 0.02 : 0.05 - t * 0.015) * rr;
      ox = Math.cos(ang) * rad; oy = 0; oz = Math.sin(ang) * rad;
    }
    seg.set([a, b, t], i * 3);
    off.set([ox, oy, oz], i * 3);
  }
  return { rest, seg, off, le, rnd, dir };
}

/* ------------------------------------------------------------------ */
/* Shader                                                              */
/* ------------------------------------------------------------------ */
const NOISE = /* glsl */`
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }`;

const personaVert = /* glsl */`
uniform vec3 uJ[${NJ}];
uniform float uYaw, uWScale, uAppear, uMorph, uExplode, uScatter, uTime, uTilt, uSize, uPScale, uMouseF, uBodyH;
uniform vec3 uOrigin, uPOrigin, uMouse;
attribute vec3 aSeg; attribute vec3 aOff; attribute vec4 aRnd; attribute vec2 aLE; attribute vec3 aDir;
varying float vLum; varying float vEdge; varying float vAlpha; varying float vMorph;
vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c*v.x + s*v.y, -s*v.x + c*v.y); }
void main(){
  int ia = int(aSeg.x + .5), ib = int(aSeg.y + .5);
  vec3 off = aOff * uWScale; off.xz = rot(off.xz, uYaw);
  vec3 walk = mix(uJ[ia], uJ[ib], aSeg.z) + off;

  // nascita: le particelle partono dal bottone premuto e corrono a comporre il corpo
  float ap = clamp(uAppear * 1.7 - aRnd.x * 0.7, 0., 1.); ap = ap*ap*(3.-2.*ap);
  vec3 src = uOrigin + aDir * (0.15 + aRnd.y * 0.9);
  vec3 p = mix(src, walk, ap) + aDir * sin(ap * 3.1416) * (0.4 + aRnd.z * 1.2);

  // ritratto: volume ruotato dal puntatore + respiro
  vec3 por = position * uPScale; por.xz = rot(por.xz, uTilt); por += uPOrigin;
  por += aDir * 0.012 * sin(uTime * 1.6 + aRnd.w * 40.) * uPScale;
  float m = clamp(uMorph * 1.6 - aRnd.x * 0.6, 0., 1.); m = m*m*(3.-2.*m);
  p = mix(p, por, m);
  p += vec3(sin(aRnd.y*50. + uTime*2.), cos(aRnd.z*50. + uTime*1.7), sin(aRnd.w*50. + uTime*1.3)) * sin(m * 3.1416) * (0.35 + aRnd.y * 0.6);

  // repulsione dal puntatore (solo a ritratto composto)
  vec2 dm = p.xy - uMouse.xy; float dd = length(dm);
  p.xy += dm / max(dd, 1e-3) * uMouseF * exp(-dd * dd * 4.) * 0.3 * (0.5 + aRnd.z);

  // esplosione (cambio persona) e dispersione con lo scroll
  p += aDir * uExplode * (1.5 + aRnd.y * 5.) + vec3(0., uExplode * uExplode * 1.5, 0.);
  p += (aDir * vec3(2.4, 1., 2.4) + vec3(0., 3. + aRnd.z * 4., 0.)) * uScatter * (0.3 + aRnd.x);

  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.55 + aRnd.w * 0.9) * (1. + aLE.y * 0.6) / -mv.z;
  vLum = aLE.x; vEdge = aLE.y; vMorph = m;
  float fade = mix(1., smoothstep(0., .14, (position.y - (1.8 - uBodyH)) / uBodyH), m);
  vAlpha = ap * (1. - uExplode) * (1. - uScatter * 0.8) * fade;
}`;

const personaFrag = /* glsl */`
uniform vec3 uC1, uGlow;
varying float vLum; varying float vEdge; varying float vAlpha; varying float vMorph;
void main(){
  float d = length(gl_PointCoord - .5); if (d > .5) discard;
  float a = smoothstep(.5, .05, d);
  // ritratto: luci in bianco, ombre nel colore scelto, bordo acceso
  vec3 por = mix(uC1 * .5 + .02, vec3(1., .98, .96), smoothstep(.2, .72, vLum)) + uGlow * vEdge * .45;
  float pa = .22 + .78 * max(smoothstep(.16, .7, vLum), vEdge * .8);
  // camminata: figura luminosa nel colore del bottone
  vec3 wk = mix(uC1 * .8, uGlow, smoothstep(.1, .7, vLum)) + vEdge * .3;
  vec3 col = mix(wk, por, vMorph);
  float al = mix(.13, pa, vMorph);
  gl_FragColor = vec4(col, a * al * vAlpha);
}`;

const dustVert = /* glsl */`
uniform float uTime, uSize, uPull; uniform vec3 uAttract;
attribute vec4 aRnd;
varying float vA;
void main(){
  vec3 p = position;
  p.y += mod(uTime * (0.05 + aRnd.x * 0.12) + aRnd.y * 20., 20.) - 10.;
  p.x += sin(uTime * .3 + aRnd.z * 6.28) * .25;
  vec3 tp = (modelMatrix * vec4(p, 1.)).xyz;
  vec3 to = uAttract - tp; float dl = length(to);
  tp += to * uPull * smoothstep(9., 0., dl) * (0.35 + aRnd.w * 0.5);
  vec4 mv = viewMatrix * vec4(tp, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.5 + aRnd.w) / -mv.z;
  vA = 0.25 + aRnd.z * 0.6;
}`;
const dustFrag = /* glsl */`
uniform vec3 uTint; uniform float uOpacity;
varying float vA;
void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
  gl_FragColor = vec4(uTint, smoothstep(.5, 0., d) * vA * uOpacity); }`;

const bgFrag = /* glsl */`
uniform vec3 uA1, uA2, uB1, uB2; uniform float uBFill, uRad, uAspect, uTime, uRing; uniform vec2 uWave, uFocus, uRes;
varying vec2 vUv;
${NOISE}
vec3 grad(vec3 c1, vec3 c2, vec2 uv){
  vec2 q = (uv - uFocus) * vec2(uAspect, 1.);
  float n = noise(uv * 2.4 + vec2(uTime * .03, -uTime * .02));
  float r = length(q) + (n - .5) * .22;
  vec3 col = vec3(.012);
  col += c2 * smoothstep(1.15, 0., r) * .95;
  col += c1 * smoothstep(.62, 0., r) * .42;
  col += c1 * smoothstep(.42, 0., uv.y) * .12 * (0.6 + n);
  return col;
}
void main(){
  vec2 uv = vUv;
  float d = length((uv - uWave) * vec2(uAspect, 1.));
  float edge = noise(vec2(atan(uv.y - uWave.y, (uv.x - uWave.x) * uAspect) * 3., uTime * .6)) * .05;
  float inside = smoothstep(uRad + edge, uRad + edge - .015, d);
  vec3 outside = mix(vec3(.012), grad(uB1, uB2, uv), uBFill);
  vec3 col = mix(outside, grad(uA1, uA2, uv), inside);
  float ring = exp(-pow((d - uRad - edge) * 16., 2.)) * uRing;
  col += uA1 * ring * .9 + vec3(ring * .25);
  // vignetta e grana
  col *= 1. - smoothstep(.55, 1.25, length((uv - .5) * vec2(uAspect * .8, 1.)));
  col += (hash(uv * uRes + fract(uTime) * 100.) - .5) * .03;
  gl_FragColor = vec4(col, 1.);
}`;

/* ------------------------------------------------------------------ */
/* Scena                                                               */
/* ------------------------------------------------------------------ */
let stage, bg, dustLayers = [], personas = {}, lenis;
const S = { // stato animato da GSAP
  attract: new THREE.Vector3(0, 0, 0), pull: 0, dustTint: rgb('#f3f2ee'),
  mouseF: 0, tilt: 0, scatter: 0,
};
const layout = { px: 0, top: 0, g: 1, visH: 1, visW: 1, groundY: -1.6 };

function visibleAt(z) {
  const cam = stage.camera;
  const dist = cam.position.z - z;
  const h = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist;
  return { h, w: h * cam.aspect };
}
function computeLayout() {
  const { h, w } = visibleAt(0);
  layout.visH = h; layout.visW = w;
  const portrait = !isMobile && window.innerWidth > window.innerHeight * 0.9;
  layout.wide = portrait;
  if (portrait) {
    layout.top = h / 2 - h * 0.08;
    layout.px = w * 0.2;
  } else {
    layout.top = h / 2 - h * 0.41;
    layout.px = 0;
  }
  layout.groundY = -h * 0.3;
  if (bg) {
    bg.material.uniforms.uAspect.value = window.innerWidth / window.innerHeight;
    bg.material.uniforms.uRes.value.set(window.innerWidth, window.innerHeight);
    const fx = 0.5 + layout.px / w; const fy = portrait ? 0.42 : 0.3;
    bg.material.uniforms.uFocus.value.set(fx, fy);
  }
  Object.values(personas).forEach((p) => {
    const H = portrait ? h * p.cfg.frame : Math.min(h * 0.64 * p.cfg.frame, (w * 1.25) / p.aspect);
    const g = H / p.cfg.bodyH;
    const px = portrait ? Math.min(layout.px, w / 2 - (H * p.aspect) / 2 + 0.4 * H) : 0;
    p.u.uPScale.value = g;
    p.u.uBodyH.value = p.cfg.bodyH;
    p.u.uPOrigin.value.set(px, layout.top - 1.8 * g, 0);
    p.u.uSize.value = (isMobile ? 34 : 46) * stage.renderer.getPixelRatio() * Math.sqrt(window.innerHeight / 900);
  });
}

function buildScene(imgs) {
  stage = createStage({ cameraPosition: [0, 0, 10], fov: 35, toneMapping: THREE.NoToneMapping });
  const { scene } = stage;

  // sfondo: gradiente del colore scelto che si apre a onda dal bottone
  bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, .9999, 1.); }',
    fragmentShader: bgFrag, depthTest: false, depthWrite: false,
    uniforms: {
      uA1: { value: new THREE.Vector3() }, uA2: { value: new THREE.Vector3() }, uB1: { value: new THREE.Vector3() }, uB2: { value: new THREE.Vector3() },
      uBFill: { value: 0 }, uRad: { value: 0 }, uRing: { value: 0 }, uAspect: { value: 1 }, uTime: { value: 0 },
      uWave: { value: new THREE.Vector2(0.5, 0.5) }, uFocus: { value: new THREE.Vector2(0.7, 0.4) }, uRes: { value: new THREE.Vector2(1, 1) },
    },
  }));
  bg.frustumCulled = false; bg.renderOrder = -10;
  scene.add(bg);

  // polvere su tre piani di profondità (parallax con il puntatore)
  const dustCount = isMobile ? [260, 200, 90] : [700, 480, 220];
  [[-8, 30], [-2, 16], [3, 8]].forEach(([z, spread], li) => {
    const n = dustCount[li];
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), r = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      pos.set([(Math.random() - 0.5) * spread, (Math.random() - 0.5) * 20, z + (Math.random() - 0.5) * 2], i * 3);
      r.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aRnd', new THREE.BufferAttribute(r, 4));
    const m = new THREE.ShaderMaterial({
      vertexShader: dustVert, fragmentShader: dustFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uSize: { value: (li === 2 ? 70 : 38) * stage.renderer.getPixelRatio() }, uPull: { value: 0 },
        uAttract: { value: new THREE.Vector3() }, uTint: { value: new THREE.Vector3(...S.dustTint) }, uOpacity: { value: 0.0 } },
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false; pts.userData.depth = [0.15, 0.35, 0.8][li];
    scene.add(pts);
    dustLayers.push(pts);
  });

  // due persone, una per bottone (la seconda per ora usa la stessa foto)
  for (const key of ['a', 'b']) {
    const data = samplePersona(imgs[key], N, PERSONAS[key]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(data.rest, 3));
    g.setAttribute('aSeg', new THREE.BufferAttribute(data.seg, 3));
    g.setAttribute('aOff', new THREE.BufferAttribute(data.off, 3));
    g.setAttribute('aLE', new THREE.BufferAttribute(data.le, 2));
    g.setAttribute('aRnd', new THREE.BufferAttribute(data.rnd, 4));
    g.setAttribute('aDir', new THREE.BufferAttribute(data.dir, 3));
    const u = {
      uJ: { value: Array.from({ length: NJ }, () => new THREE.Vector3()) },
      uYaw: { value: 0 }, uWScale: { value: 1.3 }, uAppear: { value: 0 }, uMorph: { value: 0 }, uExplode: { value: 0 }, uScatter: { value: 0 },
      uTime: { value: 0 }, uTilt: { value: 0 }, uSize: { value: 40 }, uPScale: { value: 1 }, uMouseF: { value: 0 }, uBodyH: { value: 1 },
      uOrigin: { value: new THREE.Vector3() }, uPOrigin: { value: new THREE.Vector3() }, uMouse: { value: new THREE.Vector3(99, 99, 0) },
      uC1: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3() },
    };
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      vertexShader: personaVert, fragmentShader: personaFrag, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    pts.frustumCulled = false; pts.visible = false;
    scene.add(pts);
    personas[key] = { pts, u, cfg: PERSONAS[key], aspect: imgs[key].naturalWidth / imgs[key].naturalHeight, walk: { t: 0, amp: 1, turn: 0, side: -1, dist: 0 }, joints: new Float32Array(NJ * 3) };
  }

  computeLayout();
  stage.onResize(computeLayout);

  const mouse = new THREE.Vector3(99, 99, 0);
  window.addEventListener('pointermove', (e) => {
    mouse.set((e.clientX / window.innerWidth - 0.5) * layout.visW, -(e.clientY / window.innerHeight - 0.5) * layout.visH, 0);
  }, { passive: true });
  window.addEventListener('pointerleave', () => mouse.set(99, 99, 0));

  stage.onFrame((t, dt, ptr) => {
    bg.material.uniforms.uTime.value = t;
    dustLayers.forEach((l) => {
      const m = l.material.uniforms;
      m.uTime.value = t; m.uPull.value = S.pull; m.uAttract.value.copy(S.attract);
      m.uTint.value.set(...S.dustTint);
      l.position.x = ptr.sx * l.userData.depth * 1.4; l.position.y = ptr.sy * l.userData.depth * 0.8;
    });
    stage.camera.position.x = ptr.sx * 0.35; stage.camera.position.y = ptr.sy * 0.2;
    stage.camera.lookAt(0, 0, 0);
    for (const p of Object.values(personas)) {
      if (!p.pts.visible) continue;
      updateWalker(p);
      p.u.uTime.value = t;
      p.u.uTilt.value = lerp(p.u.uTilt.value, ptr.sx * 0.35 * S.mouseF, 0.08);
      p.u.uMouse.value.lerp(mouse, 0.15);
      p.u.uMouseF.value = S.mouseF;
      p.u.uScatter.value = S.scatter;
    }
  });
}

// Percorso: entra dal lato del bottone, in diagonale dal fondo, e si ferma davanti al ritratto
function walkPath(p, t) {
  const side = p.walk.side;
  const sx = side * layout.visW * 0.75, sz = -11, ex = layout.px, ez = -1.5;
  return [lerp(sx, ex, t), layout.groundY, lerp(sz, ez, t)];
}
const WALK_LEN = () => { const dx = layout.visW * 0.75 + Math.abs(layout.px); return Math.hypot(dx, 9.5); };

function updateWalker(p) {
  const w = p.walk;
  const ws = p.u.uWScale.value;
  const [rx, ry, rz] = walkPath(p, w.t);
  const dist = w.t * WALK_LEN();
  const stride = 1.45 * ws;
  const phase = (dist / stride) * Math.PI * 2;
  pose(phase, w.amp, p.joints);
  const a = walkPath(p, 0), b = walkPath(p, 1);
  const pathYaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
  const yaw = lerp(pathYaw, 0, w.turn);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (let i = 0; i < NJ; i++) {
    const x = p.joints[i * 3] * ws, y = p.joints[i * 3 + 1] * ws, z = p.joints[i * 3 + 2] * ws;
    p.u.uJ.value[i].set(rx + c * x + s * z, ry + y, rz - s * x + c * z);
  }
  // stessa rotazione dello shader (rot(v,a) = [c*x + s*z, -s*x + c*z])
  p.u.uYaw.value = yaw;
}

/* ------------------------------------------------------------------ */
/* Sequenze                                                            */
/* ------------------------------------------------------------------ */
function screenToWorld(x, y) {
  return new THREE.Vector3((x / window.innerWidth - 0.5) * layout.visW, -(y / window.innerHeight - 0.5) * layout.visH, 0);
}
function setThemeUniforms(p, th) {
  p.u.uC1.value.set(...rgb(th.c1));
  p.u.uGlow.value.set(...rgb(th.glow));
}

let current = null;
let busy = false;

// onda di colore dal punto (x, y) dello schermo; prima l'esterno resta com'era
function wave(th, x, y, prev) {
  const u = bg.material.uniforms;
  if (prev) { u.uB1.value.set(...rgb(prev.c1)); u.uB2.value.set(...rgb(prev.c2)); u.uBFill.value = 1; }
  else u.uBFill.value = 0;
  u.uA1.value.set(...rgb(th.c1)); u.uA2.value.set(...rgb(th.c2));
  u.uWave.value.set(x / window.innerWidth, 1 - y / window.innerHeight);
  u.uRad.value = 0; u.uRing.value = 1;
  return gsap.timeline()
    .to(u.uRad, { value: 2.4, duration: 2.2, ease: 'power2.inOut' })
    .to(u.uRing, { value: 0, duration: 0.8, ease: 'power1.in' }, 1.4);
}

function enterPersona(theme, fromX, fromY) {
  const th = THEMES[theme];
  const p = personas[th.persona];
  setThemeUniforms(p, th);
  p.pts.visible = true;
  p.walk.side = th.side; p.walk.t = 0; p.walk.amp = 1; p.walk.turn = 0;
  Object.assign(p.u.uAppear, { value: 0 }); p.u.uMorph.value = 0; p.u.uExplode.value = 0;
  p.u.uOrigin.value.copy(screenToWorld(fromX, fromY));
  p.u.uOrigin.value.z = 2;
  updateWalker(p);

  const tl = gsap.timeline();
  if (reducedMotion) {
    p.walk.t = 1; p.walk.amp = 0; p.walk.turn = 1; p.u.uAppear.value = 1;
    tl.to(p.u.uMorph, { value: 1, duration: 0.01 });
    return tl;
  }
  tl.to(p.u.uAppear, { value: 1, duration: 2.4, ease: 'power2.out' }, 0)
    .to(p.walk, { t: 1, duration: 5.2, ease: 'power1.inOut' }, 0.2)
    .to(p.walk, { amp: 0, duration: 1.3, ease: 'power2.out' }, 4.4)
    .to(p.walk, { turn: 1, duration: 1.2, ease: 'power2.inOut' }, 4.1)
    .to(p.u.uMorph, { value: 1, duration: 2.6, ease: 'power3.inOut' }, 5.0);
  return tl;
}

function updateCopy(theme) {
  const th = THEMES[theme];
  const other = THEMES[th.other];
  html.dataset.theme = theme;
  $('.js-index').textContent = th.index;
  $('.js-theme-name').textContent = th.name;
  $('.js-lead').textContent = LEADS[theme];
  $('.js-switch-label').textContent = `Ora premi il ${other.name.toLowerCase()}`;
  $('.js-switch').setAttribute('aria-label', `Premi il bottone ${other.name.toLowerCase()}: entra l'altra persona`);
  const fb = $('.hero__fallback');
  if (fb) fb.src = `media/persona-${th.persona}.webp`;
}

function revealHero(delay = 0) {
  const tl = gsap.timeline({ delay });
  tl.set(['.hero__copy', '.hero__scroll'], { visibility: 'visible' })
    .to('.nav', { autoAlpha: 1, duration: 1, ease: 'power2.out' }, 0)
    .fromTo('.hero__word .c', { yPercent: 110 }, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.035 }, 0)
    .fromTo(['.hero__kicker', '.hero__lead', '.switch', '.hero__scroll'], { autoAlpha: 0, y: 18 },
      { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.08, clearProps: 'transform' }, 0.35);
  return tl;
}

function splitWords() {
  $$('.hero__word').forEach((w) => {
    w.innerHTML = [...w.textContent].map((ch) => `<span class="c">${ch}</span>`).join('');
  });
}

function unlock() {
  document.body.classList.remove('is-locked');
  $('.intro')?.remove();
  if (lenis) lenis.start();
  ScrollTrigger.refresh();
  setupScroll();
}

function choose(theme, btn) {
  if (busy) return;
  busy = true;
  const th = THEMES[theme];
  const r = btn.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  current = theme;
  updateCopy(theme);
  if (introTl) introTl.progress(1).kill();
  btn.classList.add('is-pressed');
  $$('.js-pick').forEach((b) => { b.disabled = true; });

  const otherBtn = $$('.js-pick').find((b) => b !== btn);
  const tl = gsap.timeline();
  tl.to(otherBtn.closest('.pick'), { scale: 0.6, autoAlpha: 0, filter: 'blur(8px)', duration: 0.6, ease: 'power3.in' }, 0.05)
    .to([...$$('.intro__title, .intro__hint, .intro__or'), btn.parentElement.querySelector('.pick__label')], { autoAlpha: 0, y: -10, duration: 0.5, ease: 'power2.in' }, 0)
    .to(btn, { scale: 0.2, autoAlpha: 0, duration: 0.55, ease: 'back.in(2)' }, 0.25);

  if (!useGL) {
    tl.add(() => { $('.intro').style.display = 'none'; unlock(); revealHero(); busy = false; }, 0.9);
    return;
  }
  S.attract.copy(screenToWorld(cx, cy)); S.attract.z = 0;
  tl.to(S, { pull: 1.2, duration: 0.5, ease: 'power2.in' }, 0)
    .add(() => { S.dustTint = rgb(th.glow); }, 0.3)
    .to(S, { pull: 0, duration: 2.2, ease: 'power2.out' }, 0.7)
    .add(wave(th, cx, cy, null), 0.3)
    .add(enterPersona(theme, cx, cy), 0.55)
    .add(() => { S.mouseF = 1; busy = false; unlock(); }, reducedMotion ? 1 : 7.6)
    .add(revealHero(), reducedMotion ? 0.9 : 6.6);
}

function switchPersona() {
  if (busy || !current) return;
  const btn = $('.js-switch');
  const r = btn.querySelector('.switch__dot').getBoundingClientRect();
  const goTo = () => {
    busy = true;
    const prevTh = THEMES[current];
    const next = prevTh.other;
    const th = THEMES[next];
    const prevP = personas[prevTh.persona];
    if (!useGL) { current = next; updateCopy(next); busy = false; return; }
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    current = next;
    gsap.to(S, { mouseF: 0, duration: 0.4 });
    const tl = gsap.timeline({ onComplete: () => { busy = false; } });
    tl.to(['.hero__copy', '.hero__scroll'], { autoAlpha: 0, y: -14, duration: 0.5, ease: 'power2.in' }, 0)
      .to(prevP.u.uExplode, { value: 1, duration: 1.4, ease: 'power2.in' }, 0)
      .add(() => { prevP.pts.visible = false; prevP.u.uExplode.value = 0; }, 1.45)
      .add(() => { S.dustTint = rgb(th.glow); updateCopy(next); }, 0.5)
      .add(wave(th, cx, cy, prevTh), 0.25)
      .add(enterPersona(next, cx, cy), 0.6)
      .set(['.hero__copy', '.hero__scroll'], { clearProps: 'transform', autoAlpha: 1 }, reducedMotion ? 1 : 6.4)
      .add(revealHero(), reducedMotion ? 1 : 6.4)
      .to(S, { mouseF: 1, duration: 0.6 }, reducedMotion ? 1.2 : 7.4);
  };
  if (window.scrollY > 4 && lenis) { lenis.scrollTo(0, { duration: 1, onComplete: goTo }); }
  else { window.scrollTo(0, 0); goTo(); }
}

let scrollReady = false;
function setupScroll() {
  if (scrollReady) return;
  scrollReady = true;
  // hero: lo scroll disperde il ritratto in polvere mentre il titolo scivola via
  // sezione pinnata: il ritratto si scioglie in polvere, il titolo si allarga e svanisce
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=90%', scrub: 0.8, pin: true } })
    .to(S, { scatter: 1, ease: 'power1.in', duration: 1 }, 0)
    .to('.hero__title', { yPercent: -20, letterSpacing: '-0.02em', autoAlpha: 0, ease: 'power1.in', duration: 1 }, 0)
    .to(['.hero__lead', '.hero__kicker', '.hero__scroll', '.switch'], { autoAlpha: 0, ease: 'none', duration: 0.35 }, 0);
  $$('.next').forEach((sec) => {
    gsap.from(sec.querySelector('.next__title'), { yPercent: 40, autoAlpha: 0, ease: 'expo.out', duration: 1.2,
      scrollTrigger: { trigger: sec, start: 'top 75%' } });
  });
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
let introTl;
function intro() {
  const choice = $('.intro__choice');
  const tl = introTl = gsap.timeline();
  // la linea si chiude, poi le due metà si separano e diventano i due bottoni
  tl.to('.intro__count', { autoAlpha: 0, y: -20, duration: 0.5, ease: 'power2.in' }, 0)
    .to('.intro__brand', { autoAlpha: 0, duration: 0.4 }, 0)
    .to('.intro__half--l', { scaleX: 0, transformOrigin: 'left', duration: 0.6, ease: 'power3.in' }, 0.2)
    .to('.intro__half--r', { scaleX: 0, transformOrigin: 'right', duration: 0.6, ease: 'power3.in' }, 0.2)
    .to('.intro__line', { autoAlpha: 0, duration: 0.2 }, 0.75)
    .set(choice, { visibility: 'visible' }, 0.7)
    .fromTo('.js-pick', { scale: 0.05 }, { scale: 1, duration: 1.3, ease: 'elastic.out(1, 0.55)', stagger: 0.12 }, 0.75)
    .fromTo(['.pick__label', '.intro__or'], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, 1.2)
    .fromTo('.intro__title .line', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.1 }, 1.0)
    .fromTo('.intro__hint', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, 1.5)
    .add(() => { $('.intro__load')?.remove(); }, 1.6);
  if (useGL) {
    tl.to(dustLayers.map((l) => l.material.uniforms.uOpacity), { value: 1, duration: 2, ease: 'power1.out' }, 0.6);
  }

  // il bottone attira la polvere e tinge l'ambiente quando ci passi sopra
  $$('.js-pick').forEach((btn) => {
    const th = THEMES[btn.dataset.theme];
    const hover = () => {
      if (busy || !useGL) return;
      const r = btn.getBoundingClientRect();
      S.attract.copy(screenToWorld(r.left + r.width / 2, r.top + r.height / 2));
      gsap.to(S, { pull: 0.45, duration: 0.8, ease: 'power2.out' });
      S.dustTint = rgb(th.glow);
    };
    const leave = () => { if (busy || !useGL) return; gsap.to(S, { pull: 0, duration: 1, ease: 'power2.out' }); S.dustTint = rgb('#f3f2ee'); };
    btn.addEventListener('pointerenter', hover);
    btn.addEventListener('focus', hover);
    btn.addEventListener('pointerleave', leave);
    btn.addEventListener('blur', leave);
    // attrazione magnetica della calotta
    if (window.matchMedia('(pointer: fine)').matches) {
      const cap = btn.querySelector('.tb__cap');
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'power3' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'power3' });
      const cxTo = gsap.quickTo(cap, 'x', { duration: 0.5, ease: 'power3' });
      const cyTo = gsap.quickTo(cap, 'y', { duration: 0.5, ease: 'power3' });
      btn.parentElement.addEventListener('pointermove', (e) => {
        if (busy) return;
        const r = btn.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        xTo(dx * 0.18); yTo(dy * 0.18); cxTo(dx * 0.08); cyTo(dy * 0.08 - 7);
      });
      btn.parentElement.addEventListener('pointerleave', () => { xTo(0); yTo(0); cxTo(0); cyTo(-7); });
    }
    btn.addEventListener('click', () => choose(btn.dataset.theme, btn));
  });
}

async function start() {
  splitWords();
  lenis = smoothScroll();
  if (lenis) lenis.stop();
  window.scrollTo(0, 0);
  if (!useGL) noWebGLFallback();

  const pa = loadImage('media/persona-a.png');
  const pb = loadImage('media/persona-b.png');
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  track([pa, pb, fonts]);

  gsap.to('.intro__half', { scaleX: 0.04, duration: 0.6, ease: 'power2.out' });
  const counter = gsap.ticker.add(() => {
    load.shown += (load.target - load.shown) * 0.08;
    if (load.target === 1 && load.shown > 0.995) load.shown = 1;
    const v = Math.round(load.shown * 100);
    count.textContent = String(v).padStart(3, '0');
    gsap.set('.intro__half', { scaleX: Math.max(0.04, load.shown) });
  });

  const [a, b] = await Promise.all([pa, pb, fonts]);
  if (useGL && a && b) {
    try { buildScene({ a, b }); } catch (e) { console.warn(e); noWebGLFallback(); }
  }
  // attesa che il contatore arrivi a 100 prima di aprire la scelta
  await new Promise((res) => { const iv = setInterval(() => { if (load.shown >= 1) { clearInterval(iv); res(); } }, 50); });
  gsap.ticker.remove(counter);
  customCursor();
  intro();
  $('.js-switch').addEventListener('click', switchPersona);
}

start();

// scorciatoie di test: ?pick=blue|red salta la scelta
const auto = new URLSearchParams(location.search).get('pick');
if (auto && THEMES[auto]) {
  const iv = setInterval(() => {
    const btn = $(`.js-pick[data-theme="${auto}"]`);
    if (btn && $('.intro__choice').style.visibility === 'visible' && gsap.getProperty(btn, 'scale') > 0.9) { clearInterval(iv); btn.click(); }
  }, 100);
}
