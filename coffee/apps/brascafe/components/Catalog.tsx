import { PRODUCTS, SCALE, url, type Product } from '@/lib/content';
import { CatalogMotion } from './CatalogMotion';

const CATS = [
  { id: 'tutti', label: 'Tutti' },
  { id: 'grani', label: 'Grani 1 kg' },
  { id: 'cialde', label: 'Cialde ESE' },
  { id: 'capsule', label: 'Capsule' },
  { id: 'accessori', label: 'Accessori' },
] as const;

const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p])) as Record<string, Product>;

export default function Catalog() {
  return (
    <section id="tazzina" className="catalog" aria-labelledby="cat-title">
      <CatalogMotion />
      <div className="cat-skin" aria-hidden="true" />
      <header className="cat-head">
        <p className="kicker">Capitolo V · Tazzina</p>
        <h2 id="cat-title">Le miscele che escono <em>da quello stabilimento</em>.</h2>
        <p className="lede">«Una selezione, non un catalogo»: poche miscele, ognuna con un profilo e un momento. Prodotti, formati e prezzi come pubblicati sullo shop ufficiale.</p>
      </header>

      <div className="scale" role="group" aria-labelledby="scale-title">
        <h3 id="scale-title" className="scale-title">La scala delle miscele bar <span>dalla dolcezza dell’Arabica al corpo della Robusta</span></h3>
        <div className="sc-axis" aria-hidden="true"><i /><span className="a">100% Arabica</span><span className="r">100% Robusta</span></div>
        {/* su mobile la scala scorre in orizzontale: focusabile e con nome, così si scorre anche da tastiera (WCAG 2.1.1) */}
        <ul className="sc-bags" tabIndex={0} aria-label="Scala delle miscele, scorribile in orizzontale">
          {SCALE.map((s) => {
            const p = byId[s.id];
            return (
              <li key={s.id} className="sc-bag" style={{ ['--x' as string]: (100 - s.arabica) / 100 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img} alt={`Confezione ${p.name} 1 kg, packshot ufficiale`} width={p.w} height={p.h} loading="lazy" decoding="async" />
                <p className="sc-name">{s.name}</p>
                <p className="sc-blend"><span className="ar" style={{ ['--a' as string]: s.arabica / 100 }} aria-hidden="true" />{s.arabica}% Arabica · {100 - s.arabica}% Robusta</p>
              </li>
            );
          })}
        </ul>
        <p className="source">Composizioni: <a href={url('/miscele-caffe-napoletano/')} target="_blank" rel="noopener">brascafe.it — Miscele caffè napoletano ↗</a> · packshot: brascafe.it</p>
      </div>

      <div className="tabs" role="group" aria-label="Filtra il catalogo per formato">
        {CATS.map((c) => (
          <button key={c.id} type="button" data-cat={c.id} aria-pressed={c.id === 'tutti'}>{c.label}</button>
        ))}
      </div>

      <ul className="grid" aria-live="polite">
        {PRODUCTS.map((p) => (
          <li key={p.id} className={`card${p.cut ? '' : ' card-plate'}`} data-flip-id={p.id} data-cat={p.cat} style={{ ['--tone' as string]: p.tone }}>
            <div className="card-media">
              <span className="blob" aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.img} alt={`${p.name} — ${p.kind}, foto ufficiale`} width={p.w} height={p.h} loading="lazy" decoding="async" />
              {p.out && <span className="badge">Esaurito</span>}
            </div>
            <div className="card-body">
              <p className="card-kind">{p.kind}</p>
              <h3>{p.name}</h3>
              {p.blend && <p className="card-blend">{p.blend}</p>}
              <p className="card-notes">{p.notes}</p>
              <p className="card-format">{p.format}</p>
              <div className="card-foot">
                <p className="price">{p.price}</p>
                <a href={url(p.href)} target="_blank" rel="noopener">{p.out ? 'Vedi la scheda' : 'Acquista'}<span className="sr-only"> {p.name} sullo shop ufficiale (nuova scheda)</span> <span aria-hidden="true">↗</span></a>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="fineprint">Prezzi e disponibilità rilevati sullo shop ufficiale il 29/11/2026: fanno fede quelli su brascafe.it. * Marchi di terzi citati solo per indicare la compatibilità.</p>

      <div className="cat-cta">
        <p>Non sai quale scegliere? La torrefazione ha scritto una guida per metodo, intensità e aroma.</p>
        <div>
          <a className="btn btn-solid" href={url('/catalogo/')} target="_blank" rel="noopener">Apri lo shop ufficiale ↗</a>
          <a className="btn btn-line" href={url('/come-scegliere-il-caffe/')} target="_blank" rel="noopener">Come scegliere il caffè ↗</a>
        </div>
      </div>
    </section>
  );
}
