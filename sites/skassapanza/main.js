// Skassapanza — THE INFINITE BUILDER
// Regia: lo scroll compone il burger. Una slot machine 3D apre la sequenza, gli strati fotografici cadono
// con gravità/rimbalzo/squash, i contatori girano come rulli, il finale è un builder giocabile.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, boot, mediaReady, loadTexture,
  webglAvailable, noWebGLFallback, customCursor, splitText, reducedMotion, isMobile, dotTexture,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eout = (x) => 1 - Math.pow(1 - x, 3);

const GL = webglAvailable();
// centrature gestite da GSAP (le timeline scrivono transform su questi elementi)
gsap.set(['.payline', '.cesca__frame'], { xPercent: -50, yPercent: -50 });
gsap.set('.combo', { xPercent: -50 });
if (!isMobile) gsap.set(['.step', '.tally', '.muro__card'], { yPercent: -50 });
if (!GL) noWebGLFallback();
if (reducedMotion) document.documentElement.classList.add('reduced');

/* =========================================================================
   SCROLL
   ========================================================================= */
const lenis = smoothScroll();
let scrollVel = 0;
if (lenis) lenis.on('scroll', (e) => { scrollVel = e.velocity || 0; });
else { let last = scrollY; addEventListener('scroll', () => { scrollVel = scrollY - last; last = scrollY; }, { passive: true }); }

// Store: pin orizzontale, creato per primo (cambia l'altezza della pagina)
const rail = $('.store__rail');
const railDist = () => Math.max(0, rail.scrollWidth - innerWidth);
gsap.to(rail, {
  x: () => -railDist(), ease: 'none',
  scrollTrigger: { trigger: '#store', start: 'top top', end: () => '+=' + railDist(), pin: true, scrub: 0.8, invalidateOnRefresh: true, refreshPriority: 1 },
});

const prog = { seamA: 0, seamB: 0, seamC: 0 };
// cucitura hero → fallo-come-vuoi: il tratto di scroll in cui lo stage dell'hero esce e quello nuovo entra.
// Le strisce gialle viaggiano su questo tratto (e non sul progresso delle due sezioni): niente più schermo giallo vuoto.
// Durante la cucitura lo stage di 02 resta fisso a schermo pieno (classe is-held): niente sezione che sale
// dal basso con il video fermo al primo frame; le strisce chiudono sull'hero e riaprono sul video che già scorre.
const dropStage = $('.drop__stage');
ScrollTrigger.create({
  trigger: '#drop', start: 'top bottom', end: 'top top',
  onUpdate: (st) => { prog.seamA = st.progress; }, onRefresh: (st) => { prog.seamA = st.progress; },
  onToggle: (st) => dropStage.classList.toggle('is-held', st.isActive),
});
// seamB: costruzione → "Tieni tutto?" (colata di cheddar) · seamC: finale → outro (apertura a iride)
[['#base', 'seamB'], ['#outro', 'seamC']].forEach(([trigger, key]) => ScrollTrigger.create({
  trigger, start: 'top bottom', end: 'top top',
  onUpdate: (st) => { prog[key] = st.progress; }, onRefresh: (st) => { prog[key] = st.progress; },
}));
['hero', 'drop', 'build', 'base', 'cesca', 'muro', 'outro'].forEach((id) => {
  prog[id] = 0;
  ScrollTrigger.create({
    trigger: '#' + id, start: 'top top', end: 'bottom bottom',
    onUpdate: (st) => { prog[id] = st.progress; }, onRefresh: (st) => { prog[id] = st.progress; },
  });
});

/* =========================================================================
   VIDEO SCRUB (keyframe ogni 12 frame → seek fluido)
   ========================================================================= */
// fluidità: un solo video decodificato alla volta. Il seek parte solo se il video è a schermo
// (IntersectionObserver), al massimo uno per frame e mai durante un seek; i video lontani restano in
// preload="metadata" e passano ad "auto" quando la sezione si avvicina.
const vidVis = new IntersectionObserver((es) => es.forEach((e) => { e.target.__vis = e.isIntersecting; }));
const vidNear = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting && e.target.preload !== 'auto') { e.target.preload = 'auto'; if (e.target.readyState < 2) e.target.load(); }
}), { rootMargin: '120% 0px' });
function scrubber(video) {
  const o = { ready: false, cur: 0, last: -1 };
  video.pause();
  vidVis.observe(video);
  vidNear.observe(video);
  const on = () => { o.ready = true; };
  if (video.readyState >= 1) on(); else video.addEventListener('loadedmetadata', on, { once: true });
  o.to = (f) => {
    if (!o.ready || reducedMotion || !video.__vis) return;
    const d = video.duration || 1;
    const t = clamp(f) * (d - 0.08);
    o.cur += (t - o.cur) * 0.3;
    if (Math.abs(video.currentTime - o.cur) > 0.03 && !video.seeking) video.currentTime = o.cur;
  };
  return o;
}
const vDrop = scrubber($('.drop__video'));
const vCheddar = scrubber($('.base__video'));
const vTower = scrubber($('.muro__video'));
const vHands = scrubber($('.outro__video'));
if (reducedMotion) {
  $('.drop__video').setAttribute('poster', 'media/drop-end.jpg');
  $('.muro__video').setAttribute('poster', 'media/tower-end.jpg');
}

/* =========================================================================
   01 · JACKPOT (DOM)
   ========================================================================= */
const heroChars = splitText($('.hero__title .brush'), 'chars');
gsap.set(heroChars, { yPercent: 120, rotate: 8 });
gsap.set(['.hero__logo', '.hero__sub', '.hero__lead', '.hero__top .kicker'], { autoAlpha: 0 });
gsap.set('.reel-labels li', { autoAlpha: 0, y: 12 });

const heroTL = gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
// i rulli girano con lo scroll e si fermano sulla combinazione iniziale; titolo, logo e didascalie restano a schermo
// e lasciano la scena insieme allo stage (nessun vuoto a metà sequenza)
heroTL
  .to('.scrollcue', { autoAlpha: 0, duration: 0.08 }, 0.3)
  .to('.payline', { autoAlpha: 0, duration: 0.12 }, 0.62)
  .to({}, { duration: 0.01 }, 0.99);

/* =========================================================================
   02 · FALLO COME VUOI
   ========================================================================= */
const dropTL = gsap.timeline({ scrollTrigger: { trigger: '#drop', start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } });
dropTL
  .fromTo('.drop__note', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.06 }, 0.1)
  .to('.drop__note', { autoAlpha: 0, duration: 0.05 }, 0.5);
$$('.fw').forEach((w, i) => {
  dropTL.fromTo(w, { y: () => -innerHeight * 1.15, rotate: i % 2 ? 7 : -6, autoAlpha: 1 },
    { y: 0, rotate: 0, ease: 'bounce.out', duration: 0.13 }, 0.16 + i * 0.14);
});
dropTL
  .fromTo('.drop__hands', { autoAlpha: 0, y: 40, rotate: -4 }, { autoAlpha: 1, y: 0, rotate: -2, ease: 'back.out(2)', duration: 0.07 }, 0.72)
  .to('.drop__words', { scale: 0.92, transformOrigin: '0% 100%', duration: 0.1 }, 0.72)
  .to('.drop__video', { scale: 1.25, ease: 'power2.in', duration: 0.12 }, 0.86)
  .fromTo('.drop__chapter > *', { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, stagger: 0.015, duration: 0.07, ease: 'back.out(1.8)' }, 0.9)
  .to({}, { duration: 0.01 }, 0.99);
gsap.set('.fw', { autoAlpha: 0 });

/* =========================================================================
   03 · STRATO PER STRATO — dati dal menu ufficiale
   ========================================================================= */
const STEPS = [
  { at: 0, title: 'Scegli il pane', n: 18, label: 'Tipi di pane', bg: '#003388', halo: 'rgba(0,198,255,.34)',
    items: ['Tartaruga', 'Senza semi', 'Pane Bretzel', 'Pan focaccia', 'Semi di sesamo', 'Pane di Altamura', 'Pane romano', 'Pane nero', 'Pane ai cereali', 'Pane di patate', 'Pan brioche'],
    note: 'Dal pane nero al carbone vegetale al pan brioche, anche <b>gluten free</b>.' },
  { at: 0.22, title: 'Scegli la carne', n: 40, label: 'Tipi di carne', bg: '#090078', halo: 'rgba(252,191,0,.30)',
    items: ['Premium', 'Il 150', 'Scottona', 'Fassone', 'Chianina', 'Angus Irlandese', 'Black Angus USA', 'La Marchigiana', 'Ciccio Burger', 'Maxiburger', 'Cinghiale', 'Cervo', 'Canguro', 'Bisonte', 'Wagyu', 'Bufalo'],
    note: 'Scegli la cottura e la taglia del tuo hamburger! <b>Singolo – Doppio – Triplo</b>' },
  { at: 0.37, title: 'Scegli la base', n: 3, label: 'Tieni tutto?', bg: '#003388', halo: 'rgba(110,202,9,.26)',
    items: ['Cheddar fuso', 'Insalata', 'Pomodoro'],
    note: 'Tutti i nostri hamburger escono con <b>insalata, pomodoro, cheddar fuso</b>.' },
  { at: 0.58, title: 'Gli ingredienti extra', n: 50, label: 'Ingredienti extra', bg: '#001a52', halo: 'rgba(208,2,27,.26)',
    items: ['Bacon grigliato', 'Bacon caramellato', 'Speck', 'Scamorza affumicata', 'Brie', 'Cipolla caramellata', 'Uovo al padellino', 'Onion rings', 'Nduja', 'Jalapeño a pezzetti', 'Crema di pistacchi', 'Olio tartufato'],
    note: 'Salumi, formaggi, verdure, fritti, sott’olio, spicy, topping: <b>oltre 50</b>.' },
  { at: 0.78, title: 'Scegli le salse', n: 19, label: 'Tipi di salse', bg: '#090078', halo: 'rgba(252,191,0,.38)',
    items: ['Ketchup', 'Maionese', 'Senape', 'Bernese', 'Smoked Baconnaise', 'Hamburger', 'BBQ', 'Bourbon', 'Guacamole', 'Ranch', 'Honey & Mustard', 'Mayo tartufata', 'Mayo spicy', 'Mexicana', 'Chili'],
    note: 'Dalla Bernese alla Smoked Baconnaise: <b>ben 19 salse</b>. Poi si chiude.' },
];
// strati della sequenza (dal basso) con il momento in cui cadono e la voce di menu che "vincono"
const BUILD = [
  { key: 'bun-bottom', at: 0, hit: 'Semi di sesamo' },
  { key: 'patty', at: 0.26, hit: 'Scottona' },
  { key: 'cheddar', at: 0.41, hit: 'Cheddar fuso' },
  { key: 'lettuce', at: 0.46, hit: 'Insalata' },
  { key: 'tomato', at: 0.51, hit: 'Pomodoro' },
  { key: 'bacon', at: 0.63, hit: 'Bacon grigliato' },
  { key: 'jalapeno', at: 0.69, hit: 'Jalapeño a pezzetti' },
  { key: 'sauce-bbq', at: 0.8, hit: 'BBQ' },
  { key: 'bun-top', at: 0.9 },
];
const DEFAULT_KEYS = BUILD.map((b) => b.key);

// Ingressi: ogni scena anima il suo contenuto mentre lo stage sale dal basso (top 85% → top 15%), così arriva già piena
// e non si vede mai lo sfondo vuoto che "si riempie" dopo.
function entry(trigger, fill) {
  const tl = gsap.timeline({ scrollTrigger: { trigger, start: 'top 85%', end: 'top 15%', scrub: 0.4 } });
  fill(tl);
  return tl;
}

const stepEl = $('.step');
const stepI = $('.step__i');
const stepTitle = $('.step__title');
const stepNote = $('.step__note');
const slotList = $('.slot__list');
const tallyDigits = $('.tally__digits');
const tallyLabel = $('.tally__label');
const backdrop = $('.backdrop');
const halo = $('.backdrop__halo');
let slotItems = [];
let curStep = -1;

function slotFill(items) {
  slotItems = items;
  slotList.innerHTML = [...items, ...items, ...items, ...items].map((t) => `<li>${t}</li>`).join('');
  gsap.set(slotList, { y: 0 });
}
function slotTo(label, dur = 1.25) {
  const lis = $$('li', slotList);
  if (!lis.length) return;
  const h = lis[0].offsetHeight;
  const H = slotList.parentElement.offsetHeight;
  const L = slotItems.length;
  const idx = slotItems.indexOf(label);
  if (idx < 0 || !h) return;
  const target = 2 * L + idx;
  const yT = -(target * h) + H / 2 - h / 2;
  const yS = -((target + L) * h) + H / 2 - h / 2;
  lis.forEach((li) => li.classList.remove('is-hit'));
  gsap.killTweensOf(slotList);
  if (reducedMotion) { gsap.set(slotList, { y: yT }); lis[target].classList.add('is-hit'); return; }
  gsap.fromTo(slotList, { y: yS }, { y: yT, duration: dur, ease: 'back.out(1.25)', onComplete: () => lis[target].classList.add('is-hit') });
}
function setStep(i) {
  if (i === curStep) return;
  curStep = i;
  const s = STEPS[i];
  stepI.textContent = String(i + 1).padStart(2, '0');
  slotFill(s.items);
  gsap.timeline()
    .to([stepTitle, stepNote], { yPercent: -30, autoAlpha: 0, duration: 0.18, ease: 'power2.in' })
    .add(() => { stepTitle.textContent = s.title; stepNote.innerHTML = s.note; })
    .to([stepTitle, stepNote], { yPercent: 0, autoAlpha: 1, duration: 0.45, ease: 'back.out(2)', stagger: 0.05 });
  const o = { v: 0 };
  tallyLabel.textContent = s.label;
  gsap.to(o, { v: s.n, duration: 1.1, ease: 'power3.out', onUpdate: () => { tallyDigits.textContent = Math.round(o.v); } });
  gsap.fromTo('.tally__num', { yPercent: 30, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.6, ease: 'back.out(2)' });
  setBackdrop(s.bg, s.halo);
}

// contatore combinazioni a rulli
const comboEl = $('.combo');
const comboReels = $('.combo__reels');
const comboCols = [];
for (let k = 6; k >= 0; k--) {
  const d = document.createElement('span');
  d.className = 'd';
  const sp = document.createElement('span');
  sp.innerHTML = '01234567890'.split('').map((c) => `<b>${c}</b>`).join('');
  d.appendChild(sp);
  comboReels.appendChild(d);
  comboCols.push({ k, sp });
  if (k === 6 || k === 3) { const sep = document.createElement('span'); sep.className = 'sep'; sep.textContent = '.'; comboReels.appendChild(sep); }
}
$$('.combo__reels .d b').forEach((b) => { b.style.cssText = 'display:block;height:1.1em;font-weight:900'; });
let comboClock = 0;
function updateCombo(p, dt) {
  const word = p > 0.88;
  comboEl.classList.toggle('is-word', word);
  if (word) return;
  comboClock += dt;
  const V = Math.pow(10, 1 + p * 6.4) + comboClock * 3.7;
  comboCols.forEach(({ k, sp }) => {
    const pos = (V / Math.pow(10, k)) % 10;
    sp.style.transform = `translateY(${-pos * 1.1}em)`;
  });
}

// nav: strati in pila
const navN = $('.nav__n');
const navBars = $$('.nav__bars i');
let navCount = -1;
const navTot = $('.nav__tot');
// indice degli strati: il contatore "Strato" apre l'elenco delle sezioni (dal pane in su) e porta a quella scelta
const strataBtn = $('.nav__meter');
const strata = $('#strata');
const strataLinks = $$('.strata__list a');
function strataOpen(open, focusBtn = false) {
  if (open === !strata.hidden) return;
  strataBtn.setAttribute('aria-expanded', String(open));
  if (open) {
    // sezione corrente: l'ultima la cui cima ha superato metà schermo
    let cur = strataLinks[0];
    strataLinks.forEach((a) => { const el = $(a.getAttribute('href')); if (el && el.getBoundingClientRect().top <= innerHeight * 0.5) cur = a; });
    strataLinks.forEach((a) => a.setAttribute('aria-current', String(a === cur)));
    strata.hidden = false;
    if (!reducedMotion) {
      gsap.fromTo(strata, { opacity: 0, scale: 0.94, y: -8 }, { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: 'back.out(2)' });
      // gli strati cadono in pila, dal pane in su
      gsap.fromTo(strataLinks, { opacity: 0, y: -18 }, { opacity: 1, y: 0, duration: 0.4, ease: 'back.out(2.4)', stagger: -0.035, overwrite: true });
    }
    lenis?.stop();
    cur.focus({ preventScroll: true });
  } else {
    strata.hidden = true;
    lenis?.start();
    if (focusBtn) strataBtn.focus();
  }
}
strataBtn.addEventListener('click', () => strataOpen(strata.hidden));
strataLinks.forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopImmediatePropagation();
  const el = $(a.getAttribute('href'));
  strataOpen(false);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.6 });
  else scrollTo({ top: el.getBoundingClientRect().top + scrollY, behavior: reducedMotion ? 'auto' : 'smooth' });
}));
$('.strata__menu').addEventListener('click', () => strataOpen(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !strata.hidden) strataOpen(false, true); });
addEventListener('pointerdown', (e) => { if (!strata.hidden && !e.target.closest('.nav__strata')) strataOpen(false); });

function setNav(n, tot = 8) {
  if (n === navCount && navTot.textContent === String(tot).padStart(2, '0')) return;
  navTot.textContent = String(tot).padStart(2, '0');
  navCount = n;
  navN.textContent = String(n).padStart(2, '0');
  navBars.forEach((b, i) => b.classList.toggle('is-on', i < n));
  gsap.fromTo(navN, { yPercent: -60 }, { yPercent: 0, duration: 0.4, ease: 'back.out(3)' });
}

function setBackdrop(bg, h) {
  gsap.to(backdrop, { backgroundColor: bg, duration: 0.9, ease: 'power2.out', overwrite: 'auto' });
  gsap.to(halo, { background: `radial-gradient(circle, ${h} 0%, ${h.replace(/[\d.]+\)$/, '0.08)')} 38%, transparent 66%)`, duration: 0.9, overwrite: 'auto' });
}
['#hero', '#finale'].forEach((id) => ScrollTrigger.create({
  trigger: id, start: 'top 50%', end: 'bottom 50%',
  onToggle: (st) => { if (st.isActive) setBackdrop('#003388', 'rgba(0,198,255,.34)'); },
}));
ScrollTrigger.create({ trigger: '#build', start: 'top bottom', end: 'bottom top', onEnter: () => { curStep = -1; }, onEnterBack: () => { curStep = -1; } });

const buildTL = gsap.timeline({ scrollTrigger: { trigger: '#build', start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
entry('#build', (tl) => tl
  .from('.step', { autoAlpha: 0, x: -50, duration: 0.5 }, 0)
  .from('.tally', { autoAlpha: 0, x: 50, duration: 0.5 }, 0.1)
  .from('.combo', { autoAlpha: 0, y: 30, duration: 0.4 }, 0.25));
buildTL
  .to('.step', { autoAlpha: 0, x: -40, duration: 0.04 }, 0.9)
  .to('.tally', { autoAlpha: 0, x: 40, duration: 0.04 }, 0.9)
  .to('.combo', { scale: 1.25, duration: 0.05, ease: 'back.out(2)' }, 0.88)
  .to('.combo', { autoAlpha: 0, duration: 0.03 }, 0.95)
  .to({}, { duration: 0.01 }, 0.99);

/* =========================================================================
   04 · TIENI TUTTO? · colata di cheddar
   ========================================================================= */
const dripPath = $('.drip__path');
const dripSvg = $('.drip');
const DRIPS = Array.from({ length: 11 }, (_, i) => ({ x: 1000 - (i + 0.5) * (1000 / 11) + (Math.sin(i * 7.3) * 18), w: 42 + ((i * 37) % 30), l: 90 + ((i * 71) % 190) }));
function setDrip(L) {
  if (L <= 0) { dripPath.setAttribute('d', 'M0 0H1000V0H0Z'); return; }
  const y0 = L * 1180 - 120;
  let d = `M0 0H1000V${y0.toFixed(1)}`;
  DRIPS.forEach((q) => {
    const ln = q.l * Math.min(1, L * 1.6);
    const r = q.x + q.w / 2, l = q.x - q.w / 2;
    d += `L${r.toFixed(1)} ${y0.toFixed(1)}C${r.toFixed(1)} ${(y0 + ln * 0.5).toFixed(1)} ${(q.x + q.w * 0.55).toFixed(1)} ${(y0 + ln).toFixed(1)} ${q.x.toFixed(1)} ${(y0 + ln).toFixed(1)}`;
    d += `C${(q.x - q.w * 0.55).toFixed(1)} ${(y0 + ln).toFixed(1)} ${l.toFixed(1)} ${(y0 + ln * 0.5).toFixed(1)} ${l.toFixed(1)} ${y0.toFixed(1)}`;
  });
  d += `L0 ${y0.toFixed(1)}Z`;
  dripPath.setAttribute('d', d);
}

const baseTL = gsap.timeline({ scrollTrigger: { trigger: '#base', start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
const baseChars = splitText($('.base__title'), 'chars');
entry('#base', (tl) => tl
  .from('.base__copy .kicker', { autoAlpha: 0, y: 20, duration: 0.3 }, 0)
  .from(baseChars, { yPercent: 120, rotate: 10, stagger: 0.02, duration: 0.5, ease: 'back.out(2)' }, 0.1)
  .from('.base__text', { autoAlpha: 0, y: 30, duration: 0.4 }, 0.5));
baseTL
  .from('.trio__i', { autoAlpha: 0, y: (i) => -300 - i * 120, rotate: (i) => (i - 1) * 30, stagger: 0.04, duration: 0.12, ease: 'bounce.out' }, 0.2)
  .from('.fries', { autoAlpha: 0, x: -60, duration: 0.08, ease: 'power3.out' }, 0.5)
  .to('.base__media', { scale: 1.08, duration: 0.6 }, 0.3)
  .to({}, { duration: 0.01 }, 0.99);
const baseFlood = $('.base__flood');

/* =========================================================================
   05 · CESCA DELLA SKASSAPANZA
   ========================================================================= */
const tales = $$('.tale');
const cescaTL = gsap.timeline({ scrollTrigger: { trigger: '#cesca', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
entry('#cesca', (tl) => tl
  .fromTo('.cesca__frame', { scale: 0.55, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, ease: 'back.out(1.4)', duration: 0.7 }, 0)
  .from('.cesca__copy .kicker', { autoAlpha: 0, y: 20, duration: 0.3 }, 0.25)
  .fromTo(tales[0], { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power3.out' }, 0.4));
const TALE_AT = [[0.08, 0.27], [0.3, 0.49], [0.52, 0.69], [0.72, 0.86]];
tales.forEach((t, i) => {
  const [a, b] = TALE_AT[i];
  if (i > 0) cescaTL.fromTo(t, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: 'power3.out' }, a);
  if (i < tales.length - 1) cescaTL.to(t, { autoAlpha: 0, y: -50, duration: 0.04, ease: 'power2.in' }, b);
});
cescaTL
  .fromTo('.cesca__frame', { rotate: -6 }, { rotate: 2, duration: 0.82, ease: 'none' }, 0)
  .to('.cesca__copy', { autoAlpha: 0, duration: 0.04 }, 0.88)
  .to('.cesca__marquee', { autoAlpha: 0, duration: 0.04 }, 0.88)
  .to('.cesca__frame', { scale: isMobile ? 9 : 7, rotate: 0, ease: 'power3.in', duration: 0.12 }, 0.87)
  .to({}, { duration: 0.01 }, 0.99);
const cescaBlack = $('.cesca__black');
const cescaTrack = $('.cesca__track');

/* =========================================================================
   06 · IL MURO DELLA FAME
   ========================================================================= */
const muroTL = gsap.timeline({ scrollTrigger: { trigger: '#muro', start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
entry('#muro', (tl) => tl
  .from('.muro__head .kicker', { autoAlpha: 0, y: 20, duration: 0.3 }, 0)
  .from('.muro__title', { autoAlpha: 0, x: -60, skewX: -10, duration: 0.5, ease: 'power3.out' }, 0.1)
  .from('.clock', { autoAlpha: 0, scale: 0.6, transformOrigin: '0% 100%', duration: 0.4, ease: 'back.out(2)' }, 0.35));
const RULE_AT = [[0.14, 0.34], [0.37, 0.56], [0.59, 0.77]];
$$('.rule').forEach((r, i) => {
  const [a, b] = RULE_AT[i];
  muroTL.fromTo(r, { autoAlpha: 0, x: 60, rotate: 3 }, { autoAlpha: 1, x: 0, rotate: 0, duration: 0.05, ease: 'back.out(1.6)' }, a)
    .to(r, { autoAlpha: 0, x: -40, duration: 0.04 }, b);
});
muroTL
  .fromTo('.muro__card', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.06, ease: 'back.out(1.6)' }, 0.79)
  .to({}, { duration: 0.01 }, 0.99);
const clockT = $('.clock__t');
const muroWipe = $('.muro__wipe');
const muroVideo = $('.muro__video');

/* =========================================================================
   07 · STORE — marquee + tilt
   ========================================================================= */
const storeTrack = $('.store__track');
let storeX = 0;
let storeHalf = 0;
const measureStore = () => { storeHalf = storeTrack.scrollWidth / 2; };
addEventListener('resize', measureStore);
if (document.fonts) document.fonts.ready.then(measureStore);
measureStore();
$$('[data-tilt]').forEach((card) => {
  if (isMobile) return;
  const rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3' });
  const ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3' });
  card.style.transformPerspective = '900px';
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    ry(((e.clientX - r.left) / r.width - 0.5) * 12);
    rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
  });
  card.addEventListener('pointerleave', () => { rx(0); ry(0); });
});
gsap.from('.store__intro > *', { autoAlpha: 0, y: 40, stagger: 0.08, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '#store', start: 'top 60%' } });

/* =========================================================================
   08 · OUTRO
   ========================================================================= */
const outroStage = $('.outro__stage');
const outroTL = gsap.timeline({ scrollTrigger: { trigger: '#outro', start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
entry('#outro', (tl) => tl
  .from('.outro__logo', { autoAlpha: 0, scale: 0.4, rotate: -20, duration: 0.4, ease: 'back.out(2)' }, 0.3)
  .from('.outro__title span:first-child', { autoAlpha: 0, yPercent: 60, duration: 0.4, ease: 'power3.out' }, 0.4)
  .from('.outro__title .brush', { autoAlpha: 0, yPercent: 60, rotate: -4, duration: 0.4, ease: 'back.out(2)' }, 0.5)
  .from('.outro__ctas', { autoAlpha: 0, y: 30, duration: 0.4 }, 0.62));
outroTL
  .to({}, { duration: 0.01 }, 0.99);

// puntatore → parallax ingredienti
const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', (e) => { pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = -(e.clientY / innerHeight * 2 - 1); }, { passive: true });
const trio = $$('.trio__i').map((el) => ({ el, d: +el.dataset.depth || 1 }));

/* =========================================================================
   3D
   ========================================================================= */
let stage = null;
let reels = null;
let stack = null;
let crumbs = null;

const LAYERS = {
  'bun-bottom': { wf: 0.972, st: 0.6, col: [0xe8b26a, 0xf6e3b0] },
  patty: { wf: 0.94, st: 0.56, col: [0x5a2e1a, 0x8a4a2a] },
  'patty-2': { wf: 0.59, st: 0.55, sy: 0.55, col: [0x5a2e1a, 0x8a4a2a] },
  cheddar: { wf: 0.985, st: 0.3, col: [0xfcbf00, 0xffd84a] },
  lettuce: { wf: 0.96, st: 0.42, col: [0x6eca09, 0xa8e05a] },
  tomato: { wf: 0.98, st: 0.45, col: [0xd0021b, 0xff5a4a] },
  bacon: { wf: 0.97, st: 0.4, col: [0xa8322a, 0xe9a27a] },
  jalapeno: { wf: 0.96, st: 0.46, col: [0x3f8a1c, 0x9bd65c] },
  'bun-top': { wf: 0.987, st: 1, col: [0xf3e2b3, 0xffffff] },
  'sauce-bbq': { wf: 0.66, st: 0.46, col: [0x5a2a12, 0xa2551f] },
  'sauce-ketchup': { wf: 0.66, st: 0.46, col: [0xa80f16, 0xe0262e] },
  'sauce-mayo': { wf: 0.66, st: 0.46, col: [0xe8dcb8, 0xfff7de] },
  'sauce-mustard': { wf: 0.66, st: 0.46, col: [0xc99a00, 0xf6cc1c] },
  'sauce-bernese': { wf: 0.66, st: 0.46, col: [0xd9b95a, 0xf3dc8a] },
  'nero-bottom': { wf: 0.58, st: 0.6, sy: 0.5, col: [0x222222, 0xf3e2b3] },
  'nero-top': { wf: 0.58, st: 1, sy: 0.55, col: [0x222222, 0xf3e2b3] },
  'brioche-bottom': { wf: 0.58, st: 0.6, sy: 0.5, col: [0xe8a040, 0xffe0a0] },
  'brioche-top': { wf: 0.58, st: 1, sy: 0.55, col: [0xe8a040, 0xffe0a0] },
  chicken: { wf: 0.593, st: 0.5, sy: 0.5, col: [0xe8a040, 0xffd07a] },
  egg: { wf: 0.5, st: 0.36, sy: 0.42, col: [0xffffff, 0xfcbf00] },
  'onion-rings': { wf: 0.53, st: 0.45, sy: 0.45, col: [0xe8a040, 0xffd07a] },
  guacamole: { wf: 0.53, st: 0.42, sy: 0.45, col: [0x6eca09, 0xb5e07a] },
  'pulled-pork': { wf: 0.555, st: 0.45, sy: 0.48, col: [0x7a3a1a, 0xc06a3a] },
};
const texCache = {};
// salse: strato disegnato su canvas (fascia lucida con gocce che scendono sullo strato sotto)
const SAUCES = {
  'sauce-bbq': { c1: '#4a210e', c2: '#9a4a1a', hi: 'rgba(255,200,150,.5)' },
  'sauce-ketchup': { c1: '#9d0c14', c2: '#e3262e', hi: 'rgba(255,190,180,.55)' },
  'sauce-mayo': { c1: '#dccfa6', c2: '#fff8e2', hi: 'rgba(255,255,255,.85)' },
  'sauce-mustard': { c1: '#bd8f00', c2: '#f7cf1f', hi: 'rgba(255,245,170,.7)' },
  'sauce-bernese': { c1: '#cdac4a', c2: '#f4de8e', hi: 'rgba(255,250,215,.75)' },
};
function makeSauceTex(key) {
  const d = SAUCES[key];
  const W = 1024, H = 300;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  let sd = 0; for (const ch of key) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  const ph1 = rnd() * 6, ph2 = rnd() * 6;
  const xl = 46, xr = W - 46;
  const u = (x) => (x - xl) / (xr - xl);
  // fascia che "appoggia" sulla carne: bordo alto ad arco, bordo basso che si gonfia al centro
  const topAt = (x) => 92 + 24 * (1 - Math.sin(Math.PI * u(x))) + 6 * Math.sin(x * 0.05 + ph1) + 4 * Math.sin(x * 0.13 + ph2);
  const botAt = (x) => 190 + 20 * Math.sin(Math.PI * u(x)) + 4 * Math.sin(x * 0.04 + ph2);
  const grad = g.createLinearGradient(0, 84, 0, 280);
  grad.addColorStop(0, d.c2); grad.addColorStop(0.5, d.c1); grad.addColorStop(1, d.c1);
  g.shadowColor = 'rgba(0,0,20,.5)'; g.shadowBlur = 16; g.shadowOffsetY = 8;
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(xl, (topAt(xl) + botAt(xl)) / 2);
  for (let x = xl; x <= xr; x += 8) g.lineTo(x, topAt(x));
  g.quadraticCurveTo(xr + 26, (topAt(xr) + botAt(xr)) / 2, xr, botAt(xr));
  for (let x = xr; x >= xl; x -= 8) g.lineTo(x, botAt(x));
  g.quadraticCurveTo(xl - 26, (topAt(xl) + botAt(xl)) / 2, xl, (topAt(xl) + botAt(xl)) / 2);
  g.closePath();
  g.fill();
  // gocce che scendono sullo strato sotto
  const N = 8, drips = [];
  for (let i = 0; i < N; i++) {
    const x = xl + 70 + i * ((xr - xl - 140) / (N - 1)) + (rnd() - 0.5) * 44;
    const r = 13 + rnd() * 8, y1 = botAt(x) + 26 + rnd() * 46;
    drips.push({ x, r, y1 });
    g.beginPath();
    g.moveTo(x - r, botAt(x) - 12); g.lineTo(x - r * 0.72, y1); g.arc(x, y1, r * 0.72 + 3, Math.PI, 0, true); g.lineTo(x + r, botAt(x) - 12);
    g.closePath(); g.fill();
  }
  g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
  // luci e ombre, solo sopra la salsa
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = d.hi;
  g.beginPath(); g.ellipse(W * 0.34, topAt(W * 0.34) + 20, W * 0.24, 8, -0.02, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(W * 0.72, topAt(W * 0.72) + 28, W * 0.1, 5, 0.03, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 0.5;
  g.beginPath(); g.ellipse(W * 0.5, topAt(W * 0.5) + 44, W * 0.34, 14, 0, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 1;
  drips.forEach((q) => { g.beginPath(); g.ellipse(q.x - q.r * 0.36, q.y1 - 3, q.r * 0.2, q.r * 0.36, 0, 0, Math.PI * 2); g.fill(); });
  const sh = g.createLinearGradient(0, 190, 0, 250);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.3)');
  g.fillStyle = sh; g.fillRect(0, 190, W, 70);
  g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function layerTex(key) {
  if (!texCache[key]) texCache[key] = SAUCES[key] ? Promise.resolve(makeSauceTex(key)) : loadTexture(`media/layers/${key}.webp`);
  return texCache[key];
}

function viewH(dist) { return 2 * dist * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2)); }

/* ---------- briciole / scintille ---------- */
function makeCrumbs() {
  const N = isMobile ? 90 : 240;
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3).fill(-999);
  const col = new Float32Array(N * 3);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size: isMobile ? 0.09 : 0.075, map: dotTexture(), transparent: true, depthWrite: false, depthTest: false, vertexColors: true, toneMapped: false, sizeAttenuation: true });
  const pts = new THREE.Points(g, m);
  pts.renderOrder = 100;
  pts.frustumCulled = false;
  const vel = new Float32Array(N * 3);
  const life = new Float32Array(N);
  let head = 0, dirtyCol = false;
  const c = new THREE.Color();
  return {
    pts,
    burst(p, n, colors, speed = 3, up = 2) {
      for (let k = 0; k < n; k++) {
        const i = head; head = (head + 1) % N;
        pos[i * 3] = p.x + (Math.random() - 0.5) * 0.8; pos[i * 3 + 1] = p.y + Math.random() * 0.1; pos[i * 3 + 2] = p.z + (Math.random() - 0.5) * 0.4;
        const a = Math.random() * Math.PI * 2;
        vel[i * 3] = Math.cos(a) * speed * (0.4 + Math.random()); vel[i * 3 + 1] = up * (0.5 + Math.random()); vel[i * 3 + 2] = Math.sin(a) * speed * 0.6;
        c.set(colors[k % colors.length]);
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        life[i] = 0.8 + Math.random() * 0.7;
      }
      dirtyCol = true;
    },
    update(dt) {
      let any = false;
      for (let i = 0; i < N; i++) {
        if (life[i] <= 0) continue;
        any = true;
        life[i] -= dt;
        vel[i * 3 + 1] -= 9.8 * dt;
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        if (life[i] <= 0) pos[i * 3 + 1] = -999;
      }
      if (any) g.attributes.position.needsUpdate = true;
      if (dirtyCol) { g.attributes.color.needsUpdate = true; dirtyCol = false; }
    },
  };
}

/* ---------- slot machine (hero) ---------- */
const REELS = [
  { n: '40', icons: ['cinghiale', 'canguro', 'cervo'] },
  { n: '18', icons: ['pane-cereali', 'pane-gluten-free', 'pane-olive'] },
  { n: '50', icons: ['peperoncini', 'cipolla', 'broccoli'] },
  { n: '19', icons: ['avocado', 'messicano', 'bbq'] },
];
const PANELS = 10;
function loadImg(src) { return new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); }
function panelTex(kind, payload) {
  const c = document.createElement('canvas');
  c.width = 360; c.height = 410;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, c.height);
  if (kind === 'num') { gr.addColorStop(0, '#ffe9ad'); gr.addColorStop(0.5, '#fffaf0'); gr.addColorStop(1, '#ffe9ad'); } else { gr.addColorStop(0, '#f2ae00'); gr.addColorStop(0.5, '#fcbf00'); gr.addColorStop(1, '#f2ae00'); }
  g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, c.width, 6); g.fillRect(0, c.height - 6, c.width, 6);
  if (kind === 'num') {
    g.fillStyle = '#003388';
    g.font = 'italic 900 236px Montserrat, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(payload, c.width / 2 - 6, c.height / 2 + 12);
  } else if (payload) {
    const o = document.createElement('canvas');
    o.width = payload.width; o.height = payload.height;
    const og = o.getContext('2d');
    og.drawImage(payload, 0, 0);
    og.globalCompositeOperation = 'source-in';
    og.fillStyle = '#003388'; og.fillRect(0, 0, o.width, o.height);
    const s = 250;
    g.drawImage(o, (c.width - s) / 2, (c.height - s) / 2, s, s);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
async function makeReels() {
  const G = new THREE.Group();
  const geo = new THREE.PlaneGeometry(1, 1);
  // finestra della slot: piani di taglio in coordinate mondo (sopra/sotto la payline)
  const clip = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 1), new THREE.Plane(new THREE.Vector3(0, 1, 0), 1)];
  stage.renderer.localClippingEnabled = true;
  const numTex = REELS.map((r) => panelTex('num', r.n));
  const iconImgs = await Promise.all(REELS.flatMap((r) => r.icons).map((n) => loadImg(`media/icons/${n}.png`)));
  const iconTex = iconImgs.map((im) => panelTex('icon', im));
  const list = REELS.map((r, ri) => {
    const outer = new THREE.Group();
    const spin = new THREE.Group();
    outer.add(spin);
    G.add(outer);
    const panels = [];
    for (let i = 0; i < PANELS; i++) {
      const tex = i === 0 ? numTex[ri] : iconTex[ri * 3 + ((i - 1) % 3)];
      const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.FrontSide, clippingPlanes: clip });
      const m = new THREE.Mesh(geo, mat);
      spin.add(m);
      panels.push({ m, a: (i / PANELS) * Math.PI * 2 });
    }
    return { outer, spin, panels, phi: -Math.PI * 2 * (3 + ri), kick: 0, kv: 0, pop: 0 };
  });
  function layout() {
    const dist = 14;
    const vh = viewH(dist), vw = vh * stage.camera.aspect;
    const plEl = $('.payline');
    const stageH = heroStage.offsetHeight || innerHeight;
    const plW = (plEl.offsetWidth || innerWidth * 0.8) / innerWidth * vw;
    const plH = (plEl.offsetHeight || 200) / innerHeight * vh;
    const cy = -((plEl.offsetTop || stageH * 0.53) / stageH - 0.5) * vh;
    const spacing = plW / 4;
    const pw = spacing * 0.92;
    const ph = Math.min(plH / 1.42, pw * 1.14);
    G.userData.win = [cy - plH / 2, cy + plH / 2];
    const R = (ph / 2) / Math.tan(Math.PI / PANELS) * 1.01;
    list.forEach((r, ri) => {
      r.outer.position.set((ri - 1.5) * spacing, cy, -R);
      r.panels.forEach((p) => { p.m.scale.set(pw, ph, 1); p.m.position.set(0, R * Math.sin(p.a), R * Math.cos(p.a)); p.m.rotation.x = -p.a; });
    });
    G.userData.cy = cy;
  }
  layout();
  // aggiorna i piani di taglio con lo spostamento della camera (la finestra segue la sezione)
  function clipTo(offY) {
    const [lo, hi] = G.userData.win;
    clip[0].constant = hi + offY;
    clip[1].constant = -(lo + offY);
  }
  return { G, list, layout, clipTo };
}

/* ---------- stack di strati fotografici ---------- */
function makeStack() {
  const G = new THREE.Group();
  const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  // ombra di contatto
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 64;
  const sg = sc.getContext('2d');
  const rg = sg.createRadialGradient(128, 32, 4, 128, 32, 128);
  rg.addColorStop(0, 'rgba(0,0,20,.75)'); rg.addColorStop(0.5, 'rgba(0,0,20,.3)'); rg.addColorStop(1, 'rgba(0,0,20,0)');
  sg.setTransform(1, 0, 0, 0.25, 0, 24); sg.fillStyle = rg; sg.fillRect(0, 0, 256, 256);
  const shadowTex = new THREE.CanvasTexture(sc);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
  shadow.renderOrder = 1;
  G.add(shadow);
  const W = 3.2;
  const S = { G, W, items: [], tint: new THREE.Color(1, 1, 1), tintT: new THREE.Color(1, 1, 1), lean: 0, shadow, onLand: null };

  async function makeItem(key) {
    const def = LAYERS[key];
    const tex = await layerTex(key);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, opacity: 1 });
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    const w = W * def.wf;
    const h = tex && tex.image ? w * (tex.image.height / tex.image.width) * (def.sy || 1) : w * 0.2;
    G.add(m);
    return { key, def, m, mat, w, h, st: def.st, rest: 0, target: 0, y: 0, vy: 0, s: 0, sv: 0, sw: 0, swv: 0, state: 'off', active: false };
  }
  S.layout = () => {
    let acc = 0;
    S.items.forEach((it, i) => { it.target = acc; acc += it.h * it.st; it.m.renderOrder = 10 + i; });
    S.full = acc;
  };
  S.drop = (it) => {
    it.active = true;
    gsap.killTweensOf(it);
    it.m.visible = true;
    it.mat.opacity = 1;
    if (reducedMotion) { it.state = 'rest'; it.y = 0; it.vy = 0; gsap.fromTo(it.mat, { opacity: 0 }, { opacity: 1, duration: 0.4 }); return; }
    it.state = 'fall';
    it.y = Math.max(it.y, 6.5 + it.h);
    it.vy = -2;
    it.sv = -1.2; // stretch in caduta
  };
  S.lift = (it, dispose = false) => {
    it.active = false;
    it.state = 'leave';
    gsap.killTweensOf(it);
    gsap.to(it, {
      y: 8, duration: reducedMotion ? 0.01 : 0.55, ease: 'power2.in', onComplete: () => {
        it.m.visible = false; it.state = 'off';
        if (dispose) { G.remove(it.m); it.mat.dispose(); }
      },
    });
  };
  S.setKeys = async (keys, { animate = true, active = true } = {}) => {
    await Promise.all(keys.map(layerTex));
    const old = S.items;
    old.forEach((o) => { o.used = false; });
    const next = [];
    for (const k of keys) {
      let it = old.find((o) => o.key === k && !o.used);
      if (!it) { it = await makeItem(k); it.fresh = true; }
      it.used = true;
      next.push(it);
    }
    old.forEach((o) => { if (!o.used) S.lift(o, true); });
    S.items = next;
    S.layout();
    next.forEach((it) => {
      if (it.fresh) { it.fresh = false; it.rest = it.target; if (active) { if (animate) S.drop(it); else { it.active = true; it.state = 'rest'; it.m.visible = true; } } }
    });
  };
  S.update = (dt, t, ptr) => {
    S.tint.lerp(S.tintT, 1 - Math.exp(-4 * dt));
    let top = 0, landed = 0;
    S.items.forEach((it, i) => {
      it.rest = damp(it.rest, it.target, 9, dt);
      if (it.state === 'fall') {
        it.vy -= 26 * dt;
        it.y += it.vy * dt;
        if (it.y <= 0) {
          it.y = 0;
          const v = -it.vy;
          if (v > 2.4) {
            it.vy = v * 0.33;
            it.sv += v * 0.075;
            it.swv += (Math.random() - 0.5) * v * 0.06;
            for (let k = i - 1, f = 0.5; k >= 0 && f > 0.05; k--, f *= 0.55) { S.items[k].sv += v * 0.05 * f; }
            if (v > 5 && S.onLand) S.onLand(it, v);
          } else { it.vy = 0; it.state = 'rest'; }
        }
      }
      // squash & stretch (molla)
      it.sv += (-190 * it.s - 13 * it.sv) * dt;
      it.s = clamp(it.s + it.sv * dt, -0.28, 0.32);
      it.swv += (-60 * it.sw - 6 * it.swv) * dt;
      it.sw += it.swv * dt;
      const y = it.rest + it.y;
      const lean = S.lean * (it.rest / Math.max(1, S.full || 1));
      it.m.position.set(it.sw + lean, y, i * 0.001);
      it.m.scale.set(it.w * (1 + it.s * 0.45), it.h * (1 - it.s), 1);
      it.mat.color.copy(S.tint);
      if (it.active && it.m.visible) {
        if (it.state === 'rest' || (it.state === 'fall' && it.y < 0.05)) { top = Math.max(top, it.rest + it.h); landed++; }
      }
    });
    S.top = damp(S.top || 0, top, 4, dt);
    S.landed = landed;
    const sw = S.items.length ? S.items[0].w : W;
    S.shadow.scale.set(sw * 1.55, sw * 0.45, 1);
    S.shadow.position.set(0, -0.05, -0.01);
    S.shadow.material.opacity = damp(S.shadow.material.opacity, landed ? 0.85 : 0, 6, dt);
  };
  S.top = 0;
  S.full = 0;
  return S;
}

/* ---------- regia della camera e delle modalità ---------- */
const heroStage = $('.hero__stage');
const buildStage = $('.build__stage');
const finaleSec = $('#finale');
let mode = 'none';
let buildApplied = false;
let finaleKeys = DEFAULT_KEYS.slice();
let shake = 0;
const camLook = new THREE.Vector3();
const tmpV = new THREE.Vector3();

async function initGL() {
  stage = createStage({ fov: 30, cameraPosition: [0, 0, 14], toneMapping: THREE.NoToneMapping });
  crumbs = makeCrumbs();
  stage.scene.add(crumbs.pts);
  await document.fonts.load('italic 900 200px Montserrat').catch(() => {});
  reels = await makeReels();
  stage.scene.add(reels.G);
  stack = makeStack();
  stage.scene.add(stack.G);
  stack.G.visible = false;
  await stack.setKeys(DEFAULT_KEYS, { animate: false, active: false });
  stack.onLand = (it, v) => {
    const p = it.m.getWorldPosition(tmpV).clone();
    p.y += it.h * 0.35 * stack.G.scale.y;
    crumbs.burst(p, Math.min(26, Math.round(v * 2.6)), [it.def.col[0], it.def.col[1], 0xfcbf00], 2.6, 2.2);
    shake = Math.min(0.12, shake + v * 0.008);
  };
  stage.onResize(() => reels.layout());
  stage.onFrame(frame);
}

// fluidità: le posizioni delle tre scene si ricavano da offset misurati al refresh di ScrollTrigger
// (niente getBoundingClientRect a ogni frame, che forzava style/layout dopo le scritture del ticker DOM)
const geo = new Map();
function measureGeo() {
  [heroStage, buildStage, finaleSec].forEach((el) => {
    const sec = el === finaleSec ? el : el.parentElement;
    const r = sec.getBoundingClientRect();
    geo.set(el, { top: r.top + scrollY, h: r.height, sh: el.offsetHeight, sticky: el !== finaleSec });
  });
}
ScrollTrigger.addEventListener('refresh', measureGeo);
addEventListener('load', measureGeo);
function rectOf(el) {
  if (!geo.size) measureGeo();
  const g = geo.get(el);
  let top = g.top - scrollY;
  if (g.sticky && top < 0) top = Math.min(0, top + g.h - g.sh);
  return { top, bottom: top + g.sh };
}

function frame(t, dt, ptr) {
  const cam = stage.camera;
  const hr = rectOf(heroStage);
  const br = rectOf(buildStage);
  const fr = rectOf(finaleSec);
  // durante la cucitura 01 → 02 lo stage di 02 è fisso sopra l'hero: i rulli non vanno più disegnati
  const heroVis = hr.bottom > 0 && hr.top < innerHeight && prog.seamA <= 0;
  const buildVis = br.bottom > 0 && br.top < innerHeight;
  const finVis = fr.bottom > 0 && fr.top < innerHeight;
  const next = heroVis ? 'reels' : buildVis ? 'build' : finVis ? 'finale' : 'none';
  if (next !== mode) {
    enterMode(next);
    // fluidità: nessuna scena 3D a schermo → canvas nascosto, render spento
    const on = next !== 'none';
    stage.setActive(on); stage.renderer.domElement.style.visibility = on ? '' : 'hidden';
  }
  reels.G.visible = mode === 'reels';
  stack.G.visible = mode === 'build' || mode === 'finale';
  crumbs.update(dt);
  shake = damp(shake, 0, 6, dt);
  const sh = shake * (Math.sin(t * 61) + Math.sin(t * 43)) * 0.5;

  if (mode === 'reels') {
    const hp = prog.hero;
    reels.list.forEach((r, i) => {
      r.kv += (-40 * r.kick - 7 * r.kv) * dt + scrollVel * 0.0009 * (1 + i * 0.3);
      r.kick += r.kv * dt;
      r.kick = clamp(r.kick, -1.2, 1.2);
      r.pop = damp(r.pop, 0, 8, dt);
      const phi = r.phi + hp * Math.PI * 2 * (1 + i) + r.kick;
      r.spin.rotation.x = phi;
      r.outer.scale.setScalar(1 + r.pop);
      r.panels.forEach((p) => {
        const f = Math.cos(p.a - phi);
        const b = 0.1 + 0.9 * Math.pow(Math.max(0, f), 5);
        p.m.material.color.setScalar(b);
      });
    });
    reels.G.rotation.y = damp(reels.G.rotation.y, ptr.sx * 0.16, 4, dt);
    reels.G.rotation.x = damp(reels.G.rotation.x, -ptr.sy * 0.08, 4, dt);
    const dz = 14 - eio(range(hp, 0.3, 1)) * 1.2;
    const off = (hr.top / innerHeight) * viewH(14);
    reels.G.position.y = -off;
    reels.clipTo(-off);
    cam.position.set(ptr.sx * 0.3, sh, dz);
    cam.lookAt(0, 0, 0);
    return;
  }
  if (mode === 'build' || mode === 'finale') {
    const S = stack;
    const scale = isMobile ? 0.78 : 1;
    S.G.scale.setScalar(scale);
    if (mode === 'build') {
      const p = prog.build;
      BUILD.forEach((b, i) => {
        const it = S.items[i];
        if (!it || it.key !== b.key) return;
        const want = p >= b.at;
        if (want && !it.active) S.drop(it); else if (!want && it.active) S.lift(it);
      });
      // luce: tinta calda→fredda per passo
      const tints = [[1, 0.97, 0.92], [1, 0.9, 0.86], [1, 1, 1], [1, 0.94, 0.9], [1, 0.98, 0.9]];
      const tt = tints[Math.max(0, curStep)];
      S.tintT.setRGB(tt[0], tt[1], tt[2]);
    } else S.tintT.setRGB(1, 1, 1);
    S.lean = damp(S.lean, ptr.sx * 0.35 + clamp(scrollVel * 0.004, -0.4, 0.4), 5, dt);
    S.update(dt, t, ptr);
    const top = S.top * scale;
    let dz, lookY;
    if (mode === 'build') {
      const p = prog.build;
      if (isMobile) {
        dz = lerp(8.6, 10.8, eout(clamp(top / 2.6))) + range(p, 0.9, 1) * 1.4;
        lookY = Math.max(0.35, top * 0.5) + range(p, 0.86, 1) * 0.3;
        lookY -= viewH(dz) * 0.125;
      } else {
        // dal pane singolo al burger completo lo stack occupa sempre ~60% dell'altezza dello schermo
        const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
        dz = (Math.max(top, 1.9) + 0.5) / (2 * tanH * 0.6) + range(p, 0.92, 1) * 1.2;
        lookY = Math.max(0.5, top * 0.5);
      }
    } else {
      // inquadra tutto lo stack, qualunque combinazione: altezza ≈ 46% (desktop) / 30% (mobile) dello schermo
      S.fullS = damp(S.fullS || S.full, S.full, 3, dt);
      const fullH = S.fullS * scale + 0.4;
      const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      dz = Math.max(isMobile ? 12 : 8.5, fullH / (isMobile ? 0.3 : 0.58) / (2 * tanH));
      lookY = (S.fullS * scale) * 0.5;
      if (isMobile) lookY -= viewH(dz) * 0.25;
    }
    const vh = viewH(dz);
    const vw = vh * cam.aspect;
    const r = mode === 'build' ? br : fr;
    const off = (r.top / innerHeight) * vh;
    const camX = isMobile ? 0 : mode === 'finale' ? -vw * 0.2 : -vw * 0.06;
    const baseY = -1.1;
    S.G.position.set(0, baseY, 0);
    camLook.set(camX, baseY + lookY + off, 0);
    cam.position.set(camX + ptr.sx * 0.5 + sh, baseY + lookY + off + 0.9 + ptr.sy * 0.25, dz);
    cam.lookAt(camLook);
    setNav(Math.min(S.landed, S.items.length), mode === 'finale' ? S.items.length : BUILD.length);
  }
}

function enterMode(next) {
  const prev = mode;
  mode = next;
  if (!stack) return;
  if (next === 'build' && prev !== 'build') {
    const same = finaleKeys.join() === DEFAULT_KEYS.join();
    if (!same || !buildApplied) {
      finaleKeys = DEFAULT_KEYS.slice();
      syncPicks();
      stack.setKeys(DEFAULT_KEYS, { animate: false, active: false }).then(() => {
        stack.items.forEach((it) => { if (it.active) { it.active = false; it.m.visible = false; it.state = 'off'; } });
      });
      buildApplied = true;
    }
  }
  if (next === 'finale') {
    stack.items.forEach((it) => { if (!it.active) stack.drop(it); });
  }
}

/* =========================================================================
   FINALE · mini builder
   ========================================================================= */
const OPTIONS = {
  bread: [
    { v: 'Semi di sesamo', bottom: 'bun-bottom', top: 'bun-top' },
    { v: 'Pane nero', bottom: 'nero-bottom', top: 'nero-top' },
    { v: 'Pan brioche', bottom: 'brioche-bottom', top: 'brioche-top' },
  ],
  meat: [
    { v: 'Manzo · singolo', keys: ['patty'] },
    { v: 'Manzo · doppio', keys: ['patty', 'patty-2'] },
    { v: 'Chicken burger', keys: ['chicken'] },
  ],
  extra: [
    { v: 'Bacon e jalapeño', keys: ['bacon', 'jalapeno'] },
    { v: 'Bacon grigliato', keys: ['bacon'] },
    { v: 'Uovo al padellino', keys: ['egg'] },
    { v: 'Onion rings', keys: ['onion-rings'] },
    { v: 'Pulled pork BBQ', keys: ['pulled-pork'] },
  ],
  sauce: [
    { v: 'BBQ', keys: ['sauce-bbq'] },
    { v: 'Ketchup', keys: ['sauce-ketchup'] },
    { v: 'Maionese', keys: ['sauce-mayo'] },
    { v: 'Senape', keys: ['sauce-mustard'] },
    { v: 'Bernese', keys: ['sauce-bernese'] },
    { v: 'Guacamole', keys: ['guacamole'] },
  ],
};
const choice = { bread: 0, meat: 0, extra: 0, sauce: 0 };
let comboN = 1;
function keysFromChoice() {
  const b = OPTIONS.bread[choice.bread];
  return [b.bottom, ...OPTIONS.meat[choice.meat].keys, 'cheddar', 'lettuce', 'tomato', ...OPTIONS.extra[choice.extra].keys, ...OPTIONS.sauce[choice.sauce].keys, b.top];
}
function syncPicks() {
  Object.keys(choice).forEach((k) => { choice[k] = 0; });
  $$('.pick').forEach((btn) => { $('.pick__v', btn).textContent = OPTIONS[btn.dataset.slot][0].v; });
}
$$('.pick').forEach((btn) => {
  btn.addEventListener('click', () => {
    const slot = btn.dataset.slot;
    choice[slot] = (choice[slot] + 1) % OPTIONS[slot].length;
    const val = $('.pick__v', btn);
    gsap.timeline()
      .to(val, { yPercent: -110, autoAlpha: 0, duration: 0.14, ease: 'power2.in' })
      .add(() => { val.textContent = OPTIONS[slot][choice[slot]].v; })
      .fromTo(val, { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.35, ease: 'back.out(2.4)' });
    comboN++;
    $('.finale__n').textContent = '#' + String(comboN).padStart(4, '0');
    gsap.fromTo('.finale__n', { scale: 1.6 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
    finaleKeys = keysFromChoice();
    if (stack) stack.setKeys(finaleKeys, { animate: true, active: true });
  });
});

/* =========================================================================
   TICKER DOM: progress → transizioni, scrub video, contatori
   ========================================================================= */
const stripeBars = $$('.stripes i');
let lastT = performance.now();
let marqueeX = 0;
// fluidità: ogni proprietà viene scritta solo quando cambia (niente invalidazioni di stile a vuoto)
const _w = new Map();
function put(el, prop, v) {
  const k = _w.get(el) || {};
  if (k[prop] === v) return;
  k[prop] = v; _w.set(el, k);
  el.style[prop] = v;
}
const dropIris = $('.drop__iris');
const muroDim = $('.muro__dim');
const secCesca = $('#cesca'), secStore = $('#store');
let lastDrip = -1, lastClock = '';
const onScreen = (el) => el.__on !== false;
const vis = new IntersectionObserver((es) => es.forEach((e) => { e.target.__on = e.isIntersecting; }));
[secCesca, secStore].forEach((el) => vis.observe(el));
gsap.ticker.add(() => {
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  if (!lenis) scrollVel *= 0.9;
  pointer.sx += (pointer.x - pointer.sx) * 0.08;
  pointer.sy += (pointer.y - pointer.sy) * 0.08;

  // 01 → 02 strisce del bun: entrano sull'ultimo tratto dell'hero (schermo coperto quando l'hero si sblocca)
  // ed escono sulla prima metà della cucitura, mentre lo stage di 02 è già fermo a schermo pieno
  const sa = prog.seamA;
  stripeBars.forEach((b, i) => {
    const dir = i % 2 ? 1 : -1;
    const inn = eio(range(prog.hero, 0.66 + i * 0.03, 0.9 + i * 0.018));
    const out = eio(range(sa, 0.04 + i * 0.035, 0.48 + i * 0.03));
    const x = out > 0 ? -dir * out * 130 : dir * (1 - inn) * 130;
    put(b, 'transform', `translateX(${x.toFixed(2)}%)`);
  });

  // 02 video + iris blu
  // il video scorre già durante la cucitura (100vh) e poi lungo la sezione (240vh): mai un frame fermo a vista
  vDrop.to(range((sa * 100 + prog.drop * 240) / 340, 0.02, 0.84));
  put(dropIris, 'transform', `scale(${eio(range(prog.drop, 0.86, 1)).toFixed(4)})`);

  // 03 build: passo corrente, slot, combinazioni
  if (prog.build > 0 && prog.build < 1) {
    let s = 0;
    STEPS.forEach((st, i) => { if (prog.build >= st.at) s = i; });
    setStep(s);
    BUILD.forEach((b) => {
      const on = prog.build >= b.at;
      if (on && !b.on) { b.on = true; if (STEPS[s].items.includes(b.hit)) slotTo(b.hit); }
      else if (!on && b.on) b.on = false;
    });
    updateCombo(prog.build, dt);
    if (!GL) setNav(BUILD.filter((b) => b.on).length);
  }
  if (curStep < 0) setStep(0);

  // 03 → 04 colata di cheddar
  // la colata scende e poi esce nel tratto di scroll in cui la sezione successiva sale (mai uno schermo giallo fermo)
  const L = eio(range(prog.seamB, 0, 0.5));
  if (L !== lastDrip) { lastDrip = L; setDrip(L); }
  put(dripSvg, 'transform', `translateY(${(eio(range(prog.seamB, 0.5, 1)) * 112).toFixed(2)}%)`);
  vCheddar.to(range(prog.base, 0.05, 0.95));
  const fl = eio(range(prog.base, 0.86, 1));
  // colata scura: transform invece di clip-path animato (la sagoma inclinata è statica nel CSS)
  put(baseFlood, 'transform', `translateY(${((1 - fl) * 100).toFixed(2)}%)`);
  if (prog.base > 0 && prog.base < 1) trio.forEach((o) => { put(o.el, 'translate', `${(pointer.sx * 26 * o.d).toFixed(1)}px ${(-pointer.sy * 18 * o.d).toFixed(1)}px`); });

  // 05 cesca
  if (onScreen(secCesca)) {
    marqueeX = (marqueeX + dt * 4 + Math.abs(scrollVel) * 0.002) % 50;
    put(cescaTrack, 'transform', `translateX(${(-(marqueeX + prog.cesca * 30) % 50).toFixed(3)}%)`);
  }
  put(cescaBlack, 'opacity', range(prog.cesca, 0.95, 1).toFixed(3));

  // 06 muro: crane + cronometro
  vTower.to(range(prog.muro, 0.02, 0.9));
  // velo nero in opacity al posto di filter: brightness() sul video a tutto schermo
  put(muroDim, 'opacity', (0.85 * (1 - eout(range(prog.muro, 0, 0.1)))).toFixed(3));
  const secs = Math.round(20 * 60 * (1 - range(prog.muro, 0.1, 0.88)));
  const clk = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  if (clk !== lastClock) { lastClock = clk; clockT.textContent = clk; }
  put(muroWipe, 'transform', `translateX(${(101 - eio(range(prog.muro, 0.9, 1)) * 101).toFixed(2)}%)`);

  // 07 store marquee
  if (onScreen(secStore)) {
    storeX = (storeX + dt * 60 + Math.abs(scrollVel) * 0.6) % (storeHalf || 1);
    put(storeTrack, 'transform', `translateX(${(-storeX).toFixed(1)}px)`);
  }

  // 08 outro: iride + mani
  const ir = eio(range(prog.seamC, 0.05, 1));
  put(outroStage, 'clipPath', `circle(${(ir * 75).toFixed(2)}% at 50% 55%)`);
  vHands.to(range(prog.outro, 0.1, 1));
});

/* =========================================================================
   BOOT + INTRO (wow < 2s)
   ========================================================================= */
customCursor();
const glReady = GL ? initGL().catch((e) => { console.warn(e); noWebGLFallback(); }) : Promise.resolve();
const critical = [glReady, mediaReady($('.drop__video'))];
if (GL) critical.push(...DEFAULT_KEYS.map(layerTex));

boot(critical, { onReady: intro });

function intro() {
  const tl = gsap.timeline({ delay: 0.25 });
  tl.to('.hero__top .kicker', { autoAlpha: 1, duration: 0.4 }, 0)
    .to(heroChars, { yPercent: 0, rotate: 0, stagger: 0.022, duration: 0.7, ease: 'back.out(2.2)' }, 0.15)
    .to('.hero__sub', { autoAlpha: 1, duration: 0.5 }, 0.55)
    .to('.hero__lead', { autoAlpha: 1, duration: 0.6 }, 0.7);
  // i rulli girano e si fermano uno dopo l'altro sulla payline
  if (reels && !reducedMotion) {
    reels.list.forEach((r, i) => {
      gsap.to(r, {
        phi: 0, duration: 0.95 + i * 0.22, ease: 'back.out(1.5)', delay: 0.05,
        onComplete: () => {
          r.pop = 0.08;
          gsap.fromTo('.payline i', { opacity: 0.9 }, { opacity: 0, duration: 0.45 });
          const p = new THREE.Vector3();
          r.outer.getWorldPosition(p);
          p.z += 0.2;
          crumbs.burst(p, 18, [0xfcbf00, 0xffffff, 0x00c6ff], 3.4, 3);
          gsap.to($$('.reel-labels li')[i], { autoAlpha: 1, y: 0, duration: 0.4, ease: 'back.out(2)' });
          if (i === reels.list.length - 1) landLogo();
        },
      });
    });
  } else {
    if (reels) reels.list.forEach((r) => { r.phi = 0; });
    gsap.to('.reel-labels li', { autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.4 });
    landLogo();
  }
}
function landLogo() {
  gsap.fromTo('.hero__logo', { autoAlpha: 0, scale: 0.3, rotate: -25, y: 40 }, { autoAlpha: 1, scale: 1, rotate: 0, y: 0, duration: 0.8, ease: 'back.out(2.6)' });
}
