// SEZIONE 04 — "esploso" dei formati: packshot ufficiali scontornati come componenti numerati su tavola tecnica.

import FormatiFx from './FormatiFx';
import { COMPS, AX } from '@/lib/formati-data';

export default function Formati() {

  return (
    <section id="formati" className="formati" aria-labelledby="fo-h">
      <FormatiFx />
      <div className="board">
        <div className="board-head">
          <div className="sec-code" style={{ marginBottom: 6 }}><span className="partno" aria-hidden="true">04</span><span className="label label--gold">Tav. 02 · Formati reali</span></div>
          <h2 id="fo-h" className="title">Esploso dei formati</h2>
          <p>Tredici componenti, nessuna CGI: sono le foto ufficiali delle confezioni in vendita su evancaffe.it. Grani e macinato, cialde E.S.E. e Ø 38 in carta filtro compostabile, capsule compatibili.</p>
          <span className="tag-cgi tag-real">Packshot ufficiali · evancaffe.it</span>
        </div>
        <div className="axis" style={{ top: `${AX * 100}%` }} aria-hidden="true" />
        <div className="axis-v" aria-hidden="true" />
        {COMPS.map((c) => {
          const h = Math.round((c.size * c.h) / c.w);
          const stemLen = Math.abs(c.y - AX);
          return (
            <div key={c.n} className="comp" style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%`, ['--w' as string]: `${c.size}px`, ['--z' as string]: Math.round(c.depth * 10) }}>
              {c.n !== '07' && (
                <span
                  className="stem"
                  aria-hidden="true"
                  style={{
                    position: 'absolute', left: '50%', width: 1,
                    height: `calc(${stemLen * 100}vh - ${h / 2}px)`,
                    top: c.y < AX ? `${h / 2}px` : undefined,
                    bottom: c.y > AX ? `${h / 2}px` : undefined,
                    transformOrigin: c.y < AX ? 'top' : 'bottom',
                    background: 'repeating-linear-gradient(180deg, rgba(201,169,92,.7) 0 4px, transparent 4px 8px)',
                  }}
                />
              )}
              <div className="comp-in">
              <div className="shot">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.img} alt={`${c.name}, foto ufficiale della confezione`} width={c.w} height={c.h} loading="lazy" decoding="async" />
              </div>
              <div className="lbl">
                <span className="partno">{c.n}</span>
                <b>{c.name}</b>
                <em>{c.spec}</em>
              </div>
              </div>
            </div>
          );
        })}
        <div className="cartiglio" aria-label="Cartiglio della tavola">
          <div>Tav.</div><div>02 / Formati</div>
          <div>Committente</div><div>Evan Caffè · Ravenna</div>
          <div>Fonte</div><div>Shop evancaffe.it · 29/11/2026</div>
          <div>Note</div><div>* marchi dei rispettivi titolari</div>
        </div>
        <div className="louvers" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} />)}</div>
      </div>

    </section>
  );
}
