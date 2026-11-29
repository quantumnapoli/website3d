'use client';
import { useEffect, useRef, useState } from 'react';
import { scrollToTarget, initMotion, gsap, prefersReducedMotion } from '@lab/kit/motion';
import { LAB, SHOP } from '@/lib/content';

const LEFT = [
  { id: 'atelier', label: 'Atelier' },
  { id: 'lookbook', label: 'Lookbook' },
  { id: 'collezione', label: 'Collezione' },
];
const RIGHT = [
  { id: 'rituale', label: 'Rituale' },
  { id: 'acquista', label: 'Contatti' },
];
const ALL = [
  { id: 'velluto', label: 'Velluto' },
  { id: 'atelier', label: 'Atelier' },
  { id: 'lookbook', label: 'Lookbook' },
  { id: 'trilogia', label: 'Il nostro caffè' },
  { id: 'collezione', label: 'Collezione' },
  { id: 'rituale', label: 'Rituale' },
  { id: 'acquista', label: 'Contatti' },
  { id: 'sipario', label: 'Sipario' },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  const curtain = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);

  const head = useRef<HTMLElement>(null);
  // header: fondo pieno appena la pagina scorre (niente testo leggibile sotto un header trasparente)
  useEffect(() => {
    const on = () => head.current?.classList.toggle('is-scrolled', window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    initMotion();
    const el = curtain.current!;
    const reduce = prefersReducedMotion();
    const ctx = gsap.context(() => {
      tl.current = gsap
        .timeline({ paused: true })
        .set(el, { visibility: 'visible' })
        .fromTo(el, { y: 0, yPercent: -102 }, { y: 0, yPercent: 0, duration: reduce ? 0.01 : 1.1, ease: 'expo.out' })
        .fromTo('.curtain-item', { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: reduce ? 0.01 : 0.9, ease: 'expo.out', stagger: 0.05 }, reduce ? 0 : 0.25);
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const t = tl.current;
    if (!t) return;
    if (open) {
      t.timeScale(1).play();
      document.documentElement.classList.add('menu-open');
      window.__lab?.lenis?.stop();
      requestAnimationFrame(() => curtain.current?.querySelector<HTMLElement>('a,button')?.focus());
    } else {
      t.timeScale(1.6).reverse();
      document.documentElement.classList.remove('menu-open');
      window.__lab?.lenis?.start();
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && open) { setOpen(false); btn.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    scrollToTarget(`#${id}`);
  };

  return (
    <>
      <a className="skip" href="#atelier">Salta al contenuto</a>
      <header ref={head} className="nav" data-nav>
        <div className="nav-side nav-left">
          <a className="nav-lab" href={LAB} target="_blank" rel="noopener">
            <span aria-hidden="true">←</span> Coffee Lab
          </a>
          <nav aria-label="Sezioni" className="nav-links">
            {LEFT.map((l) => (
              <a key={l.id} href={`#${l.id}`} onClick={go(l.id)}>{l.label}</a>
            ))}
          </nav>
          <button ref={btn} className="nav-menu" aria-expanded={open} aria-controls="curtain" aria-label={open ? 'Chiudi il menu' : 'Apri il menu'} onClick={() => setOpen((o) => !o)}>
            <span className="nav-menu-lines" aria-hidden="true"><i /><i /></span>
            <span>{open ? 'Chiudi' : 'Menu'}</span>
          </button>
        </div>
        <a className="nav-mono" href="#velluto" onClick={go('velluto')} aria-label="Moka Extra — torna all'inizio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/logo.webp" alt="Moka Extra" width={480} height={436} />
          <svg className="nav-mono-thread" viewBox="0 0 76 76" aria-hidden="true" focusable="false">
            <path pathLength={1} d="M38 2.5 A35.5 35.5 0 1 1 38 73.5 A35.5 35.5 0 1 1 38 2.5Z" />
          </svg>
        </a>
        <div className="nav-side nav-right">
          <nav aria-label="Altre sezioni" className="nav-links">
            {RIGHT.map((l) => (
              <a key={l.id} href={`#${l.id}`} onClick={go(l.id)}>{l.label}</a>
            ))}
          </nav>
          <a className="nav-shop" href={SHOP} target="_blank" rel="noopener">
            E-shop <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>

      <div id="curtain" ref={curtain} className="curtain" role="dialog" aria-modal="true" aria-label="Menu" hidden={false} inert={!open}>
        <div className="curtain-folds" aria-hidden="true" />
        <ol className="curtain-list">
          {ALL.map((l, i) => (
            <li key={l.id} className="curtain-item">
              <a href={`#${l.id}`} onClick={go(l.id)}>
                <span className="curtain-n">{['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][i]}</span>
                <span className="curtain-l">{l.label}</span>
              </a>
            </li>
          ))}
        </ol>
        <div className="curtain-foot curtain-item">
          <a href={SHOP} target="_blank" rel="noopener" className="btn btn-gold">Prodotti sul sito ufficiale ↗</a>
          <a href={LAB} target="_blank" rel="noopener" className="curtain-lab">← Torna al Coffee Cinematic Lab</a>
        </div>
        <svg className="curtain-hem" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0 H1200 V22 C1100 58 1000 58 900 30 C800 2 700 2 600 30 C500 58 400 58 300 30 C200 2 100 2 0 30 Z" />
        </svg>
      </div>
    </>
  );
}
