import type { NextConfig } from 'next';
import { BROWSER_HEADERS } from './lib/security/http-policy';
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: [
      ...BROWSER_HEADERS,
      // Browsers ignore HSTS over HTTP. Do not opt other subdomains into HSTS/preload.
      ...(process.env.NODE_ENV === 'production' ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }] : []),
    ] }];
  },
  // The isolated PDF worker runs as a real Node worker, not a browser asset.
  outputFileTracingIncludes: {
    '/*': ['./lib/communications/pdf-inspector.cjs', './node_modules/pdf-lib/**', './node_modules/@pdf-lib/**', './node_modules/pako/**', './node_modules/tslib/**'],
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
