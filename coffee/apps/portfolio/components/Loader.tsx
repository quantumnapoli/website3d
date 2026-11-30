'use client';
// Loading del portfolio — «dieci fotogrammi»: una pellicola di dieci formati, uno per concept, che si
// impressionano mentre i caricamenti reali avanzano (font, copertine, parete della hero). A caricamento
// concluso i dieci fotogrammi diventano pannelli a tutto schermo e si aprono verso l'alto sulla hero.
import { useEffect, useRef, useState } from 'react';
import { gsap } from '@lab/kit/motion';
import { getPreloader } from '@lab/kit/preloader';
import type { Brand } from './Lab';

export default function Loader({ brands }: { brands: Brand[] }) {
  const root = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const pre = getPreloader({ images: '.pre-frame img, .wall img', min: 1500 });
    const off = pre.subscribe((p) => {
      if (count.current) count.current.textContent = String(Math.min(10, Math.max(1, Math.ceil(p * 10 - 0.001)))).padStart(2, '0');
      if (pct.current) pct.current.textContent = `${Math.round(p * 100)}%`;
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
        const tl = gsap.timeline({ onComplete: finish });
        // Ingrandimento dei fotogrammi con la tecnica FLIP: SOLO transform (scale/translate), mai width/height,
        // che produrrebbero layout shift (CLS) anche dentro un overlay fisso.
        const frames = gsap.utils.toArray<HTMLElement>('.pre-frame', el);
        gsap.set(frames, { transformOrigin: '0 0' });
        const vw = window.innerWidth, vh = window.innerHeight, colW = vw / frames.length;
        tl.to('.pre-meta', { autoAlpha: 0, y: 12, duration: 0.35, ease: 'power2.in' });
        const tops: number[] = [];
        frames.forEach((f, i) => {
          const r = f.getBoundingClientRect();
          tops[i] = r.top;
          tl.to(f, { x: i * colW - r.left, y: -r.top, scaleX: (colW + 1) / r.width, scaleY: vh / r.height, borderColor: 'transparent', duration: 0.7, ease: 'power3.inOut' }, 0.1);
        });
        tl.to('.pre-img', { opacity: 0, duration: 0.35, ease: 'power2.in' }, 0.1)
          .set(el, { backgroundColor: 'transparent' }, 0.8)
          // i pannelli si aprono verso l'alto, da sinistra a destra, SOLO dopo l'ingrandimento (stessa proprietà `y`:
          // due tween sovrapposti si contenderebbero il valore e darebbero uno strappo). Lo spostamento tiene conto della
          // posizione di partenza di ogni pannello (r.top): senza, resta una fascia colorata in cima che sparisce di colpo allo smontaggio.
          .to(frames, { y: (i) => -(tops[i] + vh + 6), duration: 0.9, ease: 'power3.inOut', stagger: 0.045 }, 0.8)
          // l'ingresso della hero parte quando i primi pannelli stanno già scoprendo lo schermo
          .add(() => pre.reveal(), 1.05);
      });
    }, el);
    return () => { off(); ctx.revert(); };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="pre" data-preloader data-state="loading">
      <div className="pre-strip" aria-hidden="true">
        {brands.map((b, i) => (
          <span className="pre-frame" key={b.slug} style={{ ['--i' as string]: i }}>
            <span className="pre-fill" style={{ background: b.tone?.[1] ?? '#c98a4b' }}>
              {b.thumb && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="pre-img" src={b.thumb} alt="" width={360} height={450} decoding="async" />
              )}
            </span>
          </span>
        ))}
      </div>
      <div className="pre-meta" aria-hidden="true">
        <span className="pre-kicker">Coffee Cinematic <em>Experience Lab</em></span>
        <span className="pre-num"><span ref={count}>01</span><small>/10</small></span>
        <span className="pre-pct" ref={pct}>0%</span>
      </div>
      <span className="pre-sr" data-pre-status role="status" aria-live="polite">Caricamento del Coffee Cinematic Experience Lab</span>
    </div>
  );
}
