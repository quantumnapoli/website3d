// TONDO — la poltrona dentro la parola (passata wow).
// La poltrona, il divano e il pouf sono modelli 3D veri, costruiti in codice (tondo3d.js) e disegnati su UNA tela
// che si sposta nel DOM da una scena all'altra: nella hero e nel finale sta tra le lettere dietro e quelle davanti.
// Senza WebGL (o con ?nowebgl) restano le immagini della prima versione.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, depthLayers, tilt, autoReveal, progress, preload, customCursor,
  clamp, lerp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const TAU = Math.PI * 2;

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2')); } catch (e) { return false; }
}
const want3d = !new URLSearchParams(location.search).has('nowebgl') && webglOK();
if (want3d) html.classList.add('has-3d');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
html.classList.add('is-loading');

// ———————————————————————————— base: scroll, puntatore, cursore ————————————————————————————
const lenis = smoothScroll();
if (lenis) lenis.stop();
const pointer = createPointer({ smooth: 0.07 });
depthLayers(document, pointer, { strength: 26 });
const cursor = customCursor();
if (cursor) {
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest ? e.target : null;
    cursor.classList.toggle('is-drag', !!(t && t.closest('[data-drag]') && !t.closest('a, button')));
  });
  window.addEventListener('pointermove', () => cursor.classList.add('is-on'), { once: true });
}
autoReveal();

// pulsanti magnetici (solo mouse)
if (finePointer && !reducedMotion) {
  $$('[data-magnet]').forEach((b) => {
    const inner = b.firstElementChild;
    const xTo = gsap.quickTo(inner, 'x', { duration: 0.4, ease: 'power3' }), yTo = gsap.quickTo(inner, 'y', { duration: 0.4, ease: 'power3' });
    const bx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' }), by = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
      xTo(dx * 0.3); yTo(dy * 0.4); bx(dx * 0.18); by(dy * 0.22);
    });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); bx(0); by(0); });
  });
}

// titoli che si piegano con la velocità dello scroll
{
  const els = $$('[data-skew]');
  let sk = 0, last = 0;
  if (lenis && els.length) gsap.ticker.add(() => {
    sk += (clamp(lenis.velocity * 0.14, -8, 8) - sk) * 0.12;
    if (Math.abs(sk - last) < 0.02) return;
    last = sk;
    const t = `skewX(${(-sk).toFixed(2)}deg)`;
    for (const el of els) el.style.transform = t;
  });
}

// tende tonde: la sezione che arriva si apre come un cerchio che cresce dal basso (create dopo i pin, in scenes())
function wipes() {
  if (reducedMotion) return;
  $$('.wipe').forEach((w) => {
    const box = document.createElement('span'), d = document.createElement('b');
    box.appendChild(d); w.appendChild(box);
    gsap.fromTo(d, { y: 0 }, { y: () => -innerHeight * 0.17, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'top 35%', scrub: true, invalidateOnRefresh: true } });
  });
}

// ———————————————————————————— colore ————————————————————————————
const COLORS = {
  blu: { c: '#1c43de', deep: '#10248c', pale: '#dfe6ff' },
  rosso: { c: '#d4351c', deep: '#8c1c0b', pale: '#ffe1da' },
  verde: { c: '#0b7a48', deep: '#064a2b', pale: '#d5f1e2' },
};
let theme = 'blu';
let paint3d = null; // (nome, animato) → ridipinge i materiali
function setColor(name, from) {
  if (name === theme) return;
  const prev = theme;
  theme = name;
  $$('[data-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.set === name)));
  const apply = () => { document.body.dataset.color = name; };
  if (paint3d) paint3d(name, !reducedMotion);
  if (reducedMotion || !from) { apply(); return; }
  // un tondo del colore nuovo si allarga dal punto toccato e ridipinge la pagina
  const r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const inHero = !!from.closest('.hero');
  const host = inHero ? $('.hero .inpanel') : document.body;
  const d = document.createElement('i');
  d.className = 'tintwipe' + (inHero ? ' tintwipe--in' : '');
  d.style.background = COLORS[name].c;
  d.style.left = x + 'px'; d.style.top = y + 'px';
  host.insertBefore(d, host.firstChild);
  gsap.fromTo(d, { scale: 0 }, {
    scale: 1, duration: inHero ? 0.8 : 0.6, ease: 'power2.inOut',
    onComplete: () => { apply(); gsap.to(d, { autoAlpha: 0, duration: inHero ? 0.01 : 0.35, onComplete: () => d.remove() }); },
  });
  void prev;
}
$$('[data-set]').forEach((b) => b.addEventListener('click', () => setColor(b.dataset.set, b)));

// ———————————————————————————— trascinamento con inerzia ————————————————————————————
class Spin {
  constructor(el, { k = 0.008, onTap = null, onDown = null } = {}) {
    this.angle = 0; this.vel = 0; this.tilt = 0; this.drag = false;
    if (!el) return;
    let x0 = 0, y0 = 0, lx = 0, moved = 0, id = null;
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a, button, .tip')) return;
      this.drag = true; id = e.pointerId; x0 = lx = e.clientX; y0 = e.clientY; moved = 0; this.vel = 0;
      if (onDown) onDown(e);
      try { el.setPointerCapture(id); } catch (err) { /* niente */ }
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.drag || e.pointerId !== id) return;
      const dx = e.clientX - lx; lx = e.clientX;
      moved = Math.max(moved, Math.abs(e.clientX - x0), Math.abs(e.clientY - y0));
      this.angle += dx * k; this.vel = this.vel * 0.5 + dx * k * 0.5;
      this.tilt = clamp((e.clientY - y0) * 0.0012, -0.22, 0.22);
    });
    const up = (e) => {
      if (!this.drag || e.pointerId !== id) return;
      this.drag = false;
      if (moved < 7 && onTap && e.type === 'pointerup') onTap(e);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }
  step() {
    if (!this.drag) { this.angle += this.vel; this.vel *= 0.95; this.tilt *= 0.9; if (Math.abs(this.vel) < 1e-5) this.vel = 0; }
  }
}

// ———————————————————————————— apertura: il tondo che rotola ————————————————————————————
const roll = $('#roll'), rollDisc = $('#rollDisc'), rollN = $('#rollN');
const letters = $$('.hero .l');
const heroUI = $$('.hero .pill, .hero__copy > *, .swatches, .card, .turn, .down');
const heroFrame = $$('.hero .frame, .hero .notch, .hero .logo');
const rs = { x: 0, y: 0, rot: 0, sx: 1, sy: 1, D: 100, x0: 0, x1: 0, lx: [] };
function measureRoll() {
  const w = $('.hero .word--back .word__in').getBoundingClientRect();
  const fs = parseFloat(getComputedStyle($('.hero .word--back')).fontSize);
  rs.D = Math.max(72, fs * 0.36);
  rs.x0 = w.left + rs.D * 0.5; rs.x1 = w.right - rs.D * 0.5;
  rs.base = w.top + fs * 0.93 + rs.D * 0.5 + 10;
  roll.style.width = roll.style.height = rs.D + 'px';
  roll.style.fontSize = rs.D * 0.4 + 'px';
  rs.lx = letters.map((l) => { const r = l.getBoundingClientRect(); return r.left + r.width / 2; });
}
function applyRoll() {
  roll.style.transform = `translate3d(${(rs.x - rs.D / 2).toFixed(1)}px, ${(rs.y - rs.D / 2).toFixed(1)}px, 0) scale(${rs.sx.toFixed(3)}, ${rs.sy.toFixed(3)})`;
  rollDisc.style.transform = `rotate(${rs.rot.toFixed(4)}rad)`;
}
const popped = new Set();
function drawRoll(v) {
  rs.x = lerp(rs.x0, rs.x1, v); rs.y = rs.base;
  rs.rot = (rs.x - rs.x0) / (rs.D / 2);
  applyRoll();
  const n = Math.round(v * 100);
  rollN.textContent = n;
  roll.setAttribute('aria-valuenow', n);
  letters.forEach((l, i) => {
    if (popped.has(i) || rs.x < rs.lx[i] - rs.D * 0.2) return;
    popped.add(i);
    if (reducedMotion) { gsap.set(l, { opacity: 1 }); return; }
    gsap.fromTo(l, { yPercent: 55, scale: 0.3, opacity: 0, rotation: i % 2 ? 9 : -9 },
      { yPercent: 0, scale: 1, opacity: 1, rotation: 0, duration: 0.75, ease: 'back.out(2.4)', transformOrigin: '50% 85%' });
  });
}

const load = { parts: { fonts: 0, code: 0, build: 0 }, w: { fonts: 0.2, code: 0.55, build: 0.25 }, shown: 0, t0: performance.now(), finished: false, skip: false };
const realLoad = () => Object.keys(load.parts).reduce((s, k) => s + load.parts[k] * load.w[k], 0);
measureRoll();
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { load.parts.fonts = 1; if (!load.finished) measureRoll(); });

function loaderTick() {
  const el = (performance.now() - load.t0) / 1000;
  let target = Math.min(realLoad(), el / 1.5);
  if (el > 6 || (load.skip && realLoad() >= 1)) target = 1; // dopo 6 s si entra comunque
  load.shown += (target - load.shown) * 0.16;
  if (target - load.shown < 0.004) load.shown = target;
  drawRoll(load.shown);
  if (load.shown >= 1 && !load.finished) { load.finished = true; gsap.ticker.remove(loaderTick); enter(); }
}
gsap.ticker.add(loaderTick);

// ———————————————————————————— 3D ————————————————————————————
let T3 = null, stage = null, has3d = false;
const M = {};      // modelli
const mats = {};   // materiali a tema
const canvas = $('#gl');

/** Scarica il modulo di Three.js contando i byte veri, poi importa i moduli (dalla cache). */
async function fetchCode() {
  try {
    const res = await fetch('./_shared/vendor/three.module.min.js');
    const total = +res.headers.get('content-length') || 700000;
    const reader = res.body.getReader();
    let got = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; got += value.length; load.parts.code = Math.min(0.9, (got / total) * 0.9); }
  } catch (e) { /* si prosegue: l'import sotto dirà se manca davvero */ }
  T3 = await import('./tondo3d.js');
  load.parts.code = 1;
}

function build3d() {
  const tn = T3.tonesFor(theme);
  stage = T3.createStage(canvas, { mobile: isMobile });
  mats.body = T3.toon(tn.body); mats.seat = T3.toon(tn.seat, { radius: 0.398 }); mats.dark = T3.toon(tn.dark, { radius: 0.36, edge: 0 });
  mats.sofa = T3.toon(tn.body, { center: [0, 0.38, 0], radius: 0.52 }); mats.sofaDark = T3.toon(tn.dark, { center: [0, 0.38, 0], radius: 0.46, edge: 0 });
  mats.pouf = T3.toon(tn.body, { center: [0, 0.187, 0], radius: 0.3, h: [0, 0.38] }); mats.poufDark = T3.toon(tn.dark, { center: [0, 0.187, 0], radius: 0.27, h: [0, 0.38], edge: 0 });
  mats.wad = T3.toon(tn.wad, { radius: 0.37 }); mats.foam = T3.toon(tn.foam, { radius: 0.34 }); mats.steel = T3.toon(tn.steel, { radius: 0.3 });
  mats.pBody = T3.toon(tn.body); mats.pSeat = T3.toon(tn.seat, { radius: 0.398 });
  M.chair = T3.makeChair({ body: mats.body, seat: mats.seat, dark: mats.dark });
  M.sofa = T3.makeSofa({ body: mats.sofa, dark: mats.sofaDark });
  M.pouf = T3.makePouf({ body: mats.pouf, dark: mats.poufDark });
  M.peel = T3.makePeel({ body: mats.pBody, seat: mats.pSeat, wad: mats.wad, foam: mats.foam, steel: mats.steel });
  M.plan = T3.makePlan();
  M.discs = ['blu', 'rosso', 'verde'].map((n) => {
    const t = T3.tonesFor(n), m = { body: T3.toon(t.body), seat: T3.toon(t.seat, { radius: 0.398 }), dark: T3.toon(t.dark, { radius: 0.36, edge: 0 }) };
    return T3.makeChair(m);
  });
  M.aChair = stage.add(M.chair.root, { mode: 'wall', color: COLORS[theme].deep, dx: 26, dy: 20 });
  M.aSofa = stage.add(M.sofa.root, { mode: 'floor', color: COLORS[theme].pale });
  M.aPouf = stage.add(M.pouf.root, { mode: 'wall', color: COLORS[theme].pale, dx: 26, dy: 22 });
  M.aPeel = stage.add(M.peel.root, { mode: 'floor', color: COLORS[theme].pale });
  M.aPlan = stage.add(M.plan.root, null);
  M.aDiscs = M.discs.map((d) => stage.add(d.root, null));
  // compila gli shader e carica le geometrie adesso, dentro il loader, non al primo scroll
  stage.actors.forEach((a) => { a.obj.visible = true; });
  stage.cam({ u: 60 });
  stage.render();
  stage.hideAll();
  stage.renderer.clear();

  const keyOf = [[mats.body, 'body'], [mats.dark, 'dark'], [mats.sofa, 'body'], [mats.sofaDark, 'dark'], [mats.pouf, 'body'], [mats.poufDark, 'dark'],
    [mats.wad, 'wad'], [mats.foam, 'foam'], [mats.steel, 'steel'], [mats.pBody, 'body'], [mats.seat, 'seat'], [mats.pSeat, 'seat']];
  const wp = { v: 0 };
  paint3d = (name, anim) => {
    const t = T3.tonesFor(name);
    gsap.killTweensOf(wp);
    if (!anim) { keyOf.forEach(([m, k]) => T3.setTones(m, t[k])); stage.dirty = true; return; }
    keyOf.forEach(([m, k]) => T3.aimTones(m, t[k]));
    wp.v = 0;
    gsap.to(wp, {
      v: 1, duration: 0.95, ease: 'power2.inOut',
      onUpdate: () => { keyOf.forEach(([m]) => { m.uniforms.uWipe.value = wp.v; }); stage.dirty = true; },
      onComplete: () => { keyOf.forEach(([m, k]) => T3.setTones(m, t[k])); stage.dirty = true; },
    });
  };
  has3d = true;
}

// ———————————————————————————— scene 3D ————————————————————————————
const sig = [];           // firma del fotogramma: si ridisegna solo se cambia
let prevSig = [];
const K = (...v) => { for (const x of v) sig.push(x); };
const setBall = (m, b) => { m.body.uniforms.uBall.value = b; m.dark.uniforms.uBall.value = b; if (m.seat) m.seat.uniforms.uBall.value = b; };
const rectOf = (el) => el.getBoundingClientRect();

// —— 1. hero ——
const hero = { p: 0, yaw0: -0.5, drop: 0, ball: 1, sq: { x: 1, y: 1 }, introYaw: 0, live: false, focus: 0, anchor: null, fyaw: 0, turn: 0 };
const heroStage = $('.hero__stage'), chairHit = $('#chair'), degEl = $('#deg');
const wBack = $('.hero .word--back'), wFront = $('.hero .word--front');
const heroSpin = new Spin(chairHit, { k: 0.009 });
const ANCH = {
  arm: { p: [-0.42, 0.74, 0.04], n: [-0.5, 0.7, 0.3], yaw: 0.62 },
  seat: { p: [0.05, 0.46, 0.3], n: [0, 0.6, 0.8], yaw: -0.3 },
  leg: { p: [0.325, 0.3, 0.44], n: [0, 0, 1], yaw: -0.4 },
};
const spotEls = $$('.spot-w').map((w) => ({ w, btn: $('.spot', w), a: ANCH[w.dataset.anchor] }));
let panelInset = 20, wordW = 800;
function heroMeasure() {
  const n = $('.hero .notch--top'), s = rectOf(heroStage);
  panelInset = rectOf(n).top - s.top + 1;
  wordW = $('.hero .word--back .word__in').offsetWidth;
}
function focusOn(spot) {
  const open = spot && spot.btn.getAttribute('aria-expanded') !== 'true';
  spotEls.forEach((s) => s.btn.setAttribute('aria-expanded', String(open && s === spot)));
  heroStage.classList.toggle('is-focus', !!open);
  if (open) { hero.anchor = spot.a; hero.fyaw = spot.a.yaw; hero.fromP = hero.p; }
  gsap.to(hero, { focus: open ? 1 : 0, duration: reducedMotion ? 0.01 : 0.9, ease: 'power3.inOut', overwrite: 'auto' });
}
spotEls.forEach((s) => s.btn.addEventListener('click', () => focusOn(s)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && hero.focus > 0) focusOn(null); });
heroStage.addEventListener('pointerdown', (e) => { if (hero.focus > 0.5 && !e.target.closest('.spot-w')) focusOn(null); });
chairHit.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); turnBy(1); }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); turnBy(-1); }
});
$$('[data-turn]').forEach((b) => b.addEventListener('click', () => turnBy(+b.dataset.turn)));
function turnBy(n) {
  if (!has3d) { if (fb.turn) fb.turn(n); return; }
  hero.turnTo = (hero.turnTo ?? hero.turn) + n * Math.PI / 4;
  gsap.to(hero, { turn: hero.turnTo, duration: reducedMotion ? 0.01 : 0.7, ease: 'back.out(1.6)', overwrite: 'auto' });
}
const lerpAngle = (a, b, t) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * t; };
const tmp = {};
function heroLay() {
  const W = stage.W, H = stage.H;
  const cw = isMobile ? Math.min(W, H * 0.46) : Math.min(W * 0.41, H * 0.76);
  const u = cw * (isMobile ? 0.74 : 0.84);
  return { u, ground: isMobile ? H * 0.19 + cw * 0.8 : H * 0.972, A: (isMobile ? 0.2 : 0.27) * wordW / u, Z: isMobile ? 0.7 : 0.65 };
}
function frameHero(S) {
  const W = stage.W, H = stage.H, L = heroLay(), c = M.chair, f = hero.focus;
  heroSpin.step();
  const p = hero.p, orb = Math.sin(p * TAU) * (1 - f);
  const ballOut = ease(span(S.outP, 0, 0.3)), fall = span(S.outP, 0.04, 0.5);
  const ball = Math.max(hero.ball, ballOut);
  let yaw = hero.yaw0 + p * TAU + heroSpin.angle + hero.turn + hero.introYaw + pointer.sx * 0.22;
  if (f > 0) yaw = lerpAngle(yaw, hero.fyaw, ease(f));
  c.root.position.set(-orb * L.A + pointer.sx * 0.04, 0, orb * L.Z);
  c.root.rotation.set(heroSpin.tilt * (1 - f), yaw, 0);
  const s = 1 - 0.4 * ballOut;
  c.root.scale.set(s * hero.sq.x, s * hero.sq.y, s * hero.sq.x);
  c.seat.scale.y = 1 - (1 - hero.sq.y) * 1.6; c.seat.position.y = 0.19 * (1 - c.seat.scale.y);
  setBall(c.mats, ball);
  c.root.visible = true;
  const el = 0.23 + pointer.sy * 0.05;
  const ce = Math.cos(el);
  let u = L.u, cx = W / 2, cy = L.ground - 0.39 * L.u * ce, tx = 0, ty = 0.39, tz = 0;
  cy -= (1 - hero.drop) * (L.ground + 0.6 * L.u);
  cy += fall * fall * H * 1.3;
  if (f > 0 && hero.anchor) {
    const a = hero.anchor.p, e = ease(f), cs = Math.cos(yaw), sn = Math.sin(yaw);
    const ax = a[0] * cs + a[2] * sn + c.root.position.x, az = -a[0] * sn + a[2] * cs + c.root.position.z;
    tx = lerp(0, ax, e); ty = lerp(0.39, a[1], e); tz = lerp(0, az, e);
    u = lerp(u, L.u * (isMobile ? 2.3 : 2.1), e); cy = lerp(cy, H * (isMobile ? 0.36 : 0.5), e);
  }
  tmp.x = tx; tmp.y = ty; tmp.z = tz;
  stage.cam({ az: 0, el, u, target: tmp, cx, cy });
  const sh = M.aChair.shadow, lift = (1 - hero.drop) * 160 + Math.max(0, orb) * 34 + 26 * (isMobile ? 0.6 : 1);
  sh.mode = 'wall'; sh.color = COLORS[theme].deep; sh.dx = lift; sh.dy = lift * 0.8;
  sh.clip = { x: panelInset, y: panelInset, w: W - panelInset * 2, h: H - panelInset * 2 };
  sh.off = ball > 0.98 && hero.drop < 0.05;
  K(c.root.position.x, c.root.position.z, yaw, s, hero.sq.x, hero.sq.y, ball, el, u, cx, cy, tx, ty, heroSpin.tilt, hero.drop);

  // parola: i due piani si separano mentre la poltrona passa in mezzo
  const sp = Math.sin(Math.PI * clamp(p));
  gsap.set(wBack, { y: -22 * sp, scale: 1 + 0.06 * f });
  gsap.set(wFront, { y: 14 * sp });
  // punti caldi e area di trascinamento seguono il modello
  c.root.updateMatrixWorld(true);
  const cs = Math.cos(yaw), sn = Math.sin(yaw), v = new T3.THREE.Vector3(), o = {};
  const showSpots = hero.live && S.outP === 0 && ball < 0.02;
  for (const sEl of spotEls) {
    const a = sEl.a, nz = (-a.n[0] * sn + a.n[2] * cs) * ce + a.n[1] * Math.sin(el);
    stage.project(v.set(a.p[0], a.p[1], a.p[2]).applyMatrix4(c.root.matrixWorld), o);
    const on = showSpots && (nz > 0.25 || (f > 0.5 && hero.anchor === a)) && (f < 0.05 || hero.anchor === a);
    sEl.w.style.transform = `translate3d(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px, 0)`;
    sEl.w.classList.toggle('is-off', !on);
  }
  stage.project(v.set(0, 0.39, 0).applyMatrix4(c.root.matrixWorld), o);
  chairHit.style.transform = `translate3d(${(o.x - W / 2).toFixed(1)}px, ${(o.y - (L.ground - 0.39 * L.u)).toFixed(1)}px, 0)`;
  const deg = Math.round((((yaw - hero.yaw0 - pointer.sx * 0.22) % TAU) + TAU) % TAU * 180 / Math.PI) % 360;
  if (deg !== hero.deg) {
    hero.deg = deg;
    if (degEl) degEl.textContent = String(deg).padStart(3, '0');
    chairHit.setAttribute('aria-valuenow', deg); chairHit.setAttribute('aria-valuetext', deg + ' gradi');
  }
}

// —— 2. idea: il pouf rotola come una ruota tra le righe, poi si corica ——
const idea = { hop: 0, extra: 0 };
const ideaLines = $('.idea__lines');
const ideaSpin = new Spin(ideaLines, {
  k: 0.01,
  onTap: () => {
    if (reducedMotion) return;
    gsap.fromTo(idea, { hop: 0 }, { hop: 1, duration: 0.9, ease: 'none', overwrite: true });
    gsap.to(idea, { extra: idea.extra + TAU, duration: 1.1, ease: 'power3.out' });
  },
});
function frameIdea(S) {
  const W = stage.W, H = stage.H, r = rectOf(ideaLines), pf = M.pouf;
  ideaSpin.step();
  const p = clamp((H - r.top) / (H + r.height));
  const q = span(p, 0.2, 0.9);
  const px = isMobile ? W * 0.5 : clamp(W * 0.34, 200, 560);   // diametro del pouf in pixel
  const u = px / 0.74, rad = px / 2;
  const ground = r.top + r.height * (isMobile ? 0.6 : 0.64);
  const xRest = isMobile ? W * 0.52 : W * 0.45;
  const roll = ease(span(q, 0, 0.5)), tip = ease(span(q, 0.42, 0.62)), out = span(q, 0.8, 1);
  const x = lerp(W + rad * 1.2, xRest, roll) + pointer.sx * 14;
  const hop = Math.sin(Math.PI * idea.hop) * rad * 0.9 + Math.sin(Math.PI * span(q, 0.42, 0.62)) * rad * 0.35;
  const yC = ground - rad * lerp(1, 0.52, tip) - hop + out * out * (H - ground + rad * 2.4);
  pf.root.position.set(0, 0, 0);
  pf.tilt.rotation.x = lerp(Math.PI / 2, 0.42 + pointer.sy * 0.1, tip);
  pf.spin.rotation.y = (W + rad * 1.2 - x) / rad + ideaSpin.angle + idea.extra + pointer.sx * 0.3;
  const sq = 1 - Math.sin(Math.PI * clamp(idea.hop * 1.15)) * 0.0;
  pf.root.scale.setScalar(sq);
  setBall(pf.mats, 0);
  pf.root.visible = q > 0 && q < 1;
  stage.cam({ az: 0, el: 0, u, cx: x, cy: yC });
  const sh = M.aPouf.shadow; sh.color = COLORS[theme].pale; sh.dx = 26 + hop * 0.25; sh.dy = 22 + hop * 0.25; sh.clip = null; sh.off = false;
  K(x, yC, pf.tilt.rotation.x, pf.spin.rotation.y, q > 0 && q < 1 ? 1 : 0);
}

// —— 3. modelli: tre sedute vere sopra i fogli ——
const mod = { sel: 0, pops: [{ v: 1 }, { v: 1 }, { v: 1 }] };
const modPh = $$('.model__obj'), modSheets = $$('.model__sheet');
const modSpins = [new Spin(null), new Spin(null), new Spin(null)];
const modPin = $('.models__pin');
{
  // un solo ascolto sulla scena: si trascina la seduta più vicina al puntatore
  const pick = (e) => {
    let best = 0, bd = 1e9;
    modPh.forEach((el, i) => { const r = rectOf(el), d = Math.abs(e.clientX - (r.left + r.width / 2)); if (d < bd) { bd = d; best = i; } });
    mod.sel = best;
  };
  const sp = new Spin(modPin, {
    k: 0.009, onDown: pick,
    onTap: () => { if (!reducedMotion) gsap.fromTo(mod.pops[mod.sel], { v: 0.72 }, { v: 1, duration: 0.9, ease: 'elastic.out(1, 0.35)' }); },
  });
  mod.master = sp;
}
function frameModelli(S) {
  const W = stage.W, H = stage.H, u = 300, el = 0.2;
  const items = [M.chair, M.sofa, M.pouf], acts = [M.aChair, M.aSofa, M.aPouf], yaw0 = [-0.55, -0.5, 0.3];
  const sp = mod.master; sp.step();
  modSpins[mod.sel].angle += sp.angle - (mod.lastA || 0); mod.lastA = sp.angle;
  const vis = S.vis;
  stage.cam({ az: 0, el, u, cx: W / 2, cy: H / 2 });
  const upY = Math.cos(el), upZ = -Math.sin(el), top = rectOf(modPin).top;
  items.forEach((it, i) => {
    const r = rectOf(modPh[i]), sr = rectOf(modSheets[i]);
    const on = r.right > -80 && r.left < W + 80;
    it.root.visible = on && vis > 0.001;
    if (!on) { K(0); return; }
    const c = (r.left + r.width / 2 - W / 2) / W;
    const wpx = r.width * (i === 1 ? 1.0 : 0.9), s = (wpx / (it.width * u)) * (0.3 + 0.7 * vis);
    const dx = (r.left + r.width / 2 - W / 2) / u, dy = -(r.top - top + r.height / 2 - H / 2) / u + (1 - S.vIn) * 1.6;
    const pop = mod.pops[i].v;
    it.root.position.set(dx, dy * upY - it.center * s, dy * upZ);
    it.root.scale.set(s * (2 - pop), s * pop, s * (2 - pop));
    const yaw = yaw0[i] + c * 1.5 + modSpins[i].angle + pointer.sx * 0.12;
    if (it.tilt) { it.root.rotation.set(0, 0, 0); it.tilt.rotation.x = 0; it.spin.rotation.y = yaw; } else it.root.rotation.set(0, yaw, 0);
    if (it.seat) { it.seat.scale.y = 1; it.seat.position.y = 0; }
    setBall(it.mats, 1 - vis);
    const sh = acts[i].shadow;
    sh.mode = 'floor'; sh.color = COLORS[theme].pale; sh.l = [0.55, -1, 0.25]; sh.fy = 0; sh.off = vis < 0.6;
    sh.clip = { x: sr.left, y: sr.top - top, w: sr.width, h: sr.height };
    K(dx, dy, s, yaw, pop, vis);
  });
}

// —— 4. materiali: la fodera si ritira lungo il tubo, strato dopo strato ——
const lay = { p: 0 };
const laySpin = new Spin($('.layers__pin'), { k: 0.009 });
const layScene = $('.layers__scene'), layItems = $$('#layerList li');
function frameMateriali(S) {
  const W = stage.W, H = stage.H, r = rectOf(layScene), top = rectOf($('.layers__pin')).top, pe = M.peel, p = lay.p, vis = S.vis;
  laySpin.step();
  const g0 = ease(span(p, 0.03, 0.3)), g1 = ease(span(p, 0.3, 0.55)), g2 = ease(span(p, 0.55, 0.82));
  pe.set(0, 0.64 * g0); pe.set(1, 0.47 * g0 * 0.25 + 0.47 * g1 * 0.75); pe.set(2, 0.3 * g1 * 0.2 + 0.3 * g2 * 0.8); pe.set(3, 0);
  pe.seat.position.y = 0.3 * g0;
  const u = Math.min(r.width * 0.72, r.height * 0.8) * (isMobile ? 1.05 : 1);
  const yaw = 0.95 - p * 1.3 + laySpin.angle + pointer.sx * 0.15;
  pe.root.rotation.set(0, yaw, 0);
  pe.root.scale.setScalar(0.3 + 0.7 * vis);
  pe.root.position.set(0, 0, 0);
  [mats.pBody, mats.pSeat, mats.wad, mats.foam, mats.steel].forEach((m) => { m.uniforms.uBall.value = 1 - vis; });
  pe.root.visible = vis > 0.001;
  tmp.x = 0; tmp.y = 0.42 + 0.06 * g0; tmp.z = 0;
  stage.cam({ az: 0, el: 0.3 + pointer.sy * 0.05 + laySpin.tilt, u, target: tmp, cx: r.left + r.width / 2, cy: r.top - top + r.height * 0.5 });
  const sh = M.aPeel.shadow; sh.mode = 'floor'; sh.color = COLORS[theme].pale; sh.l = [0.6, -1, 0.3]; sh.clip = null; sh.off = vis < 0.6;
  const k = p < 0.3 ? 0 : p < 0.55 ? 1 : p < 0.82 ? 2 : 3;
  if (k !== lay.k) { lay.k = k; layItems.forEach((li, i) => li.classList.toggle('is-on', i === k)); }
  K(g0, g1, g2, yaw, vis, u, r.left, r.top, laySpin.tilt, pointer.sy);
}

// —— 5. misure: la camera scende dalla pianta, le quote si disegnano attorno al modello ——
const siz = { p: 0 };
const sizSpin = new Spin($('.sizes__pin'), { k: 0.009 });
const sizScene = $('.sizes__scene'), qEls = $$('.q');
function frameMisure(S) {
  const W = stage.W, H = stage.H, r = rectOf(sizScene), top = rectOf($('.sizes__pin')).top, p = siz.p, vis = S.vis, c = M.chair, pl = M.plan;
  sizSpin.step();
  const down = ease(span(p, 0.2, 0.72));
  const rw = Math.min(r.width, W);
  const u = Math.min(rw / (isMobile ? 2.0 : 2.7), r.height / 1.75) * lerp(1, 1.4, down);
  const el = lerp(1.44, 0.26, down) + pointer.sy * 0.04;
  const az = ease(span(p, 0.2, 1)) * 5.6 + sizSpin.angle + pointer.sx * 0.1;
  const sc = 0.25 + 0.75 * vis;
  c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(sc);
  c.seat.scale.y = 1; c.seat.position.y = 0;
  setBall(c.mats, 1 - vis);
  c.root.visible = pl.root.visible = vis > 0.001;
  pl.root.scale.setScalar(sc);
  const ds = [span(p, 0.02, 0.15), span(p, 0.09, 0.22), span(p, 0.46, 0.62), span(p, 0.58, 0.74)].map((d) => ease(d) * (vis > 0.9 ? 1 : 0));
  ds.forEach((d, i) => pl.draw(i, d));
  tmp.x = 0; tmp.y = lerp(0.0, 0.3, ease(span(p, 0.2, 0.72))); tmp.z = 0;
  stage.cam({ az, el, u, target: tmp, cx: isMobile ? W / 2 : r.left + r.width / 2, cy: r.top - top + r.height * (isMobile ? 0.5 : 0.52) });
  const sh = M.aChair.shadow; sh.mode = 'floor'; sh.color = COLORS[theme].deep; sh.l = [0.5, -1, 0.3]; sh.fy = 0; sh.clip = null; sh.off = vis < 0.6;
  pl.root.updateMatrixWorld(true);
  const o = {}, v = new T3.THREE.Vector3();
  qEls.forEach((q, i) => {
    stage.project(v.copy(pl.dims[i].label).applyMatrix4(pl.root.matrixWorld), o);
    const k = ease(span(ds[i], 0.7, 1));
    q.style.transform = `translate3d(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${k.toFixed(3)})`;
  });
  K(az, el, u, vis, ds[0], ds[1], ds[2], ds[3], r.left, r.top);
}

// —— 6. colori: tre poltrone vere dentro i tondi ——
const col = { jump: [{ y: 0, r: 0 }, { y: 0, r: 0 }, { y: 0, r: 0 }], hover: -1 };
const discEls = $$('.disc'), discPh = $$('.disc__obj');
discEls.forEach((d, i) => {
  d.addEventListener('pointerenter', () => { col.hover = i; });
  d.addEventListener('pointerleave', () => { if (col.hover === i) col.hover = -1; });
  d.addEventListener('click', () => {
    if (reducedMotion || !has3d) return;
    const j = col.jump[i];
    gsap.timeline().to(j, { y: 1, duration: 0.32, ease: 'power2.out' }).to(j, { y: 0, duration: 0.5, ease: 'bounce.out' });
    gsap.to(j, { r: j.r + TAU, duration: 1.1, ease: 'power3.out' });
  });
});
function frameColori(S) {
  const W = stage.W, H = stage.H, u = 300, el = 0.16, yaw0 = [-0.6, 0.0, 0.6];
  stage.cam({ az: 0, el, u, cx: W / 2, cy: H / 2 });
  const upY = Math.cos(el), upZ = -Math.sin(el);
  M.discs.forEach((it, i) => {
    const r = rectOf(discPh[i]);
    const on = r.bottom > -100 && r.top < H + 300;
    const vin = ease(span(1 - r.top / H, 0.02, 0.42)), vis = vin * S.vOut;
    it.root.visible = on && vis > 0.12;
    if (!it.root.visible) { K(0); return; }
    const s = (r.width * 0.76 / (it.width * u)) * (0.04 + 0.96 * vis);
    const j = col.jump[i];
    const dx = (r.left + r.width / 2 - W / 2) / u, dy = -(r.top + r.height * 0.56 - H / 2) / u + (1 - vin) * 1.1 + j.y * 0.28;
    it.root.position.set(dx, dy * upY - it.center * s, dy * upZ);
    it.root.scale.setScalar(s);
    const follow = col.hover === i ? clamp((pointer.x * W / 2 + W / 2 - (r.left + r.width / 2)) / r.width, -1, 1) * 0.7 : 0;
    col.f = col.f || [0, 0, 0]; col.f[i] += (follow - col.f[i]) * 0.1;
    const yaw = yaw0[i] + col.f[i] + j.r + (1 - vin) * 3 + pointer.sx * 0.1;
    it.root.rotation.set(0, yaw, 0);
    setBall(it.mats, 1 - vis);
    K(dx, dy, s, yaw, vis);
  });
}

// —— 7. finale: la palla cade, diventa poltrona e rimbalza dentro la parola ——
const fin = { drop: 0, ball: 1, sq: { x: 1, y: 1 }, yawI: 0, armed: true, hop: 0 };
const endStage = $('.end__stage'), endHit = $('#endHit');
let endInset = 20;
function landFinale(full = true) {
  gsap.killTweensOf([fin, fin.sq]);
  if (reducedMotion) { fin.drop = 1; fin.ball = 0; return; }
  const tl = gsap.timeline();
  if (full) {
    fin.drop = 0; fin.ball = 1;
    tl.to(fin, { drop: 1, duration: 0.6, ease: 'power2.in' }, 0)
      .to(fin, { ball: 0, duration: 0.7, ease: 'power2.inOut' }, 0.25)
      .fromTo(fin, { yawI: -TAU }, { yawI: 0, duration: 1.9, ease: 'power3.out' }, 0);
  } else {
    tl.to(fin, { hop: 1, duration: 0.34, ease: 'power2.out' }, 0).to(fin, { hop: 0, duration: 0.3, ease: 'power2.in' }, 0.34)
      .to(fin, { yawI: fin.yawI + Math.PI, duration: 1.2, ease: 'power3.out' }, 0);
  }
  const t = full ? 0.6 : 0.64;
  tl.to(fin.sq, { y: 0.74, x: 1.16, duration: 0.11, ease: 'power1.out' }, t)
    .to(fin.sq, { y: 1, x: 1, duration: 1.0, ease: 'elastic.out(1, 0.32)' }, t + 0.11)
    .fromTo('.end .word--front .word__in, .end .word--back .word__in', { scale: 1 }, { scale: 1.035, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.out' }, t);
}
const finSpin = new Spin(endHit, { k: 0.009, onTap: () => landFinale(false) });
function frameFinale(S) {
  const W = stage.W, H = stage.H, c = M.chair;
  finSpin.step();
  if (S.inP > 0.8 && fin.armed) { fin.armed = false; landFinale(true); }
  if (S.inP < 0.3 && !fin.armed) { fin.armed = true; gsap.killTweensOf([fin, fin.sq]); fin.drop = 0; fin.ball = 1; }
  const cw = isMobile ? Math.min(W * 0.96, H * 0.46) : Math.min(W * 0.46, H * 0.8);
  const u = cw * (isMobile ? 0.8 : 0.86), el = 0.23 + pointer.sy * 0.05, ground = isMobile ? H * 0.195 + cw * 0.84 : H - 8;
  const yaw = 0.35 + finSpin.angle + fin.yawI + pointer.sx * 0.22;
  c.root.position.set(pointer.sx * 0.04, 0, 0);
  c.root.rotation.set(finSpin.tilt, yaw, 0);
  c.root.scale.set(fin.sq.x, fin.sq.y, fin.sq.x);
  c.seat.scale.y = 1 - (1 - fin.sq.y) * 1.6; c.seat.position.y = 0.19 * (1 - c.seat.scale.y);
  setBall(c.mats, fin.ball);
  c.root.visible = fin.drop > 0.001;
  tmp.x = 0; tmp.y = 0.39; tmp.z = 0;
  const cy = ground - 0.39 * u * Math.cos(el) - (1 - fin.drop) * (ground + 0.6 * u) - fin.hop * H * 0.2;
  stage.cam({ az: 0, el, u, target: tmp, cx: W / 2, cy });
  const sh = M.aChair.shadow, lift = (1 - fin.drop) * 160 + fin.hop * 60 + 26 * (isMobile ? 0.6 : 1);
  sh.mode = 'wall'; sh.color = COLORS[theme].deep; sh.dx = lift; sh.dy = lift * 0.8; sh.off = false;
  sh.clip = { x: endInset, y: endInset, w: W - endInset * 2, h: H - endInset * 2 };
  K(yaw, fin.sq.x, fin.sq.y, fin.ball, fin.drop, fin.hop, el, finSpin.tilt, c.root.position.x);
}

// —— regia: quale scena possiede la tela ——
const SCENES = [
  { id: 'hero', el: $('#hero'), slot: $('#slot-hero'), frame: frameHero },
  { id: 'idea', el: $('#idea'), slot: $('#slot-idea'), frame: frameIdea },
  { id: 'modelli', el: $('#modelli'), slot: $('#slot-modelli'), frame: frameModelli },
  { id: 'materiali', el: $('#materiali'), slot: $('#slot-materiali'), frame: frameMateriali },
  { id: 'misure', el: $('#misure'), slot: $('#slot-misure'), frame: frameMisure },
  { id: 'colori', el: $('#colori'), slot: $('#slot-colori'), frame: frameColori },
  { id: 'finale', el: $('#finale'), slot: $('#slot-finale'), frame: frameFinale },
];
let active = null;
function direct() {
  if (!has3d || document.hidden) return;
  const H = innerHeight;
  let cur = SCENES[SCENES.length - 1];
  for (const sc of SCENES) {
    const r = sc.el.getBoundingClientRect();
    sc.inP = clamp(1 - r.top / H); sc.outP = clamp(1 - r.bottom / H);
    sc.vIn = ease(span(sc.inP, 0.5, 1)); sc.vOut = 1 - ease(span(sc.outP, 0, 0.5)); sc.vis = sc.vIn * sc.vOut;
  }
  for (const sc of SCENES) { if (sc.outP < 0.5) { cur = sc; break; } }
  if (cur !== active) {
    active = cur;
    stage.hideAll();
    cur.slot.appendChild(canvas);
    stage.resize();
    stage.dirty = true;
    M.chair.seat.scale.y = 1; M.chair.seat.position.y = 0;
  }
  stage.resize();
  stage.hideAll();
  sig.length = 0;
  cur.frame(cur);
  let same = !stage.dirty && sig.length === prevSig.length;
  if (same) for (let i = 0; i < sig.length; i++) if (Math.abs(sig[i] - prevSig[i]) > 1e-4) { same = false; break; }
  if (!same) { prevSig = sig.slice(); stage.render(); }
}

// ———————————————————————————— scene DOM (valgono con e senza 3D) ————————————————————————————
const fb = {};
function scenes() {
  heroMeasure();
  endInset = rectOf($('.end .notch--top')).top - rectOf(endStage).top + 1;
  // 1. hero pinned: un giro completo, e la poltrona passa in mezzo alla parola
  progress('#hero', (p) => {
    if (hero.focus > 0.5 && Math.abs(p - (hero.fromP ?? p)) > 0.02) focusOn(null);
    hero.p = p;
    if (fb.hero) fb.hero(p);
  }, { pin: '.hero__stage', start: 'top top', end: () => '+=' + innerHeight * 2.6 });

  // 3. modelli: i fogli scorrono di lato, le sedute corrono di più
  const track = $('#track'), bar = $('#trackBar');
  const models = $$('.model').map((m) => ({ m, o: $('.model__obj', m), speed: parseFloat($('.model__obj', m).dataset.speed) || 1 }));
  if (fb.models) fb.models(models);
  progress('#modelli', (p) => {
    const max = Math.max(0, track.scrollWidth - innerWidth);
    const x = -max * p;
    gsap.set(track, { x });
    gsap.set(bar, { scaleX: 0.1 + 0.9 * p });
    for (const it of models) {
      const c = (it.m.offsetLeft + x + it.m.offsetWidth / 2 - innerWidth / 2) / innerWidth;
      const ox = c * (isMobile ? 46 : 150) * it.speed, oy = Math.abs(c) * 20;
      gsap.set(it.o, { x: ox, y: oy, rotation: has3d ? 0 : c * 7 });
      if (it.sh) gsap.set(it.sh, { x: ox * 0.72, y: oy, rotation: c * 7 });
    }
  }, { pin: '.models__pin', end: () => '+=' + innerHeight * 2.4 });

  // 4. materiali e 5. misure: il progresso guida la scena 3D (o i fogli CSS di riserva)
  progress('#materiali', (p) => { lay.p = p; if (fb.layers) fb.layers(p); }, { pin: '.layers__pin', end: () => '+=' + innerHeight * 2.4 });
  progress('#misure', (p) => { siz.p = p; if (fb.sizes) fb.sizes(p); }, { pin: '.sizes__pin', end: () => '+=' + innerHeight * 2.4 });

  // 6. colori: i tondi rotolano dentro
  if (!reducedMotion) {
    gsap.from('.disc', { xPercent: 90, scale: 0.4, duration: 1.0, ease: 'back.out(1.4)', stagger: 0.12, clearProps: 'transform', scrollTrigger: { trigger: '.colors__row', start: 'top 86%' } });
    gsap.from('.disc__name', { autoAlpha: 0, y: 20, duration: 0.6, stagger: 0.12, delay: 0.5, scrollTrigger: { trigger: '.colors__row', start: 'top 86%' } });
  }
  if (fb.rest) fb.rest();
  wipes();
  ScrollTrigger.sort();
}

// ———————————————————————————— riserva senza WebGL: le immagini della prima versione ————————————————————————————
function fallback() {
  html.classList.remove('has-3d');
  const VIEWS = [['v0', 0], ['v45', 0], ['v90', 0], ['v135', 0], ['v180', 0], ['v135', 1], ['v90', 1], ['v45', 1]];
  const N = VIEWS.length, framesEl = $('#chairFrames'), shadow = $('#chairShadow');
  const frameEls = VIEWS.map(([n, flip]) => {
    const d = document.createElement('div');
    d.className = 'cf' + (flip ? ' cf--flip' : '');
    d.innerHTML = `<span class="tinted" style="--img:url(media/${n}.webp)"><img src="media/${n}.webp" alt="" width="1040" height="900" draggable="false"><i></i></span>`;
    framesEl.appendChild(d);
    return d;
  });
  let sF = 0, uF = 0, cur = -1;
  const show = () => {
    const i = (((sF + uF) % N) + N) % N;
    if (i === cur) return;
    cur = i;
    frameEls.forEach((el, k) => el.classList.toggle('is-on', k === i));
    shadow.style.setProperty('--img', `url(media/${VIEWS[i][0]}.webp)`);
    shadow.classList.toggle('is-flip', !!VIEWS[i][1]);
    if (degEl) degEl.textContent = String(i * 45).padStart(3, '0');
    chairHit.setAttribute('aria-valuenow', i * 45); chairHit.setAttribute('aria-valuetext', i * 45 + ' gradi');
  };
  fb.turn = (n) => { uF += n; show(); };
  {
    let x0 = 0, f0 = 0, drag = false;
    chairHit.addEventListener('pointerdown', (e) => { drag = true; x0 = e.clientX; f0 = uF; });
    chairHit.addEventListener('pointermove', (e) => { if (!drag) return; const n = f0 + Math.round((e.clientX - x0) / (chairHit.offsetWidth / 7)); if (n !== uF) { uF = n; show(); } });
    window.addEventListener('pointerup', () => { drag = false; });
  }
  show();
  const km = isMobile ? 0.5 : 1, st = { scale: 1, lift: 0 };
  const endChair = $('#endChair'), endShadow = $('#endShadow');
  pointer.onFrame((p) => {
    const x = p.sx * 46 * km, y = p.sy * 30 * km, o = (26 + st.lift * 0.5) * (isMobile ? 0.6 : 1);
    chairHit.style.transform = `translate3d(${x.toFixed(2)}px, ${(y - st.lift).toFixed(2)}px, 0) scale(${st.scale.toFixed(4)})`;
    shadow.style.transform = `translate3d(${(o - x * 0.55).toFixed(2)}px, ${(o * 0.8 - y * 0.55).toFixed(2)}px, 0) scale(${st.scale.toFixed(4)})`;
    if (endChair.dataset.in) {
      endChair.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      endShadow.style.transform = `translate3d(${(o - x * 0.55).toFixed(2)}px, ${(o * 0.8 - y * 0.55).toFixed(2)}px, 0)`;
    }
  });
  fb.hero = (p) => {
    sF = Math.min(N, Math.floor(p * (N + 0.6))); show();
    const s = Math.sin(Math.PI * clamp(p));
    st.scale = 1 + 0.07 * s; st.lift = 18 * s;
    gsap.set(wBack, { y: -22 * s }); gsap.set(wFront, { y: 14 * s });
  };
  fb.models = (models) => models.forEach((it) => {
    const sheet = $('.model__sheet', it.m), sh = document.createElement('div');
    sh.className = it.o.className; sh.setAttribute('aria-hidden', 'true');
    const im = $('img', it.o); sh.style.aspectRatio = `${im.getAttribute('width')} / ${im.getAttribute('height')}`;
    sh.appendChild($('.hardshadow', it.o));
    sheet.prepend(sh);
    it.sh = sh;
  });
  const stack = $('#stack'), sheets = $$('.sheet', stack).reverse();
  fb.layers = (p) => {
    const a = ease(span(p, 0.02, 0.4)), g = ease(span(p, 0.18, 0.86)), gap = (isMobile ? 46 : 92) * g;
    stack.style.transform = `translateY(${(isMobile ? 6 : 10) * g}%) rotateX(${(62 * a).toFixed(2)}deg) rotateZ(${(-34 * a).toFixed(2)}deg)`;
    sheets.forEach((s, i) => { s.style.transform = `translateZ(${((3 - i) * gap).toFixed(1)}px)`; });
    stack.style.setProperty('--shx', (26 * g).toFixed(1) + 'px'); stack.style.setProperty('--shy', (34 * g).toFixed(1) + 'px');
    const k = Math.min(3, Math.floor(span(p, 0.12, 0.95) * 4));
    layItems.forEach((li, i) => li.classList.toggle('is-on', p > 0.1 ? i === k : i === 0));
  };
  const plan = $('#plan'), pc = $('#planChair'), pcImg = $('.tinted', pc), pcSh = $('.hardshadow', pc), dims = $$('.dimline', plan);
  fb.sizes = (p) => {
    const pan = isMobile ? ease(span(p, 0.06, 0.42)) : 0, t = ease(span(p, isMobile ? 0.44 : 0.12, 0.88)), rx = 58 * t;
    plan.style.transform = `translateX(${(-pan * 96).toFixed(2)}vw) rotateX(${rx.toFixed(2)}deg) scale(${(1 - 0.06 * t).toFixed(3)})`;
    pcImg.style.transform = `rotateX(${(-rx).toFixed(2)}deg)`; pcImg.style.transformOrigin = '50% 98%';
    pcSh.style.transform = `translate3d(${(4 + 30 * t).toFixed(1)}px, ${(2 - 8 * t).toFixed(1)}px, 0) scaleY(${(1 - 0.25 * t).toFixed(3)}) skewX(${(-18 * t).toFixed(1)}deg)`;
    pcSh.style.opacity = t > 0.02 ? 1 : 0;
    const d = span(p, 0, 0.3);
    dims.forEach((el, i) => { el.style.transform = `scale(${ease(span(d, i * 0.12, i * 0.12 + 0.5)).toFixed(3)})`; });
  };
  fb.rest = () => {
    const obj = $('.idea__obj');
    progress('.idea__lines', (p) => {
      const e = p * 2 - 1;
      gsap.set(obj, { xPercent: -e * (isMobile ? 34 : 62), yPercent: 8 + e * 16, rotation: -e * 14 });
      gsap.set(obj.querySelector('.hardshadow'), { x: 30 - e * 16, y: 26 });
    }, { start: 'top bottom', end: 'bottom top' });
    if (finePointer) $$('.disc').forEach((d) => tilt(d, { max: 14 }));
    const land = () => {
      if (endChair.dataset.in) return;
      if (reducedMotion) { endChair.dataset.in = '1'; return; }
      gsap.timeline({ onComplete: () => { endChair.dataset.in = '1'; } })
        .fromTo(endChair, { y: -innerHeight, rotation: -18, autoAlpha: 1 }, { y: 0, rotation: 0, duration: 0.75, ease: 'power2.in' })
        .fromTo(endShadow, { x: 160, y: 130, autoAlpha: 0 }, { x: 16, y: 12, autoAlpha: 1, duration: 0.75, ease: 'power2.in' }, 0)
        .to(endChair, { scaleY: 0.86, scaleX: 1.08, transformOrigin: '50% 100%', duration: 0.12, ease: 'power1.out' })
        .to(endChair, { scaleY: 1, scaleX: 1, duration: 0.9, ease: 'elastic.out(1, 0.35)' });
    };
    if (!reducedMotion) gsap.set(endChair, { autoAlpha: 0 });
    ScrollTrigger.create({ trigger: '#finale', start: 'top 45%', onEnter: land, onEnterBack: land });
  };
  return Promise.all(['v0', 'v45', 'v90', 'v135', 'v180'].map((n) => preload(`media/${n}.webp`)));
}

// ———————————————————————————— ingresso ————————————————————————————
let introTl = null, ready = false;
function finish() {
  if (ready) return;
  ready = true;
  hero.live = true; hero.drop = 1; hero.ball = 0; hero.introYaw = 0; hero.sq.x = hero.sq.y = 1;
  html.classList.remove('is-loading');
  html.classList.add('is-in', 'is-ready');
  roll.remove();
  if (lenis) lenis.start();
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}
function enter() {
  scenes();
  if (has3d) gsap.ticker.add(direct);
  const white = has3d ? T3.tonesFor(theme).white : null;
  if (reducedMotion) {
    gsap.set(letters, { opacity: 1 });
    gsap.to(roll, { autoAlpha: 0, duration: 0.3 });
    finish();
    return;
  }
  gsap.set(heroUI, { autoAlpha: 0, y: 18 });
  gsap.set(heroFrame, { autoAlpha: 0 });
  html.classList.add('is-in');
  const W = innerWidth, H = innerHeight;
  if (has3d) { T3.setTones(mats.body, white); T3.setTones(mats.seat, white); T3.setTones(mats.dark, white); }
  const tl = introTl = gsap.timeline({ onComplete: finish });
  // anticipo: il tondo si schiaccia; colpo: salta via in alto; assestamento: ricade poltrona dentro la parola
  tl.to(rs, { sy: 0.68, sx: 1.22, duration: 0.18, ease: 'power2.out', onUpdate: applyRoll }, 0)
    .to(rollN, { autoAlpha: 0, duration: 0.14 }, 0.1)
    .to(rs, { x: W / 2, rot: rs.rot - TAU, duration: 0.5, ease: 'power1.inOut', onUpdate: applyRoll }, 0.18)
    .to(rs, { y: -rs.D * 1.6, sy: 1.3, sx: 0.88, duration: 0.5, ease: 'power2.out' }, 0.18)
    .to(heroFrame, { autoAlpha: 1, duration: 0.5, ease: 'power2.out', clearProps: 'opacity,visibility' }, 0.25);
  if (has3d) {
    tl.to(hero, { drop: 1, duration: 0.6, ease: 'power2.in' }, 0.4)
      .to(hero, { ball: 0, duration: 0.75, ease: 'power2.inOut' }, 0.67)
      .fromTo(hero, { introYaw: -TAU }, { introYaw: 0, duration: 2.4, ease: 'power3.out' }, 0.4)
      .to(hero.sq, { y: 0.74, x: 1.16, duration: 0.11, ease: 'power1.out' }, 1.0)
      .to(hero.sq, { y: 1, x: 1, duration: 1.0, ease: 'elastic.out(1, 0.32)' }, 1.11)
      .add(() => paint3d(theme, true), 1.2);
  } else {
    hero.drop = 1;
    tl.from('.chairbox--main, .chairbox--shadow', { y: -H, duration: 0.6, ease: 'power2.in' }, 0.55)
      .fromTo('.chair__frames', { scaleY: 0.8, scaleX: 1.12 }, { scaleY: 1, scaleX: 1, duration: 1, ease: 'elastic.out(1, 0.32)' }, 1.15);
  }
  tl.to(letters, { y: -H * 0.028, duration: 0.13, ease: 'power2.out', stagger: { each: 0.03, from: 'center' }, yoyo: true, repeat: 1 }, 1.0)
    .to(heroUI, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity,visibility' }, 1.7);
  if (load.skip) tl.progress(1);
}
// l'apertura si può saltare: clic o tasto
const skip = () => { if (ready) return; load.skip = true; if (introTl) introTl.progress(1); };
window.addEventListener('pointerdown', skip);
window.addEventListener('keydown', skip);
setTimeout(() => { if (!ready) { if (introTl) introTl.progress(1); else { load.skip = true; } } }, 7800);

// ———————————————————————————— avvio ————————————————————————————
if (want3d) {
  // le immagini di riserva non servono: non vanno scaricate
  $$('.tinted img').forEach((im) => { im.style.aspectRatio = `${im.getAttribute('width')} / ${im.getAttribute('height')}`; im.removeAttribute('src'); });
  fetchCode()
    .then(() => new Promise((r) => requestAnimationFrame(r)))
    .then(() => { if (load.finished) throw new Error('tardi'); build3d(); load.parts.build = 1; })
    .catch(() => {
      // WebGL o moduli non disponibili: si torna alle immagini
      has3d = false;
      $$('.tinted img').forEach((im) => { const s = im.closest('.tinted').style.getPropertyValue('--img').replace(/^url\(|\)$/g, ''); if (s) im.src = s; });
      if (!load.finished) fallback().then(() => { load.parts.code = 1; load.parts.build = 1; });
      else { fallback(); if (fb.rest) fb.rest(); }
    });
} else {
  fallback().then(() => { load.parts.code = 1; load.parts.build = 1; });
}

window.addEventListener('resize', () => { if (ready) { heroMeasure(); endInset = rectOf($('.end .notch--top')).top - rectOf(endStage).top + 1; if (stage) stage.dirty = true; } });
