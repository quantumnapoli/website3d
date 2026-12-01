import type { Metadata, Viewport } from 'next';
import { Geist, Cormorant, Geist_Mono } from 'next/font/google';
import '../styles/globals.css';
import Loader from '@/components/Loader';
import Fx from '@/components/Fx';
import Sound from '@/components/Sound';

const display = Geist({ subsets: ['latin'], weight: 'variable', variable: '--f-display', display: 'swap' });
const serif = Cormorant({ subsets: ['latin'], weight: ['400', '500', '600'], style: ['normal', 'italic'], variable: '--f-serif', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--f-mono', display: 'swap' });

const SITE = 'https://caffen-coffee-concept.netlify.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: 'Caffen — The Architecture of Aroma · concept',
  description:
    'Concept dimostrativo per Caffen, torrefazione napoletana dal 1955: il pacchetto Linea Espresso Bar diventa architettura, i chicchi diventano espresso. Storia, miscele, linee e canali di vendita reali.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Caffen — The Architecture of Aroma',
    description: 'Un’esperienza cinematica sulla trasformazione della materia: dal pacchetto all’espresso. Concept indipendente.',
    images: [{ url: '/portfolio/cover.jpg', width: 900, height: 1125 }],
    locale: 'it_IT',
    type: 'website',
  },
  icons: { icon: '/media/favicon.png' },
};

export const viewport: Viewport = { themeColor: '#e6e2db', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${display.variable} ${serif.variable} ${mono.variable}`} data-intro="loading" suppressHydrationWarning>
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
