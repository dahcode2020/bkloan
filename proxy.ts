import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { adminCookieOptions, adminCookieWriteOptions, getAdminAuthConfig } from '@/lib/admin/auth-config';

/** Refresh only admin cookies. Page/data/action guards perform authorization independently. */
export async function proxy(request: NextRequest) {
  const config = getAdminAuthConfig();
  const response = NextResponse.next();
  response.headers.set('Cache-Control', 'private, no-store, max-age=0');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  response.headers.set('Referrer-Policy', 'no-referrer');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Content-Security-Policy', "frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'");
  if (!config) return response;
  const client = createServerClient(config.url, config.key, {
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
    cookieOptions: adminCookieOptions(config),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: items => {
        for (const { name, value, options } of items) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, adminCookieWriteOptions(config, options));
        }
      },
    },
  });
  try { await client.auth.getUser(); } catch { /* Provider failure must never grant access. */ }
  // Forward refreshed tokens to the same request's Server Components.
  const forwarded = new Headers(request.headers);
  forwarded.set('cookie', request.cookies.toString());
  const next = NextResponse.next({ request: { headers: forwarded } });
  for (const cookie of response.cookies.getAll()) next.cookies.set(cookie);
  for (const name of ['Cache-Control', 'X-Robots-Tag', 'Referrer-Policy', 'X-Frame-Options', 'Content-Security-Policy']) next.headers.set(name, response.headers.get(name)!);
  return next;
}
export const config = { matcher: ['/admin/:path*'] };
