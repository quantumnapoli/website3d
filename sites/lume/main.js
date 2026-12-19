// LUME — regia della pagina. La scena 3D sta in world.js (Three.js) e si carica a parte, così il contatore
// dell'apertura parte subito e conta davvero: font, immagini, motore 3D, scena costruita.
// Qui: apertura, stato dello scroll, scene DOM (testi, telefono, colori, elenco degli strati), trascinamento con inerzia.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, depthLayers, autoReveal, splitText, progress, preload, customCursor,
  clamp, lerp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;

const COLORS = [
  { id: 'sabbia', name: 'Sabbia', hex: '#cdb893', ink: '#0a0a09', edge: '#e3d5bb', note: 'Chiaro e caldo, come la carta da pacchi.' },
  { id: 'bronzo', name: 'Bronzo', hex: '#9a6b43', ink: '#0a0a09', edge: '#bd9675', note: 'Il più vicino al metallo, senza luccicare.' },
  { id: 'petrolio', name: 'Petrolio', hex: '#24506b', ink: '#f3efe6', edge: '#5d7f93', note: 'Un blu che vira al verde quando cala la luce.' },
  { id: 'mattone', name: 'Mattone', hex: '#a8442f', ink: '#f3efe6', edge: '#c9705c', note: 'Rosso cotto: si trova subito in fondo alla borsa.' },
  { id: 'salvia', name: 'Salvia', hex: '#8b9a7a', ink: '#0a0a09', edge: '#b0bba3', note: 'Verde spento, tranquillo, mai uguale a ieri.' },
  { id: 'antracite', name: 'Antracite', hex: '#33363a', ink: '#f3efe6', edge: '#6a6d70', note: 'Quasi nero. Per chi vuole solo che funzioni.' },
];
const byId = Object.fromEntries(COLORS.map((c) => [c.id, c]));

function webgl() {
  if (new URLSearchParams(location.search).has('nowebgl')) return false;
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
}
const glOK = webgl();
if (!glOK) html.classList.add('no-webgl');

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
html.classList.add('is-intro');
html.style.setProperty('--lh', (innerHeight * 0.34).toFixed(1) + 'px');

const lenis = smoothScroll();
const pointer = createPointer();
const cursor = customCursor();

/* =========================================================================================
   STATO CONDIVISO CON LA SCENA 3D
   ========================================================================================= */
const S = {
  load: 0, hero: 0, sp: 0, chiaro: 0, manifesto: 0, colU: 0, strati: 0, fine: 0, manH: 1, drag: 0, ring: 0,
  top: { chiaro: 1e5, manifesto: 1e5, colori: 1e5, strati: 1e5, fine: 1e5 },
  phone: { x: 0, y: 0, w: 260 }, stage: { x: 0, y: 0, w: 400 },
  ptr: { x: innerWidth / 2, y: innerHeight / 2, sx: 0, sy: 0, on: false }, ptrAge: 9, moved: true,
};
let chosen = 'petrolio';
let world = null;

function setChosen(id) {
  chosen = id;
  const c = byId[id], st = html.style;
  st.setProperty('--scelta', c.hex); st.setProperty('--scelta-ink', c.ink); st.setProperty('--scelta-edge', c.edge);
  qsa('.sw').forEach((b) => b.setAttribute('aria-pressed', b.dataset.color === id ? 'true' : 'false'));
}

/* =========================================================================================
   SCENE GUIDATE DALLO SCROLL
   ========================================================================================= */
const wordIn = qs('.hero__word-in');
const heroChars = splitText(wordIn);
const heroLead = qs('.hero__lead');
heroLead.innerHTML = `<span class="mask-in">${heroLead.innerHTML}</span>`;
const heroLeadIn = qs('.mask-in', heroLead);
const heroHintBits = qsa('.hero__hint > *');
const navBits = qsa('.nav > :not(.nav__rule)');
const navRule = qs('.nav__rule');
// stati iniziali: tutto quello che nascerà dal loader sta nascosto nella sua maschera
gsap.set(heroChars, { yPercent: 112 });
gsap.set(heroLeadIn, { yPercent: 105 });
gsap.set(heroHintBits, { y: 26 });
gsap.set(navBits, { yPercent: 190 });
gsap.set(navRule, { scaleX: 0 });
qs('.loader').classList.add('is-live');   // da qui il fondo del loader è già il fondo della hero

progress('#hero', (p) => { S.hero = p; }, { start: 'top top', end: 'bottom top' });

// 2. scelta: bloccata (sticky). Didascalie, etichette dei primi piani, indicatore
const steps = qsa('.step');
const tags = qsa('.tag');
const gauge = qs('.scelta__gauge i');
const turnHint = qs('.scelta__turn');
const dragScelta = qs('.drag--scelta');
const WIN = [[-1, 0.3], [0.41, 0.545], [0.86, 2]];
const TAG = [[0.555, 0.625], [0.64, 0.71], [0.735, 0.825]];
const fade = (p, a, b, m = 0.025) => clamp(span(p, a - m, a + m) * (1 - span(p, b - m, b + m)));
const plate = qs('.scelta__plate');
const stScelta = progress('#scelta', (p) => {
  S.sp = p;
  plate.style.opacity = Math.max(fade(p, WIN[0][0], WIN[0][1], 0.03), fade(p, WIN[1][0], WIN[1][1], 0.03), fade(p, WIN[2][0], WIN[2][1], 0.03)).toFixed(3);
  steps.forEach((el, k) => {
    const [a, b] = WIN[k];
    const o = fade(p, a, b, 0.03);
    el.style.opacity = o.toFixed(3);
    el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    const shift = (1 - o) * (p < (a + b) / 2 ? 30 : -30);
    el.style.transform = isMobile ? `translate3d(0, ${shift.toFixed(1)}px, 0)` : `translate3d(0, calc(-50% + ${shift.toFixed(1)}px), 0)`;
  });
  tags.forEach((el, k) => {
    const o = fade(p, TAG[k][0], TAG[k][1], 0.012);
    el.style.opacity = o.toFixed(3);
    el.style.transform = `translate3d(${((1 - o) * -16).toFixed(1)}px, 0, 0)`;
  });
  turnHint.style.opacity = Math.max(fade(p, 0.43, 0.54, 0.012), fade(p, 0.89, 1.2, 0.012)).toFixed(3);
  dragScelta.style.pointerEvents = p > 0.42 && p < 1 ? 'auto' : 'none';
  gauge.style.transform = isMobile ? `scaleX(${p.toFixed(3)})` : `scaleY(${p.toFixed(3)})`;
}, { start: 'top top', end: 'bottom bottom' });

// 3. chiaro: bloccata. Telefono, solidi a velocità diverse, il tocco della carta
const chiaroFront = qs('.chiaro__stage--front');
const phoneWrap = qs('.phone-wrap');
const movers = qsa('.chiaro [data-speed]').map((el) => ({ el, v: parseFloat(el.dataset.speed) * (isMobile ? 0.5 : 1) }));
const tapFx = { b: 0 };
let paid = false;
const stChiaro = progress('#chiaro', (p) => { S.chiaro = p; }, { start: 'top top', end: 'bottom bottom' });
function chiaroFrame() {
  if (S.top.chiaro > innerHeight * 1.2 || S.top.manifesto < -innerHeight * 0.2) return;
  const p = S.chiaro, e = clamp(1 - S.top.chiaro / innerHeight), g = e * 0.35 + p * 0.65;
  for (const m of movers) {
    const kick = tapFx.b * (m.v > 0 ? -1 : 1) * Math.min(26, Math.abs(m.v) * 0.2);
    m.el.style.transform = `translate3d(0, ${((0.5 - g) * m.v + kick).toFixed(1)}px, 0) rotate(${((g - 0.5) * m.v * 0.07 + tapFx.b * 3).toFixed(2)}deg)`;
  }
  phoneWrap.style.transform = `translate(-50%, -50%) rotateY(${lerp(-26, 10, g).toFixed(2)}deg) rotateZ(${(lerp(4, -3, g) - tapFx.b * 2.4).toFixed(2)}deg) scale(${(1 + tapFx.b * 0.03).toFixed(3)})`;
  const on = p > 0.56;
  if (on !== paid) {
    paid = on;
    chiaroFront.classList.toggle('is-paid', on);
    if (on && !reducedMotion) gsap.fromTo(tapFx, { b: 1 }, { b: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)', overwrite: true });
  }
  const r = chiaroFront.getBoundingClientRect();
  S.phone.x = r.left + r.width * (isMobile ? 0.5 : 0.46) - innerWidth / 2;
  S.phone.y = r.top + r.height * 0.5 - innerHeight / 2;
  S.phone.w = phoneWrap.offsetWidth;
}

// 4. manifesto: due righe che scorrono in versi opposti e si piegano con la velocità dello scroll
const lineA = qs('.manifesto__line--a span');
const lineB = qs('.manifesto__line--b span');
const manifesto = qs('#manifesto');
const stManifesto = progress('#manifesto', (p) => { S.manifesto = p; }, { start: 'top bottom', end: 'bottom top' });
const stManTop = ScrollTrigger.create({ trigger: '#manifesto', start: 'top top', onRefresh: () => { S.manH = manifesto.offsetHeight; } });

// 5. colori: bloccata. Un giro di carta per colore; il nome sta dietro
const sws = qsa('.sw');
const nameEl = qs('.colori__name span');
const noteEl = qs('.colori__note');
const countEl = qs('.colori__count span');
sws.forEach((b) => {
  const c = byId[b.dataset.color];
  b.style.setProperty('--c', c.hex); b.style.setProperty('--ink', c.ink); b.style.setProperty('--edge', c.edge);
  b.insertAdjacentHTML('beforeend', '<i class="sw__pin" aria-hidden="true"></i><i class="sw__chip" aria-hidden="true"></i>');
});
const F = { active: -1, live: false };
const U0 = 0.08, UN = 5;
function showColor(k, animate = true) {
  const c = COLORS[k];
  nameEl.textContent = c.name;
  noteEl.innerHTML = `<b>${c.name}</b><span>${c.note}</span><i>${chosen === c.id ? 'La tua scelta' : (finePointer ? 'Clicca il colore per sceglierlo' : 'Tocca il colore per sceglierlo')}</i>`;
  countEl.textContent = String(k + 1).padStart(2, '0');
  sws.forEach((b, i) => b.classList.toggle('is-active', i === k));
  if (animate && !reducedMotion) gsap.fromTo(nameEl, { yPercent: 70 }, { yPercent: 0, duration: 0.6, ease: 'power4.out', overwrite: true });
}
function cardColor() { if (world) world.setColor(F.live ? COLORS[Math.max(0, F.active)].id : chosen); }
const stColori = progress('#colori', (p) => {
  S.colU = span(p, U0, 1) * UN;
  const k = Math.min(5, Math.round(S.colU));
  if (k !== F.active) { F.active = k; showColor(k, F.live); cardColor(); }
}, { start: 'top top', end: 'bottom bottom' });
setChosen(chosen);
sws.forEach((b, i) => {
  b.addEventListener('click', () => {
    setChosen(b.dataset.color);
    const y = stColori.start + (stColori.end - stColori.start) * (U0 + (i / UN) * (1 - U0)) + 2;
    if (lenis) lenis.scrollTo(y, { duration: 0.9 }); else window.scrollTo(0, y);
    showColor(i, false);
    cardColor();
  });
});

// 6. strati: bloccata. L'elenco si accende mentre la carta si apre
const stratiStage = qs('.strati__stage');
const items = [0, 1, 2, 3].map((k) => qs(`.strati__list li[data-layer="${k}"]`));
const stStrati = progress('#strati', (p) => {
  S.strati = p;
  const back = 1 - ease(span(p, 0.88, 1));
  items.forEach((li, k) => {
    const s = k === 0 ? 1 : ease(span(p, 0.1 + 0.16 * (k - 1), 0.36 + 0.16 * (k - 1))) * back;
    li.classList.toggle('is-on', (k === 0 ? p > 0.02 : s > 0.45) || p >= 0.88);
  });
}, { start: 'top top', end: 'bottom bottom' });
function stratiFrame() {
  if (S.top.strati > innerHeight * 1.2 || S.top.fine < -innerHeight * 0.2) return;
  const r = stratiStage.getBoundingClientRect();
  S.stage.x = r.left + r.width / 2 - innerWidth / 2;
  S.stage.y = r.top + r.height / 2 - innerHeight / 2;
  S.stage.w = r.width;
}

// 7. fine: l'anello si compone con lo scroll
const stFine = progress('#fine', (p) => { S.fine = p; }, { start: 'top bottom', end: 'bottom bottom' });
const stFineTop = ScrollTrigger.create({ trigger: '#fine', start: 'top top' });

// tema della nav sopra le sezioni chiare; su mobile la nav si ritira scendendo e torna risalendo
const nav = qs('.nav');
qsa('main > section').forEach((s) => {
  ScrollTrigger.create({ trigger: s, start: 'top 36px', end: 'bottom 36px', onToggle: (st) => { if (st.isActive) nav.dataset.theme = s.dataset.theme || 'dark'; } });
});
if (isMobile) {
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (st) => nav.classList.toggle('is-away', st.direction > 0 && st.scroll() > innerHeight * 0.7) });
}

// il foglio di fondo della scena chiara ricalca l'impaginazione di quello davanti (testo invisibile, stesso ingombro)
const ghost = qs('.chiaro .pin--back > div');
ghost.className = 'chiaro__copy'; ghost.style.visibility = 'hidden';
ghost.innerHTML = qs('.pin--front .chiaro__copy').innerHTML;
qsa('[data-reveal], [data-split], [data-magnet]', ghost).forEach((el) => { el.removeAttribute('data-reveal'); el.removeAttribute('data-split'); el.removeAttribute('data-magnet'); });

autoReveal(qs('main'));
depthLayers(document, pointer, { strength: 22 });

/* =========================================================================================
   PUNTATORE, TRASCINAMENTO CON INERZIA, CURSORE
   ========================================================================================= */
let lastMove = -9;
const nowS = () => performance.now() / 1000;
const setPtr = (x, y) => { S.ptr.x = x; S.ptr.y = y; S.ptr.on = true; lastMove = nowS(); S.moved = true; };
window.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') setPtr(e.clientX, e.clientY); }, { passive: true });
document.addEventListener('mouseleave', () => { S.ptr.on = false; });
const touchHit = (e) => { const t = e.touches[0]; if (t) setPtr(t.clientX, t.clientY); };
window.addEventListener('touchstart', touchHit, { passive: true });
window.addEventListener('touchmove', touchHit, { passive: true });
window.addEventListener('touchend', () => { S.ptr.on = false; }, { passive: true });
window.addEventListener('scroll', () => { S.moved = true; }, { passive: true });

// trascinamento: la carta (o l'anello) segue il dito, al rilascio continua per inerzia; la carta poi torna di faccia
const D = { a: 0, v: 0, ring: 0, rv: 0, on: null, x: 0, t: 0, rest: 0 };
qsa('[data-drag]').forEach((el) => {
  const kind = el.dataset.drag;
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    D.on = kind; D.x = e.clientX; D.t = nowS();
    if (kind === 'card') D.v = 0; else D.rv = 0;
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* puntatore già rilasciato */ }
    html.classList.add('is-dragging');
  });
  el.addEventListener('pointermove', (e) => {
    if (D.on !== kind) return;
    const t = nowS(), dt = Math.max(0.008, t - D.t), da = (e.clientX - D.x) * (isMobile ? 0.011 : 0.0075);
    D.x = e.clientX; D.t = t;
    if (kind === 'card') { D.a += da; D.v = lerp(D.v, da / dt, 0.5); } else { D.ring += da * 0.5; D.rv = lerp(D.rv, (da * 0.5) / dt, 0.5); }
    S.moved = true;
  });
  const end = () => { if (D.on === kind) { D.on = null; D.rest = nowS(); html.classList.remove('is-dragging'); } };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
});
let ringAuto = 0;
function dragFrame(dt) {
  if (D.on !== 'card') {
    if (Math.abs(D.v) > 0.03) { D.a += D.v * dt; D.v *= Math.exp(-2.1 * dt); D.rest = nowS(); S.moved = true; }
    else if (nowS() - D.rest > 0.5) {
      const target = Math.round(D.a / (Math.PI * 2)) * Math.PI * 2;
      if (Math.abs(target - D.a) > 0.002) { D.a += (target - D.a) * Math.min(1, dt * 3); S.moved = true; } else D.a = target;
    }
  }
  if (D.on !== 'ring' && Math.abs(D.rv) > 0.01) { D.ring += D.rv * dt; D.rv *= Math.exp(-1.1 * dt); }
  if (!reducedMotion) ringAuto += dt * 0.09;
  S.drag = D.a;
  S.ring = S.fine * 2.4 + ringAuto + D.ring;
}

// cursore con stati: sopra le zone trascinabili diventa un'etichetta, al clic si stringe
if (cursor) {
  document.addEventListener('pointerover', (e) => {
    const z = e.target.closest && !e.target.closest('a, button') && e.target.closest('[data-cursor]');
    cursor.classList.toggle('is-label', !!z);
    cursor.dataset.label = z ? z.dataset.cursor : '';
  });
  window.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
  window.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
}
// pulsanti magnetici (solo mouse)
if (finePointer && !reducedMotion) {
  qsa('[data-magnet]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.28); yTo((e.clientY - r.top - r.height / 2) * 0.28);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* =========================================================================================
   FOTOGRAMMA
   ========================================================================================= */
let lastY = 0, skew = 0, lastTick = performance.now();
const skewEls = [wordIn, qs('.colori__name')];
gsap.ticker.add(() => {
  const t = performance.now(), dt = Math.min(0.05, (t - lastTick) / 1000);
  lastTick = t;
  const y = window.scrollY, top = S.top;
  top.chiaro = stChiaro.start - y; top.manifesto = stManTop.start - y; top.colori = stColori.start - y;
  top.strati = stStrati.start - y; top.fine = stFineTop.start - y;
  // i titoli grandi si piegano con la velocità dello scroll
  const v = dt > 0 ? (y - lastY) / dt : 0;
  lastY = y;
  const target = reducedMotion ? 0 : clamp(v * 0.0035, -7, 7);
  skew += (target - skew) * 0.14;
  if (Math.abs(skew) > 0.01 || Math.abs(target) > 0.01) {
    const sk = `skewX(${(-skew).toFixed(2)}deg)`;
    for (const el of skewEls) el.style.transform = sk;
  }
  const k = isMobile ? 0.5 : 1, mp = S.manifesto;
  if (top.manifesto < innerHeight * 1.2 && top.colori > -innerHeight * 0.2) {
    lineA.style.transform = `translate3d(${(lerp(-6, 6, mp) * k).toFixed(2)}vw, 0, 0) skewX(${(-skew * 1.4).toFixed(2)}deg)`;
    lineB.style.transform = `translate3d(${(lerp(8, -6, mp) * k).toFixed(2)}vw, 0, 0) skewX(${(skew * 1.4).toFixed(2)}deg)`;
  }
  const live = top.colori < innerHeight * 0.5 && top.strati > innerHeight * 0.5;
  if (live !== F.live) { F.live = live; cardColor(); }
  chiaroFrame();
  stratiFrame();
  dragFrame(dt);
  S.ptr.sx = pointer.sx; S.ptr.sy = pointer.sy;
  S.ptrAge = nowS() - lastMove;
  if (Math.abs(pointer.sx - pointer.x) > 0.002 || Math.abs(pointer.sy - pointer.y) > 0.002) S.moved = true;
  if (world) { world.frame(S, dt); S.moved = false; }
  if (intro.running && y > 6) intro.skip();
});
window.addEventListener('resize', () => { if (world) { world.resize(); world.kick(1); } });

/* =========================================================================================
   APERTURA: una sequenza sola, niente schermata che sparisce.
   - la carta che si riempie è già la carta 3D della hero (stesso canvas, stessa istanza): cade e mette in piedi le file;
   - il contatore vola al posto del titolo e lì le sue cifre lasciano il posto alle lettere di «Lume»;
   - la linea di caricamento è la linea della nav: logo, voci e pulsante salgono da lì;
   - la frase del loader vola al posto dell'indicazione della hero e si srotola nella nuova frase.
   ========================================================================================= */
const loader = qs('.loader');
const numEl = qs('.loader__num');
const digitsEl = qs('.loader__digits');
const fillEl = qs('.loader__fill');
const hintEl = qs('.loader__hint');
const hintIn = qs('.loader__hint span');
const heroHint = qs('.hero__hint');
const intro = { running: false, done: false, tl: null, wtl: null, skip() {} };
gsap.set(numEl, { scale: (innerHeight * 0.34 * 0.26) / parseFloat(getComputedStyle(numEl).fontSize) });

const fontTask = (document.fonts ? Promise.all([
  document.fonts.load('400 66px "Instrument Serif"'), document.fonts.load('500 31px "Geist Mono"'), document.fonts.load('400 23px "Geist"'),
]).then(() => document.fonts.ready) : Promise.resolve()).catch(() => {});
// la scena conta solo quando è costruita e i suoi shader sono compilati: dopo, nessuno scatto al primo fotogramma
const worldTask = glOK
  ? import('./world.js').then((m) => {
    const w = m.createWorld({ canvas: qs('#gl'), isMobile, reduced: reducedMotion, COLORS, chosen });
    return w.ready.then(() => { world = w; if (location.search.includes('stats')) window.__lume = w; return w; });
  }).catch((e) => { console.warn('Scena 3D non disponibile:', e && e.message); html.classList.add('no-webgl'); world = null; return null; })
  : Promise.resolve(null);
// appena la carta 3D è pronta prende il posto della carta disegnata (stessa posa, stesso riempimento, stesso chip)
worldTask.then((w) => { if (w && !intro.done) { w.frame(S, 0); loader.classList.add('is-gl'); } });
Promise.all([fontTask, worldTask]).then(() => { if (world) world.redraw(); ScrollTrigger.refresh(); });
const tasks = [fontTask, worldTask, ...['media/colonna.webp', 'media/anello.webp', 'media/cubo.webp', 'media/monete.webp'].map(preload)];
let done = 0;
tasks.forEach((p) => Promise.resolve(p).finally(() => { done++; }));

const T0 = performance.now(), MIN = reducedMotion ? 500 : 1700, MAX = 6000;
let shown = 0;
function count() {
  const el = performance.now() - T0;
  shown = Math.max(shown, Math.min((done / tasks.length) * 100, (el / MIN) * 100, 100));
  if (el > MAX) shown = 100;
  S.load = shown / 100;
  digitsEl.textContent = String(Math.floor(shown));
  fillEl.style.transform = `scaleY(${(shown / 100).toFixed(3)})`;
  gsap.set(navRule, { scaleX: shown / 100 });
  if (shown >= 100) enter(); else requestAnimationFrame(count);
}
requestAnimationFrame(count);

function ready() {
  if (intro.done) return;
  intro.done = true; intro.running = false;
  html.classList.remove('is-intro');
  html.classList.add('is-ready');
  if (loader.parentNode) loader.remove();
  ScrollTrigger.refresh();
}
/** Spostamento tra i centri di due elementi (per far volare un pezzo del loader al suo posto nella pagina) */
function centerShift(a, b) {
  const r = a.getBoundingClientRect(), t = b.getBoundingClientRect();
  return { x: t.left + t.width / 2 - (r.left + r.width / 2), y: t.top + t.height / 2 - (r.top + r.height / 2) };
}
function enter() {
  intro.running = true;
  S.load = 1;
  const tl = intro.tl = gsap.timeline({ onComplete: ready });
  const full = world && !reducedMotion;
  const R = reducedMotion ? 0.35 : 1;
  if (full) intro.wtl = world.intro();           // la carta si tira indietro, cade, l'onda mette in piedi le file
  else {
    if (world) world.showAll();
    tl.to('.loader__card', { yPercent: reducedMotion ? 0 : -14, autoAlpha: 0, duration: 0.5 * R, ease: 'power2.in' }, 0);
    worldTask.then((w) => { if (w) w.showAll(); });   // se il motore arriva tardi, le file compaiono già in piedi
  }
  // il numero lascia la carta, sale al posto del titolo e diventa «Lume»
  const n = centerShift(numEl, wordIn);
  const k = parseFloat(getComputedStyle(wordIn).fontSize) / parseFloat(getComputedStyle(numEl).fontSize);
  // la frase del loader va dove sta l'indicazione della hero (allineata a sinistra) e lì cambia frase
  const a = hintIn.getBoundingClientRect(), b = heroHint.getBoundingClientRect();
  tl.to(numEl, { x: n.x, y: n.y, scale: k, duration: 0.95 * R, ease: 'power3.inOut' }, 0.05 * R)
    .to(digitsEl, { yPercent: -112, duration: 0.45 * R, ease: 'power3.in' }, 0.8 * R)
    .to(heroChars, { yPercent: 0, duration: 1.1 * R, ease: 'power4.out', stagger: 0.08 * R }, 0.98 * R)
    .to(hintEl, { x: b.left - a.left, y: b.top + b.height / 2 - (a.top + a.height / 2), color: '#f3efe6', duration: 0.9 * R, ease: 'power3.inOut' }, 0.25 * R)
    .to(hintIn, { yPercent: -120, duration: 0.4 * R, ease: 'power2.in' }, 1.1 * R)
    .to(heroHintBits, { y: 0, duration: 0.6 * R, ease: 'power3.out', stagger: 0.06 * R }, 1.38 * R)
    .to(navBits, { yPercent: 0, duration: 0.8 * R, ease: 'power3.out', stagger: 0.07 * R }, 1.6 * R)
    .to(heroLeadIn, { yPercent: 0, duration: 0.9 * R, ease: 'power3.out' }, 1.95 * R);
  intro.skip = () => {
    if (intro.done) return;
    if (intro.wtl) intro.wtl.progress(1);
    if (world) world.showAll();
    tl.progress(1);
    ready();
  };
  const skip = (e) => { if (e.type === 'keydown' && !['Escape', 'Enter', ' ', 'ArrowDown', 'PageDown', 'Tab'].includes(e.key)) return; intro.skip(); };
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((ev) => window.addEventListener(ev, skip, { once: ev !== 'keydown', passive: true }));
}
