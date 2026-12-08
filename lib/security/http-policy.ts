export const BROWSER_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
];

export function isPrivatePage(path: string): boolean {
  const inArea = (prefix: string) => path === prefix || path.startsWith(`${prefix}/`);
  return (inArea('/admin') || (inArea('/espace-client') && path !== '/espace-client' && !inArea('/espace-client/demo')));
}

/** Nonce is generated on the server, never read from a browser-controlled header. */
export function contentSecurityPolicy(nonce: string, privatePage: boolean, development: boolean): string {
  if (!/^[a-f0-9]{32}$/.test(nonce)) throw new Error('Invalid CSP nonce');
  const preview = development
    ? ' https://bolt.new https://*.bolt.new https://*.stackblitz.io https://*.webcontainer-api.io https://*.local-credentialless.webcontainer-api.io https://*.e2b.app'
    : '';
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com${development ? " 'unsafe-eval'" : ''}`,
    // Tailwind/Framer and React's dynamic layout styles require inline CSS, not inline scripts.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://cdn.jiro.build https://images.unsplash.com https://challenges.cloudflare.com",
    "font-src 'self' data:",
    "media-src 'self' blob: https://cdn.jiro.build",
    `connect-src 'self' https://challenges.cloudflare.com${development ? ' ws: wss:' : ''}`,
    "frame-src 'self' https://challenges.cloudflare.com",
    privatePage ? "frame-ancestors 'none'" : `frame-ancestors 'self' https://arena.ai https://*.arena.ai${preview}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
  ].join('; ');
}
