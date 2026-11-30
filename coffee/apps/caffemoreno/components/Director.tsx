'use client';
import { useEffect } from 'react';
import { initMotion, gsap, ScrollTrigger, prefersReducedMotion } from '@lab/kit/motion';
import { SplitText } from 'gsap/SplitText';

/**
 * Regia delle sezioni (montato per ultimo): velocità → deformazione tipografica, parole a raffica,
 * blocchi che si urtano, wipe diagonale con esplosione delle lettere, contatori, parallax.
 */
export default function Director() {
  useEffect(() => {
    initMotion();
    gsap.registerPlugin(SplitText);
    const reduce = prefersReducedMotion();
    const clampV = gsap.utils.clamp(-1, 1);

    const ctx = gsap.context(() => {});
    let ticker: (() => void) | null = null;
    const observers: ResizeObserver[] = [];
    let cancelled = false;
    // la regia è montata a blocchi, cedendo il thread tra un blocco e l'altro (TBT basso su mobile)
    const steps: (() => void)[] = [
      () => {
      // ---------- contatori (anche in reduced-motion mostrano il valore finale) ----------
      gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => {
        const end = parseFloat(el.dataset.count!);
        const fmt = (n: number) => Math.round(n).toLocaleString('it-IT') + (el.dataset.suffix ?? '');
        if (reduce) { el.textContent = fmt(end); return; }
        const o = { n: 0 };
        el.textContent = fmt(0);
        gsap.to(o, { n: end, duration: 1.6, ease: 'expo.out', onUpdate: () => { el.textContent = fmt(o.n); }, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      });
      },
    ];
    const later = (fn: () => void) => { steps.push(fn); };
    if (!reduce) steps.push(
      () => {
      // ---------- velocità dello scroll → skew/scale della tipografia display ----------
      const velo = { v: 0 };
      const veloTo = gsap.quickTo(velo, 'v', { duration: 0.45, ease: 'power3.out' });
      const skewEls = gsap.utils.toArray<HTMLElement>('[data-velo]').map((el) => gsap.quickSetter(el, 'skewY', 'deg'));
      const marquees = gsap.utils.toArray<HTMLElement>('[data-marquee]').map((m) => ({
        track: m.querySelector<HTMLElement>('.marquee__track')!,
        skew: m.querySelector<HTMLElement>('.marquee__skew')!,
        dir: m.dataset.marquee === 'r' ? 1 : -1,
        x: 0,
        w: 0,
        on: false,
      }));
      const ro = new ResizeObserver(() => marquees.forEach((m) => { m.w = m.track.scrollWidth / 2; }));
      marquees.forEach((m) => ro.observe(m.track));
      marquees.forEach((m) => ScrollTrigger.create({ trigger: m.track.parentElement, start: 'top bottom', end: 'bottom top', onToggle: (s) => { m.on = s.isActive; } }));
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => veloTo(clampV(s.getVelocity() / 2600)) });
      let scrollDir = 1;
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { scrollDir = s.direction; } });
      let lastV = 1;
      const tick = () => {
        const v = Math.abs(velo.v) < 0.002 ? 0 : velo.v;
        if (v !== lastV) { skewEls.forEach((set) => set(v * -9)); }
        const changed = v !== lastV;
        lastV = v;
        marquees.forEach((m) => {
          if (!m.on) return;
          const half = m.w;
          if (!half) return;
          m.x += (0.6 + Math.abs(v) * 22) * m.dir * scrollDir;
          if (m.x <= -half) m.x += half;
          if (m.x > 0) m.x -= half;
          m.track.style.transform = `translate3d(${m.x.toFixed(1)}px,0,0)`;
          if (changed) m.skew.style.transform = `skewX(${(v * -18).toFixed(2)}deg) scaleY(${(1 + Math.abs(v) * 0.35).toFixed(3)})`;
        });
      };
      gsap.ticker.add(tick);
      ticker = tick;
      observers.push(ro);
      },
      () => {
      // ---------- parole che entrano a raffica ----------
      gsap.utils.toArray<HTMLElement>('[data-burst]').forEach((el) => later(() => {
        const sp = SplitText.create(el, { type: 'words', mask: 'words' });
        gsap.from(sp.words, {
          yPercent: 115, rotate: 5, skewY: 10, duration: 0.85, ease: 'expo.out', stagger: 0.055,
          scrollTrigger: { trigger: el, start: 'top 86%', toggleActions: 'play none none reverse' },
        });
      }));
      gsap.utils.toArray<HTMLElement>('[data-rise]').forEach((el) => {
        gsap.from(el, { y: 50, autoAlpha: 0, duration: 0.9, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none reverse' } });
      });
      },
      () => {
      // ---------- parallax delle immagini dentro i tagli diagonali ----------
      gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
        gsap.fromTo(el, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
      });

      // ---------- NAPOLI: lo split diagonale si apre ----------
      gsap.from('.napoli__img', {
        clipPath: 'polygon(0 0, 0 0, 0 100%, 0 100%)', duration: 1.2, ease: 'expo.inOut',
        scrollTrigger: { trigger: '.napoli', start: 'top 70%', toggleActions: 'play none none reverse' },
      });
      gsap.from('.stat', { yPercent: 60, autoAlpha: 0, stagger: 0.07, duration: 0.8, ease: 'power4.out', scrollTrigger: { trigger: '.stats', start: 'top 85%' } });
      gsap.from('.pillar', { x: -80, autoAlpha: 0, stagger: 0.09, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: '.pillars', start: 'top 80%' } });
      },
      () => {
      // ---------- STORIA: anno fermo a sinistra che scorre con la tappa attiva ----------
      const tlEl = document.querySelector<HTMLElement>('.tl');
      if (tlEl) {
        tlEl.dataset.js = '';
        const items = gsap.utils.toArray<HTMLElement>('.tl__item');
        const years = gsap.utils.toArray<HTMLElement>('.tl__year');
        const count = tlEl.querySelector<HTMLElement>('.tl__count b');
        gsap.set(years, { visibility: 'visible', yPercent: (i: number) => (i === 0 ? 0 : 140) });
        let cur = 0;
        const show = (n: number) => {
          if (n === cur) return;
          const down = n > cur;
          gsap.to(years[cur], { yPercent: down ? -140 : 140, duration: 0.6, ease: 'expo.inOut', overwrite: true });
          gsap.fromTo(years[n], { yPercent: down ? 140 : -140 }, { yPercent: 0, duration: 0.6, ease: 'expo.inOut', overwrite: true });
          items.forEach((it, k) => it.setAttribute('data-on', String(k === n)));
          if (count) count.textContent = String(n + 1).padStart(2, '0');
          cur = n;
        };
        items[0]?.setAttribute('data-on', 'true');
        items.forEach((it, i) => ScrollTrigger.create({
          trigger: it, start: 'top 58%', end: 'bottom 58%',
          onToggle: (st) => { if (st.isActive) show(i); },
        }));
        gsap.to('.tl__bar i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.tl__list', start: 'top 58%', end: 'bottom 58%', scrub: true } });
      }
      },
      () => {
      // ---------- ENERGIA: wipe diagonale a colore pieno + esplosione ----------
      const mm = gsap.matchMedia();
      mm.add({ desk: '(min-width: 761px)', mob: '(max-width: 760px)' }, (c) => {
        const mob = !!c.conditions?.mob;
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: '.energia', start: 'top top', end: mob ? '+=190%' : '+=240%', pin: true, scrub: 0.5, refreshPriority: 2, anticipatePin: 1 },
        });
        tl.fromTo('.energia__words .display', { scale: 0.92 }, { scale: 1.06, duration: 0.2 }, 0)
          .fromTo('.energia__wipe', { clipPath: 'polygon(125% 0%, 130% 0%, 130% 100%, 100% 100%)' }, { clipPath: 'polygon(-40% 0%, 130% 0%, 130% 100%, -70% 100%)', duration: 0.3, ease: 'expo.inOut' }, 0.06)
          .to('.energia__words .ch', {
            x: () => gsap.utils.random(-60, 60) + 'vw', y: () => gsap.utils.random(-80, 80) + 'vh',
            rotation: () => gsap.utils.random(-120, 120), scale: () => gsap.utils.random(0.2, 3.4), autoAlpha: 0,
            duration: 0.22, ease: 'power4.in', stagger: { each: 0.008, from: 'center' },
          }, 0.14)
          .from('.energia__copy .display span', { yPercent: 120, skewY: 12, autoAlpha: 0, duration: 0.14, ease: 'expo.out', stagger: 0.04 }, 0.34)
          .from('.energia__copy blockquote', { x: 120, autoAlpha: 0, duration: 0.12, ease: 'expo.out' }, 0.46)
          .to({}, { duration: 0.16 })
          .fromTo('.energia__wipe2', { clipPath: 'polygon(0% 0%, -40% 0%, -20% 100%, 0% 100%)' }, { clipPath: 'polygon(0% 0%, 140% 0%, 160% 100%, 0% 100%)', duration: 0.22, ease: 'expo.inOut' }, 0.72)
          .fromTo('.energia__next', { autoAlpha: 0, scale: 1.25 }, { autoAlpha: 1, scale: 1, duration: 0.12, ease: 'expo.out' }, 0.86)
          .to({}, { duration: 0.04 });
      });
      },
      () => {
      // ---------- PROCESSO ----------
      gsap.utils.toArray<HTMLElement>('.step').forEach((s) => {
        gsap.from(s, { x: 90, skewX: -8, autoAlpha: 0, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 82%', toggleActions: 'play none none reverse' } });
      });
      gsap.from('.cap', { yPercent: 40, autoAlpha: 0, stagger: 0.06, duration: 0.8, ease: 'power4.out', scrollTrigger: { trigger: '.capacity', start: 'top 88%' } });

      // ---------- CULTURA ----------
      gsap.from('.place', { x: 80, autoAlpha: 0, stagger: 0.1, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: '.places', start: 'top 80%' } });

      // ---------- HORECA: le due metà si urtano ----------
      gsap.from('.split__half--b2c', { xPercent: -30, ease: 'power4.out', scrollTrigger: { trigger: '.split', start: 'top bottom', end: 'top 40%', scrub: 0.5 } });
      gsap.from('.split__half--b2b', { xPercent: 30, ease: 'power4.out', scrollTrigger: { trigger: '.split', start: 'top bottom', end: 'top 40%', scrub: 0.5 } });
      gsap.from('.world b', { scale: 0.4, rotate: -8, autoAlpha: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.world', start: 'top 85%' } });

      // ---------- FINALE ----------
      gsap.from('.finale__center img', { yPercent: 40, rotate: -10, scale: 0.7, autoAlpha: 0, ease: 'expo.out', duration: 1.1, scrollTrigger: { trigger: '.finale__center', start: 'top 80%', toggleActions: 'play none none reverse' } });
      },
    );
    (async () => {
      for (let i = 0; i < steps.length; i++) {
        await new Promise((r) => setTimeout(r, 0));
        if (cancelled) return;
        ctx.add(steps[i]);
      }
      await new Promise((r) => setTimeout(r, 0));
      if (cancelled) return;
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    })();
    return () => { cancelled = true; if (ticker) gsap.ticker.remove(ticker); observers.forEach((o) => o.disconnect()); ctx.revert(); };
  }, []);
  return null;
}
