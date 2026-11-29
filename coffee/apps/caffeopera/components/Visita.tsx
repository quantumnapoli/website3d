'use client';
import { useRef } from 'react';
import { useGsap, gsap, reveal } from '@/lib/useGsap';
import { CONTACTS, SHOP, WHATSAPP, OFFICIAL, cat, pp } from '@/lib/data';

export default function Visita() {
  const root = useRef<HTMLElement>(null);
  useGsap(root, ({ reduce }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    reveal(q('.panel > *'), el, 'top 75%');
    reveal(q('.desk > div'), q('.desk')[0], 'top 82%');
    gsap.fromTo(q('.desk'), { borderTopColor: 'rgba(25,21,18,0)' }, { borderTopColor: 'rgba(25,21,18,1)', duration: 1.6, scrollTrigger: { trigger: q('.desk')[0], start: 'top 85%' } });
  });

  return (
    <section id="visita" data-room="visita" className="visita" ref={root} aria-labelledby="h-visita">
      <div className="room-wrap">
        <div className="head">
          <div className="panel">
            <span className="room-n">Sala VII</span>
            <p className="eyebrow">Informazioni per la visita</p>
            <h2 id="h-visita" className="display">Shop, assistenza, rivenditori</h2>
            <p>Tutti i canali qui sotto sono quelli pubblicati sul sito ufficiale di Caffè OPERA. Questa galleria non vende e non raccoglie dati: ogni link porta ai canali del brand.</p>
          </div>
        </div>

        <div className="desk">
          <div>
            <span className="k">Bookshop</span>
            <h3 className="display">Shop online</h3>
            <ul>
              <li>Spedizione in 24/48 h, gratuita per ordini da 29 €<small>Corriere espresso BRT · altrimenti 5,90 €</small></li>
              <li>Promo sullo shop: −10% oltre 59 €, −15% oltre 99 €<small>come indicato nelle schede prodotto al 29/11/2026</small></li>
              <li>Pagamento alla consegna con supplemento di 7 €<small>oppure pagamento rateale Klarna</small></li>
            </ul>
            <a className="btn solid" href={SHOP} target="_blank" rel="noopener">Entra nello shop <span className="arrow" aria-hidden="true">↗</span></a>
          </div>
          <div>
            <span className="k">Assistenza</span>
            <h3 className="display">Contatti</h3>
            <ul>
              <li><a href={WHATSAPP} target="_blank" rel="noopener"><span><small>Assistenza WhatsApp</small>{CONTACTS.whatsapp}</span><span aria-hidden="true">↗</span></a></li>
              <li><a href={CONTACTS.telHref}><span><small>Telefono</small>{CONTACTS.tel}</span><span aria-hidden="true">→</span></a></li>
              <li><a href={CONTACTS.mobileHref}><span><small>Mobile</small>{CONTACTS.mobile}</span><span aria-hidden="true">→</span></a></li>
              {CONTACTS.emails.map((m) => (
                <li key={m}><a href={`mailto:${m}`}><span><small>E-mail</small>{m}</span><span aria-hidden="true">→</span></a></li>
              ))}
            </ul>
          </div>
          <div>
            <span className="k">Per i professionisti</span>
            <h3 className="display">Diventa rivenditore</h3>
            <ul>
              <li>Caffè OPERA si presenta come produttore e grossista di caffè in cialde, capsule e grani.</li>
              <li>«Diventa subito nostro Rivenditore ufficiale e scopri gli innumerevoli vantaggi a te riservati!»<small>invito pubblicato sul sito ufficiale</small></li>
              <li><a href={pp('caffe-in-grani-bar-miscela-leonardo-1-kg')} target="_blank" rel="noopener"><span><small>Per bar e vending</small>Caffè in grani Bar e Vending, 1 kg</span><span aria-hidden="true">↗</span></a></li>
              <li><a href={cat('macchine-da-caffè')} target="_blank" rel="noopener"><span><small>Macchine da caffè</small>Slot Inox a cialde, 15 bar</span><span aria-hidden="true">↗</span></a></li>
            </ul>
            <a className="btn" href={OFFICIAL} target="_blank" rel="noopener">Richiesta dal sito ufficiale <span className="arrow" aria-hidden="true">↗</span></a>
          </div>
        </div>
        <p className="legal">{CONTACTS.company} · dati pubblicati nel footer del sito ufficiale caffeopera.com</p>
      </div>
    </section>
  );
}
