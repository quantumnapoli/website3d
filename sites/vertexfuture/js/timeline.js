// Timeline globale: un solo numero p ∈ [0, 1] governa tutta la scena.
// p deriva dallo scroll (ScrollTrigger) con un'interpolazione morbida; lo stato strutturale è funzione pura di p,
// quindi scroll avanti, indietro o fermo producono sempre lo stesso fotogramma per lo stesso p.
import { gsap, ScrollTrigger } from '../_shared/engine/core.js';
import { clamp } from './util.js';

export const CHAPTERS = [
  { id: 'origin', n: '01', name: 'The Origin', a: 0.0, b: 0.12, key: 0.112 },
  { id: 'foundation', n: '02', name: 'The Foundation', a: 0.12, b: 0.25, key: 0.236 },
  { id: 'rise', n: '03', name: 'The Rise', a: 0.25, b: 0.42, key: 0.405 },
  { id: 'inside', n: '04', name: 'Inside the Structure', a: 0.42, b: 0.54, key: 0.512 },
  { id: 'materials', n: '05', name: 'Material Intelligence', a: 0.54, b: 0.65, key: 0.598 },
  { id: 'city', n: '06', name: 'The City', a: 0.65, b: 0.78, key: 0.768 },
  { id: 'beyond', n: '07', name: 'Beyond Tomorrow', a: 0.78, b: 0.9, key: 0.872 },
  { id: 'final', n: '08', name: 'The Final Statement', a: 0.9, b: 1.0, key: 1.0 },
];

export function chapterAt(p) {
  for (let i = CHAPTERS.length - 1; i >= 0; i--) if (p >= CHAPTERS[i].a) return i;
  return 0;
}

/**
 * @param {object} o
 * @param {boolean} o.reduced  stati statici: p salta al fotogramma chiave del capitolo visibile
 * @param {number} o.lengthVh  lunghezza totale dello scroll in vh
 */
export function createTimeline({ reduced, lengthVh, lenis }) {
  const state = { raw: 0, p: 0, chapter: 0, changed: true, velocity: 0 };
  const main = document.getElementById('chapters');
  const sections = CHAPTERS.map((c) => document.getElementById(c.id));
  const listeners = [];

  if (!reduced) {
    // ogni capitolo occupa in altezza esattamente il suo intervallo di progress
    sections.forEach((s, i) => { s.style.height = `${(CHAPTERS[i].b - CHAPTERS[i].a) * lengthVh}vh`; });
    // l'ultimo vh di scroll "chiude" su p = 1: aggiungiamo un viewport perché end = bottom bottom
    sections[sections.length - 1].style.height = `${(CHAPTERS[7].b - CHAPTERS[7].a) * lengthVh + 100}vh`;
    ScrollTrigger.create({
      trigger: main, start: 'top top', end: 'bottom bottom',
      // quantizzato a 1e-5 (≈ 0,1 px di scroll): stesso scroll → stesso p, senza residui sub-pixel
      onUpdate: (self) => { state.raw = Math.round(self.progress * 1e5) / 1e5; },
      onRefresh: (self) => { state.raw = Math.round(self.progress * 1e5) / 1e5; },
    });
  } else {
    // movimento ridotto: un capitolo per schermata, la scena salta allo stato chiave senza animazioni
    sections.forEach((s, i) => {
      ScrollTrigger.create({
        trigger: s, start: 'top 55%', end: 'bottom 55%',
        onToggle: (self) => { if (self.isActive) state.raw = CHAPTERS[i].key; },
      });
    });
  }

  let lastP = -1, lastT = performance.now();
  function update(dtFrame) {
    // tempo reale (non quello limitato del ticker): anche su dispositivi lenti p raggiunge lo scroll in tempi umani
    const now = performance.now();
    const dt = Math.min(0.25, Math.max(dtFrame || 0, (now - lastT) / 1000));
    lastT = now;
    if (reduced) {
      state.p = state.raw;
    } else {
      // interpolazione esponenziale indipendente dal frame rate: scroll veloce = avanzamento rapido ma fluido
      const k = 1 - Math.exp(-dt * 9);
      const d = state.raw - state.p;
      state.p = Math.abs(d) < 1e-5 ? state.raw : state.p + d * k;
    }
    state.p = clamp(state.p);
    state.velocity = dt > 0 ? (state.p - lastP) / dt : 0;
    state.changed = state.p !== lastP;
    lastP = state.p;
    const ch = chapterAt(state.p);
    if (ch !== state.chapter) { state.chapter = ch; listeners.forEach((fn) => fn(ch)); }
  }

  /** Scroll verso un capitolo (menu, indicatore, tastiera). */
  function goTo(i) {
    const s = sections[i];
    if (!s) return;
    let y;
    if (reduced) y = s.offsetTop;
    else {
      const total = main.offsetHeight - window.innerHeight;
      y = main.offsetTop + total * (i === 7 ? 1 : CHAPTERS[i].a + (CHAPTERS[i].key - CHAPTERS[i].a) * 0.35);
      if (i === 0) y = 0;
    }
    if (lenis && !reduced) {
      const dist = Math.abs(y - window.scrollY) / window.innerHeight;
      lenis.scrollTo(y, { duration: Math.min(4.2, 1.2 + dist * 0.14), easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
    } else window.scrollTo({ top: y, behavior: 'auto' });
  }

  return {
    state,
    update,
    goTo,
    onChapter: (fn) => listeners.push(fn),
    sections,
    refresh: () => ScrollTrigger.refresh(),
    gsap,
  };
}
