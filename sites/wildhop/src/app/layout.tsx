import type { Metadata, Viewport } from 'next';
import '@fontsource/big-shoulders-display/latin-900';
import '@fontsource-variable/archivo/wdth';
import './globals.css';
import './site.css';
import './sheet.css';
import './spin.css';

export const metadata: Metadata = {
  title: 'WILD HOP — Four beers. No filler.',
  description:
    'Wild Hop Brewing Co.: four core beers, one can size. Haze, Blaze, Pine and Dusk. Concept demo of a fictional craft brewery, built entirely in code.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#F5F5F0',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
