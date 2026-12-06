import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { Footer } from '@/components/Footer';
import { CONTACTS, LIVE_PROJECTS } from '@/data/content';
import '@/components/pages.css';

export const metadata: Metadata = { title: 'Booking', description: `Worldwide bookings: ${CONTACTS.bookings.agency}.` };

export default function BookingPage() {
  const b = CONTACTS.bookings;
  return (
    <>
      <main id="main" className="page">
        <PageHead n="08" kicker={b.title} title="Booking" aside={b.agency} />
        <section className="section">
          <a className="contact-xl" href={`mailto:${b.email}`}>{b.email}</a>
          <div className="offices mono dim">{b.offices.map((o) => <span key={o}>{o}</span>)}</div>
          <p style={{ marginTop: 32 }}><a className="link mono" href={b.agencyUrl} target="_blank" rel="noreferrer">{b.agency} ↗</a></p>
        </section>
        <section className="section split">
          <div>
            <p className="section__label mono dim">Formats</p>
            <div className="rows">
              {LIVE_PROJECTS.filter((l) => ['live-2', 'horizons', 'ottagon'].includes(l.id)).map((l) => (
                <div key={l.id} className="tour-row" style={{ gridTemplateColumns: '1fr 2fr' }}><span className="tour-row__city">{l.name}</span><span className="small dim">{l.summary}</span></div>
              ))}
            </div>
          </div>
          <div>
            <p className="section__label mono dim">Management</p>
            <a className="link lead" href={`mailto:${CONTACTS.management.email}`}>{CONTACTS.management.email}</a>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
