import type { NextConfig } from 'next';
const config: NextConfig = {
  assetPrefix: process.env.ASSET_PREFIX || undefined,
  generateBuildId: async () => process.env.RELEASE_SHA || process.env.GITHUB_SHA || null,
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'DENY' }
    ] }];
  }
};
export default config;
