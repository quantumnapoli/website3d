import type { Metadata, Viewport } from 'next';
import { Instrument_Serif, Barlow } from 'next/font/google';
import './globals.css';
import Loader from '@/components/Loader';
import Fx from '@/components/Fx';
import Sound from '@/components/Sound';

const serif = Instrument_Serif({ weight: '400', style: ['normal', 'italic'], subsets: ['latin'], variable: '--font-serif', display: 'swap' });
const sans = Barlow({ weight: ['400', '500'], subsets: ['latin'], variable: '--font-sans', display: 'swap' });

const SITE = 'https://caffeopera-coffee-concept.netlify.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: 'Caffè OPERA — The Art of Coffee · concept dimostrativo',
  description:
    'Caffè OPERA come una galleria d’arte contemporanea: una scultura liquida di espresso, le miscele Leonardo, Raffaello, Michelangelo, Donatello e la Monorigine India, il catalogo reale e lo shop ufficiale. Concept dimostrativo indipendente.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Caffè OPERA — The Art of Coffee',
    description: 'Una galleria digitale in otto sale per la torrefazione artigianale Caffè OPERA. Concept dimostrativo non ufficiale.',
    url: SITE,
    siteName: 'Coffee Cinematic Experience Lab',
    locale: 'it_IT',
    type: 'website',
    images: [{ url: '/portfolio/cover.webp', width: 900, height: 1125, alt: 'Caffè OPERA — scultura liquida di espresso in una sala di galleria (CGI)' }],
  },
  icons: { icon: '/media/logo-opera.png' },
};

export const viewport: Viewport = { themeColor: '#f3f1ec', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${serif.variable} ${sans.variable}`} data-intro="loading" suppressHydrationWarning>
      <body>
        <noscript><style>{'[data-preloader]{display:none!important}'}</style></noscript>
        <Loader />
        {children}
        <Fx />
        <Sound />
      </body>
    </html>
  );
}
