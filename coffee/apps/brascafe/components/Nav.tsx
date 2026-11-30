'use client';
import { useEffect, useRef, useState } from 'react';
import { initMotion, gsap, ScrollTrigger, scrollToTarget, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
import { STAGES, LAB, url } from '@/lib/content';

/** sezioni che appartengono a ogni tappa (l'ultima tappa raccoglie il capitolo commerciale) */
const GROUPS: string[][] = [['pianta'], ['ciliegia'], ['chicco'], ['tostatura'], ['tazzina'], ['brascafe', 'private-label', 'contatti']];

export default function Nav() {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const fill = useRef<HTMLDivElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    initMotion();
    let tops: number[] = [];
    let end = 1;
    const topOf = (el: HTMLElement) => {
      const box = el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
      return box.getBoundingClientRect().top + window.scrollY;
    };
    const measure = () => {
      tops = GROUPS.map((g) => {
        const el = document.getElementById(g[0]);
        return el ? topOf(el) : 0;
      });
      end = document.documentElement.scrollHeight - window.innerHeight;
    };
    let last = -1;
    const update = () => {
      const y = window.scrollY + window.innerHeight * 0.45;
      let i = 0;
      for (let k = 0; k < tops.length; k++) if (y >= tops[k]) i = k;
      const next = i < tops.length - 1 ? tops[i + 1] : end + window.innerHeight * 0.45;
      const t = Math.min(1, Math.max(0, (y - tops[i]) / Math.max(1, next - tops[i])));
      const f = Math.min(1, (i + (i < tops.length - 1 ? t : 0)) / (tops.length - 1));
      fill.current?.style.setProperty('--fill', f.toFixed(4));
      if (i !== last) { last = i; setActive(i); }
    };
    const st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update, onRefresh: () => { measure(); update(); } });
    measure();
    update();
    const rebuilt = () => { measure(); update(); };
    window.addEventListener('lab:built', rebuilt);
    return () => { st.kill(); window.removeEventListener('lab:built', rebuilt); };
  }, []);

  // ingresso della barra: il sentiero Pianta → Tazzina si disegna e le tappe sbocciano una dopo l'altra
  useEffect(() => {
    if (prefersReducedMotion() || location.hash) return;
    const ctx = gsap.context(() => {
      gsap.set('.trail-line', { '--draw': 0, autoAlpha: 0 });
      gsap.set('.trail li', { autoAlpha: 0, y: 10, scale: 0.85 });
      gsap.set('.brand, .bar-actions > *, .stage-chip', { autoAlpha: 0, y: -8 });
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } });
      tl.to('.brand', { autoAlpha: 1, y: 0, duration: 0.8, clearProps: 'transform' }, 0.5)
        .to('.trail-line', { autoAlpha: 1, duration: 0.3 }, 0.6)
        .to('.trail-line', { '--draw': 1, duration: 1.3, ease: 'power2.inOut' }, 0.6)
        .to('.trail li', { autoAlpha: 1, y: 0, scale: 1, duration: 0.7, stagger: 0.2, ease: 'back.out(1.8)', clearProps: 'transform' }, 0.7)
        .to('.stage-chip', { autoAlpha: 1, y: 0, duration: 0.8, clearProps: 'transform' }, 0.9)
        .to('.bar-actions > *', { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.12, clearProps: 'transform' }, 1.1);
      const off = onReveal(() => { tl.play(); });
      return () => off();
    }, '.topbar');
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', open);
    const lenis = window.__lab?.lenis;
    if (open) { lenis?.stop(); firstLink.current?.focus(); } else lenis?.start();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && open) { setOpen(false); menuBtn.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setOpen(false);
    requestAnimationFrame(() => scrollToTarget(`#${id}`, 0));
  };

  const cur = STAGES[active];
  return (
    <header className="topbar" data-stage={cur.id}>
      <a className="skip" href="#ciliegia">Salta l’introduzione</a>
      <a className="brand" href="#pianta" onClick={(e) => go(e, 'pianta')}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo.png" alt="BrasCafè — torna all’inizio" width={456} height={101} />
      </a>

      <nav className="trail" aria-label="Il percorso del caffè">
        <div className="trail-line" ref={fill} aria-hidden="true"><span /></div>
        <ol>
          {STAGES.map((s, i) => (
            <li key={s.id} className={i < active ? 'is-past' : i === active ? 'is-active' : ''}>
              <a href={`#${s.id}`} onClick={(e) => go(e, s.id)} aria-current={i === active ? 'step' : undefined}>
                <i aria-hidden="true" />
                <span>{s.label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="bar-actions">
        <a className="btn-shop" href={url('/catalogo/')} target="_blank" rel="noopener">Shop<span className="sr-only"> ufficiale BrasCafè (apre una nuova scheda)</span> <span aria-hidden="true">↗</span></a>
        <a className="lab-link" href={LAB} rel="noopener"><span aria-hidden="true">←</span> Lab</a>
      </div>

      <button ref={menuBtn} className="stage-chip" aria-expanded={open} aria-controls="fullmenu" onClick={() => setOpen((v) => !v)}>
        <span className="stage-ring" style={{ ['--i' as string]: active }} aria-hidden="true" />
        <span className="stage-num" aria-hidden="true">{String(active + 1).padStart(2, '0')}</span>
        <span className="stage-name">{cur.label}</span>
        <span className="sr-only">{open ? 'Chiudi il menu' : 'Apri il menu del percorso'}</span>
        <span className="burger" aria-hidden="true"><b /><b /></span>
      </button>

      <div id="fullmenu" className="fullmenu" hidden={!open}>
        <p className="fm-kicker">Il percorso · dalla pianta alla tazzina</p>
        <ol>
          {STAGES.map((s, i) => (
            <li key={s.id}>
              <a ref={i === 0 ? firstLink : undefined} href={`#${s.id}`} onClick={(e) => go(e, s.id)} className={i === active ? 'is-active' : ''}>
                <small>{String(i + 1).padStart(2, '0')}</small> {s.label}
              </a>
            </li>
          ))}
        </ol>
        <div className="fm-actions">
          <a className="btn btn-solid" href={url('/catalogo/')} target="_blank" rel="noopener">Shop ufficiale ↗</a>
          <a className="btn btn-line" href={url('/contatti/')} target="_blank" rel="noopener">Contatti ↗</a>
          <a className="fm-lab" href={LAB} rel="noopener">← Torna al Coffee Cinematic Lab</a>
        </div>
      </div>
    </header>
  );
}
