import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { Footer } from '@/components/Footer';
import { Archive } from '@/components/Archive';
import { ARCHIVE, RELEASES } from '@/data/content';
import '@/components/pages.css';

export const metadata: Metadata = { title: 'Discography', description: 'Albums, singles and remixes by Giuseppe Ottaviani and OTTAGON.' };

export default function DiscographyPage() {
  return (
    <>
      <main id="main" className="page">
        <PageHead n="03" kicker="Discography" title="Music" aside={`${RELEASES.length} selected · ${ARCHIVE.length} in the archive`}>
          <p>From ‘Magenta’ to ‘Eight’. Selected releases with their official artwork, then the full archive of every release announced on the official site.</p>
        </PageHead>
        <section className="section">
          <p className="section__label mono dim">Selected</p>
          <div className="rgrid">
            {RELEASES.map((r) => (
              <article key={r.id} className="rcard"><a href={r.href} target="_blank" rel="noreferrer">
                <div className="rcard__art oct">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={r.art} alt={`${r.artist} — ${r.title} artwork`} width={400} height={400} loading="lazy" /></div>
                <span className="mono-s dim">{r.kind}{r.year ? ` · ${r.year}` : ''}{r.label ? ` · ${r.label}` : ''}</span>
                <span className="rcard__title">{r.title}</span>
                <span className="small dim">{r.artist}</span>
              </a></article>
            ))}
          </div>
        </section>
        <section className="section">
          <p className="section__label mono dim">Archive view · dates are those of the official announcement</p>
          <Archive />
        </section>
      </main>
      <Footer />
    </>
  );
}
