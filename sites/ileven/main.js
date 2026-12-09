// Ileven — regia della homepage.
// Lo scroll guida un unico stato (`state.s`) che il campo di particelle (js/field.js) legge a ogni frame:
// 0 caos → 1 segno → 2..7 aree di competenza → 8..9 ecosistema → 10 metodo → 11 partner → 12 wordmark.
// Il 3D è caricato in differita: testo, navigazione e form funzionano anche prima, o senza WebGL.

import { sound } from './js/sound.js';
import { createConsole } from './js/console.js';

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const root = document.documentElement;
const mqMobile = window.matchMedia('(max-width: 900px)');
const mobile = mqMobile.matches;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const webgl = (() => {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
})();
if (!webgl) root.classList.add('no-webgl');

// stato condiviso con il campo 3D
const T = new Array(11).fill(0); // contributi delle transizioni tra forme
const state = { s: 0, intro: 0, hero: 0, pathP: 0, constY: 0, hi: -1, hiPos: null, hiR: 0.75, visible: 1, vel: 0, pull: 0, fail: 0, promo: 0, swap: 0, gate: 0, gateZ: 0, gateX: 0, pro: 0 };
// varco //: in ogni passaggio tra due capitoli (non tra le aree dei servizi) il campo attraversa il segno.
// gate = quante particelle stanno nel varco (sale e scende col passaggio), gateZ = quanto è vicino alla camera.
const GATES = [0, 6, 8, 9, 10];
// dove compare il varco (unità di vista, x a destra): lontano dal testo che sta uscendo in quel passaggio
const GATE_X = { 0: 4.4, 6: 0.6, 8: 4.4, 9: 4.4, 10: 4.4 };
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// forma imposta da una scheda aperta: on (0..1) miscela tra la forma dello scroll e quella della scheda (v)
const sheetS = { on: 0, v: 0 };
const updateS = () => {
  const s0 = state.intro + T.reduce((a, b) => a + b, 0);
  state.s = s0 + (sheetS.v - s0) * sheetS.on;
  let g = 0, z = 0, x = 0;
  for (const j of GATES) { const b = sstep(0.06, 0.36, T[j]) * (1 - sstep(0.6, 0.94, T[j])); if (b > g) { g = b; z = T[j]; x = GATE_X[j]; } }
  state.gate = g; state.gateZ = z; state.gateX = x;
  // le etichette dei poli non restano sospese sopra il varco
  if (hubsWrap) hubsWrap.style.opacity = g > 0.01 ? (1 - g).toFixed(3) : '';
};
window.__ileven = state; // ispezione nei test
const hubsWrap = document.querySelector('[data-hubs]');

/* ---------------- avvio di sistema ---------------- */
// Alla prima visita della sessione la pagina si presenta come un sistema che si avvia: il registro riporta
// i tempi reali (ms dall'inizio della navigazione) dei passaggi che il browser sta davvero compiendo.
const booting = root.classList.contains('booting');
// main.js è partito: la sicurezza dello script in testa (6 s dall'apertura) lascia il posto a una sua, contata da qui,
// che chiude il caricamento per intero (velo nero compreso) se né la porta né l'uscita arrivassero entro 7 s
if (booting) { clearTimeout(window.__bootSafety); window.__bootSafety = setTimeout(() => closeBoot(), 7000); }
const boot = { el: $('[data-boot]'), log: $('[data-boot-log]'), pct: $('[data-boot-pct]'), p: 0, done: false, t0: performance.now() };
let bootResolve;
const bootDone = booting ? new Promise((r) => { bootResolve = r; }) : Promise.resolve();
function bootLine(text) {
  if (!booting || boot.done) return;
  const ms = String(Math.round(performance.now())).padStart(5, '\u2007');
  const line = document.createElement('span');
  line.innerHTML = `[${ms} ms] `;
  const b = document.createElement('b');
  b.textContent = text;
  line.append(b, '\n');
  boot.log.appendChild(line);
  decode(b, text, 0.35);
  sound.bootLine(boot.log.children.length);
}
function bootProgress(v) {
  if (!booting) return;
  gsap.to(boot, { p: Math.max(boot.p, v), duration: 0.45, ease: 'power2.out', onUpdate: () => { boot.pct.textContent = String(Math.round(boot.p)); } });
}
function finishBoot() {
  if (!booting || boot.done) return;
  const wait = Math.max(0, 1100 - (performance.now() - boot.t0));
  setTimeout(() => {
    if (boot.done) return;
    bootLine('sistema pronto.');
    boot.done = true;
    sound.bootDone();
    try { sessionStorage.setItem('ileven-boot', '1'); } catch (e) { /* navigazione privata */ }
    gsap.killTweensOf(boot); // gli avanzamenti precedenti non riscrivono il numero dopo il 100
    gsap.to(boot, { p: 100, duration: 0.35, onUpdate: () => { boot.pct.textContent = String(Math.round(boot.p)); } });
    // il sito parte con il suono: se il browser l'ha già lasciato partire si entra subito, altrimenti serve un
    // gesto, e il caricamento finisce con "Entra" (i test automatici entrano subito, senza porta)
    if (sound.waiting && !navigator.webdriver) bootGate();
    else exitBoot(0.45);
  }, wait);
}
// uscita dal caricamento: i testi se ne vanno, resta il nero, e dal nero sfuma l'immagine (il primo fotogramma del
// prologo). Solo quando l'immagine c'è parte il racconto: prima frase, video che respira, barra di navigazione
let bootClosed = false;
function closeBoot() {
  if (bootClosed) return;
  bootClosed = true;
  root.classList.remove('booting');
  boot.el.setAttribute('aria-hidden', 'true');
  bootResolve();
  if (lenis) lenis.start();
  ScrollTrigger.refresh();
}
function exitBoot(delay = 0) {
  clearTimeout(window.__bootSafety);
  // rete di sicurezza: il velo nero se ne va comunque, anche se il browser non portasse a termine l'animazione
  setTimeout(closeBoot, (delay + 2.8) * 1000);
  gsap.timeline({ delay, onComplete: closeBoot })
    .to('.boot__core', { autoAlpha: 0, y: -12, duration: 0.35, ease: 'power2.in' })
    .to('.boot__panel', { backgroundColor: '#000', duration: 0.35, ease: 'none' }, 0)
    .to(boot.el, { autoAlpha: 0, duration: 1.6, ease: 'power2.inOut' }, 0.55)
    .add(() => bootResolve(), 1.75);
}
function bootGate() {
  const gate = $('[data-boot-enter]'), go = $('[data-boot-go]'), skip = $('[data-boot-mute]');
  // la porta aspetta il visitatore: la rete di sicurezza del caricamento non deve toglierla (riparte in exitBoot)
  clearTimeout(window.__bootSafety);
  boot.el.removeAttribute('aria-hidden');
  // il registro resta com'è, con il 100%: i pulsanti si aggiungono sotto (il blocco sta nella parte alta dello
  // schermo fin dall'inizio, lontano dal banner dei cookie che compare in basso)
  gate.hidden = false;
  go.focus({ preventScroll: true });
  gsap.fromTo(gate.children, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: 'expo.out', stagger: 0.08, delay: 0.35 });
  let left = false;
  const enter = (withSound) => {
    if (left) return;
    left = true;
    if (!withSound) sound.mute();
    gsap.to(gate, { autoAlpha: 0, duration: 0.3, ease: 'power2.in' });
    exitBoot(0.15);
  };
  go.addEventListener('click', () => enter(true));
  skip.addEventListener('click', () => enter(false));
  // un clic in un punto qualsiasi del caricamento vale come "Entra" (il gesto ha già acceso il suono)
  boot.el.addEventListener('click', (e) => { if (!e.target.closest('[data-boot-enter]')) enter(true); });
}

/* ---------------- testo che si decodifica (registri, indicatore dei capitoli) ---------------- */
const GLYPHS = '01/\\<>#=+*_';
function decode(el, text, dur = 0.5) {
  if (reduced || !el) { if (el) el.textContent = text; return; }
  const o = { p: 0 };
  gsap.killTweensOf(el._dec || {});
  el._dec = o;
  gsap.to(o, {
    p: 1, duration: dur, ease: 'none',
    onUpdate: () => {
      const n = Math.floor(o.p * text.length);
      let s = text.slice(0, n);
      for (let i = n; i < text.length; i++) s += text[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = s;
    },
    onComplete: () => { el.textContent = text; },
  });
}

/* ---------------- vibrazione (dove il dispositivo la supporta) ---------------- */
const buzz = (pattern) => { try { if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(pattern); } catch (e) { /* non supportata */ } };

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
  if (booting) lenis.stop();
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollToY = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.2 }) : window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' }));
function goTo(id, focusForm = id === '#contatti') {
  const el = id.length > 1 && document.querySelector(id);
  if (!el) return false;
  closeMenu();
  // le sezioni pinnate sono dentro un pin-spacer: si punta allo spacer
  const target = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
  const top = target.getBoundingClientRect().top;
  if (Math.abs(top) > 40) sound.whoosh(top > 0);
  scrollToY(top + window.scrollY);
  if (focusForm) setTimeout(() => $('#f-nome').focus({ preventScroll: true }), reduced ? 50 : 1300);
  return true;
}
// i link delle schede di approfondimento hanno un comportamento proprio (vedi più sotto)
$$('a[href^="#"]:not([data-sheet-open]):not([data-sheet-link]):not([data-sheet-cta])').forEach((a) => {
  a.addEventListener('click', (e) => { if (goTo(a.getAttribute('href'))) e.preventDefault(); });
});

/* ---------------- split text ---------------- */
function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words.map((w) => `<span class="w" aria-hidden="true"><span>${w}</span></span>`).join(' ');
  return $$('.w > span', el);
}
$$('[data-split]').forEach((el) => {
  const inner = splitWords(el);
  if (reduced) return;
  gsap.set(inner, { yPercent: 110 });
  ScrollTrigger.create({
    trigger: el, start: 'top 85%', once: true,
    onEnter: () => gsap.to(inner, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.045 }),
  });
});

/* ---------------- intro hero ---------------- */
const heroLines = $$('.hero__title .ln > span');
if (!reduced) {
  const withPro = !!document.querySelector('[data-prologue]');
  const heroIntro = gsap.timeline({ defaults: { ease: 'expo.out' }, paused: booting || withPro });
  if (withPro) ScrollTrigger.create({ trigger: '#top', start: 'top 75%', once: true, onEnter: () => bootDone.then(() => heroIntro.play()) });
  else if (booting) bootDone.then(() => heroIntro.play());
  heroIntro
    .from('.eyebrow', { y: 16, autoAlpha: 0, duration: 1 }, 0.15)
    .from(heroLines, { yPercent: 115, duration: 1.4, stagger: 0.09 }, 0.2)
    .from('.hero__lede', { y: 24, autoAlpha: 0, duration: 1.2 }, 0.65)
    .from('.hero__cta > *', { y: 20, autoAlpha: 0, duration: 1, stagger: 0.08 }, 0.8)
    .from('.hero__foot', { autoAlpha: 0, duration: 1.2 }, 1.1);
  if (!withPro) heroIntro.from('.nav', { y: -20, autoAlpha: 0, duration: 1 }, 0.4);
  // all'arrivo il segno si accende: il campo vibra, le bande di luce corrono più forti, poi si calma;
  // intanto compaiono i richiami (vedi "hero: richiami sul segno")
  heroIntro
    .fromTo(state, { ignite: 0 }, { ignite: 1, duration: 0.35, ease: 'power2.out', immediateRender: false }, 0.1)
    .to(state, { ignite: 0, duration: 2.4, ease: 'power2.inOut' }, 0.45)
    .add(() => hudShow(), 0.9);
}

/* ---------------- reveal generici ---------------- */
if (!reduced) {
  const groups = ['.timeline li', '.facts > div', '.about__text > *', '.about__sign', '.partners__head > *', '.contact__intro > *', '.form > *', '.footer__cols > *'];
  groups.forEach((sel) => {
    const els = $$(sel);
    if (!els.length) return;
    gsap.set(els, { y: 36, autoAlpha: 0 });
    ScrollTrigger.batch(els, {
      start: 'top 90%', once: true,
      onEnter: (batch) => gsap.to(batch, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: true }),
    });
  });
  // il claim del footer: le righe scorrono in direzioni opposte (parallasse tipografica)
  gsap.fromTo('.footer__claim', { xPercent: -6 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  gsap.fromTo('.footer__mark', { rotate: -12, y: 60 }, { rotate: 0, y: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/* ---------------- occhielli dei capitoli: arrivano decodificati ---------------- */
if (!reduced) {
  $$('#main .label').forEach((el) => {
    const text = el.textContent;
    ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => decode(el, text, 0.7) });
  });
}

/* ---------------- parallasse multilivello ---------------- */
if (!reduced) {
  $$('[data-parallax]').forEach((el) => {
    const f = parseFloat(el.dataset.parallax);
    gsap.fromTo(el, { y: () => -f * window.innerHeight }, { y: () => f * window.innerHeight, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
  });
}

// il canvas si spegne quando una sezione opaca copre tutto lo schermo
const covered = { about: false, contact: false, prologue: false };
let field = null;
const syncActive = () => { if (field) field.setActive(!(covered.about || covered.contact || covered.prologue)); };

/* ---------------- 00 prologo: piano sequenza legato allo scroll ---------------- */
// Il video (Higgsfield MAGI-2, un'unica ripresa) parte da un pavimento che si spacca, fa emergere l'infrastruttura,
// entra nel server e attraversa il suo mondo fino al nucleo, dove le particelle compongono il segno //. Nessuno zoom:
// alla fine il segno di particelle è già esattamente sotto quello del video, il video si dissolve lungo una linea
// parallela alle barre e resta il segno di particelle, che poi scivola nella sua posizione della hero.
// Durante il volo, cinque frasi (testi del sito) entrano e escono con lo scroll.
let pro = $('[data-prologue]');
if (pro && reduced) { pro.parentNode.removeChild(pro); pro = null; }
let proST = null, syncPro = () => {};
if (pro) {
  const vid = $('[data-prologue-video]'), burn = $('[data-prologue-burn]');
  const cues = $$('[data-prologue-cue]');
  // schermo verticale: taglio 3:4 dal centro del master (720x960), più nitido della versione 16:9 ridotta,
  // perché in verticale del 16:9 si vedrebbe solo la fascia centrale
  const tall = window.innerWidth < window.innerHeight;
  vid.poster = tall ? vid.dataset.posterM : vid.dataset.poster;
  vid.src = tall ? vid.dataset.srcM : vid.dataset.src;
  // il primo fotogramma sta anche sotto il video, come sfondo: dove il browser non disegna ancora il video (Safari su
  // iPhone prima dello sblocco) si vede l'immagine, mai il nero
  const stage = $('[data-prologue-stage]');
  stage.style.background = `#060a12 url("${vid.poster}") center / cover no-repeat`;
  window.__ileDbg = { st: () => proST, play: '' }; // per js/debug.js (?debug)
  // riquadro del segno nell'ultimo fotogramma (1920x1080: x 702..1224, y 232..789), in frazioni (x0, y0, x1, y1);
  // nel taglio verticale (crop 810x1080 da x 555) x' = (x - 555) / 810
  const BOX = tall ? [0.1815, 0.2148, 0.8259, 0.7306] : [0.3656, 0.2148, 0.6375, 0.7306];
  const SYM_K = 1.06;
  const sym = { x: 0, y: 0, w: 0, h: 0 };
  const layout = () => {
    const ar = vid.videoWidth ? vid.videoWidth / vid.videoHeight : 16 / 9;
    const W = window.innerWidth, H = pro.offsetHeight;
    const dw = Math.max(W, H * ar), dh = dw / ar, offX = (W - dw) / 2, offY = (H - dh) / 2;
    const x0 = offX + BOX[0] * dw, y0 = offY + BOX[1] * dh, x1 = offX + BOX[2] * dw, y1 = offY + BOX[3] * dh;
    // riquadro del segno sullo schermo: il segno di particelle si adatta qui dentro (state.fit, vedi field.js);
    // SYM_K compensa il margine che il campo aggiunge all'ingombro della forma
    Object.assign(sym, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) * SYM_K, h: (y1 - y0) * SYM_K });
  };
  layout();
  vid.addEventListener('loadedmetadata', layout);
  window.addEventListener('resize', layout);

  // seek al massimo uno per frame, mai in coda a un seek in corso.
  // Fermi in cima ("We are Ileven") il video respira: va avanti e indietro sui primi fotogrammi, dove la crepa
  // si accende, così si capisce subito che sotto c'è qualcosa che si muove. Appena parte lo scroll si spegne.
  let tWant = 0, idle = 0;
  const IDLE_AMP = 0.75, IDLE_T = 3.2; // secondi di video percorsi, durata di un andata e ritorno
  const idleOn = { v: 0 };
  if (!reduced) bootDone.then(() => gsap.to(idleOn, { v: 1, duration: 1.2, ease: 'power2.out' }));
  vid.pause();
  // Safari su iPhone non mostra i fotogrammi di un video mai avviato: cercare un istante (lo scrub) lascia nero.
  // Un play() subito fermato, dentro un gesto o appena possibile, lo sblocca; poi lo scrub funziona
  let unlocked = false;
  const unlock = () => {
    if (unlocked) return;
    const pr = vid.play();
    window.__ileDbg.play = 'in corso';
    if (pr && pr.then) pr.then(() => { unlocked = true; vid.pause(); window.__ileDbg.play = 'ok'; }, (e) => { window.__ileDbg.play = 'rifiutato: ' + e.name; });
    else { unlocked = true; vid.pause(); }
  };
  if (matchMedia('(pointer: coarse)').matches) {
    bootDone.then(unlock);
    ['touchend', 'pointerdown', 'click'].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  }
  gsap.ticker.add((time) => {
    if (!vid.duration || vid.seeking || vid.readyState < 1) return;
    const wob = (0.5 - 0.5 * Math.cos((time * Math.PI * 2) / IDLE_T)) * IDLE_AMP * idle * idleOn.v;
    const t = Math.min(vid.duration - 0.04, tWant * vid.duration + wob);
    if (Math.abs(vid.currentTime - t) > 1 / 48) vid.currentTime = t;
  });

  // frasi: parole che salgono da sotto la riga ed escono verso l'alto, legate allo scroll (timeline GSAP in scrub);
  // la prima entra da sola all'apertura, a tempo
  const lines = $$('.prologue__line', pro);
  const lineTl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  lines.forEach((ln) => {
    const words = splitWords(ln);
    // il nome, nella prima frase, in arancio
    if (ln.hasAttribute('data-accent')) words[words.length - 1].classList.add('is-accent');
    const tIn = +ln.dataset.in, tOut = +ln.dataset.out;
    if (tIn >= 0) lineTl.fromTo(words, { yPercent: 115, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 0.035, stagger: 0.006, ease: 'power3.out' }, tIn);
    lineTl.fromTo(words, { yPercent: 0, rotate: 0, autoAlpha: 1 }, { yPercent: -115, rotate: -3, autoAlpha: 0, duration: 0.03, stagger: 0.004, ease: 'power2.in', immediateRender: false }, tOut);
  });
  lineTl.set({}, {}, 1);
  const first = lines[0] && $$('.w > span', lines[0]);
  if (first && first.length) {
    gsap.set(first, { yPercent: 115 });
    bootDone.then(() => gsap.to(first, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.09, delay: 0.25 }));
  }

  const navEl = $('.nav');
  let navOut = null, navReady = false;
  const navAway = (out) => {
    if (out === navOut) return;
    navOut = out;
    if (!navReady) return; // prima della fine del caricamento si registra solo lo stato voluto
    gsap.to(navEl, { yPercent: out ? -110 : 0, autoAlpha: out ? 0 : 1, duration: reduced ? 0 : out ? 0.45 : 0.8, ease: out ? 'power2.in' : 'expo.out', overwrite: 'auto' });
  };
  // all'apertura la barra entra dall'alto, insieme alla prima frase
  gsap.set(navEl, { autoAlpha: 0, yPercent: -40 });
  bootDone.then(() => {
    navReady = true;
    gsap.to(navEl, { autoAlpha: navOut ? 0 : 1, yPercent: navOut ? -110 : 0, duration: reduced ? 0 : 1, ease: 'expo.out', delay: reduced ? 0 : 0.4, overwrite: 'auto' });
  });

  // il segno di particelle sotto quello del video: frontale, fermo, stesse dimensioni
  const proFit = { src: 'pro', ks: [1], x: 0, y: 0, w: 1, h: 1, flat: true, mix: 1, grow: 10 }; // grow alto: la dimensione la decide solo il riquadro del segno
  syncPro = (p) => {
    const sm = (a, b) => sstep(a, b, p);
    tWant = clamp01(p / 0.74);
    sound.prologue(p, tWant * (vid.duration || 14.24));
    idle = 1 - sm(0.002, 0.03);
    // la barra di navigazione si ritira appena parte lo scroll e torna quando arriva il segno (o in cima)
    navAway(p > 0.012 && p < 0.86);
    for (const c of cues) c.style.opacity = (1 - sm(0.01, 0.05)).toFixed(3);
    lineTl.progress(clamp01(p));
    // dissolvenza in particelle: una linea a −26° attraversa il segno da sinistra a destra
    const b = sm(0.755, 0.87);
    const edge = -12 + b * 130;
    pro.style.webkitMaskImage = pro.style.maskImage = b > 0 ? `linear-gradient(116deg, transparent ${edge.toFixed(2)}%, #000 ${(edge + 9).toFixed(2)}%)` : '';
    burn.style.setProperty('--burn', `${(edge + 4.5).toFixed(2)}%`);
    burn.style.opacity = (sm(0.755, 0.77) * (1 - sm(0.85, 0.87))).toFixed(3);
    pro.style.visibility = p > 0.875 ? 'hidden' : '';
    root.classList.toggle('in-prologue', p < 0.87);
    // il campo si accende appena il video arriva al segno: le particelle sono già lì sotto, in forma
    covered.prologue = p < 0.735;
    syncActive();
    state.intro = 1;
    state.pro = 0;
    // poi il segno di particelle scivola dalla posizione del video a quella della hero
    Object.assign(proFit, sym, { mix: 1 - sm(0.87, 1) });
    if (proFit.mix > 0) state.fit = proFit;
    else if (state.fit === proFit) state.fit = null;
    updateS();
  };
  proST = ScrollTrigger.create({
    trigger: pro, start: 'top top', end: () => `+=${window.innerHeight * (mobile ? 3.6 : 4.4)}`,
    pin: true, pinSpacing: true, refreshPriority: 11, anticipatePin: 1,
    onUpdate: (self) => syncPro(self.progress),
    onRefresh: (self) => { layout(); syncPro(self.progress); },
  });
}

/* ---------------- 01 hero: la camera entra tra le due barre ---------------- */
const hero = $('#top');
// sosta: per HOLD schermate la hero resta ferma (la sezione dopo ha un margine pari, vedi .about in style.css);
// intanto il segno si gira verso chi guarda e compaiono i richiami. Poi l'uscita: la camera entra tra le barre
const HOLD = mobile ? 0.45 : 0.6;
const holdPx = () => window.innerHeight * HOLD;
ScrollTrigger.create({
  trigger: hero, start: 'top top', end: () => `+=${window.innerHeight + holdPx()}`, pin: true, pinSpacing: false, refreshPriority: 10,
  onUpdate: (self) => {
    const d = self.progress * (1 + HOLD);
    state.markTurn = clamp01(d / HOLD);
    state.hero = clamp01(d - HOLD);
  },
});
if (!reduced) {
  gsap.to('.hero__inner', { yPercent: -18, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: hero, start: () => `top+=${holdPx()} top`, end: '+=70%', scrub: true, invalidateOnRefresh: true } });
  gsap.to('.hero__foot', { autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: hero, start: () => `top+=${holdPx()} top`, end: '+=25%', scrub: true, invalidateOnRefresh: true } });
  // durante la sosta il testo sale appena: lo scroll si sente anche se la hero resta
  gsap.to('.hero__inner', { y: () => -window.innerHeight * 0.05, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: () => `+=${holdPx()}`, scrub: true, invalidateOnRefresh: true } });
}

/* ---------------- 02 chi siamo: taglio obliquo, carta chiara ---------------- */
const about = $('#chi-siamo');
function slantCut(el) {
  const st = { p: 0 };
  gsap.to(st, {
    p: 1, ease: 'none',
    scrollTrigger: { trigger: el, start: 'top bottom', end: 'top top', scrub: true },
    onUpdate: () => { el.style.setProperty('--cut', `${(1 - st.p) * Math.min(window.innerHeight * 0.24, window.innerWidth * 0.2)}px`); },
  });
  el.style.setProperty('--cut', `${Math.min(window.innerHeight * 0.24, window.innerWidth * 0.2)}px`);
}
slantCut(about);
// e se ne va con un taglio parallelo: il bordo basso si inclina come il segno mentre la carta esce
if (!reduced) {
  const cb = { p: 0 };
  gsap.to(cb, {
    p: 1, ease: 'none',
    scrollTrigger: { trigger: about, start: 'bottom bottom', end: 'bottom 25%', scrub: true },
    onUpdate: () => { about.style.setProperty('--cutb', `${cb.p * Math.min(window.innerHeight * 0.34, window.innerWidth * 0.26)}px`); },
  });
}
ScrollTrigger.create({ trigger: about, start: () => `top ${$('.nav').offsetHeight / 2}`, end: () => `bottom ${$('.nav').offsetHeight / 2}`, toggleClass: { targets: root, className: 'is-light' } });

ScrollTrigger.create({ trigger: about, start: 'top top', end: 'bottom bottom', onToggle: (self) => { covered.about = self.isActive; syncActive(); } });

/* ---------------- simulazione di failover (area 02, forma "repliche") ---------------- */
// Il primario cade, la replica viene promossa, il vecchio primario rientra come replica: il mestiere di Ileven
// raccontato con il campo di particelle. I valori fail/promo/swap li legge lo shader.
const drillBtn = $('[data-drill]');
const hud = $('[data-drill-hud]');
const drillLog = $('[data-drill-log]');
const twinTags = $$('[data-twin]');
let drillTl = null;
function setTags(a, b) {
  [a, b].forEach(([label, cls], i) => {
    const el = twinTags[i];
    if (!el) return;
    el.textContent = label;
    el.className = `twin-tag ${cls}`;
    el._w = el.offsetWidth; el._h = el.offsetHeight;
  });
}
const drillLabel = drillBtn && drillBtn.querySelector('span');
const drillIdle = drillLabel ? drillLabel.textContent : '';
function logLine(stamp, text, cls = '') {
  if (drillLabel) drillLabel.textContent = text;
  const li = document.createElement('li');
  if (cls) li.className = cls;
  const tm = document.createElement('time');
  tm.textContent = stamp;
  const sp = document.createElement('span');
  sp.textContent = text;
  li.append(tm, sp);
  drillLog.appendChild(li);
  decode(sp, text, 0.4);
}
function resetDrill() {
  if (!hud) return;
  if (drillTl) { drillTl.kill(); drillTl = null; }
  drillBtn.removeAttribute('aria-disabled');
  if (drillLabel) drillLabel.textContent = drillIdle;
  hud.classList.remove('is-on', 'is-ok');
  root.classList.remove('drill-fail', 'drill-promo');
  if (state.fail || state.promo || state.swap) gsap.to(state, { fail: 0, promo: 0, swap: 0, duration: reduced ? 0 : 0.6, ease: 'power2.out', overwrite: true });
  setTags(['Primario', 'is-primary'], ['Replica', '']);
}
function runDrill() {
  if (drillTl) return;
  const d = (v) => (reduced ? 0 : v);
  gsap.killTweensOf(state, 'fail,promo,swap');
  gsap.set(state, { fail: 0, promo: 0, swap: 0 });
  setTags(['Primario', 'is-primary'], ['Replica', '']);
  drillLog.innerHTML = '';
  hud.classList.remove('is-ok');
  hud.classList.add('is-on');
  drillBtn.setAttribute('aria-disabled', 'true');
  const t0 = performance.now();
  const stamp = () => `+${((performance.now() - t0) / 1000).toFixed(1)}s`;
  drillTl = gsap.timeline({ onComplete: () => { drillTl = null; drillBtn.removeAttribute('aria-disabled'); gsap.delayedCall(2.5, () => { if (!drillTl && drillLabel) drillLabel.textContent = 'Ripeti la simulazione'; }); } })
    .add(() => { logLine(stamp(), 'Il primario non risponde.', 'is-alert'); setTags(['Non raggiungibile', 'is-down'], ['Replica', '']); sound.alarm(); buzz([70, 50, 70]); root.classList.add('drill-fail'); }, 0)
    .to(state, { fail: 1, duration: d(0.9), ease: 'power2.in' }, 0)
    .add(() => logLine(stamp(), 'Failover avviato sulla replica.'), 0.9)
    .to(state, { promo: 1, duration: d(0.8), ease: 'power2.out' }, 1.3)
    .add(() => { logLine(stamp(), 'Replica promossa a primario.', 'is-ok'); setTags(['Non raggiungibile', 'is-down'], ['Primario', 'is-primary']); sound.promote(); buzz(25); root.classList.add('drill-promo'); }, 1.5)
    .add(() => logLine(stamp(), 'Le applicazioni si ricollegano al nuovo primario.'), 2.3)
    .set(state, { swap: 1 }, 3.4)
    .to(state, { fail: 0, duration: d(1.6), ease: 'power3.inOut' }, 3.4)
    .add(() => { logLine(stamp(), 'Ex primario ricostruito come replica.'); setTags(['Sincronizzazione', 'is-sync'], ['Primario', 'is-primary']); root.classList.remove('drill-fail'); }, 3.6)
    .add(() => { logLine(stamp(), 'Replica allineata: ruoli invertiti, servizio attivo.', 'is-ok'); setTags(['Replica', ''], ['Primario', 'is-primary']); hud.classList.add('is-ok'); sound.resolved(); buzz([15, 40, 15]); }, 5.2)
    .add(() => root.classList.remove('drill-promo'), 7.2);
}
if (drillBtn) {
  drillBtn.addEventListener('click', () => { if (drillBtn.getAttribute('aria-disabled') !== 'true') runDrill(); });
  setTags(['Primario', 'is-primary'], ['Replica', '']);
}

/* ---------------- 03 cosa facciamo: sei configurazioni ---------------- */
const services = $('#servizi');
const tabs = $$('[role="tab"]', services);
const areas = $$('.area', services);
const areaNum = $('[data-area-num]');
let activeArea = -1;

function showArea(i, { instant = false } = {}) {
  if (i === activeArea) return;
  const prev = areas[activeArea];
  activeArea = i;
  tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
  if (areaNum) areaNum.textContent = String(i + 1).padStart(2, '0');
  if (activeArea >= 0 && prev) { sound.step(i); buzz(6); }
  if (i !== 1) resetDrill();
  const next = areas[i];
  if (prev && prev !== next) {
    prev.classList.remove('is-active');
    if (!reduced && !instant) gsap.fromTo(prev, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -18, duration: 0.35, ease: 'power2.in', onComplete: () => gsap.set(prev, { clearProps: 'all' }) });
  }
  next.classList.add('is-active');
  if (!reduced && !instant) {
    gsap.fromTo(next.children, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out', stagger: 0.06, delay: prev ? 0.18 : 0, overwrite: true });
  }
}
showArea(0, { instant: true });

const SERVICE_STEPS = 5;
const servicesST = ScrollTrigger.create({
  trigger: services, start: 'top top', end: () => `+=${window.innerHeight * SERVICE_STEPS * (mobile ? 0.85 : 1)}`,
  pin: '.services__pin', pinSpacing: true, refreshPriority: 9, anticipatePin: 1,
  onUpdate: (self) => {
    const a = self.progress * SERVICE_STEPS;
    for (let j = 1; j <= SERVICE_STEPS; j++) T[j] = clamp01((a - (j - 1) - 0.3) / 0.4);
    showArea(Math.min(SERVICE_STEPS, Math.round(a)));
    updateS();
  },
});
// mark → data mentre la sezione entra
ScrollTrigger.create({ trigger: services, start: 'top bottom', end: 'top top', onUpdate: (self) => { T[0] = self.progress; updateS(); } });

tabs.forEach((t, i) => {
  t.addEventListener('click', () => {
    const y = servicesST.start + (servicesST.end - servicesST.start) * (i / SERVICE_STEPS) + 2;
    scrollToY(y);
    showArea(i);
  });
  t.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const k = (i + d + tabs.length) % tabs.length;
    tabs[k].focus();
    tabs[k].click();
  });
});

/* ---------------- 04 ecosistema ---------------- */
const eco = $('#ecosistema');
const hubEls = $$('[data-hubs] li');
const claim = $('[data-eco-claim]');
let ecoP = 0, ecoOn = false;
ScrollTrigger.create({ trigger: eco, start: 'top bottom', end: 'top top', onUpdate: (self) => { T[6] = self.progress; updateS(); } });
let ecoPinST = null;
if (webgl) {
  ecoPinST = ScrollTrigger.create({
    trigger: eco, start: 'top top', end: () => `+=${window.innerHeight * 1.6}`, pin: '.eco__pin', pinSpacing: true, refreshPriority: 8, anticipatePin: 1,
    onUpdate: (self) => { ecoP = self.progress; T[7] = clamp01((ecoP - 0.18) / 0.5); updateS(); },
  });
  ScrollTrigger.create({ trigger: eco, start: 'top 60%', end: 'bottom 20%', onToggle: (self) => { ecoOn = self.isActive; } });
  if (!reduced) gsap.set(claim, { autoAlpha: 0, y: 30 });
}

/* ---------------- 05 metodo: percorso orizzontale ---------------- */
const method = $('#metodo');
const track = $('[data-track]');
const steps = $$('.step', track);
const methodBar = $('[data-method-bar]');
let methodK = 0;
ScrollTrigger.create({ trigger: method, start: 'top bottom', end: 'top top', onUpdate: (self) => { T[8] = self.progress; updateS(); } });
// larghezza di una tappa = distanza tra due nodi del percorso proiettata sullo schermo
const stepPx = () => (4 * (mobile ? 0.62 : 1) * window.innerHeight) / (2 * Math.tan((17.5 * Math.PI) / 180) * 9.5);
function layoutTrack() { track.style.setProperty('--step', `${stepPx()}px`); }
if (webgl) {
  layoutTrack();
  ScrollTrigger.addEventListener('refreshInit', layoutTrack);
  ScrollTrigger.create({
    trigger: method, start: 'top top', end: () => `+=${window.innerHeight * 3.2}`, pin: '.method__pin', pinSpacing: true, refreshPriority: 7, anticipatePin: 1,
    onUpdate: (self) => {
      const p = self.progress;
      state.pathP = p;
      gsap.set(track, { x: -p * 4 * stepPx() });
      if (methodBar) gsap.set(methodBar, { scaleX: p });
      const k = Math.round(p * 4);
      if (k !== methodK) { methodK = k; sound.step(k); }
      steps.forEach((s, i) => s.classList.toggle('is-on', i === k));
    },
  });
  steps[0].classList.add('is-on');
}

/* ---------------- 06 partner: la costellazione aggancia le card ---------------- */
const partners = $('#partner');
const pPin = $('.partners__pin');
const cards = $$('.partner', partners);
const pGrid = $('.partners__grid');
const HH = Math.tan((17.5 * Math.PI) / 180) * 10; // metà altezza visibile sul piano z=0
ScrollTrigger.create({
  trigger: partners, start: 'top bottom', end: 'top top',
  onUpdate: (self) => { T[9] = self.progress; updateS(); },
});
let nodes = null;
function computeNodes() {
  if (!field || mobile) return;
  // misure dal layout (offset), non dai rettangoli a schermo: le card possono essere a metà della distribuzione
  const top = pPin.getBoundingClientRect().top;
  const gr = pGrid.getBoundingClientRect();
  const coreEl = $('.partners__core');
  const cx = gr.left + coreEl.offsetLeft + coreEl.offsetWidth / 2, cy = gr.top - top + coreEl.offsetTop + coreEl.offsetHeight / 2;
  nodes = cards.map((c) => {
    const l = gr.left + c.offsetLeft, r = l + c.offsetWidth;
    const logo = c.querySelector('.partner__logo');
    const left = (l + r) / 2 < cx;
    // il nodo sta sul lato interno della card, all'altezza del logo: il flusso parte dal marchio
    const x = left ? r + 26 : l - 26;
    const y = gr.top - top + c.offsetTop + logo.offsetTop + logo.offsetHeight / 2;
    return field.screenToWorld(x, y);
  });
  field.setConstellation(nodes, field.screenToWorld(cx, cy));
}
if (webgl && !mobile) {
  ScrollTrigger.create({ trigger: partners, start: 'top top', end: () => `+=${window.innerHeight * 0.9}`, pin: pPin, pinSpacing: true, refreshPriority: 6, anticipatePin: 1 });
}
gsap.ticker.add(() => {
  if (!field) return;
  const top = pPin.getBoundingClientRect().top;
  state.constY = mobile ? 0 : -(top / window.innerHeight) * 2 * HH;
  if (mobile) {
    const r = pPin.getBoundingClientRect();
    const behind = state.markY != null && state.s < 1.6 && !root.classList.contains('is-pulling');
    state.visible = r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.4 ? 0.28 : behind ? 0.42 : 1;
  }
});
cards.forEach((c, k) => {
  const on = () => { if (nodes) { state.hi = k; state.hiPos = nodes[k]; state.hiR = 0.75; } };
  const off = () => { if (state.hi === k) state.hi = -1; };
  c.addEventListener('pointerenter', on); c.addEventListener('pointerleave', off);
  c.addEventListener('focusin', on); c.addEventListener('focusout', off);
});
if (!reduced) {
  if (webgl && !mobile) {
    // le card escono dal centro del network, impilate come un mazzo, e scorrono al loro posto lungo i raggi
    const core = $('.partners__core');
    const dx = (c) => core.offsetLeft + core.offsetWidth / 2 - (c.offsetLeft + c.offsetWidth / 2);
    const dy = (c) => core.offsetTop + core.offsetHeight / 2 - (c.offsetTop + c.offsetHeight / 2);
    const deal = gsap.timeline({ scrollTrigger: { trigger: partners, start: 'top 70%', end: () => `+=${window.innerHeight * 0.95}`, scrub: 0.8, invalidateOnRefresh: true } });
    cards.forEach((c, k) => {
      deal.fromTo(c, { x: () => dx(c), y: () => dy(c), rotate: [-8, 6, 5, -7][k], scale: 0.62 },
        { x: 0, y: 0, rotate: 0, scale: 1, duration: 1, ease: 'power3.inOut' }, 0.12 * (3 - k));
      deal.fromTo(c, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25, ease: 'none' }, 0.12 * (3 - k));
    });
  } else {
    gsap.from(cards, { y: 40, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: partners, start: 'top 55%', once: true } });
  }
  gsap.from('.partners__note', { autoAlpha: 0, duration: 1, scrollTrigger: { trigger: partners, start: 'top 40%', once: true } });
}

/* ---------------- 07 finale e contatti ---------------- */
const finale = $('#prossimo');
const contact = $('#contatti');
ScrollTrigger.create({ trigger: finale, start: 'top bottom', end: 'top 15%', onUpdate: (self) => { T[10] = self.progress; updateS(); } });
ScrollTrigger.create({ trigger: finale, start: 'top top', end: '+=100%', pin: true, pinSpacing: false, refreshPriority: 5 });
slantCut(contact);
ScrollTrigger.create({ trigger: contact, start: 'top top', end: 'max', onToggle: (self) => { covered.contact = self.isActive; syncActive(); } });
if (!reduced) {
  gsap.from(['.finale__text', '.finale .btn'], { y: 24, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: finale, start: 'top 40%', once: true } });
}

/* ---------------- capitoli, navigazione ---------------- */
const chNum = $('[data-ch-num]'), chName = $('[data-ch-name]'), chBar = $('[data-ch-progress]');
const navLinks = $$('.nav__links a');
$$('[data-chapter]').forEach((sec) => {
  ScrollTrigger.create({
    trigger: sec, start: 'top 55%', end: 'bottom 55%',
    onToggle: (self) => {
      if (!self.isActive) return;
      if (chNum.textContent !== sec.dataset.chapter) sound.chapter(parseInt(sec.dataset.chapter, 10) - 1);
      chNum.textContent = sec.dataset.chapter;
      if (chName.textContent !== sec.dataset.name || chName._dec) decode(chName, sec.dataset.name, 0.45);
      navLinks.forEach((a) => a.setAttribute('aria-current', a.getAttribute('href') === `#${sec.id}` ? 'true' : 'false'));
    },
  });
});
// nel piè di pagina l'indicatore di capitolo si ritira: starebbe sopra la riga del copyright
ScrollTrigger.create({ trigger: '.footer__legal', start: 'top bottom', onToggle: (self) => root.classList.toggle('at-foot', self.isActive) });
// la barra di avanzamento ha una replica: la segue con un ritardo, come una replica asincrona
const chReplica = $('[data-ch-replica]');
const replicaTo = reduced ? (v) => gsap.set(chReplica, { scaleX: v }) : gsap.quickTo(chReplica, 'scaleX', { duration: 1.4, ease: 'power2.out' });
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => { gsap.set(chBar, { scaleX: self.progress }); replicaTo(self.progress); } });
const nav = $('[data-nav]');
ScrollTrigger.create({ start: 40, end: 'max', toggleClass: { targets: nav, className: 'is-solid' } });

/* ---------------- menu mobile ---------------- */
const menu = $('[data-menu]'), toggle = $('[data-menu-toggle]');
function openMenu() {
  menu.hidden = false; toggle.setAttribute('aria-expanded', 'true'); root.classList.add('menu-open');
  sound.menu(true);
  if (lenis) lenis.stop();
  if (!reduced) gsap.from($$('li', menu), { y: 30, autoAlpha: 0, duration: 0.7, ease: 'expo.out', stagger: 0.05 });
  $('a', menu).focus();
}
function closeMenu() {
  if (!menu || menu.hidden) return;
  menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); root.classList.remove('menu-open');
  sound.menu(false);
  if (lenis) lenis.start();
}
toggle.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); toggle.focus(); } });

/* ---------------- microinterazioni: pulsanti magnetici, cursore ---------------- */
let cursorEl = null;
function cursorLabel(text) {
  if (!cursorEl) return;
  const b = cursorEl.querySelector('b');
  if (text && b.textContent !== text) b.textContent = text;
  cursorEl.classList.toggle('has-label', !!text);
}
if (finePointer && !reduced) {
  $$('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.28);
      yTo((e.clientY - r.top - r.height / 2) * 0.38);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });

  const cur = document.createElement('div');
  cur.className = 'cursor';
  cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<i></i><b></b>';
  cursorEl = cur;
  document.body.appendChild(cur);
  const cx = gsap.quickTo(cur, 'x', { duration: 0.28, ease: 'power3' });
  const cy = gsap.quickTo(cur, 'y', { duration: 0.28, ease: 'power3' });
  // il cursore ha un gemello: una replica che lo segue con un ritardo
  const rep = document.createElement('div');
  rep.className = 'cursor cursor--replica';
  rep.setAttribute('aria-hidden', 'true');
  rep.innerHTML = '<i></i>';
  document.body.appendChild(rep);
  const rx = gsap.quickTo(rep, 'x', { duration: 0.9, ease: 'power2' });
  const ry = gsap.quickTo(rep, 'y', { duration: 0.9, ease: 'power2' });
  window.addEventListener('pointermove', (e) => { cx(e.clientX); cy(e.clientY); rx(e.clientX); ry(e.clientY); root.classList.add('has-cursor'); }, { passive: true });
  document.addEventListener('pointerleave', () => root.classList.remove('has-cursor'));
  document.addEventListener('pointerover', (e) => { cur.classList.toggle('is-hover', !!e.target.closest('a, button, [role="tab"], input, select, textarea, label')); });
}

/* ---------------- microinterazioni: molle (Motion) e risposte al tocco (GSAP) ---------------- */
// Motion (ex Framer Motion, versione per JS semplice) dà le molle fisiche agli elementi piccoli: pulsanti degli
// strumenti, comandi della console, frecce delle schede, link. GSAP resta il motore di scroll e racconto, e qui
// gestisce la pressione dei pulsanti grandi (che GSAP già sposta con l'effetto magnetico) e i dettagli di testo.
// Ognuno anima elementi suoi: le due librerie non scrivono mai la stessa trasformazione.
const Motion = window.Motion;
if (!reduced) {
  if (Motion && Motion.animate) {
    const springy = { type: 'spring', stiffness: 520, damping: 18, mass: 0.6 };
    const settle = { type: 'spring', stiffness: 380, damping: 14, mass: 0.7 };
    const springs = (sel, lift, pressK) => $$(sel).forEach((el) => {
      if (finePointer) Motion.hover(el, () => { Motion.animate(el, lift, springy); return () => Motion.animate(el, { y: 0, x: 0, scale: 1 }, settle); });
      Motion.press(el, () => { Motion.animate(el, { scale: pressK }, { duration: 0.08 }); return () => Motion.animate(el, { scale: 1 }, settle); });
    });
    springs('.tool, .nav__toggle', { scale: 1.12 }, 0.86);
    springs('.sheet__btn', { y: -2 }, 0.9);
    springs('.console__chips button', { y: -3 }, 0.92);
    springs('.partner__link, .footer__cols a', { x: 4 }, 0.95);
    springs('.services__tabs [role="tab"] span, .area__more i', { x: 3, scale: 1.15 }, 0.9);
    springs('.prologue__skip, .footer__cli button', { y: -2 }, 0.94);
  }
  // pulsanti grandi: si schiacciano alla pressione e tornano con un rimbalzo
  $$('.btn, .drill__btn').forEach((el) => {
    const up = () => gsap.to(el, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' });
    el.addEventListener('pointerdown', () => gsap.to(el, { scale: 0.94, duration: 0.12, ease: 'power2.out', overwrite: 'auto' }));
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('pointercancel', up);
  });
  // indicatore dei capitoli: il numero nuovo entra dal basso
  const chNumEl = $('[data-ch-num]');
  if (chNumEl) new MutationObserver(() => gsap.fromTo(chNumEl, { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.55, ease: 'expo.out', overwrite: true }))
    .observe(chNumEl, { childList: true, characterData: true, subtree: true });
  // modulo: l'etichetta del campo attivo scivola in avanti
  $$('.field').forEach((f) => {
    const lab = $('label', f), inp = $('input:not([type="checkbox"]), textarea, select', f);
    if (!lab || !inp) return;
    inp.addEventListener('focus', () => gsap.to(lab, { x: 8, color: '#ff7a3d', duration: 0.45, ease: 'expo.out' }));
    inp.addEventListener('blur', () => gsap.to(lab, { x: 0, clearProps: 'color', duration: 0.5, ease: 'expo.out' }));
  });
}

/* ---------------- inerzia dello scroll: campo e titoli ---------------- */
// la velocità dello scroll "stira" il campo (shader) e inclina i titoli verso l'angolo del logo
let lastY = window.scrollY, velS = 0, leanCur = 0;
gsap.ticker.add((time, dt) => {
  const y = window.scrollY;
  const v = dt > 0 ? (y - lastY) / dt : 0; // px/ms
  lastY = y;
  velS += (Math.max(-7, Math.min(7, v)) - velS) * 0.12;
  if (Math.abs(velS) < 0.003) velS = 0;
  state.vel = velS * 0.3;
  if (!reduced) {
    const lean = Math.max(-7, Math.min(7, -velS * 2.4));
    if (Math.abs(lean - leanCur) > 0.04 || (lean === 0 && leanCur !== 0)) { leanCur = lean; root.style.setProperty('--lean', `${lean.toFixed(2)}deg`); }
  }
  sound.update(state.s, state.vel);
});

/* ---------------- hero: lettere che reagiscono al puntatore ---------------- */
// ogni lettera del titolo è un'istanza variabile di Host Grotesk: vicino al puntatore si assottiglia
const heroTitle = $('.hero__title');
const chars = [];
heroTitle.setAttribute('aria-label', heroTitle.textContent.replace(/\s+/g, ' ').trim());
$$('.ln', heroTitle).forEach((ln) => ln.setAttribute('aria-hidden', 'true'));
$$('.ln > span', heroTitle).forEach((line) => {
  const frag = document.createDocumentFragment();
  [...line.childNodes].forEach((n) => {
    if (n.nodeType === 3) {
      for (const c of n.textContent) {
        if (c === ' ') { frag.append(' '); continue; }
        const s = document.createElement('span');
        s.className = 'ch'; s.textContent = c;
        frag.append(s); chars.push(s);
      }
    } else { n.classList.add('ch'); frag.append(n); chars.push(n); }
  });
  line.textContent = '';
  line.append(frag);
});
const tp = { x: -9999, y: -9999, on: 0 };
const cv = chars.map(() => 0), cLast = chars.map(() => 0);
let centers = [];
const RAD = mobile ? 95 : 220;
function measureChars() {
  if (cv.some((v) => v > 0)) return;
  centers = chars.map((c) => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
}
let typeLive = false;
function heroType() {
  if (!typeLive || !centers.length) return;
  let any = false;
  for (let i = 0; i < chars.length; i++) {
    const [x, y] = centers[i];
    const dx = x - tp.x, dy = (y - tp.y) * 1.25;
    const target = tp.on * Math.exp(-(dx * dx + dy * dy) / (RAD * RAD));
    cv[i] += (target - cv[i]) * 0.13;
    if (cv[i] < 0.004) cv[i] = 0; else any = true;
    const k = Math.round(cv[i] * 100);
    if (k !== cLast[i]) {
      cLast[i] = k;
      chars[i].style.fontVariationSettings = k ? `'wght' ${500 - k * 2}` : '';
    }
  }
  if (!any && !tp.on) typeLive = false;
}
if (!reduced) {
  gsap.ticker.add(heroType);
  const track = (e) => {
    if (state.hero > 0.03) return;
    if (!centers.length) measureChars();
    tp.x = e.clientX; tp.y = e.clientY; tp.on = 1; typeLive = true;
  };
  hero.addEventListener('pointermove', track, { passive: true });
  hero.addEventListener('pointerdown', track, { passive: true });
  hero.addEventListener('pointerleave', () => { tp.on = 0; });
  hero.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') tp.on = 0; });
  window.addEventListener('resize', () => { centers = []; });
  // dopo l'intro un'onda attraversa il titolo: l'invito a provarlo
  const afterLoad = new Promise((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true })));
  Promise.all([afterLoad, bootDone]).then(() => {
    gsap.delayedCall(2.2, () => {
      if (state.hero > 0.03 || tp.on) return;
      measureChars();
      const r = heroTitle.getBoundingClientRect();
      Object.assign(tp, { x: r.left - RAD, y: r.top + r.height / 2, on: 1 });
      typeLive = true;
      gsap.to(tp, { x: r.right + RAD, duration: 1.8, ease: 'power1.inOut', onComplete: () => { tp.on = 0; } });
    });
  });
}

/* ---------------- hero: richiami sul segno ---------------- */
// tre etichette (database, infrastrutture, piattaforme applicative: la frase sotto il titolo) agganciate a punti
// veri del segno di particelle. Entrano all'arrivo, seguono il segno mentre si gira e se ne vanno con l'uscita
const hudMark = $('[data-hud]');
const hudTags = $$('[data-hud-tag]', hudMark), hudLines = $$('[data-hud-line]', hudMark);
// direzione dell'etichetta rispetto al punto (px): tutte verso sinistra, nello spazio vuoto accanto al segno
const HUD_OFF = [[-64, -24], [-80, 46], [-72, 78]];
const hudIn = { v: 0 };
let hudOn = false;
function hudShow() {
  if (hudOn || reduced || !hudMark) return;
  hudOn = true;
  gsap.to(hudIn, { v: 1, duration: 1.4, ease: 'expo.out' });
  hudTags.forEach((el, i) => decode(el.lastChild, el.lastChild.textContent, 0.6 + i * 0.15));
}
if (hudMark && !reduced && !mobile) { // su telefono lo spazio accanto al segno non c'è: restano rotazione e accensione
  gsap.ticker.add(() => {
    if (!field || !field.markAnchors || state.s > 1.2 || state.s < 0.8) { hudMark.style.opacity = '0'; return; }
    // fuori dalla hero o in uscita (camera tra le barre) i richiami spariscono
    const vis = hudIn.v * (1 - sstep(0, 0.12, state.hero)) * (state.fit ? 1 - (state.fit.mix ?? 1) : 1);
    hudMark.style.opacity = vis.toFixed(3);
    if (vis < 0.01) return;
    const hr = hero.getBoundingClientRect();
    const A = field.markAnchors();
    const draw = hudIn.v;
    A.forEach((a, i) => {
      const q = field.project(a);
      const ax = q.x - hr.left, ay = q.y - hr.top;
      const [ox, oy] = HUD_OFF[i];
      const ex = ax + ox * draw, ey = ay + oy * draw;
      const ln = hudLines[i];
      ln.setAttribute('x1', ax.toFixed(1)); ln.setAttribute('y1', ay.toFixed(1));
      ln.setAttribute('x2', ex.toFixed(1)); ln.setAttribute('y2', ey.toFixed(1));
      const el = hudTags[i];
      const w = el.offsetWidth;
      // l'etichetta sta oltre la fine della linea, dal lato verso cui punta
      const tx = Math.max(14, ox < 0 ? ex - w - 10 : ex + 10), ty = Math.max(96, Math.min(hr.height - 80, ey - 6));
      el.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
      el.style.setProperty('--ax', `${(ax - tx).toFixed(1)}px`);
      el.style.setProperty('--ay', `${(ay - ty).toFixed(1)}px`);
    });
  });
}

/* ---------------- hero su telefoni bassi: il segno dietro il titolo ---------------- */
function placeMark() {
  if (!mobile || window.innerHeight >= 760) { state.markY = null; return; }
  // misurato rispetto alla hero, non al documento: sopra la hero c'è il prologo
  const r = heroTitle.getBoundingClientRect();
  const cy = r.top - hero.getBoundingClientRect().top + r.height / 2;
  state.markY = -((cy / window.innerHeight) * 2 - 1) * Math.tan((17.5 * Math.PI) / 180) * 10;
}
placeMark();
window.addEventListener('resize', placeMark);
ScrollTrigger.addEventListener('refresh', placeMark);
document.fonts && document.fonts.ready.then(placeMark);

/* ---------------- hero: pozzo gravitazionale ---------------- */
// tieni premuto sul campo: le particelle del segno orbitano attorno al puntatore; al rilascio, onda d'urto
const pullHint = $('[data-pull-hint]');
let pullTween = null, holdT = 0, holdStart = null, pullUsed = false;
// la gravità vale sul segno della hero e sul wordmark del finale
const inHero = () => state.hero < 0.04 && state.s > 0.85 && state.s < 1.15;
const inFinale = () => state.s > 11.9 && !covered.contact;
const canPull = () => !!field && !reduced && (inHero() || inFinale());
function startPull() {
  if (!canPull()) return;
  root.classList.add('is-pulling');
  if (pullTween) pullTween.kill();
  pullTween = gsap.to(state, { pull: 1, duration: 1.4, ease: 'power2.in', onUpdate: () => sound.pull(state.pull) });
  cursorLabel('rilascia');
  buzz(10);
  if (!pullUsed) { pullUsed = true; pullHint && pullHint.classList.add('is-done'); }
}
function endPull() {
  clearTimeout(holdT); holdStart = null;
  if (!root.classList.contains('is-pulling')) return;
  root.classList.remove('is-pulling');
  if (pullTween) pullTween.kill();
  const k = state.pull;
  sound.release();
  buzz(40);
  pullTween = gsap.to(state, { pull: 0, duration: 1.9, ease: `elastic.out(${(1 + k * 0.6).toFixed(2)}, 0.3)` });
  cursorLabel('');
}
[hero, $('#prossimo')].forEach((zone) => {
  const isHero = zone === hero;
  zone.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('a, button')) return;
    if (e.pointerType === 'touch') { holdStart = [e.clientX, e.clientY]; holdT = setTimeout(startPull, 280); }
    else startPull();
  });
  zone.addEventListener('pointermove', (e) => {
    if (holdStart && Math.hypot(e.clientX - holdStart[0], e.clientY - holdStart[1]) > 10) { clearTimeout(holdT); holdStart = null; }
    if (!finePointer || root.classList.contains('is-pulling')) return;
    const free = canPull() && !e.target.closest(isHero ? 'a, button, .hero__inner' : 'a, button, .finale__inner');
    cursorLabel(free && (!isHero || !pullUsed) ? 'tieni premuto' : '');
  }, { passive: true });
  zone.addEventListener('pointerleave', () => { if (!root.classList.contains('is-pulling')) cursorLabel(''); });
  zone.addEventListener('contextmenu', (e) => { if (root.classList.contains('is-pulling') || holdStart) e.preventDefault(); });
});
window.addEventListener('pointerup', endPull);
window.addEventListener('pointercancel', endPull);
window.addEventListener('blur', endPull);

/* ---------------- ecosistema: i poli si accendono al passaggio ---------------- */
hubEls.forEach((el, i) => {
  const on = () => {
    if (!field) return;
    const h = field.hubs[i], sc = 1.18 + (1 - 1.18) * T[7];
    state.hi = i; state.hiPos = [h[0] * sc, h[1] * sc, h[2] * sc]; state.hiR = 1.15;
  };
  const off = () => { if (state.hi === i) state.hi = -1; };
  el.addEventListener('pointerenter', on);
  el.addEventListener('pointerleave', off);
  el.addEventListener('pointerdown', on);
});
ScrollTrigger.create({ trigger: eco, start: 'top bottom', end: 'bottom top', onLeave: () => { state.hi = -1; }, onLeaveBack: () => { state.hi = -1; } });

/* ---------------- servizi: il 3D sta nello spazio libero sopra il testo dell'area ---------------- */
// Su schermi larghi e bassi la forma, a dimensione fissa, finiva sotto titolo e paragrafo: qui si misura il riquadro
// libero tra il contatore in alto e il pannello attivo, e il campo vi adatta posizione e scala (vedi field.js, state.fit).
const sPanels = $('.services__panels'), sCount = $('.services__count'), sHeadTitle = $('.services__head h2');
// le misure si prendono una volta (relative al pin) e si aggiornano a refresh, resize e cambio di area:
// nel ciclo di disegno resta solo la posizione del pin, ricavata dallo scroll senza leggere il layout
let fitRel = null;
function measureFit() {
  if (mobile || activeArea < 0) { fitRel = null; return; }
  const pin = sPin.getBoundingClientRect();
  const a = areas[activeArea];
  const pr = sPanels.getBoundingClientRect(), cr = sCount.getBoundingClientRect(), hr = sHeadTitle.getBoundingClientRect();
  // a sinistra il limite è il titolo della sezione, non il pannello: le forme larghe usano tutto lo spazio libero
  const left = Math.min(pr.left - 48, hr.right + 56), right = window.innerWidth - Math.min(72, Math.max(20, window.innerWidth * 0.042));
  const top = cr.bottom - pin.top + 18, bottom = pr.bottom - pin.top - a.offsetHeight - 30;
  fitRel = { x: (left + right) / 2, y: (top + bottom) / 2, w: right - left, h: Math.max(140, bottom - top) };
}
function fitServices() {
  if (sheetOpen() && !sheetBusy) return;
  const own = state.fit && state.fit.src === 'serv';
  if (mobile || !field || state.s < 1.3 || state.s > 8.7 || activeArea < 0) { if (own) state.fit = null; return; }
  if (!fitRel || fitRel.area !== activeArea) { measureFit(); if (!fitRel) return; fitRel.area = activeArea; }
  const y = window.scrollY, st = servicesST.start, en = servicesST.end;
  const pinTop = y < st ? st - y : y > en ? en - y : 0;
  state.fit = { src: 'serv', ks: [2, 3, 4, 5, 6, 7], x: fitRel.x, y: fitRel.y + pinTop, w: fitRel.w, h: fitRel.h };
}
ScrollTrigger.addEventListener('refresh', () => { fitRel = null; });

// su mobile l'ecosistema sta tra il testo della sezione e il fondo dello schermo, senza coprire il paragrafo
let ecoRel = null;
function fitEcoMobile() {
  if (!mobile || (sheetOpen() && !sheetBusy)) return;
  const own = state.fit && state.fit.src === 'eco';
  if (!field || !ecoPinST || state.s < 7.3 || state.s > 9.7) { if (own) state.fit = null; return; }
  if (ecoRel == null) ecoRel = ecoHead.getBoundingClientRect().bottom - $('.eco__pin').getBoundingClientRect().top;
  const y = window.scrollY, st = ecoPinST.start, en = ecoPinST.end;
  const pinTop = y < st ? st - y : y > en ? en - y : 0;
  const top = ecoRel + pinTop + 34, bottom = window.innerHeight - 70;
  state.fit = { src: 'eco', ks: [8, 9], x: window.innerWidth / 2, y: (top + bottom) / 2, w: window.innerWidth - 70, h: Math.max(160, bottom - top) };
}
ScrollTrigger.addEventListener('refresh', () => { ecoRel = null; });

/* ---------------- etichette primario / replica sopra le due pile ---------------- */
const sPin = $('.services__pin');
let twinVis = false;
function placeTwins() {
  const w = Math.max(0, 1 - Math.abs(state.s - 3) * 2.5);
  if (!field || w < 0.02) {
    if (twinVis) { twinTags.forEach((el) => { el.style.opacity = '0'; }); twinVis = false; }
    return;
  }
  twinVis = true;
  const pr = sPin.getBoundingClientRect();
  // su mobile le etichette stanno sotto le pile: sopra ci sono le schede delle aree
  const yy = mobile ? -1.3 : 1.3;
  [[-1.75, yy, 0], [1.75, yy, 0]].forEach((pt, i) => {
    const q = field.project(pt);
    const el = twinTags[i];
    if (!el._w) { el._w = el.offsetWidth; el._h = el.offsetHeight; }
    el.style.transform = `translate3d(${(q.x - pr.left - el._w / 2).toFixed(1)}px, ${(mobile ? q.y - pr.top + 8 : q.y - pr.top - el._h - 8).toFixed(1)}px, 0)`;
    el.style.opacity = String(w);
  });
}

/* ---------------- console SQL ---------------- */
const keysOn = () => { try { return localStorage.getItem('ileven-keys') !== 'off'; } catch (e) { return true; } };
const sqlConsole = createConsole({
  sound,
  keysOn,
  setKeys: (on) => { try { localStorage.setItem('ileven-keys', on ? 'on' : 'off'); } catch (e) { /* niente storage */ } },
  goTo: (id, focus) => goTo(id, focus),
  onFailover: () => {
    tabs[1].click();
    setTimeout(runDrill, reduced ? 100 : 1500);
  },
  onOpen: () => { if (lenis) lenis.stop(); },
  onClose: () => { if (lenis) lenis.start(); },
  openSheet: (name) => openSheetByName(name),
});
$$('[data-console-open]').forEach((b) => b.addEventListener('click', () => { closeMenu(); sqlConsole.open(b); }));

/* ---------------- schede di approfondimento ---------------- */
// Ogni area di servizio e ogni polo dell'ecosistema ha una scheda. Le schede sono HTML statico in fondo alla pagina
// (leggibili anche senza JS); qui si spostano dentro una finestra modale che entra da destra con il taglio a −26°.
// Su desktop la pagina si dissolve e il campo 3D si sposta nello spazio libero a sinistra della scheda.
const sheetDlg = $('[data-sheet]');
const sheetPanel = $('[data-sheet-panel]');
const sheetBody = $('[data-sheet-body]');
const sheetCrumb = $('[data-sheet-crumb]');
const sheetPrev = $('[data-sheet-prev]'), sheetNext = $('[data-sheet-next]');
const dossierHome = $('.dossiers');
const dossiers = $$('.dossier');
const GROUP_LABEL = { servizi: 'Cosa facciamo', ecosistema: 'Ecosistema' };
let sheetCur = null, sheetOpener = null, sheetPushed = false, sheetBusy = false, sheetAfter = null;
const sheetOpen = () => !!(sheetDlg && sheetDlg.open);
const sheetGroup = (d) => dossiers.filter((x) => x.dataset.group === d.dataset.group);

function sheetFit() {
  if (!sheetCur || mobile || !field) { if (state.fit && state.fit.src === 'sheet') state.fit = null; return; }
  const right = sheetPanel.getBoundingClientRect().left;
  if (right < 320) { state.fit = null; return; }
  const ks = sheetCur.dataset.group === 'servizi' ? [2, 3, 4, 5, 6, 7] : [8, 9];
  state.fit = { src: 'sheet', ks, x: right / 2, y: window.innerHeight / 2, w: right - 96, h: window.innerHeight - 220, grow: 1.1 };
}
function sheetClip(p) {
  const xb = 115 - 115 * p;
  sheetPanel.style.clipPath = `polygon(${(xb - 14).toFixed(2)}% 0%, 100% 0%, 100% 100%, ${xb.toFixed(2)}% 100%)`;
}
function sheetIn(d, delay = 0.15) {
  if (reduced) return;
  gsap.fromTo(d.children, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.06, delay, overwrite: true });
}
// le schede dei servizi portano il campo sulla forma della loro area (area k = forma 2 + k), anche quando si
// passa da una scheda all'altra con le frecce; alla chiusura il campo torna alla forma della posizione di scroll
function sheetShape(d) {
  const svc = !!d && d.dataset.group === 'servizi';
  if (svc) {
    const v = 2 + +d.dataset.k;
    if (sheetS.on < 0.01) sheetS.v = v; // all'apertura parte già dalla forma giusta (di solito coincide con lo scroll)
    gsap.to(sheetS, { v, on: 1, duration: reduced ? 0 : 1.1, ease: 'power3.inOut', overwrite: true, onUpdate: updateS });
  } else {
    gsap.to(sheetS, { on: 0, duration: reduced ? 0 : 0.9, ease: 'power3.inOut', overwrite: true, onUpdate: updateS });
  }
}
function mountSheet(d) {
  sheetShape(d);
  if (sheetCur && sheetCur !== d) { gsap.set(sheetCur.children, { clearProps: 'all' }); dossierHome.appendChild(sheetCur); }
  sheetBody.appendChild(d);
  sheetCur = d;
  const g = sheetGroup(d), i = g.indexOf(d);
  sheetCrumb.innerHTML = `${GROUP_LABEL[d.dataset.group]} · <b>${String(i + 1).padStart(2, '0')}</b> / ${String(g.length).padStart(2, '0')}`;
  sheetPrev.disabled = i === 0;
  sheetNext.disabled = i === g.length - 1;
  sheetDlg.removeAttribute('aria-label');
  sheetDlg.setAttribute('aria-labelledby', d.getAttribute('aria-labelledby'));
  sheetPanel.scrollTop = 0;
  // polo dell'ecosistema: si accende nel 3D finché la scheda è aperta
  if (d.dataset.group === 'ecosistema' && field) {
    const h = field.hubs[+d.dataset.k], sc = 1.18 + (1 - 1.18) * T[7];
    state.hi = +d.dataset.k; state.hiPos = [h[0] * sc, h[1] * sc, h[2] * sc]; state.hiR = 1.15; state.hiSheet = true;
  } else if (state.hiSheet) { state.hi = -1; state.hiSheet = false; }
  sheetFit();
  if (decode && !reduced) decode(sheetCrumb.querySelector('b'), String(i + 1).padStart(2, '0'), 0.3);
}
function openSheet(id, { opener = null, push = true } = {}) {
  const d = document.getElementById(id);
  if (!sheetDlg || !d || !d.classList.contains('dossier')) return false;
  if (sheetOpen()) {
    if (d === sheetCur) return true;
    const prev = sheetCur;
    if (push) history.replaceState({ sheet: id }, '', '#' + id);
    const swap = () => { mountSheet(d); sheetIn(d, 0); sheetCur.querySelector('h2').focus({ preventScroll: true }); };
    if (reduced || !prev) swap();
    else gsap.to(prev.children, { opacity: 0, y: -14, duration: 0.22, stagger: 0.02, ease: 'power2.in', overwrite: true, onComplete: swap });
    sound.step(+d.dataset.k);
    return true;
  }
  sheetOpener = opener || document.activeElement;
  closeMenu();
  if (sqlConsole.isOpen) sqlConsole.close();
  mountSheet(d);
  sheetDlg.showModal();
  sheetFit();
  root.classList.add('sheet-open');
  if (lenis) lenis.stop();
  sheetPushed = push;
  if (push) history.pushState({ sheet: id }, '', '#' + id);
  const h2 = d.querySelector('h2');
  h2.tabIndex = -1;
  h2.focus({ preventScroll: true });
  sound.sheet(true);
  buzz(8);
  if (!reduced) {
    const o = { p: 0 };
    sheetClip(0);
    gsap.to(o, { p: 1, duration: 0.95, ease: 'expo.out', onUpdate: () => sheetClip(o.p), onComplete: () => { sheetPanel.style.clipPath = ''; } });
    gsap.fromTo(sheetPanel, { '--edge': 0 }, { '--edge': 1, duration: 1.1, ease: 'expo.out', delay: 0.25 });
    sheetIn(d);
  }
  return true;
}
function closeSheet({ fromHistory = false, after = null } = {}) {
  if (!sheetOpen() || sheetBusy) return;
  if (after) sheetAfter = after;
  // aperta con un nuovo stato nella cronologia: si torna indietro, e la chiusura arriva da popstate
  if (!fromHistory && sheetPushed && history.state && history.state.sheet) { history.back(); return; }
  sheetBusy = true;
  // il campo 3D lascia subito l'inquadratura della scheda e torna a quella della sezione, mentre il pannello esce;
  // la pagina riappare solo quando il pannello è uscito, così i testi della scheda e della pagina non si sovrappongono
  if (state.fit && state.fit.src === 'sheet') state.fit = null;
  if (state.hiSheet) { state.hi = -1; state.hiSheet = false; }
  sheetShape(null);
  sound.sheet(false);
  const done = () => {
    sheetDlg.close();
    root.classList.remove('sheet-open');
    sheetBusy = false;
    sheetPanel.style.clipPath = '';
    if (sheetCur) { gsap.set(sheetCur.children, { clearProps: 'all' }); dossierHome.appendChild(sheetCur); sheetCur = null; }
    if (!sheetPushed && /^#scheda-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (lenis) lenis.start();
    const cb = sheetAfter; sheetAfter = null;
    if (cb) cb();
    else if (sheetOpener && sheetOpener.focus && document.contains(sheetOpener)) sheetOpener.focus({ preventScroll: true });
  };
  if (reduced) { done(); return; }
  const o = { p: 1 };
  if (sheetCur) gsap.to(sheetCur.children, { opacity: 0, x: 24, duration: 0.3, stagger: 0.02, ease: 'power2.in', overwrite: true });
  gsap.to(o, { p: 0, duration: 0.6, ease: 'expo.in', onUpdate: () => sheetClip(o.p), onComplete: done });
}
function stepSheet(dir) {
  if (!sheetCur) return;
  const g = sheetGroup(sheetCur), n = g[g.indexOf(sheetCur) + dir];
  if (n) openSheet(n.id);
}
function openSheetByName(name) {
  const q = name.toLowerCase().trim();
  const num = q.match(/^0?([1-6])$/);
  const d = num ? dossiers.filter((x) => x.dataset.group === 'servizi')[+num[1] - 1]
    : dossiers.find((x) => x.id.includes(q.replace(/[^a-z0-9]+/g, '-'))) || dossiers.find((x) => x.textContent.toLowerCase().includes(q));
  return d ? openSheet(d.id) : false;
}
if (sheetDlg) {
  $$('[data-sheet-open]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); openSheet(a.getAttribute('href').slice(1), { opener: a }); }));
  sheetPrev.addEventListener('click', () => stepSheet(-1));
  sheetNext.addEventListener('click', () => stepSheet(1));
  $('[data-sheet-close]').addEventListener('click', () => closeSheet());
  sheetDlg.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(); });
  // clic fuori dal pannello (sul campo 3D) chiude
  sheetDlg.addEventListener('click', (e) => { if (e.target === sheetDlg) closeSheet(); });
  sheetDlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); stepSheet(e.key === 'ArrowLeft' ? -1 : 1); }
  });
  sheetBody.addEventListener('click', (e) => {
    const link = e.target.closest('[data-sheet-link]');
    if (link) { e.preventDefault(); openSheet(link.getAttribute('href').slice(1)); return; }
    const cta = e.target.closest('[data-sheet-cta]');
    if (cta) {
      e.preventDefault();
      const area = cta.dataset.sheetCta;
      closeSheet({ after: () => {
        const sel = form.elements.area;
        const opt = area && [...sel.options].find((o) => o.text === area);
        if (opt) { sel.value = opt.value || opt.text; sel.dispatchEvent(new Event('change', { bubbles: true })); }
        goTo('#contatti', true);
      } });
      return;
    }
    if (e.target.closest('[data-sheet-drill]')) closeSheet({ after: () => { tabs[1].click(); setTimeout(runDrill, reduced ? 100 : 1500); } });
  });
  window.addEventListener('popstate', () => {
    const id = location.hash.slice(1);
    const d = id && document.getElementById(id);
    if (d && d.classList.contains('dossier')) openSheet(id, { push: false });
    else if (sheetOpen()) closeSheet({ fromHistory: true });
  });
  window.addEventListener('resize', () => { if (sheetOpen()) sheetFit(); });
  // link diretto a una scheda (es. ileven.net/#scheda-alta-affidabilita)
  if (/^#scheda-/.test(location.hash)) bootDone.then(() => setTimeout(() => openSheet(location.hash.slice(1), { push: false }), 300));
}

/* ---------------- scorciatoie da tastiera (disattivabili dalla console: "scorciatoie off") ---------------- */
// 1–7 portano ai capitoli, S accende o spegne il suono, / apre la console
const CHAPTERS = ['#top', '#chi-siamo', '#servizi', '#ecosistema', '#metodo', '#partner', '#prossimo'];
document.addEventListener('keydown', (e) => {
  if (!keysOn() || e.ctrlKey || e.metaKey || e.altKey || sqlConsole.isOpen || sheetOpen() || (menu && !menu.hidden)) return;
  const a = document.activeElement;
  if (a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable)) return;
  if (/^[1-7]$/.test(e.key)) { e.preventDefault(); goTo(CHAPTERS[+e.key - 1], false); }
  else if (e.key === 's' || e.key === 'S') { const b = $('[data-sound]'); if (b) b.click(); }
});

/* ---------------- suono generativo ---------------- */
// attivo per scelta predefinita: prova a partire già al caricamento, altrimenti al primo gesto (alla prima visita
// il gesto è "Entra", alla fine del caricamento); il pulsante con l'equalizzatore lo spegne e la scelta resta salvata
sound.arm();
sound.onChange((on) => {
  $$('[data-sound]').forEach((x) => x.setAttribute('aria-pressed', on ? 'true' : 'false'));
  $$('[data-sound-label]').forEach((x) => { x.textContent = on ? 'Suono attivo' : 'Attiva il suono'; });
});
$$('[data-sound]').forEach((b) => b.addEventListener('click', () => sound.toggle()));
// un segnale per ogni elemento interattivo: al passaggio del mouse e alla pressione (anche al tocco).
// I punti principali hanno ognuno un timbro proprio (vedi HOVER in js/sound.js); tutto il resto un tic leggero
const HOT = 'a[href], button, [role="tab"], select, label[for], .eco__hubs li, .partner, .method__track .step';
const navA = $$('.nav__links a'), tabEls = $$('[role="tab"]'), stepEls = $$('.method__track .step');
function hoverVoice(el) {
  if (el.closest('.nav__logo')) return ['logo'];
  if (navA.includes(el)) return ['nav', navA.indexOf(el)];
  if (tabEls.includes(el)) return ['tab', tabEls.indexOf(el)];
  const hub = el.closest('[data-hubs] li');
  if (hub) return ['hub', hubEls.indexOf(hub)];
  if (el.matches('.btn--primary, .btn--nav')) return ['cta'];
  if (el.matches('.btn--ghost')) return ['cta2'];
  if (el.matches('.area__more, .drill__btn')) return ['more'];
  if (el.matches('[data-console-open]')) return ['cli'];
  const pt = el.closest('.partner');
  if (pt) return ['partner', +pt.dataset.node || 0];
  const st = el.closest('.method__track .step');
  if (st) return ['step', stepEls.indexOf(st)];
  return ['tick'];
}
document.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const el = e.target.closest(HOT);
  if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
  const [kind, i] = hoverVoice(el);
  sound.hover(kind, i);
});
document.addEventListener('pointerdown', (e) => { if (e.target.closest(HOT)) sound.press(); });

/* ---------------- form di contatto (Netlify Forms) ---------------- */
const form = $('[data-form]');
const status = $('[data-form-status]');
const rules = {
  nome: (v) => (v.trim().length >= 2 ? '' : 'Inserisci nome e cognome.'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Inserisci un indirizzo email valido.'),
  messaggio: (v) => (v.trim().length >= 20 ? '' : 'Raccontaci qualcosa in più (almeno 20 caratteri).'),
  privacy: (_, el) => (el.checked ? '' : 'Serve il consenso per poterti rispondere.'),
};
function check(el) {
  const rule = rules[el.name];
  if (!rule) return true;
  const msg = rule(el.value, el);
  const err = $(`#${el.getAttribute('aria-describedby')}`);
  el.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (err) err.textContent = msg;
  return !msg;
}
/* ---------------- il modulo come transazione SQL ---------------- */
// Accanto al modulo, la richiesta prende forma come un INSERT dentro una transazione: COMMIT all'invio,
// ROLLBACK se un vincolo non è rispettato. Niente esce dal browser finché non si invia.
const tx = $('[data-tx]');
const txBox = tx && tx.closest('.tx');
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sqlStr = (v, max = 28) => {
  v = String(v || '').replace(/\s+/g, ' ').trim();
  if (!v) return '<span class="c">NULL</span>';
  const cut = v.length > max ? v.slice(0, max) + '…' : v;
  return `<span class="s">'${esc(cut.replace(/'/g, "''"))}'</span>`;
};
let txTail = '';
function renderTx(tail = txTail) {
  if (!tx) return;
  txTail = tail;
  const d = new FormData(form);
  const msg = String(d.get('messaggio') || '').trim();
  const area = form.elements.area.selectedIndex > 0 ? d.get('area') : '';
  tx.innerHTML = [
    '<span class="k">BEGIN</span>;',
    '<span class="k">INSERT INTO</span> richieste',
    '  (nome, azienda, email, area, messaggio)',
    '<span class="k">VALUES</span> (',
    `  ${sqlStr(d.get('nome'))},`,
    `  ${sqlStr(d.get('azienda'))},`,
    `  ${sqlStr(d.get('email'))},`,
    `  ${sqlStr(area)},`,
    `  ${sqlStr(msg, 34)}  <span class="c">-- ${msg.length} caratteri</span>`,
    ');',
    txTail,
  ].filter(Boolean).join('\n');
}
function txState(cls, tail) {
  if (!txBox) return;
  txBox.classList.remove('is-live', 'is-err', 'is-ok');
  if (cls) txBox.classList.add(cls);
  renderTx(tail);
}
if (tx) {
  renderTx('<span class="c">-- in attesa dei dati…</span>');
  form.addEventListener('input', () => txState('is-live', '<span class="c">-- transazione aperta</span>'));
  form.addEventListener('change', () => txState('is-live', '<span class="c">-- transazione aperta</span>'));
}

// il modulo suona piano: un tocco alla messa a fuoco, la battitura, la casella del consenso
form.addEventListener('focusin', (e) => { if (e.target.matches('input, textarea, select')) sound.focus(); });
form.addEventListener('keydown', (e) => { if (e.target.matches('input:not([type="checkbox"]), textarea') && (e.key.length === 1 || e.key === 'Backspace')) sound.type(); });
Object.keys(rules).forEach((n) => {
  const el = form.elements[n];
  el.addEventListener('blur', () => { if (el.value || el.type === 'checkbox') check(el); });
  el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(el); });
  el.addEventListener('change', () => { if (el.type === 'checkbox') check(el); });
});
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const invalid = Object.keys(rules).map((n) => form.elements[n]).filter((el) => !check(el));
  if (invalid.length) {
    invalid[0].focus();
    sound.rollback();
    status.textContent = 'Controlla i campi evidenziati.';
    txState('is-err', `<span class="e">-- ERRORE 23514: vincolo violato su "${invalid[0].name}"</span>\n<span class="k">ROLLBACK</span>;`);
    return;
  }
  form.classList.add('is-sending');
  status.textContent = 'Invio in corso…';
  txState('is-live', '<span class="k">COMMIT</span>;  <span class="c">-- invio in corso…</span>');
  try {
    const body = new URLSearchParams(new FormData(form)).toString();
    const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    if (!res.ok) throw new Error(String(res.status));
    const snapshot = tx ? tx.innerHTML.replace(/\n<span class="k">COMMIT<\/span>.*$/s, '') : '';
    form.reset();
    if (tx) { tx.innerHTML = snapshot + '\n<span class="k">COMMIT</span>;\n<span class="ok">-- 1 riga inserita. Ti rispondiamo noi.</span>'; txBox.classList.remove('is-live', 'is-err'); txBox.classList.add('is-ok'); }
    status.textContent = 'Grazie, richiesta inviata. Ti ricontatteremo all\'indirizzo che hai indicato.';
    sound.commit();
  } catch (err) {
    const d = new FormData(form);
    const mail = `mailto:info@ileven.net?subject=${encodeURIComponent('Richiesta dal sito — ' + (d.get('area') || 'contatto'))}&body=${encodeURIComponent(`${d.get('messaggio')}\n\n${d.get('nome')}${d.get('azienda') ? ' — ' + d.get('azienda') : ''}\n${d.get('email')}`)}`;
    txState('is-err', '<span class="e">-- ERRORE: connessione non riuscita</span>\n<span class="k">ROLLBACK</span>;  <span class="c">-- scrivi a info@ileven.net</span>');
    sound.rollback();
    status.innerHTML = `Invio non riuscito. Puoi scriverci direttamente a <a href="${mail}">info@ileven.net</a>.`;
  } finally {
    form.classList.remove('is-sending');
  }
});

const yearEl = $('[data-year]');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

/* ---------------- campo 3D, caricato dopo il primo paint ---------------- */
function startIntro() {
  if (reduced) { state.intro = 1; updateS(); return; }
  gsap.to(state, { intro: 1, duration: 2.6, ease: 'power3.inOut', delay: 0.15, onUpdate: updateS });
  // se l'utente scorre prima della fine, l'intro si chiude subito
  const hurry = () => { if (state.intro < 1) gsap.to(state, { intro: 1, duration: 0.5, ease: 'power2.out', overwrite: true, onUpdate: updateS }); };
  window.addEventListener('wheel', hurry, { once: true, passive: true });
  window.addEventListener('touchmove', hurry, { once: true, passive: true });
}

async function loadField() {
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  const tier = mobile ? 'low' : cores <= 4 || mem <= 4 ? 'mid' : 'high';
  try {
    const mod = await import('./js/field.js');
    const { createField } = mod;
    bootLine('motore 3D: modulo importato');
    bootProgress(70);
    field = await createField({ canvas: $('#gl'), state, mobile, reduced, logoUrl: 'media/brand/ileven-logo.png', tier });
    root.classList.add('is-field');
    syncActive();
    computeNodes();
    ScrollTrigger.addEventListener('refresh', computeNodes);
    ScrollTrigger.addEventListener('refresh', measureHubs);
    bootLine(`motore 3D: three.js r${field.rev} · ${field.count.toLocaleString('it-IT')} particelle, una draw call`);
    bootLine('segno: campionato dal logo ufficiale');
    bootProgress(95);
    finishBoot();
    // con il prologo l'intro del campo è legata allo scroll (syncPro), non al tempo
    if (proST) syncPro(proST.progress); else bootDone.then(startIntro);
    gsap.ticker.add(placeHubs);
    gsap.ticker.add(fitServices);
    gsap.ticker.add(fitEcoMobile);
    gsap.ticker.add(placeTwins);
  } catch (err) {
    console.warn('WebGL non disponibile, versione statica', err);
    root.classList.add('no-webgl');
    state.intro = 1;
    bootLine('3D non disponibile: versione statica');
    finishBoot();
  }
}

// etichette dei poli dell'ecosistema, agganciate alla proiezione 3D
let hubSize = [], edge = 16, headBottom = 0;
const ecoText = $('.eco__text'), ecoHead = $('.eco__head');
function measureHubs() {
  hubSize = hubEls.map((el) => [el.offsetWidth, el.offsetHeight]);
  edge = Math.max(20, Math.min(72, window.innerWidth * 0.042));
  const head = $('.eco__head');
  headBottom = mobile ? head.offsetTop + head.offsetHeight + 8 : 0;
}
function placeHubs() {
  if (!ecoOn || !field) return;
  if (!hubSize.length) measureHubs();
  const f = T[7];
  const appear = clamp01((ecoP - 0.02) / 0.15);
  const headRect = !mobile && ecoHead ? ecoHead.getBoundingClientRect() : null;
  const W = window.innerWidth, H = window.innerHeight;
  const topLimit = Math.max(headBottom, 84), bottomLimit = H - 64;
  const sc = 1.18 + (1 - 1.18) * f;
  // sfere dei poli proiettate sullo schermo: centro e raggio in px (con margine per l'alone)
  const circles = field.hubs.map((h, i) => {
    const rad = (0.42 + (0.3 - 0.42) * f) * (state.hi === i ? 1.3 : 1) + 0.12;
    const c = field.project([h[0] * sc, h[1] * sc, 0]);
    const q = field.project([h[0] * sc + rad, h[1] * sc, 0]);
    return { x: c.x, y: c.y, r: Math.hypot(q.x - c.x, q.y - c.y) };
  });
  const hitsCircle = (x, y, w, hh) => circles.some((c) => {
    const nx = Math.max(x, Math.min(c.x, x + w)), ny = Math.max(y, Math.min(c.y, y + hh));
    return Math.hypot(nx - c.x, ny - c.y) < c.r;
  });
  const hitsHead = (x, y, w, hh) => headRect && x < headRect.right + 12 && x + w > headRect.left && y < headRect.bottom + 8 && y + hh > headRect.top - 8;
  field.hubs.forEach((h, i) => {
    const el = hubEls[i];
    const w = hubSize[i][0], hh = hubSize[i][1];
    const c = circles[i], gap = mobile ? 8 : 14;
    const len = Math.hypot(h[0], h[1]), ux = h[0] / len, uy = h[1] / len;
    const at = {
      r: [c.x + c.r + gap, c.y - hh / 2, 'is-l'],
      l: [c.x - c.r - gap - w, c.y - hh / 2, 'is-r'],
      t: [c.x - w / 2, c.y - c.r - gap - hh, 'is-c'],
      b: [c.x - w / 2, c.y + c.r + gap, 'is-c'],
    };
    // lato preferito: verso l'esterno del pentagono; poi gli altri, finché uno non tocca né sfere né testo
    const first = Math.abs(ux) > 0.7 ? (ux > 0 ? 'r' : 'l') : (uy > 0 ? 't' : 'b');
    const order = [first, ...['t', 'b', 'r', 'l'].filter((k) => k !== first)];
    let pick = null;
    for (const k of order) {
      const [x, y] = at[k];
      if (x < 12 || x + w > W - 12 || y < topLimit || y + hh > bottomLimit) continue;
      if (hitsCircle(x, y, w, hh) || hitsHead(x, y, w, hh)) continue;
      pick = at[k]; break;
    }
    if (!pick) {
      const [x, y, cls] = at[first];
      pick = [Math.max(12, Math.min(W - 12 - w, x)), Math.max(topLimit, Math.min(bottomLimit - hh, y)), cls];
    }
    if (el._side !== pick[2]) { el.classList.remove('is-l', 'is-r', 'is-c'); el.classList.add(pick[2]); el._side = pick[2]; }
    el.style.transform = `translate3d(${pick[0].toFixed(1)}px, ${pick[1].toFixed(1)}px, 0)`;
    el.style.opacity = String(appear);
  });
  if (!reduced) {
    const c = clamp01((ecoP - 0.62) / 0.2);
    claim.style.opacity = String(c);
    claim.style.transform = `translateY(${(1 - c) * 30}px)`;
  }
}

bootLine('ileven // avvio del sistema');
bootProgress(12);
if (document.fonts) document.fonts.ready.then(() => { bootLine('tipografia: Host Grotesk variabile, Geist Mono · ok'); bootProgress(35); });
const onLoaded = () => { bootLine('documento caricato · ok'); bootProgress(55); };
if (document.readyState === 'complete') onLoaded(); else window.addEventListener('load', onLoaded, { once: true });
if (booting) setTimeout(finishBoot, 4000); // il sito non resta mai fermo sul boot
if (webgl) {
  const go = () => loadField();
  if (document.readyState === 'complete') requestAnimationFrame(go);
  else window.addEventListener('load', () => requestAnimationFrame(go), { once: true });
} else {
  state.intro = 1;
  bootLine('3D non disponibile: versione statica');
  window.addEventListener('load', finishBoot, { once: true });
  if (document.readyState === 'complete') finishBoot();
}

window.addEventListener('load', () => ScrollTrigger.refresh());
document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
