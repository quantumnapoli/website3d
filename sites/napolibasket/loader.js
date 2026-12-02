// Loader d'apertura: il campo si disegna col caricamento, lo stemma sta al centro di un cronometro dei 24 secondi
// le cui tacche si accendono una a una, dietro una percentuale gigante si riempie di ciano.
// Alla fine: lampo, lo stemma si ritira e le lame diagonali si aprono sulla home.
import { gsap, reducedMotion } from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const TICKS = 24;

export function introLoader() {
  const root = $('.boot');
  if (!root) return { finish: () => Promise.resolve() };
  root.classList.add('is-live'); // JS presente: il fallback CSS non serve più

  // tacche del cronometro
  const g = $('.boot__ticks', root);
  const ns = 'http://www.w3.org/2000/svg';
  const ticks = [];
  for (let i = 0; i < TICKS; i++) {
    const l = document.createElementNS(ns, 'line');
    const a = (i / TICKS) * Math.PI * 2 - Math.PI / 2;
    const r1 = 92, r2 = i % 6 === 0 ? 106 : 102;
    l.setAttribute('x1', 110 + Math.cos(a) * r1); l.setAttribute('y1', 110 + Math.sin(a) * r1);
    l.setAttribute('x2', 110 + Math.cos(a) * r2); l.setAttribute('y2', 110 + Math.sin(a) * r2);
    g.appendChild(l); ticks.push(l);
  }
  const lines = [...root.querySelectorAll('.boot__court [pathLength]')];
  const out = $('.boot__out', root), fill = $('.boot__fill', root), wrap = $('.boot__num', root);
  const ring = $('.boot__ring', root);
  const state = { p: 0 };
  let lit = -1;
  const render = () => {
    const p = state.p;
    const n = String(Math.round(p * 100));
    if (out.textContent !== n) { out.textContent = n; fill.textContent = n; }
    fill.style.clipPath = `inset(${(1 - p) * 100}% 0 0 0)`;
    lines.forEach((l, i) => { l.style.strokeDashoffset = String(1 - Math.min(1, Math.max(0, p * 1.25 - i * 0.03))); });
    ring.style.strokeDashoffset = String(1 - p);
    const k = Math.floor(p * TICKS + 0.001);
    if (k !== lit) { ticks.forEach((t, i) => t.classList.toggle('on', i < k)); lit = k; }
  };
  render();

  if (reducedMotion) {
    return {
      finish: () => new Promise((res) => {
        state.p = 1; render();
        gsap.to(root, { autoAlpha: 0, duration: 0.4, onComplete: () => { root.remove(); } });
        res();
      }),
    };
  }

  // ingresso: lame chiuse, il campo appare, lo stemma "rimbalza" dentro il cronometro
  gsap.from('.boot__core', { scale: 0.6, autoAlpha: 0, duration: 0.9, ease: 'back.out(1.8)' });
  gsap.from(wrap, { yPercent: 18, autoAlpha: 0, duration: 1.1, ease: 'expo.out', delay: 0.1 });
  gsap.from('.boot__tag', { y: 20, autoAlpha: 0, duration: 0.8, ease: 'power3.out', delay: 0.35 });
  const bounce = gsap.to('.boot__core img', { y: -6, duration: 0.42, ease: 'power1.out', yoyo: true, repeat: -1 });
  // avanzamento finto fino al 90%: il resto arriva quando la pagina è davvero pronta
  const prog = gsap.to(state, { p: 0.9, duration: 1.8, ease: 'power2.out', onUpdate: render });

  return {
    /** Chiude il loader; risolve quando le lame iniziano ad aprirsi (lì parte l'intro dell'hero). */
    finish: () => new Promise((res) => {
      prog.kill();
      const tl = gsap.timeline({ onComplete: () => root.remove() });
      tl.to(state, { p: 1, duration: 0.4, ease: 'power2.inOut', onUpdate: render })
        .add(() => bounce.kill())
        // sirena: lampo dal centro, lo stemma pulsa, il numero scatta via
        .to('.boot__core img', { y: 0, scale: 1.18, duration: 0.18, ease: 'power2.out' })
        .fromTo('.boot__flash', { scale: 0.2, autoAlpha: 0 }, { scale: 3.2, autoAlpha: 1, duration: 0.3, ease: 'power2.out' }, '<')
        .to('.boot__flash', { autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, '>-0.05')
        .to(wrap, { yPercent: -25, skewX: -12, autoAlpha: 0, duration: 0.45, ease: 'power3.in' }, '<-0.2')
        .to('.boot__tag', { y: -20, autoAlpha: 0, duration: 0.3, ease: 'power2.in' }, '<')
        .to('.boot__court', { autoAlpha: 0, duration: 0.4 }, '<')
        .to('.boot__core', { scale: 0.35, rotation: 20, autoAlpha: 0, duration: 0.45, ease: 'power3.in' }, '<0.1')
        // il fondo pieno sparisce: restano solo le lame, che si aprono sulla home
        .set(root, { backgroundColor: 'transparent' })
        .add(() => res(), '>-0.15')
        .to('.boot__b', { yPercent: -112, duration: 0.85, stagger: { each: 0.07, from: 'center' }, ease: 'power4.inOut' }, '>-0.2');
    }),
  };
}
