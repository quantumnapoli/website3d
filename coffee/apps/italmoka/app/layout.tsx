import type { Metadata, Viewport } from 'next';
import { Bodoni_Moda, Hanken_Grotesk } from 'next/font/google';
import '../styles/globals.css';
import '../styles/loader.css';
import Loader from '@/components/Loader';
import Fx from '@/components/Fx';
import Sound from '@/components/Sound';

const display = Bodoni_Moda({
  subsets: ['latin'],
  weight: ['400', '500'],
  style: ['normal', 'italic'],
  variable: '--f-display',
  display: 'swap',
});
const sans = Hanken_Grotesk({ subsets: ['latin'], weight: ['300', '400', '500', '600'], variable: '--f-sans', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://italmoka-coffee-concept.netlify.app'),
  title: 'Italmoka — Born from Fire · Caffè napoletano tostato a legna (concept)',
  description:
    'Concept cinematico indipendente per Italmoka, torrefazione napoletana che tosta il caffè a legna: la scintilla, le braci, la legna spaccata, le miscele bar e i formati per casa. Non è il sito ufficiale.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Italmoka — Born from Fire',
    description: 'Caffè napoletano tostato a legna. Un concept cinematico dimostrativo, non ufficiale.',
    images: ['/portfolio/cover.webp'],
    type: 'website',
    locale: 'it_IT',
  },
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = { themeColor: '#070504', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${display.variable} ${sans.variable}`} data-intro="loading" suppressHydrationWarning>
      <body>
        <noscript><style>{'[data-preloader]{display:none!important}'}</style></noscript>
        <Loader />
        <a className="skip" href="#legna">
          Salta al contenuto
        </a>
        {children}
        <Fx />
        <Sound />
      </body>
    </html>
  );
}
