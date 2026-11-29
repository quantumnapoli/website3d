'use client';
import { useEffect, useRef, useState } from 'react';
import { initMotion, gsap, ScrollTrigger } from '@lab/kit/motion';

const CHAPTERS: Record<string, [string, string]> = {
  velluto: ['I', 'Velluto'],
  atelier: ['II', 'Atelier'],
  lookbook: ['III', 'Lookbook'],
  trilogia: ['IV', 'Il nostro caffè'],
  collezione: ['V', 'Collezione'],
  rituale: ['VI', 'Rituale'],
  acquista: ['VII', 'Acquista'],
  sipario: ['VIII', 'Sipario'],
};

/** Drappeggio: maschera a onda morbida (clip-path a molti punti) — solo su elementi medi. */
function wave(p: number, amp = 7, phase = 0) {
  const pts: string[] = ['0% 0%', '100% 0%'];
  const N = 18;
  const base = -amp + p * (100 + amp * 2);
  for (let i = N; i >= 0; i--) {
    const x = (i / N) * 100;
    const y = base + Math.sin((i / N) * Math.PI * 2 + phase + p * 3) * amp * (1 - p * 0.6);
    pts.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  }
  return `polygon(${pts.join(',')})`;
}

export function Motion() {
  const [chap, setChap] = useState<[string, string]>(CHAPTERS.velluto);
  const ready = useRef(false);

  useEffect(() => {
    initMotion();
    const mm = gsap.matchMedia();
    const Q = { any: 'all', ok: '(prefers-reduced-motion: no-preference)', desk: '(min-width: 900px)' };
    const idle = (fn: () => void, ms: number) => ('requestIdleCallback' in window ? window.requestIdleCallback(fn, { timeout: ms }) : setTimeout(fn, ms / 3));
    let alive = true;

    // subito: il pin del rituale (i pin vanno creati dall'alto in basso, refreshPriority li ordina)
    mm.add(Q, (c) => {
      const { ok, desk } = c.conditions as { ok: boolean; desk: boolean };
      const acts = gsap.utils.toArray<HTMLElement>('.act');
      if (ok && desk && acts.length === 3) {
        const tl = gsap.timeline({ scrollTrigger: { trigger: '.rituale-stage', start: 'top top', end: '+=200%', pin: true, scrub: 1, anticipatePin: 1, refreshPriority: 2 } });
        tl.fromTo(acts[1], { y: 0, yPercent: 100 }, { y: 0, yPercent: 0, ease: 'sine.inOut' }, 0)
          .to(acts[0].querySelector('.act-inner'), { yPercent: -18, opacity: 0.25, ease: 'sine.inOut' }, 0)
          .fromTo(acts[2], { y: 0, yPercent: 100 }, { y: 0, yPercent: 0, ease: 'sine.inOut' }, 1)
          .to(acts[1].querySelector('.act-inner'), { yPercent: -18, opacity: 0.25, ease: 'sine.inOut' }, 1);
      }
    });
    ScrollTrigger.sort();
    // se il load è già avvenuto (cache), ricalcola una volta; altrimenti basta il refresh automatico di ScrollTrigger al load
    if (document.readyState === 'complete') ScrollTrigger.refresh();

    // a riposo, in piccoli blocchi: la regia sotto la piega (nessun pin)
    // rivelazioni "una tantum" con IntersectionObserver: fuori dal refresh di ScrollTrigger (meno layout forzati)
    const ios: IntersectionObserver[] = [];
    const reveal = (els: Element[], play: (el: HTMLElement) => void, margin = '0px 0px -14% 0px') => {
      const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); play(e.target as HTMLElement); } }), { rootMargin: margin });
      els.forEach((el) => io.observe(el));
      ios.push(io);
    };
    const groups: ((ok: boolean) => void)[] = [
      () => {
        const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) setChap(CHAPTERS[e.target.id]); }), { rootMargin: '-55% 0px -44% 0px' });
        Object.keys(CHAPTERS).forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
        ios.push(io);
      },
      (ok) => {
        if (!ok) return;
        const els = gsap.utils.toArray<HTMLElement>('[data-rise]');
        const kids = (el: HTMLElement) => (el.children.length && el.dataset.rise === 'kids' ? Array.from(el.children) : [el]);
        els.forEach((el) => gsap.set(kids(el), { y: 46, autoAlpha: 0 }));
        reveal(els, (el) => gsap.to(kids(el), { y: 0, autoAlpha: 1, duration: 1.8, ease: 'expo.out', stagger: 0.09 }));
      },
      (ok) => {
        if (!ok) return;
        // drappeggio a onda (elementi medi)
        const drapes = gsap.utils.toArray<HTMLElement>('[data-drape]');
        drapes.forEach((el, i) => gsap.set(el, { clipPath: wave(0, 7, i) }));
        reveal(drapes, (el) => {
          const i = drapes.indexOf(el);
          const o = { p: 0 };
          gsap.to(o, { p: 1, duration: 2.4, ease: 'sine.inOut', onUpdate: () => { el.style.clipPath = wave(o.p, 7, i); }, onComplete: () => { el.style.clipPath = 'none'; } });
        }, '0px 0px -18% 0px');
        // immagini che affondano nel tessuto
        gsap.utils.toArray<HTMLElement>('[data-sink]').forEach((el) => {
          gsap.fromTo(el, { scale: 1.2, yPercent: -6 }, { scale: 1, yPercent: 6, ease: 'none', scrollTrigger: { trigger: el.parentElement!, start: 'top bottom', end: 'bottom top', scrub: 1 } });
        });
        // trilogia: le buste emergono dal drappo
        const trio = gsap.utils.toArray<HTMLElement>('.trio-pack');
        if (trio.length) {
          gsap.timeline({ scrollTrigger: { trigger: '.trio-stage', start: 'top 85%', end: 'center 45%', scrub: 1.2 } })
            .fromTo(trio, { yPercent: 55, rotate: (i) => [-4, 0, 4][i] }, { yPercent: 0, rotate: (i) => [-3, 0, 3][i], ease: 'sine.out', stagger: 0.12 })
            .fromTo('.trio-shadow', { scaleX: 0.4, opacity: 0 }, { scaleX: 1, opacity: 1, ease: 'sine.out', stagger: 0.12 }, 0);
        }
      },
      (ok) => {
        if (!ok) return;
        // collezione: ogni busta sale dalla piega con ombra morbida
        gsap.utils.toArray<HTMLElement>('.look').forEach((look) => {
          const pack = look.querySelector('.look-pack');
          const shadow = look.querySelector('.look-shadow');
          const arch = look.querySelector('.look-arch img');
          const tl = gsap.timeline({ scrollTrigger: { trigger: look, start: 'top 90%', end: 'bottom 30%', scrub: 1.2 } });
          if (arch) tl.fromTo(arch, { yPercent: -10, scale: 1.2 }, { yPercent: 8, scale: 1.05, ease: 'none' }, 0);
          if (pack) tl.fromTo(pack, { yPercent: 22 }, { yPercent: -6, ease: 'sine.inOut' }, 0);
          if (shadow) tl.fromTo(shadow, { scaleX: 0.55, opacity: 0.2 }, { scaleX: 1.05, opacity: 0.75, ease: 'sine.inOut' }, 0);
        });
      },
    ];
    const run = (i: number) => {
      if (!alive || i >= groups.length) return;
      mm.add(Q, (c) => { groups[i]((c.conditions as { ok: boolean }).ok); });
      idle(() => run(i + 1), 400);
    };
    const start = () => idle(() => run(0), 700);
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
    ready.current = true;
    return () => { alive = false; ios.forEach((io) => io.disconnect()); mm.revert(); window.removeEventListener('load', start); };
  }, []);

  return (
    <p className="chapter" aria-hidden="true">
      <span className="chapter-n">{chap[0]}</span>
      <span className="chapter-l">{chap[1]}</span>
    </p>
  );
}
