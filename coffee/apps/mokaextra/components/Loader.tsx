'use client';
// Loading di Moka Extra — «Sipario»: velluto bordeaux a sipario chiuso, il monogramma (disco, ovale e tre stelle del
// marchio) viene «ricamato» da un filo d'oro che si disegna con il progresso reale (--pre); riflessi di luce scorrono
// sul tessuto. A caricamento concluso le due ante si aprono in orizzontale (si raccolgono ai lati, con ombra sul
// bordo interno) e scoprono la hero. Solo transform/opacity: nessuna proprietà di layout viene animata.
import { useEffect, useRef, useState } from 'react';
import { gsap } from '@lab/kit/motion';
import { getPreloader } from '@lab/kit/preloader';

// ── geometria del monogramma (unità: disco r = 150, origine al centro del disco; il disco sta sulla cucitura) ──
const R = 150;
const circle = (r: number) => `M0 ${-r} A${r} ${r} 0 1 1 0 ${r} A${r} ${r} 0 1 1 0 ${-r}Z`;
const OV = { rx: 128, ry: 78, rot: 16 };
const oval = (() => {
  const a = (OV.rot * Math.PI) / 180;
  const x = OV.rx * Math.cos(a);
  const y = OV.rx * Math.sin(a);
  const f = (n: number) => n.toFixed(2);
  return `M${f(-x)} ${f(-y)} A${OV.rx} ${OV.ry} ${OV.rot} 0 1 ${f(x)} ${f(y)} A${OV.rx} ${OV.ry} ${OV.rot} 0 1 ${f(-x)} ${f(-y)}Z`;
})();
const star = (cx: number, cy: number, big: number, small: number) => {
  const p: string[] = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? small : big;
    p.push(`${(cx + Math.cos(ang) * rad).toFixed(2)} ${(cy + Math.sin(ang) * rad).toFixed(2)}`);
  }
  return `M${p.join('L')}Z`;
};
const STARS: [number, number][] = [[178, -68], [184, 0], [178, 68]];

// finestre del filo: ogni forma si disegna in un tratto del progresso (a = inizio, w = durata)
const WIN = {
  ring: [0, 0.34], oval: [0.34, 0.24], inner: [0.58, 0.2], s0: [0.78, 0.07], s1: [0.85, 0.07], s2: [0.92, 0.07],
} as const;
const TRACK = [WIN.ring, WIN.oval, WIN.inner, WIN.s0, WIN.s1, WIN.s2];
const w = (k: keyof typeof WIN) => ({ ['--a' as string]: WIN[k][0], ['--w' as string]: WIN[k][1] }) as React.CSSProperties;

function Monogram({ k }: { k: 'l' | 'r' }) {
  return (
    <svg className="pre-mono" viewBox="-210 -170 420 340" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`pg-${k}`} gradientUnits="userSpaceOnUse" x1="-150" y1="-150" x2="150" y2="150">
          <stop offset="0" stopColor="#b8955a" />
          <stop offset="0.3" stopColor="#f3dca6" />
          <stop offset="0.52" stopColor="#d9b26e" />
          <stop offset="0.72" stopColor="#fff2d2" />
          <stop offset="1" stopColor="#b8955a" />
        </linearGradient>
        <radialGradient id={`ph-${k}`}>
          <stop offset="0" stopColor="#fff4da" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#f3dca6" stopOpacity="0.35" />
          <stop offset="1" stopColor="#d9b26e" stopOpacity="0" />
        </radialGradient>
        <mask id={`pm-${k}`} maskUnits="userSpaceOnUse" x="-210" y="-170" width="420" height="340">
          <path className="pre-t" pathLength={1} data-t="2" d={circle(138)} fill="none" stroke="#fff" strokeWidth="8" style={w('inner')} />
        </mask>
      </defs>
      {/* ombra del filo (rilievo del ricamo) */}
      <g className="pre-sh" transform="translate(1.6 2.4)">
        <path className="pre-t" pathLength={1} d={circle(R)} style={w('ring')} />
        <path className="pre-t" pathLength={1} d={oval} style={w('oval')} />
        <circle r="138" className="pre-stitch" mask={`url(#pm-${k})`} />
        {STARS.map(([x, y], i) => (
          <path key={i} className="pre-t" pathLength={1} d={star(x, y, 25, 10.5)} style={w(`s${i}` as 's0')} />
        ))}
      </g>
      {/* filo d'oro */}
      <g stroke={`url(#pg-${k})`}>
        <path className="pre-t pre-t-main" pathLength={1} data-t="0" d={circle(R)} style={w('ring')} />
        <path className="pre-t" pathLength={1} data-t="1" d={oval} style={w('oval')} strokeWidth="1.5" />
        <circle r="138" className="pre-stitch pre-stitch-g" mask={`url(#pm-${k})`} />
        {STARS.map(([x, y], i) => (
          <path
            key={i}
            className="pre-t pre-star"
            pathLength={1}
            data-t={3 + i}
            d={star(x, y, 25, 10.5)}
            style={{ ...w(`s${i}` as 's0'), ['--f' as string]: WIN[`s${i}` as 's0'][0] + WIN[`s${i}` as 's0'][1] * 0.6 }}
          />
        ))}
      </g>
      {/* punta dell'ago: segue il filo mentre si disegna */}
      <g className="pre-tip">
        <circle className="pre-tip-halo" r="15" fill={`url(#ph-${k})`} />
        <circle className="pre-tip-dot" r="2.6" fill="#fff4da" />
      </g>
    </svg>
  );
}

export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const pre = getPreloader({ min: 1600, images: '.nav-mono img' });

    // punta dell'ago: posizione sul tratto in corso (calcolata una volta sola dalle lunghezze)
    const paths = Array.from(el.querySelectorAll<SVGGeometryElement>('.pre-door-l [data-t]')).sort((a, b) => Number(a.dataset.t) - Number(b.dataset.t));
    const lens = paths.map((p) => p.getTotalLength());
    const tips = Array.from(el.querySelectorAll<SVGGElement>('.pre-tip'));
    const dots = tips.map((g) => Array.from(g.querySelectorAll('circle')));
    let lastIdx = 0;
    const off = pre.subscribe((p) => {
      if (pct.current) pct.current.textContent = String(Math.round(p * 100));
      let idx = 0;
      TRACK.forEach((t, i) => { if (p >= t[0]) idx = i; });
      const f = Math.min(1, Math.max(0, (p - TRACK[idx][0]) / TRACK[idx][1]));
      if (paths[idx]) {
        const pt = paths[idx].getPointAtLength(lens[idx] * f);
        if (idx !== lastIdx || p < 1) dots.forEach((cs) => cs.forEach((c) => { c.setAttribute('cx', pt.x.toFixed(2)); c.setAttribute('cy', pt.y.toFixed(2)); }));
        lastIdx = idx;
      }
      const vis = p > 0.012 && p < 0.985 ? '1' : '0';
      tips.forEach((g) => { if (g.style.opacity !== vis) g.style.opacity = vis; });
    });

    const ctx = gsap.context(() => {
      pre.ready.then(() => {
        const finish = () => { pre.release(); setGone(true); };
        if (pre.skip || pre.reduced) {
          // deep link o reduced-motion: nessun movimento, solo una dissolvenza breve
          pre.reveal();
          gsap.to(el, { autoAlpha: 0, duration: pre.skip ? 0.2 : 0.4, ease: 'none', onComplete: finish });
          return;
        }
        const tl = gsap.timeline({ onComplete: finish });
        tl.to('.pre-meta', { autoAlpha: 0, duration: 0.45, ease: 'power1.in' }, 0)
          .to('.pre-fx', { autoAlpha: 0, duration: 0.7, ease: 'power1.in' }, 0)
          // il filo ha chiuso il disegno: le ante si aprono e si raccolgono ai lati (drappeggio)
          .to('.pre-fold', { opacity: 1, duration: 0.9, ease: 'sine.in' }, 0.3)
          .to('.pre-door-l', { xPercent: -100, scaleX: 0.7, transformOrigin: '0% 50%', duration: 1.45, ease: 'power2.inOut' }, 0.25)
          .to('.pre-door-r', { xPercent: 100, scaleX: 0.7, transformOrigin: '100% 50%', duration: 1.45, ease: 'power2.inOut' }, 0.3)
          .to('.pre-cast', { opacity: 0, duration: 0.7, ease: 'sine.in' }, 1.05)
          // a ante appena socchiuse parte l'ingresso della hero
          .add(() => pre.reveal(), 0.5);
      });
    }, el);
    return () => { off(); ctx.revert(); };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="pre" data-preloader data-state="loading">
      <div className="pre-door pre-door-l" aria-hidden="true">
        <div className="pre-cloth"><div className="pre-fold" /><div className="pre-edge" /><Monogram k="l" /></div>
        <div className="pre-cast" />
      </div>
      <div className="pre-door pre-door-r" aria-hidden="true">
        <div className="pre-cloth"><div className="pre-fold" /><div className="pre-edge" /><Monogram k="r" /></div>
        <div className="pre-cast" />
      </div>
      <div className="pre-fx" aria-hidden="true">
        <i className="pre-glow" />
        <div className="pre-sheen"><i /><i /></div>
      </div>
      <div className="pre-meta" aria-hidden="true">
        <p className="pre-word"><span>Moka</span><span>Extra</span></p>
        <p className="pre-sub">
          <span className="pre-folio">Arezzo, MCMLXXXIII</span>
          <span className="pre-pct"><span ref={pct}>0</span><small>%</small></span>
        </p>
      </div>
      <span className="pre-sr" data-pre-status role="status" aria-live="polite">Caricamento di Moka Extra · The Velvet Experience</span>
    </div>
  );
}
