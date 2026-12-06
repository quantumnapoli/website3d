import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { Footer } from '@/components/Footer';
import { CONTACTS } from '@/data/content';
import '@/components/pages.css';

export const metadata: Metadata = { title: 'Management' };

export default function ManagementPage() {
  return (
    <>
      <main id="main" className="page">
        <PageHead n="09" kicker="Management" title="Management" aside="Artist management" />
        <section className="section">
          <a className="contact-xl" href={`mailto:${CONTACTS.management.email}`}>{CONTACTS.management.email}</a>
        </section>
        <section className="section split">
          <div>
            <p className="section__label mono dim">Bookings</p>
            <a className="link lead" href={`mailto:${CONTACTS.bookings.email}`}>{CONTACTS.bookings.email}</a>
            <p className="small dim" style={{ marginTop: 8 }}>{CONTACTS.bookings.agency}</p>
          </div>
          <div>
            <p className="section__label mono dim">Masterclass</p>
            <a className="link lead" href={`mailto:${CONTACTS.masterclass.email}`}>{CONTACTS.masterclass.email}</a>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
