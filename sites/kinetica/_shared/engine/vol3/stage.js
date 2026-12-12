// Vol. 03 — stage: renderer WebGL2, ciclo di render, puntatore, qualità adattiva, perdita del contesto.
// Non decide nulla sull'aspetto: ogni sito costruisce la propria scena e la propria passata di render.
import * as THREE from 'three';

const gsap = window.gsap;
const params = new URLSearchParams(location.search);

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const coarse = window.matchMedia('(pointer: coarse)').matches;
export const isMobile = window.matchMedia('(max-width: 760px)').matches || (coarse && Math.min(screen.width, screen.height) < 820);

/**
 * Livello di qualità: 'low' (telefoni), 'mid' (tablet, portatili con pochi core), 'high' (desktop).
 * Si può forzare con ?q=low|mid|high per provare ogni livello dallo stesso dispositivo.
 */
function detectTier() {
  const forced = params.get('q');
  if (forced === 'low' || forced === 'mid' || forced === 'high') return forced;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  if (isMobile) return 'low';
  if (coarse || cores <= 4 || mem <= 4) return 'mid';
  return 'high';
}

export const tier = detectTier();
export const quality = {
  tier,
  mobile: isMobile,
  coarse,
  reducedMotion,
  /** moltiplicatore per conteggi (particelle, istanze): 1 / 0.55 / 0.28 */
  count: tier === 'high' ? 1 : tier === 'mid' ? 0.55 : 0.28,
  /** moltiplicatore per passi di raymarching e ottave: 1 / 0.75 / 0.55 */
  steps: tier === 'high' ? 1 : tier === 'mid' ? 0.75 : 0.55,
  /** sceglie un valore per livello: pick(high, mid, low) */
  pick: (high, mid, low) => (tier === 'high' ? high : tier === 'mid' ? (mid ?? high) : (low ?? mid ?? high)),
};

export function webglAvailable() {
  if (params.has('nowebgl')) return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * @param canvas            canvas fisso a tutto schermo
 * @param dpr               densità di pixel massima (default 1.75 desktop, 1.5 mid, 1.25 low)
 * @param minScale          scala minima della risoluzione dinamica (rispetto a dpr)
 * @param targetMs          tempo di frame obiettivo; sopra, la risoluzione scende (default 60 fps desktop, 30 fps low)
 * @param antialias         MSAA del framebuffer principale (inutile se si usa createPost: lì si chiede msaa sul target)
 */
export function createStage({
  canvas = document.querySelector('#gl'),
  fov = 40, near = 0.1, far = 500,
  dpr = quality.pick(1.75, 1.5, 1.25),
  minScale = quality.pick(0.6, 0.55, 0.5),
  targetMs = quality.pick(16.7, 20, 31),
  antialias = false, alpha = false, stencil = false,
  clearColor = 0x000000,
  preserveDrawingBuffer = false,
} = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias, alpha, stencil, depth: true, preserveDrawingBuffer,
    powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(clearColor, alpha ? 0 : 1);
  // le statistiche si azzerano a ogni frame (non a ogni passata): calls e triangles sono il totale del frame
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, window.innerWidth / window.innerHeight, near, far);

  const baseDpr = Math.min(window.devicePixelRatio || 1, dpr);
  const forcedScale = params.has('scale') ? Math.max(0.2, parseFloat(params.get('scale')) || 1) : null;
  const size = { w: 1, h: 1, pw: 1, ph: 1, aspect: 1, scale: forcedScale ?? 1, dpr: baseDpr };

  const frameCbs = [];
  const resizeCbs = [];
  const restoreCbs = [];
  const scaleCbs = [];
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, px: 0, py: 0, down: false, inside: false, moved: 0, type: 'mouse' };

  const stage = {
    THREE, renderer, scene, camera, pointer, size, quality,
    lost: false,
    /** tempo della scena (s): avanza col moltiplicatore motion, così reduced-motion rallenta tutto ciò che è autonomo */
    time: 0,
    /** 1 normale; con prefers-reduced-motion 0.25: i siti lo usano per attenuare movimenti autonomi, lampi e scosse */
    motion: reducedMotion ? 0.25 : 1,
    fps: 60,
    frameMs: 16.7,
    /** funzione di render: i siti con post-processing la sostituiscono */
    render: () => renderer.render(scene, camera),
    onFrame: (fn) => { frameCbs.push(fn); return () => frameCbs.splice(frameCbs.indexOf(fn), 1); },
    onResize: (fn) => { resizeCbs.push(fn); fn(size); },
    onRestore: (fn) => restoreCbs.push(fn),
    onScale: (fn) => scaleCbs.push(fn),
    setActive: (v) => { active = !!v; },
    /** Render su richiesta: con continuous = false il frame si disegna solo dopo invalidate(). */
    continuous: true,
    invalidate: () => { dirty = true; },
    resize,
    setScale,
  };

  let active = true;
  let dirty = true;

  function apply() {
    const pr = baseDpr * size.scale;
    renderer.setPixelRatio(pr);
    renderer.setSize(size.w, size.h, false);
    size.pw = Math.max(1, Math.floor(size.w * pr));
    size.ph = Math.max(1, Math.floor(size.h * pr));
  }

  function resize() {
    size.w = window.innerWidth; size.h = window.innerHeight; size.aspect = size.w / size.h;
    apply();
    camera.aspect = size.aspect;
    camera.updateProjectionMatrix();
    resizeCbs.forEach((fn) => fn(size));
    dirty = true;
  }

  function setScale(s) {
    s = Math.round(s * 20) / 20;
    if (Math.abs(s - size.scale) < 0.001) return;
    size.scale = s;
    apply();
    resizeCbs.forEach((fn) => fn(size));
    scaleCbs.forEach((fn) => fn(s));
    dirty = true;
  }

  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 60); });
  window.addEventListener('orientationchange', () => setTimeout(resize, 250));

  const setPointer = (e) => {
    pointer.px = e.clientX; pointer.py = e.clientY;
    pointer.x = (e.clientX / size.w) * 2 - 1;
    pointer.y = -(e.clientY / size.h) * 2 + 1;
    pointer.type = e.pointerType || 'mouse';
    pointer.moved = performance.now();
    pointer.inside = true;
  };
  window.addEventListener('pointermove', setPointer, { passive: true });
  window.addEventListener('pointerdown', (e) => { setPointer(e); pointer.down = true; }, { passive: true });
  window.addEventListener('pointerup', () => { pointer.down = false; }, { passive: true });
  window.addEventListener('pointercancel', () => { pointer.down = false; }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.inside = false; });

  // Perdita del contesto WebGL: si ferma il render, si avvisa la pagina; al ripristino Three ricrea le
  // proprie risorse e i siti rigenerano ciò che viveva solo sulla GPU (render target di simulazione).
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    stage.lost = true;
    document.documentElement.classList.add('gl-lost');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    stage.lost = false;
    document.documentElement.classList.remove('gl-lost');
    // al ripristino Three azzera il proprio stato: il colore di fondo tornerebbe nero
    renderer.setClearColor(clearColor, alpha ? 0 : 1);
    apply();
    restoreCbs.forEach((fn) => fn());
    dirty = true;
  });

  let hidden = document.hidden;
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; last = 0; });

  // Risoluzione dinamica: media mobile del tempo di frame; ogni ~0.8 s la scala sale o scende di un passo.
  // Un periodo di raffreddamento dopo ogni cambio evita l'oscillazione (il resize dei target costa un frame lungo).
  const adaptive = forcedScale === null && !params.has('fixed');
  let acc = 0, n = 0, cool = 3, last = 0;

  const gl = renderer.getContext();
  const tick = () => {
    // tra loseContext() e l'evento webglcontextlost il contesto è già perso: disegnare farebbe fallire Three
    if (hidden || stage.lost || gl.isContextLost()) return;
    const now = performance.now();
    const raw = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    const dt = Math.min(raw, 0.05);
    stage.time += dt * stage.motion;
    stage.frameMs += (raw * 1000 - stage.frameMs) * 0.05;
    stage.fps = 1000 / stage.frameMs;
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 5);
    pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 5);
    for (let i = 0; i < frameCbs.length; i++) frameCbs[i](stage.time, dt, pointer);
    if (!active) return;
    if (!stage.continuous && !dirty) return;
    dirty = false;
    renderer.info.reset();
    stage.render(stage.time, dt);

    if (!adaptive || !stage.continuous) return;
    acc += raw * 1000; n++;
    if (acc < 800) return;
    const avg = acc / n; acc = 0; n = 0;
    if (cool > 0) { cool--; return; }
    if (avg > targetMs * 1.3 && size.scale > minScale) { setScale(Math.max(minScale, size.scale - (avg > targetMs * 2 ? 0.2 : 0.1))); cool = 2; }
    else if (avg < targetMs * 1.08 && size.scale < 1) { setScale(Math.min(1, size.scale + 0.05)); cool = 3; }
  };
  gsap.ticker.add(tick);
  stage.dispose = () => { gsap.ticker.remove(tick); renderer.dispose(); };

  resize();
  return stage;
}

/** Libera geometrie, materiali e texture di un sottoalbero (cambio scena, moduli caricati a richiesta). */
export function disposeTree(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); }
      if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) v.dispose(); }
      m.dispose();
    }
  });
  if (root.parent) root.parent.remove(root);
}
