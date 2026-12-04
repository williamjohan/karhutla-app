import type { NextConfig } from 'next';

// Situs statis untuk GitHub Pages: https://williamjohan.github.io/karhutla-app/
const config: NextConfig = {
  output: 'export',
  basePath: '/karhutla-app',
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};
export default config;
