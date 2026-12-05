// Oca Nera Burger Station — "Due protagonisti"
// 1. Oca Nera: arrivo con gate a iride, atterraggio con onda d'urto e piume nere in WebGL,
//    poi esplosione a strati (fotogrammi del sito Locanera) guidata dallo scroll.
// 2. Desmond: burger in WebGL con shader proprio, affettato strato per strato dallo scroll
//    e deformato da mouse (o dito) con onda liquida, separazione RGB e luce di taglio.
// Gli altri undici burger restano in una lista pulita.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll,
  createStage, splitText, customCursor, noWebGLFallback,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const range = (p, a, b) => clamp01((p - a) / (b - a));
const easeIO = (v) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
const root = document.documentElement;
const GL = webglAvailable();
const YELLOW = new THREE.Color('#fbbc21');

/* ================================================================ DATI MENU
   Dal sito ufficiale ocaneraburgerstation.com (dicembre 2026): nomi, prezzi, ingredienti, categorie. */
const MENU = [
  { id: 'oca-nera', name: 'Oca Nera', price: 12, cat: ['burger'], star: '#intro', ingr: 'Bun al carbone vegetale, hamburger di Podolica, parmigiana di melanzane, pesto di basilico, noci, provola' },
  { id: 'desmond', name: 'Desmond', price: 12, cat: ['burger'], star: '#desmond', ingr: 'Hamburger di Podolica, provola, bacon croccante, crema di melanzane, maionese al basilico' },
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

/* Tagli del Desmond (y della texture dal basso) e nome dello strato, dal basso verso l'alto. */
const DES_CUTS = [0, 0.15, 0.27, 0.355, 0.5, 0.565, 1];
const DES_BANDS = [null, 'Crema di melanzane', 'Hamburger di Podolica', 'Provola e bacon croccante', 'Maionese al basilico', null];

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

// puntatore anche sul touch: il dito che scorre muove l'onda del Desmond
const touch = { x: 0, y: 0, active: 0 };
window.addEventListener('touchmove', (e) => {
  const t = e.touches[0]; if (!t) return;
  touch.x = (t.clientX / innerWidth) * 2 - 1;
  touch.y = -(t.clientY / innerHeight) * 2 + 1;
  touch.active = 1;
}, { passive: true });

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
function seedTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(28, 26, 2, 32, 32, 22);
  gr.addColorStop(0, '#fff8e6'); gr.addColorStop(0.7, '#e8cf9a'); gr.addColorStop(1, 'rgba(200,160,90,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(32, 32, 12, 22, 0, 0, Math.PI * 2); g.fill();
  return new THREE.CanvasTexture(c);
}
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(251,188,33,1)'); gr.addColorStop(0.45, 'rgba(251,188,33,.35)'); gr.addColorStop(1, 'rgba(251,188,33,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/* ---------------------------------------------------------------- particelle con rotazione propria
   Piume (Oca Nera) e semi di sesamo (Desmond): esplodono dal centro, cadono lente, ruotano,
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
    gsap.set('.intro__word', { opacity: 1 - heroOut * 0.92, scale: ui.word + heroOut * 0.18 });
    gsap.set(['.intro__copy', '.intro__hint'], { opacity: ui.copy * (1 - heroOut), y: heroOut * 40 + (1 - ui.copy) * 30, visibility: ui.copy > 0.01 ? 'visible' : 'hidden' });
    const wide = innerWidth > 760;
    const titleIn = range(p, 0.18, 0.28) * (1 - (wide ? range(p, 0.5, 0.58) : range(p, 0.34, 0.42)));
    gsap.set('.intro__title', { opacity: titleIn, y: (1 - range(p, 0.18, 0.28)) * 24 });
    placeLabels(range(p, 0.6, 0.76));
    const outro = range(p, 0.78, 0.86);
    gsap.set('.intro__outro', { opacity: outro * (1 - range(p, 0.92, 0.95)), y: (1 - outro) * 20 });
    // chiusura: il nero dell'oca si apre dal centro del panino e porta alla storia
    const wipe = range(p, 0.9, 1);
    $('.intro__wipe').style.clipPath = `circle(${(wipe * wipe * 150).toFixed(2)}% at 50% 55%)`;

    tilt.x += (tilt.tx - tilt.x) * 0.06; tilt.y += (tilt.ty - tilt.y) * 0.06;
    burger.style.transform = burgerBase + ` perspective(1400px) rotateY(${tilt.x * 7}deg) rotateX(${-tilt.y * 5}deg) translate3d(${tilt.x * 16}px, ${tilt.y * 10}px, 0)`;

    if (feathers) {
      const u = feathers.material.uniforms;
      u.uTime.value = t;
      u.uSwirl.value = easeIO(range(p, 0.1, 0.7)) * 1.2;
      const ptr = stage.pointer;
      u.uPointer.value.set(ptr.sx * visibleW() / 2, ptr.sy * visibleH() / 2);
      feathers.visible = p < 0.99;
    }
  }
  let burgerBase = '';
  const ui = { copy: 1, word: 1 };

  // ---- arrivo: gate a iride, caduta, impatto
  function arrive() {
    if (reducedMotion) {
      if (feathers) { feathers.material.uniforms.uBurst.value = 1; feathers.material.uniforms.uOpacity.value = 0.9; }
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
    gsap.fromTo(u.uOpacity, { value: 0 }, { value: 0.92, duration: 0.25 });
    ring.material.opacity = 0.55;
    gsap.fromTo(ring.scale, { x: 0.2, y: 0.2 }, { x: 9, y: 9, duration: 1.3, ease: 'expo.out' });
    gsap.to(ring.material, { opacity: 0, duration: 1.1, ease: 'power2.in' });
  }

  return { update, arrive, first, st, setGroup: (v) => { if (feathers) { feathers.visible = v; ring.visible = v; } } };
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
  // foto su tre profondità (scroll + puntatore)
  $$('.storia__ph').forEach((el) => {
    const d = parseFloat(el.dataset.depth);
    gsap.fromTo(el, { y: 160 * d }, { y: -220 * d, ease: 'none', scrollTrigger: { trigger: '.storia__pin', start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  // marquee guidato dallo scroll
  gsap.to('.marquee__track', { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '.storia', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  gsap.from('.tappe li', { y: 60, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.tappe', start: 'top 85%' } });
  // fondo della pagina: nero da qui in poi (sotto la scena del Desmond)
  ScrollTrigger.create({ trigger: '#storia', start: 'top 60%', end: 'max', toggleClass: { targets: document.body, className: 'is-dark' } });
}

/* ================================================================ 3 · DESMOND */
const desmond = (() => {
  if (!stage) return null;
  const group = new THREE.Group();
  stage.scene.add(group);
  const PW = 1.5, PH = 2.1; // piano più grande dell'immagine: spazio per gli strati che si allontanano
  const ASPECT = 975 / 861;

  const tex = new THREE.TextureLoader().load('media/burger/desmond.webp', () => { ready = true; });
  tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
  let ready = false;

  const uniforms = {
    uTex: { value: tex }, uTime: { value: 0 }, uSplit: { value: 0 }, uIn: { value: 0 }, uFlash: { value: 0 },
    uMouse: { value: new THREE.Vector2(-5, -5) }, uVel: { value: new THREE.Vector2() }, uHover: { value: 0 },
    uLight: { value: new THREE.Vector2(0.6, 0.8) }, uCuts: { value: DES_CUTS }, uGap: { value: 0.11 },
    uPlane: { value: new THREE.Vector2(PW, PH) }, uYellow: { value: YELLOW },
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uTex; uniform float uTime, uSplit, uIn, uFlash, uHover, uGap;
      uniform vec2 uMouse, uVel, uLight, uPlane; uniform float uCuts[7]; uniform vec3 uYellow;
      varying vec2 vUv;
      void main() {
        vec2 p = vec2((vUv.x - 0.5) * uPlane.x + 0.5, (vUv.y - 0.5) * uPlane.y + 0.5);
        // in quale strato cade il frammento, con gli strati allontanati da uSplit
        float band = -1.0; vec2 uv = vec2(0.0); float lo = 0.0; float hi = 1.0;
        for (int i = 0; i < 6; i++) {
          float fi = float(i);
          float off = (fi - 2.5) * uGap * uSplit;
          float ox = sin(fi * 2.3 + 0.7) * 0.06 * uSplit;
          float y = p.y - off;
          if (y >= uCuts[i] && y < uCuts[i + 1]) { band = fi; uv = vec2(p.x - ox, y); lo = uCuts[i]; hi = uCuts[i + 1]; }
        }
        if (band < 0.0) discard;
        // ingresso: il burger si rivela dal basso con un bordo dentellato
        float edge = uIn * 1.25 - 0.12 + sin(uv.x * 38.0 + uTime * 3.0) * 0.015;
        if (uv.y > edge) discard;
        // onda liquida attorno al puntatore + spinta della velocità
        vec2 d = uv - uMouse;
        float dist = length(d * vec2(1.0, 0.88));
        float fall = exp(-dist * dist * 16.0) * uHover;
        uv += normalize(d + 1e-5) * sin(dist * 46.0 - uTime * 8.0) * 0.014 * fall;
        uv -= uVel * 0.08 * fall;
        // ogni strato, quando si stacca, ondeggia appena (sospeso)
        uv.x += sin(uTime * 1.6 + band * 1.3) * 0.006 * uSplit;
        if (uv.x < 0.0 || uv.x > 1.0) discard;
        // separazione RGB legata al movimento
        vec2 sh = uVel * 0.03 * fall + vec2(0.004, 0.0) * uFlash;
        vec4 c = texture2D(uTex, uv);
        c.r = texture2D(uTex, uv + sh).r;
        c.b = texture2D(uTex, uv - sh).b;
        // luce di contorno gialla dal lato del puntatore
        float e = 0.008;
        vec2 g = vec2(texture2D(uTex, uv + vec2(e, 0.0)).a - texture2D(uTex, uv - vec2(e, 0.0)).a,
                      texture2D(uTex, uv + vec2(0.0, e)).a - texture2D(uTex, uv - vec2(0.0, e)).a);
        float rim = clamp(dot(-g, normalize(uLight)) * 1.3, 0.0, 1.0);
        c.rgb += uYellow * rim * 0.85;
        // facce del taglio: una lama di luce sui bordi degli strati staccati
        float cut = min(uv.y - lo, hi - uv.y);
        float blade = (1.0 - smoothstep(0.0, 0.01, cut)) * uSplit * step(0.001, lo + (1.0 - hi));
        c.rgb = mix(c.rgb, uYellow * 1.15, blade * 0.75 * c.a);
        c.rgb += uFlash * 0.55;
        gl_FragColor = vec4(c.rgb, c.a * smoothstep(0.0, 0.15, uIn));
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  group.add(mesh);

  // alone giallo dietro al burger che segue il puntatore
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  glow.position.z = -1.5; group.add(glow);

  // semi di sesamo che volano attorno
  const seeds = flurry({ count: isMobile ? 60 : 150, tex: seedTexture(), color: '#f2dfb4', size: isMobile ? 0.7 : 0.85, spread: [12, 8, 4], fall: 0.1, origin: [0, 0, 0] });
  group.add(seeds);

  // etichette degli strati
  const box = $('.desmond__labels');
  const labs = DES_BANDS.map((t, i) => {
    if (!t) return null;
    const el = document.createElement('div');
    el.className = 'lab';
    el.innerHTML = `<span class="lab__rule"></span><span><span class="lab__n">0${DES_BANDS.slice(0, i + 1).filter(Boolean).length}</span><span class="lab__t">${t}</span></span>`;
    box.appendChild(el);
    return { el, i };
  }).filter(Boolean);

  let W = 1, H = 1, baseX = 0, baseY = 0;
  function layout() {
    const vh = visibleH(), vw = visibleW();
    const mobile = innerWidth < 760;
    H = Math.min(vh * (mobile ? 0.3 : 0.44), (vw * (mobile ? 0.56 : 0.46)) / ASPECT);
    W = H * ASPECT;
    baseX = mobile ? -vw * 0.19 : 0;
    baseY = mobile ? -vh * 0.04 : -vh * 0.06;
    mesh.scale.set(W * PW, H * PH, 1);
    glow.scale.set(W * 2.6, W * 2.6, 1);
  }
  layout();
  stage.onResize(layout);

  const state = { p: 0 };
  const st = ScrollTrigger.create({ trigger: '#desmond', start: 'top top', end: 'bottom bottom', onUpdate: (s) => { state.p = s.progress; } });
  const enter = ScrollTrigger.create({ trigger: '#desmond', start: 'top 70%', end: 'bottom top' });

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const mouseUv = new THREE.Vector2(-5, -5), lastUv = new THREE.Vector2(-5, -5), vel = new THREE.Vector2();
  let slammed = false, autoT = 0;
  const v3 = new THREE.Vector3();

  function update(t, dt) {
    const p = state.p;
    // ingresso dal basso mentre la sezione arriva, poi strati che si staccano
    const inP = enter.isActive ? clamp01((enter.progress) * 6) : (enter.progress >= 1 ? 1 : 0);
    uniforms.uIn.value = Math.max(inP, range(p, 0, 0.12));
    const split = easeIO(range(p, 0.16, 0.5)) * (1 - easeIO(range(p, 0.74, 0.86)));
    uniforms.uSplit.value = split;
    uniforms.uTime.value = t;
    // ricomposizione: colpo secco con lampo giallo
    if (p > 0.86 && !slammed) {
      slammed = true;
      gsap.fromTo(uniforms.uFlash, { value: 1 }, { value: 0, duration: 0.7, ease: 'power2.out' });
      gsap.fromTo('.desmond__flash', { opacity: 0.55 }, { opacity: 0, duration: 0.6, ease: 'power2.out' });
      gsap.fromTo(group.scale, { x: 1.12, y: 0.9 }, { x: 1, y: 1, duration: 0.9, ease: 'elastic.out(1, 0.35)' });
      gsap.fromTo(seeds.material.uniforms.uBurst, { value: 0.2 }, { value: 1, duration: 1.6, ease: 'expo.out' });
    }
    if (p < 0.8) slammed = false;

    // movimento della camera: leggero dolly e orbita col puntatore
    const ptr = stage.pointer;
    group.position.x = baseX + ptr.sx * 0.12;
    group.position.y = baseY + Math.sin(t * 0.8) * 0.04 + ptr.sy * 0.08;
    mesh.rotation.z = Math.sin(t * 0.5) * 0.015 + ptr.sx * -0.03;
    group.rotation.y = ptr.sx * 0.12;
    group.rotation.x = -ptr.sy * 0.08;

    // puntatore → coordinate della texture (mouse, oppure dito che scorre)
    const usingTouch = touch.active > 0.01;
    ndc.set(usingTouch ? touch.x : ptr.x, usingTouch ? touch.y : ptr.y);
    ray.setFromCamera(ndc, stage.camera);
    const hit = ray.intersectObject(mesh)[0];
    let hover = 0;
    if (hit && hit.uv) {
      mouseUv.set((hit.uv.x - 0.5) * PW + 0.5, (hit.uv.y - 0.5) * PH + 0.5);
      hover = 1;
    } else if (matchMedia('(hover: none)').matches) {
      // senza puntatore: un'onda gira da sola attorno al burger
      autoT += dt;
      mouseUv.set(0.5 + Math.cos(autoT * 0.9) * 0.32, 0.45 + Math.sin(autoT * 1.3) * 0.25);
      hover = 0.6;
    }
    vel.subVectors(mouseUv, lastUv).clampLength(0, 0.08);
    lastUv.copy(mouseUv);
    uniforms.uVel.value.lerp(vel.multiplyScalar(1 / Math.max(dt, 0.008) * 0.016), 0.2);
    uniforms.uMouse.value.copy(mouseUv);
    uniforms.uHover.value += (hover - uniforms.uHover.value) * 0.08;
    uniforms.uLight.value.set(ptr.sx + 0.3, ptr.sy + 0.7);
    touch.active *= 0.96;

    glow.position.x = ptr.sx * 0.9;
    glow.position.y = ptr.sy * 0.6;
    glow.material.opacity = uniforms.uIn.value * (0.55 + 0.25 * Math.sin(t * 1.4));

    const su = seeds.material.uniforms;
    su.uTime.value = t;
    su.uOpacity.value = uniforms.uIn.value * 0.9;
    su.uSwirl.value = split * 0.6;
    if (su.uBurst.value === 0 && uniforms.uIn.value > 0.5) gsap.to(su.uBurst, { value: 1, duration: 2.2, ease: 'expo.out' });
    su.uPointer.value.set(ptr.sx * visibleW() / 2 - group.position.x, ptr.sy * visibleH() / 2 - group.position.y);

    // etichette agganciate al centro di ogni strato, a destra del burger
    const labOn = range(p, 0.3, 0.42) * (1 - range(p, 0.72, 0.8));
    group.updateMatrixWorld();
    labs.forEach(({ el, i }, k) => {
      const mid = (DES_CUTS[i] + DES_CUTS[i + 1]) / 2 + (i - 2.5) * uniforms.uGap.value * split;
      const ox = Math.sin(i * 2.3 + 0.7) * 0.06 * split;
      v3.set((0.5 + ox + 0.02) / PW, (mid - 0.5) / PH, 0);
      mesh.localToWorld(v3);
      v3.project(stage.camera);
      const x = (v3.x * 0.5 + 0.5) * innerWidth, y = (-v3.y * 0.5 + 0.5) * innerHeight;
      const local = clamp01((labOn - k * 0.08) / 0.6);
      el.style.left = `${x + 6}px`; el.style.top = `${y}px`;
      el.style.maxWidth = `${innerWidth - x - 14}px`;
      el.style.opacity = local;
      el.style.transform = `translateY(-50%) translateX(${(1 - local) * 24}px)`;
    });

    const outro = range(p, 0.88, 0.96);
    gsap.set('.desmond__outro', { opacity: outro, y: (1 - outro) * 24, pointerEvents: outro > 0.5 ? 'auto' : 'none' });
    gsap.set('.desmond__hint', { opacity: uniforms.uIn.value * (1 - range(p, 0.82, 0.88)) });
    gsap.set('.desmond__title', { x: innerWidth > 760 ? -p * 60 : 0 });
  }

  return { update, group, ready: () => ready, st, enter };
})();

/* ================================================================ RENDER LOOP: scena attiva */
if (stage) {
  const canvas = $('#gl');
  stage.onFrame((t, dt) => {
    const y = scrollY;
    const introEnd = intro.st.end;
    const inIntro = y < introEnd - innerHeight * 0.2;
    const inDes = desmond && desmond.enter.isActive;
    intro.setGroup(inIntro);
    if (desmond) desmond.group.visible = !!inDes;
    stage.setActive(inIntro || inDes);
    canvas.style.visibility = inIntro || inDes ? 'visible' : 'hidden';
    if (inIntro) intro.update(t);
    if (inDes) desmond.update(t, dt);
  });
} else {
  gsap.ticker.add(() => intro.update(performance.now() / 1000));
}

/* ================================================================ 4 · MENU */
{
  const grid = $('.menu__grid');
  grid.innerHTML = MENU.map((b) => `
    <li class="card" data-cat="${b.cat.join(' ')}">
      <figure class="card__img"><img src="media/burger/${b.id}.webp" alt="Il burger ${b.name}" loading="lazy" decoding="async"></figure>
      <div class="card__row"><h3 class="card__name">${b.name}</h3><span class="card__price">${b.price}€</span></div>
      <p class="card__ingr">${b.ingr}</p>
      ${b.tag || b.star ? `<div class="card__tags">${b.star ? '<span class="tag tag--star">Protagonista</span>' : ''}${b.tag ? `<span class="tag">${b.tag}</span>` : ''}</div>` : ''}
      ${b.star ? `<a class="card__jump" href="${b.star}">Guardalo aprirsi ↑</a>` : ''}
    </li>`).join('');
  // i link interni del menu passano da Lenis
  $$('.card__jump').forEach((a) => a.addEventListener('click', (e) => {
    const target = $(a.getAttribute('href'));
    if (lenis && target) { e.preventDefault(); lenis.scrollTo(target); }
  }));

  const cards = $$('.card', grid);
  ScrollTrigger.batch(cards, {
    start: 'top 90%', once: true,
    onEnter: (els) => gsap.from(els, { y: 70, opacity: 0, rotate: 1.5, duration: 0.9, stagger: 0.07, ease: 'power3.out', overwrite: true }),
  });
  $$('.filter').forEach((btn) => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    $$('.filter').forEach((b) => { b.classList.toggle('is-on', b === btn); b.setAttribute('aria-pressed', b === btn); });
    const show = cards.filter((c) => f === 'tutti' || c.dataset.cat.split(' ').includes(f));
    cards.forEach((c) => { c.hidden = !show.includes(c); });
    gsap.fromTo(show, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.04, ease: 'power3.out' });
    ScrollTrigger.refresh();
  }));
  // titolo del menu a lettere
  const title = $('.menu__title');
  const pieces = splitText(title, 'chars');
  gsap.from(pieces, { yPercent: 110, opacity: 0, rotate: 6, duration: 1, ease: 'expo.out', stagger: 0.025, scrollTrigger: { trigger: title, start: 'top 85%' } });
}

/* ================================================================ 5 · ORARI: oggi evidenziato */
{
  const rows = $$('.orari tbody tr');
  const day = (new Date().getDay() + 6) % 7; // lunedì = 0
  rows[day]?.classList.add('is-today');
  gsap.from('.ordina__addr', { yPercent: 30, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.ordina__addr', start: 'top 85%' } });
  gsap.from(rows, { x: 30, opacity: 0, duration: 0.7, stagger: 0.05, ease: 'power3.out', scrollTrigger: { trigger: '.orari', start: 'top 80%' } });
  gsap.from('.finale__logo', { scale: 0.7, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.finale', start: 'top 70%' } });
}

/* ================================================================ BOOT */
{
  const loader = $('.loader');
  const bar = $('.loader__bar i');
  const waits = [document.fonts ? document.fonts.ready : Promise.resolve(), intro.first];
  let done = 0;
  waits.forEach((w) => w.finally(() => { done++; bar.style.transform = `scaleX(${done / waits.length})`; }));
  Promise.race([Promise.allSettled(waits), new Promise((r) => setTimeout(r, 6000))]).then(() => {
    root.classList.add('is-ready');
    ScrollTrigger.refresh();
    // il gate nero è già sotto al loader: si toglie il loader e parte l'arrivo
    if (!reducedMotion) root.classList.add('has-gate');
    gsap.to(loader, { autoAlpha: 0, duration: 0.35, ease: 'power2.out', onComplete: () => loader.remove() });
    intro.arrive();
  });
}
