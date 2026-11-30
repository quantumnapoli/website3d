'use client';
// 02 — La legna: la luce di una torcia rivela la catasta (puntatore su desktop, scroll su mobile).
import { useEffect, useRef } from 'react';
import { deferSetup } from '@/lib/defer';
import { gsap, initMotion, isTouch } from '@lab/kit/motion';
import { PAGES, WOODS } from '@/content/data';

export default function Legna() {
  const root = useRef<HTMLElement>(null);
  const torch = useRef<HTMLDivElement>(null);

  useEffect(() => deferSetup(() => {
    initMotion();
    const el = root.current!;
    const t = torch.current!;
    const mm = gsap.matchMedia(el);
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)', small: '(max-width: 767px)' }, (ctx) => {
      const { reduce, small } = ctx.conditions as { reduce: boolean; small: boolean };
      const setX = gsap.quickTo(t, 'x', { duration: reduce ? 0 : 0.9, ease: 'power3.out' });
      const setY = gsap.quickTo(t, 'y', { duration: reduce ? 0 : 0.9, ease: 'power3.out' });
      const place = (fx: number, fy: number) => {
        const r = el.getBoundingClientRect();
        setX(fx * r.width);
        setY(fy * window.innerHeight);
      };
      place(0.4, 0.42);
      if (reduce) { el.classList.add('is-static'); return; }

      const items = gsap.utils.toArray<HTMLElement>('.wood', el);
      const pointer = !isTouch() && !small;
      let moved = false;
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: el,
          start: small ? 'top 65%' : 'top top',
          end: small ? 'bottom 35%' : '+=200%',
          pin: !small,
          scrub: 0.5,
          onUpdate: (s) => {
            if (!pointer) {
              // mobile: la torcia percorre la catasta seguendo lo scroll
              const p = s.progress;
              const r = el.getBoundingClientRect();
              setX(r.width * (0.3 + 0.4 * (0.5 - 0.5 * Math.cos(p * Math.PI * 3))));
              setY(window.innerHeight * 0.42 - r.top);
            } else if (!moved) {
              // desktop, finché il puntatore resta fermo: la luce attraversa la scena con lo scroll
              const p = s.progress;
              place(0.38 + 0.2 * Math.sin(p * Math.PI * 2), 0.3 + 0.45 * p);
            }
          },
        },
      });
      tl.fromTo('.legna__radius', { scale: 0.55 }, { scale: 1.35, duration: 1 }, 0);
      items.forEach((it, i) => {
        tl.to(it, { '--heat': 1, duration: 0.12 } as gsap.TweenVars, 0.12 + i * 0.15);
        if (i > 0) tl.to(items[i - 1], { '--heat': 0.35, duration: 0.12 } as gsap.TweenVars, 0.12 + i * 0.15);
      });
      tl.from('.legna__notes > *', { opacity: 0, y: 24, stagger: 0.05, duration: 0.1 }, 0.62);

      let onMove: ((e: PointerEvent) => void) | null = null;
      if (pointer) {
        onMove = (e) => {
          moved = true;
          const r = el.getBoundingClientRect();
          setX(e.clientX - r.left);
          setY(e.clientY - r.top);
        };
        el.addEventListener('pointermove', onMove);
      }
      return () => { if (onMove) el.removeEventListener('pointermove', onMove); };
    });
    return () => mm.revert();
  }), []);

  return (
    <section id="legna" ref={root} className="legna" aria-labelledby="legna-title">
      <div className="legna__stage" aria-hidden="true">
        <img className="legna__img" src="/media/wood.webp" alt="" width={1920} height={1086} loading="lazy" decoding="async" />
        <div ref={torch} className="legna__torch">
          <div className="legna__radius" />
        </div>
      </div>

      <div className="legna__grid">
        <header className="legna__head">
          <p className="label">
            <span className="chap">02</span> La legna · verificato
          </p>
          <h2 id="legna-title" className="display" data-reveal>
            «Tostare il caffè a legna è <em>arte antica</em>»
          </h2>
          <p className="lede">
            A Napoli sono rimasti in pochi a farlo, e Italmoka è tra questi: il chicco non incontra la fiamma del gas, ma il calore lento di
            una catasta di legna stagionata.
          </p>
          <p className="source">
            Titolo e contenuti dal blog ufficiale,{' '}
            <a href={PAGES.legna} target="_blank" rel="noopener">
              italmoka.com, 17/07/2024 ↗
            </a>
          </p>
        </header>

        <ol className="legna__woods" aria-label="I legni della tostatura">
          {WOODS.map((w, i) => (
            <li key={w.name} className="wood" style={{ '--heat': 0.35 } as React.CSSProperties}>
              <span className="wood__n">0{i + 1}</span>
              <span className="wood__name">{w.name}</span>
              <span className="wood__latin">{w.latin}</span>
              <span className="wood__note">{w.note}</span>
            </li>
          ))}
        </ol>

        <div className="legna__notes">
          <p>
            <strong>Stagionata.</strong> La legna dev’essere stagionata e conservata con cura, per eliminare l’umidità residua.
          </p>
          <p>
            <strong>Lenta.</strong> Si scelgono legni che bruciano piano e mantengono a lungo la fiamma: la tostatura resta uniforme.
          </p>
          <p>
            <strong>Spaccata a mano.</strong> Secondo Charme Napoli, la legna di Italmoka è tagliata con l’accetta.
          </p>
        </div>
      </div>
      <p className="cgi-tag">CGI · rappresentazione, non foto dell’azienda</p>
    </section>
  );
}
