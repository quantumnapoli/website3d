import { Suspense } from 'react';
import Hero from '@/components/Hero';
import Reel from '@/components/Reel';
import Direction from '@/components/Direction';
import Flashback from '@/components/Flashback';
import { BLENDS, ORIGINS, SINGLE, GROUND, GIFTS, OFFICIAL, SHOP, CONTACTS, ABOUT, LAB } from '@/data/content';

function Ciak({ sc, take, title }: { sc: number; take: number; title: string }) {
  return (
    <div className="ciak" aria-hidden>
      <span className="ciak-arm" />
      <span className="ciak-board">
        <span>Pericaff</span>
        <span>SC. {sc}</span>
        <span>Ciak {take}</span>
        <span className="ciak-title">{title}</span>
      </span>
    </div>
  );
}

function SceneHead({ sc, take, kicker, title, children }: { sc: number; take: number; kicker: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="scene-head">
      <Ciak sc={sc} take={take} title={kicker} />
      <p className="scene-kicker">
        <span className="scene-n">SC. {sc}</span> {kicker}
      </p>
      <h2 className="scene-title" data-cut>{title}</h2>
      {children && <div className="scene-lede" data-dissolve>{children}</div>}
    </header>
  );
}

export default function Page() {
  return (
    <>
      <Reel />
      <Direction />
      <div className="grain" aria-hidden />
      <main>
        <Hero />

        <Suspense fallback={null}>
        {/* SC. 2 — LA BOTTEGA: identità verificata */}
        <section id="sc2" className="scene bottega" aria-labelledby="sc2-t">
          <div className="iris-wrap" data-iris>
            <div className="bottega-grid">
              <div className="bottega-text">
                <p className="scene-kicker"><span className="scene-n">SC. 2</span> La bottega · esterno giorno</p>
                <h2 id="sc2-t" className="scene-title">Una bottega sulla via Tiburtina</h2>
                <div className="intertitle" data-cut>
                  <p>
                    «La nostra storia inizia in una piccola bottega sulla via Tiburtina, vicino agli stabilimenti di posa della De Paolis,
                    quando il cinema italiano era florido e il pubblico impazziva per gli “spaghetti western” di Sergio Leone.»
                  </p>
                  <cite>Pericaff, dal sito ufficiale</cite>
                </div>
                <p className="body" data-dissolve>
                  In quella torrefazione artigianale i crudi si tostavano con una <strong>tostatrice a legna</strong>, «con la stessa maestria
                  delle antiche caffetterie del ‘700». Da lì l’azienda è cresciuta, solida e proattiva, senza perdere il contatto diretto con chi
                  beve il suo caffè.
                </p>
                <dl className="facts" data-dissolve>
                  <div><dt>oltre</dt><dd>60 anni</dd><dd className="facts-s">di esperienza nella torrefazione</dd></div>
                  <div><dt>oggi</dt><dd>bar e ristoranti</dd><dd className="facts-s">in buona parte d’Italia, con caffè e servizi integrati</dd></div>
                  <div><dt>sede</dt><dd>Roma</dd><dd className="facts-s">Coffee and Coffee Group S.r.l.</dd></div>
                </dl>
              </div>
              <Flashback />
            </div>

            <aside className="nota" aria-labelledby="nota-t" data-dissolve>
              <p className="nota-k" id="nota-t">Nota di regia</p>
              <p>
                Il bianco e nero, il sipario, i cartelli e la Roma degli anni Sessanta sono <em>scelte di regia</em> di questo concept, non
                capitoli della storia aziendale. L’unico legame con il cinema è quello che Pericaff racconta di sé: una bottega su via
                Tiburtina, vicino agli stabilimenti De Paolis. Nessun film, attore, set o anno è attribuito al marchio.
              </p>
            </aside>
          </div>
        </section>
        </Suspense>
        <Suspense fallback={null}>
        {/* SC. 3 — IL CAST: famiglia e valori */}
        <section id="sc3" className="scene cast" aria-labelledby="sc3-t">
          <SceneHead sc={3} take={1} kicker="Il cast · interno famiglia" title={<span id="sc3-t">Una storia d’amore, una famiglia</span>}>
            <p>
              «Nasciamo oltre 60 anni fa da una storia d’amore, una passione riconosciuta e ancora viva nella nostra famiglia.» All’epoca si
              diceva che quel caffè fosse <em>«la vitamina dello spirito»</em>.
            </p>
          </SceneHead>
          <ol className="credits-list" data-dolly="2">
            <li data-cut><span className="cr-role">fondatore del marchio e dell’attività</span><span className="cr-dots" aria-hidden /><span className="cr-name">Michele Perifano</span></li>
            <li data-cut><span className="cr-role">Direttore Generale, alla guida dal 2000</span><span className="cr-dots" aria-hidden /><span className="cr-name">Stefano Perifano</span></li>
            <li data-cut><span className="cr-role">Direttore Commerciale e Amministratore Unico</span><span className="cr-dots" aria-hidden /><span className="cr-name">Leandro Perifano</span></li>
            <li data-cut><span className="cr-role">Direttrice Amministrativa e Logistica</span><span className="cr-dots" aria-hidden /><span className="cr-name">Roberta Perifano</span></li>
          </ol>
          <div className="cast-quotes">
            <blockquote data-dissolve>
              <p>«Si dice che mediamente il corpo umano sia composto per il 65% di acqua, nel mio caso il 99% è caffè!»</p>
              <footer>Leandro Perifano</footer>
            </blockquote>
            <blockquote data-dissolve>
              <p>«Il nostro obiettivo non è quello di diventare grandi ad ogni costo, ma di essere consapevoli e fedeli a noi stessi.»</p>
              <footer>I valori di Pericaff</footer>
            </blockquote>
          </div>
          <p className="fuori-campo" data-dissolve>
            <span className="fc-k">Fuori campo</span> L’azienda firma anche una <em>produzione artistica</em>: i calendari Pericaff (nel 2023
            «Kosmopolitès», opere di Desire Perifano, a cura di Alessia Perifano) e le porcellane «Dedicato a Roma» illustrate da Filippo
            Sassoli. <a href="https://pericaff.com/produzione-artistica/" target="_blank" rel="noopener">Produzione artistica sul sito ufficiale</a>
          </p>
        </section>
        </Suspense>
        <Suspense fallback={null}>
        {/* SC. 4 — IL METODO: processo documentato */}
        <section id="sc4" className="scene metodo" aria-labelledby="sc4-t">
          <SceneHead sc={4} take={2} kicker="Il metodo · découpage" title={<span id="sc4-t">Quattro inquadrature, una tazzina</span>}>
            <p>Il procedimento descritto dall’azienda, montato come un découpage: dal crudo alla tazzina servita al bar.</p>
          </SceneHead>
          <ol className="decoupage" data-dolly="4">
            {[
              { n: 1, t: 'Il crudo', img: '/media/altogradimento.webp', w: 864, h: 1080, alt: 'Buste Altogradimento su un sacco di juta pieno di chicchi (foto ufficiale Pericaff)', d: 'Solo crudi che l’azienda conosce bene, selezionati all’origine dal suo specialista secondo elevati standard e testati con panel di valutazione organolettica.' },
              { n: 2, t: 'La tostatura', img: '/media/pour.webp', w: 1040, h: 542, alt: 'Chicchi tostati che cadono in una cascata (foto ufficiale Pericaff)', d: 'Il caffè viene tostato premiscelato, senza aggiungere acqua per il raffreddamento e il recupero del peso.' },
              { n: 3, t: 'Il riposo', img: '/media/fiordicrema-beans.webp', w: 1080, h: 1080, alt: 'Confezione Fior di Crema adagiata su chicchi tostati (foto ufficiale Pericaff)', d: 'Riposa nei silos fino al raggiungimento della giusta maturazione.' },
              { n: 4, t: 'Al bar', img: '/media/grinder.webp', w: 1080, h: 1080, alt: 'Caffè macinato al momento e versato in una busta di carta (foto ufficiale Pericaff)', d: 'Lavorato presso i clienti: macinato fresco e sapientemente estratto in tazzina.' },
            ].map((f) => (
              <li key={f.n} className="shot">
                <div className="shot-frame" data-develop>
                  <img src={f.img} alt={f.alt} width={f.w} height={f.h} loading="lazy" decoding="async" />
                  <span className="shot-n" aria-hidden>INQ. {f.n}</span>
                </div>
                <h3>{f.t}</h3>
                <p>{f.d}</p>
              </li>
            ))}
          </ol>
          <div className="aggettivi">
            <p className="agg-k" data-cut>Il prodotto, in cinque aggettivi (parola dell’azienda)</p>
            <dl>
              {[
                ['di alta qualità', 'selezionato all’origine e testato con panel di valutazione organolettica'],
                ['trasversale', 'nella varietà della gamma, tutte le possibili esigenze di gusto'],
                ['flessibile', 'personalizzabile in base alla somministrazione e al consumo dei clienti'],
                ['garantito', 'controllato a campione in tutta la filiera, prima di arrivare ai bar'],
                ['in evoluzione', 'prodotto naturale, mai uguale negli anni come un prodotto industriale'],
              ].map(([a, b]) => (
                <div key={a} data-cut><dt>{a}</dt><dd>{b}</dd></div>
              ))}
            </dl>
          </div>
          <p className="sala" data-dissolve>
            <span className="fc-k">La sala polifunzionale</span> Nella sede si svolgono ogni giorno il test dei crudi, il controllo qualità dei
            lotti e i Panel Test di degustazione con i clienti; con formatori abilitati, corsi e seminari di Caffetteria e Latte Art.
          </p>
        </section>
        </Suspense>
        <Suspense fallback={null}>
        {/* SC. 5 — IL CARTELLONE: catalogo come locandine (carrellata pinnata) */}
        <section id="sc5" className="scene cartellone" aria-labelledby="sc5-t">
          <div className="cartellone-track">
            <div className="poster poster-intro">
              <p className="scene-kicker"><span className="scene-n">SC. 5</span> Il cartellone · in programmazione</p>
              <h2 id="sc5-t" className="scene-title">Otto miscele, otto locandine</h2>
              <p className="body">
                Caffè in grani in busta da 1 kg con valvola di degasamento. Su richiesta, all’acquisto online si può indicare la macinatura:
                moka, espresso o filtro.
              </p>
              <p className="swipe-hint" aria-hidden>Scorri la carrellata →</p>
            </div>
            {BLENDS.map((b, i) => (
              <article key={b.slug} className="poster" style={{ ['--tone' as string]: b.tone }} aria-labelledby={`p-${b.slug}`}>
                <p className="poster-top"><span>Pericaff presenta</span><span>N. {String(i + 1).padStart(2, '0')}</span></p>
                <div className="poster-stage">
                  <img className="poster-pack" src={`/products/${b.slug}.webp`} alt={`Confezione ufficiale Pericaff ${b.name}, caffè in grani`} width={600} height={600} loading="lazy" decoding="async" />
                </div>
                <h3 id={`p-${b.slug}`} className="poster-title">{b.name}</h3>
                <p className="poster-line">{b.line}</p>
                <p className="poster-billing">
                  <span>{b.tag}</span>
                  {b.ratio && <span>{b.ratio}</span>}
                  <span>{b.pack}</span>
                </p>
                <p className="poster-notes">{b.notes}</p>
                <a className="poster-cta" href={b.url} target="_blank" rel="noopener">
                  Scheda e acquisto <span className="sr-only">{b.name}</span> <span aria-hidden>→</span>
                </a>
              </article>
            ))}
            <div className="poster poster-end">
              <p className="scene-kicker">Fine della carrellata</p>
              <p className="poster-end-t">Tutte le miscele, al botteghino ufficiale</p>
              <a className="btn btn-solid" href="https://pericaff.com/product-category/caffe-in-grani/" target="_blank" rel="noopener">Caffè in grani</a>
              <a className="btn" href={SHOP} target="_blank" rel="noopener">Tutto lo shop</a>
            </div>
          </div>
        </section>
        </Suspense>
        <Suspense fallback={null}>
        {/* SC. 6 — ALTOGRADIMENTO: intervallo + secondo tempo */}
        <section id="sc6" className="scene altog" aria-labelledby="sc6-t">
          <div className="intervallo">
            <div className="intervallo-card" aria-hidden>
              <p className="iv-orn">✦</p>
              <p className="iv-t">Fine primo tempo</p>
              <p className="iv-s">si riprende con le monorigini</p>
            </div>
            <div className="intervallo-iris">
              <img src="/media/altogradimento.webp" alt="" width={864} height={1080} loading="lazy" decoding="async" />
              <div className="intervallo-act2">
                <p className="iv-k">Secondo tempo</p>
                <h2 id="sc6-t" className="iv-title">Altogradimento</h2>
                <p className="iv-s2">Specialty Coffee · «il mondo attraverso i sapori del caffè»</p>
              </div>
            </div>
          </div>
          <div className="altog-body">
            <p className="body altog-lede" data-dissolve>
              La linea di monorigini Pericaff, «speciali dal mondo». Il provino a contatto qui sotto riporta i dati tecnici delle schede
              ufficiali, in inglese come sulle confezioni: farm, altitudine, regione, varietà, processo e profilo in tazza.
            </p>
            <ol className="provino">
              {ORIGINS.map((o, i) => (
                <li key={o.slug} className="frame">
                  <a href={o.url} target="_blank" rel="noopener" className="frame-link">
                    <span className="frame-num" aria-hidden>{i + 1}A ▸</span>
                    <img src={`/products/${o.slug}.webp`} alt={`Confezione ufficiale Altogradimento ${o.name}`} width={720} height={900} loading="lazy" decoding="async" />
                    <svg className="pencil" viewBox="0 0 200 120" aria-hidden><ellipse cx="100" cy="60" rx="92" ry="50" pathLength={1} /></svg>
                    <span className="frame-name">{o.name}</span>
                  </a>
                  <dl className="frame-data">
                    <div><dt>Farm</dt><dd>{o.farm}</dd></div>
                    <div><dt>Altitude</dt><dd>{o.altitude}</dd></div>
                    <div><dt>Region</dt><dd>{o.region}</dd></div>
                    <div><dt>Variety</dt><dd>{o.variety}</dd></div>
                    <div><dt>Process</dt><dd>{o.process}</dd></div>
                    <div className="cup"><dt>Cup</dt><dd>{o.cup}</dd></div>
                    <div><dt>Formato</dt><dd>{o.weight}</dd></div>
                  </dl>
                </li>
              ))}
            </ol>
            <p className="center"><a className="btn btn-solid" href="https://pericaff.com/product-category/specialty-altogradimento/" target="_blank" rel="noopener">Tutte le monorigini Altogradimento</a></p>
          </div>
        </section>
        </Suspense>
        <Suspense fallback={null}>
        {/* SC. 7 — MONODOSE & DISPENSA */}
        <section id="sc7" className="scene programma" aria-labelledby="sc7-t">
          <SceneHead sc={7} take={1} kicker="Oggi in programmazione" title={<span id="sc7-t">Monodose, macinato, idee regalo</span>}>
            <p>Il gusto dell’espresso in ogni singola porzione, la miscela per la moka e gli oggetti per gli appassionati.</p>
          </SceneHead>
          <div className="programma-grid">
            <figure className="programma-photo" data-develop>
              <img src="/media/monodose.webp" alt="Cialde Pericaff colorate su chicchi di caffè e tavolo in legno (foto ufficiale Pericaff)" width={1080} height={1080} loading="lazy" decoding="async" />
              <figcaption>Foto ufficiale · cialde Pericaff</figcaption>
            </figure>
            <div className="board">
              {[
                { h: 'Monodose · cialde e capsule', items: SINGLE, link: 'https://pericaff.com/product-category/caffe-monodose/' },
                { h: 'Macinato', items: GROUND, link: 'https://pericaff.com/product-category/caffe-macinato/' },
                { h: 'Merchandising & idee regalo', items: GIFTS, link: 'https://pericaff.com/product-category/merchandising-regali/' },
              ].map((g) => (
                <div key={g.h} className="board-group">
                  <h3 className="board-h"><a href={g.link} target="_blank" rel="noopener">{g.h} <span aria-hidden>→</span></a></h3>
                  <ul>
                    {g.items.map((it) => (
                      <li key={it.slug} data-cut>
                        <img src={`/products/${it.slug}.webp`} alt="" width={600} height={600} loading="lazy" decoding="async" />
                        <a href={it.url} target="_blank" rel="noopener">
                          <span className="b-kind">{it.kind}</span>
                          <span className="b-name">{it.name}</span>
                          <span className="b-detail">{it.detail}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <p className="fine-print">*Il marchio Nespresso non è di proprietà di Coffee and Coffee Group srl, né di aziende ad essa collegate (nota dell’azienda).</p>
            </div>
          </div>
        </section>
        </Suspense>
        <Suspense fallback={null}>
        {/* SC. 8 — AL BAR: percorso commerciale reale */}
        <section id="sc8" className="scene albar" aria-labelledby="sc8-t">
          <SceneHead sc={8} take={3} kicker="Al bar · il botteghino" title={<span id="sc8-t">Due biglietti, una sola tazzina</span>}>
            <p>Si entra da due porte: lo shop online per chi beve Pericaff a casa, il contatto diretto per bar e ristoranti.</p>
          </SceneHead>
          <div className="tickets">
            <article className="ticket" data-dolly="1.5">
              <p className="t-k">Biglietto · Ingresso 1</p>
              <h3>Per casa</h3>
              <p>
                Shop online su pericaff.com: caffè in grani (anche macinato su richiesta per moka, espresso o filtro), monorigini
                Altogradimento, macinato, cialde ESE, capsule compatibili e idee regalo.
              </p>
              <ul className="t-list">
                <li>Diritto di recesso entro 14 giorni dalla ricezione (condizioni di vendita)</li>
                <li>Assistenza sugli ordini online via WhatsApp</li>
              </ul>
              <a className="btn btn-solid" href={SHOP} target="_blank" rel="noopener">Entra nello shop</a>
              <span className="t-stub" aria-hidden>N° 001</span>
            </article>
            <article className="ticket ticket-b" data-dolly="-1.5">
              <p className="t-k">Biglietto · Ingresso 2</p>
              <h3>Per bar e ristoranti</h3>
              <p>
                La linea di caffè Pericaff e i servizi integrati sono presenti in buona parte dei bar e ristoranti d’Italia. Il prodotto è
                personalizzabile in base alle peculiarità di somministrazione e consumo di ogni cliente.
              </p>
              <ul className="t-list">
                <li>Miscele Ho.Re.Ca e da bar: Fior di Crema, Gusto Napoli, Sambito</li>
                <li>Corsi e seminari di Caffetteria e Latte Art per i clienti del piano formativo</li>
                <li>Panel Test di degustazione nella sala polifunzionale</li>
              </ul>
              <a className="btn btn-solid" href={CONTACTS} target="_blank" rel="noopener">Contatta l’ufficio commerciale</a>
              <span className="t-stub" aria-hidden>N° 002</span>
            </article>
          </div>
          <div className="box-office">
            <p className="bo-k">Botteghino · Coffee and Coffee Group S.r.l.</p>
            <ul>
              <li><span>Telefono</span><a href="tel:+39067232022">06 723 2022</a></li>
              <li><span>Email</span><a href="mailto:info@pericaff.com">info@pericaff.com</a></li>
              <li><span>WhatsApp ordini online</span><a href="https://wa.me/393393138040" target="_blank" rel="noopener">+39 339 313 8040</a></li>
              <li><span>Uffici commerciali e magazzino</span><a href="https://maps.google.com/?q=Via+Emanuele+Carnevale+50+00173+Roma" target="_blank" rel="noopener">Via E. Carnevale, 50 · 00173 Roma</a></li>
              <li><span>Orari</span><em>lunedì–venerdì · 08:00–17:00</em></li>
              <li><span>Social</span><span className="bo-social"><a href="https://www.instagram.com/pericaff_official/" target="_blank" rel="noopener">Instagram</a> · <a href="https://www.facebook.com/Pericaff/" target="_blank" rel="noopener">Facebook</a></span></li>
            </ul>
          </div>
        </section>
        </Suspense>
        <Suspense fallback={null}>
        {/* SC. 9 — TITOLI DI CODA */}
        <section id="sc9" className="scene coda" aria-labelledby="sc9-t">
          <div className="coda-roll">
            <p className="coda-k">Titoli di coda</p>
            <h2 id="sc9-t" className="coda-fine">Fine</h2>
            <p className="coda-tag">Il caffè secondo passione</p>
            <dl className="coda-credits">
              <div><dt>Un concept</dt><dd>Coffee &amp; Cinema</dd></div>
              <div><dt>Realizzato da</dt><dd>Coffee Cinematic Experience Lab<br />concept dimostrativo indipendente</dd></div>
              <div><dt>Marchio, logo e fotografie di prodotto</dt><dd>Pericaff · Coffee and Coffee Group S.r.l.</dd></div>
              <div><dt>Testi e dati</dt><dd>rielaborati da pericaff.com: home, Chi siamo, Contatti, Produzione artistica, schede prodotto</dd></div>
              <div><dt>Illustrazioni «Dedicato a Roma»</dt><dd>Filippo Sassoli (come indicato dall’azienda)</dd></div>
              <div><dt>Sequenze e immagini CGI</dt><dd>generate con intelligenza artificiale (Higgsfield · GPT Image 2.6 Flare, MAGI-2), a scopo dimostrativo</dd></div>
              <div><dt>Caratteri</dt><dd>Abril Fatface (in uso sul sito ufficiale) · Bodoni Moda · Archivo</dd></div>
              <div><dt>Nota di regia</dt><dd>La Roma cinematografica degli anni Sessanta è una scelta creativa, non un fatto della storia aziendale.</dd></div>
            </dl>
            <div className="coda-cta">
              <a className="btn btn-solid" href={SHOP} target="_blank" rel="noopener">Al bar / Shop</a>
              <a className="btn" href={ABOUT} target="_blank" rel="noopener">Chi siamo, sul sito ufficiale</a>
            </div>
          </div>
        </section>
        </Suspense>
      </main>

      <footer className="concept-note">
        <img src="/media/logo-pericaff.png" alt="Pericaff" width={56} height={56} loading="lazy" decoding="async" />
        <p>
          Concept dimostrativo indipendente, non affiliato né approvato da Pericaff / Coffee and Coffee Group S.r.l. Marchi, loghi e
          fotografie di prodotto appartengono ai rispettivi titolari; video e immagini CGI sono generati con intelligenza artificiale a scopo
          dimostrativo.
        </p>
        <p className="cn-links">
          <a href={OFFICIAL} target="_blank" rel="noopener">Sito ufficiale pericaff.com</a>
          <a href={LAB} target="_blank" rel="noopener">Coffee Cinematic Experience Lab</a>
        </p>
      </footer>
    </>
  );
}
