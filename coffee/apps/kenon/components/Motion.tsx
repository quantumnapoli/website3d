'use client';
import { useEffect } from 'react';
import { initMotion, gsap, ScrollTrigger } from '@lab/kit/motion';

/** Regia scroll di tutte le sezioni dopo l'hero (l'hero ha il suo trigger in Hero.tsx). */
export default function Motion() {
  useEffect(() => {
    initMotion();
    const mm = gsap.matchMedia();
    // la regia delle sezioni sotto la piega parte quando il thread è libero (dopo idratazione e pin dell'hero)
    const w = window as Window & typeof globalThis;
    const hasIdle = typeof w.requestIdleCallback === 'function';
    const idle = (cb: () => void): number => (hasIdle ? w.requestIdleCallback(cb, { timeout: 1500 }) : w.setTimeout(cb, 250));
    const cancelIdle = (id: number) => (hasIdle ? w.cancelIdleCallback(id) : w.clearTimeout(id));
    const idleId = idle(() => {

    mm.add(
      { desktop: '(min-width: 861px)', mobile: '(max-width: 860px)', reduce: '(prefers-reduced-motion: reduce)' },
      (ctx: gsap.Context & { conditions?: Record<string, boolean> }) => {
        const { reduce, mobile } = ctx.conditions as { reduce: boolean; mobile: boolean; desktop: boolean };

        // ——— numeri che contano (valore finale già nel markup) — IntersectionObserver, non ScrollTrigger
        const countIO = new IntersectionObserver((entries) => {
          entries.forEach((en) => {
            if (!en.isIntersecting) return;
            countIO.unobserve(en.target);
            const el = en.target as HTMLElement;
            const end = Number(el.dataset.count), suf = el.dataset.suffix || '', dot = !!el.dataset.dot;
            const o = { v: 0 };
            const fmt = (v: number) => (dot ? Math.round(v).toLocaleString('it-IT') : String(Math.round(v))) + suf;
            gsap.fromTo(o, { v: 0 }, { v: end, duration: 1.8, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v); } });
          });
        }, { rootMargin: '0px 0px -15% 0px' });
        if (!reduce) gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => countIO.observe(el));

        // ——— reveal editoriali: classi CSS + IntersectionObserver (meno trigger = refresh più leggeri)
        const rvIO = new IntersectionObserver((entries) => {
          entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); rvIO.unobserve(en.target); } });
        }, { rootMargin: '0px 0px -12% 0px' });
        if (!reduce) {
          document.querySelectorAll<HTMLElement>('.orig__text > *, .gens li, .coll__head, .coll__cta, .routes li, .part__card, .fin__inner > *').forEach((el, i, all) => {
            el.classList.add('rv');
            const sib = Array.from(el.parentElement?.children ?? []).indexOf(el);
            el.style.setProperty('--d', `${Math.min(sib, 6) * 0.08}s`);
            rvIO.observe(el);
            void all;
          });
        }
        ctx.add(() => () => { countIO.disconnect(); rvIO.disconnect(); });

        if (reduce) {
          gsap.set('.panel .sep', { opacity: 0 });
          gsap.set('.fam__photo .sep', { opacity: 0 });
          document.fonts.ready.then(() => requestAnimationFrame(() => ScrollTrigger.refresh()));
          return;
        }

        const steps: (() => void)[] = [];
        steps.push(() => {
          // ——— I · ORIGINI: anno gigante in parallasse + foto che si "sviluppa" a tendina verticale
          gsap.fromTo('.orig__year', { yPercent: -10 }, { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '#origini', start: 'top bottom', end: 'bottom top', scrub: true } });
          gsap.fromTo('.orig__photo', { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.orig__frame', start: 'top 85%', end: 'top 30%', scrub: 0.4 } });
          gsap.fromTo('.orig__photo img', { scale: 1.25, filter: 'brightness(1.5) contrast(.6)' }, { scale: 1, filter: 'brightness(1) contrast(1)', ease: 'none', scrollTrigger: { trigger: '.orig__frame', start: 'top 85%', end: 'top 20%', scrub: 0.4 } });
          gsap.fromTo('.orig__frame', { rotate: 3, y: 60 }, { rotate: -1.2, y: 0, ease: 'none', scrollTrigger: { trigger: '.orig__frame', start: 'top bottom', end: 'center center', scrub: true } });
          });
        steps.push(() => {
          // ——— II · CRONOLOGIA: orizzontale pinnata, viraggio seppia → colore
          const track = document.querySelector<HTMLElement>('.chron__track');
          const chron = document.querySelector<HTMLElement>('#cronologia');
          if (track && chron) {
            const panels = gsap.utils.toArray<HTMLElement>('.panel');
            const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: chron, start: 'top top', end: () => '+=' + dist() * (mobile ? 1.1 : 1), pin: true, scrub: 0.5, invalidateOnRefresh: true, anticipatePin: 1, refreshPriority: 2,
              },
            });
            // lo sviluppo segue la posizione reale della traccia (dopo lo scrub), non lo scroll grezzo
            const develop = () => {
              const p = tl.progress();
              chron.classList.toggle('is-night', p > 0.55);
              const cx = window.innerWidth / 2;
              panels.forEach((pn) => {
                const sep = pn.querySelector<HTMLElement>('.sep');
                if (!sep) return;
                const r = pn.getBoundingClientRect();
                const off = r.left + r.width / 2 - cx; // superato il centro la stampa resta sviluppata
                const d = off <= 0 ? 0 : Math.min(1, off / (window.innerWidth * 0.6));
                sep.style.opacity = String(1 - (1 - d) * Number(pn.dataset.color || 1));
              });
            };
            tl.eventCallback('onUpdate', develop);
            tl.to(track, { x: () => -dist(), ease: 'none' }, 0)
              .to('.chron__night', { opacity: 1, ease: 'power1.in' }, 0)
              .to('.chron__rail-fill', { scaleX: 1, ease: 'none' }, 0);
          }
        });
        steps.push(() => {
          // ——— III · FAMIGLIA: la foto passa da seppia a colore con una tendina verticale (pagina che si gira)
          gsap.fromTo('.fam__photo .sep', { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(100% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.fam__photo', start: 'top 60%', end: 'bottom 55%', scrub: 0.4 } });
          gsap.fromTo('.fam__edge', { y: 0, opacity: 1 }, { y: () => document.querySelector<HTMLElement>('.fam__photo')?.offsetHeight ?? 0, opacity: 1, ease: 'none', invalidateOnRefresh: true, scrollTrigger: { trigger: '.fam__photo', start: 'top 60%', end: 'bottom 55%', scrub: 0.4, onLeave: () => gsap.to('.fam__edge', { opacity: 0 }), onEnterBack: () => gsap.set('.fam__edge', { opacity: 1 }) } });
          gsap.fromTo('.fam__photo img:first-child', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.fam__photo', start: 'top bottom', end: 'bottom top', scrub: true } });
          });
        steps.push(() => {
          // ——— IV · METODO: la lancetta del quadrante punta al tempo (1–4) in lettura
          const hand = document.querySelector<SVGGElement>('.meth__hand');
          const qs = gsap.utils.toArray<SVGTextElement>('.meth__clock .q');
          const steps4 = gsap.utils.toArray<HTMLElement>('.step');
          const stepIO = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
              if (!en.isIntersecting) return;
              const i = steps4.indexOf(en.target as HTMLElement);
              if (hand) gsap.to(hand, { rotation: i * 90, svgOrigin: '160 160', duration: 1.1, ease: 'elastic.out(1,0.75)' });
              qs.forEach((q, k) => q.classList.toggle('on', k === i));
            });
          }, { rootMargin: '-40% 0px -59% 0px' });
          steps4.forEach((s) => {
            stepIO.observe(s);
            const img = s.querySelector('.step__img');
            if (img) {
              img.classList.add('wipe');
              rvIO.observe(img);
            }
          });
          return () => stepIO.disconnect();
        });
        steps.push(() => {
          // ——— V · PRESENTE: la lancetta spazza il quadrante (maschera a settore) e porta i packshot ufficiali
          const now = document.querySelector<HTMLElement>('.pres__now');
          const phand = document.querySelector<HTMLElement>('.pres__hand');
          const sector = (deg: number) => {
            // poligono a settore circolare dal centro (50% 50%) partendo da ore 12, in senso orario
            if (deg >= 359.9) return 'none';
            const pts = ['50% 50%', '50% -20%'];
            for (let a = 0; a <= deg; a += 15) {
              const r = (a * Math.PI) / 180;
              pts.push(`${50 + Math.sin(r) * 75}% ${50 - Math.cos(r) * 75}%`);
            }
            const r = (deg * Math.PI) / 180;
            pts.push(`${50 + Math.sin(r) * 75}% ${50 - Math.cos(r) * 75}%`);
            return `polygon(${pts.join(',')})`;
          };
          if (now && phand) {
            const state = { a: 0 };
            const tl = gsap.timeline({
              scrollTrigger: { trigger: '#presente', start: 'top top', end: () => '+=' + window.innerHeight * (mobile ? 1.6 : 2.2), pin: true, scrub: 0.5, anticipatePin: 1, refreshPriority: 1 },
            });
            tl.to(state, {
              a: 360, ease: 'none', duration: 1,
              onUpdate: () => { now.style.clipPath = sector(state.a); phand.style.transform = `rotate(${state.a}deg)`; },
            }, 0)
              .fromTo('.pres__past img', { scale: 1 }, { scale: 1.12, ease: 'none', duration: 1 }, 0)
              .fromTo('.pres__now .items img', { y: 60, opacity: 0.2 }, { y: 0, opacity: 1, stagger: 0.08, ease: 'power2.out', duration: 0.5 }, 0.35)
              .to('.pres__names li', { opacity: 1, stagger: 0.1, duration: 0.2 }, 0.75)
              .to(phand, { opacity: 0, duration: 0.1 }, 1);
          }
        });

        // Tutte le sezioni nello stesso task: ScrollTrigger accoda un solo refresh per i pin creati dopo il load.
        steps.forEach((f) => ctx.add(f));
        if (document.fonts.status !== 'loaded') document.fonts.ready.then(() => requestAnimationFrame(() => ScrollTrigger.refresh()));
      },
    );

    // Un solo ricalcolo, dopo il montaggio di hero/dial e dei font (i pin hanno refreshPriority).
    // Niente refresh automatico al "load": immagini con width/height (CLS 0) e il load arriva tardi per via
    // dei fotogrammi della sequenza, dove un refresh di 3 pin costerebbe un long task inutile.
    ScrollTrigger.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,resize' });
    });
    return () => { cancelIdle(idleId); mm.revert(); };
  }, []);
  return null;
}
