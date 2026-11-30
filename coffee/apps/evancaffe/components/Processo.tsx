// SEZIONE 06 — il processo REALE: solo informazioni pubblicate da Evan Caffè (chisiamo.asp, news, home).

const STEPS = [
  {
    t: 'Materia prima a piccole dosi',
    q: 'L’approvvigionamento della materia prima e la sua lavorazione viene svolta con cura e dedizione, a piccole dosi.',
    p: 'Per questo può capitare che un prodotto non sia subito disponibile: l’azienda lo dichiara apertamente nelle condizioni dello shop.',
    src: 'evancaffe.it · piè di pagina',
  },
  {
    t: 'Tostatura, da crudo a cotto',
    q: 'Potrete vedere dal vivo la tostatura del caffè. Da crudo a cotto.',
    p: 'Nel negozio di Circonvallazione Piazza d’Armi 20, inaugurato a settembre 2024, la tostatura si guarda dal vivo; la torrefazione tosta anche caffè in grani per conto terzi.',
    src: 'evancaffe.it · news “Inaugurazione nuovo negozio”',
  },
  {
    t: 'Macinatura sul momento',
    p: 'Al punto vendita le miscele artigianali si comprano in grani o macinate sul momento, per moka o per macchina espresso, appena tostate.',
    src: 'evancaffe.it · chi siamo, news',
  },
  {
    t: 'Cialde in carta compostabile',
    q: 'Questa cialda è smaltibile nell’umido perché realizzata con carta compostabile.',
    p: 'La torrefazione confeziona cialde in carta filtro compostabile, formato E.S.E. o diametro 38, comprese orzo e cicoria. Produce anche capsule compatibili con i sistemi più diffusi.',
    src: 'evancaffe.it · chi siamo, banner home',
  },
  {
    t: 'Conto lavoro',
    p: 'Per torrefazioni, vending e negozi che vogliono realizzare i propri prodotti in cialda carta filtro a proprio marchio, e per la tostatura di caffè in grani.',
    src: 'evancaffe.it · chi siamo',
  },
];
import ProcessoFx from './ProcessoFx';

export default function Processo() {

  return (
    <section id="processo" className="processo" aria-labelledby="pr-h">
      <ProcessoFx />
      <div className="wrap pr-grid">
        <div className="pr-left">
          <div className="sec-code"><span className="partno" aria-hidden="true">06</span><span className="label label--gold">Processo reale · nessuna CGI</span></div>
          <h2 id="pr-h" className="title">Il processo,<br />senza effetti<br /><span className="gold">speciali</span></h2>
          <p className="body">La macchina dell’apertura è una metafora. Qui c’è solo ciò che Evan Caffè racconta di sé: niente modelli d’impianto, temperature o curve inventate.</p>
          <figure className="pr-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/negozio.webp" alt="Foto ufficiale: banco vendita Evan Caffè con piccola tostatrice, macinadosatori e contenitori delle miscele" width={760} height={569} loading="lazy" decoding="async" />
            <figcaption><span className="tag-cgi tag-real" style={{ marginBottom: 8 }}>Foto ufficiale · evancaffe.it</span><br />Banco vendita con tostatrice, macinadosatori e contenitori delle miscele, dalla home page del sito ufficiale.</figcaption>
          </figure>
        </div>
        <div className="steps">
          <span className="rail" aria-hidden="true" />
          <ol className="steps-list">
          {STEPS.map((s, i) => (
            <li className="step" key={s.t}>
              <span className="partno" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <span className="label">Step {String(i + 1).padStart(2, '0')} / {String(STEPS.length).padStart(2, '0')}</span>
              <h3>{s.t}</h3>
              {s.q && <blockquote>“{s.q}”</blockquote>}
              <p>{s.p}</p>
              <span className="src">Fonte: {s.src}</span>
            </li>
          ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
