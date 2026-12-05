// Oca Nera Burger Station — "Strato per strato"
// 1. Oca Nera: arrivo con gate a iride, atterraggio con onda d'urto e piume nere in WebGL,
//    poi esplosione a strati (fotogrammi del sito Locanera) guidata dallo scroll.
// 2. Lineup: i tredici burger come icone; ognuno apre un pannello. L'Oca Nera rigioca
//    l'esplosione (trascinabile), gli altri sono in versione demo con animazione da generare.
// 3. Menu: card che al passaggio del mouse si allagano di giallo e fanno uscire il burger.
// Timer in basso a sinistra: la demo resta online fino al 12 dicembre.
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
  // foto su tre profondità (scroll + puntatore)
  $$('.storia__ph').forEach((el) => {
    const d = parseFloat(el.dataset.depth);
    gsap.fromTo(el, { y: 160 * d }, { y: -220 * d, ease: 'none', scrollTrigger: { trigger: '.storia__pin', start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  // marquee guidato dallo scroll
  gsap.to('.marquee__track', { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '.storia', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  gsap.from('.tappe li', { y: 60, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.tappe', start: 'top 85%' } });
  // fondo della pagina: nero da qui in poi (sotto la lineup)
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
    const scale = Math.min(h * 0.98 / img.naturalHeight, w * 1.15 / img.naturalWidth);
    const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
    rect.x = (w - dw) / 2; rect.y = (h - dh) / 2; rect.w = dw; rect.h = dh;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, rect.x, rect.y, dw, dh);
    // etichette: entrano quando gli strati sono separati
    const on = range(play.f / (N - 1), 0.72, 1);
    const narrow = w < 560;
    labs.forEach((l, k) => {
      const left = !narrow && l.side === 'left';
      l.el.classList.toggle('lab--left', left);
      const edge = left ? rect.x + 0.31 * rect.w : rect.x + 0.665 * rect.w;
      l.el.style.top = `${rect.y + l.y * rect.h}px`;
      if (left) { l.el.style.left = 'auto'; l.el.style.right = `${w - edge}px`; }
      else { l.el.style.right = 'auto'; l.el.style.left = `${narrow ? rect.x + 0.6 * rect.w : edge}px`; }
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
      .fromTo(photo, { scale: 0.5, yPercent: -60, rotate: -14, opacity: 0 }, { scale: 1, yPercent: 0, rotate: 0, opacity: 1, duration: 0.65, ease: 'power4.in' }, 0.15)
      .to(photo, { keyframes: { scaleX: [1, 1.1, 1], scaleY: [1, 0.86, 1] }, duration: 0.7, ease: 'elastic.out(1, 0.35)' }, 0.8)
      .fromTo('.panel__demo', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out' }, 0.95);
  }

  // trascinamento: l'Oca Nera si richiude e si riapre sotto il dito o il mouse
  let drag = null;
  view.addEventListener('pointerdown', (e) => {
    if (current?.id !== 'oca-nera') return;
    tl?.kill();
    drag = { x: e.clientX, f: play.f };
    view.setPointerCapture(e.pointerId);
    dlg.classList.add('is-drag');
  });
  view.addEventListener('pointermove', (e) => {
    if (!drag) return;
    play.f = Math.max(0, Math.min(N - 1, drag.f + ((e.clientX - drag.x) / view.clientWidth) * N * 1.6));
    draw();
  });
  const endDrag = () => { drag = null; dlg.classList.remove('is-drag'); };
  view.addEventListener('pointerup', endDrag);
  view.addEventListener('pointercancel', endDrag);
  addEventListener('resize', () => { if (dlg.open && current?.id === 'oca-nera') draw(); });

  function fill(b) {
    const oca = b.id === 'oca-nera';
    dlg.classList.toggle('is-oca', oca);
    $('.panel__kicker').textContent = oca ? `Il protagonista · ${b.price}€` : `Versione demo · ${b.price}€${b.tag ? ` · ${b.tag}` : ''}`;
    $('.panel__name').textContent = b.name;
    $('.panel__ingr').textContent = `${b.ingr}.`;
    $('.panel__hint').textContent = oca ? (matchMedia('(hover: none)').matches ? 'Trascina col dito per richiuderlo' : 'Trascinalo per richiuderlo e riaprirlo') : '';
    replay.hidden = !oca;
    photo.src = `media/burger/${b.id}.webp`;
    photo.alt = `Il burger ${b.name}`;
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
      gsap.fromTo('.panel__info > *', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.06, ease: 'expo.out', delay: 0.35 });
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
    const x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
    open(t.dataset.open, x, y, t.matches('button, a') ? t : t.querySelector('button'));
  });
  return { open, close };
})();

/* ================================================================ 3 · LINEUP: le icone dei tredici */
{
  const row = $('.lineup__row');
  row.innerHTML = MENU.map((b, i) => `
    <li class="pick${i === 0 ? ' pick--star' : ''}">
      <button type="button" class="pick__btn" data-open="${b.id}">
        <span class="pick__icon"><img src="media/burger/${b.id}.webp" alt="" loading="lazy" decoding="async"></span>
        <span class="pick__name">${b.name}</span>
        <span class="pick__state">${i === 0 ? 'Si apre' : 'Demo'}</span>
      </button>
    </li>`).join('');
  const picks = $$('.pick', row);
  gsap.from(picks, { y: 80, scale: 0.6, opacity: 0, duration: 0.9, stagger: { each: 0.05, from: 'start' }, ease: 'back.out(1.8)', scrollTrigger: { trigger: row, start: 'top 85%' } });
  const t = $('.lineup__title');
  gsap.from(splitText(t, 'chars'), { yPercent: 110, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.03, scrollTrigger: { trigger: t, start: 'top 85%' } });
  // l'icona dell'Oca Nera respira finché non la apri
  if (!reducedMotion) gsap.to('.pick--star .pick__icon', { scale: 1.06, duration: 0.9, ease: 'sine.inOut', yoyo: true, repeat: -1 });
}

/* ================================================================ 4 · MENU */
{
  const grid = $('.menu__grid');
  grid.innerHTML = MENU.map((b) => `
    <li class="card" data-cat="${b.cat.join(' ')}" data-open="${b.id}">
      <span class="card__blob" aria-hidden="true"></span>
      <figure class="card__img"><img src="media/burger/${b.id}.webp" alt="Il burger ${b.name}" loading="lazy" decoding="async"></figure>
      <div class="card__row"><h3 class="card__name">${b.name}</h3><span class="card__price">${b.price}€</span></div>
      <p class="card__ingr">${b.ingr}</p>
      ${b.tag || b.star ? `<div class="card__tags">${b.star ? '<span class="tag tag--star">Protagonista</span>' : ''}${b.tag ? `<span class="tag">${b.tag}</span>` : ''}</div>` : ''}
      <button type="button" class="card__open">Guardalo aprirsi <span aria-hidden="true">↗</span></button>
    </li>`).join('');

  const cards = $$('.card', grid);
  // il giallo si allaga dal punto in cui entra il mouse; il cursore diventa un disco "Apri"
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  cards.forEach((c) => {
    const setXY = (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${e.clientX - r.left + 18}px`);
      c.style.setProperty('--my', `${e.clientY - r.top + 18}px`);
    };
    c.addEventListener('pointerenter', (e) => { setXY(e); if (fine) $('.cursor')?.classList.add('is-card'); });
    c.addEventListener('pointerleave', (e) => { setXY(e); $('.cursor')?.classList.remove('is-card'); });
  });

  ScrollTrigger.batch(cards, {
    start: 'top 90%', once: true,
    onEnter: (els) => gsap.from(els, { y: 70, opacity: 0, duration: 0.9, stagger: 0.07, ease: 'power3.out', overwrite: true, clearProps: 'transform' }),
  });
  $$('.filter').forEach((btn) => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    $$('.filter').forEach((b) => { b.classList.toggle('is-on', b === btn); b.setAttribute('aria-pressed', b === btn); });
    const show = cards.filter((c) => f === 'tutti' || c.dataset.cat.split(' ').includes(f));
    cards.forEach((c) => { c.hidden = !show.includes(c); });
    gsap.fromTo(show, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.04, ease: 'power3.out', clearProps: 'transform' });
    ScrollTrigger.refresh();
  }));
  // titolo del menu a lettere
  const title = $('.menu__title');
  const pieces = splitText(title, 'chars');
  gsap.from(pieces, { yPercent: 110, opacity: 0, rotate: 6, duration: 1, ease: 'expo.out', stagger: 0.025, scrollTrigger: { trigger: title, start: 'top 85%' } });
}

/* ================================================================ TIMER DELLA DEMO (fino al 12 dicembre, ora di Roma) */
{
  const END = new Date('2026-12-12T23:59:59+01:00').getTime();
  const out = $('.demo-timer__count');
  const pad = (n) => String(n).padStart(2, '0');
  const tick = () => {
    const ms = END - Date.now();
    if (ms <= 0) { out.textContent = 'Demo scaduta'; return; }
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    out.textContent = `${d}g ${pad(h)}:${pad(m)}:${pad(s % 60)}`;
    setTimeout(tick, 1000 - (Date.now() % 1000));
  };
  tick();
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
