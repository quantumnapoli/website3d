'use client';
import { useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, scrollToTarget } from '@lab/kit/motion';
import { defer } from './sched';
import { LAB, SHOP, WAYPOINTS } from './data';

/** Plancia fissa: logo, ritorno al Lab, CTA shop e "linea di rotta" con le tappe (verticale a destra / orizzontale su mobile). */
export default function Chrome() {
  const [active, onActive] = useState(0);
  const fill = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let ctx: gsap.Context | null = null;
    // dopo gli effetti delle sezioni (che creano i pin), così le posizioni sono corrette
    const cancel = defer(9, () => {
      ctx = gsap.context(() => {
        // un solo trigger: avanzamento della rotta + tappa attiva (inizi delle sezioni ricalcolati a ogni refresh)
        let starts: number[] = [];
        const measure = () => {
          starts = WAYPOINTS.map((w) => {
            const sec = document.getElementById(w.id);
            if (!sec) return Infinity;
            const el = sec.parentElement?.classList.contains('pin-spacer') ? sec.parentElement : sec;
            return el.getBoundingClientRect().top + scrollY;
          });
        };
        measure();
        ScrollTrigger.addEventListener('refresh', measure);
        let last = -1;
        ScrollTrigger.create({
          start: 0,
          end: 'max',
          onUpdate: (s) => {
            fill.current?.style.setProperty('--p', s.progress.toFixed(4));
            const y = s.scroll() + innerHeight * 0.45;
            let i = 0;
            while (i < starts.length - 1 && y >= starts[i + 1]) i++;
            if (i !== last) { last = i; onActive(i); }
          },
        });
        return () => ScrollTrigger.removeEventListener('refresh', measure);
      });
    });
    return () => { cancel(); ctx?.revert(); };
  }, [onActive]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    scrollToTarget(`#${id}`);
    const el = document.getElementById(id);
    el?.setAttribute('tabindex', '-1');
    el?.focus({ preventScroll: true });
  };

  return (
    <>
      <header className="bridge">
        <a className="bridge__brand" href="#partenza" onClick={go('partenza')}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/logo-aco.webp" alt="" width={44} height={44} />
          <span className="bridge__name">
            <b>Caffè ACO</b>
            <i>The Coffee Voyage · concept</i>
          </span>
        </a>
        <div className="bridge__actions">
          <a className="bridge__lab" href={LAB}>
            <span aria-hidden="true">←</span> <span className="bridge__lab-l">Coffee</span> Lab
          </a>
          <a className="btn btn--signal" href={SHOP} target="_blank" rel="noopener">
            Shop<span className="bridge__long"> ufficiale</span> <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>

      <nav className="route" aria-label="Linea di rotta: tappe del viaggio">
        <span className="route__line" aria-hidden="true">
          <span className="route__fill" ref={fill} />
        </span>
        <ol>
          {WAYPOINTS.map((w, i) => (
            <li key={w.id} className={i === active ? 'is-active' : i < active ? 'is-past' : ''}>
              <a href={`#${w.id}`} onClick={go(w.id)} aria-current={i === active ? 'step' : undefined}>
                <span className="route__dot" aria-hidden="true" />
                <span className="route__n">{w.n}</span>
                <span className="route__label">{w.label}</span>
              </a>
            </li>
          ))}
        </ol>
        <p className="route__now" aria-hidden="true">
          <span>{WAYPOINTS[active].n}</span> {WAYPOINTS[active].label}
        </p>
      </nav>
    </>
  );
}
