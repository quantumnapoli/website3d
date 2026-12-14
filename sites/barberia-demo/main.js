// Barberia — hero demo "Il Taglio".
// Il video (Higgsfield, Happy Wan 480p) segue lo scroll; la tipografia è agganciata ai secondi del video:
// il rasoio taglia il titolo in due, le lettere arrivano sparse e si ricompongono come i capelli,
// il finale atterra nello spazio vuoto accanto alla lama.
import { gsap, ScrollTrigger, smoothScroll, customCursor, isMobile, reducedMotion } from './_shared/engine/core.js';

// durante il caricamento la pagina resta ferma in cima
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
document.documentElement.classList.add('is-loading');
const lenis = smoothScroll();
if (lenis) lenis.stop();
customCursor();

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const eIn = (x) => x * x * x;
const eOut = (x) => 1 - Math.pow(1 - x, 3);
const eIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

const video = document.querySelector('.film__video');
const $ = (s) => document.querySelector(s);
const halfA = $('.slice__half--a'), halfB = $('.slice__half--b'), line = $('.slice__line');
const kicker = $('.kicker'), hint = $('.hint');
const scatter = $('[data-scatter]');
const gesture = [...document.querySelectorAll('.gesture .m > span')];
const final = $('.final'), finalTitle = $('.final__title .m > span');
const finalRest = [...document.querySelectorAll('.final__sub, .final .btn')];
const tcNow = $('.tc__now'), tcEnd = $('.tc__end'), tcBar = $('.tc__bar b');

// ---- lettere sparse: ogni carattere ha una posizione di partenza casuale (come un capello che vola)
const chars = [];
(function splitScatter() {
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        [...n.textContent].forEach((c) => {
          const s = document.createElement('span');
          s.className = 'ch'; s.textContent = c === ' ' ? ' ' : c;
          const a = Math.random() * Math.PI * 2, r = 0.35 + Math.random() * 0.65;
          s._d = { x: Math.cos(a) * r * (isMobile ? 160 : 520), y: Math.sin(a) * r * (isMobile ? 260 : 340), rot: (Math.random() - 0.5) * 160, delay: Math.random() * 0.45 };
          frag.appendChild(s); chars.push(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
  };
  walk(scatter);
})();

// ---- stato: p (0..1) segue lo scroll della hero con un po' d'inerzia
const st = { p: 0 };
gsap.to(st, { p: 1, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: reducedMotion ? true : 0.6 } });

// geometria del taglio: la diagonale del ritaglio va da (0, 66%) a (100%, 34%): l'angolo dipende dallo schermo
let ang = 0, dx = 1, dy = 0;
function layoutCut() {
  const w = innerWidth, h = innerHeight;
  ang = Math.atan2(-0.32 * h, w);
  dx = Math.cos(ang); dy = Math.sin(ang);
  const len = Math.hypot(w, h) * 1.1;
  line.style.width = `${len}px`; line.style.left = `${(w - len) / 2}px`;
}
layoutCut();
addEventListener('resize', layoutCut);
const intro = { k: 0 };

const fmt = (s) => `00:${String(Math.floor(s)).padStart(2, '0')}`;
let D = 10;
let lastSeek = -1;

function render() {
  const t = st.p * (D - 0.05);

  // seek: al massimo uno per frame e mai mentre il decoder è occupato
  if (video.readyState >= 2 && !video.seeking && Math.abs(t - lastSeek) > 1 / 48) {
    video.currentTime = t; lastSeek = t;
  }

  // 1 · il titolo intero fino al passaggio del rasoio (~2 s), poi le due metà scivolano lungo il taglio
  const cut = eOut(seg(t, 1.6, 2.35));
  const far = isMobile ? 220 : 520;
  gsap.set(halfA, { x: dx * far * cut, y: dy * far * cut - 40 * cut, rotation: -3 * cut, autoAlpha: 1 - eIn(seg(t, 1.9, 2.6)) });
  gsap.set(halfB, { x: -dx * far * cut, y: -dy * far * cut + 40 * cut, rotation: 3 * cut, autoAlpha: 1 - eIn(seg(t, 1.9, 2.6)) });
  const ln = seg(t, 1.45, 1.8);
  gsap.set(line, { scaleX: eOut(ln), rotation: ang * 180 / Math.PI, opacity: ln > 0 ? 1 - seg(t, 1.9, 2.35) : 0 });
  gsap.set(kicker, { autoAlpha: intro.k * (1 - seg(t, 0.8, 1.3)) });
  gsap.set(hint, { autoAlpha: intro.k * (1 - seg(t, 0.15, 0.5)) });

  // 2 · le lettere arrivano sparse e si ricompongono (2.7 → 4.3 s), poi volano via (5.0 → 5.5 s)
  const showS = t > 2.5 && t < 5.6;
  scatter.style.visibility = showS ? 'visible' : 'hidden';
  scatter.style.opacity = showS ? 1 : 0;
  if (showS) {
    const out = eIn(seg(t, 5.0, 5.5));
    chars.forEach((c) => {
      const d = c._d;
      const k = eOut(seg(t, 2.7 + d.delay, 3.9 + d.delay * 0.9)); // 0 sparso → 1 composto
      const fx = d.x * (1 - k) + d.x * 0.25 * out, fy = d.y * (1 - k) - 160 * out * (0.5 + d.delay);
      c.style.transform = `translate3d(${fx.toFixed(1)}px,${fy.toFixed(1)}px,0) rotate(${(d.rot * (1 - k) + d.rot * 0.3 * out).toFixed(1)}deg)`;
      c.style.opacity = (k * (1 - out)).toFixed(3);
    });
  }

  // 3 · "Un gesto. Una firma." mentre il barbiere lavora (5.7 → 8.2 s)
  gesture.forEach((g, i) => {
    const inn = eOut(seg(t, 5.7 + i * 0.25, 6.4 + i * 0.25));
    const out = eIn(seg(t, 7.8 + i * 0.1, 8.3 + i * 0.1));
    g.style.transform = `translateY(${((1 - inn) * 110 - out * 110).toFixed(1)}%)`;
  });

  // 4 · finale nello spazio vuoto accanto alla lama (8.9 → 9.8 s)
  const f = seg(t, 8.8, 9.6);
  final.style.visibility = f > 0 ? 'visible' : 'hidden';
  finalTitle.style.transform = `translateY(${((1 - eIO(f)) * 110).toFixed(1)}%)`;
  finalRest.forEach((el, i) => {
    const k = eOut(seg(t, 9.2 + i * 0.12, 9.75 + i * 0.12));
    el.style.opacity = k.toFixed(3);
    el.style.transform = `translateY(${((1 - k) * 22).toFixed(1)}px)`;
  });

  // su telefono il video verticale si sposta verso la lama nel finale
  if (isMobile) video.style.objectPosition = `${50 + 18 * eIO(seg(t, 8.2, 9.4))}% 50%`;

  tcNow.textContent = fmt(t);
  tcBar.style.transform = `scaleX(${st.p.toFixed(4)})`;
}

video.addEventListener('loadedmetadata', () => { D = video.duration || D; tcEnd.textContent = fmt(D); });
video.pause();
gsap.ticker.add(render);

// pulsanti magnetici (solo puntatore fine)
if (window.matchMedia('(pointer: fine)').matches) {
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const b = el.getBoundingClientRect();
      xTo((e.clientX - b.left - b.width / 2) * 0.3); yTo((e.clientY - b.top - b.height / 2) * 0.35);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

// ---------------------------------------------------------------------------------------------
// Caricamento. Su mobile (soprattutto iPhone) il browser non scarica il video in anticipo e ogni seek
// va in rete: lo scrub scatta o resta fermo. Quindi il video si scarica tutto in memoria (percentuale
// reale), diventa un blob locale e viene "sbloccato" con un play/pausa muto prima di liberare lo scroll.
// ---------------------------------------------------------------------------------------------
const pctEl = $('.preload__num'), lineEl = $('.preload__line b');
const shown = { v: 0 };
const setProgress = (k) => gsap.to(shown, {
  v: k, duration: 0.4, ease: 'power2.out', overwrite: true,
  onUpdate: () => { pctEl.textContent = Math.round(shown.v * 100); lineEl.style.transform = `scaleX(${shown.v})`; },
});

async function fetchVideo(url, onProgress) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const total = +res.headers.get('content-length') || 0;
    if (!res.body || !total) { const b = await res.blob(); onProgress(1); return URL.createObjectURL(b); }
    const reader = res.body.getReader();
    const chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value); got += value.length;
      onProgress(Math.min(got / total, 1));
    }
    return URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
  } catch (e) {
    onProgress(1);
    return url; // ripiego: streaming normale
  }
}

const waitEvent = (el, ev, ms) => new Promise((r) => { el.addEventListener(ev, r, { once: true }); setTimeout(r, ms); });

async function loadAll() {
  setProgress(0.02);
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  // su telefono una versione più leggera (640 px, 644 KB invece di 2 MB): il caricamento dura un terzo
  const src = await fetchVideo(isMobile ? video.dataset.srcMobile : video.dataset.src, (k) => setProgress(0.02 + k * 0.93));
  video.preload = 'auto';
  video.src = src;
  video.load();
  await waitEvent(video, 'loadeddata', 8000);
  // sblocco per iOS: un play muto rende disponibili i fotogrammi ai seek successivi
  try { await video.play(); } catch (e) { /* autoplay negato: i seek funzionano comunque col blob */ }
  video.pause();
  video.currentTime = 0;
  await fonts;
  setProgress(1);
  await new Promise((r) => setTimeout(r, 450));
}

// apertura: la linea del caricamento diventa la fessura da cui lo schermo si apre come un taglio
gsap.set('.slice__half span, .nav, .tc', { autoAlpha: 0 });
loadAll().then(() => {
  const d = reducedMotion ? 0.01 : 1;
  document.documentElement.classList.remove('is-loading');
  window.scrollTo(0, 0);
  if (lenis) lenis.start();
  gsap.timeline()
    .to('.preload__pct, .preload__note, .preload__brand', { autoAlpha: 0, y: -12, duration: 0.45 * d, ease: 'power2.in' }, 0)
    .to('.preload__line', { width: '100vw', duration: 0.55 * d, ease: 'expo.inOut' }, 0.15)
    .to('.preload__line b', { background: '#fff3dd', duration: 0.2 }, 0.5)
    .to('.preload__line', { autoAlpha: 0, duration: 0.5 * d }, 0.85)
    .to('.bars__top', { scaleY: 0, duration: 1.5 * d, ease: 'expo.inOut' }, 0.6)
    .to('.bars__bot', { scaleY: 0, duration: 1.5 * d, ease: 'expo.inOut' }, 0.6)
    .fromTo('.slice__half span', { autoAlpha: 0, scale: 1.08 }, { autoAlpha: 1, scale: 1, duration: 1.6 * d, ease: 'expo.out' }, 1.0)
    .to(intro, { k: 1, duration: 0.8 * d }, 1.6)
    .to('.nav, .tc', { autoAlpha: 1, duration: 0.8 * d }, 1.7)
    .add(() => document.querySelector('.preload').remove());
  ScrollTrigger.refresh();
});
