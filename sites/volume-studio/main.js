// 2Buttons — orchestratore. Ogni sezione vive in js/<sezione>.js ed esporta init(ctx).
// Le sezioni usano position: sticky (niente pin di ScrollTrigger), quindi l'ordine di init non sposta i trigger.
import {
  THREE, gsap, ScrollTrigger, smoothScroll, boot, webglAvailable, noWebGLFallback, customCursor,
  isMobile, reducedMotion,
} from './_shared/engine/core.js';
import { flipLetters } from './js/util.js';
import { BRAND, CONTATTO_EMAIL, LAVORI } from './js/config.js';

const SEZIONI = ['apertura', 'viaggio', 'manifesto', 'servizi', 'lavori', 'laboratorio', 'metodo', 'ovunque', 'duebottoni', 'contatti', 'chiusura'];

const webgl = webglAvailable();
if (!webgl) noWebGLFallback();

const lenis = smoothScroll();
document.querySelectorAll('[data-flip]').forEach(flipLetters);

// loader: marchio lettera per lettera + contatore reale (segue la barra di boot)
const brandEl = document.querySelector('.loader__brand');
if (brandEl) {
  brandEl.innerHTML = [...BRAND].map((c) => `<span class="ll">${c}</span>`).join('');
  gsap.fromTo(brandEl.querySelectorAll('.ll'), { yPercent: 105 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.06, delay: 0.1 });
}
const numEl = document.querySelector('.loader__num');
const barEl = document.querySelector('.loader__bar i');
if (numEl && barEl) {
  const cnt = { v: 0 };
  const tick = () => {
    const m = /scaleX\(([\d.]+)\)/.exec(barEl.style.transform || '');
    const target = m ? parseFloat(m[1]) * 100 : 0;
    cnt.v += (target - cnt.v) * 0.12;
    numEl.textContent = Math.round(cnt.v);
  };
  gsap.ticker.add(tick);
  document.addEventListener('volume:ready', () => { numEl.textContent = '100'; gsap.ticker.remove(tick); }, { once: true });
}

// nav: si nasconde scorrendo verso il basso, ricompare risalendo
const nav = document.querySelector('.nav');
let lastY = 0;
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate: (self) => {
    const y = self.scroll();
    nav.classList.toggle('is-hidden', y > lastY && y > window.innerHeight * 0.6);
    lastY = y;
  },
});

const ctx = { THREE, gsap, ScrollTrigger, lenis, isMobile, reducedMotion, webgl, BRAND, CONTATTO_EMAIL, LAVORI };

async function avvia() {
  const critici = [];
  for (const nome of SEZIONI) {
    try {
      const mod = await import(`./js/${nome}.js`);
      const out = mod.init ? await mod.init(ctx) : null;
      if (out && Array.isArray(out.ready)) critici.push(...out.ready);
    } catch (err) {
      console.warn(`[volume] sezione ${nome} non avviata`, err);
    }
  }
  customCursor();
  await boot(critici, {
    onReady: () => {
      document.dispatchEvent(new CustomEvent('volume:ready'));
      // sipario che si alza
      const loader = document.querySelector('.loader');
      if (loader) gsap.to(loader, { yPercent: -100, duration: 1.1, ease: 'expo.inOut' });
      ScrollTrigger.refresh();
    },
  });
}
avvia();
