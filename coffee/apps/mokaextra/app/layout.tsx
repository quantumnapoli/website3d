import type { Metadata, Viewport } from 'next';
import { Bodoni_Moda, Montserrat } from 'next/font/google';
import '../styles/globals.css';
import Loader from '@/components/Loader';
import Fx from '@/components/Fx';
import Sound from '@/components/Sound';

const display = Bodoni_Moda({ subsets: ['latin'], style: ['normal', 'italic'], weight: ['400', '500', '600'], variable: '--f-display', display: 'swap' });
const sans = Montserrat({ subsets: ['latin'], weight: ['300', '400', '500'], variable: '--f-sans', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://mokaextra-coffee-concept.netlify.app'),
  title: 'Moka Extra — The Velvet Experience · concept',
  description:
    "Concept dimostrativo per Torrefazione Moka Extra, Arezzo dal 1983: un'esperienza editoriale in velluto tra la miscela Velvet, la collezione di caffè in grani e macinato e il rito della coffee experience.",
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Moka Extra — The Velvet Experience',
    description: 'Concept cinematografico indipendente per la Torrefazione Moka Extra di Arezzo.',
    images: [{ url: '/portfolio/cover.webp', width: 900, height: 1125 }],
    locale: 'it_IT',
    type: 'website',
  },
  icons: { icon: '/media/logo.webp' },
};

export const viewport: Viewport = { themeColor: '#1c0b0e', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${display.variable} ${sans.variable}`} data-intro="loading" suppressHydrationWarning>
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
