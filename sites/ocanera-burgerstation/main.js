// Oca Nera Burger Station — "Strato per strato"
// 1. Oca Nera: arrivo con gate a iride, atterraggio con onda d'urto e piume nere in WebGL,
//    poi esplosione a strati (fotogrammi del sito Locanera) guidata dallo scroll.
// 2. Menu: i tredici burger in card con il disco giallo; al passaggio del mouse il disco si allarga
//    e sfonda la card. Ogni card apre un pannello: l'Oca Nera rigioca l'esplosione (trascinabile),
//    gli altri sono in versione demo con animazione da generare.
// Timer in basso a sinistra: la demo resta online fino al 12 dicembre.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll,
  createStage, splitText, customCursor, noWebGLFallback,
} from './_shared/engine/core.js';
import { createMusic } from './music.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const range = (p, a, b) => clamp01((p - a) / (b - a));
const easeIO = (v) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
const root = document.documentElement;
const GL = webglAvailable();

/* ================================================================ DATI MENU
   Dal sito ufficiale ocaneraburgerstation.com (dicembre 2026): nomi, prezzi, ingredienti, categorie. */
const MENU = [
  { id: 'oca-nera', name: 'Oca Nera', price: 12, cat: ['burger'], star: '#intro', ingr: 'Bun al carbone vegetale, hamburger di Podolica, parmigiana di melanzane, pesto di basilico, noci, provola' },
  { id: 'desmond', name: 'Desmond', price: 12, cat: ['burger'], ingr: 'Hamburger di Podolica, provola, bacon croccante, crema di melanzane, maionese al basilico' },
  { id: 'jordan', name: 'Jordan', price: 12, cat: ['burger'], ingr: 'Hamburger, bacon, cheddar, pulled pork con fonduta di cheddar e patate' },
  { id: 'donkey', name: 'Donkey', price: 11, cat: ['burger'], ingr: 'Hamburger di Podolica, bacon, cipolla caramellata, cheddar americano' },
  { id: 'darby', name: 'Darby', price: 12, cat: ['burger'], ingr: 'Hamburger di Podolica, provola, pomodoro, granella di speck, schiacciatina di patate alle erbe, maionese alla rucola' },
  { id: 'kieran', name: 'Kieran', price: 10, cat: ['burger'], ingr: 'Salsiccia di maiale nero, friarielli, provola crispy, maionese ai 4 pepi' },
  { id: 'pig', name: 'Pig', price: 12, cat: ['burger'], ingr: 'Salsiccia di maialino nero, bacon, formaggio, uovo, cheddar' },
  { id: 'chives', name: 'Chives', price: 10, cat: ['burger', 'pollo'], ingr: 'Schiacciatina di patate alle erbe, rucola selvatica, hamburger di pollo, provola, maionese al limone homemade' },
  { id: 'ollop', name: 'Ollop', price: 10, cat: ['pollo'], ingr: 'Hamburger di pollo croccante fritto, pomodoro, insalata, emmental' },
  { id: 'chicken-cool', name: 'Chicken Cool', price: 10, cat: ['pollo'], ingr: 'Pollo panato alla mediterranea, bacon, insalata, salsa goose' },
  { id: 'chicken-star', name: 'Chicken Star', price: 11, cat: ['pollo'], ingr: "Pollo crispy mediterraneo, insalata iceberg, bacon, salsa dell'oca, caciocavallo irpino di pezzata rossa italiana" },
  { id: 'crispy-cecil', name: 'Crispy Cecil', price: 9, cat: ['veg'], tag: 'Vegetariano', ingr: 'Burger di ceci, provola, misticanza, salsa goose' },
  { id: 'pink-veg', name: 'Pink Veg', price: 9, cat: ['veg'], tag: 'Vegano', ingr: 'Burger di patate aromatizzato, salsa vegana alla rapa rossa, misticanza' },
];

/* Strati dell'Oca Nera nel fotogramma finale (1280×720): y sull'altezza, lato dell'etichetta. */
const OCA_LAYERS = [
  { y: 0.13, side: 'left', n: '01', t: 'Bun al carbone vegetale' },
  { y: 0.28, side: 'right', n: '02', t: 'Noci' },
  { y: 0.36, side: 'left', n: '03', t: 'Pesto di basilico' },
  { y: 0.46, side: 'right', n: '04', t: 'Provola' },
  { y: 0.59, side: 'left', n: '05', t: 'Parmigiana di melanzane' },
  { y: 0.73, side: 'right', n: '06', t: 'Hamburger di Podolica' },
  { y: 0.89, side: 'left', n: '07', t: 'Bun al carbone' },
];

/* ================================================================ BASE */
const lenis = smoothScroll();
customCursor();
if (!GL) noWebGLFallback();

// nav: sparisce scendendo, torna risalendo
{
  const nav = $('.nav');
  let last = 0;
  ScrollTrigger.create({
    onUpdate: (st) => {
      const y = st.scroll();
      if (Math.abs(y - last) < 8) return;
      nav.classList.toggle('is-hidden', y > last && y > 160);
      last = y;
    },
  });
}

// pulsanti magnetici (solo puntatore fine)
if (matchMedia('(pointer: fine)').matches && !reducedMotion) {
  $$('.btn').forEach((b) => {
    const xTo = gsap.quickTo(b, 'x', { duration: 0.4, ease: 'power3' });
    const yTo = gsap.quickTo(b, 'y', { duration: 0.4, ease: 'power3' });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.25);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* ================================================================ WEBGL: STAGE CONDIVISO */
let stage = null;
if (GL) {
  stage = createStage({ fov: 35, cameraPosition: [0, 0, 10], toneMapping: THREE.NoToneMapping });
}
const visibleH = () => 2 * stage.camera.position.z * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2));
const visibleW = () => visibleH() * stage.camera.aspect;

/* ---------------------------------------------------------------- texture procedurali */
function featherTexture() {
  // piuma nera: vessillo asimmetrico e curvo, piumino alla base, qualche spaccatura tra le barbe
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  const shaft = (t) => ({ x: 64 + Math.sin(t * 2.2) * 10 * t, y: 250 - t * 240 }); // rachide curvo
  const splits = [0.38, 0.41, 0.63, 0.66];
  for (let i = 0; i <= 160; i++) {
    const t = i / 160;
    if (splits.some((sp, k) => k % 2 === 0 && t > sp && t < splits[k + 1])) continue;
    const p = shaft(t);
    const env = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.08)), 0.7);
    for (const side of [-1, 1]) {
      const w = env * (side < 0 ? 40 : 22) * (t < 0.14 ? 1.2 : 1);
      g.strokeStyle = t < 0.14 ? 'rgba(10,10,10,.35)' : 'rgba(10,10,10,.95)'; // piumino più rado
      g.lineWidth = t < 0.14 ? 1 : 1.8;
      g.beginPath(); g.moveTo(p.x, p.y);
      g.quadraticCurveTo(p.x + side * w * 0.5, p.y - 4, p.x + side * w, p.y - 14 - w * 0.25);
      g.stroke();
    }
  }
  g.strokeStyle = 'rgba(70,66,60,1)'; g.lineWidth = 2.4; g.beginPath();
  for (let i = 0; i <= 40; i++) { const p = shaft(i / 40); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y + 6); }
  g.stroke();
  return new THREE.CanvasTexture(c);
}
/* ---------------------------------------------------------------- particelle con rotazione propria
   Piume nere dell'Oca Nera: esplodono dal centro, cadono lente, ruotano,
   vengono spinte via dal puntatore. Tutto nel vertex shader, nessun attributo aggiornato da JS. */
function flurry({ count, tex, color, size, spread, fall = 0.14, origin = [0, -0.3, 0] }) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), seed = new Float32Array(count), scl = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread[0];
    pos[i * 3 + 1] = (Math.random() - 0.5) * spread[1];
    pos[i * 3 + 2] = (Math.random() - 0.5) * spread[2] - 1;
    seed[i] = Math.random();
    scl[i] = 0.55 + Math.random() * 0.9;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  g.setAttribute('aScale', new THREE.BufferAttribute(scl, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      uTex: { value: tex }, uTime: { value: 0 }, uBurst: { value: 0 }, uSwirl: { value: 0 },
      uPointer: { value: new THREE.Vector2(9, 9) }, uSize: { value: size }, uOpacity: { value: 0 },
      uColor: { value: new THREE.Color(color) }, uFall: { value: fall }, uH: { value: spread[1] },
      uOrigin: { value: new THREE.Vector3(...origin) }, uPx: { value: Math.min(devicePixelRatio || 1, 1.5) },
    },
    vertexShader: /* glsl */`
      attribute float aSeed; attribute float aScale;
      uniform float uTime, uBurst, uSwirl, uSize, uFall, uH, uPx;
      uniform vec2 uPointer; uniform vec3 uOrigin;
      varying float vSeed; varying float vFade;
      void main() {
        vec3 p = position;
        float h = uH;
        p.y = mod(p.y + h * 0.5 - uTime * uFall * (0.6 + aSeed), h) - h * 0.5;
        p.x += sin(uTime * 0.7 + aSeed * 30.0) * 0.35;
        float a = uSwirl * (0.6 + aSeed) * 1.6;
        p.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xy;
        float b = 1.0 - pow(1.0 - clamp(uBurst, 0.0, 1.0), 3.0);
        p = mix(uOrigin + (p - uOrigin) * 0.04, p, b);
        vec2 d = p.xy - uPointer;
        p.xy += normalize(d + 1e-4) * 0.9 * exp(-dot(d, d) * 0.9);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * aScale * uPx * (300.0 / -mv.z);
        vSeed = aSeed;
        vFade = smoothstep(h * 0.5, h * 0.38, abs(p.y));
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uTex; uniform float uTime, uOpacity; uniform vec3 uColor;
      varying float vSeed; varying float vFade;
      void main() {
        float a = vSeed * 6.2831 + uTime * (vSeed - 0.5) * 1.4;
        vec2 c = gl_PointCoord - 0.5;
        c = mat2(cos(a), -sin(a), sin(a), cos(a)) * c;
        c.x *= 2.0; c += 0.5;
        if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0) discard;
        vec4 t = texture2D(uTex, c);
        float al = t.a * uOpacity * vFade;
        if (al < 0.01) discard;
        gl_FragColor = vec4(uColor, al);
      }`,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  return pts;
}

/* ================================================================ 1 · OCA NERA */
const intro = (() => {
  const TOTAL = 145;
  const canvas = $('.intro__frames');
  const ctx = canvas.getContext('2d');
  const list = Array.from({ length: TOTAL }, (_, i) => i).filter((i) => !isMobile || i % 2 === 0 || i === TOTAL - 1);
  const frames = list.map(() => null);
  const rect = { x: 0, y: 0, w: 0, h: 0 };
  let current = 0, shift = 0, progress = 0;

  const src = (n) => `media/explode/f${String(n).padStart(3, '0')}.webp`;
  function load(i) {
    return new Promise((res) => {
      const img = new Image(); img.decoding = 'async';
      img.onload = () => { frames[i] = img; if (i === current) paint(); res(); };
      img.onerror = () => res();
      img.src = src(list[i]);
    });
  }
  const first = load(0);
  // gli altri fotogrammi dopo il primo, in ordine, senza bloccare l'ingresso
  first.then(() => {
    let i = 1;
    const next = () => { if (i >= list.length) return; const k = i++; load(k).then(next); };
    for (let c = 0; c < 4; c++) next();
  });

  function paint() {
    let img = frames[current];
    if (!img) { for (let k = current; k >= 0; k--) if (frames[k]) { img = frames[k]; break; } }
    if (!img) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const portrait = h > w * 1.1;
    const s = portrait ? easeIO(shift) : 0;
    const scale = portrait
      ? (h * (0.58 - 0.1 * s)) / img.naturalHeight
      : Math.min(h * 0.98 / img.naturalHeight, w / img.naturalWidth * 1.2);
    const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
    const centered = (w - dw) / 2;
    // su mobile il panino scivola a sinistra per lasciare posto alle etichette
    const x = centered + (8 - 0.32 * dw - centered) * s;
    const y = (h - dh) / 2 + (portrait ? -h * 0.02 : h * 0.03);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, x, y, dw, dh);
    rect.x = x; rect.y = y; rect.w = dw; rect.h = dh;
  }

  // etichette degli ingredienti
  const labBox = $('.intro__labels');
  const labs = OCA_LAYERS.map((l) => {
    const el = document.createElement('div');
    el.className = 'lab';
    el.innerHTML = `<span class="lab__rule"></span><span><span class="lab__n">${l.n}</span><span class="lab__t">${l.t}</span></span>`;
    labBox.appendChild(el);
    return { ...l, el };
  });
  function placeLabels(on) {
    const wide = innerWidth > 760;
    labs.forEach((l, i) => {
      const left = wide && l.side === 'left';
      l.el.classList.toggle('lab--left', left);
      const top = rect.y + l.y * rect.h;
      const edge = left ? rect.x + 0.31 * rect.w : rect.x + 0.665 * rect.w;
      if (left) { l.el.style.left = 'auto'; l.el.style.right = `${innerWidth - edge}px`; }
      else { l.el.style.right = 'auto'; l.el.style.left = `${edge}px`; l.el.style.maxWidth = wide ? '' : `${innerWidth - edge - 8}px`; }
      l.el.style.top = `${top}px`;
      const local = clamp01((on - i * 0.07) / 0.5);
      l.el.style.opacity = local;
      l.el.style.transform = `translateY(-50%) translateX(${(1 - local) * (left ? -26 : 26)}px)`;
    });
  }

  // inclinazione col puntatore: il "quasi 3D" del panino
  const burger = $('.intro__burger');
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!reducedMotion) {
    addEventListener('pointermove', (e) => { tilt.tx = (e.clientX / innerWidth) * 2 - 1; tilt.ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  }

  // scena WebGL: piume nere + onda d'urto
  let feathers = null, ring = null;
  if (stage) {
    feathers = flurry({ count: isMobile ? 60 : 150, tex: featherTexture(), color: '#0b0b0b', size: isMobile ? 2.2 : 2.6, spread: [16, 9, 5], fall: 0.16 });
    stage.scene.add(feathers);
    ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 128), new THREE.MeshBasicMaterial({ color: 0x0b0b0b, transparent: true, opacity: 0, depthWrite: false }));
    ring.position.set(0, -0.3, -0.5);
    stage.scene.add(ring);
  }

  // titolo gigante: lettere singole per l'impatto
  const chars = $$('.intro__line').flatMap((el) => splitText(el, 'chars'));

  const st = ScrollTrigger.create({
    trigger: '#intro', start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => { progress = self.progress; },
  });

  function update(t) {
    const p = progress;
    const idx = Math.round(easeIO(range(p, 0.1, 0.68)) * (list.length - 1));
    const sh = range(p, 0.56, 0.66);
    if (idx !== current || Math.abs(sh - shift) > 0.002) { current = idx; shift = sh; paint(); }
    const heroOut = range(p, 0.02, 0.14);
    const labOn = range(p, 0.56, 0.66);
    gsap.set('.intro__word', { opacity: (1 - heroOut * 0.92) * (1 - labOn), scale: ui.word + heroOut * 0.18 });
    gsap.set(['.intro__copy', '.intro__hint'], { opacity: ui.copy * (1 - heroOut), y: heroOut * 40 + (1 - ui.copy) * 30, visibility: ui.copy > 0.01 ? 'visible' : 'hidden' });
    const wide = innerWidth > 760;
    const titleIn = range(p, 0.18, 0.28) * (1 - (wide ? range(p, 0.5, 0.58) : range(p, 0.34, 0.42)));
    gsap.set('.intro__title', { opacity: titleIn, y: (1 - range(p, 0.18, 0.28)) * 24 });
    placeLabels(range(p, 0.6, 0.76));
    const outro = range(p, 0.78, 0.86);
    gsap.set('.intro__outro', { opacity: outro * (1 - range(p, 0.92, 0.95)), y: (1 - outro) * 20 });
    // chiusura: superata la soglia il nero dell'oca si apre tutto da solo (non resta mai a metà)
    const wipeOn = p > 0.93;
    if (wipeOn !== wipe.on) {
      wipe.on = wipeOn;
      gsap.to(wipe, { v: wipeOn ? 1 : 0, duration: wipeOn ? 0.85 : 0.55, ease: 'expo.inOut', overwrite: true,
        onUpdate: () => { wipeEl.style.clipPath = `circle(${(wipe.v * 150).toFixed(2)}% at 50% 55%)`; } });
    }

    tilt.x += (tilt.tx - tilt.x) * 0.06; tilt.y += (tilt.ty - tilt.y) * 0.06;
    burger.style.transform = burgerBase + ` perspective(1400px) rotateY(${tilt.x * 7}deg) rotateX(${-tilt.y * 5}deg) translate3d(${tilt.x * 16}px, ${tilt.y * 10}px, 0)`;

    if (feathers) {
      const u = feathers.material.uniforms;
      u.uTime.value = t;
      u.uSwirl.value = easeIO(range(p, 0.1, 0.7)) * 1.2;
      // con le etichette in scena le piume si diradano: le scritte devono leggersi
      u.uOpacity.value = fOp.v * (1 - 0.82 * labOn);
      const ptr = stage.pointer;
      u.uPointer.value.set(ptr.sx * visibleW() / 2, ptr.sy * visibleH() / 2);
      feathers.visible = p < 0.99;
    }
  }
  let burgerBase = '';
  const ui = { copy: 1, word: 1 };
  const fOp = { v: 0 };
  const wipe = { v: 0, on: false };
  const wipeEl = $('.intro__wipe');

  // ---- arrivo: gate a iride, caduta, impatto
  function arrive() {
    if (reducedMotion) {
      if (feathers) feathers.material.uniforms.uBurst.value = 1;
      fOp.v = 0.9;
      return;
    }
    root.classList.add('has-gate');
    gsap.set(chars, { yPercent: 120, opacity: 0 });
    ui.copy = 0;
    const fall = { y: -1.25, r: -16, s: 0.62, sx: 1, sy: 1 };
    const applyFall = () => { burgerBase = `translate3d(0, ${fall.y * innerHeight}px, 0) rotate(${fall.r}deg) scale(${fall.s * fall.sx}, ${fall.s * fall.sy})`; };
    applyFall();
    lenis?.stop();
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => { lenis?.start(); root.classList.remove('has-gate'); } });
    tl.to('.gate__logo', { opacity: 1, scale: 1.04, duration: 0.7, ease: 'power2.out' }, 0.05)
      .to('.gate__logo', { scale: 0.2, opacity: 0, duration: 0.5, ease: 'power3.in' }, 0.85)
      .to('.gate', { clipPath: 'circle(0% at 50% 50%)', duration: 0.9, ease: 'expo.inOut' }, 0.95)
      // il panino precipita
      .to(fall, { y: 0, r: 0, s: 1, duration: 0.6, ease: 'power4.in', onUpdate: applyFall }, 1.35)
      // impatto: schiacciamento e rimbalzo elastico
      .add(() => impact(), 1.95)
      .to(fall, { sx: 1.1, sy: 0.84, duration: 0.09, ease: 'power2.out', onUpdate: applyFall }, 1.95)
      .to(fall, { sx: 1, sy: 1, duration: 1.1, ease: 'elastic.out(1.1, 0.32)', onUpdate: applyFall }, 2.04)
      .to(chars, { yPercent: 0, opacity: 1, duration: 0.9, stagger: { each: 0.045, from: 'center' }, ease: 'back.out(2.2)' }, 1.98)
      .fromTo(ui, { word: 1.14 }, { word: 1, duration: 1.2 }, 1.98)
      .to(ui, { copy: 1, duration: 0.9 }, 2.4);
  }
  function impact() {
    const stageEl = $('.intro__stage');
    gsap.fromTo(stageEl, { x: 0, y: 0 }, { keyframes: { x: [0, -10, 8, -5, 3, 0], y: [0, 7, -6, 4, -2, 0] }, duration: 0.5, ease: 'none', clearProps: 'x,y' });
    if (!feathers) return;
    const u = feathers.material.uniforms;
    gsap.fromTo(u.uBurst, { value: 0 }, { value: 1, duration: 2.6, ease: 'expo.out' });
    gsap.fromTo(fOp, { v: 0 }, { v: 0.92, duration: 0.25 });
    ring.material.opacity = 0.55;
    gsap.fromTo(ring.scale, { x: 0.2, y: 0.2 }, { x: 9, y: 9, duration: 1.3, ease: 'expo.out' });
    gsap.to(ring.material, { opacity: 0, duration: 1.1, ease: 'power2.in' });
  }

  return { update, arrive, first, st, frames, list, setGroup: (v) => { if (feathers) { feathers.visible = v; ring.visible = v; } } };
})();

/* ================================================================ 2 · STORIA */
{
  // parole che si accendono (catalogo 006), nomi e data in giallo
  const para = $('.storia__para');
  const HL = /^(30|aprile|2018|Francesco|Alessandro\.?|amicizia:?|passione,?)$/i;
  const words = para.textContent.trim().split(/\s+/);
  para.setAttribute('aria-label', para.textContent.trim());
  para.innerHTML = words.map((w) => `<span class="wd${HL.test(w) ? ' hl' : ''}" aria-hidden="true">${w} </span>`).join('');
  const spans = $$('.wd', para);
  ScrollTrigger.create({
    trigger: '.storia__pin', start: 'top top', end: '+=160%', pin: true, pinSpacing: true,
    onUpdate: (s) => {
      const n = Math.floor(s.progress * 1.15 * spans.length);
      spans.forEach((el, i) => el.classList.toggle('on', i < n));
    },
  });
  // foto della crew su tre profondità
  const phs = $$('.storia__ph');
  const base = [-4, 5, -2];
  phs.forEach((el, i) => {
    const d = parseFloat(el.dataset.depth);
    const img = $('img', el);
    gsap.set(el, { rotation: base[i] });
    // parallasse a scroll: più vicina, più veloce
    gsap.fromTo(el, { y: 160 * d }, { y: -220 * d, ease: 'none', scrollTrigger: { trigger: '.storia__pin', start: 'top bottom', end: 'bottom top', scrub: true } });
    if (reducedMotion) return;
    // ingresso: la foto si apre come un'istantanea che si sviluppa, ruotando fino al suo angolo
    gsap.timeline({ scrollTrigger: { trigger: '.storia__pin', start: 'top 75%' } })
      .fromTo(el, { clipPath: 'inset(50% 50% 50% 50% round 6px)', rotation: base[i] + (i % 2 ? 14 : -14), scale: 0.8 },
        { clipPath: 'inset(0% 0% 0% 0% round 6px)', rotation: base[i], scale: 1, duration: 1.3, ease: 'expo.out', delay: i * 0.15 })
      .fromTo(img, { scale: 1.6, filter: 'grayscale(1) contrast(1.3)' }, { scale: 1.08, filter: 'grayscale(0) contrast(1)', duration: 1.8, ease: 'expo.out' }, i * 0.15);
    // durante la lettura le foto ruotano piano in senso opposto
    gsap.fromTo(el, { rotation: base[i] }, { rotation: -base[i] * 0.8, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.storia__pin', start: 'top top', end: '+=160%', scrub: 1 } });
  });
  // puntatore: livelli che si spostano a profondità diverse (catalogo 002) e foto che si inclina sotto il mouse (039)
  if (!reducedMotion && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const pin = $('.storia__pin');
    const movers = phs.map((el) => ({
      d: parseFloat(el.dataset.depth),
      x: gsap.quickTo(el, 'x', { duration: 1, ease: 'power3' }),
      ix: gsap.quickTo($('img', el), 'xPercent', { duration: 1, ease: 'power3' }),
      iy: gsap.quickTo($('img', el), 'yPercent', { duration: 1, ease: 'power3' }),
    }));
    pin.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      movers.forEach((m) => { m.x(nx * 70 * m.d); m.ix(-nx * 8); m.iy(-ny * 8); });
    });
    phs.forEach((el) => {
      gsap.set(el, { transformPerspective: 800 });
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.5, ease: 'power3' });
      const ry = gsap.quickTo(el, 'rotationY', { duration: 0.5, ease: 'power3' });
      el.addEventListener('pointerenter', () => { el.style.zIndex = 3; gsap.to(el, { scale: 1.08, boxShadow: '0 50px 110px rgba(0,0,0,.75)', duration: 0.5, ease: 'power3.out' }); });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 18);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 18);
      });
      el.addEventListener('pointerleave', () => { el.style.zIndex = ''; rx(0); ry(0); gsap.to(el, { scale: 1, boxShadow: '0 30px 80px rgba(0,0,0,.6)', duration: 0.6, ease: 'power3.out' }); });
    });
  }
  // marquee guidato dallo scroll
  gsap.to('.marquee__track', { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '.storia', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  gsap.from('.tappe li', { y: 60, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.tappe', start: 'top 85%' } });
  // fondo della pagina: nero da qui in poi (sotto il menu)
  ScrollTrigger.create({ trigger: '#storia', start: 'top 60%', end: 'max', toggleClass: { targets: document.body, className: 'is-dark' } });
}

/* ================================================================ RENDER LOOP: scena attiva */
if (stage) {
  const canvas = $('#gl');
  stage.onFrame((t, dt) => {
    const y = scrollY;
    const introEnd = intro.st.end;
    const inIntro = y < introEnd - innerHeight * 0.2;
    intro.setGroup(inIntro);
    stage.setActive(inIntro);
    canvas.style.visibility = inIntro ? 'visible' : 'hidden';
    // la scena DOM dell'intro (wipe compreso) si aggiorna finché è a schermo, anche a WebGL spento
    if (y < introEnd + innerHeight) intro.update(t);
  });
} else {
  gsap.ticker.add(() => intro.update(performance.now() / 1000));
}

/* ================================================================ 2 · PANNELLO BURGER
   Si apre a cerchio dal punto cliccato. Oca Nera: rigioca l'esplosione a strati con le etichette,
   poi si può trascinare per richiuderla e riaprirla. Gli altri: versione demo, animazione da generare. */
const panel = (() => {
  const dlg = $('.panel');
  const view = $('.panel__view');
  const canvas = $('.panel__frames');
  const ctx = canvas.getContext('2d');
  const photo = $('.panel__photo');
  const labBox = $('.panel__labels');
  const replay = $('.panel__replay');
  const { frames, list } = intro;
  const N = list.length;
  const rect = { x: 0, y: 0, w: 0, h: 0 };
  const play = { f: 0 };
  let current = null, origin = '50% 50%', tl = null, opener = null;

  const labs = OCA_LAYERS.map((l) => {
    const el = document.createElement('div');
    el.className = 'lab lab--chip';
    el.innerHTML = `<span class="lab__rule"></span><span class="lab__t"><span class="lab__n">${l.n}</span>${l.t}</span>`;
    labBox.appendChild(el);
    return { ...l, el };
  });

  function draw() {
    const i = Math.max(0, Math.min(N - 1, Math.round(play.f)));
    let img = frames[i];
    if (!img) for (let k = i; k >= 0; k--) if (frames[k]) { img = frames[k]; break; }
    const w = view.clientWidth, h = view.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!img) return;
    const narrow = w < 560;
    // stretto: il burger (35% centrale del fotogramma) occupa il 60% della larghezza, attaccato a sinistra
    const scale = narrow
      ? Math.min((w * 0.6) / (0.355 * img.naturalWidth), h * 0.98 / img.naturalHeight)
      : Math.min(h * 0.98 / img.naturalHeight, w * 1.15 / img.naturalWidth);
    const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
    rect.x = narrow ? 2 - 0.31 * dw : (w - dw) / 2; rect.y = (h - dh) / 2; rect.w = dw; rect.h = dh;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, rect.x, rect.y, dw, dh);
    // etichette: entrano quando gli strati sono separati
    const on = range(play.f / (N - 1), 0.72, 1);
    labs.forEach((l, k) => {
      const left = !narrow && l.side === 'left';
      l.el.classList.toggle('lab--left', left);
      const edge = left ? rect.x + 0.31 * rect.w : rect.x + 0.665 * rect.w;
      l.el.style.top = `${rect.y + l.y * rect.h}px`;
      if (left) { l.el.style.left = 'auto'; l.el.style.right = `${w - edge}px`; }
      else { l.el.style.right = 'auto'; l.el.style.left = `${edge}px`; l.el.style.maxWidth = narrow ? `${w - edge - 4}px` : ''; }
      const local = clamp01((on - k * 0.06) / 0.5);
      l.el.style.opacity = local;
      l.el.style.transform = `translateY(-50%) translateX(${(1 - local) * (left ? -20 : 20)}px)`;
    });
  }

  function runOca() {
    tl?.kill();
    play.f = 0; draw();
    if (reducedMotion) { play.f = N - 1; draw(); return; }
    tl = gsap.timeline()
      .fromTo(canvas, { scale: 0.7, yPercent: -40, rotate: -10, opacity: 0 }, { scale: 1, yPercent: 0, rotate: 0, opacity: 1, duration: 0.6, ease: 'power4.in' }, 0.15)
      .to(canvas, { keyframes: { scaleX: [1, 1.08, 1], scaleY: [1, 0.88, 1] }, duration: 0.6, ease: 'elastic.out(1, 0.4)' }, 0.75)
      .to(play, { f: N - 1, duration: 2.2, ease: 'power2.inOut', onUpdate: draw }, 1.05);
  }
  function runDemo() {
    tl?.kill();
    if (reducedMotion) return;
    tl = gsap.timeline()
      .fromTo(photo, { scale: 0.5, yPercent: -60, rotate: -14, opacity: 0 }, { scale: 1, yPercent: 0, rotate: 0, opacity: 0.5, duration: 0.65, ease: 'power4.in' }, 0.15)
      // la foto "si carica" a blocchi sempre più fini, ma resta pixellata: è solo una demo
      .add(() => pixSteps(current.id), 0.15)
      .to(photo, { keyframes: { scaleX: [1, 1.1, 1], scaleY: [1, 0.86, 1] }, duration: 0.7, ease: 'elastic.out(1, 0.35)' }, 0.8)
      .fromTo('.panel__stamp', { scale: 2.6, rotate: -30, opacity: 0 }, { scale: 1, rotate: -10, opacity: 1, duration: 0.5, ease: 'back.out(2.4)' }, 1.0)
      .to(photo, { y: -14, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 }, 1.5);
  }

  // trascinamento: l'Oca Nera si richiude e si riapre sotto il dito o il mouse
  let drag = null;
  const tiltX = gsap.quickTo(photo, 'x', { duration: 0.35, ease: 'power3' });
  const tiltR = gsap.quickTo(photo, 'rotationY', { duration: 0.35, ease: 'power3' });
  let tilt = null;
  gsap.set(photo, { transformPerspective: 900 });
  view.addEventListener('pointerdown', (e) => {
    if (current?.id !== 'oca-nera' && !reducedMotion) { tilt = { x: e.clientX }; return; }
    if (current?.id !== 'oca-nera') return;
    tl?.kill();
    drag = { x: e.clientX, f: play.f };
    view.setPointerCapture(e.pointerId);
    dlg.classList.add('is-drag');
  });
  view.addEventListener('pointermove', (e) => {
    if (tilt) { const dx = e.clientX - tilt.x; tiltX(dx * 0.45); tiltR(gsap.utils.clamp(-35, 35, dx * 0.18)); return; }
    if (!drag) return;
    play.f = Math.max(0, Math.min(N - 1, drag.f + ((e.clientX - drag.x) / view.clientWidth) * N * 1.6));
    draw();
  });
  const endDrag = () => {
    if (tilt) { tilt = null; gsap.to(photo, { x: 0, rotationY: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' }); }
    drag = null; dlg.classList.remove('is-drag');
  };
  // il timbro "Versione demo" gira su se stesso al tocco
  $('.panel__stamp').addEventListener('pointerdown', () => { if (!reducedMotion) gsap.fromTo('.panel__stamp', { rotate: -10 }, { rotate: 350, duration: 0.8, ease: 'back.out(1.6)', overwrite: true }); });
  view.addEventListener('pointerup', endDrag);
  view.addEventListener('pointercancel', endDrag);
  addEventListener('resize', () => { if (dlg.open && current?.id === 'oca-nera') draw(); });

  const inner = $('.panel__inner');
  const narrowMQ = matchMedia('(max-width: 760px)');
  function scrolled() {
    if (reducedMotion || !narrowMQ.matches) { gsap.set(view, { clearProps: 'y,scale,opacity' }); return; }
    const y = inner.scrollTop, p = clamp01(y / (view.offsetHeight || 1));
    gsap.set(view, { y: y * 0.35, scale: 1 - p * 0.16, opacity: 1 - p * 0.7, transformOrigin: '50% 100%' });
  }
  inner.addEventListener('scroll', scrolled, { passive: true });

  // pixellatura: la foto viene ridotta a pochi blocchi e ingrandita senza smussature
  const PIX = [5, 9, 15, 22, 30]; // blocchi in larghezza, l'ultimo è quello che resta
  const pixCache = new Map();
  const loadSrc = (id) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = `media/burger/${id}.webp`; });
  function pixelate(im, cells) {
    const W = 640, H = Math.round(W * im.naturalHeight / im.naturalWidth);
    const rows = Math.max(1, Math.round(cells * H / W));
    const small = document.createElement('canvas'); small.width = cells; small.height = rows;
    small.getContext('2d').drawImage(im, 0, 0, cells, rows);
    const big = document.createElement('canvas'); big.width = W; big.height = H;
    const g = big.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage(small, 0, 0, W, H);
    return big.toDataURL('image/png');
  }
  let pixRun = 0;
  async function pixSteps(id, last = false) {
    const run = ++pixRun;
    if (!pixCache.has(id)) {
      const im = await loadSrc(id);
      if (!im) return;
      pixCache.set(id, PIX.map((c) => pixelate(im, c)));
    }
    const urls = pixCache.get(id);
    if (last) { if (run === pixRun) photo.src = urls[urls.length - 1]; return; }
    urls.forEach((u, i) => setTimeout(() => { if (run === pixRun) photo.src = u; }, i * 170));
  }

  function fill(b) {
    const oca = b.id === 'oca-nera';
    dlg.classList.toggle('is-oca', oca);
    $('.panel__kicker').textContent = oca ? `Il protagonista · ${b.price}€` : `Versione demo · ${b.price}€${b.tag ? ` · ${b.tag}` : ''}`;
    const nameEl = $('.panel__name');
    nameEl.setAttribute('aria-label', b.name);
    nameEl.innerHTML = b.name.split(' ').map((w) => `<span class="pw" aria-hidden="true">${[...w].map((c) => `<span class="pc">${c}</span>`).join('')}</span>`).join(' ');
    $('.panel__ingr').innerHTML = b.ingr.split(', ').map((p) => `<span class="pi">${p}</span>`).join(', ') + '.';
    $('.panel__hint').textContent = oca ? (matchMedia('(hover: none)').matches ? 'Trascina col dito per richiuderlo' : 'Trascinalo per richiuderlo e riaprirlo') : '';
    replay.hidden = !oca;
    photo.alt = `Il burger ${b.name} (anteprima demo)`;
    // si parte da un'immagine vuota: la foto vera non compare mai nitida
    photo.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    if (!oca && reducedMotion) pixSteps(b.id, true);
  }

  function open(id, x, y, from) {
    const b = MENU.find((m) => m.id === id);
    if (!b) return;
    current = b; opener = from || null;
    $('.cursor')?.classList.remove('is-card');
    fill(b);
    origin = `${x ?? innerWidth / 2}px ${y ?? innerHeight / 2}px`;
    dlg.showModal();
    lenis?.stop();
    root.classList.add('panel-open');
    if (b.id === 'oca-nera') { play.f = 0; requestAnimationFrame(() => { draw(); runOca(); }); }
    else runDemo();
    if (!reducedMotion) {
      gsap.fromTo(dlg, { clipPath: `circle(0px at ${origin})` }, { clipPath: `circle(150% at ${origin})`, duration: 0.9, ease: 'expo.inOut' });
      inner.scrollTop = 0; scrolled();
      gsap.timeline({ delay: 0.3, defaults: { ease: 'expo.out' } })
        .fromTo('.panel__kicker', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 }, 0)
        .fromTo('.panel__name .pc', { yPercent: 110, rotate: 12, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: 0.8, stagger: 0.035, ease: 'back.out(1.8)' }, 0.05)
        .fromTo('.panel__ingr .pi', { y: 18, opacity: 0, filter: 'blur(6px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.6, stagger: 0.07 }, 0.3)
        .fromTo('.panel__note', { y: 30, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 0.7 }, 0.5)
        .fromTo('.panel__ctas .btn', { y: 30, scale: 0.7, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.7, stagger: 0.08, ease: 'back.out(2)' }, 0.55)
        .fromTo('.panel__hint', { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.8)
        .fromTo('.panel__close', { scale: 0, rotate: -120 }, { scale: 1, rotate: 0, duration: 0.7, ease: 'back.out(2)' }, 0.2);
    }
  }
  function close() {
    const done = () => { tl?.kill(); dlg.close(); lenis?.start(); root.classList.remove('panel-open'); opener?.focus({ preventScroll: true }); };
    if (reducedMotion) return done();
    gsap.to(dlg, { clipPath: `circle(0px at ${origin})`, duration: 0.6, ease: 'expo.inOut', onComplete: done });
  }
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  $('.panel__close').addEventListener('click', close);
  replay.addEventListener('click', runOca);
  // clic sullo sfondo del pannello (fuori da info e burger) non chiude: il pannello è a tutto schermo

  // ogni elemento con data-open apre il pannello dal punto cliccato
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-open]');
    if (!t) return;
    e.preventDefault();
    const r = t.getBoundingClientRect();
    // il cerchio parte dal punto toccato, mai fuori dallo schermo
    const x = gsap.utils.clamp(0, innerWidth, e.clientX || r.left + r.width / 2);
    const y = gsap.utils.clamp(0, innerHeight, e.clientY || r.top + r.height / 2);
    open(t.dataset.open, x, y, t.matches('button, a') ? t : t.querySelector('button'));
  });
  return { open, close };
})();

/* ================================================================ 3 · MENU */
{
  const grid = $('.menu__grid');
  grid.innerHTML = MENU.map((b, i) => `
    <li class="card${i === 0 ? ' card--star' : ''}" data-cat="${b.cat.join(' ')}" data-open="${b.id}">
      <span class="card__blob" aria-hidden="true"></span>
      <figure class="card__img"><span class="card__disc" aria-hidden="true"></span><img src="media/burger/${b.id}.webp" alt="Il burger ${b.name}" loading="lazy" decoding="async"></figure>
      <div class="card__row"><h3 class="card__name">${b.name}</h3><span class="card__price">${b.price}€</span></div>
      <div class="card__tags"><span class="tag ${i === 0 ? 'tag--star' : 'tag--demo'}">${i === 0 ? 'Si apre' : 'Demo'}</span>${b.tag ? `<span class="tag">${b.tag}</span>` : ''}</div>
      <p class="card__ingr">${b.ingr}</p>
      <button type="button" class="card__open">Guardalo aprirsi <span aria-hidden="true">↗</span></button>
    </li>`).join('');

  const cards = $$('.card', grid);
  // il giallo si allaga dal punto in cui entra il mouse; il cursore diventa un disco "Apri"
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  cards.forEach((c) => {
    // il blob parte esattamente dal disco giallo: sembra il disco che cresce e sfonda la card
    const setXY = () => {
      const r = c.getBoundingClientRect(), d = $('.card__disc', c).getBoundingClientRect();
      c.style.setProperty('--mx', `${d.left - r.left + d.width / 2 + 18}px`);
      c.style.setProperty('--my', `${d.top - r.top + d.height / 2 + 18}px`);
      c.style.setProperty('--r0', `${d.width / 2}px`);
    };
    c.addEventListener('pointerenter', (e) => { setXY(e); if (fine) $('.cursor')?.classList.add('is-card'); });
    c.addEventListener('pointerleave', (e) => { setXY(e); $('.cursor')?.classList.remove('is-card'); });
    // touch: la card che passa al centro dello schermo si accende come al passaggio del mouse
    if (!fine && !reducedMotion) {
      ScrollTrigger.create({
        trigger: c, start: 'center 64%', end: 'center 36%',
        onToggle: (s) => { if (s.isActive) setXY(); c.classList.toggle('is-lit', s.isActive); },
      });
    }
  });

  ScrollTrigger.batch(cards, {
    start: 'top 90%', once: true,
    onEnter: (els) => gsap.from(els, { y: 80, scale: 0.86, opacity: 0, duration: 0.9, stagger: 0.07, ease: 'back.out(1.6)', overwrite: true, clearProps: 'transform' }),
  });
  $$('.filter').forEach((btn) => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    $$('.filter').forEach((b) => { b.classList.toggle('is-on', b === btn); b.setAttribute('aria-pressed', b === btn); });
    const show = cards.filter((c) => f === 'tutti' || c.dataset.cat.split(' ').includes(f));
    cards.forEach((c) => { c.hidden = !show.includes(c); });
    gsap.fromTo(show, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.04, ease: 'power3.out', clearProps: 'transform' });
    ScrollTrigger.refresh();
  }));
  // il disco dell'Oca Nera respira: è l'unico che si apre
  if (!reducedMotion) gsap.to('.card--star .card__disc', { scale: 1.06, duration: 0.9, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  // titolo del menu a lettere
  const title = $('.menu__title');
  const pieces = splitText(title, 'chars');
  gsap.from(pieces, { yPercent: 110, opacity: 0, rotate: 6, duration: 1, ease: 'expo.out', stagger: 0.025, scrollTrigger: { trigger: title, start: 'top 85%' } });
}

/* ================================================================ TIMER DELLA DEMO (fino al 12 dicembre, ora di Roma) */
{
  const END = new Date('2026-12-12T23:59:59+01:00').getTime();
  const box = $('.demo-timer');
  // schermata "DEMO SCADUTA": si apre da sola allo scadere (anche a pagina già aperta) e non si può chiudere
  let expired = false;
  function expire() {
    if (expired) return; expired = true;
    const dlg = $('.expired');
    root.classList.add('is-expired');
    document.dispatchEvent(new Event('oca:scaduta'));
    $$('.expired__line', dlg).forEach((l) => {
      const t = l.textContent;
      l.innerHTML = [...t].map((c) => `<span class="expired__ch">${c}</span>`).join('');
    });
    dlg.addEventListener('cancel', (e) => e.preventDefault());
    dlg.showModal();
    lenis?.stop();
    const copyBtn = $('.expired__copy', dlg);
    copyBtn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(copyBtn.dataset.num); copyBtn.textContent = 'Copiato ✓'; }
      catch { copyBtn.textContent = copyBtn.dataset.num; }
      setTimeout(() => { copyBtn.textContent = 'Copia il numero'; }, 2200);
    });
    if (reducedMotion) return;
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.expired__kicker', { y: -20, opacity: 0, duration: 0.7 }, 0.1)
      .from('.expired__ch', { yPercent: 130, rotate: () => gsap.utils.random(-14, 14), opacity: 0, duration: 0.9, stagger: 0.045, ease: 'back.out(1.8)' }, 0.15)
      .from('.expired__lead', { y: 30, opacity: 0, duration: 0.8 }, 0.7)
      .from('.expired__ctas .btn', { y: 36, scale: 0.7, opacity: 0, duration: 0.7, stagger: 0.1, ease: 'back.out(2)' }, 0.85)
      .add(scramble($('.expired__num a', dlg), { duration: 1.1, set: '0123456789' }), 1.0)
      .from('.expired__num', { opacity: 0, duration: 0.3 }, 1.0);
    // il puntino rosso pulsa, il titolo "respira" piano
    gsap.to('.expired__dot', { scale: 1.6, opacity: 0.4, duration: 0.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.to('.expired__line:first-child', { x: 10, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.to('.expired__line:last-child', { x: -10, duration: 3.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }
  const out = $('.demo-timer__count');
  const txt = $('.demo-timer__txt');
  const dot = $('.demo-timer__dot');
  const pad = (n) => String(n).padStart(2, '0');
  // contatore a cifre che rotolano: ogni carattere ha la sua casella, la cifra nuova entra da sotto
  const slots = [];
  function render(str) {
    out.setAttribute('aria-label', str);
    if (reducedMotion || slots.length !== str.length) {
      out.innerHTML = '';
      slots.length = 0;
      [...str].forEach((ch) => {
        const slot = document.createElement('span');
        slot.className = 'dt__slot'; slot.setAttribute('aria-hidden', 'true');
        slot.innerHTML = `<span>${ch}</span>`;
        out.append(slot); slots.push({ slot, ch });
      });
      return;
    }
    [...str].forEach((ch, i) => {
      const s = slots[i];
      if (s.ch === ch) return;
      s.ch = ch;
      const old = s.slot.firstElementChild;
      const neu = document.createElement('span'); neu.textContent = ch;
      s.slot.append(neu);
      gsap.fromTo(neu, { yPercent: 100, rotateX: -80, opacity: 0 }, { yPercent: 0, rotateX: 0, opacity: 1, duration: 0.5, ease: 'back.out(2)' });
      gsap.to(old, { yPercent: -100, rotateX: 80, opacity: 0, duration: 0.4, ease: 'power2.in', onComplete: () => old.remove() });
    });
  }
  const tick = () => {
    const ms = END - Date.now();
    if (ms <= 0) { out.textContent = 'Demo scaduta'; out.removeAttribute('aria-label'); txt.textContent = 'Questa DEMO è scaduta'; expire(); return; }
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    render(`${d}g ${pad(h)}:${pad(m)}:${pad(s % 60)}`);
    // allo scoccare di ogni minuto la pillola gialla fa un piccolo salto
    if (!reducedMotion && s % 60 === 0) gsap.fromTo(out, { scale: 1 }, { keyframes: { scale: [1, 1.18, 0.94, 1] }, duration: 0.6, ease: 'power2.out' });
    setTimeout(tick, 1000 - (Date.now() % 1000));
  };
  tick();

  if (!reducedMotion) {
    // il puntino rosso batte come una spia di registrazione, con un'onda che si allarga
    const wave = document.createElement('i'); wave.className = 'demo-timer__wave'; dot.append(wave);
    gsap.fromTo(wave, { scale: 1, opacity: 0.7 }, { scale: 3.2, opacity: 0, duration: 1.4, ease: 'power2.out', repeat: -1 });
    gsap.to(dot, { scale: 0.7, duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    // ingresso dopo il loader: la pillola si allunga dal puntino, il testo si compone, le cifre cadono al loro posto
    gsap.set(box, { autoAlpha: 0 });
    const enter = () => {
      const tl = gsap.timeline({ delay: 2.6 });
      tl.set(box, { autoAlpha: 1 })
        .fromTo(box, { clipPath: 'inset(0 calc(100% - 40px) 0 0 round 999px)', y: 40 }, { clipPath: 'inset(0 0% 0 0 round 999px)', y: 0, duration: 1, ease: 'expo.out', clearProps: 'clipPath' })
        .add(scramble(txt, { duration: 1.1 }), 0.25)
        .from($$('.dt__slot > span', out), { yPercent: -120, opacity: 0, duration: 0.6, ease: 'bounce.out', stagger: 0.04 }, 0.45);
    };
    document.addEventListener('oca:entrata', enter, { once: true });
    // passaggio del mouse o tocco: tic-tac, la pillola oscilla e il testo si rimescola
    const wiggle = () => {
      if (gsap.isTweening(box)) return;
      gsap.fromTo(box, { rotate: 0 }, { keyframes: { rotate: [0, -4, 3.5, -2.5, 1.5, 0] }, duration: 0.7, ease: 'none' });
      gsap.fromTo(out, { scale: 1 }, { keyframes: { scale: [1, 1.15, 1] }, duration: 0.5, ease: 'power2.out' });
      scramble(txt, { duration: 0.6 });
    };
    box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') wiggle(); });
    box.addEventListener('pointerdown', wiggle);
  }
}

/* ================================================================ 4 · DOVE SIAMO, ORARI, FINALE */
// testo che si mescola prima di comporsi (catalogo 046, letter_shuffle_reveal)
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const DIGITS = '0123456789';
function scramble(el, { duration = 0.9, set = GLYPHS, delay = 0 } = {}) {
  const final = el.dataset.final ?? (el.dataset.final = el.textContent);
  if (!el.hasAttribute('aria-label') && el.tagName !== 'TD' && el.tagName !== 'TH') el.setAttribute('aria-label', final);
  const o = { p: 0 };
  return gsap.to(o, {
    p: 1, duration, delay, ease: 'none',
    onUpdate: () => {
      const n = Math.floor(o.p * final.length);
      el.textContent = [...final].map((ch, i) => (i < n || !/[A-Za-zÀ-ú0-9]/.test(ch) ? ch : set[(Math.random() * set.length) | 0])).join('');
    },
    onComplete: () => { el.textContent = final; },
  });
}

// le sette foto: mazzo che si distribuisce (catalogo 037/043), poi scorrono con lo scroll inclinandosi con la velocità
{
  const gal = $('.gallery');
  const track = $('.gallery__track');
  const tiles = $$('.tile', track);
  const tilt = [-3, 2, -2, 3, -1, 2, -3];
  // col dito (o con movimento ridotto) niente scorrimento pilotato dallo scroll verticale: la galleria si trascina
  const fineGal = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const native = !fineGal || reducedMotion;
  gal.classList.toggle('gallery--native', native);
  if (reducedMotion) {
    gsap.set(tiles, { rotate: (i) => tilt[i] });
  } else {
    gsap.set(tiles, { autoAlpha: 0 });
    ScrollTrigger.create({
      trigger: gal, start: 'top 82%', once: true,
      onEnter: () => {
        const g = gal.getBoundingClientRect();
        const cx = g.left + g.width / 2, cy = g.top + g.height / 2;
        gsap.fromTo(tiles, {
          autoAlpha: 1,
          x: (i, t) => { const r = t.getBoundingClientRect(); return cx - (r.left + r.width / 2); },
          y: (i, t) => { const r = t.getBoundingClientRect(); return cy - (r.top + r.height / 2) + 40; },
          rotate: (i) => (i - 3) * 9, scale: 0.72,
        }, {
          x: 0, y: 0, rotate: (i) => tilt[i], scale: 1, duration: 1.4, ease: 'expo.out', stagger: { each: 0.07, from: 'center' },
        });
      },
    });
    if (!native) {
      const skewTo = gsap.quickTo(track, 'skewX', { duration: 0.5, ease: 'power3' });
      const settle = gsap.delayedCall(0.14, () => skewTo(0)).pause();
      gsap.fromTo(track, { x: () => innerWidth * 0.12 }, {
        x: () => -(track.scrollWidth - innerWidth * 0.88), ease: 'none',
        scrollTrigger: {
          trigger: gal, start: 'top bottom', end: 'bottom top', scrub: 0.8, invalidateOnRefresh: true,
          onUpdate: (self) => { skewTo(gsap.utils.clamp(-9, 9, self.getVelocity() / -280)); settle.restart(true); },
        },
      });
    } else {
      // mentre si trascina, le foto si inclinano un po' con la velocità del dito
      let last = gal.scrollLeft, lastT = performance.now();
      const tiltTo = tiles.map((t) => gsap.quickTo(t, 'rotation', { duration: 0.5, ease: 'power3' }));
      const rest = gsap.delayedCall(0.12, () => tiles.forEach((t, i) => tiltTo[i](tilt[i]))).pause();
      gal.addEventListener('scroll', () => {
        const now = performance.now(), v = (gal.scrollLeft - last) / Math.max(1, now - lastT);
        last = gal.scrollLeft; lastT = now;
        tiles.forEach((t, i) => tiltTo[i](tilt[i] + gsap.utils.clamp(-6, 6, v * 3)));
        rest.restart(true);
      }, { passive: true });
    }
    // dentro ogni foto l'immagine scorre al contrario: profondità (a scroll verticale, o a trascinamento se nativa)
    if (!native) $$('.tile img').forEach((img) => gsap.fromTo(img, { xPercent: -9 }, { xPercent: 9, ease: 'none', scrollTrigger: { trigger: gal, start: 'top bottom', end: 'bottom top', scrub: true } }));
    else {
      const imgs = $$('.tile img');
      const move = () => {
        const mid = innerWidth / 2;
        imgs.forEach((img) => { const r = img.parentElement.getBoundingClientRect(); gsap.set(img, { xPercent: gsap.utils.clamp(-9, 9, ((r.left + r.width / 2 - mid) / innerWidth) * -18) }); });
      };
      gal.addEventListener('scroll', move, { passive: true }); move();
    }
    // inclinazione 3D sotto il mouse (catalogo 039); su touch resta il movimento a scroll
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      tiles.forEach((t) => {
        const rx = gsap.quickTo(t, 'rotationX', { duration: 0.5, ease: 'power3' });
        const ry = gsap.quickTo(t, 'rotationY', { duration: 0.5, ease: 'power3' });
        gsap.set(t, { transformPerspective: 700 });
        t.addEventListener('pointermove', (e) => {
          const r = t.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 22);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 22);
        });
        t.addEventListener('pointerleave', () => { rx(0); ry(0); });
      });
    }
  }
}

// viewer: un tocco (o clic, o Invio) apre la foto dal punto in cui sta, a tutto schermo.
// Si cambia col dito (la foto segue il dito), con le frecce o con la tastiera; trascinandola in basso si chiude.
{
  const dlg = $('.lightbox');
  const frame = $('.lightbox__frame', dlg);
  const img = $('.lightbox__img', dlg);
  const cap = $('.lightbox__cap', dlg);
  const count = $('.lightbox__count', dlg);
  const dotsBox = $('.lightbox__dots', dlg);
  const tiles = $$('.tile');
  const dots = tiles.map(() => dotsBox.appendChild(document.createElement('i')));
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let i = 0, busy = false, kb = null;

  const setContent = (n) => {
    i = (n + tiles.length) % tiles.length;
    const src = $('img', tiles[i]);
    img.src = src.currentSrc || src.src; img.alt = src.alt;
    cap.textContent = src.alt; delete cap.dataset.final; cap.removeAttribute('aria-label');
    count.textContent = `${i + 1} / ${tiles.length}`;
  };
  // il puntino attivo si allunga; le didascalie si ricompongono mescolando le lettere
  const paintDots = (instant) => dots.forEach((d, k) => gsap.to(d, { width: k === i ? 28 : 8, opacity: k === i ? 1 : 0.4, duration: instant ? 0 : 0.5, ease: 'expo.out', overwrite: true }));
  const capIn = () => { if (!reducedMotion) scramble(cap, { duration: 0.7 }); };
  const slowZoom = () => { kb?.kill(); if (!reducedMotion) kb = gsap.to(img, { scale: 1.1, duration: 9, ease: 'sine.out' }); };

  // cambio foto: quella attuale esce ruotando, la nuova entra dal lato opposto, sgranata e in bianco e nero, poi si "sviluppa"
  function go(dir) {
    if (busy) return;
    if (reducedMotion) { setContent(i + dir); paintDots(true); return; }
    busy = true; kb?.kill();
    gsap.timeline({ onComplete: () => { busy = false; gsap.set(frame, { clearProps: 'filter' }); slowZoom(); } })
      .to(frame, { x: -dir * innerWidth * 0.4, rotate: -dir * 12, scale: 0.86, opacity: 0, duration: 0.32, ease: 'power3.in' })
      .add(() => { setContent(i + dir); paintDots(); capIn(); })
      .fromTo(frame, { x: dir * innerWidth * 0.4, rotate: dir * 12, scale: 0.86, opacity: 0 }, { x: 0, rotate: 0, scale: 1, opacity: 1, duration: 0.75, ease: 'expo.out' })
      .fromTo(img, { scale: 1.45, filter: 'grayscale(1) contrast(1.4) blur(6px)' }, { scale: 1, filter: 'grayscale(0) contrast(1) blur(0px)', duration: 1.1, ease: 'expo.out' }, '<')
      .fromTo(count, { yPercent: dir * 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'back.out(2)' }, '<0.1');
  }

  // apertura: la cornice parte dalla miniatura (posizione, misura e inclinazione) e si allarga
  function open(n, from) {
    setContent(n); paintDots(true);
    dlg.showModal(); lenis?.stop(); root.classList.add('lightbox-open');
    if (reducedMotion) return;
    busy = true;
    const t = tiles[n].getBoundingClientRect(), f = frame.getBoundingClientRect();
    gsap.fromTo(dlg, { opacity: 0 }, { opacity: 1, duration: 0.35 });
    gsap.timeline({ onComplete: () => { busy = false; slowZoom(); } })
      .fromTo(frame, {
        x: t.left + t.width / 2 - (f.left + f.width / 2), y: t.top + t.height / 2 - (f.top + f.height / 2),
        scale: t.width / f.width, rotate: gsap.getProperty(tiles[n], 'rotation') || 0,
      }, { x: 0, y: 0, scale: 1, rotate: 0, duration: 0.85, ease: 'expo.out' })
      .fromTo(img, { scale: 1.25 }, { scale: 1, duration: 0.85, ease: 'expo.out' }, 0)
      .add(capIn, 0.35)
      .from('.lightbox__close, .lightbox__nav, .lightbox__count', { y: 24, opacity: 0, scale: 0.8, duration: 0.55, stagger: 0.06, ease: 'back.out(2)' }, 0.3)
      .from(dots, { scaleX: 0, opacity: 0, duration: 0.4, stagger: 0.04, ease: 'power3.out' }, 0.45);
  }

  // chiusura: la cornice torna alla miniatura (se è ancora a schermo), altrimenti si dissolve rimpicciolendo
  function close() {
    if (busy && !reducedMotion) return;
    const done = () => {
      dlg.close(); lenis?.start(); root.classList.remove('lightbox-open');
      gsap.set([dlg, frame, img, '.lightbox__close', '.lightbox__nav', '.lightbox__count', '.lightbox__dots', '.lightbox__cap'], { clearProps: 'all' });
      gsap.set(frame, { transformPerspective: 1100 }); busy = false;
      tiles[i].focus({ preventScroll: true });
    };
    if (reducedMotion) return done();
    busy = true; kb?.kill();
    const t = tiles[i].getBoundingClientRect(), f = frame.getBoundingClientRect();
    const seen = t.bottom > 0 && t.top < innerHeight && t.right > 0 && t.left < innerWidth;
    gsap.to('.lightbox__close, .lightbox__nav, .lightbox__count, .lightbox__dots, .lightbox__cap', { opacity: 0, duration: 0.2 });
    if (seen) {
      gsap.timeline({ onComplete: done })
        .to(frame, { x: `+=${t.left + t.width / 2 - (f.left + f.width / 2)}`, y: `+=${t.top + t.height / 2 - (f.top + f.height / 2)}`, scale: gsap.getProperty(frame, 'scale') * (t.width / f.width), rotate: gsap.getProperty(tiles[i], 'rotation') || 0, rotationX: 0, rotationY: 0, duration: 0.6, ease: 'expo.inOut' }, 0)
        .to(dlg, { opacity: 0, duration: 0.35, ease: 'power2.in' }, 0.25);
    } else {
      gsap.timeline({ onComplete: done })
        .to(frame, { scale: 0.7, opacity: 0, duration: 0.35, ease: 'power3.in' }, 0)
        .to(dlg, { opacity: 0, duration: 0.3 }, 0.1);
    }
  }

  tiles.forEach((t, n) => {
    t.tabIndex = 0; t.setAttribute('role', 'button'); t.setAttribute('aria-label', `Ingrandisci: ${$('img', t).alt}`);
    // un trascinamento della galleria non deve aprire la foto: conta solo un tocco quasi fermo
    let down = null;
    t.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    t.addEventListener('click', (e) => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) return; open(n, t); });
    t.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(n, t); } });
  });
  $('.lightbox__close', dlg).addEventListener('click', close);
  $('.lightbox__nav--prev', dlg).addEventListener('click', () => go(-1));
  $('.lightbox__nav--next', dlg).addEventListener('click', () => go(1));
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });

  // mouse: la cornice si inclina in 3D verso il puntatore e il riflesso la segue
  gsap.set(frame, { transformPerspective: 1100 });
  const rx = gsap.quickTo(frame, 'rotationX', { duration: 0.6, ease: 'power3' });
  const ry = gsap.quickTo(frame, 'rotationY', { duration: 0.6, ease: 'power3' });
  const tiltReset = () => { rx(0); ry(0); };

  // dito o mouse trascinato: la foto segue il gesto. Di lato cambia foto, in basso chiude, un tocco fuori la chiude.
  let drag = null;
  dlg.addEventListener('pointerdown', (e) => {
    if (busy || e.target.closest('button')) { drag = null; return; }
    drag = { x: e.clientX, y: e.clientY, axis: null };
    tiltReset();
  });
  dlg.addEventListener('pointermove', (e) => {
    if (!drag) {
      if (fine && !reducedMotion && e.pointerType === 'mouse' && !busy) {
        const r = frame.getBoundingClientRect();
        const nx = (e.clientX - (r.left + r.width / 2)) / innerWidth, ny = (e.clientY - (r.top + r.height / 2)) / innerHeight;
        ry(gsap.utils.clamp(-14, 14, nx * 30)); rx(gsap.utils.clamp(-10, 10, -ny * 22));
        frame.style.setProperty('--sx', `${gsap.utils.clamp(0, 100, ((e.clientX - r.left) / r.width) * 100)}%`);
        frame.style.setProperty('--sy', `${gsap.utils.clamp(0, 100, ((e.clientY - r.top) / r.height) * 100)}%`);
      }
      return;
    }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.axis && Math.hypot(dx, dy) > 8) { drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; kb?.kill(); }
    if (drag.axis === 'x') gsap.set(frame, { x: dx, rotate: dx * 0.05, scale: 1 - Math.min(Math.abs(dx) / 1400, 0.1) });
    else if (drag.axis === 'y') {
      const y = dy > 0 ? dy : dy * 0.25;
      gsap.set(frame, { y, scale: 1 - Math.min(Math.abs(y) / 900, 0.25) });
      gsap.set(dlg, { opacity: 1 - Math.min(Math.abs(y) / 520, 0.7) });
    }
  });
  const spring = () => {
    gsap.to(frame, { x: 0, y: 0, rotate: 0, scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' });
    gsap.to(dlg, { opacity: 1, duration: 0.3 });
    slowZoom();
  };
  dlg.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const d = drag; drag = null;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (d.axis === 'x') { if (Math.abs(dx) > 70) go(dx < 0 ? 1 : -1); else spring(); }
    else if (d.axis === 'y') { if (dy > 110) close(); else spring(); }
    else {
      // tocco senza movimento: fuori dalla foto chiude
      const r = frame.getBoundingClientRect();
      const inside = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      if (!inside) close();
    }
  });
  dlg.addEventListener('pointercancel', () => { if (drag) { drag = null; spring(); } });
  dlg.addEventListener('pointerleave', tiltReset);
}

// dove siamo: lettere dell'indirizzo che cadono in ordine casuale (catalogo 027), telefono che si compone
{
  const link = $('.ordina__addr a');
  link.setAttribute('aria-label', 'Via Francesco Cilea, 119: apri in Google Maps');
  const chars = $$('.addr__l', link).flatMap((l) => splitText(l, 'chars'));
  const tel = $('.ordina__tel');
  tel.setAttribute('aria-label', 'Chiama 081 1827 1898');
  if (!reducedMotion) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.ordina__grid', start: 'top 78%' } });
    tl.add(scramble($('.ordina [data-scramble]'), { duration: 0.8 }), 0)
      .from(chars, { yPercent: -130, rotate: () => gsap.utils.random(-25, 25), opacity: 0, duration: 1, ease: 'bounce.out', stagger: { each: 0.035, from: 'random' } }, 0.1)
      .from('.addr__arrow', { scale: 0, rotate: -90, duration: 0.6, ease: 'back.out(3)' }, 0.9)
      .from('.ordina__cap', { y: 20, opacity: 0, duration: 0.6, ease: 'power3.out' }, 1)
      .add(scramble(tel, { duration: 1, set: DIGITS }), 1.05)
      .fromTo(tel, { '--u': 0 }, { '--u': 1, duration: 0.8, ease: 'expo.inOut' }, 1.2)
      .from('.ordina__ctas .btn', { y: 40, scale: 0.7, opacity: 0, duration: 0.7, ease: 'back.out(2)', stagger: 0.08 }, 1.3);
  }
}

// orari: la tabella si costruisce riga per riga; la riga di oggi si accende per ultima
{
  const rows = $$('.orari tbody tr');
  const day = (new Date().getDay() + 6) % 7; // lunedì = 0
  rows[day]?.classList.add('is-today');
  if (!reducedMotion) {
    const cells = rows.map((r) => [...r.children]);
    gsap.set(rows, { '--l': '0%' });
    gsap.set(cells.flat(), { opacity: 0 });
    if (rows[day]) gsap.set(rows[day], { '--hl': '0%' });
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.orari', start: 'top 78%' } });
    tl.add(scramble($('.orari [data-scramble]'), { duration: 0.8 }), 0)
      .to(rows, { '--l': '100%', duration: 0.7, ease: 'power2.inOut', stagger: 0.07 }, 0.1);
    cells.forEach((cs, i) => cs.forEach((c, k) => {
      tl.set(c, { opacity: 1 }, 0.35 + i * 0.07 + k * 0.08);
      tl.add(scramble(c, { duration: 0.55, set: k ? DIGITS : GLYPHS }), 0.35 + i * 0.07 + k * 0.08);
    }));
    if (rows[day]) tl.to(rows[day], { '--hl': '100%', duration: 0.7, ease: 'expo.inOut' }, '>-0.1');
  }
}

// finale: il logo si condensa da liquido; al passaggio del mouse (o al tocco) si trasforma nell'oca
{
  const mark = $('.finale__mark');
  const morph = $('.finale__morph');
  const logo = $('.finale__logo');
  const oca = $('.finale__oca');
  const disp = $('#liquid feDisplacementMap');
  const turb = $('#liquid feTurbulence');
  const liquid = { s: 0, f: 0 };
  const applyL = () => {
    disp.setAttribute('scale', liquid.s.toFixed(1));
    turb.setAttribute('baseFrequency', `${(0.012 + liquid.f * 0.012).toFixed(4)} ${(0.03 + liquid.f * 0.03).toFixed(4)}`);
  };
  const line = $('.finale__line');
  const lineChars = splitText(line, 'chars');

  if (!reducedMotion) {
    gsap.timeline({ scrollTrigger: { trigger: '.finale', start: 'top 65%' } })
      .fromTo(liquid, { s: 220, f: 1 }, { s: 0, f: 0, duration: 2, ease: 'expo.out', onUpdate: applyL }, 0)
      .fromTo(logo, { opacity: 0, scale: 1.3 }, { opacity: 1, scale: 1, duration: 1.5, ease: 'expo.out' }, 0)
      .from(lineChars, { yPercent: 110, opacity: 0, duration: 0.8, ease: 'back.out(2)', stagger: 0.03 }, 0.6)
      .from('.finale__ctas .btn', { y: 30, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.1 }, 1);

    const tl = gsap.timeline({ paused: true })
      .to(liquid, { s: 110, f: 0.7, duration: 0.35, ease: 'power2.in', onUpdate: applyL }, 0)
      .fromTo(logo, { opacity: 1, scale: 1 }, { opacity: 0, scale: 0.65, duration: 0.35, ease: 'power2.in' }, 0.08)
      .fromTo(oca, { opacity: 0, scale: 0.35, rotate: -40 }, { opacity: 1, scale: 1, rotate: 0, duration: 0.7, ease: 'back.out(1.8)' }, 0.3)
      .to(liquid, { s: 0, f: 0, duration: 0.7, ease: 'expo.out', onUpdate: applyL }, 0.36);
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const toggle = () => (tl.progress() > 0.5 && !tl.reversed() ? tl.reverse() : tl.play());
    if (fine) {
      mark.addEventListener('pointerenter', () => tl.play());
      mark.addEventListener('pointerleave', () => tl.reverse());
      const rx = gsap.quickTo(morph, 'rotationX', { duration: 0.6, ease: 'power3' });
      const ry = gsap.quickTo(morph, 'rotationY', { duration: 0.6, ease: 'power3' });
      mark.addEventListener('pointermove', (e) => {
        const r = mark.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 24);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 24);
      });
      mark.addEventListener('pointerleave', () => { rx(0); ry(0); });
    } else {
      // touch: si trasforma da solo ogni tanto mentre è a schermo, e al tocco
      const loop = gsap.delayedCall(3.2, function again() { toggle(); loop.restart(true); }).pause();
      ScrollTrigger.create({ trigger: '.finale', start: 'top 60%', end: 'bottom top', onToggle: (s) => (s.isActive ? loop.restart(true) : loop.pause()) });
      mark.addEventListener('click', () => { toggle(); loop.restart(true); });
    }
    mark.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    // lettere che saltano al passaggio (catalogo 041)
    line.addEventListener('pointerenter', () => gsap.fromTo(lineChars, { yPercent: 0 }, { yPercent: -28, duration: 0.18, ease: 'power2.out', yoyo: true, repeat: 1, stagger: 0.025, overwrite: true }));
  }
}

/* ================================================================ LINK
   Testo che rotola su link e pulsanti; nella barra un punto giallo segue la voce sotto il mouse. */
if (!reducedMotion) {
  $$('.nav__links a, .btn, .concept-note a, .sound__txt').forEach((el) => {
    const t = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    if (!t) return;
    const txt = t.textContent.trim();
    const roll = document.createElement('span');
    roll.className = 'roll';
    roll.innerHTML = `<span data-t="${txt}">${txt}</span>`;
    // gli spazi attorno al testo restano fuori, così la distanza dalla freccia non cambia
    const lead = /^\s/.test(t.textContent) ? ' ' : '', tail = /\s$/.test(t.textContent) ? ' ' : '';
    t.replaceWith(...[lead, roll, tail].filter(Boolean));
  });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const links = $('.nav__links');
    const ind = document.createElement('i');
    ind.className = 'nav__ind'; ind.setAttribute('aria-hidden', 'true');
    links.append(ind);
    const xTo = gsap.quickTo(ind, 'x', { duration: 0.45, ease: 'power3' });
    $$('a', links).forEach((a) => a.addEventListener('pointerenter', () => {
      const x = a.offsetLeft + a.offsetWidth / 2;
      if (gsap.getProperty(ind, 'opacity') < 0.1) gsap.set(ind, { x });
      xTo(x);
      gsap.to(ind, { opacity: 1, scale: 1, duration: 0.3, overwrite: 'auto' });
    }));
    links.addEventListener('pointerleave', () => gsap.to(ind, { opacity: 0, scale: 0.3, duration: 0.3, overwrite: 'auto' }));
  }
  // touch: l'effetto del passaggio del mouse parte al tocco e si richiude da solo
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    const el = e.target.closest('a, button');
    if (!el) return;
    el.classList.add('is-tap');
    clearTimeout(el._tap);
    el._tap = setTimeout(() => el.classList.remove('is-tap'), 750);
  }, { passive: true });
}

/* ================================================================ MUSICA */
const music = createMusic();
const soundBtn = $('.sound');
function setSound(on) {
  if (on) music.start(); else music.stop();
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.setAttribute('aria-label', on ? 'Disattiva la musica' : 'Attiva la musica');
}
soundBtn.addEventListener('click', () => setSound(!music.playing));
document.addEventListener('oca:scaduta', () => setSound(false));

/* ================================================================ BOOT
   Avanzamento reale: font (15%) + primi fotogrammi dell'esplosione (85%).
   Il contatore non salta mai in avanti: insegue il valore vero con un minimo di durata.
   Se la demo è già scaduta il loader non serve: resta solo la schermata di scadenza. */
if (root.classList.contains('is-expired')) {
  $('.ld')?.remove();
  root.classList.add('is-ready');
} else {
  const loader = $('.ld');
  const num = $('.ld__num', loader);
  const stepEl = $('.ld__step', loader);
  const enter = $('.ld__enter', loader);
  const NEED = Math.min(intro.list.length, isMobile ? 14 : 24);
  const STEPS = ['Accendiamo la piastra', 'Tostiamo il bun al carbone', 'Scottiamo la Podolica', 'Fondiamo la provola', 'Pronto'];
  let fontsOk = false, forced = false;
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { fontsOk = true; });
  setTimeout(() => { forced = true; }, 9000); // rete lenta: si entra comunque
  const real = () => (forced ? 1 : (fontsOk ? 0.15 : 0) + 0.85 * Math.min(1, intro.frames.slice(0, NEED).filter(Boolean).length / NEED));
  const shown = { v: 0 };
  const t0 = performance.now();
  let lastStep = -1;
  const paint = () => {
    num.textContent = Math.round(shown.v * 100);
    loader.style.setProperty('--p', shown.v.toFixed(4));
    const k = Math.min(STEPS.length - 2, Math.floor(shown.v * (STEPS.length - 1)));
    if (k !== lastStep && shown.v < 1) { lastStep = k; stepEl.textContent = STEPS[k]; }
  };
  // ingresso del loader
  if (!reducedMotion) {
    gsap.from('.ld__oca', { scale: 0.6, rotate: -30, opacity: 0, duration: 1, ease: 'expo.out' });
    gsap.from('.ld__top span', { y: -20, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1 });
    gsap.from('.ld__count', { yPercent: 40, opacity: 0, duration: 1, ease: 'expo.out', delay: 0.1 });
    gsap.to('.ld__oca', { rotate: 6, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }
  const follow = () => {
    // non prima di 1,6 s per arrivare a 100, e al massimo un piccolo passo per fotogramma
    const cap = Math.min(1, (performance.now() - t0) / 1600);
    const target = Math.min(real(), cap);
    const d = target - shown.v;
    if (d > 0) shown.v = Math.min(target, shown.v + Math.min(0.012, d * 0.1 + 0.002));
    if (target >= 1 && shown.v > 0.996) shown.v = 1;
    paint();
    if (shown.v < 1) requestAnimationFrame(follow); else ready();
  };
  requestAnimationFrame(follow);

  function ready() {
    stepEl.textContent = STEPS[STEPS.length - 1];
    root.classList.add('is-ready');
    ScrollTrigger.refresh();
    enter.hidden = false;
    if (!reducedMotion) {
      gsap.timeline()
        .to(stepEl, { opacity: 0, y: -10, duration: 0.3 })
        // il 100 scende e lascia il posto alla scelta
        .to('.ld__count', { yPercent: 110, duration: 0.6, ease: 'power3.in' }, 0)
        .from('.ld__title', { yPercent: 60, opacity: 0, duration: 0.7, ease: 'expo.out' }, 0.15)
        .from('.ld__go', { y: 24, scale: 0.8, opacity: 0, duration: 0.6, ease: 'back.out(2)', stagger: 0.08 }, 0.25)
        .fromTo('.ld__arc', { strokeWidth: 5 }, { strokeWidth: 9, duration: 0.25, yoyo: true, repeat: 1, ease: 'power2.out' }, 0);
    } else { stepEl.hidden = true; $('.ld__count', loader).hidden = true; }
    $('.ld__go', enter).focus({ preventScroll: true });
    // nessuna scelta entro 8 secondi: si entra senza musica (resta il pulsante nella barra)
    const auto = setTimeout(() => go(false), 8000);
    $$('.ld__go', enter).forEach((b) => b.addEventListener('click', () => { clearTimeout(auto); go(b.dataset.sound === 'on'); }, { once: true }));
  }

  let gone = false;
  function go(withSound) {
    if (gone) return; gone = true;
    if (withSound) setSound(true);
    // il gate nero è già sotto al loader: il contenuto esce e parte l'arrivo
    if (!reducedMotion) root.classList.add('has-gate');
    const out = () => { loader.remove(); intro.arrive(); document.dispatchEvent(new Event('oca:entrata')); };
    if (reducedMotion) { gsap.to(loader, { autoAlpha: 0, duration: 0.3, onComplete: out }); return; }
    gsap.timeline({ onComplete: out })
      .to('.ld__enter, .ld__top', { y: 30, opacity: 0, duration: 0.35, ease: 'power2.in' }, 0)
      .to('.ld__ring', { scale: 3.2, opacity: 0, duration: 0.7, ease: 'expo.in' }, 0)
      .to('.ld__oca', { scale: 0.2, rotate: 90, opacity: 0, duration: 0.5, ease: 'back.in(2)' }, 0.1)
      .to(loader, { autoAlpha: 0, duration: 0.2 }, 0.6);
  }
}
