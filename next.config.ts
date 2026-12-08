import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ] }];
  },
  // Authenticated documents are limited to 3 MiB in the action, with scanner + explicit opt-in.
  experimental: { serverActions: { bodySizeLimit: '8mb' } },
  // Development previews only; keep the Arena origin alongside Bolt/StackBlitz.
  allowedDevOrigins: [
    '*.e2b.app',
    '*.webcontainer-api.io',
    '*.local-credentialless.webcontainer-api.io',
    '*.stackblitz.io',
    'bolt.new',
    '*.bolt.new',
  ],
};
export default nextConfig;
