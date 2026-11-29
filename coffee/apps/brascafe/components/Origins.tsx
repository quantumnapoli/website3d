import { ORIGINS, TIMELINE, url } from '@/lib/content';
import { OriginsMotion } from './Motion';

export default function Origins() {
  return (
    <section id="chicco" className="origins" aria-labelledby="origins-title">
      <OriginsMotion />
      <div className="origins-intro">
        <p className="kicker">Capitolo III · Chicco</p>
        <h2 id="origins-title">Il verde viaggia.<br /><em>Napoli lo aspetta dal 1936.</em></h2>
      </div>

      <div className="origin-band">
        <p className="big-number">
          <span className="sr-only">Oltre 30 paesi</span>
          <small aria-hidden="true">oltre</small>
          <span className="count" aria-hidden="true">30</span>
          <span className="unit" aria-hidden="true">paesi</span>
        </p>
        <p className="origin-lede">BrasCafè dichiara di selezionare il caffè verde alla fonte in oltre trenta paesi produttori. Il sito ne indica le aree principali — nessuna piantagione propria, nessun produttore nominato: solo origini.</p>
        <ul className="origin-field">
          {ORIGINS.map((o, i) => (
            <li key={o.name} className="origin" style={{ ['--i' as string]: i }}>
              <span className="seed" aria-hidden="true" />
              <h3>{o.name}</h3>
              <p>{o.detail}</p>
            </li>
          ))}
        </ul>
        <p className="source">Fonti: <a href={url('/filiera-del-caffe/')} target="_blank" rel="noopener">Filiera del caffè ↗</a> · <a href={url('/miscele-caffe-napoletano/')} target="_blank" rel="noopener">Origini e miscele ↗</a></p>
      </div>

      <div className="story">
        <figure className="story-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/magazzino-verde.webp" alt="Il magazzino del caffè verde di import diretto, foto ufficiale BrasCafè" width={1400} height={1120} loading="lazy" decoding="async" />
          <figcaption className="tag tag-doc">Foto: brascafe.it · magazzino del verde</figcaption>
        </figure>

        <div className="story-text">
          <blockquote className="quote">
            <p><span className="q-line">«Il caffè buono non si improvvisa.</span> <span className="q-line">Si studia, si sceglie, si tosta.</span> <span className="q-line">E poi si ricomincia.»</span></p>
            <footer>— Alfredo Resi, 1936 <cite>(dalla pagina «Chi siamo»)</cite></footer>
          </blockquote>

          <p className="story-lede"><strong>Stesso cognome, stessa fabbrica.</strong> BrasCafè è il marchio di Resi Bras S.r.l., torrefazione familiare della famiglia Resi, oggi alla quarta generazione: non è passata a fondi o multinazionali.</p>

          <div className="timeline">
            <span className="stem" aria-hidden="true"><i /></span>
            <ol>
            {TIMELINE.map((t) => (
              <li key={t.y} className="tl-item">
                <p className="tl-y">{t.y}</p>
                <h3>{t.t}</h3>
                <p>{t.d}</p>
              </li>
            ))}
            </ol>
          </div>
          <p className="source">Fonte: <a href={url('/chi-siamo/')} target="_blank" rel="noopener">brascafe.it — Chi siamo ↗</a></p>
        </div>
      </div>
    </section>
  );
}
