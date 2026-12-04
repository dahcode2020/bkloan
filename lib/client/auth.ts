import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { clientCookieOptions, clientCookieWriteOptions, getClientAuthConfig } from './auth-config';
import { isConfirmedClient } from './security';

export async function createClientAuthClient() {
  const config = getClientAuthConfig();
  if (!config) return null;
  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
    cookieOptions: clientCookieOptions(config),
    cookies: {
      getAll: () => jar.getAll(),
      setAll: items => {
        try { for (const { name, value, options } of items) jar.set(name, value, clientCookieWriteOptions(config, options)); }
        catch { /* Server Components cannot write: proxy.ts refreshes the cookies. */ }
      },
    },
  });
}
export async function getClientIdentity() {
  const client = await createClientAuthClient();
  if (!client) return null;
  try {
    const { data: { user }, error } = await client.auth.getUser();
    return !error && isConfirmedClient(user) ? { id: user!.id, email: user!.email! } : null;
  } catch { return null; }
}
export async function requireClient() {
  const user = await getClientIdentity();
  if (!user) redirect('/espace-client#connexion');
  return user;
}
