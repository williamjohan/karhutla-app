'use client';
import type * as GeoJSON from 'geojson';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { Map as PetaML, GeoJSONSource } from 'maplibre-gl';
import { api, ambilBatas, angka, singkatProv, BASE_PATH, type Klaster } from '@/lib/api';
import { periksa, keCsv, type HasilCek } from '@/lib/cek';
import './cek.css';

const Peta = dynamic(() => import('@/components/Peta'), { ssr: false });

export default function HalamanCek() {
  const [berkas, setBerkas] = useState<File[]>([]);
  const [hasil, setHasil] = useState<HasilCek | null>(null);
  const [sumber, setSumber] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');
  const [klaster, setKlaster] = useState<Klaster[]>([]);
  const peta = useRef<PetaML | null>(null);
  const [petaSiap, setPetaSiap] = useState(false);
  const [tarik, setTarik] = useState(false);

  useEffect(() => { api.klaster().then(k => setKlaster(k.data)).catch(() => {}); }, []);

  async function jalankan(isi: { nama: string; teks: string }[], label: string) {
    setSibuk(true); setGalat('');
    try {
      const [z, k, b] = await Promise.all([api.zona(), api.klaster(), ambilBatas()]);
      setHasil(periksa(isi, z.data, z.meta.ukuran_sel_derajat, k.data, b)); setSumber(label);
    } catch (e) { setGalat((e as Error).message); setHasil(null); }
    finally { setSibuk(false); }
  }
  const dariBerkas = async (f: File[]) => jalankan(await Promise.all(f.map(async x => ({ nama: x.name, teks: await x.text() }))), f.map(x => x.name).join(', '));
  const dariContoh = async () => {
    const t = await fetch(`${BASE_PATH}/contoh-firms-7hari.csv`).then(r => r.text());
    jalankan([{ nama: 'contoh', teks: t }], 'Contoh arsip FIRMS 25–31 Agustus 2025');
  };

  const warna = Object.fromEntries(klaster.map(k => [k.nama, k.warna]));
  useEffect(() => {
    const m = peta.current; if (!m || !petaSiap || !hasil) return;
    const fc: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: hasil.titik.slice().reverse().map(t => ({
      type: 'Feature', properties: { w: t.risiko === 'Belum dipetakan' ? '#17201d' : (warna[t.klaster] ?? '#888'), frp: t.frp },
      geometry: { type: 'Point', coordinates: [t.lon, t.lat] } })) };
    const src = m.getSource('titik') as GeoJSONSource | undefined;
    if (src) src.setData(fc);
    else {
      m.addSource('titik', { type: 'geojson', data: fc });
      m.addLayer({ id: 'titik', type: 'circle', source: 'titik', paint: {
        'circle-color': ['get', 'w'], 'circle-radius': ['interpolate', ['linear'], ['get', 'frp'], 0, 3.5, 50, 6, 300, 10],
        'circle-stroke-color': '#fff', 'circle-stroke-width': 1 } });
    }
    if (hasil.titik.length) {
      const lon = hasil.titik.map(t => t.lon), lat = hasil.titik.map(t => t.lat);
      m.fitBounds([[Math.min(...lon), Math.min(...lat)], [Math.max(...lon), Math.max(...lat)]], { padding: 40, maxZoom: 10, duration: 800 });
    }
  }, [hasil, petaSiap]); // eslint-disable-line react-hooks/exhaustive-deps

  const n = (r: string) => hasil?.titik.filter(t => t.risiko === r).length ?? 0;
  const unduh = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([keCsv(hasil!.titik)], { type: 'text/csv' }));
    a.download = 'titik-panas-dengan-zona-risiko.csv'; a.click();
  };

  return (
    <div className="halaman"><div className="lebar">
      <header className="judul-halaman">
        <h1>Titik panas hari ini jatuh di zona apa?</h1>
        <p>Unggah file titik panas terbaru dari NASA FIRMS. Setiap titik dibersihkan dengan aturan yang sama seperti analisis utama, lalu ditandai zona risikonya. File diproses di perangkat ini dan tidak dikirim ke mana pun.</p>
      </header>

      <section className="blok unggah">
        <div>
          <h2>Ambil file dari FIRMS</h2>
          <ol className="langkah">
            <li>Buka <a href="https://firms.modaps.eosdis.nasa.gov/active_fire/" target="_blank" rel="noopener">halaman Active Fire Data NASA FIRMS</a>.</li>
            <li>Pada bagian VIIRS NOAA-20, baris South East Asia, unduh file CSV untuk 24 jam atau 7 hari terakhir.</li>
            <li>Taruh file itu di kotak sebelah.</li>
          </ol>
        </div>
        <div>
          <label className={`zona-tarik ${tarik ? 'aktif' : ''}`}
            onDragOver={e => { e.preventDefault(); setTarik(true); }} onDragLeave={() => setTarik(false)}
            onDrop={e => { e.preventDefault(); setTarik(false); const f = [...e.dataTransfer.files].filter(x => x.name.endsWith('.csv')); setBerkas(f); if (f.length) dariBerkas(f); }}>
            <input type="file" accept=".csv" multiple className="sr" onChange={e => { const f = [...(e.target.files ?? [])]; setBerkas(f); if (f.length) dariBerkas(f); }} />
            <b>{berkas.length ? berkas.map(f => f.name).join(', ') : 'Tarik file CSV ke sini'}</b>
            <span>atau ketuk untuk memilih file</span>
          </label>
          <button className="tombol garis" onClick={dariContoh} disabled={sibuk}>Coba dengan contoh data</button>
          <p className="redup kecil">Contoh data adalah arsip FIRMS 25–31 Agustus 2025. Data ini ikut membentuk model, jadi hanya untuk memperagakan alurnya.</p>
        </div>
      </section>

      {galat && <p className="pesan">{galat}</p>}
      {sibuk && <p className="redup">Memeriksa titik panas…</p>}

      {hasil && (
        <section className="blok">
          <h2>Hasil pemeriksaan</h2>
          <p className="redup">{sumber}</p>
          {hasil.titik.length ? <>
            <div className="ringkas-cek">
              <div className="utama"><b>{angka(n('Tinggi'))}</b><span>titik di zona risiko tinggi</span></div>
              <div><b>{angka(n('Sedang'))}</b><span>di zona risiko sedang</span></div>
              <div><b>{angka(n('Rendah'))}</b><span>di zona risiko rendah</span></div>
              <div><b>{angka(n('Belum dipetakan'))}</b><span>di lokasi tanpa riwayat</span></div>
            </div>
            <p className="kecil redup">Dari {angka(hasil.titik.length)} titik panas di daratan Kalimantan.{n('Bukan karhutla') ? ` ${angka(n('Bukan karhutla'))} titik jatuh di sel sumber panas tetap, kemungkinan bukan kebakaran lahan.` : ''}</p>
          </> : <p className="pesan">Tidak ada titik panas yang lolos pemeriksaan di daratan Pulau Kalimantan pada file ini.</p>}
          <div className="peta-cek"><Peta onSiap={m => { peta.current = m; setPetaSiap(true); }} /></div>
          <details className="jejak"><summary>Lihat tahap pembersihan</summary>
            <table className="tabel"><tbody>{hasil.tahap.map(([a, b]) => <tr key={a}><td>{a}</td><td className="angka">{angka(b)}</td></tr>)}</tbody></table>
          </details>
          {hasil.titik.length > 0 && <>
            <div className="kepala-daftar"><h3>Titik yang perlu ditangani lebih dulu</h3><button className="tombol" onClick={unduh}>Unduh semua titik (CSV)</button></div>
            <div className="geser"><table className="tabel">
              <thead><tr><th>Waktu (UTC)</th><th>Provinsi</th><th>Zona</th><th className="angka">Kekuatan (MW)</th><th>Penanganan</th></tr></thead>
              <tbody>{hasil.titik.slice(0, 40).map((t, i) => (
                <tr key={i}><td>{t.tanggal} {t.jam_utc}</td><td>{singkatProv(t.provinsi)}</td>
                  <td><span className="kotak" style={{ background: t.risiko === 'Belum dipetakan' ? '#17201d' : warna[t.klaster] }} /> {t.klaster}</td>
                  <td className="angka">{angka(t.frp, 1)}</td><td className="tangani-sel">{t.penanganan}</td></tr>
              ))}</tbody>
            </table></div>
            {hasil.titik.length > 40 && <p className="redup kecil">Menampilkan 40 dari {angka(hasil.titik.length)} titik. Unduh CSV untuk daftar lengkap.</p>}
          </>}
        </section>
      )}
    </div></div>
  );
}
