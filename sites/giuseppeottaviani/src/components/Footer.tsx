import Link from 'next/link';
import { CONTACTS, SOCIALS, STORE_URL } from '@/data/content';

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__grid">
        <p className="footer__big">Beyond the music.<br /><span className="dim">Inside the experience.</span></p>
        <div className="footer__col">
          <h2>{CONTACTS.bookings.title}</h2>
          <a className="link" href={`mailto:${CONTACTS.bookings.email}`}>{CONTACTS.bookings.email}</a>
          <a className="link dim" href={CONTACTS.bookings.agencyUrl} target="_blank" rel="noreferrer">{CONTACTS.bookings.agency}</a>
          <h2 style={{ marginTop: 20 }}>{CONTACTS.management.title}</h2>
          <a className="link" href={`mailto:${CONTACTS.management.email}`}>{CONTACTS.management.email}</a>
        </div>
        <div className="footer__col">
          <h2>Explore</h2>
          <Link className="link" href="/discography">Discography</Link>
          <Link className="link" href="/live">Live Projects</Link>
          <Link className="link" href="/tour">Tour</Link>
          <Link className="link" href="/studio">Sound Architecture Studio</Link>
          <Link className="link" href="/masterclass">Masterclass</Link>
          <a className="link" href={STORE_URL} target="_blank" rel="noreferrer">Official store</a>
        </div>
        <div className="footer__col">
          <h2>Follow</h2>
          {SOCIALS.map((s) => (
            <a key={s.href} className="link" href={s.href} target="_blank" rel="noreferrer">{s.label}</a>
          ))}
        </div>
      </div>
      <div className="footer__base mono dim">
        <span>© 2026 Giuseppe Ottaviani</span>
        <span>Label: <a className="link" href={CONTACTS.label.url} target="_blank" rel="noreferrer">{CONTACTS.label.name}</a></span>
        <span>The 3D instrument is an artistic reconstruction · Studio sounds are original demo material, not releases by the artist</span>
      </div>
    </footer>
  );
}
