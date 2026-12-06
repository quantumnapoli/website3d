'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { Observer } from 'gsap/Observer';
import type { SceneManager, FrameInfo } from '@/scene/SceneManager';
import { detectCapabilities, type Capabilities } from '@/scene/capabilities';
import { DEFAULT_PARAMS, encodeParams, weight, type ArchParams } from '@/scene/architecture';
import { clamp, damp } from '@/scene/math';
import { audio } from '@/audio/AudioEngine';
import { bus } from '@/lib/bus';
import { scrollState, scrollToY } from '@/lib/scroll';
import { SoundToggle } from './SoundToggle';
import { StudioPanel } from './StudioPanel';
import { OctagonFallback } from './OctagonFallback';
import {
  CHAPTERS, CONTACTS, LIVE_PROJECTS, QUOTE_NOT_A_DJ, RELEASES, STAGES, TOUR, TOUR_SOURCE, WORLD_CENTRE, isPast,
} from '@/data/content';

/** Sound mix per chapter (original demo material): pulse, bass, rhythm, texture, harmony, melody, atmosphere, elevation */
const CHAPTER_MIX: number[][] = [
  [0, 0, 0, 0.3, 0.55, 0.25, 0.7, 0.25], // hero
  [0, 0, 0, 0.25, 0.2, 0, 1, 0.5], // origin: almost only the frequency
  [0.55, 0.45, 0, 0.2, 0.6, 0.5, 0.5, 0.1], // instrument: the beat arrives
  [0.7, 0.6, 0.4, 0.3, 0.7, 0.5, 0.6, 0.6], // portal
  [0.85, 0.75, 0.7, 0.2, 0.7, 0.8, 0.4, 0.3], // music
  [1, 0.9, 0.9, 0.3, 0.85, 0.9, 0.5, 0.6], // performance: everything
  [-1, -1, -1, -1, -1, -1, -1, -1], // creation: the visitor's own Studio mix
  [0.5, 0.5, 0.35, 0.4, 0.7, 0.35, 0.7, 0.4], // world
  [0, 0, 0, 0.2, 0.35, 0, 0.9, 0.6], // infinity: back to one frequency
];

/** section heights (svh) and the share of each section used by the transformation (the rest holds the final state) */
const SECTION_VH = [100, 190, 230, 250, 640, 290, 250, 250, 210];
const HOLD = [1, 0.8, 0.8, 0.86, 0.94, 0.82, 0.8, 0.8, 0.82];
/** playhead positions where each chapter's content takes over (for the index, the sound mix, the chime) */
const TAKEOVER = [0.45, 1.45, 2.3, 2.9, 4.25, 5.4, 6.5, 7.55];
const N_REL = RELEASES.length;

const fmtDate = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const countries = new Set(TOUR.map((t) => t.country)).size;

export function Experience() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SceneManager | null>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const [caps, setCaps] = useState<Capabilities | null>(null);
  const [chapter, setChapter] = useState(0);
  const [active, setActive] = useState(0);
  const [params, setParams] = useState<ArchParams>(DEFAULT_PARAMS);
  const chapterRef = useRef(0);
  const activeRef = useRef(0);
  const paramsRef = useRef(params);
  paramsRef.current = params;
  const api = useRef<{ goTo: (ch: number) => void; goRelease: (k: number) => void }>({ goTo: () => {}, goRelease: () => {} });

  const places = useMemo(() => [
    ...TOUR.map((t) => ({ label: t.city, sub: `${fmtDate(t.date)} · ${t.event}`, lat: t.lat, lon: t.lon, kind: 'tour' as const })),
    ...STAGES.map((s) => ({ label: s.place, sub: s.note, lat: s.lat, lon: s.lon, kind: 'stage' as const })),
  ], []);

  const applyMix = (ch: number) => {
    if (!audio) return;
    const mix = CHAPTER_MIX[ch] ?? CHAPTER_MIX[0];
    audio.setLevels(mix[0] < 0 ? paramsRef.current.on.map((_, i) => weight(paramsRef.current, i)) : mix, 0.5);
  };

  // ————————————————— scene —————————————————
  useEffect(() => {
    const c = detectCapabilities();
    setCaps(c);
    if (!c.webgl || !canvas.current) return;
    let disposed = false;
    const engine = import('@/scene/SceneManager');
    bus.task('engine', engine);
    const ready = engine.then(({ SceneManager }) => {
      if (disposed || !canvas.current) return;
      const sm = new SceneManager(canvas.current, {
        mode: 'experience', mobile: c.mobile, reducedMotion: c.reducedMotion,
        gallery: RELEASES.map((r) => r.identity), places, centre: WORLD_CENTRE,
        backdrop: '/assets/official/ottagon-dreamstate-stage.webp',
        onFrame: (f: FrameInfo) => onFrame(f),
      });
      sm.setArchitecture(paramsRef.current);
      scene.current = sm;
      root.current?.classList.add('has-scene');
      if (bus.entered) sm.start();
      return sm.ready;
    });
    bus.task('scene', ready);
    return () => { disposed = true; scene.current?.dispose(); scene.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // per-frame bridge scene → DOM: map labels (no React re-render)
  const onFrame = (f: FrameInfo) => {
    const box = labelsRef.current;
    if (!box) return;
    const kids = box.children as HTMLCollectionOf<HTMLElement>;
    const placed: [number, number, number, number][] = [];
    const op = String(clamp((f.state.map - 0.5) * 2.5));
    for (let i = 0; i < kids.length; i++) {
      const l = f.labels[i];
      if (!l || !l.visible) { kids[i].style.opacity = '0'; continue; }
      // greedy declutter: tour dates first, then stages; nudge down, else hide
      const w = kids[i].offsetWidth || 90, h = 26;
      let y = l.y, ok = false;
      for (let t = 0; t < 6 && !ok; t++) {
        ok = !placed.some(([x0, y0, w0, h0]) => l.x < x0 + w0 && l.x + w > x0 && y < y0 + h0 && y + h > y0);
        if (!ok) y += 15;
      }
      if (!ok) { kids[i].style.opacity = '0'; continue; }
      placed.push([l.x, y, w, h]);
      kids[i].style.opacity = op;
      kids[i].style.transform = `translate3d(${l.x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      kids[i].style.setProperty('--lead', `${(y - l.y).toFixed(1)}px`);
    }
  };

  // ————————————————— motion controller: scroll → playhead → scene + master timeline —————————————————
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, Observer);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const q = <T extends Element = HTMLElement>(s: string) => [...el.querySelectorAll<T>(s)];
    const one = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)!;

    // —— layout: scroll ↔ playhead
    const sections = q('[data-ch]');
    let tops: number[] = [], heights: number[] = [], vh = window.innerHeight;
    const measure = () => {
      vh = window.innerHeight;
      tops = sections.map((s) => s.getBoundingClientRect().top + window.scrollY);
      heights = sections.map((s) => s.offsetHeight);
    };
    const pFromY = (y: number) => {
      let p = 0;
      for (let i = 1; i < sections.length; i++) {
        const start = tops[i] - vh;
        if (y <= start) break;
        p = i - 1 + Math.min(1, (y - start) / (heights[i] * HOLD[i]));
      }
      return p;
    };
    const yFromP = (p: number) => {
      const i = clamp(Math.ceil(p - 1e-6), 1, sections.length - 1);
      return tops[i] - vh + (p - (i - 1)) * heights[i] * HOLD[i];
    };

    const ctx = gsap.context(() => {
      // —— split every title once
      const split = (sel: string) => SplitText.create(one(sel), { type: 'words,chars', charsClass: 'ch', wordsClass: 'wd' }).chars as HTMLElement[];
      const heroChars = q('.hero__title .line').map((l) => SplitText.create(l, { type: 'chars', charsClass: 'ch' }).chars as HTMLElement[]);
      const t1 = split('#ch1'), t2 = split('#ch2'), t4 = split('#ch4'), t5 = split('#ch5'), t6 = split('#ch6'), t7 = split('#ch7'), t8 = split('#ch8');
      const portalWords = q('.ch-portal__title span');
      const portalChars = portalWords.flatMap((w) => SplitText.create(w, { type: 'chars', charsClass: 'ch' }).chars as HTMLElement[]);

      const L = (i: number) => one(`[data-layer="${i}"]`);
      gsap.set(q('[data-layer]').slice(1), { autoAlpha: 0 });
      const D = reduced ? 0.001 : 1; // reduced motion: states switch, nothing travels

      const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
      const show = (i: number, a: number, b?: number) => { tl.set(L(i), { autoAlpha: 1 }, a); if (b != null) tl.set(L(i), { autoAlpha: 0 }, b); };

      // 00 HERO — leaves upward, line by line
      tl.to(q('.hero__title .line'), { yPercent: -140, rotateX: 50, autoAlpha: 0, stagger: 0.03, duration: 0.2 * D, ease: 'power2.in' }, 0.03)
        .to(q('.hero__kicker, .hero__sub, .hero__cta'), { autoAlpha: 0, y: -40, stagger: 0.015, duration: 0.12 * D, ease: 'power1.in' }, 0.02)
        .to(one('.xp__columns'), { autoAlpha: 0, duration: 0.3 }, 0.05)
        .set(L(0), { autoAlpha: 0 }, 0.32);

      // 01 ORIGIN — letters rise on a wave, then collapse into the line
      show(1, 0.46, 1.32);
      tl.fromTo(t1, { yPercent: 130, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 0.16 * D, stagger: { each: 0.012, ease: 'sine.inOut' }, ease: 'power3.out' }, 0.52)
        .fromTo(q('.ch-origin .fade'), { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.12 * D, stagger: 0.03, ease: 'power2.out' }, 0.62)
        .fromTo(q('.ch-origin__axis span'), { autoAlpha: 0, y: -12 }, { autoAlpha: 1, y: 0, duration: 0.06 * D, stagger: 0.02 }, 0.78)
        .fromTo(one('.ch-origin .bignum'), { yPercent: 30 }, { yPercent: -30, duration: 0.85 }, 0.46)
        .to(t1, { scaleY: 0, duration: 0.14 * D, stagger: { each: 0.008, from: 'center' }, ease: 'power3.in' }, 1.06)
        .to(q('.ch-origin .fade, .ch-origin__axis'), { autoAlpha: 0, duration: 0.1 * D }, 1.06);

      // 02 INSTRUMENT — letters fold up like keys, the portrait opens as an octagon
      show(2, 1.46, 2.32);
      tl.fromTo(t2, { rotateX: -92, yPercent: 40, autoAlpha: 0, transformOrigin: '50% 100%' }, { rotateX: 0, yPercent: 0, autoAlpha: 1, duration: 0.16 * D, stagger: 0.01, ease: 'power3.out' }, 1.5)
        .fromTo(q('.ch-instrument .fade'), { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 0, duration: 0.12 * D, stagger: 0.035, ease: 'power2.out' }, 1.62)
        .fromTo(one('.ch-instrument__photo'), { scale: 0, rotate: -90 }, { scale: 1, rotate: 0, duration: 0.24 * D, ease: 'expo.out' }, 1.66)
        .fromTo(one('.ch-instrument__photo img'), { scale: 1.6 }, { scale: 1, duration: 0.3 * D, ease: 'power2.out' }, 1.66)
        .fromTo(one('.ch-instrument__coord'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02 }, 1.7)
        .to(one('.ch-instrument__coord'), { scrambleText: { text: 'Plan view · R 3.90 · 8 × 45.000°', chars: '0123456789·°×', speed: 0.6 }, duration: 0.2 * D }, 1.7)
        .fromTo(one('.ch-instrument .bignum'), { yPercent: 30 }, { yPercent: -30, duration: 0.85 }, 1.46)
        .to(q('.ch-instrument__text > *, .ch-instrument__coord'), { x: -90, autoAlpha: 0, duration: 0.14 * D, stagger: 0.012, ease: 'power2.in' }, 2.06);

      // 03 PORTAL — the word assembles, then the camera goes through its "O"
      show(3, 2.26, 2.88);
      const title = one('.ch-portal__title');
      const oChar = portalChars.find((c) => (c.textContent || '').toUpperCase() === 'O') ?? portalChars[4];
      const setOrigin = () => {
        gsap.set(title, { scale: 1 });
        const tr = title.getBoundingClientRect(), or = oChar.getBoundingClientRect();
        gsap.set(title, { transformOrigin: `${or.left + or.width / 2 - tr.left}px ${or.top + or.height / 2 - tr.top}px` });
      };
      setOrigin();
      tl.fromTo(portalChars, { autoAlpha: 0, z: () => gsap.utils.random(-900, 600), yPercent: () => gsap.utils.random(-160, 160), rotateY: () => gsap.utils.random(-90, 90) },
        { autoAlpha: 1, z: 0, yPercent: 0, rotateY: 0, duration: 0.2 * D, stagger: { each: 0.008, from: 'random' }, ease: 'power3.out' }, 2.28)
        .fromTo(q('.ch-portal .fade'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08 * D }, 2.4)
        .to(q('.ch-portal .fade'), { autoAlpha: 0, duration: 0.05 * D }, 2.54)
        .to(title, { scale: reduced ? 1 : 46, duration: 0.3, ease: 'power3.in' }, 2.52)
        .to(title, { autoAlpha: 0, duration: 0.06 }, 2.78);

      // 04 MUSIC — the carousel arrives with the end of the traverse
      show(4, 2.84, 4.24);
      tl.fromTo(t4, { yPercent: 120 }, { yPercent: 0, duration: 0.1 * D, stagger: 0.008, ease: 'power3.out' }, 2.86)
        .fromTo(q('.ch-music .fade'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.08 * D, stagger: 0.02 }, 2.9)
        .fromTo(one('.carousel'), { autoAlpha: 0, scale: 0.72, y: 80 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.14 * D, ease: 'power3.out' }, 2.88)
        .fromTo(one('.mq'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 2.92)
        .to(one('.carousel'), { autoAlpha: 0, scale: 1.25, duration: 0.14 * D, ease: 'power2.in' }, 4.06)
        .to(q('.ch-music__head, .mq, .ch-music__nav'), { autoAlpha: 0, y: -30, duration: 0.1 * D }, 4.06);

      // 05 PERFORMANCE — the virtual stage opens onto the real one through an octagon
      show(5, 4.28, 5.26);
      const R = Math.hypot(window.innerWidth, window.innerHeight) * 0.56;
      const oct = (r: number) => 'polygon(' + Array.from({ length: 8 }, (_, k) => {
        const a = Math.PI / 8 + (k * Math.PI) / 4;
        return `calc(50% + ${(Math.sin(a) * r).toFixed(1)}px) calc(54% + ${(-Math.cos(a) * r).toFixed(1)}px)`;
      }).join(', ') + ')';
      tl.fromTo(t5, { yPercent: 120 }, { yPercent: 0, duration: 0.12 * D, stagger: 0.007, ease: 'power3.out' }, 4.32)
        .fromTo(q('.ch-perf__list li'), { autoAlpha: 0, x: -50 }, { autoAlpha: 1, x: 0, duration: 0.1 * D, stagger: 0.025, ease: 'power2.out' }, 4.42)
        .fromTo(q('.ch-perf__list li .rule'), { scaleX: 0 }, { scaleX: 1, duration: 0.12 * D, stagger: 0.025 }, 4.42)
        .fromTo(one('.xp__match'), { clipPath: oct(0), autoAlpha: 1 }, { clipPath: oct(R), duration: 0.2, ease: 'power2.inOut' }, 4.76)
        .fromTo(one('.xp__match img'), { scale: 1.35 }, { scale: 1, duration: 0.5, ease: 'power1.out' }, 4.76)
        .fromTo(one('.ch-perf__caption'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02 }, 4.9)
        .to(one('.ch-perf__caption b'), { scrambleText: { text: 'OTTAGON live · Dreamstate Europe · 12 April 2025', chars: 'upperCase', speed: 0.5 }, duration: 0.1 * D }, 4.9)
        .to(one('.xp__match'), { autoAlpha: 0, duration: 0.16 }, 5.06)
        .to(q('.ch-perf__text > *, .ch-perf__caption'), { autoAlpha: 0, y: -40, duration: 0.12 * D, stagger: 0.01 }, 5.05);

      // 06 CREATION — the panel unfolds
      show(6, 5.4, 6.26);
      tl.fromTo(one('.ch-studio__panel'), { clipPath: 'inset(0% 0% 100% 0%)', x: 60 }, { clipPath: 'inset(0% 0% 0% 0%)', x: 0, duration: 0.22 * D, ease: 'power3.out' }, 5.44)
        .fromTo(t6, { yPercent: 120 }, { yPercent: 0, duration: 0.1 * D, stagger: 0.008, ease: 'power3.out' }, 5.5)
        .fromTo(q('.ch-studio .comp'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.08 * D, stagger: 0.014 }, 5.56)
        .to(one('.ch-studio__panel'), { x: 90, autoAlpha: 0, duration: 0.14 * D, ease: 'power2.in' }, 6.05);

      // 07 WORLD — numbers count, rows draw
      show(7, 6.5, 7.3);
      tl.fromTo(t7, { yPercent: 120 }, { yPercent: 0, duration: 0.1 * D, stagger: 0.008, ease: 'power3.out' }, 6.56)
        .fromTo(q('.ch-world .count b'), { textContent: 0 }, { textContent: (i: number, t: HTMLElement) => Number(t.dataset.to), snap: { textContent: 1 }, duration: 0.2 * D, stagger: 0.03 }, 6.6)
        .fromTo(q('.ch-world .fade'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.08 * D, stagger: 0.02 }, 6.6)
        .fromTo(q('.tourlist li'), { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.1 * D, stagger: 0.022, ease: 'power2.out' }, 6.66)
        .to(q('.ch-world__text > *'), { autoAlpha: 0, x: -60, duration: 0.12 * D, stagger: 0.008, ease: 'power2.in' }, 7.06);

      // 08 INFINITY — the letters grow back out of the line
      show(8, 7.56);
      tl.fromTo(t8, { scaleY: 0 }, { scaleY: 1, duration: 0.14 * D, stagger: { each: 0.008, from: 'center' }, ease: 'power3.out' }, 7.62)
        .fromTo(q('.ch-inf .fade'), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.1 * D, stagger: 0.03 }, 7.72)
        .fromTo(one('.ch-inf .hair'), { scaleX: 0 }, { scaleX: 1, duration: 0.3, ease: 'power2.inOut' }, 7.6);

      tl.set({}, {}, 8.001);

      // —— carousel: positions from a continuous focus index
      const cards = q('.rel');
      const mq = one('.mq__track');
      const layoutCarousel = (focus: number, skew: number) => {
        const w = cards[0]?.offsetWidth ?? 300;
        const gap = w * (window.innerWidth < 720 ? 0.86 : 0.78);
        for (let k = 0; k < cards.length; k++) {
          const d = k - focus, ad = Math.abs(d);
          const sgn = Math.sign(d);
          const x = sgn * (Math.min(ad, 1) * gap + Math.max(0, ad - 1) * gap * 0.62);
          const c = cards[k];
          c.style.transform = `translate3d(${x.toFixed(1)}px, ${(Math.min(ad, 1) * 26).toFixed(1)}px, ${(-Math.min(ad, 3) * 240).toFixed(0)}px) rotateY(${(-clamp(d, -1.4, 1.4) * 34).toFixed(2)}deg)`;
          c.style.opacity = String(clamp(2.7 - ad));
          c.style.zIndex = String(100 - Math.round(ad * 10));
          c.style.setProperty('--near', String(clamp(1 - ad * 1.6)));
          c.style.pointerEvents = ad < 2.6 ? 'auto' : 'none';
        }
        mq.style.transform = `translate3d(${(-focus * 22 - 4).toFixed(2)}vw, 0, 0) skewX(${(skew * -14).toFixed(2)}deg)`;
      };

      // —— cues: things that happen once when the playhead crosses a point
      const cues: { at: number; up?: () => void; down?: () => void }[] = [
        { at: 0.3, up: () => audio?.sfx.whoosh(0.8, false) },
        { at: 1.5, up: () => audio?.sfx.whoosh(0.9, true) },
        { at: 2.42, up: () => audio?.sfx.riser(1.5) },
        { at: 2.76, up: () => { audio?.sfx.impact(1); scene.current?.pulse(0.55); }, down: () => { audio?.sfx.whoosh(1, false); scene.current?.pulse(0.3); } },
        { at: 4.72, up: () => audio?.sfx.riser(0.9) },
        { at: 4.86, up: () => { audio?.sfx.impact(0.9); scene.current?.pulse(0.4); } },
        { at: 6.5, up: () => audio?.sfx.whoosh(1.1, true) },
        { at: 7.6, up: () => audio?.sfx.whoosh(1.4, false) },
      ];

      // —— ticker: one clock for scene, timeline, carousel, sound
      let pRaw = 0, pS = 0, prev = 0, lastY = window.scrollY, vel = 0, settle = 0, lastActive = -1;
      measure();
      pRaw = pS = prev = pFromY(window.scrollY);
      const tick = (_t: number, dms: number) => {
        const dt = Math.min(0.05, dms / 1000);
        const y = window.scrollY;
        pRaw = pFromY(y);
        pS = reduced ? pRaw : damp(pS, pRaw, 7, dt);
        if (Math.abs(pS - pRaw) < 0.0004) pS = pRaw;
        const speed = Math.abs(y - lastY) / Math.max(dt, 0.001) / 2600;
        lastY = y;
        vel = damp(vel, Math.min(1, speed), 6, dt);
        scene.current?.setPlayhead(pS);
        tl.time(Math.min(8, pS));
        el.style.setProperty('--p', pS.toFixed(4));
        // carousel
        const focus = clamp(pS - 3, 0, 1) * (N_REL - 1);
        if (pS > 2.7 && pS < 4.4) layoutCarousel(focus, (scrollState.velocity || 0) / 120);
        const k = Math.round(focus);
        if (k !== lastActive && pS > 2.9 && pS < 4.1) {
          if (lastActive >= 0) audio?.sfx.toggle(k > lastActive);
          lastActive = k; activeRef.current = k; setActive(k);
        }
        // cues
        for (const c of cues) {
          if (prev < c.at && pS >= c.at) c.up?.();
          else if (prev >= c.at && pS < c.at) c.down?.();
        }
        prev = pS;
        // chapter index, mix, chime
        let ch = 0;
        for (const t of TAKEOVER) if (pS >= t) ch++;
        if (ch !== chapterRef.current) {
          chapterRef.current = ch; setChapter(ch); applyMix(ch);
          if (ch > 0) audio?.sfx.chapter(ch);
        }
        audio?.setScroll(vel);
        // snap: when the scroll rests inside the music chapter, settle on the nearest release
        if (pRaw > 3.02 && pRaw < 3.98 && speed < 0.002) {
          settle += dt;
          if (settle > 0.22) {
            const target = yFromP(3 + Math.round((pRaw - 3) * (N_REL - 1)) / (N_REL - 1));
            if (Math.abs(target - y) > 3) scrollToY(target, { duration: 0.7 });
            settle = -1;
          }
        } else if (speed >= 0.002) settle = 0;
      };
      gsap.ticker.add(tick);

      api.current.goTo = (ch) => scrollToY(ch === 0 ? 0 : yFromP(ch), { duration: 2 });
      api.current.goRelease = (k) => scrollToY(yFromP(3 + clamp(k, 0, N_REL - 1) / (N_REL - 1)), { duration: 0.9 });

      const st = ScrollTrigger.create({ trigger: el, start: 0, end: 'max', onRefresh: () => { measure(); setOrigin(); } });
      const footer = document.querySelector('.footer');
      const stFoot = footer ? ScrollTrigger.create({ trigger: footer, start: 'top 92%', onToggle: (s) => el.classList.toggle('at-footer', s.isActive) }) : null;

      // swipe / drag on the carousel
      const obs = Observer.create({
        target: one('.carousel'), type: 'touch,pointer', dragMinimum: 40, tolerance: 40, lockAxis: true,
        onLeft: () => api.current.goRelease(activeRef.current + 1),
        onRight: () => api.current.goRelease(activeRef.current - 1),
      });
      const onKey = (e: KeyboardEvent) => {
        if (chapterRef.current !== 4) return;
        if (e.key === 'ArrowRight') api.current.goRelease(activeRef.current + 1);
        if (e.key === 'ArrowLeft') api.current.goRelease(activeRef.current - 1);
      };
      window.addEventListener('keydown', onKey);

      // —— hero entrance, when the curtain opens
      const intro = () => {
        scene.current?.start();
        if (reduced) return;
        gsap.timeline({ delay: 0.25 })
          .from(heroChars.flat(), { yPercent: 118, rotate: 5, duration: 1.3, ease: 'expo.out', stagger: 0.03 })
          .from(q('.xp__columns span'), { scaleY: 0, transformOrigin: '50% 0%', duration: 1.4, ease: 'expo.out', stagger: 0.03 }, 0)
          .from(q('.hero__kicker span'), { autoAlpha: 0, x: -16, duration: 0.9, stagger: 0.1, ease: 'expo.out' }, 0.25)
          .to(one('.hero__coord'), { scrambleText: { text: 'The Sound Architect · 42.60°N 11.95°E', chars: '0123456789°.NE', speed: 0.5 }, duration: 1.2 }, 0.3)
          .from(one('.hero__sub'), { autoAlpha: 0, y: 26, duration: 1.1, ease: 'expo.out' }, 0.7)
          .from(q('.hero__cta > *'), { autoAlpha: 0, y: 26, duration: 1, stagger: 0.1, ease: 'expo.out' }, 0.85)
          .from(q('.xp__bar > *'), { autoAlpha: 0, y: 20, duration: 0.9, stagger: 0.08, ease: 'expo.out' }, 1);
      };
      const off = bus.entered ? (intro(), () => {}) : bus.on('entered', intro);

      // —— magnetic buttons
      const mags = q('.magnetic');
      const magOff = mags.map((m) => {
        const mx = gsap.quickTo(m, 'x', { duration: 0.5, ease: 'power3.out' }), my = gsap.quickTo(m, 'y', { duration: 0.5, ease: 'power3.out' });
        const mv = (e: PointerEvent) => { const r = m.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * 0.28); my((e.clientY - r.top - r.height / 2) * 0.4); };
        const lv = () => { mx(0); my(0); };
        m.addEventListener('pointermove', mv); m.addEventListener('pointerleave', lv);
        return () => { m.removeEventListener('pointermove', mv); m.removeEventListener('pointerleave', lv); };
      });

      return () => {
        gsap.ticker.remove(tick); st.kill(); stFoot?.kill(); obs.kill(); off();
        window.removeEventListener('keydown', onKey); magOff.forEach((f) => f());
      };
    }, el);

    const onResize = () => ScrollTrigger.refresh();
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('resize', onResize); ctx.revert(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // pointer → camera parallax + light
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      scene.current?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const onParams = (p: ArchParams) => {
    setParams(p);
    scene.current?.setArchitecture(p);
    audio?.setSeed(p.seed);
    if (chapterRef.current === 6) audio?.setLevels(p.on.map((_, i) => weight(p, i)));
  };

  const enter = async () => {
    if (audio && !audio.playing) { applyMix(1); await audio.start().catch(() => undefined); }
    api.current.goTo(1);
  };

  const shareHref = `/studio?a=${encodeParams(params).a}&s=${params.seed}`;
  const noGL = caps && !caps.webgl;
  const rel = RELEASES[active];

  return (
    <div ref={root} className={`xp${noGL ? ' xp--nogl' : ''}`}>
      {/* —— persistent world —— */}
      <div className="xp__stage" aria-hidden>
        <canvas ref={canvas} className="xp__canvas" />
        <div className="xp__columns">{Array.from({ length: 12 }, (_, i) => <span key={i} />)}</div>
        {noGL && (
          <>
            <div className="xp__heroPhoto oct">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/official/ottagon-dreamstate-stage.webp" alt="" width={1280} height={505} />
            </div>
            <OctagonFallback />
          </>
        )}
        <div className="xp__match">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/official/ottagon-dreamstate-stage.webp" alt="" width={1280} height={505} />
        </div>
        <div ref={labelsRef} className="xp__labels">
          {places.map((p) => (
            <div key={p.label + p.sub} className={`maplabel maplabel--${p.kind}`}><b>{p.label}</b><span>{p.sub}</span></div>
          ))}
        </div>
      </div>

      <main id="main" className="xp__content">
        {/* —— 00 HERO —— */}
        <section className="chapter hero" data-ch="0" style={{ height: `${SECTION_VH[0]}svh` }} aria-labelledby="hero-title">
          <div className="layer hero__inner" data-layer="0">
            <p className="hero__kicker mono"><span>01—08</span><span className="dim hero__coord">The Sound Architect · 42.60°N 11.95°E</span></p>
            <h1 id="hero-title" className="hero__title">
              <span className="mask"><span className="line">The Sound</span></span>
              <span className="mask"><span className="line hero__overlap">Architect.</span></span>
            </h1>
            <p className="hero__sub">Beyond the music.<br />Inside the experience.</p>
            <div className="hero__cta">
              <button className="btn magnetic" onClick={enter} data-cursor="Enter">Enter the sound <span className="arrow" aria-hidden>→</span></button>
              <Link className="link mono dim" href="/ottagon">OTTAGON — Eight</Link>
            </div>
          </div>
        </section>

        {/* —— 01 ORIGIN —— */}
        <section className="chapter ch-origin" data-ch="1" style={{ height: `${SECTION_VH[1]}svh` }} aria-labelledby="ch1">
          <div className="layer" data-layer="1">
            <span className="bignum" aria-hidden>01</span>
            <div className="ch-origin__text">
              <p className="mono fade"><span className="ch-n">01</span> / 08</p>
              <h2 id="ch1" className="mask">The Origin</h2>
              <p className="lead fade">A frequency becomes a line.<br />The line becomes eight.</p>
            </div>
            <p className="ch-origin__axis mono dim" aria-hidden>{[0, 45, 90, 135, 180, 225, 270, 315].map((d) => <span key={d}>{d}°</span>)}</p>
          </div>
        </section>

        {/* —— 02 INSTRUMENT —— */}
        <section className="chapter ch-instrument" data-ch="2" style={{ height: `${SECTION_VH[2]}svh` }} aria-labelledby="ch2">
          <div className="layer" data-layer="2">
            <span className="bignum" aria-hidden>02</span>
            <div className="ch-instrument__text">
              <p className="mono fade"><span className="ch-n">02</span> / 08</p>
              <h2 id="ch2" className="persp">The Instrument</h2>
              <p className="lead fade">Eight keyboards, eight sides, one performer in the centre.</p>
              <div className="ch-instrument__who">
                <figure className="ch-instrument__photo oct">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/assets/official/portrait-horizons-studio.webp" alt="Giuseppe Ottaviani in his studio" width={720} height={720} />
                </figure>
                <blockquote className="quote fade">
                  <p>“{QUOTE_NOT_A_DJ.text}”</p>
                  <cite className="mono-s dim">{QUOTE_NOT_A_DJ.source}</cite>
                </blockquote>
              </div>
            </div>
            <p className="ch-instrument__coord mono dim" aria-hidden>Plan view · R 3.90 · 8 × 45.000°</p>
          </div>
        </section>

        {/* —— 03 PORTAL —— */}
        <section className="chapter ch-portal" data-ch="3" style={{ height: `${SECTION_VH[3]}svh` }} aria-labelledby="ch3">
          <div className="layer" data-layer="3">
            <p className="mono ch-portal__n fade"><span className="ch-n">03</span> / 08</p>
            <h2 id="ch3" className="ch-portal__title" aria-label="The Portal"><span>The</span><span>Portal</span></h2>
            <p className="ch-portal__sub mono dim fade">Rotation 90.000° · instrument → threshold · keep scrolling</p>
          </div>
        </section>

        {/* —— 04 MUSIC —— */}
        <section className="chapter ch-music" data-ch="4" style={{ height: `${SECTION_VH[4]}svh` }} aria-labelledby="ch4">
          <div className="layer" data-layer="4">
            <div className="mq" aria-hidden><div className="mq__track">{RELEASES.map((r) => <span key={r.id}>{r.title}</span>)}</div></div>
            <div className="ch-music__head">
              <p className="mono fade"><span className="ch-n">04</span> / 08</p>
              <h2 id="ch4" className="mask">The Music</h2>
              <Link href="/discography" className="link mono fade">Archive view — 116 releases →</Link>
            </div>
            <ol className="carousel" aria-label="Selected releases">
              {RELEASES.map((r, i) => (
                <li key={r.id} className="rel" data-active={i === active} style={{ ['--tone' as string]: r.identity.tone }}>
                  <a
                    href={r.href}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor={i === active ? 'Listen' : i > active ? 'Next' : 'Prev'}
                    aria-label={`${r.artist} — ${r.title}${i === active ? ': listen' : ''}`}
                    onClick={(e) => { if (i !== activeRef.current) { e.preventDefault(); api.current.goRelease(i); } }}
                  >
                    <span className="rel__art oct">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={r.art} alt="" width={400} height={400} draggable={false} />
                    </span>
                  </a>
                </li>
              ))}
            </ol>
            <div className="ch-music__info" aria-live="polite">
              <p className="mono-s dim">{String(active + 1).padStart(2, '0')} / {String(N_REL).padStart(2, '0')} · {rel.kind}{rel.year ? ` · ${rel.year}` : ''}{rel.label ? ` · ${rel.label}` : ''}</p>
              <p className="ch-music__title" key={rel.id}>{rel.title}</p>
              <p className="ch-music__artist">{rel.artist}</p>
              {rel.note && <p className="ch-music__note">“{rel.note}” <span className="mono-s dim">{rel.noteSource}</span></p>}
              <a className="btn" href={rel.href} target="_blank" rel="noreferrer">Listen <span className="arrow" aria-hidden>↗</span></a>
            </div>
            <div className="ch-music__nav">
              <button className="mono" onClick={() => api.current.goRelease(active - 1)} disabled={active === 0} aria-label="Previous release">← Prev</button>
              <span className="ch-music__dots" aria-hidden>{RELEASES.map((r, i) => <i key={r.id} data-on={i === active} />)}</span>
              <button className="mono" onClick={() => api.current.goRelease(active + 1)} disabled={active === N_REL - 1} aria-label="Next release">Next →</button>
            </div>
          </div>
        </section>

        {/* —— 05 PERFORMANCE —— */}
        <section className="chapter ch-perf" data-ch="5" style={{ height: `${SECTION_VH[5]}svh` }} aria-labelledby="ch5">
          <div className="layer" data-layer="5">
            <div className="ch-perf__text">
              <p className="mono"><span className="ch-n">05</span> / 08</p>
              <h2 id="ch5" className="mask">The Performance</h2>
              <ul className="ch-perf__list">
                {LIVE_PROJECTS.map((l) => (
                  <li key={l.id}><span className="rule" /><span className="mono-s dim">{l.years}</span><Link href={`/live#${l.id}`} data-cursor="Open">{l.name}</Link></li>
                ))}
              </ul>
            </div>
            <p className="ch-perf__caption mono"><b>OTTAGON live · Dreamstate Europe · 12 April 2025</b> <span className="dim">— official photograph</span></p>
          </div>
        </section>

        {/* —— 06 CREATION —— */}
        <section className="chapter ch-studio" data-ch="6" style={{ height: `${SECTION_VH[6]}svh` }} aria-labelledby="ch6">
          <div className="layer" data-layer="6">
            <div className="ch-studio__panel">
              <p className="mono"><span className="ch-n">06</span> / 08</p>
              <h2 id="ch6" className="mask">The Creation</h2>
              <p className="small dim">Eight components build an architecture. Switch them on, set their intensity, listen.</p>
              <StudioPanel params={params} onChange={onParams} compact idPrefix="home" />
              <div className="ch-studio__actions">
                <Link className="btn btn--ghost" href={shareHref} data-cursor="Open">Open the Studio <span className="arrow" aria-hidden>→</span></Link>
                <span className="mono-s dim">Seed {params.seed} · demo sound, not a release</span>
              </div>
            </div>
          </div>
        </section>

        {/* —— 07 WORLD —— */}
        <section className="chapter ch-world" data-ch="7" style={{ height: `${SECTION_VH[7]}svh` }} aria-labelledby="ch7">
          <div className="layer" data-layer="7">
            <div className="ch-world__text">
              <p className="mono"><span className="ch-n">07</span> / 08</p>
              <h2 id="ch7" className="mask">The World</h2>
              <p className="counts">
                <span className="count"><b data-to={TOUR.length}>{TOUR.length}</b><i className="mono-s dim">dates · autumn 2026</i></span>
                <span className="count"><b data-to={countries}>{countries}</b><i className="mono-s dim">countries</i></span>
                <span className="count"><b data-to={STAGES.length}>{STAGES.length}</b><i className="mono-s dim">stages on film</i></span>
              </p>
              <ol className="tourlist">
                {TOUR.map((t) => (
                  <li key={t.date} data-past={isPast(t.date)}>
                    <span className="mono-s">{fmtDate(t.date)}</span>
                    <span className="tourlist__city">{t.city}</span>
                    <span className="tourlist__event dim">{t.event} · {t.country}</span>
                  </li>
                ))}
              </ol>
              <p className="mono-s dim fade">{TOUR_SOURCE.label}. Projection centred on {WORLD_CENTRE.name}; rings at 1,000 · 4,000 · 9,000 · 16,000 km.</p>
              <p className="fade ch-world__links"><a className="btn" href={TOUR_SOURCE.upcoming} target="_blank" rel="noreferrer" data-cursor="Tickets">Upcoming dates <span className="arrow" aria-hidden>↗</span></a><Link href="/tour" className="link mono">Tour page →</Link></p>
            </div>
          </div>
        </section>

        {/* —— 08 INFINITY —— */}
        <section className="chapter ch-inf" data-ch="8" style={{ height: `${SECTION_VH[8]}svh` }} aria-labelledby="ch8">
          <div className="layer" data-layer="8">
            <div className="ch-inf__grid">
              <div>
                <p className="mono fade"><span className="ch-n">08</span> / 08</p>
                <h2 id="ch8">The Infinity</h2>
                <p className="lead dim fade">Everything returns to one frequency.</p>
              </div>
              <span className="hair" aria-hidden />
              <dl className="contacts">
                <div className="fade"><dt className="mono-s dim">{CONTACTS.bookings.title}</dt><dd><a className="link" href={`mailto:${CONTACTS.bookings.email}`}>{CONTACTS.bookings.email}</a><span className="dim"> · {CONTACTS.bookings.agency}</span></dd></div>
                <div className="fade"><dt className="mono-s dim">{CONTACTS.management.title}</dt><dd><a className="link" href={`mailto:${CONTACTS.management.email}`}>{CONTACTS.management.email}</a></dd></div>
                <div className="fade"><dt className="mono-s dim">Music</dt><dd><Link className="link" href="/discography">Discography</Link> · <a className="link" href="https://open.spotify.com/artist/5B9q1NRokzWYB7nSgnlHyv" target="_blank" rel="noreferrer">Spotify</a></dd></div>
                <div className="fade"><dt className="mono-s dim">Learn</dt><dd><Link className="link" href="/masterclass">Producer Masterclass</Link></dd></div>
              </dl>
              <button className="btn btn--ghost ch-inf__back fade magnetic" onClick={() => api.current.goTo(0)} data-cursor="Again">Back to the origin <span className="arrow" aria-hidden>↺</span></button>
            </div>
          </div>
        </section>
      </main>

      {/* —— bottom bar: sound · chapter · index · progress —— */}
      <div className="xp__bar">
        <SoundToggle onToggle={(on) => on && applyMix(chapterRef.current)} />
        <p className="xp__hint mono dim" aria-live="polite">{chapter === 0 ? 'Scroll to explore' : `${CHAPTERS[chapter - 1].n} — ${CHAPTERS[chapter - 1].title}`}</p>
        <nav className="xp__chapters" aria-label="Chapters">
          {CHAPTERS.map((c, i) => (
            <button key={c.id} className="mono" aria-current={chapter === i + 1 ? 'step' : undefined} onClick={() => api.current.goTo(i + 1)} aria-label={`Chapter ${c.n}: ${c.title}`} data-cursor={c.title}>{c.n}</button>
          ))}
        </nav>
        <span className="xp__progress" aria-hidden />
      </div>
    </div>
  );
}
