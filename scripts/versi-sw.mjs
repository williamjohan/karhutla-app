// Penanda versi service worker = waktu build, supaya PWA selalu mengambil versi terbaru.
import { writeFileSync, readFileSync } from 'node:fs';
const v = new Date().toISOString().replace(/\D/g, '').slice(0, 12);
writeFileSync('out/sw.js', readFileSync('out/sw.js', 'utf8').replace("const VERSI = 'dev'", `const VERSI = '${v}'`));
console.log('out/ siap, versi', v);
