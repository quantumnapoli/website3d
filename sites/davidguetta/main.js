// David Guetta — v2.2
// Apertura tutta guidata dallo scroll: primo piano di David, la scritta SIX TIMES / WORLD NO. 1 passa DIETRO
// di lui (sfondo, scritta, sagoma su tre piani), la camera si allarga sulle braccia aperte, poi la foto si sgretola
// in particelle. Le stesse particelle attraversano tutto il sito: logo, onda sonora, mirror ball, 7, numeri,
// ventaglio di laser, 6, monolito, di nuovo logo. A ogni blocco cambia il colore: il nuovo fondo si apre a cerchio
// dal punto in cui stanno le particelle.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';

const lenis = smoothScroll();
customCursor();
autoReveal();

const M = isMobile;
const vh = () => window.innerHeight;

// colori dei blocchi: [fondo, testo e particelle]
const C = { ink: '#0b0b0c', bone: '#eeebe3', blue: '#2433ff', orange: '#ff5a1f', lime: '#d7ff3d' };
const THEME = {
  ink: [C.ink, C.bone], bone: [C.bone, C.ink], blue: [C.blue, C.bone],
  orange: [C.orange, C.ink], lime: [C.lime, C.ink], rave: [C.ink, C.lime],
};

/* ------------------------------------------------------------------ */
/* NAV: anno corrente e avanzamento                                    */
/* ------------------------------------------------------------------ */
const nav = document.querySelector('.nav');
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
/* LETTER SHUFFLE (catalogo 046)                                       */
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
  ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => shuffle(el) });
});

/* ------------------------------------------------------------------ */
/* MANIFESTO (catalogo 006): le parole si accendono con lo scroll      */
/* ------------------------------------------------------------------ */
let introProgress = 0;
document.querySelectorAll('[data-highlight]').forEach((el) => {
  el.innerHTML = el.innerHTML.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="hw">${w}</span>`)).join('');
  if (reducedMotion) return;
  gsap.to(el.querySelectorAll('.hw'), {
    opacity: 1, stagger: 0.12, ease: 'none',
    scrollTrigger: { trigger: '#intro', start: 'top top', end: 'bottom bottom', scrub: 0.4, onUpdate: (s) => { introProgress = s.progress; } },
  });
});

/* ------------------------------------------------------------------ */
/* PAROLE CHE PRENDONO PESO: da Thin larga a Black stretta              */
/* ------------------------------------------------------------------ */
document.querySelectorAll('[data-weigh]').forEach((el) => {
  const inSix = el.closest('#six');
  gsap.fromTo(el, { '--g': 100, '--t': '0.2em' }, {
    '--g': 900, '--t': '-0.04em', ease: 'none',
    scrollTrigger: inSix
      ? { trigger: '#six', start: 'top 70%', end: 'top -40%', scrub: 0.5 }
      : { trigger: el, start: 'top 95%', end: 'top 25%', scrub: 0.5 },
  });
});

/* ------------------------------------------------------------------ */
/* ALBUM: la riga al centro dello schermo prende peso (anche su touch) */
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
/* SINGOLI (catalogo 024): righe opposte che si inclinano con la velocità */
/* ------------------------------------------------------------------ */
const rows = gsap.utils.toArray('.hits__row');
rows.forEach((row) => {
  const dir = parseFloat(row.dataset.dir) || -1;
  gsap.fromTo(row, { xPercent: dir < 0 ? 0 : -30 }, {
    xPercent: dir < 0 ? -30 : 0, ease: 'none',
    scrollTrigger: { trigger: '.hits', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
  });
});
if (!reducedMotion) {
  const skewTo = rows.map((r) => gsap.quickTo(r, 'skewX', { duration: 0.5, ease: 'power3' }));
  ScrollTrigger.create({
    trigger: '.hits', start: 'top bottom', end: 'bottom top',
    onUpdate: (self) => {
      const v = gsap.utils.clamp(-14, 14, self.getVelocity() / -160);
      skewTo.forEach((fn, i) => fn(i ? -v : v));
    },
    onLeave: () => skewTo.forEach((fn) => fn(0)), onLeaveBack: () => skewTo.forEach((fn) => fn(0)),
  });
}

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
/* PARTICELLE: forme                                                   */
/* ------------------------------------------------------------------ */
const N = M ? 14000 : 30000;

// la foto (su mobile un ritaglio più verticale): versione da mostrare, sagoma ritagliata, mappa di luminanza
// (L = luce, A = sagoma). face = posizione del viso in uv, centro dello zoom iniziale.
const PHOTO = M
  ? { src: 'media/photo/guetta-m.jpg', fig: 'media/photo/guetta-m-fig.webp', lum: 'media/photo/guetta-m-lum.png', focus: [0.5, 0.45], face: [0.517, 0.41] }
  : { src: 'media/photo/guetta.jpg', fig: 'media/photo/guetta-fig.webp', lum: 'media/photo/guetta-lum.png', focus: [0.5, 0.42], face: [0.514, 0.39] };

// numeri casuali ripetibili: ricampionando la foto al resize le particelle restano dove erano
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// campiona i pixel pieni di un disegno su canvas e li porta nello spazio 3D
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
  const k = Math.min(maxW / (x1 - x0 || 1), maxH / (y1 - y0 || 1));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  for (let i = 0; i < N; i++) {
    const j = ((Math.random() * count) | 0) * 2;
    out[i * 3] = (pts[j] - cx + Math.random() * 2) * k;
    out[i * 3 + 1] = -(pts[j + 1] - cy + Math.random() * 2) * k;
    out[i * 3 + 2] = (Math.random() - 0.5) * depth;
  }
  return out;
}

const DISPLAY = '"Guetta Display", Urbanist, sans-serif';
function textShape(str, size) {
  return sampleCanvas((ctx, w, h) => {
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 320px ${DISPLAY}`;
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
      tot += m * (0.1 + Math.pow(lumData[o] / 255, 1.35));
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
    out[i * 3] = ((px + r()) / lw - 0.5) * w + ox;
    out[i * 3 + 1] = (0.5 - (py + r()) / lh) * h + oy;
    out[i * 3 + 2] = (r() - 0.5) * 0.12 + (lumData[k * 4] / 255) * 0.3;
  }
  return out;
}

// onda sonora: cinque fili quasi sovrapposti; lo shader li fa vibrare (z = fase del filo)
function waveShape() {
  const out = new Float32Array(N * 3);
  const W = M ? 4.2 : 9.5;
  for (let i = 0; i < N; i++) {
    const k = i % 5;
    out[i * 3] = (Math.random() * 2 - 1) * W;
    out[i * 3 + 1] = (k - 2) * 0.05 + (Math.random() - 0.5) * 0.035;
    out[i * 3 + 2] = (k - 2) * 0.35;
  }
  return out;
}

// mirror ball: tessere su paralleli e meridiani, lo shader la fa girare
function ballShape(R) {
  const out = new Float32Array(N * 3);
  const rowsN = Math.round(Math.sqrt(N / 2.2));
  let i = 0;
  for (let r = 0; r < rowsN && i < N; r++) {
    const phi = Math.PI * (r + 0.5) / rowsN;
    const ring = Math.max(6, Math.round(rowsN * 2.2 * Math.sin(phi)));
    for (let c = 0; c < ring && i < N; c++, i++) {
      const th = ((c + (r % 2) * 0.5) / ring) * Math.PI * 2;
      out[i * 3] = R * Math.sin(phi) * Math.cos(th);
      out[i * 3 + 1] = R * Math.cos(phi);
      out[i * 3 + 2] = R * Math.sin(phi) * Math.sin(th);
    }
  }
  for (; i < N; i++) { const j = (Math.random() * i) | 0; out.copyWithin(i * 3, j * 3, j * 3 + 3); }
  return out;
}

// ventaglio di laser: raggi che partono dal basso, lo shader li fa oscillare
function laserShape() {
  const out = new Float32Array(N * 3);
  const rays = M ? 9 : 13, L = M ? 7 : 9.5;
  for (let i = 0; i < N; i++) {
    const k = i % rays;
    const a = (-0.42 + 0.84 * (k / (rays - 1))) * Math.PI;
    const d = Math.pow(Math.random(), 0.8) * L;
    const jit = (Math.random() - 0.5) * 0.03;
    out[i * 3] = Math.sin(a) * d + Math.cos(a) * jit;
    out[i * 3 + 1] = Math.cos(a) * d - Math.sin(a) * jit;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.1;
  }
  return out;
}

// polvere: campo ampio e profondo, fondo mentre si legge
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
    let x, y;
    const z = (Math.random() - 0.5) * D * 2;
    if (Math.random() < 0.55) {
      if (Math.random() < 0.5) { x = Math.random() < 0.5 ? -W : W; y = (Math.random() * 2 - 1) * H; }
      else { y = Math.random() < 0.5 ? -H : H; x = (Math.random() * 2 - 1) * W; }
      x += (Math.random() - 0.5) * 0.03; y += (Math.random() - 0.5) * 0.03;
    } else {
      x = (Math.random() * 2 - 1) * W; y = (Math.random() * 2 - 1) * H;
    }
    out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* SHADER                                                              */
/* ------------------------------------------------------------------ */
// rumore condiviso da foto e particelle: lo stesso punto si spegne nella foto e si accende nei punti
const NOISE = /* glsl */`
  uniform vec2 uPlane;
  uniform vec2 uPlaneOff;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  // soglia per un punto del piano della foto: rumore + discesa dall'alto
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
  uniform float uMix, uTime, uScatter, uSize, uPR, uAlpha, uAlphaFrom, uAlphaTo, uReveal, uModeFrom, uModeTo, uWaveAmp;
  uniform vec3 uMouse;
  varying float vAlpha;
  // movimento proprio di alcune forme: 1 onda, 2 rotazione (mirror ball), 3 oscillazione (laser)
  vec3 motion(vec3 p, float mode) {
    if (mode > 0.5 && mode < 1.5) {
      float env = 1.0 - smoothstep(${M ? '2.5, 4.6' : '5.0, 9.8'}, abs(p.x));
      p.y += (sin(p.x * ${M ? '2.2' : '1.25'} + uTime * 2.1 + p.z * 3.0) * 0.55 + sin(p.x * ${M ? '5.1' : '3.1'} - uTime * 2.9 + p.z * 5.0) * 0.22) * env * uWaveAmp;
      p.z *= 0.2;
    } else if (mode > 1.5 && mode < 2.5) {
      float a = uTime * 0.35; float c = cos(a), s = sin(a);
      p.xz = mat2(c, -s, s, c) * p.xz;
    } else if (mode > 2.5) {
      float a = sin(uTime * 0.7) * 0.2; float c = cos(a), s = sin(a);
      p.xy = mat2(c, -s, s, c) * p.xy;
    }
    return p;
  }
  void main() {
    float d = aRnd.x * 0.35;
    float m = clamp((uMix - d) / 0.65, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 p = mix(motion(aFrom, uModeFrom), motion(aTo, uModeTo), m);
    // a metà passaggio le particelle si aprono e si richiudono
    float burst = sin(3.14159 * m) + uScatter;
    vec3 dir = normalize(vec3(aRnd.y - 0.5, aRnd.z - 0.5, aRnd.w - 0.5) + 1e-4);
    p += dir * burst * (0.8 + aRnd.w * 2.2);
    p += vec3(sin(uTime * 0.6 + aRnd.y * 40.0), cos(uTime * 0.5 + aRnd.z * 40.0), sin(uTime * 0.4 + aRnd.x * 30.0)) * (0.006 + 0.04 * burst);
    // il puntatore (o il dito) le scosta
    vec2 dm = p.xy - uMouse.xy;
    float push = (1.0 - smoothstep(0.0, 0.9, length(dm))) * uMouse.z;
    p.xy += normalize(dm + 1e-4) * push * 0.42;
    p.z += push * 0.6;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPR * (0.8 + aRnd.x * 0.45) * (10.0 / -mv.z);
    vAlpha = uAlpha * mix(uAlphaFrom, uAlphaTo, m) * (0.75 + 0.25 * aRnd.w) * (1.0 - 0.35 * clamp(burst, 0.0, 1.0));
    // sulla foto i punti si accendono dove la foto si sgretola (uReveal = 1 fuori dalla foto)
    float th = uReveal * 1.24 - 0.12;
    float cr = crumble(aFrom.xy);
    vAlpha *= smoothstep(cr - 0.02, cr + 0.06, th);
  }
`;
const FRAG = /* glsl */`
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float a = smoothstep(0.5, 0.12, r) * vAlpha;
    gl_FragColor = vec4(uColor * a, a);
  }
`;

// piani della foto (sfondo e sagoma): stesso rumore delle particelle, in coordinate del gruppo
const PLANE_VERT = /* glsl */`
  uniform vec2 uPlane;
  uniform vec2 uPlaneOff;
  varying vec2 vUv;
  varying vec2 vPos;
  void main() {
    vUv = uv;
    vPos = position.xy * uPlane + uPlaneOff;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const PLANE_FRAG = NOISE + /* glsl */`
  uniform sampler2D uMap;
  uniform float uReveal, uLight, uEdge;
  varying vec2 vUv;
  varying vec2 vPos;
  void main() {
    vec4 t = texture2D(uMap, vUv);
    vec3 c = t.rgb * uLight;
    float th = uReveal * 1.24 - 0.12;
    float n = crumble(vPos);
    float keep = 1.0 - smoothstep(n - 0.04, n + 0.02, th);
    // sul bordo che si sgretola, una linea di luce
    float edge = (1.0 - smoothstep(0.0, 0.05, abs(th - n))) * step(0.001, uReveal) * step(uReveal, 0.999);
    c += vec3(edge * 0.6) * keep;
    float fe = mix(1.0, smoothstep(0.0, 0.07, vUv.y) * smoothstep(1.0, 0.93, vUv.y) * smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x), uEdge);
    float a = t.a * keep * fe;
    gl_FragColor = vec4(c * a, a);
  }
`;
const TEXT_VERT = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const TEXT_FRAG = /* glsl */`
  uniform sampler2D uMap;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float a = texture2D(uMap, vUv).a * uOpacity;
    gl_FragColor = vec4(vec3(0.933, 0.922, 0.89) * a, a);
  }
`;

function textTexture(str) {
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  const fs = 300;
  ctx.font = `900 ${fs}px ${DISPLAY}`;
  const w = Math.ceil(ctx.measureText(str).width + fs * 0.2);
  cv.width = Math.min(4096, w); cv.height = Math.round(fs * 1.05);
  const k = cv.width / w;
  ctx.scale(k, k);
  ctx.font = `900 ${fs}px ${DISPLAY}`;
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
  ctx.fillText(str, fs * 0.1, cv.height / k / 2 + fs * 0.04);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  return { tex, aspect: cv.width / cv.height };
}

/* ------------------------------------------------------------------ */
/* SCENA                                                               */
/* ------------------------------------------------------------------ */
function buildScene(logoImg, photoImg, figImg, lumImg) {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 10], toneMapping: THREE.NoToneMapping });
  const { scene, camera, renderer } = stage;

  // inquadratura della foto: copre lo schermo (in verticale si adatta alla larghezza e sfuma sopra e sotto)
  const lcv = document.createElement('canvas'); lcv.width = lumImg.naturalWidth; lcv.height = lumImg.naturalHeight;
  const lctx = lcv.getContext('2d', { willReadFrequently: true });
  lctx.drawImage(lumImg, 0, 0);
  const lumData = lctx.getImageData(0, 0, lcv.width, lcv.height).data;
  const PA = photoImg.naturalWidth / photoImg.naturalHeight;
  const visSize = () => {
    const h = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return [h * camera.aspect, h];
  };
  function photoFit() {
    const [visW, visH] = visSize();
    let w, h, edge = 0;
    if (camera.aspect < 1.2 && PA > camera.aspect * 1.25) { w = visW * 1.12; h = w / PA; edge = 1; }
    else if (visW / visH > PA) { w = visW * 1.06; h = w / PA; }
    else { h = visH * 1.06; w = h * PA; }
    const [fx, fy] = PHOTO.focus;
    const mx = Math.max(0, (w - visW) / 2), my = Math.max(0, (h - visH) / 2);
    const ox = THREE.MathUtils.clamp((0.5 - fx) * w, -mx, mx);
    const oy = THREE.MathUtils.clamp((fy - 0.5) * h, -my, my);
    const u0 = (-visW / 2 - ox) / w + 0.5, u1 = (visW / 2 - ox) / w + 0.5;
    const v0 = 0.5 - (visH / 2 - oy) / h, v1 = 0.5 - (-visH / 2 - oy) / h;
    const face = [(PHOTO.face[0] - 0.5) * w + ox, (0.5 - PHOTO.face[1]) * h + oy];
    return { w, h, ox, oy, u0, u1, v0, v1, edge, face };
  }
  let fit = photoFit();

  // forme (indice → blocco)
  const logoW = M ? 2.7 : 6.4;
  const numH = M ? 1.6 : 3.0;
  const S = { photo: 0, logo: 1, wave: 2, ball: 3, seven: 4, field: 5, n14: 6, n2: 7, n1b: 8, n55: 9, n22: 10, laser: 11, six: 12, mono: 13 };
  const shapes = [
    photoShape(lumData, lcv.width, lcv.height, fit),
    logoShape(logoImg, logoW),
    waveShape(),
    ballShape(M ? 1.25 : 1.55),
    textShape('7', numH),
    fieldShape(),
    textShape('14', numH),
    textShape('2', numH),
    textShape('1B', numH),
    textShape('55', numH),
    textShape('22', numH),
    laserShape(),
    textShape('6', numH * 1.2),
    monolithShape(),
  ];
  const MODE = { [S.wave]: 1, [S.ball]: 2, [S.laser]: 3 };
  // posizione, scala, opacità per forma (desktop / mobile)
  const NX = M ? 0 : 2.5, NY = M ? 1.25 : 0.1;
  const layout = [];
  layout[S.photo] = { x: 0, y: 0, s: 1, a: M ? 0.9 : 0.85 };
  layout[S.logo] = { x: 0, y: M ? 0.35 : 0.15, s: 1, a: 1 };
  layout[S.wave] = { x: 0, y: M ? -2.1 : -2.25, s: 1, a: 0.95 };
  layout[S.ball] = { x: M ? 1.4 : 3.6, y: M ? 2.25 : 1.55, s: M ? 0.75 : 0.8, a: M ? 0.55 : 1 };
  layout[S.seven] = { x: M ? 0.7 : 3.1, y: M ? 1.5 : 0, s: M ? 0.8 : 1.15, a: M ? 0.55 : 1 };
  layout[S.field] = { x: 0, y: 0, s: 1, a: 0.4 };
  [S.n14, S.n2, S.n1b, S.n55, S.n22].forEach((k) => { layout[k] = { x: NX, y: NY, s: 1, a: 1 }; });
  layout[S.laser] = { x: 0, y: M ? -3.4 : -3.3, s: 1, a: 0.9 };
  layout[S.six] = { x: M ? 0.5 : 2.9, y: M ? 1.1 : 0.2, s: 1, a: 1 };
  layout[S.mono] = { x: M ? 0.9 : 2.9, y: M ? 1.0 : 0, s: M ? 0.55 : 1, a: 1 };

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

  const uPlane = { value: new THREE.Vector2(fit.w, fit.h) };
  const uPlaneOff = { value: new THREE.Vector2(fit.ox, fit.oy) };
  const uniforms = {
    uMix: { value: 0 }, uTime: { value: 0 }, uScatter: { value: 0 },
    uSize: { value: M ? 2.4 : 2.8 }, uPR: { value: renderer.getPixelRatio() },
    uAlpha: { value: 1 }, uAlphaFrom: { value: 1 }, uAlphaTo: { value: 1 },
    uMouse: { value: new THREE.Vector3(99, 99, 0) }, uColor: { value: new THREE.Color(C.bone) },
    uReveal: { value: 0 }, uPlane, uPlaneOff, uModeFrom: { value: 0 }, uModeTo: { value: 0 }, uWaveAmp: { value: 0.4 },
  };
  const blendOpts = { transparent: true, depthWrite: false, depthTest: false, premultipliedAlpha: true };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, ...blendOpts }));
  points.frustumCulled = false;
  points.renderOrder = 2;
  const group = new THREE.Group();
  scene.add(group);

  // apertura: sfondo (foto), scritta, sagoma — tre piani, nell'ordine
  const photoGroup = new THREE.Group();
  group.add(photoGroup);
  const mkTex = (im) => {
    const t = new THREE.Texture(im);
    t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  };
  const planeOf = (im, order) => {
    const u = { uMap: { value: mkTex(im) }, uReveal: { value: 0 }, uLight: { value: 0 }, uEdge: { value: fit.edge }, uPlane, uPlaneOff };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: PLANE_VERT, fragmentShader: PLANE_FRAG, uniforms: u, ...blendOpts }));
    mesh.renderOrder = order; mesh.frustumCulled = false;
    return { mesh, u };
  };
  const bgP = planeOf(photoImg, -3);
  const figP = planeOf(figImg, -1);
  photoGroup.add(bgP.mesh, figP.mesh);
  const placePlanes = () => {
    [bgP, figP].forEach(({ mesh, u }) => { mesh.scale.set(fit.w, fit.h, 1); mesh.position.set(fit.ox, fit.oy, 0); u.uEdge.value = fit.edge; });
    uPlane.value.set(fit.w, fit.h); uPlaneOff.value.set(fit.ox, fit.oy);
  };
  placePlanes();

  // la scritta che passa dietro di lui: due righe in direzioni opposte
  const lines = [['SIX TIMES', 1], ['WORLD NO. 1', -1]].map(([str, dir], i) => {
    const { tex, aspect } = textTexture(str);
    const u = { uMap: { value: tex }, uOpacity: { value: 0 } };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: TEXT_VERT, fragmentShader: TEXT_FRAG, uniforms: u, ...blendOpts }));
    mesh.renderOrder = -2; mesh.frustumCulled = false;
    photoGroup.add(mesh);
    return { mesh, u, aspect, dir, i, w: 1, lh: 1, visW: 1 };
  });
  const placeLines = () => {
    const [visW, visH] = visSize();
    const lh = M ? visW * 0.3 : visH * 0.3;
    lines.forEach((l) => { l.mesh.scale.set(lh * l.aspect, lh, 1); l.w = lh * l.aspect; l.visW = visW; l.lh = lh; });
  };
  placeLines();
  group.add(points);

  // sezione → forma e colori: la forma resta ferma per quasi tutta la sezione e cambia nel passaggio
  const plan = [
    ['#hero', S.photo], ['#mark', S.logo], ['#intro', S.wave], ['#paris', S.ball], ['#albums', M ? S.field : S.seven], ['#hits', S.field],
    ['#n14', S.n14], ['#n2', S.n2], ['#n1b', S.n1b], ['#n55', S.n55], ['#n22', S.n22],
    ['#rave', S.laser], ['#six', S.six], ['#now', M ? S.field : S.mono], ['#outro', S.logo],
  ].map(([sel, k]) => {
    const el = document.querySelector(sel);
    const th = THEME[el.dataset.theme || 'ink'];
    return { el, k, fg: new THREE.Color(th[1]), bgCss: th[0], fgCss: th[1] };
  });
  const heroEl = document.querySelector('#hero');
  let marks = [], heroSpan = 1;
  function measure() {
    const y0 = window.scrollY;
    marks = plan.map((p) => {
      const r = p.el.getBoundingClientRect();
      const top = r.top + y0, bottom = r.bottom + y0;
      let a = top - vh() * 0.35, b = bottom - vh() * 0.75;
      if (b < a) { a = b = (top + bottom) / 2 - vh() * 0.55; }
      return { a, b, p };
    });
    marks[0].a = -1e9;
    heroSpan = Math.max(1, heroEl.offsetHeight - vh());
  }
  measure();
  ScrollTrigger.addEventListener('refresh', measure);

  function stateAt(y) {
    for (let i = 0; i < marks.length - 1; i++) {
      const m = marks[i], n = marks[i + 1];
      if (y <= m.b) return [m.p, m.p, 0];
      if (y < n.a) return [m.p, n.p, (y - m.b) / Math.max(1, n.a - m.b)];
    }
    const l = marks[marks.length - 1];
    return [l.p, l.p, 0];
  }

  // il puntatore: punto sul piano z = 0, portato nello spazio del gruppo
  const ndc = new THREE.Vector2(), ray = new THREE.Raycaster(), zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3(), mouseLocal = new THREE.Vector3(99, 99, 0);
  let lastMove = -10, strength = 0, clock = 0;
  const onPoint = (x, y) => { ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1); lastMove = clock; };
  window.addEventListener('pointermove', (e) => onPoint(e.clientX, e.clientY), { passive: true });
  window.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) onPoint(t.clientX, t.clientY); }, { passive: true });

  // fondo: colore del blocco + cerchio del blocco successivo che si apre dalle particelle
  const bgBase = document.querySelector('.bg__base');
  const bgWipe = document.querySelector('.bg__wipe');
  let lastBase = '', lastWipe = '', lastClip = '', lastNav = '';
  const proj = new THREE.Vector3();

  const load = { v: reducedMotion ? 1 : 0 };
  let pair = '';
  const gPos = new THREE.Vector3();
  const sm = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  stage.onFrame((t, dt, ptr) => {
    clock = t;
    const y = lenis ? lenis.scroll : window.scrollY;
    const [pa, pb, f] = stateAt(y);
    const ka = pa.k, kb = pb.k;
    const e = f * f * (3 - 2 * f);

    const key = `${ka}-${kb}`;
    if (key !== pair) {
      pair = key;
      from.set(shapes[ka]); to.set(shapes[kb]);
      aFrom.needsUpdate = true; aTo.needsUpdate = true;
      uniforms.uModeFrom.value = MODE[ka] || 0;
      uniforms.uModeTo.value = MODE[kb] || 0;
    }
    uniforms.uMix.value = f;
    uniforms.uTime.value = t;
    uniforms.uAlphaFrom.value = layout[ka].a;
    uniforms.uAlphaTo.value = layout[kb].a;
    uniforms.uWaveAmp.value = 0.35 + 0.75 * introProgress;
    uniforms.uColor.value.copy(pa.fg).lerp(pb.fg, e);

    // APERTURA: primo piano → braccia aperte, scritta dietro di lui, poi la foto si sgretola
    const hp = THREE.MathUtils.clamp(y / heroSpan, 0, 1);
    const onPhoto = ka === S.photo;
    const zoom = 1 + (M ? 0.7 : 0.55) * (1 - sm(0, 0.42, hp));
    photoGroup.scale.setScalar(zoom);
    photoGroup.position.set(-fit.face[0] * (zoom - 1), -fit.face[1] * (zoom - 1), 0);
    const d = onPhoto ? sm(0.55, 0.92, hp) : 1;
    uniforms.uReveal.value = onPhoto ? d : 1;
    const light = load.v * (0.6 + 0.4 * sm(0, 0.3, hp));
    [bgP, figP].forEach(({ mesh, u }) => { u.uReveal.value = d; u.uLight.value = light; mesh.visible = onPhoto && d < 1; });
    const textA = load.v * (1 - sm(0.42, 0.56, hp)) * (onPhoto ? 1 : 0);
    const k = sm(0, 0.5, hp) * 2 - 1;
    lines.forEach((l) => {
      const run = (l.w - l.visW * 0.6) * 0.5;
      l.mesh.position.set(fit.face[0] + l.dir * -k * run, fit.face[1] + (l.i ? -0.62 : 0.5) * l.lh, 0);
      l.u.uOpacity.value = textA;
      l.mesh.visible = textA > 0.002;
    });
    const photoOn = bgP.mesh.visible ? 1 - d : 0;

    // gruppo: posizione interpolata + leggera parallasse del puntatore (minima finché si vede la foto)
    const la = layout[ka], lb = layout[kb];
    gPos.set(la.x + (lb.x - la.x) * e, la.y + (lb.y - la.y) * e, 0);
    group.position.lerp(gPos, 0.1);
    const s = la.s + (lb.s - la.s) * e;
    group.scale.setScalar(group.scale.x + (s - group.scale.x) * 0.1);
    const par = 1 - photoOn * 0.9;
    group.rotation.y += (ptr.sx * 0.22 * par - group.rotation.y) * 0.06;
    group.rotation.x += (-ptr.sy * 0.12 * par - group.rotation.x) * 0.06;

    // il puntatore si spegne da solo dopo un secondo e mezzo fermo
    strength += ((t - lastMove < 1.5 ? 1 : 0) - strength) * 0.08;
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(zPlane, hit)) {
      mouseLocal.copy(hit); group.worldToLocal(mouseLocal);
      uniforms.uMouse.value.set(mouseLocal.x, mouseLocal.y, reducedMotion ? 0 : strength);
    }

    // fondo e nav
    if (lastBase !== pa.bgCss) { bgBase.style.background = pa.bgCss; lastBase = pa.bgCss; }
    let clip = 'circle(0px at 50% 50%)';
    if (pa.bgCss !== pb.bgCss && f > 0) {
      proj.copy(group.position).project(camera);
      const W = window.innerWidth, H = window.innerHeight;
      const cx = (proj.x * 0.5 + 0.5) * W, cy = (-proj.y * 0.5 + 0.5) * H;
      const R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
      if (lastWipe !== pb.bgCss) { bgWipe.style.background = pb.bgCss; lastWipe = pb.bgCss; }
      clip = `circle(${(e * R).toFixed(1)}px at ${cx.toFixed(0)}px ${cy.toFixed(0)}px)`;
    }
    if (clip !== lastClip) { bgWipe.style.clipPath = clip; lastClip = clip; }
    const navFg = e < 0.5 ? pa.fgCss : pb.fgCss;
    if (navFg !== lastNav) { nav.style.setProperty('--nav-fg', navFg); lastNav = navFg; }
  });

  // al resize si ricalcola l'inquadratura della foto (solo se cambia davvero, non per la barra del browser)
  let lastW = window.innerWidth, lastH = window.innerHeight;
  stage.onResize(() => {
    uniforms.uPR.value = renderer.getPixelRatio();
    placeLines();
    const W = window.innerWidth, H = window.innerHeight;
    if (W === lastW && Math.abs(H - lastH) < H * 0.18) return;
    lastW = W; lastH = H;
    fit = photoFit(); placePlanes();
    shapes[0] = photoShape(lumData, lcv.width, lcv.height, fit);
    pair = '';
  });

  return {
    // all'arrivo la foto si accende dal nero; tutto il resto lo guida lo scroll
    intro() {
      if (reducedMotion) return;
      gsap.to(load, { v: 1, duration: 1.6, ease: 'power2.out', delay: 0.15 });
    },
  };
}

/* ------------------------------------------------------------------ */
/* AVVIO                                                               */
/* ------------------------------------------------------------------ */
const heroIns = document.querySelectorAll('[data-hero-in]');
gsap.to('.hero__scroll', { autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: '+=200', scrub: true } });
gsap.fromTo('.hero__kicker, .hero__credit', { autoAlpha: 1 }, {
  autoAlpha: 0, ease: 'none', immediateRender: false,
  scrollTrigger: { trigger: '#hero', start: () => `top+=${vh() * 0.6} top`, end: () => `top+=${vh() * 1.2} top`, scrub: true, invalidateOnRefresh: true },
});
if (!reducedMotion) gsap.set(heroIns, { opacity: 0, y: 16 });

const img = (src) => { const i = new Image(); i.src = src; return i; };
const logoImg = img('media/brand/logo.svg');
const photoImg = img(PHOTO.src);
const figImg = img(PHOTO.fig);
const lumImg = img(PHOTO.lum);
const decoded = Promise.all([logoImg, photoImg, figImg, lumImg].map((i) => i.decode())).catch(() => {});
const fontReady = document.fonts
  ? Promise.all([document.fonts.load(`900 300px ${DISPLAY}`), document.fonts.load('500 18px Urbanist')]).catch(() => {})
  : Promise.resolve();

let scene3d = null;
const sceneReady = Promise.all([decoded, fontReady]).then(() => {
  const ok = [photoImg, figImg, lumImg].every((i) => i.naturalWidth);
  if (!webglAvailable() || !ok) { noWebGLFallback(); return; }
  try { scene3d = buildScene(logoImg, photoImg, figImg, lumImg); } catch (err) { console.warn('WebGL non disponibile', err); noWebGLFallback(); }
});

boot([sceneReady], {
  onReady: () => {
    if (scene3d) scene3d.intro();
    if (!reducedMotion) gsap.to(heroIns, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12, delay: 0.7 });
  },
});
