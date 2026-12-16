import 'server-only';
import { resolveDatabaseEnvironment } from '@/lib/database/environment.mjs';
import { validSiteUrl } from '../admin/security';

export function getClientAuthConfig() {
  const database = resolveDatabaseEnvironment(process.env);
  if (database.conflicts.length) return null;
  const url = validSiteUrl(database.clientUrl, true);
  const siteUrl = validSiteUrl(process.env.CLIENT_SITE_URL || '', process.env.NODE_ENV === 'production');
  const key = database.clientKey;
  const cookieName = process.env.CLIENT_COOKIE_NAME || 'project-client-session';
  if (!url || !siteUrl || !key || !/^[a-zA-Z0-9_-]{3,80}$/.test(cookieName)) return null;
  // Public client signups must never be opened in the private admin identity project.
  if (url === validSiteUrl(database.adminUrl, true)) return null;
  if (!/^sb_publishable_[a-zA-Z0-9_-]{10,}$/.test(key)) {
    try { if (JSON.parse(Buffer.from(key.split('.')[1] || '', 'base64url').toString()).role !== 'anon') return null; } catch { return null; }
  }
  const captchaSiteKey = process.env.CLIENT_CAPTCHA_SITE_KEY?.trim() || '';
  const signupEnabled = process.env.CLIENT_SIGNUP_ENABLED === 'true' && captchaSiteKey.length > 10;
  return { url, siteUrl, key, cookieName, captchaSiteKey, signupEnabled };
}
export function clientCookieOptions(config: NonNullable<ReturnType<typeof getClientAuthConfig>>) {
  return { name: config.cookieName, path: '/espace-client', httpOnly: true, secure: config.siteUrl.startsWith('https:'), sameSite: 'lax' as const, maxAge: 60 * 60 * 8 };
}
export function clientCookieWriteOptions(config: NonNullable<ReturnType<typeof getClientAuthConfig>>, overrides: { maxAge?: number; [key: string]: unknown } = {}) {
  const base = clientCookieOptions(config);
  const options = { ...overrides, ...base, maxAge: Math.min(overrides.maxAge ?? base.maxAge, base.maxAge) };
  // The SDK storage name is NOT a per-cookie write option. Leaking it here
  // overwrites PKCE verifier/chunk names in Next.js and breaks email callbacks.
  const { name: _storageName, ...writeOptions } = options;
  return writeOptions;
}

export async function clientRegistrationPolicyReady(config: NonNullable<ReturnType<typeof getClientAuthConfig>>) {
  if (!config.signupEnabled) return false;
  try {
    const response = await fetch(`${config.url}/auth/v1/settings`, { headers: { apikey: config.key }, cache: 'no-store', signal: AbortSignal.timeout(10_000) });
    if (!response.ok) return false;
    const settings = await response.json();
    // Fail closed if confirmation or registration settings cannot be established.
    return settings.disable_signup === false && settings.mailer_autoconfirm === false && settings.external?.email === true;
  } catch { return false; }
}
