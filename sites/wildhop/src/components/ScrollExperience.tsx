'use client';

import { Fragment, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DURATION, detectQuality, fx, pointer, stage as stageState, type Quality } from '@/lib/fx';
import { FLAVOURS } from '@/lib/flavours';
import { updateChoreo, wipes } from '@/lib/choreo';
import { sheetFx } from '@/lib/sheet';
import { buildSceneTimeline } from '@/lib/timeline';
import { hero } from '@/lib/hero';
import { HeroGhost } from './HeroGhost';
import { TypographyBack, TypographyFront, buildTypeTimeline } from './TypographyOverlay';

// La scena WebGL si carica solo nel browser, e il suo codice parte subito: il download comincia mentre
// la pagina si avvia, non dopo il primo render.
const loadScene = () => import('./Scene');
if (typeof window !== 'undefined') void loadScene();
const Scene = lazy(loadScene);

declare global {
  interface Window {
    /** Strumenti di regia per catture e registrazioni (non usati dall'esperienza). */
    __wildhop?: {
      seek: (progress: number) => void;
      play: (seconds?: number) => void;
      fx: typeof fx;
      wipes: typeof wipes;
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
type Props = {
  onShots: (urls: string[]) => void;
  /** il palco è pronto (con o senza WebGL) */
  onStage: (webgl: boolean) => void;
  /** la scheda prodotto copre la pagina: il rendering del palco si ferma */
  paused: boolean;
};

export function ScrollExperience({ onShots, onStage, paused }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const stripes = useRef<(HTMLDivElement | null)[]>([]);
  const splash = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(true);
  const live = useRef(true);
  const [quality, setQuality] = useState<Quality | null>(null);
  const [webgl, setWebgl] = useState(true);
  const [ready, setReady] = useState(false);
  // passi del caricamento: 0 solo HTML, 1 pagina avviata, 2 motore 3D, 3 etichette, 4 shader (pronto)
  const [step, setStep] = useState(0);
  const onProgress = useCallback((n: number) => setStep((s) => Math.max(s, n)), []);
  const onReady = useCallback(() => {
    setStep(4);
    setReady(true);
  }, []);

  useEffect(() => {
    const ok = hasWebGL();
    setWebgl(ok);
    setQuality(detectQuality());
    setStep(1);
    if (!ok) setReady(true);
  }, []);
  useEffect(() => {
    if (ready) onStage(webgl);
    // l'animazione della vista dall'alto parte quando le lattine vere compaiono
    hero.live = ready && webgl;
    hero.time = 0;
  }, [ready, webgl, onStage]);

  // puntatore: alimenta parallasse, luce e inclinazione della lattina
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
    // su touch basta appoggiare il dito: la lampada della vista dall'alto va lì
    window.addEventListener('pointerdown', move, { passive: true });
    window.addEventListener('pointerup', up, { passive: true });
    window.addEventListener('pointercancel', up, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);

  // il palco resta agganciato per tutta l'esperienza, poi scorre via: fuori schermo il rendering si ferma
  useEffect(() => {
    if (!stage.current) return;
    // margine: il rendering riparte un po' prima che il palco rientri in vista
    const io = new IntersectionObserver(
      ([e]) => {
        live.current = e.isIntersecting;
        setActive(e.isIntersecting);
      },
      { rootMargin: '30% 0px' },
    );
    io.observe(stage.current);
    return () => io.disconnect();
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
      // da qui la timeline governa i testi: prima di questo momento resta visibile solo l'apertura
      stage.current!.dataset.armed = 'true';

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

      // sfondo piatto. Ogni colore entra in un modo diverso, sempre agganciato alle lattine:
      // 01 cerchio dalla base, 02 linea verticale sul punto d'urto, 03 linea orizzontale sotto la lattina
      // che cade (poi un cerchio da terra), 04 linea inclinata che taglia anche la lattina.
      // Si scrive nel DOM solo quando cambia qualcosa.
      const HIDDEN = 'circle(0px at 50% 50%)';
      const shown: string[] = [];
      const grown: number[] = [];
      let lastPct = -1;
      const circle = (k: number, o: { x: number; y: number }) => {
        if (k <= 0.0005) return HIDDEN;
        if (k >= 0.9995) return 'none';
        const ox = o.x * w;
        const oy = o.y * h;
        const r = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy)) * k;
        return `circle(${r.toFixed(1)}px at ${ox.toFixed(1)}px ${oy.toFixed(1)}px)`;
      };
      const set = (i: number, node: HTMLDivElement | null, clip: string) => {
        if (node && clip !== shown[i]) {
          shown[i] = clip;
          node.style.clipPath = clip;
        }
      };
      let lastTop = -1;
      const paint = () => {
        // i disegni del caricamento svaniscono se si scorre prima che il 3D sia pronto
        if (fx.top !== lastTop) {
          lastTop = fx.top;
          el.style.setProperty('--top', fx.top.toFixed(3));
        }
        const progress = tl.progress();
        if (bar.current) bar.current.style.transform = `scaleX(${progress.toFixed(4)})`;
        const pct = Math.round(progress * 100);
        if (pct !== lastPct) {
          lastPct = pct;
          track.current?.setAttribute('aria-valuenow', String(pct));
        }
        const o = stageState.origins;

        set(0, layers.current[0], circle(wipes.flood, o[0]));

        let clip = HIDDEN;
        if (wipes.strike === 2) clip = 'none';
        else if (wipes.strike === 1) {
          const x = Math.min(w, Math.max(0, stageState.strikeX * w));
          clip = x <= 0.5 ? 'none' : `inset(0px 0px 0px ${x.toFixed(1)}px)`;
        }
        set(1, layers.current[1], clip);

        clip = HIDDEN;
        if (wipes.splash >= 0.9995) clip = 'none';
        else if (wipes.drop === 1) {
          const y = Math.min(h, Math.max(0, stageState.dropY * h));
          clip = `inset(0px 0px ${(h - y).toFixed(1)}px 0px)`;
        }
        set(2, layers.current[2], clip);
        set(4, splash.current, circle(wipes.splash, o[2]));

        clip = HIDDEN;
        if (wipes.slice >= 0.9995) clip = 'none';
        else if (wipes.slice > 0.0005) {
          const xt = (stageState.sliceTop * w).toFixed(1);
          const xb = (stageState.sliceBottom * w).toFixed(1);
          clip = `polygon(0px 0px, ${xt}px 0px, ${xb}px ${h}px, 0px ${h}px)`;
        }
        set(3, layers.current[3], clip);

        for (let i = 0; i < FLAVOURS.length; i++) {
          const stripe = stripes.current[i];
          const k = wipes.stripe[i];
          if (stripe && k !== grown[i]) {
            grown[i] = k;
            stripe.style.transform = `scaleY(${k.toFixed(4)})`;
          }
        }
      };
      // con WebGL lo sfondo si ridisegna dentro il frame della scena (vedi CameraRig), così la linea
      // di colore e le lattine cambiano nello stesso fotogramma. Senza WebGL, o mentre il canvas è
      // in pausa perché il palco è fuori schermo, ci pensa il ticker di GSAP.
      const fallbackPaint = () => {
        if (webgl && live.current) return;
        updateChoreo(stageState.aspect);
        paint();
      };
      if (webgl) stageState.paint = paint;
      gsap.ticker.add(fallbackPaint);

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
        const sheet = sheetFx.current >= 0 || sheetFx.cutting; // con la scheda aperta la pagina non si muove
        if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && !e.altKey && !sheet) play();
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
        wipes,
      };
      if (params.has('rec')) gsap.delayedCall(1.2, () => play(Number(params.get('rec')) || DURATION));

      return () => {
        gsap.ticker.remove(fallbackPaint);
        stageState.paint = null;
        window.removeEventListener('resize', measure);
        window.removeEventListener('keydown', key);
        delete window.__wildhop;
      };
    }, stage);
    return () => ctx.revert();
  }, [webgl]);

  return (
    <div ref={wrap} id="core-four" className="relative" style={{ height: webgl ? '900vh' : '100vh' }}>
      <div ref={stage} className="stage" data-webgl={webgl} data-ready={ready}>
        {/* sfondo piatto a colori: quattro allagamenti a cerchio e quattro strisce per il finale */}
        <div className="bg" aria-hidden="true">
          {FLAVOURS.map((f, i) => (
            <Fragment key={f.id}>
              <div
                ref={(n) => {
                  layers.current[i] = n;
                }}
                className="bg__layer"
                style={{ background: f.color }}
              />
              {/* secondo strato del verde: il cerchio che parte da terra quando PINE atterra */}
              {i === 2 && <div ref={splash} className="bg__layer" style={{ background: f.color }} />}
            </Fragment>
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
        {webgl && <HeroGhost step={step} />}
        {quality && webgl && (
          <Suspense fallback={null}>
            <Scene quality={quality} active={active && !paused} onProgress={onProgress} onReady={onReady} onShots={onShots} />
          </Suspense>
        )}
        <TypographyFront />

        <div className="hud">
          <div className="hud__bottom">
            <div ref={track} className="hud__track" role="progressbar" aria-label="Scroll progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
              <div ref={bar} className="hud__bar" />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
