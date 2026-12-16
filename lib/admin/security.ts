// Pure helpers, also usable by other server adapters and by tests.
export function normalizeEmail(value: string): string { return value.trim().toLowerCase(); }
export function isAllowedAdmin(user: { email?: string; email_confirmed_at?: string | null } | null, allowed: readonly string[]): boolean {
  return !!user?.email && !!user.email_confirmed_at && allowed.includes(normalizeEmail(user.email));
}
export function parseAllowedEmails(value: string): string[] {
  return [...new Set(value.split(',').map(normalizeEmail).filter(email => !email.includes('*') && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))];
}
export function validSiteUrl(value: string, production = true): string | null {
  try {
    const url = new URL(value);
    const localDev = !production && url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/' || (url.protocol !== 'https:' && !localDev)) return null;
    return url.origin;
  } catch { return null; }
}
