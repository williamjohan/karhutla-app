// Menyalin hasil build statis (out/) ke docs/ agar disajikan GitHub Pages dari cabang main, folder /docs.
import { rmSync, cpSync, writeFileSync, readFileSync } from 'node:fs';
const v = new Date().toISOString().replace(/\D/g, '').slice(0, 12);
// penanda versi service worker = waktu build, supaya PWA selalu mengambil versi terbaru
writeFileSync('out/sw.js', readFileSync('out/sw.js', 'utf8').replace("const VERSI = 'dev'", `const VERSI = '${v}'`));
// Di Vercel cukup out/; salinan ke docs/ hanya untuk GitHub Pages
if (process.env.VERCEL) { console.log('out/ siap (Vercel), versi', v); process.exit(0); }
rmSync('docs', { recursive: true, force: true });
cpSync('out', 'docs', { recursive: true });
writeFileSync('docs/.nojekyll', '');
console.log('docs/ siap, versi', v);
