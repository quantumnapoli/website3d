'use client';
import { useEffect, useRef, useState } from 'react';
import { initMotion, ScrollTrigger, scrollToTarget } from '@lab/kit/motion';
import { CHAPTERS } from './data';

/** Navigazione "macchina del tempo": quadrante fisso (desktop) + barra temporale orizzontale (mobile).
 *  Le lancette girano con lo scroll di tutta la pagina; i capitoli sono solo quelli verificati. */
export default function TimeDial() {
  const [active, setActive] = useState(0);
  const hourRef = useRef<HTMLDivElement>(null);
  const minRef = useRef<HTMLDivElement>(null);
  const progRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    initMotion();
    const triggers: ScrollTrigger[] = [];
    let io: IntersectionObserver | null = null;
    // dopo l'idratazione: il quadrante non serve al primo paint
    const start = () => {
    triggers.push(
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (self) => {
          const p = self.progress;
          if (hourRef.current) hourRef.current.style.transform = `rotate(${p * 360}deg)`;
          if (minRef.current) minRef.current.style.transform = `rotate(${p * 360 * 9}deg)`;
          if (progRef.current) progRef.current.style.transform = `scaleX(${p})`;
        },
      }),
    );
    // capitolo attivo: IntersectionObserver su una linea al 55% del viewport (nessun ScrollTrigger in più da ricalcolare)
    io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target as HTMLElement;
          const i = CHAPTERS.findIndex((c) => c.id === el.id);
          if (i < 0) return;
          setActive(i);
          document.body.dataset.theme = el.dataset.theme || 'dark';
        });
      },
      { rootMargin: '-55% 0px -45% 0px' },
    );
    CHAPTERS.forEach((c) => { const el = document.getElementById(c.id); if (el) io!.observe(el); });
    };
    const w = window as Window & typeof globalThis;
    const id = typeof w.requestIdleCallback === 'function' ? w.requestIdleCallback(start, { timeout: 1200 }) : w.setTimeout(start, 200);
    return () => {
      if (typeof w.cancelIdleCallback === 'function') w.cancelIdleCallback(id); else w.clearTimeout(id);
      io?.disconnect(); triggers.forEach((t) => t.kill());
    };
  }, []);

  useEffect(() => {
    const bar = barRef.current;
    const btn = bar?.querySelectorAll('button')[active] as HTMLElement | undefined;
    if (bar && btn && getComputedStyle(bar).display !== 'none') {
      bar.scrollTo({ left: btn.offsetLeft - bar.clientWidth / 2 + btn.clientWidth / 2, behavior: 'smooth' });
    }
  }, [active]);

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    // con i pin la sezione è avvolta da .pin-spacer: punta allo spacer
    const target = el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
    scrollToTarget(target as HTMLElement, 0);
    el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  };

  const cur = CHAPTERS[active];
  const n = CHAPTERS.length;
  return (
    <>
      <nav className="dial" aria-label="Macchina del tempo: capitoli">
        <div className="dial__face">
          <svg viewBox="0 0 132 132" aria-hidden="true">
            <circle className="dial__ring" cx="66" cy="66" r="64" />
            {Array.from({ length: 60 }, (_, i) => {
              const a = (i / 60) * Math.PI * 2;
              const r1 = i % 5 === 0 ? 55 : 58;
              return <line key={i} className="dial__minor" x1={66 + Math.sin(a) * r1} y1={66 - Math.cos(a) * r1} x2={66 + Math.sin(a) * 61} y2={66 - Math.cos(a) * 61} />;
            })}
          </svg>
          {CHAPTERS.map((c, i) => {
            const a = (i / n) * Math.PI * 2;
            const x = Math.sin(a) * 41, y = -Math.cos(a) * 41;
            return (
              <button
                key={c.id}
                type="button"
                className="dial__tick"
                style={{ transform: `translate(${x}px, ${y}px)` }}
                aria-label={`Capitolo ${c.n} · ${c.label} (${c.era})`}
                aria-current={i === active ? 'true' : undefined}
                onClick={() => go(c.id)}
              />
            );
          })}
          <div ref={hourRef} className="dial__hand dial__hand--h" />
          <div ref={minRef} className="dial__hand dial__hand--m" />
          <div className="dial__pin" />
        </div>
        <div className="dial__read" aria-live="polite">
          <div className="dial__n">{cur.n === '0' ? '·' : cur.n}</div>
          <div className="dial__label">{cur.label}</div>
          <div className="dial__era">{cur.era}</div>
        </div>
      </nav>

      <nav className="tbar" aria-label="Barra temporale dei capitoli">
        <ol ref={barRef}>
          {CHAPTERS.map((c, i) => (
            <li key={c.id}>
              <button type="button" aria-current={i === active ? 'true' : undefined} onClick={() => go(c.id)}>
                <i>{c.n === '0' ? '·' : c.n}</i>
                <span>{c.label}</span>
              </button>
            </li>
          ))}
        </ol>
        <div ref={progRef} className="tbar__prog" />
      </nav>
    </>
  );
}
