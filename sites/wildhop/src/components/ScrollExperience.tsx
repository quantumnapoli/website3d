'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DURATION, detectQuality, fx, pointer, stage as stageState, type Quality } from '@/lib/fx';
import { FLAVOURS } from '@/lib/flavours';
import { buildSceneTimeline } from '@/lib/timeline';
import { TypographyBack, TypographyFront, buildTypeTimeline } from './TypographyOverlay';

// La scena WebGL si carica solo nel browser.
const Scene = dynamic(() => import('./Scene'), { ssr: false });

declare global {
  interface Window {
    /** Strumenti di regia per catture e registrazioni (non usati dall'esperienza). */
    __wildhop?: {
      seek: (progress: number) => void;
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
 * Regia dello scroll: una sola timeline GSAP, fatta avanzare da ScrollTrigger con scrub.
 * Nessun timer e nessuna animazione autonoma: scorrendo indietro tutto si inverte,
 * fermandosi la scena resta dov'è.
 */
export function ScrollExperience() {
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const stripes = useRef<(HTMLDivElement | null)[]>([]);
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

      // misure del palco: la fascia finale è più alta sugli schermi verticali
      const el = stage.current!;
      let w = el.clientWidth;
      let h = el.clientHeight;
      const measure = () => {
        w = el.clientWidth;
        h = el.clientHeight;
        stageState.aspect = w / h;
        stageState.bandTop = w / h < 0.8 ? 0.7 : 0.76;
        el.style.setProperty('--band-top', String(stageState.bandTop));
      };
      measure();
      window.addEventListener('resize', measure);

      // sfondo piatto: ogni colore si allarga a cerchio dal punto in cui la lattina tocca terra,
      // nel finale ogni lattina accende la propria striscia. Si scrive nel DOM solo quando cambia qualcosa.
      const shown: string[] = [];
      const grown: number[] = [];
      let lastPct = -1;
      const paint = () => {
        const progress = tl.progress();
        if (bar.current) bar.current.style.transform = `scaleX(${progress.toFixed(4)})`;
        const pct = Math.round(progress * 100);
        if (pct !== lastPct) {
          lastPct = pct;
          track.current?.setAttribute('aria-valuenow', String(pct));
        }
        for (let i = 0; i < FLAVOURS.length; i++) {
          const c = fx.cans[i];
          const layer = layers.current[i];
          if (layer) {
            let clip: string;
            if (c.flood <= 0.0005) clip = 'circle(0px at 50% 50%)';
            else if (c.flood >= 0.9995) clip = 'none';
            else {
              const ox = stageState.origins[i].x * w;
              const oy = stageState.origins[i].y * h;
              const r = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy)) * c.flood;
              clip = `circle(${r.toFixed(1)}px at ${ox.toFixed(1)}px ${oy.toFixed(1)}px)`;
            }
            if (clip !== shown[i]) {
              shown[i] = clip;
              layer.style.clipPath = clip;
            }
          }
          const stripe = stripes.current[i];
          if (stripe && c.stripe !== grown[i]) {
            grown[i] = c.stripe;
            stripe.style.transform = `scaleY(${c.stripe.toFixed(4)})`;
          }
        }
      };
      gsap.ticker.add(paint);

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
        play,
        fx,
      };
      if (params.has('rec')) gsap.delayedCall(1.2, () => play(Number(params.get('rec')) || DURATION));

      return () => {
        gsap.ticker.remove(paint);
        window.removeEventListener('resize', measure);
        window.removeEventListener('keydown', key);
        delete window.__wildhop;
      };
    }, stage);
    return () => ctx.revert();
  }, [webgl]);

  return (
    <div ref={wrap} className="relative" style={{ height: webgl ? '860vh' : '100vh' }}>
      <div ref={stage} className="stage" data-webgl={webgl} data-ready={ready}>
        {/* sfondo piatto a colori: quattro allagamenti a cerchio e quattro strisce per il finale */}
        <div className="bg" aria-hidden="true">
          {FLAVOURS.map((f, i) => (
            <div
              key={f.id}
              ref={(n) => {
                layers.current[i] = n;
              }}
              className="bg__layer"
              style={{ background: f.color }}
            />
          ))}
          <div className="bg__stripes">
            {FLAVOURS.map((f, i) => (
              <div
                key={f.id}
                ref={(n) => {
                  stripes.current[i] = n;
                }}
                className="bg__stripe"
                style={{ background: f.color }}
              />
            ))}
          </div>
        </div>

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
