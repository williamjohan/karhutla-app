/* Service worker Bara: halaman, aset, dan data API tetap tersedia tanpa internet setelah kunjungan pertama.
   VERSI diisi otomatis saat build (scripts/salin-ke-docs.mjs). */
const VERSI = '202612040427';
const CACHE = 'bara-' + VERSI;
// lokasi aplikasi diambil dari scope SW, jadi sama-sama jalan di Vercel (root) dan GitHub Pages (/karhutla-app/)
const DASAR = new URL(self.registration.scope).pathname;
const HALAMAN = ['', 'insight/', 'cek/', 'tentang/'].map(p => DASAR + p);
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(HALAMAN)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('bara-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const apiKita = url.hostname === 'williamjohan.github.io' && url.pathname.startsWith('/karhutla-kalimantan/');
  if (url.origin !== location.origin && !apiKita) return;                 // peta dasar tidak di-cache
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match(DASAR))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const lama = await c.match(req);
    const baru = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => lama);
    return lama || baru;
  }));
});
