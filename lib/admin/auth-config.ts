import 'server-only';
import { parseAllowedEmails, validSiteUrl } from './security';

export function getAdminAuthConfig() {
  const url = process.env.ADMIN_SUPABASE_URL?.trim();
  const key = process.env.ADMIN_SUPABASE_PUBLISHABLE_KEY?.trim();
  const siteUrl = validSiteUrl(process.env.ADMIN_SITE_URL || '', process.env.NODE_ENV === 'production');
  const allowedEmails = parseAllowedEmails(process.env.ADMIN_ALLOWED_EMAILS || '');
  const cookieName = process.env.ADMIN_COOKIE_NAME || 'project-admin-session';
  if (!url || !key || !siteUrl || !allowedEmails.length || !/^[a-zA-Z0-9_-]{3,80}$/.test(cookieName)) return null;
  if (!validSiteUrl(url, true)) return null;
  // Only a publishable key (or legacy anon JWT). Never accept an elevated service key.
  if (!/^sb_publishable_[a-zA-Z0-9_-]{10,}$/.test(key)) {
    try { if (JSON.parse(Buffer.from(key.split('.')[1] || '', 'base64url').toString()).role !== 'anon') return null; } catch { return null; }
  }
  return { url, key, siteUrl, allowedEmails, cookieName };
}
export function adminCookieOptions(config: NonNullable<ReturnType<typeof getAdminAuthConfig>>) {
  return { name: config.cookieName, path: '/admin', httpOnly: true, secure: config.siteUrl.startsWith('https:'), sameSite: 'lax' as const, maxAge: 60 * 60 * 8 };
}

export function adminCookieWriteOptions(config: NonNullable<ReturnType<typeof getAdminAuthConfig>>, overrides: { maxAge?: number; [key: string]: unknown } = {}) {
  const base = adminCookieOptions(config);
  const options = { ...overrides, ...base, maxAge: Math.min(overrides.maxAge ?? base.maxAge, base.maxAge) };
  // The SDK storage name is NOT a per-cookie write option. Leaking it here
  // overwrites PKCE verifier/chunk names in Next.js and breaks email callbacks.
  const { name: _storageName, ...writeOptions } = options;
  return writeOptions;
}
