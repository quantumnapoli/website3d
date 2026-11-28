// Con Mollica o Senza — MOLLICA / SENZA
// Una linea gialla divide due mondi (CON arancio / SENZA azzurro). Nella hero la linea taglia il Donato
// (render Cycles da Blender, sequenza su canvas 2D) e lo apre in due metà: con mollica e senza. Poi: video
// scrubbati, banco a due colori, feed verticale 3D "dalla gastronomia a TikTok", tabellone delle sedi, scelta finale.
import {
  gsap, ScrollTrigger, smoothScroll, boot, scrubVideo, customCursor, isMobile, reducedMotion, splitText, autoReveal,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eout = (t) => 1 - Math.pow(1 - t, 3);
const win = (p, a, b, c, d) => seg(p, a, b) * (1 - seg(p, c, d));

ScrollTrigger.config({ ignoreMobileResize: true });
const lenis = smoothScroll();
customCursor();
addEventListener('pointermove', () => document.documentElement.classList.add('has-pointer'), { once: true });

const flash = document.createElement('div');
flash.className = 'flash';
document.body.appendChild(flash);

/* ------------------------------------------------------------------ NAV */
const swTrack = $('.switch__track');
gsap.set(swTrack, { '--k': 0.5 });
const knobTo = gsap.quickTo(swTrack, '--k', { duration: 0.45, ease: 'power3' });
let navLast = -1;
function navSplit(v) {
  const k = 1 - clamp(v, 0, 100) / 100;
  if (Math.abs(k - navLast) < 0.004) return;
  navLast = k;
  knobTo(k);
  $('.switch__l').style.opacity = 0.45 + 0.55 * (1 - k);
  $('.switch__r').style.opacity = 0.45 + 0.55 * k;
}
gsap.to('.nav__progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

function scrub(video, trigger, opts) {
  // i video lontani restano a preload="metadata"; si caricano davvero solo quando la sezione si avvicina
  ScrollTrigger.create({ trigger, start: 'top bottom+=120%', once: true, onEnter: () => { if (video.preload !== 'auto') video.preload = 'auto'; } });
  if (reducedMotion) return;
  scrubVideo(video, trigger, opts);
}

/* ------------------------------------------------------------------ 1 · HERO: sequenza Cycles su canvas 2D */
// Il Donato è modellato e renderizzato in Blender (raw/conmollicaosenza/blender/donato.py): 72 fotogrammi con
// sfondo trasparente. 1-20 il panino intero ruota, 20-26 la lama lo taglia, 26-54 le metà si aprono a libro,
// 54-72 la camera si avvicina alle due sezioni. Desktop e mobile hanno set separati (ritagliati sull'area utile).
const SEQ = {
  n: 72, cut: 20, open: 26, wide: 54, step: 1,
  d: { W: 1600, H: 900, x: 0, y: 176, w: 1600, h: 701 },
  m: { W: 720, H: 648, x: 0, y: 146, w: 720, h: 487 },
};
const heroCanvas = $('.hero__seq');
const hctx = heroCanvas.getContext('2d', { alpha: true });
const seq = {
  set: innerWidth / innerHeight < 1 ? 'm' : 'd',
  blobs: [], bmp: new Map(), pending: new Set(), drawn: -1, dirty: true, want: 1, cw: 0, ch: 0, dpr: 1,
};
const pad3 = (i) => String(i).padStart(3, '0');
const seqUrl = (i) => `media/seq/${seq.set}/f${pad3(i)}.webp`;
async function seqFetch(i) {
  if (seq.blobs[i]) return;
  try {
    const r = await fetch(seqUrl(i));
    if (r.ok) seq.blobs[i] = await r.blob();
  } catch (e) { /* rete: resta il fotogramma vicino */ }
}
function seqDecode(i) {
  if (i < 1 || i > SEQ.n || seq.bmp.has(i) || seq.pending.has(i) || !seq.blobs[i]) return;
  seq.pending.add(i);
  const done = (b) => { seq.pending.delete(i); if (b) { seq.bmp.set(i, b); seq.dirty = true; } };
  if (window.createImageBitmap) createImageBitmap(seq.blobs[i]).then(done, () => done(null));
  else {
    const im = new Image();
    im.src = URL.createObjectURL(seq.blobs[i]);
    im.decode().then(() => done(im), () => done(null));
  }
}
// carico progressivo: un fotogramma ogni 4, poi gli altri (6 richieste in parallelo)
function seqLoadAll() {
  const first = [], rest = [];
  for (let i = 1; i <= SEQ.n; i++) { if ((i - 1) % (SEQ.step || 1)) continue; ((i - 1) % 4 === 0 ? first : rest).push(i); }
  const queue = [...first, ...rest];
  const intro = first.filter((i) => i <= SEQ.open + 1);
  let introDone;
  const introReady = new Promise((r) => { introDone = r; });
  let left = intro.length;
  const worker = async () => {
    while (queue.length) {
      const i = queue.shift();
      await seqFetch(i);
      if (i <= SEQ.open + 4) seqDecode(i);
      if (intro.includes(i) && --left === 0) introDone();
    }
  };
  for (let k = 0; k < 6; k++) worker();
  return introReady.then(() => {
    if (!seq.blobs[1]) document.documentElement.classList.add('seq-fail');
  });
}
// tieni decodificati solo i fotogrammi vicini a quello corrente (memoria contenuta)
function seqWindow(c) {
  for (let d = -4; d <= 8; d++) seqDecode(c + d * (seq.dir || 1));
  if (seq.bmp.size > 30) {
    for (const [k, b] of seq.bmp) {
      if (Math.abs(k - c) > 14 && k > SEQ.open + 4) { if (b.close) b.close(); seq.bmp.delete(k); }
    }
  }
}
function seqResize() {
  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.5);
  const w = heroCanvas.clientWidth || innerWidth, h = heroCanvas.clientHeight || innerHeight;
  seq.cw = Math.round(w * dpr); seq.ch = Math.round(h * dpr); seq.dpr = dpr;
  heroCanvas.width = seq.cw; heroCanvas.height = seq.ch;
  const set = innerWidth / innerHeight < 1 ? 'm' : 'd';
  if (set !== seq.set) {
    seq.set = set; seq.blobs = [];
    seq.bmp.forEach((b) => b.close && b.close()); seq.bmp.clear();
    seqLoadAll();
  }
  seq.dirty = true;
}
seqResize();
addEventListener('resize', seqResize);
const seqIntro = seqLoadAll();

// crumbs 2D: esplodono dal taglio (solo durante il colpo di lama)
const crumbs2d = [];
let crumbsT = 0;
function burstCrumbs() {
  if (reducedMotion) return;
  crumbs2d.length = 0;
  const n = isMobile ? 26 : 60;
  const cols = ['#f2d39a', '#e4b46a', '#fff1d0', '#c98b45'];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
    const v = 260 + Math.random() * 520;
    crumbs2d.push({ x: 0, y: (Math.random() - 0.5) * 60, vx: Math.cos(a) * v * (Math.random() < 0.5 ? -0.6 : 0.6), vy: Math.sin(a) * v, r: 1.5 + Math.random() * 3.5, c: cols[i % 4], rot: Math.random() * 6 });
  }
  crumbsT = 1.6;
}

function seqFrame(sp) {
  // scroll → fotogramma
  let f;
  if (sp < 0.3) f = mix(SEQ.open, SEQ.wide, eio(seg(sp, 0.02, 0.3)));
  else if (sp < 0.73) f = mix(SEQ.wide, SEQ.n, seg(sp, 0.32, 0.72));
  else f = mix(SEQ.n, SEQ.cut, eio(seg(sp, 0.74, 0.9)));
  return f;
}
let lastT = performance.now();
function heroRender() {
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  const sp = H.sp;
  const op = 1 - seg(sp, 0.93, 0.995);
  if (op <= 0.001 || !H.active) {
    if (heroCanvas.style.visibility !== 'hidden') heroCanvas.style.visibility = 'hidden';
    return;
  }
  if (heroCanvas.style.visibility === 'hidden') { heroCanvas.style.visibility = ''; seq.dirty = true; }
  heroCanvas.style.opacity = op < 1 ? op.toFixed(3) : '';
  const f = (H.introDone || sp > 0.012) ? seqFrame(sp) : H.f;
  const want = clamp(Math.round(f), 1, SEQ.n);
  seq.dir = want >= seq.want ? 1 : -1;
  seq.want = want;
  seqWindow(want);
  // il fotogramma decodificato più vicino a quello voluto
  let pick = -1;
  for (let d = 0; d < 10 && pick < 0; d++) {
    if (seq.bmp.has(want - d * seq.dir)) pick = want - d * seq.dir;
    else if (seq.bmp.has(want + d * seq.dir)) pick = want + d * seq.dir;
  }
  if (pick < 0) { let best = 1e9; seq.bmp.forEach((_, k) => { if (Math.abs(k - want) < best) { best = Math.abs(k - want); pick = k; } }); }
  const crumbsOn = crumbsT > 0;
  if (pick < 0) return;
  const L = SEQ[seq.set];
  const { cw, ch } = seq;
  let s, ox, oy;
  // all'inizio il panino sta sotto al logo, più piccolo; aprendosi sale e cresce
  const k = eio(seg(sp, 0.04, 0.3));
  if (seq.set === 'd') {
    s = Math.max(cw / L.W, ch / L.H) * mix(0.78, 1.0, k);
    ox = (cw - L.W * s) / 2; oy = ch * mix(0.64, 0.55, k) - (L.H * s) / 2;
  } else {
    s = Math.min(cw / L.W, (ch * 0.62) / L.H) * mix(0.95, 1.08, k);
    ox = (cw - L.W * s) / 2; oy = ch * mix(0.6, 0.55, k) - (L.H * s) / 2;
  }
  // la scala cambia con lo scroll: ridisegna anche se il fotogramma è lo stesso
  if (Math.abs(s - (seq.lastS || 0)) > 1e-4) { seq.lastS = s; seq.dirty = true; }
  if (pick === seq.drawn && !seq.dirty && !crumbsOn) return;
  hctx.clearRect(0, 0, cw, ch);
  hctx.drawImage(seq.bmp.get(pick), ox + L.x * s, oy + L.y * s, L.w * s, L.h * s);
  seq.drawn = pick;
  seq.dirty = false;
  if (crumbsOn) {
    crumbsT -= dt;
    const cx = (heroLastSplit < 0 ? 50 : heroLastSplit) / 100 * cw, cy = oy + L.H * s * 0.5, k = seq.dpr;
    hctx.globalAlpha = clamp(crumbsT / 0.8);
    crumbs2d.forEach((c) => {
      c.vy += 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 4;
      hctx.fillStyle = c.c;
      hctx.setTransform(Math.cos(c.rot), Math.sin(c.rot), -Math.sin(c.rot), Math.cos(c.rot), cx + c.x * k, cy + c.y * k);
      hctx.fillRect(-c.r * k, -c.r * 0.7 * k, 2 * c.r * k, 1.4 * c.r * k);
    });
    hctx.setTransform(1, 0, 0, 1, 0, 0);
    hctx.globalAlpha = 1;
    if (crumbsT <= 0) seq.dirty = true;
  }
}

/* ------------------------------------------------------------------ STAGE (solo il feed) */
const H = { p: 0, sp: 0, f: 1, glow: 0, active: true, introDone: false };
const F = { p: 0, sp: 0, active: false, pre: false, done: false };
const feedFrames = [];
let feedNear = null; // il feed (o il suo ingresso) è nel viewport

/* ------------------------------------------------------------------ 6 · FEED: corridoio 3D in CSS
   I 12-13 frame verticali sono canvas 2D posizionati in uno spazio prospettico CSS (perspective +
   translate3d/rotateY): stessa camera di prima, ma ogni frame è un layer del compositor, niente WebGL
   da ricomporre a ogni frame (era il punto più pesante del sito). */
const feedStage = document.createElement('div');
feedStage.className = 'feed__stage';
feedStage.setAttribute('aria-hidden', 'true');
document.body.appendChild(feedStage);
const fit = { feedZ0: 4.25, feedFov: 30, P: 1000 };
const FH = isMobile ? 0.6 : 0.78; // altezza del frame-telefono rispetto al viewport
const CARD_W = 540;
function layout() {
  const aspect = innerWidth / innerHeight;
  fit.feedFov = aspect < 0.8 ? 52 : 30;
  const tan = Math.tan((fit.feedFov / 2) * Math.PI / 180);
  fit.feedZ0 = (1.7778 / FH) / 2 / tan;
  fit.P = (innerHeight / 2) / tan; // px per unità a distanza 1
  feedStage.style.perspective = `${fit.P.toFixed(1)}px`;
}
layout();
addEventListener('resize', layout);
const fp = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', (e) => { fp.x = (e.clientX / innerWidth) * 2 - 1; fp.y = -(e.clientY / innerHeight) * 2 + 1; }, { passive: true });
let feedT0 = performance.now(), feedLast = performance.now(), feedShown = false;
gsap.ticker.add(() => {
  const now = performance.now();
  const dt = Math.min(0.05, (now - feedLast) / 1000);
  feedLast = now;
  fp.sx += (fp.x - fp.sx) * 0.06; fp.sy += (fp.y - fp.sy) * 0.06;
  frame((now - feedT0) / 1000, dt, fp);
});

function frame(t, dt, ptr) {
  F.sp += (F.p - F.sp) * Math.min(1, dt * 6);
  const showFeed = !!((F.active || (F.pre && !F.done)) && feedFrames.length && feedNear && feedNear.isActive);
  if (showFeed !== feedShown) { feedShown = showFeed; feedStage.style.display = showFeed ? 'block' : 'none'; }
  if (!showFeed) return;
  const f = F.active ? F.sp : 0;
  const last = feedFrames[feedFrames.length - 1].z;
  const camZ = mix(fit.feedZ0, last + 1.6, eio(f) * 0.15 + f * 0.85);
  const sway = Math.sin(f * Math.PI * 4) * 0.18;
  const off = isMobile ? 0 : 0.25 * seg(f, 0.02, 0.12);
  const cx = sway * 0.6 + off + ptr.sx * 0.12, cy = ptr.sy * 0.1;
  const P = fit.P, k = P / CARD_W;
  feedFrames.forEach((fr, i) => {
    const d = camZ - fr.z;
    const near = isMobile ? 1.7 : 0.35, span = isMobile ? 1.0 : 0.9;
    const op = i === 0 && f < 0.02 ? 1 : clamp((d - near) / span) * clamp((14 - d) / 4);
    const vis = op > 0.01 && d > 0.2;
    if (vis !== fr.vis) { fr.vis = vis; fr.el.style.visibility = vis ? 'visible' : 'hidden'; }
    if (!vis) return;
    const ry = fr.ry + Math.sin(t * 0.6 + i) * 0.03 + clamp(1.6 - d) * fr.ry * 0.8;
    const y = fr.y + Math.sin(t * 0.8 + i * 1.7) * 0.03;
    fr.el.style.opacity = op.toFixed(3);
    fr.el.style.transform = `translate3d(${((fr.x - cx) * P).toFixed(1)}px, ${(-(y - cy) * P).toFixed(1)}px, ${(P * (1 - d)).toFixed(1)}px) rotateY(${ry.toFixed(4)}rad) rotateZ(${(-fr.rz).toFixed(4)}rad) scale(${k.toFixed(4)})`;
  });
}

/* ------------------------------------------------------------------ 1 · HERO DOM */
const hero = $('#domanda');
const heroEls = {
  copy: $('.hero__copy'), labels: $$('.hl'), l1: $('.hero__line--1'), l2: $('.hero__line--2'), l3: $('.hero__line--3'),
  cue: $('.scrollcue'), words: $$('.world__word'), glow: $('.knife__glow'),
};
const drag = { on: false, off: 0 };
const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', (e) => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = -(e.clientY / innerHeight) * 2 + 1; }, { passive: true });
let heroLastSplit = -1;
const lastStyle = new WeakMap();
const setS = (el, k, v) => { const m = lastStyle.get(el) || {}; if (m[k] !== v) { m[k] = v; lastStyle.set(el, m); el.style[k] = v; } };
function heroDom() {
  if (!H.active) return;
  ptr.sx += (ptr.x - ptr.sx) * 0.06;
  ptr.sy += (ptr.y - ptr.sy) * 0.06;
  H.sp += (H.p - H.sp) * 0.14;
  if (Math.abs(H.p - H.sp) < 0.0002) H.sp = H.p;
  const sp = H.sp;
  let s = 50;
  s += 14 * eio(seg(sp, 0.48, 0.58));
  s -= 28 * eio(seg(sp, 0.6, 0.72));
  s -= 36 * eio(seg(sp, 0.8, 0.96));
  const live = 1 - seg(sp, 0.76, 0.82);
  s += ptr.sx * 2.5 * live + drag.off * live;
  s = clamp(s, 0, 100);
  if (Math.abs(s - heroLastSplit) > 0.02) { hero.style.setProperty('--split', s.toFixed(2)); heroLastSplit = s; }
  navSplit(s);
  const c = seg(sp, 0.18, 0.28);
  setS(heroEls.copy, 'opacity', (1 - c).toFixed(3));
  setS(heroEls.copy, 'transform', `translateY(${(-60 * c).toFixed(1)}px)`);
  const lab = win(sp, 0.14, 0.22, 0.72, 0.78);
  heroEls.labels.forEach((el, i) => {
    setS(el, 'opacity', lab.toFixed(3));
    setS(el, 'transform', `translateX(${((i ? 1 : -1) * 50 * (1 - lab)).toFixed(1)}px)`);
  });
  [[heroEls.l1, 0.27, 0.31, 0.42, 0.46], [heroEls.l2, 0.47, 0.51, 0.6, 0.64], [heroEls.l3, 0.65, 0.69, 0.78, 0.82]].forEach(([el, a, b, cc, d]) => {
    const o = win(sp, a, b, cc, d);
    setS(el, 'opacity', o.toFixed(3));
    setS(el, 'transform', `translate(-50%, ${((1 - o) * 18).toFixed(1)}px)`);
  });
  setS(heroEls.cue, 'opacity', (1 - seg(sp, 0, 0.05)).toFixed(3));
  heroEls.words.forEach((w) => setS(w, 'scale', (1 + sp * 0.12).toFixed(4)));
  // parallax leggero del render (solo transform)
  setS(heroCanvas, 'translate', `${(ptr.sx * -14).toFixed(1)}px ${(ptr.sy * 8).toFixed(1)}px`);
}
gsap.ticker.add(() => { heroDom(); heroRender(); });

ScrollTrigger.create({
  trigger: hero, start: 'top top', end: 'bottom bottom',
  onUpdate: (self) => { H.p = self.progress; },
  onToggle: (self) => { H.active = self.isActive || self.progress < 0.5; },
  onLeave: () => { H.active = false; },
  onEnterBack: () => { H.active = true; seq.dirty = true; },
});

// la linea si trascina: microinterazione sul manico del coltello
const grip = $('.knife__grip');
grip.addEventListener('pointerdown', (e) => {
  drag.on = true; drag.x0 = e.clientX; drag.base = drag.off;
  grip.setPointerCapture(e.pointerId);
  gsap.killTweensOf(drag);
});
grip.addEventListener('pointermove', (e) => {
  if (!drag.on) return;
  drag.off = clamp(drag.base + ((e.clientX - drag.x0) / innerWidth) * 100, -40, 40);
});
const release = () => { if (!drag.on) return; drag.on = false; gsap.to(drag, { off: 0, duration: 1.2, ease: 'elastic.out(1, 0.45)' }); };
grip.addEventListener('pointerup', release);
grip.addEventListener('pointercancel', release);

/* intro (wow entro 2 s): il panino ruota, la lama cade e lo taglia */
function intro() {
  if (reducedMotion) {
    H.f = SEQ.open; H.introDone = true;
    return;
  }
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => { H.introDone = true; } });
  tl.from('.world__word', { yPercent: 70, opacity: 0, duration: 1.1, stagger: 0.08 }, 0)
    .from('.hero__logo', { scale: 0.55, rotate: -7, opacity: 0, duration: 0.9, ease: 'back.out(2.2)' }, 0.05)
    .from(['.hero__kicker', '.hero__sub'], { y: 24, opacity: 0, duration: 0.8, stagger: 0.1 }, 0.25)
    .fromTo(heroCanvas, { yPercent: -14, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: 'back.out(1.3)' }, 0.05)
    .fromTo(H, { f: 1 }, { f: SEQ.cut, duration: 1.0, ease: 'power2.out' }, 0)
    .fromTo('.knife', { scaleY: 0 }, { scaleY: 1, duration: 0.42, ease: 'power4.in' }, 0.55)
    .add(() => {
      burstCrumbs();
      gsap.fromTo(flash, { opacity: 0.4 }, { opacity: 0, duration: 0.6, ease: 'power2.out' });
      gsap.fromTo(heroEls.glow, { opacity: 1 }, { opacity: 0, duration: 1, ease: 'power2.out' });
    }, 0.97)
    .to(H, { f: SEQ.open, duration: 0.7, ease: 'expo.out' }, 0.97)
    .fromTo('.knife__grip', { scale: 0 }, { scale: 1, duration: 0.6, ease: 'back.out(3)' }, 1.1)
    .from('.scrollcue', { opacity: 0, y: 10, duration: 0.6 }, 1.3);
}

/* ------------------------------------------------------------------ 2 · TAGLIO */
const taglio = $('#taglio');
const taglioVideo = $('.taglio__video');
scrub(taglioVideo, taglio, { start: 'top top', end: () => '+=' + (taglio.offsetHeight - innerHeight) * 0.8 });
const ttChars = splitText($('.taglio__title .tt'), 'chars');
const callouts = $$('.callouts li');
const tlT = gsap.timeline({ scrollTrigger: { trigger: taglio, start: 'top top', end: 'bottom bottom', scrub: 0.6, onUpdate: (s) => navSplit(s.progress > 0.9 ? 50 : 0) } });
tlT.from(ttChars, { yPercent: 120, rotate: 10, duration: 0.1, stagger: 0.015, ease: 'back.out(2)' }, 0)
  .from('.taglio__meta', { y: 40, opacity: 0, duration: 0.08 }, 0.06)
  .to({}, { duration: 0.3 }, 0.1);
callouts.forEach((li, i) => {
  tlT.to(li, { opacity: 1, duration: 0.04 }, 0.42 + i * 0.05)
    .fromTo(li, { '--d': 0 }, { '--d': 1, duration: 0.05 }, 0.43 + i * 0.05);
});
tlT.to(['.taglio__copy', '.taglio__meta', '.callouts'], { opacity: 0, duration: 0.06 }, 0.82)
  .fromTo('.taglio__wipe', { clipPath: 'inset(0% 50% 0% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.12, ease: 'power3.inOut' }, 0.86)
  .to({}, { duration: 0.02 }, 0.98);

/* ------------------------------------------------------------------ 3 · MENÙ (pin) */
const menu = $('#menu');
const track = $('.menu__track');
const dishes = $$('.dish');
const mInfo = { name: $('.menu__name'), ing: $('.menu__ing'), all: $('.menu__all'), ghost: $('.menu__ghost'), idx: $('.menu__idx') };
$('.menu__tot').textContent = String(dishes.length).padStart(2, '0');
let mActive = -1;
const mp = { p: 0 };
function menuRender() {
  const p = mp.p;
  const w = dishes[0].offsetWidth;
  const first = dishes[0], lastD = dishes[dishes.length - 1];
  const x0 = innerWidth / 2 - (first.offsetLeft + first.offsetWidth / 2);
  const xN = innerWidth / 2 - (lastD.offsetLeft + lastD.offsetWidth / 2);
  const tp = eio(seg(p, 0.02, 0.88));
  const x = mix(x0, xN, tp);
  track.style.transform = `translate3d(${x}px, -50%, 0)`;
  const step = w + parseFloat(getComputedStyle(track).columnGap || 0);
  dishes.forEach((d) => {
    const cx = x + d.offsetLeft + d.offsetWidth / 2 - innerWidth / 2;
    const dd = cx / step;
    const a = Math.min(Math.abs(dd), 1.4);
    d.style.transform = `scale(${1.12 - 0.4 * Math.min(a, 1)}) rotate(${clamp(dd, -1, 1) * -5}deg)`;
    d.style.opacity = String(1 - 0.5 * Math.min(a, 1.2));
  });
  const idx = Math.round(tp * (dishes.length - 1));
  if (idx !== mActive) setDish(idx);
  const s = 50 + 50 * eio(seg(p, 0.92, 1));
  menu.style.setProperty('--split', s.toFixed(2));
  navSplit(s);
  const out = 1 - seg(p, 0.9, 0.96);
  mInfo.name.parentElement.style.opacity = out;
  track.style.opacity = out;
  mInfo.ghost.style.opacity = out;
  $('.menu__head').style.opacity = out;
}
function setDish(i) {
  const dir = i > mActive ? 1 : -1;
  mActive = i;
  const d = dishes[i];
  dishes.forEach((el, k) => el.classList.toggle('is-on', k === i));
  mInfo.name.textContent = d.dataset.name;
  mInfo.ing.textContent = d.dataset.ing;
  mInfo.all.textContent = d.dataset.all;
  mInfo.ghost.textContent = d.dataset.name;
  mInfo.idx.textContent = String(i + 1).padStart(2, '0');
  if (!reducedMotion) {
    gsap.fromTo(mInfo.name, { yPercent: 50 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'expo.out', overwrite: true });
    gsap.fromTo([mInfo.ing, mInfo.all], { y: 14 * dir, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, delay: 0.05, ease: 'expo.out', overwrite: true });
    gsap.fromTo(mInfo.ghost, { xPercent: -50 + 6 * dir }, { xPercent: -50, duration: 0.8, ease: 'expo.out', overwrite: true });
  }
}
gsap.set(mInfo.ghost, { xPercent: -50, yPercent: -50 });
gsap.timeline({ scrollTrigger: { trigger: menu, pin: true, start: 'top top', end: () => '+=' + innerHeight * 4.6, scrub: 0.7, invalidateOnRefresh: true } })
  .to(mp, { p: 1, ease: 'none', duration: 1, onUpdate: menuRender });
addEventListener('resize', () => requestAnimationFrame(menuRender));
// tilt 3D al puntatore sul panino attivo
if (!isMobile) {
  menu.addEventListener('pointermove', (e) => {
    const d = dishes[mActive];
    if (!d) return;
    const img = d.querySelector('img');
    if (!img) return;
    const rx = (e.clientY / innerHeight - 0.5) * -14, ry = (e.clientX / innerWidth - 0.5) * 18;
    gsap.to(img, { rotateX: rx, rotateY: ry, y: -10, duration: 0.6, ease: 'power3', transformPerspective: 900 });
  });
  menu.addEventListener('pointerleave', () => dishes.forEach((d) => { const i = d.querySelector('img'); if (i) gsap.to(i, { rotateX: 0, rotateY: 0, y: 0, duration: 0.8 }); }));
}

/* ------------------------------------------------------------------ 4 · CULETTO */
const cul = $('#culetto');
scrub($('.culetto__video'), cul, { start: 'top top', end: () => '+=' + (cul.offsetHeight - innerHeight) * 0.86 });
const mRow = $('.marquee__row');
let skew = 0;
const tlC = gsap.timeline({ scrollTrigger: { trigger: cul, start: 'top top', end: 'bottom bottom', scrub: 0.6, onUpdate: (s) => {
  navSplit(100);
  const v = clamp(s.getVelocity() / 3000, -1, 1);
  skew += (v * 12 - skew) * 0.2;
  mRow.style.transform = `translateX(${-s.progress * 38}%) skewX(${-skew}deg)`;
} } });
tlC.from('.culetto__ing', { y: 30, opacity: 0, duration: 0.08 }, 0.08)
  .from('.culetti li', { x: -40, opacity: 0, duration: 0.08, stagger: 0.06 }, 0.32)
  .to('.culetto__copy', { opacity: 0, y: -30, duration: 0.06 }, 0.84)
  .fromTo('.culetto__iris', { clipPath: 'circle(0% at 62% 50%)' }, { clipPath: 'circle(80% at 62% 50%)', duration: 0.12, ease: 'power3.in' }, 0.86)
  .to({}, { duration: 0.02 }, 0.98);

/* ------------------------------------------------------------------ 5 · GASTRONOMIA */
const gas = $('#gastronomia');
scrub($('.gastro__video'), gas, { start: 'top top', end: () => '+=' + (gas.offsetHeight - innerHeight) * 0.8 });
const gq = $$('.gq').map((el) => ({ el, words: splitText(el, 'words') }));
const gWin = [[0.02, 0.15, 0.2], [0.2, 0.36, 0.41], [0.41, 0.56, 0.61], [0.61, 0.74, 0.84]];
const gFrame = $('.gastro__frame'), gCopy = $('.gastro__copy');
let gP = 0;
function gastroRender(p) {
  gq.forEach((q, i) => {
    const [a, b, out] = gWin[i];
    const n = q.words.length;
    q.words.forEach((w, j) => {
      const k = seg(p, a + ((b - a) * j) / n * 0.8, a + ((b - a) * j) / n * 0.8 + (b - a) * 0.2);
      w.style.opacity = 0.08 + 0.92 * k;
      w.style.transform = `translateY(${(1 - k) * 0.5}em)`;
    });
    q.el.style.opacity = (1 - seg(p, out, out + 0.03)) * (p >= a - 0.01 ? 1 : 0);
  });
  gCopy.style.opacity = 1 - seg(p, 0.8, 0.85);
  const m = eio(seg(p, 0.82, 0.97));
  const hv = ((1 - FH) / 2) * 100 * m, sv = `calc(${50 * m}vw - ${(FH * 50 * 9) / 16 * m}vh)`;
  gFrame.style.clipPath = `inset(${hv}vh ${sv} ${hv}vh ${sv} round ${28 * m}px)`;
  gFrame.style.opacity = p > 0.985 && feedFrames.length ? '0' : '1';
  F.pre = p > 0.975;
  navSplit(50);
}
ScrollTrigger.create({ trigger: gas, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { gP = s.progress; }, onLeaveBack: () => { F.pre = false; } });
gsap.ticker.add(() => { const t = gP; if (Math.abs(t - (gastroRender.last ?? -1)) > 0.0005) { gastroRender(t); gastroRender.last = t; } });

/* ------------------------------------------------------------------ 6 · FEED (Three.js) */
const feed = $('#feed');
const fcs = $$('.fc');
const countEl = $('.count');
const fmt = new Intl.NumberFormat('it-IT');
feedNear = ScrollTrigger.create({ trigger: feed, start: 'top bottom+=25%', end: 'bottom top' });
ScrollTrigger.create({
  trigger: feed, start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => { F.p = s.progress; },
  onToggle: (s) => { F.active = s.isActive; },
  onLeave: () => { F.done = true; },
  onEnterBack: () => { F.done = false; },
  onLeaveBack: () => { F.done = false; },
});
gsap.ticker.add(() => {
  const f = F.sp || F.p;
  fcs[0].style.opacity = win(f, 0.08, 0.13, 0.28, 0.32);
  fcs[1].style.opacity = win(f, 0.34, 0.39, 0.5, 0.54);
  fcs[2].style.opacity = win(f, 0.56, 0.61, 0.7, 0.74);
  fcs[3].style.opacity = seg(f, 0.78, 0.83);
  fcs.forEach((el) => { el.style.translate = `0 ${(1 - Number(el.style.opacity)) * 24}px`; });
  countEl.textContent = fmt.format(Math.round(4000000 * eout(seg(f, 0.8, 0.94))));
  if (F.active) navSplit(50);
});

// cuori che salgono mentre si scorre il feed
const hearts = $('.feed__hearts');
let lastHeart = 0;
if (!reducedMotion) {
  ScrollTrigger.create({ trigger: feed, start: 'top bottom', end: 'bottom top', onUpdate: (s) => {
    const now = performance.now();
    if (!F.active || now - lastHeart < 140 || Math.abs(s.getVelocity()) < 60) return;
    lastHeart = now;
    const h = document.createElement('i');
    h.className = 'heart';
    h.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path fill="currentColor" stroke="#000" stroke-width="1.5" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.6 4.5c2.1 0 3.5 1.2 4.4 2.6.9-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21z"/></svg>';
    h.style.setProperty('--dx', `${(Math.random() - 0.5) * 120}px`);
    h.style.setProperty('--r', `${(Math.random() - 0.5) * 60}deg`);
    hearts.appendChild(h);
    setTimeout(() => h.remove(), 2700);
  } });
}

const FEED = [
  { src: 'media/gastronomia-end.jpg', t: "L'Inizio di Tutto", s: 'Una piccola gastronomia locale' },
  { src: 'media/official/story-panino.jpg', t: 'Durante le pause', s: 'Video su TikTok, per gioco' },
  { src: 'media/feed-1.webp', t: 'Ogni giorno', s: 'Panini preparati con passione' },
  { card: 'media/official/p-donato.webp', bg: '#ff4f19', t: 'Donato', s: 'Crudo, burrata e crema di pistacchio' },
  { src: 'media/official/story-banco.jpg', t: 'Il Boom di TikTok', s: 'Una community di follower affezionati' },
  { src: 'media/official/story-duo.jpg', t: 'Una nuova avventura', s: "L'incontro con Steven" },
  { card: 'media/official/p-steven.webp', bg: '#1899f0', t: 'Steven', s: 'Mortadella, stracciatella e crema di basilico' },
  { src: 'media/official/s-napoli.jpg', t: 'Napoli', s: 'Via Pignasecca 29' },
  { src: 'media/feed-2.webp', t: 'Crea il tuo panino', s: 'Massimo 3 ingredienti' },
  { src: 'media/official/s-padova.jpg', t: 'Padova', s: 'Via del santo 64' },
  { card: 'media/brand/mascotte.webp', bg: '#fccb19', t: 'Con Mollica o Senza?', s: 'Dove la semplicità incontra il sorriso', mascot: true },
  { card: 'media/official/c-ammor.webp', bg: '#ff4f19', t: 'Culetto e ammor', s: 'Friarielli, provola, salsicce' },
  { src: 'media/official/s-milano.jpg', t: 'Milano', s: 'Piazza Armando Diaz 1' },
];
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function heartPath(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24);
  ctx.fill(new Path2D('M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.6 4.5c2.1 0 3.5 1.2 4.4 2.6.9-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21z'));
  ctx.restore();
}
async function frameCanvas(d, idx) {
  const W = 540, Hh = 960, R = 36;
  const c = document.createElement('canvas');
  c.width = W; c.height = Hh;
  const ctx = c.getContext('2d');
  rr(ctx, 0, 0, W, Hh, R);
  ctx.save(); ctx.clip();
  const img = await loadImg(d.src || d.card);
  if (d.card) {
    ctx.fillStyle = d.bg; ctx.fillRect(0, 0, W, Hh);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.font = '400 220px "Bebas Neue"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.22; ctx.fillText(d.mascot ? '?' : d.t.split(' ')[0].toUpperCase(), W / 2, Hh * 0.36); ctx.globalAlpha = 1;
    if (img) {
      const mw = d.mascot ? W * 0.86 : W * 1.05;
      const mh = (img.height / img.width) * mw;
      ctx.save(); ctx.translate(W / 2, Hh * (d.mascot ? 0.4 : 0.42)); ctx.rotate(d.mascot ? 0 : -0.14);
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 18;
      ctx.drawImage(img, -mw / 2, -mh / 2, mw, mh); ctx.restore();
    }
  } else if (img) {
    const s = Math.max(W / img.width, Hh / img.height);
    const iw = img.width * s, ih = img.height * s;
    ctx.drawImage(img, (W - iw) / 2, (Hh - ih) / 2, iw, ih);
  } else { ctx.fillStyle = '#222'; ctx.fillRect(0, 0, W, Hh); }
  if (idx > 0) {
    const g = ctx.createLinearGradient(0, Hh * 0.55, 0, Hh);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.78)');
    ctx.fillStyle = g; ctx.fillRect(0, Hh * 0.55, W, Hh * 0.45);
    // barre "storie" in alto
    for (let k = 0; k < 4; k++) { ctx.fillStyle = k <= idx % 4 ? '#fff' : 'rgba(255,255,255,.4)'; rr(ctx, 24 + k * 125, 22, 117, 5, 3); ctx.fill(); }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fccb19'; ctx.font = '400 64px "Bebas Neue"';
    ctx.fillText(d.t.toUpperCase(), 32, Hh - 120, W - 120);
    ctx.fillStyle = '#fff'; ctx.font = '600 25px Montserrat';
    wrap(ctx, d.s, 32, Hh - 78, W - 130, 31);
    // icone generiche
    ctx.fillStyle = '#fff';
    heartPath(ctx, W - 74, Hh - 300, 46);
    ctx.beginPath(); ctx.arc(W - 51, Hh - 208, 21, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - 72, Hh - 128); ctx.lineTo(W - 30, Hh - 146); ctx.lineTo(W - 46, Hh - 106); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  rr(ctx, 2.5, 2.5, W - 5, Hh - 5, R - 2); ctx.lineWidth = 5; ctx.strokeStyle = idx === 0 ? 'rgba(255,255,255,0)' : 'rgba(255,255,255,.9)'; ctx.stroke();
  return c;
}
function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  const lines = [];
  words.forEach((w) => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
  lines.push(line);
  const start = yy - (lines.length - 1) * lh * 0;
  lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, x, start + i * lh));
}
async function buildFeed() {
  try { await Promise.all([document.fonts.load('400 64px "Bebas Neue"'), document.fonts.load('600 25px Montserrat')]); } catch (e) { /* font di sistema */ }
  const list = isMobile ? FEED.filter((_, i) => i !== 9 && i !== 12) : FEED;
  const canvases = await Promise.all(list.map((d, i) => frameCanvas(d, i)));
  canvases.forEach((c, i) => {
    c.className = 'feed__card';
    const sgn = i % 2 ? 1 : -1;
    const x = i === 0 ? 0 : isMobile ? sgn * 0.34 : 0.85 + sgn * 0.62;
    const y = i === 0 ? 0 : (((i * 37) % 5) - 2) * 0.07;
    const ry = i === 0 ? 0 : -sgn * 0.3;
    c.style.zIndex = String(100 - i);
    c.style.visibility = 'hidden';
    feedStage.appendChild(c);
    feedFrames.push({ el: c, x, y, z: -i * 2.3, ry, rz: i === 0 ? 0 : sgn * 0.035, vis: false });
  });
}

/* ------------------------------------------------------------------ 7 · SEDI (pin) */
const sedi = $('#sedi');
const sLis = $$('.sedi__list li');
const sImgs = $$('.sedi__photos img');
const yr = $('.yr');
let sActive = 0, zc = 10;
const sp7 = { p: 0 };
sLis[0].classList.add('is-on');
function setSede(i) {
  if (i === sActive) return;
  const dir = i > sActive ? 1 : -1;
  const prev = sActive;
  sActive = i;
  sLis.forEach((li, k) => li.classList.toggle('is-on', k === i));
  const li = sLis[i];
  if (!reducedMotion) {
    gsap.fromTo(li.querySelector('h3'), { yPercent: 60 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'expo.out', overwrite: true });
    gsap.fromTo(li.querySelectorAll('p, small'), { y: 16 * dir, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: 0.06, stagger: 0.05, ease: 'expo.out', overwrite: true });
  }
  const img = sImgs[i];
  img.style.zIndex = ++zc;
  gsap.fromTo(img, { clipPath: dir > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: reducedMotion ? 0 : 0.75, ease: 'expo.out', overwrite: true });
  const y = li.dataset.y;
  if (y !== sLis[prev].dataset.y) {
    if (reducedMotion) yr.textContent = y;
    else gsap.timeline().to(yr, { yPercent: -110 * dir, duration: 0.22, ease: 'power3.in' }).add(() => { yr.textContent = y; }).fromTo(yr, { yPercent: 110 * dir }, { yPercent: 0, duration: 0.5, ease: 'back.out(1.8)' });
  }
}
gsap.timeline({ scrollTrigger: { trigger: sedi, pin: true, start: 'top top', end: () => '+=' + innerHeight * 5.6, scrub: 0.5, onUpdate: () => navSplit(50) } })
  .to(sp7, { p: 1, ease: 'none', duration: 1, onUpdate: () => {
    const i = Math.min(sLis.length - 1, Math.floor(sp7.p * sLis.length * 0.999));
    setSede(i);
    $('.sedi__bar i').style.transform = `scaleX(${sp7.p})`;
    $('.sedi__photos').style.rotate = `${Math.sin(sp7.p * Math.PI * 4) * 2.5}deg`;
  } });
gsap.from('.sedi__title', { yPercent: 80, opacity: 0, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: sedi, start: 'top 70%' } });

/* ------------------------------------------------------------------ 8 · FINALE + SCELTA */
const fin = $('#finale');
scrub($('.finale__video'), fin, { start: 'top top', end: 'bottom bottom' });
gsap.timeline({ scrollTrigger: { trigger: fin, start: 'top 60%', end: 'top top', scrub: 0.6, onUpdate: () => navSplit(0) } })
  .from('.finale__logo', { scale: 0.6, rotate: -8, opacity: 0, ease: 'back.out(2)' });
const choice = $('#scegli');
const setChoice = (l, r, cx, nv) => { choice.style.setProperty('--cl', l); choice.style.setProperty('--cr', r); choice.style.setProperty('--cx', cx); navSplit(nv); };
$('.choice--con').addEventListener('mouseenter', () => setChoice('1.3fr', '.7fr', '65%', 65));
$('.choice--senza').addEventListener('mouseenter', () => setChoice('.7fr', '1.3fr', '35%', 35));
choice.addEventListener('mouseleave', () => setChoice('1fr', '1fr', '50%', 50));
ScrollTrigger.create({ trigger: choice, start: 'top 60%', end: 'bottom top', onEnter: () => navSplit(50), onEnterBack: () => navSplit(50) });
gsap.fromTo('.choice__row', { clipPath: 'inset(0% 50% 0% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: choice, start: 'top 95%', end: 'top 35%', scrub: 0.6 } });
gsap.from(['.choice__mascot', '.choice__q', '.choice__end .btn'], { y: 50, opacity: 0, duration: 1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.choice__end', start: 'top 85%' } });

autoReveal();

/* ------------------------------------------------------------------ BOOT */
boot([seqIntro], {
  onReady: () => {
    intro();
    buildFeed().then(() => ScrollTrigger.refresh());
    menuRender();
  },
});
