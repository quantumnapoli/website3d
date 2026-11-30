'use client';
// Loading di Kenon — «il quadrante che riavvolge»: un quadrante d'epoca (stessa geometria di quello fisso a
// sinistra del sito) le cui lancette girano all'indietro mentre un contatore a rulli scende da 2026 verso 1892.
// Lo sfondo passa dal grigio freddo al sepia caldo. Tutto è pilotato dal progresso reale (`--pre` / subscribe).
// Uscita «iride circolare»: un cerchio a bordo netto (anello d'oro) si apre dal centro del quadrante e scopre
// la hero; il quadrante scivola nella colonna del tempo a sinistra e prende il posto di quello vero.
// Solo transform / opacity / mask (pittura): nessuna proprietà di layout viene animata (CLS).
import { useEffect, useRef, useState } from 'react';
import { gsap } from '@lab/kit/motion';
import { getPreloader } from '@lab/kit/preloader';
import { CHAPTERS } from './data';

const FROM = 2026; // anno corrente (cronologia pubblicata da Kenon)
const TO = 1892; // fondazione, verificata su kenon.it/azienda
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const N = CHAPTERS.length;

/** Posizione (in righe) del rullo k (0 = unità) per l'anno v: contachilometri meccanico, le cifre alte avanzano solo al riporto. */
const roll = (v: number, k: number) => {
  if (k === 0) return v % 10;
  const m = 10 ** k;
  const carry = Math.min(1, Math.max(0, (v % m) - (m - 1)));
  return (Math.floor(v / m) + carry) % 10;
};

export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const strips = useRef<(HTMLSpanElement | null)[]>([]);
  const pct = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const pre = getPreloader({ min: 1700 });
    const place = (v: number) => {
      for (let k = 0; k < 4; k++) {
        const s = strips.current[k];
        if (s) s.style.transform = `translate3d(0,${(-roll(v, k)).toFixed(3)}em,0)`;
      }
    };
    const calm = pre.reduced || pre.skip;
    let last = -1;
    // «mostrato»: segue il progresso del kit ma con una velocità massima (≥ 1,1 s per l'intera discesa),
    // così con la rete lenta, quando il JS arriva tutto insieme, il rullo non scatta da 2026 a 1892 in un lampo.
    let shown = 0;
    let t0 = performance.now();
    let resolveShown!: () => void;
    const shownDone = new Promise<void>((r) => { resolveShown = r; });
    const off = pre.subscribe((p) => {
      if (calm) { place(TO); resolveShown(); return; }
      const now = performance.now();
      const dt = Math.min(0.064, (now - t0) / 1000); t0 = now;
      shown = Math.min(p, shown + dt * 0.9);
      el.style.setProperty('--sh', shown.toFixed(4));
      place(FROM - (FROM - TO) * shown);
      const n = Math.round(shown * 100);
      if (n !== last && pct.current) { last = n; pct.current.textContent = `${String(n).padStart(3, '0')}%`; }
      if (shown >= 0.9995 && p >= 1) resolveShown();
    });

    let dead = false;
    const ctx = gsap.context(() => {
      Promise.all([pre.ready, shownDone]).then(() => {
        if (dead) return;
        const finish = () => { pre.release(); setGone(true); };
        if (calm) {
          // deep link o reduced-motion: nessun movimento, solo una dissolvenza breve
          pre.reveal();
          gsap.to(el, { autoAlpha: 0, duration: pre.skip ? 0.2 : 0.4, ease: 'none', onComplete: finish });
          return;
        }
        const dial = el.querySelector<HTMLElement>('.pre__dial')!;
        const d = dial.getBoundingClientRect();
        const cx = d.left + d.width / 2;
        const cy = d.top + d.height / 2;
        const W = window.innerWidth;
        const H = window.innerHeight;
        const R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 6;
        el.style.setProperty('--ix', `${cx.toFixed(1)}px`);
        el.style.setProperty('--iy', `${cy.toFixed(1)}px`);
        el.classList.add('is-iris');

        const desktop = window.matchMedia('(min-width: 861px)').matches;
        const target = desktop ? document.querySelector<HTMLElement>('.dial__face') : null;
        const iris = { r: 0 };
        const tl = gsap.timeline({ onComplete: finish });
        tl.to('.pre__hud, .pre__cap, .pre__brand', { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }, 0)
          .to('.pre__year', { autoAlpha: 0, y: -16, duration: 0.45, ease: 'power2.in' }, 0.04)
          .to('.pre__arc', { autoAlpha: 0, duration: 0.3 }, 0.08)
          .set('.pre__ring', { autoAlpha: 1 }, 0.2)
          // l'iride: il cerchio a bordo netto si apre dal centro del quadrante
          .to(iris, { r: R, duration: 1.15, ease: 'power3.inOut', onUpdate: () => el.style.setProperty('--ir', `${iris.r.toFixed(1)}px`) }, 0.2)
          .to('.pre__ring', { autoAlpha: 0, duration: 0.22, ease: 'none' }, 1.2)
          .add(() => pre.reveal(), 0.55); // a iride aperta il titolo comincia a comporsi

        if (target) {
          const t = target.getBoundingClientRect();
          tl.to(dial, { x: t.left + t.width / 2 - cx, y: t.top + t.height / 2 - cy, scale: t.width / d.width, duration: 0.8, ease: 'power3.inOut' }, 0.15)
            // atterrato: il quadrante vero (identico) prende il suo posto e «parte»
            .add(() => window.dispatchEvent(new Event('kenon:dial-land')), 0.95)
            .set(dial, { autoAlpha: 0 }, 0.97);
        } else {
          tl.to(dial, { scale: 1.3, autoAlpha: 0, duration: 0.65, ease: 'power2.in' }, 0.25);
        }
        // l'overlay vive finché non è finito tutto: ~1,6 s
        tl.set({}, {}, 1.6);
      });
    }, el);
    return () => { dead = true; off(); ctx.revert(); };
  }, []);

  if (gone) return null;

  const hands = (
    <>
      <i className="pre__hand pre__hand--h" />
      <i className="pre__hand pre__hand--m" />
      <i className="pre__pin" />
    </>
  );

  return (
    <div ref={root} className="pre" data-preloader data-state="loading">
      <div className="pre__field" aria-hidden="true">
        <div className="pre__cold" />
        <div className="pre__warm" />
      </div>
      <div className="pre__ring" aria-hidden="true" />

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="pre__brand" src="/media/logo-cream.webp" alt="" width={900} height={416} aria-hidden="true" />

      <div className="pre__stage" aria-hidden="true">
        <div className="pre__dial">
          <svg viewBox="0 0 132 132">
            <circle className="pre__face" cx="66" cy="66" r="64" />
            {Array.from({ length: 60 }, (_, i) => {
              const a = (i / 60) * Math.PI * 2;
              const r1 = i % 5 === 0 ? 55 : 58;
              return <line key={i} className="pre__minor" x1={66 + Math.sin(a) * r1} y1={66 - Math.cos(a) * r1} x2={66 + Math.sin(a) * 61} y2={66 - Math.cos(a) * 61} />;
            })}
            {/* l'orlo si colora d'oro in senso antiorario: il tempo che si riavvolge */}
            <circle className="pre__arc" cx="66" cy="66" r="64" pathLength={1} />
            {CHAPTERS.map((c, i) => {
              const a = (i / N) * Math.PI * 2;
              return <circle key={c.id} className="pre__dot" cx={66 + Math.sin(a) * 46.7} cy={66 - Math.cos(a) * 46.7} r="3.5" style={{ ['--t' as string]: (0.08 + (N - 1 - i) * 0.1).toFixed(2) }} />;
            })}
          </svg>
          {hands}
        </div>
        <div className="pre__year">
          {[3, 2, 1, 0].map((k) => (
            <span className="pre__col" key={k}>
              <span className="pre__strip" ref={(n) => { strips.current[k] = n; }} style={{ transform: `translate3d(0,${-roll(FROM, k)}em,0)` }}>
                {DIGITS.map((n, i) => <i key={i}>{n}</i>)}
              </span>
            </span>
          ))}
        </div>
        <p className="pre__cap">Riavvolgo il tempo · Napoli, 1892</p>
      </div>

      <div className="pre__hud" aria-hidden="true">
        <span className="pre__range">{FROM} → {TO}</span>
        <span className="pre__track"><i className="pre__fill" /></span>
        <span className="pre__pct" ref={pct}>000%</span>
      </div>

      <span className="pre__sr" data-pre-status role="status" aria-live="polite">Caricamento di Kenon · The Time Machine</span>
    </div>
  );
}
