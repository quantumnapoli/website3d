// Joseph Capriati — "Metamorfosi".
// Regia: 1) Dance with me (sequenza live) → 2) il volto si apre a iride sopra la folla e va in frantumi →
// 3) i frammenti diventano un disco che cambia formato a ogni uscita → 4) la storia sul disco gigante →
// 5) l'etichetta cremisi riempie lo schermo: booking.
// Un solo loop (ticker GSAP) guida Lenis, ScrollTrigger, sequenze di fotogrammi e WebGL.
// Tutte le sezioni bloccate usano position: sticky, quindi nessun pin-spacer e nessun ricalcolo a catena.
import {
  gsap, ScrollTrigger, smoothScroll, createStage, autoReveal, boot,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';
import { createRecords, TRACKS } from './records.js';

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lin = (p, a, b, x = 0, y = 1) => x + (y - x) * clamp01((p - a) / (b - a));
const finePointer = window.matchMedia('(pointer: fine)').matches;

const lenis = smoothScroll();
customCursor();
// il cursore personalizzato compare al primo movimento del puntatore (non resta fermo nell'angolo)
window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') document.documentElement.classList.add('has-pointer'); }, { passive: true });
document.documentElement.addEventListener('mouseleave', () => document.documentElement.classList.remove('has-pointer'));
if (!reducedMotion) autoReveal();   // con movimento ridotto i blocchi restano fermi al loro posto

/* ------------------------------------------------------------------ */
/* Sequenza di fotogrammi su canvas                                    */
/* ------------------------------------------------------------------ */
// WebP scaricati come blob (6 alla volta) e decodificati fuori dal thread principale in una finestra mobile;
// avanzamento decimale con dissolvenza tra fotogrammi vicini; si ridisegna solo se serve.
class FrameSequence {
  constructor(section, { dir, count, ahead = 10, behind = 5, map = (p) => p }) {
    this.map = map;           // avanzamento scroll -> avanzamento sequenza (0..1)
    this.section = section;
    this.canvas = $('.seq__canvas', section);
    this.bar = $('.seq__bar i', section);
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.count = count;
    this.urls = Array.from({ length: count }, (_, i) => `${dir}/${String(i + 1).padStart(3, '0')}.webp`);
    this.blobs = new Array(count);
    this.bitmaps = new Map();
    this.pending = new Set();
    this.ahead = ahead;
    this.behind = behind;
    this.frame = 0;          // fotogramma decimale richiesto dallo scroll
    this.drawn = -1;         // ultimo fotogramma disegnato
    this.dirty = true;
    this.visible = false;
    this.progress = 0;
    this.listeners = [];
    this.loading = null;

    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);

    ScrollTrigger.create({
      trigger: section, start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => this.setProgress(self.progress),
      onRefresh: (self) => this.setProgress(self.progress),
    });
    // visibile anche durante l'ingresso e l'uscita dello stage sticky
    ScrollTrigger.create({
      trigger: section, start: 'top bottom', end: 'bottom top',
      onToggle: (self) => { this.visible = self.isActive; if (self.isActive) { this.dirty = true; this.load(); } },
    });
  }

  onProgress(fn) { this.listeners.push(fn); }

  setProgress(p) {
    this.progress = p;
    this.frame = this.map(p) * (this.count - 1);
    if (this.bar) this.bar.style.transform = `scaleX(${p})`;
    this.listeners.forEach((fn) => fn(p));
  }

  // scarica tutti i blob (compressi, leggeri): prima un fotogramma ogni 4, poi gli altri
  load() {
    if (this.loading) return this.loading;
    const first = [], rest = [];
    for (let i = 0; i < this.count; i++) (i % 4 === 0 ? first : rest).push(i);
    const queue = [...first, ...rest];
    const ready = new Promise((r) => { this.firstDone = r; });
    const worker = async () => {
      while (queue.length) {
        const i = queue.shift();
        try {
          const res = await fetch(this.urls[i]);
          if (res.ok) this.blobs[i] = await res.blob();
        } catch (e) { /* fotogramma mancante: si usa il più vicino */ }
        if (!this.blobs[i] && i === 0) this.firstDone(); // il loader non resta appeso
        if (i === 0 || Math.abs(i - this.frame) <= this.ahead) this.decode(i);
      }
    };
    Promise.all(Array.from({ length: 6 }, worker));
    this.loading = ready;
    return ready;
  }

  decode(i) {
    if (i < 0 || i >= this.count || this.bitmaps.has(i) || this.pending.has(i) || !this.blobs[i]) return;
    this.pending.add(i);
    const done = (bmp) => {
      this.pending.delete(i);
      if (!bmp) return;
      // se nel frattempo lo scroll è andato lontano, non serve tenerlo
      if (Math.abs(i - this.frame) > this.ahead + this.behind + 6) { bmp.close && bmp.close(); return; }
      const firstOne = this.bitmaps.size === 0;
      this.bitmaps.set(i, bmp);
      this.dirty = true;
      if (firstOne) this.resize();       // densità del canvas calcolata sul fotogramma reale
      if (i === 0) this.firstDone();
    };
    if (window.createImageBitmap) createImageBitmap(this.blobs[i]).then(done, () => done(null));
    else {
      const im = new Image();
      im.src = URL.createObjectURL(this.blobs[i]);
      im.decode().then(() => done(im), () => done(null));
    }
  }

  // tiene decodificati solo i fotogrammi vicini a quello corrente (memoria contenuta)
  keepWindow() {
    const c = Math.round(this.frame);
    for (let i = c - this.behind; i <= c + this.ahead; i++) this.decode(i);
    for (const [i, bmp] of this.bitmaps) {
      if (i < c - this.behind - 2 || i > c + this.ahead + 2) { bmp.close && bmp.close(); this.bitmaps.delete(i); }
    }
  }

  nearest(i) {
    if (this.bitmaps.has(i)) return i;
    for (let d = 1; d < this.count; d++) {
      if (this.bitmaps.has(i - d)) return i - d;
      if (this.bitmaps.has(i + d)) return i + d;
    }
    return -1;
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    const bmp = this.bitmaps.values().next().value;
    // densità: mai oltre la risoluzione reale del fotogramma né oltre 1.5×
    const iw = bmp ? bmp.width : 1280, ih = bmp ? bmp.height : 720;
    const s = Math.max(w / iw, h / ih);
    const k = Math.min(Math.min(window.devicePixelRatio || 1, 1.5), Math.max(1, 1 / s));
    const cw = Math.round(w * k), ch = Math.round(h * k);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.dirty = true;
  }

  cover(bmp, alpha) {
    const { width: cw, height: ch } = this.canvas;
    const s = Math.max(cw / bmp.width, ch / bmp.height);
    const w = bmp.width * s, h = bmp.height * s;
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(bmp, (cw - w) / 2, (ch - h) / 2, w, h);
  }

  tick() {
    if (!this.visible || !this.loading) return;
    this.keepWindow();
    if (!this.dirty && Math.abs(this.frame - this.drawn) < 0.004) return;
    const i = Math.floor(this.frame);
    const a = this.frame - i;
    const base = this.nearest(i);
    if (base < 0) return;
    this.cover(this.bitmaps.get(base), 1);
    // dissolvenza sul fotogramma successivo: lo scroll lento non "scatta" tra un fotogramma e l'altro
    if (base === i && a > 0.02 && this.bitmaps.has(i + 1)) this.cover(this.bitmaps.get(i + 1), a);
    this.ctx.globalAlpha = 1;
    this.drawn = this.frame;
    this.dirty = false;
    if (!this.section.classList.contains('is-live')) this.section.classList.add('is-live');
  }
}

/* ------------------------------------------------------------------ */
/* Testo spezzato: lettere e parole mascherate                         */
/* ------------------------------------------------------------------ */
// lettere dentro una riga mascherata (la riga ha overflow: hidden)
function splitLetters(el) {
  const text = el.textContent;
  el.textContent = '';
  return [...text].map((ch) => {
    const i = document.createElement('i');
    i.textContent = ch;
    el.appendChild(i);
    return i;
  });
}
// parole mascherate una per una; il testo intero resta per gli screen reader
function splitWords(el) {
  const text = el.textContent.trim();
  const words = text.split(/\s+/);
  el.textContent = '';
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = text;
  el.appendChild(sr);
  return words.map((w, k) => {
    const out = document.createElement('span');
    out.className = 'wd';
    out.setAttribute('aria-hidden', 'true');
    const inner = document.createElement('span');
    inner.textContent = w;
    out.appendChild(inner);
    el.appendChild(out);
    if (k < words.length - 1) el.appendChild(document.createTextNode(' '));
    return inner;
  });
}

/* ------------------------------------------------------------------ */
/* Scheda dell'uscita attiva                                           */
/* ------------------------------------------------------------------ */
const releases = $$('.rec').map((el) => ({ el, btn: $('.rec__btn', el), ...el.dataset }));
const field = Object.fromEntries($$('[data-rec]').map((el) => [el.dataset.rec, el]));
const titleEl = field.title;
let recIdx = -1, titleText = '', swapTl = null;

function buildTitle(text) {
  titleEl.textContent = '';
  const letters = [];
  text.split(' ').forEach((word, k, all) => {
    const w = document.createElement('span');
    w.className = 'tw';
    [...word].forEach((ch) => {
      const l = document.createElement('span');
      l.className = 'tl';
      const i = document.createElement('i');
      i.textContent = ch;
      l.appendChild(i);
      w.appendChild(l);
      letters.push(i);
    });
    titleEl.appendChild(w);
    if (k < all.length - 1) titleEl.appendChild(document.createTextNode(' '));
  });
  return letters;
}

// cambia i dati della scheda: le lettere del titolo escono ed entrano in ordine casuale (catalogo GSAP 046),
// il titolo resta fermo quando l'uscita cambia solo formato (le tre edizioni di Metamorfosi)
function showRelease(i) {
  if (i === recIdx) return;
  const first = recIdx < 0;
  recIdx = i;
  const r = releases[i];
  releases.forEach((x, k) => {
    x.el.classList.toggle('is-on', k === i);
    if (k === i) x.btn.setAttribute('aria-current', 'true'); else x.btn.removeAttribute('aria-current');
  });
  root.style.setProperty('--accent', r.accent);
  const els = [field.n, field.format, field.credit, field.year, field.note];
  const vals = [String(i + 1).padStart(2, '0'), r.format, r.credit, r.year, r.note];
  if (swapTl) swapTl.kill();
  const changed = els.filter((el, k) => el.textContent !== vals[k]);
  const same = els.filter((el) => !changed.includes(el));
  if (same.length) gsap.set(same, { yPercent: 0, autoAlpha: 1 });
  const titleChanged = r.title !== titleText;
  // se il titolo non cambia le sue lettere non si toccano: potrebbero essere ancora in ingresso
  const old = titleChanged ? $$('i', titleEl) : [];
  if (old.length) gsap.killTweensOf(old);
  swapTl = gsap.timeline();
  if (!first) {
    if (changed.length) swapTl.to(changed, { yPercent: -70, autoAlpha: 0, duration: 0.18, ease: 'power2.in' }, 0);
    if (titleChanged && old.length) swapTl.to(gsap.utils.shuffle(old), { yPercent: -112, duration: 0.2, ease: 'power2.in', stagger: 0.007 }, 0);
  }
  swapTl.add(() => {
    els.forEach((el, k) => { el.textContent = vals[k]; });
    if (!titleChanged) return;
    titleText = r.title;
    gsap.fromTo(gsap.utils.shuffle(buildTitle(r.title)), { yPercent: 112 }, { yPercent: 0, duration: 0.8, ease: 'power4.inOut', stagger: 0.016 });
  }, first ? 0 : 0.26);
  if (changed.length) swapTl.fromTo(changed, { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.4, ease: 'power3.out', stagger: 0.03 }, '>');
}

/* ------------------------------------------------------------------ */
/* Movimento ridotto: pagina statica, niente regia                     */
/* ------------------------------------------------------------------ */
if (reducedMotion) {
  root.dataset.theme = 'ink';
  boot([]);
} else {
  run();
}

function run() {
  const set = isMobile ? 'm' : 'd';
  const liveEl = $('#live'), faceEl = $('#face'), recEl = $('#music'), storyEl = $('#story');
  const gl = $('#gl');

  /* -------------------------------------------------------------- */
  /* Stato condiviso con la scena WebGL e scelta del blocco di colore */
  /* -------------------------------------------------------------- */
  // D lo leggono gli shader a ogni fotogramma: lo scrivono le timeline legate allo scroll
  const D = { on: false, shards: 0, intro: 0, rel: 0, flood: 0, story: 0, red: 0, track: TRACKS[0], vel: 0 };
  const P = { face: 0, rec: 0, story: 0 };          // avanzamento delle sezioni (0..1)
  const U = 8.35, REL0 = 2.1;                        // dischi: durata in "unità" e posizione della prima uscita
  const T = 6;                                       // storia: durata in unità
  const T_INK = 8.25 / U, T_RED = 5.93 / T;          // da qui il disco / l'etichetta coprono tutto lo schermo
  const NAV_INK = 8.12 / U, NAV_RED = 5.45 / T;      // la barra cambia colore un attimo prima: il disco le è già sotto
  const NAV_OFF = 7.62 / U;                          // mentre il disco nero le passa sotto, la barra si fa da parte

  // senza WebGL non c'è il disco a coprire il cambio: fondo e barra cambiano insieme, in dissolvenza
  const hasGL = webglAvailable();
  const navInk = hasGL ? NAV_INK : T_INK, navRed = hasGL ? NAV_RED : T_RED;

  function direct() {
    const theme = P.story >= T_RED ? 'red' : P.rec >= T_INK ? 'ink' : P.face > 0.6 ? 'stone' : 'ink';
    const nav = P.story >= navRed ? 'red' : P.rec >= navInk ? 'dark' : P.face > 0.63 ? 'light' : 'dark';
    if (root.dataset.theme !== theme) root.dataset.theme = theme;
    if (root.dataset.nav !== nav) root.dataset.nav = nav;
    // né il testo scuro né quello chiaro si leggono mentre il bordo del disco attraversa la barra
    root.classList.toggle('nav-off', hasGL && P.rec >= NAV_OFF && P.rec < NAV_INK);
    // il canvas WebGL lavora solo dove si vede: dalla dissolvenza del volto al cremisi pieno
    const on = P.face > 0.84 && P.story < 0.999;
    if (on !== D.on) { D.on = on; gl.style.visibility = on ? 'visible' : 'hidden'; }
  }
  gl.style.visibility = 'hidden';

  /* -------------------------------------------------------------- */
  /* 1. Dance with me                                                */
  /* -------------------------------------------------------------- */
  // 0-8%: primo fotogramma fermo (titolo); 8-26%: si entra nel volto (fotogrammi 1-41);
  // 26-80%: consolle, palco e folla (41-121); ultimo 25%: l'iride del volto si apre sopra la folla.
  const liveMap = (p) => (p < 0.08 ? 0 : p < 0.26 ? lin(p, 0.08, 0.26, 0, 40 / 120) : lin(p, 0.26, 0.8, 40 / 120, 1));
  const liveSeq = new FrameSequence(liveEl, { dir: `media/live/${set}`, count: +liveEl.dataset.frames, map: liveMap });
  liveSeq.visible = true;
  liveSeq.load();

  gsap.set('.dance__in', { autoAlpha: 0 });
  gsap.set('.live__meta > *', { autoAlpha: 0 });
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: liveEl, start: 'top top', end: 'bottom bottom', scrub: true } })
    .to({}, { duration: 1 }, 0)
    // "Dance" sale dietro la testa e sparisce, "With me" scende: poi via la sagoma, e la ripresa si muove
    .to('.dance--back .dance__word', { yPercent: -42, scale: 1.1, autoAlpha: 0, duration: 0.068, ease: 'power1.in' }, 0.004)
    .to('.dance--front .dance__word', { yPercent: 70, autoAlpha: 0, duration: 0.068, ease: 'power1.in' }, 0.004)
    .to('.live__meta', { autoAlpha: 0, y: 16, duration: 0.04 }, 0.008)
    .to('.live__cut', { autoAlpha: 0, duration: 0.008 }, 0.072)
    .to('.live .seq__shade', { opacity: 0.75, duration: 0.1 }, 0.08)
    // sulla folla la frase torna intera, parola per parola
    .fromTo('.live__line b', { yPercent: 112 }, { yPercent: 0, duration: 0.07, stagger: 0.028, ease: 'power3.out' }, 0.5)
    .fromTo($('.seq__canvas', liveEl), { scale: 1 }, { scale: 1.08, duration: 0.42, ease: 'sine.in' }, 0.58);

  // parallasse su tre piani col puntatore (catalogo GSAP 002): parola dietro, foto e sagoma, parola davanti.
  // Su touch non c'è puntatore: i tre piani si separano già con lo scroll (la parola dietro sale, quella davanti scende).
  if (finePointer) {
    const amount = { back: -16, media: 7, front: 24 };
    const layers = $$('[data-depth]', liveEl).map((el) => ({
      k: amount[el.dataset.depth],
      x: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3' }),
    }));
    window.addEventListener('pointermove', (e) => {
      if (window.scrollY > window.innerHeight * 1.2) return;
      const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      layers.forEach((l) => { l.x(nx * l.k * 2); l.y(ny * l.k * 1.2); });
    }, { passive: true });
  }

  /* -------------------------------------------------------------- */
  /* 2. Il volto                                                     */
  /* -------------------------------------------------------------- */
  // 0-28%: l'iride si apre (fotogramma fermo); 24-90%: il volto si incrina e va in frantumi; 90-100%: lo stage
  // sfuma e sotto ci sono già i frammenti in WebGL sullo stesso grigio.
  const faceSeq = new FrameSequence(faceEl, { dir: `media/hero/${set}`, count: +faceEl.dataset.frames, map: (p) => lin(p, 0.24, 0.9) });
  const faceStage = $('.seq__stage', faceEl);
  gsap.fromTo(faceStage, { '--iris': '0%' }, {
    '--iris': '75%', ease: 'power1.inOut',
    scrollTrigger: { trigger: faceEl, start: 'top top', end: () => `+=${window.innerHeight}`, scrub: true, invalidateOnRefresh: true },
  });
  const faceLetters = $$('[data-face-line]').flatMap((line) => { line.setAttribute('aria-hidden', 'true'); return splitLetters(line); });
  const faceSmall = ['.face__copy .eyebrow', '.face__subs'];
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: faceEl, start: 'top top', end: 'bottom bottom', scrub: true } })
    .to({}, { duration: 1 }, 0)
    .fromTo(faceLetters, { yPercent: 112 }, { yPercent: 0, duration: 0.06, stagger: 0.003, ease: 'power3.out' }, 0.2)
    .fromTo(faceSmall, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.05, stagger: 0.01 }, 0.26)
    // il nome va in frantumi col volto: le lettere cadono in ordine casuale (catalogo GSAP 027)
    .to(faceLetters, {
      yPercent: 118, rotation: () => gsap.utils.random(-24, 24), duration: 0.07, ease: 'power1.in',
      stagger: { each: 0.004, from: 'random' }, immediateRender: false,
    }, 0.5)
    .to(faceSmall, { autoAlpha: 0, duration: 0.05, immediateRender: false }, 0.49)
    .to('.face .seq__shade', { autoAlpha: 0, duration: 0.14 }, 0.5)
    .to('.face .seq__bar', { autoAlpha: 0, duration: 0.05 }, 0.86)
    .to(faceStage, { autoAlpha: 0, duration: 0.09 }, 0.9);

  const subs = $$('.face__sub');
  let subIdx = 0;
  faceSeq.onProgress((p) => {
    P.face = p;
    direct();
    const k = p < 0.4 ? 0 : 1;
    if (k === subIdx) return;
    subIdx = k;
    subs.forEach((s, j) => s.classList.toggle('is-on', j === k));
  });

  /* -------------------------------------------------------------- */
  /* 3. I dischi                                                     */
  /* -------------------------------------------------------------- */
  showRelease(0);
  const recTl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: recEl, start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate: (s) => recProgress(s.progress), onRefresh: (s) => recProgress(s.progress),
    },
  });
  function recProgress(p) {
    P.rec = p;
    direct();
    showRelease(Math.round(clamp01((p * U - REL0) / 5) * 5));
  }
  const recUi = ['.rec-panel', '.rec-list', '.rec-hint'];
  recTl.to({}, { duration: U }, 0)
    // ponte: i frammenti del volto si raccolgono nel disco, il grigio del fotogramma schiarisce nella pietra
    .to(D, { shards: 1, duration: 1.05, ease: 'power1.inOut' }, 0)
    .fromTo('.bgfx__tone', { opacity: 1 }, { opacity: 0, duration: 0.85 }, 0)
    .fromTo('.rec-intro .eyebrow', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.2 }, 0.4)
    .fromTo('.rec-intro .ln > span', { yPercent: 106 }, { yPercent: 0, duration: 0.4, stagger: 0.1, ease: 'power3.out' }, 0.42)
    .fromTo('.rec-intro .lede', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 0.7)
    // esce il titolo di sezione: dal disco esce la copertina, entra la scheda della prima uscita
    .to('.rec-intro', { autoAlpha: 0, yPercent: -10, duration: 0.25, ease: 'power1.in' }, 1.42)
    .to(D, { intro: 1, duration: 0.62, ease: 'power1.inOut' }, 1.48)
    .fromTo(recUi, { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: 0.28, stagger: 0.05, ease: 'power2.out' }, 1.74)
    // le sei uscite: metà di ogni tratto è sosta, metà è il cambio di formato
    .to(D, { rel: 5, duration: 5 }, REL0)
    // chiusura: via i testi, il disco cresce fino a riempire lo schermo di nero
    .to(recUi, { autoAlpha: 0, y: -26, duration: 0.25, ease: 'power1.in', immediateRender: false }, 7.34)
    .to(D, { flood: 1, duration: 0.8, ease: 'power1.in' }, 7.4);

  // indice: un clic porta alla sosta di quell'uscita
  releases.forEach((r, i) => r.btn.addEventListener('click', () => {
    const st = recTl.scrollTrigger;
    const y = st.start + ((REL0 + i) / U) * (st.end - st.start);
    if (lenis) lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: 'smooth' });
  }));

  /* -------------------------------------------------------------- */
  /* 4. La storia                                                    */
  /* -------------------------------------------------------------- */
  const chapters = $$('.chapter');
  const ticks = $$('.story__ticks i');
  const storyTl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: storyEl, start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate: (s) => storyProgress(s.progress), onRefresh: (s) => storyProgress(s.progress),
    },
  });
  let chapIdx = -2;
  function storyProgress(p) {
    P.story = p;
    direct();
    const u = p * T;
    const k = u < 1.25 ? -1 : Math.min(2, Math.floor(u - 1.25));
    if (k === chapIdx) return;
    chapIdx = k;
    ticks.forEach((t, j) => t.classList.toggle('is-on', j <= k));
  }
  storyTl.to({}, { duration: T }, 0)
    // il disco che riempiva lo schermo si allontana e resta come giradischi gigante
    .to(D, { story: 1, duration: 0.8, ease: 'power1.out' }, 0)
    .fromTo('.story__head .eyebrow', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.2 }, 0.22)
    .fromTo('.story__head .ln > span', { yPercent: 106 }, { yPercent: 0, duration: 0.4, stagger: 0.1, ease: 'power3.out' }, 0.25)
    .fromTo('.story__head .lede', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 0.5)
    .to('.story__head', { autoAlpha: 0, yPercent: -8, duration: 0.22, ease: 'power1.in' }, 1.05)
    .fromTo('.story__ticks', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 1.2);
  // tre capitoli come tre brani: il testo si accende parola per parola (catalogo GSAP 006) e sul disco si illumina la fascia
  chapters.forEach((ch, k) => {
    const s = 1.3 + k;
    const words = splitWords($('p', ch));
    storyTl
      .to(D, { track: TRACKS[k], duration: 0.3, ease: 'power1.inOut' }, s - 0.12)
      .fromTo($('.chapter__n', ch), { autoAlpha: 0, xPercent: -14 }, { autoAlpha: 1, xPercent: 0, duration: 0.3, ease: 'power2.out' }, s)
      .fromTo($('h3 .ln > span', ch), { yPercent: 106 }, { yPercent: 0, duration: 0.34, ease: 'power3.out' }, s + 0.04)
      .fromTo(words, { yPercent: 112 }, { yPercent: 0, duration: 0.22, stagger: { amount: 0.3 }, ease: 'power3.out' }, s + 0.14)
      .to(ch, { autoAlpha: 0, yPercent: -8, duration: 0.2, ease: 'power1.in' }, s + 0.82);
  });
  // la citazione, parola per parola (catalogo GSAP 005), poi l'etichetta cremisi riempie lo schermo
  const quoteWords = splitWords($('.quote p'));
  storyTl
    .to(D, { track: TRACKS[3], duration: 0.3, ease: 'power1.inOut' }, 4.18)
    .to('.story__ticks', { autoAlpha: 0, duration: 0.15, immediateRender: false }, 4.2)
    .fromTo(quoteWords, { yPercent: 112 }, { yPercent: 0, duration: 0.26, stagger: { amount: 0.42 }, ease: 'power3.out' }, 4.3)
    .fromTo('.quote footer', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.2 }, 4.9)
    .to('.quote', { autoAlpha: 0, yPercent: -8, duration: 0.24, ease: 'power1.in' }, 5.14)
    .to(D, { red: 1, duration: 0.7, ease: 'power1.in' }, 5.2);

  /* -------------------------------------------------------------- */
  /* 5. Booking: due righe opposte, velocità legata allo scroll (catalogo GSAP 024) */
  /* -------------------------------------------------------------- */
  const rows = $$('.marquee__row').map((row) => {
    const track = $('.marquee__track', row);
    track.innerHTML += track.innerHTML; // duplicato per il loop continuo
    return { track, dir: +row.dataset.dir, x: 0, w: 0 };
  });
  let marqueeOn = false;
  ScrollTrigger.create({ trigger: '.marquee', start: 'top bottom', end: 'bottom top', onToggle: (s) => { marqueeOn = s.isActive; } });
  const measure = () => rows.forEach((r) => { r.w = r.track.scrollWidth / 2; });
  measure();
  window.addEventListener('resize', measure);
  if (document.fonts) document.fonts.ready.then(measure);

  /* -------------------------------------------------------------- */
  /* WebGL                                                           */
  /* -------------------------------------------------------------- */
  let rec = null;
  if (hasGL) {
    const stage = createStage({ fov: 35, cameraPosition: [0, 0, 6] });
    rec = createRecords(stage, D);
  } else {
    noWebGLFallback();
  }

  // trascinare il disco lo fa girare (col dito basta lo spostamento orizzontale: quello verticale resta scroll)
  const hint = $('[data-hint]');
  if (hint && !finePointer) hint.textContent = 'Swipe to spin';
  if (rec) {
    const pin = $('.records__pin');
    let drag = null;
    pin.addEventListener('pointerdown', (e) => {
      if (!D.on || D.flood > 0 || e.target.closest('button, a')) return;
      const c = rec.discPx();
      if (Math.hypot(e.clientX - c.x, e.clientY - c.y) > c.r * 1.05) return;
      drag = { c, a: Math.atan2(e.clientY - c.y, e.clientX - c.x), x: e.clientX, t: performance.now(), touch: e.pointerType === 'touch' };
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const now = performance.now(), dt = (now - drag.t) / 1000;
      drag.t = now;
      if (drag.touch) {
        rec.spinBy((e.clientX - drag.x) * 0.012, dt);
        drag.x = e.clientX;
      } else {
        const a = Math.atan2(e.clientY - drag.c.y, e.clientX - drag.c.x);
        let d = a - drag.a;
        if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
        drag.a = a;
        rec.spinBy(d, dt);
      }
    }, { passive: true });
    const end = () => { drag = null; };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  /* -------------------------------------------------------------- */
  /* Loop                                                            */
  /* -------------------------------------------------------------- */
  gsap.ticker.add((t, dt) => {
    liveSeq.tick();
    faceSeq.tick();
    const v = lenis ? gsap.utils.clamp(-60, 60, lenis.velocity) : 0;
    D.vel = v;
    if (!marqueeOn) return;
    rows.forEach((r) => {
      // verso di base invertito quando si scorre verso l'alto, spinta proporzionale alla velocità
      r.x -= r.dir * (0.06 * dt * (v < 0 ? -1 : 1) + v * 0.35);
      if (r.x <= -r.w) r.x += r.w;
      if (r.x > 0) r.x -= r.w;
      r.track.style.transform = `translate3d(${r.x}px,0,0)`;
    });
  });

  // pulsanti magnetici (solo puntatore fine)
  if (finePointer) {
    $$('[data-magnetic]').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.25);
        yTo((e.clientY - r.top - r.height / 2) * 0.35);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* -------------------------------------------------------------- */
  /* Avvio: loader fino al primo fotogramma, poi "Dance" sale da dietro di lui */
  /* -------------------------------------------------------------- */
  boot([liveSeq.loading], {
    onReady: () => {
      liveSeq.resize();
      faceSeq.resize();
      if (rec) rec.layout();
      gsap.fromTo('.dance--back .dance__in', { yPercent: 34, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.5, ease: 'expo.out', delay: 0.25 });
      gsap.fromTo('.dance--front .dance__in', { yPercent: 46, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.3, ease: 'expo.out', delay: 0.45 });
      gsap.fromTo('.live__meta > *', { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'power3.out', stagger: 0.1, delay: 0.95 });
      // la seconda sequenza si scarica a pagina pronta, senza competere con la prima
      setTimeout(() => faceSeq.load(), 1500);
    },
  });
}
