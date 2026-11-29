'use client';
// Loading di Evan Caffè — «avvio macchina»: l'overlay è una SERRANDA d'acciaio chiusa (12 lamelle) con montata
// sopra la targhetta di un pannello di controllo: manometro SVG, barra a segmenti, righe di log in mono e la fila
// delle nove spie. Il progresso reale (font, poster) arriva dal kit come `--pre` (CSS) e `pre.subscribe`.
// Uscita: la serranda si solleva a scatti (rolling shutter): le lamelle si accatastano verso l'alto.
// Si animano solo transform / opacity (nessuna proprietà di layout: niente CLS).
import { useEffect, useRef, useState } from 'react';
import { gsap } from '@lab/kit/motion';
import { getPreloader } from '@lab/kit/preloader';

// le nove verifiche sono i nove richiami della Tav. 01 (Anatomia): linguaggio di regia, non dati dell'impianto
const CHECKS = [
  'Tramoggia di carico', 'Valvola di carico', 'Corpo tamburo', 'Tamburo forato', 'Oblò d’ispezione',
  'Portello frontale', 'Termometro', 'Camino fumi', 'Vasca di raffreddamento',
];
const LINES = ['Pre-heat · avvio ciclo', ...CHECKS.map((c, i) => `Check ${String(i + 1).padStart(2, '0')}/09 · ${c}`)];
const SLATS = 12;
const SEGS = 24;
const SECTIONS = ['01', '02', '03', '04', '05', '06', '07', '08', '09'];

// quadrante del manometro: 51 tacche su 270° (da −135° a +135°), una maggiore ogni 5
const TICKS = Array.from({ length: 51 }, (_, k) => {
  const a = ((-135 + (k * 270) / 50) * Math.PI) / 180;
  const r1 = k % 5 === 0 ? 93 : 98;
  const r2 = 106;
  const f = (n: number) => n.toFixed(1);
  return { k, major: k % 5 === 0, x1: f(120 + r1 * Math.sin(a)), y1: f(120 - r1 * Math.cos(a)), x2: f(120 + r2 * Math.sin(a)), y2: f(120 - r2 * Math.cos(a)) };
});
const NUMS = [0, 20, 40, 60, 80, 100].map((v) => {
  const a = ((-135 + (v * 270) / 100) * Math.PI) / 180;
  return { v, x: (120 + 76 * Math.sin(a)).toFixed(1), y: (120 - 76 * Math.cos(a) + 3).toFixed(1) };
});

export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const read = useRef<HTMLSpanElement>(null);
  const cap = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const pre = getPreloader({ min: 1500 });
    const lines = Array.from(el.querySelectorAll<HTMLElement>('.pre-log li'));
    let lastPct = -1;
    let lastDone = -1;
    const off = pre.subscribe((p) => {
      const pc = Math.round(p * 100);
      if (pc !== lastPct) {
        lastPct = pc;
        if (read.current) read.current.textContent = String(pc).padStart(3, '0');
      }
      const done = Math.floor(p * LINES.length + 1e-6);
      if (done !== lastDone) {
        lastDone = done;
        lines.forEach((li, i) => { li.dataset.s = i < done ? 'ok' : i === done ? 'run' : 'wait'; });
      }
    });
    const ctx = gsap.context(() => {
      pre.ready.then(() => {
        const finish = () => { pre.release(); setGone(true); };
        if (pre.skip || pre.reduced) {
          // deep link o reduced-motion: niente serranda, solo una dissolvenza breve
          pre.reveal();
          gsap.to(el, { autoAlpha: 0, duration: pre.skip ? 0.2 : 0.4, ease: 'none', onComplete: finish });
          return;
        }
        if (cap.current) cap.current.textContent = 'Pronta';
        el.dataset.ph = 'ready';
        const slats = gsap.utils.toArray<HTMLElement>('.pre-slat', el);
        const JERKS = 7;
        const t0 = 0.34;
        const tl = gsap.timeline({ onComplete: finish });
        // la targhetta si spegne a scatti, poi la serranda si solleva: ogni strappo porta ogni lamella
        // più in alto di una quota proporzionale al suo posto, così si accatastano contro il cassonetto
        tl.to('.pre-ui', { autoAlpha: 0, duration: 0.2, ease: 'steps(3)' }, 0.16)
          .set(el, { backgroundColor: 'transparent' }, t0);
        for (let k = 1; k <= JERKS; k++) {
          tl.to(slats, { yPercent: (i: number) => (-(i + 1) * 100 * k) / JERKS, duration: 0.15, ease: 'power3.out' }, t0 + (k - 1) * 0.19);
        }
        // a metà corsa la hero è già scoperta: parte l'ingresso (HUD, titolo, macchina)
        tl.add(() => pre.reveal(), t0 + 0.5);
      });
    }, el);
    return () => { off(); ctx.revert(); };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="pre" data-preloader data-state="loading">
      <div className="pre-door" aria-hidden="true">
        {Array.from({ length: SLATS }, (_, i) => <i className="pre-slat" key={i} />)}
      </div>
      <div className="pre-ui" aria-hidden="true">
        <div className="pre-plate">
          <span className="pre-screw tl" /><span className="pre-screw tr" /><span className="pre-screw bl" /><span className="pre-screw br" />
          <header className="pre-head">
            <span className="pre-logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/logo-evan.png" alt="" width={252} height={142} decoding="async" />
            </span>
            <span className="pre-title">
              <span className="label label--gold">EV-06 · Sequenza di avvio</span>
              <span className="label">The Coffee Machine · Ravenna · dal 1995</span>
            </span>
            <span className="tag-cgi pre-tag">CGI · rappresentazione — non è l’impianto di Evan Caffè</span>
          </header>

          <div className="pre-body">
            <div className="pre-gauge">
              <svg viewBox="0 0 240 240" width="240" height="240" focusable="false">
                <circle cx="120" cy="120" r="116" className="g-bezel" />
                <circle cx="120" cy="120" r="110" className="g-face" />
                <circle cx="120" cy="120" r="86" pathLength="100" className="g-arc-bg" />
                <circle cx="120" cy="120" r="86" pathLength="100" className="g-arc" />
                {TICKS.map((t) => <line key={`d${t.k}`} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} className={t.major ? 'g-tick major' : 'g-tick'} />)}
                {TICKS.map((t) => <line key={`l${t.k}`} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} className={t.major ? 'g-lit major' : 'g-lit'} style={{ ['--k' as string]: t.k }} />)}
                {NUMS.map((n) => <text key={n.v} x={n.x} y={n.y} className="g-num" textAnchor="middle">{n.v}</text>)}
                <g className="g-needle">
                  <line x1="120" y1="136" x2="120" y2="40" />
                  <circle cx="120" cy="120" r="8" className="g-hub" />
                  <circle cx="120" cy="120" r="3" className="g-pin" />
                </g>
              </svg>
              <div className="pre-read">
                <span ref={read} className="pre-num">000</span>
                <span ref={cap} className="pre-cap">Pre-heat</span>
              </div>
            </div>

            <div className="pre-side">
              <div className="pre-bar">
                {Array.from({ length: SEGS }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}
              </div>
              <ol className="pre-log">
                {LINES.map((l, i) => (
                  <li key={l} data-s={i === 0 ? 'run' : 'wait'}>
                    <span className="ln">{l}</span>
                    <span className="dots" />
                    <span className="st"><b className="st-run">···</b><b className="st-ok">OK</b></span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <footer className="pre-foot">
            <span className="pre-rec" />
            <ul className="pre-lamps">
              {SECTIONS.map((s, i) => <li key={s} style={{ ['--i' as string]: i }}><i />{s}</li>)}
            </ul>
            <span className="label">Nove tavole · 01 → 09</span>
          </footer>
        </div>
      </div>
      <span className="pre-sr" data-pre-status role="status" aria-live="polite">Caricamento di Evan Caffè — The Coffee Machine</span>
    </div>
  );
}
