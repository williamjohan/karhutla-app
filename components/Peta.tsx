'use client';
import { useEffect, useRef } from 'react';
import { Map as PetaML, NavigationControl, setWorkerUrl, type StyleSpecification } from 'maplibre-gl';
import { ambilBatas, BASE_PATH } from '@/lib/api';

// Worker MapLibre disalin ke public/ saat build (lihat package.json), karena bundler tidak ikut menyalinnya.
let workerDisetel = false;

// Peta dasar vektor OpenFreeMap (gratis, tanpa API key). Bila tidak bisa dimuat, peta tetap
// tampil dengan latar polos dan batas provinsi, sehingga data risiko tetap terbaca.
const GAYA_URL = 'https://tiles.openfreemap.org/styles/positron';
const GAYA_POLOS: StyleSpecification = {
  version: 8, sources: {},
  layers: [{ id: 'latar', type: 'background', paint: { 'background-color': '#e7ebe6' } }],
};
export const BATAS_KALIMANTAN: [[number, number], [number, number]] = [[108.6, -4.3], [119.1, 4.4]];

async function pilihGaya(): Promise<StyleSpecification | string> {
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 4000);
    const r = await fetch(GAYA_URL, { signal: ctrl.signal }); clearTimeout(t);
    if (r.ok) return GAYA_URL;
  } catch { /* luring atau diblokir: pakai latar polos */ }
  return GAYA_POLOS;
}

export default function Peta({ onSiap, className }: { onSiap: (m: PetaML) => void; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const siap = useRef(onSiap); siap.current = onSiap;
  useEffect(() => {
    let peta: PetaML | null = null, batal = false;
    (async () => {
      if (!workerDisetel) { setWorkerUrl(new URL(`${BASE_PATH}/maplibre-gl-worker.mjs`, location.origin).href); workerDisetel = true; }
      const gaya = await pilihGaya();
      if (batal || !el.current) return;
      const m = new PetaML({ container: el.current, style: gaya, bounds: BATAS_KALIMANTAN, fitBoundsOptions: { padding: innerWidth <= 760 ? { top: 70, bottom: Math.round(innerHeight * 0.36), left: 12, right: 12 } : 24 },
        attributionControl: { compact: true, customAttribution: 'Titik panas: NASA FIRMS' }, maxPitch: 70 });
      peta = m;
      m.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');
      m.on('load', async () => {
        try {
          const b = await ambilBatas();
          m.addSource('batas', { type: 'geojson', data: b });
          m.addLayer({ id: 'batas-garis', type: 'line', source: 'batas', paint: { 'line-color': '#41524b', 'line-width': 0.9, 'line-opacity': 0.7 } });
        } catch { /* batas provinsi opsional */ }
        siap.current(m);
      });
    })();
    return () => { batal = true; peta?.remove(); };
  }, []);
  return <div ref={el} className={className} style={{ width: '100%', height: '100%' }} />;
}
