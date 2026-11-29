import { TRACKS, url } from '@/lib/content';
import { DualMotion } from './Motion';

export default function DualPath() {
  return (
    <section id="ciliegia" className="dual" aria-labelledby="dual-title">
      <DualMotion />
      <header className="dual-head">
        <p className="kicker">Capitolo II · Ciliegia</p>
        <h2 id="dual-title">Due sentieri, <em>una tazzina</em>.</h2>
        <p className="lede">A sinistra la filiera del caffè com’è nel mondo: un racconto generale. A destra soltanto ciò che BrasCafè fa e documenta sul proprio sito. Non si confondono: si incontrano nella tostatura.</p>
        <ul className="legend">
          <li className="lg-nature"><i aria-hidden="true" /> <strong>La filiera del caffè</strong> — racconto generale · immagini CGI</li>
          <li className="lg-doc"><i aria-hidden="true" /> <strong>Cosa fa BrasCafè</strong> — pratiche documentate · foto brascafe.it</li>
        </ul>
      </header>

      <div className="rows">
        <svg className="spine" viewBox="0 0 40 1000" preserveAspectRatio="none" aria-hidden="true">
          <path className="spine-ghost" d="M20 0 C 36 120, 4 240, 20 360 S 36 600, 20 720 S 4 900, 20 1000" />
          <path className="spine-path" pathLength={1} d="M20 0 C 36 120, 4 240, 20 360 S 36 600, 20 720 S 4 900, 20 1000" />
        </svg>
        {TRACKS.map((r) => (
          <article key={r.step} className="row">
            <div className="track track-nature">
              <figure className="fig fig-nature">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.general.img} alt={r.general.alt} width={r.general.w} height={r.general.h} loading="lazy" decoding="async" />
                <figcaption className="tag">CGI · rappresentazione</figcaption>
              </figure>
              <div className="copy">
                <p className="track-label">Filiera del caffè · {r.step}</p>
                <h3>{r.general.title}</h3>
                <p>{r.general.text}</p>
                <p className="botanic">{r.general.note}</p>
              </div>
            </div>

            <div className="node" aria-hidden="true">
              <svg viewBox="0 0 40 40"><path d="M20 4c9 6 12 15 8 24-3 6-8 8-8 8s-5-2-8-8C8 19 11 10 20 4z" /><path className="vein" d="M20 8v26" /></svg>
            </div>

            <div className="track track-doc">
              <figure className="fig fig-doc">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.brand.img} alt={r.brand.alt} width={r.brand.w} height={r.brand.h} loading="lazy" decoding="async" />
                <figcaption className="tag tag-doc">Foto: brascafe.it</figcaption>
              </figure>
              <div className="copy">
                <p className="track-label">BrasCafè · documentato</p>
                <h3>{r.brand.title}</h3>
                <p>{r.brand.text}</p>
                <p className="source">Fonte: <a href={url(r.brand.href)} target="_blank" rel="noopener">brascafe.it — {r.brand.src} ↗</a></p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
