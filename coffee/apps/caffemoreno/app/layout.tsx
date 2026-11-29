import type { Metadata, Viewport } from 'next';
import { Anton, Archivo } from 'next/font/google';
import '../styles/globals.css';
import Loader from '@/components/Loader';

const display = Anton({ weight: '400', subsets: ['latin'], display: 'block', variable: '--font-display' });
const sans = Archivo({ subsets: ['latin'], display: 'swap', variable: '--font-sans', axes: ['wdth'] });

export const metadata: Metadata = {
  metadataBase: new URL('https://caffemoreno-coffee-concept.netlify.app'),
  title: 'Caffè Moreno — Napoli Energy · concept cinematico',
  description:
    'Concept dimostrativo indipendente per Caffè Moreno: dall’energia di una goccia di espresso al Vesuvio, la storia della torrefazione napoletana di Casoria, le miscele reali e lo shop ufficiale.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Caffè Moreno — Napoli Energy',
    description: 'Concept cinematico indipendente: il vero espresso napoletano raccontato attraverso il movimento del caffè.',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'La latta Top Espresso di Caffè Moreno in un vortice di espresso (CGI)' }],
    locale: 'it_IT',
    type: 'website',
  },
  icons: { icon: '/brand/favicon.png' },
};

export const viewport: Viewport = { themeColor: '#07070c', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${display.variable} ${sans.variable}`} data-intro="loading" suppressHydrationWarning>
      <body>
        {/* senza JavaScript il loading non deve coprire la pagina (niente <head> nel layout: Netlify vi inietta commenti e romperebbe l'hydration) */}
        <noscript><style>{'[data-preloader]{display:none!important}'}</style></noscript>
        {children}
        {/* dopo i figli: il loading legge la sequenza della hero già montata (progresso reale) */}
        <Loader />
      </body>
    </html>
  );
}
