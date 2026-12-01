import type { NextConfig } from 'next';

// Export statico: `npm run build` produce `out/`, pubblicabile da sola su Netlify.
const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
  reactStrictMode: true,
  devIndicators: false,
};

export default nextConfig;
