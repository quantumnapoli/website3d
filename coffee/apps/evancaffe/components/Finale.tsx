// SEZIONE 09 — finale: le ante d'acciaio si aprono sull'ultimo fotogramma della macchina, CTA forte verso lo shop reale.
import FinaleFx from './FinaleFx';

export default function Finale() {
  return (
    <section id="finale" className="finale" aria-labelledby="fin-h">
      <FinaleFx />
      <div className="fin-bg">
        <picture>
          <source media="(max-width: 767px)" srcSet="/media/cgi-reveal-v.webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/cgi-reveal.webp" alt="Fotogramma CGI: busta Evan Caffè sul bordo della vasca di raffreddamento piena di chicchi tostati" width={1600} height={905} loading="lazy" decoding="async" />
        </picture>
      </div>
      <div className="fin-shutter" aria-hidden="true"><i /><i /></div>
      <div className="fin-content">
        <div className="sec-code"><span className="partno" aria-hidden="true">09</span><span className="label label--gold">Fine sequenza · uscita prodotto</span></div>
        <h2 id="fin-h" className="title">
          <span className="row"><span>Da crudo</span></span>
          <span className="row"><span className="gold">a cotto.</span></span>
          <span className="row"><span>A casa tua.</span></span>
        </h2>
        <p className="lead">Miscele in grani e macinate, cialde compostabili, capsule compatibili: si ordinano sullo shop di Evan Caffè o si ritirano a Ravenna.</p>
        <div className="fin-ctas">
          <a className="btn" href="https://www.evancaffe.it/shop.asp" target="_blank" rel="noopener">Visita lo shop ufficiale <span className="arr" aria-hidden="true">↗</span></a>
          <a className="btn btn--ghost" href="https://www.evancaffe.it/" target="_blank" rel="noopener">evancaffe.it <span className="arr" aria-hidden="true">↗</span></a>
          <a className="btn btn--ghost" href="tel:+39054463528">Chiama la torrefazione</a>
        </div>
        <div className="fin-meta">
          <span className="tag-cgi">Immagine di sfondo: CGI · rappresentazione</span>
          <a className="label" href="https://www.instagram.com/torrefazione_evan_caffe/" target="_blank" rel="noopener">Instagram ↗</a>
          <a className="label" href="https://www.facebook.com/torrefazionevancaffe/" target="_blank" rel="noopener">Facebook ↗</a>
        </div>
      </div>
    </section>
  );
}
