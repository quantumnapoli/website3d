/* eslint-disable @next/next/no-img-element */
import { Nav } from '@/components/Nav';
import { Hero } from '@/components/Hero';
import { Lookbook } from '@/components/Lookbook';
import { Motion } from '@/components/Motion';
import { Finale } from '@/components/Finale';
import {
  ACCESSORI, BLENDS, CHI_SIAMO, CONDIZIONI, CONTATTI, EXPERIENCE, FACEBOOK, GRINDS, INSTAGRAM, LAB, OFFICIAL, SHOP, TRIO, product,
} from '@/lib/content';

const ext = { target: '_blank', rel: 'noopener' } as const;

export default function Page() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />

        {/* ───────────── II · ATELIER — storia verificata ───────────── */}
        <section id="atelier" className="atelier" data-section aria-labelledby="atelier-title">
          <div className="atelier-grid">
            <header className="atelier-head" data-rise="kids">
              <p className="kicker">Capitolo II · Atelier</p>
              <p className="folio">Arezzo, MCMLXXXIII</p>
              <h2 id="atelier-title" className="display-l">
                Un’azienda <em>di famiglia</em>
              </h2>
            </header>
            <div className="atelier-cols">
              <div className="atelier-col" data-rise="kids">
                <p className="dropcap body-l">
                  Quella di Moka Extra è una storia di tradizione, conoscenza e passione di un’impresa familiare. Nasce ad Arezzo nel 1983, quando
                  Angiolo Camaiani, dopo un’intensa esperienza nel campo della torrefazione, decide di dar vita a una propria iniziativa imprenditoriale.
                </p>
                <p className="body">
                  La chiama semplicemente Moka Extra. Al centro della missione mette da subito la miscela e una nuova, attenta tostatura, pensata per
                  rendere distintivo l’aroma e il rito del caffè: al bar come a casa.
                </p>
              </div>
              <figure className="atelier-fig" data-drape>
                <img data-sink src="/media/foto-mani.webp" alt="Mani che raccolgono chicchi di caffè tostato, fotografia dal sito ufficiale Moka Extra" width={1600} height={1142} loading="lazy" decoding="async" />
                <figcaption className="photo-tag">Fotografia · mokaextra.it</figcaption>
              </figure>
              <blockquote className="atelier-quote" data-rise>
                «Dal 1983 facciamo caffè, unendo tradizione di famiglia e innovazione.»
                <cite>— Moka Extra, Chi siamo</cite>
              </blockquote>
            </div>
            <dl className="facts" data-rise="kids">
              <div><dt>MCMLXXXIII</dt><dd>Nasce ad Arezzo la torrefazione Moka Extra.</dd></div>
              <div><dt>Arabica</dt><dd>La varietà scelta per la prima miscela messa in produzione.</dd></div>
              <div><dt>Via delle Conserve</dt><dd>42/B, Arezzo: uffici e torrefazione.</dd></div>
            </dl>
            <a className="link-u" href={CHI_SIAMO} {...ext}>Leggi la storia sul sito ufficiale ↗</a>
          </div>
        </section>

        <Lookbook />

        {/* ───────────── IV · TRILOGIA — la linea in busta ───────────── */}
        <section id="trilogia" className="trilogia" data-section aria-labelledby="trio-title">
          <header className="trio-head" data-rise="kids">
            <p className="kicker">Capitolo IV · Il nostro caffè</p>
            <h2 id="trio-title" className="display-l">Tre caratteri, <em>una trama</em></h2>
            <p className="body center narrow">
              Bio, Extra Blend e Velvet: la linea in busta presentata nella home del sito ufficiale. Miscele di caffè torrefatto macinato, 250 g,
              «torrefazione artigianale» come riporta l’etichetta.
            </p>
          </header>
          <div className="trio-stage">
            <div className="trio-drape" aria-hidden="true">
              <img src="/media/still-velluto.webp" alt="" width={1920} height={1086} loading="lazy" decoding="async" />
            </div>
            <ul className="trio-list">
              {TRIO.map((t) => (
                <li key={t.key} className={`trio-item trio-${t.tone}`}>
                  <div className="trio-pack-wrap">
                    <span className="trio-shadow" aria-hidden="true" />
                    <img className="trio-pack" src={`/media/${t.img}.webp`} alt={`Busta Moka Extra ${t.name}, ${t.line.toLowerCase()}, 250 g`} width={381} height={574} loading="lazy" decoding="async" />
                  </div>
                  <h3 className="trio-name">{t.name}</h3>
                  <p className="trio-note"><em>{t.note}</em></p>
                  <p className="trio-line">{t.line} · 250 g</p>
                </li>
              ))}
            </ul>
            <div className="trio-fold" aria-hidden="true" />
          </div>
          <p className="trio-foot">
            Le buste sono mostrate nella sezione «Il nostro caffè» di <a href={OFFICIAL} {...ext}>mokaextra.it</a>; per la disponibilità scrivi alla torrefazione.
          </p>
        </section>

        {/* ───────────── V · COLLEZIONE — catalogo autentico ───────────── */}
        <section id="collezione" className="collezione" data-section aria-labelledby="coll-title">
          <header className="coll-head" data-rise="kids">
            <p className="kicker">Capitolo V · La collezione</p>
            <h2 id="coll-title" className="display-xl">Cinque <em>miscele</em></h2>
            <p className="body narrow">
              Dal catalogo ufficiale: ogni miscela in tre formati — 250 g, 500 g, 1 kg — e in tre macinature: {GRINDS.join(', ').toLowerCase()}.
            </p>
          </header>

          <ol className="looks">
            {BLENDS.map((b, i) => (
              <li key={b.img} className={`look ${i % 2 ? 'look-r' : 'look-l'}`}>
                <div className="look-visual">
                  <div className="look-arch" aria-hidden="true">
                    <img src={`/media/${b.drape}.webp`} alt="" loading="lazy" decoding="async" width={1120} height={1400} />
                  </div>
                  <span className="look-shadow" aria-hidden="true" />
                  <img className="look-pack" src={`/media/${b.img}.webp`} alt={`Confezione Moka Extra ${b.name}${b.italic} da 1 kg, fotografia ufficiale`} width={362} height={900} loading="lazy" decoding="async" />
                  <span className="look-num" aria-hidden="true">{b.n}</span>
                </div>
                <div className="look-copy" data-rise="kids">
                  <p className="kicker">Look {b.n}</p>
                  <h3 className="display-m">{b.name}<em>{b.italic}</em></h3>
                  <p className="look-kind">{b.kind}</p>
                  {b.lines.map((l, j) => (<p key={j} className="body">{l}</p>))}
                  <p className="look-grind">{GRINDS.join(' · ')}</p>
                  <ul className="formats" aria-label={`Formati ${b.name}${b.italic}`}>
                    {b.formats.map((f) => (
                      <li key={f.slug}><a href={product(f.slug)} {...ext} aria-label={`${b.name}${b.italic} ${f.label} sul sito ufficiale`}>{f.label}<span aria-hidden="true"> ↗</span></a></li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>

          <div className="acc">
            <header className="acc-head" data-rise="kids">
              <p className="kicker">Accessori & monodose</p>
              <h3 className="display-m">Il corredo <em>del rito</em></h3>
            </header>
            <ul className="acc-grid">
              {ACCESSORI.map((a) => (
                <li key={a.slug} className="acc-item">
                  <a href={product(a.slug)} {...ext}>
                    <span className="acc-img"><img src={`/media/${a.img}.webp`} alt={`${a.name} Moka Extra, fotografia ufficiale`} width={a.w} height={a.h} loading="lazy" decoding="async" /></span>
                    <span className="acc-name">{a.name}</span>
                    <span className="acc-sub">{a.sub}</span>
                    <span className="acc-text">{a.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="coll-cta" data-rise>
            <a className="btn btn-gold btn-l" href={SHOP} {...ext}>Sfoglia i prodotti su mokaextra.it ↗</a>
            <p className="micro">Le fotografie di prodotto sono quelle ufficiali, scontornate per la composizione. Prezzi e disponibilità solo sul sito ufficiale.</p>
          </div>
        </section>

        {/* ───────────── VI · RITUALE — coffee experience ───────────── */}
        <section id="rituale" className="rituale" data-section aria-labelledby="rit-title">
          <header className="rit-head" data-rise="kids">
            <p className="kicker">Capitolo VI · Coffee Experience</p>
            <h2 id="rit-title" className="display-l">Le regole d’oro <em>del buon caffè</em></h2>
          </header>
          <div className="rituale-stage">
            <article className="act act-1">
              <div className="act-inner">
                <figure className="act-fig"><img src="/media/foto-macinato.webp" alt="Caffè macinato in una paletta, fotografia dal sito ufficiale" width={1400} height={933} loading="lazy" decoding="async" /><figcaption className="photo-tag">Fotografia · mokaextra.it</figcaption></figure>
                <div className="act-copy">
                  <p className="act-n">I</p>
                  <h3 className="display-m">Scegli <em>la miscela</em></h3>
                  <p className="body">La torrefazione è la prima missione produttiva di Moka Extra, svolta in un laboratorio artigianale. La prima regola d’oro, per la casa aretina: la scelta della miscela giusta.</p>
                  <a className="link-u" href="#collezione">Torna alla collezione</a>
                </div>
              </div>
            </article>
            <article className="act act-2">
              <div className="act-inner">
                <figure className="act-fig"><img src="/media/foto-moka.webp" alt="Moka Extra antracite sul fornello, fotografia dal sito ufficiale" width={667} height={1000} loading="lazy" decoding="async" /><figcaption className="photo-tag">Fotografia · mokaextra.it</figcaption></figure>
                <div className="act-copy">
                  <p className="act-n">II</p>
                  <h3 className="display-m">Prepara <em>con misura</em></h3>
                  <p className="body">Macina i chicchi sul momento. E ricorda che ogni caffè ha la sua grammatura di caffeina:</p>
                  <dl className="mg">
                    <div><dt>40<small>mg</small></dt><dd>circa, una tazzina di espresso</dd></div>
                    <div><dt>80<small>mg</small></dt><dd>circa, una tazzina di moka</dd></div>
                    <div><dt>115<small>mg</small></dt><dd>il filtrato all’americana</dd></div>
                  </dl>
                </div>
              </div>
            </article>
            <article className="act act-3">
              <div className="act-inner">
                <figure className="act-fig"><img src="/media/foto-tazzina.webp" alt="Tazzina Moka Extra con piattino, fotografia dal sito ufficiale" width={667} height={1000} loading="lazy" decoding="async" /><figcaption className="photo-tag">Fotografia · mokaextra.it</figcaption></figure>
                <div className="act-copy">
                  <p className="act-n">III</p>
                  <h3 className="display-m">Gusta <em>all’ora giusta</em></h3>
                  <p className="body">Nel tardo pomeriggio un espresso può tenere svegli. Secondo le neuroscienze citate da Moka Extra, il momento ideale per la caffeina è il mattino:</p>
                  <p className="hour">9:30 <em>—</em> 11:00</p>
                  <a className="link-u" href={EXPERIENCE} {...ext}>Coffee Experience sul sito ufficiale ↗</a>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* ───────────── VII · ACQUISTA — percorso commerciale reale ───────────── */}
        <section id="acquista" className="acquista" data-section aria-labelledby="acq-title">
          <header className="acq-head" data-rise="kids">
            <p className="kicker">Capitolo VII · Dove trovarci</p>
            <h2 id="acq-title" className="display-l">Dalla torrefazione <em>alla tua tazza</em></h2>
          </header>
          <div className="acq-grid">
            <article className="acq-card acq-main" data-rise="kids">
              <p className="acq-n">i</p>
              <h3 className="acq-t">Prodotti & <em>e-shop</em></h3>
              <p className="body">Il catalogo completo — miscele in grani e macinate, monodose, orzo, moka e tazzine — con le schede di ogni formato.</p>
              <a className="btn btn-gold" href={SHOP} {...ext}>Vai ai prodotti ↗</a>
            </article>
            <article className="acq-card" data-rise="kids">
              <p className="acq-n">ii</p>
              <h3 className="acq-t">Condizioni <em>di vendita</em></h3>
              <p className="body">La vendita a distanza è riservata ai consumatori, con consegna esclusivamente in Italia. Prezzi IVA inclusa, spese di spedizione indicate prima della conferma d’ordine.</p>
              <a className="link-u" href={CONDIZIONI} {...ext}>Leggi le condizioni ↗</a>
            </article>
            <article className="acq-card" data-rise="kids">
              <p className="acq-n">iii</p>
              <h3 className="acq-t">Bar & <em>attività</em></h3>
              <p className="body">Per informazioni aziendali, la torrefazione risponde dalla pagina contatti, al telefono o via email.</p>
              <a className="link-u" href={CONTATTI} {...ext}>Pagina contatti ↗</a>
            </article>
            <address className="acq-card acq-addr" data-rise="kids">
              <p className="acq-n">iv</p>
              <h3 className="acq-t">Uffici e <em>torrefazione</em></h3>
              <p className="body">Torrefazione Moka Extra S.r.l.<br />Via delle Conserve, 42/B<br />52100 Arezzo (AR)</p>
              <p className="acq-lines">
                <a href="tel:+390575371534">+39 0575 371534</a>
                <a href="tel:+393533230388">+39 353 3230388 <small>(mobile)</small></a>
                <a href="mailto:info@mokaextra.it">info@mokaextra.it</a>
                <a href="mailto:contact@mokaextra.it">contact@mokaextra.it</a>
              </p>
              <p className="acq-social">
                <a href={INSTAGRAM} {...ext}>Instagram ↗</a>
                <a href={FACEBOOK} {...ext}>Facebook ↗</a>
              </p>
            </address>
          </div>
        </section>

        <Finale />
      </main>

      <footer className="concept-note">
        <div className="cn-inner">
          <p className="cn-brand"><em>The Velvet Experience</em> — un concept del Coffee Cinematic Experience Lab</p>
          <p>
            Concept dimostrativo indipendente, non affiliato né approvato da Torrefazione Moka Extra. Marchi, loghi e fotografie di prodotto
            appartengono ai rispettivi titolari; video e immagini CGI sono generati con intelligenza artificiale a scopo dimostrativo. Il “luxury” è
            la direzione artistica del concept, non una caratteristica dichiarata del brand.
          </p>
          <p className="cn-links">
            <a href={OFFICIAL} {...ext}>Sito ufficiale mokaextra.it ↗</a>
            <a href={LAB} {...ext}>Coffee Cinematic Experience Lab ↗</a>
          </p>
        </div>
      </footer>
      <Motion />
    </>
  );
}
