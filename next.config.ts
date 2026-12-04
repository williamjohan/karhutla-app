import type { NextConfig } from 'next';

// Satu kode untuk dua tempat:
// - Vercel (env VERCEL terisi otomatis saat build) → aplikasi di root domain
// - GitHub Pages → https://williamjohan.github.io/karhutla-app/
const basePath = process.env.BASE_PATH ?? (process.env.VERCEL ? '' : '/karhutla-app');

const config: NextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};
export default config;
