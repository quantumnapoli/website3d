'use client';
// Loading di BrasCafè — «Il germoglio»: dal seme alla drupa. Uno stelo si disegna dal terreno, le foglie opposte
// si aprono a coppie e le ciliegie passano dal verde all'ocra al rosso man mano che avanzano i caricamenti reali
// (font, poster della hero): tutta la grafica è pilotata da `--pre` in CSS. A caricamento concluso la ciliegia matura
// si fa seme (profilo ellittico con la fessura centrale) e si apre: un'apertura ellittica (clip-path sulla hero) che
// si allarga fino a scoprire la scena. Si anima solo transform, opacity e clip-path.
import { useEffect, useRef, useState } from 'react';
import { gsap } from '@lab/kit/motion';
import { getPreloader } from '@lab/kit/preloader';

// coppie di foglie opposte: quota sul fusto, scala, inclinazione (° dall'orizzontale, negativa = verso l'alto), soglia di apertura (--pre)
const NODES = [
  { y: 392, s: 1, a: 8, t: 0.14 },
  { y: 330, s: 0.9, a: -8, t: 0.26 },
  { y: 268, s: 0.78, a: -26, t: 0.38 },
  { y: 214, s: 0.62, a: -46, t: 0.5 },
  { y: 172, s: 0.42, a: -68, t: 0.6 },
];
const LEAF = 'M0 0 C14 -17 52 -21 98 -1 L106 0 L98 1 C52 21 14 17 0 0Z';

// frutti: pedicello (path) e centro/raggio; `m` = ciliegia principale che alla fine diventa il seme
const FRUITS = [
  { d: 'M181 330 C 200 326, 222 330, 227 350', cx: 227, cy: 363, r: 12, lag: 0.1 },
  { d: 'M181 330 C 160 328, 142 336, 139 354', cx: 139, cy: 366, r: 11, lag: 0.14 },
  { d: 'M181 268 C 162 262, 148 272, 146 288', cx: 146, cy: 299, r: 10, lag: 0.18 },
];
const MAIN = { d: 'M183 152 C 198 136, 238 138, 240 172', cx: 240, cy: 192, r: 21 };

const STAGES: [number, string][] = [
  [0.12, 'il seme'],
  [0.34, 'il germoglio'],
  [0.6, 'le foglie'],
  [0.86, 'la drupa, ancora verde'],
  [1.01, 'la drupa matura'],
];

export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current!;
    let dead = false;
    const pre = getPreloader({ min: 1500 });
    let last = '';
    const off = pre.subscribe((p) => {
      const label = STAGES.find(([t]) => p < t)![1];
      if (label !== last && stage.current) { last = label; stage.current.textContent = label; }
      if (pct.current) pct.current.textContent = String(Math.round(p * 100)).padStart(3, '0');
    });
    const ctx = gsap.context(() => {
      pre.ready.then(() => {
        if (dead) return;
        const finish = () => { pre.release(); setGone(true); };
        if (pre.skip || pre.reduced) {
          // deep link o reduced-motion: nessun movimento, solo una dissolvenza breve
          pre.reveal();
          gsap.to(el, { autoAlpha: 0, duration: pre.skip ? 0.2 : 0.4, ease: 'none', onComplete: finish });
          return;
        }
        const hero = document.querySelector<HTMLElement>('.hero');
        const grow = el.querySelector<SVGGElement>('.pre-grow')!;
        const crease = el.querySelector<SVGPathElement>('.pre-crease')!;
        const rim = el.querySelector<SVGEllipseElement>('.pre-rim-e')!;
        const rimSvg = el.querySelector<SVGSVGElement>('.pre-rim')!;
        if (!hero) { pre.reveal(); gsap.to(el, { autoAlpha: 0, duration: 0.4, onComplete: finish }); return; }

        // l'apertura: ellisse centrata sulla ciliegia, che prima è un seme alto (ry > rx) e poi si allarga a tutto schermo
        const o = { t: 0 };
        const geo = { cx: 0, cy: 0, rx0: 0, ry0: 0, rx1: 0, ry1: 0 };
        const eY = gsap.parseEase('power3.inOut');
        const eX = gsap.parseEase('power2.inOut');
        const paint = () => {
          const ty = o.t, tx = Math.min(1, Math.max(0, (o.t - 0.1) / 0.9));
          const rx = geo.rx0 + (geo.rx1 - geo.rx0) * eX(tx);
          const ry = geo.ry0 + (geo.ry1 - geo.ry0) * eY(ty);
          hero.style.clipPath = `ellipse(${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${geo.cx.toFixed(1)}px ${geo.cy.toFixed(1)}px)`;
          rim.setAttribute('transform', `translate(${geo.cx.toFixed(1)} ${geo.cy.toFixed(1)}) scale(${rx.toFixed(1)} ${ry.toFixed(1)})`);
        };
        const handover = () => {
          // misura la ciliegia (già seme) e prepara l'ellisse della hero con la stessa forma
          const b = grow.getBoundingClientRect();
          const h = hero.getBoundingClientRect();
          geo.cx = b.left + b.width / 2 - h.left;
          geo.cy = b.top + b.height / 2 - h.top;
          geo.rx0 = b.width / 2; geo.ry0 = b.height / 2;
          geo.rx1 = Math.max(geo.cx, h.width - geo.cx) * Math.SQRT2 * 1.05 + 4;
          geo.ry1 = Math.max(geo.cy, h.height - geo.cy) * Math.SQRT2 * 1.05 + 4;
          o.t = 0; paint();
          gsap.set(el, { backgroundColor: 'transparent' });
          gsap.set('.pre-bg, .pre-grow', { autoAlpha: 0 });
          gsap.set(rimSvg, { autoAlpha: 1 });
        };

        const tl = gsap.timeline({ onComplete: () => { hero.style.clipPath = ''; finish(); } });
        tl.to('.pre-meta, .pre-kicker, .pre-rest, .pre-main-stem, .pre-calyx', { autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 0)
          // la ciliegia matura cresce e si fa seme: profilo stretto e alto, fessura che si disegna
          .to(grow, { scale: 2.5, duration: 0.5, ease: 'power2.inOut', svgOrigin: `${MAIN.cx} ${MAIN.cy}` }, 0.05)
          .to(grow, { scaleX: 1.98, scaleY: 2.7, duration: 0.3, ease: 'sine.inOut', svgOrigin: `${MAIN.cx} ${MAIN.cy}` }, 0.3)
          .fromTo(crease, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.3, ease: 'sine.inOut' }, 0.25)
          .add(handover, 0.62)
          .add(() => pre.reveal(), 0.66)
          .to(o, { t: 1, duration: 1.25, ease: 'none', onUpdate: paint }, 0.62)
          .to(rimSvg, { autoAlpha: 0, duration: 0.5, ease: 'power1.in' }, 1.35);
      });
    }, el);
    return () => { dead = true; off(); ctx.revert(); };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="pre" data-preloader data-state="loading">
      <div className="pre-bg" aria-hidden="true" />
      <svg className="pre-art" viewBox="0 0 360 520" aria-hidden="true" focusable="false">
        <g className="pre-rest">
          <line className="pre-ground" x1="40" y1="470" x2="320" y2="470" />
          <g className="pre-roots">
            <path d="M180 470 C 176 486, 168 496, 158 504" pathLength={1} />
            <path d="M180 470 C 182 488, 188 498, 198 506" pathLength={1} />
            <path d="M178 472 C 170 480, 150 484, 140 482" pathLength={1} />
          </g>
          <ellipse className="pre-bean" cx="180" cy="466" rx="15" ry="8.5" transform="rotate(-8 180 466)" />
          <path className="pre-stem" d="M180 462 C 176 410, 186 350, 181 300 S 176 200, 184 150" pathLength={1} />
          {NODES.map((n, i) => (
            [1, -1].map((side) => {
              const a = side === 1 ? n.a : -n.a;
              const k = (side === 1 ? -90 : 90) - a;
              return (
                <g key={`${i}${side}`} className="pre-leaf" style={{ ['--y' as string]: `${n.y}px`, ['--s' as string]: n.s, ['--a' as string]: a, ['--k' as string]: k, ['--sx' as string]: side, ['--t' as string]: n.t }}>
                  <path d={LEAF} className="pre-blade" />
                  <path d="M3 0 L92 -0.5" className="pre-rib" />
                </g>
              );
            })
          ))}
          {FRUITS.map((f, i) => (
            <g key={i}>
              <path className="pre-ped" d={f.d} pathLength={1} />
              <circle className="pre-cherry pre-fruit" cx={f.cx} cy={f.cy} r={f.r} style={{ ['--lag' as string]: f.lag }} />
            </g>
          ))}
        </g>
        <path className="pre-ped pre-main-stem" d={MAIN.d} pathLength={1} />
        <g className="pre-grow">
          <circle className="pre-cherry pre-fruit pre-main" cx={MAIN.cx} cy={MAIN.cy} r={MAIN.r} />
          <path className="pre-crease" d={`M${MAIN.cx} ${MAIN.cy - MAIN.r + 2} C ${MAIN.cx + 10} ${MAIN.cy - 9}, ${MAIN.cx - 10} ${MAIN.cy + 7}, ${MAIN.cx} ${MAIN.cy + MAIN.r - 2}`} pathLength={1} />
        </g>
        <path className="pre-calyx" d={`M${MAIN.cx - 5} ${MAIN.cy - MAIN.r + 1} L${MAIN.cx} ${MAIN.cy - MAIN.r - 5} L${MAIN.cx + 5} ${MAIN.cy - MAIN.r + 1}Z`} />
      </svg>
      <svg className="pre-rim" width="100%" height="100%" aria-hidden="true" focusable="false">
        <ellipse className="pre-rim-e" cx="0" cy="0" rx="1" ry="1" vectorEffect="non-scaling-stroke" />
      </svg>
      <p className="pre-kicker" aria-hidden="true">BrasCafè · Napoli · dal 1936</p>
      <p className="pre-meta" aria-hidden="true">
        <em className="pre-stage" ref={stage}>il seme</em>
        <span className="pre-pct mono" ref={pct}>000</span>
      </p>
      <span className="pre-sr" data-pre-status role="status" aria-live="polite">Caricamento di BrasCafè</span>
    </div>
  );
}
