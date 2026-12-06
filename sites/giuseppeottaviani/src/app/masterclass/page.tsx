import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { Footer } from '@/components/Footer';
import { CONTACTS, MASTERCLASS_LOGIN, MASTERCLASS_SIGNUP } from '@/data/content';
import '@/components/pages.css';

export const metadata: Metadata = { title: 'Producer Masterclass', description: 'The Giuseppe Ottaviani Producer Masterclass.' };

export default function MasterclassPage() {
  return (
    <>
      <main id="main" className="page">
        <PageHead n="10" kicker="Learn" title="Masterclass" aside="Official programme">
          <p>The Giuseppe Ottaviani Producer Masterclass — available through the official website.</p>
        </PageHead>
        <section className="section split" style={{ alignItems: 'end' }}>
          <div className="tile-img oct" style={{ aspectRatio: '1' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/official/studio-walkthrough.webp" alt="Giuseppe Ottaviani in his studio" width={1280} height={720} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
            <a className="btn" href={MASTERCLASS_SIGNUP} target="_blank" rel="noreferrer">Purchase the masterclass <span className="arrow" aria-hidden>↗</span></a>
            <a className="btn btn--ghost" href={MASTERCLASS_LOGIN} target="_blank" rel="noreferrer">Masterclass login <span className="arrow" aria-hidden>↗</span></a>
            <p className="small dim" style={{ marginTop: 12 }}>Questions: <a className="link" href={`mailto:${CONTACTS.masterclass.email}`}>{CONTACTS.masterclass.email}</a></p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
