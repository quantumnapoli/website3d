'use client';

import { useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';

export const NAV = [
  { id: 'story', label: 'Story' },
  { id: 'range', label: 'The range' },
  { id: 'process', label: 'Process' },
  { id: 'taproom', label: 'Taproom' },
];

/**
 * Porta a una sezione della pagina. Se è vicina lo scorrimento è morbido; se in mezzo c'è tutta
 * l'esperienza 3D si salta direttamente, per non farla scorrere in un secondo.
 */
export function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const far = Math.abs(el.getBoundingClientRect().top) > window.innerHeight * 2.5;
  el.scrollIntoView({ behavior: reduce || far ? 'auto' : 'smooth' });
}

export const anchor = (id: string) => (e: ReactMouseEvent<HTMLAnchorElement>) => {
  e.preventDefault();
  goTo(id);
};

// Intestazione del sito: trasparente sopra l'esperienza 3D, piena sulle sezioni che seguono.
export function SiteHeader() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const wrap = document.getElementById('core-four');
    if (!wrap) return;
    let raf = 0;
    const check = () => {
      raf = 0;
      setSolid(wrap.getBoundingClientRect().bottom <= 72);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // menu a tutto schermo (mobile): Esc lo chiude, la pagina sotto non scorre
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', key);
    return () => {
      document.documentElement.style.overflow = '';
      window.removeEventListener('keydown', key);
    };
  }, [open]);

  const pick = (id: string) => (e: ReactMouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setOpen(false);
    // prima si sblocca lo scorrimento della pagina, poi si va alla sezione
    requestAnimationFrame(() => goTo(id));
  };

  return (
    <header className="site-header" data-solid={solid} data-open={open}>
      <div className="site-header__bar">
        <a href="#top" className="site-header__brand" onClick={pick('top')} aria-label="Wild Hop, back to the top">
          WILD HOP<sup>®</sup>
        </a>
        <nav className="site-header__nav" aria-label="Main">
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} onClick={pick(n.id)}>
              {n.label}
            </a>
          ))}
        </nav>
        <a href="#taproom" className="site-header__cta" onClick={pick('taproom')}>
          Find us
        </a>
        <button
          ref={toggle}
          type="button"
          className="site-header__toggle"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>

      <div id="site-menu" className="site-menu" inert={!open}>
        <nav aria-label="Menu">
          <a href="#top" onClick={pick('top')}>
            The Core Four
          </a>
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} onClick={pick(n.id)}>
              {n.label}
            </a>
          ))}
        </nav>
        <p className="site-menu__note">Craft beer / Est. 2026</p>
      </div>
    </header>
  );
}
