'use client';
import { useEffect, useRef, useState } from 'react';
import { initMotion, gsap, ScrollTrigger, scrollToTarget, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
import { SECTIONS, SHOP, LAB } from './data';
import { enqueue } from './queue';

/** Radice client: motore di movimento, indice verticale (desktop) e indice compatto (mobile). */
export default function Experience({ children }: { children: React.ReactNode }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const railRef = useRef<HTMLElement>(null);
  const mobRef = useRef<HTMLDivElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    initMotion();
    // niente refresh globale all'evento "load" (arriva dopo il caricamento progressivo dei fotogrammi
    // e costerebbe un lungo ricalcolo): le immagini hanno dimensioni esplicite, i font sono già pronti.
    ScrollTrigger.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,resize' });
    const ctxs: gsap.Context[] = [];
    const job = (fn: () => void) => enqueue(() => { ctxs.push(gsap.context(fn)); });
    // gruppi di elementi (selettore, dimensione): risolti al momento dell'esecuzione del task
    const chunks = (sel: string, size: number) => {
      const n = document.querySelectorAll(sel).length;
      return Array.from({ length: Math.ceil(n / size) }, (_, i) => () => Array.from(document.querySelectorAll<HTMLElement>(sel)).slice(i * size, i * size + size));
    };
    const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cancels = [
      job(() => {
        SECTIONS.forEach((s, i) => {
          const sec = document.getElementById(s.id);
          if (!sec) return;
          // se la sezione è pinnata, il suo pin-spacer ne misura la durata reale
          const el = sec.parentElement?.classList.contains('pin-spacer') ? sec.parentElement : sec;
          const bars = document.querySelectorAll<HTMLElement>(`[data-rail-bar="${s.id}"]`);
          ScrollTrigger.create({
            trigger: el,
            start: 'top 55%',
            end: 'bottom 55%',
            onToggle: (self) => { if (self.isActive) setActive(i); },
            onUpdate: (self) => bars.forEach((b) => (b.style.transform = `scaleX(${self.progress.toFixed(3)})`)),
            onLeave: () => bars.forEach((b) => (b.style.transform = 'scaleX(1)')),
            onLeaveBack: () => bars.forEach((b) => (b.style.transform = 'scaleX(0)')),
          });
        });
      }),
      // griglia a 12 colonne che si "costruisce" entrando in ogni sezione (un task per gruppo)
      ...chunks('[data-grid]', 3).map((grp) => job(() => {
        if (reduced()) return;
        grp().forEach((g) => {
          gsap.fromTo(g.querySelectorAll('i'), { scaleY: 0 }, {
            scaleY: 1, ease: 'none', stagger: 0.04,
            scrollTrigger: { trigger: g.parentElement, start: 'top 95%', end: 'top 25%', scrub: 0.4 },
          });
        });
      })),
      job(() => {
        if (reduced()) return;
        gsap.utils.toArray<HTMLElement>('[data-draw]').forEach((el) => {
          gsap.fromTo(el, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 60%', scrub: 0.4 } });
        });
        gsap.utils.toArray<HTMLElement>('[data-inset]').forEach((el) => {
          gsap.fromTo(el, { clipPath: 'inset(14% 14% 14% 14%)' }, {
            clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
            scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 35%', scrub: 0.4 },
          });
        });
      }),
      ...chunks('[data-rise]', 4).map((grp) => job(() => {
        if (reduced()) return;
        grp().forEach((el) => {
          gsap.fromTo(el, { yPercent: 102 }, {
            yPercent: 0, ease: 'none',
            scrollTrigger: { trigger: el.parentElement, start: 'top 90%', end: 'top 55%', scrub: 0.4 },
          });
        });
      })),
    ];
    return () => { cancels.forEach((c) => c()); ctxs.forEach((c) => c.revert()); };
  }, []);

  // INGRESSO della navigazione: l'indice laterale (desktop) e la barra inferiore (mobile) si tracciano.
  // Parte con il reveal del loading; stati iniziali con GSAP solo se il movimento è consentito.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const mob = gsap.utils.toArray<HTMLElement>('.mob, .lablink');
      const rail = gsap.utils.toArray<HTMLElement>('.rail');
      const items = gsap.utils.toArray<HTMLElement>('.rail__nav li');
      const tracks = gsap.utils.toArray<HTMLElement>('.rail__track');
      const foot = gsap.utils.toArray<HTMLElement>('.rail__foot');
      gsap.set(rail, { clipPath: 'inset(0% 0% 100% 0%)' });
      gsap.set(items, { opacity: 0, x: -14 });
      gsap.set(tracks, { scaleX: 0, transformOrigin: '0% 50%' });
      gsap.set(foot, { opacity: 0, y: 14 });
      gsap.set(mob, { clipPath: 'inset(0% 100% 0% 0%)' });
      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: 'expo.out' },
        onComplete: () => { gsap.set([...rail, ...mob], { clearProps: 'clipPath' }); },
      });
      tl.to(rail, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power3.inOut' }, 0.05)
        .to(items, { opacity: 1, x: 0, duration: 0.8, stagger: 0.045 }, 0.35)
        .to(tracks, { scaleX: 1, duration: 0.9, stagger: 0.05 }, 0.5)
        .to(foot, { opacity: 1, y: 0, duration: 0.8 }, 0.95)
        .to(mob, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, stagger: 0.12, ease: 'power3.inOut' }, 0.7);
      const stop = onReveal(() => tl.play());
      return () => stop();
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('is-locked', open);
    if (open) firstLink.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    requestAnimationFrame(() => scrollToTarget(`#${id}`));
  };

  const cur = SECTIONS[active];

  return (
    <>
      <a className="skip" href="#manifesto">Salta al contenuto</a>

      <header className="rail" ref={railRef} aria-label="Indice del sito">
        <a className="rail__logo" href="#hero" onClick={go('hero')} aria-label="Caffen, torna all’inizio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/caffen-logo.png" alt="Caffen Il Don Caffè" width={103} height={75} />
        </a>
        <nav className="rail__nav" aria-label="Sezioni">
          <ol>
            {SECTIONS.map((s, i) => (
              <li key={s.id} className={i === active ? 'is-active' : undefined}>
                <a href={`#${s.id}`} onClick={go(s.id)} aria-current={i === active ? 'true' : undefined}>
                  <span className="rail__n">{s.n}</span>
                  <span className="rail__l">{s.label}</span>
                  <span className="rail__track" aria-hidden="true"><span data-rail-bar={s.id} /></span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="rail__foot">
          <a className="btn btn--solid" href={SHOP} target="_blank" rel="noopener">Shop online ↗</a>
          <a className="rail__lab" href={LAB}>← Coffee Cinematic Lab</a>
        </div>
      </header>

      <a className="lablink" href={LAB} aria-label="Torna al Coffee Cinematic Lab">← Lab</a>

      <div className="mob" ref={mobRef}>
        <button className="mob__toggle" aria-expanded={open} aria-controls="mob-index" onClick={() => setOpen((v) => !v)}>
          <span className="mob__n">{cur.n}</span>
          <span className="mob__l">{open ? 'Chiudi indice' : cur.label}</span>
          <span className="mob__track" aria-hidden="true"><span data-rail-bar={cur.id} /></span>
        </button>
        <a className="mob__shop" href={SHOP} target="_blank" rel="noopener">Shop ↗</a>
      </div>
      <div id="mob-index" className={`mobidx${open ? ' is-open' : ''}`} hidden={!open}>
        <p className="mobidx__k">Indice · Caffen — The Architecture of Aroma</p>
        <ol>
          {SECTIONS.map((s, i) => (
            <li key={s.id}>
              <a ref={i === 0 ? firstLink : undefined} href={`#${s.id}`} onClick={go(s.id)} aria-current={i === active ? 'true' : undefined}>
                <span>{s.n}</span>{s.label}
              </a>
            </li>
          ))}
        </ol>
        <div className="mobidx__foot">
          <a className="btn btn--solid" href={SHOP} target="_blank" rel="noopener">Shop online ↗</a>
          <a className="btn" href={LAB}>← Coffee Cinematic Lab</a>
        </div>
      </div>

      {children}
      <ReducedFlag />
    </>
  );
}

function ReducedFlag() {
  useEffect(() => {
    if (prefersReducedMotion()) document.documentElement.classList.add('reduced');
  }, []);
  return null;
}
