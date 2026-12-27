// Porcobrado — FUMO
// Regia: lo scroll attraversa il fumo. Un solo canvas WebGL in "screen" sopra la pagina: il fumo (fbm con
// domain warping, renderizzato a risoluzione ridotta) si addensa e si dirada tra gli atti, le braci salgono
// sulla brace e nel finale, il panino fotografico in tre strati esplode e si ricompone sul nero.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, mediaReady,
  webglAvailable, noWebGLFallback, customCursor, splitText, reducedMotion, isMobile,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (p, a, b) => { const x = range(p, a, b); return x * x * (3 - 2 * x); };
const coarse = matchMedia('(pointer: coarse)').matches;

if (reducedMotion) document.documentElement.classList.add('reduced');

/* =========================================================================
   SCROLL
   ========================================================================= */
const lenis = smoothScroll();
let scrollVel = 0;
if (lenis) lenis.on('scroll', (e) => { scrollVel = e.velocity || 0; });
else { let last = scrollY; addEventListener('scroll', () => { scrollVel = scrollY - last; last = scrollY; }, { passive: true }); }

// On the road: pin orizzontale (creato per primo, cambia l'altezza della pagina)
const rail = $('.strada__rail');
const railDist = () => Math.max(0, rail.scrollWidth - innerWidth);
gsap.to(rail, {
  x: () => -railDist(), ease: 'none',
  scrollTrigger: {
    trigger: '#strada', start: 'top top', end: () => '+=' + railDist(), pin: true, scrub: 0.7,
    invalidateOnRefresh: true, refreshPriority: 1,
    onUpdate: (st) => gsap.set('.strada__bar i', { scaleX: st.progress }),
  },
});

customCursor();
autoReveal();

const sections = $$('main > section[id]');
const prog = Object.fromEntries(sections.map((s) => [s.id, 0]));
const triggerOf = (sec) => sec.closest('.pin-spacer') || sec;
// Fluidità: niente getBoundingClientRect nel loop (forzava un layout a ogni frame).
// "corrente" = la sezione al centro dello schermo; "near" = la sezione è (anche in parte) a schermo.
let current = sections[0];
const near = Object.fromEntries(sections.map((s) => [s.id, false]));
sections.forEach((sec) => {
  const trigger = triggerOf(sec);
  ScrollTrigger.create({
    trigger, start: 'top top', end: 'bottom bottom',
    onUpdate: (st) => { prog[sec.id] = st.progress; },
    onRefresh: (st) => { prog[sec.id] = st.progress; },
  });
  // #panino sale sopra l'ultimo schermo di #uscita (margin-top negativo): diventa la scena corrente solo in cima
  const curStart = sec.id !== 'panino' ? 'top center' : () => (document.documentElement.classList.contains('no-webgl') ? 'top center' : 'top top');
  ScrollTrigger.create({ trigger, start: curStart, end: 'bottom center', onToggle: (st) => { if (st.isActive) current = sec; } });
  ScrollTrigger.create({ trigger, start: 'top bottom', end: 'bottom top', onToggle: (st) => { near[sec.id] = st.isActive; } });
  // i video si scaricano per intero solo quando la sezione si avvicina
  const v = sec.querySelector('video');
  if (v) ScrollTrigger.create({ trigger, start: 'top 300%', end: 'bottom -100%', onEnter: () => { v.preload = 'auto'; }, onEnterBack: () => { v.preload = 'auto'; } });
});
const findCurrent = () => current;

/* ---------- HUD: atti, ore, nome scena ---------- */
const nav = $('.nav');
const hudH = $('.hud__h');
const hudName = $('.hud__name');
const actDots = $$('.hud__acts i');
let clockFrom = 0, clockTo = 1;
function measureClock() {
  const a = $('#affumicatura'), u = $('#uscita');
  clockFrom = a.getBoundingClientRect().top + scrollY - innerHeight * 0.3;
  clockTo = u.getBoundingClientRect().top + scrollY + u.offsetHeight * 0.45;
}
ScrollTrigger.addEventListener('refresh', measureClock);
let lastHours = -1, lastName = '';
function updateHud() {
  const h = Math.round(range(scrollY, clockFrom, clockTo) * 100);
  if (h !== lastHours) { lastHours = h; hudH.textContent = h >= 100 ? '100+' : String(h).padStart(3, '0'); }
  const name = current.dataset.name || '';
  if (name !== lastName) {
    lastName = name;
    gsap.to(hudName, { yPercent: -50, autoAlpha: 0, duration: 0.15, ease: 'power2.in', overwrite: true, onComplete: () => {
      hudName.textContent = name;
      gsap.fromTo(hudName, { yPercent: 50, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.3, ease: 'power3.out' });
    } });
  }
  const act = current.dataset.act !== undefined ? +current.dataset.act : (scrollY > clockTo ? 3 : -1);
  actDots.forEach((d, i) => { d.classList.toggle('is-on', i === act); d.classList.toggle('is-done', i < act); });
  nav.classList.toggle('has-logo', current.id !== 'nebbia' || prog.nebbia > 0.12);
}

/* =========================================================================
   VIDEO: scrub del currentTime con smorzamento (keyframe ogni 12 frame)
   ========================================================================= */
// Un solo seek per frame su tutta la pagina, mai mentre il video sta già cercando, agganciato ai
// fotogrammi reali (24 fps, all-intra): niente seek "a vuoto" tra due fotogrammi uguali.
function scrubber(video) {
  const o = { video, ready: false, cur: 0, target: 0 };
  video.pause();
  const on = () => { o.ready = true; };
  if (video.readyState >= 1) on(); else video.addEventListener('loadedmetadata', on, { once: true });
  o.set = (f) => { o.target = clamp(f); };
  o.tick = () => {
    if (!o.ready || reducedMotion) return false;
    const d = video.duration || 1;
    const t = o.target * (d - 0.08);
    o.cur += (t - o.cur) * 0.35;
    if (Math.abs(t - o.cur) < 0.005) o.cur = t;
    const f = Math.round(o.cur * 24) / 24;
    if (video.seeking || Math.abs(video.currentTime - f) < 0.02) return false;
    video.currentTime = f;
    return true;
  };
  return o;
}
const heroVideo = $('.nebbia__video');
const vids = {
  nebbia: scrubber(heroVideo),
  affumicatura: scrubber($('#affumicatura video')),
  marinatura: scrubber($('#marinatura video')),
  brace: scrubber($('#brace video')),
  uscita: scrubber($('.uscita__video')),
};

/* =========================================================================
   01 · NEBBIA
   ========================================================================= */
const libs = $$('.lib');
const nebTL = gsap.timeline({ scrollTrigger: { trigger: '#nebbia', start: 'top top', end: 'bottom bottom', scrub: 0.7 } });
nebTL
  .to('.scrollcue', { autoAlpha: 0, duration: 0.03 }, 0)
  .to('.nebbia__brand', { yPercent: -18, scale: 0.72, autoAlpha: 0, ease: 'power2.in', duration: 0.14 }, 0.02)
  .fromTo('.nebbia__video', { scale: 1.12 }, { scale: 1, ease: 'none', duration: 0.95 }, 0)
  .to('.liberi__intro', { autoAlpha: 1, duration: 0.05 }, 0.2);
libs.forEach((l, i) => {
  nebTL.fromTo(l, { autoAlpha: 0, x: (i % 2 ? -1 : 1) * 160, skewX: (i % 2 ? 8 : -8) }, { autoAlpha: 1, x: 0, skewX: 0, duration: 0.07, ease: 'power3.out' }, 0.26 + i * 0.09);
});
nebTL
  .to(['.liberi__intro', ...libs], { autoAlpha: 0, y: -60, stagger: 0.01, duration: 0.06, ease: 'power2.in' }, 0.72)
  .fromTo('.nebbia__tag', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.8)
  .to('.nebbia__tag', { autoAlpha: 0, duration: 0.03 }, 0.94)
  .to({}, { duration: 0.01 }, 0.99);

/* =========================================================================
   02 · IDEA — slot del manifesto
   ========================================================================= */
const reel = $('.slot__reel');
const reelItems = $$('span', reel);
const archImgs = $$('.arch img');
const ARCH_FOR = [0, 0, 1, 1, 2, 2, 3];
let archShown = 0;
function showArch(i) {
  if (i === archShown) return;
  const prev = archShown; archShown = i;
  const img = archImgs[i];
  gsap.set(img, { zIndex: 2 }); gsap.set(archImgs[prev], { zIndex: 1 });
  archImgs.forEach((im, k) => { if (k !== i && k !== prev) gsap.set(im, { zIndex: 0, clipPath: 'inset(100% 0 0 0)' }); });
  gsap.fromTo(img, { clipPath: i > prev ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)', scale: 1.18 }, { clipPath: 'inset(0% 0 0 0)', scale: 1.02, duration: 1.05, ease: 'expo.out', overwrite: true });
}
gsap.timeline({ scrollTrigger: { trigger: '#idea', start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
  .from('.idea__q', { autoAlpha: 0, y: 40, duration: 0.06 }, 0.02)
  .from('.arch', { clipPath: 'inset(100% 0 0 0 round 999px 999px 18px 18px)', duration: 0.1, ease: 'power2.out' }, 0.03)
  .from('.slot', { autoAlpha: 0, duration: 0.05 }, 0.06)
  .to('.slot', { autoAlpha: 0, y: -40, duration: 0.04 }, 0.86)
  .fromTo('.idea__end', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: 'power3.out' }, 0.89)
  .to({}, { duration: 0.01 }, 0.99);
let reelH = 0;
ScrollTrigger.addEventListener('refresh', () => { reelH = reelItems[0].offsetHeight; });
let lastIdx = -1;
function updateSlot(p) {
  const n = reelItems.length - 1;
  const f = range(p, 0.1, 0.84) * n;
  const k = Math.floor(f), fr = f - k;
  const idx = Math.min(n, k + smooth(fr, 0.55, 1));
  if (idx === lastIdx) return;
  lastIdx = idx;
  const h = reelH || (reelH = reelItems[0].offsetHeight);
  reel.style.transform = `translate3d(0,${(-idx * h).toFixed(1)}px,0)`;
  showArch(ARCH_FOR[Math.min(n, Math.round(idx))]);
}

/* =========================================================================
   04-06 · ATTI
   ========================================================================= */
function actIntro(id) {
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#' + id, start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
  return tl;
}
const affTL = actIntro('affumicatura');
affTL
  .fromTo('#affumicatura .act__num', { autoAlpha: 0, scale: 1.25, yPercent: -40 }, { autoAlpha: 1, scale: 1, yPercent: -50, duration: 0.14, ease: 'power3.out' }, 0.04)
  .to('#affumicatura .act__num', { yPercent: -62, duration: 0.7, ease: 'none' }, 0.18)
  .from('#affumicatura .kicker', { autoAlpha: 0, y: 20, duration: 0.05 }, 0.08)
  .from('#affumicatura .act__title', { autoAlpha: 0, y: 60, skewY: 4, duration: 0.08, ease: 'power3.out' }, 0.1)
  .from('#affumicatura .act__quote', { autoAlpha: 0, y: 30, duration: 0.06 }, 0.18)
  .from('#affumicatura .woods li', { autoAlpha: 0, y: -80, rotate: 18, stagger: 0.04, duration: 0.07, ease: 'back.out(2)' }, 0.3)
  .from('#affumicatura .act__photo', { autoAlpha: 0, y: 120, rotate: 14, duration: 0.09, ease: 'power3.out' }, 0.44)
  .to('#affumicatura .act__copy, #affumicatura .woods, #affumicatura .act__photo', { autoAlpha: 0, y: -50, duration: 0.06, ease: 'power2.in' }, 0.84)
  .to({}, { duration: 0.01 }, 0.99);

const ring = $('.ring__rot');
$$('span', ring).forEach((s, i) => s.style.setProperty('--i', i));
const mariTL = actIntro('marinatura');
mariTL
  .fromTo('#marinatura .act__num', { autoAlpha: 0, scale: 1.25, yPercent: -40 }, { autoAlpha: 1, scale: 1, yPercent: -50, duration: 0.14, ease: 'power3.out' }, 0.1)
  .to('#marinatura .act__num', { yPercent: -62, duration: 0.7, ease: 'none' }, 0.24)
  .from('#marinatura .kicker', { autoAlpha: 0, y: 20, duration: 0.05 }, 0.12)
  .from('#marinatura .act__title', { autoAlpha: 0, y: 60, skewY: 4, duration: 0.08, ease: 'power3.out' }, 0.14)
  .from('#marinatura .act__quote', { autoAlpha: 0, y: 30, duration: 0.06 }, 0.22)
  .fromTo('.ring', { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.12, ease: 'power3.out' }, 0.2)
  .to('#marinatura .act__copy, .ring', { autoAlpha: 0, y: -50, duration: 0.06, ease: 'power2.in' }, 0.88)
  .to({}, { duration: 0.01 }, 0.99);

// brace: parole che si accendono una a una
const burn = $('.burn');
burn.innerHTML = burn.textContent.trim().split(/\s+/).map((w) => `<span class="bw" aria-hidden="true">${w}</span>`).join(' ');
const bws = $$('.bw', burn);
const braceTL = actIntro('brace');
braceTL
  .fromTo('.brace__flood', { yPercent: 100 }, { yPercent: 0, duration: 0.14, ease: 'power2.inOut' }, 0)
  .fromTo('.brace__media', { clipPath: 'circle(0% at 50% 62%)' }, { clipPath: 'circle(80% at 50% 62%)', duration: 0.16, ease: 'power2.inOut' }, 0.17)
  .fromTo('#brace .act__num', { autoAlpha: 0, scale: 1.25, yPercent: -40 }, { autoAlpha: 1, scale: 1, yPercent: -50, duration: 0.12, ease: 'power3.out' }, 0.26)
  .to('#brace .act__num', { yPercent: -60, duration: 0.6, ease: 'none' }, 0.38)
  .from('#brace .kicker', { autoAlpha: 0, y: 20, duration: 0.05 }, 0.08)
  .from('.brace__big', { autoAlpha: 0, y: 60, scale: 0.9, duration: 0.08, ease: 'back.out(1.6)' }, 0.09)
  .from('.burn', { autoAlpha: 0, duration: 0.04 }, 0.3)
  .to(bws, { opacity: 1, color: '#fff', stagger: 0.012, duration: 0.02, ease: 'none' }, 0.34)
  .from('.brace__nat', { autoAlpha: 0, y: 20, duration: 0.05 }, 0.8)
  .to('#brace .act__copy', { autoAlpha: 0, y: -50, duration: 0.05, ease: 'power2.in' }, 0.93)
  .to({}, { duration: 0.01 }, 0.99);

/* =========================================================================
   07 · USCITA — due tempi netti
   1) il titolo esplode (lettere e brandelli della fascia rossa volano verso la camera)
   2) resta il panino da solo, pulito, con un lento push-in; poi si spegne e passa al panino 3D (sez. 08),
      che esplode solo quando davanti non c'è più niente.
   Riferimento: docs/gsap 029 word_scatter_scroll (parole che si disperdono e si ricompongono con lo scrub),
   riscritto in 3D. Tutto è scrubbato: scorrendo in su il titolo si ricompone.
   ========================================================================= */
const U = {
  iris: 0, irisEnd: 0.14,          // il cerchio si apre sul video
  vidEnd: 0.66,                    // il video arriva al panino
  kIn: 0.5, aIn: 0.52, bIn: 0.58,  // il titolo si compone
  crack: 0.7, blast: 0.725,        // la fascia si incrina, poi tutto esplode
  clean: 0.86,                     // da qui: solo il panino
  dark: 0.92,                      // il video si spegne (fino a 1)
};
const LITE = isMobile || coarse; // touch/mobile: parole invece di lettere, meno brandelli, niente blur
const uK = $('.uscita__k'), uA = $('.ut--a'), uB = $('.ut--b');
// generatore con seme fisso: l'esplosione è sempre la stessa, avanti e indietro
let seed = 1307;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rnd();
const sgn = () => (rnd() < 0.5 ? -1 : 1);

const uscTL = gsap.timeline({ scrollTrigger: { trigger: '#uscita', start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true } });
uscTL
  .fromTo('.uscita__iris', { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: U.irisEnd, ease: 'power2.inOut' }, U.iris)
  .to('.uscita__k', { autoAlpha: 1, duration: 0.05 }, U.kIn)
  .fromTo('.ut--a', { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power3.out' }, U.aIn)
  .fromTo('.ut--b', { autoAlpha: 0, y: 50, scale: 1.3 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.07, ease: 'back.out(2)' }, U.bIn)
  // la sfumatura scura sotto al titolo se ne va con il titolo: il panino resta pulito
  .fromTo('.s-uscita .sticky', { '--shade': 1 }, { '--shade': 0, duration: U.clean - U.blast, ease: 'power1.in' }, U.blast)
  // il video si spegne nel nero: da lì emerge il panino 3D
  .fromTo('.uscita__dark', { opacity: 0 }, { opacity: 1, duration: 0.995 - U.dark, ease: 'power1.in' }, U.dark);

if (reducedMotion) {
  // movimento ridotto: il titolo si dissolve e basta
  uscTL.to('.uscita__copy', { autoAlpha: 0, duration: 0.06 }, U.blast);
} else {
  // push-in lento e continuo sul panino del video
  uscTL.fromTo('.uscita__iris', { scale: 1 }, { scale: 1.12, duration: 1 - U.crack, ease: 'power1.in' }, U.crack);

  const kW = splitText(uK, 'words');
  const aP = splitText(uA, LITE ? 'words' : 'chars');
  const bP = splitText(uB, LITE ? 'words' : 'chars');

  /* fascia rossa in brandelli: bordi strappati condivisi tra vicini, così a riposo combaciano */
  const N = LITE ? 5 : 9;
  const edges = [];
  for (let i = 0; i <= N; i++) {
    const base = (i / N) * 100 + (i > 0 && i < N ? rr(-2.5, 2.5) : 0);
    const j = i > 0 && i < N ? 3.2 : 0;
    edges.push([0, 30, 62, 100].map((y) => [i === 0 ? -0.5 : i === N ? 100.5 : base + rr(-j, j), y]));
  }
  const band = document.createElement('span');
  band.className = 'ut__band';
  const shadow = document.createElement('span');
  shadow.className = 'ut__shadow';
  const shards = [];
  for (let i = 0; i < N; i++) {
    const L = edges[i], R = edges[i + 1].slice().reverse();
    const poly = [...L, ...R].map(([x, y]) => `${x.toFixed(2)}% ${y}%`).join(',');
    const cx = (L.reduce((a, p) => a + p[0], 0) + R.reduce((a, p) => a + p[0], 0)) / 8;
    const sh = document.createElement('i');
    sh.style.clipPath = `polygon(${poly})`;
    sh.style.transformOrigin = `${cx.toFixed(1)}% 50%`;
    band.appendChild(sh);
    shards.push({ el: sh, nx: cx / 50 - 1 });
  }
  uB.prepend(shadow, band);

  // parametri casuali (fissi) per ogni frammento; le distanze dipendono dallo schermo (ricalcolate al refresh)
  const frag = (el, nx, ny, kind) => ({
    el, nx, ny, kind, jx: rr(-0.18, 0.18), dx: rr(0.35, 0.8), dy: rr(0.2, 0.6), jy: rr(-0.2, 0.2),
    z: kind === 'band' ? rr(120, 420) : rr(260, 640),
    rx: rr(120, 480) * sgn(), ry: rr(100, 420) * sgn(), rz: rr(20, 140) * sgn(),
    delay: Math.abs(nx) * 0.02 + rr(0, 0.014), // dal centro verso i bordi: lo scoppio parte dal cuore del titolo
  });
  const line = (list, ny, kind) => list.map((el, i) => frag(el, list.length > 1 ? (i / (list.length - 1)) * 2 - 1 : 0, ny, kind));
  const frags = [
    ...line(kW, -1.5, 'k'),
    ...line(aP, -0.9, 'c'),
    ...line(bP, 0.55, 'c'),
    ...shards.map((s) => frag(s.el, s.nx, 0.8, 'band')),
  ];

  // 1) la crepa: l'ombra sparisce, i brandelli si scostano appena, le lettere tremano
  uscTL.to(shadow, { autoAlpha: 0, duration: 0.02 }, U.crack);
  frags.forEach((f) => {
    if (f.kind === 'band') uscTL.to(f.el, { x: f.nx * 10, y: rr(-4, 4), rotationZ: rr(-3, 3), duration: U.blast - U.crack, ease: 'power2.out' }, U.crack);
    else if (f.kind === 'c') uscTL.to(f.el, { y: rr(-7, 7), rotationZ: rr(-7, 7), duration: U.blast - U.crack, ease: 'power2.out' }, U.crack);
  });
  // 2) lo scoppio: verso la camera e ai lati, con rotazione 3D, scala (prospettiva) e blur
  const DUR = 0.11;
  frags.forEach((f) => {
    const t = U.blast + f.delay;
    const vx = () => (f.nx * (0.35 + f.dx) + f.jx) * innerWidth * (f.kind === 'band' ? 0.55 : 0.62);
    const vy = () => (f.ny * f.dy + f.jy) * innerHeight * (f.kind === 'band' ? 0.9 : 0.75);
    uscTL.to(f.el, {
      x: vx, y: vy, z: f.z, rotationX: f.rx, rotationY: f.ry, rotationZ: f.rz,
      duration: DUR, ease: 'power2.out',
    }, t);
    const fade = { autoAlpha: 0, duration: DUR * 0.55, ease: 'power1.in' };
    if (!LITE && f.kind !== 'band') { fade.filter = 'blur(12px)'; uscTL.set(f.el, { filter: 'blur(0px)' }, t); }
    uscTL.to(f.el, fade, t + DUR * 0.4);
  });
}
uscTL.to({}, { duration: 0.001 }, 0.999);

/* =========================================================================
   08 · PANINO — callout
   ========================================================================= */
// Tempi del panino 3D: compare pulito (respiro, push-in), POI esplode, solo dopo arrivano titolo e callout.
const P = { appear: 0.05, burst: 0.14, burstEnd: 0.3, head: 0.31, headOut: 0.4, rejoin: 0.84, rejoinEnd: 0.93 };
const CO = [[0.42, 0.54], [0.54, 0.65], [0.65, 0.75], [0.75, 0.84]];
const cos = $$('.co');
const panTL = gsap.timeline({ scrollTrigger: { trigger: '#panino', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
panTL.fromTo('.panino__meter', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.03 }, 0)
  .fromTo('.panino__head .kicker', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.04 }, P.head);
const panChars = splitText($('.panino__title'), 'chars');
panTL.fromTo(panChars, { yPercent: 110, rotate: 8 }, { yPercent: 0, rotate: 0, stagger: 0.004, duration: 0.05, ease: 'back.out(2)' }, P.head + 0.01)
  .to('.panino__head', { autoAlpha: 0, y: -30, duration: 0.03 }, P.headOut - 0.03);
cos.forEach((c, i) => {
  const [a, b] = CO[i];
  panTL.fromTo(c, { autoAlpha: 0, y: 24, '--draw': 0 }, { autoAlpha: 1, y: 0, '--draw': 1, duration: 0.04, ease: 'power3.out' }, a)
    .to(c, { autoAlpha: 0, y: -20, duration: 0.03, ease: 'power2.in' }, b - 0.03);
});
panTL.fromTo('.panino__end', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: 'power3.out' }, 0.88)
  .to({}, { duration: 0.01 }, 0.99);

/* =========================================================================
   09 · PREMI — timbri
   ========================================================================= */
$$('.stamp').forEach((s, i) => {
  gsap.fromTo(s, { scale: 1.7, autoAlpha: 0, rotate: () => parseFloat(getComputedStyle(s).getPropertyValue('--r')) + (i % 2 ? 24 : -24) }, {
    scale: 1, autoAlpha: 1, rotate: () => parseFloat(getComputedStyle(s).getPropertyValue('--r')),
    ease: 'power4.in',
    scrollTrigger: { trigger: '.stamps', start: `top ${96 - i * 6}%`, end: `top ${70 - i * 6}%`, scrub: 0.5 },
  });
});
const countEl = $('.count');
ScrollTrigger.create({
  trigger: '.big-num', start: 'top 85%', once: true,
  onEnter: () => { const o = { v: 0 }; gsap.to(o, { v: 3000, duration: 2, ease: 'power3.out', onUpdate: () => { countEl.textContent = Math.round(o.v); } }); },
});

/* =========================================================================
   11 · CASA
   ========================================================================= */
gsap.timeline({ scrollTrigger: { trigger: '#casa', start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
  .fromTo('.casa__bg', { scale: 1.25 }, { scale: 1.05, duration: 1, ease: 'none' }, 0)
  .from('.casa__logo', { autoAlpha: 0, y: 30, scale: 0.9, duration: 0.14 }, 0.04)
  .from('.casa__title span', { autoAlpha: 0, yPercent: 60, stagger: 0.06, duration: 0.14, ease: 'power3.out' }, 0.12)
  .from('.casa__ctas, .casa__store, .social', { autoAlpha: 0, y: 30, stagger: 0.05, duration: 0.12 }, 0.36)
  .to({}, { duration: 0.01 }, 0.99);

/* ---------- microinterazioni: tilt card, CTA magnetica ---------- */
if (!isMobile && matchMedia('(pointer: fine)').matches) {
  $$('.card, .act__photo').forEach((card) => {
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3' });
    gsap.set(card, { transformPerspective: 900 });
    card.addEventListener('pointermove', (e) => {
      const b = card.getBoundingClientRect();
      rx(-((e.clientY - b.top) / b.height - 0.5) * 12); ry(((e.clientX - b.left) / b.width - 0.5) * 14);
    });
    card.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
  // CTA magnetiche (pulsanti e card dello shop)
  $$('.cta, .nav__cta, .box').forEach((cta) => {
    const k = cta.classList.contains('box') ? 0.06 : 0.3;
    const cx = gsap.quickTo(cta, 'x', { duration: 0.4, ease: 'power3' });
    const cy = gsap.quickTo(cta, 'y', { duration: 0.4, ease: 'power3' });
    cta.addEventListener('pointermove', (e) => { const b = cta.getBoundingClientRect(); cx((e.clientX - b.left - b.width / 2) * k); cy((e.clientY - b.top - b.height / 2) * k * 1.3); });
    cta.addEventListener('pointerleave', () => { cx(0); cy(0); });
  });
}

/* ---------- SHOP: le box entrano dal fumo ---------- */
gsap.from('.box', {
  autoAlpha: 0, y: 80, rotate: (i) => (i - 1) * 4, stagger: 0.12, duration: 1, ease: 'power3.out',
  scrollTrigger: { trigger: '.shop__grid', start: 'top 85%' },
});

/* =========================================================================
   SCENA WEBGL
   ========================================================================= */
const NOISE = /* glsl */`
float h2(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; mat2 m = mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<OCT;i++){ s+=a*n2(p); p=m*p; a*=.5; } return s; }
// campo di distorsione: bassa frequenza, bastano meno ottave (stessa forma, ~30% di calcolo in meno)
float fbmW(vec2 p){ float a=.5, s=0.; mat2 m = mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<WOCT;i++){ s+=a*n2(p); p=m*p; a*=.5; } return s + a*.5; }`;

let api = null;
function buildStage() {
  const stage = createStage({ fov: 34, cameraPosition: [0, 0, 9], exposure: 1, dprMax: 1.5 });
  const { scene, camera, renderer } = stage;
  const canvas = renderer.domElement;
  const LOW = isMobile;
  const OCT = LOW ? 4 : 5;
  const WOCT = LOW ? 2 : 3;

  /* ---------- fumo: render target a bassa risoluzione (il filtro lineare lo ammorbidisce) ---------- */
  const SCALE = LOW ? 0.28 : 0.36;
  const rt = new THREE.WebGLRenderTarget(16, 16, { depthBuffer: false, stencilBuffer: false });
  const smokeU = {
    uTime: { value: 0 }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) },
    uDensity: { value: 1 }, uWhite: { value: 0 }, uWarm: { value: 0.3 }, uRise: { value: 0.3 }, uBottom: { value: 0 },
    uHole: { value: 0 }, uPtr: { value: new THREE.Vector2(0.5, 0.5) }, uShift: { value: 0 },
    uTint: { value: new THREE.Color(0.86, 0.82, 0.76) }, uGlow: { value: new THREE.Color(1.0, 0.42, 0.16) },
  };
  const smokeMat = new THREE.ShaderMaterial({
    uniforms: smokeU, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `#define OCT ${OCT}
      #define WOCT ${WOCT}
      precision highp float;
      varying vec2 vUv;
      uniform float uTime, uDensity, uWhite, uWarm, uRise, uBottom, uHole, uShift;
      uniform vec2 uRes, uPtr; uniform vec3 uTint, uGlow;
      ${NOISE}
      void main(){
        float asp = uRes.x / uRes.y;
        vec2 p = (vUv - .5) * vec2(asp, 1.) * 2.2;
        p.y -= uShift;
        float t = uTime;
        vec2 q = vec2(fbmW(p + vec2(0., t*.10)), fbmW(p + vec2(5.2, 1.3) - vec2(t*.06, 0.)));
        vec2 r = vec2(fbmW(p + 3.2*q + vec2(1.7, 9.2) - vec2(0., t*(.18 + uRise*.5))),
                      fbmW(p + 3.2*q + vec2(8.3, 2.8) + vec2(t*.05, 0.)));
        float f = fbm(p + 2.6*r - vec2(0., t*uRise*.6));
        float f2 = fbm(p*.55 + 1.6*r + vec2(3., -t*(.08 + uRise*.4)));
        float s = smoothstep(.28, .95, f) * .85 + smoothstep(.35, .9, f2) * .55;
        s *= mix(1., smoothstep(1.05, -.1, vUv.y), uBottom);
        vec2 d = (vUv - uPtr) * vec2(asp, 1.);
        float hole = smoothstep(.04, .42, length(d + (r - .5) * .12));
        s *= mix(1., hole, uHole);
        vec3 col = mix(uTint, uGlow, clamp(f2 * uWarm * 1.6, 0., 1.)) * s * uDensity;
        col += uGlow * pow(f2, 3.) * uWarm * .35 * uDensity * (1. - vUv.y);
        col += vec3(.95, .93, .89) * uWhite * (.72 + .28 * f);
        gl_FragColor = vec4(min(col, vec3(1.)), 1.);
      }`,
  });
  const smokeScene = new THREE.Scene();
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const smokeQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), smokeMat);
  smokeQuad.frustumCulled = false;
  smokeScene.add(smokeQuad);
  // composito nella scena principale (dietro a tutto). Niente più mix-blend-mode:screen sul canvas a tutto
  // schermo: il colore esce premoltiplicato con alpha = canale massimo, che sopra la pagina equivale allo "screen"
  // per il fumo grigio (c + b·(1−c)) ma si compone come un normale layer trasparente.
  const comp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tMap: { value: rt.texture } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.); }',
    fragmentShader: 'varying vec2 vUv; uniform sampler2D tMap; void main(){ vec3 c = texture2D(tMap, vUv).rgb; gl_FragColor = vec4(c, max(c.r, max(c.g, c.b))); }',
  }));
  comp.frustumCulled = false; comp.renderOrder = -10;
  scene.add(comp);
  function sizeRT(w, h) { rt.setSize(Math.max(64, Math.round(w * SCALE)), Math.max(64, Math.round(h * SCALE))); smokeU.uRes.value.set(w, h); }
  sizeRT(innerWidth, innerHeight);
  stage.onResize(sizeRT);
  rt.texture.minFilter = THREE.LinearFilter;

  /* ---------- braci ---------- */
  const N = LOW ? 260 : 760;
  const eg = new THREE.BufferGeometry();
  const ep = new Float32Array(N * 3), es = new Float32Array(N);
  for (let i = 0; i < N; i++) { ep[i * 3] = (Math.random() - 0.5) * 16; ep[i * 3 + 1] = Math.random() * 12; ep[i * 3 + 2] = (Math.random() - 0.5) * 6; es[i] = Math.random(); }
  eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  eg.setAttribute('seed', new THREE.BufferAttribute(es, 1));
  const emberU = { uTime: { value: 0 }, uAmt: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uLift: { value: 0 } };
  const embers = new THREE.Points(eg, new THREE.ShaderMaterial({
    uniforms: emberU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `uniform float uTime, uPR, uAmt, uLift; attribute float seed; varying float vA; varying float vS;
      void main(){
        vec3 p = position;
        float sp = .35 + seed * .9;
        float y = mod(p.y + uTime * sp + uLift, 12.) - 6.;
        p.x += sin(uTime * (.6 + seed) + seed * 40.) * .45 + sin(y * .8 + seed * 9.) * .3;
        p.z += cos(uTime * .5 + seed * 20.) * .3;
        p.y = y;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        float fl = .55 + .45 * sin(uTime * (6. + seed * 9.) + seed * 70.);
        vA = uAmt * fl * smoothstep(-6., -3.5, y) * (1. - smoothstep(2., 6., y));
        vS = seed;
        gl_PointSize = (2. + seed * 5.) * uPR * (9. / -mv.z);
      }`,
    fragmentShader: `varying float vA; varying float vS;
      void main(){ vec2 c = gl_PointCoord - .5; float d = length(c); if (d > .5) discard;
        float g = smoothstep(.5, 0., d);
        vec3 col = mix(vec3(1., .32, .06), vec3(1., .78, .4), g * (.5 + vS * .5));
        vec3 o = col * g * vA; gl_FragColor = vec4(o, max(o.r, max(o.g, o.b))); }`,
  }));
  embers.frustumCulled = false;
  embers.renderOrder = 5;
  scene.add(embers);

  /* ---------- panino: tre strati fotografici ---------- */
  const pan = new THREE.Group();
  const root = new THREE.Group();
  root.add(pan);
  scene.add(root);
  pan.visible = false;
  const loader = new THREE.TextureLoader();
  const S = 3.0 / 1444; // unità mondo per pixel originale
  const defs = [
    // file, larghezza px orig, altezza px orig, y composto, y esploso, z esploso
    { k: 'bot', file: 'bun-bottom', w: 1438, h: 335, yc: -0.98, ye: -1.62, ze: -0.5, ro: 1 },
    { k: 'meat', file: 'meat', w: 1573, h: 780, yc: -0.18, ye: 0.0, ze: 0.25, ro: 2 },
    { k: 'top', file: 'bun-top', w: 1444, h: 558, yc: 0.62, ye: 1.55, ze: 0.6, ro: 3 },
  ];
  const layers = {};
  defs.forEach((d) => {
    const W = d.w * S, H = d.h * S;
    const g = new THREE.PlaneGeometry(W, H, 40, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); pos.setZ(i, -(x * x) / (2 * 3.2)); }
    g.computeVertexNormals();
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, color: 0xffffff, opacity: 0 });
    loader.load(`media/tex/${d.file}.webp`, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); m.map = t; m.needsUpdate = true; mesh.visible = true; });
    const mesh = new THREE.Mesh(g, m);
    mesh.visible = false;
    mesh.renderOrder = 10 + d.ro;
    pan.add(mesh);
    layers[d.k] = { mesh, m, d, hi: 1 };
  });
  // alone caldo dietro al panino
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,120,50,1)'); gr.addColorStop(0.35, 'rgba(214,0,28,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, premultipliedAlpha: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false, opacity: 0 }));
  glow.position.z = -1.5; glow.renderOrder = 8;
  root.add(glow);
  // fili di fumo in primo piano: il piano copre tutto lo schermo, quindi si disegna in un render target a metà
  // risoluzione (scena a parte, stessa camera) e si compone sopra al panino in additivo.
  const wispU = { uTime: { value: 0 }, uAmt: { value: 0 } };
  const wisp = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), new THREE.ShaderMaterial({
    uniforms: wispU, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `#define OCT ${LOW ? 3 : 4}
      #define WOCT ${LOW ? 2 : 3}
      varying vec2 vUv; uniform float uTime, uAmt; ${NOISE}
      void main(){ vec2 p = vUv * vec2(3., 2.2);
        float w = fbm(p + vec2(fbmW(p + vec2(0., -uTime*.2)), fbmW(p*1.3 + 4. - vec2(0., uTime*.25))) * 1.8 - vec2(0., uTime*.12));
        float a = smoothstep(.45, .9, w) * smoothstep(0., .25, vUv.x) * smoothstep(1., .75, vUv.x) * smoothstep(0., .3, vUv.y) * smoothstep(1., .6, vUv.y);
        gl_FragColor = vec4(vec3(.85, .78, .7) * a * uAmt, 1.); }`,
  }));
  wisp.position.z = 1.6;
  const wroot = new THREE.Group(); wroot.add(wisp);
  const wispScene = new THREE.Scene(); wispScene.add(wroot);
  const rtW = new THREE.WebGLRenderTarget(16, 16, { depthBuffer: false, stencilBuffer: false });
  const sizeW = (w, h) => rtW.setSize(Math.max(64, Math.round(w * 0.5)), Math.max(64, Math.round(h * 0.5)));
  sizeW(innerWidth, innerHeight); stage.onResize(sizeW);
  const wispComp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tMap: { value: rtW.texture } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'varying vec2 vUv; uniform sampler2D tMap; void main(){ vec3 c = texture2D(tMap, vUv).rgb; gl_FragColor = vec4(c, max(c.r, max(c.g, c.b))); }',
  }));
  wispComp.frustumCulled = false; wispComp.renderOrder = 20;
  scene.add(wispComp);

  /* ---------- stato guidato dallo scroll ---------- */
  const st = { density: 1, white: 0, warm: 0.3, rise: 0.3, bottom: 0, hole: 0, ember: 0, shift: 0 };
  const tgt = { ...st };
  let intro = reducedMotion ? 0 : 1;
  const introObj = { v: intro };
  let time = 0;
  const tint = smokeU.uTint.value, glowC = smokeU.uGlow.value;
  const tintT = new THREE.Color(), glowT = new THREE.Color();

  function targets() {
    const id = current.id, p = prog[id];
    Object.assign(tgt, { density: 0, white: 0, warm: 0.25, rise: 0.3, bottom: 0, hole: 0, ember: 0 });
    tintT.setRGB(0.86, 0.82, 0.76); glowT.setRGB(1, 0.42, 0.16);
    switch (id) {
      case 'nebbia':
        tgt.density = lerp(1.05, 0.2, smooth(p, 0.02, 0.5)) + smooth(p, 0.8, 1) * 0.4;
        tgt.white = smooth(p, 0.9, 1) * 1.05;
        tgt.hole = coarse ? 0 : 1 - smooth(p, 0.3, 0.6);
        break;
      case 'idea':
        tgt.white = 1.05 * (1 - smooth(p, 0, 0.07));
        break;
      case 'ore':
        tgt.density = 0.5; tgt.bottom = 1; tgt.rise = 0.6; tintT.setRGB(0.55, 0.52, 0.48);
        break;
      case 'affumicatura':
        tgt.density = lerp(0.85, 0.5, smooth(p, 0, 0.3)); tgt.rise = 0.55; tgt.warm = 0.45;
        tgt.white = smooth(p, 0.86, 1) * 1.05;
        tintT.setRGB(0.82, 0.74, 0.64);
        break;
      case 'marinatura':
        tgt.white = 1.05 * (1 - smooth(p, 0, 0.12));
        tgt.density = 0.28; tgt.rise = 0.4; tgt.warm = 0.4; tgt.ember = smooth(p, 0.8, 1) * 0.4;
        break;
      case 'brace':
        tgt.density = 0.22; tgt.warm = 1; tgt.rise = 0.9; tgt.bottom = 0.6;
        tgt.ember = smooth(p, 0.12, 0.3); tintT.setRGB(0.7, 0.45, 0.35); glowT.setRGB(1, 0.3, 0.08);
        break;
      case 'uscita':
        tgt.density = lerp(0.95, 0.05, smooth(p, 0.04, 0.5)); tgt.warm = 0.5; tgt.ember = 0.25 * (1 - smooth(p, 0.3, 0.6));
        // scintille quando il titolo esplode, poi si spengono: il panino resta pulito
        tgt.ember += 0.6 * smooth(p, U.crack, U.blast + 0.03) * (1 - smooth(p, U.blast + 0.07, U.clean));
        tintT.setRGB(0.8, 0.72, 0.64);
        break;
      case 'panino':
        tgt.density = 0.16; tgt.bottom = 1; tgt.rise = 0.5; tgt.warm = 0.7;
        // braci basse nel respiro, fiammata allo scoppio, poi il livello di sempre
        tgt.ember = 0.15 + 0.3 * smooth(p, P.burst, P.burstEnd) + 0.55 * Math.sin(Math.PI * range(p, P.burst - 0.01, P.burstEnd + 0.04));
        tintT.setRGB(0.6, 0.55, 0.5);
        break;
      case 'casa':
        tgt.density = smooth(p, 0, 0.4) * 0.55; tgt.bottom = 1; tgt.rise = 0.7; tgt.warm = 0.8; tgt.ember = 0.4 + smooth(p, 0.2, 0.6) * 0.5;
        tintT.setRGB(0.7, 0.62, 0.55);
        break;
      default: break;
    }
  }

  // panino: stato per progresso
  function paninoPose(p, t, ptr) {
    const vis = current.id === 'panino' || (current.id === 'uscita' && prog.uscita > 0.965);
    pan.visible = glow.visible = wispComp.visible = vis && prog.panino < 0.999;
    if (!pan.visible) return;
    // prima il panino intero e pulito (respiro), poi l'esplosione con un piccolo rimbalzo, poi la ricomposizione
    const burst = range(p, P.burst, P.burstEnd);
    const ex = (smooth(p, P.burst, P.burstEnd) + Math.sin(Math.PI * burst) * 0.22) * (1 - smooth(p, P.rejoin, P.rejoinEnd));
    // compare già mentre il video dell'uscita si spegne nel nero
    const appear = current.id === 'uscita' ? smooth(prog.uscita, 0.965, 1) * 0.4 : lerp(0.4, 1, smooth(p, 0, P.appear));
    const breath = smooth(p, 0, P.burst); // push-in lento sul panino da solo
    // strato attivo (callout)
    let active = -1;
    CO.forEach(([a, b], i) => { if (p >= a && p < b) active = i; });
    const actKey = ['top', 'meat', 'meat', 'bot'][active];
    Object.values(layers).forEach((L) => {
      const { d, mesh, m } = L;
      const k = ex;
      mesh.position.y = lerp(d.yc, d.ye, k) + Math.sin(t * 0.9 + d.ro) * 0.05 * k;
      mesh.position.z = lerp(0.02 * d.ro, d.ze, k);
      // lo scoppio dà una spinta di rotazione che poi si assesta
      const kick = Math.sin(Math.PI * burst);
      mesh.rotation.z = Math.sin(t * 0.5 + d.ro * 2) * 0.03 * k + (d.ro - 2) * 0.05 * k + (d.ro - 2) * 0.12 * kick;
      mesh.rotation.x = -0.12 * k - 0.18 * kick * (d.ro === 2 ? 0.4 : 1);
      const hiT = active < 0 ? 1 : (d.k === actKey ? 1.08 : 0.38);
      L.hi += (hiT - L.hi) * 0.08;
      m.color.setScalar(Math.min(1, L.hi));
      mesh.scale.setScalar(lerp(0.96, 1, appear) * (L.hi > 1 ? L.hi : 1));
      m.opacity = appear;
    });
    // camera in orbita + discesa lungo lo stack
    const orbit = lerp(-0.42, 0.42, smooth(p, P.burst, 0.85)) * lerp(0.55, 1, smooth(p, P.burst - 0.06, P.burstEnd)) + ptr.sx * 0.12;
    const R = lerp(12.2, 9.4, breath) - ex * 0.4;
    camera.position.set(Math.sin(orbit) * R, lerp(1.2, -0.2, smooth(p, P.burst + 0.02, 0.8)) + ptr.sy * 0.25, Math.cos(orbit) * R);
    camera.lookAt(0, LOW ? 0.9 : 0, 0);
    root.rotation.y = 0;
    const sc = LOW ? 0.6 : 0.96;
    root.scale.setScalar(sc);
    root.position.y = LOW ? 0.95 : -0.22;
    // lampo di calore nel momento dello scoppio
    glow.material.opacity = appear * (0.55 + 0.15 * Math.sin(t * 1.7)) * (0.8 + ex * 0.4 + Math.sin(Math.PI * burst) * 0.9);
    glow.lookAt(camera.position);
    wroot.position.copy(root.position); wroot.scale.copy(root.scale);
    wisp.lookAt(camera.position);
    wispU.uAmt.value = appear * 0.55;
    gsap.set('.panino__meter i', { scaleX: p });
  }

  let canvasOn = true;
  stage.onFrame((t, dt, ptr) => {
    targets();
    const k = Math.min(1, dt * 7);
    for (const key in tgt) st[key] += (tgt[key] - st[key]) * k;
    tint.lerp(tintT, k); glowC.lerp(glowT, k);
    const speed = reducedMotion ? 0 : 1 + Math.min(Math.abs(scrollVel) * 0.04, 3);
    time += dt * speed;
    smokeU.uTime.value = time;
    smokeU.uDensity.value = st.density + introObj.v * 0.9;
    smokeU.uWhite.value = st.white;
    smokeU.uWarm.value = st.warm; smokeU.uRise.value = st.rise; smokeU.uBottom.value = st.bottom;
    smokeU.uHole.value = st.hole * (1 - introObj.v);
    smokeU.uShift.value = (scrollY / innerHeight) * 0.18;
    smokeU.uPtr.value.set(ptr.sx * 0.5 + 0.5, ptr.sy * 0.5 + 0.5);
    const smokeOn = smokeU.uDensity.value + st.white > 0.004;
    comp.visible = smokeOn;
    if (smokeOn) { renderer.setRenderTarget(rt); renderer.render(smokeScene, ortho); renderer.setRenderTarget(null); }
    emberU.uTime.value = reducedMotion ? 0 : t;
    emberU.uAmt.value = st.ember;
    embers.visible = st.ember > 0.01;
    wispU.uTime.value = t;
    // camera di default (fuori dal panino): leggera parallasse col puntatore
    if (current.id !== 'panino') { camera.position.set(ptr.sx * 0.4, ptr.sy * 0.25, 9); camera.lookAt(0, 0, 0); }
    paninoPose(prog.panino, t, ptr);
    if (wispComp.visible) { camera.updateMatrixWorld(); renderer.setRenderTarget(rtW); renderer.render(wispScene, camera); renderer.setRenderTarget(null); }
    // 3D spento fuori scena: se non c'è niente da disegnare il canvas sparisce e il render viene saltato
    const on = smokeOn || embers.visible || pan.visible;
    if (on !== canvasOn) { canvasOn = on; canvas.style.visibility = on ? '' : 'hidden'; }
    tickPage();
  });

  return {
    introOut: () => gsap.to(introObj, { v: 0, duration: 2.2, ease: 'power2.out' }),
  };
}

/* =========================================================================
   LOOP PAGINA (anche senza WebGL)
   ========================================================================= */
const vidOrder = Object.keys(vids);
let lastRing = -1;
function tickPage() {
  vids.nebbia.set(range(prog.nebbia, 0, 0.86));
  vids.affumicatura.set(prog.affumicatura);
  vids.marinatura.set(prog.marinatura);
  vids.brace.set(range(prog.brace, 0.15, 1));
  vids.uscita.set(range(prog.uscita, 0.03, U.vidEnd));
  // un solo video per frame: prima quello della sezione corrente, poi gli altri a schermo
  if (!(vids[current.id] && vids[current.id].tick())) {
    for (const id of vidOrder) if (id !== current.id && near[id] && vids[id].tick()) break;
  }
  if (near.idea) updateSlot(prog.idea);
  const mp = prog.marinatura;
  if (near.marinatura && mp !== lastRing) { lastRing = mp; ring.style.transform = `rotateX(-14deg) rotateY(${(-mp * 430).toFixed(2)}deg)`; }
  updateHud();
}

if (webglAvailable()) {
  try { api = buildStage(); } catch (e) { api = null; noWebGLFallback(); }
} else noWebGLFallback();
if (!api) gsap.ticker.add(tickPage);

/* =========================================================================
   BOOT: il logo emerge dal fumo
   ========================================================================= */
gsap.set('.nebbia__brand > *', { autoAlpha: 0 });
boot([mediaReady(heroVideo)], {
  onReady: () => {
    measureClock();
    if (api) api.introOut();
    const tl = gsap.timeline({ delay: 0.35 });
    tl.fromTo('.nebbia__logo', { autoAlpha: 0, scale: 1.18, filter: 'blur(26px)' }, { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 1.7, ease: 'expo.out' }, 0)
      .fromTo('.nebbia__kicker', { autoAlpha: 0, y: 16, letterSpacing: '.6em' }, { autoAlpha: 1, y: 0, letterSpacing: '.26em', duration: 1.2, ease: 'power3.out' }, 0.5)
      .fromTo('.nebbia__claim', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out' }, 0.8);
  },
});
