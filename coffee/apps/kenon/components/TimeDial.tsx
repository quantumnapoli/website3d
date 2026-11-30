'use client';
import { useEffect, useRef, useState } from 'react';
import { initMotion, gsap, ScrollTrigger, scrollToTarget, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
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

  // ——— ingresso: la testata scende, il quadrante del loading atterra e «prende vita», la barra temporale si apre dal centro
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const mobile = window.matchMedia('(max-width: 860px)').matches;
    let offReveal = () => {};
    let offLand = () => {};
    let call: gsap.core.Tween | null = null;
    const ctx = gsap.context(() => {
      const chrome = '.mast__logo, .mast__mid, .mast__right > *';
      gsap.set(chrome, { autoAlpha: 0, y: -14 });
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
      tl.to(chrome, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08 }, 0.1);
      if (mobile) {
        gsap.set('.tbar', { clipPath: 'inset(0 50% 0 50%)' });
        gsap.set('.tbar li', { autoAlpha: 0, y: 8 });
        tl.to('.tbar', { clipPath: 'inset(0 0% 0 0%)', duration: 0.9, ease: 'power3.inOut', clearProps: 'clipPath' }, 0.25)
          .to('.tbar li', { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.05, clearProps: 'opacity,visibility,transform' }, 0.55);
      } else {
        // il quadrante vero resta nascosto finché quello del loading non è atterrato nello stesso punto
        gsap.set('.dial', { autoAlpha: 0 });
        gsap.set('.dial__read', { autoAlpha: 0, y: 10 });
        const live = gsap.timeline({ paused: true });
        live.set('.dial', { autoAlpha: 1 }, 0)
          .fromTo('.dial__hands', { rotation: -70, transformOrigin: '50% 50%' }, { rotation: 0, duration: 1.5, ease: 'elastic.out(1, .55)' }, 0)
          .fromTo('.dial__pin', { scale: 1.9 }, { scale: 1, duration: 0.9, ease: 'power3.out' }, 0)
          .fromTo('.dial__ring', { strokeOpacity: 1 }, { strokeOpacity: 0.5, duration: 1.1, ease: 'power2.out', clearProps: 'strokeOpacity' }, 0)
          .to('.dial__read', { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', clearProps: 'transform,opacity,visibility' }, 0.25);
        let lived = false;
        const go = () => { if (lived) return; lived = true; call?.kill(); live.play(); };
        window.addEventListener('kenon:dial-land', go, { once: true });
        offLand = () => window.removeEventListener('kenon:dial-land', go);
        // rete di sicurezza: se il quadrante del loading non atterra (loading assente/abbreviato) parte comunque
        offReveal = onReveal(() => { tl.play(); call = gsap.delayedCall(1.6, go); });
        return;
      }
      offReveal = onReveal(() => { tl.play(); });
    });
    return () => { offReveal(); offLand(); call?.kill(); ctx.revert(); };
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
          <div className="dial__hands">
            <div ref={hourRef} className="dial__hand dial__hand--h" />
            <div ref={minRef} className="dial__hand dial__hand--m" />
          </div>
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
