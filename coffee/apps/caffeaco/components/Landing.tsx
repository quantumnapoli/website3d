'use client';
import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@lab/kit/motion';
import { defer } from './sched';
import { LAB, OFFICIAL, POSTS, SHOP } from './data';

export default function Landing() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return defer(6, () => {});
    let ctx: gsap.Context | null = null;
    const cancel = defer(6, () => { ctx = gsap.context(() => {
      gsap.fromTo('.land__bg img', { scale: 1.25, yPercent: -6 }, { scale: 1, yPercent: 6, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom bottom', scrub: true } });
      gsap.fromTo('.land__quote .w', { autoAlpha: 0, yPercent: 60 }, { autoAlpha: 1, yPercent: 0, stagger: 0.05, ease: 'power3.out', scrollTrigger: { trigger: '.land__quote', start: 'top 80%', end: 'top 40%', scrub: 0.6 } });
      gsap.fromTo('.dock > *', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.06, scrollTrigger: { trigger: '.dock', start: 'top 85%', end: 'top 50%', scrub: 0.5 } });
    }, root); });
    return () => { cancel(); ctx?.revert(); };
  }, []);

  const quote = 'Le cose lente hanno sapore per chi le sa aspettare…';
  return (
    <section id="approdo" data-section className="land" ref={root} aria-labelledby="land-title">
      <div className="land__bg" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/media/espresso-pour.webp" width={1600} height={1600} alt="" loading="lazy" decoding="async" />
      </div>
      <div className="land__in">
        <p className="kicker">Tappa 06 · Approdo · Ovada</p>
        <h2 id="land-title" className="land__quote">
          {quote.split(' ').map((w, i) => <span key={i}><span className="w">{w}</span>{' '}</span>)}
        </h2>
        <p className="land__sub">Il viaggio finisce dove è cominciato il sogno di Nino: in una piccola torrefazione artigianale di provincia. E ricomincia a ogni tazzina.</p>
        <div className="land__cta">
          <a className="btn btn--signal btn--big" href={SHOP} target="_blank" rel="noopener">Ordina sullo shop ufficiale <span aria-hidden="true">↗</span></a>
          <a className="btn btn--ghost" href={`${OFFICIAL}/blank-2`} target="_blank" rel="noopener">Contatti <span aria-hidden="true">↗</span></a>
        </div>

        <div className="dock">
          <div className="dock__c">
            <p className="mono">Porto d’arrivo</p>
            <address>
              Caffè ACO<br />Via Rebba, 59<br />15076 Ovada (AL)
            </address>
          </div>
          <div className="dock__c">
            <p className="mono">Radio di bordo</p>
            <p>
              <a href="mailto:info@caffeaco.it">info@caffeaco.it</a><br />
              <a href="tel:+39014386169">0143 86169</a><br />
              <a href="tel:+393356048218">335 6048218</a>
            </p>
          </div>
          <div className="dock__c">
            <p className="mono">Segnali</p>
            <p>
              <a href="https://www.instagram.com/caffe_aco/" target="_blank" rel="noopener">Instagram ↗</a><br />
              <a href="https://www.facebook.com/caffeaco.it" target="_blank" rel="noopener">Facebook ↗</a><br />
              <a href={OFFICIAL} target="_blank" rel="noopener">caffeaco.it ↗</a>
            </p>
          </div>
          <div className="dock__c dock__c--posts">
            <p className="mono">Letture di bordo · Profumo di Caffè</p>
            <ul>
              {POSTS.map((p) => (
                <li key={p.href}><a href={p.href} target="_blank" rel="noopener">{p.t} ↗</a></li>
              ))}
            </ul>
          </div>
        </div>
        <p className="tag land__credit">Foto ufficiale · caffeaco.it · P.I. 02133630067</p>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="concept-note">
      <p className="concept-note__stamp mono">Concept · non ufficiale</p>
      <p>
        Concept dimostrativo indipendente, non affiliato né approvato da Caffè ACO. Marchi, loghi e fotografie di prodotto appartengono ai rispettivi
        titolari; video e immagini CGI sono generati con intelligenza artificiale a scopo dimostrativo. Il porto di Genova è un’ambientazione
        narrativa ispirata alla storia pubblicata dall’azienda: non indica rotte, fornitori o provenienze del caffè ACO.
      </p>
      <p className="concept-note__links">
        <a href={OFFICIAL} target="_blank" rel="noopener">Sito ufficiale caffeaco.it ↗</a>
        <a href={LAB}>Coffee Cinematic Experience Lab — portfolio</a>
      </p>
    </footer>
  );
}
