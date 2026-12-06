import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { Footer } from '@/components/Footer';
import { VideoCard } from '@/components/VideoCard';
import { SOCIALS, VIDEOS } from '@/data/content';
import '@/components/pages.css';

export const metadata: Metadata = { title: 'Media', description: 'Sets, live shows and studio sessions from the official YouTube channel.' };

export default function MediaPage() {
  const yt = SOCIALS.find((s) => s.label === 'YouTube')!;
  return (
    <>
      <main id="main" className="page">
        <PageHead n="06" kicker="Media" title="Watch" aside={`${VIDEOS.length} videos · official channel`}>
          <p>Festival sets, OTTAGON performances and the studio — titles as published on the official YouTube channel.</p>
        </PageHead>
        <section className="section">
          <div className="vgrid">{VIDEOS.map((v) => <VideoCard key={v.id} v={v} />)}</div>
          <p style={{ marginTop: 56 }}><a className="btn btn--ghost" href={yt.href} target="_blank" rel="noreferrer">All videos on YouTube <span className="arrow" aria-hidden>↗</span></a></p>
        </section>
      </main>
      <Footer />
    </>
  );
}
