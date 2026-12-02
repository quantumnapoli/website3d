import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Courier_Prime } from 'next/font/google';
import '../styles/globals.css';
import Loader from '@/components/Loader';
import Fx from '@/components/Fx';
import Sound from '@/components/Sound';

// Bricolage Grotesque (titoli e testo) + Courier Prime (carattere da macchina da scrivere del diario di bordo):
// coppia scelta per non ripetere la tipografia degli altri nove siti del Lab.
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], axes: ['wdth', 'opsz'], variable: '--f-sans', display: 'swap' });
const courier = Courier_Prime({ subsets: ['latin'], weight: ['400', '700'], variable: '--f-mono', display: 'swap' });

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
    <html lang="it" className={`${bricolage.variable} ${courier.variable}`} data-intro="loading" suppressHydrationWarning>
      <body>
        {/* senza JavaScript il loading non deve coprire la pagina (niente <head> dichiarato qui: Netlify vi inietta un commento e React non idraterebbe) */}
        <noscript><style>{'[data-preloader]{display:none!important}'}</style></noscript>
        {/* loading «carta nautica»: renderizzato dal server, visibile al primo paint */}
        <Loader />
        {children}
        <Fx />
        <Sound />
      </body>
    </html>
  );
}
