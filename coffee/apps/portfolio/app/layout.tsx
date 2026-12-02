import type { Metadata, Viewport } from 'next';
import { Instrument_Serif, Inter_Tight } from 'next/font/google';
import './globals.css';
import Fx from '@/components/Fx';
import Sound from '@/components/Sound';

const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--f-serif', display: 'swap' });
const sans = Inter_Tight({ subsets: ['latin'], weight: ['300', '400', '500', '600'], variable: '--f-sans', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://coffee-cinematic-lab.netlify.app'),
  title: 'Coffee Cinematic Experience Lab — dieci torrefazioni, dieci regie',
  description:
    'Portfolio di dieci esperienze web cinematiche dedicate a torrefazioni italiane: video CGI sincronizzati allo scroll, design system indipendenti, cataloghi autentici. Concept dimostrativi non ufficiali.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Coffee Cinematic Experience Lab',
    description: 'Dieci torrefazioni italiane, dieci regie cinematiche. Concept dimostrativi indipendenti.',
    images: ['/og.jpg'],
    type: 'website',
    locale: 'it_IT',
  },
};

export const viewport: Viewport = { themeColor: '#0f0d0b', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${serif.variable} ${sans.variable}`} data-intro="loading" suppressHydrationWarning>
      <body>
        {/* senza JavaScript il loading non deve coprire il sito. Nel body e non nell'head: Netlify inietta un commento
            nell'<head> e un <head> dichiarato nel layout non si idrata più (errore React 418) */}
        <noscript><style>{'[data-preloader]{display:none!important}'}</style></noscript>
        <a className="skip" href="#index">Vai all&apos;indice dei progetti</a>
        {children}
        <Fx />
        <Sound />
      </body>
    </html>
  );
}
