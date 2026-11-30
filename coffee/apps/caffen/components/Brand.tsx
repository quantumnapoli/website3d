import Grid from './Grid';
import { AWARDS, COUNTRIES, SHOP } from './data';

const P = 'https://www.caffen.it';

export function Qualita() {
  return (
    <section id="qualita" className="qualita dark" data-section aria-labelledby="q-h">
      <Grid tone="dark" />
      <div className="q__head">
        <header className="shead">
          <span className="shead__n" aria-hidden="true">06</span>
          <p className="shead__k mono">Riconoscimenti · certificazioni</p>
        </header>
        <h2 id="q-h" className="h2">
          <span className="mask"><span data-rise>Qualità</span></span>
          <span className="mask"><span data-rise>premiata.</span></span>
        </h2>
      </div>

      <div className="q__certs">
        <div className="cert">
          <p className="cert__k mono">Miscela</p>
          <p className="cert__v">Espresso Italiano Certificato</p>
          <p className="cert__t">Maxima, 100% arabica, certificata dall’Istituto Nazionale Espresso Italiano (INEI), di cui Caffen è socio dal 2007.</p>
        </div>
        <div className="cert">
          <p className="cert__k mono">Sistema</p>
          <p className="cert__v">ISO 9001:2015</p>
          <p className="cert__t">Gestione della qualità certificata, con analisi microbiologiche periodiche sul caffè tostato.</p>
        </div>
        <div className="cert">
          <p className="cert__k mono">Persone</p>
          <p className="cert__v">Patente di Assaggiatore</p>
          <p className="cert__t">Dal 2006 AD e direttore commerciale sono Espresso Specialist IIAC; tutti in azienda hanno la Patente di Assaggiatore di Caffè.</p>
        </div>
      </div>

      <table className="spec">
        <caption className="mono">Tavola dei riconoscimenti · fonte: caffen.it, sezione Riconoscimenti</caption>
        <thead>
          <tr><th scope="col">Anno</th><th scope="col">Riconoscimento</th><th scope="col">Concorso / ente</th></tr>
        </thead>
        <tbody>
          {AWARDS.map((a, i) => (
            <tr key={i}>
              <td className="mono">{a.y}</td>
              <td>{a.what}</td>
              <td>{a.who}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <a className="lnk lnk--q" href={`${P}/blog/category/riconoscimenti/`} target="_blank" rel="noopener">Tutti i riconoscimenti su caffen.it ↗</a>
    </section>
  );
}

export function Mondo() {
  return (
    <section id="mondo" className="mondo" data-section aria-labelledby="m-h">
      <Grid tone="light" />
      <div className="m__head">
        <header className="shead">
          <span className="shead__n" aria-hidden="true">07</span>
          <p className="shead__k mono">Export · fiere internazionali</p>
        </header>
        <h2 id="m-h" className="h2">
          <span className="mask"><span data-rise>Da Napoli,</span></span>
          <span className="mask"><span data-rise>{COUNTRIES.length} paesi.</span></span>
        </h2>
        <p className="lead">
          L’export comincia nel 2002. Oggi la pagina “Caffen nel mondo” elenca {COUNTRIES.length} paesi in cui il prodotto è distribuito,
          con un distributore esclusivo per la Serbia.
        </p>
      </div>
      <div className="board" role="list" aria-label="Paesi in cui è distribuito il prodotto">
        {COUNTRIES.map((c, i) => (
          <p key={c} role="listitem" className="board__row">
            <span className="mono">{String(i + 1).padStart(2, '0')}</span>
            <span>{c}</span>
          </p>
        ))}
      </div>
      <div className="fairs">
        <p className="mono fairs__k">Ultime presenze in fiera · dal blog ufficiale</p>
        <ul>
          <li><span className="mono">11–14.03.2025</span> FOODEX Japan, Tokyo · 50ª edizione · stand Regione Campania</li>
          <li><span className="mono">19–23.10.2024</span> SIAL Paris</li>
          <li><span className="mono">07–10.05.2024</span> Cibus, Parma · 22ª edizione</li>
          <li><span className="mono">05–08.03.2024</span> FOODEX Japan, Tokyo · 49ª edizione</li>
        </ul>
        <a className="lnk lnk--q" href={`${P}/distributori/`} target="_blank" rel="noopener">Distribuzione all’estero: contatta Caffen ↗</a>
      </div>
    </section>
  );
}

const PATHS = [
  { n: 'A', k: 'Shop online', who: 'Casa · privati', t: 'Grani, macinato, cialde e capsule: le miscele della collezione in vendita diretta.', href: SHOP, cta: 'shop.caffen.it' },
  { n: 'B', k: 'Bar e Horeca', who: 'Professionisti', t: 'Linee Espresso Bar da 1000 e 3000 g, Green Line per ristoranti e comunità, accessori bar coordinati: tazze, tovaglioli, portazucchero.', href: `${P}/accessori-bar/`, cta: 'Accessori bar' },
  { n: 'C', k: 'Vending', who: 'Distributori automatici', t: 'Miscela Vending in grani e cialde, studiate con esperti del settore per uffici e spazi pubblici.', href: `${P}/vending/`, cta: 'Linea Vending' },
  { n: 'D', k: 'Private Label', who: 'Marchi terzi', t: 'Miscele personalizzate: dalla creazione con il mastro torrefattore al confezionamento in grani, macinato sottovuoto, cialde e capsule compatibili.', href: `${P}/private-label/`, cta: 'Crea la tua miscela' },
  { n: 'E', k: 'Formazione', who: 'Baristi e appassionati', t: 'Corsi con l’Istituto Internazionale Assaggiatori Caffè: Espresso Italiano Tasting, Specialist, Experience e Latte Art.', href: `${P}/formazione/`, cta: 'I corsi' },
  { n: 'F', k: 'Distribuzione estero', who: 'Importatori', t: 'Informazioni sulla distribuzione internazionale direttamente dall’azienda.', href: `${P}/distributori/`, cta: 'Caffen nel mondo' },
];

export function Cantiere() {
  return (
    <section id="cantiere" className="cantiere" data-section aria-labelledby="c-h">
      <Grid tone="light" />
      <div className="c__head">
        <header className="shead">
          <span className="shead__n" aria-hidden="true">08</span>
          <p className="shead__k mono">Percorsi commerciali · B2C e B2B</p>
        </header>
        <h2 id="c-h" className="h2">
          <span className="mask"><span data-rise>Sei ingressi,</span></span>
          <span className="mask"><span data-rise>un’unica torrefazione.</span></span>
        </h2>
      </div>
      <ul className="paths">
        {PATHS.map((p) => (
          <li key={p.n} className="path">
            <span className="path__rule" data-draw aria-hidden="true" />
            <p className="path__n mono">Ingresso {p.n} · {p.who}</p>
            <h3 className="h3">{p.k}</h3>
            <p>{p.t}</p>
            <a className="lnk" href={p.href} target="_blank" rel="noopener">{p.cta} ↗</a>
          </li>
        ))}
      </ul>

      <address className="contact">
        <div>
          <p className="mono contact__k">Sede operativa</p>
          <p>Via Giuseppe Meazza, 39<br />80026 Casoria (NA)</p>
        </div>
        <div>
          <p className="mono contact__k">Telefono</p>
          <p><a href="tel:+390817871023">+39 081 787 1023</a><br /><a href="tel:+390817871022">+39 081 787 1022</a></p>
        </div>
        <div>
          <p className="mono contact__k">Email</p>
          <p><a href="mailto:caffen@caffen.it">caffen@caffen.it</a></p>
        </div>
        <div>
          <p className="mono contact__k">Sede legale</p>
          <p>Via Santa Lucia, 36<br />80132 Napoli (NA)</p>
        </div>
        <a className="btn btn--solid" href={`${P}/contatti/`} target="_blank" rel="noopener">Contatti ufficiali ↗</a>
      </address>
    </section>
  );
}
