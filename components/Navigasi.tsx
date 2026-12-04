'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BASE_PATH } from '@/lib/api';

const MENU = [
  { href: '/', label: 'Peta', ikon: <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14" /> },
  { href: '/insight/', label: 'Insight', ikon: <path d="M4 20V11m6 9V5m6 15v-7m-14 7h20" /> },
  { href: '/cek/', label: 'Cek titik baru', ikon: <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v3h16v-3" /> },
  { href: '/tentang/', label: 'Tentang', ikon: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-11v6m0-9.5v.5" /> },
];
type Tawaran = Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> };

export default function Navigasi() {
  const path = usePathname();
  const [tawaran, setTawaran] = useState<Tawaran | null>(null);
  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register(`${BASE_PATH}/sw.js`).catch(() => {});
    const t = (e: Event) => { e.preventDefault(); setTawaran(e as Tawaran); };
    window.addEventListener('beforeinstallprompt', t);
    return () => window.removeEventListener('beforeinstallprompt', t);
  }, []);
  return (
    <header className="bilah">
      <Link href="/" className="merek"><b>Bara</b><span>Zona risiko karhutla Kalimantan</span></Link>
      {tawaran && <button className="pasang" onClick={async () => { await tawaran.prompt(); await tawaran.userChoice; setTawaran(null); }}>Pasang aplikasi</button>}
      <nav className="menu" aria-label="Menu utama">
        {MENU.map(m => (
          <Link key={m.href} href={m.href} aria-current={path === m.href || path === m.href.replace(/\/$/, '') ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{m.ikon}</svg><span>{m.label}</span>
          </Link>
        ))}
      </nav>
    </header>
  );
}
