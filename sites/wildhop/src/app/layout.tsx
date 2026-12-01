import type { Metadata, Viewport } from 'next';
import '@fontsource/big-shoulders-display/latin-900';
import '@fontsource-variable/archivo/wdth';
import './globals.css';

export const metadata: Metadata = {
  title: 'WILD HOP — Break the ordinary.',
  description:
    'Hero experience 3D guidata dallo scroll per WILD HOP, birrificio artigianale immaginario. Demo: tutto è generato da codice.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#101010',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
