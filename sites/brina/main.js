// BRINA — la bottiglia sdraiata resta al centro, la pagina le scorre dietro e davanti.
// La bottiglia è un modello 3D realistico (js/bottiglia.js) su una tela trasparente tra due livelli di testo:
// vetro con transmission, tè ambrato con livello e bollicine, tappo in metallo, etichetta di carta, condensa, brina.
// Senza WebGL (o con ?nowebgl) restano le quattro viste fotografiche scambiate come fotogrammi.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, depthLayers, tilt, autoReveal, progress, preload, customCursor,
  clamp, lerp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';
import { drawProjected, labelCanvas, LABEL as LBL } from './js/etichetta.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
root.classList.add('is-loading');
if (reducedMotion) root.classList.add('rm');
ScrollTrigger.config({ ignoreMobileResize: true });
window.scrollTo(0, 0);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const pointer = createPointer({ smooth: 0.07 });
const lenis = smoothScroll();
if (lenis) lenis.stop();
const cursor = customCursor();

/* ---------- stato ---------- */
// giro, alz: progresso delle due sezioni fissate; fin: ritorno a terra nel finale; serv: sezione "come si beve".
// macro: 1 = inquadratura dell'apertura (solo l'etichetta, grande), 0 = bottiglia intera nell'hero.
const S = {
  giro: 0, alz: 0, fin: 0, finP: 0, serv: 0, terra: 0, bolle: 0, click: 0, drag: 0, vel: 0, hold: 0,
  macro: 1, reveal: 0, sun: 0, punch: 0, shadowK: 0, introSpin: 0, iceK: 0, paper: 0, wayOver: -1, wp: [0, 0, 0],
};
const GIRO_LEN = 3.4, ALZ_LEN = 3.4;     // lunghezza dei pin, in altezze di viewport
const SPIN_RATE = 130;                   // gradi per altezza di viewport scorsa
let vw = window.innerWidth, vh = window.innerHeight, bw = 0, gl = null, glShown = false;

const rig = { canvas: $('#gl'), bottle: $('#rigBottle'), body: $('#rigBody'), shadow: $('#rigShadow'), hit: $('#rigHit'), frames: $$('.fr') };
const paper = $('#paper');
const serv = $('#servila');
const ldLabel = $('#ldLabel');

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

/* ---------- ghiaccio: cubi 3D su tre profondità (con WebGL), foto su tre piani (senza) ---------- */
const ICE = [
  { l: 'back', i: 2, x: 0.07, y0: 0.22, s: 4.2, v: 0.32, r: 20, g: [0.1, 0.16] },
  { l: 'back', i: 4, x: 0.84, y0: 0.78, s: 5, v: 0.4, r: -30, g: [0.9, 0.2] },
  { l: 'back', i: 1, x: 0.46, y0: 1.2, s: 3.6, v: 0.36, r: 60, g: [0.5, 0.1] },
  { l: 'mid', i: 3, x: 0.16, y0: 0.7, s: 7.5, v: 0.78, r: -18, g: [0.15, 0.62] },
  { l: 'mid', i: 1, x: 0.74, y0: 0.14, s: 6.6, v: 0.86, r: 24, g: [0.78, 0.33] },
  { l: 'mid', i: 4, x: 0.52, y0: 1.28, s: 8, v: 0.72, r: 8, g: [0.36, 0.3] },
  { l: 'front', i: 2, x: 0.8, y0: 0.6, s: 10, v: 1.45, r: 14, g: [0.74, 0.62] },
  { l: 'front', i: 4, x: -0.02, y0: 1.5, s: 12, v: 1.7, r: -22, g: [0.05, 0.42] },
];
if (isMobile) ICE.splice(5, 1), ICE.splice(2, 1);
const DEPTH = { back: -0.6, mid: 0.8, front: 2.2 };
const ZL = { back: -3, mid: 0.3, front: 2.2 };
const SPAN_Y = 2.6;
ICE.forEach((c, n) => Object.assign(c, { ox: 0, oy: 0, vx: 0, vy: 0, sp: 0, ph: n * 1.7 }));
let iceSig = 0;
const ICE_OUT = [];

function iceFrame(sy) {
  const sv = sy / vh;
  const burst = ease(span(S.alz, 0.5, 0.9)) * (1 - S.fin);
  const gk = S.fin;
  const mx = pointer.x * 0.5 * vw, my = pointer.y * 0.5 * vh;
  const drop = S.wp[1] * (serv.getBoundingClientRect().top < vh * 0.2 ? 1 : 0) * (1 - S.fin);
  iceSig = 0; ICE_OUT.length = 0;
  ICE.forEach((c, n) => {
    let y = ((c.y0 - sv * c.v) % SPAN_Y + SPAN_Y) % SPAN_Y - 0.5;
    let x = lerp(c.x, c.g[0], gk); y = lerp(y, c.g[1], gk);          // nel finale si stringono intorno alla bottiglia
    const k = 1 + burst * 3.2;                                         // quando la bottiglia viene avanti schizzano fuori
    let px = (x - 0.5) * k * vw + pointer.sx * DEPTH[c.l] * 18;
    let py = (y - 0.5) * k * vh + pointer.sy * DEPTH[c.l] * 14;
    let size = c.s * (isMobile ? 1.55 : 1) * vw / 100 * (1 + burst * 1.4) * S.iceK;
    // il puntatore li spinge via e li fa girare (sul touch segue il dito mentre tocca)
    const dx = px + c.ox - mx, dy = py + c.oy - my, d = Math.hypot(dx, dy), reach = size * 1.1 + 50;
    if (pointer.active && d < reach && d > 1) { const f = (1 - d / reach) * 2.6; c.vx += (dx / d) * f; c.vy += (dy / d) * f; c.sp += f * 0.012; }
    c.vx += -c.ox * 0.02; c.vy += -c.oy * 0.02; c.vx *= 0.88; c.vy *= 0.88; c.sp *= 0.94;
    c.ox += c.vx; c.oy += c.vy; c.ph += c.sp;
    px += c.ox; py += c.oy;
    // "con ghiaccio grosso": il cubo più vicino cade accanto alla bottiglia in piedi
    if (n === ICE.length - 2 && drop > 0.001) {
      const tx = vw * (isMobile ? 0.36 : 0.25) - vh * (isMobile ? 0.2 : 0.3), ty = vh * 0.3;
      const fall = ease(drop);
      px = lerp(px, tx, fall); py = lerp(py, lerp(-vh * 0.7, ty, Math.min(1, fall * 1.15)) - Math.sin(Math.min(1, drop * 1.2) * Math.PI) * 0, fall);
      size = lerp(size, vh * (isMobile ? 0.13 : 0.2), fall);
    }
    const rot = (c.r * Math.PI) / 180 + sv * c.v * 0.9 + c.ph;
    const o = { x: px, y: py, z: ZL[c.l], size, rx: rot * 0.7 + n, ry: rot, rz: rot * 0.4 };
    ICE_OUT.push(o);
    iceSig += px * 0.001 + py * 0.0013 + size * 0.01 + rot;
  });
}
// ripiego senza WebGL: le foto dei cubetti su tre piani DOM
function iceDom() {
  ICE.forEach((c, n) => {
    if (!c.el) {
      const img = new Image(); img.src = `media/g${c.i}.webp`; img.alt = ''; img.decoding = 'async';
      img.style.width = (c.s * (isMobile ? 1.55 : 1)).toFixed(1) + 'vw';
      $(`[data-ice="${c.l}"]`).appendChild(img); c.el = img;
    }
    const o = ICE_OUT[n]; if (!o) return;
    const w = c.el.offsetWidth || 60;
    c.el.style.transform = `translate3d(${(o.x + vw / 2 - w / 2).toFixed(1)}px, ${(o.y + vh / 2 - w / 2).toFixed(1)}px, 0) rotate(${(o.ry * 30).toFixed(1)}deg) scale(${(o.size / Math.max(1, w)).toFixed(3)})`;
  });
}

/* ---------- bottiglia: una sola posa, due modi di disegnarla ---------- */
let face = 0;
// inquadratura dell'apertura: l'etichetta occupa gran parte dello schermo (stessa misura nel disegno e nel 3D)
const introLen = () => Math.min(vw * 0.86, (vh * 0.58) / 0.655) / LBL.h;

function renderRig(sy, t) {
  const eff = sy - S.giro * GIRO_LEN * vh - S.alz * ALZ_LEN * vh;
  const sv = eff / vh, g = S.giro;
  const rise = ease(span(S.alz, 0.05, 0.36));
  const up = rise * (1 - S.fin);
  const fwd = ease(span(S.alz, 0.62, 1));
  const gw = gl ? ease(span(g, 0, 0.08)) * (1 - ease(span(g, 0.9, 1))) : 0;
  const free = 1 - S.macro;                      // durante l'apertura il puntatore non sposta niente

  let base = reducedMotion ? 0 : sv * SPIN_RATE + (gl ? 0 : g * 450);
  const front = Math.round(base / 360) * 360;
  base = lerp(base, front + kf(g, K_SPIN), gw);
  const still = Math.max(up, S.fin);
  base = lerp(base, Math.round(base / 360) * 360, still);
  const hand = S.click + S.drag;
  const angle = base + lerp(hand, Math.round(hand / 360) * 360, Math.max(gw, still) * (1 - S.hold)) + S.introSpin + (gl ? pointer.sy * 16 * (1 - up) * free : 0);

  // "come si beve": versa (si inclina), ghiaccio accanto, a canna (viene verso chi guarda)
  const inServ = up * (1 - S.fin);
  const pour = S.wp[0] * inServ, drink = S.wp[2] * inServ;

  const s1 = (vh * (isMobile ? 0.6 : 0.72)) / bw;
  const s2 = (vh * (isMobile ? 0.72 : 1.16)) / bw;
  const x2 = vw * (isMobile ? 0.36 : 0.25);
  const sc = lerp(1, lerp(s1, s2, fwd), up) * (1 - S.punch);
  const len = lerp(bw * sc, introLen(), S.macro);
  const x = lerp(0, x2 * fwd, up) - pour * vw * 0.04 + 0.155 * len * S.macro;
  const px = pointer.sx * 12 * free, py = pointer.sy * 9 * free;
  const lift = (1 + up * 2 + fwd * up * 1.6) * S.shadowK;
  const ox = (isMobile ? 7 : 12) * lift - pointer.sx * 16 * lift * free;
  const oy = (isMobile ? 10 : 18) * lift - pointer.sy * 12 * lift * free;

  const flat = `translate3d(${(x + px).toFixed(1)}px, ${py.toFixed(1)}px, 0) rotate(${(-90 * up + pointer.sx * 2.2 * free).toFixed(2)}deg) scale(${(len / bw).toFixed(4)})`;
  rig.hit.style.transform = flat;

  if (gl) {
    const capK = ease(span(S.alz, 0.4, 0.6)) * (1 - S.fin);
    const opened = span(S.alz, 0.42, 0.62);
    const fill = 0.975 - 0.035 * opened - 0.3 * ease(span(S.serv, 0.72, 0.95)) * (S.alz > 0.9 ? 1 : 0);
    const paperK = S.paper;
    const drew = gl.render({
      t, x: x + px, y: py, len, up,
      yaw: (Math.sin(sv * 1.05) * 0.24 * (1 - up) * (1 - gw) + pointer.sx * 0.2) * free + kf(g, K_YAW) * gw,
      roll: pointer.sx * 0.035 * (1 - up) * free + pour * 0.62,
      tumble: (-pointer.sy * 0.16 * up) * free + Math.sin(rise * Math.PI) * 0.55 * (1 - S.fin) - drink * 0.5,
      spin: angle,
      capK, spray: S.fin > 0 ? 0 : span(S.alz, 0.42, 0.8),
      shx: ox, shy: oy,
      zoom: lerp(1, kf(g, K_ZOOM), gw), tx: kf(g, K_TX) * gw * bw,
      fill,
      cold: lerp(0.45, 1, span(S.terra, 0.1, 0.9)) * (1 - S.fin * 0.2) + 0.1 * paperK,
      frost: span(S.fin, 0.45, 1),
      fizz: Math.max(0.25, S.bolle, opened * (1 - S.fin), S.macro * 0.3),
      reveal: S.reveal, paper: paperK,
      envRot: pointer.sx * 0.55 * free + sv * 0.12,
      ice: ICE_OUT, iceSig,
    });
    if (drew) {
      root.dataset.frames = (+root.dataset.frames || 0) + 1;
      if (!glShown) { glShown = true; ldLabel.style.visibility = 'hidden'; }
    }
    face = g < 0.3 ? 0 : g < 0.6 ? 1 : g < 0.84 ? 2 : 3;
    return drew;
  }
  // ripiego: quattro fotogrammi, dissolvenza e compressione vicino allo scambio
  const f = angle / 90, i0 = Math.floor(f), tt = f - i0, W = 0.2;
  const a = ((i0 % 4) + 4) % 4, b = (a + 1) % 4;
  const k = clamp((tt - (0.5 - W)) / (2 * W));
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
  rig.shadow.style.transform = `translate3d(${(x + ox).toFixed(1)}px, ${oy.toFixed(1)}px, 0) rotate(${(-90 * up).toFixed(2)}deg) scale(${(len / bw).toFixed(4)}, ${((len / bw) * squash).toFixed(4)})`;
  return false;
}

function renderPaper() {
  // la carta dell'etichetta si allarga dietro la bottiglia; sparisce quando la sezione su carta copre lo schermo
  const r = serv.getBoundingClientRect();
  const covered = r.top <= 0;
  const up = ease(span(S.alz, 0.05, 0.36)) * (1 - S.fin);
  const fwd = ease(span(S.alz, 0.62, 1));
  const x = vw * (isMobile ? 0.36 : 0.25) * fwd * up;
  const pk = covered || reducedMotion ? 0 : ease(span(S.alz, 0.62, 0.97)) * (1 - S.fin);
  paper.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scale(${pk.toFixed(4)})`;
  const onPaper = (r.top < 40 && r.bottom > 40) || pk > 0.6;
  root.classList.toggle('on-paper', onPaper);
  const target = r.top < vh * 0.5 && r.bottom > vh * 0.5 ? 1 : pk;
  S.paper += (target - S.paper) * 0.12;
  if (Math.abs(target - S.paper) < 0.002) S.paper = target;
}

// trascinamento con inerzia: sdraiata si fa rotolare in verticale (mouse) o in orizzontale (dito); tocco secco = un giro
// nel finale, sul vetro brinato, il dito pulisce la brina invece di girare
{
  let down = null;
  const spin = () => { gsap.to(S, { click: S.click + 360, duration: 1.4, ease: 'power3.inOut', overwrite: 'auto' }); if (gl) gl.slosh(2.5); };
  const frosty = () => S.fin > 0.75;
  rig.hit.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, moved: 0, touch: e.pointerType !== 'mouse' };
    S.vel = 0; rig.hit.setPointerCapture(e.pointerId); root.classList.add('is-dragging');
  });
  rig.hit.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    down.moved += Math.abs(dx) + Math.abs(dy);
    down.x = e.clientX; down.y = e.clientY;
    if (down.touch && frosty() && gl) { gl.wipe(e.clientX, e.clientY, 0.06); return; }
    const upright = S.alz > 0.4 && S.fin < 0.5;
    const d = upright || down.touch ? dx * 0.8 : dy * 0.9 + dx * 0.25;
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
    S.drag += S.vel; S.vel *= 0.955;
  });
  // col mouse la brina si pulisce passandoci sopra
  window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && gl && frosty() && !down) gl.wipe(e.clientX, e.clientY); }, { passive: true });
  if (cursor) {
    rig.hit.addEventListener('pointerenter', () => cursor.classList.add('is-drag'));
    rig.hit.addEventListener('pointerleave', () => cursor.classList.remove('is-drag'));
  }
}

/* ---------- parallasse delle sezioni ---------- */
const layers = $$('[data-sp]').map((el) => ({ el, sp: parseFloat(el.dataset.sp) * (isMobile ? 0.55 : 1), c: 0 }));
const rowB = { el: $('#rowBack'), w: 0 }, rowF = { el: $('#rowFront'), w: 0 };
const bolle = { el: $('#bolle'), top: 0, h: 1, items: [] };
let labelArt = null, labelArtK = -1;

function drawPlaceholder() {
  // il disegno dell'etichetta proiettato come la vede la camera 3D: quando arriva il modello si scambiano senza dissolvenza
  if (!ldLabel || glShown || !document.fonts || !fontsOk) return;
  const k = Math.round(S.sun * 20) / 20;
  if (k !== labelArtK || !labelArt) { labelArt = labelCanvas({ sunK: k }); labelArtK = k; }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (ldLabel.width !== Math.round(vw * dpr)) { ldLabel.width = Math.round(vw * dpr); ldLabel.height = Math.round(vh * dpr); }
  const ctx = ldLabel.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ldLabel.width, ldLabel.height);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const D = 10, Hv = 2 * D * Math.tan((24 * Math.PI) / 360);
  drawProjected(ctx, labelArt, { vw, vh, len: introLen(), cx: vw / 2, cy: vh / 2, D, Hv });
}
let fontsOk = false;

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
  labelArtK = -1; drawPlaceholder();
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

/* ---------- 2. bolle: sciame di cerchi pieni che sale più veloce dello scroll e scappa dal puntatore ---------- */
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
let popped = false;
function renderAlz() {
  if (reducedMotion) return;
  const p = S.alz;
  if (gl && (p > 0.43) !== popped) { popped = p > 0.43; if (popped) gl.slosh(4); }   // stappata: il tè sobbalza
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

/* ---------- 6. come si beve: tre gesti guidati dallo scroll, o dal puntatore sulle righe ---------- */
const ways = $$('.way');
let wayOn = -1;
function renderServ() {
  const p = S.serv;
  const byScroll = [
    ease(span(p, 0.04, 0.16)) * (1 - ease(span(p, 0.3, 0.4))),
    ease(span(p, 0.36, 0.48)) * (1 - ease(span(p, 0.64, 0.72))),
    ease(span(p, 0.68, 0.8)),
  ];
  const tgt = S.wayOver >= 0 ? [0, 1, 2].map((i) => (i === S.wayOver ? 1 : 0)) : byScroll;
  let best = -1, bv = 0.5;
  for (let i = 0; i < 3; i++) {
    S.wp[i] += (tgt[i] - S.wp[i]) * 0.08;
    if (Math.abs(tgt[i] - S.wp[i]) < 0.001) S.wp[i] = tgt[i];
    if (tgt[i] > bv) { bv = tgt[i]; best = i; }
  }
  if (best !== wayOn && S.wayOver < 0) {
    wayOn = best;
    ways.forEach((el, i) => el.classList.toggle('is-scroll', i === best));
    if (gl && best >= 0) gl.slosh(1.5);
  }
}
ways.forEach((el, i) => {
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { S.wayOver = i; if (gl) gl.slosh(1.2); } });
  el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') S.wayOver = -1; });
  el.addEventListener('focus', () => { S.wayOver = i; });
  el.addEventListener('blur', () => { S.wayOver = -1; });
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    const on = !el.classList.contains('is-on');
    ways.forEach((o) => o.classList.toggle('is-on', o === el && on));
    S.wayOver = on ? i : -1;
    if (gl) gl.slosh(1.5);
  });
});

/* ---------- trigger ---------- */
const crepeIn = $('#crepeIn'), crepeImg = $('#crepeImg');
if (!reducedMotion) {
  progress('#giro', (p) => { S.giro = p; }, { start: 'top top', end: `+=${GIRO_LEN * 100}%`, pin: true, anticipatePin: 1 });
  progress('#alzata', (p) => { S.alz = p; }, { start: 'top top', end: `+=${ALZ_LEN * 100}%`, pin: true, anticipatePin: 1 });
  progress('#finale', (p) => { S.fin = ease(p); }, { start: 'top bottom', end: 'top 20%' });
  progress('#servila', (p) => { S.serv = p; }, { start: 'top top', end: 'bottom bottom' });
  progress('#bolle', (p) => { S.bolle = Math.sin(Math.PI * p); }, { start: 'top bottom', end: 'bottom top' });
  progress('#terra', (p) => {
    S.terra = p;
    const k = 1 - ease(span(p, 0, 0.45));
    crepeIn.style.transform = `translate3d(${(-k * 100).toFixed(2)}%, 0, 0)`;
    crepeImg.style.transform = `translate3d(${(k * 100).toFixed(2)}%, 0, 0)`;
  }, { start: 'top 85%', end: 'bottom top' });

  $$('.t-out, .t-fill').forEach((block) => {
    gsap.from($$('.ln > i', block), {
      yPercent: 108, duration: 1, ease: 'power4.out', stagger: 0.09,
      scrollTrigger: { trigger: block, start: 'top 86%' },
    });
  });
  gsap.to('.hero__word .l', {
    y: (i) => -(vh * 0.18 + i * vh * 0.11), ease: 'none',
    scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true },
  });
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

const leanSet = $$('.ln > i').map((el) => gsap.quickSetter(el, 'skewX', 'deg'));
let lastSy = 0, lean = 0;
function renderLean(sy) {
  if (reducedMotion) return;
  const v = clamp((sy - lastSy) * 0.35, -13, 13); lastSy = sy;
  const next = lean + (-v - lean) * 0.12;
  if (Math.abs(next - lean) < 0.01 && Math.abs(next) < 0.01) return;
  lean = next;
  for (const set of leanSet) set(lean);
}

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

// ancore: le sezioni fissate si raggiungono dall'inizio del loro pin; quella su carta da quando copre lo schermo
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (a && root.classList.contains('is-loading')) { e.preventDefault(); e.stopPropagation(); skip(); return; }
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

// un solo ciclo per tutto; la tela si ridisegna solo se la posa cambia (o per le bollicine, a 30 al secondo)
let lastDraw = 0, frameN = 0;
const HQ = new URLSearchParams(location.search).has('hq');   // verifica: qualità piena anche su GPU lente
const fps = { t0: 0, n: 0 };
gsap.ticker.add((time) => {
  const sy = window.scrollY;
  frameN++;
  renderPaper();
  renderServ();
  if (!reducedMotion || gl) iceFrame(sy);
  const drew = renderRig(sy, time);
  if (drew && gl) {
    const now = performance.now();
    if (lastDraw && !HQ) gl.adapt(now - lastDraw);
    lastDraw = now;
    if (!fps.t0) fps.t0 = now;
    fps.n++;
    if (now - fps.t0 > 2000) { root.dataset.fps = (fps.n * 1000 / (now - fps.t0)).toFixed(1); fps.t0 = now; fps.n = 0; }
    if (S.fin > 0.75 && frameN % 10 === 0) gl.refreeze(0.012);
  }
  if (!gl && root.classList.contains('no-gl') && !reducedMotion) iceDom();
  renderLayers(sy);
  renderBolle(sy, time);
  renderGiro();
  renderAlz();
  renderLean(sy);
  root.classList.toggle('scrolled', sy > vh * 0.6);
});

/* ---------- apertura ----------
   Non c'è uno schermo di caricamento: la pagina è già l'hero, con le sue parti ancora chiuse.
   - l'etichetta si stampa al centro (prima il disegno, poi la stessa etichetta sul modello 3D): il sole sorge col caricamento;
   - il contatore è il timbro "0,0% alcol" della hero, ingrandito e senza disco;
   - la linea che si riempie sotto il logo è la linea della nav; finita, le voci della nav salgono da lì;
   - "Salta" è il pulsante della hero: al 100% si riempie d'arancio e diventa "Falla girare".
   Poi il vetro si costruisce dall'etichetta verso fondo e collo, la camera arretra, la bottiglia gira e atterra. */
const load = { done: 0, total: 0, shown: 0, t0: performance.now(), go: false, skipped: false };
const track = (p) => { load.total++; return Promise.resolve(p).catch(() => null).finally(() => { load.done++; }); };
const fontsReady = document.fonts
  ? Promise.all(['900 100px "Big Shoulders Display"', '700 100px "Big Shoulders Display"', '400 100px "Instrument Serif"', 'italic 400 100px "Instrument Serif"']
    .map((f) => document.fonts.load(f))).catch(() => null)
  : Promise.resolve();
fontsReady.then(() => { fontsOk = true; drawPlaceholder(); });

async function setup3D() {
  if (new URLSearchParams(location.search).has('nowebgl')) throw new Error('nowebgl');
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('no webgl');
  const [mod] = await Promise.all([import('./js/bottiglia.js'), fontsReady]);
  const b = mod.createBottle(rig.canvas, { mobile: isMobile, reduced: reducedMotion, ice: ICE.length });
  b.setSun(S.sun);
  root.classList.add('gl');
  return b;
}

const jobs = [
  track(fontsReady),
  track(preload('media/crepe.svg')),
  track(preload('media/bicchiere.webp')),
  track(setup3D().then((b) => { gl = b; }, () => {
    root.classList.add('no-gl'); document.body.setAttribute('data-no-webgl', ''); rig.canvas.remove();
    return Promise.all([0, 1, 2, 3].map((n) => preload(`media/b${n}.webp`)).concat(preload('media/ombra.webp'), [1, 2, 3, 4].map((n) => preload(`media/g${n}.webp`))));
  })),
];
void jobs;

const stampNums = $$('.stamp__num b'), ctaRoll = $$('#heroCta .roll > span');
const navItems = [...$$('.nav__links a'), $('.nav__cta')];
if (!reducedMotion) {
  gsap.set('.hero__word .l', { yPercent: 108 });
  gsap.set('[data-in]', { autoAlpha: 0, y: 24 });
  gsap.set('#stamp', { scale: isMobile ? 1.4 : 2.3, rotation: 0, transformOrigin: isMobile ? '75% 25%' : '50% 50%' });
  gsap.set('.stamp__disc', { scale: 0 });
  gsap.set('.stamp small', { yPercent: 60, autoAlpha: 0 });
  gsap.set(navItems, { yPercent: 115 });
} else { S.macro = 0; S.shadowK = 1; S.iceK = 1; S.reveal = 1; }
gsap.set(ctaRoll, { yPercent: -100 });
gsap.set(stampNums, { yPercent: 0 });
$('#heroCta').setAttribute('aria-label', "Salta l'apertura");
const navRule = $('#navRule');

const MIN = reducedMotion ? 400 : 1700, MAX = 6000;
function loaderTick() {
  if (load.go) return;
  const el = performance.now() - load.t0;
  const real = load.total ? load.done / load.total : 0;
  const cap = Math.min(1, el / MIN);
  let target = Math.min(real, cap);
  if (el > MAX || load.skipped) target = 1;
  // avvicinamento legato al tempo, non al numero di fotogrammi (su GPU lente il contatore non rallenta)
  const dt = Math.min(0.25, (performance.now() - (load.last || performance.now())) / 1000); load.last = performance.now();
  load.shown += (target - load.shown) * (1 - Math.exp(-dt * (load.skipped ? 24 : 7.5)));
  if (target === 1 && load.shown > 0.992) load.shown = 1;
  S.sun = load.shown;
  stampNums[0].textContent = String(Math.round(load.shown * 100)).padStart(3, '0');
  navRule.style.transform = `scaleX(${load.shown.toFixed(4)})`;
  if (gl) gl.setSun(S.sun); else drawPlaceholder();
  if (load.shown === 1 && (gl || root.classList.contains('no-gl') || el > MAX)) { load.go = true; gsap.ticker.remove(loaderTick); enter(); }
}
gsap.ticker.add(loaderTick);
function skip() { load.skipped = true; if (introTl) introTl.timeScale(4); }
window.addEventListener('keydown', (e) => { if (!root.classList.contains('is-ready') && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) skip(); });
$('#ld').addEventListener('pointerdown', skip);
window.addEventListener('pointerdown', () => { if (root.classList.contains('is-loading')) skip(); });

let introTl = null;
function ready() {
  root.classList.add('is-ready');
  root.classList.remove('is-loading');
  if (ldLabel) ldLabel.remove();
  $('#ldStatus').textContent = 'Brina è pronta';
  if (lenis) lenis.start();
  ScrollTrigger.refresh();
}
function enter() {
  measure();
  ScrollTrigger.refresh();
  $('#heroCta').removeAttribute('aria-label');
  root.classList.remove('is-loading');            // il pulsante si riempie d'arancio (transizione CSS)
  if (reducedMotion) {
    gsap.set(ctaRoll, { yPercent: 0 }); gsap.set(stampNums, { yPercent: -100 });
    S.reveal = 1; S.macro = 0;
    ready(); return;
  }
  const tl = introTl = gsap.timeline({ onComplete: ready });
  if (load.skipped) tl.timeScale(4);
  // il contatore diventa il timbro: le cifre girano su "0,0%", cresce il disco, il timbro rimpicciolisce al suo posto
  tl.to(stampNums, { yPercent: -100, duration: 0.55, ease: 'power3.inOut' }, 0.05)
    .to('.stamp__disc', { scale: 1, duration: 0.6, ease: 'back.out(1.8)' }, 0.1)
    .to('.stamp small', { yPercent: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out' }, 0.35)
    .to('#stamp', { scale: 1, rotation: -12, duration: 0.9, ease: 'expo.inOut' }, 0.25)
    // "Salta" rotola su "Falla girare" mentre il pulsante si riempie
    .to(ctaRoll, { yPercent: 0, duration: 0.5, ease: 'power3.inOut' }, 0.05)
    // le voci della nav salgono dalla linea di caricamento
    .to(navItems, { yPercent: 0, duration: 0.7, ease: 'power4.out', stagger: 0.06 }, 0.15);
  if (gl) {
    // il vetro si costruisce a partire dall'etichetta, poi la camera arretra e la bottiglia gira e atterra
    tl.to(S, { reveal: 1, duration: 1.0, ease: 'power2.inOut' }, 0.05)
      .to(S, { macro: 0, duration: 1.35, ease: 'expo.inOut' }, 0.6)
      .fromTo(S, { introSpin: -720 }, { introSpin: 0, duration: 1.9, ease: 'power3.out', immediateRender: false }, 0.7)
      .to('.hero__word .l', { yPercent: 0, duration: 0.95, ease: 'power4.out', stagger: 0.06 }, 1.2)
      .fromTo(S, { punch: 0.08 }, { punch: 0, duration: 1.1, ease: 'elastic.out(1, 0.38)', immediateRender: false }, 1.85)
      .call(() => gl && gl.slosh(5), null, 1.85)
      .to(S, { shadowK: 1, duration: 0.6, ease: 'power3.out' }, 1.8)
      .to(S, { iceK: 1, duration: 0.9, ease: 'back.out(1.8)' }, 1.8);
  } else {
    // senza WebGL: il disegno dell'etichetta si stringe fino all'etichetta della bottiglia fotografata
    S.macro = 0; S.reveal = 1;
    const k = (bw * 0.34) / (introLen() * LBL.h);
    tl.to(ldLabel, { x: -bw * 0.075, scale: k, duration: 1.1, ease: 'expo.inOut', transformOrigin: '50% 50%' }, 0.1)
      .to(ldLabel, { autoAlpha: 0, duration: 0.3 }, 1.0)
      .fromTo(S, { click: -360 }, { click: 0, duration: 1.6, ease: 'power3.out', immediateRender: false }, 1.0)
      .to('.hero__word .l', { yPercent: 0, duration: 0.95, ease: 'power4.out', stagger: 0.06 }, 0.9)
      .to(S, { shadowK: 1, duration: 0.6, ease: 'power3.out' }, 1.3)
      .to(S, { iceK: 1, duration: 0.9, ease: 'back.out(1.8)' }, 1.3);
  }
  // l'invito a trascinare esce da sotto la bottiglia quando atterra
  tl.to('[data-in]', { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.09 }, 2.2);
}
// rete di sicurezza: in ogni caso la pagina è pronta entro 8 secondi
setTimeout(() => { if (!root.classList.contains('is-ready')) { if (introTl) introTl.progress(1); else { load.skipped = true; } } }, 8000);
