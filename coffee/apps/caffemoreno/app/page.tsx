import Hero from '@/components/Hero';
import Nav from '@/components/Nav';
import Catalog from '@/components/Catalog';
import CulturaStage from '@/components/CulturaStage';
import Director from '@/components/Director';
import Spot from '@/components/Spot';
import { CATALOG_PDF, OFFICIAL, SHOP, TIMELINE } from '@/lib/data';

const ch = (w: string) => w.split('').map((c, i) => <span className="ch" key={i}>{c}</span>);

function Marquee({ words, dir = 'l', ink = false }: { words: string[]; dir?: 'l' | 'r'; ink?: boolean }) {
  const row = (k: number) => (
    <span key={k} aria-hidden={k === 1 ? true : undefined}>
      {words.map((w, i) => (
        <span key={i}>{i % 2 ? <em>{w}</em> : w}</span>
      ))}
    </span>
  );
  return (
    <div className={`marquee${ink ? ' marquee--ink' : ''}`} data-marquee={dir} aria-label={words.join(' · ')} role="img">
      <div className="marquee__skew">
        <div className="marquee__track">{[0, 1].map(row)}</div>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />

        {/* 02 — NAPOLI / IDENTITÀ */}
        <section id="napoli" className="napoli" data-section aria-labelledby="napoli-t">
          <Marquee words={['Il vero espresso napoletano', '·', 'Napoli energy', '·']} />
          <div className="napoli__grid">
            <div className="napoli__img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img data-parallax src="/media/napoli-notte.webp" width={1600} height={905} loading="lazy" decoding="async" alt="Un vicolo del centro di Napoli di notte, basoli bagnati e scie di luce rossa e blu (immagine CGI)" />
              <span className="tag-cgi">CGI · rappresentazione</span>
            </div>
            <div className="napoli__copy">
              <span className="kicker" style={{ color: 'var(--red-hi)' }}>02 · Chi è Caffè Moreno</span>
              <h2 id="napoli-t" className="display" data-burst data-velo>Napoletana. <span className="red">Da tre generazioni.</span></h2>
              <p className="napoli__lede" data-rise>
                Caffè Moreno è un’azienda napoletana nata negli anni ’60 e giunta oggi alla terza generazione della famiglia Percuoco.
                Un prodotto tipico della tradizione napoletana, riconoscibile da una tostatura scura frutto dell’approccio artigianale dei suoi maestri torrefattori.
              </p>
              <div className="stats">
                <div className="stat"><b><span data-count="60">60</span>+</b><span>paesi in cui arriva la cultura napoletana del caffè</span></div>
                <div className="stat"><b>3ª</b><span>generazione della famiglia Percuoco</span></div>
                <div className="stat"><b><span data-count="16000">16.000</span> mq</b><span>lo stabilimento di Casoria (NA)</span></div>
                <div className="stat"><b><span data-count="7">7</span></b><span>depositi nelle principali regioni italiane</span></div>
              </div>
            </div>
          </div>
          <div className="pillars">
            <div className="pillar">
              <span className="kicker">01 · Miscela</span>
              <h3>La vera tradizione napoletana</h3>
              <p>Arabica e Robusta selezionate, con l’attenzione sulla tostatura: un caffè in tazza che rispecchia le regole della tradizione.</p>
            </div>
            <div className="pillar">
              <span className="kicker">02 · Assistenza</span>
              <h3>Un’officina interna</h3>
              <p>Tecnici specializzati per l’assistenza sulle macchine da caffè, tempestiva, su tutto il territorio nazionale.</p>
            </div>
            <div className="pillar">
              <span className="kicker">03 · Rete vendita</span>
              <h3>Agenti in tutte le regioni</h3>
              <p>Un rapporto diretto con il cliente, garantito da una rete commerciale presente su tutto il territorio.</p>
            </div>
          </div>
        </section>

        {/* 03 — STORIA */}
        <section id="storia" className="storia" data-section aria-labelledby="storia-t">
          <div className="storia__head">
            <h2 id="storia-t" className="display" data-burst data-velo>Dal 60 kg<br />al mondo</h2>
            <p data-rise>Una piccola torrefazione nata per servire i bar di Napoli, cresciuta fino a portare il vero espresso napoletano in 60 nazioni. Le tappe, come le racconta l’azienda.</p>
          </div>
          <div className="tl">
            <div className="tl__aside" aria-hidden="true">
              <div className="tl__years">
                {TIMELINE.map((t, i) => <span className="tl__year" key={t.year} data-i={i}>{t.year}</span>)}
              </div>
              <div className="tl__meta">
                <span className="tl__count"><b>01</b> / {String(TIMELINE.length).padStart(2, '0')}</span>
                <span className="tl__bar"><i /></span>
              </div>
            </div>
            <ol className="tl__list">
              {TIMELINE.map((t) => (
                <li className="tl__item" key={t.year}>
                  <span className="tl__y" aria-hidden="true">{t.year}</span>
                  <h3><span className="sr-only">{t.year}: </span>{t.title}</h3>
                  <p>{t.text}</p>
                </li>
              ))}
            </ol>
          </div>
          <p className="storia__src">Fonte: caffemoreno.it/storia</p>
        </section>

        {/* 04 — ENERGIA: wipe + esplosione */}
        <section id="energia" className="energia" data-section aria-labelledby="energia-t">
          <div className="energia__words" aria-hidden="true">
            <p className="display">{ch('Napoli')}</p>
          </div>
          <div className="energia__wipe" aria-hidden="true" />
          <div className="energia__copy">
            <h2 id="energia-t" className="display"><span>Tostatura</span><span>scura.</span></h2>
            <blockquote>
              “Tipica delle torrefazioni del Sud, come la nostra, una tostatura scura è il segreto per ottenere un espresso deciso e molto corposo,
              eliminando l’acidità ed esaltando il sapore aromatico del caffè.”
              <footer>Caffè Moreno · Produzione</footer>
            </blockquote>
          </div>
          <div className="energia__wipe2" aria-hidden="true" />
          <div className="energia__next" aria-hidden="true">
            <p className="display">Dal chicco verde<br /><em>alla latta</em></p>
          </div>
        </section>

        {/* 05 — PROCESSO */}
        <section id="processo" className="processo" data-section aria-labelledby="processo-t">
          <div className="processo__grid">
            <div className="processo__aside">
              <span className="kicker" style={{ color: 'var(--red-hi)' }}>05 · Il processo</span>
              <h2 id="processo-t" className="display" data-burst data-velo>Selezione, miscela, <em>fuoco</em>.</h2>
              <div className="processo__img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img data-parallax src="/media/chicchi.webp" width={1600} height={905} loading="lazy" decoding="async" alt="Chicchi di caffè a tostatura scura in caduta, luce rossa e blu (immagine CGI)" />
                <span className="tag-cgi">CGI · rappresentazione</span>
              </div>
            </div>
            <ol className="steps">
              <li className="step">
                <h3>Selezione</h3>
                <p>Chicchi di caffè verde di specie Arabica e Robusta, cercati per il mondo tra gli altopiani del Brasile e del Centro America e tra le coste dell’Africa.</p>
              </li>
              <li className="step">
                <h3>Miscelatura</h3>
                <p>I torrefattori miscelano più varietà di chicchi, già tostati o ancora crudi, per ottenere il giusto corpo, aroma e gusto: tradizione e innovazione nella stessa miscela.</p>
              </li>
              <li className="step">
                <h3>Tostatura scura</h3>
                <p>Ciò che contraddistingue Caffè Moreno. Dopo il raffreddamento i chicchi vanno alle linee di produzione: grani da bar, macinato per la casa, vending, cialde e capsule.</p>
              </li>
              <li className="step">
                <h3>Conservazione</h3>
                <p>Azoto nelle latte e valvola nelle buste: le miscele mantengono nel tempo le caratteristiche che fanno di Moreno un vero espresso napoletano.</p>
              </li>
            </ol>
          </div>
          <div className="capacity" role="group" aria-label="Capacità produttiva giornaliera">
            <div className="cap"><b>~<span data-count="70">70</span> t</b><span>caffè torrefatto al giorno, capacità complessiva</span></div>
            <div className="cap"><b><span data-count="57">57</span> t</b><span>grani in confezioni</span></div>
            <div className="cap"><b><span data-count="25">25</span> t</b><span>grani in barattolo</span></div>
            <div className="cap"><b><span data-count="18">18</span> t</b><span>macinato sottovuoto</span></div>
            <div className="cap"><b><span data-count="720000">720.000</span></b><span>pezzi monodose</span></div>
          </div>
          <p className="processo__src">Capacità giornaliera delle singole linee di confezionamento. Fonte: caffemoreno.it/produzione</p>
        </section>

        {/* 06 — CATALOGO */}
        <Catalog />

        {/* 06b — LO SPOT UFFICIALE */}
        <Spot />

        {/* 07 — CULTURA DELL'ESPRESSO */}
        <section id="cultura" className="cultura" data-section aria-labelledby="cultura-t">
          <div className="cultura__head">
            <span className="kicker" style={{ color: 'var(--red-deep)' }}>07 · Cultura dell’espresso</span>
            <h2 id="cultura-t" className="display" data-burst data-velo>Una tazzina, <em>una città</em>.</h2>
          </div>
          <CulturaStage />
          <div className="cultura__grid">
            <div className="cultura__pour">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img data-parallax src="/media/estrazione.webp" width={800} height={1000} loading="lazy" decoding="async" alt="Estrazione di un espresso in una tazzina bianca su fondo nero (immagine CGI)" />
              <span className="tag-cgi">CGI · rappresentazione</span>
            </div>
            <div>
              <p className="lead" data-rise>Che si usi una macchina a leva tradizionale o una automatica, ogni estrazione deve restituire il carattere intenso e cremoso delle miscele. Per questo i banchi che le servono raccontano Moreno meglio di qualsiasi slogan.</p>
              <div className="places">
                <div className="place">
                  <b>1972</b>
                  <div><h3>Gran Caffè Gambrinus · Napoli</h3><p>Il bar più prestigioso di Napoli, secondo l’azienda, serve ancora oggi le sue migliori miscele.</p></div>
                </div>
                <div className="place">
                  <b>1996</b>
                  <div><h3>L’espresso a casa</h3><p>Tra le prime torrefazioni campane a dedicare linee al monoporzionato: cialde in carta filtro, poi capsule compatibili.</p></div>
                </div>
                <div className="place">
                  <b>2010</b>
                  <div><h3>Antico Caffè Greco · Roma</h3><p>Con l’acquisizione del marchio Caffè Teichner arriva la fornitura allo storico caffè di via Condotti.</p></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 08 — SHOP & HORECA */}
        <section id="horeca" className="horeca" data-section aria-labelledby="horeca-t">
          <h2 id="horeca-t" className="sr-only">Dove acquistare: shop online e canale Ho.Re.Ca.</h2>
          <div className="split">
            <div className="split__half split__half--b2c">
              <span className="kicker">Per la casa · B2C</span>
              <p className="display" data-velo>Lo shop ufficiale</p>
              <p className="lead">Capsule compatibili, cialde compostabili, macinato per moka e caffè in grani: le miscele Moreno si acquistano online su caffemorenoshop.it.</p>
              <ul>
                <li>Capsule compatibili Nespresso®*, A Modo Mio®*, Dolce Gusto®*, Espresso Point®*</li>
                <li>Cialde E.S.E. 44 mm in carta filtro compostabile</li>
                <li>Macinato per moka: Aroma di Napoli, Gran Miscela, Miscela Classica</li>
                <li>Caffè in grani: Miscela Vending in formati da 1, 3 e 6 kg</li>
              </ul>
              <div className="split__actions">
                <a className="btn btn--ink" href={SHOP} target="_blank" rel="noopener">Vai allo shop <span className="arrow">↗</span></a>
                <a className="btn" href="https://caffemorenoshop.it/collections/all" target="_blank" rel="noopener">Tutti i prodotti <span className="arrow">↗</span></a>
              </div>
            </div>
            <div className="split__half split__half--b2b">
              <span className="kicker" style={{ color: 'var(--red-hi)' }}>Per bar, ristoranti, uffici · B2B</span>
              <p className="display" data-velo>Ho.Re.Ca. &amp; vending</p>
              <p className="lead">La Linea Bar è il punto di forza dell’offerta Moreno: latte da 3 kg con sistema salva-aroma e azoto, buste da 1 kg con valvola. Per il canale professionale l’azienda indica:</p>
              <ul>
                <li>agenti commerciali presenti in tutte le regioni</li>
                <li>officina interna e tecnici specializzati per l’assistenza sulle macchine</li>
                <li>7 depositi: Lombardia, Lazio, Calabria, Puglia, Sicilia, Piemonte, Molise</li>
                <li>Linea Vending e merchandising per il locale: insegne, tazze, abbigliamento</li>
              </ul>
              <div className="contact">
                <a href="tel:+390817590601"><span>Telefono</span>+39 081 759 0601</a>
                <a href="mailto:info@caffemoreno.it"><span>Email</span>info@caffemoreno.it</a>
                <address><span>Sede</span>Via Capri 1, 80026 Casoria (NA)</address>
              </div>
              <div className="split__actions">
                <a className="btn btn--red" href={CATALOG_PDF} target="_blank" rel="noopener">Catalogo PDF <span className="arrow">↗</span></a>
                <a className="btn" href="https://caffemoreno.it/#contatti" target="_blank" rel="noopener">Contatti ufficiali <span className="arrow">↗</span></a>
                <a className="btn" href="https://caffemoreno.it/merchandising/" target="_blank" rel="noopener">Merchandising <span className="arrow">↗</span></a>
              </div>
            </div>
          </div>
          <div className="world">
            <b><span data-count="60">60</span></b>
            <p>nazioni, 4 continenti: oltre alla rete italiana, Caffè Moreno esporta le sue miscele nel mondo, portando con sé la cultura napoletana del caffè. Per l’estero il riferimento è il sito ufficiale.<br /><a href="https://caffemoreno.it/en/" target="_blank" rel="noopener" style={{ fontWeight: 800 }}>caffemoreno.it/en ↗</a></p>
          </div>
        </section>

        {/* 09 — FINALE */}
        <section id="finale" className="finale" data-section aria-labelledby="finale-t">
          <div className="finale__stage">
            <Marquee words={['Il vero espresso napoletano', '·', 'Caffè Moreno', '·']} />
            <div className="finale__center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/products/top-espresso.webp" width={529} height={760} loading="lazy" decoding="async" alt="Latta Caffè Moreno Top Espresso — foto prodotto ufficiale" />
              <h2 id="finale-t" className="display" data-burst>Il vero espresso<br />napoletano.</h2>
              <p>Dalla goccia al Vesuvio, dal Vesuvio alla tazzina. Scegli la tua miscela.</p>
              <div className="finale__ctas">
                <a className="btn btn--red" href={SHOP} target="_blank" rel="noopener">Acquista sullo shop <span className="arrow">↗</span></a>
                <a className="btn" href={OFFICIAL} target="_blank" rel="noopener">caffemoreno.it <span className="arrow">↗</span></a>
              </div>
            </div>
            <Marquee words={['Napoli energy', '·', 'Casoria · Napoli', '·']} dir="r" ink />
          </div>

          <footer className="concept-note">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-moreno.webp" width={640} height={236} loading="lazy" alt="Caffè Moreno" />
            <div>
              <p>
                Concept dimostrativo indipendente, non affiliato né approvato da Caffè Moreno SRL. Marchi, loghi e fotografie di prodotto appartengono ai rispettivi
                titolari; video e immagini CGI sono generati con intelligenza artificiale a scopo dimostrativo. Testi e dati provengono dal sito ufficiale, dal catalogo e dallo shop ufficiale.
              </p>
              <p>*I marchi Nespresso®, A Modo Mio®, Lavazza®, Espresso Point®, Dolce Gusto® non sono di proprietà di Caffè Moreno srl né di aziende collegate.</p>
              <nav aria-label="Collegamenti esterni">
                <a href={OFFICIAL} target="_blank" rel="noopener">Sito ufficiale caffemoreno.it ↗</a>
                <a href={SHOP} target="_blank" rel="noopener">Shop ufficiale ↗</a>
                <a href="https://www.instagram.com/caffemoreno/" target="_blank" rel="noopener">Instagram ↗</a>
              </nav>
            </div>
          </footer>
        </section>
      </main>
      <Director />
    </>
  );
}
