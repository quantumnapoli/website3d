'use client';
// Loading di Caffè OPERA — «Ingresso in galleria».
// Parete bianca e luce da galleria: la pianta delle otto sale si accende una sala alla volta con il progresso
// reale (--pre), la didascalia museale scorre da «Sala I» a «Sala VIII» e una goccia di espresso si forma e pende
// dal faretto. A caricamento concluso la goccia si stacca, cade al centro, apre una porta nella parete che cresce
// (dolly-in) fino a tutto schermo scoprendo la hero; la pianta vola al suo posto in basso a sinistra.
// Anima solo transform, opacity e clip-path (niente layout).
import { useEffect, useRef, useState } from 'react';
import { gsap } from '@lab/kit/motion';
import { getPreloader } from '@lab/kit/preloader';
import { ROOMS, PLAN } from '@/lib/data';

const N = ROOMS.length;
const ROMAN = ROOMS.map((r) => r.n);

export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const $ = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
    const rooms = Array.from(el.querySelectorAll<SVGGElement>('.pr'));
    const blocks = Array.from(el.querySelectorAll<HTMLElement>('.rl'));
    const pre = getPreloader({ min: 1500 });
    const nowN = $('.pre-plan .now span'), nowT = $('.pre-plan .now strong');
    let idx = -1;
    const show = (i: number) => {
      if (i === idx) return;
      idx = i;
      const r = i >= N ? ROOMS[0] : ROOMS[i];
      nowN.textContent = `Sala ${r.n}`; nowT.textContent = r.short;
      blocks.forEach((b, k) => { b.dataset.s = k < i ? 'past' : k === i ? 'cur' : 'next'; });
      rooms.forEach((r, k) => r.classList.toggle('cur', k === i));
    };
    // la sala «in accensione» segue lo stesso ritmo di --lit (CSS): progress × 8,4
    const off = pre.subscribe((p) => show(Math.min(N - 1, Math.floor(p * 8.4))));

    const ctx = gsap.context(() => {
      pre.ready.then(() => {
        const finish = () => { pre.release(); setGone(true); };
        if (pre.skip || pre.reduced) {
          // deep link o reduced-motion: nessun movimento, solo una dissolvenza breve
          pre.reveal();
          gsap.to(el, { autoAlpha: 0, duration: pre.skip ? 0.2 : 0.4, ease: 'none', onComplete: finish });
          return;
        }
        const W = window.innerWidth, H = window.innerHeight, cx = W / 2, cy = H / 2;
        const mobile = W <= 860;
        const wall = $('.pre-wall');
        const rings = [
          { e: $('.pre-ring.a'), pad: 2 }, { e: $('.pre-ring.b'), pad: 10 },
          { e: $('.pre-ring.c'), pad: 26 }, { e: $('.pre-ring.d'), pad: 56 },
        ];
        // la porta: rettangolo centrato, la parete è un clip-path «a buco» (evenodd) che si allarga
        const dh = Math.min(H * (mobile ? 0.3 : 0.4), 440), dw = dh * 0.46;
        const door = { hw: 0, hh: 0 };
        const f = (n: number) => n.toFixed(1);
        const rect = (x1: number, y1: number, x2: number, y2: number) => `${f(x1)}px ${f(y1)}px, ${f(x2)}px ${f(y1)}px, ${f(x2)}px ${f(y2)}px, ${f(x1)}px ${f(y2)}px, ${f(x1)}px ${f(y1)}px`;
        const render = () => {
          const x1 = cx - door.hw, x2 = cx + door.hw, y1 = cy - door.hh, y2 = cy + door.hh;
          const k = Math.min(1, door.hh / 40);
          const poly = (pad: number) => { const px = pad * k; return `polygon(evenodd, ${rect(x1 - px, y1 - px, x2 + px, y2 + px)}, ${rect(x1, y1, x2, y2)}, ${f(x1 - px)}px ${f(y1 - px)}px)`; };
          wall.style.clipPath = `polygon(evenodd, ${rect(0, 0, W, H)}, ${rect(x1, y1, x2, y2)}, 0px 0px)`;
          rings.forEach((r) => { r.e.style.clipPath = poly(r.pad); });
        };

        // dove atterra la pianta: la vera pianta di navigazione (solo desktop); su mobile semplicemente svanisce
        const card = $('.pre-plan');
        const realPlan = document.querySelector<HTMLElement>('nav.plan');
        const from = card.getBoundingClientRect();
        const tr = realPlan?.getBoundingClientRect();
        const to = tr && tr.width > 0 ? tr : null;
        const body = $('.pre-fall');
        const bb = body.getBoundingClientRect();
        const fall = Math.max(40, cy - bb.bottom);

        const thread = $('.pre-thread').getBoundingClientRect();
        const tl = gsap.timeline({ onComplete: finish });
        tl.add(() => show(N), 0)
          // la didascalia si congeda, la goccia si stacca dal filo e cade
          .to('.pre-label, .pre-eyebrow', { autoAlpha: 0, y: -8, duration: 0.35, ease: 'power2.in' }, 0.5)
          .to('.pre-stub', { scaleY: 0.45, duration: 0.3, ease: 'power2.out' }, 0)
          // il filo risale verso il faretto
          .to('.pre-thread', { scaleY: 0, transformOrigin: '50% 0', duration: 0.55, ease: 'power2.inOut' }, 0.5)
          .to('.pre-stub', { y: -thread.height, autoAlpha: 0, duration: 0.55, ease: 'power2.inOut' }, 0.5)
          .to(body, { y: fall, duration: 0.46, ease: 'power2.in' }, 0.02)
          .to(body, { scaleX: 2.3, scaleY: 0.14, transformOrigin: '50% 100%', duration: 0.09, ease: 'power1.out' }, 0.48)
          .to(body, { autoAlpha: 0, duration: 0.1 }, 0.56)
          .to('.pre-cone', { opacity: 0, duration: 0.7, ease: 'power1.inOut' }, 0.4)
          .fromTo('.pre-ripple', { scaleX: 0.04, scaleY: 0.014, autoAlpha: 0.85 }, { scaleX: 1, scaleY: 0.32, autoAlpha: 0, duration: 0.95, ease: 'power2.out' }, 0.5)
          // la pianta lascia il centro e va a occupare il suo posto
          .add(() => card.classList.add('landing'), 0.46);
        if (to) {
          tl.to(card, { x: to.left - from.left, y: to.top - from.top, scale: to.width / from.width, transformOrigin: '0 0', duration: 0.95, ease: 'expo.inOut' }, 0.46);
        } else {
          tl.to(card, { autoAlpha: 0, scale: 0.92, duration: 0.4, ease: 'power2.in' }, 0.46);
        }
        // la porta si apre (fenditura di luce, poi battente) …
        tl.add(() => { render(); rings.forEach((r) => { r.e.style.opacity = '1'; }); }, 0.5)
          .to(door, { hh: dh / 2, duration: 0.4, ease: 'expo.out', onUpdate: render }, 0.52)
          .to(door, { hw: dw / 2, duration: 0.42, ease: 'power2.inOut', onUpdate: render }, 0.6)
          // … e cresce fino a coprire lo schermo (dolly-in); a metà parte l'ingresso della hero
          .add(() => pre.reveal(), 0.95)
          .to(door, { hw: cx + 70, hh: cy + 70, duration: 0.95, ease: 'expo.inOut', onUpdate: render }, 0.95)
          .to(rings.map((r) => r.e), { opacity: 0, duration: 0.25, ease: 'none' }, 1.75)
          .to({}, { duration: 0.02 });
      });
    }, el);
    return () => { off(); ctx.revert(); };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="opera-pre" data-preloader data-state="loading">
      <div className="pre-wall" aria-hidden="true" />
      <div className="pre-ring d" aria-hidden="true" />
      <div className="pre-ring c" aria-hidden="true" />
      <div className="pre-ring b" aria-hidden="true" />
      <div className="pre-ring a" aria-hidden="true" />
      <div className="pre-cone" aria-hidden="true" />
      <p className="pre-eyebrow" aria-hidden="true"><span>Caffè OPERA</span><span>The Art of Coffee</span></p>

      <div className="pre-stage" aria-hidden="true">
        <div className="pre-plan">
          <svg viewBox="-1 -1 122 82" focusable="false">
            {ROOMS.map((r, i) => {
              const [x, y, w, h] = PLAN[r.id];
              return (
                <g key={r.id} className={i === 0 ? 'pr cur' : 'pr'} style={{ ['--i' as string]: i }}>
                  <rect x={x} y={y} width={w} height={h} />
                  <text x={x + 3} y={y + 8}>{r.n}</text>
                </g>
              );
            })}
          </svg>
          <div className="now"><span>Sala I</span><strong>Ingresso</strong></div>
        </div>
        <div className="pre-label">
          {[...ROOMS, ROOMS[0]].map((r, i) => (
            <div className="rl" key={i} data-s={i === 0 ? 'cur' : 'next'}>
              <span className="n">Sala {i === N ? 'I' : ROMAN[i]}</span>
              <b>{i === N ? 'Ingresso' : r.name}</b>
              <small>{i === N ? 'Si entra' : `Allestimento · ${i + 1} / ${N}`}</small>
            </div>
          ))}
        </div>
      </div>
      <div className="pre-thread" aria-hidden="true" />
      <div className="pre-drop" aria-hidden="true">
        <svg className="pre-stub" viewBox="0 0 40 16" focusable="false"><path d="M18.6 0h2.8c0 5 3.6 8 -1.4 16c-5-8-1.4-11-1.4-16z" /></svg>
        <div className="pre-fall">
          <div className="pre-grow">
            <svg viewBox="0 0 40 74" focusable="false">
              <defs>
                <radialGradient id="pre-g" cx="38%" cy="62%" r="62%">
                  <stop offset="0" stopColor="#8a5f36" />
                  <stop offset="0.55" stopColor="#3b2a1c" />
                  <stop offset="1" stopColor="#191512" />
                </radialGradient>
              </defs>
              <path fill="url(#pre-g)" d="M20 0C20 16 4 34 4 56a16 16 0 0 0 32 0C36 34 20 16 20 0z" />
              <path fill="#fff" fillOpacity="0.5" d="M12 52c0-5 2-9 5-12-.4 6 0 10-1 14-1.5 1-4 0-4-2z" />
            </svg>
          </div>
        </div>
      </div>
      <div className="pre-ripple" aria-hidden="true" />

      <span className="pre-sr" data-pre-status role="status" aria-live="polite">Caricamento di Caffè OPERA, The Art of Coffee</span>
    </div>
  );
}
