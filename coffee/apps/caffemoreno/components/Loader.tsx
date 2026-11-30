'use client';
// Loading di Caffè Moreno — «NAPOLI si riempie»: la parola, a lettere enormi in Anton, è una tazza che si riempie di
// espresso (rosso Moreno con la crema color crema sul bordo) con la superficie inclinata che ondeggia a impulsi.
// Il livello è pilotato da `--pre` (progresso reale del kit); il contatore è in Anton. A caricamento concluso
// una LAMA DIAGONALE rossa (seguita da una lama blu notte, come i wipe del sito) spazza lo schermo e scopre la hero.
// Si animano solo clip-path, transform, opacity e proprietà di sola pittura: nessun layout.
import { useEffect, useRef, useState } from 'react';
import { gsap } from '@lab/kit/motion';
import { getPreloader } from '@lab/kit/preloader';

// geometria della lama (percentuali): sbalzo del taglio, larghezza lama rossa, larghezza lama blu notte
const SLANT = 26;
const W_RED = 30;
const W_NIGHT = 11;
// verticale (mobile): la lama sale dal basso
const SLANT_V = 17;
const WV_RED = 24;
const WV_NIGHT = 9;
const OVER = 0.35; // sovrapposizione tra strati: nessuna cucitura

const poly = (pts: [number, number][]) => `polygon(${pts.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(',')})`;

export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const word = el.querySelector<HTMLElement>('.pre__word')!;
    const num = el.querySelector<HTMLElement>('.pre__n')!;
    el.setAttribute('data-js', '');
    // progresso reale = font + poster della hero. La sequenza (8,7 MB desktop) NON si attende: con rete reale i primi fotogrammi
    // arrivavano dopo 4–5 s e il loading superava i 5 s; i fotogrammi continuano a caricarsi dietro l'ingresso, come prima.
    const pre = getPreloader({ min: 1500, sequence: false, images: '.hero__poster img' });

    // ---- progresso: contatore e ondeggiamento della superficie (impulso ogni 12,5 %) ----
    let lastN = -1;
    let lastStep = 0;
    let pulseAt = performance.now() - 5000;
    const off = pre.subscribe((p) => {
      const n = Math.round(p * 100);
      if (n !== lastN) { lastN = n; num.textContent = String(n); }
      const step = Math.floor(p * 8 + 1e-4);
      if (step > lastStep) { lastStep = step; pulseAt = performance.now(); }
      const age = (performance.now() - pulseAt) / 1000;
      const slosh = Math.cos(age * 15) * Math.exp(-age * 3.4);
      const tilt = 4.5 * (1 - p) + 8 * slosh * (1 - p * 0.55);
      word.style.setProperty('--tilt', tilt.toFixed(2));
    });

    const ctx = gsap.context(() => {
      pre.ready.then(() => {
        const finish = () => { pre.release(); setGone(true); };
        if (pre.skip || pre.reduced) {
          // deep link o reduced-motion: nessun movimento, solo una dissolvenza breve
          pre.reveal();
          gsap.to(el, { autoAlpha: 0, duration: pre.skip ? 0.2 : 0.4, ease: 'none', onComplete: finish });
          return;
        }
        el.setAttribute('data-ph', 'full');
        const ink = el.querySelector<HTMLElement>('.pre__ink')!;
        const red = el.querySelector<HTMLElement>('.pre__blade--red')!;
        const night = el.querySelector<HTMLElement>('.pre__blade--night')!;
        const vertical = window.matchMedia('(max-aspect-ratio: 4/5)').matches;
        const [sl, wr, wn] = vertical ? [SLANT_V, WV_RED, WV_NIGHT] : [SLANT, W_RED, W_NIGHT];
        // a = posizione del bordo d'attacco della lama: parte fuori schermo, finisce oltre il lato opposto
        const from = vertical ? 100 : -sl;
        const to = vertical ? -(sl + wr + wn) : 100 + wr + wn;
        const paint = (a: number) => {
          if (vertical) {
            // la lama sale: bordo d'attacco in alto, inclinato (sinistra più in basso)
            ink.style.clipPath = poly([[0, -60], [100, -60], [100, a], [0, a + sl]]);
            red.style.clipPath = poly([[0, a + sl - OVER], [100, a - OVER], [100, a + wr], [0, a + sl + wr]]);
            night.style.clipPath = poly([[0, a + sl + wr - OVER], [100, a + wr - OVER], [100, a + wr + wn], [0, a + sl + wr + wn]]);
          } else {
            // la lama corre a destra: bordo d'attacco a destra, inclinato (in alto più a destra)
            ink.style.clipPath = poly([[a + sl, 0], [230, 0], [230, 100], [a, 100]]);
            red.style.clipPath = poly([[a - wr + sl, 0], [a + sl + OVER, 0], [a + OVER, 100], [a - wr, 100]]);
            night.style.clipPath = poly([[a - wr - wn + sl, 0], [a - wr + sl + OVER, 0], [a - wr + OVER, 100], [a - wr - wn, 100]]);
          }
        };
        const blade = { a: from };
        paint(from);
        const tl = gsap.timeline({ onComplete: finish });
        tl
          // colpo: la tazza è piena, la parola «batte»
          .fromTo('.pre__stage', { scale: 1 }, { scale: 1.045, duration: 0.14, ease: 'power4.out', yoyo: true, repeat: 1 }, 0)
          .to('.pre__ui', { autoAlpha: 0, duration: 0.2, ease: 'power2.in' }, 0.18)
          // la lama spazza lo schermo; la parte ancora da tagliare scivola via spinta dal filo
          .to(blade, { a: to, duration: 1.1, ease: 'power2.inOut', onUpdate: () => paint(blade.a) }, 0.3)
          .to('.pre__stage', vertical ? { y: '-5svh', duration: 0.9, ease: 'power2.in' } : { x: '6vw', duration: 0.9, ease: 'power2.in' }, 0.4)
          // a metà corsa la hero è già sotto la lama: parte l'ingresso
          .add(() => pre.reveal(), 0.62);
      });
    }, el);
    return () => { off(); ctx.revert(); };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="pre" data-preloader data-state="loading" data-ph="loading">
      <div className="pre__ink">
        <div className="pre__slab" aria-hidden="true" />
        <div className="pre__stage" aria-hidden="true">
          <div className="pre__word">
            <span className="pre__w pre__w--line">NAPOLI</span>
            <span className="pre__w pre__w--crema">NAPOLI</span>
            <span className="pre__w pre__w--red">NAPOLI</span>
          </div>
        </div>
        <div className="pre__ui" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="pre__logo" src="/brand/logo-moreno.webp" width={640} height={236} alt="" decoding="async" />
          <span className="pre__tag kicker">Il vero espresso napoletano</span>
          <div className="pre__count">
            <span className="pre__lab kicker"><span className="pre__lab--a">Estrazione</span><span className="pre__lab--b">Servito</span></span>
            <span className="pre__num display"><span className="pre__n" /><small>%</small></span>
          </div>
        </div>
      </div>
      <div className="pre__blade pre__blade--red" aria-hidden="true" />
      <div className="pre__blade pre__blade--night" aria-hidden="true" />
      <span className="sr-only" data-pre-status role="status" aria-live="polite">Caricamento di Caffè Moreno, Napoli Energy</span>
    </div>
  );
}
