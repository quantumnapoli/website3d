'use client';
import { useEffect, useRef } from 'react';
import { initMotion, gsap } from '@lab/kit/motion';
import { url } from '@/lib/content';
import { whenEngaged } from '@/lib/engage';

const FORMATS = [
  { t: 'Caffè in grani', d: 'Per il banco o per lo scaffale, in busta con valvola.', icon: 'M20 6c8 0 12 7 12 14s-4 14-12 14S8 27 8 20 12 6 20 6zM20 8c-3 6-3 18 0 24' },
  { t: 'Macinato', d: 'Le stesse miscele, macinate e confezionate in sede.', icon: 'M8 30h24M10 30l3-14h14l3 14M15 16l2-6h6l2 6' },
  { t: 'Cialde ESE', d: 'Monodose in carta filtro, il formato più diffuso al banco.', icon: 'M20 8a12 12 0 1 0 0 24a12 12 0 1 0 0-24M20 14a6 6 0 1 0 0 12a6 6 0 1 0 0-12' },
  { t: 'Capsule compatibili', d: 'Compatibili Nespresso® e Lavazza Espresso Point®*, a marchio tuo.', icon: 'M12 12h16l-2 18H14zM10 12h20M17 30v4h6v-4' },
];
const STEPS = ['Ci sentiamo: formati e volumi stimati', 'Consulenza: miscela, formati, packaging, minimi e tempi', 'Campionatura gratuita del prodotto a marchio tuo', 'Fornitura attiva: produzione e consegna'];

export default function PrivateLabel() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => whenEngaged(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(q('.pl-photo'), { clipPath: 'ellipse(20% 30% at 70% 50%)' }, {
        clipPath: 'ellipse(95% 95% at 50% 50%)', ease: 'sine.inOut',
        scrollTrigger: { trigger: el, start: 'top 75%', end: 'top 10%', scrub: 0.8 },
      });
      gsap.fromTo(q('.fmt'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.1, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: q('.formats')[0], start: 'top 85%' } });
      gsap.fromTo(q('.fmt path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: 0.1, duration: 1.4, ease: 'sine.inOut', scrollTrigger: { trigger: q('.formats')[0], start: 'top 85%' } });
    });
    return () => mm.revert();
  }), []);

  return (
    <section id="private-label" ref={root} className="pl" aria-labelledby="pl-title">
      <figure className="pl-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/media/private-label.webp" alt="Confezionamento del caffè nello stabilimento, foto ufficiale" width={1400} height={1120} loading="lazy" decoding="async" />
        <figcaption className="tag tag-doc">Foto: brascafe.it</figcaption>
      </figure>
      <div className="pl-copy">
        <p className="kicker">Private label · conto terzi</p>
        <h2 id="pl-title">Il tuo marchio, <em>la stessa filiera</em>.</h2>
        <p className="lede">Una linea a marchio tuo senza comprare un impianto: il verde importato dal 1936, tostato e confezionato a Napoli. Per bar, GDO, catene e importatori, in Italia, Europa e Stati Uniti (stabilimento registrato FDA).</p>
        <ul className="pl-list">
          <li>Miscela sviluppata sul tuo profilo, oppure da una delle miscele BrasCafè</li>
          <li>Packaging e grafica a marchio tuo, con le tue etichette</li>
          <li>Lotti tracciati dal caffè verde alla confezione finita</li>
          <li>Campionatura del prodotto a marchio tuo prima di ogni impegno</li>
        </ul>
      </div>

      <ul className="formats">
        {FORMATS.map((f) => (
          <li key={f.t} className="fmt">
            <svg viewBox="0 0 40 40" aria-hidden="true"><path d={f.icon} pathLength={1} /></svg>
            <h3>{f.t}</h3>
            <p>{f.d}</p>
          </li>
        ))}
      </ul>

      <div className="pl-foot">
        <ol className="pl-steps">
          {STEPS.map((s, i) => <li key={s}><b>{String(i + 1).padStart(2, '0')}</b> {s}</li>)}
        </ol>
        <div className="pl-ctas">
          <a className="btn btn-cream" href={url('/caffe-private-label/')} target="_blank" rel="noopener">Richiedi un progetto private label ↗</a>
          <a className="btn btn-ghost" href={url('/diventare-rivenditore-caffe/')} target="_blank" rel="noopener">Diventa rivenditore BrasCafè ↗</a>
        </div>
        <p className="fineprint">Fonti: brascafe.it — Private label, Diventare rivenditore. * Marchi di terzi citati per indicare la compatibilità.</p>
      </div>
    </section>
  );
}
