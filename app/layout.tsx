import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/bricolage-grotesque/wdth.css';
import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/500.css';
import '@fontsource/instrument-sans/600.css';
import './globals.css';
import Navigasi from '@/components/Navigasi';
import { BASE_PATH } from '@/lib/api';

export const metadata: Metadata = {
  title: 'Bara: zona risiko karhutla Kalimantan',
  description: 'Peta zona risiko kebakaran hutan dan lahan Pulau Kalimantan dari 61.390 titik panas satelit NASA FIRMS 2024–2025.',
  manifest: `${BASE_PATH}/manifest.webmanifest`,
  icons: { icon: `${BASE_PATH}/ikon/ikon-192.png`, apple: `${BASE_PATH}/ikon/ikon-180.png` },
  appleWebApp: { capable: true, title: 'Bara', statusBarStyle: 'black-translucent' },
};
export const viewport: Viewport = { themeColor: '#173f35', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <div className="kerangka">
          <Navigasi />
          <main className="isi">{children}</main>
        </div>
      </body>
    </html>
  );
}
