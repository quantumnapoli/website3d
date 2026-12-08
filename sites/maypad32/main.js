// MAYpad32 — Insert coin. Regia: boot giocabile → title screen → cutscene → Mondo 1 (assembla) → Mondo 2 (boss)
// → Mondo 3 (missioni) → loadout (bundle) → crediti → continue. HUD, trofei, bit nascosti e Konami su tutto il sito.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, scrubVideo, mediaReady,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';
import { sfx } from './game/sfx.js';
import { hud, initBits, initKonami, burst } from './game/hud.js';
import { createBoot } from './game/boot.js';
import { createPong, typeCode } from './game/pong.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const html = document.documentElement;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const center = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

html.classList.add('is-booting');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
const lenis = smoothScroll();
lenis?.stop();
customCursor();
initBits();

// ---------------- audio dall'HUD ----------------
const sfxBtn = $('.hud-sfx');
const syncSfx = () => sfxBtn.setAttribute('aria-pressed', String(sfx.on));
syncSfx();
sfxBtn.addEventListener('click', () => { sfx.set(!sfx.on); syncSfx(); sfx.coin(); });

// ---------------- 0. BOOT: carico reale + Bit catcher ----------------
const boot = createBoot();
const gl = webglAvailable();
if (!gl) noWebGLFallback();

const video = $('.cut-video');
// la cutscene nuova se c'è, altrimenti lo showreel della versione 1
const videoSrc = fetch('media/cutscene.mp4', { method: 'HEAD' })
  .then((r) => (r.ok ? 'cutscene' : 'reel')).catch(() => 'reel')
  .then((name) => {
    if (name === 'reel') { video.poster = 'media/reel-poster.jpg'; video.src = 'media/reel.mp4'; }
    return name;
  });

let glbBytes = 0, glbTotal = 2132756;
const prog = { glb: 0, video: 0, fonts: 0 };
const tick = () => boot.progress(prog.glb * 0.62 + prog.video * 0.26 + prog.fonts * 0.12);

async function fetchGLB() {
  const res = await fetch('media/maypad.glb');
  if (!res.ok) throw new Error('glb');
  glbTotal = Number(res.headers.get('content-length')) || glbTotal;
  if (!res.body || !res.body.getReader) { const b = await res.arrayBuffer(); prog.glb = 1; tick(); return b; }
  const reader = res.body.getReader();
  const chunks = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); glbBytes += value.length;
    prog.glb = Math.min(0.99, glbBytes / glbTotal); tick();
  }
  const out = new Uint8Array(glbBytes);
  let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
  prog.glb = 1; tick();
  return out.buffer;
}

let stage = null, pad = null;
const padReady = (gl ? fetchGLB() : Promise.reject(new Error('no-webgl')))
  .then(async (buf) => {
    stage = createStage({ fov: 30, cameraPosition: [0, 0, 30], exposure: 1.12 });
    const { buildPad } = await import('./game/pad3d.js');
    pad = await buildPad(stage, buf);
    boot.ok(0);
    boot.ok(3);
  })
  .catch(() => { noWebGLFallback(); boot.ok(0, 'OK'); boot.ok(3); });

const fontsReady = (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { prog.fonts = 1; tick(); boot.ok(2); });
const videoReady = videoSrc.then(() => mediaReady(video)).then(() => { prog.video = 1; tick(); boot.ok(1); });
const minTime = new Promise((r) => setTimeout(r, navigator.webdriver ? 0 : 2600));
Promise.race([
  Promise.allSettled([padReady, fontsReady, videoReady, minTime]),
  new Promise((r) => setTimeout(r, 14000)),
]).then(() => boot.ready());

boot.started.then(async ({ score }) => {
  await boot.exit();
  html.classList.remove('is-booting');
  html.classList.add('is-played');
  lenis?.start();
  ScrollTrigger.refresh();
  if (score > 0) hud.add(score * 5);
  hud.achieve('boot', 'Primo avvio: la console è accesa', 100, '▶');
  introTitle();
});

// ---------------- HUD: barra XP, mondo corrente, wipe a pixel tra i mondi ----------------
gsap.to('.hud-xp i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true } });

const wipeCv = $('.wipe');
const wg = wipeCv.getContext('2d');
let wiping = false;
function wipe(label) {
  if (reducedMotion || wiping) return;
  wiping = true;
  sfx.wipe();
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const W = wipeCv.width = Math.round(innerWidth * dpr), H = wipeCv.height = Math.round(innerHeight * dpr);
  const cell = Math.round((isMobile ? 36 : 56) * dpr);
  const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
  const colors = ['#1d3fd6', '#7b2cff', '#ff2bd6', '#07071a'];
  const t0 = performance.now(), dur = 950;
  const max = cols + rows;
  (function f(now) {
    const k = (now - t0) / dur;
    wg.clearRect(0, 0, W, H);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const d = (x + y) / max;
      const cover = k < 0.5 ? clamp01((k * 2 - d * 0.7) * 3.2) : 1 - clamp01(((k - 0.5) * 2 - d * 0.7) * 3.2);
      if (cover <= 0) continue;
      const s = cell * cover;
      wg.fillStyle = colors[(x * 7 + y * 3) % 4];
      wg.fillRect(x * cell + (cell - s) / 2, y * cell + (cell - s) / 2, Math.ceil(s), Math.ceil(s));
    }
    if (k > 0.28 && k < 0.72) {
      wg.font = `${Math.round((isMobile ? 14 : 22) * dpr)}px "Press Start 2P", monospace`;
      wg.textAlign = 'center'; wg.textBaseline = 'middle';
      wg.fillStyle = '#07071a'; wg.fillText(label, W / 2 + 4 * dpr, H / 2 + 4 * dpr);
      wg.fillStyle = '#ffd23f'; wg.fillText(label, W / 2, H / 2);
    }
    if (k < 1) requestAnimationFrame(f); else { wg.clearRect(0, 0, W, H); wiping = false; }
  })(t0);
}

const seen = new Set();
$$('[data-world]').forEach((sec) => {
  const name = sec.dataset.world;
  ScrollTrigger.create({
    trigger: sec, start: 'top 55%', end: 'bottom 45%',
    onToggle: (self) => {
      if (!self.isActive) return;
      hud.world(name);
      if (!seen.has(name) && html.classList.contains('is-played')) {
        seen.add(name);
        hud.add(150);
        if (self.direction > 0 && /^[1-4]-1/.test(name)) wipe(`Mondo ${name}`);
      }
    },
  });
});
ScrollTrigger.create({ trigger: '#title', start: 'top top', end: 'bottom 45%', onToggle: (s) => s.isActive && hud.world('0-0 Titolo') });

// ---------------- 1. TITLE SCREEN ----------------
function introTitle() {
  if (reducedMotion) return;
  gsap.from('.title-logo img', { yPercent: 40, opacity: 0, duration: 0.9, ease: 'steps(8)' });
  gsap.from('.title .kicker, .menu a', { x: -30, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.07, delay: 0.25 });
  gsap.from('.stats li', { y: 30, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.08, delay: 0.5 });
  $$('.stats [data-count]').forEach((b) => {
    const to = Number(b.dataset.count); const o = { v: to === 0 ? 12 : 0 };
    gsap.to(o, { v: to, duration: 1.4, ease: 'power2.out', delay: 0.6, onUpdate: () => { b.textContent = Math.round(o.v); } });
  });
}
autoReveal();

// menu di gioco: ↑ ↓ e Invio mentre il title screen è a schermo
const menu = $$('.menu a');
let sel = 0;
const setSel = (i) => { sel = (i + menu.length) % menu.length; menu.forEach((a, j) => a.classList.toggle('is-sel', j === sel)); };
menu.forEach((a, i) => {
  a.addEventListener('mouseenter', () => { if (sel !== i) { setSel(i); sfx.move(); } });
  a.addEventListener('focus', () => setSel(i));
  a.addEventListener('click', () => sfx.select());
});
window.addEventListener('keydown', (e) => {
  if (!html.classList.contains('is-played') || scrollY > innerHeight * 0.5) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); setSel(sel + (e.key === 'ArrowDown' ? 1 : -1)); sfx.move();
  } else if (e.key === 'Enter' && document.activeElement === document.body) {
    e.preventDefault(); menu[sel].click();
  }
});

// ---------------- canvas 3D: acceso solo nel title screen e nel Mondo 1 ----------------
const glCv = $('#gl');
const lvl = $('#assembla');
let lvlActive = false;
const lvlSt = ScrollTrigger.create({
  trigger: lvl, start: 'top top', end: 'bottom bottom',
  onToggle: (s) => { lvlActive = s.isActive; },
});
gsap.ticker.add(() => {
  if (!stage) return;
  const titleIn = scrollY < innerHeight * 1.05;
  const on = titleIn || lvlActive;
  glCv.style.visibility = on ? 'visible' : 'hidden';
  stage.setActive(on);
  if (pad) {
    pad.lvlOn = lvlActive && !titleIn;
    pad.lvl = lvlSt.progress;
    pad.hero = clamp01(1 - scrollY / (innerHeight * 0.9));
  }
});

// ---------------- 2. CUTSCENE ----------------
const cut = $('#cutscene');
const subs = $$('.cut-subs li');
const bars = $$('.cut-bars i');
videoSrc.then(() => { if (!reducedMotion) scrubVideo(video, cut, { start: 'top top', end: 'bottom bottom' }); });
gsap.fromTo(bars, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: cut, start: 'top 80%', end: 'top top', scrub: true } });
gsap.fromTo(video, { scale: 1.25 }, { scale: 1.02, ease: 'none', scrollTrigger: { trigger: cut, start: 'top top', end: 'bottom bottom', scrub: true } });
let subI = -1;
ScrollTrigger.create({
  trigger: cut, start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => {
    const i = s.progress < 0.04 ? -1 : Math.min(subs.length - 1, Math.floor(s.progress * subs.length));
    if (i === subI) return;
    subI = i;
    subs.forEach((li, j) => {
      gsap.to(li, { opacity: j === i ? 1 : 0, y: j === i ? 0 : 14, duration: 0.35, ease: 'steps(5)', overwrite: true });
    });
    if (i >= 0) sfx.tick();
  },
});
$('.cut-skip').addEventListener('click', () => { sfx.select(); hud.add(10); });

// ---------------- 3. MONDO 1: assembla ----------------
const items = $$('.item');
const lvlCount = $('.lvl-count b');
const lvlBar = $$('.lvl-bar i');
const ITEM_AT = [0.17, 0.39, 0.61, 0.82];
let itemI = -2;
ScrollTrigger.create({
  trigger: lvl, start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => {
    let i = -1;
    ITEM_AT.forEach((v, j) => { if (s.progress >= v) i = j; });
    if (i === itemI) return;
    const up = i > itemI;
    itemI = i;
    items.forEach((it, j) => gsap.to(it, { autoAlpha: j === i ? 1 : 0, y: j === i ? 0 : 30, duration: 0.4, ease: 'power3.out', overwrite: true }));
    lvlCount.textContent = String(Math.max(0, Math.min(3, i + 1)));
    lvlBar.forEach((b, j) => b.classList.toggle('on', j <= Math.min(2, i)));
    if (up && i >= 0 && html.classList.contains('is-played')) {
      if (i < 3) { sfx.item(); hud.add(150, center(items[i])); }
      else { sfx.power(); hud.achieve('assembled', 'Console assemblata: tre livelli, zero fili', 500, '3/3'); }
    }
  },
});

// ---------------- 4. MONDO 2: boss ----------------
const vs = $('.vs');
const handle = $('.vs-handle');
const hpBar = $('.boss-hp-bar i');
const hpN = $('.boss-hp-n');
let pos = 88, lastHit = 88, ko = false, dragging = false;
function setPos(v) {
  if (ko) return;
  pos = Math.max(0, Math.min(100, v));
  vs.style.setProperty('--pos', `${pos}%`);
  const hp = Math.round(pos);
  hpBar.style.transform = `scaleX(${pos / 100})`;
  hpN.textContent = String(hp);
  handle.setAttribute('aria-valuenow', String(hp));
  handle.setAttribute('aria-valuetext', `Groviglio al ${hp}%`);
  if (lastHit - pos >= 10) {
    lastHit = Math.ceil(pos / 10) * 10;
    sfx.hit();
    hud.add(20);
    gsap.fromTo(vs, { x: -6 }, { x: 0, duration: 0.25, ease: 'elastic.out(1, .3)' });
  }
  if (pos <= 3) {
    ko = true;
    vs.classList.add('is-ko');
    sfx.ko();
    const c = center(vs); burst(c.x, c.y, 50);
    hud.achieve('boss', 'Boss sconfitto: zero fili', 500, 'KO');
  }
}
setPos(88);
const fromEvt = (e) => { const r = vs.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
vs.addEventListener('pointerdown', (e) => { dragging = true; vs.setPointerCapture(e.pointerId); setPos(fromEvt(e)); });
vs.addEventListener('pointermove', (e) => { if (dragging) setPos(fromEvt(e)); });
vs.addEventListener('pointerup', () => { dragging = false; });
vs.addEventListener('pointercancel', () => { dragging = false; });
handle.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setPos(pos - 5); }
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setPos(pos + 5); }
  if (e.key === 'Home') { e.preventDefault(); setPos(0); }
});
gsap.from('.perks li', { y: 50, opacity: 0, stagger: 0.12, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.perks', start: 'top 85%' } });

// ---------------- 5. MONDO 3: missioni ----------------
const term = $('.term-code');
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { typeCode(term, reducedMotion); o.disconnect(); } }, { threshold: 0.3 }).observe(term);
createPong($('.pong canvas'), {
  onPoint: (n) => { const c = center($('.pong canvas')); hud.add(25 * n, { x: c.x, y: c.y - 60 }); },
  onMiss: () => hud.hurt(center($('.pong canvas'))),
  onWin: () => hud.achieve('pong', 'Missione 01 compiuta: rally da 3', 400, 'C'),
});
$$('.quest').forEach((q, i) => {
  gsap.from(q, { x: i % 2 ? 80 : -80, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: q, start: 'top 82%' } });
});
gsap.fromTo('.map-path path', { strokeDashoffset: 0 }, { strokeDashoffset: -240, ease: 'none', scrollTrigger: { trigger: '.map', start: 'top bottom', end: 'bottom top', scrub: true } });

// ---------------- 6. LOADOUT ----------------
const BUNDLES = [
  { name: 'MAYPAD', lv: 'LV.1', tier: 0, badge: 'Promo Maker Faire', price: 20, img: 'media/official/bundle-maypad.webp', alt: 'MAYPAD: la breadboard a forma di joypad, con joystick e quattro pulsanti', lines: ['Solo la breadboard joypad', 'Collegamenti già sulla scheda'], slots: [1, 0, 0] },
  { name: 'MAYPAD + LCD', lv: 'LV.2', tier: 1, badge: '★ Popular', price: 40, img: 'media/official/bundle-maypad-lcd.webp', alt: 'MAYPAD + LCD: la scheda con il display LCD montato', lines: ['Scheda MAYPAD', 'Display LCD incluso'], slots: [1, 1, 0] },
  { name: 'MAYPAD FULL', lv: 'LV.3', tier: 2, badge: '★ Popular', price: 60, img: 'media/official/bundle-maypad-full.webp', alt: 'MAYPAD FULL: builder pack completo con scheda, display, moduli e scocca', lines: ['Builder pack completo', 'Tutti i moduli inclusi'], slots: [1, 1, 1] },
];
const card = $('.card');
const cardImg = $('.card-img');
const tiles = $$('.sel-tile');
const slots = $$('.slot');
const coinsN = $('.coins-n');
let pick = 1, coinV = { v: 40 }, prevSlots = BUNDLES[1].slots;
function setPick(i, silent) {
  pick = (i + BUNDLES.length) % BUNDLES.length;
  const b = BUNDLES[pick];
  tiles.forEach((t, j) => t.setAttribute('aria-checked', String(j === pick)));
  card.dataset.tier = String(b.tier);
  $('.card-badge').textContent = b.badge;
  $('.card-lv').textContent = b.lv;
  $('.card-name').textContent = b.name;
  $('.card-lines').innerHTML = b.lines.map((l) => `<li>${l}</li>`).join('');
  if (!silent && !reducedMotion) {
    gsap.fromTo(cardImg, { x: 80, opacity: 0, scale: 0.9 }, { x: 0, opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(1.6)' });
    gsap.fromTo(card, { '--ry': '-14deg' }, { '--ry': '0deg', duration: 0.6, ease: 'elastic.out(1, .5)' });
  }
  cardImg.src = b.img; cardImg.alt = b.alt;
  slots.forEach((s, j) => {
    s.classList.toggle('is-on', !!b.slots[j]);
    s.classList.remove('is-new');
    if (b.slots[j] && !prevSlots[j] && !silent) { void s.offsetWidth; s.classList.add('is-new'); }
  });
  prevSlots = b.slots;
  gsap.to(coinV, { v: b.price, duration: silent ? 0 : 0.6, ease: 'steps(12)', onUpdate: () => { coinsN.textContent = `€ ${Math.round(coinV.v)}`; } });
  $('.ready-name').textContent = b.name;
  $('.ready-price').textContent = `€ ${b.price} + IVA`;
  $('.ready-img').src = b.img;
  if (!silent) sfx.select();
}
setPick(1, true);
tiles.forEach((t, j) => t.addEventListener('click', () => setPick(j)));
$('.arena-nav--prev').addEventListener('click', () => setPick(pick - 1));
$('.arena-nav--next').addEventListener('click', () => setPick(pick + 1));

// tilt olografico della carta (mouse) e swipe (dito)
card.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const r = card.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  card.style.setProperty('--mx', `${x * 100}%`); card.style.setProperty('--my', `${y * 100}%`);
  card.style.setProperty('--ry', `${(x - 0.5) * 16}deg`); card.style.setProperty('--rx', `${(0.5 - y) * 12}deg`);
});
card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
let sx = null;
card.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') sx = e.clientX; });
card.addEventListener('pointerup', (e) => {
  if (sx == null) return;
  const d = e.clientX - sx; sx = null;
  if (Math.abs(d) > 40) setPick(pick + (d < 0 ? 1 : -1));
});
// sul telefono la carta segue l'inclinazione dello scroll
if (!matchMedia('(pointer: fine)').matches && !reducedMotion) {
  gsap.fromTo(card, { '--rx': '10deg' }, { '--rx': '-6deg', ease: 'none', scrollTrigger: { trigger: '.arena', start: 'top bottom', end: 'bottom top', scrub: true } });
}

const shop = $('#loadout');
let shopIn = false;
new IntersectionObserver(([e]) => { shopIn = e.intersectionRatio > 0.35; }, { threshold: [0, 0.35, 0.6] }).observe(shop);

// Player 1 ready
const ready = $('.ready');
const fx = $('.ready-fx');
let fxRaf = 0;
function confetti() {
  const g = fx.getContext('2d');
  const W = fx.width = innerWidth, H = fx.height = innerHeight;
  const cols = ['#22e4ff', '#ff2bd6', '#ffd23f', '#7b2cff', '#5dff9b'];
  const P = Array.from({ length: reducedMotion ? 30 : (isMobile ? 90 : 180) }, () => ({
    x: W / 2, y: H / 2, vx: (Math.random() - 0.5) * 22, vy: -Math.random() * 18 - 4, s: 6 + Math.random() * 8, c: cols[Math.floor(Math.random() * 5)],
  }));
  const t0 = performance.now();
  cancelAnimationFrame(fxRaf);
  (function f(now) {
    g.clearRect(0, 0, W, H);
    for (const p of P) { p.vy += 0.5; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; g.fillStyle = p.c; g.fillRect(p.x | 0, p.y | 0, p.s, p.s); }
    if (now - t0 < 3500) fxRaf = requestAnimationFrame(f); else g.clearRect(0, 0, W, H);
  })(t0);
}
let lastFocus = null;
function openReady() {
  lastFocus = document.activeElement;
  ready.hidden = false;
  lenis?.stop();
  sfx.fanfare();
  confetti();
  if (!reducedMotion) {
    gsap.fromTo('.ready-h', { scale: 3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(2)' });
    gsap.fromTo('.ready-img', { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: 0.2, ease: 'power3.out' });
    gsap.fromTo('.ready-sum, .ready-go, .ready-back', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, delay: 0.45, stagger: 0.08 });
  }
  hud.achieve('loadout', `Loadout scelto: ${BUNDLES[pick].name}`, 500, '$');
  $('.ready-go').focus();
}
function closeReady() {
  ready.hidden = true;
  cancelAnimationFrame(fxRaf);
  lenis?.start();
  (lastFocus || $('.go')).focus();
}
$('.go').addEventListener('click', openReady);
$('.ready-back').addEventListener('click', closeReady);
$('.ready-go').addEventListener('click', () => { sfx.coin(); hud.add(1000); });
ready.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeReady();
  if (e.key === 'Tab') {   // il focus resta dentro l'overlay
    const f = [$('.ready-go'), $('.ready-back')];
    const i = f.indexOf(document.activeElement);
    e.preventDefault();
    f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  }
});
let vsIn = false, lastKey = '';
new IntersectionObserver(([e]) => { vsIn = e.isIntersecting; }).observe(vs);
window.addEventListener('keydown', (e) => {
  const prev = lastKey; lastKey = e.key.toLowerCase();
  if (!shopIn || !ready.hidden) return;
  const tag = document.activeElement?.tagName;
  if (vsIn && e.target.closest?.('.vs')) return;
  if (e.key.toLowerCase() === 'a' && prev === 'b') return;   // fine del Konami code, non una scelta
  if (e.key === 'ArrowLeft') { e.preventDefault(); setPick(pick - 1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); setPick(pick + 1); }
  else if ((e.key === 'Enter' && tag !== 'A' && tag !== 'BUTTON') || e.key.toLowerCase() === 'a') { e.preventDefault(); openReady(); }
});

// ---------------- 7. CREDITI ----------------
const roll = $('.roll');
const faces = $$('.px-face').map((cv) => {
  const img = new Image(); img.src = cv.dataset.src; img.decoding = 'async';
  const off = document.createElement('canvas');
  return { cv, img, off, px: -1 };
});
function drawFace(f, px) {
  if (!f.img.complete || !f.img.naturalWidth || f.px === px) return;
  f.px = px;
  const S = f.cv.width;
  const n = Math.max(4, Math.round(S / px));
  f.off.width = n; f.off.height = n;
  const og = f.off.getContext('2d');
  const s = Math.min(f.img.naturalWidth, f.img.naturalHeight);
  og.drawImage(f.img, (f.img.naturalWidth - s) / 2, (f.img.naturalHeight - s) / 2, s, s, 0, 0, n, n);
  const g = f.cv.getContext('2d');
  g.imageSmoothingEnabled = px <= 1.5;
  g.drawImage(f.off, 0, 0, S, S);
}
ScrollTrigger.create({
  trigger: '#crediti', start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => {
    const dist = roll.offsetHeight - innerHeight * 0.85;
    roll.style.transform = `translate3d(0, ${-s.progress * dist}px, 0)`;
    faces.forEach((f) => {
      const r = f.cv.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - innerHeight / 2) / (innerHeight * 0.45);
      drawFace(f, Math.round(1 + clamp01(d - 0.15) * 20));
    });
    if (s.progress > 0.92) hud.achieve('credits', 'Hai visto i titoli di coda', 200, '♪');
  },
});
faces.forEach((f) => f.img.addEventListener('load', () => drawFace(f, 20)));

// ---------------- 8. CONTINUE? ----------------
const contN = $('.cont-n');
const contOver = $('.cont-over');
const contScore = $('.cont-score');
let countT = 0, count = 9;
function stopCount() { clearInterval(countT); countT = 0; }
function startCount() {
  stopCount();
  count = 9; contN.textContent = '9'; contOver.textContent = '';
  contScore.textContent = String(hud.state.score).padStart(6, '0');
  countT = setInterval(() => {
    count -= 1;
    contN.textContent = String(count);
    sfx.tick();
    if (!reducedMotion) gsap.fromTo(contN, { scale: 1.3 }, { scale: 1, duration: 0.4, ease: 'steps(4)' });
    if (count <= 0) {
      stopCount();
      contN.textContent = '0';
      contOver.textContent = 'Game over · inserisci un gettone o rigioca dal titolo';
      sfx.over();
    }
  }, 1000);
}
new IntersectionObserver(([e]) => { if (e.isIntersecting) startCount(); else stopCount(); }, { threshold: 0.5 }).observe($('#continue'));
hud.onChange(() => { contScore.textContent = String(hud.state.score).padStart(6, '0'); });
$('.coin').addEventListener('click', () => { sfx.coin(); hud.add(100); });
$('.cont-again').addEventListener('click', () => { sfx.start(); });

// ---------------- Konami ----------------
initKonami((on) => { if (pad) pad.god = on; });

// riferimenti per il debug in console
window.maypad = { hud, sfx, THREE };
