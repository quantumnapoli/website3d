'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger, initMotion, scrollToTarget } from '@lab/kit/motion';
import { SCENES, SHOP, LAB } from '@/data/content';

/** Testata fissa (logo, ritorno al Lab, CTA) + striscia di pellicola con le scene (desktop) + menu "Scene" (mobile). */
export default function Reel() {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    initMotion();
    const triggers = SCENES.map((s, i) => {
      const el = document.getElementById(s.id);
      if (!el) return null;
      return ScrollTrigger.create({
        trigger: el,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (st) => st.isActive && setActive(i),
      });
    });
    return () => triggers.forEach((t) => t?.kill());
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    dialog.current?.querySelector<HTMLElement>('a,button')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
      opener.current?.focus();
    };
  }, [open]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    requestAnimationFrame(() => scrollToTarget(`#${id}`));
  };

  return (
    <>
      <a className="skip" href="#sc2">Salta la sequenza iniziale</a>
      <header className="top">
        <a className="top-lab" href={LAB} target="_blank" rel="noopener" aria-label="Torna al Coffee Cinematic Experience Lab">
          <span aria-hidden>←</span> Lab
        </a>
        <a className="top-logo" href="#sc1" onClick={go('sc1')} aria-label="Pericaff, torna all’inizio">
          <img src="/media/logo-pericaff.png" alt="Pericaff" width={44} height={44} />
        </a>
        <p className="top-now" aria-live="polite">
          <span className="top-sc">SC. {SCENES[active].n}</span> {SCENES[active].title}
        </p>
        <button ref={opener} className="scenes-btn" type="button" aria-expanded={open} aria-controls="scene-list" onClick={() => setOpen(true)}>
          <span className="scenes-dot" aria-hidden /> Scene <span className="scenes-cur">SC. {SCENES[active].n}</span>
        </button>
        <a className="cta-shop" href={SHOP} target="_blank" rel="noopener">
          Al bar <span aria-hidden>/</span> Shop
        </a>
      </header>

      <nav className="reel" aria-label="Scene del film">
        <ol>
          {SCENES.map((s, i) => (
            <li key={s.id}>
              <a href={`#${s.id}`} onClick={go(s.id)} aria-current={i === active ? 'step' : undefined}>
                <span className="reel-n">SC. {s.n}</span>
                <span className="reel-t">{s.title}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div id="scene-list" ref={dialog} className="scenes" role="dialog" aria-modal="true" aria-label="Elenco delle scene" hidden={!open}>
        <div className="scenes-head">
          <p>Pericaff · Coffee &amp; Cinema</p>
          <button type="button" className="scenes-close" onClick={() => setOpen(false)} aria-label="Chiudi l’elenco delle scene">Chiudi</button>
        </div>
        <ol>
          {SCENES.map((s, i) => (
            <li key={s.id}>
              <a href={`#${s.id}`} onClick={go(s.id)} aria-current={i === active ? 'step' : undefined}>
                <span className="scenes-n">SC. {s.n}</span> {s.title}
              </a>
            </li>
          ))}
        </ol>
        <a className="btn btn-solid scenes-shop" href={SHOP} target="_blank" rel="noopener">Al bar / Shop ufficiale</a>
      </div>
    </>
  );
}
