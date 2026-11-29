import type { Metadata, Viewport } from 'next';
import { Archivo, IBM_Plex_Mono } from 'next/font/google';
import '../styles/globals.css';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--f-sans', display: 'swap' });
const plex = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--f-mono', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://caffeaco-coffee-concept.netlify.app'),
  title: 'Caffè ACO — The Coffee Voyage · concept dimostrativo',
  description:
    'The Coffee Voyage: un viaggio cinematografico dal porto di Genova dei ricordi di Nino fino alla tazzina. Concept indipendente per Caffè ACO, torrefazione artigianale di Ovada dal 1983.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Caffè ACO — The Coffee Voyage',
    description: 'Concept cinematografico indipendente per la torrefazione artigianale Caffè ACO di Ovada.',
    images: [{ url: '/portfolio/cover.webp', width: 900, height: 1125 }],
    locale: 'it_IT',
    type: 'website',
  },
  icons: { icon: '/media/logo-aco.webp' },
};

export const viewport: Viewport = { themeColor: '#0f1a21', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${archivo.variable} ${plex.variable}`}>
      <body>{children}</body>
    </html>
  );
}
