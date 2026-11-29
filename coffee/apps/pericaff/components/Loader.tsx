'use client';
// Loading di Pericaff — «cartello di testa»: il film leader che precede ogni pellicola.
// Dentro il formato 2.39:1 (bande nere, le stesse del letterbox della hero) un cerchio con mirino, un'ago rosso
// che spazza e il conto alla rovescia 8 → 2 guidato dal progresso REALE del caricamento (font, poster della hero).
// Graffi e grana in bianco e nero. All'uscita: un solo flash di fotogramma (bianco, breve), poi le bande si aprono
// dal formato cinema al pieno schermo scoprendo la hero. Solo transform/opacity: nessuna animazione di layout.
import { useEffect, useRef, useState } from 'react';
import { gsap } from '@lab/kit/motion';
import { getPreloader } from '@lab/kit/preloader';

const FIRST = 8; // il conto parte da 8…
const LAST = 2; // …e si ferma a 2 (come i cartelli di testa: il «2» è l'ultimo numero prima del buio)
const STEPS = FIRST - LAST + 1; // 7 numeri

export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const sweep = useRef<HTMLDivElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const pre = getPreloader({ min: 1700 });
    let shown = -1;
    let lastPct = -1;
    const off = pre.subscribe((p) => {
      // un numero ogni 1/7 di progresso; l'ago, come nei veri cartelli di testa, gira a velocità costante (anche con la rete lenta il loading resta vivo)
      const x = Math.min(STEPS - 1e-6, p * STEPS);
      const n = FIRST - Math.floor(x);
      if (n !== shown) { shown = n; if (num.current) num.current.textContent = String(n); }
      if (sweep.current) sweep.current.style.transform = `rotate(${(((performance.now() / 1150) % 1) * 360).toFixed(1)}deg)`;
      const q = Math.round(p * 100);
      if (q !== lastPct) { lastPct = q; if (pct.current) pct.current.textContent = String(q); }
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
        const tl = gsap.timeline({ onComplete: finish, defaults: { ease: 'none' } });
        tl
          // il «2» tiene un attimo, poi il fotogramma bianco: UN solo flash, ~2 fotogrammi pieni e un rapido decadimento
          .set('.pre-flash', { autoAlpha: 1 }, 0.16)
          .set('.pre-gfx', { autoAlpha: 0 }, 0.16)
          .set('.pre-window', { backgroundColor: 'rgba(0,0,0,0)' }, 0.16)
          .set('.pre-grain', { opacity: 0.18 }, 0.16)
          .to('.pre-flash', { opacity: 0, duration: 0.3, ease: 'power2.out' }, 0.25)
          // le bande fanno un piccolo passo indietro (anticipazione) e si aprono: dal 2.39:1 al pieno schermo
          .to('.pre-band-top', { y: 10, duration: 0.14, ease: 'power2.out' }, 0.3)
          .to('.pre-band-bottom', { y: -10, duration: 0.14, ease: 'power2.out' }, 0.3)
          .to('.pre-band-top', { yPercent: -101, y: 0, duration: 0.95, ease: 'expo.inOut' }, 0.44)
          .to('.pre-band-bottom', { yPercent: 101, y: 0, duration: 0.95, ease: 'expo.inOut' }, 0.44)
          .to('.pre-grain', { opacity: 0, duration: 0.5, ease: 'power1.out' }, 0.9)
          // a bande ormai aperte per metà parte l'ingresso della hero
          .add(() => pre.reveal(), 0.78)
          .to({}, { duration: 0.05 }, 1.39);
      });
    }, el);
    return () => { off(); ctx.revert(); };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="pre" data-preloader data-state="loading">
      <div className="pre-window">
        <div className="pre-gfx" aria-hidden="true">
          <div className="pre-weave">
            <span className="pre-hair pre-hair-h" />
            <span className="pre-hair pre-hair-v" />
            <span className="pre-corner pre-c1" /><span className="pre-corner pre-c2" />
            <span className="pre-corner pre-c3" /><span className="pre-corner pre-c4" />
            <div className="pre-disc">
              <div className="pre-sweep" ref={sweep} />
              <svg className="pre-rings" viewBox="0 0 400 400" focusable="false">
                <circle cx="200" cy="200" r="196" className="pre-r1" />
                <circle cx="200" cy="200" r="150" className="pre-r2" />
                <circle cx="200" cy="200" r="178" className="pre-tick" />
                <path d="M200 0V26M200 374V400M0 200H26M374 200H400" className="pre-cross" />
              </svg>
              <span className="pre-num" ref={num}>8</span>
            </div>
            <p className="pre-side pre-side-l"><b>Bobina 1</b><span>Titoli di testa</span></p>
            <p className="pre-side pre-side-r"><b>2.39 : 1</b><span>Formato cinema</span></p>
          </div>
          <i className="pre-scr pre-scr-1" /><i className="pre-scr pre-scr-2" /><i className="pre-scr pre-scr-3" />
        </div>
        <span className="pre-flash" aria-hidden="true" />
      </div>

      <div className="pre-band pre-band-top" aria-hidden="true">
        <span className="pre-brand">Pericaff</span>
        <span className="pre-tag">Coffee &amp; Cinema <em>· Roma</em></span>
      </div>
      <div className="pre-band pre-band-bottom" aria-hidden="true">
        <div className="pre-perf"><span className="pre-perf-fill" /></div>
        <p className="pre-foot"><span className="pre-foot-k">Partenza</span> <span className="pre-foot-v"><span ref={pct}>0</span>%</span></p>
      </div>
      <div className="pre-grain" aria-hidden="true" />
      <span className="pre-sr" data-pre-status role="status" aria-live="polite">Caricamento di Pericaff, Coffee &amp; Cinema</span>
    </div>
  );
}
