// FUCINA — bento neo-brutalista con forme gonfie che escono dalla cornice.
// Meccanica: forme ritagliate su piani davanti al layout (ombra piena, parallasse per profondità, trascinamento con rimbalzo),
// cornice che si inclina in prospettiva con lo scroll, celle che si riassettano con FLIP (solo transform).
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, tilt, autoReveal, splitText, preload, boot, customCursor,
  clamp, lerp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

if (!reducedMotion) document.documentElement.classList.add('js-anim');
ScrollTrigger.config({ ignoreMobileResize: true });

const SHAPES = {
  stella: { alt: 'Stella gonfia gialla e lucida', w: 795, h: 800 },
  fiore: { alt: 'Fiore blu vellutato a sei petali', w: 800, h: 770 },
  sfera: { alt: 'Sfera cromata', w: 800, h: 779 },
  disco: { alt: 'Disco turchese con il bordo zigrinato', w: 742, h: 800 },
  cubo: { alt: 'Cubo di vetro lilla', w: 795, h: 800 },
  anello: { alt: 'Anello gonfio arancio', w: 800, h: 612 },
};

const pointer = createPointer({ smooth: 0.08 });
const PAR = isMobile ? 7 : 12; // px di parallasse per unità di profondità

/* ------------------------------------------------------------------ forme */
let moved = 0;
const countEls = $$('.js-count');
function addMoved(n = 1) {
  moved += n;
  const txt = String(moved).padStart(2, '0');
  countEls.forEach((el) => {
    el.textContent = txt;
    gsap.fromTo(el, { scale: 1.35 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', overwrite: true });
  });
}

const blobs = [];
function makeBlob(el) {
  const shape = el.dataset.shape;
  const meta = SHAPES[shape];
  const sh = new Image();
  sh.className = 'blob__sh'; sh.alt = ''; sh.draggable = false; sh.src = `media/${shape}-ombra.webp`;
  const img = new Image();
  img.className = 'blob__img'; img.alt = meta.alt; img.draggable = false; img.width = meta.w; img.height = meta.h; img.src = `media/${shape}.webp`;
  el.append(sh, img);
  const b = {
    el, sh, img, shape, ar: meta.w / meta.h, depth: parseFloat(el.dataset.depth) || 2,
    x: 0, y: 0, s: 1, rot: 0, lift: 0, cx: null, cy: null, still: false,
    drag: { x: 0, y: 0 }, kick: 0, hov: 0, hovT: 0, seed: Math.random() * 10,
    live: true, dragging: false, dragEnd: 0, scene: el.closest('.scene'),
  };
  let x0 = 0, y0 = 0, far = 0;
  el.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    b.dragging = true; far = 0; b.hovT = 1;
    gsap.killTweensOf(b.drag);
    x0 = e.clientX - b.drag.x; y0 = e.clientY - b.drag.y;
    try { el.setPointerCapture(e.pointerId); } catch { /* puntatore non catturabile */ }
  });
  el.addEventListener('pointermove', (e) => {
    if (!b.dragging) return;
    b.drag.x = e.clientX - x0; b.drag.y = e.clientY - y0;
    far = Math.max(far, Math.hypot(b.drag.x, b.drag.y));
  });
  const release = (e) => {
    if (!b.dragging) return;
    b.dragging = false;
    if (e.pointerType !== 'mouse') b.hovT = 0;
    // rimbalza al suo posto
    gsap.to(b.drag, { x: 0, y: 0, duration: reducedMotion ? 0.01 : 1.25, ease: 'elastic.out(1, 0.4)' });
    if (far > 14) { b.dragEnd = performance.now(); addMoved(1); }
    else if (!reducedMotion) gsap.fromTo(b, { kick: 1 }, { kick: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' });
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') b.hovT = 1; });
  el.addEventListener('pointerleave', () => { if (!b.dragging) b.hovT = 0; });
  blobs.push(b);
  el._blob = b;
  return b;
}

let VW = window.innerWidth, VH = window.innerHeight;
pointer.onFrame((p, t) => {
  const mx = (p.sx + 1) * 0.5 * VW, my = (p.sy + 1) * 0.5 * VH;
  for (const b of blobs) {
    if (!b.live) continue;
    b.hov += (b.hovT - b.hov) * 0.12;
    const d = b.depth;
    const px = p.sx * d * PAR, py = p.sy * d * PAR;
    const calm = reducedMotion || b.still;
    const bob = calm ? 0 : Math.sin(t * 0.9 + b.seed) * (2.5 + d * 1.5);
    const sway = calm ? 0 : Math.sin(t * 0.5 + b.seed * 2) * (1.5 + d * 0.9);
    // le forme più vicine crescono di più quando il puntatore si avvicina
    let near = 0;
    if (b.cx !== null && finePointer && p.active) near = clamp(1 - Math.hypot(mx - b.cx, my - b.cy) / (VW * 0.3));
    const sc = b.s * (1 + (b.hov * 0.03 + near * 0.022) * d + b.kick * 0.1);
    const x = b.x + b.drag.x + px, y = b.y + b.drag.y + py + bob;
    b.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
    const r = b.rot + sway + b.kick * 22 + clamp(b.drag.x * 0.05, -25, 25);
    b.img.style.transform = `rotate(${r.toFixed(2)}deg)`;
    // ombra piena: resta attaccata al foglio, quindi si sposta meno della forma
    const lift = (4 + d * 3.6) * (1 + b.lift * 2.6 + (b.hov + near) * 0.7) * (isMobile ? 0.7 : 1);
    const k = 1 / b.s;
    b.sh.style.transform = `translate3d(${((lift * 0.75 - px * 0.6) * k).toFixed(1)}px,${((lift - py * 0.6 - bob * 0.7) * k).toFixed(1)}px,0) rotate(${r.toFixed(2)}deg)`;
  }
});

/* ------------------------------------------------------------------ FLIP */
// Misura le celle nelle due disposizioni (classe is-b sulla griglia) e interpola con sole transform:
// la cella trasla, lo sfondo scala (il raggio viene corretto per non deformarsi), i contenuti A/B si danno il cambio.
function makeFlip(grid, { stagger = 0.25, onCell = null } = {}) {
  const items = $$('.cell', grid).map((el) => ({
    el, bg: $('.cell__bg', el), a: $('.cell__a', el), b: $('.cell__b', el), inn: $('.cell__in', el), hi: $('.cell__hi', el),
    wide: 0, act: 0, cur: null,
  }));
  const rect = (el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
  let R = 28, last = 0;
  const api = { items, measure, apply, paint };
  function measure() {
    grid.classList.remove('is-b');
    items.forEach((it) => { it.on = it.el.offsetParent !== null; it.A = rect(it.el); });
    grid.classList.add('is-b');
    items.forEach((it) => { it.B = rect(it.el); });
    grid.classList.remove('is-b');
    const on = items.filter((it) => it.on);
    on.forEach((it, i) => {
      it.i = on.length > 1 ? i / (on.length - 1) : 0;
      if (it.b) { it.b.style.width = it.B.w + 'px'; it.b.style.height = it.B.h + 'px'; }
    });
    R = parseFloat(getComputedStyle(grid).getPropertyValue('--r')) || 28;
    apply(last);
  }
  function paint(it) {
    const c = it.cur; if (!c) return;
    const extra = it.wide * it.act * c.t; // px di allargamento oltre la cornice
    const sx = (c.w + extra) / it.A.w, sy = c.h / it.A.h;
    it.bg.style.transform = `translate3d(${(-extra / 2).toFixed(2)}px,0,0) scale(${sx.toFixed(5)},${sy.toFixed(5)})`;
    it.bg.style.borderRadius = `${(R / sx).toFixed(2)}px / ${(R / sy).toFixed(2)}px`;
    if (it.hi) it.hi.style.opacity = lerp(1, it.act, c.t).toFixed(3);
  }
  function apply(t) {
    last = t;
    for (const it of items) {
      if (!it.on) continue;
      const lt = easeIO(span(t, it.i * stagger, it.i * stagger + 1 - stagger));
      const x = (it.B.x - it.A.x) * lt, y = (it.B.y - it.A.y) * lt;
      const w = lerp(it.A.w, it.B.w, lt), h = lerp(it.A.h, it.B.h, lt);
      it.cur = { x, y, w, h, t: lt };
      gsap.set(it.el, { x, y, transformOrigin: `${(w / 2).toFixed(1)}px ${(h / 2).toFixed(1)}px` });
      paint(it);
      if (it.inn) it.inn.style.transform = `translate3d(${((w - it.A.w) / 2).toFixed(2)}px,${((h - it.A.h) / 2).toFixed(2)}px,0)`;
      if (it.a && it.b) {
        const oa = 1 - span(lt, 0, 0.32), ob = span(lt, 0.68, 1);
        it.a.style.opacity = oa; it.a.style.visibility = oa > 0.01 ? 'visible' : 'hidden';
        it.b.style.opacity = ob; it.b.style.visibility = ob > 0.01 ? 'visible' : 'hidden';
      }
      if (onCell) onCell(it, lt);
    }
  }
  return api;
}

/* ------------------------------------------------------------------ 1. hero */
const heroStage = $('.hero .stage');
const heroFrame = $('#heroFrame');
const heroFlip = makeFlip($('#heroBento'), { stagger: 0.3 });
const heroBlobs = $$('#heroBlobs .blob').map(makeBlob);
// posizioni: [x, y, lato, rotazione] in frazioni del palco; lato in frazioni dell'unità U
const HERO_POS = isMobile ? {
  sfera: { A: [0.385, 0.474, 0.2, 0], B: [0.93, 0.36, 0.16, 20] },
  cubo: { A: [0.83, 0.456, 0.34, 6], B: [0.5, 0.585, 0.22, -8] },
  fiore: { A: [0.17, 0.6, 0.4, -6], B: [0.15, 0.575, 0.3, 14] },
  disco: { A: [0.37, 0.75, 0.3, 0], B: [0.03, 0.8, 0.18, -20] },
  stella: { A: [0.68, 0.62, 0.56, -8], B: [0.78, 0.545, 0.4, 14] },
  anello: { A: [0.62, 0.765, 0.42, 4], B: [0.9, 0.035, 0.27, -6] },
} : {
  sfera: { A: [0.535, 0.6, 0.115, 0], B: [0.7, 0.468, 0.11, 30] },
  cubo: { A: [0.612, 0.53, 0.2, 6], B: [0.085, 0.69, 0.17, -10] },
  fiore: { A: [0.088, 0.76, 0.29, -6], B: [0.24, 0.735, 0.2, 18] },
  disco: { A: [0.482, 0.86, 0.2, 0], B: [0.968, 0.33, 0.17, 24] },
  stella: { A: [0.556, 0.735, 0.335, -8], B: [0.395, 0.63, 0.29, 12] },
  anello: { A: [0.66, 0.9, 0.25, 4], B: [0.725, 0.9, 0.17, -8] },
};
const hero = { pop: 0, ab: 0, W: 0, H: 0, U: 0, drop: heroBlobs.map(() => ({ v: 0 })) };
function heroMeasure() {
  hero.W = heroStage.offsetWidth; hero.H = heroStage.offsetHeight;
  hero.U = isMobile ? hero.W : Math.min(hero.W * 0.6, hero.H);
  heroBlobs.forEach((b) => {
    const P = HERO_POS[b.el.dataset.k];
    b.base = Math.max(P.A[2], P.B[2]) * hero.U;
    b.el.style.width = b.base.toFixed(0) + 'px';
  });
}
function heroBlobLayout() {
  const { W, H, U, pop } = hero;
  const k = ease(hero.ab);
  heroBlobs.forEach((b, i) => {
    const P = HERO_POS[b.el.dataset.k];
    let cx = lerp(P.A[0], P.B[0], k) * W, cy = lerp(P.A[1], P.B[1], k) * H;
    const size = lerp(P.A[2], P.B[2], k) * U;
    const dn = b.depth / 3;
    // escono dal riquadro: si allargano dal centro, salgono, crescono (di più le più vicine)
    cx += (cx - W / 2) * 0.17 * pop * dn;
    cy += (cy - H / 2) * 0.06 * pop - H * 0.075 * pop * dn + hero.drop[i].v;
    b.s = (size / b.base) * (1 + pop * 0.085 * b.depth);
    b.rot = lerp(P.A[3], P.B[3], k) + pop * (i % 2 ? 9 : -9);
    b.lift = pop;
    b.cx = cx; b.cy = cy;
    b.x = cx - b.base / 2; b.y = cy - b.base / b.ar / 2;
  });
}
function heroApply(p) {
  const pop = ease(span(p, 0, 0.3)) * (1 - ease(span(p, 0.7, 0.96)));
  hero.pop = pop;
  hero.ab = span(p, 0.34, 0.8);
  heroFrame.style.transform = `translate3d(0,${(-pop * 2.5).toFixed(2)}%,0) rotateX(${(pop * (isMobile ? 34 : 44)).toFixed(2)}deg) scale(${(1 - pop * (isMobile ? 0.14 : 0.2)).toFixed(4)})`;
  heroFlip.apply(span(p, 0.34, 0.74));
}
pointer.onFrame(() => { if (heroBlobs[0].live) heroBlobLayout(); });

// piani di liquido dietro e davanti
const liquids = $$('.liquid').map((el) => ({ el, d: parseFloat(el.dataset.depth) }));
pointer.onFrame((p) => {
  if (!heroBlobs[0].live) return;
  for (const l of liquids) {
    const s = l.d < 0 ? 1 + hero.pop * 0.12 : 1;
    l.el.style.transform = `translate3d(${(p.sx * l.d * PAR).toFixed(1)}px,${(p.sy * l.d * PAR - (l.d > 0 ? hero.pop * VH * 0.06 : 0)).toFixed(1)}px,0) scale(${s.toFixed(3)})`;
  }
});

$('#shakeBtn').addEventListener('click', (e) => {
  const btn = e.currentTarget;
  btn.classList.remove('is-go'); void btn.offsetWidth; btn.classList.add('is-go');
  heroBlobs.forEach((b, i) => {
    gsap.killTweensOf(b.drag);
    if (reducedMotion) return;
    gsap.to(b.drag, {
      x: gsap.utils.random(-150, 150) * (isMobile ? 0.5 : 1), y: gsap.utils.random(-170, 40) * (isMobile ? 0.6 : 1), duration: 0.22, delay: i * 0.03, ease: 'power2.out',
      onComplete: () => gsap.to(b.drag, { x: 0, y: 0, duration: 1.4, ease: 'elastic.out(1, 0.32)' }),
    });
    gsap.fromTo(b, { kick: 1 }, { kick: 0, duration: 1.1, ease: 'elastic.out(1, 0.3)' });
  });
  addMoved(heroBlobs.length);
});

// le celle si inclinano al passaggio (si misura lo sfondo, che è la sagoma visibile dopo il FLIP)
if (finePointer && !reducedMotion) {
  heroFlip.items.forEach((it) => {
    const rx = gsap.quickTo(it.el, 'rotationX', { duration: 0.5, ease: 'power3' });
    const ry = gsap.quickTo(it.el, 'rotationY', { duration: 0.5, ease: 'power3' });
    gsap.set(it.el, { transformPerspective: 900 });
    it.el.addEventListener('pointermove', (e) => {
      const r = it.bg.getBoundingClientRect();
      const max = r.width > 560 ? 2.5 : 8;
      rx(-(clamp((e.clientY - r.top) / r.height) * 2 - 1) * max);
      ry((clamp((e.clientX - r.left) / r.width) * 2 - 1) * max);
    }, { passive: true });
    it.el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}

/* ------------------------------------------------------------------ 2. categorie */
const catsGrid = $('#catsGrid');
const catsLayer = document.createElement('div');
catsLayer.className = 'blobs';
catsLayer.style.inset = 'var(--pad)';
catsGrid.parentElement.appendChild(catsLayer);
const catBlobs = $$('.cat', catsGrid).map((cell, i) => {
  const el = document.createElement('div');
  el.className = 'blob'; el.dataset.shape = cell.dataset.shape; el.dataset.depth = (1.6 + i * 0.3).toFixed(1);
  catsLayer.appendChild(el);
  return makeBlob(el);
});
const catsFlip = makeFlip(catsGrid, {
  stagger: 0.35,
  onCell(it) {
    const i = catsFlip.items.indexOf(it), b = catBlobs[i], c = it.cur, A = it.A, B = it.B;
    const sa = b.base, sb = isMobile ? Math.min(B.h * 1.12, 86) : B.h * 1.34;
    const ax = A.x + A.w * (isMobile ? 0.6 : 0.56), ay = A.y + A.h * (isMobile ? 0.43 : 0.47);
    const bx = B.x + B.w - (isMobile ? sb * 0.42 : sb * (i % 2 ? 0.2 : 0.62)), by = B.y + B.h / 2;
    const cx = lerp(ax, bx, c.t) + it.act * c.t * it.wide * 0.5, cy = lerp(ay, by, c.t);
    b.s = lerp(1, sb / sa, c.t) * (1 + it.act * c.t * 0.24);
    b.lift = it.act * c.t * 0.6;
    b.rot = (i % 2 ? 8 : -8) * (1 - c.t) + it.act * 14;
    b.x = cx - sa / 2; b.y = cy - sa / b.ar / 2;
    b.el.style.zIndex = it.act > 0.5 ? 5 : 4;
  },
});
function catsMeasure() {
  const cell = catsFlip.items[0].el;
  catsGrid.classList.remove('is-b');
  const sa = Math.min(cell.offsetWidth, cell.offsetHeight) * (isMobile ? 0.6 : 0.64);
  catBlobs.forEach((b) => { b.base = sa; b.el.style.width = sa.toFixed(0) + 'px'; });
  catsFlip.items.forEach((it) => { it.wide = isMobile ? 26 : 64; });
  catsFlip.measure();
}
let catActive = -1, catT = 0;
function setCat(i) {
  if (i === catActive) return;
  catActive = i;
  catsFlip.items.forEach((it, k) => {
    gsap.to(it, {
      act: k === i ? 1 : 0, duration: reducedMotion ? 0.01 : 0.55, ease: 'power3.out', overwrite: true,
      onUpdate: k === 0 ? () => catsFlip.apply(catT) : null,
    });
  });
}
let catScrollIdx = -1;
function catsApply(p) {
  catT = span(p, 0.06, 0.5);
  catsFlip.apply(catT);
  const idx = p > 0.56 ? Math.min(5, Math.floor(span(p, 0.56, 1) * 6)) : -1;
  if (idx !== catScrollIdx) { catScrollIdx = idx; setCat(idx); }
}
catsFlip.items.forEach((it, i) => {
  it.el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && catT > 0.98) setCat(i); });
  it.el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && catT > 0.98) setCat(catScrollIdx); });
  it.el.addEventListener('click', () => { if (catT > 0.98) setCat(i); });
});

/* ------------------------------------------------------------------ 3. strumenti */
const toolsFrame = $('#toolsFrame'), strip = $('#toolsStrip'), rail = $('.tools__rail');
const toolEls = $$('.tool', strip);
const roll = makeBlob($('#rollBlob'));
roll.still = true;
const tl = { centers: [], D: 0, SW: 0, RW: 0, y: 0, p: 0 };
function toolsMeasure() {
  const disc = $('.tool__disc', toolEls[0]);
  tl.D = disc.offsetWidth;
  tl.SW = strip.scrollWidth; tl.RW = rail.clientWidth;
  tl.centers = toolEls.map((t) => t.offsetLeft + t.offsetWidth / 2);
  tl.y = rail.offsetTop + strip.offsetTop + toolEls[0].offsetTop + disc.offsetTop + tl.D / 2;
  tl.size = tl.D * 1.06;
  roll.base = tl.size;
  roll.el.style.width = tl.size.toFixed(0) + 'px';
  toolsApply(tl.p);
}
let litN = -1;
function toolsApply(p) {
  tl.p = p;
  const first = tl.centers[0], lastC = tl.centers[tl.centers.length - 1];
  const xs = lerp(first - tl.D * 1.5, lastC + tl.D * 1.5, p);
  const shift = tl.SW > tl.RW + 2 ? clamp(tl.RW / 2 - xs, tl.RW - tl.SW, 0) : 0;
  strip.style.transform = `translate3d(${shift.toFixed(1)}px,0,0)`;
  roll.x = rail.offsetLeft + xs + shift - tl.size / 2;
  roll.y = tl.y - tl.size / roll.ar / 2;
  roll.rot = (xs / (tl.size / 2)) * 57.3;
  // piccolo salto quando passa sopra un tondo
  let hop = 0, n = 0;
  tl.centers.forEach((c, i) => {
    const d = Math.abs(xs - c) / tl.D;
    if (d < 0.6) hop = Math.max(hop, Math.cos(d / 0.6 * Math.PI / 2));
    const on = xs > c - tl.D * 0.15;
    if (on) n++;
    toolEls[i].classList.toggle('is-lit', on);
  });
  roll.lift = 0.25 + hop * 0.7;
  roll.s = 1 + hop * 0.12;
  if (n !== litN) { litN = n; $('#litCount').textContent = n; }
}

// barra di ricerca che scrive da sola
const typer = $('#typer');
const PHRASES = ['una copertina illustrata', 'un logo che si anima', 'un suono di tre secondi', 'un cubo di vetro, ma morbido'];
let typeLive = false;
if (reducedMotion) typer.textContent = PHRASES[0];
else {
  let pi = 0, ci = 0, dir = 1, wait = 0;
  setInterval(() => {
    if (!typeLive) return;
    if (wait > 0) { wait--; return; }
    ci += dir;
    typer.textContent = PHRASES[pi].slice(0, ci);
    if (dir > 0 && ci >= PHRASES[pi].length) { dir = -1; wait = 22; }
    else if (dir < 0 && ci <= 0) { dir = 1; pi = (pi + 1) % PHRASES.length; wait = 5; }
  }, 55);
}

/* ------------------------------------------------------------------ 4. passi */
const stepEls = $$('#deck .step');
const stepBlobs = $$('#deck .blob').map(makeBlob);
const dots = $$('.steps__dots li');
function stepsApply(p) {
  const a = [1, span(p, 0.1, 0.42), span(p, 0.54, 0.86)];
  let landed = 0;
  stepEls.forEach((el, i) => {
    const e = easeOut(a[i]);
    let depth = 0;
    for (let j = i + 1; j < a.length; j++) depth += ease(a[j]);
    if (a[i] > 0.6) landed = i + 1;
    // arriva da davanti allo schermo (grande, dal basso), poi scende in profondità sotto le altre
    const y = (1 - e) * VH * 0.98 - depth * (isMobile ? 46 : 66);
    const x = (1 - e) * (i % 2 ? -1 : 1) * VW * 0.08 - depth * (isMobile ? 10 : 30);
    const sc = (1 + (1 - e) * 0.6) * (1 - depth * 0.085);
    const r = (1 - e) * (i % 2 ? -12 : 11) + depth * (i % 2 ? 2.4 : -2.8);
    el.style.transform = `translate3d(${x.toFixed(1)}px,calc(-50% + ${y.toFixed(1)}px),0) rotate(${r.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
    stepBlobs[i].lift = (1 - e) * 1.2 + 0.2;
  });
  dots.forEach((d, i) => d.classList.toggle('is-on', i < landed));
}

/* ------------------------------------------------------------------ 5. creativi */
const makers = $$('#makers .maker');
const flipCount = $('#flipCount');
makers.forEach((m) => {
  const b = makeBlob($('.blob', m));
  m.addEventListener('click', () => {
    if (performance.now() - b.dragEnd < 300) return; // era un trascinamento, non un tocco
    const on = m.getAttribute('aria-pressed') !== 'true';
    m.setAttribute('aria-pressed', on);
    const w = m.offsetWidth, h = m.offsetHeight;
    gsap.to(b, { x: on ? w * 0.36 : 0, y: on ? -h * 0.42 : 0, s: on ? 0.56 : 1, rot: on ? 18 : 0, lift: on ? 0.8 : 0, duration: reducedMotion ? 0.01 : 0.8, ease: 'back.out(1.5)', overwrite: true });
    if (!reducedMotion) gsap.fromTo(b, { kick: 0.7 }, { kick: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    flipCount.textContent = `${makers.filter((x) => x.getAttribute('aria-pressed') === 'true').length}/6`;
    gsap.fromTo(flipCount, { scale: 1.3 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
  });
  if (finePointer) tilt(m, { max: 8 });
});

/* ------------------------------------------------------------------ 6. finale */
const endStage = $('.end .stage'), endFrame = $('#endFrame'), endLogo = $('.end__logo'), endCopy = $('#endCopy');
const shutT = $('.shutter--t'), shutB = $('.shutter--b');
const endBlobs = $$('#endBlobs .blob').map(makeBlob);
const END_POS = isMobile ? {
  stella: [0.2, 0.15, 0.42, -10], anello: [0.8, 0.13, 0.34, 8], fiore: [0.13, 0.61, 0.36, 12],
  cubo: [0.87, 0.6, 0.3, -8], disco: [0.86, 0.36, 0.24, 16], sfera: [0.15, 0.38, 0.18, 0],
} : {
  stella: [0.245, 0.2, 0.3, -10], anello: [0.765, 0.15, 0.22, 8], fiore: [0.2, 0.63, 0.24, 12],
  cubo: [0.805, 0.6, 0.2, -8], disco: [0.6, 0.1, 0.15, 16], sfera: [0.395, 0.66, 0.11, 0],
};
const end = { W: 0, H: 0, U: 0, p: 0 };
function endMeasure() {
  end.W = endStage.offsetWidth; end.H = endStage.offsetHeight;
  end.U = isMobile ? end.W : Math.min(end.W * 0.6, end.H);
  endBlobs.forEach((b) => { b.base = END_POS[b.el.dataset.k][2] * end.U; b.el.style.width = b.base.toFixed(0) + 'px'; });
  endApply(end.p);
}
function endApply(p) {
  end.p = p;
  const shut = ease(span(p, 0.04, 0.38));
  shutT.style.transform = shutB.style.transform = `scaleY(${shut.toFixed(4)})`;
  const sh = ease(span(p, 0.34, 0.7));
  endFrame.style.transform = `translate3d(0,${(-sh * 7).toFixed(2)}%,0) rotate(${(-sh * 4).toFixed(2)}deg) scale(${lerp(1, isMobile ? 0.62 : 0.56, sh).toFixed(4)})`;
  endLogo.style.opacity = span(p, 0.36, 0.5).toFixed(3);
  const c = span(p, 0.74, 0.92);
  endCopy.style.opacity = c.toFixed(3);
  endCopy.style.transform = `translate3d(0,${((1 - ease(c)) * 30).toFixed(1)}px,0)`;
  endCopy.style.pointerEvents = c > 0.5 ? 'auto' : 'none';
  endBlobs.forEach((b, i) => {
    const P = END_POS[b.el.dataset.k];
    const g = easeOut(span(p, 0.42 + i * 0.045, 0.72 + i * 0.045));
    const tx = P[0] * end.W, ty = P[1] * end.H;
    const fx = (0.5 + (P[0] - 0.5) * 3.4) * end.W, fy = (P[1] < 0.45 ? -0.45 : 1.45) * end.H;
    const cx = lerp(fx, tx, g), cy = lerp(fy, ty, g);
    b.cx = cx; b.cy = cy;
    b.x = cx - b.base / 2; b.y = cy - b.base / b.ar / 2;
    b.rot = P[3] + (1 - g) * (i % 2 ? 120 : -120);
    b.lift = 0.3 + (1 - g) * 1.5;
    b.el.style.visibility = g > 0.001 ? 'visible' : 'hidden';
  });
}

/* ------------------------------------------------------------------ avvio */
function measureAll() {
  VW = window.innerWidth; VH = window.innerHeight;
  heroMeasure(); heroFlip.measure(); catsMeasure(); toolsMeasure(); endMeasure();
}

// le forme si aggiornano solo quando la loro scena è in vista
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    blobs.forEach((b) => { if (b.scene === en.target) b.live = en.isIntersecting; });
    if (en.target.id === 'strumenti') typeLive = en.isIntersecting;
  });
}, { rootMargin: '25% 0px 25% 0px' });
$$('.scene').forEach((s) => io.observe(s));

function setupScroll() {
  smoothScroll();
  autoReveal();
  if (reducedMotion) {
    // niente pin: ogni scena mostra uno stato compiuto e leggibile
    heroApply(0); catsApply(0.52); toolsApply(1); endApply(1);
    return;
  }
  ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: '+=260%', pin: true, scrub: true, onUpdate: (st) => heroApply(st.progress), onRefresh: (st) => heroApply(st.progress) });
  ScrollTrigger.create({ trigger: '#categorie', start: 'top top', end: '+=230%', pin: true, scrub: true, onUpdate: (st) => catsApply(st.progress), onRefresh: (st) => catsApply(st.progress) });
  ScrollTrigger.create({ trigger: toolsFrame, start: 'top 78%', end: 'bottom 42%', scrub: true, onUpdate: (st) => toolsApply(st.progress), onRefresh: (st) => toolsApply(st.progress) });
  ScrollTrigger.create({ trigger: '#passi', start: 'top top', end: '+=220%', pin: true, scrub: true, onUpdate: (st) => stepsApply(st.progress), onRefresh: (st) => stepsApply(st.progress) });
  gsap.from(makers, { y: 70, autoAlpha: 0, rotation: (i) => (i % 2 ? 4 : -4), duration: 0.9, ease: 'back.out(1.4)', stagger: 0.07, scrollTrigger: { trigger: '#makers', start: 'top 82%' } });
  ScrollTrigger.create({ trigger: '#fine', start: 'top top', end: '+=190%', pin: true, scrub: true, onUpdate: (st) => endApply(st.progress), onRefresh: (st) => endApply(st.progress) });
  // voce attiva nel dock
  $$('.dock a[href^="#"]').forEach((a) => {
    const id = a.getAttribute('href');
    if (id === '#top') return;
    ScrollTrigger.create({ trigger: id, start: 'top 55%', end: 'bottom 55%', toggleClass: { targets: a, className: 'is-on' } });
  });
}

function intro() {
  if (reducedMotion) return;
  const cells = heroFlip.items.filter((it) => it.on).map((it) => it.el);
  const word = splitText($('#heroWord'));
  gsap.set($$('.hero .liquid'), { opacity: 1 });
  gsap.from($$('.hero .liq, .hero .drop'), { scale: 0, transformOrigin: '50% 50%', duration: 1.1, ease: 'back.out(1.6)', stagger: 0.06 });
  gsap.fromTo(cells, { opacity: 0, scale: 0.55 }, { opacity: 1, scale: 1, duration: 0.75, ease: 'back.out(1.7)', stagger: 0.055 });
  gsap.from(word, { yPercent: 115, duration: 0.9, ease: 'power4.out', stagger: 0.045, delay: 0.35 });
  // le forme cadono sul banco una alla volta
  heroBlobs.forEach((b, i) => {
    hero.drop[i].v = -hero.H * 1.1;
    gsap.set(b.el, { opacity: 1, delay: 0.3 + i * 0.09 });
    gsap.to(hero.drop[i], { v: 0, duration: 1.15, delay: 0.3 + i * 0.09, ease: 'bounce.out' });
  });
}

let rz;
window.addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    if (isMobile && Math.abs(window.innerWidth - VW) <= 2) return; // la barra degli indirizzi non deve rimisurare tutto
    measureAll(); ScrollTrigger.refresh();
  }, 180);
});

const urls = Object.keys(SHAPES).flatMap((k) => [`media/${k}.webp`, `media/${k}-ombra.webp`]);
boot(urls.map(preload), {
  onReady() {
    measureAll();
    setupScroll();
    customCursor();
    ScrollTrigger.refresh();
    intro();
  },
});
