'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { MENU, NAV, SOCIALS, CONTACTS } from '@/data/content';
import { startScroll, stopScroll } from '@/lib/scroll';
import { audio } from '@/audio/AudioEngine';
import { bus } from '@/lib/bus';

/** Official logo, three words and a menu: no heavy navbar. */
export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const first = panel.current?.querySelector<HTMLElement>('a, button');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); opener.current?.focus(); }
      if (e.key === 'Tab' && panel.current) {
        const items = [...panel.current.querySelectorAll<HTMLElement>('a, button')];
        const i = items.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
        else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    stopScroll();
    audio?.sfx.sweep(true);
    return () => { document.removeEventListener('keydown', onKey); if (bus.entered) startScroll(); audio?.sfx.sweep(false); };
  }, [open]);

  return (
    <>
      <header className="header">
        <Link href="/" className="header__logo" aria-label="Giuseppe Ottaviani — home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/official/go-logo-outlines.png" alt="Giuseppe Ottaviani" width={640} height={230} />
        </Link>
        <nav className="header__nav" aria-label="Primary">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={path === n.href ? 'page' : undefined}>{n.label}</Link>
          ))}
        </nav>
        <button ref={opener} className="header__menu" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(true)}>
          Menu <span className="header__burger" aria-hidden />
        </button>
      </header>
      <div id="site-menu" ref={panel} className="menu" data-open={open} role="dialog" aria-modal="true" aria-label="Menu" aria-hidden={!open}>
        <div className="menu__top">
          <Link href="/" className="header__logo" aria-label="Home" tabIndex={open ? 0 : -1}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/official/go-logo-outlines.png" alt="Giuseppe Ottaviani" width={640} height={230} />
          </Link>
          <button className="header__menu" onClick={() => { setOpen(false); opener.current?.focus(); }} tabIndex={open ? 0 : -1}>Close</button>
        </div>
        <ul className="menu__list">
          {MENU.map((m) => (
            <li key={m.href}>
              <Link href={m.href} tabIndex={open ? 0 : -1} aria-current={path === m.href ? 'page' : undefined}><span>{m.n}</span>{m.label}</Link>
            </li>
          ))}
        </ul>
        <div className="menu__foot mono">
          <a className="link" href={`mailto:${CONTACTS.bookings.email}`} tabIndex={open ? 0 : -1}>Bookings · {CONTACTS.bookings.email}</a>
          <a className="link" href={`mailto:${CONTACTS.management.email}`} tabIndex={open ? 0 : -1}>Management · {CONTACTS.management.email}</a>
          {SOCIALS.slice(0, 5).map((s) => (
            <a key={s.href} className="link dim" href={s.href} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>{s.label}</a>
          ))}
        </div>
      </div>
    </>
  );
}
