# Bara · Zona risiko karhutla Kalimantan

Aplikasi web/PWA yang menyajikan hasil analitik proyek Big Data Kelompok 2 (S1 Sistem Informasi, Universitas Dinamika) untuk pengguna akhir: perencana pencegahan kebakaran hutan dan lahan.

**Buka:** https://karhutla-app-livid.vercel.app/ (cadangan di GitHub Pages: https://williamjohan.github.io/karhutla-app/)

Aplikasi ini **hanya membaca API**. Seluruh pengolahan data (M11–M14) ada di repo analitik [karhutla-kalimantan](https://github.com/williamjohan/karhutla-kalimantan), yang juga menyajikan [API v1](https://github.com/williamjohan/karhutla-kalimantan/blob/main/API.md). Pemisahan ini sesuai kontribusi proposal: mesin analitik terpisah dari aplikasi penyaji.

| Halaman | Isi | Endpoint yang dipakai |
|---|---|---|
| Peta | Zona risiko per sel ±5,6 km, filter risiko dan provinsi, 10 sel prioritas, rincian dan saran penanganan per sel, relief 3D | `zona.json`, `klaster.json`, `ringkasan.json` |
| Insight | Temuan utama, pola bulanan, rekomendasi, per provinsi, jenis zona, tingkat kepercayaan | `ringkasan.json`, `klaster.json`, `evaluasi.json` |
| Cek titik baru | Unggah CSV NASA FIRMS terbaru; titik dibersihkan (aturan M11) dan ditandai zona risikonya; hasil bisa diunduh | `zona.json`, `klaster.json` |
| Tentang | Cara kerja M11–M15, arsitektur, batasan, tautan data dan kode | – |

## Teknologi

- Next.js (App Router, TypeScript), diekspor statis ke `docs/` untuk GitHub Pages
- MapLibre GL dengan peta dasar vektor OpenFreeMap (tanpa API key); bila peta dasar tidak bisa dimuat, data tetap tampil di atas latar polos
- PWA: manifest dan service worker, bisa dipasang di ponsel dan tetap bisa dibuka tanpa internet setelah kunjungan pertama
- Tampilan desktop (panel di samping peta) dan ponsel (lembar geser di bawah peta, menu di bawah)

## Menjalankan

```bash
npm install
npm run dev          # http://localhost:3000/karhutla-app/
npm run build        # hasil statis ke docs/, lalu commit dan push
```

Alamat API bisa diganti saat build: `NEXT_PUBLIC_API_BASE=https://.../api/v1 npm run build`.

## Deploy

Kode yang sama bisa dipasang di dua tempat; alamat dasar (`basePath`) diatur otomatis di `next.config.ts`.

- **Vercel**: impor repo, biarkan pengaturan bawaan (framework Next.js, perintah `npm run build`). Vercel mengisi env `VERCEL`, jadi aplikasi berjalan di root domain (https://karhutla-app-livid.vercel.app/) dan hasilnya diambil dari `out/`.
- **GitHub Pages**: jalankan `npm run build` di lokal, commit folder `docs/`, lalu *Settings → Pages → Branch `main`, folder `/docs`*. Alamatnya https://williamjohan.github.io/karhutla-app/.

Bila perlu alamat dasar lain: `BASE_PATH=/nama npm run build`.
