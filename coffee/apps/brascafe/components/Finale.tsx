import { CONTACT, url } from '@/lib/content';
import { FinaleSeq } from './FinaleSeq';

export default function Finale() {
  const title = 'Non devi crederci. Vieni a vederlo.'.split(' ');
  return (
    <section id="contatti" className="finale" aria-labelledby="fin-title">
      <div className="fin-stage">
        <figure className="fin-img">
          <picture>
            <source media="(max-width: 767px)" srcSet="/media/finale-m.webp" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/finale.webp" alt="Espresso nella tazzina BrasCafè, fotogramma finale della sequenza CGI" width={1600} height={905} loading="lazy" decoding="async" />
          </picture>
          <FinaleSeq />
          <figcaption className="tag">CGI · rappresentazione</figcaption>
        </figure>
        <div className="fin-copy">
          <p className="kicker">Capitolo VII · Contatti</p>
          <h2 id="fin-title" className="fin-title">{title.map((w, i) => <span key={i}><span className="w">{w}</span>{i < title.length - 1 ? ' ' : ''}</span>)}</h2>
          <p className="fin-attr">— dalla pagina «Lo stabilimento» di BrasCafè</p>
          <div className="fin-ctas">
            <a className="btn btn-solid btn-xl" href={url('/catalogo/')} target="_blank" rel="noopener">Acquista sullo shop ufficiale ↗</a>
            <a className="btn btn-ghost btn-xl" href={url('/contatti/')} target="_blank" rel="noopener">Prenota una visita ↗</a>
          </div>
        </div>
      </div>

      <ul className="contacts">
        <li className="c-card">
          <p className="c-k">Lo stabilimento</p>
          <p className="c-v">{CONTACT.address}</p>
          <a href={CONTACT.maps} target="_blank" rel="noopener">Apri in Google Maps ↗</a>
        </li>
        <li className="c-card">
          <p className="c-k">Telefono</p>
          <p className="c-v"><a href={CONTACT.tel}>{CONTACT.phone}</a></p>
          <p className="c-s">{CONTACT.hours}</p>
        </li>
        <li className="c-card">
          <p className="c-k">Email</p>
          <p className="c-v"><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
          <p className="c-s">Forniture, campionature, assistenza</p>
        </li>
        <li className="c-card">
          <p className="c-k">Seguili</p>
          <p className="c-v c-social">
            <a href="https://www.instagram.com/brascafe/" target="_blank" rel="noopener">Instagram ↗</a>
            <a href="https://www.facebook.com/caffeadarte" target="_blank" rel="noopener">Facebook ↗</a>
            <a href="https://www.linkedin.com/company/brascaf%C3%A8/" target="_blank" rel="noopener">LinkedIn ↗</a>
          </p>
        </li>
      </ul>

    </section>
  );
}
