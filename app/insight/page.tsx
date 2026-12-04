'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, angka, type Evaluasi, type Klaster, type Ringkasan } from '@/lib/api';
import './insight.css';

export default function HalamanInsight() {
  const [r, setR] = useState<Ringkasan | null>(null);
  const [k, setK] = useState<Klaster[]>([]);
  const [ev, setEv] = useState<Evaluasi | null>(null);
  const [galat, setGalat] = useState('');
  useEffect(() => {
    Promise.all([api.ringkasan(), api.klaster(), api.evaluasi()])
      .then(([a, b, c]) => { setR(a); setK(b.data); setEv(c); })
      .catch(e => setGalat(`Data belum bisa dimuat (${e.message}). Periksa koneksi lalu muat ulang.`));
  }, []);
  if (!r || !ev) return <div className="halaman"><div className="lebar"><p className={galat ? 'pesan' : 'redup'}>{galat || 'Memuat insight…'}</p></div></div>;

  const a = r.angka_kunci, b = r.bulanan;
  const t24 = b['2024'] as number[], t25 = b['2025'] as number[];
  const maks = Math.max(...t24, ...t25);
  const puncak = new Set(a.bulan_puncak);
  const tinggi = ev.e3_temporal.per_klaster.find(x => x.klaster === 'Berulang')!;
  const base = Object.fromEntries(ev.e4_baseline.map(x => [x.cara, x]));

  return (
    <div className="halaman"><div className="lebar">
      <header className="judul-halaman">
        <h1>Api di Kalimantan tidak tersebar acak</h1>
        <p>Dari {angka(r.total_titik)} titik panas satelit tahun 2024–2025, sebagian besar kembali ke wilayah yang sama dan menumpuk di empat bulan. Berikut temuan utamanya dan apa yang bisa dilakukan.</p>
      </header>

      <section className="sorotan">
        <div><b>{angka(a.persen_titik_di_sel_berulang)}%</b><p>titik panas terjadi di {angka(a.persen_sel_berulang)}% wilayah yang terbakar berulang.</p></div>
        <div><b>{angka(a.persen_sel_tinggi_terbakar_lagi)}%</b><p>wilayah berisiko tinggi tahun 2024 terbakar lagi tahun 2025.</p></div>
        <div><b>{angka(a.persen_titik_bulan_puncak)}%</b><p>titik panas jatuh pada {a.bulan_puncak[0]}–{a.bulan_puncak.at(-1)}.</p></div>
      </section>

      <section className="blok">
        <h2>Kapan api muncul</h2>
        <p className="redup">Jumlah titik panas per bulan. Bulan berwarna gelap adalah musim puncak.</p>
        <div className="musim" role="img" aria-label={`Grafik titik panas bulanan; puncak ${a.bulan_puncak.join(', ')}`}>
          {b.bulan.map((m, i) => (
            <div key={m as string} className={`bln ${puncak.has(m as string) ? 'puncak' : ''}`}>
              <div className="batang">
                <i className="t24" style={{ height: `${t24[i] / maks * 100}%` }} title={`2024: ${angka(t24[i])}`} />
                <i className="t25" style={{ height: `${t25[i] / maks * 100}%` }} title={`2025: ${angka(t25[i])}`} />
              </div>
              <span>{m}</span>
            </div>
          ))}
        </div>
        <p className="legenda-musim"><span><i className="t24" />2024: {angka(r.titik_2024)} titik</span><span><i className="t25" />2025: {angka(r.titik_2025)} titik</span></p>
      </section>

      <section className="blok">
        <h2>Apa yang sebaiknya dilakukan</h2>
        <p className="redup">Setiap saran disertai angka yang mendasarinya.</p>
        <ol className="saran-daftar">
          {r.rekomendasi.map(x => <li key={x.judul}><h3>{x.judul}</h3><p>{x.isi}</p></li>)}
        </ol>
      </section>

      <section className="blok">
        <h2>Per provinsi</h2>
        <div className="geser"><table className="tabel">
          <thead><tr><th>Provinsi</th><th className="angka">Titik 2024</th><th className="angka">Titik 2025</th><th>Porsi titik Kalimantan</th><th className="angka">Wilayah risiko tinggi</th></tr></thead>
          <tbody>{r.per_provinsi.map(p => (
            <tr key={p.provinsi}><td><b>{p.provinsi}</b></td><td className="angka">{angka(p.titik_2024)}</td><td className="angka">{angka(p.titik_2025)}</td>
              <td><span className="porsi"><i style={{ width: `${p.persen_titik_kalimantan}%` }} />{angka(p.persen_titik_kalimantan, 1)}%</span></td>
              <td className="angka">{angka(p.persen_sel_risiko_tinggi)}%</td></tr>
          ))}</tbody>
        </table></div>
      </section>

      <section className="blok">
        <h2>Empat jenis wilayah, empat cara menangani</h2>
        <div className="jenis">
          {k.filter(x => x.persen_titik != null).map(x => (
            <article key={x.nama} style={{ borderColor: x.warna }}>
              <h3 style={{ color: x.warna }}>{x.nama}</h3>
              <p className="redup kecil">Risiko {x.risiko.toLowerCase()}, {angka(x.sel)} sel, {angka(x.persen_titik ?? 0, 1)}% titik panas</p>
              <p>{x.arti}</p>
              <p className="tangani">{x.penanganan}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="blok">
        <h2>Seberapa bisa dipercaya</h2>
        <p>Model dibentuk ulang hanya dengan data 2024, lalu dicocokkan dengan kebakaran 2025 yang belum pernah dilihatnya. Wilayah yang ditandai berisiko tinggi mencakup {angka(tinggi.persen_luas, 1)}% luas, tetapi menampung {angka(tinggi.persen_titik_2025, 1)}% titik panas 2025.
          Hasil pengelompokannya juga hampir sama bila diulang dengan data yang diacak (kemiripan {angka(ev.e2_bootstrap.ari_rata2, 2)} dari skala 0 sampai 1).</p>
        <p>Untuk menentukan <em>urutan</em> patroli, mengurutkan wilayah menurut jumlah titik tahun lalu menangkap lebih banyak ({angka(base['Baseline: jumlah titik 2024']?.persen_titik_2025_tertangkap ?? 0, 1)}%). Karena itu aplikasi ini memakai jenis wilayah untuk cara penanganan dan jumlah titik untuk urutan prioritas.</p>
        <p className="redup">Batasannya: {angka(ev.e3_temporal.persen_lokasi_baru, 1)}% titik 2025 muncul di lokasi tanpa riwayat, dan model belum memakai data gambut, kanal, atau tutupan lahan. <Link href="/tentang/">Baca cara kerjanya</Link>.</p>
      </section>
    </div></div>
  );
}
