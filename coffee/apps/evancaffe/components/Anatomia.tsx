// SEZIONE 03 — anatomia della rappresentazione CGI (esploso tecnico) + chiusura a serranda verso i prodotti reali.

// coordinate (0..1) sull'immagine cgi-esploso 1600×905 · lessico generico della torrefazione a tamburo
const PARTS = [
  { n: '01', t: 'Tramoggia di carico', x: 0.275, y: 0.13, dx: -70, dy: -26 },
  { n: '02', t: 'Valvola di carico', x: 0.31, y: 0.29, dx: -110, dy: 10 },
  { n: '03', t: 'Corpo tamburo', x: 0.24, y: 0.5, dx: -80, dy: 70 },
  { n: '04', t: 'Tamburo forato', x: 0.45, y: 0.44, dx: 0, dy: -90 },
  { n: '05', t: 'Oblò d’ispezione', x: 0.6, y: 0.44, dx: 40, dy: -120 },
  { n: '06', t: 'Portello frontale', x: 0.73, y: 0.46, dx: 30, dy: 90 },
  { n: '07', t: 'Termometro', x: 0.905, y: 0.42, dx: 20, dy: -110 },
  { n: '08', t: 'Camino fumi', x: 0.84, y: 0.17, dx: -150, dy: -10 },
  { n: '09', t: 'Vasca di raffreddamento', x: 0.55, y: 0.83, dx: 120, dy: 30 },
];
import AnatomiaFx from './AnatomiaFx';

export default function Anatomia() {

  return (
    <section id="anatomia" className="anatomia" aria-labelledby="an-h">
      <AnatomiaFx />
      <div className="an-head">
        <div>
          <div className="sec-code" style={{ marginBottom: 10 }}><span className="partno" aria-hidden="true">03</span><span className="label label--gold">Tav. 01 · Esploso</span></div>
          <h2 id="an-h" className="title">Anatomia di una<br />rappresentazione</h2>
        </div>
        <span className="tag-cgi">CGI · non raffigura l’impianto di Evan Caffè</span>
      </div>
      <div className="an-img">
        <div className="pic">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/cgi-esploso.webp" alt="Esploso CGI di una torrefattrice a tamburo: tramoggia, tamburo, oblò, portello, termometro, camino e vasca di raffreddamento allineati su un asse" width={1600} height={905} loading="lazy" decoding="async" />
          {PARTS.map((p) => {
            const len = Math.hypot(p.dx, p.dy);
            const ang = (Math.atan2(p.dy, p.dx) * 180) / Math.PI;
            return (
              <div className="callout" key={p.n} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}>
                <div className="dot" />
                <div className="lead-line" style={{ width: len, transform: `rotate(${ang}deg)` }} />
                <div className="lbl" style={{ left: p.dx, top: p.dy, transform: `translate(${p.dx < 0 ? '-100%' : '0'}, -50%)` }}>
                  <span className="partno">{p.n}</span><span className="t">{p.t}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="an-foot">
        <p>Il lessico della tostatura a tamburo, tradotto in immagine: una macchina ideale, generata in computer grafica per questo concept. Il processo reale di Evan Caffè è raccontato più avanti, solo con le informazioni pubblicate dall’azienda.</p>
        <span className="label">Scala n.d. · quote indicative</span>
      </div>
      <div className="louvers" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => <i key={i} />)}
        <span className="stamp">Cambio scena · dalla rappresentazione al prodotto reale</span>
      </div>
    </section>
  );
}
