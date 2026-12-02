// Malfy Gin — "La costa in una bottiglia"
// Regia: una sola scena WebGL (mare e cielo in shader, le foto ufficiali delle bottiglie, wordmark che emerge dall'acqua,
// particelle che cambiano forma) guidata da keyframe legati allo scroll; sopra, capitoli HTML animati con GSAP.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';

const lenis = smoothScroll();
customCursor();
autoReveal();

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const D = (desk, mob) => (isMobile ? mob : desk);

/* ------------------------------------------------------------------ */
/* Palette                                                             */
/* ------------------------------------------------------------------ */
const C = {
  navy: '#0d2238', azure: '#1d5f8c', lemon: '#f2cf3c', cream: '#f5eedd', coral: '#e0673f',
};

/* ------------------------------------------------------------------ */
/* 1. Sezioni pinnate (in ordine di pagina)                            */
/* ------------------------------------------------------------------ */

// --- 2. GAMMA: cinque referenze ufficiali nella stessa inquadratura pinnata
const steps = $$('.g-step');
steps.forEach((s) => $$('.g-title .line', s).forEach((l) => { l.innerHTML = `<span>${l.innerHTML}</span>`; }));
const dots = $$('.gamma__dots i');
const nav = $('.nav');
// passo attivo → testi chiari (fondo scuro) o scuri (fondo chiaro)
const STEP_DARK_BG = [true, false, false, false, true];
const N_STEPS = steps.length;
const STEP_U = 2; // unità di timeline per passo
const gammaTl = gsap.timeline({
  defaults: { ease: 'power3.out' },
  scrollTrigger: {
    trigger: '.gamma', start: 'top top', end: '+=800%', pin: '.gamma__pin', scrub: true,
    onUpdate(self) {
      const idx = clamp(Math.floor((self.progress * N_STEPS * STEP_U + 0.4) / STEP_U), 0, N_STEPS - 1);
      dots.forEach((d, i) => d.classList.toggle('is-on', i === idx));
      $('.gamma__dots').classList.toggle('is-dark', !STEP_DARK_BG[idx]);
    },
  },
});
const stepIn = (s, at) => {
  gammaTl.set(s, { autoAlpha: 1 }, at)
    .fromTo($$('.g-title .line > span', s), { yPercent: 115 }, { yPercent: 0, stagger: 0.07, duration: 0.55 }, at)
    .fromTo($$('.g-num, .g-text, .g-abv', s), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.45 }, at + 0.12);
};
const stepOut = (s, at) => {
  gammaTl.to($$('.g-title .line > span', s), { yPercent: -115, stagger: 0.05, duration: 0.4, ease: 'power3.in' }, at)
    .to($$('.g-num, .g-text, .g-abv', s), { autoAlpha: 0, y: -24, duration: 0.35, ease: 'power2.in' }, at)
    .set(s, { autoAlpha: 0 }, at + 0.5);
};
steps.forEach((s, k) => {
  stepIn(s, k === 0 ? 0 : k * STEP_U + 0.15);
  if (k < N_STEPS - 1) stepOut(s, k * STEP_U + 1.45);
});
gammaTl.to({}, { duration: 0.01 }, N_STEPS * STEP_U - 0.01); // durata totale = 10

// --- 3. COSTA: scorrimento orizzontale, percorso disegnato e limoni su tre piani
const track = $('.costa__track');
const lemonSVG = (kind, color) => {
  if (kind === 'wheel') {
    const seg = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return `<line x1="50" y1="50" x2="${50 + Math.cos(a) * 40}" y2="${50 + Math.sin(a) * 40}"/>`;
    }).join('');
    return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="${color}"/><circle cx="50" cy="50" r="42" fill="#fbeaa0"/><g stroke="${color}" stroke-width="2.4">${seg}</g><circle cx="50" cy="50" r="5" fill="${color}"/></svg>`;
  }
  return `<svg viewBox="0 0 140 100"><path d="M92 18c10-14 26-16 38-12-6 12-20 20-38 12z" fill="#3d7a4a"/><path d="M6 52c0-4 3-7 8-8 8-20 30-30 56-30s48 10 56 30c5 1 8 4 8 8s-3 7-8 8c-8 20-30 30-56 30s-48-10-56-30c-5-1-8-4-8-8z" fill="${color}"/><ellipse cx="52" cy="38" rx="22" ry="8" fill="#fff" opacity=".35" transform="rotate(-12 52 38)"/></svg>`;
};
function seedLemons() {
  let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const layers = [
    ['.lemons--far', 9, [40, 70], '#e9b91a', 0.45],
    ['.lemons--mid', 7, [80, 130], '#f7d84a', 0.95],
    ['.lemons--near', 4, [170, 260], '#ffd92e', 1],
  ];
  layers.forEach(([sel, n, [mn, mx], color, op]) => {
    const host = $(sel);
    for (let i = 0; i < n; i++) {
      const w = mn + rnd() * (mx - mn);
      const el = document.createElement('div');
      el.innerHTML = lemonSVG(rnd() > 0.6 ? 'wheel' : 'lemon', sel.includes('far') ? '#d9a514' : color);
      const svg = el.firstChild;
      svg.style.cssText = `width:${w}px;left:${(i + 0.3 + rnd() * 0.5) / n * 100}%;top:${sel.includes('near') ? (rnd() > 0.5 ? 72 + rnd() * 10 : 2 + rnd() * 8) : 8 + rnd() * 74}%;transform:rotate(${(rnd() * 80 - 40) | 0}deg);opacity:${op}`;
      host.appendChild(svg);
    }
  });
}
seedLemons();

const route = $('.route');
const routeLen = route.getTotalLength();
route.style.strokeDasharray = routeLen;
route.style.strokeDashoffset = routeLen;
const costaDist = () => track.scrollWidth - window.innerWidth;
const costaTl = gsap.timeline({
  scrollTrigger: { trigger: '.costa', start: 'top top', end: () => '+=' + costaDist(), pin: '.costa__pin', scrub: true, invalidateOnRefresh: true },
});
costaTl.to(track, { x: () => -costaDist(), ease: 'none', duration: 1 }, 0)
  .to(route, { strokeDashoffset: 0, ease: 'none', duration: 1 }, 0)
  .to('.lemons--far', { x: () => costaDist() * 0.45, ease: 'none', duration: 1 }, 0)
  .to('.lemons--near', { x: () => -costaDist() * 0.35, ease: 'none', duration: 1 }, 0)
  .to('.costa__bg--b', { opacity: 1, ease: 'none', duration: 0.25 }, 0.72);
gsap.fromTo('.costa__pin', { clipPath: 'circle(0% at 50% 50%)' }, {
  clipPath: 'circle(75% at 50% 50%)', ease: 'none',
  scrollTrigger: { trigger: '.costa', start: 'top 85%', end: 'top top', scrub: true },
});
$$('.costa .panel').forEach((p, i) => {
  if (i === 0) {
    gsap.from($$('.costa__big span', p), { yPercent: 60, rotate: 4, autoAlpha: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.costa', start: 'top 30%' } });
    return;
  }
  gsap.from(p.children, {
    y: 60, autoAlpha: 0, stagger: 0.08, duration: 0.9, ease: 'power3.out',
    scrollTrigger: { trigger: p, containerAnimation: costaTl, start: 'left 75%' },
  });
});

// --- 4. DISTILLA: il paragrafo si accende parola per parola, il manometro sale a 41
const para = $('.distilla__text');
(function splitWords(node) {
  [...node.childNodes].forEach((ch) => {
    if (ch.nodeType === 3) {
      const frag = document.createDocumentFragment();
      ch.textContent.split(/(\s+)/).forEach((w) => {
        if (!w) return;
        if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
        const s = document.createElement('span'); s.className = 'dw'; s.setAttribute('aria-hidden', 'true'); s.textContent = w; frag.appendChild(s);
      });
      ch.replaceWith(frag);
    } else if (ch.nodeType === 1) splitWords(ch);
  });
}(para));
const gaugeV = $('.gauge__v');
const gaugeState = { v: 0 };
gsap.timeline({ scrollTrigger: { trigger: '.distilla', start: 'top top', end: '+=250%', pin: '.distilla__pin', scrub: true } })
  .to($$('.dw', para), { opacity: 1, stagger: 0.1, duration: 0.3, ease: 'none' }, 0)
  .to('.gauge__fill', { strokeDashoffset: 326.7 * (1 - 0.41), duration: 1.6, ease: 'power1.inOut' }, 1.2)
  .to(gaugeState, { v: 41, duration: 1.6, ease: 'power1.inOut', onUpdate: () => { gaugeV.innerHTML = `${Math.round(gaugeState.v)}<small>%</small>`; } }, 1.2);

// --- 5. RITO: marquee contrapposti legati allo scroll
$$('.marquee__row').forEach((r) => { r.innerHTML = r.innerHTML.repeat(3); });
gsap.fromTo('.marquee--a .marquee__row', { xPercent: 0 }, { xPercent: -40, ease: 'none', scrollTrigger: { trigger: '.rito', start: 'top bottom', end: 'bottom top', scrub: true } });
gsap.fromTo('.marquee--b .marquee__row', { xPercent: -40 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.rito', start: 'top bottom', end: 'bottom top', scrub: true } });

// progress bar
gsap.to('.progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true } });

// bottoni magnetici (solo puntatore fine)
if (window.matchMedia('(pointer: fine)').matches) {
  $$('.magnetic').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.3);
      yTo((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

// hero: il testo scivola via con lo scroll, così non si sovrappone alle lettere MALFY in 3D
gsap.to('.hero__copy', { autoAlpha: 0, y: -60, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: '35% top', scrub: true } });

// --- 6. FILM: video ufficiale su YouTube, caricato solo al clic (niente cookie né peso prima)
const filmBtn = $('.film__play');
filmBtn.addEventListener('click', () => {
  const f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/Bgd6DmDjQmE?autoplay=1&rel=0&modestbranding=1&playsinline=1';
  f.title = 'Film ufficiale Malfy Gin';
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  filmBtn.replaceWith(f);
});
gsap.fromTo('.film__frame', { clipPath: 'inset(18% 22% round 28px)', scale: 0.92 }, {
  clipPath: 'inset(0% 0% round 28px)', scale: 1, ease: 'none',
  scrollTrigger: { trigger: '.film', start: 'top 85%', end: 'center 55%', scrub: true },
});

/* ------------------------------------------------------------------ */
/* Range di scroll per i keyframe 3D                                   */
/* ------------------------------------------------------------------ */
const RNG = {
  hero: ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: 'bottom top' }),
  gamma: gammaTl.scrollTrigger,
  costa: costaTl.scrollTrigger,
  dIn: ScrollTrigger.create({ trigger: '#distilla', start: 'top bottom', end: 'top top' }),
  dist: ScrollTrigger.getAll().find((st) => st.vars.pin === '.distilla__pin'),
  rito: ScrollTrigger.create({ trigger: '#rito', start: 'top bottom', end: 'bottom top' }),
  film: ScrollTrigger.create({ trigger: '#film', start: 'top bottom', end: 'bottom top' }),
  fin: ScrollTrigger.create({ trigger: '#finale', start: 'top bottom', end: 'bottom bottom' }),
};

/* ------------------------------------------------------------------ */
/* 2. Scena WebGL                                                      */
/* ------------------------------------------------------------------ */
const intro = { b: 0, l: 0 };

const SEA_VERT = /* glsl */`
  uniform mat4 uInvVP; uniform vec3 uCam;
  varying vec3 vDir;
  void main() {
    vec4 w = uInvVP * vec4(position.xy, 1.0, 1.0);
    vDir = w.xyz / w.w - uCam;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }`;
const SEA_FRAG = /* glsl */`
  precision highp float;
  uniform vec3 uCam; uniform float uT;
  uniform vec3 uZenith, uHorizon, uSunCol, uDeep, uSunDir;
  uniform vec3 uCA, uCB; uniform float uRA, uRB; uniform vec2 uWC, uRes;
  varying vec3 vDir;
  vec3 sky(vec3 rd) {
    float h = clamp(rd.y, 0.0, 1.0);
    vec3 c = mix(uHorizon, uZenith, pow(h, 0.42));
    float sd = max(dot(rd, uSunDir), 0.0);
    c += uSunCol * (pow(sd, 1400.0) * 3.0 + pow(sd, 140.0) * 0.28 + pow(sd, 6.0) * 0.12);
    return c;
  }
  float wave(vec2 p) {
    float h = sin(p.x * 0.55 + uT * 0.8) * 0.22;
    h += sin(dot(p, vec2(0.42, 0.9)) * 1.05 - uT * 1.25) * 0.11;
    h += sin(dot(p, vec2(-0.7, 0.5)) * 2.3 + uT * 1.8) * 0.05;
    h += sin(dot(p, vec2(0.2, -1.0)) * 4.6 - uT * 2.5) * 0.024;
    #ifndef LOWQ
    h += sin(dot(p, vec2(0.9, 0.3)) * 9.3 + uT * 3.2) * 0.011;
    h += sin(dot(p, vec2(-0.4, -0.8)) * 15.7 - uT * 3.9) * 0.005;
    #endif
    return h;
  }
  void main() {
    vec3 rd = normalize(vDir);
    vec3 col;
    if (rd.y >= 0.0) {
      col = sky(rd);
    } else {
      float t = uCam.y / -rd.y;
      vec3 p = uCam + rd * t;
      float e = 0.05;
      float k = exp(-t * 0.035);
      float h0 = wave(p.xz);
      vec3 n = normalize(vec3(-(wave(p.xz + vec2(e, 0.0)) - h0) / e * k, 1.0, -(wave(p.xz + vec2(0.0, e)) - h0) / e * k));
      vec3 r = reflect(rd, n);
      r.y = abs(r.y);
      float fr = 0.03 + 0.97 * pow(1.0 - max(dot(-rd, n), 0.0), 5.0);
      vec3 water = uDeep * (0.55 + 0.45 * n.y);
      col = mix(water, sky(r), fr);
      col += uSunCol * pow(max(dot(r, uSunDir), 0.0), 260.0) * 2.6;
      col = mix(col, uHorizon, 1.0 - exp(-t * 0.014));
    }
    vec2 uv = gl_FragCoord.xy / uRes;
    vec2 d = (uv - uWC) * vec2(uRes.x / uRes.y, 1.0);
    float dl = length(d);
    col = mix(col, uCA, smoothstep(uRA, uRA - 0.003, dl));
    col = mix(col, uCB, smoothstep(uRB, uRB - 0.003, dl));
    vec2 q = uv - 0.5;
    col *= 1.0 - dot(q, q) * 0.35;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;
const PTS_VERT = /* glsl */`
  attribute vec3 p1; attribute vec3 p2; attribute vec3 p3; attribute vec3 p4; attribute vec3 p5; attribute float seed;
  uniform float uW[6]; uniform float uT; uniform float uSize; uniform float uPix; uniform float uSpin;
  vec3 ry(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
  uniform vec3 uC0, uC1, uC2, uC3, uC4, uC5;
  varying vec3 vCol; varying float vA;
  void main() {
    vec3 b = p4;
    b.y = 0.15 + mod(p4.y - 0.15 + uT * (0.18 + seed * 0.42), 2.3);
    b.x += sin(uT * 2.0 + seed * 30.0) * 0.015;
    vec3 pos = position * uW[0] + ry(p1, uSpin * 0.5) * uW[1] + ry(p2, uSpin) * uW[2] + p3 * uW[3] + b * uW[4] + p5 * uW[5];
    float mx = max(max(max(uW[0], uW[1]), max(uW[2], uW[3])), max(uW[4], uW[5]));
    float m = 1.0 - mx;
    pos += vec3(sin(seed * 91.0 + uT * 0.7), cos(seed * 53.0 + uT * 0.9), sin(seed * 17.0 - uT * 0.6)) * m * 1.6;
    pos += vec3(sin(uT * 0.6 + seed * 40.0), cos(uT * 0.5 + seed * 20.0), sin(uT * 0.4 + seed * 10.0)) * (0.02 + uW[0] * 0.12);
    vCol = uC0 * uW[0] + uC1 * uW[1] + uC2 * uW[2] + uC3 * uW[3] + uC4 * uW[4] + uC5 * uW[5];
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPix * (0.55 + seed * 0.9) * (1.0 - uW[1] * 0.45 - uW[4] * 0.4 - uW[0] * 0.3) / -mv.z;
    vA = 0.55 + seed * 0.45;
  }`;
const PTS_FRAG = /* glsl */`
  uniform float uOpacity;
  varying vec3 vCol; varying float vA;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.18, d) * vA * uOpacity;
    gl_FragColor = vec4(vCol, a);
    #include <colorspace_fragment>
  }`;

// Foto ufficiale della bottiglia su un piano: dissolvenza a rumore tra due referenze con bordo luminoso,
// vetro trasparente ricavato dai bianchi neutri della foto, riflesso di luce, taglio sulla linea dell'acqua.
const PROD_VERT = /* glsl */`
  varying vec2 vUv; varying vec3 vW;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const PROD_FRAG = /* glsl */`
  uniform sampler2D uTA, uTB; uniform float uMix, uT, uOp, uShine, uGlass, uSea, uCut;
  uniform vec3 uEdge, uTint;
  varying vec2 vUv; varying vec3 vW;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main() {
    vec2 uv = vUv;
    #ifdef REFLECT
      if (vW.y > 0.0 || uSea < 0.01) discard;
      uv.x += sin(vUv.y * 70.0 + uT * 2.2) * 0.006 + sin(vUv.y * 23.0 - uT * 1.3) * 0.004;
    #endif
    vec4 a = texture2D(uTA, uv), b = texture2D(uTB, uv);
    float n = vn(vUv * vec2(7.0, 10.0)) * 0.65 + vn(vUv * vec2(23.0, 31.0)) * 0.35;
    n = n * 0.86 + (1.0 - vUv.y) * 0.14;
    float m = smoothstep(n - 0.035, n + 0.035, uMix);
    vec4 c = mix(a, b, m);
    float edge = (1.0 - smoothstep(0.0, 0.05, abs(uMix - n))) * step(0.001, uMix) * step(uMix, 0.999);
    // vetro: i bianchi neutri della foto lasciano passare lo sfondo
    float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
    float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
    float k = smoothstep(0.62, 0.9, l) * (1.0 - smoothstep(0.05, 0.16, sat)) * uGlass;
    float spec = smoothstep(0.93, 0.99, l);
    c.a *= 1.0 - k * 0.58 * (1.0 - spec);
    // lama di luce che attraversa il vetro
    float sh = 1.0 - smoothstep(0.0, 0.06, abs(vUv.x * 0.55 + vUv.y * 0.45 - uShine));
    c.rgb += sh * 0.22;
    c.rgb = mix(c.rgb, uEdge, edge);
    c.a = max(c.a, edge * max(a.a, b.a));
    #ifdef REFLECT
      c.a *= smoothstep(-2.4, 0.0, vW.y) * 0.42 * uSea;
      c.rgb = mix(c.rgb, uTint, 0.35);
    #else
      c.a *= mix(1.0, smoothstep(-0.03, 0.03, vW.y), uSea);
    #endif
    #ifdef DEPTH
      // solo profondità: le parti piene della bottiglia nascondono le particelle che passano dietro
      if (c.a * uOp < uCut) discard;
      gl_FragColor = vec4(0.0); return;
    #endif
    if (c.a < 0.004) discard;
    gl_FragColor = vec4(c.rgb, c.a * uOp);
    #include <colorspace_fragment>
  }`;

function letterTexture(ch) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 360;
  const g = c.getContext('2d');
  g.font = '700 290px "Josefin Sans", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.lineJoin = 'round';
  g.lineWidth = 22; g.strokeStyle = C.navy; g.strokeText(ch, 160, 300);
  g.fillStyle = C.cream; g.fillText(ch, 160, 300);
  const w = g.measureText(ch).width;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, w: w / 320 };
}

// referenze ufficiali (foto fornite dal committente, prese da malfygin.com), nell'ordine della gamma
const TEX = ['originale', 'limone', 'rosa', 'arancia', 'missoni'];
// i vetri trasparenti lasciano passare lo sfondo; Rosa e Arancia sono satinati
const GLASSY = [1, 1, 0.35, 0.35, 1];
// base della bottiglia nella foto (frazione dell'altezza dal basso) e intensità dell'ombra aggiunta
const BASE = [0.051, 0.053, 0.052, 0.05, 0.015];
const SHADOW = [0.3, 0.3, 0.3, 0.3, 0.75];

async function buildScene() {
  try {
    await Promise.race([
      Promise.all(['700 160px "Josefin Sans"', '600 40px Jost', '500 20px Jost'].map((f) => document.fonts.load(f))),
      new Promise((r) => setTimeout(r, 3500)),
    ]);
  } catch (e) { /* font di sistema */ }

  const stage = createStage({ fov: 35, cameraPosition: [0, 1.75, 8.2], exposure: 1.05 });
  const { renderer, scene, camera } = stage;

  // --- mare e cielo (fullscreen, dietro tutto)
  const seaU = {
    uInvVP: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uT: { value: 0 },
    uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() },
    uDeep: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 0.2, -1) },
    uCA: { value: new THREE.Color() }, uCB: { value: new THREE.Color() },
    uRA: { value: 0 }, uRB: { value: 0 }, uWC: { value: new THREE.Vector2(0.5, 0.5) }, uRes: { value: new THREE.Vector2(1, 1) },
  };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: seaU, vertexShader: SEA_VERT, fragmentShader: SEA_FRAG, depthWrite: false, depthTest: false, toneMapped: false,
    defines: isMobile ? { LOWQ: 1 } : {},
  }));
  sea.frustumCulled = false; sea.renderOrder = -1000;
  scene.add(sea);

  const SKY = [
    { s: 0.0, z: '#2a2350', h: '#f08a5d', sun: '#ffb070', d: '#14223e' },
    { s: 0.12, z: '#3a4f86', h: '#f6b48a', sun: '#ffc890', d: '#163556' },
    { s: 0.5, z: '#2f6fae', h: '#cfe3ea', sun: '#fff1d6', d: '#0f4d73' },
    { s: 1.0, z: '#1f5f9e', h: '#bfe0ee', sun: '#fff8ea', d: '#0d4a70' },
  ].map((k) => ({ s: k.s, z: new THREE.Color(k.z), h: new THREE.Color(k.h), sun: new THREE.Color(k.sun), d: new THREE.Color(k.d) }));
  function setSky(s) {
    let i = 0;
    while (i < SKY.length - 2 && s > SKY[i + 1].s) i++;
    const a = SKY[i], b = SKY[i + 1];
    const f = clamp((s - a.s) / (b.s - a.s), 0, 1);
    seaU.uZenith.value.copy(a.z).lerp(b.z, f);
    seaU.uHorizon.value.copy(a.h).lerp(b.h, f);
    seaU.uSunCol.value.copy(a.sun).lerp(b.sun, f);
    seaU.uDeep.value.copy(a.d).lerp(b.d, f);
    seaU.uSunDir.value.set(0.28, 0.015 + s * 0.3, -1).normalize();
  }

  // --- la bottiglia: foto ufficiali su un piano + riflesso nel mare
  const loader = new THREE.TextureLoader();
  const texs = await Promise.all(TEX.map((n) => new Promise((r) => loader.load(`media/official/${n}.webp`, (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; r(t);
  }, undefined, () => r(null)))));
  const PH = 3.6, PW = PH * (1088 / 1500), BX = 0.2546; // BX: centro della bottiglia nella foto
  const pgeo = new THREE.PlaneGeometry(PW, PH).translate((0.5 - BX) * PW, PH / 2, 0);
  const prodU = {
    uTA: { value: texs[0] }, uTB: { value: texs[1] }, uMix: { value: 0 }, uT: { value: 0 }, uOp: { value: 1 },
    uShine: { value: -1 }, uGlass: { value: 1 }, uSea: { value: 1 }, uCut: { value: 0.6 }, uEdge: { value: new THREE.Color('#ffe58a') }, uTint: { value: new THREE.Color('#0f4d73') },
  };
  const prodMat = new THREE.ShaderMaterial({ uniforms: prodU, vertexShader: PROD_VERT, fragmentShader: PROD_FRAG, transparent: true, depthWrite: false, toneMapped: false });
  const reflMat = new THREE.ShaderMaterial({ uniforms: prodU, vertexShader: PROD_VERT, fragmentShader: PROD_FRAG, transparent: true, depthWrite: false, toneMapped: false, defines: { REFLECT: 1 } });
  const depthMat = new THREE.ShaderMaterial({ uniforms: prodU, vertexShader: PROD_VERT, fragmentShader: PROD_FRAG, colorWrite: false, depthWrite: true, defines: { DEPTH: 1 } });
  const bottle = new THREE.Group();
  const photoD = new THREE.Mesh(pgeo, depthMat); photoD.renderOrder = 2;
  const photo = new THREE.Mesh(pgeo, prodMat); photo.renderOrder = 3;
  // ombra di contatto uguale per tutte le referenze (la foto Missoni non ha spazio sotto la bottiglia)
  const shU = { uA: { value: 0 }, uCol: { value: new THREE.Color('#0d2238') } };
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: shU, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uA; uniform vec3 uCol; varying vec2 vUv; void main(){ vec2 d = (vUv - 0.5) * 2.0; float a = (1.0 - smoothstep(0.15, 1.0, length(d))) * uA; gl_FragColor = vec4(uCol, a); \n#include <colorspace_fragment>\n }',
  }));
  shadow.renderOrder = 2;
  shadow.position.z = -0.01;
  bottle.add(photoD, shadow, photo);
  const refl = new THREE.Group();
  const photoR = new THREE.Mesh(pgeo, reflMat); photoR.renderOrder = 2;
  refl.add(photoR);
  scene.add(bottle, refl);

  // --- wordmark MALFY ad arco, come sull'etichetta: lettere che salgono dall'acqua
  const word = new THREE.Group();
  scene.add(word);
  const letters = [];
  const LH = 2.3, R = 8.5;
  let x = 0;
  [...'MALFY'].forEach((ch) => {
    const { tex, w } = letterTexture(ch);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(LH * (320 / 360), LH), new THREE.ShaderMaterial({
      uniforms: { map: { value: tex } }, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; varying float vY; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying float vY; void main(){ if (vY < 0.0) discard; vec4 c = texture2D(map, vUv); if (c.a < 0.01) discard; gl_FragColor = c; \n#include <colorspace_fragment>\n }',
    }));
    m.renderOrder = 1;
    const adv = LH * (320 / 360) * w + 0.1;
    m.userData = { cx: x + adv / 2 };
    x += adv;
    letters.push(m); word.add(m);
  });
  letters.forEach((m) => { const a = (m.userData.cx - x / 2) / R; m.userData.a = a; });
  word.scale.setScalar(D(1, 0.44));
  word.position.set(0, 0, -4.6);

  // --- particelle che cambiano forma: spruzzi → ginepro → scorza a spirale → ruota di agrume → bollicine → zig-zag
  const N = D(3600, 1300);
  const P = [0, 1, 2, 3, 4, 5].map(() => new Float32Array(N * 3));
  const seed = new Float32Array(N);
  const rnd = Math.random;
  for (let i = 0; i < N; i++) {
    seed[i] = rnd();
    P[0].set([(rnd() - 0.5) * 9, rnd() * 4.4 - 0.2, (rnd() - 0.5) * 6], i * 3);
    const berry = i % 18;
    const ba = (berry / 18) * Math.PI * 2;
    const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, sr = (0.11 + (berry % 3) * 0.02) * Math.cbrt(0.75 + rnd() * 0.25);
    const sx = Math.sqrt(1 - u * u) * Math.cos(th) * sr, sy = u * sr, sz = Math.sqrt(1 - u * u) * Math.sin(th) * sr;
    P[1].set([Math.cos(ba) * 1.5 + sx, 1.7 + Math.sin(ba * 3) * 0.35 + Math.cos(ba) * 0.3 + sy, Math.sin(ba) * 1.5 + sz], i * 3);
    const t = rnd();
    const ang = t * Math.PI * 2 * 3.2;
    const rr = 1.02 + (rnd() - 0.5) * 0.05;
    P[2].set([Math.cos(ang) * rr, 0.2 + t * 3.2 + (rnd() - 0.5) * 0.2, Math.sin(ang) * rr], i * 3);
    let wx, wy;
    const q = rnd();
    if (q < 0.3) { const a = rnd() * Math.PI * 2, r = 1.82 + rnd() * 0.12; wx = Math.cos(a) * r; wy = Math.sin(a) * r; }
    else if (q < 0.45) { const a = rnd() * Math.PI * 2, r = 1.66 + rnd() * 0.04; wx = Math.cos(a) * r; wy = Math.sin(a) * r; }
    else if (q < 0.65) { const sg = (rnd() * 10) | 0, a = (sg / 10) * Math.PI * 2, r = 0.18 + rnd() * 1.45; wx = Math.cos(a) * r; wy = Math.sin(a) * r; }
    else { const sg = (rnd() * 10) | 0, a = ((sg + 0.5) / 10) * Math.PI * 2 + (rnd() - 0.5) * 0.42, r = 0.4 + Math.sqrt(rnd()) * 1.15; wx = Math.cos(a) * r; wy = Math.sin(a) * r; }
    P[3].set([wx, 1.8 + wy, -1.5 + (rnd() - 0.5) * 0.08], i * 3);
    const br = Math.sqrt(rnd()) * 0.5, bt = rnd() * Math.PI * 2;
    P[4].set([Math.cos(bt) * br, 0.15 + rnd() * 2.3, 0.05 + Math.sin(bt) * br * 0.3], i * 3);
    // zig-zag alle spalle della bottiglia (edizione Missoni)
    const row = (rnd() * 9) | 0, zx = (rnd() - 0.5) * 4.6;
    const zz = Math.abs(((zx * 1.4) % 1 + 1) % 1 - 0.5) * 0.5;
    P[5].set([zx, 0.2 + row * 0.42 + zz + (rnd() - 0.5) * 0.03, -1.3], i * 3);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(P[0], 3));
  ['p1', 'p2', 'p3', 'p4', 'p5'].forEach((n, i) => pg.setAttribute(n, new THREE.BufferAttribute(P[i + 1], 3)));
  pg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const ptsU = {
    uW: { value: [1, 0, 0, 0, 0, 0] }, uT: { value: 0 }, uSize: { value: D(46, 40) }, uPix: { value: renderer.getPixelRatio() }, uOpacity: { value: 0.8 }, uSpin: { value: 0 },
    uC0: { value: new THREE.Color('#fff3cf') }, uC1: { value: new THREE.Color('#d3ceff') }, uC2: { value: new THREE.Color() },
    uC3: { value: new THREE.Color() }, uC4: { value: new THREE.Color('#f5eedd') }, uC5: { value: new THREE.Color('#7fe0d2') },
  };
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: ptsU, vertexShader: PTS_VERT, fragmentShader: PTS_FRAG, transparent: true, depthWrite: false, depthTest: true }));
  pts.frustumCulled = false; pts.renderOrder = 6;
  scene.add(pts);

  /* ---------------- keyframe guidati dallo scroll ---------------- */
  const col = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  // colore pieno di ogni referenza (dai colori delle etichette ufficiali)
  const WASH = ['#0f7189', '#f2cf3c', '#f4b5a6', '#ee7a3c', '#1d3f8f'];
  const SHAPE = [[0, 1, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0], [0, 0, 0, 1, 0, 0], [0, 0, 1, 0, 0, 0], [0, 0, 0, 0, 0, 1]];
  const C2 = ['#a77800', '#a77800', '#a77800', '#9c2f06', '#9c2f06']; // scorza: limone, poi arancia
  const C3 = ['#ff8f7d', '#ff8f7d', '#ff8f7d', '#ff8f7d', '#ffd23a']; // ruota: pompelmo rosa, poi limone nel finale
  const KEYS = [
    ['hero', 0, { cam: [0, 1.75, D(8.2, 9.6)], tgt: [0, 1.5, -1], bot: [D(-0.62, -0.45), -0.5, 0], rot: 0, sc: D(1, 0.8), sun: 0.55, rA: 0, cA: col(WASH[0]), rB: 0, cB: col(WASH[1]), pw: [1, 0, 0, 0, 0, 0], pop: 0.4, let: 1, tex: 0, op: 1, c2: col(C2[0]), c3: col(C3[0]) }],
    ['hero', 0.5, { cam: [0, 1.35, D(6.8, 8.6)], tgt: [0, 1.45, -1], bot: [D(-0.62, -0.45), -0.25, 0], rot: 0.8, sun: 0.5, let: 1 }],
    ['hero', 1, { cam: [D(-0.3, 0), D(1.4, 1.2), D(7.0, 9.6)], tgt: [D(-0.3, 0), D(1.5, 0.6), 0], bot: [D(-1.9, 0), 0.08, 0], sc: D(1, 0.8), rot: 1.6, rA: 2.4, pw: SHAPE[0], pop: 0.95, let: 0, sun: 0.45 }],
  ];
  const G = (u) => u / (N_STEPS * STEP_U);
  for (let k = 0; k < N_STEPS - 1; k++) {
    KEYS.push(['gamma', G(k * STEP_U + 1.35), { rB: 0, tex: k, rot: 1.6 + k * 0.9 }]);
    KEYS.push(['gamma', G(k * STEP_U + 2.0), { rB: 2.4, tex: k + 1, pw: SHAPE[k + 1], c2: col(C2[k + 1]), rot: 2.1 + k * 0.9 }]);
    KEYS.push(['gamma', G(k * STEP_U + 2.0), { cA: col(WASH[k + 1]), rB: 0, cB: col(WASH[Math.min(k + 2, N_STEPS - 1)]) }]);
  }
  KEYS.push(['gamma', 1, { rot: 6 }]);
  KEYS.push(
    ['costa', 0.5, { cam: [0, D(1.6, 3.6), D(8.4, 8.8)], tgt: [0, D(1.6, 3.8), 0], bot: [D(1.7, 0.3), D(-0.1, 1.0), 0], sc: D(1, 0.62), rot: 6, cA: col(C.navy), rA: 2.4, rB: 0, pw: [0, 0, 0, 0, 1, 0], pop: 1, sun: 0.3, tex: 0, c3: col(C3[4]) }],
    ['dIn', 0, { cam: [0, D(1.6, 3.6), D(8.4, 8.8)], tgt: [0, D(1.6, 3.8), 0], bot: [D(1.7, 0.3), D(-0.1, 1.0), 0], rot: 6 }],
    ['dist', 0, { cam: [D(0.4, 0), D(1.6, 3.6), D(8.0, 8.0)], tgt: [D(0.5, 0), D(1.6, 3.8), 0], rot: 6.4 }],
    ['dist', 1, { cam: [D(0.7, 0), D(1.6, 3.5), D(7.2, 7.2)], tgt: [D(0.7, 0), D(1.6, 3.75), 0], rot: 7 }],
    ['rito', 0.05, { rA: 2.4, sun: 0.1, tex: 0 }],
    ['rito', 0.5, { cam: [0, 1.5, D(7.8, 10)], tgt: [0, D(1.5, 2.9), -1], bot: [D(1.1, -0.62), D(-0.45, -0.9), 0], sc: 1, rot: 8, rA: 0, pw: [1, 0, 0, 0, 0, 0], pop: 0.7, sun: 0.06, tex: 2 }],
    // durante il film la bottiglia si fa da parte
    ['film', 0.3, { cam: [0, 1.6, D(7.6, 10)], bot: [D(1.0, -0.62), D(-0.4, -0.9), 0], rot: 8.6, sun: 0.04, op: 0, pop: 0, tex: 2 }],
    ['fin', 0.55, { cam: [0, 1.85, D(7.4, 11)], tgt: [0, D(1.8, 1.0), -1], bot: [D(1.0, -0.62), D(0.05, 0.4), 0], rot: 9.4, pw: [0, 0, 0, 1, 0, 0], pop: 1, sun: 0.02, tex: 3 }],
    ['fin', 0.8, { op: 1 }],
    ['fin', 1, { rot: 10, sun: 0 }],
  );
  // stato completo di ogni keyframe (le proprietà non indicate restano quelle del precedente)
  const FIELDS = ['cam', 'tgt', 'bot', 'rot', 'sc', 'sun', 'rA', 'cA', 'rB', 'cB', 'pw', 'pop', 'let', 'tex', 'c2', 'c3', 'op'];
  let run = {};
  const keys = KEYS.map(([r, t, v]) => { run = { ...run, ...v }; return { r, t, v: FIELDS.flatMap((f) => [].concat(run[f])) }; });
  const LEN = keys[0].v.length;
  const ease = gsap.parseEase('sine.inOut');
  function resolve() { keys.forEach((k) => { const st = RNG[k.r]; k.px = st.start + k.t * (st.end - st.start); }); keys.sort((a, b) => a.px - b.px); }
  resolve();
  ScrollTrigger.addEventListener('refresh', resolve);
  const target = new Float32Array(LEN), cur = new Float32Array(LEN);
  function sample(y) {
    let i = 0;
    while (i + 1 < keys.length && keys[i + 1].px <= y) i++;
    const a = keys[i], b = keys[i + 1];
    if (!b || y <= a.px) { target.set(a.v); return; }
    const f = ease(clamp((y - a.px) / Math.max(1, b.px - a.px), 0, 1));
    for (let j = 0; j < LEN; j++) target[j] = a.v[j] + (b.v[j] - a.v[j]) * f;
  }
  sample(window.scrollY); cur.set(target);

  let spin = 0;
  const tmp = new THREE.Vector3(), invVP = new THREE.Matrix4();
  const res = new THREE.Vector2();
  stage.onResize(() => { ptsU.uPix.value = renderer.getPixelRatio(); });

  stage.onFrame((t, dt, p) => {
    const y = window.scrollY;
    sample(y);
    const k = 1 - Math.exp(-dt * 7);
    for (let j = 0; j < LEN; j++) cur[j] += (target[j] - cur[j]) * k;
    let o = 0;
    const v = (n = 1) => { const r = n === 1 ? cur[o] : cur.subarray(o, o + n); o += n; return r; };
    const cam = v(3), tgt = v(3), bot = v(3), rot = v(), sc = v(), sun = v(), rA = v(), cA = v(3), rB = v(), cB = v(3), pw = v(6), pop = v(), let_ = v(), tex = v(), c2 = v(3), c3 = v(3), op = v();

    // il canvas resta spento mentre la sezione orizzontale copre lo schermo
    const cst = RNG.costa;
    stage.setActive(!(y > cst.start + 2 && y < cst.end - 2));

    camera.position.set(cam[0] + p.sx * 0.35, cam[1] + p.sy * 0.18, cam[2]);
    camera.lookAt(tgt[0], tgt[1], tgt[2]);
    camera.updateMatrixWorld();

    // bottiglia: sempre rivolta alla camera, con un'oscillazione morbida e la risposta al puntatore
    const ib = reducedMotion ? 1 : intro.b;
    const by = bot[1] - (1 - ib) * 4.2;
    const face = Math.atan2(camera.position.x - bot[0], camera.position.z - bot[2]);
    const sway = Math.sin(rot) * 0.1 + p.sx * 0.14;
    bottle.position.set(bot[0], by, bot[2]);
    bottle.rotation.set(0, face + sway, Math.sin(t * 0.8) * 0.01 - p.sx * 0.015);
    bottle.scale.setScalar(sc);
    refl.position.set(bot[0], -by, bot[2]);
    refl.rotation.set(0, face + sway, -bottle.rotation.z);
    refl.scale.set(sc, -sc, sc);
    // referenza: indice intero = foto piena, parte decimale = dissolvenza verso la successiva
    const ti = clamp(Math.floor(tex), 0, TEX.length - 1), tn = Math.min(ti + 1, TEX.length - 1);
    prodU.uTA.value = texs[ti]; prodU.uTB.value = texs[tn];
    prodU.uMix.value = clamp(tex - ti, 0, 1);
    prodU.uGlass.value = GLASSY[ti] + (GLASSY[tn] - GLASSY[ti]) * prodU.uMix.value;
    prodU.uT.value = t;
    prodU.uOp.value = op;
    bottle.visible = refl.visible = op > 0.01;
    prodU.uShine.value = ((t * 0.12) % 1.7) - 0.35;
    prodU.uTint.value.copy(seaU.uDeep.value);
    // il riflesso esiste solo sul mare, non sui fondi pieni
    const seaK = 1 - clamp((Math.max(rA, rB) - 1.4) / 0.8, 0, 1);
    prodU.uSea.value = seaK;
    const mx = prodU.uMix.value;
    const baseY = (BASE[ti] + (BASE[tn] - BASE[ti]) * mx) * PH;
    shadow.position.y = baseY - 0.02;
    shadow.scale.set(PW * 0.6, 0.3, 1);
    shadow.position.x = 0.03;
    shU.uA.value = (SHADOW[ti] + (SHADOW[tn] - SHADOW[ti]) * mx) * (1 - seaK) * op;
    shU.uCol.value.copy(seaU.uCB.value).lerp(seaU.uCA.value, 0.5).multiplyScalar(0.35);
    photoR.visible = seaK > 0.01;

    pts.position.set(bot[0], by, bot[2]);
    pts.rotation.y = 0;
    spin += dt * (0.25 + pw[2] * 0.55);
    ptsU.uSpin.value = spin;
    pts.scale.setScalar(sc);
    for (let j = 0; j < 6; j++) ptsU.uW.value[j] = pw[j];
    ptsU.uOpacity.value = pop;
    ptsU.uT.value = t;
    ptsU.uC2.value.setRGB(c2[0], c2[1], c2[2]);
    ptsU.uC3.value.setRGB(c3[0], c3[1], c3[2]);

    // lettere ad arco: salgono dall'acqua all'avvio, affondano quando la gamma prende la scena
    const il = reducedMotion ? 1 : intro.l;
    letters.forEach((m, i) => {
      const up = clamp(il * 1.7 - i * 0.14, 0, 1);
      const upE = 1 - Math.pow(1 - up, 3);
      const sink = clamp(let_ * 1.4 - (4 - i) * 0.1, 0, 1);
      const a = m.userData.a;
      m.position.x = Math.sin(a) * R;
      m.position.y = LH / 2 + 0.25 + (Math.cos(a) - 1) * R * 0.55 - (1 - upE) * (LH + 1.2) - (1 - sink) * (LH + 1.4) + Math.sin(t * 0.9 + i) * 0.03;
      m.rotation.z = -a * 0.9 + (1 - upE) * 0.1 * (i % 2 ? 1 : -1);
    });
    word.visible = let_ > 0.01;

    setSky(sun);
    seaU.uT.value = t;
    seaU.uCam.value.copy(camera.position);
    invVP.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    seaU.uInvVP.value.copy(invVP);
    renderer.getDrawingBufferSize(res);
    seaU.uRes.value.copy(res);
    seaU.uRA.value = rA; seaU.uRB.value = rB;
    seaU.uCA.value.setRGB(cA[0], cA[1], cA[2]);
    seaU.uCB.value.setRGB(cB[0], cB[1], cB[2]);
    tmp.set(bottle.position.x, by + 1.7 * sc, bottle.position.z).project(camera);
    seaU.uWC.value.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5);

    // nav scura sui fondi chiari (limone, rosa, arancia) e nella costa
    const g = RNG.gamma, gp = (y - g.start) / (g.end - g.start);
    const gi = clamp(Math.floor((gp * N_STEPS * STEP_U + 0.4) / STEP_U), 0, N_STEPS - 1);
    nav.classList.toggle('is-dark', (gp > 0 && gp <= 1.0 && !STEP_DARK_BG[gi]) || (y >= cst.start - 4 && y < cst.end));
  });

  return stage;
}


/* ------------------------------------------------------------------ */
/* 3. Avvio: loader → verifica età → intro                             */
/* ------------------------------------------------------------------ */
function playIntro() {
  if (lenis) lenis.start();
  document.documentElement.style.overflow = '';
  const tl = gsap.timeline();
  tl.to(intro, { b: 1, duration: reducedMotion ? 0 : 2.6, ease: 'expo.out' }, 0.1)
    .to(intro, { l: 1, duration: reducedMotion ? 0 : 2.4, ease: 'power2.out' }, 0.35)
    .from('.hero__kicker, .hero__lede, .hero__scroll', { y: 30, autoAlpha: 0, stagger: 0.12, duration: 1, ease: 'power3.out' }, 1.1)
    .from('.nav > *', { y: -20, autoAlpha: 0, stagger: 0.08, duration: 0.8, ease: 'power3.out' }, 1.2);
}

function ageGate() {
  let ok = false;
  try { ok = sessionStorage.getItem('malfy-age') === '1'; } catch (e) { /* storage non disponibile */ }
  if (ok || navigator.webdriver) { playIntro(); return; }
  const gate = $('.gate');
  gate.hidden = false;
  if (lenis) lenis.stop();
  document.documentElement.style.overflow = 'hidden';
  gsap.from('.gate__card', { y: 40, autoAlpha: 0, duration: 0.9, ease: 'expo.out' });
  $('.gate__yes').focus();
  $('.gate__yes').addEventListener('click', () => {
    try { sessionStorage.setItem('malfy-age', '1'); } catch (e) { /* ignora */ }
    gsap.to(gate, { autoAlpha: 0, duration: 0.6, ease: 'power2.inOut', onComplete: () => { gate.hidden = true; } });
    playIntro();
  });
  $('.gate__no').addEventListener('click', () => {
    $('.gate__msg').textContent = 'Ci vediamo più avanti: Malfy è riservato a chi ha l\'età legale per bere.';
  });
}

let scenePromise = Promise.resolve();
if (webglAvailable()) scenePromise = buildScene().catch((e) => { console.warn(e); noWebGLFallback(); });
else noWebGLFallback();

boot([scenePromise], { onReady: () => { ScrollTrigger.refresh(); ageGate(); } });
