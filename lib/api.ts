import type * as GeoJSON from 'geojson';
// Klien API v1 karhutla-kalimantan (read-only, JSON statis di GitHub Pages).
// Alamat bisa diganti lewat NEXT_PUBLIC_API_BASE saat build (misalnya untuk uji lokal).
export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE ?? 'https://williamjohan.github.io/karhutla-kalimantan/api/v1').replace(/\/$/, '');
export const RISET_URL = process.env.NEXT_PUBLIC_RISET_URL ?? 'https://williamjohan.github.io/karhutla-kalimantan/';
export const REPO_DATA = 'https://github.com/williamjohan/karhutla-kalimantan';
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export type Risiko = 'Tinggi' | 'Sedang' | 'Rendah' | 'Bukan karhutla';
export type NamaKlaster = 'Berulang' | 'Dominan malam' | 'Sporadis kuat' | 'Sporadis kecil' | 'Sumber panas tetap';

export interface Meta { versi_api: string; dibuat: string; sumber_data: string; wilayah: string; ukuran_sel_derajat: number; repo: string; jumlah?: number }
export interface Sel {
  id_sel: number; lat: number; lon: number; provinsi: string; klaster: NamaKlaster; risiko: Risiko;
  titik_total: number; titik_2024: number; titik_2025: number; hari_aktif: number;
  frp_median_mw: number; porsi_malam: number; porsi_kemarau: number; berulang: boolean;
  prioritas_provinsi: number | null; prioritas_kalimantan: number | null;
}
export interface Klaster {
  nama: NamaKlaster; risiko: Risiko; warna: string; arti: string; penanganan: string; sel: number;
  persen_sel?: number; persen_titik?: number; median_titik_per_sel?: number; median_frp_mw?: number;
  persen_sel_berulang?: number; rata2_porsi_malam?: number;
  validasi_2024_ke_2025?: { lift: number; persen_sel_terbakar_lagi: number };
}
export interface Provinsi {
  provinsi: string; slug: string; titik_2024: number; titik_2025: number; titik_total: number; persen_titik_kalimantan: number;
  sel: number; sel_risiko_tinggi: number; persen_sel_risiko_tinggi: number; sel_sumber_tetap: number; sel_prioritas_teratas: number[];
}
export interface Ringkasan {
  meta: Meta; total_titik: number; titik_2024: number; titik_2025: number; sel_dinilai: number; sel_sumber_tetap: number;
  angka_kunci: { persen_sel_berulang: number; persen_titik_di_sel_berulang: number; lift_zona_tinggi_2024_ke_2025: number;
    persen_sel_tinggi_terbakar_lagi: number; persen_titik_2025_lokasi_baru: number; bulan_puncak: string[]; persen_titik_bulan_puncak: number };
  per_provinsi: Provinsi[];
  bulanan: { bulan: string[]; [tahun: string]: (string | number)[] };
  rekomendasi: { judul: string; isi: string }[];
}
export interface Evaluasi {
  e1_seed: { ari_rata2_ninit1: number; ari_min_ninit1: number; ari_min_ninit10: number };
  e2_bootstrap: { ari_rata2: number; ari_min: number; jaccard: Record<string, number> };
  e3_temporal: { titik_latih_2024: number; titik_uji_2025: number; persen_lokasi_baru: number; persen_sel_terbakar_lagi_semua: number;
    per_klaster: { klaster: string; persen_luas: number; persen_titik_2025: number; lift: number; sel_terbakar_lagi: number }[] };
  e4_baseline: { cara: string; persen_luas: number; persen_titik_2025_tertangkap: number; presisi_sel_terbakar_lagi: number }[];
  e5_kesalahan: { terlewat: number; alarm_palsu: number; sel_lokasi_baru: number };
  e6_label_dominan_malam: string;
}

const cache = new Map<string, Promise<unknown>>();
async function ambil<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    cache.set(path, fetch(`${API_BASE}/${path}`).then(r => {
      if (!r.ok) throw new Error(`API ${path} menjawab ${r.status}`);
      return r.json();
    }).catch(e => { cache.delete(path); throw e; }));
  }
  return cache.get(path) as Promise<T>;
}
export const api = {
  zona: () => ambil<{ meta: Meta; data: Sel[] }>('zona.json'),
  klaster: () => ambil<{ meta: Meta; data: Klaster[] }>('klaster.json'),
  ringkasan: () => ambil<Ringkasan>('ringkasan.json'),
  evaluasi: () => ambil<Evaluasi & { meta: Meta }>('evaluasi.json'),
};
// Batas daratan provinsi Kalimantan (disederhanakan), dari situs riset
export const ambilBatas = () => {
  const p = 'batas';
  if (!cache.has(p)) cache.set(p, fetch(new URL('../../data/kalimantan.geojson', API_BASE + '/').href).then(r => r.json()));
  return cache.get(p) as Promise<GeoJSON.FeatureCollection>;
};

export const angka = (n: number, d = 0) => n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
export const singkatProv = (p: string) => p.replace('Kalimantan ', 'Kal. ');
export const URUT_RISIKO: Risiko[] = ['Tinggi', 'Sedang', 'Rendah', 'Bukan karhutla'];
