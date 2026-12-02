import type { Metadata, Viewport } from 'next';
import { Abril_Fatface, Bodoni_Moda, Archivo } from 'next/font/google';
import '../styles/globals.css';
import Loader from '@/components/Loader';
import Fx from '@/components/Fx';
import Sound from '@/components/Sound';

// Abril Fatface è il display in uso sul sito ufficiale Pericaff (didone da locandina).
const display = Abril_Fatface({ weight: '400', subsets: ['latin'], variable: '--f-display', display: 'swap' });
// Bodoni Moda: corsivo da intertitolo del cinema muto/d'autore.
const serif = Bodoni_Moda({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--f-serif', display: 'swap' });
// Archivo (asse wdth): sans da titoli di coda, condensato per numeri di scena e ciak.
const sans = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--f-sans', display: 'swap' });

const SITE = 'https://pericaff-coffee-concept.netlify.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: 'Pericaff — Coffee & Cinema · concept dimostrativo',
  description:
    'Pericaff, torrefazione romana da oltre 60 anni: un concept digitale in nove scene, in bianco e nero da film d’autore, con le miscele, le monorigini Altogradimento e i canali reali per bar e casa. Concept indipendente non ufficiale.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Pericaff — Coffee & Cinema',
    description: 'Un film d’autore in nove scene sul caffè Pericaff. Concept dimostrativo indipendente.',
    images: [{ url: '/portfolio/cover.webp', width: 900, height: 1125 }],
    locale: 'it_IT',
    type: 'website',
  },
  icons: { icon: '/media/logo-pericaff.png' },
};

export const viewport: Viewport = { themeColor: '#0b0a09', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${display.variable} ${serif.variable} ${sans.variable}`} data-intro="loading" suppressHydrationWarning>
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
