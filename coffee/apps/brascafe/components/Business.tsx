'use client';
import { useEffect, useRef } from 'react';
import { initMotion, gsap } from '@lab/kit/motion';
import { url } from '@/lib/content';
import { whenEngaged } from '@/lib/engage';

const OFFICE = [
  { t: 'Compatibilità totale', d: 'Nespresso®, A Modo Mio®, Espresso Point® ed ESE*: si parte dalla macchina che hai già.' },
  { t: 'Macchina in comodato', d: 'Se serve, una macchina professionale, con manutenzione e ricambi inclusi.' },
  { t: 'Fornitura ricorrente', d: 'Volumi e cadenza su misura, un’unica fattura mensile per macchina, caffè e assistenza.' },
  { t: 'Referente dedicato', d: 'Una persona che conosce il tuo ufficio, non un centralino.' },
];
const STEPS = [
  { t: 'Richiedi la campionatura', d: 'Compili il modulo sul sito: ti ricontatta un referente.' },
  { t: 'Provi il caffè in ufficio', d: 'Sulla macchina che hai già, con il team che assaggia e decide.' },
  { t: 'Definite la fornitura', d: 'Volumi, cadenza e formati, decisi insieme.' },
  { t: 'Parti quando sei convinto', d: 'Prima non si firma nulla.' },
];
const BAR = ['Fornitura ricorrente e prezzo bloccato', 'Macchina professionale in comodato', 'Formazione al banco', 'Assistenza tecnica', 'Campionatura gratuita'];

export default function Business() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => whenEngaged(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(q('.biz-photo'), { clipPath: 'inset(30% 22% 30% 22% round 50% 50% 50% 50%)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 46% 46% 24px 24px)', ease: 'sine.inOut',
        scrollTrigger: { trigger: q('.biz-photo')[0], start: 'top 90%', end: 'top 25%', scrub: 0.8 },
      });
      gsap.fromTo(q('.biz-photo img'), { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: q('.biz-photo')[0], start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo(q('.steps-stem i'), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: q('.steps')[0], start: 'top 80%', end: 'bottom 60%', scrub: 0.6 } });
      gsap.fromTo(q('.step'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.12, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: q('.steps')[0], start: 'top 80%' } });
      gsap.fromTo(q('.offer li'), { autoAlpha: 0, x: -20 }, { autoAlpha: 1, x: 0, stagger: 0.08, duration: 0.7, ease: 'power2.out', scrollTrigger: { trigger: q('.offer')[0], start: 'top 82%' } });
    });
    return () => mm.revert();
  }), []);

  return (
    <section id="brascafe" ref={root} className="biz" aria-labelledby="biz-title">
      <div className="biz-grid">
        <figure className="biz-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/ufficio.webp" alt="Un espresso in tazzina BrasCafè sotto una macchina a capsule, foto ufficiale" width={1400} height={1120} loading="lazy" decoding="async" />
          <figcaption className="tag tag-doc">Foto: brascafe.it</figcaption>
        </figure>
        <div className="biz-copy">
          <p className="kicker">Capitolo VI · BrasCafè per te · Ufficio</p>
          <h2 id="biz-title">La pausa del bar, <em>in ufficio</em>.</h2>
          <p className="lede">Per office manager, HR e responsabili acquisti: lo stesso caffè napoletano servito ai bar, con la macchina che serve e l’assistenza inclusa.</p>
          <ul className="offer">
            {OFFICE.map((o) => (<li key={o.t}><strong>{o.t}</strong><span>{o.d}</span></li>))}
          </ul>
          <a className="btn btn-solid" href={url('/caffe-per-ufficio/')} target="_blank" rel="noopener">Richiedi la campionatura gratuita ↗</a>
        </div>
      </div>

      <div className="steps">
        <h3 className="steps-title">Dalla prova alla fornitura, <em>in quattro passi</em></h3>
        <span className="steps-stem" aria-hidden="true"><i /></span>
        <ol>
          {STEPS.map((s, i) => (
            <li key={s.t} className="step">
              <span className="leaf" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M20 4c9 6 12 15 8 24-3 6-8 8-8 8s-5-2-8-8C8 19 11 10 20 4z" /></svg><b>{i + 1}</b></span>
              <h4>{s.t}</h4>
              <p>{s.d}</p>
            </li>
          ))}
        </ol>
      </div>

      <aside className="bar-card">
        <div>
          <p className="kicker">Bar, hotel e ristoranti</p>
          <h3>Il caffè è la tua firma al banco.</h3>
          <p>Fornitore per bar, hotel e ristoranti dal 1936, con miscele costruite per il ritmo del banco.</p>
        </div>
        <ul>{BAR.map((b) => <li key={b}>{b}</li>)}</ul>
        <a className="btn btn-line" href={url('/fornitore-caffe-per-bar/')} target="_blank" rel="noopener">Forniture per locali ↗</a>
      </aside>
      <p className="fineprint">Fonti: brascafe.it — Caffè per ufficio, Fornitore caffè per bar. * Marchi di terzi citati dal brand per indicare la compatibilità.</p>
    </section>
  );
}
