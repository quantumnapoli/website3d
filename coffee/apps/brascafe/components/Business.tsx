import { url } from '@/lib/content';
import { BizMotion } from './Motion';

const OFFICE = [
  { t: 'Compatibilità totale', d: 'Nespresso®, A Modo Mio®, Espresso Point® ed ESE*: si parte dalla macchina che hai già.' },
  { t: 'Macchina in comodato', d: 'Se serve, una macchina professionale, con manutenzione e ricambi inclusi.' },
  { t: 'Fornitura ricorrente', d: 'Volumi e cadenza su misura, un’unica fattura mensile per macchina, caffè e assistenza.' },
  { t: 'Referente dedicato', d: 'Una persona che conosce il tuo ufficio, non un centralino.' },
];
const STEPS = [
  { t: 'Richiedi la campionatura', d: 'Compili il modulo sul sito: ti ricontatta un referente.' },
  { t: 'Provi il caffè in ufficio', d: 'Sulla macchina che hai già, con il team che assaggia e decide.' },
  { t: 'Definite la fornitura', d: 'Volumi, cadenza e formati, decisi insieme.' },
  { t: 'Parti quando sei convinto', d: 'Prima non si firma nulla.' },
];
const BAR = ['Fornitura ricorrente e prezzo bloccato', 'Macchina professionale in comodato', 'Formazione al banco', 'Assistenza tecnica', 'Campionatura gratuita'];

export default function Business() {
  return (
    <section id="brascafe" className="biz" aria-labelledby="biz-title">
      <BizMotion />
      <div className="biz-grid">
        <figure className="biz-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/ufficio.webp" alt="Un espresso in tazzina BrasCafè sotto una macchina a capsule, foto ufficiale" width={1400} height={1120} loading="lazy" decoding="async" />
          <figcaption className="tag tag-doc">Foto: brascafe.it</figcaption>
        </figure>
        <div className="biz-copy">
          <p className="kicker">Capitolo VI · BrasCafè per te · Ufficio</p>
          <h2 id="biz-title">La pausa del bar, <em>in ufficio</em>.</h2>
          <p className="lede">Per office manager, HR e responsabili acquisti: lo stesso caffè napoletano servito ai bar, con la macchina che serve e l’assistenza inclusa.</p>
          <ul className="offer">
            {OFFICE.map((o) => (<li key={o.t}><strong>{o.t}</strong><span>{o.d}</span></li>))}
          </ul>
          <a className="btn btn-solid" href={url('/caffe-per-ufficio/')} target="_blank" rel="noopener">Richiedi la campionatura gratuita ↗</a>
        </div>
      </div>

      <div className="steps">
        <h3 className="steps-title">Dalla prova alla fornitura, <em>in quattro passi</em></h3>
        <span className="steps-stem" aria-hidden="true"><i /></span>
        <ol>
          {STEPS.map((s, i) => (
            <li key={s.t} className="step">
              <span className="leaf" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M20 4c9 6 12 15 8 24-3 6-8 8-8 8s-5-2-8-8C8 19 11 10 20 4z" /></svg><b>{i + 1}</b></span>
              <h4>{s.t}</h4>
              <p>{s.d}</p>
            </li>
          ))}
        </ol>
      </div>

      <aside className="bar-card">
        <div>
          <p className="kicker">Bar, hotel e ristoranti</p>
          <h3>Il caffè è la tua firma al banco.</h3>
          <p>Fornitore per bar, hotel e ristoranti dal 1936, con miscele costruite per il ritmo del banco.</p>
        </div>
        <ul>{BAR.map((b) => <li key={b}>{b}</li>)}</ul>
        <a className="btn btn-line" href={url('/fornitore-caffe-per-bar/')} target="_blank" rel="noopener">Forniture per locali ↗</a>
      </aside>
      <p className="fineprint">Fonti: brascafe.it — Caffè per ufficio, Fornitore caffè per bar. * Marchi di terzi citati dal brand per indicare la compatibilità.</p>
    </section>
  );
}
