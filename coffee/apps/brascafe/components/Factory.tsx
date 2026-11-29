'use client';
import { useEffect, useRef } from 'react';
import { initMotion, gsap } from '@lab/kit/motion';
import { NUMBERS, PHASES, CERTS, url } from '@/lib/content';
import { whenEngaged } from '@/lib/engage';

const fmt = (v: number, target: number) =>
  target % 1 ? v.toFixed(1).replace('.', ',') : Math.round(v).toLocaleString('it-IT');

export default function Factory() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => whenEngaged(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', small: '(max-width: 767px)' }, (ctx) => {
      const { motion, small } = ctx.conditions as { motion: boolean; small: boolean };
      if (!motion) return;
      // PASSAGGIO NATURA → STABILIMENTO: la foglia si chiude in una fessura di luce, si apre l'acciaio
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: q('.shift')[0], start: 'top top', end: small ? '+=170%' : '+=230%', pin: true, scrub: 0.5 },
      });
      tl.to(q('.shift-nature'), { clipPath: 'inset(49.6% 0% 49.6% 0%)', duration: 0.42, ease: 'power2.inOut' }, 0.08)
        .to(q('.shift-nature img'), { scale: 1.18, duration: 0.5 }, 0)
        .to(q('.shift-copy-a'), { autoAlpha: 0, y: -40, duration: 0.15 }, 0.12)
        .fromTo(q('.seam'), { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.16, ease: 'power2.out' }, 0.34)
        .to(q('.seam'), { opacity: 0, scaleY: 0.2, duration: 0.12 }, 0.6)
        .fromTo(q('.shift-steel'), { clipPath: 'inset(49.6% 0% 49.6% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.34, ease: 'steps(12)' }, 0.5)
        .fromTo(q('.shift-steel img'), { scale: 1.25, filter: 'grayscale(1) contrast(1.15) brightness(0.8)' }, { scale: 1, filter: 'grayscale(0.35) contrast(1.05) brightness(0.9)', duration: 0.5 }, 0.5)
        .fromTo(q('.shift-copy-b'), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.14, ease: 'power2.out' }, 0.76)
        .fromTo(q('.scanline'), { yPercent: -100 }, { yPercent: 900, duration: 0.3 }, 0.55)
        .set({}, {}, 1);
      // da qui in poi il movimento diventa meccanico: contatori lineari, wipe a scatti
      q<HTMLElement>('.num-v').forEach((n) => {
        const target = Number(n.dataset.v);
        const o = { v: 0 };
        gsap.to(o, {
          v: target, duration: 1.4, ease: 'steps(28)',
          scrollTrigger: { trigger: n, start: 'top 85%', once: true },
          onUpdate: () => { n.textContent = fmt(o.v, target); },
          onComplete: () => { n.textContent = fmt(target, target); },
        });
      });
      gsap.fromTo(q('.num'), { '--rule': 0 }, { '--rule': 1, duration: 0.9, ease: 'none', stagger: 0.12, scrollTrigger: { trigger: q('.numbers')[0], start: 'top 80%' } });
      q<HTMLElement>('.phase').forEach((p, i) => {
        gsap.fromTo(p.querySelector('.phase-img'), { clipPath: 'inset(0% 100% 0% 0%)' }, {
          clipPath: 'inset(0% 0% 0% 0%)', ease: 'steps(10)', duration: 0.8, delay: small ? 0 : i * 0.08,
          scrollTrigger: { trigger: p, start: 'top 85%' },
        });
      });
    });
    return () => mm.revert();
  }), []);

  return (
    <section id="tostatura" ref={root} className="factory" aria-labelledby="factory-title">
      <div className="shift">
        <div className="shift-steel">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/torrefazione.webp" alt="La tostatrice nello stabilimento BrasCafè di Napoli, foto ufficiale" width={1400} height={1120} loading="lazy" decoding="async" />
          <i className="scanline" aria-hidden="true" />
          <span className="tag tag-doc">Foto: brascafe.it · stabilimento di Napoli</span>
        </div>
        <div className="shift-nature">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/gen-leaf.webp" alt="Foglia di caffè con rugiada all’alba, immagine generata" width={1600} height={905} loading="lazy" decoding="async" />
          <span className="tag">CGI · rappresentazione</span>
        </div>
        <i className="seam" aria-hidden="true" />
        <div className="shift-copy shift-copy-a">
          <p className="kicker">Capitolo IV · Tostatura</p>
          <p className="shift-big">Fin qui, la luce dell’alba.</p>
        </div>
        <div className="shift-copy shift-copy-b">
          <p className="kicker mono">40°51′ N · 14°17′ E — Via Carlo di Tocco 27, Napoli</p>
          <h2 id="factory-title" className="shift-big">Da qui, luce tecnica <em>e acciaio</em>.</h2>
          <p>Un solo stabilimento, alle porte del porto di Napoli: selezione, tostatura e confezionamento sotto lo stesso tetto, senza subappalti.</p>
        </div>
      </div>

      <div className="factory-body">
        <ul className="numbers" aria-label="I numeri dello stabilimento dichiarati da BrasCafè">
          {NUMBERS.map((n) => (
            <li key={n.label} className="num">
              <p><span className="num-v" data-v={n.v}>{fmt(n.v, n.v)}</span> <span className="num-u">{n.unit}</span></p>
              <p className="num-l">{n.label}</p>
            </li>
          ))}
        </ul>
        <p className="source mono">Fonti: <a href={url('/chi-siamo/')} target="_blank" rel="noopener">Chi siamo ↗</a> · <a href={url('/stabilimento-di-torrefazione/')} target="_blank" rel="noopener">Lo stabilimento ↗</a></p>

        <div className="phases-head">
          <h3>Un solo tetto, quattro fasi controllate.</h3>
          <p>Dalla selezione del crudo alla confezione, senza passare da fornitori esterni.</p>
        </div>
        <ol className="phases">
          {PHASES.map((p, i) => (
            <li key={p.t} className="phase">
              <figure className="phase-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img} alt={p.alt} width={p.w} height={p.h} loading="lazy" decoding="async" />
              </figure>
              <p className="phase-n mono">F.{String(i + 1).padStart(2, '0')}</p>
              <h4>{p.t}</h4>
              <p>{p.d}</p>
            </li>
          ))}
        </ol>
        <p className="tag-doc-note mono">Foto: brascafe.it</p>

        <div className="certs">
          <h3>Verificate da enti terzi</h3>
          <ul>
            {CERTS.map((c) => (
              <li key={c.t}><strong>{c.t}</strong><span>{c.d}</span></li>
            ))}
          </ul>
          <p className="source mono">Fonte: <a href={url('/caffe-certificato/')} target="_blank" rel="noopener">brascafe.it — Certificazioni ↗</a> · <a href={url('/filiera-del-caffe/')} target="_blank" rel="noopener">Filiera ↗</a></p>
        </div>

        <aside className="visit">
          <div>
            <p className="kicker mono">Porte aperte, su appuntamento</p>
            <h3>Lo stabilimento si visita.</h3>
            <p>Buyer, distributori, partner private label e giornalisti possono vedere da vicino la selezione del verde, le linee di tostatura e il confezionamento.</p>
          </div>
          <a className="btn btn-steel" href={url('/contatti/')} target="_blank" rel="noopener">Prenota una visita ↗</a>
        </aside>
      </div>
    </section>
  );
}
