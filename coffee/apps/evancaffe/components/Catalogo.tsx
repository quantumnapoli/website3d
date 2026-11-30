// SEZIONE 05 — catalogo come schede tecniche filtrabili per formato e sistema di compatibilità (dati reali).
// Le schede sono renderizzate dal server; i filtri (client) agiscono sul DOM.
import { CATALOGO, FORMATI, SISTEMI } from '@/lib/catalog';
import CatalogoControls from './CatalogoControls';

const SYS_LABEL = Object.fromEntries(SISTEMI.map((s) => [s.id, s.label])) as Record<string, string>;
const F_CODE = Object.fromEntries(FORMATI.map((f) => [f.id, f.code])) as Record<string, string>;
const ITEMS = CATALOGO.map((c) => ({ id: c.id, f: c.formato, s: c.sistemi }));

export default function Catalogo() {
  return (
    <section id="catalogo" className="catalogo" aria-labelledby="cat-h">
      <div className="wrap">
        <div className="sec-head cat-head">
          <div style={{ gridColumn: '1 / -1' }} className="sec-code"><span className="partno" aria-hidden="true">05</span><span className="label label--gold">Catalogo · schede tecniche</span></div>
          <h2 id="cat-h" className="title">
            <span className="row" style={{ display: 'block', overflow: 'hidden' }}><span style={{ display: 'block' }}>Schede</span></span>
            <span className="row" style={{ display: 'block', overflow: 'hidden' }}><span style={{ display: 'block' }} className="gold">tecniche</span></span>
          </h2>
          <p className="body">Ogni scheda riporta nome, codice, composizione, formati e prezzo così come pubblicati sullo shop ufficiale (rilevati il 29/11/2026: possono cambiare). Il pulsante apre la pagina del prodotto su evancaffe.it, dove si ordina.</p>
        </div>

        <CatalogoControls items={ITEMS} />

        <ul className="cards" data-collapsed="true" id="cat-cards">
          {CATALOGO.map((c, i) => (
            <li key={c.id} className="card" data-id={c.id} data-flip-id={c.id} data-over={i >= 8 ? 'true' : undefined}>
              <div className="card-top">
                <span>{F_CODE[c.formato]} · Cod. {c.varianti[0].cod}</span>
                {c.flag ? <span className="flag">{c.flag}</span> : <span>{c.formato}</span>}
              </div>
              <div className="card-fig">
                <span className="reg tl" aria-hidden="true"><i /></span>
                <span className="reg br" aria-hidden="true"><i /></span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.img} alt={`${c.nome}: foto ufficiale della confezione`} width={c.imgW} height={c.imgH} loading="lazy" decoding="async" />
              </div>
              <div className="card-body">
                <h3>{c.nome}</h3>
                {c.composizione && <div className="comp-line">{c.composizione}</div>}
                <p>{c.nota}</p>
                {c.sistemi.length > 0 && <div className="sys">{c.sistemi.map((s) => <span key={s}>{SYS_LABEL[s]}</span>)}</div>}
              </div>
              <ul className="vars">
                {c.varianti.map((v) => (
                  <li key={v.url}>
                    <a href={v.url} target="_blank" rel="noopener">
                      <span><span className="sr-only">{c.nome}, </span>{v.label}</span>
                      <span className="pr">€ {v.prezzo}</span>
                      <span className="go" aria-hidden="true">↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>

        <button type="button" id="cat-more" className="btn btn--ghost cat-more" aria-controls="cat-cards">
          Mostra tutte le <span data-n>{CATALOGO.length}</span> schede <span className="arr" aria-hidden="true">↓</span>
        </button>
        <p className="cat-note">
          * Nespresso®, Lavazza®, A Modo Mio®, Espresso Point®, Nescafé® e Dolce Gusto® sono marchi dei rispettivi titolari, non collegati a Evan Caffè: sono citati solo per indicare la compatibilità dei prodotti, come sul sito ufficiale. Prezzi IVA inclusa come esposti sullo shop al 29/11/2026, spese di trasporto escluse; disponibilità e prezzi vanno verificati su evancaffe.it. Lo shop propone anche prodotti di altri marchi e specialità dolciarie, non elencati qui.
        </p>

        <div className="cat-cta">
          <p>Ordini online con registrazione sullo shop ufficiale; pagamento con PayPal o bonifico, spedizione tramite vettore, secondo le condizioni generali di vendita.</p>
          <a className="btn" href="https://www.evancaffe.it/shop.asp" target="_blank" rel="noopener">Apri lo shop <span className="arr" aria-hidden="true">↗</span></a>
          <a className="btn btn--ghost" href="https://www.evancaffe.it/condizioni-di-vendita.pdf" target="_blank" rel="noopener">Condizioni di vendita (PDF)</a>
        </div>
      </div>
    </section>
  );
}
