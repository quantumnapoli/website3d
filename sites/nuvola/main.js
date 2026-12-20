// NUVOLA — Flat Depth Collection Vol. 03, passata "wow"
// Terza passata: bottiglia di vetro e latte 3D reali (bottle3d.js) su una tela fissa, tra "Bevi" e "nuvole".
// Il latte del caricamento (fluido 2D, milk.js) è il colpo di colore dell'apertura; il latte che esce dalla bottiglia,
// la pozza e la tazza sono 3D (metaball e superfici con onde). Il loader non sparisce: diventa la hero.
// Senza WebGL (o con ?nowebgl) restano le viste generate della prima versione e la pagina è completa.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, tilt, autoReveal, progress, preload, customCursor,
  clamp, lerp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';
import { Milk } from './milk.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const SVG = 'http://www.w3.org/2000/svg';
const root = document.documentElement;
const rm = reducedMotion;
if (rm) root.classList.add('rm');
const view = { w: window.innerWidth, h: window.innerHeight };
// ?lento=N rallenta tutto N volte: serve solo a fotografare l'apertura su macchine lente (GPU software)
const LENTO = Math.max(1, +new URLSearchParams(location.search).get('lento') || 1);
if (LENTO > 1) gsap.globalTimeline.timeScale(1 / LENTO);

/* ------------------------------------------------------------------ */
/* Apertura, prima parte: il latte sale con il contatore di caricamento */
/* (parte subito, prima ancora che il modello 3D sia pronto)           */
/* ------------------------------------------------------------------ */
const lenis = smoothScroll();
if (lenis) lenis.stop();
root.classList.add('is-lock');
if (!rm) root.classList.add('is-intro');            // durante l'apertura la bottiglia 3D e la nav stanno sopra al latte
window.scrollTo(0, 0);

const milkCanvas = $('#milk');
const milk = new Milk(milkCanvas, '#fff7e6');
const raw = { x: -999, y: -999, vx: 0, vy: 0, t: 0 };
window.addEventListener('pointermove', (e) => {
  const now = performance.now(), dt = Math.max(8, now - raw.t);
  if (raw.x > -500) { raw.vx = ((e.clientX - raw.x) / dt) * 1000; raw.vy = ((e.clientY - raw.y) / dt) * 1000; }
  raw.x = e.clientX; raw.y = e.clientY; raw.t = now;
}, { passive: true });

const load = { done: 0, total: 0, shown: 0, forced: false, t0: performance.now() };
const track = (p) => { load.total++; return Promise.resolve(p).catch(() => null).finally(() => { load.done++; }); };
const ap = { el: $('#apertura'), n: $('.apertura__n'), conta: $('#conta'), phase: 'load', int: -1, mark: 0, built: false };
const cloudPath = new Path2D('M22 60a19 19 0 0 1-2-38A26 26 0 0 1 70 16a22 22 0 0 1 4 44Z');
if (!rm) {
  milkCanvas.classList.add('is-top');
  milk.enable(true);
  milk.snap(0.07);
}
/** Marchio a nuvola dipinto sul latte (si vede solo dove c'è latte: la superficie lo taglia quando scende). */
/** Dove compare la nuvola sul latte (lontano dalla strada della bottiglia): da lì vola nel logo della nav. */
const markPos = () => (isMobile ? { x: view.w * 0.5, y: view.h * 0.84 } : { x: view.w * 0.2, y: view.h * 0.5 });
function drawMark() {
  if (ap.mark <= 0.01) return;
  const c = milk.ctx, s = (Math.min(view.w, view.h) * 0.3 * ap.mark) / 96;
  c.save();
  c.globalCompositeOperation = 'source-atop';
  const mp = markPos();
  c.translate(mp.x - 48 * s, mp.y - 30 * s); c.scale(s, s);
  c.fillStyle = '#0a1466'; c.fill(cloudPath);
  c.restore();
}
let GLready = false;
/** Dove sta la bottiglia durante il caricamento (frazioni dello schermo) e dove va il contatore. */
const LD = () => (isMobile ? { x: 0.3, h: 0.36, nx: 0.68 } : { x: 0.37, h: 0.52, nx: 0.63 });
function tickApertura(dt) {
  if (ap.phase !== 'load') return;
  const elapsed = (performance.now() - load.t0) / 1000 / LENTO;
  const real = elapsed > 6 || load.forced ? 1 : load.total ? load.done / load.total : 0;
  const minTime = rm ? 0.5 : 1.55;
  load.shown = Math.min(real * 100, load.shown + dt * (100 / minTime) * (load.forced ? 4 : 1));
  const int = Math.round(load.shown);
  if (int !== ap.int) { ap.conta.textContent = int; ap.int = int; }
  if (!rm) {
    milk.level = 0.07 + 0.9 * (load.shown / 100);
    const x = view.w / 2, s = milk.surfaceAt(x), slope = (milk.surfaceAt(x + 60) - milk.surfaceAt(x - 60)) / 120;
    const y = Math.max(s, ap.n.offsetHeight * 1.2);
    if (GLready) ap.n.style.left = (LD().nx * 100).toFixed(1) + '%';
    ap.n.style.transform = `translate3d(-50%, ${y.toFixed(1)}px, 0) translateY(-80%) rotate(${(Math.atan(slope) * 57.3 * 0.8).toFixed(2)}deg)`;
  }
  if (load.shown >= 100 && ap.built && (load.done >= load.total || elapsed > 6 || load.forced)) reveal();
}
let lastTick = performance.now();
gsap.ticker.add(() => {
  const now = performance.now(), dt = Math.min(0.05, (now - lastTick) / 1000) / LENTO;
  lastTick = now;
  milk.ptr.x = raw.x; milk.ptr.y = raw.y; milk.ptr.vx = raw.vx; milk.ptr.vy = raw.vy;
  raw.vx *= 0.8; raw.vy *= 0.8;
  tickApertura(dt);
  if (frame) frame(dt);
  milk.step(dt); milk.draw();
  if (ap.phase !== 'done') drawMark();
});
let frame = null;
const skip = () => { if (ap.phase === 'load') load.forced = true; else if (ap.phase === 'out' && ap.tl) ap.tl.progress(1); };
ap.el.addEventListener('click', skip);
window.addEventListener('keydown', (e) => { if (ap.phase !== 'done' && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { e.preventDefault(); skip(); } });

track(document.fonts.load('400 1em "Bagel Fat One"'));
track(document.fonts.load('500 1em Figtree'));
track(document.fonts.load('700 1em Figtree'));

/* ------------------------------------------------------------------ */
/* Il modello 3D (se c'è WebGL2)                                       */
/* ------------------------------------------------------------------ */
function webglOK() {
  if (new URLSearchParams(location.search).has('nowebgl')) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; }
}
let stage = null;
if (webglOK()) {
  try {
    const m = await track(import('./bottle3d.js'));
    stage = m.createStage($('#gl'), { mobile: isMobile });
    await track(new Promise((res) => { stage.warm(); requestAnimationFrame(res); }));
  } catch (e) { console.warn(e); stage = null; }
}
const GL = !!stage;
GLready = GL;
root.classList.add(GL ? 'has-gl' : 'no-gl');
if (!GL) $('#gl').remove();

const pointer = createPointer({ smooth: 0.07 });
const cursor = customCursor();
if (cursor) {
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest && e.target.closest('[data-cursor]');
    cursor.classList.toggle('is-act', !!el);
    cursor.dataset.label = el ? el.dataset.cursor : '';
  });
  window.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
  window.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
}

/* ------------------------------------------------------------------ */
/* Nav: chiara sul blu, scura su latte e giallo                        */
/* ------------------------------------------------------------------ */
const nav = $('#nav');
const setNav = (dark) => nav.classList.toggle('nav--dark', dark);
const navSecs = $$('section[data-nav]');
let lastY = 0;
function updateNav() {
  for (const s of navSecs) {
    const r = s.getBoundingClientRect();
    if (r.top <= 40 && r.bottom > 40) { setNav(s.id === 'rovescio' ? pour.p > 0.9 : s.dataset.nav === 'dark'); break; }
  }
  const y = window.scrollY;
  if (Math.abs(y - lastY) > 6) { nav.classList.toggle('nav--hide', y > lastY && y > view.h * 0.6); lastY = y; }
}
window.addEventListener('scroll', updateNav, { passive: true });

/* ------------------------------------------------------------------ */
/* Forme piatte sui piani di profondità                                */
/* ------------------------------------------------------------------ */
const C = { blud: 'var(--blu-d)', latte: 'var(--latte)', sole: 'var(--sole)', avena: 'var(--avena)', mandorla: 'var(--mandorla)', fondo: '#17249a' };
const VB = { goccia: '0 0 40 56', tondo: '0 0 40 40', schizzo: '0 0 80 60', chicco: '0 0 30 56', mandorla: '0 0 40 60' };
/** Crea una forma: [tipo, x%, y%, lato in vmin, colore, profondità, rotazione, soloDesktop] */
function fx(parent, [kind, x, y, size, color, depth, rot = 0, desktopOnly = false], i = 0) {
  if (desktopOnly && isMobile) return null;
  const el = document.createElement('span');
  el.className = 'fx';
  el.dataset.depth = depth;
  el.style.cssText = `left:${x}%;top:${y}%;width:${size}vmin;color:${color};--r:${rot}deg;--t:${6 + (i % 4)}s;--d:${-i * 0.8}s`;
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', VB[kind]);
  svg.setAttribute('fill', 'currentColor');
  const use = document.createElementNS(SVG, 'use');
  use.setAttribute('href', '#s-' + kind);
  svg.appendChild(use);
  el.appendChild(svg);
  parent.appendChild(el);
  return el;
}
const PLANES = {
  hero: {
    back: [['tondo', 3, 56, 34, C.blud, -1.2], ['goccia', 80, 8, 13, C.blud, -1.6, 18], ['schizzo', 78, 60, 26, C.blud, -1, -10], ['tondo', 29, 10, 9, C.blud, -1.8], ['goccia', 13, 20, 8, C.blud, -1.4, -20]],
    mid: [['goccia', 40.5, 74, 3.2, C.sole, 1.4, 24], ['goccia', 43, 81, 2.2, C.sole, 1.8, 10], ['goccia', 62, 17, 2.8, C.sole, 1.2, -16, true], ['goccia', 22, 72, 3, C.latte, 1.6, -12, true], ['goccia', 73, 73, 3.6, C.latte, 1.3, 14, true], ['tondo', 91, 36, 2.4, C.latte, 1.9]],
    front: [['goccia', 5, 23, 12, C.latte, 3.6, -14], ['goccia', 88, 63, 9.5, C.sole, 4.2, 16], ['schizzo', -7, 58, 17, C.latte, 3, 12, true]],
  },
  rovescio: {
    back: [['tondo', 70, 60, 30, C.blud, -1.4], ['goccia', 8, 10, 14, C.blud, -1.8, -14], ['schizzo', 16, 66, 22, C.blud, -1.1, 8, true]],
    front: [['goccia', 3, 9, 11, C.latte, 3.4, -16], ['goccia', 89, 12, 8.5, C.sole, 4, 14], ['goccia', 60, 84, 8, C.latte, 3.8, 8, true]],
  },
  finale: {
    back: [['tondo', 60, 4, 36, C.blud, -1.3], ['goccia', 6, 52, 16, C.blud, -1.7, -12], ['schizzo', 82, 44, 20, C.blud, -1, 10]],
    front: [['goccia', 5, 33, 10, C.sole, 3.8, -12], ['goccia', 88, 27, 12, C.latte, 3.2, 14]],
  },
};
for (const [id, planes] of Object.entries(PLANES)) {
  const s = document.getElementById(id);
  for (const [name, items] of Object.entries(planes)) {
    const host = $(`[data-plane="${name}"]`, s);
    items.forEach((it, i) => fx(host, it, i));
  }
}

/* ------------------------------------------------------------------ */
/* Colature: un gambo che si allunga (scaleY) e una goccia in punta     */
/* che cresce, si stacca e cade. Le guida lo scroll: più scorri, più    */
/* cola. Stesso pezzo per le lettere e per i bordi tra le sezioni.      */
/* ------------------------------------------------------------------ */
function makeDrip(host, before = null) {
  const el = document.createElement('span');
  el.className = 'drip';
  el.innerHTML = '<i class="drip__stem"></i><i class="drip__bulb"></i>';
  const fall = document.createElement('i');
  fall.className = 'drip__fall';
  host.insertBefore(el, before); host.insertBefore(fall, before);
  return { el, stem: el.firstChild, bulb: el.lastChild, fall, len: 100, k: 0, phase: 0, rate: 1.5, falling: false, x: 0, top: 0, w: 10 };
}
function placeDrip(d, x, top, w, len) {
  d.x = x; d.top = top; d.w = w; d.len = len;
  d.el.style.cssText = `left:${x.toFixed(1)}px;top:${top.toFixed(1)}px;width:${w.toFixed(1)}px;height:${len.toFixed(1)}px`;
  d.fall.style.cssText = `left:${x.toFixed(1)}px;top:${top.toFixed(1)}px;width:${w.toFixed(1)}px;margin-top:${(-0.8 * w).toFixed(1)}px`;
}
function releaseDrip(d, dist) {
  if (d.falling) return;
  d.falling = true;
  gsap.fromTo(d.fall, { y: d.k * d.len, scaleY: 1, scaleX: 1, autoAlpha: 1 }, {
    y: d.k * d.len + dist, scaleY: 1.9, scaleX: 0.78, duration: 0.8, ease: 'power2.in',
    onComplete: () => { gsap.set(d.fall, { autoAlpha: 0 }); d.falling = false; },
  });
}
/** G = quanto è colata la famiglia (0..1+), adv = scroll percorso in schermate, vel = velocità normalizzata. */
function updateDrips(list, G, adv, vel, dt, t) {
  for (const d of list) {
    if (!rm) {
      d.phase += adv * d.rate + dt * 0.035;
      if (d.phase >= 1) { d.phase -= 1; if (G > 0.35) releaseDrip(d, view.h * 0.7); }
    }
    const breath = rm ? 0 : Math.sin(t * 1.3 + d.rate * 9) * 0.03;
    const L = G * (0.44 + 0.56 * d.phase + breath) * (1 + Math.min(1, Math.abs(vel)) * 0.35);
    d.k += (L - d.k) * Math.min(1, dt * 9);
    d.stem.style.transform = `scaleY(${Math.max(0, d.k).toFixed(3)})`;
    d.bulb.style.transform = `translate3d(0, ${(d.k * d.len).toFixed(1)}px, 0) scale(${(Math.min(1, G * 2.5) * (0.6 + 0.4 * d.phase)).toFixed(3)})`;
  }
}

/* Parole che colano: caratteri + colature agganciate alle lettere (misurate sul layout) */
// [indice lettera, posizione orizzontale nella lettera 0..1, lunghezza in em]
const DRIPS = {
  Bevi: [[0, 0.3, 0.62], [1, 0.52, 0.34], [3, 0.5, 0.48]],
  nuvole: [[0, 0.24, 0.46], [2, 0.5, 0.3], [4, 0.5, 0.66], [5, 0.56, 0.36]],
  nuvola: [[0, 0.24, 0.5], [1, 0.62, 0.32], [3, 0.5, 0.38], [4, 0.5, 0.64], [5, 0.7, 0.42]],
};
function buildWord(el) {
  const text = el.dataset.word;
  const chars = [...text].map((ch) => { const s = document.createElement('span'); s.className = 'hc'; s.textContent = ch; el.appendChild(s); return s; });
  const probe = document.createElement('i');
  probe.className = 'probe';
  el.appendChild(probe);
  const drips = (DRIPS[text] || []).map(([ci, xf, len], i) => Object.assign(makeDrip(el, el.firstChild), { ci, xf, lenEm: len, phase: (i * 0.37 + 0.2) % 1, rate: 1.1 + ((i * 7) % 5) * 0.32 }));
  const w = { el, chars, probe, drips, G: rm ? 1 : 0, popped: rm };
  w.layout = () => {
    const fs = parseFloat(getComputedStyle(el).fontSize), base = probe.offsetTop;
    for (const d of drips) {
      const c = chars[d.ci], dw = fs * 0.13;
      placeDrip(d, c.offsetLeft + c.offsetWidth * d.xf - dw / 2, base - fs * 0.17, dw, fs * d.lenEm);
    }
  };
  return w;
}
const words = Object.fromEntries($$('[data-word]').map((el) => [el.dataset.word, buildWord(el)]));

/* Bordi che colano tra una sezione e l'altra: il colore di sopra scende in quella di sotto */
const EDGE = [[4, 5.5, 0.55], [13, 3, 0.9], [24, 7, 0.4], [37, 2.6, 0.7], [58, 4.5, 0.5], [71, 2.4, 1], [82, 6.5, 0.6], [93, 3.4, 0.8]];
const edges = $$('section[data-colata]').map((s) => {
  const host = document.createElement('div');
  host.className = 'colata';
  host.style.color = `var(--${s.dataset.colata})`;
  host.setAttribute('aria-hidden', 'true');
  s.appendChild(host);
  const list = EDGE.filter((_, i) => !isMobile || i % 2 === 0).map(([x, w, l], i) => Object.assign(makeDrip(host), { xp: x, wv: w, lf: l, phase: (i * 0.29) % 1, rate: 0.9 + (i % 4) * 0.35 }));
  return { sec: s, host, list, G: rm ? 0.8 : 0 };
});
function layoutEdges() {
  const vmin = Math.min(view.w, view.h) / 100;
  for (const e of edges) {
    const W = e.host.offsetWidth, H = view.h * (isMobile ? 0.13 : 0.2);
    for (const d of e.list) placeDrip(d, (d.xp / 100) * W, -2, d.wv * vmin * (isMobile ? 1.5 : 1), H * d.lf);
  }
}

/* ------------------------------------------------------------------ */
/* Ripiego senza WebGL: bottiglia a 6 viste renderizzate dal modello 3D */
/* ------------------------------------------------------------------ */
const VIEWS = [['b0', false], ['b60', false], ['b120', false], ['b180', false], ['b240', false], ['b300', false]];
function makeBottle(host) {
  const split = host.dataset.bottle === 'split';
  let cap = null;
  const frames = VIEWS.map(([name, flip], k) => {
    const fr = document.createElement('span');
    fr.className = 'fr' + (flip ? ' flip' : '');
    const add = (src, cls) => { const im = new Image(); im.src = `media/${src}.webp`; im.alt = ''; im.draggable = false; if (cls) im.className = cls; fr.appendChild(im); return im; };
    if (k === 0 && split) { add('b0-body'); cap = add('b0-cap', 'cap'); } else add(name);
    host.appendChild(fr);
    return { fr, o: -1, z: -1 };
  });
  const b = { host, cap, angle: 0 };
  b.set = (deg) => {
    b.angle = deg;
    const a = ((deg % 360) + 360) % 360, s = a / 60, i = Math.floor(s) % 6, f = s - Math.floor(s), j = (i + 1) % 6;
    const tt = ease(span(f, 0.22, 0.78));
    frames.forEach((fm, k) => {
      const o = k === i ? 1 : k === j ? +tt.toFixed(3) : 0, z = k === j ? 2 : 1;
      if (fm.o !== o) { fm.fr.style.opacity = o; fm.o = o; }
      if (fm.z !== z) { fm.fr.style.zIndex = z; fm.z = z; }
    });
    host.style.transform = `scaleX(${(1 - 0.07 * Math.sin(Math.PI * f)).toFixed(4)})`;
  };
  b.set(0);
  return b;
}
const sprite = GL ? null : { hero: makeBottle($('#heroBottle [data-bottle]')), pour: makeBottle($('#pourBottle [data-bottle]')) };
if (!GL) ['b0', 'b60', 'b120', 'b180', 'b240', 'b300', 'b0-body', 'b0-cap'].forEach((n) => track(preload(`media/${n}.webp`)));

/* ------------------------------------------------------------------ */
/* Stato delle quattro bottiglie e trascinamento con inerzia            */
/* ------------------------------------------------------------------ */
// drag: angolo accumulato trascinando; dv: velocità che si spegne da sola; kick: giri regalati da clic e ingressi
const B = [0, 1, 2, 3].map((i) => ({ i, drag: 0, dv: 0, kick: 0, hop: 0, hover: 0, up: 0, e: rm ? 1 : 0, held: false }));
function dragOn(el, b, { onTap } = {}) {
  let down = null, moved = false;
  el.style.touchAction = 'pan-y';
  el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, t: performance.now() }; moved = false; b.held = true; b.dv = 0; });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, now = performance.now();
    if (!moved && Math.abs(dx) < 6) return;
    moved = true;
    b.drag += dx * 0.55;
    b.dv = (dx * 0.55) / Math.max(8, now - down.t) * 16.7;
    down.x = e.clientX; down.t = now;
  }, { passive: true });
  const up = () => { if (down) { down = null; b.held = false; } };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  el.addEventListener('click', (e) => { if (moved) { moved = false; e.stopImmediatePropagation(); return; } if (onTap) onTap(e); });
}
const kick = (b, turns = 1, d = 1.4) => gsap.to(b, { kick: b.kick + 360 * turns, duration: rm ? 0.01 : d, ease: 'power3.inOut', overwrite: 'auto' });

/* ------------------------------------------------------------------ */
/* Visibilità delle sezioni e piani                                    */
/* ------------------------------------------------------------------ */
const visible = new Set();
const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id))), { rootMargin: '10% 0px' });
$$('main section[id]').forEach((s) => io.observe(s));
const depthEls = $$('main section[id]').map((s) => ({
  id: s.id,
  els: $$('[data-depth]', s).filter((el) => !el.closest('.rain')).map((el) => ({ el, d: parseFloat(el.dataset.depth) || 0, rep: s.id === 'hero' && !!el.closest('.plane--mid, .plane--front'), rx: 0, ry: 0, cx: 0, cy: 0 })),
}));
const K = isMobile ? 0.55 : 1;
const sec = { hero: $('#hero'), rov: $('#rovescio'), gamma: $('#gamma'), ing: $('#ingredienti'), uso: $('#uso'), fin: $('#finale') };
const rectOf = (el) => { const r = el.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, h: el.offsetHeight }; };

/* ------------------------------------------------------------------ */
/* 1. HERO                                                             */
/* ------------------------------------------------------------------ */
const hero = { p: 0, btn: $('.hero__bottle-btn') };
progress('#hero', (p) => { hero.p = p; }, { start: 'top top', end: 'bottom top' });
dragOn(hero.btn, B[0], { onTap: () => kick(B[0], 1, 1.5) });
const intro = { on: false, spin: 0, swing: 0, sink: 0, k: 0 };

/* ------------------------------------------------------------------ */
/* 2. ROVESCIAMENTO (pinned, scrub)                                    */
/* ------------------------------------------------------------------ */
const pour = {
  p: 0, stageEl: $('.rovescio__stage'), box: $('#pourBottle'), cover: $('#cover'), end: $('#poolText'), go: $('.rovescio__go'), deg: $('#deg'),
  back: $('.rovescio__back span'), claims: $$('.claim'), planeB: $('#rovescio [data-plane="back"]'), planeF: $('#rovescio [data-plane="front"]'),
  lastDeg: -1, covered: false, geo: null,
};
const CLAIM_WIN = [[0.04, 0.2], [0.22, 0.38], [0.4, 0.54]];
let pourST = null;
if (!rm) pourST = progress('#rovescio', (p) => { pour.p = p; }, { start: 'top top', end: '+=440%', pin: true, anticipatePin: 1 });
dragOn(pour.stageEl, B[0]);
// la scena pinned è un contesto di impilamento sotto la tela 3D: le frasi escono in un livello fisso sopra la bottiglia
if (!rm) { const cl = $('.claims'); cl.classList.add('claims--fixed'); document.body.appendChild(cl); }
const flipOf = (P) => ease(span(P, 0.64, 0.77));
const capOf = (P) => ease(span(P, 0.575, 0.655));
const levelOf = (P) => ease(span(P, 0.79, 0.93)) * 1.14;

/** Tutto ciò che nella scena non è la bottiglia: frasi, contagradi, piani, copertura finale. */
function renderPourDom() {
  const P = pour.p, vw = view.w, vh = view.h;
  const shown = Math.round(clamp(360 * span(P, 0, 0.56), 0, 360));
  if (shown !== pour.lastDeg) { pour.deg.textContent = shown; pour.lastDeg = shown; }
  // nei primi piani (tappo, etichetta) la bottiglia riempie lo schermo: il contagradi si fa da parte invece di finirle sotto
  const close = Math.max(ease(span(P, 0.03, 0.08)) * (1 - ease(span(P, 0.17, 0.22))), ease(span(P, 0.21, 0.26)) * (1 - ease(span(P, 0.35, 0.4))));
  pour.deg.parentElement.style.opacity = (1 - close).toFixed(3);
  pour.claims.forEach((el, k) => {
    const [a, b] = CLAIM_WIN[k];
    const inn = ease(span(P, a, a + 0.04)), out = ease(span(P, b - 0.04, b));
    el.style.opacity = (inn * (1 - out)).toFixed(3);
    el.style.transform = `translate3d(0, ${((1 - inn) * 44 - out * 44).toFixed(1)}px, 0)`;
  });
  const gi = ease(span(P, 0.555, 0.6)), gout = ease(span(P, 0.7, 0.75));
  pour.go.style.opacity = (gi * (1 - gout)).toFixed(3);
  pour.go.style.transform = `translate3d(0, ${((1 - gi) * 30).toFixed(1)}px, 0)`;
  pour.back.style.transform = `translate3d(${(-P * vw * 0.7).toFixed(1)}px, 0, 0)`;
  pour.planeB.style.transform = `translate3d(0, ${(P * 50).toFixed(1)}px, 0)`;
  pour.planeF.style.transform = `translate3d(0, ${((0.4 - P) * vh * 0.5).toFixed(1)}px, 0)`;
  const e = span(P, stage ? 0.905 : 0.94, stage ? 0.94 : 0.975);
  pour.end.style.opacity = pour.covered ? e.toFixed(3) : 0;
  pour.end.style.transform = `translate3d(0, ${((1 - ease(e)) * 40).toFixed(1)}px, 0)`;
}
/** Versione 3D: getto a metaball dalla bocca vera della bottiglia, pozza con onde che sale e copre lo schermo;
 *  quando copre tutto lascia il posto al fondo latte della pagina (stesso colore esatto). */
function pourGL() {
  // coperto appena il bordo della pozza supera la cima dello schermo: niente fotogrammi vuoti prima della scritta
  const P = pour.p, covered = P > 0.72 && 0.05 + levelOf(P) * 1.02 > 1.1;
  if (covered !== pour.covered) { pour.covered = covered; pour.cover.style.opacity = covered ? 1 : 0; }
  if (covered || P < 0.72) return;
  stage.pool.level = 0.05 + levelOf(P) * 1.02;
  stage.stream.bottle = stage.bottles[0];
  stage.stream.target = 'pool';
  stage.stream.flow = span(P, 0.735, 0.775) * (1 - span(P, 0.91, 0.93));
}
/** Il latte della scena (ripiego 2D): esce dalla bocca (x, y) lungo la direzione (dx, dy), la pozza sale e copre lo schermo. */
let milkWant = false;
function pourMilk(mouth, dir) {
  const P = pour.p, lvl = levelOf(P);
  const full = P > 0.94 && milk.by < -50;
  if (full !== pour.covered) {
    pour.covered = full;
    pour.cover.style.opacity = full ? 1 : 0;
    if (!full && P > 0.72) { milk.enable(true); milk.snap(lvl); }
  }
  if (P <= 0.72 || pour.covered) return;
  milkWant = true;
  milk.sink = null;
  milk.level = lvl;
  const flow = span(P, 0.735, 0.775) * (1 - span(P, 0.91, 0.93));
  if (flow > 0.02 && mouth) {
    const r0 = clamp(view.w * 0.011, 8, 15) * (0.45 + 0.55 * flow);
    const n = clamp(Math.ceil(frameDt * 260), 3, 14);
    for (let i = 0; i < n; i++) {
      const j = (Math.random() - 0.5) * r0 * 0.8, sp = 250 + Math.random() * 50;
      milk.emit(mouth.x - dir.y * j, mouth.y + dir.x * j, dir.x * sp + (Math.random() - 0.5) * 20, dir.y * sp, r0 * (0.7 + Math.random() * 0.35), false, (i / n) * frameDt);
    }
  }
}

/* ------------------------------------------------------------------ */
/* 3. GAMMA: quattro gusti, stessa bottiglia                           */
/* ------------------------------------------------------------------ */
const gam = { p: 0, cards: $$('.card'), objs: $$('.card__obj') };
progress('#gamma', (p) => { gam.p = p; }, { start: 'top bottom', end: 'bottom top' });
gam.cards.forEach((card, i) => {
  const b = B[i];
  if (finePointer) tilt(card, { max: 7 });
  const over = (on) => { gsap.to(b, { hover: on ? 1 : 0, duration: rm ? 0.01 : 0.55, ease: on ? 'back.out(2)' : 'power3.out', overwrite: 'auto' }); };
  card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { over(true); if (!rm) kick(b, 1, 1.1); } });
  card.addEventListener('pointerleave', () => over(false));
  card.addEventListener('focus', () => over(true)); card.addEventListener('blur', () => over(false));
  dragOn(card, b, {
    onTap: () => {
      const on = !card.classList.contains('is-up');
      gam.cards.forEach((c, k) => { c.classList.remove('is-up'); c.setAttribute('aria-pressed', 'false'); gsap.to(B[k], { up: 0, duration: 0.5, ease: 'power3.out', overwrite: 'auto' }); });
      card.classList.toggle('is-up', on);
      card.setAttribute('aria-pressed', String(on));
      if (on) { gsap.to(b, { up: 1, duration: rm ? 0.01 : 0.7, ease: 'back.out(2.2)', overwrite: 'auto' }); if (!rm) kick(b, 1, 1.2); }
    },
  });
});
if (!rm) {
  gsap.from(gam.cards, { y: 90, autoAlpha: 0, duration: 0.9, ease: 'back.out(1.4)', stagger: 0.09, scrollTrigger: { trigger: '.cards', start: 'top 82%' } });
  // le bottiglie entrano dall'alto girando, una dopo l'altra, e atterrano nelle card
  const tl = gsap.timeline({ paused: true });
  B.forEach((b, i) => tl.to(b, { e: 1, duration: 1.25, ease: 'back.out(1.25)' }, i * 0.11));
  ScrollTrigger.create({ trigger: '.cards', start: 'top 80%', onEnter: () => tl.play(), onLeaveBack: () => tl.pause(0) });
  if (!GL) gsap.from('.card__obj', { yPercent: 40, duration: 1.1, ease: 'back.out(1.8)', stagger: 0.09, scrollTrigger: { trigger: '.cards', start: 'top 82%' } });
}

/* ------------------------------------------------------------------ */
/* 4. INGREDIENTI: pioggia di chicchi e mandorle su tre piani          */
/* ------------------------------------------------------------------ */
const rain = { p: 0.5, items: [] };
{
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const layers = [
    { name: 'back', n: isMobile ? 9 : 16, size: [3, 6], speed: 0.28, depth: -1.2, kinds: [['chicco', C.fondo], ['mandorla', C.fondo], ['goccia', C.fondo]], xs: () => rnd() * 96 },
    { name: 'mid', n: isMobile ? 7 : 12, size: [5, 8.5], speed: 0.75, depth: 1.4, kinds: [['chicco', C.avena], ['mandorla', C.mandorla], ['chicco', C.avena], ['goccia', C.sole]], xs: () => rnd() * 94 },
    { name: 'front', n: isMobile ? 4 : 7, size: [11, 17], speed: 1.55, depth: 3.6, kinds: [['chicco', C.avena], ['mandorla', C.mandorla], ['goccia', C.latte]], xs: (i) => (i % 2 ? 78 + rnd() * 16 : -3 + rnd() * 16) },
  ];
  for (const L of layers) {
    const host = $(`[data-rain="${L.name}"]`);
    for (let i = 0; i < L.n; i++) {
      const [kind, color] = pick(L.kinds);
      const size = L.size[0] + rnd() * (L.size[1] - L.size[0]);
      const rot = Math.round(rnd() * 360);
      const el = fx(host, [kind, L.xs(i), ((i + rnd() * 0.8) / L.n) * 100, size * (kind === 'goccia' ? 0.6 : 1), color, L.depth, rot]);
      if (L.name === 'back') el.style.setProperty('--riga', 'var(--notte)');
      rain.items.push({ el, svg: el.firstChild, speed: L.speed * (0.8 + rnd() * 0.4), depth: L.depth, rot, spin: (rnd() - 0.5) * 240, hx: 0, hy: 0, px: 0, py: 0, tw: 0, front: L.name !== 'back' });
    }
  }
  progress('#ingredienti', (p) => { rain.p = p; }, { start: 'top bottom', end: 'bottom top' });
}
function measureRain() {
  const top = sec.ing.getBoundingClientRect().top;
  for (const it of rain.items) { it.hx = it.el.offsetLeft + it.el.offsetWidth / 2; it.hy = it.el.offsetTop + it.el.offsetHeight / 2; }
  rain.top = top + window.scrollY;
}
/** Piove con lo scroll; i pezzi dei piani davanti scappano dal puntatore e ruotano quando li sfiori. */
function renderRain(vel) {
  const vh = view.h, p = rm ? 0.5 : rain.p, top = rain.top - window.scrollY;
  for (const it of rain.items) {
    let y = (p - 0.5) * it.speed * vh * 1.5 + pointer.sy * it.depth * 26 * K;
    let x = pointer.sx * it.depth * 26 * K;
    if (it.front && !rm && raw.x > -500) {
      const dx = it.hx + x - raw.x, dy = top + it.hy + y - raw.y, d = Math.hypot(dx, dy), R = 190;
      const f = d < R ? (1 - d / R) : 0;
      it.px += ((d > 0.1 ? (dx / d) * f * 90 : 0) - it.px) * 0.12; it.py += ((d > 0.1 ? (dy / d) * f * 90 : 0) - it.py) * 0.12;
      it.tw += (f * 80 - it.tw) * 0.1;
      x += it.px; y += it.py;
    }
    it.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    it.svg.style.transform = `rotate(${(it.rot + (p - 0.5) * it.spin * it.speed + it.tw + vel * 40 * it.speed).toFixed(1)}deg)`;
  }
}

/* ------------------------------------------------------------------ */
/* 5. COME SI USA: agita, versa, monta                                 */
/* ------------------------------------------------------------------ */
const uso = { p: 0, box: $('#usoBottle'), foam: $('#usoFoam'), cup: $('.uso__cup'), stageEl: $('.uso__stage'), img: $('#usoBottle img') };
progress('#uso', (p) => { uso.p = p; }, { start: 'top top', end: 'bottom bottom' });
dragOn(uso.stageEl, B[0]);
/** Valori della scena per il progresso p: scossa, rollio (gradi, antiorario negativo), tappo, getto, schiuma. */
function usoState(t) {
  const p = rm ? 0 : uso.p;
  const shakeAmt = span(p, 0.02, 0.08) * (1 - span(p, 0.26, 0.34));
  const wob = Math.sin(p * 190);
  const tip = ease(span(p, 0.4, 0.52)) - ease(span(p, 0.67, 0.78));
  const f = span(p, 0.72, 0.9);
  return {
    shake: wob * 15 * shakeAmt, lift: shakeAmt * Math.abs(wob) * -0.04, tip,
    cap: ease(span(p, 0.33, 0.4)) - ease(span(p, 0.78, 0.85)),
    flow: span(p, 0.5, 0.54) * (1 - span(p, 0.63, 0.67)),
    foam: f <= 0 ? 0 : Math.max(0, 1 + Math.sin(f * Math.PI) * 0.22 * (1 - f) - (1 - f) * (1 - f) + (rm ? 0 : Math.sin(t * 2) * 0.02 * f)),
  };
}
/** Versione 3D: tazza vera, il getto la riempie, la schiuma (metaball) cresce a nuvola. */
function usoGL(s) {
  const c = uso.cup.getBoundingClientRect();
  const on = c.bottom > -50 && c.top < view.h + 50;
  stage.cup.on = on;
  if (!on) return;
  stage.cup.rect = { cx: c.left + c.width * 0.2, cy: c.top + c.height * 0.5, h: c.height * 0.87 };
  const p = rm ? 0 : uso.p;
  stage.cup.fill = rm ? 0.7 : span(p, 0.52, 0.68) * 0.72 + span(p, 0.74, 0.9) * 0.08;
  stage.cup.foam = rm ? 0.8 : clamp(s.foam, 0, 1.15);
  if (s.flow > 0.02) { stage.stream.bottle = stage.bottles[0]; stage.stream.flow = s.flow; stage.stream.target = 'cup'; }
}
function usoMilk(s, mouth, dir) {
  if (s.flow <= 0.02 && !(milk.on && milk.drops.length && visible.has('uso'))) return;
  milkWant = true;
  const c = uso.cup.getBoundingClientRect();
  milk.sink = { x0: c.left, x1: c.left + c.width * 0.8, y: c.top + c.height * 0.12 };
  if (milk.level > -0.05) milk.snap(-0.1);
  if (s.flow > 0.02 && mouth) {
    const r0 = clamp(uso.stageEl.offsetHeight * 0.013, 4.5, 10) * (0.5 + 0.5 * s.flow);
    const n = clamp(Math.ceil(frameDt * 220), 3, 12);
    for (let i = 0; i < n; i++) milk.emit(mouth.x + (Math.random() - 0.5) * r0 * 0.6, mouth.y + (Math.random() - 0.5) * r0 * 0.6, dir.x * 120 + (Math.random() - 0.5) * 12, dir.y * 120 + 40, r0 * (0.75 + Math.random() * 0.35), true, (i / n) * frameDt);
  }
}

/* ------------------------------------------------------------------ */
/* 6. FINALE: le quattro bottiglie salgono dal bordo                   */
/* ------------------------------------------------------------------ */
const fin = { p: rm ? 1 : 0, slots: $$('.slot') };
const slotOf = [];
fin.slots.forEach((el) => {
  const b = B[+el.dataset.b];
  slotOf[b.i] = el;
  dragOn(el, b, { onTap: () => { if (rm) return; kick(b, 1, 0.9); gsap.fromTo(b, { hop: 0 }, { hop: 1, duration: 0.32, ease: 'power2.out', yoyo: true, repeat: 1 }); } });
});
if (!rm) {
  progress('#finale', (p) => { fin.p = p; }, { start: 'top 75%', end: 'bottom bottom' });
  gsap.from(words.nuvola.chars, { yPercent: 90, rotation: () => gsap.utils.random(-14, 14), autoAlpha: 0, duration: 0.9, ease: 'back.out(1.6)', stagger: 0.06, scrollTrigger: { trigger: '.finale__word', start: 'top 85%' } });
}
function renderFinale() {
  const vh = view.h;
  fin.slots.forEach((el, i) => {
    const b = B[+el.dataset.b];
    const k = GL && b.i === 0 ? 0 : 1 - ease(span(fin.p, 0.25 + i * 0.08, 0.72 + i * 0.08));
    el.style.setProperty('--rise', (k * vh * 0.8 - b.hop * el.offsetHeight * 0.16).toFixed(1) + 'px');
    el._k = k;
  });
  words.nuvola.G = rm ? 1 : span(fin.p, 0.3, 0.95) * 1.2;
}

/* ------------------------------------------------------------------ */
/* Le pose della bottiglia 3D: ogni stazione è un elemento del layout   */
/* (centro e altezza letti dal DOM), tra una stazione e l'altra viaggia */
/* ------------------------------------------------------------------ */
const Z = { aEnd: 0, ingMid: 0 };
const mix = (a, b, f) => { const o = {}; for (const k of ['cx', 'cy', 'h', 'roll', 'pitch', 'spin', 'cap', 'scale', 'fill', 'shadow']) o[k] = lerp(a[k] || (k === 'scale' ? 1 : 0), b[k] || (k === 'scale' ? 1 : 0), f); return o; };
const cam = { x: 0, y: 0, z: 10 };

/** Movimento a riposo: la bottiglia non sta mai ferma (oscilla e gira un poco), così si legge come un oggetto vero.
 *  spin e roll in gradi, bob da -1 a 1 (spostamento verticale in frazioni dell'altezza, lo scala chi lo usa). */
const idle = (t, i = 0) => (rm ? { spin: 0, roll: 0, bob: 0 } : {
  spin: Math.sin(t * 0.55 + i * 1.7) * 24 + Math.sin(t * 0.21 + i) * 10,
  roll: Math.sin(t * 0.9 + i * 2.1) * 2.4,
  bob: Math.sin(t * 1.25 + i * 0.8),
});
/** Caricamento: la bottiglia galleggia sul latte che sale e si riempie insieme al contatore. */
function poseLoader(t) {
  const L = LD(), h = view.h * L.h, cx = view.w * L.x + (rm ? 0 : Math.sin(t * 0.9) * 6);
  const sf = milk.on ? milk.surfaceAt(cx) : view.h * 0.6, slope = milk.on ? (milk.surfaceAt(cx + 40) - milk.surfaceAt(cx - 40)) / 80 : 0;
  return {
    cx, cy: Math.max(sf - h * 0.3 + Math.sin(t * 2.3) * 5, h * 0.62), h, spin: -30 + t * 38, pitch: 4,
    roll: Math.atan(slope) * 57.3 * 0.9 + Math.sin(t * 1.7) * 4, fill: 0.06 + 0.82 * (load.shown / 100), shadow: 0,
  };
}
function poseHeroPour(t) {
  const b = B[0], P = pour.p, vh = view.h;
  const a = rectOf(hero.btn), c = rectOf(pour.box), w = ease(hero.p);
  const o = { cx: lerp(a.cx, c.cx, w), cy: lerp(a.cy, c.cy, w), h: lerp(a.h, c.h, w) };
  const sway = pointer.sx * (finePointer ? 58 : 80);
  const fl = flipOf(P);
  o.spin = -48 * (1 - w) + sway * (1 - 0.7 * w) * (1 - fl) + 360 * w + 360 * span(P, 0, 0.56) + b.drag + b.kick + intro.spin;
  o.roll = 13 * (1 - w) + fl * 150 + pointer.sx * 3 * w * (1 - fl) + intro.swing * Math.sin(t * 3.1) * 24;
  o.pitch = -pointer.sy * 9 * (1 - fl) + Math.sin(fl * Math.PI) * 30 + fl * 14;
  o.cx += -fl * o.h * 0.26; o.cy += -fl * vh * (isMobile ? 0.07 : 0.2);
  const id = idle(t), calm = 1 - fl;
  o.spin += id.spin * calm; o.roll += id.roll * calm; o.cy += id.bob * o.h * 0.012 * calm;
  o.cap = capOf(P);
  o.fill = 0.88 - 0.84 * span(P, 0.745, 0.925);
  o.shadow = 0.7 * (1 - w);
  if (intro.on) {
    // apertura: la stessa bottiglia del caricamento vola dal latte al suo posto tra le parole, poi si assesta
    o.cy += intro.sink * o.h * 0.05;
    if (intro.k < 1) {
      const L = poseLoader(t), k = intro.k, m = mix(L, o, k);
      m.fill = lerp(L.fill, o.fill, k); m.shadow = o.shadow * k;
      return m;
    }
  }
  // camera: si avvicina al tappo (frase 1) e all'etichetta (frase 2), poi torna
  const wc = rm ? 0 : ease(span(P, 0.045, 0.1)) * (1 - ease(span(P, 0.16, 0.215)));
  const wl = rm ? 0 : ease(span(P, 0.225, 0.28)) * (1 - ease(span(P, 0.34, 0.395)));
  if (wc > 0.001 || wl > 0.001) {
    const u = stage.upp, s = o.h * u, bx = (o.cx - view.w / 2) * u, by = -(o.cy - vh / 2) * u, tan2 = 2 * stage.tan, asp = view.w / vh;
    // fy: quota sul modello, vis: quanta bottiglia entra in altezza, side: da che parte finisce (desktop);
    // mob: su mobile di quanto il punto sta sotto il centro dello schermo (le frasi occupano la parte alta)
    const focus = (fy, vis, side, mob) => {
      const d = (vis * s) / tan2, vw = vis * s * asp;
      return isMobile ? { x: bx, y: by + fy * s + mob * vis * s, z: d } : { x: bx - side * vw * 0.2, y: by + fy * s, z: d };
    };
    const fc = focus(0.4, isMobile ? 0.72 : 0.58, 1, 0.05), fl2 = focus(0, isMobile ? 1.55 : 0.86, -1, 0.14);
    cam.x = fc.x * wc + fl2.x * wl; cam.y = fc.y * wc + fl2.y * wl; cam.z = lerp(lerp(10, fc.z, wc), fl2.z, wl);
  } else { cam.x = 0; cam.y = 0; cam.z = 10; }
  return o;
}
function poseCard(i, t) {
  if (B[i].e <= 0.001) return null;                    // non è ancora entrata
  const b = B[i], r = rectOf(gam.objs[i]), sign = i % 2 ? 1 : -1;
  const o = { cx: r.cx, cy: r.cy, h: r.h * 0.97 };
  o.cy += -(1 - b.e) * (view.h * 0.95 + r.h) - (b.hover * 0.11 + b.up * 0.07) * r.h;
  o.scale = 1 + b.hover * 0.07 + b.up * 0.2;
  o.spin = -24 + i * 62 + gam.p * 260 + (1 - b.e) * 720 + b.kick + b.drag + pointer.sx * 28 * (0.4 + b.hover);
  o.roll = sign * 6 * (1 - 2.3 * b.hover) + (1 - b.e) * sign * 40;
  o.pitch = -pointer.sy * (5 + b.hover * 12) + (rm ? 0 : Math.sin(t * 1.4 + i) * 2);
  o.squash = 1; o.fill = 0.88;
  const id = idle(t, i + 1);
  o.spin += id.spin * 0.6 * (1 - b.hover); o.roll += id.roll * 0.7; o.cy += id.bob * r.h * 0.01;
  return o;
}
function poseUso(t, s) {
  const b = B[0], r = rectOf(uso.box);
  const o = { cx: r.cx + pointer.sx * 10, cy: r.cy + s.lift * r.h, h: r.h };
  o.roll = s.shake - 112 * s.tip;
  o.pitch = s.tip * 16 - pointer.sy * 7 * (1 - s.tip);
  o.spin = 58 + uso.p * 220 + s.shake * 3 + pointer.sx * 30 * (1 - s.tip) + b.drag + b.kick;
  o.cap = s.cap;
  o.fill = 0.88 - 0.4 * span(rm ? 0 : uso.p, 0.5, 0.67);
  o.shadow = 0.8 * (1 - s.tip);
  const id = idle(t), calm = 1 - s.tip;
  o.spin += id.spin * 0.5 * calm; o.roll += id.roll * calm; o.cy += id.bob * r.h * 0.01 * calm;
  return o;
}
function poseSlot(i, t) {
  const b = B[i], el = slotOf[i], r = rectOf(el), rr = parseFloat(el.dataset.r || 0);
  const k = el._k || 0, id = idle(t, i + 3);
  return {
    cx: r.cx, cy: r.cy + id.bob * r.h * 0.008, h: r.h, roll: rr + pointer.sx * 4 + (rm ? 0 : Math.sin(t * 1.1 + i * 2) * 1.5),
    pitch: -pointer.sy * 8, spin: i * 84 - 30 + fin.p * 300 + k * 420 + pointer.sx * 46 + b.drag + b.kick + id.spin * 0.5, fill: 0.88, shadow: 0.8,
  };
}
const onScreen = (o) => o && o.cy + o.h * 0.75 > 0 && o.cy - o.h * 0.75 < view.h && o.cx + o.h * 0.6 > 0 && o.cx - o.h * 0.6 < view.w;
let glShown = false;
function renderGL(t, dt) {
  const y = window.scrollY, vh = view.h;
  const poses = [null, null, null, null];
  let camOn = false;
  stage.stream.bottle = null; stage.stream.flow = 0; stage.pool.level = 0; stage.cup.on = false;
  if (ap.phase === 'load') poses[0] = poseLoader(t);
  else if (y < Z.aEnd) {
    if (!pour.covered) { poses[0] = poseHeroPour(t); camOn = true; }
  } else if (y < Z.ingMid) poses[0] = poseCard(0, t);
  else {
    const s = usoState(t), ft = sec.fin.getBoundingClientRect().top, f = ease(span(ft, vh * 0.8, vh * 0.15));
    poses[0] = f <= 0 ? poseUso(t, s) : f >= 1 ? poseSlot(0, t) : mix(poseUso(t, s), poseSlot(0, t), f);
  }
  for (let i = 1; i < 4; i++) poses[i] = y < Z.ingMid ? (y > Z.aEnd - vh * 1.5 ? poseCard(i, t) : null) : poseSlot(i, t);
  if (!camOn) { cam.x = 0; cam.y = 0; cam.z = 10; }
  stage.camera.position.set(cam.x, cam.y, cam.z);
  let any = false;
  stage.bottles.forEach((b3, i) => {
    const o = poses[i];
    if (onScreen(o) || (o && camOn && i === 0)) { stage.place(b3, o); any = true; } else b3.group.visible = false;
  });
  if (visible.has('rovescio') && !rm && y < Z.aEnd) pourGL();
  if (visible.has('uso')) usoGL(usoState(t));
  if (any || stage.busy()) { stage.render(dt); glShown = true; } else if (glShown) { stage.clear(); glShown = false; }
  return poses;
}

/* ------------------------------------------------------------------ */
/* Ripiego senza WebGL: le stesse scene con le immagini                 */
/* ------------------------------------------------------------------ */
function measureFallback() {
  const H = pour.box.offsetHeight;
  pour.geo = { H, cx: pour.box.offsetLeft + pour.box.offsetWidth / 2, cy: pour.box.offsetTop + H / 2 };
  const ub = uso.box, UH = ub.offsetHeight;
  uso.geo = { H: UH };
}
function renderFallback(t) {
  const b = B[0], vh = view.h;
  if (visible.has('hero')) sprite.hero.set(pointer.sx * (finePointer ? 58 : 105) - 48 + b.kick + b.drag + hero.p * 168);
  if (visible.has('rovescio') && !rm && pour.geo) {
    const g = pour.geo, P = pour.p, fl = flipOf(P);
    sprite.pour.set(360 * span(P, 0, 0.56) + pointer.sx * 24 * (1 - span(P, 0.5, 0.57)));
    const rot = fl * 150 + pointer.sx * 3 * (1 - fl);
    const x = -fl * g.H * 0.26 + pointer.sx * 16 * (1 - fl), y = -fl * vh * (isMobile ? 0.07 : 0.2) + pointer.sy * 8 * (1 - fl);
    pour.box.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    const c = capOf(P);
    sprite.pour.cap.style.transform = `translate3d(${(c * g.H * 0.3).toFixed(1)}px, ${(-c * g.H * 0.55).toFixed(1)}px, 0) rotate(${(c * 260).toFixed(1)}deg)`;
    sprite.pour.cap.style.opacity = (1 - span(c, 0.8, 1)).toFixed(3);
    const th = (rot * Math.PI) / 180, r = g.H * 0.44, sr = pour.stageEl.getBoundingClientRect();
    pourMilk({ x: sr.left + g.cx + x + r * Math.sin(th), y: sr.top + g.cy + y - r * Math.cos(th) }, { x: Math.sin(th), y: -Math.cos(th) });
  }
  if (visible.has('uso')) {
    const s = usoState(t), rot = s.shake - 112 * s.tip, H = uso.box.offsetHeight;
    uso.box.style.transform = `translate3d(${(pointer.sx * 10).toFixed(1)}px, ${(s.lift * H).toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    const rc = uso.box.parentElement.getBoundingClientRect(), th = (rot * Math.PI) / 180, r = H * 0.45;
    const cx = rc.left + uso.box.offsetLeft + uso.box.offsetWidth / 2 + pointer.sx * 10, cy = rc.top + uso.box.offsetTop + H / 2;
    usoMilk(s, { x: cx + r * Math.sin(th), y: cy - r * Math.cos(th) }, { x: Math.sin(th), y: -Math.cos(th) });
    uso.foam.style.transform = `scale(${s.foam.toFixed(3)})`;
  }
}

/* ------------------------------------------------------------------ */
/* Tipografia che sente la velocità dello scroll                       */
/* ------------------------------------------------------------------ */
const velEls = $$('main section[id]').map((s) => ({ id: s.id, els: $$('.display, .lista__w, .step__v, .claim h2', s) }));
const scroll = { y: 0, v: 0, sk: 0 };

/* ------------------------------------------------------------------ */
/* Ciclo di disegno                                                    */
/* ------------------------------------------------------------------ */
let T = 0, frameDt = 0.016;
function mainFrame(dt) {
  T += dt; frameDt = dt;
  const t = T, p = pointer, y = window.scrollY, vh = view.h;
  const dy = y - scroll.y; scroll.y = y;
  scroll.v += (clamp(dy / Math.max(dt, 0.004) / 2600, -1, 1) - scroll.v) * 0.18;
  const adv = Math.abs(dy) / vh, vel = scroll.v;
  milkWant = false;

  for (const g of depthEls) {
    if (!visible.has(g.id)) continue;
    for (const it of g.els) {
      let dx = p.sx * it.d * 26 * K, dyy = p.sy * it.d * 26 * K;
      if (it.rep && !rm && raw.x > -500) {         // le gocce del hero scappano dal puntatore
        const ex = it.cx - raw.x, ey = it.cy - y - raw.y, d = Math.hypot(ex, ey), R = 170, f = d < R ? 1 - d / R : 0;
        it.rx += ((d > 0.1 ? (ex / d) * f * 80 : 0) - it.rx) * 0.14; it.ry += ((d > 0.1 ? (ey / d) * f * 80 : 0) - it.ry) * 0.14;
        dx += it.rx; dyy += it.ry;
      }
      it.el.style.setProperty('--dx', dx.toFixed(1) + 'px');
      it.el.style.setProperty('--dy', dyy.toFixed(1) + 'px');
    }
  }
  // inerzia del trascinamento
  for (const b of B) { if (!b.held && Math.abs(b.dv) > 0.01) { b.drag += b.dv * dt * 60; b.dv *= Math.pow(0.94, dt * 60); } }
  // titoli: si piegano con la velocità
  if (!rm && Math.abs(vel - scroll.sk) > 0.002) {
    scroll.sk = vel;
    for (const g of velEls) { if (!visible.has(g.id)) continue; for (const el of g.els) el.style.transform = `skewY(${(vel * -5).toFixed(2)}deg)`; }
  }

  if (visible.has('hero')) {
    // il latte che si ritira scopre le parole: scattano e cominciano a colare
    if (intro.on) for (const w of [words.Bevi, words.nuvole]) {
      if (!w.popped) { const r = w.el.getBoundingClientRect(); if (milk.surfaceAt(r.left + r.width / 2) > r.bottom - r.height * 0.2) popWord(w, r); }
    }
    updateDrips(words.Bevi.drips, words.Bevi.G * (1 + hero.p * 0.6), adv, vel, dt, t);
    updateDrips(words.nuvole.drips, words.nuvole.G * (1 + hero.p * 0.6), adv, vel, dt, t);
  }
  if (visible.has('rovescio') && !rm) renderPourDom();
  if (visible.has('ingredienti')) renderRain(vel);
  if (visible.has('finale')) { renderFinale(); updateDrips(words.nuvola.drips, words.nuvola.G, adv, vel, dt, t); }
  for (const e of edges) {
    const r = e.sec.getBoundingClientRect();
    if (r.top > vh * 1.05 || r.top < -vh * 0.6) continue;
    if (!rm) e.G = ease(span(r.top, vh * 0.98, vh * 0.2));
    updateDrips(e.list, e.G, adv, vel, dt, t);
  }

  const poses = GL ? renderGL(t, dt) : (renderFallback(t), null);
  if (cursor) placeCursorLabel(poses);

  if (ap.phase === 'done') milk.enable(milkWant);
}

/* ------------------------------------------------------------------ */
/* Cursore: l'etichetta (GIRA, ALZA, SALTA) si mette accanto alla bottiglia */
/* sotto il puntatore, fuori dal vetro; il puntatore resta un punto.    */
/* ------------------------------------------------------------------ */
const lab = { x: 0, y: 0 };
function bottleBoxes(poses) {
  if (poses) {
    return poses.filter((o) => o && onScreen(o)).map((o) => {
      const r = (o.roll || 0) * Math.PI / 180, h = o.h * (o.scale || 1), hw = h * 0.21, hh = h * 0.5;
      const c = Math.abs(Math.cos(r)), sn = Math.abs(Math.sin(r));
      return { cx: o.cx, cy: o.cy, hw: c * hw + sn * hh, hh: sn * hw + c * hh };
    });
  }
  return $$('.hero__bottle-btn, #pourBottle, .card__obj, #usoBottle, .slot').map((el) => {
    const r = el.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, hw: r.width / 2, hh: r.height / 2 };
  });
}
function placeCursorLabel(poses) {
  let x = 0, y = 0;
  if (cursor.classList.contains('is-act') && raw.x > -500) {
    const box = bottleBoxes(poses).find((b) => Math.abs(raw.x - b.cx) < b.hw + 16 && Math.abs(raw.y - b.cy) < b.hh + 16);
    if (box) {
      let side = raw.x >= box.cx ? 1 : -1;
      const gap = box.hw + 52;
      if (box.cx + side * gap > view.w - 40 || box.cx + side * gap < 40) side = -side;
      x = box.cx + side * gap - raw.x;
      y = clamp(raw.y, box.cy - box.hh + 40, box.cy + box.hh - 40) - raw.y;
    }
  }
  x = Math.round(x); y = Math.round(y);
  if (x !== lab.x || y !== lab.y) { lab.x = x; lab.y = y; cursor.style.setProperty('--lx', x + 'px'); cursor.style.setProperty('--ly', y + 'px'); }
}

/* ------------------------------------------------------------------ */
/* Microinterazioni: pulsanti magnetici                                */
/* ------------------------------------------------------------------ */
if (finePointer && !rm) {
  $$('[data-magnet]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.35); yTo((e.clientY - r.top - r.height / 2) * 0.45); }, { passive: true });
    el.addEventListener('pointerleave', () => { gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)', overwrite: true }); });
  });
}

/* ------------------------------------------------------------------ */
/* Misure                                                              */
/* ------------------------------------------------------------------ */
function measure() {
  view.w = window.innerWidth; view.h = window.innerHeight;
  Object.values(words).forEach((w) => w.layout());
  // desktop: la bottiglia sta al centro del varco tra "Bevi" e "nuvole" (le due parole non sono larghe uguali)
  const wa = words.Bevi.el, wb = words.nuvole.el, hb = $('#heroBottle');
  if (wa.offsetTop === wb.offsetTop) hb.style.setProperty('--gx', ((wa.offsetLeft + wa.offsetWidth + wb.offsetLeft) / 2).toFixed(1) + 'px');
  else hb.style.removeProperty('--gx');
  layoutEdges();
  measureRain();
  const y = window.scrollY, top = (el) => el.getBoundingClientRect().top + y;
  Z.aEnd = pourST ? pourST.end + view.h * 0.6 : top(sec.gamma) - view.h * 0.4;
  Z.ingMid = top(sec.ing) + sec.ing.offsetHeight * 0.5 - view.h * 0.5;
  for (const g of depthEls) for (const it of g.els) if (it.rep) { it.el.style.setProperty('--dx', '0px'); it.el.style.setProperty('--dy', '0px'); const r = it.el.getBoundingClientRect(); it.cx = r.left + r.width / 2; it.cy = r.top + r.height / 2 + y; }
  if (!GL) measureFallback();
}
ScrollTrigger.addEventListener('refresh', measure);
window.addEventListener('resize', () => { milk.resize(); if (GL) stage.resize(); measure(); });
autoReveal();

/* ------------------------------------------------------------------ */
/* Apertura, seconda parte: il loader diventa la hero, pezzo per pezzo  */
/* - la bottiglia del caricamento (già piena) vola al suo posto          */
/* - il latte copre, la nuvola dipinta sul latte vola e diventa il logo  */
/* - il contatore "100" vola nel bollino e diventa "100% vegetale"       */
/* - "Stiamo versando" si srotola nel testo della hero, "Salta" nel suggerimento */
/* - il latte che si ritira lascia il titolo, fatto di latte             */
/* ------------------------------------------------------------------ */
const heroIn = ['.hero__cta'];
const navRest = $$('.nav__links a, .nav__cta');
function popWord(w, r) {
  w.popped = true;
  gsap.fromTo(w.chars, { scaleY: 1.28, scaleX: 0.9, y: -14 }, { scaleY: 1, scaleX: 1, y: 0, duration: 1, ease: 'elastic.out(1, 0.42)', stagger: 0.035, transformOrigin: '50% 100%' });
  gsap.to(w, { G: 1, duration: 1.5, ease: 'elastic.out(1, 0.5)', delay: 0.1 });
  w.chars.forEach((c, i) => {
    const cr = c.getBoundingClientRect();
    for (let k = 0; k < 2; k++) gsap.delayedCall(0.1 + i * 0.06 + k * 0.28 + Math.random() * 0.1, () => { if (ap.phase !== 'done') milk.emit(cr.left + cr.width * (0.2 + Math.random() * 0.6), r.bottom - r.height * 0.18, 0, 30, 4 + Math.random() * 5, true); });
  });
}
/** Un elemento fisso (fuori dal flusso) vola sul bersaglio: posizione e scala, come un FLIP. */
function flyTo(el, target, { duration = 1, ease: e = 'power3.inOut', onComplete } = {}) {
  const a = el.getBoundingClientRect();
  el.style.left = '0px'; el.style.top = '0px'; el.style.transformOrigin = '0 0'; el.style.margin = '0';
  const st = { x: a.left, y: a.top, s: 1 };
  const T = target();
  const s1 = T.h / a.height;
  const set = () => { el.style.transform = `translate3d(${st.x.toFixed(1)}px, ${st.y.toFixed(1)}px, 0) scale(${st.s.toFixed(4)})`; };
  set();
  return gsap.to(st, {
    x: T.cx - (a.width * s1) / 2, y: T.cy - (a.height * s1) / 2, s: s1, duration: rm ? 0.35 : duration, ease: e,
    onUpdate: set, onComplete,
  });
}
const centerOf = (el, hEl = el) => { const r = el.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, h: hEl.offsetHeight }; };
function showHero() {
  measure();
  gsap.set('.bollino', { scale: 0 });
  gsap.set(heroIn, { autoAlpha: 0, y: 40, scale: 0.7 });
  gsap.set('#hero .plane--mid .fx, #hero .plane--front .fx', { autoAlpha: 0, scale: 0.4 });
  gsap.set(['.hero__lead', '.hero__hint'], { clipPath: 'inset(0 100% 0 0)' });
  const logo = $('.nav__logo svg'), logoTxt = $('.nav__logo span');
  gsap.set(logoTxt, { clipPath: 'inset(0 100% 0 0)' });
  gsap.set(navRest, { autoAlpha: 0 });
  root.classList.remove('is-loading');
  intro.on = true; intro.spin = -400; intro.sink = 0;
  if (!rm) gsap.to(intro, { spin: 0, duration: 2.2, ease: 'power3.out' }); else intro.spin = 0;
  if (!GL) gsap.from('#heroBottle', { y: -view.h, rotation: -50, duration: 1.2, ease: 'back.out(1.2)', delay: 0.7 });
  // la nuvola dipinta sul latte e il logo della nav sono la stessa cosa: il logo parte da lì, grande, e va al suo posto
  if (!rm) {
    const r = logo.getBoundingClientRect(), mw = Math.min(view.w, view.h) * 0.3;
    const { x: cx, y: cy } = markPos(), s0 = mw / r.width;
    gsap.set(logo, { x: cx - (r.left + r.width / 2), y: cy - (r.top + r.height / 2), scale: s0, color: '#0a1466', transformOrigin: '50% 50%' });
    ap.mark = 0;
  }
}
function settle(tl, at) {
  tl.to('#hero .plane--mid .fx, #hero .plane--front .fx', { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'back.out(2)', stagger: 0.05, clearProps: 'transform' }, at)
    .to(heroIn, { autoAlpha: 1, y: 0, scale: 1, duration: 0.8, ease: 'back.out(2.2)', clearProps: 'transform' }, Math.max(0, at - 0.15));
  // "Stiamo versando" scende al posto del testo della hero e si srotola in esso; "Salta" fa lo stesso col suggerimento
  const cap = $('.apertura__c span'), skipB = $('#salta');
  tl.add(() => {
    const lead = $('.hero__lead'), hint = $('.hero__hint');
    const lr = lead.getBoundingClientRect(), hr = hint.getBoundingClientRect(), cr = cap.getBoundingClientRect(), sr = skipB.getBoundingClientRect();
    gsap.to(cap, { x: lr.left - cr.left, y: lr.top - cr.top, color: '#fff7e6', duration: rm ? 0.2 : 0.55, ease: 'power3.inOut' });
    gsap.to(skipB, { x: hr.right - sr.right, y: hr.top - sr.top, color: '#fff7e6', duration: rm ? 0.2 : 0.55, ease: 'power3.inOut' });
    gsap.to([cap, skipB], { autoAlpha: 0, duration: 0.15, delay: rm ? 0.1 : 0.32 });
    gsap.to(lead, { clipPath: 'inset(0 0% 0 0)', duration: rm ? 0.3 : 0.9, ease: 'power3.out', delay: rm ? 0.15 : 0.45, clearProps: 'clipPath' });
    gsap.to(hint, { clipPath: 'inset(0 0% 0 0)', duration: rm ? 0.3 : 0.8, ease: 'power3.out', delay: rm ? 0.15 : 0.5, clearProps: 'clipPath' });
  }, Math.max(0, at - 0.35));
}
/** Il contatore (fermo a 100) vola nel bollino e diventa il suo "100%". */
function counterToBadge(tl, at) {
  tl.add(() => {
    ap.conta.textContent = '100%';
    const n = ap.n, bEl = $('.bollino b');
    gsap.to(n, { color: '#0a1466', duration: 0.25 });
    flyTo(n, () => centerOf($('.bollino'), bEl), {
      duration: 1.05,
      onComplete: () => {
        gsap.set(n, { autoAlpha: 0 });
        gsap.fromTo('.bollino', { scale: 0.35 }, { scale: 1, duration: rm ? 0.2 : 0.7, ease: 'back.out(2.6)', clearProps: 'transform' });
      },
    });
    gsap.to(n, { color: '#fff7e6', duration: 0.3, delay: rm ? 0.1 : 0.75 });
  }, at);
}
/** Il logo (partito dalla nuvola sul latte) va al suo posto; il nome e le voci della nav si srotolano dal logo. */
function logoToNav(tl, at) {
  const logo = $('.nav__logo svg'), logoTxt = $('.nav__logo span');
  tl.to(logo, { x: 0, y: 0, scale: 1, duration: rm ? 0.01 : 1.1, ease: 'power3.inOut', clearProps: 'transform' }, at)
    .to(logo, { color: '#fff7e6', duration: 0.4, clearProps: 'color' }, at + (rm ? 0 : 0.55))
    .to(logoTxt, { clipPath: 'inset(0 0% 0 0)', duration: rm ? 0.3 : 0.6, ease: 'power3.out', clearProps: 'clipPath' }, at + (rm ? 0 : 0.95))
    .add(() => {
      const lr = logo.getBoundingClientRect();
      navRest.forEach((el, i) => { const r = el.getBoundingClientRect(); gsap.fromTo(el, { x: rm ? 0 : lr.right - r.left, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: rm ? 0.3 : 0.8, ease: 'power3.out', delay: i * 0.06, clearProps: 'transform' }); });
    }, at + (rm ? 0 : 1.05));
}
function finish() {
  if (ap.phase === 'done') return;
  ap.phase = 'done';
  intro.on = false; intro.spin = 0; intro.swing = 0; intro.sink = 0; intro.k = 1;
  for (const w of [words.Bevi, words.nuvole]) if (!w.popped) { w.popped = true; w.G = 1; }
  root.classList.remove('is-intro');
  gsap.set(['.hero__lead', '.hero__hint', '.nav__logo span'], { clearProps: 'clipPath' });
  gsap.set(['.nav__logo svg', ...navRest, ...$$(heroIn.join(','))], { clearProps: 'transform,opacity,visibility,color' });
  ap.el.remove();
  milkCanvas.classList.remove('is-top');
  milk.enable(false); milk.snap(-0.1);
  root.classList.remove('is-lock');
  root.classList.add('is-ready');
  if (lenis) { lenis.start(); if (location.hash) lenis.scrollTo(location.hash, { immediate: true }); }
  ScrollTrigger.refresh();
}
function land() {
  gsap.fromTo(intro, { sink: 1 }, { sink: 0, duration: 1.2, ease: 'elastic.out(1, 0.38)' });
  // su mobile la griglia delle metaball è rada e le gocce sparse verrebbero a cubetti: lì niente sgocciolio
  if (!GL || isMobile) return;
  // il latte rimasto sul fondo della bottiglia gocciola (gocce 3D)
  const b3 = stage.bottles[0];
  for (let i = 0; i < 6; i++) {
    gsap.delayedCall(0.05 + i * 0.16, () => {
      b3.group.updateMatrixWorld();
      const p = stage.toWorld(0, 0, 0).set(0, -0.47, 0).applyMatrix4(b3.group.matrixWorld);
      p.x += (Math.random() - 0.5) * b3.s * 0.2;
      stage.drip(p, b3.s * (0.018 + Math.random() * 0.012));
    });
  }
}
function reveal() {
  if (ap.phase !== 'load') return;
  ap.phase = 'out';
  ScrollTrigger.refresh();
  if (rm) {
    // versione breve con lo stesso legame: il contatore va nel bollino, il testo del loader in quello della hero
    showHero();
    intro.k = 1;
    const tl = gsap.timeline({ onComplete: finish });
    ap.tl = tl;
    logoToNav(tl, 0);
    counterToBadge(tl, 0);
    settle(tl, 0.4);
    tl.to({}, { duration: 0.6 });
    return;
  }
  const st = { level: milk.level };
  const tl = gsap.timeline({ onUpdate: () => { milk.level = st.level; }, onComplete: finish });
  ap.tl = tl;
  tl.to(st, { level: 0.9, duration: 0.2, ease: 'power2.out' })                       // anticipo: il latte prende fiato
    .to(st, { level: 1.16, duration: 0.42, ease: 'power3.in' })                      // colpo: copre tutto
    .to(ap, { mark: 1, duration: 0.45, ease: 'back.out(2.2)' }, '<0.12')             // sul latte compare la nuvola del marchio
    .to(intro, { k: 1, duration: 1.7, ease: 'power3.inOut', onComplete: land }, 0.3)  // la bottiglia piena va al suo posto
    .add(showHero, 0.84);
  logoToNav(tl, 0.86);                                                                // la nuvola sul latte diventa il logo
  tl.to(st, { level: -0.1, duration: 1.75, ease: 'power2.inOut' }, 1.0)              // il latte si ritira e lascia il titolo
    .add(() => { milk.poke(view.w * 0.3, -5, 160); milk.poke(view.w * 0.72, 4, 160); }, 1.35);
  counterToBadge(tl, 1.0);
  settle(tl, 2.45);
  tl.to({}, { duration: 0.35 });
}

updateNav();
measure();
frame = mainFrame;
ap.built = true;
