// Jaked — MORE THAN SKIN
// Regia del sito: un solo renderer WebGL, cinque mondi collegati da match cut, scene 3D caricate con import()
// quando ci si avvicina, navigazione commerciale sempre disponibile.
import { smoothScroll, customCursor } from './_shared/engine/core.js';
import { createGL, webglOK, isMobile, isTouch, reducedMotion } from './lib/gl.js';
import { videoChain } from './lib/video.js';
import { lang, onLang, initLang, initOverlays, initSearch, initStores, storeLabel, initSound, sound, cart, toast, setLenis } from './components/ui.js';
import { mountStoreMap } from './components/storemap.js';
import { createLoader, task } from './components/loader.js';
import { worlds, stores } from './data/content.js';

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ph = (p, a, b) => clamp((p - a) / (b - a));

const GL = webglOK();
if (!GL) document.documentElement.classList.add('no-webgl');
if (reducedMotion) document.documentElement.classList.add('reduced');
if (isTouch) document.documentElement.classList.add('touch');

const lenis = smoothScroll();
setLenis(lenis);
lenis && lenis.stop && lenis.stop(); // lo scroll parte con l'ingresso
customCursor();
initLang();
initOverlays();
cart.load();
const storeMap = mountStoreMap({ box: $('.stores__map'), stores, reduced: reducedMotion, label: storeLabel });
initStores(storeMap);
initSound();

// ---------------------------------------------------------------------------
// motore WebGL condiviso
const gl = GL ? createGL($('#gl')) : null;
const scenes = { hero: null, jlab: null, show: null, endu: null };
const pending = { product: null, universe: null };

// ---------------------------------------------------------------------------
// 01 — MORE THAN SKIN
const skin = $('#skin');
const heroChain = videoChain($$('.skin__video'), { weights: [0.38, 0.44, 0.18] });
let heroReady; const heroMounted = new Promise((r) => { heroReady = r; });
if (!GL) heroReady();
const introFX = { v: 1 };
heroChain.preloadFirst();
if (GL) {
  import('./scenes/hero.js').then(({ mountHero }) => {
    scenes.hero = mountHero(gl, { section: skin, chain: heroChain });
    // quando il primo fotogramma è pronto il video lo disegna il WebGL (match cut, maschere, rifrazione)
    const v0 = heroChain.videos[0];
    const glOn = () => document.documentElement.classList.add('gl-video');
    if (v0.readyState >= 2) glOn(); else v0.addEventListener('loadeddata', glOn, { once: true });
    scenes.hero.setProgress(heroST ? heroST.progress : 0);
    scenes.hero.setIntro(introFX.v);
    heroReady();
    introDone.then(() => document.fonts.ready).then(() => scenes.hero.enableTitle());
  });
}

const heroLen = isMobile ? 360 : 520;
const heroTl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
heroTl
  .to('.skin__tag, .skin__cta', { autoAlpha: 0, y: -30, duration: 0.1 }, 0.02)
  .to('.skin__cue', { autoAlpha: 0, duration: 0.05 }, 0)
  // la frase entra sott'acqua, resta ferma e leggibile, poi esce tutta insieme prima del passaggio al tessuto (0.93)
  .fromTo('.skin__phase-l > span', { yPercent: 125 }, { yPercent: 0, duration: 0.07, stagger: 0.025, ease: 'power3.out' }, 0.62)
  .fromTo('.skin__phase', { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -36, duration: 0.06, ease: 'power1.in', immediateRender: false }, 0.79)
  .to('.skip-shop', { autoAlpha: 0, duration: 0.05 }, 0.9)
  .set({}, {}, 1); // durata esatta 1: le posizioni coincidono con l'avanzamento del pin
// senza WebGL il titolo HTML fa da solo la separazione in piani
if (!GL) {
  heroTl.to('.skin__line[data-depth="0.6"]', { xPercent: 20, autoAlpha: 0, duration: 0.3 }, 0)
    .to('.skin__line[data-depth="1"]', { xPercent: 35, autoAlpha: 0, duration: 0.3 }, 0)
    .to('.skin__line[data-depth="1.5"]', { xPercent: 55, autoAlpha: 0, duration: 0.3 }, 0);
}
const seqFill = $('.seq__fill'), seqT = $('.seq__t');
const heroST = ScrollTrigger.create({
  trigger: skin, pin: true, start: 'top top', end: `+=${heroLen}%`, scrub: true, anticipatePin: 1,
  onUpdate(self) {
    const p = self.progress;
    heroChain.set(p);
    heroTl.progress(p);
    scenes.hero && scenes.hero.setProgress(p);
    seqFill.style.transform = `scaleX(${p})`;
    seqT.textContent = (p * heroChain.total()).toFixed(1).padStart(4, '0');
  },
});

// ---------------------------------------------------------------------------
// 02 — J-LAB
const jlabSec = $('#jlab');
const jlabST = ScrollTrigger.create({
  trigger: jlabSec, pin: true, start: 'top top', end: `+=${isMobile ? 420 : 620}%`, scrub: true,
  onUpdate(self) {
    scenes.jlab && scenes.jlab.setProgress(self.progress);
    // il titolo introduce la sezione, poi lascia la scena al prodotto e al tessuto (resta solo l'occhiello);
    // l'interfaccia delle fasi entra solo dopo, così su mobile (stesso punto dello schermo) non si sovrappongono
    jlabSec.style.setProperty('--hf', (1 - ph(self.progress, 0.09, 0.12)).toFixed(3));
    jlabSec.style.setProperty('--uf', ph(self.progress, 0.12, 0.145).toFixed(3));
    jlabPhaseUI(self.progress);
  },
});
// fasi A-E: limiti nella sequenza pinnata (gli stessi di scenes/jlab.js), barra che si riempie, titolo grande
const JLAB_PH = [0.1, 0.3, 0.42, 0.6, 0.76, 0.98];
const phLis = $$('.jlab__phases li'), phNow = $$('.jlab__now-i'), phNotes = $$('.jlab__notes .note');
let phCur = -1;
function jlabPhaseUI(p) {
  let cur = 0;
  phLis.forEach((li, i) => {
    const f = ph(p, JLAB_PH[i], JLAB_PH[i + 1]);
    li.style.setProperty('--f', f.toFixed(3));
    li.classList.toggle('is-done', f >= 1);
    if (p >= JLAB_PH[i]) cur = i;
  });
  if (cur === phCur) return;
  phCur = cur;
  phLis.forEach((li, i) => { li.classList.toggle('is-on', i === cur); li.querySelector('button').setAttribute('aria-current', i === cur ? 'step' : 'false'); });
  phNow.forEach((el, i) => el.classList.toggle('is-on', i === cur));
  phNotes.forEach((el, i) => el.classList.toggle('is-on', i === cur));
}
jlabPhaseUI(0);
phLis.forEach((li, i) => li.querySelector('button').addEventListener('click', () => {
  // porta a metà della fase, dove la scena la mostra meglio
  const at = (JLAB_PH[i] + JLAB_PH[i + 1]) / 2;
  const y = jlabST.start + (jlabST.end - jlabST.start) * at;
  if (lenis && lenis.scrollTo) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
}));
gsap.fromTo('.jlab__head > *', { yPercent: 60, autoAlpha: 0 }, {
  yPercent: 0, autoAlpha: 1, stagger: 0.08, ease: 'power3.out',
  scrollTrigger: { trigger: jlabSec, start: 'top 70%', end: 'top 10%', scrub: true },
});
$('[data-lab="enter"]').addEventListener('click', () => scenes.jlab && scenes.jlab.enter(lenis));
$('[data-lab="exit"]').addEventListener('click', () => scenes.jlab && scenes.jlab.exit(lenis));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.documentElement.classList.contains('is-lab')) scenes.jlab.exit(lenis); });

// ---------------------------------------------------------------------------
// 03 — SHOWROOM
const showSec = $('#showroom'), showPin = showSec.querySelector('.show__pin');
const showST = ScrollTrigger.create({
  trigger: showSec, pin: true, start: 'top top', end: `+=${isMobile ? 60 : 90}%`, scrub: true,
  onUpdate(self) {
    scenes.show && scenes.show.setExit(ph(self.progress, 0.35, 1));
    // con il WebGL l'interfaccia esce con la discesa della camera nel pavimento: niente testi fantasma sopra il mare
    if (GL) { const ui = ph(self.progress, 0.4, 0.62); showPin.style.opacity = (1 - ui).toFixed(3); showPin.style.visibility = ui >= 1 ? 'hidden' : ''; }
  },
});
const showEntryST = ScrollTrigger.create({
  trigger: showSec, start: 'top bottom', end: 'top top', scrub: true,
  // il prodotto si ricompone mentre il costume del J-LAB si sfila (setOut nel ticker): le due dissolvenze si sovrappongono
  onUpdate(self) { scenes.show && scenes.show.setEntry(1 - ph(self.progress, 0.12, 0.7)); },
});

// ---------------------------------------------------------------------------
// 04 — BEYOND THE POOL
const enduSec = $('#endurance');
const enduChain = videoChain($$('.endu__video'), { weights: [1, 1, 1] });
const enduTl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
enduTl
  // i titoli entrano in maschera ed escono interi (dissolvenza + salita), mai a fette
  .fromTo('.endu__t--1 .ln > span', { yPercent: 125 }, { yPercent: 0, stagger: 0.025, duration: 0.07, ease: 'power3.out' }, 0.04)
  .fromTo('.endu__t--1', { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -50, duration: 0.05, ease: 'power1.in', immediateRender: false }, 0.27)
  .fromTo('.endu__t--2', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.03 }, 0.36)
  .fromTo('.endu__track', { xPercent: 10 }, { xPercent: -45, duration: 0.3 }, 0.34)
  .to('.endu__t--2', { autoAlpha: 0, duration: 0.03 }, 0.62)
  .fromTo('.endu__t--3 .ln > span', { yPercent: 125 }, { yPercent: 0, stagger: 0.025, duration: 0.07, ease: 'power3.out' }, 0.68)
  .fromTo('.endu__t--3', { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -50, duration: 0.05, ease: 'power1.in', immediateRender: false }, 0.84)
  .fromTo('.endu__lede', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.08)
  .to('.endu__lede', { autoAlpha: 0, duration: 0.04 }, 0.3)
  .fromTo('.worlds', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, 0.9)
  .fromTo('.worlds__title', { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.05 }, 0.9)
  .fromTo('.world', { yPercent: 30, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, stagger: 0.015, duration: 0.05 }, 0.92)
  .fromTo('.worlds__quote', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, 0.96)
  .set({}, {}, 1);
const chapters = $$('.endu__chapters span');
const slot = () => $('.world[data-world="endurance"] .world__img');
let enduP = 0;
const enduST = ScrollTrigger.create({
  trigger: enduSec, pin: true, start: 'top top', end: `+=${isMobile ? 380 : 560}%`, scrub: true,
  onUpdate(self) {
    enduP = self.progress;
    enduTl.progress(enduP);
    const r = scenes.endu ? scenes.endu.setProgress(Math.min(1, enduP / 0.9)) : null;
    if (!scenes.endu) enduChain.set(Math.min(1, enduP / 0.9));
    const seg = r ? r.seg : Math.floor(Math.min(0.99, enduP / 0.9) * 3) * 2;
    chapters.forEach((c, i) => c.classList.toggle('is-on', Math.round(seg / 2) === i));
    enduSec.classList.toggle('is-worlds', enduP > 0.9);
  },
});
// convergenza: selezione di un mondo
$$('.world').forEach((b) => b.addEventListener('click', () => {
  const k = b.dataset.world, panel = $('#world-panel');
  const was = b.getAttribute('aria-expanded') === 'true';
  $$('.world').forEach((x) => x.setAttribute('aria-expanded', 'false'));
  if (was) { panel.hidden = true; return; }
  b.setAttribute('aria-expanded', 'true');
  panel.querySelector('.world-panel__k').textContent = worlds[k].k;
  panel.querySelector('.world-panel__t').textContent = worlds[k].t[lang()];
  panel.hidden = false;
  gsap.fromTo(panel, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.7, ease: 'expo.out' });
}));

// ---------------------------------------------------------------------------
// 05 — ICON: un atleta alla volta. Il nome si compone lettera per lettera, poi la persona entra nel suo posto
// della foto di gruppo; chi è già stato presentato resta in penombra. Alla fine i quattro insieme, in piena luce.
// Ordine dal più avanti al più indietro (Carolina, Domenico, Giulio, Fabio): chi entra dopo ha le parti nascoste
// già coperte da chi è in scena, quindi le figure ritagliate dalla foto di gruppo non mostrano mai tagli.
const iconSec = $('#icon');
const names = $$('.icon__name'), people = $$('.icon__p'), roll = $('.icon__roll');
names.forEach((n) => n.querySelectorAll('.icon__first, .icon__last').forEach((w) => {
  w.innerHTML = [...w.textContent].map((c) => '<span class="ch">' + c + '</span>').join('');
}));
gsap.set(names.slice(1), { autoAlpha: 0 });
gsap.set(people, { autoAlpha: 0, filter: 'brightness(1) saturate(1)' });
const iconTl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
names.forEach((n, i) => {
  const chs = n.querySelectorAll('.ch'), tag = n.querySelector('.icon__n'), at = i;
  const charsIn = [{ yPercent: 70, autoAlpha: 0, scaleY: 1.6, transformOrigin: '50% 100%' },
    { yPercent: 0, autoAlpha: 1, scaleY: 1, stagger: { amount: 0.26 }, ease: 'power3.out' }];
  if (i === 0) {
    // il primo nome si compone mentre la sezione sale: all'aggancio è già lì e la persona entra subito
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: iconSec, start: 'top 70%', end: 'top top', scrub: true } })
      .fromTo(tag, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.2 }, 0)
      .fromTo(chs, charsIn[0], { ...charsIn[1], duration: 0.4 }, 0.05);
  } else {
    iconTl.set(n, { autoAlpha: 1 }, at)
      .fromTo(tag, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.12 }, at)
      .fromTo(chs, charsIn[0], { ...charsIn[1], duration: 0.16 }, at + 0.02);
  }
  // la persona entra quando il nome è quasi composto
  iconTl.fromTo(people[i], { autoAlpha: 0, yPercent: 4, clipPath: 'inset(100% 0% 0% 0%)' },
    { autoAlpha: 1, yPercent: 0, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.3, ease: 'power2.out' }, i === 0 ? 0.02 : at + 0.28);
  // chi era già in scena va in penombra
  if (i > 0) iconTl.to(people.slice(0, i), { filter: 'brightness(0.3) saturate(0.35)', duration: 0.25 }, at + 0.28);
  // il nome si scompone prima che arrivi il successivo
  iconTl.to(chs, { yPercent: -60, autoAlpha: 0, duration: 0.1, stagger: { amount: 0.1 }, ease: 'power2.in' }, at + 0.8)
    .to(tag, { autoAlpha: 0, duration: 0.08 }, at + 0.82)
    .set(n, { autoAlpha: 0 }, at + 0.99);
});
// finale: i quattro insieme in piena luce e l'elenco dei nomi
iconTl.to(people, { filter: 'brightness(1) saturate(1)', duration: 0.3 }, 4)
  .fromTo('.icon__team', { scale: 1 }, { scale: 1.04, transformOrigin: '50% 100%', duration: 0.5 }, 4)
  .fromTo(roll, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, 4.02)
  .fromTo([...roll.children], { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.2, stagger: 0.06, ease: 'power3.out' }, 4.04)
  .set({}, {}, 4.7);
ScrollTrigger.create({
  trigger: iconSec, pin: true, start: 'top top', end: '+=' + (isMobile ? 380 : 470) + '%', scrub: true,
  onUpdate(self) { iconTl.progress(self.progress); },
});
gsap.fromTo('.icon__bg img', { yPercent: -8, scale: 1.2 }, { yPercent: 8, scale: 1.1, ease: 'none', scrollTrigger: { trigger: iconSec, start: 'top bottom', end: 'bottom top', scrub: true } });
// parallasse controllata col puntatore su tre piani (proprietà CSS translate, separata dal transform di GSAP)
if (!isTouch && !reducedMotion) {
  const layers = $$('#icon [data-depth]').map((el) => ({ el, d: parseFloat(el.dataset.depth) }));
  const st = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => { st.tx = (e.clientX / innerWidth - 0.5); st.ty = (e.clientY / innerHeight - 0.5); }, { passive: true });
  gsap.ticker.add(() => {
    if (st.tx === undefined) return;
    st.x += (st.tx - st.x) * 0.06; st.y += (st.ty - st.y) * 0.06;
    layers.forEach(({ el, d }) => { el.style.translate = `${(-st.x * 34 * d).toFixed(2)}px ${(-st.y * 20 * d).toFixed(2)}px`; });
  });
}

// ---------------------------------------------------------------------------
// JAKED EXPERIENCE
const expImgs = $$('.exp__ph');
$$('.exp__item').forEach((li) => {
  const on = () => { $$('.exp__item').forEach((x) => x.classList.toggle('is-on', x === li)); expImgs.forEach((f, i) => f.classList.toggle('is-lit', i === +li.dataset.img)); };
  li.addEventListener('mouseenter', on);
  li.tabIndex = 0; li.addEventListener('focus', on);
});
gsap.from('.exp__item', { xPercent: -12, autoAlpha: 0, stagger: 0.06, ease: 'power3.out', duration: 0.9, scrollTrigger: { trigger: '.exp__list', start: 'top 80%' } });
expImgs.forEach((f, i) => {
  gsap.fromTo(f, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.2, ease: 'expo.inOut', delay: i * 0.08, scrollTrigger: { trigger: '.exp__photos', start: 'top 85%' } });
  gsap.fromTo(f.querySelector('img'), { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
});
gsap.from('.exp__h em', { backgroundSize: '0% 2px', stagger: 0.15, duration: 1, ease: 'power2.out', scrollTrigger: { trigger: '.exp__h', start: 'top 80%' } });

// ---------------------------------------------------------------------------
// ICON → SHOP: la tipografia monumentale si ricompone nel titolo commerciale
const rc = $$('.rc');
gsap.timeline({ scrollTrigger: { trigger: '.shop', start: 'top bottom', end: 'top 15%', scrub: true } })
  .fromTo(rc, { xPercent: (i) => [-30, 20, -10][i], scale: 1.25 }, { xPercent: 0, scale: 1, ease: 'none' }, 0)
  .fromTo('.shop__head, .cats', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, ease: 'none' }, 0.55);
gsap.from('.cat', { yPercent: 40, autoAlpha: 0, stagger: 0.05, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.cats', start: 'top 85%' } });

// ---------------------------------------------------------------------------
// STORE LOCATOR: l'Italia si compone di particelle mentre la mappa entra (scrub), il titolo sale dal basso,
// le righe della lista entrano a cascata. Con reduced motion la mappa è già composta.
if (storeMap) {
  ScrollTrigger.create({
    trigger: '.stores__map', start: 'top 88%', end: isMobile ? 'top 12%' : 'top 8%', scrub: 0.7,
    onUpdate: (self) => storeMap.setProgress(self.progress),
  });
}
gsap.timeline({ scrollTrigger: { trigger: '.stores', start: 'top 85%', end: 'top 25%', scrub: 0.6 } })
  .fromTo('.stores__title', { yPercent: 40, autoAlpha: 0, clipPath: 'inset(0 0 100% 0)' }, { yPercent: 0, autoAlpha: 1, clipPath: 'inset(0 0 0% 0)', ease: 'power2.out' }, 0)
  .fromTo('.stores__sub, .stores__search, .stores__filters', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.08, ease: 'power2.out' }, 0.25);
ScrollTrigger.batch('.store', {
  start: 'top 92%',
  onEnter: (els) => gsap.fromTo(els, { x: -40, autoAlpha: 0 }, { x: 0, autoAlpha: 1, stagger: 0.05, duration: 0.7, ease: 'power3.out', overwrite: true }),
});

// ---------------------------------------------------------------------------
// CONTATTI: il pannello chiaro si apre fino a tutto schermo sopra al navy dello store locator; le lettere
// del titolo cadono in ordine casuale e si posano (effetto 027 random_letter_drop, riscritto qui);
// "MORE THAN SKIN." nasce a contorno e si riempie d'arancio lettera per lettera, da sinistra; poi la griglia: filetto che si
// disegna, etichette, testi e pulsante.
const cTitle = $('.contacts__title');
cTitle.innerHTML = cTitle.innerHTML.split(/<br\s*\/?>/i).map((ln) => {
  const em = /<em>/i.test(ln);
  const txt = ln.replace(/<\/?em>/gi, '').trim();
  // lettere raggruppate per parola: si va a capo solo tra le parole
  const chars = txt.split(' ').map((w) => '<span class="cw">' + [...w].map((c) => '<span class="ch">' + c + '</span>').join('') + '</span>').join(' ');
  return '<span class="ct-l"><span class="ct-in">' + (em ? '<em>' + chars + '</em>' : chars) + '</span></span>';
}).join('');
cTitle.setAttribute('aria-label', 'More than a website. More than a product. More than skin.');
$$('.ct-l', cTitle).forEach((l) => l.setAttribute('aria-hidden', 'true'));
if (!reducedMotion) {
  const cSec = $('.contacts');
  gsap.fromTo(cSec, {
    '--bt': () => cSec.offsetHeight * (isMobile ? 0.05 : 0.12) + 'px', '--bx': () => cSec.offsetWidth * (isMobile ? 0.03 : 0.07) + 'px',
  }, {
    '--bt': '0px', '--bx': '0px', ease: 'none',
    scrollTrigger: { trigger: cSec, start: 'top bottom', end: 'top 35%', scrub: true, invalidateOnRefresh: true },
  });
  gsap.timeline({ scrollTrigger: { trigger: cTitle, start: 'top 92%', end: isMobile ? 'top 35%' : 'top 40%', scrub: 0.6 } })
    .fromTo($$('.ct-l:not(:last-child) .ch', cTitle), { yPercent: -140, rotate: () => gsap.utils.random(-28, 28), autoAlpha: 0 },
      { yPercent: 0, rotate: 0, autoAlpha: 1, ease: 'back.out(1.6)', duration: 0.35, stagger: { each: 0.012, from: 'random' } }, 0)
    .fromTo($$('.ct-l:last-child .ch', cTitle), { yPercent: 120, autoAlpha: 0 },
      { yPercent: 0, autoAlpha: 1, ease: 'power3.out', duration: 0.25, stagger: 0.02 }, 0.45)
    .fromTo($$('.ct-l:last-child .ch', cTitle), { color: 'rgba(224, 90, 0, 0)' }, { color: 'rgba(224, 90, 0, 1)', ease: 'none', duration: 0.06, stagger: 0.02 }, 0.68);
}
gsap.timeline({ scrollTrigger: { trigger: '.contacts__grid', start: 'top 88%' } })
  .fromTo('.contacts__grid > div', { '--rule': 0 }, { '--rule': 1, duration: 1, ease: 'expo.inOut', stagger: 0.12 }, 0)
  .fromTo('.contacts__grid .contacts__k, .contacts__grid p:not(.contacts__k), .contacts__grid .btn', { y: 28, autoAlpha: 0 },
    { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', stagger: 0.07 }, 0.25);

// ---------------------------------------------------------------------------
// attivazione delle scene e caricamento dinamico (un solo renderer, mai scene nascoste che girano)
const loading = {};
function load(name) {
  if (!GL || loading[name]) return;
  loading[name] = true;
  if (name === 'jlab') import('./scenes/jlab.js').then(({ mountJLab }) => { scenes.jlab = mountJLab(gl, { section: jlabSec, lang }); scenes.jlab.setProgress(jlabST.progress); });
  if (name === 'show') import('./scenes/showroom.js').then(({ mountShowroom }) => {
    scenes.show = mountShowroom(gl, { section: showSec, lang, cart, toast, setTone: tone });
    scenes.show.init();
    // la scena può arrivare dopo che lo scroll ha già superato l'ingresso (link diretti, salti): allinea lo stato
    scenes.show.setEntry(1 - ph(showEntryST.progress, 0.12, 0.7));
    scenes.show.setExit(ph(showST.progress, 0.35, 1));
    if (pending.universe) scenes.show.setUniverse(pending.universe);
    if (pending.product) scenes.show.select(pending.product);
  });
  if (name === 'endu') import('./scenes/endurance.js').then(({ mountEndurance }) => { scenes.endu = mountEndurance(gl, { section: enduSec, chain: enduChain }); document.documentElement.classList.add('gl-endu'); scenes.endu.setProgress(Math.min(1, enduP / 0.9)); });
}
if (!GL) {
  // senza WebGL lo showroom resta un configuratore completo, con le fotografie ufficiali
  import('./components/showroom-static.js').then(({ mountStaticShowroom }) => {
    scenes.show = mountStaticShowroom({ section: showSec, lang, cart, toast });
    if (pending.universe) scenes.show.setUniverse(pending.universe);
    if (pending.product) scenes.show.select(pending.product);
  });
}
if (GL) {
  // le scene si caricano mentre l'utente è ancora nella sezione precedente
  ScrollTrigger.create({ trigger: skin, start: 'top top', end: '+=40%', onLeave: () => load('jlab') });
  setTimeout(() => load('jlab'), 2500);
  ScrollTrigger.create({ trigger: jlabSec, start: 'top top', onEnter: () => { load('show'); }, });
  ScrollTrigger.create({ trigger: showSec, start: 'top 150%', onEnter: () => { load('show'); load('endu'); enduChain.videos[0].preload = 'auto'; } });
}

const rectFrom = (el) => {
  const r = el.getBoundingClientRect();
  return { x0: r.left / innerWidth, x1: r.right / innerWidth, y0: 1 - r.bottom / innerHeight, y1: 1 - r.top / innerHeight };
};
gsap.ticker.add(() => {
  if (!GL) return;
  const y = window.scrollY, H = innerHeight;
  const heroEnd = heroST.end;
  if (scenes.hero) scenes.hero.layer.active = y < heroEnd + 2;
  if (scenes.jlab) {
    scenes.jlab.setActive((y > heroST.start + (heroEnd - heroST.start) * 0.9) && y < jlabST.end + H * 0.95);
    scenes.jlab.setOut(clamp((y - jlabST.end) / (H * 0.5)));
  }
  if (scenes.show) scenes.show.setActive(y > jlabST.end - H * 0.1 && y < showST.end + H * 0.95);
  // fondale fisso dietro il canvas: colore dell'ambiente e nome monumentale del prodotto
  const sc = y >= heroEnd - H * 0.05 && y < jlabST.end - H * 0.2 ? 'jlab' : (y >= jlabST.end - H * 0.2 && y < showST.end + H * 0.5 ? 'show' : '');
  if (document.documentElement.dataset.scene !== sc) document.documentElement.dataset.scene = sc;
  if (scenes.endu) {
    // il mare compare mentre la camera dello showroom scende nel pavimento riflettente: la superficie diventa il mare
    const dive = ph(showST.progress, 0.55, 0.82);
    const on = (dive > 0 || y > showST.end) && y < enduST.end + H;
    scenes.endu.uniforms.uFade.value = y > showST.end ? 1 : dive;
    scenes.endu.setActive(on);
    if (on) {
      const top = enduSec.getBoundingClientRect().top;
      const u = scenes.endu.uniforms.uRect.value;
      // ingresso: il mare sale dal basso seguendo il bordo della sezione, con l'increspatura dello specchio
      const enter = clamp(1 - top / H);
      const veil = ph(enter, 0.85, 1);
      enduSec.style.setProperty('--in', (veil * veil).toFixed(3));
      scenes.endu.setRipple(Math.pow(1 - clamp(enduP / 0.08), 1.5) * (enduP < 0.08 ? 1 : 0) + (1 - enter) * 0.8, scenes.show ? scenes.show.state.variant?.env.accent : null);
      // uscita: rallenta, bicromia e chiusura nel riquadro editoriale della card "Endurance"
      const o = ph(enduP, 0.86, 0.95);
      const s = rectFrom(slot());
      const ease = o * o * (3 - 2 * o);
      if (top > 0) u.set(0, 0, 1, 1);
      else u.set(s.x0 * ease, s.y0 * ease, 1 + (s.x1 - 1) * ease, 1 + (s.y1 - 1) * ease);
      scenes.endu.uniforms.uDuo.value = ease * 0.85;
    }
  }
});

// ---------------------------------------------------------------------------
// header che cambia tono, corsie laterali, collegamenti commerciali
const hdr = $('.hdr');
const areas = [
  { el: skin, st: heroST, lane: 1 }, { el: jlabSec, st: jlabST, lane: 2 }, { el: showSec, st: showST, lane: 3 },
  { el: enduSec, st: enduST, lane: 4 }, { el: iconSec, st: null, lane: 5 },
];
const lanes = $$('.lane');
const toneSecs = $$('main > section, .foot');
function tone() {
  const probe = 36;
  const s = toneSecs.find((el) => { const r = el.getBoundingClientRect(); return r.top <= probe && r.bottom > probe; });
  const tn = s ? s.dataset.tone : 'dark';
  if (hdr.dataset.tone !== tn) hdr.dataset.tone = tn;
  document.documentElement.dataset.tone = tn;
}
gsap.ticker.add(() => {
  tone();
  const mid = innerHeight * 0.5;
  let active = 0;
  areas.forEach((a, i) => { const r = a.el.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) active = i + 1; });
  if (window.scrollY > iconSec.offsetTop + iconSec.offsetHeight * 0.9 && active === 0) active = 6;
  lanes.forEach((l, i) => {
    const on = i + 1 === active;
    l.classList.toggle('is-on', on);
    if (on) { l.setAttribute('aria-current', 'true'); } else l.removeAttribute('aria-current');
    const a = areas[i];
    const pr = a.st ? a.st.progress : clamp(1 - (a.el.getBoundingClientRect().bottom) / (a.el.offsetHeight + innerHeight));
    l.style.setProperty('--fill', i + 1 < active ? 1 : on ? pr : 0);
  });
  $('.lanes').classList.toggle('is-hidden', active === 0 || active === 6);
});

// link che portano allo showroom con un universo o un prodotto preciso
function goShowroom(u, p) {
  if (scenes.show) { if (u) scenes.show.setUniverse(u); if (p) scenes.show.select(p); }
  else { pending.universe = u || pending.universe; pending.product = p || pending.product; load('show'); }
}
$$('[data-universe]').forEach((a) => {
  if (a.closest('.universe')) return;
  a.addEventListener('click', () => goShowroom(a.dataset.universe, null));
});
$$('[data-product]').forEach((a) => a.addEventListener('click', () => goShowroom(null, a.dataset.product)));
initSearch((id) => goShowroom(null, id), (u) => goShowroom(u, null));

// navigazione: le ancore usano la posizione di inizio dei pin (dove la sezione è davvero leggibile)
const anchorY = { '#skin': () => 0, '#jlab': () => jlabST.start + (jlabST.end - jlabST.start) * 0.13, '#showroom': () => showST.start, '#endurance': () => enduST.start, '#icon': () => iconSec.getBoundingClientRect().top + window.scrollY };
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const h = a.getAttribute('href');
  if (h === '#main' || h === '#') return;
  e.preventDefault(); e.stopImmediatePropagation();
  const y = anchorY[h] ? anchorY[h]() : (document.querySelector(h)?.getBoundingClientRect().top || 0) + window.scrollY;
  if (lenis) lenis.scrollTo(y, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
  const target = document.querySelector(h);
  if (target) setTimeout(() => { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }, reducedMotion ? 50 : 1300);
}, true);

// pulsanti magnetici
if (!isTouch && !reducedMotion) {
  $$('[data-magnetic]').forEach((b) => {
    const xTo = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' }), yTo = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.25); yTo((e.clientY - r.top - r.height / 2) * 0.3); });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

// lingua: i testi generati da JS si aggiornano
onLang(() => { scenes.show && scenes.show.relabel(); scenes.jlab && scenes.jlab.labelHotspots(); cart.render(); });

// ---------------------------------------------------------------------------
// ingresso: loader con progresso reale → scelta audio → il sipario sale a onda e la scena "rompe la superficie"
let introResolve;
const introDone = new Promise((r) => { introResolve = r; });
document.documentElement.classList.add('is-ready');
const music = task.fetch('media/music.mp3', 1);
sound.prime(music.data);
const posterImg = new Image(); posterImg.src = 'media/hero-a-poster.jpg';
const loader = createLoader({
  tasks: [
    task.promise(document.fonts.ready, 1),
    task.promise(posterImg.decode ? posterImg.decode().catch(() => {}) : null, 0.5),
    task.video(heroChain.videos[0], 3),
    task.promise(heroMounted, 1.5),
    music,
  ],
});

// stato iniziale: tutto pronto a entrare, nascosto dietro il loader
const introEls = {
  lines: '.skin__line > span', tag: '.skin__tag', cta: '.skin__cta .btn', hdr: '.hdr > *',
  lanes: '.lane', cue: '.skin__cue, .seq, .skip-shop',
};
if (!reducedMotion) {
  gsap.set(introEls.lines, { yPercent: 110 });
  gsap.set([introEls.tag, introEls.cta, introEls.cue], { autoAlpha: 0, y: 18 });
  gsap.set(introEls.hdr, { autoAlpha: 0, y: -14 });
  gsap.set(introEls.lanes, { autoAlpha: 0, x: -24 });
  gsap.set('.skin__media', { scale: 1.18 });
} else introFX.v = 0;

loader.choice.then((withSound) => {
  if (withSound) { sound.set(true); setTimeout(() => sound.splash(), 380); }
  const out = loader.exit(reducedMotion);
  const tl = gsap.timeline({ onComplete: () => { lenis && lenis.start && lenis.start(); introResolve(); } });
  tl.add(out, 0);
  if (reducedMotion) return;
  const T = loader.auto ? 0 : 0.55; // momento in cui il sipario scopre la scena
  tl.to(introFX, { v: 0, duration: 2.6, ease: 'power2.out', onUpdate: () => scenes.hero && scenes.hero.setIntro(introFX.v) }, T)
    .to('.skin__media', { scale: 1, duration: 2.6, ease: 'expo.out' }, T)
    .to(introEls.lines, { yPercent: 0, duration: 1.3, stagger: 0.1, ease: 'expo.out' }, T + 0.35)
    .fromTo('.skin__line--accent > span', { scale: 1.25, transformOrigin: '0% 100%' }, { scale: 1, duration: 1.6, ease: 'expo.out' }, T + 0.55)
    .to(introEls.hdr, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.05, ease: 'power3.out' }, T + 0.6)
    .to(introEls.lanes, { autoAlpha: 1, x: 0, duration: 0.9, stagger: 0.07, ease: 'expo.out' }, T + 0.8)
    .to(introEls.tag, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' }, T + 0.9)
    .to(introEls.cta, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }, T + 1.0)
    .to(introEls.cue, { autoAlpha: 1, y: 0, duration: 0.9 }, T + 1.3);
});
window.addEventListener('load', () => ScrollTrigger.refresh());
