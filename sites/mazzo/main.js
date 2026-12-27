// MAZZO — portfolio di un motion designer (Flat Depth Collection Vol. 03).
// Cuore: una ruota di carte con spessore vero (CSS 3D) che gira con scroll e lancio; la carta in cima si solleva,
// si gira e cresce fino a diventare la pagina del progetto. Il titolo ha due livelli (pieno e contorno) che ondeggiano
// e un rettangolo rosso che lo attraversa e lo inverte con clip-path. L'apertura è il mazzo stesso: sfoglio,
// taglio, ventaglio e lancio. Ogni scena ha un gesto di carte: cascata, lancio, castello, stesa, ventaglio.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, depthLayers, progress, preload, customCursor,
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
// spessore: una lamina sola tra fronte e retro (i fianchi separati facevano una riga staccata ai bordi dello schermo)
const SIDES = '<i class="slab"></i>';
const face = (p) => `<span class="face" style="--bg:${p.bg};--fg:${p.fg}">${p.img ? `<img src="media/${p.img}.webp" alt="${p.alt}" width="880" height="1168" decoding="async" draggable="false">` : ART[p.art]()}<span class="idx"><b>${p.r}</b>${SUIT[p.s]}</span><span class="idx idx--b"><b>${p.r}</b>${SUIT[p.s]}</span></span>`;
// carta con spessore vero: fronte, retro, una lamina in mezzo e i due fianchi
const cardHTML = (p, thick = true) => `<span class="card__shadow"></span><span class="card__body">${thick ? SIDES + '<span class="card__rear cback"></span>' : ''}${face(p)}</span>`;
function makeCard(p, { tag = 'div', thick = true } = {}) {
  const el = document.createElement(tag);
  el.className = 'card' + (thick ? ' card--3d' : '');
  el.innerHTML = cardHTML(p, thick);
  return el;
}
const sheetHTML = (p) => `<article class="sheet" style="--bg:${p.sb};--fg:${p.sf}">
  <div class="sheet__top" data-in><span class="sheet__rank">${p.r}${SUIT[p.s]}</span><span>Carta ${p.r} di 10</span></div>
  <div class="sheet__main"><p class="sheet__kind" data-in>${p.kind} · ${p.year}</p><h3 class="sheet__name" aria-label="${p.name}">${p.name.split(' ').map((w) => `<span class="ln" aria-hidden="true"><span>${w}</span></span>`).join('')}</h3><p class="sheet__what" data-in>${p.what}</p></div>
  <dl class="sheet__meta" data-in><div><dt>Ruolo</dt><dd>${p.role}</dd></div><div><dt>Consegna</dt><dd>${p.out}</dd></div><div><dt>Anno</dt><dd>${p.year}</dd></div></dl>
  <div class="sheet__art"><div class="card card--3d">${cardHTML(p)}</div></div>
</article>`;
const elastic = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + Math.pow(2, -9 * t) * Math.sin((t * 9 - 0.75) * 2.0944));
const f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2), f3 = (v) => v.toFixed(3);

/* ------------------------------------------------------------------ base */
const root = document.documentElement;
const lenis = smoothScroll();
const pointer = createPointer({ smooth: 0.09 });
const hero = $('#hero'), heroPin = $('.hero__pin');
depthLayers(hero, pointer, { strength: 14 });

// WebGL per il mazzo della hero; senza (o con ?nowebgl) resta la ruota in CSS 3D
const GL = !new URLSearchParams(location.search).has('nowebgl') && (() => {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
})();
if (GL) document.body.removeAttribute('data-no-webgl'); else document.body.setAttribute('data-no-webgl', '');
root.classList.toggle('gl', GL);

// cursore con stati: punto, anello sugli elementi attivi, etichetta sul gesto disponibile.
// Pieno nero con bordo bianco: si legge sul grigio, sul rosso, sul bianco e sul nero (niente mix-blend-mode).
const cursorDot = customCursor();
let cursorLab = null;
function setCursorLabel(txt) {
  if (!cursorDot) return;
  if (txt && cursorLab.textContent !== txt) cursorLab.textContent = txt;
  cursorDot.classList.toggle('has-label', !!txt);
}
if (cursorDot) {
  cursorDot.innerHTML = '<span></span>';
  cursorLab = cursorDot.firstChild;
  cursorDot.style.opacity = 0;
  window.addEventListener('pointermove', () => { cursorDot.style.opacity = 1; }, { once: true, passive: true });
  document.addEventListener('pointerover', (e) => {
    if (e.target.id === 'gl') return;                         // sulla tela l'etichetta la decide la carta sotto il puntatore
    const h = e.target.closest && e.target.closest('[data-cursor]');
    setCursorLabel(h ? h.dataset.cursor : '');
  });
  window.addEventListener('pointerdown', () => cursorDot.classList.add('is-down'));
  window.addEventListener('pointerup', () => cursorDot.classList.remove('is-down'));
}

const inView = new Map();
const io = new IntersectionObserver((es) => es.forEach((e) => { inView.set(e.target.id, e.isIntersecting); e.target.classList.toggle('is-off', !e.isIntersecting); }), { rootMargin: '12% 0px' });
$$('main section[id]').forEach((s) => { inView.set(s.id, true); io.observe(s); });

let scrollVel = 0, lastY = window.scrollY, vh = window.innerHeight, vw = window.innerWidth;
const RR = () => parseFloat(getComputedStyle(root).getPropertyValue('--rr')) || 28;

// titoli a lettere: entrano da sotto una maschera e si deformano con la velocità di scroll
function splitChars(el) {
  const txt = el.textContent.trim();
  el.innerHTML = txt.split(' ').map((w) => `<span class="kw">${[...w].map((ch) => `<i class="k">${ch}</i>`).join('')}</span>`).join(' ');
  return $$('.k', el);
}
function drawChars(chs, v, t, enter, dir = 1) {
  const av = Math.min(Math.abs(v), 60);
  for (let i = 0; i < chs.length; i++) {
    const e = elastic(span(enter * 1.5 - i * 0.05, 0, 1));
    const sy = 1 + av * 0.011 * (0.55 + 0.45 * Math.sin(t * 7 + i * 0.9));
    chs[i].style.transform = `translate3d(0,${f1((1 - e) * 112 * dir)}%,0) skewX(${f1(-v * 0.42)}deg) scaleY(${f3(sy)})`;
  }
}
const enterState = (id, at = 'top 62%') => {
  const s = { k: reducedMotion ? 1 : 0 };
  if (!reducedMotion) ScrollTrigger.create({ trigger: id, start: at, onEnter: () => gsap.to(s, { k: 1, duration: 1.3, ease: 'none', overwrite: true }), onLeaveBack: () => gsap.to(s, { k: 0, duration: 0.4, ease: 'none', overwrite: true }) });
  return s;
};

/* ------------------------------------------------------------------ apertura: stato condiviso con titolo e ruota */
// Il caricamento È la hero: la pagina è già quella finale, il mazzo si mescola e si distribuisce sulla ruota
// carta per carta mentre il contatore (nello spazio del titolo) conta. A 100 il numero scende e sale "MOVIMENTO".
// load: contatore 0..1 · title: 0 numero, 1 titolo · gate: la carta in cima si solleva
const I = { load: 0, gate: 0, title: 0, done: false,
  press: 0, cut: 0, swap: 0, spread: 1, flip: 1, shift: 0, tilt: 0 };

/* ------------------------------------------------------------------ 1a. titolo deformato */
const title = $('#title');
const WORD = 'Movimento';
const T = { layers: [], rect: $('.title__rect'), inv: $('.title__inv'), w: 0, h: 0, fs: 100, rw: 0, n: WORD.length, ox: 0, oy: 0 };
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
  // il contatore dell'apertura sta nello stesso posto e nello stesso stile del titolo, e lo stesso rettangolo lo inverte
  const mc = (parent, cls) => { const d = document.createElement('div'); d.className = 'tl tl--cnt ' + cls; d.innerHTML = '<span class="ch">0</span><span class="ch">0</span><span class="ch">0</span><span class="ch ch--pc">%</span>'; parent.appendChild(d); return $$('.ch', d); };
  T.cnt = [mc(base, 'tl--fill'), mc(T.inv, 'tl--line')];
})();
let cntShown = '';
function setCounter(n) {
  const s = String(n).padStart(3, '0');
  if (s === cntShown) return;
  cntShown = s;
  T.cnt.forEach((l) => { for (let i = 0; i < 3; i++) if (l[i].textContent !== s[i]) l[i].textContent = s[i]; });
}
function fitTitle() {
  const ph = heroPin.clientHeight, nav = narrow() ? 58 : 68;
  const top = nav + ph * (narrow() ? 0.105 : 0.07), h = ph * (narrow() ? 0.17 : 0.25);
  hero.style.setProperty('--title-top', top + 'px');
  hero.style.setProperty('--title-h', h + 'px');
  title.style.fontSize = '100px';
  const natural = $('.tl', title).getBoundingClientRect().width || 760;
  T.w = title.clientWidth; T.h = h; T.ox = title.offsetLeft; T.oy = top;
  T.fs = Math.min(100 * (T.w * 0.96) / natural, h * 0.62);
  title.style.fontSize = T.fs + 'px';
  T.rw = T.fs * 1.5;
  T.rect.style.width = T.rw + 'px';
}
let heroP = 0;
function drawTitle(p, t) {
  const v = clamp(scrollVel, -70, 70), av = Math.abs(v);
  const calm = reducedMotion ? 0 : 1;
  const amp = (0.085 + Math.min(av * 0.006, 0.3) + Math.abs(p.sy) * 0.05) * T.fs * (0.25 + 0.75 * calm);
  const ph = t * 0.9 * calm + heroP * 14 + p.sx * 1.2;
  // il rettangolo attraversa il titolo: scroll, un respiro autonomo e il puntatore
  const rx = clamp(lerp(0.3, 0.74, heroP) + Math.sin(t * 0.42) * 0.07 * calm + p.sx * 0.07, 0.02, 0.98);
  const bx = rx * T.w - T.rw / 2;
  T.rect.style.transform = `translate3d(${f1(bx)}px,0,0)`;
  T.inv.style.clipPath = `inset(0 ${f1(T.w - bx - T.rw)}px 0 ${f1(bx)}px)`;
  const swap = Math.cos(t * 0.5 * calm + heroP * 9) * 0.19 * T.fs;
  // contatore: ondeggia come il titolo e a 100 scende sotto la maschera mentre le lettere salgono
  if (I.title < 1) {
    for (let L = 0; L < 2; L++) T.cnt[L].forEach((el, i) => {
      const u = i / 3, x = clamp(I.title * 1.7 - i * 0.1);
      const ty = swap * 0.4 + amp * 0.6 * Math.sin(ph + u * 4) + ease(x) * T.fs * 1.4;
      el.style.transform = `translate3d(0,${f1(ty)}px,0) skewX(${f1(-9 - x * 20)}deg) scaleY(${f3(1 + 0.12 * Math.sin(ph * 0.8 + u * 3) - x * 0.5)})`;
      el.style.opacity = f2(clamp(1 - x * 1.6));
    });
  } else if (!T.cntGone) { T.cntGone = true; T.cnt.forEach((l) => { l[0].parentNode.style.display = 'none'; }); }
  const mx = (p.sx * 0.5 + 0.5) * vw - T.ox;                       // il puntatore gonfia le lettere vicine
  for (let L = 0; L < 2; L++) {
    const sg = L ? -1 : 1;
    const [a, b] = T.layers[L];
    for (let i = 0; i < T.n; i++) {
      const u = i / (T.n - 1);
      const d = (u - (rx - 0.02)) / 0.17, near = Math.exp(-d * d);     // la lettera si piega dove passa il rettangolo
      const dm = (u * T.w * 0.9 + T.w * 0.05 - mx) / (T.w * 0.14), bulge = p.active ? Math.exp(-dm * dm) * (0.5 - p.sy * 0.5) : 0;
      const e = I.title >= 1 ? 1 : elastic(span(I.title * 1.45 - i * 0.05, 0, 1));
      const ty = sg * (swap + amp * Math.sin(ph + u * 4.4)) + (1 - e) * T.fs * 1.5 * (L ? 1 : -1);
      const sy = (1 + sg * 0.2 * Math.sin(ph * 0.8 + u * 3.1) + near * 0.22 + bulge * 0.3 + av * 0.012 * (0.5 + 0.5 * Math.sin(u * 9 + t * 5))) * (1 + (1 - e) * 1.4) * Math.min(1, Math.max(0, e) * 5);
      const sk = -9 - v * 0.5 + sg * near * 9 - (1 - e) * 38;
      const tr = `translate3d(0,${f1(ty)}px,0) skewX(${f1(sk)}deg) scale(${f3(1 - Math.min(av * 0.0025, 0.12))},${f3(sy)})`;
      a[i].style.transform = tr; b[i].style.transform = tr;
    }
  }
}

/* ------------------------------------------------------------------ 1b. ruota di carte */
const wheel = $('#wheel'), wheelCards = $('#wheelCards'), ring = $('.wheel__ring'), hub = $('.wheel__hub'), wheelName = $('#wheelName');
const N = P.length, STEP = 360 / N;
const W = { cw: 240, ch: 336, R: 420, cy: 0, shift0: 0, scroll: 0, drag: 0, vel: 0, om: 0, prev: 0, intro: 0, dragging: false, moved: false, active: -1, tween: null, hov: -1 };
const cards = GL ? [] : P.map((p, i) => {
  const el = makeCard(p, { tag: 'button' });
  el.type = 'button';
  el.dataset.hover = '';
  el.setAttribute('aria-label', `${p.name}, ${p.kind.toLowerCase()}. Apri la scheda`);
  el.addEventListener('pointerenter', () => { W.hov = i; });
  el.addEventListener('pointerleave', () => { if (W.hov === i) W.hov = -1; });
  wheelCards.appendChild(el);
  return { el, body: $('.card__body', el), shadow: $('.card__shadow', el), i, a: 0, lean: 0, lv: 0, hv: 0, k: 95 + (i * 37 % 5) * 16 };
});
function layoutWheel() {
  const ph = heroPin.clientHeight;
  W.cw = clamp(narrow() ? vw * 0.44 : Math.min(vw * 0.17, ph * 0.27), 130, 290);
  W.ch = W.cw * 1.4; W.R = W.cw * 1.75;
  const top = ph * (narrow() ? 0.44 : 0.415);
  W.shift0 = ph * 0.47 - (top + W.ch / 2);
  W.cy = top + W.ch / 2 + W.R;
  hero.style.setProperty('--cw', W.cw + 'px');
  hero.style.setProperty('--cy', (top + W.ch / 2 + W.R) + 'px');
  hero.style.setProperty('--hub', (W.R - W.ch / 2 - W.cw * 0.06) + 'px');
  wheelCards.style.transformOrigin = `0 ${-W.R}px`;
}
const wheelRot = () => W.intro + W.scroll + W.drag;
// fisica: inerzia dopo il lancio, poi una molla che la ferma su una carta con un piccolo rimbalzo
function wheelPhysics(dt) {
  if (!W.dragging && !W.tween) {
    W.drag += W.vel * dt;
    if (Math.abs(W.vel) > 90) W.vel *= Math.exp(-dt * 1.25);
    else if (I.done && Math.abs(scrollVel) < 0.6) {
      const r = W.scroll + W.drag, target = Math.round(r / STEP) * STEP;
      W.vel += ((target - r) * 90 - W.vel * 11) * dt;
    } else W.vel *= Math.exp(-dt * 5);
  }
  const rot = wheelRot();
  W.om += (clamp((rot - W.prev) / dt, -1600, 1600) - W.om) * Math.min(1, dt * 12); W.prev = rot;
  hub.style.transform = `scale(${f3(1 - I.shift)})`;
  ring.style.transform = `rotate(${f2(rot)}deg)`;
  return rot;
}
function setTop(best) {
  if (best === W.active) return;
  W.active = best;
  wheelName.textContent = `${P[best].r} · ${P[best].name}`;
  cards.forEach((c) => c.el.classList.toggle('is-top', c.i === best));
}
function drawWheel(p, dt) {
  const rot = wheelPhysics(dt);
  const om = reducedMotion ? 0 : W.om;
  const th = W.cw * 0.05, closed = 1 - clamp(I.spread / 0.2), bank = clamp(om * 0.018, -15, 15), rad = Math.min(Math.abs(om) * 0.035, W.cw * 0.11);
  const leanTo = clamp(-om * 0.032, -22, 22);
  let best = 0, bestD = 999;
  for (const c of cards) {
    const off = wrap180(c.i * STEP + rot), d = Math.abs(off), a = off * I.spread;
    c.a = a;
    if (d < bestD) { bestD = d; best = c.i; }
    // ogni carta ha la sua molla: in curva resta indietro e oscilla quando la ruota si ferma
    c.lv += ((leanTo - c.lean) * c.k - c.lv * 8.5) * dt; c.lean += c.lv * dt;
    c.hv += ((W.hov === c.i && !W.dragging ? 1 : 0) - c.hv) * Math.min(1, dt * 10);
    const lift = ease(1 - clamp(d / STEP)) * I.gate;
    // ordine nel mazzo chiuso (0 = in cima), usato da sfoglio, taglio e ventaglio
    const o = clamp(Math.round(d / STEP) * 2 - (off > 0 ? 1 : 0), 0, 10), top = o < 5;
    const oz = top ? o + 5 * I.swap : o - 5 * I.swap;
    const z = lerp((5 - d / STEP) * th, (10 - oz) * th * (1.25 - I.press * 0.5), closed);
    const xr = I.load * 13.5 - (10 - o) - 1, rf = xr > 0 && xr < 2 && closed > 0.5 ? Math.sin(Math.PI * xr / 2) : 0;
    const cut = (top ? 1 : -1) * I.cut;
    const fk = ease(span(I.flip * 1.5 - o * 0.05, 0, 1));
    c.el.style.transform = `rotate(${f2(a)}deg) translate3d(${f1(cut * W.cw * 0.6)}px,${f1(-W.R - rad - rf * W.ch * 0.34 + I.press * 6)}px,${f1(z + rf * W.ch * 0.5 + Math.abs(cut) * (top ? 30 : 0))}px) rotate(${f2(c.lean * I.spread + cut * 7)}deg)`;
    c.body.style.transform = `translate3d(0,${f1(-lift * W.ch * 0.1 - c.hv * (1 - lift) * W.ch * 0.05)}px,${f1(lift * W.cw * 0.42 + c.hv * W.cw * 0.07)}px) rotateX(${f2(lift * (7 - p.sy * 9) + rf * 62)}deg) rotateY(${f2(180 * (1 - fk) + bank * (1 - closed) + lift * p.sx * 13)}deg)`;
    // ombra: sempre verso il basso a destra sullo schermo, più lunga quando la carta si stacca
    const ox = W.cw * 0.035 + lift * (W.cw * 0.09 - p.sx * 14), oy = W.cw * 0.045 + lift * (W.cw * 0.12 - p.sy * 10) + rf * W.cw * 0.2;
    const ar = -(a + c.lean) * Math.PI / 180, cs = Math.cos(ar), sn = Math.sin(ar);
    c.shadow.style.transform = `translate3d(${f1(ox * cs - oy * sn)}px,${f1(ox * sn + oy * cs)}px,0) scale(${f3(1 + lift * 0.05)})`;
  }
  wheel.style.transform = `translate3d(0,${f1(I.shift * W.shift0)}px,${f1(I.shift * 230)}px)`;
  wheelCards.style.transform = `rotateX(${f2(I.tilt * 54)}deg)`;
  setTop(best);
}
function spinBy(deg) {
  if (W.tween) W.tween.kill();
  W.vel = 0;
  const to = Math.round((W.scroll + W.drag + deg) / STEP) * STEP - W.scroll;
  W.tween = gsap.to(W, { drag: to, duration: reducedMotion ? 0.01 : 0.85, ease: 'back.out(1.5)', onComplete: () => { W.tween = null; } });
}
// trascinamento rotatorio attorno al centro della ruota, con lancio (mouse e dito)
const G = { cx: 0, cy: 0, ang: 0, x: 0, y: 0, log: [] };
const angAt = (e) => Math.atan2(e.clientY - G.cy, e.clientX - G.cx) * 57.2958;
wheel.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || !I.done) return;
  const r = wheel.getBoundingClientRect();
  G.cx = r.left; G.cy = r.top; G.ang = angAt(e); G.x = e.clientX; G.y = e.clientY; G.log = [];
  W.dragging = true; W.moved = false; W.vel = 0;
  if (W.tween) { W.tween.kill(); W.tween = null; }
});
window.addEventListener('pointermove', (e) => {
  if (!W.dragging) return;
  if (!W.moved && Math.hypot(e.clientX - G.x, e.clientY - G.y) < 7) return;
  if (!W.moved) { W.moved = true; wheel.classList.add('is-drag'); G.ang = angAt(e); }
  const a = angAt(e), d = wrap180(a - G.ang);
  G.ang = a; W.drag += d;
  const now = performance.now();
  G.log.push([now, d]);
  while (G.log.length && now - G.log[0][0] > 110) G.log.shift();
}, { passive: true });
const endDrag = () => {
  if (!W.dragging) return;
  W.dragging = false; wheel.classList.remove('is-drag');
  if (W.moved && G.log.length > 1 && !reducedMotion) {
    const dtm = Math.max(30, performance.now() - G.log[0][0]);
    W.vel = clamp(G.log.reduce((s, l) => s + l[1], 0) / dtm * 1350, -1600, 1600);
  }
};
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
hero.addEventListener('wheel', (e) => { if (I.done && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2) W.vel = clamp(W.vel - e.deltaX * 3, -1200, 1200); }, { passive: true });
cards.forEach((c) => c.el.addEventListener('click', (e) => {
  if (!I.done) return;
  if (W.moved && e.detail) { W.moved = false; return; }
  if (Math.abs(c.a) < STEP * 0.45) {
    const r = c.body.getBoundingClientRect();
    openViewer(c.i, { cx: r.left + r.width / 2, cy: r.top + r.height / 2, a: c.a + c.lean, h: r.height,
      hide: () => { c.el.style.visibility = 'hidden'; }, show: () => { c.el.style.visibility = ''; c.el.focus({ preventScroll: true }); } });
  } else spinBy(-c.a);
}));
$('.arrow--prev').addEventListener('click', () => spinBy(STEP));
$('.arrow--next').addEventListener('click', () => spinBy(-STEP));

progress(hero, (p) => { heroP = p; W.scroll = -p * STEP * (N - 1); }, { end: '+=260%', pin: true });

/* ------------------------------------------------------------------ 1c. il mazzo vero: una tela WebGL, dieci carte a spessore */
// Il mazzo si mescola (taglio all'americana) e si distribuisce sulla ruota mentre la pagina carica: la carta che
// occupa il posto s scende dal mazzo quando il conteggio D supera s. D segue il caricamento vero (font, immagini,
// motore 3D, texture di ogni faccia). Lo stesso gesto torna quando si clicca sul fondo: si raccoglie, si mescola, si ridà.
const glCanvas = $('#gl');
const HG = { api: null, faces: 0, D: 0, rif: 0, busy: false, hover: -1, hu: 0, hv: 0, mx: -1, my: -1, moved: true,
  slot: P.map((_, i) => i), lamp: 0, sig: '' };
const g3 = P.map((p, i) => ({ i, a: 0, off: 0, lean: 0, lv: 0, hv: 0, sp: 0, k: 95 + (i * 37 % 5) * 16,
  f: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, vx: 0, vy: 0, vz: 0, vrx: 0, vry: 0, vrz: 0, tx: 0, ty: 0, mode: 0, t: 0 } }));
const DEG = Math.PI / 180;
const easeOut3 = (t) => 1 - Math.pow(1 - t, 3);
function glSize() {
  if (!HG.api) return;
  HG.api.resize(heroPin.clientWidth, heroPin.clientHeight, Math.min(window.devicePixelRatio || 1, narrow() ? 1.5 : 2));
  HG.sig = '';
}
// molla smorzata su una proprietà
const spring = (o, key, vkey, target, k, c, dt) => { o[vkey] += ((target - o[key]) * k - o[vkey] * c) * dt; o[key] += o[vkey] * dt; };
// riporta un angolo (rad) al giro più vicino, così il ritorno non fa giri inutili
const wrapTo = (a) => { const T2 = Math.PI * 2; return ((a % T2) + T2 + Math.PI) % T2 - Math.PI; };
function freePhysics(c, dt, cw) {
  const f = c.f;
  if (f.mode === 1) {                                   // in mano: segue il puntatore, si inclina con la velocità
    const ox = f.x, oy = f.y;
    f.x += (f.tx - f.x) * Math.min(1, dt * 24); f.y += (f.ty - f.y) * Math.min(1, dt * 24);
    f.vx += ((f.x - ox) / dt - f.vx) * Math.min(1, dt * 10); f.vy += ((f.y - oy) / dt - f.vy) * Math.min(1, dt * 10);
    f.z += (cw * 0.6 - f.z) * Math.min(1, dt * 10);
    f.rz += (clamp(-f.vx * 0.00035, -0.5, 0.5) - f.rz) * Math.min(1, dt * 9);
    f.ry += (clamp(f.vx * 0.0006, -0.6, 0.6) - f.ry) * Math.min(1, dt * 9);
    f.rx += (clamp(-f.vy * 0.0006, -0.6, 0.6) - f.rx) * Math.min(1, dt * 9);
  } else if (f.mode === 2) {                            // lanciata: vola con attrito girando su sé stessa, poi torna
    f.t += dt;
    f.x += f.vx * dt; f.y += f.vy * dt;
    f.vx *= Math.exp(-dt * 1.4); f.vy *= Math.exp(-dt * 1.4);
    f.rz += f.vrz * dt; f.ry += f.vry * dt; f.rx *= Math.exp(-dt * 3);
    f.z += (cw * 0.9 - f.z) * Math.min(1, dt * 4);
    if (f.t > 0.85) { f.mode = 3; f.vx *= 0.3; f.vy *= 0.3; f.vrz = 0; f.vry = 0; f.vz = 0; f.ry = wrapTo(f.ry); f.rz = wrapTo(f.rz); }
  } else if (f.mode === 3) {                            // ritorno al suo posto con una molla e un piccolo rimbalzo
    spring(f, 'x', 'vx', 0, 60, 10.5, dt); spring(f, 'y', 'vy', 0, 60, 10.5, dt); spring(f, 'z', 'vz', 0, 60, 11, dt);
    spring(f, 'rz', 'vrz', 0, 70, 11, dt); spring(f, 'ry', 'vry', 0, 70, 11, dt); spring(f, 'rx', 'vrx', 0, 70, 11, dt);
    if (Math.abs(f.x) + Math.abs(f.y) + Math.abs(f.z) < 0.6 && Math.abs(f.vx) + Math.abs(f.vy) < 6 && Math.abs(f.rz) + Math.abs(f.ry) < 0.003) {
      Object.assign(f, { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, vx: 0, vy: 0, vz: 0, vrx: 0, vry: 0, vrz: 0, mode: 0 });
    }
  }
}

function drawGL(p, dt) {
  const api = HG.api;
  if (!api) return;
  W.intro = -HG.D * STEP;
  const rot = wheelPhysics(dt);
  const om = reducedMotion ? 0 : W.om;
  const ph = heroPin.clientHeight, cw = W.cw, ch = W.ch, R = W.R, th = cw * 0.02;
  const cyW = ph / 2 - W.cy;                                   // centro della ruota nel mondo (y in su)
  const deckY = cyW + R + ch * 0.02, deckZ = cw * 0.55;
  const bank = clamp(om * 0.018, -15, 15), rad = Math.min(Math.abs(om) * 0.035, cw * 0.11), leanTo = clamp(-om * 0.032, -22, 22);
  // ventaglio che si apre verso il puntatore: le carte vicine all'angolo del puntatore si scostano
  const pw = api.toWorld((p.sx * 0.5 + 0.5) * vw, (p.sy * 0.5 + 0.5) * ph);
  const pa = Math.atan2(pw.x, pw.y - cyW) / DEG, pdist = Math.hypot(pw.x, pw.y - cyW);
  const near = p.active && I.done && !reducedMotion ? Math.exp(-Math.pow((pdist - R) / (ch * 1.1), 2)) : 0;
  let best = 0, bestD = 999;
  for (const c of g3) {
    const s = HG.slot[c.i];
    const off = wrap180(s * STEP + rot), d0 = off - pa;
    const spT = near * 10 * (d0 / 22) * Math.exp(-Math.pow(d0 / 22, 2)) * 2.33;
    c.sp += (spT - c.sp) * Math.min(1, dt * 7);
    const a = off + c.sp, d = Math.abs(off);
    c.a = a; c.off = off;
    if (d < bestD) { bestD = d; best = c.i; }
    c.lv += ((leanTo - c.lean) * c.k - c.lv * 8.5) * dt; c.lean += c.lv * dt;
    const hovT = HG.hover === c.i && !W.dragging && c.f.mode === 0 ? 1 : 0;
    c.hv += (hovT - c.hv) * Math.min(1, dt * 9);
    const lift = ease(1 - clamp(d / STEP)) * I.gate, hv = c.hv * (1 - lift * 0.6);
    // posa sulla ruota
    const Rr = R + rad + lift * ch * 0.1 + hv * ch * 0.06, ar = a * DEG;
    const sx = Rr * Math.sin(ar), sy = cyW + Rr * Math.cos(ar);
    const sz = (5 - d / STEP) * th + lift * cw * 0.42 + hv * cw * 0.22;
    const hu = HG.hover === c.i ? HG.hu : 0, hvv = HG.hover === c.i ? HG.hv : 0;
    const srx = (lift * (7 - p.sy * 9)) * DEG - hvv * 0.55 * hv;
    const sry = (bank + lift * p.sx * 13) * DEG + hu * 0.75 * hv;
    const srz = -(a + c.lean) * DEG;
    // posa nel mazzo: coperto, inclinato all'indietro, impilato; il taglio all'americana apre due metà
    const dk = clamp(HG.D - s), e = easeOut3(clamp(dk * 1.35)), arc = Math.sin(Math.PI * clamp(dk * 1.35));
    const side = s % 2 ? 1 : -1, rf = Math.sin(Math.PI * HG.rif), stack = N - s;
    const dx = side * rf * cw * 0.62, dz = deckZ + stack * th * 1.1 + rf * (s % 2 ? th * 4 : 0), dy = deckY + stack * th * 0.5 - rf * cw * 0.05;
    const drz = side * rf * 0.24;
    const f = c.f;
    freePhysics(c, dt, cw);
    const x = lerp(dx, sx, e) + f.x, y = lerp(dy, sy, e) + f.y + arc * ch * 0.12;
    const z = lerp(dz, sz, e) + arc * cw * 0.55 + f.z;
    const rx = lerp(-1.0, srx, e) + f.rx, ry = Math.PI * (1 - e) + sry * e + f.ry, rz = lerp(drz, srz, e) + f.rz;
    api.setPose(c.i, x, y, z, rx, ry, rz, cw);
  }
  if (I.done) setTop(best);
  // la luce del puntatore: un riflesso che scorre sulla vernice
  const lk = (finePointer ? (p.active ? 1 : 0.3) : 0.6) * (reducedMotion ? 0.6 : 1);
  HG.lamp += (lk - HG.lamp) * Math.min(1, dt * 4);
  api.setLamp(pw.x, pw.y, cw * 3.2, HG.lamp * 0.7);
  api.setCatcherZ(-cw * 0.32);
  // si disegna solo se qualcosa si è mosso
  const sig = [rot.toFixed(2), HG.D.toFixed(3), HG.rif.toFixed(3), I.gate.toFixed(3), p.sx.toFixed(3), p.sy.toFixed(3), HG.lamp.toFixed(2),
    ...g3.map((c) => (c.hv + c.sp + c.lean + c.f.x + c.f.y + c.f.z + c.f.rz + c.f.ry).toFixed(2))].join();
  if (sig !== HG.sig) { HG.sig = sig; api.render(); }
}

// puntatore sulla tela: sopra una carta la solleva e la inclina; trascinare in fuori la tira dal mazzo e la lancia;
// trascinare lungo la ruota la fa girare; un clic sul fondo rimescola; un clic sulla carta in cima la apre
const GP = { on: false, id: 0, x0: 0, y0: 0, hit: null, mode: 0, log: [], r: null };
const canvasXY = (e) => { const r = GP.r || glCanvas.getBoundingClientRect(); return [(e.clientX - r.left) * heroPin.clientWidth / r.width, (e.clientY - r.top) * heroPin.clientHeight / r.height]; };
function glHover() {
  if (!HG.api || !HG.moved || GP.on || !I.done || V.open) return;
  HG.moved = false;
  if (HG.mx < 0) { HG.hover = -1; return; }
  const h = HG.api.pick(HG.mx, HG.my);
  HG.hover = h ? h.i : -1;
  if (h) { HG.hu = clamp(h.u * 2, -1, 1); HG.hv = clamp(h.v * 2, -1, 1); }
  const lab = h ? (Math.abs(g3[h.i].off) < STEP * 0.45 ? 'Apri' : 'Tira') : 'Mescola';
  glCanvas.dataset.cursor = lab;
  setCursorLabel(lab);
}
if (GL) {
  glCanvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !GP.on) { GP.r = null; [HG.mx, HG.my] = canvasXY(e); HG.moved = true; } }, { passive: true });
  glCanvas.addEventListener('pointerleave', () => { HG.mx = -1; HG.moved = true; HG.hover = -1; setCursorLabel(''); });
  glCanvas.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || !I.done || !HG.api || HG.busy) return;
    GP.r = glCanvas.getBoundingClientRect();
    const [x, y] = canvasXY(e);
    Object.assign(GP, { on: true, id: e.pointerId, x0: x, y0: y, mode: 0, log: [[performance.now(), x, y]], hit: HG.api.pick(x, y) });
    if (W.tween) { W.tween.kill(); W.tween = null; }
    W.vel = 0;
  });
  window.addEventListener('pointermove', (e) => {
    if (!GP.on || e.pointerId !== GP.id) return;
    const [x, y] = canvasXY(e), dx = x - GP.x0, dy = y - GP.y0;
    if (GP.mode === 0) {
      if (Math.hypot(dx, dy) < 8) return;
      // verso l'esterno della ruota = tiro fuori la carta; lungo la ruota = giro la ruota
      const cx = heroPin.clientWidth / 2, cy = W.cy, rl = Math.hypot(GP.x0 - cx, GP.y0 - cy) || 1;
      const ux = (GP.x0 - cx) / rl, uy = (GP.y0 - cy) / rl, radial = dx * ux + dy * uy, tang = dx * -uy + dy * ux;
      if (GP.hit && radial > Math.abs(tang) * 0.6) {
        GP.mode = 2; const f = g3[GP.hit.i].f; f.mode = 1; f.t = 0;
        HG.hover = -1;
      } else {
        GP.mode = 1; W.dragging = true;
        G.cx = GP.r.left + cx * GP.r.width / heroPin.clientWidth; G.cy = GP.r.top + cy * GP.r.height / heroPin.clientHeight; G.ang = angAt(e); G.log = [];
      }
      glCanvas.classList.add('is-drag');
      setCursorLabel(GP.mode === 2 ? 'Lancia' : 'Gira');
    }
    const now = performance.now();
    if (GP.mode === 1) {
      const a = angAt(e), d = wrap180(a - G.ang);
      G.ang = a; W.drag += d;
      G.log.push([now, d]);
      while (G.log.length && now - G.log[0][0] > 110) G.log.shift();
    } else if (GP.mode === 2) {
      const f = g3[GP.hit.i].f;
      f.tx = dx; f.ty = -dy;
      GP.log.push([now, x, y]);
      while (GP.log.length > 2 && now - GP.log[0][0] > 100) GP.log.shift();
    }
  }, { passive: true });
  const glUp = (e) => {
    if (!GP.on || e.pointerId !== GP.id) return;
    GP.on = false; glCanvas.classList.remove('is-drag');
    const cancel = e.type === 'pointercancel';
    if (GP.mode === 0 && !cancel) glClick(GP.hit);
    else if (GP.mode === 1) {
      W.dragging = false;
      if (G.log.length > 1 && !reducedMotion) { const dtm = Math.max(30, performance.now() - G.log[0][0]); W.vel = clamp(G.log.reduce((s, l) => s + l[1], 0) / dtm * 1350, -1600, 1600); }
    } else if (GP.mode === 2) {
      const f = g3[GP.hit.i].f, L0 = GP.log[0], L1 = GP.log[GP.log.length - 1];
      const dts = Math.max(0.016, (L1[0] - L0[0]) / 1000), vx = (L1[1] - L0[1]) / dts, vy = -(L1[2] - L0[2]) / dts, sp = Math.hypot(vx, vy);
      if (sp > 650 && !reducedMotion && !cancel) {
        // lancio: la carta vola nella direzione del gesto girando su sé stessa, poi torna al suo posto
        Object.assign(f, { mode: 2, t: 0, vx: clamp(vx, -4200, 4200), vy: clamp(vy, -4200, 4200), vrz: clamp(-vx * 0.006, -16, 16), vry: Math.sign(vx || 1) * clamp(sp * 0.006, 6, 18) });
      } else f.mode = 3;
    }
    GP.mode = 0; HG.moved = true;
  };
  window.addEventListener('pointerup', glUp);
  window.addEventListener('pointercancel', glUp);
  hero.addEventListener('wheel', (e) => { if (I.done && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2) W.vel = clamp(W.vel - e.deltaX * 3, -1200, 1200); }, { passive: true });
}
function glClick(hit) {
  if (!hit) { shuffleDeck(); return; }
  const c = g3[hit.i];
  if (Math.abs(c.off) < STEP * 0.45) openGLCard(c.i);
  else spinBy(-c.off);
}
function openGLCard(i) {
  const pr = HG.api.project(i), r = glCanvas.getBoundingClientRect(), k = r.width / heroPin.clientWidth;
  openViewer(i, { cx: r.left + pr.x * k, cy: r.top + pr.y * k, a: pr.a, h: pr.h * k,
    hide: () => { HG.api.setVisible(i, false); HG.sig = ''; },
    show: () => { HG.api.setVisible(i, true); HG.sig = ''; if (glBtns[i] && GP.kbd) glBtns[i].focus({ preventScroll: true }); } });
}
// mescolare: le carte tornano nel mazzo (la ruota si riavvolge), taglio all'americana, nuovo ordine, si ridanno
function shuffleDeck() {
  if (HG.busy || reducedMotion) return;
  HG.busy = true;
  g3.forEach((c) => { if (c.f.mode) c.f.mode = 3; });
  const order = P.map((_, i) => i);
  for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
  const base = W.scroll + W.drag;
  gsap.timeline({ onComplete: () => { HG.busy = false; } })
    .to(I, { gate: 0, duration: 0.2, ease: 'power2.in' }, 0)
    .to(HG, { D: 0, duration: 0.75, ease: 'power2.inOut' }, 0.05)
    .add(() => { order.forEach((ci, s) => { HG.slot[ci] = s; }); W.drag -= Math.round(base / STEP) * STEP; W.vel = 0; }, 0.8)
    .fromTo(HG, { rif: 0 }, { rif: 1, duration: 0.5, ease: 'power1.inOut' }, 0.8)
    .to(HG, { D: N, duration: 1.25, ease: 'power1.inOut' }, 1.3)
    .to(I, { gate: 1, duration: 0.6, ease: 'back.out(2.2)' }, 2.45);
}
// tastiera e lettori di schermo: un pulsante per carta, invisibile finché non ha il fuoco
const glBtns = [];
if (GL) {
  const box = document.createElement('div');
  box.className = 'glbtns';
  P.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'glbtn';
    b.textContent = `${p.r} · ${p.name}: apri la scheda`;
    b.addEventListener('focus', () => { if (I.done) { const c = g3[i]; if (Math.abs(c.off) > 1) spinBy(-c.off); } });
    b.addEventListener('click', () => { if (I.done && !V.open) { GP.kbd = true; const c = g3[i]; if (Math.abs(c.off) < STEP * 0.45) openGLCard(i); else spinBy(-c.off); } });
    box.appendChild(b); glBtns.push(b);
  });
  heroPin.appendChild(box);
}

/* ------------------------------------------------------------------ viewer: un solo flip continuo, la carta cresce fino a diventare la pagina */
const viewer = $('#viewer'), vf = $('#vf'), vfFront = $('#vfFront'), vfBack = $('#vfBack'), vClose = $('#viewerClose');
const V = { open: false, k: 0, tw: null, src: null, art: null, items: [], lines: [], cx: 0, cy: 0, a: 0, s0: 1 };
function drawViewer() {
  const k = V.k, e = ease(k), g = ease(span(k, 0.34, 1));
  const px = lerp(V.cx, vw / 2, e), py = lerp(V.cy, vh / 2, e);
  const sc = lerp(V.s0, 1.5, ease(span(k, 0, 0.5)));
  const w = lerp(W.cw * sc, vw, g), h = lerp(W.ch * sc, vh, g), r = lerp(W.cw * 0.08 * sc, 0, g);
  if (k >= 1) { vf.style.transform = 'none'; vfBack.style.transform = 'none'; vfBack.style.clipPath = 'none'; vfFront.style.visibility = 'hidden'; }
  else {
    vfFront.style.visibility = '';
    vfBack.style.transform = '';
    vf.style.transform = `translate3d(${f1(px)}px,${f1(py)}px,${f1(Math.sin(k * Math.PI) * 90)}px) rotate(${f2(V.a * (1 - e))}deg) rotateY(${f2(180 * e)}deg) translate3d(${f1(-px)}px,${f1(-py)}px,0)`;
    vfFront.style.transform = `translate3d(${f1(px - W.cw / 2)}px,${f1(py - W.ch / 2)}px,1px) scale(${f3(w / W.cw)},${f3(h / W.ch)})`;
    const lx = vw - px;                                   // il retro è specchiato: la finestra resta centrata sul perno
    vfBack.style.clipPath = `inset(${f1(py - h / 2)}px ${f1(vw - lx - w / 2)}px ${f1(vh - py - h / 2)}px ${f1(lx - w / 2)}px round ${f1(r)}px)`;
  }
  V.items.forEach((el, i) => {
    const q = ease(span(k, 0.66 + i * 0.03, 0.9 + i * 0.03));
    el.style.opacity = f3(q); el.style.transform = `translate3d(0,${f1((1 - q) * 30)}px,0)`;
  });
  V.lines.forEach((el, i) => { el.style.transform = `translate3d(0,${f1((1 - ease(span(k, 0.6 + i * 0.06, 0.95))) * 108)}%,0)`; });
  vClose.style.opacity = f3(span(k, 0.85, 1));
}
// src: { cx, cy, a, h, hide, show } — da dove parte la carta sullo schermo (DOM o proiezione della tela WebGL)
function openViewer(i, src) {
  if (V.open) return;
  V.open = true; V.src = src;
  const p = P[i];
  vw = window.innerWidth; vh = window.innerHeight;
  V.cx = src.cx; V.cy = src.cy; V.a = src.a; V.s0 = clamp(src.h / W.ch, 0.8, 1.5);
  viewer.hidden = false;
  viewer.style.setProperty('--cw', W.cw + 'px');
  vfFront.innerHTML = face(p);
  vfBack.innerHTML = sheetHTML(p);
  V.art = $('.sheet__art .card', vfBack);
  V.items = [...$$('[data-in]', vfBack), V.art];
  V.lines = $$('.sheet__name .ln > span', vfBack);
  src.hide();
  if (lenis) lenis.stop();
  root.style.overflow = 'hidden';
  V.k = 0; drawViewer();
  if (V.tw) V.tw.kill();
  V.tw = gsap.to(V, { k: 1, duration: reducedMotion ? 0.01 : 1.15, ease: 'power1.inOut', onUpdate: drawViewer });
  vClose.focus({ preventScroll: true });
}
function closeViewer() {
  if (!V.open) return;
  if (V.tw) V.tw.kill();
  V.tw = gsap.to(V, { k: 0, duration: reducedMotion ? 0.01 : 0.95, ease: 'power1.inOut', onUpdate: drawViewer, onComplete: closed });
}
function closed() {
  viewer.hidden = true; vfBack.innerHTML = ''; vfFront.innerHTML = ''; V.art = null; V.items = []; V.lines = [];
  if (V.src) V.src.show();
  root.style.overflow = '';
  if (lenis) lenis.start();
  V.open = false; V.tw = null;
}
vClose.addEventListener('click', closeViewer);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeViewer();
  if (V.open || !I.done || !/^Arrow(Left|Right)$/.test(e.key)) return;
  const dir = e.key === 'ArrowRight' ? 1 : -1;
  if (heroP < 0.999 && window.scrollY < heroPin.clientHeight * 2.6) spinBy(-dir * STEP);
  else if (inView.get('progetti') && deckP > 0 && deckP < 1) deckGo(deckCur + dir);
});

/* ------------------------------------------------------------------ 2. manifesto: la cascata */
const mani = $('#manifesto'), maniText = $('#maniText'), maniBox = $('#maniCards');
const maniWords = (() => {
  const words = maniText.textContent.trim().split(/\s+/);
  maniText.setAttribute('aria-label', words.join(' '));
  maniText.innerHTML = words.map((w) => `<span class="mw" aria-hidden="true">${w}</span>`).join(' ');
  return $$('.mw', maniText);
})();
// dieci carte versate da una mano all'altra: metà passano dietro il testo, metà davanti
const maniCards = P.map((p, i) => {
  const el = makeCard(p);
  const front = i % (narrow() ? 5 : 3) === 0;
  el.style.zIndex = 1;                          // tutte dietro al testo: il manifesto resta leggibile
  maniBox.appendChild(el);
  return { el, body: $('.card__body', el), shadow: $('.card__shadow', el), i, front, sx: ((i * 53) % 17) / 17 - 0.5, sp: (i % 2 ? 1 : -1) * (0.7 + ((i * 29) % 7) / 10), px: 0, py: 0 };
});
let maniP = 0;
progress(mani, (p) => {
  maniP = p;
  if (reducedMotion) return;
  const f = span(p, 0.2, 0.62) * (maniWords.length + 3);
  maniWords.forEach((w, i) => { w.style.opacity = f2(0.2 + 0.8 * clamp(f - i)); });
}, { start: 'top bottom', end: 'bottom top' });
function drawMani(p, t) {
  const r = mani.getBoundingClientRect(), m = narrow(), cw = m ? 104 : clamp(vw * 0.13, 120, 210);
  if (maniBox._cw !== cw) { maniBox._cw = cw; maniBox.style.setProperty('--cw', cw + 'px'); }
  const mx = (p.x * 0.5 + 0.5) * vw, my = (p.y * 0.5 + 0.5) * vh;
  for (const c of maniCards) {
    const u = span(maniP, 0.08 + c.i * 0.046, 0.5 + c.i * 0.046), g = u * (0.45 + 0.55 * u);
    // traiettoria: esce in alto a destra, cade accelerando in un arco verso sinistra
    let x = vw * (c.front ? lerp(0.9, 0.55, u) : lerp(0.84, m ? 0.2 : 0.3, u)) + c.sx * vw * 0.16 + Math.sin(u * 5 + c.i) * vw * 0.03;
    let y = lerp(-cw * 1.6, vh + cw * 1.7, g) + Math.sin(t * 1.3 + c.i) * 6;
    // il puntatore sposta le carte che gli passano vicino
    const dx = x - mx, dy = y - my, dd = Math.hypot(dx, dy), push = p.active && !reducedMotion ? Math.max(0, 1 - dd / (cw * 2.2)) : 0;
    c.px += (dx / (dd || 1) * push * cw * 0.9 - c.px) * 0.12; c.py += (dy / (dd || 1) * push * cw * 0.9 - c.py) * 0.12;
    x += c.px; y += c.py;
    const spin = u * 300 * c.sp;
    c.el.style.transform = `translate3d(${f1(x - cw / 2)}px,${f1(y - r.top - cw * 0.7)}px,0) rotate(${f2(c.sp * 24 + spin * 0.22)}deg)`;
    c.body.style.transform = `rotateX(${f2(Math.sin(u * 5 + c.i) * 30)}deg) rotateY(${f2(Math.sin(u * 7 + c.i * 2) * 46 + scrollVel * 0.8 + (c.i % 2 ? 360 * ease(span(u, 0.25, 0.75)) : 0))}deg)`;
    c.shadow.style.transform = `translate3d(${f1(10 + (c.front ? 16 : 4))}px,${f1(12 + (c.front ? 20 : 5))}px,0)`;
  }
  maniText.style.transform = `skewX(${f2(clamp(-scrollVel * 0.22, -9, 9))}deg)`;
}

/* ------------------------------------------------------------------ 3. progetti: dieci schede lanciate una dopo l'altra */
const deckPin = $('#deckPin'), nav = $('.nav'), deckCount = $('#deckCount'), deckPips = $('#deckPips');
const sheets = P.map((p, k) => {
  const el = document.createElement('div');
  el.className = 'deck__sheet';
  el.style.zIndex = N - k;
  el.innerHTML = sheetHTML(p);
  deckPin.appendChild(el);
  return { el, card: $('.sheet__art .card', el), body: $('.sheet__art .card__body', el), name: $('.sheet__name', el), lines: $$('.sheet__name .ln > span', el), ins: $$('[data-in]', el), vis: true };
});
deckPips.innerHTML = P.map((p) => `<li>${p.r}</li>`).join('');
const pips = $$('li', deckPips);
let deckP = 0, deckCur = -1;
const D = { drag: 0, on: false, x: 0, y: 0, lock: 0, tw: null };
const deckST = progress('#progetti', (p) => { deckP = p; }, { start: () => `top top-=${RR()}px`, end: '+=' + (N - 1) * 64 + '%', pin: true });
function deckGo(n) {
  n = clamp(n, 0, N - 1);
  const y = deckST.start + (deckST.end - deckST.start) * n / (N - 1) + 1;
  if (lenis) lenis.scrollTo(y, { duration: 0.9 }); else window.scrollTo(0, y);
}
$('.deck__go--prev').addEventListener('click', () => deckGo(deckCur - 1));
$('.deck__go--next').addEventListener('click', () => deckGo(deckCur + 1));
// lancio col trascinamento: la scheda segue il dito e, oltre una soglia, vola via
deckPin.addEventListener('pointerdown', (e) => { if (e.button > 0 || e.target.closest('button')) return; D.on = true; D.lock = 0; D.x = e.clientX; D.y = e.clientY; if (D.tw) D.tw.kill(); });
window.addEventListener('pointermove', (e) => {
  if (!D.on) return;
  const dx = e.clientX - D.x, dy = e.clientY - D.y;
  if (!D.lock) { if (Math.hypot(dx, dy) < 8) return; D.lock = Math.abs(dx) > Math.abs(dy) ? 1 : 2; if (D.lock === 1) deckPin.classList.add('is-drag'); }
  if (D.lock === 1) D.drag = clamp(-dx / (vw * 0.45), -1, 1);
}, { passive: true });
const deckEnd = () => {
  if (!D.on) return;
  D.on = false; deckPin.classList.remove('is-drag');
  if (D.lock !== 1) return;
  const base = Math.round(deckP * (N - 1));
  if (Math.abs(D.drag) > 0.22) deckGo(base + Math.sign(D.drag));
  D.tw = gsap.to(D, { drag: 0, duration: reducedMotion ? 0.01 : 0.7, ease: 'power2.out' });
};
window.addEventListener('pointerup', deckEnd);
window.addEventListener('pointercancel', deckEnd);
function drawDeck(p) {
  const q = clamp(deckP * (N - 1) + D.drag * 0.62, 0, N - 1), w = deckPin.clientWidth, h = deckPin.clientHeight;
  const cur = Math.min(N - 1, Math.floor(q + 0.3)), v = clamp(scrollVel, -50, 50);
  if (cur !== deckCur) { deckCur = cur; deckCount.textContent = String(cur + 1).padStart(2, '0'); pips.forEach((el, i) => el.classList.toggle('is-on', i === cur)); }
  sheets.forEach((s, k) => {
    const t = ease(span(q - k, 0.42, 0.96)), j = Math.min(3, Math.max(0, k - q));
    const vis = t < 1 && j < 2.5;
    if (vis !== s.vis) { s.vis = vis; s.el.style.visibility = vis ? '' : 'hidden'; }
    if (!vis) return;
    // la scheda in cima viene lanciata: ruota su tre assi e mostra lo spessore
    if (t > 0) s.el.style.transform = `translate3d(${f2(-t * 118)}%,${f2(-t * 30)}%,${f1(t * 140)}px) rotate(${f2(-t * 19)}deg) rotateY(${f2(-t * 58)}deg) rotateX(${f2(t * 12)}deg)`;
    else { const sc = 1 - j * 0.024, tl = Math.max(0, 1 - j); s.el.style.transform = `translate3d(${f1(w * (1 - sc) / 2)}px,${f1(j * 10)}px,0) scale(${f3(sc)}) rotateY(${f2(p.sx * 1.4 * tl)}deg) rotateX(${f2(-p.sy * 1.1 * tl)}deg)`; }
    // la scheda sotto riceve la sua carta come una carta distribuita: arriva girando e si scopre
    const dl = k === 0 ? 1 : ease(span(q - (k - 1), 0.5, 1.04)), out = 1 - dl;
    s.card.style.transform = `translate3d(${f1(p.sx * 20 * (1 + t * 2) + out * w * 0.42)}px,${f1(p.sy * 14 * (1 + t * 2) - out * h * 0.2)}px,${f1(out * 120)}px) rotate(${f2(7 + p.sx * 3 + out * 64)}deg)`;
    s.body.style.transform = `rotateY(${f2(p.sx * 13 - out * 180)}deg) rotateX(${f2(-p.sy * 10)}deg)`;
    if (k === cur) gloss(s.card, p);
    s.name.style.transform = `translate3d(${f1(-p.sx * 9)}px,${f1(-p.sy * 5)}px,0) skewX(${f1(-8 - v * 0.4)}deg) scaleY(${f3(1 + Math.abs(v) * 0.006)})`;
    s.lines.forEach((el, i) => { el.style.transform = `translate3d(0,${f1((1 - ease(span(dl, 0.25 + i * 0.2, 0.85 + i * 0.15))) * 108)}%,0)`; });
    const io2 = ease(span(dl, 0.5, 1));
    s.ins.forEach((el) => { el.style.opacity = f3(io2); });
  });
}
// il riflesso sulla vernice va nel verso opposto all'inclinazione, come una luce ferma
function gloss(el, p) {
  el.style.setProperty('--gx', f1(-p.sx * 26 - 4) + '%');
  el.style.setProperty('--gy', f1(-p.sy * 18) + '%');
}
function tiltArt(card, body, p) {
  gloss(card, p);
  card.style.transform = `translate3d(${f1(p.sx * 20)}px,${f1(p.sy * 14)}px,0) rotate(${f2(7 + p.sx * 3)}deg)`;
  body.style.transform = `rotateY(${f2(p.sx * 13)}deg) rotateX(${f2(-p.sy * 10)}deg)`;
}

/* ------------------------------------------------------------------ 4. cosa faccio: il castello di carte che crolla sul tavolo */
const castle = $('#tableCastle'), tablePin = $('.table__pin'), ground = $('.table__ground'), tablePush = $('#tablePush');
const SPOTS_D = [[-0.08, -0.32, -14, 'f', 1.7], [0.13, -0.36, 8, 'b', 0.5], [0.4, 0.0, 12, 'f', 1.5], [-0.45, 0.05, 18, 'b', 0.6], [-0.33, 0.19, -8, 'b', 0.7],
  [-0.03, 0.03, 5, 'b', 0.4], [0.13, 0.18, -18, 'f', 1.9], [0.27, -0.13, -12, 'b', 0.7], [-0.16, 0.36, 10, 'b', 0.6], [-0.02, 0.39, -6, 'f', 1.4]];
const SPOTS_M = [[-0.4, -0.4, -14, 'f', 1.6], [-0.02, -0.42, 6, 'b', 0.5], [0.4, -0.39, 12, 'f', 1.5], [-0.46, -0.24, 18, 'b', 0.6], [-0.3, -0.115, -8, 'f', 1.3],
  [0.04, -0.27, 5, 'b', 0.4], [0.44, -0.2, -20, 'f', 1.8], [-0.06, -0.12, -12, 'b', 0.7], [0.18, -0.105, 10, 'b', 0.6], [0.4, -0.08, -6, 'b', 0.5]];
const SPOTS_X = [[-0.56, -0.5, 30], [0.57, -0.52, -24], [0.58, 0.5, 40], [-0.57, 0.52, -36], [0.1, -0.66, 12]];   // le cinque in più escono dal tavolo
// quindici carte: tre capanne, due solai, due capanne, un solaio, una capanna in cima
const CAST = [];
[[0, -2], [0, 0], [0, 2], [1, -1], [1, 1]].forEach(([l, x]) => CAST.push({ l, x, k: 'L' }, { l, x, k: 'R' }));
CAST.push({ l: 0, x: -1, k: 'F' }, { l: 0, x: 1, k: 'F' }, { l: 1, x: 0, k: 'F' }, { l: 2, x: 0, k: 'L' }, { l: 2, x: 0, k: 'R' });
const tableCards = CAST.map((c, n) => {
  const spot = n < 10 ? n : -1, pi = n < 10 ? n : (n * 3 + 1) % 10;
  const el = makeCard(P[pi]);
  castle.appendChild(el);
  return { ...c, el, shadow: $('.card__shadow', el), n, spot, turn: (n % 2 ? 1 : -1) * (1 + (n % 3)) };
});
const svcs = $$('.svc'), tSpans = $$('.table__title span'), tChars = tSpans.map(splitChars), tEnter = enterState('#servizi', 'top 55%');
$('.table__title').setAttribute('aria-label', 'Cosa faccio');
tSpans.forEach((s) => s.setAttribute('aria-hidden', 'true'));
let tableP = 0;
const TB = { push: 0, pv: 0 };
progress('#servizi', (p) => { tableP = p; }, { start: () => `top top-=${RR()}px`, end: '+=210%', pin: true });
tablePush.addEventListener('click', () => { TB.pv += (TB.pv >= 0 ? 1 : -1) * 11; });
function drawTable(p, t, dt) {
  const w = tablePin.clientWidth, h = tablePin.clientHeight, m = narrow();
  const cw = m ? Math.min(w * 0.215, h * 0.105) : Math.min(w * 0.118, h * 0.22), ch = cw * 1.4;
  if (tablePin._cw !== cw) { tablePin._cw = cw; tablePin.style.setProperty('--cw', cw + 'px'); }
  TB.pv += (-TB.push * 70 - TB.pv * 4.5) * dt; TB.push += TB.pv * dt;
  const spots = m ? SPOTS_M : SPOTS_D, s = m ? 0.92 : 0.8, AL = 20, al = AL * Math.PI / 180;
  const chs = ch * s, dx = chs * Math.sin(al), hy = chs * Math.cos(al), H = 3 * hy;
  const E = ease(span(tableP, 0.1, 0.5)), up = 1 - E, calm = reducedMotion ? 0 : 1;
  // il castello si guarda di tre quarti e segue il puntatore; mentre crolla la vista torna frontale
  castle.style.transform = `translate3d(0,${f1((m ? -0.2 : 0.035) * h * up)}px,${f1(cw * 1.1 * up)}px) rotateX(${f2(up * (-13 - p.sy * 8))}deg) rotateY(${f2(up * (-31 + p.sx * 24 + TB.push * 7 + Math.sin(t * 0.5) * 3 * calm))}deg)`;
  ground.style.transform = `translate3d(-50%,${f1(H / 2)}px,0) rotateX(90deg) scale(${f3(dx * 6.6 / 100)},${f3(cw * s * 1.5 / 100)})`;
  ground.style.opacity = f3(up);
  for (const c of tableCards) {
    const st = 0.1 + (2 - c.l) * 0.055 + (c.n % 5) * 0.012, e = ease(span(tableP, st, st + 0.36)), air = Math.sin(e * Math.PI);
    const yb = H / 2 - c.l * hy, wob = TB.push * 4 * (1 + c.l * 0.6);
    let x0, y0, c10 = 0, a0 = 0, b0 = 0, c20 = 0;
    if (c.k === 'F') { x0 = c.x * dx; y0 = yb - hy - 2; c10 = 90; a0 = 90; }
    else { const sg = c.k === 'L' ? -1 : 1; x0 = c.x * dx + sg * dx / 2 + wob; y0 = yb - hy / 2; b0 = sg * 90; c20 = -sg * (AL + wob * 0.2); }
    let x1, y1, z1, r1, b1 = 0, d = 1;
    if (c.spot >= 0) { const sp = spots[c.spot]; d = sp[4]; x1 = sp[0] * w + p.sx * d * 16; y1 = sp[1] * h + p.sy * d * 12; z1 = d > 1 ? 140 : -140; r1 = sp[2] + (tableP - 0.5) * d * 5; }
    else { const sp = SPOTS_X[c.n - 10]; x1 = sp[0] * w; y1 = sp[1] * h; z1 = 220; r1 = sp[2]; b1 = 180; }
    const x = lerp(x0, x1, e), y = lerp(y0, y1, e) - air * 30, z = lerp(0, z1, e) + air * 110;
    c.el.style.transform = `translate3d(${f1(x)}px,${f1(y)}px,${f1(z)}px) rotateZ(${f2(lerp(c20, 0, e))}deg) rotateX(${f2(lerp(a0, 0, e) + air * 40 * c.turn)}deg) rotateY(${f2(lerp(b0, b1, e) + air * 25 * c.turn)}deg) rotateZ(${f2(lerp(c10, r1, e))}deg) scale(${f3(lerp(s, 1, e))})`;
    const sh = (d > 1 ? 14 : 5) * e + air * 18 + 2;
    c.shadow.style.transform = `translate3d(${f1(sh * 0.8)}px,${f1(sh)}px,0)`;
    c.shadow.style.opacity = f3(span(e, 0.55, 1));
  }
  svcs.forEach((el, i) => {
    const e = ease(span(tableP, 0.46 + i * 0.09, 0.66 + i * 0.09));
    el.style.opacity = f3(e);
    el.style.transform = `translate3d(${f1(p.sx * 6)}px,${f1((1 - e) * 46 + p.sy * 5)}px,0) rotate(${f2((1 - e) * (i % 2 ? 5 : -5))}deg)`;
  });
  const pk = 1 - span(tableP, 0.04, 0.1);
  tablePush.style.opacity = f3(pk); tablePush.style.visibility = pk > 0.02 ? '' : 'hidden';
  const sp = (m ? 0 : 4) + tableP * (m ? 1.5 : 4);
  tSpans[0].style.transform = `translate3d(${f2(-sp - p.sx * 0.5)}vw,0,0) skewX(-8deg)`;
  tSpans[1].style.transform = `translate3d(${f2(sp - p.sx * 0.5)}vw,0,0) skewX(-8deg)`;
  drawChars(tChars[0], scrollVel, t, tEnter.k, 1); drawChars(tChars[1], scrollVel, t, tEnter.k, -1);
}

/* ------------------------------------------------------------------ 5. metodo: il mazzo steso a nastro, poi le carte si girano */
const rowPin = $('.row__pin'), rowBar = $('#rowBar'), rowTitle = $('.row__title');
const rowChars = (() => { const txt = rowTitle.textContent; rowTitle.setAttribute('aria-label', txt); const c = splitChars(rowTitle); c.forEach((k) => k.setAttribute('aria-hidden', 'true')); return c; })();
const rowEnter = enterState('#metodo', 'top 55%');
const steps = $$('.step').map((li, i) => {
  const inner = li.innerHTML;
  li.innerHTML = `<span class="card__shadow"></span><div class="flip">${SIDES}<div class="flip__face flip__back cback"></div><div class="flip__face flip__front step__front">${inner}</div></div>`;
  li.dataset.cursor = 'Gira';
  const s = { li, flip: $('.flip', li), shadow: $('.card__shadow', li), i, hv: 0, hov: false, extra: 0, turned: false };
  li.addEventListener('pointerenter', () => { s.hov = true; });
  li.addEventListener('pointerleave', () => { s.hov = false; });
  li.addEventListener('click', () => { s.turned = !s.turned; gsap.to(s, { extra: s.turned ? 180 : 0, duration: reducedMotion ? 0.01 : 0.7, ease: 'back.out(1.4)' }); });
  return s;
});
let rowP = 0;
progress('#metodo', (p) => { rowP = p; }, { start: () => `top top-=${RR()}px`, end: '+=270%', pin: true });
function drawRow(p, t) {
  const w = rowPin.clientWidth, h = rowPin.clientHeight, m = narrow();
  const cw = m ? Math.min(w * 0.62, h * 0.35) : Math.min(w * 0.158, h * 0.34, 260);
  if (rowPin._cw !== cw) { rowPin._cw = cw; rowPin.style.setProperty('--cw', cw + 'px'); }
  const gap = cw * (m ? 0.12 : 0.1), pitch = cw + gap, F0 = 0.3, FS = 0.112, FD = 0.15;
  const al = ease(span(rowP, 0.03, 0.27)), travel = al * pitch * 4.2;
  // su mobile la fila è più larga dello schermo: la "camera" segue la carta che si sta girando
  const cam = m ? clamp((rowP - F0 - FD * 0.3) / FS, 0, 4) * pitch : 0, x0 = m ? 0 : -2 * pitch;
  for (const s of steps) {
    const f = ease(span(rowP, F0 + s.i * FS, F0 + s.i * FS + FD)), air = Math.sin(f * Math.PI);
    // stesa: la mano scorre verso destra e lascia cadere una carta per posto
    const tx = Math.min(travel, s.i * pitch), mv = clamp((s.i * pitch - travel) / pitch);
    s.hv += ((s.hov ? 1 : 0) - s.hv) * 0.14;
    const x = x0 + tx - cam + p.sx * 8, y = -mv * 14 - s.i * mv * 2 - air * 22 - s.hv * 12 + p.sy * 6;
    s.li.style.transform = `translate3d(${f1(x)}px,${f1(y)}px,0) rotate(${f2(-mv * 7 + (1 - al) * (s.i - 2) * 1.2)}deg)`;
    s.li.style.zIndex = 5 - s.i + (air > 0.05 || s.hv > 0.05 ? 10 : 0);
    if (s.hv > 0.02) gloss(s.flip, { sx: p.sx * s.hv, sy: p.sy * s.hv });
    s.flip.style.transform = `translate3d(0,0,${f1(air * 90 + s.hv * 30)}px) rotateX(${f2(s.hv * -p.sy * 10)}deg) rotateY(${f2(180 * (1 - f) + s.extra + s.hv * p.sx * 10)}deg)`;
    const sh = 7 + air * 20 + s.hv * 10;
    s.shadow.style.transform = `translate3d(${f1(sh * 0.8)}px,${f1(sh)}px,0)`;
  }
  rowBar.style.transform = `scaleX(${rowP.toFixed(4)})`;
  drawChars(rowChars, scrollVel, t, rowEnter.k);
}

/* ------------------------------------------------------------------ 6. contatti: il ventaglio e l'ultima carta */
const lastFlip = $('#lastFlip'), lastCard = $('#lastCard'), lastFan = $('#lastFan'), lastT = $$('.last__title span');
const lastChars = lastT.map(splitChars), lastEnter = enterState('#contatti', 'top 55%');
const lastShadow = document.createElement('span');
lastShadow.className = 'card__shadow';
lastCard.prepend(lastShadow);
const fan = P.slice(0, 9).map((p, i) => { const el = makeCard(p, { thick: false }); lastFan.appendChild(el); return { el, i, up: 0 }; });
const L = { p: 0, extra: 0, turned: false };
progress('#contatti', (p) => { L.p = p; }, { start: () => `top top-=${RR()}px`, end: '+=130%', pin: true });
function toggleLast() {
  L.turned = !L.turned;
  gsap.to(L, { extra: L.turned ? 180 : 0, duration: reducedMotion ? 0.01 : 0.8, ease: 'back.out(1.3)' });
}
lastFlip.addEventListener('click', toggleLast);
lastFlip.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleLast(); } });
function drawLast(p, t) {
  const f = ease(span(L.p, 0.3, 0.72)), air = Math.sin(f * Math.PI), m = narrow();
  const cw = lastCard.offsetWidth, ch = cw * 1.4;
  // il ventaglio si apre dietro l'ultima carta e segue il puntatore
  const F = ease(span(L.p, 0.02, 0.5)), sweep = m ? 10 : 12.5, R = ch * 0.95;
  for (const c of fan) {
    const ang = (c.i - 4) * sweep * F + p.sx * 7 * F, near = Math.exp(-Math.pow((ang - p.sx * 55) / 14, 2)) * F;
    c.up += (near - c.up) * 0.12;
    c.el.style.transform = `translate3d(${f1(p.sx * 10)}px,${f1(R * 0.8 + (1 - F) * ch * 0.4)}px,0) rotate(${f2(ang)}deg) translate3d(0,${f1(-R - c.up * ch * 0.09)}px,0) scale(${f3((m ? 0.56 : 0.62) + c.up * 0.04)})`;
  }
  const y = (1 - ease(span(L.p, 0.1, 0.5))) * vh * 0.24 - air * 24 + p.sy * 10;
  gloss(lastFlip, p);
  lastFlip.style.transform = `translate3d(${f1(p.sx * 18)}px,${f1(y)}px,${f1(air * 120)}px) rotate(${f2(lerp(-12, -4, f))}deg) rotateX(${f2(-p.sy * 9)}deg) rotateY(${f2(180 * (1 - f) + L.extra + p.sx * 12)}deg)`;
  const sh = 12 + air * 26;
  lastShadow.style.transform = `translate3d(${f1(sh * 0.8 + p.sx * 6)}px,${f1(y + sh)}px,0) rotate(${f2(lerp(-12, -4, f))}deg)`;
  lastT[0].style.transform = `translate3d(${f1(-p.sx * 10 - (1 - f) * 30)}px,0,0) skewX(-9deg)`;
  lastT[1].style.transform = `translate3d(${f1(p.sx * 7 + (1 - f) * 30)}px,${f1(p.sy * 4)}px,0) skewX(-9deg)`;
  drawChars(lastChars[0], scrollVel, t, lastEnter.k); drawChars(lastChars[1], scrollVel, t, lastEnter.k);
}

/* ------------------------------------------------------------------ ogni scena è una carta posata sulla precedente */
const scenes = $$('main section[id]').map((s) => ({ s, el: s.id === 'hero' ? heroPin : $('.sc', s), dim: $('.sc__dim', s), i: 0, o: 0 }));
function drawScene(sc) {
  const el = sc.el;
  if (sc.o > 0.001) el.style.transform = `translate3d(0,${f1(sc.o * vh * 0.82)}px,0) scale(${f3(1 - sc.o * 0.075)})`;
  else if (sc.i > 0.001) el.style.transform = `rotate(${f2(sc.i * 2.4)}deg)`;
  else el.style.transform = '';
  sc.dim.style.opacity = f3(sc.o * 0.5);
}
if (!reducedMotion) scenes.forEach((b, n) => {
  if (!n) return;
  const a = scenes[n - 1];
  ScrollTrigger.create({ trigger: b.s, start: 'top bottom', end: () => `top top-=${RR()}px`, scrub: true,
    onUpdate: (st) => { a.o = st.progress; b.i = 1 - st.progress; drawScene(a); drawScene(b); },
    onRefresh: (st) => { a.o = st.progress; b.i = 1 - st.progress; drawScene(a); drawScene(b); } });
});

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
  $$('.arrow, .nav__logo, .deck__go, .nav__links a, .viewer__close, .table__push').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' }), yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.35); yTo((e.clientY - r.top - r.height / 2) * 0.35); });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* ------------------------------------------------------------------ ciclo di disegno */
let lastT0 = 0;
pointer.onFrame((p, t) => {
  const dt = clamp(t - lastT0, 0.001, 0.05); lastT0 = t;
  const y = window.scrollY;
  scrollVel += ((y - lastY) - scrollVel) * 0.12; lastY = y;
  if (reducedMotion) scrollVel = 0;
  if (inView.get('hero')) { drawTitle(p, t); if (GL) { glHover(); drawGL(p, dt); } else drawWheel(p, dt); }
  if (inView.get('manifesto')) drawMani(p, t);
  if (inView.get('progetti')) drawDeck(p);
  if (inView.get('servizi')) drawTable(p, t, dt);
  if (inView.get('metodo')) drawRow(p, t);
  if (inView.get('contatti')) drawLast(p, t);
  if (V.art && V.k >= 1) tiltArt(V.art, $('.card__body', V.art), p);
});

function layout() { vw = window.innerWidth; vh = window.innerHeight; fitTitle(); layoutWheel(); glSize(); }
let rz;
window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { layout(); ScrollTrigger.refresh(); }, 150); });
layout();
ScrollTrigger.sort();


/* ------------------------------------------------------------------ apertura: il caricamento è la hero */
// Nessuna schermata a parte. Dal primo fotogramma la pagina è quella finale:
//  · il mazzo (stessa tela, stesse carte) si mescola e si distribuisce sulla ruota mentre si carica → è la ruota della hero
//  · il contatore sta nello spazio del titolo, invertito dallo stesso rettangolo rosso → scende e lascia salire "MOVIMENTO"
//  · la riga sotto la nav si riempie col caricamento → si ritira nel logo e da lì salgono le voci della nav
//  · le etichette agli angoli dicono cosa sta facendo il mazzo → ruotano sul loro testo definitivo
//  · "Carta 03 di 10" sotto la ruota → diventa il nome della carta in cima; le frecce si staccano dal mazzo
const navLine = $('.nav__line'), wheelSmall = $('.wheel__mark small');
const fontsReady = document.fonts ? Promise.all([document.fonts.ready, document.fonts.load('900 60px Unbounded').catch(() => 0)]) : Promise.resolve();
const imgs = P.filter((p) => p.img).map((p) => preload(`media/${p.img}.webp`));
const LD = { done: 0, total: 2 + imgs.length + (GL ? 1 + N : 0), t0: performance.now(), min: reducedMotion ? 450 : 2600, skip: false, went: false, tl: null, last: performance.now() };
const bump = () => { LD.done++; };
fontsReady.finally(bump); fontsReady.finally(bump);
imgs.forEach((pr) => pr.finally(bump));
if (GL) {
  import('./hero3d.js').then(async (m) => {
    const api = m.createHero3D(glCanvas, { mobile: narrow() });
    P.forEach((_, i) => api.addCard(i));
    HG.api = api; glSize(); bump();
    await fontsReady; await Promise.all(imgs);
    for (let i = 0; i < N; i++) {                 // una faccia per volta, nell'ordine in cui le carte scendono
      const p = P[i];
      await api.buildFace(i, p, p.art && p.art !== 'num' ? ART[p.art]() : null, 'Unbounded');
      HG.faces++; bump();
    }
  }).catch((err) => { console.warn('WebGL non disponibile, uso la ruota CSS', err); location.replace('?nowebgl'); });
}
setTimeout(() => { LD.skip = true; LD.done = LD.total; HG.faces = N; }, 6500);
function tickLoad() {
  if (LD.went) return;
  const now = performance.now(), el = (now - LD.t0) / 1000, dt = Math.min(0.05, (now - LD.last) / 1000);
  LD.last = now;
  const real = LD.done / LD.total;
  let shown;
  if (GL) {
    // prima mezzo secondo di taglio all'americana, poi la distribuzione segue il caricamento vero
    HG.rif = reducedMotion || LD.skip ? 0 : clamp(el / 0.6);
    const timeT = LD.skip ? 1 : clamp((el - 0.6) / (LD.min / 1000 - 0.6));
    const Dt = N * Math.min(timeT, real, HG.faces / N);
    HG.D = reducedMotion ? Dt : HG.D + (Dt - HG.D) * Math.min(1, dt * (LD.skip ? 14 : 7));
    if (Dt >= N && HG.D > N - 0.004) HG.D = N;
    shown = HG.D / N;
  } else {
    const target = Math.min(real, LD.skip ? 1 : el * 1000 / LD.min);
    I.load += (target - I.load) * 0.2;
    if (target >= 1 && I.load > 0.985) I.load = 1;
    shown = I.load;
  }
  setCounter(Math.round(shown * 100));
  navLine.style.transform = `scaleX(${shown.toFixed(4)})`;
  const k = Math.min(N, Math.floor(shown * N + 0.02));
  const txt = `Carta ${String(k).padStart(2, '0')} di 10`;
  if (wheelName.textContent !== txt) wheelName.textContent = txt;
  if (shown >= 1) { LD.went = true; gsap.ticker.remove(tickLoad); go(); }
}
gsap.ticker.add(tickLoad);
function finish() {
  if (I.done) return;
  I.done = true; I.title = 1; I.gate = 1;
  root.classList.remove('is-intro'); root.classList.add('is-ready');
  wheelSmall.textContent = 'tocca la carta in cima';
  $('.wheel__mark').setAttribute('aria-live', 'polite');
  ScrollTrigger.refresh();
}
function go() {
  layout();
  W.active = -1;
  const tl = LD.tl = gsap.timeline({ onComplete: finish });
  // colpo: il numero scende, "MOVIMENTO" sale con le stesse lettere deformate; la carta in cima si solleva
  tl.to(I, { title: 1, duration: 1.4, ease: 'none' }, 0)
    .to(I, { gate: 1, duration: 0.75, ease: 'back.out(2.4)' }, 0.25)
    .add(() => { root.classList.remove('is-intro'); setTopNow(); wheelSmall.textContent = 'tocca la carta in cima'; }, 0.3)
    .add(() => {}, 1.6);
  if (reducedMotion) tl.timeScale(4);
  if (LD.skip) tl.timeScale(2.5);
}
function setTopNow() {
  const list = GL ? g3 : cards;
  let best = 0, bd = 999;
  list.forEach((c) => { const d = Math.abs(GL ? c.off : c.a); if (d < bd) { bd = d; best = c.i; } });
  W.active = -1; setTop(best);
}
// l'apertura si può saltare: clic, tasto o scroll la portano subito alla fine
const skip = () => { LD.skip = true; if (LD.tl) LD.tl.timeScale(5); };
['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((ev) => window.addEventListener(ev, () => { if (!I.done) skip(); }, { passive: true }));
window.addEventListener('scroll', () => { if (!I.done && window.scrollY > 4) skip(); }, { passive: true });
setTimeout(() => { if (!I.done) { if (LD.tl) LD.tl.progress(1); else { LD.went = true; gsap.ticker.remove(tickLoad); HG.D = N; I.load = 1; setCounter(100); finish(); } } }, 8000);
