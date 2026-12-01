import type { Metadata, Viewport } from 'next';
import { Bodoni_Moda, Newsreader, IBM_Plex_Mono } from 'next/font/google';
import '../styles/globals.css';
import Loader from '@/components/Loader';
import Fx from '@/components/Fx';
import Sound from '@/components/Sound';

const display = Bodoni_Moda({ subsets: ['latin'], weight: ['400', '500'], style: ['normal', 'italic'], variable: '--f-display', display: 'swap' });
const text = Newsreader({ subsets: ['latin'], weight: ['400', '500'], style: ['normal', 'italic'], variable: '--f-text', display: 'swap' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400'], variable: '--f-mono', display: 'swap' });

const site = 'https://kenon-coffee-concept.netlify.app';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: 'Kenon · The Time Machine — concept cinematografico (non ufficiale)',
  description:
    'Un viaggio nel tempo dentro la torrefazione napoletana Caffè Kenon, dal Bar Vinicolo del 1892 alle miscele di oggi. Concept dimostrativo indipendente del Coffee Cinematic Experience Lab.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Kenon · The Time Machine',
    description: 'Dal 1892 a oggi: la storia verificata di Caffè Kenon raccontata come una macchina del tempo. Concept non ufficiale.',
    url: site,
    type: 'website',
    locale: 'it_IT',
    images: [{ url: '/portfolio/cover.webp', width: 900, height: 1125, alt: 'Kenon · The Time Machine' }],
  },
  icons: { icon: '/media/favicon.png' },
};

export const viewport: Viewport = { themeColor: '#0b0a08', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${display.variable} ${text.variable} ${mono.variable}`} data-intro="loading" suppressHydrationWarning>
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
