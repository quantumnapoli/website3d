// FUCINA — bento neo-brutalista con sei forme gonfie in 3D vero che escono dalla cornice.
// Meccanica: le forme sono mesh Three.js procedurali (forme.js) su una tela trasparente sopra la pagina. Ogni forma ha una
// maniglia DOM invisibile (.blob) che decide dove sta, quanto è grande e riceve puntatore e tocco: la tela la segue a ogni
// fotogramma. Le forme girano in continuo, si afferrano, si lanciano, rimbalzano tra loro e sui bordi e tornano a posto.
// Senza WebGL (o con ?nowebgl) restano i ritagli WebP della prima versione.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, tilt, autoReveal, splitText, preload, customCursor,
  clamp, lerp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const rnd = (a, b) => a + Math.random() * (b - a);
const html = document.documentElement;

if (!reducedMotion) html.classList.add('js-anim');
ScrollTrigger.config({ ignoreMobileResize: true });

const SHAPES = {
  stella: { alt: 'Stella gonfia gialla e lucida', w: 795, h: 800, tag: 'Stella · illustrazione', fit: 1.02 },
  fiore: { alt: 'Fiore blu vellutato a sei petali', w: 800, h: 770, tag: 'Fiore · identità', fit: 1 },
  sfera: { alt: 'Sfera cromata', w: 800, h: 779, tag: 'Sfera · fotografia', fit: 0.88 },
  disco: { alt: 'Disco turchese con il bordo zigrinato', w: 742, h: 800, tag: 'Disco · suono', fit: 0.96 },
  cubo: { alt: 'Cubo di vetro lilla', w: 795, h: 800, tag: 'Cubo · modelli 3D', fit: 1.04 },
  anello: { alt: 'Anello gonfio arancio', w: 800, h: 612, tag: 'Anello · motion', fit: 1 },
};
const KEYS = Object.keys(SHAPES);

const pointer = createPointer({ smooth: 0.08 });
const PAR = isMobile ? 7 : 12; // px di parallasse per unità di profondità
const canvas = $('#gl');
const wantGL = !new URLSearchParams(location.search).has('nowebgl') && (() => {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
})();
let forge = null, T = null; // motore 3D e THREE, caricati durante l'apertura
let _dq, _ax, _n, _t, _s, _Z, _qz, ROLL_BASE;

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

function spin(b, dx, dy) {
  if (!b.w) return;
  b.w.y += dx; b.w.x += dy;
}

const blobs = [];
function makeBlob(el) {
  const shape = el.dataset.shape;
  const b = {
    el, shape, ar: 1, base: 0, depth: parseFloat(el.dataset.depth) || 2, fit: SHAPES[shape].fit,
    x: 0, y: 0, s: 1, rot: 0, lift: 0, ext: 1, boost: 0, still: false, phys: false, hidden: false,
    drag: { x: 0, y: 0 }, vel: { x: 0, y: 0 }, pdx: 0, pdy: 0, kick: 0, hov: 0, hovT: 0, seed: Math.random() * 10,
    live: true, dragging: false, dragEnd: 0, scene: el.closest('.scene'), dir: blobs.length % 2 ? -1 : 1,
    sx: -9999, sy: -9999, size: 0, sc: 1, r2d: 0, shx: 0, shy: 0, z: 1000, z0: 1000, zoom: 0,
    gl: null, q: null, w: null, wBase: null, fixedQ: false, rollA: 0, onTap: null, ptr: { x: 0, y: 0 },
  };
  let x0 = 0, y0 = 0, gx = 0, gy = 0, lx = 0, ly = 0, dnx = 0, dny = 0, far = 0;
  el.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    b.dragging = true; far = 0; b.hovT = 1;
    x0 = e.clientX - b.drag.x; y0 = e.clientY - b.drag.y;
    gx = e.clientX - b.sx; gy = e.clientY - b.sy; lx = dnx = e.clientX; ly = dny = e.clientY;
    b.ptr.x = b.sx; b.ptr.y = b.sy; b.pdx = b.drag.x; b.pdy = b.drag.y;
    html.classList.add('is-grabbing');
    try { el.setPointerCapture(e.pointerId); } catch { /* puntatore non catturabile */ }
  });
  el.addEventListener('pointermove', (e) => {
    if (!b.dragging) {
      // sfiorata col mouse: gira su sé stessa nel verso del passaggio
      if (e.pointerType === 'mouse') spin(b, clamp(e.movementX, -40, 40) * 0.07, clamp(e.movementY, -40, 40) * 0.07);
      return;
    }
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    far = Math.max(far, Math.hypot(e.clientX - dnx, e.clientY - dny));
    b.ptr.x = e.clientX - gx; b.ptr.y = e.clientY - gy;
    if (b.zoom < 0.5 && !b.phys) { b.drag.x = e.clientX - x0; b.drag.y = e.clientY - y0; }
    spin(b, dx * (b.zoom > 0.5 ? 0.16 : 0.1), dy * (b.zoom > 0.5 ? 0.16 : 0.1));
  });
  const release = (e) => {
    if (!b.dragging) return;
    b.dragging = false;
    html.classList.remove('is-grabbing');
    if (e.pointerType !== 'mouse') b.hovT = 0;
    if (far > 14) { b.dragEnd = performance.now(); addMoved(1); }
    else if (e.type === 'pointerup') {
      if (b.onTap) b.onTap(b);
      else {
        if (!reducedMotion) gsap.fromTo(b, { kick: 1 }, { kick: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' });
        spin(b, 16 * b.dir, 3);
      }
    }
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') b.hovT = 1; });
  el.addEventListener('pointerleave', () => { if (!b.dragging) b.hovT = 0; });
  blobs.push(b);
  el._blob = b;
  return b;
}

function attachGL(b) {
  if (b.gl) return;
  b.gl = forge.add(b.shape);
  const vol = b.shape === 'sfera' || b.shape === 'cubo';
  // la normale della faccia descrive un cono attorno alla direzione di vista: la forma gira sempre in tre quarti,
  // non si presenta mai di taglio (prima sembrava un'icona piatta a ogni mezzo giro)
  b.cone = vol ? 0.62 : 0.5;
  b.ph = b.seed * 2;
  b.prec = reducedMotion ? 0 : (0.42 + (b.seed % 1) * 0.3) * b.dir;
  b.spinR = reducedMotion ? 0 : (vol ? 0.5 : 0.26) * -b.dir;
  b.q = new T.Quaternion().setFromEuler(new T.Euler(-0.35, 0.45 * b.dir, 0));
  b.w = new T.Vector3();
}
function attachImages(b) {
  const meta = SHAPES[b.shape];
  const sh = new Image();
  sh.className = 'blob__sh'; sh.alt = ''; sh.draggable = false; sh.src = `media/${b.shape}-ombra.webp`;
  const img = new Image();
  img.className = 'blob__img'; img.alt = meta.alt; img.draggable = false; img.width = meta.w; img.height = meta.h; img.src = `media/${b.shape}.webp`;
  b.el.append(sh, img);
  b.sh = sh; b.img = img; b.ar = meta.w / meta.h;
}

let VW = window.innerWidth, VH = window.innerHeight;

/* fisica leggera: ogni forma è legata al suo posto da una molla; si lancia, rimbalza sui bordi e sulle altre */
function physics(dt) {
  for (const b of blobs) {
    if (!b.live || b.phys) continue;
    if (b.dragging) {
      b.vel.x = lerp(b.vel.x, (b.drag.x - b.pdx) / dt, 0.45); b.vel.y = lerp(b.vel.y, (b.drag.y - b.pdy) / dt, 0.45);
      b.pdx = b.drag.x; b.pdy = b.drag.y;
      continue;
    }
    if (!b.drag.x && !b.drag.y && !b.vel.x && !b.vel.y) continue;
    b.vel.x += (-58 * b.drag.x - 5.6 * b.vel.x) * dt; b.vel.y += (-58 * b.drag.y - 5.6 * b.vel.y) * dt;
    b.drag.x += b.vel.x * dt; b.drag.y += b.vel.y * dt;
    const r = b.size * 0.4;
    if ((b.sx - r < 0 && b.vel.x < 0) || (b.sx + r > VW && b.vel.x > 0)) { b.vel.x *= -0.78; spin(b, 0, b.vel.y * 0.004); }
    if ((b.sy - r < 0 && b.vel.y < 0) || (b.sy + r > VH && b.vel.y > 0)) { b.vel.y *= -0.78; spin(b, b.vel.x * 0.004, 0); }
    if (Math.abs(b.drag.x) + Math.abs(b.drag.y) < 0.3 && Math.abs(b.vel.x) + Math.abs(b.vel.y) < 4) { b.drag.x = b.drag.y = b.vel.x = b.vel.y = 0; }
  }
  for (let i = 0; i < blobs.length; i++) {
    const A = blobs[i];
    if (!A.live || A.phys || A.zoom > 0.3 || A.size < 2) continue;
    for (let j = i + 1; j < blobs.length; j++) {
      const B = blobs[j];
      if (B.scene !== A.scene || !B.live || B.phys || B.zoom > 0.3 || B.size < 2) continue;
      const hot = A.dragging || B.dragging || Math.abs(A.vel.x) + Math.abs(A.vel.y) + Math.abs(B.vel.x) + Math.abs(B.vel.y) > 90;
      if (!hot) continue;
      const dx = B.sx - A.sx, dy = B.sy - A.sy, d = Math.hypot(dx, dy), rr = (A.size + B.size) * 0.4;
      if (d >= rr || d < 1) continue;
      const nx = dx / d, ny = dy / d;
      const vn = (B.vel.x - A.vel.x) * nx + (B.vel.y - A.vel.y) * ny;
      if (vn > -40) continue;
      const e = 0.85;
      if (A.dragging) { B.vel.x -= (1 + e) * vn * nx; B.vel.y -= (1 + e) * vn * ny; }
      else if (B.dragging) { A.vel.x += (1 + e) * vn * nx; A.vel.y += (1 + e) * vn * ny; }
      else { const k = -(1 + e) * vn / 2; A.vel.x -= k * nx; A.vel.y -= k * ny; B.vel.x += k * nx; B.vel.y += k * ny; }
      const tw = clamp(-vn * 0.006, 0, 10);
      spin(A, -ny * tw, nx * tw); spin(B, ny * tw, -nx * tw);
    }
  }
}

function writeHandles(p, t) {
  const mx = (p.sx + 1) * 0.5 * VW, my = (p.sy + 1) * 0.5 * VH;
  for (const b of blobs) {
    if (!b.live) continue;
    b.hov += (b.hovT - b.hov) * 0.12;
    const d = b.depth;
    const flat = b.phys || b.zoom > 0.5;
    const px = flat ? 0 : p.sx * d * PAR, py = flat ? 0 : p.sy * d * PAR;
    const calm = reducedMotion || b.still || flat;
    const bob = calm ? 0 : Math.sin(t * 0.9 + b.seed) * (2.5 + d * 1.5);
    const sway = calm ? 0 : Math.sin(t * 0.5 + b.seed * 2) * (1.5 + d * 0.9);
    // le forme più vicine crescono di più quando il puntatore si avvicina
    let near = 0;
    if (finePointer && p.active && !flat) near = clamp(1 - Math.hypot(mx - b.sx, my - b.sy) / (VW * 0.3));
    const sc = b.s * (1 + (b.hov * 0.03 + near * 0.022) * (flat ? 1 : d) + b.kick * 0.1);
    const x = b.x + b.drag.x + px, y = b.y + b.drag.y + py + bob;
    b.sc = sc;
    b.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
    const r = b.rot + sway + b.kick * 22 + clamp(b.drag.x * 0.05, -25, 25);
    b.r2d = r;
    // ombra piena: resta attaccata al foglio, quindi si sposta meno della forma
    const lift = (4 + d * 3.6) * (1 + b.lift * 2.6 + (b.hov + near) * 0.7) * (isMobile ? 0.7 : 1);
    b.shx = lift * 0.75 - px * 0.6; b.shy = lift - py * 0.6 - bob * 0.7;
    if (b.img) {
      const k = 1 / b.s;
      b.img.style.transform = `rotate(${r.toFixed(2)}deg)`;
      b.sh.style.transform = `translate3d(${(b.shx * k).toFixed(1)}px,${(b.shy * k).toFixed(1)}px,0) rotate(${r.toFixed(2)}deg)`;
    }
  }
}

/* la tela segue le maniglie: posizione e misura dal DOM, orientamento da una molla angolare per forma */
let scrollV = 0, glDirty = true;
function syncForms(dt) {
  let any = false;
  for (const b of blobs) {
    let vis = b.live && !b.hidden;
    if (vis) {
      const r = b.el.getBoundingClientRect();
      if (r.width < 1) vis = false;
      else {
        b.sx = r.left + r.width / 2; b.sy = r.top + r.height / 2;
        b.size = b.base * b.sc * b.ext;
        if (b.size < 2 || r.bottom < -260 || r.top > VH + 260 || r.right < -260 || r.left > VW + 260) vis = false;
      }
    }
    const g = b.gl;
    if (!g) continue;
    g.root.visible = g.sh.visible = vis;
    if (!vis) continue;
    any = true;
    const w = b.w;
    if (b.fixedQ) {
      _qz.setFromAxisAngle(_Z, -(b.rollA + b.drag.x / Math.max(1, b.size * 0.44)));
      b.q.copy(_qz).multiply(ROLL_BASE);
      g.mesh.quaternion.copy(b.q);
    } else {
      // molla angolare: tira la normale della faccia verso un bersaglio che gira sul cono (precessione),
      // più una rotazione lenta attorno alla normale. Tocchi, lanci e scroll danno impulsi che la molla riassorbe.
      const n = _n.set(0, 0, 1).applyQuaternion(b.q);
      b.ph += dt * b.prec * (1 + b.boost * 3);
      const A = b.cone;
      _t.set(Math.sin(A) * Math.cos(b.ph), Math.sin(A) * Math.sin(b.ph) * 0.7 + 0.16, Math.cos(A)).normalize();
      const K = b.zoom > 0.5 ? 6 : b.phys ? 9 : 16, D = b.phys ? 2.2 : 5.5;
      _ax.crossVectors(n, _t);
      const sp = b.phys ? w.dot(n) : b.spinR * (1 + b.boost * 5);
      _s.copy(n).multiplyScalar(sp);
      w.x += (K * _ax.x - D * (w.x - _s.x)) * dt;
      w.y += (K * _ax.y - D * (w.y - _s.y)) * dt;
      w.z += (K * _ax.z - D * (w.z - _s.z)) * dt;
      if (!reducedMotion && !b.phys) w.x += clamp(scrollV, -4000, 4000) * 0.01 * dt * b.dir;
      let len = w.length();
      if (len > 26) { w.multiplyScalar(26 / len); len = 26; }
      if (len > 1e-4) { _ax.copy(w).multiplyScalar(1 / len); _dq.setFromAxisAngle(_ax, len * dt); b.q.premultiply(_dq).normalize(); }
      _qz.setFromAxisAngle(_Z, -b.r2d * 0.01745);
      g.mesh.quaternion.copy(_qz).multiply(b.q);
    }
    const R = (b.size / 2) * b.fit;
    g.root.position.set(b.sx, -b.sy, b.z);
    g.root.scale.setScalar(R);
    // ombra di contatto morbida: più la forma è sollevata, più l'ombra si allarga, si sposta e schiarisce
    const lift = Math.min(1.6, b.lift + b.hov * 0.4);
    const sk = 1 + lift * 0.32;
    g.sh.position.set(b.sx + b.shx, -(b.sy + b.shy), b.z - 900);
    g.sh.scale.set(R * 2.25 * sk, R * 1.85 * sk, 1);
    g.sh.material.opacity = (b.phys ? 0.36 : 0.44) / (1 + lift * 0.75) * Math.min(1, b.ext);
  }
  if (labelsTick()) any = true;
  if (!forge || document.hidden) return;
  // si disegna solo se c'è qualcosa in vista (più un fotogramma per pulire la tela)
  if (any || glDirty) { forge.render(); glDirty = any; }
}

/* ------------------------------------------------------------------ testi dentro la tela */
// Alcuni testi (l'insegna «ACCESA» e il titolo del finale) vengono ridisegnati nella tela, a una profondità tra le
// forme: alcune passano dietro, altre davanti. Il DOM resta (accessibile) ma trasparente mentre il gemello GL è attivo.
// Ogni carattere è disegnato nella posizione misurata nel DOM (Range), con colore, contorno e opacità calcolati.
const labels = [];
function makeLabel(el, z, { live, alpha = () => 1, always = () => false }) {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter;
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  mesh.visible = false;
  forge.scene.add(mesh);
  const L = { el, z, cv, ctx, tex, mesh, live, alpha, always, on: false, dirty: true, rw: 0, rh: 0, w: 1, h: 1 };
  labels.push(L);
  return L;
}
const _range = document.createRange();
function drawLabel(L, r) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pad = Math.ceil(r.height * 0.3);
  L.w = r.width + pad * 2; L.h = r.height + pad * 2;
  const cw = Math.ceil(L.w * dpr), ch = Math.ceil(L.h * dpr);
  if (L.cv.width !== cw || L.cv.height !== ch) { L.cv.width = cw; L.cv.height = ch; L.tex.dispose(); }
  const x = L.ctx;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, L.w, L.h);
  const walker = document.createTreeWalker(L.el, NodeFilter.SHOW_TEXT);
  const cache = new Map();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const par = node.parentElement;
    let cs = cache.get(par);
    if (!cs) { cs = getComputedStyle(par); cache.set(par, cs); }
    const op = par === L.el ? 1 : parseFloat(cs.opacity);
    if (op <= 0.002) continue;
    x.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const up = cs.textTransform === 'uppercase';
    const fill = cs.color, sw = parseFloat(cs.webkitTextStrokeWidth) || 0;
    const hasFill = !/rgba\(.*,\s*0\)$/.test(fill) && fill !== 'transparent';
    x.globalAlpha = op;
    const txt = node.data;
    for (let i = 0; i < txt.length; i++) {
      if (/\s/.test(txt[i])) continue;
      _range.setStart(node, i); _range.setEnd(node, i + 1);
      const cr = _range.getBoundingClientRect();
      if (!cr.width) continue;
      const gch = up ? txt[i].toUpperCase() : txt[i];
      const asc = x.measureText(gch).fontBoundingBoxAscent;
      const px = cr.left - r.left + pad, py = cr.top - r.top + pad + asc;
      if (hasFill) { x.fillStyle = fill; x.fillText(gch, px, py); }
      if (sw > 0) { x.lineWidth = sw; x.strokeStyle = cs.webkitTextStrokeColor; x.strokeText(gch, px, py); }
    }
  }
  x.globalAlpha = 1;
  L.tex.needsUpdate = true;
}
function labelsTick() {
  let any = false;
  for (const L of labels) {
    const want = L.live();
    if (want !== L.on) { L.on = want; L.el.classList.toggle('is-gl', want); L.mesh.visible = want; L.dirty = true; glDirty = true; }
    if (!want) continue;
    any = true;
    const r = L.el.getBoundingClientRect();
    if (L.dirty || L.always() || Math.abs(r.width - L.rw) > 0.5 || Math.abs(r.height - L.rh) > 0.5) {
      drawLabel(L, r); L.rw = r.width; L.rh = r.height; L.dirty = false;
    }
    L.mesh.position.set(r.left + r.width / 2, -(r.top + r.height / 2), L.z);
    L.mesh.scale.set(L.w, L.h, 1);
    L.mesh.material.opacity = L.alpha();
  }
  return any;
}

/* ------------------------------------------------------------------ saracinesche */
// Ogni cella ha la sua saracinesca (nera, col bordo arancio della barra del loader). Si alzano all'apertura e si
// abbassano/rialzano nei passaggi tra le scene: la cornice chiusa diventa un pannello che diventa la scena dopo.
function addShut(el) {
  const s = document.createElement('span'); s.className = 'shut'; s.setAttribute('aria-hidden', 'true');
  const d = document.createElement('span'); d.className = 'shut__d';
  s.appendChild(d); el.appendChild(s);
  d._c = -1;
  return d;
}
function shutSet(d, c) {
  if (Math.abs(d._c - c) < 0.0005) return;
  d._c = c;
  d.parentElement.style.visibility = c > 0.001 ? 'visible' : 'hidden';
  d.style.transform = `translate3d(0,calc(${(-(1 - c) * 100).toFixed(2)}% - ${((1 - c) * 9).toFixed(1)}px),0)`;
}
function shutGroup(doors, c, spread = 0.45) {
  const n = doors.length;
  doors.forEach((d, i) => { const a = n > 1 ? (i / (n - 1)) * spread : 0; shutSet(d, easeIO(span(c, a, a + 1 - spread))); });
}
const visibleDoors = (doors) => doors.filter((d) => d.parentElement.parentElement.offsetParent !== null);

/* ------------------------------------------------------------------ FLIP */
// Misura le celle nelle due disposizioni (classe is-b sulla griglia) e interpola con sole transform:
// la cella trasla, lo sfondo scala (il raggio viene corretto per non deformarsi). I contenuti A e B si trasformano
// l'uno nell'altro: A si scala verso la misura di B mentre sfuma, B parte dalla misura di A. Non c'è un tratto vuoto.
function makeFlip(grid, { stagger = 0.25, onCell = null } = {}) {
  const items = $$('.cell', grid).map((el) => ({
    el, bg: $('.cell__bg', el), a: $('.cell__a', el), b: $('.cell__b', el), inn: $('.cell__in', el), hi: $('.cell__hi', el),
    door: addShut(el),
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
      it.ka = clamp(Math.min(it.B.w / it.A.w, it.B.h / it.A.h), 0.4, 1.7);
      it.kb = clamp(Math.min(it.A.w / it.B.w, it.A.h / it.B.h), 0.4, 1.7);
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
    // la saracinesca della cella segue la sagoma visibile (lo sfondo), non la scatola della cella
    const sh = it.door.parentElement;
    sh.style.transform = it.bg.style.transform; sh.style.borderRadius = it.bg.style.borderRadius;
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
        const oa = 1 - span(lt, 0.36, 0.66), ob = span(lt, 0.3, 0.6);
        it.a.style.opacity = oa.toFixed(3); it.a.style.visibility = oa > 0.01 ? 'visible' : 'hidden';
        it.b.style.opacity = ob.toFixed(3); it.b.style.visibility = ob > 0.01 ? 'visible' : 'hidden';
        it.a.style.transform = `translate3d(0,${(-lt * h * 0.07).toFixed(1)}px,0) scale(${lerp(1, it.ka, lt).toFixed(4)})`;
        it.b.style.transform = `translate3d(0,${((1 - lt) * h * 0.07).toFixed(1)}px,0) scale(${lerp(it.kb, 1, lt).toFixed(4)})`;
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
const zoomTag = $('#zoomTag');
// posizioni: [x, y, lato, rotazione] in frazioni del palco; lato in frazioni dell'unità U
const HERO_POS = isMobile ? {
  sfera: { A: [0.385, 0.474, 0.2, 0], B: [0.93, 0.36, 0.16, 20] },
  cubo: { A: [0.83, 0.456, 0.34, 6], B: [0.5, 0.585, 0.22, -8] },
  fiore: { A: [0.17, 0.6, 0.4, -6], B: [0.15, 0.575, 0.3, 14] },
  disco: { A: [0.37, 0.75, 0.3, 0], B: [0.03, 0.8, 0.18, -20] },
  stella: { A: [0.68, 0.62, 0.56, -8], B: [0.78, 0.545, 0.4, 14] },
  anello: { A: [0.79, 0.712, 0.34, 4], B: [0.9, 0.035, 0.27, -6] },
} : {
  sfera: { A: [0.535, 0.6, 0.115, 0], B: [0.7, 0.468, 0.11, 30] },
  cubo: { A: [0.612, 0.53, 0.2, 6], B: [0.085, 0.69, 0.17, -10] },
  fiore: { A: [0.088, 0.76, 0.29, -6], B: [0.24, 0.735, 0.2, 18] },
  disco: { A: [0.482, 0.86, 0.2, 0], B: [0.968, 0.33, 0.17, 24] },
  stella: { A: [0.556, 0.735, 0.335, -8], B: [0.395, 0.63, 0.29, 12] },
  anello: { A: [0.66, 0.9, 0.25, 4], B: [0.725, 0.9, 0.17, -8] },
};
const hero = { p: 0, pop: 0, ab: 0, W: 0, H: 0, U: 0, sq: 0, bump: 0, zb: null, zp: 0, drop: heroBlobs.map(() => ({ v: 0 })) };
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
  const big = Math.min(W * 0.66, H * 0.56);
  heroBlobs.forEach((b, i) => {
    const P = HERO_POS[b.el.dataset.k];
    let cx = lerp(P.A[0], P.B[0], k) * W, cy = lerp(P.A[1], P.B[1], k) * H;
    const size = lerp(P.A[2], P.B[2], k) * U;
    const dn = b.depth / 3;
    // escono dal riquadro: si allargano dal centro, salgono, crescono (di più le più vicine: la camera si avvicina)
    cx += (cx - W / 2) * 0.17 * pop * dn;
    cy += (cy - H / 2) * 0.06 * pop - H * 0.075 * pop * dn + hero.drop[i].v;
    let s = (size / b.base) * (1 + pop * 0.105 * b.depth);
    let rot = lerp(P.A[3], P.B[3], k) + pop * (i % 2 ? 9 : -9);
    // forma scelta: viene al centro, grande, e si gira col dito
    const z = b.zoom;
    if (z > 0.001) { cx = lerp(cx, W / 2, z); cy = lerp(cy, H * 0.45, z); s = lerp(s, big / b.base, z); rot *= 1 - clamp(z); }
    b.s = s; b.rot = rot;
    b.lift = pop + clamp(z) * 0.8;
    b.z = z > 0.02 ? 9000 : b.z0;
    b.x = cx - b.base / 2; b.y = cy - b.base / b.ar / 2;
  });
}
function heroFrameWrite() {
  const pop = hero.pop;
  heroFrame.style.transform = `translate3d(0,calc(${(-pop * 2.5).toFixed(2)}% + ${(hero.bump * 7).toFixed(1)}px),0) rotateX(${(pop * (isMobile ? 34 : 44)).toFixed(2)}deg) scale(${((1 - pop * (isMobile ? 0.14 : 0.2)) * (1 - hero.sq * 0.04)).toFixed(4)})`;
}
function heroApply(p) {
  hero.p = p;
  hero.pop = ease(span(p, 0, 0.3)) * (1 - ease(span(p, 0.7, 0.96)));
  hero.ab = span(p, 0.34, 0.8);
  heroFrameWrite();
  heroFlip.apply(span(p, 0.34, 0.74));
  if (hero.zb && Math.abs(p - hero.zp) > 0.025) closeZoom();
}
function closeZoom() {
  const b = hero.zb;
  if (!b) return;
  hero.zb = null;
  gsap.to(b, { zoom: 0, duration: reducedMotion ? 0.01 : 0.6, ease: 'power3.inOut', overwrite: true });
  zoomTag.classList.remove('is-on');
}
function heroZoom(b) {
  if (hero.zb === b) { closeZoom(); return; }
  closeZoom();
  hero.zb = b; hero.zp = hero.p;
  b.drag.x = b.drag.y = b.vel.x = b.vel.y = 0;
  gsap.to(b, { zoom: 1, duration: reducedMotion ? 0.01 : 0.85, ease: 'back.out(1.25)', overwrite: true });
  spin(b, 12 * b.dir, 0);
  zoomTag.textContent = `${SHAPES[b.shape].tag} — trascina per girarla, tocca per rimetterla a posto`;
  zoomTag.classList.add('is-on');
}
heroBlobs.forEach((b) => { b.onTap = heroZoom; });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeZoom(); });
document.addEventListener('pointerdown', (e) => { if (hero.zb && !(e.target.closest && e.target.closest('.blob'))) closeZoom(); });

// piani di liquido dietro e davanti
const liquids = $$('.liquid').map((el) => ({ el, d: parseFloat(el.dataset.depth) }));
function liquidsWrite(p) {
  for (const l of liquids) {
    const s = l.d < 0 ? 1 + hero.pop * 0.12 : 1;
    l.el.style.transform = `translate3d(${(p.sx * l.d * PAR).toFixed(1)}px,${(p.sy * l.d * PAR - (l.d > 0 ? hero.pop * VH * 0.06 : 0)).toFixed(1)}px,0) scale(${s.toFixed(3)})`;
  }
}

$('#shakeBtn').addEventListener('click', (e) => {
  const btn = e.currentTarget;
  btn.classList.remove('is-go'); void btn.offsetWidth; btn.classList.add('is-go');
  closeZoom();
  const k = isMobile ? 0.55 : 1;
  heroBlobs.forEach((b) => {
    if (reducedMotion) return;
    b.vel.x += rnd(-1700, 1700) * k; b.vel.y += rnd(-2100, 500) * k;
    spin(b, rnd(-18, 18), rnd(-18, 18));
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
    b.s = lerp(1, sb / sa, c.t) * (1 + it.act * c.t * 0.34);
    b.lift = it.act * c.t * 0.6;
    b.rot = (i % 2 ? 8 : -8) * (1 - c.t) + it.act * 14;
    b.boost = it.act * c.t; // la forma della riga attiva gira più svelta
    b.x = cx - sa / 2; b.y = cy - sa / b.ar / 2;
    b.z = it.act > 0.5 ? 8000 : b.z0;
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
const toolDoors = [rail, $('.tools__search'), $('.tools__note')].map(addShut);
const roll = makeBlob($('#rollBlob'));
roll.still = true; roll.fixedQ = true;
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
  // rotola davvero: l'angolo è lo spazio percorso diviso il raggio
  roll.rollA = xs / (tl.size * 0.44);
  if (roll.img) roll.rot = roll.rollA * 57.3;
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
let stepLanded = 0;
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
    stepBlobs[i].ext = sc;
    stepBlobs[i].z = 1000 + i * 1000;
  });
  // quando una carta atterra la sua forma prende un colpo e gira
  if (landed > stepLanded) spin(stepBlobs[landed - 1], 20, 6);
  stepLanded = landed;
  dots.forEach((d, i) => d.classList.toggle('is-on', i < landed));
}

/* ------------------------------------------------------------------ 5. creativi */
const makers = $$('#makers .maker');
const makerDoors = makers.map(addShut);
const flipCount = $('#flipCount');
makers.forEach((m) => {
  const b = makeBlob($('.blob', m));
  b.onTap = () => {}; // il tocco gira la cella (clic sul pulsante)
  m.addEventListener('click', () => {
    if (performance.now() - b.dragEnd < 300) return; // era un trascinamento, non un tocco
    const on = m.getAttribute('aria-pressed') !== 'true';
    m.setAttribute('aria-pressed', on);
    const w = m.offsetWidth, h = m.offsetHeight;
    gsap.to(b, { x: on ? w * 0.36 : 0, y: on ? -h * 0.42 : 0, s: on ? 0.56 : 1, rot: on ? 18 : 0, lift: on ? 0.8 : 0, duration: reducedMotion ? 0.01 : 0.8, ease: 'back.out(1.5)', overwrite: true });
    if (!reducedMotion) gsap.fromTo(b, { kick: 0.7 }, { kick: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    spin(b, on ? 22 : -22, 4);
    flipCount.textContent = `${makers.filter((x) => x.getAttribute('aria-pressed') === 'true').length}/6`;
    gsap.fromTo(flipCount, { scale: 1.3 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
  });
  if (finePointer) tilt(m, { max: 8 });
});
const makerBlobs = makers.map((m) => $('.blob', m)._blob);

/* ------------------------------------------------------------------ 6. finale */
// La cornice si chiude e diventa un piedistallo; le forme piovono e si ammucchiano con fisica vera
// (gravità, urti tra cerchi, pavimento, pareti, piedistallo) e si possono prendere e lanciare.
const endStage = $('.end .stage'), endFrame = $('#endFrame'), endLogo = $('.end__logo'), endCopy = $('#endCopy');
const shutT = $('.shutter--t'), shutB = $('.shutter--b');
const endBlobs = $$('#endBlobs .blob').map(makeBlob);
const endDoors = $$('.end__cells > div').map(addShut);
const END_SIZE = isMobile
  ? { stella: 0.4, anello: 0.34, fiore: 0.34, cubo: 0.28, disco: 0.28, sfera: 0.22 }
  : { stella: 0.29, anello: 0.25, fiore: 0.26, cubo: 0.215, disco: 0.21, sfera: 0.16 };
const END_K = isMobile ? 0.62 : 0.38;
const end = { W: 0, H: 0, U: 0, p: 0, ty: 0, co: 0 };
const endScene = $('#fine');
const pile = { on: false, t: 0, F: 0, ped: { l: 0, r: 0, t: 0, b: 0 }, rect: null };
endBlobs.forEach((b) => { b.el.style.visibility = 'hidden'; b.phys = true; b.hidden = true; b.px = 0; b.py = 0; b.vx = 0; b.vy = 0; b.r = 10; b.act = false; b.onTap = (x) => { x.vy -= 900; x.vx += rnd(-300, 300); spin(x, rnd(-14, 14), rnd(-14, 14)); }; });
function endMeasure() {
  end.W = endStage.offsetWidth; end.H = endStage.offsetHeight;
  end.U = isMobile ? end.W : Math.min(end.W * 0.6, end.H);
  endBlobs.forEach((b, i) => {
    b.base = END_SIZE[b.el.dataset.k] * end.U; b.r = b.base * 0.44; b.z0 = b.z = 1000 + i * 1000;
    b.el.style.width = b.base.toFixed(0) + 'px';
  });
  const fw = endFrame.offsetWidth, fh = endFrame.offsetHeight, cx = endFrame.offsetLeft + fw / 2, bottom = endFrame.offsetTop + fh;
  // su mobile la cornice è alta: il piedistallo affonda sotto il bordo e ne resta fuori un terzo di schermo
  const hp = isMobile ? end.H * 0.3 : fh * END_K;
  end.ty = bottom - hp - endFrame.offsetTop - fh * (1 - END_K) / 2;
  pile.F = bottom;
  pile.ped = { l: cx - fw * END_K / 2, r: cx + fw * END_K / 2, t: bottom - hp, b: bottom + 400 };
  endApply(end.p);
}
function pileStart() {
  pile.on = true; pile.t = 0;
  endBlobs.forEach((b, i) => { b.act = false; b.hidden = true; b.spawnAt = i * 0.24; });
  if (reducedMotion) for (let i = 0; i < 700; i++) pileStep(1 / 60);
}
function pileStop() {
  pile.on = false;
  endBlobs.forEach((b) => { b.act = false; b.hidden = true; b.el.style.visibility = 'hidden'; });
}
function pileStep(dt) {
  pile.t += dt;
  const W = end.W, F = pile.F, ped = pile.ped;
  for (const b of endBlobs) {
    if (!b.act && pile.t >= b.spawnAt) {
      b.act = true; b.hidden = false; b.el.style.visibility = 'visible';
      b.px = W * rnd(0.2, 0.8); b.py = -b.r - 30; b.vx = rnd(-260, 260); b.vy = 260;
      if (b.w) b.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-6, 6));
    }
  }
  const N = 3, h = dt / N;
  for (let s = 0; s < N; s++) {
    for (const b of endBlobs) {
      if (!b.act) continue;
      if (b.dragging && pile.rect) {
        // segue il dito come un corpo vero: spinge le altre e conserva la velocità al rilascio
        b.vx = clamp((b.ptr.x - pile.rect.left - b.px) * 22, -4200, 4200);
        b.vy = clamp((b.ptr.y - pile.rect.top - b.py) * 22, -4200, 4200);
      } else b.vy += 2600 * h;
      b.px += b.vx * h; b.py += b.vy * h;
      let touch = false;
      const r = b.r;
      if (b.px < r) { b.px = r; if (b.vx < 0) b.vx *= -0.45; }
      if (b.px > W - r) { b.px = W - r; if (b.vx > 0) b.vx *= -0.45; }
      if (b.py > F - r) { b.py = F - r; if (b.vy > 0) b.vy = b.vy > 90 ? -b.vy * 0.38 : 0; touch = true; }
      // piedistallo (la cornice chiusa): cerchio contro rettangolo
      const qx = clamp(b.px, ped.l, ped.r), qy = clamp(b.py, ped.t, ped.b);
      let dx = b.px - qx, dy = b.py - qy;
      const d2 = dx * dx + dy * dy;
      if (d2 < r * r) {
        let nx = 0, ny = -1, pen = r + (b.py - ped.t);
        if (d2 > 1e-6) { const d = Math.sqrt(d2); nx = dx / d; ny = dy / d; pen = r - d; }
        b.px += nx * pen; b.py += ny * pen;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) { const e = vn < -90 ? 1.38 : 1; b.vx -= e * vn * nx; b.vy -= e * vn * ny; }
        if (ny < -0.5) touch = true;
      }
      if (touch) { b.vx *= 0.985; if (b.w) b.w.z += (-b.vx / r - b.w.z) * 0.25; }
    }
    for (let i = 0; i < endBlobs.length; i++) {
      const A = endBlobs[i];
      if (!A.act) continue;
      for (let j = i + 1; j < endBlobs.length; j++) {
        const B = endBlobs[j];
        if (!B.act) continue;
        const dx = B.px - A.px, dy = B.py - A.py, rr = A.r + B.r, d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr || d2 < 1e-6) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, pen = rr - d;
        const ma = A.dragging ? 0 : 1 / (A.r * A.r), mb = B.dragging ? 0 : 1 / (B.r * B.r), ms = ma + mb || 1;
        A.px -= nx * pen * (ma / ms); A.py -= ny * pen * (ma / ms);
        B.px += nx * pen * (mb / ms); B.py += ny * pen * (mb / ms);
        const vn = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
        if (vn < 0) {
          const k = -(1 + (vn < -120 ? 0.3 : 0)) * vn / ms;
          A.vx -= k * ma * nx; A.vy -= k * ma * ny; B.vx += k * mb * nx; B.vy += k * mb * ny;
          if (vn < -200 && A.w && B.w) { const tw = clamp(-vn * 0.003, 0, 6); A.w.x -= ny * tw; A.w.y += nx * tw; B.w.x += ny * tw; B.w.y -= nx * tw; }
        }
      }
    }
  }
  for (const b of endBlobs) { b.x = b.px - b.base / 2; b.y = b.py - b.base / b.ar / 2; b.lift = 0.15; }
}
function endApply(p) {
  end.p = p;
  const shut = ease(span(p, 0.04, 0.34));
  shutT.style.transform = shutB.style.transform = `scaleY(${shut.toFixed(4)})`;
  const sh = ease(span(p, 0.3, 0.56));
  endFrame.style.transform = `translate3d(0,${(sh * end.ty).toFixed(1)}px,0) scale(${lerp(1, END_K, sh).toFixed(4)})`;
  endLogo.style.opacity = span(p, 0.3, 0.42).toFixed(3);
  const c = span(p, 0.6, 0.78);
  end.co = c;
  endCopy.style.opacity = c.toFixed(3);
  endCopy.style.transform = `translate3d(0,${((1 - ease(c)) * -30).toFixed(1)}px,0)`;
  endCopy.style.pointerEvents = c > 0.5 ? 'auto' : 'none';
  if (p > 0.56 && !pile.on) pileStart();
  else if (p < 0.5 && pile.on) pileStop();
}

/* ------------------------------------------------------------------ passaggi tra le scene */
// La scena che esce abbassa le saracinesche: la sua cornice diventa un pannello nero pieno. Il pannello viaggia e
// cambia misura fino a coincidere con la cornice della scena dopo (chiusa), che poi rialza le sue saracinesche.
// Tutto è legato allo scroll (si può tornare indietro) e mosso con sole transform.
const xpanel = document.createElement('div');
xpanel.className = 'xpanel'; xpanel.setAttribute('aria-hidden', 'true');
document.body.appendChild(xpanel);
// sul pannello in viaggio compare il capitolo che sta arrivando (in avanti di un passo rispetto allo scroll)
const xlabel = document.createElement('p');
xlabel.className = 'xlabel'; xlabel.setAttribute('aria-hidden', 'true');
document.body.appendChild(xlabel);
const XF = [
  { a: heroFrame, b: $('.cats__frame'), A: () => visibleDoors(heroFlip.items.map((it) => it.door)), B: () => catsFlip.items.map((it) => it.door), trig: '#categorie', label: '02<i></i>Mestieri' },
  { a: $('.cats__frame'), b: toolsFrame, A: () => catsFlip.items.map((it) => it.door), B: () => toolDoors, trig: '#strumenti', label: '03<i></i>Attrezzi' },
  { a: $('.makers__frame'), b: endFrame, A: () => makerDoors, B: () => endDoors, trig: '#fine', label: '06<i></i>Si chiude' },
];
let xpOn = null;
function xferApply(X, t) {
  if (intro.phase !== 'done' || reducedMotion) return;
  shutGroup(X.A(), span(t, 0, 0.3));
  shutGroup(X.B(), t >= 0.999 ? 0 : 1 - span(t, 0.8, 1));
  const m = span(t, 0.26, 0.82);
  X.a.classList.toggle('is-gone', m > 0);
  X.b.classList.toggle('is-wait', m < 1);
  X.close = span(t, 0, 0.3);
  const on = m > 0 && m < 1;
  if (on) {
    const ra = X.a.getBoundingClientRect(), rb = X.b.getBoundingClientRect();
    const e = easeIO(m);
    const w = lerp(ra.width, rb.width, e), h = lerp(ra.height, rb.height, e);
    const cx = lerp(ra.left + ra.width / 2, rb.left + rb.width / 2, e), cy = lerp(ra.top + ra.height / 2, rb.top + rb.height / 2, e);
    const sx = w / 1000, sy = h / 1000, R = parseFloat(getComputedStyle(X.a).borderTopLeftRadius) || 40;
    const rot = Math.sin(e * Math.PI) * (X.trig === '#strumenti' ? 2.5 : -2.5);
    xpanel.style.transform = `translate3d(${(cx - 500).toFixed(1)}px,${(cy - 500).toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
    xpanel.style.borderRadius = `${(R / sx).toFixed(1)}px / ${(R / sy).toFixed(1)}px`;
    if (xpOn !== X) xlabel.innerHTML = X.label;
    const k = Math.sin(m * Math.PI);
    xlabel.style.transform = `translate3d(${(cx - VW / 2).toFixed(1)}px,${(cy - VH / 2 + (0.5 - m) * 60).toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${(0.85 + k * 0.15).toFixed(3)})`;
    xlabel.style.opacity = clamp(k * 1.8).toFixed(3);
    xpOn = X;
  } else if (xpOn === X) xpOn = null;
  xpanel.style.visibility = xlabel.style.visibility = xpOn ? 'visible' : 'hidden';
}

/* ------------------------------------------------------------------ fotogramma */
const scenes = $$('.scene');
const live = new Map(scenes.map((s) => [s, true]));
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    live.set(en.target, en.isIntersecting);
    blobs.forEach((b) => { if (b.scene === en.target) b.live = en.isIntersecting; });
    if (en.target.id === 'strumenti') typeLive = en.isIntersecting;
  });
}, { rootMargin: '25% 0px 25% 0px' });
scenes.forEach((s) => io.observe(s));

const heads = $$('.head__t');
let lastT = performance.now(), lastY = window.scrollY, skew = 0, skewW = 0;
function frame() {
  const now = performance.now();
  const dt = clamp((now - lastT) / 1000, 0.001, 0.05);
  lastT = now;
  const y = window.scrollY;
  scrollV = lerp(scrollV, (y - lastY) / dt, 0.25); lastY = y;
  introTick(now);
  if (live.get(scenes[0])) { heroBlobLayout(); liquidsWrite(pointer); }
  if (pile.on && endBlobs[0].live) {
    pile.rect = endStage.getBoundingClientRect();
    pileStep(dt);
  }
  physics(dt);
  // le forme delle celle chiuse da una saracinesca si ritirano con lei
  // la forma sparisce quando la saracinesca è giù al 70 %: niente puntini sulle celle nere
  const doorExt = (c) => Math.max(0, (0.7 - Math.max(0, c)) / 0.7);
  catBlobs.forEach((b, i) => { b.ext = doorExt(catsFlip.items[i].door._c); });
  roll.ext = doorExt(toolDoors[0]._c);
  // le forme dell'hero si ritirano mentre la cornice dell'hero si chiude
  const hc = intro.phase === 'done' && !reducedMotion ? XF[0].close || 0 : 0;
  heroBlobs.forEach((b) => { b.ext = doorExt(easeIO(hc)); });
  makerBlobs.forEach((b, i) => { b.ext = doorExt(makerDoors[i]._c); });
  writeHandles(pointer, now / 1000);
  syncForms(dt);
  // i titoli si piegano con la velocità dello scroll
  if (!reducedMotion) {
    skew += (clamp(-scrollV * 0.0022, -7, 7) - skew) * 0.14;
    if (Math.abs(skew - skewW) > 0.04) { skewW = Math.abs(skew) < 0.05 ? 0 : skew; heads.forEach((h) => { h.style.transform = `skewX(${skewW.toFixed(2)}deg)`; }); }
  }
}

function assignZ() {
  scenes.forEach((s) => {
    blobs.filter((b) => b.scene === s).sort((a, b) => a.depth - b.depth).forEach((b, i) => { b.z0 = b.z = 1000 + i * 1000; });
  });
}
function measureAll() {
  VW = window.innerWidth; VH = window.innerHeight;
  if (forge) forge.resize();
  heroMeasure(); heroFlip.measure(); catsMeasure(); toolsMeasure(); endMeasure();
  [...stepBlobs, ...makerBlobs].forEach((b) => { b.base = b.el.offsetWidth; });
}

function setupScroll() {
  smoothScroll();
  autoReveal();
  gsap.ticker.add(frame); // dopo Lenis: le maniglie si leggono con lo scroll già aggiornato
  if (reducedMotion) {
    // niente pin: ogni scena mostra uno stato compiuto e leggibile
    heroApply(0); catsApply(0.52); toolsApply(1); endApply(1);
    return;
  }
  ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: '+=260%', pin: true, scrub: true, onUpdate: (st) => heroApply(st.progress), onRefresh: (st) => heroApply(st.progress) });
  ScrollTrigger.create({ trigger: '#categorie', start: 'top top', end: '+=230%', pin: true, scrub: true, onUpdate: (st) => catsApply(st.progress), onRefresh: (st) => catsApply(st.progress) });
  // la scena degli attrezzi è ferma mentre la sfera percorre tutti e sei i tondi
  ScrollTrigger.create({ trigger: '#strumenti', start: 'top top', end: '+=200%', pin: true, scrub: true, onUpdate: (st) => toolsApply(span(st.progress, 0.03, 0.95)), onRefresh: (st) => toolsApply(span(st.progress, 0.03, 0.95)) });
  ScrollTrigger.create({ trigger: '#passi', start: 'top top', end: '+=220%', pin: true, scrub: true, onUpdate: (st) => stepsApply(st.progress), onRefresh: (st) => stepsApply(st.progress) });
  gsap.from(makers, { y: 70, autoAlpha: 0, rotation: (i) => (i % 2 ? 4 : -4), duration: 0.9, ease: 'back.out(1.4)', stagger: 0.07, scrollTrigger: { trigger: '#makers', start: 'top 82%' } });
  ScrollTrigger.create({ trigger: '#fine', start: 'top top', end: '+=230%', pin: true, scrub: true, onUpdate: (st) => endApply(st.progress), onRefresh: (st) => endApply(st.progress) });
  XF.forEach((X) => ScrollTrigger.create({ trigger: X.trig, start: 'top bottom', end: 'top top', onUpdate: (st) => xferApply(X, st.progress), onRefresh: (st) => xferApply(X, st.progress) }));
  // voce attiva nel dock
  $$('.dock a[href^="#"]').forEach((a) => {
    const id = a.getAttribute('href');
    if (id === '#top') return;
    ScrollTrigger.create({ trigger: id, start: 'top 55%', end: 'bottom 55%', toggleClass: { targets: a, className: 'is-on' } });
  });
}

/* ------------------------------------------------------------------ micro-interazioni */
function magnetic(el, k = 0.28) {
  const x = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3' });
  el.classList.add('is-mag');
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    x((e.clientX - r.left - r.width / 2) * k); y((e.clientY - r.top - r.height / 2) * k);
  }, { passive: true });
  el.addEventListener('pointerleave', () => { x(0); y(0); });
  el.addEventListener('pointerdown', () => gsap.to(el, { scale: 0.94, duration: 0.15 }));
  el.addEventListener('pointerup', () => gsap.to(el, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)' }));
}
function microSetup() {
  const dot = customCursor();
  if (!dot) return;
  document.addEventListener('pointerover', (e) => { dot.classList.toggle('is-grab', !!(e.target.closest && e.target.closest('.blob'))); });
  if (!reducedMotion) $$('.btn, .main__go, .dock__logo').forEach((el) => magnetic(el));
}

/* ------------------------------------------------------------------ apertura */
// Il loader è il banco spento: cornice nera con la saracinesca abbassata, logo, stato, contatore, barra arancio.
// Il contatore è vero e parte subito: byte di Three.js scaricati (flusso), font, moduli, stanza riflessa, sei forme
// costruite e compilate una per una (senza WebGL: le dodici immagini). A ogni settimo cade una forma e accende una
// lettera di «ACCESA». Poi ogni pezzo del loader DIVENTA un pezzo della UI, senza dissolvenze tra due mondi:
//   saracinesca → nove saracinesche di cella che si alzano in cascata (la cornice nera è la stessa)
//   insegna ACCESA → titolo dell'hero (stesso elemento, disegnato nella tela tra le forme)
//   sei forme → le stesse istanze 3D dell'hero
//   contatore 100% → numero della pillola «Forme spostate» (vola al suo posto e scende a 00)
//   barra arancio → dock di navigazione (si stringe nella pillola, le voci si srotolano)
//   logo e stato del loader → logo e sopratitolo della barra in alto
//   «6/6 forme sul banco» → istruzione «Tocca una forma» (o il sottotitolo su mobile)
//   fondo spento → luce lilla che si allarga dal centro (fondo della hero)
// ?lento=N rallenta l'apertura di N volte (solo per fotografarla in GPU software, dove ogni schermata costa mezzo secondo)
const SLOW = Math.max(1, parseFloat(new URLSearchParams(location.search).get('lento')) || 1);
if (SLOW > 1) gsap.globalTimeline.timeScale(1 / SLOW);
const DBG = {}; const FILM = new URLSearchParams(location.search).has('pellicola');
if (SLOW > 1 || FILM) window.__intro = DBG;
const T0 = performance.now();
const prog = {};
const part = (name, weight) => { prog[name] = { weight, f: 0 }; return (f) => { prog[name].f = Math.max(prog[name].f, clamp(f)); }; };
const realProgress = () => { let s = 0, t = 0; for (const k in prog) { s += prog[k].f * prog[k].weight; t += prog[k].weight; } return t ? s / t : 0; };
const intro = DBG.i = { phase: reducedMotion ? 'done' : 'load', shown: 0, dropped: 0, landed: 0, lastDrop: 0, skip: window.scrollY > 60, fonts: false, tl: null, pct: -1 };
const gatePct = $('#gatePct'), gateN = $('#gateN'), gateBar = $('#gateBar'), gateState = $('#gateState');
intro.shown = (parseInt(gatePct.textContent, 10) || 0) / 100; // riparte da dove l'ha portato lo script nel loader
const heroWord = $('#heroWord');
const letters = splitText(heroWord);
const heroDoors = () => visibleDoors(heroFlip.items.map((it) => it.door));
if (intro.phase === 'load') {
  heroWord.classList.add('is-neon');
  hero.drop.forEach((d) => { d.v = -window.innerHeight * 1.3; });
  heroDoors().forEach((d) => shutSet(d, 1));
  const skip = () => { intro.skip = true; if (intro.tl) intro.tl.timeScale(3.5); };
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((ev) => window.addEventListener(ev, skip, { passive: true }));
}
const formReady = (b) => !!(b.gl || b.img);
function dropForm(i) {
  const fast = intro.phase !== 'load' || intro.skip;
  if (heroBlobs[i].w) heroBlobs[i].w.set(rnd(-10, 10), rnd(-12, 12), rnd(-6, 6));
  gsap.to(hero.drop[i], { v: 0, duration: fast ? 0.6 : 0.95, ease: 'bounce.out' });
  gsap.delayedCall(fast ? 0.22 : 0.345, () => {
    intro.landed++;
    gateN.textContent = intro.landed;
    if (letters[i]) {
      letters[i].classList.add('is-lit');
      gsap.fromTo(letters[i], { yPercent: 28 }, { yPercent: 0, duration: 0.5, ease: 'back.out(3)' });
    }
    if (intro.phase === 'load') gsap.fromTo(hero, { bump: 1 }, { bump: 0, duration: 0.55, ease: 'elastic.out(1, 0.35)', onUpdate: heroFrameWrite });
  });
}
function introTick(now) {
  if (intro.phase === 'done' && intro.dropped >= 6) return;
  const el = now - T0;
  if (intro.phase === 'load') {
    // il numero segue l'avanzamento vero, con un passo massimo per fotogramma e una durata minima di 1,6 s
    const target = Math.min(realProgress(), intro.skip ? 1 : el / (1600 * SLOW));
    const step = clamp((now - (intro.tPrev || now)) / 1000, 0, 0.1) * (intro.skip ? 4 : 0.9) / SLOW; // passo legato al tempo, non ai fotogrammi
    intro.tPrev = now;
    intro.shown = Math.max(intro.shown, Math.min(target, intro.shown + step));
    const pct = Math.round(intro.shown * 100);
    if (pct !== intro.pct) { intro.pct = pct; gatePct.textContent = String(pct).padStart(3, '0'); gateBar.style.transform = `scaleX(${intro.shown.toFixed(3)})`; }
  }
  // le forme cadono una alla volta, al passo del contatore, appena la loro geometria è pronta
  const nb = heroBlobs[intro.dropped];
  if (nb && formReady(nb) && now - intro.lastDrop > (intro.skip || intro.phase !== 'load' ? 70 : 150) * SLOW
    && (intro.phase !== 'load' || intro.shown >= (intro.dropped + 1) / 7)) {
    intro.lastDrop = now;
    dropForm(intro.dropped++);
  }
  if (intro.phase === 'load' && ((intro.shown >= 0.999 && intro.landed >= 6 && intro.fonts) || el > 6000 * SLOW)) ignite();
}
function ready() {
  html.classList.remove('js-intro');
  html.classList.add('is-ready');
  const dark = $('.hero__dark'); if (dark) dark.remove();
  const gate = $('#gate'); if (gate) gate.remove();
  heroWord.classList.remove('is-neon');
  heroDoors().forEach((d) => shutSet(d, 0));
  intro.phase = 'done';
  labels.forEach((L) => { L.dirty = true; });
  ScrollTrigger.refresh();
}

/* un pezzo del loader vola al posto di un pezzo della UI (stesso centro, scala dall'altezza, colore che cambia) */
const flyLayer = document.createElement('div');
flyLayer.className = 'fly'; flyLayer.setAttribute('aria-hidden', 'true');
document.body.appendChild(flyLayer);
const firstVisible = (sels) => sels.map((q) => $(q)).find((e) => e && e.offsetParent !== null && e.getBoundingClientRect().width > 0);
function fly(tl, at, src, dst, { dur = 0.8, ease: ez = 'expo.inOut', onFly = null } = {}) {
  if (!src || !dst) return;
  tl.add(() => {
    const a = src.getBoundingClientRect(), b = dst.getBoundingClientRect();
    const cl = src.cloneNode(true);
    cl.removeAttribute('id'); cl.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
    Object.assign(cl.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: '0', color: getComputedStyle(src).color, transformOrigin: '50% 50%' });
    flyLayer.appendChild(cl);
    src.style.visibility = 'hidden'; dst.style.visibility = 'hidden';
    const s = Math.min(b.height / a.height, b.width / a.width);
    const p = { k: 0 };
    gsap.timeline({ onComplete: () => { cl.remove(); dst.style.visibility = ''; gsap.fromTo(dst, { scale: 1.25 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', clearProps: 'transform' }); } })
      .to(cl, { x: b.left + b.width / 2 - (a.left + a.width / 2), y: b.top + b.height / 2 - (a.top + a.height / 2), scale: s, duration: dur, ease: ez }, 0)
      .to(cl, { color: getComputedStyle(dst).color, duration: dur * 0.35, ease: 'none' }, dur * 0.6)
      .to(p, { k: 1, duration: dur, ease: 'power2.inOut', onUpdate: () => onFly && onFly(cl, p.k) }, 0)
      .timeScale(intro.skip ? 3.5 : 1);
  }, at);
}

function ignite() {
  intro.phase = 'ignite';
  gatePct.textContent = '100'; gateBar.style.transform = 'scaleX(1)';
  gateState.textContent = 'Si accende';
  letters.forEach((l) => l.classList.add('is-lit'));
  const gl = !!forge;
  const mainBg = $('.cell--main .cell__bg'), mainRest = $$('.main > :not(.main__word)');
  const dock = $('.dock'), dockLinks = $$('.dock a');
  const doors = heroDoors();
  const mainDoor = heroFlip.items.find((it) => it.el.classList.contains('cell--main')).door;
  // ordine delle saracinesche: dalla cella del titolo verso l'esterno
  const mr = mainDoor.parentElement.getBoundingClientRect();
  const dist = (d) => { const r = d.parentElement.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - mr.left - mr.width / 2, r.top + r.height / 2 - mr.top - mr.height / 2); };
  // la cella del titolo per prima, poi la barra in alto (dove atterrano logo e contatore), poi le altre per distanza
  const topDoor = heroFlip.items.find((it) => it.el.classList.contains('cell--top')).door;
  const order = doors.slice().sort((a, b) => (a === topDoor ? 1 : dist(a)) - (b === topDoor ? 1 : dist(b)));
  if (!gl) shutSet(mainDoor, 0); // senza tela il titolo è DOM: la sua cella si accende in dissolvenza come prima
  gsap.set($$('.hero .liquid'), { opacity: 1 });
  gsap.set($$('.hero .liq, .hero .drop'), { scale: 0, transformOrigin: '50% 50%' });
  const tlm = gsap.timeline({
    onComplete: () => {
      gsap.set([mainBg, ...mainRest, ...letters, dock, ...dockLinks], { clearProps: 'opacity,transform,color,backgroundColor,visibility' });
      heroApply(hero.p); ready();
    },
  });
  intro.tl = tlm;
  if (intro.skip) tlm.timeScale(3.5);
  if (FILM) gsap.globalTimeline.pause(); // ?pellicola: l'accensione si ferma e la fotografa lo script, passo per passo
  // anticipo: la cornice si carica, l'insegna sfarfalla
  tlm.to(hero, { sq: 1, duration: 0.34, ease: 'power2.in', onUpdate: heroFrameWrite }, 0)
    .to(letters, { opacity: 0.25, duration: 0.05, repeat: 5, yoyo: true, stagger: { each: 0.02, from: 'random' } }, 0);
  // i pezzi del loader partono verso la UI prima che la saracinesca sparisca
  const pill = firstVisible(['.topbar .pill--count b']);
  fly(tlm, 0.26, $('.gate__count'), pill, {
    dur: 0.95,
    onFly: (cl, k) => {
      const n = Math.round(100 * (1 - k));
      const b = cl.querySelector('b'), sp = cl.querySelector('span');
      if (b) b.textContent = String(n).padStart(n > 9 ? 2 : 2, '0');
      if (sp) sp.style.opacity = String(1 - clamp(k * 3));
    },
  });
  fly(tlm, 0.26, $('.logo--gate'), firstVisible(['.topbar__brand .logo']), { dur: 0.8 });
  fly(tlm, 0.3, gateState, firstVisible(['.topbar__brand .micro']), { dur: 0.75 });
  fly(tlm, 0.34, $('.gate__forms'), firstVisible(['.cell--mini .mini p', '.main__sub']), { dur: 0.85 });
  // la barra arancio diventa il dock: stessa posizione, poi si stringe nella pillola e le voci si srotolano
  tlm.add(() => {
    const br = gateBar.getBoundingClientRect();
    gsap.set(dock, { visibility: 'visible', x: 0, y: 0, scaleX: 1, scaleY: 1 });
    const dr = dock.getBoundingClientRect();
    gsap.set(dock, {
      x: br.left + br.width / 2 - (dr.left + dr.width / 2), y: br.top + br.height / 2 - (dr.top + dr.height / 2),
      scaleX: br.width / dr.width, scaleY: br.height / dr.height, backgroundColor: '#ff5a1f',
    });
    gsap.set(dockLinks, { opacity: 0, y: 12 });
    // la saracinesca del loader sparisce: sotto ci sono le saracinesche chiuse delle celle, nere come lei
    $('#gate').style.visibility = 'hidden';
  }, 0.3)
    .to(dock, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.85, ease: 'expo.inOut' }, 0.32)
    .to(dock, { backgroundColor: '#0d0d0d', duration: 0.3, ease: 'none' }, 0.72)
    .to(dockLinks, { opacity: 1, y: 0, duration: 0.45, ease: 'back.out(2)', stagger: 0.045 }, 0.9)
    // colpo: le celle si accendono alzando la saracinesca, la luce si allarga, le forme saltano
    .to(hero, { sq: 0, duration: 0.95, ease: 'elastic.out(1.1, 0.38)', onUpdate: heroFrameWrite }, 0.36)
    .to('.hero__lamp', { scale: 13, duration: 0.9, ease: 'power3.inOut' }, 0.34)
    .add(() => {
      heroBlobs.forEach((b, i) => {
        gsap.to(hero.drop[i], { v: -(hero.H * 0.07 + i * 9), duration: 0.2, ease: 'power2.out', delay: i * 0.025, onComplete: () => gsap.to(hero.drop[i], { v: 0, duration: 0.7, ease: 'bounce.out' }) });
        spin(b, 15 * b.dir, rnd(-6, 6));
      });
    }, 0.4);
  if (gl) gsap.set([mainBg, ...mainRest], { opacity: 1 });
  order.forEach((d, i) => {
    const pr = { c: 1 };
    tlm.to(pr, { c: 0, duration: 0.62, ease: 'power3.inOut', onUpdate: () => shutSet(d, pr.c) }, 0.38 + i * 0.065);
  });
  // l'insegna passa da luce (chiaro sul nero) a inchiostro sul pesca mentre la sua saracinesca le scorre sopra
  tlm.to(letters, { color: '#0d0d0d', duration: 0.14, ease: 'none', stagger: 0.012 }, 0.8)
    .add(() => heroWord.classList.remove('is-neon'), 1.0);
  if (!gl) {
    tlm.to(mainBg, { opacity: 1, duration: 0.3, ease: 'power2.out' }, 0.62)
      .fromTo(mainRest, { y: 22 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out', stagger: 0.07 }, 1.05);
  }
  // assestamento: i liquidi escono dalla luce
  tlm.to($$('.hero .liq, .hero .drop'), { scale: 1, duration: 1.05, ease: 'back.out(1.6)', stagger: 0.06 }, 0.8);
}

/* ------------------------------------------------------------------ avvio */
let rz;
window.addEventListener('resize', () => {
  if (forge) forge.resize();
  glDirty = true;
  labels.forEach((L) => { L.dirty = true; });
  clearTimeout(rz);
  rz = setTimeout(() => {
    if (isMobile && Math.abs(window.innerWidth - VW) <= 2) return; // la barra degli indirizzi non deve rimisurare tutto
    measureAll(); ScrollTrigger.refresh();
  }, 180);
});

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frameWait = () => new Promise((r) => requestAnimationFrame(() => r()));
/** scarica un file contando i byte che arrivano (la cache HTTP lo rende poi istantaneo per import()) */
async function fetchProgress(url, onP, approx) {
  try {
    const res = await fetch(url);
    const total = +res.headers.get('content-length') || approx;
    if (!res.body || !res.body.getReader) { await res.arrayBuffer(); onP(1); return; }
    const rd = res.body.getReader();
    let got = 0;
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      got += value.length;
      onP((got / total) * 0.98);
    }
  } catch { /* rete assente: l'import dirà la sua */ }
  onP(1);
}

async function load() {
  const FACES = ['900 1em Unbounded', '700 1em Unbounded', '500 1em Unbounded', '400 1em "Instrument Sans"', '600 1em "Instrument Sans"', '700 1em "Instrument Sans"'];
  // la pagina (fogli di stile, GSAP, motore) è già arrivata: è il primo pezzo, contato dallo script nel loader
  part('pagina', 6)(1);
  window.__fucinaGo = true;
  const pFonts = part('font', 10);
  const pThree = wantGL ? part('three', 38) : null;
  const pMods = wantGL ? part('moduli', 5) : null;
  const pEnv = wantGL ? part('stanza', 7) : null;
  const pForms = part('forme', wantGL ? 40 : 60);
  let nf = 0;
  const fonts = document.fonts
    ? Promise.all(FACES.map((f) => document.fonts.load(f).catch(() => null).then(() => pFonts(++nf / FACES.length)))).then(() => document.fonts.ready)
    : Promise.resolve();
  fonts.then(() => { pFonts(1); intro.fonts = true; labels.forEach((L) => { L.dirty = true; }); });
  let ok = false;
  if (wantGL) {
    try {
      await fetchProgress('./_shared/vendor/three.module.min.js', pThree, 691648);
      const mod = await import('./forme.js');
      pMods(1);
      forge = mod.createForge(canvas, { mobile: isMobile });
      T = mod.THREE;
      _dq = new T.Quaternion(); _qz = new T.Quaternion(); _ax = new T.Vector3(); _n = new T.Vector3(); _t = new T.Vector3(); _s = new T.Vector3();
      _Z = new T.Vector3(0, 0, 1);
      ROLL_BASE = new T.Quaternion().setFromEuler(new T.Euler(0.4, 0.3, 0));
      html.classList.add('has-gl');
      forge.resize();
      measureAll();
      await frameWait();
      forge.env();
      pEnv(1);
      // l'insegna e il titolo del finale stanno nella tela, a metà profondità tra le forme
      makeLabel(heroWord, 2500, { live: () => live.get(scenes[0]) && hero.p < 0.004, always: () => intro.phase !== 'done' || letters.some((l) => gsap.isTweening(l)) });
      makeLabel($('.end__t'), 3500, { live: () => live.get(endScene) && end.co > 0.01, alpha: () => end.co });
      const order = [...new Set([...heroBlobs.map((b) => b.shape), ...KEYS])];
      let k = 0;
      for (const name of order) {
        await frameWait();
        forge.build(name);
        forge.compile(name);
        blobs.filter((b) => b.shape === name).forEach(attachGL);
        pForms(++k / order.length);
      }
      ok = true;
    } catch (err) {
      console.warn('3D non disponibile, si usano le immagini', err);
      forge = null;
      html.classList.remove('has-gl');
      blobs.forEach((b) => { if (b.gl) b.gl = null; });
    }
  }
  if (!ok) {
    // senza WebGL: i ritagli della prima versione, la pagina resta completa
    canvas.style.display = 'none';
    html.classList.add('no-webgl');
    blobs.forEach(attachImages);
    const urls = KEYS.flatMap((k) => [`media/${k}.webp`, `media/${k}-ombra.webp`]);
    let n = 0;
    await Promise.all(urls.map((u) => preload(u).then(() => pForms(++n / urls.length))));
  }
  measureAll();
  await fonts;
  measureAll();
  ScrollTrigger.refresh();
  if (intro.phase === 'done') ready();
}

assignZ();
measureAll();
setupScroll();
microSetup();
ScrollTrigger.refresh();
load();
// rete lenta o intoppi: entro 7,5 s la pagina è comunque aperta
setTimeout(() => { if (intro.phase === 'load') ignite(); }, 7500 * SLOW);
