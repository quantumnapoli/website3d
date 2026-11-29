'use client';
import { useRef } from 'react';
import { useAfterLoad } from '@/lib/useAfterLoad';
import { useGsap, gsap, reveal } from '@/lib/useGsap';
import { FAMILY, pp, cat } from '@/lib/data';

const SPOTS = FAMILY.flatMap((f) => Array.from({ length: f.n }, () => f.color));
// 270 punti statici: creati una volta sola, mai ri-renderizzati
const SPOT_NODES = SPOTS.map((c, i) => <i key={i} style={{ ['--c' as string]: c, ['--i' as string]: (i / SPOTS.length).toFixed(4) }} />);

export default function Family() {
  const root = useRef<HTMLElement>(null);
  const ready = useAfterLoad();

  useGsap(root, ({ reduce }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    // 270 cialde, 270 punti: si accendono in ordine di composizione
    const spots = q('.spots')[0] as HTMLElement;
    spots.classList.add('lit');
    gsap.fromTo(spots, { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: spots, start: 'top 80%', end: 'bottom 45%', scrub: 0.6 } });
    reveal(q('.panel > *, .photo'), el, 'top 70%');
    gsap.fromTo(q('.photo img'), { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: q('.photo')[0], start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  return (
    <section id="family" data-room="family" className="family" ref={root} aria-labelledby="h-family">
      <div className="room-wrap grid">
        <div className="panel">
          <span className="room-n">Sala VI</span>
          <p className="eyebrow">Installazione · Opera Family Box</p>
          <h2 id="h-family" className="display">270</h2>
          <p>
            La Opera Family Box assortita raccoglie tutte le miscele in un’unica scatola: 80 cialde Leonardo, 80 Raffaello,
            50 Michelangelo, 30 Donatello e 30 Monorigine India, con un bicchierino in vetro. Qui diventa un’opera: un punto per ogni cialda.
          </p>
        </div>

        <figure className="spots-wrap" style={{ margin: 0 }}>
          <div className="spots" role="img" aria-label="Griglia di 270 punti colorati: 80 neri Leonardo, 80 bordeaux Raffaello, 50 azzurri Michelangelo, 30 verdi Donatello, 30 magenta Monorigine India">
            {SPOT_NODES}
          </div>
          <figcaption className="label">
            <b>Opera Family Box, 270</b>
            Cialde ESE 44 mm in carta, miscele assortite + bicchierino in vetro · 49,90 € (shop ufficiale, 29/11/2026)
            <span className="legend">
              {FAMILY.map((f) => <span key={f.key}><i style={{ ['--c' as string]: f.color }} />{f.name} · {f.n}</span>)}
            </span>
          </figcaption>
        </figure>

        <figure className="photo" style={{ margin: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ready ? '/media/familybox.webp' : undefined} alt="Scatola Caffè OPERA con le cialde delle cinque miscele allineate davanti" width={1100} height={1066} loading="lazy" decoding="async" />
          <figcaption className="label">
            <b>L’oggetto</b>
            Opera Family Box · fotografia di prodotto ufficiale
          </figcaption>
        </figure>

        <div className="boxes">
          <div>
            <h3 className="display">Family Box in cialde</h3>
            <p>270 cialde di una sola miscela o assortite, con bicchierino in vetro. Da 39,90 € (Leonardo, Raffaello) a 55,90 € (Donatello).</p>
            <a className="link" href={pp('opera-family-box-270-cialde-miscele-assortite-bicchierino-in-vetro')} target="_blank" rel="noopener">Family Box assortita ↗</a>
          </div>
          <div>
            <h3 className="display">Family Box in capsule</h3>
            <p>180 capsule compatibili Nespresso®*, A Modo Mio®*, Espresso Point®* o Bialetti®*, con bicchierino in vetro. Da 35,90 €.</p>
            <a className="link" href={cat('opera-family-box')} target="_blank" rel="noopener">Tutte le Family Box ↗</a>
          </div>
          <div>
            <h3 className="display">Box Degustazione</h3>
            <p>Un mix di cialde e capsule di tutte le miscele «per esplorare nuove miscele e gusti inediti». Al 29/11/2026 risulta esaurita sullo shop.</p>
            <a className="link" href={cat('box-degustazione')} target="_blank" rel="noopener">Box Degustazione ↗</a>
          </div>
        </div>
      </div>
    </section>
  );
}
