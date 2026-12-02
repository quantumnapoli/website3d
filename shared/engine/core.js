// website3d — motore condiviso: Three.js + GSAP ScrollTrigger + Lenis
// Ogni sito importa questo modulo e costruisce la propria scena 3D.
import * as THREE from 'three';

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

export { THREE, gsap, ScrollTrigger };

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isMobile = window.matchMedia('(max-width: 760px)').matches;

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) {
    return false;
  }
}

/** Smooth scroll Lenis sincronizzato con ScrollTrigger e con il ticker GSAP. */
export function smoothScroll() {
  if (reducedMotion || !window.Lenis) return null;
  // lerp 0.1: inerzia corta e reattiva (duration produceva uno scroll "molle" che amplifica gli scatti)
  const lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: 0 }); }
    });
  });
  return lenis;
}

/**
 * Crea renderer + scena + camera su un canvas fisso a tutto schermo.
 * Il render loop gira sul ticker GSAP, così 3D e animazioni scroll restano allineati.
 */
export function createStage({
  canvas = document.querySelector('#gl'),
  fov = 35,
  near = 0.1,
  far = 200,
  cameraPosition = [0, 0, 10],
  clearColor = 0x000000,
  clearAlpha = 0,
  toneMapping = THREE.ACESFilmicToneMapping,
  exposure = 1,
  dprMax = 1.5,
} = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  // Fluidità: canvas a tutto schermo → la densità di pixel è il costo principale. Massimo 1.5× (1.25× su mobile).
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : Math.min(dprMax, 1.5)));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(clearColor, clearAlpha);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = toneMapping;
  renderer.toneMappingExposure = exposure;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, window.innerWidth / window.innerHeight, near, far);
  camera.position.set(...cameraPosition);

  const frameCbs = [];
  const resizeCbs = [];
  const clock = new THREE.Clock();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }, { passive: true });

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    resizeCbs.forEach((fn) => fn(w, h));
  }
  window.addEventListener('resize', resize);

  let running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; });

  // Il render si salta quando il canvas non è visibile (opacity 0, visibility hidden, display none)
  // o quando il sito lo disattiva con stage.setActive(false). Le callback girano comunque, perché
  // spesso sono proprio loro a riaccendere il canvas.
  let active = true;
  const canvasVisible = () => {
    const st = canvas.style;
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    if (st.opacity !== '' && parseFloat(st.opacity) < 0.01) return false;
    return !document.documentElement.classList.contains('no-webgl');
  };

  gsap.ticker.add(() => {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    pointer.sx += (pointer.x - pointer.sx) * 0.06;
    pointer.sy += (pointer.y - pointer.sy) * 0.06;
    frameCbs.forEach((fn) => fn(t, dt, pointer));
    if (active && canvasVisible()) renderer.render(scene, camera);
  });

  return {
    THREE, renderer, scene, camera, pointer,
    setActive: (v) => { active = !!v; },
    onFrame: (fn) => frameCbs.push(fn),
    onResize: (fn) => resizeCbs.push(fn),
    resize,
  };
}

/**
 * Timeline "scrubbed" su tutta la pagina (o su un trigger):
 * l'oggetto state.p va da 0 a 1 seguendo lo scroll, con inerzia.
 */
export function scrollProgress(trigger = document.body, { start = 'top top', end = 'bottom bottom', scrub = 1.2 } = {}) {
  const state = { p: 0 };
  gsap.to(state, { p: 1, ease: 'none', scrollTrigger: { trigger, start, end, scrub } });
  return state;
}

/** Divide un testo in parole/caratteri avvolti da span per le reveal animate. */
export function splitText(el, mode = 'chars') {
  const text = el.textContent;
  el.setAttribute('aria-label', text);
  el.textContent = '';
  const words = text.split(/(\s+)/);
  const pieces = [];
  words.forEach((w) => {
    if (/^\s+$/.test(w)) { el.appendChild(document.createTextNode(' ')); return; }
    const ws = document.createElement('span');
    ws.className = 'w';
    ws.setAttribute('aria-hidden', 'true');
    if (mode === 'words') {
      const inner = document.createElement('span');
      inner.className = 'c';
      inner.textContent = w;
      ws.appendChild(inner);
      pieces.push(inner);
    } else {
      [...w].forEach((ch) => {
        const c = document.createElement('span');
        c.className = 'c';
        c.textContent = ch;
        ws.appendChild(c);
        pieces.push(c);
      });
    }
    el.appendChild(ws);
  });
  return pieces;
}

/** Reveal standard: elementi [data-reveal] e titoli [data-split]. */
export function autoReveal(root = document) {
  root.querySelectorAll('[data-split]').forEach((el) => {
    const pieces = splitText(el, el.dataset.split || 'chars');
    gsap.from(pieces, {
      yPercent: 110, opacity: 0, rotate: 6, duration: 1, ease: 'expo.out',
      stagger: el.dataset.split === 'words' ? 0.06 : 0.02,
      scrollTrigger: { trigger: el, start: 'top 85%' },
    });
  });
  root.querySelectorAll('[data-reveal]').forEach((el) => {
    gsap.from(el, {
      y: 60, opacity: 0, duration: 1.1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%' },
    });
  });
  root.querySelectorAll('[data-parallax]').forEach((el) => {
    const amt = parseFloat(el.dataset.parallax) || 15;
    gsap.fromTo(el, { yPercent: -amt }, {
      yPercent: amt, ease: 'none',
      scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}

/** Video scrubbing: il currentTime del video segue lo scroll della sezione. */
export function scrubVideo(video, trigger, { start = 'top top', end = 'bottom bottom' } = {}) {
  const go = () => {
    const d = video.duration || 5;
    const st = { t: 0 };
    // un solo seek alla volta, al massimo uno per frame: niente code di seek che bloccano il decoder
    gsap.to(st, {
      t: d - 0.05, ease: 'none',
      scrollTrigger: { trigger, start, end, scrub: 0.5 },
    });
    gsap.ticker.add(() => {
      if (video.seeking || video.readyState < 2) return;
      if (Math.abs(video.currentTime - st.t) > 1 / 30) video.currentTime = st.t;
    });
  };
  video.pause();
  if (video.readyState >= 1) go(); else video.addEventListener('loadedmetadata', go, { once: true });
}

/** Loader: attende font + media critici, poi rivela la pagina. */
export function boot(promises = [], { onReady } = {}) {
  const loader = document.querySelector('.loader');
  const bar = loader && loader.querySelector('.loader__bar i');
  let done = 0;
  const all = [document.fonts ? document.fonts.ready : Promise.resolve(), ...promises];
  all.forEach((p) => Promise.resolve(p).finally(() => {
    done++;
    if (bar) bar.style.transform = `scaleX(${done / all.length})`;
  }));
  const timeout = new Promise((r) => setTimeout(r, 6000));
  return Promise.race([Promise.allSettled(all), timeout]).then(() => {
    document.documentElement.classList.add('is-ready');
    if (loader) gsap.to(loader, { autoAlpha: 0, duration: 0.8, delay: 0.2, ease: 'power2.inOut', onComplete: () => loader.remove() });
    ScrollTrigger.refresh();
    if (onReady) onReady();
  });
}

export function loadTexture(url, { srgb = true } = {}) {
  return new Promise((resolve) => {
    new THREE.TextureLoader().load(url, (tex) => {
      if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      resolve(tex);
    }, undefined, () => resolve(null));
  });
}

export function mediaReady(video) {
  return new Promise((r) => {
    if (!video) return r();
    if (video.readyState >= 2) return r();
    video.addEventListener('loadeddata', r, { once: true });
    video.addEventListener('error', r, { once: true });
    setTimeout(r, 5000);
  });
}

/** Texture canvas con testo (per etichette/loghi tipografici nello spazio 3D). */
export function textTexture(text, { font = '700 160px sans-serif', color = '#fff', width = 1024, height = 256 } = {}) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d');
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Campo di particelle generico (briciole, farina, bollicine, semi...). */
export function particles({ count = 600, spread = [20, 12, 20], size = 0.05, color = 0xffffff, opacity = 0.8, texture = null } = {}) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread[0];
    pos[i * 3 + 1] = (Math.random() - 0.5) * spread[1];
    pos[i * 3 + 2] = (Math.random() - 0.5) * spread[2];
    seed[i] = Math.random();
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const m = new THREE.PointsMaterial({ size, color, transparent: true, opacity, depthWrite: false, map: texture, sizeAttenuation: true });
  if (!texture) m.map = dotTexture();
  m.alphaTest = 0.01;
  return new THREE.Points(g, m);
}

let _dot;
export function dotTexture() {
  if (_dot) return _dot;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const gr = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(255,255,255,.6)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 64, 64);
  _dot = new THREE.CanvasTexture(c);
  return _dot;
}

/** Cursore personalizzato opzionale. */
export function customCursor() {
  if (isMobile || !window.matchMedia('(pointer: fine)').matches) return;
  const dot = document.createElement('div');
  dot.className = 'cursor';
  document.body.appendChild(dot);
  const xTo = gsap.quickTo(dot, 'x', { duration: 0.35, ease: 'power3' });
  const yTo = gsap.quickTo(dot, 'y', { duration: 0.35, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); });
  document.querySelectorAll('a, button, [data-hover]').forEach((el) => {
    el.addEventListener('mouseenter', () => dot.classList.add('is-hover'));
    el.addEventListener('mouseleave', () => dot.classList.remove('is-hover'));
  });
}

/** Fallback se WebGL non è disponibile: nasconde il canvas e mostra i poster. */
export function noWebGLFallback() {
  document.documentElement.classList.add('no-webgl');
  const c = document.querySelector('#gl');
  if (c) c.style.display = 'none';
}

// Audio: se la pagina dichiara una musica (<meta name="w3d-music" content="media/music.mp3">) carica il modulo audio.
// data-sfx="off" sul meta spegne gli effetti automatici. Dettagli in audio.js.
const musicMeta = document.querySelector('meta[name="w3d-music"]');
if (musicMeta) import('./audio.js').then((m) => m.siteAudio({ src: musicMeta.content, sfx: musicMeta.dataset.sfx !== 'off' })).catch(() => {});
