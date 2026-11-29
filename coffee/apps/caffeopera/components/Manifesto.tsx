'use client';
import { useRef } from 'react';
import { useAfterLoad } from '@/lib/useAfterLoad';
import { useGsap, gsap, reveal } from '@/lib/useGsap';

const LEAD =
  'Caffè OPERA è una torrefazione artigianale nata da una profonda passione per il mondo del caffè e per quello che rappresenta in termini di storia, arte e tradizione: la magia di un’arte, quella della torrefazione, che per noi non conosce segreti.';

const LEAD_NODES = LEAD.split(' ').map((w, i, a) => <span key={i}><span className="w" style={{ ['--i' as string]: (i / a.length).toFixed(3) }}>{w}</span>{' '}</span>);

export default function Manifesto() {
  const root = useRef<HTMLElement>(null);
  const ready = useAfterLoad();

  useGsap(root, ({ reduce }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    // la luce si accende sulle parole, una dopo l'altra
    const lead = q('.lead')[0] as HTMLElement;
    lead.classList.add('lit');
    gsap.fromTo(lead, { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: lead, start: 'top 82%', end: 'bottom 42%', scrub: 0.4 } });
    reveal(q('.panel > *'), q('.panel')[0], 'top 80%');
    // opera: maschera radiale che si apre come un cono di luce + traslazione lenta
    const frame = q('.work .frame')[0];
    gsap.fromTo(frame, { '--r': '8%' }, { '--r': '150%', ease: 'power1.inOut', scrollTrigger: { trigger: frame, start: 'top 85%', end: 'center 45%', scrub: 0.5 } });
    gsap.fromTo(frame, { '--py': '-8%' }, { '--py': '0%', ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true } });
    reveal(q('.fact'), q('.facts')[0], 'top 80%');
    reveal(q('.quote q'), q('.quote')[0], 'top 78%');
  });

  return (
    <section id="manifesto" data-room="manifesto" className="manifesto" ref={root} aria-labelledby="h-manifesto">
      <div className="room-wrap grid">
        <div className="panel">
          <span className="room-n">Sala II</span>
          <p className="eyebrow">Il manifesto · Chi siamo</p>
          <h2 id="h-manifesto" className="display">Storia, arte, tradizione</h2>
          <p>Il pannello che apre la visita: chi è Caffè OPERA, con le parole della torrefazione.</p>
        </div>
        <div className="text">
          <p className="lead">
            {LEAD_NODES}
          </p>
        </div>

        <figure className="work" style={{ margin: 0 }}>
          <div className="frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ready ? '/media/spiral.webp' : undefined}
              srcSet={ready ? '/media/spiral-800.webp 800w, /media/spiral.webp 1400w' : undefined}
              sizes="(max-width: 860px) 92vw, 58vw"
              alt="Chicchi di caffè tostati disposti a spirale su una superficie di pietra bianca, sotto un faro da galleria"
              width={1400}
              height={792}
              loading="lazy"
              decoding="async"
            />
          </div>
          <figcaption className="label">
            <b>Studio per una spirale</b>
            Chicchi tostati su pietra, luce zenitale · 2026
            <span className="cgi">CGI · rappresentazione, non fotografia aziendale</span>
          </figcaption>
        </figure>

        <div className="facts">
          <div className="fact">
            <span className="k">Tradizione</span>
            <p>Un caffè cremoso, dal colore e dal gusto inconfondibili, espressione della più alta tradizione artigianale napoletana.</p>
          </div>
          <div className="fact">
            <span className="k">Origine</span>
            <p>100% Made in Italy: un’esperienza di gusto autentica, raffinata, di eccellenza tutta campana.</p>
          </div>
          <div className="fact">
            <span className="k">Viaggio</span>
            <p>Dalle migliori piantagioni sparse per il mondo «al vostro piccolo universo di piacere chiamato tazzina».</p>
          </div>
          <div className="fact">
            <span className="k">Cura</span>
            <p>«L’attenzione alla qualità e la cura per ogni dettaglio sono il nostro marchio di fabbrica.»</p>
          </div>
        </div>

        <div className="quote">
          <q>Perché Caffè OPERA è più di un caffè… <em>è un’opera d’arte!</em></q>
          <p className="caption">Dal sito ufficiale caffeopera.com · lo stesso motto è stampato su ogni confezione</p>
        </div>
      </div>
    </section>
  );
}
