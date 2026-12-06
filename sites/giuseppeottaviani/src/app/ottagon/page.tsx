import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { Footer } from '@/components/Footer';
import { VideoCard } from '@/components/VideoCard';
import { OctagonFallback } from '@/components/OctagonFallback';
import { OTTAGON, QUOTE_OTTAGON, RELEASES, VIDEOS } from '@/data/content';
import '@/components/pages.css';
import '@/components/experience.css';

export const metadata: Metadata = { title: 'OTTAGON', description: OTTAGON.lead };

export default function OttagonPage() {
  const eight = RELEASES.find((r) => r.id === 'eight')!;
  const ottReleases = RELEASES.filter((r) => r.artist === 'OTTAGON');
  const ottVideos = VIDEOS.filter((v) => v.tag === 'OTTAGON');
  return (
    <>
      <main id="main" className="page ott">
        <PageHead n="02" kicker="Alias · live show · album" title="OTTAGON" aside="Armada Music">
          <p>{OTTAGON.lead}</p>
          <span className="mono-s dim cite">{OTTAGON.leadSource}</span>
        </PageHead>
        <figure className="ott-hero" style={{ margin: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/official/ottagon-dreamstate-stage.webp" alt="OTTAGON live at Dreamstate Europe, 12 April 2025: eight keyboards on an octagonal stage" width={1280} height={505} />
          <figcaption className="mono">Dreamstate Europe · 12 April 2025 <span className="dim">— official</span></figcaption>
        </figure>
        <section className="section ott-plan">
          <OctagonFallback className="ott-plan__svg" />
          <div>
            <p className="mono dim">Plan · 8 × 45°</p>
            <p className="lead" style={{ marginTop: 18 }}>Eight keyboards. Eight sides. The performer stands in the centre and the music happens all around.</p>
            <p className="small dim" style={{ marginTop: 18, maxWidth: '46ch' }}>The 3D instrument on this site is an artistic reconstruction drawn on the plan of the real stage; it is not a technical model of the hardware.</p>
          </div>
        </section>
        <section className="section">
          <p className="section__label mono dim">Timeline</p>
          <ol className="timeline">
            {OTTAGON.timeline.map((t) => (
              <li key={t.when}><span className="mono">{t.when}</span><strong>{t.what}</strong><a className="link mono-s dim" href={t.src} target="_blank" rel="noreferrer">{t.where} ↗</a></li>
            ))}
          </ol>
        </section>
        <section className="section eight">
          <div className="eight__art oct">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={eight.art} alt="OTTAGON — Eight" width={720} height={720} loading="lazy" />
          </div>
          <div className="eight__text">
            <p className="mono dim">Debut album · {eight.year} · {eight.label} · 12 tracks</p>
            <h2 style={{ margin: '18px 0' }}>Eight</h2>
            <blockquote style={{ margin: '0 0 28px' }}>
              <p className="lead">“{QUOTE_OTTAGON.text}”</p>
              <cite className="mono-s dim cite">{QUOTE_OTTAGON.source}</cite>
            </blockquote>
            <a className="btn" href={OTTAGON.eightUrl} target="_blank" rel="noreferrer">Listen to Eight <span className="arrow" aria-hidden>→</span></a>
          </div>
        </section>
        <section className="section">
          <p className="section__label mono dim">OTTAGON releases</p>
          <div className="rgrid">
            {ottReleases.map((r) => (
              <article key={r.id} className="rcard"><a href={r.href} target="_blank" rel="noreferrer">
                <div className="rcard__art oct">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={r.art} alt={`${r.title} artwork`} width={400} height={400} loading="lazy" /></div>
                <span className="mono-s dim">{r.kind}{r.year ? ` · ${r.year}` : ''}</span><span className="rcard__title">{r.title}</span>
              </a></article>
            ))}
          </div>
        </section>
        <section className="section">
          <p className="section__label mono dim">Watch</p>
          <div className="vgrid vgrid--two">{ottVideos.map((v) => <VideoCard key={v.id} v={v} />)}</div>
        </section>
      </main>
      <Footer />
    </>
  );
}
