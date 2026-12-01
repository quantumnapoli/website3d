import type { Metadata, Viewport } from 'next';
import { Fraunces, Instrument_Sans } from 'next/font/google';
import '../styles/globals.css';
import Loader from '@/components/Loader';
import Fx from '@/components/Fx';
import Sound from '@/components/Sound';

const fraunces = Fraunces({ subsets: ['latin', 'latin-ext'], axes: ['SOFT', 'WONK', 'opsz'], style: ['normal', 'italic'], variable: '--font-serif', display: 'swap' });
const instrument = Instrument_Sans({ subsets: ['latin', 'latin-ext'], axes: ['wdth'], variable: '--font-sans', display: 'swap' });

const site = 'https://brascafe-coffee-concept.netlify.app';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: 'BrasCafè · Dalla natura all’espresso — concept dimostrativo',
  description:
    'Concept dimostrativo indipendente per BrasCafè, torrefazione familiare di Napoli dal 1936: il viaggio del caffè dalla pianta alla tazzina, distinto da ciò che BrasCafè fa e documenta davvero. Catalogo reale, caffè per ufficio, private label.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'BrasCafè · From Nature to Espresso',
    description: 'Dalla pianta alla tazzina: la filiera del caffè e la torrefazione BrasCafè a Napoli. Concept dimostrativo non ufficiale.',
    images: [{ url: '/portfolio/cover.jpg', width: 900, height: 1125 }],
    locale: 'it_IT',
    type: 'website',
  },
  icons: { icon: '/brand/logo-square.png' },
};

export const viewport: Viewport = { themeColor: '#1d2a20', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${fraunces.variable} ${instrument.variable}`} data-intro="loading" suppressHydrationWarning>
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
