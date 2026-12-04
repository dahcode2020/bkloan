import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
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
