import type { NextConfig } from 'next';

// Situs statis, di-deploy di Vercel: https://karhutla-app-livid.vercel.app/
// BASE_PATH hanya diisi bila aplikasi suatu saat dipasang di subfolder.
const basePath = process.env.BASE_PATH ?? '';

const config: NextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};
export default config;
