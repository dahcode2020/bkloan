/** Framing is never permitted for private routes. Preview hosts are development-only. */
export function frameAncestors(publicLanding: boolean, development: boolean): string {
  if (!publicLanding) return "frame-ancestors 'none'";
  const preview = development
    ? ' https://bolt.new https://*.bolt.new https://*.stackblitz.io https://*.webcontainer-api.io https://*.local-credentialless.webcontainer-api.io https://*.e2b.app'
    : '';
  return `frame-ancestors 'self' https://arena.ai https://*.arena.ai${preview}`;
}
