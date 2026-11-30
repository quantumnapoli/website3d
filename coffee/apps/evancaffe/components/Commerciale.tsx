// SEZIONI 07–08 — percorso commerciale reale: aziende/rivenditori (B2B) e punti vendita con spia "aperto ora".
import { Status, Hours, TORREFAZIONE, BUTEGA } from './Orari';
import { AziendeFx, NegoziFx } from './CommercialeFx';

export function Aziende() {
  return (
    <section id="aziende" className="aziende" aria-labelledby="b2b-h">
      <AziendeFx />
      <div className="wrap">
        <div className="sec-head az-head">
          <div style={{ gridColumn: '1 / -1' }} className="sec-code"><span className="partno" aria-hidden="true">07</span><span className="label label--gold">Aziende · uffici · rivenditori</span></div>
          <h2 id="b2b-h" className="title">Moduli<br />per chi lavora</h2>
          <p className="body">Evan Caffè vende cialde, capsule e miscele a privati, aziende e rivenditori. Tre servizi documentati sul sito ufficiale, da attivare direttamente con la torrefazione.</p>
        </div>
        <div className="modules">
          <article className="module">
            <div className="hdr"><span className="label">Mod. A</span><span className="lamp" aria-hidden="true" /></div>
            <h3>Macchine in comodato d’uso gratuito</h3>
            <p>La ditta fornisce ad aziende e privati macchine da caffè in comodato d’uso gratuito, da abbinare a cialde e capsule della torrefazione.</p>
            <a className="btn btn--ghost" href="tel:+39054463528">Chiama 0544 63528</a>
          </article>
          <article className="module">
            <div className="hdr"><span className="label">Mod. B</span><span className="lamp" aria-hidden="true" /></div>
            <h3>Hai partita IVA?</h3>
            <p>Registrandosi sullo shop come azienda si possono scoprire le condizioni riservate ai titolari di partita IVA.</p>
            <a className="btn" href="https://www.evancaffe.it/registrazione.asp" target="_blank" rel="noopener">Registrati sullo shop <span className="arr" aria-hidden="true">↗</span></a>
          </article>
          <article className="module">
            <div className="hdr"><span className="label">Mod. C</span><span className="lamp" aria-hidden="true" /></div>
            <h3>Conto lavoro e marchio proprio</h3>
            <p>Per torrefazioni, vending e negozi: prodotti in cialda carta filtro a proprio marchio e tostatura di caffè in grani.</p>
            <a className="btn btn--ghost" href="mailto:info@evancaffe.it?subject=Conto%20lavoro">Scrivi a info@evancaffe.it</a>
          </article>
        </div>
        <div className="direct" aria-label="Contatti diretti">
          <a href="tel:+39054463528"><span className="label">Torrefazione</span><span className="v">0544 63528</span></a>
          <a href="tel:+393356296633"><span className="label">Cellulare</span><span className="v">335 6296633</span></a>
          <a href="https://wa.me/393357614631" target="_blank" rel="noopener"><span className="label">WhatsApp</span><span className="v">335 7614631</span></a>
          <a href="mailto:info@evancaffe.it"><span className="label">Email</span><span className="v">info@evancaffe.it</span></a>
        </div>
      </div>
    </section>
  );
}

export function Negozi() {
  return (
    <section id="negozi" className="negozi" aria-labelledby="ng-h">
      <NegoziFx />
      <div className="wrap">
        <div className="sec-head ng-head">
          <div style={{ gridColumn: '1 / -1' }} className="sec-code"><span className="partno" aria-hidden="true">08</span><span className="label label--gold">Punti vendita · Ravenna</span></div>
          <h2 id="ng-h" className="title">Due stazioni,<br /><span className="gold">una città</span></h2>
        </div>
        <div className="stations">
          <article className="station">
            <div className="st-head"><span className="label">Stazione A · Torrefazione</span><Status week={TORREFAZIONE} /></div>
            <div className="st-body">
              <h3>Evan Caffè S.a.s.</h3>
              <address>Via Dismano 114/i<br />48124 Ravenna</address>
              <p className="body" style={{ margin: 0, fontSize: 15 }}>La sede della torrefazione, con un piccolo punto vendita: cialde, capsule e miscele artigianali in grani o macinate sul momento.</p>
              <Hours week={TORREFAZIONE} />
              <div className="st-actions">
                <a className="btn" href="https://www.google.com/maps/search/?api=1&query=Via%20Dismano%20114%2Fi%2048124%20Ravenna" target="_blank" rel="noopener">Indicazioni <span className="arr" aria-hidden="true">↗</span></a>
                <a className="btn btn--ghost" href="tel:+39054463528">0544 63528</a>
              </div>
              <p className="st-note">Orari: “Dal Lunedì al Venerdì 8:30 / 12:30”, da evancaffe.it. Chiusure per ferie e festività sono annunciate nelle news del sito.</p>
            </div>
          </article>
          <article className="station">
            <div className="st-head"><span className="label">Stazione B · Negozio</span><Status week={BUTEGA} /></div>
            <div className="st-body">
              <h3>La Butega de Cafè</h3>
              <address>Circonvallazione Piazza d’Armi, 20<br />Ravenna (RA)</address>
              <p className="body" style={{ margin: 0, fontSize: 15 }}>Il negozio aperto nel 2024 dove si vede dal vivo la tostatura e si acquista la propria miscela in grani o macinata, appena tostata.</p>
              <Hours week={BUTEGA} />
              <div className="st-actions">
                <a className="btn" href="https://www.google.com/maps/search/?api=1&query=Circonvallazione%20Piazza%20d%27Armi%2020%20Ravenna" target="_blank" rel="noopener">Indicazioni <span className="arr" aria-hidden="true">↗</span></a>
                <a className="btn btn--ghost" href="tel:+393930399784">393 0399784</a>
              </div>
              <p className="st-note">Orari dalla news “Nuovi orari di apertura” (17/03/2025) e telefono dalla news d’inaugurazione, su evancaffe.it.</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
