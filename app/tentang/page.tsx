import { API_BASE, RISET_URL, REPO_DATA } from '@/lib/api';
import './tentang.css';

const LANGKAH = [
  { m: 'M11', judul: 'Membersihkan data satelit', isi: '210.498 titik panas VIIRS NOAA-20 se-Indonesia tahun 2024–2025 disaring menjadi 61.390 titik api vegetasi di daratan Pulau Kalimantan.' },
  { m: 'M12', judul: 'Menyusun ciri tiap wilayah', isi: 'Titik dikumpulkan ke kotak ±5,6 km. Setiap kotak diberi empat ciri: seberapa sering terbakar, seberapa kuat apinya, apakah berulang, dan seberapa sering terdeteksi malam.' },
  { m: 'M13', judul: 'Mengelompokkan wilayah', isi: 'K-Means membagi 7.284 kotak menjadi empat jenis wilayah. DBSCAN dipakai sebagai pembanding.' },
  { m: 'M14', judul: 'Menguji hasilnya', isi: 'Model dibentuk ulang dengan data 2024 lalu dicocokkan dengan kebakaran 2025. Kestabilan dicek dengan 100 kali pengacakan data.' },
  { m: 'M15', judul: 'Menyajikan lewat aplikasi', isi: 'Hasil analitik disajikan sebagai API JSON yang bisa dibaca aplikasi apa pun. Aplikasi ini adalah salah satu pemakainya.' },
];

export default function HalamanTentang() {
  return (
    <div className="halaman"><div className="lebar">
      <header className="judul-halaman">
        <h1>Tentang Bara</h1>
        <p>Bara membantu perencana pencegahan kebakaran hutan dan lahan melihat wilayah mana di Pulau Kalimantan yang paling sering terbakar dan jenis apinya. Aplikasi ini adalah purwarupa tugas akhir mata kuliah Big Data, Program Studi S1 Sistem Informasi, Universitas Dinamika.</p>
      </header>

      <section className="blok">
        <h2>Cara kerjanya</h2>
        <ol className="alur">{LANGKAH.map(l => <li key={l.m}><span>{l.m}</span><div><h3>{l.judul}</h3><p>{l.isi}</p></div></li>)}</ol>
        <p className="redup">Setiap langkah punya notebook Python yang bisa dijalankan ulang, laporan, dan simulasi interaktif di <a href={RISET_URL} target="_blank" rel="noopener">ruang riset</a>.</p>
      </section>

      <section className="blok dua">
        <div>
          <h2>Arsitektur</h2>
          <div className="arsitektur" role="img" aria-label="Data FIRMS diolah notebook Python, disajikan sebagai API JSON, lalu dibaca aplikasi Bara">
            <div><b>NASA FIRMS</b><span>titik panas VIIRS</span></div>
            <div><b>Notebook Python</b><span>cleaning, fitur, K-Means, evaluasi</span></div>
            <div><b>API v1</b><span>JSON read-only</span></div>
            <div className="aplikasi"><b>Bara</b><span>Next.js, PWA</span></div>
          </div>
          <p className="redup kecil">Mesin analitik dan aplikasi dipisah: aplikasi hanya membaca API, sehingga aplikasi lain (misalnya Flutter) bisa memakai data yang sama.</p>
        </div>
        <div>
          <h2>Data dan kode</h2>
          <ul className="tautan">
            <li><a href={API_BASE + '/index.json'} target="_blank" rel="noopener">API v1</a><span>daftar endpoint JSON</span></li>
            <li><a href={REPO_DATA + '/blob/main/API.md'} target="_blank" rel="noopener">Dokumentasi API</a><span>skema dan contoh pemakaian</span></li>
            <li><a href={REPO_DATA} target="_blank" rel="noopener">Repo analitik</a><span>notebook M11–M14 dan laporan</span></li>
            <li><a href="https://github.com/williamjohan/karhutla-app" target="_blank" rel="noopener">Repo aplikasi</a><span>kode aplikasi ini</span></li>
          </ul>
        </div>
      </section>

      <section className="blok">
        <h2>Batasan</h2>
        <p>Zona risiko dibentuk dari riwayat titik panas 2024–2025. Sekitar 12% kebakaran 2025 muncul di lokasi tanpa riwayat, sehingga tidak bisa diperingatkan dari data ini. Model belum memakai data gambut, kanal, cuaca, atau tutupan lahan. Satu titik panas satelit tidak selalu berarti kebakaran; hasil di sini adalah alat bantu perencanaan, bukan pengganti verifikasi lapangan.</p>
      </section>

      <section className="blok">
        <h2>Kelompok 2</h2>
        <p>Fahrizal, Muhtar, dan William Johan Pakpahan.</p>
      </section>
    </div></div>
  );
}
