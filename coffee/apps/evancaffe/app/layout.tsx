import type { Metadata, Viewport } from 'next';
import { Archivo, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import Loader from '@/components/Loader';
import Fx from '@/components/Fx';
import Sound from '@/components/Sound';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--f-sans', display: 'swap' });
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--f-mono', display: 'swap' });

const description =
  'Evan Caffè, torrefazione artigianale romagnola a Ravenna dal 1995: miscele in grani e macinate, cialde in carta filtro compostabile, capsule compatibili. Concept cinematografico “The Coffee Machine”.';

export const metadata: Metadata = {
  metadataBase: new URL('https://evancaffe-coffee-concept.netlify.app'),
  title: 'Evan Caffè — The Coffee Machine · concept dimostrativo',
  description,
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Evan Caffè — The Coffee Machine',
    description,
    type: 'website',
    locale: 'it_IT',
    images: [{ url: '/portfolio/cover.jpg', width: 900, height: 1125, alt: 'Evan Caffè — The Coffee Machine, concept' }],
  },
  icons: { icon: '/media/logo-evan.png' },
};

export const viewport: Viewport = { themeColor: '#111316', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${archivo.variable} ${plexMono.variable}`} data-intro="loading" suppressHydrationWarning>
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
