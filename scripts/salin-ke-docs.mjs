// Menyalin hasil build statis (out/) ke docs/ agar disajikan GitHub Pages dari cabang main, folder /docs.
import { rmSync, cpSync, writeFileSync, readFileSync } from 'node:fs';
rmSync('docs', { recursive: true, force: true });
cpSync('out', 'docs', { recursive: true });
writeFileSync('docs/.nojekyll', '');
// penanda versi service worker = waktu build, supaya PWA selalu mengambil versi terbaru
const v = new Date().toISOString().replace(/\D/g, '').slice(0, 12);
writeFileSync('docs/sw.js', readFileSync('docs/sw.js', 'utf8').replace("const VERSI = 'dev'", `const VERSI = '${v}'`));
console.log('docs/ siap, versi', v);
