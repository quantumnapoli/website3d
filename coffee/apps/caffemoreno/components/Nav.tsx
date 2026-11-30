'use client';
import { useEffect, useRef, useState } from 'react';
import { initMotion, gsap, ScrollTrigger, scrollToTarget, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
import { LAB, OFFICIAL, SHOP } from '@/lib/data';

const LINKS = [
  ['#top', 'Napoli Energy'],
  ['#napoli', 'Identità'],
  ['#storia', 'Storia'],
  ['#energia', 'Tostatura'],
  ['#processo', 'Processo'],
  ['#catalogo', 'Miscele'],
  ['#spot', 'Lo spot'],
  ['#cultura', 'Espresso'],
  ['#horeca', 'Shop & Horeca'],
] as const;

const TICK = ['Il vero espresso napoletano', 'Casoria · Napoli', 'Dagli anni ’60', 'Terza generazione', '60 nazioni', 'Linea Bar', 'Linea Casa', 'Monoporzionato', 'Vending'];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const pill = useRef<HTMLElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);

  // ticker: scorre sempre, accelera e inverte con la velocità dello scroll
  useEffect(() => {
    initMotion();
    const t = track.current!;
    const reduce = prefersReducedMotion();
    let halfW = 0;
    const ro = new ResizeObserver(() => { halfW = t.scrollWidth / 2; });
    ro.observe(t);
    let x = 0, boost = 0, dir = 1, raf = 0, visible = true;

    // ingresso: dopo il loading la pillola sale da sotto e il ticker parte a razzo, poi rallenta (solo transform/opacity)
    let offReveal = () => {};
    const introCtx = gsap.context(() => {
      const p = pill.current;
      if (!p || reduce || location.hash) return;
      const kids = [...p.children];
      gsap.set(p, { y: 130, autoAlpha: 0 });
      gsap.set(kids, { y: 26, autoAlpha: 0 });
      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: 'expo.out' },
        onComplete: () => { gsap.set([p, ...kids], { clearProps: 'all' }); },
      });
      tl.to(p, { y: 0, autoAlpha: 1, duration: 0.95 }, 0.45)
        .to(kids, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.06 }, 0.62)
        .add(() => { boost = 16; }, 0.7);
      offReveal = onReveal(() => tl.play());
    });
    let st: ScrollTrigger | null = null;
    const timer = window.setTimeout(() => { st = ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: (self) => {
        const v = self.getVelocity();
        dir = self.direction;
        boost = Math.min(Math.abs(v) / 120, 18);
        if (bar.current) bar.current.style.transform = `scaleX(${self.progress.toFixed(4)})`;
      },
    }); }, 30);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible || reduce) return;
      boost *= 0.92;
      x -= (0.45 + boost) * dir;
      const h = halfW;
      if (h > 0) { if (x <= -h) x += h; if (x > 0) x -= h; }
      t.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    };
    raf = requestAnimationFrame(loop);
    const onVis = () => { visible = !document.hidden; };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearTimeout(timer); offReveal(); introCtx.revert(); cancelAnimationFrame(raf); ro.disconnect(); st?.kill(); document.removeEventListener('visibilitychange', onVis); };
  }, []);

  // menu a tutto schermo: wipe diagonale a colore pieno
  useEffect(() => {
    const m = menu.current!;
    const ctx = gsap.context(() => {
      tl.current = gsap.timeline({ paused: true })
        .fromTo(m, { clipPath: 'polygon(0 100%, 100% 100%, 100% 100%, 0 100%)' }, { clipPath: 'polygon(0 0%, 100% -20%, 100% 100%, 0 100%)', duration: 0.55, ease: 'expo.out' })
        .from('li', { yPercent: 120, skewY: 8, opacity: 0, stagger: 0.035, duration: 0.5, ease: 'power4.out' }, 0.08);
    }, m);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const t = tl.current; const m = menu.current!;
    if (!t) return;
    if (open) {
      m.setAttribute('data-open', 'true');
      gsap.set(m, { visibility: 'visible' });
      if (prefersReducedMotion()) t.progress(1); else t.timeScale(1).play();
      setTimeout(() => m.querySelector<HTMLElement>('a, button')?.focus(), 60);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setOpen(false);
        if (e.key === 'Tab') {
          const f = [...m.querySelectorAll<HTMLElement>('a, button')];
          const first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      };
      document.addEventListener('keydown', onKey);
      window.__lab?.lenis?.stop();
      document.documentElement.style.overflow = 'hidden';
      return () => { document.removeEventListener('keydown', onKey); };
    } else {
      window.__lab?.lenis?.start();
      document.documentElement.style.overflow = '';
      if (t.progress() > 0) {
        t.timeScale(1.8).reverse().eventCallback('onReverseComplete', () => { m.setAttribute('data-open', 'false'); gsap.set(m, { visibility: 'hidden' }); });
      }
    }
  }, [open]);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setOpen(false);
    setTimeout(() => { scrollToTarget(href); btn.current?.focus({ preventScroll: true }); }, 220);
  };

  return (
    <>
      <a className="skip" href="#napoli">Salta al contenuto</a>
      {/* header = landmark «banner» per i lettori di schermo; la pillola è fixed, il layout non cambia */}
      <header>
      <nav className="pill" ref={pill} aria-label="Navigazione principale">
        <a className="pill__logo" href="#top" onClick={(e) => go(e, '#top')} aria-label="Caffè Moreno — torna all’inizio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-moreno.webp" width={640} height={236} alt="" />
        </a>
        <a className="pill__lab" href={LAB} aria-label="Torna al Coffee Cinematic Experience Lab">← Lab</a>
        <div className="pill__ticker" aria-hidden="true">
          <div className="pill__track" ref={track}>
            {[0, 1].map((k) => (
              <span key={k}>{TICK.map((w, i) => <span key={i}>{i % 3 === 0 ? <b>{w}</b> : w}</span>)}</span>
            ))}
          </div>
        </div>
        <button ref={btn} className="pill__menu" aria-expanded={open} aria-controls="menu" aria-label="Apri il menu" onClick={() => setOpen(true)}>
          <i aria-hidden="true" /><span aria-hidden="true">Menu</span>
        </button>
        <a className="pill__shop" href={SHOP} target="_blank" rel="noopener">Shop <span aria-hidden="true">↗</span></a>
        <span className="pill__progress" aria-hidden="true"><i ref={bar} /></span>
      </nav>
      </header>

      <div id="menu" className="menu" ref={menu} role="dialog" aria-modal="true" aria-label="Menu" data-open="false">
        <div className="menu__top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-moreno.webp" width={640} height={236} alt="Caffè Moreno" />
          <button className="menu__close" onClick={() => setOpen(false)} aria-label="Chiudi il menu">×</button>
        </div>
        <ol>
          {LINKS.map(([h, l], i) => (
            <li key={h}><a href={h} onClick={(e) => go(e, h)}><small>{String(i + 1).padStart(2, '0')}</small>{l}</a></li>
          ))}
        </ol>
        <div className="menu__ext">
          <a className="btn btn--ink" href={SHOP} target="_blank" rel="noopener">Shop ufficiale <span className="arrow">↗</span></a>
          <a className="btn" href={OFFICIAL} target="_blank" rel="noopener">caffemoreno.it <span className="arrow">↗</span></a>
          <a className="btn" href={LAB}>← Coffee Cinematic Lab</a>
        </div>
      </div>
    </>
  );
}
