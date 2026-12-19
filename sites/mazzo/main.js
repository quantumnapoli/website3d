// MAZZO — portfolio di un motion designer (Flat Depth Collection Vol. 03).
// Cuore: una ruota di carte con spessore che gira con scroll e trascinamento; la carta in cima si solleva,
// si gira sul retro e viene a tutto schermo. Il titolo ha due livelli (pieno e contorno) che ondeggiano
// e un rettangolo rosso che lo attraversa e lo inverte con clip-path.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, depthLayers, progress, preload, boot, customCursor,
  clamp, lerp, span, ease, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const narrow = () => window.innerWidth <= 760;
const wrap180 = (a) => ((a + 180) % 360 + 360) % 360 - 180;

/* ------------------------------------------------------------------ dati: dieci carte, dieci progetti di fantasia */
const INK = '#0c0c0c', WHITE = '#f7f7f4', RED = '#f5140c', GREY = '#d7d7d4';
const P = [
  { r: 'A', s: 'sq', name: 'Sirena', kind: 'Identità in movimento', year: '2026', bg: RED, fg: INK, sb: '#161614', sf: WHITE, art: 'waves',
    what: 'Una radio di quartiere che cambia forma a ogni trasmissione. Il marchio è un’onda: si allarga quando parla qualcuno.', role: 'Direzione e animazione', out: 'Kit di quattordici animazioni' },
  { r: '2', s: 'tri', name: 'Pose 24', kind: 'Sigla', year: '2025', bg: WHITE, fg: INK, sb: RED, sf: INK, art: 'num',
    what: 'Sigla per una rassegna di corti animati. Ventiquattro pose al secondo, contate a voce alta sullo schermo.', role: 'Idea, tipografia, animazione', out: 'Sigla da venti secondi' },
  { r: '3', s: 'plus', name: 'Cobalto', kind: 'Visual per palco', year: '2026', bg: '#000', fg: WHITE, sb: WHITE, sf: INK, img: 'cobalto', alt: 'Nastro blu cobalto annodato su fondo nero',
    what: 'Un nastro solo, blu, che si annoda e si scioglie per tutta la durata di un concerto. Tre ledwall, nessun taglio.', role: 'Modellazione e animazione', out: 'Loop di novanta minuti' },
  { r: '4', s: 'dot', name: 'Metronomo', kind: 'Loop', year: '2024', bg: INK, fg: WHITE, sb: GREY, sf: INK, art: 'stripes',
    what: 'Dodici loop a barre per un negozio di strumenti. Ogni barra batte un tempo diverso e una sola va fuori.', role: 'Animazione', out: 'Dodici loop quadrati' },
  { r: '5', s: 'tri', name: 'Calce', kind: 'Titoli di testa', year: '2025', bg: '#9e9e9e', fg: INK, sb: '#161614', sf: WHITE, img: 'calce', alt: 'Scultura di carta bianca piegata a ventaglio, in bianco e nero',
    what: 'Titoli di testa girati su carta vera: pieghe fotografate una a una e poi rimesse in moto a mano.', role: 'Regia e passo uno', out: 'Titoli da cinquanta secondi' },
  { r: '6', s: 'sq', name: 'Tilt', kind: 'Interfaccia animata', year: '2026', bg: '#ecece9', fg: INK, sb: INK, sf: WHITE, art: 'tilt',
    what: 'Le microanimazioni di un’app per appunti: ogni scheda si inclina quando la tocchi, come un foglio preso da un angolo.', role: 'Motion per interfaccia', out: 'Libreria di trenta transizioni' },
  { r: '7', s: 'tri', name: 'Profilo', kind: 'Sigla', year: '2024', bg: '#151415', fg: WHITE, sb: WHITE, sf: INK, img: 'profilo', alt: 'Testa di manichino bianca senza volto, di profilo su fondo scuro',
    what: 'Sigla per un ciclo di incontri sul ritratto. Una testa senza volto gira piano e la luce fa il resto.', role: 'Luce e animazione', out: 'Sigla da quindici secondi' },
  { r: '8', s: 'sq', name: 'Nove Punti', kind: 'Identità in movimento', year: '2025', bg: WHITE, fg: INK, sb: RED, sf: INK, art: 'dots',
    what: 'Nove punti in griglia per uno studio di architettura. Uno solo si sposta, e basta a far capire chi firma.', role: 'Sistema e animazione', out: 'Marchio animato e regole d’uso' },
  { r: '9', s: 'plus', name: 'Nero Lucido', kind: 'Visual per palco', year: '2026', bg: '#f90201', fg: INK, sb: WHITE, sf: INK, img: 'lucido', alt: 'Massa nera lucida dalle forme tonde su fondo rosso pieno',
    what: 'Una massa nera che si gonfia sui bassi e si divide sugli acuti. Pensata per un palco senza altre luci.', role: 'Simulazione e montaggio', out: 'Sei scene per ledwall' },
  { r: '10', s: 'dot', name: 'Passo Uno', kind: 'Loop', year: '2024', bg: INK, fg: WHITE, sb: GREY, sf: INK, art: 'steps',
    what: 'Una serie di loop che mostrano il fotogramma prima e quello dopo. Fatti per spiegare il mestiere a chi non lo conosce.', role: 'Idea e animazione', out: 'Otto loop verticali' },
];
const DECK = [0, 1, 2, 4, 8];

const SUIT = {
  tri: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1 9.5 9h-9z"/></svg>',
  dot: '<svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="4.2"/></svg>',
  sq: '<svg viewBox="0 0 10 10" aria-hidden="true"><rect x="1" y="1" width="8" height="8"/></svg>',
  plus: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3.5.8h3v2.7h2.7v3H6.5v2.7h-3V6.5H.8v-3h2.7z"/></svg>',
};
const svg = (inner) => `<svg class="art" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;
const ART = {
  waves: () => svg(`<g fill="none" stroke="${INK}" stroke-width="7">${[13, 27, 41].map((r) => `<path d="M${50 - r} 68A${r} ${r} 0 0 1 ${50 + r} 68"/><path d="M${59 - r} 74A${r} ${r} 0 0 0 ${59 + r} 74"/>`).join('')}</g>`),
  num: () => '<span class="big">24<i></i></span>',
  stripes: () => svg(`<g transform="rotate(-24 50 70)">${[8, 30, 52, 74, 96, 118].map((y, i) => `<rect x="-40" y="${y}" width="180" height="10" fill="${i === 3 ? RED : WHITE}"/>`).join('')}</g>`),
  tilt: () => svg(`<rect x="22" y="42" width="56" height="62" rx="7" fill="none" stroke="${INK}" stroke-width="2"/><rect x="22" y="42" width="56" height="62" rx="7" fill="${RED}" transform="rotate(17 22 104)"/><circle cx="22" cy="104" r="4" fill="${INK}"/>`),
  dots: () => svg(`${[46, 70, 94].map((y, j) => [26, 50, 74].map((x, i) => (i === 1 && j === 1 ? `<circle cx="${x}" cy="${y}" r="8" fill="none" stroke="${INK}" stroke-width="1.5"/>` : `<circle cx="${x}" cy="${y}" r="8.5" fill="${INK}"/>`)).join('')).join('')}<circle cx="59" cy="60" r="8.5" fill="${RED}"/>`),
  steps: () => svg(`${[0, 1, 2, 3, 4].map((i) => `<rect x="${12 + i * 10}" y="${34 + i * 12}" width="36" height="26" rx="4" fill="${i === 4 ? WHITE : INK}" stroke="${i === 2 ? RED : WHITE}" stroke-width="2"/>`).join('')}`),
};
const BACK = svg(`<g fill="${WHITE}" opacity=".5">${Array.from({ length: 77 }, (_, k) => { const x = 20 + (k % 7) * 10, y = 20 + Math.floor(k / 7) * 10; return `<path d="M${x} ${y - 2.6} ${x + 2.6} ${y} ${x} ${y + 2.6} ${x - 2.6} ${y}z"/>`; }).join('')}</g><rect x="33" y="50" width="34" height="40" rx="6" fill="${INK}" stroke="${WHITE}" stroke-width="1.2"/><circle cx="50" cy="70" r="7.5" fill="${RED}"/>`);

const face = (p) => `<span class="face" style="--bg:${p.bg};--fg:${p.fg}">${p.img ? `<img src="media/${p.img}.webp" alt="${p.alt}" width="880" height="1168" decoding="async" draggable="false">` : ART[p.art]()}<span class="idx"><b>${p.r}</b>${SUIT[p.s]}</span><span class="idx idx--b"><b>${p.r}</b>${SUIT[p.s]}</span></span>`;
function makeCard(p, tag = 'div') {
  const el = document.createElement(tag);
  el.className = 'card';
  el.innerHTML = `<span class="card__shadow"></span><span class="card__body">${face(p)}</span>`;
  return el;
}
const sheetHTML = (p, n) => `<article class="sheet" style="--bg:${p.sb};--fg:${p.sf}">
  <div class="sheet__top" data-in><span class="sheet__rank">${p.r}${SUIT[p.s]}</span><span>${n || 'Carta ' + p.r + ' di 10'}</span></div>
  <div class="sheet__main"><p class="sheet__kind" data-in>${p.kind} · ${p.year}</p><h3 class="sheet__name" data-in>${p.name.split(' ').map((w) => `<span>${w}</span>`).join('')}</h3><p class="sheet__what" data-in>${p.what}</p></div>
  <dl class="sheet__meta" data-in><div><dt>Ruolo</dt><dd>${p.role}</dd></div><div><dt>Consegna</dt><dd>${p.out}</dd></div><div><dt>Anno</dt><dd>${p.year}</dd></div></dl>
  <div class="sheet__art" data-in><div class="card"><span class="card__shadow"></span><span class="card__body">${face(p)}</span></div></div>
</article>`;

/* ------------------------------------------------------------------ base */
const lenis = smoothScroll();
const pointer = createPointer({ smooth: 0.09 });
const cursorDot = customCursor();
if (cursorDot) { cursorDot.style.opacity = 0; window.addEventListener('pointermove', () => { cursorDot.style.opacity = 1; }, { once: true, passive: true }); }
const hero = $('#hero');
depthLayers(hero, pointer, { strength: 14 });

const inView = new Map();
const io = new IntersectionObserver((es) => es.forEach((e) => inView.set(e.target.id, e.isIntersecting)), { rootMargin: '10% 0px' });
$$('main section[id]').forEach((s) => { inView.set(s.id, true); io.observe(s); });

let scrollVel = 0, lastY = window.scrollY;

/* ------------------------------------------------------------------ 1a. titolo deformato */
const title = $('#title');
const WORD = 'Movimento';
const T = { layers: [], rect: $('.title__rect'), inv: $('.title__inv'), w: 0, h: 0, fs: 100, rw: 0, n: WORD.length };
(function buildTitle() {
  const mk = (parent, cls) => {
    const d = document.createElement('div');
    d.className = 'tl ' + cls;
    d.innerHTML = [...WORD].map((c) => `<span class="ch">${c}</span>`).join('');
    parent.appendChild(d);
    return $$('.ch', d);
  };
  const base = $('.title__base');
  // livello 0: pieno fuori dal rettangolo, contorno dentro. Livello 1: il contrario.
  const l1b = mk(base, 'tl--line'), l0b = mk(base, 'tl--fill');
  const l0i = mk(T.inv, 'tl--line'), l1i = mk(T.inv, 'tl--fill');
  T.layers = [[l0b, l0i], [l1b, l1i]];
})();
function fitTitle() {
  const vh = hero.querySelector('.hero__pin').clientHeight, nav = narrow() ? 58 : 68;
  const top = nav + vh * (narrow() ? 0.105 : 0.07), h = vh * (narrow() ? 0.17 : 0.25);
  hero.style.setProperty('--title-top', top + 'px');
  hero.style.setProperty('--title-h', h + 'px');
  title.style.fontSize = '100px';
  const natural = $('.tl', title).getBoundingClientRect().width || 760;
  T.w = title.clientWidth; T.h = h;
  T.fs = Math.min(100 * (T.w * 0.96) / natural, h * 0.62);
  title.style.fontSize = T.fs + 'px';
  T.rw = T.fs * 1.5;
  T.rect.style.width = T.rw + 'px';
}
let heroP = 0, introK = reducedMotion ? 1 : 0;
function drawTitle(p, t) {
  const v = clamp(scrollVel, -60, 60);
  const calm = reducedMotion ? 0 : 1;
  const amp = (0.085 + Math.min(Math.abs(v) * 0.004, 0.2) + Math.abs(p.sy) * 0.05) * T.fs * (0.25 + 0.75 * calm);
  const ph = t * 0.9 * calm + heroP * 14 + p.sx * 1.2;
  // il rettangolo attraversa il titolo: scroll, un respiro autonomo e il puntatore
  const rx = clamp(lerp(0.3, 0.74, heroP) + Math.sin(t * 0.42) * 0.07 * calm + p.sx * 0.07, 0.02, 0.98);
  const x = rx * T.w - T.rw / 2;
  T.rect.style.transform = `translate3d(${x.toFixed(1)}px,0,0) scaleY(${introK.toFixed(3)})`;
  T.inv.style.clipPath = `inset(0 ${(T.w - x - T.rw).toFixed(1)}px ${((1 - introK) * T.h).toFixed(1)}px ${x.toFixed(1)}px)`;
  const swap = Math.cos(t * 0.5 * calm + heroP * 9) * 0.19 * T.fs;
  for (let L = 0; L < 2; L++) {
    const sg = L ? -1 : 1;
    const [a, b] = T.layers[L];
    for (let i = 0; i < T.n; i++) {
      const u = i / (T.n - 1);
      const d = (u - (rx - 0.02)) / 0.17, near = Math.exp(-d * d);     // la lettera si piega dove passa il rettangolo
      const ty = sg * (swap + amp * Math.sin(ph + u * 4.4)) + (1 - introK) * T.fs * 0.9 * (L ? 1 : -1);
      const sy = 1 + sg * 0.2 * Math.sin(ph * 0.8 + u * 3.1) + near * 0.22;
      const sk = -9 - v * 0.28 + sg * near * 9;
      const tr = `translate3d(0,${ty.toFixed(1)}px,0) skewX(${sk.toFixed(1)}deg) scaleY(${sy.toFixed(3)})`;
      a[i].style.transform = tr; b[i].style.transform = tr;
    }
  }
}

/* ------------------------------------------------------------------ 1b. ruota di carte */
const wheel = $('#wheel'), wheelCards = $('#wheelCards'), ring = $('.wheel__ring'), wheelName = $('#wheelName');
const N = P.length, STEP = 360 / N;
const W = { cw: 240, ch: 336, R: 420, scroll: 0, drag: 0, vel: 0, intro: reducedMotion ? 0 : 150, gate: reducedMotion ? 1 : 0, dragging: false, moved: false, active: -1, tween: null };
const cards = P.map((p, i) => {
  const el = makeCard(p, 'button');
  el.type = 'button';
  el.dataset.hover = '';
  el.setAttribute('aria-label', `${p.name}, ${p.kind.toLowerCase()}. Apri la scheda`);
  wheelCards.appendChild(el);
  return { el, body: $('.card__body', el), shadow: $('.card__shadow', el), i, z: -1, a: 0 };
});
function layoutWheel() {
  const vw = window.innerWidth, vh = hero.querySelector('.hero__pin').clientHeight;
  W.cw = clamp(narrow() ? vw * 0.44 : Math.min(vw * 0.17, vh * 0.27), 130, 290);
  W.ch = W.cw * 1.4; W.R = W.cw * 1.75;
  const top = vh * (narrow() ? 0.44 : 0.415);
  hero.style.setProperty('--cw', W.cw + 'px');
  hero.style.setProperty('--cy', (top + W.ch / 2 + W.R) + 'px');
  hero.style.setProperty('--hub', (W.R - W.ch / 2 - W.cw * 0.06) + 'px');
}
const wheelRot = () => W.intro + W.scroll + W.drag;
function drawWheel(p) {
  if (!W.dragging) {
    W.drag += W.vel; W.vel *= 0.93;
    if (Math.abs(W.vel) < 0.06 && Math.abs(scrollVel) < 0.6 && !W.tween && W.intro === 0) {
      const rot = W.scroll + W.drag;                       // a riposo la ruota si ferma su una carta
      W.drag += (Math.round(rot / STEP) * STEP - rot) * 0.09;
    }
  }
  const rot = wheelRot();
  let best = 0, bestD = 999;
  for (const c of cards) {
    const a = wrap180(c.i * STEP + rot), d = Math.abs(a);
    c.a = a;
    if (d < bestD) { bestD = d; best = c.i; }
    const lift = ease(1 - clamp(d / STEP)) * W.gate;
    c.el.style.transform = `rotate(${a.toFixed(2)}deg) translate3d(0,${(-W.R).toFixed(1)}px,0)`;
    c.body.style.transform = `translate3d(0,${(-lift * W.ch * 0.13).toFixed(1)}px,0) rotateX(${(lift * (7 - p.sy * 9)).toFixed(2)}deg) rotateY(${(lift * p.sx * 13).toFixed(2)}deg) scale(${(1 + lift * 0.12).toFixed(3)})`;
    // ombra: sempre verso il basso a destra sullo schermo, più lunga quando la carta si stacca
    const ox = W.cw * 0.035 + lift * (W.cw * 0.09 - p.sx * 14), oy = W.cw * 0.045 + lift * (W.cw * 0.12 - p.sy * 10);
    const ar = -a * Math.PI / 180, cs = Math.cos(ar), sn = Math.sin(ar);
    c.shadow.style.transform = `translate3d(${(ox * cs - oy * sn).toFixed(1)}px,${(ox * sn + oy * cs - lift * W.ch * 0.05).toFixed(1)}px,0) scale(${(1 + lift * 0.05).toFixed(3)})`;
    const z = 200 - Math.round(d);
    if (z !== c.z) { c.z = z; c.el.style.zIndex = z; }
  }
  ring.style.transform = `rotate(${rot.toFixed(2)}deg)`;
  if (best !== W.active) {
    W.active = best;
    wheelName.textContent = `${P[best].r} · ${P[best].name}`;
    cards.forEach((c) => c.el.classList.toggle('is-top', c.i === best));
  }
}
function spinBy(deg) {
  if (W.tween) W.tween.kill();
  W.vel = 0;
  const to = Math.round((W.scroll + W.drag + deg) / STEP) * STEP - W.scroll;
  W.tween = gsap.to(W, { drag: to, duration: reducedMotion ? 0.01 : 0.7, ease: 'power3.out', onComplete: () => { W.tween = null; } });
}
// trascinamento orizzontale con inerzia (mouse e dito)
let px = 0, py = 0, lastDx = 0;
wheel.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  W.dragging = true; W.moved = false; W.vel = 0; lastDx = 0; px = e.clientX; py = e.clientY;
  if (W.tween) { W.tween.kill(); W.tween = null; }
});
window.addEventListener('pointermove', (e) => {
  if (!W.dragging) return;
  const dx = e.clientX - px;
  if (!W.moved && Math.abs(dx) < 7) return;
  if (!W.moved) { W.moved = true; wheel.classList.add('is-drag'); }
  const d = dx / W.R * 57.3;
  W.drag += d; lastDx = lerp(lastDx, d, 0.5); px = e.clientX;
}, { passive: true });
const endDrag = () => {
  if (!W.dragging) return;
  W.dragging = false; wheel.classList.remove('is-drag');
  if (W.moved) W.vel = clamp(lastDx, -9, 9);
};
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
cards.forEach((c) => c.el.addEventListener('click', (e) => {
  if (W.moved && e.detail) { W.moved = false; return; }
  if (Math.abs(c.a) < STEP * 0.45) openViewer(c.i, c);
  else spinBy(-c.a);
}));
$('.arrow--prev').addEventListener('click', () => spinBy(STEP));
$('.arrow--next').addEventListener('click', () => spinBy(-STEP));

progress(hero, (p) => { heroP = p; W.scroll = -p * STEP * (N - 1); }, { end: '+=260%', pin: true });

/* ------------------------------------------------------------------ viewer: la carta si gira e viene a tutto schermo */
const viewer = $('#viewer'), vFlip = $('#viewerFlip'), vPanel = $('#viewerPanel'), vClose = $('#viewerClose');
const V = { open: false, tl: null, src: null, art: null };
function openViewer(i, c) {
  if (V.open) return;
  V.open = true; V.src = c;
  const p = P[i], r = c.body.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, vw = window.innerWidth, vh = window.innerHeight;
  viewer.hidden = false;
  viewer.style.setProperty('--cw', W.cw + 'px');
  Object.assign(vFlip.style, { width: W.cw + 'px', height: W.ch + 'px', left: cx - W.cw / 2 + 'px', top: cy - W.ch / 2 + 'px' });
  $('.flip__front', vFlip).innerHTML = face(p);
  $('.flip__back', vFlip).innerHTML = `<span class="vback" style="--bg:${p.sb};--fg:${p.sf}"><b>${p.r}</b></span>`;
  vPanel.innerHTML = sheetHTML(p);
  V.art = $('.sheet__art .card', vPanel);
  c.el.style.visibility = 'hidden';
  if (lenis) lenis.stop();
  document.documentElement.style.overflow = 'hidden';
  const S = Math.min(vh * 0.66 / W.ch, vw * 0.8 / W.cw);
  const items = $$('[data-in]', vPanel);
  gsap.set(vFlip, { x: 0, y: 0, rotation: c.a, rotationY: 0, scale: 1.12 });
  gsap.set(vPanel, { visibility: 'hidden', scaleX: 1, scaleY: 1 });
  gsap.set(items, { autoAlpha: 0 });
  V.tl = gsap.timeline({ paused: true, onReverseComplete: closed })
    .to(vFlip, { x: vw / 2 - cx, y: vh / 2 - cy, rotation: 0, rotationY: 180, scale: S, duration: 0.85, ease: 'power3.inOut' })
    .set(vPanel, { visibility: 'visible' })
    .fromTo(vPanel, { scaleX: W.cw * S / vw, scaleY: W.ch * S / vh }, { scaleX: 1, scaleY: 1, duration: 0.55, ease: 'power3.inOut' })
    .fromTo(items, { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.06, duration: 0.5, ease: 'power3.out' }, '-=0.12')
    .to(vClose, { opacity: 1, duration: 0.3 }, '<');
  if (reducedMotion) V.tl.progress(1); else V.tl.play();
  vClose.focus({ preventScroll: true });
}
function closeViewer() {
  if (!V.open || !V.tl) return;
  if (reducedMotion) { V.tl.progress(0); closed(); } else V.tl.timeScale(1.5).reverse();
}
function closed() {
  viewer.hidden = true; vPanel.innerHTML = ''; V.art = null;
  if (V.src) { V.src.el.style.visibility = ''; V.src.el.focus({ preventScroll: true }); }
  document.documentElement.style.overflow = '';
  if (lenis) lenis.start();
  V.open = false; V.tl = null;
}
vClose.addEventListener('click', closeViewer);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeViewer(); });

/* ------------------------------------------------------------------ 2. manifesto */
const maniText = $('#maniText');
const maniWords = (() => {
  const words = maniText.textContent.trim().split(/\s+/);
  maniText.setAttribute('aria-label', words.join(' '));
  maniText.innerHTML = words.map((w) => `<span class="mw" aria-hidden="true">${w}</span>`).join(' ');
  return $$('.mw', maniText);
})();
const maniCards = [[3, 1.5, -14], [6, 0.7, 10], [7, 1.9, 18]].map(([i, k, rot]) => {
  const el = makeCard(P[i]);
  $('#maniCards').appendChild(el);
  return { el, k, rot };
});
let maniP = 0;
progress('#manifesto', (p) => {
  maniP = p;
  if (reducedMotion) return;
  const f = span(p, 0.16, 0.62) * (maniWords.length + 3);
  maniWords.forEach((w, i) => { w.style.opacity = (0.2 + 0.8 * clamp(f - i)).toFixed(2); });
}, { start: 'top bottom', end: 'bottom top' });
function drawMani(p) {
  const vh = window.innerHeight;
  for (const c of maniCards) {
    const y = (0.5 - maniP) * vh * 0.55 * c.k;
    c.el.style.transform = `translate3d(${(p.sx * 16 * c.k).toFixed(1)}px,${(y + p.sy * 10 * c.k).toFixed(1)}px,0) rotate(${(c.rot + (maniP - 0.5) * 30 * c.k).toFixed(2)}deg)`;
  }
}

/* ------------------------------------------------------------------ 3. progetti: una carta a tutto schermo alla volta */
const deckPin = $('#deckPin'), nav = $('.nav'), deckCount = $('#deckCount');
const sheets = DECK.map((i, k) => {
  const el = document.createElement('div');
  el.className = 'deck__sheet';
  el.style.zIndex = DECK.length - k;
  el.innerHTML = sheetHTML(P[i], `Scelta ${String(k + 1).padStart(2, '0')} di 05`);
  deckPin.appendChild(el);
  return { el, card: $('.sheet__art .card', el), body: $('.sheet__art .card__body', el), name: $('.sheet__name', el), vis: true };
});
let deckP = 0, deckCur = -1;
progress('#progetti', (p) => { deckP = p; }, { end: '+=' + (DECK.length - 1) * 95 + '%', pin: true });
function drawDeck(p) {
  const q = deckP * (DECK.length - 1), w = deckPin.clientWidth;
  const cur = Math.min(DECK.length - 1, Math.floor(q + 0.3));
  if (cur !== deckCur) { deckCur = cur; deckCount.textContent = String(cur + 1).padStart(2, '0'); }
  sheets.forEach((s, k) => {
    const t = ease(span(q - k, 0.42, 0.96)), j = Math.min(3, Math.max(0, k - q));
    const vis = t < 1 && j < 2.5;
    if (vis !== s.vis) { s.vis = vis; s.el.style.visibility = vis ? '' : 'hidden'; }
    if (!vis) return;
    if (t > 0) s.el.style.transform = `translate3d(${(-t * 112).toFixed(2)}%,${(-t * 26).toFixed(2)}%,0) rotate(${(-t * 15).toFixed(2)}deg)`;
    else { const sc = 1 - j * 0.024; s.el.style.transform = `translate3d(${(w * (1 - sc) / 2).toFixed(1)}px,${(j * 10).toFixed(1)}px,0) scale(${sc.toFixed(4)})`; }
    if (k === cur || k === cur + 1) tiltArt(s.card, s.body, p, 1 + t * 2);
    s.name.style.transform = `translate3d(${(-p.sx * 9).toFixed(1)}px,${(-p.sy * 5).toFixed(1)}px,0) skewX(-8deg)`;
  });
}
function tiltArt(card, body, p, k = 1) {
  card.style.transform = `translate3d(${(p.sx * 20 * k).toFixed(1)}px,${(p.sy * 14 * k).toFixed(1)}px,0) rotate(${(7 + p.sx * 3).toFixed(2)}deg)`;
  body.style.transform = `rotateY(${(p.sx * 13).toFixed(2)}deg) rotateX(${(-p.sy * 10).toFixed(2)}deg)`;
}

/* ------------------------------------------------------------------ 4. cosa faccio: carte sparpagliate sul tavolo a strati */
const tableBack = $('#tableBack'), tableFront = $('#tableFront'), tablePin = $('.table__pin');
const SPOTS_D = [[-0.08, -0.32, -14, 'f', 1.7], [0.13, -0.36, 8, 'b', 0.5], [0.4, 0.0, 12, 'f', 1.5], [-0.45, 0.05, 18, 'b', 0.6], [-0.33, 0.19, -8, 'b', 0.7],
  [-0.03, 0.03, 5, 'b', 0.4], [0.13, 0.18, -18, 'f', 1.9], [0.27, -0.13, -12, 'b', 0.7], [-0.16, 0.36, 10, 'b', 0.6], [-0.02, 0.39, -6, 'f', 1.4]];
const SPOTS_M = [[-0.4, -0.4, -14, 'f', 1.6], [-0.02, -0.42, 6, 'b', 0.5], [0.4, -0.39, 12, 'f', 1.5], [-0.46, -0.24, 18, 'b', 0.6], [-0.3, -0.115, -8, 'f', 1.3],
  [0.04, -0.27, 5, 'b', 0.4], [0.44, -0.2, -20, 'f', 1.8], [-0.06, -0.12, -12, 'b', 0.7], [0.18, -0.105, 10, 'b', 0.6], [0.4, -0.08, -6, 'b', 0.5]];
const tableCards = P.map((p, i) => {
  const el = makeCard(p);
  (SPOTS_D[i][3] === 'f' ? tableFront : tableBack).appendChild(el);
  return { el, shadow: $('.card__shadow', el), i, r0: ((i * 37) % 13) - 6 };
});
const svcs = $$('.svc'), tTitle = $$('.table__title span');
let tableP = 0;
progress('#servizi', (p) => { tableP = p; }, { end: '+=190%', pin: true });
function drawTable(p) {
  const vw = tablePin.clientWidth, vh = tablePin.clientHeight, m = narrow();
  const cw = m ? Math.min(vw * 0.215, vh * 0.105) : Math.min(vw * 0.118, vh * 0.22);
  if (tablePin._cw !== cw) { tablePin._cw = cw; tablePin.style.setProperty('--cw', cw + 'px'); }
  const spots = m ? SPOTS_M : SPOTS_D, py0 = m ? -0.27 : 0;
  for (const c of tableCards) {
    const s = spots[c.i], e = ease(span(tableP, 0.04 + c.i * 0.035, 0.42 + c.i * 0.035));
    const air = Math.sin(e * Math.PI), d = s[4];
    const x = lerp(0, s[0] * vw, e) + p.sx * d * 16 * e, y = lerp(py0 * vh - c.i * 1.5, s[1] * vh, e) + p.sy * d * 12 * e - air * 30;
    const rot = lerp(c.r0, s[2], e) + (tableP - 0.5) * d * 5;
    c.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${(1 + air * 0.14 + (d > 1 ? 0.06 * e : 0)).toFixed(3)})`;
    const sh = (d > 1 ? 12 : 5) * e + air * 22 + 2;
    c.shadow.style.transform = `translate3d(${(sh * 0.8).toFixed(1)}px,${sh.toFixed(1)}px,0)`;
  }
  svcs.forEach((el, i) => {
    const e = ease(span(tableP, 0.4 + i * 0.09, 0.62 + i * 0.09));
    el.style.opacity = e.toFixed(3);
    el.style.transform = `translate3d(${(p.sx * 6).toFixed(1)}px,${((1 - e) * 46 + p.sy * 5).toFixed(1)}px,0) rotate(${((1 - e) * (i % 2 ? 5 : -5)).toFixed(2)}deg)`;
  });
  const sp = (m ? 0 : 4) + tableP * (m ? 1.5 : 4);
  tTitle[0].style.transform = `translate3d(${(-sp - p.sx * 0.5).toFixed(2)}vw,0,0) skewX(-8deg)`;
  tTitle[1].style.transform = `translate3d(${(sp - p.sx * 0.5).toFixed(2)}vw,0,0) skewX(-8deg)`;
}

/* ------------------------------------------------------------------ 5. metodo: le carte tornano in fila e si girano */
const rowPin = $('.row__pin'), rowBar = $('#rowBar');
const START = [[-0.36, -0.12, -24], [-0.15, 0.13, 15], [0.03, -0.16, -8], [0.2, 0.1, 21], [0.39, -0.08, -15]];
const steps = $$('.step').map((li, i) => {
  const inner = li.innerHTML;
  li.innerHTML = `<span class="card__shadow"></span><div class="flip"><div class="flip__face flip__back cback">${BACK}</div><div class="flip__face flip__front step__front">${inner}</div></div>`;
  return { li, flip: $('.flip', li), shadow: $('.card__shadow', li), i };
});
let rowP = 0;
progress('#metodo', (p) => { rowP = p; }, { end: '+=270%', pin: true });
function drawRow(p) {
  const vw = rowPin.clientWidth, vh = rowPin.clientHeight, m = narrow();
  const cw = m ? Math.min(vw * 0.62, vh * 0.35) : Math.min(vw * 0.158, vh * 0.34, 260);
  if (rowPin._cw !== cw) { rowPin._cw = cw; rowPin.style.setProperty('--cw', cw + 'px'); }
  const gap = cw * (m ? 0.12 : 0.1), F0 = 0.3, FS = 0.112, FD = 0.15;
  const al = ease(span(rowP, 0.04, 0.3));
  // su mobile la fila è più larga dello schermo: la "camera" segue la carta che si sta girando
  const cam = m ? clamp((rowP - F0 - FD * 0.3) / FS, 0, 4) * (cw + gap) : 0;
  for (const s of steps) {
    const f = ease(span(rowP, F0 + s.i * FS, F0 + s.i * FS + FD)), air = Math.sin(f * Math.PI) + Math.sin(al * Math.PI) * 0.5;
    const st = START[s.i];
    const x = lerp(st[0] * vw * (m ? 1.5 : 1), (s.i - 2) * (cw + gap) + (m ? 2 * (cw + gap) : 0), al) - cam * al + p.sx * 8;
    const y = lerp(st[1] * vh, 0, al) - air * 18 + p.sy * 6;
    const rot = lerp(st[2], 0, al);
    s.li.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg)`;
    s.flip.style.transform = `rotateY(${(180 * (1 - f)).toFixed(2)}deg) scale(${(1 + air * 0.09).toFixed(3)})`;
    const sh = 7 + air * 20;
    s.shadow.style.transform = `translate3d(${(sh * 0.8).toFixed(1)}px,${sh.toFixed(1)}px,0)`;
  }
  rowBar.style.transform = `scaleX(${rowP.toFixed(4)})`;
}

/* ------------------------------------------------------------------ 6. contatti: l'ultima carta girata */
const lastFlip = $('#lastFlip'), lastCard = $('#lastCard'), lastT = $$('.last__title span');
$('.cback', lastFlip).innerHTML = BACK;
const lastShadow = document.createElement('span');
lastShadow.className = 'card__shadow';
lastCard.prepend(lastShadow);
const L = { p: 0, extra: 0, turned: false };
progress('#contatti', (p) => { L.p = p; }, { end: '+=110%', pin: true });
function toggleLast() {
  L.turned = !L.turned;
  gsap.to(L, { extra: L.turned ? 180 : 0, duration: reducedMotion ? 0.01 : 0.8, ease: 'power3.inOut' });
}
lastFlip.addEventListener('click', toggleLast);
lastFlip.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleLast(); } });
function drawLast(p) {
  const f = ease(span(L.p, 0.12, 0.62)), air = Math.sin(f * Math.PI), vh = window.innerHeight;
  const y = (1 - ease(span(L.p, 0, 0.4))) * vh * 0.2 - air * 24 + p.sy * 10;
  lastFlip.style.transform = `translate3d(${(p.sx * 18).toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${lerp(-12, -4, f).toFixed(2)}deg) rotateX(${(-p.sy * 9).toFixed(2)}deg) rotateY(${(180 * (1 - f) + L.extra + p.sx * 12).toFixed(2)}deg) scale(${(1 + air * 0.08).toFixed(3)})`;
  const sh = 12 + air * 26;
  lastShadow.style.transform = `translate3d(${(sh * 0.8 + p.sx * 6).toFixed(1)}px,${(y + sh).toFixed(1)}px,0) rotate(${lerp(-12, -4, f).toFixed(2)}deg)`;
  lastT[0].style.transform = `translate3d(${(-p.sx * 10 - (1 - f) * 30).toFixed(1)}px,0,0) skewX(-9deg)`;
  lastT[1].style.transform = `translate3d(${(p.sx * 7 + (1 - f) * 30).toFixed(1)}px,${(p.sy * 4).toFixed(1)}px,0) skewX(-9deg)`;
}

/* ------------------------------------------------------------------ nav: tono in base alla sezione sotto la barra */
const tones = $$('main section[data-tone]');
let navTone = 'ink';
function updateNav() {
  let tone = navTone, inDeck = false;
  for (const s of tones) {
    const r = (s.closest('.pin-spacer') || s).getBoundingClientRect();
    if (r.top <= 34 && r.bottom > 34) { tone = s.dataset.tone; inDeck = s.id === 'progetti'; break; }
  }
  if (tone !== navTone) { navTone = tone; nav.dataset.tone = tone; }
  nav.classList.toggle('is-deck', inDeck);
  // a fine pagina l'ultima scena sale di qualche pixel sotto la barra: la barra si fa da parte
  nav.classList.toggle('is-end', window.scrollY > 200 && window.scrollY >= ScrollTrigger.maxScroll(window) - 4);
}
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: updateNav, onRefresh: updateNav });

/* microinterazione: pulsanti magnetici (solo mouse) */
if (finePointer && !reducedMotion) {
  $$('.arrow, .nav__logo').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' }), yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.35); yTo((e.clientY - r.top - r.height / 2) * 0.35); });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* ------------------------------------------------------------------ ciclo di disegno */
pointer.onFrame((p, t) => {
  const y = window.scrollY;
  scrollVel += ((y - lastY) - scrollVel) * 0.12; lastY = y;
  if (inView.get('hero')) { drawTitle(p, t); drawWheel(p); }
  if (inView.get('manifesto')) drawMani(p);
  if (inView.get('progetti')) drawDeck(p);
  if (inView.get('servizi')) drawTable(p);
  if (inView.get('metodo')) drawRow(p);
  if (inView.get('contatti')) drawLast(p);
  if (V.art) tiltArt(V.art, $('.card__body', V.art), p, 1);
});

function layout() { fitTitle(); layoutWheel(); }
let rz;
window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { layout(); ScrollTrigger.refresh(); }, 150); });
layout();

boot(P.filter((p) => p.img).map((p) => preload(`media/${p.img}.webp`)), {
  onReady() {
    layout();
    ScrollTrigger.refresh();
    if (reducedMotion) return;
    // ingresso: la ruota arriva girando, le carte si posano, il rettangolo cala e il titolo si apre
    gsap.to(W, { intro: 0, duration: 1.7, ease: 'power3.out', delay: 0.1 });
    gsap.to(W, { gate: 1, duration: 0.9, ease: 'power2.out', delay: 0.9 });
    gsap.to({ k: 0 }, { k: 1, duration: 1.1, ease: 'power3.out', delay: 0.15, onUpdate() { introK = this.targets()[0].k; } });
  },
});
