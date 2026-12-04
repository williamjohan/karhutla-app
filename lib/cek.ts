import type * as GeoJSON from 'geojson';
// Memeriksa file CSV titik panas NASA FIRMS di perangkat pengguna:
// dibersihkan dengan aturan M11, lalu setiap titik diberi zona risiko sel tempatnya jatuh.
import type { Klaster, Sel } from './api';

export interface TitikCek {
  tanggal: string; jam_utc: string; lat: number; lon: number; provinsi: string; frp: number; confidence: string;
  id_sel: number | ''; klaster: string; risiko: string; prioritas_provinsi: number | ''; penanganan: string;
}
export interface HasilCek { tahap: [string, number][]; titik: TitikCek[] }

type Poligon = { nama: string; cincin: number[][][][] };
function poligon(gj: GeoJSON.FeatureCollection): Poligon[] {
  return gj.features.map((f: GeoJSON.Feature) => {
    const g = f.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon;
    return { nama: String(f.properties?.nama), cincin: g.type === 'Polygon' ? [g.coordinates] : g.coordinates };
  });
}
function didalam(P: Poligon, x: number, y: number) {
  for (const poli of P.cincin) {
    let d = false;
    for (const c of poli) for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
      const [xi, yi] = c[i], [xj, yj] = c[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d;
    }
    if (d) return true;
  }
  return false;
}
const URUT = ['Tinggi', 'Sedang', 'Rendah', 'Belum dipetakan', 'Bukan karhutla'];

export function periksa(berkas: { nama: string; teks: string }[], zona: Sel[], ukuran: number, klaster: Klaster[], batas: GeoJSON.FeatureCollection): HasilCek {
  const sel = new Map(zona.map(s => [`${s.lat.toFixed(2)},${s.lon.toFixed(2)}`, s]));
  const K = new Map(klaster.map(k => [k.nama as string, k]));
  const provs = poligon(batas);
  type Baris = { teks: string; f: string[]; ix: Record<string, number>; n: number };
  const semua: Baris[] = [];
  for (const { nama, teks } of berkas) {
    const baris = teks.replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
    const kepala = baris[0].split(',').map(s => s.trim());
    const ix = Object.fromEntries(kepala.map((h, i) => [h, i]));
    for (const w of ['latitude', 'longitude', 'acq_date', 'acq_time', 'confidence', 'frp'])
      if (!(w in ix)) throw new Error(`${nama}: kolom "${w}" tidak ada. Gunakan file CSV VIIRS dari NASA FIRMS.`);
    for (let i = 1; i < baris.length; i++) semua.push({ teks: baris[i], f: baris[i].split(','), ix, n: kepala.length });
  }
  const tahap: [string, number][] = [['Titik di file', semua.length]];
  const lihat = new Set<string>();
  let p = semua.filter(b => !lihat.has(b.teks) && !!lihat.add(b.teks));
  tahap.push(['Setelah duplikat dihapus', p.length]);
  p = p.filter(b => b.f.length === b.n && b.f.every(v => v.trim() !== ''));
  tahap.push(['Setelah baris tidak lengkap dihapus', p.length]);
  if (p.length && 'type' in p[0].ix) { p = p.filter(b => +b.f[b.ix.type] === 0); tahap.push(['Hanya api vegetasi (type 0)', p.length]); }
  else tahap.push(['Filter type dilewati: file harian tidak punya kolom type', p.length]);
  p = p.filter(b => ['n', 'h', 'nominal', 'high'].includes(b.f[b.ix.confidence].toLowerCase()));
  tahap.push(['Hanya keyakinan nominal dan tinggi', p.length]);
  const titik: TitikCek[] = [];
  for (const b of p) {
    const lat = +b.f[b.ix.latitude], lon = +b.f[b.ix.longitude];
    if (lon < 108 || lon > 119.5 || lat < -4.6 || lat > 4.6) continue;
    const pv = provs.find(P => didalam(P, lon, lat)); if (!pv) continue;
    const s = sel.get(`${(Math.round(lat / ukuran) * ukuran).toFixed(2)},${(Math.round(lon / ukuran) * ukuran).toFixed(2)}`);
    const jam = String(parseInt(b.f[b.ix.acq_time], 10)).padStart(4, '0');
    titik.push({ tanggal: b.f[b.ix.acq_date], jam_utc: `${jam.slice(0, 2)}:${jam.slice(2)}`, lat, lon, provinsi: pv.nama, frp: +b.f[b.ix.frp],
      confidence: b.f[b.ix.confidence], id_sel: s?.id_sel ?? '', klaster: s?.klaster ?? 'Lokasi baru', risiko: s?.risiko ?? 'Belum dipetakan',
      prioritas_provinsi: s?.prioritas_provinsi ?? '',
      penanganan: s ? (K.get(s.klaster)?.penanganan ?? '') : 'Lokasi tanpa riwayat: periksa ke lapangan.' });
  }
  tahap.push(['Berada di daratan Pulau Kalimantan', titik.length]);
  titik.sort((a, b) => URUT.indexOf(a.risiko) - URUT.indexOf(b.risiko) || b.frp - a.frp);
  return { tahap, titik };
}

export function keCsv(t: TitikCek[]) {
  if (!t.length) return '';
  const kol = Object.keys(t[0]) as (keyof TitikCek)[];
  const sel = (v: unknown) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [kol.join(','), ...t.map(r => kol.map(k => sel(r[k])).join(','))].join('\n') + '\n';
}
