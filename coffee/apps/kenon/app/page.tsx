/* eslint-disable @next/next/no-img-element */
import Hero from '@/components/Hero';
import TimeDial from '@/components/TimeDial';
import Catalog from '@/components/Catalog';
import Motion from '@/components/Motion';
import FinaleClock from '@/components/FinaleClock';
import { PANELS, LINKS, CONTACT, OFFICIAL } from '@/components/data';

const ext = { target: '_blank', rel: 'noopener' } as const;

function Clock({ size = 320, quarters = false }: { size?: number; quarters?: boolean }) {
  const c = size / 2;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle className="ring" cx={c} cy={c} r={c - 2} />
      <circle className="ring" cx={c} cy={c} r={c - 14} strokeOpacity=".4" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i / 60) * Math.PI * 2, r1 = i % 5 === 0 ? c - 30 : c - 22;
        return <line key={i} x1={c + Math.sin(a) * r1} y1={c - Math.cos(a) * r1} x2={c + Math.sin(a) * (c - 14)} y2={c - Math.cos(a) * (c - 14)} stroke="currentColor" strokeOpacity={i % 5 === 0 ? 0.8 : 0.35} />;
      })}
      {quarters && ['1', '2', '3', '4'].map((q, i) => {
        const a = (i / 4) * Math.PI * 2;
        return <text key={q} className="q" data-q={i} x={c + Math.sin(a) * (c - 56)} y={c - Math.cos(a) * (c - 56)}>{q}</text>;
      })}
      <g className="meth__hand" data-hand="">
        <line x1={c} y1={c + 18} x2={c} y2={34} stroke="var(--sepia)" strokeWidth="3" strokeLinecap="round" />
        <circle cx={c} cy={c} r="7" fill="var(--ink)" />
      </g>
    </svg>
  );
}

export default function Page() {
  return (
    <>
      <a href="#origini" className="skip">Salta al contenuto</a>
      <header className="mast">
        <a href={OFFICIAL} {...ext} className="mast__logo" aria-label="Caffè Kenon — sito ufficiale (si apre in una nuova scheda)">
          <img className="cream" src="/media/logo-cream.webp" alt="" width={900} height={416} />
          <img className="ink" src="/media/logo-ink.webp" alt="" width={900} height={416} />
        </a>
        <div className="mast__mid">The Time Machine · concept non ufficiale</div>
        <div className="mast__right">
          <a className="mast__lab" href={LINKS.lab}>← Lab</a>
          <a className="btn btn--line" href={LINKS.partner} {...ext}>Diventa partner <span className="arr">↗</span></a>
        </div>
      </header>
      <TimeDial />
      <Motion />

      <main>
        <Hero />

        {/* ——— I · ORIGINI ——— */}
        <section id="origini" className="orig grain" data-tone="paper" data-theme="paper" aria-labelledby="orig-h">
          <div className="orig__year numerals" aria-hidden="true">1892</div>
          <div className="wrap orig__grid">
            <figure className="orig__fig" style={{ margin: 0 }}>
              <div className="orig__frame">
                <div className="orig__photo">
                  <img src="/media/a-bar-vinicolo.webp" alt="Fotografia d’archivio sbiadita della vetrina del Bar Vinicolo a Napoli, con lampada a globo e scaffali di bottiglie" width={1400} height={1032} loading="lazy" decoding="async" />
                </div>
              </div>
              <figcaption className="figcap"><b>Archivio Kenon</b> · fotografia pubblicata su kenon.it/azienda. Didascalia stampata sull’originale: «Caffè wurzburger dal 1892 · Bar Belle Arti unica sede».</figcaption>
            </figure>
            <div className="orig__text">
              <span className="kicker">Capitolo I · Napoli, 1892</span>
              <h2 id="orig-h" className="h2">Tutto comincia <em>dentro un bar.</em></h2>
              <p className="lead">Prima della torrefazione c’era un bancone: il Bar Vinicolo, primo locale della famiglia Wurzburger nel centro storico di Napoli.</p>
              <div className="body-copy">
                <p className="orig__drop">Giulio Wurzburger arriva dalla Germania «per seguire l’amore» e nel 1892 apre il suo locale. È un unico salone con le antiche macchine per espresso; dietro un paravento, quasi nascosto, l’angolo dove le famiglie comprano il macinato per la moka.</p>
                <p>A fine Ottocento Napoli vive l’età d’oro dei bar‑torrefazione: la tazzina si beve al banco, il caffè si porta a casa. Da quel gesto quotidiano nasce, generazione dopo generazione, Caffè Kenon.</p>
              </div>
              <dl className="orig__facts">
                <div><dt>Fondazione</dt><dd>1892</dd></div>
                <div><dt>Primo locale</dt><dd>Bar Vinicolo</dd></div>
                <div><dt>Fondatore</dt><dd>Giulio Wurzburger</dd></div>
              </dl>
              <p style={{ marginTop: 24 }}><a className="src" href={LINKS.storia1892} {...ext}>Fonte: kenon.it · storia (Gambero Rosso) ↗</a></p>
            </div>
          </div>
        </section>

        {/* ——— II · CRONOLOGIA ——— */}
        <section id="cronologia" className="chron grain" data-tone="paper" data-theme="paper" aria-labelledby="chron-h">
          <div className="chron__night" aria-hidden="true" />
          <div className="chron__head">
            <div>
              <span className="kicker">Capitolo II · Cronologia verificata</span>
              <h2 id="chron-h" className="h3" style={{ marginTop: 14 }}>Dalla seppia al colore, <em>solo date pubblicate dal brand.</em></h2>
            </div>
            <p className="chron__hint">Scorri: il tempo avanza →</p>
          </div>
          <div className="chron__track">
            {PANELS.map((p, i) => {
              const late = i >= 4;
              return (
                <article key={p.id} className={`panel${late ? ' panel--late' : ''}${p.img ? '' : ' panel--text'}`} data-color={p.color}>
                  {p.img && (
                    <div className="panel__media">
                      <img src={p.img} alt={p.kind === 'cgi' ? `Ricostruzione CGI: ${p.title}` : p.title} width={p.w} height={p.h} loading="lazy" decoding="async" />
                      {p.sepia && <img className="sep" src={p.sepia} alt="" width={p.w} height={p.h} loading="lazy" decoding="async" />}
                      <span className="tag panel__kind">{p.kind === 'cgi' ? 'Ricostruzione CGI' : p.kind === 'archivio' ? 'Archivio Kenon' : 'Foto ufficiale'}</span>
                    </div>
                  )}
                  <div className="panel__body">
                    <div className="panel__year numerals">{p.yearSmall && <small>{p.yearSmall}</small>}{p.year}</div>
                    <h3 className="panel__title">{p.title}</h3>
                    <p className="panel__text">{p.text}</p>
                    <div className="panel__foot">
                      {p.caption && <p className="panel__cap">{p.caption}</p>}
                      <a className="src" href={p.sourceHref} {...ext}>Fonte: {p.source} ↗</a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="chron__rail" aria-hidden="true">
            <div className="chron__rail-line" />
            <div className="chron__rail-fill" />
            {PANELS.map((p, i) => (
              <span key={p.id} className="chron__rail-mark" style={{ left: `${(i / (PANELS.length - 1)) * 100}%` }}>{p.yearSmall ? `${p.year}s` : p.year}</span>
            ))}
          </div>
        </section>

        {/* ——— III · FAMIGLIA ——— */}
        <section id="famiglia" className="fam grain" data-tone="dark" data-theme="dark" aria-labelledby="fam-h">
          <div className="wrap">
            <div className="fam__top">
              <div>
                <span className="kicker">Capitolo III · Identità</span>
                <h2 id="fam-h" className="h2" style={{ marginTop: 22 }}>Cinque generazioni, <em>un solo metodo.</em></h2>
              </div>
              <p className="lead">«Da cinque generazioni custodiamo lo stesso metodo: selezionare le migliori qualità di caffè Arabica e tostarle con dedizione artigianale.»</p>
            </div>
            <figure style={{ margin: 0 }}>
              <div className="fam__photo">
                <img src="/media/f-famiglia.webp" alt="La famiglia Wurzburger davanti ai sacchi di caffè crudo nella torrefazione" width={1600} height={1068} loading="lazy" decoding="async" />
                <img className="sep" src="/media/f-famiglia-sepia.webp" alt="" width={1600} height={1068} loading="lazy" decoding="async" />
                <div className="fam__edge" aria-hidden="true" />
              </div>
              <figcaption className="figcap"><b>Foto ufficiale</b> · servizio Caffè Kenon 2026 (kenon.it). Il viraggio seppia è un effetto del concept.</figcaption>
            </figure>
            <div className="fam__stats">
              <div className="stat"><div className="stat__n numerals" data-count="130" data-suffix="+">130+</div><div className="stat__l">anni di torrefazione</div></div>
              <div className="stat"><div className="stat__n numerals" data-count="3500" data-suffix="+" data-dot="1">3.500+</div><div className="stat__l">bar serviti in Italia e all’estero</div></div>
              <div className="stat"><div className="stat__n numerals" data-count="45" data-suffix=" t">45 t</div><div className="stat__l">capacità produttiva al giorno</div></div>
              <div className="stat"><div className="stat__n numerals">2014</div><div className="stat__l">scelto da Eccellenze Campane</div></div>
            </div>
            <div className="fam__line">
              <ol className="gens" aria-label="Le persone citate nella storia ufficiale">
                <li><span className="when">1892</span><span className="who">Giulio<span>fonda il Bar Vinicolo</span></span></li>
                <li><span className="when">Fine anni ’50</span><span className="who">Giovanni<span>fornisce il caffè alle caffetterie della città</span></span></li>
                <li><span className="when">Anni ’60 · 1968</span><span className="who">Vittorio<span>Max Bar in via dei Tribunali, poi il Café Centro Brasil in via Nazionale</span></span></li>
                <li><span className="when">Oggi</span><span className="who">Guglielmo e Giovanni<span>alla guida dell’azienda; la quinta generazione visita le piantagioni dell’Honduras</span></span></li>
              </ol>
              <div>
                <figure className="quote">
                  <blockquote>Una realtà familiare che lavora con un approccio industriale, ma mantenendo un’anima artigianale.</blockquote>
                  <figcaption><a className="src" href={LINKS.intervista} {...ext}>Guglielmo Würzburger · «Il caffè è una pietanza», 2026 ↗</a></figcaption>
                </figure>
                <p className="fam__note">Nota di verifica · Il sito ufficiale (IT ed EN, novembre 2026) parla di <strong>cinque generazioni</strong>; versioni precedenti citate altrove («tre», «quattro») non compaiono più su kenon.it. La storia ufficiale nomina le persone qui sopra ma non assegna a ciascuna una generazione: non lo facciamo neppure noi.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ——— IV · METODO ——— */}
        <section id="metodo" className="meth grain" data-tone="cream" data-theme="paper" aria-labelledby="meth-h">
          <div className="wrap meth__grid">
            <div className="meth__sticky">
              <span className="kicker">Capitolo IV · Dal chicco alla tazzina</span>
              <h2 id="meth-h" className="h2">Il metodo <em>Kenon.</em></h2>
              <p className="lead" style={{ color: 'var(--ink-2)' }}>Quattro tempi, gli stessi del sito ufficiale. La lancetta segna quello in cui ti trovi.</p>
              <div className="meth__clock"><Clock quarters /></div>
            </div>
            <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              <li className="step" data-step="0">
                <div className="step__n">1</div>
                <div>
                  <h3>Materie prime</h3>
                  <p>Selezione dei migliori raccolti direttamente in piantagione. Le partite arrivano in Arzano solo dopo micro‑tostature di prova in laboratorio: si assaggia prima di comprare.</p>
                  <a className="src" href={LINKS.azienda} {...ext}>kenon.it · Azienda ↗</a>
                  <figure className="step__img" style={{ margin: '24px 0 0' }}>
                    <img src="/media/f-sacco.webp" alt="Mani che sollevano caffè verde da un sacco di juta marchiato Kenon" width={734} height={1100} loading="lazy" decoding="async" style={{ maxHeight: 560, objectFit: 'cover', width: '100%' }} />
                    <figcaption className="figcap"><b>Foto ufficiale</b> · caffè crudo, servizio 2026.</figcaption>
                  </figure>
                </div>
              </li>
              <li className="step" data-step="1">
                <div className="step__n">2</div>
                <div>
                  <h3>Tostatura separata</h3>
                  <p>Ogni origine ha la sua curva di tostatura, dedicata e separata. Il caffè verde riposa in 21 silos, viene tostato singolarmente e matura in altri 21 silos: solo alla fine arriva la miscela.</p>
                  <a className="src" href={LINKS.storia1892} {...ext}>kenon.it · News ↗</a>
                  <figure className="step__img" style={{ margin: '24px 0 0' }}>
                    <img src="/media/f-tostatrice.webp" alt="Tostatrice in funzione con fumo e chicchi appena tostati nella vasca di raffreddamento" width={933} height={1080} loading="lazy" decoding="async" style={{ maxHeight: 560, objectFit: 'cover', width: '100%' }} />
                    <figcaption className="figcap"><b>Foto ufficiale</b> · produzione Kenon (kenon.it).</figcaption>
                  </figure>
                </div>
              </li>
              <li className="step" data-step="2">
                <div className="step__n">3</div>
                <div>
                  <h3>Processo di tostatura</h3>
                  <p>Gestito internamente ed eseguito esclusivamente dalla proprietà. Sonde per temperatura, aria, tempi e fumi; ma i parametri della curva li decide l’esperienza di chi tosta.</p>
                  <figure className="quote meth__quote">
                    <blockquote>La tecnologia non sostituisce la conoscenza umana.</blockquote>
                    <figcaption><a className="src" href={LINKS.storia1892} {...ext}>Guglielmo Wurzburger · Gambero Rosso via kenon.it ↗</a></figcaption>
                  </figure>
                </div>
              </li>
              <li className="step" data-step="3">
                <div className="step__n">4</div>
                <div>
                  <h3>Formazione</h3>
                  <p>Formazione dedicata ai baristi, direttamente nei bar, a difesa del metodo Kenon. Perché la stessa miscela, nella stessa macchina, cambia secondo le mani che la preparano.</p>
                  <a className="src" href={LINKS.intervista} {...ext}>kenon.it · Intervista ↗</a>
                  <figure className="step__img" style={{ margin: '24px 0 0', maxWidth: 440 }}>
                    <img src="/media/f-espresso.webp" alt="Espresso che scende dal portafiltro in una tazzina" width={438} height={512} loading="lazy" decoding="async" />
                    <figcaption className="figcap"><b>Foto ufficiale</b> · kenon.it.</figcaption>
                  </figure>
                </div>
              </li>
            </ol>
          </div>
        </section>

        {/* ——— V · PRESENTE ——— */}
        <section id="presente" className="pres grain" data-tone="dark" data-theme="dark" aria-labelledby="pres-h">
          <div className="pres__inner">
            <div className="pres__copy">
              <span className="kicker">Capitolo V · Dal passato al presente</span>
              <h2 id="pres-h" className="h2">Una lancetta, <em>134 anni.</em></h2>
              <p>La lancetta spazza il quadrante: dal Bar Vinicolo al caffè che Kenon produce oggi. «Il caffè è la nostra arte dal 1892», si legge sul pacco.</p>
              <ul className="pres__names">
                <li><b>Karamell</b><span>100% Arabica · 5% Jamaica Blue Mountain · 3 Kg</span></li>
                <li><b>SuperMax BAR · Napoletano DOK</b><span>Linea Bar oro · 1 / 3 Kg</span></li>
                <li><b>Max BAR · Crema BAR</b><span>Linea Bar rossa · 1 / 3 Kg</span></li>
              </ul>
            </div>
            <div className="pres__dial">
              <div className="pres__bezel" aria-hidden="true" />
              <div className="pres__layer pres__past">
                <img src="/media/a-bar-vinicolo.webp" alt="Il Bar Vinicolo nel 1892, fotografia d’archivio" width={1400} height={1032} loading="lazy" decoding="async" />
              </div>
              <div className="pres__layer pres__now">
                <div className="floor" />
                <div className="items">
                  <img className="bag" src="/media/p-bar-oro.webp" alt="Caffè Kenon Linea Bar, confezione oro da 1 kg" width={374} height={591} loading="lazy" decoding="async" />
                  <img className="tin" src="/media/p-karamell.webp" alt="Caffè Kenon Karamell 100% Arabica, latta" width={506} height={490} loading="lazy" decoding="async" />
                  <img className="bag" src="/media/p-bar-rosso.webp" alt="Caffè Kenon Linea Bar, confezione rossa da 1 kg" width={374} height={595} loading="lazy" decoding="async" />
                </div>
              </div>
              <div className="pres__hand" aria-hidden="true" />
              <div className="pres__hub" aria-hidden="true" />
              <p className="pres__cap cgi-note">Archivio 1892 → packshot ufficiali 2026 · compositing del concept</p>
            </div>
          </div>
        </section>

        {/* ——— VI · COLLEZIONE ——— */}
        <section id="collezione" className="coll grain" data-tone="cream" data-theme="paper" aria-labelledby="coll-h">
          <div className="wrap">
            <div className="coll__head">
              <div>
                <span className="kicker">Capitolo VI · Le miscele di oggi</span>
                <h2 id="coll-h" className="h2" style={{ marginTop: 22 }}>Linea Bar, <em>Linea Casa.</em></h2>
              </div>
              <p>Il catalogo reale, così come lo pubblica Kenon: miscele in grani per i professionisti, cialde d’origine, macinati e capsule per la casa.</p>
            </div>
            <Catalog />
            <div className="coll__cta">
              <h3 className="h3">Il caffè napoletano da bar, <em>nel tuo locale.</em></h3>
              <div className="btns">
                <a className="btn btn--solid" href={LINKS.partner} {...ext}>Diventa partner Kenon <span className="arr">↗</span></a>
                <a className="btn btn--line" href={LINKS.prodotti} {...ext}>Tutti i prodotti su kenon.it <span className="arr">↗</span></a>
              </div>
            </div>
          </div>
        </section>

        {/* ——— VII · PARTNER ——— */}
        <section id="partner" className="part grain" data-tone="dark" data-theme="dark" aria-labelledby="part-h">
          <div className="wrap part__grid">
            <div>
              <span className="kicker">Capitolo VII · Per i bar e le aziende</span>
              <h2 id="part-h" className="h2" style={{ marginTop: 22 }}>Diventa <em>partner</em> di Caffè Kenon.</h2>
              <p className="lead part__lead">Kenon serve oltre 3.500 locali ed è «introvabile nei canali della grande distribuzione»: il caffè arriva al bar attraverso un rapporto diretto con la torrefazione.</p>
              <div className="part__ctas">
                <a className="btn btn--solid" href={LINKS.partner} {...ext}>Richiedi un consulente <span className="arr">↗</span></a>
                <a className="btn btn--line" href={`mailto:${CONTACT.email}`}>Scrivi a {CONTACT.email}</a>
              </div>
              <ol className="routes">
                <li><div><h3>Il form ufficiale</h3><p>Sul sito Kenon compili la richiesta («Attività commerciale» o «Privato») e vieni ricontattato da un consulente.</p><a href={LINKS.partner} {...ext}>kenon.it/diventa-partner-kenon ↗</a></div></li>
                <li><div><h3>Formazione al banco</h3><p>Il metodo Kenon prevede formazione dedicata ai baristi, direttamente nei bar.</p><a href={LINKS.azienda} {...ext}>Il metodo su kenon.it ↗</a></div></li>
                <li><div><h3>In fiera</h3><p>Kenon porta le sue miscele nelle fiere di settore in Italia e all’estero: il calendario aggiornato è sul sito ufficiale.</p><a href={LINKS.fiere} {...ext}>Fiere ed eventi ↗</a></div></li>
              </ol>
            </div>
            <aside className="part__card" aria-label="Contatti ufficiali">
              <span className="k" aria-hidden="true">K</span>
              <span className="kicker">Contatti ufficiali</span>
              <dl className="contact">
                <div><dt>Azienda</dt><dd>Cafè Centro Brasil Vittorio Wurzburger S.a.s. &amp; C. · Napoli</dd></div>
                <div><dt>Stabilimento</dt><dd>Arzano (Napoli)</dd></div>
                <div><dt>Email</dt><dd><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></dd></div>
                <div><dt>Telefono</dt><dd><a href={`tel:${CONTACT.tel}`}>{CONTACT.phone}</a></dd></div>
              </dl>
              <div className="fairs">
                <h3>Le fiere del 2026 (archivio kenon.it)</h3>
                <ul>
                  <li>Sigep · Rimini Fiera, Pad. A1 stand 161 <span>16–20 gen</span></li>
                  <li>Levante Prof · Nuova Fiera del Levante, Bari <span>8–11 mar</span></li>
                </ul>
              </div>
            </aside>
          </div>
        </section>

        {/* ——— VIII · FINALE ——— */}
        <section id="finale" className="fin grain" data-tone="dark" data-theme="dark" aria-labelledby="fin-h">
          <FinaleClock />
          <div className="fin__inner">
            <span className="kicker">Epilogo</span>
            <h2 id="fin-h" className="h2" style={{ marginTop: 22 }}>Il tempo passa.<br /><em>Il caffè resta inimitabile.</em></h2>
            <p>Dal Bar Vinicolo alla torrefazione di Arzano, la stessa idea: selezionare, tostare ogni origine a parte, servire il vero caffè napoletano da bar.</p>
            <div className="fin__ctas">
              <a className="btn btn--solid" href={LINKS.partner} {...ext}>Diventa partner Kenon <span className="arr">↗</span></a>
              <a className="btn btn--line" href={OFFICIAL} {...ext}>Visita kenon.it <span className="arr">↗</span></a>
            </div>
          </div>
          <p className="fin__cgi cgi-note">CGI · l’orologio del prologo si riavvolge</p>
        </section>
      </main>

      <footer className="concept-note">
        <div className="wrap">
          <div>
            <img src="/media/logo-cream.webp" alt="Caffè Kenon" width={900} height={416} loading="lazy" decoding="async" />
            <p>Concept dimostrativo indipendente, non affiliato né approvato da Caffè Kenon (Cafè Centro Brasil Vittorio Wurzburger S.a.s. &amp; C.). Marchi, loghi e fotografie di prodotto appartengono ai rispettivi titolari; video e immagini CGI sono generati con intelligenza artificiale a scopo dimostrativo.</p>
            <p>Le ricostruzioni d’epoca sono rappresentazioni, non documenti storici. Fatti e date provengono da kenon.it (novembre 2026).</p>
          </div>
          <div>
            <div className="links">
              <a href={OFFICIAL} {...ext}>Sito ufficiale kenon.it ↗</a>
              <a href={LINKS.azienda} {...ext}>Storia ↗</a>
              <a href={LINKS.instagram} {...ext}>Instagram ↗</a>
              <a href={LINKS.lab}>Coffee Cinematic Experience Lab</a>
            </div>
            <p style={{ marginTop: 20 }}>Progetto 03 · KENON — The Time Machine.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
