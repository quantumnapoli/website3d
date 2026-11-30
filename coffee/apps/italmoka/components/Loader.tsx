'use client';
// Loading di Italmoka — «la miccia»: nel buio una scintilla accende una miccia che brucia da sinistra a destra
// con il progresso REALE (font, poster della hero). Dove passa la scintilla le lettere di «ITALMOKA» si accendono
// (brace → avorio) e salgono braci. Quando la miccia arriva in fondo la testa avvampa e un bagliore caldo e
// sfumato cresce fino a inondare lo schermo; poi si ritira verso il centro e si dissolve, scoprendo la hero.
// Solo transform / opacity (e colore via custom property): niente animazioni di layout.
import { useEffect, useRef, useState } from 'react';
import { gsap } from '@lab/kit/motion';
import { getPreloader } from '@lab/kit/preloader';

const ROWS = ['ITAL', 'MOKA'];
// braci: posizione lungo la miccia (0..1), deriva orizzontale, salita, durata, ritardo, diametro (px).
// Le prime 9 sono ben distribuite: su mobile le altre si nascondono.
const EMBERS: [number, number, number, number, number, number][] = [
  [0.08, -18, -34, 3.4, 0.0, 3],
  [0.22, 14, -46, 4.1, 0.9, 4],
  [0.36, -10, -30, 3.1, 0.4, 3],
  [0.5, 22, -52, 4.6, 1.5, 4],
  [0.64, -16, -38, 3.6, 0.2, 3],
  [0.78, 12, -48, 4.3, 1.1, 4],
  [0.9, -20, -32, 3.2, 0.6, 3],
  [0.15, 20, -40, 3.9, 2.0, 2],
  [0.43, -24, -44, 4.4, 1.8, 2],
  [0.29, 10, -36, 3.5, 2.4, 2],
  [0.57, -12, -50, 4.8, 0.7, 3],
  [0.71, 18, -34, 3.3, 2.1, 2],
  [0.84, -8, -42, 4.0, 1.3, 3],
  [0.97, 6, -30, 3.0, 2.6, 2],
];
const SPARKS: [number, number, number][] = [
  [-26, -34, 0.0], [-14, -48, 0.12], [-38, -18, 0.25], [-8, -26, 0.38], [-30, -44, 0.5], [-20, -10, 0.62], [-44, -30, 0.74],
];

export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const fuse = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLSpanElement>(null);
  const pct = useRef<HTMLElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const fuseEl = fuse.current!;
    const pre = getPreloader({ min: 1500 });
    let fw = fuseEl.offsetWidth;

    // posizione di ogni lettera lungo la miccia (0..1): il CSS la usa per accenderla al passaggio della scintilla
    const measure = () => {
      fw = fuseEl.offsetWidth || 1;
      const left = fuseEl.getBoundingClientRect().left;
      el.querySelectorAll<HTMLElement>('.pre__l').forEach((l) => {
        const r = l.getBoundingClientRect();
        const a = Math.min(1, Math.max(0, (r.left + r.width / 2 - left) / fw));
        l.style.setProperty('--a', a.toFixed(3));
      });
    };
    measure();
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure, () => {});

    el.querySelector('.pre__meta')?.classList.add('is-live');
    let lastPct = -1;
    const off = pre.subscribe((p) => {
      const n = Math.round(p * 100);
      if (n !== lastPct && pct.current) { lastPct = n; pct.current.textContent = String(n); }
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
        // il bagliore nasce dalla testa della miccia (fine della corsa) e viaggia verso il centro mentre cresce
        const hr = head.current!.getBoundingClientRect();
        const ox = hr.left - window.innerWidth / 2;
        const oy = hr.top - window.innerHeight / 2;
        const tl = gsap.timeline({ onComplete: finish });
        tl
          // 0 — la miccia è consumata: la testa avvampa, il resto si ritira nel buio
          .to('.pre__core', { scale: 2.8, duration: 0.24, ease: 'power2.out' }, 0)
          .to('.pre__meta', { autoAlpha: 0, duration: 0.3, ease: 'power1.in' }, 0)
          // 0.1 — inondazione di luce: radiale, sfumata, cresce fino a coprire tutto
          .fromTo('.pre__flood', { x: ox, y: oy, scale: 0.05, autoAlpha: 1 }, { x: 0, y: 0, scale: 1.25, duration: 0.9, ease: 'power3.in' }, 0.1)
          // 1.0 — a schermo pieno di luce: via la scena, via il fondo nero, parte l'ingresso della hero
          .set('.pre__scene', { autoAlpha: 0 }, 1.0)
          .set(el, { backgroundColor: 'transparent' }, 1.0)
          .add(() => pre.reveal(), 1.0)
          // 1.0 → 1.75 — la luce si ritira verso il centro (dove si accende il titolo) e si dissolve
          .to('.pre__flood', { scale: 0.5, duration: 0.75, ease: 'power2.out' }, 1.0)
          .to('.pre__flood', { autoAlpha: 0, duration: 0.7, ease: 'power1.inOut' }, 1.05);
      });
    }, el);
    return () => { off(); window.removeEventListener('resize', measure); ctx.revert(); };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="pre" data-preloader data-state="loading">
      <div className="pre__scene" aria-hidden="true">
        <div className="pre__room" />
        <p className="pre__word">
          {ROWS.map((row, r) => (
            <span className="pre__row" key={row}>
              {row.split('').map((c, i) => (
                <span className="pre__l" data-c={c} key={`${r}${i}`}>{c}</span>
              ))}
            </span>
          ))}
        </p>
        <div className="pre__fuse" ref={fuse}>
          <i className="pre__cord" />
          <i className="pre__burn" />
          {EMBERS.map(([f, dx, dy, d, del, s], i) => (
            <span className="pre__em" key={i} style={{ ['--f' as string]: f }}>
              <i style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}vh`, ['--d' as string]: `${d}s`, ['--del' as string]: `${del}s`, ['--s' as string]: `${s}px` }} />
            </span>
          ))}
          <span className="pre__head" ref={head}>
            <i className="pre__glow" />
            <i className="pre__core" />
            {SPARKS.map(([sx, sy, sd], i) => (
              <i className="pre__sp" key={i} style={{ ['--sx' as string]: `${sx}px`, ['--sy' as string]: `${sy}px`, ['--sd' as string]: `${sd}s` }} />
            ))}
          </span>
        </div>
        <p className="pre__meta">
          <span className="pre__pct"><b ref={pct}>0</b><small>%</small></span>
          <span className="pre__cap">Tostato a legna · Napoli</span>
        </p>
      </div>
      <div className="pre__flood" aria-hidden="true" />
      <span className="pre__sr" data-pre-status role="status" aria-live="polite">Caricamento di Italmoka</span>
    </div>
  );
}
