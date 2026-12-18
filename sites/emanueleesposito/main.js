// Emanuele Esposito — Lato A / Lato B
// Sito flat: GSAP + ScrollTrigger + Lenis, particelle su canvas 2D; nell'hero un solo shader WebGL piatto
// (hero-fx.js) per lo scratch del disco, la luce sui solchi e l'onda del basso. Tre oggetti 3D che seguono il
// puntatore (fx3d.js, Three.js caricato dopo la pagina): il vinile della bio, il mixer dello studio, la busta della
// tracklist, i laser del club.
// Si animano transform, opacity, clip-path inset e l'asse wdth del font variabile (Anybody 50–150).
// Effetti dal catalogo docs/gsap riscritti qui: 006 (paragrafi parola per parola), 046 (lettere mescolate),
// 011 (scroll orizzontale), 024 (marquee opposti), 030 (copertina sulla voce della lista).

import { t as tr, LANG } from './i18n.js'; // prima di tutto: i testi in inglese vanno messi prima di spezzarli
import { heroFx } from './hero-fx.js';

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mq = window.matchMedia('(max-width: 860px)');
const isMobile = () => mq.matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Banner dei cookie (GetTerms, in uno shadow DOM): gli si aggiunge la X per chiudere senza accettare e, finché è
// aperto in basso, la sua altezza va in --cookie-h,
// così il bottone del loader e l'invito "Scorri per continuare" salgono sopra la barra invece di finirci sotto.
(() => {
  const root = document.documentElement;
  let wrap = null, mo = null, ro = null, bar = null;
  // X di chiusura: chiude il banner SENZA accettare (= "Rifiuta tutto": restano solo i cookie tecnici)
  const addClose = (el) => {
    if (!el || el.querySelector('.ee-x')) return;
    const reject = [...el.querySelectorAll('button')].find((b) => /rifiuta|reject|decline/i.test(b.textContent));
    if (!reject) return;
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'ee-x';
    x.setAttribute('aria-label', document.documentElement.lang === 'it' ? 'Chiudi senza accettare (solo cookie tecnici)' : 'Close without accepting (technical cookies only)');
    x.title = x.getAttribute('aria-label');
    x.textContent = '×';
    x.style.cssText = 'position:absolute;right:6px;z-index:2;width:36px;height:36px;padding:0;border:0;border-radius:50%;'
      + 'background:transparent;color:inherit;font:300 26px/36px system-ui,sans-serif;cursor:pointer;opacity:.7';
    x.dataset.pad = getComputedStyle(el).paddingRight;
    x.addEventListener('mouseenter', () => { x.style.opacity = '1'; });
    x.addEventListener('mouseleave', () => { x.style.opacity = '.7'; });
    x.addEventListener('click', () => reject.click());
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.appendChild(x);
    placeClose(el);
  };
  // barra bassa (desktop): X centrata a destra e spazio riservato, così non copre "Accetta";
  // banner alto (telefono, testo sopra i bottoni): X in alto a destra
  const placeClose = (el) => {
    const x = el && el.querySelector('.ee-x');
    if (!x) return;
    const slim = el.offsetHeight < 130;
    x.style.top = slim ? '50%' : '6px';
    x.style.transform = slim ? 'translateY(-50%)' : 'none';
    el.style.paddingRight = slim ? `calc(${x.dataset.pad || '0px'} + 40px)` : '';
  };
  const measure = () => {
    const el = wrap && wrap.shadowRoot && wrap.shadowRoot.getElementById('gtCookieWidget');
    if (el) { addClose(el); placeClose(el); }
    if (el !== bar) { if (ro) ro.disconnect(); bar = el; if (bar && window.ResizeObserver) { ro = new ResizeObserver(measure); ro.observe(bar); } }
    let h = 0;
    if (bar) {
      // offsetHeight e "bottom" calcolato non risentono dell'animazione d'ingresso della barra (transform)
      const cs = getComputedStyle(bar), b = parseFloat(cs.bottom), oh = bar.offsetHeight;
      if (cs.display !== 'none' && cs.visibility !== 'hidden' && oh > 0 && oh < innerHeight * 0.6 && b >= 0 && b < 40) h = Math.ceil(oh + b);
    }
    root.style.setProperty('--cookie-h', h + 'px');
  };
  const hook = () => {
    wrap = document.querySelector('cookie-widget-wrapper');
    if (!wrap || !wrap.shadowRoot) return false;
    mo = new MutationObserver(measure);
    mo.observe(wrap.shadowRoot, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    measure();
    return true;
  };
  if (!hook()) {
    const wait = new MutationObserver(() => { if (hook()) wait.disconnect(); });
    wait.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => wait.disconnect(), 30000);
  }
  addEventListener('resize', measure);
})();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
// il suono vive in sound.js (Web Audio, tutto sintetizzato); qui solo i richiami alle animazioni
const snd = window.eeSound || { on: false, music: false, hold() {}, scrub() {}, fx() {}, scene() {}, speed() {}, build() {}, duck() {}, grain() {}, setMode() {}, wanted: () => 'all', beat: () => 0 };
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
$$('a[href^="#"]:not([data-sec])').forEach((a) => a.addEventListener('click', (e) => {
  const t = $(a.getAttribute('href'));
  if (!t) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(t); else t.scrollIntoView();
}));

/* ---------------- utilità di split ---------------- */
function splitChars(el, breakable = false) {
  // ogni parola resta in un blocco indivisibile, così l'a capo cade solo tra le parole
  const words = el.textContent.split(' ');
  el.textContent = '';
  const out = [];
  words.forEach((w, wi) => {
    const box = document.createElement('span');
    box.className = 'w';
    box.style.cssText = 'display:inline-block;white-space:nowrap';
    [...w].forEach((ch) => {
      const s = document.createElement('span');
      s.className = 'c';
      s.textContent = ch;
      box.appendChild(s);
      out.push(s);
    });
    el.appendChild(box);
    if (wi < words.length - 1) {
      const s = document.createElement('span');
      s.className = 'c';
      s.textContent = '\u00a0';
      el.appendChild(s);
      if (breakable) el.appendChild(document.createTextNode('\u200b'));
      out.push(s);
    }
  });
  return out;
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

/* ---------------- puntatore e battito condivisi ---------------- */
const ptr = { x: -9999, y: -9999, t: 0 };
window.addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); }, { passive: true });
let vel = 0;    // velocità di scroll normalizzata
let pulse = 0;  // inviluppo della velocità
let kick = 0;   // "cassa" a 124 bpm circa
ScrollTrigger.create({ onUpdate: (s) => { vel = Math.min(1, Math.abs(s.getVelocity()) / 3000); } });
gsap.ticker.add((time) => {
  pulse = Math.max(vel, pulse * 0.94);
  vel *= 0.9;
  kick = reduced ? 0 : snd.music ? snd.beat() : Math.pow(Math.max(0, Math.sin(time * Math.PI * 4.13)), 8);
  snd.speed(pulse);
});

/* ---------------- tema della nav per sezione ---------------- */
// la nav legge il colore della sezione sotto di sé; i tagli cambiano tema a metà della loro animazione
const themed = $$('[data-theme], .cut');
function paintTheme() {
  const y = 60;
  let theme = 'dark';
  for (const el of themed) {
    const r = el.getBoundingClientRect();
    if (r.top <= y && r.bottom > y) { theme = el.dataset.theme || el.dataset.from; break; }
  }
  document.body.classList.toggle('is-light', theme === 'light');
  document.body.classList.toggle('is-red', theme === 'red');
}
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: paintTheme, onRefresh: paintTheme });

/* ---------------- lettere elastiche (asse wdth) ---------------- */
// le lettere vicine al puntatore si allargano, la velocità di scroll le "gonfia" tutte: il nome respira col suono
function elasticType(chars, { base, max, radius, isOn, extra = () => 0 }) {
  const w = chars.map(() => base);
  let idle = true;
  gsap.ticker.add(() => {
    if (reduced || !isOn()) {
      if (!idle) { chars.forEach((c, i) => { w[i] = base; c.style.fontStretch = ''; }); idle = true; }
      return;
    }
    const live = finePointer && performance.now() - ptr.t < 1600;
    const ex = extra();
    if (!live && pulse < 0.02 && ex < 0.02 && idle) return;
    const rects = live ? chars.map((c) => c.getBoundingClientRect()) : null; // tutte le letture prima delle scritture
    let moving = false;
    chars.forEach((c, i) => {
      let t = base + (max - base) * (0.55 * pulse + 0.28 * ex);
      if (rects) {
        const r = rects[i];
        const d = Math.hypot(ptr.x - (r.left + r.width / 2), (ptr.y - (r.top + r.height / 2)) * 1.4);
        t += (max - base) * Math.exp(-((d / radius) ** 2));
      }
      t = Math.min(max, t);
      const nw = w[i] + (t - w[i]) * 0.16;
      if (Math.abs(nw - w[i]) > 0.15) { w[i] = nw; c.style.fontStretch = nw.toFixed(1) + '%'; moving = true; }
    });
    idle = !moving;
  });
}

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
gsap.set('.hero__figure', { autoAlpha: 0 });
gsap.set('.hero__grooves', { rotation: -40, autoAlpha: 0 });
gsap.set('.hero__meta > *', { autoAlpha: 0, y: 14 });
gsap.set('.grid-lines i', { scaleY: 0 });

/* ---------------- 1a. FILM: il video Higgsfield che va con lo scroll (foto 1 → festival → foto 2) ---------------- */
// Il video (15 s, tutti fotogrammi chiave) si scarica intero durante il loader, così ogni seek è immediato.
// Il riquadro 16:9 copre lo schermo; le due foto nitide stanno sopra al video nei punti misurati sul primo e
// sull'ultimo fotogramma. Alla fine del video resta la foto 2, che si stringe fino alla foto dell'hero:
// lì entrano il nome, i solchi e il resto, e la foto 2 lascia il posto alla foto dell'hero (stessa foto, stesso punto).
const film = $('.film');
const FILM_ON = !reduced && !!film;
const filmFrame = film && $('.film__frame', film);
const filmVideo = film && $('.film__video', film);
const filmP1 = film && $('.film__p1', film);
const filmP2 = film && $('.film__p2', film);
// rettangolo della foto dell'hero dentro il fotogramma (frazioni del fotogramma), misurato sull'ultimo fotogramma
const HERO_IN_FRAME = { x: 0.25635, y: 0.001677, w: 0.47957 };
const FW = 854, FH = 480;
const filmLoad = { frac: 0, done: false, url: null };
if (FILM_ON) {
  gsap.set(['.spectrum', '.hero__row'], { autoAlpha: 0 }); // durante il film il nome non deve affiorare dal bordo
  gsap.set('.film__cue', { autoAlpha: 0 }); // compare dopo lo zoom d'attesa
  const url = filmVideo.dataset.src;
  // scarica il video intero (con l'avanzamento per il loader); se qualcosa va storto si usa l'indirizzo diretto
  (async () => {
    try {
      const r = await fetch(url);
      if (!r.ok || !r.body) throw new Error('film');
      const len = +r.headers.get('content-length') || 4.5e6;
      const reader = r.body.getReader(), chunks = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); got += value.length;
        filmLoad.frac = Math.min(0.99, got / len);
      }
      filmLoad.url = URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
    } catch (_) { filmLoad.url = url; }
    // se nel frattempo si stava già usando l'indirizzo diretto, si passa al file in memoria senza perdere il punto
    const t = filmVideo.currentTime;
    filmVideo.src = filmLoad.url;
    filmVideo.load();
    // Safari mostra i fotogrammi cercati solo dopo un primo play: muto è sempre permesso
    filmVideo.addEventListener('loadeddata', () => { const pr = filmVideo.play(); if (pr) pr.then(() => { filmVideo.pause(); filmBusy = false; filmSeek(filmWant); }).catch(() => {}); }, { once: true });
    if (t) filmVideo.addEventListener('loadedmetadata', () => { filmVideo.currentTime = t; }, { once: true });
    filmLoad.frac = 1; filmLoad.done = true;
  })();
} else if (film) film.remove();

// seek: si chiede un fotogramma alla volta (se il precedente non è ancora pronto si aspetta il "seeked")
let filmWant = 0, filmBusy = false;
function filmSeek(t) {
  filmWant = t;
  if (filmBusy || !filmVideo || filmVideo.readyState < 1) return;
  const d = filmVideo.duration || 15;
  const target = Math.min(d - 0.02, Math.max(0, filmWant * d));
  if (Math.abs(filmVideo.currentTime - target) < 0.02) return;
  filmBusy = true;
  filmVideo.currentTime = target;
}
if (filmVideo) {
  filmVideo.addEventListener('seeked', () => { filmBusy = false; filmSeek(filmWant); });
  filmVideo.addEventListener('loadedmetadata', () => { filmBusy = false; filmSeek(filmWant); });
}
// il riquadro copre il pin (come object-fit: cover); alla fine va dove la foto 2 coincide con la foto dell'hero
function filmCover() {
  const W = film.clientWidth, H = film.clientHeight, k = Math.max(W / FW, H / FH);
  return { w: FW * k, h: FH * k, x: (W - FW * k) / 2, y: (H - FH * k) / 2 };
}
function filmTarget() {
  const fig = $('.hero__figure');
  const fw = fig.offsetWidth, w = fw / HERO_IN_FRAME.w, h = w * FH / FW;
  // la figura è centrata con left: 50% e translateX(-50%); offsetLeft/Top ignorano le trasformazioni (anche la scala dello scroll)
  const x = fig.offsetLeft - fw / 2 - HERO_IN_FRAME.x * w, y = fig.offsetTop - HERO_IN_FRAME.y * h;
  const c = filmCover();
  return { x: x - c.x, y: y - c.y, scale: w / c.w };
}
// zoom d'attesa: finito il loading la foto 1 si avvicina piano verso gli occhi (dove poi entra la camera del video);
// appena si scorre lo zoom si scioglie nel movimento del video
const filmZoomEl = film && $('.film__zoom', film);
const EYES = { x: 0.5, y: 0.255 }; // tra gli occhi, nel primo fotogramma
const filmZoom = { z: 1 };
function applyFilmZoom() {
  if (!filmZoomEl) return;
  const k = 1 - gsap.utils.clamp(0, 1, filmSt.t / 0.035);
  gsap.set(filmZoomEl, { scale: 1 + (filmZoom.z - 1) * k * k });
}
function filmLayout() {
  if (!FILM_ON) return;
  const c = filmCover();
  Object.assign(filmFrame.style, { left: c.x + 'px', top: c.y + 'px', width: c.w + 'px', height: c.h + 'px' });
  filmZoomEl.style.transformOrigin = `${(c.x + EYES.x * c.w).toFixed(1)}px ${(c.y + EYES.y * c.h).toFixed(1)}px`;
}
if (FILM_ON) { filmLayout(); ScrollTrigger.addEventListener('refreshInit', filmLayout); }

function heroIntro() {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to('.grid-lines i', { scaleY: 1, duration: 1.4, stagger: 0.06, ease: 'power3.inOut' }, 0)
    .to(rowChars[0], { yPercent: 0, duration: 1.2, stagger: 0.045 }, 0.1)
    .to(rowChars[1], { yPercent: 0, duration: 1.2, stagger: { each: 0.045, from: 'end' } }, 0.2)
    .to('.hero__figure', { autoAlpha: 1, duration: 1, ease: 'power2.inOut' }, 0.1)
    .to('.hero__grooves', { rotation: 0, autoAlpha: 1, duration: 2, ease: 'power3.out' }, 0.3)
    .to('.hero__meta > *', { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.06, ease: 'power3.out' }, 0.7);
  // il nome si "stira" una volta, come un fader portato a fondo e rilasciato
  if (!reduced) tl.fromTo(rowChars.flat(), { fontStretch: '50%' }, { fontStretch: '96%', duration: 0.5, ease: 'power2.inOut', stagger: { each: 0.02, from: 'center', yoyo: true, repeat: 1 }, clearProps: 'fontStretch' }, 1.1);
  return tl;
}

// scroll: prima il film (FILM schermi), poi si compone l'hero (COMPOSE), poi l'uscita (HERO_OUT schermi).
// Le durate sono in schermi di scroll.
// uscita dall'hero (rev. 31): Emanuele si ingrandisce verso chi guarda, come se uscisse dallo schermo; solo quando è
// grande si rompe nei punti del loader (shader di hero-fx, heroDis.v da 0 a 1); poi la pagina chiara sale dal basso
// con un bordo obliquo che si raddrizza, come prima
const heroDis = { v: 0 };
const wipeEl = $('.wipe'), wipeEdge = $('.wipe__edge');
const wipe = { p: 0 };
function drawWipe() {
  const e = wipe.p, W = wipeEl.clientWidth || innerWidth, H = wipeEl.clientHeight || innerHeight;
  const yR = 1 - e, yL = yR + 0.26 * (1 - e); // bordo: sale prima a destra, poi si raddrizza
  wipeEl.style.clipPath = `polygon(0 ${(yL * 100).toFixed(3)}%, 100% ${(yR * 100).toFixed(3)}%, 100% 100%, 0 100%)`;
  const dy = (yR - yL) * H;
  gsap.set(wipeEdge, { y: yL * H - 1, width: Math.hypot(W, dy), rotation: Math.atan2(dy, W) * 180 / Math.PI, opacity: e > 0.002 && e < 0.995 ? 1 - Math.max(0, (e - 0.9) / 0.095) : 0 });
}
function heroDisFallback() {
  // senza WebGL la foto si spegne e basta
  const fig = $('.hero__figure');
  if (fig && !fig.classList.contains('is-gl')) gsap.set('.hero__img', { opacity: 1 - gsap.utils.clamp(0, 1, (heroDis.v - 0.3) / 0.6) });
}
let heroReady = false;
let heroLive = !FILM_ON; // l'hero è composto (si può scratchare il disco)
let heroDemoDone = false;
const FILM = FILM_ON ? (isMobile() ? 7 : 8) : 0;
const COMPOSE = FILM_ON ? 1.1 : 0;
const HERO_OUT = 2.2;
const HERO_BIG = FILM + COMPOSE + 1.1; // Emanuele è arrivato a tutto schermo
const HERO_LIVE = FILM + COMPOSE * 0.86; // da qui l'hero è quello di sempre (scratch, tipografia elastica)
const heroTl = gsap.timeline({
  scrollTrigger: {
    trigger: '#hero', start: 'top top', end: () => '+=' + window.innerHeight * (FILM + COMPOSE + HERO_OUT), pin: '.hero__pin', scrub: true, anticipatePin: 1,
    invalidateOnRefresh: true,
    onUpdate: (st) => heroLiveAt(st.progress * heroTl.duration()),
  },
});
const filmSt = { t: 0 };
if (FILM_ON) {
  const C = COMPOSE;
  heroTl
    .to(filmSt, {
      t: 1, duration: FILM, ease: 'none',
      onUpdate: () => {
        filmSeek(filmSt.t);
        applyFilmZoom();
        // il festival apre il filtro della musica: in mezzo al video si sente il club, prima e dopo lo studio
        snd.scene(filmSt.t > 0.12 && filmSt.t < 0.82 ? 'B' : 'A');
      },
    }, 0)
    // la foto 1 nitida lascia il video appena la camera parte; la foto 2 nitida arriva sull'ultimo fotogramma
    .to(filmP1, { autoAlpha: 0, duration: FILM * 0.016, ease: 'none' }, FILM * 0.004)
    .to('.film__cue', { autoAlpha: 0, duration: FILM * 0.02, ease: 'none' }, 0)
    .to(filmP2, { opacity: 1, duration: FILM * 0.018, ease: 'none' }, FILM * 0.978)
    // composizione: il fondo del video sparisce (è lo stesso nero), la foto 2 si stringe sulla foto dell'hero
    .to(filmVideo, { autoAlpha: 0, duration: C * 0.08, ease: 'none' }, FILM)
    .fromTo(filmFrame, { x: 0, y: 0, scale: 1 }, { x: () => filmTarget().x, y: () => filmTarget().y, scale: () => filmTarget().scale, duration: C * 0.72, ease: 'power2.inOut', immediateRender: false }, FILM)
    .to('.grid-lines i', { scaleY: 1, duration: C * 0.7, stagger: C * 0.03, ease: 'power3.inOut' }, FILM + C * 0.1)
    .to('.hero__row', { autoAlpha: 1, duration: C * 0.02, ease: 'none' }, FILM + C * 0.3)
    .to(rowChars[0], { yPercent: 0, duration: C * 0.4, stagger: C * 0.02, ease: 'expo.out' }, FILM + C * 0.32)
    .to(rowChars[1], { yPercent: 0, duration: C * 0.4, stagger: { each: C * 0.02, from: 'end' }, ease: 'expo.out' }, FILM + C * 0.38)
    .to('.hero__grooves', { rotation: 0, autoAlpha: 1, duration: C * 0.4, ease: 'power3.out' }, FILM + C * 0.5)
    .to('.hero__meta > *', { autoAlpha: 1, y: 0, duration: C * 0.3, stagger: C * 0.03, ease: 'power3.out' }, FILM + C * 0.6)
    .to('.spectrum', { autoAlpha: 1, duration: C * 0.2 }, FILM + C * 0.66)
    // la foto 2 diventa la foto dell'hero (con i solchi WebGL): stessa foto nello stesso punto
    .to('.hero__figure', { autoAlpha: 1, duration: C * 0.1, ease: 'none' }, FILM + C * 0.74)
    .to(filmP2, { autoAlpha: 0, duration: C * 0.04, ease: 'none' }, FILM + C * 0.82)
    .to({}, { duration: C * 0.14 }, FILM + C * 0.86);
}
let hfx = null; // effetti WebGL dell'hero, attivi quando la foto è caricata
const heroZoom = { s: 1 };
const heroOut = gsap.timeline();
heroOut
  // il nome si apre e la riga in outline si spegne: davanti resta solo Emanuele che cresce
  .to('.hero__row--1', { xPercent: -14, ease: 'none', duration: 1.6 }, 0)
  .to('.hero__row--2', { xPercent: 14, ease: 'none', duration: 1.6 }, 0)
  .to('.hero__row--2', { autoAlpha: 0, ease: 'none', duration: 0.5 }, 0.15)
  .to('.hero__grooves', { rotation: 160, autoAlpha: 0, ease: 'none', duration: 1 }, 0)
  .to(['.hero__meta', '.hero__hint', '.spectrum'], { autoAlpha: 0, duration: 0.3 }, 0.1)
  // 1) Emanuele viene avanti fino a riempire lo schermo (lo zoom parte dagli occhi: il volto resta al suo posto)
  .fromTo(heroZoom, { s: 1 }, {
    s: () => (isMobile() ? 2.1 : 2.6), ease: 'power2.in', duration: 1.1, immediateRender: false,
    onUpdate: () => { gsap.set('.hero__figure', { scale: heroZoom.s, transformOrigin: '50% 24%' }); if (hfx) hfx.setZoom(heroZoom.s); },
  }, 0)
  // 2) solo quando è grande si rompe nei punti del loader, che poi salgono e si spengono; il nome si spegne
  .to(heroDis, { v: 1, duration: 1.0, ease: 'none', onUpdate: heroDisFallback }, 1.12)
  .to('.hero__row--1', { autoAlpha: 0, ease: 'none', duration: 0.35 }, 1.1)
  // 3) la pagina chiara sale dal basso e copre tutto, come prima
  .to(wipe, { p: 1, duration: 0.85, ease: 'power2.inOut', onUpdate: drawWipe }, 1.35);
heroTl.add(heroOut, FILM + COMPOSE);

let heroOn = true;
ScrollTrigger.create({ trigger: '#hero', start: 'top bottom', end: () => '+=' + window.innerHeight * (FILM + COMPOSE + HERO_OUT + 1), onToggle: (s) => { heroOn = s.isActive; } });
function heroLiveAt(time) {
  if (!FILM_ON) return;
  const live = time >= HERO_LIVE - 0.001;
  if (live === heroLive) return;
  heroLive = live;
  $('.hero__pin').classList.toggle('is-film', !live);
  if (!live) { gsap.to(hint, { autoAlpha: 0, duration: 0.3 }); hintShown = false; }
  // la prima volta che l'hero si compone, il disco fa da solo lo scratch dimostrativo
  if (live && heroReady && !heroDemoDone) { heroDemoDone = true; gsap.delayedCall(0.35, heroDemo); }
}
elasticType(rowChars.flat(), { base: 50, max: 112, radius: isMobile() ? 120 : 190, isOn: () => heroOn && heroReady && heroLive, extra: () => (hfx ? hfx.scratch() : 0) });
// il suggerimento "trascina il disco" compare dopo lo scratch dimostrativo e sparisce al primo scratch vero
const hint = $('.hero__hint-in');
let hintShown = false;
function startHeroFx() {
  if (reduced || hfx) return;
  try {
    hfx = heroFx({
      figure: $('.hero__figure'), img: heroImg, pin: $('.hero__pin'), rows, chars: rowChars.flat(), snd, isMobile,
      getKick: () => kick, getPulse: () => pulse, getActive: () => heroOn && heroLive, getOut: () => heroDis.v,
      onScratch: () => { if (hintShown) gsap.to(hint, { autoAlpha: 0, duration: 0.4 }); hintShown = false; },
    });
  } catch (err) { console.warn(err); hfx = null; }
}
function heroDemo() {
  if (!hfx || !heroOn || !heroLive || (!FILM_ON && window.scrollY > 40)) return;
  hfx.demo();
  gsap.delayedCall(1.3, () => { hintShown = true; gsap.fromTo(hint, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out' }); });
}

// spettro: barre guidate da un rumore lento + velocità di scroll
if (!reduced) {
  const seeds = bars.map(() => Math.random() * 10);
  gsap.ticker.add((time) => {
    if (!heroOn) return;
    for (let i = 0; i < bars.length; i++) {
      const env = 0.55 + 0.45 * Math.sin(i / bars.length * Math.PI);
      const n = 0.5 + 0.5 * Math.sin(time * (1.3 + (i % 5) * 0.37) + seeds[i]) * Math.sin(time * 0.7 + seeds[i] * 2);
      const v = Math.min(1, 0.08 + env * (n * 0.45 + kick * 0.35 + pulse * 0.9));
      bars[i].style.transform = `scaleY(${v.toFixed(3)})`;
    }
  });
}

/* ---------------- 2. BIO (gsap 006) + tre look scontornati ---------------- */
const paras = $$('.bio__p');
const paraWords = paras.map((p) => splitWords(p));
gsap.set(paraWords.flat(), { yPercent: 130 }); // ben sotto la maschera: nessuna punta di lettera resta visibile
const bioCuts = $$('.bio__cut');
gsap.set(bioCuts, { clipPath: 'inset(100% 0% 0% 0%)' });
gsap.set(bioCuts[0], { clipPath: 'inset(0% 0% 0% 0%)' });
// il ritaglio finale lascia margine sopra e ai lati: il vinile 3D, inclinato, esce un po' dal riquadro
gsap.fromTo('.bio__cuts', { clipPath: 'inset(100% -30% 0% -12%)', yPercent: 12 }, { clipPath: 'inset(-24% -30% 0% -12%)', yPercent: 0, ease: 'power2.out', scrollTrigger: { trigger: '#bio', start: 'top 75%', end: 'top top', scrub: true } });
gsap.fromTo('.bio__ring', { scale: 0.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#bio', start: 'top 70%', end: 'top top', scrub: true } });
const bioCounter = $('.bio__counter b');
const bio3d = { flip: 0 }; // il vinile 3D della bio si gira a ogni paragrafo (fx3d.js)
const bioTl = gsap.timeline({
  scrollTrigger: {
    trigger: '#bio', start: 'top top', end: () => '+=' + window.innerHeight * 2.4, pin: '.bio__pin', scrub: 0.6,
    onUpdate: (s) => { bioCounter.textContent = Math.min(3, 1 + Math.floor(s.progress * 2.999)); },
  },
});
bioTl.to(paraWords[0], { yPercent: 0, duration: 1, stagger: 0.06, ease: 'power3.out' }, 0);
let at = 1.8;
const bioStops = []; // tempi della timeline in cui un paragrafo è tutto a schermo: lo scroll si ferma lì
for (let i = 0; i < paras.length - 1; i++) {
  bioStops.push(at - 0.05);
  bioTl.to(paraWords[i], { yPercent: -130, duration: 0.8, stagger: 0.03, ease: 'power3.in' }, at)
    .to(paraWords[i + 1], { yPercent: 0, duration: 1, stagger: 0.06, ease: 'power3.out' }, at + 0.7)
    // il look cambia con il paragrafo: quello vecchio si chiude verso l'alto, il nuovo sale dal basso
    .to(bioCuts[i], { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.7, ease: 'power3.inOut' }, at + 0.2)
    .fromTo(bioCuts[i + 1], { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 8 }, { clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, duration: 0.9, ease: 'power3.out', immediateRender: false }, at + 0.55)
    .fromTo('.bio__ring', { scale: 1 }, { scale: 0.82, duration: 0.45, ease: 'power2.in', yoyo: true, repeat: 1, immediateRender: false }, at + 0.3)
    .to(bio3d, { flip: i + 1, duration: 1.1, ease: 'power3.inOut' }, at + 0.15)
    .call(() => snd.fx('swish', 0.5), null, at + 0.25);
  at += 2.4;
}
bioTl.to({}, { duration: 0.8 });
bioStops.push(bioTl.duration());
gsap.fromTo('.bio__rule i', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '#bio', start: 'top top', end: () => '+=' + window.innerHeight * 2.4, scrub: true } });

/* ---------------- 2b. TOUR (widget Bandsintown) ---------------- */
// Le date non sono scritte nel sito: le porta il widget ufficiale Bandsintown. È un servizio di terzi che può usare
// cookie, quindi parte solo dopo il consenso (categoria Marketing del banner GetTerms) oppure se il visitatore clicca
// "Mostra le date". Prima di allora la pagina non fa nessuna richiesta a Bandsintown.
(() => {
  const box = $('.tour__widget'), state = $('.tour__state'), stateT = $('.tour__state-t'), btn = $('.tour__load');
  if (!box || !state) return;
  const opts = {
    'artist-name': 'id_860911', language: LANG, 'display-local-dates': 'false', 'display-past-dates': 'false',
    'auto-style': 'false', 'text-color': '#050203', 'link-color': '#c01a11', 'link-text-color': '#e7e4e0',
    'background-color': 'rgba(0,0,0,0)', 'separator-color': 'rgba(5,2,3,0.15)', 'popup-background-color': '#e7e4e0',
    'display-limit': '12', 'display-start-time': 'false', 'display-lineup': 'false', 'display-play-my-city': 'false',
    'display-details': 'false', 'widget-width': '100%', 'bit-logo-color': '#57534f',
  };
  let started = false, done = false, near = false, consented = false, refreshT = 0;
  const refresh = () => { clearTimeout(refreshT); refreshT = setTimeout(() => ScrollTrigger.refresh(), 250); };
  const fail = () => {
    if (done) return; done = true;
    state.dataset.state = 'fail';
    stateT.textContent = tr('tourFail');
    refresh();
  };
  const ready = () => {
    if (done) return; done = true;
    state.hidden = true;
    refresh();
  };
  const watch = new MutationObserver(() => {
    if ([...box.querySelectorAll('[class*="bit-"]')].some((el) => !el.classList.contains('bit-widget-initializer'))) ready();
    if (done) refresh(); // il widget può crescere dopo (date caricate in un secondo momento)
  });
  const load = () => {
    if (started) return; started = true;
    state.dataset.state = 'load';
    stateT.textContent = tr('tourLoading');
    const a = document.createElement('a');
    a.className = 'bit-widget-initializer';
    Object.entries(opts).forEach(([k, v]) => a.setAttribute('data-' + k, v));
    box.appendChild(a);
    watch.observe(box, { childList: true, subtree: true });
    const sc = document.createElement('script');
    sc.src = 'https://widgetv3.bandsintown.com/main.min.js';
    sc.charset = 'utf-8';
    sc.async = true;
    sc.onerror = fail;
    document.body.appendChild(sc);
    setTimeout(fail, 12000);
  };
  // consenso GetTerms: preferenze salvate in localStorage e evento "getterms:consent" a ogni scelta
  const okPrefs = (p) => !!(p && (p.Marketing === true || p.marketing === true));
  try { consented = okPrefs((JSON.parse(localStorage.getItem('getterms_cookie_consent')) || {}).cookie_preferences); } catch (e) {}
  window.addEventListener('getterms:consent', (e) => {
    const d = e.detail || {};
    consented = okPrefs(d.preferences || d);
    if (consented && near) load();
  });
  btn && btn.addEventListener('click', load);
  const io = new IntersectionObserver((en) => {
    if (en.some((e) => e.isIntersecting)) { near = true; io.disconnect(); if (consented) load(); }
  }, { rootMargin: '150% 0px' });
  io.observe($('#tour'));
})();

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
  const st = { trigger: num, start: 'top 82%', toggleActions: 'play none none reverse' };
  gsap.to(rule, { scaleX: 1, duration: 1.2, ease: 'power3.inOut', scrollTrigger: st });
  cols.forEach((col, k) => {
    const steps = +col.dataset.steps;
    gsap.fromTo(col, { yPercent: 0 }, { yPercent: -100 * (steps - 1) / steps, duration: 1.6 + k * 0.25, ease: 'power4.inOut', scrollTrigger: st });
  });
  // la cifra arriva larga e si stringe fino al condensato
  if (!reduced) gsap.fromTo($('.num__value', num), { fontStretch: '125%' }, { fontStretch: '50%', duration: 1.6, ease: 'expo.inOut', scrollTrigger: st });
  gsap.from($('.num__cap', num), { autoAlpha: 0, x: 20, duration: 0.9, ease: 'power3.out', scrollTrigger: st });
  ScrollTrigger.create({ trigger: num, start: 'top 82%', onEnter: () => gsap.delayedCall(1.45, () => snd.fx('knock', 0.2, 110)) });
});
gsap.to('.num__rule--end i', { scaleX: 1, duration: 1.2, ease: 'power3.inOut', scrollTrigger: { trigger: '.num__rule--end', start: 'top 92%' } });

/* ---------------- 4. STUDIO (gsap 046 + fader + 4 look) ---------------- */
const roles = tr('roles');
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
    inner.textContent = ch === ' ' ? '\u00a0' : ch;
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
const studioCuts = $$('.studio__cut');
const studioNum = $('.studio__num');
gsap.set(studioCuts.slice(1), { clipPath: 'inset(100% 0% 0% 0%)' });
const knobY = (k) => () => -(knobs[k].parentElement.clientHeight - knobs[k].clientHeight) * 0.82;
let studioIdx = -1;
function setStudio(i) {
  if (i === studioIdx) return;
  if (i > 0) { snd.fx('knock', 0.16, 100 + i * 22); snd.fx('swish', -0.4, 0.05); }
  studioIdx = i;
  strips.forEach((s, k) => s.classList.toggle('is-on', k <= i));
  studioNum.textContent = String(Math.max(0, i) + 1).padStart(2, '0');
}
const studioTl = gsap.timeline({
  scrollTrigger: {
    trigger: '#studio', start: 'top top', end: () => '+=' + window.innerHeight * 2.6, pin: '.studio__pin', scrub: 0.6, invalidateOnRefresh: true,
    onUpdate: () => setStudio(Math.min(roles.length - 1, Math.floor(studioTl.time() / 2 + 0.02))),
    onLeaveBack: () => { studioIdx = -1; strips.forEach((s) => s.classList.remove('is-on')); studioNum.textContent = '01'; },
  },
});
roles.forEach((r, i) => {
  const t = i * 2;
  studioTl.to(shuffle(roleLetters[i]), { yPercent: 0, duration: 0.6, stagger: 0.05, ease: 'power4.out' }, t)
    .to(knobs[i], { y: knobY(i), duration: 1, ease: 'power2.inOut' }, t);
  if (i > 0) {
    // cambio look: il precedente si chiude a fette verso l'alto, il nuovo sale dal basso, il disco rosso "batte"
    studioTl.to(studioCuts[i - 1], { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.6, ease: 'power3.inOut' }, t - 0.2)
      .fromTo(studioCuts[i], { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 10 }, { clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, duration: 0.8, ease: 'power3.out', immediateRender: false }, t)
      .fromTo('.studio__disc', { scale: 1 }, { scale: 0.86, duration: 0.3, ease: 'power2.in', yoyo: true, repeat: 1, immediateRender: false }, t - 0.2)
      .fromTo(studioNum, { yPercent: 0 }, { yPercent: -18, autoAlpha: 0.2, duration: 0.3, yoyo: true, repeat: 1, ease: 'power2.inOut', immediateRender: false }, t - 0.25);
  }
  if (i < roles.length - 1) studioTl.to(shuffle(roleLetters[i]), { yPercent: -110, duration: 0.5, stagger: 0.035, ease: 'power3.in' }, t + 1.5);
});
studioTl.to({}, { duration: 0.6 });
const studioStops = roles.map((_, i) => (i < roles.length - 1 ? i * 2 + 1.3 : studioTl.duration())); // un ruolo intero per volta
// ingresso: i look salgono dal basso mentre la sezione arriva
gsap.fromTo('.studio__cuts', { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 10 }, { clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, ease: 'power2.out', scrollTrigger: { trigger: '#studio', start: 'top 80%', end: 'top top', scrub: true } });
gsap.fromTo('.studio__disc', { rotation: -90 }, { rotation: 90, ease: 'none', scrollTrigger: { trigger: '#studio', start: 'top bottom', end: () => '+=' + window.innerHeight * 3.6, scrub: true } });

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
let tracksOn = false;
ScrollTrigger.create({ trigger: '#tracks', start: 'top bottom', end: 'bottom top', onToggle: (s) => { tracksOn = s.isActive; } });
gsap.ticker.add(() => {
  if (reduced || !tracksOn) return;
  discRot += 0.25 + pulse * 6;
  disc.style.transform = `rotate(${discRot.toFixed(2)}deg)`;
});

const TRACKS = JSON.parse($('#tracks-data').textContent);

// all'hover il nome si allarga (wdth 56% -> 84%): per ogni riga si misura fino a dove puo' arrivare senza andare a capo
// (o, se a riposo e' gia' su piu' righe, senza cambiare il numero di righe); lo scorrimento a destra e' al massimo di 14 px
const REST_WD = 56;
function fitTrackNames() {
  $$('.tl__name').forEach((n) => {
    const prev = n.style.cssText;
    n.style.transition = 'none';
    n.style.transform = 'none';
    n.style.fontStretch = REST_WD + '%';
    const restH = n.offsetHeight;
    const shift = Math.min(14, Math.max(0, n.clientWidth * 0.04));
    n.style.paddingRight = shift + 'px';
    let lo = REST_WD;
    let hi = 84;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      n.style.fontStretch = mid + '%';
      if (n.offsetHeight <= restH) lo = mid; else hi = mid;
    }
    n.style.cssText = prev;
    n.style.setProperty('--wd', Math.floor(lo) + '%');
    n.style.setProperty('--shift', shift.toFixed(0) + 'px');
  });
}
(document.fonts ? document.fonts.ready : Promise.resolve()).then(fitTrackNames);
window.addEventListener('resize', () => { clearTimeout(fitTrackNames.t); fitTrackNames.t = setTimeout(fitTrackNames, 150); });

// copertina che segue il puntatore sulla tracklist (gsap 030): ruota con la velocità del gesto
if (finePointer) {
  const cover = $('.tl-cover');
  const coverImg = $('img', cover);
  const cx = gsap.quickTo(cover, 'x', { duration: 0.55, ease: 'power3' });
  const cy = gsap.quickTo(cover, 'y', { duration: 0.55, ease: 'power3' });
  const cr = gsap.quickTo(cover, 'rotation', { duration: 0.6, ease: 'power3' });
  let lastX = 0;
  const list = $('.tl');
  list.addEventListener('pointermove', (e) => {
    cx(e.clientX + 120); cy(e.clientY); cr(clamp((e.clientX - lastX) * 1.6, -24, 24)); lastX = e.clientX;
  });
  tlRows.forEach((row) => {
    const a = $('a', row);
    a.addEventListener('pointerenter', () => {
      snd.fx('note', +a.dataset.track);
      const t = TRACKS[+a.dataset.track];
      if (coverImg.getAttribute('src') !== t.cover) coverImg.src = t.cover;
      gsap.to(cover, { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'back.out(1.6)', overwrite: 'auto' });
    });
  });
  list.addEventListener('pointerleave', () => gsap.to(cover, { autoAlpha: 0, scale: 0.6, duration: 0.35, ease: 'power3.in', overwrite: 'auto' }));
}

/* ---------------- TAGLI: lo schermo si spezza in due e sotto c'è il colore dopo ---------------- */
const cutFx = {}; // particelle legate ai tagli (id → stato)
$$('.cut').forEach((cut) => {
  const dir = cut.classList.contains('cut--v') ? 'v' : cut.classList.contains('cut--d') ? 'd' : 'h';
  const pin = $('.cut__pin', cut);
  const a = $('.cut__half--a', cut);
  const b = a.cloneNode(true);
  b.classList.replace('cut__half--a', 'cut__half--b');
  b.setAttribute('aria-hidden', 'true');
  a.after(b);
  const line = $('.cut__line', cut);
  const toWord = $('.cut__word--to', cut);
  const toChars = $$('span', toWord).length ? $$('span', toWord) : splitChars(toWord);
  const kicker = $('.cut__kicker', cut);
  cut.dataset.theme = cut.dataset.from;

  const W = () => pin.clientWidth;
  const H = () => pin.clientHeight;
  const diag = () => Math.hypot(W(), H());
  if (dir === 'd') {
    // la linea segue la diagonale dall'angolo in alto a destra a quello in basso a sinistra
    const sizeLine = () => gsap.set(line, { width: diag(), marginLeft: -diag() / 2, rotation: Math.atan2(H(), -W()) * 180 / Math.PI, transformOrigin: '50% 50%' });
    sizeLine();
    ScrollTrigger.addEventListener('refreshInit', sizeLine);
  }
  const sep = () => (W() * H() / diag()) * 1.08; // quanto spostare le metà diagonali per liberare lo schermo
  const nx = () => H() / diag();
  const ny = () => W() / diag();

  const len = () => window.innerHeight * (isMobile() ? 1.5 : 1.8);
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: cut, start: 'top top', end: () => '+=' + len(), pin, scrub: 0.5, invalidateOnRefresh: true,
      onUpdate: (s) => { const th = s.progress > 0.38 ? cut.dataset.to : cut.dataset.from; if (cut.dataset.theme !== th) { cut.dataset.theme = th; paintTheme(); } },
    },
  });
  // 1. la linea taglia lo schermo
  if (dir === 'v') tl.fromTo(line, { scaleY: 0 }, { scaleY: 1, duration: 0.5, ease: 'power2.inOut' }, 0);
  else tl.fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'power2.inOut' }, 0);
  // 2. le due metà scivolano lungo il taglio (lo "slittamento" della lama)
  const slip = dir === 'h' ? [{ xPercent: -2.5 }, { xPercent: 2.5 }]
    : dir === 'v' ? [{ yPercent: -3 }, { yPercent: 3 }]
      : [{ x: () => -ny() * 30, y: () => nx() * 30 }, { x: () => ny() * 30, y: () => -nx() * 30 }];
  tl.to(a, { ...slip[0], duration: 0.25, ease: 'power2.out' }, 0.42)
    .to(b, { ...slip[1], duration: 0.25, ease: 'power2.out' }, 0.42);
  // 3. le metà si separano e liberano il colore sotto
  const open = dir === 'h' ? [{ yPercent: -102 }, { yPercent: 102 }]
    : dir === 'v' ? [{ xPercent: -102 }, { xPercent: 102 }]
      : [{ x: () => -nx() * sep() - ny() * 30, y: () => -ny() * sep() + nx() * 30 }, { x: () => nx() * sep() + ny() * 30, y: () => ny() * sep() - nx() * 30 }];
  tl.to(a, { ...open[0], duration: 1, ease: 'power3.inOut' }, 0.62)
    .to(b, { ...open[1], duration: 1, ease: 'power3.inOut' }, 0.62)
    .to(line, { autoAlpha: 0, duration: 0.25 }, 0.7)
    .fromTo(toChars, { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.8, stagger: 0.05, ease: 'expo.out' }, 0.95)
    .fromTo(toWord, { scale: 1.18 }, { scale: 1, duration: 1.2, ease: 'power3.out' }, 0.7);
  if (kicker) tl.fromTo(kicker, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out' }, 1.2);
  tl.to({}, { duration: 0.45 });
  const OPEN = 0.62;
  let opened = false;
  tl.eventCallback('onUpdate', () => {
    const t = tl.time();
    const isOpen = t >= OPEN + 0.04;
    snd.build(t > 0 && !isOpen ? t / OPEN : 0);
    if (isOpen !== opened) {
      opened = isOpen;
      if (isOpen) { snd.fx('tear', dir); snd.fx('drop'); } else snd.fx('swish', dir === 'd' ? -0.6 : 0.6, 0.08);
      if (cut.id === 'flip') { snd.fx('scratch'); snd.scene(isOpen ? 'B' : 'A'); }
    }
  });
  cutFx[cut.id] = { tl, cut };
});

/* ---------------- particelle 1: il vinile del Lato B ---------------- */
// anelli di punti che girano come i solchi; si formano quando il taglio si apre, il puntatore li scosta
const expoOut = gsap.parseEase('expo.out');
function grooveParticles(canvas, owner) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, parts = [], on = false;
  const state = { form: 0 };
  function build() {
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * DPR); canvas.height = Math.round(h * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const S = Math.min(w, h);
    const rMin = S * 0.2, rMax = Math.hypot(w, h) * 0.52;
    const rings = isMobile() ? 26 : 40;
    parts = [];
    for (let k = 0; k < rings; k++) {
      const r = rMin + (rMax - rMin) * (k / (rings - 1)) ** 1.15;
      const n = Math.round((r * 2 * Math.PI) / (isMobile() ? 15 : 11));
      const speed = (0.18 + (k % 3) * 0.05) * (k % 2 ? 1 : 0.86);
      for (let j = 0; j < n; j++) {
        parts.push({
          r, a: (j / n) * Math.PI * 2 + Math.random() * 0.2, speed,
          s: 1 + Math.random() * 1.6, red: Math.random() < 0.05, alpha: 0.35 + Math.random() * 0.55,
          d: Math.random() * 0.35, ox: 0, oy: 0,
        });
      }
    }
  }
  build();
  window.addEventListener('resize', build);
  ScrollTrigger.create({ trigger: owner, start: 'top bottom', end: 'bottom top', onToggle: (s) => { on = s.isActive; } });
  let last = performance.now();
  gsap.ticker.add(() => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!on) return;
    const r0 = canvas.getBoundingClientRect();
    const mx = ptr.x - r0.left, my = ptr.y - r0.top;
    const cx = w / 2, cy = h / 2;
    ctx.clearRect(0, 0, w, h);
    const f = state.form;
    // etichetta rossa al centro
    const S = Math.min(w, h);
    const lr = S * 0.17 * expoOut(clamp(f * 1.4, 0, 1)) * (1 + kick * 0.04);
    if (lr > 0.5) { ctx.fillStyle = '#e62b20'; ctx.beginPath(); ctx.arc(cx, cy, lr, 0, Math.PI * 2); ctx.fill(); }
    const spin = reduced ? 0 : (1 + pulse * 7);
    for (const p of parts) {
      p.a += p.speed * spin * dt;
      const fi = clamp((f - p.d) / (1 - p.d), 0, 1);
      if (fi <= 0) continue;
      const e = 1 - (1 - fi) ** 3;
      const r = p.r * (0.35 + 0.65 * e);
      let x = cx + Math.cos(p.a) * r, y = cy + Math.sin(p.a) * r;
      const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
      let tx = 0, ty = 0;
      if (d2 < 22500) { const d = Math.sqrt(d2) || 1; const k = (1 - d / 150) * 46; tx = (dx / d) * k; ty = (dy / d) * k; }
      p.ox += (tx - p.ox) * 0.12; p.oy += (ty - p.oy) * 0.12;
      x += p.ox; y += p.oy;
      ctx.globalAlpha = p.alpha * e;
      ctx.fillStyle = p.red ? '#f0362b' : '#e7e4e0';
      const s = p.s * (p.red ? 1.4 + kick * 0.6 : 1);
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  });
  return state;
}
const groove = $('.groove-fx');
if (groove && cutFx.flip) {
  const gs = grooveParticles(groove, cutFx.flip.cut);
  cutFx.flip.tl.fromTo(gs, { form: 0 }, { form: 1, duration: 1.3, ease: 'power2.out' }, 0.62);
}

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
const clubStops = caps.map((_, i) => (i < caps.length - 1 ? 0.8 + i * 1.3 + 0.7 : clubTl.duration())); // una didascalia per volta
// un seek per frame al massimo, mai mentre il video sta già cercando
ScrollTrigger.create({ trigger: '#club', start: 'top 250%', once: true, onEnter: () => { video.preload = 'auto'; video.load(); } });
gsap.ticker.add(() => {
  if (!clubOn || !video.duration || video.seeking || video.readyState < 2) return;
  const target = scrub.t * (video.duration - 0.05);
  if (Math.abs(video.currentTime - target) > 1 / 30) video.currentTime = target;
  const sec = Math.floor(target * 4); // slow motion ×4: tempo "reale" del set
  tc.textContent = `00:${String(sec % 60).padStart(2, '0')}`;
});

/* ---------------- 9. MONDO: scroll orizzontale (gsap 011) ---------------- */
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
// rev. 37: niente riquadri neri all'arrivo. Quando il Club si avvicina si caricano le copertine di tutte le clip
// (il primo fotogramma, ~30 KB l'una) e i video delle prime clip, che sono già a schermo quando il Mondo si aggancia
const clipVids = clips.map((c) => $('video', c));
function warmClip(v) { if (v && v.preload !== 'auto') { v.preload = 'auto'; v.load(); } }
ScrollTrigger.create({
  trigger: '#club', start: 'top 250%', once: true,
  onEnter: () => {
    clipVids.forEach((v) => { if (v.dataset.poster && !v.poster) v.poster = v.dataset.poster; });
    clipVids.slice(0, isMobile() ? 2 : 4).forEach(warmClip);
  },
});
// ogni clip: si apre da una linea e parte solo quando è a schermo
clips.forEach((clip) => {
  const v = $('video', clip);
  const media = $('.clip__media', clip);
  gsap.fromTo(media, { clipPath: 'inset(0 0 100% 0)' }, {
    clipPath: 'inset(0 0 0% 0)', ease: 'power3.out',
    scrollTrigger: { trigger: clip, containerAnimation: worldMove, start: 'left 100%', end: 'left 55%', scrub: true },
  });
  // il video si scarica con un paio di schermi d'anticipo, così quando la clip si apre è già pronto
  ScrollTrigger.create({ trigger: clip, containerAnimation: worldMove, start: 'left 200%', once: true, onEnter: () => warmClip(v) });
  ScrollTrigger.create({
    trigger: clip, containerAnimation: worldMove, start: 'left 140%', end: 'right -40%',
    onToggle: (s) => {
      if (s.isActive) { warmClip(v); if (!reduced) v.play().catch(() => {}); } else v.pause();
    },
  });
});

/* ---------------- 11. BOOKING ---------------- */
const giant = $$('.booking__giant span').map((s) => splitChars(s));
gsap.from(giant.flat(), { yPercent: 100, duration: 1.1, stagger: 0.03, ease: 'expo.out', scrollTrigger: { trigger: '.booking__giant', start: 'top 92%' } });
gsap.from('.socials li', { autoAlpha: 0, y: 20, duration: 0.8, stagger: 0.06, ease: 'power3.out', scrollTrigger: { trigger: '.socials', start: 'top 92%' } });
gsap.from('.booking__cta .btn', { autoAlpha: 0, y: 20, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.booking__cta', start: 'top 92%' } });
gsap.from('.tracks__cta > *', { autoAlpha: 0, y: 20, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.tracks__cta', start: 'top 92%' } });
let giantOn = false;
ScrollTrigger.create({ trigger: '.booking__giant', start: 'top bottom', end: 'bottom top', onToggle: (s) => { giantOn = s.isActive; } });

// il nome finale riempie esattamente la larghezza
const giantEl = $('.booking__giant');
function fitGiant() {
  giantEl.style.fontSize = '';
  const avail = giantEl.clientWidth;
  const need = giantEl.scrollWidth;
  if (!isMobile() && need > avail) giantEl.style.fontSize = (parseFloat(getComputedStyle(giantEl).fontSize) * avail / need * 0.97) + 'px';
}
document.fonts && document.fonts.ready.then(fitGiant);
window.addEventListener('resize', fitGiant);
// sul nome finale le lettere si allargano solo sotto il puntatore (resta dentro la riga: massimo 78)
if (finePointer) elasticType(giant.flat(), { base: 50, max: 78, radius: 150, isOn: () => giantOn && !isMobile() });

/* ---------------- particelle 2: ritratto a mezzatinta ---------------- */
// lo scontorno diventa una griglia di punti: si "stampa" dall'alto con lo scroll, il puntatore (o il dito) li sposta
(function portraitParticles() {
  const fig = $('.portrait');
  const canvas = $('.portrait__fx');
  const srcImg = $('.portrait__src');
  if (!fig || !canvas) return;
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, parts = [], on = false, ready = false;
  const st = { form: reduced ? 1 : 0 };
  const touch = { x: -9999, y: -9999 };
  function sample(img) {
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * DPR); canvas.height = Math.round(h * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const step = isMobile() ? 6 : 7;
    const cols = Math.floor(w / step), rowsN = Math.floor(h / step);
    const off = document.createElement('canvas');
    off.width = cols; off.height = rowsN;
    const o = off.getContext('2d', { willReadFrequently: true });
    const ar = img.naturalWidth / img.naturalHeight;
    let dw = cols, dh = cols / ar;
    if (dh > rowsN) { dh = rowsN; dw = rowsN * ar; }
    o.drawImage(img, (cols - dw) / 2, rowsN - dh, dw, dh);
    const data = o.getImageData(0, 0, cols, rowsN).data;
    parts = [];
    for (let y = 0; y < rowsN; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const al = data[i + 3] / 255;
        if (al < 0.5) continue;
        const l = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
        const hx = x * step + step / 2, hy = y * step + step / 2;
        const ang = Math.random() * Math.PI * 2, rad = (0.4 + Math.random() * 0.8) * Math.max(w, h);
        parts.push({
          hx, hy, x: w / 2 + Math.cos(ang) * rad, y: h / 2 + Math.sin(ang) * rad, vx: 0, vy: 0,
          sx: w / 2 + Math.cos(ang) * rad, sy: h / 2 + Math.sin(ang) * rad,
          s: step * (0.2 + 0.74 * Math.pow(l, 0.75)), red: Math.random() < 0.06, d: (hy / h) * 0.55 + Math.random() * 0.12,
        });
      }
    }
    ready = true;
  }
  function load() {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => sample(img);
    img.src = srcImg.currentSrc || srcImg.getAttribute('src');
  }
  ScrollTrigger.create({ trigger: fig, start: 'top 220%', once: true, onEnter: load });
  ScrollTrigger.create({ trigger: fig, start: 'top bottom', end: 'bottom top', onToggle: (s) => { on = s.isActive; } });
  if (!reduced) gsap.to(st, { form: 1, ease: 'none', scrollTrigger: { trigger: fig, start: 'top 95%', end: 'center 52%', scrub: true } });
  window.addEventListener('resize', () => { if (ready) load(); });
  // il dito sposta i punti anche su mobile (lo scroll verticale resta libero)
  fig.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const nx = e.clientX - r.left, ny = e.clientY - r.top;
    if (touch.x > -9000) snd.grain(Math.hypot(nx - touch.x, ny - touch.y) / 40);
    touch.x = nx; touch.y = ny;
  }, { passive: true });
  fig.addEventListener('pointerleave', () => { touch.x = touch.y = -9999; });
  fig.addEventListener('pointerup', () => { if (!finePointer) touch.x = touch.y = -9999; });
  gsap.ticker.add(() => {
    if (!on || !ready) return;
    ctx.clearRect(0, 0, w, h);
    const f = st.form;
    const R = isMobile() ? 70 : 110;
    for (const p of parts) {
      const fi = clamp((f * 1.35 - p.d) / 0.6, 0, 1);
      const e = 1 - (1 - fi) ** 3;
      const tx = p.sx + (p.hx - p.sx) * e, ty = p.sy + (p.hy - p.sy) * e;
      p.vx += (tx - p.x) * 0.09; p.vy += (ty - p.y) * 0.09;
      const dx = p.x - touch.x, dy = p.y - touch.y, d2 = dx * dx + dy * dy;
      if (d2 < R * R) { const d = Math.sqrt(d2) || 1; const k = (1 - d / R) * 5.5; p.vx += (dx / d) * k; p.vy += (dy / d) * k; }
      p.vx *= 0.8; p.vy *= 0.8;
      p.x += p.vx; p.y += p.vy;
      if (fi <= 0) continue;
      const s = p.s * (p.red ? 1 + kick * 0.5 : 1);
      ctx.globalAlpha = 0.25 + 0.75 * e;
      ctx.fillStyle = p.red ? '#f0362b' : '#e7e4e0';
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  });
})();

/* ---------------- PLAYER: Spotify dentro la pagina ---------------- */
// regola del progetto: la musica si ascolta qui (embed ufficiale + iFrame API), mai rimandando a Spotify
const ARTIST = { id: '0dnLkdyWw9XCNQhGln0HZU', title: 'Emanuele Esposito', sub: tr('artistSub'), cover: 'media/covers/artist.webp', bg: '#e52b23', fg: 'ink' };
// colori del player: il colore predominante della copertina (calcolato una volta sui file, in tracks-data)
// e il testo, nero o carta, scelto perché resti leggibile (≥ 4.5:1)
const INK = '#050203';
const PAPER = '#e7e4e0';
const curTrack = () => (pMode === 'artist' ? ARTIST : TRACKS[pIdx]);
const tone = (t) => ({ bg: t.bg || '#e62b20', fg: t.fg === 'paper' ? PAPER : INK });
const player = $('.player');
const pBg = $('.player__bg');
const pTitle = $('.player__title');
const pSub = $('.player__sub');
const pN = $('.player__n');
const pTot = $('.player__tot');
const pNow = $('.player__now');
const pCover = $('.player__cover');
const pVinyl = $('.player__vinyl');
const pSlot = $('.player__slot');
const pWash = $('.player__wash');
const pArm = $('.player__arm i');
const pRing = $('.player__ring-p');
const pEmbed = $('.player__embed');
const pEq = $('.player__eq');
for (let i = 0; i < (isMobile() ? 28 : 48); i++) pEq.appendChild(document.createElement('i'));
const eqBars = $$('i', pEq);
let pIdx = 0;
let pMode = 'track';
let pOpen = false;
let pPlaying = false;
let pLastFocus = null;
let ctrl = null;
let apiPromise = null;
let pendingUri = null;

function loadSpotifyApi() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    window.onSpotifyIframeApiReady = (API) => resolve(API);
    const s = document.createElement('script');
    s.src = 'https://open.spotify.com/embed/iframe-api/v1';
    s.async = true;
    s.onerror = () => reject(new Error('Spotify API non raggiungibile'));
    document.head.appendChild(s);
    setTimeout(() => reject(new Error('timeout')), 9000);
  });
  return apiPromise;
}
function fallbackEmbed(kind, id, hgt) {
  // se l'iFrame API non risponde resta comunque l'embed ufficiale nella pagina
  const f = document.createElement('iframe');
  f.src = `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`;
  f.height = hgt; f.loading = 'lazy'; f.title = 'Player Spotify';
  f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
  pEmbed.replaceChildren(f);
}
function onPlayback(e) {
  const d = e.data || {};
  pPlaying = !d.isPaused && !d.isBuffering;
  const p = d.duration ? clamp(d.position / d.duration, 0, 1) : 0;
  pRing.style.strokeDashoffset = (307.9 * (1 - p)).toFixed(1);
  gsap.to(pArm, { rotation: pPlaying ? 27 + p * 9 : 8, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
}
// ogni apertura e ogni chiusura aprono una nuova "sessione": le risposte asincrone di Spotify
// che arrivano dopo una chiusura (o dopo un cambio brano) vengono ignorate, così non parte musica a player chiuso
let pSession = 0;
const live = (s) => s === pSession && pOpen;
function clearEmbed() {
  if (ctrl) { try { ctrl.pause(); } catch (_) { /* niente */ } try { ctrl.destroy(); } catch (_) { /* niente */ } }
  ctrl = null;
  pPlaying = false;
  pEmbed.replaceChildren(); // togliere l'iframe ferma qualunque audio di Spotify
}
function embed(kind, id) {
  const s = pSession;
  const hgt = kind === 'artist' ? (isMobile() ? 300 : 352) : 152;
  const uri = `spotify:${kind}:${id}`;
  pEmbed.style.minHeight = hgt + 'px';
  const plain = $('iframe[title="Player Spotify"]', pEmbed);
  if (plain && !ctrl) { fallbackEmbed(kind, id, hgt); return; }
  if (ctrl) {
    const fr = $('iframe', pEmbed);
    if (fr) fr.height = hgt;
    ctrl.loadUri(uri);
    ctrl.play();
    return;
  }
  pendingUri = uri;
  loadSpotifyApi().then((API) => {
    if (!live(s)) return;
    if (ctrl) { ctrl.loadUri(pendingUri); return; }
    const host = document.createElement('div');
    pEmbed.replaceChildren(host);
    // se il controller non risponde, resta l'embed ufficiale semplice
    setTimeout(() => { if (live(s) && !ctrl) { const [, k, i] = pendingUri.split(':'); fallbackEmbed(k, i, k === 'artist' ? hgt : 152); } }, 7000);
    API.createController(host, { uri: pendingUri, width: '100%', height: hgt }, (c) => {
      // player chiuso nel frattempo, oppure è già partito il fallback: questo controller non serve
      if (!live(s) || $('iframe[title="Player Spotify"]', pEmbed)) { try { c.destroy(); } catch (_) { /* niente */ } return; }
      ctrl = c;
      c.addListener('playback_update', onPlayback);
      c.addListener('ready', () => { if (!live(s)) return; try { c.play(); } catch (_) { /* il browser può chiedere il tocco sul player */ } });
    });
  }).catch(() => { if (live(s)) fallbackEmbed(kind, id, hgt); });
}
// testi e copertina del brano; restituisce le lettere del titolo per l'animazione
function fill() {
  const t = pMode === 'artist' ? ARTIST : TRACKS[pIdx];
  pTitle.textContent = t.title;
  const chars = splitChars(pTitle, true);
  pTitle.setAttribute('aria-label', t.title);
  chars.forEach((c) => c.setAttribute('aria-hidden', 'true'));
  pSub.textContent = pMode === 'artist' ? t.sub : [t.sub, t.year, t.len].filter(Boolean).join(' · ');
  pCover.src = t.cover;
  pNow.firstChild.textContent = pMode === 'artist' ? tr('discography') : tr('nowPlaying');
  pN.textContent = pMode === 'artist' ? 'Spotify' : String(pIdx + 1).padStart(2, '0');
  pTot.textContent = pMode === 'artist' ? '' : ' / ' + TRACKS.length;
  tlRows.forEach((r, i) => $('a', r).classList.toggle('is-playing', pMode === 'track' && i === pIdx));
  pRing.style.strokeDashoffset = '307.9';
  return chars;
}
function play() { embed(pMode === 'artist' ? 'artist' : 'track', pMode === 'artist' ? ARTIST.id : TRACKS[pIdx].id); }
function rectInset(el) {
  if (!el) return 'inset(50% 0% 50% 0%)';
  const r = el.getBoundingClientRect();
  const W = window.innerWidth, H = window.innerHeight;
  return `inset(${clamp(r.top, 0, H)}px ${clamp(W - r.right, 0, W)}px ${clamp(H - r.bottom, 0, H)}px ${clamp(r.left, 0, W)}px)`;
}
let pOrigin = null;
let pTl = null;
const deckParts = ['.player__top', '.player__disc', '.player__title', '.player__sub', '.player__embed', '.player__eq', '.player__hint', '.player__nav'];
function openPlayer(mode, idx, origin) {
  pMode = mode; pIdx = idx || 0; pOrigin = origin;
  if (pOpen) { changeTrack(); return; }
  pSession++;
  pOpen = true;
  pLastFocus = document.activeElement;
  // contenuti pronti ma nascosti prima che il pannello si apra: niente titolo che compare da solo
  killSwap();
  const c = tone(curTrack());
  gsap.set(player, { '--pl-bg': c.bg, '--pl-fg': c.fg });
  gsap.set(pSlot, { clearProps: 'all' });
  gsap.set(pWash, { clipPath: 'circle(0px at 50% 50%)' });
  gsap.set(pArm, { rotation: 8 });
  gsap.set([pN, pSub, pCover], { clearProps: 'transform,opacity,visibility' });
  const chars = fill();
  gsap.set('.player__deck', { autoAlpha: 1 });
  gsap.set(deckParts, { autoAlpha: 0 });
  player.hidden = false;
  document.documentElement.classList.add('player-open');
  if (lenis) lenis.stop();
  snd.fx('backspin'); snd.duck(true);
  // il riquadro della riga cliccata si allarga a tutto schermo, poi tutto il contenuto entra insieme, in cascata
  const d = reduced ? 0 : 1;
  if (pTl) pTl.kill();
  pTl = gsap.timeline();
  pTl.fromTo(pBg, { clipPath: rectInset(origin) }, { clipPath: 'inset(0px 0px 0px 0px)', duration: 0.9 * d, ease: 'expo.inOut' })
    .addLabel('in', 0.62 * d)
    .call(() => { snd.fx('needle'); play(); }, null, 'in')
    .fromTo('.player__disc', { xPercent: -60, rotation: -200, autoAlpha: 0 }, { xPercent: 0, rotation: 0, autoAlpha: 1, duration: 1.1 * d, ease: 'expo.out' }, 'in')
    .fromTo(pCover, { rotation: -120, scale: 0.6 }, { rotation: 0, scale: 1, duration: 0.9 * d, ease: 'expo.out' }, 'in')
    .set('.player__title', { autoAlpha: 1 }, 'in')
    .fromTo(chars, { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.7 * d, stagger: 0.02 * d, ease: 'expo.out' }, 'in')
    .fromTo(['.player__top', '.player__sub', '.player__embed', '.player__eq', '.player__hint', '.player__nav'], { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.6 * d, stagger: 0.06 * d, ease: 'power3.out' }, 'in');
  $('.player__close').focus({ preventScroll: true });
}
// cambio brano a player aperto: si alza il braccio, il disco esce dal piatto girando e ne entra un altro;
// il colore della nuova copertina si allarga dal centro del piatto, il titolo esce lettera per lettera
// e quello nuovo entra schiacciato dal basso. L'embed resta e carica il brano nuovo.
let swapTl = null;
let swapIn = null;
function killSwap(finish = true) {
  // un cambio ancora in corso arriva subito alla fine, così il successivo parte da uno stato pulito;
  // alla chiusura del player invece si ferma e basta (niente brano ricaricato a player chiuso)
  if (swapTl) { if (finish) swapTl.progress(1); swapTl.kill(); swapTl = null; }
  if (swapIn) { if (finish) swapIn.progress(1); swapIn.kill(); swapIn = null; }
}
function changeTrack(dir = 1) {
  killSwap();
  if (reduced) {
    const c = tone(curTrack());
    gsap.set(player, { '--pl-bg': c.bg, '--pl-fg': c.fg });
    fill(); play();
    return;
  }
  const from = dir > 0 ? 'start' : 'end';
  const old = $$('.c', pTitle);
  const r = $('.player__disc').getBoundingClientRect();
  const at = `${Math.round(r.left + r.width / 2)}px ${Math.round(r.top + r.height / 2)}px`;
  const far = Math.ceil(Math.hypot(window.innerWidth, window.innerHeight));
  swapTl = gsap.timeline();
  swapTl
    // via il disco vecchio
    .to(pArm, { rotation: -16, duration: 0.32, ease: 'power2.out', overwrite: true }, 0)
    .to(old, { yPercent: -115, rotation: () => gsap.utils.random(-12, 12), autoAlpha: 0, duration: 0.36, stagger: { each: 0.012, from }, ease: 'power3.in' }, 0)
    .to([pSub, pN], { yPercent: -100, autoAlpha: 0, duration: 0.3, ease: 'power2.in' }, 0)
    .call(() => snd.fx('scratch', 0.3, 0.12), null, 0.12)
    .to(pSlot, { xPercent: -135, rotation: -150 * dir, scale: 0.86, autoAlpha: 0, duration: 0.55, ease: 'power3.in' }, 0.12)
    // il colore della copertina nuova si allarga dal centro del piatto
    .call(() => { gsap.set(pWash, { backgroundColor: tone(curTrack()).bg, clipPath: `circle(0px at ${at})` }); }, null, 0.4)
    .to(pWash, { clipPath: `circle(${far}px at ${at})`, duration: 0.95, ease: 'expo.inOut' }, 0.4)
    .call(() => {
      const c = tone(curTrack());
      gsap.to(player, { '--pl-fg': c.fg, duration: 0.45, ease: 'power1.inOut' });
    }, null, 0.72)
    // dentro il disco nuovo
    .call(() => {
      const chars = fill();
      play();
      swapIn = gsap.timeline();
      swapIn
        .fromTo(pSlot, { xPercent: -135, rotation: -260 * dir, scale: 0.86, autoAlpha: 0 }, { xPercent: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 1.05, ease: 'expo.out' }, 0)
        .fromTo(pCover, { scale: 0.55 }, { scale: 1, duration: 0.9, ease: 'expo.out' }, 0.1)
        .fromTo(chars, { yPercent: 115, scaleY: 1.9, autoAlpha: 0, transformOrigin: '50% 100%' }, { yPercent: 0, scaleY: 1, autoAlpha: 1, duration: 0.95, stagger: { each: 0.028, from }, ease: 'expo.out' }, 0.12)
        .fromTo([pN, pSub], { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.6, stagger: 0.08, ease: 'expo.out' }, 0.3)
        .call(() => snd.fx('needle'), null, 0.62)
        .to(pArm, { rotation: 8, duration: 0.5, ease: 'power3.out' }, 0.62);
    }, null, 0.68)
    .call(() => { gsap.set(player, { '--pl-bg': tone(curTrack()).bg }); gsap.set(pWash, { clipPath: 'circle(0px at 50% 50%)' }); }, null, 1.36);
}
function closePlayer() {
  if (!pOpen) return;
  pOpen = false;
  pSession++;          // qualunque risposta di Spotify in arrivo viene scartata
  clearEmbed();        // musica ferma subito, anche se il player era appena stato aperto
  if (pTl) pTl.kill();
  killSwap(false);
  snd.fx('needle'); snd.duck(false);
  tlRows.forEach((r) => $('a', r).classList.remove('is-playing'));
  const target = pOrigin && document.body.contains(pOrigin) ? rectInset(pOrigin) : 'inset(50% 0% 50% 0%)';
  const d = reduced ? 0 : 1;
  // tutto il contenuto esce insieme, poi il pannello si richiude sulla riga
  pTl = gsap.timeline({
    onComplete: () => {
      player.hidden = true;
      document.documentElement.classList.remove('player-open');
      if (lenis) lenis.start();
      if (pLastFocus) pLastFocus.focus({ preventScroll: true });
    },
  });
  pTl.to(['.player__top', '.player__deck'], { autoAlpha: 0, duration: 0.3 * d, ease: 'power2.in' })
    .to(pBg, { clipPath: target, duration: 0.7 * d, ease: 'expo.inOut' }, '<0.15');
}
tlRows.forEach((row) => {
  const a = $('a', row);
  a.addEventListener('click', (e) => { e.preventDefault(); openPlayer('track', +a.dataset.track, a); });
});
$$('[data-artist]').forEach((b) => b.addEventListener('click', () => openPlayer('artist', 0, b)));
$('.player__close').addEventListener('click', closePlayer);
// precedente / successivo: dai pulsanti, ma anche dalla rotella, dal gesto di lato e dalle frecce
function stepTrack(step) {
  if (!pOpen) return;
  if (pMode === 'artist') { pMode = 'track'; pIdx = step > 0 ? 0 : TRACKS.length - 1; } else pIdx = (pIdx + step + TRACKS.length) % TRACKS.length;
  pOrigin = $(`a[data-track="${pIdx}"]`);
  changeTrack(step);
}
$$('.player__btn').forEach((b) => b.addEventListener('click', () => stepTrack(+b.dataset.step)));
// un gesto = un brano: dopo ogni cambio la rotella e il gesto restano fermi per 650 ms
const pInner = $('.player__inner');
let stepLock = 0;
const doStep = (s) => { if (performance.now() < stepLock) return; stepLock = performance.now() + 650; stepTrack(s); };
let wheelAcc = 0;
let wheelT = 0;
let wheelArmed = true; // un gesto di rotella (o l'inerzia del trackpad) cambia un solo brano
player.addEventListener('wheel', (e) => {
  if (!pOpen) return;
  // sopra l'embed di Spotify la rotella resta sua (liste lunghe nella modalita' artista)
  if (e.target.closest && e.target.closest('iframe, .player__embed')) return;
  // se il contenuto e' piu' alto dello schermo scorre quello, come prima
  if (pInner.scrollHeight > pInner.clientHeight + 2) return;
  e.preventDefault();
  const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  // le pause si misurano sull'orario dell'input (timeStamp), non su quello in cui la pagina riesce a gestirlo:
  // un blocco momentaneo durante l'animazione non deve far sembrare "nuovo" un gesto ancora in corso
  const at = e.timeStamp;
  if (at - wheelT > 180) { wheelAcc = 0; wheelArmed = true; } // pausa: inizia un nuovo gesto
  wheelT = at;
  wheelAcc += d;
  if (wheelArmed && Math.abs(wheelAcc) > 60 && performance.now() >= stepLock) { wheelArmed = false; doStep(wheelAcc > 0 ? 1 : -1); wheelAcc = 0; }
}, { passive: false });
// al tocco si cambia brano trascinando di lato (in verticale il pannello scorre come sempre)
let swipe = null;
player.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' || e.target.closest('iframe, .player__embed, button, a')) return;
  swipe = { x: e.clientX, y: e.clientY, t: performance.now() };
});
player.addEventListener('pointerup', (e) => {
  if (!swipe) return;
  const dx = e.clientX - swipe.x;
  const dy = e.clientY - swipe.y;
  const dt = performance.now() - swipe.t;
  swipe = null;
  if (dt < 700 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) doStep(dx < 0 ? 1 : -1);
});
player.addEventListener('pointercancel', () => { swipe = null; });
document.addEventListener('keydown', (e) => {
  if (!pOpen) return;
  if (e.key === 'Escape') { e.preventDefault(); closePlayer(); }
  if (!(e.target.closest && e.target.closest('iframe'))) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); doStep(1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); doStep(-1); }
  }
  if (e.key === 'Tab') {
    // il focus resta dentro il player
    const f = $$('button, [href], iframe', player).filter((el) => !el.hidden && el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], lastEl = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); } else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
  }
});
// disco che gira, braccio, equalizzatore: si muovono solo mentre il brano suona
let pRot = 0;
const eqSeeds = eqBars.map(() => Math.random() * 10);
gsap.ticker.add((time) => {
  if (!pOpen || reduced) return;
  const playing = pPlaying ? 1 : 0;
  pRot += playing ? 1.9 : 0.12;
  pVinyl.style.transform = `rotate(${pRot.toFixed(2)}deg)`;
  for (let i = 0; i < eqBars.length; i++) {
    const n = 0.5 + 0.5 * Math.sin(time * (2.1 + (i % 6) * 0.5) + eqSeeds[i]) * Math.sin(time * 1.3 + eqSeeds[i]);
    const v = playing ? Math.min(1, 0.12 + n * 0.6 + kick * 0.45 * Math.sin(i / eqBars.length * Math.PI)) : 0.06;
    eqBars[i].style.transform = `scaleY(${v.toFixed(3)})`;
  }
});

/* ---------------- fader = menu, indicatore Lato A/B, aggancio delle sezioni ---------------- */
const fader = $('.fader');
const knob = $('.fader__knob');
const rail = $('.fader__rail');
const faderHit = $('.fader__hit');
const faderTip = $('.fader__tip');
const faderLinks = $$('.fader__marks a');
const navSide = $('.nav__side');
const navDot = $('.nav__track i');
const navTrack = $('.nav__track');
// menu fisso in alto e pulsante "salta intro" (rev. 36)
const navEl = $('.nav');
const menuLinks = $$('.nav__menu a');
const burger = $('.nav__burger');
const skipBtn = $('.skipintro');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const maxScroll = () => Math.max(1, ScrollTrigger.maxScroll(window));
const curScroll = () => (lenis ? lenis.scroll : window.scrollY);
function scrollToY(y, opts = {}) {
  if (lenis) lenis.scrollTo(y, { force: true, ...opts });
  else window.scrollTo(0, y);
}

// mappa della pagina, rifatta a ogni refresh di ScrollTrigger (i pin cambiano le altezze):
// - punti di arrivo: dove una sezione sta intera a schermo (per bio, studio e club: un paragrafo / ruolo / didascalia per volta)
// - tratti liberi: sezioni più alte dello schermo e la striscia orizzontale del Mondo, dove si scorre senza aggancio
const tl2y = (tl, time) => { const st = tl.scrollTrigger; return st.start + (time / tl.duration()) * (st.end - st.start); };
const SECTIONS = [
  // fermata in più (rev. 31): Emanuele grande a tutto schermo, prima che si rompa nei punti
  { id: 'hero', stops: () => (FILM_ON ? [0, tl2y(heroTl, FILM), tl2y(heroTl, HERO_LIVE), tl2y(heroTl, HERO_BIG)] : [0, tl2y(heroTl, HERO_BIG)]), free: FILM_ON ? () => [8, tl2y(heroTl, FILM) - 8] : null },
  { id: 'bio', stops: () => bioStops.map((t) => tl2y(bioTl, t)) },
  { id: 'tour' },
  { id: 'numbers' },
  { id: 'studio', stops: () => studioStops.map((t) => tl2y(studioTl, t)) },
  { id: 'tracks' },
  { id: 'flip', cut: true },
  { id: 'club', stops: () => clubStops.map((t) => tl2y(clubTl, t)) },
  { id: 'cut-world', cut: true },
  { id: 'world', free: () => [worldMove.scrollTrigger.start + 2, worldMove.scrollTrigger.end - 2] },
  { id: 'cut-booking', cut: true },
  { id: 'booking' },
];
let pagePts = [], pageFree = [], pageSecs = [];
function mapPage() {
  const H = window.innerHeight, Y = window.scrollY, M = maxScroll();
  const pts = [0, M], free = [];
  pageSecs = SECTIONS.map((d) => {
    const el = document.getElementById(d.id);
    if (!el) return null;
    const top = el.getBoundingClientRect().top + Y;
    const bot = Math.max(top, top + el.offsetHeight - H); // sezione allineata in fondo allo schermo
    let stops;
    if (d.stops) stops = d.stops();
    else if (d.cut) stops = [top, bot];
    else stops = bot - top > 8 ? [top, bot] : [top];
    if (d.free) { if (!d.stops) stops = [top, bot]; free.push(d.free()); }
    else if (!d.stops && !d.cut && bot - top > 8) free.push([top + 2, bot - 2]); // sezione alta: dentro si scorre libero
    stops = stops.map((v) => Math.min(M, Math.max(0, v)));
    pts.push(...stops);
    return { id: d.id, top, end: top + el.offsetHeight, entry: stops[0] };
  }).filter(Boolean);
  pagePts = [...new Set(pts.map((v) => Math.round(v)))].sort((a, b) => a - b);
  pageFree = free;
  // tacche del menu alla quota di arrivo di ogni sezione
  faderLinks.forEach((a) => {
    const sec = pageSecs.find((x) => x.id === a.dataset.sec);
    if (sec) a.parentElement.style.setProperty('--at', (clamp01(sec.entry / M) * 100).toFixed(2) + '%');
  });
  // etichette troppo vicine (sezioni corte): la tacca resta al suo posto, il nome si sposta quanto basta
  const RH = rail.clientHeight, GAP = 27;
  let prevY = -1e9;
  faderLinks.forEach((a) => {
    const y = (parseFloat(a.parentElement.style.getPropertyValue('--at')) || 0) / 100 * RH;
    const ny = Math.max(y, prevY + GAP);
    a.style.setProperty('--dy', (ny - y).toFixed(1) + 'px');
    prevY = ny;
  });
}
ScrollTrigger.addEventListener('refresh', mapPage);
function secAt(y) {
  const mid = y + window.innerHeight * 0.5;
  let cur = pageSecs[0];
  for (const sx of pageSecs) if (mid >= sx.top) cur = sx;
  return cur;
}
const secName = (id) => { const a = faderLinks.find((x) => x.dataset.sec === id); return a ? a.textContent : ''; };

let curSec = '';
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate: (st) => {
    const p = st.progress;
    if (isMobile()) { gsap.set(knob, { scaleX: p, y: 0 }); gsap.set(faderTip, { x: Math.min(rail.clientWidth - faderTip.offsetWidth / 2 - 8, Math.max(faderTip.offsetWidth / 2 + 8, p * rail.clientWidth)), xPercent: -50 }); }
    else gsap.set(knob, { y: p * (rail.clientHeight), scaleX: 1 });
    gsap.set(navDot, { x: p * navTrack.clientWidth - 4 });
    const sx = pageSecs.length ? secAt(curScroll()) : null;
    if (sx && sx.id !== curSec) {
      curSec = sx.id;
      faderLinks.forEach((a) => a.classList.toggle('is-on', a.dataset.sec === sx.id || (sx.id === 'flip' && a.dataset.sec === 'tracks') || (sx.id === 'cut-world' && a.dataset.sec === 'club') || (sx.id === 'cut-booking' && a.dataset.sec === 'world')));
      const on = faderLinks.find((a) => a.classList.contains('is-on'));
      if (on) { faderTip.textContent = on.textContent; knob.setAttribute('aria-valuetext', on.textContent); }
      menuLinks.forEach((a) => { if (on && a.dataset.sec === on.dataset.sec) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
    menuState();
    knob.setAttribute('aria-valuenow', String(Math.round(p * 100)));
  },
});
ScrollTrigger.create({
  trigger: '#club', start: 'top 50%', endTrigger: 'html', end: 'bottom bottom',
  onToggle: (s) => { navSide.classList.toggle('is-b', s.isActive); navSide.classList.toggle('is-a', !s.isActive); },
});
navSide.classList.add('is-a');

// trascinare la levetta (o toccare la barra sul telefono) porta la pagina in quel punto
let faderDrag = false;
const railP = (e) => { const r = rail.getBoundingClientRect(); return isMobile() ? clamp01((e.clientX - r.left) / r.width) : clamp01((e.clientY - r.top) / r.height); };
function dragTo(e) { scrollToY(railP(e) * maxScroll(), { lerp: 0.22 }); }
[faderHit, knob].forEach((el) => {
  el.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || document.documentElement.classList.contains('player-open')) return;
    faderDrag = true; fader.classList.add('is-drag');
    el.setPointerCapture(e.pointerId);
    dragTo(e); e.preventDefault();
    snd.fx('slide', true);
  });
  el.addEventListener('pointermove', (e) => { if (faderDrag) dragTo(e); });
  const end = () => { if (!faderDrag) return; faderDrag = false; fader.classList.remove('is-drag'); snapper.arm(); };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
});
// le voci del menu portano al punto di arrivo della sezione (paragrafo intero, non l'inizio vuoto del pin)
function goSec(id) {
  const sx = pageSecs.find((x) => x.id === id);
  if (!sx) return;
  const d = Math.abs(sx.entry - curScroll()) / window.innerHeight;
  snapper.hold();
  scrollToY(sx.entry, { duration: Math.min(2.4, 0.8 + d * 0.12), easing: (t) => 1 - Math.pow(1 - t, 4), onComplete: () => snapper.release() });
}
faderLinks.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); goSec(a.dataset.sec); }));

// ---------- menu fisso in alto (rev. 36) ----------
// compare quando il film iniziale è finito e l'hero è composto; prima la pagina resta pulita
function menuState() {
  const y = curScroll();
  const past = !FILM_ON || (!!heroTl.scrollTrigger && y >= tl2y(heroTl, HERO_LIVE) - 4);
  document.body.classList.toggle('has-menu', past);
  if (!past && navEl.classList.contains('is-open')) closeMenu();
  // il "salta intro" vive solo durante il film, a sito aperto
  document.body.classList.toggle('intro-on', FILM_ON && heroReady && !past);
}
ScrollTrigger.addEventListener('refresh', menuState);
function openMenu() {
  navEl.classList.add('is-open'); burger.setAttribute('aria-expanded', 'true');
  if (lenis) lenis.stop();
  const first = menuLinks[0]; if (first) first.focus({ preventScroll: true });
}
function closeMenu(focusBurger) {
  navEl.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false');
  if (lenis && heroReady) lenis.start();
  if (focusBurger) burger.focus({ preventScroll: true });
}
burger.addEventListener('click', () => (navEl.classList.contains('is-open') ? closeMenu() : openMenu()));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && navEl.classList.contains('is-open')) closeMenu(true); });
menuLinks.forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  if (navEl.classList.contains('is-open')) closeMenu();
  goSec(a.dataset.sec);
}));

// ---------- salta intro (rev. 36) ----------
// non salta di colpo: la pagina scorre da sola fino all'hero composto, con calma, così il film si gode tutto
skipBtn.addEventListener('click', () => {
  if (!heroTl.scrollTrigger) return;
  const to = tl2y(heroTl, HERO_LIVE);
  const left = Math.max(0, to - curScroll()) / window.innerHeight;
  if (!lenis) { window.scrollTo({ top: to, behavior: 'smooth' }); return; }
  document.body.classList.add('is-skipping');
  snapper.hold();
  scrollToY(to, {
    // rallentato: il film scorre quasi alla sua velocità naturale (circa 1,1 s per schermo, fino a 14 s)
    duration: Math.min(14, Math.max(3, 1.2 + left * 1.1)),
    easing: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
    lock: true,
    onComplete: () => { snapper.release(); document.body.classList.remove('is-skipping'); menuState(); },
  });
});
// tastiera sulla levetta: frecce = sezione precedente / successiva, Home / Fine
knob.addEventListener('keydown', (e) => {
  const y = curScroll();
  let to = null;
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') to = pageSecs.map((x) => x.entry).find((v) => v > y + 4);
  else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') to = pageSecs.map((x) => x.entry).reverse().find((v) => v < y - 4);
  else if (e.key === 'Home') to = 0;
  else if (e.key === 'End') to = maxScroll();
  if (to == null) return;
  e.preventDefault();
  snapper.hold();
  scrollToY(to, { duration: 1.1, onComplete: () => snapper.release() });
});

// aggancio: quando lo scroll si ferma a metà tra due blocchi (o a metà di un paragrafo), la pagina si porta
// al punto di arrivo più vicino nella direzione in cui si stava andando, così il testo non resta tagliato.
// Nei tratti liberi (sezioni lunghe, striscia del Mondo) non interviene. Con "riduci movimento" non c'è.
const snapper = (() => {
  const api = { arm() {}, hold() {}, release() {} };
  if (!lenis) return api;
  let last = 0, lastY = 0, dir = 1, armed = false, busy = false, held = false, touching = false;
  const poke = () => { last = performance.now(); armed = true; busy = false; };
  lenis.on('scroll', (l) => {
    const y = l.scroll;
    if (!busy && !held && Math.abs(y - lastY) > 0.5) { dir = y > lastY ? 1 : -1; armed = true; last = performance.now(); }
    lastY = y;
  });
  addEventListener('wheel', poke, { passive: true });
  addEventListener('touchstart', () => { touching = true; busy = false; }, { passive: true });
  addEventListener('touchend', () => { touching = false; poke(); }, { passive: true });
  addEventListener('keydown', (e) => { if (/Arrow|Page|Space|Home|End/.test(e.code || e.key)) poke(); });
  function snap() {
    const y = lenis.scroll;
    if (!pagePts.length || pageFree.some(([a, b]) => y > a && y < b)) return;
    let prev = 0, next = maxScroll();
    for (const v of pagePts) { if (v <= y + 1) prev = v; else { next = v; break; } }
    if (Math.abs(y - prev) < 2 || Math.abs(next - y) < 2) return;
    // un po' di spinta nella direzione del gesto: basta un quarto del tratto per passare al blocco dopo
    const push = Math.min((next - prev) * 0.25, window.innerHeight * 0.14); // basta un colpo di rotellina
    const to = dir > 0 ? (y - prev > push ? next : prev) : (next - y > push ? prev : next);
    const d = Math.abs(to - y) / window.innerHeight;
    busy = true;
    lenis.scrollTo(to, { duration: Math.min(1.2, 0.45 + d * 0.6), easing: (t) => 1 - Math.pow(1 - t, 3), onComplete: () => { busy = false; lastY = lenis.scroll; } });
  }
  gsap.ticker.add(() => {
    if (!armed || busy || held || touching || faderDrag || document.documentElement.classList.contains('player-open')) return;
    if (performance.now() - last < 240 || lenis.isScrolling) return;
    armed = false;
    snap();
  });
  api.arm = () => { last = performance.now(); armed = true; };
  api.hold = () => { held = true; armed = false; };
  api.release = () => { held = false; armed = false; lastY = lenis.scroll; };
  return api;
})();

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
  // nell'hero composto le linee del crocino diventano bianche, più sottili e passano dietro Emanuele (rev. 31):
  // sono due linee dentro il pin, sotto la figura; quelle rosse a tutta pagina si spengono finché il puntatore è lì
  const heroPin = $('.hero__pin'), heroFig = $('.hero__figure');
  const mkH = (cls) => { const d = document.createElement('i'); d.className = cls; d.setAttribute('aria-hidden', 'true'); heroPin.insertBefore(d, heroFig); return d; };
  const hxl = mkH('hero__xh hero__xh--x'); const hyl = mkH('hero__xh hero__xh--y');
  gsap.set(hxl, { scaleY: 0.5 }); gsap.set(hyl, { scaleX: 0.5 });
  const hxY = q(hxl, 'y'); const hyX = q(hyl, 'x');
  let px = -1, py = -1;
  const heroXh = () => {
    if (py < 0) return;
    const r = heroPin.getBoundingClientRect();
    const inside = heroOn && heroLive && wipe.p < 0.5 && py >= r.top && py <= r.bottom;
    document.documentElement.classList.toggle('xh-hero', inside);
    if (inside) { hxY(py - r.top); hyX(px - r.left); }
  };
  window.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; heroXh(); }, { passive: true });
  if (lenis) lenis.on('scroll', heroXh); else window.addEventListener('scroll', heroXh, { passive: true });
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
  // piani di profondità col puntatore: Emanuele, i solchi e i look scontornati si spostano a velocità diverse
  const fx = gsap.quickTo('.hero__img, .hero__gl', 'x', { duration: 1, ease: 'power3' });
  const gx = gsap.quickTo('.hero__grooves', 'x', { duration: 1.4, ease: 'power3' });
  const bx = gsap.quickTo('.bio__cuts', 'x', { duration: 1.1, ease: 'power3' });
  const rx = gsap.quickTo('.bio__ring', 'x', { duration: 1.5, ease: 'power3' });
  const sx = gsap.quickTo('.studio__cuts', 'x', { duration: 1.1, ease: 'power3' });
  const dx = gsap.quickTo('.studio__disc', 'x', { duration: 1.5, ease: 'power3' });
  const nx2 = gsap.quickTo('.studio__num', 'x', { duration: 1.8, ease: 'power3' });
  window.addEventListener('pointermove', (e) => {
    const k = e.clientX / window.innerWidth - 0.5;
    fx(k * -14); gx(k * 30); bx(k * -22); rx(k * 34); sx(k * -24); dx(k * 36); nx2(k * 60);
  }, { passive: true });
}

/* ---------------- ordine dei trigger ----------------
   i pin dei tagli sono creati prima di quelli di club e world: senza riordinare, il calcolo
   delle posizioni non conta gli spaziatori dei pin precedenti e i tagli finiscono nel punto sbagliato */
const domOrder = (a, b) => {
  const ea = a.trigger instanceof Element ? a.trigger : null;
  const eb = b.trigger instanceof Element ? b.trigger : null;
  if (!ea || !eb) return (ea ? 1 : 0) - (eb ? 1 : 0); // i trigger senza elemento (pagina intera) vanno per primi
  if (ea === eb) return 0;
  return ea.compareDocumentPosition(eb) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
};
ScrollTrigger.sort((a, b) => (a.vars.containerAnimation ? 1 : 0) - (b.vars.containerAnimation ? 1 : 0) || domOrder(a, b));

/* ---------------- avvio: il loader genera l'hero ---------------- */
// Mentre la pagina carica, migliaia di punti girano come i solchi di un vinile e si staccano uno alla volta,
// dal basso verso l'alto, fino a stampare il ritratto nel punto esatto in cui c'è la foto dell'hero.
// Al 100% si sceglie se entrare con l'audio (il gesto sblocca il suono); entrando i punti diventano la foto vera.
const loaderFx = (() => {
  const canvas = $('.loader__fx');
  if (!canvas || reduced) return null;
  const ctx = canvas.getContext('2d');
  const st = { p: 0, out: 0, spin: 0 };
  let W = 0, H = 0, parts = [], cx = 0, cy = 0, R = 1, alive = true, sampledFrom = null;
  // il rettangolo in cui la foto è davvero disegnata (object-fit: contain, appoggiata in basso)
  function drawnRect(img) {
    const r = img.getBoundingClientRect();
    const ar = (img.naturalWidth || 1179) / (img.naturalHeight || 1600);
    let w = r.width, h = r.width / ar;
    if (h > r.height) { h = r.height; w = h * ar; }
    return { x: r.left + (r.width - w) / 2, y: r.bottom - h, w, h };
  }
  function sample(img) {
    sampledFrom = img;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const r = drawnRect(img);
    const step = isMobile() ? 5 : 6;
    const cols = Math.max(1, Math.floor(r.w / step)), rowsN = Math.max(1, Math.floor(r.h / step));
    const off = document.createElement('canvas');
    off.width = cols; off.height = rowsN;
    const o = off.getContext('2d', { willReadFrequently: true });
    o.drawImage(img, 0, 0, cols, rowsN);
    const data = o.getImageData(0, 0, cols, rowsN).data;
    // centro del vinile: dove stanno i solchi dell'hero, dietro la testa
    cx = r.x + r.w / 2; cy = r.y + r.h * 0.4; R = Math.min(Math.max(r.w, r.h) * 0.62, Math.hypot(W, H) * 0.48);
    const rings = 16;
    const old = parts;
    parts = [];
    for (let y = 0; y < rowsN; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        if (data[i + 3] < 128) continue;
        const l = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
        const ty = r.y + (y + 0.5) * (r.h / rowsN);
        const prev = old[parts.length];
        parts.push({
          tx: r.x + (x + 0.5) * (r.w / cols), ty,
          rad: ((Math.floor(Math.sqrt(Math.random()) * rings * 0.8) + rings * 0.2 + 0.5) / rings) * R,
          ang: prev ? prev.ang : Math.random() * Math.PI * 2,
          s: step * (0.2 + 0.74 * Math.pow(l, 0.75)),
          red: Math.random() < 0.05,
          // stampa dal basso verso l'alto, con un po' di disordine
          thr: 0.04 + 0.74 * (1 - (ty - r.y) / r.h) + Math.random() * 0.14,
          m: prev ? prev.m : 0,
        });
      }
    }
  }
  function frame() {
    if (!alive) return;
    ctx.clearRect(0, 0, W, H);
    st.spin += 0.006;
    const fade = 1 - st.out;
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? '#f0362b' : '#e7e4e0';
      for (const p of parts) {
        if (p.red !== !!pass) continue;
        const k = clamp((st.p - p.thr) / 0.14, 0, 1);
        p.m += (k - p.m) * 0.1;
        const a = p.ang + st.spin * (1.6 - (p.rad / R) * 0.9);
        const ox = cx + Math.cos(a) * p.rad, oy = cy + Math.sin(a) * p.rad;
        const e = p.m * p.m * (3 - 2 * p.m);
        const x = ox + (p.tx - ox) * e, y = oy + (p.ty - oy) * e;
        const s = 1.4 + (p.s - 1.4) * e;
        ctx.globalAlpha = (0.32 + 0.68 * e) * fade;
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize', () => { if (alive && sampledFrom) sample(sampledFrom); });
  requestAnimationFrame(frame);
  return { st, sample, stop() { alive = false; } };
})();

const gate = $('.loader__gate');
const prog = { v: 0 };
const loaderState = $('.loader__state');
const MIN_LOAD = reduced ? 0 : 2600; // tempo minimo perché la stampa del ritratto si veda tutta
const t0 = performance.now();
// i punti stampano la foto 1 (il primo fotogramma del film); senza film, la foto dell'hero come prima
const loaderImg = FILM_ON ? filmP1 : heroImg;
const critical = [document.fonts ? document.fonts.ready : Promise.resolve(), waitImg(heroImg), waitImg(loaderImg)];
let loaded = 0;
critical.forEach((p) => p.finally(() => { loaded++; }));
waitImg(loaderImg).then(() => { if (loaderFx && loaderImg.naturalWidth) loaderFx.sample(loaderImg); });
waitImg(heroImg).then(() => { if (heroImg.naturalWidth) startHeroFx(); });
let isReady = false;
gsap.ticker.add(function loading() {
  if (!document.body.contains(loader)) { gsap.ticker.remove(loading); return; }
  // con il film il grosso è il video: pesa tre quarti dell'avanzamento (i punti si stampano man mano che arriva)
  const real = FILM_ON ? (loaded / critical.length) * 0.25 + filmLoad.frac * 0.75 : loaded / critical.length;
  const timed = MIN_LOAD ? Math.min(1, (performance.now() - t0) / MIN_LOAD) : 1;
  const late = performance.now() - t0 > (FILM_ON ? 12000 : 8000); // rete lentissima: si entra comunque (il video continua ad arrivare)
  const target = late ? 1 : Math.min(real, timed);
  prog.v += (target - prog.v) * 0.09;
  if (target === 1 && prog.v > 0.995) prog.v = 1;
  if (loaderFx && !isReady) loaderFx.st.p = prog.v * 1.04;
  loaderNum.textContent = String(Math.round(prog.v * 100)).padStart(3, '0');
  loaderLine.style.transform = `scaleX(${prog.v})`;
  if (prog.v === 1 && !isReady) { isReady = true; ready(); }
});

function ready() {
  if (loaderFx) loaderFx.st.p = 1.2;
  loaderState.textContent = tr('loaderReady');
  // nei browser automatizzati dei test si entra da soli e in silenzio (?gate forza la scelta)
  const force = new URLSearchParams(location.search).has('gate');
  if (navigator.webdriver && !force) { enter('off'); return; }
  gate.hidden = false;
  gsap.fromTo(gate.children, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.1, ease: 'expo.out' });
  // al telefono il bottone sta in basso, al posto del contatore: il 100 lascia il posto
  if (isMobile()) gsap.to('.loader__count', { autoAlpha: 0, y: 12, duration: 0.4, ease: 'power2.in' });
  // il fuoco va sulla scelta fatta l'ultima volta (musica + effetti la prima volta)
  ($(`[data-mode="${snd.wanted()}"]`, gate) || $('.gate__go', gate)).focus({ preventScroll: true });
  gate.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if (!b) return;
    enter(b.dataset.mode);
  });
}

let entered = false;
function enter(mode) {
  if (entered) return;
  entered = true;
  snd.setMode(mode); // dentro il gesto: il browser sblocca l'audio solo qui
  if (mode !== 'off') gsap.delayedCall(0.12, () => snd.fx('needle'));
  window.scrollTo(0, 0);
  ScrollTrigger.refresh();
  const done = () => {
    loader.remove(); if (loaderFx) loaderFx.stop(); if (lenis) lenis.start(); heroReady = true; menuState();
    if (!FILM_ON) gsap.delayedCall(0.5, heroDemo);
  };
  // rete lentissima: il video non è ancora tutto in memoria, intanto si usa l'indirizzo diretto
  if (FILM_ON && !filmLoad.done && !filmVideo.src) { filmVideo.preload = 'auto'; filmVideo.src = filmVideo.dataset.src; }
  if (reduced || !FILM_ON) {
    if (!reduced) {
      const tl0 = gsap.timeline();
      tl0.to(['.loader__gate', '.loader__top', '.loader__count', '.loader__line'], { autoAlpha: 0, y: 10, duration: 0.5, ease: 'power2.in', stagger: 0.04 }, 0)
        .to(loader, { backgroundColor: 'rgba(5,2,3,0)', duration: 0.6, ease: 'power1.out' }, 0.2)
        .add(heroIntro(), 0.25);
      if (loaderFx) tl0.to(loaderFx.st, { out: 1, duration: 1, ease: 'power2.inOut' }, 0.35);
      tl0.add(done, 1.4);
      return;
    }
    gsap.set(loader, { autoAlpha: 0 });
    heroIntro().progress(1);
    done();
    return;
  }
  // l'interfaccia del loader se ne va, il fondo diventa trasparente (sotto c'è il primo fotogramma del film),
  // i punti si dissolvono mentre compare la foto 1 vera nello stesso punto: il loader è diventato la pagina.
  // L'hero si compone più avanti, con lo scroll, alla fine del film.
  const tl = gsap.timeline();
  tl.to(['.loader__gate', '.loader__top', '.loader__count', '.loader__line'], { autoAlpha: 0, y: 10, duration: 0.5, ease: 'power2.in', stagger: 0.04 }, 0)
    .to(loader, { backgroundColor: 'rgba(5,2,3,0)', duration: 0.6, ease: 'power1.out' }, 0.2)
    // la foto inizia ad avvicinarsi mentre i punti si sciolgono, poi compare "scorri per continuare"
    .to(filmZoom, { z: isMobile() ? 1.16 : 1.2, duration: 9, ease: 'sine.out', onUpdate: applyFilmZoom }, 0.45)
    .call(() => { if (filmSt.t < 0.01) gsap.fromTo('.film__cue', { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' }); }, null, 2.6);
  if (loaderFx) tl.to(loaderFx.st, { out: 1, duration: 1, ease: 'power2.inOut' }, 0.35);
  tl.add(done, 1.4);
}

window.addEventListener('load', () => ScrollTrigger.refresh());

/* ---------------- oggetti 3D (fx3d.js): si caricano a pagina pronta, senza pesare sul loader ---------------- */
if (!reduced) {
  const start3d = () => (document.fonts ? document.fonts.ready : Promise.resolve())
    .then(() => import('./fx3d.js'))
    .then((m) => m.fx3d({ gsap, snd, isMobile, finePointer, getKick: () => kick, getPulse: () => pulse, tracks: TRACKS, bio: bio3d }))
    .catch(() => {}); // senza WebGL restano il cerchio rosso e la copertina 2D
  const later = () => (window.requestIdleCallback ? requestIdleCallback(start3d, { timeout: 1500 }) : setTimeout(start3d, 300));
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });
}
mq.addEventListener('change', () => ScrollTrigger.refresh());
