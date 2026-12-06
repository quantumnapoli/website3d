import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { Footer } from '@/components/Footer';
import { CONTACTS, STAGES, TOUR, TOUR_SOURCE, isPast } from '@/data/content';
import '@/components/pages.css';

export const metadata: Metadata = { title: 'Tour', description: 'Tour dates of Giuseppe Ottaviani. Upcoming dates on Bandsintown.' };

const fmt = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

export default function TourPage() {
  const upcoming = TOUR.filter((t) => !isPast(t.date));
  return (
    <>
      <main id="main" className="page">
        <PageHead n="05" kicker="Tour" title="On the road" aside="Updated from official sources" />
        <section className="section">
          <div className="callout">
            <h2>{upcoming.length ? `${upcoming.length} upcoming dates` : 'Next dates'}</h2>
            <div>
              <p className="small dim">Confirmed dates and tickets are published by the artist on Bandsintown. Follow to be notified when a new date is announced near you.</p>
              <a className="btn" href={TOUR_SOURCE.upcoming} target="_blank" rel="noreferrer">Upcoming dates & tickets <span className="arrow" aria-hidden>↗</span></a>
            </div>
          </div>
        </section>
        <section className="section">
          <p className="section__label mono dim">Autumn 2026 · {TOUR_SOURCE.label}</p>
          <div className="rows">
            {TOUR.map((t) => (
              <div key={t.date} className="tour-row" data-past={isPast(t.date)}>
                <span className="mono">{fmt(t.date)}</span>
                <span className="tour-row__city">{t.city}</span>
                <span className="small">{t.event} · {t.country}</span>
                <span className="mono-s dim">{isPast(t.date) ? 'Played' : 'Upcoming'}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="section">
          <p className="section__label mono dim">Stages documented on the official channel</p>
          <div className="rows">
            {STAGES.map((s) => (
              <div key={s.place} className="tour-row"><span className="mono dim">—</span><span className="tour-row__city">{s.place}</span><span className="small dim">{s.note}</span><span /></div>
            ))}
          </div>
          <p className="small dim" style={{ marginTop: 40 }}>Promoters: <a className="link" href={`mailto:${CONTACTS.bookings.email}`}>{CONTACTS.bookings.email}</a> · {CONTACTS.bookings.agency}</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
