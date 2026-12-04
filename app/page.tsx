'use client';
import type * as GeoJSON from 'geojson';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Map as PetaML, MapLayerMouseEvent } from 'maplibre-gl';
import { api, angka, singkatProv, URUT_RISIKO, type Klaster, type Ringkasan, type Risiko, type Sel } from '@/lib/api';
import './peta.css';

const Peta = dynamic(() => import('@/components/Peta'), { ssr: false, loading: () => <div className="peta-muat">Menyiapkan peta…</div> });

function geojsonSel(data: Sel[], ukuran: number): GeoJSON.FeatureCollection {
  const h = ukuran / 2;
  return { type: 'FeatureCollection', features: data.map(s => ({
    type: 'Feature', id: s.id_sel,
    properties: { id: s.id_sel, klaster: s.klaster, risiko: s.risiko, provinsi: s.provinsi, titik: s.titik_total },
    geometry: { type: 'Polygon', coordinates: [[[s.lon - h, s.lat - h], [s.lon + h, s.lat - h], [s.lon + h, s.lat + h], [s.lon - h, s.lat + h], [s.lon - h, s.lat - h]]] },
  })) };
}

export default function HalamanPeta() {
  const [zona, setZona] = useState<Sel[] | null>(null);
  const [ukuran, setUkuran] = useState(0.05);
  const [klaster, setKlaster] = useState<Klaster[]>([]);
  const [ring, setRing] = useState<Ringkasan | null>(null);
  const [galat, setGalat] = useState('');
  const [risiko, setRisiko] = useState<Set<Risiko>>(new Set(['Tinggi', 'Sedang', 'Rendah']));
  const [prov, setProv] = useState('semua');
  const [pilih, setPilih] = useState<Sel | null>(null);
  const [relief, setRelief] = useState(false);
  const [lembar, setLembar] = useState(false);
  const peta = useRef<PetaML | null>(null);
  const [petaSiap, setPetaSiap] = useState(false);

  useEffect(() => {
    Promise.all([api.zona(), api.klaster(), api.ringkasan()])
      .then(([z, k, r]) => { setZona(z.data); setUkuran(z.meta.ukuran_sel_derajat); setKlaster(k.data); setRing(r); })
      .catch(e => setGalat(`Data zona risiko belum bisa dimuat (${e.message}). Periksa koneksi lalu muat ulang halaman.`));
  }, []);

  const warna = useMemo(() => Object.fromEntries(klaster.map(k => [k.nama, k.warna])), [klaster]);
  const infoKlaster = useMemo(() => Object.fromEntries(klaster.map(k => [k.nama, k])), [klaster]);
  const byId = useMemo(() => new Map((zona ?? []).map(s => [s.id_sel, s])), [zona]);
  const provinsi = useMemo(() => [...new Set((zona ?? []).map(s => s.provinsi))].sort(), [zona]);
  const lolos = useCallback((s: Sel) => risiko.has(s.risiko) && (prov === 'semua' || s.provinsi === prov), [risiko, prov]);
  const hitung = (r: Risiko) => (zona ?? []).filter(s => s.risiko === r && (prov === 'semua' || s.provinsi === prov)).length;
  const prioritas = useMemo(() => (zona ?? []).filter(s => lolos(s) && s.risiko !== 'Bukan karhutla')
    .sort((a, b) => b.titik_total - a.titik_total).slice(0, 10), [zona, lolos]);

  // pasang lapisan sel sekali, setelah peta dan data siap
  useEffect(() => {
    const m = peta.current; if (!m || !petaSiap || !zona || !klaster.length || m.getSource('sel')) return;
    const cocokWarna: unknown[] = ['match', ['get', 'klaster']]; klaster.forEach(k => cocokWarna.push(k.nama, k.warna)); cocokWarna.push('#888');
    m.addSource('sel', { type: 'geojson', data: geojsonSel(zona, ukuran), promoteId: 'id' });
    m.addLayer({ id: 'sel-isi', type: 'fill', source: 'sel', paint: {
      'fill-color': cocokWarna as never,
      'fill-opacity': ['case', ['boolean', ['feature-state', 'sorot'], false], 1, 0.82] } }, m.getLayer('batas-garis') ? 'batas-garis' : undefined);
    m.addLayer({ id: 'sel-3d', type: 'fill-extrusion', source: 'sel', layout: { visibility: 'none' }, paint: {
      'fill-extrusion-color': cocokWarna as never, 'fill-extrusion-opacity': 0.92,
      'fill-extrusion-height': 0, 'fill-extrusion-height-transition': { duration: 1100, delay: 0 } } });
    m.addLayer({ id: 'sel-pilih', type: 'line', source: 'sel', paint: {
      'line-color': '#17201d', 'line-width': ['case', ['boolean', ['feature-state', 'pilih'], false], 2.5, 0] } });
    let sorot: number | null = null;
    m.on('mousemove', 'sel-isi', (e: MapLayerMouseEvent) => {
      const id = e.features?.[0]?.id as number | undefined; if (id == null) return;
      if (sorot != null) m.setFeatureState({ source: 'sel', id: sorot }, { sorot: false });
      sorot = id; m.setFeatureState({ source: 'sel', id }, { sorot: true }); m.getCanvas().style.cursor = 'pointer';
    });
    m.on('mouseleave', 'sel-isi', () => { if (sorot != null) m.setFeatureState({ source: 'sel', id: sorot }, { sorot: false }); sorot = null; m.getCanvas().style.cursor = ''; });
    const klik = (e: MapLayerMouseEvent) => { const id = e.features?.[0]?.id as number | undefined; if (id != null) setPilih(byIdRef.current.get(id) ?? null); };
    m.on('click', 'sel-isi', klik); m.on('click', 'sel-3d', klik);
  }, [petaSiap, zona, klaster, ukuran]);
  const byIdRef = useRef(byId); byIdRef.current = byId;

  // filter risiko dan provinsi
  useEffect(() => {
    const m = peta.current; if (!m || !m.getLayer('sel-isi')) return;
    const f: unknown[] = ['all', ['in', ['get', 'risiko'], ['literal', [...risiko]]]];
    if (prov !== 'semua') f.push(['==', ['get', 'provinsi'], prov]);
    ['sel-isi', 'sel-3d', 'sel-pilih'].forEach(l => m.setFilter(l, f as never));
  }, [risiko, prov, petaSiap, zona, klaster]);

  // sel terpilih: garis tepi dan kamera
  const pilihLama = useRef<number | null>(null);
  useEffect(() => {
    const m = peta.current; if (!m || !m.getSource('sel')) return;
    if (pilihLama.current != null) m.setFeatureState({ source: 'sel', id: pilihLama.current }, { pilih: false });
    if (pilih) { m.setFeatureState({ source: 'sel', id: pilih.id_sel }, { pilih: true }); pilihLama.current = pilih.id_sel; }
  }, [pilih]);

  // relief 3D: tinggi kotak = akar jumlah titik, agar sel kecil tetap terlihat
  useEffect(() => {
    const m = peta.current; if (!m || !m.getLayer('sel-3d')) return;
    if (relief) {
      m.setLayoutProperty('sel-3d', 'visibility', 'visible'); m.setLayoutProperty('sel-isi', 'visibility', 'none');
      requestAnimationFrame(() => m.setPaintProperty('sel-3d', 'fill-extrusion-height', ['*', ['sqrt', ['get', 'titik']], 2600]));
      m.easeTo({ pitch: 58, bearing: -18, zoom: Math.min(m.getZoom(), innerWidth <= 760 ? 6.2 : 7.2), duration: 1200 });
    } else {
      m.setPaintProperty('sel-3d', 'fill-extrusion-height', 0);
      m.setLayoutProperty('sel-3d', 'visibility', 'none'); m.setLayoutProperty('sel-isi', 'visibility', 'visible');
      m.easeTo({ pitch: 0, bearing: 0, duration: 900 });
    }
  }, [relief]);

  const terbang = (s: Sel) => {
    setPilih(s);
    peta.current?.flyTo({ center: [s.lon, s.lat], zoom: 9.5, duration: 1100, essential: true });
  };
  useEffect(() => {
    const m = peta.current; if (!m || !zona) return;
    const d = zona.filter(s => prov === 'semua' || s.provinsi === prov); if (!d.length) return;
    const lon = d.map(s => s.lon), lat = d.map(s => s.lat);
    const mobil = innerWidth <= 760;
    m.fitBounds([[Math.min(...lon), Math.min(...lat)], [Math.max(...lon), Math.max(...lat)]], { padding: mobil ? { top: 70, bottom: Math.round(innerHeight * 0.36), left: 12, right: 12 } : 40, duration: 900 });
  }, [prov]); // eslint-disable-line react-hooks/exhaustive-deps

  const ak = ring?.angka_kunci;
  const kp = pilih ? infoKlaster[pilih.klaster] : null;
  const maksTahun = pilih ? Math.max(pilih.titik_2024, pilih.titik_2025, 1) : 1;

  return (
    <div className="ruang-peta">
      <div className="kanvas-peta"><Peta onSiap={m => { peta.current = m; setPetaSiap(true); }} /></div>

      <button className={`tombol-relief ${relief ? 'aktif' : ''}`} onClick={() => setRelief(v => !v)} aria-pressed={relief}>
        {relief ? 'Kembali ke peta datar' : 'Lihat relief risiko 3D'}
      </button>

      <aside className={`lembar ${lembar ? 'terbuka' : ''}`} aria-label="Ringkasan dan filter">
        <button className="pegangan" onClick={() => setLembar(v => !v)} aria-label={lembar ? 'Ciutkan panel' : 'Perluas panel'}><span /></button>
        <div className="lembar-isi">
          <h1>Di mana api paling sering kembali</h1>
          {ak ? <p className="pembuka">Lebih dari separuh titik panas Kalimantan berulang di tempat yang sama. Sel <b style={{ color: warna.Berulang }}>Berulang</b> hanya {angka(ak.persen_sel_berulang)}% wilayah, tetapi menampung {angka(ak.persen_titik_di_sel_berulang)}% titik panas 2024–2025.</p>
            : <p className="pembuka redup">{galat || 'Memuat ringkasan…'}</p>}

          <h2 className="sub">Tingkat risiko</h2>
          <div className="baris-chip">
            {URUT_RISIKO.map(r => (
              <button key={r} className="chip" aria-pressed={risiko.has(r)} onClick={() => setRisiko(s => { const n = new Set(s); if (n.has(r)) n.delete(r); else n.add(r); return n; })}>
                {r} <small>{angka(hitung(r))}</small>
              </button>
            ))}
          </div>
          <h2 className="sub">Provinsi</h2>
          <select className="pilih-prov" value={prov} onChange={e => setProv(e.target.value)} aria-label="Provinsi">
            <option value="semua">Seluruh Pulau Kalimantan</option>
            {provinsi.map(p => <option key={p}>{p}</option>)}
          </select>

          <h2 className="sub">Jenis zona</h2>
          <ul className="legenda">
            {klaster.map(k => (
              <li key={k.nama}><span className="kotak" style={{ background: k.warna }} />
                <div><b>{k.nama}</b> <span className="redup">risiko {k.risiko.toLowerCase()}</span><p>{k.arti}</p></div></li>
            ))}
          </ul>

          <h2 className="sub">Sepuluh sel prioritas {prov === 'semua' ? 'di Kalimantan' : `di ${prov}`}</h2>
          <p className="redup kecil catatan-urut">Diurutkan menurut jumlah titik panas. Pada uji 2024 ke 2025, urutan ini menangkap kebakaran tahun berikutnya paling banyak.</p>
          <ol className="prioritas">
            {prioritas.map((s, i) => (
              <li key={s.id_sel}><button onClick={() => terbang(s)} aria-current={pilih?.id_sel === s.id_sel}>
                <span className="urut">{i + 1}</span><span className="kotak" style={{ background: warna[s.klaster] }} />
                <span className="nama">{singkatProv(s.provinsi)}, sel {s.id_sel}<small>{s.klaster}</small></span>
                <b>{angka(s.titik_total)}</b></button></li>
            ))}
            {zona && !prioritas.length && <li className="redup kecil">Tidak ada sel untuk pilihan ini. Aktifkan tingkat risiko lain.</li>}
          </ol>
        </div>
      </aside>

      {pilih && kp && (
        <section className="kartu-sel" aria-label={`Rincian sel ${pilih.id_sel}`}>
          <button className="tutup" onClick={() => setPilih(null)} aria-label="Tutup rincian">×</button>
          <p className="redup kecil">{pilih.provinsi}, sel {pilih.id_sel}</p>
          <h2 style={{ color: kp.warna }}>{pilih.klaster}</h2>
          <p className="risiko">Risiko {pilih.risiko.toLowerCase()}{pilih.prioritas_provinsi ? `, prioritas ke-${pilih.prioritas_provinsi} di provinsi` : ''}</p>
          <div className="tahun">
            {[['2024', pilih.titik_2024], ['2025', pilih.titik_2025]].map(([t, v]) => (
              <div key={t as string}><span>{t}</span><i style={{ width: `${(v as number) / maksTahun * 100}%`, background: kp.warna }} /><b>{angka(v as number)}</b></div>
            ))}
          </div>
          <dl>
            <div><dt>Hari terbakar</dt><dd>{angka(pilih.hari_aktif)}</dd></div>
            <div><dt>Kekuatan api (median)</dt><dd>{angka(pilih.frp_median_mw, 1)} MW</dd></div>
            <div><dt>Terdeteksi malam</dt><dd>{angka(pilih.porsi_malam * 100)}%</dd></div>
          </dl>
          <p className="saran"><b>Penanganan</b>{kp.penanganan}</p>
          <p className="redup kecil">Pusat sel {angka(pilih.lat, 2)}, {angka(pilih.lon, 2)} (kotak ±5,6 km)</p>
        </section>
      )}
    </div>
  );
}
