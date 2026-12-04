// Emanuele Esposito — Lato A / Lato B
// Sito flat: nessun WebGL. GSAP + ScrollTrigger + Lenis, si animano solo transform, opacity e clip-path inset.
// Effetti dal catalogo docs/gsap riscritti qui: 006 (paragrafi parola per parola), 046 (lettere mescolate),
// 011 (scroll orizzontale), 024 (marquee opposti).

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mq = window.matchMedia('(max-width: 860px)');
const isMobile = () => mq.matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const t = $(a.getAttribute('href'));
  if (!t) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(t); else t.scrollIntoView();
}));

/* ---------------- utilità di split ---------------- */
function splitChars(el) {
  const text = el.textContent;
  el.textContent = '';
  return [...text].map((ch) => {
    const s = document.createElement('span');
    s.className = 'c';
    s.textContent = ch === ' ' ? ' ' : ch;
    el.appendChild(s);
    return s;
  });
}
function splitWords(el) {
  // conserva i tag inline (em, strong) parola per parola
  const out = [];
  const walk = (node, wrapTag) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { el.appendChild(document.createTextNode(' ')); return; }
          const word = document.createElement('span');
          word.className = 'word';
          const inner = document.createElement(wrapTag || 'span');
          inner.textContent = w;
          if (wrapTag) inner.style.display = 'inline-block';
          word.appendChild(inner);
          el.appendChild(word);
          out.push(inner);
        });
      } else if (n.nodeType === 1) {
        walk(n, n.tagName.toLowerCase());
      }
    });
  };
  const clone = el.cloneNode(true);
  el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  el.textContent = '';
  walk(clone, null);
  return out;
}
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/* ---------------- tema della nav per sezione ---------------- */
// un solo calcolo per aggiornamento: la nav è scura sulle sezioni chiare (Lato A) e sul disco prima che diventi rosso
const lightEls = ['#bio', '#numbers', '#studio', '#tracks'].map((q) => document.querySelector(q));
let flipLight = false;
function paintTheme() {
  const y = 60;
  const light = flipLight || lightEls.some((el) => { const r = el.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
  document.body.classList.toggle('is-light', light);
}
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: paintTheme, onRefresh: paintTheme });

/* ---------------- 0. LOADER ---------------- */
const loader = $('.loader');
const loaderNum = $('.loader__num');
const loaderLine = $('.loader__line i');
const heroImg = $('.hero__img');

function waitImg(img) {
  return new Promise((r) => { if (img.complete && img.naturalWidth) r(); else { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); } });
}

/* ---------------- 1. HERO ---------------- */
const rows = $$('.hero__row');
const rowChars = rows.map((r) => splitChars(r));
const spectrum = $('.spectrum');
const nBars = isMobile() ? 36 : 72;
for (let i = 0; i < nBars; i++) spectrum.appendChild(document.createElement('i'));
const bars = $$('i', spectrum);

// stato iniziale dell'ingresso
gsap.set(rowChars.flat(), { yPercent: 105 });
gsap.set('.hero__figure', { yPercent: 18, autoAlpha: 0 });
gsap.set('.hero__grooves', { rotation: -40, autoAlpha: 0 });
gsap.set('.hero__meta > *', { autoAlpha: 0, y: 14 });
gsap.set('.grid-lines i', { scaleY: 0 });

function heroIntro() {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to('.grid-lines i', { scaleY: 1, duration: 1.4, stagger: 0.06, ease: 'power3.inOut' }, 0)
    .to(rowChars[0], { yPercent: 0, duration: 1.2, stagger: 0.045 }, 0.1)
    .to(rowChars[1], { yPercent: 0, duration: 1.2, stagger: { each: 0.045, from: 'end' } }, 0.2)
    .to('.hero__figure', { yPercent: 0, autoAlpha: 1, duration: 1.4 }, 0.25)
    .to('.hero__grooves', { rotation: 0, autoAlpha: 1, duration: 2, ease: 'power3.out' }, 0.3)
    .to('.hero__meta > *', { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.06, ease: 'power3.out' }, 0.7);
  return tl;
}

// scroll: il nome si apre, la foto arretra, la persiana diventa la pagina chiara
const shutterBars = $$('.shutter--paper i');
gsap.set(shutterBars, { scaleX: 0 });
const heroTl = gsap.timeline({
  scrollTrigger: { trigger: '#hero', start: 'top top', end: () => '+=' + window.innerHeight * 1.3, pin: '.hero__pin', scrub: true, anticipatePin: 1 },
});
heroTl
  .to('.hero__row--1', { xPercent: -14, ease: 'none', duration: 1 }, 0)
  .to('.hero__row--2', { xPercent: 14, ease: 'none', duration: 1 }, 0)
  .to('.hero__figure', { scale: 0.9, yPercent: 6, ease: 'none', duration: 1 }, 0)
  .to('.hero__grooves', { rotation: 160, ease: 'none', duration: 1.6 }, 0)
  .to('.hero__meta', { autoAlpha: 0, duration: 0.3 }, 0.35)
  .to(shutterBars, { scaleX: 1, duration: 0.55, ease: 'power2.inOut', stagger: 0.05 }, 0.9);

// spettro: barre guidate da un rumore lento + velocità di scroll
let vel = 0;
let heroOn = true;
ScrollTrigger.create({ trigger: '#hero', start: 'top bottom', end: () => '+=' + window.innerHeight * 2.3, onToggle: (s) => { heroOn = s.isActive; } });
ScrollTrigger.create({ onUpdate: (s) => { vel = Math.min(1, Math.abs(s.getVelocity()) / 3000); } });
let pulse = 0;
if (!reduced) {
  const seeds = bars.map(() => Math.random() * 10);
  gsap.ticker.add((time) => {
    pulse = Math.max(vel, pulse * 0.94);
    vel *= 0.9;
    if (!heroOn) return;
    // "cassa" a 2 Hz circa: il battito dà ritmo anche da fermi
    const kick = Math.pow(Math.max(0, Math.sin(time * Math.PI * 4.13)), 8) * 0.35;
    for (let i = 0; i < bars.length; i++) {
      const env = 0.55 + 0.45 * Math.sin(i / bars.length * Math.PI);
      const n = 0.5 + 0.5 * Math.sin(time * (1.3 + (i % 5) * 0.37) + seeds[i]) * Math.sin(time * 0.7 + seeds[i] * 2);
      const v = Math.min(1, 0.08 + env * (n * 0.45 + kick + pulse * 0.9));
      bars[i].style.transform = `scaleY(${v.toFixed(3)})`;
    }
  });
}

/* ---------------- 2. BIO (gsap 006) ---------------- */
const paras = $$('.bio__p');
const paraWords = paras.map((p) => splitWords(p));
gsap.set(paraWords.flat(), { yPercent: 105 });
const bioCounter = $('.bio__counter b');
const bioTl = gsap.timeline({
  scrollTrigger: {
    trigger: '#bio', start: 'top top', end: () => '+=' + window.innerHeight * 2.4, pin: '.bio__pin', scrub: 0.6,
    onUpdate: (s) => { bioCounter.textContent = Math.min(3, 1 + Math.floor(s.progress * 2.999)); },
  },
});
bioTl.to(paraWords[0], { yPercent: 0, duration: 1, stagger: 0.06, ease: 'power3.out' }, 0);
let at = 1.8;
for (let i = 0; i < paras.length - 1; i++) {
  bioTl.to(paraWords[i], { yPercent: -105, duration: 0.8, stagger: 0.03, ease: 'power3.in' }, at)
    .to(paraWords[i + 1], { yPercent: 0, duration: 1, stagger: 0.06, ease: 'power3.out' }, at + 0.7);
  at += 2.4;
}
bioTl.to({}, { duration: 0.8 });
gsap.fromTo('.bio__rule i', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '#bio', start: 'top top', end: () => '+=' + window.innerHeight * 2.4, scrub: true } });

/* ---------------- 3. NUMERI ---------------- */
$$('.odo').forEach((odo) => {
  const target = odo.dataset.odo;
  odo.setAttribute('aria-label', target);
  [...target].forEach((d, k) => {
    const col = document.createElement('span');
    col.className = 'odo__col';
    col.setAttribute('aria-hidden', 'true');
    const loops = 2 + k; // le colonne a destra girano di più, come un contatore
    const seq = [];
    for (let l = 0; l < loops; l++) for (let n = 0; n < 10; n++) seq.push(n);
    seq.push(+d);
    seq.forEach((n) => { const s = document.createElement('span'); s.textContent = n; col.appendChild(s); });
    odo.appendChild(col);
    col.dataset.steps = seq.length;
  });
});
$$('.num').forEach((num) => {
  const rule = $('.num__rule i', num);
  const cols = $$('.odo__col', num);
  const words = $$('.num__w, .num__amp', num);
  const st = { trigger: num, start: 'top 82%', toggleActions: 'play none none reverse' };
  gsap.to(rule, { scaleX: 1, duration: 1.2, ease: 'power3.inOut', scrollTrigger: st });
  cols.forEach((col, k) => {
    const steps = +col.dataset.steps;
    gsap.fromTo(col, { yPercent: 0 }, { yPercent: -100 * (steps - 1) / steps, duration: 1.6 + k * 0.25, ease: 'power4.inOut', scrollTrigger: st });
  });
  if (words.length) gsap.from(words, { yPercent: 100, autoAlpha: 0, duration: 1, stagger: 0.12, ease: 'expo.out', scrollTrigger: st });
  gsap.from($('.num__cap', num), { autoAlpha: 0, x: 20, duration: 0.9, ease: 'power3.out', scrollTrigger: st });
});
gsap.to('.num__rule--end i', { scaleX: 1, duration: 1.2, ease: 'power3.inOut', scrollTrigger: { trigger: '.num__rule--end', start: 'top 92%' } });

/* ---------------- 4. STUDIO (gsap 046 + fader) ---------------- */
const roles = ['Autore', 'Compositore', 'Produttore', 'Sound engineer'];
const wordBox = $('.studio__word');
wordBox.style.position = 'relative';
const roleLetters = roles.map((r, i) => {
  const wd = document.createElement('span');
  wd.className = 'wd';
  if (i > 0) Object.assign(wd.style, { position: 'absolute', left: 0, top: 0 });
  const letters = [];
  [...r].forEach((ch) => {
    const lt = document.createElement('span');
    lt.className = 'lt';
    const inner = document.createElement('span');
    inner.textContent = ch === ' ' ? ' ' : ch;
    lt.appendChild(inner);
    wd.appendChild(lt);
    letters.push(inner);
  });
  wordBox.appendChild(wd);
  return letters;
});
gsap.set(roleLetters.flat(), { yPercent: 110 });
const strips = $$('.strip');
const knobs = $$('.strip__knob');
const knobY = (k) => () => -(knobs[k].parentElement.clientHeight - knobs[k].clientHeight) * 0.82;
const studioTl = gsap.timeline({
  scrollTrigger: { trigger: '#studio', start: 'top top', end: () => '+=' + window.innerHeight * 2.6, pin: '.studio__pin', scrub: 0.6, invalidateOnRefresh: true },
});
roles.forEach((r, i) => {
  const t = i * 2;
  studioTl.to(shuffle(roleLetters[i]), { yPercent: 0, duration: 0.6, stagger: 0.05, ease: 'power4.out' }, t)
    .to(knobs[i], { y: knobY(i), duration: 1, ease: 'power2.inOut' }, t)
    .call(() => strips.forEach((s, k) => s.classList.toggle('is-on', k <= i)), null, t + 0.01);
  if (i < roles.length - 1) studioTl.to(shuffle(roleLetters[i]), { yPercent: -110, duration: 0.5, stagger: 0.035, ease: 'power3.in' }, t + 1.5);
});
studioTl.to({}, { duration: 0.6 });
// i fader tornano "spenti" se si risale prima della sezione
ScrollTrigger.create({ trigger: '#studio', start: 'top top', onLeaveBack: () => strips.forEach((s) => s.classList.remove('is-on')) });
// foto su piani diversi (parallax a 3 livelli: testo fermo, foto A lenta, foto B veloce)
gsap.fromTo('.studio__photo--a', { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', ease: 'power3.inOut', scrollTrigger: { trigger: '#studio', start: 'top 70%', end: 'top top', scrub: true } });
gsap.fromTo('.studio__photo--a img', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#studio', start: 'top bottom', end: 'top top', scrub: true } });
gsap.fromTo('.studio__photo--a', { y: 0 }, { y: () => -window.innerHeight * 0.12, ease: 'none', scrollTrigger: { trigger: '#studio', start: 'top top', end: () => '+=' + window.innerHeight * 2.6, scrub: true, invalidateOnRefresh: true } });
gsap.fromTo('.studio__photo--b', { clipPath: 'inset(100% 0 0 0)', y: () => window.innerHeight * 0.2 }, { clipPath: 'inset(0% 0 0 0)', y: () => -window.innerHeight * 0.2, ease: 'none', scrollTrigger: { trigger: '#studio', start: 'top top', end: () => '+=' + window.innerHeight * 2.6, scrub: true, invalidateOnRefresh: true } });

/* ---------------- 5. TRACCE ---------------- */
function lineReveal(el) {
  // titoli su più righe: ogni riga sale da una maschera
  const lines = el.innerHTML.split(/<br\s*\/?>/i);
  el.innerHTML = lines.map((l) => `<span class="ln" style="display:block;overflow:hidden"><span style="display:block">${l}</span></span>`).join('');
  gsap.from($$('.ln > span', el), { yPercent: 105, duration: 1.2, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
}
$$('[data-lines]').forEach(lineReveal);

const tlRows = $$('.tl__row');
gsap.set($$('.tl__rule'), { scaleX: 0 });
gsap.set(tlRows.map((r) => $$('a > span:not(.tl__rule):not(.tl__fill)', r)).flat(), { autoAlpha: 0, y: 16 });
ScrollTrigger.batch(tlRows, {
  start: 'top 92%',
  once: true,
  onEnter: (batch) => batch.forEach((row, i) => {
    gsap.to($('.tl__rule', row), { scaleX: 1, duration: 1, delay: i * 0.06, ease: 'power3.inOut' });
    gsap.to($$('a > span:not(.tl__rule):not(.tl__fill)', row), { autoAlpha: 1, y: 0, duration: 0.8, delay: 0.2 + i * 0.06, stagger: 0.04, ease: 'power3.out' });
  }),
});
// il disco gira con lo scroll e accelera con la velocità
const disc = $('.label-disc');
let discRot = 0;
gsap.ticker.add(() => {
  if (reduced) return;
  discRot += 0.25 + pulse * 6;
  disc.style.transform = `rotate(${discRot.toFixed(2)}deg)`;
});

/* ---------------- 6. GIRO DEL DISCO ---------------- */
const flipPin = $('.flip__pin');
const inkShutter = document.createElement('div');
inkShutter.className = 'shutter shutter--ink';
inkShutter.setAttribute('aria-hidden', 'true');
for (let i = 0; i < 10; i++) inkShutter.appendChild(document.createElement('i'));
flipPin.appendChild(inkShutter);
gsap.set($$('i', inkShutter), { scaleX: 0, background: '#050203' });
const flipB = $$('.flip__b span');
gsap.set(flipB, { yPercent: 110 });
const discScale = () => {
  const d = $('.flip__disc').clientWidth * 0.48; // diametro dell'etichetta rossa
  return (Math.hypot(window.innerWidth, window.innerHeight) / d) * 1.08;
};
const flipTl = gsap.timeline({
  scrollTrigger: {
    trigger: '#flip', start: 'top top', end: () => '+=' + window.innerHeight * 2.4, pin: flipPin, scrub: 0.6, invalidateOnRefresh: true,
    onUpdate: (s) => { flipLight = s.isActive && s.progress < 0.5; paintTheme(); },
    onToggle: (s) => { flipLight = s.isActive && s.progress < 0.5; paintTheme(); },
  },
});
flipTl
  .fromTo('.flip__disc', { scale: 0.2, rotation: -180 }, { scale: 1, rotation: 0, duration: 1, ease: 'power3.out' }, 0)
  .from('.flip__line', { yPercent: 60, autoAlpha: 0, duration: 0.8, stagger: 0.15, ease: 'power3.out' }, 0.15)
  .fromTo('.flip__disc', { rotation: 0 }, { rotation: 360, duration: 2.6, ease: 'none', immediateRender: false }, 1)
  .fromTo('.flip__line:first-child', { xPercent: 0, autoAlpha: 1 }, { xPercent: -120, autoAlpha: 0, duration: 0.9, ease: 'power2.in', immediateRender: false }, 2.4)
  .fromTo('.flip__line:last-child', { xPercent: 0, autoAlpha: 1 }, { xPercent: 120, autoAlpha: 0, duration: 0.9, ease: 'power2.in', immediateRender: false }, 2.4)
  .to('.flip__hint', { autoAlpha: 0, duration: 0.4 }, 2.4)
  .to('.flip__hole', { autoAlpha: 0, duration: 0.2 }, 3)
  .fromTo('.flip__disc', { scale: 1 }, { scale: discScale, duration: 1.2, ease: 'power3.in', immediateRender: false }, 3)
  .set('.flip__b', { autoAlpha: 1 }, 4.1)
  .to(flipB, { yPercent: 0, duration: 0.8, stagger: 0.12, ease: 'expo.out' }, 4.15)
  .fromTo(flipB, { yPercent: 0 }, { yPercent: -110, duration: 0.6, stagger: 0.08, ease: 'power3.in', immediateRender: false }, 5.5)
  .to($$('i', inkShutter), { scaleX: 1, duration: 0.7, stagger: 0.04, ease: 'power2.inOut' }, 5.7);

/* ---------------- 7. CLUB: scrub della slow motion ---------------- */
const video = $('.club__video');
const tc = $('.club__tc');
const caps = $$('.club__cap');
const clubLen = () => window.innerHeight * 3;
const scrub = { t: 0 };
let clubOn = false;
const clubTl = gsap.timeline({
  scrollTrigger: {
    trigger: '#club', start: 'top top', end: () => '+=' + clubLen(), pin: '.club__pin', scrub: true, invalidateOnRefresh: true,
    onToggle: (s) => { clubOn = s.isActive; },
  },
});
clubTl
  .fromTo('.club__frame', { clipPath: 'inset(49.6% 0 49.6% 0)' }, { clipPath: 'inset(0% 0 0% 0)', duration: 1, ease: 'power3.inOut' }, 0)
  .from('.club__corner', { autoAlpha: 0, scale: 0.4, duration: 0.4 }, 0.7)
  .fromTo('.marquee--1 span', { xPercent: 0 }, { xPercent: -50, duration: 6, ease: 'none' }, 0)
  .fromTo('.marquee--2 span', { xPercent: -50 }, { xPercent: 0, duration: 6, ease: 'none' }, 0)
  .to(scrub, { t: 1, duration: 5.4, ease: 'none' }, 0.6)
  .to('.club__frame', { scale: 1.08, duration: 5, ease: 'none' }, 1);
caps.forEach((c, i) => {
  const t = 0.8 + i * 1.3;
  clubTl.fromTo(c, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' }, t);
  if (i < caps.length - 1) clubTl.to(c, { autoAlpha: 0, y: -30, duration: 0.35, ease: 'power3.in' }, t + 1);
});
// un seek per frame al massimo, mai mentre il video sta già cercando
ScrollTrigger.create({ trigger: '#club', start: 'top 250%', once: true, onEnter: () => { video.preload = 'auto'; video.load(); } });
gsap.ticker.add(() => {
  if (!clubOn || !video.duration || video.seeking || video.readyState < 2) return;
  const target = scrub.t * (video.duration - 0.05);
  if (Math.abs(video.currentTime - target) > 1 / 30) video.currentTime = target;
  const sec = Math.floor(target * 4); // slow motion ×4: tempo "reale" del set
  tc.textContent = `00:${String(sec % 60).padStart(2, '0')}`;
});

/* ---------------- 8. MONDO: scroll orizzontale (gsap 011) ---------------- */
const track = $('.world__track');
const names = $('.world__names');
const clips = $$('.clip');
const count = $('.world__count b');
const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
const worldST = { trigger: '#world', start: 'top top', end: () => '+=' + dist(), scrub: true, invalidateOnRefresh: true };
const worldMove = gsap.to(track, {
  x: () => -dist(), ease: 'none',
  scrollTrigger: {
    ...worldST, pin: '.world__pin',
    onUpdate: (s) => { count.textContent = String(Math.min(clips.length, 1 + Math.floor(s.progress * clips.length))).padStart(2, '0'); },
  },
});
gsap.fromTo(names, { x: 0 }, { x: () => -(names.scrollWidth - window.innerWidth) * 0.55, ease: 'none', scrollTrigger: { ...worldST } });
gsap.fromTo('.ruler__mark', { x: 0 }, { x: () => $('.ruler').clientWidth - 2, ease: 'none', scrollTrigger: { ...worldST } });
// ogni clip: si apre da una linea e parte solo quando è a schermo
clips.forEach((clip) => {
  const v = $('video', clip);
  const media = $('.clip__media', clip);
  gsap.fromTo(media, { clipPath: 'inset(0 0 100% 0)' }, {
    clipPath: 'inset(0 0 0% 0)', ease: 'power3.out',
    scrollTrigger: { trigger: clip, containerAnimation: worldTween(), start: 'left 100%', end: 'left 55%', scrub: true },
  });
  ScrollTrigger.create({
    trigger: clip, containerAnimation: worldTween(), start: 'left 140%', end: 'right -40%',
    onToggle: (s) => {
      if (s.isActive) { if (v.preload !== 'auto') v.preload = 'auto'; if (!reduced) v.play().catch(() => {}); } else v.pause();
    },
  });
});
function worldTween() { return worldMove; }

/* ---------------- 9. BOOKING ---------------- */
gsap.fromTo('.booking__photo', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: '.booking__photo', start: 'top 85%' } });
gsap.fromTo('.booking__photo img', { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.booking__photo', start: 'top bottom', end: 'bottom top', scrub: true } });
const giant = $$('.booking__giant span').map((s) => splitChars(s));
gsap.from(giant.flat(), { yPercent: 100, duration: 1.1, stagger: 0.03, ease: 'expo.out', scrollTrigger: { trigger: '.booking__giant', start: 'top 92%' } });
gsap.from('.socials li', { autoAlpha: 0, y: 20, duration: 0.8, stagger: 0.06, ease: 'power3.out', scrollTrigger: { trigger: '.socials', start: 'top 92%' } });
gsap.from('.booking__cta .btn', { autoAlpha: 0, y: 20, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.booking__cta', start: 'top 92%' } });
gsap.from('.tracks__cta > *', { autoAlpha: 0, y: 20, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.tracks__cta', start: 'top 92%' } });

// il nome finale riempie esattamente la larghezza
const giantEl = $('.booking__giant');
function fitGiant() {
  giantEl.style.fontSize = '';
  const avail = giantEl.clientWidth;
  const need = giantEl.scrollWidth;
  if (!isMobile() && need > avail) giantEl.style.fontSize = (parseFloat(getComputedStyle(giantEl).fontSize) * avail / need * 0.99) + 'px';
}
document.fonts && document.fonts.ready.then(fitGiant);
window.addEventListener('resize', fitGiant);

/* ---------------- fader, indicatore Lato A/B ---------------- */
const knob = $('.fader__knob');
const rail = $('.fader__rail');
const navSide = $('.nav__side');
const navDot = $('.nav__track i');
const navTrack = $('.nav__track');
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate: (s) => {
    const p = s.progress;
    if (isMobile()) gsap.set(knob, { scaleX: p, y: 0 });
    else gsap.set(knob, { y: p * (rail.clientHeight), scaleX: 1 });
    gsap.set(navDot, { x: p * navTrack.clientWidth - 4 });
  },
});
ScrollTrigger.create({
  trigger: '#club', start: 'top 50%', endTrigger: 'html', end: 'bottom bottom',
  onToggle: (s) => { navSide.classList.toggle('is-b', s.isActive); navSide.classList.toggle('is-a', !s.isActive); },
});
navSide.classList.add('is-a');

/* ---------------- microinterazioni ---------------- */
// crocino a tutta pagina con coordinate (solo puntatore fine)
if (finePointer && !isMobile()) {
  const mk = (cls) => { const d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); document.body.appendChild(d); return d; };
  const xl = mk('xh xh--x'); const yl = mk('xh xh--y'); const dot = mk('xh-dot'); const tag = mk('xh-tag');
  const q = (el, p, d = 0.25) => gsap.quickTo(el, p, { duration: d, ease: 'power3' });
  const xlY = q(xl, 'y'); const ylX = q(yl, 'x'); const dX = q(dot, 'x', 0.18); const dY = q(dot, 'y', 0.18); const tX = q(tag, 'x'); const tY = q(tag, 'y');
  window.addEventListener('pointermove', (e) => {
    document.documentElement.classList.add('has-xh');
    xlY(e.clientY); ylX(e.clientX); dX(e.clientX); dY(e.clientY); tX(e.clientX + 14); tY(e.clientY + 14);
    tag.textContent = `${String(Math.round(e.clientX)).padStart(4, '0')} · ${String(Math.round(e.clientY)).padStart(4, '0')}`;
  }, { passive: true });
  document.addEventListener('pointerleave', () => document.documentElement.classList.remove('has-xh'));
  $$('a, button').forEach((el) => {
    el.addEventListener('pointerenter', () => dot.classList.add('is-hover'));
    el.addEventListener('pointerleave', () => dot.classList.remove('is-hover'));
  });
  // pulsanti magnetici
  $$('[data-magnetic]').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      mx((e.clientX - r.left - r.width / 2) * 0.25); my((e.clientY - r.top - r.height / 2) * 0.35);
    });
    el.addEventListener('pointerleave', () => { mx(0); my(0); });
  });
  // la foto della hero segue appena il puntatore (terzo piano di profondità)
  const fx = gsap.quickTo('.hero__img', 'x', { duration: 1, ease: 'power3' });
  const gx = gsap.quickTo('.hero__grooves', 'x', { duration: 1.4, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { const k = e.clientX / window.innerWidth - 0.5; fx(k * -14); gx(k * 30); }, { passive: true });
}

/* ---------------- avvio ---------------- */
function start() {
  ScrollTrigger.refresh();
  const tl = gsap.timeline();
  if (reduced) {
    gsap.set(loader, { autoAlpha: 0 });
    loader.remove();
    heroIntro().progress(1);
    return;
  }
  tl.to($$('.loader__shutter i'), { scaleY: 1, duration: 0.6, stagger: 0.04, ease: 'power3.inOut', background: '#e3241b' })
    .set('.loader > :not(.loader__shutter)', { autoAlpha: 0 })
    .set(loader, { background: 'transparent' })
    .to($$('.loader__shutter i'), { scaleY: 0, transformOrigin: 'bottom', duration: 0.7, stagger: 0.04, ease: 'power3.inOut' })
    .add(heroIntro(), '-=0.6')
    .add(() => { loader.remove(); if (lenis) lenis.start(); }, '-=1.2');
}

const minTime = new Promise((r) => setTimeout(r, reduced ? 0 : 1100));
const critical = [document.fonts ? document.fonts.ready : Promise.resolve(), waitImg(heroImg)];
const prog = { v: 0 };
let loaded = 0;
critical.forEach((p) => p.finally(() => { loaded++; gsap.to(prog, { v: loaded / critical.length, duration: 0.6, ease: 'power2.out' }); }));
gsap.ticker.add(function tick() {
  const v = Math.round(prog.v * 100);
  loaderNum.textContent = String(v).padStart(3, '0');
  loaderLine.style.transform = `scaleX(${prog.v})`;
  if (!document.body.contains(loader)) gsap.ticker.remove(tick);
});
Promise.race([Promise.allSettled([...critical, minTime]), new Promise((r) => setTimeout(r, 6000))]).then(() => {
  gsap.to(prog, { v: 1, duration: 0.3, onComplete: start });
});

window.addEventListener('load', () => ScrollTrigger.refresh());
mq.addEventListener('change', () => ScrollTrigger.refresh());
