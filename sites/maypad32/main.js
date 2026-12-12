// MAYpad32 — Insert coin. Regia: boot giocabile → title screen → cutscene → Mondo 1 (assembla) → Mondo 2 (boss)
// → Mondo 3 (missioni) → loadout (bundle) → crediti → continue. HUD, trofei, bit nascosti e Konami su tutto il sito.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, scrubVideo, mediaReady,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';
import { sfx } from './game/sfx.js';
import { hud, initBits, initKonami, burst } from './game/hud.js';
import { createBoot } from './game/boot.js';
import { createPong, typeCode, bindTweaks } from './game/pong.js';
import { createWires } from './game/wires.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const html = document.documentElement;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const GLYPHS = '01<>/#$%&*+=?ABCDEF';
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
const musBtn = $('.hud-mus');
musBtn.addEventListener('click', () => {
  sfx.setMusic(!sfx.music);
  musBtn.setAttribute('aria-pressed', String(sfx.music));
  if (sfx.music) hud.achieve('music', 'Colonna sonora accesa', 50, '♪');
});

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

let stage = null, pad = null, glowFx = null;
const padReady = (gl ? fetchGLB() : Promise.reject(new Error('no-webgl')))
  .then(async (buf) => {
    stage = createStage({ fov: 30, cameraPosition: [0, 0, 30], exposure: 1.12 });
    const { buildPad } = await import('./game/pad3d.js');
    // bloom e CRT sul 3D: su desktop (sul telefono costa troppa GPU)
    if (!isMobile && !location.search.includes("noglow")) { const { addGlow } = await import('./game/glow.js'); glowFx = addGlow(stage); }
    let kills = 0;
    pad = await buildPad(stage, buf, {
      onGame: (type, pts) => {
        if (type === 'kill') { sfx.hit(); hud.add(pts); kills += 1; if (kills === 10) hud.achieve('blaster', 'Bug blaster: 10 bug abbattuti sullo schermo 3D', 300, '✦'); }
        else if (type === 'bit') { sfx.bit(); hud.add(pts); }
        else if (type === 'hurt') sfx.hurt();
      },
      onPress: (kind) => {
        if (kind === 'btn') sfx.laser();
        else if (kind === 'lr') sfx.dash();
        else if (kind === 'spin') hud.achieve('spin', 'Hai preso in mano la console', 100, '⟲');
        if (kind !== 'spin') hud.achieve('press', 'Primo tasto premuto: la console risponde', 100, 'A');
      },
    });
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

const intro3d = { v: 0 };   // opacità d'ingresso del canvas 3D
boot.started.then(async ({ score }) => {
  // la foto vola nella console 3D (solo se il 3D c'è)
  // la console 3D resta spenta finché la foto non atterra: niente due console sovrapposte
  await boot.exit(pad ? () => $('.title-pad').getBoundingClientRect() : null, () => {
    gsap.to(intro3d, { v: 1, duration: 0.18, ease: 'power1.out' });
    if (pad && !reducedMotion) gsap.fromTo(pad, { pop: 0.82 }, { pop: 1, duration: 0.7, ease: 'back.out(2.6)' });
  });
  if (intro3d.v === 0) intro3d.v = 1;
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
// lvlSt dà l'avanzamento dell'assemblaggio (finché il pannello è fermo); il 3D però resta acceso
// anche mentre il pannello esce dallo schermo (all'ingresso a progresso 0 non c'è ancora niente da vedere)
const lvlSt = ScrollTrigger.create({ trigger: lvl, start: 'top top', end: 'bottom bottom' });
ScrollTrigger.create({
  trigger: lvl, start: 'top top', end: 'bottom top',
  onToggle: (s) => { lvlActive = s.isActive; },
});
// la console si stacca dal titolo mentre il testo scorre via, poi la camera si tuffa nello schermo
// e lo schermo diventa la cutscene (il tuffo occupa i primi DIVE × viewport della cutscene)
const titleEl = $('#title');
const DIVE = 0.7;
const diving = !reducedMotion;
// la console passa sopra la pagina appena si comincia a scorrere (sempre sopra, mai a metà strada),
// e il suggerimento dei tasti sotto di lei sparisce prima del sorpasso
const LIFT_AT = 0.03;
if (diving) {
  gsap.to('.pad-hint', {
    autoAlpha: 0, y: 14, ease: 'none',
    scrollTrigger: { trigger: '#title', start: 'top top', end: () => `+=${innerHeight * LIFT_AT}`, scrub: true },
  });
}
let glState = '';
gsap.ticker.add(() => {
  if (!stage) return;
  const T = titleEl.offsetHeight, vh = innerHeight, y = scrollY;
  const diveEnd = diving ? T + vh * DIVE : vh * 1.05;
  const titleIn = y < diveEnd;
  const on = titleIn || lvlActive;
  const dv = diving ? clamp01((y - T) / (vh * DIVE)) : 0;
  const lift = diving && titleIn && y > vh * LIFT_AT;
  const st = `${on ? 1 : 0}${lift ? 1 : 0}`;
  if (st !== glState) {
    glState = st;
    glCv.style.visibility = on ? 'visible' : 'hidden';
    glCv.classList.toggle('is-lift', lift);
  }
  glCv.style.opacity = String(intro3d.v * (titleIn ? 1 - smoothstep(0.86, 1, dv) : 1));
  // durante il tuffo la cutscene resta al buio: compare solo quando lo schermo 3D copre tutto
  if (diving) video.style.opacity = String(smoothstep(0.8, 0.97, dv));
  stage.setActive(on);
  if (pad) {
    pad.active = on;
    pad.lvlOn = lvlActive && !titleIn;
    pad.lvl = lvlSt.progress;
    pad.hero = clamp01(1 - y / (vh * 0.9));
    pad.float = diving ? clamp01(y / T) : 0;
    pad.dive = dv;
  }
  if (glowFx) {
    glowFx.strength = titleIn ? 0.8 * (1 - smoothstep(0.25, 0.8, dv)) : 0.8;
    // qualità adattiva: se nei primi frame col 3D acceso la macchina non regge, il bloom si spegne
    const now = performance.now();
    if (on && glowFx.on && !glowProbe.done) {
      if (glowProbe.last) { const d = now - glowProbe.last; if (d < 250) glowProbe.ms.push(d); }
      if (glowProbe.ms.length >= 90) {
        const sorted = [...glowProbe.ms].sort((a, b) => a - b);
        const med = sorted[Math.floor(sorted.length / 2)];
        glowProbe.done = true;
        if (med > 22) glowFx.on = false;
      }
    }
    glowProbe.last = on ? now : 0;
  }
});
const glowProbe = { ms: [], last: 0, done: false };
function smoothstep(a, b, x) { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }

// tastiera della console: ← → joystick, Spazio / Z / X spara (A-B-C-D), Q / E dorsali. Solo nel title screen.
const consoleKeys = { ' ': 0, z: 1, x: 2, c: 3 };
const held = new Set();
const inTitle = () => html.classList.contains('is-played') && scrollY < innerHeight * 0.45 && ready.hidden;
window.addEventListener('keydown', (e) => {
  if (!pad || !inTitle() || e.target.closest?.('input, textarea, [role="slider"]')) return;
  const k = e.key.toLowerCase();
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault(); held.add(e.key);
    pad.joy((held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0));
  } else if (k in consoleKeys && !e.repeat) {
    if (k === ' ' && e.target.closest?.('a, button')) return;
    e.preventDefault(); pad.btn(consoleKeys[k]);
  } else if ((k === 'q' || k === 'e') && !e.repeat) {
    pad.lr(k === 'q' ? 0 : 1);
  }
});
window.addEventListener('keyup', (e) => {
  if (!pad || !held.has(e.key)) return;
  held.delete(e.key);
  pad.joy((held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0));
});

// ---------------- 2. CUTSCENE ----------------
const cut = $('#cutscene');
const subs = $$('.cut-subs li');
const bars = $$('.cut-bars i');
const cutStart = () => (diving ? `top+=${Math.round(innerHeight * DIVE)} top` : 'top top');
videoSrc.then(() => { if (!reducedMotion) scrubVideo(video, cut, { start: cutStart, end: 'bottom bottom' }); });
gsap.fromTo(bars, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: cut, start: 'top 80%', end: 'top top', scrub: true } });
gsap.fromTo(video, { scale: 1.25 }, { scale: 1.02, ease: 'none', scrollTrigger: { trigger: cut, start: cutStart, end: 'bottom bottom', scrub: true } });
let subI = -1;
ScrollTrigger.create({
  trigger: cut, start: cutStart, end: 'bottom bottom',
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

// ---------------- 4. MONDO 2: boss, taglia i fili ----------------
const wiresBox = $('.wires');
const hpBar = $('.boss-hp-bar i');
const hpN = $('.boss-hp-n');
const wiresLive = $('.wires-live');
const WIRES = isMobile ? 9 : 12;
const wires = createWires($('.wires-cv'), {
  count: WIRES,
  reduced: reducedMotion,
  onCut: (left, total, x, y) => {
    const r = wiresBox.getBoundingClientRect();
    hpBar.style.transform = `scaleX(${left / total})`;
    hpN.textContent = String(left);
    wiresLive.textContent = `Filo tagliato: ne restano ${left}`;
    sfx.cut();
    hud.add(40, { x: r.left + x, y: r.top + y - 20 });
    if (!reducedMotion) gsap.fromTo(wiresBox, { x: -5 }, { x: 0, duration: 0.25, ease: 'elastic.out(1, .3)' });
  },
  onKO: () => {
    wiresBox.classList.add('is-ko');
    sfx.ko();
    const c = center(wiresBox); burst(c.x, c.y, 50);
    wiresLive.textContent = 'K.O.: zero fili, resta la scheda';
    hud.achieve('boss', 'Boss sconfitto: zero fili', 500, 'KO');
  },
});
$('.wires-cut').addEventListener('click', () => wires.cutOne());
$('.wires-again').addEventListener('click', () => {
  wiresBox.classList.remove('is-ko');
  wires.reset();
  hpBar.style.transform = 'scaleX(1)'; hpN.textContent = String(WIRES);
  sfx.select();
});
hpN.textContent = String(WIRES);
gsap.from('.perks li', { y: 50, opacity: 0, stagger: 0.12, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.perks', start: 'top 85%' } });

// ---------------- 5. MONDO 3: missioni (tre livelli giocabili) ----------------
const TAU = Math.PI * 2;
// card impilate (sul modello di 001 card_stack del catalogo): su desktop ogni missione resta sticky,
// la successiva la copre e quella sotto arretra e si scurisce, legata allo scroll
const misCards = $$('.mis');
// aggancio: sotto l'HUD; se la card è più alta dello schermo, più in alto (top negativo) così si vede tutta prima di essere coperta
const stackTop = (c) => Math.min($('.hud').offsetHeight + 14, window.innerHeight - c.offsetHeight - 16);
gsap.matchMedia().add('(min-width: 1024px)', () => {
  const setTops = () => misCards.forEach((c) => c.style.setProperty('--st', `${stackTop(c)}px`));
  setTops();
  ScrollTrigger.addEventListener('refreshInit', setTops);
  // se una card cambia altezza (font, canvas, finestra) si ricalcola l'aggancio
  let rT = 0;
  const ro = new ResizeObserver(() => { setTops(); clearTimeout(rT); rT = setTimeout(() => ScrollTrigger.refresh(), 200); });
  misCards.forEach((c) => ro.observe(c));
  misCards.slice(0, -1).forEach((c, i) => {
    gsap.to($('.mis-in', c), {
      scale: 0.92, '--shade': 0.62, ease: 'none',
      scrollTrigger: { trigger: misCards[i + 1], start: 'top bottom', end: () => `top ${stackTop(misCards[i + 1])}px`, scrub: true },
    });
  });
  return () => { ro.disconnect(); ScrollTrigger.removeEventListener('refreshInit', setTops); misCards.forEach((c) => c.style.removeProperty('--st')); };
});
misCards.forEach((c) => {
  if (reducedMotion) return;
  gsap.from([$('.mis-bar', c), ...$$('.mis-copy > *', c), $('.mis-stage', c)], {
    y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.06, scrollTrigger: { trigger: c, start: 'top 80%' },
  });
});

// Missione 01: drone visto dall'alto, guidato dallo stick del mini pad o con un tocco sul campo
(() => {
  const cv = $('.fly'); const g = cv.getContext('2d');
  const stick = $('.mp-stick'); const knob = $('i', stick);
  const tmVel = $('[data-tm="vel"]'); const tmCp = $('[data-tm="cp"]'); const st = $('[data-st="drone"]');
  const d = { x: 0, y: 0, vx: 0, vy: 0, a: -Math.PI / 2, rot: 0, boost: 0 };
  const input = { x: 0, y: 0 }; const trail = [];
  // città vista dall'alto: strade ed edifici in coordinate relative al campo
  const BLOCKS = [[0.06, 0.08, 0.16, 0.2], [0.28, 0.1, 0.1, 0.12], [0.66, 0.06, 0.12, 0.24], [0.84, 0.1, 0.1, 0.12],
    [0.08, 0.58, 0.12, 0.14], [0.26, 0.66, 0.14, 0.2], [0.68, 0.6, 0.18, 0.14], [0.88, 0.62, 0.08, 0.26]];
  let W = 0, H = 0, dpr = 1, k = 1, vign = null, target = null, lastUser = -1e9, cps = 0, cp = null, running = false, last = 0, tmT = 0;
  const home = () => ({ x: W * 0.5, y: H * 0.8 });
  function resize() {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const kx = W ? r.width / W : 0, ky = H ? r.height / H : 0;
    W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    k = Math.max(1, Math.min(1.8, Math.min(W, H) / 340));
    vign = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    vign.addColorStop(0, 'rgba(4, 8, 24, 0)'); vign.addColorStop(1, 'rgba(4, 8, 24, .7)');
    if (kx) { d.x *= kx; d.y *= ky; if (cp) { cp.x *= kx; cp.y *= ky; } } else { Object.assign(d, home()); spawn(); }
    draw(performance.now());
  }
  function spawn() {
    let p, n = 0;
    do { p = { x: 40 + Math.random() * (W - 80), y: 40 + Math.random() * (H - 80) }; n += 1; } while (n < 30 && Math.hypot(p.x - d.x, p.y - d.y) < Math.min(W, H) * 0.4);
    cp = { ...p, t: 0 };
  }
  const user = (now) => { lastUser = now; };
  function collect() {
    cps += 1;
    const r = cv.getBoundingClientRect();
    hud.add(50, { x: r.left + cp.x, y: r.top + cp.y - 30 });
    burst(r.left + cp.x, r.top + cp.y, 14);
    sfx.coin();
    st.textContent = `${Math.min(cps, 3)}/3`; tmCp.textContent = `${Math.min(cps, 3)}/3`;
    if (cps === 3) hud.achieve('drone', 'Missione 01: tre checkpoint in volo', 200, 'CP');
    spawn();
  }
  function step(dt, now) {
    let ax = input.x, ay = input.y;
    const pilot = now - lastUser < 3500;
    if (target) {
      const dx = target.x - d.x, dy = target.y - d.y, L = Math.hypot(dx, dy);
      if (L < 10) target = null; else { const k = Math.min(1, L / 70); ax = (dx / L) * k; ay = (dy / L) * k; }
    } else if (!pilot && !reducedMotion) {
      // pilota automatico: un otto lento sul campo finché nessuno tocca i comandi (non raccoglie checkpoint)
      const s = now / 2600, px = W * (0.5 + 0.32 * Math.sin(s)), py = H * (0.5 + 0.24 * Math.sin(2 * s));
      const dx = px - d.x, dy = py - d.y, L = Math.hypot(dx, dy) || 1, k = Math.min(1, L / 90) * 0.55;
      ax = (dx / L) * k; ay = (dy / L) * k;
    }
    const acc = 950 * k * (1 + d.boost * 1.4);
    d.vx += ax * acc * dt; d.vy += ay * acc * dt;
    const damp = Math.pow(0.04, dt); d.vx *= damp; d.vy *= damp;
    d.x += d.vx * dt; d.y += d.vy * dt;
    const m = 22 * k;
    if (d.x < m || d.x > W - m) { d.vx *= -0.6; d.x = Math.max(m, Math.min(W - m, d.x)); }
    if (d.y < m || d.y > H - m) { d.vy *= -0.6; d.y = Math.max(m, Math.min(H - m, d.y)); }
    const sp = Math.hypot(d.vx, d.vy);
    if (sp > 24) { let da = Math.atan2(d.vy, d.vx) - d.a; da = Math.atan2(Math.sin(da), Math.cos(da)); d.a += da * Math.min(1, dt * 6); }
    d.rot += dt * (28 + sp * 0.08);
    trail.push({ x: d.x, y: d.y }); if (trail.length > 26) trail.shift();
    if (cp) { cp.t += dt; if (pilot && Math.hypot(cp.x - d.x, cp.y - d.y) < 28 * k) collect(); }
    if (now - tmT > 120) { tmT = now; tmVel.textContent = String(Math.round(sp / (8 * k))); }
  }
  function draw(now) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    // strade (una orizzontale e una verticale con la mezzeria tratteggiata), griglia, edifici
    const ry = H * 0.44, rx = W * 0.5, rw = 34 * k;
    g.fillStyle = '#0b1230'; g.fillRect(0, ry - rw / 2, W, rw); g.fillRect(rx - rw / 2, 0, rw, H);
    g.strokeStyle = 'rgba(255, 210, 63, .35)'; g.lineWidth = 2; g.setLineDash([10, 12]); g.beginPath();
    g.moveTo(0, ry); g.lineTo(W, ry); g.moveTo(rx, 0); g.lineTo(rx, H); g.stroke(); g.setLineDash([]);
    g.strokeStyle = 'rgba(34, 228, 255, .07)'; g.lineWidth = 1; g.beginPath();
    for (let x = 16; x < W; x += 32) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); }
    for (let y = 16; y < H; y += 32) { g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); }
    g.stroke();
    BLOCKS.forEach(([bx, by, bw, bh]) => {
      const x = bx * W, y = by * H, w = bw * W, hh = bh * H;
      g.fillStyle = 'rgba(0, 0, 0, .5)'; g.fillRect(x + 6 * k, y + 8 * k, w, hh);
      g.fillStyle = '#121a44'; g.fillRect(x, y, w, hh);
      g.strokeStyle = 'rgba(34, 228, 255, .3)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, hh - 2);
      g.fillStyle = 'rgba(34, 228, 255, .12)'; g.fillRect(x + w * 0.2, y + hh * 0.2, w * 0.25, hh * 0.25);
    });
    const h = home();
    g.strokeStyle = 'rgba(238, 240, 255, .28)'; g.lineWidth = 2; g.beginPath(); g.arc(h.x, h.y, 24 * k, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(238, 240, 255, .32)'; g.font = `700 ${Math.round(18 * k)}px "Chakra Petch", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', h.x, h.y + 1);
    if (target) {
      g.strokeStyle = 'rgba(34, 228, 255, .7)'; g.setLineDash([4, 6]); g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(target.x, target.y); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.moveTo(target.x - 8, target.y); g.lineTo(target.x + 8, target.y); g.moveTo(target.x, target.y - 8); g.lineTo(target.x, target.y + 8); g.stroke();
    }
    if (cp) {
      const p = 1 + 0.14 * Math.sin(cp.t * 6);
      g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.beginPath(); g.arc(cp.x, cp.y, 15 * k * p, 0, TAU); g.stroke();
      g.globalAlpha = 0.3; g.beginPath(); g.arc(cp.x, cp.y, 25 * k * p, 0, TAU); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = '#ffd23f'; g.fillRect(cp.x - 3, cp.y - 3, 6, 6);
    }
    trail.forEach((q, i) => { g.fillStyle = `rgba(34, 228, 255, ${(i / trail.length) * 0.35})`; g.fillRect(q.x - 2, q.y - 2, 4, 4); });
    const ph = (now / 1100) % 1;
    g.strokeStyle = `rgba(93, 255, 155, ${(1 - ph) * 0.45})`; g.lineWidth = 2; g.beginPath(); g.arc(d.x, d.y, (24 + ph * 44) * k, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(0, 0, 0, .45)'; g.beginPath(); g.ellipse(d.x + 10 * k, d.y + 16 * k, 24 * k, 15 * k, 0, 0, TAU); g.fill();
    g.save(); g.translate(d.x, d.y); g.scale(k, k); g.rotate(d.a);
    g.save(); g.rotate(Math.PI / 4);
    g.strokeStyle = '#eef0ff'; g.lineWidth = 4; g.beginPath(); g.moveTo(-17, -17); g.lineTo(17, 17); g.moveTo(17, -17); g.lineTo(-17, 17); g.stroke();
    [[-17, -17], [17, -17], [17, 17], [-17, 17]].forEach(([x, y], i) => {
      g.fillStyle = 'rgba(180, 183, 227, .2)'; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill();
      g.save(); g.translate(x, y); g.rotate(d.rot * (i % 2 ? 1 : -1));
      g.strokeStyle = 'rgba(238, 240, 255, .75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-11, 0); g.lineTo(11, 0); g.stroke(); g.restore();
    });
    g.restore();
    g.fillStyle = '#1d3fd6'; g.fillRect(-10, -8, 20, 16);
    g.strokeStyle = '#eef0ff'; g.lineWidth = 2; g.strokeRect(-10, -8, 20, 16);
    g.fillStyle = '#22e4ff'; g.fillRect(8, -3, 5, 6);
    g.fillStyle = '#ff4766'; g.fillRect(-13, -3, 4, 6);
    g.restore();
    if (vign) { g.fillStyle = vign; g.fillRect(0, 0, W, H); }
  }
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    step(dt, now); draw(now);
    requestAnimationFrame(loop);
  }
  new IntersectionObserver(([e]) => {
    const was = running; running = e.isIntersecting;
    if (running && !was) { if (!W) resize(); last = 0; requestAnimationFrame(loop); }
  }).observe(cv);
  new ResizeObserver(resize).observe(cv);

  // stick: trascinamento (mouse o dito) e frecce da tastiera
  const R = 22; let drag = false; const keys = new Set();
  const setStick = (x, y) => { gsap.set(knob, { x: x * R, y: y * R }); input.x = x; input.y = y; target = null; user(performance.now()); };
  const release = () => { drag = false; input.x = 0; input.y = 0; gsap.to(knob, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' }); };
  function fromPointer(e) {
    const r = stick.getBoundingClientRect();
    let x = (e.clientX - (r.left + r.width / 2)) / R, y = (e.clientY - (r.top + r.height / 2)) / R;
    const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; }
    setStick(x, y);
  }
  stick.addEventListener('pointerdown', (e) => { drag = true; stick.setPointerCapture(e.pointerId); fromPointer(e); sfx.blip(); });
  stick.addEventListener('pointermove', (e) => { if (drag) fromPointer(e); });
  stick.addEventListener('pointerup', release);
  stick.addEventListener('pointercancel', release);
  const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const fromKeys = () => {
    let x = 0, y = 0; keys.forEach((k) => { x += KEYS[k][0]; y += KEYS[k][1]; });
    const L = Math.hypot(x, y); if (L) setStick(x / L, y / L); else release();
  };
  stick.addEventListener('keydown', (e) => { if (!KEYS[e.key]) return; e.preventDefault(); e.stopPropagation(); keys.add(e.key); fromKeys(); });
  stick.addEventListener('keyup', (e) => { if (!KEYS[e.key]) return; keys.delete(e.key); fromKeys(); });
  stick.addEventListener('blur', () => { keys.clear(); release(); });
  cv.addEventListener('click', (e) => {
    const r = cv.getBoundingClientRect();
    target = { x: e.clientX - r.left, y: e.clientY - r.top }; user(performance.now()); sfx.blip();
  });
  $('[data-act="boost"]').addEventListener('click', () => {
    user(performance.now()); sfx.dash();
    d.vx += Math.cos(d.a) * 320; d.vy += Math.sin(d.a) * 320;
    gsap.fromTo(d, { boost: 1 }, { boost: 0, duration: 1.2, ease: 'power2.out' });
  });
  $('[data-act="home"]').addEventListener('click', () => { target = home(); user(performance.now()); sfx.select(); });
})();

// Missione 02, domotica: stanze in sezione e pannello sul pad, sincronizzati; all'arrivo un giro di prova delle luci
const rooms = $$('.room');
const homeN = $('.home-n');
const mpRooms = $('.mp-rooms');
mpRooms.innerHTML = rooms.map((r) => `<li><span>${r.dataset.room}</span><b>OFF</b></li>`).join('');
const roomRows = $$('li', mpRooms);
const lit = () => rooms.filter((r) => r.getAttribute('aria-pressed') === 'true').length;
function setLight(i, on, quiet) {
  const r = rooms[i];
  if ((r.getAttribute('aria-pressed') === 'true') === on) return;
  r.setAttribute('aria-pressed', String(on));
  roomRows[i].classList.toggle('is-on', on);
  $('b', roomRows[i]).textContent = on ? 'ON' : 'OFF';
  homeN.textContent = `${lit()}/6 luci`;
  if (reducedMotion) return;
  gsap.fromTo($('.lamp', r), { rotation: on ? -22 : 10 }, { rotation: 0, duration: 1.2, ease: 'elastic.out(1, 0.3)' });
  gsap.fromTo(roomRows[i], { x: 6 }, { x: 0, duration: 0.35, ease: 'power2.out' });
  if (on && !quiet) gsap.fromTo(r, { scale: 1.06 }, { scale: 1, duration: 0.45, ease: 'back.out(3)' });
}
const homeCheck = () => { if (lit() === 6) hud.achieve('home', 'Missione 02: tutta la casa accesa', 150, '⌂'); };
rooms.forEach((r, i) => r.addEventListener('click', () => { setLight(i, r.getAttribute('aria-pressed') !== 'true'); sfx.select(); homeCheck(); }));
$$('[data-scene]').forEach((b) => b.addEventListener('click', () => {
  const on = b.dataset.scene === 'on';
  rooms.forEach((_, i) => gsap.delayedCall(i * 0.09, () => setLight(i, on, true)));
  sfx.select();
  if (on) gsap.delayedCall(0.6, homeCheck);
}));
if (!reducedMotion) {
  ScrollTrigger.create({
    trigger: '.house', start: 'top 70%', once: true,
    onEnter: () => {
      rooms.forEach((_, i) => gsap.delayedCall(i * 0.12, () => setLight(i, true, true)));
      rooms.forEach((_, i) => gsap.delayedCall(1.5 + i * 0.08, () => setLight(i, false, true)));
    },
  });
}

// Missione 03: i moduli accesi sul banco diventano un'idea di progetto (esempi d'uso, nessuna promessa di prodotto)
(() => {
  const IDEAS = [
    { need: ['scr', 'snd', 'joy'], t: 'Console per giochi retro', d: 'Schermo, suono e joystick: scrivi i tuoi giochi, anche con PRG32.' },
    { need: ['scr', 'btn', 'wifi'], t: 'Pannello domotico da parete', d: 'Display e pulsanti in salotto, Wi-Fi per comandare luci e prese di casa.' },
    { need: ['joy', 'ble'], t: 'Telecomando per una macchinina', d: 'Joystick e Bluetooth LE: la guidi dal pad, senza fili.' },
    { need: ['joy', 'wifi'], t: 'Controller per un drone', d: 'Joystick in mano e Wi-Fi sull\'ESP32-C6 per parlare con il drone.' },
    { need: ['scr', 'wifi'], t: 'Cruscotto IoT', d: 'Il display mostra i dati che arrivano via Wi-Fi dai tuoi sensori.' },
    { need: ['snd', 'btn'], t: 'Tastiera musicale a 4 tasti', d: 'Ogni pulsante una nota: il primo strumento da programmare in classe.' },
    { need: ['btn', 'ble'], t: 'Telecomando per le slide', d: 'Pulsanti e Bluetooth LE: avanti e indietro con la presentazione.' },
    { need: ['scr', 'joy'], t: 'Menu e giochi sul display', d: 'Il joystick muove il cursore, il display risponde: il tuo primo videogioco.' },
    { need: ['scr', 'snd'], t: 'Timer con allarme', d: 'Il conto alla rovescia sul display, il suono quando scade.' },
    { need: ['scr', 'btn'], t: 'Pannello di controllo per il laboratorio', d: 'Display e pulsanti: leggi i valori e comandi il banco senza un PC.' },
    { need: ['btn'], t: 'Quiz a pulsanti per la classe', d: 'Quattro pulsanti, quattro risposte: vince chi preme per primo.' },
    { need: ['scr'], t: 'Display per i tuoi esperimenti', d: 'Valori, grafici e messaggi del tuo codice, subito a schermo.' },
    { need: ['joy'], t: 'Comandi per un robot', d: 'Il joystick dà la direzione, l\'ESP32-C6 muove i motori.' },
    { need: ['snd'], t: 'Campanello programmabile', d: 'Melodie e suoni che decidi tu, scritti nel codice.' },
    { need: ['wifi'], t: 'Sensore connesso', d: 'L\'ESP32-C6 manda i dati in rete via Wi-Fi.' },
    { need: ['ble'], t: 'Beacon Bluetooth LE', d: 'Il pad si fa trovare dai telefoni vicini.' },
  ];
  const mods = $$('.mods button');
  const parts = Object.fromEntries($$('.bp-m').map((p) => [p.dataset.mod, p]));
  const t = $('.idea-t'), dsc = $('.idea-d'), st = $('[data-st="idea"]');
  const seen = new Set();
  const on = () => mods.filter((m) => m.getAttribute('aria-pressed') === 'true').map((m) => m.dataset.mod);
  function scramble(el, text) {
    if (reducedMotion) { el.textContent = text; return; }
    const o = { k: 0 };
    gsap.to(o, {
      k: 1, duration: 0.6, ease: 'none', overwrite: true,
      onUpdate: () => { const n = Math.floor(o.k * text.length); el.textContent = text.slice(0, n) + Array.from(text.slice(n), (c) => (c === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join(''); },
      onComplete: () => { el.textContent = text; },
    });
  }
  function update(fromUser) {
    const sel = on();
    mods.forEach((m) => parts[m.dataset.mod].classList.toggle('is-on', m.getAttribute('aria-pressed') === 'true'));
    const idea = IDEAS.filter((i) => i.need.every((n) => sel.includes(n))).sort((a, b) => b.need.length - a.need.length)[0]
      || { t: 'Banco vuoto', d: 'Accendi almeno un modulo e guarda cosa ne esce.' };
    if (t.textContent === idea.t) return;
    scramble(t, idea.t); dsc.textContent = idea.d;
    if (!reducedMotion) gsap.fromTo('.idea', { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
    if (fromUser && idea.need) {
      seen.add(idea.t);
      st.textContent = `${Math.min(seen.size, 3)}/3 idee`;
      if (seen.size === 3) hud.achieve('ideas', 'Missione 03: tre idee sul banco', 150, '?');
    }
  }
  mods.forEach((m) => m.addEventListener('click', () => {
    const v = m.getAttribute('aria-pressed') !== 'true';
    m.setAttribute('aria-pressed', String(v));
    sfx.select();
    if (v && !reducedMotion) gsap.fromTo(parts[m.dataset.mod], { scale: 1.18, svgOrigin: '200 120' }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
    update(true);
  }));
  update(false);
})();

// ---------------- 5b. PRG32 · Università Parthenope ----------------
// sezione a sé: il foglio chiaro si apre sopra il mondo di gioco, poi codice e Pong del repo PRG32
if (!reducedMotion) {
  gsap.fromTo('.uni', { clipPath: 'inset(7% 5% 0% 5% round 32px)' }, {
    clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
    scrollTrigger: { trigger: '.uni', start: 'top bottom', end: 'top 20%', scrub: true },
  });
  gsap.from('.uni-facts > div, .uni-links li', { y: 24, opacity: 0, stagger: 0.06, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: '.uni-grid', start: 'top 80%' } });
}
const term = $('.term-code');
let tweaks = 0;
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect();
  typeCode(term, reducedMotion).then(() => bindTweaks(term, pong.params, (k) => {
    pong.redraw();
    sfx.blip();
    tweaks += 1;
    if (tweaks === 3) hud.achieve('hacker', 'Hai riprogrammato il Pong dal codice', 300, '</>');
  }));
}, { threshold: 0.3 }).observe(term);
const pong = createPong($('.pong canvas'), {
  onPoint: (n) => { const c = center($('.pong canvas')); hud.add(25 * n, { x: c.x, y: c.y - 60 }); },
  onMiss: () => hud.hurt(center($('.pong canvas'))),
  onWin: () => hud.achieve('pong', 'PRG32: rally da 3', 400, 'C'),
});

// ---------------- 6. LOADOUT ----------------
const BUNDLES = [
  { name: 'MAYPAD', lv: 'LV.1', tier: 0, badge: 'Promo Maker Faire', price: 20, img: 'media/official/bundle-maypad.webp', alt: 'MAYPAD: la breadboard a forma di joypad, con joystick e quattro pulsanti', lines: ['Solo la breadboard joypad', 'Collegamenti già sulla scheda'], slots: [1, 0, 0] },
  { name: 'MAYPAD + LCD', lv: 'LV.2', tier: 1, badge: '★ Popular', price: 40, img: 'media/official/bundle-maypad-lcd.webp', alt: 'MAYPAD + LCD: la scheda con il display LCD montato', lines: ['Scheda MAYPAD', 'Display LCD incluso'], slots: [1, 1, 0] },
  { name: 'MAYPAD FULL', lv: 'LV.3', tier: 2, badge: '★ Popular', price: 60, img: 'media/official/bundle-maypad-full.webp', alt: 'MAYPAD FULL: builder pack completo con scheda, display, moduli e scocca', lines: ['Builder pack completo', 'Tutti i moduli inclusi'], slots: [1, 1, 1] },
];
// il mazzo: tre carte in un carosello 3D. Posizioni, passaggi, arrivo della carta e loop: tutto GSAP.
const deck = $('.deck');
const cards = $$('.card', deck).map((c) => Object.assign(c, {
  _in: $('.card-in', c), _art: $('.card-art', c), _img: $('.card-img', c), _rays: $('.card-rays', c), _sweep: $('.card-sweep', c),
  _shade: $('.card-shade', c), _badge: $('.card-badge', c), _name: $('.card-name', c), _lines: $('.card-lines', c),
}));
const tiles = $$('.sel-tile');
const slots = $$('.slot');
const coinsN = $('.coins-n');
const coinsI = $('.coins-i');
const flash = $('.deck-flash');
const NB = BUNDLES.length;
const TIER_C = ['#22e4ff', '#ff2bd6', '#ffd23f'];
const deckSt = { p: 1 };
const coinV = { v: 40 };
let pick = 1, prevSlots = BUNDLES[1].slots;
const wrapO = (o) => { o = ((o % NB) + NB) % NB; return o > NB / 2 ? o - NB : o; };   // distanza dalla carta al centro, in [-1.5, 1.5]
const spread = () => (isMobile ? deck.clientWidth * 0.5 : cards[0].offsetWidth * 0.62);   // sul desktop le laterali spuntano senza finire sotto l'inventario

// dispone il mazzo per una posizione continua p (anche frazionaria, durante il trascinamento)
function place(p) {
  const sp = spread();
  cards.forEach((c, i) => {
    const o = wrapO(i - p), a = Math.abs(o);
    gsap.set(c, {
      xPercent: -50, x: o * sp, z: -a * 230, rotationY: -o * 38, scale: 1 - Math.min(1, a) * 0.16,
      autoAlpha: a <= 1 ? 1 : Math.max(0, (1.45 - a) / 0.45), zIndex: 10 - Math.round(a * 4),
    });
    gsap.set(c._shade, { opacity: Math.min(1, a) * 0.6 });
    const on = a < 0.5;
    if (c._on !== on) { c._on = on; c.setAttribute('aria-hidden', String(!on)); }
  });
}

// scritta che si decodifica (glifi a caso → nome), guidata da un tween GSAP
const GL = '01<>/#$%&*+=?';
function scramble(el, text, dur) {
  const o = { k: 0 };
  return gsap.to(o, {
    k: 1, duration: dur, ease: 'none',
    onUpdate: () => {
      const n = Math.floor(o.k * text.length);
      el.textContent = text.slice(0, n) + Array.from(text.slice(n), (ch) => (ch === ' ' ? ' ' : GL[(Math.random() * GL.length) | 0])).join('');
    },
    onComplete: () => { el.textContent = text; },
  });
}

// la carta che arriva al centro: flash del colore del livello, lama di luce, prodotto che atterra, badge, nome, righe
function land(silent, dir = 1) {
  const b = BUNDLES[pick], c = cards[pick];
  tiles.forEach((t, j) => t.setAttribute('aria-checked', String(j === pick)));
  gsap.to(tiles, { y: (j) => (j === pick ? -6 : 0), scale: (j) => (j === pick ? 1.04 : 1), duration: silent ? 0 : 0.45, ease: 'back.out(2.5)', overwrite: 'auto' });
  slots.forEach((sl, j) => {
    sl.classList.toggle('is-on', !!b.slots[j]);
    if (!silent && !reducedMotion && b.slots[j] && !prevSlots[j]) {
      gsap.fromTo(sl, { scale: 1.12, backgroundColor: 'rgba(93, 255, 155, .55)' }, { scale: 1, backgroundColor: 'rgba(20, 60, 40, .5)', duration: 0.6, delay: 0.25 + j * 0.08, ease: 'back.out(3)', clearProps: 'backgroundColor,scale' });
    }
  });
  prevSlots = b.slots;
  gsap.to(coinV, { v: b.price, duration: silent ? 0 : 0.7, ease: 'steps(14)', overwrite: true, onUpdate: () => { coinsN.textContent = `€ ${Math.round(coinV.v)}`; } });
  $('.ready-name').textContent = b.name;
  $('.ready-price').textContent = `€ ${b.price} + IVA`;
  $('.ready-img').src = b.img;
  if (silent || reducedMotion) return;
  sfx.select();
  deck.style.setProperty('--fc', TIER_C[b.tier]);
  gsap.timeline({ defaults: { overwrite: 'auto' } })
    .fromTo(flash, { scale: 0.35, autoAlpha: 0.95 }, { scale: 1.6, autoAlpha: 0, duration: 1, ease: 'expo.out' }, 0)
    .fromTo(c._img, { scale: 0.5, y: 60, rotation: dir * -12, autoAlpha: 0 }, { scale: 1, y: 0, rotation: 0, autoAlpha: 1, duration: 1.1, ease: 'elastic.out(1, .55)' }, 0.12)
    .fromTo(c._rays, { scale: 0.25, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.9, ease: 'expo.out' }, 0.08)
    .fromTo(c._sweep, { xPercent: -170, autoAlpha: 1 }, { xPercent: 280, duration: 0.8, ease: 'power2.inOut' }, 0.22)
    .set(c._sweep, { autoAlpha: 0 })
    .fromTo(c._badge, { y: -26, rotation: -8, autoAlpha: 0 }, { y: 0, rotation: 0, autoAlpha: 1, duration: 0.55, ease: 'back.out(3)' }, 0.3)
    .add(scramble(c._name, b.name, 0.5), 0.3)
    .fromTo(c._lines.children, { x: -18, autoAlpha: 0 }, { x: 0, autoAlpha: 1, stagger: 0.08, duration: 0.4, ease: 'power3.out' }, 0.5)
    .fromTo(coinsN, { scale: 1.3, y: -6 }, { scale: 1, y: 0, duration: 0.6, ease: 'back.out(3)' }, 0.1)
    .fromTo(coinsI, { rotationY: 0 }, { rotationY: 720, duration: 0.8, ease: 'power3.out' }, 0.1);
}

// va alla carta "target" (posizione non avvolta, così il mazzo gira sempre dalla parte giusta)
function goTo(target, { silent = false, dir = 1 } = {}) {
  target = Math.round(target);
  const np = ((target % NB) + NB) % NB;
  const changed = np !== pick;
  pick = np;
  gsap.to(deckSt, { p: target, duration: silent || reducedMotion ? 0 : 0.95, ease: 'expo.out', overwrite: true, onUpdate: () => place(deckSt.p) });
  if (silent) place(target);
  if (changed || silent) land(silent, dir);
}
const step = (d) => goTo(Math.round(deckSt.p) + d, { dir: d });
const setPick = (i) => { const d = wrapO(i - deckSt.p); goTo(deckSt.p + d, { dir: Math.sign(d) || 1 }); };
goTo(1, { silent: true });
window.addEventListener('resize', () => place(deckSt.p));
tiles.forEach((t, j) => {
  t.addEventListener('click', () => setPick(j));
  t.addEventListener('mouseenter', () => { if (j !== pick) gsap.to(t, { y: -4, duration: 0.2, ease: 'power2.out', overwrite: 'auto' }); });
  t.addEventListener('mouseleave', () => { if (j !== pick) gsap.to(t, { y: 0, duration: 0.3, ease: 'power2.out', overwrite: 'auto' }); });
});
$('.arena-nav--prev').addEventListener('click', () => step(-1));
$('.arena-nav--next').addEventListener('click', () => step(1));

// trascina il mazzo col dito o col mouse; un tocco su una carta laterale la porta al centro
let dragD = null;
deck.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  gsap.killTweensOf(deckSt);
  dragD = { x0: e.clientX, p0: deckSt.p, t: performance.now(), x: e.clientX, v: 0, moved: 0, card: e.target.closest('.card'), id: e.pointerId };
});
deck.addEventListener('pointermove', (e) => {
  if (dragD) {
    const dx = e.clientX - dragD.x0;
    dragD.moved = Math.max(dragD.moved, Math.abs(dx));
    if (dragD.moved > 6 && !deck.classList.contains('is-drag')) { deck.classList.add('is-drag'); deck.setPointerCapture(dragD.id); }
    const now = performance.now();
    dragD.v = (e.clientX - dragD.x) / Math.max(1, now - dragD.t);
    dragD.x = e.clientX; dragD.t = now;
    deckSt.p = dragD.p0 - dx / spread();
    place(deckSt.p);
    return;
  }
  if (e.pointerType === 'mouse') tilt(e);
});
const dropDeck = () => {
  if (!dragD) return;
  const d = dragD; dragD = null;
  deck.classList.remove('is-drag');
  if (d.moved <= 6) {
    const i = d.card ? cards.indexOf(d.card) : -1;
    if (i >= 0 && i !== pick) setPick(i); else goTo(Math.round(d.p0), { silent: false });
    return;
  }
  const base = Math.round(d.p0);
  const proj = deckSt.p - (d.v * 160) / spread();
  const target = Math.max(base - 1, Math.min(base + 1, Math.round(proj)));
  goTo(target, { dir: Math.sign(target - base) || 1 });
};
deck.addEventListener('pointerup', dropDeck);
deck.addEventListener('pointercancel', dropDeck);

// tilt olografico della carta al centro: mouse sul desktop, giroscopio sul telefono
const tilters = cards.map((c) => ({
  rx: gsap.quickTo(c._in, 'rotationX', { duration: 0.5, ease: 'power3' }),
  ry: gsap.quickTo(c._in, 'rotationY', { duration: 0.5, ease: 'power3' }),
  ax: gsap.quickTo(c._art, 'x', { duration: 0.6, ease: 'power3' }),
  rays: gsap.quickTo(c._rays, 'x', { duration: 0.6, ease: 'power3' }),
}));
cards.forEach((c) => gsap.set(c._in, { transformPerspective: 900 }));
function tiltTo(x, y) {   // x, y in [0, 1]
  const c = cards[pick], t = tilters[pick];
  t.ry((x - 0.5) * 18); t.rx((0.5 - y) * 14); t.ax((x - 0.5) * -22); t.rays((x - 0.5) * 14);
  gsap.to(c, { '--mx': `${x * 100}%`, '--my': `${y * 100}%`, duration: 0.3, overwrite: 'auto' });
}
function tilt(e) {
  const r = cards[pick]._in.getBoundingClientRect();
  tiltTo(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)));
}
deck.addEventListener('pointerleave', () => { if (!dragD) tilters.forEach((t) => { t.rx(0); t.ry(0); t.ax(0); t.rays(0); }); });
if (!matchMedia('(pointer: fine)').matches && !reducedMotion) {
  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma == null || !shopIn || dragD) return;
    tiltTo(0.5 + Math.max(-0.5, Math.min(0.5, e.gamma / 60)), 0.5 + Math.max(-0.5, Math.min(0.5, ((e.beta || 45) - 45) / 60)));
  });
}

// loop sempre in GSAP (raggi, prodotto che fluttua, moneta che gira), in pausa fuori dal loadout
const idle = reducedMotion ? [] : [
  gsap.to(cards.map((c) => c._rays), { rotation: 360, duration: 24, ease: 'none', repeat: -1 }),
  gsap.to(cards.map((c) => c._art), { y: -10, duration: 1.7, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.35 }),
  gsap.to(coinsI, { scaleX: 0.15, duration: 0.8, ease: 'steps(3)', yoyo: true, repeat: -1 }),
];

const shop = $('#loadout');
let shopIn = false;
new IntersectionObserver(([e]) => {
  shopIn = e.intersectionRatio > 0.35;
  idle.forEach((t) => (e.isIntersecting ? t.play() : t.pause()));
  if (e.isIntersecting) tokenBob?.play(); else tokenBob?.pause();
}, { threshold: [0, 0.01, 0.35, 0.6] }).observe(shop);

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
  resetCoin();
  cancelAnimationFrame(fxRaf);
  lenis?.start();
  (lastFocus || $('.go')).focus();
}
// inserisci il gettone: trascinalo nella fessura (o premi il gettone, il pulsante, A o Invio)
const token = $('.token');
const goBtn = $('.go');
const slot = $('.go-slot');
let inserting = false;
const tokenBob = reducedMotion ? null : gsap.to(token, { y: -5, duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true });
const goY = gsap.quickTo(goBtn, 'y', { duration: 0.15, ease: 'power2.out' });
goBtn.addEventListener('mouseenter', () => goY(-2));
goBtn.addEventListener('mouseleave', () => goY(0));
goBtn.addEventListener('pointerdown', () => goY(5));
goBtn.addEventListener('pointerup', () => goY(-2));
function insertCoin() {
  if (inserting || !ready.hidden) return;
  inserting = true;
  tokenBob?.pause();
  const a = token.getBoundingClientRect(), b = slot.getBoundingClientRect();
  const cur = { x: Number(gsap.getProperty(token, 'x')) || 0, y: Number(gsap.getProperty(token, 'y')) || 0 };
  const tx = cur.x + (b.left + b.width / 2) - (a.left + a.width / 2);
  const ty = cur.y + (b.top + b.height / 2) - (a.top + a.height / 2);
  const done = () => {
    sfx.coinIn();
    gsap.fromTo(goBtn, { filter: 'brightness(1.7) saturate(1.5)' }, { filter: 'brightness(1) saturate(1)', duration: 0.5, ease: 'steps(4)', clearProps: 'filter' });
    setTimeout(() => { openReady(); inserting = false; }, reducedMotion ? 0 : 380);
  };
  if (reducedMotion) { gsap.set(token, { autoAlpha: 0 }); done(); return; }
  gsap.timeline({ onComplete: done })
    .to(token, { x: tx, y: ty - 26, duration: 0.32, ease: 'power2.out' })
    .to(token, { scaleX: 0.18, duration: 0.12, ease: 'none' })
    .to(token, { y: ty + 18, autoAlpha: 0, duration: 0.18, ease: 'power2.in' });
}
function resetCoin() {
  gsap.set(token, { x: 0, y: 0, scaleX: 1, rotation: 0, autoAlpha: 1 });
  tokenBob?.restart();
}
goBtn.addEventListener('click', insertCoin);
let drag = null;
token.addEventListener('pointerdown', (e) => {
  if (inserting) return;
  tokenBob?.pause();
  gsap.set(token, { y: 0 });
  drag = { x0: e.clientX, y0: e.clientY, moved: 0 };
  token.setPointerCapture(e.pointerId);
  token.classList.add('is-drag');
});
token.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
  gsap.set(token, { x: dx, y: dy, rotation: dx * 0.2 });
  const b = slot.getBoundingClientRect();
  const nearNow = Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2)) < 90;
  if (nearNow !== goBtn.classList.contains('is-near')) { goBtn.classList.toggle('is-near', nearNow); goY(nearNow ? -3 : 0); }
});
const dropCoin = (e) => {
  if (!drag) return;
  const moved = drag.moved;
  drag = null;
  token.classList.remove('is-drag');
  gsap.set(token, { rotation: 0 });
  const near = goBtn.classList.contains('is-near');
  goBtn.classList.remove('is-near');
  if (near || moved < 8) insertCoin();
  else { sfx.move(); goY(0); gsap.to(token, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, .45)', onComplete: () => tokenBob?.restart() }); }
};
token.addEventListener('pointerup', dropCoin);
token.addEventListener('pointercancel', dropCoin);
token.addEventListener('click', (e) => { if (e.detail === 0) insertCoin(); });   // tastiera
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
let lastKey = '';
window.addEventListener('keydown', (e) => {
  const prev = lastKey; lastKey = e.key.toLowerCase();
  if (!shopIn || !ready.hidden) return;
  const tag = document.activeElement?.tagName;
  if (e.target.closest?.('[role="slider"], .board')) return;
  if (e.key.toLowerCase() === 'a' && prev === 'b') return;   // fine del Konami code, non una scelta
  if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  else if ((e.key === 'Enter' && tag !== 'A' && tag !== 'BUTTON') || e.key.toLowerCase() === 'a') { e.preventDefault(); insertCoin(); }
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

// ---------------- Hall of fame: tre iniziali, i cinque migliori, solo nel browser ----------------
const BOARD_KEY = 'maypad32-board';
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const inis = $$('.ini');
const list = $('.board-list');
let board = [];
try { board = JSON.parse(localStorage.getItem(BOARD_KEY) || '[]').filter((r) => r && typeof r.n === 'string').slice(0, 5); } catch { board = []; }
const ORD = ['Prima', 'Seconda', 'Terza'];
function setIni(i, ch) { inis[i].textContent = ch; inis[i].setAttribute('aria-label', `${ORD[i]} iniziale: ${ch}`); sfx.move(); }
function shiftIni(i, d) { const c = inis[i].textContent; setIni(i, AZ[(AZ.indexOf(c) + d + AZ.length) % AZ.length]); }
function renderBoard(mark = -1) {
  list.innerHTML = board.length
    ? board.map((r, i) => `<li class="${i === mark ? 'is-new' : ''}"><b>${String(i + 1).padStart(2, '0')}</b><span>${r.n.replace(/[^A-Z0-9]/g, '').slice(0, 3)}</span><em>${String(r.s).padStart(6, '0')}</em></li>`).join('')
    : '<li class="is-empty">Nessun record: sii il primo</li>';
}
inis.forEach((b, i) => {
  b.addEventListener('click', () => shiftIni(i, 1));
  b.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') { e.preventDefault(); shiftIni(i, 1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); shiftIni(i, -1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); (inis[i + 1] || $('.board-save')).focus(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); inis[Math.max(0, i - 1)].focus(); }
    else if (/^[a-z0-9]$/i.test(e.key)) { e.preventDefault(); setIni(i, e.key.toUpperCase()); (inis[i + 1] || $('.board-save')).focus(); }
  });
});
$('.board-save').addEventListener('click', () => {
  const row = { n: inis.map((b) => b.textContent).join(''), s: hud.state.score };
  board.push(row);
  board.sort((a, b) => b.s - a.s);
  board = board.slice(0, 5);
  try { localStorage.setItem(BOARD_KEY, JSON.stringify(board)); } catch { /* storage non disponibile */ }
  renderBoard(board.indexOf(row));
  sfx.fanfare();
  hud.achieve('fame', 'Il tuo nome è nella Hall of fame', 200, '★');
});
renderBoard();

// ---------------- titoli che si decodificano (glifi a caso → testo) ----------------
$$('[data-shuffle]').forEach((el) => {
  const text = el.textContent;
  el.setAttribute('aria-label', text);
  if (reducedMotion) return;
  ScrollTrigger.create({
    trigger: el, start: 'top 85%', once: true,
    onEnter: () => {
      const t0 = performance.now(), dur = 900;
      (function f(now) {
        const k = Math.min(1, (now - t0) / dur);
        const n = Math.floor(k * text.length);
        el.textContent = text.slice(0, n) + Array.from(text.slice(n), (c) => (c === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
        if (k < 1) requestAnimationFrame(f); else el.textContent = text;
      })(t0);
    },
  });
});

// ---------------- scia di pixel dietro al mirino ----------------
if (!reducedMotion && matchMedia('(pointer: fine)').matches) {
  const pool = Array.from({ length: 18 }, () => { const d = document.createElement('i'); d.className = 'trail'; document.body.appendChild(d); return d; });
  const cols = ['#22e4ff', '#ff2bd6', '#ffd23f', '#7b2cff', '#5dff9b'];
  let ti = 0, lastT = 0;
  window.addEventListener('pointermove', (e) => {
    const now = performance.now();
    if (now - lastT < 28) return;
    lastT = now;
    const d = pool[ti++ % pool.length];
    d.style.background = cols[ti % cols.length];
    d.style.transform = `translate3d(${e.clientX - 3}px, ${e.clientY - 3}px, 0)`;
    d.classList.remove('on'); void d.offsetWidth; d.classList.add('on');
  }, { passive: true });
}

// ---------------- Konami ----------------
initKonami((on) => { if (pad) pad.god = on; });

// riferimenti per il debug in console
window.maypad = { hud, sfx, THREE };
