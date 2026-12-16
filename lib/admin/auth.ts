import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { adminCookieOptions, adminCookieWriteOptions, getAdminAuthConfig } from './auth-config';
import { isAllowedAdmin } from './security';

export async function createAdminAuthClient() {
  const config = getAdminAuthConfig();
  if (!config) return null;
  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
    cookieOptions: adminCookieOptions(config),
    cookies: {
      getAll: () => jar.getAll(),
      setAll: items => {
        try { for (const { name, value, options } of items) jar.set(name, value, adminCookieWriteOptions(config, options)); }
        catch { /* Server Component: proxy.ts performs the cookie refresh. Authorization still uses getUser. */ }
      },
    },
  });
}

export async function getAdminIdentity() {
  const config = getAdminAuthConfig();
  const client = await createAdminAuthClient();
  if (!client || !config) return null;
  try {
    // Never authorize using an unverified getSession() cookie payload.
    const { data: { user }, error } = await client.auth.getUser();
    return !error && isAllowedAdmin(user, config.allowedEmails) ? { id: user!.id, email: user!.email! } : null;
  } catch { return null; }
}
export async function requireAdmin() {
  const identity = await getAdminIdentity();
  if (!identity) redirect('/admin/connexion');
  return identity;
}
