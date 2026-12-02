// Malfy Gin — "La costa in una bottiglia"
// Regia: una sola scena WebGL (mare e cielo in shader, bottiglia di vetro, wordmark che emerge dall'acqua,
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

// --- 2. GAMMA: tre passi nella stessa inquadratura pinnata
const steps = $$('.g-step');
steps.forEach((s) => $$('.g-title .line', s).forEach((l) => { l.innerHTML = `<span>${l.innerHTML}</span>`; }));
const dots = $$('.gamma__dots i');
const botItems = $$('.bot-list li');
let botActive = -1;
const nav = $('.nav');

function scramble(el) {
  const word = el.dataset.word;
  if (reducedMotion) { el.textContent = word; return; }
  const chars = 'ABCDEFGHILMNOPQRSTUVZ';
  let frame = 0;
  const total = 14;
  const tick = () => {
    frame++;
    const keep = Math.floor((frame / total) * word.length);
    el.textContent = word.slice(0, keep) + [...word.slice(keep)].map((ch) => (ch === ' ' ? ' ' : chars[(Math.random() * chars.length) | 0].toLowerCase())).join('');
    if (frame < total) requestAnimationFrame(tick); else el.textContent = word;
  };
  tick();
}

const gammaTl = gsap.timeline({
  defaults: { ease: 'power3.out' },
  scrollTrigger: {
    trigger: '.gamma', start: 'top top', end: '+=500%', pin: '.gamma__pin', scrub: true,
    onUpdate(self) {
      const p = self.progress;
      const idx = p < 0.37 ? 0 : p < 0.68 ? 1 : 2;
      dots.forEach((d, i) => d.classList.toggle('is-on', i === idx));
      $('.gamma__dots').classList.toggle('is-dark', idx > 0);
      // botaniche: una per volta, con le lettere che si mescolano prima di comporsi
      const b = p < 0.77 ? -1 : clamp(Math.floor(((p - 0.77) / 0.2) * botItems.length), 0, botItems.length - 1);
      if (b !== botActive) {
        botActive = b;
        botItems.forEach((li, i) => li.classList.toggle('is-on', i === b));
        if (b >= 0) scramble(botItems[b]);
      }
    },
  },
});
const stepIn = (s, at) => {
  gammaTl.set(s, { autoAlpha: 1 }, at)
    .fromTo($$('.g-title .line > span, .bot-list li', s), { yPercent: 115 }, { yPercent: 0, stagger: 0.07, duration: 0.7 }, at)
    .fromTo($$('.g-num, .g-text, .g-abv', s), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.6 }, at + 0.15);
};
const stepOut = (s, at) => {
  gammaTl.to($$('.g-title .line > span', s), { yPercent: -115, stagger: 0.05, duration: 0.5, ease: 'power3.in' }, at)
    .to($$('.g-num, .g-text, .g-abv', s), { autoAlpha: 0, y: -24, duration: 0.4, ease: 'power2.in' }, at)
    .set(s, { autoAlpha: 0 }, at + 0.6);
};
stepIn(steps[0], 0);
stepOut(steps[0], 3.0);
stepIn(steps[1], 3.9);
stepOut(steps[1], 6.3);
stepIn(steps[2], 7.1);
gammaTl.to({}, { duration: 2.9 }, 7.1); // tiene il terzo passo fino alla fine (durata totale 10)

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
  attribute vec3 p1; attribute vec3 p2; attribute vec3 p3; attribute vec3 p4; attribute float seed;
  uniform float uW[5]; uniform float uT; uniform float uSize; uniform float uPix;
  uniform vec3 uC0, uC1, uC2, uC3, uC4;
  varying vec3 vCol; varying float vA;
  void main() {
    vec3 b = p4;
    b.y = 0.12 + mod(p4.y - 0.12 + uT * (0.18 + seed * 0.42), 1.95);
    b.x += sin(uT * 2.0 + seed * 30.0) * 0.015;
    vec3 pos = position * uW[0] + p1 * uW[1] + p2 * uW[2] + p3 * uW[3] + b * uW[4];
    float m = 1.0 - max(max(max(uW[0], uW[1]), max(uW[2], uW[3])), uW[4]);
    pos += vec3(sin(seed * 91.0 + uT * 0.7), cos(seed * 53.0 + uT * 0.9), sin(seed * 17.0 - uT * 0.6)) * m * 1.6;
    pos += vec3(sin(uT * 0.6 + seed * 40.0), cos(uT * 0.5 + seed * 20.0), sin(uT * 0.4 + seed * 10.0)) * (0.02 + uW[0] * 0.12);
    vCol = uC0 * uW[0] + uC1 * uW[1] + uC2 * uW[2] + uC3 * uW[3] + uC4 * uW[4];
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

// profilo della bottiglia: base arrotondata, corpo dritto, spalla morbida, collo lungo
function shoulderR(y) {
  const t = clamp((y - 1.9) / 0.72, 0, 1);
  const e = t * t * (3 - 2 * t);
  return 0.62 + (0.215 - 0.62) * e;
}
function bottleProfile(inset = 0, top = 3.02) {
  const pts = [new THREE.Vector2(0, inset * 1.6)];
  pts.push(new THREE.Vector2(0.56 - inset, inset * 1.6));
  pts.push(new THREE.Vector2(0.605 - inset, 0.035 + inset));
  pts.push(new THREE.Vector2(0.62 - inset, 0.1 + inset));
  for (let y = 0.2; y <= Math.min(top, 2.62); y += 0.05) pts.push(new THREE.Vector2(shoulderR(y) - inset, y));
  if (inset === 0) {
    pts.push(new THREE.Vector2(0.212, 2.9));
    pts.push(new THREE.Vector2(0.236, 2.93));
    pts.push(new THREE.Vector2(0.236, 3.0));
    pts.push(new THREE.Vector2(0.2, top));
  } else {
    pts.push(new THREE.Vector2(shoulderR(top) - inset, top));
    pts.push(new THREE.Vector2(0, top));
  }
  return pts;
}

function makeLabel(variant) {
  const S = 1024;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const accent = variant === 'lim' ? '#d7a50c' : C.azure;
  g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(80,60,20,${Math.random() * 0.05})`; g.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
  g.strokeStyle = C.navy; g.lineWidth = 4; g.strokeRect(40, 40, S - 80, S - 80);
  g.lineWidth = 1.5; g.strokeRect(56, 56, S - 112, S - 112);
  g.fillStyle = C.navy; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = '600 34px Jost, sans-serif';
  if ('letterSpacing' in g) g.letterSpacing = '14px';
  g.fillText('GIN ITALIANO', S / 2 + 7, 150);
  // emblema: sole (Originale) o limone (Con Limone)
  g.save(); g.translate(S / 2, 330);
  if (variant === 'lim') {
    g.fillStyle = C.lemon; g.strokeStyle = C.navy; g.lineWidth = 5;
    g.beginPath(); g.ellipse(0, 0, 118, 82, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(-122, 0, 14, 12, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(122, 0, 14, 12, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#3d7a4a'; g.beginPath(); g.ellipse(40, -96, 50, 18, -0.4, 0, Math.PI * 2); g.fill();
  } else {
    g.strokeStyle = accent; g.lineWidth = 6;
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 92, Math.sin(a) * 92); g.lineTo(Math.cos(a) * (i % 2 ? 122 : 140), Math.sin(a) * (i % 2 ? 122 : 140)); g.stroke(); }
    g.fillStyle = accent; g.beginPath(); g.arc(0, 0, 78, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f4ecd8'; for (let i = 0; i < 3; i++) g.fillRect(-60, 18 + i * 16, 120, 6);
  }
  g.restore();
  g.fillStyle = C.navy;
  if ('letterSpacing' in g) g.letterSpacing = '10px';
  g.font = '800 168px "Bodoni Moda", serif';
  g.fillText('MALFY', S / 2 + 5, 640);
  g.fillStyle = accent;
  if ('letterSpacing' in g) g.letterSpacing = '12px';
  g.font = '600 52px Jost, sans-serif';
  g.fillText(variant === 'lim' ? 'CON LIMONE' : 'ORIGINALE', S / 2 + 6, 728);
  g.fillStyle = C.navy; g.font = '500 26px Jost, sans-serif';
  if ('letterSpacing' in g) g.letterSpacing = '6px';
  g.fillText('41% VOL · IMBOTTIGLIATO IN ITALIA', S / 2 + 3, 790);
  // fascia a righe, da ombrellone della riviera
  g.save(); g.beginPath(); g.rect(57, 830, S - 114, S - 830 - 57); g.clip();
  for (let x = -200; x < S + 200; x += 64) { g.fillStyle = accent; g.beginPath(); g.moveTo(x, 830); g.lineTo(x + 32, 830); g.lineTo(x + 32 - 140, S); g.lineTo(x - 140, S); g.fill(); }
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function letterTexture(ch) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 360;
  const g = c.getContext('2d');
  g.font = '800 300px "Bodoni Moda", serif';
  g.fillStyle = C.cream; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText(ch, 160, 300);
  const w = g.measureText(ch).width;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, w: w / 320 };
}

function envFrom(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = mix(vec3(0.05,0.12,0.2), vec3(0.75,0.85,0.95), smoothstep(-0.3,0.6,h)); gl_FragColor = vec4(c,1.0); }',
  })));
  const box = (w, h, pos, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.96, 0.88).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  box(6, 14, [-10, 2, 6], 5);
  box(4, 14, [11, 3, 2], 3.5);
  box(14, 3, [0, 14, 0], 2.5);
  const tex = pmrem.fromScene(s, 0.03).texture;
  pmrem.dispose();
  return tex;
}

async function buildScene() {
  try {
    await Promise.race([
      Promise.all(['800 160px "Bodoni Moda"', '600 40px Jost', '500 20px Jost'].map((f) => document.fonts.load(f))),
      new Promise((r) => setTimeout(r, 3500)),
    ]);
  } catch (e) { /* font di sistema */ }

  const stage = createStage({ fov: 35, cameraPosition: [0, 1.75, 8.2], exposure: 1.05 });
  const { renderer, scene, camera } = stage;
  renderer.localClippingEnabled = true;
  scene.environment = envFrom(renderer);
  const waterline = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];

  // --- mare e cielo (fullscreen, dietro tutto, rifratto dal vetro)
  const seaU = {
    uInvVP: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uT: { value: 0 },
    uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() },
    uDeep: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 0.2, -1) },
    uCA: { value: new THREE.Color(C.azure) }, uCB: { value: new THREE.Color(C.lemon) },
    uRA: { value: 0 }, uRB: { value: 0 }, uWC: { value: new THREE.Vector2(0.5, 0.5) }, uRes: { value: new THREE.Vector2(1, 1) },
  };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: seaU, vertexShader: SEA_VERT, fragmentShader: SEA_FRAG, depthWrite: false, depthTest: false, toneMapped: false,
    defines: isMobile ? { LOWQ: 1 } : {},
  }));
  sea.frustumCulled = false; sea.renderOrder = -1000;
  scene.add(sea);

  // palette del cielo: tramonto (0) → mattina (0.5) → pieno giorno (1)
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

  // --- bottiglia
  const bottle = new THREE.Group();
  scene.add(bottle);
  const glassMat = isMobile
    ? new THREE.MeshPhysicalMaterial({ color: 0xeaf6fa, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.32, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false, clippingPlanes: waterline })
    : new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 0.4, roughness: 0.035, ior: 1.5, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, attenuationColor: new THREE.Color('#d9eef4'), attenuationDistance: 2.5, envMapIntensity: 1.3, depthWrite: false, clippingPlanes: waterline });
  const glass = new THREE.Mesh(new THREE.LatheGeometry(bottleProfile(0), 96), glassMat);
  glass.renderOrder = 2;
  const liquid = new THREE.Mesh(new THREE.LatheGeometry(bottleProfile(0.035, 2.18), 64), new THREE.MeshPhysicalMaterial({
    color: 0xe9f5f6, roughness: 0.08, transparent: true, opacity: 0.22, depthWrite: false, clearcoat: 1, envMapIntensity: 1.2, clippingPlanes: waterline,
  }));
  liquid.renderOrder = 3;
  const labelGeo = new THREE.CylinderGeometry(0.628, 0.628, 1.08, 64, 1, true, -0.86, 1.72);
  const labA = new THREE.Mesh(labelGeo, new THREE.MeshStandardMaterial({ map: makeLabel('orig'), roughness: 0.62, transparent: true, clippingPlanes: waterline }));
  const labB = new THREE.Mesh(labelGeo.clone().scale(1.002, 1, 1.002), new THREE.MeshStandardMaterial({ map: makeLabel('lim'), roughness: 0.62, transparent: true, opacity: 0, clippingPlanes: waterline }));
  labA.position.y = labB.position.y = 0.98;
  labA.renderOrder = 4; labB.renderOrder = 5;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.27, 0.42, 48), new THREE.MeshStandardMaterial({ color: 0xd8c29a, roughness: 0.55, clippingPlanes: waterline }));
  cap.position.y = 3.2;
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.255, 0.05, 48), new THREE.MeshStandardMaterial({ color: 0x0d2238, roughness: 0.4, clippingPlanes: waterline }));
  capTop.position.y = 3.43;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.238, 0.022, 12, 64), new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.25, clippingPlanes: waterline }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 2.8;
  bottle.add(glass, liquid, labA, labB, cap, capTop, ring);

  // --- wordmark MALFY: lettere 3D che salgono dall'acqua
  const word = new THREE.Group();
  scene.add(word);
  const letters = [];
  const LH = 2.5;
  let x = 0;
  [...'MALFY'].forEach((ch) => {
    const { tex, w } = letterTexture(ch);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(LH * (320 / 360), LH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false, clippingPlanes: waterline }));
    const adv = LH * (320 / 360) * w + 0.12;
    m.userData = { cx: x + adv / 2 };
    x += adv;
    letters.push(m); word.add(m);
  });
  letters.forEach((m) => { m.position.x = m.userData.cx - x / 2; });
  const wordScale = D(1, 0.42);
  word.scale.setScalar(wordScale);
  word.position.set(0, 0, -4.6);

  // --- particelle che cambiano forma (spruzzi → ginepro → scorza a spirale → ruota di limone → bollicine)
  const N = D(3600, 1300);
  const P = [0, 1, 2, 3, 4].map(() => new Float32Array(N * 3));
  const seed = new Float32Array(N);
  const rnd = Math.random;
  for (let i = 0; i < N; i++) {
    seed[i] = rnd();
    // 0: spruzzi / polline intorno
    P[0].set([(rnd() - 0.5) * 9, rnd() * 4.4 - 0.2, (rnd() - 0.5) * 6], i * 3);
    // 1: anello di bacche di ginepro
    const berry = i % 18;
    const ba = (berry / 18) * Math.PI * 2;
    const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, sr = (0.11 + (berry % 3) * 0.02) * Math.cbrt(0.75 + rnd() * 0.25);
    const sx = Math.sqrt(1 - u * u) * Math.cos(th) * sr, sy = u * sr, sz = Math.sqrt(1 - u * u) * Math.sin(th) * sr;
    P[1].set([Math.cos(ba) * 1.45 + sx, 1.5 + Math.sin(ba * 3) * 0.35 + Math.cos(ba) * 0.3 + sy, Math.sin(ba) * 1.45 + sz], i * 3);
    // 2: scorza di limone a spirale intorno alla bottiglia
    const t = rnd();
    const ang = t * Math.PI * 2 * 3.2;
    const rr = 0.98 + (rnd() - 0.5) * 0.05;
    P[2].set([Math.cos(ang) * rr, 0.15 + t * 3.0 + (rnd() - 0.5) * 0.2, Math.sin(ang) * rr], i * 3);
    // 3: ruota di agrume alle spalle della bottiglia
    let wx, wy;
    const q = rnd();
    if (q < 0.3) { const a = rnd() * Math.PI * 2, r = 1.82 + rnd() * 0.12; wx = Math.cos(a) * r; wy = Math.sin(a) * r; }
    else if (q < 0.45) { const a = rnd() * Math.PI * 2, r = 1.66 + rnd() * 0.04; wx = Math.cos(a) * r; wy = Math.sin(a) * r; }
    else if (q < 0.65) { const sg = (rnd() * 10) | 0, a = (sg / 10) * Math.PI * 2, r = 0.18 + rnd() * 1.45; wx = Math.cos(a) * r; wy = Math.sin(a) * r; }
    else { const sg = (rnd() * 10) | 0, a = ((sg + 0.5) / 10) * Math.PI * 2 + (rnd() - 0.5) * 0.42, r = 0.4 + Math.sqrt(rnd()) * 1.15; wx = Math.cos(a) * r; wy = Math.sin(a) * r; }
    P[3].set([wx, 1.55 + wy, -1.5 + (rnd() - 0.5) * 0.08], i * 3);
    // 4: bollicine dentro il vetro
    const br = Math.sqrt(rnd()) * 0.48, bt = rnd() * Math.PI * 2;
    P[4].set([Math.cos(bt) * br, 0.12 + rnd() * 1.95, Math.sin(bt) * br], i * 3);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(P[0], 3));
  pg.setAttribute('p1', new THREE.BufferAttribute(P[1], 3));
  pg.setAttribute('p2', new THREE.BufferAttribute(P[2], 3));
  pg.setAttribute('p3', new THREE.BufferAttribute(P[3], 3));
  pg.setAttribute('p4', new THREE.BufferAttribute(P[4], 3));
  pg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const ptsU = {
    uW: { value: [1, 0, 0, 0, 0] }, uT: { value: 0 }, uSize: { value: D(46, 40) }, uPix: { value: renderer.getPixelRatio() }, uOpacity: { value: 0.8 },
    uC0: { value: new THREE.Color('#fff3cf') }, uC1: { value: new THREE.Color('#d3ceff') }, uC2: { value: new THREE.Color('#b7860a') },
    uC3: { value: new THREE.Color('#ffd23a') }, uC4: { value: new THREE.Color('#f5eedd') },
  };
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: ptsU, vertexShader: PTS_VERT, fragmentShader: PTS_FRAG, transparent: true, depthWrite: false }));
  pts.frustumCulled = false; pts.renderOrder = 6;
  scene.add(pts);

  /* ---------------- keyframe guidati dallo scroll ---------------- */
  const AZ = new THREE.Color(C.azure), LE = new THREE.Color(C.lemon), CR = new THREE.Color(C.cream), NV = new THREE.Color(C.navy);
  const col = (c) => [c.r, c.g, c.b];
  const KEYS = [
    ['hero', 0, { cam: [0, 1.75, D(8.2, 9.6)], tgt: [0, 1.45, -1], bot: [0, -0.55, 0], rot: 0, tilt: 0, sc: 1, sun: 0.55, rA: 0, cA: col(AZ), rB: 0, cB: col(LE), pw: [1, 0, 0, 0, 0], pop: 0.4, let: 1, lab: 0 }],
    ['hero', 0.5, { cam: [0, 1.3, D(6.6, 8.4)], tgt: [0, 1.35, -1], bot: [0, -0.3, 0], rot: 0.9, sun: 0.5, let: 1 }],
    ['hero', 1, { cam: [D(-0.3, 0), D(1.35, 1.2), D(6.8, 9.4)], tgt: [D(-0.3, 0), D(1.4, 0.55), 0], bot: [D(-1.45, 0), 0.12, 0], sc: D(1, 0.8), rot: 2.4, rA: 2.4, pw: [0, 1, 0, 0, 0], pop: 0.95, let: 0, sun: 0.45 }],
    ['gamma', 0.3, { rot: 3.2, rB: 0 }],
    ['gamma', 0.42, { rot: 4.4, rB: 2.4, pw: [0, 0, 1, 0, 0], lab: 1 }],
    ['gamma', 0.64, { rot: 5.4 }],
    ['gamma', 0.64, { cA: col(LE), rB: 0, cB: col(CR) }],
    ['gamma', 0.72, { rot: 6.1, rB: 2.4, pw: [0, 0, 0, 1, 0], pop: 1 }],
    ['gamma', 1, { rot: 7.2 }],
    ['costa', 0.5, { cam: [0, D(1.4, 3.6), D(6.4, 8.6)], tgt: [0, D(1.3, 3.8), 0], bot: [D(2.1, 0), D(-0.1, -0.2), 0], sc: 1, rot: 7.2, cA: col(NV), rA: 2.4, rB: 0, pw: [0, 0, 0, 0, 1], pop: 1, sun: 0.3 }],
    ['dIn', 0, { cam: [0, D(1.4, 3.6), D(6.4, 8.6)], tgt: [0, D(1.3, 3.8), 0], bot: [D(2.1, 0), D(-0.1, -0.2), 0], sc: 1, rot: 7.2, cA: col(NV), rA: 2.4, rB: 0, pw: [0, 0, 0, 0, 1], pop: 1, sun: 0.3 }],
    ['dist', 0, { cam: [D(0.4, 0), D(1.3, 3.6), D(5.6, 7.8)], tgt: [D(0.5, 0), D(1.2, 3.8), 0], rot: 7.6 }],
    ['dist', 1, { cam: [D(0.9, 0), D(1.15, 3.5), D(4.2, 7.0)], tgt: [D(0.9, 0), D(1.1, 3.75), 0], rot: 8.6 }],
    ['rito', 0.05, { rA: 2.4, sun: 0.1 }],
    ['rito', 0.5, { cam: [0, 1.5, D(7.6, 9.6)], tgt: [0, D(1.4, 2.9), -1], bot: [D(2.2, 0), D(-0.45, -0.9), 0], rot: 9.4, rA: 0, pw: [1, 0, 0, 0, 0], pop: 0.7, sun: 0.06 }],
    ['rito', 1, { cam: [0, 1.6, D(7.4, 9.6)], bot: [D(2.0, 0), D(-0.4, -0.9), 0], rot: 10.2, sun: 0.04 }],
    ['fin', 0.55, { cam: [0, 1.85, D(7.2, 11)], tgt: [0, D(1.75, 1.0), -1], bot: [D(1.9, 0), D(0.1, 0.5), 0], rot: 11.2, pw: [0, 0, 0, 1, 0], pop: 1, sun: 0.02 }],
    ['fin', 1, { rot: 12, sun: 0 }],
  ];
  // stato completo di ogni keyframe (le proprietà non indicate restano quelle del precedente)
  const FIELDS = ['cam', 'tgt', 'bot', 'rot', 'tilt', 'sc', 'sun', 'rA', 'cA', 'rB', 'cB', 'pw', 'pop', 'let', 'lab'];
  let run = {};
  const keys = KEYS.map(([r, t, v]) => { run = { ...run, ...v }; return { r, t, v: FIELDS.flatMap((f) => [].concat(run[f])) }; });
  const LEN = keys[0].v.length;
  const ease = gsap.parseEase('sine.inOut');
  function resolve() { keys.forEach((k) => { const st = RNG[k.r]; k.px = st.start + k.t * (st.end - st.start); }); }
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
    const cam = v(3), tgt = v(3), bot = v(3), rot = v(), tilt = v(), sc = v(), sun = v(), rA = v(), cA = v(3), rB = v(), cB = v(3), pw = v(5), pop = v(), let_ = v(), lab = v();

    // il canvas resta spento mentre la sezione orizzontale copre lo schermo
    const cst = RNG.costa;
    stage.setActive(!(y > cst.start + 2 && y < cst.end - 2));

    camera.position.set(cam[0] + p.sx * 0.35, cam[1] + p.sy * 0.18, cam[2]);
    camera.lookAt(tgt[0], tgt[1], tgt[2]);
    camera.updateMatrixWorld();

    const ib = reducedMotion ? 1 : intro.b;
    bottle.position.set(bot[0], bot[1] - (1 - ib) * 3.8, bot[2]);
    bottle.rotation.set(0, rot + t * 0.12 + p.sx * 0.25, tilt + p.sx * -0.04 + Math.sin(t * 0.8) * 0.012);
    bottle.scale.setScalar(sc);
    labA.material.opacity = 1 - lab;
    labB.material.opacity = lab;
    labA.visible = lab < 0.99; labB.visible = lab > 0.01;

    pts.position.set(bot[0], bot[1] - (1 - ib) * 3.8, bot[2]);
    pts.rotation.y = t * 0.08 * (1 - pw[3]);
    pts.scale.setScalar(sc);
    for (let j = 0; j < 5; j++) ptsU.uW.value[j] = pw[j];
    ptsU.uOpacity.value = pop;
    ptsU.uT.value = t;

    // lettere: salgono dall'acqua all'avvio, affondano quando la gamma prende la scena
    const il = reducedMotion ? 1 : intro.l;
    letters.forEach((m, i) => {
      const up = clamp(il * 1.7 - i * 0.14, 0, 1);
      const upE = 1 - Math.pow(1 - up, 3);
      const sink = clamp(let_ * 1.4 - (4 - i) * 0.1, 0, 1);
      m.position.y = LH / 2 - 0.05 - (1 - upE) * (LH + 0.3) - (1 - sink) * (LH + 0.4) + Math.sin(t * 0.9 + i) * 0.03;
      m.rotation.z = (1 - upE) * 0.08 * (i % 2 ? 1 : -1);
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
    tmp.set(bottle.position.x, bottle.position.y + 1.5, bottle.position.z).project(camera);
    seaU.uWC.value.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5);

    // nav scura sui fondi chiari (limone, crema)
    const g = RNG.gamma, gp = (y - g.start) / (g.end - g.start);
    nav.classList.toggle('is-dark', (gp > 0.4 && gp <= 1.02) || (y >= cst.start - 4 && y < cst.end));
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
