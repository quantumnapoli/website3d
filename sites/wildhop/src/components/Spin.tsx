'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import gsap from 'gsap';
import { leanLine } from '@/lib/choreo';
import { COUNT, FLAVOURS } from '@/lib/flavours';
import { detectQuality, type Quality } from '@/lib/fx';
import { openSheet } from '@/lib/sheet';
import { bringToFront, frontIndex, nudge, release, scrollAngle, spinFx, stepSpin } from '@/lib/spin';

const SpinCanvas = dynamic(() => import('./SpinCanvas'), { ssr: false });

// "The turntable": a metà pagina le quattro lattine tornano insieme, su un piatto che gira.
// Scorrendo, la sezione resta agganciata e il piatto passa da una lattina all'altra; ogni passaggio
// ridipinge lo sfondo con il taglio inclinato, a registro con la rotazione (stessa linea dell'esperienza
// e della scheda). Con il dito o il mouse il piatto si lancia, con inerzia, e si ferma sulla lattina
// più vicina; un tocco porta davanti una lattina, un tocco su quella davanti apre la sua scheda.
// Effetti di riferimento dal catalogo docs/gsap: 016 circular_carousel_scroll e 028 draggable_carousel_rotate,
// riscritti in 3D (vedi lib/spin.ts). Senza WebGL restano i colori, i nomi e i comandi.

/** quanti pixel vanno trascinati per passare alla lattina successiva, in funzione della larghezza */
const dragSpan = (width: number) => Math.min(560, Math.max(220, width * 0.45));

type Props = {
  /** il palco ha finito di caricare: da qui si può preparare il canvas senza rubargli tempo */
  ready: boolean;
  webgl: boolean;
  /** la scheda prodotto copre la pagina */
  paused: boolean;
};

export function Spin({ ready, webgl, paused }: Props) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const backs = useRef<(HTMLDivElement | null)[]>([]);
  const more = useRef<HTMLButtonElement>(null);
  const [front, setFront] = useState(0);
  const [announce, setAnnounce] = useState('');
  const [quality, setQuality] = useState<Quality | null>(null);
  const [mounted, setMounted] = useState(false);
  const [inView, setInView] = useState(false);
  const visible = useRef(false);
  const drag = useRef({ id: -1, x0: 0, user0: 0, lastX: 0, lastT: 0, v: 0, moved: false, w: 1 });

  useEffect(() => {
    const q = detectQuality();
    spinFx.reduced = q.reducedMotion;
    setQuality(q);
  }, []);

  // il canvas si prepara quando il palco è pronto, in un momento di calma (dopo la prima fascia di colore
  // dell'apertura): shader ed etichette sono già caricati quando la sezione arriva in vista
  useEffect(() => {
    if (!ready || !webgl) return;
    let idle = 0;
    const id = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(() => setMounted(true), { timeout: 2000 });
      else setMounted(true);
    }, 3400);
    return () => {
      window.clearTimeout(id);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, [ready, webgl]);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        visible.current = e.isIntersecting;
        setInView(e.isIntersecting);
      },
      { rootMargin: '10% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // sfondo: due colori divisi dalla linea di taglio, che attraversa lo schermo mentre il piatto gira
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const size = { w: el.clientWidth, h: el.clientHeight };
    const ro = new ResizeObserver(() => {
      size.w = el.clientWidth;
      size.h = el.clientHeight;
    });
    ro.observe(el);
    const line = { top: 0, bottom: 0 };
    const clips = ['', '', '', ''];
    let shown = -1;
    const paint = () => {
      const { w, h } = size;
      const a = spinFx.a;
      const base = Math.floor(a);
      const i0 = ((base % COUNT) + COUNT) % COUNT;
      const i1 = (i0 + 1) % COUNT;
      const f = a - base;
      // la lattina successiva arriva da destra, e il suo colore con lei
      leanLine(1 - f, w / Math.max(1, h), line);
      const xt = (line.top * w).toFixed(1);
      const xb = (line.bottom * w).toFixed(1);
      for (let i = 0; i < COUNT; i++) {
        let clip = 'hidden';
        if (f < 1e-3 && i === i0) clip = 'none';
        else if (f > 1 - 1e-3 && i === i1) clip = 'none';
        else if (i === i0) clip = `polygon(0px 0px, ${xt}px 0px, ${xb}px ${h}px, 0px ${h}px)`;
        else if (i === i1) clip = `polygon(${xt}px 0px, ${w}px 0px, ${w}px ${h}px, ${xb}px ${h}px)`;
        if (clip === clips[i]) continue;
        clips[i] = clip;
        const b = backs.current[i];
        if (!b) continue;
        b.style.visibility = clip === 'hidden' ? 'hidden' : 'visible';
        b.style.clipPath = clip === 'hidden' || clip === 'none' ? 'none' : clip;
      }
      const now = frontIndex();
      if (now !== shown) {
        shown = now;
        setFront(now);
      }
    };
    spinFx.paint = paint;
    // senza canvas (niente WebGL, o non ancora pronto) simulazione e sfondo girano sul ticker di GSAP
    const tick = (_t: number, deltaMs: number) => {
      if (!visible.current || spinFx.live) return;
      stepSpin(Math.min(deltaMs, 50) / 1000);
      paint();
    };
    gsap.ticker.add(tick);
    paint();
    return () => {
      gsap.ticker.remove(tick);
      ro.disconnect();
      if (spinFx.paint === paint) spinFx.paint = null;
    };
  }, []);

  // scroll: entrando il piatto finisce il giro, agganciato passa per le quattro lattine. La posizione si
  // legge a ogni frame dal riquadro della sezione: resta giusta anche se sopra cambia l'altezza della pagina
  useEffect(() => {
    const el = section.current;
    const st = stage.current;
    if (!el || !st) return;
    let vh = st.offsetHeight;
    const ro = new ResizeObserver(() => {
      vh = st.offsetHeight;
    });
    ro.observe(st);
    const track = () => {
      if (spinFx.reduced) {
        spinFx.scroll = 0;
        return;
      }
      const r = el.getBoundingClientRect();
      const y = vh - r.top; // pixel scorsi da quando la sezione affiora dal fondo
      spinFx.scroll = scrollAngle(y / vh, (y - vh) / Math.max(1, r.height - vh));
    };
    spinFx.track = track;
    track();
    spinFx.sScroll = spinFx.lastScroll = spinFx.scroll;
    spinFx.a = spinFx.sScroll + spinFx.user;
    return () => {
      ro.disconnect();
      if (spinFx.track === track) spinFx.track = null;
    };
  }, []);

  const say = (i: number) => setAnnounce(`${FLAVOURS[i].name}, ${FLAVOURS[i].style}, ${i + 1} of ${COUNT}`);
  const step = (d: number) => say(nudge(d));
  const pick = useCallback((i: number) => {
    // tocco sulla lattina davanti, a piatto fermo: si apre la sua scheda; altrimenti viene davanti
    const settled = Math.abs(spinFx.a - Math.round(spinFx.a)) < 0.25;
    if (i === frontIndex() && settled) {
      openSheet(i, more.current);
      return;
    }
    bringToFront(i);
    setAnnounce(`${FLAVOURS[i].name}, ${FLAVOURS[i].style}, ${i + 1} of ${COUNT}`);
  }, []);
  const hover = useCallback((on: boolean) => {
    if (stage.current) stage.current.dataset.hover = String(on);
  }, []);

  // trascinamento: mouse o dito. In verticale la pagina scorre (touch-action: pan-y)
  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || drag.current.id >= 0) return;
    if ((e.target as Element).closest('button, a')) return;
    const d = drag.current;
    d.id = e.pointerId;
    d.x0 = d.lastX = e.clientX;
    d.lastT = performance.now();
    d.user0 = spinFx.user;
    d.v = 0;
    d.moved = false;
    d.w = dragSpan(stage.current?.clientWidth ?? 1);
    spinFx.dragging = true;
    spinFx.goal = null;
    spinFx.uv = 0;
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (e.pointerId !== d.id) return;
    const now = performance.now();
    const dt = Math.max(1, now - d.lastT) / 1000;
    const inst = -(e.clientX - d.lastX) / d.w / dt;
    d.v += (inst - d.v) * Math.min(1, dt * 18);
    d.lastX = e.clientX;
    d.lastT = now;
    spinFx.user = d.user0 - (e.clientX - d.x0) / d.w;
    if (!d.moved && Math.abs(e.clientX - d.x0) > 6) {
      d.moved = true;
      if (stage.current) stage.current.dataset.dragging = 'true';
      // la cattura solo a trascinamento iniziato: un tocco fermo deve arrivare al canvas (clic sulle lattine)
      if (e.pointerType !== 'touch') e.currentTarget.setPointerCapture(e.pointerId);
    }
  };
  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (e.pointerId !== d.id) return;
    d.id = -1;
    // fermo da più di un attimo: nessun lancio
    const v = performance.now() - d.lastT > 90 ? 0 : d.v;
    release(d.moved ? v : 0);
    if (stage.current) stage.current.dataset.dragging = 'false';
  };

  const f = FLAVOURS[front];
  const active = inView && !paused;

  return (
    <section ref={section} id="turntable" className="spin" aria-labelledby="spin-title">
      <div
        ref={stage}
        className="spin__stage"
        data-webgl={webgl}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
      >
        {FLAVOURS.map((fl, i) => (
          <div
            key={fl.id}
            ref={(el) => {
              backs.current[i] = el;
            }}
            className="spin__back"
            style={{ ['--c' as string]: fl.color, ['--n' as string]: fl.name.length }}
            aria-hidden="true"
          >
            <p className="spin__name">{fl.name}</p>
          </div>
        ))}

        {quality && mounted && <SpinCanvas quality={quality} active={active} onPick={pick} onHover={hover} />}

        <div className="spin__ui">
          <div className="spin__head">
            <p className="eyebrow">The turntable</p>
            <h2 id="spin-title" className="display">
              Spin the four.
            </h2>
            <p className="spin__lede">Grab a can and give it a turn. Tap the one in front for its spec sheet.</p>
          </div>

          <div className="spin__info">
            <div key={f.id} className="spin__swap">
              <p className="spin__num">
                {f.num}
                <span> / 04</span>
              </p>
              <p className="spin__style">
                <span className="sr-only">{f.name}, </span>
                {f.style} · {f.abv}% ABV
              </p>
            </div>
            <button
              ref={more}
              type="button"
              className="more spin__more"
              style={{ ['--c' as string]: f.color }}
              onClick={(e) => openSheet(front, e.currentTarget)}
            >
              <span className="sr-only">{f.name} </span>
              Spec sheet
              <span className="more__plus" aria-hidden="true">
                +
              </span>
            </button>
          </div>

          <div className="spin__ctrl">
            <button type="button" className="spin__arrow spin__arrow--prev" onClick={() => step(-1)}>
              <span aria-hidden="true">←</span>
              <span className="sr-only">Previous beer</span>
            </button>
            <p className="spin__hint" aria-hidden="true">
              <span className="spin__hint-fine">Drag to spin</span>
              <span className="spin__hint-coarse">Swipe to spin</span>
            </p>
            <button type="button" className="spin__arrow spin__arrow--next" onClick={() => step(1)}>
              <span aria-hidden="true">→</span>
              <span className="sr-only">Next beer</span>
            </button>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          {announce}
        </p>
      </div>
    </section>
  );
}
