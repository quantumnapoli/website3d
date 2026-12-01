'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DURATION, ambient, detectQuality, fx, pointer, type Quality } from '@/lib/fx';
import { SCENES, buildSceneTimeline } from '@/lib/timeline';
import { TypographyBack, TypographyFront, buildTypeTimeline } from './TypographyOverlay';

// La scena WebGL si carica solo nel browser.
const Scene = dynamic(() => import('./Scene'), { ssr: false });

declare global {
  interface Window {
    /** Strumenti di regia per catture e registrazioni (non usati dall'esperienza). */
    __wildhop?: {
      seek: (progress: number) => void;
      freeze: (time: number) => void;
      play: (seconds?: number) => void;
      fx: typeof fx;
    };
  }
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Regia dello scroll: una sola timeline GSAP normalizzata, fatta avanzare da ScrollTrigger con scrub.
 * Nessun timer e nessuna animazione autonoma sulle trasformazioni principali: scorrendo indietro
 * tutto si inverte, fermandosi la scena resta dov'è.
 */
export function ScrollExperience() {
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const sceneLabel = useRef<HTMLSpanElement>(null);
  const hint = useRef<HTMLSpanElement>(null);
  const [quality, setQuality] = useState<Quality | null>(null);
  const [webgl, setWebgl] = useState(true);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    const ok = hasWebGL();
    setWebgl(ok);
    setQuality(detectQuality());
    if (!ok) setReady(true);
  }, []);

  // puntatore: alimenta parallasse, magnete delle particelle, luce e inclinazione della lattina
  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      pointer.active = true;
    };
    const leave = () => {
      pointer.x = 0;
      pointer.y = 0;
      pointer.active = false;
    };
    // su touch il dito alimenta la parallasse mentre scorre e la rilascia quando si stacca
    const up = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') leave();
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up, { passive: true });
    window.addEventListener('pointercancel', up, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);

  useEffect(() => {
    if (!stage.current || !wrap.current) return;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    const params = new URLSearchParams(window.location.search);
    const capture = params.has('capture');

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
      buildSceneTimeline(tl);
      buildTypeTimeline(tl, stage.current!);

      let last = -1;
      let lastPct = -1;
      const hud = () => {
        const time = tl.time();
        const progress = tl.progress();
        if (bar.current) bar.current.style.transform = `scaleX(${progress.toFixed(4)})`;
        const pct = Math.round(progress * 100);
        if (pct !== lastPct) {
          lastPct = pct;
          track.current?.setAttribute('aria-valuenow', String(pct));
        }
        const i = Math.min(SCENES.length - 1, Math.floor(time / (DURATION / SCENES.length)));
        if (i !== last && sceneLabel.current) {
          last = i;
          sceneLabel.current.innerHTML = `<b>${SCENES[i].id} / 06</b>${SCENES[i].name}`;
        }
        if (hint.current) hint.current.style.opacity = String(Math.max(0, 1 - time * 4));
      };
      gsap.ticker.add(hud);

      let st: ScrollTrigger | null = null;
      if (!webgl) {
        tl.progress(1); // senza WebGL resta il key visual finale, leggibile
      } else if (!capture) {
        st = ScrollTrigger.create({
          trigger: wrap.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.7,
          animation: tl,
        });
      }

      // scorrimento automatico per registrare la demo (tasto R oppure ?rec=12): simula lo scroll, non lo sostituisce
      const play = (seconds = DURATION) => {
        const o = { y: 0 };
        window.scrollTo(0, 0);
        gsap.to(o, {
          y: ScrollTrigger.maxScroll(window),
          duration: seconds,
          delay: 0.8,
          ease: 'none',
          onUpdate: () => window.scrollTo(0, o.y),
        });
      };
      const key = (e: KeyboardEvent) => {
        if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && !e.altKey) play();
      };
      window.addEventListener('keydown', key);
      window.__wildhop = {
        seek: (p) => {
          st?.kill();
          st = null;
          tl.progress(p);
        },
        freeze: (time) => {
          ambient.frozen = true;
          ambient.time = time;
        },
        play,
        fx,
      };
      if (params.has('rec')) gsap.delayedCall(1.2, () => play(Number(params.get('rec')) || DURATION));

      return () => {
        gsap.ticker.remove(hud);
        window.removeEventListener('keydown', key);
        delete window.__wildhop;
      };
    }, stage);
    return () => ctx.revert();
  }, [webgl]);

  return (
    <div ref={wrap} className="relative" style={{ height: webgl ? '720vh' : '100vh' }}>
      <div ref={stage} className="stage" data-webgl={webgl} data-ready={ready}>
        <TypographyBack />
        {quality && webgl && <Scene quality={quality} onReady={onReady} />}
        <TypographyFront />

        <div className="hud">
          <div className="hud__top">
            <span className="hud__brand">
              WILD HOP<sup>®</sup>
            </span>
            <span className="hud__meta">CRAFT BEER / EST. 2026</span>
          </div>
          <div className="hud__bottom">
            <div className="hud__row">
              <span ref={sceneLabel} className="hud__scene">
                <b>01 / 06</b>THE SPARK
              </span>
              <span ref={hint} className="hud__hint">
                Scroll to break it ↓
              </span>
            </div>
            <div ref={track} className="hud__track" role="progressbar" aria-label="Scroll progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
              <div ref={bar} className="hud__bar" />
            </div>
          </div>
        </div>

        <div className="loader" data-done={ready} aria-hidden={ready}>
          <div className="loader__line" />
        </div>
      </div>
    </div>
  );
}
