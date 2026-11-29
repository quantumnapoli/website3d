'use client';
import { useEffect, useRef, useState } from 'react';
import { gsap, initMotion, prefersReducedMotion, scrollToTarget } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
import { CONTACT, LAB, OFFICIAL } from '@/content/data';

const CHAPTERS = [
  { id: 'brace', n: '01', t: 'La scintilla' },
  { id: 'legna', n: '02', t: 'La legna' },
  { id: 'casa', n: '03', t: 'Tre generazioni' },
  { id: 'tostatura', n: '04', t: 'Dal verde al bruno' },
  { id: 'miscele', n: '05', t: 'Miscele e formati' },
  { id: 'contatti', n: '06', t: 'Per il tuo locale' },
  { id: 'finale', n: '07', t: 'Nato dal fuoco' },
];

export function Flame({ lit = false }: { lit?: boolean }) {
  return (
    <svg viewBox="0 0 24 32" width="18" height="24" aria-hidden="true" className={`flame ${lit ? 'is-lit' : ''}`}>
      <path d="M12 1.5c1.2 4.6 6.8 8.4 6.8 15.6A6.8 6.8 0 0 1 12 24a6.8 6.8 0 0 1-6.8-6.9c0-3.4 1.7-5.6 3.3-7.6.3 2 1.3 3.3 2.6 3.9C10.4 9.6 10.6 5.3 12 1.5Z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path className="flame__core" d="M12 14.5c.9 2 3 3.2 3 5.4a3 3 0 0 1-6 0c0-1.7 1.2-2.6 1.9-3.6.2.9.6 1.4 1.1 1.6-.2-1.3-.2-2.3 0-3.4Z" fill="currentColor" />
      <path d="M7 28.5h10M9 31h6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity=".6" />
    </svg>
  );
}

export default function Nav() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const [solid, setSolid] = useState(false);
  const [away, setAway] = useState(false);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    initMotion();
    const on = () => setSolid(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    // la CTA fissa si ritira dove i contatti sono già in scena
    const seen = new Set<Element>();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      setAway(seen.size > 0);
    }, { rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('#contatti .contact, .finale__cta, .concept-note, .miscele__cta').forEach((n) => io.observe(n));
    return () => { window.removeEventListener('scroll', on); io.disconnect(); };
  }, []);


  // INGRESSO — la nav scende dal buio e, per ultima, la fiamma del menu si accende: da brace spenta a bianco-oro,
  // con un alone che nasce e si spegne. Solo opacity/transform/colore dell'icona.
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const el = header.current!;
    let off = () => {};
    const ctx = gsap.context(() => {
      gsap.set('.nav__mark, .nav__lab, .nav__official', { opacity: 0, y: -14 });
      gsap.set('.nav__fire', { opacity: 0, scale: 0.5 });
      gsap.set('.nav__halo', { opacity: 0, scale: 0.3 });
      gsap.set('.nav__fire .flame', { color: '#5a4636' });
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
      tl.to('.nav__mark, .nav__lab, .nav__official', { opacity: 1, y: 0, duration: 1, stagger: 0.1 }, 0.5)
        .to('.nav__fire', { opacity: 1, scale: 1, duration: 0.9, ease: 'back.out(1.8)' }, 0.95)
        .to('.nav__fire .flame', { color: '#ffcf8f', duration: 0.5, ease: 'power2.in' }, 1.0)
        .to('.nav__fire .flame', { color: '#f2b66b', duration: 0.9, ease: 'power2.out', clearProps: 'color' }, 1.5)
        .to('.nav__halo', { opacity: 1, scale: 1, duration: 0.5, ease: 'power2.out' }, 1.0)
        .to('.nav__halo', { opacity: 0, scale: 1.5, duration: 1.1, ease: 'power2.out' }, 1.5);
      off = onReveal(() => tl.play());
    }, el);
    return () => { off(); ctx.revert(); };
  }, []);

  useEffect(() => {
    const el = menu.current!;
    const lenis = window.__lab?.lenis;
    if (open) {
      el.hidden = false;
      lenis?.stop();
      document.documentElement.classList.add('menu-open');
      const r = btn.current!.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (prefersReducedMotion()) gsap.set(el, { clipPath: 'none', opacity: 1 });
      else {
        gsap.fromTo(el, { clipPath: `circle(0px at ${x}px ${y}px)`, opacity: 1 }, { clipPath: `circle(150vmax at ${x}px ${y}px)`, duration: 1.1, ease: 'power3.inOut' });
        gsap.fromTo(el.querySelectorAll('.menu__item'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.06, delay: 0.35, ease: 'power3.out' });
      }
      (el.querySelector('a') as HTMLElement | null)?.focus();
      const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
      window.addEventListener('keydown', esc);
      return () => window.removeEventListener('keydown', esc);
    } else {
      lenis?.start();
      document.documentElement.classList.remove('menu-open');
      if (!el.hidden) {
        if (prefersReducedMotion()) el.hidden = true;
        else gsap.to(el, { opacity: 0, duration: 0.45, ease: 'power2.out', onComplete: () => { el.hidden = true; } });
      }
    }
  }, [open]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    setTimeout(() => scrollToTarget(`#${id}`), 60);
    btn.current?.focus();
  };

  return (
    <>
      <header ref={header} className={`nav ${solid ? 'is-scrolled' : ''}`}>
        <a href="#brace" className="nav__mark" onClick={go('brace')}>
          <span className="nav__word">Italmoka</span>
          <span className="nav__sub">Napoli · tostato a legna</span>
        </a>
        <div className="nav__right">
          <a className="nav__lab" href={LAB}>
            <span aria-hidden="true">←</span> Lab
          </a>
          <a className="nav__official" href={OFFICIAL} target="_blank" rel="noopener">
            italmoka.com <span aria-hidden="true">↗</span>
          </a>
          <button ref={btn} className="nav__fire" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Chiudi il menu' : 'Apri il menu'} onClick={() => setOpen((o) => !o)}>
            <span className="nav__halo" aria-hidden="true" />
            <Flame lit={open} />
          </button>
        </div>
      </header>

      <div id="menu" ref={menu} className="menu" hidden role="dialog" aria-modal="true" aria-label="Menu dei capitoli">
        <nav className="menu__inner" aria-label="Capitoli">
          <ol className="menu__list">
            {CHAPTERS.map((c) => (
              <li key={c.id} className="menu__item">
                <a href={`#${c.id}`} onClick={go(c.id)}>
                  <span className="menu__n">{c.n}</span>
                  <span className="menu__t">{c.t}</span>
                </a>
              </li>
            ))}
          </ol>
          <div className="menu__side menu__item">
            <p className="label">Torrefazione</p>
            <p>
              {CONTACT.address}
              <br />
              {CONTACT.city}
            </p>
            <p>
              <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
              <br />
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            </p>
            <p>
              <a href={OFFICIAL} target="_blank" rel="noopener">
                Sito ufficiale italmoka.com ↗
              </a>
            </p>
            <p>
              <a href={LAB}>← Coffee Cinematic Lab</a>
            </p>
          </div>
        </nav>
        <button className="menu__close" onClick={() => setOpen(false)} aria-label="Chiudi il menu">
          Chiudi
        </button>
      </div>

      <a className={`cta-dock ${away ? 'is-away' : ''}`} href="#contatti" aria-hidden={away || undefined} tabIndex={away ? -1 : undefined} onClick={go('contatti')}>
        <span className="cta-dock__dot" aria-hidden="true" />
        Contatta la torrefazione
      </a>
    </>
  );
}
