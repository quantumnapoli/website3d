// BRINA — la bottiglia sdraiata resta al centro, la pagina le scorre dietro e davanti.
// La bottiglia è un modello 3D vero (js/bottiglia.js) su un canvas trasparente tra due livelli di testo.
// Senza WebGL (o con ?nowebgl) restano le quattro viste fotografiche scambiate come fotogrammi.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, depthLayers, tilt, autoReveal, progress, preload, customCursor,
  clamp, lerp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
if (reducedMotion) root.classList.add('rm');
ScrollTrigger.config({ ignoreMobileResize: true });
window.scrollTo(0, 0);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const pointer = createPointer({ smooth: 0.07 });
const lenis = smoothScroll();
if (lenis) lenis.stop();
const cursor = customCursor();

/* ---------- stato ---------- */
// giro, alz: progresso delle due sezioni fissate; fin: ritorno a terra nel finale.
// macro: 1 = camera incollata all'etichetta (apertura), 0 = bottiglia intera.
const S = { giro: 0, alz: 0, fin: 0, click: 0, drag: 0, vel: 0, hold: 0, macro: 1, punch: 0, shadowK: 0, introSpin: 0, introX: 0, iceK: 0 };
const GIRO_LEN = 3.4, ALZ_LEN = 3.4;     // lunghezza dei pin, in altezze di viewport
const SPIN_RATE = 130;                   // gradi per altezza di viewport scorsa
let vw = window.innerWidth, vh = window.innerHeight, bw = 0, gl = null;

const rig = { canvas: $('#gl'), bottle: $('#rigBottle'), body: $('#rigBody'), shadow: $('#rigShadow'), hit: $('#rigHit'), frames: $$('.fr') };
const paper = $('#paper');
const serv = $('#servila');

// interpolazione a tratti con ingresso e uscita morbidi: frames = [[p, valore], ...]
function kf(p, frames) {
  if (p <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    if (p <= frames[i][0]) return lerp(frames[i - 1][1], frames[i][1], ease(span(p, frames[i - 1][0], frames[i][0])));
  }
  return frames[frames.length - 1][1];
}
// regia della camera nella sezione "da vicino": etichetta, tappo, retro, di nuovo davanti
const K_ZOOM = [[0, 1], [0.14, 1.75], [0.3, 1.75], [0.44, 2.1], [0.56, 2.1], [0.7, 1.35], [0.84, 1.35], [1, 1]];
const K_TX = [[0, 0], [0.14, -0.155], [0.3, -0.155], [0.44, 0.36], [0.56, 0.36], [0.7, 0], [1, 0]];
const K_YAW = [[0, 0], [0.3, 0], [0.44, -0.62], [0.56, -0.62], [0.68, 0], [1, 0]];
const K_SPIN = [[0, 0], [0.14, -22], [0.3, 28], [0.56, 300], [0.7, 540], [0.84, 540], [1, 720]];

/* ---------- ghiaccio su tre piani ---------- */
const ICE = [
  { l: 'back', i: 2, x: 0.07, y0: 0.22, s: 4.2, v: 0.32, r: 20, g: [0.1, 0.16] },
  { l: 'back', i: 4, x: 0.84, y0: 0.78, s: 5, v: 0.4, r: -30, g: [0.9, 0.2] },
  { l: 'back', i: 1, x: 0.46, y0: 1.2, s: 3.6, v: 0.36, r: 60, g: [0.5, 0.1] },
  { l: 'back', i: 3, x: 0.68, y0: 0.05, s: 4.6, v: 0.3, r: -12, g: [0.66, 0.12] },
  { l: 'mid', i: 3, x: 0.16, y0: 0.7, s: 8.5, v: 0.78, r: -18, g: [0.15, 0.62] },
  { l: 'mid', i: 1, x: 0.74, y0: 0.14, s: 7.4, v: 0.86, r: 24, g: [0.78, 0.33] },
  { l: 'mid', i: 4, x: 0.52, y0: 1.28, s: 9, v: 0.72, r: 8, g: [0.36, 0.3] },
  { l: 'front', i: 2, x: 0.77, y0: 0.6, s: 13, v: 1.45, r: 14, g: [0.74, 0.6] },
  { l: 'front', i: 4, x: -0.03, y0: 1.5, s: 16, v: 1.7, r: -22, g: [0.03, 0.4] },
  { l: 'front', i: 3, x: 0.86, y0: 2.3, s: 15, v: 1.55, r: 30, g: [0.93, 0.56] },
];
const DEPTH = { back: -0.6, mid: 0.8, front: 2.2 };
const SPAN_Y = 2.6;
ICE.forEach((c) => {
  const img = new Image();
  img.src = `media/g${c.i}.webp`; img.alt = ''; img.decoding = 'async';
  img.style.width = (c.s * (isMobile ? 1.55 : 1)).toFixed(1) + 'vw';
  $(`[data-ice="${c.l}"]`).appendChild(img);
  c.el = img;
});

function renderIce(sy) {
  const sv = sy / vh;
  const burst = ease(span(S.alz, 0.5, 0.9)) * (1 - S.fin);
  const gk = S.fin;
  for (const c of ICE) {
    const w = c.el.offsetWidth || 60;
    let y = ((c.y0 - sv * c.v) % SPAN_Y + SPAN_Y) % SPAN_Y - 0.5;
    let x = c.x;
    x = lerp(x, c.g[0], gk); y = lerp(y, c.g[1], gk);          // nel finale si stringono intorno alla bottiglia
    const k = 1 + burst * 3.2;                                   // quando la bottiglia viene avanti schizzano fuori
    const px = (0.5 + (x - 0.5) * k) * vw - w / 2 + pointer.sx * DEPTH[c.l] * 18;
    const py = (0.5 + (y - 0.5) * k) * vh - w / 2 + pointer.sy * DEPTH[c.l] * 14;
    const sc = (1 + burst * 1.4) * S.iceK;
    const rot = c.r + sv * c.v * 28;
    c.el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
  }
}

/* ---------- bottiglia: una sola posa, due modi di disegnarla ---------- */
let face = 0;
function macroScale() {
  // scala alla quale l'etichetta copre tutto lo schermo (tiene conto della prospettiva)
  const Dpx = vh / (2 * Math.tan((24 * Math.PI) / 360));
  const rNeed = Dpx * Math.sin(Math.atan(0.56 * vh / Dpx));
  let s0 = rNeed / (0.124 * bw);
  const mag = (s) => Dpx / (Dpx - 0.124 * bw * s);
  while (0.18 * bw * s0 * mag(s0) < vw * 0.5 && s0 < 40 && 0.124 * bw * s0 < Dpx * 0.8) s0 *= 1.05;
  return { s0, mag: mag(s0) };
}

function renderRig(sy) {
  const eff = sy - S.giro * GIRO_LEN * vh - S.alz * ALZ_LEN * vh;
  const sv = eff / vh, g = S.giro;
  const rise = ease(span(S.alz, 0.05, 0.36));
  const up = rise * (1 - S.fin);                 // 1 = in piedi
  const fwd = ease(span(S.alz, 0.62, 1));        // viene avanti e va a destra
  const gw = gl ? ease(span(g, 0, 0.08)) * (1 - ease(span(g, 0.9, 1))) : 0;

  // rotazione sull'asse lungo: scroll + regia della sezione "da vicino"; in piedi mostra l'etichetta
  let base = reducedMotion ? 0 : sv * SPIN_RATE + (gl ? 0 : g * 450);
  const front = Math.round(base / 360) * 360;
  base = lerp(base, front + kf(g, K_SPIN), gw);
  const still = Math.max(up, S.fin);             // in piedi e nel finale l'etichetta guarda chi guarda
  base = lerp(base, Math.round(base / 360) * 360, still);
  // i giri dati a mano tornano al giro intero quando la regia ha bisogno dell'etichetta davanti (non mentre si trascina)
  const hand = S.click + S.drag;
  const angle = base + lerp(hand, Math.round(hand / 360) * 360, Math.max(gw, still) * (1 - S.hold)) + S.introSpin + (gl ? pointer.sy * 16 * (1 - up) : 0);

  // posizione e scala
  const s1 = (vh * (isMobile ? 0.6 : 0.72)) / bw;
  const s2 = (vh * (isMobile ? 0.72 : 1.16)) / bw;
  const x2 = vw * (isMobile ? 0.36 : 0.25);
  const m = macroScale();
  const sMacro = lerp(1, m.s0, S.macro);
  const sc = lerp(1, lerp(s1, s2, fwd), up) * sMacro * (1 - S.punch);
  const x = lerp(0, x2 * fwd, up) + S.introX * vw * 0.95 + 0.155 * bw * sc * Math.min(1, S.macro);
  const px = pointer.sx * 12, py = pointer.sy * 9;
  const lift = (1 + up * 2 + fwd * up * 1.6) * S.shadowK;
  const ox = (isMobile ? 7 : 12) * lift - pointer.sx * 16 * lift;
  const oy = (isMobile ? 10 : 18) * lift - pointer.sy * 12 * lift;

  const flat = `translate3d(${(x + px).toFixed(1)}px, ${py.toFixed(1)}px, 0) rotate(${(-90 * up + pointer.sx * 2.2).toFixed(2)}deg) scale(${sc.toFixed(4)})`;
  rig.hit.style.transform = flat;

  if (gl) {
    const drew = gl.render({
      x: x + px, y: py, len: bw * sc, up,
      yaw: Math.sin(sv * 1.05) * 0.24 * (1 - up) * (1 - gw) * (1 - S.macro) + kf(g, K_YAW) * gw + pointer.sx * 0.2,
      roll: pointer.sx * 0.035 * (1 - up),
      tumble: -pointer.sy * 0.16 * up + Math.sin(rise * Math.PI) * 0.55 * (1 - S.fin),
      spin: angle,
      capK: ease(span(S.alz, 0.4, 0.6)) * (1 - S.fin),
      bub: S.fin > 0 ? 0 : span(S.alz, 0.42, 0.78),
      shx: ox, shy: oy,
      zoom: lerp(1, kf(g, K_ZOOM), gw), tx: kf(g, K_TX) * gw * bw,
    });
    if (drew) root.dataset.frames = (+root.dataset.frames || 0) + 1;
    face = g < 0.3 ? 0 : g < 0.6 ? 1 : g < 0.84 ? 2 : 3;
  } else {
    // ripiego: quattro fotogrammi, dissolvenza e compressione vicino allo scambio
    const f = angle / 90, i0 = Math.floor(f), t = f - i0, W = 0.2;
    const a = ((i0 % 4) + 4) % 4, b = (a + 1) % 4;
    const k = clamp((t - (0.5 - W)) / (2 * W));
    for (let n = 0; n < 4; n++) {
      let o = 0;
      if (n === a) o = b > a ? 1 : 1 - k;
      if (n === b) o = b > a ? k : 1;
      if (k === 0 && n === b) o = 0;
      if (k === 1 && n === a) o = 0;
      rig.frames[n].style.opacity = o.toFixed(3);
    }
    const squash = 1 - 0.1 * Math.sin(Math.PI * k);
    face = k < 0.5 ? a : b;
    rig.bottle.style.transform = flat;
    rig.body.style.transform = `perspective(900px) rotateX(${(-pointer.sy * 9).toFixed(2)}deg) rotateY(${(pointer.sx * 7).toFixed(2)}deg) scaleY(${squash.toFixed(4)})`;
    rig.shadow.style.transform = `translate3d(${(x + ox).toFixed(1)}px, ${oy.toFixed(1)}px, 0) rotate(${(-90 * up).toFixed(2)}deg) scale(${sc.toFixed(4)}, ${(sc * squash).toFixed(4)})`;
  }

  // la carta dell'etichetta si allarga dietro la bottiglia; sparisce quando la sezione su carta copre lo schermo
  const r = serv.getBoundingClientRect();
  const covered = r.top <= 0;
  const pk = covered || reducedMotion ? 0 : ease(span(S.alz, 0.62, 0.97)) * (1 - S.fin);
  paper.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scale(${pk.toFixed(4)})`;
  root.classList.toggle('on-paper', (r.top < 40 && r.bottom > 40) || pk > 0.6);
}

// trascinamento con inerzia: sdraiata si fa rotolare in verticale (mouse) o in orizzontale (dito); tocco secco = un giro
{
  let down = null;
  const spin = () => gsap.to(S, { click: S.click + 360, duration: 1.4, ease: 'power3.inOut', overwrite: 'auto' });
  rig.hit.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, moved: 0, touch: e.pointerType !== 'mouse' };
    S.vel = 0; rig.hit.setPointerCapture(e.pointerId); root.classList.add('is-dragging');
  });
  rig.hit.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    const upright = S.alz > 0.4 && S.fin < 0.5;
    const d = upright || down.touch ? dx * 0.8 : dy * 0.9 + dx * 0.25;
    down.moved += Math.abs(dx) + Math.abs(dy);
    down.x = e.clientX; down.y = e.clientY;
    if (down.moved > 6) { S.drag += d; S.vel = lerp(S.vel, d, 0.5); S.hold = 1; }
  });
  const end = () => { if (down && down.moved <= 6) S.vel = 0; root.classList.remove('is-dragging'); setTimeout(() => { down = null; }, 0); };
  rig.hit.addEventListener('pointerup', end);
  rig.hit.addEventListener('pointercancel', end);
  rig.hit.addEventListener('click', () => { if (!down || down.moved <= 6) spin(); });
  $('#spinBtn').addEventListener('click', spin);
  gsap.ticker.add(() => {
    if (root.classList.contains('is-dragging')) return;
    if (Math.abs(S.vel) < 0.02) { S.hold *= 0.95; return; }
    S.drag += S.vel; S.vel *= 0.955;                // inerzia dopo il rilascio
  });
  if (cursor) {
    rig.hit.addEventListener('pointerenter', () => cursor.classList.add('is-drag'));
    rig.hit.addEventListener('pointerleave', () => cursor.classList.remove('is-drag'));
  }
}

/* ---------- parallasse delle sezioni: [data-sp] > 0 più veloce dello scroll (davanti), < 0 più lento ---------- */
const layers = $$('[data-sp]').map((el) => ({ el, sp: parseFloat(el.dataset.sp) * (isMobile ? 0.55 : 1), c: 0 }));
const rowB = { el: $('#rowBack'), w: 0 }, rowF = { el: $('#rowFront'), w: 0 };
const bolle = { el: $('#bolle'), top: 0, h: 1, items: [] };
const ld = { el: $('#ld'), art: $('#ldArt'), fill: $('#ldFill'), num: $('#ldNum') };

function measure() {
  vw = window.innerWidth; vh = window.innerHeight;
  bw = rig.hit.offsetWidth;
  const sy = window.scrollY;
  for (const L of layers) {
    L.el.style.transform = '';
    const r = L.el.getBoundingClientRect();
    L.c = r.top + sy + r.height / 2;
  }
  rowB.w = rowB.el.scrollWidth; rowF.w = rowF.el.scrollWidth;
  const br = bolle.el.getBoundingClientRect();
  bolle.top = br.top + sy; bolle.h = br.height;
  if (gl) gl.resize();
  if (ld.el) {
    // il sole e le righe dell'apertura hanno le stesse misure dell'etichetta 3D vista da vicinissimo
    const noGL = root.classList.contains('no-gl');
    const m = noGL ? { s0: 0.9 * vh / (0.2475 * bw), mag: 1 } : macroScale();
    const u = bw * m.s0 * m.mag;
    ld.el.style.setProperty('--sunw', (0.2 * u).toFixed(1) + 'px');
    ld.el.style.setProperty('--sunh', (0.2 * u * (noGL ? 1 : 0.9)).toFixed(1) + 'px');
    ld.el.style.setProperty('--gap', (0.018 * u).toFixed(1) + 'px');
    ld.el.style.setProperty('--lw', Math.max(2, 0.006 * u).toFixed(1) + 'px');
  }
}
function renderLayers(sy) {
  if (reducedMotion) return;
  const mid = sy + vh / 2;
  for (const L of layers) {
    const d = mid - L.c;
    if (Math.abs(d) > vh * 2.2) continue;
    L.el.style.transform = `translate3d(0, ${(-d * L.sp).toFixed(1)}px, 0)`;
  }
}

/* ---------- 2. bolle: uno sciame di cerchi pieni che sale più veloce dello scroll e scappa dal puntatore ---------- */
if (!reducedMotion) {
  const rnd = (i, n) => { const x = Math.sin(i * 91.7 + n * 47.3) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < (isMobile ? 16 : 26); i++) {
    const el = document.createElement('span');
    const frontB = i % 3 === 0;
    el.className = 'bub' + (frontB ? ' front' : '') + (i % 4 === 1 ? ' bub--line' : '');
    const size = (frontB ? 26 : 10) + rnd(i, 1) * (frontB ? 70 : 44);
    el.style.width = el.style.height = (size * (isMobile ? 0.6 : 1)).toFixed(0) + 'px';
    el.setAttribute('aria-hidden', 'true');
    const b = { el, x: 0.04 + rnd(i, 2) * 0.92, y0: 0.25 + rnd(i, 3) * 1.05, v: (frontB ? 1.1 : 0.45) + rnd(i, 4) * 0.7, ox: 0, oy: 0, ph: rnd(i, 5) * 6 };
    el.style.left = (b.x * 100).toFixed(1) + '%'; el.style.top = (b.y0 * 100).toFixed(1) + '%';
    bolle.el.appendChild(el); bolle.items.push(b);
  }
}
function renderBolle(sy, time) {
  if (!bolle.items.length) return;
  const p = (sy + vh - bolle.top) / (bolle.h + vh);
  if (p < -0.1 || p > 1.1) return;
  const mx = (pointer.x * 0.5 + 0.5) * vw, my = (pointer.y * 0.5 + 0.5) * vh;
  for (const b of bolle.items) {
    const ty = -(p * 1.5) * b.v * vh;
    const cx = b.x * vw, cy = bolle.top - sy + b.y0 * bolle.h + ty;
    let tx = Math.sin(time * 1.3 + b.ph) * 10, pyy = 0;
    const dx = cx - mx, dy = cy - my, d = Math.hypot(dx, dy);
    if (pointer.active && d < 190 && d > 1) { const f = (1 - d / 190) * 90; tx += (dx / d) * f; pyy = (dy / d) * f; }
    b.ox += (tx - b.ox) * 0.12; b.oy += (pyy - b.oy) * 0.12;
    b.el.style.transform = `translate3d(${b.ox.toFixed(1)}px, ${(ty + b.oy).toFixed(1)}px, 0)`;
  }
}

/* ---------- 4. da vicino ---------- */
const facts = $$('.fact'), ticks = $$('.giro__ticks i');
let faceOn = -1;
function renderGiro() {
  const p = S.giro;
  if (!reducedMotion) {
    rowB.el.style.transform = `translate3d(${lerp(vw * 0.3, -(rowB.w - vw * 0.7), p).toFixed(1)}px, 0, 0)`;
    rowF.el.style.transform = `translate3d(${lerp(-(rowF.w - vw * 0.6), vw * 0.25, p).toFixed(1)}px, 0, 0)`;
    // la riga davanti si fa da parte mentre la camera è sul tappo
    rowF.el.style.opacity = (span(p, 0, 0.05) * (1 - span(p, 0.95, 1))).toFixed(3);
  }
  if (face !== faceOn) {
    faceOn = face;
    facts.forEach((el) => el.classList.toggle('is-on', +el.dataset.face === faceOn));
    ticks.forEach((el, n) => el.classList.toggle('is-on', n === faceOn));
  }
}

/* ---------- 5. in piedi ---------- */
const alzA = $('#alzA'), alzB = $('#alzB'), alzF = $('#alzFront'), specs = $$('.specs li');
function renderAlz() {
  if (reducedMotion) return;
  const p = S.alz;
  const k = ease(span(p, 0.06, 0.4));
  alzA.style.transform = `translate3d(${(-k * vw * 0.5).toFixed(1)}px, 0, 0)`;
  alzB.style.transform = `translate3d(${(k * vw * 0.5).toFixed(1)}px, 0, 0)`;
  alzA.style.opacity = alzB.style.opacity = (1 - span(p, 0.2, 0.42)).toFixed(3);
  const so = span(p, 0.36, 0.46) * (1 - span(p, 0.58, 0.66));
  specs.forEach((el, n) => {
    const dir = n < 2 ? -1 : 1;
    el.style.opacity = so.toFixed(3);
    el.style.transform = `translate3d(${(dir * (1 - ease(span(p, 0.34, 0.48))) * 60).toFixed(1)}px, 0, 0)`;
  });
  const fi = ease(span(p, 0.3, 0.5));
  alzF.style.opacity = (span(p, 0.3, 0.4) * (1 - span(p, 0.58, 0.66))).toFixed(3);
  alzF.style.transform = `translate3d(0, ${((1 - fi) * vh * 0.4 - span(p, 0.5, 0.66) * vh * 0.08).toFixed(1)}px, 0)`;
}

/* ---------- trigger ---------- */
const crepeIn = $('#crepeIn'), crepeImg = $('#crepeImg');
if (!reducedMotion) {
  progress('#giro', (p) => { S.giro = p; }, { start: 'top top', end: `+=${GIRO_LEN * 100}%`, pin: true, anticipatePin: 1 });
  progress('#alzata', (p) => { S.alz = p; }, { start: 'top top', end: `+=${ALZ_LEN * 100}%`, pin: true, anticipatePin: 1 });
  progress('#finale', (p) => { S.fin = ease(p); }, { start: 'top bottom', end: 'top 20%' });
  // le crepe di brina si aprono da sinistra con lo scroll (maschera fatta di due traslazioni opposte)
  progress('#terra', (p) => {
    const k = 1 - ease(p);
    crepeIn.style.transform = `translate3d(${(-k * 100).toFixed(2)}%, 0, 0)`;
    crepeImg.style.transform = `translate3d(${(k * 100).toFixed(2)}%, 0, 0)`;
  }, { start: 'top 85%', end: 'top 5%' });

  // reveal delle righe dei titoli a due livelli (maschera per riga)
  $$('.t-out, .t-fill').forEach((block) => {
    gsap.from($$('.ln > i', block), {
      yPercent: 108, duration: 1, ease: 'power4.out', stagger: 0.09,
      scrollTrigger: { trigger: block, start: 'top 86%' },
    });
  });
  // l'hero non scorre via e basta: le lettere partono una dopo l'altra
  gsap.to('.hero__word .l', {
    y: (i) => -(vh * 0.18 + i * vh * 0.11), ease: 'none',
    scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  // le foto si scoprono dal basso con la cornice che si raddrizza
  $$('.shot__frame').forEach((el) => {
    gsap.from(el, { yPercent: 18, rotation: el.closest('.shot--a') ? -7 : 7, scale: 0.86, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
  });
  gsap.from('[data-fin]', { y: 30, autoAlpha: 0, duration: 0.8, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '#finale', start: 'top 35%' } });
  gsap.from('.fin__word .l', { yPercent: 108, duration: 1, ease: 'power4.out', stagger: 0.07, scrollTrigger: { trigger: '#finale', start: 'top 45%' } });
  gsap.from('.way', { xPercent: -8, autoAlpha: 0, duration: 0.8, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '.ways', start: 'top 80%' } });
}
autoReveal();
depthLayers($('#hero'), pointer, { strength: 16 });
$$('[data-tilt]').forEach((el) => tilt(el, { max: 9 }));

// i titoli si piegano con la velocità dello scroll
const leanEls = $$('.ln > i');
const leanSet = leanEls.map((el) => gsap.quickSetter(el, 'skewX', 'deg'));
let lastSy = 0, lean = 0;
function renderLean(sy) {
  if (reducedMotion) return;
  const v = clamp((sy - lastSy) * 0.35, -13, 13); lastSy = sy;
  const next = lean + (-v - lean) * 0.12;
  if (Math.abs(next - lean) < 0.01 && Math.abs(next) < 0.01) return;
  lean = next;
  for (const set of leanSet) set(lean);
}

// pulsanti magnetici con peso al clic
if (finePointer && !reducedMotion) {
  $$('.pill').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.35); yTo((e.clientY - r.top - r.height / 2) * 0.45);
    });
    el.addEventListener('pointerleave', () => { gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' }); });
  });
}
$$('.pill').forEach((el) => {
  el.addEventListener('pointerdown', () => gsap.to(el, { scale: 0.92, duration: 0.12, overwrite: 'auto' }));
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => el.addEventListener(n, () => gsap.to(el, { scale: 1, duration: 0.5, ease: 'back.out(3)' })));
});

// le righe "come si beve": su touch si alzano al tocco
$$('.way').forEach((el) => el.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  $$('.way').forEach((o) => o.classList.toggle('is-on', o === el && !el.classList.contains('is-on')));
}));

// ancore: le sezioni fissate si raggiungono dall'inizio del loro pin; quella su carta da quando copre lo schermo
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  const target = a && a.getAttribute('href').length > 1 && $(a.getAttribute('href'));
  if (!target) return;
  e.preventDefault(); e.stopPropagation();
  const box = target.closest('.pin-spacer') || target;
  let y = box.getBoundingClientRect().top + window.scrollY;
  if (target === serv && !reducedMotion) y += vh;
  if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo(0, y);
}, true);

ScrollTrigger.addEventListener('refresh', measure);
window.addEventListener('resize', measure);
measure();

gsap.ticker.add((time) => {
  const sy = window.scrollY;
  renderRig(sy);
  renderIce(sy);
  renderLayers(sy);
  renderBolle(sy, time);
  renderGiro();
  renderAlz();
  renderLean(sy);
});

/* ---------- apertura: contatore vero, poi l'etichetta diventa la bottiglia ---------- */
const load = { done: 0, total: 0, shown: 0, t0: performance.now(), go: false, skipped: false };
const track = (p) => { load.total++; return Promise.resolve(p).catch(() => null).finally(() => { load.done++; }); };

async function setup3D() {
  if (new URLSearchParams(location.search).has('nowebgl')) throw new Error('nowebgl');
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('no webgl');
  const mod = await import('./js/bottiglia.js');
  const b = mod.createBottle(rig.canvas, { mobile: isMobile });
  root.classList.add('gl');
  return b;
}

const jobs = [
  track(document.fonts ? document.fonts.ready : null),
  track(document.fonts ? document.fonts.load('900 100px "Big Shoulders Display"') : null),
  ...[1, 2, 3, 4].map((n) => track(preload(`media/g${n}.webp`))),
  track(preload('media/crepe.svg')),
  track(setup3D().then((b) => { gl = b; }, () => {
    // ripiego senza WebGL: le quattro viste fotografiche
    root.classList.add('no-gl'); document.body.setAttribute('data-no-webgl', ''); rig.canvas.remove();
    return Promise.all([0, 1, 2, 3].map((n) => preload(`media/b${n}.webp`)).concat(preload('media/ombra.webp')));
  })),
];

if (!reducedMotion) {
  gsap.set('.hero__word .l', { yPercent: 108 });
  gsap.set('[data-in]', { autoAlpha: 0, y: 24 });
  gsap.set('.stamp', { scale: 0 });
} else { S.macro = 0; S.shadowK = 1; S.iceK = 1; }

const MIN = reducedMotion ? 400 : 1600, MAX = 6000;
function loaderTick() {
  if (load.go) return;
  const el = performance.now() - load.t0;
  const real = load.total ? load.done / load.total : 0;
  const cap = Math.min(1, el / MIN);
  let target = Math.min(real, cap);
  if (el > MAX || load.skipped) target = 1;
  load.shown += (target - load.shown) * (load.skipped ? 0.4 : 0.14);
  if (target === 1 && load.shown > 0.992) load.shown = 1;
  const n = Math.round(load.shown * 100);
  ld.num.textContent = String(n).padStart(3, '0');
  ld.fill.style.transform = `translate3d(0, ${((1 - load.shown) * 100).toFixed(2)}%, 0)`;
  if (el > 2600) ld.el.classList.add('can-skip');
  if (load.shown === 1) { load.go = true; gsap.ticker.remove(loaderTick); enter(); }
}
gsap.ticker.add(loaderTick);
const skip = () => { load.skipped = true; if (introTl) introTl.timeScale(4); };
$('#ldSkip').addEventListener('click', skip);
window.addEventListener('keydown', (e) => { if (!root.classList.contains('is-ready') && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) skip(); });
ld.el.addEventListener('pointerdown', skip);

let introTl = null;
function ready() {
  root.classList.add('is-ready');
  if (ld.el) { ld.el.remove(); ld.el = null; }
  if (lenis) lenis.start();
  ScrollTrigger.refresh();
}
function enter() {
  measure();
  ScrollTrigger.refresh();
  if (reducedMotion) { gsap.to(ld.el, { autoAlpha: 0, duration: 0.3, onComplete: ready }); return; }
  const tl = introTl = gsap.timeline({ onComplete: ready });
  if (load.skipped) tl.timeScale(4);
  // anticipo: la camera spinge ancora un filo dentro l'etichetta, i testi dell'apertura escono
  tl.to('.ld__count, .ld__brand, .ld__skip', { yPercent: 120, autoAlpha: 0, duration: 0.35, ease: 'power2.in', stagger: 0.04 }, 0);
  if (gl) {
    tl.to(ld.art, { scale: 1.06, duration: 0.45, ease: 'power2.out' }, 0)
      .to(S, { macro: 1.05, duration: 0.45, ease: 'power2.out' }, 0)
      // stacco in asse: il disegno del loader lascia il posto alla stessa etichetta sul modello 3D
      .to(ld.el, { autoAlpha: 0, duration: 0.28, ease: 'none' }, 0.42)
      // colpo: la camera arretra di scatto, la bottiglia fa due giri e atterra
      .to(S, { macro: 0, duration: 1.35, ease: 'expo.inOut' }, 0.5)
      .fromTo(S, { introSpin: -720 }, { introSpin: 0, duration: 1.9, ease: 'power3.out', immediateRender: false }, 0.6)
      .to('.hero__word .l', { yPercent: 0, duration: 0.95, ease: 'power4.out', stagger: 0.06 }, 1.15)
      .fromTo(S, { punch: 0.09 }, { punch: 0, duration: 1.1, ease: 'elastic.out(1, 0.38)', immediateRender: false }, 1.8)
      .to(S, { shadowK: 1, duration: 0.6, ease: 'power3.out' }, 1.8)
      .to(S, { iceK: 1, duration: 0.9, ease: 'back.out(1.8)' }, 1.75);
  } else {
    // senza WebGL: il foglio dell'apertura si stringe fino a diventare l'etichetta della bottiglia fotografata
    S.macro = 0; S.introX = 0;
    const lw = bw * 0.34, lh = bw * 0.2475;
    tl.to(ld.el, { x: -bw * 0.075, scaleX: lw / vw, scaleY: lh / vh, duration: 1.1, ease: 'expo.inOut' }, 0.35)
      .to(ld.el, { autoAlpha: 0, duration: 0.25 }, 1.3)
      .fromTo(S, { click: -360 }, { click: 0, duration: 1.6, ease: 'power3.out', immediateRender: false }, 1.3)
      .to('.hero__word .l', { yPercent: 0, duration: 0.95, ease: 'power4.out', stagger: 0.06 }, 1.0)
      .to(S, { shadowK: 1, duration: 0.6, ease: 'power3.out' }, 1.4)
      .to(S, { iceK: 1, duration: 0.9, ease: 'back.out(1.8)' }, 1.4);
  }
  // assestamento: timbro, testo, invito
  tl.to('.stamp', { scale: 1, duration: 0.7, ease: 'back.out(2.2)' }, 2.2)
    .to('[data-in]', { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.09 }, 2.3);
}
// rete di sicurezza: in ogni caso la pagina è pronta entro 8 secondi
setTimeout(() => { if (!root.classList.contains('is-ready')) { if (introTl) introTl.progress(1); else { load.skipped = true; } } }, 8000);
