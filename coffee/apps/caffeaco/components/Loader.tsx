'use client';
// Loading di Caffè ACO — «carta nautica»: su una carta fredda (carta e inchiostro, graticolo, isobate, rosa dei venti)
// la linea di rotta si disegna con il progresso REALE del caricamento (`--pre` del kit), la prua del segnavia la
// percorre, le sette tappe del sito si accendono, le coordinate scorrono in Courier Prime e il fascio di un faro ruota.
// A caricamento concluso l'inchiostro svanisce e un velo di nebbia sale dal basso scoprendo il porto della hero.
//
// VERITÀ: la carta e la rotta sono DECORATIVE (lo dice anche la nota in alto a sinistra). Le uniche coordinate vere sono
// quelle di Genova (partenza) e Ovada (approdo), da docs/RESEARCH.md; quelle che scorrono in mezzo sono un'interpolazione
// di regia, non una tratta. Il legame con Genova è biografico (il ricordo di Nino, anni '30), non una rotta commerciale.
//
// CLS: si animano solo transform, opacity, clip-path, stroke-dashoffset, offset-distance e proprietà di sola pittura.
// Le scritte che cambiano (coordinate, tappa, percentuale) stanno in riquadri a larghezza fissa (carattere monospazio).
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap } from '@lab/kit/motion';
import { getPreloader } from '@lab/kit/preloader';
import { WAYPOINTS } from './data';

type Layout = {
  vb: [number, number];
  pts: [number, number][];
  d: string;
  fr: number[]; // frazione della lunghezza della rotta in cui cade ogni tappa (misurata sulla curva)
  beam: number; // raggio del fascio
  rose: [number, number, number];
  lines: string[];
  loops: string[];
  names: { x: number; y: number; anchor: 'start' | 'end' | 'middle'; t: string; c: string }[];
  nums: [number, number][];
};

// Percorso: curva di Catmull-Rom passante per le sette tappe (frazioni calcolate sulla lunghezza reale della curva).
// Geografia: nord in alto; Ovada è a nord-ovest di Genova, quindi la rotta sale verso sinistra.
const WIDE: Layout = {
  vb: [1600, 900],
  pts: [[1150, 640], [1010, 590], [890, 500], [950, 380], [800, 325], [650, 365], [520, 235]],
  d: 'M1150 640 C1126.7 631.7 1053.3 613.3 1010 590 C966.7 566.7 900 535 890 500 C880 465 965 409.2 950 380 C935 350.8 850 327.5 800 325 C750 322.5 696.7 380 650 365 C603.3 350 541.7 256.7 520 235',
  fr: [0, 0.157, 0.318, 0.465, 0.638, 0.804, 1],
  beam: 560,
  rose: [1390, 170, 64],
  lines: [
    'M-20 780 C220 700 380 820 640 760 S1000 700 1240 790 S1500 760 1640 700',
    'M-20 845 C260 790 420 885 700 830 S1060 790 1300 862 S1520 842 1640 800',
    'M-20 175 C180 235 380 125 560 175 S800 65 1020 125 S1320 65 1640 135',
    'M-20 105 C220 155 400 65 600 105 S900 25 1100 65 S1400 15 1640 65',
  ],
  loops: [
    'M1180 300 C1230 250 1320 270 1330 340 S1270 430 1200 410 S1140 340 1180 300Z',
    'M1215 322 C1245 297 1290 307 1295 347 S1260 397 1225 387 S1195 347 1215 322Z',
  ],
  names: [
    { x: 1150, y: 690, anchor: 'middle', t: 'Genova', c: '44°24′N 08°55′E' },
    { x: 520, y: 195, anchor: 'middle', t: 'Ovada', c: '44°38′N 08°39′E' },
  ],
  nums: [[22, -16], [-24, -14], [-24, -14], [24, 12], [-6, -26], [-26, 16], [30, 6]],
};

const TALL: Layout = {
  vb: [390, 844],
  pts: [[262, 650], [190, 584], [262, 512], [176, 442], [250, 372], [160, 312], [112, 252]],
  d: 'M262 650 C250 639 190 607 190 584 C190 561 264.3 535.7 262 512 C259.7 488.3 178 465.3 176 442 C174 418.7 252.7 393.7 250 372 C247.3 350.3 183 332 160 312 C137 292 120 262 112 252',
  fr: [0, 0.163, 0.335, 0.521, 0.694, 0.874, 1],
  beam: 380,
  rose: [318, 304, 30],
  lines: [
    'M-10 760 C70 730 120 790 200 760 S320 730 400 760',
    'M-10 800 C80 780 140 830 220 800 S330 785 400 805',
    'M-10 205 C60 230 120 190 190 210 S320 190 400 215',
  ],
  loops: ['M40 480 C60 440 110 440 120 480 S90 540 60 530 S28 505 40 480Z'],
  names: [
    { x: 262, y: 686, anchor: 'middle', t: 'Genova', c: '44°24′N 08°55′E' },
    { x: 112, y: 222, anchor: 'middle', t: 'Ovada', c: '44°38′N 08°39′E' },
  ],
  nums: [[18, -12], [-18, -12], [18, -12], [-18, -12], [18, -12], [-18, -12], [18, 4]],
};
const beamWedge = (R: number, a1: number, a2: number) => {
  const p = (a: number) => `${(R * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(R * Math.sin((a * Math.PI) / 180)).toFixed(1)}`;
  return `M0 0 L${p(a1)} A${R} ${R} 0 0 1 ${p(a2)}Z`;
};

function Chart({ L, id, cls }: { L: Layout; id: string; cls: string }) {
  const [rx, ry, rr] = L.rose;
  const [sx, sy] = L.pts[0];
  const R = L.beam;
  return (
    <svg className={`pre__svg ${cls}`} viewBox={`0 0 ${L.vb[0]} ${L.vb[1]}`} preserveAspectRatio="xMidYMid meet" focusable="false">
      <defs>
        <radialGradient id={`${id}-beam`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={R}>
          <stop offset="0" stopColor="#1d2e38" stopOpacity="0.5" />
          <stop offset="1" stopColor="#1d2e38" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-lamp`}>
          <stop offset="0" stopColor="#f2b266" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#e39a48" stopOpacity="0.55" />
          <stop offset="1" stopColor="#e39a48" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* isobate e curve di livello */}
      <g className="pre__bathy">
        {L.lines.map((d) => <path key={d} d={d} />)}
        {L.loops.map((d) => <path key={d} d={d} />)}
      </g>
      {/* rosa dei venti: il nord è in alto */}
      <g className="pre__rose" transform={`translate(${rx} ${ry})`}>
        <circle r={rr} />
        <circle r={rr * 0.62} className="pre__dash" />
        <path d={`M0 ${-rr} L${rr * 0.18} ${-rr * 0.18} L${rr} 0 L${rr * 0.18} ${rr * 0.18} L0 ${rr} L${-rr * 0.18} ${rr * 0.18} L${-rr} 0 L${-rr * 0.18} ${-rr * 0.18}Z`} className="pre__star" />
        <text y={-rr - 8} textAnchor="middle" className="pre__t pre__t--n">N</text>
      </g>
      {/* rotta pianificata (tratteggio) e rotta percorsa (si disegna con --pre) */}
      <path className="pre__plan" d={L.d} />
      <path className="pre__draw" d={L.d} pathLength={1} />
      {/* tappe: anello sempre presente, punto e numero che si accendono quando la rotta le raggiunge */}
      {L.pts.map(([x, y], i) => (
        <g key={i} className="pre__wp" style={{ ['--t' as string]: L.fr[i] } as CSSProperties}>
          <circle className="pre__wp-ring" cx={x} cy={y} r={8} />
          <circle className="pre__wp-dot" cx={x} cy={y} r={4.2} />
          <text className="pre__t pre__t--n" x={x + L.nums[i][0]} y={y + L.nums[i][1]} textAnchor="middle">{WAYPOINTS[i].n}</text>
        </g>
      ))}
      {L.names.map((n) => (
        <text key={n.t} className="pre__t pre__t--place" x={n.x} y={n.y} textAnchor={n.anchor}>
          <tspan className="pre__place">{n.t}</tspan>
          <tspan x={n.x} dy="1.35em" className="pre__c">{n.c}</tspan>
        </text>
      ))}
      {/* faro alla partenza: il fascio ruota, la lampada si accende (calda) all'uscita */}
      <g transform={`translate(${sx} ${sy})`}>
        <circle className="pre__lamp" r={90} fill={`url(#${id}-lamp)`} />
        <g className="pre__beam">
          <path d={beamWedge(R, -7, 0)} fill={`url(#${id}-beam)`} opacity="0.55" />
          <path d={beamWedge(R, -16, -7)} fill={`url(#${id}-beam)`} opacity="0.3" />
          <path d={beamWedge(R, -30, -16)} fill={`url(#${id}-beam)`} opacity="0.14" />
          <line x1="0" y1="0" x2={R} y2="0" className="pre__beam-edge" />
        </g>
        <circle r="9" className="pre__tower" />
        <circle r="3.2" className="pre__tower-core" />
      </g>
      {/* prua del segnavia: segue la rotta con offset-distance (solo transform) */}
      <path className="pre__prow" d="M10 0 L-7 6.5 L-3 0 L-7 -6.5Z" style={{ offsetPath: `path("${L.d}")` }} />
    </svg>
  );
}

export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const lat = useRef<HTMLSpanElement>(null);
  const lon = useRef<HTMLSpanElement>(null);
  const leg = useRef<HTMLSpanElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const pre = getPreloader({ min: 1500 });
    const tall = window.matchMedia('(max-width: 767px), (max-aspect-ratio: 4/5)').matches;
    const fr = (tall ? TALL : WIDE).fr;
    let last = '';
    // coordinate che scorrono da Genova (44°24′N 08°55′E) a Ovada (44°38′N 08°39′E): interpolazione decorativa,
    // ai due estremi coincide con i valori verificati (decimali .000)
    const off = pre.subscribe((p) => {
      const m = (v: number) => v.toFixed(3).padStart(6, '0');
      const a = `44°${m(24 + 14 * p)}′N`;
      const o = `008°${m(55 - 16 * p)}′E`;
      let i = 0;
      while (i < fr.length - 1 && p + 1e-6 >= fr[i + 1]) i++;
      const lg = `${WAYPOINTS[i].n} · ${WAYPOINTS[i].label}`;
      const pc = String(Math.round(p * 100)).padStart(3, '0');
      const key = a + o + lg + pc;
      if (key === last) return;
      last = key;
      if (lat.current) lat.current.textContent = a;
      if (lon.current) lon.current.textContent = o;
      if (leg.current) leg.current.textContent = lg;
      if (pct.current) pct.current.textContent = pc;
    });

    let cancelled = false;
    let armTimer = 0;
    const finish = () => { pre.release(); setGone(true); };
    const ctx = gsap.context(() => {
      // se la hero non ha ancora preparato gli stati iniziali dell'ingresso (CPU lenta) si attende un attimo, mai più di 2,5 s
      const armed = () => new Promise<void>((res) => {
        if (pre.reduced || pre.skip || document.documentElement.dataset.heroArmed === '1') return res();
        window.addEventListener('aco:armed', () => res(), { once: true });
        armTimer = window.setTimeout(res, 2500);
      });
      pre.ready.then(armed).then(() => {
        if (cancelled) return;
        if (pre.skip || pre.reduced) {
          // deep link o reduced-motion: nessun movimento, solo una dissolvenza breve
          pre.reveal();
          gsap.to(el, { autoAlpha: 0, duration: pre.skip ? 0.2 : 0.4, ease: 'none', onComplete: finish });
          return;
        }
        // USCITA «nebbia che si alza»: l'inchiostro svanisce nella foschia, la lampada del faro si accende (freddo → caldo),
        // poi un velo sfumato sale dal basso scoprendo il porto; due banchi di foschia lo seguono in parallasse.
        const tl = gsap.timeline({ onComplete: finish });
        tl.to('.pre__lamp', { opacity: 1, scale: 1.25, duration: 0.5, ease: 'power2.out', transformOrigin: '50% 50%' }, 0)
          .to('.pre__lamp', { opacity: 0, scale: 2.2, duration: 0.9, ease: 'power1.out' }, 0.5)
          .to('.pre__chart', { opacity: 0, y: -26, duration: 0.65, ease: 'power2.in' }, 0.15)
          .to('.pre__veil', { yPercent: -100, duration: 1.3, ease: 'power3.inOut' }, 0.45)
          .fromTo('.pre__mist--a', { yPercent: 0, xPercent: -4 }, { yPercent: -330, xPercent: 6, duration: 1.3, ease: 'power2.inOut' }, 0.5)
          .fromTo('.pre__mist--b', { yPercent: 0, xPercent: 5 }, { yPercent: -360, xPercent: -7, duration: 1.25, ease: 'power2.inOut' }, 0.6)
          // a metà velo la hero è già scoperta nella parte bassa: parte il suo ingresso
          .add(() => pre.reveal(), 0.95);
      });
    }, el);
    return () => { cancelled = true; window.clearTimeout(armTimer); off(); ctx.revert(); };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="pre" data-preloader data-state="loading">
      <div className="pre__veil" aria-hidden="true" />
      <div className="pre__chart" aria-hidden="true">
        <i className="pre__tk pre__tk--t" /><i className="pre__tk pre__tk--b" /><i className="pre__tk pre__tk--l" /><i className="pre__tk pre__tk--r" />
        <Chart L={WIDE} id="w" cls="pre__svg--wide" />
        <Chart L={TALL} id="t" cls="pre__svg--tall" />
        <div className="pre__head">
          <p className="pre__kicker">Caffè ACO · Diario di bordo</p>
          <p className="pre__note">Carta decorativa: la rotta non rappresenta tratte reali.</p>
        </div>
        <div className="pre__cart">
          <div className="pre__brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/logo-aco.webp" alt="" width={44} height={44} decoding="async" />
            <span><b>Caffè ACO</b><i>The Coffee Voyage</i></span>
          </div>
          <p className="pre__coords"><span ref={lat}>44°24.000′N</span><span ref={lon}>008°55.000′E</span></p>
          <p className="pre__row">
            <span className="pre__leg" ref={leg}>00 · Partenza</span>
            <span className="pre__pct"><span ref={pct}>000</span>%</span>
          </p>
        </div>
      </div>
      <div className="pre__mist pre__mist--a" aria-hidden="true" />
      <div className="pre__mist pre__mist--b" aria-hidden="true" />
      <span className="pre__sr" data-pre-status role="status" aria-live="polite">Caricamento di Caffè ACO, The Coffee Voyage</span>
    </div>
  );
}
