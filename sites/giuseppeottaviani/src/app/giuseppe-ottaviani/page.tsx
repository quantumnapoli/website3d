import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { Footer } from '@/components/Footer';
import { RevealObserver } from '@/components/Reveal';
import { BIO_CHANNEL, BIO_FACTS, QUOTE_NOT_A_DJ } from '@/data/content';
import '@/components/pages.css';

export const metadata: Metadata = { title: 'Giuseppe Ottaviani', description: BIO_CHANNEL[0] };

export default function BioPage() {
  return (
    <>
      <main id="main" className="page">
        <PageHead n="01" kicker="Biography" title="Giuseppe Ottaviani" aside="DJ · Producer · Live act" />
        <section className="section bio">
          <figure className="bio__portrait">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/official/portrait-2026.webp" alt="Portrait of Giuseppe Ottaviani" width={226} height={595} />
            <figcaption className="mono-s dim">Official portrait — giuseppeottaviani.com</figcaption>
          </figure>
          <div className="bio__text">
            {BIO_CHANNEL.map((p, i) => <p key={i} className={i ? 'dim' : ''}>{p}</p>)}
            <span className="mono-s dim">Official YouTube channel description</span>
            <dl className="facts">
              {BIO_FACTS.map((f) => (
                <div key={f.k}><dt className="mono-s dim">{f.k}</dt><dd>{f.v}<small>{f.src}</small></dd></div>
              ))}
            </dl>
          </div>
        </section>
        <section className="section">
          <p className="section__label mono dim">On stage</p>
          <blockquote style={{ margin: 0 }}>
            <p className="bigquote">“{QUOTE_NOT_A_DJ.text}”</p>
            <cite className="mono-s dim">{QUOTE_NOT_A_DJ.source}</cite>
          </blockquote>
        </section>
      </main>
      <RevealObserver />
      <Footer />
    </>
  );
}
