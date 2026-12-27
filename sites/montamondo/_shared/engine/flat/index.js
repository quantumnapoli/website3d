// website3d — motore "flat depth" (collezione Vol. 03).
// Profondità simulata senza scena 3D: piani CSS con prospettiva, parallasse su puntatore e scroll,
// inclinazione delle superfici, oggetti ritagliati che escono dalla cornice.
// Non importa Three.js: i siti che vogliono WebGL lo caricano da soli (import map "three").
// Richiede GSAP + ScrollTrigger come globali (e Lenis, facoltativo).

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isMobile = window.matchMedia('(max-width: 760px)').matches;
export const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** Riporta v dall'intervallo [a,b] a [0,1], con clamp. */
export const span = (v, a, b) => clamp((v - a) / (b - a));
export const ease = (t) => t * t * (3 - 2 * t);

/** Smooth scroll Lenis sincronizzato con ScrollTrigger. Restituisce l'istanza (o null). */
export function smoothScroll() {
  if (reducedMotion || !window.Lenis) return null;
  const lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id.length > 1 && document.querySelector(id);
      if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: 0 }); }
    });
  });
  return lenis;
}

/**
 * Puntatore normalizzato e ammorbidito: x,y da -1 a 1 (y positiva verso il basso), sx,sy con inerzia.
 * Su touch segue il dito mentre tocca e torna al centro al rilascio; a riposo, sui dispositivi senza
 * mouse, fa un piccolo movimento autonomo così la profondità si percepisce anche senza puntatore.
 */
export function createPointer({ smooth = 0.08, idle = true } = {}) {
  const p = { x: 0, y: 0, sx: 0, sy: 0, active: false };
  const subs = [];
  const set = (e) => {
    p.x = (e.clientX / window.innerWidth) * 2 - 1;
    p.y = (e.clientY / window.innerHeight) * 2 - 1;
    p.active = true;
  };
  window.addEventListener('pointermove', set, { passive: true });
  window.addEventListener('pointerdown', set, { passive: true });
  const release = (e) => { if (e.pointerType !== 'mouse') p.active = false; };
  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });
  document.addEventListener('mouseleave', () => { p.active = false; });
  let t0 = performance.now();
  gsap.ticker.add(() => {
    const t = (performance.now() - t0) / 1000;
    let tx = p.x, ty = p.y;
    if (!p.active) {
      const drift = idle && !finePointer && !reducedMotion;
      tx = drift ? Math.sin(t * 0.6) * 0.35 : 0;
      ty = drift ? Math.cos(t * 0.45) * 0.25 : 0;
    }
    if (reducedMotion) { tx = 0; ty = 0; }
    p.sx += (tx - p.sx) * smooth;
    p.sy += (ty - p.sy) * smooth;
    for (const fn of subs) fn(p, t);
  });
  p.onFrame = (fn) => { subs.push(fn); return p; };
  return p;
}

/**
 * Piani di profondità: ogni [data-depth="n"] dentro root trasla in base al puntatore.
 * n > 0 = davanti allo schermo (si muove con il puntatore, di più), n < 0 = dietro (si muove al contrario).
 * Scrive le variabili CSS --dx e --dy (in px): il CSS del sito le usa in transform, così si possono
 * comporre con altre trasformazioni. Con apply:true scrive direttamente la transform.
 */
export function depthLayers(root, pointer, { strength = 26, apply = true } = {}) {
  const els = [...root.querySelectorAll('[data-depth]')].map((el) => ({ el, d: parseFloat(el.dataset.depth) || 0 }));
  const k = isMobile ? 0.55 : 1;
  pointer.onFrame((p) => {
    for (const { el, d } of els) {
      const dx = p.sx * d * strength * k, dy = p.sy * d * strength * k;
      if (apply) el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
      else { el.style.setProperty('--dx', dx.toFixed(2) + 'px'); el.style.setProperty('--dy', dy.toFixed(2) + 'px'); }
    }
  });
  return els;
}

/**
 * Inclinazione di una superficie verso il puntatore (rotateX/rotateY con prospettiva).
 * Il contenitore deve avere `perspective`; l'elemento riceve la transform.
 * Su touch l'inclinazione segue il dito durante il tocco e poi si raddrizza.
 */
export function tilt(el, { max = 10, scale = 1, global = false, pointer = null } = {}) {
  if (reducedMotion) return;
  const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
  const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
  gsap.set(el, { transformPerspective: 1000, transformStyle: 'preserve-3d' });
  if (global && pointer) {
    pointer.onFrame((p) => { rx(-p.sy * max); ry(p.sx * max); });
    return;
  }
  const move = (e) => {
    const r = el.getBoundingClientRect();
    const nx = clamp((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = clamp((e.clientY - r.top) / r.height) * 2 - 1;
    rx(-ny * max); ry(nx * max);
    if (scale !== 1) gsap.to(el, { scale, duration: 0.4, overwrite: 'auto' });
  };
  const leave = () => { rx(0); ry(0); if (scale !== 1) gsap.to(el, { scale: 1, duration: 0.5, overwrite: 'auto' }); };
  el.addEventListener('pointermove', move, { passive: true });
  el.addEventListener('pointerleave', leave);
  el.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') leave(); });
}

/** Divide il testo in parole (.w) e caratteri (.c) mantenendo gli spazi; restituisce i caratteri. */
export function splitText(el, mode = 'chars') {
  if (el.dataset.splitDone) return [...el.querySelectorAll(mode === 'words' ? '.w > span' : '.c')];
  const text = el.textContent;
  el.setAttribute('aria-label', text.trim());
  el.textContent = '';
  const out = [];
  text.split(/(\s+)/).forEach((part) => {
    if (!part) return;
    if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
    const w = document.createElement('span');
    w.className = 'w'; w.setAttribute('aria-hidden', 'true');
    if (mode === 'words') {
      const s = document.createElement('span'); s.className = 'c'; s.textContent = part; w.appendChild(s); out.push(s);
    } else {
      for (const ch of part) { const s = document.createElement('span'); s.className = 'c'; s.textContent = ch; w.appendChild(s); out.push(s); }
    }
    el.appendChild(w);
  });
  el.dataset.splitDone = '1';
  return out;
}

/** Reveal automatici: [data-split] (caratteri o "words") e [data-reveal] quando entrano nel viewport. */
export function autoReveal(root = document) {
  root.querySelectorAll('[data-split]').forEach((el) => {
    const parts = splitText(el, el.dataset.split === 'words' ? 'words' : 'chars');
    if (reducedMotion) return;
    gsap.from(parts, {
      yPercent: 110, duration: 0.9, ease: 'power4.out', stagger: el.dataset.split === 'words' ? 0.06 : 0.025,
      scrollTrigger: { trigger: el, start: 'top 88%' },
    });
  });
  root.querySelectorAll('[data-reveal]').forEach((el) => {
    if (reducedMotion) return;
    gsap.from(el, { y: 36, autoAlpha: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
}

/** Progresso 0..1 di un trigger legato allo scroll: chiama fn(p) a ogni aggiornamento. */
export function progress(trigger, fn, { start = 'top top', end = 'bottom bottom', scrub = true, pin = false, ...rest } = {}) {
  return ScrollTrigger.create({ trigger, start, end, scrub, pin, ...rest, onUpdate: (st) => fn(st.progress, st), onRefresh: (st) => fn(st.progress, st) });
}

/** Precarica un'immagine (con decode) e restituisce una Promise che non rifiuta mai. */
export function preload(url) {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => (img.decode ? img.decode().then(() => res(img), () => res(img)) : res(img));
    img.onerror = () => res(null);
    img.src = url;
  });
}

/** Loader: attende font + promesse, aggiorna .loader__bar i e rivela la pagina (classe is-ready su <html>). */
export function boot(promises = [], { onReady } = {}) {
  const loader = document.querySelector('.loader');
  const bar = loader && loader.querySelector('.loader__bar i');
  let done = 0;
  const all = [document.fonts ? document.fonts.ready : Promise.resolve(), ...promises];
  all.forEach((p) => Promise.resolve(p).finally(() => { done++; if (bar) bar.style.transform = `scaleX(${done / all.length})`; }));
  const timeout = new Promise((r) => setTimeout(r, 6000));
  return Promise.race([Promise.allSettled(all), timeout]).then(() => {
    document.documentElement.classList.add('is-ready');
    if (loader) gsap.to(loader, { autoAlpha: 0, duration: 0.7, delay: 0.15, ease: 'power2.inOut', onComplete: () => loader.remove() });
    ScrollTrigger.refresh();
    if (onReady) onReady();
  });
}

/** Cursore personalizzato (solo con mouse). Usa la classe .cursor di base.css. */
export function customCursor() {
  if (!finePointer) return null;
  const dot = document.createElement('div');
  dot.className = 'cursor';
  dot.setAttribute('aria-hidden', 'true');
  document.body.appendChild(dot);
  const xTo = gsap.quickTo(dot, 'x', { duration: 0.3, ease: 'power3' });
  const yTo = gsap.quickTo(dot, 'y', { duration: 0.3, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    dot.classList.toggle('is-hover', !!(e.target.closest && e.target.closest('a, button, [data-hover]')));
  });
  return dot;
}
