import type { NextConfig } from 'next';
const addressSearchUrl = (process.env.NEXT_PUBLIC_ADDRESS_SEARCH_URL || 'https://photon.komoot.io/api/').replace(/\/$/, '');
const nextConfig: NextConfig = {
  poweredByHeader: false,
  output: 'standalone',
  async rewrites() {
    return [
      { source: '/address-search', destination: addressSearchUrl },
    ];
  },
};
export default nextConfig;
