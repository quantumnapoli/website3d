'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { bus } from '@/lib/bus';
import { initScroll, scrollToY, startScroll, stopScroll } from '@/lib/scroll';
import { audio } from '@/audio/AudioEngine';

const OCT = '50,0 70.71,0 100,29.29 100,70.71 70.71,100 29.29,100 0,70.71 0,29.29 29.29,0';
// unit octagon centred on 50,50 (radius 1) for the iris hole
// the eight sides, clockwise from the top one
const SIDES = (() => { const v = OCT.split(' ').slice(1); return v.map((_, i) => `${v[(i + 7) % 8]} ${v[i]}`); })();
const HOLE = Array.from({ length: 8 }, (_, k) => {
  const a = Math.PI / 8 + (k * Math.PI) / 4;
  return `${(50 + Math.sin(a)).toFixed(3)},${(50 + Math.cos(a)).toFixed(3)}`;
}).join(' ');

const STATUS: Record<string, string> = {
  fonts: 'Setting the type',
  logo: 'Official mark',
  photo: 'Official photograph',
  engine: 'Loading the engine',
  scene: 'Building eight modules',
  page: 'Reading the page',
};

/**
 * App shell: loader + gate, octagonal iris between pages, custom cursor, smooth scroll, interface sounds.
 * Rendered once in the root layout, next to the page.
 */
export function Shell() {
  const router = useRouter();
  const path = usePathname();
  const loader = useRef<HTMLDivElement>(null);
  const iris = useRef<SVGSVGElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [gone, setGone] = useState(false);
  const navigating = useRef(false);
  const firstPath = useRef(path);

  // ——— smooth scroll + plugins
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    initScroll(reduced);
    stopScroll(); // released when the visitor enters
    const nopeek = window.setTimeout(() => window.scrollTo(0, 0), 0);
    return () => clearTimeout(nopeek);
  }, []);

  // ——— loader: real progress from registered tasks
  useEffect(() => {
    const el = loader.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const img = (src: string) => new Promise<void>((res) => { const i = new Image(); i.onload = i.onerror = () => res(); i.src = src; });
    bus.task('fonts', document.fonts.ready);
    bus.task('logo', img('/assets/official/go-logo-outlines.png'));
    bus.task('page', new Promise((r) => (document.readyState === 'complete' ? r(null) : window.addEventListener('load', () => r(null), { once: true }))));

    const num = el.querySelector<HTMLElement>('.ld__num')!;
    const segs = [...el.querySelectorAll<SVGPolylineElement>('.ld__seg')];
    const status = el.querySelector<HTMLElement>('.ld__status')!;
    const shown = { v: 0 };
    let done = false;
    const render = () => {
      num.textContent = String(Math.round(shown.v)).padStart(3, '0');
      segs.forEach((s, i) => { s.style.opacity = shown.v >= ((i + 1) / 8) * 100 - 0.5 ? '1' : '0.16'; });
    };
    const settle = () => {
      const target = Math.round(bus.progress * 100);
      const pendingTask = bus.tasks.find((t) => !t.done);
      status.textContent = pendingTask ? STATUS[pendingTask.label] ?? pendingTask.label : 'Ready';
      gsap.to(shown, {
        v: target, duration: reduced ? 0 : 0.7, ease: 'power2.out', overwrite: true, onUpdate: render,
        onComplete: () => { if (target >= 100 && !done) { done = true; setReady(true); } },
      });
    };
    // give the page a moment to register its own tasks (scene, photographs)
    const t = window.setTimeout(settle, 350);
    const off = bus.on('task', () => window.setTimeout(settle, 0));
    // never hold the visitor hostage: after 9 s the gate opens anyway
    const safety = window.setTimeout(() => { if (!done) { done = true; setReady(true); } }, 9000);
    gsap.fromTo(el.querySelectorAll('.ld__in'), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.06, ease: 'expo.out', delay: 0.05 });
    return () => { clearTimeout(t); clearTimeout(safety); off(); };
  }, []);

  // gate appears when everything is ready
  useEffect(() => {
    if (!ready || !loader.current) return;
    const el = loader.current;
    const tl = gsap.timeline();
    tl.to(el.querySelector('.ld__status'), { autoAlpha: 0, duration: 0.3 })
      .fromTo(el.querySelectorAll('.ld__gate > *'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08, ease: 'expo.out' }, '-=0.1');
    el.querySelector<HTMLButtonElement>('.ld__gate .btn')?.focus({ preventScroll: true });
    return () => { tl.kill(); };
  }, [ready]);

  const enter = async (withSound: boolean) => {
    const el = loader.current;
    if (!el || bus.entered) return;
    if (withSound && audio) {
      audio.setLevels([0, 0, 0, 0.3, 0.55, 0.25, 0.7, 0.25]);
      await audio.start().catch(() => undefined);
      audio.sfx.impact(0.7);
      audio.sfx.whoosh(1.3, true);
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hole = iris.current!.querySelector('.iris__hole');
    const ring = iris.current!.querySelector('.iris__ring');
    gsap.set(iris.current, { display: 'block' });
    gsap.set([hole, ring], { scale: 0, svgOrigin: '50 50' });
    const tl = gsap.timeline({ onComplete: () => { setGone(true); gsap.set(iris.current, { display: 'none' }); } });
    tl.to(el.querySelectorAll('.ld__in'), { autoAlpha: 0, y: -24, duration: reduced ? 0.01 : 0.45, stagger: 0.03, ease: 'power3.in' })
      .set(el, { background: 'transparent' })
      .add(() => { startScroll(); bus.enter(); }, reduced ? 0.02 : '+=0.02')
      .to([hole, ring], { scale: 90, duration: reduced ? 0.01 : 1.5, ease: 'expo.inOut' }, '<');
  };

  // ——— page transitions: iris closes, route changes, iris opens
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      const clean = (p: string) => p.replace(/\/$/, '') || '/';
      if (clean(url.pathname) === clean(window.location.pathname)) return; // same page (hash or query)
      e.preventDefault();
      if (navigating.current) return;
      navigating.current = true;
      audio?.sfx.sweep(false);
      const hole = iris.current!.querySelector('.iris__hole');
      const ring = iris.current!.querySelector('.iris__ring');
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      gsap.set(iris.current, { display: 'block' });
      gsap.fromTo([hole, ring], { scale: 90, svgOrigin: '50 50' }, {
        scale: 0, duration: reduced ? 0.01 : 0.7, ease: 'expo.inOut',
        onComplete: () => router.push(url.pathname + url.search + url.hash),
      });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [router]);

  useEffect(() => {
    if (path === firstPath.current && !navigating.current) return;
    firstPath.current = '';
    scrollToY(0, { immediate: true });
    const hole = iris.current?.querySelector('.iris__hole');
    const ring = iris.current?.querySelector('.iris__ring');
    if (!hole) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = window.setTimeout(() => {
      ScrollTrigger.refresh();
      audio?.sfx.sweep(true);
      bus.emit('page');
      gsap.to([hole, ring], {
        scale: 90, duration: reduced ? 0.01 : 1.1, ease: 'expo.inOut', svgOrigin: '50 50',
        onComplete: () => { gsap.set(iris.current, { display: 'none' }); navigating.current = false; },
      });
    }, 140);
    return () => clearTimeout(t);
  }, [path]);

  // ——— cursor + interface sounds
  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const el = cursor.current;
    let offMove = () => {};
    if (fine && el) {
      document.documentElement.classList.add('has-cursor');
      const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' });
      const y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' });
      const dot = document.querySelector('.cursor__dot')!;
      const dx = gsap.quickTo(dot, 'x', { duration: 0.08 });
      const dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
      const label = el.querySelector<HTMLElement>('.cursor__label')!;
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        x(e.clientX); y(e.clientY); dx(e.clientX); dy(e.clientY);
        el.classList.add('is-on');
      };
      window.addEventListener('pointermove', move, { passive: true });
      const over = (e: PointerEvent) => {
        const t = (e.target as HTMLElement).closest?.('a, button, [data-cursor], input, label') as HTMLElement | null;
        el.classList.toggle('is-hover', !!t);
        const text = t?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor ?? '';
        el.classList.toggle('has-label', !!text);
        if (text) label.textContent = text;
      };
      document.addEventListener('pointerover', over, { passive: true });
      const down = () => el.classList.add('is-down');
      const up = () => el.classList.remove('is-down');
      window.addEventListener('pointerdown', down);
      window.addEventListener('pointerup', up);
      offMove = () => {
        window.removeEventListener('pointermove', move);
        document.removeEventListener('pointerover', over);
        window.removeEventListener('pointerdown', down);
        window.removeEventListener('pointerup', up);
        document.documentElement.classList.remove('has-cursor');
      };
    }
    let lastTarget: Element | null = null;
    const hover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const t = (e.target as HTMLElement).closest?.('a, button, input[type="range"]');
      if (t && t !== lastTarget) audio?.sfx.hover();
      lastTarget = t ?? null;
    };
    const click = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest?.('a, button')) audio?.sfx.click();
    };
    document.addEventListener('pointerover', hover, { passive: true });
    document.addEventListener('click', click);
    return () => { offMove(); document.removeEventListener('pointerover', hover); document.removeEventListener('click', click); };
  }, []);

  return (
    <>
      {!gone && (
        <div ref={loader} className="ld" role="dialog" aria-modal="true" aria-label="Loading">
          <div className="ld__top ld__in">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/official/go-logo-outlines.png" alt="Giuseppe Ottaviani" width={640} height={230} />
            <span className="mono dim">The Sound Architect</span>
          </div>
          <div className="ld__center">
            <svg className="ld__oct ld__in" viewBox="-4 -4 108 108" aria-hidden>
              {SIDES.map((pts, i) => <polyline key={i} className="ld__seg" points={pts} />)}
            </svg>
            <p className="ld__num ld__in" aria-hidden>000</p>
          </div>
          <div className="ld__bottom">
            <p className="ld__status mono dim ld__in" aria-live="polite">Loading</p>
            <div className="ld__gate" hidden={!ready}>
              <button className="btn ld__in" onClick={() => enter(true)} data-cursor="Enter">Enter with sound <span className="arrow" aria-hidden>→</span></button>
              <button className="link mono ld__in" onClick={() => enter(false)}>Enter without sound</button>
              <p className="mono-s dim ld__in">Headphones recommended · original demo soundtrack, not a release by the artist</p>
            </div>
          </div>
        </div>
      )}
      <svg ref={iris} className="iris" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          <mask id="iris-mask">
            <rect width="100" height="100" fill="#fff" />
            <polygon className="iris__hole" points={HOLE} fill="#000" />
          </mask>
        </defs>
        <rect width="100" height="100" fill="#08090B" mask="url(#iris-mask)" />
        <polygon className="iris__ring" points={HOLE} fill="none" stroke="#F1F0EC" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
      <div ref={cursor} className="cursor" aria-hidden>
        <svg className="cursor__ring" viewBox="0 0 100 100"><polygon points={OCT} /></svg>
        <span className="cursor__label mono-s" />
      </div>
      <div className="cursor__dotwrap" aria-hidden><span className="cursor__dot" /></div>
    </>
  );
}
