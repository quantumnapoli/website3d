'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import gsap from 'gsap';
import { sliceCurve } from '@/lib/choreo';
import { COUNT, FLAVOURS, type Flavour } from '@/lib/flavours';
import { detectQuality, type Quality } from '@/lib/fx';
import { sheetBus, sheetFx, sheetLine } from '@/lib/sheet';

// La lattina 3D della scheda si carica solo nel browser.
const ProductViewer = dynamic(() => import('./ProductViewer'), { ssr: false });

// Scheda prodotto. Si apre, cambia birra e si chiude con lo stesso gesto: il TAGLIO dell'esperienza,
// una linea inclinata che attraversa lo schermo. Da un lato sta ciò che entra, dall'altro ciò che esce,
// e la linea taglia nello stesso punto il colore di fondo, i testi e la lattina 3D.
//
// Livelli, dal fondo: quattro "retro" (colore + nome gigante), il canvas della lattina, quattro "fronti"
// (testi e comandi), la barra con indice e chiusura. Retro e fronte di una birra hanno lo stesso ritaglio.
// L'ordine sullo schermo lo danno gli z-index di sheet.css, non l'ordine nel DOM.

type Phase = 'closed' | 'opening' | 'open' | 'switching' | 'closing';

declare global {
  interface Window {
    /** Strumenti di regia della scheda, per catture e verifiche (non usati dal sito). */
    __wildhopSheet?: {
      fx: typeof sheetFx;
      open: (index: number) => void;
      go: (index: number) => void;
      close: () => void;
      /** ferma il taglio in corso all'avanzamento dato (0..1) */
      seek: (progress: number) => void;
    };
  }
}

const TAU = Math.PI * 2;
const HIDDEN = 'hidden';
const PROFILE: [keyof Flavour['profile'], string][] = [
  ['bitter', 'Bitter'],
  ['fruit', 'Fruit'],
  ['sour', 'Sour'],
  ['roast', 'Roast'],
  ['body', 'Body'],
];
const inOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

type Props = {
  /** il palco ha finito di caricarsi: si può preparare la lattina della scheda */
  ready: boolean;
  webgl: boolean;
  /** vero quando la scheda copre tutta la pagina: il palco può fermare il rendering */
  onCover: (covered: boolean) => void;
};

export function ProductSheet({ ready, webgl, onCover }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const backs = useRef<(HTMLDivElement | null)[]>([]);
  const fronts = useRef<(HTMLDivElement | null)[]>([]);
  const chrome = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<Phase>('closed');
  const [index, setIndex] = useState(0);
  const [quality, setQuality] = useState<Quality | null>(null);
  const [mounted, setMounted] = useState(false);
  const [dragging, setDragging] = useState(false);
  const phaseNow = useRef<Phase>('closed');
  const phaseWas = useRef<Phase>('closed');
  const tween = useRef<gsap.core.Tween | null>(null);
  const repaint = useRef<() => void>(() => undefined);
  const lastFocus = useRef<HTMLElement | null>(null);
  const navFocus = useRef<string | null>(null);
  const linked = useRef(false);
  const touched = useRef(false);
  const drag = useRef({ id: -1, x: 0, t: 0 });

  useEffect(() => setQuality(detectQuality()), []);
  // la lattina si prepara quando il palco è pronto, oppure subito se la scheda viene aperta prima
  useEffect(() => {
    if (webgl && (ready || phase !== 'closed')) setMounted(true);
  }, [webgl, ready, phase]);

  // ---------- ritagli: si scrive nel DOM solo quando cambia qualcosa ----------
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let w = el.clientWidth;
    let h = el.clientHeight;
    const shown: string[] = [];
    const apply = (k: number, node: HTMLElement | null, clip: string) => {
      if (!node || shown[k] === clip) return;
      shown[k] = clip;
      node.style.visibility = clip === HIDDEN ? 'hidden' : 'visible';
      if (clip !== HIDDEN) node.style.clipPath = clip;
    };
    const paint = () => {
      const { current, incoming, cutting } = sheetFx;
      let enter = 'none';
      let leave = 'none';
      if (cutting) {
        const xt = (sheetFx.top * w).toFixed(1);
        const xb = (sheetFx.bottom * w).toFixed(1);
        const left = `polygon(0px 0px, ${xt}px 0px, ${xb}px ${h}px, 0px ${h}px)`;
        const right = `polygon(${xt}px 0px, ${w}px 0px, ${w}px ${h}px, ${xb}px ${h}px)`;
        enter = sheetFx.dir > 0 ? left : right;
        leave = sheetFx.dir > 0 ? right : left;
      }
      for (let i = 0; i < COUNT; i++) {
        const clip = i === incoming ? enter : i === current ? leave : HIDDEN;
        apply(i, backs.current[i], clip);
        apply(COUNT + i, fronts.current[i], clip);
      }
      // la barra segue la scheda: entra con la prima birra, esce con l'ultima
      const bar = !cutting ? (current >= 0 ? 'none' : HIDDEN) : incoming < 0 ? leave : current < 0 ? enter : 'none';
      apply(2 * COUNT, chrome.current, bar);
    };
    repaint.current = () => {
      sheetLine(w / h);
      paint();
    };
    const resize = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      shown.length = 0;
      repaint.current();
    };
    sheetFx.paint = paint;
    window.addEventListener('resize', resize);
    return () => {
      sheetFx.paint = null;
      window.removeEventListener('resize', resize);
      tween.current?.kill();
    };
  }, []);

  // ---------- il taglio ----------
  const cut = useCallback((to: number, dir: 1 | -1, next: Phase, seconds: number) => {
    tween.current?.kill();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = sheetFx.current;
    sheetFx.incoming = to;
    sheetFx.dir = dir;
    sheetFx.p = 0;
    sheetFx.s = 0;
    sheetFx.cutting = true;
    sheetFx.velocity = 0;
    // la lattina gira nel verso del taglio e finisce sempre con l'etichetta di fronte
    let spin0 = sheetFx.spin;
    let spin1 = spin0;
    if (to >= 0) {
      if (from < 0) {
        spin1 = 0;
        spin0 = reduce ? 0 : -dir * 1.3;
      } else if (!reduce) {
        spin1 = Math.round((spin0 - dir * 3.6) / TAU) * TAU;
      }
    }
    sheetFx.spin = spin0;
    phaseNow.current = next;
    setPhase(next);
    if (to >= 0) setIndex(to);
    repaint.current();

    const o = { p: 0 };
    tween.current = gsap.to(o, {
      p: 1,
      duration: reduce ? 0 : seconds,
      ease: 'none',
      onUpdate: () => {
        sheetFx.p = o.p;
        sheetFx.s = sliceCurve(o.p);
        sheetFx.spin = spin0 + (spin1 - spin0) * inOut(o.p);
        // con la lattina in scena i ritagli si ridisegnano nel suo frame (vedi ProductViewer)
        if (!sheetFx.live) repaint.current();
      },
      onComplete: () => {
        sheetFx.current = to;
        sheetFx.incoming = -1;
        sheetFx.cutting = false;
        sheetFx.p = 0;
        sheetFx.s = 0;
        sheetFx.spin = spin1;
        repaint.current();
        const end: Phase = to >= 0 ? 'open' : 'closed';
        phaseNow.current = end;
        setPhase(end);
      },
    });
  }, []);

  const open = useCallback(
    (i: number, from?: Element | null) => {
      if (phaseNow.current !== 'closed') return;
      lastFocus.current = (from as HTMLElement | null) ?? (document.activeElement as HTMLElement | null);
      // il taglio parte dal lato dello schermo in cui sta il pulsante premuto
      const r = from?.getBoundingClientRect();
      const dir = r && r.left + r.width / 2 > window.innerWidth * 0.55 ? -1 : 1;
      touched.current = true;
      cut(i, dir, 'opening', 0.95);
    },
    [cut],
  );
  const go = useCallback(
    (i: number, dir?: 1 | -1) => {
      if (phaseNow.current !== 'open' || i === sheetFx.current) return;
      navFocus.current = (document.activeElement as HTMLElement | null)?.dataset.nav ?? null;
      // la birra successiva entra da destra, la precedente da sinistra
      cut(i, dir ?? (i > sheetFx.current ? -1 : 1), 'switching', 1.05);
    },
    [cut],
  );
  const close = useCallback(() => {
    if (phaseNow.current !== 'open') return;
    cut(-1, 1, 'closing', 0.8);
  }, [cut]);

  useEffect(() => {
    sheetBus.open = open;
    window.__wildhopSheet = {
      fx: sheetFx,
      open: (i) => open(i, null),
      go: (i) => go(i),
      close,
      seek: (p) => {
        tween.current?.pause().progress(p);
      },
    };
    return () => {
      sheetBus.open = null;
      delete window.__wildhopSheet;
    };
  }, [open, go, close]);

  // ---------- pagina sotto la scheda, fuoco, indirizzo ----------
  useEffect(() => {
    const was = phaseWas.current;
    phaseWas.current = phase;
    const isOpen = phase !== 'closed';
    // la pagina sotto non si scorre e non riceve il fuoco finché la scheda è aperta
    document.getElementById('page')?.toggleAttribute('inert', isOpen);
    document.documentElement.style.overflow = isOpen ? 'hidden' : '';
    onCover(phase === 'open' || phase === 'switching');
    if (isOpen && was === 'closed') closeButton.current?.focus({ preventScroll: true });
    if (!isOpen && was !== 'closed') {
      lastFocus.current?.focus({ preventScroll: true });
      lastFocus.current = null;
    }
  }, [phase, onCover]);

  // ogni scheda ha il suo indirizzo (#haze, #blaze, …): si può condividere e riaprire
  useEffect(() => {
    if (!touched.current) return;
    const url = phase === 'closed' ? window.location.pathname + window.location.search : `#${FLAVOURS[index].id}`;
    window.history.replaceState(window.history.state, '', url);
  }, [phase, index]);
  useEffect(() => {
    if (!ready || linked.current) return;
    linked.current = true;
    const i = FLAVOURS.findIndex((f) => `#${f.id}` === window.location.hash);
    if (i >= 0) open(i, null);
  }, [ready, open]);

  // dopo un cambio il fuoco passa alla stessa freccia della nuova scheda
  useEffect(() => {
    const role = navFocus.current;
    if (!role) return;
    navFocus.current = null;
    fronts.current[index]?.querySelector<HTMLElement>(`[data-nav="${role}"]`)?.focus({ preventScroll: true });
  }, [index]);

  // tastiera: Esc chiude, le frecce cambiano birra
  useEffect(() => {
    if (phase === 'closed') return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (e.key === 'ArrowRight') go((sheetFx.current + 1) % COUNT, -1);
      else if (e.key === 'ArrowLeft') go((sheetFx.current + COUNT - 1) % COUNT, 1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [phase, close, go]);

  // ---------- trascinamento: la lattina si gira con il dito o con il mouse ----------
  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phaseNow.current !== 'open' || !webgl) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as Element).closest('button, a, .sheet__text')) return;
    drag.current = { id: e.pointerId, x: e.clientX, t: performance.now() };
    sheetFx.dragging = true;
    sheetFx.velocity = 0;
    setDragging(true);
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d.id !== e.pointerId) return;
    const now = performance.now();
    const turn = (e.clientX - d.x) * 0.011;
    sheetFx.spin += turn;
    sheetFx.velocity = 0.6 * sheetFx.velocity + 0.4 * (turn / Math.max(0.001, (now - d.t) / 1000));
    d.x = e.clientX;
    d.t = now;
  };
  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current.id !== e.pointerId) return;
    drag.current.id = -1;
    sheetFx.dragging = false;
    sheetFx.velocity = Math.max(-14, Math.min(14, sheetFx.velocity));
    setDragging(false);
  };

  // dalla scheda al taproom: la pagina si sposta sotto, poi il taglio la scopre
  const toTaproom = () => {
    const target = document.getElementById('taproom');
    if (!target || phaseNow.current !== 'open') return;
    target.scrollIntoView({ behavior: 'auto' });
    lastFocus.current = target;
    close();
  };

  const settled = phase === 'open';

  return (
    <div
      ref={root}
      className="sheet"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`sheet-title-${index}`}
      data-phase={phase}
      data-webgl={webgl}
      data-dragging={dragging}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {FLAVOURS.map((f, i) => (
        <div
          key={f.id}
          ref={(n) => {
            backs.current[i] = n;
          }}
          className="sheet__back"
          style={{ ['--c' as string]: f.color, ['--n' as string]: f.name.length }}
          aria-hidden="true"
        >
          <p className="sheet__name">{f.name}</p>
          {/* senza WebGL al posto della lattina resta il numero */}
          <span className="sheet__ghost">{f.num}</span>
        </div>
      ))}

      {quality && mounted && <ProductViewer quality={quality} active={phase !== 'closed'} />}

      {/* la barra viene prima dei testi nell'ordine di tabulazione: indice, chiusura, poi la scheda */}
      <div ref={chrome} className="sheet__chrome">
        <div className="sheet__bar">
          <p className="sheet__brand" aria-hidden="true">
            WILD HOP<sup>®</sup>
          </p>
          <nav className="sheet__tabs" aria-label="The Core Four">
            {FLAVOURS.map((f, i) => (
              <button
                key={f.id}
                type="button"
                className="sheet__tab"
                aria-current={index === i ? 'true' : undefined}
                aria-label={`${f.name}, ${f.style}`}
                onClick={() => go(i)}
              >
                {f.num}
                <span className="sheet__tab-name"> {f.name}</span>
              </button>
            ))}
          </nav>
          <button ref={closeButton} type="button" className="sheet__close" onClick={close}>
            Close
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        {webgl && (
          <p className="sheet__hint" aria-hidden="true">
            Drag to spin ↔
          </p>
        )}
      </div>

      {FLAVOURS.map((f, i) => {
        const prev = FLAVOURS[(i + COUNT - 1) % COUNT];
        const next = FLAVOURS[(i + 1) % COUNT];
        const isCurrent = phase !== 'closed' && index === i;
        return (
          <div
            key={f.id}
            ref={(n) => {
              fronts.current[i] = n;
            }}
            className="sheet__front"
            style={{ ['--c' as string]: f.color }}
            data-current={isCurrent}
            data-settled={isCurrent && settled}
            inert={!isCurrent}
          >
            <div className="sheet__scroll">
              {/* le due strisce hanno il colore delle birre vicine: da lì parte il taglio. Su schermo largo stanno
                  ai bordi, su mobile sono una fascia tra la lattina e i dettagli (lontana dai bordi del telefono) */}
              <div className="sheet__navs">
                <button
                  type="button"
                  className="sheet__nav sheet__nav--prev"
                  style={{ ['--n' as string]: prev.color }}
                  data-nav="prev"
                  aria-label={`Previous beer: ${prev.name}, ${prev.style}`}
                  onClick={() => go((i + COUNT - 1) % COUNT, 1)}
                >
                  <span className="sheet__nav-arrow" aria-hidden="true">
                    ←
                  </span>
                  <span className="sheet__nav-label" aria-hidden="true">
                    {prev.num} {prev.name}
                  </span>
                </button>
                <button
                  type="button"
                  className="sheet__nav sheet__nav--next"
                  style={{ ['--n' as string]: next.color }}
                  data-nav="next"
                  aria-label={`Next beer: ${next.name}, ${next.style}`}
                  onClick={() => go((i + 1) % COUNT, -1)}
                >
                  <span className="sheet__nav-arrow" aria-hidden="true">
                    →
                  </span>
                  <span className="sheet__nav-label" aria-hidden="true">
                    {next.num} {next.name}
                  </span>
                </button>
              </div>
              <div className="sheet__panel">
                <div className="sheet__lead sheet__text">
                  <p className="sheet__num">
                    {f.num}
                    <span> / 04</span>
                  </p>
                  <h2 id={`sheet-title-${i}`} className="sheet__style">
                    <span className="sr-only">{f.name}. </span>
                    {f.style}
                  </h2>
                  <p className="sheet__meta">{f.abv}% ABV · 440 ml can</p>
                  <p className="sheet__blurb">{f.blurb}</p>
                  <ul className="sheet__notes" aria-label="Tasting notes">
                    {f.notes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                  <button type="button" className="cta cta--ink" onClick={toTaproom}>
                    Find it on tap
                    <span className="cta__arrow" aria-hidden="true">
                      →
                    </span>
                  </button>
                </div>

                <div className="sheet__data sheet__text">
                  <h3 className="label">Taste profile</h3>
                  <dl className="profile">
                    {PROFILE.map(([key, label], row) => (
                      <div key={key} className="profile__row" style={{ ['--row' as string]: row }}>
                        <dt>{label}</dt>
                        <dd>
                          <span className="sr-only">{f.profile[key]} out of 5</span>
                          <span className="profile__bar" aria-hidden="true">
                            {[1, 2, 3, 4, 5].map((v) => (
                              <i key={v} data-on={v <= f.profile[key] ? '' : undefined} style={{ ['--k' as string]: v }} />
                            ))}
                          </span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <dl className="panel__specs">
                    <div>
                      <dt>Hops</dt>
                      <dd>{f.hops}</dd>
                    </div>
                    <div>
                      <dt>Bitterness</dt>
                      <dd>{f.ibu} IBU</dd>
                    </div>
                    <div>
                      <dt>Serve at</dt>
                      <dd>{f.serve}</dd>
                    </div>
                    <div>
                      <dt>Goes with</dt>
                      <dd>{f.pairing}</dd>
                    </div>
                    <div>
                      <dt>Contains</dt>
                      <dd>{f.contains}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>

          </div>
        );
      })}

    </div>
  );
}
