import type { NextConfig } from 'next';
const apiOrigin = process.env.API_PROXY_URL?.replace(/\/$/, '')
  ?? (process.env.API_PROXY_HOSTPORT ? `http://${process.env.API_PROXY_HOSTPORT}/api` : undefined);
const addressSearchUrl = (process.env.NEXT_PUBLIC_ADDRESS_SEARCH_URL || 'https://photon.komoot.io/api/').replace(/\/$/, '');
const nextConfig: NextConfig = {
  poweredByHeader: false,
  output: 'standalone',
  async rewrites() {
    return [
      ...(apiOrigin ? [{ source: '/api/:path*', destination: `${apiOrigin}/:path*` }] : []),
      { source: '/address-search', destination: addressSearchUrl },
    ];
  },
};
export default nextConfig;
