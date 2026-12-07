'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { bus } from '@/lib/bus';
import { scrollState, scrollToY } from '@/lib/scroll';
import { audio } from '@/audio/AudioEngine';

/** clip-path of a regular octagon centred in the box; R in % (82 covers the whole box) */
const octClip = (R: number, rot: number) => 'polygon(' + Array.from({ length: 8 }, (_, k) => {
  const a = rot + (k * Math.PI) / 4;
  return `${(50 + Math.sin(a) * R).toFixed(2)}% ${(50 - Math.cos(a) * R).toFixed(2)}%`;
}).join(',') + ')';
const octPoints = (r: number, rot: number) => Array.from({ length: 8 }, (_, k) => {
  const a = rot + (k * Math.PI) / 4;
  return `${(Math.sin(a) * r).toFixed(2)},${(-Math.cos(a) * r).toFixed(2)}`;
}).join(' ');

/**
 * Motion for the inner pages and the footer. The octagon is the verb of every page:
 * a sigil of three octagons draws itself next to the title and turns with the scroll, photographs open
 * through an octagon, an octagon fills side by side as the page is read. Around it: titles that assemble
 * letter by letter in depth, rows that draw their own rule, a ribbon that follows the speed of the scroll,
 * cards that tilt under the pointer, quotes that light up word by word.
 * Rebuilt on every route; nothing runs with "reduce motion".
 */
export function PageMotion() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, DrawSVGPlugin);
    const page = document.querySelector<HTMLElement>('main.page');
    const studio = document.querySelector<HTMLElement>('.studio');
    const footer = document.querySelector<HTMLElement>('.footer');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const all = <T extends Element = HTMLElement>(root: ParentNode | null, s: string) => (root ? [...root.querySelectorAll<T>(s)] : []);
    const added: Element[] = [];
    const offs: (() => void)[] = [];
    const listen = <K extends keyof HTMLElementEventMap>(el: Element | Window, type: K | string, fn: (e: any) => void, opt?: AddEventListenerOptions) => {
      el.addEventListener(type, fn as EventListener, opt);
      offs.push(() => el.removeEventListener(type, fn as EventListener, opt));
    };

    const ctx = gsap.context(() => {
      /**
       * One-shot reveals are played by a callback, never linked to the ScrollTrigger as its animation:
       * a refresh that arrives while a linked tween is running leaves it frozen half-way.
       */
      const onView = (trigger: Element, anim: gsap.core.Animation, start = 'top 88%') => {
        anim.pause();
        ScrollTrigger.create({ trigger, start, once: true, onEnter: () => anim.play() });
      };
      const lines = (el: Element, type = 'lines,chars') => SplitText.create(el, { type, mask: 'lines', linesClass: 'ln', charsClass: 'ch' });

      // ————————————————— head
      const head = gsap.timeline({ paused: true });
      const headEl = page?.querySelector<HTMLElement>('.page-head');
      if (page && headEl) {
        const h1 = headEl.querySelector<HTMLElement>('h1')!;
        const n = headEl.querySelector('.ch-n')?.textContent?.trim() ?? '';

        // the sigil: three octagons that draw themselves, then turn with the scroll (one side = 45°)
        const sigil = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        sigil.setAttribute('viewBox', '-104 -104 208 208');
        sigil.setAttribute('class', 'pm-sigil');
        sigil.setAttribute('aria-hidden', 'true');
        sigil.innerHTML = [100, 74, 48].map((r, i) => `<g><polygon points="${octPoints(r, Math.PI / 8 + (i % 2) * (Math.PI / 8))}"/></g>`).join('')
          + Array.from({ length: 8 }, (_, k) => { const a = Math.PI / 8 + (k * Math.PI) / 4; return `<line x1="${(Math.sin(a) * 48).toFixed(1)}" y1="${(-Math.cos(a) * 48).toFixed(1)}" x2="${(Math.sin(a) * 100).toFixed(1)}" y2="${(-Math.cos(a) * 100).toFixed(1)}"/>`; }).join('')
          + '<rect x="-4" y="-4" width="8" height="8" transform="rotate(45)"/>';
        const seal = document.createElement('div');
        seal.className = 'pm-seal'; seal.setAttribute('aria-hidden', 'true');
        const ghost = document.createElement('span');
        ghost.className = 'pm-ghost'; ghost.textContent = n;
        seal.append(sigil, ghost);
        headEl.appendChild(seal); added.push(seal);

        const s = SplitText.create(h1, { type: 'lines,chars', mask: 'lines', linesClass: 'ln', charsClass: 'ch' });
        gsap.set(s.lines, { perspective: 900 });
        head.from(s.chars, { yPercent: 125, rotateX: -86, transformOrigin: '50% 100%', duration: 1.3, ease: 'expo.out', stagger: { each: 0.035, from: 'start' } }, 0)
          .from(all(sigil, 'polygon'), { drawSVG: '50% 50%', duration: 1.8, ease: 'expo.inOut', stagger: 0.14 }, 0)
          .from(all(sigil, 'line'), { drawSVG: 0, duration: 0.9, ease: 'power3.out', stagger: 0.04 }, 0.7)
          .from(all(sigil, 'rect'), { scale: 0, transformOrigin: '50% 50%', duration: 0.8, ease: 'back.out(2.4)' }, 1.1)
          .from(sigil, { rotate: -90, duration: 2.2, ease: 'expo.out' }, 0)
          .from(ghost, { autoAlpha: 0, scale: 0.6, duration: 1.4, ease: 'expo.out' }, 0.6);
        all(headEl, '.page-head__meta > span').forEach((el, i) => {
          const txt = el.textContent ?? '';
          if (el.children.length === 0) head.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 0.15 + i * 0.1).to(el, { scrambleText: { text: txt, chars: 'upperCase', speed: 0.5 }, duration: 0.9 }, 0.15 + i * 0.1);
          else head.from(el, { autoAlpha: 0, x: -16, duration: 0.9, ease: 'expo.out' }, 0.15 + i * 0.1);
        });
        all(headEl, '.page-head__lead > p').forEach((el) => {
          const l = lines(el, 'lines');
          head.from(l.lines, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.07 }, 0.5);
        });
        head.from(all(headEl, '.page-head__lead > :not(p)'), { autoAlpha: 0, y: 16, duration: 0.9, ease: 'expo.out' }, 0.9);

        // scroll: rings turn in opposite directions, the ghost number drifts, the title leans away
        all(sigil, 'g').forEach((g, i) => gsap.to(g, { rotate: (i % 2 ? -1 : 1) * 135, transformOrigin: '50% 50%', ease: 'none', scrollTrigger: { trigger: page, start: 'top top', end: 'bottom bottom', scrub: 1 } }));
        gsap.to(seal, { yPercent: 22, ease: 'none', scrollTrigger: { trigger: headEl, start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to(h1, { yPercent: -18, ease: 'none', scrollTrigger: { trigger: headEl, start: 'top top', end: 'bottom top', scrub: true } });
        if (fine) {
          const sx = gsap.quickTo(seal, 'x', { duration: 1, ease: 'power3.out' }), sy = gsap.quickTo(sigil, 'y', { duration: 1, ease: 'power3.out' });
          listen(window, 'pointermove', (e: PointerEvent) => { sx((e.clientX / window.innerWidth - 0.5) * -34); sy((e.clientY / window.innerHeight - 0.5) * -24); }, { passive: true });
        }
      }
      if (page) {
        head.fromTo(all(page, '.ott-hero'), { clipPath: octClip(0, -Math.PI / 8) }, { clipPath: octClip(84, Math.PI / 8), duration: 1.7, ease: 'expo.inOut', clearProps: 'clipPath' }, 0.25)
          .from(all(page, '.ott-hero img'), { scale: 1.5, duration: 2.4, ease: 'expo.out' }, 0.25);
      }
      if (studio) {
        const h1 = studio.querySelector<HTMLElement>('.studio__title');
        if (h1) { const s = lines(h1); head.from(s.chars, { yPercent: 120, duration: 1.2, ease: 'expo.out', stagger: 0.025 }, 0); }
        head.from(all(studio, '.studio__side > *:not(.studio__title)'), { autoAlpha: 0, x: 40, duration: 1, ease: 'expo.out', stagger: 0.07 }, 0.3)
          .from(all(studio, '.studio__hint'), { autoAlpha: 0, duration: 1 }, 1);
      }
      // the head plays when the curtain opens: after the loader, or after the tiled plane between two pages
      let call: gsap.core.Tween | undefined;
      const play = () => { call?.kill(); call = gsap.delayedCall(0.42, () => head.play(0)); };
      const veiled = (document.querySelector('.veil') as HTMLElement | null)?.style.display === 'block';
      if (!bus.entered) offs.push(bus.on('entered', play));
      else if (veiled) offs.push(bus.on('page', play));
      else play();

      if (page) {
        // ————————————————— section labels: the text composes itself, the rule draws
        all(page, '.section__label').forEach((el) => {
          const txt = el.textContent ?? '';
          onView(el, gsap.timeline()
            .from(el, { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.4, ease: 'expo.out' }, 0)
            .to(el, { scrambleText: { text: txt, chars: 'upperCase', speed: 0.6 }, duration: 0.9 }, 0));
        });

        // ————————————————— section titles: letters rise out of their line
        all(page, '.section h2, .lp h2, .callout h2').forEach((el) => {
          const s = lines(el);
          onView(el, gsap.from(s.chars, { yPercent: 118, rotate: 6, duration: 1.15, ease: 'expo.out', stagger: 0.022 }), 'top 90%');
        });

        // ————————————————— quotes resonate word by word with the scroll
        all(page, '.bigquote, .lp__quote').forEach((el) => {
          const s = SplitText.create(el, { type: 'words' });
          gsap.fromTo(s.words, { opacity: 0.14 }, { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'top 38%', scrub: 0.6 } });
        });

        // ————————————————— rows: the rule draws from the left, the cells follow
        const rows = all(page, '.rows .row, .tour-row, .timeline li, .facts div');
        if (rows.length) {
          gsap.set(rows, { clipPath: 'inset(0% 100% 0% 0%)' });
          rows.forEach((r) => gsap.set(r.children, { x: 46, autoAlpha: 0 }));
          ScrollTrigger.batch(rows, {
            start: 'top 92%', once: true,
            onEnter: (b) => b.forEach((r, i) => {
              gsap.to(r, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.out', delay: i * 0.07, clearProps: 'clipPath' });
              gsap.to(r.children, { x: 0, autoAlpha: 1, duration: 1, ease: 'expo.out', stagger: 0.05, delay: 0.1 + i * 0.07 });
            }),
          });
        }

        // ————————————————— photographs open through an octagon that turns one side while it grows
        const frames = all(page, '.lp__img:not(.lp__img--none), .tile-img, .vcard__frame, .bio__portrait img');
        if (frames.length) {
          gsap.set(frames, { clipPath: octClip(0, 0) });
          ScrollTrigger.batch(frames, {
            start: 'top 88%', once: true,
            onEnter: (b) => b.forEach((f, i) => {
              const o = { r: 0, a: -Math.PI / 8 };
              gsap.to(o, { r: 84, a: Math.PI / 8, duration: 1.5, ease: 'expo.inOut', delay: i * 0.1, onUpdate: () => { (f as HTMLElement).style.clipPath = octClip(o.r, o.a); }, onComplete: () => { (f as HTMLElement).style.clipPath = ''; } });
              const img = f.tagName === 'IMG' ? null : f.querySelector('img');
              if (img) gsap.from(img, { scale: 1.45, duration: 2, ease: 'expo.out', delay: i * 0.1 });
            }),
          });
        }

        // ————————————————— cards arrive in depth, then tilt under the pointer
        const cards = all(page, '.rcard, .vcard');
        if (cards.length) {
          gsap.set(cards, { autoAlpha: 0, y: 90, rotateX: 22, transformPerspective: 900, transformOrigin: '50% 100%' });
          ScrollTrigger.batch(cards, { start: 'top 92%', once: true, onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, rotateX: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08, overwrite: true }) });
          if (fine) cards.forEach((card) => {
            const face = card.querySelector<HTMLElement>('.rcard__art, .vcard__frame');
            if (!face) return;
            gsap.set(face, { transformPerspective: 700 });
            const rx = gsap.quickTo(face, 'rotationX', { duration: 0.6, ease: 'power3.out' }), ry = gsap.quickTo(face, 'rotationY', { duration: 0.6, ease: 'power3.out' });
            listen(card, 'pointermove', (e: PointerEvent) => { const r = face.getBoundingClientRect(); rx(((e.clientY - r.top) / r.height - 0.5) * -14); ry(((e.clientX - r.left) / r.width - 0.5) * 14); });
            listen(card, 'pointerleave', () => { rx(0); ry(0); });
          });
        }

        // ————————————————— text blocks
        const blocks = all(page, '.lp__text > *:not(h2), .eight__text > *:not(h2), .ott-plan > div > *, .bio__text > p, .note, .offices > *, .callout > div > *');
        if (blocks.length) {
          gsap.set(blocks, { autoAlpha: 0, y: 36 });
          ScrollTrigger.batch(blocks, { start: 'top 92%', once: true, onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: true }) });
        }
        all(page, '.eight__art').forEach((el) => {
          onView(el, gsap.from(el, { scale: 0, rotate: -90, duration: 1.6, ease: 'expo.out' }));
          const img = el.querySelector('img');
          if (img) gsap.fromTo(img, { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'center center', scrub: true } });
        });

        // ————————————————— contacts: the address is typed in, and ripples under the pointer
        all(page, '.contact-xl').forEach((el) => {
          const s = SplitText.create(el, { type: 'chars', charsClass: 'ch' });
          onView(el, gsap.from(s.chars, { autoAlpha: 0, yPercent: 70, rotate: 8, duration: 0.9, ease: 'expo.out', stagger: 0.02 }), 'top 92%');
          listen(el, 'pointerenter', () => gsap.fromTo(s.chars, { yPercent: 0 }, { yPercent: -16, duration: 0.22, ease: 'power2.out', stagger: { each: 0.014, yoyo: true, repeat: 1 }, overwrite: 'auto' }));
        });

        // ————————————————— images traverse inside their frame
        all(page, '.lp__img img, .tile-img img, .ott-hero img').forEach((img) => {
          gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
        });

        // ————————————————— the plan rotates one side (45°) while it crosses the screen
        all(page, '.ott-plan__svg').forEach((svg) => {
          gsap.fromTo(svg, { rotate: -45, scale: 0.86 }, { rotate: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: svg, start: 'top bottom', end: 'center 45%', scrub: 0.8 } });
        });

        // ————————————————— ribbon: the name of the page, as fast as the scroll
        const title = page.querySelector('.page-head h1')?.textContent?.trim();
        if (title) {
          const mq = document.createElement('div');
          mq.className = 'pm-marquee'; mq.setAttribute('aria-hidden', 'true');
          mq.innerHTML = `<div class="pm-marquee__track">${Array.from({ length: 10 }, (_, i) => `<span${i % 2 ? ' class="is-solid"' : ''}>${title}</span><i></i>`).join('')}</div>`;
          page.appendChild(mq); added.push(mq);
          const track = mq.firstElementChild as HTMLElement;
          let x = 0, dir = -1, lastY = window.scrollY, skew = 0;
          const half = () => track.scrollWidth / 2;
          const tick = (_t: number, dms: number) => {
            const dt = Math.min(0.05, dms / 1000), y = window.scrollY, dy = y - lastY;
            lastY = y;
            if (Math.abs(dy) > 0.5) dir = dy > 0 ? -1 : 1;
            const v = Math.min(60, Math.abs(scrollState.velocity || dy));
            x += dir * (70 + v * 34) * dt;
            const h = half();
            if (h > 0) { if (x <= -h) x += h; if (x > 0) x -= h; }
            skew += ((dir * -Math.min(14, v * 0.6)) - skew) * Math.min(1, dt * 6);
            track.style.transform = `translate3d(${x.toFixed(1)}px,0,0) skewX(${skew.toFixed(2)}deg)`;
          };
          gsap.ticker.add(tick); offs.push(() => gsap.ticker.remove(tick));
        }

        // ————————————————— reading progress: an octagon that closes side by side
        const prog = document.createElement('button');
        prog.className = 'pm-progress'; prog.type = 'button'; prog.setAttribute('aria-label', 'Back to the top'); prog.setAttribute('data-cursor', 'Top');
        prog.innerHTML = `<svg viewBox="-56 -56 112 112" aria-hidden="true"><polygon class="pm-progress__bg" points="${octPoints(50, Math.PI / 8)}"/><polygon class="pm-progress__fg" points="${octPoints(50, Math.PI / 8)}"/></svg><span class="mono-s">00</span>`;
        document.body.appendChild(prog); added.push(prog);
        const fg = prog.querySelector('.pm-progress__fg')!, num = prog.querySelector('span')!;
        gsap.set(fg, { drawSVG: '0% 0%' });
        gsap.set(prog, { autoAlpha: 0, scale: 0.6 });
        ScrollTrigger.create({
          trigger: page, start: 'top top', end: 'bottom bottom',
          onUpdate: (st) => {
            gsap.set(fg, { drawSVG: `0% ${(st.progress * 100).toFixed(1)}%` });
            num.textContent = String(Math.round(st.progress * 100)).padStart(2, '0');
            gsap.to(prog, { autoAlpha: st.progress > 0.04 ? 1 : 0, scale: st.progress > 0.04 ? 1 : 0.6, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
            gsap.set(prog.firstElementChild, { rotate: st.progress * 90, transformOrigin: '50% 50%' });
          },
        });
        listen(prog, 'click', () => { audio?.sfx.whoosh(0.9, false); scrollToY(0, { duration: 1.6 }); });

        // ————————————————— magnetic buttons
        if (fine) all(document, 'main.page .btn, .footer .btn').forEach((m) => {
          const mx = gsap.quickTo(m, 'x', { duration: 0.5, ease: 'power3.out' }), my = gsap.quickTo(m, 'y', { duration: 0.5, ease: 'power3.out' });
          listen(m, 'pointermove', (e: PointerEvent) => { const r = m.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * 0.25); my((e.clientY - r.top - r.height / 2) * 0.38); });
          listen(m, 'pointerleave', () => { mx(0); my(0); });
        });
      }

      // ————————————————— footer
      if (footer) {
        const big = footer.querySelector<HTMLElement>('.footer__big');
        if (big) {
          const s = SplitText.create(big, { type: 'lines,words', mask: 'lines', linesClass: 'ln' });
          onView(footer, gsap.from(s.words, { yPercent: 115, rotate: 4, duration: 1.3, ease: 'expo.out', stagger: 0.06 }), 'top 86%');
        }
        const cols = all(footer, '.footer__col');
        gsap.set(cols, { autoAlpha: 0, y: 34 });
        ScrollTrigger.create({ trigger: footer, start: 'top 80%', once: true, onEnter: () => gsap.to(cols, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09 }) });
      }
    });

    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 80);
    return () => {
      window.clearTimeout(refresh);
      offs.forEach((f) => f());
      ctx.revert();
      added.forEach((n) => n.remove());
    };
  }, [pathname]);

  return null;
}
