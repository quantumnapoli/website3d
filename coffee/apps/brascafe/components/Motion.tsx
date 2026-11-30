'use client';
// Coreografie GSAP delle sezioni statiche: i contenuti sono Server Component (niente idratazione),
// qui restano solo gli effetti, agganciati alla sezione tramite id.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { initMotion, gsap } from '@lab/kit/motion';
import { whenEngaged } from '@/lib/engage';

const fmt = (v: number, target: number) =>
  target % 1 ? v.toFixed(1).replace('.', ',') : Math.round(v).toLocaleString('it-IT');

function useSection(id: string) {
  const root = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => { root.current = document.getElementById(id); }, [id]);
  return root;
}

export function DualMotion() {
  const root = useSection('ciliegia');

  // titolo del capitolo: rivelazione leggera creata subito (pochi nodi, un solo trigger)
  useEffect(() => {
    initMotion();
    const ctx = gsap.context(() => {
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.dual-head > :not(h2)', { autoAlpha: 0, y: 34, stagger: 0.08, duration: 1, ease: 'power2.out', scrollTrigger: { trigger: '.dual-head', start: 'top 85%' } });
        gsap.from('.dual-head h2', { yPercent: 18, duration: 1.2, ease: 'power2.out', scrollTrigger: { trigger: '.dual-head', start: 'top 85%' } });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => whenEngaged(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 900px)' }, (ctx) => {
      const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
      if (!motion) return;
      // il sentiero centrale cresce come uno stelo
      if (wide) {
        gsap.fromTo(q('.spine-path'), { strokeDashoffset: 1 }, {
          strokeDashoffset: 0, ease: 'none',
          scrollTrigger: { trigger: q('.rows')[0], start: 'top 65%', end: 'bottom 70%', scrub: 0.6 },
        });
      }
      q<HTMLElement>('.row').forEach((row) => {
        const gen = row.querySelector('.fig-nature');
        const doc = row.querySelector('.fig-doc');
        const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 88%', end: 'top 30%', scrub: 0.8 }, defaults: { ease: 'sine.out' } });
        tl.fromTo(gen, { clipPath: 'ellipse(9% 7% at 50% 62%)' }, { clipPath: 'ellipse(78% 74% at 50% 50%)', duration: 1 }, 0)
          .fromTo(gen!.querySelector('img'), { scale: 1.35, yPercent: 6 }, { scale: 1, yPercent: 0, duration: 1 }, 0)
          .fromTo(doc, { clipPath: 'inset(46% 40% 46% 40% round 999px)' }, { clipPath: 'inset(0% 0% 0% 0% round 18px)', duration: 1 }, wide ? 0.25 : 0.1)
          .fromTo(doc!.querySelector('img'), { scale: 1.25 }, { scale: 1, duration: 1 }, wide ? 0.25 : 0.1)
          .fromTo(row.querySelector('.node'), { scale: 0, rotate: -40 }, { scale: 1, rotate: 0, duration: 0.4, ease: 'back.out(2)' }, 0.2)
          .fromTo(row.querySelectorAll('.copy > *'), { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.4 }, 0.15);
      });
    });
    return () => mm.revert();
  }), []);

  return null;
}

export function OriginsMotion() {
  const root = useSection('chicco');

  useEffect(() => {
    initMotion();
    const ctx = gsap.context(() => {
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.origins-intro > :not(h2)', { autoAlpha: 0, y: 40, stagger: 0.1, duration: 1.1, ease: 'power2.out', scrollTrigger: { trigger: '.origins-intro', start: 'top 85%' } });
        gsap.from('.origins-intro h2', { yPercent: 18, duration: 1.2, ease: 'power2.out', scrollTrigger: { trigger: '.origins-intro', start: 'top 85%' } });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => whenEngaged(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // contatore "oltre 30"
      const num = q<HTMLElement>('.count')[0];
      const o = { v: 0 };
      gsap.to(o, {
        v: 30, ease: 'power2.out', duration: 1.6,
        scrollTrigger: { trigger: num, start: 'top 80%', once: true },
        onUpdate: () => { num.textContent = String(Math.round(o.v)); },
      });
      // semi delle origini: crescono lungo una curva
      gsap.fromTo(q('.origin'), { autoAlpha: 0, y: 50, scale: 0.86, rotate: -4 }, {
        autoAlpha: 1, y: 0, scale: 1, rotate: 0, ease: 'power2.out', stagger: 0.12, duration: 1,
        scrollTrigger: { trigger: q('.origin-field')[0], start: 'top 75%' },
      });
      // la foto d'archivio respira
      gsap.fromTo(q('.story-photo img'), { yPercent: -8, scale: 1.12 }, {
        yPercent: 8, scale: 1.02, ease: 'none',
        scrollTrigger: { trigger: q('.story-photo')[0], start: 'top bottom', end: 'bottom top', scrub: true },
      });
      gsap.fromTo(q('.story-photo'), { clipPath: 'ellipse(30% 26% at 50% 50%)' }, {
        clipPath: 'ellipse(80% 80% at 50% 50%)', ease: 'sine.inOut',
        scrollTrigger: { trigger: q('.story-photo')[0], start: 'top 90%', end: 'center 55%', scrub: 0.8 },
      });
      // lo stelo della cronologia
      gsap.fromTo(q('.stem i'), { scaleY: 0 }, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: q('.timeline')[0], start: 'top 70%', end: 'bottom 60%', scrub: 0.6 },
      });
      q<HTMLElement>('.tl-item').forEach((it) => {
        gsap.fromTo(it, { autoAlpha: 0, x: 30 }, { autoAlpha: 1, x: 0, duration: 0.9, ease: 'power2.out', scrollTrigger: { trigger: it, start: 'top 82%' } });
      });
      gsap.fromTo(q('.quote .q-line'), { autoAlpha: 0, yPercent: 60 }, {
        autoAlpha: 1, yPercent: 0, stagger: 0.12, duration: 1.1, ease: 'power2.out',
        scrollTrigger: { trigger: q('.quote')[0], start: 'top 80%' },
      });
    });
    return () => mm.revert();
  }), []);

  return null;
}

export function FactoryMotion() {
  const root = useSection('tostatura');

  useEffect(() => whenEngaged(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', small: '(max-width: 767px)' }, (ctx) => {
      const { motion, small } = ctx.conditions as { motion: boolean; small: boolean };
      if (!motion) return;
      // PASSAGGIO NATURA → STABILIMENTO: la foglia si chiude in una fessura di luce, si apre l'acciaio
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: q('.shift')[0], start: 'top top', end: small ? '+=170%' : '+=230%', pin: true, scrub: 0.5 },
      });
      tl.to(q('.shift-nature'), { clipPath: 'inset(49.6% 0% 49.6% 0%)', duration: 0.42, ease: 'power2.inOut' }, 0.08)
        .to(q('.shift-nature img'), { scale: 1.18, duration: 0.5 }, 0)
        .to(q('.shift-copy-a'), { autoAlpha: 0, y: -40, duration: 0.15 }, 0.12)
        .fromTo(q('.seam'), { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.16, ease: 'power2.out' }, 0.34)
        .to(q('.seam'), { opacity: 0, scaleY: 0.2, duration: 0.12 }, 0.6)
        .fromTo(q('.shift-steel'), { clipPath: 'inset(49.6% 0% 49.6% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.34, ease: 'steps(12)' }, 0.5)
        .fromTo(q('.shift-steel img'), { scale: 1.25, filter: 'grayscale(1) contrast(1.15) brightness(0.8)' }, { scale: 1, filter: 'grayscale(0.35) contrast(1.05) brightness(0.9)', duration: 0.5 }, 0.5)
        .fromTo(q('.shift-copy-b'), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.14, ease: 'power2.out' }, 0.76)
        .fromTo(q('.scanline'), { yPercent: -100 }, { yPercent: 900, duration: 0.3 }, 0.55)
        .set({}, {}, 1);
      // da qui in poi il movimento diventa meccanico: contatori lineari, wipe a scatti
      q<HTMLElement>('.num-v').forEach((n) => {
        const target = Number(n.dataset.v);
        const o = { v: 0 };
        gsap.to(o, {
          v: target, duration: 1.4, ease: 'steps(28)',
          scrollTrigger: { trigger: n, start: 'top 85%', once: true },
          onUpdate: () => { n.textContent = fmt(o.v, target); },
          onComplete: () => { n.textContent = fmt(target, target); },
        });
      });
      gsap.fromTo(q('.num'), { '--rule': 0 }, { '--rule': 1, duration: 0.9, ease: 'none', stagger: 0.12, scrollTrigger: { trigger: q('.numbers')[0], start: 'top 80%' } });
      q<HTMLElement>('.phase').forEach((p, i) => {
        gsap.fromTo(p.querySelector('.phase-img'), { clipPath: 'inset(0% 100% 0% 0%)' }, {
          clipPath: 'inset(0% 0% 0% 0%)', ease: 'steps(10)', duration: 0.8, delay: small ? 0 : i * 0.08,
          scrollTrigger: { trigger: p, start: 'top 85%' },
        });
      });
    });
    return () => mm.revert();
  }), []);

  return null;
}

export function BizMotion() {
  const root = useSection('brascafe');
  useEffect(() => whenEngaged(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(q('.biz-photo'), { clipPath: 'inset(30% 22% 30% 22% round 50% 50% 50% 50%)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 46% 46% 24px 24px)', ease: 'sine.inOut',
        scrollTrigger: { trigger: q('.biz-photo')[0], start: 'top 90%', end: 'top 25%', scrub: 0.8 },
      });
      gsap.fromTo(q('.biz-photo img'), { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: q('.biz-photo')[0], start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo(q('.steps-stem i'), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: q('.steps')[0], start: 'top 80%', end: 'bottom 60%', scrub: 0.6 } });
      gsap.fromTo(q('.step'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.12, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: q('.steps')[0], start: 'top 80%' } });
      gsap.fromTo(q('.offer li'), { autoAlpha: 0, x: -20 }, { autoAlpha: 1, x: 0, stagger: 0.08, duration: 0.7, ease: 'power2.out', scrollTrigger: { trigger: q('.offer')[0], start: 'top 82%' } });
    });
    return () => mm.revert();
  }), []);

  return null;
}

export function PlMotion() {
  const root = useSection('private-label');
  useEffect(() => whenEngaged(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(q('.pl-photo'), { clipPath: 'ellipse(20% 30% at 70% 50%)' }, {
        clipPath: 'ellipse(95% 95% at 50% 50%)', ease: 'sine.inOut',
        scrollTrigger: { trigger: el, start: 'top 75%', end: 'top 10%', scrub: 0.8 },
      });
      gsap.fromTo(q('.fmt'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.1, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: q('.formats')[0], start: 'top 85%' } });
      gsap.fromTo(q('.fmt path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: 0.1, duration: 1.4, ease: 'sine.inOut', scrollTrigger: { trigger: q('.formats')[0], start: 'top 85%' } });
    });
    return () => mm.revert();
  }), []);

  return null;
}
