import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/manrope';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './globals.css';
import '@/components/shell.css';
import { Header } from '@/components/Header';
import { Shell } from '@/components/Shell';
import { PageMotion } from '@/components/PageMotion';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.giuseppeottaviani.com'),
  title: { default: 'Giuseppe Ottaviani — The Sound Architect', template: '%s — Giuseppe Ottaviani' },
  description: 'Giuseppe Ottaviani — DJ, producer, live act. OTTAGON, Live 2.0, Horizons. Beyond the music. Inside the experience.',
  icons: { icon: '/assets/official/go-logo-outlines.png' },
  openGraph: { images: ['/assets/official/ottagon-dreamstate-full.webp'] },
};

export const viewport: Viewport = { themeColor: '#08090B', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Shell />
        <Header />
        {children}
        <PageMotion />
      </body>
    </html>
  );
}
