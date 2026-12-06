'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { bus } from '@/lib/bus';

/**
 * Motion for the inner pages and the footer. One grammar, several verbs:
 * Assemble (titles, letter by letter), Reveal (images open from an edge), Traverse (parallax),
 * Rotate (the octagon plan follows the scroll), Resonate (quotes light up word by word).
 * Rebuilt on every route; nothing runs with "reduce motion".
 */
export function PageMotion() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const page = document.querySelector<HTMLElement>('main.page, .studio');
    const footer = document.querySelector<HTMLElement>('.footer');
    const all = <T extends Element = HTMLElement>(root: ParentNode | null, s: string) => (root ? [...root.querySelectorAll<T>(s)] : []);
    let offEntered = () => {};

    const ctx = gsap.context(() => {
      if (page) {
        // —— head: the title assembles, the rest follows
        const h1 = page.querySelector<HTMLElement>('.page-head h1, .studio__title');
        const head = gsap.timeline({ paused: true });
        if (h1) {
          const s = SplitText.create(h1, { type: 'lines,chars', mask: 'lines', charsClass: 'ch' });
          head.from(s.chars, { yPercent: 118, rotate: 5, duration: 1.25, ease: 'expo.out', stagger: 0.028 }, 0);
        }
        head.from(all(page, '.page-head__meta > *'), { autoAlpha: 0, y: 14, duration: 0.9, ease: 'expo.out', stagger: 0.1 }, 0.1)
          .from(all(page, '.page-head__lead > *'), { autoAlpha: 0, y: 30, duration: 1.1, ease: 'expo.out', stagger: 0.08 }, 0.45)
          .from(all(page, '.ott-hero'), { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.5, ease: 'expo.inOut' }, 0.2)
          .from(all(page, '.ott-hero img'), { scale: 1.35, duration: 2.2, ease: 'expo.out' }, 0.2)
          .from(all(page, '.studio__side > *:not(.studio__title)'), { autoAlpha: 0, x: 40, duration: 1, ease: 'expo.out', stagger: 0.07 }, 0.3)
          .from(all(page, '.studio__hint'), { autoAlpha: 0, duration: 1 }, 1);
        if (bus.entered) head.delay(0.3).play(0);
        else offEntered = bus.on('entered', () => head.delay(0.2).play(0));

        // —— section labels draw from the left
        all(page, '.section__label').forEach((el) => {
          gsap.from(el, { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
        });

        // —— section titles: lines rise from their mask
        all(page, '.section h2, .lp h2, .callout h2').forEach((el) => {
          const s = SplitText.create(el, { type: 'lines,chars', mask: 'lines', charsClass: 'ch' });
          gsap.from(s.chars, { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.02, scrollTrigger: { trigger: el, start: 'top 86%' } });
        });

        // —— quotes resonate word by word with the scroll
        all(page, '.bigquote, .lp__quote').forEach((el) => {
          const s = SplitText.create(el, { type: 'words' });
          gsap.fromTo(s.words, { opacity: 0.14 }, { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'top 38%', scrub: 0.6 } });
        });

        // —— rows and cards arrive in batches
        const batch = (sel: string, from: gsap.TweenVars, stagger = 0.07) => {
          const els = all(page, sel);
          if (!els.length) return;
          gsap.set(els, from);
          ScrollTrigger.batch(els, {
            start: 'top 90%', once: true,
            onEnter: (b) => gsap.to(b, { autoAlpha: 1, x: 0, y: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.out', stagger, overwrite: true }),
          });
        };
        batch('.rows .row, .tour-row, .timeline li, .facts div', { autoAlpha: 0, x: -40 }, 0.06);
        batch('.rcard, .vcard', { autoAlpha: 0, y: 60 }, 0.08);
        batch('.lp__text > *, .eight__text > *, .ott-plan > div > *, .bio__text > p, .note, .offices > *, .callout div > *', { autoAlpha: 0, y: 34 }, 0.08);
        batch('.lp__img, .tile-img, .bio__portrait', { autoAlpha: 0, clipPath: 'inset(0% 0% 100% 0%)' }, 0.1);
        batch('.eight__art', { autoAlpha: 0, scale: 0.6 }, 0);

        // —— contacts: the address is typed in
        all(page, '.contact-xl').forEach((el) => {
          const s = SplitText.create(el, { type: 'chars', charsClass: 'ch' });
          gsap.from(s.chars, { autoAlpha: 0, yPercent: 60, duration: 0.8, ease: 'expo.out', stagger: 0.018, scrollTrigger: { trigger: el, start: 'top 90%' } });
        });

        // —— images traverse inside their frame
        all(page, '.lp__img img, .tile-img img, .ott-hero img').forEach((img) => {
          gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
          gsap.set(img, { scale: 1.16 });
        });
        all(page, '.eight__art img').forEach((img) => {
          gsap.fromTo(img, { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'center center', scrub: true } });
        });

        // —— the plan rotates one side (45°) while it crosses the screen
        all(page, '.ott-plan__svg').forEach((svg) => {
          gsap.fromTo(svg, { rotate: -45, scale: 0.86 }, { rotate: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: svg, start: 'top bottom', end: 'center 45%', scrub: 0.8 } });
        });
      }

      if (footer) {
        const big = footer.querySelector<HTMLElement>('.footer__big');
        if (big) {
          const s = SplitText.create(big, { type: 'lines,words', mask: 'lines' });
          gsap.from(s.words, { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: footer, start: 'top 84%' } });
        }
        gsap.from(all(footer, '.footer__col'), { autoAlpha: 0, y: 30, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: footer, start: 'top 78%' } });
      }
    });

    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 60);
    return () => { window.clearTimeout(refresh); offEntered(); ctx.revert(); };
  }, [pathname]);

  return null;
}
