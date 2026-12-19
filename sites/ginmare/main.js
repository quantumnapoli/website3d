// Gin Mare — Mediterraneo dalla radice.
// Regia: un unico sistema di particelle attraversa tutta la pagina e cambia figura con lo scroll
// (mare → oliva → basilico → timo → rosmarino → quattro colonne di vapore → goccia → mare).
// I video (piano sequenza) sono scrubbati nelle sezioni Mare, Costa e Capri.
// Le foto ufficiali (bottiglia, botaniche, alambicco, gamma) animano botaniche, bottiglia e gamma.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, boot, scrubVideo, mediaReady,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion, splitText, autoReveal,
} from './_shared/engine/core.js';

const lenis = smoothScroll();
customCursor();
// il cursore personalizzato compare solo dopo il primo movimento (altrimenti resta fermo in alto a sinistra)
window.addEventListener('pointermove', () => document.documentElement.classList.add('has-pointer'), { once: true });
autoReveal();

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------------------------------------------------------------- video */
// variante leggera su mobile; se un file manca, la sezione mostra il poster statico
function setupVideo(v, eager) {
  const section = v.closest('section');
  v.addEventListener('error', () => section.classList.add('no-video'), { once: true });
  v.preload = eager ? 'auto' : 'metadata';
  v.src = `${v.dataset.src}${isMobile ? '-mobile' : ''}.mp4`;
  if (!eager) {
    ScrollTrigger.create({ trigger: section, start: 'top 250%', once: true, onEnter: () => {
      // cambiare solo l'attributo non basta a Chromium: un seek forza il download dei fotogrammi
      v.preload = 'auto';
      if (v.readyState < 2) { try { v.currentTime = 0.01; } catch (e) { /* metadati non ancora pronti */ } }
      v.addEventListener('loadedmetadata', () => { if (v.readyState < 2) v.currentTime = 0.01; }, { once: true });
    } });
  }
  return v;
}
const heroVideo = setupVideo($('.hero video'), true);
const coastVideo = setupVideo($('.coast video'), false);
const capriVideo = setupVideo($('.capri video'), false);
if (reducedMotion) {
  // niente scrub: restano i poster
  $$('section video').forEach((v) => v.closest('section').classList.add('no-video'));
} else {
  scrubVideo(heroVideo, '.hero', { start: 'top top', end: 'bottom bottom' });
  scrubVideo(coastVideo, '.coast', { start: 'top 60%', end: 'bottom bottom' });
  scrubVideo(capriVideo, '.capri', { start: 'top top', end: 'bottom bottom' });
}

/* ---------------------------------------------------------- tipografia */
// lettere in parole che non si spezzano, con indice per lo stagger in CSS
function splitLetters(el) {
  const text = el.textContent.trim();
  el.setAttribute('aria-label', text);
  el.textContent = '';
  let i = 0;
  const chars = [];
  text.split(' ').forEach((word) => {
    const wd = document.createElement('span');
    wd.className = 'wd';
    wd.setAttribute('aria-hidden', 'true');
    [...word].forEach((c) => {
      const ch = document.createElement('span');
      ch.className = 'ch';
      ch.textContent = c;
      ch.style.setProperty('--i', i++);
      wd.appendChild(ch);
      chars.push(ch);
    });
    el.appendChild(wd);
  });
  return chars;
}
$$('[data-letters]').forEach(splitLetters);

/* ------------------------------------------------------ microinterazioni */
if (!isMobile && window.matchMedia('(pointer: fine)').matches) {
  $$('.magnetic').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.3);
      yTo((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* ------------------------------------------------------------ 1 · MARE */
const heroTl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: true } });
heroTl
  .to('.scroll-cue', { autoAlpha: 0, duration: 0.04 }, 0)
  // parallax multilivello: video lento, titolo veloce, righe tardive intermedie
  .to('.hero__media', { scale: 1.12, yPercent: 4, ease: 'none', duration: 1 }, 0)
  .to('.hero__title', { y: -120, opacity: 0, scale: 0.94, ease: 'power2.in', duration: 0.2 }, 0.02)
  .to('.hero__line--1', { y: -50, opacity: 0, ease: 'power2.in', duration: 0.18 }, 0.08)
  .fromTo('.hero__line--2', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.12 }, 0.26)
  .to('.hero__line--2', { opacity: 0, y: -40, duration: 0.1 }, 0.44)
  .fromTo('.hero__line--3', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.12 }, 0.52)
  .to('.hero__line--3', { opacity: 0, y: -40, duration: 0.1 }, 0.7)
  // l'onda sale e porta il blu profondo delle botaniche
  .fromTo('.hero__wave', { yPercent: 100 }, { yPercent: 0, ease: 'power1.inOut', duration: 0.26 }, 0.74);

/* ----------------------------------------------------- 2 · BOTANICHE */
const botItems = $$('.bot__item');
const botCards = $$('.bot__card');
const botNum = $('.bot__num');
const MORPH = [0.03, 0.27, 0.51, 0.75]; // inizio di ogni morph nel pin
const botStage = (p) => MORPH.reduce((s, m) => s + smooth(m, m + 0.12, p), 0);
const stBot = ScrollTrigger.create({ trigger: '.bot', pin: '.bot__pin', start: 'top top', end: '+=500%', scrub: true });
gsap.to('.bot__rail i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.bot', start: 'top top', end: () => stBot.end, scrub: true } });
gsap.fromTo('.bot__also', { opacity: 0, y: 20 }, { opacity: 1, y: 0, scrollTrigger: { trigger: '.bot', start: () => stBot.start + (stBot.end - stBot.start) * 0.94, end: () => stBot.end, scrub: true } });
// su mobile, prima che arrivi "e poi…", il nome dell'ultima botanica lascia il posto
if (isMobile) gsap.to('.bot__list', { opacity: 0, scrollTrigger: { trigger: '.bot', start: () => stBot.start + (stBot.end - stBot.start) * 0.925, end: () => stBot.end, scrub: true } });
// sosta a disegno completo: ogni morph finisce a m + 0.12; ci si ferma poco dopo, a metà della pausa
// tra un disegno e il successivo. Attraversando uno di questi punti lo scroll viene trattenuto per un attimo
// (anche l'inerzia del dito su mobile), poi si riparte. Salti voluti (menu, link, barra) non vengono fermati
const BOT_STOPS = [0.21, 0.45, 0.69, 0.905];
let botPrev = -1, botHolding = false, botJumpUntil = 0, botDone = -1; // botDone: sosta appena fatta, non si riaggancia
document.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"], .pw__chip')) botJumpUntil = performance.now() + 3000; }, true);
const coarse = window.matchMedia('(pointer: coarse)').matches;
function botHold(y) {
  botHolding = true;
  const de = document.documentElement;
  // su touch l'inerzia non passa da Lenis: la si spegne togliendo per un istante lo scroll alla pagina
  if (coarse) { de.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'; }
  if (lenis) { lenis.scrollTo(y, { immediate: true, force: true }); lenis.stop(); } else window.scrollTo(0, y);
  setTimeout(() => {
    if (coarse) { de.style.overflow = ''; document.body.style.overflow = ''; }
    if (lenis && !pwOpen) lenis.start();
    botHolding = false;
    botPrev = stBot.progress;
  }, 750);
}
ScrollTrigger.create({
  trigger: '.bot', start: 'top top', end: () => stBot.end,
  onUpdate: (self) => {
    const p = self.progress;
    if (botHolding) return;
    const prev = botPrev;
    botPrev = p;
    if (prev < 0 || performance.now() < botJumpUntil || Math.abs(p - prev) > 0.2) return;
    // bug corretto: dopo una sosta il primo scroll ricadeva sullo stesso punto e la pagina restava bloccata
    if (botDone >= 0 && Math.abs(p - botDone) > 0.04) botDone = -1;
    const hit = p > prev ? BOT_STOPS.find((sv) => prev < sv && p > sv) : BOT_STOPS.find((sv) => prev > sv && p < sv);
    if (hit !== undefined && hit !== botDone) { botDone = hit; botHold(self.start + (self.end - self.start) * hit); }
  },
  onLeave: () => { botPrev = -1; botDone = -1; }, onLeaveBack: () => { botPrev = -1; botDone = -1; },
});
let botActive = -1;
function setBotActive(i) {
  if (i === botActive) return;
  botItems.forEach((el, k) => {
    el.classList.toggle('is-active', k === i);
    el.classList.toggle('is-leaving', k !== i && k === botActive);
  });
  botCards.forEach((el, k) => el.classList.toggle('is-active', k === i));
  botActive = i;
  botNum.textContent = String(Math.max(1, i + 1)).padStart(2, '0');
}

/* ----------------------------------------------------------- 3 · COSTA */
gsap.fromTo('.coast__sticky', { clipPath: 'circle(0% at 70% 50%)' }, {
  clipPath: 'circle(150% at 70% 50%)', ease: 'power2.in',
  scrollTrigger: { trigger: '.coast', start: 'top bottom', end: 'top top', scrub: true },
});
const coastTl = gsap.timeline({ scrollTrigger: { trigger: '.coast', start: 'top top', end: 'bottom bottom', scrub: true } });
$$('.coast__w').forEach((w, i) => coastTl.to(w, { opacity: 1, y: 0, duration: 0.12 }, 0.02 + i * 0.14));
coastTl
  .to('.coast__para', { opacity: 1, duration: 0.1 }, 0.5)
  .to('.coast__words, .coast__para', { opacity: 0, y: -40, duration: 0.1 }, 0.82)
  .to('.coast__sticky', { clipPath: 'circle(42% at 50% 50%)', ease: 'power2.in', duration: 0.16 }, 0.84);

/* -------------------------------------------------------- 4 · CAPPELLA */
const stChapel = ScrollTrigger.create({ trigger: '.chapel', pin: '.chapel__pin', start: 'top top', end: '+=420%', scrub: true });
const chapelStage = (p) => 4 + smooth(0.06, 0.3, p) + smooth(0.56, 0.78, p);
const chapelSteps = $$('.chapel__step');
const chapelLabels = $('.chapel__labels');
const chapelPhoto = $('.chapel__photo');

/* ------------------------------------------------------ 4b · BOTTIGLIA */
// la goccia svanisce, sale la bottiglia ufficiale e le nove botaniche le girano attorno
const stBottle = ScrollTrigger.create({ trigger: '.bottle', pin: '.bottle__pin', start: 'top top', end: isMobile ? '+=300%' : '+=340%', scrub: true });
gsap.set('.bottle__img', { xPercent: -50, yPercent: -50 });
gsap.set('.bottle__copy', { yPercent: isMobile ? 0 : -50 });
gsap.set('.hero__shine', { xPercent: -110 });
const bottleTl = gsap.timeline({ scrollTrigger: { trigger: '.bottle', start: 'top top', end: () => stBottle.end, scrub: true } });
bottleTl
  .to('.bottle__glow', { opacity: 1, duration: 0.14, ease: 'none' }, 0.04)
  .fromTo('.bottle__img', { opacity: 0, yPercent: -20, scale: 0.7 }, { opacity: 1, yPercent: -50, scale: 1, ease: 'power3.out', duration: 0.22 }, 0.06)
  .to('.bottle__img', { scale: 1.1, ease: 'none', duration: 0.58 }, 0.3)
  .fromTo('.bottle__copy', { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.1 }, 0.34)
  .to('.bottle__copy', { opacity: 0, x: -30, duration: 0.06 }, 0.86);

const orbitEls = $$('.orbit__it').map((el) => ({
  el, a0: (+el.dataset.a * Math.PI) / 180, r: +el.dataset.r, y: +el.dataset.y, phase: (+el.dataset.a % 7),
}));
// larghezza in proporzione al ritaglio: ginepro e cardamomo restano piccoli come nella realtà
orbitEls.forEach((o) => {
  const fit = () => { o.el.style.width = `${Math.round((o.el.naturalWidth / 430) * (isMobile ? 78 : 150))}px`; };
  if (o.el.complete && o.el.naturalWidth) fit(); else o.el.addEventListener('load', fit, { once: true });
});
const optr = { x: 0, y: 0, tx: 0, ty: 0 };
window.addEventListener('pointermove', (e) => { optr.tx = e.clientX / innerWidth - 0.5; optr.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
let orbitOn = false;
gsap.ticker.add((time) => {
  const p = stBottle.progress;
  const live = p > 0 && p < 1;
  if (!live && !orbitOn) return;
  orbitOn = live;
  optr.x += (optr.tx - optr.x) * 0.06; optr.y += (optr.ty - optr.y) * 0.06;
  const W = innerWidth, H = innerHeight;
  const cx = W * (isMobile ? 0.5 : 0.62), cy = H * (isMobile ? 0.34 : 0.54);
  const rx = isMobile ? W * 0.4 : Math.min(W * 0.27, 420);
  const ry = isMobile ? H * 0.22 : H * 0.34;
  // ingresso a spirale (0.14-0.4), rotazione legata allo scroll, uscita a ventaglio (0.84-0.97)
  const inT = smooth(0.14, 0.4, p);
  const outT = smooth(0.84, 0.97, p);
  const spin = p * Math.PI * 2.2 + (reducedMotion ? 0 : time * 0.12);
  orbitEls.forEach((o, i) => {
    const spread = 1 + (1 - inT) * 2.4 + outT * 2;
    const a = o.a0 + spin + (1 - inT) * 1.6;
    const z = Math.sin(a); // -1 dietro la bottiglia, +1 davanti
    const x = cx + Math.cos(a) * rx * o.r * spread + optr.x * 40 * (1 + z);
    const y = cy + o.y * ry * spread + Math.sin(time * 0.8 + o.phase) * 8 + z * 26 + optr.y * 30 * (1 + z);
    const sc = (0.68 + 0.42 * (z + 1) / 2) * (1 + outT * 0.4);
    const op = Math.min(inT * 1.3, 1) * (1 - outT) * (0.55 + 0.45 * (z + 1) / 2);
    const el = o.el;
    el.style.transform = `translate3d(${(x - el.offsetWidth / 2).toFixed(1)}px, ${(y - el.offsetHeight / 2).toFixed(1)}px, 0) scale(${sc.toFixed(3)}) rotate(${(Math.cos(a + i) * 14).toFixed(1)}deg)`;
    el.style.opacity = op.toFixed(3);
    el.style.zIndex = z > 0 ? 3 : 1;
  });
});

/* ------------------------------------------------------------ 5 · CAPRI */
// zoom-through: alla fine della cappella il giallo limone si apre dal centro della goccia
// e resta pieno finché Capri (stesso giallo) non arriva in cima: nessun bordo visibile
const burst = $('.burst');
const stCapriIn = ScrollTrigger.create({ trigger: '.capri', start: 'top bottom', end: 'top top' });
let lastBurst = '';
gsap.ticker.add(() => {
  const r = smooth(0.88, 0.995, stBottle.progress);
  const show = r > 0.001 && stCapriIn.progress < 1;
  const v = show ? `circle(${(r * 75).toFixed(2)}% at 50% 50%)` : 'hidden';
  if (v === lastBurst) return;
  lastBurst = v;
  burst.style.visibility = show ? 'visible' : 'hidden';
  if (show) burst.style.clipPath = v;
});
const capriTl = gsap.timeline({ scrollTrigger: { trigger: '.capri', start: 'top top', end: 'bottom bottom', scrub: true } });
capriTl
  // la scritta se ne va prima che la foto si apra: niente lettere grigie sopra l'immagine
  .to('.capri__title', { scale: 1.25, opacity: 0, ease: 'power1.in', duration: 0.12 }, 0.02)
  // valori di partenza espliciti: il browser serializza inset() in forma abbreviata ("30% 32% round 220px")
  // e GSAP abbinerebbe i numeri sbagliati, aprendo la cornice storta e senza angoli
  .fromTo('.capri__frame', { clipPath: isMobile ? 'inset(32% 18% 32% 18% round 120px)' : 'inset(30% 32% 30% 32% round 220px)' },
    { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 0.42 }, 0.06)
  .to('.capri__frame .bg-video, .capri__frame .fallback-img', { scale: 1, ease: 'power1.out', duration: 0.5 }, 0.06)
  // il testo arriva quando nel video compaiono limoni e bergamotti (ultimo terzo della ripresa)
  .to('.capri__shade', { opacity: 1, duration: 0.1 }, 0.6)
  .fromTo('.capri__copy', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.1 }, 0.68)
  .to('.marquee', { opacity: 1, duration: 0.08 }, 0.4)
  .fromTo('.marquee__row', { xPercent: 0 }, { xPercent: -50, ease: 'none', duration: 0.6 }, 0.4)
  .to('.capri__copy', { opacity: 0, y: -30, duration: 0.05 }, 0.95);

/* ------------------------------------------------------------ 5b · I GIN */
// schermo diviso da una lama obliqua: Gin Mare a sinistra sul blu, Gin Mare Capri a destra sul limone.
// Le metà entrano da lati opposti, le bottiglie salgono dal pavimento lucido; col mouse la lama si sposta
// verso la metà indicata e la luce scorre sul vetro. Il click allarga quella metà a tutto schermo
// e la scheda prodotto si apre crescendo dalla bottiglia
const rangePin = $('.range__pin');
const halves = $$('.half');
const [halfA, halfB] = halves;
const halfParts = halves.map((h) => ({
  h,
  obj: h.querySelector('.half__obj'),
  enter: h.querySelector('.half__enter'),
  par: h.querySelector('.half__par'),
  bob: h.querySelector('.half__bob'),
  mirror: h.querySelector('.half__mirror'),
  shine: h.querySelector('.half__shine'),
  word: h.querySelector('.half__word'),
  flies: [...h.querySelectorAll('.half__fly')],
  text: h.querySelectorAll('.half__head, .half__info'),
}));
// la parola gigante ha già translate(-50%,-50%) nel CSS: GSAP la prende in percentuale
gsap.set(halfParts.map((p) => p.word), { x: 0, y: 0, xPercent: -50, yPercent: -50 });
if (!reducedMotion) {
  // ingresso: le due metà scorrono da sopra e da sotto, poi salgono le bottiglie
  gsap.timeline({ scrollTrigger: { trigger: '.range', start: 'top 85%', end: 'top top', scrub: 1 } })
    .fromTo(halfA, { yPercent: -100 }, { yPercent: 0, ease: 'power3.out', duration: 1 }, 0)
    .fromTo(halfB, { yPercent: 100 }, { yPercent: 0, ease: 'power3.out', duration: 1 }, 0)
    .fromTo(halfParts.map((p) => p.word), { x: (i) => (i ? 1 : -1) * innerWidth * 0.25 }, { x: 0, ease: 'power2.out', duration: 1.3 }, 0)
    .fromTo(halfParts.map((p) => p.enter), { y: () => innerHeight * 0.5, rotate: (i) => (i ? 10 : -10), opacity: 0 },
      { y: 0, rotate: 0, opacity: 1, ease: 'power3.out', duration: 1, stagger: 0.1 }, 0.35)
    .fromTo(halfParts.flatMap((p) => [...p.text]), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.08 }, 0.8)
    .fromTo('.range__badge', { scale: 0, rotate: -180 }, { scale: 1, rotate: 0, ease: 'back.out(1.8)', duration: 0.5 }, 0.9);
  // una breve sosta a schermo pieno per guardarle e sceglierne una
  ScrollTrigger.create({ trigger: '.range', pin: '.range__pin', start: 'top top', end: isMobile ? '+=50%' : '+=70%' });
  // le bottiglie galleggiano appena; il riflesso sul pavimento si muove al contrario
  halfParts.forEach((p, i) => {
    gsap.timeline({ repeat: -1, yoyo: true, delay: i * 0.9, defaults: { duration: 2.6, ease: 'sine.inOut' } })
      .to(p.bob, { y: -12 }, 0).to(p.mirror, { y: 12 }, 0);
  });
}
const canHover = !isMobile && !reducedMotion && window.matchMedia('(pointer: fine)').matches;
let splitBusy = false;
if (canHover) {
  // parallasse a strati: le botaniche "davanti" si muovono più del vetro, la parola gigante al contrario
  const q = halfParts.map((p) => ({
    px: gsap.quickTo(p.par, 'x', { duration: 0.8, ease: 'power3' }),
    py: gsap.quickTo(p.par, 'y', { duration: 0.8, ease: 'power3' }),
    pr: gsap.quickTo(p.par, 'rotation', { duration: 0.8, ease: 'power3' }),
    wx: gsap.quickTo(p.word, 'x', { duration: 1.2, ease: 'power3' }),
    flies: p.flies.map((f) => ({ d: +f.dataset.depth, x: gsap.quickTo(f, 'x', { duration: 0.9, ease: 'power3' }), y: gsap.quickTo(f, 'y', { duration: 0.9, ease: 'power3' }) })),
  }));
  rangePin.addEventListener('pointermove', (e) => {
    const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
    halfParts.forEach((p, i) => {
      q[i].px(nx * 26); q[i].py(ny * 16); q[i].pr(nx * 3); q[i].wx(-nx * 40);
      q[i].flies.forEach((f) => { f.x(nx * 50 * f.d); f.y(ny * 36 * f.d); });
      // la lama di luce attraversa il vetro seguendo il puntatore
      p.shine.style.backgroundPosition = `${(100 - (nx + 0.5) * 100).toFixed(1)}% 0`;
    });
  });
  // la lama si sposta verso la metà indicata, l'altra bottiglia si fa da parte
  const lean = (k) => {
    if (splitBusy) return;
    gsap.to(rangePin, { '--split': k === 0 ? 57 : k === 1 ? 43 : 50, '--shift': k === 0 ? 3 : k === 1 ? -3 : 0, duration: 0.9, ease: 'power3.out', overwrite: 'auto' });
    halfParts.forEach((p, i) => gsap.to(p.bob, { scale: k === i ? 1.06 : k === -1 ? 1 : 0.94, opacity: k === -1 || k === i ? 1 : 0.75, duration: 0.8, ease: 'power3.out', overwrite: 'auto' }));
  };
  halves.forEach((h, i) => h.addEventListener('pointerenter', () => lean(i)));
  rangePin.addEventListener('pointerleave', () => lean(-1));
} else if (!reducedMotion) {
  // touch: la luce passa da sola sul vetro, ogni tanto
  halfParts.forEach((p, i) => gsap.fromTo(p.shine, { backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0', duration: 1.6, ease: 'power2.inOut', repeat: -1, repeatDelay: 2.4, delay: 1 + i * 1.2 }));
}
// click: la metà scelta spinge la lama oltre il bordo e copre lo schermo, la sua bottiglia va al centro,
// l'altra esce di scena; poi la scheda cresce dalla bottiglia
function splitOpen(half) {
  if (splitBusy || pwOpen) return;
  splitBusy = true;
  const i = halves.indexOf(half), p = halfParts[i], o = halfParts[1 - i];
  const dir = i === 0 ? 1 : -1;
  const d = reducedMotion ? 0.01 : 1;
  // la bottiglia cresce fino al posto e alla misura esatti che avrà nella scheda (colonna sinistra, 78vh;
  // su mobile in alto, 50vh): quando la scheda compare in dissolvenza le due bottiglie coincidono
  const bot = p.h.querySelector('.half__bottle');
  const r = bot.getBoundingClientRect(), or = p.obj.getBoundingClientRect();
  const tx = isMobile ? innerWidth * 0.5 : innerWidth * 0.25;
  const ty = isMobile ? innerHeight * 0.31 : innerHeight * 0.5;
  const th = isMobile ? innerHeight * 0.5 : Math.min(innerHeight * 0.78, 780);
  const k = th / Math.max(1, r.height);
  const cx = r.left + r.width / 2 - or.left, cy = r.top + r.height / 2 - or.top;
  gsap.timeline()
    .to(rangePin, { '--split': i === 0 ? 112 : -12, '--shift': 0, duration: 1 * d, ease: 'expo.inOut' }, 0)
    .to(o.obj, { x: dir * innerWidth * 0.3, opacity: 0, duration: 0.7 * d, ease: 'power3.in' }, 0)
    .to(p.h.querySelectorAll('.half__mirror'), { opacity: 0, duration: 0.4 * d }, 0)
    .to(p.obj, { x: tx - or.left - cx * k, y: ty - or.top - cy * k, scale: k, duration: 1.15 * d, ease: 'expo.inOut' }, 0)
    .to([...p.text, ...o.text], { opacity: 0, duration: 0.35 * d }, 0)
    .to('.range__badge', { scale: 0, duration: 0.4 * d }, 0)
    .add(() => openWin(half.dataset.open, bot, () => splitClose(half), true), 1.05 * d)
    .set(p.obj, { opacity: 0 }, 1.7 * d);
}
function splitClose(half) {
  const d = reducedMotion ? 0.01 : 1;
  const objs = halfParts.map((p) => p.obj);
  gsap.killTweensOf(objs);
  // la bottiglia scelta resta grande al suo posto e torna nella metà mentre lo split si ricompone
  const me = halfParts.find((p) => p.h === half);
  const others = objs.filter((o) => !me || o !== me.obj);
  gsap.set(others, { opacity: 0, x: 0, y: 0, scale: 1 });
  if (me) gsap.set(me.obj, { opacity: 1 });
  gsap.timeline({ onComplete: () => { splitBusy = false; if (!pwOpen) half.focus({ preventScroll: true }); } })
    .to(rangePin, { '--split': 50, '--shift': 0, duration: 0.9 * d, ease: 'expo.inOut' }, 0)
    .to(me ? me.obj : [], { x: 0, y: 0, scale: 1, duration: 0.9 * d, ease: 'expo.inOut' }, 0)
    .to(halfParts.flatMap((p) => [...p.h.querySelectorAll('.half__mirror')]), { opacity: 1, duration: 0.4 * d }, 0.6 * d)
    .set(halfParts.map((p) => p.bob), { scale: 1, opacity: 1 }, 0)
    .fromTo(others, { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 * d, ease: 'power3.out' }, 0.35 * d)
    .to(halfParts.flatMap((p) => [...p.text]), { opacity: 1, duration: 0.6 * d }, 0.5 * d)
    .to('.range__badge', { scale: 1, duration: 0.5 * d, ease: 'back.out(2)' }, 0.6 * d);
}

/* --------------------------------------------------------- 5c · COCKTAIL */
// le otto ricette ufficiali stanno su una grande ruota sotto lo schermo: lo scroll la fa girare,
// ogni cocktail si ferma al centro per un tratto, il fondo prende il colore del drink
const drinkEls = $$('.drink');
const wheelEls = $$('.wheel__it');
const drinkBigs = $$('.drinks__big');
const drinkNum = $('.drinks__num');
const drinksPin = $('.drinks__pin');
const DN = drinkEls.length;
const drinkCols = drinkEls.map((el) => new THREE.Color(el.dataset.color));
const stDrinks = ScrollTrigger.create({ trigger: '.drinks', pin: '.drinks__pin', start: 'top top', end: `+=${DN * (isMobile ? 80 : 95)}%`, scrub: true });
const stDrinksNear = ScrollTrigger.create({ trigger: '.drinks', start: 'top bottom', end: () => stDrinks.end + innerHeight });
gsap.to('.drinks__rail i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.drinks', start: 'top top', end: () => stDrinks.end, scrub: true } });
// dimensioni in cache: niente letture di layout dentro il ticker
const wheelSize = wheelEls.map(() => ({ w: 0, h: 0 }));
const measureWheel = () => wheelEls.forEach((el, i) => { wheelSize[i].w = el.offsetWidth; wheelSize[i].h = el.offsetHeight; });
wheelEls.forEach((el) => el.querySelector('img').addEventListener('load', measureWheel));
window.addEventListener('resize', measureWheel);
measureWheel();
let drinkPos = 0, drinkActive = -1;
const drinkBg = new THREE.Color();
function setDrinkActive(i) {
  if (i === drinkActive) return;
  drinkEls.forEach((el, k) => el.classList.toggle('is-active', k === i));
  drinkBigs.forEach((el, k) => el.classList.toggle('is-active', k === i));
  drinkNum.textContent = String(i + 1).padStart(2, '0');
  drinkActive = i;
}
setDrinkActive(0);
gsap.ticker.add((time, dt) => {
  if (!stDrinksNear.isActive) return;
  // ogni cocktail "sosta" al centro: il giro avviene solo nella parte centrale di ogni tratto
  const x = stDrinks.progress * (DN - 1);
  const f = Math.floor(Math.min(x, DN - 1.0001));
  const target = f + smooth(0.3, 0.7, x - f);
  drinkPos += (target - drinkPos) * Math.min(1, (dt / 1000) * 7);
  const W = innerWidth, H = innerHeight;
  const cx = W * (isMobile ? 0.5 : 0.64), gy = H * (isMobile ? 0.36 : 0.56);
  const R = isMobile ? W * 1.5 : H * 1.35;
  const step = (isMobile ? 30 : 24) * Math.PI / 180;
  wheelEls.forEach((el, i) => {
    const d = i - drinkPos;
    const ad = Math.abs(d);
    const th = d * step;
    const x2 = cx + R * Math.sin(th) + optr.x * 24;
    const y2 = gy + R * (1 - Math.cos(th)) + optr.y * 14;
    const sc = 1 - 0.36 * Math.min(ad, 1.6) / 1.6;
    // su desktop i drink già passati svaniscono subito: a sinistra c'è la ricetta
    const op = (isMobile || d > 0) ? 1 - smooth(1.2, 2.3, ad) : 1 - smooth(0.2, 0.75, ad);
    const sz = wheelSize[i];
    el.style.transform = `translate3d(${(x2 - sz.w / 2).toFixed(1)}px, ${(y2 - sz.h / 2).toFixed(1)}px, 0) rotate(${(th * 57.3).toFixed(2)}deg) scale(${sc.toFixed(3)})`;
    el.style.opacity = op.toFixed(3);
    el.style.zIndex = String(10 - Math.round(ad));
  });
  setDrinkActive(Math.max(0, Math.min(DN - 1, Math.round(drinkPos))));
  // colore di fondo interpolato tra un drink e il successivo
  const a = Math.max(0, Math.min(DN - 1, Math.floor(drinkPos)));
  const b = Math.min(DN - 1, a + 1);
  drinkBg.copy(drinkCols[a]).lerp(drinkCols[b], clamp01(drinkPos - a));
  drinksPin.style.backgroundColor = `#${drinkBg.getHexString()}`;
});

/* ------------------------------------------------- FINESTRE PRODOTTO */
// la scheda si apre "crescendo" dall'elemento cliccato (card o bottiglia) fino a tutto schermo
let pwOpen = null, pwFrom = null, pwOnClosed = null;
const pwRect = (el) => {
  if (!el) return 'inset(50% 50% 50% 50% round 14px)';
  const r = el.getBoundingClientRect();
  const t = Math.max(0, r.top), l = Math.max(0, r.left), b = Math.max(0, innerHeight - r.bottom), rr = Math.max(0, innerWidth - r.right);
  return `inset(${t.toFixed(0)}px ${rr.toFixed(0)}px ${b.toFixed(0)}px ${l.toFixed(0)}px round 14px)`;
};
const PW_FULL = 'inset(0px 0px 0px 0px round 0px)';
function openWin(id, from, onClosed, fade) {
  const dlg = document.getElementById(id);
  if (!dlg || pwOpen) return;
  pwOpen = dlg; pwFrom = from || null; pwOnClosed = onClosed || null;
  dlg.showModal();
  dlg.scrollTop = 0;
  document.documentElement.classList.add('pw-open');
  if (lenis) lenis.stop();
  history.replaceState(null, '', `#${id}`);
  const d = reducedMotion ? 0 : 1;
  const vis = dlg.querySelector('.pw__bottle, .pw__arch');
  // gli <img> dentro .pw__bots non sono figli diretti: entrano con il loro blocco
  const tl = gsap.timeline();
  if (fade) {
    // dallo schermo diviso: la bottiglia è già arrivata grande al suo posto, cambia solo lo sfondo
    // (dissolvenza della scheda intera, niente rettangolo che si allarga)
    tl.fromTo(dlg, { opacity: 0 }, { opacity: 1, duration: 0.55 * d, ease: 'power2.out' }, 0)
      .set(vis, { y: 0, opacity: 1, scale: 1 }, 0)
      .fromTo(dlg.querySelectorAll('.pw__body > *:not(.pw__close)'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 * d, stagger: 0.06 * d, ease: 'power3.out' }, 0.2 * d)
      .fromTo(dlg.querySelectorAll('.pw__ring, .pw__float'), { opacity: 0 }, { opacity: 1, duration: 0.8 * d }, 0.4 * d);
  } else {
    tl.fromTo(dlg, { clipPath: pwRect(pwFrom) }, { clipPath: PW_FULL, duration: 0.95 * d, ease: 'expo.inOut' }, 0)
      .fromTo(vis, { y: 140, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 1.2 * d, ease: 'expo.out' }, 0.45 * d)
      .fromTo(dlg.querySelectorAll('.pw__body > *:not(.pw__close)'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 * d, stagger: 0.06 * d, ease: 'power3.out' }, 0.55 * d)
      .fromTo(dlg.querySelectorAll('.pw__ring, .pw__float'), { opacity: 0 }, { opacity: 1, duration: 0.8 * d }, 0.9 * d);
  }
  dlg.querySelector('.pw__close').focus({ preventScroll: true });
}
function closeWin(after) {
  const dlg = pwOpen;
  if (!dlg) return;
  const d = reducedMotion ? 0 : 1;
  const fromSplit = !!pwOnClosed;
  // dalla metà dello schermo diviso: la scheda svanisce e la bottiglia con lei, mentre sotto le due metà
  // si ricompongono (nessun rimpicciolimento verso una bottiglia che nel frattempo si sposta)
  if (fromSplit) { pwOnClosed(); pwOnClosed = null; }
  gsap.to(dlg, {
    ...(fromSplit ? { opacity: 0, scale: 0.97, duration: 0.7 * d, ease: 'power2.inOut' } : { clipPath: pwRect(pwFrom), duration: 0.75 * d, ease: 'expo.inOut' }),
    onComplete: () => {
      dlg.close();
      gsap.set(dlg, { clearProps: 'clipPath,opacity,transform' });
      document.documentElement.classList.remove('pw-open');
      if (lenis) lenis.start();
      history.replaceState(null, '', location.pathname + location.search);
      const opener = pwFrom && pwFrom.querySelector ? pwFrom.querySelector('[data-open]') : null;
      const onClosed = pwOnClosed;
      pwOpen = null; pwFrom = null; pwOnClosed = null;
      if (after) after(); else if (opener) opener.focus({ preventScroll: true });
      // lo schermo diviso torna com'era (e rimette il focus sulla sua metà)
      if (onClosed) onClosed();
    },
  });
}
$$('[data-open]').forEach((btn) => btn.addEventListener('click', () => {
  if (btn.classList.contains('half')) splitOpen(btn);
  else openWin(btn.dataset.open, $('.bottle__img'));
}));
$$('.pw').forEach((dlg) => {
  dlg.querySelector('.pw__close').addEventListener('click', () => closeWin());
  // Esc: chiusura animata al posto di quella istantanea del browser
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeWin(); });
});
// "Da bere così": chiude la scheda e porta il cocktail al centro della ruota
$$('.pw__chip').forEach((chip) => chip.addEventListener('click', () => {
  const i = +chip.dataset.drink;
  closeWin(() => {
    const y = stDrinks.start + (stDrinks.end - stDrinks.start) * (i / (DN - 1));
    if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
  });
}));
// link diretto: #gin-mare o #gin-mare-capri apre la scheda dopo il caricamento
const pwHash = location.hash.slice(1);
if (pwHash === 'gin-mare' || pwHash === 'gin-mare-capri') window.addEventListener('load', () => setTimeout(() => openWin(pwHash, null), 1400), { once: true });

/* ----------------------------------------------------------- 6 · FINALE */
const stEnd = ScrollTrigger.create({ trigger: '.end', start: 'top bottom', end: 'bottom bottom' });
const stHero = ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom bottom' });
const stCoast = ScrollTrigger.create({ trigger: '.coast', start: 'top bottom', end: 'bottom top' });
const stCapri = ScrollTrigger.create({ trigger: '.capri', start: 'top bottom', end: 'bottom top' });

/* ===================================================== SCENA THREE.JS */
// generatore pseudo-casuale con seme: le figure sono sempre uguali
function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// foglia: u lungo la nervatura (0-1), v di traverso (-1..1); base, direzione, larghezza, curvatura
function leafPoint(R, base, ang, len, wid, curl, tilt = 0) {
  const u = Math.pow(R(), 0.85);
  const vein = R() < 0.12;
  const v = vein ? 0 : (R() * 2 - 1);
  const w = Math.pow(Math.sin(Math.PI * Math.min(u, 0.999)), 0.8) * (1 - 0.35 * u) * wid;
  const along = u * len;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const x = base[0] + ca * along - sa * v * w;
  const y = base[1] + sa * along + ca * v * w;
  const z = base[2] + curl * (v * v) * w - 0.2 * Math.sin(Math.PI * u) * len * 0.15 + tilt * v * w;
  return [x, y, z];
}

function ellipsoidPoint(R, c, r) {
  const th = R() * Math.PI * 2, ph = Math.acos(2 * R() - 1);
  return [c[0] + r[0] * Math.sin(ph) * Math.cos(th), c[1] + r[1] * Math.cos(ph), c[2] + r[2] * Math.sin(ph) * Math.sin(th)];
}

function makeShapes(N) {
  const shapes = Array.from({ length: 8 }, () => new Float32Array(N * 3));
  const put = (arr, i, p) => { arr[i * 3] = p[0]; arr[i * 3 + 1] = p[1]; arr[i * 3 + 2] = p[2]; };
  const R = rng(7);

  // 0 e 7 · il mare: superficie di punti
  for (let i = 0; i < N; i++) {
    const p = [(R() - 0.5) * 16, -1.35, -6 + R() * 10];
    put(shapes[0], i, p);
    put(shapes[7], i, [(R() - 0.5) * 16, -1.35, -6 + R() * 10]);
  }

  // 1 · oliva Arbequina: tre frutti piccoli e tondi su un rametto con foglie strette e argentate
  const olives = [[[0, -0.5, 0.2], [0.62, 0.72, 0.62]], [[0.95, 0.15, -0.1], [0.55, 0.64, 0.55]], [[-0.85, 0.3, -0.25], [0.5, 0.6, 0.5]]];
  for (let i = 0; i < N; i++) {
    const r = R();
    let p;
    if (r < 0.66) { const o = olives[i % 3]; p = ellipsoidPoint(R, o[0], o[1]); }
    else if (r < 0.74) { // piccioli verso il ramo
      const o = olives[i % 3]; const t = R();
      p = [o[0][0] * (1 - t) + (0.1 * (i % 3) - 0.1) * t, o[0][1] + o[1][1] + t * (1.6 - o[0][1] - o[1][1]), o[0][2] * (1 - t)];
    } else if (r < 0.8) { // ramo
      const t = R(); p = [-2 + 4 * t, 1.65 + Math.sin(t * 3) * 0.12, 0];
    } else { // foglie lanceolate
      const k = i % 3;
      const base = [[-1.3, 1.7, 0], [0.6, 1.75, 0], [1.6, 1.6, 0.1]][k];
      const ang = [2.4, 0.5, -0.6][k];
      p = leafPoint(R, base, ang, 1.7, 0.22, 0.12);
    }
    put(shapes[1], i, p);
  }

  // 2 · basilico: una grande foglia ovale e lucida, concava, più una seconda foglia e il gambo
  for (let i = 0; i < N; i++) {
    const r = R();
    let p;
    if (r < 0.74) p = leafPoint(R, [-0.2, -2.0, 0], Math.PI / 2 - 0.25, 3.8, 1.55, 0.45, 0.15);
    else if (r < 0.95) p = leafPoint(R, [-0.1, -1.7, -0.3], Math.PI / 2 + 0.75, 2.3, 0.9, 0.35);
    else { const t = R(); p = [-0.25 + 0.05 * t, -2.6 + 0.7 * t, 0]; }
    put(shapes[2], i, p);
  }

  // 3 · timo: stelo sottile ramificato, foglioline appaiate, fiori chiari in cima
  const thymeStem = (t, b) => { // b: 0 stelo principale, 1-3 rami
    const bx = [0, -0.9, 0.95, -0.4][b], by = [-2.2, -0.6, -0.1, 0.7][b], len = [4.4, 2.0, 1.9, 1.4][b], ang = [Math.PI / 2 - 0.08, 2.2, 0.75, 2.0][b];
    return [bx + Math.cos(ang) * len * t + Math.sin(t * 4 + b) * 0.08, by + Math.sin(ang) * len * t, Math.sin(t * 3 + b) * 0.1];
  };
  for (let i = 0; i < N; i++) {
    const r = R();
    const b = i % 4;
    let p;
    if (r < 0.14) p = thymeStem(R(), b);
    else if (r < 0.8) { // foglioline
      const t = Math.floor(R() * 9) / 9 + 0.06;
      const s = thymeStem(t, b);
      const side = R() < 0.5 ? -1 : 1;
      p = ellipsoidPoint(R, [s[0] + side * 0.17, s[1] + 0.05, s[2]], [0.13, 0.07, 0.05]);
    } else { // fiori in cima
      const s = thymeStem(1, b);
      p = ellipsoidPoint(R, [s[0], s[1] + 0.12, s[2]], [0.26, 0.24, 0.24]);
    }
    put(shapes[3], i, p);
  }

  // 4 · rosmarino: stelo legnoso e aghi fitti che si aprono verso l'alto
  for (let i = 0; i < N; i++) {
    const r = R();
    let p;
    const stem = (t) => [Math.sin(t * 2.4) * 0.25 - 0.1, -2.4 + 4.8 * t, Math.cos(t * 2) * 0.1];
    if (r < 0.1) p = stem(R());
    else if (r < 0.95) {
      const t = Math.floor(R() * 34) / 34;
      const s = stem(t);
      const a = (Math.floor(R() * 6) / 6) * Math.PI * 2 + t * 9;
      const k = R();
      const len = 0.62 * (1 - 0.45 * t);
      p = [s[0] + Math.cos(a) * len * k, s[1] + 0.32 * len * k, s[2] + Math.sin(a) * len * k * 0.7];
    } else { // fiorellini azzurri
      const t = 0.35 + R() * 0.55; const s = stem(t);
      p = ellipsoidPoint(R, [s[0] + 0.3, s[1], s[2] + 0.2], [0.09, 0.09, 0.09]);
    }
    put(shapes[4], i, p);
  }

  // 5 · quattro colonne di vapore: ogni botanica distillata da sola
  const cols = [-1.95, -0.65, 0.65, 1.95];
  for (let i = 0; i < N; i++) {
    const c = i % 4;
    const a = R() * Math.PI * 2, rr = 0.06 + R() * 0.22;
    put(shapes[5], i, [cols[c] + Math.cos(a) * rr, -2.3 + R() * 4.6, Math.sin(a) * rr]);
  }

  // 6 · la goccia
  for (let i = 0; i < N; i++) put(shapes[6], i, dropPoint(R(), R() * Math.PI * 2));
  return shapes;
}

// profilo a goccia: a=0 punta in alto, a=π base tonda
const DROP_S = 1.25, DROP_Y = 1.45;
function dropXY(a) { return [Math.sin(a) * Math.pow(Math.sin(a / 2), 1.15) * DROP_S, Math.cos(a) * DROP_Y - 0.1]; }
function dropPoint(r, th) {
  const a = Math.acos(1 - 2 * r);
  const [x, y] = dropXY(a);
  return [x * Math.cos(th), y, x * Math.sin(th)];
}

const C = (h) => new THREE.Color(h);
const BOT_COLS = [C('#b9c26f'), C('#77c77d'), C('#cdc1e3'), C('#86bfd6')];
const AMB = {
  abyss: C('#0b2233'), stone: C('#15120f'), brand: C('#19497b'),
  bot: [C('#0b2233'), C('#1a2413'), C('#0b2519'), C('#1f1a2a'), C('#0a1f2e')],
};

function buildScene() {
  const N = isMobile ? 4200 : 9500;
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, isMobile ? 11.5 : 9] });
  const { scene, camera, renderer } = stage;
  const canvas = renderer.domElement;
  canvas.style.opacity = '0';

  const shapes = makeShapes(N);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(shapes[0], 3));
  for (let k = 1; k < 8; k++) g.setAttribute(`s${k}`, new THREE.BufferAttribute(shapes[k], 3));
  const R = rng(99);
  const rand = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { rand[i * 4] = R(); rand[i * 4 + 1] = R(); rand[i * 4 + 2] = R(); rand[i * 4 + 3] = ((i % 4) + 0.5) / 4; }
  g.setAttribute('aRand', new THREE.BufferAttribute(rand, 4));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20);

  const uni = {
    uStage: { value: 0 }, uTime: { value: 0 }, uSize: { value: isMobile ? 52 : 46 },
    uPixel: { value: renderer.getPixelRatio() }, uOpacity: { value: 1 }, uTurb: { value: reducedMotion ? 0 : 0.85 },
    uRipple: { value: 0 }, uRippleAmp: { value: 0 }, uSun: { value: new THREE.Vector3(0.6, 0.6, 0.5).normalize() },
    uColors: { value: [C('#8cc3e3'), BOT_COLS[0], BOT_COLS[1], BOT_COLS[2], BOT_COLS[3], C('#ffffff'), C('#efe6cf'), C('#9ccbe8')] },
    uCols: { value: BOT_COLS },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute vec3 s1; attribute vec3 s2; attribute vec3 s3; attribute vec3 s4; attribute vec3 s5; attribute vec3 s6; attribute vec3 s7;
      attribute vec4 aRand;
      uniform float uStage, uTime, uSize, uPixel, uTurb, uRipple, uRippleAmp;
      uniform vec3 uSun; uniform vec3 uColors[8]; uniform vec3 uCols[4];
      varying vec3 vColor;
      float w(float k) { return clamp(1.0 - abs(uStage - k), 0.0, 1.0); }
      void main() {
        float w0 = w(0.), w1 = w(1.), w2 = w(2.), w3 = w(3.), w4 = w(4.), w5 = w(5.), w6 = w(6.), w7 = w(7.);
        vec3 p = position * w0 + s1 * w1 + s2 * w2 + s3 * w3 + s4 * w4 + s5 * w5 + s6 * w6 + s7 * w7;
        // il mare respira
        float sea = w0 + w7;
        p.y += sea * (sin(p.x * 0.9 + uTime * 0.8) * 0.12 + sin(p.z * 1.4 - uTime * 1.1) * 0.08);
        // l'anello che si allarga quando la goccia tocca l'acqua
        float d = length(p.xz);
        p.y += w7 * uRippleAmp * sin(d * 4.5 - uRipple * 5.0) * exp(-d * 0.35) * 0.32 * step(d, uRipple);
        // vapore: ogni colonna sale in loop
        float vy = fract(aRand.y + uTime * 0.07 + aRand.x * 0.2) * 4.6 - 2.3;
        p.y += w5 * (vy - s5.y);
        p.x += w5 * sin(uTime * 1.3 + aRand.z * 20.0 + vy * 2.0) * 0.05 * (vy + 2.3);
        // turbolenza solo a metà di ogni morph
        float f = fract(uStage);
        float turb = sin(3.14159 * f) * uTurb;
        p += turb * vec3(sin(uTime * 0.9 + aRand.x * 50.0), cos(uTime * 0.8 + aRand.y * 50.0), sin(uTime * 0.7 + aRand.z * 50.0)) * (0.35 + aRand.x);
        p += 0.018 * vec3(sin(uTime * 1.7 + aRand.x * 30.0), cos(uTime * 1.3 + aRand.y * 30.0), 0.0);
        int ci = int(aRand.w * 4.0);
        vec3 cc = ci == 0 ? uCols[0] : ci == 1 ? uCols[1] : ci == 2 ? uCols[2] : uCols[3];
        vec3 col = uColors[0] * w0 + uColors[1] * w1 + uColors[2] * w2 + uColors[3] * w3 + uColors[4] * w4 + cc * w5 + uColors[6] * w6 + uColors[7] * w7;
        col *= 0.75 + aRand.z * 0.5;
        // luce dinamica: il "sole" gira con lo scroll
        vec3 n = normalize(p + vec3(0.0, 0.001, 0.0));
        col *= 0.72 + 1.1 * pow(max(dot(n, uSun), 0.0), 1.4);
        col += vec3(0.95, 0.78, 0.48) * step(0.988, aRand.x) * 0.9;
        vColor = col;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * uPixel * (0.5 + aRand.z * 0.9) / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity; varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor, a * uOpacity);
      }`,
  });
  const points = new THREE.Points(g, mat);
  const rig = new THREE.Group();
  rig.add(points);
  scene.add(rig);

  // la goccia liquida: rifrazione finta, fresnel, le quattro tinte che si fondono
  const prof = [];
  for (let i = 0; i <= 64; i++) { const [x, y] = dropXY((i / 64) * Math.PI); prof.push(new THREE.Vector2(Math.max(x, 0.0001), y)); }
  const dropMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uMix: { value: 1 }, uOpacity: { value: 0 }, uCols: { value: BOT_COLS }, uLight: { value: new THREE.Vector3(-0.6, 0.8, 0.7) } },
    vertexShader: /* glsl */`
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = normalize(-mv.xyz); vP = position;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uMix, uOpacity; uniform vec3 uCols[4]; uniform vec3 uLight;
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        vec3 n = normalize(vN); vec3 v = normalize(vV);
        float fr = pow(1.0 - max(dot(n, v), 0.0), 2.2);
        float s1 = sin(vP.y * 3.0 + uTime * 0.8 + sin(vP.x * 4.0 + uTime) * 1.2) * 0.5 + 0.5;
        float s2 = sin(vP.x * 3.5 - uTime * 0.6 + vP.z * 2.0) * 0.5 + 0.5;
        vec3 inner = mix(mix(uCols[0], uCols[1], s1), mix(uCols[2], uCols[3], s2), s1 * s2);
        vec3 base = mix(vec3(0.6, 0.8, 0.9), inner, uMix);
        vec3 r = reflect(-v, n);
        vec3 env = mix(vec3(0.04, 0.14, 0.22), vec3(0.98, 0.84, 0.58), smoothstep(-0.2, 0.8, r.y));
        float spec = pow(max(dot(reflect(-normalize(uLight), n), v), 0.0), 40.0);
        vec3 col = base * 0.5 + env * fr * 0.95 + spec * vec3(1.0, 0.95, 0.85) * 1.5;
        gl_FragColor = vec4(col, clamp((0.38 + 0.62 * fr + spec) * uOpacity, 0.0, 1.0));
      }`,
  });
  const drop = new THREE.Mesh(new THREE.LatheGeometry(prof, isMobile ? 48 : 96), dropMat);
  drop.visible = false;
  rig.add(drop);

  // salsedine sospesa: secondo piano di profondità, più lento
  const dustN = isMobile ? 260 : 700;
  const dg = new THREE.BufferGeometry();
  const dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dp[i * 3] = (R() - 0.5) * 22; dp[i * 3 + 1] = (R() - 0.5) * 12; dp[i * 3 + 2] = -8 + R() * 10; }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.05, color: 0xe9c27a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  // stato animato (con inerzia)
  const s = { stage: 0, gx: 0, gy: 0, op: 0, drop: 0, fall: 0, mix: 1, sc: 1 };
  const amb = AMB.abyss.clone();
  const ambEl = $('.ambient');
  let lastAmb = '', lastOp = -1;
  const target = new THREE.Color();
  const lookAt = new THREE.Vector3();

  stage.onFrame((t, dt, ptr) => {
    uni.uTime.value = t;
    dropMat.uniforms.uTime.value = t;

    // dove siamo nella pagina
    const pH = stHero.progress, pB = stBot.progress, pC = stChapel.progress, pE = stEnd.progress, pBo = stBottle.progress;
    const inEnd = pE > 0, inBottle = pC >= 1 && pBo < 1 && !inEnd, inChapel = pC > 0 && pC < 1 && !inEnd;
    let stg, gx = 0, gy = 0, op = 0, dropT = 0, fall = 0, mixT = 1;
    if (inEnd) {
      stg = 6 + smooth(0.45, 0.7, pE);
      fall = smooth(0.55, 0.82, pE);
      dropT = 1 - smooth(0.82, 0.88, pE);
      mixT = 0;
      op = smooth(0.4, 0.52, pE);
    } else if (inBottle) {
      // la goccia si ritira mentre sale la bottiglia
      stg = 6;
      dropT = 1 - smooth(0.02, 0.14, pBo);
      mixT = 0;
      op = 1 - smooth(0.06, 0.16, pBo);
    } else if (inChapel) {
      stg = chapelStage(pC);
      dropT = smooth(0.7, 0.82, pC);
      mixT = 1 - smooth(0.82, 0.98, pC);
      op = 1;
    } else if (pB > 0) {
      stg = botStage(pB);
      gx = isMobile ? 0 : 2.15 * smooth(0, 0.12, pB);
      gy = isMobile ? 1.0 : 0;
      op = 1 - smooth(0.0, 0.3, stCoast.progress);
    } else {
      stg = 0;
      op = smooth(0.8, 0.98, pH);
    }
    if (stCoast.progress > 0.3 && !inChapel && !inBottle && !inEnd) op = 0;
    if (stCapri.progress > 0.25 && !inEnd) op = 0;

    const k = Math.min(1, dt * 6);
    s.stage += (stg - s.stage) * k;
    s.gx += (gx - s.gx) * k;
    s.gy += (gy - s.gy) * k;
    s.op += (op - s.op) * Math.min(1, dt * 8);
    s.drop += (dropT - s.drop) * k;
    s.fall += (fall - s.fall) * k;
    s.mix += (mixT - s.mix) * k;

    uni.uStage.value = s.stage;
    // colore pieno di fondo che segue il racconto (aggiornato anche a canvas spento)
    if (inEnd) target.copy(AMB.abyss);
    else if (inBottle) target.copy(AMB.brand);
    else if (inChapel || stCoast.progress > 0.5) target.copy(AMB.stone);
    else if (pB > 0) { const i = Math.max(0, Math.min(4, Math.round(s.stage))); target.copy(AMB.bot[i]); }
    else target.copy(AMB.abyss);
    amb.lerp(target, Math.min(1, dt * 3));
    const hex = amb.getHexString();
    if (hex !== lastAmb) { ambEl.style.backgroundColor = `#${hex}`; lastAmb = hex; }

    const opv = s.op < 0.01 ? 0 : s.op;
    if (Math.abs(opv - lastOp) > 0.004) { canvas.style.opacity = opv.toFixed(3); lastOp = opv; }
    if (opv === 0) return;

    // particelle meno presenti quando la goccia diventa liquida
    uni.uOpacity.value = 1 - s.drop * 0.65;
    rig.position.set(s.gx, s.gy, 0);
    rig.rotation.y = Math.sin(t * 0.25) * 0.35 + (s.stage > 4.5 && s.stage < 5.5 ? 0 : s.stage * 0.08) + ptr.sx * 0.25;
    rig.rotation.x = ptr.sy * 0.12;
    // su mobile le figure restano nella metà alta, sopra i testi; il mare torna a piena larghezza
    const scT = isMobile ? (s.stage < 0.5 || s.stage > 6.5 ? 1 : 0.58) : 1;
    s.sc += (scT - s.sc) * k;
    rig.scale.setScalar(s.sc);

    // goccia
    drop.visible = s.drop > 0.01;
    dropMat.uniforms.uOpacity.value = s.drop;
    dropMat.uniforms.uMix.value = s.mix;
    drop.position.y = THREE.MathUtils.lerp(0, -1.25, s.fall * s.fall);
    drop.scale.setScalar(1 - 0.6 * s.fall);
    drop.rotation.y = t * 0.4;
    drop.rotation.z = Math.sin(t * 0.7) * 0.05;

    // l'anello sul mare parte quando la goccia lo tocca
    const touch = inEnd ? smooth(0.8, 1.0, pE) : 0;
    uni.uRippleAmp.value = touch > 0 ? 1 : 0;
    uni.uRipple.value = touch * 9 + (touch > 0 ? Math.sin(t) * 0.05 : 0);

    // sole che ruota e cambia altezza con il racconto
    const a = 0.6 + s.stage * 0.75;
    uni.uSun.value.set(Math.cos(a), 0.55 + Math.sin(t * 0.3) * 0.15, Math.sin(a)).normalize();

    // camera: dolly e crane legati allo scroll, parallax col puntatore
    const sea = Math.max(0, 1 - Math.abs(s.stage - 0)) + Math.max(0, 1 - Math.abs(s.stage - 7));
    const baseZ = isMobile ? 11.5 : 9;
    camera.position.set(ptr.sx * 0.6, sea * 1.4 + ptr.sy * 0.35, baseZ - sea * 1.5 + (s.stage > 4.5 && s.stage < 5.5 ? 0.6 : 0));
    lookAt.set(s.gx * 0.15, -sea * 0.9 + s.gy * 0.3, 0);
    camera.lookAt(lookAt);

    dust.rotation.y = t * 0.015;
    dust.position.y = Math.sin(t * 0.2) * 0.2;
  });

  // testi legati allo stato delle particelle
  stage.onFrame(() => {
    if (stBot.progress > 0) {
      const st = stBot.progress >= 1 ? 4 : botStage(stBot.progress);
      setBotActive(st < 0.5 ? -1 : Math.min(3, Math.round(st) - 1));
    }
    const pC = stChapel.progress;
    chapelSteps[0].classList.toggle('is-active', pC > 0.02 && pC < 0.5);
    chapelSteps[1].classList.toggle('is-active', pC > 0.6 && pC < 0.97);
    chapelPhoto.classList.toggle('is-active', pC > 0.08 && pC < 0.94);
    const lab = smooth(0.18, 0.3, pC) * (1 - smooth(0.52, 0.6, pC));
    chapelLabels.style.opacity = lab.toFixed(3);
  });

  // spegni il render quando le sezioni video coprono tutto
  ScrollTrigger.create({ trigger: '.capri', start: 'top top', end: 'bottom 80%', onToggle: (self) => stage.setActive(!self.isActive) });
}

/* ---------------------------------------------------- fallback testi */
// senza WebGL i testi delle botaniche e della cappella seguono comunque lo scroll
function textOnlyDriver() {
  gsap.ticker.add(() => {
    const st = botStage(stBot.progress);
    if (stBot.progress > 0 && stBot.progress < 1) setBotActive(st < 0.5 ? 0 : Math.min(3, Math.round(st) - 1));
    const pC = stChapel.progress;
    chapelSteps[0].classList.toggle('is-active', pC < 0.5);
    chapelSteps[1].classList.toggle('is-active', pC >= 0.5);
    chapelPhoto.classList.toggle('is-active', pC > 0.08);
  });
}

if (webglAvailable()) buildScene(); else { noWebGLFallback(); textOnlyDriver(); }

/* ------------------------------------------------------------- intro */
gsap.set(['.hero__line--1', '.scroll-cue'], { opacity: 0, y: 24 });
boot([mediaReady(heroVideo)], {
  onReady: () => {
    const d = reducedMotion ? 0 : 1;
    gsap.timeline({ delay: 0.25 * d })
      .fromTo('.hero__media video', { scale: 1.18 }, { scale: 1, duration: 2.6 * d, ease: 'expo.out' }, 0)
      // il logo si scopre da sinistra, poi una lama di luce lo attraversa
      .fromTo('.hero__logo', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.6 * d, ease: 'expo.inOut' }, 0.1)
      .fromTo('.hero__shine', { xPercent: -110 }, { xPercent: 110, duration: 1.4 * d, ease: 'power2.inOut' }, 1.1)
      .to('.hero__line--1', { opacity: 1, y: 0, duration: 1 * d, ease: 'power3.out' }, 0.85)
      .to('.scroll-cue', { opacity: 1, y: 0, duration: 0.8 * d }, 1.2);
  },
});
