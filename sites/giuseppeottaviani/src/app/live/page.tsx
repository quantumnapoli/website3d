import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { Footer } from '@/components/Footer';
import { LIVE_PROJECTS, QUOTE_NOT_A_DJ } from '@/data/content';
import '@/components/pages.css';

export const metadata: Metadata = { title: 'Live Projects', description: 'Live, Magenta Live, Live 2.0, Horizons and OTTAGON: the live projects of Giuseppe Ottaviani.' };

export default function LivePage() {
  return (
    <>
      <main id="main" className="page">
        <PageHead n="04" kicker="Live projects" title="Live" aside="2014 — today">
          <p>{QUOTE_NOT_A_DJ.text}</p>
          <span className="mono-s dim cite">{QUOTE_NOT_A_DJ.source}</span>
        </PageHead>
        {LIVE_PROJECTS.map((l, i) => (
          <section key={l.id} id={l.id} className="lp" aria-labelledby={`${l.id}-t`}>
            {l.image ? (
              <div className="lp__img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={l.image} alt={l.imageAlt ?? ''} width={1280} height={720} loading={i ? 'lazy' : 'eager'} />
              </div>
            ) : (
              <div className="lp__img lp__img--none" aria-hidden><span className="mono dim">No official photograph published</span></div>
            )}
            <div className="lp__text">
              <p className="mono"><span className="ch-n">{String(i + 1).padStart(2, '0')}</span> · {l.years}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {l.mark && <img className="lp__mark" src={l.mark} alt="Live 2.0 official logo" width={900} height={636} loading="lazy" />}
              <h2 id={`${l.id}-t`}>{l.name}</h2>
              {l.quote && <p className="lp__quote">“{l.quote}”</p>}
              <p className="lead dim">{l.summary}</p>
              <span className="mono-s dim">{l.source}</span>
            </div>
          </section>
        ))}
      </main>
      <Footer />
    </>
  );
}
