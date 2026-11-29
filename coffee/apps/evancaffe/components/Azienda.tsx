// SEZIONE 02 — identità: fatti verificati da evancaffe.it (chisiamo.asp, home, footer).

const STATS = [
  { v: 1995, u: '', from: 1950, label: 'Anno di nascita a Ravenna, dalla passione del titolare.' },
  { v: 38, u: 'mm', pre: 'E.S.E. · Ø ', from: 0, label: 'Formati di cialda in carta filtro compostabile confezionati in torrefazione.' },
  { v: 3, u: 'sistemi', from: 0, label: 'Famiglie di capsule compatibili: Lavazza®*, Nespresso®*, Nescafé®* Dolce Gusto®*.' },
  { v: 2, u: 'sedi', from: 0, label: 'Torrefazione in Via Dismano e negozio in Circonvallazione Piazza d’Armi, Ravenna.' },
];
import AziendaFx from './AziendaFx';

export default function Azienda() {

  return (
    <section id="azienda" className="azienda" aria-labelledby="az-h">
      <AziendaFx />
      <div className="wrap az-grid">
        <div className="az-title">
          <div className="sec-code"><span className="partno" aria-hidden="true">02</span><span className="label label--gold">Azienda · dati di targa</span></div>
          <h2 id="az-h" className="title">
            <span className="row" style={{ display: 'block', overflow: 'hidden' }}><span style={{ display: 'block' }}>Piccola torrefazione,</span></span>
            <span className="row" style={{ display: 'block', overflow: 'hidden' }}><span style={{ display: 'block' }} className="gold">grande lavoro</span></span>
            <span className="row" style={{ display: 'block', overflow: 'hidden' }}><span style={{ display: 'block' }}>di squadra.</span></span>
          </h2>
        </div>
        <div className="az-text">
          <p className="lead">Evan Caffè è una piccola Torrefazione Artigianale nel cuore di Ravenna, nata nel 1995 dalla passione del titolare.</p>
          <p className="body">Oltre a tostare il caffè con la massima cura, confeziona cialde in carta filtro compostabile — formato E.S.E. o diametro 38 — e capsule compatibili, per privati, aziende e rivenditori. È una tra le poche torrefazioni in Italia a confezionare cialde di orzo e di cicoria, radice tostata e macinata.</p>
          <p className="body">Questa pagina usa il linguaggio di una macchina perfetta per raccontare l’opposto di una catena di montaggio: lavorazioni a piccole dosi, miscele in grani o macinate sul momento.</p>
        </div>
        <div className="az-photo">
          <figure>
            <span className="frame" aria-hidden="true" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/insegna.webp" alt="Insegna Evan Caffè su pali in acciaio, foto pubblicata sul sito ufficiale" width={800} height={634} loading="lazy" decoding="async" />
          </figure>
          <figcaption><span className="tag-cgi tag-real">Foto ufficiale · evancaffe.it</span><span className="label">Fig. 02</span></figcaption>
        </div>

        <div className="stats">
          {STATS.map((s, i) => (
            <div className="stat" key={i}>
              <span className="label">Dato {String(i + 1).padStart(2, '0')}</span>
              <span className="v">{s.pre && <span className="u" style={{ marginLeft: 0, marginRight: 4 }}>{s.pre}</span>}<span data-count={s.v} data-from={s.from}>{s.v}</span>{s.u && <span className="u">{s.u}</span>}</span>
              <p>{s.label}</p>
            </div>
          ))}
        </div>

        <div className="quote">
          <span className="label">Dichiarazione · condizioni di vendita sul sito</span>
          <figure>
            <blockquote>
              Questa è un’autentica torrefazione artigianale, pertanto – per definizione – non produciamo “a quantità industriale”.
            </blockquote>
            <figcaption><cite className="label">Evan Caffè — evancaffe.it</cite></figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
