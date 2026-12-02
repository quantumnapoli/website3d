import type { Metadata, Viewport } from 'next';
import '@fontsource/big-shoulders-display/latin-900';
import '@fontsource-variable/archivo/wdth';
import './globals.css';

export const metadata: Metadata = {
  title: 'WILD HOP — The Core Four',
  description:
    'Quattro lattine, quattro colori: la collezione Core Four di WILD HOP, birrificio artigianale immaginario. Demo 3D guidata dallo scroll, tutto generato da codice.',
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
